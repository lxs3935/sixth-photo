// A riverside skyline in layers of increasing contrast, painted in a 1,800
// unit high coordinate system. Only the water is recomposited every frame.
const H = 1800, horizon = .765
const TAU = Math.PI * 2

function random(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}
function surface(width,height) {
  const c=document.createElement('canvas')
  c.width=width; c.height=height
  return c.getContext('2d')
}
function gradient(ctx,x0,y0,x1,y1,colors){
  const g=ctx.createLinearGradient(x0,y0,x1,y1)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  return g
}

function skyline(c,W) {
  const rand=random(92713)
  const amber='#ffc476', milk='#fffada', ice='#bcecff', rose='#ff82bd'
  const accent=['#53caff','#ff86be','#7768fe','#ddefff','#68abfd',amber]
  const rim=['#234f9c','#473b9d','#8b3d88','#3e64bf','#83638f']
  const range=(a,b)=>a+(b-a)*rand()
  const pick=a=>a[Math.floor(rand()*a.length)]
  function box(x,y,w,h,fill){
    c.fillStyle=fill;c.fillRect(x,y,w,h)
  }
  function path(points){
    c.beginPath();c.moveTo(points[0][0],points[0][1])
    for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1])
  }
  function stroke(points,width,ink){
    path(points); c.strokeStyle=ink;c.lineWidth=width;c.stroke()
  }
  function fill(points,ink){
    path(points); c.fillStyle=ink;c.fill()
  }
  function dot(x,y,r,color,squash=1){
    c.beginPath()
    c.ellipse(x,y,r,r*squash,0,0,TAU)
    c.fillStyle=color;c.fill()
  }
  function glow(x,y,r,color,a=1,squash=1){
    c.save()
    c.globalCompositeOperation='lighter'
    c.translate(x,y);c.scale(1,squash)
    const g=c.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0,color)
    g.addColorStop(.36,color+'7a')
    g.addColorStop(1,color+'00')
    c.globalAlpha*=a
    box(-r,-r,2*r,2*r,g)
    c.restore()
  }
  function lamp(x,y,color=amber,power=1){
    glow(x,y,12*power,color,.46)
    glow(x,y,3*power,color,.7)
    dot(x,y,1.2*power,milk)
  }
  function mist(y,h,colors){
    box(0,y,W,h,gradient(c,0,y,0,y+h,colors))
  }
  // Light pollution along the waterfront, behind and between the buildings.
  mist(-540,540,['#090e3900','#15235d14','#2c337f5c','#6754a0bb','#c9709599'])
  for(let x=-30;x<W+100;x+=140){
    glow(x,-54,range(220,375),pick(['#ff92b7','#526dff','#d674c3']),.18,.68)
  }
  // Position the landmark group near the centre on both tall and wide screens.
  const frame=Math.min(1120,W)
  const at=f=>W/2+(f-.5)*frame
  const sx=Math.min(1,W/800)
  function landmark(x,paint){
    c.save();c.translate(at(x),0);c.scale(sx,1);paint();c.restore()
  }
  // Lit and dark regions follow complete floors and vertical office stacks,
  // with a few broad reflected panels running the height of the facade.
  function offices(x,y,width,height,palette,spacing,rate=.68){
    const columns=Math.max(2,Math.floor(width/spacing))
    const dx=width/columns
    const bias=Array.from({length:columns},()=>rand())
    const dy=spacing*.94
    for(let row=y+dy*.85;row<y+height-dy*.4;row+=dy){
      const on=rand()
      const tint=rand()<.22 ? pick(palette):null
      if(on<.13)continue
      for(let j=0;j<columns;j++){
        if(rand()>rate*.83+bias[j]*.19)continue
        const light=tint || pick(palette)
        const l=c.globalAlpha
        c.globalAlpha*=range(.43,1)*(.37+.67*on)
        box(x+dx*(j+.18),row,dx*range(.4,.79),dy*range(.28,.55),light)
        c.globalAlpha=l
      }
    }
  }
  const cool=[ice,'#83a5ff','#d4ddff','#e9c7ff','#bcbdfc']
  const warm=[amber,'#ffae6c','#ffdfa6',milk,'#ea9d8f']
  function block(x,w,h,depth){
    const top=-h, side=w*range(.19,.41), cap=pick(accent)
    const paint=pick(rim)
    const palette=rand()<.64?cool:warm
    const lightSide=depth===0?'#253263':depth===1?'#112657':'#0b1639'
    const darkSide=depth===0?'#192854':depth===1?'#0a1535':'#070f2a'
    box(x,top,w,h,gradient(c,x,top,x,0,[darkSide,lightSide,darkSide]))
    box(x,top,side,h,darkSide)
    if(rand()<.82)box(x+range(.06,.26)*w,top-h*.04,w*.48,h*.04,darkSide)
    if(rand()<.42)box(x+w*.45,top-h*.12,.95,h*.12,darkSide)
    box(x,top,.76,h,paint)
    box(x+side,top,1.33,h,paint)
    offices(x,top+1,side,h-3,palette,depth===0?3.1:4,.43)
    offices(x+side+.5,top+1,w-side-.5,h-5,palette,depth===0?3.2:4.2,depth===2?.73:.58)
    if(depth>0&&rand()<.77){
      const y=top+range(1,5)
      box(x,y,w,.9,cap)
      if(rand()<.5)box(x,y+2,w,.75,cap)
      glow(x+w*.5,y,w*.8,cap,.23,.32)
      if(rand()<.5){
        box(x+w-1.2,y,1,h*.8,cap)
        if(rand()<.6)box(x+side,y,1.15,h*.72,cap)
      }
      if(h>95)lamp(x+.5,top,'#ff396b',.64)
    }
  }
  for(let x=-15;x<W;){
    const w=range(11,32)
    block(x,w,range(45,121)+18*Math.sin(x*.03),0)
    x+=w*range(.7,1.06)
  }
  mist(-184,184,['#626ddb00','#6f64bc73','#bd70ab8e'])
  for(let x=-30;x<W;){
    const w=range(16,45)
    let h=range(70,160)
    if(x>at(.29)&&x<at(.48))h*=.66
    if(Math.abs(x-W*.5)>frame*.44&&rand()<.38)h*=1.44
    block(x,w,h,1)
    x+=w*range(.8,1.04)
  }
  mist(-149,149,['#3f5acc00','#625ac262','#c174b289'])

  // Stepped steel pagoda and its antenna.
  landmark(.498,()=>{
    glow(0,-206,68,amber,.1,1.68)
    box(-.85,-277,1.7,62,amber)
    lamp(0,-277,'#ff568d',.85)
    for(let i=0;i<10;i++){
      const u=i/9,w=2+26*u**.74,y=-252+i*15+i*i*.68
      const h=17+i*1.45
      box(-w,y,w*2,h,gradient(c,-w,0,w,0,['#171e49','#5a4569','#222955','#101432']))
      for(let j=0;j<4;j++){
        box(-w,y+3.5*j+.5,w*2,.9,j===0?milk:'#bb9074')
      }
      for(let px=-w;px<=w;px+=4.4){
        box(px,y,2.1,h,'#141536')
        box(px,y,.81,h,amber)
      }
      box(-w-1,y,w*2+2,1.22,amber)
      stroke([[-w,y],[0,y-2],[w,y]],1.14,'#fff1be')
      glow(0,y,w*1.5,amber,.23,.25)
    }
  })
  // The Financial Center's aperture is left open all the way to the sky.
  landmark(.592,()=>{
    glow(0,-307,72,'#357bff',.27)
    const body=[[-32,-38],[-23,-311],[-17,-310],[-10,-276],[10,-276],
      [18,-307],[24,-306],[37,-38]]
    fill(body,gradient(c,-27,0,35,0,['#243f8e','#172755','#1b2967','#091536','#2656b3']))
    c.save();c.clip()
    offices(-30,-271,66,232,cool,3.85,.62)
    for(let y=-264;y<-40;y+=10.5)box(-31,y,68,.64,'#739dde')
    fill([[-23,-311],[24,-306],[30,-90],[26,-90]],'#0c257499')
    stroke([[-17,-307],[10,-167],[29,-37]],1.4,'#6ccfff')
    stroke([[23,-304],[7,-226],[-28,-54]],1.6,'#0e72ec')
    c.restore()
    fill([[-23,-311],[24,-306],[24,-297],[-23,-302]],'#3c83dd')
    stroke([[-32,-37],[-23,-311],[24,-306],[37,-38]],2.85,'#2887ff')
    stroke([[-32,-37],[-23,-311],[24,-306],[37,-38]],1.15,ice)
    stroke([[-18,-301],[-10,-276],[10,-276],[18,-298],[-18,-301]],1.72,ice)
    glow(0,-306,45,ice,.26,.4)
    lamp(-23,-311,ice,.75)
  })
  // Tapered tower, faceted glass, spiralling mullions and a luminous crown.
  landmark(.697,()=>{
    glow(0,-324,90,'#387afe',.27,1.57)
    const hull=new Path2D()
    hull.moveTo(-48,-20)
    hull.bezierCurveTo(-43,-115,-29,-192,-30,-351)
    hull.quadraticCurveTo(-5,-374,23,-356)
    hull.bezierCurveTo(25,-227,40,-159,44,-20)
    hull.closePath()
    c.save()
    c.clip(hull)
    box(-50,-368,100,350,gradient(c,-43,0,43,0,
      ['#3672ce','#243e98','#121c4a','#0f1340','#201955','#547ada']))
    offices(-47,-339,93,301,[...cool,amber,milk],3.08,.56)
    for(let y=-333;y<-40;y+=3.4){
      const q=3+Math.sin(y*.018)*3.6
      stroke([[-46,y],[0,y+q],[48,y-1]],.67,'#98d8ff92')
    }
    for(let j=-9;j<=12;j++){
      const x=j*6.4
      c.beginPath();c.moveTo(x-22,-355)
      c.bezierCurveTo(x-18,-278, x+29,-169, x+32,-25)
      c.lineWidth=j%6===1?2.3:1.08
      c.strokeStyle=j%6===1?'#9cdbff':j%2===0?'#113b9db6':'#56baff77'
      c.stroke()
    }
    for(let k=0;k<7;k++){
      const y=-324+45*k
      stroke([[-45,y-3],[3,y+1],[45,y-2]],2.6,'#0b153c')
      stroke([[-45,y-3],[3,y+1],[45,y-2]],.92,'#aaecff')
    }
    fill([[-35,-380],[37,-380],[31,-342],[-2,-334],[-36,-344]],gradient(c,0,-363,0,-337,
      ['#ecfff8','#7aeafa','#306dcc','#072a75']))
    c.restore()
    c.lineWidth=1.34;c.strokeStyle='#7ddeff';c.stroke(hull)
    c.beginPath();c.moveTo(-29,-351);c.quadraticCurveTo(-5,-336,23,-355)
    c.strokeStyle='#e1ffff';c.lineWidth=2.16;c.stroke()
    glow(-2,-355,58,'#85efff',.34,.46)
    lamp(20,-356,'#ff4776',.72)
  })

  // Oriental Pearl. Metallic spheres reflect pink bands of LED lights.
  landmark(.227,()=>{
    glow(0,-226,88,'#ff469c',.15,1.9)
    for(const d of [-1,1]){
      stroke([[0,-140],[d*51,0]],10,'#101936')
      stroke([[0,-140],[d*51,0]],3,'#af7cd4')
      stroke([[0,-140],[d*51,0]],1.45,ice)
    }
    box(-1.05,-387,2.1,105,'#fba3cb')
    box(-1.66,-364,3.32,61,'#ff5587')
    box(-2.37,-345,4.74,52,'#b999de')
    for(let y=-367;y<-298;y+=6.5)box(-1.6,y,3.2,2.13,milk)
    lamp(0,-387,'#ff145b',1.17)
    glow(0,-349,14,'#ff578a',.35,3)
    for(const d of [-1,0,1]){
      const x=d*8.2
      box(x-3,-245,6,243,gradient(c,x-3,0,x+3,0,
        ['#742d69','#e982a5','#fcdaac','#9e4980','#501e4e']))
      for(let y=-238;y<-6;y+=5.4)box(x-2.9,y,5.8,.93,'#31133f')
      stroke([[0,-302],[x,-240]],3.3,rose)
      stroke([[0,-303],[x,-240]],1.5,ice)
    }
    function orb(y,r,tint){
      glow(0,y,r*2.5,tint,.48)
      const g=c.createRadialGradient(-r*.3,y-r*.28,r*.012,0,y,r)
      g.addColorStop(0,'#fff2e4');g.addColorStop(.35,'#ff9bb7')
      g.addColorStop(.66,tint);g.addColorStop(.91,'#aa296e');g.addColorStop(1,'#4a2055')
      dot(0,y,r,g)
      for(let j=-4;j<=4;j++){
        const v=j*.195,w=r*Math.sqrt(1-v*v)
        const py=y+v*r
        box(-w,py,2*w,Math.max(.7,r*.042),j%2===0?'#772354':'#ffa7c7')
        for(let i=-w+1;i<w;i+=2.45)box(i,py,1.16,1.11,rand()<.72?milk:rose)
      }
      for(const d of [-1,1]){
        const w=r*.885
        box(-w,y+d*r*.64-1.66,w*2,3.16,'#201a4b')
        box(-w,y+d*r*.64,w*2,1.12,milk)
      }
      glow(-r*.33,y-r*.36,r*.77,'#ffd7dc',.36)
    }
    orb(-302,8.3,'#e5579c')
    orb(-236,22.6,'#fe457b')
    orb(-119,29.6,'#eb388f')
    for(const d of [-1,0,1])orb(-66+d*9,6,'#f447ab')
  })
  mist(-135,135,['#8a74f800','#865dc642','#e997c86c'])

  for(let x=-28;x<W;){
    const w=range(19,54)
    const side=Math.abs(x-W*.5)
    const cover=Math.abs(x+w*.5-at(.227))<46
    const h=cover ? range(26,51):side<frame*.38 ? range(29,93):range(50,134)
    block(x,w,h,2)
    x+=w+range(-5,4)
  }
  // Bund rooflines: successive thin cornices, trees and lamps on the quay.
  const trim=random(913)
  for(let x=-10;x<W;){
    const w=range(21,69),h=range(14,37)
    if(trim()<.32){
      x+=w*.46
      continue
    }
    const d=trim()
    box(x,-h,w,h,'#151733')
    box(x,-h,w,1.32,amber)
    box(x,-h+2.72,w,.8,milk)
    for(let j=3;j<w-1;j+=4.2){
      box(x+j,-h+4,1.8,h-5,rand()<.68?'#d68b59':'#774334')
      for(let y=-h+6;y<-2;y+=4.1)if(rand()<.48)box(x+j-1.6,y,1.66,1.8,milk)
    }
    if(d>.67){
      const a=x+w*.59
      box(a-8,-h-7,16,7,'#755348')
      box(a-8,-h-7,16,1.3,amber)
      if(d>.87){
        dot(a,-h-7,7,'#bc8b5e')
        dot(a,-h-7,4,'#372d3e')
        box(a-.5,-h-18,1,4,milk)
      }
    }else if(rand()<.39){
      fill([[x+w*.1,-h],[x+w*.48,-h-7],[x+w*.91,-h]],'#d38655')
      stroke([[x+w*.1,-h],[x+w*.48,-h-7],[x+w*.91,-h]],.93,milk)
    }
    glow(x+w*.5,-h,w*.88,amber,.23,.45)
    x+=w+range(.18,4.2)
  }
  box(0,-8,W,8,'#080e23')
  for(let x=0;x<W;x+=range(2,6)){
    dot(x,-7,range(1,5),'#0a1427')
    if(rand()<.55)box(x,-5,range(1,4),.95,pick([amber,amber,milk,rose]))
  }
  for(let x=0;x<W;x+=12.4){
    box(x,-11,.85,9,'#ab785b')
    lamp(x,-11,rand()<.92?amber:ice,range(.68,1))
  }
  box(0,-1.56,W,.77,'#eab78c')
  for(let x=0;x<W;x+=range(20,48))glow(x,-4,range(32,58),amber,.18,.29)
}

