import './ticket.css'

const ivory = '#fff4e0', gold = '#ffdc9e', ink = '#08112d'
const song = '"Songti SC", "STSong", "Noto Serif CJK SC", serif'
const tau = Math.PI*2
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))

// The artwork is composed in 600 × 900 units. Render once, locally, at print resolution.
function drawTicket(picture,names) {
  const canvas = document.createElement('canvas')
  canvas.width = 1500
  canvas.height = 2250
  const ctx = canvas.getContext('2d', {alpha:false})
  ctx.scale(2.5,2.5)
  let seed = 20270101
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function path(d, line, width = 1, fill) {
    const p = new Path2D(d)
    if (fill) {ctx.fillStyle=fill; ctx.fill(p)}
    if (line) {ctx.strokeStyle=line; ctx.lineWidth=width; ctx.stroke(p)}
  }
  function dot(x,y,r,color) {
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fillStyle=color
    ctx.fill()
  }
  function glow(x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,'transparent')
    dot(x,y,r,g)
  }
  function star(x,y,r,color) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r*.8,r)
    path('M0 -1 Q.055 -.05 1 0 Q.055 .05 0 1 Q-.055 .05 -1 0 Q-.055 -.05 0 -1Z',null,0,color)
    ctx.restore()
  }
  function type(value,x,y,font,color=gold,spacing=0) {
    ctx.fillStyle=color
    ctx.textAlign='center'
    ctx.font=font
    if (!spacing) {ctx.fillText(value,x,y);return}
    const chars=[...value], steps=chars.map(c=>ctx.measureText(c).width+spacing)
    let left=x-(steps.reduce((a,b)=>a+b,0)-spacing)/2
    chars.forEach((c,i)=>{ctx.fillText(c,left+(steps[i]-spacing)/2,y);left+=steps[i]})
  }

  // Small uneven sparks trace curved paths rather than a radial gradient stamp.
  function flower(x,y,r,color) {
    glow(x,y,r*1.3,color+'40')
    for(let j=0;j<86;j++) {
      const angle=j*tau/86+random()*.045, length=r*(.32+random()*.85)
      const dx=Math.cos(angle)*length, dy=Math.sin(angle)*length
      const fall=length*.42*random()
      ctx.globalAlpha=.25+random()*.6
      path(`M${x+dx*.14} ${y+dy*.14} Q${x+dx*.52} ${y+dy*.52} ${x+dx} ${y+dy+fall}`,color,.18+random()*.43)
      for(let k=0;k<20;k++) {
        const t=.34+random()*.84
        dot(x+t*dx+random()*1.8,y+dy*t+fall*t*t+random()*1.8,random()*.72,random()>.5?ivory:color)
      }
    }
    ctx.globalAlpha=1
    glow(x,y,r*.34,color+'bd')
    star(x,y,9,ivory)
  }

  function butterfly(x,y,s) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(.48)
    ctx.scale(s,s)
    glow(0,0,72,'#a7a4ff99')
    const wing=ctx.createLinearGradient(8,0,46,-15)
    wing.addColorStop(0,'#222766')
    wing.addColorStop(.45,'#5860c8')
    wing.addColorStop(.8,'#759eea')
    wing.addColorStop(1,'#313184')
    for(const side of [1,-1]){
      ctx.save()
      ctx.scale(side,1)
      path('M0 0 C0 -20 23 -47 53 -46 C58 -23 46 2 22 3 Q46 6 26 29 Q22 32 15 29 L12 37 Q8 18 0 9Z',gold,1.3,wing)
      path('M1 3 C16 -23 21 -28 53 -46 M4 3 Q41 -3 53 -46 M6 4 L23 3 M2 5 Q25 13 26 29 M4 7 L15 29 M1 -6 Q4 -19 12 -24',gold,.7)
      path('M10 -6 Q17 -24 33 -34 M21 -11 Q35 -13 44 -27 M10 7 Q25 8 29 20',ivory,1.05)
      for(const [a,b] of [[26,-33],[35,-38],[44,-41],[47,-29],[43,-20],[39,-13],[34,-9],[29,16],[22,23],[18,24],[12,-24]])dot(a,b,1.3,ivory)
      ctx.restore()
    }
    path('M0 -6 L0 13',gold,3)
    dot(0,-6,3,ivory)
    ctx.restore()
  }

  const sky=ctx.createLinearGradient(0,0,312,970)
  sky.addColorStop(0,ink)
  sky.addColorStop(.38,'#283675')
  sky.addColorStop(.69,'#64456d')
  sky.addColorStop(.85,'#171f48')
  sky.addColorStop(1,ink)
  ctx.fillStyle=sky
  ctx.fillRect(0,0,600,900)
  glow(0,430,340,'#7f85ce55')
  glow(540,695,230,'#f8739d46')
  for(let i=0;i<2300;i++) {
    const x=random()*600,y=random()*900
    if((y>792 && x<566 && x>33)|| (x>148&&x<452&&y<130))continue
    ctx.globalAlpha=.3+random()*.7
    if(i%22===1)star(x,y,random()*5+3,ivory)
    else dot(x,y,random()**3+.14,ivory)
  }
  ctx.globalAlpha=1
  flower(42,187,109,'#ffc1cf')
  flower(535,101,96,gold)
  flower(17,555,115,gold)
  flower(601,440,121,'#c1abff')
  flower(558,666,115,'#ffc1cf')

  // Foil keyline, perforations and matching ticket notches.
  path('M15 749 V35 Q35 35 35 15 H565 Q565 35 585 35 V749 M15 779 V865 Q35 865 35 885 H565 Q565 865 585 865 V779',gold+'b0',.9)
  ctx.setLineDash([3,5])
  path('M17 764 H583 M358 782 V869',gold+'bd',1)
  ctx.setLineDash([])
  for (const x of [0,600]) {
    dot(x,764,19,gold)
    dot(x,764,18,ink)
  }
  for(const x of [134,466])star(x,62,9,gold)
  type('New Year’s Eve',300,74,'48px "Great Vibes", cursive',ivory)
  type('2026.12.31  —  2027.01.01',300,113,'16px Georgia, serif',gold,2.6)

  ctx.save()
  ctx.shadowColor='#00073e9c'
  ctx.shadowBlur=38
  ctx.shadowOffsetY=10
  ctx.fillStyle=ivory
  ctx.fillRect(43,132,514,603)
  ctx.restore()
  ctx.drawImage(picture,55,144,490,490)
  // A little cat looks up from the print border, following the dotted butterfly trail.
  ctx.save()
  ctx.translate(136,698)
  path('M-8 -36 L-5 -49 L4 -42 Q12 -44 18 -42 L28 -48 L24 -35 Q29 -22 16 -18 Q19 -10 15 4 L18 7 L-9 7 Q-18 -7 -1 -20 Q-13 -24 -8 -36Z',null,0,ink)
  ctx.lineCap='round'
  path('M-2 4 C-32 14 -17 -19 -48 -11',ink,5)
  path('M0 -18 Q8 -15 16 -18','#c88655',2)
  dot(12,-14,2,gold)
  ctx.restore()
  type(names(),300,691,'34px '+song,ink,1.5)
  path('M202 706 Q346 692 390 704 Q345 704 320 714 M390 704 C376 689 391 687 394 695 C409 683 404 699 390 704','#bf765d',1.4)
  ctx.setLineDash([1.5,4])
  path('M421 706 C476 707 512 676 474 664 C443 657 477 701 516 637','#a96358',1.1)
  ctx.setLineDash([])
  butterfly(509,643,.88)
  type('第六张照片',186,822,'bold 34px '+song,ivory,7)
  type('跨年夜 · 双人纪念票',186,855,'16px '+song,gold,4)
  type('座 位',470,812,'16px '+song,gold,4)
  type('001 / 002',470,850,'29px Georgia, serif',ivory,2)
  for(const x of [50,320,382,558])star(x,827,8,gold)
  return canvas
}

