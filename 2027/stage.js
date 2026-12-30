/* New Year 2027 · the last minute: sixty seconds, sixty full-screen pictures, one giant numeral in the middle of each.
   60 to 11 go round the world, 10 to 1 are 2026 in ten pictures (all of it in world.js, the files in /2027/y60/).
   Every frame is a pure function of NY.left(), so a late visitor, a slow phone or a sleeping tab is always at the right moment.
   Pipeline: picture(s) and the cut between them -> the numeral, a solid ray-marched from its distance field and lit by the
   picture -> sparks -> bloom -> final pass at full resolution. No WebGL2 or reduced motion: the same pictures and numbers as plain HTML. */
(function(){
'use strict';
const NY=window.NY=window.NY||{},doc=document,clamp=NY.clamp,mix=NY.mix,smooth=NY.smooth,exp=Math.exp,cos=Math.cos,sin=Math.sin;
const TOP=60,FLASH=NY.FLASH||'#FFF3DC',BURST=.12,HOLD=.2;       /* first second; how long the light takes to fill the screen, and when it is handed over */

/* one letter per second, 60 first; the pictures were looked at one by one to choose them.
   what the numeral is made of: e white enamel, g liquid glass, c chrome, o gold, n neon, s white with deep glowing sides
   how its second begins:       p punch, i ring from the centre, z through the old numeral, t twist, b twelve blades, w whip sideways, v whip upwards
   its colours:                 which row of FAM below (neon, glowing sides, light on the cut, and the stand-in for a missing picture) */
const row=s=>s.replace(/ /g,''),at=(r,s)=>r[TOP-s]||'e',
  MADE=row('segnc eoecn goeng eocoe cgone ceoge gnceo gnceo sgeco eneoe ssgsn scsss'),
  CUTS=row('piztw itwbz tpiwz pvztb iptzw zptbt zpitz twbiv ziwtp bztiv tizwi btzpp'),
  HUES=row('20051 02412 40541 34020 45540 21401 24033 50015 20211 04241 20300 14054');

/* ================= shaders ================= */
const HEAD=`#version 300 es
precision highp float;precision highp sampler2DArray;
const float TAU=6.2831853;const vec3 Y=vec3(.2126,.7152,.0722);
`;
const vsFull=HEAD+`out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;

/* The cut from the old second to the new one. p: screen heights from the centre of the screen.
   x: 1 where the new second already is, 0 where the old one still is; y: light on the edge between them */
const CUT=`
uniform sampler2D uNB;uniform vec4 uTr,uNb;uniform vec2 uCB,uDir;uniform float uPx;      /* uTr: kind, progress, half the diagonal, span; uNb: old numeral x, y, 1/height, darkness */
vec4 field(sampler2D t,vec2 q,vec2 c){vec2 u=q/c*.5+.5,k=clamp(u,.003,.997);vec4 f=textureLod(t,k,0.);f.x+=length((u-k)*2.*c);return f;}
vec2 cut(vec2 p){
  float k=uTr.x,u=uTr.y;if(k<.5||u>=1.)return vec2(1.,0.);
  if(k<1.5){                                                   /* the old numeral becomes a window and flies past the camera */
    float S=exp(u*2.5),d=(field(uNB,(p-uNb.xy)*uNb.z/S,uCB).x*S-u*u*7.)/uNb.z;
    return vec2(smoothstep(uPx,-uPx,d),exp(-abs(d)*80.)*(1.-u));}
  if(k<2.5){float x=length(p)-uTr.z*1.05*(1.-pow(1.-u,2.4));return vec2(smoothstep(uPx,-uPx,x),exp(-abs(x)*60.)*(1.-u*.6));}
  if(k<3.5){                                                   /* twelve blades open one after the other, clockwise from the top */
    float r=length(p),t=(atan(p.x,p.y)/TAU+.5/12.)*12.,id=floor(t),f=t-id;id=mod(id,12.);
    float v=clamp(u*2.-id/12.,0.,1.);v*=2.-v;float x=(f-v)*r*TAU/12.;
    return vec2(v>=1.?1.:v<=0.?0.:smoothstep(uPx,-uPx,x),exp(-abs(x)*150.)*step(.001,v)*step(v,.999)*smoothstep(0.,.1,r));}
  float x=dot(p,uDir)-uTr.w*(.5-u);return vec2(smoothstep(-.03,.03,x),0.);
}`;

/* the picture, nearly true to its own colours, and the shadow the numeral throws on it */
const vsPic=HEAD+`uniform sampler2D uA;uniform vec4 uKA;out vec2 vUv;flat out float vLum;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);
  float s=0.;for(int i=0;i<5;i++)s+=dot(textureLod(uA,vec2(.5)+vec2(i==1?.13:i==2?-.13:0.,i==3?.13:i==4?-.13:0.),6.).rgb,Y);vLum=s*.2;}`;
const fsPic=HEAD+CUT+`
in vec2 vUv;flat in float vLum;out vec4 o;
uniform sampler2D uA,uB,uNA;uniform vec4 uKA,uKB,uSA,uSB,uNa,uGain;uniform vec2 uAH,uOA,uOB,uCA,uLod;uniform vec3 uEdge;uniform float uTaps,uGather,uRoll;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/* k: uv per unit across, uv per unit up, turn, how much the edges run ahead of the middle; s: smear along x, y, outwards, round */
vec3 shot(sampler2D t,vec2 p,vec4 k,vec4 s,float lod){
  vec3 c=vec3(0.);float n=uTaps,j=ign(gl_FragCoord.xy);
  for(float i=0.;i<n;i++){float f=n>1.?(i+j)/n:0.;vec2 q=p*(1.-s.z*f)+s.xy*(f-.5);float a=k.z+s.w*(f-.5),C=cos(a),S=sin(a);
    q=mat2(C,S,-S,C)*q;q/=1.+k.w*(.2+length(q));c+=textureLod(t,vec2(.5,.5)+q*k.xy*vec2(1.,-1.),lod).rgb;}
  return c/n;
}
vec3 shade(vec3 c,vec2 p,sampler2D t,vec4 n,vec2 cell,float a){
  if(n.w<=0.)return c;float C=cos(a),S=sin(a);vec2 q=mat2(C,-S,S,C)*(p-n.xy)*n.z;
  float near=field(t,q,cell).x,fall=field(t,q+mat2(C,-S,S,C)*vec2(-.03,.085),cell).x,l=smoothstep(.03,.30,vLum);
  float air=mix(.62,.26,l),k=mix(1.,mix(air,1.,smoothstep(-.10,.62,near)),n.w)*mix(1.,mix(.18,1.,smoothstep(-.06,.17,fall)),n.w);
  c*=k;return mix(vec3(dot(c,Y)),c,1.+.22*(1.-k));       /* darker, never greyer */
}
void main(){
  vec2 p=(vUv-.5)*uAH,w=p;vec2 m=cut(p);float r=length(p);
  /* the last second is drawn into its own centre */
  if(uGather>0.){float g=uGather,z=pow(1.-g,1.7)+1e-3,a=g*g*2.6*exp(-r*1.4),C=cos(a),S=sin(a);w=mat2(C,S,-S,C)*p/z;}
  vec3 a=vec3(0.),b=vec3(0.);
  if(m.x>0.){a=shot(uA,w-uOA,uKA,uSA,uLod.x)*uGain.x;a=shade(a,p,uNA,uNa,uCA,uRoll);}
  if(m.x<1.){vec2 q=p-uOB;if(uTr.x>1.5&&uTr.x<2.5){float x=max(r-uTr.z*1.05*(1.-pow(1.-uTr.y,2.4)),0.);q*=1.-.16*exp(-x*9.);}b=shade(shot(uB,q,uKB,uSB,uLod.y),p,uNB,uNb,uCB,0.);}
  vec3 c=mix(b,a,m.x)+uEdge*m.y*uGain.y;
  if(uGather>0.){                                              /* a disc of picture that shrinks into a star: cream, orange, magenta, violet, night */
    float g=uGather,R=length(w*uKA.xy),s=pow(g,3.);c=mix(vec3(.0021,.0018,.0093),c*(1.+g*2.2),mix(1.,smoothstep(.50,.30,R),smoothstep(0.,.12,g)));
    c+=s*(vec3(1.,.84,.58)*6.*exp(-r*60.)+vec3(1.,.36,.07)*1.1*exp(-r*17.)+vec3(.85,.05,.34)*.42*exp(-r*7.)+vec3(.16,.05,.75)*.20*exp(-r*2.7));}
  o=vec4(c,1.);
}`;

/* one numeral: its glyphs melted into one field (x: distance, yz: which way is out, shorter on a ridge), once a second */
const fsBake=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2DArray uSdf;uniform vec4 uG;uniform vec3 uCl;uniform vec2 uCell;
float g(vec2 q,vec2 k){if(k.x<-.5)return 9.;vec2 u=vec2((q.x-k.y)*uCl.x+.5,uCl.z+q.y*uCl.y),c=clamp(u,.004,.996);return textureLod(uSdf,vec3(c,k.x),0.).r+length((u-c)/uCl.xy);}
void main(){vec2 q=(vUv*2.-1.)*uCell,n=vec2(0.);float s=0.,W=0.,M=0.;
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 e=vec2(i,j);float w=exp(-dot(e,e)*.30),d=min(g(q+e*.0075,uG.xy),g(q+e*.0075,uG.zw));n+=e*w*d;M+=w*e.x*e.x;
    if(abs(i)+abs(j)<3){w=exp(-dot(e,e)*.6);d=min(g(q+e*.0030,uG.xy),g(q+e*.0030,uG.zw));s+=w*d;W+=w;}}
  o=vec4(s/W,n/(M*.0075),1.);}`;

