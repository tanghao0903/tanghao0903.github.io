/* Christmas 2026 · the glass tree in the gift section, in real 3D (raw WebGL2, no libraries).
   Twelve bevelled glass plates orbit a vertical axis in three rings (3, 4, 5) with air between them, a star on top,
   thick "2026" numerals below. The plates lean as they go round but never turn edge-on, so every shape stays readable.
   Every piece is drawn back to front in three small steps: its back faces (normal + depth), then its front faces,
   which bend what is behind them through both surfaces, then a copy of the result so the next piece can bend this one.
   Drag to spin, move to tilt, tap a piece to change its shape, press and hold to gather everything into one drop. */
(function(){
'use strict';
const X=window.XMAS,{clamp,mix}=X,reduce=X.reduce;
const box=document.querySelector('.shapes'),cv=box.querySelector('canvas');
X.glass={wave:function(){},ok:false};
const plain=function(e){if(e)console.warn('glass:',e.message||e);box.classList.add('plain')};
const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false});
if(!gl){plain();return}
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){plain('no float buffers');return}

/* ================= shaders ================= */
const HEAD='#version 300 es\nprecision highp float;\n';
/* one mesh for every piece: the vertex shader wraps it around whichever polar outline(s) the piece has right now */
const MESH=`
layout(location=0) in vec4 aV;layout(location=1) in float aLat;
uniform mat3 uB;uniform vec3 uO;uniform float uR,uT,uBall;uniform vec3 uM,uTk;uniform vec2 uPj;
/* a five-pointed star with straight sides; .985 rounds the tips and the inner corners a little */
float star(float a){float t=acos(.985*cos(5.*a))*.2;return 1.16*.587785/(sin(.628319-t)+sin(t)/.52);}
vec2 rad(float ty,float a){
  float n=0.,b=1.,k=0.;
  if(ty<.5)return vec2(1.,0.);else if(ty<1.5){n=9.;k=.07;}else if(ty<2.5){n=4.;b=.90;k=.19;}else if(ty<3.5){n=6.;b=.94;k=.125;}
  else if(ty<4.5){n=8.;k=.085;}else if(ty<5.5){float r0=star(a);return vec2(r0,(star(a+.01)-r0)/.01);}
  float e=.012;if(ty>5.5){float c=abs(cos(a)),s=abs(sin(a)),c1=abs(cos(a+e)),s1=abs(sin(a+e));float r0=.92/pow(c*c*c*c+s*s*s*s,.25),r1=.92/pow(c1*c1*c1*c1+s1*s1*s1*s1,.25);return vec2(r0,(r1-r0)/e);}
  return vec2(b+k*cos(n*a),-k*n*sin(n*a));}
float wob(vec3 d){return 1.+.055*sin(d.x*3.1+uT*1.9)*sin(d.y*2.7-uT*1.5)+.045*sin(d.y*3.7+d.z*2.9+uT*2.3)+.03*sin(d.z*5.1+d.x*4.3-uT*1.7);}
void shape(out vec3 p,out vec3 n){
  float a=aV.x,f=aV.y,cs=aV.z,sn=aV.w;vec2 dir=vec2(cos(a),sin(a)),tan_=vec2(-dir.y,dir.x);
  if(uBall>.5){float th=aLat*3.14159265;vec3 d=vec3(sin(th)*dir,cos(th));float e=.03;vec3 u=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))),v=cross(d,u);
    float w=wob(d);p=d*w;vec3 p1=normalize(d+u*e),p2=normalize(d+v*e);p1*=wob(p1);p2*=wob(p2);n=normalize(cross(p1-p,p2-p));if(dot(n,d)<0.)n=-n;return;}
  vec2 r=mix(rad(uM.x,a),rad(uM.y,a),uM.z);vec2 O=dir*r.x,N=normalize(dir*r.x-tan_*r.y);
  float T=uTk.x,b=uTk.y,h=uTk.z,sg=sn<0.?-1.:1.;
  p=vec3(f*(O-N*b)+N*b*cs,(T-b)*sg+b*sn+sg*mix(.035*(1.-f*f),h*(1.-f),step(.001,h)));
  /* h>0 cuts the face into flat facets that rise to a point, like a crystal */
  n=normalize(vec3(N*cs+(1.-cs)*(h>.001?h*(dir-tan_*r.y/r.x)/r.x:dir*f*(1.-f)*.32),sn));}
void main(){vec3 p,n;shape(p,n);vec3 w=uB*p*uR+uO;OUT}`;
const vsGlass=HEAD+'out vec3 vP,vN;'+MESH.replace('OUT','vP=w;vN=uB*n;gl_Position=vec4(w.xy*uPj,(-w.z-6.)*.4*-w.z,-w.z);');
const fsBack=HEAD+'in vec3 vP,vN;out vec4 o;void main(){o=vec4(normalize(vN),-vP.z);}';
const ENV=`
/* the studio: one big soft light high on the left, a tall strip on the right, a bright wall all round, a darker floor */
float lamp(vec3 d,vec3 k,vec2 s,float soft){float c=dot(d,k);if(c<=0.)return 0.;vec3 x=normalize(cross(vec3(0.,1.,0.),k)),y=cross(k,x);vec2 q=abs(vec2(dot(d,x),dot(d,y))/c)-s+.10;return smoothstep(soft,-soft,length(max(q,0.))+min(max(q.x,q.y),0.)-.10);}
vec3 env(vec3 d){
  vec3 c=mix(vec3(.34,.66,.54),vec3(.93,1.,.965),smoothstep(-.70,.30,d.y+.25*abs(d.z)));
  float w=lamp(d,normalize(vec3(-.60,.70,.60)),vec2(.46,.40),.035),s=lamp(d,normalize(vec3(.88,.16,.46)),vec2(.09,.80),.03);
  return c+vec3(1.9,1.95,1.9)*w*(.65+.5*d.y)+vec3(1.25,1.35,1.3)*s;}`;
