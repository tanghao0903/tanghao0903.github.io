/* New Year 2027 · the home page from January 1, 2027 on: one sky, travelled downwards from midnight to the first morning.

   0 sky     one fixed canvas behind everything (sky.js); how far down the page is decides the hour, see HOURS
   1 hero    the 3D "2027" (hero.js) under fireworks, and the greeting going round the languages
   2 film    the camera flies through the 0; the screen that was a point of light in it becomes the film's window.
             To publish the film just add /2027/film.mp4 (optional: film.jpg poster, film.vtt subtitles). Any shape works.
             Until then the same window holds a still frame saying that it is being made.
   3 world   the sixty pictures of the last minute on one spiral that turns with the page
   4 works   the palace gate (清宫诡事录), then three works, each with a motion of its own
   5 year    365 days as the rays of the first sunrise
   6 end     the countdown to the next New Year

   Everything that moves with scrolling is a pure function of the scroll position (render()). One mover (move()) scrolls the
   page for the tour, for links and for finishing a shot the visitor has begun; any input takes over from it.
   The markup is visible by default; only enter() hides text for a moment, and a timer always brings it back. */
(function(){
'use strict';
const NY=window.NY,doc=document,root=doc.documentElement,{clamp,mix,smooth,C}=NY,{PI,sin,cos,abs,min,max,round,floor,sqrt,hypot,pow}=Math;
const DAY=864e5,YEAR=2027,JAN1=new Date(YEAR,0,1),FILM='/2027/film',N=NY.WORLD.length;
const ARROW='<svg class="h27-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5.5 19.5 12 13 18.5"/></svg>';

/* ---------- facts ---------- */
/* festivals (lunar dates per the Hong Kong Observatory) and the day a project turns one: month*100+day */
const NOTES={101:'元旦',205:'除夕',206:'春节',220:'元宵节',405:'清明',501:'劳动节',609:'端午',915:'中秋',1001:'国庆节',
  1024:'学术军备竞赛看板上线一周年',1031:'nazajtang.work 启用一周年',1126:'清宫诡事录 Demo 上线一周年',1219:'Studio 上线一周年',1225:'圣诞节'};
const FEASTS=[206,405,609,915,1001,1225],WEEK='日一二三四五六';
/* the colour of each month: once round the wheel, neighbours side by side */
const MONTHS=['#FF3B30','#FF5A1F','#FF8A00','#FFB300','#9CD323','#1FD17A','#0FC3E8','#2F6BFF','#5146F5','#8A3DFF','#D32BD0','#FF2E88'];
/* the hour of the sky at the places of the page (see marks()): 0 midnight ... 1 morning */
const HOURS={top:0,film:.27,filmOut:.31,worldIn:.38,worldOut:.47,gate:.52,gateOpen:.56,mol:.6,duel:.65,studio:.7,year:.83,end:1};

const HTML=`
<div class="h27-dusk" aria-hidden="true"></div>
<canvas class="h27-sky" aria-hidden="true"></canvas>
<main>
<div class="h27-shot">
  <span class="h27-anchor" id="film"></span>
  <div class="h27-pin">
    <div class="h27-night" aria-hidden="true"></div>
    <canvas class="h27-canvas" aria-hidden="true"></canvas>
    <header class="h27-hero">
      <div class="h27-bar" data-in="0">
        <h1 class="h27-me" lang="en">Naza Tang</h1>
        <nav aria-label="主导航"><a href="/projects/">项目</a><a href="/qinggong/">清宫诡事录</a><a href="/studio/" lang="en">Studio</a><a href="#film">影片</a></nav>
      </div>
      <div class="h27-hi"><p class="h27-sr"></p><div class="h27-hib" aria-hidden="true"></div></div>
      <div class="h27-slot" role="img" aria-label="2027"></div>
      <div class="h27-info">
        <p class="h27-date" data-in="1"><time></time><span></span></p>
        <button type="button" class="h27-fire" data-in="2">放一朵烟花</button>
        <a class="h27-down" href="#film" data-in="3">往下看${ARROW}</a>
      </div>
    </header>
    <section class="h27-film" tabindex="-1" aria-labelledby="h27-film-t">
      <canvas class="h27-glow" width="32" height="18" aria-hidden="true"></canvas>
      <div class="h27-win">
        <div class="h27-art" aria-hidden="true">${[10,9,8,7,6,5,4,3,2,1].map(n=>`<i style="background:${MONTHS[n+1]}"><img data-n="${n}" alt=""></i>`).join('')}</div>
      </div>
      <div class="h27-cap"><div><h2 id="h27-film-t">影片正在打开</h2><p><span>2026 年的回顾，和 2027 年的期待。</span></p></div></div>
    </section>
  </div>
</div>

<section class="h27-world" id="world" tabindex="-1" aria-labelledby="h27-world-t">
  <div class="h27-wpin">
    <h2 id="h27-world-t"><span>六十秒，</span><span>绕地球一圈</span></h2>
    <p class="h27-sr" id="h27-world-p">2026 年最后一分钟的六十张图。用左右方向键换一张，按回车放大。</p>
    <div class="h27-far"><ul class="h27-ring" aria-describedby="h27-world-p">${NY.WORLD.map((w,i)=>`<li><button type="button" tabindex="${i?-1:0}" aria-label="${w.n}，${w.at}，${w.name} ${w.word}"><img data-n="${w.n}" alt="" draggable="false"></button></li>`).join('')}</ul></div>
    <div class="h27-say" aria-hidden="true"><b></b><strong></strong><p><span></span><span></span></p></div>
  </div>
</section>

<section class="h27-works" id="works" tabindex="-1" aria-labelledby="h27-works-t">
  <h2 class="h27-sr" id="h27-works-t">作品</h2>
  <div class="h27-gate">
    <a class="h27-gpin" href="/qinggong/">
      <div class="h27-court"><img data-src="/qinggong/keyart.jpg" alt="雪夜里，一个提灯的人站在宫殿前" width="1920" height="1080" decoding="async"></div>
      <h3>清宫诡事录</h3>
      <div class="h27-court-p"><p>龙袍前夜，灰盒 Demo</p><p>顺治八年的雪夜，提灯巡夜、对照史书、写下判断。Windows 和 Mac 都能玩，免安装。</p><span class="h27-go">进入${ARROW}</span></div>
      <i class="h27-seam" aria-hidden="true"></i>
      <i class="h27-leaf" aria-hidden="true"><canvas></canvas><i></i></i><i class="h27-leaf" aria-hidden="true"><canvas></canvas><i></i></i>
    </a>
  </div>
  <a class="h27-mol" href="/organic-sim/">
    <h3><span>有机合成</span><span>机理模拟器</span></h3>
    <div class="h27-hex" aria-hidden="true"><div><img data-src="/studio/organic-sim.webp" alt="" width="1440" height="900" decoding="async"></div><svg viewBox="-100 -100 200 200"><path d="${hexPath(97)}"/></svg></div>
    <div class="h27-txt"><p>反应机理分步动画、物质库、分子拼搭和合成路线推荐。</p><span class="h27-go">打开${ARROW}</span></div>
  </a>
  <a class="h27-duel" href="/league-view/">
    <div class="h27-front" aria-hidden="true">${[0,1,2,3,4,5,6,7,8].map(()=>'<i><i></i><i></i></i>').join('')}</div>
    <h3><span>学术军备竞赛</span><small>冷战版</small></h3>
    <div class="h27-txt"><p>学习积分榜、学科比分和战报看板。</p><span class="h27-go">打开${ARROW}</span></div>
  </a>
  <a class="h27-studio" href="/studio/">
    <h3><span>网页</span><span>开发</span><span>服务</span></h3>
    <div class="h27-fan" aria-hidden="true"><img data-src="/christmas/og.jpg" alt="" decoding="async"><img data-src="/studio/qinggong.webp" alt="" decoding="async"><img data-src="/studio/organic-sim.webp" alt="" decoding="async"></div>
    <div class="h27-txt"><p>做落地页和互动工具，先定价，再看预览。</p><span class="h27-go">去 Studio${ARROW}</span></div>
  </a>
  <a class="h27-all" href="/projects/">全部项目${ARROW}</a>
</section>

<section class="h27-year" id="year" tabindex="-1" aria-labelledby="h27-year-t">
  <h2 class="h27-sr" id="h27-year-t">2027 年的 365 天</h2>
  <div class="h27-rays" role="slider" tabindex="0" aria-label="2027 年的每一天" aria-valuemin="1" aria-valuemax="365"><canvas aria-hidden="true"></canvas></div>
  <div class="h27-read" aria-hidden="true"><p class="h27-big"></p><p class="h27-sub"></p></div>
</section>
</main>

<section class="h27-end" id="end" tabindex="-1" aria-labelledby="h27-end-t">
  <h2 id="h27-end-t"></h2>
  <p class="h27-sr" id="h27-left"></p>
  <div class="h27-clock" aria-hidden="true"><p class="h27-d"><span></span><small>天</small></p><p class="h27-t"><span></span><i>:</i><span></span><i>:</i><span></span></p></div>
  <footer>
    <nav aria-label="页脚"><a href="#top">首页</a><a href="/projects/">项目</a><a href="/qinggong/">清宫诡事录</a><a href="/studio/" lang="en">Studio</a><a href="/christmas/">2026 圣诞页</a><a href="https://github.com/tanghao0903" lang="en">GitHub</a></nav>
    <small><span lang="en">© 2027 Naza Tang</span><span>倒数语音由 AI 合成</span><span>地球影像 NASA</span></small>
  </footer>
</section>

<button type="button" class="h27-tour" hidden><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="p" cx="22" cy="22" r="19" pathLength="100"/><path class="a" d="M17 14.5v15M27 14.5v15"/><path class="b" d="M18 14v16l12.5-8z"/></svg><span></span></button>
<div class="h27-view" role="dialog" aria-modal="true" aria-labelledby="h27-view-t" tabindex="-1" hidden>
  <div class="h27-vpic"><img alt=""></div>
  <div class="h27-vtxt"><b aria-hidden="true"></b><p class="h27-vword"></p><p class="h27-vat" id="h27-view-t"></p></div>
  <button type="button" data-v="-1" aria-label="上一张">${ARROW}</button><button type="button" data-v="1" aria-label="下一张">${ARROW}</button><button type="button" data-v="0" aria-label="关闭"><svg class="h27-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 5.5 13 13m0-13-13 13"/></svg></button>
</div>
<div class="h27-flash" hidden></div>`;
function hexPath(r){let s='';for(let i=0;i<6;i++){const a=i*PI/3-PI/2;s+=(i?'L':'M')+(cos(a)*r).toFixed(2)+' '+(sin(a)*r).toFixed(2)}return s+'z'}

/* ---------- state ---------- */
let el,$,$$,E={},still=NY.reduce,gl=false,skyGl=false,laid=false,shown=false,queued=false,live=false;
let W=0,H=0,PIN=0,TRAVEL=1,B={},Y={},hole={x:0,y:0,w:1,h:1},win={x:0,y:0,w:1,h:1},heroOn=false;
const call=(m,fn,...a)=>{try{return NY[m]&&NY[m][fn]?NY[m][fn](...a):undefined}catch(e){console.error(e)}};
const set=(e,k,v)=>{if(e['_'+k]!==v){e['_'+k]=v;e.style[k]=v}};      /* skip style writes that change nothing */
const wait=ms=>new Promise(r=>setTimeout(r,ms)),off=e=>set(e,'visibility','hidden'),on=e=>set(e,'visibility','');
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const store=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){return null}};

/* ---------- the calendar ---------- */
const today=()=>{const n=new Date(NY.now());return round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-JAN1)/DAY)};   /* 0 = Jan 1; <0 or >364 outside 2027 */
const dateOf=i=>new Date(YEAR,0,1+i),num=n=>`<b lang="en">${n}</b>`;
let TODAY=0;
function dayText(){
  TODAY=today();
  const n=new Date(NY.now()),y=n.getFullYear();
  E.time.textContent=`${n.getMonth()+1} 月 ${n.getDate()} 日，星期${WEEK[n.getDay()]}`;E.time.dateTime=y+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
  E.nth.textContent=y===YEAR?`${YEAR} 年的第 ${TODAY+1} 天`:`${y} 年`;
  E.endT.innerHTML=`离 <span lang="en">${y+1}</span> 还有`;
}

