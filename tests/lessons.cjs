const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('build/Quilted Cards.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try {
 const p=await b.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(2000);
 const tap=a=>p.locator('[data-act="'+a+'"]').first().tap();
 const snap=async name=>p.screenshot({path:'tests/'+name+'.png'});
 await p.goto(url);await p.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[844,390],[390,844],[568,320],[1366,768],[320,568],[720,580]]){
   await p.setViewportSize({width,height});
   for(const g of ['gin','holdem','blackjack','fish','klondike','spider']){
    if(g==='gin'){await tap('help');if(width===390)await snap('guide');await tap('learn-gin')}
    else{await tap('pick-'+g);await tap('rules')}
    for(let n=0;n<4;n++){
     const prefix='lesson'+width+g+n;
     const result=await p.evaluate(()=>{
       const d=document.querySelector('dialog'),r=d.querySelector('.diagram').getBoundingClientRect();
       const out=[...d.querySelectorAll('.diagram .card,.diagram .flag,.diagram b')].some(c=>{
         const a=c.getBoundingClientRect();
         return a.left<r.left+3||a.right>r.right-3||a.top<r.top+3||a.bottom>r.bottom-3;
       });
       return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,out];
     });
     const issue=result.some(Boolean);
     if(issue)console.log(prefix,result);
     if(issue||[844,390].includes(width)||width===1366&&n===0)await snap(prefix);
     assert.ok(!issue,prefix+' diagram overflow');
     if(n===0){
       await tap('reference');if(g==='holdem'&&width===390){await p.locator('dialog[open]').evaluate(el=>el.scrollTop=el.scrollHeight);await snap('chart')}
       await tap('step-0');
     }
     if(n<3)await p.locator('.lessonNav .gold').tap();
     else{
      await tap('answer-0');await tap('answer-1');assert.equal(await p.locator('.rightChoice').count(),1);
      await p.locator('.lessonNav .circle').tap();await p.keyboard.press('ArrowRight');await tap('close');
     }
    }
   }
   console.log(width,'24 diagrams checked');
 }
 await tap('pick-holdem');await tap('start');await tap('help');await p.keyboard.press('ArrowRight');await tap('reference');await tap('step-1');await tap('close');await tap('fold');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
