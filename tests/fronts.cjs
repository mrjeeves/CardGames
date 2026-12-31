// Check the real embedded artwork with the network disabled.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const standalone=false;
const file=standalone?'dist/index.html':'build/Quilted Cards.html';
const pref=standalone?'spider-prefs-v1':'gr1.cards';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',offline:true,viewport:{width:844,height:390}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  const tap=s=>p.locator(s).tap();
  const open=()=>tap(standalone?'#settings':'[data-act=style]');
  const get=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  const seed=async data=>{
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[pref,data]);await p.reload();
  };
  const selected=()=>p.locator('html').getAttribute('data-front');
  const fits=async()=>assert.ok(await p.locator('dialog[open]').evaluate(d=>
     d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1),'dialog fit at '+JSON.stringify(p.viewportSize()));
  await p.goto(process.argv[2]||pathToFileURL(require('node:path').resolve(file)).href);
  assert.equal(await selected(),standalone?'classic':'patch');
  const old={quiltFaces:false,theme:'classic',back:'royal',quilt:'web',auto:false};
  if(!standalone){
   await seed(old);assert.equal(await selected(),'patch');
   await seed({...old,lookVersion:1});assert.equal(await selected(),'classic');
  }
  await seed({...old,theme:'blue',quiltFaces:true});
  assert.equal(await selected(),'ivory');
  const initial=await get('spider-table-v1');
  await open();
  await tap('#choose-front');
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1440,900]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(110);
   await fits();
   assert.equal(await p.locator('.front-gallery button').count(),5);
   assert.equal(await p.locator('.front-gallery [aria-pressed=true]').getAttribute('data-front'),'ivory');
   // The check badge extends past the swatch. Check text against neighboring labels.
   assert.ok(await p.locator('.front-gallery button>span:last-child').evaluateAll(all=>{
    const boxes=all.map(el=>el.getBoundingClientRect());
    return boxes.every((a,i)=>a.left>=0 && a.right<=innerWidth && !boxes.slice(i+1).some(b=>a.right+4>b.left && a.bottom>b.top));
   }));
  }
  await p.waitForSelector('#single-suit');await tap('#single-suit');
  // Use the actual rendering function, with all ranks and suits present in this test only.
  await p.evaluate(()=>{
    const el=document.createElement('div');el.id='samples';
    el.style.cssText='position:fixed;top:0;left:0;pointer-events:none;width:100%;display:flex;flex-wrap:wrap;--w:80px;--h:111px';
    el.innerHTML=Array.from({length:52},(_,i)=>'<div class="card">'+Art.face(i,4)+'</div>').join('');
    document.body.append(el);
  });
  const coords=()=>p.locator('#samples .index').evaluateAll(all=>all.map(el=>{const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height]}));
  const original=await coords();
  for(const key of ['patch','classic','ivory','garden','gingham']){
   if(key!=='patch'){await open();await tap('#choose-front')}
   await tap('button[data-front='+key+']');assert.equal(await selected(),key);
   assert.deepEqual(await coords(),original);
   const result=await p.locator('#samples').evaluate(async el=>{
    const arts=new Set();
    for(const face of el.querySelectorAll('.face')){
      const visible=[...face.querySelectorAll('.court,.ace,.big-pip .pip')].filter(x=>x.getBoundingClientRect().height>0);
      if(visible.length!==1)throw Error('Missing or duplicate artwork on '+face.className);
      const ink=getComputedStyle(visible[0]).backgroundImage;
      if(ink!=='none')arts.add(ink);
    }
    await Promise.all([...arts].map(async bg=>{
      const image=new Image();image.src=bg.slice(5,-2);await image.decode();
      if(image.naturalWidth<100)throw Error('Artwork too small');
    }));
    return arts.size;
   });
   assert.equal(result,['ivory','classic'].includes(key)?0:16,key);
  }
  await p.reload();
  assert.equal(await selected(),'gingham');
  assert.equal((await get(pref)).auto,false);
  assert.equal((await get(pref)).singleSuit,true);
  assert.equal((await get(pref)).theme,'blue');
  if(standalone)assert.deepEqual((await get('spider-table-v1')).state,initial.state);
  else{
    await open();await tap('#restore-look');await tap('#close');await p.reload();
    assert.equal(await selected(),'patch');assert.equal((await get(pref)).back,'sewing');
    assert.equal((await get(pref)).auto,false);
    for(const game of ['holdem','blackjack','gin','fish','klondike','spider']){
     await tap('[data-act=pick-'+game+']');await tap('[data-act=start]');
     await tap(game==='spider'?'#settings':'[data-act=style]');
     assert.equal(await p.locator('.current-front').innerText(),'Patchwork');
     await tap('#choose-front');await tap('button[data-front=patch]');
     await tap(game==='spider'?'#leave-spider':'[data-act=home]');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('All 52 cards, 12 distinct court portraits, five face designs, saved preferences and phone layouts passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,430),e.stack?.split('\n').slice(-3));process.exitCode=1});
