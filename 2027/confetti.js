/* New Year 2027 · the storm at midnight. NY.confetti = {prepare(), launch({x,y,small}), stop()}

   flakes      thousands of foil and tissue pieces. Where each one is, and how it lies, is a function of its age alone (shot out against
               the air, then rocking like a leaf or rolling and sailing in circles), so the graphics card does all of it.
   streamers   long ribbons shot from the two lower corners. The middle line of each is a rope simulated here; the paper is wound
               around it as a helix that always keeps its true length: slack rope = tight curls, pulled straight = a twisted band.
   Space: the screen plane is z=0, one unit is half the screen height, the eye is at z=CZ. Sharp things are drawn first (multisampled,
   with a depth buffer), then what is out of focus or moving fast, back to front with soft edges, then the glints, added as light. */
(function(){
'use strict';
var NY=window.NY=window.NY||{},doc=document,CZ=2.6,PHONE=Math.min(innerWidth,innerHeight)<600,
  sin=Math.sin,cos=Math.cos,sqrt=Math.sqrt,exp=Math.exp,PI2=6.2832,
  clamp=function(v,a,b){return v<a?a:v>b?b:v},mix=function(a,b,t){return a+(b-a)*t},smooth=function(a,b,v){v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
/* the storm is the same every time: the picture that was tuned is the picture that is shown */
var seed=1,R=function(){seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},
  gauss=function(){return(R()+R()+R()+R()-2)*.86},pick=function(a){return a[R()*a.length|0]},sgn=function(){return R()<.5?-1:1};
function reduced(){return NY.reduce!==undefined?NY.reduce:matchMedia('(prefers-reduced-motion: reduce)').matches}

/* ---------- colour: shadow, body and light of each; the shadow moves along the wheel instead of going brown or grey ---------- */
var MAG=0,RED=1,ORA=2,GOL=3,GRE=4,CYA=5,BLU=6,VIO=7,CRE=8,
  RAMP=['A3127F FF2E88 FF9CCB','B00E3C FF3B30 FF9A78','D8361A FF7A1A FFC684','DB7A12 FFC53D FFF2B8','04808A 1FD17A A6F8CC','0B62D6 16C7FF B2F3FF','2A22B4 2F6BFF 9CC0FF','4A14A8 7A3DFF C6A8FF','9A86D8 FFF3DC FFFFFF'],
  BACK=[[VIO,ORA],[MAG,GOL],[GOL,RED],[ORA,CRE],[CYA,GOL],[BLU,CRE],[CYA,VIO],[MAG,BLU],[GOL,GOL]],      /* the other side: a neighbour on the wheel */
  HOT=[MAG,MAG,MAG,RED,RED,ORA,GOL,GOL],COOL=[VIO,VIO,BLU,BLU,CYA,CYA,GRE,CRE],ALL=[MAG,MAG,RED,ORA,GOL,GOL,CYA,CYA,BLU,VIO,GRE,CRE],RICH=[GOL,GOL,GOL,CRE,ORA,MAG];
function colours(){var o=[];RAMP.join(' ').split(' ').forEach(function(h){var n=parseInt(h,16);o.push((n>>16)/255,(n>>8&255)/255,(n&255)/255)});return new Float32Array(o)}

/* ---------- shaders ---------- */
var LIGHT=`
uniform vec3 uC[27],uLp[4],uLc[4];uniform vec4 uT;      /* time, scroll, flash, shutter */
const vec3 L1=vec3(-.462,.720,.518),L2=vec3(.733,.440,.519);
vec3 ramp(int k,float e,float metal){vec3 S=uC[k*3],B=uC[k*3+1],H=uC[k*3+2];
  vec3 c=mix(S*mix(.42,.25,metal),S,smoothstep(0.,.26,e));c=mix(c,B,smoothstep(.20,.66,e));c=mix(c,H,smoothstep(.68,1.12,e)*.85);return mix(c,vec3(1.),smoothstep(1.10,1.7,e)*.95);}
float room(vec3 r){                                     /* what foil mirrors: the glowing square below, one long light above, two lamps */
  return .10+.40*smoothstep(-.15,-.8,r.y)+.66*smoothstep(.16,.0,abs(r.y-.30-.12*r.x))+.26*smoothstep(.55,.95,r.y)
    +1.5*smoothstep(.88,.97,dot(r,L1))+1.2*smoothstep(.90,.98,dot(r,L2));}
/* N already faces the eye; t: along the threads (streamers) or 0; thin: how much light comes through from behind */
vec3 shade(vec3 N,vec3 P,vec3 V,vec3 t,int k,float foil,float thin,float e){
  vec3 r=reflect(-V,N),h=normalize(L1+V),q=normalize(L2+V);float nv=max(dot(N,V),0.),l1=dot(N,L1),l2=dot(N,L2),th=dot(t,h),tq=dot(t,q),sat=step(.5,dot(t,t));
  float a=.13+.60*max(l1,0.)+.24*max(l2,0.)+thin*.42*max(dot(-N,vec3(0.,.45,-.893)),0.)
    +mix(.60*pow(max(dot(N,h),0.),40.)+.40*pow(max(dot(N,q),0.),50.),.85*pow(1.-th*th,44.)*smoothstep(.10,.75,l1)+.5*pow(1.-tq*tq,60.)*smoothstep(.10,.75,l2),sat)+.20*pow(1.-nv,3.);
  float l=mix(a,room(r)+.25*pow(1.-nv,4.),foil)*e*mix(.74,1.10,smoothstep(-1.1,.8,P.y*2.6/(2.6-P.z)));   /* the light comes from the sky */
  vec3 c=ramp(k,l,foil),B=uC[k*3+1];
  for(int i=0;i<4;i++){vec3 d=uLp[i]-P;float m=1./(1.+.22*dot(d,d));d=normalize(d);float w=dot(N,d);
    c+=uLc[i]*m*(B*(max(w,0.)*.7+max(-w,0.)*thin*.8)+pow(max(dot(r,d),0.),mix(18.,40.,foil))*mix(.4,1.5,foil));}
  c=mix(c,mix(uC[k*3],B,.50+.5*clamp(l*1.4,0.,1.)),uT.z*.9);   /* against the flash: pure colour */
  float x=max(c.r,max(c.g,c.b));return x>1.?mix(c/x,vec3(1.),clamp((x-1.)*.45,0.,.9)):c;}
/* the night between here and there */
vec3 air(vec3 c,float d){return c*mix(vec3(1.),vec3(.50,.52,.74),smoothstep(2.8,7.5,d)*(1.-uT.z));}
`,PROJ=`uniform vec4 uP;uniform vec4 uR;const float CZ=2.6;                                   /* uR: focal length in css px, dpr, -, - */
vec4 proj(vec3 p){float d=CZ-p.z;return vec4(p.xy*uP.xy+uP.zw*d,(d-.2)*1.02-.2,d);}
float coc(float d){float c=(1./d-1./CZ)*uR.x*.0135;return c>0.?c:-c*.10;}               /* radius of the blur in css px: strong near the eye */
`,FLAKE=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec4 i0;layout(location=1) in vec4 i1;layout(location=2) in vec4 i2;layout(location=3) in vec4 i3;
uniform vec4 uW,uO;float clr;                                /* the window over the wordmark: middle, half size; uO: when it opens, half width and top of the greeting */
/* i0 origin, launch time; i1 velocity, drag; i2 half size, fall speed, shape + 8*foil; i3 colour + 16*back, end of life, spin (<0: rocks), seed */
`+PROJ+LIGHT+`
vec3 at(float t,out vec3 a,out vec3 b,out vec3 n){
  float v=length(i1.xyz),k=i1.w,z=i3.w,s=z*6.2832,w=abs(i3.z),calm=smoothstep(.1,1.4,t),g=i2.z;
  vec3 p=i0.xyz;if(v>0.)p+=i1.xyz/v*log(1.+k*v*(1.-exp(-.5*t))*2.)/k;
  p.y-=g*(t-.45*(1.-exp(-t/.45)));
  float yr=(fract(z*7.31)-.5)*1.6;yr+=yr<0.?-.15:.15;float y0=s*3.,y=y0+yr*t,th=w*t+s*5.;
  vec3 h=vec3(cos(y),0.,sin(y)),o=vec3(-h.z,0.,h.x);
  if(i3.z<0.){float q=sin(th),L=g/w*1.7*calm;p+=h*(L*q);p.y+=.32*L*q*q;th=1.08*q;}
  else{p.xz+=g*(.25+.75*fract(z*3.7))*vec2(sin(y)-sin(y0),cos(y0)-cos(y))/yr;th+=.35*sin(2.*th);}
  th+=sqrt(v)*2.6*(1.-exp(-1.5*t))*sign(yr);
  p+=calm*min(t,5.)*vec3(.050*sin(1.1*p.y+.7*p.z+.5*uT.x),.020*sin(1.7*p.x+.4*uT.x),.040*sin(1.3*p.x-1.2*p.y+.3*uT.x));
  float e=.55*sin(.9*t+s*5.)+(fract(z*13.1)-.5)*.9;
  a=o*cos(e)+vec3(0.,sin(e),0.);vec3 u=vec3(0.,cos(e),0.)-o*sin(e);b=h*cos(th)+u*sin(th);n=u*cos(th)-h*sin(th);
  p.y+=uT.y;
  /* the numerals slam in and blow the paper aside: everything is moved out of the window, and later flows around it; a few pieces stay,
     more of them once everybody has seen the numerals */
  float x=i0.w+t-uO.x;clr=1.;if(x>0.){float d=max(CZ-p.z,.25);vec2 c=p.xy*CZ/d,q=(c-uW.xy)/uW.zw,q2=q*q;
    float r=sqrt(sqrt(dot(q2,q2)))+1e-3,o=1.-pow(1.-min(x/.32,1.),3.),k=(d<1.9?1.:smoothstep(-.05,.05,fract(z*57.7)-mix(.10,.42,smoothstep(1.8,3.6,i0.w))))*o;
    p.xy+=(q*(pow(r*r*r+k*k*k,.3333)/r-1.))*uW.zw*d/CZ;clr=mix(1.,smoothstep(.30,.62,r),k);
    float g=smoothstep(1.5,2.4,x)*smoothstep(-.10,.10,c.y-uW.y-uW.w)*smoothstep(.10,-.10,c.y-uO.z)*smoothstep(1.1,.9,abs(c.x)/uO.y);   /* thinner before the greeting too */
    clr*=1.-g*(d<1.9||fract(z*91.3)<.42?1.:0.);}
  return p;}
/* out: blur, motion in px; true if this piece belongs to the soft pass */
bool soft(vec3 p,float t,out float c,out vec2 m){vec3 a,b,n;vec3 q=at(max(t-uT.w,0.),a,b,n);float d=CZ-p.z,e=max(CZ-q.z,.12);
  m=(p.xy/max(d,.12)-q.xy/e)*uR.x;c=coc(max(d,.12));c=min(max(c-.35,0.),i2.x*uR.x/max(d,.12)*.40);return c>1.1||dot(m,m)>30.;}
float life(float t){return t<=0.?0.:1.-smoothstep(i3.y-.9,i3.y,t);}
`,
V_SHARP=FLAKE+`layout(location=4) in vec4 q0;layout(location=5) in vec4 q1;out vec3 vN,vP;flat out vec4 vK;flat out vec2 vA;
void main(){float t=uT.x-i0.w,al=life(t);gl_Position=vec4(2.,2.,2.,1.);if(al<=0.)return;
  vec3 a,b,n;vec3 p=at(t,a,b,n);al*=clr;if(al<=.01)return;float c;vec2 m;if(CZ-p.z<.3||soft(p,t,c,m))return;
  int sh=int(i2.w)&7;vec2 q=(sh<2?q0.xy:sh==2?q0.zw:sh==3?q1.xy:q1.zw)*i2.xy;
  float r=(fract(i3.w*31.7)-.5)*1.5/i2.x*(sh==4?1.4:1.),w=(fract(i3.w*17.3)-.5)*.5/i2.x;   /* a rolled and slightly twisted sheet */
  vN=n-a*(2.*r*q.x+w*q.y)-b*w*q.x;vP=p+a*q.x+b*q.y+n*(r*(q.x*q.x-i2.x*i2.x*.33)+w*q.x*q.y);
  int ck=int(i3.x);vK=vec4(ck&15,ck>>4,i2.w>7.5?1.:0.,al);vA=vec2(i3.w,CZ-p.z);gl_Position=proj(vP);}`,
F_SHARP=`#version 300 es
precision highp float;precision highp int;in vec3 vN,vP;flat in vec4 vK;flat in vec2 vA;out vec4 o;const float CZ=2.6;`+LIGHT+`
void main(){vec3 V=normalize(vec3(-vP.xy,CZ-vP.z)),N=normalize(vN);bool f=dot(N,V)>0.;if(!f)N=-N;
  vec3 c=shade(N,vP,V,vec3(0.),int(f?vK.x:vK.y),vK.z,1.-vK.z,1.);o=vec4(air(c,vA.y),1.)*vK.w;}`,
/* out of focus or fast: the piece is a parallelogram on the screen (half sides U, W in px); blurred, it is the product of two soft boxes
   (or one soft disc); smeared by a long motion m, a soft box along m times one across it, holding about the same amount of paper */
V_SOFT=FLAKE+`layout(location=4) in vec2 q;out vec2 vX,vQ;out float vT;flat out vec4 vB;flat out vec4 vC0;flat out vec4 vC1;flat out vec4 vM;
void main(){float t=uT.x-i0.w,al=life(t);gl_Position=vec4(2.,2.,2.,1.);if(al<=0.)return;
  vec3 a,b,n;vec3 p=at(t,a,b,n);al*=clr;if(al<=.01)return;float B;vec2 M;float d=CZ-p.z;if(d<.22||!soft(p,t,B,M))return;
  al*=smoothstep(.22,.5,d);float s=uR.x/d;vec3 A=a*i2.x,C=b*i2.y;vec2 U=s*(A.xy+p.xy/d*A.z),W=s*(C.xy+p.xy/d*C.z);
  float L=length(M),lu=max(length(U),.3),lw=max(length(W),.3),am=1.,ar=abs(U.x*W.y-U.y*W.x)+.05;bool st=L>.9*max(lu,lw),rd=(int(i2.w)&7)>1;B+=.75/uR.y;
  vec2 e=st?M/L:(lu>lw?U/lu:W/lw),g=vec2(-e.y,e.x),
    x=vec2(abs(dot(U,e))+abs(dot(W,e))+abs(dot(M,e))*.5,abs(dot(U,g))+abs(dot(W,g))+abs(dot(M,g))*.5)+B+1.,v=e*(q.x*x.x)+g*(q.y*x.y);
  vQ=q;vM=vec4(0.);
  if(st){float ua=abs(dot(U,g)),wa=abs(dot(W,g)),h=max(max(ua,wa),.5);vX=vec2(dot(v,e),dot(v,g));vB=vec4(L*.5,abs(dot(U,e))+abs(dot(W,e))+B,h,min(ua,wa)+B);
    am=min(1.,1.9*sqrt(ar/(L*h)));vT=clamp(dot(v,U)/(lu*lu),-1.,1.);}
  else if(rd){mat2 I=inverse(mat2(U+vec2(.01,0.),W+vec2(0.,.01)));vX=I*v;vB=vec4(0.,0.,B+L*.4,0.);vM=vec4(1.);vT=vX.x;}
  else{vec2 gu=vec2(W.y,-W.x)/lw,gw=vec2(-U.y,U.x)/lu;vX=vec2(dot(v,gu),dot(v,gw));vB=vec4(ar/lw,B+abs(dot(M,gu))*.5,ar/lu,B+abs(dot(M,gw))*.5);vT=dot(v,U)/(lu*lu);}
  int ck=int(i3.x);float foil=i2.w>7.5?1.:0.,r=(fract(i3.w*31.7)-.5)*2.6;vec3 V=normalize(vec3(-p.xy,d));
  vec3 n0=normalize(n+a*r),n1=normalize(n-a*r);bool f=dot(n,V)>0.;if(!f){n0=-n0;n1=-n1;}int k=f?ck&15:ck>>4;
  vC0=vec4(air(shade(n0,p,V,vec3(0.),k,foil,1.-foil,1.),d),al*am);vC1=vec4(air(shade(n1,p,V,vec3(0.),k,foil,1.-foil,1.),d),1.);
  vec4 c=proj(p);c.xy+=v/uR.x*uP.xy*d;gl_Position=c;}`,
F_SOFT=`#version 300 es
precision highp float;in vec2 vX,vQ;in float vT;flat in vec4 vB;flat in vec4 vC0;flat in vec4 vC1;flat in vec4 vM;out vec4 o;
float S(float t){t=clamp(t*.5+.5,0.,1.);return t*t*(3.-2.*t);}
float box(float x,float h,float w){return S((h-x)/w)-S((-h-x)/w);}
void main(){float c;if(vM.x>0.){float r=length(vX),g=max(length(vec2(dFdx(r),dFdy(r))),1e-4);c=S((1.-r)/g/vB.z/uD);}else c=box(vX.x,vB.x,vB.y)*box(vX.y,vB.z,vB.w);
  vec2 k=smoothstep(vec2(0.),vec2(.08),1.-abs(vQ));c*=vC0.a*k.x*k.y;if(c<.003)discard;o=vec4(mix(vC1.rgb,vC0.rgb,clamp(vT*.5+.5,0.,1.))*c,c);}`.replace('out vec4 o;','out vec4 o;uniform float uD;'),
/* a piece of foil that throws a lamp straight at the eye: a small round flare, pure light */
V_GLINT=FLAKE+`layout(location=4) in vec2 q;out vec2 vQ;flat out vec4 vC;
void main(){float t=uT.x-i0.w,al=life(t);gl_Position=vec4(2.,2.,2.,1.);if(al<=0.||i2.w<7.5||uT.z>.9)return;
  vec3 a,b,n;vec3 p=at(t,a,b,n);al*=clr;float d=CZ-p.z;if(d<.7||al<=.01)return;vec3 V=normalize(vec3(-p.xy,d));bool f=dot(n,V)>0.;if(!f)n=-n;vec3 r=reflect(-V,n);
  int ck=int(i3.x),k=f?ck&15:ck>>4;vec3 l=mix(uC[k*3+1],uC[k*3+2],.5)*(1.25*smoothstep(.93,.99,dot(r,L1))+smoothstep(.95,.993,dot(r,L2)));
  for(int i=0;i<4;i++)l+=uLc[i]*.8*smoothstep(.95,.995,dot(r,normalize(uLp[i]-p)));
  float m=max(l.r,max(l.g,l.b));if(m<.03)return;
  float s=(7.+i2.x*uR.x/d*3.)*(.55+.45*min(m,1.5));vQ=q;vC=vec4(l*al*(1.-uT.z),s);p.z+=.03;gl_Position=proj(p);gl_Position.xy+=q*s/uR.x*uP.xy*(CZ-p.z);}`,
F_GLINT=`#version 300 es
precision highp float;in vec2 vQ;flat in vec4 vC;out vec4 o;
void main(){float r=length(vQ);if(r>1.)discard;float g=(1.-r)*(1.-r),x=r*vC.w;o=vec4(vC.rgb*g*(.10+1.3/(1.+x*x*.35)),0.);}`,

/* streamers. uN: one row of nodes (place, how far pulled out 0..1), one row of a normal carried along the rope */
V_RIB=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec4 j0;layout(location=1) in vec4 j1;layout(location=2) in vec4 j2;layout(location=4) in vec2 q;
/* j0 row, turns, phase, seed; j1 half width, colour, back, foil; j2 length, fade, half to draw (-1 far half, 1 near half, 0 both), - */
`+PROJ+LIGHT+`uniform highp sampler2D uN;uniform vec2 uM;uniform vec4 uV;uniform float uE;       /* nodes, soft; uV, uE: the window for streamers, how open */
out vec3 vN,vP,vW;out vec4 vX;out vec4 vK;flat out vec2 vL;
void main(){
  int nn=int(uM.x),row=int(j0.x)*2;float u=q.x*(uM.x-1.);int i=min(int(u),nn-2);float f=u-float(i);
  vec4 b=texelFetch(uN,ivec2(i,row),0),c=texelFetch(uN,ivec2(i+1,row),0),a=i>0?texelFetch(uN,ivec2(i-1,row),0):2.*b-c,d=i<nn-2?texelFetch(uN,ivec2(i+2,row),0):2.*c-b;
  vec4 m0=(c-a)*.5,m1=(d-b)*.5;float f2=f*f,f3=f2*f;
  vec3 C=(b*(2.*f3-3.*f2+1.)+m0*(f3-2.*f2+f)+c*(3.*f2-2.*f3)+m1*(f3-f2)).xyz,T=normalize((b.xyz-c.xyz)*(6.*f2-6.*f)+m0.xyz*(3.*f2-4.*f+1.)+m1.xyz*(3.*f2-2.*f)+vec3(1e-5,0.,0.));
  float st=clamp(mix(b.w,c.w,f),.02,.9995);
  vec3 F=mix(texelFetch(uN,ivec2(i,row+1),0).xyz,texelFetch(uN,ivec2(i+1,row+1),0).xyz,f);F=normalize(F-T*dot(F,T)+vec3(0.,1e-5,0.));vec3 G=cross(T,F);
  float s=q.x,z=j0.w*6.2832,ph=6.2832*j0.y*(s+.030*sin(s*9.+z)+.014*sin(s*23.+z*3.))+j0.z,co=sqrt(1.-st*st);
  float r=j2.x/(j0.y*6.2832)*co*(.88+.20*sin(s*7.+z*2.));
  vec3 e=F*cos(ph)+G*sin(ph),h=G*cos(ph)-F*sin(ph),t=normalize(T*st+h*co),W=cross(t,e);
  vec3 P=C+e*r;P.y+=uT.y;float dd=max(CZ-P.z,.12),w=j1.x,sd=q.y;
  vN=e;vW=W;vP=P;vec2 wq=(P.xy*CZ/dd-uV.xy)/uV.zw;wq*=wq;vK=vec4(j1.yzw,j2.y*mix(1.,smoothstep(.52+.36*fract(j0.w*7.7),.90+.24*fract(j0.w*7.7),sqrt(sqrt(dot(wq,wq)))),uE));vX=vec4(sd,s*j2.x,0.,0.);vL=vec2(j2.z,j0.w);
  if(uM.y<.5){vP=P+W*(sd*w);gl_Position=proj(vP);return;}
  /* soft: the band is laid out on the screen, across its own direction there, wide enough for the blurred edge */
  float k=uR.x/dd,B=max(coc(dd)-.35,0.);vec2 t2=t.xy+P.xy/dd*t.z,w2=(W.xy+P.xy/dd*W.z)*w*k;t2/=max(length(t2),1e-4);vec2 n2=vec2(-t2.y,t2.x);
  float hw=dot(w2,n2),ah=abs(hw);B=min(B,w*k*.55)+.8/uR.y;float x=(ah+B)*sd;vX=vec4(clamp(x/max(ah,1.),-1.,1.)*sign(hw),s*j2.x,x,ah);vL.x=j2.z;vK.w*=smoothstep(.3,.6,dd);
  vW=vec3(vW);gl_Position=proj(P);gl_Position.xy+=n2*x/uR.x*uP.xy*dd;vP=P;vN=e;gl_Position.w=max(gl_Position.w,.12);vX.y=B;}`,
F_RIB=`#version 300 es
precision highp float;precision highp int;in vec3 vN,vP,vW;in vec4 vX;in vec4 vK;flat in vec2 vL;out vec4 o;uniform vec2 uM;const float CZ=2.6;`+LIGHT+`
float S(float t){t=clamp(t*.5+.5,0.,1.);return t*t*(3.-2.*t);}
void main(){vec3 V=normalize(vec3(-vP.xy,CZ-vP.z)),N0=normalize(vN);bool f=dot(N0,V)>0.;float al=vK.w;if(al<.01)discard;
  if(uM.y>.5){if((vL.x>0.)!=f)discard;al*=S((vX.w-vX.z)/vX.y)-S((-vX.w-vX.z)/vX.y);if(al<.003)discard;}
  vec3 N=normalize(N0+normalize(vW)*vX.x*.42);if(!f)N=-N;if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  vec3 t=normalize(cross(vW,N0));
  vec3 c=shade(N,vP,V,t,int((f?vK.x:vK.y)+.5),vK.z,.6*(1.-vK.z),f?1.:.74);o=vec4(air(c,CZ-vP.z),1.)*al;}`;

/* ---------- context: made hidden and tiny in the last minute, full size only shortly before it is needed ---------- */
var cv=null,gl=null,par=null,prog=null,G=null,W=0,H=0,D=1,Q=1,U=450,F=1170,cx=0,cy=0,sizedW=0;
var M=PHONE?36:46,SEG=PHONE?130:200,RN=PHONE?84:170,RING=512;
function shader(t,s){var h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);return h}
function program(v,f){var p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);return p}
function make(){
  if(cv)return;
  cv=doc.createElement('canvas');cv.width=cv.height=1;cv.setAttribute('aria-hidden','true');cv.className='f27-confetti';
  cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:200;pointer-events:none;display:none';
  try{gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'})}catch(e){gl=null}
  if(!gl){cv=null;none=true;return}
  cv.addEventListener('webglcontextlost',lost);
  par=gl.getExtension('KHR_parallel_shader_compile');
  prog=[program(V_SHARP,F_SHARP),program(V_SOFT,F_SOFT),program(V_GLINT,F_GLINT),program(V_RIB,F_RIB)];
}
var none=false;                                               /* no WebGL2 here: there is simply no confetti */
function lost(e){e.preventDefault();end()}
function compiled(){return!par||prog.every(function(p){return gl.getProgramParameter(p,par.COMPLETION_STATUS_KHR)})}
/* shapes: 20 points around, two rings and the middle; the same points as a rectangle, a disc, a star and a petal */
function mesh(){
  var v=[0,0,0,0,0,0,0,0],ix=[],n=20,i;
  [.55,1].forEach(function(k){for(i=0;i<n;i++){
    var a=i/n*PI2,s=i/5|0,g=(i%5)/5*2-1,re=[[1,g],[-g,1],[-1,-g],[g,-1]][s],sr=i%4===0?1:i%4===2?.46:.665,pr=.5-.5*cos(a);
    v.push(re[0]*k,re[1]*k,cos(a)*k,sin(a)*k,sin(a)*sr*1.15*k,cos(a)*sr*1.15*k,cos(a)*k,sin(a)*Math.pow(1-.5*pr,1.2)*(.55+.45*pr)*1.25*k)}});
  for(i=0;i<n;i++){var j=(i+1)%n,A=1+i,B=1+j,C=1+n+i,E=1+n+j;ix.push(0,A,B,A,C,E,A,E,B)}
  return[v,ix]}
function buffer(t,d,u){var b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u||gl.STATIC_DRAW);return b}
function finish(){
  if(!gl||G)return!!G;
  var bad=prog.find(function(p){return!gl.getProgramParameter(p,gl.LINK_STATUS)});
  if(bad){if(!gl.isContextLost())console.warn('confetti:',gl.getProgramInfoLog(bad),gl.getAttachedShaders(bad).map(function(s){return gl.getShaderInfoLog(s)}).join('\n'));none=true;end();return false}
  var C=colours(),m=mesh(),A=gl.ARRAY_BUFFER,E=gl.ELEMENT_ARRAY_BUFFER,strip=[],i;
  prog=prog.map(function(p){var o={p:p};gl.useProgram(p);['uP','uR','uT','uC','uLp','uLc','uM','uN','uD','uW','uO','uV','uE'].forEach(function(n){o[n]=gl.getUniformLocation(p,n)});gl.uniform3fv(o.uC,C);return o});
  for(i=0;i<=SEG;i++)strip.push(i/SEG,-1,i/SEG,1);
  G={mesh:buffer(A,new Float32Array(m[0])),ix:buffer(E,new Uint16Array(m[1])),nix:m[1].length,
    quad:buffer(A,new Float32Array([-1,-1,-1,-1,-1,-1,-1,-1,1,-1,1,-1,1,-1,1,-1,-1,1,-1,1,-1,1,-1,1,1,1,1,1,1,1,1,1])),strip:buffer(A,new Float32Array(strip)),
    ring:buffer(A,RING*64,gl.DYNAMIC_DRAW),list:buffer(A,RN*3*48,gl.DYNAMIC_DRAW),storm:null,tex:gl.createTexture()};
  gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,M,RN*2);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  room();return true}
