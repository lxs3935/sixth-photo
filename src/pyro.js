// Each luminous segment is one instanced capsule. All coordinates (including
// the fallback renderer) are in CSS pixels, so the shell keeps its shape
// through DPR changes. The same light field also illuminates the river.
const TAU = Math.PI * 2
const WATER = .765
const MAX_LIGHTS = 36000
const rand = Math.random
const jitter = () => rand() * 2 - 1
const sat = v => Math.min(1, Math.max(0, v))
const hot = [1, .89, .66], white = [1, .98, .97], brass = [1, .48, .12]
const gold = [1, .67, .26], pink = [1, .19, .43], rose = [1, .065, .22]
const ice = [.22, .75, 1], blue = [.23, .34, 1], lilac = [.75, .32, 1]

function makeShell(type) {
  const stars = []
  const outline = type === 'heart' || type === 'butterfly'
  const willow = type === 'willow'
  const fan = type === 'fan'
  const drift = jitter() * .027
  const tilt = jitter() * (outline ? .08 : .15)
  const cos = Math.cos(tilt), sin = Math.sin(tilt)
  const color = {gold, willow: gold, fan: brass, peony: pink, blue: ice, comet: ice,
    heart: pink, butterfly: lilac, salute: hot}[type] || gold

  // x,y are terminal positions under linear drag in units of shell radius.
  function star(x,y,c,life,tail,power=1,spray=4,fall=.2,delay=0,offsetX=0,offsetY=0) {
    const seed = rand()
    stars.push({
      x: x*cos - y*sin, y: x*sin + y*cos,
      c, life: life*(.77 + .37*rand()), tail: tail*(.75 + .56*rand()),
      offsetX, offsetY, seed, power: power*(.63+.64*rand()), spray,
      fall: fall*(.88+.25*rand()), delay: delay+rand()*(outline ? .033 : .065),
      sway: drift + jitter()*.009, drag: (willow ? 1.58 : 2.38) * (1 + .12*jitter()),
    })
  }
  // Stratified points on a sphere. Foreshortening creates both the rim and
  // the shorter, brighter trails that come out towards the viewer.
  function sphere(n,r,c,life,tail,power=1,spray=4,fall=.2,depth=1) {
    const twist = rand()*TAU
    for(let i=0;i<n;i++) {
      const z = (2*(i+rand())/n - 1) * depth
      const a = i*2.39996 + twist + jitter()*.05
      const d = r * Math.sqrt(1-z*z) * (1+jitter()*.056) * (1+z*.075)
      star(Math.sin(a)*d, Math.cos(a)*d, typeof c==='function'?c(i):c,
        life,tail,power*(1+z*.36),spray,fall)
    }
  }

  if (outline) {
    if (type === 'heart') {
      for(let i=0;i<245;i++) {
        const a=TAU*(i+rand())/245, d=1+jitter()*.028
        const x=Math.sin(a)**3
        const y=(5*Math.cos(2*a)+2*Math.cos(3*a)+Math.cos(4*a)-13*Math.cos(a)-2)/16
        star(x*d, y*d, i%9===0?hot:i%3===0?rose:pink, 2.05,.145,1.2,3,.085)
      }
    } else {
      // Two loops on each side, fine interior veins and gold antennae.
      for (const sign of [-1,1]) {
        for(let i=0;i<180;i++){
          const a=(i+rand())/180*TAU - Math.PI
          const d=(.31+Math.abs(Math.sin(2*a))**1.38*.74 - .16*Math.sin(a))*(1+.02*jitter())
          const x=sign*(.065 + Math.abs(Math.cos(a))*d)
          const y=Math.sin(a)*d
          star(x,y,i%4===0?white:y>0?lilac:ice,2,.13,1.02,2,.09)
          if(i%4===0)star(x*.65,y*.65,blue,1.75,.21,.95,2,.09)
        }
        for(let i=0;i<16;i++){
          const d=i/16
          star(sign*.18*d*d,-.19-.25*d,gold,2,.15,1,1,.08)
          star(sign*.015,-.21+.57*d,hot,1.7,.14,.95,1,.08)
        }
      }
    }
  } else if (willow) {
    sphere(170,1.03, i=>i%3===0?brass:gold, 3.16,1.02,1,11,.43)
    sphere(64,.63, hot, 2.05,.77,.82,6,.37)
  } else if (fan || type==='comet') {
    const rays = fan?13:8
    for(let i=0;i<rays;i++){
      const a=(i/(rays-1)-.5)*(fan?2.66:1.3)
      const u=Math.sin(a), v=-Math.cos(a)
      for(let j=0;j<7;j++) {
        const d=.73+rand()*.48
        star(d*u+jitter()*.018,d*v+jitter()*.045,j<2?white:color,
          1.75,.62,1.26,11,.35,fan?Math.abs(a)*.095:i*.045)
      }
    }
  } else if(type === 'salute'){
    sphere(208,1.12,i=>i%4?hot:gold,1.64,.41,1,4,.21)
    sphere(105,.7,white,1.83,.24,1,2)
    // Secondary crackles light up just as the first layer starts fading.
    for(let k=0;k<12;k++){
      const a=k/12*TAU,d=.72+.21*rand(), delay=.56+.21*rand()
      for(let j=0;j<20;j++){
        const b=TAU*(j+rand())/20, r=.06+rand()*.13
        star(Math.sin(b)*r,Math.cos(b)*r,j%4?gold:white,.79,.2,1,1,.18,
          delay,Math.cos(a)*d,Math.sin(a)*d+.05)
      }
    }
  } else {
    if(type==='blue'){
      sphere(186,1, i=>i%2?blue:ice,1.89,.24,1.1,4,.155)
      sphere(100,.77,white,1.67,.18,.94,2,.13,.55)
      sphere(96,.48,blue,1.35,.25,1.14,3,.18)
    }else if(type==='peony'){
      sphere(208,1,i=>i%3?rose:pink,1.88,.27,1.1,4,.145)
      sphere(90,.72, i=>i%3?lilac:white,1.52,.22,.94,3,.19,.6)
      sphere(76,.43, gold,1.53,.29,.84,3)
    }else{
      sphere(222,1,i=>i%3?gold:hot,2.29,.49,.97,7,.246)
      sphere(100,.65,brass,1.84,.39,.8,4,.2)
      sphere(76,.36,white,1.31,.22,.85,2)
    }
  }
  sphere(outline?45:72,.17,hot,.75,.2,.7,1,.35)
  // A few irregularly spaced clouds catch the light long after the burst.
  const smoke=[]
  for(let i=0;i<12;i++){
    const a=rand()*TAU,d=rand()*.77
    smoke.push({x:d*Math.sin(a),y:d*Math.cos(a),r:.17+.27*rand(),v:.014+.025*rand()})
  }
  return {stars,color,willow,smoke}
}

