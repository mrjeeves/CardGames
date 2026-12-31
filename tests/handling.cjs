const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('build/Quilted Cards.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,ignoreDefaultArgs:['--hide-scrollbars']});
 try{
 const p=await b.newPage({hasTouch:true,offline:true,viewport:{width:844,height:390}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3600);
 const act=k=>p.locator('[data-act="'+k+'"]').first().tap();
 const toggle=k=>p.getByRole('switch',{name:k,exact:true}).tap();
 const choose=(k,v)=>p.getByRole('group',{name:k,exact:true}).getByRole('button',{name:v,exact:true}).tap();
 const read=k=>p.evaluate(k=>JSON.parse(localStorage.getItem('gr1.'+k)),k);
 const fits=async()=>assert.deepEqual(await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,innerWidth-document.documentElement.clientWidth]),[0,0]);
 await p.goto(url);await p.evaluate(()=>document.fonts.ready);await fits();
 await act('pick-klondike');await act('options');await choose('Draw','Three');await choose('Stock passes','1');
 await toggle('Show score');await toggle('Stock on right');await toggle('Large print');await toggle('Four-color suits');
 await act('doneOptions');await act('start');
 const original=await read('klondike');
 assert.equal(original.rules.limit,1);assert.ok(original.number);assert.equal(original.rules.draw,3);
 const stock=p.locator('[data-pile="12"] .card');
 assert.ok((await stock.boundingBox()).x>422);await fits();
 await stock.tap();assert.equal((await read('klondike')).waste.length,3);
 assert.equal(await p.locator('.turn-card').count(),3);
 await p.waitForTimeout(265);await p.screenshot({path:'tests/three.png'});
 await act('undo');assert.deepEqual(await read('klondike'),original);await act('redo');
 for(let i=1;i<8;i++)await stock.tap();
 assert.ok(await p.locator('[data-act=stockK]').isDisabled());
 await act('options');await choose('Draw','One');await act('restartK');await act('replayK');
 assert.deepEqual(await read('klondike'),original);
 const win=await p.evaluate(()=>{
   const s=()=>JSON.parse(localStorage.getItem('gr1.klondike'));
   for(let i=0;i<190;i++){
     if(!s()&&document.querySelector('dialog.won[open]'))return i;
     document.querySelector('[data-act=hint]').click();
     const from=document.querySelector('.hinted,[data-pile="12"].target button');
     if(!from)throw Error('Missing hint '+i);
     from.click();
   }
   throw Error('Hint path did not win');
 });
 assert.ok(win>=52);await act('close');
 await act('newK');await act('fresh');assert.equal((await read('klondike')).rules.draw,1);
 await act('home');
 // A legal two-card run can cover the black nine in column 3.
 const fixture=await p.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('gr1.klondike'));
   s.piles=[[2,20,6],[],[8],[],[],[],[]];s.hidden=[1,0,0,0,0,0,0];
   s.stock=Array.from({length:52},(_,i)=>i).filter(n=>!s.piles.flat().includes(n));
   localStorage.setItem('gr1.klondike',JSON.stringify(s));return s;
 });
 await act('pick-klondike');await act('resume');await p.waitForTimeout(240);
 const src=p.locator('[data-x="0"][data-i="1"]'),dst=p.locator('#columns [data-pile="2"]');
 const a=await src.boundingBox(),z=await dst.boundingBox(),x=a.x+20,y=a.y+8;
 const touch=await p.context().newCDPSession(p);
 const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
 for(const t of [false,true]){
   if(t){await send('touchStart',x,y);await send('touchMove',x+35,y+20)}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+35,y+20)}
   await p.waitForTimeout(150);
   const lift=await p.locator('.card.lift').evaluateAll(els=>els.map(e=>[new DOMMatrix(getComputedStyle(e).transform).b,getComputedStyle(e).transitionDuration,e.getBoundingClientRect().x]));
   assert.equal(lift.length,2);assert.ok(lift[0][0]<0&&lift[1][0]===lift[0][0]);assert.equal(lift[0][1],'0s');
   assert.ok(lift[1][2]>lift[0][2]);
   if(t)await send('touchCancel');else{await p.mouse.move(2,12);await p.mouse.up()}
   await p.waitForTimeout(240);assert.deepEqual(await read('klondike'),fixture);
   assert.equal(await p.locator('.card.lift').count(),0);
 }
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(z.x-1,z.y+z.height-8,{steps:5});await p.mouse.up();
 const landed=await read('klondike');
 assert.deepEqual(landed.piles[2],[8,20,6]);assert.equal(landed.hidden[0],0);assert.equal(landed.score,5);
 assert.equal(await p.locator('.card.turning').count(),1);await p.waitForTimeout(275);await fits();
 await act('undo');await p.waitForTimeout(220);await p.touchscreen.tap(x,y);assert.deepEqual(await read('klondike'),landed);
 await act('undo');await act('options');await toggle('Tap to move');await toggle('Animations');await act('doneOptions');
 await p.touchscreen.tap(x,y);assert.deepEqual(await read('klondike'),fixture);await p.touchscreen.tap(z.x+20,z.y+12);assert.deepEqual(await read('klondike'),landed);
 await act('home');await fits();
 for(const [g,k,v,prop,val] of [['gin','Play to','50','target',50],['holdem','Blinds','10 / 20','blind',20],['blackjack','Dealer on soft 17','Hit','soft',true],['fish','Cards per hand','5','hand',5]]){
   await act('pick-'+g);await act('options');await choose(k,v);
   if(g==='fish')await toggle('Confirm before asking');
   await act('doneOptions');await act('start');await fits();
   assert.equal((await read(g)).rules[prop],val);
   if(g==='fish'){await p.locator('[data-act^=hand]').first().tap();await p.locator('[data-act^=ask]').first().tap()}
   await act('home');
 }
 assert.deepEqual(errors,[]);console.log('Drag, touch cancel, two-card drop, tap controls, real flip, restart, scoring, stock, rules and scrolling passed');
 }finally{await b.close()}
})();
