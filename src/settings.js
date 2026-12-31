// A deal keeps its own rules. Controls and display preferences can change mid-hand.
const settings=read('options')||{};
const defaults={motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,colors:false,large:false,
  autoTap:true,left:false,score:false,finish:false,pace:850,easy:false,sort:'Melds',confirmAsk:false};
const option=k=>settings[k]??defaults[k];
const nextRules=g=>G.rules(g,settings[g]);
const currentRules=()=>G.rules(kind,table?.rules|| (kind==='klondike'?{winnable:false}:null));
const matchFields={
 klondike:[['draw','Draw',['One','Three']],['limit','Stock passes',['Unlimited','1','3']],['winnable','Winnable only']],
 holdem:[['stack','Starting chips'],['blind','Blinds',['5 / 10','10 / 20','25 / 50']]],
 blackjack:[['stack','Starting chips'],['soft','Dealer on soft 17',['Stand','Hit']],['double','Double down',['Any two','9–11 only']]],
 gin:[['target','Play to'],['knock','Knock limit',['10','5','Gin only']]],
 fish:[['hand','Cards per hand'],['bonus','Extra turn on a lucky draw']]
};
function summary(g,r){
 switch(g){
 case 'klondike':return 'Draw '+r.draw+' · '+(r.limit?r.limit+(r.limit===1?' pass':' passes'):'Unlimited passes')+(r.winnable?' · Winnable':'');
 case 'holdem':return r.stack+' chips · Blinds '+r.blind/2+' / '+r.blind;
 case 'blackjack':return r.stack+' chips · '+(r.soft?'Hit':'Stand')+' on soft 17 · Double '+(r.double?'on 9–11':'on any two');
 case 'fish':return r.hand+' cards · '+(r.bonus?'Lucky draws play again':'Turn ends after drawing');
 case 'gin':return r.target+' points · '+(r.knock?'Knock at '+r.knock+' or less':'Gin only');
 }
}
function applyDisplay(){
 app.classList.toggle('large',option('large'));
 app.classList.toggle('colorful',option('colors'));
 app.classList.toggle('still',!option('motion'));
}
const controls={
 klondike:[['autoTap','Tap to move'],['left','Stock on right'],['score','Show score'],['finish','Auto-finish']],
 gin:[['sort','Sort hand',['Melds','Suit','Rank']]],
 fish:[['confirmAsk','Confirm before asking']]
};
let fields=[];
function settingRow([key,label,labels,values],rule=false){
 const items=values||(rule?G.variants[kind][key]:labels)||[true,false];
 const value=rule?nextRules(kind)[key]:key==='sound'?!muted:option(key);
 const index=fields.push({key,rule,items})-1;
 const action='data-act="choose-'+index+'"';
 const buttons=labels||typeof items[0]!=='boolean'?items.map((item,i)=>
   '<button '+action+' data-index="'+i+'" aria-pressed="'+(item===value)+'">'+(labels?.[i]??item)+'</button>').join(''):
   '<button '+action+' class="switch" role="switch" aria-label="'+label+'" aria-checked="'+value+'" data-index="'+items.indexOf(!value)+'"></button>';
 return '<div class="setting"><span>'+label+'</span><div role="group" aria-label="'+label+'">'+buttons+'</div></div>';
}
function optionsPanel(){
 clearTimeout(timer);auto=false;
 const live=mode==='link',playing=screen!=='lobby',solo=kind==='klondike';
 fields=[];
 const group=(title,html)=>'<section><h3>'+title+'</h3>'+html+'</section>';
 const rulesPart=live?'':matchFields[kind].map(f=>settingRow(f,true)).join('');
 const current=playing?'<p class="summary">'+summary(kind,currentRules())+(solo&&table.number?' · Deal '+table.number:'')+'</p>':'';
 const gameplay=[...(controls[kind]||[])];
 if(!live&&['fish','gin','holdem'].includes(kind))gameplay.push(['easy','Computer',['Relaxed','Regular'],[true,false]],['pace','Pace',['Quick','Normal','Slow'],[420,850,1500]]);
 const display=[['large','Large print'],['colors','Four-color suits'],['motion','Animations'],['sound','Sound effects']];
 const left=live?group('Table rules',current):group(playing?'Next game':'Game rules',rulesPart)+(playing?group('Playing now',current):'');
 const right=group('Cards & sound',display.map(f=>settingRow(f)).join(''));
 const actions=(solo&&playing&&table.initial?btn('restartK','Restart'):'')+
    (playing&&!live?btn('newK',solo?'New deal':'New game'):'')+btn('doneOptions','Done','gold');
 popup('preferences',names[kind],'<div class="panes"><div>'+left+'</div><div>'+
    (gameplay.length?group('Controls',gameplay.map(f=>settingRow(f)).join('')):'')+right+
    '</div></div><div class="actions">'+actions+'</div>');
}
function setOption(index,n){
 const {key,rule,items}=fields[index],value=items[n];
 if(rule)settings[kind]={...nextRules(kind),[key]:value};
 else if(key==='sound'){muted=!value;save('mute',muted);tick()}
 else settings[key]=value;
 save('options',settings);
 const top=dlg.scrollTop;
 optionsPanel();
 dlg.scrollTop=top;
 dlg.querySelector('[data-act="choose-'+index+'"][data-index="'+n+'"]')?.focus({preventScroll:true});
}
function doneOptions(){
 if(screen==='lobby')return pick(kind);
 close();selected=null;marked=null;draw();schedule();
}
