/* New Year 2027 · the countdown on the old home page, and the moment that page loses its power.

   A dial over the name: the sun climbs it all through the last days, on a scale that runs 30 days, 7 days, 1 day, 1 hour,
   10 minutes, and docks in the ring at the top at 23:59, exactly where the ball comes down a moment later (stage.js).
   For the last ten minutes the dial zooms in to minutes, and you can see the sun move.
   The dial is made of the page's own parts: HUD cyan, Orbitron, the terminal line, the liquid metal. */
(function(){
'use strict';
var NY=window.NY=window.NY||{},doc=document,root=doc.documentElement;
var MIN=60,HOUR=3600,DAY=86400,GO=62.4;           /* GO: the farewell starts by itself, so the stage (61.4) fades in over black and not over it */
var MARKS=[[30*DAY,'30 天'],[7*DAY,'7 天'],[DAY,'1 天'],[HOUR,'1 小时'],[10*MIN,'10 分'],[MIN,'23:59']];   /* evenly spaced on the dial, logarithmic in between */
var CLOSE=[[10*MIN,'23:50'],[9*MIN],[8*MIN],[7*MIN],[6*MIN],[5*MIN,'23:55'],[4*MIN],[3*MIN],[2*MIN],[MIN,'23:59']];
var FINE=[25,20,15,10,6,5,4,3,2].map(function(n){return n*DAY}).concat([12,6,3,2].map(function(n){return n*HOUR}),[50,40,30,20,9,8,7,6,5,4,3,2].map(function(n){return n*MIN}));
function $(s){return doc.querySelector(s)}
function make(tag,cls,html){var e=doc.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e}
function two(n){return(n<10?'0':'')+n}
function f1(n){return n.toFixed(1)}

/* where a time is on the climb, 0 (30 days or more) .. 1 (23:59); zoomed in, 0 is 23:50 and earlier times are off the dial */
function climb(l){
  var p=1;
  for(var i=1;i<MARKS.length;i++)if(l>=MARKS[i][0]){
    var a=MARKS[i-1][0],b=MARKS[i][0];p=(i-1+NY.clamp(Math.log(a/l)/Math.log(a/b),0,1))/(MARKS.length-1);break}
  return zoom?NY.mix(p,Math.min(1,(10*MIN-l)/(9*MIN)),zoom):p}

var box,arc,sun,trail,grad,ping,num,read,cells=[],form='',phase='',said='',timer=0,zoom=0,G=null,lastX='',lastMin=-1,gone=null,moved=-1e9;

/* ---------- the dial: an arc as wide as the name ---------- */
function at(p,out){var t=(p-1)*G.a,r=G.R+(out||0);return[G.w/2+Math.sin(t)*r,G.R-Math.cos(t)*r]}      /* p over 1 is the far side */
function pt(p,out){return at(p,out).map(f1).join(' ')}
function layout(){
  if(!box)return;
  var name=$('.glitch'),w=Math.min(innerWidth-48,Math.max(name?name.offsetWidth:0,300));
  box.style.setProperty('--w',w+'px');w=box.clientWidth;var phone=w<520;
  var s=phone?w*.15:Math.min(w*.1,innerHeight*.125),r=parseFloat(getComputedStyle(box).getPropertyValue('--r'))||9;
  G={w:w,R:(w*w/4+s*s)/(2*s),r:r};G.a=Math.asin(w/2/G.R);
  var line='M'+pt(0)+'A'+f1(G.R)+' '+f1(G.R)+' 0 0 1 '+pt(2),ticks='',big='',text='',l=NY.left(),p=climb(l);
  var fine=FINE;if(zoom)for(fine=[],l=10*MIN;l>MIN;l-=phone?30:15)fine.push(l);
  fine.forEach(function(l){var q=climb(l);if(q>=0)ticks+='M'+pt(q,3)+'L'+pt(q,7)+'M'+pt(2-q,3)+'L'+pt(2-q,7)});
  (zoom?CLOSE:MARKS).forEach(function(m){var q=climb(m[0]),c;if(q<0)return;
    if(q<1)big+='M'+pt(q,2)+'L'+pt(q,12)+'M'+pt(2-q,2)+'L'+pt(2-q,12);
    if(m[1]&&(!phone||zoom)){c=at(q,r+(q<1?14:16));text+='<text class="'+(p>=q?'on':'')+'" x="'+f1(phone?Math.max(-2,c[0]):c[0])+'" y="'+f1(c[1]+4)+'">'+m[1]+'</text>'}});
  arc.innerHTML='<defs><linearGradient id="c27-l" gradientUnits="userSpaceOnUse" x1="0" x2="'+w+'"><stop offset="0" stop-color="#00f0ff" stop-opacity=".25"/><stop offset=".12" stop-color="#00f0ff"/><stop offset=".5" stop-color="#00f0ff"/><stop offset=".56" stop-color="#00f0ff" stop-opacity=".45"/><stop offset="1" stop-color="#00f0ff" stop-opacity="0"/></linearGradient>'+
    '<linearGradient id="c27-k" gradientUnits="userSpaceOnUse" x1="0" x2="'+w+'"><stop offset="0" stop-color="#07060b" stop-opacity=".5"/><stop offset=".5" stop-color="#07060b" stop-opacity=".5"/><stop offset=".9" stop-color="#07060b" stop-opacity="0"/></linearGradient>'+
    '<linearGradient id="c27-t" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FF3D14" stop-opacity="0"/><stop offset="1" stop-color="#FF3D14"/></linearGradient></defs>'+
    '<g fill="none"><path d="'+line+'" stroke="url(#c27-k)" stroke-width="7"/><path d="'+line+'" stroke="url(#c27-l)" stroke-width="1.5"/>'+
    '<path d="'+ticks+'" stroke="url(#c27-l)" stroke-opacity=".6"/><path d="'+big+'" stroke="url(#c27-l)" stroke-width="1.5"/>'+
    '<path class="c27-trail" stroke="url(#c27-t)" stroke-width="3"/>'+
    '<circle cx="'+w/2+'" cy="0" r="'+(r+5)+'" fill="#07060b" stroke="#00f0ff" stroke-width="1.5"/></g>'+text;
  trail=arc.querySelector('.c27-trail');grad=arc.querySelector('#c27-t');
  ping.style.transform='translate('+w/2+'px,0)';
  lastX='';climbTo(p,true);
}
function climbTo(p,jump){
  var c=at(p),x='translate('+c[0].toFixed(2)+'px,'+c[1].toFixed(2)+'px)';if(x===lastX)return;lastX=x;
  sun.style.transition=jump||NY.reduce?'none':'transform 1s linear';sun.style.transform=x;
  var q=Math.max(0,p-.2),b=at(q);
  trail.setAttribute('d','M'+pt(q)+'A'+f1(G.R)+' '+f1(G.R)+' 0 0 1 '+pt(p));
  grad.setAttribute('x1',f1(b[0]));grad.setAttribute('y1',f1(b[1]));grad.setAttribute('x2',f1(c[0]));grad.setAttribute('y2',f1(c[1]));
}

/* ---------- the numbers ---------- */
function split(s){return{d:Math.floor(s/DAY),h:Math.floor(s%DAY/HOUR),m:Math.floor(s%HOUR/MIN),s:s%MIN}}
function phaseOf(s){return s>=DAY?'far':s>=HOUR?'day':s>10*MIN?'hour':'ten'}
function digits(s){var t=split(s),p=phaseOf(s);return(p==='far'?''+t.d:'')+(p==='far'||p==='day'?two(t.h):'')+two(t.m)+two(t.s)}
function build(s){
  var p=phaseOf(s),days=(''+split(s).d).length;
  var groups=p==='ten'?[[2,''],[2,'']]:[[days,'天'],[2,'时'],[2,'分'],[2,'秒']].slice(p==='far'?0:p==='day'?1:2);
  num.innerHTML=groups.map(function(g){return'<span>'+'<i></i>'.repeat(g[0])+(g[1]?'<u>'+g[1]+'</u>':'')+'</span>'}).join(p==='ten'?'<s>:</s>':'');
  num.style.fontSize=p==='far'&&days>2?'calc(var(--d)*.88)':'';
  cells=[].slice.call(num.querySelectorAll('i'));
}
function show(s){
  var text=digits(s);
  for(var i=0;i<cells.length;i++)if(cells[i].textContent!==text[i]){cells[i].textContent=text[i];
    if(phase!=='far'&&!NY.reduce&&cells[i].animate)cells[i].animate([{opacity:.7,transform:'scaleY(.9)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'})}
  var min=Math.ceil(s/MIN);if(min!==lastMin){lastMin=min;var t=split(min*MIN);           /* screen readers get minutes, and only when they ask */
    read.textContent='距 2027 年还有 '+(t.d?t.d+' 天 ':'')+(t.h?t.h+' 小时 ':'')+(t.m?t.m+' 分钟':'')}
}

/* change something in the column, then let everything below slide to its new place instead of jumping */
function slide(change){
  var col=box.parentNode,kids=[].slice.call(col.children),was=kids.map(function(k){return k.getBoundingClientRect().top});
  change();
  if(NY.reduce||!col.animate)return;
  kids.forEach(function(k,i){var d=was[i]-k.getBoundingClientRect().top;
    if(k!==box&&was[i]&&Math.abs(d)>1&&Math.abs(d)<400)k.animate([{transform:'translateY('+d+'px)'},{transform:'none'}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'})})}

/* ---------- the terminal line: the page speaks through it, like it always did ---------- */
function say(html,then){
  if(said===html)return;said=html;
  var term=$('#term');if(!term)return;
  (function ready(){                                         /* let the page finish its own greeting first */
    if(said!==html||gone)return;
    if(!/访客$/.test(term.textContent)&&!term.dataset.c27){setTimeout(ready,300);return}
    setTimeout(function(){
      var cur=term.querySelector('.cursor')||make('span','cursor'),i=0;term.dataset.c27=1;
      (function type(){
        if(said!==html||gone)return;
        var c=html.charAt(i);if(c==='<')i=html.indexOf('>',i)+1;else if(c==='&')i=html.indexOf(';',i)+1;else i++;
        if(NY.reduce)i=html.length;
        term.innerHTML=html.slice(0,i);term.appendChild(cur);
        if(i<html.length)setTimeout(type,40);else if(then)then(term)})();
    },term.dataset.c27?0:1600)})();
}
function soundButton(term){
  if(!NY.js)return;
  NY.js('sound.js').then(function(){
    if(gone||!NY.sound||!NY.sound.button||$('.c27-snd'))return;
    var b=NY.sound.button(true);b.classList.add('c27-snd');slide(function(){term.appendChild(b)})})}

/* ---------- the last ten minutes ---------- */
/* a ripple in the liquid, dropped where the ball will come from: metal.js only listens to the pointer, so give it one */
function ripple(s){
  if(NY.reduce||performance.now()-moved<4000||!window.PointerEvent)return;
  if(s>5*MIN?s%10:s>2*MIN?s%4:0)return;
  dispatchEvent(new PointerEvent('pointermove',{clientX:innerWidth/2+(s%2?9:-9),clientY:2}))}
function ready(s){
  var k=1-NY.clamp((s-MIN)/(9*MIN),0,1),m=$('#metal'),sw=$('.fx.sweep');
  if(m)m.style.opacity=(1-.5*k).toFixed(2);                  /* the house lights go down */
  var a=sw&&sw.getAnimations&&sw.getAnimations()[0];if(a&&a.updatePlaybackRate&&s%5===0)a.updatePlaybackRate(1+2*k);
  ripple(s);                                                 /* and every second a ring closes in on the dock */
  if(!NY.reduce&&ping.animate)ping.animate([{opacity:0,transform:'translate('+G.w/2+'px,0) scale('+(1.8+k)+')'},{opacity:.8,transform:'translate('+G.w/2+'px,0) scale(1)'}],{duration:620,easing:'cubic-bezier(.3,.6,.2,1)'});
}

/* 23:50: the dial goes from days to minutes */
function zoomIn(){
  if(NY.reduce){zoom=1;return layout()}
  var t0=performance.now();(function step(now){if(gone)return;var t=NY.clamp((now-t0)/1600,0,1);zoom=NY.smooth(0,1,t)||.001;layout();if(t<1)requestAnimationFrame(step)})(t0)}

function tick(){
  clearTimeout(timer);if(gone||!box)return;
  var l=NY.left();if(l<=GO&&NY.stage){leave();return}
  var s=Math.max(0,Math.ceil(l)),p=phaseOf(s),f=p+digits(s).length;
  if(f!==form){
    var first=!form;form=f;phase=p;
    if(first&&p==='ten')zoom=1;
    var change=function(){box.dataset.p=root.dataset.c27=p;build(s);layout()};
    if(first)change();else{slide(change);if(p==='ten')zoomIn();num.animate&&num.animate([{opacity:0},{opacity:1}],{duration:700})}
    if(p==='ten')say('&gt; <b>23:59</b> 起，最后一分钟会接管这一页，先别走',soundButton);
    else if(p!=='far')say('&gt; 今晚 <b>23:59</b> 回到这里，一起跨年');
  }
  show(s);climbTo(climb(l),false);
  if(p==='ten')ready(s);
  if(!doc.hidden&&l>0)timer=setTimeout(tick,Math.min(l-Math.ceil(l)+1,l>GO&&NY.stage?l-GO:1)*1000+4);
}

function mount(){
  var col=$('#old .hello');if(!col||box||gone||NY.left()<=0)return;
  box=make('div','c27-box');
  arc=doc.createElementNS('http://www.w3.org/2000/svg','svg');arc.setAttribute('class','c27-arc');arc.setAttribute('aria-hidden','true');
  ping=make('i','c27-ping');sun=make('div','c27-sun','<i></i><b></b>');
  var lab=make('div','c27-lab','距<b>2027</b>还有');num=make('div','c27-num');read=make('time','c27-sr');read.dateTime='2027-01-01T00:00';
  [ping,sun,lab,num].forEach(function(e){e.setAttribute('aria-hidden','true')});
  [arc,ping,sun,lab,num,read].forEach(function(e){box.appendChild(e)});
  var top=col.querySelector('.welcome'),was=top?top.getBoundingClientRect().top:0;
  col.insertBefore(box,col.firstChild);col.classList.add('c27');tick();
  if(!NY.reduce&&box.animate){                               /* the script may arrive after the page has settled: slide, don't jump */
    var d=was-(top?top.getBoundingClientRect().top:0);
    if(doc.body.classList.contains('ready')&&Math.abs(d)<300)[].forEach.call(col.children,function(k){if(k!==box)k.animate([{transform:'translateY('+d+'px)'},{transform:'none'}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'})});
    box.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'})}
  addEventListener('resize',layout);
  if(doc.fonts&&doc.fonts.ready){doc.fonts.ready.then(layout);if(doc.fonts.addEventListener)doc.fonts.addEventListener('loadingdone',function(){if(!gone)layout()})}
  addEventListener('pointermove',function(e){if(e.isTrusted)moved=performance.now()},{passive:true});
  doc.addEventListener('visibilitychange',function(){if(!doc.hidden)tick()});
}

/* ---------- the farewell, 1.4 s ---------- */
/* The power goes. The page flickers twice, folds into one bright line like an old tube, the line swings up to twelve
   like the hand of a clock, and the little sun, the last thing still lit, drops down it and below the horizon. */
function leave(){
  if(gone)return gone;
  clearTimeout(timer);
  var old=$('#old'),done;
  gone=new Promise(function(r){done=r});
  if(!old||!old.animate){if(old)old.style.visibility='hidden';doc.body.style.background='#000';done();return gone}
  old.inert=true;
  var W=innerWidth,H=innerHeight,T=1400,css='position:fixed;pointer-events:none;';
  var dark=make('div'),top=make('div');                      /* dark: behind the words, over the liquid. top: over everything */
  dark.style.cssText=css+'inset:0;z-index:2;background:#000;opacity:0';top.style.cssText=css+'inset:0;z-index:6;overflow:hidden';
  old.appendChild(dark);old.appendChild(top);
  function go(sel,frames,from,to,ease){                      /* from, to in seconds */
    var a=null;(typeof sel==='string'?old.querySelectorAll(sel):[sel]).forEach(function(e){if(e)a=e.animate(frames,{delay:from*1000,duration:(to-from)*1000,easing:ease||'ease-out',fill:'both'})});return a}
  function end(){
    top.style.background='#000';top.textContent='';
    var m=$('#metal'),gl=m&&(m.getContext('webgl')||m.getContext('experimental-webgl')),x=gl&&gl.getExtension('WEBGL_lose_context');
    if(x)x.loseContext();                                    /* the liquid would go on drawing for ever, even off the page */
    done()}
  /* if 2027 can't be loaded, boot.js goes back to this page: turn the lights on again */
  var on=root.classList.contains('nystage');new MutationObserver(function(_,o){if(root.classList.contains('nystage')){on=true;return}if(!on)return;o.disconnect();if(!doc.contains(old))return;
    lights()}).observe(root,{attributes:true,attributeFilter:['class']});
  function lights(){
    old.inert=false;dark.remove();top.remove();if(box)box.remove();delete root.dataset.c27;
    old.getAnimations({subtree:true}).forEach(function(a){if(!a.animationName&&!a.transitionProperty)a.cancel()});
    [].forEach.call(old.querySelectorAll('.c27'),function(e){e.classList.remove('c27')});
    var m=$('#metal'),n=make('canvas');n.id='metal';n.setAttribute('aria-hidden','true');if(m)m.remove();old.insertBefore(n,old.firstChild)}      /* a fresh one for metal.js */
  setTimeout(end,T+20);

  if(NY.reduce){go(top,[{background:'rgba(0,0,0,0)'},{background:'#000'}],0,1.1,'linear');return gone}

  go(dark,[{opacity:0},{opacity:.72,offset:.16},{opacity:.3,offset:.34},{opacity:.9,offset:.6},{opacity:1}],0,.55,'linear');
  $('.hero').animate([{opacity:0}],{delay:500,duration:300,fill:'forwards',pseudoElement:'::before'});
  go('.hud .t',[{opacity:0}],0,.16);
  go('.hud .tl',[{transform:'none'},{transform:'translate(-60px,-60px)'}],.1,.48,'cubic-bezier(.6,0,.9,.4)');
  go('.hud .tr',[{transform:'none'},{transform:'translate(60px,-60px)'}],.1,.48,'cubic-bezier(.6,0,.9,.4)');
  go('.hud .bl',[{transform:'none'},{transform:'translate(-60px,60px)'}],.1,.48,'cubic-bezier(.6,0,.9,.4)');
  go('.hud .br',[{transform:'none'},{transform:'translate(60px,60px)'}],.1,.48,'cubic-bezier(.6,0,.9,.4)');
  /* circuits drop out from the bottom up */
  ['.studio','.feat','.enter','.term','.sub','.welcome','.tag'].forEach(function(s,i){go(s,[{opacity:0}],.04+i*.055,.14+i*.055)});
  go('.c27-lab',[{opacity:0}],.3,.42);go('.c27-num',[{opacity:0}],.36,.5);go('.c27-arc',[{opacity:0}],.4,.56);

  /* the name */
  var name=$('.glitch'),b=name.getBoundingClientRect(),y=b.top+b.height/2,line=make('div'),len=Math.max(W,2*Math.max(y,H-y))+80;
  go(name,[{opacity:1},{opacity:.3,offset:.2},{opacity:1,offset:.42},{opacity:.4,offset:.66},{opacity:1}],.06,.5,'linear');
  name.animate([{transform:'scale(1,1)'},{transform:'scale(1.05,.012)'}],{delay:500,duration:170,easing:'cubic-bezier(.7,0,.9,.5)',fill:'both'});
  name.animate([{opacity:1},{opacity:0}],{delay:650,duration:30,fill:'forwards'});
  line.style.cssText='position:absolute;left:'+(W/2-len/2)+'px;top:'+(y-1)+'px;width:'+len+'px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#8ff8ff 8%,#fff 30%,#fff 70%,#8ff8ff 92%,transparent);box-shadow:0 0 14px 1px rgba(0,240,255,.75)';
  top.appendChild(line);
  var n=b.width/len;
  line.animate([{opacity:0,transform:'rotate(0deg) scale('+n*.9+',3)'},{opacity:1,transform:'rotate(0deg) scale('+n*1.08+',2.6)',offset:.1,easing:'ease-out'},
    {opacity:1,transform:'rotate(0deg) scale('+n*.8+',1)',offset:.27,easing:'cubic-bezier(.65,0,.25,1)'},{opacity:1,transform:'rotate(90deg) scale(1,1)',offset:.68},
    {opacity:1,transform:'rotate(90deg) scale(1,1)',offset:.76,easing:'ease-in'},{opacity:0,transform:'rotate(90deg) scale(1,1)'}],{delay:600,duration:800,fill:'both'});

  /* the sun */
  var from=sun?sun.getBoundingClientRect():null,r=G?G.r:9,sy=from?from.top:Math.max(40,b.top-150),ball=make('div');
  ball.style.cssText='position:absolute;left:'+(W/2-r)+'px;top:'+(sy-r)+'px;width:'+2*r+'px;height:'+2*r+'px;border-radius:50%;background:#FF3D14;box-shadow:0 0 '+r+'px rgba(255,61,20,.9),0 0 '+r*4+'px rgba(255,61,20,.45)';
  top.appendChild(ball);if(sun)sun.style.visibility='hidden';
  if(!sun)go(ball,[{opacity:0},{opacity:1}],.1,.5);
  ball.animate([{transform:'translate('+(from?from.left-W/2:0)+'px,0)'},{transform:'none'}],{duration:500,easing:'ease-in-out',fill:'backwards'});
  ball.animate([{transform:'none'},{transform:'translateY('+(H-sy+r*5)+'px)'}],{delay:1090,duration:300,easing:'cubic-bezier(.5,0,1,.6)',fill:'forwards'});
  return gone}

NY.chip={mount:mount,leave:leave};
})();
