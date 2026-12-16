// 8 simboli dei gradi (ordini), dal più semplice al più complesso. SVG viewBox -50 -50 100 100, inchiostro sanguigna.
(function(){
const P=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r].map(v=>v.toFixed(2));
const circ=(r,x=0,y=0,w)=>`<circle cx="${x}" cy="${y}" r="${r}"${w?` stroke-width="${w}"`:''}/>`;
const line=(a,b,w)=>`<path d="M${a} L${b}"${w?` stroke-width="${w}"`:''}/>`;
function gear(n,r1,r2,cx=0,cy=0,rot=0){let d='';for(let i=0;i<n;i++){const a=rot+i*2*Math.PI/n,s=Math.PI/n;
 const pts=[[a-s*.55,r1],[a-s*.35,r2],[a+s*.35,r2],[a+s*.55,r1],[a+s*1.45,r1]];
 pts.forEach(([t,r],j)=>{d+=(i==0&&j==0?'M':'L')+(cx+Math.cos(t)*r).toFixed(2)+' '+(cy+Math.sin(t)*r).toFixed(2)+' '});}
 return `<path d="${d}Z"/>`;}
const S=[];
// 1 Novizius Carbonis: una fiamma su un pezzo di carbone
S.push(`<path d="M0 -34 C10 -20 20 -10 16 6 C14 16 7 22 0 22 C-8 22 -15 15 -15 5 C-15 -6 -6 -10 -4 -20 C2 -12 4 -6 0 2 C8 -2 6 -16 0 -34Z"/>
<path d="M-22 30 L-10 24 L8 25 L22 31 L10 36 L-12 36 Z"/>`);
// 2 Artefix Rotarum: ruota a sei raggi
{let s=circ(36)+circ(31,0,0,1.2)+circ(7);for(let i=0;i<6;i++){const a=i*Math.PI/3;s+=line(P(a,7).join(' '),P(a,31).join(' '))}S.push(s)}
// 3 Mechanicus Ventorum: mulino con quattro pale a graticcio e soffi di vento
{let s=circ(5);for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,b=a+0.32;const A=P(a,8),B=P(a,40),C=P(b,40),D=P(b,12);
 s+=`<path d="M${A} L${B} L${C} L${D} Z"/>`;for(let k=1;k<4;k++){const r=8+k*8;s+=line(P(a,r).join(' '),P(b,r*0.98+1).join(' '),1.2)}}
 s+=`<path d="M-46 30 C-36 24 -28 36 -18 30" stroke-width="1.6"/><path d="M18 -36 C28 -42 36 -30 46 -36" stroke-width="1.6"/>`;S.push(s)}
// 4 Ingegneriotronis: due ingranaggi che si incastrano
S.push(gear(12,22,29,-9,-6)+circ(8,-9,-6)+circ(2.5,-9,-6)+gear(8,12,17,24,20,0.2)+circ(4,24,20)+
 [0,1,2,3].map(i=>line(P(i*Math.PI/2,8).map((v,j)=>+v+(j?-6:-9)).join(' '),P(i*Math.PI/2,18).map((v,j)=>+v+(j?-6:-9)).join(' '),1.3)).join(''));
// 5 Mastescientist: compasso che traccia un cerchio con triangolo e stella inscritti
{let s=circ(30,0,6,1.4);const t=[0,1,2].map(i=>P(-Math.PI/2+i*2*Math.PI/3,30).map((v,j)=>+v+(j?6:0)));
 s+=`<path d="M${t[0]} L${t[1]} L${t[2]} Z" stroke-width="1.4"/>`;
 s+=`<path d="M0 -44 L-20 30 M0 -44 L20 30" stroke-width="3.2"/>`+circ(4,0,-44)+line('-13 4','13 4',1.6)+
 `<path d="M0 0 l2 5 5 0 -4 3 2 5 -5 -3 -5 3 2 -5 -4 -3 5 0Z" stroke-width="1.2"/>`;S.push(s)}
// 6 Alchimagister Aetheris: cerchio-quadrato-triangolo-cerchio (quadratura alchemica) con gocce d'etere
{let s=circ(42)+`<rect x="-29.7" y="-29.7" width="59.4" height="59.4"/>`;
 s+=`<path d="M0 -29.7 L25.7 14.8 L-25.7 14.8 Z"/>`+circ(14.8,0,0);
 s+=circ(3,0,0);for(const a of [0,1,2,3]){const [x,y]=P(Math.PI/4+a*Math.PI/2,46);s+=`<path d="M${x} ${+y-4} q3 4 0 6 q-3 -2 0 -6Z" stroke-width="1.2"/>`}
 s+=line('-6 -40','6 -40',1.2)+line('-6 40','6 40',1.2);S.push(s)}
// 7 Filosofarca Temporis: quadrante con 12 tacche, clessidra al centro, lancette e anello esterno
{let s=circ(44)+circ(38,0,0,1.2);for(let i=0;i<12;i++){const a=i*Math.PI/6;s+=line(P(a,i%3?33:30).join(' '),P(a,38).join(' '),i%3?1.2:2.4)}
 for(let i=0;i<60;i++){if(i%5){const a=i*Math.PI/30;s+=line(P(a,41).join(' '),P(a,44).join(' '),0.8)}}
 s+=`<path d="M-12 -22 L12 -22 L2 -2 L12 22 L-12 22 L-2 -2 Z"/><path d="M-6 16 L6 16 L0 8Z" stroke-width="1.2"/><path d="M-5 -16 L5 -16" stroke-width="1.2"/>`;
 s+=line('0 0','18 -14',2)+line('0 0','-7 -26',1.4)+circ(2);S.push(s)}
