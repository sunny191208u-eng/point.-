'use strict';
(()=>{
const k=document.createElement('div');k.id='kb';stage.append(k);
const SEL='input:not([type=range],[type=color],[type=checkbox],[type=file]),[contenteditable]';
let el=null,up=false,sym=false;
const ROWS=()=>sym?['1234567890','@#&*-+=()','_"\':;!?/']:['1234567890','qwertyuiop','asdfghjkl','zxcvbnm'];
function draw(){k.textContent='';
  const row=keys=>{const r=document.createElement('div');for(const[l,v,w]of keys){const b=document.createElement('button');b.textContent=l;b.style.flex=w||1;b.dataset.v=v;r.append(b)}k.append(r)};
  ROWS().forEach((s,i,a)=>{const keys=[...s].map(c=>{const t=up?c.toUpperCase():c;return[t,t]});if(i===a.length-1){keys.unshift(['⇧','shift',1.5]);keys.push(['⌫','del',1.5])}row(keys)});
  row([[sym?'ABC':'?123','sym',1.6],['.','.'],['space',' ',4],['.com','.com',1.4],['⏎','enter',1.6],['▾','hide',1.2]]);
}
k.addEventListener('pointerdown',e=>{e.preventDefault();const v=e.target.dataset.v;if(!v||!el)return;
  if(v==='shift'){up=!up;return draw()}if(v==='sym'){sym=!sym;return draw()}if(v==='hide')return el.blur();
  if(v==='del')return document.execCommand('delete');
  if(v==='enter'){el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return el.blur()}
  document.execCommand('insertText',false,v);if(up){up=false;draw()}});
addEventListener('pointerdown',e=>{const t=e.target.closest?.(SEL);if(t)t.setAttribute('inputmode','none')},true);
addEventListener('focusin',e=>{if(!e.target.matches(SEL))return;el=e.target;el.setAttribute('inputmode','none');draw();stage.classList.add('kbo');
  const b=el.closest('.body');if(b)setTimeout(()=>b.scrollTop=el.offsetTop-b.offsetTop-6,50)});
addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement?.matches(SEL))stage.classList.remove('kbo')},60));
document.querySelectorAll(SEL).forEach(i=>i.setAttribute('inputmode','none'));
})();
