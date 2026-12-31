const fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const lib=read('src/games.js')+'\n'+read('src/art.js')+'\n'+read('src/illustrations.js');
const icons=vm.runInNewContext(lib+'\nIllustrations;');
(async()=>{
 fs.mkdirSync('build',{recursive:true});
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512"><defs>
<radialGradient id="felt"><stop stop-color="#276350"/><stop offset="1" stop-color="#0c252a"/></radialGradient></defs>
<rect width="256" height="256" rx="55" fill="url(#felt)"/><rect x="12" y="12" width="232" height="232" rx="44" fill="none" stroke="#e1bd73" stroke-width="2"/>
<g transform="translate(-12 -7) scale(1.18)">${icons.card(89,110,-17,1,'K')}${icons.card(145,110,16,0,'A')}${icons.chips(96,170,4,'#b94136')}${icons.chips(140,176,2,'#156456')}${icons.star(43,65,10)}${icons.star(176,38,9)}</g></svg>`;
const icon=fs.existsSync('assets/icon.png')&&!process.argv.includes('--redraw')?fs.readFileSync('assets/icon.png'):await require('sharp')(Buffer.from(svg)).resize(256).png().toBuffer();
fs.writeFileSync('build/Card Games.png',icon);
const css=['style','table','lessons','settings'].map(n=>read('src/'+n+'.css')).join('\n');
const scripts=['klondike-book','solo','room','motion','spider/game','spider/catalog','spider/deals','spider/backs','spider/victory','spider/app','app','settings','lessons','actions'];
const js=lib+'\n'+scripts.map(n=>read('src/'+n+'.js')).join('\n');
new vm.Script(js);
const mime={woff2:'font/woff2',png:'image/png',webp:'image/webp',svg:'image/svg+xml'};
const inline=(p,ext)=>'data:'+mime[ext]+';base64,'+fs.readFileSync(p).toString('base64');
const html=read('src/index.html').replace('ICONDATA',icon.toString('base64')).replace('/*STYLES*/',()=>css).replace('/*SCRIPTS*/',()=>js)
 .replace('/*MATERIALS*/',()=>read('src/materials.css'))
 .replace('/*SPIDER_STYLES*/',()=>read('src/spider/style.css'))
 .replace('<!--SPIDER_TABLE-->',()=>read('src/spider/table.html'))
 .replace(/url\("?(assets\/[\w.-]+\.(svg|woff2|png|webp))"?\)/g,(_,p,ext)=>'url("'+inline(p,ext)+'")')
 .replace(/"(assets\/[\w.-]+\.(svg|webp))"/g,(_,p,ext)=>'"'+inline(p,ext)+'"')
 .replace('</head>',()=> '<!--'+['dm-sans','fraunces'].map(f=>read('assets/'+f+'-LICENSE.txt')).join('\n').replaceAll('--','- -')+'-->\n</head>');
fs.writeFileSync('build/Card Games.html',html);if(!process.argv.includes('--check'))fs.writeFileSync('CardGames.html',html);console.log('Packed',Buffer.byteLength(html),'bytes');
})();
