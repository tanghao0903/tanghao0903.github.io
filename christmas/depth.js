/* Christmas 2026 · depth for the flat parts of the page.
   1 cards marked .tilt lean toward the pointer in real CSS perspective, with their contents on separate layers
   2 the 清宫诡事录 picture becomes a 3D photo: a hand-made depth map moves sky, palace, snow and figure apart
   Both follow the mouse; on phones they follow scrolling (and the phone's own tilt where the browser allows it). */
(function(){
'use strict';
const X=window.XMAS,{clamp}=X,reduce=X.reduce;if(reduce)return;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;

/* ---------- 1 · leaning cards ---------- */
document.querySelectorAll('.tilt').forEach(function(el){
  let rx=0,ry=0,tx=0,ty=0,vx=0,vy=0,raf=0,on=false;
  const max=+el.dataset.tilt||7;
  function frame(){
    vx+=(tx-rx)*.09;vy+=(ty-ry)*.09;vx*=.78;vy*=.78;rx+=vx;ry+=vy;
    el.style.setProperty('--rx',rx.toFixed(2)+'deg');el.style.setProperty('--ry',ry.toFixed(2)+'deg');
    el.style.setProperty('--px',(ry/max).toFixed(3));el.style.setProperty('--py',(-rx/max).toFixed(3));
    raf=on||Math.abs(vx)+Math.abs(vy)+Math.abs(rx-tx)+Math.abs(ry-ty)>.02?requestAnimationFrame(frame):0;
  }
  const go=()=>{if(!raf)raf=requestAnimationFrame(frame)};
  if(fine){
    el.addEventListener('pointermove',function(e){const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
      ty=clamp(x,-.5,.5)*2*max;tx=-clamp(y,-.5,.5)*2*max*.8;on=true;el.classList.add('lean');
      el.style.setProperty('--mx',(e.clientX-b.left).toFixed(0)+'px');el.style.setProperty('--my',(e.clientY-b.top).toFixed(0)+'px');go()});
    el.addEventListener('pointerleave',function(){tx=ty=0;on=false;el.classList.remove('lean');go()});
  }
});

/* ---------- 2 · the 3D photo ---------- */
const host=document.querySelector('.photo3d');if(!host)return;
const img=host.querySelector('img'),cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');
const gl=cv.getContext('webgl',{alpha:false,antialias:false});if(!gl)return;
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
/* march along the view offset until the ray meets the depth surface, so near things hide far things cleanly */
const FS=`precision highp float;varying vec2 v;uniform sampler2D uI,uD;uniform vec2 uO,uC;uniform float uX;
void main(){
  vec2 q=vec2(v.x,1.-v.y);q=(q-.5)*uC*.93+vec2(uX,.5);
  float l=1.;vec2 s=vec2(0.);float d=0.;
  for(int i=0;i<18;i++){l=1.-float(i)/17.;s=q-uO*(l-.42);d=texture2D(uD,s).r;if(d>=l)break;}
  vec3 c=texture2D(uI,s).rgb;
  gl_FragColor=vec4(c,1.);
}`;
let prog;
try{prog=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(function(a){const s=gl.createShader(a[0]);gl.shaderSource(s,a[1]);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)});gl.linkProgram(prog)}
catch(e){console.warn('photo:',e.message);return}
gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const a=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const uO=gl.getUniformLocation(prog,'uO'),uC=gl.getUniformLocation(prog,'uC'),uX=gl.getUniformLocation(prog,'uX');gl.uniform1i(gl.getUniformLocation(prog,'uI'),0);gl.uniform1i(gl.getUniformLocation(prog,'uD'),1);
/* depth map of keyart.jpg, drawn by hand: 0 = far (sky), 1 = near. Coordinates are fractions of the picture. */
function depthMap(){
  const w=480,h=270,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),g=v=>'rgb('+[v,v,v].map(n=>Math.round(n*255)).join()+')';
  const poly=(pts,v,b)=>{x.filter='blur('+b+'px)';x.fillStyle=typeof v==='number'?g(v):v;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0]*w,p[1]*h));x.closePath();x.fill()};
  x.fillStyle=g(.04);x.fillRect(0,0,w,h);
  poly([[-.05,.57],[.15,.61],[.15,.8],[-.05,.8]],.2,2);                                         /* far wall */
  poly([[.06,.42],[.13,.31],[.28,.27],[.3,.17],[.33,.2],[.84,.15],[.84,.1],[.87,.15],[1.05,.24],[1.05,.72],[.15,.72],[.15,.5]],.34,1.5);   /* palace */
  const gr=x.createLinearGradient(0,.66*h,0,h);gr.addColorStop(0,g(.36));gr.addColorStop(.35,g(.56));gr.addColorStop(1,g(.95));
  poly([[-.05,.74],[.2,.73],[.4,.7],[1.05,.7],[1.05,1.05],[-.05,1.05]],gr,3);                         /* snow */
  poly([[.09,.63],[.22,.6],[.4,.63],[.4,.74],[.09,.76]],.42,2);poly([[.64,.6],[1.05,.58],[1.05,.77],[.62,.78]],.44,2);        /* railings */
  poly([[.225,.495],[.29,.495],[.3,.55],[.315,.6],[.352,.615],[.352,.705],[.31,.71],[.297,.78],[.3,.9],[.188,.9],[.2,.7],[.205,.58]],.66,1.1);   /* the figure and lantern, a little wider than they are so their edges stay clean */
  poly([[.795,.875],[.88,.875],[.875,1.05],[.8,1.05]],.92,1.6);                                      /* bucket */
  return c;
}
function tex(unit,src){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(q=>gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]))}
let W=0,H=0,ox=0,oy=0,tx=0,ty=0,gx=0,gy=0,vis=false,raf=0,ready=false,t=0;
function size(){const w=host.clientWidth,h=host.clientHeight;if(!w)return;const d=Math.min(devicePixelRatio||1,1.5);W=w;H=h;cv.width=Math.round(w*d);cv.height=Math.round(h*d);gl.viewport(0,0,cv.width,cv.height);
  const ia=16/9,ba=w/h;const c=ba<ia?ba/ia:1;gl.uniform2f(uC,c,ba<ia?1:ia/ba);
  gl.uniform1f(uX,clamp(.36,c*.5,1-c*.5))}   /* on narrow screens frame the figure and the lantern, not the middle of the roof */