const fsGlass=HEAD+`in vec3 vP,vN;out vec4 o;uniform sampler2D uBehind,uBack;uniform vec2 uRes,uPj;uniform vec3 uC;uniform float uAbs,uIor,uClear,uGlow;
${ENV}
vec2 at(vec3 p){return .5+.5*uPj*p.xy/max(-p.z,.5);}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;vec3 V=normalize(-vP),n=normalize(vN);float nv=dot(n,V);
  vec4 bk=texture(uBack,uv);if(bk.w<=0.)bk=vec4(-n.xy,-abs(n.z),-vP.z+.02);
  float th=max(bk.w+vP.z,.004);
  vec3 t1=refract(-V,n,1./uIor);float cz=max(-t1.z,.35);
  vec3 p2=vP+t1*(th/cz);vec4 b2=texture(uBack,at(p2));if(b2.w>0.){float q=smoothstep(.0,.5,-b2.z);th=max(mix(th,b2.w+vP.z,q),.004);bk=vec4(normalize(mix(bk.xyz,b2.xyz,q)),bk.w);p2=vP+t1*(th/cz);}
  vec3 nb=bk.xyz;float len=th/cz;len=len/(1.+len*1.7);
  vec3 t2=refract(t1,-nb,uIor);float tir=step(dot(t2,t2),.01);if(tir>.5)t2=reflect(t1,-nb);
  /* what lies behind, bent through both surfaces; red bends a little less than blue */
  /* the big drop holds its pieces inside, so it only magnifies them */
  vec2 d=(uClear>.5?at(vP+t1*(th/cz)*.55):at(p2+t2*(.62/max(-t2.z,.42))))-uv;float dl=length(d);d*=min(1.,.24/max(dl,1e-4));
  vec3 beh=vec3(texture(uBehind,uv+d*.93).r,texture(uBehind,uv+d).g,texture(uBehind,uv+d*1.08).b);
  /* amber drinks the green out of the room, so its sides are lit by a neutral one */
  vec3 ev=min(env(t2),vec3(1.));ev=mix(ev,vec3(.45+.55*ev.g),step(uC.g,uC.r));
  float side=max(tir*.75,smoothstep(.45,.95,length(t2.xy)))*(1.-.72*uClear);
  vec3 tr=mix(beh,ev,side*.85);
  /* colour deepens with the length of glass the light crosses */
  vec3 col=tr*pow(uC,vec3(uAbs*(.13+len*4.6)));
  /* window light caught inside, leaving through the far lower rim */
  vec3 L=normalize(vec3(-.55,.70,.42));float ex=pow(max(dot(nb,-L),0.),3.)*(1.-max(nb.z,0.));
  col+=(1.-col*.75)*pow(uC,vec3(.6))*ex*uGlow;
  float fr=.055+.945*pow(1.-clamp(nv,0.,1.),4.2);vec3 r=reflect(-V,n);
  col=mix(col,env(r),clamp(fr*(1.-.25*uClear),0.,.88));
  vec3 hi=max(env(r)-1.02,0.)*mix(.13,.50,smoothstep(.96,.60,nv))+vec3(1.)*pow(max(dot(r,L),0.),240.)*.5;col+=hi*(1.-min(col,1.)*.82);
  /* a little air between the front of the tree and the back */
  col=mix(col,texture(uBehind,uv).rgb,smoothstep(CZ-.25,CZ+1.,-vP.z)*.42*(1.-uClear));
  float a=clamp(nv/max(fwidth(nv)*1.15,1e-3),0.,1.);
  o=vec4(mix(texture(uBehind,uv).rgb,col,a),1.);
}`;
/* shadows: every piece flattened onto the wall along the light, multiplied together in its own colour */
const WALL='-1.15';
const vsShade=HEAD+MESH.replace('OUT',`float k=(w.z+CZ)-(${WALL});w.xy+=vec2(.20,-.34)*k;w.z=${WALL}-CZ;gl_Position=vec4(w.xy*uPj,0.,-w.z);`);
const fsShade=HEAD+'uniform vec3 uC;out vec4 o;void main(){o=vec4(uC,1.);}';
/* the numerals: a stack of cut-outs, the front one lit and bevelled */
const vsNum=HEAD+`uniform mat3 uB;uniform vec3 uO;uniform vec2 uPj;uniform vec4 uQ;uniform float uShade;out vec2 vUv;out float vL;out vec3 vP;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vUv=vec2(q.x,1.-q.y);vL=float(gl_InstanceID)/uQ.w;vec3 w=uB*vec3((q-.5)*uQ.xy,(vL-1.)*uQ.z)+uO;
  if(uShade>.5){float k=(w.z+CZ)-(${WALL});w.xy+=vec2(.20,-.34)*k;w.z=${WALL}-CZ;}vP=w;gl_Position=vec4(w.xy*uPj,0.,-w.z);}`;
