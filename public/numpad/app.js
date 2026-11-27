(function(){
'use strict';
/* ================= utilities ================= */
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>performance.now();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let rnd=Math.random;
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const pick=a=>a[Math.floor(rnd()*a.length)];
function inGroup(s){s=String(s);if(s.length<=3)return s;const l=s.slice(-3);let r=s.slice(0,-3);const p=[];while(r.length>2){p.unshift(r.slice(-2));r=r.slice(0,-2)}if(r)p.unshift(r);return p.join(',')+','+l}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ICON={
  star:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>',
  lock:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  bulb:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>',
  flame:'<svg class="i flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-6.7 0-3.6-2.4-5.8-4-8.3-.6 2-1.6 3-3 3.5.4-3-.6-5.7-3-7.5.2 3.3-1.6 5.3-3.3 7.4A8 8 0 0 0 5 15.3C5 19.3 8 22 12 22z" fill="currentColor" stroke="none"/></svg>',
  pause:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>',
  redo:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  pad:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="2.5" width="17" height="19" rx="3"/><path d="M7 7h2M11 7h2M15 7h2M7 11h2M11 11h2M7 15h6M15 11v6"/></svg>',
  calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="3"/><rect x="7" y="5.5" width="10" height="4" rx="1"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/></svg>'
};

/* ================= storage ================= */
const KEY='fl-numpad-v1';
function DEF(){return{v:1,onboarded:false,layout:'pad',
  settings:{padOnly:false,blind:false,stop:true,sound:false,motion:false,theme:'app',goal:150,cgoal:100,unlockAll:false,autoUp:true,tick:false,speak:'off',hands:0},tempo:{},calc:{min:0,y:0,n:0,best:0,ladder:0},
  start:{pad:1,calc:1},lessons:{pad:{},calc:{}},tech:{},keys:{pad:{},calc:{}},hist:[],xp:0,
  streak:{last:'',n:0,best:0},badges:{},games:{},hints:{numlock:false},ledgerRight:0,bestKpm:0,bestCombo:0,blind3:false,daily:{}}}
const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
const BAD_KEY=k=>k==='__proto__'||k==='constructor'||k==='prototype';
const num=(v,lo,hi,d)=>{v=Number(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):(d||0)};
const own=(o,k)=>isObj(o)&&!BAD_KEY(k)&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const TOK_RE=/^(\d|00|\.|[+\-*\/%]|enter|sqrt|gt|m\+|m-|mrc|bs|neg|c|ac)$/,DATE_RE=/^\d{4}-\d\d-\d\d$/;
const BADGE_IDS='first home3 spotless century lightning cert graduate both blind3 combo50 streak3 streak10 rain50 ledger10 diamond unbroken elephant daily techall'.split(' ');
/* Builds a fresh state from untrusted data: known keys only, numbers clamped, strings cut short. */
function clean(o){const d=DEF();if(!isObj(o))return d;const g=k=>own(o,k);
  d.onboarded=!!g('onboarded');d.layout=g('layout')==='calc'?'calc':'pad';
  const st=isObj(g('settings'))?g('settings'):{};for(const k of['padOnly','blind','stop','sound','motion','unlockAll','autoUp','tick'])if(own(st,k)!==undefined)d.settings[k]=!!own(st,k);
  d.settings.theme=['light','dark'].includes(own(st,'theme'))?own(st,'theme'):'app';d.settings.goal=Math.round(num(own(st,'goal'),40,400,150));d.settings.cgoal=Math.round(num(own(st,'cgoal'),30,400,100));d.settings.speak=['figure','key'].includes(own(st,'speak'))?own(st,'speak'):'off';d.settings.hands=[5,10,15].includes(own(st,'hands'))?own(st,'hands'):0;
  const tp=g('tempo');if(isObj(tp))for(const k of Object.keys(tp))if(/^(L([1-9]|1[0-4])|T:(gt|mem|pct|pow|rec|sqrt|disc)|ledger|ladder|echo|daily)$/.test(k))d.tempo[k]=Math.round(num(own(tp,k),30,400,45));
  const cc=g('calc');for(const k of['min','y','n','best','ladder'])d.calc[k]=num(own(cc,k),0,1e7);
  for(const l of['pad','calc']){d.start[l]=Math.round(num(own(g('start'),l),1,15,1));
    const ls=own(g('lessons'),l);for(let n=1;n<=15;n++){const v=own(ls,String(n));if(isObj(v))d.lessons[l][n]={s:Math.round(num(own(v,'s'),0,3)),k:num(own(v,'k'),0,2000),a:num(own(v,'a'),0,100),at:num(own(v,'at'),0,9e15)}}
    const ks=own(g('keys'),l);if(isObj(ks))for(const t of Object.keys(ks)){const v=own(ks,t);if(TOK_RE.test(t)&&isObj(v))d.keys[l][t]={n:num(own(v,'n'),0,1e7),t:num(own(v,'t'),0,1e10),c:num(own(v,'c'),0,1e7),e:num(own(v,'e'),0,1e7)}}}
  for(const id of['gt','mem','pct','pow','rec','sqrt','disc']){const v=own(g('tech'),id);if(isObj(v))d.tech[id]={done:true,k:num(own(v,'k'),0,2000),a:num(own(v,'a'),0,100)}}
  const h=g('hist');if(Array.isArray(h))d.hist=h.filter(isObj).slice(-120).map(v=>({d:num(own(v,'d'),0,9e15),k:Math.round(num(own(v,'k'),0,2000)),a:num(own(v,'a'),-1,100),l:own(v,'l')==='calc'?'calc':'pad',w:typeof own(v,'w')==='string'?own(v,'w').slice(0,40):''}));
  d.xp=Math.round(num(g('xp'),0,1e9));const sk=g('streak');d.streak={last:DATE_RE.test(own(sk,'last'))?own(sk,'last'):'',n:Math.round(num(own(sk,'n'),0,1e5)),best:Math.round(num(own(sk,'best'),0,1e5))};
  for(const id of BADGE_IDS){const v=own(g('badges'),id);if(v!==undefined)d.badges[id]=num(v,0,9e15,1)}
  const G=g('games'),gn=(k,f)=>{const v=own(G,k);if(isObj(v))d.games[k]=f(v)};
  gn('rain',v=>({hi:num(own(v,'hi'),0,1e9),cleared:num(own(v,'cleared'),0,1e6)}));gn('ledger',v=>({hi:num(own(v,'hi'),0,1e9)}));
  gn('sprint',v=>({best:num(own(v,'best'),0,2000),rank:['Bronze','Silver','Gold','Diamond'].includes(own(v,'rank'))?own(v,'rank'):'Bronze',diamond:!!own(v,'diamond')}));
  gn('zero',v=>({best:num(own(v,'best'),0,1e6)}));gn('echo',v=>({best:num(own(v,'best'),0,40),hi:num(own(v,'hi'),0,1e9)}));gn('echoCalc',v=>({best:num(own(v,'best'),0,40)}));
  d.hints.numlock=!!own(g('hints'),'numlock');d.ledgerRight=Math.round(num(g('ledgerRight'),0,1e6));d.bestKpm=Math.round(num(g('bestKpm'),0,2000));d.bestCombo=Math.round(num(g('bestCombo'),0,1e6));d.blind3=!!g('blind3');
  const dl=g('daily');if(isObj(dl))for(const k of Object.keys(dl)){const v=own(dl,k);if(DATE_RE.test(k)&&isObj(v))d.daily[k]={score:num(own(v,'score'),0,2000),k:num(own(v,'k'),0,2000),a:num(own(v,'a'),0,100)}}
  if(typeof g('lastTip')==='string')d.lastTip=g('lastTip').slice(0,300);
  return d}
let loadFailed=false;
function load(){try{const raw=localStorage.getItem(KEY);if(raw)return clean(JSON.parse(raw))}catch(e){loadFailed=true}return DEF()}
let S=load();
let saveFail=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!saveFail){saveFail=true;toast('Progress cannot be saved in this browser. Export a copy from Settings.')}}}

/* ================= look ================= */
const mq=q=>!!(window.matchMedia&&window.matchMedia(q).matches);
function appTheme(){let t=null;try{t=localStorage.getItem('fl-theme')}catch(e){}return t}
function applyTheme(){const st=S.settings.theme;let t=st==='light'||st==='dark'?st:appTheme();if(t!=='light'&&t!=='dark')t=mq('(prefers-color-scheme: dark)')?'dark':'light';document.documentElement.setAttribute('data-theme',t);let m=null;try{m=localStorage.getItem('fl-motion')}catch(e){}document.documentElement.classList.toggle('rm',!!(S.settings.motion||m==='on'||mq('(prefers-reduced-motion: reduce)')))}
const reduced=()=>document.documentElement.classList.contains('rm');
if(window.matchMedia){try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}}

/* ================= sound ================= */
let AC=null,noiseBuf=null;
function actx(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(AC.state==='suspended')AC.resume();return AC}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec)}
function sClick(){if(!S.settings.sound)return;const a=actx();if(!a)return;const t=a.currentTime;
  if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate*0.03,a.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  const n=a.createBufferSource();n.buffer=noiseBuf;const bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2600+Math.random()*500;bp.Q.value=1.2;const g=a.createGain();env(g,t,0.002,0.22,0.035);n.connect(bp).connect(g).connect(a.destination);n.start(t);
  const o=a.createOscillator(),g2=a.createGain();o.type='sine';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(90,t+0.04);env(g2,t,0.002,0.12,0.04);o.connect(g2).connect(a.destination);o.start(t);o.stop(t+0.06)}
function sBuzz(){if(!S.settings.sound)return;const a=actx();if(!a)return;const t=a.currentTime;[110,116].forEach(f=>{const o=a.createOscillator(),g=a.createGain(),lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;o.type='sawtooth';o.frequency.value=f;env(g,t,0.005,0.06,0.16);o.connect(lp).connect(g).connect(a.destination);o.start(t);o.stop(t+0.2)})}
function sChime(up){if(!S.settings.sound)return;const a=actx();if(!a)return;const t=a.currentTime;(up?[660,880,1320]:[880,1320]).forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;env(g,t+i*0.07,0.005,0.07,0.25);o.connect(g).connect(a.destination);o.start(t+i*0.07);o.stop(t+i*0.07+0.3)})}
function sPop(){if(!S.settings.sound)return;const a=actx();if(!a)return;const t=a.currentTime;const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(1040,t+0.07);env(g,t,0.003,0.08,0.09);o.connect(g).connect(a.destination);o.start(t);o.stop(t+0.12)}

/* ================= keypad model ================= */
const FN={T:'thumb',I:'index',M:'middle',R:'ring',L:'little'};
const FNAME={T:'Thumb',I:'Index',M:'Middle',R:'Ring',L:'Little'};
const fword=f=>f==='T'?'thumb':FN[f]+' finger';
// [token,label,col,row,colspan,rowspan,finger,class,kbd]
const PAD=[['numlock','Num',1,1,1,1,'I','fn sm'],['/','/',2,1,1,1,'M','op'],['*','*',3,1,1,1,'R','op'],['-','−',4,1,1,1,'L','op'],
 ['7','7',1,2,1,1,'I'],['8','8',2,2,1,1,'M'],['9','9',3,2,1,1,'R'],['+','+',4,2,1,2,'L','op'],
 ['4','4',1,3,1,1,'I'],['5','5',2,3,1,1,'M'],['6','6',3,3,1,1,'R'],
 ['1','1',1,4,1,1,'I'],['2','2',2,4,1,1,'M'],['3','3',3,4,1,1,'R'],['enter','Enter',4,4,1,2,'L','op sm'],
 ['0','0',1,5,2,1,'T','wide'],['.','.',3,5,1,1,'R']];
const CALC=[['m+','M+',1,1,1,1,'I','fn sm','P'],['m-','M−',2,1,1,1,'M','fn sm','M'],['mrc','MRC',3,1,1,1,'R','fn sm','R'],['gt','GT',4,1,1,1,'L','fn sm','G'],['ac','AC',5,1,1,1,'L','fn sm','⇧Esc'],
 ['bs','→',1,2,1,1,'I','op','⌫'],['%','%',2,2,1,1,'M','op','%'],['sqrt','√',3,2,1,1,'R','op','S'],['/','÷',4,2,1,1,'L','op','/'],['c','C/CE',5,2,1,1,'L','fn sm','Esc'],
 ['7','7',1,3,1,1,'I'],['8','8',2,3,1,1,'M'],['9','9',3,3,1,1,'R'],['*','×',4,3,1,1,'L','op','*'],['neg','+/−',5,3,1,1,'L','fn sm','N'],
 ['4','4',1,4,1,1,'I'],['5','5',2,4,1,1,'M'],['6','6',3,4,1,1,'R'],['-','−',4,4,1,1,'L','op','-'],['enter','=',5,4,1,3,'L','op','Enter'],
 ['1','1',1,5,1,1,'I'],['2','2',2,5,1,1,'M'],['3','3',3,5,1,1,'R'],['+','+',4,5,1,2,'L','op','+'],
 ['0','0',1,6,1,1,'T'],['00','00',2,6,1,1,'T','','Q'],['.','.',3,6,1,1,'R','','.']];
const defs=()=>S.layout==='calc'?CALC:PAD;
const defOf=t=>defs().find(d=>d[0]===t);
const fingerOf=t=>{const d=defOf(t);return d?d[6]:'I'};
function lbl(t){const d=defOf(t);if(d)return d[1];return({enter:'Enter','*':'*','/':'/','-':'−'})[t]||t}
const spoken=t=>({'.':'point','+':'plus','-':'minus','*':'times','/':'divide',enter:S.layout==='calc'?'equals':'Enter','00':'double zero','%':'percent',sqrt:'square root',gt:'G T','m+':'M plus','m-':'M minus',mrc:'M R C',bs:'back space',neg:'change sign',c:'C',ac:'A C'})[t]||t;

/* ================= DOM refs ================= */
const padEl=$('#pad'),arena=$('#arena'),live=$('#live');
let keyEls={};
function announce(m){live.textContent='';requestAnimationFrame(()=>{live.textContent=m})}
let toastT=0;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}

function renderPad(){
  const calc=S.layout==='calc';
  padEl.className='pad'+(calc?' calc':'');
  $('#caseTop').innerHTML=calc?'<div class="case-top"><span>12 DIGITS</span><span class="solar" aria-hidden="true"></span></div><div class="lcd" id="lcd" role="status" aria-live="off"><span class="sr-only">Calculator display </span><div class="lcd-ind" aria-hidden="true"><span id="iM">M</span><span id="iGT">GT</span><span id="iE">E</span><span id="iOp" class="on" style="margin-left:auto"></span></div><div class="lcd-num" id="lcdNum">0.</div></div>':'';
  let h='';
  for(const d of defs()){const [t,l,c,r,cs,rs,f,cls,kb]=d;const row=r;
    const sr={'−':'minus','÷':'divide','×':'times','→':'backspace','√':'square root'}[l];const aria=`${sr?' ('+sr+')':''}, ${fword(f)}${kb?', keyboard '+kb:''}`;
    h+=`<button type="button" tabindex="-1" class="key f-${FN[f]} ${cls||''}" data-t="${esc(t)}" style="grid-column:${c}/span ${cs};grid-row:${row}/span ${rs}"${kb?` title="${esc(l)}: keyboard ${esc(kb)}"`:''}><span class="lb">${esc(l)}</span><span class="sr-only">${esc(aria)}</span>${t==='5'?'<span class="bump"></span>':''}<span class="ft" aria-hidden="true">${f}</span>${kb?`<span class="kb" aria-hidden="true">${esc(kb)}</span>`:''}</button>`}
  padEl.innerHTML=h;keyEls={};$$('.key',padEl).forEach(b=>keyEls[b.dataset.t]=b);
  renderHand();
  if(calc)lcdShow();
}
function flashKey(t,cls,ms){const b=keyEls[t];if(!b)return;b.classList.remove(cls);void b.offsetWidth;b.classList.add(cls);clearTimeout(b['_'+cls]);b['_'+cls]=setTimeout(()=>b.classList.remove(cls),ms||110)}
let curTarget=null;
function setTarget(t){if(curTarget&&keyEls[curTarget])keyEls[curTarget].classList.remove('target');curTarget=t;
  const show=t&&!S.settings.blind;if(show&&keyEls[t])keyEls[t].classList.add('target');handOn(show?fingerOf(t):null)}
let lastPD=0;padEl.addEventListener('pointerdown',e=>{const b=e.target.closest('.key');if(!b)return;e.preventDefault();if(e.button>0)return;lastPD=Date.now();input(b.dataset.t,{screen:true})});
padEl.addEventListener('click',e=>{const b=e.target.closest('.key');if(!b||Date.now()-lastPD<1000)return;input(b.dataset.t,{screen:true})});
padEl.addEventListener('contextmenu',e=>e.preventDefault());

/* hand diagram */
function renderHand(){
  const F=[['T','M22 150 C 8 128 6 104 18 92 C 28 84 40 92 44 104 L 56 132 Z',30,124],['I','M54 30 a12 12 0 0 1 24 0 V104 H54 Z',66,52],['M','M82 16 a12 12 0 0 1 24 0 V104 H82 Z',94,40],['R','M110 26 a12 12 0 0 1 24 0 V104 H110 Z',122,50],['L','M138 48 a11 11 0 0 1 22 0 V108 H138 Z',149,70]];
  let s='<svg viewBox="0 0 170 200" role="img" aria-label="Right hand: which finger presses the highlighted key"><title>Right hand finger chart</title>';
  s+='<path class="fg palm" d="M46 100 H162 V150 C162 178 140 194 106 194 C72 194 50 180 44 156 L40 132 Z" style="fill:var(--surface-2)"/>';
  for(const [f,d,x,y] of F)s+=`<path class="fg" data-f="${f}" d="${d}" style="--fc:var(--f-${FN[f]})"/><text x="${x}" y="${y}" text-anchor="middle" data-tf="${f}">${f}</text>`;
  s+='<text x="104" y="160" text-anchor="middle" id="handTxt" style="font-size:12px"></text></svg>';
  const calc=S.layout==='calc';
  const rows=[['T',calc?'0 00':'0'],['I',calc?'1 4 7 → M+':'1 4 7'],['M',calc?'2 5 8 % M−':'2 5 8 /'],['R',calc?'3 6 9 . √ MRC':'3 6 9 . *'],['L',calc?'+ − × ÷ = GT and right column':'+ − Enter']];
  s+='<ul class="legend" aria-label="Finger chart">'+rows.map(([f,k])=>`<li class="f-${FN[f]}"><span class="ft" aria-hidden="true">${f}</span><b>${FNAME[f]}</b><span class="k">${esc(k)}</span></li>`).join('')+'</ul>';
  $('#hand').innerHTML=s;
}
function handOn(f){$$('#hand .fg[data-f]').forEach(p=>p.classList.toggle('on',p.dataset.f===f));$$('#hand text[data-tf]').forEach(t=>t.style.fill=t.dataset.tf===f?'var(--f-on)':'');const ht=$('#handTxt');if(ht)ht.textContent=f?fword(f).replace(/^./,x=>x.toUpperCase()):''}

/* ================= keyboard input ================= */
const NUMCODE={Numpad0:'0',Numpad1:'1',Numpad2:'2',Numpad3:'3',Numpad4:'4',Numpad5:'5',Numpad6:'6',Numpad7:'7',Numpad8:'8',Numpad9:'9',NumpadDecimal:'.',NumpadComma:'.',NumpadAdd:'+',NumpadSubtract:'-',NumpadMultiply:'*',NumpadDivide:'/',NumpadEnter:'enter',NumpadEqual:'enter'};
const CALCLET={q:'00',p:'m+',m:'m-',r:'mrc',g:'gt',s:'sqrt',n:'neg'};
function tokenOf(e){const c=e.code||'',k=e.key||'';const calc=S.layout==='calc';
  if(k==='Escape')return{t:e.shiftKey?'ac':'esc'};
  if(c==='NumLock'||k==='NumLock')return{t:'numlock'};
  if(NUMCODE[c]){const t=NUMCODE[c];if(/^\d$/.test(t)&&!/^\d$/.test(k))return{t,numOff:true};return{t,pad:true}}
  if(/^\d$/.test(k))return{t:k,main:true,top:/^Digit/.test(c)||!c,numOff:c&&/^Digit/.test(c)&&e.getModifierState&&e.getModifierState('NumLock')===false};
  if(k==='.')return{t:'.',main:true};
  if('+-*/'.includes(k)&&k.length===1)return{t:k,main:true};
  if(k==='Enter')return{t:'enter',main:true};
  if(k==='='&&calc)return{t:'enter'};
  if(k==='Backspace')return{t:'bs'};
  if(calc){if(k==='%')return{t:'%'};const l=k.toLowerCase();if(CALCLET[l]&&k.length===1)return{t:CALCLET[l]}}
  return null}