/* ---------- pictures: the small file, else the large one ---------- */
const picUrls=n=>{const f=String(n).padStart(2,'0')+'.webp';return['/2027/y60/s/'+f,'/2027/y60/'+f]};
function load(img){
  if(img._on)return;img._on=true;
  if(img.dataset.src){img.src=img.dataset.src;return}
  const u=picUrls(+img.dataset.n);let k=0;
  img.onload=()=>img.classList.add('on');img.onerror=()=>{if(++k<u.length)img.src=u[k];else img._on=false};img.decoding='async';img.src=u[0];
}

/* ---------- the greeting ---------- */
/* it takes the largest size that fits its box, on one line or two; letters of scripts that join up are never pulled apart */
const JOINED={ar:1,fa:1,hi:1,th:1},RTL={ar:1,fa:1};
const greet={i:-1,size:[],box:{w:0,h:0},timer:0,fast:0};
const festive=()=>{const y=new Date(NY.now()).getFullYear();return y<YEAR||y===YEAR&&TODAY<=50};
const lines=()=>festive()?NY.GREET:[{l:'zh',t:'欢迎访问'}];
const langOf=l=>l==='zh'?'zh-CN':l;
const lead={zh:1.12,ja:1.16,ko:1.16,en:1.12,th:1.62,hi:1.42,vi:1.36,ar:1.5,fa:1.55};
function sizeGreetings(){                                    /* natural widths at 100 px */
  const probe=doc.createElement('span');probe.className='h27-hib h27-probe';E.hi.append(probe);
  greet.size=lines().map(g=>{
    probe.lang=langOf(g.l);const w=t=>{probe.textContent=t;return probe.offsetWidth},ws=g.t.split(' '),o=[{rows:[g.t],w:w(g.t)}];
    if(ws.length>1){let best=null;for(let k=1;k<ws.length;k++){const r=[ws.slice(0,k).join(' '),ws.slice(k).join(' ')],m=max(w(r[0]),w(r[1]));if(!best||m<best.w)best={rows:r,w:m}}o.push(best)}
    else if(W<H&&[...g.t].length>6&&!JOINED[g.l]){const c=g.t==='明けましておめでとう'?['明けまして','おめでとう']:null;if(c)o.push({rows:c,w:max(w(c[0]),w(c[1]))})}
    return o});
  probe.remove();
}
function fit(i){
  const g=lines()[i],lh=lead[g.l]||1.12,b=greet.box;let best=null;
  for(const o of greet.size[i]||[]){const s=min(b.w/o.w*100,b.h/(o.rows.length*lh));if(!best||s>best.s*1.12)best={s:s,rows:o.rows,lh:lh}}
  return best||{s:60,rows:[g.t],lh:lh}}
function pieces(g,t){if(JOINED[g.l])return g.l==='th'?[t]:t.match(/\S+\s*/g);
  return window.Intl&&Intl.Segmenter?[...new Intl.Segmenter(g.l,{granularity:'grapheme'}).segment(t)].map(x=>x.segment):[...t]}
function showGreeting(i,how){
  const g=lines()[i];if(!g)return;const old=E.hib.lastElementChild,f=fit(i),d=doc.createElement('div');greet.i=i;
  d.className='h27-line';d.lang=langOf(g.l);if(RTL[g.l])d.dir='rtl';d.style.fontSize=f.s.toFixed(1)+'px';d.style.lineHeight=f.lh;
  let n=0;const bits=[];
  f.rows.forEach(r=>{const row=doc.createElement('span');pieces(g,r).forEach(c=>{const m=doc.createElement('i'),x=doc.createElement('i');x.textContent=c;m.append(x);row.append(m);bits.push(x)});d.append(row)});
  E.hib.append(d);n=bits.length;
  if(old)leaveGreeting(old,how);
  if(still||!how||!d.animate){if(still&&how&&d.animate)d.animate([{opacity:0},{opacity:1}],400);return}
  const hue=(i*5)%12,step=min(46,(how==='fast'?170:460)/n);
  bits.forEach((b,k)=>{const c=MONTHS[(hue+k)%12],o={delay:(how==='slam'?170:step)*k+(old?how==='fast'?70:130:0),fill:'backwards'};
    if(how==='slam')b.animate([{transform:'translateY(-18%) scale(2.7)',opacity:0,color:c,easing:'cubic-bezier(.5,0,.9,.6)'},{transform:'scale(.94)',opacity:1,color:c,offset:.42,easing:'cubic-bezier(.2,.8,.3,1)'},{transform:'none',opacity:1,color:c,offset:.62},{transform:'none',color:'#fff'}],{...o,duration:900});
    else b.animate([{transform:'translateY(108%) rotate(9deg)',color:c},{transform:'none',color:c,offset:.7},{transform:'none',color:'#fff'}],{...o,duration:how==='fast'?460:1050,easing:'cubic-bezier(.16,.9,.24,1)'})});
  d.classList.toggle('h27-open',how==='slam');
}
function leaveGreeting(old,how){
  if(still||!old.animate){old.remove();return}
  const b=[...old.querySelectorAll('i>i')],st=min(30,(how==='fast'?90:260)/b.length);old.classList.remove('h27-open');
  b.forEach((x,k)=>x.animate([{transform:'none'},{transform:'translateY(-112%) rotate(-7deg)'}],{duration:how==='fast'?230:420,delay:st*k,easing:'cubic-bezier(.6,0,.9,.5)',fill:'forwards'}));
  setTimeout(()=>old.remove(),how==='fast'?420:760);
}
/* 新年快乐 comes back after every three others and stays the longest */
let hiOrder=[],hiAt=0;
function greetOn(fast){
  clearTimeout(greet.timer);if(lines().length<2||still)return;
  hiOrder=[];for(let k=1,c=0;k<lines().length;k++){hiOrder.push(k);if(++c%3===0)hiOrder.push(0)}hiAt=0;greet.fast=fast||0;
  const next=()=>{
    if(doc.hidden||!heroOn&&shown&&at()>H*.4){greet.timer=setTimeout(next,700);return}
    const quick=greet.fast>0,i=quick&&greet.fast===1?0:hiOrder[hiAt++%hiOrder.length];
    if(quick){if(i===0&&greet.fast>1){next();return}greet.fast--}
    showGreeting(i,quick?'fast':'roll');greet.timer=setTimeout(next,quick&&greet.fast?980:i===0?(quick?6500:5200):2300)};
  greet.timer=setTimeout(next,fast?2500:4600)}

/* ---------- layout ---------- */
let turn=null,K=[],MARK=[];
const pageEnd=()=>max(0,doc.documentElement.scrollHeight-innerHeight);
/* the places of the page, top to bottom. A position is remembered as "between which two, and how far", so it is found again in any layout */
function marks(){
  const c=k=>B[k].y+B[k].h/2-H/2;
  return{top:0,film:TRAVEL*.94,filmOut:TRAVEL,world:B.world.y,worldIn:B.world.y+H*.16,worldOut:B.world.y+B.world.h-PIN-H*.06,gate:B.gate.y,gateOpen:B.gate.y+(B.gate.h-PIN)*.94,gateOut:B.gate.y+B.gate.h-PIN,
    mol:c('mol'),duel:c('duel'),studio:c('studio'),year:B.year.y+B.year.h-H,end:pageEnd()}}
function where(y){let i=0;while(i<K.length-2&&y>=K[i+1])i++;return{i:i,f:K.length>1?(y-K[i])/max(1,K[i+1]-K[i]):0}}
function yOf(s){return s.i>=K.length-1?K[K.length-1]:mix(K[s.i],K[s.i+1],s.f)}
const box=e=>{const b=e.getBoundingClientRect();return{y:b.top+scrollY,h:b.height,x:b.left,w:b.width}};
function measure(keep){
  turn=null;if(!laid)return;
  const old=scrollY;if(!keep&&shown&&!still&&K.length)keep=where(old);      /* fonts arriving move things too */
  W=root.clientWidth;H=E.hero.offsetHeight;PIN=E.pin.offsetHeight;TRAVEL=max(1,E.shot.offsetHeight-PIN);
  layGreeting();layFilm();
  const r=gl&&call('hero','rest');hole=r&&r.w?r:guessHole();aimSun();
  E.anchor.style.top=still?'':TRAVEL*.95+'px';
  layWorld();layGate();layDuel();layYear();
  B={};for(const k of ['world','gate','mol','duel','studio','fan','hex','year','end'])B[k]=box(E[k]);
  HOURS.year=sunAt((B.fan&&E.rays.offsetTop+E.rays.offsetHeight)/B.year.h);
  MARK=marks();K=Object.values(MARK).map((v,i,a)=>max(v,i?a[i-1]:0));
  if(keep&&(keep.i||keep.f>0)){const y=yOf(keep);if(abs(y-scrollY)>2){scrollTo({top:y,behavior:'instant'});prevY=scrollY;if(mv)mv.set=undefined}}
  fresh=true;render();
}
/* the hour at which sky.js's sun stands at this height of the screen: the year's rays start from it */
function sunAt(h){const d=clamp((.86+(.5-h)*2)/1.56,.02,.6);let a=0,b=1;for(let i=0;i<20;i++){const m=(a+b)/2;if(m*m*(3-2*m)<d)a=m;else b=m}return .8+.2*a}
/* without WebGL the wordmark is an SVG in the slot */
function guessHole(){
  const p=E.pin.getBoundingClientRect(),b=(E.slot.firstElementChild||E.slot).getBoundingClientRect(),h=b.height*.5;
  return{x:b.left-p.left+b.width*.366-h*.3,y:b.top-p.top+b.height*.25,w:h*.6,h:h}}
function layGreeting(){
  const b=E.hi.getBoundingClientRect(),w=b.width,h=b.height,o=greet.box;
  if(!greet.size.length)sizeGreetings();
  if(abs(o.w-w)<1&&abs(o.h-h)<1&&E.hib.firstChild)return;
  greet.box={w:w,h:h};
  if(E.hib.firstChild&&greet.i>=0){E.hib.textContent='';showGreeting(greet.i)}
}
/* the film's window: as large as it can be, with the caption under it, or beside it when that leaves the picture more room */
let aspect=0;
function layFilm(){
  const soon=!E.film.classList.contains('h27-ready'),m=parseFloat(getComputedStyle(E.cap).paddingLeft),big=W>=900,edge=big?min(44,H*.05):max(14,H*.03),gap=soon?0:big?H*.045:20,s=E.film.style;
  const fit=(w,h)=>{const a=aspect||clamp(w/h,.52,2.1);return w/h>a?{w:h*a,h:h}:{w:w,h:w/a}};      /* the still frame may take any shape */
  E.film.classList.remove('h27-side');
  const ch=soon?0:E.cap.offsetHeight,A=fit(W-2*m,H-2*edge-gap-ch),sw=clamp(W*.24,170,380),D=fit(W-2*m-sw-gap,H-2*edge);
  const side=!soon&&W>H&&D.w*D.h>A.w*A.h*1.15,b=side?D:A;
  E.film.classList.toggle('h27-side',side);
  win=side?{w:b.w,h:b.h,x:min(W-m-b.w,max((W-b.w)/2,m+sw+gap)),y:(H-b.h)/2}:{w:b.w,h:b.h,x:(W-b.w)/2,y:(H-b.h-gap-ch)/2};
  for(const k in win)win[k]=round(win[k]);
  s.setProperty('--sw',sw+'px');s.setProperty('--wx',win.x+'px');s.setProperty('--wy',win.y+'px');s.setProperty('--ww',win.w+'px');s.setProperty('--wh',win.h+'px');
  s.setProperty('--cy',(side?H-edge:win.y+win.h+gap)+'px');
  const k=big?min((W-2*m)/win.w,(H-2*edge)/win.h,1.4):min(W/win.w,(H-2*edge)/win.h);
  s.setProperty('--lk',k.toFixed(4));s.setProperty('--lx',(W-win.w)/2-win.x+'px');s.setProperty('--ly',(H-win.h)/2-win.y+'px');
  E.film.classList.toggle('h27-tall',win.w/win.h<1.25);E.win.classList.toggle('h27-slim',win.w<320);
}

/* ---------- scroll ---------- */
let fresh=true,lastY=0,openness=0;
const at=()=>mv?mv.y:scrollY;
function render(){
  queued=false;if(!laid||turn)return;
  const y=lastY=at();
  hour(y);
  if(still)shotStill();else shot(y);
  spin(y<(still?H*.95:TRAVEL*.88));
  world(y);gate(y);works(y);year(y);end(y);
  fresh=false;
}
function ask(){if(!queued&&!mv){queued=true;requestAnimationFrame(render)}}
function spin(v){if(!shown||!gl||v===heroOn)return;heroOn=v;call('hero',v?'start':'stop')}