/* the numeral: a real solid, marched inside its own box on screen */
const vsNum=HEAD+`uniform vec4 uBox;uniform vec2 uAH;uniform sampler2D uPic;out vec2 vP;flat out float vGain;
void main(){vec2 k=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:0.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:0.);vP=mix(uBox.xy,uBox.zw,k);gl_Position=vec4(vP/uAH*2.,0.,1.);
  vGain=clamp(.24/max(dot(textureLod(uPic,vec2(.5),12.).rgb,Y),.01),.75,3.2);}`;
const fsNum=HEAD+CUT+`
in vec2 vP;flat in float vGain;out vec4 o;
uniform sampler2D uNum,uPic;uniform vec2 uCell;uniform mat3 uR;uniform vec4 uGeo,uPos,uKA;uniform vec3 uPal[4];uniform int uKind;uniform float uOld,uTop,uHit,uLit,uT;
/* uGeo: height on screen, camera distance, half thickness, edge radius; uPos: x, y, opacity */
const float A1=-.025,A2=-.076,RT=.0158;                           /* neon: two tubes run inside the outline */
float solid(float d,float z){
  if(uKind==4)return min(length(vec2(d-A1,z)),length(vec2(d-A2,z)))-RT;
  float r=uGeo.w;vec2 w=vec2(d+r,abs(z)-uGeo.z+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
/* the picture stands all round the numeral; k: how many mips from the top, small is blurred */
vec3 env(vec2 d,float k){return textureLod(uPic,vec2(.5+d.x,.5-d.y),max(uTop-k,0.)).rgb*vGain;}
vec2 ball(vec3 R){return R.xy*.92/sqrt(2.*(1.+max(R.z,-.9)));}
/* studio: a wide soft light above, a tall strip on each side */
float boxes(vec3 R){return smoothstep(.42,.60,R.y)*smoothstep(1.,.90,R.y)*smoothstep(.9,.6,abs(R.x))*1.5+smoothstep(.12,.06,abs(R.x+.66-R.y*.1))*smoothstep(-.7,-.2,R.y)*1.1+smoothstep(.07,.03,abs(R.x-.74))*smoothstep(-.6,.2,R.y)*.8;}
void main(){
  vec2 ct=cut(vP);float show=(uOld>0.?1.-ct.x:ct.x)*uPos.z;if(show<=0.)discard;
  float D=uGeo.y,h=uKind==4?RT+.004:uGeo.z;vec3 ro=vec3(0.,0.,D)*uR,rd=normalize(vec3((vP-uPos.xy)/uGeo.x,-D))*uR;if(rd.z>-.03)discard;
  float t=(h-ro.z)/rd.z,t1=(-h-ro.z)/rd.z,px=uPx/uGeo.x/D,m=1e3,tm=t;bool hit=false;
  for(int i=0;i<34;i++){vec3 q=ro+rd*t;float d=solid(field(uNum,q.xy,uCell).x,q.z),w=d/(px*t);if(w<m){m=w;tm=t;}if(w<.3){hit=true;break;}t+=max(d*.94,px*t*.4);if(t>t1)break;}
  float al=hit?1.:1.-smoothstep(.3,1.3,m),pa=0.;vec3 pc=vec3(0.);
  if(uKind==4){                                                /* neon is mounted on black glass, cut to the shape of the numeral */
    float e=field(uNum,(ro+rd*((-RT-ro.z)/rd.z)).xy,uCell).x,w=px*D;pa=smoothstep(w,-w,e)*.93;pc=(uPal[0]*exp(-abs(e-A1)*38.)*.30+uPal[1]*exp(-abs(e-A2)*38.)*.22)*uLit+vec3(.004,.004,.010);}
  if(al+pa<=0.)discard;
  vec3 q=ro+rd*tm,n,V=-(uR*rd);vec4 f=field(uNum,q.xy,uCell);vec2 g=f.yz/max(length(f.yz),.55);float d=f.x,zz=clamp(q.z/uGeo.z*.5+.5,0.,1.);
  if(uKind==4){float a=d-A1,b=d-A2;n=normalize(vec3(g*(abs(a)<abs(b)?a:b),q.z+1e-4));}
  else{float r=uGeo.w;vec2 w=vec2(d+r,abs(q.z)-uGeo.z+r);if(w.x>0.&&w.y>0.){w=normalize(w);n=normalize(vec3(g*w.x,w.y*sign(q.z)));}else n=w.x>w.y?vec3(g,0.):vec3(0.,0.,sign(q.z));}
  vec3 N=uR*n,P=uR*q;N=normalize(N+V*max(.16-dot(N,V),0.));vec3 R=reflect(-V,N);      /* the very rim mirrors half the world into one pixel: hold it back */
  float nv=max(dot(N,V),0.),fr=.04+.96*pow(1.-nv,5.),key=max(dot(N,normalize(vec3(-.32,.62,.72))),0.);
  vec3 amb=env(N.xy*.40+P.xy*.07,3.6),c;
  float side=1.-abs(n.z),ao=mix(1.,mix(.30,1.,zz),side);
  /* a band of light runs over the face on every beat */
  float x=P.x*.8+P.y*.45,sweep=exp(-pow((x+1.5-uHit*3.6)/.16,2.))*step(uHit,.999);
  if(uKind==0||uKind==5){
    c=vec3(.95,.955,.965)*(key*1.20+.06+amb*mix(.20,1.45,side)+(P.y*.16-P.x*.05)*(1.-side))*ao;
    if(uKind==5&&side>.5){                                       /* sides: four bands of coloured light running back */
      float k=(1.-zz)*4.,i=floor(k);int a=int(clamp(i,0.,3.)),b=int(clamp(i+1.,0.,3.));vec3 l=mix(uPal[a],uPal[b],smoothstep(.0,1.,fract(k)));
      c=l*(.55+1.05*key+.5*max(N.y,0.))*uLit+l*pow(max(1.-nv,0.),2.)*.5;}
    c+=env(ball(R),6.)*fr*.9+boxes(R)*mix(.05,.55,smoothstep(.02,.4,side))*(.4+fr)+sweep*.35*(1.-side);
  }else if(uKind==1){
    /* liquid glass: the whole thickness is a lens, milky enough to be read */
    vec2 s=vP*uKA.xy,b=-N.xy*.27;float l=length(s),rim=pow(1.-nv,2.2);s*=-(.15*smoothstep(0.,.10,l)/max(l,1e-3)+.85);
    vec3 a=vec3(env(s+b*.92,6.4).r,env(s+b,6.4).g,env(s+b*1.10,6.4).b);
    c=a*mix(1.5,.7,rim)+vec3(.24,.25,.27)*(.4+.6*key)+env(ball(R),5.6)*(.08+fr)+boxes(R)*(.42+fr)+vec3(1.)*(smoothstep(.30,.0,nv)*.5+smoothstep(.35,.9,-N.y)*rim*.45+smoothstep(-.012,-.004,d)*.35)+sweep*.4;
    al*=.985;
  }else if(uKind==2||uKind==3){
    /* metal: the picture and a bright studio in a mirror, with a thin dark horizon that draws the shape */
    vec3 T=uKind==2?vec3(.98,.985,1.):mix(vec3(1.,.60,.16),vec3(1.,.80,.42),fr);
    float up=smoothstep(-.03,.42,R.y),dn=smoothstep(-.10,-.85,R.y);
    vec3 e=env(ball(R),6.5);
    c=T*(e*(uKind==2?1.7:1.2)+up*(uKind==2?.34:.80)+dn*.22+boxes(R)*1.25+.03)*mix(.55,1.,ao)+sweep*.5*T;
  }else{
    /* neon: white-hot in the middle of the tube, its colour towards the edge */
    float core=pow(nv,7.);vec3 l=mix(uPal[0],uPal[1],step(abs(d-A2),abs(d-A1)));
    c=(l*2.3+vec3(1.)*core*1.1)*uLit+boxes(R)*.25;
  }
  o=(vec4(max(c,0.),1.)*al+vec4(pc,1.)*pa*(1.-al))*show;
}`;

