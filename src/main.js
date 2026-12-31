import {gsap} from 'gsap'
import './style.css'
import {unlock,personal,letter} from './album'
import {createHands} from './hands'
import {createCity} from './city'
import {createPyro} from './pyro'
import {createTicket} from './ticket'
import {makeStage,clamp,step,pulse,mix,drawSprite} from './stage'
import {makeFilm} from './story'
import {buildScore,formatClock,getMidnight} from './score'
const $=s=>document.querySelector('#'+s)
const {min,max,cos,sin,random}=Math
const stage=makeStage($('coast'),$('cast'),$('light')),film=makeFilm($('light'))
const fx=createPyro($('pyro')),city=createCity($('city')),draw=$('light').getContext('2d')
const music=$('sound'),screen=$('world')
const score=buildScore(),chapters=[[-1,'邀请函'],[0,'祝福爱心'],[14,'烟火相册'],[33,'倒计时'],[42.2,'跨年烟火'],[55,'月光信笺'],[76.1,'第六张照片'],[90,'自由烟火']]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const when=getMidnight()
let t=-1,last=-2,age=0,previous=0,scatter=9.3,w,h,dpr,u
let hidden=document.hidden,paused=false,silent=false,manuallyPlayed=false,waiting=false,ready=false,opening=false
let popup,tracking=false,handWanted=false,noticeTimeout,drag,hold,point,kite,bursts=0,clicks=0
const glow=[],photoWall=$('gallery')
const isStory=()=>t>=0&&t<76.1
const canPlay=()=>!hidden&&!paused&&$('panel').hidden&&!popup.isOpen
const change=(el,k)=>{const v=String(Math.round(k*200)/200);if(el.style.opacity!==v)el.style.opacity=v}
const info=(s,ms=2400)=>{
 clearTimeout(noticeTimeout)
 $('message').textContent=s;$('message').hidden=false
 noticeTimeout=setTimeout(()=>$('message').hidden=true,ms)
}
function layout(){
 w=screen.clientWidth;h=screen.clientHeight
 u=min(w,h*.55)
 dpr=min(devicePixelRatio||1,2,Math.sqrt(2450000/(w*h)))
 stage.resize(w,h,dpr);film.size(w,h);city.resize(w,h,dpr);fx.resize(w,h,dpr)
}
layout()
new ResizeObserver(()=>{if(screen.clientWidth!==w||screen.clientHeight!==h)layout()}).observe(screen)
const paperFloat=gsap.to('#paper',{yPercent:-3,duration:2.8,yoyo:true,repeat:-1,ease:'sine.inOut',paused:reduced})
function updateMusic(seek=false){
 const playing=canPlay()&&!silent&&(t>=0||manuallyPlayed)
 if(seek&&isFinite(music.duration))music.currentTime=t<0||t>=90?0:min(t,79.98)
 music.loop=t>=90||t<0
 if(playing){
   if(music.paused&&!music.ended)music.play().catch(()=>{if(!silent&&canPlay())$('music').setAttribute('aria-pressed','false')})
 }else music.pause()
 $('music').setAttribute('aria-pressed',String(playing))
}
music.onended=()=>{if(t<90)$('music').setAttribute('aria-pressed','false')}
music.addEventListener('playing',()=>$('music').setAttribute('aria-pressed','true'))
$('music').onclick=()=>{
 silent=!music.paused
 if(!silent){manuallyPlayed=true;if(isStory())music.currentTime=t;else if(music.ended)music.currentTime=0}
 updateMusic()
}
function gallery(){
 photoWall.replaceChildren()
 if(letter.private){
  for(const image of letter.photos){
   const mat=document.createElement('div')
   mat.append(image);photoWall.append(mat)
  }
  const blank=document.createElement('button')
  blank.id='blank';blank.textContent='＋';blank.ariaLabel='拍下第六张照片';blank.onclick=()=>popup.open()
  photoWall.append(blank)
  $('ask').textContent='前五张，是我眼里的你。\n第六张，想和你一起拍。'
 }else $('ask').textContent='新的一年，\n和身边的人拍张照吧。'
}
function scene(value){
 waiting=false;paused=false;$('resume').hidden=true
 const wasHome=t<0
 t=value;last=t-.025;scatter=9.3;glow.length=0;hold=null;point=null;drag=null
 if(t<0){manuallyPlayed=false;gsap.set('#entrance',{opacity:1,scale:1});if(!reduced)paperFloat.resume()}
 else paperFloat.pause()
 $('entrance').hidden=t>=0
 if(wasHome&&t===0&&!reduced){
   $('entrance').hidden=false;$('entrance').inert=true
   gsap.fromTo('#entrance',{scale:1,opacity:1},{scale:1.32,opacity:0,duration:.75,ease:'power2.in',overwrite:true,onComplete:()=>{$('entrance').hidden=t>=0;$('entrance').inert=false}})
 }else{gsap.killTweensOf('#entrance');$('entrance').inert=false}
 fx.clear()
 refresh();updateMusic(true)
}
function refresh(){
 const end=t>=76.1&&t<90,free=t>=90
 $('ending').hidden=!end
 $('footer').hidden=end
 $('skip').hidden=t<0
 $('skip').innerHTML=free?'返回合照 <b>›</b>':'下一幕 <b>›</b>'
 $('progress').hidden=!isStory()
 if(end){$('message').hidden=true;gsap.fromTo('#ending',{opacity:0},{opacity:1,duration:.83,overwrite:true});if(tracking)hands.stop()}
 else if(handWanted&&!tracking&&canPlay())hands.start()
}
async function invitation(){
 if(opening||!ready)return
 opening=true;scene(0);opening=false
}
$('paper').onclick=$('start').onclick=invitation
$('again').onclick=()=>scene(-1)
$('skip').onclick=()=>{
 if(waiting&&(t>=90||t<33))scene(33)
 else if(t>=90)scene(76.1)
 else scene(chapters.find(([n])=>n>t+.28&&n!==90)?.[0]??76.1)
}
$('camera').onclick=()=>popup.open()
$('album').onclick=()=>popup.open('album')
popup=createTicket({
 names:()=>letter.private?letter.to+' × '+letter.from:'你和我',
 onPhoto:canvas=>{
   const slot=$('blank')
   if(!slot)return
   const image=new Image()
   image.alt='我们的第六张照片'
   image.src=canvas.toDataURL('image/jpeg',.9)
   slot.replaceChildren(image)
   slot.classList.add('filled')
   slot.ariaLabel='重拍第六张照片'
   $('ask').textContent='第六张，是我们。\n2027，新年快乐。'
   $('camera').textContent='再拍一张'
 },
 onOpen:()=>{hands.stop();screen.inert=true;music.pause()},
 onClose:()=>{screen.inert=false;previous=0;updateMusic()}
})
function dismissPanel(){
 $('panel').hidden=true;$('menu').focus({preventScroll:true});previous=0
 updateMusic()
}
function menu(){
 $('panel').hidden=false;music.pause()
 $('midnight').hidden=Date.now()>=when
 $('midnight').textContent=waiting?'取消等候，立即开始':'等到北京时间零点'
 $('freeze').hidden=!isStory()||waiting
 $('freeze').textContent=paused?'继续播放':'暂停播放'
 const index=chapters.reduce((current,[pos],i)=>pos<=t?i:current,0)
 for(const [i,b] of [...$('chapters').children].entries())b.classList.toggle('active',i===index)
 $('close').focus({preventScroll:true})
}
for(const [pos,text] of chapters){
 const b=document.createElement('button');b.textContent=text
 b.onclick=()=>{dismissPanel();scene(pos)}
 $('chapters').append(b)
}
$('menu').onclick=menu;$('close').onclick=dismissPanel
$('panel').onclick=e=>{if(e.target===$('panel'))dismissPanel()}
function pause(){
 paused=!paused;$('resume').hidden=!paused
 dismissPanel()
}
$('freeze').onclick=$('resume').onclick=pause
$('midnight').onclick=()=>{
 dismissPanel()
 if(waiting||Date.now()>=when){scene(0);return}
 const offset=43-(when-Date.now())/1000
 scene(offset>0?offset:90)
 waiting=true;showCountdownControl()
 info('保持页面在前台，零点自动绽放',4000)
}
function spray(x,y,kind,scale=1,launch=false){
 fx.burst(clamp(x),Math.min(.709,Math.max(.1,y)),(launch?'launch:':'')+kind,scale)
}
function explode(type,x=.5,y=.3){
 if(!canPlay())return
 if(t>=6.4&&t<scatter&&['tap','open','double'].includes(type)){scatter=t;return}
 if(t>=76.1&&t<90)return
 if(t<0&&type==='tap')return
 if(type==='double'||type==='open'){
   const count=type==='double'?7:4
   for(let i=0;i<count;i++)spray(.1+.8*i/(count-1),.21+.27*random(),type==='double'?'willow':['gold','blue','peony','salute'][i],type==='double'?1.15:.71,i%2===0)
 }else if(type==='heart')spray(.5,.34,'heart',1.22)
 else if(type==='lift')spray(x,.265,'salute',1.44,true)
 else if(type==='tap')spray(x,y,['blue','peony','gold','comet','heart','butterfly','willow'][clicks++%7],.73+random()*.27)
}
function pointAt(x,y,pose){
 if(!canPlay())return
 if(pose==='none'){if(!drag){point=null;hold=null}return}
 if(pose==='fist'){hold={x,y};return}
 hold=null
 if(pose==='victory'){kite={x,y,until:age+.5};point=null}
 if(pose==='point'){
   if(!point||Math.hypot(x-point.x,y-point.y)>.064){
     point={x,y,since:age}
     if(age>bursts){explode('tap',x,y);bursts=age+.44}
   }
   glow.push({x,y,born:age})
   if(age-point.since>1.35)kite={x,y:y-.035,until:age+.48,rest:1}
 }else point=null
}
const hands=createHands({
 video:$('feed'),onAction:explode,onPointer:pointAt,
 onStatus(status,text){
  tracking=['loading','tracking','ready'].includes(status)
  $('hand').setAttribute('aria-pressed',String(tracking))
  $('hand').querySelector('span').textContent=tracking?'手势已开':'开启手势'
  $('toggle').textContent=tracking?'关闭手势':'开启手势'
  $('mode').textContent=tracking?text:''
  if(status==='error'){info(text,4200);handWanted=false}
 }
})
function toggleHands(){
 handWanted=!tracking
 if(!$('panel').hidden)dismissPanel()
 if(handWanted)hands.start();else hands.stop()
}
$('toggle').onclick=$('hand').onclick=toggleHands
document.addEventListener('visibilitychange',()=>{
 hidden=document.hidden;previous=0
 if(hidden)hands.stop()
 else if(handWanted&&!popup.isOpen&&$('ending').hidden)hands.start()
 updateMusic()
})
window.addEventListener('pageshow',e=>{if(e.persisted){hidden=document.hidden;previous=0;if(handWanted&&!popup.isOpen&&$('ending').hidden)hands.start();updateMusic()}})
window.addEventListener('keydown',e=>{
 if(popup.isOpen)return
 if(e.key==='Escape'){if($('panel').hidden)menu();else dismissPanel();return}
 if(!$('panel').hidden||e.target.closest('button'))return
 if(e.key===' '){e.preventDefault();if(t<0)invitation();else if(isStory())pause();else explode('open')}
 if(e.key==='ArrowRight')$('skip').click()
})
screen.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||!canPlay()||e.target.closest('button,#panel,#ending')||t<0||!$('ending').hidden)return
 drag={id:e.pointerId,x:e.clientX/w,y:e.clientY/h,time:age,moved:false}
 screen.setPointerCapture(e.pointerId)
})
screen.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 const x=e.clientX/w,y=e.clientY/h
 if(Math.hypot(x-drag.x,y-drag.y)>.026)drag.moved=true
 if(drag.moved){hold=null;glow.push({x,y,born:age});kite={x,y,until:age+.8}}
})
screen.addEventListener('pointerup',e=>{
 if(drag&&drag.id===e.pointerId){
   if(!drag.moved)explode(age-drag.time>.55?'lift':'tap',drag.x,drag.y)
   drag=null;hold=null
 }
})
screen.addEventListener('pointercancel',()=>{drag=null;hold=null})

