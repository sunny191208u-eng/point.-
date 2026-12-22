'use strict';
const $=id=>document.getElementById(id), stage=$('stage');
const load=(k,d)=>{try{const v=localStorage.getItem('point.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem('point.'+k,JSON.stringify(v))}catch(e){}};
const cfg=load('cfg',{snd:true,hap:true,ring:124,spin:8});

/* ---------- always landscape: rotate the stage if the phone is upright ---------- */
let W=0,H=0,rot=false,page=0;
function toLocal(x,y){return rot?[y,innerWidth-x]:[x,y]}
function layout(){
  rot=innerHeight>innerWidth; W=rot?innerHeight:innerWidth; H=rot?innerWidth:innerHeight;
  stage.style.width=W+'px';stage.style.height=H+'px';
  stage.style.transform=rot?`translate(${innerWidth}px,0) rotate(90deg)`:'none';
  document.documentElement.style.setProperty('--ta',rot?'pan-x':'pan-y');
  document.querySelectorAll('.page').forEach(p=>p.style.width=W+'px');
  const sw=Math.min(330,W*.5);
  for(const p of document.querySelectorAll('.panel')){
    const d=p.dataset.d,s=p.style;
    if(d==='t'){s.width=Math.max(280,W*.48)+'px';s.height=Math.min(260,H-16)+'px';s.top='0';s[p.id==='pD1'?'right':'left']='8px'}
    else{s.width=sw+'px';s.height=(H-16)+'px';s.top='8px';s[d==='l'?'left':'right']='8px'}
    if(p!==openPanel)p.style.transform=hidden(p);
  }
  goPage(page,true); sizeCanvas();
}
const hidden=p=>p.dataset.d==='t'?'translateY(-115%)':`translateX(${p.dataset.d==='l'?'-':''}115%)`;

/* ---------- tech sounds, made live so no files are needed ---------- */
let ac;
function tone(f1,f2,dur,type='square',vol=.07,delay=0){
  if(!cfg.snd)return;
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended')ac.resume();
    const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain(),h=ac.createBiquadFilter();
    h.type='highpass';h.frequency.value=600;o.type=type;
    o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(h).connect(g).connect(ac.destination);o.start(t);o.stop(t+dur);
  }catch(e){}
}
const sfx={
  tap(){tone(3400,1900,.045);tone(6200,5200,.02,'square',.04)},
  open(){tone(900,3200,.14,'sawtooth',.06);tone(2600,2600,.05,'square',.05,.12)},
  close(){tone(2800,700,.13,'sawtooth',.05)},
  flick(){tone(1400,5200,.09,'triangle',.12)},
  sleep(){tone(1600,120,.6,'sawtooth',.08);tone(3000,3000,.03,'square',.05,.6)},
  wake(){[900,1500,2400,3600].forEach((f,i)=>tone(f,f*1.3,.07,'square',.06,i*.07))}
};
const buzz=ms=>{if(cfg.hap&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};
let toastT;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('s');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('s'),2200)}

/* ---------- coin-sized touch ring ---------- */
const ring=$('ring');
function place(e){const[x,y]=toLocal(e.clientX,e.clientY),r=cfg.ring/2;ring.style.width=ring.style.height=cfg.ring+'px';ring.style.transform=`translate(${x-r}px,${y-r}px)`}
addEventListener('pointerdown',e=>{place(e);ring.classList.add('on');sfx.tap();buzz(12)},true);
addEventListener('pointermove',e=>{if(ring.classList.contains('on'))place(e)},true);
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>ring.classList.remove('on'),140),true);

/* ---------- finger-following drag ---------- */
function drag(el,{move,end}){
  el.addEventListener('pointerdown',e=>{
    if(e.target.closest('button,a,input'))return;
    const[sx,sy]=toLocal(e.clientX,e.clientY);let lx=sx,ly=sy,lt=performance.now(),vx=0,vy=0;
    try{el.setPointerCapture(e.pointerId)}catch(_){}
    const mv=ev=>{const[x,y]=toLocal(ev.clientX,ev.clientY),t=performance.now(),dt=Math.max(1,t-lt);vx=(x-lx)/dt;vy=(y-ly)/dt;const d={dx:x-sx,dy:y-sy,sx:x-lx,sy:y-ly};lx=x;ly=y;lt=t;move&&move(d)};
    const up=ev=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);
      const[x,y]=toLocal(ev.clientX,ev.clientY),idle=performance.now()-lt>90;end&&end({dx:x-sx,dy:y-sy,vx:idle?0:vx,vy:idle?0:vy,x:sx,y:sy,cancel:ev.type==='pointercancel'})};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  });
}