/* sparks between the numeral and the camera: every place is computed, nothing is stored. They run faster than the picture */
const vsDust=HEAD+`uniform vec2 uAH;uniform vec4 uDu;uniform sampler2D uPic;uniform float uT,uPull;out vec2 vQ;out vec4 vC;out float vL;      /* uDu: distance flown, speed, light, count */
vec3 h3(float n){return fract(sin(vec3(n,n+17.3,n+41.7)*vec3(12.9898,78.233,37.719))*43758.5453);}
void main(){
  vec3 h=h3(float(gl_InstanceID)+1.),k=h3(float(gl_InstanceID)*1.7+9.);vec2 c=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:0.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);
  float z=.16+1.9*fract(h.z-uDu.x*(.6+.4*k.x)),a=h.x*TAU,R=mix(.10,.95,sqrt(h.y));vec2 d=vec2(cos(a)*mix(uAH.x/uAH.y,1.,.35),sin(a))*R;
  d+=.012*vec2(sin(uT*.9+h.y*40.),cos(uT*.7+h.x*40.));
  vec2 p0=d/z,p1=d/(z+uDu.y*.16+.0001);if(uPull>0.){p0*=1.-uPull;p1*=1.-uPull;}
  vec2 l=p0-p1;float L=length(l),w=mix(.0011,.0030,k.y)/pow(z,.7);vec2 t=L>1e-5?l/L:vec2(1.,0.);
  vec2 p=mix(p1-t*w,p0+t*w,c.x)+vec2(-t.y,t.x)*w*c.y;gl_Position=vec4(p/uAH*2.,0.,1.);
  vQ=vec2(c.x*(L+2.*w)-w,c.y*w)/w;vL=L/w;
  float tw=.55+.45*sin(uT*(3.+6.*k.z)+k.x*40.);
  vec3 col=textureLod(uPic,vec2(.5)+vec2(cos(a),-sin(a))*.36,5.).rgb;col/=max(max(col.r,max(col.g,col.b)),.05);
  vC=vec4(mix(col,vec3(1.,.90,.72),.45)*uDu.z*mix(1.,tw,step(uDu.y,.6))*2.6/(1.+.05*vL),1.)*smoothstep(.16,.34,z)*smoothstep(2.06,1.5,z);
}`;
const fsDust=HEAD+`in vec2 vQ;in vec4 vC;in float vL;out vec4 o;void main(){float x=max(max(vQ.x-vL,-vQ.x),0.),r=x*x+vQ.y*vQ.y,f=max(1.-r,0.);o=vec4(vC.rgb*f*f*mix(1.,clamp(vQ.x/max(vL,1.),0.,1.),smoothstep(1.,6.,vL)),0.);}`;

const fsDown=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPxl;uniform float uFirst;
vec3 f(vec2 e){vec3 c=textureLod(uTex,vUv+uPxl*e,0.).rgb;if(uFirst>.5){float m=max(c.r,max(c.g,c.b));c*=max(m-.82,0.)/max(m,1e-3)/(1.+m*.16);}return c;}
void main(){o=vec4((f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.)))*.25,1.);}`;
const fsUp=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPxl;uniform float uK;
void main(){vec3 s=texture(uTex,vUv).rgb*4.;vec2 d=uPxl;
  s+=(texture(uTex,vUv+vec2(d.x,0.)).rgb+texture(uTex,vUv-vec2(d.x,0.)).rgb+texture(uTex,vUv+vec2(0.,d.y)).rgb+texture(uTex,vUv-vec2(0.,d.y)).rgb)*2.;
  s+=texture(uTex,vUv+d).rgb+texture(uTex,vUv-d).rgb+texture(uTex,vUv+vec2(d.x,-d.y)).rgb+texture(uTex,vUv+vec2(-d.x,d.y)).rgb;o=vec4(s/16.*uK,1.);}`;
const fsOut=HEAD+`
in vec2 vUv;out vec4 o;uniform sampler2D uTex,uBloom;uniform vec2 uAH,uCss;uniform vec4 uFl;uniform vec3 uLight;uniform float uT,uSplit;      /* uFl: radius of the light, its softness, strength of the corner shade */
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 tone(vec3 x){const float a=.76;vec3 y=a+(1.-a)*(1.-exp(-(x-a)/(1.-a)));return mix(x,y,step(a,x));}
vec3 srgb(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){
  vec2 p=(vUv-.5)*uAH,e=(vUv-.5)*uSplit;vec3 c=texture(uTex,vUv).rgb;
  if(uSplit>0.){c.r=texture(uTex,vUv-e).r;c.b=texture(uTex,vUv+e).b;}
  c+=texture(uBloom,vUv).rgb*.12;
  /* the words stand in the corners: the picture steps back there, without a visible edge */
  vec2 s=vUv*uCss;float t=uCss.y-s.y,a=length(s/vec2(420.,190.)),b=length(vec2(s.x,t)/vec2(330.,120.)),d=length(vec2(uCss.x-s.x,t)/vec2(300.,120.)),g=length(vec2(uCss.x-s.x,s.y)/vec2(170.,130.));
  float k=1.-uFl.z*max(max(.74*exp(-a*a),.66*exp(-b*b)),max(.58*exp(-d*d),.5*exp(-g*g)));k*=1.-.22*smoothstep(.62,1.15,length(p/vec2(max(uAH.x,1.),1.))*1.25);
  c=srgb(tone(c*k));c+=(h21(gl_FragCoord.xy+fract(uT)*61.)+h21(gl_FragCoord.xy+17.+fract(uT)*37.)-1.)/255.;
  if(uFl.x>0.)c=mix(c,uLight,smoothstep(uFl.x,uFl.x-uFl.y,length(p)));
  o=vec4(c,1.);
}`;

/* ================= numerals as distance fields ================= */
const FACE='"Google Sans Flex","SF Pro Display",-apple-system,"Segoe UI Variable Display","Segoe UI",Roboto,"HarmonyOS Sans SC","MiSans","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
const CAP=288,PAD=84,EDGE=PAD/CAP;                             /* the margin is as wide as the shadow a numeral throws */
/* the glyph's edge is found to a fraction of a pixel from its antialiasing, then two sweeps carry the nearest edge point to every pixel:
   smooth enough to be blown up to the whole screen. In slices of a few milliseconds, for it may run while the pictures do */
