/* New Year 2027 · clock, loader and director for the home page.

   before        the old home page, with a countdown on it            chip.js
   23:59:00      the old page powers down; sixty pictures, sixty places   stage.js
   00:00:00      the flat page falls over and is Times Square; up from there into orbit, and the sun rises over the new page     cross.js + cross-*.js
                 where that can't run: one flash, then fireworks over the new page     stage.js -> home.js + sky.js + hero.js, confetti.js
   afterwards    the 2027 home page, straight away                        home.js + sky.js + hero.js

   Midnight is the visitor's own midnight. /?day=2026-12-31T23:58:50 previews any moment; the clock runs on from there
   (index.html reads ?day= and leaves the offset in NY.skew).
   Every module is optional: if one can't be loaded the others still get the visitor into 2027. */
(function(){
'use strict';
var NY=window.NY=window.NY||{},doc=document,root=doc.documentElement,V='?v=1';
if(NY.skew===undefined)NY.skew=0;
NY.target=+new Date(2027,0,1);
NY.now=function(){return Date.now()+NY.skew};
NY.left=function(){return(NY.target-NY.now())/1000};        /* seconds to midnight; negative once it is 2027 */
NY.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
NY.touch=matchMedia('(pointer: coarse)').matches;
NY.clamp=function(v,a,b){return v<a?a:v>b?b:v};
NY.mix=function(a,b,t){return a+(b-a)*t};
NY.smooth=function(a,b,v){var x=NY.clamp((v-a)/(b-a),0,1);return x*x*(3-2*x)};
NY.PAPER='#FFFFFF';NY.INK='#0B0B0F';NY.SUN='#FF3D14';       /* the 2027 palette: white, black, one vermilion */

/* ---------- loader: every file is loaded once, tried four times, and may be asked for again if all four failed ---------- */
var got={};
function el(make,n,done){var e=make(n);e.onload=function(){done(true)};
  e.onerror=function(){e.remove();if(n<3)setTimeout(function(){el(make,n+1,done)},600*(n+1));else done(false)};doc.head.appendChild(e)}
function url(name,n){return'/2027/'+name+V+(n?'&r='+n:'')}
function once(name,make){return got[name]=got[name]||new Promise(function(r){el(make,0,function(ok){if(!ok)delete got[name];r(ok)})})}
NY.js=function(name){return once(name,function(n){var s=doc.createElement('script');s.src=url(name,n);return s})};
NY.css=function(name){return once(name,function(n){var l=doc.createElement('link');l.rel='stylesheet';l.href=url(name,n);return l})};
function within(p,ms){return Promise.race([p,new Promise(function(r){setTimeout(function(){r(undefined)},ms)})])}
/* call an optional module's method; a missing module or a crash inside one never stops the night */
function call(mod,fn,arg){try{var m=NY[mod];return Promise.resolve(m&&m[fn]?m[fn](arg):undefined).catch(function(e){console.error(e)})}catch(e){console.error(e);return Promise.resolve()}}

/* fonts for 2027: never block anything on them */
function fonts(){if(got.fonts)return;got.fonts=1;var l=doc.createElement('link');l.rel='stylesheet';l.media='print';l.onload=function(){l.media='all'};
  l.href='https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wdth,wght@25..151,1..1000&family=Noto+Sans+SC:wght@400;500;700;900&display=swap';doc.head.appendChild(l)}
/* world.js holds the shared data, so it comes before everything that reads it */
function world(){return NY.js('world.js').then(function(ok){if(!ok)throw new Error('world.js');return ok})}
function after(f){return function(){fonts();return world().then(f,function(){return false})}}
var stageFiles=after(function(){return NY.css('stage.css').then(function(ok){return ok&&NY.js('stage.js')})}),      /* in this order: once NY.stage exists it can be shown */
  homeFiles=after(function(){return Promise.all([NY.css('home.css'),NY.js('home.js'),NY.js('hero.js'),NY.js('sky.js')])}),
  extras=after(function(){return Promise.all([NY.js('sound.js'),NY.js('confetti.js')])});

/* ---------- the old page leaves for good ---------- */
function quench(){                                           /* metal.js would go on drawing for ever, even off the page */
  var m=doc.getElementById('metal'),gl=m&&m.getContext&&(m.getContext('webgl')||m.getContext('experimental-webgl')),x=gl&&gl.getExtension('WEBGL_lose_context');
  if(x)x.loseContext();if(m)m.remove()}
function dropOld(){quench();['old','oldcss','cyber'].forEach(function(id){var e=doc.getElementById(id);if(e)e.remove()});
  root.classList.add('ny27');doc.title='Naza Tang · 2027';
  var t=doc.querySelector('meta[name=theme-color]');if(t)t.content='#07061A'}

/* ---------- 2027 ---------- */
var arrived=false,mounted;
function mountHome(){return mounted=mounted||call('home','mount')}
/* o.live: came through midnight; o.bare: no stage is covering the old page */
function arrive(o){
  if(arrived)return Promise.resolve();arrived=true;fonts();
  /* hero.js and sky.js are optional and mustn't hold the page up; the others are worth waiting for */
  return within(world().catch(function(){}),10000).then(function(){return Promise.all([within(NY.css('home.css'),10000),within(NY.WORLD?NY.js('home.js'):Promise.resolve(false),12000),within(NY.js('hero.js'),4000),within(NY.js('sky.js'),4000)])}).then(function(ok){
    if(!NY.home&&ok[1]){                                     /* it loaded but couldn't run: a browser too old for it keeps the old page */
      if(o.live)location.reload();else if(NY.oldHome)NY.oldHome();return}
    if(!NY.home||ok[0]===false){                             /* offline, or waking up before the Wi-Fi: keep what is on screen and keep trying */
      if(root.classList.contains('ny27'))NY.oldHome();else if(o.bare)root.classList.remove('nystage');
      return new Promise(function(r){setTimeout(r,3000)}).then(function(){arrived=false;return arrive(o)})}
    dropOld();return mountHome().then(function(){root.classList.remove('nystage');call('home','enter',o);NY.js('confetti.js')})});      /* enter() runs on by itself */
}

/* ---------- the last minute ---------- */
/* the sound gets ready ten minutes before; it is heard only by those who switch it on */
var singing=false;
function sing(){if(!singing&&NY.sound&&NY.left()<=600){singing=true;call('sound','auto')}}
var onStage=false,entered=false;
/* the new page and the crossing are built hidden behind the old page; midnight has nothing left to build */
var built=false;
function early(){if(built)return;built=true;homeFiles().then(function(){if(!NY.home){built=false;return}return mountHome().then(function(){return NY.reduce||NY.left()<2?false:NY.js('cross.js')}).then(function(ok){if(ok&&NY.left()>1)call('cross','prepare');paper()})})}
/* confetti belongs to the simpler midnight: only made ready when the crossing isn't */
function paper(){if(NY.cross&&NY.cross.ready)return;if(NY.reduce||!NY.cross||NY.cross.failed||NY.left()<14){if(NY.left()>0)call('confetti','prepare');return}setTimeout(paper,500)}
function finale(){
  if(onStage)return;onStage=true;
  (function curtain(){stageFiles().then(function(){
    var l=NY.left(),late=l<58;
    if(l<=0)return;                                          /* took too long to load; the frame loop below goes straight to 2027 */
    if(!NY.stage){setTimeout(curtain,1000);return}           /* until it is here the old page simply goes on counting */
    entered=true;root.classList.add('nystage');
    if(!late)call('chip','leave');
    setTimeout(quench,4000);                                 /* covered by now */
    call('stage','enter',{late:late})})})();
  extras().then(sing);early();
  var last=-1;
  (function frame(){
    var l=NY.left();
    if(l>0){var s=Math.ceil(l);if(s!==last){last=s;if(s<=60)call('sound','tick',s)}requestAnimationFrame(frame);return}
    midnight(l)})();
}
function midnight(l){
  if(l<-4||!NY.stage||!entered){call('stage','destroy');arrive({live:l>-60,bare:true});return}             /* the tab was asleep at midnight */
  if(l>-1.2&&NY.cross&&NY.cross.ready){var last=null;try{last=NY.stage.still()}catch(e){console.error(e)}if(last&&NY.cross.begin(last)){cross();return}}
  if(NY.cross)call('cross','gone');
  call('sound','zero');call('confetti','launch');
  within(call('stage','zero'),1500).then(function(){return arrive({live:true})})
    .then(function(){requestAnimationFrame(function(){requestAnimationFrame(function(){call('stage','destroy')})})});           /* once the same picture is drawn below */
}

/* The crossing covers everything for the next forty seconds. The new page is laid out behind it while the screen is all cloud, and takes over at sunrise */
function cross(){
  call('sound','zero',{cross:true});arrived=true;fonts();
  requestAnimationFrame(function(){requestAnimationFrame(function(){call('stage','destroy');dropOld()})});
  (function under(){if(!NY.cross.over&&NY.cross.time()<25.45){setTimeout(under,80);return}
    if(!NY.home){arrived=false;arrive({live:true});return}
    mountHome().then(function(){call('home','enter',{live:true,cross:true});NY.js('confetti.js')})})();
}

/* ---------- waiting ---------- */
function wait(){
  var l=NY.left();
  if(l<=0){call('stage','destroy');arrive({live:l>-60,bare:true});return}                       /* slept through midnight */
  if(l<=61.4){finale();return}
  if(l<=900){stageFiles();extras().then(sing);homeFiles()}
  if(l<=100&&NY.stage&&!NY.stage.ready){NY.stage.ready=true;call('stage','prepare')}
  if(l<=240)early();                                          /* well before the last minute, which needs every frame */
  setTimeout(wait,l>120?1000:Math.min(250,Math.max(10,(l-61.4)*1000)));
}
if(NY.left()<=0)arrive({live:false});
else{
  Promise.all([NY.css('chip.css'),NY.js('chip.js')]).then(function(ok){if(ok[0]&&ok[1]&&!onStage)call('chip','mount')});
  wait();
  doc.addEventListener('visibilitychange',function(){var l=NY.left();if(!doc.hidden&&!onStage&&l<=61.4&&l>0)finale()});
}
})();
