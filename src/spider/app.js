// One isolated board and appearance picker. Visual preferences apply to every
// table on this device. Game state and appearance never enter room messages.
function createSpiderTable({back,afterStyle,muted,setMuted}) {
  const host=document.createElement('div');
  host.id='spider-table';
  const scope=host.attachShadow({mode:'open'});
  scope.append(document.getElementById('materials').cloneNode(true),document.getElementById('spider-layout').content.cloneNode(true));
  document.body.append(host);
  const G=Spider, $=sel=>scope.querySelector(sel), $$=sel=>[...scope.querySelectorAll(sel)];
  const root=$('.stage'), board=$('#board'), dialog=$('dialog'), panel=$('#panel');
  let active=false;
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const storage='gr1.spider', prefKey='gr1.cards';
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch {return null;} };
  let warned = false;
  function write(key, data) {
    try {localStorage.setItem(key, JSON.stringify(data));}
    catch {if (!warned) {warned = true; toast('Storage unavailable. Progress will last until you close the page.');}}
  }
  const tableQuilts={
    web:'Blue Web', rose:'Rose Diamonds', sage:'Sage Leaves', lavender:'Lavender Fans',
    indigo:'Midnight Star', honey:'Honeycomb', teal:'Ocean Waves', dahlia:'Red Dahlia'
  };
  const savedPrefs=read(prefKey);
  const prefs = {auto:true, print:null, sound:true, motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    colors:false, theme:'classic', quilt:'web', quiltFaces:false, back:'royal', ...savedPrefs};
  if(!Object.hasOwn(tableQuilts,prefs.quilt)) prefs.quilt='web';
  if(!Object.hasOwn(Backs.names,prefs.back)) prefs.back='royal';
  if(!['classic','green','blue','quilt'].includes(prefs.theme)) prefs.theme='classic';
  const saved = read(storage);
  const resume = G.valid(saved?.state);
  let recent = Array.isArray(prefs.recent)?prefs.recent.filter(Number.isInteger).slice(-24):[];
  let state = resume ? saved.state : Deals.choose(Deals.options(prefs),recent);
  let route,advice;
  let undo = resume && Array.isArray(saved.undo) ? saved.undo.filter(G.valid) : [];
  let redo = resume && Array.isArray(saved.redo) ? saved.redo.filter(G.valid) : [];
  let elapsed = resume && Number.isFinite(saved.elapsed) ? saved.elapsed : 0;
  let since = 0, timerID, noticeID, hintID, hintIndex=0, resultID, pick=null, drag=null, focusCol=0, focusPos=-1;
  let cardWidth=0, cardHeight=0, print=false, step=0;
  const completed = () => state.runs.length===8;
  const columns = Array.from({length:10},(_,i) => {
    const col = document.createElement('div');
    col.className='col';
    col.dataset.col=i;
    col.setAttribute('role','group');
    col.setAttribute('aria-label','Column '+(i+1));
    col.innerHTML='<div class="empty-slot" aria-label="Empty column '+(i+1)+'" role="button"></div>';
    board.append(col);
    return col;
  });
  const cards = new Map();
  const clock = () => elapsed + (since ? Date.now()-since : 0);
  function showTime() {
    const t = Math.max(0,Math.floor(clock()/1000));
    $('#time').textContent = String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  }
  function pause() {
    elapsed = clock();
    since=0;
    clearInterval(timerID);
    showTime();
  }
  function tick() {
    if (!active || since || (!state.moves && !elapsed) || document.hidden || dialog.open || completed()) return;
    since = Date.now();
    timerID = setInterval(showTime,500);
    showTime();
  }
  // Leave room for the other five games in the shared AMS checkpoint.
  // Keep the full history in memory while this table is open.
  function save() {
    if(!active) return;
    write(storage,{state,undo:undo.slice(-160),redo:redo.slice(-160),elapsed:clock()});
  }
  document.addEventListener('visibilitychange',() => {
    if(!active) return;
    if(document.hidden) {cancelDrag(); pause(); save();} else tick();
  });
  window.addEventListener('pagehide',()=>{if(active){pause();save();}});
  window.addEventListener('pageshow',tick);

  let audio;
  function sound(kind, delay=0) {
    if (muted()) return;
    try {
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if (audio.state==='suspended') audio.resume().catch(()=>{});
      const notes = {move:[275],deal:[210,240,270,300],hint:[520,655],run:[523,659,784,1046],win:[523,659,784,988,1046,1318]};
      (notes[kind] || [230]).forEach((hz,index) => {
        const osc = audio.createOscillator(), vol = audio.createGain();
        const short = kind==='move' || kind==='deal';
        const at=audio.currentTime+delay+index*(short?.025:.072);
        osc.type=short?'triangle':'sine';
        osc.frequency.setValueAtTime(hz,at);
        if (short) osc.frequency.exponentialRampToValueAtTime(hz*.48,at+.05);
        vol.gain.setValueAtTime(.0001,at);
        vol.gain.exponentialRampToValueAtTime(short?.055:.038,at+.006);
        vol.gain.exponentialRampToValueAtTime(.0001,at+(short?.065:.36));
        osc.connect(vol);vol.connect(audio.destination);osc.start(at);osc.stop(at+(short?.07:.37));
      });
    } catch { /* Sound is optional on restricted browsers. */ }
  }
  function animate(el, frames, duration, delay=0, ease='cubic-bezier(.2,.72,.24,1)') {
    if(!prefs.motion || !el?.animate) return;
    return el.animate(frames,{duration,delay,easing:ease,fill:'backwards'});
  }
  function toast(msg,ms=2050) {
    clearTimeout(noticeID);
    $('#notice').textContent=msg;
    $('#notice').classList.add('show');
    noticeID=setTimeout(()=>$('#notice').classList.remove('show'),ms);
  }
  function clearHint() {
    clearTimeout(hintID);
    $('#guide').replaceChildren();
    $('#notice').classList.remove('show');
    $$('.source,.destination,.suggested,.glow').forEach(e=>e.classList.remove('source','destination','suggested','glow'));
  }
  function sparkle(x,y) {
    if(!active || !prefs.motion) return;
    const n=12;
    for(let i=0;i<n;i++) {
      const e=document.createElement('i');
      e.className='spark';
      const r=2*Math.PI*i/n, d=25+Math.random()*43;
      Object.assign(e.style,{top:y+'px',left:x+'px',background:['#fad788','#fff7db','#88e5b4'][i%3]});
      root.append(e);
      const end='translate('+d*Math.cos(r)+'px,'+d*Math.sin(r)+'px)';
      animate(e,[{opacity:0,transform:'scale(0)'},{opacity:1,offset:.15},{opacity:0,transform:end+' rotate(160deg) scale(.7)'}],
        420, Math.random()*95).onfinish=()=>e.remove();
    }
  }

  function applyPrefs() {
    const outer=document.documentElement;
    outer.dataset.theme=prefs.theme;
    outer.classList.toggle('quilted-faces',prefs.quiltFaces);
    outer.style.setProperty('--card-back',Backs.url(prefs.back));
    if(prefs.theme==='quilt') outer.dataset.quilt=prefs.quilt;
    else delete outer.dataset.quilt;
    root.dataset.theme=prefs.theme;
    if(prefs.theme==='quilt') root.dataset.quilt=prefs.quilt;
    else delete root.dataset.quilt;
    root.classList.toggle('quilted-faces',prefs.quiltFaces);
    root.classList.toggle('reduced',!prefs.motion);
    root.classList.toggle('four-color',prefs.colors);
  }
  function position() {
    if(!active) return;
    const area=board.getBoundingClientRect(), maxH=area.height;
    const gap=parseFloat(getComputedStyle(board).columnGap);
    cardWidth=(area.width-9*gap)/10;
    const narrow=cardWidth<51;
    const portraitPrint=matchMedia('(max-width:595px) and (orientation:portrait)').matches;
    cardHeight=cardWidth*(narrow ? 1.72 : 1.39);
    print = narrow || (prefs.print ?? (cardWidth<74 || innerHeight<=590));
    root.classList.toggle('print',print);
    root.classList.toggle('narrow-cards',narrow);
    if(dialog.open) $('#panel [data-setting=print]')?.setAttribute('aria-checked',print);
    root.style.setProperty('--w',cardWidth+'px');
    root.style.setProperty('--h',cardHeight+'px');
    step=cardWidth+gap;
    columns.forEach((col,j)=>{
      const hidden=state.hidden[j], open=Math.max(0,state.cols[j].length-hidden-1);
      // Spend the spare space below the bottom card before shrinking the
      // readable edge of a long run. Never change a face just for being covered.
      const minEdge=Math.min(28,cardWidth*.39);
      const endHeight=print ? Math.min(cardHeight,Math.max(38,cardWidth*.56,maxH-hidden*2.5-open*minEdge)) : cardHeight;
      const room=Math.max(0,maxH-endHeight);
      let up=cardWidth*(print ? (portraitPrint ? .68 : .45) : .31);
      const down=Math.min(cardWidth*(narrow?.48:.205),Math.max(2.5,(room-open*up)/(hidden||1)));
      if(open) up=Math.min(up,Math.max(1,(room-down*hidden)/open));
      col.style.left=(step*j)+'px';
      col.style.setProperty('--edge-space',up+'px');
      state.cols[j].forEach((id,i)=>{
        const top = Math.min(i,hidden)*down+Math.max(0,i-hidden)*up;
        const card = cards.get(id);
        card.style.top=top+'px';
        card.style.maxHeight=print ? Math.max(1,maxH-top)+'px' : '';
        card.classList.toggle('short',print && maxH-top<cardWidth*(portraitPrint ? 1.05 : .85));
      });
    });
  }
  function updateFooter() {
    const n=state.stock.length/10;
    const stock=$('.stock');
    stock.style.setProperty('--n',n);
    stock.classList.toggle('empty',!n);
    stock.innerHTML=n ? Array.from({length:n},(_,i)=>'<span class="stock-card" style="left:calc(var(--stock) * '+(i*.245)+')"><span class="back"></span></span>').join('') : Art.pip(0);
    $('#remaining').textContent=n+' left';
    $('#deal').setAttribute('aria-label','Deal a row. '+n+' deals left');
    $('#deal').disabled=!n;
    $('#moves').textContent=state.moves;
    $('#score').textContent=G.score(state);
    $('#undo').disabled=!undo.length;
    $('#redo').disabled=!redo.length;
    $('#count').textContent=state.runs.length+' / 8';
    $('#runs').setAttribute('aria-label',state.runs.length+' of 8 runs completed');
    $('#slots').innerHTML=Array.from({length:8},(_,i)=>{
      const done=state.runs[i], s=done?G.suit(done[0],state.count):0;
      return '<div class="run'+(done?' done':'')+(s%2?' red':'')+'">'+Art.pip(s)+'</div>';
    }).join('');
    showTime();
  }
  // Keep finger tracking separate from the lift so following the pointer never
  // waits for an animation. The whole run pivots around its top card.
  function liftRun(elements) {
    if(!prefs.motion || !elements.length || elements[0].classList.contains('raised')) return;
    const pivot=elements[0].offsetTop + Math.min(cardWidth*.56,elements[0].offsetHeight/2);
    const origins=elements.map(el=>pivot-el.offsetTop);
    const angle=elements.length>1?-1.85:-2.6;
    const lift='translateY(-'+Math.min(6,cardWidth*.06)+'px) rotate('+angle+'deg) scale(1.035)';
    elements.forEach((el,k)=>{
      el.getAnimations().forEach(a=>a.cancel());
      el.classList.add('raised');
      el.style.zIndex=300+k;
      el.style.transformOrigin='50% '+origins[k]+'px';
      el.style.transform=lift;
      animate(el,[{transform:'none'},{transform:lift}],110);
    });
  }
  function resetPose(el) {
    el.getAnimations().forEach(a=>a.cancel());
    el.classList.remove('lift','raised');
    el.style.zIndex=el.style.translate=el.style.transform=el.style.transformOrigin='';
  }
  function putBack(elements) {
    const poses=elements.map(el=>({
      transform:getComputedStyle(el).transform,
      translate:el.style.translate||'0px 0px',
      transformOrigin:el.style.transformOrigin||'50% 50%'
    }));
    elements.forEach((el,k)=>{
      resetPose(el);
      const fixed={zIndex:210+k,transformOrigin:poses[k].transformOrigin};
      animate(el,[{...fixed,...poses[k]},{...fixed,translate:'0px 0px',transform:'none'}],170);
    });
  }
  function bounds() {
    const map = new Map();
    for (const [id,el] of cards) {
      const r=el.getBoundingClientRect();
      const held=el.classList.contains('lift');
      const pose={left:r.left,top:r.top,x:r.x,y:r.y,width:r.width,height:r.height,
        col:Number(el.parentNode.dataset.col),held,angle:0,scale:1};
      if(el.classList.contains('raised') || el.getAnimations().length) {
        const transform=getComputedStyle(el).transform;
        const matrix=new DOMMatrixReadOnly(transform==='none' ? undefined : transform);
        pose.angle=Math.atan2(matrix.b,matrix.a)*180/Math.PI;
        pose.scale=Math.hypot(matrix.a,matrix.b);
        // Re-center the rotated bounding box before animating in the new column.
        pose.left+=(r.width-el.offsetWidth)/2;
        pose.top+=(r.height-el.offsetHeight)/2;
      }
      map.set(id,pose);
    }
    return map;
  }
  function turnCard(el,reverseSide,delay,duration=225) {
    const front=el.firstElementChild;
    const turn=document.createElement('div');
    turn.className='turn';
    if(!reverseSide) {
      reverseSide=document.createElement('div');
      reverseSide.className='back';
    }
    reverseSide.setAttribute('aria-hidden','true');
    turn.append(front,reverseSide);
    el.append(turn);
    el.classList.add('turning');
    const sign=el.dataset.face==='back'?1:-1;
    const perspective=Math.max(380,cardWidth*5);
    const frame=(angle,y)=>({transform:'perspective('+perspective+'px) translateY('+y+'px) rotateY('+(sign*angle)+'deg)'});
    const spin=animate(turn,[frame(180,0),frame(90,-3),frame(0,0)],duration,delay,'cubic-bezier(.37,.08,.29,1)');
    const finish=()=>{
      if(turn.parentNode!==el) return;
      turn.replaceWith(front);
      el.classList.remove('turning');
    };
    if(spin) spin.onfinish=spin.oncancel=finish;
    else finish();
  }
  function slide(el,rect,end,i,j) {
    const dx=rect.left-end.left, dy=rect.top-end.top;
    if(Math.abs(dx)<.25 && Math.abs(dy)<.25 && !rect.held && !rect.angle) return;
    const crossing=rect.col!==j;
    const z=(crossing?140:60)+i;
    const pose=(x,y,angle,scale)=>({
      transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+scale+')',zIndex:z
    });
    const start=pose(dx,dy,rect.angle,rect.scale);
    const finish=pose(0,0,0,1);
    if(crossing && !rect.held) {
      const tilt=rect.angle || -2;
      const arc=pose(dx*.67,dy*.67-Math.min(9,cardWidth*.1),tilt,1.03);
      const ms=180+Math.min(65,Math.abs(dx)/cardWidth*10);
      animate(el,[start,{...arc,offset:.33},finish],ms,0,'cubic-bezier(.24,.51,.26,1)');
    } else {
      animate(el,[start,finish],rect.held?185:150,0,'cubic-bezier(.2,.69,.23,1)');
    }
  }
  function render({before, action, old, opening=false}={}) {
    const initial = !before, changed=[], live=new Set();
    const stockBox=$('.stock').getBoundingClientRect();
    const refocus=board.contains(scope.activeElement);
    for(let j=0;j<10;j++) {
      const col=columns[j], ids=state.cols[j], start=G.topRun(state,j);
      col.className='col'+(ids.length?'':' empty');
      const slot=col.firstElementChild;
      slot.style.display=ids.length?'none':'grid';
      slot.tabIndex=!ids.length && j===focusCol ? 0 : -1;
      for(let i=0;i<ids.length;i++) {
        const id=ids[i], up=i>=state.hidden[j];
        live.add(id);
        let el=cards.get(id);
        if(!el) {
          el=document.createElement('div');
          el.dataset.card=id;
          cards.set(id,el);
        }
        resetPose(el);
        let previous=null;
        const face=up?String(state.count):'back';
        if(el.dataset.face!==face) {
          if(!opening && el.firstElementChild) {
            previous=el.querySelector('.turn')?.firstElementChild || el.firstElementChild;
          }
          el.innerHTML=up ? Art.face(id,state.count) : '<div class="back"></div>';
          el.dataset.face=face;
        }
        el.dataset.index=i;
        const last=i===ids.length-1;
        el.className='card'+(last?' last':'')+(i>=start?' playable':'')+
          (el.firstElementChild.classList.contains('turn')?' turning':'');
        el.setAttribute('role',up?'button':'img');
        el.setAttribute('aria-label',(up?G.name(id,state.count):'Face down')+', column '+(j+1));
        el.tabIndex=-1;
        if(el.parentNode!==col || col.children[i+1]!==el) col.insertBefore(el,col.children[i+1]||null);
        changed.push({el,i,j,up,previous,rect:old?.get(id)});
      }
    }
    for(const [id,el] of cards) if(!live.has(id)) {el.remove();cards.delete(id);}
    updateFooter();
    position();
    focusAt(focusCol,focusPos,refocus);
    if(!prefs.motion) return;
    if(initial && !opening) return;
    const stock=$('.stock').getBoundingClientRect();
    const origin=opening?stock:stockBox;
    for(const item of changed) item.end=item.el.getBoundingClientRect();
    for(const {el,i,j,up,previous,rect,end} of changed) {
      if(opening || !rect) {
        const dx=origin.right-end.left-cardWidth*.7,dy=origin.top-end.top;
        const delay=opening?(Math.min(i,4)*10+j+(i===5?10:0))*8:j*16;
        const duration=opening?245:212;
        const z=90+i;
        animate(el,[
          {transform:'translate('+dx+'px,'+dy+'px) scale(.56) rotate(-7deg)',zIndex:z,opacity:0},
          {opacity:1,offset:.16},
          {transform:'translate(0,0) scale(1) rotate(0deg)',zIndex:z,opacity:1}
        ], duration, delay);
        if(up) turnCard(el,null,delay+46,186);
      } else {
        slide(el,rect,end,i,j);
        if(previous) turnCard(el,previous,up?42:0,up?232:170);
      }
    }
    if(before && before.runs.length<state.runs.length) sweep(before.runs.length,old,action);
    if(before && before.moves!==state.moves) {
      for (const node of [$('#score'),$('#moves')]) animate(node,[{color:'#ffe09c',transform:'translateY(-2px)'},{color:'inherit',transform:'none'}],280);
    }
  }
  function sweep(first,old,action) {
    for(let k=first;k<state.runs.length;k++) {
      const dest=$$('#slots .run')[k].getBoundingClientRect();
      const offset=action?.deal?170:0;
      const ids=state.runs[k], base=old.get(ids[0]);
      ids.forEach((id,i)=>{
        const r=old.get(id)||base;
        if(!r) return;
        const e=document.createElement('div');
        e.className='ghost';
        e.innerHTML=Art.face(id,state.count);
        Object.assign(e.style,{position:'fixed',left:r.left+'px',top:r.top+'px',transformOrigin:'0 0'});
        root.append(e);
        const x=dest.x-r.x,y=dest.y-r.y;
        animate(e,[{transform:'none'},{transform:'translate('+x+'px,'+y+'px) scale('+(dest.width/cardWidth)+')'}],270,offset+(12-i)*16).onfinish=()=>e.remove();
      });
      if(!completed()) setTimeout(()=>sparkle(dest.x+dest.width/2,dest.y+dest.height/2),offset+380);
    }
  }
  let stopVictory;
  function celebrate() {
    // A touch release may send a synthetic click to the newly opened panel.
    ignoreReleaseClick=true;
    if(!prefs.motion) return openPanel('won');
    root.classList.add('celebrating');
    dialog.dataset.page='celebration';
    panel.innerHTML='<h2 id="dialog-title">You won!</h2>'+
      '<button id="skip" type="button"><span>Tap to skip<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5l9 7-9 7zm10 0 9 7-9 7z"/></svg></span>'+
      '<canvas id="cascade" aria-hidden="true"></canvas></button>';
    const skip=$('#skip');
    skip.onclick=showScore;
    if(!dialog.open) dialog.showModal();
    skip.focus({preventScroll:true});
    stopVictory=Victory.play($('#cascade'),state,prefs.colors,showScore);
  }
  function showScore() {
    stopVictory?.();
    stopVictory=null;
    root.classList.remove('celebrating');
    $$('.ghost,.spark').forEach(el=>el.remove());
    openPanel('won');
    $('#close').focus({preventScroll:true});
  }
  function transition(next,action={}) {
    if(!next) return;
    const before=state, old=bounds();
    clearTimeout(resultID);
    clearHint();unpick(false);hintIndex=0;advice=null;
    state=next;
    if(completed()) pause(); else tick();
    render({before,old,action});
    save();
    const gained=state.runs.length>before.runs.length;
    sound(completed()?'win':gained?'run':action.deal?'deal':'move');
    if(gained) $('#announce').textContent='Sequence complete. '+state.runs.length+' of 8.';
    if(completed()) {
      celebrate();
    } else if(!G.candidates(state).length) {
      resultID=setTimeout(()=>openPanel('stuck'),prefs.motion?450:0);
    }
  }
  function play(action) {
    const next=G.play(state,action);
    if(!next) return false;
    undo.push(state);redo=[];
    transition(next,action);
    return true;
  }
  function historyMove(reverse) {
    cancelDrag();
    const src=reverse?undo:redo, dst=reverse?redo:undo;
    if(!src.length) return;
    dst.push(state);
    transition(src.pop());
  }
  function deal() {
    cancelDrag();unpick();clearHint();
    if(!state.stock.length) return toast('No deals left');
    if(!play({deal:true})) {
      toast('Fill every empty column before dealing.');
      $$('.col.empty').forEach(c=>c.classList.add('suggested'));
      hintID=setTimeout(clearHint,2050);
    }
  }
  function start(selection) {
    pause();elapsed=0;undo=[];redo=[];hintIndex=0;focusCol=0;focusPos=-1;
    clearTimeout(resultID);
    clearHint();unpick();
    route=undefined;advice=null;
    if(selection) {
      recent=[...recent,state.seed].slice(-24);
      state=Deals.choose(selection,recent);
      Object.assign(prefs,selection,{recent});
      write(prefKey,prefs);
    } else state=G.start(state.count,state.seed,state.order);
    closePanel();
    render({opening:true});
    sound('deal');
    save();
  }

  function focusAt(col,i=-1,active=true) {
    const ids=state.cols[col];
    if(i<state.hidden[col] || i>=ids.length) i=ids.length-1;
    focusPos=i; focusCol=col;
    const el=i===-1?columns[col].firstElementChild:cards.get(ids[i]);
    board.querySelectorAll('[tabindex="0"]').forEach(e=>e.tabIndex=-1);
    el.tabIndex=0;
    if(active) el.focus({preventScroll:true});
  }
  function unpick(lower=true) {
    if(lower) putBack($$('.raised,.lift'));
    pick=null;
    $$('.picked,.target,.over').forEach(e=>e.classList.remove('picked','target','over'));
  }
  function sequence(from,i) {return state.cols[from].slice(i).map(id=>cards.get(id));}
  function highlight(from,i) {
    pick={from,i};
    for(const m of G.targets(state,from,i)) columns[m.to].classList.add('target');
    const run=sequence(from,i);
    liftRun(run);
    run.forEach(el=>el.classList.add('picked'));
  }
  function reject(col,i,reason) {
    unpick();
    const card=cards.get(state.cols[col][i]);
    if(card) animate(card,[0,3,-3,2,0].map(x=>({transform:'translateX('+x+'px)'})),155,0,'linear');
    if(reason) toast(reason,1550);
  }
  function tap(from,i,manual=false) {
    clearHint();
    if(pick) {
      const chosen=pick;
      if(chosen.from===from && chosen.i===i) return unpick();
      if(play({...chosen,to:from})) return;
      unpick();
    }
    const ids=state.cols[from];
    if(!ids.length) return;
    if(i<state.hidden[from]) return reject(from,i,'Move the face-up cards to reveal this one.');
    if(!G.movable(state,from,i)) return reject(from,i,'Only descending cards of one suit move together.');
    const choices=G.targets(state,from,i);
    if(!choices.length) return reject(from,i,'No legal move for this card.');
    if(prefs.auto && !manual) {
      const guided=advice?.from===from && advice.i===i;
      play(guided?advice:choices[0]);
    }
    else highlight(from,i);
  }
  function hint() {
    cancelDrag();unpick();clearHint();
    if(completed()) return openPanel('won');
    if(route===undefined) route=Deals.route(state);
    const list=G.hints(state,undo,route);
    if(!list.length) {
      if(undo.length && G.candidates(state).length) return toast('Try Undo to take another route.');
      return openPanel('stuck');
    }
    const action=list[hintIndex++ % list.length];
    advice=action;
    sound('hint');
    if(action.deal) {
      $('#deal').classList.add('glow');
      toast('Deal a new row.');
    } else {
      const {from,i,to}=action, c=columns[to];
      const src=cards.get(state.cols[from][i]);
      const tgt=c.lastElementChild;
      sequence(from,i).forEach(e=>e.classList.add('source'));
      c.classList.add('suggested');
      if(state.cols[to].length) tgt.classList.add('destination');
      const a=src.getBoundingClientRect(), b=tgt.getBoundingClientRect();
      const x=a.left+a.width/2, y=Math.min(a.bottom,columns[from].lastElementChild.getBoundingClientRect().bottom)-a.height*.22;
      const tx=b.left+b.width/2, ty=b.bottom-b.height*.23;
      const curve=Math.min(innerHeight-10,Math.max(y,ty)+Math.min(75,Math.abs(x-tx)*.48));
      $('#guide').innerHTML='<defs><marker id="tip" orient="auto" markerWidth="5" markerHeight="5" refX="4.2" refY="2.5"><path d="M0 0 5 2.5 0 5 1 2.5Z" fill="#ffda80"/></marker></defs>'+
        '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#ffda80"/><path d="M'+x+' '+y+' Q'+(x+tx)/2+' '+curve+' '+tx+' '+ty+'" fill="none" marker-end="url(#tip)" stroke="#ffda80" stroke-width="'+(cardWidth<65?3:4)+'" stroke-linecap="round" stroke-dasharray="5 8"/>';
      animate($('#guide'),[{opacity:0},{opacity:1}],125);
      $('#announce').textContent='Move '+G.name(state.cols[from][i],state.count)+' from column '+(from+1)+' to column '+(to+1)+'.';
    }
    hintID=setTimeout(()=>{advice=null;clearHint();},5500);
  }

  function pointerColumn(x) {return Math.floor((x-board.getBoundingClientRect().left+(step-cardWidth)/2)/step);}
  // Panels opened mid-gesture accept a fresh tap or keyboard activation.
  let ignoreReleaseClick=false;
  scope.addEventListener('pointerdown',()=>{ignoreReleaseClick=false;},true);
  scope.addEventListener('click',e=>{
    if(ignoreReleaseClick && e.detail) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ignoreReleaseClick=false;
    }
  },true);
  // A stationary hold is a precision alternative to hitting a narrow exposed edge.
  function inspect(from) {
    ignoreReleaseClick=true;
    cancelDrag();unpick();clearHint();pause();
    const ids=state.cols[from], hidden=state.hidden[from];
    const canPick=ids.some((id,i)=>G.targets(state,from,i).length);
    const tiles=ids.slice(hidden).map((id,n)=>{
      const i=n+hidden, s=G.suit(id,state.count);
      const playable=G.targets(state,from,i).length>0;
      return '<button class="suit'+s+'" data-position="'+i+'" aria-label="'+G.name(id,state.count)+'"'+(playable?'':' disabled')+'>'+G.ranks[G.rank(id)-1]+Art.pip(s)+'</button>';
    }).join('');
    panel.innerHTML='<h2 id="dialog-title">Column '+(from+1)+'</h2><p>'+
      (canPick?'Choose a card, then tap a highlighted column.':'No cards can move from here.')+
      '</p><div class="inspection">'+tiles+'</div>';
    $$('[data-position]').forEach(b=>b.onclick=()=>{
      closePanel();
      highlight(from,Number(b.dataset.position));
    });
    dialog.dataset.page='column';
    dialog.showModal();
    dialog.scrollTop=0;
    animate(dialog,[{opacity:.3,transform:'scale(.98)'},{opacity:1,transform:'none'}],135);
  }
  board.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || drag) return;
    const card=e.target.closest('.card');
    const from=pointerColumn(e.clientX);
    if(from<0 || from>=10 || (!card && state.cols[from].length && !pick)) {unpick();clearHint();return;}
    const i=card?Number(card.dataset.index):state.cols[from].length-1;
    e.preventDefault();
    clearHint();
    focusAt(from,i,false);
    board.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,from,i,elements:[],to:-1,active:false};
    if(card && !pick && G.movable(state,from,i)) {
      drag.elements=sequence(from,i);
      liftRun(drag.elements);
    }
    if(card && !pick && state.cols[from].length>state.hidden[from]+1) {
      drag.hold=setTimeout(()=>inspect(from),470);
    }
  });
  board.addEventListener('pointermove',e=>{
    if(!drag || e.pointerId!==drag.id) return;
    const d=drag;
    const dx=e.clientX-d.x, dy=e.clientY-d.y;
    if(!d.active && Math.hypot(dx,dy)>(e.pointerType==='touch'?8:5)) {
      clearTimeout(d.hold);
      if(!G.movable(state,d.from,d.i)) {cancelDrag();return;}
      if(pick) unpick();
      highlight(d.from,d.i);
      root.classList.add('dragging');
      d.active=true;
      d.elements=sequence(d.from,d.i);
      d.elements.forEach((el,k)=>{
        el.classList.add('lift');
        el.style.zIndex=300+k;
      });
    }
    if(!d.active) return;
    const to=pointerColumn(e.clientX);
    const r=board.getBoundingClientRect();
    const valid=e.clientY>r.top-10 && e.clientY<r.bottom+10 && G.legal(state,d.from,d.i,to);
    if(d.to!==to || !valid) {
      columns[d.to]?.classList.remove('over');
      d.to=valid?to:-1;
      columns[d.to]?.classList.add('over');
    }
    for(const el of d.elements) el.style.translate=dx+'px '+(dy-(e.pointerType==='touch'?13:2))+'px';
  });
  function cancelDrag() {
    if(!drag) return;
    const d=drag;
    clearTimeout(d.hold);
    drag=null;
    if(board.hasPointerCapture(d.id)) board.releasePointerCapture(d.id);
    if(!d.active) {putBack(d.elements);return;}
    root.classList.remove('dragging');
    unpick();
  }
  board.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId) return;
    clearTimeout(drag.hold);
    const {active,from,i,to}=drag;
    if(!active) {
      drag=null;
      tap(from,i);
    } else if(to>=0) {
      drag=null;
      root.classList.remove('dragging');
      play({from,i,to});
    } else cancelDrag();
  });
  board.addEventListener('pointercancel',cancelDrag);
  board.addEventListener('lostpointercapture',cancelDrag);
  board.addEventListener('contextmenu',e=>e.preventDefault());
  board.addEventListener('click',e=>{
    if(e.detail!==0) return;
    const col=e.target.closest('.col');
    if(col) tap(+col.dataset.col,+(e.target.closest('.card')?.dataset.index??-1));
  });
  document.addEventListener('keydown',e=>{
    if(!active || dialog.open || e.altKey || e.isComposing) return;
    const k=e.key.toLowerCase();
    if(k==='escape') {cancelDrag();unpick();clearHint();return;}
    if(drag) return;
    if(k==='z' || k==='y') {e.preventDefault();historyMove(k==='z'&&!e.shiftKey);return;}
    if(e.metaKey||e.ctrlKey) return;
    if(k==='d') return deal();
    if(k==='h') return hint();
    if(k==='?') return openPanel('help');
    if(k.startsWith('arrow')) {
      e.preventDefault();clearHint();
      if(k==='arrowleft'||k==='arrowright') focusAt((focusCol+(k==='arrowright'?1:9))%10);
      else focusAt(focusCol,Math.max(state.hidden[focusCol],focusPos+(k==='arrowup'?-1:1)));
    } else if((k==='enter'||k===' ') && board.contains(scope.activeElement)) {
      e.preventDefault();tap(focusCol,focusPos,k===' ');
    }
  });
  $('#hint').onclick=hint;
  $('#deal').onclick=deal;
  $('#undo').onclick=()=>historyMove(true);
  $('#redo').onclick=()=>historyMove(false);
