'use strict';
(()=>{
const DEF={names:{t1:'M',t2:'A',t3:'SEARCH'},hide:{},accent:'#bfe9ff',tint:'#0f2540',glass:7,blur:18,colour:35,radius:14,tile:68,tab:24,label:'SUNNY',clock:true,brain:true,wall:''};
let S={...DEF,...load('look',{})};if(S.tint==='#5f7476'||S.tint==='#536f83')S.tint='#24262a';if(S.tint==='#2f6da3')Object.assign(S,{tint:DEF.tint,accent:DEF.accent,glass:DEF.glass,radius:DEF.radius,tile:DEF.tile,tab:DEF.tab});S.names={...S.names};if(!S.v4)Object.assign(S,{v4:1,tint:DEF.tint,accent:DEF.accent,names:{...S.names,...DEF.names}});S.hide={...S.hide};
const root=document.documentElement.style;
$('home').insertAdjacentHTML('beforeend','<div id="sunny"></div>');
const TABS=[['t1','Right, upper','p1'],['t2','Right, lower','p2'],['t3','Left, upper','p3'],['tSleep','Left, lower (sleep)'],['tD1','Top right','pD1'],['tD2','Top left','pD2']];
const tiles=[...$('tiles').children],orig=tiles.map(t=>t.lastChild.textContent);
function apply(){
  const rgb=S.tint.match(/\w\w/g).map(h=>parseInt(h,16)).join(',');
  root.setProperty('--aq',S.accent);root.setProperty('--nb',S.accent);
  root.setProperty('--glass',`linear-gradient(125deg,rgba(255,255,255,${S.glass/100+.06}),rgba(255,255,255,${S.glass/300}) 40%,rgba(${rgb},.35))`);
  root.setProperty('--tint',S.tint);root.setProperty('--blur',S.blur+'px');root.setProperty('--sat',S.colour/100);
  root.setProperty('--rad',S.radius+'px');root.setProperty('--tile',S.tile+'px');root.setProperty('--tab',S.tab+'px');
  stage.style.backgroundImage=S.wall?`url(${S.wall})`:'';
  for(const[id,pos,panel]of TABS){const n=S.names[id]||'',t=$(id);t.textContent=n;t.setAttribute('aria-label',n||pos);t.style.display=S.hide[id]?'none':'';
    if(panel)$(panel).querySelector('header').firstChild.textContent=n}
  tiles.forEach((t,i)=>t.lastChild.textContent=S.names['tile'+i]??orig[i]);
  $('sunny').textContent=S.label;$('clock').style.display=S.clock?'':'none';$('brain').style.opacity=S.brain?1:0;
}
const keep=()=>{apply();save('look',S)};
const make=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const box=make('div',{id:'set'}),body=make('div',{className:'body'});
function row(label,type,val,set,extra){
  const i=make('input',{type,...extra});if(type==='checkbox')i.checked=val;else i.value=val;
  i.oninput=()=>{set(type==='checkbox'?i.checked:type==='range'?+i.value:i.value);keep()};
  body.append(make('label',{className:'opt'},make('span',{textContent:label}),i));return i}
const head=t=>body.append(make('h3',{textContent:t}));
function build(){
  body.innerHTML='';head('Terminals and dashboards');
  for(const[id,pos]of TABS){row(pos+' name','text',S.names[id]||'',v=>S.names[id]=v,{maxLength:14,placeholder:'Blank'});row(pos+' visible','checkbox',!S.hide[id],v=>S.hide[id]=!v)}
  head('App tiles');orig.forEach((n,i)=>row(n+' label','text',S.names['tile'+i]??n,v=>S.names['tile'+i]=v,{maxLength:12}));
  head('Look');row('Top left text','text',S.label,v=>S.label=v,{maxLength:16});
  row('Line and text colour','color',S.accent,v=>S.accent=v);row('Glass tint','color',S.tint,v=>S.tint=v);
  for(const[k,l,a,b]of[['glass','Glass brightness',0,35],['blur','Frosting',0,30],['colour','Brain colour strength',0,100],['radius','Corner roundness',0,24],['tile','Tile size',60,96],['tab','Side tab width',22,46]])row(l,'range',S[k],v=>S[k]=v,{min:a,max:b});
  row('Show clock','checkbox',S.clock,v=>S.clock=v);row('Show brain','checkbox',S.brain,v=>S.brain=v);
  const pick=make('input',{type:'file',accept:'image/*'});
  pick.onchange=()=>{const f=pick.files[0];if(!f)return;const im=new Image();im.onload=()=>{const k=Math.min(1,1280/im.width),c=make('canvas',{width:im.width*k,height:im.height*k});c.getContext('2d').drawImage(im,0,0,c.width,c.height);S.wall=c.toDataURL('image/jpeg',.8);keep();URL.revokeObjectURL(im.src)};im.onerror=()=>toast('Couldn’t read that picture');im.src=URL.createObjectURL(f)};
  body.append(make('label',{className:'opt'},make('span',{textContent:'Wallpaper'}),pick),make('button',{textContent:'Remove wallpaper',onclick:()=>{S.wall='';keep()}}));
  head('Feel');body.append($('snd'),$('hap'),$('ringSize').parentNode,$('spin').parentNode);
  const reset=make('button',{textContent:'Reset look'});
  reset.onclick=()=>{if(reset.textContent==='Reset look'){reset.textContent='Tap again to reset';return}S={...DEF,v4:1,names:{...DEF.names},hide:{}};keep();build()};
  body.append(reset);
}
/* the old settings lines in the phone terminal are now here */
for(const n of document.querySelectorAll('#p2 .note'))if(n.textContent==='APP SETTINGS')n.remove();
const shut=make('button',{textContent:'✕',ariaLabel:'Close',onclick:()=>{box.classList.remove('open');sfx.close()}});
box.append(make('header',{},make('b',{textContent:'Settings'}),shut),body);stage.append(box);
const open=()=>{hide(true);box.classList.add('open');sfx.open()};
IC.gear='M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3';const st=make('button',{className:'tile',onclick:open});st.innerHTML=icon('gear')+'Settings';$('tiles').append(st);
build();apply();
})();
