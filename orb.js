'use strict';
(()=>{
let mode='calm',listening=false;
/* ---------- orb: golden holographic wire-sphere. Drag to rotate, scroll or pinch to zoom, hover to probe, tap to wake ---------- */
const cv=Object.assign(document.createElement('canvas'),{width:680,height:680}),g=cv.getContext('2d'),W=680,CX=340,CY=340,BASE=200;
let sd=11;const rnd=()=>{sd=sd+0x6D2B79F5|0;let a=Math.imul(sd^sd>>>15,1|sd);a=a+Math.imul(a^a>>>7,61|a)^a;return((a^a>>>14)>>>0)/4294967296};
const sstep=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const TAU=Math.PI*2,DEG=Math.PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const GOLD=[255,176,34],AMBER=[255,134,16],HOT=[255,238,198];
const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a<0?0:a>1?1:a})`;
const mixc=(a,b,m)=>[a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m,a[2]+(b[2]-a[2])*m];
const mRx=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,-s,0,s,c]};
const mRy=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0,1,0,-s,0,c]};
const mRz=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,s,c,0,0,0,1]};
const mMul=(A,B)=>{const R=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return R};
const sph=(lat,lon,r)=>[r*Math.cos(lat)*Math.cos(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.sin(lon)];
const randDir=()=>{const y=rnd()*2-1,a=rnd()*TAU,r=Math.sqrt(1-y*y);return[Math.cos(a)*r,y,Math.sin(a)*r]};

/* ---- geometry: a handful of groups, each a cloud of points joined by line segments ---- */
const groups=[],paths=[];
function mkGroup(o){
  const G=Object.assign({col:GOLD,part:4,al:1,ox:0,oy:0,sc:1,alpha:1,maxA:.8,lw:1,tilt:[0,0,0],spin:0,breath:true,ripple:true,x:[],y:[],z:[],sa:[],sb:[],sw:[],dots:[]},o);
  G.add=(x,y,z)=>{G.x.push(x);G.y.push(y);G.z.push(z);return G.x.length-1};
  G.seg=(a,b,w)=>{G.sa.push(a);G.sb.push(b);G.sw.push(w===undefined?.45+.55*rnd():w)};
  G.dot=(i,s)=>G.dots.push([i,s]);
  groups.push(G);return G;
}
function fin(G){
  const n=G.x.length;G.n=n;
  G.X=Float32Array.from(G.x);G.Y=Float32Array.from(G.y);G.Z=Float32Array.from(G.z);
  G.R=new Float32Array(n);G.inv=new Float32Array(n);
  for(let i=0;i<n;i++){const r=Math.hypot(G.x[i],G.y[i],G.z[i]);G.R[i]=r;G.inv[i]=r>.05?1/r:0}
  G.sx=new Float32Array(n);G.sy=new Float32Array(n);G.sz=new Float32Array(n);G.gl=new Float32Array(n);
  G.SA=Uint16Array.from(G.sa);G.SB=Uint16Array.from(G.sb);G.SW=Float32Array.from(G.sw);G.lv=new Uint8Array(G.sa.length);
  G.Tm=mMul(mRz(G.tilt[2]),mMul(mRx(G.tilt[0]),mRy(G.tilt[1])));G.ang=rnd()*6;
}

/* broken lat/long wireframe: lines that stutter on and off like a glitching hologram */
function broken(G,r,nLon,nLat,pOff,pOn,jit,sparkRings){
  const N=28,run=(ids,closed)=>{
    let on=rnd()<.7;const L=ids.length-(closed?0:1);
    for(let k=0;k<L;k++){on=on?rnd()>pOff:rnd()<pOn;if(on)G.seg(ids[k],ids[(k+1)%ids.length],.35+.65*rnd())}
  };
  for(let i=0;i<nLon;i++){
    const lon=i/nLon*TAU+(rnd()-.5)*.05,rr=r*(1+(rnd()-.5)*jit),ids=[];
    for(let k=0;k<=N;k++)ids.push(G.add(...sph((-84+168*k/N)*DEG,lon,rr)));
    run(ids,false);
  }
  for(let j=0;j<nLat;j++){
    const lat=(-76+152*(j+.5)/nLat)*DEG,rr=r*(1+(rnd()-.5)*jit),M=64,ids=[];
    for(let k=0;k<M;k++)ids.push(G.add(...sph(lat,k/M*TAU,rr)));
    run(ids,true);
    if(sparkRings&&rnd()<.35)paths.push({G,idx:ids,closed:true,sp:26});
  }
}
/* fractured facets: a scatter of points joined to their nearest neighbours, with gaps */
function mesh(G,r,count,jit,drop){
  const ids=[],v=[];
  for(let i=0;i<count;i++){
    const y=1-2*(i+.5)/count,rr=Math.sqrt(1-y*y),a=i*2.39996+rnd()*.15,k=r*(1+(rnd()-.5)*jit);
    const dx=Math.cos(a)*rr,dz=Math.sin(a)*rr;v.push([dx,y,dz]);ids.push(G.add(dx*k,y*k,dz*k));
    G.dot(ids[i],.7+rnd()*1.1);
  }
  const dp=(i,j)=>v[i][0]*v[j][0]+v[i][1]*v[j][1]+v[i][2]*v[j][2],seen=new Set();
  for(let i=0;i<count;i++){
    const near=v.map((_,j)=>j).filter(j=>j!==i).sort((p,q)=>dp(i,q)-dp(i,p)).slice(0,3);
    for(const j of near){const key=i<j?i+'-'+j:j+'-'+i;if(!seen.has(key)&&rnd()>drop){seen.add(key);G.seg(ids[i],ids[j],.3+.5*rnd())}}
  }
}

const dust=mkGroup({dust:true,spin:.02,breath:false,ripple:false});
const DUSTN=720;for(let i=0;i<DUSTN;i++){const r=.1+1.25*Math.pow(rnd(),.8),v=randDir();dust.add(v[0]*r,v[1]*r,v[2]*r)}
dust.tw=Float32Array.from({length:DUSTN},()=>.6+rnd()*2.4);dust.ph=Float32Array.from({length:DUSTN},()=>rnd()*TAU);dust.dsz=Float32Array.from({length:DUSTN},()=>.7+rnd()*1.3);

const s3=mkGroup({col:AMBER,alpha:.8,maxA:.55,lw:.8,spin:-.05,tilt:[.3,0,.2]});broken(s3,.56,9,6,.2,.2,.04);
const s2=mkGroup({col:GOLD,alpha:.85,maxA:.6,lw:.85,spin:.06,tilt:[-.2,0,.4]});broken(s2,.8,13,8,.2,.28,.05);
const sh=mkGroup({alpha:1,maxA:.7,lw:.9});broken(sh,1,22,13,.13,.24,.025,true);mesh(sh,1,170,.05,.3);

/* circuit traces: right-angled paths that crawl across the outer surface */
const tr=mkGroup({alpha:1,maxA:.95,lw:1.25});
for(let q=0;q<46;q++){
  let lat=(rnd()-.5)*2.3,lon=rnd()*TAU,axis=rnd()<.5?0:1,dir=rnd()<.5?-1:1;const R=1+rnd()*.035;
  const idx=[tr.add(...sph(lat,lon,R))];tr.dot(idx[0],1.1+rnd());
  for(let s=0,n=4+((rnd()*10)|0);s<n;s++){
    const len=(3+((rnd()*13)|0))*DEG;
    if(axis===0)lon+=dir*len/Math.max(.35,Math.cos(lat));else lat=clamp(lat+dir*len,-1.3,1.3);
    idx.push(tr.add(...sph(lat,lon,R)));tr.seg(idx[idx.length-2],idx[idx.length-1],.65+.35*rnd());
    if(rnd()<.55)axis^=1;if(rnd()<.5)dir=-dir;
  }
  tr.dot(idx[idx.length-1],1.4+rnd()*1.2);paths.push({G:tr,idx,closed:false,sp:7+rnd()*5});
}

/* shards: short bright fragments flying around the boundary */
const sd2=mkGroup({alpha:1,maxA:.9,lw:1.1,spin:.03});
for(let q=0;q<170;q++){
  const v=randDir(),r=.93+rnd()*.26,d=randDir(),l=.03+rnd()*.1,a=sd2.add(v[0]*r,v[1]*r,v[2]*r),b=sd2.add(v[0]*r+d[0]*l,v[1]*r+d[1]*l,v[2]*r+d[2]*l);
  sd2.seg(a,b,.5+.5*rnd());
}

/* inner clusters: branching sprays of nodes, like the knot of detail inside the sphere */
const cl=mkGroup({alpha:1,maxA:.85,lw:1,spin:-.035,tilt:[.2,0,-.3]});
function branch(p,idx,d,len,depth){
  if(depth===0)return;
  for(let i=0,n=2+(rnd()<.5?1:0);i<n;i++){
    let nd=[d[0]+(rnd()-.5)*1.4,d[1]+(rnd()-.5)*1.4,d[2]+(rnd()-.5)*1.4];const m=Math.hypot(...nd)||1;nd=nd.map(v=>v/m);
    const l=len*(.6+.5*rnd()),q=[p[0]+nd[0]*l,p[1]+nd[1]*l,p[2]+nd[2]*l],j=cl.add(...q);
    cl.seg(idx,j,.5+.5*rnd());if(depth<=2)cl.dot(j,.9+rnd());
    branch(q,j,nd,len*.62,depth-1);
  }
}
for(let c=0;c<6;c++){const v=randDir(),r=.22+rnd()*.5,p=[v[0]*r,v[1]*r,v[2]*r],i=cl.add(...p);cl.dot(i,1.8);branch(p,i,randDir(),.17,3)}

/* gyroscope rings: concentric bands with tick marks, each turning at its own pace */
function ring(o){
  const G=mkGroup({alpha:o.alpha||1,maxA:o.maxA||.7,lw:o.lw||1,tilt:o.tilt,spin:o.spin,breath:false}),N=o.N||110;
  o.lines.forEach(([dr,dy],li)=>{
    const ids=[];for(let k=0;k<N;k++){const a=k/N*TAU;ids.push(G.add(Math.cos(a)*(o.r+dr),dy,Math.sin(a)*(o.r+dr)))}
    let on=true;
    for(let k=0;k<N;k++){if(o.dash)on=on?rnd()>o.dash[0]:rnd()<o.dash[1];if(on)G.seg(ids[k],ids[(k+1)%N],li===o.hi?1:.45+.4*rnd())}
    if(li===o.hi)paths.push({G,idx:ids,closed:true,sp:30+rnd()*14});
  });
  for(let k=0;k<(o.ticks||0);k++){
    const a=k/o.ticks*TAU,l=o.tickLen*(k%4===0?1.7:.4+.6*rnd()),r0=o.r+o.tickR0,ca=Math.cos(a),sa=Math.sin(a);
    G.seg(G.add(ca*r0,0,sa*r0),G.add(ca*(r0+l),0,sa*(r0+l)),k%4===0?1:.5);
  }
  return G;
}
ring({r:1.1,lines:[[-.06,0],[-.04,.005],[-.02,0],[0,-.004],[.02,.004],[.04,0],[.06,0]],hi:3,N:130,ticks:130,tickLen:.035,tickR0:.07,tilt:[1.2,0,-.3],spin:.07,maxA:.65});
ring({r:.9,lines:[[0,0],[.014,.012]],hi:0,ticks:96,tickLen:.03,tickR0:.02,tilt:[-.9,0,.55],spin:-.14,maxA:.75});
ring({r:.66,lines:[[0,0]],hi:0,dash:[.1,.3],tilt:[.35,0,-1.05],spin:.2,maxA:.8});
ring({r:1.27,lines:[[0,0]],hi:0,dash:[.12,.22],tilt:[1.65,0,.7],spin:-.05,maxA:.45,alpha:.9});
ring({r:.2,lines:[[0,0],[.012,.01],[-.012,-.01]],hi:0,N:72,ticks:48,tickLen:.025,tickR0:.03,tilt:[1.4,0,.17],spin:.42,maxA:1,lw:1.2});

/* core: a nucleus with long needles through it and a burst of short strokes around it */
const sp=mkGroup({alpha:1,maxA:.95,lw:1.05,spin:.02,breath:false,ripple:false});
const c0=sp.add(0,0,0);
for(let q=0;q<11;q++){
  const d=randDir(),l1=.55+rnd()*.65,l2=.7+rnd()*.5,a=sp.add(-d[0]*l1,-d[1]*l1,-d[2]*l1),b=sp.add(d[0]*l2,d[1]*l2,d[2]*l2);
  sp.seg(a,c0,.55+.45*rnd());sp.seg(c0,b,.55+.45*rnd());paths.push({G:sp,idx:[a,c0,b],closed:false,sp:1.5+rnd()});
}
for(let q=0;q<150;q++){
  const d=randDir(),r0=.025+rnd()*.07,r1=r0+.05+.27*Math.pow(rnd(),2),k=(rnd()-.5)*.08,e=randDir();
  const a=sp.add(d[0]*r0,d[1]*r0,d[2]*r0),m=sp.add(d[0]*(r0+r1)/2+e[0]*k,d[1]*(r0+r1)/2+e[1]*k,d[2]*(r0+r1)/2+e[2]*k),b=sp.add(d[0]*r1,d[1]*r1,d[2]*r1);
  sp.seg(a,m,.4+.6*rnd());if(rnd()<.8)sp.seg(m,b,.3+.7*rnd());
}

/* iris: almond-shaped eye around the core, with spokes reaching out to the shell */
const eye=mkGroup({part:3,maxA:.95,lw:1.3,breath:false});
function loop(G,N,f,w,gap){const ids=[];for(let k=0;k<N;k++)ids.push(G.add(...f(k/N*TAU)));for(let k=0;k<N;k++)if(rnd()>gap)G.seg(ids[k],ids[(k+1)%N],w);return ids}
[[.8,.44,1],[.74,.39,.6],[.66,.33,.8],[.55,.27,.5]].forEach(([a,b,w])=>paths.push({G:eye,closed:true,sp:30,idx:loop(eye,90,q=>[a*Math.cos(q),b*Math.sin(q)*Math.pow(Math.abs(Math.sin(q)),.35),.12*Math.cos(q)**2],w,.08)}));
[.25,.22,.16,.12].forEach((r,i)=>loop(eye,60,q=>[r*Math.cos(q),r*Math.sin(q),.05*i],1-i*.15,.04));
for(let k=0;k<30;k++){const a=k/30*TAU+rnd()*.12,c=Math.cos(a),n=Math.sin(a),l=.75+rnd()*.28,i=eye.add(c*.27,n*.27,0),j=eye.add(c*l,n*l,(rnd()-.5)*.5);eye.seg(i,j,.25+.6*rnd());eye.dot(j,.8+rnd());paths.push({G:eye,idx:[i,j],closed:false,sp:2+rnd()})}

/* plates: latticed armour segments hugging one side */
const plates=mkGroup({part:5,maxA:.85,lw:1});
for(let p=0;p<6;p++){const la=(-55+p*22)*DEG,lo=(-20+(p%2)*24)*DEG,id=[];
  for(let i=0;i<6;i++){id[i]=[];for(let j=0;j<8;j++){id[i][j]=plates.add(...sph(la+i*3.4*DEG,lo+j*4.6*DEG,1.07));
    if(j)plates.seg(id[i][j-1],id[i][j],i%5?.4:1);if(i)plates.seg(id[i-1][j],id[i][j],j%7?.35:1)}}}

/* openings: cut jagged windows out of every outer layer, then rim them with broken arcs */
const HOLES=[[[0,.05,1],44],[[-.85,.4,-.35],40],[[.45,-.75,-.5],36],[[-.2,.9,.4],28]].map(([d,a])=>{const m=Math.hypot(...d);return[d.map(v=>v/m),a*DEG]});
const open=(G,i)=>{const x=G.x[i],y=G.y[i],z=G.z[i],m=Math.hypot(x,y,z)||1;return HOLES.some(([d,a])=>(x*d[0]+y*d[1]+z*d[2])/m>Math.cos(a))};
for(const G of[s3,s2,sh,tr,sd2,plates]){
  const sa=[],sb=[],sw=[];G.sa.forEach((a,k)=>{const b=G.sb[k];if(!open(G,a)&&!open(G,b)){sa.push(a);sb.push(b);sw.push(G.sw[k])}});
  G.sa=sa;G.sb=sb;G.sw=sw;G.dots=G.dots.filter(([i])=>!open(G,i));G.spin=0;G.tilt=[0,0,0];
}
for(let p=paths.length-1;p>=0;p--)if(paths[p].G===sh||paths[p].G===tr)if(paths[p].idx.some(i=>open(paths[p].G,i)))paths.splice(p,1);
for(const[d,a]of HOLES){
  const u0=Math.abs(d[1])<.9?[d[2],0,-d[0]]:[0,-d[2],d[1]],m=Math.hypot(...u0),u=u0.map(v=>v/m),w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  for(const[da,r,g1]of[[0,1,.18],[.04,1.03,.4],[.09,.97,.55]])loop(sh,70,q=>[0,1,2].map(i=>r*(d[i]*Math.cos(a+da)+(u[i]*Math.cos(q)+w[i]*Math.sin(q))*Math.sin(a+da))),1,g1);
}

sh.part=tr.part=sd2.part=0;s2.part=s3.part=1;cl.part=2;sp.part=6;dust.part=-1;
groups.forEach(fin);
[s3,s2,sh,tr,sd2,plates,eye].forEach(G=>G.ang=0);

/* exploded view: seven parts, six on a ring and the core in the middle */
const PARTS=['Outer shell','Inner lattice','Neural clusters','Iris','Gyro rings','Armour plates','Core'];
const SC=[.4,.55,.62,.6,.34,.6,.45];
const POS=PARTS.map((_,i)=>i===6?[0,0]:[Math.cos((i*60-90)*DEG)*232,Math.sin((i*60-90)*DEG)*232]);
let exploded=false,ex=0,focus=-1,hov=-1;
function toggleExplode(){exploded=!exploded;focus=hov=-1;hideHint();addRipple(randDir(),1.3)}
function partAt(x,y){let best=-1,d=105;POS.forEach((p,i)=>{const q=Math.hypot(x-CX-p[0],y-CY-p[1]);if(q<d){d=q;best=i}});return best}
/* hold left, press middle */
cv.addEventListener('mousedown',e=>{if(e.button!==1)return;e.preventDefault();if(e.buttons&1){swallow=true;moved=99;toggleExplode()}});
cv.addEventListener('auxclick',e=>e.preventDefault());


/* ---- view state and interaction ---- */
let heat=0,t=0,last=0,yaw=.6,pitch=.35,yawV=.12,pitchV=0,zoom=1,zoomT=1,breath=0,idle=0,V=mMul(mRx(pitch),mRy(yaw)),hoverT=0,autoT=2,dragging=false,moved=0,swallow=false,pinch0=0,pz0=1;
const ptr={x:-999,y:-999,in:false},ptrs=new Map(),ripples=[],sparks=[];
const calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const addRipple=(o,amp)=>{if(ripples.length>6)ripples.shift();ripples.push({o,age:0,amp:amp||1})};
const toCv=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*W]};
function unproj(px,py){
  let nx=(px-CX)/(BASE*zoom),ny=(py-CY)/(BASE*zoom);const d=nx*nx+ny*ny;if(d>1.4)return null;
  let nz=Math.sqrt(Math.max(0,1-d));if(d>1){const s=1/Math.sqrt(d);nx*=s;ny*=s;nz=0}
  return[V[0]*nx+V[3]*ny+V[6]*nz,V[1]*nx+V[4]*ny+V[7]*nz,V[2]*nx+V[5]*ny+V[8]*nz];
}
const hint=null,hideHint=()=>hint&&hint.classList.add('gone');
cv.addEventListener('pointerdown',e=>{
  swallow=false;cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});idle=0;hideHint();
  if(ptrs.size===1){dragging=true;moved=0;yawV=0;pitchV=0}
  else if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y)||1;pz0=zoomT;moved=99}
});
cv.addEventListener('pointermove',e=>{
  const[x,y]=toCv(e);ptr.x=x;ptr.y=y;ptr.in=true;
  const p=ptrs.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===1){
    moved+=Math.abs(dx)+Math.abs(dy);yaw+=dx*.009;pitch=clamp(pitch+dy*.009,-1.45,1.45);idle=0;
    yawV=clamp(yawV*.6+dx*.009*60*.4,-7,7);pitchV=clamp(pitchV*.6+dy*.009*60*.4,-7,7);
  }else if(ptrs.size===2){const[a,b]=[...ptrs.values()];zoomT=clamp(pz0*Math.hypot(a.x-b.x,a.y-b.y)/pinch0,.6,1.8)}
});
const endPtr=e=>{
  ptrs.delete(e.pointerId);if(ptrs.size===0){dragging=false;idle=0;if(moved>6)swallow=true;if(e.pointerType!=='mouse')ptr.in=false}
};
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')ptr.in=false});
cv.addEventListener('wheel',e=>{e.preventDefault();hideHint();zoomT=clamp(zoomT*Math.exp(-e.deltaY*.0015),.6,1.8)},{passive:false});
/* a drag must not count as a click; a real click sends a shockwave from where it landed */
cv.addEventListener('click',e=>{
  if(swallow){swallow=false;e.stopImmediatePropagation();return}
  const[x,y]=toCv(e);
  if(exploded&&e.detail){e.stopImmediatePropagation();const p=partAt(x,y);focus=focus>=0?-1:p;return}
  const o=unproj(x,y);addRipple(o||randDir(),1.2);
},true);
cv.addEventListener('keydown',e=>{
  const k=e.key,s=.18;
  if(k==='e'||k==='E'){toggleExplode();return}
  if(k==='Escape'){if(focus>=0)focus=-1;else exploded=false;return}
  if(k==='ArrowLeft'){yaw-=s}else if(k==='ArrowRight'){yaw+=s}else if(k==='ArrowUp'){pitch=clamp(pitch-s,-1.45,1.45)}else if(k==='ArrowDown'){pitch=clamp(pitch+s,-1.45,1.45)}
  else if(k==='+'||k==='='){zoomT=clamp(zoomT*1.12,.6,1.8)}else if(k==='-'){zoomT=clamp(zoomT/1.12,.6,1.8)}else return;
  e.preventDefault();idle=0;hideHint();
});

/* ---- signals that run along the traces, rings and needles ---- */
function spark(){
  if(sparks.length>70)return;
  const P=paths[(rnd()*paths.length)|0],n=P.idx.length,fwd=rnd()<.5;
  sparks.push({P,pos:P.closed?rnd()*n:(fwd?0:n-1),v:(fwd?1:-1)*P.sp*(.7+.7*rnd()),lx:-1,ly:-1});
}

/* ---- bloom: the scene is shrunk twice and added back on itself so the gold glows ---- */
const mkc=n=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.imageSmoothingQuality='high';return[c,x]};
const[b1,b1g]=mkc(340),[b2,b2g]=mkc(170),[b3,b3g]=mkc(85);

function draw(now){
   /* scheduled first, so one bad frame cannot freeze the brain */
  const dt=Math.min(.05,(now-last)/1000||0);last=now;
  const target=(mode==='engaged'?1:0)+(listening?.5:0);
  heat+=(Math.min(1,target)-heat)*.05;
  const ts=calmMotion?.25:1;
  t+=dt*ts*(1+heat*.9);
  breath+=dt*ts*(.2+heat*.32)*TAU;
  /* view: free while dragged, then it coasts and settles back into a slow turn */
  if(!dragging){
    yawV+=((.1+.16*heat)*ts-yawV)*Math.min(1,dt*.9);pitchV*=Math.exp(-dt*3);idle+=dt;
    if(idle>2.5)pitch+=((.34+.09*Math.sin(t*.2))-pitch)*Math.min(1,dt*.5);
    yaw+=yawV*dt;pitch=clamp(pitch+pitchV*dt,-1.45,1.45);
  }
  zoom+=(zoomT-zoom)*Math.min(1,dt*8);
  V=mMul(mRx(pitch),mRy(yaw));
  const R=BASE*zoom,A=.022+.03*heat,dec=Math.exp(-dt*2.3),bright=1+.3*heat,HR2=70*70;

  /* ripples: shockwaves that spread over the structure from a point */
  autoT-=dt*ts*(1+heat*5);
  if(autoT<=0){autoT=5+rnd()*3;addRipple(randDir(),.55+.45*heat)}
  if(ptr.in&&!dragging){hoverT+=dt;if(hoverT>.5){hoverT=0;const o=unproj(ptr.x,ptr.y);if(o)addRipple(o,.4)}}
  for(let i=ripples.length-1;i>=0;i--){ripples[i].age+=dt*ts;if(ripples[i].age>2.4)ripples.splice(i,1)}
  const rp=ripples.map(r=>({o:r.o,f:r.age*1.45,fade:Math.max(0,1-r.age/2.4)*r.amp}));

  g.globalCompositeOperation='source-over';g.clearRect(0,0,W,W);
  g.globalCompositeOperation='lighter';
  /* volume: a faint amber body and a wide halo */
  let gr=g.createRadialGradient(CX,CY,0,CX,CY,R*1.55);
  gr.addColorStop(0,rgba(AMBER,.1*bright));gr.addColorStop(.62,rgba(AMBER,.05*bright));gr.addColorStop(1,rgba(AMBER,0));
  g.fillStyle=gr;g.fillRect(0,0,W,W);
  g.lineWidth=1;g.strokeStyle=rgba(GOLD,.07);g.beginPath();g.arc(CX,CY,R*1.01,0,TAU);g.stroke();

  g.lineCap='round';
  const ease=Math.min(1,dt*(calmMotion?30:6));
  ex+=((exploded?1:0)-ex)*ease;
  hov=exploded&&focus<0&&ptr.in?partAt(ptr.x,ptr.y):-1;
  cv.style.cursor=hov>=0?'pointer':'';
  if(ex>.02){g.setLineDash([3,7]);g.strokeStyle=rgba(GOLD,.3*ex*(focus<0?1:.2));g.beginPath();for(let i=0;i<6;i++){g.moveTo(CX,CY);g.lineTo(CX+POS[i][0]*ex,CY+POS[i][1]*ex)}g.stroke();g.setLineDash([])}
  for(const G of groups){
    const p=G.part;let tx=0,ty=0,ts2=1,ta=1;
    if(exploded){
      if(p<0)ta=.25;
      else if(p===focus){ts2=Math.min(1.5,SC[p]*2.4);ta=1.3}
      else{[tx,ty]=POS[p];ts2=SC[p];ta=focus>=0?.1:hov<0?1:hov===p?1.6:.45}
    }
    G.ox+=(tx-G.ox)*ease;G.oy+=(ty-G.oy)*ease;G.sc+=(ts2-G.sc)*ease;G.al+=(ta-G.al)*ease;
    G.ang+=dt*ts*G.spin*(1+heat*1.3);
    const Gm=mMul(G.Tm,mRy(G.ang)),n=G.n,X=G.X,Y=G.Y,Z=G.Z,sx=G.sx,sy=G.sy,sz=G.sz,gl=G.gl,inv=G.inv,Rr=G.R;
    const g0=Gm[0],g1=Gm[1],g2=Gm[2],g3=Gm[3],g4=Gm[4],g5=Gm[5],g6=Gm[6],g7=Gm[7],g8=Gm[8];
    for(let i=0;i<n;i++){
      const s=G.breath?1+A*Math.sin(breath-Rr[i]*2.4):1,x=X[i]*s,y=Y[i]*s,z=Z[i]*s;
      const wx=g0*x+g1*y+g2*z,wy=g3*x+g4*y+g5*z,wz=g6*x+g7*y+g8*z;
      const vx=V[0]*wx+V[1]*wy+V[2]*wz,vy=V[3]*wx+V[4]*wy+V[5]*wz,vz=V[6]*wx+V[7]*wy+V[8]*wz,k=1/(1-vz*.22);
      const px=CX+G.ox+vx*R*k*G.sc,py=CY+G.oy+vy*R*k*G.sc;sx[i]=px;sy[i]=py;sz[i]=vz;
      let gv=gl[i]*dec;
      if(ptr.in){const ddx=px-ptr.x,ddy=py-ptr.y,d2=ddx*ddx+ddy*ddy;if(d2<HR2&&vz>-.6){const f=1-d2/HR2;if(f*f>gv)gv=f*f}}
      if(G.ripple&&inv[i]>0&&rp.length){
        for(const r of rp){
          const dp=(wx*r.o[0]+wy*r.o[1]+wz*r.o[2])*inv[i],e=(Math.acos(clamp(dp,-1,1))-r.f)/.17;
          if(e*e<9){const v=Math.exp(-e*e)*r.fade;if(v>gv)gv=v}
        }
      }
      gl[i]=gv;
    }
    if(G.dust){
      /* dust: glitter that twinkles */
      for(let i=0;i<n;i++){
        const d=clamp((sz[i]+1.4)/2.8,0,1),tw=.5+.5*Math.sin(t*G.tw[i]*2+G.ph[i]),a=(.08+.55*d)*(.25+.75*tw)*bright*G.al+gl[i]*.6;
        if(a<.04)continue;
        g.fillStyle=rgba(mixc(GOLD,HOT,Math.min(1,tw*tw*.8+gl[i])),a);const z=G.dsz[i]*(1+gl[i]);g.fillRect(sx[i]-z/2,sy[i]-z/2,z,z);
      }
      continue;
    }
    /* segments: bucketed into eight brightness levels so each level is one stroke */
    const SA=G.SA,SB=G.SB,SW=G.SW,lv=G.lv,ns=SA.length,amp=G.alpha*bright*G.al;
    g.lineWidth=G.lw;
    for(let s=0;s<ns;s++){
      const a=SA[s],b=SB[s],d=clamp(((sz[a]+sz[b])*.5+1.4)/2.8,0,1),v=SW[s]*(.14+.86*d)*amp+Math.max(gl[a],gl[b])*.9*G.al;
      lv[s]=v<.05?255:Math.min(7,(v*8)|0);
    }
    for(let L=0;L<8;L++){
      g.beginPath();let any=false;
      for(let s=0;s<ns;s++)if(lv[s]===L){g.moveTo(sx[SA[s]],sy[SA[s]]);g.lineTo(sx[SB[s]],sy[SB[s]]);any=true}
      if(any){g.strokeStyle=rgba(mixc(G.col,HOT,Math.min(1,(L/7)*(L/7)*.8+heat*.12)),G.maxA*(L+1)/8);g.stroke()}
    }
    /* nodes */
    for(const[i,sz0]of G.dots){
      const d=clamp((sz[i]+1.4)/2.8,0,1),f=gl[i],a=(.22+.5*d)*amp+f*.7,r=sz0*(.6+.8*d)+f*3.2;
      if(f>.1){g.fillStyle=rgba(G.col,.16*f);g.beginPath();g.arc(sx[i],sy[i],r*3.4,0,TAU);g.fill()}
      g.fillStyle=rgba(mixc(G.col,HOT,Math.min(1,f*1.2)),a);g.beginPath();g.arc(sx[i],sy[i],r,0,TAU);g.fill();
    }
  }

  /* sparks */
  spawnSpark(dt*ts*(1.3+heat*8));
  for(let i=sparks.length-1;i>=0;i--){
    const S=sparks[i],P=S.P,n=P.idx.length;
    S.pos+=S.v*dt*ts*(1+heat*1.3);
    if(P.closed){S.pos=((S.pos%n)+n)%n}else if(S.pos<0||S.pos>n-1){sparks.splice(i,1);continue}
    const i0=Math.floor(S.pos),f=S.pos-i0,i1=P.closed?(i0+1)%n:Math.min(i0+1,n-1),a=P.idx[i0],b=P.idx[i1],G=P.G;
    const x=G.sx[a]+(G.sx[b]-G.sx[a])*f,y=G.sy[a]+(G.sy[b]-G.sy[a])*f,d=clamp((G.sz[a]+1.4)/2.8,0,1);
    G.gl[a]=Math.max(G.gl[a],.95);G.gl[b]=Math.max(G.gl[b],.6);
    if(S.lx>=0&&Math.abs(x-S.lx)+Math.abs(y-S.ly)<90){
      g.lineWidth=1.5;g.strokeStyle=rgba(HOT,.45*(.3+.7*d));g.beginPath();g.moveTo(S.lx,S.ly);g.lineTo(x,y);g.stroke();
    }
    S.lx=x;S.ly=y;
    g.fillStyle=rgba(GOLD,.16*(.3+.7*d));g.beginPath();g.arc(x,y,7+2.5*d,0,TAU);g.fill();
    g.fillStyle=rgba([255,255,255],.4+.6*d);g.beginPath();g.arc(x,y,1.2+1.3*d,0,TAU);g.fill();
  }

  /* core: bright nucleus, a thin ring and a soft cross flare */
  const cr=R*.07*(focus>=0&&focus!==6?1-.85*ex:1-.4*ex)*(1+.16*Math.sin(breath))*(1+.35*heat);
  const cg=g.createRadialGradient(CX,CY,0,CX,CY,cr*3.4);
  cg.addColorStop(0,'rgba(255,250,235,1)');cg.addColorStop(.22,rgba(HOT,.8));cg.addColorStop(.5,rgba(GOLD,.32));cg.addColorStop(1,rgba(AMBER,0));
  g.fillStyle=cg;g.beginPath();g.arc(CX,CY,cr*3.4,0,TAU);g.fill();
  g.lineWidth=1.4;g.strokeStyle=rgba(HOT,.8);g.beginPath();g.arc(CX,CY,cr*1.5,0,TAU);g.stroke();
  g.strokeStyle=rgba(GOLD,.45);g.beginPath();g.arc(CX,CY,Math.max(0,cr*2.1+3*Math.sin(breath-1)),0,TAU);g.stroke();
  const fl=cr*(7+3*heat),fh=g.createLinearGradient(CX-fl,0,CX+fl,0);
  fh.addColorStop(0,rgba(GOLD,0));fh.addColorStop(.5,rgba(HOT,.4));fh.addColorStop(1,rgba(GOLD,0));g.fillStyle=fh;g.fillRect(CX-fl,CY-.8,fl*2,1.6);
  const fv=g.createLinearGradient(0,CY-fl,0,CY+fl);
  fv.addColorStop(0,rgba(GOLD,0));fv.addColorStop(.5,rgba(HOT,.3));fv.addColorStop(1,rgba(GOLD,0));g.fillStyle=fv;g.fillRect(CX-.7,CY-fl,1.4,fl*2);

  /* bloom */
  b1g.clearRect(0,0,340,340);b1g.drawImage(cv,0,0,340,340);
  b2g.clearRect(0,0,170,170);b2g.drawImage(b1,0,0,170,170);
  b3g.clearRect(0,0,85,85);b3g.drawImage(b2,0,0,85,85);
  g.globalAlpha=.55;g.drawImage(b2,0,0,W,W);g.globalAlpha=.7+.2*heat;g.drawImage(b3,0,0,W,W);g.globalAlpha=1;
  if(ex>.3){g.globalCompositeOperation='source-over';g.textAlign='center';g.font='600 18px system-ui,sans-serif';
    PARTS.forEach((n,i)=>{if(focus>=0&&i!==focus)return;const big=i===focus,x=CX+(big?0:POS[i][0]),y=big?W-24:CY+POS[i][1]+(i===6?78:i===0?100:96);
      g.fillStyle=rgba(i===hov||big?HOT:GOLD,(ex-.3)/.7);g.fillText(n,x,Math.min(W-6,y))});
  }
}
let sparkAcc=0;
function spawnSpark(k){sparkAcc+=k;while(sparkAcc>=1){sparkAcc-=1;spark()}}
window.orb={render(now,extra){yaw+=extra;draw(now);return cv},pulse(){addRipple(randDir(),1.4)},
spin(dx,dy){yaw+=dx*.009;pitch=clamp(pitch+dy*.009,-1.45,1.45);yawV=dx*.2}};
})();