/* ---------- panels ---------- */
let openPanel=null,shownAt=0;
function show(p){shownAt=performance.now();if(openPanel&&openPanel!==p)hide(true);openPanel=p;p.style.transition='';p.classList.add('open');p.style.transform='none';$('scrim').style.opacity=1;$('scrim').style.pointerEvents='auto';sfx.open();if(p.id==='pD1')status()}
function hide(quiet){const p=openPanel;if(!p)return;openPanel=null;p.style.transition='';p.classList.remove('open');p.style.transform=hidden(p);$('scrim').style.opacity=0;$('scrim').style.pointerEvents='none';document.activeElement&&document.activeElement.blur();if(!quiet)sfx.close()}
$('scrim').addEventListener('click',()=>{if(performance.now()-shownAt>400)hide()});
// how far a panel has been pulled in, 0..1, from a drag along its own direction
const along=(d,o)=>d==='l'?o.dx:d==='r'?-o.dx:o.dy;
const at=(p,k)=>{const d=p.dataset.d,off=(1-k)*115;return d==='t'?`translateY(${-off}%)`:`translateX(${d==='l'?-off:off}%)`};
document.querySelectorAll('.tab[data-p]').forEach(tab=>{
  const p=$(tab.dataset.p),d=p.dataset.d,size=()=>d==='t'?p.offsetHeight:p.offsetWidth;
  drag(tab,{move:o=>{const k=Math.max(0,Math.min(1,along(d,o)/size()));if(k>.02){p.style.transition='none';p.style.visibility='visible';p.style.transform=at(p,k)}},
    end:o=>{const a=along(d,o),v=d==='l'?o.vx:d==='r'?-o.vx:o.vy;p.style.transition='';p.style.visibility='';
      if(!o.cancel&&(Math.hypot(o.dx,o.dy)<10||a>size()*.35||v>.45))show(p);else p.style.transform=hidden(p)}});
});
document.querySelectorAll('.panel').forEach(p=>{
  const d=p.dataset.d,h=p.querySelector('header'),back=o=>Math.max(0,d==='t'?-o.dy:d==='l'?-o.dx:o.dx);
  p.querySelector('.x').onclick=()=>hide();
  drag(h,{move:o=>{p.style.transition='none';p.style.transform=at(p,Math.max(0,1-back(o)/(d==='t'?p.offsetHeight:p.offsetWidth)))},
    end:o=>{p.style.transition='';if(back(o)>60)hide();else p.style.transform='none'}});
});

/* ---------- glide between brain and deck ---------- */
const track=$('track');
function turnLeaf(f){const l=document.createElement('i');l.className='leaf';l.style.transformOrigin=(f?'left':'right')+' center';stage.append(l);l.animate([{transform:'perspective(1400px) rotateY(0deg)',opacity:1},{transform:`perspective(1400px) rotateY(${f?-105:105}deg)`,opacity:0}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?1:750,easing:'cubic-bezier(.4,0,.2,1)'}).onfinish=()=>l.remove()}
function goPage(n,quiet){const was=page;page=Math.max(0,Math.min(1,n));track.style.transform=`translateX(${-page*W}px)`;[...$('dots').children].forEach((d,i)=>d.classList.toggle('a',i===page));if(page!==was)turnLeaf(page>was);if(!quiet)sfx.flick()}
const slide=o=>{track.style.transition='none';track.style.transform=`translateX(${-page*W+o.dx*(((page===0&&o.dx>0)||(page===1&&o.dx<0))?.25:1)}px)`};
const settle=o=>{track.style.transition='';const go=Math.abs(o.dx)>W*.22||(Math.abs(o.vx)>.45&&Math.abs(o.dx)>30);const n=go?page+(o.dx<0?1:-1):page;goPage(n,!go||n<0||n>1)};
drag($('deck'),{move:slide,end:settle});