// 8 Illuminatus Lumenarca: sole raggiante, doppio anello, occhio con l'Arca, stella al vertice
{let s=circ(30)+circ(26,0,0,1.2);for(let i=0;i<24;i++){const a=i*Math.PI/12;const L=i%2?40:47;
  s+=i%2?line(P(a,32).join(' '),P(a,L).join(' '),1.4):`<path d="M${P(a-0.06,32)} L${P(a,L)} L${P(a+0.06,32)}" stroke-width="1.4"/>`}
 s+=`<path d="M-21 0 Q0 -17 21 0 Q0 17 -21 0Z"/>`+circ(7,0,0,1.6)+circ(2.5);
 s+=`<path d="M-15 12 L15 12 L10 19 L-10 19 Z" stroke-width="1.4"/><path d="M0 12 L0 4" stroke-width="1"/>`;
 s+=`<path d="M0 -24 l1.8 4 4.2 .4 -3.2 2.8 1 4.2 -3.8 -2.2 -3.8 2.2 1 -4.2 -3.2 -2.8 4.2 -.4Z" stroke-width="1"/>`;
 for(let i=0;i<8;i++){const [x,y]=P(i*Math.PI/4+Math.PI/8,28);s+=circ(.9,x,y,0.8)}S.push(s)}
window.GRADI_SIMBOLI=S;
// colori dipinti per ordine: [campo della formella, colore del rilievo, tinta di riempimento]
const COL=[["#ecd3a2","#7a3a18","#e0782a"],["#e8d2a6","#6b4420","#b07a3a"],["#e2dcb8","#4f5a3a","#8fa6b8"],["#e6d6b0","#5a4a36","#b08a4a"],
 ["#dcdcc4","#2f4a5a","#5a8aa6"],["#e6d2bc","#5a2a4a","#3e8a6a"],["#ddd0b0","#3a3050","#4a5ea8"],["#f2dc9e","#7a4e08","#e8b43a"]];
let uid=0;
window.GRADI_COL=COL;
window.gradoSVG=(i,opts={})=>{
 if(!opts.relief) return `<svg viewBox="-50 -50 100 100" xmlns="http://www.w3.org/2000/svg" class="${opts.cls||''}"><g fill="none" stroke="${opts.ink||'#8b2b14'}" stroke-width="${opts.w||2.2}" stroke-linejoin="round" stroke-linecap="round">${S[i]}</g></svg>`;
 const id='rl'+(uid++),c=COL[i],k=opts.k||1,plate=opts.plate!==false;
 return `<svg viewBox="-56 -56 112 112" xmlns="http://www.w3.org/2000/svg" class="${opts.cls||''}"><defs>
<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">
 <feGaussianBlur in="SourceAlpha" stdDeviation="${1.4*k}" result="b"/>
 <feDiffuseLighting in="b" surfaceScale="${5*k}" diffuseConstant="1.15" lighting-color="#fff" result="d"><feDistantLight azimuth="225" elevation="42"/></feDiffuseLighting>
 <feComposite in="d" in2="SourceAlpha" operator="in" result="d2"/>
 <feSpecularLighting in="b" surfaceScale="${5*k}" specularConstant="1" specularExponent="22" lighting-color="#fff6dc" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>
 <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
 <feBlend in="SourceGraphic" in2="d2" mode="multiply" result="m"/>
 <feComposite in="m" in2="s2" operator="arithmetic" k2="1" k3=".55" result="lit"/>
 <feOffset in="SourceAlpha" dx="${1.4*k}" dy="${1.8*k}" result="o"/><feGaussianBlur in="o" stdDeviation="${1.1*k}" result="ob"/>
 <feFlood flood-color="#2a1404" flood-opacity=".55"/><feComposite in2="ob" operator="in" result="sh"/>
 <feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter>
<radialGradient id="${id}p" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff8e6"/><stop offset=".55" stop-color="${c[0]}"/><stop offset="1" stop-color="#c8a470"/></radialGradient>
<filter id="${id}i"><feGaussianBlur in="SourceAlpha" stdDeviation="2"/><feOffset dx="1.2" dy="1.6"/><feComposite in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1"/><feFlood flood-color="#3a1e06" flood-opacity=".5"/><feComposite operator="in" in2="SourceAlpha"/><feComposite in2="SourceGraphic" operator="over"/></filter>
</defs>${plate?`<circle r="54" fill="${c[1]}"/><circle r="51" fill="url(#${id}p)"/><circle r="49.5" fill="none" stroke="#3a1e06" stroke-opacity=".25" stroke-width="3"/>`:''}
<g filter="url(#${id})" stroke="${c[1]}" fill="${c[2]}" fill-opacity=".85" stroke-width="${opts.w||3.4}" stroke-linejoin="round" stroke-linecap="round">${S[i]}</g></svg>`;};
})();
