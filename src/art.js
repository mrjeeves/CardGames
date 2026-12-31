/* Original vector court cards. Each portrait repeats at the opposite end. */
const Art = (() => {
  const paths = [
    'M50 2C42 19 6 38 6 61A22 22 0 0 0 46 73Q45 89 33 97H67Q55 89 54 73A22 22 0 0 0 94 61C94 38 58 19 50 2Z',
    'M50 94C43 80 4 58 4 31C4 4 35-2 50 22C65-2 96 4 96 31C96 58 57 80 50 94Z',
    'M39 44A22 22 0 1 1 61 44A23 23 0 1 1 54 74Q56 92 68 97H32Q44 92 46 74A23 23 0 1 1 39 44Z',
    'M50 1Q61 22 88 50Q61 78 50 99Q39 78 12 50Q39 22 50 1Z'
  ];
  const pip = (s, cls='') => '<svg class="pip '+cls+'" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="'+paths[s]+'"/></svg>';
  function court(r,s) {
    const queen = r===12, jack = r===11;
    const red = s%2, gold='#efb23e', dark='#18283a', accent=red?'#c2333c':'#254c75',
      contrast=red?'#254c75':'#c2333c', light='#fff5de', skin='#ffe8c6';
    const jewel = (x,y) => `<path d="M${x} ${y-4}l4 4-4 4-4-4Z" fill="${contrast}"/>`;
    const hair = queen ? '#db8428' : jack ? '#8a4332' : dark;
    let top = `
      <path d="M2 79Q9 68 34 68L73 60Q104 62 118 83V112L2 83Z" fill="${accent}"/>
      <path d="M32 54 64 48 73 75 47 89 29 71Z" fill="${skin}"/>
      <path fill="${hair}" d="M25 28Q9 38 16 53Q17 63 9 65Q14 74 27 67L31 39Z"/>
      <path d="M27 27Q24 32 25 41L19 49 25 51Q24 54 26 55Q23 65 35 64L52 59Q63 50 57 27Z" fill="${skin}"/>
      <path d="M26 39q6-6 14 0-8-3-14 0m1 3q5-2 10 1-7 1-10-1" fill="${dark}" stroke-width="1.3"/>
      <circle cx="30" cy="42" r="1.5"/>
      <path d="M25 54q5-3 10 0-5 4-10 0" fill="${contrast}" stroke-width="1"/>
      <path d="M43 28Q46 48 54 43C51 52 47 55 46 64Q50 78 69 77Q84 80 91 68C73 66 88 57 78 42Q80 29 69 23Z" fill="${hair}"/>
      <path d="M52 29Q56 35 62 36Q73 45 63 58T73 73M60 26Q66 30 72 38Q78 48 71 58T81 71M58 48Q48 58 57 67" fill="none" stroke="${gold}" stroke-width="2"/>
      <path d="M48 43Q53 37 55 44L49 51" fill="${skin}"/>
      <circle cx="50" cy="52" r="3.5" fill="${gold}"/>
      <path d="M3 81 22 65 45 83 69 69 106 105Z" fill="${accent}"/>
      <path d="M10 77 24 65 44 80 64 69 74 78 53 94Z" fill="${light}"/>
      <path d="M14 75 22 70 46 87 68 74 74 82 57 97Z" fill="${gold}"/>
      <path d="M74 73 103 69 109 105 69 97 51 92Z" fill="${contrast}"/>
      <path d="M83 71 69 98M92 74 79 102M101 73 90 102" stroke="${gold}" stroke-width="5"/>
      <path d="M89 100 91 73Q106 63 118 83V111Z" fill="${accent}"/>`;
    if (jack) {
      top += `<path d="M24 28Q5 19 18 14Q44-1 69 12T78 36Z" fill="${accent}"/>
       <path d="M48 23Q73-11 93 6Q76 8 73 22Z" fill="${contrast}"/>`;
    } else {
      top += `<path d="M23 29 14 8 33 18 32 5 47 16 54 4 61 17 76 6 72 21 87 12 74 34Z" fill="${gold}"/>
      <path d="M27 24 33 23 41 24 52 20 64 24 74 24" stroke="${light}" stroke-width="3" fill="none"/>
      ${jewel(54,14)}`;
    }
    top += `<path d="M21 22Q51 19 79 29L75 37Q53 29 23 31Z" fill="${gold}"/>
      ${jewel(32,26)}${jewel(49,27)}${jewel(66,30)}`;
    if (!queen && !jack) top += `<path d="M45 46Q39 54 35 53L26 51 20 56 30 56 24 61Q19 78 41 86Q38 80 50 75Q58 69 51 58L49 47Z" fill="${dark}"/>
      <path d="M30 62q-5 10 8 18M45 57q6 13-7 17M35 62q-2 6 3 9M30 54 40 58" stroke="${gold}" stroke-width="2" fill="none"/>`;
    if (queen) {
      top += `<path d="M103 94 98 47M100 65Q84 64 84 52Q96 52 100 65ZM101 72Q102 58 114 58Q112 71 101 72Z" fill="#557453"/>
        <path d="M90 42C79 33 88 25 95 31C96 19 109 24 105 34C118 32 115 45 107 44C111 56 99 56 98 49C89 58 81 45 90 42Z" fill="${accent}"/>
        <circle cx="99" cy="40" r="6" fill="${gold}"/>
        <path d="M15 34 6 59 9 64 18 49M62 70 71 65 78 71 67 76Z" fill="${light}"/>`;
    } else {
      top += `<path d="M96 92V23L102 6 109 23V92Z" fill="${light}"/>
        <path d="M102 22V72" fill="none"/><path d="M88 71 90 63 114 63 116 71 106 69 106 91H98V69Z" fill="${gold}"/>
        ${jewel(102,65)}`;
    }
    top += `<path d="M89 84Q90 73 96 74L107 76Q112 78 107 81Q111 84 106 86Q110 89 105 90Q106 95 98 92Z" fill="${skin}"/>
      <path d="M107 81 100 80M106 86 99 84M105 90 98 88" stroke-width="1.5"/>
      <path d="M90 80 110 96 100 107 81 91Z" fill="${gold}"/>
      ${jewel(95,92)}
      <path d="M2 73 118 108V119L2 84Z" fill="${gold}"/>
      <path d="M3 79 117 113" stroke="${dark}" stroke-width="5" stroke-dasharray="3 5"/>`;
    return `<svg class="court" aria-hidden="true" viewBox="0 0 120 192">
     <g fill="${dark}" stroke="${dark}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="2" width="116" height="188" rx="4" fill="#fff9eb"/>
      <g transform="rotate(180 60 96)">${top}</g>${top}
      <path d="M60 80 76 96 60 112 44 96Z" fill="${accent}"/>
      <path d="M60 87 68 96 60 105 52 96Z" fill="${light}"/>
     </g></svg>`;
  }
  const layouts = {2:[[50,14],[50,86]],3:[[50,14],[50,50],[50,86]],
    4:[[17,14],[83,14],[17,86],[83,86]]};
  layouts[5] = [...layouts[4],[50,50]];
  layouts[6] = [...layouts[4],[17,50],[83,50]];
  layouts[7] = [...layouts[6],[50,32]];
  layouts[8] = [...layouts[7],[50,68]];
  layouts[9] = [...layouts[4],[17,38],[83,38],[17,62],[83,62],[50,50]];
  layouts[10] = [...layouts[9].slice(0,-1),[50,26],[50,74]];
  function ace(s) {
    return `<svg aria-hidden="true" viewBox="0 0 100 108" class="ace">
      <path d="${paths[s]}" fill="currentColor"/>
      <path d="${paths[s]}" fill="none" transform="translate(7 7)scale(.86)" stroke="#deb46a" stroke-width="1.6"/>
      <g transform="translate(50 49)" fill="#ffdf98">
        <path d="M0-24 4-4 19 0 4 4 0 22-4 4-19 0-4-4Z"/>
        <path d="M-12-12 0-4 12-12 4 0 12 12 0 4-12 12-4 0Z"/>
        <path fill="currentColor" d="M0-10 3 0 0 10-3 0Z"/>
      </g></svg>`;
  }
  // Give the Jack a straight stem and an open hook in both print styles.
  const jackPath = 'M20 0H76V7L69 8Q61 9 61 15V66C61 89 48 100 27 100C11 100 0 92 0 79C0 72 4 67 11 67C18 67 21 72 21 78C21 86 22 92 29 92C36 92 38 86 38 73V15Q38 9 30 8L20 7Z';
  const jackMark = `<span class="sr">J</span><svg class="jack-mark" viewBox="0 0 76 100" fill="currentColor" aria-hidden="true">
    <path d="${jackPath}"/>
    <path d="M20 0H76V17H61V69C61 89 49 100 30 100C11 100 0 89 0 69H19C19 78 23 83 30 83C38 83 42 78 42 69V17H20Z"/>
  </svg>`;
  function face(card,count=4) {
    const r=Cards.rank(card), s=Cards.suit(card)%count;
    const index = '<b>'+(r===11?jackMark:Cards.ranks[r-1])+'</b>'+pip(s);
    const body = r>10 ? court(r,s) : r===1 ? ace(s) :
      '<div class="pips">'+layouts[r].map(([x,y]) => `<span style="left:${x}%;top:${y}%" class="${y>50?'reverse':''}">${pip(s)}</span>`).join('')+'</div>';
    return `<div class="face suit${s} rank${r}"><div class="index">${index}</div>${body}<div class="index lower">${index}</div><div class="big-pip">${pip(s)}</div></div>`;
  }
  return {pip, face, paths, layouts, ace, court, jackPath};
})();
