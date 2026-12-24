/* Christmas 2026 · everything on the page that is not a canvas scene: the clocks, the recap, the Christmas Eve drop,
   the frosted 新年签, the card with a name on it, and the tracker for the hidden surprises.
   X.scene is null and X.glass.ok is false when WebGL2 is missing; everything here still works then. */
(function(){
'use strict';
const X=window.XMAS,{$,clamp,store,esc,reduce,touch}=X,sc=X.scene;
/* no scene (no WebGL2, or scene.js never arrived): switch to the still version of the page */
if(!sc)document.documentElement.classList.add('nogl');
if(!X.glass.ok){const b=document.querySelector('.shapes');if(b)b.classList.add('plain')}
const NAME='Naza Tang',BASE_TITLE=document.title;
const vis=function(el,cb,o){if(!el)return;if(!('IntersectionObserver' in window)){cb(true);return}new IntersectionObserver(es=>es.forEach(e=>cb(e.isIntersecting)),o||{}).observe(el)};
const two=n=>String(n).padStart(2,'0');
function copyText(t,btn,el){
  const done=function(){const o=btn.textContent;btn.textContent='已复制';setTimeout(function(){btn.textContent=o},2200)};
  const pick=function(){if(!el)return;const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)};
  /* no answer within a moment (blocked, or a prompt nobody saw): select the text instead */
  if(navigator.clipboard&&navigator.clipboard.writeText){const w=setTimeout(pick,900);navigator.clipboard.writeText(t).then(function(){clearTimeout(w);done()},function(){clearTimeout(w);pick()})}else pick();
}

/* ================= nav, sound, words of the day ================= */
(function(){const nav=$('nav'),g=$('gift'),f=function(){const r=g.getBoundingClientRect();nav.classList.toggle('on-light',r.top<36&&r.bottom>36)};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f()})();
(function(){const b=$('snd');if(!b)return;if(!(window.AudioContext||window.webkitAudioContext)){b.hidden=true;return}
  const show=function(on){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.title=on?'关掉八音盒':'打开八音盒'};show(false);
  b.addEventListener('click',()=>X.sound.toggle());X.on('sound',show)})();
function words(){const n=X.now(),d=(n.getMonth()+1)*100+n.getDate();
  if(n.getFullYear()>X.YEAR||d>1226)return'Happy 2027';return'Merry Christmas'}
function title(w){const h=$('words');h.textContent=w;h.lang=/^[a-z0-9 ]+$/i.test(w)?'en':'zh-CN'}
title(words());

/* ================= clocks ================= */
function left(ms){const s=Math.max(0,Math.floor(ms/1000)),d=Math.floor(s/86400);return(d?d+' 天 ':'')+two(Math.floor(s/3600)%24)+':'+two(Math.floor(s/60)%60)+':'+two(s%60)}
const cd=$('cd'),cdL=$('cdLabel'),rLeft=$('rLeft'),morphBtn=$('morph');
let before=X.now()<X.XMAS,midnightDue=false;
function tick(){
  const n=X.now();
  if(n<X.XMAS){cdL.textContent='距离圣诞';cd.textContent=left(X.XMAS-n)}
  else if(n<X.NEWYEAR){cdL.textContent=X.today()===X.DEC25?'今天是圣诞，距离 2027':'距离 2027';cd.textContent=left(X.NEWYEAR-n)}
  else{cdL.textContent='2027';cd.textContent='Happy New Year'}
  if(rLeft)rLeft.textContent=n<X.NEWYEAR?left(X.NEWYEAR-n):'已经到了';
  if(before&&n>=X.XMAS){before=false;if(document.hidden)midnightDue=true;else midnight()}
  label();
  setTimeout(tick,1000-X.now()%1000+15);
}
/* the shape button names what comes next; the scene goes back to a tree by itself once you scroll */
function label(){if(!sc||!morphBtn)return;const n=sc.nextName(),t=n==='圣诞树'?'变回圣诞树':'变成'+(/^\d/.test(n)?' ':'')+n;if(morphBtn.textContent!==t)morphBtn.textContent=t}
if(morphBtn){if(sc)morphBtn.addEventListener('click',function(){sc.next();label()});else morphBtn.hidden=true}

/* ================= the 365 day tiles ================= */
(function(){
  const tip=$('dayTip');if(!tip||!sc)return;const host=tip.offsetParent||tip.parentElement;let picked=-1,at=0;
  function text(d,tap){const m=X.MILE[d],p=X.dayName(d);
    if(d===X.DEC25)return p+' · 圣诞节';
    if(d>X.TODAY)return p+' · 还没到';
    if(m)return p+' · '+m.label+(tap&&m.url?' · 再点一下打开':'');
    return p+(d===X.TODAY?' · 今天':'')}
  function show(v,tap){tip.textContent=text(v.cell.d,tap);const b=host.getBoundingClientRect(),w=tip.offsetWidth;
    tip.style.left=clamp(v.x-b.left,w/2+10,b.width-w/2-10)+'px';tip.style.top=Math.max(76,v.y-b.top)+'px';tip.classList.add('on')}
  function hide(){tip.classList.remove('on');if(picked>=0)sc.pick(-1);picked=-1}
  let last=null;
  X.on('day',function(v){if(v){last=v;if(picked<0||picked!==v.cell.d)show(v,false)}else if(picked<0)hide()});
  X.on('dayclick',function(e){
    const c=e.day;if(!c){hide();return}
    const m=X.MILE[c.d],open=m&&m.url&&c.d<=X.TODAY;
    if(c.d===X.DEC25){sc.wave(X.DEC25);X.sound.ping(7);X.find('day25');X.say('12 月 25 日，圣诞节')}
    if(!e.touch){if(open)location.href=m.url;return}
    if(open&&picked===c.d){location.href=m.url;return}
    picked=c.d;at=scrollY;sc.pick(c.d);if(last)show(last,true);X.say(tip.textContent);
  });
  addEventListener('scroll',function(){if(picked>=0&&Math.abs(scrollY-at)>24)hide()},{passive:true});
})();

/* ================= recap ================= */
const NS='http://www.w3.org/2000/svg';
function svgEl(n,a){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e}
function dial(){
  const box=$('dial');if(!box)return;const s=svgEl('svg',{viewBox:'0 0 400 400',role:'img','aria-label':'一圈 365 格的刻度盘：走到第 '+(X.TODAY+1)+' 格，金色是有东西上线的日子'});
  const pt=(d,r)=>{const a=(d/365)*Math.PI*2-Math.PI/2;return[(200+Math.cos(a)*r).toFixed(2),(200+Math.sin(a)*r).toFixed(2)]};
  for(let d=0;d<365;d++){const m=X.MILE[d]&&d<=X.TODAY,first=new Date(X.YEAR,0,1+d).getDate()===1,a=pt(d,m?158:first?164:169),b=pt(d,m?192:184);
    const l=svgEl('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:m?'mile':d<=X.TODAY?'past':'fut',style:'--i:'+d});
    if(m){const t=svgEl('title',{});t.textContent=X.dayName(d)+' · '+X.MILE[d].label;l.appendChild(t)}s.appendChild(l)}
  for(let m=0;m<12;m+=3){const p=pt(X.doy(X.YEAR+'-'+two(m+1)+'-01'),146),t=svgEl('text',{x:p[0],y:p[1],class:'mon'});t.textContent=(m+1)+' 月';s.appendChild(t)}
  if(X.TODAY>=0){const p=pt(X.TODAY,184),g=svgEl('g',{class:'hand'});g.appendChild(svgEl('circle',{cx:p[0],cy:p[1],r:9,class:'halo'}));g.appendChild(svgEl('circle',{cx:p[0],cy:p[1],r:4}));s.appendChild(g)}
  box.textContent='';box.appendChild(s);
}
const past=()=>X.TODAY+1;
(function(){
  const done=X.launched(),h=$('recapTitle'),p=$('recapSub'),ul=$('launchList'),rp=$('rPast');
  if(h)h.textContent='365 天里，有 '+done.length+' 天上线了新东西。';
  if(p)p.textContent='从年初排到现在，带箭头的都能点开。';
  if(ul){ul.textContent='';done.forEach(function(m){const li=document.createElement('li'),a=document.createElement(m.url?'a':'div');if(m.url)a.href=m.url;a.className='row';
    const d=document.createElement('time'),n=document.createElement('span');d.dateTime=m.date;d.textContent=m.date.slice(5).replace('-','.');n.textContent=m.label;a.append(d,n);
    if(m.url)a.insertAdjacentHTML('beforeend','<svg class="arr" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 14 14 6M7.5 6H14v6.5"/></svg>');li.appendChild(a);ul.appendChild(li)})}
  dial();const box=$('dial');let played=false;
  if(rp)rp.textContent=reduce?past():0;if(box&&!reduce)box.classList.add('pre');
  function play(){if(played||reduce)return;played=true;if(box){box.classList.remove('pre');box.classList.add('play')}
    const t0=performance.now();(function f(){const q=Math.min(1,(performance.now()-t0)/1600),e=1-Math.pow(1-q,3);if(rp)rp.textContent=Math.round(past()*e);if(q<1)requestAnimationFrame(f)})()}
  vis(box||rp,v=>{if(v)play()},{threshold:.25});
  /* the film behind the game tile: only fetched when a mouse rests on it */
  const v=$('qgVid');if(v&&!reduce&&matchMedia('(hover:hover) and (pointer:fine)').matches){const t=v.closest('a,.tile')||v;
    t.addEventListener('pointerenter',function(){v.muted=true;const p=v.play();if(p)p.then(()=>v.classList.add('on'),function(){})});
    t.addEventListener('pointerleave',function(){v.classList.remove('on');v.pause()})}
})();

/* ================= gift =================
   A Christmas Eve drop. At a moment the server picks at random (between 20:00 and 23:30 Beijing time, unknown even
   to me) the first five presses each win a unique prize code. Everyone else, before or after, draws a 2027 新年签.
   Before Dec 24 (visitor's clock) nothing is sent to the server. */
/* the same service at two addresses. Mainland China blocks *.workers.dev but not *.pages.dev, so pages.dev goes first. */
const LOCAL=(function(){const q=new URLSearchParams(location.search).get('api');return q&&/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(q)?q:null})();
const HOSTS=LOCAL?[LOCAL]:['https://naza-xmas.pages.dev','https://naza-xmas.naza-xmas.workers.dev'];
const TESTNOW=LOCAL?new URLSearchParams(location.search).get('testnow'):null;
const QIAN=[
  ['上上签','新年的第一次提交，一次通过。'],['大吉','想做的那个东西，明年会真的做出来。'],['上签','Bug 自己认错，需求不再改。'],
  ['大吉','好运像缓存一样，次次命中。'],['上上签','明年遇到的人，都比预想的好一点。'],['中吉','慢一点也没关系，方向是对的。'],
  ['大吉','睡得着，吃得香，代码跑得动。'],['上签','你等的那条消息，会在一个普通的晚上到来。'],['上上签','存档不丢，进度不卡，Boss 一次过。'],
  ['大吉','钱包和心情一起变厚。'],['上签','每一次「再试一次」都会值得。'],['中吉','给自己留一点空白，好事会从那里进来。'],
  ['大吉','明年的你，会感谢今年没放弃的自己。'],['上上签','灵感按时上班，拖延准时下班。'],['上签','想去的地方，至少去成一个。'],
  ['大吉','网速很快，烦恼很慢。'],['上签','惦记你的人，比你以为的多。'],['上上签','身体健康，这是最大的一张底牌。'],
  ['大吉','重要的人都在，重要的事都顺。'],['中吉','先把今天过好，明年自然会好。'],['上签','少一点内耗，多一点开心。'],
  ['大吉','你写下的愿望清单，会被划掉一大半。'],['上上签','遇到难题时，刚好有人愿意帮忙。'],['上签','周末不加班，假期不下雨。']
];
const card=$('giftCard'),fab=$('fab');
let tempDevice=null;
function device(){let d=store.get('xmasDevice');if(!d){d=(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g,'').slice(0,64);store.set('xmasDevice',d);if(!store.get('xmasDevice'))d=tempDevice=tempDevice||d}return d}
/* one 签 per device: drawn once, the same one every time after */
let tempQian=-1;
function qian(){let i=parseInt(store.get('xmasQian'),10);if(!(i>=0&&i<QIAN.length)){i=tempQian>=0?tempQian:Math.floor(Math.random()*QIAN.length);tempQian=i;store.set('xmasQian',String(i))}return i}
let wiped=store.get('xmasWiped')==='1';
function qianHTML(note){const i=qian(),q=QIAN[i];
  return '<span class="note">'+note+'</span><div class="qian'+(wiped?' clear':'')+'"><div class="q-head"><span class="q-lv">'+q[0]+'</span>2027 新年签 · 第 '+two(i+1)+' 签</div>'+
    '<div class="q-face"><p>'+q[1]+'</p></div><div class="q-act"><button type="button" class="pill" id="saveQian">存成图片</button><small>存下来，明年这时候对一对。</small></div></div>'}
function prizeHTML(code,rank,again){
  return '<div class="foil" aria-hidden="true"></div><small>'+(again?'你已经抢到过了':'恭喜，你是第 '+rank+' 位')+'</small><b>平安夜奖励码</b><div class="code">'+esc(code)+'</div><span>截图这张卡，找 Naza 兑换奖励。这个码只属于你，别发到群里。</span><button type="button" class="copy" id="copyCode">复制兑换码</button>'}
function show(html,prize,say){card.className='gift-card'+(prize?' prize':'');card.innerHTML=html;card.hidden=false;X.say(say);if(!prize)frost();
  /* a prize can arrive while the visitor has scrolled on: bring it into view from above as well */
  const at=card.getBoundingClientRect();if(at.bottom>innerHeight-12||(prize&&at.top<70))card.scrollIntoView({block:innerHeight<760?'center':'end',behavior:reduce?'auto':'smooth'})}
const NOTE={early:'奖励码还没掉下来。今晚某个时刻会掉，过一会儿再来按。先送你一支签：',gone:'5 个奖励码已经被领走了。没关系，这支签是你的：',
  slow:'按得太快了，过 10 秒再试。先看看你的签：',closed:'这次的奖励码活动已经结束。这支签送你：',taken:'你所在的网络已经有人抢到过奖励码了，每个网络只能中一次。这支签是你的：',down:'网络连不上奖励码那边，已经换线路试过了。过一会儿再按一次，签先给你：'};
const sayQian=(note,kb)=>note+(wiped?QIAN[qian()][1]:'签文蒙着一层霜，'+(kb?'按回车擦掉它。':'擦掉它就能看到。'));
/* after a keyboard press, move on to the thing to press next (a second Enter on the gift button would claim again) */
function hop(kb){if(!kb)return;const t=card.querySelector('.frost')||card.querySelector('#copyCode')||fab;t.focus({preventScroll:true})}
/* one request to one address. null = no usable answer (blocked, timed out, server error) */
async function ask(host,ms){
  const ab=window.AbortController?new AbortController():null,h={'Content-Type':'application/json'};if(TESTNOW)h['X-Test-Now']=TESTNOW;let t=0;
  const late=new Promise(r=>{t=setTimeout(function(){if(ab)ab.abort();r(null)},ms)});
  const go=(async function(){try{const res=await fetch(host+'/claim',{method:'POST',headers:h,body:JSON.stringify({device:device()}),signal:ab?ab.signal:undefined}),r=await res.json();return r&&r.result&&r.result!=='error'?r:null}catch(e){return null}})();
  const r=await Promise.race([go,late]);clearTimeout(t);return r;
}
/* the first round: ask the first address, and if it fails or is still silent after 4.5 s, the second one as well, without
   giving up on the first (some phones there need 10 s). The first real answer wins. "slow" is not one while another request
   is out: it only means that one got there first. Safe to repeat: a device that has won always gets the same code back. */
function round(status,late){return new Promise(function(done){
  let out=0,lost=false,slow=null,two=HOSTS.length<2,over=false,t=0,asked=0;
  const end=function(r){over=true;clearTimeout(t);done({r:r,sure:asked<2&&!lost})};
  const go=function(host,ms){out++;asked++;ask(host,ms).then(function(r){out--;
    if(over){if(r&&r.code)late(r);return}
    if(r&&r.result!=='slow'){end(r);return}
    if(r)slow=r;else lost=true;
    if(!r&&!two)second();else if(!out)end(slow)})};
  const second=function(){if(two||over)return;two=true;clearTimeout(t);status('网络有点慢，同时换条线路试。先看看你的签：');go(HOSTS[1],9000)};
  go(HOSTS[0],18000);if(!two)t=setTimeout(second,4500)})}
const pause=ms=>new Promise(f=>setTimeout(f,ms));
async function claim(status,late){
  const a=await round(status,late);let r=a.r;
  if(r&&(r.result!=='slow'||a.sure))return r;          /* a real answer, or a press that truly came too soon */
  /* an earlier try may have been counted without its answer reaching us: wait out the 10 s limit, then ask again */
  for(let k=0;k<2&&(!r||r.result==='slow');k++){status(r?'快好了，再等 10 秒。先看看你的签：':'信号不太好，正在再试一次。先看看你的签：');await pause(r?10500:1500);r=(await round(status,late)).r||r}
  return r;
}
/* change the line above the 签 without redrawing it, so a half-wiped frost stays as it is */
function setNote(t,kb){const n=card.querySelector('.note');if(n&&!card.hidden&&!card.classList.contains('prize')){n.textContent=t;return false}show(qianHTML(t),false,sayQian(t,kb));return true}
let busy=false,won=null;   /* won: also kept here, for browsers that block localStorage */
async function openGift(e){
  if(busy)return;const kb=!!e&&e.detail===0;X.glass.wave();X.sound.ping(4);
  /* a code this device has won is always shown, whatever the network or the server says now */
  const saved=store.get('xmasCode')||won;
  if(saved){show(prizeHTML(saved,0,true),true,'你的奖励码：'+saved);hop(kb);return}
  const ms=X.EVE-X.now();
  if(ms>0){const h=Math.ceil(ms/36e5),d=Math.floor(h/24),t=(d?d+' 天 ':'')+(h%24)+' 小时';
    setNote('还有 '+t+'到平安夜。那天晚上的某个时刻，这里会掉下 5 个奖励码。先送你一支签：',kb);hop(kb);return}
  /* the 签 comes at once and never waits for the network; the prize is looked up meanwhile */
  busy=true;fab.disabled=true;fab.textContent='看看有没有码…';try{setNote('正在看奖励码掉下来没有。先看看你的签：',kb);hop(kb)}catch(e){}   /* a drawing problem must not stop the claim */
  const prize=function(r){if(won)return;won=r.code;const fresh=!store.get('xmasCode');   /* first time this device sees it, even if the winning answer itself was lost */
    store.set('xmasCode',r.code);store.set('xmasAsk','');
    show(prizeHTML(r.code,r.rank,!fresh),true,fresh?'恭喜，你抢到了第 '+r.rank+' 个奖励码：'+r.code:'你已经抢到过奖励码：'+r.code);
    if(fresh){X.glass.wave();confetti(card);[0,2,4,7,9].forEach((n,i)=>setTimeout(()=>X.sound.ping(n),i*110))}hop(kb)};
  /* remember that a question is out: if the page closes before the answer, it is asked again on the next visit */
  store.set('xmasAsk',String(Date.now()));let r=null;try{r=await claim(function(t){if(!won)setNote(t)},prize)}catch(e){}if(r&&r.result!=='slow')store.set('xmasAsk','');
  busy=false;fab.disabled=false;fab.textContent='再按一次';
  const res=r&&r.result;
  if((res==='win'||res==='already')&&r.code){prize(r);return}
  if(card.classList.contains('prize'))return;
  const note=NOTE[res]||NOTE.down;setNote(note,kb);X.say(note);
}
fab.addEventListener('click',openGift);
if(window.xmasEarly)setTimeout(openGift,0);   /* pressed while the page was still loading */
/* an answer never came last time (page closed, signal lost): ask again by itself, once, when the gift is in view.
   Only for someone who had pressed, and only for a day; a code won back then appears now */
(function(){const at=+store.get('xmasAsk')||0;if(!at||store.get('xmasCode')||Date.now()-at>864e5)return;let did=false;vis($('gift'),function(v){if(v&&!did){did=true;openGift()}})})();
/* from Christmas Eve on, open the connection when the gift comes into view, so the press itself is quick */
if(!LOCAL&&X.now()>=X.EVE)vis($('gift'),function(v){if(!v||document.getElementById('warm'))return;const l=document.createElement('link');l.id='warm';l.rel='preconnect';l.href=HOSTS[0];l.crossOrigin='';document.head.appendChild(l)});
card.addEventListener('click',function(e){
  if(e.target.id==='copyCode'){const c=card.querySelector('.code');copyText(c.textContent,e.target,c)}
  if(e.target.id==='saveQian')saveQian();
});
/* the foil on a prize card follows the pointer */
card.addEventListener('pointermove',function(e){if(!card.classList.contains('prize'))return;const b=card.getBoundingClientRect(),x=clamp((e.clientX-b.left)/b.width,0,1),y=clamp((e.clientY-b.top)/b.height,0,1),s=card.style;
  s.setProperty('--fx',(x*100).toFixed(1)+'%');s.setProperty('--fy',(y*100).toFixed(1)+'%');if(!reduce){s.setProperty('--ry',((x-.5)*12).toFixed(2)+'deg');s.setProperty('--rx',((.5-y)*9).toFixed(2)+'deg')}card.classList.add('live')});
card.addEventListener('pointerleave',function(){card.classList.remove('live');['--rx','--ry','--fx','--fy'].forEach(k=>card.style.removeProperty(k))});

/* ---------- frost on the 签: wipe it off ---------- */
let refrost=null;
function frost(){
  refrost=null;const face=card.querySelector('.q-face');if(!face||wiped)return;
  const cv=document.createElement('canvas');cv.className='frost';cv.tabIndex=0;cv.setAttribute('role','button');cv.setAttribute('aria-label','擦掉霜，看签文');
  const x=cv.getContext('2d');if(!x){card.querySelector('.qian').classList.add('clear');return}   /* no canvas: just show the words */
  face.appendChild(cv);
  const GX=26,GY=8;let W=0,H=0,D=1,seen=new Uint8Array(GX*GY),n=0,last=null,drips=[],raf=0,over=false;
  function paint(){
    W=face.offsetWidth;H=face.offsetHeight;if(!W)return;D=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(W*D);cv.height=Math.round(H*D);x.setTransform(D,0,0,D,0,0);seen.fill(0);n=0;
    const r=X.rng(20261224),g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#DCEBE4');g.addColorStop(.5,'#C6DDD2');g.addColorStop(1,'#D6E8E0');x.fillStyle=g;x.fillRect(0,0,W,H);
    for(let i=0;i<W*H/26;i++){x.fillStyle='rgba(255,255,255,'+(r()*.5).toFixed(2)+')';const s=r()*1.3;x.fillRect(r()*W,r()*H,s,s)}
    /* ice ferns growing in from the edges */
    x.lineCap='round';
    const fern=function(px,py,a,len,w,lv){let X0=px,Y0=py;const k=Math.max(4,Math.round(len/7));
      for(let i=0;i<k;i++){a+=(r()-.5)*.13;const nx=X0+Math.cos(a)*len/k,ny=Y0+Math.sin(a)*len/k;x.strokeStyle='rgba(255,255,255,'+(.75-.5*i/k).toFixed(2)+')';x.lineWidth=Math.max(.4,w*(1-i/k));x.beginPath();x.moveTo(X0,Y0);x.lineTo(nx,ny);x.stroke();
        if(lv>0&&i>0){const l=len*.36*(1-i/k)+3;fern(nx,ny,a+.98,l,w*.55,lv-1);fern(nx,ny,a-.98,l,w*.55,lv-1)}X0=nx;Y0=ny}};
    const m=Math.round(W/46);for(let i=0;i<m;i++){const top=r()<.5,px=(i+r())*W/m;fern(px,top?-2:H+2,(top?1:-1)*(Math.PI/2)+(r()-.5)*1.3,H*(.5+r()*.55),1.7,2)}
    for(let i=0;i<4;i++){const l=i%2;fern(l?-2:W+2,r()*H,(l?0:Math.PI)+(r()-.5)*.8,W*(.16+r()*.14),1.8,2)}
    x.fillStyle='rgba(11,61,44,.72)';x.font='600 15px '+getComputedStyle(document.body).fontFamily;x.textAlign='center';x.textBaseline='middle';const t='擦一擦',tw=x.measureText(t).width+34;
    x.fillStyle='rgba(255,255,255,.78)';x.beginPath();if(x.roundRect)x.roundRect(W/2-tw/2,H/2-18,tw,36,18);else x.rect(W/2-tw/2,H/2-18,tw,36);x.fill();x.fillStyle='#0B3D2C';x.fillText(t,W/2,H/2+1);
  }
  function rub(px,py,rd){
    x.globalCompositeOperation='destination-out';const g=x.createRadialGradient(px,py,rd*.35,px,py,rd);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,rd,0,6.3);x.fill();x.globalCompositeOperation='source-over';
    for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const k=j*GX+i;if(!seen[k]&&Math.hypot((i+.5)*W/GX-px,(j+.5)*H/GY-py)<rd*.85){seen[k]=1;n++}}
  }
  const R=()=>Math.max(24,H*.24);
  function wipe(e){const b=cv.getBoundingClientRect(),p=[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H];
    if(last){const d=Math.hypot(p[0]-last[0],p[1]-last[1]),k=Math.max(1,Math.ceil(d/8));for(let i=1;i<=k;i++)rub(last[0]+(p[0]-last[0])*i/k,last[1]+(p[1]-last[1])*i/k,R())}else rub(p[0],p[1],R());
    last=p;if(!reduce&&Math.random()<.06&&drips.length<5){drips.push({x:p[0]+(Math.random()-.5)*20,y:p[1]+R()*.7,v:.3,r:1.6+Math.random()*1.6});if(!raf)raf=requestAnimationFrame(run)}
    if(n>GX*GY*.52)melt()}
  /* melted water runs down and clears a thin line behind it */
  function run(){raf=0;drips=drips.filter(function(d){d.v=Math.min(2.4,d.v+.05*Math.random());d.y+=d.v;x.globalCompositeOperation='destination-out';x.fillStyle='rgba(0,0,0,.8)';x.beginPath();x.arc(d.x+=(Math.random()-.5)*.5,d.y,d.r,0,6.3);x.fill();x.globalCompositeOperation='source-over';return d.y<H});if(drips.length&&!over)raf=requestAnimationFrame(run)}
  function melt(){if(over)return;over=true;wiped=true;refrost=null;store.set('xmasWiped','1');cv.classList.add('gone');const q=card.querySelector('.qian'),had=document.activeElement===cv;if(q)q.classList.add('clear');
    X.sound.ping(5);setTimeout(function(){cv.remove();const s=$('saveQian');if(had&&s)s.focus()},reduce?0:700);X.say(QIAN[qian()][0]+'。'+QIAN[qian()][1]);X.find('frost');makeCard()}
  let down=false;
  cv.addEventListener('pointerdown',function(e){down=true;last=null;try{cv.setPointerCapture(e.pointerId)}catch(_){}wipe(e);e.preventDefault()});
  cv.addEventListener('pointermove',function(e){if(over)return;if(down||e.pointerType==='mouse')wipe(e)});
  ['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,function(){down=false;last=null}));cv.addEventListener('pointerleave',function(){last=null});
  cv.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();melt()}});
  paint();refrost=function(){if(!over&&face.offsetWidth!==W)paint()};
}
addEventListener('resize',function(){if(refrost)refrost()});