const fsNum=HEAD+`in vec2 vUv;in float vL;in vec3 vP;out vec4 o;uniform sampler2D uTx;uniform mat3 uB;uniform float uShade;
${ENV}
void main(){float a=texture(uTx,vUv).r;if(uShade>.5){if(a<.4)discard;o=vec4(.62,.80,.72,1.);return;}
  if(a<.02)discard;vec2 px=1./vec2(textureSize(uTx,0));vec3 c;
  if(vL<.999){c=mix(vec3(.012,.17,.11),vec3(.03,.33,.215),vL)*(.70+.55*(1.-vUv.y));}
  else{vec2 g=vec2(0.);for(int i=0;i<2;i++){float e=3.+4.*float(i),l=1.5+float(i);g+=vec2(textureLod(uTx,vUv+vec2(e,0.)*px,l).r-textureLod(uTx,vUv-vec2(e,0.)*px,l).r,textureLod(uTx,vUv-vec2(0.,e)*px,l).r-textureLod(uTx,vUv+vec2(0.,e)*px,l).r)*.5;}
    vec3 n=normalize(uB*normalize(vec3(-g*1.5,1.))),V=normalize(-vP),r=reflect(-V,n);float k=smoothstep(.08,.75,length(g));
    /* deep polished enamel: a soft light lies across the row and slides as it tilts, the rounded edge catches the window */
    c=mix(vec3(.020,.335,.215),vec3(.070,.545,.365),1.-vUv.y);
    c*=.62+.52*max(dot(n,normalize(vec3(-.45,.75,.55))),0.)-.10*k;
    float s=r.x*1.6+r.y*.8;c+=vec3(.10,.17,.14)*smoothstep(.16,-.02,abs(s-.02))*(1.-k)*.55;
    c+=vec3(.50,.86,.68)*k*pow(max(dot(n,normalize(vec3(-.55,.72,.30))),0.),3.)*.75;
    c+=vec3(.20,.42,.32)*k*pow(max(dot(n,normalize(vec3(.8,-.3,.35))),0.),4.)*.5;}
  o=vec4(c*a,a);}`;
