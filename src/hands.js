import { createGestureTracker } from './gestures.mjs'

const feedback = {
  open: '张掌 · 烟花齐放',
  double: '双掌 · 满天金雨',
  fist: '握拳 · 向上拉',
  lift: '上拉 · 升空',
  point: '食指 · 点亮夜空',
  victory: '双指 · 引蝶',
  heart: '比心 · 心形烟花',
}
const waiting = '举手试试看'

function cameraError(error) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError': return '请允许相机权限，或轻触屏幕'
    case 'NotFoundError': return '相机不可用，可轻触屏幕'
    case 'NotReadableError':
    case 'AbortError': return '相机已占用，请稍后重试'
    default: return '相机启动失败，可轻触屏幕'
  }
}

async function loadDetector(isCurrent) {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
  if (!isCurrent()) return
  const base = import.meta.env.BASE_URL + 'mediapipe'
  const files = await FilesetResolver.forVisionTasks(base)
  if (!isCurrent()) return
  return HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: base + '/hand_landmarker.task' },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: .6,
    minHandPresenceConfidence: .58,
    minTrackingConfidence: .55,
  })
}

export function createHands({ video, onAction, onStatus, onPointer }, detectorFactory = loadDetector) {
  let active = null
  let status, message

  function report(state, text) {
    if (state === status && text === message) return
    status = state
    message = text
    onStatus(state, text)
  }

  function release() {
    const session = active
    if (!session) return
    active = null
    window.removeEventListener('pagehide', stop)
    cancelAnimationFrame(session.frame)
    session.stream?.getTracks().forEach(track => track.stop())
    video.pause()
    video.srcObject = null
    session.tracker?.reset()
    session.detector?.close()
  }

  function stop() {
    release()
    report('off', '手势已关闭')
  }

  function fail(session, message) {
    if (session !== active) return
    release()
    report('error', message)
  }

  function observe(session) {
    const track = createGestureTracker({ onAction, onPointer })
    session.tracker = track
    let nextFrame = -Infinity, lastTime = -1, lastSeen = -Infinity
    function tick(now) {
      if (session !== active) return
      session.frame = requestAnimationFrame(tick)
      if (document.hidden || video.readyState < 2 || !video.videoHeight ||
          now < nextFrame || lastTime === video.currentTime) return
      lastTime = video.currentTime
      const startTime = performance.now()
      let hands
      try {
        hands = session.detector.detectForVideo(video, now).landmarks
      } catch {
        fail(session, '识别中断，请重新打开手势')
        return
      }
      // Process new frames at up to 15 Hz. Leave rendering time for the
      // fireworks even if inference is costly, and search at 8 Hz when idle.
      const cost = performance.now() - startTime
      nextFrame = now + Math.max(now - lastSeen < 400 ? 66 : 125, Math.min(190, cost * 2.5))
      const pose = track(hands, now, video.videoWidth / video.videoHeight)
      if (session !== active) return
      if (hands.length) {
        lastSeen = now
        report('tracking', feedback[pose] ?? '已看到手了')
      } else if (now - lastSeen > 340) {
        report('ready', waiting)
      }
    }
    session.frame = requestAnimationFrame(tick)
  }

  async function open(session) {
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      fail(session, '请用 Safari 打开 HTTPS 链接')
      return false
    }
    window.addEventListener('pagehide', stop)
    report('loading', '等待相机授权')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 },
          frameRate: { ideal: 20, max: 24 },
        },
      })
      // A late grant must never claim the camera from the photo booth.
      if (session !== active) {
        stream.getTracks().forEach(track => track.stop())
        return false
      }
      session.stream = stream
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        fail(session, '相机已断开，请重新打开手势')
      }, { once: true })
      video.muted = true
      video.playsInline = true
      video.srcObject = stream
      await video.play()
    } catch (error) {
      fail(session, cameraError(error))
      return false
    }
    if (session !== active) return false
    report('loading', '正在准备手势…')
    try {
      const detector = await detectorFactory(() => session === active)
      if (session !== active) {
        detector?.close()
        return false
      }
      session.detector = detector
    } catch {
      fail(session, '手势加载失败，可轻触屏幕')
      return false
    }
    observe(session)
    report('ready', waiting)
    return true
  }

  function start() {
    if (active) return active.ready
    const session = {}
    active = session
    session.ready = open(session)
    return session.ready
  }

  return { start, stop }
}