/* ---------- the 签 as a picture: a tree of light on black ---------- */
function lightTree(x,cx,top,h){
  const r=X.rng(1225),T=Math.PI*2,sp={};const spr=c=>{if(!sp[c]){const q=document.createElement('canvas');q.width=q.height=32;const g=q.getContext('2d'),k=g.createRadialGradient(16,16,0,16,16,16);k.addColorStop(0,'rgba('+c+',1)');k.addColorStop(.25,'rgba('+c+',.55)');k.addColorStop(1,'rgba('+c+',0)');g.fillStyle=k;g.fillRect(0,0,32,32);sp[c]=q}return sp[c]};
  const prof=q=>.37*((1-q)*.8+.2*(1-(q*11)%1)*(1-q*.62));
  x.save();x.globalCompositeOperation='lighter';
  let g=x.createRadialGradient(cx,top+h*.68,0,cx,top+h*.68,h*.75);g.addColorStop(0,'rgba(190,96,30,.34)');g.addColorStop(.5,'rgba(110,40,16,.12)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,1080,1440);
  for(let i=0;i<7600;i++){const u=r(),gar=u>.86,li=u>.62&&!gar;let q,a,rr,c,s,al;
    if(gar){q=1-Math.pow(r(),.62);a=Math.floor(r()*3)/3*T+q*4.2*T+(r()-.5)*.05;rr=prof(q)+.016;c='255,196,96';s=4.5+r()*8;al=.85}
    else{q=1-Math.sqrt(r());a=r()*T;rr=prof(q)*(li?.88+r()*.14:Math.pow(r(),.42));if(li){const w=r();c=w<.12?'255,64,58':w<.6?'255,188,92':'255,236,206';s=3+r()*r()*17;al=.5+r()*.5}else{c=r()<.12?'190,205,196':'34,122,78';s=3+r()*4;al=.55}}
    const z=Math.sin(a+.5)*rr,X0=cx+Math.cos(a+.5)*rr*h,Y0=top+h*(1-q)+z*h*.10;al*=.45+.55*clamp((z/.37+1)/2,0,1);
    x.globalAlpha=al;x.drawImage(spr(c),X0-s,Y0-s,s*2,s*2);
    if(q<.4){x.globalAlpha=al*.16*(1-q/.4);x.drawImage(spr(c),X0-s*1.4,2*(top+h*1.05)-Y0-s*1.4,s*2.8,s*2.8)}}
  const sy=top-h*.035;x.globalAlpha=1;g=x.createRadialGradient(cx,sy,0,cx,sy,h*.24);g.addColorStop(0,'rgba(255,206,120,.85)');g.addColorStop(.18,'rgba(255,170,70,.28)');g.addColorStop(1,'rgba(255,150,50,0)');x.fillStyle=g;x.fillRect(cx-h*.24,sy-h*.24,h*.48,h*.48);
  x.fillStyle='#FFE2A6';x.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=h*(k%2?.019:.042);x.lineTo(cx+Math.cos(a)*q,sy+Math.sin(a)*q)}x.closePath();x.fill();
  x.fillStyle='#fff';for(let i=0;i<150;i++){x.globalAlpha=.08+r()*.4;const s=.8+r()*2.2;x.beginPath();x.arc(r()*1080,r()*1440,s,0,6.3);x.fill()}
  x.restore();
}
let picture=null;
function makeCard(){
  if(picture)return picture;
  picture=(async function(){
    const i=qian(),q=QIAN[i],F='"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
    if(document.fonts&&document.fonts.load)await Promise.race([Promise.all([document.fonts.load('900 72px "Noto Sans SC"',q[1]),document.fonts.load('700 34px "Noto Sans SC"',q[0]+'新年签第')]).catch(function(){}),new Promise(r=>setTimeout(r,1800))]);
    const c=document.createElement('canvas');c.width=1080;c.height=1440;const x=c.getContext('2d');x.fillStyle='#050405';x.fillRect(0,0,1080,1440);
    lightTree(x,540,150,690);
    /* wrap: break after punctuation when it fits, otherwise by width */
    let fs=76,lines=[];const fit=function(){x.font='900 '+fs+'px '+F;lines=[];let cur='';for(const ch of q[1]){if(x.measureText(cur+ch).width>880&&!/[，。、」]/.test(ch)){lines.push(cur);cur=ch}else{cur+=ch;if(/[，]/.test(ch)){lines.push(cur);cur=''}}}if(cur)lines.push(cur)};
    fit();while(lines.length>2&&fs>48){fs-=6;fit()}
    x.textAlign='center';x.textBaseline='middle';const lh=fs*1.36,y0=1116-(lines.length-1)*lh/2;
    x.font='700 32px '+F;const lw=x.measureText(q[0]).width+56,ly=y0-lh*.5-64;x.fillStyle='#FFC45A';x.beginPath();if(x.roundRect)x.roundRect(540-lw/2,ly-30,lw,60,30);else x.rect(540-lw/2,ly-30,lw,60);x.fill();x.fillStyle='#1B1206';x.fillText(q[0],540,ly+2);
    x.fillStyle='#FBF7EF';x.font='900 '+fs+'px '+F;lines.forEach((l,k)=>x.fillText(l,540+(/[，。]$/.test(l)?fs*.26:0),y0+k*lh)); /* closing punctuation hangs */
    x.fillStyle='rgba(251,247,239,.62)';x.font='500 28px '+F;x.fillText('2027 新年签 · 第 '+two(i+1)+' 签',540,1312);x.fillStyle='rgba(251,247,239,.42)';x.font='500 25px '+F;x.fillText('nazajtang.work/christmas',540,1360);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));return{url:c.toDataURL('image/png'),blob:blob,name:'2027-新年签-'+two(i+1)+'.png'};
  })();
  picture.catch(function(){picture=null});return picture;
}
async function saveQian(){
  const b=$('saveQian');if(b)b.disabled=true;let p=null;try{p=await makeCard()}catch(e){}if(b)b.disabled=false;if(!p)return;
  if(touch){
    try{const f=new File([p.blob],p.name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e&&e.name==='AbortError')return}
    sheet(p);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(p.blob);a.download=p.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('已存到下载文件夹');
}
function sheet(p){
  const back=document.activeElement,d=document.createElement('div');d.className='sheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','新年签图片');
  const im=new Image();im.src=p.url;im.alt='新年签：'+QIAN[qian()][1];const t=document.createElement('p');t.textContent='长按图片，存到相册。';const c=document.createElement('button');c.type='button';c.className='pill';c.textContent='关掉';
  d.append(im,t,c);document.body.appendChild(d);c.focus();const close=function(){d.remove();removeEventListener('keydown',key);if(back&&back.focus)back.focus()},key=function(e){if(e.key==='Escape')close();if(e.key==='Tab'){e.preventDefault();c.focus()}};
  c.addEventListener('click',close);d.addEventListener('click',e=>{if(e.target===d)close()});addEventListener('keydown',key);
}

