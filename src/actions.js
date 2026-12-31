const kMotion=cardMotion(()=>kWidth,()=>option('motion'),'design','turn-card');
let kWidth=0,drag=null,ignore=false;
const spotK=x=>app.querySelector('[data-pile="'+x+'"]');
const runK=(x,i)=>[...spotK(x).querySelectorAll('.card')].filter(el=>+el.dataset.i>=i);
const canFinish=s=>!s.stock.length&&!s.waste.length&&s.hidden.every(n=>!n)&&!K.won(s);
function soloView(){
 const s=table,opts=currentRules(),left=option('left');
 app.className='patience';applyDisplay();
 const spot=(x,inside)=>'<div data-pile="'+x+'" class="spot">'+inside+'</div>';
 const piece=(x,i,c,hidden=false,style='')=>card(hidden?-1:c,'data-x="'+x+'" data-i="'+i+'" data-id="'+c+'" '+style);
 const stock=spot(12,s.stock.length?piece(12,0,s.stock.at(-1),true):
   btn('stockK',K.canDraw(s)?icon('redo'):'—','recycle',!K.canDraw(s)));
 const fan=s.waste.slice(-opts.draw);
 const waste=spot(11,fan.map((c,j)=>piece(11,s.waste.length-fan.length+j,c,false,
   'style="left:calc(var(--w)*'+((left?-1:1)*j*.285)+')" '+(j<fan.length-1?'disabled':''))).join(''));
 const stats='<div class="scoreK">'+(option('score')?s.score||0:s.moves)+'<small>'+(option('score')?'Score':'Moves')+'</small></div>';
 const homes=s.home.map((h,i)=>spot(i+7,h.length?piece(i+7,h.length-1,h.at(-1)):Art.pip(i))).join('');
 const first=left?homes+stats+waste+stock:stock+waste+stats+homes;
 app.innerHTML=head(ib('newK','redo','New deal'))+'<section class="solofelt"><div class="ktop'+(left?' rightStock':'')+'">'+first+'</div><div id="columns"></div><div class="actions">'+btn('undo',icon('undo')+'Undo','',!previous.length)+btn('hint',icon('hint')+'Hint')+(canFinish(s)&&!next.length?btn('finish','Finish','gold'):btn('redo',icon('redo')+'Redo','',!next.length))+'</div></section>';
 const w=kWidth=$('.spot').getBoundingClientRect().width,h=$('#columns').clientHeight;
 $('#columns').innerHTML=s.piles.map((arr,x)=>{
   const down=Math.min(w*.176,Math.max(4,(h-w*1.39)/Math.max(1,arr.length)));
   const up=Math.min(w*(option('large')?.405:.37),Math.max(3,(h-w*1.39-down*s.hidden[x])/Math.max(1,arr.length-s.hidden[x]-1)));
   return spot(x,arr.map((c,i)=>piece(x,i,c,i<s.hidden[x],'style="top:'+Math.round(Math.min(s.hidden[x],i)*down+Math.max(i-s.hidden[x],0)*up)+'px;--edge-space:'+up+'px"')).join(''));
 }).join('');
 spotK(12).title=s.stock.length+' left · Pass '+(s.pass||1)+(opts.limit?' of '+opts.limit:'');
 highlightK();
 if(K.won(s))popup('won','Beautifully played!','<p>You cleared all four suits in '+s.moves+' moves'+(option('score')?' with '+s.score+' points':'')+'.</p><div class="actions">'+btn('home','Quilted Cards')+btn('start','New deal','gold')+'</div>');
}
function highlightK(){
 for(const el of app.querySelectorAll('.chosen,.target,.hinted,.landing'))el.classList.remove('chosen','target','hinted','landing');
 if(selected){
   const {x,i}=selected,run=runK(x,i);
   for(const el of run)el.classList.add('chosen');
   for(const t of K.targets(table,x,i))spotK(t).classList.add('target');
   kMotion.liftRun(run);
 }
 if(marked){
   if(marked.x===12)spotK(12).classList.add('target');
   else{
     for(const el of runK(marked.x,marked.i))el.classList.add('hinted');
     spotK(marked.y).classList.add('target');
   }
 }
}
function snapshotK(){
 if(!option('motion'))return;
 const cards=[...app.querySelectorAll('.card[data-id]')].map(el=>[+el.dataset.id,el]);
 const before=kMotion.bounds(cards);
 for(const [id,el] of cards){
   const r=before.get(id);
   r.back=el.classList.contains('covered');
   if(!r.back)r.face=el.querySelector('.face')?.cloneNode(true);
 }
 return before;
}
function settleK(before,turned=[]){
 if(!before)return;
 const destinations=[...app.querySelectorAll('.card[data-id]')].map(el=>[el,el.getBoundingClientRect()]);
 for(const [el,end] of destinations){
   const {id,x,i}=el.dataset,covered=el.classList.contains('covered');
   const from=before.get(+id)||(turned.includes(+id)?[...before.values()].find(r=>r.col===12):null);
   if(!from)continue;
   kMotion.slide(el,from,end,+i,+x);
   if(covered!==from.back){
     el.dataset.face=covered?'back':'front';
     kMotion.turnCard(el,from.face||null,from.col===12?0:35,auto?105:195);
   }
 }
}
function moveSolo(x,i,y){
 const old=JSON.stringify(table);
 const turned=x===12?table.stock.slice(-(table.rules?.draw||1)):[];
 if(!K.move(table,x,i,y))return false;
 const before=snapshotK();
 previous.push(old);if(previous.length>160)previous.shift();next=[];
 tick();changed();settleK(before,turned);
 if(!auto&&canFinish(table)&&option('finish')){auto=true;timer=setTimeout(finish,230)}
 return true;
}
function soloTap(x,i){
 if(x===12){if(!moveSolo(12))toast('No passes left');return}
 if(selected){
   const a=selected;selected=null;
   if(a.x===x&&a.i===i){
     const home=K.targets(table,x,i).find(t=>t>=7);
     if(home!==undefined&&moveSolo(x,i,home))return;
   }
   if(moveSolo(a.x,a.i,x))return;
   kMotion.putBack(runK(a.x,a.i));highlightK();
   if(a.x===x&&a.i===i)return;
 }
 const hint=marked;marked=null;highlightK();
 if(i<0||x<7&&i<table.hidden[x])return;
 const targets=K.targets(table,x,i);
 if(!targets.length)return toast('No move for this card');
 if(hint?.x===x&&hint.i===i)return moveSolo(x,i,hint.y);
 if(option('autoTap')&&(x<7||x===11))return moveSolo(x,i,targets[0]);
 selected={x,i};highlightK();
}
function cancelK(){
 const d=drag;drag=null;
 if(d?.items)kMotion.putBack(d.items);
 if(d&&app.hasPointerCapture(d.id))app.releasePointerCapture(d.id);
 if(screen==='solo'&&d){selected=marked=null;highlightK()}
}
app.addEventListener('pointerdown',e=>{
 ignore=false;
 if(screen!=='solo'||!e.isPrimary||e.button!==0||auto)return;
 const el=e.target.closest('.card[data-x]');
 if(!el||el.disabled||el.classList.contains('covered'))return;
 const x=+el.dataset.x,i=+el.dataset.i,targets=K.targets(table,x,i);
 if(!targets.length)return;
 drag={x,i,id:e.pointerId,startX:e.clientX,startY:e.clientY,targets};
});
// Include the gaps and the open felt below the cards when targeting a column.
function destination(d,e){
 const pt=[e.clientX,e.clientY],r=d.items[0].getBoundingClientRect();
 const rect=$('#columns').getBoundingClientRect();
 for(const [x,y] of [pt,[r.left+r.width/2,r.top+r.height*.4]]){
   if(y>=rect.top-5&&y<=rect.bottom+5&&x>=rect.left-5&&x<=rect.right+5){
     const col=Math.max(0,Math.min(6,Math.floor((x-rect.left)*7/rect.width)));
     if(d.targets.includes(col))return col;
   }
   for(const t of d.targets)if(t>=7){
     const home=spotK(t).getBoundingClientRect();
     if(x>home.left-6&&x<home.right+6&&y>home.top-6&&y<home.bottom+6)return t;
   }
 }
 return -1;
}
app.addEventListener('pointermove',e=>{
 const d=drag;if(!d||d.id!==e.pointerId)return;
 const dx=e.clientX-d.startX,dy=e.clientY-d.startY;
 if(!d.items){
   if(Math.hypot(dx,dy)<(e.pointerType==='touch'?8:5))return;
   app.setPointerCapture(d.id);ignore=true;
   if(selected)kMotion.putBack(runK(selected.x,selected.i));
   selected=marked=null;highlightK();
   d.items=runK(d.x,d.i);
   for(const t of d.targets)spotK(t).classList.add('target');
   for(const [n,el] of d.items.entries()){el.classList.add('lift');el.style.zIndex=300+n}
   kMotion.liftRun(d.items);
 }
 for(const el of d.items)el.style.translate=dx+'px '+(dy-(e.pointerType==='touch'?13:2))+'px';
 const to=destination(d,e);
 if(d.to!==to){
   app.querySelector('.landing')?.classList.remove('landing');
   if(to>=0)spotK(to).classList.add('landing');
   d.to=to;
 }
});
app.addEventListener('pointerup',e=>{
 const d=drag;if(!d||e.pointerId!==d.id)return;
 if(!d.items){drag=null;return}
 const to=destination(d,e);
 if(to<0){cancelK();return}
 drag=null;moveSolo(d.x,d.i,to);
});
for(const name of ['pointercancel','lostpointercapture'])app.addEventListener(name,e=>{if(drag?.id===e.pointerId)cancelK()});
window.addEventListener('blur',cancelK);
function finish(){
 if(!auto||screen!=='solo'||dlg.open||modal||!canFinish(table)){auto=false;return}
 const m=K.hint(table);
 if(!m||!(m.y>=7)||!moveSolo(m.x,m.i,m.y)){auto=false;return}
 timer=setTimeout(finish,115);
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
  case 'options':optionsPanel();break;
  case 'doneOptions':doneOptions();break;
  case 'choose':setOption(+v,+b.dataset.index);break;
  case 'restartK':popup('restart','Replay this deal?','<p>Start from the original shuffle with the same rules.</p><div class="actions">'+btn('close','Keep playing')+btn('replayK','Restart','gold')+'</div>');break;
  case 'replayK':begin(false,true);break;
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
  case 'hand':if(kind==='fish'&&!option('confirmAsk'))play({type:'ask',n:rank(+v)});else {selected=selected===+v?null:+v;draw()}break;
  case 'discard':case 'knock':play({type:'discard',n:selected,knock:op==='knock'});break;
  case 'raise':stake();break;
  case 'max':$('input').value=$('input').max;$('output').textContent=$('input').max;break;
  case 'confirm':{const n=+$('input').value;close();play({type:'raise',n});break}
  case 'stockK':moveSolo(12);break;
  case 'undo':case 'redo':{
    const [a,b]=op==='undo'?[previous,next]:[next,previous];if(a.length){auto=false;clearTimeout(timer);const before=snapshotK();b.push(JSON.stringify(table));table=JSON.parse(a.pop());changed();settleK(before)}break}
  case 'hint':if(selected)kMotion.putBack(runK(selected.x,selected.i));marked=K.hint(table);selected=null;if(!marked)toast('Try undoing a move');else if(marked.x===12)toast(table.stock.length?'Turn the stock':'Recycle the waste');highlightK();break;
  case 'newK':popup('restart',kind==='klondike'?'New deal?':'New game?','<p>'+summary(kind,nextRules(kind))+'</p><p>This replaces your current '+names[kind]+' game.</p><div class="actions">'+btn('close','Keep playing')+btn('fresh',kind==='klondike'?'New deal':'New game','gold')+'</div>');break;
  case 'finish':auto=true;finish();break;
  default:play({type:op,n:v===undefined?undefined:+v});
 }
});
let resize;
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{cancelK();if(screen!=='lobby')draw()},80)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open&&drag)cancelK();else if(e.key==='Escape'&&!dlg.open&&selected!==null){selected=null;draw()}});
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