/* ---------- the sky ---------- */
let mood=-1,moodCss=-1;
function hour(y){
  const ks=Object.keys(HOURS);let i=0;while(i<ks.length-2&&y>=MARK[ks[i+1]])i++;
  const a=MARK[ks[i]],b=MARK[ks[i+1]],t=clamp(mix(HOURS[ks[i]],HOURS[ks[i+1]],clamp((y-a)/max(1,b-a),0,1)),0,1);
  if(t===mood)return;mood=t;
  if(skyGl)call('sky','mood',t);
  const q=round(t*100)/100;if(q===moodCss)return;moodCss=q;
  const css=NY.sky&&NY.sky.css?NY.sky.css(q):skyCss(q),top=/rgb\([^)]*\)/.exec(css);if(!skyGl)E.dusk.style.background=css;
  if(top){root.style.background=top[0];if(theme)theme.content=top[0]}      /* the browser's own bars */
}
/* the sky without sky.js: top and bottom through the night */
const SKY=[[0,'#07061A','#2A1384'],[.2,'#25187F','#C042E8'],[.4,'#A632E4','#FF7E5C'],[.6,'#FF4079','#FFC850'],[.8,'#FF9560','#FFF1BC'],[.92,'#9CC6FF','#FFE9CE'],[1,'#1F7BFF','#EEF9FF']];
function skyCss(t){let i=0;while(i<SKY.length-2&&t>=SKY[i+1][0])i++;const a=SKY[i],b=SKY[i+1],k=clamp((t-a[0])/(b[0]-a[0]),0,1),c=j=>{const p=hexRgb(a[j]),q=hexRgb(b[j]);return`rgb(${p.map((v,n)=>round(sqrt(mix(v*v,q[n]*q[n],k)))).join(',')})`};return`linear-gradient(${c(1)},${c(2)})`}
let theme=null;

/* ---------- 1 and 2 · through the zero, into the film ---------- */
let lastP=-1;
function shot(y){
  const p=clamp(y/TRAVEL,0,1),leaving=clamp((y-TRAVEL)/PIN,0,1);
  if(p!==lastP||fresh){lastP=p;
    const out=smooth(0,.2,p),fly=clamp((p-.015)/.86,0,1);
    E.outs.forEach((e,i)=>{set(e,'opacity',p?(1-smooth(0,.12+i*.014,p)).toFixed(3):'');set(e,'transform',p?`translate3d(0,${(out*H*(i<2?-.12:.1)).toFixed(1)}px,0)`:'')});
    set(E.hero,'pointerEvents',p>.1?'none':'');                /* out of sight, but still in reach of the keyboard */
    if(gl){call('hero','pose',{fly:fly});set(E.canvas,'visibility',fly<1?'':'hidden')}
    else{const o=(hole.w?`${(hole.x+hole.w/2-E.slot.offsetLeft).toFixed(1)}px ${(hole.y+hole.h/2-E.slot.offsetTop).toFixed(1)}px`:'50% 50%');set(E.slot,'transformOrigin',o);
      set(E.slot,'transform',fly?`scale(${pow(60,fly).toFixed(3)})`:'');set(E.slot,'opacity',(1-smooth(.75,1,fly)).toFixed(3))}
    /* the screen: a point of light in the middle of the 0, then always a little smaller than the opening, which grows by hero.js's own law */
    const end=1.25*hypot(W,PIN),wide=hole.w*pow(end/hole.w,.7*fly+.3*fly*fly),s=fly>=1?1:wide*mix(.14,win.w/end,smooth(0,.55,fly))/win.w,g=smooth(0,.6,fly);
    const cx=mix(hole.x+hole.w/2,win.x+win.w/2,g),cy=mix(hole.y+hole.h/2,win.y+win.h/2,g);
    openness=smooth(.8,.98,fly);
    if(E.earth){const g=smooth(.04,.62,p);call('cross','scroll',g);set(E.earth,'transform',g?`translate3d(0,${(g*H*.34).toFixed(1)}px,0) scale(${(1+g*.5).toFixed(4)})`:'');set(E.earth,'filter','');if(!E.earth.style.transition)set(E.earth,'opacity',g?(1-smooth(.35,1,g)).toFixed(3):'')}
    set(E.film,'visibility',fly>0?'visible':'hidden');
    set(E.film,'transform',s<1?`translate3d(${(cx-(win.x+win.w/2)*s).toFixed(2)}px,${(cy-(win.y+win.h/2)*s).toFixed(2)}px,0) scale(${s.toFixed(5)})`:'none');
    set(E.film,'opacity',smooth(.02,.12,fly).toFixed(3));set(E.film,'pointerEvents',openness>.6?'auto':'none');
    slats(smooth(.3,1,(p-.1)/.82));
    if(openness<.5)film.leave();
  }
  /* on the way down the screen tips back and stays above */
  const q=leaving;set(E.win,'transform',q>0&&!film.on?`perspective(${round(H*1.5)}px) rotateX(${(q*26).toFixed(2)}deg) translate3d(0,${(hasFilm?0:q*H*.1).toFixed(1)}px,0)`:'');
}
/* the still frame: ten strips of 2026, sliding into one picture */
function slats(t){
  if(!E.art)return;const tall=E.film.classList.contains('h27-tall');
  E.strips.forEach((s,i)=>{const d=(i%2?1:-1)*(1-t)*(22+9*((i*7)%5));set(s,'transform',d?(tall?`translate3d(${d.toFixed(1)}%,0,0)`:`translate3d(0,${d.toFixed(1)}%,0)`):'none')});
  set(E.capIn,'opacity',E.film.classList.contains('h27-ready')?'':smooth(.5,.95,t).toFixed(3));
}
function shotStill(){if(!fresh)return;openness=1;lastP=0;slats(1)}

/* ---------- 3 · sixty pictures on one spiral ---------- */
/* turn (degrees per picture), R radius, S side, dy how far the spiral sinks per picture, tip the angle one looks down from */
let G={},front=-1;const rnd=[...Array(N)].map((_,i)=>[(i*.618)%1,(i*.414)%1]);
function layWorld(){
  const tall=W<H,low=H<520;
  G.S=round(tall?min(W*.56,H*.31):low?H*.5:min(H*.4,W*.3));G.per=tall?11:14;G.a=360/G.per;G.R=G.S*1.1*G.per/(2*PI);G.dy=G.S*(tall?1.5:1.36)/G.per;G.P=round(max(H,W*.75)*1.35);G.tip=tall?-7:-9;
  E.far.style.setProperty('--s',G.S+'px');E.far.style.perspective=G.P+'px';
  front=-1;
}
const turnAt=y=>clamp((y-MARK.worldIn)/max(1,MARK.worldOut-MARK.worldIn),0,1)*(N-1),yAtTurn=u=>mix(MARK.worldIn,MARK.worldOut,u/(N-1));
const outBack=x=>1+2.2*pow(x-1,3)+1.2*pow(x-1,2);
function world(y){
  const b=B.world;
  /* fetched as soon as the visitor sets off, the ones that will be seen first before the others */
  if(y>TRAVEL*.2&&y<b.y+b.h+H&&!E.world._l){E.world._l=true;const u=turnAt(y),l=E.tiles.map((t,i)=>[abs(i-u),t.img]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
    (function next(){l.splice(0,8).forEach(load);if(l.length)setTimeout(next,60)})()}
  if(y+H<b.y-40||y>b.y+b.h){                                  /* out of sight; only the picture that Tab would reach stays */
    if(!E.ring._out){E.ring._out=true;E.tiles.forEach((t,i)=>{if(i===max(0,front))on(t.li);else off(t.li)})}return}
  E.ring._out=false;
  const k=still?1:clamp((y-(b.y-.55*H))/(MARK.worldIn-b.y+.55*H),0,1),u=still?stillU:turnAt(y),range=G.per*(NY.touch?1.15:1.7);
  set(E.ring,'transform',`translate3d(0,${(W<H?-H*.02:-H*.045).toFixed(1)}px,${(-G.R).toFixed(1)}px) rotateX(${G.tip}deg) rotateZ(${W<H?-3:-4}deg) rotateY(${(-u*G.a-(1-k)*70).toFixed(3)}deg) translate3d(0,${(-u*G.dy).toFixed(2)}px,0)`);
  const held=doc.activeElement;
  E.tiles.forEach((t,i)=>{
    const rel=i-u,far=abs(rel);
    if(far>range){if(t.b!==held)off(t.li);set(t.li,'opacity','0');return}on(t.li);      /* hiding the one with the focus would lose the focus */
    const e=k<1?outBack(clamp(k*1.75-.75*rnd[i][0],0,1)):1,pop=smooth(1.15,0,far)*k,c=cos(rel*G.a*PI/180);
    set(t.li,'transform',`rotateY(${(i*G.a).toFixed(2)}deg) translate3d(0,${mix(u*G.dy,i*G.dy,e).toFixed(1)}px,${(G.R*e+pop*G.S*.34).toFixed(1)}px)${e<1?` rotateZ(${((1-e)*(rnd[i][1]-.5)*300).toFixed(1)}deg) scale(${max(.02,e).toFixed(3)})`:''}`);
    const o=(c>0?mix(.6,1,pow(c,.7)):mix(.6,.22,-c))*smooth(range,range*.72,far);set(t.li,'opacity',(round(o*25)/25).toFixed(2));
  });
  const f=round(u);if(f!==front){front=f;say(f);E.tiles.forEach((t,i)=>{const v=i===f?0:-1;if(t.b.tabIndex!==v)t.b.tabIndex=v})}
  const s=smooth(.72,1,k);set(E.say,'opacity',s.toFixed(3));set(E.worldT,'opacity',(still?1:1-smooth(1.2,4,u)*1).toFixed(3));
  set(E.worldT,'transform',still?'':`translate3d(0,${((1-smooth(0,.75,k))*H*.24-smooth(1,4.5,u)*H*.06).toFixed(1)}px,0)`);
}
let stillU=0;
function say(i){const w=NY.WORLD[i],s=E.say;E.sayN.textContent=w.n;E.sayW.textContent=w.word;E.sayW.lang=langOf(w.l);E.sayW.dir=RTL[w.l]?'rtl':'ltr';E.sayL.textContent=w.name;E.sayA.textContent=w.at;s.style.setProperty('--len',[...w.word].reduce((n,c)=>n+(c>'\u2e80'?1.9:1),0))}
const goTile=(i,ms)=>{i=clamp(i,0,N-1);if(still){stillU=i;fresh=true;render()}else move(()=>yAtTurn(i),ms||420,'link')};
function wireWorld(){
  const R=E.ring,pin=E.wpin;let d=null,moved=false;
  R.addEventListener('keydown',e=>{
    const i=E.tiles.findIndex(t=>t.b===doc.activeElement);if(i<0)return;
    const to={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:N-1,PageDown:i+10,PageUp:i-10}[e.key];if(to===undefined)return;
    e.preventDefault();const j=clamp(to,0,N-1);E.tiles.forEach((t,k)=>t.b.tabIndex=k===j?0:-1);on(E.tiles[j].li);E.tiles[j].b.focus({preventScroll:true});goTile(j)});
  R.addEventListener('focusin',e=>{const i=E.tiles.findIndex(t=>t.b===e.target);if(i>=0&&!still&&e.target.matches(':focus-visible')&&(abs(turnAt(at())-i)>.5||at()<MARK.worldIn-2))goTile(i,700)});
  /* dragging turns the spiral: the picture stays under the finger, the page scrolls along */
  pin.addEventListener('pointerdown',e=>{if(e.button||still)return;moved=false;d={x:e.clientX,id:e.pointerId,u:turnAt(at()),v:0,lx:e.clientX,lt:e.timeStamp}});
  pin.addEventListener('pointermove',e=>{
    if(!d||e.pointerId!==d.id||!moved&&abs(e.clientX-d.x)<7)return;
    if(!moved){moved=true;stop();pin.setPointerCapture(d.id);pin.classList.add('h27-grab');d.x=e.clientX;d.u=turnAt(at())}
    const dt=e.timeStamp-d.lt;if(dt>0){d.v=mix(d.v,(e.clientX-d.lx)/dt,.35);d.lx=e.clientX;d.lt=e.timeStamp}
    scrollTo({top:yAtTurn(clamp(d.u-(e.clientX-d.x)/(G.S*1.12),0,N-1)),behavior:'instant'})});
  const up=e=>{if(!d||e.pointerId!==d.id)return;const v=e.timeStamp-d.lt<80?d.v:0;d=null;if(!moved)return;pin.classList.remove('h27-grab');
    const u=clamp(round(turnAt(scrollY)-v*340/(G.S*1.12)),0,N-1);move(()=>yAtTurn(u),clamp(abs(v)*620,360,1300),'glide',null,k=>1-pow(1-k,3))};
  pin.addEventListener('pointerup',up);pin.addEventListener('pointercancel',up);
  R.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(moved&&e.detail){moved=false;return}openView(E.tiles.findIndex(t=>t.b===b))});
}
/* one picture, as large as the screen: the second as it was */
let viewI=-1,viewBack=null;
function side(){return max(W,innerHeight)}
function paintView(i,how){
  const w=NY.WORLD[i],v=E.view,im=v.querySelector('img'),n=v.querySelector('b'),word=v.querySelector('.h27-vword');viewI=i;
  const small=E.tiles[i].img,url='/2027/y60/'+w.file;load(small);im.src=small.currentSrc||small.src;v.style.setProperty('--tint',MONTHS[i%12]);
  const big=new Image();big.onload=()=>{if(viewI===i)im.src=big.src};big.src=url;
  n.textContent=w.n;word.textContent=w.word;word.lang=langOf(w.l);word.dir=RTL[w.l]?'rtl':'ltr';v.querySelector('.h27-vat').textContent=`${w.at}，${w.name}`;
  word.style.fontSize='100px';word.style.fontSize=min(W*.86/word.offsetWidth*100,W<H?W*.17:innerHeight*.15)+'px';
  v.querySelector('[data-v="-1"]').disabled=i===0;v.querySelector('[data-v="1"]').disabled=i===N-1;
  if(!still&&n.animate){n.animate([{transform:'scale(1.35)',opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'});
    word.animate([{transform:'translateY(40%)',opacity:0},{transform:'none',opacity:1}],{duration:560,delay:how?90:260,fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)'});
    if(how)E.vpic.animate([{scale:'1.09'},{scale:'1'}],{duration:900,easing:'cubic-bezier(.16,1,.3,1)'})}
  call('sound','say',w.n);
}
const rectOf=i=>{const r=E.tiles[i].b.getBoundingClientRect(),s=side();return`translate(${(r.left+r.width/2-W/2).toFixed(1)}px,${(r.top+r.height/2-innerHeight/2).toFixed(1)}px) scale(${(max(r.width,r.height)/s).toFixed(4)})`};
function openView(i){
  if(viewI>=0)return;stop();tour.pause();viewBack=doc.activeElement;const v=E.view;v.hidden=false;v.style.setProperty('--side',side()+'px');paintView(i);
  [E.main,E.end,E.tour].forEach(x=>x.inert=true);v.focus({preventScroll:true});set(E.tiles[i].b,'opacity','0');
  if(!still&&E.vpic.animate){const e='cubic-bezier(.3,.9,.2,1)';E.vpic.animate([{transform:rectOf(i),borderRadius:side()*.04+'px'},{transform:'none',borderRadius:'0'}],{duration:640,easing:e});E.vtxt.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],640)}
}
function closeView(){
  if(viewI<0)return;const i=viewI,v=E.view;viewI=-1;[E.main,E.end,E.tour].forEach(x=>x.inert=false);
  if(still){stillU=i;fresh=true}else scrollTo({top:yAtTurn(i),behavior:'instant'});render();
  const done=()=>{v.hidden=true;E.tiles.forEach(t=>set(t.b,'opacity',''))};
  E.tiles[i].b.tabIndex=0;on(E.tiles[i].li);E.tiles[i].b.focus({preventScroll:true});
  if(still||!E.vpic.animate){done();return}
  E.vtxt.animate([{opacity:1},{opacity:0}],{duration:140,fill:'forwards'}).onfinish=e=>setTimeout(()=>e.target.cancel(),500);
  E.vpic.animate([{transform:'none',borderRadius:'0'},{transform:rectOf(i),borderRadius:side()*.04+'px'}],{duration:480,easing:'cubic-bezier(.5,0,.15,1)'}).onfinish=done;
}
function stepView(d){const i=viewI+d;if(viewI<0||i<0||i>=N)return;E.tiles.forEach((t,k)=>set(t.b,'opacity',k===i?'0':''));paintView(i,true)}
function wireView(){
  const v=E.view;let x0=0,y0=0,t0=0;
  v.addEventListener('click',e=>{const b=e.target.closest('button');if(b)+b.dataset.v?stepView(+b.dataset.v):closeView();else if(!e.target.closest('.h27-vword')&&abs(e.clientX-x0)<8)closeView()});
  v.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeView()}else if(k){e.preventDefault();stepView(k)}
    else if(e.key==='Tab'){const f=[...v.querySelectorAll('button:not(:disabled)')],i=f.indexOf(doc.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
    else if(e.key===' '&&e.target===v){e.preventDefault();call('sound','say',NY.WORLD[viewI].n)}});
  ['wheel','touchmove'].forEach(n=>v.addEventListener(n,e=>e.preventDefault(),{passive:false}));
  v.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;t0=e.timeStamp});
  v.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(abs(dx)>44&&abs(dx)>abs(dy)*1.4){e.preventDefault();stepView(dx<0?1:-1)}else if(dy>70&&dy>abs(dx)*1.4){e.preventDefault();closeView()}});
}