function size(){
  var w=doc.documentElement.clientWidth||innerWidth,h=innerHeight;
  if(!sizedW||Math.abs(w-sizedW)>2){sizedW=w;U=h/2;F=CZ*U;cx=w/2;cy=h/2}      /* a phone's address bar sliding away must not move the paper */
  W=w;H=Math.max(h,cv.clientHeight||0);seen=false;D=Math.min(window.devicePixelRatio||1,2);D=Math.min(D,sqrt((PHONE?1.5e6:3.4e6)/(W*H)))*Q;
  var x=Math.round(W*D),y=Math.round(H*D);if(cv.width!==x||cv.height!==y){cv.width=x;cv.height=y}
}

/* The numerals arrive about 0.9 s after midnight and blow a window into the storm. win: middle and half size on the screen plane, taken from
   the page if it is there already; rwin: the same for the streamers, which later grows upwards to free the greeting as well. */
var OPEN=.72,win=[0,0,1,1],rwin=[0,0,1,1],seen=false;
function look(){
  var A=W/2/U,e=seen?null:doc.querySelector('.h27-slot'),b=e&&e.getBoundingClientRect(),m=PHONE?.76:.84,g;
  if(b&&b.width>60){win=[(b.left+b.width/2-cx)/U,(cy-b.top-b.height/2)/U,Math.min(b.width/2/U,A*m),b.height/2/U*1.04];seen=true}
  else if(!seen)win=PHONE?[0,-.31,A*m,.46]:[0,-.29,A*m,.45];
  g=smooth(1.9,2.7,T);var lo=win[1]-win[3],hi=mix(win[1]+win[3],Math.max(.80,win[1]+win[3]),g);rwin=[win[0],(lo+hi)/2,win[2]*mix(1,.88,smooth(3.5,5.5,T)),(hi-lo)/2]}