async function outline(ctx,W,H,ch,px,base){
  let t0=performance.now();const slice=shown?5:12,breathe=y=>!(y&7)&&performance.now()-t0>slice?rest().then(()=>{t0=performance.now()}):null;
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff';const m=ctx.measureText(ch);
  ctx.fillText(ch,W/2-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,base);
  const d=ctx.getImageData(0,0,W,H).data,N=W*H,a=new Float32Array(N),nx=new Float32Array(N).fill(1e5),ny=new Float32Array(N).fill(1e5),D=new Float32Array(N).fill(1e10),r=new Float32Array(N);
  for(let i=0;i<N;i++)a[i]=d[i*4]/255;
  for(let y=1,w;y<H-1;y++){if(w=breathe(y))await w;for(let x=1;x<W-1;x++){
    const i=y*W+x,c=a[i];if(c===a[i-1]&&c===a[i+1]&&c===a[i-W]&&c===a[i+W]&&(c===0||c===1))continue;
    if((c===0||c===1)&&Math.max(Math.abs(c-a[i-1]),Math.abs(c-a[i+1]),Math.abs(c-a[i-W]),Math.abs(c-a[i+W]))<1)continue;
    let gx=a[i+1-W]+2*a[i+1]+a[i+1+W]-a[i-1-W]-2*a[i-1]-a[i-1+W],gy=a[i+W-1]+2*a[i+W]+a[i+W+1]-a[i-W-1]-2*a[i-W]-a[i-W+1];
    const l=Math.hypot(gx,gy);if(l<1e-3)continue;gx/=l;gy/=l;const t=(c-.5)*Math.max(Math.abs(gx),Math.abs(gy));
    nx[i]=x-gx*t;ny[i]=y-gy*t;D[i]=t*t;
  }}
  const from=(i,j,x,y)=>{const e=x-nx[j],f=y-ny[j],q=e*e+f*f;if(q<D[i]){D[i]=q;nx[i]=nx[j];ny[i]=ny[j]}};
  for(let y=1,w;y<H;y++){if(w=breathe(y))await w;const o=y*W;for(let x=1;x<W-1;x++){const i=o+x;from(i,i-1,x,y);from(i,i-W-1,x,y);from(i,i-W,x,y);from(i,i-W+1,x,y)}for(let x=W-2;x>=0;x--)from(o+x,o+x+1,x,y)}
  for(let y=H-2,w;y>=0;y--){if(w=breathe(y))await w;const o=y*W;for(let x=W-2;x>0;x--){const i=o+x;from(i,i+1,x,y);from(i,i+W+1,x,y);from(i,i+W,x,y);from(i,i+W-1,x,y)}for(let x=1;x<W;x++)from(o+x,o+x-1,x,y)}
  for(let i=0;i<N;i++)r[(H-1-(i/W|0))*W+i%W]=Math.min(Math.sqrt(D[i]),CAP)*(a[i]>=.5?-1:1)/CAP;      /* signed, upside down for GL */
  return r;
}

/* ================= state ================= */
const rest=ms=>new Promise(r=>setTimeout(r,ms||0)),SMALL=Math.min(screen.width,screen.height)<700;
let root,cv,gl,P,G,face=null,making='',live,num,say,cssv,shown=false,mode='',ready=false,dead=false,keep=null,raf=0,zeroed=null,done=null,quality=0,lastS=-1,beat=-1;
const DENSE=[1,.85,.7,.55,.42],baked=new Map(),pics=[];        /* pics[n]: {blob, img, tex, ...} of second n */
const pic=n=>pics[n]=pics[n]||{n:n},info=n=>(NY.WORLD||[]).find(w=>w.n===n);
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.substr(i,2),16)/255;return c<.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)});
/* neighbours on the colour wheel, four at a time */
const FAM=[['gold','orange','red','magenta'],['orange','red','magenta','violet'],['magenta','violet','blue','cyan'],['violet','blue','cyan','green'],['cyan','blue','violet','magenta'],['gold','green','cyan','blue']];
const hues=n=>FAM[at(HUES,n)|0].map(k=>(NY.C||{})[k]||'#FF2E88');
/* 0 calm, 1 everything: three acts, each building up */
const energy=s=>s>30?(TOP-s)/30*.28:s>10?.38+(30-s)/20*.30:.80+(10-s)/10*.20;

/* ================= the sixty pictures: fetch, decode, hand over ================= */
let fetching=0,took=900,want=0;
function fetchAll(){
  if(want||!window.fetch)return;want=1;
  const go=()=>{for(let i=0;i<3;i++)next()};
  if(NY.WORLD)go();else if(NY.js)Promise.resolve(NY.js('world.js')).then(go);
}
/* the next one needed that can still arrive in time; on a slow line that means leaving some out */
async function next(){
  while(!dead){
    const l=NY.left(),room=fetching?took/1000*1.15+.35:.5;let w=null;
    for(const o of NY.WORLD||[]){const p=pic(o.n);if(!p.asked&&o.n<=l-(l<TOP+1?room:0)){w=o;break}}
    if(!w)return;const p=pic(w.n);p.asked=true;fetching++;
    const hurry=l<TOP&&(w.n>l-1.6||took>2600);                  /* the small version first when there is hardly time */
    for(let i=0;i<3&&!p.blob&&!dead;i++){
      if(i){if(w.n>NY.left()-.6)break;await rest(400*i)}
      const t=performance.now();
      try{const r=await fetch('/2027/y60/'+(hurry&&!i?'s/':'')+w.file);if(r.ok){p.blob=await r.blob();took=mix(took,performance.now()-t,.5)}else if(r.status===404&&!(hurry&&!i))break}catch(e){}}
    p.over=true;
  }
}
/* a second whose picture never came: rays and rings of light from the palette */
function painted(n){
  const c=doc.createElement('canvas'),S=c.width=c.height=512,x=c.getContext('2d'),H=hues(n),R=k=>{const v=sin(n*78.23+k*12.99)*43758.5453;return v-Math.floor(v)},rgb=(h,a)=>'rgba('+[1,3,5].map(i=>parseInt(h.substr(i,2),16)).join()+','+a+')';
  let g=x.createRadialGradient(256,256,40,256,256,362);g.addColorStop(0,'#07061A');g.addColorStop(.5,H[2]);g.addColorStop(1,H[1]);x.fillStyle=g;x.fillRect(0,0,S,S);
  x.globalCompositeOperation='lighter';x.translate(256,256);
  for(let i=0;i<48;i++){const w=.03+.07*R(i),a=(i+R(i+60)*.8)/48*6.2832,h=H[i%4];g=x.createRadialGradient(0,0,70,0,0,370);g.addColorStop(0,rgb(h,0));g.addColorStop(.55,rgb(h,.16+.3*R(i+9)));g.addColorStop(1,rgb(h,.5));x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(cos(a-w)*420,sin(a-w)*420);x.lineTo(cos(a+w)*420,sin(a+w)*420);x.fill()}
  for(let i=0;i<5;i++){const r=96+i*50+20*R(i+30);[[14,.10],[6,.22],[2,.9]].forEach(k=>{x.lineWidth=k[0];x.strokeStyle=rgb(i%2?H[0]:'#FFF3DC',k[1]);x.beginPath();x.arc(0,0,r,0,7);x.stroke()})}
  x.globalCompositeOperation='source-over';g=x.createRadialGradient(0,0,30,0,0,230);g.addColorStop(0,'rgba(7,6,26,.92)');g.addColorStop(1,'rgba(7,6,26,0)');x.fillStyle=g;x.fillRect(-256,-256,S,S);
  return c;
}
/* textures are used again and again: current, previous, the next three */
const pool=[];
function upload(src,w,h){
  let k=pool.findIndex(t=>t.w===w&&t.h===h),t=k<0?null:pool.splice(k,1)[0];
  if(!t){while(pool.length>1)gl.deleteTexture(pool.pop().t);
    t={t:gl.createTexture(),w:w,h:h,top:Math.floor(Math.log2(Math.max(w,h)))};gl.bindTexture(gl.TEXTURE_2D,t.t);gl.texStorage2D(gl.TEXTURE_2D,t.top+1,gl.SRGB8_ALPHA8,w,h);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]))}
  gl.bindTexture(gl.TEXTURE_2D,t.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);return t;
}
const second=l=>Math.min(Math.ceil(l),TOP),calm=()=>{const l=NY.left(),a=Math.ceil(l)-l;return!shown||l>TOP+.3||a>.26&&a<.80};
const blobImage=b=>{const i=new Image();i.alt='';i.decoding='async';i.src=URL.createObjectURL(b);return i};
/* one thing at a time, and nothing near a beat: decode away from the page, then one texture in a frame of its own */
async function feed(){
  while(!dead){
    const l=NY.left(),s=second(l),a=Math.ceil(l)-l;if(s<1&&zeroed!==null)return;
    for(const p of pics)if(p&&p.n>s+(a>.4?0:1)&&p.n>s){          /* seen: give everything back */
      if(p.tex){pool.push(p.tex);p.tex=null}if(p.img){if(p.img.src)URL.revokeObjectURL(p.img.src);p.img=null}p.blob=null}
    let job=null;const cold=mode==='gl'&&ready;
    for(let n=s;n>s-4&&n>0&&!job;n--){
      const p=pic(n),has=ready&&gl?p.tex:p.img;
      if(has&&!(has.fake&&p.blob&&(n<s||!cold&&a<.6)))continue;
      if(p.blob&&!p.bad)job={p:p};
      else if((n===s||n===s-1&&(p.over||a>.55))&&!has)job={p:p,fake:true};
    }
    if(!job||!calm()&&cold){await rest(job?12:45);continue}
    const p=job.p;
    try{
      if(ready&&gl){
        let b;
        if(job.fake)b=painted(p.n);
        else if(window.createImageBitmap){const S=SMALL?1024:1280;b=await createImageBitmap(p.blob,{resizeWidth:S,resizeHeight:S,resizeQuality:'high'}).catch(()=>createImageBitmap(p.blob))}
        else{b=blobImage(p.blob);await b.decode();URL.revokeObjectURL(b.src)}
        while(!calm()&&cold&&!dead)await rest(12);
        await Promise.race([new Promise(requestAnimationFrame),rest(80)]);
        if(dead||!gl||gl.isContextLost())continue;
        if(p.tex)pool.push(p.tex);p.tex=upload(b,b.naturalWidth||b.width,b.naturalHeight||b.height);p.tex.fake=!!job.fake;if(b.close)b.close();
      }else{
        const i=job.fake?painted(p.n):blobImage(p.blob);if(i.decode)await i.decode();i.fake=!!job.fake;i.className='s27-pic';if(!dead)p.img=i;
      }
    }catch(e){if(job.fake)return;p.bad=true}
    await rest(shown&&cold?30:0);
  }
}