const vsFull=HEAD.replace('precision highp float;\n','')+'out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
const fsBlur=HEAD+'in vec2 vUv;out vec4 o;uniform sampler2D uTx;uniform vec2 uD;void main(){vec3 c=texture(uTx,vUv).rgb*.1964;const float w[4]=float[](.1748,.1210,.0656,.0404);for(int i=0;i<4;i++){vec2 d=uD*(float(i)+1.);c+=(texture(uTx,vUv+d).rgb+texture(uTx,vUv-d).rgb)*w[i];}o=vec4(c,1.);}';
/* wall + grid + shadows; everything fades to the page colour before the canvas edge */
const fsWall=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uTx,uSh;void main(){vec2 e=smoothstep(vec2(0.),vec2(.16,.11),min(vUv,1.-vUv));vec3 s=texture(uSh,vUv).rgb;
  o=vec4(texture(uTx,vec2(vUv.x,1.-vUv.y)).rgb*mix(vec3(1.),s,.86*e.x*e.y),1.);}`;
const fsCopy=HEAD+'in vec2 vUv;out vec4 o;uniform sampler2D uTx;void main(){o=texture(uTx,vUv);}';

function program(vs,fs){
  const p=gl.createProgram();[[gl.VERTEX_SHADER,vs.replace(/CZ/g,CZ.toFixed(3))],[gl.FRAGMENT_SHADER,fs.replace(/CZ/g,CZ.toFixed(3))]].forEach(function(a){const s=gl.createShader(a[0]);gl.shaderSource(s,a[1]);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)});
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k)}return{p:p,u:u}}
/* camera: straight on, far enough back for a calm perspective */
const CZ=7.2,VISH=2.86,F=CZ/(VISH/2);
let P;try{P={back:program(vsGlass,fsBack),glass:program(vsGlass,fsGlass),shade:program(vsShade,fsShade),num:program(vsNum,fsNum),blur:program(vsFull,fsBlur),wall:program(vsFull,fsWall),copy:program(vsFull,fsCopy)}}catch(e){plain(e);return}

/* ================= the mesh ================= */
const NA=X.touch?84:112,ringsV=(function(){const r=[];[0,.3,.55,.8].forEach(f=>r.push([f,0,1]));const K=7;for(let i=0;i<=K;i++){const t=Math.PI/2*(1-i/K);r.push([1,Math.cos(t),Math.max(Math.sin(t),1e-4)])}
  for(let i=0;i<=K;i++){const t=-Math.PI/2*(i/K);r.push([1,Math.cos(t),Math.min(Math.sin(t),-1e-4)])}[.8,.55,.3,0].forEach(f=>r.push([f,0,-1]));return r})();
const vao=gl.createVertexArray(),vaoN=gl.createVertexArray();let NI=0;
(function(){const NR=ringsV.length,v=new Float32Array(NR*NA*5),ix=new Uint16Array((NR-1)*NA*6);let k=0;
  ringsV.forEach(function(r,j){for(let i=0;i<NA;i++){v.set([i/NA*Math.PI*2,r[0],r[1],r[2],j/(NR-1)],k);k+=5}});
  for(let j=0;j<NR-1;j++)for(let i=0;i<NA;i++){const a=j*NA+i,b=j*NA+(i+1)%NA,c=a+NA,d=b+NA;ix.set([a,c,b,b,c,d],NI);NI+=6}
  gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);
  const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null)})();

/* ================= the tree ================= */
const TYPE={circle:0,cookie:1,clover:2,flower:3,sunny:4,star:5,squircle:6};
const CYCLE=[TYPE.cookie,TYPE.clover,TYPE.flower,TYPE.squircle,TYPE.sunny,TYPE.circle];
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const PINE=hex('#128A5A'),LEAF=hex('#3FCB90'),MINT=hex('#B9F6DC'),ICE=hex('#EAFBF4'),AMBER=hex('#FFA51F');
const PC=[{star:true,t:TYPE.star,c:AMBER,r:0,y:1.02,R:.235,az:0,up:0,roll:Math.PI/2}];
[{n:3,r:.245,y:.605,R:.19,o:.5,c:[MINT,LEAF,ICE]},{n:4,r:.47,y:.175,R:.25,o:.12,c:[LEAF,MINT,PINE,ICE]},{n:5,r:.735,y:-.30,R:.285,o:.34,c:[PINE,LEAF,MINT,PINE,LEAF]}].forEach(function(g,j){
  for(let i=0;i<g.n;i++)PC.push({t:CYCLE[(i*2+j)%6],c:g.c[i],r:g.r,y:g.y+(i%2?.015:-.015),R:g.R,az:(i+g.o)/g.n*Math.PI*2,up:.20,roll:i*1.3+j,ring:j+1})});
PC.forEach(function(s,i){Object.assign(s,{from:s.t,to:s.t,m:1,vm:0,s:reduce?1:0,vs:0,push:0,pv:0,roll:s.roll||0,spin:0,ph:i*1.7,wave:0,delay:s.star?34:(3-s.ring)*-7+16+i%7*2,B:new Float32Array(9),O:[0,0,-CZ],sz:1})});
let W=0,H=0,D=1,vis=false,raf=0,t=0,grown=reduce,spin=.35,vs=reduce?0:.16,melt=0,vm=0,holding=false,melted=false,hover=-1;
let tx=0,ty=0,gx=0,gy=0,drag=null;
const IDLE=.0042;

/* 3x3 column matrices */
const mul=(A,B)=>{const o=new Float32Array(9);for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=A[r]*B[c*3]+A[3+r]*B[c*3+1]+A[6+r]*B[c*3+2];return o};
const rot=(x,y)=>{const cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y);return new Float32Array([cy,sx*sy,-cx*sy,0,cx,sx,sy,-sx*cy,cx*cy])};
const app=(M,v)=>[M[0]*v[0]+M[3]*v[1]+M[6]*v[2],M[1]*v[0]+M[4]*v[1]+M[7]*v[2],M[2]*v[0]+M[5]*v[1]+M[8]*v[2]];
let ROOT=rot(0,0);
const blob={B:new Float32Array([1,0,0,0,1,0,0,0,1]),O:[0,.18,-CZ],s:0,c:hex('#B4F2D6')};
function pose(){
  ROOT=rot(gx,gy);const m=melt,lift=.02;
  PC.forEach(function(s,i){
    const th=s.az+spin,ro=(s.r+s.push)*1.,bob=Math.sin(t*.016+s.ph)*.012;
    let p=s.star?[0,s.y+bob,0]:[Math.sin(th)*ro,s.y+bob,Math.cos(th)*ro];
    /* gathered: a small turning swarm inside the drop */
    const a=i*2.4+t*.035,u=1-2*(i+.5)/PC.length,q=Math.sqrt(1-u*u)*.40,c=[Math.cos(a)*q,.18+u*.36+Math.sin(t*.03+i)*.03,Math.sin(a)*q];
    p=[mix(p[0],c[0],m),mix(p[1],c[1],m)+lift,mix(p[2],c[2],m)];
    const w=app(ROOT,p);s.O=[w[0],w[1],w[2]-CZ];s.sz=s.R*Math.max(s.s,0)*mix(1,.46,clamp(m,0,1));
    const yaw=s.star?Math.sin(spin*.9)*.62:Math.sin(th)*.66,up=s.up,ce=Math.cos(up),se=Math.sin(up),cy=Math.cos(yaw),sy=Math.sin(yaw),cr=Math.cos(s.roll),sr=Math.sin(s.roll);
    const X0=[cy,0,-sy],Z0=[sy*ce,se,cy*ce],Y0=[-sy*se,ce,-cy*se];
    const M=new Float32Array([X0[0]*cr+Y0[0]*sr,Y0[1]*sr,X0[2]*cr+Y0[2]*sr,-X0[0]*sr+Y0[0]*cr,Y0[1]*cr,-X0[2]*sr+Y0[2]*cr,Z0[0],Z0[1],Z0[2]]);s.B=mul(ROOT,M);
  });
  const w=app(ROOT,[0,.18+lift,0]);blob.O=[w[0],w[1],w[2]-CZ];blob.s=.74*clamp((m-.25)/.75,0,1.12);
}
function gathered(){if(melted)return;melted=true;X.find('melt');X.say('整棵玻璃树融成了一滴');X.sound.ping(0)}
/* reduced motion: hold and release switch between the two states without the travel in between */
function still(v){melt=v;pose();draw();if(v)gathered()}
function step(){
  t++;gx+=(ty*(ty>0?.09:.19)-gx)*.07;gy+=(tx*.34-gy)*.07;
  if(!drag||!drag.spin){vs+=((reduce?0:IDLE*(1+melt*4))-vs)*.028;spin+=vs}
  const tm=holding?1:0;vm+=(tm-melt)*(tm?.012:.055);vm*=tm?.86:.80;melt+=vm;
  if(holding&&melt>.9)gathered();
  PC.forEach(function(s,i){
    s.vm+=(1-s.m)*.075;s.vm*=.78;s.m+=s.vm;
    const on=grown&&t>s.delay+(grown.t||0);s.vs+=((on?1:0)-s.s)*.10;s.vs*=.76;s.s+=s.vs;
    s.pv+=((i===hover&&!holding?.07:0)-s.push)*.10;s.pv*=.76;s.push+=s.pv;
    s.roll+=(s.star?0:(i%2?-1:1)*.0016)+s.spin;s.spin*=.93;
    if(s.wave&&--s.wave===0)morph(s,.09);
  });
}
function morph(s,k){
  if(s.star){if(reduce)s.roll+=Math.PI*.4;else{s.spin=Math.PI*.4*.07;s.vs+=k||.06}return}
  s.from=s.m>.5?s.to:s.from;s.to=CYCLE[(CYCLE.indexOf(s.from)+1)%6];s.m=reduce?1:0;s.vm=0;if(!reduce){s.vs+=k||.06;s.pv+=.03}
}
function wave(){if(reduce){PC.forEach(s=>morph(s));pose();draw();return}PC.forEach(function(s,i){s.wave=1+Math.round((1.1-s.y)*16)+i%3*2});vs+=.05;kick()}

/* ================= buffers and textures ================= */
const texP=(t,min)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
function target(w,h,fl,depth){
  const o={w:w,h:h,t:gl.createTexture(),f:gl.createFramebuffer()};gl.bindTexture(gl.TEXTURE_2D,o.t);
  if(fl)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  texP(o.t,fl?gl.NEAREST:gl.LINEAR);if(fl)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.t,0);
  if(depth){o.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,o.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,o.d)}
  return o}
const free=o=>{if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);if(o.d)gl.deleteRenderbuffer(o.d)}};
let scene,behind,back,shA,shB;const wallT=gl.createTexture(),numT=gl.createTexture();
const NUM={w:2.02,h:.62,d:.20,n:X.touch?14:20,y:-1.055};
function paint(){
  const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');x.setTransform(D,0,0,D,0,0);x.fillStyle='#EEF5EF';x.fillRect(0,0,W,H);
  /* a hairline grid gives the glass something to bend; it fades out before the canvas edge */
  const st=W*.052,edge=(v,L,k)=>clamp(Math.min(v,L-v)/(L*k),0,1);x.lineWidth=Math.max(1/D,W*.0019);
  const fade=(x1,y1,a)=>{const g=x.createLinearGradient(0,0,x1,y1);[0,.3,.7,1].forEach(o=>g.addColorStop(o,'rgba(12,120,78,'+(o===0||o===1?0:a).toFixed(3)+')'));return g};
  for(let v=(W/2)%st;v<W;v+=st){x.strokeStyle=fade(0,H,.17*edge(v,W,.3));x.beginPath();x.moveTo(v,0);x.lineTo(v,H);x.stroke()}
  for(let v=(H/2)%st;v<H;v+=st){x.strokeStyle=fade(W,0,.17*edge(v,H,.25));x.beginPath();x.moveTo(0,v);x.lineTo(W,v);x.stroke()}
  texP(wallT,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  const n=document.createElement('canvas');n.width=1304;n.height=400;const y=n.getContext('2d');y.fillStyle='#000';y.fillRect(0,0,1304,400);y.fillStyle='#fff';y.textAlign='center';y.textBaseline='alphabetic';
  let fs=480;y.font='1000 '+fs+'px "Roboto Flex","Inter",sans-serif';fs*=Math.min(1,1240/y.measureText('2026').width);y.font='1000 '+fs+'px "Roboto Flex","Inter",sans-serif';const mt=y.measureText('2026'),hh=mt.actualBoundingBoxAscent-mt.actualBoundingBoxDescent;y.fillText('2026',652,200+hh/2);
  gl.bindTexture(gl.TEXTURE_2D,numT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,n);gl.generateMipmap(gl.TEXTURE_2D);texP(numT,gl.LINEAR_MIPMAP_LINEAR);
}
function resize(){
  const b=box.getBoundingClientRect();if(!b.width||!b.height)return;W=b.width;H=b.height;D=Math.min(Math.max(window.devicePixelRatio||1,1.6),2,Math.sqrt((X.touch?.9e6:1.25e6)/(W*H)));cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  [scene,behind,back,shA,shB].forEach(free);const w=cv.width,h=cv.height;scene=target(w,h,false,true);behind=target(w,h);back=target(w,h,true,true);const sw=Math.round(w/6),sh=Math.round(h/6);shA=target(sw,sh);shB=target(sw,sh);
  paint();pose();draw();
}

/* ================= drawing ================= */
let PJ=[1,1];
function use(p){gl.useProgram(p.p);if(p.u.uPj)gl.uniform2f(p.u.uPj,PJ[0],PJ[1]);if(p.u.uRes)gl.uniform2f(p.u.uRes,cv.width,cv.height);if(p.u.uT)gl.uniform1f(p.u.uT,t*.03);return p.u}
const tx2=(u,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)};
function piece(u,s,ball){gl.uniformMatrix3fv(u.uB,false,s.B);gl.uniform3f(u.uO,s.O[0],s.O[1],s.O[2]);gl.uniform1f(u.uR,ball?s.s:s.sz);gl.uniform1f(u.uBall,ball?1:0);if(ball)gl.uniform3f(u.uM,0,0,1);else gl.uniform3f(u.uM,s.from,s.to,s.m);gl.uniform3f(u.uTk,s.star?.13:.185,s.star?.09:.145,s.star?.24:0);gl.drawElements(gl.TRIANGLES,NI,gl.UNSIGNED_SHORT,0)}
function bounds(O,r){const k=F/-O[2]*cv.height/2,x=cv.width/2+O[0]*k,y=cv.height/2+O[1]*k,q=r*k+3,x0=clamp(Math.floor(x-q),0,cv.width),y0=clamp(Math.floor(y-q),0,cv.height);return[x0,y0,clamp(Math.ceil(x+q),0,cv.width)-x0,clamp(Math.ceil(y+q),0,cv.height)-y0]}
function numerals(shade){const u=use(P.num);tx2(u.uTx,0,numT);gl.uniformMatrix3fv(u.uB,false,ROOT);const w=app(ROOT,[0,NUM.y,.12]);gl.uniform3f(u.uO,w[0],w[1],w[2]-CZ);gl.uniform4f(u.uQ,NUM.w,NUM.h,NUM.d,NUM.n-1);gl.uniform1f(u.uShade,shade?1:0);gl.bindVertexArray(vaoN);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,shade?1:NUM.n)}
function glassPiece(s,ball){
  const r=ball?s.s*1.16:s.sz*1.2,b=bounds(s.O,r);if(b[2]<2||b[3]<2)return;gl.enable(gl.SCISSOR_TEST);gl.scissor(b[0],b[1],b[2],b[3]);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.bindVertexArray(vao);
  gl.bindFramebuffer(gl.FRAMEBUFFER,back.f);gl.clearColor(0,0,0,0);gl.clearDepth(0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.GREATER);gl.cullFace(gl.FRONT);piece(use(P.back),s,ball);
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LESS);gl.cullFace(gl.BACK);const u=use(P.glass);tx2(u.uBehind,0,behind.t);tx2(u.uBack,1,back.t);
  gl.uniform3fv(u.uC,s.c);gl.uniform1f(u.uAbs,ball?.30:1.);gl.uniform1f(u.uIor,ball?1.24:1.36);gl.uniform1f(u.uClear,ball?1:0);gl.uniform1f(u.uGlow,ball?.22:.42);piece(u,s,ball);
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,behind.t);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,b[0],b[1],b[0],b[1],b[2],b[3]);
}
function draw(){
  if(!W)return;PJ=[F*H/W,F];const order=PC.filter(s=>s.sz>.004).sort((a,b)=>a.O[2]-b.O[2]);
  gl.disable(gl.BLEND);
  /* shadows, small and blurred */
  gl.bindFramebuffer(gl.FRAMEBUFFER,shA.f);gl.viewport(0,0,shA.w,shA.h);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);
  numerals(true);gl.bindVertexArray(vao);const us=use(P.shade);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  order.forEach(function(s){if(s.star)gl.uniform3f(us.uC,.90,.93,.88);else gl.uniform3f(us.uC,mix(.80,Math.pow(s.c[0],.5),.55),mix(.86,Math.pow(s.c[1],.5),.55),mix(.83,Math.pow(s.c[2],.5),.55));piece(us,s,false)});
  if(blob.s>.02){gl.uniform3f(us.uC,.72,.88,.80);piece(us,blob,true)}
  gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindVertexArray(vaoN);const ub=use(P.blur);
  [[shA,shB,1.5,0],[shB,shA,0,1.5],[shA,shB,2.6,0],[shB,shA,0,2.6]].forEach(function(b){gl.bindFramebuffer(gl.FRAMEBUFFER,b[1].f);tx2(ub.uTx,0,b[0].t);gl.uniform2f(ub.uD,b[2]/shA.w,b[3]/shA.h);gl.drawArrays(gl.TRIANGLES,0,3)});
  /* wall, numerals */
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,cv.width,cv.height);const uw=use(P.wall);tx2(uw.uTx,0,wallT);tx2(uw.uSh,1,shA.t);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);numerals(false);gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,behind.t);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,cv.width,cv.height);
  order.forEach(s=>glassPiece(s,false));if(blob.s>.02)glassPiece(blob,true);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.bindVertexArray(vaoN);const uc=use(P.copy);tx2(uc.uTx,0,scene.t);gl.drawArrays(gl.TRIANGLES,0,3);
}
let last=0,acc=0;
function frame(now){
  raf=0;/* the motion runs in 60ths of a second whatever the screen's refresh rate */
  acc=Math.min(acc+(last?now-last:16.7),66);last=now;let n=0;while(acc>=15.5&&n<4){step();acc-=16.667;n++}if(n){pose();draw()}
  if(vis&&!reduce)raf=requestAnimationFrame(frame)}
function kick(){if(vis&&!raf&&!reduce){last=0;raf=requestAnimationFrame(frame)}}

/* ================= hands ================= */
function pick(e){const b=cv.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*2-1,py=1-(e.clientY-b.top)/b.height*2;let best=-1,z=-1e9;
  PC.forEach(function(s,i){const x=s.O[0]*F*H/W/-s.O[2],y=s.O[1]*F/-s.O[2],r=s.sz*F/-s.O[2],f=Math.max(.45,Math.abs(s.B[8]));if(Math.hypot((px-x)*W/H/f,py-y)<r&&s.O[2]>z){z=s.O[2];best=i}});return best}
let timer=0;
cv.addEventListener('pointerdown',function(e){if(e.button)return;drag={x:e.clientX,y:e.clientY,m:0,spin:false,at:pick(e),t:performance.now()};melted=false;cv.style.cursor='grabbing';
  clearTimeout(timer);timer=setTimeout(function(){if(drag&&!drag.spin){holding=true;if(reduce)still(1);else kick()}},280);try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',function(e){
  if(e.pointerType!=='touch'){const b=cv.getBoundingClientRect();tx=clamp((e.clientX-b.left)/b.width*2-1,-1,1);ty=clamp((e.clientY-b.top)/b.height*2-1,-1,1)}
  if(!drag){const h=pick(e);if(h!==hover){hover=h;cv.style.cursor=h>=0?'pointer':'grab';if(h>=0)X.sound.ping(15-h)}return}
  const dx=e.clientX-drag.x;drag.x=e.clientX;drag.m+=Math.abs(dx);if(!holding&&drag.m>6)drag.spin=true;
  if(drag.spin){clearTimeout(timer);const k=dx/W*4.2;spin+=k;vs=vs*.5+k*.5;if(reduce){pose();draw()}}
});
function up(e){clearTimeout(timer);const d=drag;drag=null;cv.style.cursor='grab';if(!d)return;
  if(holding){holding=false;if(reduce){still(0);return}PC.forEach(function(s,i){s.wave=6+i*2;s.pv+=.02});vs+=.07;return}
  if(!d.spin&&e&&e.type==='pointerup'){if(d.at>=0){morph(PC[d.at],.12);X.sound.ping(15-d.at);if(reduce){pose();draw()}}else wave()}}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);addEventListener('blur',function(){up()});
cv.addEventListener('pointerleave',function(){hover=-1;tx=ty=0});
cv.addEventListener('contextmenu',function(e){if(drag||X.touch)e.preventDefault()});
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();vis=false;plain('context lost')});
cv.style.cursor='grab';cv.style.touchAction='pan-y';

/* ================= go ================= */
if(document.fonts&&document.fonts.load)document.fonts.load('1000 100px "Roboto Flex"','2026').then(function(){if(W){paint();draw()}},function(){});
resize();
if('ResizeObserver' in window)new ResizeObserver(resize).observe(box);else addEventListener('resize',resize);
const seen=function(v){vis=v;if(v){if(!grown)grown={t:t};kick()}};
if('IntersectionObserver' in window)new IntersectionObserver(es=>es.forEach(e=>seen(e.isIntersecting)),{threshold:.12}).observe(box);else seen(true);
X.glass={wave:wave,ok:true,pieces:PC,hold:function(v){holding=v;melted=false},steps:function(n){if(!grown)grown={t:t};for(let i=0;i<n;i++)step();pose();draw()}};
})();
