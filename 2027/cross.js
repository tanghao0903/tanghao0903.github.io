/* New Year 2027 · the crossing: from the flat page into the world, one camera move without a cut.

     0       the old page, flat as it was, tips over backwards and slams down into the street; Times Square unfolds out of it like a pop-up book
     3       in the crowd, everybody looks up; shells burst over the towers, exactly where sound.js has them
    11.5     one single comet climbs through the held breath
    13       it bursts, and the sparks come back together as 2027
    18       the camera lets go of the ground: past the numerals, over Manhattan, through the clouds
    25.6     low earth orbit. New York and Los Angeles still in the dark, morning running over the other side
    39       the sun comes up in the opening of the 0, and the new page is there

   This file owns the clock, the camera on the ground, the light, the lens and the order of things. What there is to see comes from the parts:
     cross-square.js  the falling page, the street, the towers and their screens, the night behind them
     cross-crowd.js   the people, and the foil in the air
     cross-sparks.js  every firework, and the numerals made of them
     cross-city.js    Manhattan from above, and the clouds
     cross-earth.js   the earth; it stays as the horizon of the new page
   A part is NY.crossParts.<name> = function(R){return{build, update, draw, blend, reflect, warm, end}}; see brief-cross.md.
   One unit is a metre: x right, y up, the camera looks along -z, the street is y=0.
   NY.cross = {prepare(), begin(canvas), skip(), land(f), rest(parent), scroll(p), ready, over} */
(function(){
'use strict';
const NY=window.NY=window.NY||{},doc=document,{clamp,mix,smooth}=NY,exp=Math.exp,sin=Math.sin,cos=Math.cos,tan=Math.tan,PI=Math.PI;
const T={SLAM:1.15,UNFOLD:[.30,1.95],CROWD:[1.15,2.5],GREET:1.7,COMET:11.5,BOOM:13,FORM:[13.9,15.8],LIFT:18,CLOUD:24.7,SWAP:25.6,OPEN:26.7,DAWN:35.5,LAND:37.6,END:39.5};
const GROUND=['square','city','crowd','sparks'],NEED=['square','sparks','earth'],PAGE=22;                      /* PAGE: height of the falling page in metres */

/* ================= numbers ================= */
const M={
  mul:(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp:(f,a,n,z)=>{const k=1/tan(f/2),o=new Float32Array(16);o[0]=k/a;o[5]=k;o[10]=(z+n)/(n-z);o[11]=-1;o[14]=2*z*n/(n-z);return o},
  look:(e,t,u)=>{const z=M.norm(M.sub(e,t)),x=M.norm(M.cross(u,z)),y=M.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-M.dot(x,e),-M.dot(y,e),-M.dot(z,e),1])},
  inv:m=>{const o=new Float32Array(16),a=m,b=[a[0]*a[5]-a[1]*a[4],a[0]*a[6]-a[2]*a[4],a[0]*a[7]-a[3]*a[4],a[1]*a[6]-a[2]*a[5],a[1]*a[7]-a[3]*a[5],a[2]*a[7]-a[3]*a[6],a[8]*a[13]-a[9]*a[12],a[8]*a[14]-a[10]*a[12],a[8]*a[15]-a[11]*a[12],a[9]*a[14]-a[10]*a[13],a[9]*a[15]-a[11]*a[13],a[10]*a[15]-a[11]*a[14]],
    d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
    o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;
    o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;
    o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;
    o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o},
  app:(m,p,w)=>[0,1,2,3].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]*(w===undefined?1:w)),
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b,k)=>[a[0]+b[0]*(k||1),a[1]+b[1]*(k||1),a[2]+b[2]*(k||1)],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* keys [[t,v],...]: a smooth curve through them with no overshoot (monotone cubic); v may be a number or an array */
const curve=(K,t)=>{
  const n=K.length;if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];let i=1;while(K[i][0]<t)i++;
  const one=g=>{const s=j=>j<1||j>n-1?0:(g(K[j][1])-g(K[j-1][1]))/(K[j][0]-K[j-1][0]),m=j=>{const a=s(j),b=s(j+1);return j<1||j>n-2||a*b<=0?0:2*a*b/(a+b)},h=K[i][0]-K[i-1][0],u=(t-K[i-1][0])/h,v=u*u,w=v*u;
    return g(K[i-1][1])*(2*w-3*v+1)+m(i-1)*h*(w-2*v+u)+g(K[i][1])*(3*v-2*w)+m(i)*h*(w-v)};
  return Array.isArray(K[0][1])?K[0][1].map((_,j)=>one(a=>a[j])):one(a=>a)};