/* ================= WebGL ================= */
function program(vs,fs){
  const p=gl.createProgram();[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(function(a){const s=gl.createShader(a[0]);gl.shaderSource(s,a[1]);gl.compileShader(s);gl.attachShader(p,s)});
  gl.linkProgram(p);return{p:p};
}
/* compile without holding the page: let the driver work in parallel and only ask when it says it is done */
async function compile(){
  const par=gl.getExtension('KHR_parallel_shader_compile'),src={bake:[vsFull,fsBake],pic:[vsPic,fsPic],num:[vsNum,fsNum],dust:[vsDust,fsDust],down:[vsFull,fsDown],up:[vsFull,fsUp],out:[vsFull,fsOut]},S={};
  for(const k in src){S[k]=program(src[k][0],src[k][1]);if(!par)await rest()}
  for(const k in S){
    if(par)while(!dead&&!gl.isContextLost()&&!gl.getProgramParameter(S[k].p,par.COMPLETION_STATUS_KHR))await rest(12);
    if(dead||gl.isContextLost())throw new Error('stage: context gone');
    const p=S[k].p,u=S[k].u={};
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('stage '+k+': '+gl.getProgramInfoLog(p)+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' '));
    for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}
    if(!par)await rest();
  }
  return S;
}
function target(w,h){
  const t=gl.createTexture(),b=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
  gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  return{t:t,b:b,w:w,h:h};
}
function drop(t){if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.b)}}
function layout(){const W=root.clientWidth||innerWidth,H=root.clientHeight||innerHeight;return{W:W,H:H,tall:H>W,A:W/H}}
function fit(L){                                             /* canvas at full density; the heavy passes at whatever this device can hold */
  const d=Math.min(devicePixelRatio||1,2),w=Math.round(L.W*d),h=Math.round(L.H*d),s=Math.min(1,Math.sqrt((SMALL?1.2e6:2.4e6)/(w*h)))*DENSE[quality],sw=Math.max(2,Math.round(w*s)),sh=Math.max(2,Math.round(h*s));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  if(!G.scene||G.scene.w!==sw||G.scene.h!==sh){
    drop(G.scene);G.mips.forEach(drop);G.scene=target(sw,sh);G.mips=[];
    for(let i=0,x=sw,y=sh;i<6&&Math.min(x,y)>12;i++){x=Math.max(1,x>>1);y=Math.max(1,y>>1);G.mips.push(target(x,y))}
  }
}
/* two sets of ten glyphs, a few milliseconds at a time, the ones needed first made first: narrower ones that stand in pairs, wide ones for the last ten */
async function glyphs(){
  const tall=innerHeight>innerWidth,key=(tall?'t':'w')+(doc.fonts&&Array.from(doc.fonts).some(f=>/Google Sans Flex/.test(f.family)&&f.status==='loaded')?1:0);
  if(making===key||face&&face.key===key)return;making=key;
  const c=doc.createElement('canvas'),f={key:key,sets:[]};let ctx=c.getContext('2d',{willReadFrequently:true});
  const set=(st,px)=>{ctx.font='900 '+st+' '+px+'px '+FACE;if('fontStretch'in ctx)ctx.fontStretch=st;ctx.textBaseline='alphabetic'};
  for(const st of tall?['extra-condensed','normal']:['normal','expanded']){
    set(st,400);const px=400*CAP/ctx.measureText('7').actualBoundingBoxAscent;set(st,px);const ink=[];
    for(let i=0;i<10;i++){const m=ctx.measureText(String(i));ink.push((m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/CAP)}
    const mw=Math.max.apply(0,ink),W=Math.ceil((mw*CAP+PAD*2)/4)*4,H=CAP+PAD*2,t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.R16F,W,H,10);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D_ARRAY,a[0],a[1]));
    f.sets.push({t:t,W:W,H:H,px:px,st:st,ink:ink,mw:mw,has:0});
  }
  const s=clamp(second(NY.left()),1,TOP),list=[];
  for(let k=s;k>0;k--)String(k).split('').forEach(d=>list.push([k>10?0:1,+d,k]));
  const fresh=!face;if(fresh)face=f;
  for(const [k,n,when] of list){
    const S=f.sets[k];if(S.has>>n&1)continue;
    while(shown&&ready&&!calm()&&!dead&&when<second(NY.left())-1)await rest(12);
    if(dead||!gl||gl.isContextLost())return;
    if(making!==key){if(!fresh)f.sets.forEach(S=>gl.deleteTexture(S.t));return}      /* turned back meanwhile */
    if(c.width!==S.W||c.height!==S.H){c.width=S.W;c.height=S.H}set(S.st,S.px);
    const data=await outline(ctx,S.W,S.H,String(n),S.px,PAD+CAP);if(dead||!gl||gl.isContextLost())return;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,S.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,n,S.W,S.H,1,gl.RED,gl.FLOAT,data);S.has|=1<<n;await rest();
  }
  if(!fresh){const old=face;while(shown&&beat===second(NY.left())&&!dead)await rest(8);if(dead||!gl)return;face=f;old.sets.forEach(S=>gl.deleteTexture(S.t));baked.forEach(b=>G.free.push(b.g));baked.clear()}      /* new numerals only on the beat */
}
/* second n as one field, made ahead of its beat */
function bake(n){
  let b=baked.get(n);if(b||!face||n<1)return b;
  const S=face.sets[n>10?0:1],t=String(n).split('').map(Number);if(t.some(d=>!(S.has>>d&1)))return null;
  const gap=n===11?.13:.075,w=t.reduce((a,d)=>a+S.ink[d],0)+(t.length-1)*gap,g=G.free.pop()||target(860,456),c=[w/2+EDGE,.5+EDGE],k=[-1,0,-1,0];
  let x=-w/2;t.forEach((d,i)=>{k[i*2]=d;k[i*2+1]=x+S.ink[d]/2;x+=S.ink[d]+gap});
  gl.disable(gl.BLEND);gl.bindVertexArray(G.none);into(g);const u=use('bake');tex(u.uSdf,0,S.t,gl.TEXTURE_2D_ARRAY);gl.uniform4fv(u.uG,k);gl.uniform3f(u.uCl,CAP/S.W,CAP/S.H,(PAD+CAP/2)/S.H);gl.uniform2f(u.uCell,c[0],c[1]);tri();
  b={g:g,cell:c,w:w,max:n>10?S.mw*2+gap:n===10?S.ink[1]+S.ink[0]+gap:S.mw};baked.set(n,b);return b;
}
function use(p){gl.useProgram(P[p].p);return P[p].u}
function tex(u,i,t,kind){if(!u)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(kind||gl.TEXTURE_2D,t);gl.uniform1i(u,i)}
function into(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.b:null);gl.viewport(0,0,t?t.w:cv.width,t?t.h:cv.height)}
const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);