/* ---------- a burst of Material shapes ---------- */
const R={cookie:a=>1+.08*Math.cos(9*a),clover:a=>.9+.2*Math.cos(4*a),flower:a=>.94+.14*Math.cos(6*a),star:a=>.86+.3*Math.cos(5*a),circle:()=>1},RK=Object.keys(R),CC=['#0E7A50','#3DBE84','#A6EBC9','#E23B4C','#FFB81F','#0B4A35'];
function confetti(from){
  if(reduce)return;const c=document.createElement('canvas');c.className='confetti';c.setAttribute('aria-hidden','true');document.body.appendChild(c);const x=c.getContext('2d'),D=Math.min(window.devicePixelRatio||1,2),W=innerWidth,H=innerHeight;c.width=W*D;c.height=H*D;
  const b=from?from.getBoundingClientRect():{left:W/2,width:0,top:H*.55,height:0},ox=b.left+b.width/2,oy=clamp(b.top+b.height*.3,H*.2,H*.85),P=[];
  for(let i=0;i<120;i++){const a=-Math.PI/2+(Math.random()-.5)*2.7,v=(.35+Math.random()*.85)*Math.min(H,900)*1.25;P.push({x:ox+(Math.random()-.5)*b.width*.6,y:oy,vx:Math.cos(a)*v*.75,vy:Math.sin(a)*v,r:5+Math.random()*13,a:Math.random()*6,w:(Math.random()-.5)*7,f:Math.random()*6,k:RK[i%RK.length],c:CC[Math.floor(Math.random()*CC.length)]})}
  let t0=performance.now(),last=t0;
  (function f(now){const dt=Math.min(.04,(now-last)/1000),t=(now-t0)/1000;last=now;x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);
    P.forEach(function(p){p.vy+=980*dt;p.vx*=Math.exp(-1.1*dt);p.vy*=Math.exp(-1.1*dt);p.x+=p.vx*dt+Math.sin(t*3+p.f)*.6;p.y+=p.vy*dt;p.a+=p.w*dt;const fl=Math.cos(t*5+p.f);
      x.save();x.translate(p.x,p.y);x.rotate(p.a);x.scale(1,.35+.65*Math.abs(fl));x.globalAlpha=clamp((3.6-t)/.9,0,1);x.fillStyle=p.c;x.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,q=p.r*R[p.k](a);x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.fill();x.globalAlpha*=.35*Math.max(0,fl);x.fillStyle='#fff';x.fill();x.restore()});
    if(t<3.6)requestAnimationFrame(f);else c.remove()})(t0);
}