/* ---------- 4 · works ---------- */
/* the gate: red lacquer and nine by nine gilded studs, drawn once per size */
function layGate(){
  const d=min(devicePixelRatio||1,W<700?2:1.5),w=Math.ceil(W/2)+1,h=PIN,rows=9,cols=W<H?5:9;
  if(G.gw===w&&G.gh===h)return;G.gw=w;G.gh=h;
  const px=w/cols,py=h/rows,r=min(px,py)*.3,s=doc.createElement('canvas'),q=Math.ceil(r*4*d),sc=s.getContext('2d');s.width=s.height=q;const m=q/2,rr=r*d;
  let g=sc.createRadialGradient(m+rr*.35,m+rr*.6,rr*.3,m+rr*.25,m+rr*.5,rr*1.75);g.addColorStop(0,'rgba(60,0,8,.75)');g.addColorStop(.5,'rgba(60,0,8,.42)');g.addColorStop(1,'rgba(60,0,8,0)');sc.fillStyle=g;sc.fillRect(0,0,q,q);
  g=sc.createRadialGradient(m-rr*.34,m-rr*.42,rr*.04,m,m,rr);[[0,'#FFFBE6'],[.14,'#FFE9A0'],[.42,'#FFC53D'],[.74,'#E88A12'],[.93,'#A84A06'],[1,'#7A2C04']].forEach(c=>g.addColorStop(c[0],c[1]));
  sc.fillStyle=g;sc.beginPath();sc.arc(m,m,rr,0,7);sc.fill();
  g=sc.createRadialGradient(m+rr*.3,m+rr*.45,0,m+rr*.3,m+rr*.45,rr*.7);g.addColorStop(0,'rgba(255,140,60,.55)');g.addColorStop(1,'rgba(255,140,60,0)');sc.globalCompositeOperation='source-atop';sc.fillStyle=g;sc.fillRect(0,0,q,q);
  E.leaves.forEach((f,k)=>{const c=f.firstElementChild,x=c.getContext('2d');c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);
    let l=x.createLinearGradient(k?0:w,0,k?w:0,h);[[0,'#FF4A35'],[.35,'#F02A22'],[1,'#B80F22']].forEach(a=>l.addColorStop(a[0],a[1]));x.fillStyle=l;x.fillRect(0,0,w,h);
    l=x.createRadialGradient(k?0:w,h*.34,0,k?0:w,h*.34,max(w,h)*.9);l.addColorStop(0,'rgba(255,176,60,.5)');l.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=l;x.fillRect(0,0,w,h);
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)x.drawImage(s,(j+.5)*px-r*2,(i+.5)*py-r*2,r*4,r*4);
    /* the gilded edge where the two leaves meet */
    const e=max(5,w*.012);l=x.createLinearGradient(k?0:w-e,0,k?e:w,0);l.addColorStop(0,k?'#FFE9A0':'#A84A06');l.addColorStop(.5,'#FFC53D');l.addColorStop(1,k?'#A84A06':'#FFE9A0');x.fillStyle=l;x.fillRect(k?0:w-e,0,e,h)});
}
function gate(y){
  const b=B.gate;if(y+H*1.8>b.y)load(E.keyart);
  if(y+PIN<b.y-60||y>b.y+b.h+60)return;
  const t=still?1:clamp((y-b.y)/max(1,b.h-PIN),0,1),o=smooth(.02,.92,t),a=o*102,out=clamp((y-(b.y+b.h-PIN))/PIN,0,1);
  E.leaves.forEach((f,k)=>{const s=k?-1:1;if(a>96)off(f);else on(f);set(f,'transform',`translate3d(0,0,${(o*W*.16).toFixed(1)}px) rotateY(${(s*a).toFixed(2)}deg)`);set(f.lastElementChild,'opacity',(sin(min(a,90)*PI/180)*.6).toFixed(3))});
  set(E.court,'transform',`scale(${mix(1.3,1.02,o).toFixed(4)})`);set(E.court,'opacity',mix(.35,1,smooth(0,.6,o)).toFixed(3));
  set(E.seam,'opacity',(1-smooth(.06,.55,o)).toFixed(3));set(E.seam,'transform',`scaleX(${mix(.03,1,smooth(0,.5,o)).toFixed(3)})`);
  const x=smooth(.55,.98,t);set(E.gateT,'opacity',x.toFixed(3));set(E.gateT,'transform',x<1?`translate3d(0,${((1-x)*9).toFixed(2)}%,0)`:'none');set(E.gateP,'opacity',smooth(.72,1,t).toFixed(3));
  /* leaving, the night becomes a picture hanging in the morning */
  set(E.gpin,'clipPath',out>0&&!still?`inset(${(out*3).toFixed(2)}% ${(out*9).toFixed(2)}% 0 round ${(out*56).toFixed(1)}px)`:'none');
}
function layDuel(){G.push=[8,-15,11,-6,0,14,-11,18,-8]}
function works(y){
  const near=b=>b&&y+H>b.y-H*.2&&y<b.y+b.h+H*.2,mid=b=>(b.y+b.h/2-y-H*.5)/H;
  if(y+H*3>B.mol.y)E.shots.forEach(load);
  if(near(B.mol)){
    /* a benzene ring that opens into the program's own screen */
    const t=still?1:smooth(.62,.16,mid(B.hex)),r=B.hex.w/B.hex.h,turnBy=(1-t)*120,q=mix(20,46,smooth(0,.7,t));
    set(E.hexIn,'clipPath',t<1?`polygon(${hexClip(t,q,r,turnBy)})`:`inset(0 round ${W<700?14:22}px)`);
    set(E.hexIm,'transform',`scale(${mix(1.5,1,t).toFixed(4)})`);
    set(E.hexSv,'transform',`translate(-50%,-50%) rotate(${turnBy.toFixed(2)}deg) scale(${(q/48.5*mix(1.16,1.5,t)).toFixed(4)})`);set(E.hexSv,'opacity',(1-smooth(.55,.9,t)).toFixed(3));
    E.molT.forEach((s,i)=>set(s,'transform',still?'':`translate3d(${((i?1:-1)*(1-smooth(.95,.25,mid(B.mol)))*W*.16).toFixed(1)}px,0,0)`));
  }
  if(near(B.duel)){
    /* two sides meet in the middle, then push: scrolling moves the front */
    const d=mid(B.duel),meet=still?1:smooth(.8,.18,d),p=still?0:clamp(-d,-1,1);
    E.front.forEach((r,i)=>{const lag=clamp(meet*1.35-.35*((i*4)%9)/9,0,1),e=1-pow(1-lag,3),x=50+G.push[i]*(.55+p*2.6)*e;
      set(r.a,'transform',`translate3d(${(x*e-100).toFixed(2)}%,0,0)`);set(r.b,'transform',`translate3d(${(100-(100-x)*e).toFixed(2)}%,0,0)`)});
    const s=smooth(.42,.12,d);set(E.duelT,'opacity',still?'1':s.toFixed(3));set(E.duelT,'transform',still||s===1?'none':`scale(${mix(1.25,1,s).toFixed(4)})`);
  }
  if(near(B.studio)){
    /* pages dealt from one hand */
    const d=mid(B.fan),t=still?1:smooth(.75,.05,d),v=clamp(-d,0,1);
    E.fans.forEach((f,i)=>{const s=i-1;set(f,'transform',`translate3d(${(s*mix(0,W<H?21:33,t)).toFixed(2)}%,${(mix(46,s*s*4,t)-(W<H?s*17*t:0)).toFixed(2)}%,0) rotate(${(s*mix(1,7,t)+v*s*5).toFixed(2)}deg) rotateY(${(s*mix(0,-16,t)).toFixed(2)}deg)`)});
    E.stuT.forEach((s,i)=>{const q=still?1:smooth(.98-.07*i,.42-.07*i,(B.studio.y-y)/H+.12);set(s,'transform',q<1?`translate3d(0,${((1-q)*60).toFixed(1)}%,0)`:'none')});
  }
}
/* the ring's outline as a polygon: its six corners slide to the corners and edges of the window */
function hexClip(t,q,r,turnBy){
  const e=smooth(.5,1,t),to=[[50,0],[100,0],[100,100],[50,100],[0,100],[0,0]],o=[];
  for(let i=0;i<6;i++){const a=(i*60-90+(turnBy%60))*PI/180,kx=r>1?1/r:1,ky=r>1?1:r;o.push(`${mix(50+cos(a)*q*kx,to[i][0],e).toFixed(2)}% ${mix(50+sin(a)*q*ky,to[i][1],e).toFixed(2)}%`)}
  return o.join(',')}