/* leave from x,y,z so as to hang at a,b,c about a second later, against a drag of k */
function aim(o,a,b,c,k,max){
  var x=a-o.x,y=b-o.y,z=c-o.z,D=sqrt(x*x+y*y+z*z)+.01,v;while((v=(exp(k*D)-1)/k)>max)k*=.9;
  o.dx=x;o.dy=y;o.dz=z;o.v=Math.max(v,3);o.k=k;return o}
/* a place in the air at depth d as wide as the screen there; calm: keep away from the middle, where the words are */
function spot(d,calm,x,y){var A=W/2/U,e=d/CZ;if(calm&&Math.abs(x)<.62&&y<.62&&R()<calm){if(R()<.7)x=(x<0?-1:1)*(.62+.45*R());else y=.62+.6*R()}return[x*A*e,y*e+.32,CZ-d]}
function deep(){var u=R();return u<.09?1.15+R()*.75:u<.55?1.9+2*R():3.9+3.8*R()}

/* ---------- the flakes: a table written once ---------- */
var tab=[],far=0,mid=0,total=0;                               /* the table goes from far to near: tiny ones, the middle, near the eye */
/* o: t,x,y,z start; dx,dy,dz direction (any length); v speed; k drag; g fall; c palette; foil share; s size */
function flake(o){
  var l=o.v?sqrt(o.dx*o.dx+o.dy*o.dy+o.dz*o.dz)||1:1,r=R(),sh=r<.56?0:r<.76?1:r<.91?2:r<.955?3:4,k=o.k||1.2,
    px=(PHONE?8:10.5*clamp(sqrt(innerHeight/900),1,1.3))*(.72+R()*.6)/U*(o.s||1),c=pick(o.c),foil=R()<(o.foil===undefined?.6:o.foil),
    hx=px*[1,1.75,.62,.9,.95][sh],hy=px*[.42+R()*.22,.19,.62,.9,.52][sh],zf=o.z+(o.v?o.dz/l*Math.log(1+k*o.v*2)/k:0),
    back=foil?(R()<.5?c:CRE):R()<.4?c:pick(BACK[c]);
  return{d:CZ-zf,a:[o.x,o.y,o.z,o.t,o.v?o.dx/l*o.v:0,o.v?o.dy/l*o.v:0,o.v?o.dz/l*o.v:0,k,hx,hy,o.g*(.8+R()*.45)*(sh===1?1.12:1),sh+(foil?8:0),
    c+16*back,o.life||30,R()<.42?-(3+R()*2.6):(R()<.5?1:1.7)*(3.2+R()*6),R()]}}
