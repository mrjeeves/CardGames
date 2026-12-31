// Choosing a deal never runs the solver on the phone. A short instruction
// stream in the offline book proves a way through each featured shuffle.
const Deals = ((G,book)=>{
  const levels=['easy','medium','hard','random'];
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const pick=n=>random()%n;
  function order(){
    const cols=[0,1,2,3,4,5,6,7,8,9];
    for(const [low,high] of [[0,3],[4,9]]) for(let i=high;i>low;i--){
      const j=low+pick(i-low+1);
      [cols[i],cols[j]]=[cols[j],cols[i]];
    }
    return cols.join('');
  }
  function options(prefs) {
    return {suits:[1,2,4].includes(prefs.suits)?prefs.suits:1,
      level:levels.includes(prefs.level)?prefs.level:'easy',winnable:prefs.winnable!==false};
  }
  function choose({suits,level,winnable},recent=[]) {
    if(winnable){
      const seeds=(level==='random'?Object.values(book[suits]):[book[suits][level]])
        .flatMap(group=>Object.keys(group).map(Number)).filter(seed=>!recent.includes(seed));
      return G.start(suits,seeds[pick(seeds.length)],order());
    }
    if(level==='random')return G.start(suits,random());
    // Unverified shuffles are graded only by the opening. More movable
    // cards, particularly in-suit ones, give the player more ways in.
    const sample=[];
    for(let n=0;n<16;n++){
      const s=G.start(suits,random());
      const moves=G.candidates(s).filter(m=>!m.deal);
      const score=new Set(moves.map(m=>m.from)).size+
        new Set(moves.filter(m=>m.value>=170).map(m=>m.from)).size;
      sample.push({s,score});
    }
    sample.sort((a,b)=>b.score-a.score);
    return sample[{easy:0,medium:7,hard:15}[level]].s;
  }
  function route(s) {
    const {count,seed,order}=s;
    const line=count===2 && seed===250763 ? book.legacy :
      (book[count].easy[seed] || book[count].medium[seed] || book[count].hard[seed]);
    if(!line)return null;
    const path=new Map(),col=j=>order?Number(order[j]):j;
    let state=G.start(count,seed,order);
    // Two base64 digits encode the source, destination and length of a
    // movable run. 1300 marks a deal. Rebuild only on the first hint.
    for(let p=0;p<line.length;p+=2){
      const n=alphabet.indexOf(line[p])*64+alphabet.indexOf(line[p+1]);
      const from=col(Math.floor(n/130)), to=col(Math.floor(n/13)%10);
      const move=n===1300?{deal:true}:{from,to,i:state.cols[from].length-1-n%13};
      path.set(G.position(state),move);
      state=G.play(state,move);
      if(!state)return null;
    }
    return state.runs.length===8 ? path : null;
  }
  return {options,levels,choose,route};
})(typeof module==='undefined'?Spider:require('./game.js'),
   typeof module==='undefined'?Catalog:require('./catalog.js'));
if(typeof module!=='undefined')module.exports=Deals;