/* ---------- 5 · the year ---------- */
/* each day is a ray from the horizon, January on the left, December on the right; the rays reach the edges of the screen */
let A={},pick=-1,amp=0,atDay=0,shownDay=-2,grown=-1,back=0;
const HUES=MONTHS.map(hexRgb),STARTS=[...Array(12)].map((_,k)=>round((new Date(YEAR,k,1)-JAN1)/DAY));
function dayHue(i){let m=11;while(STARTS[m]>i)m--;const n=(STARTS[m+1]||365)-STARTS[m],f=(i-STARTS[m]+.5)/n-.5,o=f<0?(m+11)%12:(m+1)%12,k=abs(f);return HUES[m].map((v,c)=>round(sqrt(mix(v*v,HUES[o][c]*HUES[o][c],k))))}
const feast={};FEASTS.forEach(q=>feast[STARTS[floor(q/100)-1]+q%100-1]=1);
const RAYS=[...Array(365)].map((_,i)=>dayHue(i));
function layYear(){
  const c=E.yc,w=E.rays.clientWidth,h=E.rays.clientHeight,d=min(devicePixelRatio||1,2),tall=w<h*1.1;
  if(c.width!==round(w*d)||c.height!==round(h*d)){c.width=round(w*d);c.height=round(h*d)}
  const m=tall?w*.115:min(w*.055,100);
  A={w:w,h:h,d:d,tall:tall,cx:w/2,cy:h-2,a:min(w/2-m,(h-20)*1.35),b:h*(tall?.86:.9),n:tall?2.5:2.2};
  A.r0=min(H*.155*min(1,W/H*1.25),A.a*.4);atDay=clamp(TODAY,0,364);shownDay=-2;grown=-1;readout();
}
const reach=(co,si)=>pow(pow(abs(co)/A.a,A.n)+pow(abs(si)/A.b,A.n),-1/A.n),EDGE=.035,angle=i=>PI*(1-EDGE-(1-2*EDGE)*(i+.5)/365);
function hit(x,y){const a=Math.atan2(max(0,A.cy-y),x-A.cx);return clamp(floor((1-EDGE-a/PI)/(1-2*EDGE)*365),0,364)}
function year(y){
  const b=B.year;if(!b||y+H<b.y-60||y>b.y+b.h+60)return;
  const t=still?1:clamp((y+H-b.y-H*.12)/(b.h-H*.14),0,1),to=pick>=0?1:0,tx=pick>=0?pick:clamp(TODAY,0,364),a0=amp,p0=atDay;
  amp=still?to:abs(amp-to)<.004?to:mix(amp,to,.16);atDay=still?tx:abs(atDay-tx)<.05?tx:mix(atDay,tx,.24);
  if(t!==grown||a0!==amp||p0!==atDay||A.stale){grown=t;A.stale=false;rays(t)}
  if(a0!==amp||p0!==atDay)ask();
}
function rays(t){
  const c=E.yc.getContext('2d'),{d,w,h,cx,cy,r0,tall}=A,st=PI*(1-2*EDGE)/365,open=smooth(0,.92,t);
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);if(t<=0)return;
  /* the rays fan out from the middle of the year, where the light comes up */
  const ang=a=>PI/2+(a-PI/2)*open,out=(i,a)=>{const co=cos(a),si=sin(a);return reach(co,si)};
  const wedge=(a,u,v,r1,r2)=>{c.moveTo(cx+cos(a+u)*r1,cy-sin(a+u)*r1);c.lineTo(cx+cos(a+v)*r2,cy-sin(a+v)*r2);c.lineTo(cx+cos(a-v)*r2,cy-sin(a-v)*r2);c.lineTo(cx+cos(a-u)*r1,cy-sin(a-u)*r1);c.closePath()};
  const len=t>=1?1:null,cur=atDay,W2=tall?9:6.5;
  for(let i=0;i<365;i++){if(i===TODAY)continue;
    const a=ang(angle(i)),grow=len||(1-pow(1-clamp(t*1.9-.9*abs(i-182)/182,0,1),3)),R=out(i,a),first=STARTS.includes(i);
    let k=first||feast[i]?1:.945+.02*sin(i*2.4)*sin(i*.9);const q=(i-cur)/W2,m=amp*Math.exp(-q*q);k=k*grow+m*.06;
    const half=st*open*(.36+.1*m),past=i<TODAY,r2=r0+(R*k-r0)*max(0,grow);if(r2<=r0+1)continue;
    c.beginPath();wedge(a,st*open*.56,half,r0,r2);c.fillStyle=`rgba(${RAYS[i].join(',')},${past?.34:1})`;c.fill();
  }
  marksOf(c,ang,open,t);
}
function marksOf(c,ang,open,t){
  const {w,h,cx,cy,r0,tall}=A,f=getComputedStyle(E.rays).fontFamily,k=smooth(.8,1,t);
  /* today: a beam that goes on up into the sky */
  if(TODAY>=0&&TODAY<365){const a=ang(angle(TODAY)),co=cos(a),si=sin(a),R=reach(co,si)*1.22,g=c.createLinearGradient(cx,cy,cx+co*R,cy-si*R),wd=tall?7:12,px=si*wd/2,py=co*wd/2;
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.72,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.globalAlpha=smooth(.3,.9,t);
    c.beginPath();c.moveTo(cx+co*r0-px*.3,cy-si*r0-py*.3);c.lineTo(cx+co*R-px,cy-si*R-py);c.lineTo(cx+co*R+px,cy-si*R+py);c.lineTo(cx+co*r0+px*.3,cy-si*r0+py*.3);c.fill();c.globalAlpha=k;c.fillStyle=C.ink;c.font=`800 ${tall?clamp(w*.034,12,24):clamp(w*.0125,15,32)}px ${f}`;c.textAlign=co<-.3?'left':co>.3?'right':'center';c.textBaseline='bottom';
    const q=reach(co,si)*(abs(co)>.3?1.05:1.1),tx=abs(co)>.3?(co<0?tall?5:max(8,cx+co*q-30):tall?w-5:min(w-8,cx+co*q+30)):cx+co*q;c.fillText('今天',tx,cy-si*q-(abs(co)>.3?12:4));c.globalAlpha=1}
  if(k<=0)return;c.globalAlpha=k;c.textAlign='center';c.textBaseline='middle';
  /* the months, standing in their own colour */
  const fs=tall?clamp(w*.04,13,26):clamp(w*.017,15,44);c.font=`800 ${fs}px ${f}`;c.fillStyle='#fff';
  for(let m=0;m<12;m++){const n=(STARTS[m+1]||365)-STARTS[m],a=angle(STARTS[m]+n/2-.5),co=cos(a),si=sin(a),R=reach(co,si)*.86;c.fillStyle=m===4||m===3||m===5||m===6?C.ink:'#fff';c.fillText(m+1,cx+co*R,cy-si*R)}
  c.fillStyle=C.ink;c.font=`700 ${tall?clamp(w*.032,11,22):clamp(w*.0115,13,30)}px ${f}`;
  for(const q of FEASTS){const i=STARTS[floor(q/100)-1]+q%100-1,a=angle(i),co=cos(a),si=sin(a),R=reach(co,si);if(i===TODAY)continue;
    const x=cx+co*R,y=cy-si*R,L=tall?10:18,tx=x+co*L,ty=y-si*L;c.save();c.strokeStyle=C.ink;c.lineWidth=2;c.beginPath();c.moveTo(x+co*2,y-si*2);c.lineTo(tx,ty);c.stroke();c.restore();
    const name=NOTES[q],tw=c.measureText(name).width,al=co<-.25?-1:co>.25?1:0;let X=tx+co*7+al*tw/2,Y=ty-si*12;if(tall&&(q===405||q===1001||q===1225))continue;X=clamp(X,tw/2+4,w-tw/2-4);c.fillText(name,X,max(9,Y))}
  c.globalAlpha=1;
}
function readout(){
  const i=pick>=0?pick:clamp(TODAY,0,364);
  if(i===shownDay)return;shownDay=i;
  const d=dateOf(i),n=d.getMonth()+1,k=n*100+d.getDate(),left=364-i,over=pick<0&&TODAY>364;
  E.big.innerHTML=over?`${num(YEAR)}<span>年过完了</span>`:`${num(n)}<span>月</span>${num(d.getDate())}<span>日</span>`;
  const s=over?'365 天，都在这里。':`星期${WEEK[d.getDay()]}，第 ${i+1} 天，${left?'还剩 '+left+' 天':'最后一天'}${NOTES[k]?'。'+NOTES[k]:''}`;
  E.sub.textContent=s;E.rays.setAttribute('aria-valuenow',i+1);E.rays.setAttribute('aria-valuetext',`${n} 月 ${d.getDate()} 日，${s}`);
}
function choose(i,hold){pick=i;clearTimeout(back);if(hold)back=setTimeout(()=>choose(-1),hold);A.stale=true;readout();ask()}
function wireYear(){
  const L=E.rays,idx=e=>{const b=E.yc.getBoundingClientRect();return hit(e.clientX-b.left,e.clientY-b.top)};
  L.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)choose(idx(e))});
  L.addEventListener('pointerdown',e=>choose(idx(e)));
  L.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')choose(-1);else choose(pick,4000)});
  L.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')choose(pick,4000)});
  L.addEventListener('pointercancel',()=>choose(-1));
  L.addEventListener('blur',()=>choose(-1));
  L.addEventListener('keydown',e=>{
    const i=pick>=0?pick:clamp(TODAY,0,364),d=dateOf(i),mo=k=>round((new Date(YEAR,d.getMonth()+k,min(d.getDate(),new Date(YEAR,d.getMonth()+k+1,0).getDate()))-JAN1)/DAY);
    const to={ArrowRight:i+1,ArrowUp:i+1,ArrowLeft:i-1,ArrowDown:i-1,PageUp:mo(1),PageDown:mo(-1),Home:0,End:364}[e.key];
    if(to===undefined){if(e.key==='Escape')choose(-1);return}
    e.preventDefault();choose(clamp(to,0,364))});
}

/* ---------- 6 · the countdown to the next New Year ---------- */
let secs=-1,seen=false;
function end(y){
  const b=B.end;if(!b||y+H<b.y-20)return;
  const t=still?1:clamp((y+H-b.y)/min(b.h,H),0,1);
  E.endUp.forEach((e,i)=>{const q=smooth(.12+.1*i,.8+.1*i,t);set(e,'transform',q<1?`translate3d(0,${((1-q)*70).toFixed(2)}%,0)`:'none')});
}
function count(){
  const n=NY.now(),y=new Date(n).getFullYear(),l=max(0,Math.ceil((new Date(y+1,0,1)-n)/1000-1e-3));
  if(l===secs)return;secs=l;
  if(today()!==TODAY){dayText();A.stale=true;shownDay=-2;greet.size=[];if(shown)measure(where(lastY))}
  const d=floor(l/86400),p=k=>String(k).padStart(2,'0');
  roll(E.cd[0],String(d));roll(E.cd[1],p(floor(l/3600)%24));roll(E.cd[2],p(floor(l/60)%60));roll(E.cd[3],p(l%60));
  const t=`离 ${y+1} 年还有 ${d} 天`;if(E.left.textContent!==t)E.left.textContent=t;
}
/* each digit is a slot: the old one leaves upwards as the new one arrives */
function roll(e,s){
  while(e.children.length>s.length)e.lastChild.remove();
  while(e.children.length<s.length)e.insertAdjacentHTML('beforeend','<b><i></i></b>');
  [...s].forEach((ch,i)=>{const c=e.children[i],now=c.lastElementChild;if(now.textContent===ch)return;
    if(!now.textContent||still||!seen||doc.hidden||!c.animate){now.textContent=ch;return}
    const old=now.cloneNode(true);c.prepend(old);now.textContent=ch;
    const o={duration:420,easing:'cubic-bezier(.3,1.2,.4,1)',fill:'both'};
    old.animate([{transform:'none'},{transform:'translateY(-102%)'}],o).onfinish=()=>old.remove();
    now.animate([{transform:'translateY(102%)'},{transform:'none'}],o)})
}