/* ================= what the parts are given ================= */
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
layout(std140) uniform Frame{
  mat4 uVP,uV,uP;
  vec4 uEye;                                         /* xyz where the camera is, w the time in seconds since midnight */
  vec4 uView;                                        /* aspect, width and height in pixels, height of one pixel at distance 1 */
  vec4 uMode;                                        /* x 1 while drawing the reflection (drop what is below y=0), y settle 0..1, z quality 0..2, w - */
  vec4 uAmb;                                         /* light from everywhere: the glow of the street */
  vec4 uLP[6];vec4 uLC[6];                           /* fireworks as lamps: position, and linear colour (0: off); a lamp's light at p is LC/(1+d2/w), w in LP.w */
};
const float PI=3.14159265,TAU=6.2831853;
float hash(float n){return fract(sin(n*78.233)*43758.5453);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 lamps(vec3 p,vec3 n,float wrap){vec3 s=vec3(0);for(int i=0;i<6;i++){vec3 d=uLP[i].xyz-p;float q=dot(d,d);s+=uLC[i].rgb*max(0.,(dot(n,d)/sqrt(q)+wrap)/(1.+wrap))/(1.+q/max(uLP[i].w,1.));}return s;}
`;
const FULL='out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
const R={M:M,T:T,PAGE:PAGE,HEAD:HEAD,FULL:FULL,lin:lin,rng:rng,curve:curve,clamp:clamp,mix:mix,smooth:smooth,
  t:0,dt:0,A:1,W:1,H:1,small:false,tier:2,reflecting:false,settle:0,lights:[],amb:[.02,.02,.05],veil:[0,0,0,0],flash:0,expo:1,bloom:1,eye:[0,0,0],
  num:{x:0,y:48,z:-62,w:66,h:19}};
let gl=null,cv=null,wrap=null,ubo=null,fr=new Float32Array(48+16+48),parts={},none=null,P={},G=null,scale=1,dead=false,samples=4,par=null;

/* program(vs,fs): compiled while other things go on; R.use(p) binds it, p.u.<name> are its uniform places */
R.program=(vs,fs,head)=>{const h=head===undefined?HEAD:head,p=gl.createProgram();[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(a=>{const s=gl.createShader(a[0]);gl.shaderSource(s,h+a[1]);gl.compileShader(s);gl.attachShader(p,s)});gl.linkProgram(p);
  return{p:p,u:null,vs:vs,fs:fs}};
R.link=async o=>{                                               /* wait for one program or an array of them */
  for(const q of Array.isArray(o)?o:[o]){while(par&&!gl.isContextLost()&&!gl.getProgramParameter(q.p,par.COMPLETION_STATUS_KHR))await R.nap(8);
    if(!gl.getProgramParameter(q.p,gl.LINK_STATUS)){if(!gl.isContextLost())gl.getAttachedShaders(q.p).forEach(s=>{const l=gl.getShaderInfoLog(s);if(l)console.error('cross shader:',l,(gl.getShaderSource(s)||'').split('\n').slice(0,400).map((x,i)=>i+1+' '+x).filter((x,i)=>l.includes(':'+(i+1)+':')).join('\n'))});throw new Error('cross: '+gl.getProgramInfoLog(q.p))}
    q.u={};const n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(q.p,i),k=a.name.replace(/\[0\]$/,'');q.u[k]=gl.getUniformLocation(q.p,a.name)}
    const b=gl.getUniformBlockIndex(q.p,'Frame');if(b!==gl.INVALID_INDEX)gl.uniformBlockBinding(q.p,b,0)}
  return o};
R.use=q=>{gl.useProgram(q.p);return q.u};
R.nap=ms=>new Promise(r=>setTimeout(r,ms||0));
R.bind=(place,unit,tex,kind)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(kind||gl.TEXTURE_2D,tex);gl.uniform1i(place,unit)};
R.tri=()=>{gl.bindVertexArray(none);gl.drawArrays(gl.TRIANGLES,0,3)};
/* mesh({attributes:[[location,size,Float32Array,divisor]],index}) */
R.mesh=o=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const bufs=o.attributes.map(a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a[2],gl.STATIC_DRAW);gl.enableVertexAttribArray(a[0]);gl.vertexAttribPointer(a[0],a[1],gl.FLOAT,false,0,0);if(a[3])gl.vertexAttribDivisor(a[0],a[3]);return b});
  let n=0,type=0;if(o.index){const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,o.index,gl.STATIC_DRAW);n=o.index.length;type=o.index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}
  gl.bindVertexArray(null);return{v:v,bufs:bufs,n:n,type:type}};
/* an image as a texture; o: {mips, repeat, linear (already linear or data), channels 1|4, flip} */
R.image=async(url,o)=>{o=o||{};const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const b=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:o.flip===false?'none':'flipY'});const t=R.texture(b.width,b.height,o,b);b.close();return t};
R.texture=(w,h,o,src)=>{o=o||{};const t=gl.createTexture(),one=o.channels===1,f=one?gl.R8:o.linear?gl.RGBA8:gl.SRGB8_ALPHA8;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texStorage2D(gl.TEXTURE_2D,o.mips===false?1:Math.floor(Math.log2(Math.max(w,h)))+1,f,w,h);if(src){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,one?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,src);if(o.mips!==false)gl.generateMipmap(gl.TEXTURE_2D)}
  const e=o.repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;[[gl.TEXTURE_MIN_FILTER,o.mips===false?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,e],[gl.TEXTURE_WRAP_T,o.repeatY?gl.REPEAT:o.repeat==='x'?gl.CLAMP_TO_EDGE:e]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
  const an=R.aniso;if(an&&o.mips!==false)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t};
/* additive light in front of or behind things: depth is read, not written */
R.additive=()=>{gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.depthMask(false)};
R.alpha=()=>{gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)};      /* premultiplied */
R.solid=()=>{gl.disable(gl.BLEND);gl.depthMask(true)};
/* a point of the world as CSS pixels on the screen: [x, y, distance in front of the camera] */
R.toScreen=p=>{const q=M.app(R.vp,p);return[(q[0]/q[3]*.5+.5)*R.cssW,(.5-q[1]/q[3]*.5)*R.cssH,q[3]]};

/* ================= the camera on the ground ================= */
/* v: vertical field of view. A phone held upright sees a tall narrow strip of the canyon, so it gets a wider lens */
const tall=()=>smooth(1.15,.62,R.A);
function ground(t){
  const q=tall(),f0=mix(48,58,q),d=PAGE/2/tan(f0*PI/360);R.pageAt=d;
  const S=t<T.LIFT-1?0:clamp((t-T.LIFT+.6)/(T.SWAP-T.LIFT+.6),0,1.2),up=7.755*Math.pow(S,1.4);                      /* the height grows by the same share every second: that is what flying up feels like */
  const eye=[curve([[0,0],[1.2,0],[3,.5],[8,-.5],[12.5,0],[18,0]],t),curve([[0,PAGE/2],[.3,PAGE/2],[2.9,1.72],[6,1.52],[17,1.5]],t),curve([[0,d],[.3,d],[2.9,13],[7,10],[12.5,7],[18,5.5]],t)];
  if(S>0){eye[1]*=exp(up+curve([[20.2,0],[21.2,.42],[22,.012],[22.4,-.17],[22.9,0]],t));      /* up early, then level: the opening stays in front of the lens */
    eye[2]=curve([[17,5.5],[20.2,1],[22,R.num.z],[23.1,-135],[24.2,-230],[25.6,-480]],t);eye[0]+=-.125*R.num.w*curve([[18.5,0],[21.3,1],[22.3,1],[25,0]],t)}      /* through the opening of the 0 */
  const look=curve([[0,0],[.35,0],[1.2,3],[2.9,mix(13,17,q)],[6,mix(17,21,q)],[11.5,mix(20,24,q)],[13.2,mix(29,28,q)],[17.5,mix(29,27,q)],[20,mix(30,29,q)],[21.2,mix(25,24,q)],[21.75,mix(20,19,q)],[22.05,12],[22.9,-22],[24,-46],[25.6,-52]],t);
  const fov=curve([[0,f0],[.35,f0],[2.9,mix(56,70,q)],[11.5,mix(54,70,q)],[13.4,mix(60,76,q)],[16.4,mix(48,74,q)],[17.8,mix(48,74,q)],[21,mix(58,74,q)],[25.6,mix(62,74,q)]],t);
  let yaw=curve([[0,0],[1.3,0],[4.5,-3.2],[8.5,3.4],[11.8,0],[18,0],[22,0],[25.6,-9]],t),roll=curve([[0,0],[3,0],[6,.8],[10,-.7],[13,0],[20,0],[23,-3],[25.6,-1]],t),pitch=look;
  pitch-=(1-q*.5)*11*smooth(18,19.2,t)*(1-smooth(19.6,21,t));      /* a last look at the people falling away below */
  /* held by a hand in a crowd; then two blows: the page on the street, the shell in the sky */
  const hand=smooth(1.8,3.2,t)*(1-smooth(18,19.5,t))*(NY.reduce?0:1);
  pitch+=hand*(.22*sin(t*1.31)+.12*sin(t*2.9+1));yaw+=hand*(.26*sin(t*1.07+2)+.12*sin(t*2.3));roll+=hand*.18*sin(t*.9);
  [[T.SLAM,1.5,5],[T.BOOM+.05,.8,3.4]].forEach(a=>{const e=t-a[0];if(e>0&&e<2){const k=a[1]*exp(-e*a[2]);pitch+=k*sin(e*41);yaw+=k*.5*sin(e*33+1);roll+=k*.6*sin(e*27);eye[1]+=k*.05*sin(e*37)}});
  const a=pitch*PI/180,b=yaw*PI/180,dir=[-sin(b)*cos(a),sin(a),-cos(b)*cos(a)],rr=roll*PI/180,side=[cos(b),0,-sin(b)],up0=M.cross(side,dir),upv=[0,1,2].map(i=>up0[i]*cos(rr)+side[i]*sin(rr));
  return{eye:eye,at:M.add(eye,dir),up:upv,fov:fov*PI/180,near:t<20?.12:clamp(eye[1]*.02,.12,20),far:t<20?3200:60000};
}
R.path=R.ground=ground;
/* the numerals hang between the towers, as wide as the frame allows from where the crowd stands; four cells of equal width */
function numerals(){const c=ground(17);R.num.w=Math.min(66,2*Math.hypot(R.num.z-c.eye[2],R.num.y)*tan(c.fov/2)*R.A*.84);R.num.h=R.num.w/3.44}

/* ================= targets ================= */
function target(w,h,fmt,filter){const t=gl.createTexture(),b=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
  gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t:t,b:b,w:w,h:h}}
function multi(w,h,n){const b=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);
  gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);
  gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);return{b:b,c:c,d:d,w:w,h:h}}
function drop(){if(!G)return;[G.sc,G.mi].concat(G.mips).forEach(x=>{if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.b)}});[G.ms,G.mm].forEach(x=>{if(x){gl.deleteFramebuffer(x.b);gl.deleteRenderbuffer(x.c);gl.deleteRenderbuffer(x.d)}});G=null}
/* the camera's picture may be smaller than the canvas; the canvas itself is as sharp as the pictures deserve */
function size(force){
  const cw=wrap.clientWidth||innerWidth,ch=wrap.clientHeight||innerHeight,dpr=Math.min(devicePixelRatio||1,R.small?1.75:1.6),max=R.small?1.25e6:R.tier>1?3.2e6:2.1e6;
  let k=Math.min(dpr,Math.sqrt(max/(cw*ch)))*scale;const w=Math.max(64,Math.round(cw*k)),h=Math.max(64,Math.round(ch*k));
  R.cssW=cw;R.cssH=ch;if(!force&&G&&G.sc.w===w&&G.sc.h===h)return;
  drop();cv.width=w;cv.height=h;R.W=w;R.H=h;R.A=w/h;
  const mw=w>>1,mh=h>>1;G={ms:multi(w,h,samples),sc:target(w,h,gl.RGBA16F,gl.LINEAR),mips:[]};if(!only){G.mm=multi(mw,mh,Math.min(samples,2));G.mi=target(mw,mh,gl.RGBA16F,gl.LINEAR)}
  let a=w,b=h;for(let i=0;i<6&&Math.min(a,b)>12;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);G.mips.push(target(a,b,gl.RGBA16F,gl.LINEAR))}
  R.mirror=G.mi?G.mi.t:null;numerals()}

/* ================= the lens ================= */
const F_DOWN=`in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 X;uniform float K;vec3 g(vec2 d){vec3 c=texture(uTex,uv+d*X).rgb;return K>0.?c/(1.+max(c.r,max(c.g,c.b))*.10):c;}
void main(){vec3 a=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)),b=g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2))+g(vec2(-2,-2))*.5+g(vec2(2,-2))*.5+g(vec2(-2,2))*.5+g(vec2(2,2))*.5,c=g(vec2(0));vec3 s=a*.14+b*.05+c*.14;if(K>0.)s=max(s-K,vec3(0))+s*.12;o=vec4(min(s,vec3(40.)),1.);}`;
const F_UP=`in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 X;uniform float K;vec3 g(vec2 d){return texture(uTex,uv+d*X).rgb;}
void main(){o=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1))+2.*(g(vec2(-1,0))+g(vec2(1,0))+g(vec2(0,-1))+g(vec2(0,1)))+4.*g(vec2(0)))/16.*K,1.);}`;
/* one curve on the brightest channel: a colour keeps its hue however bright it gets, and only the very hottest go to cream */
const F_OUT=`in vec2 uv;out vec4 o;uniform sampler2D uSc,uBl;uniform vec4 E,V,L;                /* E: exposure, bloom, vignette, settle; V: veil; L: flash, time, aspect, 0 */
vec3 film(vec3 c){float m=max(c.r,max(c.g,c.b));if(m<1e-4)return c;vec3 h=c/m;float w=1.-exp(-max(0.,m-1.3)*.20);
  h.g*=mix(1.,mix(.72,1.,smoothstep(0.,.9,m)),smoothstep(0.,.35,h.r-h.b)*step(h.g,h.r));
  vec3 pale=mix(pow(h,vec3(.38)),vec3(1.,.965,.89),smoothstep(5.,26.,m)*.75);return mix(h,pale,w)*(1.-exp(-m*1.25));}