function canvasBlob(canvas,quality) {
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Export failed')),'image/jpeg',quality)
  })
}

function revokePhoto(image) {
  const src=image.getAttribute('src')
  if(src?.startsWith('blob:')) URL.revokeObjectURL(src)
  image.removeAttribute('src')
}

function waitForImage(img) {
  return new Promise((resolve,reject)=>{
    img.onload=resolve
    img.onerror=reject
    if(img.complete && img.naturalWidth)resolve()
  })
}

export function createTicket({onOpen, onClose, onPhoto, names=()=>'你和我'}={}) {
  const root=document.createElement('div')
  root.id='sixth-ticket'
  root.hidden=true
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','ticket-title')
  root.innerHTML=`
    <button type="button" data-action="close" aria-label="关闭合照">×</button>
    <div class="tk-frame">
      <header>
        <h2 id="ticket-title"></h2>
        <p aria-live="polite"></p>
      </header>
      <div class="tk-scene">
        <video playsinline muted autoplay hidden></video>
        <canvas width="720" height="720" role="img" aria-label="拖动或双指缩放，调整合照位置" hidden></canvas>
        <output hidden></output>
        <img hidden alt="第六张照片 · 双人跨年纪念票">
        <div class="tk-wait" hidden>
          <span aria-hidden="true">✧</span>
          <div role="status"></div>
        </div>
      </div>
      <div class="tk-tools">
        <div class="tk-row" data-show="camera requesting choose error album">
          <button data-action="album">选照片</button>
          <button data-action="shutter" aria-label="三秒倒计时拍照"></button>
          <button data-action="flip">翻转</button>
          <button data-action="start" class="tk-cta">打开相机</button>
        </div>
        <div class="tk-row" data-show="counting">
          <button data-action="cancel">取消倒计时</button>
        </div>
        <div data-show="edit">
          <div class="tk-row tk-adjust">
            <button data-action="fit">完整</button>
            <input type="range" step="any" aria-label="缩放合照">
            <button data-action="fill">填满</button>
          </div>
          <div class="tk-row">
            <button data-action="start">重拍</button>
            <button data-action="album">换照片</button>
            <button data-action="print" class="tk-cta">生成纪念票</button>
          </div>
        </div>
        <div class="tk-row" data-show="result">
          <button data-action="edit">调整</button>
          <button data-action="download">下载</button>
          <button data-action="share" class="tk-cta">分享 / 存储</button>
        </div>
        <p class="tk-foot" aria-live="polite"></p>
      </div>
    </div>
    <input type="file" accept="image/*" hidden>
    <input type="file" accept="image/*" capture="user" hidden>`
  document.body.append(root)
  const $=s=>root.querySelector(s)
  const action=name=>$('[data-action="'+name+'"]')
  const video=$('video'), crop=$('canvas'), result=$('img'), slider=$('input[type=range]')
  const album=$('input[type=file]'), native=$('[capture]'), footer=$('.tk-foot'), count=$('output')
  const pointers=new Map()
  let state,stream,session=0,timeout,source,output,originFocus,flip=false
  let cx,cy,zoom,ratio,previous

  function set(next,title,tip,info='合照只在这台设备上处理') {
    state=next
    root.dataset.state=state
    $('h2').textContent=title
    $('header p').textContent=tip
    footer.textContent=info
    const live=state==='camera'||state==='counting'
    for(const el of root.querySelectorAll('[data-show]'))el.hidden=!el.dataset.show.split(' ').includes(state)
    video.hidden=!live
    crop.hidden=state!=='edit' && state!=='printing'
    count.hidden=state!=='counting'
    result.hidden=state!=='result'
    $('.tk-wait').hidden=live||!crop.hidden||!result.hidden
    $('.tk-wait div').textContent=tip
    if(!$('.tk-wait').hidden)$('header p').textContent=names()
    action('flip').hidden=action('shutter').hidden=!live
    action('start').hidden=live||state==='requesting'
    pointers.clear()
    previous=null
  }

  function stop() {
    clearTimeout(timeout)
    session++
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    video.pause()
    video.srcObject=null
  }
  function clearSource() {
    if(source instanceof HTMLImageElement)revokePhoto(source)
    if(source instanceof HTMLCanvasElement)source.width=source.height=1
    source=null
    crop.getContext('2d').clearRect(0,0,crop.width,crop.height)
    revokePhoto(result)
    output=null
  }
  function open(mode='camera') {
    if (!root.hidden)return
    originFocus=document.activeElement
    onOpen?.()
    root.hidden=false
    root.scrollTop=0
    action('close').focus({preventScroll:true})
    document.addEventListener('keydown',keyboard,true)
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',close)
    // A swipe back should dismiss the camera, preserving the private URL and the page.
    try {
      history.pushState({...history.state, ticketOpen:true}, '')
      window.addEventListener('popstate',close)
    } catch {}  // Sandboxed web views sometimes disable history changes.
    flip=false
    if(mode==='album'){
      set('choose','第六张照片','选一张你们的合照')
      album.click()
    }else camera()
  }
  function close(event) {
    if(root.hidden)return
    stop()
    clearSource()
    root.hidden=true
    originFocus?.focus?.({preventScroll:true})
    document.removeEventListener('keydown',keyboard,true)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',close)
    window.removeEventListener('popstate',close)
    if(!event && history.state?.ticketOpen)history.back()
    onClose?.()
  }
  function keyboard(e){
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();close()}
    if(e.key==='Tab'){
      const els=[...root.querySelectorAll('input,button')].filter(el=>el.getClientRects().length && !el.disabled)
      if(e.shiftKey && document.activeElement===els[0]) {els.at(-1)?.focus();e.preventDefault()}
      else if(!e.shiftKey && document.activeElement===els.at(-1)){els[0]?.focus();e.preventDefault()}
    }
  }
  function visibility() {
    if(document.hidden&&['camera','counting','requesting'].includes(state)) {
      stop()
      set('choose','第六张照片','相机已暂停，轻点下方按钮重新开启')
    }
  }
  function unavailable(message) {
    stop()
    set('error','第六张照片',message)
  }
  async function camera() {
    stop()
    clearSource()
    const id=session
    if(!navigator.mediaDevices?.getUserMedia || !window.isSecureContext){
      set('choose','第六张照片','用系统相机拍摄，或从相册里选一张合照')
      native.click()
      return
    }
    set('requesting','第六张照片','正在打开相机…')
    try{
      const input=await navigator.mediaDevices.getUserMedia({video:{
        facingMode:{ideal:flip?'environment':'user'},width:{ideal:1600},height:{ideal:1600}
      },audio:false})
      if(session!==id){input.getTracks().forEach(track=>track.stop());return}
      stream=input
      const track=input.getVideoTracks()[0]
      const direction=track.getSettings().facingMode
      if(direction)flip=direction==='environment'
      video.classList.toggle('tk-mirror',!flip)
      track.addEventListener('ended',()=>{
        if(session===id)unavailable('相机已断开，请重新打开或从相册中选择')
      },{once:true})
      video.srcObject=stream
      video.muted=true
      await video.play()
      if(session===id)set('camera','第六张照片','靠近一点，按下快门后倒数三秒')
    }catch(e){
      if(session!==id)return
      const denied=['SecurityError','NotAllowedError'].includes(e.name)
      unavailable(denied?'没有相机权限。可以用手机拍好合照，再点「选照片」':'相机暂时不可用，请重试或从相册里选一张')
    }
  }
  function countdown() {
    set('counting','第六张照片','看镜头')
    action('cancel').focus({preventScroll:true})
    let n=3
    function tick() {
      if(n>0){count.textContent=n--;timeout=setTimeout(tick,1000);return}
      if(!video.videoWidth || video.readyState<2)return unavailable('没拍到，再试一次吧')
      const frame=document.createElement('canvas')
      frame.width=video.videoWidth
      frame.height=video.videoHeight
      const ctx=frame.getContext('2d')
      if(!ctx)return unavailable('无法拍摄，请试试从相册里选择')
      if(video.classList.contains('tk-mirror'))ctx.setTransform(-1,0,0,1,frame.width,0)
      ctx.drawImage(video,0,0)
      stop()
      select(frame)
    }
    tick()
  }
  async function importPhoto(event) {
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file||root.hidden)return
    stop()
    const id=session
    clearSource()
    set('album','第六张照片','正在打开照片…')
    const image=new Image()
    image.src=URL.createObjectURL(file)
    try{
      await waitForImage(image)
      if(session!==id){revokePhoto(image);return}
      select(image)
    }catch{
      revokePhoto(image)
      if(session===id)unavailable('这张照片打不开，请换一张 JPEG 或 PNG 照片')
    }
  }
  album.onchange=native.onchange=importPhoto

  // Crop coordinates are fractions of a square. The same transform feeds preview and print.
  function select(image) {
    source=image
    ratio=(image.naturalWidth||image.width)/(image.naturalHeight||image.height)
    slider.min=1/Math.max(ratio,1/ratio)
    slider.max=3
    cx=cy=.5
    zoom=1
    edit()
  }
  function edit() {
    revokePhoto(result)
    output=null
    set('edit','第六张照片','拖动照片，双指缩放调整位置')
    refresh()
  }
  function drawCrop(canvas) {
    const c=canvas.getContext('2d',{alpha:false})
    const w=Math.max(1,ratio)*zoom,h=Math.max(1,1/ratio)*zoom
    const sx=Math.abs(1-w)/2,sy=Math.abs(1-h)/2
    cx=clamp(cx,.5-sx,.5+sx)
    cy=clamp(cy,.5-sy,.5+sy)
    c.setTransform(canvas.width,0,0,canvas.height,0,0)
    c.imageSmoothingQuality='high'
    c.fillStyle=ink
    c.fillRect(0,0,1,1)
    c.drawImage(source,cx-w/2,cy-h/2,w,h)
  }
  function refresh() {
    zoom=clamp(zoom,+slider.min,+slider.max)
    slider.value=zoom
    drawCrop(crop)
  }
  slider.oninput=()=>{zoom=+slider.value;refresh()}
  function gesture(){
    const [a,b]=[...pointers.values()]
    if(!a)return null
    if(!b)return {...a,length:0}
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  crop.onpointerdown=e=>{
    if(state!=='edit')return
    crop.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    previous=gesture()
  }
  crop.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const current=gesture(),rect=crop.getBoundingClientRect()
    const next=previous.length?clamp(zoom*current.length/previous.length,+slider.min,+slider.max):zoom
    cx=(current.x-rect.left)/rect.width-( (previous.x-rect.left)/rect.width-cx)*next/zoom
    cy=(current.y-rect.top)/rect.height-( (previous.y-rect.top)/rect.height-cy)*next/zoom
    zoom=next
    previous=current
    refresh()
  }
  crop.onlostpointercapture=crop.onpointercancel=crop.onpointerup=e=>{
    pointers.delete(e.pointerId)
    previous=gesture()
  }

  async function finish() {
    const id=session
    set('printing','第六张照片','正在制作纪念票…')
    let panel,canvas
    try{
      await Promise.race([document.fonts?.load('48px "Great Vibes"').catch(()=>{}), new Promise(resolve=>setTimeout(resolve,1100))])
      if(session!==id)return
      panel=document.createElement('canvas')
      panel.width=panel.height=1225
      drawCrop(panel)
      canvas=drawTicket(panel,names)
      const blob=await canvasBlob(canvas,.96)
      if(session!==id)return
      output=new File([blob],'第六张照片-2027.jpg',{type:blob.type})
      result.src=URL.createObjectURL(output)
      await waitForImage(result)
      if(session!==id)return
      let canShare=false
      try {canShare=!!(navigator.share && navigator.canShare?.({files:[output]}))}catch{}
      set('result','我们的第六张照片','新年快乐',canShare?'轻点分享后选择「存储图像」，也可以长按图片':'下载纪念票，或长按图片保存')
      onPhoto?.(crop)
      action('share').hidden=!canShare
      action('download').classList.toggle('tk-cta',!canShare)
      root.scrollTop=0
    }catch{
      if(session===id){edit();footer.textContent='制作失败，请重试或换一张小一些的照片'}
    }finally{
      if(panel)panel.width=panel.height=1
      if(canvas)canvas.width=canvas.height=1
    }
  }

  const controls={
    close, album:()=>album.click(), start:()=>{flip=false;camera()},
    flip:()=>{flip=!flip;camera()}, shutter:countdown,
    cancel:()=>{clearTimeout(timeout);set('camera','第六张照片','靠近一点，按下快门后倒数三秒')},
    fill:()=>{zoom=1;cx=cy=.5;refresh()},
    fit:()=>{zoom=+slider.min;cx=cy=.5;refresh()},
    print:finish, edit,
    download:()=>{
      const link=document.createElement('a')
      link.download=output.name
      link.href=result.src
      root.append(link)
      link.click()
      link.remove()
      footer.textContent='也可长按上方图片，选择保存到照片'
    },
    share:async()=>{
      try {await navigator.share({files:[output]})}
      catch(e){if(e.name!=='AbortError')footer.textContent='分享暂不可用，试试下载或长按图片'}
    }
  }
  root.addEventListener('click',e=>{
    e.stopPropagation()
    const key=e.target.closest('[data-action]')?.dataset.action
    if(key)controls[key]?.()
  })
  for(const ev of ['pointerdown','pointerup','pointermove','touchstart','touchmove','touchend']) {
    root.addEventListener(ev,e=>e.stopPropagation())
  }
  return {open, close, get isOpen(){return !root.hidden}}
}
