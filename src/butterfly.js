import * as THREE from 'three'

// The two layers share the same hinge, (0, 384) in the drawing.
const forewing = {
  edge: 'M10 400 C42 234 225 96 460 26 Q503 13 491 63 Q480 121 452 157 Q453 207 412 235 Q411 273 363 300 Q352 332 294 350 C211 402 100 420 10 400Z',
  field: 'M23 391 C76 229 229 131 398 74 Q439 58 402 120 Q411 166 370 192 Q371 231 322 254 Q308 301 247 312 Q191 365 23 391Z',
  veins: [
    'M17 395 C112 213 213 174 414 80',
    'M17 396 Q178 229 249 203 Q330 171 411 119',
    'M249 203 Q297 214 370 192 L411 234',
    'M21 396 Q123 314 210 262 Q257 237 322 254 L363 300',
    'M249 203 Q232 221 236 249',
    'M21 396 Q151 320 247 312 L293 350',
    'M210 262 Q201 292 222 316',
  ],
  // Pearly markings along the dark wing margins.
  spots: [
    [453, 74, 11, 25, .65], [433, 119, 8, 15, .52],
    [409, 177, 12, 24, .7], [369, 228, 10, 20, .92],
    [321, 275, 10, 18, 1], [272, 318, 7, 13, 1.08],
    [211, 356, 5, 10, 1.1],
  ],
}

const hindwing = {
  edge: 'M13 395 Q154 332 290 365 Q360 383 340 439 Q365 483 310 515 Q314 552 259 565 Q247 594 216 589 C188 614 236 688 210 706 C182 719 174 610 146 584 Q109 583 98 540 Q54 521 52 473 Q19 448 13 395Z',
  field: 'M22 399 Q174 361 273 381 Q307 398 282 430 Q297 459 247 475 Q239 511 186 507 Q146 540 123 509 Q83 499 74 455 Q42 447 22 399Z',
  veins: [
    'M18 398 Q157 380 282 430 L338 441',
    'M18 398 Q134 398 247 475 L307 513',
    'M18 398 Q106 412 186 507 L211 586',
    'M18 398 Q96 451 123 509 L149 581',
    'M18 398 Q44 438 74 455 L98 539',
    'M151 428 Q135 446 134 460 Q117 462 106 481',
    'M181 401 Q173 415 175 439',
  ],
  spots: [
    [313, 411, 7, 13, -.3], [307, 469, 10, 17, .45],
    [266, 519, 11, 19, 1.03], [223, 552, 8, 15, 1.09],
    [132, 551, 7, 13, -.66], [81, 496, 5, 10, -.5],
    [204, 675, 5, 19, -.24],
  ],
}

function textureFrom(canvas) {
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function paintWing(design) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const ctx = canvas.getContext('2d')
  const upper = design === forewing
  const edge = new Path2D(design.edge)
  const field = new Path2D(design.field)
  const gradient = (radius, colors) => {
    const fill = ctx.createRadialGradient(21, 394, 4, 21, 394, radius)
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
    return fill
  }
  const stroke = (path, color, width) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(path)
  }
  const oval = (x, y, rx, ry, angle, color) => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.fillStyle = gradient(upper ? 590 : 340, ['#251445', '#4938bd', '#211559', '#151941'])
  ctx.fill(edge)
  ctx.fillStyle = gradient(upper ? 488 : 275, upper
    ? ['#632ebd', '#3159ff', '#14cfff', '#9cffff', '#5bb9ff', '#7c6aff']
    : ['#4645e9', '#1fa2ff', '#7ac4ff', '#aba2ff', '#b16aff', '#6138e2'])
  ctx.fill(field)
  ctx.save()
  ctx.clip(field)
  // Thin rays follow the structure of the wing from the thorax outwards.
  for (let i = 0; i < 100; i++) {
    const angle = i * .014 - (upper ? 1.36 : .24)
    ctx.beginPath()
    ctx.moveTo(15, 396)
    ctx.lineTo(15 + Math.cos(angle) * 600, 396 + Math.sin(angle) * 600)
    ctx.strokeStyle = i % 3 ? '#f0fcff24' : '#3424a51f'
    ctx.lineWidth = 1 + Math.cos(5 * i) * .6
    ctx.stroke()
  }
  stroke(field, '#3731c24f', 16)
  ctx.restore()
  for (const vein of design.veins) {
    const line = new Path2D(vein)
    stroke(line, '#dbffff87', 7)
    stroke(line, '#241566ab', 4.5)
  }
  for (const [x, y, rx, ry, a] of design.spots) {
    oval(x, y, rx + 4, ry + 4, a, '#6c73ff88')
    oval(x, y, rx, ry, a, '#bffaff')
    oval(x, y, rx * .55, ry * .69, a, '#fffced')
  }
  // Swallowtail eyespot.
  if (!upper) {
    oval(175, 548, 23, 26, -.43, '#ffde93')
    oval(173, 546, 18, 21, -.43, '#2c165e')
    oval(176, 551, 12, 12, 0, '#59a7ff')
    oval(169, 540, 6, 6, 0, '#fff8ea')
  }
  stroke(edge, '#171449', 11)
  stroke(edge, '#b2f7ff', 4)
  const leadingEdge = new Path2D(upper
    ? 'M32 354 Q126 145 459 34'
    : 'M39 450 Q62 485 65 484')
  stroke(leadingEdge, '#ffe5b1', 4)
  return textureFrom(canvas)
}

