(()=>{
'use strict';
const $=s=>document.querySelector(s), app=$('#app'),dlg=$('dialog'),sheet=$('#sheet');
const G=Games,K=Solo,{names}=G,{ranks,rank,suit}=Cards;
const art=Illustrations.art;
const symbols=['♠','♥','♣','♦'];
const icons={
 settings:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 style:'<rect x="7" y="3" width="13" height="17" rx="2"/><path d="M4 6 2 19q0 2 2 2l9 1M13.5 7l3 4.5-3 4.5-3-4.5z"/>',
 left:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 sound:'<path d="M4 9h3l5-4v14l-5-4H4zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M4 9h3l5-4v14l-5-4H4zM16 9l6 6m-6 0 6-6"/>',
 people:'<circle cx="9" cy="7" r="3.4"/><path d="M2 20v-2a7 5 0 0 1 14 0v2M16 4q6 3 0 6M18 14q4 1 4 5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 undo:'<path d="M4 10h10a5 5 0 0 1 0 10H9M9 5l-5 5 5 5"/>',
 solo:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
 chip:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
 hint:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4"/>',
 redo:'<path d="M20 10H10a5 5 0 0 0 0 10h5M15 5l5 5-5 5"/>'
};
const icon=k=>'<svg aria-hidden="true" class="line" viewBox="0 0 24 24">'+icons[k]+'</svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const btn=(act,text,cl='',dis=false)=>'<button class="'+cl+'" data-act="'+act+'" '+(dis?'disabled':'')+'>'+text+'</button>';
const ib=(a,ic,label)=>'<button class="circle" aria-label="'+label+'" title="'+label+'" data-act="'+a+'">'+icon(ic)+'</button>';
const read=k=>{try{return JSON.parse(localStorage.getItem('gr1.'+k))}catch{return null}};
function save(k,v){try{if(v===null)localStorage.removeItem('gr1.'+k);else localStorage.setItem('gr1.'+k,JSON.stringify(v))}catch{toast('No space for this save')}}
let audio,muted=!!read('mute'),timer,notice,screen='lobby',kind='',mode='',table,seat=0,selected=null,modal='',previous=[],next=[],marked=null,auto=false,paused=false;
function tick(win=false){
 if(muted)return;
 try{
  audio ||= new AudioContext();
  if(audio.state==='suspended')audio.resume();
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  o.type=win?'sine':'triangle';o.frequency.setValueAtTime(win?610:260,t);o.frequency.exponentialRampToValueAtTime(win?920:135,t+(win?.18:.046));
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(win?.055:.035,t+.007);v.gain.exponentialRampToValueAtTime(.0001,t+(win?.45:.065));
  o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+.46);
 }catch{}
}
function toast(t){clearTimeout(notice);$('#toast').textContent=t;$('#toast').classList.add('visible');notice=setTimeout(()=>$('#toast').classList.remove('visible'),2400)}
const tag={holdem:'Heads-up poker',blackjack:'Beat the dealer',fish:'Collect sets of four',gin:'Build sets and runs',klondike:'Classic solitaire',spider:'1, 2 or 4 suits'};
const rules={
 spider:['Build eight runs from king down to ace, each in a single suit. A full run clears itself. Uncover all the cards to win.',
 'Place a card on the next higher rank of any suit. Only a descending sequence of one suit moves together. Tap the first card to move it or drag the sequence. Any card or movable sequence can fill an empty column.',
 'Fill all empty columns before dealing a new row. Try one suit on Easy with Winnable only. Use Hint or Undo as often as you like. Restart replays the same shuffle.'],
 holdem:['Win the pot by making the best five-card hand or getting your opponent to fold. The table options set your starting chips and blinds.','The button pays the small blind. The other seat pays the big blind. Use your two cards and the five shared cards. Bet before the flop and after the flop, turn and river. Check to pass when nothing is owed. Call to match, raise to increase, or fold to concede.','Strongest first · straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card. Ties split the pot. Bets are capped at the smaller stack.'],
 blackjack:['Get closer to 21 than the dealer without going over. With a friend you each play against the same dealer.','Cards count at face value. Jacks, Queens and Kings are 10. An Ace counts as 1 or 11. Hit takes a card. Stand keeps your total. Double takes one more card and doubles the bet. Some tables allow this only on totals of 9 through 11.','The dealer stands on hard 17. The table can allow a hit on soft 17, such as an ace and a six. Blackjack pays 3 to 2, other wins pay even money and ties return the bet. No splitting or insurance. Play chips only.'],
 fish:['Collect more books than your opponent. A book is all four cards of one rank.','Tap a card in your hand to ask for all cards of that rank. If you get any, ask again. Otherwise you draw a card. With the extra turn option on, drawing the rank you asked for lets you play again.','Books are set aside automatically. Empty hands refill while there are cards left. After all 13 books, the player with the most books wins.'],
 gin:['Reach the table’s target score to win. Build sets of three or four of a kind, or runs of three or more consecutive cards of one suit. Aces are low.','Draw from the stock or the discard pile. Select a card, then discard it. You cannot immediately discard the face-up card you took. Lines mark your best melds. Leftover cards are deadwood. Face cards count 10.','You can knock at the chosen deadwood limit or below. Gin only requires zero deadwood. Your opponent can lay off on your melds. The lower total scores the difference. Gin means zero deadwood and adds 25 with no layoff. If a knock is tied or beaten, the opponent scores an extra 25.'],
 klondike:['Build the four suit piles from Ace through King. On the table, stack cards in descending order with alternating colors. Only Kings can start an empty column.','Tap a card or run to move it, or drag to choose a destination. With Tap to move off, tap the card and then a highlighted spot.','Draw one or three from the stock. Only the top card of the waste can move. Tap the empty stock to recycle if you have passes left. Score 10 for moving home, 5 for uncovering a card or moving from waste to a column. Returning from home costs 15. Recycling costs 100 in Draw One or 20 after three passes in Draw Three.']
};
const linked=tableLink(window.ams,{
 persist(v,strict){if(strict)localStorage.setItem('gr1.live',JSON.stringify(v));else save('live',v)},
 load:()=>read('live'),idle:()=>screen==='lobby'&&!modal,
 status(){if(mode==='link')draw();else if(screen==='lobby'){lobby();if(modal==='friends')friends(kind)}},
 offer(g,opts){clearTimeout(timer);kindOffer=g;popup('invite','Join a friend?',art(g)+'<p>Your friend is inviting you to play '+names[g]+'.</p><p class="summary">'+summary(g,opts)+'</p><div class="actions">'+btn('decline','Decline')+btn('join','Join table','gold')+'</div>')},
 ended(msg){close();if(mode==='link')home();else{draw();schedule()}toast(msg)},
 play(s,p){if(!['lesson','reference','style','preferences'].includes(modal))close();clearTimeout(timer);seat=p;table=s;mode='link';save('active',null);screen='table';kind=s.g;selected=null;draw();if(s.phase==='over')tick(true)},
 error:toast
});
let kindOffer='';
function popup(key,title,body){
 dlg.className=key;
 modal=key;sheet.innerHTML=ib('close','close','Close')+'<h2 id="title">'+title+'</h2>'+body;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
function close(){modal='';dlg.close();dlg.className=''}
function dismiss(){
 if(modal==='preferences')return doneOptions();
 if(modal==='invite'||modal==='waiting')linked.leave();
 close();if(screen==='lobby'){kind='';lobby()}else schedule();
}
dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
dlg.addEventListener('click',e=>{if(e.target===dlg)dismiss()});
const sound=()=>ib('sound',muted?'mute':'sound',muted?'Turn sound on':'Mute sound');
const styleButton=()=>ib('style','style','Cards & table');
const spiderTable=createSpiderTable({
 back:home, muted:()=>muted, setMuted:value=>{muted=value;save('mute',value)},
 afterStyle(){if(modal==='style'){modal='';schedule()}}
});
const badge=()=>btn('together',icon('people')+'<span>'+(linked.ready()?'Friend connected':'Play together')+'</span>','together'+(linked.ready()?' online':''));
function lobby(){
 app.className='lobby';applyDisplay();
 app.innerHTML='<header><div>'+styleButton()+sound()+ib('help','help','How to play')+'</div><div class="brand"><div class="crest"><i></i>'+Art.pip(0)+'<i></i></div><h1>Quilted Cards</h1></div>'+badge()+'</header>'+
 '<div id="shelf">'+G.games.map((g,i)=>{
  const resume=read(g);
  return '<button class="tile '+g+'" data-act="pick-'+g+'"><span class="rim"></span>'+art(g)+
    '<span class="tileText"><strong>'+names[g]+'</strong><span>'+(resume?'Resume game':tag[g])+'</span></span>'+icon('right')+'</button>';
 }).join('')+'</div><div class="flourish">'+[0,1,2,3].map(s=>Art.pip(s)).join('')+'</div>';
}
function head(extra=''){
 return '<header class="bar">'+btn('home',icon('left')+'<span>Back</span>','backBtn')+'<h1>'+names[kind]+'</h1><div>'+extra+styleButton()+ib('options','settings','Game options')+ib('help','help','How to play')+'</div></header>';
}
function home(){
 cancelK();
 app.hidden=false;
 save('active',null);
 if(mode==='link')linked.leave();
 clearTimeout(timer);auto=false;close();table=null;kind=mode='';seat=0;selected=marked=null;screen='lobby';previous=[];next=[];lobby();
}
function pick(g){
 kind=g;
 const solitaire=g==='klondike'||g==='spider',resume=read(g);
 const bot=g==='blackjack'?'Play the dealer':solitaire?'Start game':'Play computer';
 popup('pick',names[g],art(g)+(g==='spider'?'':'<p class="summary">'+(resume?'Saved · '+summary(g,G.rules(g,resume.rules||(g==='klondike'?{winnable:false}:{}))):summary(g,nextRules(g)))+'</p>')+'<div class="options">'+(resume?btn('resume','Resume game','gold'):'')+btn('start',resume?'New '+(solitaire?'deal':'solo game'):bot,resume?'':'gold')+
 (!solitaire?btn('friend',icon('people')+(linked.ready()?'Invite friend':'Play with a friend')):'')+(g==='spider'?btn('rules','How to play','text'):'<div class="more">'+btn('options',icon('settings')+'Options')+btn('rules','How to play')+'</div>')+'</div>');
}
function friends(g){
 if(linked.ready()){
   if(G.games.slice(0,4).includes(g)){
     linked.invite(g,nextRules(g));popup('waiting','Invitation sent',art(g)+'<p>Waiting for your friend to join '+names[g]+'.</p>'+btn('close','Cancel'));return;
   }
   popup('friends','Friend connected','<p>Choose a game to invite your friend.</p><div class="options">'+G.games.slice(0,4).map(k=>btn('invite-'+k,names[k])).join('')+'</div>');return;
 }
 const directions=window.ams?'<p>Open <b>Play together</b> in AMS and choose a friend. Or host a room and share the number privately.</p><p>Once connected, choose a game and tap <b>Invite friend</b>. Your friend can then join the table.</p><p>Use the same version on both devices. For a numbered room, use Back in AMS to save before switching devices.</p>':
 '<p>For multiplayer, open <b>Quilted Cards</b> in AllMyStuff on both devices. Use <b>Play together</b> to connect with a friend.</p><p>This offline copy includes all six games for solo play.</p>';
 popup('friends','Play together',directions+btn('close','Got it','gold'));
}
function help(){
 if(screen==='lobby'&&!kind)return popup('guide','How to play','<div class="options">'+G.games.map(k=>btn('learn-'+k,art(k)+names[k]+icon('right'))).join('')+'</div>');
 showLesson(0);
}
function begin(resume,restart=false){
 cancelK();auto=false;
 if(kind==='spider'){
   close();clearTimeout(timer);mode=screen='spider';app.hidden=true;
   save('active',kind);spiderTable.enter(!resume);return;
 }
 close();clearTimeout(timer);seat=0;mode='solo';selected=marked=null;screen=kind==='klondike'?'solo':'table';
 const old=table,recent=read('recentK')||[];
 table=(resume&&read(kind))||(screen==='solo'?(restart?K.start(old.rules,old.initial):K.start(nextRules(kind),null,recent)):G.deal(kind,null,true,nextRules(kind)));
 if(restart)table.number=old.number;
 else if(!resume&&screen==='solo'&&table.number)save('recentK',[...recent,table.number].slice(-12));
 previous=[];next=[];changed();
}
function changed(){
 selected=null;marked=null;
 const over=screen==='solo'?K.won(table):table.phase==='over';
 if(mode==='solo'){
   const done=over&&!(screen==='table'&&!G.matchOver(table));
   save(kind,done?null:table);
   save('active',done?null:kind);
 }
 draw();if(over)tick(true);else schedule();
}
function schedule(){
 clearTimeout(timer);
 if(screen==='table'&&mode==='solo'&&table.turn===1){
   timer=setTimeout(()=>{if(modal)return;if(G.act(table,1,G.bot(table,option('easy')))){tick();changed()}},option('pace'));
 }
}
function play(a){
 if(!table||screen!=='table'||(table.turn!==seat&&a.type!=='again'))return;
 if(mode==='link'){linked.play(a);if(linked.waiting())draw();return}
 if(a.type==='again')table=G.deal(kind,G.matchOver(table)?null:table,true,nextRules(kind));
 else if(!G.act(table,seat,a))return;
 changed();
}
const label=p=>p===seat?'You':mode==='link'?'Friend':'Computer';
const card=(c,attr='',cl='')=>'<button '+attr+' class="card '+cl+(c<0?' covered':'')+'" aria-label="'+(c<0?'Face down':Cards.name(c))+'">'+(c<0?'<i class="design"></i>':Art.face(c,4))+'</button>';
const row=(h,cl='')=>'<div class="cardrow '+cl+'">'+h.map(c=>card(c,'disabled')).join('')+'</div>';
const pile=(n,act='')=>'<div class="stock">'+(n?card(-1,act?'data-act="'+act+'"':'disabled'):'<i class="space"></i>')+'<small>'+n+'</small></div>';
const note=t=>'<span class="note">'+t+'</span>';
const coins=n=>'<span class="coins">'+icon('chip')+n+'</span>';
function cardsInHand(h,g,interact){
 const gin=g==='gin',a=gin?G.ginHand(h):null;
 if(gin)h=option('sort')==='Melds'?[...a.groups.flat(),...a.free]:h.slice().sort(option('sort')==='Suit'?Cards.bySuit:Cards.byRank);
 const rows=Math.ceil(h.length/(innerWidth<580&&innerHeight>innerWidth?6:13))||1;
 let sections='';
 for(let i=0;i<rows;i++){
   const hand=h.slice(i*Math.ceil(h.length/rows),(i+1)*Math.ceil(h.length/rows));
   sections+='<div class="handline" style="--count:'+hand.length+'">'+hand.map(c=>{
    const group=gin?a.groups.findIndex(m=>m.includes(c)):-1;
    return card(c,interact&&table.forbidden!==c?'data-act="hand-'+c+'"':'disabled',(selected===c?'picked ':'')+(group>=0?'meld m'+group:''));
   }).join('')+'</div>';
 }
 return '<div class="hand" style="--rows:'+rows+'">'+sections+'</div>';
}
// The public card labels identify visible cards without looking at a hidden hand.
function tableBounds(){
 const map=new Map();
 if(!option('motion')||!app.classList.contains(kind))return map;
 for(const el of app.querySelectorAll('.card:not(.covered)')){
   map.set(el.getAttribute('aria-label'),el.getBoundingClientRect());
 }
 const stock=app.querySelector('.middle .stock .card');
 if(stock)map.set('deck',stock.getBoundingClientRect());
 return map;
}
function settleTable(before){
 if(!option('motion'))return;
 const cards=Array.from(app.querySelectorAll('.card:not(.covered)'),el=>[el,el.getBoundingClientRect()]);
 for(const [el,r] of cards){
   const shown=before.get(el.getAttribute('aria-label'));
   const from=shown||(!el.closest('.hand')?null:before.get('deck'));
   if(!shown)kMotion.turnCard(el,null,0,185);
   if(!from)continue;
   const dx=from.left-r.left,dy=from.top-r.top;
   if(Math.abs(dx)+Math.abs(dy)<1)continue;
   const end=el.classList.contains('picked')?'translateY(-10px) rotate(-2deg)':'none';
   const start='translate('+dx+'px,'+dy+'px) scale('+from.width/r.width+')';
   const zIndex=from.width===r.width&&Math.abs(dy)<5?1:20;
   el.animate([{transform:start+' '+(end==='none'?'':end),zIndex},{transform:end,zIndex}],{duration:175,easing:'cubic-bezier(.2,.72,.24,1)'});
 }
}
function tableView(){
 const t=mode==='solo'?G.view(table,0):table,p=seat,q=1-p,h=t.hands[p],remote=t.hands[q],over=t.phase==='over';
 const mine=t.turn===p&&!linked.waiting(),gin=kind==='gin',hold=kind==='holdem',bj=kind==='blackjack';
 const name=label(q),opts=G.rules(kind,t.rules);
 let top='',center='',your='',actions='',status=mine?'Your turn':linked.waiting()?'Sending…':name+'’s turn';
 let msg=esc(t.msg).replaceAll('Player 1',label(0)).replaceAll('Player 2',label(1)).replace('You has','You have');
 if(hold){
  const o=G.options(t,p),stage=['Pre-flop','','','Flop','Turn','River'][t.board.length];
  top=note(name+(q===t.starter?' · Dealer':''))+row(remote)+coins(t.chips[q]);
  center='<div class="pot">'+note(stage)+coins(G.sum(t.paid))+' pot</div><div class="cardrow boardcards">'+t.board.map(c=>card(c,'disabled')).join('')+'<i class="space"></i>'.repeat(5-t.board.length)+'</div>';
  const best=G.best(h.concat(t.board));
  your=coins(t.chips[p])+row(h)+note((p===t.starter?'Dealer · ':'')+(best.length?G.pokerLabel(best):'Your cards'));
  if(mine)actions=btn('fold','Fold')+btn('call',o.call?'Call '+o.call:'Check','gold')+(o.max>o.call?btn('raise',o.call?'Raise':'Bet'):'');
 } else if(bj){
  const total=h=>h.length?G.natural(h)?'Blackjack':G.total(h)>21?'Bust':G.total(h):'';
  top=note('Dealer')+(t.dealer.length?row(t.dealer):row([-1,-1]))+note(t.show?total(t.dealer):'');
  center=t.solo?'<div class="house">Blackjack pays 3 to 2</div>':note(name)+row(remote)+note(total(remote));
  const stacks='<svg viewBox="0 0 136 62" class="bankroll" aria-hidden="true">'+Illustrations.chips(36,42,6,'#165f50')+Illustrations.chips(97,46,8,'#b74134')+Illustrations.chips(67,51,4,'#b7812b')+'</svg>';
  your=coins(t.chips[p])+(h.length?row(h):stacks)+note((h.length?'You · '+total(h):'Your chips')+(t.bets[p]?' · Bet '+t.bets[p]:''));
  if(mine&&t.phase==='bet'){
   status='Choose your bet';actions=[10,20,50,100].filter(n=>t.chips[p]>=n).map(n=>btn('bet-'+n,coins(n),n===20?'gold':'')).join('');
   msg='Play chips only';
  } else if(mine){
   actions=btn('hit','Hit','gold')+btn('stand','Stand')+(G.canDouble(t,p)?btn('double','Double'):'');
   msg=opts.soft?'Dealer hits soft 17':'Dealer stands on 17';
  }
 } else {
  const score=i=>gin?t.score[i]+' pts':t.books[i].length+' books';
  top=note(name+' · '+score(q))+(over&&gin?row(remote,'revealed'):row(remote.slice(0,7),'fan'))+note(remote.length+' cards');
  const draw=mine&&t.phase==='draw';
  center=pile(t.stock,draw?'stock':'')+(gin?(t.pile.length?card(t.pile[0],draw?'data-act="take"':'disabled'):'<i class="space"></i>'):'<div class="bookList">'+note('Your books')+'<b>'+(t.books[p].map(n=>ranks[n-1]).join(' · ')||'—')+'</b></div>');
  const gh=gin?G.ginHand(h):null;
  your='<div class="you">'+note('You · '+score(p)+(gin?'  ·  Deadwood '+gh.dead:''))+
      cardsInHand(h,kind,mine&&(!gin||t.phase==='discard'))+'</div>';
  if(mine){
    if(!gin){status=option('confirmAsk')?'Choose a rank':'Tap a card to ask for that rank';actions=selected===null?note('Collect all four of a kind'):btn('ask-'+rank(selected),'Ask for '+ranks[rank(selected)-1]+'s','gold')}
    else if(draw){status='Draw a card';actions=btn('stock','Draw stock','gold')+btn('take','Take discard')}
    else if(selected===null){status='Choose a card to discard';actions=note('Lines mark melds')}
    else{
      const left=G.ginHand(h.filter(n=>n!==selected)).dead;
      status='Deadwood after discard · '+left;
      actions=btn('discard',left?'Discard':'Gin!','gold')+(left>0&&left<=opts.knock?btn('knock','Knock'):'');
    }
  }
 }
 if(over){
   const n=bj?t.net[p]:0;
   status=bj?(n===0?'Push':n>0?'You win '+n:'You lose '+(-n)):t.winner===-1?'Tie':t.winner===p?'You win!':name+' wins';
   msg=esc(t.reason)+(hold?' · Pot '+G.sum(t.paid):bj&&!t.solo?' · Friend '+(t.net[q]>0?'+':'')+t.net[q]:kind==='fish'?' · '+t.books[p].length+' to '+t.books[q].length:'');
   actions=btn('home','Quilted Cards')+btn('again',G.matchOver(t)?'Play again':'Next deal','gold',linked.waiting());
 }else if(!mine){actions='<span class="thinking"><i></i><i></i><i></i></span>'}
 if(mode==='link'&&!linked.ready()){status='Reconnecting…';msg='Waiting for your friend to return';}
 app.className='play '+kind;applyDisplay();
 const last=tableBounds();
 app.innerHTML=head()+'<section class="felt"><div class="opponent">'+top+'</div><div class="middle">'+center+'</div><div class="turn '+(mine||over?'live':'')+'" role="status"><strong>'+status+'</strong><small>'+msg+'</small></div><div class="player">'+your+'</div><div class="actions">'+actions+'</div></section>';
 settleTable(last);
}
function draw(){if(screen==='lobby')lobby();else if(screen==='solo')soloView();else if(screen==='table')tableView()}
