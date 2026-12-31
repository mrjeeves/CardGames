'use strict';
const Cards=(()=>{
 const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
 const rank=c=>c%13+1,suit=c=>Math.floor(c/13);
 const suits=['spades','hearts','clubs','diamonds'];
 const name=c=>ranks[c%13]+' of '+suits[suit(c)];
 const bySuit=(a,b)=>a-b,byRank=(a,b)=>rank(a)-rank(b)||a-b;
 function shuffle(arr){
   for(let n=arr.length;n>1;n--){
     const i=Math.floor(Math.random()*n);
     [arr[i],arr[n-1]]=[arr[n-1],arr[i]];
   }
   return arr;
 }
 const deck=()=>shuffle(Array.from({length:52},(_,i)=>i));
 return {rank,suit,ranks,suits,name,bySuit,byRank,deck,shuffle};
})();
const Games=(()=>{
 const {rank,suit,ranks,byRank,bySuit,deck}=Cards;
 const names={holdem:'Texas Hold’em',blackjack:'Blackjack',fish:'Go Fish',gin:'Gin Rummy',klondike:'Klondike',spider:'Spider Solitaire'};
 const games=Object.keys(names);
 const pips=c=>Math.min(10,rank(c)), sum=a=>a.reduce((s,n)=>s+n,0);
 const points=h=>sum(h.map(pips));
 const who=p=>'Player '+(p+1);
 function take(s,p,n=1){s.hands[p].push(...s.stock.splice(0,n))}
 function finish(s,winner,reason){s.phase='over';s.winner=winner;s.reason=reason;s.turn=-1}
 // Only these table rules travel in invitations and public views.
 const variants={
   holdem:{stack:[500,1000,2000],blind:[10,20,50]},
   blackjack:{stack:[500,1000,2000],soft:[false,true],double:[false,true]},
   fish:{hand:[7,5],bonus:[true,false]},
   gin:{target:[100,50,150],knock:[10,5,0]},
   klondike:{draw:[1,3],limit:[0,1,3],winnable:[true,false]}
 };
 function rules(g,raw){
   return Object.fromEntries(Object.entries(variants[g]||{}).map(([k,allowed])=>
     [k,allowed.includes(raw?.[k])?raw[k]:allowed[0]]));
 }
 function deal(g,prev,solo=false,choices){
   const opts=rules(g,prev?prev.rules:choices);
   const s={g,rules:opts,hands:[[],[]],stock:deck(),turn:prev?1-prev.starter:0,phase:'play',msg:'',round:(prev?.round||0)+1,solo};
   s.starter=s.turn;
   if(g==='holdem'){
     s.chips=prev?.chips.slice()||[opts.stack,opts.stack];s.paid=[0,0];s.street=[0,0];s.board=[];s.acted=false;s.raise=opts.blind;
     take(s,0,2);take(s,1,2);
     const cap=Math.min(...s.chips);
     bet(s,s.turn,Math.min(opts.blind/2,cap));bet(s,1-s.turn,Math.min(opts.blind,cap));s.msg='Blinds '+opts.blind/2+' / '+opts.blind;
     if(s.paid[0]===s.paid[1]) nextStreet(s);
   } else if(g==='blackjack'){
     s.turn=0;s.starter=0;s.dealer=[];s.chips=prev?.chips.slice()||[opts.stack,opts.stack];s.bets=[0,0];s.phase='bet';
   } else if(g==='gin'){
     s.score=prev?.score.slice()||[0,0];take(s,0,10);take(s,1,10);s.pile=s.stock.splice(0,1);s.phase='draw';
     s.hands.forEach(h=>h.sort(bySuit));
   } else if(g==='fish'){
     s.books=[[],[]];take(s,0,opts.hand);take(s,1,opts.hand);books(s,0);books(s,1);
   }
   return s;
 }
 // Compare the best five cards, including the ace-low straight and all tie breakers.
 const pokerNames=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
 function five(h){
   const v=h.map(c=>rank(c)===1?14:rank(c)).sort((a,b)=>b-a);
   const u=[...new Set(v)],count=n=>v.filter(x=>x===n).length;
   const straight=u.length===5&&(v[0]-v[4]===4?v[0]:v[0]===14&&v[1]===5?5:0);
   const flush=h.every(c=>suit(c)===suit(h[0]));
   if(straight&&flush)return [8,straight];
   u.sort((a,b)=>count(b)-count(a)||b-a);
   const a=count(u[0]),b=count(u[1]);
   if(a===4)return [7,...u];
   if(a===3&&b===2)return [6,...u];
   if(flush)return [5,...v];
   if(straight)return [4,straight];
   return [a===3?3:a===2?(b===2?2:1):0,...u];
 }
 function cmp(a,b){for(let i=0;i<a.length;i++) if(a[i]!==b[i])return a[i]-b[i];return 0}
 function best(h){
   if(h.length<5)return [];
   if(h.length===5)return five(h);
   let high=[];
   for(let i=0;i<h.length;i++){
     const v=best(h.filter((_,j)=>i!==j));if(!high.length||cmp(v,high)>0)high=v;
   }
   return high;
 }
 const pokerLabel=a=>a[0]===8&&a[1]===14?'Royal flush':pokerNames[a[0]];
 function bet(s,p,n){s.chips[p]-=n;s.paid[p]+=n;s.street[p]+=n}
 function options(s,p){
   const q=1-p,call=s.street[q]-s.street[p],max=Math.min(s.chips[p],s.chips[q]+call);
   return {call,max,min:Math.min(max,call+s.raise)};
 }
 function pot(s,w,reason){
   if(w===-1)s.chips=s.chips.map(n=>n+sum(s.paid)/2);else s.chips[w]+=sum(s.paid);
   finish(s,w,reason);
 }
 function nextStreet(s){
   if(s.board.length===5||Math.min(...s.chips)===0){
     s.board.push(...s.stock.splice(0,5-s.board.length));
     const a=s.hands.map(h=>best(h.concat(s.board))),diff=cmp(...a);
     s.show=true;
     return pot(s,diff===0?-1:diff>0?0:1,pokerLabel(a[diff>=0?0:1]));
   }
   s.board.push(...s.stock.splice(0,s.board.length?1:3));
   s.street=[0,0];s.raise=s.rules?.blind||10;s.acted=false;s.turn=1-s.starter;
 }
 function poker(s,p,{type,n}){
   const {call,max,min}=options(s,p);
   if(type==='fold'){pot(s,1-p,'Fold');return true}
   if(type==='raise'&&Number.isInteger(n)&&n>=min&&n<=max&&n>call){
     bet(s,p,n);s.raise=n-call;s.acted=true;s.msg=who(p)+' '+(call?'raised':'bet')+' to '+s.street[p];s.turn=1-p;return true;
   }
   if(type!=='call')return false;
   bet(s,p,call);s.msg=who(p)+(call?' called '+call:' checked');
   if(s.acted||Math.min(...s.chips)===0)nextStreet(s);
   else {s.acted=true;s.turn=1-p}
   return true;
 }
 function total(h){
   let val=points(h);
   if(val<=11&&h.some(c=>rank(c)===1))val+=10;
   return val;
 }
 const natural=h=>h.length===2&&total(h)===21;
 function canDouble(s,p){
   return s.hands[p].length===2&&s.chips[p]>=2*s.bets[p]&&(!s.rules?.double||[9,10,11].includes(total(s.hands[p])));
 }
 function settle21(s){
   if(!natural(s.dealer)&&s.hands.some(h=>h.length&&!natural(h)&&total(h)<=21))
     while(total(s.dealer)<17||s.rules?.soft&&total(s.dealer)===17&&points(s.dealer)===7)s.dealer.push(s.stock.shift());
   const d=total(s.dealer);
   s.net=s.hands.map((h,p)=>{
     const v=total(h),b=s.bets[p];
     if(!b)return 0;
     if(v>21)return -b;
     if(natural(s.dealer))return natural(h)?0:-b;
     if(natural(h))return b*1.5;
     return d>21||v>d?b:v===d?0:-b;
   });
   s.chips=s.chips.map((n,p)=>n+s.net[p]);s.show=true;
   finish(s,-1,natural(s.dealer)?'Dealer blackjack':d>21?'Dealer busts':'Dealer has '+d);
 }
 function advance21(s){
   do {s.turn++}while(s.turn<2&&(!s.bets[s.turn]||natural(s.hands[s.turn])));
   if(s.turn===2||natural(s.dealer))settle21(s);
 }
 function twentyOne(s,p,{type,n}){
   if(s.phase==='bet'){
     if(type!=='bet'||!Number.isInteger(n)||n<=0||n>s.chips[p]||![10,20,50,100].includes(n)&&n!==Math.min(10,s.chips[p]))return false;
     s.bets[p]=n;
     if(!s.solo&&p===0){s.turn=1;return true}
     for(let i=0;i<2;i++) {
       take(s,0);if(!s.solo)take(s,1);s.dealer.push(s.stock.shift());
     }
     s.phase='play';s.turn=-1;advance21(s);return true;
   }
   const hand=s.hands[p];
   if(type==='double'&&canDouble(s,p))s.bets[p]*=2;
   else if(type!=='stand'&&type!=='hit')return false;
   if(type!=='stand')take(s,p);
   if(type!=='hit'||total(hand)>=21)advance21(s);
   return true;
 }
 function books(s,p){
   let h=s.hands[p];
   for(const r of new Set(h.map(rank))){
     if(h.filter(c=>rank(c)===r).length===4){s.books[p].push(r);h=h.filter(c=>rank(c)!==r)}
   }
   s.hands[p]=h.sort(byRank);
   if(!h.length&&s.stock.length){take(s,p,Math.min(s.rules?.hand||7,s.stock.length));books(s,p)}
 }
 function fish(s,p,{type,n}){
   const q=1-p;
   if(type!=='ask'||!s.hands[p].some(c=>rank(c)===n))return false;
   const got=s.hands[q].filter(c=>rank(c)===n);
   s.hands[q]=s.hands[q].filter(c=>rank(c)!==n);
   s.hands[p].push(...got);
   let again=got.length>0;
   if(!again&&s.stock.length){
     take(s,p);again=s.rules?.bonus!==false&&rank(s.hands[p].at(-1))===n;
   }
   s.msg=who(p)+' asked for '+ranks[n-1]+'s. '+(got.length?'Got '+got.length+'!':again?'Lucky catch!':'Go fish!');
   s.lastAsk={p,n};books(s,p);books(s,q);
   if(s.books[0].length+s.books[1].length===13){
     const a=s.books.map(b=>b.length);
     finish(s,a[0]>a[1]?0:1,'All 13 books collected');
   } else s.turn=again?p:q;
   return true;
 }
 // Enumerate every legal meld, then solve for the disjoint set with least deadwood.
 function ginHand(hand){
   const h=hand.slice().sort(bySuit),melds=[];
   for(let m=1;m<1<<h.length;m++){
     if(!(m&(m-1)))continue;
     const a=h.filter((c,i)=>m&(1<<i));
     if(a.length<3)continue;
     if(a.every(c=>rank(c)===rank(a[0]))||a.every((c,i)=>c===a[0]+i&&suit(c)===suit(a[0])))melds.push({m,a});
   }
   let best={dead:points(h),free:h,groups:[]};
   function find(mask,groups,start){
     const free=h.filter((c,i)=>!(mask&(1<<i))),dead=points(free);
     if(dead<best.dead)best={dead,free,groups};
     for(let j=start;j<melds.length;j++){
       const {m,a}=melds[j];if(!(mask&m))find(mask|m,groups.concat([a]),j+1);
     }
   }
   find(0,[],0);return best;
 }
 function layoff(free,groups){
   let best=points(free);
   free.forEach((c,k)=>groups.forEach((group,i)=>{
     const a=group.concat(c).sort(bySuit);
     if(a.every(n=>rank(n)===rank(a[0]))||a.every((n,j)=>n===a[0]+j&&suit(n)===suit(a[0]))){
       best=Math.min(best,layoff(free.filter((_,j)=>j!==k),groups.map((g,j)=>i===j?a:g)));
     }
   }));
   return best;
 }
 function gin(s,p,{type,n,knock}){
   if(s.phase==='draw'){
     if(type!=='take'&&type!=='stock')return false;
     const c=type==='take'?s.pile.pop():s.stock.shift();
     s.hands[p].push(c);s.hands[p].sort(bySuit);
     s.forbidden=type==='take'?c:null;s.phase='discard';s.msg=who(p)+' drew from the '+(type==='take'?'discard pile':'stock');return true;
   }
   if(type!=='discard'||!s.hands[p].includes(n)||s.forbidden===n)return false;
   const q=1-p,h=s.hands[p].filter(c=>c!==n),a=ginHand(h);
   if(knock&&a.dead>(s.rules?.knock??10))return false;
   s.hands[p]=h;s.pile.push(n);s.forbidden=null;s.msg=who(p)+' discarded the '+Cards.name(n);
   if(knock||a.dead===0){
     const b=ginHand(s.hands[q]),d=a.dead?layoff(b.free,a.groups):b.dead;
     const w=a.dead&&d<=a.dead?q:p;
     const gain=Math.abs(d-a.dead)+(!a.dead||w===q?25:0);
     s.score[w]+=gain;s.show=true;
     finish(s,w,(!a.dead?'Gin':w===p?'Knock':'Undercut')+' · '+gain+' points');
   }else if(s.stock.length<=2){s.show=true;finish(s,-1,'Two cards left. No score.')}
   else {s.turn=q;s.phase='draw'}
   return true;
 }
 function act(s,p,a){
   if(!s||s.turn!==p||s.phase==='over'||!a||typeof a!=='object'||!Number.isInteger(p))return false;
   return ({holdem:poker,blackjack:twentyOne,fish,gin})[s.g](s,p,a);
 }
 function bot(s,easy=false){
   const h=s.hands[1],pick=a=>a[Math.floor(Math.random()*a.length)];
   if(s.g==='fish'){
     const req=s.lastAsk?.n;
     const ranks=h.map(rank);
     return {type:'ask',n:!easy&&ranks.includes(req)&&Math.random()<.8?req:pick(ranks)};
   }
   if(s.g==='gin'){
     if(s.phase==='draw'){
       const c=s.pile.at(-1);
       return {type:!easy&&h.some(x=>rank(x)===rank(c)||suit(x)===suit(c)&&Math.abs(x-c)<=2)&&Math.random()<.58?'take':'stock'};
     }
     const hands=h.filter(c=>c!==s.forbidden).map(n=>({n,dead:ginHand(h.filter(c=>c!==n)).dead}));
     const b=easy&&Math.random()<.45?pick(hands):hands.sort((a,b)=>a.dead-b.dead||pips(b.n)-pips(a.n))[0];
     return {type:'discard',n:b.n,knock:b.dead<=(s.rules?.knock??10)};
   }
   const {call,min,max}=options(s,1),a=best(h.concat(s.board));
   const v=h.map(c=>rank(c)===1?14:rank(c));
   const power=a.length?Math.min(.97,.24+a[0]*.21+Math.max(...v)*.009):v[0]===v[1]?.84:sum(v)/37;
   if(easy)return {type:call>0&&call>sum(s.paid)*.3&&power<.4?'fold':'call'};
   if(call&&call>10&&call/(sum(s.paid)+call)>power*Math.random()+.095)return {type:'fold'};
   if(max>call&&Math.random()<power*.39&&min<100)return {type:'raise',n:Math.max(min,Math.min(max,call+10*Math.ceil(sum(s.paid)/24)))};
   return {type:'call'};
 }
 // A remote seat only receives its own cards and public table information.
 function view(s,p){
   const {stock,hands,dealer,pile,...table}=s;
   return {...table,stock:stock.length,hands:hands.map((h,i)=>i===p||s.show||s.g==='blackjack'?h.slice():h.map(()=>-1)),
     dealer:dealer?.map((c,i)=>!i||s.show?c:-1),pile:pile?.slice(-1)};
 }
 function matchOver(s){return s.g==='gin'?Math.max(...s.score)>=(s.rules?.target||100):s.g==='fish'||!s.chips||Math.min(...s.chips)<10}
 return {games,names,rules,variants,canDouble,deal,act,view,bot,options,total,natural,best,pokerLabel,ginHand,matchOver,sum};
})();
if(typeof module!=='undefined')module.exports={Cards,Games};