export function createPyro(canvas) {
  let w=1,h=1,base=1,unit=1
  const data=new Float32Array(MAX_LIGHTS*9)
  const painter=renderer(canvas,data)
  let count=0
  const shells=[]
  function resize(width,height,dpr=1) {
    w=width; h=height
    base=Math.min(w*.375,h*.26)
    unit=Math.max(.78,base/158)
    const scale=Math.min(2.5,dpr,Math.sqrt(2500000/(w*h)))
    canvas.width=Math.max(1,Math.round(w*scale))
    canvas.height=Math.max(1,Math.round(h*scale))
    painter.resize(w,h)
  }
  function burst(x,y,kind='peony',scale=1){
    const launched=kind.startsWith('launch:')
    const type=launched?kind.slice(7):kind
    if(shells.length>=16)shells.shift()
    shells.push({...makeShell(type),age:launched?-.7:0,x,y,scale,fromX:.5+(x-.5)*.78+.12*jitter(),curve:jitter()*.09})
  }
  function clear(){
    shells.length=0
    count=0
    painter.clear()
  }

  // The last field controls the falloff. A negative value gives a diffuse
  // light pool and positive values give a hot core with a softer edge.
  function light(x,y,r,c,v,p=1,bx=x,by=y){
    if(v<.004||count>=MAX_LIGHTS)return
    let i=count++*9
    data[i++]=x;data[i++]=y;data[i++]=bx;data[i++]=by
    data[i++]=c[0]*v;data[i++]=c[1]*v;data[i++]=c[2]*v
    data[i++]=r;data[i]=p
  }
  function launch(s,ox,oy,size){
    const progress=1+s.age/.7, start=s.fromX*w
    const ground=h*WATER
    const strength=sat(progress*18)
    let x,y
    for(let j=0;j<=30;j++){
      const q=j/30,t=progress-q*.53
      if(t<0)break
      const px=start+(ox-start)*t+4*t*(1-t)*s.curve*base
      const py=ground+(oy-ground)*t*(1.45-.45*t)
      if(j===0){
        light(px,py,3.85*size,white,1.75*strength)
        light(px,py,18*size,hot,.45*strength,-1)
        light(start,ground,base*.38,gold,.33*Math.exp(-7*t),-1)
      }else{
        const v=(1-q)**2
        light(px,py,1.35*size,gold,v,.75,x,y)
        for(let i=0;i<3;i++){
          const d=base*.06*q
          light(px+jitter()*d,py+jitter()*size*4,size*(.57+rand()),i===0?hot:brass,rand()*v*1.3)
        }
      }
      x=px;y=py
    }
  }
  function draw(s,quality){
    const ox=s.x*w,oy=s.y*h,r=base*s.scale
    const size=unit*Math.sqrt(s.scale)
    const t=s.age
    if(t<0){ launch(s,ox,oy,size); return }
    const shock=Math.exp(-t*6.7)
    const spread=1-Math.exp(-t*2.5)
    light(ox,oy,r*(.45+spread*.45),hot,.63*shock,-1)
    light(ox,oy,r*(.4+spread*1.3),s.color,.23*Math.exp(-t*1.34),-1)
    light(ox,oy+h*.048,r*2.9,s.color,.08*shock,-1)
    light(ox,oy,r*.05,white,2*shock)
    // Motion of the smoke is deliberately slower than the glowing stars.
    const glow=Math.exp(-t*1.67)
    if (glow>.12 && quality>2) {
      for (const cloud of s.smoke) {
        const cx=ox+r*(cloud.x*spread-.065*t)
        const cy=oy+r*(cloud.y*spread-.034*t)
        light(cx,cy,r*cloud.r*(.64+.64*spread),s.color,cloud.v*glow,-1)
      }
    }
    const exposure=(.23+.77*sat(t*2.3))*Math.min(1, .48+s.scale*.54)
    for(const v of s.stars){
      const a=t-v.delay
      if(a<=0||a>=v.life)continue
      const f=a/v.life
      const fade=sat((1-f)*3.55)*sat(a*18+.08)
      const k=v.drag
      const d=1-Math.exp(-k*a)
      const x0=ox+v.offsetX*r,y0=oy+v.offsetY*r
      const px=x0+r*(v.x*d+v.sway*a),py=y0+r*(v.y*d+v.fall*(a-d/k))
      if(py>h*WATER+r*.15||px<-r*.25||px>w+r*.25)continue
      const seed=v.seed
      const glint=(.5+.5*Math.sin(33*a+seed*182))**5
      const hotness=v.power*fade*(.88+.67*glint)*exposure
      const sz=size*(.89+seed*.45)*(1-.34*f)*(.66+.34*sat(t*2.93))
      const color=v.c
      // Fading curved paths. Short trails and isolated specks keep the
      // transparent centre of the heart and butterfly free of stray lines.
      const L=Math.min(a*.9,v.tail),steps=Math.min(Math.ceil(L*6)+1,quality)
      let x=px,y=py
      for(let j=1;j<=steps;j++){
        const u=(j-.55)/steps,b=a-L*j/steps,e=1-Math.exp(-k*b)
        const tx=x0+r*(v.x*e+v.sway*b),ty=y0+r*(v.y*e+v.fall*(b-e/k))
        light(x,y,sz*(1.21-.46*u),color,hotness*(1-u)**1.7*.69,.8,tx,ty)
        x=tx;y=ty
      }
      light(px,py,sz*2.12,color,hotness*1.55)
      if(glint>.24)light(px,py,sz*1.56,white,glint*hotness)
      if(glint>.55&&seed<.27){
        light(px,py,sz*7,color,glint*hotness*.24,-1)
        light(px-sz*3.5,py,sz*.55,hot,.55*hotness,1,px+sz*3.5,py)
        light(px,py-sz*3.5,sz*.55,hot,.55*hotness,1,px,py+sz*3.5)
      }
      const sparks=Math.min(v.spray,quality*2)
      for(let j=0;j<sparks;j++){
        // Fixed random phases keep each ember attached to a real emission
        // time. Embers progressively peel away from the carrier and fall.
        const u=((a/v.tail*.68+seed+j/sparks)%1)
        const lag=v.tail*1.47*u,b=a-lag
        if(b<0)continue
        const e=1-Math.exp(-k*b)
        const rnd=(j*77.59+seed*25.71)%1
        const tx=x0+r*(v.x*e+v.sway*b+lag*(rnd-.5)*.05)
        const ty=y0+r*(v.y*e+v.fall*(b-e/k)+lag*(rnd*.029+lag*.08))
        const pulse=Math.sin(a*36+seed*389+j*101)
        const l=hotness*(1-u)*(.48+pulse*pulse*.88)
        light(tx,ty,sz*(.72+rnd*.63),rnd<.29?hot:color,l)
      }
    }
  }
  function update(time,dt=0){
    if(!shells.length)return
    count=0
    const q=Math.max(2,Math.min(painter.quality, Math.floor(15/shells.length)))
    for(let i=shells.length-1;i>=0;i--){
      const s=shells[i]
      s.age+=Math.max(0,dt)
      if(s.age>(s.willow?3.77:2.78))shells.splice(i,1)
      else draw(s,q)
    }
    if(count)painter.paint(count,time)
    else painter.clear()
  }
  return {resize,update,burst,clear}
}

