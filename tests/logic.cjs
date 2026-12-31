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

// Every setting should affect the deal or the legal plays, not only the label.
const cash=G.deal('holdem',null,true,{stack:2000,blind:50});
a.deepEqual(cash.paid,[25,50]);a.equal(cash.raise,50);a.equal(cash.chips[0],1975);
a.deepEqual(G.deal('holdem',cash,true,{stack:500}).rules,cash.rules);
const soft=hit=>{
 const game=G.deal('blackjack',null,true,{soft:hit,double:true});
 Object.assign(game,{phase:'play',hands:[[9,7],[]],dealer:[0,5],bets:[10,0],stock:[3]});
 a.equal(G.act(game,0,{type:'double'}),false);
 a.ok(G.act(game,0,{type:'stand'}));return game.net[0];
};
a.equal(soft(false),10);a.equal(soft(true),-10);
const five=G.deal('fish',null,true,{hand:5,bonus:false});
Object.assign(five,{hands:[[0,1],[5,6]],stock:[13,20]});
a.ok(G.act(five,0,{type:'ask',n:1}));a.equal(five.turn,1);
const gin=G.deal('gin',null,true,{target:50,knock:0});
gin.score[0]=50;a.ok(G.matchOver(gin));
Object.assign(gin,{phase:'discard',hands:[[0,1,2,3,4,5,6,7,8,13,25],[]]});
a.equal(G.act(gin,0,{type:'discard',n:25,knock:true}),false);
a.deepEqual(G.rules('fish',{hand:51,bonus:'yes',hidden:[1]}),{hand:7,bonus:true});
const old=K.start();delete old.rules;delete old.score;delete old.pass;delete old.initial;
a.ok(K.move(old,12));a.equal(old.stock.length,23);
console.log('Custom blinds, soft 17, double, fish turns, gin limits and legacy saves passed');