/* ================= the camera and the numeral, second by second ================= */
const CUTN={p:0,z:1,i:2,b:3,w:4,v:4,t:0},KIND={e:0,g:1,c:2,o:3,n:4,s:5},SPAN=.24,side=s=>s%2?1:-1;
/* where the camera of second s is at age a; it runs on past 1 while the cut takes the picture away */
function camera(s,a,L){
  const E=energy(s),me=at(CUTS,s),nx=s>1?at(CUTS,s-1):'p',hit=exp(-a*mix(9,12,E)),o=clamp((a-.87)/.13,0,2.6),o2=o*o,c={zoom:1.012+mix(.050,.085,E)*a+mix(.09,.22,E)*hit,rot:0,smear:[0,0,mix(.10,.24,E)*hit*hit,0],off:[0,0],push:mix(.03,.07,E)*a};
  if(me==='t'){c.rot=side(s)*mix(.45,.8,E)*exp(-a*10);c.smear[3]=.42*exp(-a*15);c.smear[2]*=.4}
  if(me==='z')c.zoom-=mix(.09,.22,E)*hit*1.5;                     /* it comes towards us out of the numeral, not back from the camera */
  if(s>1){
    if(nx==='t'){c.rot-=side(s-1)*o2*mix(.05,.10,E);c.smear[3]+=.06*o2}
    else if(nx==='z'){c.zoom+=o2*.10;c.smear[2]+=.05*o2}
    else if(nx!=='w'&&nx!=='v'){c.zoom+=o2*mix(.02,.05,E);c.smear[2]+=.03*o2}
  }
  return c;
}
function pose(s,a,L){
  const E=energy(s),me=at(CUTS,s),nx=s>1?at(CUTS,s-1):'p',k=side(s),big=s<=10,sp=exp(-a*mix(10,8.5,E)),wob=sp*cos(a*mix(17,20,E)),o=clamp((a-.88)/.12,0,1),
    b=bake(s),m=b?b.max:1,h=big?Math.min(L.H*(L.tall?.60:.74),L.W*(L.tall?.80:.62)/m):Math.min(L.H*(L.tall?.42:mix(.49,.58,E)),L.W*(L.tall?.80:mix(.54,.60,E))/m),
    r={b:b,h:h/L.H,x:0,y:0,sc:1+.03*a+mix(.16,.42,E)*wob+o*o*.05,yaw:k*(mix(.20,.30,E)-.13*a),pit:-.07+.03*a,rol:0,a:1};
  if(me==='z'||me==='i')r.sc=1+.03*a-mix(.40,.60,E)*exp(-a*mix(13,11,E))*cos(a*10)*(me==='i'?.6:1);
  if(me==='b')r.yaw+=k*.55*wob;else if(me==='t')r.rol=k*.30*wob;else if(me==='p')r.pit-=.30*wob;
  return r;
}
/* column-major: turn, tip, roll */
function rot(y,p,r){const a=cos(y),b=sin(y),c=cos(p),d=sin(p),e=cos(r),f=sin(r);return[e*a-f*d*b,f*a+e*d*b,-c*b, -f*c,e*c,d, e*b+f*d*a,f*b-e*d*a,c*a]}
/* the dust is flown through: fast on every beat, slowly in between */
const LEG=[0];for(let i=1;i<=TOP+2;i++)LEG[i]=LEG[i-1]+mix(.10,.62,energy(TOP+1-i));
function flight(s,a){const i=TOP-s,v=LEG[i+1]-LEG[i],k=mix(6,8,energy(s)),e=1-exp(-k);return[LEG[i]+v*(.35*a+.65*(1-exp(-a*k))/e),v*(.35+.65*k*exp(-a*k)/e)]}

function solid(s,a,L,age,old,T){                               /* draws second s's numeral */
  const n=pose(s,a,L);if(!n.b)return;
  const kind=KIND[at(MADE,s)]||0,p=pics[s]&&pics[s].tex||G.blank,u=use('num'),D=3.1,deep=[.16,.155,.155,.155,.03,.34][kind],R=[.030,.150,.150,.150,.03,.018][kind],j=T.jolt||[0,0],t=[T.off[0]+j[0]*.5,T.off[1]+j[1]*.5];
  let sc=n.sc,sx=1;if(T.gather){const g=T.gather;sc*=Math.pow(1-g,1.35)+.0001}
  const h=n.h*sc,M=rot(n.yaw*(1-(T.gather||0)),n.pit,n.rol),hw=n.b.w/2+.02,hh=.53,d=kind===4?.04:deep;let x0=9,y0=9,x1=-9,y1=-9;
  for(let i=0;i<8;i++){const X=i&1?hw:-hw,Y=i&2?hh:-hh,Z=i&4?d:-d,x=M[0]*X+M[3]*Y+M[6]*Z,y=M[1]*X+M[4]*Y+M[7]*Z,z=M[2]*X+M[5]*Y+M[8]*Z,k=D/(D-z);x0=Math.min(x0,x*k);x1=Math.max(x1,x*k);y0=Math.min(y0,y*k);y1=Math.max(y1,y*k)}
  tex(u.uNum,0,n.b.g.t);tex(u.uPic,1,p.t);tex(u.uNB,2,T.nb||n.b.g.t);cutUniforms(u,T);
  gl.uniform2f(u.uAH,L.A,1);gl.uniform4f(u.uBox,x0*h+t[0],y0*h+t[1],x1*h+t[0],y1*h+t[1]);gl.uniform2fv(u.uCell,n.b.cell);gl.uniformMatrix3fv(u.uR,false,M);
  gl.uniform4f(u.uGeo,h,D,deep,R);gl.uniform4f(u.uPos,t[0],t[1],n.a,0);const c=cover(p,L);gl.uniform4f(u.uKA,c[0],c[1],0,0);
  gl.uniform3fv(u.uPal,[].concat.apply([],hues(s).map(lin)));gl.uniform1i(u.uKind,kind);gl.uniform1f(u.uOld,old?1:0);gl.uniform1f(u.uTop,p.top);gl.uniform1f(u.uHit,clamp(a/.55,0,1));gl.uniform1f(u.uLit,1+mix(.3,.9,energy(s))*exp(-a*6)+(T.gather||0)*3);gl.uniform1f(u.uT,T.t);
  gl.drawArrays(gl.TRIANGLES,0,6);
}
const cover=(p,L)=>{const k=Math.max(L.W/p.w,L.H/p.h);return[L.H/(p.w*k),L.H/(p.h*k)]};      /* uv per screen height */
function cutUniforms(u,T){gl.uniform4f(u.uTr,T.k,T.u,T.diag,T.span);gl.uniform4f(u.uNb,0,0,T.nbz||1,T.nbw||0);gl.uniform2fv(u.uCB,T.nbc||[1,1]);gl.uniform2fv(u.uDir,T.dir||[1,0]);gl.uniform1f(u.uPx,T.px)}