/* ---------- the film ---------- */
const film={on:false,leave(){},busy:()=>false};let hasFilm=false;      /* leave(): scrolled away; stop playing and turn the lights back on. busy(): begun and not over */
function findFilm(){
  /* true / false; null when the line is too bad to tell */
  const head=(u,tries)=>fetch(u,{method:'HEAD',cache:'no-cache'}).then(r=>{if(r.status>=500||r.status===429)throw 0;return r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')})
    .catch(()=>tries>1?wait(6000/tries).then(()=>head(u,tries-1)):null);
  return head(FILM+'.mp4',5).then(ok=>{
    if(ok===null){addEventListener('online',()=>findFilm(),{once:true});return}
    if(!ok){$('#h27-film-t').textContent='影片正在制作';E.cap.querySelector('p').innerHTML='<span>2026 年的回顾，和 2027 年的期待。</span><span>做好以后，就在这里播放。</span>';return}
    return Promise.all([head(FILM+'.jpg',2),head(FILM+'.vtt',2)]).then(x=>buildFilm(x[0],x[1]))});
}
const clock=s=>{s=Math.max(0,floor(s||0));const h=floor(s/3600),m=floor(s/60)%60,p=k=>String(k).padStart(2,'0');return(h?h+':'+p(m):m)+':'+p(s%60)};
const spoken=s=>{s=Math.round(s||0);const m=floor(s/60);return(m?m+' 分'+(s%60?' ':'钟'):'')+(s%60||!m?s%60+' 秒':'')};
const I={play:'<path d="M7 4.5v15l12.5-7.5z"/>',pause:'<path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/>',
  vol:'<path d="M4 9v6h4l5.5 4.5v-15L8 9z"/><path class="s" d="M16.6 8.6a5 5 0 0 1 0 6.8M19.2 6a8.6 8.6 0 0 1 0 12"/>',
  mute:'<path d="M4 9v6h4l5.5 4.5v-15L8 9z"/><path class="s" d="m17 9.5 5 5m0-5-5 5"/>',
  full:'<path class="s" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',small:'<path class="s" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  cc:'<path class="s" d="M3 5.5h18v13H3zM7 14.5h5M14.5 14.5H17"/>'};
/* the light around the window: a tiny blurred copy of what it shows, enlarged */
function glow(src){
  const c=E.glow.getContext('2d'),w=32,h=18;c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);
  if(src)c.drawImage(src,5,3,w-10,h-6);
  else{const g=c.createLinearGradient(4,0,w-4,0);[[0,C.violet],[.34,'#C32BE0'],[.62,C.magenta],[1,C.orange]].forEach(a=>g.addColorStop(a[0],a[1]));c.fillStyle=g;c.fillRect(4,2,w-8,h-4)}
  c.globalCompositeOperation='destination-in';for(const v of [0,1]){const g=v?c.createLinearGradient(0,0,0,h):c.createLinearGradient(0,0,w,0);[[0,0],[.12,.08],[.32,1],[.68,1],[.88,.08],[1,0]].forEach(a=>g.addColorStop(a[0],`rgba(0,0,0,${a[1]})`));c.fillStyle=g;c.fillRect(0,0,w,h)}}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
function buildFilm(poster,subs){
  const w=E.win,v=doc.createElement('video');
  v.className='h27-video';v.playsInline=true;v.setAttribute('playsinline','');v.preload='metadata';v.src=FILM+'.mp4';v.setAttribute('aria-label','影片：2026 年的回顾，和 2027 年的期待');
  if(subs){const t=doc.createElement('track');t.kind='subtitles';t.src=FILM+'.vtt';t.srclang='zh';t.label='中文';t.default=true;v.append(t)}
  w.prepend(v);w.classList.add('h27-has');hasFilm=true;film.busy=()=>w.classList.contains('h27-started');E.film.classList.add('h27-ready');
  if(poster){const i=new Image();i.className='h27-poster';i.alt='';i.src=FILM+'.jpg';E.art.replaceWith(i);E.art=null}
  w.insertAdjacentHTML('beforeend',`<button type="button" class="h27-play" aria-label="播放影片"><span>${icon('play')}</span></button>
    <div class="h27-ctl" role="group" aria-label="影片控制"><button type="button" data-a="play"></button><span class="h27-tm"></span><input type="range" min="0" max="1000" value="0" step="1" aria-label="播放进度">
    <button type="button" data-a="cc" aria-label="字幕" aria-pressed="true"${subs?'':' hidden'}>${icon('cc')}</button><button type="button" data-a="mute"></button><button type="button" data-a="full"></button></div>`);
  const q=s=>w.querySelector(s),big=q('.h27-play'),bar=q('.h27-ctl'),seek=q('input'),tm=q('.h27-tm'),b={};
  bar.querySelectorAll('button').forEach(x=>b[x.dataset.a]=x);
  const h2=$('#h27-film-t'),p=E.cap.querySelector('p');
  h2.innerHTML='<span>2026 回顾，</span><span>2027 期待</span>';p.innerHTML='<span>按一下，开始播放。</span>';E.capIn.style.opacity='';
  const label=(x,k,t)=>{x.innerHTML=icon(k);x.setAttribute('aria-label',t);x.title=t};
  let dur=0,drag=false,idle=0,at=0,cut=false,tries=0;               /* at: how far it got; cut: the connection was lost there */
  const inFull=()=>doc.fullscreenElement===w||doc.webkitFullscreenElement===w;
  function paint(){
    if(!cut&&v.readyState>1&&v.currentTime)at=v.currentTime;
    const t=drag?seek.value/1000*dur:v.currentTime;
    if(!drag)seek.value=dur?t/dur*1000:0;
    seek.style.setProperty('--p',(dur?t/dur*100:0)+'%');
    const n=v.buffered.length;let f=0;for(let i=0;i<n;i++)if(v.buffered.start(i)<=t+.5)f=Math.max(f,v.buffered.end(i));
    seek.style.setProperty('--b',(dur?f/dur*100:0)+'%');
    tm.textContent=clock(t)+' / '+clock(dur);seek.setAttribute('aria-valuetext',`${spoken(t)}，共 ${spoken(dur)}`);
  }
  function tell(){label(b.play,v.paused?'play':'pause',v.paused?'播放':'暂停');label(b.mute,v.muted||!v.volume?'mute':'vol',v.muted?'打开声音':'静音');label(b.full,inFull()?'small':'full',inFull()?'退出全屏':'全屏')}
  const lift=up=>{const t=v.textTracks[0];if(t&&t.cues)for(const c of t.cues)if(c.line==='auto'||c.up){c.up=true;c.line=up?-4:-2}};     /* subtitles make room for the controls */
  function wake(){w.classList.remove('h27-idle');lift(true);clearTimeout(idle);if(!v.paused)idle=setTimeout(()=>{if(kbd&&bar.contains(doc.activeElement))return;w.classList.add('h27-idle');lift(false)},2600)}
  let kbd=false;                                                /* keep the controls up while they are used from the keyboard */
  const play=()=>{w.classList.add('h27-started');if(cut){cut=false;v.load()}const r=v.play();if(r)r.catch(()=>{tell()});wake()};
  const toggle=()=>v.paused?play():v.pause();
  const jump=s=>{v.currentTime=clamp(v.currentTime+s,0,dur||0);paint();wake()};
  const mute=()=>{v.muted=!v.muted;tell();wake()};
  const cc=()=>{const t=v.textTracks[0];if(!t)return;const on=t.mode!=='showing';t.mode=on?'showing':'hidden';b.cc.setAttribute('aria-pressed',on)};
  function full(){
    if(inFull()){(doc.exitFullscreen||doc.webkitExitFullscreen).call(doc);return}
    const f=w.requestFullscreen||w.webkitRequestFullscreen;
    if(f){const r=f.call(w);if(r&&r.then)r.then(()=>{if(aspect>1&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}).catch(()=>{})}
    else if(v.webkitEnterFullscreen){w.classList.add('h27-started');v.webkitEnterFullscreen()}     /* iPhone: only the video itself can go full screen */
  }
  /* the room takes its light from the picture */
  let lit=0;function shine(){if(performance.now()-lit>90){lit=performance.now();try{glow(v)}catch(e){}}if(film.on)requestAnimationFrame(shine)}
  const lights=down=>E.pin.classList.toggle('h27-lights',down);
  film.leave=()=>{if(inFull()||v.webkitDisplayingFullscreen)return;if(!v.paused)v.pause();lights(false)};
  v.addEventListener('loadedmetadata',()=>{if(!v.videoWidth){hopeless();return}      /* sound only: a picture this browser can't decode */
    if(at)v.currentTime=at;dur=isFinite(v.duration)?v.duration:0;aspect=v.videoWidth/v.videoHeight;p.innerHTML=`<span lang="en">One Lap</span><span>片长 ${spoken(dur)}</span>`;measure();paint()});
  v.addEventListener('durationchange',()=>{if(isFinite(v.duration))dur=v.duration;paint()});
  ['timeupdate','progress','seeked'].forEach(n=>v.addEventListener(n,paint));
  v.addEventListener('play',()=>{film.on=true;call('sound','rest');if(tour.run)tour.film=true;lights(true);tell();wake();shine()});
  v.addEventListener('pause',()=>{film.on=false;tell();wake()});
  v.addEventListener('ended',()=>{at=0;lights(false);w.classList.remove('h27-started','h27-idle');v.currentTime=0;big.setAttribute('aria-label','再放一遍');if(inFull())full()});
  v.addEventListener('waiting',()=>w.classList.add('h27-wait'));['playing','canplay','pause','seeked'].forEach(n=>v.addEventListener(n,()=>w.classList.remove('h27-wait')));
  v.addEventListener('volumechange',tell);
  function hopeless(){lights(false);film.on=false;w.classList.remove('h27-started','h27-wait');big.remove();bar.remove();v.remove();p.innerHTML=`<span>这个浏览器放不了它。<a href="${FILM}.mp4">直接打开视频文件</a></span>`;hasFilm=false;fresh=true;measure()}
  v.addEventListener('error',()=>{
    if(dur){                                                   /* it played before, so it is the connection */
      cut=true;film.on=false;lights(false);w.classList.remove('h27-started','h27-wait','h27-idle');big.setAttribute('aria-label','继续播放');p.innerHTML='<span>网络断了，按一下继续。</span>';tell();return}
    if(tries++<2)setTimeout(()=>v.load(),1500*tries);else hopeless()});
  big.addEventListener('click',()=>{play();setTimeout(()=>b.play.focus({preventScroll:true}),60)});
  b.play.onclick=toggle;b.mute.onclick=mute;b.cc.onclick=cc;b.full.onclick=full;
  let tap=0;
  v.addEventListener('click',e=>{
    if(e.pointerType==='touch'||NY.touch&&e.pointerType!=='mouse'){if(w.classList.contains('h27-idle'))wake();else if(!v.paused){w.classList.add('h27-idle');lift(false)}return}
    clearTimeout(tap);if(e.detail>1){full();return}tap=setTimeout(toggle,190)});
  seek.addEventListener('input',()=>{drag=true;paint();v.currentTime=seek.value/1000*dur;wake()});
  seek.addEventListener('change',()=>{drag=false;paint()});
  w.addEventListener('pointermove',()=>{kbd=false;wake()});
  doc.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||openness<.6||!w.classList.contains('h27-started'))return;
    const f=doc.activeElement,inside=w.contains(f);const k=e.key.toLowerCase();
    if(!inside&&(f!==doc.body&&f!==E.film||!film.on&&!inFull()&&!' kf'.includes(k)))return;      /* paused: only the keys that start it again; the arrows scroll */
    const btn=f.tagName==='BUTTON'&&inside;kbd=true;
    if(k===' '&&btn){wake();return}
    const act={' ':toggle,k:toggle,arrowleft:()=>jump(-5),arrowright:()=>jump(5),j:()=>jump(-10),l:()=>jump(10),arrowup:()=>{v.volume=clamp(v.volume+.1,0,1);v.muted=false},arrowdown:()=>{v.volume=clamp(v.volume-.1,0,1)},
      m:mute,f:full,c:cc,home:()=>jump(-1e9),end:()=>jump(1e9)}[k];
    if(act){e.preventDefault();act();wake()}});
  ['fullscreenchange','webkitfullscreenchange'].forEach(n=>doc.addEventListener(n,()=>{tell();wake()}));
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{if(!es[0].isIntersecting&&!inFull())film.leave()},{threshold:.12}).observe(w);
  tell();paint();fresh=true;measure();
}

