import * as T from 'three'
import {createButterfly} from './butterfly'
import {createCat} from './cat'

const {PI,sin,cos,floor,min,max} = Math
const TAU=2*PI
export const clamp=x=>min(1,max(0,x))
export const ease=x=>clamp(x)**2*(3-2*clamp(x))
export const mix=(a,b,r)=>a+(b-a)*r
export const step=(a,b,t)=>ease((t-a)/(b-a))
export const pulse=(t,a,b,p=.5)=>step(a,a+p,t)*step(b,b-p,t)
export function bitmap(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h
  return c.getContext('2d')
}
function sprite(rgb,spike=false) {
  const ctx=bitmap(96,96)
  ctx.translate(48,48)
  const g=ctx.createRadialGradient(0,0,0,0,0,48)
  for(const [p,a] of [[0,1],[.07,.91],[.18,.4],[.45,.11],[1,0]])g.addColorStop(p,'rgba('+rgb+','+a+')')
  ctx.fillStyle=g;ctx.fillRect(-48,-48,96,96)
  if(spike){
    ctx.fillStyle='#fffbea'
    for(let i=0;i<4;i++){
      ctx.beginPath();ctx.moveTo(0,-48);ctx.quadraticCurveTo(1,-2,9,-1);ctx.lineTo(-9,0);ctx.quadraticCurveTo(-1,-3,0,-48);ctx.fill()
      ctx.rotate(PI/2)
    }
  }
  return ctx.canvas
}
const blue=sprite('134,200,255'),pink=sprite('255,147,180'),gold=sprite('255,218,146'),star=sprite('255,237,193',true)
export function drawSprite(c,x,y,r,opacity=1,art=star){
 if(opacity<=0||r<=0)return
 const alpha=c.globalAlpha;c.globalAlpha=alpha*clamp(opacity)
 c.drawImage(art,x-r,y-r,r*2,r*2);c.globalAlpha=alpha
}

function createActors(canvas){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,1,0,.1,3000)
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  const cat=createCat(),butterfly=createButterfly(),gaze=new T.Vector3()
  camera.position.z=1500
  scene.add(cat.root,butterfly.root,new T.HemisphereLight(0xe1eaff,0x583679,2))
  const warm=new T.DirectionalLight(0xffdbb4,2.4);warm.position.set(3,5,2);scene.add(warm)
  let angle=.1,px=0,show=true
  function resize(w,h,dpr){
    renderer.setPixelRatio(dpr)
    renderer.setSize(w,h,false)
    camera.right=w;camera.top=h;camera.updateProjectionMatrix()
  }
  function update(t,h,x,y,size,rest,cx,cy,catSize){
    if(size<.2&&catSize<.2&&!show)return
    show=size>=.2||catSize>=.2
    const b=butterfly.root
    b.visible=size>.2
    b.position.set(x,h-y,150)
    angle=mix(angle,Math.max(-.75,min(.75,(px-x)*.06))+.11*sin(t*3)-rest*.35,.18);px=x
    b.rotation.set(.09+.18*sin(t*2.2),.21*cos(t*2.28),angle)
    b.scale.setScalar(size);butterfly.update(t,rest)
    cat.root.visible=catSize>.2
    if(cat.root.visible){
      cat.root.scale.setScalar(catSize)
      cat.root.position.set(cx,h-cy,0);cat.root.rotation.y=.4
      gaze.set((x-cx)/catSize,(cy-y)/catSize-.6,.83)
      cat.update(t,0,gaze)
    }
    renderer.render(scene,camera)
  }
  return {resize,update}
}