function closePanel() {
    dialog.close();
    tick();
  }
  function appearancePreview(){
    return '<div class="preview" aria-hidden="true">'+
      '<div class="card"><span class="back"></span></div>'+
      '<div class="card">'+Art.face(8)+'</div><div class="card">'+Art.face(24)+'</div></div>';
  }
  function openPanel(which) {
    cancelDrag();unpick();clearHint();pause();clearTimeout(resultID);
    const title=text=>'<h2 id="dialog-title">'+text+'</h2>';
    const row=html=>'<div class="button-row">'+html+'</div>';
    const button=(id,text,cls='gold')=>'<button class="'+cls+'" id="'+id+'">'+text+'</button>';
    if(which==='new') {
      const choice=Deals.options(prefs);
      panel.innerHTML=title('New game')+
       '<div class="deal-options"><div class="deal-group"><span>Suits</span><div class="choices" role="group" aria-label="Suits">'+[1,2,4].map(n=>'<button data-suits="'+n+'"><span class="mini">'+
         Array.from({length:n},(_,s)=>'<i>'+Art.pip(s)+'</i>').join('')+'</span>'+n+' Suit'+(n===1?'':'s')+'</button>').join('')+'</div>'+
       '</div><div class="deal-group"><span>Deal</span><div class="levels" role="group" aria-label="Deal difficulty">'+
         Deals.levels.map(v=>'<button data-level="'+v+'">'+v[0].toUpperCase()+v.slice(1)+'</button>').join('')+'</div></div>'+
       '<button id="winnable" class="row" role="switch" aria-labelledby="win-label" aria-describedby="win-detail">'+
         '<span><span id="win-label">Winnable only</span><small id="win-detail"></small></span><span class="switch"></span></button></div>'+
       (state.moves || redo.length ? '<p class="sub replace-note">A new deal replaces your current game.</p>' : '')+
       row((state.moves || redo.length ? button('restart',icon('restart')+'Restart','outline') : '')+button('begin','New Deal'));
      const refresh=()=>{
        $$('.deal-group button').forEach(b=>{
          const on=b.dataset.suits?+b.dataset.suits===choice.suits:b.dataset.level===choice.level;
          b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);
        });
        $('#winnable').setAttribute('aria-checked',choice.winnable);
        $('#win-detail').textContent=choice.winnable ?
          (choice.level==='random'?'Any difficulty, always a solution.':'Every deal has a verified solution.') :
          (choice.level==='random'?'Any shuffle, including unsolvable deals.':'Rated by opening moves. May be unsolvable.');
      };
      $$('.deal-group button').forEach(b=>b.onclick=()=>{
        if(b.dataset.suits)choice.suits=+b.dataset.suits;
        else choice.level=b.dataset.level;
        refresh();
      });
      $('#winnable').onclick=()=>{choice.winnable=!choice.winnable;refresh();};
      refresh();
      $('#begin').onclick=()=>start(choice);
      if($('#restart')) $('#restart').onclick=()=>start();
    }
    if(which==='settings' || which==='appearance') {
      const preview=which==='appearance';
      prefs.sound=!muted();
      const fullscreen=document.fullscreenEnabled || document.webkitFullscreenEnabled;
      const toggle=(key,label,value=prefs[key])=>'<button class="row" role="switch" data-setting="'+key+'" aria-checked="'+!!value+'">'+label+'<span class="switch"></span></button>';
      panel.innerHTML=title(preview?'Cards & table':'Settings')+
        (preview?appearancePreview():'')+
        '<button id="choose-back" class="row">Card back<span class="current-back">'+Backs.names[prefs.back]+'<span class="sample"></span></span></button>'+
        '<div class="row">Table<div class="themes" role="group" aria-label="Table style">'+
        [['classic','Game colors'],['green','Evergreen'],['blue','Midnight blue'],['quilt','Quilts']].map(([name,label])=>
          '<button aria-label="'+label+'" title="'+label+'" aria-pressed="'+(prefs.theme===name)+'" data-theme="'+name+'">'+(name==='classic'?'Auto':name==='quilt'?label:'')+'</button>'
        ).join('')+'</div></div>'+
        toggle('quiltFaces','Quilted faces',prefs.quiltFaces)+
        (preview?'':toggle('auto','Auto-move on tap')+toggle('print','Large print',print)+
        toggle('colors','Four-color suits')+toggle('motion','Animations')+toggle('sound','Sound effects')+
        (fullscreen?button('expand',icon('expand')+(document.fullscreenElement||document.webkitFullscreenElement?'Exit full screen':'Full screen'),'expand'):''));
      $('#choose-back').onclick=()=>openPanel('backs');
      $$('.themes button').forEach(b=>b.onclick=()=>{
        if(b.dataset.theme==='quilt') return openPanel('quilts');
        prefs.theme=b.dataset.theme;
        $$('.themes button').forEach(o=>o.setAttribute('aria-pressed',o===b));
        applyPrefs();write(prefKey,prefs);
      });
      $$('[data-setting]').forEach(b=>b.onclick=()=>{
        const key=b.dataset.setting;
        prefs[key]=b.getAttribute('aria-checked')!=='true';
        b.setAttribute('aria-checked',prefs[key]);
        if(key==='sound') {setMuted(!prefs.sound);if(prefs.sound) sound('move');}
        write(prefKey,prefs);applyPrefs();position();
      });
      if($('#expand')) $('#expand').onclick=async()=>{
        closePanel();
        try {
          if(document.fullscreenElement||document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
          else await (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement);
        } catch {toast('Full screen is unavailable here.');}
      };
    }
    if(which==='quilts') {
      panel.innerHTML=title('Quilted tables')+'<div class="quilt-gallery">'+
        Object.entries(tableQuilts).map(([key,name])=>
          '<button data-quilt="'+key+'" aria-pressed="'+(prefs.theme==='quilt' && key===prefs.quilt)+'">'+
          '<span class="swatch"></span>'+name+'</button>'
        ).join('')+'</div>';
      $$('.quilt-gallery button').forEach(button=>button.onclick=()=>{
        prefs.theme='quilt';
        prefs.quilt=button.dataset.quilt;
        applyPrefs();write(prefKey,prefs);closePanel();sound('move');
      });
    }
    if(which==='backs') {
      panel.innerHTML='<div class="back-header">'+title('Card backs')+
        '<div class="collections" role="group" aria-label="Card back collection">'+
        Object.keys(Backs.collections).map(name=>'<button data-collection="'+name+'" aria-controls="back-gallery">'+name+'</button>').join('')+
        '</div></div><div class="gallery" id="back-gallery"></div>';
      const collections=$$('[data-collection]'),gallery=$('#back-gallery');
      function showCollection(active){
        const keys=Backs.collections[active.dataset.collection];
        for(const button of collections) button.setAttribute('aria-pressed',button===active);
        gallery.replaceChildren(...keys.map(key=>{
          const button=document.createElement('button');
          button.dataset.back=key;
          button.setAttribute('aria-pressed',key===prefs.back);
          button.style.setProperty('--card-back',Backs.url(key));
          button.innerHTML='<span class="sample"></span>'+Backs.names[key];
          button.onclick=()=>{
            prefs.back=key;
            write(prefKey,prefs);applyPrefs();closePanel();sound('move');
            for(const el of $$('.col .back').filter(el=>el.parentElement.dataset.index==='0')){
              animate(el,[{filter:'brightness(1.32)'},{filter:'brightness(1)'}],220,Number(el.closest('.col').dataset.col)*12);
            }
          };
          return button;
        }));
      }
      for(const button of collections) button.onclick=()=>{
        if(button.getAttribute('aria-pressed')==='true') return;
        showCollection(button);
        const offset=button===collections[0]?-10:10;
        animate(gallery,[{opacity:.5,transform:'translateX('+offset+'px)'},{opacity:1,transform:'none'}],145);
      };
      showCollection(collections[0]);
    }
    if(which==='help') {
      panel.innerHTML=title('How to play')+
        '<p><strong>For a gentler game</strong> choose 1 Suit, Easy and Winnable only in New Game. A winning path exists, but you can still get stuck. Restart replays the same deal.</p>'+
        '<p><strong>Build eight runs.</strong> Stack cards from King down to Ace in one suit. Complete runs clear automatically.</p>'+
        '<p><strong>Move a card</strong> onto any card one rank higher, or into an empty column. A descending group moves together when all its cards share a suit.</p>'+
        '<p><strong>'+(prefs.auto?'Tap to auto-move':'Tap a card, then its destination')+'</strong> or drag to choose where it goes. Hold a stack to see its cards enlarged. Tap Hint again for another move.</p>'+
        '<p><strong>Deal</strong> adds one card per column. Fill empty spaces first.</p>'+
        '<p class="sub">Start with 500 points. Each move or deal costs 1 point. Each completed run earns 100.</p>'+
        (matchMedia('(pointer:fine)').matches?'<p class="sub">Arrow keys to browse · Space to pick up or place · Enter to move · Z / Y to undo or redo · H for hint · D to deal</p>':'');
    }
    if(which==='won' || which==='stuck') {
      const won=which==='won';
      panel.innerHTML=title(won?'Beautifully played!':'No moves left')+
        (won?'<p>You cleared all eight runs.</p><div class="result"><span>Time<b>'+$('#time').textContent+'</b></span><span>Moves<b>'+state.moves+'</b></span><span>Score<b>'+G.score(state)+'</b></span></div>':
        '<p>Undo a move to try another route, or choose a new deal.</p>')+
        row(button('back',won?'View table':'Undo','outline')+button('again','New Game'))+
        (won && prefs.motion?button('replay-win',icon('restart')+'Replay celebration','expand'):'');
      if($('#replay-win')) $('#replay-win').onclick=celebrate;
      $('#back').onclick=()=>{closePanel();if(!won) historyMove(true);};
      $('#again').onclick=()=>openPanel('new');
    }
    dialog.dataset.page=which;
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    animate(dialog,[{opacity:.2,transform:'translateY(8px) scale(.98)'},{opacity:1,transform:'none'}],170);
  }
  for (const key of ['settings','new','help']) $('#'+key).onclick=()=>openPanel(key);
  $('#close').onclick=closePanel;
  dialog.addEventListener('cancel',e=>{
    if(dialog.dataset.page==='celebration') {e.preventDefault();showScore();}
  });
  dialog.addEventListener('close',()=>{ if(active) tick();else afterStyle(); });
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) closePanel();
  });
  applyPrefs();
  let lastSize='';
  new ResizeObserver(()=>{
    const size=board.clientWidth+','+board.clientHeight;
    if(!active || size===lastSize) return;
    lastSize=size;
    cancelDrag();clearHint();unpick();position();
  }).observe(board);
  $('#leave-spider').onclick=()=>{
    cancelDrag();clearHint();unpick();clearTimeout(resultID);pause();save();
    active=false;
    $('#game').hidden=true;
    back();
  };
  let opened=resume;
  return {
    customize(){openPanel('appearance');},
    enter(fresh){
      active=true;
      $('#game').hidden=false;
      if(fresh && opened) start(Deals.options(prefs));
      else {render({opening:!opened});tick();save();}
      opened=true;
      if(completed()) openPanel('won');
    },
    checkpoint:save
  };
}
