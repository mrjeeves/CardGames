// The player who opens the table deals it. An AMS room host can change
// independently. Keep the dealer's private state on that player's fleet.
function tableLink(api,events){
 let connected=false,peer='',other='',match='',role='',ref=null,rev=0,seq=0,pending=null,game='',inbox=null;
 const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');
 let me=id(),room='',guestView=null,offerRules;
 const active=()=>!!(match&&['host','guest'].includes(role));
 const ready=()=>!!(connected&&peer);
 function send(op,data={}){
   if(!connected||(!peer&&op!=='hello'))return;
   try{
     const packet={v:1,op,me,m:op==='hello'||op==='here'?'':match,...data};
     if(room&&peer&&api.sendTo)api.sendTo(peer,packet);
     else api.send(packet);
   }catch{events.error('Connection interrupted. Waiting for your friend.')}
 }
 function checkpoint(strict=false){
   if(!room||!active()||rev<0)return;
   events.persist({room,me,other,match,role,game,rev,pending,
     ref:role==='host'?ref:null,guestView:role==='guest'?guestView:null},strict);
 }
 function session(s){
   const next=s?.id||'';
   if(!next)return;
   if(next!==room){
     if(room&&active()){clear();events.ended('The room changed. Choose a new table.')}
     room=next;
     const v=events.load();
     if(!active()&&v?.room===room&&events.idle()&&Games.games.slice(0,4).includes(v.game)){
       game=v.game;
       if((v.role==='host'&&v.ref?.g===game)||(v.role==='guest'&&valid(v.guestView))){
         ({me,other,match,role,rev,pending,ref,guestView}=v);
         peer='';
         events.play(role==='host'?Games.view(ref,0):guestView,role==='host'?0:1);
       }
     }
     checkpoint();
   }
   if(peer&&s.players&&!s.players.some(p=>p.id===peer&&p.connected)){
     peer='';events.status();
   }
   if(connected&&!peer)send('hello');
 }
 function clear(){
   if(active())events.persist(null);
   guestView=null;
   peer=other=match=role=game='';ref=pending=inbox=null;rev=seq=0;
 }
 function present(){
   if(role==='host'){
     checkpoint();
     send('table',{rev,s:Games.view(ref,1)});
     events.play(Games.view(ref,0),0);
   }
 }
 function invite(g,choices){
   if(!ready()||!Games.games.slice(0,4).includes(g)||active())return;
   match=id();game=g;role='offer';offerRules=Games.rules(g,choices);send('offer',{g,rules:offerRules});
 }
 function accept(){
   if(!inbox||!ready())return;
   match=inbox.m;game=inbox.g;inbox=null;role='guest';rev=-1;
   send('yes');
 }
 function leave(){
   if(active())events.persist(null);
   guestView=null;
   if(match)send('leave');
   if(inbox)send('leave',{m:inbox.m});
   match=role=game='';ref=pending=inbox=null;rev=seq=0;
 }
 function perform(p,a){
   if(a?.type==='again'){
     if(ref.phase!=='over')return false;
     ref=Games.deal(game,Games.matchOver(ref)?null:ref,false,ref.rules);
   }else if(!Games.act(ref,p,a))return false;
   rev++;present();return true;
 }
 function play(a){
   if(!ready()||!active())return false;
   if(role==='host')return perform(0,a);
   if(pending)return false;
   pending={rev,a};checkpoint();send('move',pending);return true;
 }
 const validCard=n=>Number.isInteger(n)&&n>=-1&&n<52;
 function valid(s){
   if(!s||s.g!==game||!['play','bet','draw','discard','over'].includes(s.phase)||![-1,0,1].includes(s.turn))return false;
   const rows=a=>Array.isArray(a)&&a.length<=52&&a.every(validCard);
   const pair=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isSafeInteger);
   if(!Array.isArray(s.hands)||s.hands.length!==2||!s.hands.every(rows)||s.hands[1].some(c=>c<0)||
     !Number.isInteger(s.stock)||!Number.isInteger(s.round)||typeof s.msg!=='string'||s.msg.length>140||
     (s.phase==='over'&&(typeof s.reason!=='string'||![-1,0,1].includes(s.winner))))return false;
   if(game==='gin')return rows(s.pile)&&s.pile.length<=1&&s.hands.every(h=>h.length<=11)&&pair(s.score);
   if(game==='fish')return Array.isArray(s.books)&&s.books.length===2&&s.books.every(b=>rows(b)&&b.every(n=>n>=1&&n<=13));
   if(game==='holdem')return pair(s.chips)&&pair(s.street)&&pair(s.paid)&&Number.isInteger(s.raise)&&rows(s.board)&&s.board.length<=5&&s.hands.every(h=>h.length===2);
   return rows(s.dealer)&&pair(s.chips)&&pair(s.bets)&&(s.phase!=='over'||pair(s.net));
 }
 if(api){
   api.on('state',s=>{
     if(!!s.connected===connected)return;
     connected=!!s.connected;
     if(!connected){
       if(room&&active()){peer='';events.status();return}
       const wasPlaying=active()||role==='offer'||inbox;
       clear();if(wasPlaying)events.ended('Your friend disconnected.');
     } else send('hello');
     events.status();
   });
   api.on('message',({from,data:d})=>{
     if(!connected||!from||!d||d.v!==1||typeof d.me!=='string'||d.me.length>40||d.me===me)return;
     if(peer&&from!==peer&&!(room&&d.me===other&&d.op==='hello'))return;
     if(d.op==='hello'||d.op==='here'){
       if(other&&d.me!==other){
         if(room&&active()){events.error('Waiting for your original partner. Leave the table to start over.');return}
         clear();events.ended('Your friend reopened Quilted Cards. Choose a new table.');
       }
       const fresh=!peer;peer=from;other=d.me;
       if(d.op==='hello')send('here');
       if(fresh){
         if(role==='host')send('table',{rev,s:Games.view(ref,1)});
         if(role==='guest')send(pending?'move':'sync',pending||{});
         events.status();
       }
       return;
     }
     if(peer!==from||d.me!==other||typeof d.m!=='string'||!/^[a-z0-9-]{1,40}$/.test(d.m))return;
     if(d.op==='offer'&&Games.games.slice(0,4).includes(d.g)){
       if(match===d.m||inbox?.m===d.m)return;
       if(active()||inbox||(role==='offer'&&me<other)){send('leave',{m:d.m});return}
       if(role==='offer')leave();
       inbox={m:d.m,g:d.g};events.offer(d.g,Games.rules(d.g,d.rules));return;
     }
     if(d.op==='leave'&&(match===d.m||inbox?.m===d.m)){
       leave();events.ended('Your friend left the table.');return;
     }
     if(!match||d.m!==match)return;
     if(d.op==='yes'&&role==='offer'){
       role='host';ref=Games.deal(game,null,false,offerRules);rev=0;present();
     }else if(d.op==='move'&&role==='host'){
       if(d.rev!==rev||!perform(1,d.a))send('table',{rev,s:Games.view(ref,1)});
     }else if(d.op==='table'&&role==='guest'&&Number.isSafeInteger(d.rev)&&d.rev>=rev&&valid(d.s)){
       if(d.rev===rev&&!pending)return;
       pending=null;rev=d.rev;guestView={...d.s,rules:Games.rules(game,d.s.rules)};checkpoint();events.play(guestView,1);
     }else if(d.op==='sync'&&role==='host')send('table',{rev,s:Games.view(ref,1)});
   });
   api.on('error',()=>{if(connected)events.error('The room is busy. Retrying…')});
   setInterval(()=>{
     if(!connected)return;
     if(!peer)send('hello');
     else if(role==='offer')send('offer',{g:game,rules:offerRules});
     else if(role==='guest'){
       if(rev===-1)send('yes');
       else if(pending)send('move',pending);
       else if(++seq%4===0)send('sync');
     }
   },1800);
 }
 return {invite,accept,leave,play,ready,active,session,checkpoint,waiting:()=>!!pending||(active()&&!ready())};
}
