import * as THREE from 'three';

const { sin, cos, PI, atan2, hypot } = Math;
const { clamp, lerp } = THREE.MathUtils;
const V = THREE.Vector3;
const up = new V(0, 1, 0);
const FUR = 0, SATIN = 1, METAL = 2, GLINT = 3, EYE = 4;

// One material and one draw per joint. The moonlit edges stay readable even
// when the kitten runs through the shadow behind the tree.
function makeCoat() {
  return new THREE.ShaderMaterial({
    uniforms: { gaze: { value: new THREE.Vector2() } },
    vertexShader: `
      attribute vec4 finish;
      varying vec4 paint;
      varying vec3 N, V;
      uniform vec2 gaze;
      void main(){
        paint = finish;
        if (finish.w > 3.5) paint.xy -= gaze;
        N = normalMatrix * normal;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        V = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec4 paint;
      varying vec3 N,V;
      float spot(vec2 p, float r){ return 1.-smoothstep(r-.024,r+.024,length(p)); }
      void main(){
        vec3 n = normalize(N), v = normalize(V);
        vec3 l = normalize(vec3(-.68,.83,.42));
        float d = clamp(dot(l,n),0.,1.);
        float rim = 1.-max(0.,dot(n,v));
        float a = max(0., dot(n,normalize(v+l)));
        vec3 c = paint.rgb;
        if (paint.w < .5) {
          c *= .38+1.12*d*d;
          c += vec3(.013,.019,.045)*pow(a,8.);
          c += vec3(.025,.05,.14)*pow(rim,2.);
          c += vec3(.31,.51,.96)*pow(rim,4.)*(.15+.85*d);
          c += vec3(.035,.03,.057)*max(0.,-n.y)*rim;
        } else if (paint.w < 2.5) {
          c *= .48+.74*d;
          c += vec3(.22,.35,.72)*pow(rim,3.);
          if(paint.w>1.5) {
            c *= .43+1.3*smoothstep(.08,.23,abs(n.y+.21*n.x));
            c += vec3(1.)*pow(a,35.)+.5*pow(rim,4.);
          } else c += vec3(.14)*pow(a,18.);
        } else if (paint.w > 3.5) {
          vec2 uv = paint.xy;
          float r = length(uv);
          vec3 blue = mix(vec3(.09,.86,1.),vec3(.018,.08,.39),smoothstep(-.84,.45,uv.y));
          blue *= .92+.08*sin(atan(uv.y,uv.x)*39.);
          c = mix(blue,vec3(.002,.004,.021), smoothstep(.77,.93,r));
          c = mix(c,vec3(.001,.002,.012),spot((uv-vec2(0.,.1))*vec2(1.19,.88),.64));
          c *= 1.-.65*smoothstep(-.15,.72,uv.y);
          c += vec3(.13,.18,.35)*smoothstep(.12,.66,uv.y);
          c += vec3(1.4)*spot(uv-vec2(-.29,.35),.197);
          c += vec3(.9,1.,1.)*spot(uv-vec2(.31,-.36),.086);
        }
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

// Bake the little details that share a joint into a single indexed mesh.
function sculpt(parent, coat) {
  const position = [], normal = [], finish = [], indices = [];
  function add(geo, color, kind, center, size = [1, 1, 1], angles = [0, 0, 0]) {
    const offset = position.length / 3;
    const p = geo.attributes.position, tint = new THREE.Color(color);
    for (let i=0; i<p.count; ++i) {
      if (kind === EYE) finish.push(p.getX(i), p.getY(i), 0, kind);
      else if (geo.attributes.color) {
        const c=geo.attributes.color;
        finish.push(c.getX(i),c.getY(i),c.getZ(i),kind);
      } else finish.push(tint.r, tint.g, tint.b, kind);
    }
    geo.scale(...size).rotateX(angles[0]).rotateY(angles[1]).rotateZ(angles[2]).translate(...center);
    for (const x of p.array) position.push(x);
    for (const x of geo.attributes.normal.array) normal.push(x);
    for (const i of geo.index.array) indices.push(offset + i);
    geo.dispose();
  }
  function oval(color, kind, center, size, angles, steps = 12) {
    add(new THREE.SphereGeometry(1, steps, Math.ceil(steps*.66)),color,kind,center,size,angles);
  }
  function thread(color, kind, points, radius) {
    const path = new THREE.CatmullRomCurve3(points.map(x=>new V(...x)));
    add(new THREE.TubeGeometry(path, 10, radius, 5, false),color,kind,[0,0,0]);
  }
  function mesh() {
    const g = new THREE.BufferGeometry();
    g.setIndex(indices);
    g.setAttribute('position', new THREE.Float32BufferAttribute(position,3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal,3));
    g.setAttribute('finish', new THREE.Float32BufferAttribute(finish,4));
    const element = new THREE.Mesh(g, coat);
    parent.add(element);
    return element;
  }
  return {add, oval, thread, mesh};
}

const ink = 0x161c32, silver = 0xc0d6ff, gold = 0xffc85d;
function makeEar(parent, coat, side) {
  const ear = sculpt(parent,coat);
  // Mould the velvet lining into the front of the ear.
  const g = new THREE.SphereGeometry(1, 32, 24);
  const p = g.attributes.position, colors=[];
  const velvet=new THREE.Color(0xdb83ac), tip=new THREE.Color(ink);
  for (let i=0;i<p.count;++i) {
    const t = .5+.5*p.getY(i);
    const width = 1.21-.98*t;
    const inset=THREE.MathUtils.smoothstep(p.getZ(i),.55,.72);
    const color=tip.clone().lerp(velvet,inset);
    colors.push(color.r,color.g,color.b);
    p.setXYZ(i, p.getX(i)*width+side*(.7*t-.12),
      t, p.getZ(i)*width-.31*t-.16*inset);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  ear.add(g,ink,FUR,[0,0,0],[.124,.252,.088]);
  for (let j=0; j<3; ++j) {
    ear.oval(0x454d7b,FUR,[side*(.023-j*.019),.077-j*.014,.05],
      [.008,.029-j*.004,.008],[0,0,side*(-.62+j*.29)],8);
  }
  const e=ear.mesh();
  e.position.set(side*.139,.062,-.015);
  return e;
}

function makeFace(parent, coat) {
  const face=sculpt(parent,coat);
  const shape=new THREE.SphereGeometry(1,44,48);
  const p=shape.attributes.position;
  for (let i=0;i<p.count;++i) {
    const y=p.getY(i), x=p.getX(i);
    const fur=y<-.09 && y>-.61 ? Math.pow(Math.abs(x),5)*(.5+.5*cos(y*32)) : 0;
    p.setX(i,x*(1-.138*y-.12*y*y+.134*fur));
  }
  shape.computeVertexNormals();
  face.add(shape,ink,FUR,[0,0,0],[.243,.215,.213]);
  const eyes = [], ears = [];
  for (const s of [-1,1]) {
    ears.push(makeEar(parent,coat,s));
    const eye=sculpt(parent,coat);
    eye.oval(0xffffff,EYE,[0,0,0],[.060,.067,.025],undefined,24);
    const e=eye.mesh();
    e.position.set(s*.101,-.018,.187);
    e.rotation.set(.05,s*.386,s*.081,'YXZ');
    eyes.push(e);
    // Cheeks, whisker pads and tapered wisps of outer fur.
    face.oval(0x212943,FUR,[s*.029,-.079,.192],[.052,.038,.045]);
    for (let i=0; i<3; ++i) {
      const y=-.067-.014*i;
      face.oval(0x92a9d2,SATIN,[s*(i===1 ? .064 : .052),y,.228],[.003,.003,.002],undefined,6);
      face.thread(0xbfd4f8,SATIN,[[s*.06,y,.217],[s*.174,y+.009-i*.013,.228],
        [s*(.326-.016*i),y+.045-.048*i,.183]],.0015);
    }
    face.thread(0xa6a1bb,SATIN,[[0,-.087,.239],[s*.018,-.097,.234],[s*.034,-.09,.236]],.0027);
  }
  face.oval(0xe191ae,SATIN,[0,-.073,.237],[.019,.012,.012],undefined,12);
  face.thread(0xd3abc5,SATIN,[[0,-.076,.239],[0,-.083,.239],[0,-.089,.239]],.0026);
  // A small silver-backed flower with two blue leaves, like the painting.
  for (let i=0;i<2;++i) {
    face.oval(0x3481bb,SATIN,[.137+i*.069,.171-i*.053,.12],[.017,.048,.014],[0,0,.57-i*2.3]);
  }
  for (let j=0;j<5;++j) {
    const a=j*2*PI/5;
    face.oval(j%2?0xb8a2fc:0x9a9bfa,SATIN,
      [.168+.025*sin(a),.139+.025*cos(a),.138-.012*sin(a)],
      [.018,.028,.014],[0,.36,-a]);
  }
  face.oval(gold,METAL,[.17,.139,.154],[.015,.015,.013]);
  face.mesh();
  return { eyes, ears };
}

function makeCollar(parent,coat){
  const necklace=sculpt(parent,coat);
  for (const d of [-1,0,1]) {
    necklace.add(new THREE.TorusGeometry(.143,d===0 ? .019 : .008,8,36),
      d===0?0x5262ab:silver,d===0?SATIN:METAL,[0,d*.016,0],[1,1.02,1],[PI/2,0,0]);
  }
  necklace.add(new THREE.TorusGeometry(.018,.005,6,15),gold,METAL,[0,-.021,.16]);
  const collar=necklace.mesh();
  const pendant=sculpt(collar,coat);
  pendant.oval(gold,METAL,[0,-.039,0],[.041,.041,.04],undefined,20);
  pendant.add(new THREE.TorusGeometry(.042,.0035,6,24),gold,METAL,[0,-.04,0],[1,1,1],[PI/2,0,0]);
  pendant.oval(0x402537,SATIN,[0,-.054,.037],[.007,.007,.004]);
  pendant.thread(0x402537,SATIN,[[0,-.054,.038],[0,-.062,.033],[0,-.078,.016]],.0026);
  const bell=pendant.mesh();
  bell.position.set(0,-.033,.163);
  return { collar,bell };
}

function makeTail(parent,coat) {
  const points = Array.from({length:7},()=>new V());
  const path = new THREE.CatmullRomCurve3(points);
  const g = new THREE.BufferGeometry(), steps=34, sides=10;
  const position = new THREE.BufferAttribute(new Float32Array((steps+1)*sides*3),3);
  const normal = new THREE.BufferAttribute(new Float32Array(position.array.length),3);
  const paint=[], indices=[];
  const col=new THREE.Color(ink);
  for(let i=0;i<=steps;++i) {
    for(let j=0;j<sides;++j) {
      paint.push(col.r,col.g,col.b,FUR);
      if(i<steps) {
        const a=i*sides+j, b=i*sides+(j+1)%sides;
        indices.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',position.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal',normal.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('finish',new THREE.Float32BufferAttribute(paint,4));
  const tail = new THREE.Mesh(g,coat);
  tail.frustumCulled=false;
  parent.add(tail);
  const a=new V(), b=new V(), n=new V(), tangent=new V(), center=new V(), delta=new V();
  return (t,run,stride)=>{
    const tip=.048*sin(t*1.8);
    const whip=.059*sin(stride-1);
    points[0].set(0,lerp(.133,.248+whip*.25,run),lerp(-.147,-.25,run));
    points[1].set(lerp(.17,.02,run),lerp(.082,.30+whip*.4,run),lerp(-.179,-.367,run));
    points[2].set(lerp(.328,.032,run),lerp(.097,.36+whip*.6,run),lerp(-.13,-.483,run));
    points[3].set(lerp(.402,.06,run),lerp(.21,.42+whip*.8,run),lerp(-.055,-.591,run));
    points[4].set(lerp(.412+tip*.3,.079,run),lerp(.354,.488+whip,run),lerp(-.02,-.703,run));
    points[5].set(lerp(.378+tip,.091,run),lerp(.444+tip*.38,.54+whip,run),lerp(.008,-.806,run));
    points[6].set(lerp(.317+tip,.08,run),lerp(.486+tip*.48,.52+whip,run),lerp(.04,-.912,run));
    a.copy(up);
    for(let i=0;i<=steps;++i){
      const u=i/steps;
      path.getPoint(u,center);
      path.getTangent(u,tangent);
      b.crossVectors(tangent,a).normalize();
      a.crossVectors(b,tangent);
      const radius=(.056-.017*u)*Math.sqrt(Math.max(0,1-Math.pow(u,28)));
      for(let j=0;j<sides;++j) {
        const angle=2*PI*j/sides;
        n.copy(a).multiplyScalar(cos(angle)).addScaledVector(b,sin(angle));
        const index=i*sides+j;
        normal.setXYZ(index,n.x,n.y,n.z);
        delta.copy(center).addScaledVector(n,radius);
        position.setXYZ(index,delta.x,delta.y,delta.z);
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

function makeLeg(parent,coat,s,hind){
  function segment(){
    const part=sculpt(parent,coat);
    part.oval(ink,FUR,[0,0,0],[1,1,1],undefined,16);
    return part.mesh();
  }
  const upper=segment(), lower=segment(), foot=sculpt(parent,coat);
  foot.oval(ink,FUR,[0,0,0],[.054,.041,.071]);
  for (let i=-1; i<=1; ++i)
    foot.oval(0x242d48,FUR,[.029*i,-.011,.04],[.022,.029,.034-Math.abs(i)*.006],undefined,8);
  const pad=foot.mesh();
  const start=new V(), joint=new V(), end=new V(), direction=new V();
  function connect(part,from,to,width,depth) {
    direction.subVectors(to,from);
    part.position.lerpVectors(from,to,.5);
    part.scale.set(width,direction.length()*.5+width*.89,depth);
    part.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  return (run,stride,lift)=>{
    const phase=stride + (hind?PI:0)+s*.62;
    const step=sin(phase), flex=Math.max(0,cos(phase));
    const x=s*lerp(hind ? .134 : .078,.081,run);
    const footY=.041+run*.114*flex;
    const footZ=lerp(hind ? .027 : .155,(hind ? -.199 : .199)+step*.188,run);
    const spread=hind?-1:1;
    start.set(x,lerp(hind ? .259 : .37,.297+lift,run),lerp(hind ? -.083 : .047,.178*spread,run));
    end.set(x,footY,footZ-.021);
    joint.set(x,lerp(hind ? .119 : .20,(start.y+footY)/2,run),
      lerp(hind ? -.104 : .112,(start.z+footZ)/2-spread*(.06+.043*flex),run));
    const width = lerp(hind ? .092 : .052,hind ? .065 : .053,run);
    connect(upper,start,joint,width,hind ? lerp(.139,.081,run) : .061);
    connect(lower,joint,end,.046,.051);
    pad.position.set(x,footY,footZ);
    pad.rotation.x=run*flex*.6;
  };
}

/** Height ~1 when seated. Faces +Z at rest, turns to +X for its run cycle.
 *  look is a direction in root space, run is a continuous weight in [0,1]. */
export function createCat() {
  const root=new THREE.Group(), rig=new THREE.Group(), head=new THREE.Group();
  root.name='Nocturne';
  root.add(rig);
  rig.add(head);
  const coat = makeCoat();
  const {eyes,ears}=makeFace(head,coat);
  const {collar,bell}=makeCollar(rig,coat);
  const tail=makeTail(rig,coat);
  const torso=sculpt(rig,coat);
  const pear=new THREE.SphereGeometry(1,24,20);
  const p=pear.attributes.position;
  for(let i=0;i<p.count;++i) {
    const f=1-p.getY(i)*.24;
    p.setXYZ(i,p.getX(i)*f,p.getY(i),p.getZ(i)*f);
  }
  pear.computeVertexNormals();
  torso.add(pear,ink,FUR,[0,0,0],[.173,.285,.175]);
  // A handful of constellations in the midnight fur.
  for(let i=0;i<22;++i) {
    const a=i*2.4, h=.21*sin(i*5.41), r=(1-.24*h/.285)*Math.sqrt(1-(h/.285)**2);
    const v=[.173*r*sin(a),h,.175*r*cos(a)], size=i%4===0 ? .0052 : .0027;
    torso.oval(i%3===0?0xf5dfb6:0x9bbff7,GLINT,v,[size,size,size],undefined,6);
  }
  const body=torso.mesh();
  const legs=[makeLeg(rig,coat,-1,false),makeLeg(rig,coat,1,false),
    makeLeg(rig,coat,-1,true),makeLeg(rig,coat,1,true)];
  const ahead=new V(-.65,.7,.58);
  function update(t,run=0,look=ahead){
    const stride=t*2*PI*2.26;
    const lift=.026*sin(2*stride-.44);
    const breath=.005*sin(t*2.92);
    const yaw=run*PI/2;
    rig.rotation.y=yaw;
    body.position.set(0,lerp(.302+breath,.297+lift,run),-.032);
    body.rotation.x=lerp(.303,1.421+.084*cos(stride*2),run);
    body.scale.y=lerp(1+breath,.98+.065*sin(2*stride),run);
    body.scale.x=lerp(1,.85,run);
    collar.position.set(0,lerp(.477+breath,.344+lift,run),lerp(.042,.185,run));
    collar.rotation.x=lerp(.18,1.04,run);
    bell.rotation.x=-collar.rotation.x+.04+.19*run*sin(stride);
    bell.rotation.z=.056*sin(t*2.92)+.33*run*cos(stride);
    head.position.set(0,lerp(.678+breath,.412+lift*.73,run),lerp(.072,.348,run));
    const x=cos(yaw)*look.x-sin(yaw)*look.z;
    const z=sin(yaw)*look.x+cos(yaw)*look.z;
    const angle=atan2(x,Math.max(z,.33*hypot(x,look.y,z)));
    const pitch=-atan2(look.y,hypot(x,z));
    head.rotation.set(clamp(pitch*.48,-.41,.24)*(1-.55*run)+.018*sin(t*2),
      angle*lerp(.61,.23,run),.064*sin(t*1.69)+.052*(1-run),'YXZ');
    coat.uniforms.gaze.value.set(clamp(angle*.13,-.13,.13),clamp(-pitch*.15,-.13,.13));
    const blink = Math.max(0, 1-Math.abs((t+1.2)%4.38-3.28)/.106);
    for(let i=0;i<2;++i){
      eyes[i].scale.y=1-.94*blink;
      const twitch=Math.pow(Math.max(0,sin(t*2.33+i*1.76)),18);
      ears[i].rotation.set(-.09-.21*run,.04*sin(t*1.82),(2*i-1)*(-.059-.20*twitch));
    }
    for(const leg of legs) leg(run,stride,lift);
    tail(t,run,stride);
  }
  update(0);
  return {root,update};
}
