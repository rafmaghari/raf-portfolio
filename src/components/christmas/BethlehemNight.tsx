import type { CSSProperties } from "react";

const n = (value: number) => value.toFixed(1);
const STABLE_HALF = 216;
const planks = [92, 140, 188, 236, 284, 332, 380, 428];
const rays = [-150, -120, -90, -60, -30, 180];
const straws = ["#f6cf6b", "#e3ae45", "#ffdf8c"];
const fronds = [-170, -142, -110, -72, -40, -12, 16, 198];

// Fixed pseudo-random sky. This stays a server component: Math.sin may differ between
// engines, so computing it again in the browser could fail hydration.
const scatter = (seed: number) => { const q = Math.sin(seed * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
const stars = Array.from({ length: 170 }, (_, i) => ({ x: scatter(i) * 1600, y: 6 + scatter(i + 500) * 450, r: .7 + scatter(i + 900) ** 3 * 2 }))
  // Clear sky behind the introduction and the verse.
  .filter(({ x, y }) => !(x > 70 && x < 520 && y > 60 && y < 480) && !(x > 1180 && x < 1540 && y > 90 && y < 270));

function Joseph() {
  return <g>
    <path d="M382 172V362" stroke="#5a3017" strokeWidth="7" strokeLinecap="round"/>
    <path d="M382 176q-2-22-18-20" stroke="#5a3017" strokeWidth="7" fill="none" strokeLinecap="round"/>
    <circle cx="327" cy="196" r="34" fill="none" stroke="#ffd866" strokeWidth="4"/>
    <path d="M330 216C362 220 380 262 384 366H290C292 318 288 286 300 246 306 226 316 216 330 216Z" fill="url(#bethlehem-brown)"/>
    <path d="M312 232c-14 38-14 88-12 134h22c-6-48-4-92 8-134z" fill="#d9b382"/>
    <path d="M302 196c0-20 12-31 28-31 18 0 29 14 28 34 0 18 2 30 10 44-20 0-34-6-40-18z" fill="#8a5530"/>
    <path d="M302 194c0-13 8-20 19-20s18 8 18 20c0 15-8 27-19 27-10 0-18-11-18-27z" fill="#c68a5e"/>
    <path d="M301 200c4 7 8 8 14 6 8 4 16 0 23-10 2 22-6 36-19 38-12-3-18-15-18-34z" fill="#4a2a18"/>
    <path d="M308 212q6 3 11-1" stroke="#c68a5e" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
    <path d="M307 195q4 3 8 0M322 194q4 3 8 0" stroke="#3a2012" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
    <path d="M352 248c4 24-14 40-44 46l-4-13c20-6 28-16 30-32z" fill="#8a5130"/>
    <path d="M308 280c-10 0-18 4-20 9 5 6 14 8 23 5z" fill="#c68a5e"/>
  </g>;
}

function Mary() {
  return <g>
    <circle cx="156" cy="222" r="34" fill="none" stroke="#ffd866" strokeWidth="4"/>
    <path d="M150 190C124 192 118 218 116 244 104 280 92 322 88 366H206C208 330 200 292 184 260 188 226 180 190 150 190Z" fill="url(#bethlehem-blue)"/>
    <path d="M172 254c18 26 26 70 26 112h-36c4-40 2-76-6-104z" fill="#f2e6da"/>
    <path d="M150 197c18-4 30 8 30 25 0 16-7 28-18 28s-20-10-21-26c-1-12 1-24 9-27z" fill="#fff8ee"/>
    <path d="M150 208c10-5 26 0 26 16 0 14-7 23-15 23-9 0-15-9-15-21 0-8 0-15 4-18z" fill="#d09a70"/>
    <path d="M155 226q4 3 8 0M167 227q3 3 7 0" stroke="#4a2a18" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
    <path d="M161 237q4 3 8 0" stroke="#a45a42" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
    <path d="M132 268c6 24 26 34 56 30l2-13c-18 0-28-8-32-24z" fill="#3a76bd"/>
    <path d="M186 284c10-6 18-7 22-3-3 9-11 16-20 17z" fill="#d09a70"/>
  </g>;
}

function Jesus() {
  return <g>
    <path d="M196 352 226 318M284 352 254 318M192 366l24-36M288 366l-24-36" stroke="#5a3017" strokeWidth="9" strokeLinecap="round"/>
    {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${n(184 + 112 * i / 23)} 312l${((i * 37) % 19) - 9} -${8 + (i * 13) % 9}`} stroke={straws[i % 3]} strokeWidth="3" strokeLinecap="round"/>)}
    <path d="M178 308h124l-16 34h-92z" fill="#8d532c"/>
    <path d="M178 308h124l-4 9H182z" fill="#a9683a"/>
    <path d="M188 328h104" stroke="#6b3b1d" strokeWidth="3"/>
    <g className="bethlehem-baby">
      <circle cx="212" cy="286" r="23" fill="#ffe89a" stroke="#ffc83d" strokeWidth="3"/>
      <path stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" d={rays.map(angle => {
        const x = Math.cos(angle * Math.PI / 180), y = Math.sin(angle * Math.PI / 180);
        return `M${n(212 + 28 * x)} ${n(286 + 28 * y)}L${n(212 + 36 * x)} ${n(286 + 36 * y)}`;
      }).join("")}/>
      <path d="M214 298c14-20 58-16 74 2 4 6 0 11-8 11h-60c-8 0-10-7-6-13z" fill="#fffaf0"/>
      <path d="M236 288l12 22M254 286l12 24M270 291l8 18" stroke="#dccbb2" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="213" cy="288" r="14.5" fill="#dba67c"/>
      <path d="M200 283c3-9 20-13 26-1-8-4-16-4-26 1z" fill="#4a2a18"/>
      <path d="M205 290q3 2.5 6 0M215 290q3 2.5 6 0" stroke="#4a2a18" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <path d="M210 296q3 2 6 0" stroke="#a45a42" strokeWidth="2" fill="none" strokeLinecap="round"/>
    </g>
  </g>;
}

function Ox() {
  return (
    <g transform="translate(222 246)">
      <path d="M-24-20q-20-2-22-22 10 12 24 12M24-20q20-2 22-22-10 12-24 12" fill="#e9d3a8"/>
      <path d="M-27-10q-14-2-18 7 10 8 20 2zM27-10q14-2 18 7-10 8-20 2z" fill="#7a4a2c"/>
      <path d="M-26-22q26-12 52 0 2 24-8 44-18 14-36 0-10-20-8-44z" fill="#8f5a36"/>
      <ellipse cy="22" rx="19" ry="13" fill="#d2a680"/>
      <circle cx="-7" cy="21" r="2.5" fill="#4a2a18"/>
      <circle cx="7" cy="21" r="2.5" fill="#4a2a18"/>
      <path d="M-17-3q4 3 8 0M9-3q4 3 8 0" stroke="#3a2012" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    </g>
  );
}

function Donkey() {
  return (
    <g transform="translate(290 240)">
      <path d="M-14-26q-16-26-8-42 14 12 16 40zM12-26q16-26 8-42-14 12-16 40z" fill="#77706c"/>
      <path d="M-13-32q-8-14-6-26 7 10 9 26zM11-32q8-14 6-26-7 10-9 26z" fill="#b9a59c"/>
      <path d="M-20-28q20-10 38 0 3 28-6 52-13 12-26 0-9-24-6-52z" fill="#8b837e"/>
      <ellipse cx="-1" cy="22" rx="14" ry="12" fill="#dcd2ca"/>
      <circle cx="-6" cy="22" r="2" fill="#4a403c"/>
      <circle cx="4" cy="22" r="2" fill="#4a403c"/>
      <path d="M-15-6q4 3 7 0M6-6q4 3 7 0" stroke="#332c29" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    </g>
  );
}

function Shepherd() {
  return (
    <g transform="translate(1384 676)">
      <path d="M46 2V-128q0-18-15-18-11 0-11 11" stroke="#5a3017" strokeWidth="6" fill="none" strokeLinecap="round"/>
      <path d="M-6-82C22-86 40-56 48 0H-46C-44-16-34-24-22-28-22-52-20-74-6-82Z" fill="#5f7a4a"/>
      <path d="M-6-80c-10 20-12 42-10 54l-24 12-6 14h40z" fill="#83a066"/>
      <path d="M-26-98c0-14 11-22 24-20 14 2 21 14 18 28 0 10 4 16 8 22-14 2-24-2-30-10z" fill="#d9c7a0"/>
      <path d="M-27-98c2-8 8-12 15-12 8 0 13 7 12 15-1 10-8 16-14 16-8 0-14-8-13-19z" fill="#bd8258"/>
      <path d="M-26-92c4 5 14 5 24-4 0 14-6 20-13 20-7-1-11-7-11-16z" fill="#4a2f20"/>
      <path d="M-22-97q3 3 7 0" stroke="#33201a" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
      <path d="M20-52c-6 16-28 22-46 18l-1-11c14 0 26-6 31-18z" fill="#4c653a"/>
      <path d="M-26-46c-9-1-15 2-17 7 4 6 11 7 18 4z" fill="#bd8258"/>
    </g>
  );
}

function Stable() {
  return <g transform="translate(780 268)">
    <path d="M44 138 260 64 476 138V410H44Z" fill="url(#bethlehem-lamplight)"/>
    <path stroke="#5a2f14" strokeOpacity=".22" strokeWidth="2" d={planks.map(x => `M${x} ${n(138 - (1 - Math.abs(x - 260) / STABLE_HALF) * 74)}V410`).join("")}/>
    <path d="M44 190H476" stroke="#5a2f14" strokeWidth="10"/>
    <path d="M260 84V190M260 190 170 118M260 190l90-72" stroke="#5a2f14" strokeWidth="8"/>
    <circle className="bethlehem-halo" cx="232" cy="304" r="106" fill="url(#bethlehem-glow)"/>
    <Ox /><Donkey />
    <path d="M36 146h22v264H36zM462 146h22v264h-22z" fill="#5a3017"/>
    <path d="M52 146h6v264h-6zM462 146h6v264h-6z" fill="#b9743c"/>
    <path d="M260 34 524 128l-8 34L260 72 4 162l-8-34Z" fill="#b87a33"/>
    <path d="M260 34 524 128l-3 11L260 48-1 139l-3-11Z" fill="#edbb68"/>
    <path stroke="#8a5722" strokeWidth="3" strokeLinecap="round" d={Array.from({ length: 22 }, (_, i) => {
      const t = i / 21, y = n(52 + 89 * t), drop = 14 + (i * 5) % 9;
      return `M${n(256 - 248 * t)} ${y}l-4 ${drop}M${n(264 + 248 * t)} ${y}l4 ${drop}`;
    }).join("")}/>
    <g transform="translate(-32.8 -36.5) scale(1.22)"><Joseph /><Mary /><Jesus /></g>
  </g>;
}

function Palm({ x, y, height, lean = 1 }: { x: number; y: number; height: number; lean?: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path className="bethlehem-trunk" d={`M0 4Q${6 * lean}-${height / 2} ${14 * lean}-${height}`}/>
    <g className="bethlehem-leaf" transform={`translate(${14 * lean}-${height}) scale(${n(height / 95)})`}>
      {fronds.map(angle => <path key={angle} transform={`rotate(${angle})`} d="M0 0Q26-16 54 8 26-2 0 0z"/>)}
    </g>
  </g>;
}

function WiseMan({ x, y, scale, robe }: { x: number; y: number; scale: number; robe: string }) {
  return <g className="bethlehem-silhouette" transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-26-30-30 0M-16-30-12 0M14-30 10 0M24-30 28 0" strokeWidth="5" fill="none"/>
    <path d="M-32-34q2-14 16-14 6-16 18-16t16 16q12 0 14 12l-4 12q-28 8-56 0z"/>
    <path d="M28-38q14 2 14-16V-68" strokeWidth="8" fill="none"/>
    <path d="M36-74q8-8 22 0 2 5-4 7l-16 2z"/>
    <path d="M-32-36q-6 6-5 16" strokeWidth="3" fill="none"/>
    <path className="bethlehem-robe" style={{ "--robe": robe } as CSSProperties} d="M-10-58q2-24 12-30 11 6 13 30-12 8-25 0z"/>
    <circle cx="2" cy="-94" r="8"/>
    <path className="bethlehem-crown" d="M-6-99v-9l4 4 4-6 4 6 4-4v9z"/>
  </g>;
}

function Sheep({ x, y, scale, flip = 1, className }: { x: number; y: number; scale: number; flip?: number; className?: string }) {
  return <g className={className}><g transform={`translate(${x} ${y}) scale(${scale * flip} ${scale})`}>
    <path d="M-10 0v-9M-3 0v-9M8 0v-9M14 0v-9" stroke="#33262a" strokeWidth="3"/>
    <path className="bethlehem-wool" d="M-16-12a8 8 0 0 1 4-14 10 10 0 0 1 17-3 9 9 0 0 1 14 6 8 8 0 0 1-2 14q-16 5-33-3z"/>
    <ellipse cx="-17" cy="-22" rx="6" ry="7.5" fill="#33262a"/>
  </g></g>;
}

// x, ground, width, height, dome
const houses: [number, number, number, number, boolean?][] = [
  [1330, 560, 40, 38], [1366, 560, 36, 56, true], [1400, 560, 48, 34], [1444, 560, 34, 64],
  [1476, 560, 42, 46, true], [1514, 560, 46, 36], [1424, 566, 30, 26],
];

function Town() {
  return <g className="bethlehem-journey">{houses.map(([x, y, width, height, dome]) => <g key={x}>
    <path className="bethlehem-wall" d={`M${x} ${y}v-${height}h${width}v${height}z`}/>
    <rect className="bethlehem-window" x={n(x + width * .28)} y={y - height + 9} width="5" height="8" rx="2.5"/>
    {width > 34 && <rect className="bethlehem-window" x={n(x + width * .62)} y={y - height + 16} width="5" height="8" rx="2.5"/>}
    {dome && <path className="bethlehem-wall" d={`M${x + 3} ${y - height}a${width / 2 - 3} ${width / 2 - 3} 0 0 1 ${width - 6} 0z`}/>}
  </g>)}</g>;
}

export default function BethlehemNight() {
  return <div className="bethlehem">
    <svg viewBox="0 0 1600 720" role="img" aria-label="Bethlehem at night: the newborn Jesus in the manger with Mary and Joseph under the star">
      <defs>
        <linearGradient id="bethlehem-blue" x1="0" y1="0" x2=".6" y2="1"><stop stopColor="#5b9be0"/><stop offset="1" stopColor="#1f5299"/></linearGradient>
        <linearGradient id="bethlehem-brown" x1="1" y1="0" x2=".3" y2="1"><stop stopColor="#b0713f"/><stop offset="1" stopColor="#6b3a1e"/></linearGradient>
        <radialGradient id="bethlehem-glow"><stop stopColor="#fffbe0"/><stop offset=".35" stopColor="#ffe9a0" stopOpacity=".85"/><stop offset="1" stopColor="#ffd36a" stopOpacity="0"/></radialGradient>
        <radialGradient id="bethlehem-lamplight" cx=".44" cy=".72" r=".72"><stop stopColor="#ffe9a8"/><stop offset=".45" stopColor="#eda94e"/><stop offset="1" stopColor="#7a3e1c"/></radialGradient>
        <radialGradient id="bethlehem-starlight"><stop stopColor="#fff8d8"/><stop offset=".3" stopColor="#ffe59a" stopOpacity=".55"/><stop offset="1" stopColor="#ffdc84" stopOpacity="0"/></radialGradient>
        <linearGradient id="bethlehem-ray" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff0b8" stopOpacity=".75"/><stop offset="1" stopColor="#ffe9a6" stopOpacity="0"/></linearGradient>
        <filter id="bethlehem-blur" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="12"/></filter>
      </defs>
      <g className="bethlehem-stars">{[0, 1, 2, 3].map(group => <g key={group}>{stars.map(({ x, y, r }, i) =>
        i % 4 === group && <circle key={i} className={y < 300 ? "bethlehem-high" : undefined} cx={n(x)} cy={n(y)} r={n(r)}/>)}</g>)}</g>
      {/* The ground runs past the viewBox so a short, wide window never shows its ends. */}
      <path className="bethlehem-far-hill" d="M-1400 760V560H-200Q120 470 420 548T980 520 1420 548 1800 510H3000V760z"/>
      <Town />
      <path className="bethlehem-hill" d="M-1400 760V612H-200Q160 556 520 606T1180 590 1800 566H3000V760z"/>
      <g className="bethlehem-beam"><path d="M1026 130h28L1230 640H850Z" fill="url(#bethlehem-ray)" filter="url(#bethlehem-blur)"/></g>
      <Palm x={772} y={640} height={150} /><Palm x={1316} y={612} height={128} lean={-1} /><Palm x={1352} y={622} height={92} />
      <g className="bethlehem-journey">
        <WiseMan x={560} y={622} scale={.72} robe="#7c4bb0" /><WiseMan x={640} y={628} scale={.8} robe="#b8433f" /><WiseMan x={728} y={636} scale={.88} robe="#2f7f86" />
      </g>
      <path className="bethlehem-ground" d="M-1400 760V676H-200Q200 626 640 664T1300 660 1800 640H3000V760z"/>
      <ellipse cx="1040" cy="678" rx="330" ry="34" fill="url(#bethlehem-glow)" opacity=".75"/>
      <Stable />
      <g className="bethlehem-journey"><Shepherd /><Sheep x={1462} y={682} scale={1.15} flip={-1} /><Sheep x={1520} y={690} scale={1.3} /></g>
      <Sheep className="bethlehem-sheep-right" x={1300} y={684} scale={1.1} /><Sheep className="bethlehem-sheep-left" x={746} y={690} scale={1.1} flip={-1} />
      <g className="bethlehem-star"><g className="bethlehem-star-light">
        <circle r="120" fill="url(#bethlehem-starlight)"/>
        <path d="M0-92 9-12 0 0-9-12ZM0 176 11 12 0 0-11 12ZM-74 0-12-8 0 0-12 8ZM74 0 12-8 0 0 12 8Z" fill="#ffe08a"/>
        <path d="M-34-34-4-10-10-4ZM34-34 10-4 4-10ZM-34 34-10 4-4 10ZM34 34 4 10 10 4Z" fill="#ffcb52"/>
        <circle r="10" fill="#fffdf0"/>
      </g></g>
    </svg>
  </div>;
}
