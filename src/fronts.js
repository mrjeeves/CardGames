// Shared across the game tables and the standalone Spider game.
const CardFronts=(()=>{
  const names={patch:'Patchwork',garden:'Wildflowers',gingham:'Gingham',ivory:'Ivory Quilt',classic:'Classic'};
  function current(prefs,fallback){
    if(Object.hasOwn(names,prefs?.front))return prefs.front;
    if(typeof prefs?.quiltFaces==='boolean')return prefs.quiltFaces?'ivory':'classic';
    return fallback;
  }
  function apply(target,prefs){
    const key=prefs.front;
    target.dataset.front=key;
    target.classList.toggle('quilted-faces',key!=='classic');
    target.classList.toggle('embroidered',!['classic','ivory'].includes(key));
    target.classList.toggle('single-suit',!!prefs.singleSuit);
  }
  const sample=(s,small=false)=>'<span class="front-sample suit'+s+'">'+
    (small?'':'<b>A</b>')+Art.pip(s)+'</span>';
  function row(prefs){
    return '<button class="row" id="choose-front">Card front<span class="current-front">'+
      names[prefs.front]+sample(1,true)+'</span></button>';
  }
  function gallery(prefs){
    return '<div class="front-gallery">'+Object.entries(names).map(([key,label])=>
      '<button data-front="'+key+'" aria-pressed="'+(prefs.front===key)+'" aria-label="'+label+'">'+
        '<span class="front-pair" aria-hidden="true">'+sample(0)+sample(1)+'</span>'+
        '<span>'+label+'</span></button>').join('')+'</div>'+
        '<button type="button" id="single-suit" class="row" role="switch" aria-checked="'+!!prefs.singleSuit+'">'+
        'One large suit on 2–10<span class="switch"></span></button>';
  }
  function bind(prefs,$,$$,save,close){
    $('#single-suit').onclick=e=>{
      prefs.singleSuit=!prefs.singleSuit;
      e.currentTarget.setAttribute('aria-checked',prefs.singleSuit);
      save();
    };
    for(const b of $$('.front-gallery button'))b.onclick=()=>{
      prefs.front=b.dataset.front;
      save();close();
    };
  }
  return {current,apply,row,gallery,bind};
})();