const vertices=`#version 300 es
uniform vec2 size;
layout(location=0) in vec4 ends;
layout(location=1) in vec4 light;
layout(location=2) in float shape;
out vec2 uv;
flat out vec3 color;
flat out float len, mode;
void main(){
  vec2 v=ends.zw-ends.xy;
  float n=length(v),r=light.w;
  vec2 unit=n<.00001 ? vec2(1.,0.) : v/n;
  vec2 p=vec2(gl_VertexID&1, gl_VertexID>>1);
  len=n/r;
  mode=shape;
  uv=p*vec2(2.+len,2.)-1.;
  vec2 position=ends.xy + (uv.x*unit + uv.y*vec2(-unit.y,unit.x))*r;
  gl_Position=vec4((position/size*2.-1.)*vec2(1.,-1.),0.,1.);
  color=light.rgb;
}`
const shade=`#version 300 es
precision highp float;
in vec2 uv;
flat in vec3 color;
flat in float len, mode;
out vec4 frag;
void main(){
  vec2 v=vec2(uv.x-clamp(uv.x,0.,len),uv.y);
  float d=dot(v,v);
  float f=mode<0. ? exp2(-7.*d) : exp2(-9.*d*mode);
  frag=vec4(color*f,1.);
}`
const screen=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
const reflection=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D field;
uniform float time;
out vec4 frag;
float hash(float a){
  float p=fract(a*.1031);
  p*=p+33.33;
  return fract(p*(p+p));
}
vec3 sampleLight(vec2 pos,float level){
  return textureLod(field,pos,level).rgb;
}
void main(){
  vec2 p=uv;
  float z=(1.-${WATER}-p.y)/(1.-${WATER});
  vec3 s;
  if(z>0.){
    // Slivers of reflected sky, stretched by waves towards the viewer.
    float row=floor((sqrt(z+.04)*1.14-.2)*160.);
    float noise=hash(row);
    float ripple=sin(p.x*42.+row*3.+time*2.)+sin(17.*p.x-row*4.+time*3.);
    float wriggle=(noise-.5)*2.+ripple*.32;
    p.x+=wriggle*(.009+.039*z);
    p.y=1.-${WATER}+z*.69+wriggle*(.028+.067*z);
    s=sampleLight(p,1.4)+2.*sampleLight(p,3.4)+4.*sampleLight(p,5.7);
    s*=smoothstep(0.,.035,z)*(.17+.42*noise+.085*ripple)*(1.-z*.73);
  }else{
    s=sampleLight(p,0.)+.68*sampleLight(p,1.48)+.89*sampleLight(p,3.08)+1.12*sampleLight(p,5.1);
  }
  s=min(s,vec3(.64))+.36*(1.-exp(-max(s-.64,0.)*2.78));
  float a=max(max(s.r,s.g),s.b);
  frag=vec4(s,a);
}`

function renderer(canvas,data){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,depth:false,
    antialias:false,stencil:false,powerPreference:'low-power'})
  if(!gl)return basicRenderer(canvas,data)
  let w=1,h=1,target,texture,buffer,lightProgram,finalProgram,sizeLoc,timeLoc
  function program(vs,fs){
    const p=gl.createProgram()
    function attach(type,src){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,src);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader))
      gl.attachShader(p,shader)
      gl.deleteShader(shader)
    }
    attach(gl.VERTEX_SHADER,vs)
    attach(gl.FRAGMENT_SHADER,fs)
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p))
    return p
  }
  function resize(width,height){
    w=width;h=height
    if(gl.isContextLost())return
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  function init(){
    lightProgram=program(vertices,shade)
    finalProgram=program(screen,reflection)
    sizeLoc=gl.getUniformLocation(lightProgram,'size')
    timeLoc=gl.getUniformLocation(finalProgram,'time')
    target=gl.createFramebuffer()
    texture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    // WebGL requires one enabled, non-instanced attribute in each VAO.
    const index=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,index)
    gl.bufferData(gl.ARRAY_BUFFER,16,gl.STATIC_DRAW)
    gl.vertexAttribPointer(3,1,gl.FLOAT,false,4,0)
    gl.enableVertexAttribArray(3)
    buffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
    for(let i=0;i<3;i++){
      gl.vertexAttribPointer(i,i===2?1:4,gl.FLOAT,false,36,i*16)
      gl.enableVertexAttribArray(i)
      gl.vertexAttribDivisor(i,1)
    }
    gl.blendFunc(gl.ONE,gl.ONE)
    resize(w,h)
  }
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
  canvas.addEventListener('webglcontextrestored',init)
  init()
  function clear(){gl.clear(gl.COLOR_BUFFER_BIT)}
  function paint(count,t){
    if(gl.isContextLost())return
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    clear()
    gl.enable(gl.BLEND)
    gl.useProgram(lightProgram)
    gl.uniform2f(sizeLoc,w,h)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*9)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.disable(gl.BLEND)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.useProgram(finalProgram)
    gl.uniform1f(timeLoc,t)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return {quality:6,paint,resize,clear}
}

function basicRenderer(canvas,data) {
  const ctx=canvas.getContext('2d')
  let w,h
  function resize(width,height){
    w=width;h=height
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    ctx.globalCompositeOperation='lighter'
    ctx.lineCap='round'
  }
  function clear(){ctx.clearRect(0,0,w,h)}
  function paint(count){
    clear()
    ctx.save()
    ctx.beginPath();ctx.rect(0,0,w,h*WATER);ctx.clip()
    for(let i=0;i<count*9;i+=9) {
      const x=data[i],y=data[i+1],r=data[i+7],bx=data[i+2],by=data[i+3]
      const strength=Math.min(1,Math.max(data[i+4],data[i+5],data[i+6]))
      if(strength<.004)continue
      const k=255/strength
      const color='rgb('+Math.floor(data[i+4]*k)+','+Math.floor(data[i+5]*k)+','+Math.floor(data[i+6]*k)+')'
      ctx.globalAlpha=strength
      if(data[i+8]<0){
        const g=ctx.createRadialGradient(x,y,0,x,y,r)
        g.addColorStop(0,color);g.addColorStop(1,'#0000')
        ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
      }else if(x===bx&&y===by){
        ctx.fillStyle=color
        ctx.fillRect(x-r*.48,y-r*.48,r*.96,r*.96)
      }else{
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(bx,by)
        ctx.strokeStyle=color;ctx.lineWidth=r*.78;ctx.stroke()
      }
    }
    ctx.restore()
    for(let i=0;i<64;i++){
      const y=i/64
      ctx.globalAlpha=(1-y)*rand()*.48
      ctx.drawImage(canvas,0,(WATER-y*.73)*canvas.height,canvas.width,canvas.height*.009,
        jitter()*w*.033,WATER*h+y*(1-WATER)*h,w,h*(1-WATER)/64)
    }
    ctx.globalAlpha=1
  }
  return {quality:2,paint,resize,clear}
}
