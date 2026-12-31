// Paint the real deck once per distinct face. The cascade reuses these small
// canvases for the stacks, moving cards and every impression in their trails.
const Victory = (() => {
  const clamp = t=>Math.min(1,Math.max(0,t));
  const ease = t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix = (a,b,t)=>a+(b-a)*t;
  const tau = 2*Math.PI;

  function deck(count,fourColors) {
    const cache=new Map();
    const pips=Art.paths.map(d=>new Path2D(d)), jack=new Path2D(Art.jackPath);
    const ink=['#192533','#c5293e',fourColors?'#127254':'#192533',fourColors?'#2060bc':'#c5293e'];
    return id=>{
      const rank=Spider.rank(id), suit=Spider.suit(id,count), key=suit*13+rank;
      if(cache.has(key)) return cache.get(key);
      const tile=document.createElement('canvas');
      tile.width=216;tile.height=294;
      const c=tile.getContext('2d');
      c.scale(2,2);
      c.translate(54,73.5);
      c.fillStyle='#fffdf6';
      c.shadowColor='#000b';c.shadowBlur=6;c.shadowOffsetY=3;
      c.beginPath();
      if(c.roundRect) c.roundRect(-50,-69.5,100,139,7);
      else c.rect(-50,-69.5,100,139);
      c.fill();c.shadowColor='transparent';c.strokeStyle='#614a2444';c.stroke();
      c.fillStyle=ink[suit];
      function stamp(path,x,y,size,flip=false) {
        c.save();c.translate(x,y);
        const scale=(flip?-1:1)*size/100;
        c.scale(scale,scale);c.translate(-50,-50);
        c.fill(path);c.restore();
      }
      c.font='650 26px Fraunces,Georgia,serif';
      c.textBaseline='middle';
      for(let side=0;side<2;side++) {
        const label=Spider.ranks[rank-1];
        if(rank===11) stamp(jack,-34,-54,19);
        else c.fillText(label,-44,-52);
        stamp(pips[suit],-31+(rank===11?14:c.measureText(label).width),-54,19);
        c.rotate(Math.PI);
      }
      if(rank>10 || rank===1) {
        const image=new Image();
        const art=rank===1?Art.ace(suit):Art.court(rank,suit);
        const w=rank===1?64:46,h=rank===1?69:74;
        image.onload=()=>c.drawImage(image,-w/2,-h/2,w,h);
        image.onerror=()=>stamp(pips[suit],0,0,44);
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art.replace('<svg ',
          '<svg xmlns="http://www.w3.org/2000/svg" color="'+ink[suit]+'" width="'+w*2+'" height="'+h*2+'" '));
      } else {
        const size=rank<4?22:rank>=9?16:17;
        for(const [x,y] of Art.layouts[rank])
          stamp(pips[suit],(x-50)*.64,(y-50)*.76,size,y>50);
      }
      cache.set(key,tile);
      return tile;
    };
  }

  // A round lifts one card from each run. Alternate sweeps, pairs and
  // crossovers, then bring the eight aces back together in a fan.
  const rounds=[
    [0,7,1,6,2,5,3,4], [7,6,5,4,3,2,1,0], [3,4,2,5,1,6,0,7],
    [0,1,2,3,4,5,6,7], [6,1,4,3,7,0,5,2], [7,5,3,1,0,2,4,6]
  ];
  const first=1.7, period=3.36, finale=first+12*period, end=finale+6;
  function flights(runs) {
    const all=[];
    for(let r=0;r<13;r++) {
      const order=rounds[r%rounds.length];
      order.forEach((i,j)=>{
        const paired=r%3!==1;
        const delay=r===12?j*.155:paired?Math.floor(j/2)*.82+(j%2)*.12:j*.414;
        const fall=.58+((i*7+r*5)%6)*.036;
        const drift=(i<4?1:-1)*(.18+((i*11+r*7)%9)*.012);
        all.push({id:runs[i][r],i,r,time:first+period*r+delay,fall,drift});
      });
    }
    return all;
  }

  function play(canvas,state,colors,onEnd) {
    const ctx=canvas.getContext('2d');
    if(!ctx) {onEnd();return;}
    const tile=deck(state.count,colors), runs=state.runs;
    const launches=flights(runs);
    // Decode portraits before the piles expose them.
    for(const run of runs) for(const rank of [0,1,2,12]) tile(run[rank]);
    const scope=canvas.getRootNode();
    const slots=[...scope.querySelectorAll('#slots .run')];
    const title=scope.querySelector('#dialog-title');
    const skip=scope.querySelector('#skip>span');
    let w,h,scale,size,deckSize,top,floor,spread,origins,skipY;
    function resize() {
      w=canvas.clientWidth;h=canvas.clientHeight;
      scale=Math.min(devicePixelRatio||1,2,Math.sqrt(2400000/(w*h)));
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      size=Math.min(w*.154,h*.164,162);
      deckSize=Math.min(size,w*.093);
      spread=Math.min(w*.112,deckSize*1.38);
      top=title.getBoundingClientRect().bottom+h*.042+deckSize*.72;
      skipY=skip.offsetTop;
      floor=h-size*.74-Math.max(7,h*.024);
      origins=slots.map(el=>el.getBoundingClientRect());
    }
    resize();
    function draw(face,x,y,s,a=0,opacity=1) {
      ctx.save();
      ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=opacity;
      ctx.drawImage(face,-s*.54,-s*.735,s*1.08,s*1.47);
      ctx.restore();
    }
    const at=i=>w/2+(i-3.5)*spread;
    const row=i=>top+Math.pow((i-3.5)/3.5,2)*deckSize*.16;
    function sparkle(x,y,r,alpha) {
      ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.globalAlpha=alpha;
      ctx.fillStyle='#ffe6a2';ctx.beginPath();ctx.moveTo(0,-1);
      ctx.quadraticCurveTo(.09,-.11,.72,0);ctx.quadraticCurveTo(.09,.11,0,1);
      ctx.quadraticCurveTo(-.09,.11,-.72,0);ctx.quadraticCurveTo(-.09,-.11,0,-1);
      ctx.fill();ctx.restore();
    }
    function stacks(t,depth) {
      origins.forEach((origin,i)=>{
        const rank=depth[i];
        if(rank===13) return;
        const p=ease((t-.29-i*.071)/.71);
        if(!p) return;
        const x=mix(origin.left+origin.width/2,at(i),p);
        const y=mix(origin.top+origin.height/2,row(i),p)-h*.105*Math.sin(p*Math.PI);
        const s=mix(origin.width,deckSize,p), a=(i-3.5)*.018+.23*Math.sin(p*Math.PI);
        const face=tile(runs[i][rank]);
        const layers=Math.min(3,Math.ceil((12-rank)/4));
        for(let k=layers;k>=0;k--) draw(face,x,y+k*s*.036,s,a);
        const glint=t-1.06-i*.067;
        if(glint>=0 && glint<.46) sparkle(x+s*.43,y-s*.62,s*.22,Math.sin(glint/.46*Math.PI));
      });
    }
    // The horizontal speed stays constant through each impact. The vertical
    // velocity drops on each rebound. Sample the same path for head and tail.
    function path(f,t) {
      const {i,r,fall,drift}=f, side=i<4?1:-1;
      const x=at(i), y=row(i);
      const impact=x+drift*w;
      const tilt=side*.19;
      if(t<fall) {
        const p=t/fall;
        return [mix(x,impact,p),mix(y,floor,p*p)-size*.31*Math.sin(p*Math.PI),
          mix(deckSize,size,ease(p*2)),tilt*Math.sin(p*Math.PI)+(1-p)*(i-3.5)*.018];
      }
      if(r===12) {
        const p=clamp((t-fall)/1.02), angle=(i-3.5)*.169;
        const width=Math.min(h*.245,w*.19,(skipY-top)*.52), radius=width*2.9;
        const fx=w/2+radius*Math.sin(angle);
        const fy=top+(skipY-top)*.325+radius*(1-Math.cos(angle));
        return [mix(impact,fx,ease(p)),mix(floor,fy,1-(1-p)**2)-size*.64*Math.sin(p*Math.PI),
          mix(size,width,ease(p)),angle*ease(p)];
      }
      const distance=floor-y;
      let age=t-fall, rebound=.65+((r*3+i*5)%7)*.042;
      for(let k=0;k<5;k++) {
        const span=2*fall*rebound;
        if(age<span) {
          const p=age/span;
          return [x+(impact-x)*t/fall,floor-4*p*(1-p)*distance*rebound**2,size,
            tilt*(k%2?1:-1)*Math.sin(p*Math.PI)*rebound];
        }
        age-=span;rebound*=.66;
      }
      return [x+(impact-x)*t/fall,floor,size,0];
    }
    function burst(x,y,age,radius,n) {
      if(age<0 || age>=1) return;
      for(let k=0;k<n;k++) {
        const a=tau*k/n+radius;
        const d=radius*(1-(1-age)**3)*(.53+(k*7%13)/24);
        sparkle(x+Math.cos(a)*d,y+Math.sin(a)*d+radius*age*age*.48,
          Math.min(12,radius*.13)*(k%3===0?1:.58),Math.sin(Math.PI*Math.sqrt(age)));
      }
    }
    function render(t) {
      ctx.clearRect(0,0,w,h);
      const depth=Array(8).fill(0), flying=[];
      for(const f of launches) {
        const age=t-f.time;
        if(age<0) break;
        depth[f.i]++;
        if(age<5 || f.r===12) flying.push(f);
      }
      stacks(t,depth);
      if(t>finale+1.1) {
        for(let i=0;i<6;i++) {
          const side=i%2?1:-1;
          burst(w*(.5+side*(.26+.055*(i%3))),h*(w<h?(i%2?.67:.28):.38+(i%3)*.13),
            (t-finale-1.7-i*.49)/1.55,Math.min(w*.15,h*.22),26);
        }
      }
      // Stamp at regular time intervals rather than once per frame, so
      // both fast and slow displays leave the same overlapping ribbons.
      const heads=[];
      for(const f of flying) {
        const age=t-f.time,face=tile(f.id);
        const lead=path(f,age);
        if(f.r!==12 && (lead[0]<-w*.45 || lead[0]>w*1.45)) continue;
        const tail=f.r===12?.43:.57;
        const until=f.r===12?Math.min(age,f.fall+1.02):age;
        for(let tick=Math.max(0,Math.ceil((age-tail)*40));tick<until*40;tick++) {
          const then=tick/40;
          const [x,y,s,a]=path(f,then);
          if(x<-s || x>w+s) continue;
          draw(face,x,y,s,a,ease((then-age+tail)/(tail*.57))*.96);
        }
        const impactAge=age-f.fall;
        if(impactAge<.42) burst(at(f.i)+f.drift*w,floor+size*.48,impactAge/.42,size*.64,9);
        heads.push({face,lead,i:f.i});
      }
      if(t>=finale) heads.sort((a,b)=>a.i-b.i);
      for(const {face,lead} of heads) draw(face,...lead);
    }
    let id,elapsed=0,previous;
    function frame(now) {
      if(!canvas.isConnected) return;
      if(previous!==undefined) elapsed+=Math.min(.12,(now-previous)/1000);
      previous=now;
      if(elapsed>=end) {onEnd();return;}
      if(w!==canvas.clientWidth||h!==canvas.clientHeight) resize();
      render(elapsed);
      id=requestAnimationFrame(frame);
    }
    id=requestAnimationFrame(frame);
    return ()=>cancelAnimationFrame(id);
  }
  return {play,flights};
})();
