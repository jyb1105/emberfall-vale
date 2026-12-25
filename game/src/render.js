// Emberfall Vale rendering: a pre-painted valley floor plus hand-drawn
// oblique-projection sprites: buildings, landmarks, people, the cart,
// enemies, a boat, the great tree, the waterfall and festival bunting.
import { WORLD,ROADS,BUILDINGS,LANDMARKS,mulberry32,buildFlowers } from './world.js';
export const SQUASH=0.86;
const WF={ x: 2050,lipY: 505,poolY: 628,poolRx: 152,poolRy: 72 };
function shade(hex,f) {
 const n=parseInt(hex.slice(1),16); const r=Math.min(255,Math.max(0,Math.round(((n >> 16) & 255)*f)));
 const g=Math.min(255,Math.max(0,Math.round(((n >> 8) & 255)*f)));
 const b=Math.min(255,Math.max(0,Math.round((n & 255)*f))); return `rgb(${r},${g},${b})`;
}
function ell(g,x,y,rx,ry,fill) {
 g.fillStyle=fill; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,6.29); g.fill();
}
function circ(g,x,y,r,fill) {
 g.fillStyle=fill; g.beginPath(); g.arc(x,y,r,0,6.29); g.fill();
}
function poly(g,pts,fill) {
 g.fillStyle=fill; g.beginPath(); pts.forEach(([x,y],i)=>(i ? g.lineTo(x,y):g.moveTo(x,y)));
 g.closePath(); g.fill();
}
function rrect(g,x,y,w,h,r,fill) {
 g.fillStyle=fill; g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r);
 g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); g.fill();
}
function glow(g,x,y,r,rgb,alpha) {
 if (alpha<=0.01) return; const grad=g.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,`rgba(${rgb},${alpha})`); grad.addColorStop(1,`rgba(${rgb},0)`); g.fillStyle=grad;
 g.beginPath(); g.arc(x,y,r,0,6.29); g.fill();
}
function landmark(id,fx,fy) {
 return LANDMARKS.find((l)=>l.id===id)||{ x: fx,y: fy };
}
export function paintTerrain() {
 const c=document.createElement('canvas'); c.width=WORLD.w; c.height=Math.round(WORLD.h*SQUASH);
 const g=c.getContext('2d'); const Y=(y)=>y*SQUASH; const rand=mulberry32(13579);
 const base=g.createLinearGradient(0,0,WORLD.w,c.height); base.addColorStop(0,'#5d9c4a');
 base.addColorStop(0.35,'#74b34e'); base.addColorStop(0.62,'#93c258'); base.addColorStop(0.85,'#b3c95f');
 base.addColorStop(1,'#c9cf74'); g.fillStyle=base; g.fillRect(0,0,c.width,c.height);
 const patchTones=['rgba(46,110,52,0.26)','rgba(150,200,84,0.24)',
  'rgba(214,196,96,0.20)','rgba(62,140,96,0.20)','rgba(104,168,62,0.24)']; for (let i=0; i<420; i++) {
  const x=rand()*WORLD.w,y=rand()*WORLD.h,r=50+rand()*240; const grad=g.createRadialGradient(x,Y(y),0,x,Y(y),r);
  grad.addColorStop(0,patchTones[Math.floor(rand()*patchTones.length)]); grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad; g.beginPath(); g.ellipse(x,Y(y),r,r*SQUASH,rand()*3,0,6.29); g.fill();
 }
 ell(g,1500,Y(360),1550,340*SQUASH,'rgba(38,92,50,0.38)'); ell(g,520,Y(390),450,310*SQUASH,'rgba(116,146,78,0.55)');
 ell(g,520,Y(340),260,175*SQUASH,'rgba(148,150,138,0.5)'); ell(g,980,Y(560),330,235*SQUASH,'rgba(196,132,52,0.30)');
 ell(g,700,Y(1980),620,330*SQUASH,'rgba(70,130,66,0.28)'); // --- Northern snow mountains and cliff band ---
 const peaks=[]; for (let x=-80; x<=WORLD.w+80; x += 150+rand()*90) {
  peaks.push([x,18+rand()*120]);
 }
 g.fillStyle='#7d93a8'; g.beginPath(); g.moveTo(-80,Y(310)); peaks.forEach(([x,y],i)=>{
  g.lineTo(x,Y(y+46)); if (i<peaks.length-1) g.lineTo((x+peaks[i+1][0])/2,Y(190+rand()*60));
 }); g.lineTo(WORLD.w+80,Y(310)); g.closePath(); g.fill(); peaks.forEach(([x,y],i)=>{
  const half=105+rand()*55,baseY=292+rand()*36; poly(g,[[x-half,Y(baseY)],[x,Y(y)],[x,Y(baseY)]],'#8b93a0');
  poly(g,[[x,Y(y)],[x+half,Y(baseY)],[x,Y(baseY)]],'#6d7684'); poly(g,[[x-half*0.34,Y(y+(baseY-y)*0.34)],[x,Y(y)],
   [x+half*0.36,Y(y+(baseY-y)*0.36)], [x+half*0.14,Y(y+(baseY-y)*0.27)], [x,Y(y+(baseY-y)*0.4)],
   [x-half*0.16,Y(y+(baseY-y)*0.26)]],'#f4f8fc'); g.strokeStyle='rgba(70,80,96,0.4)'; g.lineWidth=3; g.beginPath();
  g.moveTo(x-half*0.55,Y(y+(baseY-y)*0.62)); g.lineTo(x+half*0.5,Y(y+(baseY-y)*0.58)); g.stroke(); void i;
 }); g.fillStyle='rgba(122,110,96,0.55)'; g.beginPath(); g.moveTo(0,Y(300));
 for (let x=0; x<=WORLD.w; x += 130) g.lineTo(x,Y(288+Math.sin(x*0.008)*22+rand()*14));
 g.lineTo(WORLD.w,Y(348)); g.lineTo(0,Y(348)); g.closePath(); g.fill();
 g.strokeStyle='rgba(84,72,60,0.45)'; g.lineWidth=3; for (let i=0; i<90; i++) {
  const x=rand()*WORLD.w,y=292+rand()*48;
  g.beginPath(); g.moveTo(x,Y(y)); g.lineTo(x+26+rand()*60,Y(y+4)); g.stroke();
 }
 // --- Crop fields near the windmill: bright bands,crop rows,fences ---
 const fields=[[560,1620,420,240,'#e3bc4e','#c99a34'],[1020,1660,360,220,'#a8c84e','#86a83c'],
  [600,1300,300,170,'#d9a83e','#b9852e'],[1960,1500,380,240,'#e0c25e','#c2a044'],
  [1060,1900,330,200,'#9abe54','#7c9c40']]; for (const [x,y,w,d,col,dark] of fields) {
  g.fillStyle=col; g.fillRect(x,Y(y),w,d*SQUASH); for (let i=0; i<14; i += 2) {
   g.fillStyle=dark; g.globalAlpha=0.35; g.fillRect(x,Y(y+(d/14)*i),w,(d/14)*SQUASH); g.globalAlpha=1;
  }
  for (let i=0; i<130; i++) {
   const cx=x+12+rand()*(w-24),cy=y+10+rand()*(d-20);
   circ(g,cx,Y(cy),3+rand()*3.4,rand()<0.22 ? '#e07a2e':'rgba(255,240,170,0.8)');
  }
  g.strokeStyle='rgba(96,68,40,0.85)'; g.lineWidth=3.4; g.strokeRect(x,Y(y),w,d*SQUASH); g.lineWidth=2;
  g.strokeRect(x+5,Y(y+6),w-10,(d-12)*SQUASH); g.fillStyle='#7d5c36'; for (let px=x; px<=x+w; px += 46) {
   g.fillRect(px-3,Y(y)-7,6,12); g.fillRect(px-3,Y(y+d)-7,6,12);
  }
  for (let py=y; py<=y+d; py += 46) {
   g.fillRect(x-3,Y(py)-7,6,12); g.fillRect(x+w-3,Y(py)-7,6,12);
  }
  const hx=x+w*(0.25+rand()*0.5),hy=y+d*(0.3+rand()*0.4); circ(g,hx,Y(hy),17,'#e8cd7a');
  g.strokeStyle='rgba(160,120,50,0.8)'; g.lineWidth=2.4; g.beginPath(); g.arc(hx,Y(hy),10,0,6.29); g.stroke();
  g.beginPath(); g.arc(hx,Y(hy),4.5,0,6.29); g.stroke();
 }
 // --- Coast,beach and sea (east) ---
 const sea=g.createLinearGradient(2740,0,WORLD.w,0); sea.addColorStop(0,'#eed9a0');
 sea.addColorStop(0.18,'#a8dcc8'); sea.addColorStop(0.42,'#5fb8c9'); sea.addColorStop(0.75,'#2f8fc0');
 sea.addColorStop(1,'#1f6fa8'); g.fillStyle=sea; g.beginPath(); g.moveTo(2790,0);
 g.bezierCurveTo(2860,Y(600),2780,Y(1050),2900,Y(1500)); g.bezierCurveTo(2960,Y(1900),2920,Y(2200),2980,Y(2400));
 g.lineTo(WORLD.w,Y(2400)); g.lineTo(WORLD.w,0); g.closePath(); g.fill();
 g.strokeStyle='rgba(255,255,255,0.8)'; g.lineWidth=5; g.lineCap='round'; g.beginPath(); g.moveTo(2862,0);
 g.bezierCurveTo(2922,Y(600),2852,Y(1050),2962,Y(1500)); g.bezierCurveTo(3022,Y(1900),2982,Y(2200),3042,Y(2400));
 g.stroke(); g.strokeStyle='rgba(255,255,255,0.45)'; g.lineWidth=3.4; for (let i=0; i<70; i++) {
  const y=rand()*WORLD.h,x=2920+rand()*240; g.beginPath(); g.arc(x,Y(y),12+rand()*20,0.25,2.6); g.stroke();
 }
 for (let i=0; i<60; i++) {
  const y=rand()*WORLD.h,x=2900+rand()*270; g.strokeStyle='rgba(255,255,255,0.55)'; g.lineWidth=2.6;
  g.beginPath(); g.moveTo(x-14,Y(y)); g.lineTo(x+14,Y(y)); g.stroke();
 }
 // --- Lake in the south-west: sand rim,deep centre,reeds,lilies ---
 ell(g,520,Y(2050),330,208*SQUASH,'#e8d49c'); const lake=g.createRadialGradient(470,Y(1990),40,520,Y(2050),320);
 lake.addColorStop(0,'#8fd0dc'); lake.addColorStop(0.55,'#4fa8c8'); lake.addColorStop(1,'#2f7fae');
 ell(g,520,Y(2050),300,185*SQUASH,lake); ell(g,450,Y(1986),150,58*SQUASH,'rgba(255,255,255,0.32)');
 for (let i=0; i<26; i++) {
  const x=300+rand()*440,y=1930+rand()*230; g.strokeStyle='rgba(255,255,255,0.5)'; g.lineWidth=2.6;
  g.beginPath(); g.moveTo(x-16,Y(y)); g.lineTo(x+16,Y(y)); g.stroke();
 }
 for (let i=0; i<16; i++) { // lily pads with a few blossoms
  const a=rand()*6.29,rr=0.35+rand()*0.55; const x=520+Math.cos(a)*270*rr,y=2050+Math.sin(a)*160*rr;
  ell(g,x,Y(y),13+rand()*9,8+rand()*5,'#3f8a58'); if (rand()<0.4) circ(g,x+5,Y(y)-3,4.4,'#f2a8c0');
 }
 for (let i=0; i<130; i++) { // reed fringe,gap at the east fishing shore
  const a=rand()*6.29; if (Math.abs(((a+Math.PI) % 6.29)-Math.PI)<0.34) continue;
  const x=520+Math.cos(a)*(292+rand()*26); const y=2050+Math.sin(a)*(178+rand()*18);
  g.strokeStyle=rand()<0.5 ? '#4d8a4a':'#6da354'; g.lineWidth=2.6; const hgt=22+rand()*26;
  g.beginPath(); g.moveTo(x,Y(y)); g.quadraticCurveTo(x+(rand()-0.5)*10,Y(y)-hgt*0.6,x+(rand()-0.5)*16,Y(y)-hgt);
  g.stroke(); if (rand()<0.3) ell(g,x,Y(y)-hgt,3.2,7,'#7a4a2c');
 }
 // --- River: sand banks,shallow shelf,deep channel,sparkle,rocks ---
 const river=(width,style)=>{
  g.strokeStyle=style; g.lineWidth=width; g.lineCap='round'; g.beginPath(); g.moveTo(2330,-40);
  g.bezierCurveTo(2260,Y(500),2400,Y(850),2315,Y(1115)); g.bezierCurveTo(2240,Y(1450),2380,Y(1900),2300,Y(2440));
  g.stroke();
 }; river(168,'#e2cd96'); river(146,'#8fd0d4'); river(122,'#4fa8c8'); river(72,'#2f7fae');
 river(30,'rgba(24,92,140,0.55)'); g.strokeStyle='rgba(255,255,255,0.6)'; g.lineWidth=3.6;
 for (let i=0; i<80; i++) {
  const y=rand()*WORLD.h; const x=2315+Math.sin(y*0.004)*45+(rand()-0.5)*74;
  g.beginPath(); g.moveTo(x-20,Y(y)); g.lineTo(x+20,Y(y)); g.stroke();
 }
 for (let i=0; i<26; i++) { // bank rocks
  const y=rand()*WORLD.h,side=rand()<0.5 ? -1:1; const x=2315+Math.sin(y*0.004)*45+side*(72+rand()*22);
  ell(g,x,Y(y),10+rand()*13,7+rand()*7,rand()<0.5 ? '#9aa39b':'#7d857c');
  ell(g,x-3,Y(y)-3,6,3.4,'rgba(255,255,255,0.35)');
 }
 // --- Waterfall cliff,pool and outflow stream (aligns with drawWaterfall) ---
 poly(g,[[1908,Y(560)],[1936,Y(438)],[2010,Y(398)],[2096,Y(398)],
  [2172,Y(444)],[2196,Y(560)],[2130,Y(596)],[1976,Y(596)]],'#7d7468');
 poly(g,[[1936,Y(438)],[2010,Y(398)],[2050,Y(596)],[1976,Y(596)],[1908,Y(560)]],'#8f8474');
 poly(g,[[2096,Y(398)],[2172,Y(444)],[2196,Y(560)],[2130,Y(596)],[2050,Y(596)]],'#665e52');
 g.strokeStyle='rgba(52,46,40,0.45)'; g.lineWidth=3; for (let i=0; i<26; i++) { // strata cracks
  const x=1930+rand()*250,y=420+rand()*150;
  g.beginPath(); g.moveTo(x,Y(y)); g.lineTo(x+20+rand()*46,Y(y+8+rand()*18)); g.stroke();
 }
 for (let i=0; i<40; i++) { // moss on the cliff
  ell(g,1930+rand()*250,Y(430+rand()*150),8+rand()*16,5+rand()*8,'rgba(74,138,74,0.5)');
 }
 g.strokeStyle='#7fc8dc'; g.lineWidth=34; g.lineCap='round';
 g.beginPath(); g.moveTo(WF.x,Y(372)); g.lineTo(WF.x,Y(WF.lipY+6)); g.stroke();
 g.strokeStyle='rgba(255,255,255,0.7)'; g.lineWidth=7;
 g.beginPath(); g.moveTo(WF.x-8,Y(386)); g.lineTo(WF.x-8,Y(WF.lipY)); g.stroke();
 ell(g,WF.x,Y(WF.poolY),WF.poolRx+22,(WF.poolRy+16)*SQUASH,'#e2cd96');
 const pool=g.createRadialGradient(WF.x,Y(WF.poolY-18),20,WF.x,Y(WF.poolY),WF.poolRx);
 pool.addColorStop(0,'#a8e2e8'); pool.addColorStop(0.6,'#4fa8c8'); pool.addColorStop(1,'#2f7fae');
 ell(g,WF.x,Y(WF.poolY),WF.poolRx,WF.poolRy*SQUASH,pool); g.strokeStyle='rgba(255,255,255,0.75)'; g.lineWidth=4;
 g.beginPath(); g.ellipse(WF.x,Y(WF.poolY-26),66,26*SQUASH,0,0,6.29); g.stroke();
 g.strokeStyle='#5fb0cc'; g.lineWidth=30; g.beginPath(); g.moveTo(WF.x+128,Y(WF.poolY+26));
 g.bezierCurveTo(2240,Y(700),2260,Y(742),2296,Y(786)); g.stroke();
 g.strokeStyle='rgba(255,255,255,0.55)'; g.lineWidth=4; g.beginPath(); g.moveTo(WF.x+140,Y(WF.poolY+20));
 g.bezierCurveTo(2246,Y(694),2266,Y(736),2298,Y(778)); g.stroke();
 for (const [rx,ry,r] of [[1912,640,24],[2192,648,28],[1960,700,17],[2148,704,19]]) {
  ell(g,rx,Y(ry),r,r*0.62,'#8b948c'); ell(g,rx-r*0.3,Y(ry)-r*0.28,r*0.5,r*0.26,'rgba(255,255,255,0.35)');
 }
 // --- Castle moat ring and south bridge ---
 g.strokeStyle='#4fa8c8'; g.lineWidth=38; g.beginPath(); g.ellipse(520,Y(408),252,84*SQUASH,0,0,6.29); g.stroke();
 g.strokeStyle='rgba(255,255,255,0.5)'; g.lineWidth=4;
 g.beginPath(); g.ellipse(520,Y(408),236,72*SQUASH,0,0.4,2.4); g.stroke(); g.fillStyle='#9a7448';
 g.fillRect(492,Y(452),56,74*SQUASH); g.strokeStyle='rgba(80,56,30,0.8)'; g.lineWidth=3; for (let i=0; i<=5; i++) {
  g.beginPath(); g.moveTo(492,Y(452+i*15)); g.lineTo(548,Y(452+i*15)); g.stroke();
 }
 // --- Roads: dark edge,warm dirt,speckles,centre dashes ---
 const strokeRoad=(width,style,dash=[],roads=ROADS)=>{
  g.strokeStyle=style; g.lineWidth=width; g.lineCap='round'; g.lineJoin='round'; g.setLineDash(dash);
  for (const road of roads) {
   g.beginPath(); road.forEach(([x,y],i)=>(i ? g.lineTo(x,Y(y)):g.moveTo(x,Y(y)))); g.stroke();
  }
  g.setLineDash([]);
 }; strokeRoad(50,'rgba(104,78,48,0.9)'); strokeRoad(42,'#c39a62'); strokeRoad(33,'#dcbc86');
 const branches=[[[2620,1080],[2740,1170],[2836,1252]], [[1680,478],[1830,562],[1952,642]], [[1020,640],[994,606]]];
 strokeRoad(30,'rgba(104,78,48,0.75)',[],branches); strokeRoad(23,'#d6ba8a',[],branches);
 for (const road of [...ROADS,...branches]) {
  for (let i=0; i<road.length-1; i++) {
   const [ax,ay]=road[i],[bx,by]=road[i+1]; const len=Math.hypot(bx-ax,by-ay),steps=Math.floor(len/26);
   for (let sIdx=0; sIdx<=steps; sIdx++) {
    const t=steps ? sIdx/steps:0; const x=ax+(bx-ax)*t,y=ay+(by-ay)*t;
    circ(g,x+(rand()-0.5)*30,Y(y+(rand()-0.5)*30),2+rand()*3,
     rand()<0.5 ? 'rgba(140,104,64,0.5)':'rgba(255,240,200,0.5)'); if (rand()<0.4) {
     const side=rand()<0.5 ? -1:1; ell(g,x+side*26,Y(y+(rand()-0.5)*18),5+rand()*4,3.6,'#a89a82');
    }
   }
  }
 }
 strokeRoad(3.4,'rgba(255,244,214,0.65)',[16,22]); // --- Village plaza: cobblestones,rings,flower beds,fountain ---
 ell(g,1450,Y(1150),232,164*SQUASH,'#b89a6c'); g.save();
 g.beginPath(); g.ellipse(1450,Y(1150),222,156*SQUASH,0,0,6.29); g.clip();
 const cobbleTones=['#d8c096','#cbb489','#e2cda4','#c2a87c']; for (let row=0; row<12; row++) {
  for (let col=0; col<16; col++) {
   const x=1246+col*27+(row % 2)*13,y=1012+row*24; ell(g,x,Y(y),12.5,9.5,cobbleTones[Math.floor(rand()*4)]);
  }
 }
 g.restore(); g.strokeStyle='rgba(116,90,56,0.6)'; g.lineWidth=4.4; for (const r of [72,132,194,222]) {
  g.beginPath(); g.ellipse(1450,Y(1150),r,r*0.7*SQUASH,0,0,6.29); g.stroke();
 }
 for (const b of BUILDINGS) {
  if (Math.hypot(b.x-1450,b.y-1150)>520) continue; g.fillStyle='rgba(198,178,140,0.85)';
  g.fillRect(b.x-b.w/2-8,Y(b.y+b.d/2),b.w+16,30*SQUASH); g.strokeStyle='rgba(116,90,56,0.5)'; g.lineWidth=2.4;
  for (let i=1; i<6; i++) {
   g.beginPath(); g.moveTo(b.x-b.w/2-8+((b.w+16)/6)*i,Y(b.y+b.d/2));
   g.lineTo(b.x-b.w/2-8+((b.w+16)/6)*i,Y(b.y+b.d/2+30)); g.stroke();
  }
  for (let i=0; i<22; i++) {
   const x=b.x-b.w/2+rand()*b.w; circ(g,x,Y(b.y+b.d/2+6+rand()*16),3+rand()*2.6,
    ['#e87a9a','#f2c14e','#ffffff','#c45a4a'][Math.floor(rand()*4)]);
  }
 }
 ell(g,1450,Y(1152),50,35*SQUASH,'#7d8f99'); ell(g,1450,Y(1148),44,30*SQUASH,'#9fb2bc');
 ell(g,1450,Y(1148),35,23*SQUASH,'#6fc4dc'); ell(g,1438,Y(1140),14,7*SQUASH,'rgba(255,255,255,0.55)');
 circ(g,1450,Y(1146),7,'#8fa3ad'); // --- Bridge deck over the river ---
 g.fillStyle='#8a6238'; g.fillRect(2218,Y(1072),204,86*SQUASH); g.fillStyle='#a87c4c';
 g.fillRect(2218,Y(1082),204,66*SQUASH); g.strokeStyle='rgba(80,56,30,0.8)'; g.lineWidth=3;
 for (let i=0; i<=9; i++) {
  g.beginPath(); g.moveTo(2218+i*23,Y(1078)); g.lineTo(2218+i*23,Y(1152)); g.stroke();
 }
 g.fillStyle='#6d4a2f'; g.fillRect(2218,Y(1066),204,10); g.fillRect(2218,Y(1150),204,10);
 for (const px of [2240,2315,2390]) {
  circ(g,px,Y(1070),6,'#5a4230'); circ(g,px,Y(1158),6,'#5a4230');
 }
 // --- Dawn Harbor dock: plank pier reaching into the sea ---
 poly(g,[[2764,Y(1232)],[3092,Y(1244)],[3092,Y(1288)],[2764,Y(1292)]],'#7d5c36');
 poly(g,[[2764,Y(1238)],[3092,Y(1250)],[3092,Y(1282)],[2764,Y(1286)]],'#a87c4c');
 g.strokeStyle='rgba(80,56,30,0.75)'; g.lineWidth=3; for (let x=2788; x<=3080; x += 27) {
  g.beginPath(); g.moveTo(x,Y(1240+(x-2764)*0.037)); g.lineTo(x,Y(1284-(x-2764)*0.012)); g.stroke();
 }
 g.strokeStyle='#6d4a2f'; g.lineWidth=5; g.beginPath(); g.moveTo(2764,Y(1236)); g.lineTo(3092,Y(1248)); g.stroke();
 g.beginPath(); g.moveTo(2764,Y(1290)); g.lineTo(3092,Y(1286)); g.stroke();
 for (const px of [2810,2900,2990,3078]) { // mooring posts with rope
  circ(g,px,Y(1242),7,'#5a4230'); circ(g,px,Y(1286),7,'#5a4230'); circ(g,px-2,Y(1240),2.6,'#c8a876');
 }
 for (const [cx,cy,sz] of [[2796,1206,34],[2838,1198,28],[2816,1172,26],[2868,1218,24]]) {
  g.fillStyle='#b5772e'; g.fillRect(cx,Y(cy),sz,sz*SQUASH); g.strokeStyle='rgba(80,56,30,0.8)'; g.lineWidth=2.6;
  g.strokeRect(cx,Y(cy),sz,sz*SQUASH); g.beginPath(); g.moveTo(cx,Y(cy)); g.lineTo(cx+sz,Y(cy+sz)); g.stroke();
 }
 for (const [cx,cy] of [[2772,1332],[2806,1344],[2788,1376]]) {
  ell(g,cx,Y(cy),15,12,'#8a5a3a'); ell(g,cx,Y(cy)-4,12,8,'#a8764c');
  g.strokeStyle='rgba(60,40,24,0.7)'; g.lineWidth=2.4;
  g.beginPath(); g.ellipse(cx,Y(cy),15,12,0,0,6.29); g.stroke();
 }
 g.strokeStyle='rgba(255,255,255,0.65)'; g.lineWidth=3.4; for (let x=2840; x<3090; x += 44) {
  g.beginPath(); g.arc(x,Y(1306),17,0.3,2.8); g.stroke(); g.beginPath(); g.arc(x+20,Y(1226),15,3.4,5.9); g.stroke();
 }
 // --- Stone circle: rune ground,glowing rings,radial glyphs ---
 ell(g,1760,Y(2080),205,150*SQUASH,'rgba(126,140,100,0.65)');
 ell(g,1760,Y(2080),150,108*SQUASH,'rgba(150,158,118,0.55)');
 for (const [r,alpha,lw] of [[168,0.5,5],[128,0.65,4],[84,0.8,3.4]]) {
  g.strokeStyle=`rgba(255,164,72,${alpha})`; g.lineWidth=lw;
  g.beginPath(); g.ellipse(1760,Y(2080),r,r*0.72*SQUASH,0,0,6.29); g.stroke();
 }
 g.strokeStyle='rgba(255,190,100,0.75)'; g.lineWidth=3.4; for (let i=0; i<18; i++) {
  const a=(i/18)*Math.PI*2; const x1=1760+Math.cos(a)*138,y1=2080+Math.sin(a)*100;
  const x2=1760+Math.cos(a)*158,y2=2080+Math.sin(a)*114; g.beginPath(); g.moveTo(x1,Y(y1)); g.lineTo(x2,Y(y2));
  g.lineTo(x2+Math.cos(a+1.2)*11,Y(y2+Math.sin(a+1.2)*9)); g.stroke();
 }
 for (let i=0; i<60; i++) {
  const a=rand()*6.29,rr=30+rand()*150; circ(g,1760+Math.cos(a)*rr,Y(2080+Math.sin(a)*rr*0.72),
   1.8+rand()*2.4,'rgba(255,180,90,0.8)');
 }
 // --- Great Ember Tree leaf-fall ring ---
 const leafGrad=g.createRadialGradient(980,Y(560),30,980,Y(560),260);
 leafGrad.addColorStop(0,'rgba(232,150,52,0.42)'); leafGrad.addColorStop(0.6,'rgba(206,104,44,0.26)');
 leafGrad.addColorStop(1,'rgba(206,104,44,0)'); g.fillStyle=leafGrad;
 g.beginPath(); g.ellipse(980,Y(560),260,260*SQUASH,0,0,6.29); g.fill();
 const leafTones=['#e07a2e','#d9534f','#f2b84e','#c45a2e','#e8a83e']; for (let i=0; i<650; i++) {
  const a=rand()*6.29,rr=36+Math.pow(rand(),0.6)*225; ell(g,980+Math.cos(a)*rr,Y(560+Math.sin(a)*rr*0.8),
   3+rand()*4.4,2+rand()*2.6,leafTones[Math.floor(rand()*leafTones.length)]);
 }
 ell(g,1680,Y(452),96,58*SQUASH,'rgba(188,172,140,0.8)'); g.strokeStyle='rgba(116,90,56,0.55)'; g.lineWidth=3;
 g.beginPath(); g.ellipse(1680,Y(452),78,46*SQUASH,0,0,6.29); g.stroke(); const inWater=(x,y) =>
  (x>2225&&x<2410)||x>2820||y<250 ||
  Math.hypot((x-520)/315,(y-2050)/195)<1 ||
  Math.hypot((x-WF.x)/165,(y-WF.poolY)/82)<1 ||
  Math.hypot(x-1450,(y-1150)*1.4)<225; for (const f of buildFlowers()) {
  if (inWater(f.x,f.y)) continue; circ(g,f.x,Y(f.y),f.r+0.7,f.c); circ(g,f.x,Y(f.y),f.r*0.45,'#fff6d8');
 }
 for (let i=0; i<46; i++) { // wildflower drifts
  const cx=rand()*WORLD.w,cy=300+rand()*(WORLD.h-340); if (inWater(cx,cy)) continue;
  const tone=['#f2c14e','#e87a9a','#ffffff','#9a7ae8','#f28a5a'][Math.floor(rand()*5)]; for (let j=0; j<26; j++) {
   circ(g,cx+(rand()-0.5)*120,Y(cy+(rand()-0.5)*70),2+rand()*2.2,tone);
  }
 }
 g.lineWidth=2.2; for (let i=0; i<2400; i++) {
  const x=rand()*WORLD.w,y=260+rand()*(WORLD.h-270); if (inWater(x,y)) continue;
  g.strokeStyle=rand()<0.5 ? 'rgba(52,110,44,0.55)':'rgba(120,170,70,0.55)'; g.beginPath();
  g.moveTo(x,Y(y)); g.lineTo(x-3.4,Y(y)-8-rand()*7); g.moveTo(x+3.4,Y(y)); g.lineTo(x+6.4,Y(y)-7-rand()*7);
  g.moveTo(x,Y(y)); g.lineTo(x+1,Y(y)-10-rand()*7); g.stroke();
 }
 return c;
}
// --- Sprites. project(x,y,z) maps world to screen; s is the zoom. ---
export function drawTree(g,project,s,tree,time) {
 const [x,y]=project(tree.x,tree.y,0); const k=tree.s*s*1.28;
 const sway=Math.sin(time*0.0012+tree.x*0.01+tree.y*0.013)*2.4*k;
 ell(g,x+22*k,y+7*k,40*k,11*k,'rgba(34,58,28,0.30)'); ell(g,x+10*k,y+4*k,26*k,8*k,'rgba(34,58,28,0.28)');
 poly(g,[[x-5*k,y+2*k],[x-2.6*k,y-30*k], [x+2.6*k,y-30*k],[x+5*k,y+2*k]],'#6d4a2f');
 poly(g,[[x,y-30*k],[x+2.6*k,y-30*k],[x+5*k,y+2*k],[x,y+2*k]],'#54382a');
 g.strokeStyle='#5a3d28'; g.lineWidth=3.4*k; g.lineCap='round'; g.beginPath();
 g.moveTo(x-3*k,y); g.lineTo(x-10*k,y+4*k); g.moveTo(x+3*k,y); g.lineTo(x+11*k,y+4*k);
 g.moveTo(x,y-24*k); g.quadraticCurveTo(x-13*k,y-34*k,x-19*k,y-44*k); g.stroke(); if (tree.pine) {
  const greens=['#1f5c3c','#276b45','#317a4e','#3d8a58']; for (let i=0; i<4; i++) {
   const w=(56-i*11)*k; const top=y-(104-i*22)*k; const lean=sway*(0.4+i*0.35);
   poly(g,[[x+lean,top],[x-w/2,top+44*k],[x+w/2,top+44*k]],greens[i]);
   poly(g,[[x+lean,top],[x-w/2,top+44*k],[x-w*0.18,top+44*k]], 'rgba(150,220,150,0.20)');
   g.strokeStyle='rgba(18,52,34,0.5)'; g.lineWidth=2*k; g.beginPath(); g.moveTo(x-w/2,top+44*k);
   g.quadraticCurveTo(x,top+52*k,x+w/2,top+44*k); g.stroke();
  }
  circ(g,x+sway*1.6,y-106*k,3.4*k,'#7fc47a');
 } else {
  const palettes=tree.hue<0.52
   ? ['#3d7d34','#4d9440','#63ac4c','#7fc25e']
  :tree.hue<0.76
    ? ['#b97e26','#d99a30','#eab54a','#f6cf72']
   :['#a8442c','#c45534','#d97340','#eda05a']; const blobs=[[0,-78,34],[-28,-58,26],[28,-58,26],[-14,-42,24],
   [16,-40,23],[0,-56,29]]; blobs.forEach(([dx,dy,r])=>circ(g,x+dx*k+sway,y+dy*k+3*k,r*k,shade(palettes[0],0.72)));
  blobs.forEach(([dx,dy,r],i)=>{
   circ(g,x+dx*k+sway*(1+Math.abs(dx)*0.01),y+dy*k,r*k,palettes[i % 4]);
  }); ell(g,x-13*k+sway,y-88*k,17*k,11*k,'rgba(255,246,190,0.42)');
  ell(g,x+18*k+sway,y-70*k,11*k,7*k,'rgba(255,246,190,0.30)'); for (let i=0; i<9; i++) {
   const a=i*2.4+tree.x*0.05; circ(g,x+Math.cos(a)*26*k+sway,y-(52+(i % 4)*13)*k, 3.6*k,palettes[(i+2) % 4]);
  }
  if (tree.hue>=0.4&&tree.hue<0.52) { // orchard apples
   for (let i=0; i<6; i++) {
    const ax=x+Math.sin(i*2.4+tree.x)*27*k+sway; const ay=y-(46+(i % 3)*16)*k; circ(g,ax,ay,3.8*k,'#d9534f');
    circ(g,ax-1.2*k,ay-1.2*k,1.3*k,'rgba(255,255,255,0.75)');
   }
  }
 }
}
const AWNING_LABELS=new Set(['Inn','Market Hall','Bakery','Smithy']);
export function drawBuilding(g,project,s,b,night=0) {
 const [x,y]=project(b.x,b.y,0); const w=b.w*s*1.06,d=b.d*SQUASH*s,h=b.h*s*1.42; const baseY=y+d/2,topY=baseY-h;
 ell(g,x+20*s,baseY+9*s,w*0.68,d*0.36,'rgba(36,52,30,0.32)'); poly(g,[[x+w/2,y-d/2],[x+w/2+20*s,y-d/2-15*s],
  [x+w/2+20*s,baseY-h-15*s],[x+w/2,baseY-h]],shade(b.wall,0.74));
 poly(g,[[x+w/2+3*s,topY+h*0.34],[x+w/2+16*s,topY+h*0.34-10*s],
  [x+w/2+16*s,topY+h*0.62-10*s],[x+w/2+3*s,topY+h*0.62]], night>0.35 ? '#ffd97a':'#a8cdd8');
 const wallGrad=g.createLinearGradient(0,topY,0,baseY); wallGrad.addColorStop(0,shade(b.wall,1.06));
 wallGrad.addColorStop(1,shade(b.wall,0.88)); g.fillStyle=wallGrad; g.fillRect(x-w/2,topY,w,h);
 g.fillStyle='#9a8d78'; g.fillRect(x-w/2,baseY-13*s,w,13*s); g.strokeStyle='rgba(90,78,60,0.6)'; g.lineWidth=2*s;
 for (let i=1; i<7; i++) {
  g.beginPath(); g.moveTo(x-w/2+(w/7)*i,baseY-13*s); g.lineTo(x-w/2+(w/7)*i,baseY); g.stroke();
 }
 g.strokeStyle='rgba(104,72,42,0.75)'; g.lineWidth=4*s; g.strokeRect(x-w/2,topY,w,h-12*s); g.lineWidth=3*s;
 g.beginPath(); g.moveTo(x-w/2,topY+h*0.42); g.lineTo(x+w/2,topY+h*0.42);
 g.moveTo(x-w/2,topY+h*0.74); g.lineTo(x+w/2,topY+h*0.74); for (const fx of [-0.25,0.25]) {
  g.moveTo(x+w*fx,topY); g.lineTo(x+w*fx,baseY-12*s);
 }
 g.moveTo(x-w/2,topY+h*0.42); g.lineTo(x-w*0.25,topY); g.moveTo(x+w/2,topY+h*0.42); g.lineTo(x+w*0.25,topY);
 g.stroke(); const ry=topY,peakY=ry-d*0.78; poly(g,[[x,peakY],[x+w/2+17*s,ry+5*s],
  [x+w/2+37*s,ry-10*s],[x+20*s,peakY-15*s]],shade(b.roof,0.72));
 const roofGrad=g.createLinearGradient(0,peakY,0,ry+6*s); roofGrad.addColorStop(0,shade(b.roof,1.22));
 roofGrad.addColorStop(1,shade(b.roof,0.86)); poly(g,[[x-w/2-17*s,ry+5*s],[x,peakY],[x+w/2+17*s,ry+5*s]],roofGrad);
 g.strokeStyle='rgba(60,34,26,0.4)'; g.lineWidth=2.2*s; for (let i=1; i<5; i++) {
  const t=i/5; g.beginPath(); g.moveTo(x-(w/2+17*s)*(1-t),ry+5*s-(ry+5*s-peakY)*t);
  g.quadraticCurveTo(x,ry+12*s-(ry+5*s-peakY)*t, x+(w/2+17*s)*(1-t),ry+5*s-(ry+5*s-peakY)*t); g.stroke();
 }
 g.strokeStyle=shade(b.roof,0.6); g.lineWidth=5*s; g.lineCap='round';
 g.beginPath(); g.moveTo(x-4*s,peakY+2*s); g.lineTo(x+22*s,peakY-13*s); g.stroke();
 circ(g,x,peakY-3*s,4.6*s,'#f2c14e'); const chX=x+w*0.26,chY=peakY+d*0.22; g.fillStyle='#a08a76';
 g.fillRect(chX,chY-34*s,17*s,38*s); g.strokeStyle='rgba(96,72,54,0.6)'; g.lineWidth=2*s; for (let i=1; i<4; i++) {
  g.beginPath(); g.moveTo(chX,chY-34*s+i*9*s); g.lineTo(chX+17*s,chY-34*s+i*9*s); g.stroke();
 }
 g.fillStyle='#7d6a58'; g.fillRect(chX-3*s,chY-40*s,23*s,8*s); g.fillStyle='#5f4128'; g.beginPath();
 g.moveTo(x-13*s,baseY-12*s); g.lineTo(x-13*s,baseY-40*s); g.quadraticCurveTo(x,baseY-54*s,x+13*s,baseY-40*s);
 g.lineTo(x+13*s,baseY-12*s); g.closePath(); g.fill(); g.strokeStyle='rgba(40,26,16,0.6)'; g.lineWidth=2*s;
 g.beginPath(); g.moveTo(x,baseY-50*s); g.lineTo(x,baseY-12*s); g.stroke();
 circ(g,x+7*s,baseY-28*s,2.6*s,'#f2c14e'); g.fillStyle='#b0a28a'; g.fillRect(x-19*s,baseY-12*s,38*s,7*s);
 if (night>0.2) glow(g,x+24*s,baseY-44*s,46*s,'255,205,110',0.4*night);
 circ(g,x+24*s,baseY-44*s,4.4*s,night>0.2 ? '#ffcf7a':'#8a94a0'); const win=night>0.35 ? '#ffd97a':'#bfe0ea';
 for (const dx of [-w*0.33,w*0.33]) {
  const wy=topY+h*0.2; g.fillStyle=shade(b.roof,0.9); g.fillRect(x+dx-19*s,wy,8*s,26*s);
  g.fillRect(x+dx+11*s,wy,8*s,26*s); g.fillStyle=win; g.fillRect(x+dx-11*s,wy,22*s,26*s);
  if (night>0.35) glow(g,x+dx,wy+13*s,34*s,'255,217,122',0.32*night);
  g.strokeStyle='rgba(104,72,42,0.9)'; g.lineWidth=2.6*s; g.strokeRect(x+dx-11*s,wy,22*s,26*s); g.beginPath();
  g.moveTo(x+dx,wy); g.lineTo(x+dx,wy+26*s); g.moveTo(x+dx-11*s,wy+13*s); g.lineTo(x+dx+11*s,wy+13*s); g.stroke();
  g.fillStyle='#7d5c36'; g.fillRect(x+dx-15*s,wy+27*s,30*s,8*s); for (let i=0; i<6; i++) {
   circ(g,x+dx-12*s+i*5*s,wy+26*s,3.4*s, ['#e87a9a','#f2c14e','#c45a4a','#ffffff'][i % 4]);
   circ(g,x+dx-10*s+i*5*s,wy+30*s,2.8*s,'#4d8a4a');
  }
 }
 if (AWNING_LABELS.has(b.label)) {
  const awY=baseY-58*s; for (let i=0; i<6; i++) {
   poly(g,[[x-42*s+i*14*s,awY],[x-28*s+i*14*s,awY], [x-24*s+i*14*s,awY+17*s],[x-38*s+i*14*s,awY+17*s]],
    i % 2 ? '#f4ead2':b.roof);
  }
  g.strokeStyle='rgba(90,60,40,0.6)'; g.lineWidth=2*s;
  g.beginPath(); g.moveTo(x-38*s,awY+17*s); g.lineTo(x+46*s,awY+17*s); g.stroke();
 }
 if (b.label) {
  const signY=topY+h*0.5; g.strokeStyle='#5a4230'; g.lineWidth=3.4*s; g.beginPath();
  g.moveTo(x-w/2+2*s,signY-16*s); g.lineTo(x-w/2-26*s,signY-16*s);
  g.moveTo(x-w/2-22*s,signY-16*s); g.lineTo(x-w/2-22*s,signY-7*s); g.stroke();
  const label=b.label.replace(' Hall','').replace(' House','');
  g.font=`bold ${Math.max(9, 12.5 * s)}px Georgia, serif`; const tw=Math.max(46*s,g.measureText(label).width+16*s);
  rrect(g,x-w/2-22*s-tw/2,signY-7*s,tw,21*s,4*s,'#6d4a2f');
  rrect(g,x-w/2-22*s-tw/2+2.4*s,signY-4.6*s,tw-4.8*s,16.2*s,3*s,'#f0e0c0'); g.fillStyle='#5a3a22';
  g.textAlign='center'; g.textBaseline='middle'; g.fillText(label,x-w/2-22*s,signY+3.6*s);
 }
}
export function drawCastle(g,project,s,time,night=0) {
 const lm=LANDMARKS[0]; const [x,y]=project(lm.x,lm.y,0); const k=s*1.16;
 ell(g,x+26*k,y+82*k,235*k,50*k,'rgba(36,52,40,0.32)'); const wall='#c0b9a8',dark='#948d7e',roof='#5468a8';
 const brick=(x0,y0,wdt,hgt)=>{
  g.strokeStyle='rgba(110,104,92,0.4)'; g.lineWidth=2*k; for (let yy=y0+18*k; yy<y0+hgt; yy += 18*k) {
   g.beginPath(); g.moveTo(x0,yy); g.lineTo(x0+wdt,yy); g.stroke();
  }
 }; g.fillStyle='#ccc5b4'; g.fillRect(x-88*k,y-238*k,176*k,250*k); g.fillStyle='rgba(120,114,100,0.35)';
 g.fillRect(x+52*k,y-238*k,36*k,250*k); brick(x-88*k,y-238*k,176*k,210*k); g.fillStyle=dark;
 for (let i=0; i<7; i++) g.fillRect(x-88*k+i*26*k,y-260*k,16*k,24*k);
 const keepRoof=g.createLinearGradient(x-70*k,0,x+70*k,0);
 keepRoof.addColorStop(0,shade(roof,1.25)); keepRoof.addColorStop(1,shade(roof,0.75));
 poly(g,[[x,y-368*k],[x-70*k,y-256*k],[x+70*k,y-256*k]],keepRoof); for (const dx of [-88,88]) { // corner turrets
  g.fillStyle=wall; g.fillRect(x+dx*k-17*k,y-252*k,34*k,120*k); poly(g,[[x+dx*k,y-318*k],[x+dx*k-25*k,y-250*k],
   [x+dx*k+25*k,y-250*k]],shade(roof,0.9));
 }
 const bannerWave=Math.sin(time*0.003)*4*k; poly(g,[[x-17*k,y-246*k],[x+17*k,y-246*k],
  [x+15*k+bannerWave,y-158*k],[x,y-172*k], [x-15*k+bannerWave,y-158*k]],'#b03a3a');
 circ(g,x,y-214*k,10*k,'#f2c14e'); circ(g,x,y-214*k,5.4*k,'#e07a2e'); g.fillStyle=wall;
 g.fillRect(x-182*k,y-38*k,364*k,116*k); brick(x-182*k,y-38*k,364*k,116*k); g.fillStyle=dark;
 for (let i=0; i<14; i++) g.fillRect(x-182*k+i*27*k,y-58*k,16*k,22*k); g.fillStyle='rgba(120,114,100,0.3)';
 g.fillRect(x-182*k,y+58*k,364*k,20*k); g.fillStyle='#42332a'; g.beginPath();
 g.moveTo(x-32*k,y+78*k); g.lineTo(x-32*k,y+8*k); g.quadraticCurveTo(x,y-28*k,x+32*k,y+8*k);
 g.lineTo(x+32*k,y+78*k); g.closePath(); g.fill(); g.strokeStyle='rgba(190,180,160,0.55)'; g.lineWidth=2.6*k;
 for (let i=-2; i<=2; i++) {
  g.beginPath(); g.moveTo(x+i*12*k,y-14*k); g.lineTo(x+i*12*k,y+78*k); g.stroke();
 }
 for (const dx of [-52,52]) {
  if (night>0.2) glow(g,x+dx*k,y+6*k,58*k,'255,170,80',0.45*night); circ(g,x+dx*k,y+6*k,6*k,'#ffb84e');
  circ(g,x+dx*k,y+3*k,3.2*k,'#ffe9a0'); g.fillStyle='#5a4230'; g.fillRect(x+dx*k-2.4*k,y+10*k,4.8*k,16*k);
 }
 for (const dx of [-182,182]) {
  g.fillStyle=wall; g.fillRect(x+dx*k-42*k,y-184*k,84*k,262*k); g.fillStyle='rgba(120,114,100,0.4)';
  g.fillRect(x+dx*k+16*k,y-184*k,26*k,262*k); brick(x+dx*k-42*k,y-184*k,84*k,262*k); g.fillStyle=dark;
  g.fillRect(x+dx*k-48*k,y-196*k,96*k,16*k); const cone=g.createLinearGradient(x+dx*k-56*k,0,x+dx*k+56*k,0);
  cone.addColorStop(0,shade(roof,1.3)); cone.addColorStop(1,shade(roof,0.68));
  poly(g,[[x+dx*k,y-300*k],[x+dx*k-56*k,y-194*k], [x+dx*k+56*k,y-194*k]],cone);
  const wave=Math.sin(time*0.004+dx)*6*k; g.strokeStyle='#5a4a3a'; g.lineWidth=3.4*k;
  g.beginPath(); g.moveTo(x+dx*k,y-298*k); g.lineTo(x+dx*k,y-334*k); g.stroke();
  poly(g,[[x+dx*k,y-334*k],[x+dx*k+42*k,y-325*k+wave], [x+dx*k,y-312*k]],'#c45a4a');
 }
 const kw=Math.sin(time*0.0045)*7*k; g.strokeStyle='#5a4a3a'; g.lineWidth=3.6*k;
 g.beginPath(); g.moveTo(x,y-366*k); g.lineTo(x,y-406*k); g.stroke();
 poly(g,[[x,y-406*k],[x+50*k,y-396*k+kw],[x,y-382*k]],'#b03a3a'); circ(g,x+14*k,y-395*k+kw*0.4,4.6*k,'#f2c14e');
 const winCol=night>0.35 ? '#ffd97a':'#54687c'; for (const [dx,dy] of [[-56,-206],[56,-206],[-56,-128],[56,-128],
  [-182,-140],[182,-140],[-182,-64],[182,-64],[-116,-6],[116,-6]]) {
  if (night>0.35) glow(g,x+dx*k,y+dy*k+10*k,30*k,'255,217,122',0.3*night); g.fillStyle=winCol; g.beginPath();
  g.moveTo(x+dx*k-7*k,y+dy*k+22*k); g.lineTo(x+dx*k-7*k,y+dy*k+4*k);
  g.quadraticCurveTo(x+dx*k,y+dy*k-6*k,x+dx*k+7*k,y+dy*k+4*k); g.lineTo(x+dx*k+7*k,y+dy*k+22*k);
  g.closePath(); g.fill();
 }
 poly(g,[[x-34*k,y+78*k],[x+34*k,y+78*k], [x+44*k,y+128*k],[x-44*k,y+128*k]],'#9a7448');
 g.strokeStyle='rgba(80,56,30,0.8)'; g.lineWidth=3*k; for (let i=1; i<4; i++) {
  const yy=y+(78+i*12.5)*k,spread=(34+i*2.5)*k;
  g.beginPath(); g.moveTo(x-spread,yy); g.lineTo(x+spread,yy); g.stroke();
 }
 g.strokeStyle='#6d4a2f'; g.lineWidth=5*k;
 g.beginPath(); g.moveTo(x-36*k,y+74*k); g.lineTo(x-46*k,y+126*k); g.stroke();
 g.beginPath(); g.moveTo(x+36*k,y+74*k); g.lineTo(x+46*k,y+126*k); g.stroke();
}
export function drawLighthouse(g,project,s,time,night=0) {
 const lm=LANDMARKS[1]; const [x,y]=project(lm.x,lm.y,0); const k=s*1.14;
 ell(g,x+18*k,y+38*k,92*k,24*k,'rgba(36,52,40,0.32)');
 for (const [dx,r] of [[-64,36],[0,48],[66,34],[-30,26],[38,24]]) {
  ell(g,x+dx*k,y+28*k,r*k,r*0.55*k,'#8b948c');
  ell(g,x+dx*k-r*0.3*k,y+20*k,r*0.5*k,r*0.26*k,'rgba(255,255,255,0.35)');
 }
 g.strokeStyle='rgba(255,255,255,0.7)'; g.lineWidth=3.4*k;
 g.beginPath(); g.ellipse(x,y+42*k,104*k,20*k,0,0.25,2.9); g.stroke();
 const bands=['#f0e9da','#c4503f','#f0e9da','#c4503f','#f0e9da','#c4503f']; const bandH=56; bands.forEach((col,i)=>{
  const y0=y+24*k-i*bandH*k; const w0=(50-i*3.6)*k,w1=(46.4-i*3.6)*k;
  poly(g,[[x-w0,y0],[x+w0,y0],[x+w1,y0-bandH*k],[x-w1,y0-bandH*k]],col);
  poly(g,[[x+w0*0.35,y0],[x+w0,y0],[x+w1,y0-bandH*k], [x+w1*0.35,y0-bandH*k]],'rgba(90,70,60,0.18)');
  poly(g,[[x-w0,y0],[x-w0*0.55,y0],[x-w1*0.55,y0-bandH*k], [x-w1,y0-bandH*k]],'rgba(255,255,255,0.28)');
 }); g.fillStyle='#4a3a2c'; g.beginPath(); g.moveTo(x-12*k,y+24*k); g.lineTo(x-12*k,y-12*k);
 g.quadraticCurveTo(x,y-24*k,x+12*k,y-12*k); g.lineTo(x+12*k,y+24*k); g.closePath(); g.fill();
 circ(g,x+6*k,y+2*k,2.6*k,'#f2c14e'); for (const wy of [-96,-208]) {
  g.fillStyle=night>0.35 ? '#ffd97a':'#54687c'; g.fillRect(x-7*k,y+wy*k,14*k,20*k);
  g.strokeStyle='rgba(70,50,40,0.7)'; g.lineWidth=2.2*k; g.strokeRect(x-7*k,y+wy*k,14*k,20*k);
 }
 const lampY=y-(24+6*bandH+16)*k; if (night>0.18) {
  const ang=time*0.00045; for (const dir of [0,Math.PI]) {
   const grad=g.createRadialGradient(x,lampY,0,x,lampY,560*k);
   grad.addColorStop(0,`rgba(255,232,150,${0.62 * night})`);
   grad.addColorStop(0.5,`rgba(255,232,150,${0.26 * night})`); grad.addColorStop(1,'rgba(255,232,150,0)');
   g.fillStyle=grad; g.beginPath(); g.moveTo(x,lampY); g.arc(x,lampY,560*k,ang+dir-0.14,ang+dir+0.14);
   g.closePath(); g.fill();
  }
  glow(g,x,lampY,120*k,'255,233,160',0.65*night);
 }
 g.fillStyle='#3a4a5a'; g.fillRect(x-38*k,lampY+14*k,76*k,10*k); g.strokeStyle='#3a4a5a'; g.lineWidth=2.6*k;
 for (let i=-3; i<=3; i++) {
  g.beginPath(); g.moveTo(x+i*11*k,lampY+14*k); g.lineTo(x+i*11*k,lampY+2*k); g.stroke();
 }
 g.fillRect(x-27*k,lampY-16*k,54*k,32*k); g.fillStyle=night>0.18 ? '#ffe9a0':'#cfe8f2';
 g.fillRect(x-18*k,lampY-11*k,36*k,22*k); g.strokeStyle='#3a4a5a'; g.lineWidth=2.6*k;
 g.beginPath(); g.moveTo(x,lampY-11*k); g.lineTo(x,lampY+11*k); g.stroke();
 poly(g,[[x,lampY-56*k],[x-36*k,lampY-15*k],[x+36*k,lampY-15*k]],'#c4503f'); circ(g,x,lampY-58*k,4.4*k,'#f2c14e');
}
export function drawWindmill(g,project,s,time) {
 const lm=LANDMARKS[2]; const [x,y]=project(lm.x,lm.y,0); const k=s*1.18;
 ell(g,x+16*k,y+42*k,84*k,21*k,'rgba(36,52,30,0.32)'); const towerGrad=g.createLinearGradient(x-52*k,0,x+52*k,0);
 towerGrad.addColorStop(0,'#f2e6ca'); towerGrad.addColorStop(0.6,'#e2d2ae'); towerGrad.addColorStop(1,'#bfa87e');
 poly(g,[[x-52*k,y+38*k],[x-32*k,y-178*k], [x+32*k,y-178*k],[x+52*k,y+38*k]],towerGrad);
 g.strokeStyle='rgba(140,110,70,0.4)'; g.lineWidth=2.4*k; for (const fy of [-120,-64,-8]) {
  const halfW=(40-fy*0.09)*k; g.beginPath(); g.moveTo(x-halfW,y+fy*k); g.lineTo(x+halfW,y+fy*k); g.stroke();
 }
 ell(g,x,y-168*k,46*k,12*k,'#8a6238'); ell(g,x,y-174*k,46*k,12*k,'#a87c4c');
 const capGrad=g.createLinearGradient(x-46*k,0,x+46*k,0);
 capGrad.addColorStop(0,'#a8764c'); capGrad.addColorStop(1,'#6d4a2f');
 poly(g,[[x,y-238*k],[x-46*k,y-176*k],[x+46*k,y-176*k]],capGrad);
 g.strokeStyle='rgba(80,52,30,0.55)'; g.lineWidth=2.2*k; for (let i=1; i<4; i++) {
  const t=i/4; g.beginPath(); g.moveTo(x-46*k*(1-t),y-176*k-62*k*t); g.lineTo(x+46*k*(1-t),y-176*k-62*k*t);
  g.stroke();
 }
 circ(g,x,y-240*k,4.6*k,'#f2c14e'); g.fillStyle='#5f4128'; g.beginPath();
 g.moveTo(x-14*k,y+38*k); g.lineTo(x-14*k,y+2*k); g.quadraticCurveTo(x,y-12*k,x+14*k,y+2*k);
 g.lineTo(x+14*k,y+38*k); g.closePath(); g.fill(); circ(g,x+7*k,y+18*k,2.6*k,'#f2c14e');
 for (const wy of [-116,-56]) {
  g.fillStyle='#bfe0ea'; g.fillRect(x-10*k,y+wy*k,20*k,22*k);
  g.strokeStyle='rgba(104,72,42,0.85)'; g.lineWidth=2.6*k; g.strokeRect(x-10*k,y+wy*k,20*k,22*k);
  g.beginPath(); g.moveTo(x,y+wy*k); g.lineTo(x,y+(wy+22)*k); g.stroke();
 }
 for (const [dx,r] of [[-44,15],[-26,12],[40,13]]) {
  ell(g,x+dx*k,y+34*k,r*k,r*0.78*k,'#c8a876'); ell(g,x+dx*k,y+26*k,r*0.55*k,r*0.4*k,'#dcbc86');
 }
 const hubY=y-190*k; const ang=time*0.0006; for (let i=0; i<4; i++) {
  const a=ang+(i*Math.PI)/2+0.4; const ex=x+Math.cos(a)*132*k,ey=hubY+Math.sin(a)*132*k;
  const px=Math.cos(a+Math.PI/2)*32*k,py=Math.sin(a+Math.PI/2)*32*k;
  const ix=x+Math.cos(a)*40*k,iy=hubY+Math.sin(a)*40*k; poly(g,[[ix,iy],[ex,ey],[ex+px,ey+py],[ix+px,iy+py]],
   'rgba(250,244,224,0.94)'); g.strokeStyle='rgba(125,92,54,0.75)'; g.lineWidth=2.2*k; for (let j=1; j<4; j++) {
   const t=j/4; g.beginPath(); g.moveTo(ix+(ex-ix)*t,iy+(ey-iy)*t); g.lineTo(ix+(ex-ix)*t+px,iy+(ey-iy)*t+py);
   g.stroke();
  }
  g.strokeStyle='#7d5c36'; g.lineWidth=6*k; g.lineCap='round';
  g.beginPath(); g.moveTo(x,hubY); g.lineTo(ex,ey); g.stroke();
 }
 circ(g,x,hubY,11*k,'#5a4230'); circ(g,x,hubY,5*k,'#a87c4c');
}
export function drawStones(g,project,s,time,night=0) {
 const lm=LANDMARKS[3]; const k=s; const [cx,cy]=project(lm.x,lm.y,0); const pulse0=0.6+Math.sin(time*0.0022)*0.4;
 glow(g,cx,cy-24*k,215*k,'255,170,80',(0.10+night*0.20)*pulse0);
 g.strokeStyle=`rgba(255,180,90,${0.35 + pulse0 * 0.3})`; g.lineWidth=3.4*k;
 g.beginPath(); g.ellipse(cx,cy,148*k,106*k,0,0,6.29); g.stroke();
 ell(g,cx+6*k,cy+8*k,44*k,13*k,'rgba(36,52,40,0.3)'); poly(g,[[cx-34*k,cy+6*k],[cx-26*k,cy-26*k],
  [cx+26*k,cy-26*k],[cx+34*k,cy+6*k]],'#9aa39b'); ell(g,cx,cy-26*k,27*k,9*k,'#aeb6ab');
 const flick=Math.sin(time*0.014)*3*k; glow(g,cx,cy-44*k,62*k,'255,170,80',0.4+night*0.35);
 poly(g,[[cx-11*k,cy-28*k],[cx+flick,cy-66*k],[cx+11*k,cy-28*k]],'#f07a2e');
 poly(g,[[cx-6.5*k,cy-28*k],[cx+flick*0.6,cy-52*k],[cx+6.5*k,cy-28*k]],'#ffb84e');
 circ(g,cx,cy-34*k,4.4*k,'#ffe9a0'); const stones=[]; for (let i=0; i<9; i++) {
  const a=(i/9)*Math.PI*2; stones.push({ i,wx: lm.x+Math.cos(a)*132,wy: lm.y+Math.sin(a)*94 });
 }
 stones.sort((p,q)=>p.wy-q.wy); for (const { i,wx,wy } of stones) {
  const [x,y]=project(wx,wy,0); const h=(102+(i % 3)*30)*k; const wHalf=(19+(i % 2)*4)*k;
  ell(g,x+12*k,y+7*k,34*k,10*k,'rgba(36,52,40,0.32)'); const grad=g.createLinearGradient(x-wHalf,0,x+wHalf,0);
  grad.addColorStop(0,i % 2 ? '#a8b2a4':'#bcc4b4'); grad.addColorStop(1,i % 2 ? '#7d877c':'#8b9484');
  g.fillStyle=grad; g.beginPath(); g.moveTo(x-wHalf,y); g.lineTo(x-wHalf*0.78,y-h);
  g.quadraticCurveTo(x,y-h-18*k,x+wHalf*0.82,y-h+8*k); g.lineTo(x+wHalf,y); g.closePath(); g.fill();
  g.strokeStyle='rgba(70,84,72,0.55)'; g.lineWidth=2.2*k; g.stroke();
  ell(g,x-wHalf*0.55,y-h*0.22,wHalf*0.5,h*0.2,'rgba(74,128,72,0.5)');
  ell(g,x+wHalf*0.4,y-h*0.1,wHalf*0.42,h*0.12,'rgba(90,146,80,0.45)');
  const pulse=0.55+Math.sin(time*0.003+i*1.3)*0.45; const ry=y-h*0.64;
  glow(g,x,ry,30*k,'255,160,70',(0.25+night*0.4)*pulse);
  g.strokeStyle=`rgba(255,${150 + Math.floor(pulse * 60)},60,${0.65 + pulse * 0.35})`;
  g.lineWidth=3.4*k; g.lineCap='round'; g.beginPath(); g.moveTo(x,ry-17*k); g.lineTo(x,ry+17*k);
  g.moveTo(x,ry-12*k); g.lineTo(x+10*k,ry-3*k); g.moveTo(x,ry-2*k); g.lineTo(x-10*k,ry+7*k); g.stroke();
  circ(g,x,ry,4.6*k,`rgba(255,210,120,${0.7 + pulse * 0.3})`);
 }
}
export function drawShrine(g,project,s,time=0) {
 const lm=LANDMARKS[4]; const [x,y]=project(lm.x,lm.y,0); const k=s*1.22;
 ell(g,x+14*k,y+10*k,86*k,20*k,'rgba(36,52,40,0.32)'); g.fillStyle='#a89a82'; g.fillRect(x-58*k,y-8*k,116*k,10*k);
 g.fillStyle='#bdb096'; g.fillRect(x-48*k,y-17*k,96*k,10*k); g.fillStyle='#7d4a34';
 g.fillRect(x-58*k,y-104*k,13*k,90*k); g.fillRect(x+45*k,y-104*k,13*k,90*k); g.fillStyle='rgba(60,34,24,0.35)';
 g.fillRect(x+53*k,y-104*k,5*k,90*k); g.fillStyle='#8a563c'; g.fillRect(x-58*k,y-82*k,116*k,9*k);
 const roofGrad=g.createLinearGradient(0,y-152*k,0,y-96*k);
 roofGrad.addColorStop(0,'#c4553f'); roofGrad.addColorStop(1,'#8f3a30'); g.fillStyle=roofGrad; g.beginPath();
 g.moveTo(x-92*k,y-102*k); g.quadraticCurveTo(x,y-156*k,x+92*k,y-102*k); g.lineTo(x+74*k,y-86*k);
 g.quadraticCurveTo(x,y-124*k,x-74*k,y-86*k); g.closePath(); g.fill();
 g.strokeStyle='rgba(90,40,32,0.55)'; g.lineWidth=2.4*k; for (let i=-3; i<=3; i++) {
  g.beginPath(); g.moveTo(x+i*22*k,y-128*k+Math.abs(i)*7*k); g.lineTo(x+i*24*k,y-96*k+Math.abs(i)*3*k); g.stroke();
 }
 circ(g,x,y-140*k,6*k,'#f2c14e'); for (const dx of [-44,44]) {
  const sway=Math.sin(time*0.003+dx)*2.4*k; g.strokeStyle='#5a4230'; g.lineWidth=2.2*k;
  g.beginPath(); g.moveTo(x+dx*k,y-96*k); g.lineTo(x+dx*k+sway,y-82*k); g.stroke();
  glow(g,x+dx*k+sway,y-70*k,34*k,'255,190,110',0.4); ell(g,x+dx*k+sway,y-70*k,10*k,12.5*k,'#f6d9a0');
  g.strokeStyle='rgba(180,120,60,0.7)'; g.lineWidth=1.8*k;
  g.beginPath(); g.ellipse(x+dx*k+sway,y-70*k,10*k,12.5*k,0,0,6.29); g.stroke();
  g.beginPath(); g.moveTo(x+dx*k+sway-10*k,y-70*k); g.lineTo(x+dx*k+sway+10*k,y-70*k); g.stroke();
 }
 g.fillStyle='#cfc8b8'; g.fillRect(x-32*k,y-56*k,64*k,40*k); g.fillStyle='rgba(120,112,96,0.4)';
 g.fillRect(x+18*k,y-56*k,14*k,40*k); g.fillStyle='#8a6a48'; g.fillRect(x-38*k,y-64*k,76*k,9*k);
 for (const dx of [-24,24]) {
  ell(g,x+dx*k,y-66*k,11*k,5*k,'#7d5c36'); circ(g,x+dx*k-4*k,y-70*k,4*k,'#e07a2e');
  circ(g,x+dx*k+4*k,y-71*k,4*k,'#f2b84e');
 }
 const flick=Math.sin(time*0.015)*2.6*k; glow(g,x,y-80*k,52*k,'255,170,80',0.5);
 poly(g,[[x-10*k,y-64*k],[x+flick,y-98*k],[x+10*k,y-64*k]],'#f07a2e');
 poly(g,[[x-5.6*k,y-64*k],[x+flick*0.6,y-86*k],[x+5.6*k,y-64*k]],'#ffb84e'); circ(g,x,y-70*k,4*k,'#ffe9a0');
 for (const [dx,col] of [[-52,'#e87a9a'],[52,'#f2c14e'],[-52,'#9a7ae8']]) {
  const ry=dx<0&&col==='#9a7ae8' ? -44:-58; poly(g,[[x+dx*k,y+ry*k],[x+(dx+14)*k,y+(ry+6)*k],
   [x+(dx+4)*k,y+(ry+20)*k]],col);
 }
}
export function drawPerson(g,project,s,p,time) {
 const [x,y]=project(p.x,p.y,0); const k=s*(p.scale||1)*1.08;
 const bob=p.moving ? Math.abs(Math.sin(time*0.012+(p.phase||0)))*4*k
 :Math.sin(time*0.002+(p.phase||0))*1.2*k; const face=p.face||1;
 ell(g,x+4*k,y+4*k,19*k,6.5*k,'rgba(36,52,30,0.34)');
 const stride=p.moving ? Math.sin(time*0.012+(p.phase||0))*8.5*k:0;
 g.strokeStyle='#453a32'; g.lineWidth=6.4*k; g.lineCap='round'; g.beginPath();
 g.moveTo(x-4.4*k,y-17*k-bob); g.lineTo(x-5.4*k+stride,y-2*k);
 g.moveTo(x+4.4*k,y-17*k-bob); g.lineTo(x+5.4*k-stride,y-2*k); g.stroke(); g.fillStyle='#3a2e26';
 ell(g,x-5.4*k+stride+face*2*k,y-1.4*k,5.4*k,3*k,'#3a2e26');
 ell(g,x+5.4*k-stride+face*2*k,y-1.4*k,5.4*k,3*k,'#3a2e26'); const cloakPath=()=>{
  g.beginPath(); g.moveTo(x,y-54*k-bob); g.quadraticCurveTo(x+18.5*k,y-46*k-bob,x+15*k,y-12*k-bob);
  g.quadraticCurveTo(x,y-5.4*k-bob,x-15*k,y-12*k-bob); g.quadraticCurveTo(x-18.5*k,y-46*k-bob,x,y-54*k-bob);
  g.closePath();
 }; cloakPath(); g.fillStyle=p.cloak; g.fill(); g.strokeStyle=shade(p.cloak,0.55); g.lineWidth=2.4*k; g.stroke();
 g.fillStyle='rgba(255,255,255,0.20)'; g.beginPath(); g.moveTo(x-2*k,y-53*k-bob);
 g.quadraticCurveTo(x+10*k,y-42*k-bob,x+8*k,y-14*k-bob); g.lineTo(x-2*k,y-11*k-bob); g.closePath(); g.fill();
 g.fillStyle='rgba(0,0,0,0.16)'; g.beginPath(); g.moveTo(x-14*k,y-13*k-bob);
 g.quadraticCurveTo(x,y-6*k-bob,x+14*k,y-13*k-bob); g.lineTo(x+13*k,y-19*k-bob);
 g.quadraticCurveTo(x,y-13*k-bob,x-13*k,y-19*k-bob); g.closePath(); g.fill(); g.fillStyle='#6d4a2f';
 g.fillRect(x-12.6*k,y-27*k-bob,25.2*k,5.4*k); g.fillStyle='#f2c14e'; g.fillRect(x-3*k,y-26.4*k-bob,6*k,4.2*k);
 g.fillStyle='#a4763f'; rrect(g,x+face*9*k-6.4*k,y-25*k-bob,12.8*k,11.6*k,2.6*k,'#a4763f'); g.fillStyle='#8a6238';
 g.fillRect(x+face*9*k-6.4*k,y-25*k-bob,12.8*k,4.4*k);
 const swing=p.moving ? Math.sin(time*0.012+(p.phase||0))*7*k:0; g.strokeStyle=shade(p.cloak,0.8); g.lineWidth=7*k;
 g.beginPath(); g.moveTo(x-11.6*k,y-47*k-bob); g.lineTo(x-17*k,y-27*k-bob+swing); g.stroke();
 const handX=x+(p.sword ? face*21*k:17*k); const handY=y-(p.sword ? 34:27)*k-bob-swing; g.beginPath();
 g.moveTo(x+11.6*k,y-47*k-bob); g.lineTo(handX,handY); g.stroke(); circ(g,x-17*k,y-27*k-bob+swing,3.8*k,'#f0c8a0');
 circ(g,handX,handY,3.8*k,'#f0c8a0'); if (p.sword) {
  const shX=x-face*19*k,shY=y-34*k-bob+swing; circ(g,shX,shY,13.5*k,'#7d5c36'); circ(g,shX,shY,11.4*k,'#a8764c');
  circ(g,shX,shY,8*k,'#b03a3a'); circ(g,shX,shY,3.6*k,'#f2c14e');
  g.strokeStyle='rgba(70,48,28,0.8)'; g.lineWidth=2*k; g.beginPath(); g.arc(shX,shY,13.5*k,0,6.29); g.stroke();
  const tipX=handX+face*30*k,tipY=handY-26*k; const bladeGrad=g.createLinearGradient(handX,handY,tipX,tipY);
  bladeGrad.addColorStop(0,'#c8d4dc'); bladeGrad.addColorStop(1,'#f4f9fc');
  poly(g,[[handX-face*2.6*k,handY+3*k],[tipX,tipY], [handX+face*3.4*k,handY-2.4*k]],bladeGrad);
  g.strokeStyle='#f2c14e'; g.lineWidth=3.6*k; g.beginPath(); g.moveTo(handX-face*5*k,handY-5*k);
  g.lineTo(handX+face*6*k,handY+5*k); g.stroke(); g.strokeStyle='#5a4230'; g.lineWidth=4*k;
  g.beginPath(); g.moveTo(handX,handY); g.lineTo(handX-face*7*k,handY+7*k); g.stroke();
  circ(g,handX-face*8*k,handY+8*k,2.8*k,'#f2c14e');
 }
 circ(g,x,y-64*k-bob,12.2*k,'#f0c8a0'); g.strokeStyle='rgba(150,104,70,0.65)'; g.lineWidth=1.8*k;
 g.beginPath(); g.arc(x,y-64*k-bob,12.2*k,0,6.29); g.stroke(); g.fillStyle=p.hair||'#5a4230';
 g.beginPath(); g.arc(x,y-68*k-bob,12.2*k,Math.PI*1.0,Math.PI*2.0); g.fill();
 g.fillRect(x-12.2*k,y-68*k-bob,4.4*k,14*k); g.fillRect(x+7.8*k,y-68*k-bob,4.4*k,14*k);
 ell(g,x-5*k,y-75*k-bob,5.4*k,3*k,'rgba(255,240,210,0.4)');
 ell(g,x+face*8.6*k,y-58.6*k-bob,3*k,2*k,'rgba(240,140,130,0.55)'); g.fillStyle='#33261e';
 circ(g,x+face*4.2*k,y-63*k-bob,1.8*k,'#33261e'); circ(g,x+face*9.4*k,y-63*k-bob,1.8*k,'#33261e'); if (p.scarf) {
  g.fillStyle=p.scarf; rrect(g,x-10.6*k,y-56*k-bob,21.2*k,6.6*k,3*k,p.scarf); poly(g,[[x-face*8*k,y-51*k-bob],
   [x-face*22*k,y-34*k-bob+Math.sin(time*0.006)*3.4*k], [x-face*10*k,y-31*k-bob]],shade(p.scarf,0.88));
 }
}
export function drawCart(g,project,s,cart,time) {
 const [x,y]=project(cart.x,cart.y,0); const k=s*1.06; const face=cart.face||1;
 const bob=cart.moving ? Math.abs(Math.sin(time*0.014))*2.5*k:0;
 ell(g,x+6*k,y+10*k,82*k,16*k,'rgba(36,52,30,0.34)'); const hx=x+face*58*k,hy=y-36*k-bob;
 g.strokeStyle='#7a5a40'; g.lineWidth=7.4*k; g.lineCap='round';
 const gallop=cart.moving ? Math.sin(time*0.016)*12*k:0; g.beginPath();
 g.moveTo(hx-20*k,hy+16*k); g.lineTo(hx-24*k+gallop,y+4*k); g.moveTo(hx-8*k,hy+18*k); g.lineTo(hx-4*k-gallop,y+4*k);
 g.moveTo(hx+22*k,hy+16*k); g.lineTo(hx+26*k-gallop,y+4*k);
 g.moveTo(hx+32*k,hy+14*k); g.lineTo(hx+38*k+gallop,y+4*k); g.stroke(); ell(g,hx,hy,42*k,22*k,'#96684a');
 ell(g,hx-8*k,hy-9*k,25*k,10.5*k,'rgba(255,235,200,0.28)');
 ell(g,hx+face*6*k,hy-16*k,20*k,9*k,'#b03a3a'); // saddle blanket
 g.strokeStyle='#96684a'; g.lineWidth=18*k; g.beginPath(); g.moveTo(hx+face*30*k,hy-8*k);
 g.lineTo(hx+face*52*k,hy-36*k); g.stroke(); g.fillStyle='#a4765a'; g.beginPath();
 g.ellipse(hx+face*64*k,hy-36*k,18*k,10.5*k,face*0.5,0,6.29); g.fill();
 poly(g,[[hx+face*45*k,hy-54*k],[hx+face*53*k,hy-69*k], [hx+face*58*k,hy-52*k]],'#5a4230');
 g.strokeStyle='#4a3428'; g.lineWidth=8.4*k; g.beginPath(); g.moveTo(hx+face*41*k,hy-50*k);
 g.quadraticCurveTo(hx+face*22*k,hy-32*k,hx+face*26*k,hy-8*k); g.moveTo(hx-face*39*k,hy-10*k);
 g.quadraticCurveTo(hx-face*56*k,hy+8*k,hx-face*50*k,hy+32*k); g.stroke();
 circ(g,hx+face*60*k,hy-40*k,2.8*k,'#2e2119'); circ(g,hx+face*76*k,hy-29*k,2.2*k,'#5a4230');
 g.strokeStyle='#6d4a2f'; g.lineWidth=4.2*k; g.beginPath(); g.moveTo(x+face*6*k,y-27*k);
 g.lineTo(hx-face*26*k,hy+6*k); g.stroke(); g.strokeStyle='rgba(90,66,48,0.8)'; g.lineWidth=2.4*k; g.beginPath();
 g.moveTo(x-face*10*k,y-52*k-bob); g.quadraticCurveTo(hx-face*6*k,hy-44*k,hx+face*58*k,hy-34*k); g.stroke();
 const cx=x-face*34*k,cy=y-31*k-bob; g.fillStyle='#8a6238'; g.fillRect(cx-44*k,cy-17*k,88*k,28*k);
 g.strokeStyle='rgba(80,56,30,0.75)'; g.lineWidth=2.6*k; for (let i=1; i<4; i++) {
  g.beginPath(); g.moveTo(cx-44*k,cy-17*k+i*7.4*k); g.lineTo(cx+44*k,cy-17*k+i*7.4*k); g.stroke();
 }
 g.strokeRect(cx-44*k,cy-17*k,88*k,28*k); g.fillStyle='#b5772e'; g.fillRect(cx-36*k,cy-43*k,32*k,28*k);
 g.strokeRect(cx-36*k,cy-43*k,32*k,28*k);
 g.beginPath(); g.moveTo(cx-36*k,cy-43*k); g.lineTo(cx-4*k,cy-15*k); g.stroke();
 ell(g,cx+23*k,cy-28*k,21*k,14*k,'#7a9a5a'); ell(g,cx+18*k,cy-34*k,12*k,8*k,'#93b46e');
 for (let i=0; i<5; i++) { // canopy stripes
  const t0=i/5,t1=(i+1)/5; const arcPt=(t)=>[cx-42*k+84*k*t, cy-32*k-Math.sin(t*Math.PI)*56*k];
  const [ax,ay]=arcPt(t0),[bx,by]=arcPt(t1); poly(g,[[ax,ay],[bx,by],[bx,by+20*k],[ax,ay+20*k]],
   i % 2 ? 'rgba(196,90,74,0.92)':'rgba(244,234,210,0.94)');
 }
 g.strokeStyle='#6d4a2f'; g.lineWidth=4.2*k; g.beginPath(); g.moveTo(cx-40*k,cy-15*k);
 g.quadraticCurveTo(cx,cy-92*k,cx+40*k,cy-15*k); g.stroke(); for (const dx of [-31,31]) {
  const wx=cx+dx*k,wy=y+2*k; g.strokeStyle='#5a4230'; g.lineWidth=5.4*k;
  g.beginPath(); g.arc(wx,wy-15*k,17*k,0,6.29); g.stroke(); const rot=cart.moving ? time*0.01:0.6;
  g.lineWidth=3.2*k; for (let i=0; i<3; i++) {
   const a=rot+(i*Math.PI)/3; g.beginPath(); g.moveTo(wx-Math.cos(a)*16*k,wy-15*k-Math.sin(a)*16*k);
   g.lineTo(wx+Math.cos(a)*16*k,wy-15*k+Math.sin(a)*16*k); g.stroke();
  }
  circ(g,wx,wy-15*k,4*k,'#f2c14e');
 }
 glow(g,cx-face*48*k,cy-30*k,30*k,'255,205,110',0.35); circ(g,cx-face*48*k,cy-30*k,4.6*k,'#ffcf7a');
}
export function drawLantern(g,project,s,l,lit,time,night=0) {
 const [x,y]=project(l.x,l.y,0); const k=s*1.12; ell(g,x+5*k,y+4*k,15*k,5*k,'rgba(36,52,30,0.32)');
 g.fillStyle='#4a4238'; g.fillRect(x-3*k,y-70*k,6*k,70*k); g.fillRect(x-8*k,y-6*k,16*k,7*k);
 g.strokeStyle='#4a4238'; g.lineWidth=4.4*k; g.lineCap='round'; g.beginPath(); g.moveTo(x,y-70*k);
 g.quadraticCurveTo(x+14*k,y-74*k,x+18*k,y-64*k); g.stroke(); circ(g,x,y-73*k,3.6*k,'#f2c14e');
 const lx=x+18*k,ly=y-48*k; if (lit) {
  const flicker=0.85+Math.sin(time*0.02+l.x)*0.15; glow(g,lx,ly,104*k,'255,205,110',(0.34+night*0.44)*flicker);
  glow(g,lx,ly,40*k,'255,225,160',(0.4+night*0.4)*flicker);
 }
 g.fillStyle='#3a342c'; g.fillRect(lx-10*k,ly-14*k,20*k,27*k); g.fillStyle=lit ? '#ffcf7a':'#8a94a0';
 g.fillRect(lx-6.6*k,ly-10.6*k,13.2*k,20*k); if (lit) circ(g,lx,ly,3.6*k,'#fff3c8');
 g.strokeStyle='rgba(58,52,44,0.8)'; g.lineWidth=2*k;
 g.beginPath(); g.moveTo(lx,ly-10.6*k); g.lineTo(lx,ly+9.4*k); g.stroke();
 poly(g,[[lx,ly-25*k],[lx-14*k,ly-13*k],[lx+14*k,ly-13*k]],'#3a342c'); circ(g,lx,ly-26*k,2.8*k,'#f2c14e');
}
// --- New sprites for the expanded vale ---
export function drawEnemy(g,project,s,e,time) {
 const [bx,by]=project(e.x,e.y,0); const k=s; const face=(e.face||1)<0 ? -1:1; const hit=(e.hitT||0)>0;
 const jitter=hit ? Math.sin(time*0.09)*3.4*k:0; const x=bx+jitter,y=by;
 ell(g,bx+4*k,by+4*k,(e.kind==='wolf' ? 34:24)*k,8*k,'rgba(36,52,30,0.36)'); if (e.kind==='wolf') {
  const run=e.moving ? Math.sin(time*0.02+e.x*0.01):0; const bodyY=y-30*k-Math.abs(run)*3*k;
  g.strokeStyle='#5d6068'; g.lineWidth=8*k; g.lineCap='round'; g.beginPath(); g.moveTo(x-face*34*k,bodyY-6*k);
  g.quadraticCurveTo(x-face*52*k,bodyY-16*k+Math.sin(time*0.01)*4*k, x-face*56*k,bodyY+6*k); g.stroke();
  g.strokeStyle='#4c4f57'; g.lineWidth=6.4*k; const legs=[[-24,run],[-13,-run],[18,-run],[29,run]];
  for (const [dx,ph] of legs) {
   g.beginPath(); g.moveTo(x+face*dx*k,bodyY+12*k); g.lineTo(x+face*(dx+ph*13)*k,y-1*k-Math.max(0,ph)*5*k);
   g.stroke(); ell(g,x+face*(dx+ph*13+3)*k,y-1*k-Math.max(0,ph)*5*k, 5*k,2.8*k,'#3c3f46');
  }
  ell(g,x,bodyY,40*k,19*k,hit ? '#e8ecf2':'#6d7078');
  ell(g,x-face*3*k,bodyY-9*k,33*k,12*k,hit ? '#f4f7fa':'#54575f');
  ell(g,x+face*4*k,bodyY+10*k,28*k,9*k,hit ? '#ffffff':'#9aa0a8');
  ell(g,x+face*30*k,bodyY-8*k,17*k,16*k,hit ? '#eef2f6':'#5d6068'); const hx=x+face*48*k,hy=bodyY-18*k;
  poly(g,[[hx-face*10*k,hy-8*k],[hx-face*13*k,hy-26*k], [hx-face*1*k,hy-14*k]],hit ? '#e8ecf2':'#54575f');
  poly(g,[[hx+face*2*k,hy-12*k],[hx+face*4*k,hy-29*k], [hx+face*12*k,hy-13*k]],hit ? '#f4f7fa':'#6d7078');
  poly(g,[[hx+face*5*k,hy-15*k],[hx+face*6*k,hy-24*k], [hx+face*10*k,hy-14*k]],'#c48a92');
  ell(g,hx,hy,17*k,14*k,hit ? '#f0f3f7':'#787c85'); poly(g,[[hx+face*8*k,hy-6*k],[hx+face*30*k,hy+1*k],
   [hx+face*28*k,hy+9*k],[hx+face*7*k,hy+10*k]], hit ? '#ffffff':'#8b9099');
  circ(g,hx+face*29*k,hy+2*k,4*k,'#2c2e33'); poly(g,[[hx+face*20*k,hy+8*k],[hx+face*24*k,hy+8*k],
   [hx+face*22*k,hy+15*k]],'#ffffff'); glow(g,hx+face*7*k,hy-5*k,11*k,'255,60,50',0.55);
  circ(g,hx+face*7*k,hy-5*k,3.2*k,'#e83a30'); circ(g,hx+face*8*k,hy-6*k,1.2*k,'#ffd8d0');
  g.strokeStyle='#3c3f46'; g.lineWidth=3*k; g.beginPath(); g.moveTo(hx+face*1*k,hy-12*k);
  g.lineTo(hx+face*13*k,hy-8*k); g.stroke();
 } else {
  const hop=e.moving ? Math.abs(Math.sin(time*0.011+e.x*0.02)):0; const idle=Math.sin(time*0.004+e.y*0.02)*0.05;
  const squashX=1+(e.moving ? (0.5-hop)*0.34:idle); const squashY=1-(e.moving ? (0.5-hop)*0.3:idle*0.8);
  const rx=27*k*squashX,ry=23*k*squashY; const cy=y-ry+3*k-hop*13*k;
  const grad=g.createRadialGradient(x-rx*0.35,cy-ry*0.45,4*k,x,cy,rx*1.25); if (hit) {
   grad.addColorStop(0,'rgba(255,255,255,0.96)'); grad.addColorStop(1,'rgba(210,240,220,0.85)');
  } else {
   grad.addColorStop(0,'rgba(190,246,190,0.92)'); grad.addColorStop(0.55,'rgba(96,208,120,0.82)');
   grad.addColorStop(1,'rgba(46,156,84,0.88)');
  }
  g.fillStyle=grad; g.beginPath(); g.moveTo(x-rx,y+2*k-hop*13*k);
  g.bezierCurveTo(x-rx,cy-ry*0.7,x-rx*0.45,cy-ry,x,cy-ry);
  g.bezierCurveTo(x+rx*0.45,cy-ry,x+rx,cy-ry*0.7,x+rx,y+2*k-hop*13*k);
  g.quadraticCurveTo(x,y+7*k-hop*13*k,x-rx,y+2*k-hop*13*k); g.closePath(); g.fill();
  g.strokeStyle=hit ? 'rgba(255,255,255,0.9)':'rgba(34,120,66,0.65)'; g.lineWidth=2.4*k; g.stroke();
  ell(g,x,cy+ry*0.28,rx*0.42,ry*0.34,hit ? 'rgba(255,255,255,0.8)':'rgba(46,150,80,0.55)');
  for (const [dx,dy,r] of [[-0.45,0.1,0.13],[0.4,-0.25,0.1],[0.15,0.42,0.09]]) {
   circ(g,x+dx*rx,cy+dy*ry,r*rx,'rgba(255,255,255,0.55)');
  }
  ell(g,x-rx*0.42,cy-ry*0.52,rx*0.3,ry*0.18,'rgba(255,255,255,0.75)');
  circ(g,x-rx*0.55,cy-ry*0.34,3*k,'rgba(255,255,255,0.9)'); const blink=(time+e.x*7) % 3400<130;
  const eyeY=cy-ry*0.12; if (blink||hit) {
   g.strokeStyle='#1e4d30'; g.lineWidth=2.8*k; g.lineCap='round'; for (const dx of [-0.34,0.34]) {
    g.beginPath(); g.moveTo(x+(dx*rx)+face*3*k-4.4*k,eyeY); g.lineTo(x+(dx*rx)+face*3*k+4.4*k,eyeY); g.stroke();
   }
  } else {
   for (const dx of [-0.34,0.34]) {
    ell(g,x+dx*rx+face*3*k,eyeY,4.6*k,6*k,'#173d26'); circ(g,x+dx*rx+face*3*k-1.6*k,eyeY-2.2*k,1.7*k,'#ffffff');
   }
  }
  ell(g,x-rx*0.58,cy+ry*0.22,5*k,3.2*k,'rgba(240,140,150,0.6)');
  ell(g,x+rx*0.58,cy+ry*0.22,5*k,3.2*k,'rgba(240,140,150,0.6)'); g.strokeStyle='#1e4d30'; g.lineWidth=2.6*k;
  g.beginPath(); if (hit) g.arc(x+face*3*k,cy+ry*0.3,4.6*k,0,6.29);
  else g.arc(x+face*3*k,cy+ry*0.18,6*k,0.25,Math.PI-0.25); g.stroke();
 }
 if (e.maxHp&&e.hp<e.maxHp) {
  const frac=Math.max(0,e.hp/e.maxHp); const bw=52*k,bh=7.5*k; const bx0=bx-bw/2,by0=by-(e.kind==='wolf' ? 84:66)*k;
  rrect(g,bx0-1.6*k,by0-1.6*k,bw+3.2*k,bh+3.2*k,4*k,'rgba(30,34,30,0.72)');
  rrect(g,bx0,by0,bw,bh,3.4*k,'rgba(255,255,255,0.28)'); if (frac>0) {
   rrect(g,bx0,by0,Math.max(bh,bw*frac),bh,3.4*k, frac>0.5 ? '#6fc24e':frac>0.25 ? '#f2b84e':'#e05244');
  }
 }
}
export function drawBoat(g,project,s,boat,time) {
 const [x,y]=project(boat.x,boat.y,0); const k=s; const face=(boat.face||1)<0 ? -1:1;
 const bob=Math.sin(time*0.0022+boat.x*0.01)*4.4*k; const rock=Math.sin(time*0.0018+boat.x*0.01)*0.035;
 g.strokeStyle='rgba(255,255,255,0.55)'; g.lineWidth=3.2*k;
 g.beginPath(); g.ellipse(x,y+16*k,92*k,17*k,0,0.2,Math.PI-0.2); g.stroke(); g.strokeStyle='rgba(255,255,255,0.35)';
 g.beginPath(); g.ellipse(x,y+20*k,112*k,21*k,0,0.35,Math.PI-0.35); g.stroke();
 ell(g,x,y+14*k,84*k,15*k,'rgba(24,80,110,0.35)'); g.save(); g.translate(x,y+bob); g.rotate(rock*face);
 g.scale(face,1); const hullGrad=g.createLinearGradient(0,-26*k,0,22*k);
 hullGrad.addColorStop(0,'#a8764c'); hullGrad.addColorStop(1,'#6d4a2f'); g.fillStyle=hullGrad; g.beginPath();
 g.moveTo(-78*k,-24*k); g.quadraticCurveTo(-70*k,12*k,-34*k,20*k); g.lineTo(46*k,20*k);
 g.quadraticCurveTo(84*k,8*k,96*k,-30*k); g.lineTo(80*k,-30*k); g.quadraticCurveTo(40*k,-16*k,-58*k,-18*k);
 g.closePath(); g.fill(); g.strokeStyle='rgba(70,48,28,0.65)'; g.lineWidth=2.4*k; for (const fy of [-8,3,13]) {
  g.beginPath(); g.moveTo(-72*k,fy*k); g.quadraticCurveTo(0,(fy+9)*k,84*k,(fy-8)*k); g.stroke();
 }
 g.strokeStyle='#b03a3a'; g.lineWidth=5*k; g.beginPath(); g.moveTo(-76*k,-21*k);
 g.quadraticCurveTo(10*k,-8*k,92*k,-27*k); g.stroke(); ell(g,2*k,-18*k,66*k,10*k,'#c8a876'); g.fillStyle='#b5772e';
 g.fillRect(-58*k,-42*k,28*k,26*k); g.strokeStyle='rgba(80,56,30,0.8)'; g.lineWidth=2.4*k;
 g.strokeRect(-58*k,-42*k,28*k,26*k); g.beginPath(); g.moveTo(-58*k,-42*k); g.lineTo(-30*k,-16*k); g.stroke();
 ell(g,-16*k,-24*k,13*k,15*k,'#8a5a3a'); ell(g,-16*k,-36*k,11*k,6*k,'#a8764c');
 g.strokeStyle='#dcbc86'; g.lineWidth=3.4*k; g.beginPath(); g.ellipse(34*k,-18*k,13*k,6*k,0,0,6.29); g.stroke();
 g.beginPath(); g.ellipse(34*k,-18*k,7*k,3.4*k,0,0,6.29); g.stroke();
 g.strokeStyle='#6d4a2f'; g.lineWidth=6*k; g.lineCap='round';
 g.beginPath(); g.moveTo(8*k,-16*k); g.lineTo(8*k,-168*k); g.stroke(); g.lineWidth=4.4*k;
 g.beginPath(); g.moveTo(8*k,-34*k); g.lineTo(-58*k,-26*k); g.stroke(); const billow=Math.sin(time*0.0026)*7*k;
 const sailGrad=g.createLinearGradient(8*k,-168*k,-58*k,-30*k);
 sailGrad.addColorStop(0,'#fdf6e0'); sailGrad.addColorStop(1,'#ecd9ae'); g.fillStyle=sailGrad; g.beginPath();
 g.moveTo(12*k,-164*k); g.quadraticCurveTo(-34*k-billow,-104*k,-54*k,-32*k); g.lineTo(12*k,-36*k);
 g.closePath(); g.fill(); g.strokeStyle='rgba(160,128,84,0.6)'; g.lineWidth=2.2*k; g.stroke(); g.beginPath();
 g.moveTo(12*k,-128*k); g.quadraticCurveTo(-24*k-billow*0.7,-100*k,-40*k,-34*k); g.stroke();
 circ(g,-16*k-billow*0.4,-96*k,13*k,'#e07a2e'); circ(g,-16*k-billow*0.4,-96*k,7*k,'#f2b84e');
 g.fillStyle='rgba(253,246,224,0.94)'; g.beginPath(); g.moveTo(14*k,-158*k);
 g.quadraticCurveTo(48*k+billow*0.5,-96*k,78*k,-34*k); g.lineTo(14*k,-40*k); g.closePath(); g.fill();
 g.strokeStyle='rgba(120,96,64,0.75)'; g.lineWidth=2.2*k;
 g.beginPath(); g.moveTo(8*k,-168*k); g.lineTo(92*k,-32*k); g.stroke();
 g.beginPath(); g.moveTo(8*k,-168*k); g.lineTo(-74*k,-26*k); g.stroke(); const wave=Math.sin(time*0.006)*4*k;
 poly(g,[[8*k,-170*k],[40*k,-163*k+wave],[8*k,-154*k]],'#c45a4a'); g.strokeStyle='#5a4230'; g.lineWidth=3.4*k;
 g.beginPath(); g.moveTo(88*k,-30*k); g.lineTo(94*k,-52*k); g.stroke(); glow(g,95*k,-58*k,42*k,'255,205,110',0.55);
 rrect(g,88*k,-67*k,14*k,18*k,3*k,'#3a342c'); rrect(g,91*k,-64*k,8*k,12*k,2*k,'#ffcf7a'); g.restore();
}
export function drawGiantTree(g,project,s,time) {
 const lm=landmark('greattree',980,560); const [x,y]=project(lm.x,lm.y,0); const k=s;
 const sway=Math.sin(time*0.0009)*3*k; ell(g,x+52*k,y+16*k,168*k,34*k,'rgba(60,44,26,0.34)');
 ell(g,x+20*k,y+8*k,104*k,24*k,'rgba(60,44,26,0.30)');
 for (const [dx,len] of [[-86,30],[-52,40],[56,42],[92,30],[0,26]]) {
  poly(g,[[x+dx*0.32*k,y-54*k],[x+dx*k,y+8*k], [x+(dx+(dx<0 ? 30:-30))*k,y+10*k]],'#5d4028');
 }
 const trunkGrad=g.createLinearGradient(x-44*k,0,x+44*k,0);
 trunkGrad.addColorStop(0,'#8a6238'); trunkGrad.addColorStop(0.55,'#6d4a2f'); trunkGrad.addColorStop(1,'#4c3420');
 g.fillStyle=trunkGrad; g.beginPath(); g.moveTo(x-46*k,y+8*k);
 g.bezierCurveTo(x-34*k,y-90*k,x-26*k,y-170*k,x-20*k,y-228*k); g.lineTo(x+22*k,y-228*k);
 g.bezierCurveTo(x+28*k,y-160*k,x+38*k,y-84*k,x+48*k,y+8*k); g.quadraticCurveTo(x,y+20*k,x-46*k,y+8*k);
 g.closePath(); g.fill(); g.strokeStyle='rgba(52,36,22,0.6)'; g.lineWidth=3.4*k; g.lineCap='round';
 for (const dx of [-26,-10,8,24]) {
  g.beginPath(); g.moveTo(x+dx*k,y-6*k); g.bezierCurveTo(x+(dx-6)*k,y-80*k,x+(dx+5)*k,y-150*k, x+dx*0.7*k,y-216*k);
  g.stroke();
 }
 ell(g,x-8*k,y-66*k,13*k,19*k,'#33241a'); ell(g,x-8*k,y-66*k,8*k,13*k,'#1e140e');
 glow(g,x-8*k,y-62*k,26*k,'255,170,80',0.35+Math.sin(time*0.003)*0.12); circ(g,x-8*k,y-60*k,3.4*k,'#ffb84e');
 g.strokeStyle='#5d4028'; g.lineWidth=17*k; g.beginPath(); g.moveTo(x-8*k,y-206*k);
 g.quadraticCurveTo(x-84*k,y-252*k,x-138*k,y-262*k); g.moveTo(x+10*k,y-214*k);
 g.quadraticCurveTo(x+88*k,y-258*k,x+142*k,y-266*k); g.moveTo(x,y-228*k);
 g.quadraticCurveTo(x-26*k,y-292*k,x-58*k,y-322*k); g.moveTo(x+6*k,y-228*k);
 g.quadraticCurveTo(x+40*k,y-296*k,x+74*k,y-326*k); g.stroke(); const canopy=[
  [-128,-268,74,'#2e6b3c'],[132,-272,78,'#2e6b3c'],[0,-318,92,'#357a44'],
  [-84,-318,72,'#c47a2a'],[88,-322,74,'#b8552e'],[-150,-232,56,'#3d8a4c'],
  [154,-236,58,'#d98a30'],[-46,-272,76,'#4d9c4a'],[52,-276,78,'#e09a34'],
  [0,-362,78,'#63ac4c'],[-72,-356,58,'#e8b84a'],[76,-358,60,'#d97340'],
  [-116,-300,54,'#5da04a'],[120,-304,56,'#c45534'],[0,-292,70,'#74b657'],
  [-34,-398,52,'#f0c95e'],[42,-400,50,'#e07a2e'],[2,-428,46,'#8fc95e'],
 ]; canopy.forEach(([dx,dy,r,col],i)=>{
  const drift=sway*(0.5+Math.abs(dy)/420)+Math.sin(time*0.0011+i*1.7)*1.6*k;
  circ(g,x+dx*k+drift,y+dy*k+5*k,r*k,shade(col,0.7)); circ(g,x+dx*k+drift,y+dy*k,r*k,col);
  ell(g,x+(dx-r*0.34)*k+drift,y+(dy-r*0.4)*k, r*0.42*k,r*0.26*k,'rgba(255,248,200,0.30)');
 }); g.strokeStyle='rgba(62,120,58,0.85)'; g.lineWidth=3*k; for (let i=0; i<9; i++) {
  const vx=x+(-150+i*37)*k+sway; const vy=y-(238+(i % 3)*26)*k; const len=(52+(i % 4)*22)*k;
  const swing=Math.sin(time*0.0016+i*2.1)*7*k; g.beginPath(); g.moveTo(vx,vy);
  g.quadraticCurveTo(vx+swing*0.4,vy+len*0.6,vx+swing,vy+len); g.stroke(); for (let j=1; j<=3; j++) {
   ell(g,vx+swing*(j/3)+(j % 2 ? 6:-6)*k,vy+len*(j/3.4), 6.4*k,3.8*k,j % 2 ? '#5da04a':'#7fc25e');
  }
 }
 for (let i=0; i<22; i++) {
  const a=i*2.39996,rr=52+(i % 5)*34; const fx=x+Math.cos(a)*rr*1.55*k+sway;
  const fy=y-(268+Math.sin(a)*rr*0.92+(i % 3)*26)*k; const pulse=0.6+Math.sin(time*0.004+i*1.9)*0.4;
  glow(g,fx,fy,20*k,'255,170,80',0.4*pulse); circ(g,fx,fy,5.2*k,'#f28a3e'); circ(g,fx-1.6*k,fy-1.8*k,2*k,'#ffe9a0');
 }
 for (let i=0; i<16; i++) {
  const fall=((time*0.022+i*67) % 300); const lx=x+Math.sin(i*3.7+time*0.0012)*150*k+fall*0.22*k;
  const ly=y-330*k+fall*k; if (ly>y-6*k) continue; ell(g,lx,ly,5*k,3*k,['#e07a2e','#f2b84e','#d9534f'][i % 3]);
 }
 for (const [dx,sc] of [[-104,1],[-84,0.7],[96,0.9],[118,0.65]]) {
  g.fillStyle='#e8dcc0'; g.fillRect(x+dx*k-3*sc*k,y-10*sc*k,6*sc*k,11*sc*k); g.fillStyle='#c4553f';
  g.beginPath(); g.arc(x+dx*k,y-10*sc*k,10*sc*k,Math.PI,0); g.fill();
  circ(g,x+(dx-4*sc)*k,y-15*sc*k,1.9*sc*k,'#ffffff'); circ(g,x+(dx+3*sc)*k,y-17*sc*k,1.5*sc*k,'#ffffff');
 }
 ell(g,x-140*k,y+8*k,24*k,13*k,'#8b948c'); ell(g,x+146*k,y+10*k,28*k,15*k,'#7d877c');
}
export function drawWaterfall(g,project,s,time) {
 const [topX,topY]=project(WF.x,WF.lipY,0); const [poolX,poolY]=project(WF.x,WF.poolY,0); const k=s;
 const halfW=47*k; const sheet=g.createLinearGradient(0,topY,0,poolY);
 sheet.addColorStop(0,'rgba(210,242,248,0.92)'); sheet.addColorStop(0.6,'rgba(140,212,232,0.88)');
 sheet.addColorStop(1,'rgba(240,252,252,0.95)'); g.fillStyle=sheet; g.beginPath(); g.moveTo(topX-halfW,topY-6*k);
 g.quadraticCurveTo(topX,topY+8*k,topX+halfW,topY-6*k); g.lineTo(poolX+halfW*1.18,poolY-8*k);
 g.quadraticCurveTo(poolX,poolY+6*k,poolX-halfW*1.18,poolY-8*k); g.closePath(); g.fill(); g.lineCap='round';
 for (let i=0; i<26; i++) {
  const fx=-0.92+(i/25)*1.84; const speed=0.24+(i % 5)*0.05; const prog=((time*speed+i*47) % 100)/100;
  const len=0.16+(i % 3)*0.07; const y0=topY+(poolY-topY)*prog; const y1=topY+(poolY-topY)*Math.min(1,prog+len);
  const spread=halfW*(1+prog*0.18); g.strokeStyle=`rgba(255,255,255,${0.5 + (i % 4) * 0.13})`;
  g.lineWidth=(2.2+(i % 3)*1.5)*k; g.beginPath(); g.moveTo(topX+fx*spread,y0); g.lineTo(poolX+fx*spread*1.05,y1);
  g.stroke();
 }
 g.strokeStyle='rgba(47,127,174,0.4)'; g.lineWidth=3*k; for (let i=0; i<8; i++) {
  const fx=-0.8+i*0.23; g.beginPath(); g.moveTo(topX+fx*halfW,topY+4*k);
  g.quadraticCurveTo(topX+fx*halfW*1.12,(topY+poolY)/2, poolX+fx*halfW*1.2,poolY-10*k); g.stroke();
 }
 for (let i=0; i<18; i++) {
  const a=(i/18)*Math.PI*2; const rr=1+Math.sin(time*0.006+i*2.3)*0.16;
  ell(g,poolX+Math.cos(a)*62*k*rr,poolY-8*k+Math.sin(a)*15*k*rr,
   (11+(i % 3)*5)*k,(6+(i % 3)*2.6)*k,'rgba(255,255,255,0.88)');
 }
 ell(g,poolX,poolY-10*k,52*k,15*k,'rgba(255,255,255,0.92)'); g.lineWidth=2.8*k; for (let i=0; i<3; i++) {
  const prog=((time*0.00045+i/3) % 1); g.strokeStyle=`rgba(255,255,255,${0.55 * (1 - prog)})`; g.beginPath();
  g.ellipse(poolX,poolY+2*k,(34+prog*104)*k,(11+prog*34)*k,0,0,6.29); g.stroke();
 }
 for (let i=0; i<12; i++) {
  const prog=((time*0.00016+i/12) % 1); const mx=poolX+Math.sin(i*4.1+time*0.0008)*58*k+prog*34*k;
  const my=poolY-16*k-prog*96*k; const mr=(16+prog*34)*k; const grad=g.createRadialGradient(mx,my,0,mx,my,mr);
  grad.addColorStop(0,`rgba(248,252,252,${0.4 * (1 - prog)})`); grad.addColorStop(1,'rgba(248,252,252,0)');
  g.fillStyle=grad; g.beginPath(); g.arc(mx,my,mr,0,6.29); g.fill();
 }
 const rainbow=['rgba(240,110,90,0.34)','rgba(246,186,80,0.34)', 'rgba(140,210,120,0.3)','rgba(110,180,235,0.3)'];
 rainbow.forEach((col,i)=>{
  g.strokeStyle=col; g.lineWidth=6*k; g.beginPath();
  g.arc(poolX+26*k,poolY-6*k,(96-i*8)*k,Math.PI*1.08,Math.PI*1.72); g.stroke();
 });
}
export function drawBunting(g,project,s,time,night=0) {
 const k=s; const strings=[
  [[1286,1012,128],[1450,928,150]], [[1450,928,150],[1616,1002,122]], [[1330,1080,74],[1570,1080,74]],
  [[1330,1240,74],[1570,1240,74]], [[1248,1292,112],[1450,1330,80]], [[1450,1330,80],[1654,1282,128]],
  [[1330,1080,74],[1330,1240,74]], [[1570,1080,74],[1570,1240,74]],
 ]; const flagCols=['#e05244','#f2b84e','#4d9c6b','#5a8ac4','#e87a9a','#9a7ae8']; strings.forEach(([a,b],si)=>{
  const [ax,ay]=project(a[0],a[1],a[2]); const [bx,by]=project(b[0],b[1],b[2]);
  const sag=Math.hypot(bx-ax,by-ay)*0.16+14*k; const midX=(ax+bx)/2,midY=(ay+by)/2+sag; const pt=(t)=>{
   const u=1-t; return [u*u*ax+2*u*t*midX+t*t*bx, u*u*ay+2*u*t*midY+t*t*by];
  }; g.strokeStyle='rgba(74,58,42,0.85)'; g.lineWidth=2.2*k; g.beginPath(); for (let i=0; i<=20; i++) {
   const [px,py]=pt(i/20); if (i) g.lineTo(px,py); else g.moveTo(px,py);
  }
  g.stroke(); const span=Math.hypot(bx-ax,by-ay); const count=Math.max(5,Math.floor(span/(30*k)));
  for (let i=1; i<count; i++) {
   const t=i/count; const [px,py]=pt(t); const [nx,ny]=pt(Math.min(1,t+0.02)); const ang=Math.atan2(ny-py,nx-px);
   const flutter=Math.sin(time*0.005+si*2.2+i*1.6)*0.22; if (i % 3===2) {
    const ly=py+13*k; const flicker=0.85+Math.sin(time*0.017+i*3.1+si)*0.15;
    glow(g,px,ly,(30+night*30)*k,'255,196,110', (0.22+night*0.55)*flicker);
    g.strokeStyle='rgba(74,58,42,0.8)'; g.lineWidth=1.8*k;
    g.beginPath(); g.moveTo(px,py); g.lineTo(px,ly-8*k); g.stroke();
    ell(g,px,ly,8.6*k,10.6*k,night>0.3 ? '#ffd98a':'#f6d9a0');
    g.strokeStyle='rgba(180,120,60,0.75)'; g.lineWidth=1.6*k;
    g.beginPath(); g.ellipse(px,ly,8.6*k,10.6*k,0,0,6.29); g.stroke();
    g.beginPath(); g.moveTo(px-8.6*k,ly); g.lineTo(px+8.6*k,ly); g.stroke(); circ(g,px,ly,2.6*k,'#fff3c8');
   } else {
    const fw=13*k,fh=17*k; const tipX=px+Math.sin(flutter)*fh*0.5; poly(g,[
     [px-Math.cos(ang)*fw/2,py-Math.sin(ang)*fw/2], [px+Math.cos(ang)*fw/2,py+Math.sin(ang)*fw/2], [tipX,py+fh],
    ],flagCols[(i+si*2) % flagCols.length]);
   }
  }
 });
}
export { BUILDINGS,LANDMARKS };
