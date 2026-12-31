import assert from 'node:assert/strict'
import test from 'node:test'
import { classifyGesture, createGestureTracker } from './gestures.mjs'

function hand(pose) {
  const points = []
  function add(x, y, z = 0) { points.push({ x, y, z }) }
  add(.5, .78)
  add(.4, .74)
  add(.33, .68)
  add(.27, .6)
  add(.23, .55)
  for (const [i, x] of [.36, .455, .55, .64].entries()) {
    const base = .47 + [0, -.025, 0, .04][i]
    add(x, base)
    const open = ['open', 'pinch'].includes(pose) || (['point', 'heart'].includes(pose) && i === 0) ||
      (pose === 'victory' && i < 2)
    if (open) {
      add(x, base - .14)
      add(x, base - .21)
      add(x, base - .29)
    } else {
      add(x, base - .08, -.12)
      add(x, base + .025, -.155)
      add(x, base + .08, -.1)
    }
  }
  if (pose === 'pinch') {
    points[8] = { x: .29, y: .395, z: -.08 }
    points[4] = { x: .3, y: .43, z: -.095 }
  }
  if (pose === 'fist') points[4] = { ...points[8] }
  if (pose === 'heart') {
    points[3] = { x: .21, y: .665, z: 0 }
    points[4] = { x: .105, y: .65, z: 0 }
  }
  return points
}

function shift(points, dx, dy) {
  return points.map(p => ({ ...p, x: p.x + dx, y: p.y + dy }))
}

function horizontal(direction) {
  // Camera x increases to our left in the mirrored preview.
  const sign = direction === 'left' ? 1 : -1
  return hand('point').map(({ x, y, z }) => ({ x: .5 + sign * (.5 - y), y: x, z }))
}

test('recognizes both hands at different scales, rotations and video orientations', () => {
  for (const pose of ['open', 'fist', 'victory', 'heart', 'point']) {
    for (const scale of [.3, .7, 1]) {
      for (const mirror of [1, -1]) {
        for (const aspect of [1, 16 / 9, 3 / 4]) {
          const samples = hand(pose).map(({ x, y, z }) => ({
            x: .5 + (y - .5) * scale * mirror / aspect,
            y: .5 + (.5 - x) * scale,
            z: z * scale / aspect,
          }))
          assert.equal(classifyGesture(samples, aspect), pose)
        }
      }
    }
  }
})

test('small finger heart, stretched L, near miss and fist are distinct', () => {
  const small = hand('fist')
  small.splice(4, 5, ...hand('pinch').slice(4, 9))
  assert.equal(classifyGesture(small), 'heart')
  assert.equal(classifyGesture(hand('heart')), 'heart')
  assert.equal(classifyGesture(hand('fist')), 'fist')
  assert.equal(classifyGesture(hand('pinch')), null)
})

test('missing, collapsed and corrupt landmarks trigger nothing', () => {
  const three = hand('victory')
  three.splice(13, 4, ...hand('open').slice(13, 17))
  assert.equal(classifyGesture(three), null)
  assert.equal(classifyGesture(undefined), null)
  assert.equal(classifyGesture([]), null)
  assert.equal(classifyGesture(Array(21).fill({ x: .4, y: .4 })), null)
  const bad = hand('open')
  bad[4].x = NaN
  assert.equal(classifyGesture(bad), null)
})

function harness() {
  const actions = [], pointers = []
  const track = createGestureTracker({
    onAction: (pose, x, y) => {
      assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1)
      actions.push(pose)
    },
    onPointer: (x, y, pose) => pointers.push({ x, y, pose }),
  })
  let now = 0
  const feed = (input, frames = 1, interval = 70) => {
    const samples = typeof input === 'string' ? [hand(input)] : input
    let result
    for (let i = 0; i < frames; i++, now += interval) result = track(samples, now, 1)
    return result
  }
  return { feed, track, actions, pointers }
}

test('deliver one stable action, track continuously, then release exactly once', () => {
  const { feed, actions, pointers } = harness()
  feed('open', 3)
  feed('point', 1)
  feed('fist', 3)
  assert.deepEqual(actions, [])
  feed('open', 15)
  feed([], 2)
  feed('open', 15)
  assert.deepEqual(actions, ['open'])
  assert.ok(pointers.length >= 25)
  feed([], 12)
  assert.equal(pointers.filter(p => p.pose === 'none').length, 1)
  feed('open', 7)
  assert.deepEqual(actions, ['open', 'open'])
})

test('mirrored index and V follow the tips, smoothed and clamped', () => {
  const { feed, actions, pointers, track } = harness()
  for (const dir of ['left', 'right']) {
    assert.equal(feed([horizontal(dir)], 10), 'point')
    const { x } = pointers.at(-1)
    assert.ok(dir === 'left' ? x < .25 : x > .75)
  }
  assert.equal(feed('victory', 3), 'victory')
  const { x, y } = pointers.at(-1)
  assert.ok(Math.abs(x - .5925) < .0001)
  assert.ok(Math.abs(y - .1675) < .0001)
  feed([shift(hand('victory'), -.5, -.2)])
  assert.ok(pointers.at(-1).x > .5925 && pointers.at(-1).x < 1)
  feed([shift(hand('victory'), -.5, -.2)], 10)
  assert.ok(pointers.every(p => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1))
  track.reset()
  assert.equal(pointers.at(-1).pose, 'none')
  assert.deepEqual(actions, ['point', 'victory'])
})

test('two palms override pending open, tolerate a dropout and cap repeat rate', () => {
  const { feed, actions, pointers } = harness()
  const a = shift(hand('open'), -.2, 0), b = shift(hand('open'), .2, 0)
  feed([a], 3)
  assert.equal(feed([a, b], 6), 'double')
  assert.ok(Math.abs(pointers.at(-1).x - .5225) < .0001)
  feed([b], 5)
  feed([b, a], 6)
  assert.deepEqual(actions, ['double'])
  feed([b], 15)
  assert.deepEqual(actions, ['double', 'open'])
})

test('alternate detection order never steals an index pointer', () => {
  const { feed, actions, pointers } = harness()
  const a = shift(hand('point'), -.2, 0), b = shift(hand('open'), .2, 0)
  feed([a], 6)
  for (let i = 0; i < 10; i++) feed(i % 2 ? [a, b] : [b, a])
  assert.deepEqual(actions, ['point'])
  assert.ok(pointers.every(p => p.x > .8))
})

test('a single snapped fist lift suppresses a late static punch', () => {
  for (const interval of [50, 140, 260]) {
    const { feed, actions } = harness()
    const fist = hand('fist')
    for (const dy of [0, -.06, -.18, -.27]) feed([shift(fist, .01, dy)], 1, interval)
    assert.equal(feed([shift(fist, 0, -.27)], 20), 'lift')
    assert.deepEqual(actions, ['lift'])
  }
})

test('a held fist can later launch, with no false lift for downward motion or jitter', () => {
  const { feed, actions } = harness()
  const fist = hand('fist')
  for (let i = 0; i < 7; i++) feed([shift(fist, 0, i * .026)])
  for (let i = 0; i < 22; i++) feed([shift(fist, 0, .16 + .01 * Math.sin(i))])
  assert.deepEqual(actions, ['fist'])
  feed([], 1)
  feed([shift(fist, 0, -.05)], 10)
  assert.deepEqual(actions, ['fist', 'lift'])
})
