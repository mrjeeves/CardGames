// Exercise AMS's actual opaque page, bundle loader, checkpoint and message
// APIs. A local MessageChannel stands in for the two users' Chat and room.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {stripTypeScriptTypes:strip}=require('node:module');
const root=process.env.AMS_SOURCE;
if(!root)throw Error('Set AMS_SOURCE to an AllMyStuff 0.6.23 checkout');
const read=n=>fs.readFileSync(path.join(root,'gui/src',n),'utf8');
const sandbox=strip(read('page-app.ts').split('export type RoomRequest')[0].replace(/^import .*$/gm,'')).replaceAll('export ','');
const pageDocument=Function('databaseScript','saveLimit',sandbox+';return pageDocument')('const amsDatabase={install(){}}',262144);
const html=fs.readFileSync('build/'+require('../manifest.json').name+'.html','utf8');
const loader=read('bundle-loader.js');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1300,height:880},hasTouch:true});
  p.setDefaultTimeout(3800);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://game.test/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}iframe{border:0;vertical-align:top}</style><body></body>'}));
  await p.goto('https://game.test/');
  await p.evaluate(()=>{
    window.ports=[];window.results=[];window.joined=false;
    window.id=i=>'00000000-0000-4000-8000-00000000000'+i;
    window.emit=(i,event,value)=>ports[i].postMessage({event,value});
    window.connect=on=>{
      window.joined=on;
      for(let i=0;i<2;i++){
        emit(i,'session',{id:'numbered',epoch:1,me:id(i),host:id(0),players:[0,1].map(n=>({id:id(n),connected:on||i===n})),phase:on?'live':'reconnecting'});
        emit(i,'state',{connected:Number(on),members:on?2:1});
      }
    };
  });
  const frame=i=>p.frameLocator('#p'+i);
  async function boot(i,save='[]',handoff=false){
    const doc=pageDocument('',save,loader,'',handoff);
    await p.evaluate(({i,doc,html})=>{
      document.getElementById('p'+i)?.remove();
      ports[i]?.close();
      const f=document.createElement('iframe');
      f.id='p'+i;f.width=i?390:844;f.height=i?844:390;
      f.sandbox='allow-scripts';
      const {port1,port2}=new MessageChannel();
      const res=results[i]={};
      ports[i]=port1;
      port1.onmessage=({data})=>{
        if(typeof data==='string'||data.wire){
          if(data.player&&data.player!==id(1-i))throw Error('Wrong destination');
          if(joined)emit(1-i,'message',{from:id(i),data:JSON.parse(data.wire||data)});
        }else Object.assign(res,data);
      };
      f.onload=()=>{
        f.contentWindow.postMessage('ams.page/v1','*',[port2]);
        f.contentWindow.postMessage({kind:'ams.assets/v1',html,assets:new Map()},'*');
      };
      f.srcdoc=doc;document.body.append(f);
    },{i,doc,html});
    await p.waitForFunction(i=>results[i].ready&&results[i].rememberRoom,i);
    await frame(i).locator('main button:visible,#leave-spider:visible').first().waitFor();
  }
  const checkpoint=async i=>{
    await p.evaluate(i=>emit(i,'checkpoint','take-control'),i);
    await p.waitForFunction(i=>results[i].checkpoint==='take-control',i);
    const res=await p.evaluate(i=>results[i],i);
    assert.ok(!res.failed&&res.save);
    return res.save;
  };
  const connect=on=>p.evaluate(on=>connect(on),on);
  const readSave=(save,k)=>JSON.parse(new Map(JSON.parse(save)).get(k));
  for(let i=0;i<2;i++)await boot(i);
  const tap=(i,k)=>frame(i).locator('[data-act="'+k+'"]').first().tap();
  const noOverflow=async i=>assert.equal(await frame(i).locator('body').evaluate(()=>document.documentElement.scrollHeight-innerHeight),0);
  await noOverflow(0);await noOverflow(1);
  await tap(0,'pick-klondike');await tap(0,'start');
  await frame(0).locator('main.patience').waitFor();
  const solo=await checkpoint(0);
  await boot(0,solo,true);
  await frame(0).locator('main.patience').waitFor();
  await tap(0,'home');
  await tap(0,'pick-spider');await tap(0,'start');
  await frame(0).locator('#deal').tap();
  await frame(0).locator('#moves:text-is("1")').waitFor();
  const spider=await checkpoint(0);
  assert.equal(readSave(spider,'gr1.active'),'spider');
  assert.equal(readSave(spider,'gr1.spider').state.stock.length,40);
  assert.deepEqual(readSave(spider,'gr1.klondike'),readSave(solo,'gr1.klondike'));
  await boot(0,spider,true);
  await frame(0).locator('#moves:text-is("1")').waitFor();
  await frame(0).locator('#leave-spider').tap();
  await connect(true);
  await frame(0).locator('.online').waitFor();
  await tap(0,'pick-holdem');await tap(0,'friend');await tap(1,'join');
  for(const i of [0,1])await frame(i).locator('.play.holdem').waitFor();
  const host=await checkpoint(0);
  const before=readSave(host,'gr1.live');
  assert.ok(before.ref&&!before.guestView);
  await connect(false);
  await frame(1).getByText('Reconnecting…').waitFor();
  await boot(0,host,true);await connect(true);
  await tap(0,'call');
  await frame(1).locator('[data-act=call]').waitFor();
  const guest=await checkpoint(1);
  const view=readSave(guest,'gr1.live');
  assert.equal(view.rev,before.rev+1);assert.equal(view.ref,null);
  assert.ok(view.guestView.hands[0].every(c=>c===-1));
  assert.deepEqual(view.guestView.hands[1],before.ref.hands[1]);
  await connect(false);await boot(1,guest,true);await connect(true);
  await tap(1,'call');
  // The big blind acts first on the flop in heads-up Hold'em.
  await tap(1,'call');await frame(0).locator('[data-act=call]').waitFor();
  await connect(false);
  await boot(1);await connect(true);
  await frame(0).getByText('Reconnecting…').waitFor();
  assert.equal(await frame(1).locator('.play').count(),0);
  console.log('Spider, Klondike, dealer and guest handoff, hidden cards and replacement peer passed');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