function showCountdownControl(){
 const label=t>=90||t<33?'立即倒数':'下一幕'
 if(!$('skip').textContent.startsWith(label))$('skip').innerHTML=label+' <b>›</b>'
}
function syncCountdown(){
 const n=43+(Date.now()-when)/1000
 if(n<0)return
 // Follow the device clock through midnight, even after a suspended tab.
 if(t>=90||Math.abs(t-n)>.65)scene(min(n,76.1))
 else t=n
 waiting=n<43
 showCountdownControl()
 const tolerance=n>=43?.16:.35
 if(!music.paused&&isFinite(music.duration)&&Math.abs(music.currentTime-n)>tolerance)music.currentTime=min(n,music.duration)
}
function interaction(actor){
 if(drag&&!drag.moved&&age-drag.time>.23)hold=drag
 draw.save();draw.globalCompositeOperation='lighter'
 if(hold)for(let i=0;i<58;i++){
   const theta=i*1.87+age*4,r=u*.141*((i/58+age*.62)%1)**2
   drawSprite(draw,w*hold.x+cos(theta)*r,h*hold.y+sin(theta)*r,u*.028,.92)
 }
 while(glow.length&&age-glow[0].born>.74)glow.shift()
 for(const p of glow)drawSprite(draw,p.x*w,p.y*h,u*.039,1-(age-p.born)/.74)
 draw.restore()
 if(kite&&(t<76.1||t>=90)){
   const a=step(-.5,0,kite.until-age)
   if(a>0){
    actor.x=mix(actor.x,kite.x*w,a);actor.y=mix(actor.y,kite.y*h,a);actor.scale=mix(actor.scale,.173,a)
    actor.rest=kite.rest||0
   }
 }
}
function render(dt){
 const free=t>=90
 const town=free?1:pulse(t,11.5,56,2.48),moon=pulse(t,52.9,76.5,2.3),cat=t<0?1:max(1-step(0,1.5,t),pulse(t,54,76,1.6))
 change($('night'),t<0?.09: .41+town*.36-.15*moon)
 change($('city'),town)
 if(town>.001)city.update(age)
 stage.water(age,town,moon,cat)
 if(free){
   if(!reduced&&Math.floor(age*1.36)!==Math.floor((age-dt)*1.36)){
     spray(.08+.84*random(),.13+.32*random(),['heart','peony','gold','blue','willow','butterfly'][Math.floor(random()*6)],.58+random()*.56,true)
   }
   if(waiting){
     film.title('距离 2027 年',.163,1,.044)
     film.title(formatClock(Math.ceil((when-Date.now())/1000)),.257,1,.092,'#ffdc9e','Georgia')
   }else film.title('轻点放烟花  ·  拖动引蝶',.834,.89,.039,undefined,'serif')
 }else{
   if(t>=0&&t<76.1){
    for(const [s,...args] of score)if(s>last&&s<=t&&(!reduced||args[0]>.35))fx.burst(...args)
    $('progress').firstElementChild.style.transform='scaleX('+t/76.1+')'
   }
 }
 fx.update(age,dt)
 const actor=film.draw(t,age,scatter)
 interaction(actor)
 stage.cast(age,actor.x,actor.y,actor.scale,actor.rest||0,cat)
 last=t
}
function run(now){
 requestAnimationFrame(run)
 if(!canPlay())return
 if(previous&&now-previous<(reduced?33:14))return
 const dt=previous?max(0,(now-previous)/1000):0
 previous=now;age+=dt
 if(waiting)syncCountdown()
 else if(isStory()){
   if(!music.paused&&music.readyState>=2&&!music.seeking&&music.currentTime>0&&Math.abs(music.currentTime-t)<1.15)t=music.currentTime
   else t+=dt
   if(t>=76.1){t=76.1;refresh()}
 }
 render(min(dt,.12))
}
requestAnimationFrame(run)
async function boot(){
 const unpack=unlock().catch(()=>{info('照片未解锁，请检查完整链接和网络后刷新',6200)})
 $('before').textContent=personal?'正在准备照片…':''
 $('start').disabled=$('paper').disabled=true
 for(const family of ['Letter','Brush','"Great Vibes"'])document.fonts.load('24px '+family).catch(()=>{})
 await unpack
 gallery()
 if(letter.private){
   $('dedication').textContent='致 '+letter.to+'　·　来自 '
   const signature=document.createElement('em');signature.textContent=letter.from
   $('dedication').append(signature)
 }
 $('before').textContent=''
 ready=true;$('start').disabled=$('paper').disabled=false
 if(import.meta.env.PROD&&'serviceWorker' in navigator){
   $('cache').textContent='正在缓存离线资源…'
   navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
     $('cache').textContent='离线资源已就绪'
   }).catch(()=>{$('cache').textContent='请保持网络连接'})
 }
}
boot()
