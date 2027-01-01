const app=document.getElementById('app');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const mk=o=>{const s=new Set();o.ch=shuf(o.ch.filter(c=>c&&c.t!=null&&!s.has(c.t)&&s.add(c.t)));return o};
const f1=v=>(+v).toFixed(1);
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const sg=n=>n<0?'−'+(-n):String(n);
const pn=n=>n<0?`(−${-n})`:String(n);
const fr=(p,q)=>{if(q<0){p=-p;q=-q}const g=gcd(p,q)||1;p/=g;q/=g;return q===1?sg(p):(p<0?'−':'')+Math.abs(p)+'/'+q};
const isInt=x=>Number.isInteger(x);
const rt=n=>{let k=1,m=n;for(let i=2;i*i<=m;i++)while(m%(i*i)===0){m/=i*i;k*=i}return m===1?String(k):(k===1?'':k)+'√'+m};
let CID=0;
/* グラフ（座標平面） */
function plot(o){const[x0,x1]=o.xr,[y0,y1]=o.yr,u=o.u||Math.min(320/(x1-x0),280/(y1-y0)),ox=24-x0*u,oy=18+y1*u,W=(x1-x0)*u+44,H=(y1-y0)*u+36;
 const X=x=>ox+x*u,Y=y=>oy-y*u,id='cp'+(++CID),tkx=o.tk||(x1-x0>12?2:1),tky=o.tk||(y1-y0>13?2:1);
 let s=`<defs><clipPath id="${id}"><rect x="${f1(X(x0))}" y="${f1(Y(y1))}" width="${f1((x1-x0)*u)}" height="${f1((y1-y0)*u)}"/></clipPath></defs>`,g='';
 if(o.grid!==false){for(let x=Math.ceil(x0);x<=x1;x+=o.gs||1)g+=`M${f1(X(x))} ${f1(Y(y0))}V${f1(Y(y1))}`;for(let y=Math.ceil(y0);y<=y1;y+=o.gs||1)g+=`M${f1(X(x0))} ${f1(Y(y))}H${f1(X(x1))}`;s+=`<path d="${g}" class="grid"/>`}
 s+=`<path d="M${f1(X(x0))} ${f1(Y(0))}H${f1(X(x1)+6)}M${f1(X(0))} ${f1(Y(y0))}V${f1(Y(y1)-6)}" class="axis"/>`;
 s+=`<text x="${f1(X(x1)+10)}" y="${f1(Y(0)+5)}" class="lab sm">x</text><text x="${f1(X(0)+10)}" y="${f1(Y(y1)-4)}" class="lab sm">y</text><text x="${f1(X(0)-8)}" y="${f1(Y(0)+15)}" class="lab sm">O</text>`;
 for(let x=Math.ceil(x0/tkx)*tkx;x<=x1;x+=tkx)if(x)s+=`<text x="${f1(X(x))}" y="${f1(Y(0)+15)}" class="lab sm">${sg(x)}</text>`;
 for(let y=Math.ceil(y0/tky)*tky;y<=y1;y+=tky)if(y)s+=`<text x="${f1(X(0)-6)}" y="${f1(Y(y)+4)}" class="lab sm" style="text-anchor:end">${sg(y)}</text>`;
 let c='';for(const f of o.fns||[]){let d='',pen=false;const a=f.from??x0,b=f.to??x1;for(let i=0;i<=160;i++){const x=a+(b-a)*i/160,y=f.f(x);if(!isFinite(y)||y>y1+50||y<y0-50){pen=false;continue}d+=(pen?'L':'M')+f1(X(x))+' '+f1(Y(y));pen=true}c+=`<path d="${d}" class="${f.cls||'curve'}"/>`}
 for(const sgm of o.segs||[])c+=`<path d="M${f1(X(sgm.a[0]))} ${f1(Y(sgm.a[1]))}L${f1(X(sgm.b[0]))} ${f1(Y(sgm.b[1]))}" class="${sgm.cls||'dash'}"/>`;
 s+=`<g clip-path="url(#${id})">${c}</g>`;
 for(const p of o.pts||[])s+=`<circle cx="${f1(X(p.x))}" cy="${f1(Y(p.y))}" r="5.5" class="${p.cls||'pt'}"/>`+(p.lab?`<text x="${f1(X(p.x)+(p.dx??8))}" y="${f1(Y(p.y)+(p.dy??-8))}" class="lab sm ${p.lc||''}" style="text-anchor:${p.a||'start'}">${p.lab}</text>`:'');
 for(const t of o.txt||[])s+=`<text x="${f1(X(t.x)+(t.dx||0))}" y="${f1(Y(t.y)+(t.dy||0))}" class="lab ${t.cls||''}" style="text-anchor:${t.a||'middle'}">${t.t}</text>`;
 return `<svg class="fig" viewBox="0 0 ${f1(W)} ${f1(H)}" style="max-width:${Math.round(Math.min(440,W*1.25,W*380/H))}px" role="img" aria-label="${o.aria||'グラフ'}">${s}</svg>`}