/* ---------- the brain ---------- */
const cv=$('brain'),cx=cv.getContext('2d');
let cw=0,ch=0,R=0;
function sizeCanvas(){const dpr=Math.min(2,devicePixelRatio||1);cw=W;ch=H;cv.width=cw*dpr;cv.height=ch*dpr;cx.setTransform(dpr,0,0,dpr,0,0);R=Math.min(ch*.66,cw*.36)*.32}
let awake=1,target=1,burst=0,last=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  if(page===1&&Math.abs(new DOMMatrix(getComputedStyle(track).transform).m41+W)<2){last=now;return}
  const dt=Math.min(50,now-last)/1000;last=now;
  awake+=(target-awake)*Math.min(1,dt*4.5);burst*=Math.pow(.2,dt);
  cx.clearRect(0,0,cw,ch);
  if(awake<.02)return;
  const s=Math.min(ch*.66,cw*.36)*awake*(1+burst*.08);
  cx.globalAlpha=Math.min(1,awake);cx.drawImage(orb.render(now,dt*(cfg.spin-8)/40),(cw-s)/2,(ch-s)/2,s,s);cx.globalAlpha=1;
}
// finger on the brain spins it; finger elsewhere glides the screen
let onBrain=null;
cv.addEventListener('pointerdown',e=>{const[x,y]=toLocal(e.clientX,e.clientY);onBrain=target===1&&Math.hypot(x-cw/2,y-ch/2)<R*1.15});
drag(cv,{move:o=>{if(onBrain){orb.spin(o.sx,o.sy)}else slide(o)},
  end:o=>{if(!onBrain)return settle(o);if(Math.hypot(o.dx,o.dy)<8){burst=1;orb.pulse();sfx.open();buzz(30)}}});

/* sleep box: two taps */
let lastTap=0;
$('tSleep').addEventListener('click',()=>{const n=performance.now();
  if(n-lastTap<450){lastTap=0;target=target?0:1;stage.classList.toggle('sleep',!target);$('name').style.opacity=target;target?sfx.wake():sfx.sleep();buzz([30,40,30])}
  else{lastTap=n;toast(target?'Tap again to sleep':'Tap again to wake')}});

/* ---------- icons ---------- */
const IC={msg:'M4 5h16v11H9l-5 4z',mail:'M3 6h18v12H3zM3 7l9 7 9-7',chat:'M12 3a9 9 0 0 0-8 13l-1 5 5-1a9 9 0 1 0 4-17zM8 12h.1M12 12h.1M16 12h.1',torch:'M7 3h10v4l-2 3v11H9V10L7 7zM12 13v2',cam:'M3 8h4l2-3h6l2 3h4v11H3zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6',full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',snd:'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6',hap:'M8 4h8v16H8zM4 9v6M20 9v6',timer:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 9v4l3 2M9 2h6',search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5',task:'M4 6l2 2 3-4M4 15l2 2 3-4M12 7h8M12 16h8',status:'M4 20V12M10 20V5M16 20v-9M21 20H3'};
const icon=n=>`<svg class="i" viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`;
document.querySelectorAll('[data-ic]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.ic)));

/* deck tiles and dials */
[['Comms','msg','p1'],['Phone','hap','p2'],['Search','search','p3'],['Status','status','pD1'],['Tasks','task','pD2']].forEach(([n,i,p])=>{
  const b=document.createElement('button');b.className='tile';b.innerHTML=icon(i)+n;b.onclick=()=>show($(p));$('tiles').append(b)});
const dial=(id,label)=>`<div class="dial"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" opacity=".35"/><g><circle cx="50" cy="50" r="44" stroke-width="3" stroke-dasharray="60 18 8 18"/></g><g><circle cx="50" cy="50" r="36" stroke-width="5" stroke-dasharray="1 4" opacity=".7"/></g></svg><div><b id="${id}">--</b><small>${label}</small></div></div>`;
$('dials').innerHTML=dial('dBat','BATTERY')+dial('dTask','TASKS');

/* ---------- flickable lists ---------- */
function list(key,boxId,inId,addId,start,onChange){
  let items=load(key,start);const box=$(boxId),inp=$(inId);
  const render=()=>{box.textContent='';items.forEach((t,i)=>{const c=document.createElement('div');c.className='card';c.textContent=t;box.append(c);
    drag(c,{move:o=>{c.style.transition='none';c.style.transform=`translateX(${o.dx}px) rotate(${o.dx/40}deg)`;c.style.opacity=1-Math.min(.8,Math.abs(o.dx)/220)},
      end:o=>{c.style.transition='.3s';if(!o.cancel&&(Math.abs(o.dx)>90||Math.abs(o.vx)>.7&&Math.abs(o.dx)>30)){sfx.flick();c.style.transform=`translateX(${o.dx>0?130:-130}%)`;c.style.opacity=0;setTimeout(()=>{const k=items.indexOf(t);if(k>-1&&c.isConnected){items.splice(k,1);save(key,items);render()}},260)}else{c.style.transform='';c.style.opacity=1}}})});
    onChange&&onChange(items)};
  const add=()=>{const v=inp.value.trim();if(!v)return;items.unshift(v);inp.value='';save(key,items);render();sfx.open()};
  $(addId).onclick=add;inp.addEventListener('keydown',e=>{if(e.key==='Enter')add()});render();
  return()=>items;
}
const alerts=list('alerts','alerts','alertIn','alertAdd',['Point is online','Swipe me away']);
const tasks=list('tasks','tasks','taskIn','taskAdd',[],i=>$('dTask').textContent=i.length);

/* ---------- search ---------- */
const ENG={Google:'https://www.google.com/search?q=',DuckDuckGo:'https://duckduckgo.com/?q=',YouTube:'https://www.youtube.com/results?search_query=',Wikipedia:'https://en.wikipedia.org/w/index.php?search=',Maps:'https://www.google.com/maps/search/',Images:'https://www.google.com/search?tbm=isch&q='};
let eng=load('eng','Google');if(!ENG[eng])eng='Google';
function updSearch(){const q=$('q').value.trim();$('go').href=ENG[eng]+encodeURIComponent(q);$('go').textContent='Search '+eng;
  [...$('engines').children].forEach(b=>b.classList.toggle('on',b.textContent===eng));
  const box=$('local');box.textContent='';if(q)[...alerts(),...tasks()].filter(t=>t.toLowerCase().includes(q.toLowerCase())).slice(0,4).forEach(t=>{const c=document.createElement('div');c.className='card';c.textContent='In Point: '+t;box.append(c)})}
Object.keys(ENG).forEach(n=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{eng=n;save('eng',n);updSearch()};$('engines').append(b)});
$('q').addEventListener('input',updSearch);$('q').addEventListener('keydown',e=>{if(e.key==='Enter')$('go').click()});updSearch();

/* ---------- phone tools ---------- */
let stream=null,torchBusy=false;
function torchOff(){stream&&stream.getTracks().forEach(t=>t.stop());stream=null;$('light').style.display='none';$('torch').classList.remove('on')}
$('torch').onclick=async()=>{
  if(torchBusy)return;
  if(stream)return torchOff();
  torchBusy=true;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const t=stream.getVideoTracks()[0];if(!t.getCapabilities||!t.getCapabilities().torch)throw 0;
    await t.applyConstraints({advanced:[{torch:true}]});$('torch').classList.add('on')}
  catch(e){torchOff();$('light').style.display='flex'}
  torchBusy=false};
