'use strict';
(()=>{
const add=(parent,html)=>{parent.insertAdjacentHTML('beforeend',html);return parent.lastElementChild};
const home=$('home');

/* glass chimes: original sounds made live */
const ping=(f,d,delay=0,v=.09)=>{tone(f,f*.995,d,'sine',v,delay);tone(f*2.76,f*2.74,d*.4,'sine',v*.35,delay)};
Object.assign(sfx,{tap(){ping(2350,.09)},open(){[1320,1980,2640].forEach((f,i)=>ping(f,.28,i*.05))},close(){ping(2200,.12);ping(1480,.2,.06)},flick(){tone(1800,3600,.11,'sine',.08)},wake(){[988,1480,1976,2960].forEach((f,i)=>ping(f,.35,i*.08))},sleep(){[1976,1480,988].forEach((f,i)=>ping(f,.4,i*.1))}});

/* big date and an editable line of text */
const date=add(home,'<div id="date2"></div>'),line=add(home,'<div id="line" contenteditable="plaintext-only" spellcheck="false" aria-label="Your text"></div>');
const tick=()=>date.textContent=new Date().toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'});tick();setInterval(tick,60000);
line.textContent=load('line','Point online');line.oninput=()=>save('line',line.textContent.slice(0,40));

/* hold the right side to open the file wheel */
let t=null,sx=0,sy=0,eat=false;const stop=()=>{clearTimeout(t);t=null};
$('track').addEventListener('pointerdown',e=>{eat=false;const[x,y]=toLocal(e.clientX,e.clientY);stop();
  if(x<W*.65||e.target.closest('button,a,input,[contenteditable]'))return;sx=x;sy=y;
  t=setTimeout(()=>{eat=true;buzz(40);openCore()},550)},true);
addEventListener('pointermove',e=>{if(!t)return;const[x,y]=toLocal(e.clientX,e.clientY);if(Math.hypot(x-sx,y-sy)>12)stop()},true);
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{stop();if(eat)setTimeout(()=>eat=false,350)},true);
addEventListener('click',e=>{if(eat){eat=false;e.stopPropagation();e.preventDefault()}},true);
addEventListener('contextmenu',e=>e.preventDefault());

/* app slots */
const slots=load('slots',[]),ed=add(stage,'<div id="slotEd"><input placeholder="App name" maxlength="12"><input placeholder="Web address, such as youtube.com"><button>Save app</button><button>Remove</button><button>Cancel</button></div>');
const[nameIn,urlIn]=ed.querySelectorAll('input'),[ok,del,no]=ed.querySelectorAll('button');let cur=0;
const edit=i=>{cur=i;nameIn.value=slots[i]?.n||'';urlIn.value=slots[i]?.u||'';ed.style.display='flex'};
const paint=(b,i)=>{b.innerHTML='<b></b><span></span>';b.firstChild.textContent=slots[i]?slots[i].n[0].toUpperCase():'+';b.lastChild.textContent=slots[i]?slots[i].n:'Add app';b.setAttribute('aria-label',slots[i]?slots[i].n+', hold to edit':'Add an app')};
const dock=add(home,'<div id="dock"></div>');
const blocks=[0,1,2,3,4,5,6,7].map(i=>{const b=add(dock,'<button class="tile"></button>');let h,held=false;paint(b,i);
  b.onpointerdown=()=>{held=false;h=setTimeout(()=>{held=true;edit(i)},600)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(h);
  b.onclick=()=>{if(held)return;const s=slots[i];if(!s)return edit(i);window.open(s.u,'_blank','noopener')};return b});
const done=()=>{save('slots',slots);paint(blocks[cur],cur);ed.style.display='none'};
ok.onclick=()=>{let u=urlIn.value.trim(),n=nameIn.value.trim();if(!u||!n)return toast('Add a name and an address');
  if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u='https://'+u;if(/^(javascript|data):/i.test(u))return toast('That address isn’t allowed');slots[cur]={n,u};done()};
del.onclick=()=>{slots[cur]=null;done()};no.onclick=()=>ed.style.display='none';

/* Glass: tap to focus, triple tap to search what you see */
const see=$('see');let taps=0,last=0;
home.addEventListener('click',e=>{if(see.style.display!=='block'||e.target.closest('button,[contenteditable]'))return;
  const now=performance.now();taps=now-last<450?taps+1:1;last=now;
  const[x,y]=toLocal(e.clientX,e.clientY),a=add(stage,'<i id="aim"></i>');a.style.left=x+'px';a.style.top=y+'px';
  a.animate([{transform:'scale(1.6)'},{transform:'scale(1)'}],250);setTimeout(()=>a.remove(),700);
  const tr=see.srcObject?.getVideoTracks()[0];
  tr?.applyConstraints({advanced:[{pointsOfInterest:[{x:e.clientX/innerWidth,y:e.clientY/innerHeight}],focusMode:'single-shot'}]}).catch(()=>{});
  if(taps===3){taps=0;search()}});
function search(){if(!see.videoWidth)return;
  const c=document.createElement('canvas');c.width=see.videoWidth;c.height=see.videoHeight;c.getContext('2d').drawImage(see,0,0);
  const bin=atob(c.toDataURL('image/jpeg',.9).split(',')[1]),file=new File([Uint8Array.from(bin,ch=>ch.charCodeAt(0))],'glass.jpg',{type:'image/jpeg'});
  sfx.wake();
  if(navigator.canShare?.({files:[file]})){toast('Choose Google or Lens to search');navigator.share({files:[file]}).catch(()=>{})}
  else toast('This browser can’t send the picture to search')}

/* find apps, inside M */
const find=$('p1').querySelector('.body');
find.insertAdjacentHTML('afterbegin','<input id="appQ" type="search" placeholder="Find apps"><div id="appR" class="g3"></div>');
const KNOWN={YouTube:'youtube.com',WhatsApp:'web.whatsapp.com',Gmail:'mail.google.com',Maps:'maps.google.com',Instagram:'instagram.com',Spotify:'open.spotify.com',Telegram:'web.telegram.org',Drive:'drive.google.com',Photos:'photos.google.com'};
$('appQ').oninput=()=>{const q=$('appQ').value.trim().toLowerCase(),box=$('appR');box.textContent='';if(!q)return;
  const all=[...slots.filter(Boolean),...Object.entries(KNOWN).map(([n,u])=>({n,u:'https://'+u}))];
  const hit=all.filter((s,i)=>s.n.toLowerCase().includes(q)&&all.findIndex(x=>x.n===s.n)===i).slice(0,5);
  hit.push({n:'Play Store',u:'https://play.google.com/store/search?c=apps&q='+encodeURIComponent(q)});
  for(const s of hit){const b=add(box,'<button></button>');b.textContent=s.n;b.onclick=()=>window.open(s.u,'_blank','noopener')}};
})();
