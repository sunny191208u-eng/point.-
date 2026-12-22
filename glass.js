'use strict';
(()=>{
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const TYPES=['Photos','Videos','Music','Docs','Other'];
const kind=f=>f.type.startsWith('image/')?0:f.type.startsWith('video/')?1:f.type.startsWith('audio/')?2:/pdf|text|word|sheet|presentation|document/.test(f.type)?3:4;

/* see-through: the rear camera behind the glass */
const see=el('<video id="see" autoplay muted playsinline></video>');stage.prepend(see);
const seeBtn=el('<button id="seeBtn">Glass</button>');$('home').append(seeBtn);
let cam=null,asking=false;
const fit=()=>{see.style.width=(rot?H:W)+'px';see.style.height=(rot?W:H)+'px';see.style.transform='translate(-50%,-50%)'+(rot?' rotate(-90deg)':'')};
function seeOff(){cam&&cam.getTracks().forEach(t=>t.stop());cam=null;see.style.display='none';seeBtn.classList.remove('on')}
seeBtn.onclick=async()=>{if(cam)return seeOff();if(asking)return;asking=true;
  try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});see.srcObject=cam;fit();see.style.display='block';seeBtn.classList.add('on')}
  catch(e){toast('Camera is blocked or unavailable')}asking=false};
$('torch').addEventListener('click',seeOff,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)seeOff()});

/* files stay on this phone, in IndexedDB */
const dbp=new Promise((ok,no)=>{const r=indexedDB.open('point-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const db=await dbp;return new Promise((ok,no)=>{const t=db.transaction('f',mode),out=fn(t.objectStore('f'));t.oncomplete=()=>ok(out);t.onerror=t.onabort=()=>no(t.error)})};
let files=[],sel=0,ang=-90,url=null;
async function read(){files=[];await tx('readonly',s=>{s.openCursor().onsuccess=e=>{const c=e.target.result;if(c){files.push({id:c.key,f:c.value});c.continue()}}})}

const core=el(`<div id="core"><div id="wheel"><svg viewBox="0 0 200 200">
<g><circle cx="100" cy="100" r="97" stroke-dasharray="90 20 6 20"/><circle cx="100" cy="100" r="91" stroke-width="5" stroke-dasharray="1 7" opacity=".6"/></g>
<g><circle cx="100" cy="100" r="52" stroke-width="3" stroke-dasharray="40 14"/></g><circle cx="100" cy="100" r="71" opacity=".25" stroke-width="30"/></svg>
<button id="hub">Add files</button></div>
<div id="side"><header><b id="kindName"></b><button id="coreX" aria-label="Close">✕</button></header><div id="view"></div><div id="list"></div></div>
<input type="file" id="pick" multiple hidden></div>`);
stage.append(core);
const wheel=core.querySelector('#wheel'),nodes=TYPES.map((n,i)=>{const b=el('<button class="node"></button>');b.onclick=()=>{sel=i;draw()};wheel.append(b);return b});
const spot=i=>{const a=(ang+i*72)*Math.PI/180,S=wheel.offsetWidth,r=S*.36;return[S/2+r*Math.cos(a),S/2+r*Math.sin(a)]};
function turn(){nodes.forEach((b,i)=>{const[x,y]=spot(i);b.style.left=x+'px';b.style.top=y+'px'})}
function size(){const s=Math.max(230,Math.min(H-24,W*.52));wheel.style.width=wheel.style.height=s+'px';turn()}
function clearView(){$('view').innerHTML='';if(url)URL.revokeObjectURL(url);url=null}
function open(f){clearView();url=URL.createObjectURL(f);const k=kind(f);
  if(k<3){const m=document.createElement(['img','video','audio'][k]);m.src=url;m.controls=true;$('view').append(m)}
  else{const a=el('<a class="btn">Save to phone</a>');a.href=url;a.download=f.name;$('view').append(a)}}
function draw(){
  nodes.forEach((b,i)=>{b.innerHTML=`<b>${files.filter(x=>kind(x.f)===i).length}</b>${TYPES[i]}`;b.classList.toggle('on',i===sel)});
  $('kindName').textContent=TYPES[sel];clearView();const L=$('list');L.innerHTML='';
  for(const{id,f}of files.filter(x=>kind(x.f)===sel)){
    const c=el('<div class="card"><span></span><button>Open</button><button>Send</button><button>Delete</button></div>');
    c.firstChild.textContent=f.name;const[o,s,d]=c.querySelectorAll('button');
    o.onclick=()=>open(f);
    s.onclick=async()=>{if(!navigator.canShare||!navigator.canShare({files:[f]}))return toast('This phone can’t send that file from here');try{await navigator.share({files:[f]})}catch(e){}};
    d.onclick=async()=>{if(d.textContent==='Delete'){d.textContent='Tap to confirm';return}await tx('readwrite',st=>st.delete(id));await read();draw()};
    L.append(c)}
  if(!L.children.length)L.append(el('<div class="note">Nothing here yet. Tap Add files and the wheel sorts them for you.</div>'));
}
function fly(i,n){const p=el('<i class="fly"></i>'),[x,y]=spot(i),c=wheel.offsetWidth/2;wheel.append(p);
  p.animate([{left:c+'px',top:c+'px',opacity:1},{left:x+'px',top:y+'px',opacity:.2,transform:'rotate(360deg)'}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?1:700,delay:n*90,fill:'both',easing:'ease-in-out'}).onfinish=()=>{p.remove();sfx.tap()}}
async function openCore(){hide(true);core.classList.add('open');size();sfx.open();try{await read()}catch(e){toast('File storage is unavailable')}draw()}
$('coreX').onclick=()=>{core.classList.remove('open');clearView();sfx.close()};
$('hub').onclick=()=>$('pick').click();
$('pick').onchange=async e=>{const got=[...e.target.files];e.target.value='';if(!got.length)return;
  try{await tx('readwrite',s=>got.forEach(f=>s.add(f)));await read()}catch(err){return toast('Couldn’t save. The phone may be full')}
  sel=kind(got[0]);draw();got.slice(0,12).forEach((f,n)=>fly(kind(f),n))};

/* spin the wheel with a finger */
let last=null,moved=0;
const at=e=>{const r=wheel.getBoundingClientRect(),[x,y]=toLocal(e.clientX,e.clientY),[cx,cy]=toLocal(r.left+r.width/2,r.top+r.height/2);return Math.atan2(y-cy,x-cx)*180/Math.PI};
wheel.addEventListener('pointerdown',e=>{last=at(e);moved=0});
addEventListener('pointermove',e=>{if(last===null)return;const a=at(e),d=((a-last+540)%360)-180;last=a;ang+=d;moved+=Math.abs(d);turn()});
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>last=null);
wheel.addEventListener('click',e=>{if(moved>6){e.stopPropagation();e.preventDefault()}moved=0},true);

window.openCore=openCore;wheel.append($('coreX'));
addEventListener('resize',()=>{fit();if(core.classList.contains('open'))size()});
})();