$('light').onclick=torchOff;
$('camBtn').onclick=()=>$('camFile').click();
$('camFile').onchange=e=>{const f=e.target.files[0];if(f){$('shot').src=URL.createObjectURL(f);$('shot').hidden=false}};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();try{await screen.orientation.lock('landscape')}catch(e){}}}catch(e){toast('Full screen is blocked here')}};
for(const k of['snd','hap']){const b=$(k);b.classList.toggle('on',cfg[k]);b.onclick=()=>{cfg[k]=!cfg[k];b.classList.toggle('on',cfg[k]);save('cfg',cfg)}}
let tmr=null,left=0;const tl=()=>{$('timer').lastChild.textContent=tmr?`${left/60|0}:${String(left%60).padStart(2,'0')}`:'Timer 1:00'};
$('timer').onclick=()=>{if(tmr){clearInterval(tmr);tmr=null}else{const end=Date.now()+60000;left=60;tmr=setInterval(()=>{left=Math.max(0,Math.ceil((end-Date.now())/1000));if(!left){clearInterval(tmr);tmr=null;sfx.wake();buzz([200,100,200]);toast('Timer done')}tl()},250)}tl()};
$('num').oninput=()=>$('call').href='tel:'+$('num').value.replace(/[^\d+*#]/g,'');
for(const[id,k]of[['ringSize','ring'],['spin','spin']]){$(id).value=cfg[k];$(id).oninput=e=>{cfg[k]=+e.target.value;save('cfg',cfg)}}

/* ---------- status ---------- */
let battery=null;const t0=Date.now();
function status(){
  const d=new Date(),hm=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  $('clock').textContent=hm;
  $('date').textContent=d.toLocaleDateString([],{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const b=battery?Math.round(battery.level*100)+'%'+(battery.charging?' ⚡':''):'n/a';$('bat').textContent=b;$('dBat').textContent=b;
  $('net').textContent=navigator.onLine?((navigator.connection&&navigator.connection.effectiveType||'online').toUpperCase()):'OFFLINE';
  const s=(Date.now()-t0)/1000|0;$('up').textContent=`${s/60|0}:${String(s%60).padStart(2,'0')}`;
}
if(navigator.getBattery)navigator.getBattery().then(b=>{battery=b;status()}).catch(()=>{});
setInterval(status,1000);

addEventListener('resize',layout);addEventListener('contextmenu',e=>e.preventDefault());
layout();status();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