/* ================= a card with a name on it ================= */
const cleanName=s=>[...String(s).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('').trim();
function nameInHash(){const m=/^#to=(.+)$/.exec(location.hash);if(!m)return'';try{return cleanName(decodeURIComponent(m[1]))}catch(e){return''}}
function greet(n){const s=$('sentTo');if(!s)return;s.textContent=n?n+'，这棵树是送给你的。':'';s.hidden=!n}
let backAt=0;
function arrive(n){if(!sc)return;sc.spell(n);clearTimeout(backAt);backAt=setTimeout(function(){if(sc.state.name===n&&!sc.state.final)sc.toTree()},8200);X.say(n+'，Merry Christmas')}
(function(){
  const f=$('cardForm'),i=$('cardName'),out=$('cardResult');if(!f)return;
  f.addEventListener('submit',function(e){
    e.preventDefault();const n=cleanName(i.value);if(!n){i.value='';i.focus();X.say('先写一个名字');f.classList.remove('nudge');void f.offsetWidth;f.classList.add('nudge');return}
    i.value=n;i.blur();clearTimeout(backAt);if(sc)sc.spell(n);
    const url=location.origin+'/christmas/#to='+encodeURIComponent(n);out.textContent='';
    const p=document.createElement('p');p.textContent=(sc?'亮了':'写好了')+'，把链接发给 '+n+' 吧。';
    const row=document.createElement('div');row.className='c-row';const l=document.createElement('span');l.className='c-link';l.textContent=location.host+'/christmas/#to='+n;
    const c=document.createElement('button');c.type='button';c.className='pill on';c.textContent='复制链接';c.addEventListener('click',()=>{l.textContent=url;copyText(url,c,l)});row.append(l,c);
    if(navigator.share){const s=document.createElement('button');s.type='button';s.className='pill';s.textContent='分享';s.addEventListener('click',()=>navigator.share({title:'Merry Christmas',text:n+'，Merry Christmas!',url:url}).catch(function(){}));row.append(s)}
    out.append(p,row);out.hidden=false;X.say(p.textContent);X.find('light');
  });
})();
addEventListener('hashchange',function(){const n=nameInHash();if(!n)return;greet(n);scrollTo({top:0,behavior:reduce?'auto':'smooth'});setTimeout(()=>arrive(n),reduce?0:900)});

/* ================= hidden surprises ================= */
const ICON={
  meteor:'<circle cx="7.5" cy="16.5" r="2.6" fill="currentColor" stroke="none"/><path d="M10.5 13.5 19 5M12.5 17 18 11.5M7 11.5 12.5 6"/>',
  shapes:'<circle cx="9" cy="9" r="5"/><rect x="10.5" y="10.5" width="9" height="9" rx="2.6"/>',
  blizzard:'<path d="M4 8.5h10.5a2.7 2.7 0 1 0-2.6-3.4M4 12.5h14a2.6 2.6 0 1 1-2.5 3.3M4 16.5h6.5a2.2 2.2 0 1 1-2 3"/>',
  day25:'<path d="M5 5h3.4v3.4H5zM10.3 5h3.4v3.4h-3.4zM15.6 5H19v3.4h-3.4zM5 10.3h3.4v3.4H5zM15.6 10.3H19v3.4h-3.4zM5 15.6h3.4V19H5zM10.3 15.6h3.4V19h-3.4zM15.6 15.6H19V19h-3.4z" stroke-width="1"/><rect x="10" y="10" width="4" height="4" rx=".8" fill="currentColor" stroke="none"/>',
  music:'<path d="M5 10v4M8.5 7v10M12 4.5v15M15.5 8v8M19 10.5v3"/>',
  melt:'<path d="M8 6.2a4 4 0 0 1 5.6 1.5c.9 1.6 2.2 1.9 3.2 2.6a4.6 4.6 0 1 1-6.2 6.4c-.7-1.2-1.6-1.6-2.8-2.4A4.7 4.7 0 0 1 8 6.2Z"/>',
  frost:'<path d="M12 3.5v17M4.6 7.7l14.8 8.6M19.4 7.7 4.6 16.3M9.8 5 12 7.2 14.2 5M9.8 19l2.2-2.2L14.2 19"/>',
  light:'<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>',
  midnight:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5"/><circle cx="12" cy="4" r="1.6" fill="currentColor" stroke="none"/>'
};
const CAN={meteor:!!sc,shapes:!!sc,day25:!!sc,blizzard:!!sc&&!reduce,melt:X.glass.ok&&!reduce};
const LIST=X.SURPRISES.filter(s=>CAN[s.id]!==false),TOTAL=LIST.length,count=()=>LIST.filter(s=>X.found.has(s.id)).length;
const MID='还有一个不在这里，它只在 12 月 25 日零点出现。',THANKS='全都被你找到了。谢谢你看得这么仔细，明年见。 — Naza';
let sawMid=store.get('xmasMidnight')==='1';
const hint=$('hint'),toks=$('tokens');
function idle(){if(!hint)return;hint.textContent=count()===TOTAL?THANKS+(sawMid||X.now()>=X.XMAS?'':'\n'+MID):'点一个还没亮的，看看它藏在哪。'+(sawMid||X.now()>=X.XMAS?'':'\n'+MID)}
function token(s,on){const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='token'+(on?' found':'');b.dataset.id=s.id;
  b.innerHTML='<i><svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[s.id]+'</svg></i>';const t=document.createElement('span');t.textContent=on?s.name:'?';b.appendChild(t);b.setAttribute('aria-label',on?s.name+'，已找到':'还没找到的惊喜，看提示');
  b.addEventListener('click',function(){if(count()===TOTAL){finale();return}hint.textContent=X.found.has(s.id)||s.id==='midnight'?s.name+'，已经找到了。':s.name+'：'+s.hint;[...toks.querySelectorAll('.token')].forEach(o=>o.classList.toggle('sel',o===b));X.say(hint.textContent)});li.appendChild(b);return li}
function tracker(){if(!toks)return;toks.textContent='';LIST.forEach(s=>toks.appendChild(token(s,X.found.has(s.id))));if(sawMid)toks.appendChild(token({id:'midnight',name:'零点'},true));const c=$('tokCount');if(c)c.textContent=count()+'/'+TOTAL}
let toastT=0;
function toast(t,act,fn){const el=$('toast');if(!el)return;el.textContent='';if(el.hidden){el.hidden=false;void el.offsetWidth}const s=document.createElement('span');s.textContent=t;el.appendChild(s);
  if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.addEventListener('click',function(){el.classList.remove('on');fn()});el.appendChild(b)}
  el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),act?9000:2800)}