const anyDialog=()=>!!document.querySelector('dialog[open]');
/* A fresh result card: Enter or Space on its buttons, and any auto-repeat, wait 600 ms so the drill's last key cannot skip it. */
const cardGuard=e=>(e.key==='Enter'||e.key===' ')&&ctrl&&!ctrl.typing&&ctrl.at&&(e.repeat||now()-ctrl.at<600)&&e.target&&e.target.closest&&e.target.closest('#arena');
document.addEventListener('keyup',e=>{if(cardGuard(e))e.preventDefault()},true);
document.addEventListener('keydown',e=>{
  if(cardGuard(e)){e.preventDefault();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&document.body.classList.contains('drawer')){closeDrawer();return}
  if(ctrl&&ctrl.roll&&!anyDialog()){const k=e.key,tg=e.target,onCtl=tg&&tg.closest&&tg.closest('button,a[href],input,select');
    if(k===' '&&!onCtl){e.preventDefault();if(!e.repeat&&ctrl.space)ctrl.space();return}
    if(k==='Escape'){e.preventDefault();if(!e.repeat&&ctrl.stopRoll)ctrl.stopRoll();return}
    if((k==='ArrowLeft'||k==='ArrowRight')&&ctrl.tempoStep&&!(tg&&tg.closest&&tg.closest('input,select'))){e.preventDefault();ctrl.tempoStep(k==='ArrowRight'?1:-1);return}
    if(ctrl.answer&&/^[yn]$/i.test(k)){e.preventDefault();ctrl.answer(k.toLowerCase()==='y');return}}
  if(anyDialog())return;
  const tg=e.target;if(tg&&(tg.tagName==='INPUT'||tg.tagName==='SELECT'||tg.tagName==='TEXTAREA'))return;
  if(e.key==='Escape'&&document.body.classList.contains('drawer')){closeDrawer();return}
  const m=tokenOf(e);if(!m)return;
  if(m.t==='esc'){if(e.repeat)return;if(ctrl&&ctrl.onEsc){e.preventDefault();ctrl.onEsc()}return}
  if(m.t==='ac'&&e.repeat)return;
  if(m.numOff&&!S.hints.numlock)showNumHint(m);
  const typing=ctrl&&ctrl.typing;
  // Enter on a real control (a header button, a link, Resume...) is that control's: let it act natively.
  if(m.t==='enter'&&tg&&tg.closest&&tg.closest('button,a[href],summary,[role=button]')&&!tg.closest('.key'))return;
  if(e.repeat){if(typing)e.preventDefault();return}
  if(m.main&&S.settings.padOnly&&typing){e.preventDefault();flashMsg('Number pad only is on: use the keys of the number pad.','err');return}
  if(typing||(ctrl&&ctrl.onKey))e.preventDefault();
  input(m.t,m);
});
function showNumHint(m){const h=$('#numHint');if(!h.hidden)return;$('span',h).textContent=m.top?'Typing on the top row? If your keyboard has a number pad, turn on Num Lock and practise there.':'Turn on Num Lock: your number pad is sending arrow keys, not digits.';h.hidden=false}
$('#numHintX').addEventListener('click',()=>{$('#numHint').hidden=true;S.hints.numlock=true;save()});
function input(t,meta){
  if(t==='numlock'){flashKey('numlock','down');return}
  if(keyEls[t])flashKey(t,'down',110);
  if(ctrl&&ctrl.onKey)ctrl.onKey(t,meta||{});
}

/* ================= stats panel ================= */
const LEVELS=[[0,'Learner'],[1500,'Quick hands'],[6000,'Calculator pro'],[15000,'Topper fingers']];
function levelOf(xp){let i=0;while(i<LEVELS.length-1&&xp>=LEVELS[i+1][0])i++;const cur=LEVELS[i],nx=LEVELS[i+1];return{i,name:cur[1],from:cur[0],to:nx?nx[0]:null,next:nx?nx[1]:null}}
/* the calculator side's goal panel: this lesson's target, the last pace here, lessons at target */
function calcGoal(){const n=view.name==='lesson'&&view.arg<=14?view.arg:0;const tgt=n?LESSONS[n-1].target:S.settings.cgoal;const v=n?Math.round((S.lessons.calc[n]||{}).k||0):Math.round(S.calc.best||0);const at=LESSONS.slice(0,14).filter(l=>((S.lessons.calc[l.n]||{}).s||0)>=2).length;
  return`<div class="goalrow"><span>${n?'This lesson’s target':'Your goal pace'}</span><b>${tgt} keys a minute</b></div><div class="goalrow"><span>${n?'Your best here':'Your best pace'}</span><b>${v?v+' keys a minute':'—'}</b></div>
  <div class="xpbar" role="progressbar" aria-label="Pace against the target" aria-valuemin="0" aria-valuemax="${tgt}" aria-valuenow="${Math.min(Math.round(v),tgt)}"><i style="width:${Math.min(100,Math.round(v/tgt*100))}%"></i></div><div class="small muted">Lessons at target: ${at} of 14</div>`}
function renderStats(){
  const L=levelOf(S.xp),pct=L.to?Math.round((S.xp-L.from)/(L.to-L.from)*100):100;
  const best=isCalc()?Math.round(S.calc.best||0):S.bestKpm||0,goal=S.settings.goal||150,gap=Math.max(0,goal-best);
  $('#stats').innerHTML=`
  <section class="card sc" aria-labelledby="hLive"><h2 id="hLive">This drill</h2><div class="live">${isCalc()?`
    <div class="wide"><b id="sTempo">–</b><span>keys a minute (your pace)</span></div><div><b id="sKeys">0</b><span>keys followed</span></div><div><b id="sTime">0:00</b><span>time</span></div>
    <div><b id="sAct">–</b><span>actual keys a minute</span></div><div><b>${Math.round(S.calc.min)}</b><span>minutes practised</span></div></div></section>`:`
    <div class="wide"><b id="sKpm">0</b><span>key presses per minute (KPM)</span></div>
    <div><b id="sAcc">100%</b><span>accuracy</span></div><div><b id="sErr">0</b><span>errors</span></div>
    <div><b id="sDpm">0</b><span>digits per minute</span></div><div><b id="sCpm">–</b><span>calculations per minute</span></div>
  </div></section>`}
  <section class="card sc" aria-labelledby="hLvl"><h2 id="hLvl">Level</h2><div class="lvl"><span>${esc(L.name)}</span><small>${S.xp.toLocaleString('en-IN')} XP</small></div>
    <div class="xpbar" role="progressbar" aria-label="Progress to the next level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <div class="small muted">${L.to?`${(L.to-S.xp).toLocaleString('en-IN')} XP to ${esc(L.next)}`:'Top level reached. Keep it sharp.'}</div></section>
  <section class="card sc" aria-labelledby="hStreak"><h2 id="hStreak">Streak and goal</h2><div class="streak"><span class="fl">${ICON.flame}</span><div><b>${S.streak.n} day${S.streak.n===1?'':'s'}</b><div class="small muted">Best ${S.streak.best} · practise daily to keep the flame</div></div></div>
    ${isCalc()?calcGoal():`<div class="goalrow"><span>Goal</span><b>${goal} KPM</b></div><div class="goalrow"><span>Your best</span><b>${best} KPM</b></div>
    <div class="xpbar" role="progressbar" aria-label="Best speed against your goal" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(best,goal)}"><i style="width:${Math.min(100,Math.round(best/goal*100))}%"></i></div>
    <div class="small muted">${gap?`${gap} KPM to go`:'Goal reached. Raise it in Settings.'}</div>`}</section>
  <section class="card sc" aria-labelledby="hCoach"><h2 id="hCoach">Coach</h2><div class="small" id="coachTip">${esc(S.lastTip||'Rest your right hand on 4 5 6, middle finger on the bump of 5. Every reach starts and ends there.')}</div></section>`;
  if(lastLive&&!isCalc())liveStats(lastLive);
  $('#streakChip').innerHTML=`${ICON.flame}<span>${S.streak.n}</span><span class="sr-only"> day streak</span>`;
  $('#lvlChip').textContent=`${L.name} · ${S.xp.toLocaleString('en-IN')} XP`;
}
let lastLive=null;
function liveFig(keys,dig,ms){if(keys<10||ms<3000)return{kpm:'—',dpm:'—'};const m=ms/60000;return{kpm:Math.round((keys-1)/m),dpm:Math.round((keys-1)/m*dig/keys)}}
function liveStats(d){let r=d.res?d.res():d;if(d.live&&!d.done)r=Object.assign({},r,d.live());lastLive=r;const el=$('#sKpm');if(!el)return;el.textContent=r.kpm;$('#sAcc').textContent=r.acc+'%';$('#sErr').textContent=r.errors;$('#sDpm').textContent=r.dpm;$('#sCpm').textContent=r.calcs?r.cpm:'–'}

/* ================= tape items ================= */
const OPS={pad:{'+':'+','-':'−','*':'*','/':'/'},calc:{'+':'+','-':'−','*':'×','/':'÷'}};
const P=(t,s,cap)=>({t,s:s==null?t:s,cap:!!cap});
function numParts(str,use00){const o=[];for(let i=0;i<str.length;i++){const c=str[i];if(c===','){o.push({t:null,s:','});continue}
  if(use00&&S.layout==='calc'&&c==='0'&&str[i+1]==='0'){o.push(P('00','00'));i++;continue}o.push(P(c))}return o}
function mk(parts,x){return Object.assign({parts,toks:parts.filter(p=>p.t).map(p=>p.t)},x||{})}
const numItem=(s,u)=>mk(numParts(s,u));
function sumItem(nums,ops,use00){const p=[];nums.forEach((n,i)=>{if(i){p.push({t:null,s:' '});p.push(P(ops[i-1],OPS[S.layout][ops[i-1]]));p.push({t:null,s:' '})}p.push(...numParts(String(n),use00))});p.push({t:null,s:' '});p.push(P('enter',S.layout==='calc'?'=':'Enter',true));return mk(p,{calc:true})}
function strFrom(chars,len){let s='',g=0;while(s.length<len&&g++<500){const c=pick(chars);if(s.length>=2&&s[s.length-1]===c&&s[s.length-2]===c)continue;s+=c}return s}
function must(chars,len,need,n){const a=[];for(let i=0;i<n;i++){let s,g=0;do{s=strFrom(chars,len)}while(need&&![...need].some(c=>s.includes(c))&&g++<60);a.push(numItem(s))}return a}
const dg=n=>{let s=String(ri(1,9));while(s.length<n)s+=ri(0,9);return s};
function reach(h,u,dn){const all='456';return[must(h+u,3,u,16),must(h+dn,3,dn,16),must(all+u+dn,4,u+dn,12)]}
function amount(lo,hi){const len=ri(lo,hi);const r=rnd();let s;if(r<.35)s=dg(Math.max(1,len-3))+'000';else if(r<.6)s=dg(Math.max(1,len-2))+'00';else s=dg(len);return s.slice(0,Math.max(len,s.length))}
function dec2(lo,hi){const ip=dg(ri(lo,hi));const f=pick(['00','50','25','75',String(ri(10,99)),'05','40']);return inGroup(ip)+'.'+f}
const LESSONS=[
 {n:1,name:'Home keys',what:'4 5 6 only, in short groups',target:60,gen:()=>[[numItem('456'),...must('456',3,'',15)],must('456',4,'',12),must('456',5,'',10)]},
 {n:2,name:'Index reach',what:'4 to 7 and 4 to 1',target:70,gen:()=>reach('4','7','1')},
 {n:3,name:'Middle reach',what:'5 to 8 and 5 to 2',target:70,gen:()=>reach('5','8','2')},
 {n:4,name:'Ring reach',what:'6 to 9 and 6 to 3',target:70,gen:()=>reach('6','9','3')},
 {n:5,name:'Top row',what:'7 8 9 with the home keys',target:80,gen:()=>[must('789',3,'',16),must('789456',4,'789',12),must('789456',5,'789',10)]},
 {n:6,name:'Bottom row',what:'1 2 3 with the home keys',target:80,gen:()=>[must('123',3,'',16),must('123456',4,'123',12),must('123456',5,'123',10)]},
 {n:7,name:'Thumb',what:'0, and 00 on the calculator',target:80,gen:()=>{const a=[],b=[],c=[];for(let i=0;i<14;i++)a.push(numItem(ri(1,9)+pick(['0','00','0','00','000']),true));for(let i=0;i<11;i++)b.push(numItem(ri(1,9)+pick(['0','00','0'])+ri(1,9)+pick(['','0','00']),true));for(let i=0;i<9;i++)c.push(numItem(dg(ri(1,2))+'0'.repeat(ri(2,4)),true));return[a,b,c]}},
 {n:8,name:'Decimal point',what:'ring finger on the point: 12.50',target:85,gen:()=>{const a=[],b=[],c=[];for(let i=0;i<12;i++)a.push(numItem(ri(1,9)+'.'+pick(['50','25','75','05','10'])));for(let i=0;i<10;i++)b.push(numItem(dg(2)+'.'+ri(10,99)));for(let i=0;i<9;i++)c.push(numItem(rnd()<.3?'0.'+ri(10,99):dg(3)+'.'+pick(['50','25',String(ri(10,99))])));return[a,b,c]}},
 {n:9,name:'All digits',what:'random 3 to 6 digit numbers',target:100,gen:()=>{const a=[],b=[],c=[];for(let i=0;i<13;i++)a.push(numItem(dg(3)));for(let i=0;i<10;i++)b.push(numItem(dg(ri(4,5))));for(let i=0;i<8;i++)c.push(numItem(dg(ri(5,6))));return[a,b,c]}},
 {n:10,name:'Plus and Enter',what:'little finger: 125 + 340 + … then Enter',target:100,gen:()=>{const d=(k,lo,hi)=>{const a=[];for(let i=0;i<k;i++){const m=ri(lo,hi),ns=[];for(let j=0;j<m;j++)ns.push(dg(ri(2,3)));a.push(sumItem(ns,ns.slice(1).map(()=>'+')))}return a};return[d(5,2,3),d(4,3,4),d(4,3,4)]}},
 {n:11,name:'Minus, times, divide',what:'every operator',target:110,gen:()=>{const one=()=>{const o=pick(['-','*','/','-','*']);if(o==='-'){const a=ri(200,999),b=ri(10,a-1);return sumItem([a,b],['-'])}if(o==='*')return sumItem([ri(12,99),ri(2,19)],['*']);const b=ri(2,12);return sumItem([b*ri(11,99),b],['/'])};const chain=()=>{const a=ri(100,900);return sumItem([a,ri(10,99),ri(2,9)],[pick(['+','-']),pick(['*','/'])])};const arr=(k,f)=>Array.from({length:k},f);return[arr(6,one),arr(6,one),arr(5,chain)]}},
 {n:12,name:'Amounts',what:'1,25,000 is typed as 125000',target:120,gen:()=>{const f=(k,lo,hi)=>Array.from({length:k},()=>numItem(inGroup(amount(lo,hi)),true));return[f(12,4,5),f(10,6,6),f(8,6,8)]}},
 {n:13,name:'Decimals',what:'two-decimal ledger figures',target:120,gen:()=>{const f=(k,lo,hi)=>Array.from({length:k},()=>numItem(dec2(lo,hi)));return[f(11,3,3),f(9,4,4),f(8,5,6)]}},
 {n:14,name:'Mixed speed test',what:'everything, for a result card',target:140,timedTest:true,gen:()=>{const a=[];for(let i=0;i<30;i++){const r=i%6;if(r===0)a.push(numItem(dg(ri(3,5))));else if(r===1)a.push(numItem(inGroup(amount(5,7)),true));else if(r===2)a.push(numItem(dec2(2,4)));else if(r===3)a.push(sumItem([dg(3),dg(2),dg(3)],['+','+']));else if(r===4)a.push(numItem(dg(4)));else a.push(sumItem([ri(100,999),ri(10,99)],[pick(['-','*'])]))}return[a]}},
 {n:15,name:'Weak keys',what:'built from your slowest and most-missed keys',target:0,gen:()=>weakGen()}
];
function keyScores(layout){const k=S.keys[layout||S.layout]||{};const rows=[];for(const t of Object.keys(k)){const v=k[t];const avg=v.n?v.t/v.n:0,er=(v.c+v.e)?v.e/(v.c+v.e):0;rows.push({t,avg,er,n:v.n,c:v.c,e:v.e,score:avg+er*1200})}return rows}
function weakKeys(){return keyScores().filter(r=>r.n>=4&&/^\d$|^00$|^\.$/.test(r.t)).sort((a,b)=>b.score-a.score).slice(0,3).map(r=>r.t)}
function weakGen(){let w=weakKeys();const ops=keyScores().filter(r=>r.n>=4&&'+-*/'.includes(r.t)).sort((a,b)=>b.score-a.score);if(w.length<2)w=['7','9','0'];const chars=w.filter(x=>/^\d$/.test(x)).join('')||'79';const pool=chars+'456';const dot=w.includes('.'),dz=w.includes('00')&&S.layout==='calc';
  const one=len=>{let t,g=0;do{t=strFrom(pool,len)}while(![...chars].some(c=>t.includes(c))&&g++<40);if(dot&&rnd()<.6)t+='.'+strFrom(pool,2);if(dz&&rnd()<.6)t+='00';return numItem(t,dz)},many=(len,n)=>Array.from({length:n},()=>one(len));
  const third=ops.length&&ops[0].score>(keyScores().find(r=>r.t===w[0])||{score:0}).score*0.8?Array.from({length:4},()=>sumItem([strFrom(pool,3),strFrom(pool,3),strFrom(pool,2)],[ops[0].t,ops[0].t])):many(5,9);
  return[many(3,15),many(4,12),third]}

