/* The tableau holds card IDs, top to bottom. Each column's hidden prefix
   is stored separately so undo can restore flips and completed runs exactly. */
const Spider = (() => {
  'use strict';
  const suits = ['spades', 'hearts', 'clubs', 'diamonds'];
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const rank = card => card % 13 + 1;
  const suit = (card, count) => Math.floor(card / 13) % count;
  const name = (card, count) => ranks[rank(card)-1] + ' of ' + suits[suit(card, count)];
  function shuffled(seed) {
    const deck = Array.from({length:104}, (_,i) => i);
    function random() {
      let t = seed = (seed + 0x6D2B79F5) | 0;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    for (let i=103; i>0; i--) {
      const j = Math.floor(random()*(i+1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function start(count, seed, order) {
    const deck = shuffled(seed);
    const cols = Array.from({length:10}, () => []);
    for (let i=0; i<54; i++) cols[i%10].push(deck.pop());
    if(order) {
      // Each column travels with its five future stock cards. The first
      // four columns always keep their extra face-down card.
      const moved=cols.slice(), stock=deck.slice();
      for(let j=0;j<10;j++) {
        const dest=Number(order[j]);
        cols[dest]=moved[j];
        for(let k=49;k>=9;k-=10)deck[k-dest]=stock[k-j];
      }
    }
    return {count, seed, ...(order?{order}:{}), cols, stock:deck, hidden:cols.map(c => c.length-1), runs:[], moves:0};
  }
  const score = s => 500 + s.runs.length*100 - s.moves;
  const canDeal = s => !!s.stock.length && s.cols.every(c => c.length);
  const joins = (s, a, b) => rank(a) === rank(b)+1 && suit(a,s.count) === suit(b,s.count);
  function topRun(s, col) {
    const cards = s.cols[col];
    let i = cards.length-1;
    while (i > s.hidden[col] && joins(s, cards[i-1], cards[i])) --i;
    return i;
  }
  function movable(s, col, i) {
    return i >= s.hidden[col] && i < s.cols[col].length && i >= topRun(s,col);
  }
  function legal(s, from, i, to) {
    if (from===to || !s.cols[from] || !s.cols[to] || !movable(s,from,i)) return false;
    const dst = s.cols[to];
    return !dst.length || rank(dst.at(-1)) === rank(s.cols[from][i])+1;
  }
  function targets(s, from, i) {
    const result = [];
    if (!movable(s,from,i)) return result;
    const src = s.cols[from];
    for (let to=0; to<10; ++to) {
      if (!legal(s,from,i,to)) continue;
      const dst = s.cols[to];
      const same = dst.length && joins(s, dst.at(-1), src[i]);
      const breaks = i > s.hidden[from] && joins(s, src[i-1], src[i]);
      const revealed = i>0 && i===s.hidden[from];
      const gain = same ? dst.length - topRun(s,to) : 0;
      const finishes = gain + src.length-i === 13;
      // Preserve sequences and empty spaces when suggesting a move.
      const value = (finishes ? 1000 : 0) + (same ? 100 : 0) + gain*2 +
        (revealed ? 70 : 0) + (!i && dst.length ? 40 : 0) + src.length-i -
        (breaks ? 80 : 0) - (dst.length ? 0 : 30) - (!i && !dst.length ? 500 : 0);
      result.push({from, i, to, value});
    }
    return result.sort((a,b) => b.value-a.value);
  }
  function candidates(s) {
    const moves = [];
    for (let from=0; from<10; from++) {
      const src = s.cols[from];
      if (!src.length) continue;
      for (let i=topRun(s,from); i<src.length; i++) {
        let empty = false;
        for (const move of targets(s,from,i)) {
          if (!s.cols[move.to].length) {
            if (empty || !i) continue;
            empty = true;
          }
          moves.push(move);
        }
      }
    }
    if (canDeal(s)) moves.push({deal:true,value:-15});
    return moves.sort((a,b) => b.value-a.value);
  }
  // Identical copies of a rank and suit are interchangeable. The hidden
  // cards and remaining stock only change when their counts change.
  function position(s) {
    const ids=[s.stock.length];
    for(let j=0;j<10;j++) {
      ids.push(64+s.hidden[j]);
      for(let i=s.hidden[j];i<s.cols[j].length;i++) ids.push(s.cols[j][i]%(13*s.count));
    }
    return String.fromCharCode(...ids);
  }
  function hints(s,history=[],route) {
    const here=position(s), known=route?.get(here);
    const seen=new Set([here]);
    for(let i=history.length-1;i>=0 && history[i].stock.length===s.stock.length;i--)
      seen.add(position(history[i]));
    const list=candidates(s);
    if(known && !known.deal && !list.some(m=>m.from===known.from && m.i===known.i && m.to===known.to))
      list.push({...known,value:0}); // A verified path can use a different empty column.
    const result=[];
    for(const m of list) {
      const next=play(s,m), key=position(next);
      if(seen.has(key)) continue;
      if(known && (known.deal ? m.deal : m.from===known.from && m.i===known.i && m.to===known.to)) {
        m.value=10000;
      } else if(next.runs.length===8) m.value=9000;
      else if(route?.has(key)) m.value+=3000;
      else if(!m.deal) {
        // A sideways move is worth making if it opens up a useful second
        // move. Do not let its immediate reversal inflate the score.
        let follow=0;
        for(const second of candidates(next)) {
          if(second.deal || second.value<=0) break;
          const after=play(next,second), id=position(after);
          if(seen.has(id)) continue;
          follow=Math.max(follow,route?.has(id)?1200:Math.min(260,second.value));
          if(follow===1200 || !route) break;
        }
        m.value+=follow*.4;
        if(m.i>s.hidden[m.from] && m.i>topRun(s,m.from)) m.value-=48;
      }
      result.push(m);
    }
    return result.sort((a,b)=>b.value-a.value);
  }
  function settle(s) {
    for (let j=0; j<10; j++) {
      const c = s.cols[j];
      while (c.length) {
        s.hidden[j] = Math.min(c.length-1, s.hidden[j]);
        if (rank(c.at(-1)) !== 1 || c.length-topRun(s,j) !== 13) break;
        s.runs.push(c.splice(-13));
      }
    }
  }
  function play(before, action) {
    const {from,i,to,deal} = action;
    if (deal ? !canDeal(before) : !legal(before,from,i,to)) return null;
    const s = {...before, cols:before.cols.map(c => c.slice()), hidden:before.hidden.slice(),
      runs:before.runs.slice(), stock:before.stock.slice(), moves:before.moves+1};
    if (deal) {
      for (const c of s.cols) c.push(s.stock.pop());
    } else {
      s.cols[to].push(...s.cols[from].splice(i));
    }
    settle(s);
    return s;
  }
  function valid(s) {
    if(s?.order!==undefined && (typeof s.order!=='string' ||
       s.order.slice(0,4).split('').sort().join('')!=='0123' ||
       s.order.slice(4).split('').sort().join('')!=='456789')) return false;
    if (!s || ![1,2,4].includes(s.count) || !Number.isInteger(s.seed) ||
        !Number.isInteger(s.moves) || s.moves<0 || !Array.isArray(s.cols) || s.cols.length!==10 ||
        !Array.isArray(s.hidden) || s.hidden.length!==10 || !Array.isArray(s.runs) ||
        !Array.isArray(s.stock) || s.stock.length>50 || s.stock.length%10) return false;
    if (!s.cols.every((c,i) => Array.isArray(c) && Number.isInteger(s.hidden[i]) &&
       s.hidden[i]>=0 && s.hidden[i]<=Math.max(0,c.length-1))) return false;
    if (!s.runs.every(r => Array.isArray(r) && r.length===13 &&
        r.every((v,i) => !i || joins(s,r[i-1],v)))) return false;
    const ids = [...s.cols.flat(), ...s.runs.flat(), ...s.stock];
    return ids.length===104 && new Set(ids).size===104 &&
      ids.every(n => Number.isInteger(n) && n>=0 && n<104);
  }
  return {start,score,canDeal,movable,topRun,legal,targets,candidates,position,hints,play,valid,rank,suit,name,suits,ranks};
})();
if (typeof module !== 'undefined') module.exports = Spider;
