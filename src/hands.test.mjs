import assert from 'node:assert/strict'
import test from 'node:test'
import { createHands } from './hands.js'

function camera(t, getUserMedia, detectorFactory) {
  const window = Object.assign(new EventTarget(), { isSecureContext: true })
  let callback
  const globals = {
    window,
    document: { hidden: false },
    navigator: { mediaDevices: { getUserMedia } },
    requestAnimationFrame(fn) { callback = fn; return 1 },
    cancelAnimationFrame() { callback = null },
  }
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original)
      else delete globalThis[name]
    })
  }
  const statuses = [], pointers = [], actions = []
  const video = {
    readyState: 2, videoHeight: 480, videoWidth: 640, currentTime: 0,
    pause() {}, play() {},
  }
  const hands = createHands({
    video, onStatus: state => statuses.push(state),
    onAction: pose => actions.push(pose),
    onPointer: (x, y, pose) => pointers.push(pose),
  }, detectorFactory)
  function frame(ms) {
    video.currentTime = ms / 1000
    callback?.(ms)
  }
  return { ...hands, video, statuses, window, frame, pointers, actions }
}

test('permission denial returns an error state without opening the camera on creation', async t => {
  const requests = []
  const { start, statuses } = camera(t, async options => {
    requests.push(options)
    throw new DOMException('Permission denied', 'NotAllowedError')
  })
  assert.equal(requests.length, 0)
  assert.equal(await start(), false)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].audio, false)
  assert.deepEqual(statuses, ['loading', 'error'])
})

test('cancel during a permission prompt disposes a late camera grant', async t => {
  let grant
  const { start, stop, statuses, video } = camera(t, () => new Promise(resolve => { grant = resolve }))
  const pending = start()
  assert.equal(start(), pending)
  stop()
  let stopped = false
  grant({ getTracks: () => [{ stop() { stopped = true } }] })
  assert.equal(await pending, false)
  assert.equal(stopped, true)
  assert.equal(video.srcObject, null)
  assert.deepEqual(statuses, ['loading', 'off'])
})

test('leaving the page releases the track synchronously even during video startup', async t => {
  let stopped = false
  const track = Object.assign(new EventTarget(), { stop() { stopped = true } })
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] }
  const { start, statuses, video, window } = camera(t, async () => stream)
  let finish
  video.play = () => new Promise(resolve => { finish = resolve })
  const pending = start()
  await Promise.resolve()
  assert.equal(video.srcObject, stream)
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(stopped, true)
  assert.equal(video.srcObject, null)
  finish()
  assert.equal(await pending, false)
  assert.deepEqual(statuses, ['loading', 'off'])
})

function cameraStream() {
  const track = Object.assign(new EventTarget(), {
    stopped: false,
    stop() { this.stopped = true },
  })
  return { track, getTracks: () => [track], getVideoTracks: () => [track] }
}

test('a stale detector cannot steal the stream after switching to selfies and back', async t => {
  const streams = [cameraStream(), cameraStream()]
  const [one, two] = streams
  let resolveOld, oldClosed = false, newClosed = false
  const old = new Promise(resolve => { resolveOld = resolve })
  const models = [old, { close() { newClosed = true } }]
  const { start, stop, video, statuses } = camera(t, async () => streams.shift(), () => models.shift())
  const pending = start()
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(video.srcObject, one)
  stop()
  assert.equal(one.track.stopped, true)
  assert.equal(await start(), true)
  resolveOld({ close() { oldClosed = true } })
  assert.equal(await pending, false)
  one.track.dispatchEvent(new Event('ended'))
  assert.equal(oldClosed, true)
  assert.equal(newClosed, false)
  assert.equal(statuses.at(-1), 'ready')
  assert.equal(video.srcObject, two)
  assert.ok(video.muted && video.playsInline)
  two.track.dispatchEvent(new Event('ended'))
  assert.equal(newClosed, true)
  assert.equal(statuses.at(-1), 'error')
  assert.equal(video.srcObject, null)
})

test('no camera remains active after an interrupted model load', async t => {
  const stream = cameraStream()
  const { start, statuses } = camera(t, async () => stream, async () => {
    throw new Error('offline')
  })
  assert.equal(await start(), false)
  assert.equal(stream.track.stopped, true)
  assert.equal(statuses.at(-1), 'error')
})

test('camera frames feed both palms once, skip hidden & duplicate frames and release on stop', async t => {
  const stream = cameraStream()
  const palm = Array.from({ length: 21 }, (_, i) => ({
    x: i === 0 ? .5 : .05 + .04 * i,
    y: i === 0 ? .85 : .6 - ((i - 1) % 4) * .12,
  }))
  let reads = 0
  const { start, stop, statuses, actions, frame, pointers } = camera(t, async () => stream, () => ({
    detectForVideo() {
      reads++
      return { landmarks: [palm, palm.map(p => ({ ...p, x: p.x + .12 }))] }
    },
    close() {},
  }))
  await start()
  for (let ms = 0; ms <= 800; ms += 20) frame(ms)
  assert.deepEqual(actions, ['double'])
  assert.equal(statuses.at(-1), 'tracking')
  const before = reads
  assert.ok(before <= 13)
  frame(800)
  document.hidden = true
  frame(1200)
  stop()
  document.hidden = false
  frame(1500)
  assert.equal(reads, before)
  assert.equal(pointers.at(-1), 'none')
  assert.equal(stream.track.stopped, true)
})