/* returns the work in portions of a few ms */
function storm(){
  var parts=[];
  seed=20270101;tab=[];var A=W/2/U,n=PHONE?.44:clamp(W*H/1.296e6,.6,1.25),far2=function(d){return Math.pow(d/CZ,.5)};if((navigator.hardwareConcurrency||8)<=4)n*=.75;
  function many(c,f){for(var m=Math.round(c*n),k;m>0;m-=k){k=Math.min(m,500);parts.push(some.bind(null,k,f))}}
  function some(k,f){while(k--){var o=f();o.life=Math.min(o.life||30,16.4-o.t-R()*3);tab.push(flake(o))}}
  /* 0.00 out of the middle in every direction */
  many(1500,function(){var a=R()*PI2,q=Math.pow(R(),.55)*1.35,p=spot(deep(),0,cos(a)*q,sin(a)*q);return aim({t:R()*.05,x:gauss()*.05,y:-.05+gauss()*.05,z:-1.1,g:.42,c:ALL},p[0],p[1]-.1,p[2],1.3+R()*.5,34)});
  /* and past the eye */
  many(150,function(){var a=R()*PI2,e=.25+R()*1.1;return{t:R()*.12,x:0,y:0,z:-1.4,dx:cos(a)*e*(.6+.4*A),dy:sin(a)*e,dz:3.6,v:16+R()*16,k:.20,g:.4,c:ALL,foil:.5,life:1.6}});
  /* the two cannons in the corners; the left one is warm, the right one cool, gold in both; the shot fans out over the whole picture */
  function side(c,t,T,g,calm,p){many(c,function(){var s=sgn(),u=R(),q=spot(deep(),calm,s*(1.1-2.1*Math.pow(R(),1.35)),-.55+1.75*R());
    return aim({t:t+Math.abs(gauss())*T,x:s*(A+.10),y:-1.10,z:-.2+gauss()*.3,g:g,c:p||(u<.25?ALL:s<0?HOT:COOL)},q[0],q[1],q[2],1+R()*.5,36)})}
  side(1500,.35,.14,.42,0);side(1000,.90,.16,.46,.6);
  side(640,2.5,.2,.44,.9);many(280,function(){var x=(R()*2-1),p=spot(deep(),.95,x,.1+1.1*R());return aim({t:2.55+R()*.25,x:x*A*.7,y:-1.12,z:-.6+gauss()*.4,g:.42,c:ALL},p[0],p[1],p[2],1.3,30)});
  side(620,6,.35,.36,.85,RICH);
  /* and from above, dense at first, thinning out; it keeps mostly to the sides, the nearer the more */
  many(2200,function(){var u=R(),d=u<.06?.95+R()*.6:u<.42?1.55+2*R():3.5+4.6*R(),e=d/CZ,x=(R()*2-1)*1.15;if(Math.abs(x)<.6&&R()<(d<2.3?1:.5))x=sgn()*(.6+.55*R());
    return{t:.9+9.6*Math.pow(R(),1.6),x:x*A*e,y:1.12*e+.05+R()*.25,z:CZ-d,v:0,g:.34*far2(d)*1.15,c:ALL,foil:.68,life:30}});
  parts.push(function(){tab.sort(function(a,b){return b.d-a.d});total=tab.length;far=tab.findIndex(function(p){return p.d<4.1});mid=tab.findIndex(function(p){return p.d<1.75});if(far<0)far=total;if(mid<0)mid=total});
  return parts}
