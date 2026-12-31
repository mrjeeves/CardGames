const {chromium}=require('playwright'), assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('build/Quilted Cards.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try {
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,offline:true});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(3000);
  const tap=a=>p.locator('[data-act="'+a+'"]').first().tap();
  const read=g=>p.evaluate(k=>JSON.parse(localStorage.getItem('gr1.'+k)),g);
  const play=async g=>{await tap('pick-'+g);await tap('start')};
  await p.goto(url);
  await play('holdem');await tap('fold');await tap('again');
  await p.waitForTimeout(1100);assert.equal((await read('holdem')).turn,0);await tap('home');
  await play('blackjack');await tap('bet-20');
  if(await p.locator('[data-act=stand]').count())await tap('stand');
  await tap('again');await tap('home');
  await play('gin');await tap('stock');await p.locator('[data-act^=hand]').first().tap();await tap('discard');await tap('home');
  await play('fish');await p.locator('[data-act^=hand]').first().tap();await tap('home');
  await play('klondike');await p.locator('[data-pile="12"] .card').tap();
  const dealt=await read('klondike');assert.equal(dealt.moves,1);
  await tap('undo');assert.equal((await read('klondike')).moves,0);
  await tap('redo');assert.deepEqual(await read('klondike'),dealt);
  await p.setViewportSize({width:390,height:844});await p.reload();
  for(const g of ['holdem','blackjack','gin','fish','klondike']){
    const saved=await read(g);assert.ok(saved);await tap('pick-'+g);await tap('resume');
    assert.deepEqual(await read(g),saved);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await tap('home');
  }
  assert.deepEqual(errors,[]);console.log('Offline play, touch, computer turn, undo/redo and five save/reloads passed');
 }finally{await b.close()}
})();
