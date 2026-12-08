import { rafChibi } from './raf-chibi';
import { firstShowcaseMs, showcaseMs, revealStepMs, endCardMs } from './reveal-beats.json';

// Chibi art, cast positions and shot timings from the Doomsday v5 prototype.
function chibi(o, compact = false){
  const viewBox = compact
    ? (o.bigWings ? '-40 -8 200 172' : o.antman ? '0 -25 120 189' : '0 -8 120 172')
    : (o.horns || o.wingAnkles ? '0 -8 120 168' : '0 0 120 160');
  const s=o.skin||'#f2c9a0', suit=o.suit||'#334', acc=o.acc||'#ccc', hair=o.hair||'#222';
  let back='',head='',over='';
  if(o.cape) back+=`<path d="M38 88 Q60 80 82 88 L92 150 Q60 158 28 150Z" fill="${o.cape}"/>`;
  if(o.tail) back+=`<path d="M70 128 Q100 140 96 112 Q94 100 104 98" stroke="${s}" stroke-width="4" fill="none"/><path d="M100 94 l8 2 -6 6z" fill="${s}"/>`;
  if(o.chair) back+=`<ellipse cx="60" cy="146" rx="40" ry="9" fill="#8a96a8"/><rect x="28" y="112" width="64" height="30" rx="10" fill="#c7ced9"/>`;
  // legs + body + arms
  let body=`<rect x="45" y="124" width="12" height="26" rx="5" fill="${o.legs||suit}"/><rect x="63" y="124" width="12" height="26" rx="5" fill="${o.legs||suit}"/>
    <rect x="43" y="146" width="15" height="8" rx="4" fill="${o.boots||'#222'}"/><rect x="62" y="146" width="15" height="8" rx="4" fill="${o.boots||'#222'}"/>
    <rect x="38" y="86" width="44" height="44" rx="14" fill="${suit}"/>
    <rect x="38" y="86" width="44" height="44" rx="14" fill="url(#tShadeBody)" stroke="none"/>
    <rect x="${o.stretch?6:28}" y="${o.stretch?94:92}" width="${o.stretch?36:12}" height="${o.stretch?10:30}" rx="5" fill="${o.armL||suit}"/>
    <rect x="80" y="92" width="12" height="30" rx="5" fill="${o.armR||suit}"/>`;
  if(o.belt) body+=`<rect x="38" y="118" width="44" height="5" fill="${o.belt}"/>`;
  if(o.emblem==='star') body+=`<path d="M60 96 l3 7 7 .5 -5.5 4.5 2 7 -6.5-4 -6.5 4 2-7 -5.5-4.5 7-.5z" fill="${acc}"/>`;
  if(o.emblem==='x') body+=`<circle cx="60" cy="106" r="9" fill="${acc}"/><path d="M55 101 l10 10 M65 101 l-10 10" stroke="${suit}" stroke-width="3"/>`;
  if(o.emblem==='4') body+=`<circle cx="60" cy="106" r="9" fill="#fff"/><text x="60" y="111" font-size="13" font-weight="900" text-anchor="middle" fill="${suit}">4</text>`;
  if(o.emblem==='stripe') body+=`<path d="M38 100 L82 100 L82 108 L38 108Z" fill="${acc}"/>`;
  if(o.emblem==='wings') body+=`<path d="M40 98 L60 110 L80 98 L80 104 L60 116 L40 104Z" fill="${acc}"/>`;
  if(o.vest) body+=`<rect x="44" y="88" width="32" height="28" rx="6" fill="${o.vest}"/>`;
  if(o.horns) body+=`<path d="M41 89 L60 103 L79 89 L74 100 L60 112 L46 100Z" fill="#d9b656"/><path d="M30 113 H39 V120 H30Z M81 113 H90 V120 H81Z" fill="#e1bf5b"/>`;
  if(o.wingAnkles) body+=`<path d="M39 115 Q60 119 81 115 L78 131 H66 L60 127 L54 131 H42Z" fill="#286d50"/>
    <path d="M40 115 Q60 119 80 115 M44 120 q3 5 6 0 q3 5 6 0 q4 5 8 0 q3 5 6 0 q3 5 6 0 M47 125 q3 4 6 0 q3 4 6 0 q3 4 6 0 q3 4 6 0" fill="none" stroke="#9ac791" stroke-width="1.5"/>
    <path d="M48 96 Q52 100 57 99 M63 99 Q68 100 72 96" fill="none" stroke="#814631" stroke-linecap="round" stroke-width="1.4"/>`;
  if(o.shuri) body+=`<path d="M29 106 L39 109 V122 L30 124 Q26 122 27 116Z M91 106 L81 109 V122 L90 124 Q94 122 93 116Z" fill="#34274e"/>
    <path d="M29 110 L35 113 L30 116 M91 110 L85 113 L90 116" fill="none" stroke="#d695ff" stroke-width="2" stroke-linecap="round"/>`;
  // head
  const hy=50;
  if(!o.helmet) head+=`<ellipse cx="26" cy="${hy+6}" rx="6" ry="8" fill="${s}"/><ellipse cx="94" cy="${hy+6}" rx="6" ry="8" fill="${s}"/>`;
  head+=`<circle cx="60" cy="${hy}" r="34" fill="${o.helmet||s}"/><circle cx="60" cy="${hy}" r="34" fill="url(#tShadeHead)" stroke="none"/>`;
  if(o.rock) head+=`<path d="M34 40 h14 v12 h-14z M52 30 h16 v12 h-16z M70 44 h16 v12 h-16z M40 60 h18 v12 h-18z M62 64 h18 v10 h-18z" fill="#c45a1c" opacity=".6"/>`;
  if(o.faceOpen&&o.helmet) head+=`<ellipse cx="60" cy="${hy+8}" rx="22" ry="19" fill="${s}"/>`;
  const H={
    short:`<path d="M27 46 Q28 14 60 14 Q92 14 93 46 Q84 30 60 30 Q36 30 27 46Z" fill="${hair}"/>`,
    spiky:`<path d="M26 46 L30 22 L40 30 L44 12 L54 26 L62 8 L68 26 L80 12 L82 30 L94 22 L94 46 Q80 30 60 30 Q40 30 26 46Z" fill="${hair}"/>`,
    long:`<path d="M24 80 Q18 20 60 14 Q102 20 96 80 L86 80 Q88 40 60 32 Q32 40 34 80Z" fill="${hair}"/>`,
    bob:`<path d="M26 66 Q20 16 60 14 Q100 16 94 66 L84 64 Q86 34 60 30 Q34 34 36 64Z" fill="${hair}"/>`,
    swoop:`<path d="M26 50 Q24 12 66 14 Q96 18 94 44 Q74 26 44 36 Q32 40 26 50Z" fill="${hair}"/>`,
    beard:'',
    none:''
  };
  head+=H[o.hairStyle||'none']||'';
  if(o.beard) head+=`<path d="M36 58 Q60 98 84 58 Q78 74 60 76 Q42 74 36 58Z" fill="${o.beard}"/>`;
  // eyes
  if(!o.noEyes){
    const ey=hy+8;
    head+=`<path d="M38 ${ey-13} Q46 ${ey-17} 54 ${ey-13} M66 ${ey-13} Q74 ${ey-17} 82 ${ey-13}" stroke="${o.brow||'#2a1a12'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    head+=`<ellipse cx="47" cy="${ey}" rx="6.2" ry="8" fill="#1a1420" stroke="none"/><ellipse cx="73" cy="${ey}" rx="6.2" ry="8" fill="#1a1420" stroke="none"/>`;
    head+=`<ellipse cx="47" cy="${ey+3}" rx="4.4" ry="4" fill="${o.iris||'#5a3a26'}" stroke="none"/><ellipse cx="73" cy="${ey+3}" rx="4.4" ry="4" fill="${o.iris||'#5a3a26'}" stroke="none"/>`;
    head+=`<circle cx="49.2" cy="${ey-3}" r="2.4" fill="#fff" stroke="none"/><circle cx="75.2" cy="${ey-3}" r="2.4" fill="#fff" stroke="none"/><circle cx="45" cy="${ey+4}" r="1.1" fill="#fff" stroke="none"/><circle cx="71" cy="${ey+4}" r="1.1" fill="#fff" stroke="none"/>`;
    head+=`<ellipse cx="38" cy="${ey+11}" rx="5" ry="2.6" fill="#ff7a8a" opacity=".35" stroke="none"/><ellipse cx="82" cy="${ey+11}" rx="5" ry="2.6" fill="#ff7a8a" opacity=".35" stroke="none"/>`;
    head+=`<path d="M59 ${ey+8} q1.5 1.5 3 0" stroke="#8a4a32" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    head+=`<path d="M54 ${ey+15} Q60 ${ey+19} 66 ${ey+15}" stroke="#5a2b1a" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  if(o.glasses) head+=`<circle cx="48" cy="${hy+6}" r="9" fill="none" stroke="#111" stroke-width="2.5"/><circle cx="72" cy="${hy+6}" r="9" fill="none" stroke="#111" stroke-width="2.5"/><path d="M57 ${hy+6} h6" stroke="#111" stroke-width="2.5"/>`;
  if(o.visor) head+=`<rect x="30" y="${hy-2}" width="60" height="14" rx="7" fill="#222"/><rect data-visor="" x="34" y="${hy+1}" width="52" height="8" rx="4" fill="${o.visor}"/>`;
  if(o.domino) head+=`<path d="M34 ${hy} Q48 ${hy-8} 60 ${hy+2} Q72 ${hy-8} 86 ${hy} L84 ${hy+12} Q72 ${hy+8} 60 ${hy+10} Q48 ${hy+8} 36 ${hy+12}Z" fill="${o.domino}"/><ellipse cx="48" cy="${hy+5}" rx="4" ry="3" fill="#fff"/><ellipse cx="72" cy="${hy+5}" rx="4" ry="3" fill="#fff"/>`;
  if(o.horns) head+=`<path d="M31 45 Q30 28 18 18 Q32 20 44 37 L60 30 L76 37 Q88 20 102 18 Q90 28 89 45 L91 59 L84 66 L81 44 L60 40 L39 44 L36 66 L29 59Z" fill="#d9b656"/>
    <path d="M34 39 Q30 28 23 22 M86 39 Q90 28 97 22 M44 40 L60 35 L76 40" fill="none" stroke="#ffe8a2" stroke-width="1.5" stroke-linecap="round"/>`;
  if(o.mag) head+=`<path d="M24 54 Q22 12 60 10 Q98 12 96 54 L90 54 Q90 26 60 24 Q30 26 30 54Z" fill="#b3202a"/><path d="M52 10 L60 24 L68 10" fill="#7a1018"/>`;
  if(o.antman) head+=`<path d="M40 20 Q30 0 22 -2 M80 20 Q90 0 98 -2" stroke="#222" stroke-width="3" fill="none"/><rect x="36" y="44" width="20" height="16" rx="8" fill="#e33"/><rect x="64" y="44" width="20" height="16" rx="8" fill="#e33"/>`;
  if(o.bigWings) back+=`<path d="M40 96 Q-10 60 -40 20 Q-20 70 -30 80 Q0 90 38 112Z M80 96 Q130 60 160 20 Q140 70 150 80 Q120 90 82 112Z" fill="#cfd6de" stroke="#8a96a8" stroke-width="2"/><path d="M-30 30 L30 100 M150 30 L90 100" stroke="#c8102e" stroke-width="3"/>`;
  if(o.panther) head+=`<path d="M28 30 L34 10 L46 24Z M92 30 L86 10 L74 24Z" fill="#111"/><path d="M38 40 Q60 30 82 40 L80 46 Q60 38 40 46Z" fill="#c9a227"/><path d="M44 52 l8 -3 M76 52 l-8 -3" stroke="#c9a227" stroke-width="3"/>`;
  if(o.fur) back+=`<path d="M30 86 Q60 70 90 86 Q96 100 90 110 Q60 96 30 110 Q24 100 30 86Z" fill="#e9e2d0"/>`;
  if(o.goggles) head+=`<rect x="34" y="44" width="52" height="16" rx="8" fill="#222"/><circle cx="48" cy="52" r="5" fill="#9ad"/><circle cx="72" cy="52" r="5" fill="#9ad"/>`;
  if(o.ears) head+=`<path d="M26 48 L14 36 L28 58Z M94 48 L106 36 L92 58Z" fill="${s}"/>`;
  if(o.shuri) head+=`<path d="M39 60 L44 65 L47 63 M81 60 L76 65 L73 63" fill="none" stroke="#a96de0" stroke-width="2" stroke-linecap="round"/>
    <path d="M57 49 h.1 M60 47 h.1 M63 49 h.1 M51 66 h.1 M55 70 h.1 M60 72 h.1 M65 70 h.1 M69 66 h.1" fill="none" stroke="#edd18e" stroke-width="2.3" stroke-linecap="round"/>`;
  if(o.wingAnkles) over+=`<path d="M46 148 Q37 138 29 137 L33 144 L30 144 Q34 152 46 152Z M74 148 Q83 138 91 137 L87 144 L90 144 Q86 152 74 152Z" fill="#e9f5ff"/>
    <path d="M33 144 L44 150 M87 144 L76 150" stroke="#86b6c9" stroke-width="1.5"/>`;
  if(o.gambit) head+=`<path d="M28 44 Q30 14 60 14 Q90 14 92 44 Q86 36 60 36 Q34 36 28 44Z" fill="#c2378a"/>`;
  // props
  if(o.prop==='hammer') over+=`<rect x="92" y="96" width="5" height="30" fill="#6b4b2a"/><rect x="82" y="84" width="26" height="16" rx="3" fill="#b8c0c8"/>`;
  if(o.prop==='shield') over+=`<circle cx="98" cy="112" r="20" fill="#c8102e"/><circle cx="98" cy="112" r="14" fill="#fff"/><circle cx="98" cy="112" r="9" fill="#1f3c88"/><path d="M98 105 l2 4.5 5 .4 -3.8 3 1.2 4.8 -4.4-2.7 -4.4 2.7 1.2-4.8 -3.8-3 5-.4z" fill="#fff"/>`;
  if(o.prop==='rings') over+=`<circle cx="22" cy="110" r="9" fill="none" stroke="#e9c46a" stroke-width="3"/><circle cx="98" cy="110" r="9" fill="none" stroke="#e9c46a" stroke-width="3"/>`;
  if(o.prop==='cards') over+=`<rect x="90" y="88" width="10" height="14" rx="2" fill="#f7f7f7" stroke="#d0247a" stroke-width="2" transform="rotate(15 95 95)"/><circle cx="95" cy="94" r="10" fill="#ff4fb0" opacity=".35"/>`;
  if(o.prop==='fire') back+=`<path d="M20 150 Q10 90 40 70 Q34 40 60 8 Q86 40 80 70 Q110 90 100 150Z" fill="#ff7a1a" opacity=".55"/><path d="M34 150 Q30 100 50 84 Q50 56 60 34 Q72 58 70 84 Q92 100 86 150Z" fill="#ffd23f" opacity=".5"/>`;
  if(o.prop==='metalarm') over+=`<rect x="80" y="92" width="12" height="30" rx="5" fill="#c0c6cc"/><path d="M82 98 h8 M82 104 h8 M82 110 h8" stroke="#8a9096" stroke-width="1.5"/>`;
  if(o.prop==='claws') over+=`<path d="M88 122 l-2 14 M92 122 l0 15 M96 122 l2 14" stroke="#ddd" stroke-width="2"/>`;
  if(o.prop==='magic') over+=`<circle cx="98" cy="112" r="10" fill="#39ff88" opacity=".7"/><circle cx="98" cy="112" r="18" fill="#39ff88" opacity=".18"/>`;
  if(o.prop==='trident') over+=`<path d="M86 147 L102 65" fill="none" stroke="#392820" stroke-width="6" stroke-linecap="round"/>
    <path d="M86 147 L102 65 M93 48 L91 60 Q91 66 102 65 Q112 65 113 58 L115 51" fill="none" stroke="#f3cb77" stroke-width="3" stroke-linecap="round"/>
    <path d="M90 50 L95 42 L96 52Z M99 52 L107 40 L107 54Z M111 52 L117 45 L118 54Z" fill="#f3cb77"/>
    <path d="M84 109 Q88 106 93 109 L92 116 Q88 120 83 116Z" fill="${s}"/>`;
  const op=o.ghost?'opacity=".45"':'';
  const shine=(o.hairStyle&&o.hairStyle!=='none'&&!o.helmet)?`<path d="M40 24 Q56 16 74 20" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>`:'';
  return `<svg viewBox="${viewBox}" ${op}><g class="toon" filter="url(#tOutline)"><g transform="translate(60 156) scale(.88) translate(-60 -156)">${back}${body}</g><g transform="translate(60 86) scale(1.22) translate(-60 -86)">${head}${shine}</g>${over}</g></svg>`;
}



/* ---------- cast, laid out like the Doomsday line-up poster ----------
   Avengers upper-left, Fantastic Four upper-right,
   Sam flies top-right; New Avengers lower-left; Shuri + Shang-Chi lower-right;
   the X-Men form the front centre around Cyclops; Raf stands at the very front.
   x = % across, b = % up from the bottom, s = scale (smaller = further back). */
const BEATS=[
 {chapter:'X-Men',heroes:[
  {name:'Cyclops',power:'Optic blast',fx:'beam',bg:['#0a1840','#ff3b3b'],slot:{x:58,b:12,s:1.05},o:{hairStyle:'short',hair:'#5a3b22',suit:'#1d3a8a',belt:'#c6e23a',emblem:'x',acc:'#f5c542',visor:'#ff2b2b',noEyes:true}},
  {name:'Professor X',power:'Reads every mind on Earth',fx:'psychic',bg:['#3a2f0a','#f5c542'],slot:{x:71,b:9,s:.92},o:{skin:'#f0c8a4',suit:'#2e3b4e',chair:true}},
  {name:'Magneto',power:'Bends metal to his will',fx:'metal',bg:['#3a0a18','#e23b45'],slot:{x:65,b:16,s:.86},o:{mag:true,suit:'#7a1f2b',cape:'#b3202a',skin:'#efc9a6'}},
 ]},
 {chapter:'X-Men',heroes:[
  {name:'Beast',power:'Genius brain, beast strength',fx:'leap',bg:['#0a1640','#4f7cff'],slot:{x:57,b:22,s:.84},o:{skin:'#3557c8',hairStyle:'spiky',hair:'#1e2f7a',suit:'#0f1b40',emblem:'x',acc:'#f5c542'}},
  {name:'Nightcrawler',power:'Teleports in a puff of smoke',fx:'bamf',bg:['#1a0f33','#8b5cf6'],slot:{x:42,b:8,s:.9},o:{skin:'#2a3a8a',hairStyle:'spiky',hair:'#111a44',suit:'#3b1f5a',tail:true,emblem:'stripe',acc:'#c33'}},
  {name:'Mystique',power:'Becomes anyone',fx:'shift',bg:['#0a2440','#3fa8ff'],slot:{x:44,b:19,s:.8},o:{skin:'#2f6fd6',hairStyle:'swoop',hair:'#c0262d',suit:'#2f6fd6',legs:'#2f6fd6',armL:'#2f6fd6',armR:'#2f6fd6',boots:'#1d4aa0'}},
 ]},
 {chapter:'Avengers',heroes:[
  {name:'Thor',power:'God of Thunder',fx:'thunder',bg:['#0a1a33','#9ec5ff'],slot:{x:23,b:38,s:.92},o:{hairStyle:'long',hair:'#a8782e',beard:'#8a6326',suit:'#2b2f3a',cape:'#8a1a22',prop:'hammer'}},
  {name:'Steve Rogers',power:'One more fight',fx:'punch',bg:['#101826','#7fa7d9'],slot:{x:35,b:33,s:.9},o:{hairStyle:'short',hair:'#7a5a32',beard:'#7a5a32',suit:'#111',armL:'#f0c8a4',armR:'#f0c8a4',legs:'#2a2a2a'}},
  {name:'Captain America',power:'Sam Wilson takes flight',fx:'fly',bg:['#0a1a40','#5aa0ff'],slot:{x:80,b:60,s:.78},o:{hairStyle:'short',hair:'#111',skin:'#8a5a3b',suit:'#1f3c88',emblem:'star',acc:'#fff',belt:'#c8102e',domino:'#c8102e',bigWings:true,prop:'shield'}},
 ]},
 {chapter:'Avengers',heroes:[
  {name:'Ant-Man',power:'Tiny one second, giant the next',fx:'grow',bg:['#330808','#ff5252'],slot:{x:30,b:19,s:.86},o:{helmet:'#b3202a',antman:true,suit:'#b3202a',belt:'#222',noEyes:true}},
  {name:'Shang-Chi',power:'Master of the Ten Rings',fx:'rings',bg:['#33080c','#e9c46a'],slot:{x:92,b:22,s:.84},o:{hairStyle:'short',hair:'#111',suit:'#a3161e',prop:'rings',belt:'#e9c46a'}},
  {name:'Shuri',power:'Black Panther',fx:'kinetic',bg:['#140a24','#b98cff'],slot:{x:77,b:14,s:.82},o:{helmet:'#151515',panther:true,shuri:true,suit:'#151515',belt:'#c9a227',noEyes:true}},
 ]},
 {chapter:'Fantastic Four',heroes:[
  {name:'Mister Fantastic',power:'Stretches beyond limits',fx:'stretch',bg:['#081a40','#4f9dff'],slot:{x:64,b:32,s:.95},o:{hairStyle:'short',hair:'#3b2a20',beard:'#3b2a20',suit:'#eef2f7',vest:'#1d4fa8',emblem:'4'}},
  {name:'Invisible Woman',power:'Unseen, unbreakable force fields',fx:'field',bg:['#0a2033','#a5d8ff'],slot:{x:73,b:35,s:.84},o:{hairStyle:'long',hair:'#f2d27a',suit:'#1d4fa8',emblem:'4'}},
  {name:'Human Torch',power:'Flame on!',fx:'fire',bg:['#3a1204','#ff8a1a'],slot:{x:85,b:33,s:.8},o:{hairStyle:'short',hair:'#e0b04a',suit:'#1d4fa8',emblem:'4'}},
 ]},
 {chapter:'Worlds Collide',heroes:[
  {name:'The Thing',power:"It's clobberin' time",fx:'smash',bg:['#331a08','#ff8a3d'],slot:{x:79,b:41,s:.76},o:{skin:'#e07a3a',rock:true,suit:'#1d4fa8',emblem:'4',legs:'#e07a3a',armL:'#e07a3a',armR:'#e07a3a'}},
  {name:'Namor',power:'King of Talokan',fx:'water',fullFigure:true,bg:['#06212d','#61ddcf'],slot:{x:85,b:15,s:.86},o:{skin:'#b87754',suit:'#b87754',boots:'#b87754',hairStyle:'swoop',hair:'#211d22',ears:true,wingAnkles:true,prop:'trident'}},
  {name:'Loki',power:'God of Mischief',fx:'psychic',fullFigure:true,bg:['#0c281a','#96e67e'],slot:{x:16,b:29,s:.78},o:{hairStyle:'long',hair:'#1d1a22',horns:true,suit:'#1e6246',cape:'#143f31',belt:'#b9993b',prop:'magic'}},
 ]},
 {chapter:'New Avengers',heroes:[
  {name:'Yelena Belova',power:'Trained to never lose',fx:'kick',bg:['#1c1c1c','#f2d27a'],slot:{x:22,b:14,s:.88},o:{hairStyle:'long',hair:'#f2d27a',suit:'#2a2e2a',vest:'#3a3f3a',belt:'#555'}},
  {name:'Winter Soldier',power:'Vibranium arm, never misses',fx:'punch',bg:['#1a1d22','#c0c6cc'],slot:{x:11,b:21,s:.8},o:{hairStyle:'long',hair:'#2a1d15',suit:'#2a2a2a',prop:'metalarm',emblem:'stripe',acc:'#8a9096'}},
  {name:'U.S. Agent',power:'A shield and a grudge',fx:'shield',bg:['#1a0a0a','#c8102e'],slot:{x:7,b:10,s:.86},o:{hairStyle:'short',hair:'#3b2a20',suit:'#1b1b22',emblem:'stripe',acc:'#c8102e',prop:'shield'}},
 ]},
 {chapter:'Wild cards',heroes:[
  {name:'Gambit',power:'Charges anything to explode',fx:'cards',bg:['#300a22','#ff4fb0'],slot:{x:33,b:9,s:.9},o:{gambit:true,hairStyle:'long',hair:'#5a3b22',suit:'#5a3b2a',vest:'#1d3a8a',prop:'cards'}},
  {name:'Ghost',power:'Phases through anything',fx:'field',bg:['#0a1a1a','#8ff0e0'],slot:{x:17,b:9,s:.84},o:{helmet:'#cfd6de',faceOpen:true,goggles:true,suit:'#cfd6de',noEyes:true}},
  {name:'Bob',power:'Power of a million suns',fx:'fire',bg:['#2a2208','#ffe27a'],slot:{x:5,b:28,s:.7},o:{hairStyle:'short',hair:'#3b2a20',suit:'#4a4a42'}},
 ]},
];

/**
 * Play the v5 film inside its own mounted stage. All SVG markup is generated
 * from the authored cast below, never from visitor input.
 * @param {HTMLDivElement} stage
 * @param {() => void} onComplete
 * @param {() => number | null} readScoreTime Film seconds, excluding the takeover.
 */
export function playCinematic(stage, onComplete, readScoreTime) {
  const $ = role => stage.querySelector(`[data-doom-role="${role}"]`);
  const cam = $('cam'), cast = $('cast'), trip = $('trip'), flash = $('flash');
  const compact = window.matchMedia('(max-width: 760px), (max-height: 500px)');
  const roster = compact.matches ? el('div', 'film-roster') : cast;
  if (roster !== cast) cast.appendChild(roster);
  const mask = el('img', 'doom-figure');
  mask.dataset.doomFigure = '';
  mask.alt = '';
  mask.src = '/doomsday/mask.svg';
  const timers = [];
  const T = (fn, ms) => timers.push(window.setTimeout(fn, ms));
  const origin = performance.now();
  function onBeat(fn, target) {
    // Sample the actual media clock shortly before a cue. If audio is absent
    // or stalled, the film keeps running and still hits the nominal visual beat.
    T(() => {
      const elapsed = performance.now() - origin;
      const score = readScoreTime();
      const clock = score !== null && Math.abs(score * 1000 - elapsed) < 500 ? score * 1000 : elapsed;
      T(fn, Math.max(0, target - clock));
    }, target - 115);
  }
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const clearTrip = () => {
    trip.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    trip.replaceChildren();
    trip.classList.remove('leaving');
  };
  function doFlash(color, opacity, duration) {
    // Soften the prototype's full-screen flashes into localized, slow glows.
    flash.style.background = `radial-gradient(ellipse at 50% 68%, ${color}, transparent 62%)`;
    flash.animate([{ opacity: Math.min(opacity, .34) }, { opacity: 0 }], { duration: Math.max(duration, 640), easing: 'ease-out' });
  }
  function shake(amp = 8, element = cam) {
    element.animate([{transform:'translate(0,0)'},{transform:`translate(${amp}px,${-amp/2}px)`},{transform:`translate(${-amp}px,${amp/2}px)`},{transform:`translate(${amp/2}px,0)`},{transform:'translate(0,0)'}],{duration:320});
  }
  function el(tag, className, html) {
    const element = stage.ownerDocument.createElement(tag);
    if (className) element.className = className;
    if (html != null) element.innerHTML = html;
    return element;
  }
  function placeChar(options, slot, zIndex) {
    const character = el('div', 'char', (options.raf ? rafChibi() : chibi(options, compact.matches)) + '<div class="sh"></div>');
    if (options.raf) character.dataset.doomRaf = 'front';
    character.style.setProperty('--slot-x', `${slot.x}%`);
    character.style.setProperty('--slot-b', `${slot.b}%`);
    character.style.setProperty('--slot-scale', slot.s);
    character.style.zIndex = zIndex;
    (options.raf ? cast : roster).appendChild(character);
    return character;
  }
  const zOf=b=>100-b; // lower on screen = closer = in front

  /* ---------- close-up power effects (inside a panel) ---------- */
  function power(p,h,fx){
    const add=(html,css)=>{const e=el('div',null,html);Object.assign(e.style,{position:'absolute',...css});fx.appendChild(e);return e};
    const A=(e,k,o)=>e.animate(k,{fill:'forwards',easing:'ease-out',...o});
    const glow=p.bg[1];
    switch(p.fx){
      case 'psychic': for(let i=0;i<4;i++){const r=add('',{left:'50%',top:'38%',width:'40px',height:'40px',marginLeft:'-20px',marginTop:'-20px',borderRadius:'50%',border:`3px solid ${glow}`,boxShadow:`0 0 18px ${glow}`});A(r,[{transform:'scale(.5)',opacity:1},{transform:'scale(9)',opacity:0}],{duration:1400,delay:i*300,iterations:2})} break;
      case 'metal': for(let i=0;i<7;i++){const b=add('',{left:'50%',top:'45%',width:'26px',height:'7px',background:'#a9b3bc',borderRadius:'2px',boxShadow:'0 0 6px #fff8'});const r=90+i*12;A(b,[{transform:`rotate(${i*51}deg) translateX(${r}px) rotate(0)`},{transform:`rotate(${i*51+360}deg) translateX(${r}px) rotate(720deg)`}],{duration:1800,easing:'linear'})} break;
      case 'beam': {
        const visor = h.querySelector('[data-visor]').getBoundingClientRect();
        const panel = fx.getBoundingClientRect();
        const beam = add('', {
          left: `${visor.right - panel.left - 4}px`, top: `${visor.top - panel.top}px`,
          width: '110%', height: `${visor.height}px`, transformOrigin: '0 50%',
          background: `linear-gradient(90deg,#ffd0d0,${glow})`, boxShadow: `0 0 24px ${glow}`, borderRadius: '8px', opacity: 0,
        });
        A(beam,[{transform:'scaleX(0)',opacity:0},{transform:'scaleX(1)',opacity:1,offset:.3},{transform:'scaleX(1)',opacity:1,offset:.8},{transform:'scaleX(1)',opacity:0}],{duration:1500,delay:300});
        shake(6,h);
        break;
      }
      case 'leap': A(h,[{transform:'translateY(0)'},{transform:'translateY(-30%) rotate(-360deg)',offset:.5},{transform:'translateY(0) rotate(-360deg)'}],{duration:1100,delay:200,easing:'cubic-bezier(.3,.6,.3,1)'}); break;
      case 'bamf': {const puff=()=>{const s=add('',{left:'50%',top:'45%',width:'160px',height:'160px',marginLeft:'-80px',marginTop:'-80px',borderRadius:'50%',background:'radial-gradient(circle,#7b6bc4,#2a224a 60%,transparent 70%)'});A(s,[{transform:'scale(.2)',opacity:1},{transform:'scale(1.8)',opacity:0}],{duration:600})};
        T(puff,300);T(()=>{h.style.opacity=0;puff()},700);T(()=>{h.style.left='30%';h.style.opacity=1;puff()},1100);T(()=>{h.style.opacity=0;puff()},1500);T(()=>{h.style.left='50%';h.style.opacity=1;puff()},1800)} break;
      case 'kinetic': for(let i=0;i<3;i++){const r=add('',{left:'50%',top:'55%',width:'60px',height:'60px',marginLeft:'-30px',marginTop:'-30px',borderRadius:'50%',border:`4px solid ${glow}`,boxShadow:`0 0 30px ${glow}, inset 0 0 20px ${glow}`});A(r,[{transform:'scale(.3)',opacity:1},{transform:'scale(6)',opacity:0}],{duration:900,delay:500+i*200})} A(h,[{filter:'none'},{filter:`drop-shadow(0 0 24px ${glow})`}],{duration:500,delay:300}); T(()=>shake(10,h.parentNode),550); break;
      case 'shift': A(h,[{filter:'hue-rotate(0)'},{filter:'hue-rotate(140deg) blur(2px)'},{filter:'hue-rotate(260deg)'},{filter:'hue-rotate(360deg)'}],{duration:1600,delay:200}); break;
      case 'cards': for(let i=0;i<6;i++){const c=add('',{left:'55%',top:'45%',width:'16px',height:'22px',background:'#fff',border:`2px solid ${glow}`,borderRadius:'2px',boxShadow:`0 0 14px ${glow}`});A(c,[{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${(i-2.5)*70}px,${-120-i*20}px) rotate(${i*120}deg)`,opacity:1,offset:.8},{transform:`translate(${(i-2.5)*80}px,${-140-i*20}px) scale(3)`,opacity:0}],{duration:1300,delay:200+i*80})} break;
      case 'clones': [-90,90].forEach((dx,i)=>{const c=add(chibi(p.o),{left:'50%',bottom:'-22%',width:'300px',height:'400px',marginLeft:'-150px',opacity:0});A(c,[{transform:'translateX(0)',opacity:0},{transform:`translateX(${dx}px)`,opacity:.55}],{duration:700,delay:300+i*150})}); break;
      case 'water': {const w=add('',{left:'-10%',right:'-10%',bottom:'-10%',height:'45%',background:`linear-gradient(180deg,${glow}aa,#04283a)`,borderRadius:'50% 50% 0 0'});A(w,[{transform:'translateY(100%)'},{transform:'translateY(10%)',offset:.5},{transform:'translateY(30%)'}],{duration:1600,delay:200})} break;
      case 'thunder': T(()=>{doFlash('#cfe3ff',.6,300);const b=add('<svg width="90" height="420" viewBox="0 0 90 420"><path d="M45 0 L28 150 L55 160 L22 320 L66 170 L40 160 L60 0" fill="#eef6ff"/></svg>',{left:'30%',top:'-10%'});A(b,[{opacity:1},{opacity:0}],{duration:500});shake(10,h)},500); break;
      case 'shield': {const s=add('<div style="width:70px;height:70px;border-radius:50%;background:radial-gradient(circle,#1f3c88 28%,#fff 29% 52%,#c8102e 53%)"></div>',{left:'60%',top:'45%'});A(s,[{transform:'translate(0,0) rotate(0)'},{transform:'translate(200px,-120px) rotate(720deg)',offset:.45},{transform:'translate(-260px,-40px) rotate(1440deg)',offset:.75},{transform:'translate(0,0) rotate(2000deg)'}],{duration:1600,delay:200,easing:'ease-in-out'})} break;
      case 'fly': {A(h,[{transform:'translateY(0) rotate(0)'},{transform:'translateY(-40%) rotate(-8deg)'}],{duration:1400,delay:200,easing:'ease-in-out'});for(let i=0;i<8;i++){const l=add('',{left:(10+i*11)+'%',top:'110%',width:'3px',height:'80px',background:'#ffffff55'});A(l,[{transform:'translateY(0)'},{transform:'translateY(-160vh)'}],{duration:700,delay:200+i*90,iterations:2})}} break;
      case 'rings': for(let i=0;i<5;i++){const r=add('',{left:'50%',top:'52%',width:'54px',height:'54px',marginLeft:'-27px',marginTop:'-27px',borderRadius:'50%',border:`5px solid ${glow}`,boxShadow:`0 0 16px ${glow}`});A(r,[{transform:`rotate(${i*72}deg) translateX(0)`},{transform:`rotate(${i*72+540}deg) translateX(120px)`}],{duration:1600,easing:'ease-out'})} break;
      case 'grow': A(h,[{transform:'scale(1)'},{transform:'scale(.12)',offset:.35},{transform:'scale(.12)',offset:.5},{transform:'scale(1.6)',offset:.85},{transform:'scale(1.4)'}],{duration:1700,delay:150}); T(()=>shake(12,h.parentNode),1300); break;
      case 'punch': {A(h,[{transform:'translateX(0)'},{transform:'translateX(30px)',offset:.4},{transform:'translateX(-10px)'}],{duration:600,delay:500});T(()=>{const b=add('',{left:'70%',top:'50%',width:'40px',height:'40px',borderRadius:'50%',border:'4px solid #fff'});A(b,[{transform:'scale(.4)',opacity:1},{transform:'scale(5)',opacity:0}],{duration:500});shake(10,h.parentNode)},750)} break;
      case 'stretch': A(h,[{transform:'scaleX(1) scaleY(1)'},{transform:'scaleX(.4) scaleY(1.9)',offset:.35},{transform:'scaleX(1.9) scaleY(.6)',offset:.7},{transform:'scaleX(1) scaleY(1)'}],{duration:1600,delay:200}); break;
      case 'field': {A(h,[{opacity:1},{opacity:.12,offset:.4},{opacity:.12,offset:.6},{opacity:1}],{duration:1700,delay:150});const f=add('',{left:'50%',top:'52%',width:'280px',height:'280px',marginLeft:'-140px',marginTop:'-140px',borderRadius:'50%',border:`2px solid ${glow}`,background:`radial-gradient(circle,transparent 55%,${glow}44)`});A(f,[{transform:'scale(0)',opacity:0},{transform:'scale(1)',opacity:1,offset:.5},{transform:'scale(1.05)',opacity:.8}],{duration:1500,delay:300})} break;
      case 'fire': {T(()=>doFlash('#ffb35c',.35,400),400);A(h,[{filter:'none'},{filter:'drop-shadow(0 0 40px #ff7a1a) brightness(1.3)'}],{duration:800,delay:300});for(let i=0;i<10;i++){const f=add('',{left:(30+Math.random()*40)+'%',top:'80%',width:'18px',height:'28px',borderRadius:'50% 50% 50% 50%/60% 60% 40% 40%',background:'radial-gradient(circle at 50% 70%,#ffd23f,#ff7a1a 60%,transparent 70%)'});A(f,[{transform:'translateY(0) scale(1)',opacity:1},{transform:`translateY(-${200+Math.random()*200}px) scale(.3)`,opacity:0}],{duration:900,delay:300+i*80})}} break;
      case 'smash': {A(h,[{transform:'translateY(0)'},{transform:'translateY(-18%)',offset:.5},{transform:'translateY(0)'}],{duration:700,delay:300,easing:'cubic-bezier(.5,0,.8,.6)'});T(()=>{shake(14,h.parentNode);const c=add('<svg width="100%" height="60" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M150 0 L130 25 L95 30 L60 55 M150 0 L170 28 L210 32 L250 58 M150 0 L152 40" stroke="#ffd9b0" stroke-width="3" fill="none"/></svg>',{left:'0',right:'0',bottom:'4%'});A(c,[{opacity:0},{opacity:1}],{duration:150})},1000)} break;
      case 'kick': {A(h,[{transform:'translateX(-60%) rotate(0)'},{transform:'translateX(10%) rotate(-12deg)',offset:.5},{transform:'translateX(0) rotate(0)'}],{duration:900,delay:200,easing:ease});for(let i=0;i<6;i++){const l=add('',{left:'-10%',top:(30+i*8)+'%',width:'40%',height:'3px',background:'#ffffff66'});A(l,[{transform:'translateX(0)',opacity:1},{transform:'translateX(260%)',opacity:0}],{duration:600,delay:200+i*50})}} break;
    }
  }

  /* ---------- a beat: three close-up panels, then each hero takes their spot ---------- */
  function beat(b,t0){
    // The new music plays straight through; showcase timing follows the film.
    T(()=>{
      const ch=$('chapter');ch.textContent=b.chapter;ch.animate([{opacity:0},{opacity:1}],{duration:500,fill:'forwards'});
      clearTrip();
      b.heroes.forEach((p,i)=>{
        const figure = `<div class="fxl"></div><div class="hero">${chibi(p.o, compact.matches)}</div>`;
        const caption = `<div class="cap" style="color:${p.bg[1]}"><small>${b.chapter}</small><b style="color:#fff">${p.name}</b><em style="color:${p.bg[1]}">${p.power}</em></div>`;
        const art = `<div class="bg" style="background:radial-gradient(circle at 50% 60%,${p.bg[1]}88,${p.bg[0]} 70%),${p.bg[0]}"></div><div class="speed"></div>`;
        const content = compact.matches
          ? `<div class="panel-art">${art}</div>${caption}<div class="figure-space">${figure}</div>`
          : `${art}${figure}${caption}`;
        const pn = el('div', p.fullFigure ? 'panel panel-full-figure' : 'panel', content);
        trip.appendChild(pn);
        const h = pn.querySelector('.hero'), fx = pn.querySelector('.fxl');
        const delay = i * revealStepMs;
        // Both layouts become visible on the same musical subdivision. Avoid a
        // long off-screen lead-in on desktop: the hero should land with the sound.
        pn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay, easing: ease, fill: 'backwards' });
        if (compact.matches) {
          // Travel stays inside the artwork lane; the caption never follows the figure.
          h.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 720, delay, easing: 'ease-out' });
          fx.style.background = `radial-gradient(ellipse, ${p.bg[1]}88, transparent 67%)`;
          fx.animate([{ opacity: 0, transform: 'scale(.72)' }, { opacity: .8, offset: .32 }, { opacity: 0, transform: 'scale(1.08)' }], {
            duration: 1500, delay: delay + 200, fill: 'both', easing: 'ease-out',
          });
        } else {
          pn.animate([{transform:`translateY(${i%2?'':'-'}14%)`},{transform:'translateY(0)'}],{duration:420,delay,easing:ease,fill:'backwards'});
          h.animate([{transform:'scale(.85)'},{transform:'scale(1)'}],{duration:1300,delay,easing:'ease-out'});
          T(()=>power(p,h,fx),delay+170);
        }
      });
    },t0);
    // exit: each close-up hero flies to their formation slot (FLIP)
    T(()=>{
      $('chapter').animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});
      const panels = [...trip.children];
      if (compact.matches) {
        panels.forEach(panel => panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }));
        T(() => {
          clearTrip();
          b.heroes.forEach(hero => placeChar(hero.o, hero.slot, zOf(hero.slot.b)).animate(
            [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }],
            { duration: 320, fill: 'backwards', easing: 'ease-out' },
          ));
        }, 250);
        return;
      }
      trip.classList.add('leaving');
      const starts = panels.map(panel => panel.querySelector('.hero').getBoundingClientRect());
      const characters = b.heroes.map(hero => placeChar(hero.o, hero.slot, zOf(hero.slot.b)));
      const destinations = characters.map(character => character.getBoundingClientRect());
      panels.forEach((pn,i)=>{
        const p=b.heroes[i], c=characters[i], from=starts[i], to=destinations[i];
        const dx=(from.left+from.width/2)-(to.left+to.width/2),dy=from.bottom-to.bottom,k=from.width/to.width;
        c.animate([{transform:`translate(${dx}px,${dy}px) scale(${p.slot.s*k})`,opacity:1},{transform:`translate(${dx*.4}px,${dy*.4-60}px) scale(${p.slot.s*1.2})`,offset:.6},{transform:`scale(${p.slot.s})`}],{duration:850,delay:i*90,easing:ease,fill:'backwards'});
        T(()=>{c.animate([{transform:`scale(${p.slot.s}) scaleY(.85)`},{transform:`scale(${p.slot.s})`}],{duration:220});},850+i*90);
        pn.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});
      });
    },t0+2300);
  }

  function run(){
    T(()=>stage.classList.add('cine'),50);
    // Raf walks to centre front (his slot), camera pushes in, bubble
    const raf=placeChar({raf:true},{x:50,b:14,s:1.2},200);
    raf.animate([{transform:'translateX(-60vw) scale(1.2)'},{transform:'scale(1.2)'}],{duration:1400,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'});
    raf.animate([{translate:'0 0'},{translate:'0 -8px'},{translate:'0 0'}],{duration:280,iterations:5});
    T(()=>cam.animate([{transform:'scale(1)'},{transform:'scale(1.35)'}],{duration:900,easing:ease,fill:'forwards'}),1300);
    T(()=>{const b=$('bubble'),r=raf.getBoundingClientRect();b.textContent='To me, my X-Men!';Object.assign(b.style,{left:Math.min(r.left+r.width*.6, stage.clientWidth-b.offsetWidth-16)+'px',top:Math.max(60,r.top-72)+'px'});
      b.animate([{transform:'scale(.94)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:300,fill:'forwards'});
      b.textContent='';
      [...'To me, my X-Men!'].forEach((ch,i)=>T(()=>b.textContent+=ch,120+i*55));},2100);
    T(()=>{$('bubble').animate([{transform:'scale(1)',opacity:1},{transform:'scale(.94)',opacity:0}],{duration:220,fill:'forwards'});cam.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:700,easing:ease,fill:'forwards'})},3700);
    T(() => { if (compact.matches) raf.remove(); }, 4100);
    let t = firstShowcaseMs;
    BEATS.forEach(b => { beat(b, t); t += showcaseMs; });
    // Hold the finished formation, without Raf, before the first finale transition.
    T(() => {
      clearTrip();
      raf.remove();
      stage.classList.add('doom-finale');
    }, t);
    // Film 29.8 s: darkness first. Build green light before the 31.5 s rumble and reveal.
    T(() => stage.classList.add('doom-dim'), t + 700);
    T(() => stage.classList.add('doom-glow'), t + 1450);
    onBeat(() => {
      // Reveal Doom behind the same formation; never replace or reposition the cast.
      cam.insertBefore(mask, cast);
      stage.classList.add('doom-standoff');
    }, t + 2400);
    // Keep the title timing independent of the licensed track's beat.
    T(onComplete, endCardMs);
  }

  run();
  return () => {
    timers.forEach(timer => window.clearTimeout(timer));
    stage.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    mask.remove();
    cast.replaceChildren();
    clearTrip();
    $('chapter').textContent = '';
    $('bubble').textContent = '';
    stage.classList.remove('cine', 'doom-finale', 'doom-dim', 'doom-glow', 'doom-standoff');
  };
}