/* ================= the drill engine ================= */
let ctrl=null;
function clearCtrl(){if(ctrl&&ctrl.stop)ctrl.stop();ctrl=null;setTarget(null)}
function tapeHTML(opts){return`<div class="card tape-card" id="tapeCard" role="region" aria-label="Typing drill"><div class="tape-top"><span id="tapeCount"></span><span class="grow"></span><span class="combo" id="combo" aria-hidden="true"></span><span class="timer" id="timer"></span></div><div class="tape" id="tape" aria-hidden="true"><div class="track" id="track"></div></div><div class="tape-msg" id="tapeMsg" aria-hidden="true"></div>${opts&&opts.noBar?'':'<div class="bar"><i id="bar"></i></div>'}</div>`}
function itemHTML(it,i){let h=`<span class="it" data-i="${i}">`;let k=0;for(const p of it.parts){if(!p.t){h+=p.s===' '?'<span class="sp"></span>':`<span class="sep">${esc(p.s)}</span>`;continue}h+=`<span class="ch${p.cap?' cap':''}${p.t==='00'?' dz':''}" data-k="${k++}">${esc(p.s)}</span>`}return h+'</span>'}
let lastErrSay=0;
function flashMsg(m,cls){const e=$('#tapeMsg');if(!e)return toast(m);if(cls!=='err'||now()-lastErrSay>1500){if(cls==='err')lastErrSay=now();announce(m)}e.className='tape-msg '+(cls||'');e.textContent=m;clearTimeout(e._t);e._t=setTimeout(()=>{e.textContent='';e.className='tape-msg'},1800)}
/* o: {items, gen, timed (s), countdown, stop, onFinish, onItem, emu, label, endless, zeroErr} */
function makeDrill(o){
  const d={typing:true,items:o.items?o.items.slice():[],i:0,j:0,half:false,correct:0,errors:0,digits:0,calcs:0,t0:0,last:0,started:false,done:false,paused:false,pAt:0,pMs:0,combo:0,maxCombo:0,keyLoc:{},anyCalc:false,missItem:false,end:0};
  const stop=o.stop!==undefined?o.stop:S.settings.stop;
  arena.innerHTML=tapeHTML(o);
  const track=$('#track'),tape=$('#tape');let chs=[],itEls=[];
  function ensure(){if(o.gen)while(d.items.length-d.i<8)d.items.push(o.gen(d.items.length))}
  function build(){ensure();track.innerHTML=d.items.map(itemHTML).join('');itEls=$$('.it',track);chs=itEls.map(e=>$$('.ch',e))}
  function extend(){const from=itEls.length;ensure();if(d.items.length>from){track.insertAdjacentHTML('beforeend',d.items.slice(from).map((it,k)=>itemHTML(it,from+k)).join(''));const ne=$$('.it',track).slice(from);itEls.push(...ne);chs.push(...ne.map(e=>$$('.ch',e)))}}
  function pos(){const it=itEls[d.i];if(!it)return;const c=chs[d.i][d.j]||it;const x=c.offsetLeft+c.offsetWidth/2;track.style.transform=`translate3d(${Math.round(tape.clientWidth*0.38-x)}px,0,0)`}
  function mark(){const it=d.items[d.i];if(!it)return;itEls[d.i].classList.add('cur');chs[d.i].forEach((c,k)=>{c.classList.toggle('now',k===d.j)});const t=it.toks[d.j];setTarget(t);tape.dataset.next=t||'';
    const cnt=$('#tapeCount');if(cnt)cnt.textContent=o.endless?`${d.i} done`:`Item ${Math.min(d.i+1,d.items.length)} of ${d.items.length}`;pos()}
  d.cur=()=>{const it=d.items[d.i];return it?it.toks[d.j]:null};
  d.kms=tEnd=>d.fk?Math.max(1,tEnd-d.fk-(d.pMs-d.pMs0)):1;
  d.kpmAt=ms=>d.correct>1?Math.round((d.correct-1)/(ms/60000)):0;
  d.res=()=>{const el=d.kms(o.timed?(d.done?d.end:(d.paused?d.pAt:now())):(d.done?d.last:(d.paused?d.pAt:now())));const min=el/60000;const tot=d.correct+d.errors;const kpm=d.kpmAt(el);return{kpm,dpm:d.correct?Math.round(kpm*d.digits/d.correct):0,cpm:d.calcs?Math.round(d.calcs/min*10)/10:0,acc:tot?Math.round(d.correct/tot*1000)/10:100,ms:el,correct:d.correct,errors:d.errors,maxCombo:d.maxCombo,items:d.i,keyLoc:d.keyLoc,calcs:d.calcs,digits:d.digits}};
  d.live=()=>{if(!d.fk)return{kpm:'—',dpm:'—'};const ms=d.kms(d.paused?d.pAt:now());if(d.correct+d.errors<10||ms<3000)return{kpm:'—',dpm:'—'};const k=d.kpmAt(ms);return{kpm:k,dpm:d.correct?Math.round(k*d.digits/d.correct):0}};
  d.elapsed=()=>d.started?((d.done?d.end:(d.paused?d.pAt:now()))-d.t0-d.pMs):0;
  let iv=0;
  function tick(){liveStats(d);const tm=$('#timer');if(!tm)return;if(o.timed){const left=Math.max(0,o.timed*1000-d.elapsed());tm.textContent=d.started?(left/1000).toFixed(1)+' s':o.timed+' s';const bar=$('#bar');if(bar)bar.style.width=(d.started?Math.min(100,d.elapsed()/(o.timed*10)):0)+'%';if(d.started&&left<=0&&!d.done)finish()}else tm.textContent=d.started?fmtTime(d.elapsed()):''}
  function begin(){d.started=true;d.t0=now();d.last=d.t0;iv=setInterval(tick,100);const tm=$('#tapeMsg');if(tm&&!tm.classList.contains('err'))tm.textContent=''}
  function finish(){if(d.done)return;d.done=true;d.end=d.paused?d.pAt:now();d.typing=false;clearInterval(iv);tick();setTarget(null);const r=d.res();announce(`Done. ${r.kpm} key presses per minute, ${r.acc} percent accuracy.`);setTimeout(()=>o.onFinish&&o.onFinish(r,d),reduced()?0:260)}
  function kStat(t){return d.keyLoc[t]||(d.keyLoc[t]={n:0,t:0,c:0,e:0})}
  function feed(t){if(!o.emu)return;if(d.emuPending){d.emuPending=false;emuReset()}emuKey(t)}
  function advanceItem(){const it=d.items[d.i];const el=itEls[d.i];el.classList.remove('cur');el.classList.add('fin');if(d.missItem)el.classList.add('miss');if(!reduced()){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
    chs[d.i].forEach(c=>c.classList.remove('now'));if(it.calc){d.calcs++;d.anyCalc=true}
    const ok=!d.missItem;d.missItem=false;
    if(o.onItem)o.onItem(it,ok,d);
    d.i++;d.j=0;if(o.gen)extend();
    const bar=$('#bar');if(bar&&!o.endless&&!o.timed)bar.style.width=(d.i/d.items.length*100)+'%';
    if(d.i>=d.items.length||d.forceEnd){finish();return}
    if(o.emu)d.emuPending=true;
    mark();const nx=d.items[d.i];announce('Next: '+nx.toks.map(spoken).join(' '));
  }
  d.onKey=(t,meta)=>{
    if(d.done||d.paused||d.waiting)return;
    if((t==='ac'||t==='numlock')&&d.cur()!==t)return;
    if(!d.started){if(o.countdown)return;begin()}
    const it=d.items[d.i];if(!it)return;const exp=it.toks[d.j];const ts=now();if(!d.fk){d.fk=ts;d.pMs0=d.pMs}const gap=ts-d.last;d.last=ts;
    let ok=t===exp,halfStep=false;
    if(!ok&&exp==='00'&&t==='0'){ok=true;halfStep=!d.half}
    if(ok){
      sClick();const ks=kStat(exp);ks.c++;if(gap<2500&&(d.correct>0||d.j>0)){ks.n++;ks.t+=gap}
      d.correct++;if(/^\d$/.test(t))d.digits++;else if(t==='00')d.digits+=halfStep?1:(d.half?1:2);
      d.combo++;if(d.combo>d.maxCombo)d.maxCombo=d.combo;comboShow(d.combo);
      feed(t);
      const c=chs[d.i][d.j];
      if(halfStep){d.half=true;c.classList.add('half');return}
      d.half=false;c.classList.remove('half');c.classList.add('ok');c.classList.remove('now');d.j++;
      if(o.onKeyOk)o.onKeyOk(t,d);
      if(d.j>=it.toks.length)advanceItem();else mark();
    }else{
      sBuzz();d.errors++;kStat(exp).e++;d.combo=0;comboShow(0);d.missItem=true;
      flashKey(t,'bad',260);const c=chs[d.i][d.j];if(c){c.classList.remove('err-shake');void c.offsetWidth;c.classList.add('err-shake')}
      flashMsg(`✕ Wrong key: you pressed ${lbl(t)}, the target is ${lbl(exp)}`,'err');
      if(o.zeroErr){d.forceEnd=true;finish();return}
      if(!stop){if(c){c.classList.add('bad');c.classList.remove('now')}d.half=false;d.j++;if(d.j>=it.toks.length)advanceItem();else mark()}
    }
    if(!o.timed&&!o.endless){const bar=$('#bar');if(bar){const tot=d.items.reduce((a,x)=>a+x.toks.length,0),dn=d.items.slice(0,d.i).reduce((a,x)=>a+x.toks.length,0)+d.j;bar.style.width=(dn/tot*100)+'%'}}
    liveStats(d);
  };
  d.onEsc=()=>{if(d.done)return;if(d.waiting){pauseCountdown();return}if(d.paused)resume();else pause()};
  function pause(){if(!d.started||d.done)return;d.paused=true;d.pAt=now();showOvl('Paused','Press Escape or Resume to carry on.',true,resume);announce('Paused')}
  function resume(){if(!d.paused)return;d.pMs+=now()-d.pAt;d.paused=false;hideOvl();announce('Resumed')}
  d.pause=pause;d.repos=pos;
  d.stop=()=>{clearInterval(iv);d.done=true;hideOvl()};
  d.forceFinish=finish;
  if(o.emu)emuReset();
  build();requestAnimationFrame(()=>{mark();tick()});
  const nx=d.items[0];if(nx)announce((o.label?o.label+'. ':'')+'Type: '+nx.toks.map(spoken).join(' '));
  if(o.countdown){d.waiting=true;countdown(()=>{d.waiting=false;begin();tick()})}
  else{const tm=$('#tapeMsg');if(tm){tm.textContent='Start typing: the clock starts on your first key.';tm.className='tape-msg'}}
  comboShow(0);liveStats(d);focusArena();
  return d;
}
function focusArena(){if(document.querySelector('dialog[open]'))return;try{arena.focus({preventScroll:true})}catch(e){arena.focus()}}
function fmtTime(ms){const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let lastCombo=0;
function comboShow(n){const c=$('#combo');if(!c)return;if(n<5){c.textContent='';lastCombo=n;return}c.textContent='×'+n+' combo';if(n%10===0&&n!==lastCombo){c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');if(n%25===0)sChime()}lastCombo=n;if(n>(S.bestCombo||0))S.bestCombo=n}

/* ================= overlay / countdown ================= */
function showOvl(big,text,btn,fn){const o=$('#ovl');$('#ovlBig').textContent=big;$('#ovlBig').classList.remove('go');$('#ovlText').textContent=text;const b=$('#ovlBtn');b.hidden=!btn;b.onclick=fn||null;o.hidden=false;if(btn)b.focus()}
function hideOvl(){const o=$('#ovl');if(o.hidden)return;const had=o.contains(document.activeElement);o.hidden=true;if(had)focusArena()}
$('#ovl').addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();const b=$('#ovlBtn');if(!b.hidden)b.focus()}});
let cdT=0;
let cdDone=null,cdTxt='';function pauseCountdown(){clearTimeout(cdT);showOvl('Paused','Press Resume to start the countdown again.',true,()=>countdown(cdDone,cdTxt,cdHold));announce('Paused')}
let cdHold=null;function countdown(done,txt,hold){cdDone=done;cdTxt=txt||'';cdHold=hold||null;const seq=['3','2','1','Go'];let i=0;const step=()=>{if(document.hidden||(cdHold&&cdHold())){cdT=setTimeout(step,250);return}if(i>=seq.length){hideOvl();done();return}showOvl(seq[i],txt||'Get ready: right hand on 4 5 6',false);const b=$('#ovlBig');if(!reduced()){void b.offsetWidth;b.classList.add('go')}if(i<3)sPop();else sChime(true);announce(seq[i]);i++;cdT=setTimeout(step,i===4?350:650)};step()}

/* ================= recording progress ================= */
function bumpStreak(){const t=today();if(S.streak.last===t)return;const y=new Date();y.setDate(y.getDate()-1);const ys=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');S.streak.n=S.streak.last===ys?S.streak.n+1:1;S.streak.last=t;S.streak.best=Math.max(S.streak.best,S.streak.n)}
function record(r,label,opts){
  opts=opts||{};lastLive=r;const lay=S.layout,K=S.keys[lay]||(S.keys[lay]={});
  for(const t of Object.keys(r.keyLoc)){const a=r.keyLoc[t],b=K[t]||(K[t]={n:0,t:0,c:0,e:0});b.n+=a.n;b.t+=a.t;b.c+=a.c;b.e+=a.e}
  S.xp+=r.correct+(opts.bonus||0);
  if(r.correct>=20&&!opts.noBest)S.bestKpm=Math.max(S.bestKpm||0,r.kpm);
  if(r.correct>=10){S.hist.push({d:Date.now(),k:r.kpm,a:r.acc,l:lay,w:label});if(S.hist.length>120)S.hist=S.hist.slice(-120)}
  bumpStreak();
  const tip=coachTip(r);if(tip)S.lastTip=tip;
  save();renderStats();
  if(typeof checkBadges==='function')checkBadges(r,opts);
  return tip;
}
const TIPS={'1':'reach down with the index finger from 4, and keep the wrist still','2':'reach down with the middle finger from 5, then come straight back to the bump','3':'reach down with the ring finger from 6, and do not move the hand','4':'rest the index finger on 4 between numbers: it is a home key','5':'keep the middle finger on the bump of 5 and return to it after every reach','6':'leave the ring finger resting on 6; lift only the finger, not the hand','7':'reach up with the index finger from 4, and do not move the hand','8':'reach up with the middle finger from 5, and do not move the hand','9':'reach with the ring finger from 6, and do not move the hand','0':'drop the thumb onto 0 while the fingers stay on 4 5 6','00':'use the thumb for 00 as well: one press is faster than two zeros','.':'press the point with the ring finger, straight down from 3','+':'stretch the little finger to the right from 6; the other fingers stay home','-':'reach up with the little finger, keeping the middle finger on 5','*':'reach up with the ring finger past 9 and come straight back','/':'reach up with the middle finger past 8 and come straight back','enter':'press it with the little finger without looking down'};
function tipFor(t){return TIPS[t]||'reach it with the finger whose column it sits above, then return to 4 5 6'}
function coachTip(r){const rows=Object.entries(r.keyLoc).map(([t,v])=>({t,avg:v.n?v.t/v.n:0,n:v.n,e:v.e}));if(!rows.length)return'';
  const miss=rows.filter(x=>x.e>=2).sort((a,b)=>b.e-a.e)[0];const f=t=>fword(fingerOf(t));
  if(miss&&r.acc<97){let s=`You missed ${lbl(miss.t)} ${miss.e} times. Use the ${f(miss.t)}: ${tipFor(miss.t)}. Slow down a touch; accuracy first, speed follows.`;if(S.layout==='calc'&&miss.t==='enter')s=s.replace('Enter','=');return s}
  const slow=rows.filter(x=>x.n>=2).sort((a,b)=>b.avg-a.avg)[0];if(!slow)return'Good start. Keep your eyes on the tape, not the keys.';
  const t=slow.t;let s=`Your ${lbl(t)} is slow (${Math.round(slow.avg)} ms): ${tipFor(t)}.`;s=s.charAt(0).toUpperCase()+s.slice(1);return s}
function starsFor(r,target){if(r.acc<90)return 0;if(!target){return r.acc>=100?3:r.acc>=96?2:1}if(r.acc>=100&&r.kpm>=target*1.25)return 3;if(r.acc>=96&&r.kpm>=target)return 2;return 1}
function agg(rs){const c=rs.reduce((a,r)=>a+r.correct,0),c1=rs.reduce((a,r)=>a+Math.max(0,r.correct-1),0),e=rs.reduce((a,r)=>a+r.errors,0),ms=rs.reduce((a,r)=>a+r.ms,0),dgt=rs.reduce((a,r)=>a+r.digits,0),cl=rs.reduce((a,r)=>a+r.calcs,0);const min=Math.max(ms,1)/60000;const kl={};rs.forEach(r=>{for(const t in r.keyLoc){const a=r.keyLoc[t],b=kl[t]||(kl[t]={n:0,t:0,c:0,e:0});b.n+=a.n;b.t+=a.t;b.c+=a.c;b.e+=a.e}});return{correct:c,errors:e,ms,kpm:Math.round(c1/min),dpm:c?Math.round(c1/min*dgt/c):0,cpm:cl?Math.round(cl/min*10)/10:0,acc:c+e?Math.round(c/(c+e)*1000)/10:100,maxCombo:Math.max(...rs.map(r=>r.maxCombo)),keyLoc:kl,digits:dgt,calcs:cl}}

/* ================= views ================= */
let view={name:'',arg:null};
function setStage(eyebrow,title,sub,actions){$('#stEyebrow').textContent=eyebrow||'';$('#stTitle').textContent=title;$('#stSub').textContent=sub||'';$('#stActions').innerHTML=actions||''}
function stageBtns(np){return`<button class="btn" id="aRestart">${ICON.redo}<span>Restart</span></button>`+(np?'':` <button class="btn" id="aPause">${ICON.pause}<span>Pause</span></button>`)}
function wireStageBtns(restart){const r=$('#aRestart');if(r)r.onclick=restart;const p=$('#aPause');if(p)p.onclick=()=>{if(ctrl&&ctrl.pause)ctrl.pause()}}
function showPad(on){$('#padZone').hidden=!on}
const lessonStars=n=>((S.lessons[S.layout]||{})[n]||{}).s||0;
function unlocked(n){if(n>14&&isCalc())return false;if(S.settings.unlockAll||n<=S.start[S.layout])return true;if(n===15)return lessonStars(6)>0||S.start[S.layout]>6;return lessonStars(n-1)>0}
function starTxt(s){return'<span aria-hidden="true">'+'★'.repeat(s)+`<span class="off">${'☆'.repeat(3-s)}</span></span>`}

function renderSide(){
  const calc=S.layout==='calc';
  let h=`<div class="side-h" id="hLayout">I practise on</div><div class="seg" role="group" aria-labelledby="hLayout"><button type="button" data-layout="pad" aria-pressed="${!calc}">${ICON.pad}<span>Computer number pad<small>keyboard number pad</small></span></button><button type="button" data-layout="calc" aria-pressed="${calc}">${ICON.calc}<span>Simple calculator<small>12-digit simple calculator, as allowed in the exam</small></span></button></div>`;
  h+='<div class="side-h" id="hLessons">Lessons</div><ul class="nav" aria-labelledby="hLessons">';
  for(const L of LESSONS){if(calc&&L.n>14)continue;const s=lessonStars(L.n),u=unlocked(L.n),cur=view.name==='lesson'&&view.arg===L.n;
    h+=`<li><button type="button" class="li${u?'':' locked'}" data-go="lesson" data-arg="${L.n}"${cur?' aria-current="true"':''}>
<span class="n">${L.n}</span><span class="t">${esc(L.name)}<small>${esc(L.what)}</small></span><span class="sr-only">${u?`, ${s} of 3 stars`:', locked'}</span>${u?`<span class="st">${starTxt(s)}</span>`:`<span class="lock" aria-hidden="true">${ICON.lock}</span>`}</button></li>`}
  h+='</ul>';
  h+=SIDE.map(f=>f()).join('');
  if(!calc)h+=`<div class="side-h" id="hMore">More</div><ul class="nav" aria-labelledby="hMore"><li><button type="button" class="li" data-go="placement"${view.name==='placement'?' aria-current="true"':''}><span class="n">⏱</span><span class="t">Placement test<small>30 seconds, sets your start lesson</small></span></button></li></ul>`;
  $('#side').innerHTML=h;
}
$('#side').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.layout){setLayout(b.dataset.layout);return}
  const g=b.dataset.go;if(!g)return;const arg=b.dataset.arg?(isNaN(b.dataset.arg)?b.dataset.arg:+b.dataset.arg):null;
  if(g==='lesson'&&!unlocked(arg)){toast(`Earn at least one star on Lesson ${arg===15?6:arg-1} to unlock this lesson.`);return}
  closeDrawer(true);go(g,arg)});
function setLayout(l){if(S.layout===l)return;S.layout=l;save();if(l==='calc'&&view.name==='lesson'&&view.arg>14)view.arg=1;if(l==='pad'&&view.name==='ladder')view={name:'lesson',arg:firstOpen()};renderPad();renderSide();renderHelp();announce(l==='calc'?'Simple calculator layout':'Computer number pad layout');const v=view;if(v.name==='tech'||v.name==='calcfree'){if(l!=='calc'){go('lesson',firstOpen());return}}go(v.name||'lesson',v.arg)}
function firstOpen(){for(const L of LESSONS){if(isCalc()&&L.n>14)break;if(unlocked(L.n)&&lessonStars(L.n)===0)return L.n}return 1}
const VIEWS={},SIDE=[];
function go(name,arg){SESS=null;clearTimeout(demoT);clearCtrl();hideOvl();clearTimeout(cdT);if(S.layout==='calc')emuReset();view={name,arg};renderSide();$('#numHint').hidden=true;showPad(true);(VIEWS[name]||VIEWS.lesson)(arg);renderStats();if(ctrl&&ctrl.typing)focusArena();window.scrollTo&&window.scrollTo(0,0)}

/* ---------- lesson flow ---------- */
VIEWS.lesson=n=>{n=n||firstOpen();if(!unlocked(n))n=firstOpen();view.arg=n;renderSide();if(isCalc()){rollLessonIntro(n);return}const L=LESSONS[n-1];rnd=Math.random;
  const run={L,drills:L.gen(),k:0,results:[]};
  if(n===15&&weakKeys().length<2)toast('Not enough key timings yet: this drill uses 7, 9 and 0 until you practise more.');
  playDrill(run)};
function lessonSub(run){const L=run.L;const t=L.target?`Target ${L.target} KPM`:'Accuracy based';return L.timedTest?`${L.what} · ${t}`:`Drill ${run.k+1} of ${run.drills.length} · ${L.what} · ${t}`}
function playDrill(run){const L=run.L;
  setStage(`Lesson ${L.n} of 15`,L.name,lessonSub(run),stageBtns());wireStageBtns(()=>go('lesson',L.n));
  ctrl=makeDrill({items:run.drills[run.k],countdown:!!L.timedTest,emu:true,label:`Lesson ${L.n}, drill ${run.k+1}`,
    onFinish:r=>{run.results.push(r);const tip=coachTip(r);if(run.k<run.drills.length-1)interstitial(run,r,tip);else lessonResult(run)}})}
function interstitial(run,r,tip){clearCtrl();
  arena.innerHTML=`<div class="card panel" id="resCard"><div class="eyebrow">Drill ${run.k+1} of ${run.drills.length} done</div><h2 tabindex="-1" id="resH">${r.acc>=96?'Clean work':r.acc>=90?'Nice, keep going':'Steady: aim for accuracy'}</h2>
  <div class="kpis">${kpis(r,run.L.target)}</div>${tip?`<div class="tip">${ICON.bulb}<span>${esc(tip)}</span></div>`:''}
  <div class="actions"><button class="btn primary" id="bNext">Next drill</button><button class="btn" id="bRetry">${ICON.redo}Redo this drill</button></div><div class="keys-hint">Enter: next drill · 0: redo</div></div>`;
  record(r,`Lesson ${run.L.n}`,{noBest:false});
  const next=()=>{run.k++;playDrill(run)},retry=()=>{run.results.pop();playDrill(run)};
  $('#bNext').onclick=next;$('#bRetry').onclick=retry;$('#bNext').focus();
  ctrl={typing:false,at:now(),onKey:t=>{if(now()-ctrl.at<600)return;if(t==='enter')next();else if(t==='0')retry()}}}
const few=r=>(r.correct+r.errors)<10;
function kpis(r,target){return`<div class="kpi"><b>${few(r)?'—':r.kpm}</b><span>KPM${target?` (target ${target})`:''}</span></div><div class="kpi"><b>${r.acc}%</b><span>accuracy</span></div><div class="kpi"><b>${few(r)?'—':r.dpm}</b><span>digits per minute</span></div>${r.calcs?`<div class="kpi"><b>${r.cpm}</b><span>calculations per minute</span></div>`:''}<div class="kpi"><b>${r.errors}</b><span>errors</span></div><div class="kpi"><b>${r.maxCombo}</b><span>best combo</span></div>`}
function starRow(s){return`<div class="stars" role="img" aria-label="${s} of 3 stars">${[1,2,3].map(i=>`<span class="star${i<=s?' on':''}">${ICON.star}</span>`).join('')}</div>`}
function lessonResult(run){clearCtrl();const L=run.L;const last=run.results[run.results.length-1];const a=agg(run.results);const s=starsFor(a,L.target);
  const LS=S.lessons[S.layout]||(S.lessons[S.layout]={});const prev=LS[L.n]||{s:0,k:0,a:0};const newStars=Math.max(0,s-prev.s);
  LS[L.n]={s:Math.max(prev.s,s),k:Math.max(prev.k,a.kpm),a:Math.max(prev.a,a.acc),at:Date.now()};
  if(s===3&&S.settings.blind)S.blind3=true;
  const tip=record(last,`Lesson ${L.n}`,{bonus:newStars*20,lesson:L.n,stars:s,agg:a});
  const nextN=L.n<15?L.n+1:null,canNext=nextN&&unlocked(nextN);
  const need=L.target?(s<2?`★★ needs 96% accuracy and ${L.target} KPM.`:s<3?`★★★ needs 100% accuracy and ${Math.ceil(L.target*1.25)} KPM.`:'Full marks.'):(s<3?'★★★ needs 100% accuracy.':'Full marks.');
  const head=s===3?'Perfect lesson':s===2?'Lesson passed with style':s===1?'Lesson passed':'Not passed yet';
  const body=L.timedTest?certHTML(a,s):`<div class="eyebrow">Lesson ${L.n} · ${esc(L.name)}</div><h2 tabindex="-1" id="resH">${head}</h2>${starRow(s)}<p>${s?need:'You need at least 90% accuracy for a star. '+need}${newStars?` · +${newStars*20} XP for new stars`:''}</p>`;
  arena.innerHTML=`<div class="card panel" id="resCard">${body}<div class="kpis">${kpis(a,L.target)}</div>${tip?`<div class="tip">${ICON.bulb}<span>${esc(tip)}</span></div>`:''}
   <div class="actions">${canNext?`<button class="btn primary" id="bNext">Next: Lesson ${nextN}</button>`:''}<button class="btn${canNext?'':' primary'}" id="bRetry">${ICON.redo}Try the lesson again</button></div><div class="keys-hint">${canNext?'Enter: next lesson · ':''}0: try again</div></div>`;
  renderSide();
  const next=()=>go('lesson',nextN),retry=()=>go('lesson',L.n);
  if(canNext)$('#bNext').onclick=next;$('#bRetry').onclick=retry;($('#bNext')||$('#bRetry')).focus();
  ctrl={typing:false,at:now(),onKey:t=>{if(now()-ctrl.at<600)return;if(t==='enter'&&canNext)next();else if(t==='0'||(t==='enter'&&!canNext))retry()}};
  announce(`${head}. ${s} of 3 stars. ${a.kpm} key presses per minute, ${a.acc} percent accuracy.`);
  if(s===3)confetti();else if(s)sChime(true);
  if(newStars&&nextN&&unlocked(nextN)&&prev.s===0)toast(`Lesson ${nextN} unlocked`);
}
function certHTML(a,s){const d=new Date();const grade=a.kpm>=175&&a.acc>=99?'Distinction':a.kpm>=140&&a.acc>=96?'First class':a.kpm>=100&&a.acc>=92?'Pass with credit':'Keep practising';
  return`<div class="cert"><div class="seal" aria-hidden="true">${s}★</div><div class="eyebrow">Keypad Coach · speed test result</div><h2 tabindex="-1" id="resH">Mixed speed test</h2><div class="big">${a.kpm} KPM</div><p>at ${a.acc}% accuracy on the ${S.layout==='calc'?'Simple calculator':'Computer number pad'}</p><p><b style="color:var(--fg)">${grade}</b> · ${d.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</p>${starRow(s)}</div>`}

