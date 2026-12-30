/* New Year 2027 · the crossing, part one: the page that falls, and Times Square, which unfolds out of it.

   The old page is a stiff board, 22 m high, hinged at its foot. It tips over backwards, slams into the street, and stays there for a moment as light in the wet asphalt.
   The towers work like a pop-up book: they start lying on their backs, only their feet are fixed, and they are pulled upright one after the other (LOCK: the moments at which they click into place; sound.js has the same list).
   Every screen shows pictures of the last minute first, then the greetings of world.js. The light the screens throw on walls, street, haze and people is worked out live in a coarse grid of points
   (R.glowGLSL, R.glowBind; R.sideL, R.sideR and R.amb for the crowd), so a screen that turns red makes its street corner red.
   For the other parts: R.skyGLSL (the night sky), R.street(z) (half the width of the free street at depth z).
   Everything is a function of R.t. */
(function(){
'use strict';
const NY=window.NY=window.NY||{},doc=document,{sin,cos,exp,abs,min,max,floor,hypot,pow,PI}=Math;

/* when each group of buildings clicks into place: [seconds, direction it lies in before (x, z)] */
/*           left 1            right 1           left 2            right 2           upper parts of left 2 / right 4      left 3            right 3           left 4            right 4           middle       far left       far right      street things */
const LOCK=[[1.72,-.85,-.5],[1.80,.85,-.5],[1.55,-.8,-.6],[1.64,.8,-.6],[1.55,-.8,-.6],[1.32,.4,-.9],[1.41,-.6,-.8],[1.49,.6,-.8],[1.24,-.4,-.9],[1.32,.4,-.9],[1.93,0,-1],[1.00,-.9,-.4],[1.08,.9,-.4],[1.62,0,-1],[0,0,-1],[1.64,.8,-.6],[1.41,-.6,-.8],[1.49,.6,-.8]],
  FURN=13,STILL=14,RISE={4:22,5:20,15:13,16:11,17:11};        /* these slide up out of the roof they belong to, so many metres, once it stands */
/* ================= shader pieces ================= */
const SKY=`vec3 nightSky(vec3 d){float y=max(d.y,0.),a=exp(-y*2.6),b=exp(-y*9.);return vec3(.0022,.0030,.0120)+vec3(.0125,.0080,.0340)*a+vec3(.078,.031,.052)*b;}
`;
/* grid of light: GX*GY*GZ points, five values each: light on something facing +x, -x, +z, up, and from everywhere */
const GX=6,GY=5,GZ=10,X0=-44,X1=44,YT=72,Z0=24,Z1=-140;
const GLOW=`uniform highp sampler3D uGlow;
vec3 glowAt(float b,vec3 q){return texture(uGlow,vec3((b*6.+.5+q.x*5.)/30.,(.5+q.y*4.)/5.,(.5+q.z*9.)/10.)).rgb;}
vec3 glowQ(vec3 p){return clamp(vec3((p.x+44.)/88.,p.y/72.,(24.-p.z)/164.),0.,1.);}
vec3 glow(vec3 p,vec3 n){vec3 q=glowQ(p),m=n*n;return glowAt(n.x>0.?0.:1.,q)*m.x+glowAt(2.,q)*m.z*(n.z>0.?1.:.4)+glowAt(3.,q)*m.y*(n.y>0.?1.:.6);}
vec3 glowAll(vec3 p){return glowAt(4.,glowQ(p));}
`;
/* uBlow: half width of the page, seconds since the slam, radius of the ring, its strength; uLeaf: the page as a lamp (place, strength), its colour */
const SQ=`precision highp sampler3D;
uniform sampler2D uNoise;uniform vec4 uBlow,uLeaf[2];uniform float uHush;
`+SKY+GLOW+`
float rim(vec2 p){vec2 q=abs(p-vec2(0.,-11.))-vec2(uBlow.x,11.);return length(max(q,0.))+min(max(q.x,q.y),0.);}
vec3 ring(float d){float a=d-uBlow.z;return uBlow.w*(vec3(1.,.80,.52)*exp(-a*a/(1.+.05*uBlow.z))*1.6+vec3(1.,.28,.38)*(a<0.?exp(a*.16):0.)*.42);}
vec3 leaf(vec3 p,vec3 n){vec3 d=uLeaf[0].xyz-p;float q=dot(d,d);return uLeaf[1].rgb*uLeaf[0].w*max(0.,(dot(n,d)/sqrt(q)+.3)/1.3)/(1.+q/420.);}
vec3 light(vec3 p,vec3 n){return glow(p,n)*2.4+lamps(p,n,.25)+uAmb.rgb*.35+leaf(p,n)+(uBlow.w>0.?ring(rim(p.xz)+p.y*.8)*2.2:vec3(0));}
vec3 air(vec3 c,vec3 p){vec3 v=p-uEye.xyz;float d=length(v),k=exp(-d*.0035*exp(-max(uEye.y,0.)*.006));vec3 s=vec3(0);int n=uMode.x>.5?1:uMode.z>1.5?4:2;
  for(int i=0;i<n;i++)s+=glowAll(uEye.xyz+v*((float(i)+.5)/float(n)));
  return clamp(c*k+nightSky(v/d)*(1.-k)*.8+s/float(n)*min(d,150.)*.00038,vec3(0),vec3(60));}                          /* a wall seen edge-on may be shaded just outside itself: nothing endless or negative leaves here */
`;
/* ---- the page: a board that bends a little ---- */
const V_LEAF=`layout(location=0)in vec4 a;                 /* along the height 0..1, side -1..1, out over the edge 0..1, how deep 0..1 */
uniform vec4 uTip;uniform float uW;                      /* angle, how far the tip lags, ripple, sunk */
out vec3 P,N;out vec2 uv;out float e,dp;
void main(){dp=a.w;float s=clamp(a.x,0.,1.),y=0.,z=0.,A=uTip.x;const float M=14.;for(float i=0.;i<M;i++){float k=(i+.5)/M*s;A=uTip.x-uTip.y*k*k+uTip.z*sin(k*9.);y+=cos(A);z-=sin(A);}y*=22.*s/M;z*=22.*s/M;A=uTip.x-uTip.y*s*s+uTip.z*sin(s*9.);
  vec3 t=vec3(0,cos(A),-sin(A)),n=vec3(0,sin(A),cos(A));float ov=a.x>1.?a.x-1.:min(a.x,0.),deep=a.w*.85;s=clamp(a.x,0.,1.);
  P=vec3(a.y*uW+sign(a.y)*a.z*.30,y,z)+t*ov*.30-n*deep;P.y+=.85*sin(uTip.x)-uTip.w;P.z-=.85*(1.-cos(uTip.x));e=max(a.z,abs(ov));N=normalize(n*(1.-.75*a.w)+vec3(sign(a.y)*a.z,0.,0.)*.9+t*ov*.9);uv=vec2(a.y*.5+.5,1.-s);gl_Position=uVP*vec4(P,1.);}`;
/* the engine's tone curve backwards, so that a plane standing still in front of the lens looks exactly like the picture it was made of */
const UNFILM=`vec3 unfilm(vec3 c){float m=max(c.r,max(c.g,c.b));if(m<1e-4)return c;vec3 h=c/m;float M=-log(1.-min(m,.988))/1.25,w=1.-exp(-max(0.,M-1.3)*.20);
  if(w>0.){vec3 x=h;for(int i=0;i<4;i++){x=clamp(x-((1.-w)*x+w*pow(max(x,1e-4),vec3(.38))-h)/((1.-w)+w*.38*pow(max(x,1e-4),vec3(-.62))),0.,1.);}h=x;}
  float f=mix(1.,mix(.72,1.,smoothstep(0.,.9,M)),smoothstep(0.,.35,h.r-h.b)*step(h.g,h.r));h.g/=f;return h*M;}`;
const F_LEAF=`in vec3 P,N;in vec2 uv;in float e,dp;out vec4 o;uniform sampler2D uPage;uniform vec2 uGo;     /* 0 flat page .. 1 thing in the night; brightness */
`+UNFILM+`
void main(){if(uMode.x>.5&&P.y<0.)discard;vec3 c=texture(uPage,uv).rgb,V=normalize(uEye.xyz-P),n=normalize(N);
  vec3 b=c*1.15,col=(uGo.x<1.?mix(unfilm(c),b,uGo.x):b)*uGo.y;
  
  float f=pow(clamp(1.-dot(n,V),0.,1.),5.);col+=uGo.x*(glowAll(P)*.09+nightSky(reflect(-V,n))*f*1.5);
  vec3 H=normalize(V+normalize(vec3(.35,.72,-.35)));col+=uGo.x*vec3(1.,.92,.8)*(pow(max(dot(n,H),0.),220.)*1.4+pow(max(dot(n,H),0.),26.)*.10);
  if(e>.001){float ln=smoothstep(.40,.22,dp)*smoothstep(.0,.2,dp)+.7*smoothstep(.93,1.,dp);vec3 g=c*.85*mix(1.,.45,smoothstep(.3,.8,dp))+vec3(.05,.045,.07)+vec3(1.,.94,.86)*(ln*1.25+.45*max(n.y,0.)+1.9*pow(max(dot(n,H),0.),18.));col=mix(col,g*uGo.y,smoothstep(0.,.10,e));}
  
  float m=uBlow.y>0.?smoothstep(-.12,.12,texture(uNoise,P.xz*.10).r*.8+texture(uNoise,P.xz*.47).g*.2-(uBlow.y-.07)*10.):1.;
  o=vec4(uGo.x>.0?air(col,P)*uGo.x+col*(1.-uGo.x):col,m);}`;

/* ---- buildings and everything made of boxes ---- */
const V_BOX=`layout(location=0)in vec3 p;layout(location=1)in vec3 n;
layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;layout(location=4)in vec4 iC;layout(location=5)in vec4 iD;layout(location=6)in vec4 iE;  /* centre and direction; length, width, height, foot; kind, cell, group; colour, lit; seed, strength */
uniform vec4 uFold[18];out vec3 P,N,T;out vec2 q;flat out vec4 S,C,E;flat out vec4 F;
void main(){vec2 a=iA.zw,b=vec2(-a.y,a.x);vec3 l=p*vec3(iB.x,iB.z,iB.y);if(iC.x>6.5&&p.y>1.)l=vec3(0,iB.z,0);l.y+=iB.w;vec2 r=a*l.x+b*l.z;vec4 f=uFold[int(iC.w)];float full=l.y;l.y-=f.w;
  P=vec3(iA.x+r.x+f.x*l.y,l.y*f.z,iA.y+r.y+f.y*l.y);vec2 h=a*n.x+b*n.z;vec3 m=vec3(h.x,n.y,h.y);N=normalize(m-vec3(0,1,0)*(f.x*m.x+(f.z-1.)*m.y+f.y*m.z)/max(f.z,.04));
  T=n.y>.5?vec3(a.x,0,a.y):normalize(vec3(m.z,0,-m.x)+vec3(1e-5,0,0));float w=abs(n.x)>.5?iB.y:iB.x;F=vec4(w,iB.z+iB.w,n.y>.5?1.:0.,iB.w);
  q=n.y>.5?l.xz+.5*iB.xy:vec2(dot(r,T.xz)+w*.5,full);S=vec4(iC.xyz,iE.z);C=iD;E=vec4(iE.xy,iB.xy);gl_Position=uVP*vec4(P,1.);}`;
const F_BOX=`in vec3 P,N,T;in vec2 q;flat in vec4 S,C,E;flat in vec4 F;out vec4 o;uniform float uDark,uTW,uNum;uniform sampler2D uTick;uniform sampler2DArray uPics;
float hole(vec2 d,vec2 w){vec2 a=clamp(.5-d/max(w,vec2(1e-4)),0.,1.);return a.x*a.y;}
void main(){
  if(uMode.x>.5&&P.y<0.)discard;
  vec3 n=normalize(N),V=normalize(uEye.xyz-P),alb=C.rgb,e=vec3(0),add=vec3(0);float ty=S.x;
  if(ty>3.5&&ty<4.5){o=vec4(air(C.rgb*E.y*(C.g>.5?.35+.65*uHush:1.),P),1.);return;}
  bool lite=uMode.x>.5;vec4 nz=texture(uNoise,q*.029+E.x*.37);vec3 L=light(P,n);
  if(ty>7.5&&ty<8.5){                                                            /* machines on the roof: louvres at the sides, fans on top */
    vec2 w=fwidth(q);if(F.z>.5){vec2 c=vec2(1.7),g=(fract(q/c)-.5)*c;float d=length(g),a=atan(g.y,g.x);alb*=mix(1.,.28+.5*smoothstep(-.3,.3,sin(a*5.+uEye.w*9.+floor(q.x/c.x)*2.)),smoothstep(.66,.62,d))*mix(1.,1.7,smoothstep(.10,.04,abs(d-.68)));}
    else{float y=q.y-F.w,b=fract(q.x/1.55)*1.55,in1=smoothstep(.10,.13,b)*smoothstep(1.45,1.42,b)*smoothstep(.16,.2,y)*smoothstep(.16,.2,F.y-q.y),lv=fract(y*6.5);alb*=mix(1.15,mix(.25+.95*lv,.7,smoothstep(.05,.14,w.y)),in1);}
    alb*=.7+.6*nz.g;
  }else if(ty>8.5){                                                              /* a cornice: brackets below, a bright lip above */
    if(F.z<.5){float y=(q.y-F.w)/max(F.y-F.w,.01),w=fwidth(q.x);float d=smoothstep(.34+w,.34,abs(fract(q.x/.95)-.5));alb*=y<.52?mix(.30,1.05,mix(d,.6,smoothstep(.2,.5,w))):y<.60?.45:1.45;}else alb*=.75;alb*=.75+.5*nz.r;
  }else if(F.z>.5){                                                              /* roofs: tar, patches, a rim */
    vec2 d=min(q,E.zw-q);float r=min(d.x,d.y);alb=ty>2.5?C.rgb:vec3(.105,.105,.120)*(.45+1.1*nz.r)*(1.-.35*smoothstep(.5,.55,texture(uNoise,q*.011+E.x).g));if(ty<2.5){vec2 sm=abs(fract(q/vec2(1.05,7.3)+vec2(0.,hash(floor(q.x/1.05))))-.5);alb*=(1.+.30*smoothstep(.47,.49,max(sm.x,sm.y)))*(.8+.4*texture(uNoise,q*.37).b);}
    if(ty<2.5){alb=mix(alb,C.rgb*1.5,smoothstep(.62,.5,r));alb*=mix(1.,.45,smoothstep(1.6,.6,r)*step(.6,r));
      vec2 rc=q/vec2(6.5,5.),ri=floor(rc),rf=abs(fract(rc)-.5);float rh=hash(ri+E.x);if(rh<.24&&r>3.){float sk=smoothstep(.30,.29,rf.x)*smoothstep(.22,.21,rf.y);vec2 mu=abs(fract(rc*vec2(5.,3.))-.5);e+=sk*mix(vec3(1.,.68,.36),vec3(.55,.8,1.),step(.08,rh))*(.75-.55*smoothstep(.40,.46,max(mu.x,mu.y)));}
      vec2 lp=(fract(q/11.)-.5)*11.;e+=alb*vec3(1.,.62,.30)*step(.4,hash(floor(q/11.)+E.x*3.))*13./(1.+dot(lp,lp)*.55);e+=alb*glowAll(P-vec3(0,14,0))*exp(-r*.35)*2.2;e+=glowAll(P)*.035*smoothstep(.5,.6,nz.g);}
  }else if(ty<2.5){
    float shop=E.y>0.?smoothstep(5.5,5.4,q.y):0.;vec2 cell=S.yz;if(shop>.5)cell=vec2(2.3+1.4*hash(floor(q.x/14.)+E.x),5.4);
    vec2 g=q/cell,id=floor(g),f=fract(g)-.5,w=fwidth(g);float far=smoothstep(.35,.9,max(w.x,w.y));
    vec2 hf=ty<.5?vec2(.27,.31):ty<1.5?vec2(.465,.37):vec2(.30,.43);if(shop>.5)hf=vec2(.45,.36);
    float dp=ty<.5?.32:ty<1.5?.12:.55;vec3 vt=vec3(dot(V,T),V.y,max(dot(V,n),.12));vec2 sh=-vt.xy/vt.z/cell;
    float open=hole(abs(f)-hf,w),h=hash(id+E.x*7.1),h2=hash(id.yx*1.7+E.x*3.3),row=hash(vec2(id.y,E.x*5.));
    float in1=lite?1.:hole(abs(f+sh*dp)-hf,w*1.3);
    float on=step(1.-C.a*(ty>.5&&ty<1.5?mix(.35,1.8,step(.45,row)):1.),h);
    vec2 rm=clamp((f+sh*2.2)/hf*.5+.5,0.,1.);
    vec3 warm=mix(vec3(1.,.55,.24),vec3(1.,.80,.56),h2),room=mix(warm,vec3(.62,.80,1.),step(ty>.5?.45:.82,h2))*(.16+.85*pow(rm.y,1.6))*(.55+.7*fract(h*37.));
    if(ty>.5&&ty<1.5){vec2 tl=fract(rm*vec2(3.,1.)*vec2(1.,3.4))-.5;room=mix(warm,vec3(.70,.86,1.),step(.4,row))*(.10+.32*rm.y+1.15*smoothstep(.70,.74,rm.y)*smoothstep(.40,.30,abs(tl.x))*smoothstep(.95,.88,rm.y))*mix(1.,.3,smoothstep(.34,.30,rm.y)*step(.4,fract(h*17.+floor(rm.x*3.)*.37)))*1.25;}
    float bl=fract(h2*13.),cu=fract(h*91.);room*=mix(1.,.38,smoothstep(1.-bl*.8,1.-bl*.8+.02,rm.y)*step(.45,cu))*mix(1.,.25,step(cu,.35)*smoothstep(.30+bl*.3,.32+bl*.3,abs(rm.x-.5)*2.));     /* a blind, a curtain */
    if(ty<.5){vec2 mb=abs(f+sh*.18)-vec2(0.,hf.y*.08);room*=1.-.8*max(smoothstep(.022+w.x*.5,.012,abs(f.x+sh.x*.2)),smoothstep(.016+w.y*.5,.008,abs(f.y+sh.y*.2-.03)));}
    vec3 rd=reflect(-V,normalize(n+(vec3(h,h2,row)-.5)*.07));float fr=.05+.95*pow(clamp(1.-dot(V,n),0.,1.),5.);
    vec3 glass=((uMode.z>1.5&&!lite?glow(P+rd*18.,rd):L*.5)*.8+nightSky(rd)*.6+lamps(P,rd,.0)*.25)*fr*(ty>.5&&ty<1.5?2.4:1.2)+vec3(.004,.005,.008);
    vec3 lit=room*(.42+1.7*fract(h*173.)*fract(h2*71.))*1.25*(1.-uDark);
    if(shop>.5){float sq=q.x/7.+E.x,kk=hash(floor(sq)),sx=fract(sq)*7.,tb=rm.y;vec3 tc=kk<.22?vec3(1.,.66,.34):kk<.34?vec3(1.,.30,.50):vec3(.72,.86,1.);on=1.;dp=.0;
      vec2 cs=vec2(fract(sx/2.333)-.5,(q.y-2.15)/3.9),hs=vec2(.46,.5);float iw=fwidth(sx)/2.333;open=hole(abs(cs)-hs,vec2(iw,w.y));
      float stuff=texture(uNoise,vec2(sx*.055+h*3.,q.y*.045+h2)).r,shelf=smoothstep(.48,.36,stuff);vec3 inside=tc*(.05+.60*exp(-pow((q.y-3.5)/.5,2.))+.30*shelf*smoothstep(.2,1.6,q.y)*smoothstep(3.6,2.,q.y));
      if(kk>.48&&kk<.74){vec2 pu=vec2(cs.x/.92+.5,clamp((q.y-.7)/3.,0.,1.));inside=lite?vec3(.12,.05,.10):textureGrad(uPics,vec3((pu.x-.5)*.76+.5,1.-pu.y,mod(floor(h*11.)+floor(kk*70.),uNum)),vec2(iw,0.),vec2(0.,w.y)).rgb*.75;inside*=step(.7,q.y)*step(q.y,3.7);}
      else if(kk>=.74&&kk<.88)inside=tc*.018*(1.+.8*smoothstep(.3,.7,fract(q.y*4.5)));
      lit=inside*(1.-uDark)*uHush;
      float aw=step(kk,.34)*smoothstep(3.0,3.05,q.y)*smoothstep(4.25,4.2,q.y);lit=mix(lit,mix(tc*vec3(.55,.18,.16),vec3(.42,.40,.38),step(.5,fract(sx*1.4)))*(L*.5+.10),aw);open=max(open,aw);
      float sg=smoothstep(4.25,4.3,q.y)*smoothstep(5.4,5.35,q.y),uu=(q.x+E.x*40.)/1.1*32.;open*=1.-sg;vec3 sc=kk<.22?vec3(1.,.70,.28):kk<.34?vec3(1.,.18,.30):kk<.6?vec3(.9,.95,1.):kk<.8?vec3(.2,.7,1.):vec3(.25,1.,.55);
      float tx=lite?.15:textureGrad(uTick,vec2(uu/uTW,(5.35-q.y)/1.1*.5),vec2(dFdx(uu)/uTW,dFdx(q.y)*.45),vec2(dFdy(uu)/uTW,dFdy(q.y)*.45)).r;tx*=step(.35,fract(q.x/14.));e+=sg*(sc*tx*1.7+sc*.035)*(1.-uDark)*uHush;}
    vec3 win=mix(glass,lit+glass*.5,on),avg=mix(glass,lit,shop>.5?.9:clamp(C.a,0.,1.)*.7);
    float pier=ty<.5?0.:ty<1.5?0.:smoothstep(.30,.34,abs(f.x));
    alb*=(.62+.62*nz.g)*(.86+.28*texture(uNoise,q*vec2(.21,.017)+E.x).g);if(ty>1.5)alb*=mix(.62,1.12,pier);
    if(ty<.5&&!lite){float sill=hole(abs(f-vec2(0,-hf.y-.045))-vec2(hf.x+.05,.035),w);alb*=1.+.9*sill;float bx=abs(fract(g.x/4.)-.5)*4.,by=abs(fract(g.y/6.)-.5)*6.;alb*=mix(1.,1.55,smoothstep(.16+w.y,.16,by))*mix(1.,.45,smoothstep(.16,.2,by)*smoothstep(.42+w.y,.24,by)*step(fract(g.y/6.),.5));alb*=mix(1.,1.25,smoothstep(.13+w.x,.13,bx));}
    vec3 wall=alb*L;
    vec3 near=mix(wall,mix(wall*.42,win,in1),open);float cover=4.*hf.x*hf.y;
    vec3 c=mix(near,mix(wall,mix(wall*.42,avg,.9),cover),far);
    if(S.w>0.){float y=max(q.y-F.w,0.),k=fract(S.w*7.);vec3 uc=k<.35?vec3(1.,.70,.38):k<.6?vec3(.75,.25,1.):k<.8?vec3(1.,.22,.45):vec3(.2,.55,1.);c+=uHush*alb*uc*S.w*(.55*exp(-y*.16)+3.2*exp(-y*.42)*pow(.5+.5*cos(q.x*TAU/3.9),2.))*(1.-uDark)*(1.-open*.7);}
    float ed=max(min(q.x,F.x-q.x),0.);c*=1.-.35*exp(-ed*1.4)*step(.5,E.y);
    e+=c;alb=vec3(0);
  }else if(ty<3.5){alb*=.75+.5*nz.r;                                              /* stone, metal */
  }else if(ty<5.5){vec2 s=abs(fract(q/1.5)-.5);alb*=(.7+.6*nz.r)*(1.-.45*smoothstep(.485,.497,max(s.x,s.y)));   /* pavement */
  }else if(ty<6.5){float b=abs(fract(atan(n.z,n.x)*3.8)-.5);alb*=(.6+.8*nz.b)*(1.-.5*smoothstep(.40,.48,b));alb*=1.-.6*smoothstep(.06,.02,abs(fract(q.y*1.1)-.5));      /* a wooden tank with its hoops */
  }else alb=mix(vec3(.95,.24,.04),vec3(.75,.72,.68),step(.5,fract((q.y-.2)*.62)))*(.7+.4*nz.r);                 /* the striped chimney over a steam pipe */
  o=vec4(air(alb*L+e,P),1.);}`;

/* ---- screens: ribbons that may run round a corner ---- */
const V_SCR=`layout(location=0)in vec4 a;                    /* column 0..11, up 0..1, back 0..1, 0 picture / 1 casing */
layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;layout(location=3)in vec4 iC;       /* start and direction; straight, radius, second straight, group; foot, height, depth, number */
uniform vec4 uFold[18];uniform highp sampler2D uState;
out vec3 P,N;out vec2 q;out float k;flat out vec4 A,B,K,G,H;flat out vec2 Z;
void main(){vec2 e0=iA.zw,n0=vec2(-e0.y,e0.x),p,m;float L1=iB.x,r=iB.y,L2=iB.z,s;
  if(a.x<1.5){s=a.x>.5?L1:0.;p=iA.xy+e0*s;m=n0;}else if(r+L2<.01){s=L1;p=iA.xy+e0*s;m=n0;}else if(a.x<10.5){float t=(a.x-2.)/8.*1.5707963;m=n0*cos(t)+e0*sin(t);p=iA.xy+e0*L1-n0*r+m*r;s=L1+t*r;}
  else{m=e0;p=iA.xy+e0*(L1+r)-n0*(r+L2);s=L1+r*1.5707963+L2;}
  vec2 e=vec2(m.y,-m.x);p-=m*(a.z*iC.z);vec4 f=uFold[int(iB.w)];float y=iC.x+a.y*iC.y-f.w;
  P=vec3(p.x+f.x*y,y*f.z,p.y+f.y*y);
  vec3 w=vec3(m.x,0,m.y);if(a.w>1.5)w=vec3(0,a.w>2.5?1.:-1.,0);else if(a.w>.5)w=a.x<.5?vec3(-e.x,0,-e.y):vec3(e.x,0,e.y);
  N=normalize(w-vec3(0,1,0)*(f.x*w.x+(f.z-1.)*w.y+f.y*w.z)/max(f.z,.04));k=a.w>.5?1.:0.;
  Z=vec2(L1+r*1.5707963+L2,iC.y);q=vec2(s,a.y*iC.y);int i=int(iC.w);A=texelFetch(uState,ivec2(i,0),0);B=texelFetch(uState,ivec2(i,1),0);K=texelFetch(uState,ivec2(i,2),0);G=texelFetch(uState,ivec2(i,3),0);H=texelFetch(uState,ivec2(i,4),0);gl_Position=uVP*vec4(P,1.);}`;
const F_SCR=`in vec3 P,N;in vec2 q;in float k;flat in vec4 A,B,K,G,H;flat in vec2 Z;out vec4 o;
uniform sampler2DArray uPics,uCards;uniform sampler2D uTick;uniform vec3 uPal[36];uniform float uCount;
vec2 X,Y;                                                                         /* how fast the place on the screen (0..1) changes from pixel to pixel */
vec3 pics(vec4 r,vec2 t,float zoom){float a=Z.x/Z.y,n=r.y,ta,i;vec2 s=vec2(1);if(a>=1.){t.x*=n;s.x=n;i=floor(t.x);t.x-=i;ta=a/n;}else{t.y*=n;s.y=n;i=floor(t.y);t.y-=i;ta=a*n;}
  vec2 f=(ta>1.?vec2(1.,1./ta):vec2(ta,1.))*zoom;vec3 c=textureGrad(uPics,vec3((t-.5)*vec2(f.x,-f.y)+.5,mod(r.x+i*7.,uCount)),X*s*f,Y*s*f).rgb;
  if(n>1.5){float w=a>=1.?abs(t.x-.5)*Z.x/n:abs(t.y-.5)*Z.y/n,m=(a>=1.?Z.x:Z.y)/n*.5;c*=smoothstep(m,m-.12,w);}return c;}
/* one greeting: big letters on a picture printed in two colours, on drawn fireworks, or on moving graphics */
float burst(vec2 m,vec2 c,float R,float a,float n){vec2 d=m-c;float r=length(d)/R,g=1.-exp(-a*3.4),t=fract(atan(d.y,d.x)/TAU*n+.5)-.5,w=abs(t)*TAU/n*r;r+=.10*hash(floor(atan(d.y,d.x)/TAU*n+.5));
  return smoothstep(.022,.006,w)*smoothstep(g,g-.02,r)*smoothstep(g*g*.95-.12,g,r)*exp(-a*1.5);}
vec3 card(vec4 r,float lay,float pal,float pic,vec2 t){int p=int(pal)*3;vec3 a=uPal[p],b=uPal[p+1],c=uPal[p+2],o;float T=uEye.w,x=0.,w,ar=Z.x/Z.y;vec2 m=(t-.5)*Z,u=r.xy+vec2(t.x,1.-t.y)*r.zw,dx=X*r.zw,dy=Y*r.zw;bool ink=dot(c,vec3(.3,.6,.1))<.2;float mn=min(Z.x,Z.y);
  if(pic>=0.){vec2 f=(ar>1.?vec2(1.,1./ar):vec2(ar,1.))*(.92-.06*sin(T*.3+H.y*6.));vec3 h=textureGrad(uPics,vec3((t-.5)*vec2(f.x,-f.y)+.5,pic),X*f,Y*f).rgb;float l=dot(h,vec3(.35,.5,.15));
    if(fract(H.y*37.)<.45&&!ink){o=h*h*.55+h*.16;if(c.g<.3)c=vec3(1.,.90,.72);}else o=ink?mix(a*.42,mix(a,b,.6)*1.25,smoothstep(.0,.45,l)):mix(a*.07,mix(a,b,l*1.2)*.95,smoothstep(.02,.62,l));}
  else if(pic<-1.5&&!ink){o=mix(a*.05,a*.20,smoothstep(.6,-.6,m.y/Z.y));for(float i=0.;i<3.;i++){float k=T*.55+i*.333+H.y*7.,g=fract(k),s=floor(k)+i*17.+H.y*90.;o+=mix(b,i<1.5?a:c,hash(s))*2.4*burst(m,(vec2(hash(s+1.),hash(s+2.)*.7+.15)-.5)*Z*.9,mn*(.45+.35*hash(s+3.)),g*1.6,26.);}}
  else{float st=mod(pal+floor(H.y*5.),4.);
    if(st<1.){x=fract((m.x+m.y*.6)/(Z.y*1.1)-T*.05);w=fwidth(m.x)/(Z.y)*2.;x=smoothstep(.5-w,.5+w,x)*smoothstep(1.,1.-w,x);}               /* broad slanting bands */
    else if(st<2.){x=fract(atan(m.y+Z.y*.7,m.x)/TAU*20.+T*.06);x=smoothstep(.46,.54,x)*smoothstep(1.,.92,x);}                          /* rays */
    else if(st<3.){float d=length(m-vec2(Z.x*.32,-Z.y*.3))/max(Z.x,Z.y)*4.;x=fract(d-T*.12);x=smoothstep(.45,.55,x)*smoothstep(1.,.9,x);} /* rings */
    else x=smoothstep(-.2,.2,m.y+sin(m.x/Z.y*2.6+T*.5)*Z.y*.16-Z.y*.05);
    o=mix(a,b,x)*(.70+.45*smoothstep(-.6,.6,m.y/Z.y));}
  float so=textureGrad(uCards,vec3(u,lay),dx*9.+vec2(.004),dy*9.+vec2(.004)).r,s=textureGrad(uCards,vec3(u-vec2(.004,.005)*r.zw*vec2(min(1.,Z.y/Z.x)*2.4,1.4),lay),dx,dy).r,l=textureGrad(uCards,vec3(u,lay),dx,dy).r;
  o*=1.-(ink?.10:.50)*so;o=mix(o,ink?mix(a,vec3(1),.5)*1.1:a*.10,s*(ink?.35:.75));
  float sw=exp(-pow((m.x-m.y*.5-(fract(T*.13+H.y)*3.-1.5)*Z.x)/(mn*.22),2.));
  return mix(o,c*(ink?1.:1.45),l)*(1.+sw*(.25+.5*l));}
/* running news: one line of light bulbs */
vec3 tick(vec4 r,vec2 t){float hh=r.y;vec2 u=vec2((t.x*Z.x)/Z.y*hh*32.+uEye.w*r.z,1.-t.y),c=vec2(0);float s=textureGrad(uTick,vec2(u.x/r.w,(u.y*.98+.01+r.x)*.5),X*vec2(Z.x/Z.y*hh*32./r.w,.5),Y*vec2(Z.x/Z.y*hh*32./r.w,.5)).r;
  return mix(vec3(.02,.012,.02),r.x>.5?vec3(1.,.96,.88):vec3(1.,.62,.12),s*1.2);}
vec3 show(float kind,vec4 r,float lay,float pal,float pic,vec2 t){return kind<.5?pics(r,t,.96-.05*sin(uEye.w*.35+H.y*6.)):kind<1.5?card(r,lay,pal,pic,t):tick(r,t);}
void main(){
  if(uMode.x>.5&&P.y<0.)discard;
  vec3 n=normalize(N),V=normalize(uEye.xyz-P);
  if(k>.5){o=vec4(air(vec3(.085,.085,.10)*light(P,n)*1.2,P),1.);return;}
  vec2 t=q/Z;X=dFdx(t);Y=dFdy(t);float p=K.z,sh=1.,a=1.;vec3 c;bool two=false;
  if(p>0.&&p<1.){
    if(K.w<.5){                                                                      /* a wall of tiles turning over, one diagonal after the other */
      vec2 nt=max(vec2(1.),floor(Z/clamp(min(Z.x,Z.y)/3.,1.3,3.6)+.5)),g=t*nt,i=floor(g),f=g-i-.5;float d=(i.x/nt.x+i.y/nt.y)*.28+hash(i+H.y*9.)*.08,x=clamp((p-d)/(1.-.64),0.,1.);x=x*x*(3.-2.*x);
      float co=cos(x*PI);two=co<0.;f.x/=max(abs(co),.02);a=smoothstep(.5,.47,abs(f.x));sh=.45+.55*abs(co)+1.3*pow(1.-abs(co),6.)*step(.001,x);t=(i+.5+vec2(clamp(f.x,-.5,.5),f.y))/nt;}
    else if(K.w<1.5){float x=p*p*(3.-2.*p),s=t.y+x;two=s>1.;t.y=fract(s);a=smoothstep(0.,.006,abs(s-1.));}                       /* pushed up */
    else{float x=p*p*(3.-2.*p),s=(t.x*Z.x+t.y*Z.y*.6)/(Z.x+Z.y*.6)-x*1.1+.05;two=s<0.;sh=1.+1.6*exp(-abs(s)*26.);}                       /* a slanting wipe */
  }else two=p>=1.;
  c=two?show(K.y,B,H.w,G.w,G.y,t):show(K.x,A,H.z,G.z,G.x,t);c*=a*sh;
  vec2 b=min(q,Z-q);float ed=min(b.x,b.y),w=fwidth(ed);c*=smoothstep(.10-w,.10+w,ed);
  if(uMode.x<.5){vec2 g=q/(K.x>1.5?.14:.105),wg=fwidth(g);float f=1.-smoothstep(.22,.55,max(wg.x,wg.y));if(f>0.){vec2 d=fract(g)-.5;c*=mix(1.,1.75*smoothstep(.62,.18,length(d)),f*.75);}
    vec2 m=abs(fract(q/vec2(1.92,1.92))-.5);c*=1.-.10*smoothstep(.49,.498,max(m.x,m.y))*(1.-smoothstep(.02,.06,w));}
  c*=.95+.10*hash(floor(q/1.92)+H.y*31.);float vd=max(dot(n,V),0.);c*=mix(.55,1.,smoothstep(0.,.45,vd));
  c=c*H.x*(.78+.44*fract(H.y*53.))+vec3(.03)*light(P,n)*.7;
  o=vec4(air(c,P),1.);}`;
/* what a screen throws on the wall around it, and into the air at its edge */
const V_HALO=`layout(location=0)in vec4 a;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;layout(location=3)in vec4 iC;uniform vec4 uFold[18];uniform highp sampler2D uState;out vec2 q;out vec3 P;flat out vec2 Z;flat out vec3 J;const float R=3.6;
void main(){vec2 e0=iA.zw,n0=vec2(-e0.y,e0.x),p,m;float L1=iB.x,r=iB.y,L2=iB.z,s;Z=vec2(L1+r*1.5707963+L2,iC.y);
  if(a.x<.5){s=-R;p=iA.xy-e0*R;m=n0;}else if(a.x<1.5||r+L2<.01){s=a.x>10.5?L1+R:L1;p=iA.xy+e0*s;m=n0;}else if(a.x<10.5){float t=(a.x-2.)/8.*1.5707963;m=n0*cos(t)+e0*sin(t);p=iA.xy+e0*L1-n0*r+m*r;s=L1+t*r;}else{m=e0;p=iA.xy+e0*(L1+r)-n0*(r+L2+R);s=Z.x+R;}
  p-=m*(iC.z-.12);float v=a.y*(iC.y+2.*R)-R,y=iC.x+v;vec4 f=uFold[int(iB.w)];y-=f.w;P=vec3(p.x+f.x*y,y*f.z,p.y+f.y*y);q=vec2(s,v);J=texelFetch(uState,ivec2(int(iC.w),5),0).rgb;gl_Position=uVP*vec4(P,1.);if(a.z>.5||a.w>.5||dot(J,J)<1e-6)gl_Position=vec4(2.,2.,2.,1.);}`;
const F_HALO=`in vec2 q;in vec3 P;flat in vec2 Z;flat in vec3 J;out vec4 o;void main(){if(P.y<.3)discard;vec2 d=max(max(-q,q-Z),0.);float l=length(d),f=smoothstep(3.6,0.,l);o=vec4(J*f*f*(.10+.30*exp(-l*1.3))*(.8+.4*texture(uNoise,q*.09).r),0.);}`;
/* the mirror drawn out into long soft streaks */
const F_BLUR=`in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 X;void main(){vec3 s=vec3(0);float w=0.;for(float i=-6.;i<6.5;i++){float k=exp(-i*i*.075);s+=min(texture(uTex,clamp(uv+X*i,.002,.998)).rgb,vec3(5.))*k;w+=k;}o=vec4(s/w,1.);}`;

/* ---- the street ---- */
const V_FLOOR=`layout(location=0)in vec2 a;out vec3 P;void main(){P=vec3(a.x,0.,a.y);gl_Position=uVP*vec4(P,1.);}`;
const F_FLOOR=`in vec3 P;out vec4 o;uniform sampler2D uMirror,uPage,uS1,uS2;uniform vec4 uLay;uniform vec4 uWalk;    /* uLay: how much of the page still lies there, -, mirror there, puddle waves */
float line(float x,float w,float f){return smoothstep(w+f,w-f,abs(x));}
void main(){
  vec3 v=uEye.xyz-P;float d=length(v);vec3 V=v/d;vec2 x=P.xz;
  vec4 a=texture(uNoise,x*.0117),b=texture(uNoise,x*.067),c=texture(uNoise,x*.43),c2=texture(uNoise,x.yx*.171+.3);
  float wet=smoothstep(.50,.60,a.r*.6+b.g*.4),nearer=smoothstep(90.,10.,d);
  vec2 gr=(c.ba-.5)*mix(1.,.06,wet)*nearer+(c2.ba-.5)*mix(.35,.05,wet)*nearer+(b.rg-.5)*mix(.0,.22,wet);
  float rd=rim(x),wv=0.;if(uBlow.w>.0){wv=exp(-abs(rd-uBlow.z)*.35)*sin((rd-uBlow.z)*2.2)*uBlow.w;gr+=normalize(x-vec2(0,-11.))*wv*.6;}
  /* paint: lanes, stop lines and the zebra crossings at both cross streets */
  float f=max(fwidth(x.x),fwidth(x.y))*.7+.01,worn=smoothstep(.30,.55,c.b*.4+b.r*.6),pt=0.,z=P.z,ax=abs(P.x);
  float lane=min(abs(ax-3.6),min(abs(ax-10.8),abs(ax-14.4)));bool cross1=z<-34.&&z>-47.,cross2=z<-94.&&z>-107.;
  if(!cross1&&!cross2&&ax<20.){pt=max(line(lane,.09,f)*step(.42,fract(z/9.)),line(ax-7.2,.10,f));}
  if((z<-31.&&z>-34.5)||(z<-46.&&z>-49.5)||(z<-91.&&z>-94.5)||(z<-106.&&z>-109.5))pt=line(fract(P.x/1.3)-.5,.24,f/1.3)*step(ax,28.);
  if((z<-29.3&&z>-29.9)||(z<-51.&&z>-51.6))pt=step(ax,28.);
  vec3 alb=vec3(.082,.080,.088)*(.55+.9*b.r)*mix(1.,.45,wet)*(.55+.9*c.b);alb*=1.-.4*smoothstep(.02,.0,abs(a.b-.5))*(1.-wet);alb=mix(alb,vec3(.80,.77,.72),pt*worn*.85);
  vec3 L=light(P,normalize(vec3(gr.x*.4,1.,gr.y*.4)));L*=1.-uLay.y*exp(-max(rd,0.)*mix(.12,.5,uLay.y));vec3 col=alb*L;
  /* what it mirrors: nearly sharp in the puddles, drawn out into long streaks on the rough asphalt */
  float cv=clamp(V.y,0.,1.),F=mix(.035,mix(.60,1.,wet),pow(1.-cv,mix(4.2,5.,wet)));vec2 uv=gl_FragCoord.xy/uView.yz,j=vec2(gr.x*.022,gr.y*.030);vec3 r;
  if(uLay.z>0.){vec3 s0=min(texture(uMirror,clamp(uv+j*.6,.003,.997)).rgb,vec3(6.)),s1=texture(uS1,clamp(uv+j,.004,.996)).rgb,s2=texture(uS2,clamp(uv+j*1.4,.01,.99)).rgb;
    r=mix(s1*.42+s2*.62,s0*.75+s1*.25,wet*.85);r*=mix(1.,.35+1.3*smoothstep(.3,.75,c.b),nearer*(1.-wet)*.85);}
  vec3 soft=glow(P,normalize(vec3(gr.x,.5,.8)))*.9+nightSky(vec3(0,.3,-1));r=mix(soft,r,uLay.z);
  col+=r*F*(1.-.8*pt*worn)*(.65+.7*b.g);
  if(uBlow.w>0.)col+=ring(rd)*(.25+.6*b.r+.5*c.b)*max(1.+wv*.45,0.);
  /* the page, lying in the asphalt as light: it ripples, comes apart and sinks in */
  if(uLay.x>0.){float u=uBlow.y;vec2 w=x+(b.rg-.5)*u*u*2.6+(texture(uNoise,x*.19).gr-.5)*u*.9+(c2.ba-.5)*u*.10+vec2(0.,sin(x.x*.7+u*5.)*.16*u);vec2 t=vec2(w.x/uBlow.x*.5+.5,1.+w.y/22.);
    vec2 in2=smoothstep(vec2(-.004),vec2(.004),t)*smoothstep(vec2(1.004),vec2(.996),t);float th=u*.62-.22,ds=smoothstep(th-.10,th+.12,mix(b.g,a.g,.4)*.9+c.b*.18);
    vec3 pg=textureLod(uPage,vec2(t.x,1.-t.y).xy*vec2(1.,1.)+vec2(0.),u*3.1).rgb;float edge=ds*(1.-ds)*4.;
    pg=min(pg,vec3(.80))*(1.+edge*1.2)*mix(1.,.72+.45*smoothstep(.2,.8,c.b),nearer)*(.55+.8*b.r)*mix(1.,.8,wet);float gl=in2.x*in2.y*ds*uLay.x;col=col*(1.-.55*gl*exp(-u*1.5))+pg*pg*(.06+1.5*exp(-u*1.7))*(.55+.75*smoothstep(.35,.65,b.g))*gl;}
  o=vec4(air(col,P),1.);}`;

/* ---- the night sky ---- */
const V_SKY=`out vec3 D;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;D=transpose(mat3(uV))*vec3(p.x/uP[0][0],p.y/uP[1][1],-1.);gl_Position=vec4(p,1.,1.);}`;
const F_SKY=`in vec3 D;out vec4 o;uniform float uBeam;void main(){vec3 d=normalize(D);vec3 c=nightSky(d);float m2=0.;
  if(d.y>.015&&uMode.x<.5){vec2 q=d.xz/(d.y+.10)*.16+vec2(uEye.w*.0016,0.)+uEye.xz*1e-4;float n=texture(uNoise,q).r*.6+texture(uNoise,q*2.3+.3).g*.3+texture(uNoise,q*6.1).r*.12,m=smoothstep(.42,.78,n)*smoothstep(.015,.16,d.y);m2=m;
    vec3 l=vec3(.036,.016,.046)*exp(-d.y*2.2)+vec3(.003,.003,.010);for(int i=0;i<6;i++){vec3 e=uLP[i].xyz-uEye.xyz;l+=uLC[i].rgb*(.0035+.012*pow(max(dot(normalize(e),d),0.),10.));}c+=l*m*(1.+smoothstep(.55,.9,n));}
  vec3 h=normalize(vec3(d.x,0.,d.z));if(uEye.y<120.&&uMode.x<.5){float t=min(150.,34./max(abs(h.x),.05));vec3 s=glowAll(uEye.xyz+d*t*.25)+glowAll(uEye.xyz+d*t*.7);c+=s*t*.00055*exp(-max(d.y,0.)*1.5)*smoothstep(120.,40.,uEye.y);}
  /* searchlights far behind the roofs */
  if(uMode.x<.5&&uBeam>0.&&d.y>0.){vec3 g=vec3(0);for(float i=0.;i<(uMode.z>1.5?4.:2.);i++){vec3 O=vec3(-95.+i*62.+sin(i*9.)*14.,30.,-210.-20.*mod(i,2.)),B=normalize(vec3(.42*sin(uEye.w*(.23+.05*i)+i*2.1),1.,.30*sin(uEye.w*.19+i*1.3)));vec3 w=O-uEye.xyz;float b=dot(d,B),e=dot(d,w),f=dot(B,w),q=1.-b*b,s=(b*e-f)/q,t=(e-b*f)/q;
      if(s>0.&&t>0.){float l=length(w+B*s-d*t),r=.9+s*.016;g+=(i<.5?vec3(.50,.40,1.):i<1.5?vec3(.85,.85,1.):i<2.5?vec3(.35,.65,1.):vec3(.75,.45,1.))*exp(-l*l/(r*r))*exp(-s*.0065)*(1.+2.*m2);}}c+=g*uBeam*.075;}
  o=vec4(c,1.);}`;

/* ---- dust from the slam, steam from the ground ---- */
const V_PUFF=`layout(location=0)in vec2 a;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;      /* place on the edge, direction; speed, size, seed, kind */
uniform vec4 uBlow2;out vec2 u;out float al,sd,kd;out vec3 P;
void main(){float e=uBlow2.y,s=iB.y;vec3 c;u=a;sd=iB.z;kd=iB.w;
  if(iB.w<.5){float g=1.-exp(-2.1*e);c=vec3(iA.x*uBlow2.x,0.,iA.y)+vec3(iA.z,0.,iA.w)*iB.x*g/2.1;s*=.35+1.25*g;c.y=s*.42+e*.9*fract(sd*7.);al=.46*exp(-1.8*e)*smoothstep(0.,.16,e)*step(0.,e);}
  else{c=vec3(iA.x,0.,iA.y);al=.30;s=1.;}
  vec3 r=vec3(uV[0][0],uV[1][0],uV[2][0]),t=vec3(uV[0][1],uV[1][1],uV[2][1]);
  if(iB.w<.5)P=c+(r*a.x+t*a.y)*s;else{vec3 f=normalize(vec3(r.x,0,r.z));P=c+f*a.x*iB.y*.5+vec3(0,1.6+(a.y*.5+.5)*iB.x,0);}
  gl_Position=uVP*vec4(P,1.);if(al<=.002)gl_Position=vec4(2.,2.,2.,1.);}`;
const F_PUFF=`in vec2 u;in float al,sd,kd;in vec3 P;out vec4 o;void main(){float m,T=uEye.w;
  if(kd<.5){float n=texture(uNoise,u*.16+sd+T*.03).r*.65+texture(uNoise,u*.41-sd-T*.05).g*.35;m=smoothstep(1.,.15,length(u)+(.5-n)*1.1);m*=smoothstep(-.05,.9,P.y)*smoothstep(1.,.62,length(u));}
  else{float y=u.y*.5+.5,x=u.x/(.10+.9*pow(y,.75));x+=(texture(uNoise,vec2(sd,y*.35-T*.10)).r-.5)*1.5*y+y*y*.35;float n=texture(uNoise,vec2(u.x*.12+sd,y*.42-T*.16)).r*.6+texture(uNoise,vec2(u.x*.3-sd,y*.9-T*.30)).g*.4;
    m=smoothstep(1.,.1,abs(x)+(.52-n)*1.7)*smoothstep(1.,.35,y)*smoothstep(0.,.03,y);}
  float a=m*al;if(a<.003)discard;vec3 L=glowAll(P)*.85+lamps(P,vec3(0,1,0),1.)*.8+uAmb.rgb*.3+leaf(P,vec3(0,-1,0))*.8+(uBlow.w>0.?ring(rim(P.xz)*.8+P.y)*.5:vec3(0));
  o=vec4(L*a,a);}`;

/* ================= the part ================= */
(NY.crossParts=NY.crossParts||{}).square=function(R){
  const gl=R.gl,{clamp,mix,smooth}=R,tall=smooth(1.15,.62,R.A),lite=R.small,rnd=R.rng(27),lin=R.lin;
  let P={},M={},X={},end=false,pageTex=null,pageCol=[.5,.25,.5];
  const boxes=[],cyls=[],scr=[],emit=[],fold=new Float32Array(72);
  let HW=11*R.A;                                                /* half the width of the page: it follows the window until the page is down */
  R.skyGLSL=SKY;R.glowGLSL='precision highp sampler3D;\n'+GLOW;R.glowBind=(u,unit)=>{if(X.glow)R.bind(u,unit,X.glow,gl.TEXTURE_3D)};
  R.sideL=[];R.sideR=[];for(let i=0;i<8;i++){R.sideL.push([0,0,0]);R.sideR.push([0,0,0])}

  /* ---------- the plan ---------- */
  const L=(a,b)=>mix(a,b,tall),blocks=[];
  const STONE=[[.225,.225,.250],[.200,.165,.170],[.170,.185,.215],[.260,.255,.270],[.140,.135,.160]],GLASS=[.055,.062,.078];
  function box(cx,cz,ax,az,la,lb,h,y,ty,g,c,o){o=o||{};boxes.push([cx,cz,ax,az, la,lb,h,y, ty,o.cw||3,o.ch||3.6,g, c[0],c[1],c[2],o.lit||0, o.seed===undefined?rnd()*50:o.seed,o.k||0,o.up||0,0])}
  /* a building stands on its corner nearest to us and to the street; a runs away from us along the street, b away from the street */
  function tower(side,x,z,yaw,la,lb,h,g,ty,c,o){const y=yaw*PI/180,a=[-side*sin(y),-cos(y)],b=[side*cos(y),-sin(y)],q={side,x,z,a,b,la,lb,h,g};o=o||{};
    const at=(u,v)=>[x+a[0]*u+b[0]*v,z+a[1]*u+b[1]*v];q.at=at;const m=at(la/2,lb/2);o.seed=rnd()*50;q.seed=o.seed;
    box(m[0],m[1],a[0],a[1],la,lb,h,0,ty,g,c,Object.assign({k:1},o));
    if(o.cornice!==false){box(m[0],m[1],a[0],a[1],la+1.5,lb+1.5,1.5,h-1.5,9,g,c.map(v=>v*1.15));box(m[0],m[1],a[0],a[1],la+.5,lb+.5,.35,h-4.6,3,g,c.map(v=>v*1.2))}
    if(o.back){const s=o.back;const n=at(s[0]+s[2]/2,s[1]+s[3]/2);const gg=o.backg||g;box(n[0],n[1],a[0],a[1],s[2],s[3],s[4],h,s[5]===undefined?ty:s[5],gg,s[6]||c,Object.assign({},o,{k:0,up:.45+rnd()*.5}));box(n[0],n[1],a[0],a[1],s[2]+1.2,s[3]+1.2,1.2,h+s[4]-1.2,9,gg,c.map(v=>v*1.15))}
    roof(q,o.back);blocks.push(q);return q}
  function roof(q,back){const n=lite?3:8,P=(u,v,la,lb,h,y,c)=>{const p=q.at(u,v);box(p[0],p[1],q.a[0],q.a[1],la,lb,h,y,3,q.g,c)};const K=[.20,.20,.215];[[q.la/2,.2,q.la,.4],[q.la/2,q.lb-.2,q.la,.4],[.2,q.lb/2,.4,q.lb],[q.la-.2,q.lb/2,.4,q.lb]].forEach(v=>P(v[0],v[1],v[2],v[3],.9,q.h,K));
    for(let i=0;i<(lite?2:6);i++){const p=q.at(2+rnd()*(q.la-4),2+rnd()*(q.lb-4)),w=.45+rnd()*.5;cyls.push([p[0],p[1],1,0,w,w,.7+rnd()*.9,q.h,3,3,3,q.g,.26,.265,.28,0,rnd()*50,0,0,0])}
    if(!lite&&q.h>38&&abs(q.x)<40){const R1=(u0,v0,u1,v1)=>{const n=max(1,Math.round(hypot(u1-u0,v1-v0)/2.4)),m=q.at((u0+u1)/2,(v0+v1)/2),L=hypot(u1-u0,v1-v0),along=abs(u1-u0)>.01,A=along?q.a:q.b;[.55,1.1].forEach(y=>box(m[0],m[1],A[0],A[1],L,.05,.05,q.h+.9+y,3,q.g,[.30,.30,.32]));for(let i=0;i<=n;i++){const p=q.at(mix(u0,u1,i/n),mix(v0,v1,i/n));box(p[0],p[1],1,0,.05,.05,1.15,q.h+.9,3,q.g,[.30,.30,.32])}};R1(.3,.3,q.la-.3,.3);R1(.3,.3,.3,min(q.lb,24))}
    /* the stair head, and ducts running over the roof */
    P(q.la*.7,q.lb*.35,4,3,2.9,q.h,[.17,.17,.185]);if(!lite){P(q.la*.45,q.lb*.6,.7,q.lb*.5,.6,q.h+.4,[.25,.26,.28]);P(q.la*.3,q.lb*.42,q.la*.4,.6,.6,q.h+.4,[.25,.26,.28])}
    for(let i=0;i<n;i++){const w=1.6+rnd()*3.4,d=1.6+rnd()*3,p=q.at(2.5+rnd()*(q.la-5),2.5+rnd()*(q.lb-5));box(p[0],p[1],q.a[0],q.a[1],w,d,1.2+rnd()*1.5,q.h+.25,8,q.g,[.23,.235,.25])}}
  function tank(q,u,v,y){const p=q.at(u,v);y=y||q.h;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(s=>box(p[0]+s[0]*1.2,p[1]+s[1]*1.2,1,0,.22,.22,2.6,y,3,q.g,[.10,.10,.11]));
    box(p[0],p[1],1,0,3.6,3.6,.25,y+2.4,3,q.g,[.12,.10,.09]);cyls.push([p[0],p[1],1,0, 4.2,4.2,4.2,y+2.6, 6,3,3,q.g, .23,.14,.085,0, rnd()*50,0,0,0])}
  /* ---- screens ---- */
  const lay=(s,o)=>Object.assign({p:s.p,e:s.e,L1:s.L1,r:s.r||0,L2:s.L2||0,y:s.y,h:s.h,d:s.d||.8,g:s.g,kind:'show',air:s.air},o||{});
  function add(s){s.i=scr.length;s.W=s.L1+s.r*PI/2+s.L2;const n=[-s.e[1],s.e[0]],m=[s.p[0]+s.e[0]*s.L1/2,s.p[1]+s.e[1]*s.L1/2];s.c=[m[0],s.y+s.h/2,m[1]];s.n=n;
    emit.push({i:s.i,c:s.c,n:[n[0],0,n[1]],a:(s.L1+s.r)*s.h});
    if(s.L2>0){const c=[s.p[0]+s.e[0]*(s.L1+s.r)-n[0]*(s.r+s.L2/2),s.y+s.h/2,s.p[1]+s.e[1]*(s.L1+s.r)-n[1]*(s.r+s.L2/2)];emit.push({i:s.i,c:c,n:[s.e[0],0,s.e[1]],a:(s.L2+s.r)*s.h})}
    s.dist=hypot(s.c[0],s.c[2]-9);scr.push(s);return s}
  const inn=(q,u,y,w,h,o)=>{const d=(o&&o.d)||.8,n=[-q.b[0],-q.b[1]],p=q.side<0?q.at(u,-d):q.at(u+w,-d);return add(lay({p:p,e:q.side<0?q.a:[-q.a[0],-q.a[1]],L1:w,y:y,h:h,d:d,g:q.g},o))};
  const fro=(q,v,y,w,h,o)=>{const d=(o&&o.d)||.8,p=q.side<0?q.at(-d,v+w):q.at(-d,v);return add(lay({p:p,e:q.side<0?[-q.b[0],-q.b[1]]:q.b,L1:w,y:y,h:h,d:d,g:q.g},o))};
  const bend=(q,y,h,wi,wf,r,o)=>{const d=(o&&o.d)||1.1,left=q.side<0,p=left?q.at(-d,wf):q.at(wi,-d);return add(lay({p:p,e:left?[-q.b[0],-q.b[1]]:[-q.a[0],-q.a[1]],L1:(left?wf:wi)+d-r,r:r,L2:(left?wi:wf)+d-r,y:y,h:h,d:d,g:q.g},o))};
  /* a blade sticks out over the pavement and faces us */
  const blade=(q,u,y,w,h,o)=>{const p=q.side<0?q.at(u,-.6):q.at(u,-.6-w);return add(lay({p:p,e:q.side<0?[-q.b[0],-q.b[1]]:q.b,L1:w,y:y,h:h,d:.9,g:q.g,air:1},o))};
  /* fill a piece of wall with signs of all sizes */
  function crowd(f,q,u,y,w,h,s,o){if(w>s*1.9&&w>=h*.8){const k=w*(.34+rnd()*.32);crowd(f,q,u,y,k-.3,h,s,o);crowd(f,q,u+k+.3,y,w-k-.3,h,s,o)}
    else if(h>s*1.25){const k=h*(.36+rnd()*.28);crowd(f,q,u,y,w,k-.3,s,o);crowd(f,q,u,y+k+.3,w,h-k-.3,s,o)}
    else if(w>1.6&&h>1.2&&rnd()>.10)f(q,u,y,w,h,Object.assign({d:.35+rnd()*.7,small:true},o))}

  function plan(){const up=tall>.5;
    /* first blocks, half out of the picture: they close the frame */
    const l1=tower(-1,L(-33,-27),-10,1.5,25,60,24,0,0,STONE[1],{cw:1.95,ch:3.3,lit:.50}),r1=tower(1,L(33,27),-10,1.5,25,60,30,1,2,STONE[3],{cw:1.8,ch:3.4,lit:.46});
    inn(l1,3,10,20,11,{first:45});crowd(inn,l1,1,5.6,23,3.6,5);inn(r1,2,9.5,21,16,{first:12});crowd(inn,r1,1,5.6,23,3.2,5);inn(l1,1,22.3,23,1.4,{kind:'tick',row:0,speed:.9});
    /* second blocks: the big ones */
    const l2=tower(-1,L(-31.5,-26),-45.5,L(7,1.5),29,40,43,2,0,STONE[0],{cw:2.05,ch:3.35,lit:.50,back:[4,9,20,24,17,0],backg:4}),r2=tower(1,L(30,25.6),-45.5,L(8,1.5),29,40,40,3,1,GLASS,{cw:1.6,ch:3.9,lit:.44,cornice:false});
    bend(l2,9.5,13,19,9,2.6,{first:18,pal0:5,hero:1,lang:['en','ar','fr']});inn(l2,1,24.2,18,8.4);inn(l2,21.5,9.5,6.4,23);fro(l2,1,24.2,9,14);crowd(inn,l2,.5,5.4,28,3.5,5.4);
    if(!up)blade(l2,28.4,17,3.6,20);inn(l2,1,33.6,26,1.7,{kind:'tick',row:1,speed:-1});
    bend(r2,8.6,17.5,22,11,3.4,{first:31,pal0:11,hero:1,lang:['zh','es','en']});inn(r2,2,28,17,9.5);blade(r2,21,28,4,17);inn(r2,24.2,9,4.6,17);crowd(inn,r2,.5,5.2,28,2.8,5);fro(r2,1.5,28,8,8);
    /* the far side of the second blocks steps in: on an upright phone these walls face us, on a wide screen we see their sides */
    const l3=tower(-1,L(-24.5,-15.5),-77,L(7,2),18,46,31,6,2,STONE[2],{cw:1.7,ch:3.5,lit:.46}),r3=tower(1,L(24,16),-77,L(8,2),18,46,35,7,0,STONE[4],{cw:1.9,ch:3.3,lit:.52});
    if(up){fro(l3,.5,8,9.8,14.8,{hero:1,lang:['zh','en','es']});inn(l3,.8,8,15.6,14.8);fro(l3,.8,23.6,9.4,6.4);inn(l3,1,23.6,13,6);fro(l3,10.9,9,10,19);fro(r3,.6,7.6,5,25);fro(r3,6.2,7.6,11.4,12);fro(r3,6.2,20.4,11.4,8.2);fro(r3,6.2,29.4,11.4,1.5,{kind:'tick',row:0,speed:1.1});fro(r3,20,9,9,22)}
    else{fro(l3,.4,8,5,20);inn(l3,.8,8,15.6,12.5,{hero:1});inn(l3,.8,21.2,9,8.2);inn(l3,10.4,21.2,6,8.2);fro(r3,.4,8,4.4,24);blade(r3,17,14,3.4,19)}
    inn(r3,.8,8,15.6,13);inn(r3,.8,22.2,15.6,8);crowd(fro,l3,.5,4.6,14,2.7,4.4);crowd(inn,l3,.5,4.6,16.5,2.7,4.4);crowd(fro,r3,.5,4.4,20,2.6,4.4);crowd(inn,r3,.5,4.4,16.5,2.7,4.4);
    /* the third blocks, left and right of the narrow tower */
    const l4=tower(-1,L(-16.5,-14.5),-106,3,32,44,54,8,1,GLASS,{cw:1.5,ch:3.8,lit:.52,cornice:false}),r4=tower(1,L(16,14),-106,3,32,44,47,9,0,STONE[3],{cw:2,ch:3.3,lit:.50,back:[4,5,22,26,16,2],backg:5});
    fro(l4,.7,9,7.4,15.5,{hero:1});fro(l4,.7,25.4,7.4,9);fro(l4,.7,35.2,7.4,14.5);fro(l4,8.8,9,12,34);inn(l4,.8,9,16,15);inn(l4,.8,25.4,16,10);crowd(fro,l4,.5,4.6,14,3.6,4.6);
    fro(r4,.7,8.5,7.2,11.5);fro(r4,.7,20.8,7.2,17,{hero:1});fro(r4,.7,38.6,7.2,6);fro(r4,8.6,8.5,12,20);fro(r4,8.6,30,12,14);inn(r4,1,9,18,14);inn(r4,1,24.5,18,9);crowd(fro,r4,.5,4.4,13,3.4,4.6);
    /* flat roofs from which something may be fired: left near, left far, middle, right far, right near */
    R.roofs=[[...l2.at(4,4),43],[...l4.at(5,6),54],[0,-102,60.2],[...r4.at(2.5,9),47],[...r2.at(5,6),40]].map(a=>[a[0],a[2],a[1]]);
    /* the narrow tower in the middle: one screen above the other */
    const c=tower(1,-7.6,-98,0,15,15.2,56,10,2,STONE[2],{cw:1.7,ch:3.4,lit:.44});box(0,-105.5,1,0,10,10,4.2,56,2,10,[.20,.20,.22],{cw:1.25,ch:4.2,lit:.7,up:.6});box(0,-105.5,1,0,11,11,.9,59.6,9,10,[.24,.24,.26]);
    [[-3,-1.6,2.6,2,1.7],[2.6,1.8,2,3,1.3],[-1.2,3.2,3,1.4,1.1],[3.4,-3.2,1.4,1.4,2.2]].forEach(v=>box(v[0],-105.5+v[1],1,0,v[2],v[3],v[4],60.5,8,10,[.23,.235,.25]));
    box(0,-105.5,1,0,.8,.8,1.4,60.4,3,10,[.22,.22,.24]);box(0,-105.5,1,0,.24,.24,4,60.4,3,10,[.26,.26,.28]);box(0,-105.5,1,0,.11,.11,4,64.4,3,10,[.26,.26,.28]);[62.6,64.6,66.2].forEach((y,i)=>{box(0,-105.5,1,0,2.4-i*.6,.08,.08,y,3,10,[.26,.26,.28]);box(0,-105.5,1,0,.08,2.4-i*.6,.08,y+.3,3,10,[.26,.26,.28])});
    /* its roof has a kerb, ducts and a ladder: we fly over it */
    [[0,-98.4,15.6,.5],[0,-112.8,15.6,.5],[-7.5,-105.6,.5,14],[7.5,-105.6,.5,14]].forEach(v=>box(v[0],v[1],1,0,v[2],v[3],1,56,3,10,[.27,.27,.29]));[[-6.2,-101,1.2,5],[6.2,-108,1.1,6],[-6,-109.5,1.6,1.6],[6,-101,1.8,1.8]].forEach(v=>box(v[0],v[1],1,0,v[2],v[3],1.2,56,8,10,[.24,.245,.26]));
    [[12.6,9.6,'es','ar','it'],[22.8,7.4,'fr','ko'],[30.8,11.2,'en','zh','ja'],[42.6,5.2,'ru','de'],[48.4,6.6,'zh','en','es']].forEach((s,i)=>fro(c,.7,s[0],13.8,s[1],{d:1+.25*(i%2),hero:s.length>4?1:0,lang:s.slice(2),pal0:s[2]==='zh'?11:s[2]==='en'?4:undefined}));
    bend(c,9.1,2.4,14.4,14.6,.6,{kind:'tick',row:0,speed:1,d:1.7});inn(c,1,13,12.5,18);inn(c,1,32,12.5,15);fro(c,.8,4.4,13.6,4.2);
    {const p=c.at(14.4,16.3);add({p:c.at(-1.7+1.7,15.2+1.2),e:[0,-1],L1:13,r:0,L2:0,y:13,h:18,d:1.2,g:10,kind:'show'});add({p:c.at(0,16.4),e:[0,-1],L1:13,r:0,L2:0,y:32,h:15,d:1.2,g:10,kind:'show'})}
    /* second row, for the depth: windows, and a few high signs */
    [[-1,L(-56,-46),-62,24,26,62,11,1,GLASS],[1,L(58,48),-58,26,26,66,12,2,STONE[2]],[-1,L(-50,-41),-112,26,28,72,11,0,STONE[1]],[1,L(44,38),-118,22,30,70,12,1,GLASS],[-1,-84,-54,30,26,48,11,2,STONE[3]],[1,86,-50,34,30,54,12,0,STONE[0]],[-1,-86,-108,30,30,58,11,1,GLASS],[1,84,-108,30,34,50,12,2,STONE[4]],[-1,-112,-60,60,26,38,11,0,STONE[2]],[1,116,-60,60,26,44,12,1,GLASS]]
      .forEach(b=>{tower(b[0],b[1],b[2],b[0]*0,b[3],b[4],b[5],b[6],b[7],b[8],{k:0,cw:b[7]===1?1.5:1.95,ch:3.4,lit:.44+rnd()*.2,cornice:b[7]!==1})});
    tank(l2,2.5,3.5);tank(l3,6,8);tank(r3,5,6);tank(r3,10,17);tank(r4,2.6,2.6);tank(l1,16,8);
    /* pavements */
    blocks.forEach(q=>{const m=q.at(q.la/2,q.lb/2-2.4);box(m[0],m[1],q.a[0],q.a[1],q.la+ (q.g===10?6:3),q.lb+(q.g===10?6:4.8),.16,0,5,STILL,[.20,.195,.205])});
    /* street lamps, traffic lights */
    const post=(x,z,s)=>{box(x,z,1,0,.17,.17,8.6,0,3,FURN,[.10,.11,.12]);box(x+s*1.1,z,1,0,2.4,.12,.12,8.5,3,FURN,[.10,.11,.12]);box(x+s*2.3,z,1,0,.9,.36,.16,8.36,4,FURN,[1,.66,.34],{k:7})};
    [-14,-27,-52,-66,-81,-92].forEach((z,i)=>{const w=street(z)-4.2;if(w>9){post(-w,z,1);post(w,z-5,-1)}});
    const light=(x,z,s)=>{box(x,z,1,0,.2,.2,6.4,0,3,FURN,[.10,.10,.10]);box(x+s*2.6,z,1,0,5.2,.13,.13,6.2,3,FURN,[.10,.10,.10]);[[5,0],[2.6,0]].forEach(k=>{box(x+s*k[0],z,1,0,.42,.36,1.25,5.4,3,FURN,[.42,.30,.05]);box(x+s*k[0],z+.2,1,0,.24,.05,.24,5.5,4,FURN,[.05,1,.35],{k:4});
      box(x+s*k[0],z+.2,1,0,.22,.03,.22,6.2,4,FURN,[.35,.03,.02],{k:1})})};
    [[-1,-35],[1,-35],[-1,-95],[1,-95]].forEach(a=>{const w=street(a[1])-4;light(a[0]*w,a[1],-a[0])});
    /* signs standing on roofs */
    const roofSign=(q,v,w,h,o)=>{q=Object.assign({},q,{g:o.g});const y=q.h+2.2,sg=fro(q,v,y,w,h,Object.assign({d:.5,air:1},o));for(let i=0;i<=5;i++){const p=q.at(1.1,v+w*i/5);box(p[0],p[1],q.a[0],q.a[1],.16,.16,h+2,q.h,3,q.g,[.14,.14,.15]);const b=q.at(2.6,v+w*i/5);box(b[0],b[1],q.a[0],q.a[1],.14,.14,h*.6+1.6,q.h,3,q.g,[.14,.14,.15]);
        [0,.5,1].forEach(k=>{const m=q.at(1.85,v+w*i/5);box(m[0],m[1],q.a[0],q.a[1],1.6,.09,.09,q.h+.6+k*(h*.6),3,q.g,[.14,.14,.15])})}return sg};
    roofSign(r2,.8,up?9:15,7.4,{g:15,lang:['ja','th']});roofSign(l3,1,up?11:7,5.4,{g:16,lang:['pt','vi']});if(!up)roofSign(r3,.6,8,5.6,{g:17,lang:['sv','id']});
    const escape=(p0,e,n,y,fl,fh,g)=>{for(let i=0;i<fl;i++){const Y=y+i*fh,c=(u,o)=>[p0[0]+e[0]*u+n[0]*o,p0[1]+e[1]*u+n[1]*o],K=[.055,.055,.06];let p=c(2.2,.65);box(p[0],p[1],e[0],e[1],4.6,1.2,.10,Y,3,g,K);
        p=c(2.2,1.22);[.5,1.0].forEach(h=>box(p[0],p[1],e[0],e[1],4.6,.05,.05,Y+h,3,g,K));for(let k=0;k<5;k++){p=c(k*1.12-.02,1.22);box(p[0],p[1],e[0],e[1],.045,.045,1,Y,3,g,K)}
        for(let k=0;k<9;k++){const f=k/9;p=c(i%2?.6+f*3.2:3.8-f*3.2,.55);box(p[0],p[1],e[0],e[1],.42,.5,.06,Y+f*fh,3,g,K)}}};
    if(!lite){const f=l2.at(4,13);escape(f,[-l2.b[0],-l2.b[1]],[-l2.a[0],-l2.a[1]],45.2,4,3.35,4);}
    /* red lamps on the high roofs */
    blocks.forEach(q=>{if(q.h>50){const p=q.at(1,1);box(p[0],p[1],1,0,.17,.17,.2,q.h+1.6,4,q.g,[1,.05,.03],{k:15});box(p[0],p[1],1,0,.07,.07,1.6,q.h,3,q.g,[.2,.2,.2])}});
    box(0,-105.5,1,0,.17,.17,.2,68.4,4,10,[1,.05,.03],{k:16});
    CHIM.forEach(c=>cyls.push([c[0],c[1],1,0,.62,.62,2.5,0,7,3,3,STILL,.9,.3,.1,0,3,0,0,0]));
  }
  const CHIM=[[-11,-34],[12,-52],[-9,-74]].map(c=>[c[0]*L(1,.75),c[1]]);
  /* half the width of the free street */
  const WALL=[[10,L(33,27)],[-35.4,L(32.4,26.5)],[-45.5,L(30,25.6)],[-74,L(26,24.8)],[-76.5,L(24,15.5)],[-95,L(22,14.8)],[-104,L(17,14)],[-140,L(15,12.3)]];
  const street=z=>{const K=WALL;if(z>=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(z>=K[i][0])return mix(K[i-1][1],K[i][1],(z-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[K.length-1][1]};R.street=street;

  /* ---------- what is on the screens ---------- */
  const N=lite?(R.tier?20:14):40,PX=lite?256:384,AT=lite?1024:2048,avg=[],pal=[];
  const C=NY.C,PAL=[[C.red,'#FF6A2E',C.cream],[C.magenta,'#FF5AA5',C.cream],[C.gold,'#FF9A2E',C.night],[C.cyan,'#5BE0FF',C.night],[C.violet,'#5320E0',C.gold],[C.blue,'#1B3FE0',C.cream],['#0B6B4A',C.green,C.cream],['#15104A',C.magenta,C.gold],['#E8D9BC','#F0B878',C.red],['#2A1CA8',C.violet,C.gold],['#E0106A','#7A1BD0',C.gold],['#C4161C','#FF2E50',C.gold]].map(a=>a.map(lin));
  const palAvg=PAL.map(a=>[0,1,2].map(i=>a[0][i]*.42+a[1][i]*.36+a[2][i]*.22));
  const HOTP=[0,11,2,10,8,1,7,4],SYS=',"Noto Sans SC","Noto Sans","Microsoft YaHei","PingFang SC","Segoe UI","Nirmala UI","Leelawadee UI","Malgun Gothic",sans-serif',FONT='"Google Sans Flex"'+SYS,CJK='"Noto Sans SC","Noto Sans CJK SC","PingFang SC","Microsoft YaHei","Yu Gothic","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const SPLIT={zh:['新年','快乐'],ja:['明けまして','おめでとう'],th:['สวัสดี','ปีใหม่']},DEEP={hi:1,th:1,ar:1,fa:1,vi:1};
  const font=l=>/^(zh|ja|ko)$/.test(l)?CJK:FONT;
  /* the largest setting of a greeting in a w by h rectangle, in as many lines as it takes */
  const wide=new Map(),width=(x,t,l)=>{const k=l+t;let v=wide.get(k);if(v===undefined){x.font='900 100px '+font(l);v=x.measureText(t).width/100;wide.set(k,v)}return v};
  function type(x,g,w,h,caps){const own=SPLIT[g.l],glue=own?'':' ',W=own||(caps?g.t.toLocaleUpperCase(g.l):g.t).split(' ');let best={s:0};x.direction=/ar|fa/.test(g.l)?'rtl':'ltr';x.textAlign='center';x.textBaseline='alphabetic';x.font='900 100px '+font(g.l);
    if(w<h*.36){const ch=/zh|ja/.test(g.l)||g.l==='ko';                                /* a blade: signs under signs, or the line turned */
      if(ch){const T=[...g.t.replace(/ /g,'')],s=min(w*.86,h*.94/T.length);x.font='900 '+s+'px '+font(g.l);T.forEach((c,i)=>{const m=x.measureText(c);x.fillText(c,w/2,h/2+(i-(T.length-1)/2)*h*.94/T.length+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)});return}
      x.save();x.translate(w/2,h/2);x.rotate(PI/2);x.translate(-h/2,-w/2);type(x,g,h,w,caps);x.restore();return}
    const n=W.length,ww=W.map(t=>width(x,t,g.l));for(let b=0;b<1<<(n-1);b++){const l=[{t:W[0],w:ww[0]}];for(let i=1;i<n;i++)if(b>>(i-1)&1)l.push({t:W[i],w:ww[i]});else{const q=l[l.length-1];q.t+=glue+W[i];q.w+=(glue?.24:0)+ww[i]}
      const lh=DEEP[g.l]?1.28:caps?.92:1.02,mw=max(...l.map(q=>q.w)),s=min(w*.90/mw,h*.90/(lh*(l.length-1)+(DEEP[g.l]?1.05:.84)));if(s>best.s*1.02)best={s,l,lh}}
    x.font='900 '+best.s+'px '+font(g.l);best.l=best.l.map(q=>q.t);const m=best.l.map(t=>x.measureText(t)),k=best.l.length,H=best.s*best.lh*(k-1),up=m[0].actualBoundingBoxAscent,dn=m[k-1].actualBoundingBoxDescent;
    best.l.forEach((t,i)=>x.fillText(t,w/2,h/2-(H+up+dn)/2+up+i*best.s*best.lh))}

  const SHOTS=[1,12,18,31,60,45,6,25,57,30,20,46,13,3,2,17,26,41,10,47,29,8,55,28,9,42,34,24,53,36,11,59,43,33,5,39,54,22,48,40].slice(0,N);      /* the pictures used, the strongest first: small phones carry fewer */
  function schedule(){const dice=R.rng(21);                                          /* what each screen shows when: closed list, so any moment can be asked for */
    const G=NY.GREET,big=['zh','en','es','fr','ar','ru','ja','hi','pt','de','ko'].map(l=>G.findIndex(g=>g.l===l));let gi=0,hi=0,pi=0,ci=0;
    const cards=[];
    scr.forEach(s=>{s.seed=dice();if(s.kind==='tick'){s.pal=0;return}
      let fp=s.first===undefined?-1:SHOTS.indexOf(s.first);const a=s.W/s.h,pick=()=>({k:0,l:fp>=0?fp+(fp=-1)*0:(pi=(pi+7)%N),n:a>=1?max(1,Math.round(a/1.35)):max(1,Math.round(1/a/1.35)),p:0});
      const nc=s.lang?min(s.lang.length,lite?2:9):s.small?1:lite?1:s.hero?3:2;s.cards=[];for(let i=0;i<nc;i++){let g=s.lang?G.find(x=>x.l===s.lang[i%s.lang.length]):s.hero?G[big[hi++%big.length]]:G[(gi+=7)%G.length];if(a<.36&&/th|hi/.test(g.l))g=G[gi++%G.length];const c={k:1,g:g,s:s,caps:dice()<.45&&!/^(vi|el|pl|cs)$/.test(g.l)};s.cards.push(c);cards.push(c)}
      const far=clamp((s.dist-28)/88,0,1),tw=max(1.74+far*.95,LOCK[s.g][0]+.13)+dice()*.10,Lt=[Object.assign(pick(),{t:-9})];let t=tw,j=0,p=(s.i*5+3)%PAL.length;
      const greet=(q)=>{const z=j===0&&s.pal0!==undefined?.6:dice();if(q===undefined&&j===0&&s.pal0!==undefined)q=p=s.pal0;if(q===undefined)q=p=(p+5)%PAL.length;return Object.assign({},s.cards[j++%nc],{c:s.cards[(j-1)%nc],p:q,b:q===8?-1:z<.5?floor(dice()*N):z<.72?-2:-1})};
      Lt.push(Object.assign(greet(),{t:t,d:.62,w:0}));
      t+=s.hero?3.4:2.6+dice()*3;let pic=true;while(t<10.9){Lt.push(Object.assign(pic?pick():greet(),{t:t,d:.62,w:floor(dice()*3)}));pic=!pic;t+=(pic?3.6:2.4)+dice()*3}
      t=13.05+hypot(s.c[0]*.8,s.c[1]-40,(s.c[2]+62)*.6)/60*.42;Lt.push(Object.assign(greet(s.hero?[10,11,4][s.i%3]:HOTP[(s.i*3+1)%HOTP.length]),{t:t,d:.45,w:2}));t+=4+dice()*3;pic=true;
      while(t<25){Lt.push(Object.assign(pic?pick():greet(),{t:t,d:.8,w:1+floor(dice()*2)}));pic=!pic;t+=3.4+dice()*3}
      s.list=Lt});
    return cards}
  /* pack the greetings: every card has the shape of its screen */
  async function paint(cards){
    const F=doc.fonts;if(F&&F.load){for(let i=0;i<30&&![...F].some(f=>/Google Sans Flex/.test(f.family));i++)await R.nap(100);const t=NY.GREET.map(g=>g.t).join('');await Promise.race([Promise.all([F.load('900 40px "Google Sans Flex"',t),F.load('900 40px "Noto Sans SC"',NY.GREET[0].t+NY.GREET[4].t)]).catch(()=>{}),R.nap(4000)])}
    let tot=0;cards.forEach(c=>{const s=c.s;c.a=clamp(s.W/s.h,.12,9);c.q=pow(s.W*s.h/(s.dist*s.dist),.8)*(s.hero?1.5:1);tot+=c.q});
    const LAY=2,room=AT*AT*LAY*.80;cards.forEach(c=>{const A=clamp(c.q/tot*room,lite?1600:5200,lite?26e3:150e3);c.ph=min(AT*.45,Math.sqrt(A/c.a));c.pw=min(AT*.9,c.ph*c.a);c.ph=c.pw/c.a});
    const fit=k=>{const o=cards.slice().sort((a,b)=>b.ph-a.ph);let x=0,y=0,l=0,H=0;const sh=[];for(const c of o){const w=Math.ceil(c.pw*k),h=Math.ceil(c.ph*k);if(x+w+4>AT){y+=H+4;x=0;H=0}if(!H){H=h;if(y+H+4>AT){l++;y=0;if(l>=LAY)return null}sh.push({l,y,H:H,c:[]})}
      sh[sh.length-1].c.push(c);c.r=[x+2,w,h];c.y=y+2;c.lay=l;x+=w+4}return sh};
    let k=1,sh;while(!(sh=fit(k))&&k>.2)k*=.93;
    const t=X.cards=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,6,gl.R8,AT,AT,LAY);
    const cv=doc.createElement('canvas');cv.width=AT;{const x=cv.getContext('2d',{willReadFrequently:true});for(const g of NY.GREET){for(const w of g.t.split(' '))width(x,w,g.l);x.fillText(g.t,0,20);await R.nap(lite?20:4)}}
    for(const s of sh){cv.height=s.H+4;const x=cv.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,AT,s.H+4);x.fillStyle='#fff';
      for(const c of s.c){x.save();x.translate(c.r[0],2);x.beginPath();x.rect(0,0,c.r[1],c.r[2]);x.clip();type(x,c.g,c.r[1],c.r[2],c.caps);x.restore();c.uv=[c.r[0]/AT,(c.y)/AT,c.r[1]/AT,c.r[2]/AT];await R.nap(lite?34:4)}
      if(end)return;
      gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);store();const yy=min(s.y,AT-cv.height);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,yy,s.l,AT,cv.height,1,gl.RED,gl.UNSIGNED_BYTE,cv);await R.nap(4)}
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);filt(gl.TEXTURE_2D_ARRAY,gl.CLAMP_TO_EDGE);await R.nap(4);
    /* the running lines: greetings, and the sixty places */
    const TW=lite?2048:4096;cv.width=TW;cv.height=64;const tt=X.tick=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tt);gl.texStorage2D(gl.TEXTURE_2D,5,gl.R8,TW,64);
    const x=cv.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,TW,64);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='left';
    let row=0;for(const L of[NY.GREET.map(g=>g.t),NY.WORLD.filter((w,i)=>i%2===0&&w.at.length<11).map(w=>w.at)]){const y=row++*32,f='800 25px '+(y?'"PingFang SC","Microsoft YaHei",'+CJK:FONT),T=[];let w=0,k=0;x.font=f;
      for(const s of L){const m=x.measureText(s).width+44;if(w+m>TW)break;T.push([s,m]);w+=m;if(++k%5===0)await R.nap()}
      const g=(TW-w)/T.length;let u=0;for(const a of T){x.fillText(a[0],u,y+17);x.fillRect(u+a[1]+g/2-26,y+14,6,6);u+=a[1]+g;if(++k%5===0)await R.nap()}}
    if(end)return;
    store();gl.bindTexture(gl.TEXTURE_2D,tt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,64,gl.RED,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);filt(gl.TEXTURE_2D,gl.REPEAT);X.TW=TW}
  const store=()=>{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)};
  const filt=(k,w,min_)=>{gl.texParameteri(k,gl.TEXTURE_MIN_FILTER,min_||gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(k,gl.TEXTURE_MAG_FILTER,min_===gl.NEAREST?gl.NEAREST:gl.LINEAR);gl.texParameteri(k,gl.TEXTURE_WRAP_S,w);gl.texParameteri(k,gl.TEXTURE_WRAP_T,w);
    if(R.aniso&&!min_)gl.texParameterf(k,R.aniso.TEXTURE_MAX_ANISOTROPY_EXT,min(lite?4:8,gl.getParameter(R.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))};
  /* pictures of the last minute; each one's mean colour is the light it gives */
  async function photos(){
    const t=X.pics=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(PX))+1,gl.SRGB8_ALPHA8,PX,PX,N);
    const c=doc.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';
    const order=SHOTS;
    let turn=Promise.resolve();const one=async i=>{try{const n=order[i],r=await fetch('/2027/y60/s/'+(n<10?'0':'')+n+'.webp');if(!r.ok)throw 0;let b=await createImageBitmap(await r.blob(),{resizeWidth:PX,resizeHeight:PX,resizeQuality:'medium',premultiplyAlpha:'none'});if(b.width!==PX){const k=doc.createElement('canvas');k.width=k.height=PX;k.getContext('2d').drawImage(b,0,0,PX,PX);b.close();b=k}const last=turn;let go;turn=new Promise(r=>go=r);await last;await R.nap();setTimeout(go,0);
      if(end||gl.isContextLost())return;store();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,PX,PX,1,gl.RGBA,gl.UNSIGNED_BYTE,b);x.drawImage(b,0,0,4,4);if(b.close)b.close();const d=x.getImageData(0,0,4,4).data,m=[0,0,0];for(let k=0;k<64;k+=4)for(let j=0;j<3;j++)m[j]+=pow(d[k+j]/255,2.2)/16;avg[i]=m}catch(e){avg[i]=[.2,.05,.2]}};
    for(let i=0;i<N;i+=3){await Promise.all([i,i+1,i+2].filter(k=>k<N).map(one));await R.nap(2)}
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);filt(gl.TEXTURE_2D_ARRAY,gl.CLAMP_TO_EDGE)}

  /* ---------- meshes ---------- */
  async function noise(){                                              /* two soft noises and two fine ones, tiling: 256 x 256 */
    const S=256,d=new Uint8Array(S*S*4),r=R.rng(9);for(let ch=0;ch<4;ch++){const f=new Float32Array(S*S);let am=1,tot=0;for(let g=ch>1?32:4;g<=128;g*=2){await R.nap();const v=new Float32Array(g*g);for(let i=0;i<g*g;i++)v[i]=r();
      for(let y=0;y<S;y++){const b=y*g/S,j=floor(b),q=b-j,t=q*q*(3-2*q),j0=(j%g)*g,j1=((j+1)%g)*g;for(let x=0;x<S;x++){const a=x*g/S,i=floor(a),p=a-i,s=p*p*(3-2*p),i0=i%g,i1=(i+1)%g;f[y*S+x]+=am*((v[j0+i0]*(1-s)+v[j0+i1]*s)*(1-t)+(v[j1+i0]*(1-s)+v[j1+i1]*s)*t)}}tot+=am;am*=ch>1?.9:.55}
      let lo=9,hi=-9;for(let i=0;i<S*S;i++){lo=min(lo,f[i]);hi=max(hi,f[i])}await R.nap();for(let i=0;i<S*S;i++)d[i*4+ch]=(f[i]-lo)/(hi-lo)*255;await R.nap()}
    return R.texture(S,S,{linear:true,repeat:true},d)}
  function inst(rows,k,at){const o=[];for(let j=0;j<k;j++){const f=new Float32Array(rows.length*4);rows.forEach((r,i)=>{for(let c=0;c<4;c++)f[i*4+c]=r[j*4+c]});o.push([at+j,4,f,1])}return o}
  function cube(){const p=[],n=[],x=[];[[1,0],[-1,0],[0,1],[0,-1]].forEach(d=>{const b=p.length/3,e=[d[1],-d[0]];[[-1,0],[1,0],[1,1],[-1,1]].forEach(c=>{p.push(d[0]*.5+e[0]*c[0]*.5,c[1],d[1]*.5+e[1]*c[0]*.5);n.push(d[0],0,d[1])});x.push(b,b+1,b+2,b,b+2,b+3)});
    const b=p.length/3;[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].forEach(c=>{p.push(c[0],1,c[1]);n.push(0,1,0)});x.push(b,b+1,b+2,b,b+2,b+3);return{p,n,x}}
  function drum(){const p=[],n=[],x=[],K=14;for(let i=0;i<=K;i++){const a=i/K*2*PI,c=cos(a),s=sin(a);p.push(c*.5,0,s*.5,c*.5,1,s*.5);n.push(c,0,s,c,0,s);if(i<K){const b=i*2;x.push(b,b+1,b+2,b+2,b+1,b+3)}}
    for(let i=0;i<K;i++){const a=i/K*2*PI,e=(i+1)/K*2*PI,b=p.length/3;p.push(cos(a)*.56,1,sin(a)*.56,cos(e)*.56,1,sin(e)*.56,0,1.42,0);const m=(a+e)/2;for(let j=0;j<3;j++)n.push(cos(m)*.6,.45,sin(m)*.6);x.push(b,b+2,b+1)}return{p,n,x}}
  function meshes(){
    boxes.sort((a,b)=>hypot(a[0],a[1]-8)-hypot(b[0],b[1]-8));      /* near ones first: they hide the others before those are shaded */
    const bx=cube(),dr=drum(),U=a=>new Float32Array(a),I=a=>new Uint16Array(a);
    M.box=R.mesh({attributes:[[0,3,U(bx.p)],[1,3,U(bx.n)],...inst(boxes,5,2)],index:I(bx.x)});M.box.k=boxes.length;
    M.cyl=R.mesh({attributes:[[0,3,U(dr.p)],[1,3,U(dr.n)],...inst(cyls,5,2)],index:I(dr.x)});M.cyl.k=cyls.length;
    /* screen ribbon: front, underside, top, two ends */
    const a=[],x=[];const strip=(v0,o0,v1,o1,k)=>{const b=a.length/4;for(let c=0;c<=11;c++)a.push(c,v0,o0,k,c,v1,o1,k);for(let c=0;c<11;c++){const i=b+c*2;x.push(i,i+2,i+1,i+1,i+2,i+3)}};strip(0,0,1,0,0);strip(0,1,0,0,2);strip(1,0,1,1,3);
    [0,11].forEach(c=>{const b=a.length/4;a.push(c,0,0,1,c,1,0,1,c,1,1,1,c,0,1,1);x.push(b,b+1,b+2,b,b+2,b+3)});
    const rows=scr.map(s=>[s.p[0],s.p[1],s.e[0],s.e[1], s.L1,s.r,s.L2,s.g, s.y,s.h,s.d,s.i]);M.scr=R.mesh({attributes:[[0,4,U(a)],...inst(rows,3,1)],index:I(x)});M.scr.k=scr.length;
    M.floor=R.mesh({attributes:[[0,2,U([-141,60,141,60,141,-141,-141,-141])]],index:I([0,1,2,0,2,3])});
    /* the page: rows along its height, columns over its edges */
    const lf=[],li=[],rowsL=[[-1,1],[-1,.25]];for(let i=0;i<=36;i++)rowsL.push([i/36,0]);rowsL.push([2,.25],[2,1]);const cols=[[-1,1,1],[-1,1,.25],[-1,0,0],[1,0,0],[1,1,.25],[1,1,1]];
    rowsL.forEach(r=>cols.forEach(c=>lf.push(r[0],c[0],c[1],max(r[1],c[2]))));for(let r=0;r<rowsL.length-1;r++)for(let c=0;c<5;c++){const i=r*6+c;li.push(i,i+1,i+7,i,i+7,i+6)}
    M.leaf=R.mesh({attributes:[[0,4,U(lf)]],index:I(li)});
    /* dust along three edges of the page, and three plumes of steam */
    const pf=[],K=lite?26:60;for(let i=0;i<K;i++){const s=i/K*3+rnd()*.03,e=s%1;let px,pz,dx,dz;if(s<1){px=-1;pz=-22*e;dx=-1;dz=(rnd()-.5)*.6}else if(s<2){px=1;pz=-22*e;dx=1;dz=(rnd()-.5)*.6}else{px=e*2-1;pz=i%4===0?0:-22;dx=(rnd()-.5)*.8;dz=pz?-1:1}
      pf.push([px,pz,dx,dz,9+rnd()*16,(lite?2.2:2.6)+rnd()*2.6,rnd(),0])}
    CHIM.forEach((c,i)=>pf.push([c[0],c[1],0,0,11+i*2,7,i*.31+.1,1]));
    M.puff=R.mesh({attributes:[[0,2,U([-1,-1,1,-1,1,1,-1,1])],...inst(pf,2,1)],index:I([0,1,2,0,2,3])});M.puff.k=pf.length}

  /* ---------- the light of the screens ---------- */
  const NP=GX*GY*GZ,W=5;let wt=null,cur=null,sum=null,out=null,lastT=-1;
  async function weights(){
    /* lights that are never seen: the part of the square behind us */
    [[-31,14,8,1,0,260],[31,16,4,-1,0,300],[0,18,42,0,-1,420],[-30,12,30,.8,-.6,200],[30,12,30,-.8,-.6,200]].forEach((v,i)=>{const c=PAL[[1,3,7,4,5][i]];emit.push({i:-1-i,c:[v[0],v[1],v[2]],n:[v[3],0,v[4]],a:v[5],col:[0,1,2].map(k=>c[0][k]*.6+c[1][k]*.3)})});
    const E=emit.length;wt=[];for(let e=0;e<E;e++){if(e%6===5)await R.nap();const m=emit[e],w=new Float32Array(NP*W);let o=0;for(let b=0;b<W;b++)for(let k=0;k<GZ;k++)for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){
        const p=[X0+(X1-X0)*i/(GX-1),YT*j/(GY-1),Z0+(Z1-Z0)*k/(GZ-1)],d=[m.c[0]-p[0],m.c[1]-p[1],m.c[2]-p[2]],q=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],l=Math.sqrt(q)+1e-3,cs=max(0,-(m.n[0]*d[0]+m.n[2]*d[2])/l*.9+.1),f=m.a*cs/(PI*(q+m.a*.6));
        const r=b===0?d[0]/l:b===1?-d[0]/l:b===2?d[2]/l*-1:b===3?d[1]/l:1;w[o++]=f*(b===4?.5:max(0,b===2?(-r)*.85+.15:r*.85+.15))}wt.push(w)}
    cur=new Float32Array(E*3).fill(0);sum=new Float32Array(NP*W*4);out=new Float32Array(NP*W*4);
    X.glow=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,X.glow);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA16F,GX*W,GY,GZ);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_3D,a[0],a[1]))}
  const grid=new Float32Array(GX*W*GY*GZ*4);
  function shine(col,t){
    if(t<lastT-1e-6){cur.fill(0);sum.fill(0)}lastT=t;
    for(let e=0;e<emit.length;e++){const m=emit[e],c=m.i<0?m.col:col[m.i],p=m.i<0?X.on:1,r=c[0]*p,g=c[1]*p,b=c[2]*p,dr=r-cur[e*3],dg=g-cur[e*3+1],db=b-cur[e*3+2];if(abs(dr)+abs(dg)+abs(db)<.002)continue;cur[e*3]=r;cur[e*3+1]=g;cur[e*3+2]=b;const w=wt[e];for(let i=0,o=0;i<NP*W;i++,o+=4){const k=w[i];sum[o]+=dr*k;sum[o+1]+=dg*k;sum[o+2]+=db*k}}
    let s=0;for(let b=0;b<W;b++)for(let k=0;k<GZ;k++)for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const o=((k*GY+j)*GX*W+b*GX+i)*4;grid[o]=sum[s];grid[o+1]=sum[s+1];grid[o+2]=sum[s+2];s+=4}
    store();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,X.glow);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,GX*W,GY,GZ,gl.RGBA,gl.FLOAT,grid);
    const get=(b,x,y,z)=>{const f=[clamp((x-X0)/(X1-X0),0,1)*(GX-1),clamp(y/YT,0,1)*(GY-1),clamp((z-Z0)/(Z1-Z0),0,1)*(GZ-1)],i=min(GX-2,floor(f[0])),j=min(GY-2,floor(f[1])),k=min(GZ-2,floor(f[2])),v=[0,0,0];
      for(let c=0;c<8;c++){const u=c&1,w=c>>1&1,q=c>>2&1,g=(u?f[0]-i:1-f[0]+i)*(w?f[1]-j:1-f[1]+j)*(q?f[2]-k:1-f[2]+k),o=(((k+q)*GY+j+w)*GX*W+b*GX+i+u)*4;v[0]+=grid[o]*g;v[1]+=grid[o+1]*g;v[2]+=grid[o+2]*g}return v};
    for(let i=0;i<8;i++){const z=10-16*i;R.sideL[i]=get(1,0,2,z);R.sideR[i]=get(0,0,2,z)}
    const a=get(4,0,3,-22);R.amb=[.012+a[0]*.10,.010+a[1]*.10,.022+a[2]*.10]}

  /* ---------- moving parts ---------- */
  const tip=t=>PI/2*clamp((Math.cosh(3.1*t)-1)/(Math.cosh(3.1*1.11)-1),0,1);
  function folds(t){LOCK.forEach((k,i)=>{if(i===STILL){fold.set([0,0,1,0],i*4);return}const D=i===10?.80:i===FURN?.35:.74,u=t-k[0];let e=u<0?(.13*smooth(.1,1.1,t)+(1-.13*smooth(.1,1.1,t))*pow(clamp(1+u/D,0,1),2)):1+.080*exp(-8*u)*sin(14*u);
    const a=max(e,.02)*PI/2,c=cos(a)/hypot(k[1],k[2]),v=u-.03;fold.set([k[1]*c,k[2]*c,sin(a),RISE[i]?RISE[i]*(v<0?1:exp(-9*v)*cos(11*v)):0],i*4)})}
  /* the square holds its breath for the comet, wakes with the great shell, and stays behind the numerals */
  const LOW=.10,MID=.32,hold=t=>t<11.5?1:t<12.98?mix(1,LOW,smooth(11.5,12.05,t)):t<13.2?mix(LOW,1,smooth(12.98,13.05,t)):t<18?mix(1,MID,smooth(13.25,14,t)):mix(MID,1,smooth(18,19.5,t));      /* a tenth of the light looks like a third */
  const state=new Float32Array(128*6*4),colr=[];
  function screens(t){
    const n=128,hush=hold(t);X.on=smooth(.35,1.3,t)*hush;
    scr.forEach((s,i)=>{const k=LOCK[s.g][0],on=(.62*smooth(k-.72,k-.40,t)+.38*smooth(k-.03,k+.08,t)+.45*exp(-pow((t-k-.06)/.07,2)))*hush;let A,B,p=1,w=0;
      if(s.kind==='tick'){A=B={k:2,p:0};state.set([s.row*1,1,s.speed*46,X.TW],i*4);state.set([s.row*1,1,s.speed*46,X.TW],(n+i)*4);colr[i]=[.30*on,.17*on,.05*on]}
      else{const L=s.list;let j=L.length-1;while(j>0&&L[j].t>t)j--;B=L[j];A=j?L[j-1]:B;p=j?clamp((t-B.t)/B.d,0,1):1;w=B.w||0;
        [A,B].forEach((c,m)=>state.set(c.k?c.c.uv:[c.l,c.n,0,0],(m*n+i)*4));const mean=c=>c.k?palAvg[c.p].map(v=>v*(c.b===-1?1:.6)):avg[c.l]||[0,0,0],ca=mean(A),cb=mean(B),u=smooth(0,1,p)*1,g=on*1.25;colr[i]=[0,1,2].map(q=>mix(ca[q],cb[q],u)*g)}
      state.set([A.k,B.k,p,w],(2*n+i)*4);state.set([A.b===undefined?-1:A.b,B.b===undefined?-1:B.b,A.p,B.p],(3*n+i)*4);state.set([on*(s.kind==='tick'?2.6:2.3),s.seed,A.c?A.c.lay:0,B.c?B.c.lay:0],(4*n+i)*4);const c=colr[i],h=s.air?.5:1;state.set([c[0]*h,c[1]*h,c[2]*h,0],(5*n+i)*4)});
    store();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,X.state);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,n,6,gl.RGBA,gl.FLOAT,state);shine(colr,t)}

  const slam={u:-1,r:0,s:0},leafL=[0,11,0,0, 0,0,0,0];
  function common(u,t0){R.bind(u.uNoise,t0,X.noise);R.bind(u.uGlow,t0+1,X.glow,gl.TEXTURE_3D);if(u.uBlow)gl.uniform4f(u.uBlow,HW,slam.u,slam.r,slam.s);if(u.uLeaf)gl.uniform4fv(u.uLeaf,leafL);if(u.uFold)gl.uniform4fv(u.uFold,fold);if(u.uHush)gl.uniform1f(u.uHush,hold(R.t))}
  function things(few){
    let u=R.use(P.scr);common(u,0);R.bind(u.uState,2,X.state);R.bind(u.uPics,3,X.pics,gl.TEXTURE_2D_ARRAY);R.bind(u.uCards,4,X.cards,gl.TEXTURE_2D_ARRAY);R.bind(u.uTick,5,X.tick);gl.uniform3fv(u.uPal,X.pal);gl.uniform1f(u.uCount,N);
    gl.bindVertexArray(M.scr.v);gl.drawElementsInstanced(gl.TRIANGLES,M.scr.n,M.scr.type,0,M.scr.k);if(few)return;
    u=R.use(P.box);common(u,0);R.bind(u.uTick,2,X.tick);R.bind(u.uPics,3,X.pics,gl.TEXTURE_2D_ARRAY);gl.uniform1f(u.uTW,X.TW);gl.uniform1f(u.uNum,N);gl.uniform1f(u.uDark,1-smooth(.4,1.6,R.t));gl.bindVertexArray(M.box.v);gl.drawElementsInstanced(gl.TRIANGLES,M.box.n,M.box.type,0,M.box.k);
    gl.bindVertexArray(M.cyl.v);gl.drawElementsInstanced(gl.TRIANGLES,M.cyl.n,M.cyl.type,0,M.cyl.k)}
  function leafDraw(){const t=R.t;if(t>1.33||!pageTex)return;if(t>1.15)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);const u=R.use(P.leaf);common(u,0);R.bind(u.uPage,2,pageTex);const a=tip(t),v=clamp(a/(PI/2),0,1),e=t-1.15,rp=e>0?.05*exp(-7*e)*sin(e*38):0;
    gl.uniform4f(u.uTip,a,.30*pow(v,1.1)*(1-smooth(1.06,1.15,t)),rp,.84*smooth(1.15,1.25,t));gl.uniform1f(u.uW,HW);gl.uniform2f(u.uGo,smooth(.12,.8,t),1-.35*smooth(1.0,1.3,t));gl.bindVertexArray(M.leaf.v);gl.drawElements(gl.TRIANGLES,M.leaf.n,M.leaf.type,0);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
  function skyDraw(){const u=R.use(P.sky),t=R.t;common(u,0);gl.uniform1f(u.uBeam,smooth(1.9,4,t)*(1-smooth(11.2,11.9,t))+.6*smooth(16.2,18.5,t)*(1-smooth(20,22,t)));gl.depthMask(false);R.tri();gl.depthMask(true)}

  /* the mirror becomes streaks: twice drawn out, the second time a long way */
  function streaks(){if(!R.mirror)return;const w=max(8,R.W>>2),h=max(8,R.H>>3);if(!X.s1||X.s1.w!==w||X.s1.h!==h){[X.s1,X.s2].forEach(drop);X.s1=target(w,h);X.s2=target(w,h)}
    const u=R.use(P.blur);[[X.s1,R.mirror,1.9/(R.H>>1)],[X.s2,X.s1.t,1.75/h]].forEach(a=>{gl.bindFramebuffer(gl.FRAMEBUFFER,a[0].b);gl.viewport(0,0,w,h);R.bind(u.uTex,0,a[1]);gl.uniform2f(u.X,0,a[2]);R.tri()})}
  function target(w,h){const t=gl.createTexture(),b=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,b,w,h}}
  const drop=x=>{if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.b)}};

  return{
    mirrored(){streaks()},
    page(){const c=R.pageSource;if(!c||!c.width)return;if(pageTex)gl.deleteTexture(pageTex);pageTex=R.texture(c.width,c.height,{},c)},
    async build(){
      P={halo:R.program(V_HALO,SQ+F_HALO),blur:R.program(R.FULL,F_BLUR,'#version 300 es\nprecision highp float;precision highp int;\n'),sky:R.program(V_SKY,SQ+F_SKY),box:R.program(V_BOX,SQ+F_BOX),scr:R.program(V_SCR,SQ+F_SCR),leaf:R.program(V_LEAF,SQ+F_LEAF),floor:R.program(V_FLOOR,SQ+F_FLOOR),puff:R.program(V_PUFF,SQ+F_PUFF)};
      await R.nap(4);plan();await R.nap(4);const cards=schedule();await R.nap(4);meshes();await R.nap(4);X.noise=await noise();await R.nap(4);await weights();
      X.state=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,X.state);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,128,6);filt(gl.TEXTURE_2D,gl.CLAMP_TO_EDGE,gl.NEAREST);
      X.pal=new Float32Array(PAL.flat(2));await R.nap(4);
      await Promise.all([photos(),paint(cards)]);R.pics=X.pics;R.picCount=N;R.cards=X.cards;await R.link(Object.values(P));pageCol=avg[0]||pageCol;
      if(R.pageSource)this.page()},
    update(){const t=R.t,u=t-1.15;if(t<1.4)HW=11*R.A;slam.u=max(0,u);slam.r=60*(1-exp(-1.9*slam.u));slam.s=u<0?0:1.9*exp(-1.75*u)*(1-smooth(1.9,2.6,u));
      const a=tip(t),I=u<0?1:exp(-1.6*u)*(1-smooth(1.2,2,u));leafL.splice(0,8,0,11*cos(a)+.5+ (u>0?1:0),-11*sin(a),I*1.9*smooth(0,.4,t),pageCol[0],pageCol[1],pageCol[2],0);
      folds(t);screens(t);
      if(t<1){R.bloom=smooth(.12,.95,t);R.vignette=.42*smooth(.05,.8,t)}},
    draw(){
      if(R.t<1.05)leafDraw();gl.enable(gl.CULL_FACE);things();gl.disable(gl.CULL_FACE);if(R.t>=1.05)leafDraw();
      const u=R.use(P.floor);common(u,0);R.bind(u.uMirror,2,R.mirror||X.noise);R.bind(u.uPage,3,pageTex||X.noise);R.bind(u.uS1,4,X.s1?X.s1.t:X.noise);R.bind(u.uS2,5,X.s2?X.s2.t:X.noise);const e=slam.u;gl.uniform4f(u.uLay,R.t>1.12&&pageTex?1-smooth(1.0,1.95,e):0,.85*smooth(.75,1.12,R.t)*(1-smooth(1.15,1.4,R.t)),R.mirror?smooth(44,30,R.eye[1]):0,0);gl.bindVertexArray(M.floor.v);gl.drawElements(gl.TRIANGLES,6,M.floor.type,0);
      skyDraw()},
    reflect(){gl.enable(gl.CULL_FACE);things(R.tier<2);gl.disable(gl.CULL_FACE);leafDraw();if(R.tier>1)skyDraw()},
    blend(){let v;if(R.tier){v=R.use(P.halo);common(v,0);R.bind(v.uState,2,X.state);R.additive();gl.bindVertexArray(M.scr.v);gl.drawElementsInstanced(gl.TRIANGLES,66,M.scr.type,0,M.scr.k);R.solid()}
      if(R.t<1.03||R.eye[1]>60)return;R.alpha();const u=R.use(P.puff);common(u,0);gl.uniform4f(u.uBlow2,HW,R.t-1.03,0,0);gl.bindVertexArray(M.puff.v);gl.drawElementsInstanced(gl.TRIANGLES,6,M.puff.type,0,M.puff.k);R.solid()},
    end(){end=true;R.pics=R.cards=null;try{[X.pics,X.cards,X.tick,X.noise,X.glow,X.state,pageTex].forEach(t=>t&&gl.deleteTexture(t));[X.s1,X.s2].forEach(drop);Object.values(M).forEach(m=>{gl.deleteVertexArray(m.v);m.bufs.forEach(b=>gl.deleteBuffer(b))});Object.values(P).forEach(p=>gl.deleteProgram(p.p))}catch(e){}pageTex=null;X={}}
  }};
})();
