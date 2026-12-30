/* New Year 2027 · the crossing, last part: the earth from low orbit, and afterwards the horizon of the page.
   Real pictures (NASA, public domain): city lights Black Marble 2016, land Blue Marble (January), clouds Blue Marble; in 2027/cross/earth-*.webp.
   One unit is an earth radius. North pole +y, Greenwich on the equator +z, 90 E +x. Everything is one full-screen ray per pixel: no meshes.
   Sun and moon stand where they really are at the story's moment, 2027-01-01 05:00 UTC (midnight in New York), or at the visitor's own midnight if that is 05:00-10:00 UTC.
   After the day has been seen the earth turns on under us, and we come to rest behind the night: over Italy, or, for somebody whose midnight is 07:00 UTC or later, over the
   eastern United States about an hour before sunrise there. The page keeps that horizon. */
(function(){
'use strict';
const NY=window.NY=window.NY||{},KM=1/6371,RAD=Math.PI/180,sin=Math.sin,cos=Math.cos,tan=Math.tan,asin=Math.asin,acos=Math.acos,atan2=Math.atan2,exp=Math.exp,sqrt=Math.sqrt;

/* The air is drawn twice as deep as it is, or it would be three pixels thin. HR, HM: scale heights; BR, BM, BO: what a unit of path scatters or swallows */
const HR=.0026,HM=.0011,TOP=.021,BR=[17.7,41.5,102],BM=27,BO=[2.2,6.2,.3],HO=.0075,WO=.0048;

const AIR=`
const float HR=${HR},HM=${HM},TOP=${TOP};const vec3 BR=vec3(${BR.map(v=>v.toFixed(2))}),BO=vec3(${BO.map(v=>v.toFixed(2))});const float BM=${BM.toFixed(1)};
uniform sampler2D uLut;uniform vec3 uSun;
/* sunlight that gets through to height h where the sun stands mu above the horizontal */
vec3 through(float h,float mu){h=max(h,0.);float r=1.+h,d=mu+sqrt(max(0.,1.-1./(r*r)));return d<=0.?vec3(0):texture(uLut,vec2(sqrt(d/1.25)*.9921875+.00390625,sqrt(h/TOP)*.96875+.015625)).rgb;}
`;

const F_EARTH=AIR+`
in vec2 uv;out vec4 o;
uniform vec3 uX,uY,uZ,uMoon;uniform vec4 uK;              /* K: clouds drifted, city lights, calm, share of the regional day picture */
uniform vec4 uA,uB,uDR,uClr[3];uniform vec3 uBolt[2];uniform vec2 uBoltK;uniform float uRise,uNight;uniform vec2 uRun;       /* Run: the light that runs along the edge when the sun breaks out: how strong, how far (radians) */
       /* Clr: where there are fewer clouds (its length says how much) */
uniform sampler2D uN,uNA,uNB,uD,uDD,uC,uG;
float near(vec2 q){vec2 e=min(q,1.-q);return smoothstep(0.,.03,min(e.x,e.y));}
vec3 warm(vec3 c){c.g=mix(c.g,sqrt(c.r*c.g),.55);return c*20.;}
vec3 seen=vec3(1);
/* one ray through the air: light added, and in seen what is left of what lies behind */
vec3 air(vec3 e,vec3 d,float t0,float t1,float tc,bool ground,float back,float down){
  float c=dot(d,uSun),PR=.0597*(1.+c*c),g=.78,PM=.1194*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));PM=min(PM,3.2);
  vec3 S=vec3(0),tau=vec3(0);float L=t1-t0,a=t0,near=acos(clamp(c,-1.,1.));
  for(int i=0;i<STEPS;i++){
    float s=float(i+1)/float(STEPS),b;if(ground){float k=1.-s;b=t1-L*k*k;}else{float u=s*2.-1.;b=tc+L*.5*u*(.35+.65*u*u);}
    float dt=b-a;vec3 p=e+d*(a+dt*.5);a=b;float r=length(p),h=max(r-1.,0.),mu=dot(p,uSun)/r;
    float dR=exp(-h/HR),dM=exp(-h/HM),dO=max(0.,1.-abs(h-${HO})/${WO}),part=ground||a<=tc+1e-5?1.:back;
    vec3 dt3=(BR*dR+BM*1.1*dM+BO*dO)*dt*down*part,T=exp(-tau-dt3*.5);tau+=dt3;
    S+=T*dt*(through(h,mu)*(BR*dR*PR+BM*dM*PM)*20.+BR*dR*vec3(.40,.52,1.)*.028*smoothstep(-.30,.12,mu))*part;                  /* the last term: light that has bounced about */
  }
  seen=exp(-tau);
  /* between orange and blue the sky of this night goes through violet, not through grey */
  float low=dot(normalize(e+d*(ground?t1:tc)),uSun),m=max(S.r,max(S.g,S.b))+1e-5,k=smoothstep(.45,.9,S.r/m)*smoothstep(.35,.85,S.b/m)*smoothstep(.10,-.02,low);S.g*=1.-.40*k*(ground?0.:1.)*smoothstep(.12,.7,near);
  float edge=ground?smoothstep(.30,.0,dot(-d,normalize(e+d*t1))):1.;
  if(low<.2)S*=mix(vec3(1),uRise*(.30+1.9*exp(-near*near*7.))*mix(vec3(1.),vec3(1.20,1.08,.72),exp(-near*near*12.)),smoothstep(.2,.02,low)*edge);
  S*=1.+edge*.55*smoothstep(.04,.30,low);                                                                                 /* by day the edge is the brightest blue there is */
  S*=1.+uRun.x*exp(-near*near/(uRun.y*uRun.y))*(ground?edge*.5:1.);
  return S*down;
}
void main(){
  vec3 e=uEye.xyz,d=normalize(uZ+uX*(uv.x*2.-1.)+uY*(uv.y*2.-1.));
  float b=dot(e,d),r2=dot(e,e);vec3 q=e-d*b;float rt=length(q),ht=rt-1.;bool fore=b<0.;
  float pix=uView.w*max(-b,.01),cover=fore?smoothstep(.95,-.95,ht/pix):0.;
  bool hit=fore&&ht<0.;float t1=hit?-b-sqrt(max(0.,1.-rt*rt)):-b;
  vec3 p=normalize(e+d*t1),px=dFdx(p),py=dFdy(p),col=vec3(0);vec2 po=p.xz/(1.04+abs(p.y)),ox=dFdx(po),oy=dFdy(po);
  if(cover>0.){
    float la=asin(clamp(p.y,-1.,1.)),lo=atan(p.x,p.z),cl=max(length(p.xz),.02);
    vec3 E=vec3(p.z,0.,-p.x)/cl,N=vec3(-p.y*p.x/cl,cl,-p.y*p.z/cl);
    vec2 w=vec2(lo/TAU+.5,.5-la/PI),J=vec2(1./(cl*TAU),-1./PI);
    vec2 gx=vec2(dot(px,E),dot(px,N))*J,gy=vec2(dot(py,E),dot(py,N))*J;
    float mu=dot(p,uSun),mo=dot(p,uMoon),lit=smoothstep(-.07,.16,mu);
    vec3 from=mu>-.13?uSun:uMoon;vec2 sd=vec2(dot(from,E),dot(from,N));sd=sd/max(length(sd),.05)*J;                     /* towards the light, as a step on the map */
    const mat2 A=29.*mat2(.914,.407,-.407,.914),B=50.*mat2(.530,.848,-.848,.530);vec4 n2=textureGrad(uG,A*po,A*ox,A*oy),n3=textureGrad(uG,B*po+.37,B*ox,B*oy);

    /* clouds: soft veils; the fine stuff only where there is something, and never on the edge */
    float clear=1.;for(int i=0;i<3;i++){float k=length(uClr[i].xyz);vec3 v=p-uClr[i].xyz/max(k,1e-3);clear*=1.-k*exp(-dot(v,v)*uClr[i].w);}
    vec2 cw=w+vec2(uK.x,0.),c2=textureGrad(uC,cw,gx,gy).rg;float c0=c2.r*clear,c1=c0+(n2.z*.6+n3.z*.4-.5)*.26*smoothstep(.10,.45,c0)*(1.-smoothstep(.55,.95,c0));
    float cloud=smoothstep(.09,.88,c1)*mix(.66,.98,lit);

    /* land and sea */
    vec4 day=textureGrad(uD,w,gx,gy);vec2 rq=(w-uDR.xy)*uDR.zw;float rk=near(rq)*uK.w;if(rk>0.)day=mix(day,textureGrad(uDD,rq,gx*uDR.zw,gy*uDR.zw),rk);
    float sea=1.-day.a;vec3 al=mix(day.rgb*vec3(1.12,1.06,.98),mix(vec3(.004,.016,.040),vec3(.009,.066,.175),lit)+day.rgb*.14,sea);

    /* the lights of the cities */
    vec3 lamp=vec3(0);float close=smoothstep(.00075,.00022,length(px)),halo=0.,off=smoothstep(.012,-.055,mu+(n2.x-.5)*.10);                                     /* they go out one after the other as it gets light */
    if(off>0.){
      float L=textureGrad(uN,w,gx,gy).r;rq=(w-uA.xy)*uA.zw;rk=near(rq);if(rk>0.)L=mix(L,textureGrad(uNA,rq,gx*uA.zw,gy*uA.zw).r,rk);
      rq=(w-uB.xy)*uB.zw;rk=near(rq);if(rk>0.)L=mix(L,textureGrad(uNB,rq,gx*uB.zw,gy*uB.zw).r,rk);
      halo=textureGrad(uN,w,gx*14.+vec2(.0009,0.),gy*14.+vec2(0.,.0018)).r;
      lamp=mix(vec3(1.,.60,.27),vec3(1.,.88,.68),smoothstep(.30,1.,L)*mix(.75,.45,close)+halo*mix(.4,.35,close))*L*(.22+L)*mix(n3.a*2.1+.02,(.34+2.6*smoothstep(.38,.95,n3.a))*(.25+1.5*n2.z*n2.z),close)*mix(1.1+2.6*halo,.62+.75*halo,close)+vec3(1.,.62,.30)*halo*halo*.30*(1.-.5*close);
      off*=uK.y;lamp*=off;}

    /* light: sun, sky, moon, stars. The sun counts as a camera's tone curve would have it: low light for more than its share */
    vec3 sunG=warm(through(0.,mu)),sunC=warm(through(.0024,mu)),half1=vec3(1.,.34,.16)*exp(-pow((mu+.004)/.045,2.))+vec3(.90,.19,.30)*exp(-pow((mu+.052)/.036,2.))*.36;
    vec3 sky=vec3(.20,.38,.80)*smoothstep(-.12,.35,mu)*.50,moon=(vec3(.52,.64,.92)*max(mo,0.)*.085+vec3(.42,.50,.86)*.020)*smoothstep(.02,-.13,mu)*uNight;
    float far=min(.0042/max(mu+.02,.045),.065),sh=0.,re=(c2.r-textureGrad(uC,cw+sd*.0042,gx,gy).r)*clear;
    if(mu>-.12){sh=max(textureGrad(uC,cw+sd*far*.35,gx,gy).r,textureGrad(uC,cw+sd*far,gx,gy).r*.8)*clear;}
    float shade=1.-smoothstep(.10,.62,sh)*.80,force=pow(max(mu+.012,0.),.56)*.150;
    col=al*(sunG*force*shade+sky*1.1+moon*.9+half1*.10*(.35+.65*shade));
    /* the sun on the water: a wide road of light, roughened by the swell */
    if(sea>.01&&mu>-.05){vec3 hv=normalize(uSun-d);float nh=max(dot(p,hv),0.),fz=.03+.97*pow(1.-max(dot(hv,-d),0.),5.),swell=.25+1.5*n2.x*n3.y;
      col+=sea*shade*sunG*fz*(pow(nh,700.)*2.2*swell+pow(nh,150.)*.75*swell+pow(nh,30.)*.13)*smoothstep(-.03,.08,mu);}
    col+=lamp*(1.-.80*cloud);
    /* cloud tops, lit from the side where the sun is low, so they stand up; behind them the light comes through */
    float lift=clamp(.50+re*3.0+(c2.g-.5)*.85+(n2.z-.5)*.35,.05,1.75),thr=pow(max(dot(d,uSun),0.),3.);
    float self=1.-smoothstep(.25,.95,sh)*.42*(1.-smoothstep(.10,.5,mu));
    vec3 top=sunC*pow(max(mu+.05,0.),.46)*.128*(.34+.80*lift)*self*(1.+.5*thr)+half1*lift*.34+sky*.62+moon*(.35+lift*.95)*2.3+vec3(1.,.66,.38)*halo*off*.17;
    for(int i=0;i<2;i++)if(uBoltK[i]>0.){vec3 v=p-uBolt[i];float f=dot(v,v);top+=vec3(.62,.72,1.)*uBoltK[i]*(exp(-f*22000.)*1.5+exp(-f*4200.)*.30)*(.2+n2.z*1.5);}
    col=mix(col,top,cloud);
  }
  vec3 S=vec3(0);
  if(fore&&ht<TOP){
    float R2=(1.+TOP)*(1.+TOP),hw=sqrt(max(0.,R2-rt*rt)),t0=max(0.,-b-hw),tE=hit?t1:-b+hw;float ms=max(dot(p,uSun),dot(normalize(e+d*t0),uSun));
    if(ms>-.52){bool solid=hit&&cover>=1.;float mu=dot(p,uSun);S=air(e,d,t0,solid?tE:-b+hw,-b,solid,1.-cover,solid?mix(1.,mix(.24,.40,smoothstep(.0,.30,mu)),smoothstep(.0,.42,dot(-d,p))):1.);}
    else seen=exp(-vec3(.046,.108,.265)*(hit?min(1./max(dot(-d,p),.02),22.):40.*exp(-max(ht,0.)/HR)));
  }
  /* airglow: a thin green and gold line over the night */
  if(fore){float nt=smoothstep(-.05,-.32,dot(p,uSun)),x=(ht-.0162)/max(.0009,pix*.8),y=(ht-.0205)/.0052;
    S+=nt*(vec3(.28,.62,.20)*exp(-x*x)*.125+vec3(.62,.46,.16)*exp(-pow((ht-.0152)/.0022,2.))*.05+vec3(.42,.12,.14)*exp(-y*y)*.020+vec3(.10,.17,.12)*smoothstep(.0162,.012,ht)*smoothstep(-.012,.012,ht)*.006);}
  if(!hit&&uMode.y<1.){vec3 gn=vec3(.411,.607,-.680),gu=normalize(cross(gn,vec3(0.,1.,0.))),gv=cross(gn,gu);float g=dot(d,gn),l=atan(dot(d,gv),dot(d,gu));vec4 v=texture(uG,vec2(l*.55,g*.55)),v2=texture(uG,vec2(l*1.9+.3,g*1.9));
    float w=exp(-g*g*26.)*(.35+1.3*v.x*v2.x*2.)*(1.-.42*exp(-pow((g+(v.y-.5)*.22)*13.,2.))*smoothstep(.25,.75,v2.z+.2)),in1=(1.-uMode.y)*(1.-cover);
    S+=((vec3(.0024,.0020,.0080)+vec3(.0022,.0010,.0044)*v.y)+mix(vec3(.55,.62,1.),vec3(1.,.80,.66),v.y*.6)*w*.024*uNight*smoothstep(.006,.05,fore?ht:1.))*in1;}
  col*=1.-.60*uMode.y*smoothstep(.30,.02,uv.y);
  float thin=dot(seen,vec3(.34,.4,.26));col=col*seen*cover+S;
  float a=mix(1.,max(cover,1.-thin),uMode.y);
  /* the sun itself */
  float sa=length(d-uSun);if(sa<.05){float disc=smoothstep(.0078+uView.w,.0078-uView.w,sa);col+=disc*seen*(1.-cover)*vec3(1.,.93,.80)*mix(80.,60.,uK.z);}
  o=vec4(col,a);
}`;

/* The cloud map is coarse (20 km a point). Once, while the last minute runs, it gets the wisps and heaps it lacks, from noise in space, so nothing is stretched or repeated.
   red: how much cloud, soft; green: heaps, for the light to play on */
const F_BAKE=`in vec2 uv;out vec4 o;uniform sampler2D uC;uniform vec2 uS;
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 a=vec4(hash(i),hash(i+vec3(1,0,0)),hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0))),b=vec4(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)));a=mix(a,b,f.z);a.xy=mix(a.xy,a.zw,f.y);return mix(a.x,a.y,f.x);}
const mat3 T=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int n){float s=0.,k=.5,t=0.;for(int i=0;i<n;i++){s+=vn(p)*k;t+=k;k*=.52;p=T*p*2.07+11.3;}return s/t;}
float bil(vec3 p,int n){float s=0.,k=.5,t=0.;for(int i=0;i<n;i++){s+=(1.-abs(vn(p)*2.-1.))*k;t+=k;k*=.55;p=T*p*2.07+7.1;}return s/t;}
float map(vec2 q){                                             /* smooth between the points: cubic, from four reads */
  vec2 t=q*uS-.5,i=floor(t),f=t-i,g=1.-f,w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,s1=1.-w0-w1,s0=w0+w1,a=(i-.5+w1/s0)/uS,b=(i+1.5+w3/s1)/uS;
  return textureLod(uC,a,0.).r*s0.x*s0.y+textureLod(uC,vec2(b.x,a.y),0.).r*s1.x*s0.y+textureLod(uC,vec2(a.x,b.y),0.).r*s0.x*s1.y+textureLod(uC,b,0.).r*s1.x*s1.y;}
void main(){
  float la=(.5-uv.y)*PI,lo=(uv.x-.5)*TAU,cl=max(cos(la),.08);vec3 p=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo));
  vec2 w=vec2(fbm(p*13.+3.1,4),fbm(p*13.+31.7,4))-.5,x=vec2(fbm(p*60.+5.,3),fbm(p*60.+57.,3))-.5;
  float c=map(uv+(w*.016+x*.0050)*vec2(.5/cl,1.)),f=fbm(p*42.+2.,5),h=bil(p*95.+9.,4);
  c=smoothstep(.03,1.02,c);float r=c*(.50+1.0*f)+(h-.5)*.34*c*(1.-c)*1.6;
  o=vec4(clamp(r,0.,1.),clamp((h-.5)*1.5+.5,0.,1.),0.,1.);}`;
const F_COPY='in vec2 uv;out vec4 o;uniform sampler2D uTex;void main(){o=texture(uTex,uv);}';

/* breaking through the top of the cloud: the wisps run down to the point below us and get small there */
const F_VEIL=`in vec2 uv;out vec4 o;uniform vec4 uW;uniform sampler2D uG;                   /* V: the point below us (x, y), seconds, how open */
void main(){
  vec2 q=(uv*2.-1.)*vec2(uView.x,1.),v=q-uW.xy;float r=length(v),l=log(r),a=atan(v.x,v.y);
  vec4 n=texture(uG,vec2(a*.36,l*.24+uW.z*.40)),m=texture(uG,vec2(a*.95+.3,l*.62+uW.z*.90)+(n.xy-.5)*.16),k=texture(uG,vec2(a*2.1,l*1.45+uW.z*1.8)+(m.xy-.5)*.20);
  float f=n.x*.50+m.y*.33+k.x*.17,g=(n.y-.5)*.8+(m.x-.5)*.6+(k.y-.5)*.35,calm=smoothstep(.0,.65,r);f=mix(.5,f,calm);g*=calm;                    /* right below us everything is too small to see */
  float open=smoothstep(0.,1.,uW.w),h=mix(1.20,-.22,open)-(uv.y-.45)*.34*smoothstep(0.,.3,uW.w);
  float c=1.-smoothstep(h-.24,h+.20,1.-f);c=mix(1.,c*c*(3.-2.*c),smoothstep(0.,.10,uW.w));
  float up=clamp((f-.40)*2.4,0.,1.),in1=smoothstep(0.,.13,uW.z);
  vec3 col=vec3(.0427,.0478,.1068)*(exp(in1*g*(.82+uv.y*.5))+uW.w*(.15+1.3*up*(.4+uv.y)))+vec3(.024,.024,.026)*up*uW.w;
  o=vec4(col,1.)*c;}`;

const V_STAR=`layout(location=0) in vec3 a;layout(location=1) in vec3 b;out vec3 c;uniform vec3 uS;     /* S: strength, pixels, 0 */
void main(){vec3 e=uEye.xyz;float k=dot(e,a);vec3 q=e-a*k;float h=length(q)-1.;float see=k>0.?1.:smoothstep(.006,.030,h);
  gl_Position=uVP*vec4(e+a*4.,1.);gl_PointSize=max(1.,b.x*uS.y);c=mix(vec3(1.,.78,.58),vec3(.68,.80,1.),b.z)*b.y*uS.x*see*(1.+.25*sin(uEye.w*(1.5+b.z*3.)+b.y*400.));if(see<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const F_STAR=`in vec3 c;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;o=vec4(c*exp(-dot(p,p)*2.6),0.);}`;

/* fireworks over the cities where it is midnight: from here each is a spark that opens and goes out */
const V_POP=`layout(location=0) in vec4 a;layout(location=1) in vec4 b;out vec2 q;out vec3 c;out float k;uniform vec3 uS;     /* b: phase, period, size, hue */
void main(){vec2 v=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vec3 p=a.xyz;float f=fract(uEye.w/b.y+b.x);k=f*b.y/1.5;vec4 z=uVP*vec4(p*1.002,1.);
  float px=min(max(b.z*uS.y,b.z*.0030/(z.w*uView.w)),b.z*uS.y*2.2);q=v;float see=smoothstep(.02,.14,dot(normalize(uEye.xyz-p),p))*step(k,1.)*uS.x;
  vec3 h=b.w<.2?vec3(1.,.72,.25):b.w<.4?vec3(1.,.12,.38):b.w<.6?vec3(.55,.25,1.):b.w<.8?vec3(.12,.72,1.):vec3(.25,1.,.45);c=h*see*smoothstep(0.,.05,k)*pow(1.-min(k,1.),1.5);
  gl_Position=see>0.?z+vec4(v*px*z.w/vec2(uView.y,uView.z)*2.,0.,0.):vec4(2.,2.,2.,1.);}`;
const F_POP=`in vec2 q;in vec3 c;in float k;out vec4 o;void main(){float r=length(q),a=atan(q.y,q.x)/TAU+.5,g=1.-exp(-k*3.2),s=0.;
  for(int i=0;i<2;i++){float n=i==0?9.:7.,id=floor(a*n),h=hash(vec2(id,float(i)+c.r*31.+c.b*17.)),w=(fract(a*n)-.5)*TAU/n*r,R=(i==0?.80:.46)*g*(.7+.5*h);s+=exp(-w*w*260.)*smoothstep(R+.03,R-.05,r)*smoothstep(R-.42,R,r)*(.5+h);}
  float hot=max(c.r,max(c.g,c.b));o=vec4((c*(s*5.+exp(-r*r*7.)*1.1)+mix(c,vec3(1.,.95,.85)*hot,.8)*exp(-r*r*60.)*exp(-k*5.)*16.)*smoothstep(1.,.7,r),0.);}`;

/* what the sun does to a lens */
const V_SUN=`uniform vec4 uQ;out vec2 q;void main(){vec2 v=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;q=v*uQ.z;gl_Position=vec4(uQ.xy+q/vec2(uView.x,1.),0.,1.);}`;
const F_SUN=`float ring(float x,float n,float t){x=x*n+t;float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(hash(mod(i,n)+n*3.1),hash(mod(i+1.,n)+n*3.1),f);}
in vec2 q;out vec4 o;uniform vec4 uQ;uniform vec3 uC;uniform vec3 uT;                                    /* T: seconds, how much of the sun is out, how radiant the moment is */
void main(){float r=length(q)+1e-4,a=atan(q.y,q.x);
  vec3 halo=vec3(1.,.90,.70)*(.0026/(r*r+.0009)+exp(-r*15.)*1.15)+vec3(1.,.46,.14)*exp(-r*6.5)*.22+vec3(.74,.09,.50)*exp(-r*3.4)*.085;
  float ray=0.;for(int i=0;i<3;i++){float f=a+float(i)*1.0472+.26;float w=abs(sin(f))*r;ray+=exp(-w*w*mix(26000.,9000.,uT.z))*exp(-r*mix(1.,.38,uT.z)*(10.+float(i)*4.+.8*sin(uT.x*.7+float(i)*2.)));}
  /* rays in the haze: many, fine, no two alike, slowly shifting; the longest go up */
  float fan=0.;if(uT.z>0.){float x=a/TAU+.5,t=uT.x;
    float n1=ring(x,23.,t*.10),n2=ring(x,57.,-t*.13),n3=ring(x,131.,t*.09),up=.72+.38*q.y/r;
    fan=(pow(n1*.55+n2*.45,3.2)*1.5*exp(-r*2.3/up)+pow(n2*.5+n3*.5,3.)*1.3*exp(-r*4.6/up))*smoothstep(.0,.10,r)*uT.z;
    halo+=(vec3(1.,.90,.66)*.0040/(r*r+.0012)+vec3(1.,.76,.40)*exp(-r*7.5)*1.25+vec3(1.,.47,.20)*exp(-r*2.7)*.30+vec3(.80,.17,.50)*exp(-r*1.15)*.115)*uT.z;
    float over=mix(.46,1.,smoothstep(-.16,.02,q.y));fan*=over;halo*=mix(over,1.,exp(-r*6.));}                    /* the night below keeps its lights */
  float str=exp(-abs(q.y)*mix(190.,120.,uT.z))*exp(-abs(q.x)*mix(3.4,1.5,uT.z))*mix(.42,.62,uT.z);
  float edge=smoothstep(1.,.35,r/uQ.z);o=vec4((uC*(halo+ray*mix(.30,.62,uT.z))+uC*vec3(1.,.70,.40)*fan*.85)*edge+uC*vec3(1.,.62,.42)*str*edge,0.)*uT.y;}`;

const CITIES=[                                                  /* name, latitude, longitude, time zone */
  ['纽约',40.71,-74.0,'America/New_York'],['洛杉矶',34.05,-118.24,'America/Los_Angeles'],
  ['罗马',41.90,12.50,'Europe/Rome'],['柏林',52.52,13.40,'Europe/Berlin'],['巴黎',48.86,2.35,'Europe/Paris'],['伦敦',51.51,-.13,'Europe/London'],['都柏林',53.35,-6.26,'Europe/Dublin'],['里斯本',38.72,-9.14,'Europe/Lisbon'],['马德里',40.42,-3.70,'Europe/Madrid'],['雷克雅未克',64.15,-21.94,'Atlantic/Reykjavik'],
  ['伊斯坦布尔',41.01,28.98,'Europe/Istanbul'],['雅典',37.98,23.73,'Europe/Athens'],['莫斯科',55.75,37.62,'Europe/Moscow'],['开罗',30.04,31.24,'Africa/Cairo'],['突尼斯',36.81,10.18,'Africa/Tunis'],['卡萨布兰卡',33.57,-7.59,'Africa/Casablanca'],['德黑兰',35.69,51.39,'Asia/Tehran'],['巴格达',33.31,44.37,'Asia/Baghdad'],
  ['基辅',50.45,30.52,'Europe/Kyiv'],['贝鲁特',33.89,35.50,'Asia/Beirut'],['利雅得',24.71,46.68,'Asia/Riyadh'],['阿尔及尔',36.75,3.06,'Africa/Algiers'],['的黎波里',32.89,13.19,'Africa/Tripoli'],['达喀尔',14.72,-17.47,'Africa/Dakar'],['拉各斯',6.52,3.38,'Africa/Lagos']];
/* where fireworks may be seen: latitude, longitude, hours from UTC in January, how many */
const POPS=[[40.72,-74,-5,16],[40.6,-73.5,-5,4],[42.36,-71.06,-5,6],[39.95,-75.16,-5,6],[39.29,-76.6,-5,4],[38.9,-77.04,-5,7],[25.78,-80.2,-5,7],[28.5,-81.4,-5,5],[27.95,-82.5,-5,3],[33.75,-84.39,-5,6],[35.2,-80.8,-5,3],[43.65,-79.38,-5,6],[45.5,-73.57,-5,5],[42.33,-83.05,-5,4],[41.5,-81.7,-5,3],[40.44,-80,-5,3],[39.96,-83,-5,3],[36.85,-76,-5,2],[30.33,-81.66,-5,2],[23.1,-82.36,-5,3],[18,-76.8,-5,2],[4.7,-74.1,-5,4],
  [41.88,-87.63,-6,12],[29.76,-95.37,-6,8],[32.78,-96.8,-6,8],[29.95,-90.07,-6,5],[38.63,-90.2,-6,4],[36.16,-86.78,-6,4],[44.98,-93.27,-6,4],[19.43,-99.13,-6,10],[39.1,-94.58,-6,3],[29.42,-98.5,-6,3],[39.74,-104.99,-7,8],[33.45,-112.07,-7,8],[34.05,-118.24,-8,16],[33.75,-117.9,-8,5],[37.77,-122.42,-8,9],[36.17,-115.14,-8,9],[32.72,-117.16,-8,5],[47.6,-122.33,-8,6],[45.5,-122.67,-8,3]];

(NY.crossParts=NY.crossParts||{}).earth=function(R){
const gl=R.gl,{M,T,mix,smooth,clamp,curve}=R,small=R.small,cu=curve;
const at=(la,lo)=>[cos(la*RAD)*sin(lo*RAD),sin(la*RAD),cos(la*RAD)*cos(lo*RAD)],now=()=>NY.left?Math.max(0,-NY.left()):0;
const alone=now()>T.END;                                        /* an ordinary visit: only the horizon is ever shown */
let P={},X={},C=null,starry,pops,S={live:0},seen=0,labels=[];

/* ---- the sky's clockwork (good to a fraction of a degree) ---- */
function heavens(ms){
  const d=(ms-Date.UTC(2000,0,1,12))/864e5,e=23.436*RAD,g=(357.529+.98560028*d)*RAD,L=(280.459+.98564736*d+1.915*sin(g)+.02*sin(2*g))*RAD,st=((18.697374558+24.06570982441908*d)%24)*15,
    put=(l,b)=>{const y=sin(e)*cos(b)*sin(l)+cos(e)*sin(b),x=cos(b)*cos(l),z=cos(e)*cos(b)*sin(l)-sin(e)*sin(b);return[asin(y)/RAD,((atan2(z,x)/RAD-st)%360+540)%360-180]};
  const l=(218.316+13.176396*d+6.289*sin((134.963+13.064993*d)*RAD))*RAD,b=5.128*sin((93.272+13.22935*d)*RAD)*RAD;return{sun:put(L,0),moon:put(l,b)}}
function story(own){
  const five=Date.UTC(2027,0,1,5),ten=Date.UTC(2027,0,1,10),h=own>=five&&own<=ten;S.ms=h?+own:five;S.own=h;const s=heavens(S.ms);S.sun=s.sun;S.moon=s.moon;S.lon=s.sun[1];
  S.hour=(S.ms-Date.UTC(2027,0,1))/36e5;
  /* where the page comes to rest: over Italy, or at home over the eastern United States */
  S.home=h&&S.hour>=6.5;S.rest=S.home?[40.5,-89.5]:[46.5,0];S.west=S.hour>=6.5;S.key='';if(C)C.key=''}
/* longitude of the sunrise line at a latitude */
const dawnAt=(la,off)=>S.lon-acos(clamp(-tan(la*RAD)*tan(S.sun[0]*RAD)+sin((off||0)*RAD)/(cos(la*RAD)*cos(S.sun[0]*RAD)),-1,1))/RAD;
const height=(la,lo)=>asin(M.dot(at(la,lo),at(S.sun[0],S.sun[1])))/RAD;

/* ---- small helpers for the pictures ---- */
/* file as a texture, sent to the card in strips of at most 2 MB; row 0 is north */
async function picture(name,one){
  const r=await fetch('/2027/cross/'+name+'.webp');if(!r.ok)throw new Error(name+' '+r.status);const im=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),w=im.width,h=im.height;
  const t=R.texture(w,h,{channels:one?1:4,repeat:'x'}),n=Math.max(1,Math.floor((small?1:2)*1048576/(w*4)))&~1;
  for(let y=0;y<h;y+=n){const k=Math.min(n,h-y),s=await createImageBitmap(im,0,y,w,k,{premultiplyAlpha:'none',colorSpaceConversion:'none'});await R.nap();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,w,k,one?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,s);s.close()}
  im.close();await R.nap(4);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);t.w=w;t.h=h;return t}
/* the clouds, worked out once in narrow strips */
async function bake(raw,rw,rh){
  const w=small?2048:4096,h=w/2,t=gl.createTexture(),b=gl.createFramebuffer(),n=32;gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.log2(w)+1,gl.RG8,w,h);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));if(R.aniso)gl.texParameterf(gl.TEXTURE_2D,R.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
  gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  for(let i=0;i<n;i++){const u=R.use(P.bake);gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);R.solid();gl.enable(gl.SCISSOR_TEST);gl.scissor(0,i*h/n,w,h/n);R.bind(u.uC,0,raw);gl.uniform2f(u.uS,rw,rh);R.tri();gl.disable(gl.SCISSOR_TEST);gl.flush();await R.nap(6)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(b);gl.deleteTexture(raw);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);return t}
/* noise that repeats: x, y soft; z billowing; w single bright points */
async function noise(){
  const n=256,o=new Uint8Array(n*n*4),g=R.rng(27),TURN=[[2,1],[1,-1],[1,2],[2,-1]],      /* every octave turned another way, or the grid shows */
    oct=(f,k)=>{const a=new Float32Array(f*f);for(let i=0;i<a.length;i++)a[i]=g();return{f,k,a}},one=(...f)=>{let k=.5,s=0;const l=f.map((x,i)=>{const q=oct(x,k);q.m=TURN[i%4];s+=k;k*=.6;return q});l.forEach(q=>q.k/=s);return l};
  const ch=[one(2,5,10,21,43),one(2,5,9,20,41),one(5,13,19,43,71)],val=(q,x,y)=>{const f=q.f,m=q.m,u=(((m[0]*x+m[1]*y)%n+n)%n)*f/n,v=(((m[0]*y-m[1]*x)%n+n)%n)*f/n,i=u|0,j=v|0;let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const i1=(i+1)%f,j1=(j+1)%f,A=q.a;return(A[j*f+i]*(1-a)+A[j*f+i1]*a)*(1-b)+(A[j1*f+i]*(1-a)+A[j1*f+i1]*a)*b};
  for(let y=0;y<n;y++){for(let x=0;x<n;x++){const p=(y*n+x)*4;for(let c=0;c<3;c++){let s=0;for(const q of ch[c]){const v=val(q,x,y);s+=q.k*(c<2?v:1-Math.abs(v*2-1))}o[p+c]=clamp(c<2?(s-.5)*1.7+.5:(s-.5)*1.9+.5,0,1)*255}o[p+3]=Math.pow(g(),2.2)*255*1.15>255?255:Math.pow(g(),2.0)*255}if(y%24===23)await R.nap()}
  const t=R.texture(n,n,{linear:true,repeat:true,repeatY:true});gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,o);gl.generateMipmap(gl.TEXTURE_2D);return t}
/* how much of each colour of sunlight reaches a height, for every height of the sun */
async function table(){
  const w=128,h=32,o=new Float32Array(w*h*4);
  for(let j=0;j<h;j++){const y=Math.pow(j/(h-1),2)*TOP,r=1+y,m0=-sqrt(Math.max(0,1-1/(r*r)));
    for(let i=0;i<w;i++){const d=Math.pow(i/(w-1),2)*1.25,mu=Math.min(1,m0+d),L=-r*mu+sqrt(Math.max(0,r*r*(mu*mu-1)+(1+TOP)*(1+TOP)));let a=0,b=0,c=0,p=0;const N=36;
      for(let k=0;k<N;k++){const s=(k+1)/N,q=L*s*s,dt=q-p,m=p+dt/2;p=q;const z=Math.max(0,sqrt(r*r+m*m+2*r*mu*m)-1);a+=exp(-z/HR)*dt;b+=exp(-z/HM)*dt;c+=Math.max(0,1-Math.abs(z-HO)/WO)*dt}
      const f=smooth(0,.011,d),z=(j*w+i)*4;for(let k=0;k<3;k++)o[z+k]=exp(-a*BR[k]-b*BM*1.1-c*BO[k])*f;o[z+3]=1}
    if(j%6===5)await R.nap()}
  S.lut=o;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.FLOAT,o);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));return t}

/* ---- the flight ---- */
/* where we are, and which way we look: latitude, longitude, height in km, compass direction, height of the horizon in the picture (0 top edge, 1 bottom), lens, roll. wide | tall screens.
   From 31.9 s on the longitude is counted from the sunrise line instead: BEHIND degrees on its night side */
const WIDE=[[25.6,[37,-77.5,170,12,-.22,62,0]],[26.6,[34,-80.5,640,8,.03,60,-1]],[27.9,[25.5,-94.5,2650,4,.25,57,0]],[28.7,[26,-92,3000,7,.25,56,0]],[29.8,[31,-90,3400,11,.25,54,1]],[30.6,[34.5,-90,3400,23,.24,52,2]],[31.2,[35.5,-90,3250,43,.23,51,2]],[31.9,[36,-90,3000,68,.20,50,2]],[32.6,[36,-90,2750,80,.18,49,2]],[33.8,[35.5,-90,2500,88,.16,48,1]],[34.35,[37,-90,2000,93,.06,47,0]],[34.75,[38.5,-90,1500,97,-.05,46,0]],[35.3,[40,-90,1000,100,.02,45,0]]];
const TALL=[[25.6,[37,-77.5,170,20,-.11,74,0]],[26.6,[36,-85,760,44,.10,72,0]],[28.0,[33,-113,3350,64,.18,71,0]],[28.7,[33.5,-111,3600,63,.18,70,0]],[29.8,[38,-104,3650,45,.22,66,1]],[30.8,[39,-104,3350,43,.22,63,2]],[31.7,[38,-104,3050,63,.21,62,2]],[32.6,[37,-104,2800,78,.20,60,2]],[33.8,[36,-104,2600,86,.19,58,1]],[34.35,[37,-104,2100,91,.08,57,0]],[34.75,[38.5,-104,1650,95,-.03,55,0]],[35.3,[40,-104,1150,100,.03,54,0]]];
const BEHIND=[[30,20],[31.9,10],[33,6],[33.8,4.5],[35.2,9]];
/* the moment the sun breaks out: 36.5 to its height at 37.5, calm again at 39.5 */
const radiant=t=>smooth(36.4,37.45,t)*(1-smooth(37.6,39.2,t));
/* an even glide with soft ends */
const glide=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1),p=.32;return(u<p?u*u/(2*p):u>1-p?1-p-(1-u)*(1-u)/(2*p):u-p/2)/(1-p)};
/* time spent on the horizon, without the hours the page was hidden or closed */
function stay(t){if(t>T.END){const d=t-Math.max(seen,T.END);if(d>0)S.live+=d>2?0:d;seen=t}else{seen=0;S.live=0}}
function flight(t){
  const q=smooth(1.15,.62,R.A),t0=Math.min(t,T.END),a=cu(WIDE,t0),b=cu(TALL,t0),k=a.map((v,i)=>mix(v,b[i],q)),wide=Math.min(1,1.6/R.A),w=smooth(33.8,35.3,t),wo=smooth(34.95,36.35,t);
  k[5]=2*Math.atan(tan(k[5]*RAD/2)*wide)/RAD;                  /* a wider screen does not see further to the side: the sun is waiting there, and it is not its turn yet */
  /* after the day has been seen the earth turns on, until it is nearly morning at home */
  S.lon=S.sun[1]+2.5*(1-smooth(30.5,33.5,t));
  if(S.home){const d=acos(1/(1+mix(500,660,q)*KM))/RAD-.29,l=S.lon,to=S.rest[1]-dawnAt(S.rest[0],-d)+l;S.lon=l+(to-S.sun[1])*smooth(33.8,36.2,t)}
  const s=at(S.sun[0],S.lon);S.now=s;S.moonNow=at(S.moon[0],S.moon[1]+S.lon-S.sun[1]);
  k[1]=mix(k[1],dawnAt(k[0])-cu(BEHIND,t),glide(28.4,31.9,t));
  k[4]=90-acos(1/(1+k[2]*KM))/RAD-Math.atan((1-2*k[4])*tan(k[5]*RAD/2))/RAD;
  if(w>0||wo>0){
    /* the sun must come up at one point of the screen: from that follow place and direction */
    const live=S.live;
    const la=S.rest[0]+cu([[33,-5],[36,-1.5],[39.5,0]],t0)+(S.home?5:7)*sin(live/420),h=mix(cu([[33.6,1500],[35.2,630],[39.5,500]],t0),cu([[33.6,1700],[35.2,830],[39.5,660]],t0),q)*KM,dip=acos(1/(1+h))/RAD;
    const rise=cu([[33,-3.4],[35.4,-2.1],[36.1,-.85],[36.5,-.22],[36.9,.10],[37.6,.24],[39.5,.29]],t0)+(live?.04*sin(live/19)*smooth(0,20,live):0),lo=dawnAt(la,-(dip-rise));
    const f=mix(cu([[33.3,46],[37,40],[39.5,38]],t0),cu([[33.3,58],[37,51],[39.5,49]],t0),q),tf=tan(f*RAD/2),p=R.sun||[R.cssW*.5,R.cssH*.72],Xs=(p[0]/R.cssW*2-1)*tf*R.A,Ys=(1-p[1]/R.cssH*2)*tf,n=sqrt(1+Xs*Xs+Ys*Ys);
    const el=-(dip-rise)*RAD,pi=asin(clamp(n*sin(el)/sqrt(1+Ys*Ys),-1,1))-Math.atan(Ys),yaw=atan2(Xs,cos(pi)-Ys*sin(pi));
    const c=at(la,lo),E=[cos(lo*RAD),0,-sin(lo*RAD)],N=M.cross(c,E),A=atan2(M.dot(s,E),M.dot(s,N));
    [la,lo,h/KM,(A-yaw)/RAD,90+pi/RAD,f,0].forEach((v,i)=>k[i]=mix(k[i],v,i<3?w:wo))}
  const la=k[0],lo=k[1],h=k[2]*KM,z=at(la,lo),E=[cos(lo*RAD),0,-sin(lo*RAD)],N=M.cross(z,E),az=k[3]*RAD,n=k[4]*RAD,H=[0,1,2].map(i=>N[i]*cos(az)+E[i]*sin(az)),dir=[0,1,2].map(i=>H[i]*sin(n)-z[i]*cos(n)),up=[0,1,2].map(i=>H[i]*cos(n)+z[i]*sin(n)),side=M.cross(dir,up),ro=k[6]*RAD;
  const eye=z.map(v=>v*(1+h));return{eye:eye,at:M.add(eye,dir),up:[0,1,2].map(i=>up[i]*cos(ro)+side[i]*sin(ro)),dir:dir,fov:k[5]*RAD,near:.002,far:30,h:h,z:z}}

/* ---- names of places ---- */
/* from, to, the name or how high the sun should stand there (best, at least, at most), length of the line */
const NAMES=[[26.8,29,'纽约',58],[27.4,29.3,'洛杉矶',50],[30.4,32,[-17,-32,-9],46],[31.4,33.2,[0,-5,3.5],50],[32.1,34,[15,6,45],42],[32.5,34,[-7,-13,-3.5],54]];
const CSS='position:absolute;left:0;top:0;opacity:0;color:#fff;font-family:"Google Sans Flex","Noto Sans SC","PingFang SC","HarmonyOS Sans SC","MiSans","Microsoft YaHei",sans-serif;white-space:nowrap;text-shadow:0 0 3px rgba(4,5,18,.85),0 0 9px rgba(4,5,18,.8),0 0 20px rgba(4,5,18,.7);will-change:transform,opacity';
function say(c){
  const e=height(c[1],c[2]);let s=e>-.9?(e<1.2?'太阳正在升起':'天亮了'):e>-7?'天快亮了':'还是黑夜';
  if(S.own)try{const p=new Intl.DateTimeFormat('en-GB',{timeZone:c[3],hour:'numeric',minute:'2-digit',hourCycle:'h23',year:'numeric'}).formatToParts(S.ms),g=k=>p.find(x=>x.type===k).value,h=+g('hour'),m=g('minute'),t=h+':'+m;s=+g('year')<2027?t+'，还在 2026':h===0&&m==='00'?t+'，新年到了':t+'，'+s}catch(x){}
  return s}
/* which places are in the picture at those times depends on the shape of the screen and on the hour: looked up once for each size of the window */
function choose(){
  const key=R.cssW+'x'+R.cssH;if(S.key===key||alone)return;S.key=key;labels.forEach(l=>l.el.remove());labels=[];
  const cam=t=>{const c=flight(t);return{e:c.eye,m:M.mul(M.persp(c.fov,R.A,c.near,c.far),M.look(c.eye,c.at,c.up))}},see=(v,p)=>{const q=M.app(v.m,p),d=M.norm(M.sub(v.e,p));return{x:(q[0]/q[3]*.5+.5)*R.cssW,y:(.5-q[1]/q[3]*.5)*R.cssH,up:q[3]>0?M.dot(d,p):-1}},taken={},big=small?1.05:1.4,wide=small?112:190;
  for(const n of NAMES){
    const H=n[3]*big,vs=[n[0]+.35,(n[0]+n[1])/2,n[1]-.4].map(cam);let best=null,top=-1e9;
    for(const c of CITIES){if(taken[c[0]]||(Array.isArray(n[2])?0:c[0]!==n[2]))continue;const e=height(c[1],c[2]),free=Array.isArray(n[2]);if(free&&(e<n[2][1]||e>n[2][2]||c[2]<-40))continue;
      const p=at(c[1],c[2]),q=vs.map(v=>see(v,p)),ok=q.filter(o=>o.up>.10&&o.x>24&&o.x<R.cssW-24&&o.y>H+16&&o.y<R.cssH-(free?small?90:70:36)).length;if(free&&ok<3||ok<1)continue;
      const near=labels.some(l=>l.a<n[1]-.3&&l.b>n[0]+.3&&Math.abs(l.at.x-q[1].x)<wide+20&&Math.abs(l.at.y-l.H-(q[1].y-H))<(small?52:84));if(free&&near)continue;
      const s=-(free?Math.abs(e-n[2][0])*1.4:0)+Math.min(q[1].up,.5)*14-Math.abs(q[1].x/R.cssW-.5)*6;if(s>top){top=s;best={c:c,q:q[1]}}}
    if(!best)continue;const c=best.c,el=document.createElement('div');taken[c[0]]=1;el.style.cssText=CSS;
    el.innerHTML='<i style="position:absolute;left:-3.5px;top:-3.5px;width:7px;height:7px;border-radius:50%;background:#fff;box-shadow:0 0 8px 1px rgba(255,197,61,.9)"></i><i style="position:absolute;left:-.5px;top:'+(-H)+'px;width:1px;height:'+(H-7)+'px;background:linear-gradient(#fff,rgba(255,255,255,.35))"></i>'+
      '<div style="position:absolute;top:'+(-H-3)+'px"><b style="display:block;font-size:'+(small?20:31)+'px;line-height:1.15;font-weight:700">'+c[0]+'</b><span style="display:block;margin-top:4px;font-size:'+(small?15:21)+'px;line-height:1.2;font-weight:500;color:#FFE3A6">'+say(c)+'</span></div>';
    R.dom.append(el);const b=el.lastChild,W=b.offsetWidth+12,r=Math.max(best.q.x,see(vs[2],at(c[1],c[2])).x)+W+20<R.cssW;b.style[r?'left':'right']='9px';b.style.textAlign=r?'left':'right';
    labels.push({el:el,p:at(c[1],c[2]).map(v=>v*1.0004),a:n[0],b:n[1],H:H,W:W,r:r,o:-1,at:best.q})}
  S.cam=flight(R.t)}
function names(t){
  choose();for(const l of labels){let o=smooth(l.a,l.a+.5,t)*(1-smooth(l.b-.45,l.b,t));
    if(o>0){const q=R.toScreen(l.p),v=M.norm(M.sub(R.eye,l.p)),W=l.W;const x=q[0],y=q[1];o*=smooth(.03,.10,M.dot(v,l.p))*(q[2]>0?1:0)*smooth(4,30,y-l.H)*smooth(4,30,R.cssH-y)*(l.r?smooth(4,20,x)*smooth(4,20,R.cssW-x-W):smooth(4,20,R.cssW-x)*smooth(4,20,x-W));
      if(o>0)l.el.style.transform='translate('+x.toFixed(1)+'px,'+(y+(1-smooth(l.a,l.a+.6,t))*8).toFixed(1)+'px)'}
    if(o!==l.o){l.el.style.opacity=o.toFixed(3);l.o=o}}}

/* ---- lightning: two storms, a few flickers now and then ---- */
const STORM=[at(33.5,-68),at(29,-101),at(44,-41),at(47,-26)];
const flick=(t,s)=>{const n=Math.floor(t/1.3+s),h=k=>{const v=sin((n*12.9898+s*78.233+k*37.719))*43758.5453;return v-Math.floor(v)};if(h(1)<.42)return 0;const e=(t/1.3+s-n)*1.3-h(2)*.6;return e<0||e>.55?0:exp(-e*9)*(.45+.55*Math.abs(sin(e*(38+h(3)*20))))*1.6};

/* the whole earth, one ray for every pixel */
function paint(){
  const t=R.t,c=S.cam,k=tan(c.fov/2),dir=c.dir,side=M.norm(M.cross(dir,c.up)),up=M.cross(side,dir),u=R.use(P.earth),box=(lo,la,w,h)=>[(lo+180)/360,(90-la)/180,360/w,180/h],US=box(-126,52,64,34.98667),night=cu([[29.8,1],[31.5,.50],[33.6,.45],[35,.95],[36,1]],t);
  gl.uniform3fv(u.uX,side.map(v=>v*k*R.A));gl.uniform3fv(u.uY,up.map(v=>v*k));gl.uniform3fv(u.uZ,dir);gl.uniform3fv(u.uSun,S.now);gl.uniform3fv(u.uMoon,S.moonNow.map(v=>v*mix(1,.62,smooth(35,38,t))));
  gl.uniform4f(u.uK,.012-Math.min(t,T.END)*.000022-.02*sin(S.live*.0011),1.25*cu([[29.8,1],[31.5,.80],[33.6,.78],[34.8,1],[36,1],[38,1.35]],t),S.calm||0,alone||t>36.4?0:1);
  gl.uniform1f(u.uRise,1-.62*smooth(34.8,35.6,t)*(1-smooth(35.9,37.2,t)));gl.uniform1f(u.uNight,night);{const g=radiant(t);gl.uniform2f(u.uRun,1.7*g,.04+.85*smooth(36.45,37.5,t))}
  gl.uniform4fv(u.uA,US);gl.uniform4fv(u.uB,S.home?US:box(-12,60.98667,64,34.98667));gl.uniform4fv(u.uDR,S.west?box(-20,60,72,72):box(14,60,64,60));
  const thin=(la,lo,k,r)=>at(la,lo).map(v=>v*k).concat(1/(r*r));gl.uniform4fv(u.uClr,[thin(39,-87,.62,.22),thin(41,-43,.62,.42),S.home?thin(35,-76,.5,.2):thin(44,13,.35,.18)].flat());
  const b=STORM.map((p,i)=>[p,flick(t,i*3.7+1)*smooth(26.6,27.2,t)*(1-smooth(31,32,t))]).filter(x=>x[1]>0).slice(0,2);gl.uniform3fv(u.uBolt,[0,1].flatMap(i=>b[i]?b[i][0]:[0,1,0]));gl.uniform2f(u.uBoltK,b[0]?b[0][1]:0,b[1]?b[1][1]:0);
  R.bind(u.uLut,0,X.lut);R.bind(u.uN,1,X.n);R.bind(u.uNB,2,X.b);R.bind(u.uNA,3,X.a||X.b);R.bind(u.uD,4,X.day);R.bind(u.uDD,5,X.dawn||X.day);R.bind(u.uC,6,X.cloud);R.bind(u.uG,7,X.noise);R.tri()}

return{
  async build(){
    const steps=R.tier>1?10:R.tier?8:6,def='#define STEPS '+steps+'\n';
    P.earth=R.program(R.FULL,def+F_EARTH);P.sun=R.program(V_SUN,F_SUN);P.bake=R.program(R.FULL,F_BAKE,R.HEAD.replace(/layout\(std140\)[\s\S]*?\n};\n/,'').replace(/vec3 lamps[^\n]*\n/,''));      /* no frame data yet at that time */
    P.copy=R.program(R.FULL,F_COPY);if(!alone){P.veil=R.program(R.FULL,F_VEIL);P.star=R.program(V_STAR,F_STAR);P.pop=R.program(V_POP,F_POP)}
    story(NY.target?+NY.target:0);R.sunDir=()=>S.now;                /* for tests: the sun must not be in the picture before its time */
    X.lut=await table();X.noise=await noise();const s=small?'-s':'';
    X.b=await picture(S.home?'earth-us':'earth-eu',true);X.day=await picture('earth-day'+s);X.n=await picture('earth-lights'+s,true);
    await R.link(P.bake);{const raw=await picture('earth-cloud'+s,true);X.cloud=await bake(raw,raw.w,raw.h)}
    if(!alone){X.a=S.home?X.b:await picture('earth-us'+s,true);X.dawn=await picture((S.west?'earth-west':'earth-dawn')+s);
      const g=R.rng(8),n=small?900:1500,a=new Float32Array(n*3),b=new Float32Array(n*3);for(let i=0;i<n;i++){const y=g()*2-1,f=g()*6.2832,r=sqrt(1-y*y),m=Math.pow(g(),5);a.set([r*cos(f),y,r*sin(f)],i*3);b.set([1.7+m*2.2,.10+m*1.5,g()],i*3)}starry=R.mesh({attributes:[[0,3,a],[1,3,b]]});starry.n=n;
      const A=[],B=[];POPS.forEach(c=>{if(Math.abs(((S.hour+c[2])%24+24)%24)>.01&&Math.abs(((S.hour+c[2])%24+24)%24-24)>.01)return;const m=small?Math.ceil(c[3]*.7):c[3];for(let i=0;i<m;i++){const f=g()*6.2832,r=sqrt(g())*(.18+c[3]*.034),v=at(c[0]+r*sin(f),c[1]+r*cos(f)*1.25);A.push(v[0],v[1],v[2],0);B.push(g(),1.8+g()*2.6,.6+g()*g()*1.1,g())}});
      if(A.length){pops=R.mesh({attributes:[[0,4,new Float32Array(A),1],[1,4,new Float32Array(B),1]]});pops.n=A.length/4}}
    await R.link(Object.values(P))},
  camera(R){stay(R.t);return S.cam=flight(R.t)},
  update(R){
    const t=R.t,live=S.live,dawn=smooth(35.2,38.2,t);
    R.veil=[.050,.056,.125,1-smooth(25.59,25.68,t)];R.vignette=mix(.42,.30,dawn);
    R.expo=cu([[25.6,1.15],[30,1.1],[31.7,1.28],[33.6,1.32],[35.2,1.12],[38,1],[39.5,.96]],Math.min(t,T.END));R.bloom=mix(1,.78,smooth(30.5,31.5,t));
    S.calm=alone?1:smooth(1,9,live);
    names(t)},
  draw(R){
    gl.disable(gl.DEPTH_TEST);
    /* at rest the picture changes by a pixel in a second: it is kept, and a quarter of it is painted new each time */
    if(S.calm<1||R.settle<1||R.t<=T.END){if(C){gl.deleteTexture(C.t);gl.deleteFramebuffer(C.b);C=null}paint();return}
    const to=gl.getParameter(gl.FRAMEBUFFER_BINDING);
    if(!C||C.w!==R.W||C.h!==R.H){if(C){gl.deleteTexture(C.t);gl.deleteFramebuffer(C.b)}C={w:R.W,h:R.H,t:gl.createTexture(),b:gl.createFramebuffer(),i:0,key:''};gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,C.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,C.w,C.h);
      [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST));gl.bindFramebuffer(gl.FRAMEBUFFER,C.b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,C.t,0)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,C.b);const key=''+R.sun+R.cssW;
    if(C.key===key){C.i=(C.i+1)%4;const y=Math.floor(C.i*C.h/4);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,y,C.w,Math.ceil(C.h/4)+1)}C.key=key;
    paint();gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,to);const u=R.use(P.copy);R.bind(u.uTex,0,C.t);R.tri()},
  blend(R){
    const t=R.t,c=S.cam;gl.disable(gl.DEPTH_TEST);R.additive();
    if(starry&&R.settle<1){const u=R.use(P.star);gl.uniform3f(u.uS,(1-R.settle)*(1-.75*smooth(35.8,37.6,t)),R.W/R.cssW,0);gl.bindVertexArray(starry.v);gl.drawArrays(gl.POINTS,0,starry.n)}
    if(pops&&t<31.4){const u=R.use(P.pop);gl.uniform3f(u.uS,smooth(26.2,26.9,t)*(1-smooth(30.4,31.4,t)),(small?3.9:4.3)*R.W/R.cssW,0);gl.bindVertexArray(pops.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,pops.n)}
    if(t>36.1){
      /* how much of the sun is clear of the edge, and what the air leaves of it */
      const s=S.now,b=M.dot(c.eye,s),q=[0,1,2].map(i=>c.eye[i]-s[i]*b),ht=Math.hypot(q[0],q[1],q[2])-1,rs=.0078*Math.max(.01,-b),vis=smooth(-rs*1.05,rs*1.3,ht),p=M.app(R.vp,s.map((v,i)=>c.eye[i]+v*4));
      if(vis>0&&p[3]>0){const d=exp(-Math.max(ht,0)/HR)*.9,m=[exp(-.35*d),exp(-1.05*d),exp(-2.3*d)],u=R.use(P.sun),calm=S.calm||0,shim=1+.05*sin(t%600*.9)+.03*sin(t%600*2.3);gl.uniform4f(u.uQ,p[0]/p[3],p[1]/p[3],2.4,0);
        gl.uniform3f(u.uC,m[0]*1.6,m[1]*1.35,m[2]*1.1);const g=radiant(t);gl.uniform3f(u.uT,t%3600,vis*mix(1,.8,calm)*shim*(1+.7*g),g);gl.bindVertexArray(none());gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
    if(P.veil&&t<27.2){const n=M.app(R.vp,c.eye.map(v=>v*.9)),u=R.use(P.veil);R.alpha();gl.uniform4f(u.uW,n[0]/n[3]*R.A,n[1]/n[3],t-T.SWAP,smooth(25.6,27.0,t));R.bind(u.uG,0,X.noise);R.tri()}
    R.solid()},
  end(){Object.values(X).forEach(t=>gl.deleteTexture(t));labels.forEach(l=>l.el.remove());labels=[]}
};
function none(){return S.none||(S.none=gl.createVertexArray())}
};
})();
