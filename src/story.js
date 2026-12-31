import {letter} from './album'
import {clamp,step,mix,pulse,drawSprite,bitmap} from './stage'

const {PI,cos,sin,min,max,random}=Math
const turn=PI*2,cream='#fff1dc',blush='#ffc7da',butter='#ffe3b3'
const song='"Songti SC",STSong,serif'
const blessings=('早点睡觉 好好吃饭 新年快乐 每天有惊喜 一起看海 所求皆如愿 照顾好自己 平安喜乐 万事顺遂 未来可期 望你常笑 顺风顺水 天天好心情 别忘了开心 一切尽兴 好梦成真 一起看烟花 自由自在 天天好运 有空见面 春日看花 每天都开心 岁岁平安 新年有盼头 幸福常在 一路生花 去看日落 一起听歌 愿你快乐').split(' ')
const verseTimes=[55,59.9,64.7,70.1,76.1]
const heartSize=.392
function arc(k){
 const a=PI-k*turn
 return {x:sin(a)**3,y:(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a)-2.5)/16}
}
// Equal arc length keeps the letters readable even across the cusp of the heart.
const path=[{...arc(0),d:0}]
for(let i=1;i<=640;i++){
 const a=arc(i/640),p=path[i-1]
 path.push({...a,d:p.d+Math.hypot(a.x-p.x,a.y-p.y)})
}
const heart=Array.from({length:480},(_,i)=>path.find(a=>a.d>=path.at(-1).d*(i/480)))
const orbit=Array.from({length:96},(_,i)=>({x:(random()-.5)*2,y:(random()-.5)*2,z:random(),word:blessings[i%blessings.length]}))

