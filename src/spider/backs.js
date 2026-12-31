/* All designs share one aspect ratio. Compose them lazily and cache each URL. */
const Backs=(()=>{
  const gold='#ffda88', cream='#fff3d6';
  const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const rotate=(count,shape)=>repeat(count,i=>`<g transform="rotate(${360*i/count})">${shape}</g>`);
  const use=(id,x=0,y=0,scale=1,angle=0)=>`<use href="#${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;
  const star=(x,y,r,fill=gold,n=5)=>`<polygon points="${Array.from({length:n*2},(_,i)=>{
    const a=i*Math.PI/n,d=i%2?r*.42:r;
    return [(x+d*Math.sin(a)).toFixed(1),(y-d*Math.cos(a)).toFixed(1)].join(',');
  }).join(' ')}" fill="${fill}"/>`;
  const spark=(x,y,r,fill=cream)=>`<path fill="${fill}" transform="translate(${x} ${y}) scale(${r})" d="M0-1 .2-.2 1 0 .2 .2 0 1-.2 .2-1 0-.2-.2Z"/>`;
  const pattern=(w,h,content)=>`<pattern id="tile" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${content}</pattern>`;
  const field='<rect width="140" height="194" fill="url(#tile)"/>';
  const frame=(color=gold)=>`<g fill="none" stroke="${color}"><rect x="4" y="4" width="132" height="186" rx="7" stroke-width="1.8"/><rect x="8" y="8" width="124" height="178" rx="5" stroke-width=".8"/></g>`;
  const card=(base,defs,paint,border=gold)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 194" preserveAspectRatio="none"><defs>${defs}</defs><rect width="140" height="194" fill="${base}"/>${paint}${border?frame(border):''}</svg>`;
  const mirror=s=>s+'<g transform="rotate(180 70 97)">'+s+'</g>';
  const stars=repeat(48,i=>spark(10+(i*37)%121,10+(i*19+i*i*3)%158,1.2+i%4, i%3?cream:gold));
  const snowflake='<g id="flake" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+
    rotate(6,'<path d="M0 0V-43M-6-37 0-31 6-37M-10-31 0-21 10-31M0-21 8-14 0 0M0-12 6-10"/><circle cy="-45" r="2" fill="currentColor"/>')+'</g>';
  const leaf='<g id="leaf"><path d="M0 0Q-16-11 0-24Q17-10 0 0" fill="#4a8564"/><path d="M0 0 0-18" stroke="#a6bf72" stroke-width="1.7"/></g>';
  const quilts={
    bunny:{name:'Bunny',file:"assets/quilt-bunny.webp"},
    bee:{name:'Honeybee',file:"assets/quilt-bee.webp"},
    kitten:{name:'Kitten',file:"assets/quilt-kitten.webp"},
    berries:{name:'Berries',file:"assets/quilt-berries.webp"},
    owl:{name:'Night Owl',file:"assets/quilt-owl.webp"},
    duck:{name:'Duckling',file:"assets/quilt-duck.webp"},
    bouquet:{name:'Rosebuds',file:"assets/quilt-bouquet.webp"},
    fox:{name:'Little Fox',file:"assets/quilt-fox.webp"},
    caps:{name:'Toadstools',file:"assets/quilt-caps.webp"},
    bluebird:{name:'Bluebird',file:"assets/quilt-bluebird.webp"},
    teddy:{name:'Teddy Bear',file:"assets/quilt-teddy.webp"},
    sewing:{name:'Sewing',file:"assets/quilt-sewing.webp"}
  };
  const classics={
    royal:{name:'Royal Blue'},
    heart:{name:'Hearts',draw:()=>card('#a11c37',
      '<path id="heart" d="M0 22C-4 12-26 4-26-10C-26-24-6-28 0-14C6-28 26-24 26-10C26 4 4 12 0 22Z"/>'+
      pattern(28,28,'<path d="M0 14 14 0 28 14 14 28Z" fill="#b72742" stroke="#ffc394" stroke-width="1.3"/><g fill="#ffe9be">'+use('heart',14,14,.255)+'</g>'+spark(0,0,5)),
      field+'<g transform="translate(70 97)">'+rotate(24,'<ellipse cy="-35" rx="7" ry="10" fill="#eee1bb" stroke="#9b2037"/>')+
      '<circle r="37" fill="#821432" stroke="#ffdb91" stroke-width="3"/><circle r="32" fill="none" stroke="#ffdb91" stroke-dasharray="2 3" stroke-width="2"/><use href="#heart" fill="#ffdc96"/>'+
      '<g fill="#be2441">'+use('heart',0,-2,.83)+spark(0,0,9)+'</g></g>',cream)},
    rose:{name:'Rose Garden',draw:()=>card('#ffeecf',
      leaf+'<g id="rose">'+use('leaf',0,0,1,51)+use('leaf',0,0,1,-58)+use('leaf',0,0,1,174)+
      '<g fill="#d9475d">'+rotate(5,'<ellipse cy="-6" rx="10" ry="9" stroke="#f89a8a" stroke-width="1.7"/>')+
      '<circle r="10" fill="#ad264b"/><path d="M-9-2Q1-13 8-3Q-5-7-4 6Q-8 3-9-2M9 0Q10 10-3 9Q6 6 4 0" fill="#ff998c"/><circle r="3" fill="#f9bd76"/></g></g>'+
      pattern(56,64,use('rose',15,14,.86,10)+use('rose',43,46,.89,185)+use('leaf',38,23,.55,60)+use('leaf',16,48,.6,-80)+spark(11,35,4,'#bc8839')+spark(41,7,4,'#bc8839')),
      field+'<ellipse cx="70" cy="97" rx="45" ry="51" fill="#fff0d6" stroke="#bb8444" stroke-width="2"/>'+
      repeat(14,i=>use('leaf',70+33*Math.sin(i*.449),97-38*Math.cos(i*.449),.85,i*25.71+69))+
      use('rose',58,81,1.16,320)+use('rose',84,111,1.15,170)+use('rose',68,97,1.48,30),'#ad793f')},
    iris:{name:'Butterfly',draw:()=>card('#4a2d77',
      pattern(35,38,'<path d="M0 0Q0 19 17.5 19T35 38M0 38Q0 19 17.5 19T35 0" fill="none" stroke="#9972ba" stroke-width="1.8"/>'+spark(17.5,7,5,'#f4d39c')+spark(2,25,3,'#ebbeff'))+
      '<g id="wing" stroke="#ffdc91" stroke-width="1.6"><path d="M0 0C-4-28-53-54-53-37Q-54-8-34 0Q-48 20-24 35Q-7 41 0 0" fill="#26194a"/>'+
      '<path d="M-4-2Q-12-21-42-36Q-40-16-4-2M-6 3Q-25-1-32-9Q-22-11-6 3M-5 6Q-10 26-23 29Q-41 13-25 6Z" fill="#c891ee"/>'+
      '<circle cx="-21" cy="16" r="7" fill="#623990"/><circle cx="-21" cy="16" r="2.5" fill="#fff2b9"/><path d="M-2-6Q-2-25-13-28" fill="none"/></g>',
      field+'<circle cx="70" cy="97" r="54" fill="#704491" stroke="#dfb981" stroke-width="2"/>'+
      '<g transform="translate(70 98)"><use href="#wing"/><use href="#wing" transform="scale(-1 1)"/><ellipse rx="3" ry="19" fill="#ffda88"/></g>'+spark(70,34,8)+spark(70,160,8))},
    flower:{name:'Sunflowers',draw:()=>card('#16525a',
      leaf+'<g id="sunflower">'+rotate(13,'<ellipse cy="-19" rx="6" ry="13" fill="#ffcf44" stroke="#cc7216" stroke-width="1.3"/>')+
      '<circle r="14" fill="#753818" stroke="#ffe079" stroke-width="2"/>'+rotate(10,'<circle cy="-9" r="1.5" fill="#ffb53a"/>')+'<circle r="5" fill="#442923"/></g>'+
      pattern(48,48,use('leaf',12,13,.75,65)+use('leaf',34,34,.86,250)+use('sunflower',12,12,.42)+use('sunflower',36,36,.42)+spark(37,11,4)+spark(11,37,4)),
      field+'<circle cx="70" cy="97" r="52" fill="#0a484a" stroke="#c1cc77" stroke-width="2"/>'+use('sunflower',70,97,1.47))},
    moon:{name:'Moonlight',draw:()=>card('url(#night)',
      '<linearGradient id="night" x2="0" y2="1"><stop stop-color="#161c49"/><stop offset=".6" stop-color="#514779"/><stop offset="1" stop-color="#de8990"/></linearGradient>',
      stars+mirror(spark(23,16,7)+spark(68,15,5)+spark(115,18,8))+
      '<path d="M89 43A39 39 0 1 0 108 101A38 38 0 0 1 89 43" fill="#ffe5a1"/>'+star(86,69,14)+spark(99,51,5)+
      '<path d="M0 130 32 115 71 149 115 108 140 124V194H0" fill="#494270"/><path d="M0 128Q75 169 140 130V194H0" fill="#292d59"/>'+
      repeat(13,i=>`<path d="M-9 0-2-18H-6L0-39 6-18H2L9 0Z" transform="translate(${i*12} ${172-i%3*5}) scale(1 ${.6+i%4*.21})" fill="#131b3b"/>`)+
      '<path d="M0 159Q65 170 140 159V194H0" fill="#131b3b"/>')},
    wave:{name:'Seaside',draw:()=>card('#328f9d',
      '<g id="wave" stroke="#fff1cc" fill="#1b7d91" stroke-width="1.8">'+[28,22,16,10,4].map(r=>`<circle r="${r}"/>`).join('')+'</g>'+
      '<g id="row">'+repeat(5,i=>use('wave',i*56-28,0))+'</g>',
      '<circle cx="69" cy="76" r="41" fill="#feb34d" stroke="#ffdf9b" stroke-width="3"/>'+
      repeat(6,i=>use('row',i%2?0:28,112+i*17))+
      '<path d="M24 47q9-4 16 4q6-10 17-10M70 62q8-4 14 3q6-8 15-8M91 36q6-3 10 3q5-6 11-6" fill="none" stroke="#154461" stroke-width="3.4"/>'+
      '<path d="M8 16q12-10 24 0t24 0t24 0t24 0t26 0" fill="none" stroke="#fff2c4" stroke-width="3"/>',cream)},
    deco:{name:'Art Deco',draw:()=>card('#181d25',
      '<g id="fan" fill="#171c22" stroke="#dbaa53" stroke-width="1.5"><path d="M0 0-18-18Q0-43 18-18Z"/><path d="M0 0-9-26M0 0V-30M0 0 9-26"/></g>',
      repeat(12,j=>repeat(5,i=>use('fan',i*36-(j%2)*18,17+j*18)))+
      '<path d="M70 30 121 97 70 164 19 97Z" fill="#111922" stroke="#f8d68d" stroke-width="3"/><g transform="translate(70 97)">'+
      rotate(16,'<path d="M0-37-2-13 2-13Z" fill="#eab866"/>')+
      '<circle r="14" fill="#191d22" stroke="#ffdb88" stroke-width="2"/>'+spark(0,0,11,gold)+'</g>')},
    plaid:{name:'Tartan',draw:()=>card('#a5272b',
      '<g id="band"><path fill="#112a2e" opacity=".78" d="M0 8H48V32H0Z"/><path stroke="#3a7649" stroke-width="8" d="M0 20H48"/><path stroke="#121e26" stroke-width="2" d="M0 5H48M0 35H48"/><path stroke="#fae099" stroke-width="1.7" d="M0 41H48"/></g>'+
      pattern(48,48,'<use href="#band"/><use href="#band" transform="translate(48 0) rotate(90)" opacity=".72"/>'+
      '<path d="M0 0H48V48H0Z" stroke="#f2d68d" stroke-width=".8" fill="none"/>'),field)},
    snow:{name:'Snowfall',draw:()=>card('#3575a5',
      snowflake+pattern(48,48,'<g color="#a4dcf4">'+use('flake',12,12,.29)+use('flake',36,36,.29)+'</g>'+spark(36,12,4)+spark(12,36,5)),
      field+'<circle cx="70" cy="97" r="53" fill="#225984" stroke="#c8ecff" stroke-width="2"/><g color="#f3fcff">'+use('flake',70,97,1)+
      '</g><circle cx="70" cy="97" r="6" fill="#b8e8f9" stroke="white" stroke-width="2"/>','#effaff')},
    holly:{name:'Holly',draw:()=>card('#0e4a37',
      '<g id="sprig"><path d="M0 0Q1-12-10-11Q-6-18-13-24Q-2-23 0-33Q2-23 13-24Q6-18 10-11Q-1-12 0 0Z" fill="#489258" stroke="#b2c567" stroke-width="1.4"/><path d="M0 0V-27" stroke="#bbcd68" stroke-width="1.6"/></g>'+
      '<g id="holly">'+use('sprig',0,0,1,-70)+use('sprig',0,0,1,65)+
      '<g fill="#e13a3c" stroke="#871420"><circle cx="-6" r="6"/><circle cx="6" r="6"/><circle cy="-9" r="6"/></g><path d="M-9-2h3M3-2h3M-3-11h3" stroke="#ffc997" stroke-width="2"/></g>'+
      pattern(46,36,use('holly',23,24,.69)+spark(3,15,4,gold)),
      field+'<path d="M70 4V80" stroke="#ffe586" stroke-width="3"/><rect x="61" y="60" width="18" height="14" rx="3" fill="#ffd16f"/><circle cx="70" cy="106" r="39" fill="#ac1830" stroke="#ffdc85" stroke-width="3"/>'+
      '<path d="M43 94Q69 106 97 94M43 118Q69 106 97 118" fill="none" stroke="#e45a4d" stroke-width="5"/>'+
      star(70,106,29)+star(70,106,15,'#be2636')+use('holly',70,62,.95))},
    tree:{name:'Christmas',draw:()=>card('#a51e31',
      snowflake+pattern(24,24,spark(12,12,4,'#ec8070')+'<circle r="2.5" fill="#ffe3bf"/>'),
      field+mirror('<g color="#fff4d5">'+repeat(5,i=>use('flake',20+i*25,19,.217))+'</g><path d="M9 35H131M9 39H131" stroke="#fbc777" stroke-width="2"/>')+
      '<rect x="65" y="122" width="10" height="19" fill="#f3c76c"/><path d="M70 53 47 85 56 83 36 108 49 106 24 135Q70 128 116 135L91 106 104 108 84 83 93 85Z" fill="#126048" stroke="#fbe8bb" stroke-width="3" stroke-linejoin="round"/>'+
      '<path d="M50 84Q72 87 86 73M41 107Q67 108 94 96M36 129Q75 127 103 117" fill="none" stroke="#f7d474" stroke-width="3.4"/>'+
      [[58,94],[73,116],[91,112],[50,120],[76,78]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.4" stroke="#ffce80" fill="#ef4540"/>`).join('')+
      star(70,58,16)+spark(30,83,7)+spark(106,74,6)+spark(110,100,6),cream)}
  };
  const designs={...quilts,...classics};
  const collections={Quilts:Object.keys(quilts),Classics:Object.keys(classics)};
  function url(key){
    const item=designs[key];
    if(item?.file) return item.url ||= 'url("'+item.file+'")';
    if(!item?.draw) return 'var(--royal)';
    return item.url ||= 'url("data:image/svg+xml,'+encodeURIComponent(item.draw())+'")';
  }
  return {collections,names:Object.fromEntries(Object.entries(designs).map(([key,item])=>[key,item.name])),url};
})();
