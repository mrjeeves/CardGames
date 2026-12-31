// Two independent browser profiles with the AMS page sandbox and real
// direct offline RTCPeerConnections. Exchange the QR payloads in memory.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {stripTypeScriptTypes:strip}=require('node:module');
const root=process.env.AMS_SOURCE;
if(!root)throw Error('Set AMS_SOURCE to an AllMyStuff 0.6.23 checkout');
const source=n=>fs.readFileSync(path.join(root,'gui/src',n+'.ts'),'utf8');
const compile=s=>strip(s.replace(/^import .*$/gm,'')).replaceAll('export ','').replaceAll('import.meta.env.DEV','false');
const lib=(name,names)=>'const {'+names+'}=(()=>{\n'+compile(source(name))+'\nreturn {'+names+'};})();\n';
// No microphone, database or online rendezvous in the offline QR test.
const room='const $state=x=>x,$derived=x=>x;$state.raw=$state;\n'+
 lib('game-voice','GameVoice,voiceBytes')+lib('game-scene','level,readScene')+
 lib('game-social','GameSocial,audioChannel,chatChannel')+lib('network-phrase','gameNetworkPhrase')+
 lib('game-mesh.svelte','GameMesh,meshFrame')+compile(source('app-room'));
const neighbors=compile(source('fleet-apps').match(/export function neighbors[\s\S]*?\n\}/)[0]);
const sandbox='const databaseScript="const amsDatabase={install(){}}",saveLimit=262144;\n'+compile(source('page-app').split('export type RoomRequest')[0]);
const html=fs.readFileSync('build/Quilted Cards.html','utf8');
const loader=fs.readFileSync(path.join(root,'gui/src/bundle-loader.js'),'utf8');
const doc=Function(sandbox+';return pageDocument')()('','[]',loader);
const bootstrap=neighbors+'\n'+room+'\nwindow.startRoom = '+function(doc,host,app,html){
 const frame=document.createElement('iframe');frame.sandbox='allow-scripts';
 const channel=new MessageChannel();const port=channel.port1;
 frame.style='width:100%;height:100%;border:0';
 window.metrics={bytes:0,n:0,leaks:0};
 frame.onload=()=>{
   frame.contentWindow.postMessage("ams.page/v1","*",[channel.port2]);
   frame.contentWindow.postMessage({kind:'ams.assets/v1',html,assets:new Map()},'*');
   window.session=connectRoom({app,mode:'full_mesh'},'match','',s=>{
    window.statusRoom=s;
    port.postMessage({event:'state',value:{members:s.members,connected:s.connected}});
   },(from,data)=>port.postMessage({event:'message',value:{from,data}}),host?'qr-host':'qr-join');
   port.onmessage=({data})=>{
     if(typeof data!=='string')return;
     const m=JSON.parse(data);metrics.bytes=Math.max(metrics.bytes,new TextEncoder().encode(data).length);metrics.n++;
     if(m.op==='table' && (!Number.isInteger(m.s.stock)||(!m.s.show && m.s.g!=='blackjack' && m.s.hands[0].some(c=>c>=0))))metrics.leaks++;
     session.broadcast(m);
   };
 };
 frame.srcdoc=doc;document.body.append(frame);
}.toString();
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[];
 try{
  const pages=[],frames=[];
  for(let i=0;i<2;i++){
   const page=await browser.newPage({viewport:i?{width:390,height:844}:{width:844,height:390},hasTouch:true});
   page.setDefaultTimeout(4800);page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://card-games.test/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;height:100dvh}</style><body></body>'}));
   await page.goto('https://card-games.test/');
   await page.addScriptTag({content:bootstrap});
   await page.evaluate(({doc,i,app,html})=>startRoom(doc,i===0,app,html),{doc,i,html,app:JSON.parse(fs.readFileSync('manifest.json'))});
   const f=page.frameLocator('iframe');await f.locator('#shelf').waitFor();
   pages.push(page);frames.push(f);
  }
  for(const i of [0,1]){
    await pages[i].waitForFunction(()=>!!window.statusRoom?.qr?.show,null,{timeout:8500});
    const qr=await pages[i].evaluate(()=>statusRoom.qr.show);
    await pages[1-i].evaluate(v=>session.scan(v),qr);
  }
  await pages[0].waitForTimeout(1300);for(const p of pages)console.log(await p.evaluate(()=>[statusRoom.status,statusRoom.connected,metrics]));for(const f of frames)await f.locator('.online').waitFor({timeout:9000});
  const press=async(i,name)=>frames[i].locator('[data-act="'+name+'"]').first().tap();
  const invite=async(g)=>{
    await press(0,'pick-'+g);
    if(g==='holdem'){
      await press(0,'options');
      await frames[0].getByRole('button',{name:'10 / 20',exact:true}).tap();
      await press(0,'doneOptions');
    }
    await press(0,'friend');
    if(g==='holdem')await frames[1].getByText(/Blinds 10 \/ 20/).waitFor();
    await press(1,'join');
    for(const f of frames)await f.locator('main.play.'+g).waitFor();
  };
  const leave=async()=>{
    await press(0,'home');
    if(await frames[0].locator('[data-act="leave"]').isVisible())await press(0,'leave');
    for(const f of frames)await f.locator('.lobby').waitFor();
  };
  await invite('holdem');
  for(const f of frames)await f.getByText('Blinds 10 / 20',{exact:true}).waitFor();
  for(let i=0;i<8;i++){
    const p=i<2?i:(i+1)%2;
    if(i===0){await press(0,'raise');await press(0,'confirm')}else await press(p,'call');
  }
  for(const f of frames)await f.locator('[data-act=again]').waitFor();
  await pages[0].screenshot({path:'tests/showdown.png'});
  await press(1,'again');await press(1,'fold');await frames[0].locator('[data-act=again]').waitFor();await leave();
  console.log('Hold’em invite, raise, river, showdown, guest rematch, fold passed');
  await invite('blackjack');await press(0,'bet-20');await press(1,'bet-10');
  for(let i=0;i<2;i++){
   await frames[i].locator('[data-act=stand],[data-act=again],.thinking').first().waitFor();
   await pages[i].waitForTimeout(250);if(await frames[i].locator('[data-act=stand]').isVisible())await press(i,'stand');
  }
  await frames[0].locator('[data-act=again]').waitFor();await leave();
  console.log('Blackjack two bets and shared dealer passed');
  await invite('gin');await press(0,'stock');await frames[0].locator('[data-act^="hand-"]').first().tap();await press(0,'discard');
  await press(1,'stock');await frames[1].locator('[data-act^="hand-"]').first().tap();await press(1,'discard');
  await frames[0].locator('[data-act=stock]').first().waitFor();await leave();
  await invite('fish');await frames[0].locator('[data-act^="hand-"]').first().tap();
  await frames[1].getByText(/asked for/).waitFor();
  await pages[0].evaluate(()=>session.leave());
  await frames[1].locator('.lobby').waitFor();
  for(const p of pages){
   const info=await p.evaluate(()=>metrics);
   assert.ok(info.bytes<4096&&info.n>3&&info.leaks===0);console.log('Messages',info);
  }
  console.log('Gin, Go Fish, leave and disconnect passed');
  assert.deepEqual(errors,[]);
 }finally{console.log('Page errors',errors);await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,650));process.exitCode=1});