void main(){
  vec4 s=texture(uSc,uv);vec3 b=texture(uBl,uv).rgb;float a=clamp(s.a,0.,1.);
  vec3 c=(s.rgb+b*E.y)*E.x;vec2 q=(uv-.5)*vec2(min(L.z,1.4),1.);c*=1.-E.z*smoothstep(.12,.95,dot(q,q)*1.9);
  c=film(c);c=mix(c,V.rgb,V.a);c=mix(c,vec3(1.,.896269,.715694),L.x);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(L.y)*61.,vec2(.06711056,.00583715))));c+=(n-.5)/255.;
  float al=mix(1.,max(a,max(c.r,max(c.g,c.b))),E.w);o=vec4(min(c,vec3(al)),al);}`;

function lens(){
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);R.solid();gl.bindVertexArray(none);
  let from=G.sc,u=R.use(P.down);G.mips.forEach((m,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,m.b);gl.viewport(0,0,m.w,m.h);R.bind(u.uTex,0,from.t);gl.uniform2f(u.X,1/from.w,1/from.h);gl.uniform1f(u.K,i?0:.55);R.tri();from=m});
  u=R.use(P.up);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=G.mips.length-1;i>0;i--){const m=G.mips[i-1],n=G.mips[i];gl.bindFramebuffer(gl.FRAMEBUFFER,m.b);gl.viewport(0,0,m.w,m.h);R.bind(u.uTex,0,n.t);gl.uniform2f(u.X,1/n.w,1/n.h);gl.uniform1f(u.K,.82);R.tri()}
  gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);u=R.use(P.out);R.bind(u.uSc,0,G.sc.t);R.bind(u.uBl,1,G.mips[0].t);
  gl.uniform4f(u.E,R.expo,.17*R.bloom,R.vignette===undefined?.42:R.vignette,R.settle);gl.uniform4fv(u.V,R.veil);gl.uniform4f(u.L,R.flash,R.t,R.A,0);R.tri()}

/* ================= a frame ================= */
function frameData(c,flip){
  const p=M.persp(c.fov,R.A,c.near,c.far);let v=M.look(c.eye,c.at,c.up);R.v=v;
  if(flip)v=M.mul(v,new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1]));                /* the world upside down below the street */
  const vp=M.mul(p,v);if(!flip){R.vp=vp;R.p=p;R.eye=c.eye;R.fov=c.fov;R.cam=c}
  fr.set(vp,0);fr.set(v,16);fr.set(p,32);fr.set([c.eye[0],flip?-c.eye[1]:c.eye[1],c.eye[2],R.t],48);fr.set([R.A,flip?R.W>>1:R.W,flip?R.H>>1:R.H,2*tan(c.fov/2)/(flip?R.H>>1:R.H)],52);fr.set([flip?1:0,R.settle,R.tier,0],56);fr.set([R.amb[0],R.amb[1],R.amb[2],0],60);
  for(let i=0;i<6;i++){const l=R.lights[i];fr.set(l?[l.x,l.y,l.z,l.w||2500]:[0,0,0,1],64+i*4);fr.set(l?[l.r,l.g,l.b,0]:[0,0,0,0],88+i*4)}
  gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,fr);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo)}
const cast=t=>Object.keys(parts).filter(k=>(k==='earth')===(t>=T.SWAP)).map(k=>parts[k]);
function safe(p,f){if(p.broken||!p[f])return;try{p[f](R)}catch(e){console.error('cross '+p.name+'.'+f,e);p.broken=true}}
function draw(t,dt){
  R.t=t;R.dt=dt;R.live=true;R.lights.length=0;R.veil[3]=0;R.flash=0;R.expo=1;R.bloom=1;R.vignette=.42;
  const set=cast(t),earth=t>=T.SWAP&&parts.earth;R.settle=earth?smooth(T.LAND-1.2,T.LAND+.6,t):0;
  const cam=earth&&earth.camera?earth.camera(R):ground(t);
  frameData(cam,false);                                      /* so that update() can already project with this frame's camera */
  set.forEach(p=>safe(p,'update'));                          /* may draw into targets of its own */
  if(hop){const e=(performance.now()-hop.at)/1000,k=e<.36?smooth(0,.34,e):1-smooth(.42,1.2,e);if(k>0)R.veil=[mix(R.veil[0],.0030,k),mix(R.veil[1],.0024,k),mix(R.veil[2],.0140,k),Math.max(R.veil[3],k)];else if(e>1.3)hop=null}
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  if(!earth&&G.mm&&cam.eye[1]<45&&set.some(p=>p.reflect)){         /* what the wet street shows */
    R.reflecting=true;frameData(cam,true);gl.bindFramebuffer(gl.FRAMEBUFFER,G.mm.b);gl.viewport(0,0,G.mm.w,G.mm.h);R.solid();gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.frontFace(gl.CW);
    set.forEach(p=>{R.solid();gl.disable(gl.CULL_FACE);safe(p,'reflect')});gl.frontFace(gl.CCW);R.reflecting=false;R.solid();blit(G.mm,G.mi);gl.disable(gl.DEPTH_TEST);set.forEach(p=>safe(p,'mirrored'));gl.enable(gl.DEPTH_TEST)}
  R.last=G.sc.t;R.lastGlow=G.mips[1]?G.mips[1].t:null;            /* the previous picture: what phones in the crowd are filming */
  frameData(cam,false);gl.bindFramebuffer(gl.FRAMEBUFFER,G.ms.b);gl.viewport(0,0,R.W,R.H);R.solid();gl.clearColor(0,0,0,earth?0:1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  set.forEach(p=>{R.solid();gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);safe(p,'draw')});
  set.sort((a,b)=>(a.late|0)-(b.late|0)).forEach(p=>{gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);safe(p,'blend')});      /* late: in front of everybody's light */R.solid();
  blit(G.ms,G.sc);lens()}
function blit(a,b){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a.b);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b.b);gl.blitFramebuffer(0,0,a.w,a.h,0,0,b.w,b.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a.b);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}

/* ================= getting ready ================= */
let only=null,job=null;
/* o.parts: just these (tests, or the earth alone on an ordinary visit) */
function prepare(o){
  if(job)return job;o=o||{};const names=o.parts||GROUND.concat('earth');only=names.length===1&&names[0]==='earth';
  return job=(async()=>{
    if(NY.reduce&&!o.force)return false;
    R.small=Math.min(innerWidth,innerHeight)<600;R.tier=R.small?((navigator.deviceMemory||8)<4||(navigator.hardwareConcurrency||8)<6?0:1):(navigator.hardwareConcurrency||8)<6?1:2;if(o.tier!==undefined)R.tier=o.tier;
    wrap=doc.createElement('div');wrap.className='x27';wrap.setAttribute('aria-hidden','true');wrap.style.cssText='position:fixed;inset:0;width:100%;height:100vh;height:100lvh;z-index:110;visibility:hidden;pointer-events:none;overflow:hidden';
    cv=doc.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';R.dom=doc.createElement('div');R.dom.style.cssText='position:absolute;inset:0';wrap.append(cv,R.dom);doc.body.append(wrap);
    try{gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})}catch(e){}
    if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))){gone();return false}
    R.gl=gl;R.aniso=gl.getExtension('EXT_texture_filter_anisotropic');par=gl.getExtension('KHR_parallel_shader_compile');none=gl.createVertexArray();samples=Math.min(R.tier&&!R.small?4:2,gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)[0]||0);
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost()});
    ubo=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,fr.byteLength,gl.DYNAMIC_DRAW);
    P={down:R.program(FULL,F_DOWN),up:R.program(FULL,F_UP),out:R.program(FULL,F_OUT)};await R.link(Object.values(P));
    const code=await Promise.all(names.map(n=>NY.crossParts&&NY.crossParts[n]?true:NY.js?NY.js('cross-'+n+'.js'):false));
    size();let i=0;
    for(const n of names){if(!code[i++]||!NY.crossParts||!NY.crossParts[n]){if(!o.loose&&NEED.includes(n))throw new Error('cross: no '+n);continue}
      const p=NY.crossParts[n](R);p.name=n;p.warm=p.warm||[];try{if(p.build)await p.build(R)}catch(e){if(!o.loose&&NEED.includes(n))throw e;console.error(e);continue}parts[n]=p;await R.nap(10)}
    if(dead)return false;
    /* every kind of frame once, small, so that the driver has nothing left to build; how long it takes decides how sharp the picture will be */
    if(o.warm!==false){const keep=scale;scale=.3;size(true);for(const t of only?[T.END]:[.05,1.2,3,9.7,13.3,16,20,23,25.2,26,33,38.5]){if(NY.left&&NY.left()<1.2&&NY.left()>0)break;draw(t,0);gl.flush();await R.nap(30)}
      scale=keep;size(true);const b=new Uint8Array(4);let best=1e3;for(let k=0;k<3;k++){await R.nap(40);const a=performance.now();draw(only?T.END:9.8,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);best=Math.min(best,performance.now()-a)}
      if(best>15){scale=clamp(Math.sqrt(15/best),.5,1);size(true)}R.cost=best;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
    API.ready=true;return true})().catch(e=>{console.warn(e);gone();return false})}
function lost(){if(dead)return;const was=running&&!over;gone();if(was){if(NY.sound&&NY.sound.skip)NY.sound.skip();finish()}}
function gone(){if(dead)return;dead=true;API.ready=false;API.failed=true;cancelAnimationFrame(raf);Object.values(parts).forEach(p=>{try{if(p.end)p.end(R)}catch(e){}});if(gl){const x=gl.getExtension('WEBGL_lose_context');if(x&&!gl.isContextLost())x.loseContext()}if(wrap)wrap.remove();gl=null;G=null}

/* ================= running ================= */
let raf=0,running=false,last=0,frozen=null,shift=0,landing=[],swept=false,slow=0,seen=0,away=0,drawn=0,over=false,resized=false,hop=null,bar=null;
const clock=()=>frozen!==null?frozen:Math.max(0,-NY.left())+shift;
function tick(now){
  if(dead||!running)return;raf=requestAnimationFrame(tick);if(doc.hidden)return;
  const t=clock(),dt=Math.min(.1,(now-last)/1000),done=t>T.END;
  if(done&&!over){over=API.over=true}
  if(t>=T.LAND-.9&&landing.length)landing.splice(0).forEach(f=>{try{f()}catch(e){console.error(e)}});
  if(t>T.SWAP+.5&&!swept){swept=true;sweep()}
  if(over&&(away>=.98||now-drawn<(R.small?66:40)))return;                     /* afterwards the earth turns slowly: a few pictures a second are plenty */
  last=now;drawn=now;
  /* too slow for this device: a softer picture, not a slower film */
  if(!over){seen+=dt;if(dt>.026)slow++;if(seen>.9){if(slow>14&&scale>.45){scale*=.84;resized=true}seen=0;slow=0}}
  if(resized){resized=false;size()}
  if(hop&&!hop.done&&now-hop.at>360){hop.done=true;shift+=T.DAWN+.4+.36-t}
  draw(hop&&hop.done?clock():t,dt)}
/* the street is behind us for good */
function sweep(){GROUND.forEach(k=>{const p=parts[k];if(p){try{if(p.end)p.end(R)}catch(e){}delete parts[k]}});if(G&&G.mi){gl.deleteTexture(G.mi.t);gl.deleteFramebuffer(G.mi.b);gl.deleteFramebuffer(G.mm.b);gl.deleteRenderbuffer(G.mm.c);gl.deleteRenderbuffer(G.mm.d);G.mi=G.mm=null}only=true}
/* sound and skip; nothing else is on the screen */
function controls(){
  bar=doc.createElement('div');bar.className='x27-bar';bar.innerHTML='<style>.x27-bar{position:fixed;z-index:111;right:calc(env(safe-area-inset-right,0px) + clamp(12px,2.6vmin,30px));bottom:calc(env(safe-area-inset-bottom,0px) + clamp(12px,2.6vmin,30px));display:flex;align-items:center;gap:6px;color:#fff;opacity:0;transition:opacity .8s;font:600 16px/1 "Google Sans Flex","Noto Sans SC","PingFang SC","HarmonyOS Sans SC","MiSans","Microsoft YaHei",sans-serif;text-shadow:0 0 12px rgba(7,6,26,.7)}.x27-bar.on{opacity:.86}.x27-skip{font:inherit;color:inherit;text-shadow:inherit;height:44px;padding:0 12px;border:0;background:none;cursor:pointer}.x27-bar :focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:4px}</style><button type="button" class="x27-skip">跳过</button>';
  doc.body.append(bar);const s=NY.sound&&NY.sound.button&&NY.sound.button();if(s)bar.append(s);bar.querySelector('.x27-skip').onclick=()=>{API.skip();bar.querySelector('.x27-skip').remove()};
  setTimeout(()=>{if(bar)bar.classList.add('on')},2600);addEventListener('keydown',function k(e){if(!bar){removeEventListener('keydown',k);return}if(e.key==='Escape')API.skip()});
  landing.push(()=>{const b=bar;bar=null;b.classList.remove('on');setTimeout(()=>b.remove(),900)})}
function finish(){landing.splice(0).forEach(f=>{try{f()}catch(e){}});over=API.over=true}
addEventListener('resize',()=>{resized=true;if(running&&over)drawn=0});

const API=NY.cross={ready:false,over:false,T:T,
  prepare:prepare,
  /* page: a canvas showing exactly what is on the screen now; it becomes the page that falls */
  begin:page=>{if(!API.ready||running)return false;running=true;R.pageSource=page;safe(parts.square||{},'page');wrap.style.visibility='visible';size();last=performance.now();draw(clock(),0);raf=requestAnimationFrame(tick);controls();return true},
  /* f is called when the earth is ready to become the background */
  land:f=>{if(dead||over)f();else landing.push(f)},
  time:()=>running||shift?clock():Math.max(0,-NY.left()),
  /* close the eyes for a moment and open them just before sunrise */
  skip:()=>{const t=clock();if(!running||hop||t>T.DAWN)return;hop={t:t,at:performance.now()};if(NY.sound&&NY.sound.skip)NY.sound.skip()},
  /* the canvas moves in between the sky and the page */
  settle:(parent,before)=>{if(dead)return null;parent.insertBefore(wrap,before);wrap.style.zIndex='auto';wrap.style.height='100lvh';return wrap},
  /* an ordinary visit: just the horizon */
  rest:async(parent,before)=>{if(!await prepare({parts:['earth']}))return null;running=true;over=API.over=true;shift=Math.max(0,T.END+1-Math.max(0,-NY.left()));parent.insertBefore(wrap,before);wrap.style.zIndex='auto';wrap.style.visibility='visible';size();raf=requestAnimationFrame(tick);return wrap},
  scroll:p=>{if(p===away)return;away=p;if(wrap)wrap.style.visibility=p>=.98?'hidden':'visible';drawn=0},
  /* where the sun should come up, in CSS pixels */
  sun:(x,y)=>{R.sun=[x,y];drawn=0},
  /* tests: a frozen moment, or running from there */
  test:(t,run)=>{if(!API.ready)return false;wrap.style.visibility='visible';if(!running)safe(parts.square||{},'page');running=true;if(run){frozen=null;shift=t-Math.max(0,-NY.left())}else frozen=t;size();last=performance.now();cancelAnimationFrame(raf);draw(clock(),1/60);if(run)raf=requestAnimationFrame(tick);return true},
  R:R,gone:gone};
})();