/* 角の しるし：点Pで、Aの向きとBの向きの あいだ */
function arcAt(P,A,B,lab,o={}){const r=o.r||22,t1=Math.atan2(A[1]-P[1],A[0]-P[0]),t2=Math.atan2(B[1]-P[1],B[0]-P[0]);let a=t1,d=t2-t1;while(d<0)d+=2*Math.PI;if(d>Math.PI){a=t2;d=2*Math.PI-d}
 const e=a+d,pt=t=>`${f1(P[0]+r*Math.cos(t))} ${f1(P[1]+r*Math.sin(t))}`,m=a+d/2,L=o.L||r+16;
 return `<path d="M${pt(a)}A${r} ${r} 0 0 1 ${pt(e)}" class="${o.cls||'arc'}"/>`+(lab?`<text x="${f1(P[0]+L*Math.cos(m))}" y="${f1(P[1]+L*Math.sin(m)+5)}" class="lab ${o.lc||''}">${lab}</text>`:'')}
const tx=(x,y,t,c='',a='middle')=>`<text x="${f1(x)}" y="${f1(y)}" class="lab ${c}" style="text-anchor:${a}">${t}</text>`;
const tbl=(rows)=>`<table class="tbl">${rows.map(r=>`<tr>${r.map(c=>typeof c==='object'?`<${c.h?'th':'td'} class="${c.c||''}">${c.t}</${c.h?'th':'td'}>`:`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

const W=360,H=270,FL=238;let c=null;
const P=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),L=(a,b,p)=>a+(b-a)*p,EO=p=>1-(1-p)**3,EI=p=>p*p;
const INK='#2b1d0e',sin=Math.sin,PI=Math.PI;
/* ---- 絵の 道具 ---- */
function bx(x,y,w,h,r,f,s=INK,lw=2.5){c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}}
function el(x,y,a,b,f,s=INK,rot=0,lw=2.5){c.beginPath();c.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),rot,0,PI*2);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}}
function ln(ps,s=INK,lw=3){c.beginPath();ps.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.strokeStyle=s;c.lineWidth=lw;c.lineCap=c.lineJoin='round';c.stroke()}
function at(x,y,rot,sx,sy,f){c.save();c.translate(x,y);c.rotate(rot);c.scale(sx,sy);f();c.restore()}
function wd(s,x,y,z=30,f='#e03131',rot=0){c.save();c.font=`900 ${z}px 'Zen Maru Gothic',sans-serif`;const w=c.measureText(s).width/2+6;x=Math.max(w,Math.min(W-w,x));c.translate(x,y);c.rotate(rot);c.textAlign='center';c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#fff';c.strokeText(s,0,0);c.fillStyle=f;c.fillText(s,0,0);c.restore()}
function pop(t,a,s,x,y,z=32,f,rot=-.08){if(t<a)return;const p=P(t,a,a+.15);wd(s,x,y,z*(p<1?L(.3,1.25,p):L(1.25,1,P(t,a+.15,a+.3))),f,rot)}
function bits(t,a,x,y,n,cs,v=120,g=260){if(t<a)return;const u=t-a;for(let i=0;i<n;i++){const an=i*2.399,sp=v*(.5+(i*37%50)/100),X=x+Math.cos(an)*sp*u,Y=y+sin(an)*sp*u-60*u+g*u*u/2;if(Y>H+8)continue;el(X,Math.min(Y,FL+4),3+i%4,3+i%3,cs[i%cs.length],null)}}
function smoke(t,a,x,y,n=6,f='#adb5bd'){if(t<a)return;const u=(t-a)*1.2;c.globalAlpha=Math.max(0,1-u);for(let i=0;i<n;i++)el(x+Math.cos(i*1.7)*40*u,y-30*u+sin(i*1.7)*26*u,9+16*u,9+16*u,f,null);c.globalAlpha=1}
function face(x,y,m,b=1){const e=(dx)=>{if(m==='x'){ln([[x+dx-5,y-5],[x+dx+5,y+5]]);ln([[x+dx+5,y-5],[x+dx-5,y+5]])}else if(m==='shut'||m==='happy'){c.beginPath();c.arc(x+dx,y+(m==='happy'?3:-2),5,m==='happy'?PI:0,m==='happy'?0:PI);c.strokeStyle=INK;c.lineWidth=3;c.stroke()}else if(m==='flat')ln([[x+dx-6,y],[x+dx+6,y]]);else{const r=m==='wow'?8:5.5;el(x+dx,y,r,r,'#fff',INK,0,2);el(x+dx+(m==='side'?3:0),y,2.6,2.6,INK,null)}};e(-11);e(11);
 if(m==='wow')el(x,y+12,4,5,INK,null);else if(m==='ok'||m==='happy'){c.beginPath();c.arc(x,y+7,6,0,PI);c.strokeStyle=INK;c.lineWidth=2.5;c.stroke()}else if(m==='x'||m==='sad'){c.beginPath();c.arc(x,y+15,5,PI,0);c.strokeStyle=INK;c.lineWidth=2.5;c.stroke()}else ln([[x-5,y+11],[x+5,y+11]],INK,2.5)}
/* ロボ「ポンコ」：足もとが 原点 */
function bot(x,y,o={}){const f=o.f||'#74c0fc';at(x,y,o.r||0,o.sx||1,o.sy||1,()=>{const w=o.walk||0;
 bx(-15,-10+Math.min(0,sin(w)*4),12,10,3,'#495057');bx(3,-10+Math.min(0,-sin(w)*4),12,10,3,'#495057');
 if(o.a1!==0)ln([[-20,-36],[-32,(o.a1??-22)]],INK,6);if(o.a2!==0)ln([[20,-36],[(o.ax??32),(o.a2??-22)]],INK,6);
 bx(-20,-46,40,38,8,f);el(0,-27,6,6,'#ffd43b',INK,0,2);bx(-27,-86,54,42,12,f);bx(-21,-79,42,29,8,o.fc||'#fff',INK,2);
 if(!o.noant){ln([[0,-86],[o.ant||0,-97]]);el(o.ant||0,-99,4,4,'#ff6b6b',INK,0,2)}
 face(0,-68,o.m||'n');o.x&&o.x()})}
function dizzy(x,y,t){for(let i=0;i<3;i++)wd('★',x+Math.cos(t*6+i*2.1)*30,y+sin(t*6+i*2.1)*8,15,'#f59f00')}
function cat(x,y,o={}){at(x,y,o.r||0,o.sx||1,1,()=>{ln([[-24,-14],[-38,-26],[-34,-38]],'#f08c00',7);bx(-26,-26,48,24,12,'#ffa94d');bx(4,-46,36,30,12,'#ffa94d');ln([[8,-42],[9,-54],[18,-45]]);ln([[36,-42],[35,-54],[26,-45]]);if(o.m==='mad'){ln([[11,-37],[18,-33]]);ln([[33,-37],[26,-33]])}el(15,-30,2.6,o.m==='cool'?1:3.4,INK,null);el(29,-30,2.6,o.m==='cool'?1:3.4,INK,null);ln([[19,-23],[22,-21],[25,-23]],INK,2)})}
function room(w,f){c.fillStyle=w;c.fillRect(0,0,W,H);c.fillStyle=f;c.fillRect(0,FL,W,H-FL);ln([[0,FL],[W,FL]],INK,2.5)}
function win(){bx(20,28,64,52,6,'#a5d8ff');ln([[52,28],[52,80]]);ln([[20,54],[84,54]])}
let AC=null;
function snd(n){if(D.mute)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
 const tone=(ty,a,b,d,v=.16,s=0)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(a,t+s);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+s+d);g.gain.setValueAtTime(v,t+s);g.gain.exponentialRampToValueAtTime(.001,t+s+d);o.connect(g).connect(AC.destination);o.start(t+s);o.stop(t+s+d)};
 const nz=(f,d,v=.25)=>{const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length);const s=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;q.type='lowpass';q.frequency.value=f;g.gain.value=v;s.connect(q).connect(g).connect(AC.destination);s.start()};
 ({up:()=>tone('sine',300,900,.2),slide:()=>tone('sine',1100,220,.5),pat:()=>nz(1500,.08),thud:()=>{tone('sine',160,45,.25,.35);nz(400,.12)},splat:()=>{nz(900,.3,.4);tone('sine',300,70,.2)},crash:()=>{nz(5000,.35,.25);tone('square',500,120,.2,.08)},boom:()=>{nz(1200,.6,.5);tone('sine',120,30,.5,.35)},ting:()=>{tone('triangle',1320,1320,.35,.13);tone('triangle',1980,1980,.35,.07,.05)},dun:()=>{tone('triangle',330,320,.22);tone('triangle',247,180,.55,.18,.24)},munch:()=>{nz(2200,.08);tone('square',180,120,.1,.06)},fizz:()=>nz(9000,1,.12),wind:()=>nz(2500,1,.2),blow:()=>nz(700,.6,.14),chu:()=>{tone('triangle',900,1500,.08);nz(4000,.1,.15)},fart:()=>{for(let i=0;i<9;i++)tone('sawtooth',130-i*5+(i%2)*30,80,.13,.09,i*.12)},fan:()=>[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,.18,.12,i*.09))}[n]||(()=>{}))()}catch(e){}}
