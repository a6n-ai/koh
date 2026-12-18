// @ts-nocheck
// shortcut: parts ported verbatim from Muse's index.html and left untyped, type them when the parts change.
export const INK='#16121f';
export const VIBRANT=['#1e8cff','#ff7a00','#12c95c','#6a2bff','#00c8e0','#ff2e7e','#ffc400','#ff3b1f'];
export const SCHEMA={
human:{hair:['curly','spiky','bob','braids','bun','wavy','buzz','turban','bald'],
eyes:['dot','closed','wink'],brows:['arched','bold','raised','none'],
nose:['long','seven','diagonal'],mouth:['tiny','flat','open'],
eyewear:['none','glasses','sunglasses'],facialHair:['none','beard','moustache'],
accessory:['none','earring','freckles','both']},
ai:{shape:['square','arch','blob','hexagon','pill','triangle','circle','diamond'],
color:VIBRANT,eyes:['dot','closed','wink'],
accessory:['star','leaf','gear','bolt','heart','crown','moon','chat','none']},
tool:{object:['chat','bell','checklist','book','box','star','calendar','envelope','search','clock','bag','pin','calculator'],
color:VIBRANT,eyes:['dot','closed','wink']}};
export const DEFAULTS={human:{hair:'spiky',eyes:'dot',brows:'arched',nose:'long',mouth:'tiny',eyewear:'glasses',facialHair:'beard',accessory:'none'},
ai:{shape:'arch',color:'#6a2bff',eyes:'dot',accessory:'bolt'},
tool:{object:'bell',color:'#12c95c',eyes:'dot'}};
export const BGS=['transparent','#ffffff','#ffe3ec','#fff3d6','#e2f7e9','#e6e0ff','#3a1fc4','#14102e'];
export const DEFS=`<defs>
<pattern id="ht" width="7.5" height="7.5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="7.5" height="7.5" fill="#fff"/><circle cx="2.2" cy="2.2" r="2.3" fill="${INK}"/></pattern>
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
/* ---- human: halftone black & white, big ears, long diagonal nose, tiny mouth ---- */
function hairBack(s){
if(s.hair==='bob')return `<path d="M104 396 C86 190 140 80 256 80 C372 80 426 190 408 396 L340 364 C372 272 366 182 330 142 L182 142 C146 182 140 272 172 364Z" fill="${INK}"/>`;
return ''
return ''}
function hairTop(s){const cap=`M140 216 C148 112 364 112 372 216 Q256 162 140 216Z`,H={
curly:(()=>{let g='';const cs=[[140,184,48],[168,130,56],[224,100,60],[288,98,60],[344,128,56],[374,184,48],[196,148,52],[316,148,52],[256,128,56]];
for(const[x,y,r]of cs)g+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ht)" stroke="${INK}" stroke-width="7"/>`;
for(const[x,y]of[[196,128],[262,104],[326,132],[160,182],[352,182]])g+=`<path d="M${x-16} ${y} a16 13 0 1 1 16 13 a9 7 0 1 0 -9 -7" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
return g})(),
spiky:`<path d="M116 266 L112 158 L150 196 L166 112 L210 164 L238 96 L270 156 L308 102 L328 168 L376 124 L388 176 L400 148 L396 266 L340 202 Q256 160 172 204Z" fill="${INK}"/>
<path d="M176 168 L206 128 M300 140 L330 112 M232 150 L252 116" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>`,
bob:`<path d="M134 226 C142 104 370 104 378 226 Q322 178 256 186 Q190 178 134 226Z" fill="${INK}"/><path d="M196 150 Q210 182 204 204 M256 140 V182 M316 150 Q302 182 308 204" fill="none" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/>`,
braids:(()=>{let g=`<path d="M132 232 C138 88 374 88 380 232 Q256 166 132 228Z" fill="${INK}"/><path d="M256 100 V170" stroke="#fff" stroke-width="5" opacity=".6"/>`;
for(const x of[122,390])for(let i=0;i<4;i++)g+=`<ellipse cx="${x+(i%2?9:-9)}" cy="${248+i*50}" rx="25" ry="31" fill="url(#ht)" stroke="${INK}" stroke-width="6"/>`;
return g})(),
bun:`<circle cx="262" cy="76" r="64" fill="url(#htl)" stroke="${INK}" stroke-width="7"/>
<path d="M226 74 a34 26 0 1 1 40 24 a20 15 0 1 0 -22 -14" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
<path d="M138 224 C146 122 366 122 374 224 Q330 176 288 190 Q256 168 220 190 Q176 178 138 224Z" fill="url(#htl)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
wavy:`<path d="M136 238 C128 120 200 84 256 84 C330 84 388 132 376 238 Q344 188 312 214 Q282 182 250 210 Q216 182 186 214 Q156 192 136 238Z" fill="url(#htl)" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M176 150 Q216 122 258 146 M286 128 Q326 142 344 178" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
buzz:`<path d="M142 222 C152 116 360 116 370 222 Q256 166 142 222Z" fill="url(#ht)" stroke="${INK}" stroke-width="6"/>`,
turban:`<path d="M136 222 C142 96 370 96 376 222 Q256 166 136 222Z" fill="url(#htl)" stroke="${INK}" stroke-width="7"/>
<path d="M164 176 Q256 124 348 176 M196 128 Q256 100 316 128 M256 96 Q236 140 244 176" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
<circle cx="256" cy="150" r="13" fill="#fff" stroke="${INK}" stroke-width="6"/>`,
bald:`<path d="M196 138 Q232 116 276 124 M222 118 Q252 104 284 110" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`};
return H[s.hair]}
export function humanSVG(s){const covered=['bob','braids'].includes(s.hair);
const ears=covered?'':`<g fill="#fff" stroke="${INK}" stroke-width="7"><ellipse cx="120" cy="302" rx="33" ry="44"/><ellipse cx="392" cy="302" rx="33" ry="44"/></g>
<path d="M112 284 Q132 300 114 324 M400 284 Q380 300 398 324" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
const face=`<path d="M256 112 C350 112 392 188 390 284 C388 372 332 438 254 438 C176 438 124 374 122 286 C120 190 162 112 256 112Z" fill="#fff" stroke="${INK}" stroke-width="7"/>`;
const beard=s.facialHair==='beard'?`<path d="M128 288 C134 406 192 462 256 462 C322 462 378 406 384 288 C354 352 314 392 256 392 C198 392 156 352 128 288Z" fill="url(#ht)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`:'';
const moustache=s.facialHair==='moustache'?`<path d="M206 362 Q232 344 256 358 Q280 344 306 362 Q284 382 256 372 Q228 382 206 362Z" fill="url(#ht)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`:'';
const browW=s.brows==='bold'?11:8,browY=s.brows==='raised'?216:230;
const brows=(s.brows==='none'||s.eyewear==='sunglasses')?'':`<path d="M176 ${browY+6} Q204 ${browY-14} 234 ${browY+2} M280 ${browY} Q308 ${browY-16} 338 ${browY+4}" fill="none" stroke="${INK}" stroke-width="${browW}" stroke-linecap="round"/>`;
const nose=s.nose==='seven'?`<path d="M238 246 H288 L242 344 H278" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`
:s.nose==='diagonal'?`<path d="M276 252 L240 336 L272 336" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`
:`<path d="M284 238 L238 344 L276 344" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
const mouthBack=s.facialHair==='beard'?`<ellipse cx="222" cy="394" rx="34" ry="20" fill="#fff"/>`:'';
const mouth=s.mouth==='flat'?`<path d="M206 396 H238" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`
:s.mouth==='open'?`<ellipse cx="222" cy="396" rx="11" ry="14" fill="${INK}"/>`
:`<path d="M204 390 Q221 402 240 392" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
const glasses=s.eyewear==='glasses'?`<g fill="none" stroke="${INK}" stroke-width="7"><circle cx="206" cy="264" r="47"/><circle cx="306" cy="264" r="47"/><path d="M253 254 Q256 246 259 254 M159 252 L134 242 M353 252 L378 242"/></g>`
:s.eyewear==='sunglasses'?`<g fill="${INK}"><path d="M156 238 H252 L244 300 Q202 316 166 298Z"/><path d="M260 238 H356 L346 298 Q310 316 268 300Z"/><rect x="248" y="248" width="16" height="9"/></g>`:'';
const freckles=(s.accessory==='freckles'||s.accessory==='both')?`<g fill="${INK}"><circle cx="182" cy="312" r="3.4"/><circle cx="200" cy="322" r="3.4"/><circle cx="314" cy="322" r="3.4"/><circle cx="332" cy="312" r="3.4"/></g>`:'';
const earring=(!covered&&(s.accessory==='earring'||s.accessory==='both'))?`<circle cx="124" cy="348" r="12" fill="none" stroke="${INK}" stroke-width="6"/>`:'';
return `${hairBack(s)}${ears}${face}${beard}${hairTop(s)}${brows}${s.eyewear==='sunglasses'?'':eyes(s.eyes,256,262,50,10)}${nose}${moustache}${mouthBack}${mouth}${glasses}${freckles}${earring}`}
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
