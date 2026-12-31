// Exercise the portable file without AMS or a network connection.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('build/Quilted Cards.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',offline:true,viewport:{width:844,height:390}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3400);
  const tap=sel=>p.locator(sel).tap();
  const act=k=>tap('[data-act="'+k+'"]');
  const saved=k=>p.evaluate(k=>JSON.parse(localStorage.getItem('gr1.'+k)),k);
  const state=async()=> (await saved('spider')).state;
  await p.goto(url);
  assert.equal(await p.title(),'Quilted Cards');
  assert.equal(await p.locator('html.quilted-faces[data-theme=quilt][data-quilt=web]').count(),1);
  await act('style');assert.match(await p.locator('#choose-back').textContent(),/Sewing/);
  await tap('#choose-front');await tap('button[data-front=classic]');
  assert.equal(await p.locator('html.quilted-faces').count(),0);
  await act('pick-klondike');await act('start');await act('home');
  const klondike=await saved('klondike');
  await act('style');await tap('#choose-back');
  const backs=async()=>p.locator('[data-back]').evaluateAll(all=>all.map(x=>x.dataset.back));
  const quilted=await backs();
  assert.equal(quilted.length,12);
  await tap('[data-collection=Classics]');
  assert.equal(new Set([...quilted,...await backs()]).size,24);
  await tap('[data-collection=Quilts]');await tap('[data-back=sewing]');
  await act('style');await tap('#choose-front');await tap('button[data-front=patch]');await act('style');await tap('.themes [data-theme=quilt]');
  assert.equal(await p.locator('button[data-quilt]').count(),8);
  await tap('button[data-quilt=web]');
  await act('pick-spider');assert.equal(await p.locator('[data-act=friend]').count(),0);
  await act('start');
  assert.equal(await p.locator('#board .card').count(),54);
  assert.equal(await p.locator('#board .back').count(),44);
  assert.equal(await p.locator('.stage.quilted-faces[data-quilt=web]').count(),1);
  const first=await state();
  assert.equal(first.count,1);assert.ok(first.order);
  await tap('#deal');assert.equal((await state()).stock.length,40);
  await tap('#undo');assert.deepEqual(await state(),first);
  await tap('#redo');const played=await state();assert.equal(played.moves,1);
  await tap('#settings');await tap('.themes [data-theme=quilt]');await tap('button[data-quilt=sage]');
  await tap('#leave-spider');
  await p.reload();await act('pick-klondike');await act('resume');
  assert.equal(await p.locator('html.quilted-faces[data-quilt=sage]').count(),1);
  assert.equal((await saved('cards')).back,'sewing');
  assert.ok(await p.locator('#app .design').first().evaluate(e=>getComputedStyle(e).backgroundImage.includes('data:image/webp')));
  assert.ok(await p.locator('#app .face').first().evaluate(e=>getComputedStyle(e,'::before').backgroundImage.includes('data:image/webp')));
  assert.deepEqual(await saved('klondike'),klondike);
  await act('home');await act('pick-spider');await act('resume');
  assert.deepEqual(await state(),played);
  await tap('#undo');assert.deepEqual(await state(),first);
  for(const [count,level] of [[4,'hard'],[2,'medium'],[1,'easy']]){
   await tap('#new');await tap('button[data-suits="'+count+'"]');await tap('button[data-level="'+level+'"]');await tap('#begin');
   assert.equal((await state()).count,count);
  }
  const moves=await p.evaluate(()=>{
   const root=document.querySelector('#spider-table').shadowRoot;
   const board=()=>JSON.parse(localStorage.getItem('gr1.spider')).state;
   for(let i=0;i<200;i++){
    const s=board();
    if(s.runs.length===8)return i;
    root.querySelector('#hint').click();
    const el=root.querySelector('.source,#deal.glow');
    if(!el)throw Error('Missing hint '+i);
    el.click();
    if(board().moves!==s.moves+1)throw Error('Move failed '+i);
   }
   throw Error('No win');
  });
  await p.locator('dialog[data-page=won]').waitFor();
  assert.equal((await state()).runs.length,8);
  await tap('#back');await tap('#settings');await tap('[data-setting=motion]');await tap('#close');
  await tap('#hint');await tap('#replay-win');await tap('#skip');
  await p.locator('dialog[data-page=won]').waitFor();
  assert.deepEqual(await saved('klondike'),klondike);
  assert.deepEqual(errors,[]);
  console.log('Deck, quilts, separate saves, undo/redo, suits, victory in',moves,'moves and skip passed');
 }finally{await browser.close()}
})();