function frame(){
  raf=0;paint();if(vis)raf=requestAnimationFrame(frame)}
function paint(){
  t+=.016;const b=host.getBoundingClientRect(),sc=clamp((b.top+b.height/2)/innerHeight-.5,-1,1);
  const wx=tx+gx+Math.sin(t*.5)*.18,wy=ty+gy+sc*.9;ox+=(wx-ox)*.07;oy+=(wy-oy)*.07;
  gl.uniform2f(uO,ox*.029,oy*.024);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
function boot(){
  if(ready)return;ready=true;cv.addEventListener('webglcontextlost',function(){vis=false;host.classList.remove('live');cv.remove()});try{tex(0,img);tex(1,depthMap())}catch(e){return}
  img.after(cv);const fit=function(){size();paint()};fit();host.classList.add('live');new ResizeObserver(fit).observe(host);
  new IntersectionObserver(es=>es.forEach(function(e){vis=e.isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(frame)}),{rootMargin:'60px'}).observe(host);
}
if(fine){host.addEventListener('pointermove',function(e){const b=host.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5)*2;ty=((e.clientY-b.top)/b.height-.5)*2});host.addEventListener('pointerleave',function(){tx=ty=0})}
else addEventListener('deviceorientation',function(e){if(e.gamma===null)return;gx=clamp(e.gamma/28,-1,1);gy=clamp((e.beta-45)/34,-1,1)});
if(img.complete&&img.naturalWidth)boot();else img.addEventListener('load',boot);
})();