function upload(){var f=new Float32Array(tab.length*16),i;for(i=0;i<tab.length;i++)f.set(tab[i].a,i*16);G.storm=buffer(gl.ARRAY_BUFFER,f);tab=[]}

/* ---------- the streamers: ropes ---------- */
var X,Y,Z,vX,vY,vZ,NT,LS,live=[],queue=[],free=[];
function room(){var c=RN*M,f=function(n){return new Float32Array(n||c)};X=f();Y=f();Z=f();vX=f();vY=f();vZ=f();NT=f(RN*2*M*4);LS=f(RN*3*12);live=[];queue=[];free=[];for(var i=RN;i--;)free.push(i)}
/* o: t,x,y,z,dx,dy,dz,v; L length, w half width, n turns, c colour, b back, foil */
function ribbon(o){
  var u=R();o.L=o.L||mix(2.4,4.6,R());
  if(o.c===CRE)o.foil=1;
  if(o.n===undefined){                                       /* tight paper curls, loose satin waves, foil */
    if(R()<.22)o.foil=1;if(u<.45){o.n=o.L*(1.9+R()*1.3);o.w=o.w||.0125+R()*.006;o.sig=.42+R()*.2}else if(u<.72){o.n=o.L*(.75+R()*.55);o.w=o.w||.018+R()*.009;o.sig=.55+R()*.15}
    else{o.n=o.L*(1+R()*.8);o.w=o.w||.015+R()*.010;o.foil=1;o.sig=.6+R()*.16}}
  if(PHONE){o.w*=.66;o.n*=1.35}
  o.n=Math.max(2,o.n);o.s=R();o.b=o.foil?(R()<.6?o.c:CRE):pick(BACK[o.c]);o.spin=sgn()*(.5+R()*1.5);queue.push(o)}
