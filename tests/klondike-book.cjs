// Import published wins only. Replay through the game to certify the pass limits.
global.Cards=require('../src/games.js').Cards;
const K=require('../src/solo.js'),fs=require('node:fs'),assert=require('node:assert/strict');
const file='src/klondike-book.js';
const source='https://klondikesolitaire.com/data/winnability/';
const notice='// Adapted from '+source+' (klondikesolitaire.com, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Filtered to verified wins and annotated with stock passes.';
const hashes={1:'b57586bb75999f78a289e205cab00dc180aa9319aee45a76cb7efd2f56feb776',3:'e20c3550619be42ebf1c8ee6cdf5a4b8adaa59e498f007b97ca5ed5409d65702'};
// The study allows unlimited passes. For the strictest option we need a
// certificate that the top of the waste will never need to be recycled.
function singlePass(num){
 const seen=new Set(),path={};
 function check(s){
   if(K.won(s))return true;
   if(seen.size>=1100)return false;
   const key=[s.piles.map(h=>h.join('.')).sort().join('/'),s.waste.join('.'),s.stock.length,s.home.map(h=>h.length).join('.')].join('|');
   if(seen.has(key))return false;
   seen.add(key);
   const moves=K.hints(s);
   for(const [i,m] of moves.entries()){
     const t={...s,piles:s.piles.map(h=>h.slice()),hidden:s.hidden.slice(),stock:s.stock.slice(),waste:s.waste.slice(),home:s.home.map(h=>h.slice())};
     if(K.move(t,m.x,m.i,m.y)&&check(t)){
       if(i)path[s.moves]=i;
       return true;
     }
   }
   return false;
 }
 return check(K.start({draw:3,limit:1},K.studyDeal(3,num)))?path:null;
}
function verify(draw,num,route=false){
 const order=K.studyDeal(draw,num);
 assert.equal(new Set(order).size,52);
 const s=K.start({draw},order);if(route)s.number=num;
 for(let i=0;i<190;i++){
   const m=K.hint(s);
   if(!m||!K.move(s,m.x,m.i,m.y))break;
   if(K.won(s))return s.pass;
 }
 return 0;
}
if(process.argv.includes('--import')){
 const book={1:[],3:[],routes:{}};
 for(const draw of [1,3]){
  const data=fs.readFileSync('build/klondike-turn'+draw+'.jsonl');
  assert.equal(require('node:crypto').createHash('sha256').update(data).digest('hex'),hashes[draw]);
  const rows=data.toString().trim().split('\n').map(line=>JSON.parse(line));
  assert.equal(rows.length,4000);
  for(const row of rows){
   const n=Number(row.seed.split('-').at(-1));
   assert.equal(row.seed,'study-'+draw+'-'+n);
   const passes=verify(draw,n);
   if(passes&&row.verdict==='lose')throw Error('Study mismatch '+row.seed);
   if(row.verdict!=='win')continue;
   if(draw===3&&passes!==1&&Object.keys(book.routes).length<100){
     const route=singlePass(n);
     if(route){book.routes[n]=route;book[draw].push([n,1]);continue}
   }
   if(passes)book[draw].push([n,passes]);
  }
  book[draw].sort((a,b)=>a[0]-b[0]);
 }
 fs.writeFileSync(file,notice+'\nconst KlondikeBook='+JSON.stringify(book)+';\n');
}
const book=JSON.parse(fs.readFileSync(file,'utf8').split('KlondikeBook=')[1].split(';')[0]);
global.KlondikeBook=book;
for(const draw of [1,3]){
 for(const limit of [1,3,Infinity])console.log('Draw',draw,'passes',limit,book[draw].filter(([,p])=>p<=limit).length);
 assert.ok(book[draw].some(([,passes])=>passes===1));
 for(const [num,passes] of book[draw])assert.equal(verify(draw,num,true),passes);
}
