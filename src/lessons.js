// Diagrams use the very same deck as the playable tables.
let lessonIndex=0,swipeStart=null;
function demoCard(code,i=0){
 const c=code.replace(/^[*!~]/,'');
 const id='SHCD'.indexOf(c.at(-1))*13+ranks.indexOf(c.slice(0,-1));
 const cl=code[0]==='*'?' shine':code[0]==='!'?' fly':code[0]==='~'?' faint':'';
 if(c==='?')return '<span class="card demo'+cl+'" aria-label="Stock"><i class="design"></i></span>';
 if(c==='_')return '<span class="card demo empty" aria-label="Empty column"></span>';
 return '<span class="card demo'+cl+'" style="--i:'+i+'" role="img" aria-label="'+Cards.name(id)+'">'+Art.face(id,4)+'</span>';
}
const spread=(hand,cl='')=>'<div class="spread '+cl+'">'+hand.split(' ').map(demoCard).join('')+'</div>';
const group=(title,art)=>'<div class="example"><b>'+title+'</b>'+art+'</div>';
const band=(...els)=>'<div class="band">'+els.join('')+'</div>';
const flag=t=>'<strong class="flag">'+t+'</strong>';
const arrow=()=>'<span class="direction">'+icon('right')+'</span>';
const showCards=(title,hand,cl='')=>group(title,spread(hand,cl));
const chipArt=(n,col)=>'<svg viewBox="0 0 58 60" class="demoCoins" aria-hidden="true">'+Illustrations.chips(29,49,n,col)+'</svg>';
const lessons={
 spider:[
  ['Build down by one','Put a seven on an eight, even if the suits differ. Moving the seven uncovers the card beneath it.',
   ()=>band(showCards('Move','7S'),arrow(),showCards('Onto an eight','8H !7S','column'))],
  ['Move a whole run','Cards in descending order move together when they share a suit. Drag the eight to move both cards, or tap to auto-move.',
   ()=>band(showCards('Move both','8S 7S','column'),arrow(),showCards('Onto a nine','9S !8S !7S','column'))],
  ['Clear eight runs','Build from king down to ace in one suit. A complete run leaves the table automatically. Fill every empty column before dealing another row.',
   ()=>band(showCards('Start','KS QS JS','column'),arrow(),showCards('Finish','3S 2S !AS','column'))+flag('One suit')],
  ['Which pair can move?','Both pairs count down by one. Which pair can you move together onto a nine?',
   ()=>band(showCards('Pair A','8S 7H','column'),showCards('Pair B','8H 7H','column')),
   [['Pair A','Pair B'],1,'Both hearts move together. You can build across suits, but the spade and heart must move separately.']]
 ],
 holdem:[
  ['Find your best five','Pick the best five of the seven cards. Here the ten through ace of hearts make a royal flush.',
   ()=>showCards('Your cards','*AH *KH')+showCards('Shared cards','*QH *JH *10H ~7C ~2D')],
  ['Watch the board grow','Bet before the shared cards appear and after each reveal. The flop brings three cards. The turn and river add one each.',
   ()=>band(showCards('Flop','QH JH 10H'),showCards('Turn','7C'),showCards('River','!2D'))+flag('3  +  1  +  1')],
  ['Match a bet or fold','Call to match the bet. Raise to put in more, or fold to leave the hand. If you owe nothing, check to pass.',
   ()=>band(group('Their bet',chipArt(6,'#b54042')),arrow(),group('Your call',chipArt(6,'#158274')))+flag('20 chips each')],
  ['Which hand wins?','At showdown, the strongest five cards win the pot. A straight is five cards in order. Can it beat two pairs?',
   ()=>showCards('Straight','4H 5S 6C 7H 8D')+showCards('Two pair','KS KD 9C 9D 4S'),
   [['Straight','Two pair'],0,'A straight beats two pair, even a pair of kings and a pair of nines.']]
 ],
 blackjack:[
  ['Beat the dealer','Get closer to 21 than the dealer without going over. Tens and face cards count as 10. Here 19 beats 17.',
   ()=>band(showCards('Dealer · 17','KS 7D'),showCards('You · 19','*10H *9C'))+flag('You win')],
  ['An ace can change','An ace counts as 11 until that would take you over 21. Draw the eight and the ace counts as 1 instead.',
   ()=>showCards('11 + 6 = 17','*AH 6S')+showCards('1 + 6 + 8 = 15','*AH 6S !8D')],
  ['Hit or stand','Hit to take a card. Stand to keep your total. Double on your first two cards to double the bet and take just one more card.',
   ()=>band(showCards('16','10C 6H'),arrow(),showCards('Hit','!4D'))+flag('20 · Stand')],
  ['Which is blackjack?','Both hands total 21. Only an ace and a ten-point card in your first two cards earn the 3 to 2 payout against a regular hand.',
   ()=>showCards('Hand A','7H 6C 8S')+showCards('Hand B','AS KD'),
   [['Hand A','Hand B'],1,'The ace and king make a natural blackjack. Three cards totaling 21 count as a regular hand.']]
 ],
 fish:[
  ['Collect all four','All four cards of one rank make a book. The game sets it aside for you. Collect more books than your opponent to win.',
   ()=>showCards('Four sevens','7S 7H 7C !7D','fanout')+flag('1 book')],
  ['Ask for a rank','Tap a card you hold to ask for that rank. Your opponent gives you every match, and you get another turn.',
   ()=>showCards('“Any sevens?”','*7S *7H QC')+showCards('You get a seven','7S 7H !7C QC')],
  ['Go fish!','No matches? Draw from the stock. If you draw the rank you asked for, you get another turn. Otherwise, your opponent goes next.',
   ()=>band(showCards('Stock','?'),arrow(),showCards('You drew','!7D'))+flag('Seven! Ask again')],
  ['What can you ask for?','You can ask for any rank in your hand, even if you only have one of that rank.',
   ()=>showCards('Your hand','3C 9S QH KD','fanout'),
   [['Fives','Queens'],1,'You hold the queen of hearts, so you can ask for queens. You need a five before you can ask for fives.']]
 ],
 gin:[
  ['Build sets and runs','A set has three or four of a kind. A run has at least three in order in one suit. Both are called melds.',
   ()=>showCards('Set · same rank','7C 7H 7S')+showCards('Run · same suit','4H 5H !6H')],
  ['Draw one, discard one','Draw from the stock or take the top discard. Here the six completes your run. Tap the king, then Discard.',
   ()=>band(showCards('In your hand','4H 5H ~KS'),showCards('Take','*6H'))+band(showCards('Keep','4H 5H !6H'),showCards('Discard','KS'))],
  ['Count what’s left','Unmatched cards are deadwood. Knock at the table limit or below, or go gin with zero. Aces count 1, face cards count 10.',
   ()=>band(showCards('Set','7S 7H 7C 7D','tight'),showCards('Run','3D 4D 5D 6D','tight'))+showCards('Deadwood · 2 + 8 = 10','*2C *8S')],
  ['What goes?','Your other seven cards form melds. Which card would you discard to keep the run in hearts?',
   ()=>showCards('Last four cards','4H 5H 6H KS','fanout'),
   [['Six','King'],1,'Discard the king. The four, five and six of hearts form a run. That’s gin!']]
 ],
 klondike:[
  ['Stack by color','Build down one rank at a time, alternating black and red. Here a red queen fits on a black king, then a black jack fits on the queen.',
   ()=>spread('KS QH !JC','column')+flag('King · Queen · Jack')],
  ['Move a whole stack','Tap a face-up card to move its stack or drag it to a column. With Tap to move off, tap a destination next. Only kings can start empty columns.',
   ()=>band(showCards('Move','8H 7C','column'),arrow(),showCards('Onto a nine','9S !8H !7C','column'))],
  ['Turn over the stock','Tap the face-down pile to reveal the next card. Play the top face-up card if it fits, or turn another. Tap the empty stock to recycle if you have another pass.',
   ()=>band(showCards('Stock','?'),arrow(),showCards('Top card','!6D'))+flag('One card at a time')],
  ['What goes on the two?','Build the four suit piles up from ace to king. Finish all four to win. Which card comes next on this pile?',
   ()=>showCards('Hearts','AH 2H _')+band(showCards('Choice A','3S'),showCards('Choice B','3H')),
   [['A · Spades','B · Hearts'],1,'The three of hearts continues the suit. Alternate colors only in the columns below.']]
 ]
};
function showLesson(n){
 const pages=lessons[kind];
 if(!pages||!pages[n])return;
 lessonIndex=n;
 const [title,text,paint,quiz]=pages[n];
 const progress=pages.map((p,i)=>'<button data-act="step-'+i+'" aria-label="Lesson '+(i+1)+'" '+(i===n?'aria-current="step"':'')+' class="'+(i<=n?'lit':'')+'"><i></i></button>').join('');
 const last=n===pages.length-1;
 const finish=screen==='lobby'?btn('pick-'+kind,'Choose table','gold'):btn('close','Got it','gold');
 const answers=quiz?'<div class="choices">'+quiz[0].map((label,i)=>btn('answer-'+i,label)).join('')+'</div>':'';
 popup('lesson',names[kind],
 '<section class="diagram '+kind+' example'+n+'"><div class="rim"></div>'+paint()+'</section>'+
 '<section class="lessonText"><div class="progress">'+progress+'<small>'+(n+1)+' / '+pages.length+'</small></div>'+
 '<div aria-live="polite" class="explain"><h3>'+title+'</h3><p>'+text+'</p>'+answers+'</div>'+
 '<nav class="lessonNav">'+btn('reference','Full rules','toRules')+
 (n?ib('step-'+(n-1),'left','Previous step'):'')+(last?finish:btn('step-'+(n+1),'Next'+icon('right'),'gold'))+'</nav></section>');
}
function answerLesson(i){
 const quiz=lessons[kind][lessonIndex][3];
 if(!quiz)return;
 const correct=i===quiz[1];
 const choices=sheet.querySelectorAll('.choices button');
 choices.forEach((b,j)=>{b.className=j===quiz[1]?'rightChoice':j===i?'wrongChoice':'';b.setAttribute('aria-pressed',String(j===i))});
 sheet.querySelector('.explain p').textContent=(correct?'Yes! ':'')+quiz[2];
 const examples=sheet.querySelectorAll('.diagram .spread');
 if(kind==='gin'||kind==='fish')examples[0].children[kind==='gin'?3:2].classList.add('answerGlow');
 else examples[kind==='klondike'?2:quiz[1]].classList.add('answerGlow');
 if(correct)tick(true);
}
function reference(){
 const hands=[
  ['Straight flush','9H 10H JH QH KH'],['Four of a kind','9S 9C 9H 9D 2D'],['Full house','KS KH KC 4H 4S'],
  ['Flush','2C 4C 8C JC AC'],['Straight','4D 5S 6D 7H 8C'],['Three of a kind','6S 6H 6D JS 2C'],
  ['Two pair','AD AS 5C 5H 3C'],['One pair','4H 4C 7D 8C KS'],['High card','AH JC 9D 6C 2S']
 ];
 const chart=kind==='holdem'?'<h3>Strongest to weakest</h3>'+hands.map(([name,h])=>'<div class="ranking"><b>'+name+'</b>'+spread(h)+'</div>').join(''):'';
 const active=screen==='lobby'?nextRules(kind):currentRules();
 const info=kind==='spider'?'':'<p><b>'+summary(kind,active)+'</b></p>';
 const credits=kind==='klondike'?'<p>Numbered deals adapted from klondikesolitaire.com under CC BY 4.0. We selected wins and checked pass limits.</p>':'';
 const paragraphs=rules[kind].map((s,i)=>'<p>'+(kind==='holdem'&&i===2?'A royal flush is an ace-high straight flush. Ties split the pot. Bets are capped at the smaller stack.':s)+'</p>').join('');
 popup('reference',names[kind],btn('step-'+lessonIndex,icon('left')+'Back to examples','returnLink')+info+paragraphs+chart+credits+btn('step-'+lessonIndex,'Back to examples','gold'));
}
dlg.addEventListener('touchstart',e=>{swipeStart=modal==='lesson'&&e.touches.length===1?e.touches[0]:null},{passive:true});
dlg.addEventListener('touchend',e=>{
 const start=swipeStart;swipeStart=null;if(!start||modal!=='lesson')return;
 const t=e.changedTouches[0],dx=t.clientX-start.clientX;
 if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(t.clientY-start.clientY)*1.5)showLesson(lessonIndex-Math.sign(dx));
},{passive:true});
dlg.addEventListener('keydown',e=>{
 if(modal!=='lesson'||!['ArrowRight','ArrowLeft'].includes(e.key))return;
 e.preventDefault();showLesson(lessonIndex+(e.key==='ArrowRight'?1:-1));
});
