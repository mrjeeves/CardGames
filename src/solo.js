const Solo=(()=>{
 const {rank,suit,deck}=Cards;
 function start(){
   const stock=deck(),piles=Array.from({length:7},(_,i)=>stock.splice(0,i+1));
   return {stock,piles,waste:[],hidden:piles.map((_,i)=>i),home:[[],[],[],[]],moves:0};
 }
 // Piles 0–6, foundations 7–10, waste 11.
 const list=(s,x)=>x<7?s.piles[x]:x===11?s.waste:s.home[x-7];
 function can(s,x,i,y){
   if(x===y||y<0||y>=11||i<0)return false;
   const a=list(s,x),b=list(s,y),c=a[i],d=b.at(-1);
   if(c===undefined||i<(x<7?s.hidden[x]:a.length-1))return false;
   if(y>=7)return x<7||x===11?i===a.length-1&&suit(c)===y-7&&rank(c)===b.length+1:false;
   return !b.length?rank(c)===13:rank(c)+1===rank(d)&&suit(c)%2!==suit(d)%2;
 }
 function move(s,x,i,y){
   if(x===12){
     if(!s.stock.length&&!s.waste.length)return false;
     if(s.stock.length)s.waste.push(s.stock.pop());
     else {s.stock=s.waste.reverse();s.waste=[]}
   }else{
     if(!can(s,x,i,y))return false;
     list(s,y).push(...list(s,x).splice(i));
     if(x<7)s.hidden[x]=Math.max(0,Math.min(s.hidden[x],s.piles[x].length-1));
   }
   s.moves++;return true;
 }
 function targets(s,x,i){return [7,8,9,10,0,1,2,3,4,5,6].filter(y=>can(s,x,i,y))}
 function hint(s){
   const moves=[];
   for(const x of [11,0,1,2,3,4,5,6]){
     const pile=list(s,x);
     for(let i=(x===11?pile.length-1:s.hidden[x]);i<pile.length;i++){
       if(i<0)continue;
       for(const y of targets(s,x,i)){
         if(i===0&&x<7&&y<7&&!s.piles[y].length)continue;
         const score=(y>=7?4:0)+(x===11?2:i===s.hidden[x]?i?6:2:0);
         moves.push({x,i,y,score});
       }
     }
   }
   return moves.sort((a,b)=>b.score-a.score)[0]||((s.stock.length||s.waste.length)?{x:12}:null);
 }
 const won=s=>s.home.every(h=>h.length===13);
 return {start,list,can,move,targets,hint,won};
})();
if(typeof module!=='undefined')module.exports=Solo;
