const fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const lib=read('src/games.js')+'\n'+read('src/art.js')+'\n'+read('src/illustrations.js');
(async()=>{
fs.mkdirSync('build',{recursive:true});
const name=JSON.parse(read('manifest.json')).name;
const icon=process.argv.includes('--redraw')
  ? await require('sharp')('assets/quilted-cards.png').resize(256,256).png({palette:true,colours:256,effort:9}).toBuffer()
  : fs.readFileSync('assets/icon.png');
fs.writeFileSync('build/'+name+'.png',icon);
const css=['style','table','lessons','settings'].map(n=>read('src/'+n+'.css')).join('\n');
const scripts=['klondike-book','solo','room','motion','fronts','spider/game','spider/catalog','spider/deals','spider/backs','spider/victory','spider/app','app','settings','lessons','actions'];
const js=lib+'\n'+scripts.map(n=>read('src/'+n+'.js')).join('\n');
new vm.Script(js);
const mime={woff2:'font/woff2',png:'image/png',webp:'image/webp',svg:'image/svg+xml'};
const inline=(p,ext)=>'data:'+mime[ext]+';base64,'+fs.readFileSync(p).toString('base64');
const html=read('src/index.html').replace('ICONDATA',icon.toString('base64')).replace('/*STYLES*/',()=>css).replace('/*SCRIPTS*/',()=>js)
 .replace('/*MATERIALS*/',()=>read('src/materials.css')+'\n'+read('src/fronts.css'))
 .replace('/*SPIDER_STYLES*/',()=>read('src/spider/style.css'))
 .replace('<!--SPIDER_TABLE-->',()=>read('src/spider/table.html'))
 .replace(/url\("?(assets\/[\w.-]+\.(svg|woff2|png|webp))"?\)/g,(_,p,ext)=>'url("'+inline(p,ext)+'")')
 .replace(/"(assets\/[\w.-]+\.(svg|webp))"/g,(_,p,ext)=>'"'+inline(p,ext)+'"')
 .replace('</head>',()=> '<!--'+['dm-sans','fraunces'].map(f=>read('assets/'+f+'-LICENSE.txt')).join('\n').replaceAll('--','- -')+'-->\n</head>');
fs.writeFileSync('build/'+name+'.html',html);if(!process.argv.includes('--check'))fs.writeFileSync('CardGames.html',html);console.log('Packed',Buffer.byteLength(html),'bytes');
})();