let due=false,playing=false,finaleSeen=false;const fin=$('finale');
function finale(){
  due=false;if(playing)return;playing=true;store.set('xmasFinale','1');idle();X.say(THANKS);
  /* the tracker covers the sky: move up to where the lights are */
  if(sc&&fin&&fin.getBoundingClientRect().top<-90)scrollTo({top:scrollY+fin.getBoundingClientRect().top,behavior:reduce?'auto':'smooth'});
  if(sc){sc.aurora(15);sc.spell('2027');sc.fireworks(18);setTimeout(function(){if(sc.state.name==='2027')sc.toTree()},14000)}else confetti(null);
  setTimeout(function(){playing=false},14500)}
X.on('found',function(s){
  if(!LIST.some(o=>o.id===s.id))return;tracker();const n=count();X.sound.ping(n+2);
  if(n<TOTAL){idle();setTimeout(()=>toast('惊喜 '+n+'/'+TOTAL+' · '+s.name),300);return}
  due=true;idle();if(finaleSeen){setTimeout(finale,1600);toast(n+'/'+TOTAL+' · 全找到了')}else toast(n+'/'+TOTAL+' · 全找到了','去看看',()=>fin&&fin.scrollIntoView({behavior:reduce?'auto':'smooth'}))});
vis(fin,function(v){finaleSeen=v;if(v&&due)setTimeout(finale,500)},{threshold:.35});
if(count()===TOTAL&&store.get('xmasFinale')!=='1')due=true;
if(TOTAL!==X.SURPRISES.length){const h=fin&&fin.querySelector('.eggs h2');if(h)h.textContent='这一页藏了 '+TOTAL+' 个惊喜'}
tracker();idle();

