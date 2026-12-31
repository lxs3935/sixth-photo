// Normalized MediaPipe coordinates use the image width for both x and z.
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

// Compare the direction of the first phalanx to the rest of the finger.
// The second check rejects straight fingers curled down towards the palm.
function finger(points, base, palm) {
  const wrist = points[0], mcp = points[base], pip = points[base + 1], tip = points[base + 3]
  const length = distance(mcp, pip) * distance(pip, tip)
  if (length < 1e-8) return 0
  const alignment = (
    (pip.x - mcp.x) * (tip.x - pip.x) +
    (pip.y - mcp.y) * (tip.y - pip.y) +
    (pip.z - mcp.z) * (tip.z - pip.z)
  ) / length
  const reach = (distance(tip, wrist) - distance(pip, wrist)) / palm
  if (alignment > 0.65 && reach > 0.17) return 1
  if (alignment < 0.33 || reach < 0.045) return -1
  return 0
}

// The thumb has to extend sideways beyond the index axis. Its distance
// to the index tip alone is also large when it rests on curled fingers.
function isL(points, palm) {
  const thumb = points[4], base = points[5], tip = points[8]
  const dx = tip.x - base.x, dy = tip.y - base.y
  const cross = (thumb.x - base.x) * dy - (thumb.y - base.y) * dx
  const span = Math.abs(cross) / Math.hypot(dx, dy)
  return span > 0.53 * palm && distance(thumb, points[2]) > 0.41 * palm &&
    distance(thumb, points[17]) > 1.06 * palm
}

// Both a small finger heart (tips meeting/crossing above the knuckles) and
// an L shape work. A closed fist also overlaps the tips, but much lower.
export function classifyGesture(landmarks, aspect = 1) {
  if (landmarks?.length !== 21 || !landmarks.every(p =>
    Number.isFinite(p?.x) && Number.isFinite(p.y) && Number.isFinite(p.z ?? 0)
  )) return null
  const points = landmarks.map(({ x, y, z = 0 }) => ({ x: x * aspect, y, z: z * aspect }))
  const palm = (distance(points[0], points[9]) + distance(points[5], points[17])) / 2
  if (!(palm > 0.035)) return null
  const fingers = [5, 9, 13, 17].map(i => finger(points, i, palm))
  const gap = distance(points[4], points[8]) / palm
  const beyondKnuckles = distance(points[0], points[8]) > distance(points[0], points[5]) + 0.13 * palm
  if (gap < 0.36 && beyondKnuckles && !fingers.slice(1).includes(1)) return 'heart'
  if (fingers.every(f => f === -1)) return 'fist'
  if (gap < 0.4) return null
  if (fingers.every(f => f === 1)) return 'open'
  const [index, middle, ring, pinky] = fingers
  if (index !== 1 || ring !== -1 || pinky !== -1) return null
  if (middle === 1) return 'victory'
  if (middle !== -1) return null
  return isL(points, palm) ? 'heart' : 'point'
}

const clamp = n => Math.min(1, Math.max(0, n))

function locate(hand, aspect) {
  const pose = classifyGesture(hand, aspect)
  if (!pose) return null
  const wrist = hand[0], knuckle = hand[9]
  const scale = Math.hypot((knuckle.x - wrist.x) * aspect, knuckle.y - wrist.y)
  const cx = (wrist.x + knuckle.x) / 2, cy = (wrist.y + knuckle.y) / 2
  const tip = { point: 8, victory: 12, heart: 4 }[pose]
  const x = tip ? (hand[8].x + hand[tip].x) / 2 : cx
  const y = tip ? (hand[8].y + hand[tip].y) / 2 : cy
  // The source is unmirrored. Mirror exactly once for selfie interaction.
  return { pose, cx, cy, x: clamp(1 - x), y: clamp(y), scale }
}

function select(hands, previous, aspect) {
  const a = locate(hands?.[0], aspect), b = locate(hands?.[1], aspect)
  if (!a || !b) return a || b
  if (a.pose === 'open' && b.pose === 'open') {
    return { ...a, pose: 'double', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
  // MediaPipe can reorder the detections on any frame.
  if (!previous) return a.scale > b.scale ? a : b
  const delta = sample => Math.hypot((previous.cx - sample.cx) * aspect, previous.cy - sample.cy)
  return delta(a) < delta(b) ? a : b
}

export function createGestureTracker({ onAction = () => {}, onPointer = () => {} }) {
  let candidate, since = 0, frames = 0, held = null, previous = null
  let lastSeen = -Infinity, lastPoint = -Infinity, x = .5, y = .5
  let samples = [], lastRise = -Infinity
  const firedAt = new Map()

  function release() {
    if (held) onPointer(x, y, 'none')
    held = null
    candidate = null
    previous = null
  }

  function emit(pose, sample, now) {
    const changed = pose !== held
    const alpha = changed || now - lastPoint > 250 ? 1 : 1 - Math.exp(-(now - lastPoint) / 65)
    x += (sample.x - x) * alpha
    y += (sample.y - y) * alpha
    lastPoint = now
    held = pose
    // A quick miss and reacquisition should not restart a long salvo.
    const cooldown = { open: 720, double: 1100, heart: 700, lift: 550 }[pose] ?? 0
    if (changed && now - (firedAt.get(pose) ?? -Infinity) >= cooldown) {
      firedAt.set(pose, now)
      onAction(pose, x, y)
    }
    onPointer(x, y, pose)
    return pose
  }

  function track(hands, now, aspect = 1) {
    if (now - lastSeen > 510) release()
    const sample = select(hands, previous, aspect)
    if (!sample) {
      if (now - lastSeen > 220) release()
      return held
    }
    const { pose } = sample
    if (pose !== candidate) {
      candidate = pose
      since = now
      frames = 0
      samples = []
      lastRise = -Infinity
    }
    previous = sample
    lastSeen = now
    frames++
    const age = now - since
    if (pose === 'fist') {
      if (held === 'lift') return emit('lift', sample, now)
      // Use a rolling window including the dwell and raw palm coordinates
      // so rapidly curling one's fingers alone cannot launch a rocket.
      samples.push({ ...sample, now })
      while (samples.length > 2 && now - samples[0].now > 720) samples.shift()
      const start = samples[0]
      const dx = (sample.x - start.x) * aspect, rise = start.y - sample.y
      const threshold = Math.max(.085, Math.min(.16, (sample.scale + start.scale) * .22))
      if (rise > .3 * threshold) lastRise = now
      if (now - start.now >= 100 && frames >= 3 &&
          rise > threshold && rise > Math.abs(dx) * 1.1) return emit('lift', sample, now)
      if (held === pose || (age >= 410 && frames >= 3 && now - lastRise > 190)) {
        return emit('fist', sample, now)
      }
      return held
    }
    // Give the second hand time to enter, and tolerate brief occlusion.
    const delay = pose === 'open' ? (held === 'double' ? 490 : 255) :
      pose === 'point' || pose === 'victory' ? 90 : 160
    if (held === pose || (age >= delay && frames >= 3)) return emit(pose, sample, now)
    return held
  }
  track.reset = release
  return track
}