// Cache a rocky edge and luminous seed heads at the foot of the bay.
function shoreline(w,h,u,dpr){
 const g=bitmap(w*dpr,h*dpr);g.scale(dpr,dpr)
 let n=55
 const rand=()=>((n=Math.imul(16807,n)>>>0)/4294967296)
 const top=x=>h*.883-u*.045*cos((x/w-.1)*5)+max(0,x-.25*w)*.65
 const col=g.createLinearGradient(0,.84*h,0,h)
 col.addColorStop(0,'#1c2146');col.addColorStop(.28,'#080e25');col.addColorStop(1,'#030715')
 g.fillStyle=col;g.beginPath();g.moveTo(0,h)
 for(let x=0;x<w*.7;x+=.013*u)g.lineTo(x,top(x)+.008*u*rand())
 g.lineTo(w*.7,h);g.fill()
 for(let i=0;i<230;i++){
   const x=w*.52*rand(),y=top(x)+u*(.015+rand()*.11),l=(rand()*.115+.01)*u*(x>.11*w&&x<.27*w?.31:1)
   const dx=(rand()-.5)*.9*l
   g.strokeStyle=i%6===0?'#443764':'#0a1027'
   g.lineWidth=.3+rand()**3*1.6
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.14*dx,y-.67*l,x+dx,y-l);g.stroke()
   if(i%3===0){
    g.fillStyle=['#c29bee','#8e88dc','#f9b78d','#6c6ab9'][i%4]
    g.beginPath();g.ellipse(x+dx,y-l,rand()*.004*u+.3,rand()*.01*u+.2,dx/l,0,TAU);g.fill()
   }
 }
 return g.canvas
}
export function makeStage(stage,actorsCanvas,light){
 let w,h,u,dpr,bank,actors
 const ctx=stage.getContext('2d'),c=light.getContext('2d')
 try{actors=createActors(actorsCanvas)}catch{actorsCanvas.hidden=true}
 const specks=Array.from({length:176},(_,i)=>[Math.random(),Math.random(),Math.random(),i%7===0])
 const tail=[]
 const lunar=bitmap(260,260)
 lunar.save()
 lunar.beginPath();lunar.arc(130,130,129,0,TAU);lunar.clip()
 const lightness=lunar.createRadialGradient(90,79,29,119,128,140)
 lightness.addColorStop(0,'#fffdf2');lightness.addColorStop(1,'#ffdaac')
 lunar.fillStyle=lightness;lunar.fillRect(0,0,260,260)
 for(const [x,y,s] of [[57,110,32],[119,68,23],[53,163,26],[185,124,32],[205,97,18],[168,81,18],[94,181,15],[134,125,13],[186,173,19]]){
   for(let j=0;j<120;j++){
     const a=Math.random()*TAU,k=Math.random()*s*1.4
     lunar.fillStyle='rgba(193,134,112,'+(.012+Math.random()*.043)+')'
     lunar.beginPath();lunar.arc(x+k*cos(a),y+k*sin(a),Math.random()*s*.64,0,TAU);lunar.fill()
   }
 }
 for(let i=0;i<2400;i++){
   const x=Math.random()*260,y=Math.random()*260,r=Math.random()**4*4+.3
   lunar.fillStyle=i%2?'#ffffff49':'#b060320c';lunar.beginPath();lunar.arc(x,y,r,0,TAU);lunar.fill()
 }
 lunar.restore()
 function resize(W,H,D){
   w=W;h=H;dpr=D;u=min(w,h*.55)
   for(const layer of [stage,light]){
    layer.width=W*D;layer.height=H*D;layer.getContext('2d').setTransform(D,0,0,D,0,0)
   }
   bank=shoreline(w,h,u,D); actors?.resize(w,h,D)
 }
 function water(t,city,moon,cat){
  const y=h*.764,x=w*.5,r=u*.102
  ctx.clearRect(0,0,w,h)
  ctx.save();ctx.globalCompositeOperation='lighter'
  for(const [a,b,v,sharp]of specks){
   const k=(.51+.49*sin(t*(v*1.9+.5)+a*36))**3
   const yy=(b*h-h*(t*.008*(v+.15))%(h*.82)+h*.82)%(h*.82)
   drawSprite(ctx,w*a+10*sin(t*.35+b*97),yy,(sharp?4+v*11:2+v*4)*u/395,(1-.8*city)*k*(v+.3),sharp?star:blue)
  }
  for(let i=0;i<3;i++){
   const q=((t+4.1*i)%12)/1.35
   if(q>1)continue
   ctx.save();ctx.translate(w*(1.01-.66*q-.21*i),h*(.04+.32*q+.06*i));ctx.rotate(-.5);ctx.globalAlpha=.95*sin(q*PI)
   const line=ctx.createLinearGradient(0,0,.37*u,0);line.addColorStop(0,'#ffefdc');line.addColorStop(1,'#958cff00')
   ctx.fillStyle=line;ctx.fillRect(0,0,.37*u,1.1);drawSprite(ctx,0,0,10,.96);ctx.restore()
  }
  if(moon>0){
    ctx.globalAlpha=moon
    const my=h*.203
    drawSprite(ctx,x,my,r*4,.45,gold);drawSprite(ctx,x,my,r*6,.33,pink)
    ctx.globalCompositeOperation='source-over'
    ctx.drawImage(lunar.canvas,x-r,my-r,2*r,2*r)
    ctx.globalCompositeOperation='lighter'
  }
  for(let i=0;i<350;i++){
    const p=((i*37)%353)/353,xx=w*(.5+.48*sin(i*4.3)*sin(20*i)),surface=y+p*h*.237
    ctx.globalAlpha=(.05+.1*sin(i*1.3+t*1.6)**4)*(1-city)
    ctx.fillStyle='#ffc9b4';ctx.fillRect(xx+sin(i+t)*5,surface,u*(.02+.04*p),.8)
    if(moon>0){
     ctx.globalAlpha=moon*(.19+.42*sin(i*1.4+t*1.9)**2)*(1-p*.87)
     ctx.fillRect(x+(xx-x)*(.1+p*.58)+sin(t+i)*7-u*.025,surface,u*(.018+.035*p),1)
    }
  }
  ctx.restore()
  if(cat>0){ctx.globalAlpha=cat;ctx.drawImage(bank,0,0,w,h);ctx.globalAlpha=1}
  c.clearRect(0,0,w,h)
 }
 function cast(t,x,y,scale,rest,cat){
  const sz=u*scale,cy=h*.883-.022*u,cx=min(w*.193,u*.62)
  if(actors)actors.update(t,h,x,y,sz,rest,cx,cy,u*.222*cat)
  else if(sz>1){c.font=sz*.82+'px serif';c.textAlign='center';c.fillText('🦋',x,y)}
  if(sz>.5&&rest<.9)tail.push({t,x,y})
  while(tail.length&&tail[0].t<t-1.05)tail.shift()
  c.save();c.globalCompositeOperation='lighter'
  for(const a of tail){
    const k=t-a.t
    drawSprite(c,a.x+Math.sin(a.t*200)*k*u*.043,a.y+k*k*u*.076,u*(.012+k*.008),.84*(1-k),a.t%1>.4?blue:gold)
  }
  c.restore()
 }
 return {resize,water,cast}
}
