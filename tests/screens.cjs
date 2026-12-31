const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('build/Quilted Cards.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>console.log(e));p.setDefaultTimeout(1500);
 const tap=a=>p.tap('[data-act="'+a+'"]');
 await p.goto(url);
 for(const [width,height] of [[1440,900],[844,390],[390,844],[568,320]]){
 await p.evaluate(()=>localStorage.clear());await p.reload();await p.setViewportSize({width,height});await p.waitForTimeout(150);
 const snap=async g=>{await p.waitForTimeout(100);await p.screenshot({path:'tests/'+g+width+'.png'})};
 await snap('home');
 for(const g of ['holdem','blackjack','fish','gin','klondike','spider']){
 await tap('pick-'+g);if(g==='holdem')await snap('pick');await tap(await p.locator('[data-act=resume]').count()?'resume':'start');await snap(g);if(g==='spider')await p.tap('#leave-spider');else await tap('home');
 }
 }
 }finally{await b.close()}
})();