function makeWing(design, time) {
  const geo = new THREE.PlaneGeometry(.512, .768, 18, 18)
  geo.translate(.256, 0, 0)
  const flex = { value: 0 }
  const material = new THREE.ShaderMaterial({
    uniforms: { art: { value: paintWing(design) }, time, flex },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      uniform float flex;
      void main(){
        vUv = uv;
        vec3 p = position;
        // Arched leading edge and a thin, slightly delayed flexible tip.
        p.z += 0.065 * uv.x * (1.0 - uv.x) + flex * uv.x * uv.x;
        p.z += p.x * p.y * 0.1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D art;
      uniform float time;
      void main(){
        vec4 pigment = texture2D(art, vUv);
        if(pigment.a < 0.4) discard;
        float radial = length((vUv - vec2(0., .485)) * vec2(1., 1.5));
        float light = pow(.5 + .5 * cos(7.0 * radial - time), 8.0);
        pigment.rgb += vec3(.29, .46, .52) * light * pigment.b;
        gl_FragColor = vec4(pigment.rgb, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  return { geo, material, flex }
}

function makeHalo() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#d6fbff')
  gradient.addColorStop(.34, '#54baff95')
  gradient.addColorStop(.71, '#6156ff33')
  gradient.addColorStop(1, '#6056ff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textureFrom(canvas), blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, fog: false, toneMapped: false,
  }))
  halo.position.z = -.046
  halo.scale.set(1.55, 1.24, 1)
  return halo
}

function makeBody() {
  const body = new THREE.Group()
  const gold = new THREE.MeshBasicMaterial({ color: 0xffe4a1, fog: false })
  const navy = new THREE.MeshBasicMaterial({ color: 0x211547, fog: false })
  const bead = new THREE.SphereGeometry(1, 12, 10)
  function jewel(material, x, y, z, radius, height = radius) {
    const mesh = new THREE.Mesh(bead, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(radius, height, radius)
    body.add(mesh)
  }
  jewel(navy, 0, -.077, 0, .014, .079)
  jewel(navy, 0, .001, 0, .024, .061)
  jewel(gold, 0, .007, .015, .012, .035)
  jewel(navy, 0, .064, 0, .021)
  for (const s of [-1, 1]) {
    const stalk = new THREE.CubicBezierCurve3(
      new THREE.Vector3(s * .007, .068, 0),
      new THREE.Vector3(s * .018, .14, .018),
      new THREE.Vector3(s * .094, .167, .022),
      new THREE.Vector3(s * .086, .191, .015),
    )
    body.add(new THREE.Mesh(new THREE.TubeGeometry(stalk, 12, .0035, 5, false), navy))
    jewel(gold, stalk.v3.x, stalk.v3.y, stalk.v3.z, .008, .011)
  }
  body.position.z = .021
  return body
}

export function createButterfly() {
  const root = new THREE.Group()
  root.name = 'Blue swallowtail'
  const time = { value: 0 }
  const fore = makeWing(forewing, time)
  const hind = makeWing(hindwing, time)
  const halo = makeHalo()
  const body = makeBody()
  root.add(halo, body)
  const pairs = [-1, 1].map(side => {
    const front = new THREE.Mesh(fore.geo, fore.material)
    const back = new THREE.Mesh(hind.geo, hind.material)
    front.scale.x = back.scale.x = side
    back.position.z = -.009
    root.add(front, back)
    return { front, back, side }
  })
  function update(t, landed = 0) {
    // Blend poses, never the time base, so landing cannot accelerate the flaps.
    const flight = 1 - landed
    const cycle = t * 18.8 + .58 * Math.sin(4.8 * t)
    const rest = Math.sin(2.6 * t)
    const fold = (.29 + .77 * Math.sin(cycle)) * flight + (.34 + .18 * rest) * landed
    const lag = Math.cos(cycle) * flight
    for (const { front, back, side } of pairs) {
      front.rotation.y = -side * (fold + .08)
      back.rotation.y = -side * (fold - .041 - .075 * lag)
      back.rotation.z = -side * (.035 + .04 * Math.sin(cycle - .42) * flight)
    }
    fore.flex.value = -.059 * lag
    hind.flex.value = -.041 * lag
    time.value = t * 3.85 + .78 * fold
    halo.material.opacity = .58 + .07 * rest + .11 * fold
    body.rotation.x = .1 * lag
  }
  update(0)
  return { root, update }
}
