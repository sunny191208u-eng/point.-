'use strict';
(()=>{
stage.insertAdjacentHTML('beforeend',`<style>
#boot{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#010b14;text-align:center;letter-spacing:.3em;transition:opacity .5s}
#boot b{font-size:34px;color:var(--aq);text-shadow:0 0 14px var(--aq)}
#boot i{width:180px;height:3px;background:var(--aq);transform-origin:left}
#boot.gone{opacity:0;pointer-events:none}
#exit{flex:none;margin-top:8px}
</style><div id="boot" class="gone"><b>POINT</b><i></i><span></span></div>`);
const boot=$('boot'),bar=boot.querySelector('i'),msg=boot.querySelector('span');
let off=false,t;
function activate(){
  off=false;clearTimeout(t);boot.classList.remove('gone');bar.style.display='';msg.textContent='ACTIVATING';
  bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:1400,fill:'forwards'});
  awake=0;target=0;stage.classList.remove('sleep');
  t=setTimeout(()=>{boot.classList.add('gone');target=1;burst=1;goPage(0,true);sfx.wake();buzz([30,40,30])},1500);
}
function exit(){
  off=true;clearTimeout(t);hide(true);$('set').classList.remove('open');
  if($('seeBtn').classList.contains('on'))$('seeBtn').click();
  torchOff();if(tmr)$('timer').click();target=0;sfx.sleep();
  bar.style.display='none';msg.textContent='CLOSING';boot.classList.remove('gone');
  t=setTimeout(()=>{
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    window.close(); // the phone may refuse; then the off screen stays
    t=setTimeout(()=>msg.textContent='POINT IS OFF · SWIPE UP TO LEAVE · TAP TO RESTART',400);
  },700);
}
boot.onclick=()=>{if(off)activate()};
const b=document.createElement('button');b.id='exit';b.textContent='Exit application';let armed;
b.onclick=()=>{clearTimeout(armed);if(b.textContent==='Exit application'){b.textContent='Tap again to exit';armed=setTimeout(()=>b.textContent='Exit application',2500);return}b.textContent='Exit application';exit()};
$('set').append(b);
activate();
})();
