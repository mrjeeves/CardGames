const {Cards,Games:G}=require('../src/games.js');
global.Cards=Cards;
const K=require('../src/solo.js');
const a=require('node:assert/strict');
a.deepEqual(G.best([0,14,28,42,4]),[4,5]);
a.deepEqual(G.best([9,10,11,12,0,1,2]),[8,14]);
a.deepEqual(G.best([4,17,30,1,14,27,8]),[6,5,2]);
a.deepEqual(G.best([0,13,26,39,5,6,7]),[7,14,8]);
a.equal(G.total([0,13,8]),21);a.equal(G.total([0,9,11]),21);
a.equal(G.ginHand([0,1,2,16,29,3,4,5,6,7]).dead,0);
a.equal(G.ginHand([0,1,2,17,30,43,7,8,9,12]).dead,10);
let x=G.deal('holdem');a.equal(G.act(x,1,{type:'call'}),false);a.equal(G.act(x,0,{type:'raise',n:-5}),false);
x.board=[9,10,11,12,0];G.act(x,0,{type:'call'});G.act(x,1,{type:'call'});a.equal(x.winner,-1);a.deepEqual(x.chips,[500,500]);
for(const g of ['holdem','blackjack','gin','fish']){
 let prev=null;
 for(let t=0;t<30;t++){
   const s=G.deal(g,prev);let count=0;
   while(s.phase!=='over'&&count++<450){
     const p=s.turn,h=s.hands[p],v=G.view(s,p);
     a.ok(JSON.stringify(v).length<3700);a.equal(typeof v.stock,'number');
     if(g==='blackjack'){
       a.deepEqual(v.hands,s.hands);
       if(v.dealer.length)a.equal(v.dealer[1],-1);
     } else a.ok(v.hands[1-p].every(c=>c===-1));
     let m;
     if(g==='holdem'){
       const b=G.options(s,p);m=b.max>b.call&&Math.random()<.35?{type:'raise',n:Math.random()<.3?b.max:b.min}:{type:'call'};
     }else if(g==='blackjack')m=s.phase==='bet'?{type:'bet',n:10}:{type:G.total(h)<17?'hit':'stand'};
     else if(g==='fish')m={type:'ask',n:Cards.rank(h[Math.floor(Math.random()*h.length)])};
     else if(p===1)m=G.bot(s);
     else m=s.phase==='draw'?{type:'stock'}:{type:'discard',n:h.find(c=>c!==s.forbidden)};
     a.ok(G.act(s,p,m),JSON.stringify([s,m]));
     const deck=[...s.stock,...s.hands.flat(),...s.board||[],...s.pile||[],...s.dealer||[]];
     a.equal(deck.length,new Set(deck).size);a.equal(deck.length+(s.books?.flat().length||0)*4,52);
   }
   a.equal(s.phase,'over');if(g==='holdem')a.equal(G.sum(s.chips),1000);
   prev=G.matchOver(s)?null:s;
 }
 console.log(g,'30 complete hands');
}
for(let i=0;i<100;i++){
 const s=K.start();for(let j=0;j<90;j++){
  let m=K.hint(s);if(!m)break;
  a.ok(K.move(s,m.x,m.i,m.y));a.equal(new Set([s.piles,s.home,s.waste,s.stock].flat(2)).size,52);
 }
}
console.log('Klondike 100 games checked')