function ribbons(){
  var A=W/2/U,n=PHONE?.46:1,i,len=PHONE?.82:1;queue=[];
  function many(c,f){for(var i=0,m=Math.round(c*n);i<m;i++){var o=f(i/m,i);o.L=(o.L||mix(2.4,4.8,R()))*len;ribbon(o)}}
  many(26,function(u,i){var a=(u+R()*.03)*PI2;return{t:R()*.03,x:cos(a)*.05,y:sin(a)*.05,z:-.9,dx:cos(a)*(.65+.45*A),dy:sin(a)+.15,dz:.1+R()*.75,v:16+R()*9,c:pick(ALL),hold:.17+R()*.06}});
  /* the corners: each ribbon is thrown at its own place along the top of the picture, so together they span it */
  /* the corners shoot up along the edges; from beside the picture others go right across its top */
  function side(c,t,T,top,p){many(c,function(u,i){var s=i&1?1:-1,d=1.9+2.6*R(),over=R()<top,q=over?spot(d,0,s*mix(.7,-.9,R()),.72+.4*R()):spot(d,0,s*(.82+.36*R()),-.1+1.1*R());
    return aim({t:t+R()*T,x:s*(A+.08),y:over?-.45+.5*R():-1.12,z:-.4+gauss()*.5,c:pick(p||(R()<.2?ALL:s<0?HOT:COOL)),hold:.22+R()*.12},q[0],q[1],q[2],.78,25)})}
  side(32,.33,.16,.42);side(18,.86,.18,.5);
  side(16,2.5,.22,0);side(14,6,.4,0,RICH);
  /* long ones, right across the top */
  [[.36,-1,MAG],[.40,1,CYA],[.80,-1,GOL]].forEach(function(p){var s=p[1];
    ribbon(aim({t:p[0],x:s*(A+.05),y:-.20,z:.1+R()*.3,c:p[2],L:5.6,n:6.5,w:.026,sig:.6,hold:.35},-s*A*.6,1.02+R()*.15,.4,.62,24))});
  /* a few right in front of the lens, at the edges */
  [[.38,-1],[.44,1],[.98,1],[2.52,-1],[6.1,1]].forEach(function(p,i){if(PHONE&&i>2)return;var s=p[1],z=1.05+R()*.4;
    ribbon({t:p[0],x:s*A*1.0*(CZ-z)/CZ,y:-.8,z:z,dx:-s*(.02+R()*.08)*A,dy:1,dz:.05,v:9+R()*3,c:s<0?pick([MAG,ORA,GOL]):pick([CYA,VIO,GOL]),L:3,n:2+R()*.6,w:.017,sig:.7,hold:.2,side:s})});
  /* let down from above beside the words, unrolling as they come */
  many(18,function(u){var d=1.7+R()*3.4,e=d/CZ,x=sgn()*(.86+.26*R());return{t:1.1+7*Math.pow(R(),1.3),x:x*A*e,y:1.15*e+.1,z:CZ-d,dx:gauss()*.15,dy:-1,dz:gauss()*.2,v:4+R()*2,c:pick(ALL),L:2+R()*2,hold:1.7,slow:1}});
  queue.sort(function(a,b){return a.t-b.t})}
function shoot(o){
  if(!free.length)return;var i=free.pop(),b=i*M,l=sqrt(o.dx*o.dx+o.dy*o.dy+o.dz*o.dz),x=o.dx/l,y=o.dy/l,z=o.dz/l,j,p1=R()*6,p2=R()*6;
  o.i=i;o.o=b;o.seg=o.L/(M-1);o.age=0;o.f=[y,-x,.3];
  for(j=0;j<M;j++){var u=j/(M-1),a=u*(.07*sin(u*7+p1)+.03*sin(u*15+p2)),e=u*.07*cos(u*6+p2),v=o.v*(.5+.5*u),d=o.L*.05*u;
    X[b+j]=o.x+x*d;Y[b+j]=o.y+y*d;Z[b+j]=o.z+z*d;vX[b+j]=v*(x+a*y+e*z);vY[b+j]=v*(y-a*x);vZ[b+j]=v*(z+e*x)}
  live.push(o)}
/* air holds a ribbon hard across and lets it slip along itself: that makes it snake, hang and swing */
function step(h){
  if(!X)return;var iv=1/h,sk=h*120*h*120,gust=big&&T>OPEN?Math.max(1e-3,1-smooth(OPEN+.2,OPEN+.5,T)):0,PX=X,PY=Y,PZ=Z,VX=vX,VY=vY,VZ=vZ,n=M;
  while(queue.length&&queue[0].t<=T)shoot(queue.shift());
  for(var r=0;r<live.length;r++){
    var o=live[r],b=o.o,e=b+n,L=o.seg*.93,age=o.age+=h,i,k,head=1-smooth(.35,1.3,age),wx=0,wy=0,wz=0,free1=smooth(.25,1.2,age),q=T*.6+o.s*2,G0=(1.9+(o.slow?.5:2.6)*smooth(.95,2.0,age))*h,wa=o.s*9-age*3.1,fs=sin(wa),fc=cos(wa),FS=sin(.42),FC=cos(.42),amp=free1*.9*h;
    for(i=b;i<e;i++){
      if(!((i-b)&3)){var yy=PY[i],xx=PX[i],zz=PZ[i];wx=.16*sin(1.3*yy+.7*zz+q)+.10*sin(2.9*yy+q*1.7);wy=.06*sin(1.9*xx+q*.8);wz=.12*sin(1.5*xx-1.4*yy+q*.7);
        if(gust>0){var ee=CZ/Math.max(CZ-zz,.3),gx=(xx*ee-rwin[0])/rwin[2],gy=(yy*ee-rwin[1])/rwin[3],gm=Math.max(Math.abs(gx),Math.abs(gy));      /* blown out of the window */
          if(gm<1.25){gm=1-smooth(.95,1.25,gm);if(!o.side)o.side=xx<0?-1:1;wx+=gm*(o.side*2.2*(1-gust)+gx*8*gust);wy+=gm*gy*6*gust}}}
      var a=i>b?i-1:i,c=i<e-1?i+1:i,tx=PX[c]-PX[a],ty=PY[c]-PY[a],tz=PZ[c]-PZ[a],l=tx*tx+ty*ty+tz*tz;
      if(l>1e-10){l=1/sqrt(l);tx*=l;ty*=l;tz*=l}else tx=ty=tz=0;
      var ux=VX[i]-wx,uy=VY[i]-wy,uz=VZ[i]-wz,vt=ux*tx+uy*ty+uz*tz,s=(sqrt(ux*ux+uy*uy+uz*uz)+.30)*h*(1-head*.72*(i-b)/n),kn=1/(1+6.2*s),kt=1/(1+1.25*s);
      ux-=vt*tx;uy-=vt*ty;uz-=vt*tz;vt*=kt;
      var fl=amp*fs,f1=fs*FC+fc*FS;fc=fc*FC-fs*FS;fs=f1;       /* the flutter that runs along it */
      VX[i]=wx+tx*vt+ux*kn-ty*fl;VY[i]=wy+ty*vt+uy*kn+tx*fl-G0;VZ[i]=wz+tz*vt+uz*kn+fl*.6;
      if(PZ[i]>CZ-.75&&VZ[i]>0)VZ[i]*=.6;
      PX[i]+=VX[i]*h;PY[i]+=VY[i]*h;PZ[i]+=VZ[i]*h}
    var ks=.02*free1*sk,Ls=L*o.sig,dx,dy,dz;
    for(k=0;k<2;k++){                                        /* never longer than it is; curls gently pull back into shape */
      var x0=PX[b],y0=PY[b],z0=PZ[b],u0=VX[b],v0=VY[b],w0=VZ[b];
      for(i=b+1;i<e;i++){
        var x1=PX[i],y1=PY[i],z1=PZ[i],u1=VX[i],v1=VY[i],w1=VZ[i],d,m,g;
        dx=x1-x0;dy=y1-y0;dz=z1-z0;d=sqrt(dx*dx+dy*dy+dz*dz)+1e-7;
        if(d>L){m=(d-L)/d*.5;g=((u1-u0)*dx+(v1-v0)*dy+(w1-w0)*dz)/(d*d)*.5;if(g<0)g=0}      /* a jerk takes the speed out of it, it doesn't spring back */
        else{m=(d-Ls)/d*ks;g=m*iv}
        PX[i-1]=x0+dx*m;PY[i-1]=y0+dy*m;PZ[i-1]=z0+dz*m;VX[i-1]=u0+dx*g;VY[i-1]=v0+dy*g;VZ[i-1]=w0+dz*g;
        x0=x1-dx*m;y0=y1-dy*m;z0=z1-dz*m;u0=u1-dx*g;v0=v1-dy*g;w0=w1-dz*g}
      i=e-1;PX[i]=x0;PY[i]=y0;PZ[i]=z0;VX[i]=u0;VY[i]=v0;VZ[i]=w0}
    if(age<o.hold){dx=PX[e-1]-o.x;dy=PY[e-1]-o.y;dz=PZ[e-1]-o.z;if(dx*dx+dy*dy+dz*dz>o.L*o.L*.72)o.hold=0}
    if(age<o.hold){PX[b]=o.x;PY[b]=o.y;PZ[b]=o.z;VX[b]=VY[b]=VZ[b]=0}         /* the end stays in the cannon until all of it is out */
    var be=900*h,dp=.06;
    for(i=b+1;i<e-1;i++){VX[i]+=((PX[i-1]+PX[i+1])*.5-PX[i])*be+((VX[i-1]+VX[i+1])*.5-VX[i])*dp;VY[i]+=((PY[i-1]+PY[i+1])*.5-PY[i])*be+((VY[i-1]+VY[i+1])*.5-VY[i])*dp;VZ[i]+=((PZ[i-1]+PZ[i+1])*.5-PZ[i])*be+((VZ[i-1]+VZ[i+1])*.5-VZ[i])*dp}
  }
}
/* write the ropes for the shader; list them: sharp ones, then soft ones from far to near, each as far half and near half */
function lay(){
  var PX=X,PY=Y,PZ=Z,nt=NT,n=0,i,r,sharp=[],soft=[];
  for(r=0;r<live.length;r++){
    var o=live[r],b=o.o,top=-9,dm=9,fade=1-smooth(o.life?o.life-.8:14.2,o.life||15.8,o.life?o.age:T);
    for(i=b;i<b+M;i+=3){var d=CZ-PZ[i],s=(PY[i]+scr)/d*CZ;if(s>top)top=s;if(d<dm)dm=d}
    if(o.age>.6&&top<-1.12||fade<=0){free.push(o.i);continue}
    live[n++]=o;
    var p=(n-1)*2*M*4,w=p+M*4,f=o.f,fx=f[0],fy=f[1],fz=f[2];
    for(i=0;i<M;i++){
      var j=b+i,A=i>1?j-2:b,B=i<M-2?j+2:b+M-1,tx=PX[B]-PX[A],ty=PY[B]-PY[A],tz=PZ[B]-PZ[A],l=1/(sqrt(tx*tx+ty*ty+tz*tz)+1e-7);tx*=l;ty*=l;tz*=l;
      l=fx*tx+fy*ty+fz*tz;fx-=l*tx;fy-=l*ty;fz-=l*tz;l=fx*fx+fy*fy+fz*fz;if(l<1e-6){fx=ty;fy=-tx;fz=.01;l=fx*fx+fy*fy+fz*fz}l=1/sqrt(l);fx*=l;fy*=l;fz*=l;
      if(!i){f[0]=fx;f[1]=fy;f[2]=fz}
      var x=i>0?j-1:j,y=i<M-1?j+1:j,dx=PX[y]-PX[x],dy=PY[y]-PY[x],dz=PZ[y]-PZ[x];
      nt[p]=PX[j];nt[p+1]=PY[j];nt[p+2]=PZ[j];nt[p+3]=Math.min(.95,sqrt(dx*dx+dy*dy+dz*dz)/((y-x)*o.seg));nt[w]=fx;nt[w+1]=fy;nt[w+2]=fz;p+=4;w+=4}
    p=(n-1)*2*M*4;                                        /* a stiff paper has no kinks: round them off, for the picture only */
    for(var pass=0;pass<3;pass++){var a0=nt[p],a1=nt[p+1],a2=nt[p+2],a3=nt[p+3];
      for(i=1;i<M-1;i++){var u=p+i*4,b0=nt[u],b1=nt[u+1],b2=nt[u+2],b3=nt[u+3];
        nt[u]=(a0+2*b0+nt[u+4])*.25;nt[u+1]=(a1+2*b1+nt[u+5])*.25;nt[u+2]=(a2+2*b2+nt[u+6])*.25;nt[u+3]=(a3+2*b3+nt[u+7])*.25;a0=b0;a1=b1;a2=b2;a3=b3}}
    o.row=n-1;o.dm=dm;o.fade=fade;(dm<1.62?soft:sharp).push(o)}
  live.length=n;soft.sort(function(a,b){return b.dm-a.dm});
  var q=0;function put(o,half){LS.set([o.row,o.n,o.s*50+o.spin*(o.age+7*(1-exp(-1.4*o.age))),o.s,o.w,o.c,o.b,o.foil?1:0,o.L,o.fade,half,0],q);q+=12}
  sharp.forEach(function(o){put(o,0)});soft.forEach(function(o){put(o,-1);put(o,1)});
  return[sharp.length,soft.length*2]}