function finePrint(c,text,x,y,size,color,alpha,font='Letter',width=10000){
 if(alpha<=.005)return
 c.save()
 c.globalAlpha=clamp(alpha);c.textAlign='center';c.textBaseline='middle'
 c.font=size+'px '+font+','+song
 c.fillStyle=color;c.shadowColor='rgba(4,1,30,.96)';c.shadowBlur=7;c.shadowOffsetY=1.5
 c.fillText(text,x,y,width)
 c.restore()
}
export function makeFilm(canvas){
 const c=canvas.getContext('2d')
 let w,h,u,numbers=new Map()
 const size=(W,H)=>{w=W;h=H;u=min(w,h*.556);numbers.clear()}
 function title(s,y,k,sz=.071,color=cream,font='Letter'){
   finePrint(c,s,w*.5,h*y,sz*u,color,k,font,.91*w)
 }
 function oval(t,cy=.476){
   c.save();c.translate(w/2,h*cy);c.rotate(-.23)
   c.globalCompositeOperation='lighter'
   for(let j=0;j<3;j++){
     const r=u*(.47+j*.014)
     c.strokeStyle='#ffd0bb';c.lineWidth=.45;c.globalAlpha=.42-j*.1
     c.beginPath();c.ellipse(0,0,r,u*(.126+j*.011),.04*j,0,turn);c.stroke()
   }
   for(let j=0;j<220;j++){
     const a=(j*2.39996+.19*t),fade=sin(a+t+j)*.4+.55
     const x=u*cos(a)*(.484+.028*sin(j)),y=u*sin(a)*(.128+.031*cos(j*.5))
     drawSprite(c,x,y,(j%28===0?.033:.008)*u,fade)
   }
   c.restore()
 }
 function intro(t){
   oval(t)
   return {x:w*.5+u*(.245+.078*sin(t*1.4)),y:h*.478-u*(.215+.045*cos(t*1.6)),scale:.168}
 }
 function wishes(t,age,open){
   const k=step(.4,7.1,t),q=step(open,open+4.7,t)
   const beat=1+.02*sin(age*4.5)
   const r=u*heartSize*beat*(1+q*.8),y=h*.434
   function at(i){const p=heart[i%480];return [p.x*r+w*.5,p.y*r+y]}
   c.save()
   c.globalAlpha=(1-q)*.8
   c.lineWidth=.78;c.strokeStyle='#ffe4b7';c.shadowColor='#ff85b0';c.shadowBlur=7
   c.beginPath()
   for(let i=0;i<k*480;i++)c.lineTo(...at(i))
   c.stroke()
   c.restore()
   for(let i=0;i<k*480;i+=2){
     const [x,yy]=at(i),j=i*8.1
     drawSprite(c,x+sin(j)*u*.021,yy+cos(j*7)*u*.019,u*(.006+.009*sin(j+age)**2),(1-q)*.9)
   }
   const count=16
   for(let i=0;i<count;i++){
     const f=i/count
     if(f>k)continue
     const [x,yy]=at(Math.floor(f*480))
     const a=(i===3||i===13)?1.08:1.015
     const dx=(x-w*.5)*a,dy=(yy-y)*a
     if(i===0)continue
     finePrint(c,blessings[i],w*.5+dx,y+dy+(i===8?-u*.055:0),u*(.031+(i%3)*.0018),[blush,cream,butter][i%3],
       (1-step(open,open+1,t))*clamp((k-f)*95),'Letter',.132*u)
   }
   const a=pulse(t,1.4,open+.2,.6)
   title(letter.to,.381,a,.084,butter,'Brush')
   title('这些祝福，都想送给你',.443,a,.04)
   title('张开手掌，或轻触星空',.714,pulse(t,6.4,open+.3,.5),.038,cream,song)
   if(t>=open){
     const v=(t-open)/max(.1,14.4-open)
     c.save()
     for(let i=0;i<orbit.length;i++){
       const m=orbit[i],z=(m.z+v*.84)%1,mag=.16+1.53*z**2
       const x=w*(.5+m.x*mag*.7),yy=h*(.48+m.y*mag*.67)
       const alpha=pulse(v,0,1,.17)*pulse(z,0,1,.19)
       if(x<-.12*w||x>1.13*w)continue
       if(i%3===1)drawSprite(c,x,yy,u*.035*z,alpha)
       else finePrint(c,m.word,x,yy,u*(.017+z*.047),i%3===2?butter:blush,alpha*z,'Letter')
     }
     c.restore()
   }
   const [x,yy]=at(Math.floor(k*480))
   const lift=step(0,.62,t)
   return {x:mix(w*.5+u*.24,mix(x,w*.73,q),lift),y:mix(h*.37,mix(yy,h*.218,q),lift),scale:.128*(1-q)}
 }
 function photos(t){
  const slot=(t-16)/3.3,i=Math.floor(slot),phase=slot-i,im=letter.photos[i]
  const fade=pulse(phase,0,1,.124)
  const size=min(u*.64,h*.37)
  let x=w/2,yy=h*.398
  if(im){
    const a=im.naturalHeight/im.naturalWidth
    const pw=min(size,h*.484/a),ph=pw*a
    c.save()
    c.globalAlpha=fade
    c.translate(x+u*.075*(1-step(0,.23,phase)),yy+u*.018*cos(t*2))
    c.rotate((i%2===1?-.038:.036)+(.48-phase)*.081)
    const m=.94+.1*phase
    c.scale(m*min(1,.5+.5*step(0,.19,phase)),m)
    c.fillStyle='#fff6e8';c.shadowBlur=23;c.shadowColor='#fbc199ac'
    c.fillRect(-pw/2-u*.01,-ph/2-u*.01,pw+u*.02,ph+u*.02)
    c.shadowBlur=0
    c.drawImage(im,-pw/2,-ph/2,pw,ph)
    c.restore()
    c.save();c.globalCompositeOperation='lighter'
    for(let j=0;j<20;j++){
     drawSprite(c,x+cos(j*1.7+t*.38)*pw*.74,yy+sin(j*1.7+t*.38)*ph*.68,u*.024,fade*clamp(sin(t*2+j)))
    }
    c.restore()
    const shade=c.createLinearGradient(0,.782*h,0,.88*h)
    shade.addColorStop(0,'#060c2900');shade.addColorStop(.48,'#04092598');shade.addColorStop(1,'#05082100')
    c.fillStyle=shade;c.fillRect(0,.78*h,w,.1*h)
    title(letter.captions[i],.83,fade,.049)
    if(i===4){
     const q=step(.37,.98,phase)
     return {x:mix(x-.222*pw,x-.34*u,q),y:mix(yy-.149*ph,h*.216,q),scale:.07*step(.08,.3,phase)+.089*q}
    }
  }else{
    title(letter.captions[i],.391,fade,.068)
    title('Happy New Year',.48,fade,.074,butter,'"Great Vibes"')
  }
  return {x:w*.27,y:h*.33,scale:0}
 }
 function particleText(value,k,burst,y=.36) {
  if(!numbers.has(value)){
    const bb=bitmap(800,380)
    bb.fillStyle='#fff';bb.textAlign='center';bb.textBaseline='middle'
    bb.font='bold 335px Georgia,serif';bb.fillText(value,400,185,784)
    const rgba=bb.getImageData(0,0,800,380).data
    const pts=[]
    for(let n=0;n<34000;n++){
      const x=random()*800|0,yy=random()*380|0
      if(rgba[4*(x+yy*800)+3]>127)pts.push([(x-400)/800,(yy-190)/800,random(),random(),random()])
    }
    numbers.set(value,pts)
  }
  const s=value.length>2?min(w*.92,h*.84):min(w*1.35,h*.97)
  c.save();c.translate(w*.5,h*y);c.globalCompositeOperation='lighter'
  const points=numbers.get(value)
  for(let i=0;i<points.length;i++){
    const [a,b,sz,v,drift]=points[i],theta=turn*v
    const scatter=(burst*.64+(1-k)**2*.57)*drift,xx=(a+cos(theta)*scatter)*s,yy=(b+scatter*sin(theta)+burst**2*.24)*s
    c.globalAlpha=clamp((.57+.43*sin(v*115+k*22+burst*8)**2)*step(1,.42,burst)*step(0,.38,k))
    c.fillStyle=i%4===0?'#ffac72':'#ffebc1'
    const r=(.0017+sz*.0037)*s
    c.fillRect(xx,yy,r,r)
    if(i%19===0) drawSprite(c,xx,yy,r*4.3,.85)
  }
  c.restore()
 }
 function digits(t){
   const p=t-33,q=p%1
   const i=10-Math.floor(p)
   c.save();c.translate(w*.5,h*.36);c.rotate(p*.14)
   for(let j=0;j<120;j++){
     c.rotate(PI/60);c.globalAlpha=(j%5?.46:1)*(j/120<q?.34:1)
     c.fillStyle=butter;c.fillRect(-.6,-u*.369,1.3,u*(j%5?.009:.03))
   }
   drawSprite(c,sin(turn*q)*.37*u,-cos(turn*q)*.37*u,.04*u)
   c.restore()
   particleText(String(i),step(0,.23,q),step(.83,1.06,q))
   title('2 0 2 6   ✧   2 0 2 7',.831,.92,.041,butter,'Georgia')
 }
 function newYear(t){
   particleText('2027',step(43.1,44.3,t),step(46.6,48.6,t),.345)
   title('Happy New Year',.507,pulse(t,44,47.9),.109,cream,'"Great Vibes"')
   const a=pulse(t,47.55,54.7,.8)
   title(letter.to==='你'?'新年快乐':letter.to+'，新年快乐',.385,a,.121,butter,'Brush')
   title('愿你所求皆如愿，岁岁平安',.483,a,.043,cream,song)
 }
 function finalLetter(t){
   let alpha
   for(let j=0;j<4;j++){
     const lines=letter.verses[j]
     alpha=pulse(t,verseTimes[j],verseTimes[j+1],.58)
     for(let i=0;i<lines.length;i++){
       const k=alpha*step(verseTimes[j]+.34*i,verseTimes[j]+.34*i+.57,t)
       const big=j===3
       title(lines[i],.45+(i-(lines.length-1)*.5)*(big?.09:.068),k,big?.092:.056,i===lines.length-1?butter:cream,big?'Brush':'Letter')
     }
     if(j===3) title('—  '+letter.from,.628,alpha*step(71.5,72.7,t),.087,cream,letter.private?'"Great Vibes"':'Letter')
   }
 }
 function draw(t,age,scatter){
   if(t<0)return intro(age)
   if(t<14.4)return wishes(t,age,scatter)
   if(t>=16&&t<32.5)return photos(t)
   if(t>=32.5&&t<33)return {x:w*.5-u*.34-step(32.5,33,t)*w*.2,y:h*(.216-.17*step(32.5,33,t)),scale:.159*step(33,32.5,t)}
   if(t>=33&&t<43)digits(t)
   if(t>=43&&t<54.9)newYear(t)
   if(t>=55&&t<76.1)finalLetter(t)
   const a=step(54,57,t)*step(76,74.9,t)
   return {x:w*.5+sin(t*.7)*u*.345,y:h*(.695+.04*cos(t*1.2)),scale:.123*a}
 }
 return {draw,size,title}
}
