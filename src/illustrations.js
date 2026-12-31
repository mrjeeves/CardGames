// Small etched illustrations for the six tables, drawn in a common 240 × 150 frame.
const Illustrations=(()=>{
 const gold='#efcb82',ivory='#fff5d8',red='#c53340',ink='#112a37';
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const star=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0-11Q1-1 8 0Q1 1 0 11Q-1 1-8 0Q-1-1 0-11" fill="#ffe4a2"/>`;
 const pip=(s,x,y,w)=>`<path d="${Art.paths[s]}" transform="translate(${x-w/2} ${y-w/2}) scale(${w/100})" fill="${s%2?red:ink}"/>`;
 function card(x,y,a,s,r){
  return `<g transform="translate(${x} ${y}) rotate(${a})">
   <rect x="-37" y="-47" width="74" height="105" rx="7" fill="#091622" opacity=".5"/>
   <rect x="-37" y="-52" width="74" height="104" rx="7" stroke="#ffe6ac" stroke-width="1.5" fill="${ivory}"/>
   <rect x="-33" y="-48" width="66" height="96" rx="4" fill="none" stroke="#9c6f323b"/>
   ${repeat(2,i=>`<g transform="rotate(${i*180})"><text x="-29" y="-28" fill="${s%2?red:ink}" font-family="Georgia,serif" font-size="20" font-weight="bold">${r}</text>${pip(s,-21,-18,13)}</g>`)}
   ${pip(s,0,1,44)}${star(0,0,8)}</g>`;
 }
 function chips(x,y,n,col){
  return `<g transform="translate(${x} ${y})"><ellipse cy="4" rx="25" ry="9" fill="#071b27" opacity=".35"/>
  ${repeat(n,i=>`<g transform="translate(0 ${-i*5})">
    <path d="M-23 -5h46v5a23 7 0 0 1-46 0z" stroke="#151c28" fill="${col}"/>
    <path d="M-19-2v5M-7 0v6M7 0v6M19-2v5" stroke="${ivory}" stroke-width="4"/>
    <ellipse cy="-5" rx="23" ry="7.5" fill="${col}" stroke="#17252b"/>
   </g>`)}
   <g transform="translate(0 ${-n*5}) scale(1 .33)"><circle r="20.5" stroke="${ivory}" stroke-dasharray="7 9.1" stroke-width="5" fill="none"/>
   <circle r="15" fill="none" stroke="${gold}" stroke-width="1.5"/>${star(0,0,12)}</g></g>`;
 }
 const pictures={
  spider:()=>`<g stroke="#f6d68b" stroke-width="1.1" fill="none" opacity=".62">
    ${repeat(12,i=>'<path d="M120 76V8" transform="rotate('+i*30+' 120 76)"/>')}
    ${[32,48,65].map(r=>repeat(12,i=>'<path transform="translate(120 76) rotate('+i*30+') scale('+r/100+')" d="M0 -100Q19 -80 50 -86.6" stroke-width="2"/>')).join('')}
    </g>${card(72,83,-19,0,'K')}${card(168,83,19,0,'J')}
    <rect x="81" y="17" width="78" height="112" rx="8" fill="#112031" stroke="#ffe2a6" stroke-width="2"/>
    <rect x="86" y="22" width="68" height="102" rx="5" fill="none" stroke="#e9c378"/>
    <image href="assets/spider.svg" x="88" y="40" width="64" height="64"/>
    ${star(120,31,6)}${star(120,115,6)}`,
  holdem:()=>card(90,73,-18,1,'K')+card(141,69,11,0,'A')+chips(65,129,4,'#17685d')+chips(99,137,2,'#ae3240')+chips(178,126,6,'#aa343b')+chips(151,137,3,'#d39338'),
  blackjack:()=>card(96,73,-13,0,'J')+card(143,73,15,1,'A')+chips(178,131,3,'#21756a')+`<g transform="translate(67 105) rotate(-12)"><circle r="32" cy="4" fill="#6e321c"/><circle r="32" fill="#f8c469" stroke="#fff1ad" stroke-width="2"/><circle r="28" fill="#a9612b" stroke="#fbeaaa" stroke-width="3" stroke-dasharray="4 6"/><circle r="23" fill="#fee196" stroke="#f9cb6d"/><text text-anchor="middle" y="10" font-size="30" font-family="Georgia,serif" font-weight="bold" fill="#874422">21</text></g>`,
  gin:()=>`<g transform="translate(24 3)">
   <path d="M58 108L15 25l59-14 25 91" fill="#10213f" opacity=".3"/>
   ${card(62,73,-20,3,'7')}${card(105,73,-4,3,'8')}
   <g stroke-linejoin="round">
   <path d="M145 30L116 4" stroke="#fae7be" stroke-width="3"/>
   <circle cx="159" cy="38" r="25" fill="#ffbd4d" stroke="#ffdf82" stroke-width="2"/>
   <circle cx="159" cy="38" r="21" fill="#ee862f" stroke="#fff2b3" stroke-width="2"/>
   ${repeat(8,i=>`<path d="M159 38v20" stroke="#fff0a4" stroke-width="1.6" transform="rotate(${i*45} 159 38)"/>`)}
   <path d="M75 39H185L130 94Z" fill="#a2d9d6" fill-opacity=".65" stroke="#ffffe0" stroke-width="3"/>
   <path d="M90 50H170L130 90Z" fill="#de7946"/><path d="M90 50H170L130 84Z" fill="#efa852"/>
   <path d="M105 52L127 76M131 94v36M106 133Q131 126 156 133Z" stroke="#fff4d4" stroke-width="4" fill="none" stroke-linecap="round"/>
   <path d="M126 61L92 14" stroke="#344c38" stroke-width="3"/><ellipse cx="116" cy="46" rx="8" ry="12" transform="rotate(-40 116 46)" fill="#688634" stroke="#e2bf61" stroke-width="2"/>
   </g></g>`,
  fish:()=>`<g stroke="#ffdd8d" stroke-linejoin="round">
    <path d="M75 85Q51 56 28 66Q53 79 41 111Q67 108 75 85M104 43Q91 18 124 13L151 35M102 90Q96 123 136 108L154 84" fill="#d86632" stroke-width="2"/>
    <path d="M66 86Q129-10 201 51L186 62L199 64C168 102 114 111 66 86" fill="#f28b37" stroke-width="2.5"/>
    <path d="M67 86Q133 100 196 64Q165 106 67 86" fill="#ffdb83" stroke="none"/>
    <path d="M69 85Q127 0 193 45Q140 15 69 85" fill="#ffdf8f" stroke="none"/>
    <path d="M154 30Q134 72 166 86" stroke-width="3" fill="none"/>
    ${repeat(4,i=>repeat(3,j=>`<path d="M${86+i*14+j*5} ${74-i*7+j*10}q8 12 14-3" fill="none" stroke-width="1.6"/>`))}
    <path d="M143 74Q127 98 109 92Q121 68 143 74" fill="#ba4f2a"/>
    <circle cx="171" cy="49" r="7" fill="#153742" stroke-width="3"/><circle cx="173" cy="47" r="2" fill="white"/>
    </g><g stroke="#93e5d1" fill="none" stroke-width="2">
    <circle cx="193" cy="25" r="5"/><circle cx="209" cy="12" r="3"/>
    ${repeat(3,i=>`<path d="M${30+i*15} ${111+i*11}q15 -10 30 0t30 0t30 0t30 0${i===0?'t30 0t30 0':i===1?'t30 0':''}" opacity="${.86-i*.17}"/>`)}</g>`,
  klondike:()=>`<circle cx="132" cy="63" r="51" fill="#f9ca79"/>
    ${repeat(7,i=>`<path d="M79 ${53+i*7}h107" stroke="#ff9257" stroke-width="${1+i*.65}"/>`)}
    <path d="M15 109L66 53L85 68L114 21L149 71L168 46L224 110Z" fill="#86afc3"/>
    <path d="M15 109L66 53L42 95L88 68L114 21L106 70L83 106L139 75L168 46L163 75L224 110Z" fill="#305477"/>
    <path d="M79 77L114 21L149 71L119 49L121 68L106 54L99 72L97 62ZM43 80L66 53L85 68L66 62L64 71L60 67ZM150 69L168 46L192 74L171 59L166 65L164 61Z" fill="#fffae1"/>
    <path d="M19 105Q76 81 121 102Q175 73 222 108L176 132L67 132Z" fill="#173650"/>
    <path d="M138 96Q107 105 140 110T131 122T148 134H92Q95 125 120 121T123 112Q102 106 138 96" fill="#eba456"/>
    ${[39,56,74,184,204,165].map((x,i)=>`<path transform="translate(${x} ${i%3===1?56:74}) scale(${i%3===1?1:.8})" d="M0 0L-13 31L-7 28L-18 48L-11 44L-21 65H21L11 44L18 48L7 28L13 31Z" fill="#0d243a"/>`).join('')}`
 };
 function art(g){
   const lines=repeat(44,i=>`<path d="M120 15V-39" stroke="#ffe6a2" stroke-width="${i%2?1:2}" opacity=".19" transform="rotate(${i*360/44} 120 78)"/>`);
   return `<svg class="scene" aria-hidden="true" viewBox="0 0 240 150"><g>${lines}<circle cx="120" cy="76" r="66" stroke="#f9df99" stroke-opacity=".25" fill="none"/>${pictures[g]()}${star(35,37,10)}${star(203,93,8)}${star(20,81,4)}${star(190,17,5)}${star(221,50,5)}</g></svg>`;
 }
 return {art,card,star,chips};
})();
if(typeof module!=='undefined')module.exports=Illustrations;