/* ---------- small bursts: a ring of places that is used over and over ---------- */
var ringAt=0,ringN=0,busy=0;
function pop(px,py){
  var x=(px-cx)/U,y=(cy-py)/U,n=60,f=new Float32Array(n*16),i,s=PHONE?.8:1;seed=Math.random()*4e9|0;
  for(i=0;i<n;i++){var a=R()*PI2,D=(.08+.54*Math.pow(R(),.65))*s;f.set(flake({t:T+R()*.03,x:x,y:y,z:0,dx:cos(a),dy:sin(a)+.25,dz:gauss()*.7,v:(exp(4.2*D)-1)/1.4,k:4.2,g:.46,c:ALL,foil:.65,s:1.1,life:3.6+R()*1.4}).a,i*16)}
  if(ringAt+n>RING)ringAt=0;gl.bindBuffer(gl.ARRAY_BUFFER,G.ring);gl.bufferSubData(gl.ARRAY_BUFFER,ringAt*64,f);ringAt+=n;ringN=Math.max(ringN,ringAt);
  for(i=0;i<3;i++){var b=-1.1+i*1.1+gauss()*.3;ribbon({t:T,x:x,y:y,z:0,dx:sin(b),dy:cos(b)+.1,dz:gauss()*.3,v:(4.8+R()*1.8)*s,L:.8+R()*.35,w:.010+R()*.004,n:3.5+R()*1.5,sig:.5,c:pick(ALL),foil:R()<.3?1:0,life:4.6})}
  queue.sort(function(a,b){return a.t-b.t});busy=Math.max(busy,T+5.6)}

/* ---------- drawing ---------- */
var raf=0,T=0,last=0,big=false,cut=0,                        /* cut: on a slow machine the most distant ones are left out */
  flash=0,scr=0,lastY=0,done=[],slow=0,frames=0,smaller=false,lp=new Float32Array(12),lc=new Float32Array(12);
function lamps(){                                             /* the fireworks behind, as lights in this space */
  var a=null,i;lc.fill(0);try{a=NY.sky&&NY.sky.lights&&NY.sky.lights()}catch(e){}
  if(!a)return;
  for(i=0;i<4&&i<a.length;i++){var l=a[i],m=l&&Math.max(l.r,l.g,l.b);if(!(m>.001))continue;var d=CZ+1.3,k=1/(1+m);
    lp[i*3]=(l.x-cx)/F*d;lp[i*3+1]=(cy-l.y)/F*d;lp[i*3+2]=-1.3;lc[i*3]=l.r*k;lc[i*3+1]=l.g*k;lc[i*3+2]=l.b*k}}
function use(p,i){gl.useProgram(p.p);gl.uniform4f(p.uP,2*F/W,2*F/H,2*cx/W-1,1-2*cy/H);gl.uniform4f(p.uR,F,D,0,0);gl.uniform4f(p.uT,T,scr,flash,i||.018);if(p.uW){gl.uniform4f(p.uW,win[0],win[1],win[2],win[3]);gl.uniform4f(p.uO,big?OPEN:1e9,W/2/U*.95,.84,0)}if(p.uV){gl.uniform4f(p.uV,rwin[0],rwin[1],rwin[2],rwin[3]);gl.uniform1f(p.uE,big?smooth(OPEN+.12,OPEN+.42,T):0)}if(p.uLp){gl.uniform3fv(p.uLp,lp);gl.uniform3fv(p.uLc,lc)}}
function inst(buf,first,vec){gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(var i=0;i<4;i++){if(i<vec){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,vec*16,first*vec*16+i*16);gl.vertexAttribDivisor(i,1)}else gl.disableVertexAttribArray(i)}}
function verts(buf,n){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(4);
  if(n){gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,16)}
  else{gl.vertexAttribPointer(4,2,gl.FLOAT,false,buf===G.strip?8:32,0);gl.disableVertexAttribArray(5)}}
