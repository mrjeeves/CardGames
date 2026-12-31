const Solo=(()=>{
 const {rank,suit,deck}=Cards;
 // Reproduce a numbered study deal. Suit IDs are remapped into our alternating colors.
 function studyDeal(draw,number){
   const name='study-'+draw+'-'+number;
   let state=0x6a09e667^name.length;
   for(const letter of name){
     const h=Math.imul(state^letter.charCodeAt(0),0xcc9e2d51);
     state=(h>>>19)|(h<<13);
   }
   // Mulberry32 followed by a descending Fisher-Yates shuffle.
   function random(){
     state=(state+0x6d2b79f5)|0;
     let v=Math.imul(state^(state>>>15),state|1);
     v^=v+Math.imul(v^(v>>>7),v|61);
     return ((v>>>14)^v)>>>0;
   }
   const cards=Array.from({length:52},(_,i)=>13*[0,2,1,3][suit(i)]+i%13);
   for(let size=52;size>1;size--){
     const index=Math.floor(random()*size/4294967296);
     [cards[size-1],cards[index]]=[cards[index],cards[size-1]];
   }
   const cols=Array.from({length:7},()=>[]);
   for(let row=0;row<7;row++)for(let col=row;col<7;col++)cols[col].push(cards.pop());
   return cols.flat().concat(cards.reverse());
 }
 function start(rules={},order,recent=[]){
   const draw=rules.draw===3?3:1,limit=[1,3].includes(rules.limit)?rules.limit:0;
   const winnable=!!rules.winnable;
   let number=null;
   if(!order&&winnable){
     const options=KlondikeBook[draw].filter(([id,passes])=>(!limit||passes<=limit)&&!recent.includes(id));
     [number]=options[Math.floor(Math.random()*options.length)];
     order=studyDeal(draw,number);
   }
   const initial=order||deck(),stock=initial.slice(),piles=Array.from({length:7},(_,i)=>stock.splice(0,i+1));
   return {stock,piles,waste:[],hidden:piles.map((_,i)=>i),home:[[],[],[],[]],moves:0,
     rules:{draw,limit,winnable},initial,number,pass:1,score:0};
 }
 function canDraw(s){
   return !!(s.stock.length||s.waste.length&&(!s.rules?.limit||s.pass<s.rules.limit));
 }
 // Piles 0–6, foundations 7–10, waste 11.
 const list=(s,x)=>x<7?s.piles[x]:x===11?s.waste:s.home[x-7];
 function can(s,x,i,y){
   if(!Number.isInteger(x)||x<0||x>11||!Number.isInteger(i)||!Number.isInteger(y)||x===y||y<0||y>=11||i<0)return false;
   const a=list(s,x),b=list(s,y),c=a[i],d=b.at(-1);
   if(c===undefined||i<(x<7?s.hidden[x]:a.length-1))return false;
   if(y>=7)return x<7||x===11?i===a.length-1&&suit(c)===y-7&&rank(c)===b.length+1:false;
   return !b.length?rank(c)===13:rank(c)+1===rank(d)&&suit(c)%2!==suit(d)%2;
 }
 function move(s,x,i,y){
   if(x===12){
     if(!canDraw(s))return false;
     if(s.stock.length){
       const n=Math.min(s.rules?.draw||1,s.stock.length);
       for(let j=0;j<n;j++)s.waste.push(s.stock.pop());
     }else{
       s.stock=s.waste.reverse();s.waste=[];s.pass=(s.pass||1)+1;
       const fee=s.rules?.draw===3?(s.pass>3?20:0):100;
       s.score=Math.max(0,(s.score||0)-fee);
     }
   }else{
     if(!can(s,x,i,y))return false;
     const reveal=x<7&&i>0&&s.hidden[x]===i;
     const points=y>=7?10:x===11?5:x>=7?-15:0;
     s.score=Math.max(0,(s.score||0)+points+(reveal?5:0));
     list(s,y).push(...list(s,x).splice(i));
     if(x<7)s.hidden[x]=Math.max(0,Math.min(s.hidden[x],s.piles[x].length-1));
   }
   s.moves++;return true;
 }
 function targets(s,x,i){return [7,8,9,10,0,1,2,3,4,5,6].filter(y=>can(s,x,i,y))}
 function hints(s){
   const moves=[];
   for(const x of [11,0,1,2,3,4,5,6]){
     const pile=list(s,x);
     for(let i=(x===11?pile.length-1:s.hidden[x]);i<pile.length;i++){
       if(i<0)continue;
       for(const y of targets(s,x,i)){
         if(i===0&&x<7&&y<7&&!s.piles[y].length)continue;
         // Moving a partial run back and forth is legal but never a useful hint.
         if(x<7&&y<7&&i>s.hidden[x]){
           const below=pile[i-1];
           if(rank(below)!==s.home[suit(below)].length+1)continue;
         }
         const score=(y>=7?4:0)+(x===11?2:i===s.hidden[x]?i?6:2:0);
         moves.push({x,i,y,score});
       }
     }
   }
   moves.sort((a,b)=>b.score-a.score);
   if(canDraw(s))moves.push({x:12});
   return moves;
 }
 function hint(s){
   const choices=hints(s);
   // Some one-pass routes need a different legal move at a branch.
   const alt=s.rules?.draw===3&&s.number&&KlondikeBook.routes?.[s.number]?.[s.moves];
   return choices[alt]||choices[0]||null;
 }
 const won=s=>s.home.every(h=>h.length===13);
 return {start,studyDeal,canDraw,list,can,move,targets,hints,hint,won};
})();
if(typeof module!=='undefined')module.exports=Solo;