function draw(l){
  const L=layout();fit(L);
  if(keep===null&&l<=1)keep=!!(NY.cross&&NY.cross.ready);       /* the last picture stays as it is: cross.js takes it from the screen and lets it fall */
  const z=zeroed===null||keep?-1:Math.max(0,zeroed-l),s=clamp(second(l),0,TOP),n=Math.max(s,1),pre=Math.max(0,l-TOP),a=z>=0||l<=0?1:clamp(Math.ceil(l)-l,0,1),age=pre?0:a,E=energy(n),t=200-l;
  const now=pics[n]&&pics[n].tex||G.blank,old=n<TOP&&pics[n+1]&&pics[n+1].tex,run=n<TOP&&age<SPAN&&old&&baked.get(n+1);
  const T={t:t,k:0,u:1,diag:Math.hypot(L.A,1)/2,span:1,px:Math.max(1/L.H,1/G.scene.h),gather:n===1&&!keep?z>=0?1:Math.pow(smooth(.30,1,a),1.4)*.995:0};
  const ca=camera(n,pre?-.0:age,L),cb=run?camera(n+1,1+age,L):null,me=at(CUTS,n);if(pre){ca.zoom=1.012+.09+.22*smooth(0,1.6,pre);ca.smear[2]=0}
  let oa=[0,0],ob=[0,0];
  if(run){
    const v=clamp(age/(me==='b'?.8*SPAN:SPAN),0,1),nb=baked.get(n+1);T.k=CUTN[me];T.u=T.k?v:1;T.nb=nb.g.t;T.nbc=nb.cell;
    const pb=pose(n+1,1,L);T.nbz=1/(pb.h*pb.sc);T.nbw=me==='z'?0:1;
    if(T.k===4){                                               /* both pictures ride on one belt that stops dead on the new one */
      const w=me==='w',d=w?[side(n),0]:[0,-1],X=1-Math.pow(1-clamp((age+.055)/(SPAN+.055),0,1),3.6),sp=3.6*Math.pow(1-clamp((age+.055)/(SPAN+.055),0,1),2.6);
      T.u=X;T.dir=d;T.span=w?L.A:1;oa=d.map(q=>q*T.span*(1-X));ob=d.map(q=>-q*T.span*X);const m=sp*T.span*.085;ca.smear=[d[0]*m,d[1]*m,0,0];cb.smear=ca.smear}
    if(me==='z'){cb.zoom*=exp(v*1.1);cb.smear[2]=.22}
  }
  if(n<=10&&!pre){                                            /* the last ten shake the camera, the numeral a little more than the picture behind it */
    const q=exp(-age*10)*.012*E,x=sin(age*58+n)*q,y=cos(age*47+n*2)*q;oa=[oa[0]+x*.5,oa[1]+y*.5];ob=[ob[0]+x*.5,ob[1]+y*.5];T.jolt=[x,y]}
  gl.disable(gl.BLEND);gl.bindVertexArray(G.none);
  if(!(z>=BURST)){
    into(G.scene);let u=use('pic');const blur=c=>c.smear.some(x=>Math.abs(x)>.004),lod=(p,k,m)=>Math.max(0,Math.log2(p.w*k*m/G.scene.h)-.15);
    const ka=cover(now,L),kb=old?cover(old,L):ka,np=pose(n,age,L),hold=pre?0:1;
    tex(u.uA,0,now.t);tex(u.uB,1,old?old.t:now.t);tex(u.uNA,2,np.b?np.b.g.t:G.blank.t);tex(u.uNB,3,T.nb||G.blank.t);cutUniforms(u,T);
    gl.uniform2f(u.uAH,L.A,1);gl.uniform4f(u.uKA,ka[0]/ca.zoom,ka[1]/ca.zoom,ca.rot,ca.push);gl.uniform4fv(u.uSA,ca.smear);gl.uniform2fv(u.uOA,oa);gl.uniform2fv(u.uOB,ob);
    if(cb){gl.uniform4f(u.uKB,kb[0]/cb.zoom,kb[1]/cb.zoom,cb.rot,cb.push);gl.uniform4fv(u.uSB,cb.smear)}
    gl.uniform2f(u.uLod,lod(now,ka[0],1/ca.zoom),old?lod(old,kb[0],1):0);gl.uniform1f(u.uTaps,blur(ca)||cb&&blur(cb)?quality>1?6:SMALL?8:12:1);gl.uniform1f(u.uGather,T.gather);
    gl.uniform4f(u.uNa,oa[0],oa[1],1/(np.h*np.sc),np.b?hold*(1-T.gather):0);gl.uniform2fv(u.uCA,np.b?np.b.cell:[1,1]);gl.uniform1f(u.uRoll,np.rol);
    gl.uniform4f(u.uGain,pre?.34*smooth(1.35,.1,pre):1+mix(.10,.42,E)*exp(-age*9),mix(1.6,3.4,E),0,0);const e=lin(hues(n)[1]);gl.uniform3f(u.uEdge,mix(e[0],1,.55),mix(e[1],.86,.55),mix(e[2],.6,.55));tri();
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(run&&T.k>=2){T.off=ob;solid(n+1,1,L,age,true,T)}
    if(!pre){T.off=oa;solid(n,age,L,age,false,T)}
    /* sparks */
    const f=flight(n,pre?0:age);u=use('dust');gl.blendFunc(gl.ONE,gl.ONE);tex(u.uPic,0,now.t);gl.uniform2f(u.uAH,L.A,1);gl.uniform1f(u.uT,t);gl.uniform1f(u.uPull,T.gather);
    const cnt=Math.round((SMALL?.6:1)*mix(46,210,E));gl.uniform4f(u.uDu,pre?-pre*.12:f[0]-T.gather*1.4,pre?.12:f[1]+T.gather*2.4,mix(.42,1,E)*(pre?smooth(1.4,.6,pre):1),cnt);gl.drawArraysInstanced(gl.TRIANGLES,0,6,cnt);
    gl.disable(gl.BLEND);
    /* bloom */
    let from=G.scene;u=use('down');G.mips.forEach(function(m,i){into(m);tex(u.uTex,0,from.t);gl.uniform2f(u.uPxl,.5/from.w,.5/from.h);gl.uniform1f(u.uFirst,i?0:1);tri();from=m});
    u=use('up');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(let i=G.mips.length-1;i>0;i--){into(G.mips[i-1]);tex(u.uTex,0,G.mips[i].t);gl.uniform2f(u.uPxl,1/G.mips[i].w,1/G.mips[i].h);gl.uniform1f(u.uK,.78);tri()}
    gl.disable(gl.BLEND);
  }
  into(null);const u=use('out'),k=clamp(z/(BURST*.82),0,1);tex(u.uTex,0,G.scene.t);tex(u.uBloom,1,G.mips[0].t);gl.uniform2f(u.uAH,L.A,1);gl.uniform2f(u.uCss,L.W,L.H);gl.uniform1f(u.uT,t);
  gl.uniform4f(u.uFl,z<0?0:.08+k*(T.diag*2.2),z<0?1:mix(.08,T.diag,k),pre?0:1-T.gather,0);gl.uniform3fv(u.uLight,[1,3,5].map(i=>parseInt(FLASH.substr(i,2),16)/255));gl.uniform1f(u.uSplit,n<=10&&!pre?.010*exp(-age*13):0);tri();
}

/* ================= the HTML version ================= */
function buildCSS(){
  const el=doc.createElement('div');el.className='s27-css';el.setAttribute('aria-hidden','true');el.innerHTML='<div class="s27-pics"></div><i class="s27-shade"></i><b class="s27-n"></b>';
  root.insertBefore(el,cv?cv.nextSibling:root.firstChild);cssv={el:el,box:el.firstChild,n:el.lastChild,s:-1};
}
function drawCSS(l){
  const L=layout(),C=cssv,s=clamp(second(l),0,TOP),p=pics[Math.max(s,1)],i=p&&p.img;
  if(i&&C.i!==i&&s){C.i=i;const old=Array.from(C.box.children);C.box.appendChild(i);setTimeout(()=>old.forEach(e=>e!==C.i&&e.remove()),NY.reduce?340:180)}
  if(C.s===s&&C.w===L.W&&C.h===L.H||!s)return;const cut=C.s!==s;C.s=s;C.w=L.W;C.h=L.H;
  const big=s<=10,n=C.n,x=C.x=C.x||doc.createElement('canvas').getContext('2d');n.className='s27-n'+(big?' s27-big':'');n.textContent=s>10?'44':s===10?s:'4';      /* as big as the widest one allows */
  let h=(big?L.H*(L.tall?.60:.74):L.H*(L.tall?.40:.54))/.72;const w=L.W*(L.tall?.82:.58);n.style.fontSize=h+'px';h*=Math.min(1,w/n.offsetWidth);n.style.fontSize=h+'px';n.textContent=l>TOP?'':s;
  x.font='900 '+h+'px '+FACE;const m=x.measureText('4');if(m.fontBoundingBoxAscent)n.style.marginTop=(m.actualBoundingBoxAscent-m.fontBoundingBoxAscent+m.fontBoundingBoxDescent)/2+'px';      /* the ink in the middle, whatever the font */
  if(cut&&!NY.reduce&&n.animate)n.animate([{transform:'translate(-50%,-50%) scale('+(big?1.35:1.18)+')'},{transform:'translate(-50%,-50%) scale(1)',offset:.28,easing:'linear'},{transform:'translate(-50%,-50%) scale(1.03)'}],{duration:1000,easing:'cubic-bezier(.1,.8,.2,1)',fill:'forwards'});
}

