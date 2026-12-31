// Both solitaire games use the same pointer lift, snapshots and landing.
function cardMotion(width, motion, backClass='back',turnClass='turn'){
  function animate(el,frames,duration,delay=0,easing='cubic-bezier(.2,.72,.24,1)'){
    if(motion() && el?.animate)return el.animate(frames,{duration,delay,easing,fill:'backwards'});
  }
  // Keep finger tracking separate from the lift so following the pointer never
  // waits for an animation. The whole run pivots around its top card.
  function liftRun(elements) {
    if(!motion() || !elements.length || elements[0].classList.contains('raised')) return;
    const pivot=elements[0].offsetTop + Math.min(width()*.56,elements[0].offsetHeight/2);
    const origins=elements.map(el=>pivot-el.offsetTop);
    const angle=elements.length>1?-1.85:-2.6;
    const lift='translateY(-'+Math.min(6,width()*.06)+'px) rotate('+angle+'deg) scale(1.035)';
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
  function bounds(cards) {
    const map = new Map();
    for (const [id,el] of cards) {
      const r=el.getBoundingClientRect();
      const held=el.classList.contains('lift');
      const pose={left:r.left,top:r.top,x:r.x,y:r.y,width:r.width,height:r.height,
        col:Number(el.dataset.x ?? el.parentNode.dataset.col),held,angle:0,scale:1};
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
    turn.className=turnClass;
    if(!reverseSide) {
      reverseSide=document.createElement('div');
      reverseSide.className=backClass;
    }
    reverseSide.setAttribute('aria-hidden','true');
    turn.append(front,reverseSide);
    el.append(turn);
    el.classList.add('turning');
    const sign=el.dataset.face==='back'?1:-1;
    const perspective=Math.max(380,width()*5);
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
      const arc=pose(dx*.67,dy*.67-Math.min(9,width()*.1),tilt,1.03);
      const ms=180+Math.min(65,Math.abs(dx)/width()*10);
      animate(el,[start,{...arc,offset:.33},finish],ms,0,'cubic-bezier(.24,.51,.26,1)');
    } else {
      animate(el,[start,finish],rect.held?185:150,0,'cubic-bezier(.2,.69,.23,1)');
    }
  }
  return {liftRun,resetPose,putBack,bounds,turnCard,slide};
}