/* ---------- midnight, Dec 25: only for pages open at that moment ---------- */
function midnight(){
  midnightDue=false;X.TODAY=X.today();const w=words();title(w);sawMid=true;store.set('xmasMidnight','1');dial();const d=$('dial');if(d)d.classList.remove('pre','play');if($('rPast'))$('rPast').textContent=past();tracker();idle();
  const go=function(){if(!sc){confetti(null);return}sc.words(w);sc.toTree();sc.flash(.9);sc.aurora(16);sc.fireworks(24);if(!reduce)sc.meteor(8)};
  X.say('零点到了，Merry Christmas');
  if(sc&&sc.state.covered){confetti(null);toast('零点到了，Merry Christmas','看烟花',function(){scrollTo({top:0,behavior:reduce?'auto':'smooth'});setTimeout(go,reduce?0:900)})}else{go();toast('零点到了，Merry Christmas')}
}

/* ---------- the same surprises from the keyboard ---------- */
(function(){
  const star=$('kbStar'),day=$('kbDay'),tree=$('glassTree');
  if(!sc){if(star)star.hidden=true;if(day)day.hidden=true}
  else{
    if(star)star.addEventListener('click',function(){scrollTo({top:0,behavior:'auto'});sc.meteor(12);sc.flash(.8);X.find('meteor');X.say('流星雨')});
    if(day)day.addEventListener('click',function(){const s=$('scene');scrollTo({top:s.offsetTop+(s.offsetHeight-innerHeight)*.95,behavior:'auto'});setTimeout(function(){sc.wave(X.DEC25);X.find('day25');X.say('12 月 25 日，圣诞节')},500)});
  }
  if(tree){if(!X.glass.ok){tree.removeAttribute('tabindex');return}
    let on=false;const set=function(v){if(on===v)return;on=v;if(X.glass.hold)X.glass.hold(v)};
    tree.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();if(reduce)X.glass.wave();else set(true)}});
    tree.addEventListener('keyup',()=>set(false));tree.addEventListener('blur',()=>set(false))}
})();

/* ---------- small things ---------- */
let typed='';
addEventListener('keydown',function(e){if(e.ctrlKey||e.metaKey||e.altKey||e.key.length!==1||/^(input|textarea|select)$/i.test(e.target.tagName||''))return;typed=(typed+e.key.toLowerCase()).slice(-4);if(typed==='snow'&&sc){typed='';sc.blizzard()}});
document.addEventListener('visibilitychange',function(){document.title=document.hidden?'灯给你留着 · '+NAME:BASE_TITLE;if(!document.hidden&&midnightDue)setTimeout(midnight,600)});
console.log('%cMerry Christmas%c\n源码没有压缩，随便看。\n页面里藏了 '+TOTAL+' 个惊喜，另外一个只在 12 月 25 日零点出现。','font:900 32px "Noto Sans SC",sans-serif;color:#FFC45A;background:#0B0A0D;padding:10px 18px;border-radius:12px','font:14px/1.8 sans-serif');

/* ================= go ================= */
const to=nameInHash();greet(to);tick();
if(sc)sc.start(words(),function(){if(to&&sc.state.p<=.02)arrive(to)});
X.page={confetti:confetti,midnight:midnight,finale:finale,toast:toast,makeCard:makeCard,sheet:sheet};
})();