/* ================= words ================= */
function words(l){
  const s=clamp(second(l),0,TOP);if(s===lastS&&(l>TOP)===(say.pre||false))return;const first=lastS<0;lastS=s;say.pre=l>TOP;
  num.textContent=s;if(l>TOP)return;
  const w=info(s),e=doc.createElement('div');Array.from(say.children).forEach(o=>o.remove());
  if(w&&s){
    e.className='s27-word';e.innerHTML='<b></b><span><i></i><em></em></span>';const b=e.firstChild;b.lang=w.l;b.dir=w.l==='ar'||w.l==='fa'?'rtl':'ltr';b.textContent=w.word;e.querySelector('i').textContent=w.name;e.querySelector('em').textContent=w.at;
    say.appendChild(e);const o=b.offsetWidth,room=say.clientWidth;if(o>room)b.style.fontSize=parseFloat(getComputedStyle(b).fontSize)*room/o+'px';
  }
  if(s===60||s===30||s===10||s===0||first)live.textContent=s===0?'2027 年到了，新年快乐':s===10?'最后 10 秒':'距离 2027 还有 '+s+' 秒';
}
function sound(){
  const put=()=>{if(dead||!NY.sound||!NY.sound.button)return;const h=root.querySelector('.s27-snd');if(h&&!h.firstChild)h.appendChild(NY.sound.button())};
  put();if(!NY.sound&&NY.js)Promise.resolve(NY.js('sound.js')).then(put);
}

/* ================= life ================= */
function build(){
  if(root)return;const d=new Date(NY.now());
  root=doc.createElement('section');root.id='stage27';root.className='s27';root.inert=true;root.setAttribute('aria-label','跨年倒计时');
  root.innerHTML='<div class="s27-top" role="timer">距离 2027 还有 <b>60</b> 秒</div><div class="s27-date">'+(d.getMonth()+1)+' 月 '+d.getDate()+' 日　星期'+'日一二三四五六'[d.getDay()]+'</div><div class="s27-say"></div><div class="s27-snd"></div><i class="s27-flash"></i><p class="s27-live" aria-live="assertive"></p>';
  num=root.querySelector('.s27-top b');say=root.querySelector('.s27-say');live=root.querySelector('.s27-live');root.style.setProperty('--flash',FLASH);doc.body.appendChild(root);sound();
}
function toCSS(){if(dead||mode==='css')return;mode='css';ready=false;root.classList.add('s27-html');if(cv)cv.style.opacity=0;if(!cssv)buildCSS();cssv.el.style.display='';if(shown)tick()}
/* the font's stylesheet may still be on its way, and load() is happy with a face it has never heard of: ask until it is really there */
async function webfont(){
  if(!doc.fonts||!doc.fonts.load)return;
  for(let i=0;i<120&&!dead;i++){try{if((await doc.fonts.load('900 40px "Google Sans Flex"','0123456789')).length)return}catch(e){return}await rest(250)}
}
let prepared=null,takeover=false;
function prepare(){
  return prepared=prepared||(async function(){
    build();fetchAll();if(NY.reduce){toCSS();feed();return}
    cv=doc.createElement('canvas');cv.className='s27-gl';cv.setAttribute('aria-hidden','true');root.insertBefore(cv,root.firstChild);
    gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
    if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))){gl=null;toCSS();feed();return}
    cv.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null;pics.forEach(p=>{if(p)p.tex=null});toCSS()});
    feed();
    try{
      const font=webfont();
      P=await compile();G={none:gl.createVertexArray(),scene:null,mips:[],free:[],blank:null};
      {const c=doc.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#1B1464';x.fillRect(0,0,2,2);G.blank=upload(c,2,2)}
      await Promise.race([font,rest(NY.left()>75?6000:250)]);await Promise.race([glyphs(),(async()=>{while(!dead&&gl&&!bake(second(Math.max(NY.left(),.5))))await rest(20)})()]);
      if(dead||!gl)return;draw(clamp(NY.left(),.5,TOP-.1));ready=true;      /* one picture with a numeral while hidden, so the first real one costs nothing extra */
      if(shown&&mode==='css'&&NY.left()>3)takeover=true;else if(mode!=='css'){mode='gl';cv.style.opacity=1}
      font.then(()=>{if(!dead&&gl&&NY.left()>10.6)glyphs()});
    }catch(e){if(!dead){console.warn(e.message);gl=null;toCSS()}}
  })();
}
let prev=0,seen=0,sum=0,best=1e3,full=0,fixed=false;
/* frames too long for a while: lighter picture; never while the light opens. If a third of the pixels takes just as long, it was
   never the pixels (a phone saving power runs at 30 frames a second): give them all back */
function pace(now){
  const dt=now-prev;prev=now;if(dt>250||fixed||zeroed!==null)return;
  sum+=dt;best=Math.min(best,dt);if(++seen<18)return;const avg=sum/seen,lo=best;seen=sum=0;best=1e3;      /* judged by the quickest frame: a hiccup says nothing */
  if(!quality)full=lo;
  if(avg<=20)return;
  if(quality>=3&&lo>full*.88){quality=0;fixed=true}else if(quality<DENSE.length-1)quality++;
}
function tick(now){
  cancelAnimationFrame(raf);if(dead)return;raf=requestAnimationFrame(tick);
  const l=NY.left(),s=second(l),a=Math.ceil(l)-l;if(now)pace(now);
  if(s!==beat){beat=s;
    if(takeover&&gl&&pics[s]&&pics[s].tex&&baked.get(s)){takeover=false;mode='gl';cv.style.opacity=1;cssv.el.style.display='none';root.classList.remove('s27-html')}      /* the 3D picture takes over on a beat */
    else if(mode==='gl'&&ready&&gl&&s&&zeroed===null&&l<=TOP&&!baked.get(s)&&!bake(s)){toCSS();ready=takeover=true;return}}      /* its numeral isn't finished: a plain one until it is, never none */
  if(gl&&G&&(ready||takeover)&&a>.3&&a<.8){                      /* the next two numerals, one a frame */
    baked.forEach((b,n)=>{if(n>s){G.free.push(b.g);baked.delete(n)}});if(!baked.get(s-1))bake(s-1);else if(!baked.get(s-2))bake(s-2)}
  if(mode==='gl'&&ready&&gl){try{draw(l)}catch(e){console.error(e);gl=null;toCSS()}}else if(mode==='css'&&zeroed===null)drawCSS(l);
  if(zeroed===null)words(l);
  else if(zeroed-l>=BURST){root.classList.add('s27-flat');if(done&&zeroed-l>=(NY.reduce?.45:HOLD)){const f=done;done=null;f(null)}}
}
function turned(){if(gl&&ready&&NY.left()>1)glyphs()}
function enter(o){
  build();const late=!!(o&&o.late);prepare();shown=true;
  root.classList.add(late?'s27-late':'s27-soft');void root.offsetWidth;root.classList.add('s27-in');root.inert=false;
  const old=doc.getElementById('old');if(old)old.inert=true;
  if(late&&!ready)toCSS();                                             /* numbers at once; the 3D picture takes over when it is built */
  addEventListener('resize',turned);tick();
  setTimeout(function(){if(!ready&&!dead)toCSS()},1500);                 /* a very slow driver: don't leave the visitor in the dark */
}
function zero(){
  if(!root||dead)return Promise.resolve(null);
  zeroed=Math.min(NY.left(),0);lastS=0;live.textContent='2027 年到了，新年快乐';root.classList.add('s27-zero');if(NY.reduce)root.classList.add('s27-calm');
  return new Promise(function(r){done=r;tick()});
}
/* the last frame, drawn now, for cross.js; null when there is none */
function still(){if(!keep||dead||mode!=='gl'||!ready||!gl)return null;zeroed=0;live.textContent='2027 年到了，新年快乐';try{draw(0)}catch(e){console.error(e);return null}return cv}
function destroy(){
  if(dead)return;dead=true;cancelAnimationFrame(raf);removeEventListener('resize',turned);
  const old=doc.getElementById('old');if(old)old.inert=false;
  if(gl){const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}
  pics.forEach(p=>{if(p&&p.img&&p.img.src)URL.revokeObjectURL(p.img.src)});pics.length=0;pool.length=0;baked.clear();
  if(root)root.remove();gl=root=cv=G=P=face=cssv=null;
}
NY.stage={prepare:prepare,enter:enter,zero:zero,still:still,destroy:destroy};
if(NY.left()<900)fetchAll();
})();