/* ---------- placement test ---------- */
VIEWS.placement=()=>{if(isCalc()){view={name:'lesson',arg:1};VIEWS.lesson(1);return}rnd=Math.random;setStage('Placement','Placement test','30 seconds of mixed numbers. Type as fast as you can without errors: it sets your starting lesson.',stageBtns());wireStageBtns(()=>go('placement'));
  ctrl=makeDrill({gen:()=>numItem(dg(ri(3,5))),endless:true,timed:30,countdown:true,label:'Placement test',onFinish:r=>placementResult(r)})};
function placementResult(r){clearCtrl();let n=1;if(r.acc>=90){if(r.kpm>=140)n=12;else if(r.kpm>=115)n=10;else if(r.kpm>=95)n=9;else if(r.kpm>=75)n=7;else if(r.kpm>=55)n=5;else if(r.kpm>=40)n=2}
  S.start[S.layout]=Math.max(n,1);const tip=record(r,'Placement test',{});
  arena.innerHTML=`<div class="card panel"><div class="eyebrow">Placement result</div><h2 tabindex="-1" id="resH">Start at Lesson ${n}: ${esc(LESSONS[n-1].name)}</h2><p>${n>1?`Lessons 1 to ${n} are open. You can still go back to the home keys at any time.`:'Begin with the home keys: it pays off quickly.'}</p><div class="kpis">${kpis(r,0)}</div>${tip?`<div class="tip">${ICON.bulb}<span>${esc(tip)}</span></div>`:''}<div class="actions"><button class="btn primary" id="bNext">Start Lesson ${n}</button></div></div>`;
  renderSide();$('#bNext').onclick=()=>go('lesson',n);$('#bNext').focus();ctrl={typing:false,at:now(),onKey:t=>{if(now()-ctrl.at<600)return;if(t==='enter')go('lesson',n)}}}