function draw(){
  flash=big?1-smooth(.30,.95,T):0;lamps();if(big)look();
  var l=lay(),st=gl.TRIANGLE_STRIP,nb=big?total:0;
  gl.viewport(0,0,cv.width,cv.height);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(live.length){gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,M,live.length*2,gl.RGBA,gl.FLOAT,NT,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,G.list);gl.bufferSubData(gl.ARRAY_BUFFER,0,LS,0,(l[0]+l[1])*12)}
  /* sharp */
  use(prog[0]);
  if(nb>far){verts(G.mesh,1);inst(G.storm,far,4);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.ix);gl.drawElementsInstanced(gl.TRIANGLES,G.nix,gl.UNSIGNED_SHORT,0,nb-far)}
  if(ringN){verts(G.mesh,1);inst(G.ring,0,4);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.ix);gl.drawElementsInstanced(gl.TRIANGLES,G.nix,gl.UNSIGNED_SHORT,0,ringN)}
  if(nb&&far>cut){verts(G.quad,1);inst(G.storm,cut,4);gl.drawArraysInstanced(st,0,4,far-cut)}
  if(l[0]){use(prog[3]);gl.uniform2f(prog[3].uM,M,0);verts(G.strip);inst(G.list,0,3);gl.drawArraysInstanced(st,0,SEG*2+2,l[0])}
  /* soft */
  gl.depthMask(false);
  use(prog[1]);gl.uniform1f(prog[1].uD,D);verts(G.quad);
  if(nb){var from=T<1.7||T>2.4&&T<3.6||T>5.9&&T<7?cut:Math.min(mid,nb);if(from<nb){inst(G.storm,from,4);gl.drawArraysInstanced(st,0,4,nb-from)}}
  if(ringN){inst(G.ring,0,4);gl.drawArraysInstanced(st,0,4,ringN)}
  if(l[1]){use(prog[3]);gl.uniform2f(prog[3].uM,M,1);verts(G.strip);inst(G.list,l[0],3);gl.drawArraysInstanced(st,0,SEG*2+2,l[1])}
  /* light */
  if(flash<.9){use(prog[2]);verts(G.quad);if(nb){inst(G.storm,cut,4);gl.drawArraysInstanced(st,0,4,nb-cut)}if(ringN){inst(G.ring,0,4);gl.drawArraysInstanced(st,0,4,ringN)}}
}
function frame(now){
  raf=requestAnimationFrame(frame);
  var real=(now-last)/1000;last=now;if(real<=0)return;var dt=Math.min(real,.05),k=Math.max(1,Math.ceil(dt/.0095)),i;
  var y=window.scrollY||0,dy=clamp((y-lastY)/U,-.6,.6);lastY=y;scr=clamp(scr+dy*.22,-.8,.8)*exp(-dt*.8);         /* swept along a little by the page, then left to fall */
  for(i=0;i<k;i++){T+=dt/k;step(dt/k)}
  if(smaller){smaller=false;size()}                          /* only here: a new size wipes the picture */
  draw();
  if(real<.2&&T>.7){frames++;slow+=real;if(frames>=24){if(slow/frames>.0225){if(Q>.55){Q*=.8;smaller=true}else if(big&&!cut)cut=far*.55|0}slow=frames=0}}
  if(T>busy&&!queue.length)end();
}

/* ---------- running ---------- */
function start(){
  T=0;Q=1;slow=frames=cut=0;sizedW=0;scr=0;seen=false;lastY=window.scrollY||0;busy=0;ringAt=ringN=0;big=false;
  cv.style.display='block';if(!cv.parentNode)doc.body.appendChild(cv);size();
  addEventListener('resize',size);last=performance.now();raf=requestAnimationFrame(frame)}
function end(){
  cancelAnimationFrame(raf);raf=0;clearTimeout(timer);clearTimeout(later);removeEventListener('resize',size);
  if(cv){cv.removeEventListener('webglcontextlost',lost);cv.remove();cv.width=cv.height=0}
  if(gl){var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}
  cv=gl=par=prog=G=null;X=Y=Z=vX=vY=vZ=NT=LS=null;live=[];queue=[];tab=[];total=far=mid=0;loaded='';readying=null;
  done.splice(0).forEach(function(f){f()})}
/* compile in the background; resolves with true once everything can be drawn */
var readying=null,loaded='',timer=0,later=0;
function ready(){
  if(readying)return readying;if(none||!doc.body)return Promise.resolve(false);
  make();if(!gl)return Promise.resolve(false);
  return readying=new Promise(function(ok){(function look(){if(!gl)return ok(false);if(!compiled())return setTimeout(look,40);ok(finish())})()})}
/* the whole storm, a bit at a time and drawn once in secret, so that nothing is left for midnight but one ordinary frame */
var idle=window.requestIdleCallback?function(f){requestIdleCallback(f,{timeout:800})}:function(f){setTimeout(f,30)};
function load(ok){
  function warm(t){return function(){var q=queue;queue=[];T=t;big=true;shoot(Object.assign({},q[0]));draw();live=[];free=[];for(var i=RN;i--;)free.push(i);queue=q;T=0;big=false}}
  var jobs=[function(){sizedW=0;size();jobs.unshift.apply(jobs,storm())},upload,function(){ribbons();loaded=W+'x'+H},warm(0),warm(.3),warm(1),function(){gl.clear(gl.COLOR_BUFFER_BIT)}];
  (function next(){if(!gl||raf||!jobs.length)return ok();jobs.shift()();idle(next)})()}
var API=NY.confetti={
  /* compiles at once; takes the memory for a full screen only in the last quarter of the minute */
  prepare:function(){
    if(reduced()||raf||readying)return Promise.resolve();
    return ready().then(function(ok){if(!ok||raf)return;var l=NY.left?NY.left():0;
      if(l>0)timer=setTimeout(function(){if(cv&&!raf)end()},(l+9)*1000);      /* midnight came and nobody asked for paper: give it all back */
      if(l>15){later=setTimeout(load,(l-14)*1000,function(){});return}
      return new Promise(load)})},
  launch:function(o){
    o=o||{};if(reduced()||doc.hidden||none)return Promise.resolve();
    var p=new Promise(function(r){done.push(r)});
    function go(){try{
      var fresh=!raf;clearTimeout(timer);clearTimeout(later);
      if(!o.small&&!fresh){if(big)return;cancelAnimationFrame(raf);room();fresh=true}     /* the storm sweeps small bursts away */
      if(fresh)start();
      if(o.small){if(fresh)queue=[];pop(o.x===undefined?W/2:o.x,o.y===undefined?H/2:o.y)}
      else{if(loaded!==W+'x'+H){storm().forEach(function(f){f()});upload();ribbons()}loaded='';big=true;busy=16.6}
      if(fresh){step(.004);draw()}                           /* the paper is out in this very frame */
    }catch(e){console.warn('confetti:',e);end()}}
    if(gl&&G)go();else ready().then(function(ok){if(ok)go();else done.splice(0).forEach(function(f){f()})});
    return p},
  stop:function(){if(cv)end()}
};
/* nobody called prepare() with half a minute to go: do it here */
(function wait(){if(!NY.left)return;var l=NY.left();if(l<=0||cv)return;if(l<35)return void API.prepare();setTimeout(wait,Math.min(6e4,(l-34)*1000))})();
})();
