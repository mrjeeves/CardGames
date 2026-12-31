function soloView(){
 const s=table;app.className='patience';
 const canAuto=!s.stock.length&&!s.waste.length&&s.hidden.every(n=>!n);
 const targets=selected?K.targets(s,selected.x,selected.i):[];
 const shine=x=>(targets.includes(x)||marked?.y===x)?'target':'';
 const spot=(x,inside)=>'<div data-pile="'+x+'" class="spot '+shine(x)+'">'+inside+'</div>';
 const piece=(x,i,c,style='')=>card(c,'data-x="'+x+'" data-i="'+i+'" '+style,
  (selected?.x===x&&i>=selected.i?'chosen ':'')+(marked?.x===x&&i===marked.i?'hinted':''));
 const first=spot(12,s.stock.length?piece(12,0,-1):btn('stockK',icon('redo'),'recycle'))+
   spot(11,s.waste.length?piece(11,s.waste.length-1,s.waste.at(-1)):'')+
   '<div class="scoreK">'+s.moves+'<small>Moves</small></div>'+
   s.home.map((h,i)=>spot(i+7,h.length?piece(i+7,h.length-1,h.at(-1)):Art.pip(i))).join('');
 app.innerHTML=head(ib('newK','redo','New deal'))+'<section class="solofelt"><div class="ktop">'+first+'</div><div id="columns"></div><div class="actions">'+btn('undo',icon('undo')+'Undo','',!previous.length)+btn('hint',icon('hint')+'Hint')+(canAuto?btn('finish','Finish','gold'):btn('redo',icon('redo')+'Redo','',!next.length))+'</div></section>';
 const w=$('.spot').getBoundingClientRect().width,h=$('#columns').clientHeight;
 $('#columns').innerHTML=s.piles.map((arr,x)=>{
   const down=Math.min(w*.176,Math.max(4,(h-w*1.39)/Math.max(1,arr.length)));
   const up=Math.min(w*.37,Math.max(3,(h-w*1.39-down*s.hidden[x])/Math.max(1,arr.length-s.hidden[x]-1)));
   return spot(x,arr.map((c,i)=>piece(x,i,i<s.hidden[x]?-1:c,'style="top:'+Math.round(Math.min(s.hidden[x],i)*down+Math.max(i-s.hidden[x],0)*up)+'px;--edge-space:'+up+'px"')).join(''));
 }).join('');
 if(K.won(s))popup('won','Beautifully played!','<p>You cleared all four suits in '+s.moves+' moves.</p><div class="actions">'+btn('home','Card Games')+btn('start','New deal','gold')+'</div>');
}
function moveSolo(x,i,y){
 const old=JSON.stringify(table);
 const animate=!matchMedia('(prefers-reduced-motion:reduce)').matches;
 const starts=new Map();
 if(animate){
   for(const card of app.querySelectorAll('[data-pile="'+x+'"] .card')){
     if(x!==12&&+card.dataset.i<i)continue;
     starts.set(card.getAttribute('aria-label'),card.getBoundingClientRect());
   }
 }
 if(!K.move(table,x,i,y))return false;
 previous.push(old);if(previous.length>160)previous.shift();next=[];
 tick();changed();
 if(animate){
   let z=80;
   for(const el of app.querySelectorAll('[data-pile="'+(x===12?11:y)+'"] .card')){
     const from=starts.get(x===12?'Face down':el.getAttribute('aria-label'));
     if(!from)continue;
     const to=el.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;
     const tilt=x===12?' rotateY(82deg)':' rotate(-3deg)';
     el.style.zIndex=++z;
     el.animate([{transform:'perspective(500px) translate('+dx+'px,'+dy+'px)'+tilt},{transform:'none'}],
       {duration:auto?105:180,easing:'cubic-bezier(.2,.68,.36,1)'}).onfinish=()=>el.style.zIndex='';
   }
   if(x<7&&i>0&&table.hidden[x]===i-1&&JSON.parse(old).hidden[x]===i){
     const el=$('[data-pile="'+x+'"] .card:last-child');
     el?.animate([{transform:'perspective(480px) rotateY(89deg)'},{transform:'none'}],{duration:165,easing:'ease-out'});
   }
 }
 return true;
}
function soloTap(x,i){
 if(x===12){moveSolo(12);return}
 if(selected){
  const a=selected;selected=null;
  if(a.x===x&&a.i===i){
   const f=K.targets(table,x,i).find(t=>t>=7);
   if(f!==undefined)moveSolo(x,i,f);else draw();return;
  }
  if(moveSolo(a.x,a.i,x))return;
 }
 if(i>=0&&(x>=7||i>=table.hidden[x])){
   if(K.targets(table,x,i).length)selected={x,i};
   else toast('No move for this card');
 }
 marked=null;draw();
}
let drag=null,ignore=false;
app.addEventListener('pointerdown',e=>{
 ignore=false;
 if(screen!=='solo'||!e.isPrimary||e.button!==0||auto)return;
 const el=e.target.closest('.card[data-x]');
 if(!el||el.classList.contains('covered'))return;
 const x=+el.dataset.x,i=+el.dataset.i;
 if(!K.targets(table,x,i).length)return;
 drag={x,i,id:e.pointerId,startX:e.clientX,startY:e.clientY,el};
});
app.addEventListener('pointermove',e=>{
 const d=drag;if(!d||d.id!==e.pointerId)return;
 const dx=e.clientX-d.startX,dy=e.clientY-d.startY;
 if(!d.items&&Math.hypot(dx,dy)<6)return;
 if(!d.items){
   app.setPointerCapture(d.id);ignore=true;
   d.items=[...d.el.parentElement.querySelectorAll('.card')].filter(el=>+el.dataset.i>=d.i);
   for(const x of K.targets(table,d.x,d.i))$('[data-pile="'+x+'"]').classList.add('target');
 }
 d.items.forEach((el,n)=>Object.assign(el.style,{pointerEvents:'none',transform:'translate('+dx+'px,'+dy+'px) rotate(-3deg)',zIndex:100+n}));
});
function drop(e){
 const d=drag;if(!d||e.pointerId!==d.id)return;
 drag=null;if(!d.items)return;
 const dst=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pile]');
 if(!dst||e.type!=='pointerup'||!moveSolo(d.x,d.i,+dst.dataset.pile)){selected=null;draw()}
}
app.addEventListener('pointerup',drop);app.addEventListener('pointercancel',drop);
function finish(){
 if(!auto||screen!=='solo'||dlg.open){auto=false;return}
 const m=K.hint(table);if(!m||m.y<7||m.x===12){auto=false;return}
 moveSolo(m.x,m.i,m.y);timer=setTimeout(finish,100);
}
function stake(){
 const o=G.options(table,seat);
 popup('raise',o.call?'Raise':'Place a bet','<p>Choose how many chips to add this turn. '+(o.call?'Includes '+o.call+' to call.':'')+'</p><output>'+o.min+'</output><input type="range" aria-label="Chips to add" min="'+o.min+'" max="'+o.max+'" value="'+o.min+'"><div class="actions">'+btn('max','All in')+btn('confirm','Confirm','gold')+'</div>');
 $('input').oninput=e=>$('output').textContent=e.target.value;
}
document.addEventListener('click',e=>{
 if(screen==='spider'||e.target.id==='spider-table')return;
 if(e.detail&&ignore){ignore=false;return}
 const b=e.target.closest('[data-act]'),act=b?.dataset.act;
 if(!b){
   if(screen==='solo'&&!auto&&!modal){
     const col=e.target.closest('[data-pile]');
     if(col)soloTap(+col.dataset.pile,+(e.target.closest('.card')?.dataset.i??-1));
   }
   return;
 }
 if(b.disabled)return;
 if(act!=='sound')tick();
 const [op,v]=act.split('-');
 switch(op){
  case 'style':clearTimeout(timer);modal='style';spiderTable.customize();break;
  case 'sound':muted=!muted;save('mute',muted);tick();b.outerHTML=sound();break;
  case 'home':if(mode==='link'&&table?.phase!=='over')popup('leave','Leave the table?','<p>This ends the hand for both players.</p><div class="actions">'+btn('close','Stay')+btn('leave','Leave','gold')+'</div>');else home();break;
  case 'leave':home();break;
  case 'close':case 'decline':dismiss();break;
  case 'pick':pick(v);break;
  case 'learn':kind=v;help();break;
  case 'help':case 'rules':help();break;
  case 'step':showLesson(+v);break;
  case 'answer':answerLesson(+v);break;
  case 'reference':reference();break;
  case 'together':kind='';friends('');break;
  case 'invite':kind=v;friends(v);break;
  case 'friend':friends(kind);break;
  case 'join':close();linked.accept();popup('waiting','Joining…','<p>'+names[kindOffer]+'</p>'+btn('close','Cancel'));break;
  case 'start':if(read(kind)&&modal==='pick')popup('replace','New game?','<p>Replace your saved '+names[kind]+' game?</p><div class="actions">'+btn('pick-'+kind,'Back')+btn('fresh','New game','gold')+'</div>');else begin(false);break;
  case 'resume':begin(true);break;
  case 'fresh':auto=false;begin(false);break;
  case 'hand':if(kind==='fish')play({type:'ask',n:rank(+v)});else {selected=selected===+v?null:+v;draw()}break;
  case 'discard':case 'knock':play({type:'discard',n:selected,knock:op==='knock'});break;
  case 'raise':stake();break;
  case 'max':$('input').value=$('input').max;$('output').textContent=$('input').max;break;
  case 'confirm':{const n=+$('input').value;close();play({type:'raise',n});break}
  case 'stockK':moveSolo(12);break;
  case 'undo':case 'redo':{
    const [a,b]=op==='undo'?[previous,next]:[next,previous];if(a.length){auto=false;clearTimeout(timer);b.push(JSON.stringify(table));table=JSON.parse(a.pop());changed()}break}
  case 'hint':marked=K.hint(table);selected=null;if(!marked)toast('Try undoing a move');else if(marked.x===12)toast('Turn the stock');draw();break;
  case 'newK':popup('restart','New deal?','<p>Your current deal will be replaced.</p><div class="actions">'+btn('close','Keep playing')+btn('fresh','New deal','gold')+'</div>');break;
  case 'finish':auto=true;finish();break;
  default:play({type:op,n:v===undefined?undefined:+v});
 }
});
let resize;
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{drag=null;if(screen!=='lobby')draw()},80)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open&&selected!==null){selected=null;draw()}});
lobby();
const api=window.ams;
if(api){
 api.rememberRoom?.();
 try{api.on('session',linked.session)}catch{/* Older AMS. */}
 try{api.on('checkpoint',()=>{
   if(screen==='spider')spiderTable.checkpoint();
   if(mode==='link')linked.checkpoint(true);
   if(mode==='solo'&&read('active')===kind)localStorage.setItem('gr1.'+kind,JSON.stringify(table));
 })}catch{/* Older AMS. */}
 const saved=read('active');
 if(api.launchReason==='handoff'&&screen==='lobby'&&G.games.includes(saved)&&read(saved)){
   kind=saved;begin(true);
 }
}
})();