/* ================= dialogs ================= */
function openDlg(id){const d=$(id);if(!d.open)d.showModal()}
$$('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()})});
const rollHold=()=>{if(ctrl&&ctrl.roll&&!ctrl.ladder&&ctrl.pause&&!ctrl.paused&&!ctrl.done)ctrl.pause()};
$('#helpBtn').onclick=()=>{rollHold();renderHelp();openDlg('#dHelp')};
$('#setBtn').onclick=()=>{rollHold();renderSettings();openDlg('#dSet')};
function renderHelp(){
  const calc=S.layout==='calc';
  $('#helpBody').innerHTML=`
  <h3>Finger chart</h3><p>Rest the right hand on <b>4 5 6</b>: index on 4, middle on 5 (feel the small bump), ring on 6. Every reach starts and ends there. Each key on screen carries a coloured letter for its finger: T thumb, I index, M middle, R ring, L little.</p>
  <table><thead><tr><th scope="col">Finger</th><th scope="col">Computer number pad</th><th scope="col">Simple calculator</th></tr></thead><tbody>
  <tr><td>Thumb (T)</td><td>0</td><td>0 and 00</td></tr><tr><td>Index (I)</td><td>1 4 7, Num Lock</td><td>1 4 7, → and M+ above them</td></tr><tr><td>Middle (M)</td><td>2 5 8 and /</td><td>2 5 8, % and M− above them</td></tr><tr><td>Ring (R)</td><td>3 6 9, the point and *</td><td>3 6 9, the point, √ and MRC above them</td></tr><tr><td>Little (L)</td><td>+ − and Enter</td><td>+ − × ÷ = and GT, and the right-hand column (AC, C/CE, +/−)</td></tr></tbody></table>
  <p>On the simple calculator, the keys above the digits are reached by the finger whose column they sit above.</p>
  <h3>How to sit</h3><ul><li>Sit straight, forearm level with the desk, wrist relaxed and not resting on the edge.</li><li>Keep the calculator or keyboard in line with your right shoulder, a little tilted towards you.</li><li>Look at the figures, not at the keys. Blind mode (Settings) hides the key highlights to train this.</li><li>Accuracy first. Speed comes from not having to correct.</li></ul>
  <h3>Simple calculator: follow along</h3><p>Your own calculator cannot talk to this page, so nothing waits for a key press. After one Start, each key lights on the on-screen calculator with its finger, and the drill keeps rolling at your pace. A short "Get ready" comes before each new number, and after = the screen says what your display should read.</p>
  <ul><li><b>Where to put it:</b> flat on the desk just below the screen, in line with your right shoulder, so you glance at the screen and never at your hand.</li><li><b>Pace:</b> choose 30 to 200 keys a minute. Auto speed-up adds about 5% each drill up to the lesson's target.</li><li><b>Keys, if a keyboard is near:</b> <kbd>Space</kbd> pauses, <kbd>←</kbd> <kbd>→</kbd> slow down or speed up, <kbd>Esc</kbd> stops, <kbd>Y</kbd> or <kbd>N</kbd> answers "Did your display match?" (it skips itself after 5 seconds).</li><li><b>Read aloud</b> calls out each figure ("one lakh twenty-five thousand") or each key. <b>Hands-free session</b> chains lessons for 5, 10 or 15 minutes.</li><li><b>Stars:</b> finishing at the target pace earns ★★; ★★★ also needs every display to match.</li></ul>
  <h3>Num Lock</h3><p>On a computer number pad the digits only work when Num Lock is on (its light is lit). If the keys move the cursor instead, press Num Lock once. Keypad Coach reads the number pad keys either way, and shows a reminder if it notices Num Lock is off. Laptops without a number pad can use the top-row digits, unless "Number pad only" is on.</p>
  <h3>Simple calculator keys on a keyboard</h3><table><thead><tr><th scope="col">Calculator key</th><th scope="col">Keyboard</th></tr></thead><tbody>
  <tr><td>0–9, the point</td><td>Number pad or top-row digits, <kbd>.</kbd></td></tr><tr><td>00</td><td><kbd>Q</kbd> (or tap it on screen)</td></tr><tr><td>=</td><td><kbd>Enter</kbd> or number pad Enter, or <kbd>=</kbd></td></tr><tr><td>× ÷ + −</td><td><kbd>*</kbd> <kbd>/</kbd> <kbd>+</kbd> <kbd>-</kbd></td></tr><tr><td>%</td><td><kbd>%</kbd></td></tr><tr><td>→ (backspace)</td><td><kbd>Backspace</kbd></td></tr><tr><td>C</td><td><kbd>Esc</kbd> in the free calculator</td></tr><tr><td>AC</td><td><kbd>Shift</kbd> + <kbd>Esc</kbd></td></tr><tr><td>M+ · M− · MRC · GT</td><td><kbd>P</kbd> · <kbd>M</kbd> · <kbd>R</kbd> · <kbd>G</kbd></td></tr><tr><td>√ · +/−</td><td><kbd>S</kbd> · <kbd>N</kbd></td></tr></tbody></table>
  <p>Hover over the on-screen calculator to see these on the keys. During drills and games, <kbd>Esc</kbd> pauses instead of clearing.</p>
  <h3>How stars work</h3><ul><li>★ accuracy of at least 90%, at any speed.</li><li>★★ at least 96% accuracy and the lesson's target speed.</li><li>★★★ 100% accuracy and 1.25 times the target speed.</li></ul><p>Speed is in key presses per minute (KPM): every correct key press counts, operators and Enter included. One star opens the next lesson. Weak keys has no target speed, so its stars come from accuracy alone.</p>
  <h3>Drills and keys</h3><ul><li>A wrong key flashes red, counts an error and does not move on (Settings can switch to "Carry on").</li><li>On the simple calculator a target shown as <b>00</b> takes the 00 key; two presses of 0 also work.</li><li>After a drill: <kbd>Enter</kbd> goes on, <kbd>0</kbd> tries again. <kbd>Esc</kbd> pauses a running drill.</li></ul>
  <h3>Which calculator can I take?</h3><p>ICAI allows a simple battery-operated calculator: not scientific or programmable, with at most 6 functions, 12 digits and 2 memories. Check the instructions on your admit card.</p><p>Practise on the same kind of simple calculator you will take to the exam (for example the Citizen or Casio 12-digit models). The on-screen calculator here is a generic one with the keys such models share.</p>
  <h3>Calculator models differ</h3><p>The simple calculator here follows a common 12-digit model: operations run left to right, = repeats the last operation (for × the first number is kept as the constant), × % and + % work out a percentage and add-on, GT adds up every = result, and AC clears everything except memory. Models differ, especially on % and on the ÷ = reciprocal trick, and on which number = keeps as the constant: try it on your own calculator.</p>`;
}
function renderSettings(){const st=S.settings;
  const sw=(id,label,sub,on)=>`<div class="field"><label for="${id}">${label}${sub?`<small>${sub}</small>`:''}</label><input type="checkbox" role="switch" class="sw" id="${id}"${on?' checked':''}></div>`;
  $('#setBody').innerHTML=`
  ${sw('stPad','Number pad only','Top-row digits do not count, for honest practice.',st.padOnly)}
  ${sw('stBlind','Blind mode','Hide the next-key highlight. Type by feel.',st.blind)}
  <div class="field"><span class="lbl" id="lErr">On a wrong key<small>Stop and wait for the right key, or mark it and move on.</small></span><div class="radios" role="radiogroup" aria-labelledby="lErr"><label><input type="radio" name="stErr" value="stop"${st.stop?' checked':''}>Stop on error</label><label><input type="radio" name="stErr" value="carry"${st.stop?'':' checked'}>Carry on</label></div></div>
  ${sw('stSound','Sound','Soft key clicks and an error buzz.',st.sound)}
  ${sw('stMotion','Reduce motion','No confetti, shakes or sliding.',st.motion)}
  <div class="field"><label for="stTheme">Theme<small>"Same as the app" follows the main app's choice.</small></label><select id="stTheme"><option value="app"${st.theme==='app'?' selected':''}>Same as the app</option><option value="light"${st.theme==='light'?' selected':''}>Light</option><option value="dark"${st.theme==='dark'?' selected':''}>Dark</option></select></div>
  <div class="field"><label for="stGoal">Goal speed (number pad)<small>Key presses per minute you are aiming for.</small></label><input type="number" id="stGoal" min="40" max="400" step="5" value="${st.goal}"></div>
  <div class="field"><label for="stCgoal">Goal pace (Simple calculator)<small>Keys a minute you aim to follow.</small></label><input type="number" id="stCgoal" min="30" max="400" step="5" value="${st.cgoal}"></div>
  ${sw('stUnlock','Unlock all lessons','Skip ahead without earning stars.',st.unlockAll)}
  ${sw('stUp','Auto speed-up (follow along)','Raise the pace about 5% each drill until the lesson target.',st.autoUp)}
  ${sw('stTick','Metronome tick (follow along)','A soft tick on each key.',st.tick)}
  <div class="field"><label for="stSpeak">Read aloud (follow along)<small>Call out each figure or each key, where the browser can speak.</small></label><select id="stSpeak"><option value="off">Off</option><option value="figure"${st.speak==='figure'?' selected':''}>By figure</option><option value="key"${st.speak==='key'?' selected':''}>By key</option></select></div>
  <h3 style="margin-top:20px">Your data</h3><p class="small muted">Everything stays in this browser. Export a copy to move it to another device.</p>
  <div class="actions" style="justify-content:flex-start"><button class="btn" id="bExport">Export progress</button><label class="btn" for="fImport" style="cursor:pointer">Import progress</label><input type="file" id="fImport" accept="application/json,.json" class="sr-only"><button class="btn danger" id="bReset">Reset…</button></div>`;
  const on=(id,k,after)=>{$(id).onchange=e=>{S.settings[k]=e.target.checked;save();after&&after()}};
  on('#stPad','padOnly');on('#stBlind','blind',()=>setTarget(ctrl&&ctrl.cur?ctrl.cur():null));on('#stSound','sound',()=>{soundBtn();if(S.settings.sound){actx();sClick()}});on('#stMotion','motion',applyTheme);
  on('#stUnlock','unlockAll',renderSide);on('#stUp','autoUp');on('#stTick','tick');$('#stSpeak').onchange=e=>{S.settings.speak=e.target.value;save()};
  $$('input[name=stErr]').forEach(r=>r.onchange=()=>{S.settings.stop=$('input[name=stErr]:checked').value==='stop';save()});
  $('#stTheme').onchange=e=>{S.settings.theme=e.target.value;save();applyTheme()};
  $('#stCgoal').onchange=e=>{S.settings.cgoal=clamp(parseInt(e.target.value,10)||100,30,400);e.target.value=S.settings.cgoal;save();renderStats()};
  $('#stGoal').onchange=e=>{S.settings.goal=clamp(parseInt(e.target.value,10)||150,40,400);e.target.value=S.settings.goal;save();renderStats()};
  $('#bExport').onclick=()=>{const b=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`keypad-coach-progress-${today()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Progress exported')};
  $('#fImport').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{const o=JSON.parse(rd.result);if(!isObj(o)||o.v!==1||!isObj(o.settings))throw 0;S=clean(o);S.onboarded=true;save();applyTheme();renderAll();$('#dSet').close();toast('Progress imported')}catch(x){toast('That file is not a Keypad Coach export.')}};rd.readAsText(f)};
  $('#bReset').onclick=()=>openDlg('#dConfirm');
}
$('#confirmReset').onclick=()=>{try{localStorage.removeItem(KEY)}catch(e){}S=DEF();$('#dConfirm').close();$('#dSet').close();applyTheme();renderAll();onboard()};
function soundBtn(){const b=$('#soundBtn');b.setAttribute('aria-pressed',String(!!S.settings.sound));b.title=S.settings.sound?'Sound on':'Sound off';$('.wave',b).style.display=S.settings.sound?'':'none';$('.mute',b).style.display=S.settings.sound?'none':''}
$('#soundBtn').onclick=()=>{S.settings.sound=!S.settings.sound;save();soundBtn();if(S.settings.sound){actx();sClick()}toast(S.settings.sound?'Sound on':'Sound off')};
$('#focusBtn').onclick=()=>{const on=!document.body.classList.contains('focus');document.body.classList.toggle('focus',on);$('#focusBtn').setAttribute('aria-pressed',String(on));toast(on?'Focus mode: only the tape and the keypad':'Focus mode off');if(ctrl&&ctrl.repos)ctrl.repos()};
/* drawer */
function openDrawer(){document.body.classList.add('drawer');$('#menuBtn').setAttribute('aria-expanded','true');let s=$('.scrim');if(!s){s=document.createElement('div');s.className='scrim';s.onclick=closeDrawer;document.body.appendChild(s)}const f=$('#side button');f&&f.focus()}
function closeDrawer(nf){if(!document.body.classList.contains('drawer'))return;document.body.classList.remove('drawer');const mb=$('#menuBtn');mb.setAttribute('aria-expanded','false');const s=$('.scrim');s&&s.remove();if(!nf&&($('#side').contains(document.activeElement)||document.activeElement===document.body))mb.focus()}
$('#menuBtn').onclick=()=>document.body.classList.contains('drawer')?closeDrawer():openDrawer();

/* onboarding */
function onboard(){const b=$('#onbBody');
  b.innerHTML=`<div class="eyebrow">Welcome to Keypad Coach</div><h2 id="dOnbT" style="font-size:1.35rem;margin-top:4px">I practise on…</h2><p class="muted">Practise fingering the way typewriting is taught: home keys first, then reaches, then speed. You can switch at any time.</p>
  <div class="choice"><button type="button" data-l="pad">${ICON.pad}<span>Computer number pad<small>Type on your keyboard’s number pad; every key is checked.</small></span></button><button type="button" data-l="calc">${ICON.calc}<span>Simple calculator<small>Keep your own calculator in front of you; the screen shows each key and finger and keeps rolling at your pace.</small></span></button></div>`;
  openDlg('#dOnb');
  $$('.choice button',b).forEach(x=>x.onclick=()=>{S.layout=x.dataset.l;save();renderPad();renderSide();
    if(S.layout==='calc'){b.innerHTML=`<div class="eyebrow">Step 2 of 2</div><h2 id="dOnbT" style="font-size:1.35rem;margin-top:4px">Set up your calculator</h2><p>Put your calculator flat on the desk, just below the screen and in line with your right shoulder, so your eyes stay on the screen and your hand stays on the keys. Look at the keys only on the screen: it lights each key and its finger and keeps rolling, with nothing to press here.</p><p class="muted">Pick a gentle pace to begin; it rises a little each drill.</p><div class="actions" style="justify-content:flex-start"><button class="btn primary" id="oSkip">Start Lesson 1</button></div>`;
      $('#oSkip').focus();$('#oSkip').onclick=()=>{S.onboarded=true;save();$('#dOnb').close();go('lesson',1)};return}
    b.innerHTML=`<div class="eyebrow">Step 2 of 2</div><h2 id="dOnbT" style="font-size:1.35rem;margin-top:4px">A 30-second placement test?</h2><p class="muted">Type the numbers that scroll past as fast and cleanly as you can. Your speed and accuracy pick a starting lesson. New to this? Skip it and begin with the home keys.</p><div class="actions" style="justify-content:flex-start"><button class="btn primary" id="oTest">Start the test</button><button class="btn" id="oSkip">Skip: start at Lesson 1</button></div>`;
    $('#oTest').focus();
    $('#oTest').onclick=()=>{S.onboarded=true;save();$('#dOnb').close();go('placement')};
    $('#oSkip').onclick=()=>{S.onboarded=true;save();$('#dOnb').close();go('lesson',1)}});
  $('#dOnb').onclose=()=>{if(!S.onboarded){S.onboarded=true;save()}};
}

/* confetti */
function confetti(){if(reduced())return;const cv=$('#confetti'),c=cv.getContext('2d');const W=cv.width=innerWidth,H=cv.height=innerHeight;const cs=getComputedStyle(document.documentElement);const cols=['--f-thumb','--f-index','--f-middle','--f-ring','--f-little','--accent'].map(v=>cs.getPropertyValue(v).trim()||'#7c8cff').concat(['#f59e0b']);
  const ps=Array.from({length:150},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*14,vy:-Math.random()*14-4,r:Math.random()*6+4,a:Math.random()*6,va:(Math.random()-.5)*.3,c:pick(cols)}));let t0=0;
  function fr(t){if(!t0)t0=t;const k=(t-t0)/1800;c.clearRect(0,0,W,H);for(const p of ps){p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;c.save();c.globalAlpha=Math.max(0,1-k);c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle=p.c;c.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);c.restore()}if(k<1)requestAnimationFrame(fr);else c.clearRect(0,0,W,H)}
  requestAnimationFrame(fr);sChime(true)}

/* ================= extension slots (calculator, games, progress) ================= */
/* ================= simple calculator emulator (12 digits) ================= */
function fit(v){if(!isFinite(v))return null;const neg=v<0,a=Math.abs(v);if(a===0)return{v:0,s:'0'};const b=parseFloat(a.toPrecision(15));const id=Math.floor(Math.log10(b))+1;if(id>12)return null;let s=b.toFixed(b<1?12:12-id);if(s.split('.')[0].length>12)return null;if(s.includes('.'))s=s.replace(/0+$/,'').replace(/\.$/,'');if(s==='0')return{v:0,s:'0'};return{v:(neg?-1:1)*parseFloat(s),s:(neg?'-':'')+s}}
/* The display shows 12 digits; x keeps the full-precision value behind it, as the chip does. */
function Calc(){
  const c={mem:0,gt:0};
  const val=()=>c.typing?(parseFloat(c.disp)||0):c.x;
  function set(v){const f=fit(v);if(!f){c.err=true;c.disp='0';c.x=0;c.op=null;c.K=null;c.acc=null;return false}c.disp=f.s;c.x=f.v===0?0:v;c.typing=false;return true}
  const ap=(a,o,b)=>o==='+'?a+b:o==='-'?a-b:o==='*'?a*b:(b===0?NaN:a/b);
  c.reset=()=>{c.disp='0';c.x=0;c.typing=false;c.fresh=false;c.acc=null;c.op=null;c.K=null;c.err=false;c.mrc=false;c.cc=false;c.mem=0;c.gt=0};
  c.ac=()=>{const m=c.mem;c.reset();c.mem=m};
  function digit(ch){if(!c.typing){c.disp='0';c.typing=true;c.fresh=true}const n=c.disp.replace(/[-.]/g,'').length;
    if(ch==='.'){if(!c.disp.includes('.'))c.disp+='.';return}
    if(n>=12)return;
    if(c.disp==='0')c.disp=ch;else if(c.disp==='-0')c.disp='-'+ch;else c.disp+=ch}
  function eq(){let r,noop=false;
    if(c.op){if(c.fresh){const b=val();c.K=c.op==='*'?{o:'*',v:c.acc}:{o:c.op,v:b};r=ap(c.acc,c.op,b)}
      else{const a=c.acc;c.K={o:c.op,v:a};r=c.op==='*'?a*a:c.op==='/'?(a===0?NaN:1/a):c.op==='+'?a+a:0}}
    else if(c.K){const x=val();r=c.K.o==='*'?c.K.v*x:ap(x,c.K.o,c.K.v)}
    else{r=val();noop=true}
    if(!set(r))return;c.acc=c.x;c.op=null;c.fresh=false;
    if(!noop){c.gt+=c.x;if(!fit(c.gt))c.gt-=c.x}}
  function pct(){let r;const b=val();
    if(c.op&&c.fresh){const a=c.acc;r=c.op==='*'?a*b/100:c.op==='/'?(b===0?NaN:a/b*100):c.op==='+'?a+a*b/100:a-a*b/100}else r=b/100;
    if(!set(r))return;c.acc=c.x;c.op=null;c.fresh=false}
  c.key=t=>{const wasMrc=c.mrc,wasC=c.cc;c.mrc=false;c.cc=false;
    if(t==='ac'){c.ac();return}
    if(t==='c'){c.err=false;c.K=null;c.disp='0';c.x=0;c.typing=false;if(wasC){c.op=null;c.acc=null;c.fresh=false}else c.fresh=!!c.op;c.cc=true;return}
    if(c.err)return;
    if(/^\d$/.test(t)||t==='.'){digit(t);return}
    if(t==='00'){digit('0');digit('0');return}
    if(t.length===1&&'+-*/'.includes(t)){c.K=null;if(c.op&&c.fresh){if(!set(ap(c.acc,c.op,val())))return}if(!c.op||c.fresh)c.acc=val();c.op=t;c.fresh=false;c.typing=false;return}
    switch(t){
      case'enter':eq();break;
      case'%':c.K=null;pct();break;
      case'sqrt':{c.K=null;const v=val();if(v<0){c.err=true;c.disp='0';c.x=0;return}set(Math.sqrt(v));c.fresh=true;break}
      case'neg':if(c.typing){c.disp=c.disp[0]==='-'?c.disp.slice(1):'-'+c.disp}else{set(-val());c.fresh=true}break;
      case'bs':if(c.typing){c.disp=c.disp.slice(0,-1);if(c.disp===''||c.disp==='-')c.disp='0'}break;
      case'm+':case'm-':{if(c.op&&c.fresh)eq();if(c.err)return;c.K=null;const m=c.mem+(t==='m+'?1:-1)*val();if(fit(m))c.mem=m;c.x=val();c.typing=false;c.fresh=false;break}
      case'mrc':c.K=null;if(wasMrc){c.mem=0}else{set(c.mem);c.fresh=true;c.mrc=true}break;
      case'gt':set(c.gt);c.fresh=true;break;
    }};
  c.text=()=>{if(c.err)return'0.';const s=c.disp;return s+(s.includes('.')?'':'.')};
  c.reset();return c}
const EMU=Calc();
function lcdShow(){const n=$('#lcdNum');if(!n)return;const tx=EMU.text();n.textContent=tx;const on=(id,v)=>{const e=$(id);if(e)e.classList.toggle('on',!!v)};on('#iM',EMU.mem!==0);on('#iGT',EMU.gt!==0);on('#iE',EMU.err);const o=$('#iOp');if(o)o.textContent=EMU.op?OPS.calc[EMU.op]:'';n.style.fontSize='';let fs=2.2;const w=n.parentElement.clientWidth-28;while(w>0&&n.scrollWidth>w&&fs>1.05){fs-=.1;n.style.fontSize=fs.toFixed(2)+'rem'}}
function emuKey(t){if(S.layout!=='calc')return;EMU.key(t);lcdShow()}
function emuReset(){EMU.reset();lcdShow()}
/* key sequences written the way they appear on the keys: "1.08 × = = =" */
const WORD={'×':'*','÷':'/','−':'-','+':'+','=':'enter','%':'%','√':'sqrt','GT':'gt','M+':'m+','M−':'m-','MRC':'mrc','C':'c','AC':'ac','±':'neg','→':'bs'};
function seqToks(str){const out=[];for(const w of str.trim().split(/\s+/)){if(WORD[w]){out.push(WORD[w]);continue}if(w==='00'){out.push('00');continue}for(const ch of w)out.push(ch)}return out}
function runSeq(str){const c=Calc();for(const t of seqToks(str))c.key(t);return c}
function techItem(str){const p=[];str.trim().split(/\s+/).forEach((w,i)=>{if(i)p.push({t:null,s:' '});if(WORD[w])p.push(P(WORD[w],w,true));else p.push(...numParts(w,false))});const c=runSeq(str);return mk(p,{calc:true,seq:str,answer:c.text()})}
function selfTest(){const cases=[['1.08 × = = =','1.36048896'],['2450 × 18 %','441'],['2450 + 18 %','2891'],['2450 − 10 %','2205'],['50 ÷ 200 %','25'],['1000 ÷ 1.1 = =','826.446280992'],['1000 ÷ 1.1 = 2000 =','1818.18181818'],['8 ÷ =','0.125'],['1.25 ÷ =','0.8'],['5 + =','10'],['3 × 5 = =','45'],['2 + 3 × 4 =','20'],['125 + 340 = 210 + 95 = 60 + 15 = GT','845'],['48500 M+ 12750 M+ 3200 M− MRC','58050'],['1200 × 3 M+ 500 M− MRC','3100'],['144 √','12'],['2 √','1.41421356237'],['10 ÷ 3 =','3.33333333333'],['0.1 + 0.2 =','0.3'],['1234567890123','123456789012'],['999999999999 + 1 =','E'],['5 → 7','7'],['12 ± + 20 =','8'],['7 00 + 1 =','701'],['9 − 4 = =','1'],['50 × 2 + 10 =','110'],['5 + 3 C 4 =','9'],['6 M+ MRC MRC MRC','0'],['5 + 3 = 2450 × 18 % =','441'],['3 × 5 = 100 + 10 % =','110'],['5 + 3 = 9 √ =','3'],['5 + 3 = 100 M+ =','100'],['2 ÷ 3 =','0.666666666667'],['1 ÷ 3 × 3 =','1'],['2 ÷ 3 × 3 =','2'],['1000 ÷ 3 × 3 =','1000'],['5 + 3 C C 4 =','4'],['5 + 3 = GT AC GT','0']];
  let pass=0;for(const [seq,exp] of cases){const c=runSeq(seq);const got=c.err?'E':c.disp;const ok=got===exp;if(ok)pass++;(ok?console.log:console.error)(`[selftest] ${ok?'PASS':'FAIL'} ${seq} → ${got}${ok?'':' (expected '+exp+')'}`)}
  console.log(`[selftest] ${pass} of ${cases.length} passed`);return pass===cases.length}
/* ---------- technique lessons ---------- */
const r2=(a,b)=>(ri(Math.round(a*100),Math.round(b*100))/100).toFixed(2);
const TECH=[
 {id:'gt',name:'Adding a column with GT',area:'Accounting',why:'Casting a column of a day book or a trial balance means adding many groups of figures. Add each group and press =: the calculator keeps a running grand total of every = result under GT. You see each sub-total on the display and get the grand total at the end, without writing anything down.',ex:'1250 + 340 = 2100 + 975 = 600 + 45 = GT',gen:()=>Array.from({length:3},()=>`${dg(ri(3,4))} + ${dg(3)} =`).join(' ')+' GT'},
 {id:'mem',name:'Memory for a net figure',area:'Accounting',why:'Net sales are sales less returns; working capital is current assets less current liabilities. Press M+ after each figure to add and M− after each figure to take away. MRC then shows the net figure. If a calculation is still open, M+ finishes it first, so 1200 × 3 M+ adds 3,600.',ex:'48500 M+ 12750 M+ 3200 M− MRC',gen:()=>`${amount(4,5)} M+ ${amount(4,5)} M+ ${dg(ri(3,4))} M− MRC`},
 {id:'pct',name:'Percentage',area:'Accounting and Maths',why:'GST, trade discount, commission and depreciation are all percentages. 2450 × 18 % gives the tax on 2,450, which is 441. 2450 + 18 % gives the amount with 18% added, 2,891. 2450 − 10 % takes a 10% discount off. Models differ on %: try it on your own calculator.',ex:'2450 × 18 %',gen:()=>`${dg(ri(3,5))} ${pick(['×','×','+','−'])} ${pick(['5','12','18','28','10','2'])} %`},
 {id:'pow',name:'Constant multiplication for powers',area:'Maths',why:'Compound interest needs (1 + r) to the power n. Type the factor and press × once, then press = one time fewer than the power: 1.08 × = = = gives 1.08 to the power 4, which is 1.36048896. Multiply by the principal afterwards.',ex:'1.08 × = = =',gen:()=>`${r2(1.04,1.15)} ×`+' ='.repeat(ri(2,5)-1)},
 {id:'rec',name:'Reciprocal',area:'Maths',why:'Present value factors are 1 ÷ (1 + r) to the power n. On many models x ÷ = gives 1/x straight away: 1.25 ÷ = shows 0.8. Models differ on this trick, so try it on your own calculator: if it shows 1, key 1 ÷ x = instead.',ex:'1.25 ÷ =',gen:()=>`${pick(['1.25','1.6','8','2.5','1.08','1.1','4','1.05','1.12','16'])} ÷ =`},
 {id:'sqrt',name:'Square root',area:'Statistics',why:'Standard deviation is the square root of the variance: work out the variance, then press √. The same key gives the geometric mean of two figures (√ of their product) and the economic order quantity, √(2 × annual demand × ordering cost ÷ holding cost).',ex:'156.25 √',gen:()=>rnd()<.3?`2 × ${pick(['1200','2400','3600','5000'])} × ${pick(['50','75','80','120'])} ÷ ${pick(['6','8','12','15'])} = √`:`${pick([String(ri(11,40)**2/100),String(ri(2,30)**2),r2(2,90)])} √`},
 {id:'disc',name:'Discounting',area:'Maths and Accounting',why:'To find what an amount due in a few years is worth today, divide by (1 + r) once for each year. With the constant, 1000 ÷ 1.1 = = gives the value two years earlier, 826.446280992. Each extra = steps back one more year.',ex:'1000 ÷ 1.1 = =',gen:()=>`${pick(['1000','5000','10000','2500','20000','1200'])} ÷ ${r2(1.05,1.12)}`+' ='.repeat(ri(2,4))}
];
SIDE.push(()=>{const calc=S.layout==='calc';let h=`<div class="side-h" id="hTech">Calculator techniques</div>${calc?'':'<p class="small muted" style="margin:0 8px 6px">Simple calculator only: choosing one switches the layout.</p>'}<ul class="nav" aria-labelledby="hTech">`;
  TECH.forEach((t,i)=>{const d=S.tech[t.id];const cur=view.name==='tech'&&view.arg===t.id;h+=`<li><button type="button" class="li" data-go="tech" data-arg="${t.id}"${cur?' aria-current="true"':''}><span class="n" aria-hidden="true">${d?'✓':'T'+(i+1)}</span><span class="t">${esc(t.name)}<small>${esc(t.area)}</small></span>${d?'<span class="sr-only">, done</span>':''}</button></li>`});
  h+=`<li><button type="button" class="li" data-go="calcfree"${view.name==='calcfree'?' aria-current="true"':''}><span class="n">=</span><span class="t">Free calculator<small>use it like your own</small></span></button></li></ul>`;return h});
function capsHTML(str){return str.trim().split(/\s+/).map(w=>WORD[w]?`<span class="capk">${esc(w)}</span>`:`<span>${esc(w)}</span>`).join(' ')}
function toCalc(){if(S.layout!=='calc'){S.layout='calc';save();renderPad();renderHelp()}}
VIEWS.tech=id=>{toCalc();const k=Math.max(0,TECH.findIndex(t=>t.id===id));const T=TECH[k];view.arg=T.id;renderSide();emuReset();rollTechIntro(T,k)};
let demoT=0;
function demo(seq){clearTimeout(demoT);emuReset();const ts=seqToks(seq);let i=0;const step=()=>{if(i>=ts.length){setTarget(null);return}const t=ts[i++];setTarget(t);flashKey(t,'down',180);emuKey(t);demoT=setTimeout(step,reduced()?250:560)};step()}
VIEWS.calcfree=()=>{toCalc();renderSide();emuReset();
  setStage('Simple calculator','Free calculator','Works like a common 12-digit simple calculator. Esc is C, Shift + Esc is AC.','');
  arena.innerHTML=`<div class="card panel" style="text-align:left"><h2 style="font-size:1rem">Try these</h2><ul class="small" style="margin:8px 0 0;padding-left:18px;line-height:2.1"><li>${capsHTML('1.08 × = = =')} gives 1.36048896</li><li>${capsHTML('2450 × 18 %')} gives 441, and ${capsHTML('2450 + 18 %')} gives 2,891</li><li>${capsHTML('125 + 340 = 210 + 95 = GT')} gives 770</li><li>${capsHTML('5000 M+ 1200 M− MRC')} gives 3,800</li></ul><p class="small" style="margin-top:10px">Keyboard: P is M+, M is M−, R is MRC, G is GT, S is √, Q is 00, N is +/−.</p></div>`;
  ctrl={typing:true,onKey:t=>emuKey(t),onEsc:()=>emuKey('c')}};

/* ================= games ================= */
const G0=k=>S.games[k]||(S.games[k]={});
function mixItem(){const r=rnd();if(r<.3)return numItem(dg(ri(3,5)));if(r<.5)return numItem(inGroup(amount(4,7)),true);if(r<.7)return numItem(dec2(1,4));if(r<.85)return sumItem([dg(3),dg(ri(2,3))],[pick(['+','+','-'])]);return numItem(dg(ri(4,6)))}
const GAMES=[['rain','Number Rain','catch falling numbers'],['ledger','Ledger Tape','add a column like an adding machine'],['sprint','60-Second Sprint','as many numbers as you can'],['zero','Zero-Error Run','one slip ends it'],['echo','Echo','remember, then type'],['daily','Daily Challenge','the same drill for everyone today']];
const CGAMES=[['ledger','Ledger dictation','add figures read out at your pace'],['ladder','Tempo ladder','speeds up until you fall behind'],['echo','Flash and key','remember, key it, check'],['daily','Daily Challenge','the same set for everyone today']];
function gameBest(k){const g=S.games[k]||{};switch(k){case'rain':return g.hi?`Best ${g.hi} points`:'';case'ledger':return g.hi?`Best ${g.hi} · ${S.ledgerRight} right`:'';case'sprint':return g.best?`Best ${g.best} KPM · ${g.rank}`:'';case'zero':return g.best?`Longest ${g.best} keys`:'';case'echo':return g.best?`Longest ${g.best} digits`:'';case'daily':{const d=S.daily[today()];return d?`Today ${d.score} points`:'Not played today'}}return''}
SIDE.push(()=>{let h='<div class="side-h" id="hGames">Games</div><ul class="nav" aria-labelledby="hGames">';
  const calc=isCalc();for(const [k,n,w] of calc?CGAMES:GAMES){const b=calc?(k==='ladder'&&S.calc.ladder?`Best ${S.calc.ladder} keys a minute`:k==='daily'?gameBest(k):''):gameBest(k);h+=`<li><button type="button" class="li" data-go="${k}"${view.name===k?' aria-current="true"':''}><span class="n">${{rain:'↓',ledger:'Σ',sprint:'60',zero:'0',echo:'↺',daily:'◎',ladder:'↑'}[k]}</span><span class="t">${n}<small>${esc(b||w)}</small></span></button></li>`}
  if(calc)h+=`</ul><p class="small muted" style="margin:4px 8px 0">Number Rain, the 60-Second Sprint and the Zero-Error Run check every key, so they are on the Computer number pad only.</p><ul class="nav">`;
  h+=`</ul><div class="side-h" id="hYou">You</div><ul class="nav" aria-labelledby="hYou"><li><button type="button" class="li" data-go="progress"${view.name==='progress'?' aria-current="true"':''}><span class="n">★</span><span class="t">Progress<small>${Object.keys(S.badges).length} of ${BADGES.length} badges · ${calc?'tempo':'heatmap'} · history</small></span></button></li></ul>`;return h});
function gameDone(o){clearCtrl();arena.innerHTML=`<div class="card panel"><div class="eyebrow">${esc(o.eyebrow||'Game over')}</div><h2 tabindex="-1" id="resH">${esc(o.title)}</h2>${o.big?`<div class="bigscore">${o.big}</div>`:''}${o.sub?`<p>${o.sub}</p>`:''}${o.kpis?`<div class="kpis">${o.kpis}</div>`:''}<div class="actions"><button class="btn primary" id="bAgain">${ICON.redo}Play again</button><button class="btn" id="bProg">See progress</button></div><div class="keys-hint">Enter: play again</div></div>`;
  renderSide();$('#bAgain').onclick=()=>go(view.name);$('#bProg').onclick=()=>go('progress');$('#bAgain').focus();ctrl={typing:false,at:now(),onKey:t=>{if(now()-ctrl.at<600)return;if(t==='enter')go(view.name)}};announce(o.title+'. '+(o.say||''));if(o.party)confetti();else sChime(true)}
const kpi=(v,l)=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
/* sprint, zero-error, daily use the tape engine */
VIEWS.sprint=()=>{if(isCalc())return padOnlyCard('the 60-Second Sprint');rnd=Math.random;setStage('Game','60-Second Sprint','Type as many numbers as you can in 60 seconds. Ranks: Bronze, Silver from 80 KPM, Gold from 120, Diamond from 160.',stageBtns());wireStageBtns(()=>go('sprint'));
  ctrl=makeDrill({gen:mixItem,endless:true,timed:60,countdown:true,emu:true,label:'60-second sprint',onFinish:r=>{const rank=r.acc<90?'Bronze':r.kpm>=160?'Diamond':r.kpm>=120?'Gold':r.kpm>=80?'Silver':'Bronze';const g=G0('sprint');const nb=r.kpm>(g.best||0);if(nb){g.best=r.kpm;g.rank=rank}if(rank==='Diamond')g.diamond=true;record(r,'Sprint',{bonus:Math.round(r.kpm/5)});
    gameDone({eyebrow:'Time is up',title:few(r)?'Too few keys to rank':`${rank} rank`,big:`${few(r)?'—':r.kpm} <small>KPM</small>`,sub:`${r.acc}% accuracy${nb?' · new best':''} · Bronze below 80, Silver 80, Gold 120, Diamond 160 KPM (with 90% accuracy)`,kpis:kpis(r,0),party:rank==='Diamond'||rank==='Gold',say:`${r.kpm} key presses per minute`})}})};
VIEWS.zero=()=>{if(isCalc())return padOnlyCard('the Zero-Error Run');rnd=Math.random;setStage('Game','Zero-Error Run','An endless tape. One wrong key ends the run. How long can you keep it clean?',stageBtns());wireStageBtns(()=>go('zero'));
  ctrl=makeDrill({gen:mixItem,endless:true,zeroErr:true,countdown:true,emu:true,label:'Zero-error run',onFinish:r=>{const g=G0('zero');const nb=r.correct>(g.best||0);if(nb)g.best=r.correct;record(r,'Zero-Error Run',{bonus:Math.round(r.correct/5),noBest:r.correct<40});
    gameDone({eyebrow:r.errors?'One slip':'Run over',title:`${r.correct} clean keys`,big:`${r.correct}`,sub:`${nb?'New longest run. ':''}Longest so far: ${g.best} keys · ${r.kpm} KPM`,kpis:'',party:nb&&r.correct>=50,say:`${r.correct} clean keys`})}})};
function hashStr(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
VIEWS.daily=()=>{if(isCalc())return rollDaily();const d=today();rnd=mulberry(hashStr('kc'+d));const items=Array.from({length:22},mixItem);rnd=Math.random;const done=S.daily[d];
  setStage('Daily Challenge · '+new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),'Daily Challenge',done?`Today's score is in: ${done.score} points. Further runs are practice.`:'Everyone gets the same 22 items today. Your first attempt is your daily score.',stageBtns());wireStageBtns(()=>go('daily'));
  ctrl=makeDrill({items,countdown:true,emu:true,label:'Daily challenge',onFinish:r=>{const score=Math.round(r.kpm*r.acc/100);let first=false;if(!S.daily[d]){S.daily[d]={score,k:r.kpm,a:r.acc};first=true}record(r,'Daily Challenge',{bonus:first?50:0});const days=Object.keys(S.daily).length;
    gameDone({eyebrow:first?'Daily score saved':'Practice run',title:`${score} points`,big:`${score}`,sub:`Score is KPM × accuracy. ${first?'+50 XP for today’s challenge.':'Your daily score stays '+S.daily[d].score+'.'} Days played: ${days}.`,kpis:kpis(r,0),say:`${score} points`})}})};
VIEWS.ladder=()=>{if(!isCalc()){toCalc();renderSide()}rollLadder()};
/* Number Rain */
VIEWS.rain=()=>{if(isCalc())return padOnlyCard('Number Rain');rnd=Math.random;setStage('Game','Number Rain','Type a falling number and press Enter to clear it. Golden numbers score double. Backspace or − clears. Three misses end the game.',stageBtns());
  arena.innerHTML=`<div class="card game"><div class="ghead"><span id="gLives" aria-label="Lives"></span><span class="grow"></span><span id="gLvl"></span><span id="gScore"></span></div><div class="rainf" id="field"><div class="ground"></div></div><div class="buf" id="buf"><span class="muted">Type a number, then Enter</span></div><div class="tape-msg" id="tapeMsg" aria-hidden="true"></div></div>`;
  const field=$('#field'),buf=$('#buf');const G={drops:[],b:'',score:0,cleared:0,lives:3,level:1,keys:0,errs:0,t0:0,last:0,acc:9e9,paused:false,over:false,raf:0};
  const hud=()=>{$('#gLives').innerHTML='♥'.repeat(G.lives)+`<span class="off">${'♥'.repeat(3-G.lives)}</span>`;$('#gLvl').textContent='Level '+G.level;$('#gScore').textContent=G.score+' points'};hud();
  const showBuf=()=>{buf.innerHTML=G.b?esc(G.b)+'<span class="cur"></span>':'<span class="muted">Type a number, then Enter</span>';let best=null;for(const d of G.drops){const m=G.b&&d.text.startsWith(G.b);d.el.classList.toggle('hit',!!m);if((m||!G.b)&&(!best||d.y>best.y))best=d}setTarget(best?(G.b.length<best.text.length?(S.layout==='calc'&&best.text.substr(G.b.length,2)==='00'?'00':best.text[G.b.length]):'enter'):null)};
  function spawn(){const lv=G.level;let len=lv<3?ri(2,3):lv<5?ri(3,4):ri(4,5);let t=dg(len);if(lv>=4&&rnd()<.3)t=t.slice(0,-2)+'.'+t.slice(-2);const gold=rnd()<.12;const el=document.createElement('div');el.className='drop'+(gold?' gold':'');el.textContent=t;field.appendChild(el);const W=field.clientWidth;const x=ri(8,Math.max(10,W-el.offsetWidth-8));G.drops.push({el,text:t,x,y:-34,gold,v:(26+lv*9)*(0.85+rnd()*.3)})}
  function loop(t){if(G.over)return;if(G.paused){G.last=t;G.raf=requestAnimationFrame(loop);return}const dt=Math.min(.05,(t-G.last)/1000);G.last=t;G.acc+=dt*1000;const gap=Math.max(650,2100-G.level*170);if(G.acc>=gap||!G.drops.length){spawn();G.acc=0;showBuf()}const H=field.clientHeight-30;
    for(const d of G.drops.slice()){d.y+=d.v*dt;d.el.style.transform=`translate(${d.x}px,${d.y}px)`;if(d.y>H)miss(d)}G.raf=requestAnimationFrame(loop)}
  function rm(d){G.drops.splice(G.drops.indexOf(d),1)}
  function miss(d){rm(d);d.el.classList.add('missed');setTimeout(()=>d.el.remove(),400);G.lives--;sBuzz();hud();flashMsg(`✕ Missed ${d.text}`,'err');showBuf();if(G.lives<=0)end()}
  function hit(d){rm(d);const pts=(d.text.replace('.','').length*10)*(d.gold?2:1)*G.level;G.score+=pts;G.cleared++;d.el.classList.add('burst');const f=document.createElement('div');f.className='float';f.textContent='+'+pts;f.style.transform=`translate(${d.x}px,${d.y}px)`;field.appendChild(f);setTimeout(()=>{d.el.remove();f.remove()},600);sPop();
    if(G.cleared%10===0){G.level++;toast(`Level ${G.level}: faster rain`);sChime(true)}hud()}
  function end(){G.over=true;cancelAnimationFrame(G.raf);const min=Math.max(1,performance.now()-(G.fk||G.t0))/60000;const g=G0('rain');const nb=G.score>(g.hi||0);if(nb)g.hi=G.score;g.cleared=Math.max(g.cleared||0,G.cleared);
    const r={kpm:Math.round(Math.max(0,G.keys-1)/min),acc:G.keys?Math.round((G.keys-G.errs)/G.keys*1000)/10:100,correct:G.keys-G.errs,errors:G.errs,keyLoc:{},maxCombo:0,digits:0,calcs:0,ms:min*60000,dpm:0,cpm:0};record(r,'Number Rain',{bonus:Math.round(G.score/20),noBest:true});
    gameDone({title:`${G.score} points`,big:`${G.cleared} <small>cleared</small>`,sub:`${nb?'New high score! ':''}High score ${g.hi} · reached level ${G.level}`,kpis:kpi(G.score,'points')+kpi(G.cleared,'numbers cleared')+kpi(G.level,'level')+kpi(G.keys<10?'—':r.kpm,'KPM'),party:nb&&G.score>0,say:`${G.cleared} numbers cleared`})}
  const pause=()=>{if(G.over||G.paused)return;G.paused=true;showOvl('Paused','Press Escape or Resume to carry on.',true,resume)},resume=()=>{G.paused=false;hideOvl()};
  ctrl={typing:true,pause,repos:()=>{},onEsc:()=>!G.t0?pauseCountdown():G.paused?resume():pause(),stop:()=>{G.over=true;cancelAnimationFrame(G.raf)},cur:()=>null,
    onKey:t=>{if(G.over||G.paused||!G.t0)return;G.keys++;if(!G.fk)G.fk=performance.now();
      if(/^\d$/.test(t)||t==='.'||t==='00'){if(G.b.replace('.','').length<12)G.b+=t;sClick()}
      else if(t==='bs'||t==='c'||t==='-'){G.b=t==='bs'?G.b.slice(0,-1):''}
      else if(t==='enter'||t==='+'){if(!G.b)return;const c=G.drops.filter(d=>d.text===G.b).sort((a,b)=>b.y-a.y)[0];if(c)hit(c);else{G.errs++;sBuzz();buf.classList.remove('err-shake');void buf.offsetWidth;buf.classList.add('err-shake');flashMsg(`✕ No ${G.b} on screen`,'err')}G.b=''}
      const lf=liveFig(G.keys,G.keys,performance.now()-G.fk);liveStats({kpm:lf.kpm,dpm:lf.dpm,acc:Math.round((G.keys-G.errs)/G.keys*1000)/10,errors:G.errs,calcs:0});showBuf()}};
  wireStageBtns(()=>go('rain'));liveStats({kpm:'—',dpm:'—',acc:100,errors:0,calcs:0});countdown(()=>{G.t0=G.last=performance.now();G.raf=requestAnimationFrame(loop)})};
/* Ledger Tape */
function fmt2(v){const [a,b]=Math.abs(v).toFixed(2).split('.');return(v<0?'−':'')+inGroup(a)+'.'+b}
VIEWS.ledger=()=>{if(isCalc())return rollLedger();rnd=Math.random;setStage('Game','Ledger Tape','Key each figure on the tape and press +, as on an adding machine. No running total is shown. After the last figure, press Enter (or =) for your total.',stageBtns(1));wireStageBtns(()=>go('ledger'));
  const figs=Array.from({length:8},()=>{const raw=dg(ri(3,5))+'.'+pick(['00','00','50','25','75',String(ri(10,99))]);return{v:parseFloat(raw),raw,typed:null}});const truth=Math.round(figs.reduce((a,f)=>a+f.v,0)*100)/100;
  arena.innerHTML=`<div class="card game ledger"><div class="lg-l"><div class="eyebrow" id="lgN"></div><div class="lg-fig" id="lgFig"></div><div class="buf" id="buf"></div><div class="tape-msg" id="tapeMsg" aria-hidden="true"></div></div><div class="paper" role="list" aria-label="Figures to enter"><ol id="pList">${figs.map((f,i)=>`<li id="pl${i}"><span>${fmt2(f.v)}</span><span>+</span><i aria-hidden="true"></i><small></small></li>`).join('')}</ol></div></div>`;
  const LC=Calc();const L={i:0,b:'',ok:0,phase:'fig',keys:0,errs:0,t0:0};
  const show=()=>{figs.forEach((f,i)=>$('#pl'+i).classList.toggle('cur',L.phase==='fig'&&i===L.i));
    if(L.phase==='fig'){const f=figs[L.i];$('#lgN').textContent=`Figure ${L.i+1} of ${figs.length}`;$('#lgFig').textContent=fmt2(f.v);const nx=L.b===f.raw?'+':f.raw.startsWith(L.b)?(S.layout==='calc'&&f.raw.substr(L.b.length,2)==='00'?'00':f.raw[L.b.length]):null;setTarget(nx)}
    else{$('#lgN').textContent='All figures keyed';$('#lgFig').textContent='Total?';setTarget('enter')}
    $('#buf').innerHTML=L.b?esc(L.b)+'<span class="cur"></span>':`<span class="muted">${L.phase==='fig'?'Type the figure, then +':'Press Enter (or =) for your total'}</span>`};show();
  function finish(){const own=(LC.op&&!LC.fresh?LC.acc:parseFloat(LC.disp))||0;const right=Math.abs(own-truth)<0.005;const min=Math.max(1,performance.now()-L.t0)/60000;const kpmv=Math.round(Math.max(0,L.keys-1)/min);const acc=Math.round(L.ok/figs.length*100);const score=Math.round(kpmv*L.ok/figs.length)+L.ok*10+(right?100:0);
    if(right)S.ledgerRight=(S.ledgerRight||0)+1;const g=G0('ledger');const nb=score>(g.hi||0);if(nb)g.hi=score;record({kpm:kpmv,acc,correct:L.ok,errors:figs.length-L.ok,keyLoc:{},maxCombo:0,digits:0,calcs:figs.length,ms:min*60000,dpm:0,cpm:0},'Ledger Tape',{bonus:right?40:0,noBest:true});
    const bad=figs.map((f,i)=>({f,i})).filter(x=>Math.abs(x.f.typed-x.f.v)>=0.005);
    const list=bad.length?`<ul class="small" style="text-align:left;display:inline-block;margin:8px 0 0">${bad.map(x=>`<li>Line ${x.i+1}: keyed ${fmt2(x.f.typed)} instead of ${fmt2(x.f.v)}</li>`).join('')}</ul>`:'';
    gameDone({eyebrow:right?'Total agrees':'Total does not agree',title:right?`Right: ${fmt2(own)}`:`Your total ${fmt2(own)} should be ${fmt2(truth)}`,big:`${score} <small>points</small>`,sub:`${L.ok} of ${figs.length} lines keyed exactly.${nb?' New best.':''} Totals right so far: ${S.ledgerRight}.${list}`,kpis:kpi(L.keys<10?'—':kpmv,'KPM')+kpi(L.ok+' / '+figs.length,'lines right')+kpi(right?'✓ yes':'✕ no','total right'),party:right&&acc===100,say:right?'Total right':'Total wrong'})}
  ctrl={typing:true,cur:()=>null,repos:()=>{},onEsc:()=>{},onKey:t=>{if(!L.t0)L.t0=performance.now();L.keys++;
    if(L.phase==='fig'&&(/^\d$/.test(t)||t==='.'||t==='00')){if(L.b.replace('.','').length<12&&!(t==='.'&&L.b.includes('.'))){L.b+=t;LC.key(t);emuKey(t)}sClick()}
    else if(t==='bs'&&L.phase==='fig'){if(L.b){L.b=L.b.slice(0,-1);LC.key('bs');emuKey('bs')}}
    else if(t==='+'&&L.phase==='fig'){const v=parseFloat(L.b);if(!L.b||isNaN(v)){flashMsg('Type the figure first, then +','err');return}const f=figs[L.i];f.typed=v;const ok=Math.abs(v-f.v)<0.005;if(ok){L.ok++;sPop()}else{L.errs++;sBuzz();flashMsg(`✕ ${fmt2(v)} keyed, the figure is ${fmt2(f.v)}`,'err')}LC.key('+');emuReset();
      const li=$('#pl'+L.i);li.classList.add(ok?'ok':'bad');$('i',li).textContent=ok?'✓':'✗';$('small',li).textContent=ok?'right':`keyed ${fmt2(v)}`;if(ok)$('small',li).className='sr-only';const ol=$('#pList');ol.scrollTop=Math.max(0,li.offsetTop-ol.offsetTop-60);L.b='';L.i++;if(L.i>=figs.length)L.phase='total'}
    else if(t==='enter'){if(L.phase==='total'){finish();return}flashMsg('Press + after each figure','err')}
    show()}};
  emuReset()};
/* Echo */
VIEWS.echo=()=>{if(isCalc())return rollEcho();rnd=Math.random;setStage('Game','Echo','A number flashes for a moment. Type it from memory and press Enter. It grows by a digit every two you get right.',stageBtns(1));wireStageBtns(()=>go('echo'));
  arena.innerHTML=`<div class="card game"><div class="ghead"><span id="gLives"></span><span class="grow"></span><span id="gLvl"></span><span id="gScore"></span></div><div class="echo" id="echo" aria-live="polite"></div><div class="buf" id="buf"></div><div class="tape-msg" id="tapeMsg" aria-hidden="true"></div></div>`;
  const E={len:3,lives:3,ok:0,score:0,b:'',tgt:'',phase:'wait',best:0,tm:0,keys:0,errs:0,t0:0};
  const hud=()=>{$('#gLives').innerHTML='♥'.repeat(E.lives)+`<span class="off">${'♥'.repeat(3-E.lives)}</span>`;$('#gLvl').textContent=E.len+' digits';$('#gScore').textContent=E.score+' points';$('#buf').innerHTML=E.b?esc(E.b)+'<span class="cur"></span>':`<span class="muted">${E.phase==='type'?'Type it, then Enter':'Watch…'}</span>`};
  function round(){E.tgt=dg(E.len);E.b='';E.phase='show';const ec=$('#echo');ec.textContent=E.tgt;ec.className='echo flash';hud();clearTimeout(E.tm);E.tm=setTimeout(hide,700+E.len*160)}
  function hide(){if(E.phase!=='show')return;E.phase='type';const ec=$('#echo');ec.textContent='•'.repeat(E.tgt.length);ec.className='echo hidden';hud()}
  function end(){E.phase='over';const g=G0('echo');const nb=E.best>(g.best||0);if(nb)g.best=E.best;g.hi=Math.max(g.hi||0,E.score);const min=Math.max(1,performance.now()-(E.t0||performance.now()))/60000;const ek=Math.round(Math.max(0,E.keys-1)/min);record({kpm:ek,acc:E.keys?Math.round((E.keys-E.errs)/E.keys*1000)/10:100,correct:E.keys-E.errs,errors:E.errs,keyLoc:{},maxCombo:0,digits:0,calcs:0,ms:min*60000,dpm:0,cpm:0},'Echo',{bonus:Math.round(E.score/10),noBest:true});
    gameDone({title:`Longest: ${E.best} digits`,big:`${E.score} <small>points</small>`,sub:`${nb?'New record. ':''}Best ever ${g.best} digits.`,kpis:kpi(E.keys<10?'—':ek,'KPM')+kpi(E.best,'longest'),party:nb&&E.best>=6,say:`Longest ${E.best} digits`})}
  ctrl={typing:true,cur:()=>null,repos:()=>{},onEsc:()=>{},stop:()=>{clearTimeout(E.tm);E.phase='over'},onKey:t=>{if(E.phase==='over'||E.phase==='wait'||E.phase==='judge')return;if(E.phase==='show')hide();if(!E.t0)E.t0=performance.now();E.keys++;
    if(/^\d$/.test(t)||t==='00'){if(E.b.length<14)E.b+=t;sClick()}else if(t==='bs')E.b=E.b.slice(0,-1);
    else if(t==='enter'&&E.b){const ok=E.b===E.tgt;E.phase='judge';const ec=$('#echo');ec.textContent=E.tgt;if(ok){E.ok++;E.score+=E.len*10;E.best=Math.max(E.best,E.len);if(E.ok%2===0)E.len++;ec.className='echo good';flashMsg('✓ Right','ok');sPop()}else{E.errs++;E.lives--;ec.className='echo bad';flashMsg(`✕ You typed ${E.b}`,'err');sBuzz()}
      hud();E.tm=setTimeout(()=>{if(E.lives<=0)end();else round()},ok?650:1500);return}
    hud()}};
  setTarget(null);hud();countdown(round)};
/* ================= badges ================= */
const anyL=f=>['pad','calc'].some(l=>Object.entries(S.lessons[l]||{}).some(([n,v])=>f(+n,v)));
const BADGES=[
 ['first','First steps','Finish your first lesson with a star',()=>anyL((n,v)=>v.s>0)],
 ['home3','Home ground','Three stars on Home keys',()=>anyL((n,v)=>n===1&&v.s===3)],
 ['spotless','Spotless','100% accuracy over a whole lesson',(r,o)=>o.lesson&&o.agg&&o.agg.acc===100],
 ['century','Century','100 KPM in a drill of 30+ keys',r=>r.kpm>=100&&r.correct>=30&&r.acc>=90],
 ['lightning','Lightning','150 KPM in a drill of 30+ keys',r=>r.kpm>=150&&r.correct>=30&&r.acc>=90],
 ['cert','Certified','Two stars on the Mixed speed test',()=>anyL((n,v)=>n===14&&v.s>=2)],
 ['graduate','Graduate','A star on Lessons 1 to 14',()=>['pad','calc'].some(l=>LESSONS.slice(0,14).every(L=>((S.lessons[l]||{})[L.n]||{}).s>0))],
 ['both','Both hands ready','Stars on both layouts',()=>['pad','calc'].every(l=>Object.values(S.lessons[l]||{}).some(v=>v.s>0))],
 ['blind3','Touch typist','Three stars with Blind mode on',()=>S.blind3],
 ['combo50','Combo 50','50 correct keys in a row',()=>S.bestCombo>=50],
 ['streak3','Three-day habit','Practise 3 days in a row',()=>S.streak.n>=3],
 ['streak10','Ten-day streak','Practise 10 days in a row',()=>S.streak.n>=10],
 ['rain50','Rainmaker','Clear 50 numbers in one Number Rain',()=>(S.games.rain||{}).cleared>=50],
 ['ledger10','Ledger ace','Get the Ledger Tape total right 10 times',()=>S.ledgerRight>=10],
 ['diamond','Diamond hands','Diamond rank in the Sprint',()=>(S.games.sprint||{}).diamond],
 ['unbroken','Unbroken','100 keys in a Zero-Error Run',()=>(S.games.zero||{}).best>=100],
 ['elephant','Elephant memory','Echo a 7-digit number',()=>(S.games.echo||{}).best>=7],
 ['daily','Daily player','Finish a Daily Challenge',()=>Object.keys(S.daily).length>0],
 ['techall','Calculator technician','Finish every calculator technique',()=>TECH.every(t=>S.tech[t.id])]
];
const PAD_BADGES='spotless century lightning blind3 combo50 rain50 diamond unbroken elephant'.split(' ');
const badgeSide=id=>isCalc()&&PAD_BADGES.includes(id)?'<span class="side">Number pad</span>':!isCalc()&&id==='techall'?'<span class="side">Calculator</span>':'';
function checkBadges(r,o){let n=0;for(const [id,name,,f] of BADGES){if(S.badges[id])continue;let ok=false;try{ok=!!f(r||{},o||{})}catch(e){}if(ok){S.badges[id]=Date.now();n++;setTimeout(()=>{toast('Badge earned: '+name);sChime(true)},600*n)}}if(n){save();renderSide()}}
/* ================= progress: badges, heatmap, history ================= */
let heatMode='speed';
function heatHTML(){const K=S.keys[S.layout]||{};const calc=S.layout==='calc';let h=`<div class="heat${calc?' calc':''}" aria-hidden="true">`,tb='';
  for(const d of defs()){const [t,l,c,r,cs,rs]=d;const v=K[t];let txt='–',lv=0,lab='no data';
    if(v&&(v.c+v.e)>0){if(heatMode==='speed'){if(v.n){const a=Math.round(v.t/v.n);txt=a+' ms';lv=a<250?1:a<350?2:a<450?3:a<600?4:5;lab=a+' milliseconds'}}else{const p=Math.round(v.e/(v.c+v.e)*1000)/10;txt=p+'%';lv=p===0?1:p<2?2:p<5?3:p<10?4:5;lab=p+' percent errors'}}
    if(t!=='numlock'){const sp=v&&v.n?Math.round(v.t/v.n)+' ms':'no data',er=v&&(v.c+v.e)?Math.round(v.e/(v.c+v.e)*1000)/10+'%':'no data';tb+=`<tr><th scope="row">${esc(l)}</th><td>${sp}</td><td>${er}</td></tr>`}
    h+=`<div class="hk h${lv}" style="grid-column:${c}/span ${cs};grid-row:${r}/span ${rs}" title="${esc(l)}: ${lab}"><b>${esc(l)}</b><span>${txt}</span></div>`}
  return h+`</div><table class="sr-only"><caption>Per-key speed and errors</caption><thead><tr><th scope="col">Key</th><th scope="col">Average time</th><th scope="col">Errors</th></tr></thead><tbody>${tb}</tbody></table>`}
function chartHTML(){const calc=isCalc();const H=S.hist.filter(h=>h.l===S.layout).slice(-30);const HA=H.map((h,i)=>[h,i]).filter(([h])=>h.a>=0);if(H.length<2)return'<p class="muted">Finish two drills to see your history chart.</p>';const W=640,Ht=240,pl=44,pr=44,pt=16,pb=30;const goal=calc?S.settings.cgoal:S.settings.goal||150,unit=calc?'keys a minute':'KPM';
  const maxK=Math.max(goal,...H.map(h=>h.k));const top=Math.ceil(maxK/50)*50;const minA=Math.min(90,Math.floor(Math.min(100,...HA.map(([h])=>h.a))/10)*10);
  const x=i=>pl+(H.length===1?0:i*(W-pl-pr)/(H.length-1)),yk=k=>pt+(1-k/top)*(Ht-pt-pb),ya=a=>pt+(1-(a-minA)/(100-minA))*(Ht-pt-pb);
  let s=`<svg viewBox="0 0 ${W} ${Ht}" class="chart" role="img" aria-label="Last ${H.length} sessions: ${calc?'pace':'speed'} from ${Number(H[0].k)} to ${Number(H[H.length-1].k)} ${unit}${HA.length?`, ${calc?'drills matched':'accuracy'} now ${Number(HA[HA.length-1][0].a)}%`:''}">`;
  for(let i=0;i<=4;i++){const k=top*i/4,y=yk(k);s+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" class="grid"/><text x="${pl-6}" y="${y+4}" text-anchor="end" class="ax">${k}</text>${HA.length?`<text x="${W-pr+6}" y="${y+4}" class="ax">${Math.round(minA+(100-minA)*i/4)}%</text>`:''}`}
  s+=`<line x1="${pl}" x2="${W-pr}" y1="${yk(goal)}" y2="${yk(goal)}" class="goal"/><text x="${W-pr-4}" y="${yk(goal)-5}" text-anchor="end" class="ax goalt">Goal ${goal} ${unit}</text>`;
  s+=`${HA.length?`<polyline points="${HA.map(([h,i])=>x(i)+','+ya(h.a)).join(' ')}" class="la"/>`:''}<polyline points="${H.map((h,i)=>x(i)+','+yk(h.k)).join(' ')}" class="lk"/>`;
  H.forEach((h,i)=>{const lab=`${esc(h.w||'Drill')}: ${Number(h.k)} ${calc?'keys a minute':'KPM'}${h.a>=0?', '+Number(h.a)+'%':''}`;s+=`${h.a>=0?`<rect x="${x(i)-3.5}" y="${ya(h.a)-3.5}" width="7" height="7" class="pa"><title>${lab}</title></rect>`:''}<circle cx="${x(i)}" cy="${yk(h.k)}" r="4.5" class="pk"><title>${lab}</title></circle>`});
  s+=`<text x="${pl}" y="${Ht-8}" class="ax">oldest</text><text x="${W-pr}" y="${Ht-8}" text-anchor="end" class="ax">latest</text></svg>`;
  return s+`<div class="clegend"><span><i class="sw-k"></i>${calc?'Pace (keys a minute)':'Speed (KPM)'}, left scale</span>${HA.length?`<span><i class="sw-a"></i>${calc?'Drills matched':'Accuracy'}, right scale</span>`:''}<span><i class="sw-g"></i>Your goal</span></div>`}
VIEWS.progress=()=>{showPad(false);setTarget(null);if(isCalc())return progressCalc();const L=levelOf(S.xp);const stars=['pad','calc'].reduce((a,l)=>a+Object.values(S.lessons[l]||{}).reduce((b,v)=>b+(v.s||0),0),0);
  setStage('You','Progress',`${L.name} · ${S.xp.toLocaleString('en-IN')} XP · ${S.layout==='calc'?'Simple calculator':'Computer number pad'} data`,'');
  const draw=()=>{arena.innerHTML=`<div class="prog">
   <div class="kpis" style="margin-top:0">${kpi(S.bestKpm||0,'best KPM')}${kpi(stars,'lesson stars')}${kpi(S.streak.best,'best streak (days)')}${kpi(S.hist.length,'sessions')}${kpi(Object.keys(S.badges).length+' / '+BADGES.length,'badges')}</div>
   <section class="card sc"><h2 id="hHeat">Key heatmap</h2><div class="seg seg2" role="group" aria-labelledby="hHeat"><button type="button" data-hm="speed" aria-pressed="${heatMode==='speed'}">Speed</button><button type="button" data-hm="err" aria-pressed="${heatMode==='err'}">Errors</button></div>
    <div class="heatwrap">${heatHTML()}<div class="hlegend"><p class="small">${heatMode==='speed'?'Average time from the previous key to this one.':'Share of presses meant for this key that went wrong.'}</p><ul>${(heatMode==='speed'?['under 250 ms','250–349 ms','350–449 ms','450–599 ms','600 ms or more']:['0%','under 2%','2–5%','5–10%','10% or more']).map((t,i)=>`<li><i class="hk h${i+1}"></i>${t}</li>`).join('')}</ul><p class="small muted">${weakKeys().length?'Weakest now: '+weakKeys().map(lbl).join(', ')+'. Lesson 15 drills them.':'Practise a few drills to fill the map.'}</p></div></div></section>
   <section class="card sc"><h2>History: last 30 sessions</h2>${chartHTML()}</section>
   <section class="card sc"><h2>Badges</h2><ul class="badges">${BADGES.map(([id,n,d])=>{const g=S.badges[id];return`<li class="${g?'got':''}"><span class="bi" aria-hidden="true">${g?'★':'☆'}</span><b>${n}</b><span>${d}</span>${badgeSide(id)}<span class="sr-only">${g?'earned':'not yet earned'}</span></li>`}).join('')}</ul></section></div>`;
   $$('[data-hm]').forEach(b=>b.onclick=()=>{heatMode=b.dataset.hm;draw();const f=$(`[data-hm=${heatMode}]`);f&&f.focus()})};draw();ctrl=null};


/* ================= Simple calculator: follow along (paced; nothing is sensed) ================= */
const TEMPOS=[30,45,60,80,100,120,150,180,200];
const isCalc=()=>S.layout==='calc';
const SHOW_KEYS=new Set(['enter','%','sqrt','gt','mrc']);
const stepT=(k,dir)=>dir>0?(TEMPOS.find(t=>t>k+.5)||Math.min(400,Math.round(k*1.1))):([...TEMPOS].reverse().find(t=>t<k-.5)||30);
const snapT=v=>TEMPOS.filter(t=>t<=v).pop()||30;
/* the remembered pace; a lesson not yet tried starts at min(its target, the pace used on the lesson before) */
function paceOf(key){if(S.tempo[key])return S.tempo[key];const m=/^L(\d+)$/.exec(key);if(m&&+m[1]>1){const prev=S.tempo['L'+(+m[1]-1)];if(prev)return snapT(Math.min(LESSONS[+m[1]-1].target,prev))}return 45}
const lcdPlain=t=>String(t).replace(/\.$/,'');
const strOf=it=>it.parts.map(p=>p.s).join('');
/* every follow-along item ends in = where it can, so there is a display to check */
function calcify(items){if(items.every(it=>!it.calc)){const out=[];for(let i=0;i<items.length;i+=3){const g=items.slice(i,i+3).map(strOf);out.push(sumItem(g,g.slice(1).map(()=>'+'),true))}return out}return items.map(it=>it.calc?it:sumItem([strOf(it)],[],true))}
/* read aloud, the way figures are dictated: "one lakh twenty-five thousand" */
const ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),TENS='  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const w2=n=>n<20?ONES[n]:TENS[Math.floor(n/10)]+(n%10?'-'+ONES[n%10]:'');
function inWords(n){if(n===0)return'zero';const p=[],cr=Math.floor(n/1e7),l=Math.floor(n%1e7/1e5),th=Math.floor(n%1e5/1e3),h=Math.floor(n%1e3/100),r=n%100;if(cr)p.push(inWords(cr)+' crore');if(l)p.push(w2(l)+' lakh');if(th)p.push(w2(th)+' thousand');if(h)p.push(ONES[h]+' hundred');if(r)p.push((p.length?'and ':'')+w2(r));return p.join(' ')}
function numWords(s){s=s.replace(/,/g,'');const [a,b]=s.split('.');let w=inWords(parseInt(a||'0',10));if(b!==undefined)w+=' point '+[...b].map(d=>ONES[+d]).join(' ');return w}
function figureWords(it){const out=[];let num='';const flush=()=>{if(num){out.push(numWords(num));num=''}};for(const p of it.parts){if(p.t?/^(\d|00|\.)$/.test(p.t):p.s===','){num+=p.t?p.s:'';continue}flush();if(p.t)out.push({'+':'plus','-':'minus','*':'times','/':'divided by',enter:'equals'}[p.t]||spoken(p.t))}flush();return out.join(' ')}
let voiceIN=null,sayT=0;
function cancelSpeech(){clearTimeout(sayT);try{const ss=window.speechSynthesis;if(ss&&ss.cancel)ss.cancel()}catch(e){}}
/* cancel, then speak on the next turn: some engines drop a speak() made straight after cancel() */
function say(text){cancelSpeech();sayT=setTimeout(()=>{try{const ss=window.speechSynthesis;if(!ss||typeof SpeechSynthesisUtterance==='undefined')return;const u=new SpeechSynthesisUtterance(text);if(!voiceIN&&ss.getVoices)voiceIN=(ss.getVoices()||[]).find(v=>/en[-_]IN/i.test(v.lang))||null;if(voiceIN)u.voice=voiceIN;u.lang='en-IN';u.rate=1.05;ss.speak(u)}catch(e){}},0)}
function sTick(){const a=actx();if(!a)return;const t=a.currentTime;const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=1500;env(g,t,0.001,0.045,0.03);o.connect(g).connect(a.destination);o.start(t);o.stop(t+0.05)}
const keycap=t=>`<span class="kc f-${FN[fingerOf(t)]}"><b>${esc(lbl(t))}</b><small>${fword(fingerOf(t))}</small></span>`;
const CD_CALC='Get ready: fingers on 4 5 6 of your calculator';
function rollHTML(o){return`<div class="card tape-card roll" id="tapeCard" role="region" aria-label="Follow-along drill"><div class="tape-top"><span id="tapeCount"></span><span class="grow"></span><span class="timer" id="timer"></span></div>
<div class="rollrow" aria-hidden="true"><div class="rollkey" id="rollKey"></div><div class="rollnext" id="rollNext"></div></div>
<div class="tape" id="tape" aria-hidden="true"><div class="track" id="track"></div></div><div class="rollhint" id="rollHint" role="status"></div>${o.gen?'':'<div class="bar"><i id="bar"></i></div>'}
<div class="rollctl"><button type="button" class="btn sq" id="rSlow"><span aria-hidden="true">−</span><span class="lw"> Slower</span></button><div class="tempo"><b id="rollTempo"></b><span class="cap">pace (keys a minute while keying)</span><span class="act" id="rollAct"></span></div><button type="button" class="btn sq" id="rFast"><span aria-hidden="true">+</span><span class="lw"> Faster</span></button><button type="button" class="btn primary grow" id="rPause">${o.ladder?'I can’t keep up':'Pause'}</button><button type="button" class="btn stop" id="rStop">Stop</button></div>
<div class="keys-hint kh">Space: ${o.ladder?'stop here':'pause'} · ← →: slower, faster · Esc: stop</div></div>`}
/* o: {items|gen, tempo, ladder, noEmu, label, onTempo, onFinish} */
function makeRoll(o){
  const R={roll:true,typing:false,ladder:!!o.ladder,items:o.items?o.items.slice():[],i:0,j:-1,tempo:o.tempo,keys:0,t0:0,pMs:0,pAt:0,paused:false,done:false,counting:true,tm:0,iv:0,due:0,left:0,step:0,peak:0,atT:0,calcs:0,lastShow:'',minT:Infinity};
  arena.innerHTML=rollHTML(o);
  const track=$('#track'),tape=$('#tape');let itEls=[],chs=[];
  const ensure=()=>{if(o.gen)while(R.items.length-R.i<6)R.items.push(o.gen())};
  const build=()=>{ensure();track.innerHTML=R.items.map(itemHTML).join('');itEls=$$('.it',track);chs=itEls.map(e=>$$('.ch',e))};
  const extend=()=>{const from=itEls.length;ensure();if(R.items.length>from){track.insertAdjacentHTML('beforeend',R.items.slice(from).map((it,k)=>itemHTML(it,from+k)).join(''));const ne=$$('.it',track).slice(from);itEls.push(...ne);chs.push(...ne.map(e=>$$('.ch',e)))}};
  const pos=()=>{const it=itEls[R.i];if(!it)return;const c=(chs[R.i]||[])[Math.max(0,R.j)]||it;track.style.transform=`translate3d(${Math.round(tape.clientWidth*.38-(c.offsetLeft+c.offsetWidth/2))}px,0,0)`};
  const ms=()=>60000/R.tempo;
  const hint=m=>{const h=$('#rollHint');if(h)h.textContent=m};
  const elapsed=()=>R.t0?((R.done?R.endT:(R.paused?R.pAt:now()))-R.t0-R.pMs):0;
  R.elapsed=elapsed;R.actual=()=>{const e=elapsed();return R.keys>=10&&e>=3000?Math.round(R.keys/(e/60000)):null};
  const ui=()=>{const tm=$('#timer');if(tm)tm.textContent=R.t0?fmtTime(elapsed()):'';const tb=$('#rollTempo');if(tb)tb.textContent=Math.round(R.tempo);const a=R.actual(),ae=$('#rollAct');if(ae)ae.textContent=a?`actual: ${a} keys a minute`:'';rollStats(R)};
  function nextKeys(){const out=[];let i=R.i,j=R.j+1;while(out.length<3&&R.items[i]){const it=R.items[i];if(j<it.toks.length)out.push(it.toks[j++]);else{i++;j=0}}return out}
  function light(){const it=R.items[R.i],t=it.toks[R.j];
    itEls[R.i].classList.add('cur');chs[R.i].forEach((c,k)=>{c.classList.toggle('ok',k<R.j);c.classList.toggle('now',k===R.j)});
    setTarget(t);flashKey(t,'down',Math.min(160,ms()*.5));
    $('#rollKey').innerHTML=keycap(t);$('#rollNext').innerHTML=nextKeys().map(k=>`<span class="kn">${esc(lbl(k))}</span>`).join('');
    R.step++;tape.dataset.next=t;tape.dataset.step=R.step;pos();
    if(R.j===0){hint('');if(S.settings.speak==='figure')say(figureWords(it))}
    if(!o.noEmu){emuKey(t);if(SHOW_KEYS.has(t)){R.lastShow=lcdPlain(EMU.text());hint(`Your display should read: ${R.lastShow}`)}}
    if(S.settings.tick)sTick();
    if(S.settings.speak==='key')say(spoken(t))}
  function sched(d){clearTimeout(R.tm);R.due=now()+d;R.tm=setTimeout(step,d)}
  /* absolute beats: each key is due one beat after the last was due, so the pace does not drift */
  function beat(){clearTimeout(R.tm);R.due=Math.max(R.due+ms(),now());R.tm=setTimeout(step,R.due-now())}
  function cue(){const it=R.items[R.i];itEls[R.i].classList.add('cur');pos();setTarget(null);
    $('#rollKey').innerHTML='<span class="ready">Get ready</span>';$('#rollNext').innerHTML=it.toks.slice(0,3).map(k=>`<span class="kn">${esc(lbl(k))}</span>`).join('');
    const c=$('#tapeCount');if(c)c.textContent=o.gen?`${R.i} done`:`Item ${R.i+1} of ${R.items.length}`;
    if(S.settings.speak==='off')announce('Next: '+figureWords(it));else cancelSpeech()}
  function step(){if(R.paused||R.done)return;const it=R.items[R.i];if(!it){finish(false);return}
    if(R.j+1<it.toks.length){if(R.j===-1&&!o.noEmu)emuReset();R.j++;light();R.keys++;
      if(o.ladder){R.atT++;if(R.atT>=10){R.peak=Math.max(R.peak,Math.round(R.tempo));R.tempo=Math.min(400,Math.round(R.tempo*1.05));R.atT=0;ui()}}
      if(R.keys>10)R.minT=Math.min(R.minT,R.tempo);
      if(R.j===0)sched(ms());else beat();return}
    chs[R.i].forEach(c=>{c.classList.add('ok');c.classList.remove('now')});itEls[R.i].classList.remove('cur');itEls[R.i].classList.add('fin');if(it.calc)R.calcs++;
    const endsEq=it.toks[it.toks.length-1]==='enter'&&!o.noEmu;
    R.i++;R.j=-1;if(o.gen)extend();
    const bar=$('#bar');if(bar)bar.style.width=(R.i/R.items.length*100)+'%';
    if(R.i>=R.items.length){sched(endsEq?2200:600);return}
    cue();sched((endsEq?Math.max(1800,ms()*2):0)+Math.max(800,ms()*1.5))}
  function finish(stopped){if(R.done)return;R.done=true;R.endT=now();clearTimeout(R.tm);clearInterval(R.iv);clearTimeout(cdT);hideOvl();setTarget(null);cancelSpeech();
    ui();o.onFinish&&o.onFinish({keys:R.keys,ms:elapsed(),tempo:Math.round(R.tempo),held:Math.round(isFinite(R.minT)?R.minT:R.tempo),peak:R.peak,actual:R.actual(),calcs:R.calcs,items:R.i,stopped:!!stopped,start:o.tempo,show:R.lastShow})}
  R.pause=()=>{if(R.done||R.paused||R.counting)return;R.paused=true;R.pAt=now();R.left=Math.max(150,R.due-now());clearTimeout(R.tm);cancelSpeech();$('#rPause').textContent='Resume';hint('Paused: Space or Resume to carry on.');announce('Paused')};
  R.resume=()=>{if(!R.paused)return;R.paused=false;R.pMs+=now()-R.pAt;$('#rPause').textContent='Pause';hint('');announce('Resumed');sched(R.left)};
  R.space=()=>{if(R.counting)return;if(o.ladder)finish(true);else if(R.paused)R.resume();else R.pause()};
  R.tempoStep=dir=>{R.tempo=stepT(R.tempo,dir);R.atT=0;ui();if(o.onTempo)o.onTempo(R.tempo);announce(Math.round(R.tempo)+' keys a minute')};
  R.stopRoll=()=>{if(R.counting){R.counting=false}finish(true)};
  R.stop=()=>{R.done=true;clearTimeout(R.tm);clearInterval(R.iv);cancelSpeech()};
  R.repos=pos;
  const ctl=(id,f)=>{$(id).onclick=()=>{f();if(!R.done)focusArena()}};
  ctl('#rSlow',()=>R.tempoStep(-1));ctl('#rFast',()=>R.tempoStep(1));ctl('#rPause',()=>R.space());ctl('#rStop',()=>R.stopRoll());
  if(!o.noEmu)emuReset();
  build();ui();focusArena();
  countdown(()=>{if(R.done)return;R.counting=false;R.t0=now();R.iv=setInterval(ui,250);cue();sched(Math.max(800,ms()*1.5));if(document.hidden){if(o.ladder)finish(true);else R.pause()}},CD_CALC,o.ladder?null:anyDialog);
  return R}
/* the stats card while following along */
function rollStats(R){const set=(id,v)=>{const e=$(id);if(e)e.textContent=v};set('#sTempo',Math.round(R.tempo));set('#sKeys',R.keys);set('#sTime',fmtTime(R.elapsed?R.elapsed():0));const a=R.actual?R.actual():null;set('#sAct',a||'–')}
function calcTip(items){const n={};for(const it of items)for(const t of it.toks)if(!/^[456]$/.test(t))n[t]=(n[t]||0)+1;const top=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];
  const beat='Keep an even beat: press on the tick, not ahead of it, and look at the screen rather than your hand.';if(!top)return beat;const t=top[0];return`${beat} This drill leaned on ${lbl(t)}: use the ${fword(fingerOf(t))}; ${tipFor(t)}.`}
/* runs under 10 keys count for nothing: no XP, no best, no history */
function recordRoll(res,label,opts){opts=opts||{};if(res.keys<10)return'';S.calc.min=(S.calc.min||0)+res.ms/60000;S.xp+=Math.round(res.keys/2)+(opts.bonus||0);
  S.hist.push({d:Date.now(),k:res.held||res.tempo,a:opts.a==null?-1:opts.a,l:'calc',w:label});if(S.hist.length>120)S.hist=S.hist.slice(-120);
  if(!res.stopped)S.calc.best=Math.max(S.calc.best||0,res.held||res.tempo);bumpStreak();const tip=opts.tip||'';if(tip)S.lastTip=tip;save();renderStats();checkBadges({kpm:0,correct:0,acc:0},opts);return tip}
/* timers that freeze while the page is hidden */
const tickVisible=f=>()=>{if(!document.hidden)f()};
/* "Did your display match?": Y, N, Enter (yes), the big buttons, or skipped after 10 seconds; never blocks */
let scT=0;
function selfCheck(o,done){clearCtrl();let left=10,fin=false;
  arena.innerHTML=`<div class="card panel selfcheck">${o.eyebrow?`<div class="eyebrow">${esc(o.eyebrow)}</div>`:''}${o.show?`<div class="should">Your display should read <b>${esc(o.show)}</b></div>`:''}<h2 tabindex="-1" id="resH">${o.show?'Did it?':'Did your display match?'}</h2><p>${esc(o.sub||'')}</p><div class="yn"><button type="button" class="btn primary" id="scY">Yes <kbd>Y</kbd></button><button type="button" class="btn" id="scN">No <kbd>N</kbd></button></div><div class="keys-hint" id="scLeft" aria-hidden="true">Carrying on in 10 s</div></div>`;
  const end=v=>{if(fin)return;fin=true;clearInterval(scT);if(v===true)S.calc.y=(S.calc.y||0)+1;else if(v===false)S.calc.n=(S.calc.n||0)+1;save();done(v)};
  $('#scY').onclick=()=>end(true);$('#scN').onclick=()=>end(false);focusArena();
  scT=setInterval(tickVisible(()=>{left--;const e=$('#scLeft');if(e)e.textContent=`Carrying on in ${left} s`;if(left<=0)end(null)}),1000);
  announce((o.show?`Your display should read ${o.show}. `:'')+'Did your display match? Press Y or N.');
  ctrl={roll:true,typing:false,answer:v=>end(v),onKey:t=>{if(t==='enter')end(true)},space:()=>end(null),stopRoll:()=>{fin=true;clearInterval(scT);o.onStop&&o.onStop()},stop:()=>{fin=true;clearInterval(scT)}}}
/* a 3-second "Next: …" interlude */
function interlude(title,sub,next,onStop){clearCtrl();let left=3,fin=false;const go2=()=>{if(fin)return;fin=true;clearInterval(tm);next()};const tm=setInterval(tickVisible(()=>{left--;const e=$('#ilLeft');if(e)e.textContent=left;if(left<=0)go2()}),1000);
  arena.innerHTML=`<div class="card panel interlude"><div class="eyebrow">Next</div><h2 tabindex="-1" id="resH">${esc(title)}</h2><p>${esc(sub||'')}</p><div class="bigscore" id="ilLeft" aria-hidden="true">3</div><div class="actions"><button type="button" class="btn" id="ilGo">Start now (Space)</button><button type="button" class="btn" id="ilStop">Stop (Esc)</button></div></div>`;
  $('#ilGo').onclick=go2;$('#ilStop').onclick=()=>{fin=true;clearInterval(tm);onStop&&onStop()};focusArena();announce('Next: '+title);
  ctrl={roll:true,typing:false,space:go2,stopRoll:()=>{fin=true;clearInterval(tm);onStop&&onStop()},stop:()=>{fin=true;clearInterval(tm)}}}
/* the start card: pace, speed-up, tick, read aloud and (for lessons) a hands-free session */
let handsMin=0;
function startCard(o){const pace=paceOf(o.key),st=S.settings;
  return`<div class="card panel startcard" style="text-align:left">${o.top||''}<p style="color:var(--fg);margin:0 0 6px">Keep your calculator in front of you. The screen lights each key and its finger and keeps rolling at your pace: nothing waits for a key press.</p>
  <fieldset class="pace"><legend>Starting pace, keys a minute while keying</legend>${TEMPOS.map(t=>`<label><input type="radio" name="pace" value="${t}"${t===snapT(pace)?' checked':''}><span>${t}</span></label>`).join('')}</fieldset>
  <div class="opts">${o.noUp?'':`<label><input type="checkbox" class="sw" id="oUp"${st.autoUp?' checked':''}> Auto speed-up</label>`}<label><input type="checkbox" class="sw" id="oTick"${st.tick?' checked':''}> Metronome tick</label>
  <label>Read aloud <select id="oSpeak"><option value="off">Off</option><option value="figure"${st.speak==='figure'?' selected':''}>By figure</option><option value="key"${st.speak==='key'?' selected':''}>By key</option></select></label>
  ${o.hands?`<label>Hands-free session <select id="oHands"><option value="0">Off</option>${[5,10,15].map(m=>`<option value="${m}">${m} minutes</option>`).join('')}</select></label>`:''}</div>
  <div class="actions" style="justify-content:flex-start"><button type="button" class="btn primary big" id="bStart">${esc(o.label||'Start')}</button>${o.extra||''}</div><div class="keys-hint kh">Enter: start · then Space pauses, ← → change the pace, Esc stops</div></div>`}
function wireStart(key,start){handsMin=0;$$('input[name=pace]').forEach(r=>r.onchange=()=>{S.tempo[key]=+r.value;save()});const ch=(id,k)=>{const e=$(id);if(e)e.onchange=()=>{S.settings[k]=e.checked;save()}};ch('#oUp','autoUp');ch('#oTick','tick');
  const sp=$('#oSpeak');if(sp)sp.onchange=()=>{S.settings.speak=sp.value;save();if(sp.value!=='off')say(sp.value==='figure'?'one lakh twenty-five thousand':'four, five, six')};const hs=$('#oHands');if(hs)hs.onchange=()=>{handsMin=+hs.value};
  const go1=()=>{actx();const r=$('input[name=pace]:checked');start(r?+r.value:snapT(paceOf(key)))};$('#bStart').onclick=go1;$('#bStart').focus();ctrl={typing:false,onKey:t=>{if(t==='enter')go1()}}}
/* ---------- follow-along lessons ---------- */
let SESS=null;
function rollLessonIntro(n){const L=LESSONS[n-1];const p=(S.lessons.calc||{})[n];renderStats();
  setStage(`Lesson ${n} of 14 · follow along`,L.name,`${L.what} · target ${L.target} keys a minute`,'');
  arena.innerHTML=startCard({key:'L'+n,hands:true,label:'Start the lesson',top:p?`<p class="small muted" style="margin:0 0 8px">Best so far: ${starTxt(p.s||0)} · ${Math.round(p.k||0)} keys a minute</p>`:''});
  wireStart('L'+n,pace=>{SESS=handsMin?{until:now()+handsMin*60000,t0:now(),drills:0}:null;runLesson(n,pace)})}
function runLesson(n,pace){const L=LESSONS[n-1];rnd=Math.random;view={name:'lesson',arg:n};renderSide();renderStats();playRoll({L,n,drills:L.gen().map(calcify),k:0,res:[],ans:[],tempo:pace})}
function playRoll(run){const L=run.L;setStage(`Lesson ${run.n} of 14 · follow along${SESS?' · hands-free':''}`,L.name,`Drill ${run.k+1} of ${run.drills.length} · target ${L.target} keys a minute`,'');
  ctrl=makeRoll({items:run.drills[run.k],tempo:run.tempo,label:L.name,onTempo:t=>{S.tempo['L'+run.n]=t;save()},onFinish:res=>{run.res.push(res);
    if(res.stopped){rollResult(run,true);return}
    if(SESS)SESS.drills++;
    selfCheck({eyebrow:`Drill ${run.k+1} of ${run.drills.length} done`,show:res.show,sub:`${res.keys} keys at a pace of ${res.tempo}${res.actual?` (actual ${res.actual})`:''} keys a minute.`,onStop:()=>rollResult(run,true)},ans=>{run.ans.push(ans);
      recordRoll(res,`Lesson ${run.n}`,{a:ans==null?null:(ans?100:0),tip:calcTip(run.drills[run.k])});
      if(SESS&&now()>=SESS.until){rollResult(run,run.k<run.drills.length-1);return}
      if(run.k<run.drills.length-1){if(S.settings.autoUp&&res.held<L.target)run.tempo=Math.min(L.target,Math.round(res.held*1.05));else run.tempo=res.held;run.k++;
        interlude(`Drill ${run.k+1} of ${run.drills.length}`,`${L.name} at ${run.tempo} keys a minute`,()=>playRoll(run),()=>rollResult(run,true))}
      else rollResult(run,false)})}})}
function rollResult(run,stopped){clearCtrl();const L=run.L,n=run.n,len=run.drills.length;const done=!stopped&&run.res.length===len&&run.res.every(r=>!r.stopped);const last=run.res[run.res.length-1]||{tempo:run.tempo,keys:0};
  const keys=run.res.reduce((a,r)=>a+r.keys,0);
  const yes=run.ans.filter(a=>a===true).length,no=run.ans.filter(a=>a===false).length,asked=yes+no;
  const held=Math.min(...run.res.map(r=>r.held||r.tempo));const s=!done?0:held<L.target||no?1:yes===len?3:2;
  let ns=0;
  if(keys>0){const LS=S.lessons.calc;const prev=LS[n]||{s:0,k:0,a:-1};ns=Math.max(0,s-prev.s);LS[n]={s:Math.max(prev.s,s),k:Math.max(prev.k,done?held:0),a:asked?Math.round(yes/asked*100):prev.a,at:Date.now()};if(done)S.tempo['L'+n]=last.tempo;S.xp+=ns*20;save()}
  renderSide();renderStats();checkBadges({kpm:0,correct:0,acc:0},{});
  const next=n<14&&unlocked(n+1)?n+1:n;
  if(SESS&&!stopped&&now()<SESS.until){interlude(`Lesson ${next}: ${LESSONS[next-1].name}`,`Hands-free session · ${Math.max(1,Math.round((SESS.until-now())/60000))} min left`,()=>runLesson(next,paceOf('L'+next)),()=>{SESS=null;go('lesson',n)});return}
  const sess=SESS;SESS=null;
  const head=sess?`Hands-free session done: ${Math.max(1,Math.round((now()-sess.t0)/60000))} minutes, ${sess.drills} drill${sess.drills===1?'':'s'}`:stopped?'Stopped':s===3?'Perfect lesson':s===2?'Lesson complete at the target pace':s===1?'Lesson complete':'Not finished';
  const need=s===3?'Full marks.':s===2?'★★★ needs every display to match at the target pace: answer Y after each drill.':done?`★★ needs ${L.target} keys a minute with no “No” answers.`:'Finish every drill for a star.';
  arena.innerHTML=`<div class="card panel" id="resCard"><div class="eyebrow">Lesson ${n} · ${esc(L.name)} · follow along</div><h2 tabindex="-1" id="resH">${esc(head)}</h2>${starRow(s)}<p>${need}${ns?` · +${ns*20} XP for new stars`:''}</p>
   <div class="kpis">${kpi(isFinite(held)?held:last.tempo,'pace held (keys a minute)')}${kpi(keys,'keys followed')}${kpi(asked?`${yes} of ${asked}`:'–','drills matched')}${kpi(fmtTime(run.res.reduce((a,r)=>a+r.ms,0)),'time')}</div>
   <div class="tip">${ICON.bulb}<span>${esc(calcTip(run.drills.flat()))}</span></div>
   <div class="actions">${next!==n&&done?`<button class="btn primary" id="bNext">Next: Lesson ${next}</button>`:''}<button class="btn${next!==n&&done?'':' primary'}" id="bRetry">${ICON.redo}Again</button></div><div class="keys-hint">Enter: ${next!==n&&done?'next lesson':'again'}</div></div>`;
  const nx=()=>go('lesson',next),ag=()=>go('lesson',n);const bn=$('#bNext');if(bn)bn.onclick=nx;$('#bRetry').onclick=ag;(bn||$('#bRetry')).focus();
  ctrl={typing:false,at:now(),onKey:t=>{if(now()-ctrl.at<600)return;if(t==='enter')(bn?nx:ag)()}};
  if(s===3)confetti();else if(s)sChime(true)}
/* ---------- follow-along techniques ---------- */
function rollTechIntro(T,k){const ex=runSeq(T.ex);const note=/pct|rec/.test(T.id)?'<p class="small" style="margin:8px 0 0"><b>Models differ</b> on this one: try it on your own calculator and compare.</p>':'';
  setStage(`Technique ${k+1} of ${TECH.length} · ${T.area}`,T.name,'Watch the worked sequence, then follow it and 5 practice sums on your own calculator.','');
  arena.innerHTML=startCard({key:'T:'+T.id,label:'Start',noUp:true,top:`<p style="color:var(--fg);margin:0">${esc(T.why)}</p>${note}<h2 style="font-size:1rem;margin-top:14px">Worked sequence</h2><div class="worked">${capsHTML(T.ex)} <span class="muted small">display</span> <b class="lcdmini">${esc(ex.text())}</b></div>`,extra:'<button class="btn" id="bShow">Show me on the calculator</button>'});
  $('#bShow').onclick=()=>demo(T.ex);
  wireStart('T:'+T.id,pace=>{clearTimeout(demoT);rnd=Math.random;const items=[techItem(T.ex),...Array.from({length:5},()=>techItem(T.gen()))];
    setStage(`Technique ${k+1} of ${TECH.length} · ${T.area}`,T.name,'Follow each key on your calculator; the expected display shows after each result key.','');
    ctrl=makeRoll({items,tempo:pace,label:T.name,onTempo:t=>{S.tempo['T:'+T.id]=t;save()},onFinish:res=>{if(res.stopped){go('tech',T.id);return}
      selfCheck({eyebrow:'Technique done',show:res.show,sub:`6 sequences at a pace of ${res.tempo} keys a minute.`,onStop:()=>go('tech',T.id)},ans=>{const prev=S.tech[T.id]||{};S.tech[T.id]={done:true,k:Math.max(prev.k||0,res.held),a:ans==null?(prev.a||0):ans?100:0};
        recordRoll(res,T.name,{a:ans==null?null:(ans?100:0),tip:calcTip(items)});const nx=TECH[k+1];
        gameDone({eyebrow:'Technique done',title:T.name,big:`${res.tempo} <small>keys a minute</small>`,sub:nx?`Next: ${nx.name}`:'Every technique followed.',kpis:''});view={name:'tech',arg:T.id}})}})})}
/* ---------- follow-along games ---------- */
function gameIntro(title,sub,key,start,o){setStage('Game · follow along',title,sub,'');arena.innerHTML=startCard(Object.assign({key,label:'Start'},o||{}));wireStart(key,start)}
function rollLedger(){gameIntro('Ledger dictation','Figures are shown, and read aloud if you choose, at your pace. Add them on your own calculator; the true total comes at the end.','ledger',pace=>{rnd=Math.random;
  const figs=Array.from({length:8},()=>dg(ri(3,5))+'.'+pick(['00','00','50','25','75',String(ri(10,99))]));const truth=figs.reduce((a,f)=>a+parseFloat(f),0);
  const items=figs.map((f,i)=>mk([...numParts(inGroup(f.split('.')[0])+'.'+f.split('.')[1],false),{t:null,s:' '},P(i<7?'+':'enter',i<7?'+':'=',true)],{calc:true}));
  ctrl=makeRoll({items,tempo:pace,noEmu:true,label:'Ledger dictation',onTempo:t=>{S.tempo.ledger=t;save()},onFinish:res=>{if(res.stopped){go('ledger');return}
    const show=lcdPlain(fit(truth).s);selfCheck({eyebrow:'All 8 figures dictated',show,sub:'Compare it with the total on your calculator.',onStop:()=>go('ledger')},ans=>{if(ans)S.ledgerRight=(S.ledgerRight||0)+1;recordRoll(res,'Ledger dictation',{a:ans==null?null:ans?100:0,bonus:ans?40:0});
      gameDone({eyebrow:ans?'Total agrees':ans===false?'Total does not agree':'Total shown',title:`Total ${show}`,big:`${res.tempo} <small>keys a minute</small>`,sub:`Totals right so far: ${S.ledgerRight}.`,kpis:''});view={name:'ledger'}})}})},{noUp:true})}
function rollLadder(){gameIntro('Tempo ladder','An endless roll that speeds up every 10 keys. Press Space or tap “I can’t keep up” when you fall behind: the fastest pace you kept up for 10 keys is your score.','ladder',pace=>{rnd=Math.random;
  ctrl=makeRoll({gen:()=>{const it=mixItem();return it.calc?it:sumItem([strOf(it)],[],true)},ladder:true,tempo:pace,label:'Tempo ladder',onFinish:res=>{
    if(!res.peak){gameDone({eyebrow:'Ladder',title:'Too short to score',sub:'Follow at least 10 keys at a pace for it to count.',kpis:''});view={name:'ladder'};return}
    const nb=res.peak>(S.calc.ladder||0);S.calc.ladder=Math.max(S.calc.ladder||0,res.peak);
    recordRoll(Object.assign({},res,{tempo:res.peak,held:res.peak,stopped:false}),'Tempo ladder',{bonus:Math.round(res.peak/5)});gameDone({eyebrow:'Ladder climbed',title:`${res.peak} keys a minute`,big:`${res.peak} <small>keys a minute</small>`,sub:`${nb?'New best. ':''}Best ${S.calc.ladder} · ${res.keys} keys followed.`,kpis:'',party:nb});view={name:'ladder'}}})},{noUp:true})}
function rollEcho(){const eb=(S.games.echoCalc||{}).best;gameIntro('Flash and key','A number flashes for a moment. Key it on your calculator from memory, then check the answer. Ten rounds, growing by a digit every two.'+(eb?` Your best: ${eb} digits.`:''),'echo',pace=>{rnd=Math.random;
  arena.innerHTML=`<div class="card game" role="region" aria-label="Flash and key"><div class="ghead"><span id="gLvl"></span><span class="grow"></span><span id="gScore"></span></div><div class="echo" id="echo" aria-live="polite"></div><div class="rollhint" id="rollHint" role="status"></div><div class="rollctl"><button type="button" class="btn primary grow" id="rPause">Pause</button><button type="button" class="btn stop" id="rStop">Stop</button></div></div>`;
  const E={r:0,len:3,tm:0,paused:false,done:false,counting:true,t0:now(),keys:0,due:0,left:0};let phase=null;
  const later=(f,d)=>{phase=f;clearTimeout(E.tm);E.due=now()+d;E.tm=setTimeout(()=>{if(!E.paused&&!E.done)f()},d)};
  const end=stopped=>{if(E.done)return;E.done=true;clearTimeout(E.tm);clearTimeout(cdT);hideOvl();cancelSpeech();if(stopped){go('echo');return}const res={keys:E.keys,ms:now()-E.t0,tempo:pace,peak:pace,stopped:false};
    selfCheck({eyebrow:`${E.r} numbers flashed`,sub:'Did your display show each number?',onStop:()=>go('echo')},ans=>{const g=S.games.echoCalc=S.games.echoCalc||{};if(ans)g.best=Math.max(g.best||0,E.len);recordRoll(res,'Flash and key',{a:ans==null?null:ans?100:0});gameDone({title:`Up to ${E.len} digits`,big:`${E.r} <small>rounds</small>`,sub:ans?'All matched.':'Keep going: memory grows with practice.',kpis:''});view={name:'echo'}})};
  const round=()=>{E.counting=false;if(E.r>=10)return end(false);E.r++;if(E.r>1&&E.r%2===1)E.len++;E.n=dg(E.len);E.keys+=E.len;$('#gLvl').textContent=`Round ${E.r} of 10`;$('#gScore').textContent=`${E.len} digits`;const ec=$('#echo');ec.textContent=E.n;ec.className='echo flash';$('#rollHint').textContent='';if(S.settings.speak!=='off')say(numWords(E.n));
    later(()=>{ec.textContent='•'.repeat(E.len);ec.className='echo hidden';$('#rollHint').textContent='Key it now';later(()=>{ec.textContent=E.n;ec.className='echo good';$('#rollHint').textContent=`Your display should read: ${E.n}`;later(round,1600)},E.len*60000/pace+1200)},700+E.len*160)};
  const pause=()=>{if(E.done||E.counting)return;if(E.paused){E.paused=false;$('#rPause').textContent='Pause';later(phase,E.left)}else{E.paused=true;E.left=Math.max(300,E.due-now());clearTimeout(E.tm);cancelSpeech();$('#rPause').textContent='Resume'}};
  $('#rPause').onclick=()=>{pause();focusArena()};$('#rStop').onclick=()=>end(true);focusArena();
  ctrl={roll:true,typing:false,space:pause,tempoStep:()=>{},stopRoll:()=>end(true),stop:()=>{E.done=true;clearTimeout(E.tm);cancelSpeech()},pause:()=>{if(!E.paused)pause()},get paused(){return E.paused},get done(){return E.done}};
  countdown(round,CD_CALC)},{noUp:true})}
function rollDaily(){const d=today();const done=S.daily[d];gameIntro('Daily Challenge',done?`Today’s score is in: ${done.score}. Further runs are practice.`:'The same follow-along set for everyone today. Your first complete run is your daily score.','daily',pace=>{rnd=mulberry(hashStr('kcc'+d));const items=Array.from({length:10},()=>{const it=mixItem();return it.calc?it:sumItem([strOf(it)],[],true)});rnd=Math.random;
  ctrl=makeRoll({items,tempo:pace,label:'Daily challenge',onFinish:res=>{if(res.stopped){go('daily');return}selfCheck({eyebrow:'Daily challenge done',show:res.show,sub:`${res.keys} keys at a pace of ${res.tempo} keys a minute.`,onStop:()=>go('daily')},ans=>{const score=res.held+(ans?20:0);let first=false;if(!S.daily[d]&&res.keys>=10){S.daily[d]={score,k:res.held,a:ans?100:0};first=true}
    recordRoll(res,'Daily Challenge',{a:ans==null?null:ans?100:0,bonus:first?50:0});gameDone({eyebrow:first?'Daily score saved':'Practice run',title:`${score} points`,big:`${score}`,sub:'Score is the pace you finished at, plus 20 if your displays matched.',kpis:''});view={name:'daily'}})}})},{noUp:true})}
function padOnlyCard(name){setStage('Game',name,'This game checks every key, so it needs the Computer number pad.','');showPad(false);arena.innerHTML=`<div class="card panel"><h2>Number pad only</h2><p>Switch to the Computer number pad to play ${esc(name)}.</p><div class="actions"><button class="btn primary" id="bSw">Switch to the Computer number pad</button></div></div>`;$('#bSw').onclick=()=>setLayout('pad')}
function progressCalc(){const L=levelOf(S.xp);const t=(S.calc.y||0)+(S.calc.n||0);setStage('You','Progress',`${L.name} · ${S.xp.toLocaleString('en-IN')} XP · Simple calculator, follow along`,'');
  const rows=LESSONS.slice(0,14).map(l=>{const v=S.lessons.calc[l.n];return`<tr><th scope="row">${l.n}. ${esc(l.name)}</th><td>${v?Math.round(v.k)+' keys a minute':'–'}</td><td>${l.target}</td><td>${v&&v.a>=0?v.a+'%':'–'}</td><td><span class="sr-only">${v?v.s:0} of 3 stars</span>${starTxt(v?v.s:0)}</td></tr>`}).join('');
  arena.innerHTML=`<div class="prog"><div class="kpis" style="margin-top:0">${kpi(Math.round(S.calc.best||0),'best pace (keys a minute)')}${kpi(Math.round(S.calc.min||0),'minutes practised')}${kpi(t?Math.round(S.calc.y/t*100)+'%':'–','drills matched')}${kpi(S.streak.n,'day streak')}${kpi(Math.round(S.calc.ladder||0),'tempo ladder best')}${kpi((S.games.echoCalc||{}).best||0,'flash and key best (digits)')}</div>
  <section class="card sc"><h2>Pace reached per lesson</h2><div style="overflow-x:auto"><table><thead><tr><th scope="col">Lesson</th><th scope="col">Pace reached</th><th scope="col">Target</th><th scope="col">Drills matched</th><th scope="col">Stars</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small muted">The calculator side has no key timings, so the key heatmap is for the Computer number pad only.</p></section>
  <section class="card sc"><h2>History: last 30 sessions</h2>${chartHTML()}</section>
  <section class="card sc"><h2>Badges</h2><ul class="badges">${BADGES.map(([id,n,d])=>{const g=S.badges[id];return`<li class="${g?'got':''}"><span class="bi" aria-hidden="true">${g?'★':'☆'}</span><b>${n}</b><span>${d}</span>${badgeSide(id)}<span class="sr-only">${g?'earned':'not yet earned'}</span></li>`}).join('')}</ul></section></div>`;ctrl=null}
/* ================= boot ================= */
function renderAll(){renderPad();renderSide();renderStats();renderHelp();soundBtn();go(view.name||'lesson',view.arg)}
window.addEventListener('resize',()=>{if(ctrl&&ctrl.repos)ctrl.repos()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ctrl&&ctrl.typing&&ctrl.started&&!ctrl.paused&&ctrl.pause)ctrl.pause();if(ctrl&&ctrl.roll&&!ctrl.done){if(ctrl.ladder){if(!ctrl.counting)ctrl.stopRoll()}else if(!ctrl.paused&&ctrl.pause)ctrl.pause()}save()}});
applyTheme();
try{renderPad();renderSide();renderStats();renderHelp();soundBtn();go('lesson',firstOpen());if(loadFailed)throw 0}
catch(e){S=DEF();S.onboarded=true;save();applyTheme();renderPad();renderSide();renderStats();renderHelp();soundBtn();go('lesson',1);setTimeout(()=>toast('Saved progress could not be read and was reset'),300)}
if(!S.onboarded)onboard();
if(/[?&]selftest\b/.test(location.search))selfTest();
})();
