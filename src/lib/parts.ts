// @ts-nocheck
// shortcut: parts ported verbatim from Muse's index.html and left untyped, type them when the parts change.
import { DEFAULT_HUMAN, INK as HUMAN_INK, SCHEMA_HUMAN, humanSVG } from './human';
export { humanSVG };
export const INK=HUMAN_INK;
export const VIBRANT=['#1e8cff','#ff7a00','#12c95c','#6a2bff','#00c8e0','#ff2e7e','#ffc400','#ff3b1f'];
export const SCHEMA={
human:SCHEMA_HUMAN,
ai:{shape:['square','arch','blob','hexagon','pill','triangle','circle','diamond'],
color:VIBRANT,eyes:['dot','closed','wink'],
accessory:['star','leaf','gear','bolt','heart','crown','moon','chat','none']},
tool:{object:['chat','bell','checklist','book','box','star','calendar','envelope','search','clock','bag','pin','calculator'],
color:VIBRANT,eyes:['dot','closed','wink']}};
export const DEFAULTS={human:DEFAULT_HUMAN,
ai:{shape:'arch',color:'#6a2bff',eyes:'dot',accessory:'bolt'},
tool:{object:'bell',color:'#12c95c',eyes:'dot'}};
export const BGS=['transparent','#ffffff','#ffe3ec','#fff3d6','#e2f7e9','#e6e0ff','#3a1fc4','#14102e'];
export const DEFS=`<defs>
<pattern id="ht" width="7.5" height="7.5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="7.5" height="7.5" fill="#fff"/><circle cx="2.2" cy="2.2" r="2.3" fill="${INK}"/></pattern>
<pattern id="hs" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="5" height="5" fill="#fff"/><circle cx="1.5" cy="1.5" r="1.15" fill="${INK}"/></pattern>
<pattern id="htl" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="11" height="11" fill="#fff"/><circle cx="2.6" cy="2.6" r="1.7" fill="${INK}"/></pattern>
</defs>`;
export function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function rng(seed){let a=hash(seed);return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function pick(r,arr){return arr[Math.floor(r()*arr.length)]}
/* ---- eyes: big dots like the first post ---- */
function eyes(kind,cx,cy,gap,r){const x1=cx-gap,x2=cx+gap;
if(kind==='closed')return `<path d="M${x1-r*1.7} ${cy-4} Q${x1} ${cy+r*1.5} ${x1+r*1.7} ${cy-4} M${x2-r*1.7} ${cy-4} Q${x2} ${cy+r*1.5} ${x2+r*1.7} ${cy-4}" fill="none" stroke="${INK}" stroke-width="${Math.max(6,r*.62)}" stroke-linecap="round"/>`;
if(kind==='wink')return `<circle cx="${x1}" cy="${cy}" r="${r}" fill="${INK}"/><path d="M${x2-r*1.7} ${cy-2} Q${x2} ${cy+r*1.3} ${x2+r*1.7} ${cy-2}" fill="none" stroke="${INK}" stroke-width="${Math.max(6,r*.62)}" stroke-linecap="round"/>`;
return `<circle cx="${x1}" cy="${cy}" r="${r}" fill="${INK}"/><circle cx="${x2}" cy="${cy}" r="${r}" fill="${INK}"/>`}
/* ---- AI: vibrant shape, big dot eyes, slash nose, no mouth, sticker on the corner ---- */
function shapePath(shape,color){const a=`fill="${color}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"`,S={
square:`<rect x="94" y="120" width="324" height="318" rx="54" ${a}/>`,
arch:`<path d="M106 440 V282 C106 172 170 104 256 104 C342 104 406 172 406 282 V440Z" ${a}/>`,
blob:`<path d="M302 94 C398 118 436 214 406 318 C378 416 268 464 176 430 C92 398 64 294 112 206 C152 130 218 76 302 94Z" ${a}/>`,
hexagon:`<path d="M152 120 H360 L440 280 L360 440 H152 L72 280Z" ${a}/>`,
pill:`<rect x="64" y="166" width="384" height="200" rx="100" ${a}/>`,
triangle:`<path d="M256 90 L442 436 Q446 454 426 454 H86 Q66 454 70 436Z" ${a}/>`,
circle:`<path d="M256 92 C360 92 430 172 428 272 C426 376 352 452 252 452 C152 452 82 378 84 274 C86 170 154 92 256 92Z" ${a}/>`,
diamond:`<path d="M256 84 L428 272 L256 460 L84 272Z" ${a}/>`};return S[shape]}
function sticker(kind){if(kind==='none')return '';
const P={star:['M0 -46 L13 -16 L45 -13 L20 8 L28 42 L0 24 L-28 42 L-20 8 L-45 -13 L-13 -16Z','#ffc400'],
bolt:['M14 -50 L-30 14 L-2 14 L-14 50 L34 -16 L4 -16Z','#ffd60a'],
heart:['M0 42 Q-58 4 -38 -30 Q-18 -52 0 -22 Q18 -52 38 -30 Q58 4 0 42Z','#ff2e4d'],
moon:['M30 -42 Q-44 0 30 44 Q-12 44 -28 0 Q-12 -44 30 -42Z','#ffc400'],
crown:['M-46 34 L-52 -26 L-18 2 L0 -40 L20 2 L52 -26 L46 34Z','#ffc400'],
leaf:['M6 40 Q-44 -14 34 -46 Q46 30 6 40Z','#12c95c']};
let inner;
if(P[kind]){const[d,fill]=P[kind];
inner=`<path d="${d}" fill="#fff" stroke="#fff" stroke-width="20" stroke-linejoin="round"/><path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
if(kind==='leaf')inner+=`<path d="M-20 26 Q8 -8 28 -36 M-2 4 Q-22 -2 -30 -16" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
if(kind==='crown')inner+=`<circle cx="0" cy="14" r="8" fill="#fff"/>`}
else if(kind==='gear'){let teeth='';for(let i=0;i<8;i++)teeth+=`<rect x="-11" y="-52" width="22" height="26" rx="6" transform="rotate(${i*45})"/>`;
inner=`<circle r="56" fill="#fff"/><g fill="#fff" stroke="${INK}" stroke-width="7">${teeth}<circle r="36"/></g><circle r="15" fill="#fff" stroke="${INK}" stroke-width="7"/>`}
else{inner=`<circle r="54" fill="#fff"/><rect x="-38" y="-28" width="76" height="54" rx="16" fill="#fff" stroke="${INK}" stroke-width="7"/><path d="M-14 26 L-20 44 L10 26" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><g fill="${INK}"><circle cx="-16" cy="-1" r="5"/><circle cx="0" cy="-1" r="5"/><circle cx="16" cy="-1" r="5"/></g>`}
return `<g transform="translate(406 100) rotate(8) scale(1.22)">${inner}</g>`}
export function aiSVG(s){const eyeY={pill:252,triangle:336,diamond:262}[s.shape]||282;
const gap=s.shape==='triangle'?56:62;
return `${shapePath(s.shape,s.color)}${eyes(s.eyes,256,eyeY,gap,17)}
<path d="M266 ${eyeY-24} L238 ${eyeY+40}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>${sticker(s.accessory)}`}
/* ---- tool: white tilted object, close dot eyes, no mouth, on a vibrant circle ---- */
function toolObject(o){const w=`fill="#fff" stroke="${INK}" stroke-width="9" stroke-linejoin="round"`,O={
chat:`<path d="M150 164 C150 140 172 128 200 128 H316 C344 128 364 142 364 168 V296 C364 322 344 336 316 336 H252 L188 396 V336 H196 C168 336 150 322 150 296Z" ${w}/>`,
bell:`<path d="M256 138 a20 20 0 1 1 .1 0 M182 338 C190 220 214 168 256 164 C298 168 322 220 330 338 Q256 362 182 338Z" fill="#ffd7e0" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><circle cx="256" cy="368" r="19" fill="#ffd7e0" stroke="${INK}" stroke-width="8"/>`,
checklist:`<rect x="178" y="126" width="156" height="262" rx="16" ${w}/>
<path d="M206 182 H306 M206 222 H272 M206 330 H306" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
<path d="M214 282 L236 306 L282 248" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
book:`<path d="M256 190 C214 158 164 150 130 166 V368 C164 350 214 356 256 388 C298 356 348 350 382 368 V166 C348 150 298 158 256 190Z" ${w}/>
<path d="M256 196 V356 M146 352 C180 336 220 340 250 364 M366 352 C332 336 292 340 262 364" fill="none" stroke="${INK}" stroke-width="6"/>`,
box:`<path d="M150 226 L196 182 H356 L366 386 H196Z" fill="#e8c39a" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
<path d="M196 226 H366 V386 H196Z" ${w}/><path d="M252 182 L252 226 H312 L312 182 M252 226 V252 H312 V226" fill="none" stroke="${INK}" stroke-width="7"/>`,
star:`<path d="M256 140 L300 236 L406 248 L326 322 L348 424 L256 368 L164 424 L186 322 L106 248 L212 236Z" ${w}/>`,
calendar:`<rect x="146" y="150" width="220" height="244" rx="20" ${w}/><path d="M146 216 H366" stroke="${INK}" stroke-width="8"/><path d="M198 122 V176 M314 122 V176" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>`,
envelope:`<rect x="130" y="172" width="252" height="204" rx="18" ${w}/><path d="M140 188 L256 278 L372 188" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>`,
search:`<circle cx="234" cy="240" r="108" ${w}/><path d="M314 322 L394 402" stroke="${INK}" stroke-width="34" stroke-linecap="round"/>`,
clock:`<circle cx="256" cy="264" r="134" ${w}/><g stroke="${INK}" stroke-width="9" stroke-linecap="round"><path d="M256 148 V168 M256 360 V380 M140 264 H160 M352 264 H372"/></g>`,
bag:`<path d="M164 210 H348 L364 404 H148Z" ${w}/><path d="M206 210 C210 132 302 132 306 210" fill="none" stroke="${INK}" stroke-width="11"/>`,
pin:`<path d="M256 430 C152 312 146 252 146 220 C146 146 196 104 256 104 C316 104 366 146 366 220 C366 252 360 312 256 430Z" ${w}/><circle cx="256" cy="222" r="64" fill="#ffe3ec" stroke="${INK}" stroke-width="7"/>`,
calculator:`<rect x="180" y="128" width="152" height="272" rx="22" ${w}/><rect x="204" y="152" width="104" height="46" rx="8" fill="#d7ff4a" stroke="${INK}" stroke-width="6"/><g fill="${INK}"><circle cx="222" cy="362" r="10"/><circle cx="256" cy="362" r="10"/><circle cx="290" cy="362" r="10"/></g>`};
return O[o]}
export function toolSVG(s){const F={chat:[256,224],bell:[262,268],checklist:[290,270],book:[306,262],box:[282,304],
star:[256,282],calendar:[256,282],envelope:[256,318],search:[234,232],clock:[256,248],bag:[256,296],
pin:[256,216],calculator:[256,262]}[s.object];
const tilt={chat:-3,bell:-7,checklist:7,book:-5,box:2,star:5,calendar:-4,envelope:4,search:0,clock:-3,bag:4,pin:-4,calculator:5}[s.object];
return `<path d="M256 66 C362 64 444 150 446 256 C448 364 364 448 254 448 C146 448 66 366 66 258 C66 150 150 68 256 66Z" fill="${s.color}" stroke="${INK}" stroke-width="9"/>
<g transform="rotate(${tilt} 256 262)">${toolObject(s.object)}${eyes(s.eyes,F[0],F[1],s.object==='checklist'?20:27,10)}</g>`}