function river(city,shore){
  const rand=random(3016), W=city.width, H=city.height-shore
  // Soften reflected lights horizontally, then compress them into ribbons.
  const mirror=surface(Math.ceil(W*.63),H)
  mirror.translate(0,H);mirror.scale(1,-1)
  mirror.drawImage(city,0,shore-H,W,H,0,0,mirror.canvas.width,H)
  const water=surface(W,H)
  water.fillStyle=gradient(water,0,0,0,H,
    ['#171e40','#10183b','#0b1331','#060d21','#03071a'])
  water.fillRect(0,0,W,H)
  const lines=[]
  for(let y=0;y<H;){
    const z=y/H
    const h=Math.min(Math.ceil((.55+rand()*.83)*(1+z*3.35)*Math.min(1.6,H/380)),H-y)
    lines.push({y,h,z,speed:1.25+rand()*.49,phase:rand()*TAU,
      amp:(.001+.017*z)*H, wind:rand()*.036-.015,
      piece:Math.round(W*rand()),k:rand()})
    y+=h
  }
  // The luminous strip beneath the bank is broken up by independent ripples.
  for(let i=0;i<W*3;i++){
    const y=rand()**1.95*H,z=y/H
    water.globalAlpha=rand()*(.07+.16*(1-z))
    water.fillStyle=rand()>.41?'#7471a5':'#000219'
    water.fillRect(rand()*W,y,2+rand()*H*(.023+.095*z),rand()*1.21+.4)
  }
  // Tiny arcs of amber light near the quayside break up the horizon.
  for(let i=0;i<W*.25;i++){
    const x=rand()*W
    water.fillStyle=rand()>.28?'#ffb76e':'#fb89b4'
    for(let j=0;j<8;j++){
      water.globalAlpha=.06+rand()*.26
      water.fillRect(x+(rand()-.5)*H*.019,rand()**2*H*.19,1+rand()*H*.032,.5+rand()*1.15)
    }
  }
  water.globalAlpha=1
  const mw=mirror.canvas.width
  return function ripples(ctx,t){
    ctx.drawImage(water.canvas,0,shore)
    ctx.globalCompositeOperation='lighter'
    for(const line of lines){
      const {y,h,z,phase,speed,amp,wind,k}=line
      const wave=Math.sin(t*speed+phase), swell=Math.sin(49*z-1.08*t)
      const A=wave*amp + H*wind*z + amp*swell*.53
      const b=Math.max(0,Math.min(H-2,Math.round(z*H*.83+amp*(wave*3.6+2*swell+5*(k-.5)))))
      const pad=Math.min(W*.08,H*(.002+.048*z))
      ctx.globalAlpha=Math.min(.79,(.29+k*.51+.11*wave)*(1-.74*z))
      const inset=pad*mw/W
      const origin=inset-A*mw/W, span=mw-2*inset
      const split=line.piece
      const fraction=split/W
      if(split)ctx.drawImage(mirror.canvas,origin,b,span*fraction,Math.min(H-b,h+1),0,shore+y,split,h)
      const rightY=Math.max(0,Math.min(H-h,Math.round(b+Math.cos(phase+1.3*t)*amp*3)))
      if(split<W)ctx.drawImage(mirror.canvas,inset+A*mw/W+span*fraction,rightY,span*(1-fraction),h,split,shore+y,W-split,h)
      ctx.globalAlpha=(1-z)*(.19+.12*wave)
      ctx.drawImage(mirror.canvas,0,Math.floor(b*.245),mw,h,-A*.75-pad,shore+y,W+2*pad,h)
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
  }
}

export function createCity(canvas) {
  const ctx=canvas.getContext('2d')
  let paintWater, last=-100
  function resize(w,h,dpr=1) {
    if(w<1 || h<1)return
    const ratio=Math.min(3,dpr,Math.sqrt(3400000/(w*h)))
    const width=Math.max(1,Math.round(w*ratio)), height=Math.max(10,Math.round(h*ratio))
    if(width===canvas.width&&height===canvas.height&&paintWater)return
    canvas.width=width;canvas.height=height
    const shore=Math.round(height*horizon),size=height/H
    ctx.save()
    ctx.translate(0,shore);ctx.scale(size,size)
    skyline(ctx,width/size)
    ctx.restore()
    paintWater=river(canvas,shore)
    last=-100
    update(0)
  }
  function update(t) {
    if(!paintWater || Math.abs(t-last)<.032)return
    last=t
    paintWater(ctx,t)
  }
  return {resize,update}
}