/* ---------- moving the page ---------- */
/* one movement at a time: {from, to, ms, t}; both ends are places of the page, so a new layout on the way changes nothing */
let mv=null,raf=0,last=0,prevY=0,dir=1,idle=0,touching=false,tabbed=0,byHand=0;                /* byHand: when somebody last touched anything, 0 = never */
const EASE=k=>k<.5?4*k*k*k:1-pow(2-2*k,3)/2;
/* like a camera on rails: soft start and stop, even speed in between; r is the share of the way spent on each */
const rail=r=>k=>{const s=x=>(x-r/PI*sin(PI*x/r))/2;return(k<r?s(k):k>1-r?1-r-s(1-k):r/2+k-r)/(1-r)};
function move(to,ms,kind,done,ease){
  stop();const y=scrollY,goal=clamp(to(),0,pageEnd());if(abs(goal-y)<1){if(done)done();return}
  mv={from:where(y),to:to,ms:ms,t:0,rate:1,y:y,kind:kind,done:done,ease:ease||EASE,dir:goal>y?1:-1};
  if(kind==='assist')addEventListener('wheel',push,{passive:false});
  kick();
}
function stop(){if(!mv)return;if(mv.kind==='assist')removeEventListener('wheel',push,{passive:false});mv=null}
function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}}
function loop(now){
  raf=0;const gap=now-last,dt=clamp(gap,0,50);last=now;       /* a hidden tab or a long frame only delays the journey */
  if(!turn){
    if(mv&&mv.kind==='link'&&now-tabbed<250&&abs(scrollY-(mv.set===undefined?mv.y:mv.set))>3){mv.from=where(scrollY);mv.t=0;mv.set=undefined}      /* Tab: the browser has jumped to the focus on its own; go on from there */
    if(mv&&mv.set!==undefined&&abs(scrollY-mv.set)>3){const k=mv.kind;stop();if(k==='tour')tour.pause();moved()}      /* moved by something else: the scroll bar, find in page */
    if(mv){const m=mv;m.t+=dt*m.rate;const k=clamp(m.t/m.ms,0,1),goal=clamp(m.to(),0,pageEnd());m.y=mix(yOf(m.from),goal,m.ease(k));
      scrollTo({top:m.y,behavior:'instant'});m.set=scrollY;prevY=scrollY;render();
      if(k>=1){stop();render();if(m.done)m.done()}}
    else if(tour.run)tour.tick(clamp(gap,0,400))}
  if(mv||tour.run)raf=requestAnimationFrame(loop);
}
/* pushing on in the same direction speeds the camera up; pushing back takes over */
function push(e){if(!mv||e.ctrlKey)return;if(Math.sign(e.deltaY)===mv.dir){e.preventDefault();mv.rate=min(2.4,mv.rate+abs(e.deltaY)*.0012)}else{stop();moved()}}
function moved(){clearTimeout(idle);if(!touching)idle=setTimeout(settle,performance.now()-byHand<900?130:800)}      /* without a wheel, key or finger it is the scroll bar: give it time */
/* nobody is left standing half-way in a shot: it goes on the way the visitor was going */
function settle(){
  if(still||!shown||mv||tour.run||viewI>=0||!byHand||doc.hidden||touching||doc.querySelector('.h27-grab'))return;
  const y=scrollY,m=MARK,go=(a,b)=>{const far=b-a,d=dir>0?(y-a>far*.02?b:a):(b-y>far*.02?a:b);move(()=>MARK[d===b?bk:ak],clamp(abs(d-y)/H*1250,450,3600),'assist',null,rail(.42))};
  let ak,bk;
  for([ak,bk] of [['top','film'],['gate','gateOpen']])if(y>m[ak]+4&&y<m[bk]-4){go(m[ak],m[bk]);return}
  if(y>m.world-H*.3&&y<m.worldIn-3&&dir>0){move(()=>MARK.worldIn,900,'assist',null,rail(.45));return}
  if(y>=m.worldIn-3&&y<=m.worldOut+3){const u=round(turnAt(y)),d=yAtTurn(u)-y;if(abs(d)>1.5)move(()=>yAtTurn(u),380,'assist',null,rail(.5))}
}
function jumpTo(id,smoothly,keepFocus){
  const t=id==='top'?null:id==='film'&&still?E.film:doc.getElementById(id);if(id!=='top'&&(!t||!el.contains(t)))return false;
  const place=()=>id==='top'?0:still?box(t).y:id==='world'?MARK.worldIn:id==='works'?MARK.gate:id==='year'?MARK.year:id==='end'?MARK.end:id==='film'?MARK.film:box(t).y;
  tour.pause();
  if(smoothly&&!still)move(place,clamp(abs(place()-scrollY)*1.1,600,2600),'link');else{stop();scrollTo({top:place(),behavior:'instant'})}
  if(t&&!keepFocus)(id==='film'?E.film:t).focus({preventScroll:true});return true;
}

/* ---------- the tour ---------- */
/* the page travels by itself, pausing at the best place of every chapter. t: ms to get there, stay: ms to look */
const tour={run:false,alive:false,i:0,stay:0,film:false,
  stops:()=>[{y:'top'},{y:'film',t:5200,stay:hasFilm?9500:4600},{y:'worldIn',t:3600,stay:2200},{y:'worldOut',t:17000,stay:1600,ease:rail(.1)},{y:'gate',t:2600,stay:300},{y:'gateOpen',t:3400,stay:4800},
    {y:'mol',t:3000,stay:3400},{y:'duel',t:2900,stay:3400},{y:'studio',t:2900,stay:3400},{y:'year',t:3800,stay:5200},{y:'end',t:3600,stay:0}],
  begin(ms){if(still||this.alive)return;this.alive=true;this.i=0;this.stay=ms;store('h27tour','1');this.play()},
  play(){
    this.run=true;this.film=false;if(this.stay<5000)this.show();
    if(this.i&&!mv){                                          /* go on from wherever the visitor is now */
      const s=this.stops(),y=scrollY;this.i=s.findIndex(p=>MARK[p.y]>y+8)-1;if(this.i<-1){this.finish();return}this.stay=0}
    kick()},
  tick(dt){
    if(this.film){if(!film.on&&!film.busy()){this.film=false;this.stay=1300}else return}
    if((this.stay-=dt)>0){if(E.tour.hidden&&this.stay<5000)this.show();return}
    const s=this.stops(),n=s[this.i+1];if(!n){this.finish();return}
    this.ring();const far=abs(MARK[n.y]-scrollY),full=max(1,MARK[n.y]-MARK[s[max(0,this.i)].y]);
    move(()=>MARK[n.y],max(700,n.t*clamp(far/full,.25,1)),'tour',()=>{this.i++;this.stay=n.stay;if(!s[this.i+1])this.finish();else this.ring()},n.ease||rail(.4))},
  pause(){if(!this.run)return;this.run=false;this.film=false;if(mv&&mv.kind==='tour'){dir=1;stop();clearTimeout(idle);idle=setTimeout(settle,700)}this.show()},
  finish(){this.run=this.alive=false;E.tour.hidden=true;el.classList.remove('h27-touring');if(mv&&mv.kind==='tour')stop()},
  show(){E.tour.hidden=false;el.classList.add('h27-touring');const t=this.run?'暂停浏览':'继续浏览';E.tour.lastElementChild.textContent=t;E.tour.setAttribute('aria-label',t);E.tour.classList.toggle('h27-paused',!this.run);this.ring()},
  ring(){const k=round(clamp(lastY/max(1,MARK.end),0,1)*200)/2;if(k!==this.k){this.k=k;E.tour.style.setProperty('--k',k)}}};
/* any input gives the page back at once */
function wireInput(){
  /* not a wish to take over: the control itself, the film's own controls, and a click for sound or fireworks before the page has begun to move */
  const own=e=>e.type!=='wheel'&&tour.run&&!mv&&!tour.i&&scrollY<4&&!['ArrowDown','PageDown','End'].includes(e.key)||e.target&&e.target.closest&&(e.target.closest('.h27-tour')||hasFilm&&!mv&&e.target.closest('.h27-win'));
  const take=e=>{byHand=performance.now();if(own(e))return;if(tour.run)tour.pause();else if(mv&&mv.kind!=='assist')stop()};
  addEventListener('wheel',take,{passive:true});addEventListener('pointermove',()=>{byHand=byHand||1},{passive:true,once:true});
  addEventListener('touchstart',e=>{touching=true;take(e);if(mv)stop()},{passive:true});
  const lift=e=>{byHand=performance.now();if(e.touches.length)return;touching=false;moved()};addEventListener('touchend',lift,{passive:true});addEventListener('touchcancel',lift,{passive:true});
  addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')take(e)},{passive:true});
  addEventListener('keydown',e=>{
    if(['Shift','Control','Alt','Meta','CapsLock'].includes(e.key))return;byHand=performance.now();if(e.key==='Tab')tabbed=byHand;
    if(tour.run){const b=own(e);if(b&&e.key!=='Escape')return;if(e.key===' '||e.key==='Escape')e.preventDefault();tour.pause();return}
    if(!mv)return;const k={ArrowDown:1,PageDown:1,' ':e.shiftKey?-1:1,End:1,ArrowUp:-1,PageUp:-1,Home:-1}[e.key];
    if(mv.kind==='assist'&&k===mv.dir&&e.target===doc.body){e.preventDefault();mv.rate=min(2.4,mv.rate+.5)}else if(k||e.key==='Escape'){stop();moved()}},true);
  addEventListener('scroll',()=>{if(mv||turn)return;const y=scrollY;if(abs(y-prevY)>.5){dir=y>prevY?1:-1;prevY=y;if(tour.run)tour.pause();moved();if(tour.alive&&!tour.run&&MARK.end&&y>=MARK.end-H*.5)tour.finish()}ask()},{passive:true});
  E.tour.addEventListener('click',()=>{if(tour.run)tour.pause();else tour.play()});
}

