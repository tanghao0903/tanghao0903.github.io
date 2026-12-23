/* Christmas 2026 · shared pieces: the calendar data, the clock, storage, sound, and the list of hidden surprises.
   Load order: core.js, scene.js, glass.js, page.js. Everything hangs off window.XMAS. */
(function(){
'use strict';
const X=window.XMAS={scene:null,glass:{wave:function(){},ok:false}};   /* the canvases fill these in; the page works without them */
const Q=new URLSearchParams(location.search);
X.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
X.touch=matchMedia('(pointer: coarse)').matches;
X.clamp=(v,a,b)=>v<a?a:v>b?b:v;
X.smooth=(a,b,v)=>{const x=X.clamp((v-a)/(b-a),0,1);return x*x*(3-2*x)};
X.mix=(a,b,t)=>a+(b-a)*t;
X.rng=function(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
X.$=id=>document.getElementById(id);
X.say=function(t){const l=X.$('live');if(l)l.textContent=t};
X.esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
X.store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

/* a font for drawing on a canvas. The font stylesheet arrives on its own time, so wait for it first:
   asking earlier resolves at once with nothing. Never resolves if the fonts can't be reached. */
const sheet=X.$('webfonts'),sheetIn=new Promise(function(r){if(!sheet||sheet.media!=='print')r();else sheet.addEventListener('load',()=>r())});
X.font=(spec,text)=>sheetIn.then(()=>document.fonts.load(spec,text));

/* ---------- clock ----------
   ?day=2026-12-24 or ?day=2026-12-24T23:59:50 previews the page at that moment; the clock keeps running from there. */
const day0=(function(){const m=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d))?)?$/.exec(Q.get('day')||'');
  return m?+new Date(+m[1],m[2]-1,+m[3],m[4]===undefined?12:+m[4],+(m[5]||0),+(m[6]||0)):null})(),t0=Date.now();
X.now=()=>new Date(day0===null?Date.now():day0+(Date.now()-t0));

/* ---------- 2026, one cell per day ----------
   MILESTONES holds real launch dates only; add new launches here. */
const YEAR=X.YEAR=2026;
X.EVE=new Date(YEAR,11,24);X.XMAS=new Date(YEAR,11,25);X.NEWYEAR=new Date(YEAR+1,0,1);
X.MILESTONES=[
  {date:'2026-02-16',label:'马年新春祝福页',url:null},
  {date:'2026-03-07',label:'Nazario 量化骨架',url:'/Nazario/'},
  {date:'2026-10-24',label:'学术军备竞赛看板',url:'/league-view/'},
  {date:'2026-10-31',label:'个人域名启用',url:'/'},
  {date:'2026-11-01',label:'主站与有机模拟器',url:'/projects/'},
  {date:'2026-11-26',label:'清宫诡事录 Demo',url:'/qinggong/'},
  {date:'2026-12-19',label:'Studio 网页服务',url:'/studio/'},
  {date:'2026-12-23',label:'你正在看的圣诞页',url:null}
];
X.doy=s=>Math.round((new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))-new Date(YEAR,0,1))/864e5);
X.today=function(){const n=X.now();return X.clamp(Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(YEAR,0,1))/864e5),-1,364)};
X.TODAY=X.today();
X.MILE={};X.MILESTONES.forEach(function(m){X.MILE[X.doy(m.date)]=m});
X.launched=()=>X.MILESTONES.filter(m=>X.doy(m.date)<=X.TODAY);
X.dayName=function(d){const t=new Date(YEAR,0,1+d);return(t.getMonth()+1)+' 月 '+t.getDate()+' 日'};
/* four tiers of odd-width rows plus a 3-wide trunk = 365 cells, filled bottom-up: Jan 1 is the trunk, Dec 31 the tip */
const ROWS=[1,3,5,7,9,5,7,9,11,13,15,9,11,13,15,17,19,21,13,15,17,19,21,23,25,27,3,3,3,3,3];
X.CELLS=(function(){const out=[];let d=0;for(let r=ROWS.length-1;r>=0;r--){const w=ROWS[r];for(let k=0;k<w;k++)out.push({col:(27-w)/2+k,row:r,d:d++,trunk:r>=26})}return out})();
X.DEC25=358;
X.kind=function(c){if(c.d>X.TODAY)return'future';if(X.MILE[c.d])return'mile';if(c.d===X.TODAY)return'today';return c.trunk?'trunk':'day'};

/* ---------- hidden surprises ---------- */
X.SURPRISES=[
  {id:'meteor',name:'流星雨',hint:'点一下树顶的那颗星。'},
  {id:'shapes',name:'千变万化',hint:'开头的按钮，一直按到它变回树。'},
  {id:'blizzard',name:'暴风雪',hint:X.touch?'按住开头那棵树，左右使劲甩一下。':'拖住开头那棵树使劲甩，或者直接在键盘上打 snow。'},
  {id:'day25',name:'12.25',hint:'365 格里，找到 12 月 25 日，点它。'},
  {id:'music',name:'八音盒',hint:'顶上有个声音开关。'},
  {id:'melt',name:'融化',hint:'按住那棵玻璃树，别松手。'},
  {id:'frost',name:'新年签',hint:'拆开礼物，把霜擦掉。'},
  {id:'light',name:'寄一束光',hint:'写一个名字，点亮它。'}
];
const found=new Set((X.store.get('xmasFound')||'').split(',').filter(id=>X.SURPRISES.some(s=>s.id===id)));
X.found=found;
const subs={};
X.on=function(n,f){(subs[n]=subs[n]||[]).push(f)};
X.emit=function(n,v){(subs[n]||[]).forEach(f=>f(v))};
X.find=function(id){if(found.has(id))return;found.add(id);X.store.set('xmasFound',[...found].join(','));X.emit('found',X.SURPRISES.find(s=>s.id===id))};

/* ---------- sound: a synthesised music box. Off until the visitor turns it on ----------
   The tune is Silent Night (1818, public domain): [midi note, beats], three beats to a bar. */
const TUNE=[[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],
  [69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],
  [74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],[72,1.5],[67,.5],[64,1],[67,1.5],[65,.5],[62,1],[60,6]];
const C=[48,55,64],F=[53,60,69],G=[43,55,62],BARS=[C,C,C,C,G,G,C,C,F,F,C,C,F,F,C,C,G,G,C,C,C,G,C,C],BEAT=.64;
let ac=null,bus=null,timer=0,next=0,step=0,events=null;
function build(){
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;
  ac=new A();const master=ac.createGain();master.gain.value=.5;
  const comp=ac.createDynamicsCompressor();master.connect(comp);comp.connect(ac.destination);
  const len=ac.sampleRate*2.8,ir=ac.createBuffer(2,len,ac.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
  const rev=ac.createConvolver();rev.buffer=ir;const wet=ac.createGain();wet.gain.value=.42;
  bus=ac.createGain();bus.connect(master);bus.connect(rev);rev.connect(wet);wet.connect(master);
  events=[];let t=0;TUNE.forEach(function(n){events.push([t,n[0]+12,.2]);t+=n[1]});
  BARS.forEach(function(c,b){c.forEach(function(m,k){events.push([b*3+k,m+12,.06])})});
  events.sort((a,b)=>a[0]-b[0]);return true;
}
/* one plucked tine: a sine plus two inharmonic partials that die away quickly */
function tine(midi,when,vol){
  const f=440*Math.pow(2,(midi-69)/12);
  [[1,1,2.4],[2.76,.32,.7],[5.4,.12,.28]].forEach(function(p){
    const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*p[0];
    g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol*p[1],when+.004);g.gain.exponentialRampToValueAtTime(.0001,when+p[2]);
    o.connect(g);g.connect(bus);o.start(when);o.stop(when+p[2]+.05)});
}
function schedule(){
  while(events&&next+events[step][0]*BEAT<ac.currentTime+.25){
    const e=events[step],at=Math.max(ac.currentTime,next+e[0]*BEAT);tine(e[1],at,e[2]);
    if(e[2]>.1)setTimeout(function(){X.emit('note',X.clamp((e[1]-72)/17,0,1))},Math.max(0,(at-ac.currentTime)*1000));
    if(++step>=events.length){step=0;next+=(BARS.length*3+3)*BEAT}
  }
}
X.sound={on:false,
  toggle:function(){
    if(!ac&&!build())return false;
    this.on=!this.on;
    if(this.on){ac.resume();next=ac.currentTime+.15;step=0;timer=setInterval(schedule,80);schedule();X.find('music')}
    else{clearInterval(timer);ac.suspend()}
    X.emit('sound',this.on);return this.on;
  },
  /* a single note for things you touch; silent unless the sound is on */
  ping:function(i){if(this.on&&ac)tine([72,74,76,79,81,84,86,88,91,93,96][((i%11)+11)%11],ac.currentTime+.01,.14)}
};
document.addEventListener('visibilitychange',function(){
  if(!X.sound.on||!ac)return;
  if(document.hidden){clearInterval(timer);ac.suspend()}else{ac.resume();timer=setInterval(schedule,80)}
});
})();