/* ---------- build ---------- */
let mounted=null,ready=null,up=false;
function mount(){
  if(mounted)return mounted;
  el=doc.createElement('div');el.id='home27';el.className='h27-pre';el.hidden=true;el.inert=true;el.innerHTML=HTML;doc.body.append(el);
  el.classList.toggle('h27-still',still);
  $=s=>el.querySelector(s);$$=s=>[...el.querySelectorAll(s)];
  E={dusk:$('.h27-dusk'),sky:$('.h27-sky'),main:$('main'),shot:$('.h27-shot'),pin:$('.h27-pin'),anchor:$('#film'),canvas:$('.h27-canvas'),hero:$('.h27-hero'),slot:$('.h27-slot'),hi:$('.h27-hi'),hiT:$('.h27-hi p'),hib:$('.h27-hib'),time:$('.h27-date time'),nth:$('.h27-date span'),fire:$('.h27-fire'),
    film:$('.h27-film'),glow:$('.h27-glow'),win:$('.h27-win'),cap:$('.h27-cap'),capIn:$('.h27-cap>div'),art:$('.h27-art'),strips:$$('.h27-art>i'),
    world:$('.h27-world'),wpin:$('.h27-wpin'),far:$('.h27-far'),worldT:$('.h27-world h2'),ring:$('.h27-ring'),say:$('.h27-say'),sayN:$('.h27-say b'),sayW:$('.h27-say strong'),sayL:$('.h27-say span'),sayA:$('.h27-say span+span'),
    gate:$('.h27-gate'),gpin:$('.h27-gpin'),court:$('.h27-court'),keyart:$('.h27-court img'),gateT:$('.h27-gpin h3'),gateP:$('.h27-court-p'),seam:$('.h27-seam'),leaves:$$('.h27-leaf'),
    mol:$('.h27-mol'),molT:$$('.h27-mol h3 span'),hex:$('.h27-hex'),hexIn:$('.h27-hex>div'),hexIm:$('.h27-hex img'),hexSv:$('.h27-hex svg'),duel:$('.h27-duel'),duelT:$('.h27-duel h3'),studio:$('.h27-studio'),stuT:$$('.h27-studio h3 span'),fan:$('.h27-fan'),fans:$$('.h27-fan img'),
    year:$('.h27-year'),rays:$('.h27-rays'),yc:$('.h27-rays canvas'),read:$('.h27-read'),big:$('.h27-big'),sub:$('.h27-sub'),
    end:$('.h27-end'),endT:$('#h27-end-t'),endUp:[$('#h27-end-t'),$('.h27-d'),$('.h27-t')],left:$('#h27-left'),cd:$$('.h27-clock span'),tour:$('.h27-tour'),view:$('.h27-view'),vpic:$('.h27-vpic'),vtxt:$('.h27-vtxt'),flash:$('.h27-flash')};
  E.outs=[$('.h27-bar'),E.hi,$('.h27-info')];
  E.tiles=$$('.h27-ring li').map(li=>({li:li,b:li.firstElementChild,img:li.querySelector('img')}));E.tiles.forEach((t,i)=>t.li.style.setProperty('--c',MONTHS[(i*7)%12]));
  E.front=$$('.h27-front>i').map(r=>({a:r.firstElementChild,b:r.lastElementChild}));E.shots=[E.hexIm].concat(E.fans);
  theme=doc.querySelector('meta[name=theme-color]');
  glow();dayText();E.hiT.textContent=lines()[0].t;wireYear();wireWorld();wireView();wireInput();wire();
  /* the hero needs a box to measure, so lay the page out invisibly while it prepares */
  el.hidden=false;el.classList.add('h27-prep');
  const v=/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)/.exec(call('hero','svg')||'');if(v)el.style.setProperty('--a',(v[1]/v[2]).toFixed(4));
  /* one after the other: this may be happening under the last minute's animation */
  ready=Promise.resolve(call('sky','prepare',E.sky)).catch(()=>false).then(ok=>{
      skyGl=!!ok;mood=moodCss=-1;if(!skyGl)E.sky.remove();else{el.classList.add('h27-skyup');if(shown){call('sky','start');fresh=true;ask()}}
      return call('hero','prepare',E.canvas,E.slot)}).catch(()=>false).then(ok=>{
    gl=!!ok;if(!gl){E.canvas.remove();E.slot.innerHTML=call('hero','svg')||'<svg viewBox="0 0 300 100"><g font-family="Google Sans Flex,Arial,sans-serif" font-weight="900" font-size="138" text-anchor="middle">'+[['2',38,'#FF2E88'],['0',114,'#FFC53D'],['2',190,'#16C7FF'],['7',264,'#FF7A1A']].map(a=>`<text x="${a[1]}" y="99" fill="${a[2]}">${a[0]}</text>`).join('')+'</g></svg>';el.classList.add('h27-nogl')}
    up=laid=true;el.classList.add('h27-up');measure();count();
    findFilm().catch(()=>{});
  });
  /* on an ordinary visit a slow phone still building its shaders does not hold back the page: the numerals join it when they can */
  return mounted=NY.left()>0?ready:Promise.race([ready,wait(1200)]);
}
function wire(){
  let rs=0;const re=()=>{clearTimeout(rs);rs=setTimeout(()=>{if(el&&!el.hidden)measure()},90)};
  addEventListener('resize',()=>{re();
    if(turn)return;if(!shown||still||root.clientWidth===W&&E.hero.offsetHeight===H){ask();return}      /* a phone's browser bar sliding away is no reason to move */
    turn=where(lastY);requestAnimationFrame(()=>{if(turn)measure(turn)})});addEventListener('orientationchange',re);
  if('ResizeObserver' in window)new ResizeObserver(re).observe(E.main);
  if(doc.fonts&&doc.fonts.ready){const f=()=>{greet.size=[];greet.box={w:0,h:0};re()};doc.fonts.ready.then(f);doc.fonts.addEventListener&&doc.fonts.addEventListener('loadingdone',f)}
  /* fireworks for anyone who touches the sky */
  const burst=(x,y)=>{call('sky','poke',x,y);const p=E.pin.getBoundingClientRect();call('hero','poke',x-p.left,y-p.top)};
  E.hero.addEventListener('click',e=>{if(e.target.closest('a,button')||lastP>.08)return;if(e.target.closest('.h27-hib i')&&NY.sound&&NY.sound.greet)call('sound','greet',greet.i);burst(e.clientX,e.clientY)});
  E.fire.addEventListener('click',()=>{const x=W*(.12+Math.random()*.76),y=H*(.12+Math.random()*.4);if(NY.sky&&skyGl&&!still)burst(x,y);else call('confetti','launch',{x:x,y:y,small:true})});
  if(!skyGl&&!NY.sky)E.fire.hidden=true;
  /* links inside the page */
  el.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
    const id=a.getAttribute('href').slice(1);history.pushState(null,'',id==='top'?location.pathname+location.search:'#'+id);jumpTo(id,true)});
  addEventListener('popstate',()=>jumpTo(location.hash.slice(1)||'top'));
  /* keyboard: bring the part of a shot that has the focus into view. Coming back to the window hands the focus back too: that is no reason to move */
  let away=null;addEventListener('blur',()=>{away=doc.activeElement});addEventListener('focus',()=>setTimeout(()=>{away=null},80));
  const see=(e,f)=>{if(!still&&!mv&&e.target!==away&&e.target.matches(':focus-visible'))f()};
  E.film.addEventListener('focusin',e=>{if(e.target!==E.film&&openness<.9)see(e,()=>jumpTo('film',true,true))});
  E.hero.addEventListener('focusin',e=>{if(lastP>.05)see(e,()=>jumpTo('top',true,true))});
  E.gpin.addEventListener('focusin',e=>{const y=scrollY;if(y<MARK.gateOpen-4||y>MARK.gateOut+H*.4)see(e,()=>move(()=>MARK.gateOpen,1500,'link'))});
  for(const k of ['mol','duel','studio'])E[k].addEventListener('focusin',e=>see(e,()=>move(()=>MARK[k],700,'link')));
  E.rays.addEventListener('focus',e=>see(e,()=>move(()=>MARK.year,700,'link')));
  doc.addEventListener('visibilitychange',()=>{if(!shown)return;if(doc.hidden){spin(false);call('sky','stop')}else{if(skyGl)call('sky','start');fresh=true;ask()}});
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{seen=es[0].isIntersecting}).observe(E.end);
  /* desktop: the palace comes alive when you stay with it */
  if(!NY.touch&&!still&&!(navigator.connection&&navigator.connection.saveData)){
    let vid=null;const k=E.gpin;
    k.addEventListener('pointermove',()=>{if(k._in||scrollY<MARK.gateOpen-H*.1)return;k._in=true;
      if(!vid){vid=doc.createElement('video');Object.assign(vid,{src:'/qinggong/promo.mp4',muted:true,playsInline:true,preload:'auto'});vid.setAttribute('aria-hidden','true');vid.tabIndex=-1;
        vid.addEventListener('timeupdate',()=>vid.classList.toggle('on',vid.currentTime>1.6&&vid.currentTime<vid.duration-1.4&&!vid.paused));E.court.append(vid)}
      if(vid.currentTime>10)vid.currentTime=0;vid.play().catch(()=>{})});
    k.addEventListener('pointerleave',()=>{k._in=false;if(vid){vid.classList.remove('on');setTimeout(()=>{if(!k._in)vid.pause()},600)}});
  }
}

/* ---------- show ---------- */
async function enter(o){
  o=o||{};if(shown)return;await mount();
  live=!!o.live;dayText();
  const nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0],kept=!live&&nav&&nav.type==='back_forward'&&+(store('h27y')||0);
  try{history.scrollRestoration='manual'}catch(e){}
  const cross=live&&o.cross;
  if(live&&!cross)E.flash.hidden=false;                              /* the one flash: the last minute ends and this page begins in the same flat colour */
  el.classList.remove('h27-prep');el.inert=false;shown=laid=true;scrollTo({top:0,behavior:'instant'});greet.size=[];measure();count();
  if(skyGl&&!cross)call('sky','start');
  /* coming back, or following a link to a part of the page: no entrance */
  if(kept||!live&&location.hash.length>1&&doc.getElementById(location.hash.slice(1))){
    ready.then(()=>{spin(false);call('hero','intro',{live:false});ask()});el.classList.remove('h27-pre');showGreeting(0);greetOn();if(kept)scrollTo({top:kept,behavior:'instant'});else jumpTo(location.hash.slice(1));prevY=scrollY;render();horizon();
  }else if(cross)sunrise();else{entrance();if(!live)horizon()}
  setInterval(count,100);
  addEventListener('pagehide',()=>store('h27y',round(scrollY)));
  render();
  /* the strips of the still frame, the sound button and, when the line is quiet, everything else */
  $$('.h27-art img').forEach(load);
  if(NY.js)NY.js('sound.js').then(()=>{const b=call('sound','button');if(b)$('.h27-bar').append(b)});
}
function entrance(){
  const fly=()=>{spin(true);return Promise.resolve(call('hero','intro',{live:live})).catch(()=>{})},landed=up?fly():ready.then(fly);
  const early=new Promise(r=>['wheel','touchmove','keydown'].forEach(n=>addEventListener(n,r,{once:true,passive:true})));
  let said=false;const go=()=>{if(said)return;said=true;requestAnimationFrame(()=>{el.classList.remove('h27-pre');showGreeting(0,live?'slam':'roll');greetOn(live?9:0)})};
  if(live){
    call('sky','launch');
    requestAnimationFrame(()=>requestAnimationFrame(()=>{E.flash.classList.add(skyGl?'h27-gone':'h27-fade');setTimeout(()=>E.flash.hidden=true,skyGl?0:900)}));
    Promise.race([early,wait(1600)]).then(go);
  }else Promise.race([landed,early,wait(700)]).then(go);
  setTimeout(go,3400);                                       /* whatever happens, the text shows */
  /* the finale ends in one enormous willow 13 s after midnight; the page sets off while it is still falling */
  if(live)tour.begin(15500-clamp(-NY.left(),0,1.5)*1000);else if(!still&&!store('h27tour'))waitForTour();
}
/* out of cross.js: the earth is on the screen, and the sun is about to come up in the opening of the 0 */
function sunrise(){
  const X=NY.cross;let sky=false;aimSun();E.canvas.style.opacity=0;                /* the numerals wait for their entrance */
  (function dawn(){if(sky)return;if(X.over||X.time()>X.T.LAND-2.4){sky=true;if(skyGl)call('sky','start')}else setTimeout(dawn,100)})();
  X.land(()=>{sky=true;if(skyGl)call('sky','start');E.earth=X.settle(el,E.main);doc.documentElement.classList.remove('nystage');fresh=true;
    /* a moment for the sun alone; then the year, then the words */
    setTimeout(()=>{E.canvas.style.opacity='';spin(true);Promise.resolve(call('hero','intro',{live:false})).catch(()=>{})},700);
    setTimeout(()=>{el.classList.remove('h27-pre');showGreeting(0,'slam');greetOn(9)},1500);setTimeout(()=>{el.classList.remove('h27-pre')},4200);
    ask();tour.begin(11800)});
}
/* an ordinary visit: the same horizon, as soon as everything else is there */
function horizon(){
  if(still||navigator.connection&&navigator.connection.saveData)return;
  ready.then(()=>wait(300)).then(()=>gl&&skyGl&&NY.js('cross.js')).then(ok=>{if(!ok||!NY.cross)return;aimSun();
    return NY.cross.rest(el,E.main).then(w=>{if(!w)return;E.earth=w;w.style.opacity=0;w.style.transition='opacity 1.8s';fresh=true;ask();requestAnimationFrame(()=>requestAnimationFrame(()=>{w.style.opacity='';setTimeout(()=>{w.style.transition='';w.style.opacity=''},1900)}))})}).catch(e=>console.warn(e));
}
function aimSun(){if(NY.cross&&NY.cross.sun)NY.cross.sun(hole.x+hole.w/2,hole.y+hole.h/2)}
/* an ordinary visit: the tour starts when nobody has touched anything for seven seconds */
function waitForTour(){
  let left=7000,t=performance.now(),gone=false;const ev=['wheel','touchstart','pointerdown','keydown','scroll'],no=()=>{gone=true;ev.forEach(n=>removeEventListener(n,no))};
  setTimeout(()=>{if(!gone)ev.forEach(n=>addEventListener(n,no,{passive:true}))},60);
  (function tick(){if(gone)return;const n=performance.now();if(!doc.hidden)left-=min(250,n-t);t=n;if(left<=0){no();tour.begin(0)}else setTimeout(tick,100)})();
}

NY.home={mount:mount,enter:enter};
})();
