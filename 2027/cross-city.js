/* New Year 2027 · the crossing, part "city": Manhattan by night from above, and the clouds.
   The map is the real one, turned so that the avenues run along z: uptown is -z, the East River is +x, the Hudson is -x; 45th Street is z=0.
   The square (cross-square.js) owns the box |x|<=140, |z|<=140; everything outside of it is here.

   ground   one flat sheet; what shines on it is painted once into four textures (from the streets nearby to the whole region), so that the mip levels do the filtering and nothing crawls
   houses   instanced boxes with windows worked out in the shader
   lights   cars, lamps, bridges, beacons: small quads drawn out along their way on the screen
   cloud    marched through at about a fifth of the size, drawn over everything */
(function(){
'use strict';
const NY=window.NY=window.NY||{};
(NY.crossParts=NY.crossParts||{}).city=function(R){
const {clamp,mix,smooth,rng,M}=R;let gl=null,P={},dead=false;

/* ================= the map, in tens of metres: x,z,x,z,... ================= */
const MAP={
  man:[92,679,22,584,-36,388,-91,254,-113,196,-135,87,-135,18,-139,-94,-146,-199,-144,-269,-141,-411,-145,-523,-149,-686,-148,-832,-154,-930,-208,-1053,-202,-1183,-212,-1304,-211,-1407,-72,-1426,-43,-1303,-45,-1194,-46,-1048,0,-895,51,-813,82,-756,169,-678,209,-605,197,-497,180,-423,221,-358,215,-265,193,-139,191,-99,188,-34,179,28,184,88,202,174,266,246,308,426,166,543,130,626],
  isl:[[221,-15,232,-103,242,-198,252,-328,263,-326,262,-196,248,-100,231,-22],[268,-421,225,-480,222,-548,235,-663,317,-690,354,-640,334,-554,314,-460],[494,-718,527,-781,629,-805,646,-739,588,-688]],
  land:[[207,939,225,675,243,551,396,479,364,370,324,176,287,101,262,-6,273,-126,289,-217,289,-331,257,-397,324,-459,365,-602,482,-635,575,-572,638,-544,598,-687,676,-755,847,-724,923,-588,1029,-621,906,-756,811,-894,926,-1034,1106,-1057,1206,-1189,1519,-1096,1474,-1350,1376,-1613,1517,-1882,1530,-2206,2019,-2541,2172,-3134,3392,-4064,6289,-5796,8388,-2009,1220,1584,432,1640],
    [-201,-1425,-67,-1442,-31,-1316,-33,-1207,-34,-1061,17,-904,68,-822,99,-766,169,-703,259,-689,348,-720,387,-824,538,-882,561,-997,588,-1088,697,-996,768,-1023,750,-1178,930,-1201,1147,-1245,997,-1340,961,-1701,795,-2053,808,-2378,1166,-3211,1540,-3926,2692,-5327,5158,-7836,2736,-12206,-4271,-8322,-2730,-5368,-1601,-4724,-989,-3794,-735,-3300,-386,-2097,-244,-1667],
    [-116,1435,-90,786,-117,598,-191,385,-244,212,-285,69,-280,-61,-285,-210,-280,-479,-280,-670,-327,-999,-343,-1359,-536,-2141,-817,-2874,-1284,-3630,-2373,-4550,-3441,-5608,-4787,-8036,-11277,-4439,-6163,4787]],
  dark:[[-28,-113,58,-113,58,-525,-26,-522],[-137,-215,-126,-215,-128,-640,-137,-640],[-60,-1640,60,-1640,40,-1850,-80,-1850],[210,-1240,330,-1240,320,-1560,220,-1560],[960,-300,1120,-330,1130,-700,1010,-690],[530,-60,700,-50,690,30,520,20],[-1050,200,-560,150,-500,-500,-1000,-560],[-460,-1500,-350,-1400,-500,-2100,-640,-2100]],
  road:[[270,30,600,-70,1050,-400,1700,-900],[300,150,420,-100,480,-380,360,-470],[480,-400,750,-520,950,-450,1150,-450,1500,-500],[20,-750,8,-950,-26,-1250,-30,-1700,-120,-2600],[-170,-1070,50,-1040,450,-1150,850,-1150,1100,-1240],[190,-690,450,-880,750,-1100,950,-1400,1100,-2000],[-700,600,-650,0,-700,-500,-650,-1000,-700,-2000],[-340,-1020,-900,-950,-2000,-900],[-350,-1020,-400,-1500,-560,-2200],[-300,70,-900,-150,-1600,-200],[300,-110,600,-100,1100,-330],[310,-120,600,-280,1100,-600],[-460,-100,-470,-900,-600,-1500]]};
const AV=[-1390,-1115,-835,-560,-280,0,285,565,700,840,985,1130,1330,1535,1720],HW=[18,14,14,15,15,16,15,15,11,21,11,15,15,17,12],FLOW=[0,1,-1,1,-1,1,-1,1,-1,0,1,-1,1,-1,0];      /* FLOW 1: the cars come towards us */
const ST=80.5,BIG={34:1,42:1,57:1,59:1,66:1,72:1,79:1,86:1,96:1,106:1,110:1,116:1,125:1,135:1,145:1,155:1};
const BWAY=[[0,0],[-280,-1130],[-400,-2170],[-560,-2800],[-620,-4000],[-840,-5000],[-900,-6500],[-900,-9000]],bway=z=>{for(let i=1;i<BWAY.length;i++)if(z>=BWAY[i][1]){const a=BWAY[i-1],b=BWAY[i];return mix(a[0],b[0],(z-a[1])/(b[1]-a[1]))}return-900};
/* the painted sheets: middle x, middle z, half the side */
const SHEET=[[0,-700,640],[200,-3000,3600],[0,-8500,14000],[0,-30000,40000]];

/* ================= shader pieces ================= */
const PLAIN=R.HEAD.replace(/layout\(std140\)[\s\S]*?\n};\n/,'').replace(/vec3 lamps[^\n]*\n/,'');            /* for painting beforehand, when there is no camera yet */
const AIR=`
const vec3 HOR=vec3(.108,.050,.099);
const vec3 LAMP=vec3(1.,.52,.17);
const vec3 TSQ=vec3(1.,.44,.52);
/* they come up behind the square while it unfolds */
float rise(vec2 p){float g=clamp((uEye.w-.72-length(p)*.0005)/1.15,0.,1.);return g*g*(3.-2.*g)+.16*sin(g*3.1416)*g*g;}
/* the lit air between here and there: thick at the bottom, gone at two kilometres */
vec3 air(vec3 c,vec3 p){vec3 v=p-uEye.xyz;float d=length(v),dy=v.y,a=exp(-uEye.y/430.),b=exp(-max(p.y,0.)/430.);if(abs(dy)<1.)dy=1.;
  float t=exp(-d*max(430.*(a-b)/dy,.0)/8500.*(1.+2.2*(1.-smoothstep(18.,21.5,uEye.w))));return c*t+mix(HOR,vec3(.030,.027,.088),smoothstep(.02,.40,-v.y/d))*(1.-t);}
`;
/* ---- what shines on the ground: painted once ---- */
const F_PAINT=`in vec2 uv;out vec4 o;uniform sampler2D uMap;uniform vec4 uBox;uniform float uHas;
const float AV[15]=float[15](${AV.map(v=>v+'.').join(',')});const float HW[15]=float[15](${HW.map(v=>v+'.').join(',')});const float FL[15]=float[15](${FLOW.map(v=>v+'.').join(',')});
const vec3 LAMP=vec3(1.,.52,.17),COOL=vec3(1.,.78,.52);
float T;                                                    /* metres per texel: nothing may be thinner */
float bar(float d,float h){return clamp((h-abs(d))/T+.5,0.,1.)*min(1.,2.*h/T);}
float spot(float q,float r){float s=r*r+T*T*.3;return r*r/s*exp(-q/s);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.1+7.)*.3+noise(p*4.3+19.)*.2;}
float way(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float near(float x,float s){return x-s*floor(x/s+.5);}
vec3 shop(float h){return h<.45?vec3(1.,.72,.40):h<.62?vec3(1.,.90,.74):h<.72?vec3(1.,.16,.32):h<.80?vec3(.18,.62,1.):h<.86?vec3(.25,1.,.55):h<.91?vec3(.72,.28,1.):vec3(1.,.42,.10);}
/* one road: d across, s along, h half width, fl which way the cars go, b how busy */
vec3 road(float d,float s,float h,float fl,float b,vec3 lamp){
  float k=bar(d,h),far=smoothstep(1.3,3.,T);vec3 c=lamp*k*mix(.05,.14,far)*b;float q=near(s,29.),e=abs(d)-h+2.5;
  c+=lamp*(spot(q*q+e*e,6.)*mix(.24,.75,far)+spot(q*q+e*e,1.4)*mix(2.,3.6,far))*b;                                       /* a pool of light under each lamp */
  vec3 car=fl>.5?vec3(1.,.88,.66):fl<-.5?vec3(1.,.10,.045):d>0.?vec3(1.,.10,.045):vec3(1.,.88,.66);float lane=abs(near(d+1.7,3.4));
  c+=car*bar(d,h-4.)*(.55+.45*exp(-lane*lane*1.5))*(.35+.9*noise(vec2(s*.035,floor(d/3.4)*7.)))*mix(.05,.42,far)*b;
  float w=abs(abs(d)-h-.5);c+=shop(hash(vec2(floor(s/9.),h+sign(d)*3.)))*exp(-w*w/(5.+T*T*.4))*(.35+hash(vec2(floor(s/9.),d>0.?1.:2.)))*.5*b*b;
  return c;}
vec3 manhattan(vec2 p,float dark){
  float far=smoothstep(1.3,3.,T);vec3 c=vec3(.004,.003,.007);float n=45.-p.y/80.5,k=floor(n+.5),q=p.y+(k-45.)*80.5;bool park=dark>.5&&p.x>-300.;
  vec2 cq=(p-vec2(250.,-350.))/1000.;float busy=.50+.75*exp(-dot(cq,cq))+.18*noise(p*.004),ts=smoothstep(-820.,-150.,p.y);
  vec3 lamp=mix(LAMP,COOL,smoothstep(.5,.75,noise(p*.0016+3.))*smoothstep(-300.,-1500.,p.y));
  if(!park){c+=LAMP*.022*(1.-far);
    bool big=k==34.||k==42.||k==57.||k==59.||k==66.||k==72.||k==79.||k==86.||k==96.||k==106.||k==110.||k==116.||k==125.||k==135.||k==145.||k==155.;
    c+=road(q,p.x,big?14.:7.,big?0.:mod(k,2.)*2.-1.,(big?1.:mix(.55,.85,smoothstep(1.3,3.,T)))*busy,lamp);
    for(int i=0;i<15;i++){float h=HW[i],d=p.x-AV[i];if(abs(d)<h+30.&&!(p.y<-1120.&&p.y>-5240.&&(i==5||i==6)))c+=road(d,p.y,h,FL[i],busy*(i==5&&p.y>-1130.?1.2:1.),lamp);}
    float b=min(min(min(way(p,vec2(0,0),vec2(-280,-1130)),way(p,vec2(-280,-1130),vec2(-400,-2170))),min(way(p,vec2(-400,-2170),vec2(-560,-2800)),way(p,vec2(-560,-2800),vec2(-620,-4000)))),min(min(way(p,vec2(-620,-4000),vec2(-840,-5000)),way(p,vec2(-840,-5000),vec2(-900,-6500))),way(p,vec2(-900,-6500),vec2(-900,-9000))));
    c+=road(b,p.y,p.y>-1130.?15.:12.,0.,busy*1.25,lamp);
    for(int i=0;i<2;i++){float d=i==0?p.x:p.x-p.y*.2478,h=16.,u=floor(p.y/12.),f=smoothstep(0.,1.,fract(p.y/12.)),g=d>0.?3.:8.;vec3 l=mix(shop(.6*hash(vec2(u,g))+.2),shop(.6*hash(vec2(u+1.,g))+.2),f),r=mix(shop(.79*hash(vec2(u+40.,g))),shop(.79*hash(vec2(u+41.,g))),f);
      if(p.y>-1130.||i==0)c+=ts*bar(d,h)*(l*l*exp(-max(h-abs(d),0.)*.16)*.62+r*r*.05);}                  /* the colours of the signs on the wet road */
    if(T<1.5&&p.y>-1120.){float d=p.x,m=bar(near(d,3.4),.10)*step(abs(d),12.)*step(.45,fract(p.y/9.));float z=bar(abs(q)-11.5,1.5)*smoothstep(.2,.4,abs(fract(d/1.5)-.5))*bar(d,15.);c+=vec3(1.,.86,.66)*(m*.10+z*.17)*step(9.,abs(q));}
    vec2 g=p/vec2(11.,9.),h=floor(g),f=(fract(g)-.5)*vec2(11.,9.)+(vec2(hash(h+3.),hash(h+9.))-.5)*5.;c+=step(.80,hash(h))*spot(dot(f,f),1.5)*shop(hash(h+31.)*.62)*.9*step(3.,T);
    c*=mix(.72,2.7,far);
  }else{                                                                 /* Central Park: lamps along the drives and paths, the rink */
    vec2 e=(p-vec2(150.,-3190.))/vec2(330.+40.*sin(p.y*.004),1930.);float r=abs(length(e+(vec2(noise(p*.004),noise(p*.004+9.))-.5)*.25)-1.)*300.,s=near(p.y,38.);
    c+=LAMP*(spot(r*r*.5+s*s,5.)*.3+spot(r*r*.5+s*s,1.5)*1.8);
    float m=abs(noise(p*.0065)-.5)*150.;vec2 h=floor(p/24.),f=fract(p/24.)*24.-12.+(vec2(hash(h),hash(h+5.))-.5)*10.;c+=COOL*step(.45,hash(h+2.))*(1.-smoothstep(3.,14.,m))*(spot(dot(f,f),1.4)*2.6+spot(dot(f,f),6.)*.22);
    float tr=abs(p.y+1690.+30.*sin(p.x*.012));tr=min(tr,abs(p.y+2180.+36.*sin(p.x*.010)));tr=min(tr,abs(p.y+2740.+30.*sin(p.x*.011+1.)));tr=min(tr,abs(p.y+3300.));tr=min(tr,abs(p.y+4180.+30.*sin(p.x*.012+2.)));
    float z=near(p.x,30.);c+=LAMP*(bar(tr,5.)*.10+spot(tr*tr+z*z,2.)*2.2+spot(tr*tr+z*z,8.)*.3);
    e=(p-vec2(330.,-1390.))/vec2(44.,26.);c+=vec3(.62,.82,1.)*(1.-smoothstep(.9,1.1,length(e)))*1.3+vec3(.5,.7,1.)*exp(-dot(e,e)*.35)*.22;
    c+=vec3(1.,.78,.5)*bar(p.x-540.,18.)*bar(p.y+2990.,110.)*.5;
    c+=vec3(.0035,.006,.004)*fbm(p*.05);}
  return c;}
/* everywhere else: neighbourhoods of about two kilometres, each with its own grid */
vec3 town(vec2 p,float dark){
  vec2 g=p/1750.,b=floor(g),id=vec2(0);float m=9.,m2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=b+vec2(i,j);vec2 s=c+.5+(vec2(hash(c),hash(c+17.))-.5)*.8-g;float d=dot(s,s);if(d<m){m2=m;m=d;id=c;}else if(d<m2)m2=d;}
  float a=hash(id+5.)*1.5708,far=length(p-vec2(0.,-1500.))/1000.,dens=(.30+.95*exp(-far/9.)+.25*exp(-far/45.))*(.35+1.1*smoothstep(.25,.72,fbm(p*.00052+4.)))*(.65+.7*hash(id+3.));dens*=1.-.93*dark;
  mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 q=r*p,B=mix(vec2(74.,205.),vec2(62.,250.),hash(id+8.));
  vec3 lamp=mix(LAMP,COOL,smoothstep(.5,.75,hash(id+2.)*.6+.4*noise(p*.001)));
  float x=near(q.x,B.x),y=near(q.y,B.y),ix=floor(q.x/B.x+.5),iy=floor(q.y/B.y+.5),lx=near(q.y+17.*mod(ix,2.),36.),ly=near(q.x,36.);bool ma=mod(ix,6.)==0.,mb=mod(iy,3.)==0.;
  vec3 c=vec3(.006,.004,.008)*dens;
  c+=lamp*dens*((bar(x,ma?11.:5.)*(ma?.42:.10)+bar(y,mb?11.:5.)*(mb?.42:.10))+(spot(x*x+lx*lx,1.7)*(ma?4.6:3.2)+spot(y*y+ly*ly,1.7)*(mb?4.6:3.2))*1.15+(spot(x*x+lx*lx,8.)+spot(y*y+ly*ly,8.))*.20);
  float w=ma?x:y;if(ma||mb)c+=(w>0.?vec3(1.,.12,.05):vec3(1.,.9,.7))*bar(w,7.)*.30*dens*noise(q*.03);
  vec2 h=floor(q/15.),f=(fract(q/15.)-.5)*15.+(vec2(hash(h+3.),hash(h+9.))-.5)*8.;c+=step(1.-.34*min(dens,1.),hash(h))*spot(dot(f,f),1.9)*shop(hash(h+31.)*.63)*2.1;
  h=floor(q/70.);f=(fract(q/70.)-.5)*70.;c+=step(1.-.05*dens,hash(h+77.))*(spot(dot(f,f),12.)*1.5)*shop(hash(h+41.));        /* here and there a petrol station, a car park, a playing field */
  c+=lamp*bar((sqrt(m2)-sqrt(m))*1750.,14.)*.5*dens;
  return c*1.7;}
void main(){
  T=uBox.w;vec2 p=uBox.xy+(uv*2.-1.)*vec2(uBox.z,-uBox.z);vec3 m=uHas>.5?texture(uMap,uv).rgb:vec3(1.,step(p.y,-1130.)*step(-280.,p.x)*step(p.x,580.),0.);
  float land=uHas>.5?smoothstep(.22,.44,m.r+(noise(p*.02)-.5)*.10):1.;vec3 c=vec3(0);
  if(land>0.)c=(m.r>.84?manhattan(p,m.g):town(p,m.g))*land;
  c+=mix(vec3(1.,.50,.16),vec3(1.,.78,.50),noise(p*.0009))*m.b*(.75+.6*noise(p*.02))*1.2*mix(.35,1.,land);
  float w=1.-land;if(m.r>.84&&m.g>.5){                          /* the waters of the park */
    vec2 a=(p-vec2(180.,-3590.))/vec2(300.,280.),b=(p-vec2(-20.,-2350.))/vec2(170.,95.);float k=max(1.-smoothstep(.95,1.,length(a)+.05*sin(atan(a.y,a.x)*3.)),1.-smoothstep(.9,1.,length(b)+.18*sin(atan(b.y,b.x)*3.+1.)));w=max(w,k);c*=1.-k;}
  o=vec4(min(c/6.,vec3(1.)),w);}`;

/* ---- the sheet itself ---- */
const V_GROUND='layout(location=0) in vec2 a;out vec3 w;void main(){w=vec3(a.x,-.04,a.y);gl_Position=uVP*vec4(w,1.);}';
const SHEETS=`uniform sampler2D uS0,uS1,uS2,uS3;uniform vec4 uB[4];
vec2 at(vec4 b,vec2 p){return vec2(p.x-b.x,b.y-p.y)/b.z*.5+.5;}
float inside(vec2 u){vec2 e=min(u,1.-u);return smoothstep(0.,.04,min(e.x,e.y));}
`;
const F_GROUND=SHEETS+AIR+`in vec3 w;out vec4 o;
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=w.xz,X=dFdx(p)*vec2(.5,-.5),Y=dFdy(p)*vec2(.5,-.5);
  vec2 u=at(uB[3],p);vec4 c=textureGrad(uS3,u,X/uB[3].z,Y/uB[3].z);
  u=at(uB[2],p);float k=inside(u);if(k>0.)c=mix(c,textureGrad(uS2,u,X/uB[2].z*.8,Y/uB[2].z*.8),k);
  u=at(uB[1],p);k=inside(u);if(k>0.)c=mix(c,textureGrad(uS1,u,X/uB[1].z*.8,Y/uB[1].z*.8),k);
  u=at(uB[0],p);k=inside(u)*(1.-smoothstep(.9,2.6,uView.w*length(w-uEye.xyz)));if(k>0.)c=mix(c,textureGrad(uS0,u,X/uB[0].z,Y/uB[0].z),k);
  vec3 v=w-uEye.xyz;float d=length(v);v/=d;vec3 e=c.rgb*6.;
  if(c.a>.01){                                              /* water: long shaking streaks of the lights on the other side */
    vec2 h=normalize(v.xz+1e-5),n=vec2(-h.y,h.x);float g=max(-v.y,.0),f=.03+.97*pow(1.-min(g,1.),4.),px=uView.w*d;
    float r=noise(vec2(dot(p,n)*.09,dot(p,h)*.022+uEye.w*.5))*.65+noise(p*.05+uEye.w*.3)*.35;r=mix(r,.5,smoothstep(6.,30.,px));
    vec3 s=vec3(0);float L=60./max(g,.12);for(int i=0;i<5;i++){float q=(float(i)+.6)*(.6+float(i)*.55);vec4 z=textureLod(uS2,at(uB[2],p+h*L*q+n*(r-.5)*26.*q),1.6+float(i)*.45);s+=z.rgb*(1.-smoothstep(.6,1.,z.a))*(1.5-float(i)*.27);}
    e+=(vec3(.0024,.0030,.0085)+HOR*f*.35+s*vec3(1.,.86,.80)*f*(.10+3.6*r*r*r)*mix(1.4,5.,smoothstep(.75,.15,g)))*c.a;}
  e+=vec3(.010,.007,.012)*(1.-c.a);
  o=vec4(air(e,w),1.);}`;

/* ---- houses ---- */
const V_HOUSE=AIR+`layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec4 I;layout(location=3) in vec4 J;
flat out vec4 vI;flat out vec3 vN;flat out vec3 vL;out vec3 vP;out vec2 vU;flat out vec2 vZ;
void main(){
  float g=rise(I.xy);
  vec3 p=vec3(I.x+a.x*J.x,(I.z+a.y*I.w)*g,I.y+a.z*J.y);vP=p;vN=b;vI=vec4(J.z,J.w,I.z,I.w);
  vU=vec2(b.x!=0.?(a.z+.5)*J.y:(a.x+.5)*J.x,p.y);vZ=vec2(b.x!=0.?J.y:J.x,I.z+I.w);if(b.y>.5){vU=(a.xz+.5)*J.xy;vZ=J.xy;}
  vL=lamps(vec3(I.x,I.z+I.w*.6,I.y),b,.35)*.5+vec3(.038,.050,.110)*max(dot(b,normalize(vec3(-.55,.62,.55))),0.)+vec3(.009,.010,.030);
  gl_Position=uVP*vec4(p,1.);}`;
const F_HOUSE=AIR+`uniform sampler2DArray uPics;uniform float uPicN;flat in vec4 vI;flat in vec3 vN;flat in vec3 vL;in vec3 vP;in vec2 vU;flat in vec2 vZ;out vec4 o;
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
/* how much of a pixel w wide around x is covered by the stripe a..b of every cell */
float comb(float x,float w,float a,float b){vec2 e=vec2(x+w*.5,x-w*.5);vec2 i=floor(e)*(b-a)+clamp(fract(e)-a,0.,b-a);return clamp((i.x-i.y)/w,0.,1.);}
vec3 tone(float h,float k){vec3 c=mix(vec3(1.,.50,.17),vec3(1.,.76,.48),smoothstep(.0,.75,h+k*.5-.2));return mix(c,vec3(.62,.83,1.),smoothstep(.72,.95,h*.55+k*.55));}
vec3 paint(float sd){float h=hash(sd*4.1);return h<.40?vec3(1.,.63,.27):h<.62?vec3(1.,.86,.64):h<.80?vec3(.30,.55,1.):h<.92?vec3(1.,.22,.48):vec3(.56,.32,1.);}
vec3 neon(float h){return h<.22?vec3(1.,.55,.05):h<.42?vec3(1.,.03,.24):h<.58?vec3(.01,.56,1.):h<.70?vec3(.20,.05,1.):h<.82?vec3(1.,.045,.03):h<.92?vec3(1.,.80,.45):vec3(.02,.65,.20);}
/* signs and screens go on for half a mile along Seventh Avenue and Broadway */
vec4 signs(float sd,vec2 u,float y,float px){float z=vP.z,r=smoothstep(-820.,-150.,z);if(r<=0.||y>58.)return vec4(0);float a=max(exp(-max(abs(vP.x)-18.,0.)*.09),exp(-max(abs(vP.x-z*.2478)-17.,0.)*.09));
  vec2 g=u/vec2(12.5,8.5)+vec2(hash(sd)*3.,0.),i=floor(g),f=fract(g);float wide=1.;if(hash(vec2(floor(g.x*.5),i.y)+sd*5.)>.5){g.x*=.5;i.x=floor(g.x)+91.;f.x=fract(g.x);wide=2.;}float h=hash(i+sd*31.),m=step(h,r*a*1.05*step(y,22.+44.*hash(sd*8.)))*step(.05,f.x)*step(f.x,.95)*step(.06,f.y)*step(f.y,.94);
  float k=h*57.3+uEye.w*.35,q=noise(f*vec2(4.,3.)+k)*.7+.3*sin((f.x+f.y*.7)*9.+k*2.);vec3 c=mix(neon(fract(h*91.7+floor(k*.4)*.37)),neon(fract(h*37.1+floor(k*.4)*.61)),smoothstep(.25,.75,q));
  if(uPicN>0.&&fract(h*19.3)<.94){vec2 a=vec2(12.5*wide,8.5);a=a.x>a.y?vec2(1.,a.y/a.x):vec2(a.x/a.y,1.);c=textureLod(uPics,vec3((f-.5)*vec2(a.x,-a.y)*.94+.5,mod(floor(h*911.+floor(uEye.w*.4+h*7.)),uPicN)),log2(max(float(textureSize(uPics,0).x)*px/(12.5*wide),1.))).rgb*1.35;}
  return vec4(c*(.75+.9*fract(h*13.)),m);}
vec3 heaven(float y){return mix(vec3(.006,.006,.018),HOR,exp(-max(y,0.)*6.))+vec3(.16,.075,.035)*smoothstep(.0,-.6,y);}
/* the screens of the square on the walls around it */
vec3 screens(vec3 n){vec3 q=vec3(clamp(vP.x,-30.,30.),30.,clamp(vP.z,-120.,20.))-vP;float l=dot(q,q);return TSQ*(1.+.45*cos(vP.x*.03+vP.y*.05+uEye.w*.9+vec3(0.,2.1,4.2)))*1.5*max(dot(n,q)/sqrt(l)*.8+.2,0.)/(1.+l/1900.);}
void main(){
  float sd=vI.x,st=vI.y;vec3 c;vec3 V=normalize(uEye.xyz-vP);
  vec2 W=max(abs(dFdx(vU))+abs(dFdy(vU)),vec2(.002));float y=max(vP.y,0.),wm=max(W.x,W.y);
  if(vN.y>.5){                                                /* a roof: tar and gravel, a parapet, machines, now and then a lamp */
    vec2 e=min(vU,vZ-vU);float r=min(e.x,e.y);float alb=(.07+.11*hash(sd*7.1))*(.65+.7*noise(vU*.35+sd*9.)*step(wm,2.)+.35*step(2.,wm));
    float par=clamp((.55-r)/wm+.5,0.,1.)*min(1.,.55/wm);vec2 g=vU/vec2(4.6,3.7)+hash(sd)*3.,q=fract(g);float n=hash(floor(g)+sd*3.),z=clamp((.14+.22*fract(n*9.)-abs(q.x-.5))*4.6/wm+.5,0.,1.)*clamp((.30-abs(q.y-.5))*3.7/wm+.5,0.,1.)*step(.80,n)*step(2.2,r);z=mix(z,.06,smoothstep(1.2,4.,wm));
    float duct=clamp((.35-abs(vU.y-vZ.y*(.25+.5*hash(sd+6.))))/wm+.5,0.,1.)*min(1.,.7/wm)*step(2.,r)*step(.5,hash(sd*4.));
    vec3 l=vL+screens(vN)*.7;c=l*(alb+par*.24+z*(.07+.22*fract(n*31.))+duct*.2);
    c+=LAMP*(par*.10+.010)*exp(-y/26.);
    float h=hash(sd*13.7);if(h>.80){vec2 z=(vU-vZ*vec2(hash(sd+1.),hash(sd+2.)));c+=tone(hash(sd+5.),.2)*(exp(-dot(z,z)*.05)*.16+exp(-dot(z,z)*.8)*.9);}
    if(st>3.5&&st<4.5)c+=paint(sd)*.012;
  }else{
    vec2 S=st<.5?vec2(2.15,3.25):st<1.5?vec2(1.55,3.9):st<2.5?vec2(2.7,3.15):vec2(3.,3.);if(st>4.5)S=vec2(5.2);
    vec4 r=st<.5?vec4(.25,.75,.24,.78):st<1.5?vec4(.04,.96,.20,.80):st<2.5?vec4(.06,.94,.12,.90):vec4(.2,.8,.2,.8);
    vec2 u=vU/S,w=W/S,id=floor(u);float glass=st>.5&&st<2.5?1.:0.,fine=1.-smoothstep(.15,.6,max(w.x,w.y));
    vec3 alb=glass>.5?vec3(.05,.055,.07)*(.7+.9*hash(sd*5.9)):st>4.5?vec3(.42,.42,.46):mix(vec3(.23,.18,.15),vec3(.19,.20,.23),hash(sd*3.3))*(.45+.8*hash(sd*5.9));
    if(st<.5){alb*=.72+.5*noise(vec2(vU.x*.10+sd*40.,vU.y*.03))+.16*(noise(vU*vec2(1.3,.4))-.5)*fine;                                 /* stained by the weather; piers, ledges, a cornice */
      alb*=1.+.28*(comb(u.x*.3333,w.x*.3333,.0,.09)-.09)+.35*(comb(u.y/9.,w.y/9.,.0,.035)-.035);alb*=1.+1.1*clamp((1.1-(vZ.y-vU.y))/W.y+.5,0.,1.);}
    else if(glass>.5)alb*=1.+.4*(comb(u.y,w.y,.94,1.)+comb(u.x,w.x,.0,.05));
    vec3 lamp=LAMP*(1.7*exp(-y/12.)+.26*exp(-y/52.))*(.55+.9*noise(vec2(vU.x*.055+sd*7.,1.)))*mix(.55,1.,exp(-dot(vP.xz,vP.xz)*3e-7));
    vec3 l=vL+lamp+screens(vN);c=alb*l;
    /* the sky and the street in the glass, every pane a little crooked */
    float f=pow(1.-clamp(dot(vN,V),0.,1.),4.);vec3 ref=reflect(-V,vN);float ry=ref.y+(hash(id+sd*7.)-.5)*.22*fine;vec3 mirror=heaven(ry)*(.10+.9*f)*(glass>.5?1.:.6)+lamp*.02;
    if(st<2.8||st>4.5){
      float cov=comb(u.x,w.x,r.x,r.y)*comb(u.y,w.y,r.z,r.w);c=mix(c,mirror+l*.008,cov);
      /* which windows are lit; when a window is smaller than a pixel, groups of them stand for it */
      float L=max(0.,log2(max(w.x,w.y)*1.7)),l0=floor(L);float p=st<.5?.27:st<1.5?.36:.30;p*=.30+1.4*hash(sd*2.7);vec3 s=vec3(0);float tone0=hash(sd*9.3);
      for(int i=0;i<2;i++){float l=l0+float(i),z=exp2(l),am=pow(.90,l);vec2 g=floor(id/z);float h=hash(vec3(g,sd*61.)),fh=hash(vec3(floor(id.y/z),sd*17.,3.)),pp=p;
        if(st>.5&&st<1.5)pp=mix(p,fh<p?.90:.05,am);
        float v=fract(h*77.7),on=l<.5?step(h,pp)*(.22+1.5*v*v*v+.35*v):mix(.8,smoothstep(1.-pp*.9-.16,1.,h)*5.2,am*.92)*pp*.95;
        s+=tone(tone0,fract(h*33.3)*.5+.25*fh)*on*(i==0?1.-(L-l0):L-l0);}
      vec2 q=vec2((fract(u.x)-r.x)/(r.y-r.x),(fract(u.y)-r.z)/(r.w-r.z));float hb=hash(id+sd*23.),lampshade=mix(1.,(.55+.75*smoothstep(0.,1.,q.y))*(q.y>1.-.6*hb*hb?.45:1.)*(.8+.4*noise(vU*vec2(2.7,1.9)+hb*50.)),fine);        /* brighter below the ceiling; blinds; what stands in the room */
      c+=s*cov*lampshade*(st>4.5?.75:1.15);
      if(vI.w>90.&&vI.z>1.){float k=hash(sd*21.3);if(k>.80){float e=min(vU.x,vZ.x-vU.x);c+=neon(fract(k*77.))*clamp((.7-e)/W.x+.5,0.,1.)*min(1.,1./W.x)*1.5;}}                       /* a few towers wear a line of light for the night */
      c+=tone(hash(sd+4.),.3)*step(y,5.)*(.35+.5*noise(vec2(vU.x*.18,sd)))*step(vI.z,1.);                          /* shops */
      vec4 g=signs(sd,vU,y,wm);c=mix(c,g.rgb,g.a);
    }else if(st>3.5){                                         /* a crown in floodlight */
      float t=clamp((y-vI.z)/max(vI.w,1.),0.,1.);c+=paint(sd)*(.07+.95*exp(-t*3.2)*(1.-exp(-t*30.)*.4))*(.80+.20*comb(vU.x/3.1,W.x/3.1,.3,.8))*(.75+.5*noise(vU*vec2(.45,.12)+sd));
      float cov=comb(vU.x/3.1,W.x/3.1,.36,.64)*comb(t*max(1.,floor(vI.w/6.)),W.y/6.,.12,.72);c=mix(c,vec3(1.,.80,.52)*.75,cov*.8);}
  }
  o=vec4(air(c,vP),1.);}`;

/* ---- small lights ---- */
/* A: x,y,z, size in metres; B: colour, kind (0 stands, 1 drives along z, 2 along x, 3 blinks, 4 traffic light); C: phase, speed, from, length of its way */
const V_LIGHT=AIR+`layout(location=0) in vec2 a;layout(location=1) in vec4 A;layout(location=2) in vec4 B;layout(location=3) in vec4 C;uniform mat4 uWas;uniform float uDt;
out vec2 q;flat out vec3 z;flat out vec3 col;
vec3 pos(float t){vec3 p=A.xyz;if(B.w>.5&&B.w<2.5){float s=C.z+mod(C.x*C.w+C.y*t,C.w);if(B.w<1.5)p.z=s;else p.x=s;}else p.y*=rise(p.xz);return p;}
void main(){
  vec3 p=pos(uEye.w);vec4 c=uVP*vec4(p,1.),e=uWas*vec4(pos(uEye.w-uDt),1.);vec2 H=uView.yz*.5;col=B.rgb;
  if(c.w<1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(B.w>.5&&B.w<2.5){vec3 v=uEye.xyz-p;float f=(B.w<1.5?v.z:v.x)*sign(C.y)/length(v);col=mix(vec3(1.,.085,.035)*.8,vec3(1.,.90,.72)*1.25,smoothstep(-.12,.20,f))*B.r;
    float s=B.w<1.5?p.z:p.x;col*=smoothstep(0.,40.,s-C.z)*smoothstep(0.,40.,C.z+C.w-s);if(abs(p.x)<142.&&p.z>-142.)col*=0.;}
  else if(B.w>2.5&&B.w<3.5)col*=.12+smoothstep(.80,.88,sin(uEye.w*2.6+C.x*6.283));
  else if(B.w>3.5&&B.w<4.5){float s=fract(C.x-uEye.w*.05);col=(s<.55?vec3(.10,1.,.50):s<.62?vec3(1.,.55,.05):vec3(1.,.07,.04))*B.r;}
  vec2 s=c.xy/c.w*H,o=e.w>1.?e.xy/e.w*H:s,d=s-o;float l=length(d);d=l>.01?d/l:vec2(1,0);l=min(l,uView.z*(B.w>2.5?.008:.028));
  float r=A.w/(uView.w*c.w),k=max(r,1.05);col*=pow(r/k,1.6)*pow(2.*k/(l+2.*k),.62);k*=2.2;float two=B.w>.5&&B.w<2.5?smoothstep(1.6,3.2,r)*.42:0.;
  vec2 m=s-d*l*.5;q=vec2(a.x*(l*.5+k),a.y*k);z=vec3(l*.5,k,two);m+=d*q.x+vec2(-d.y,d.x)*q.y;gl_Position=vec4(m/H*c.w,c.z,c.w);
  col*=smoothstep(.6,1.6,uEye.w)*exp(-c.w*430.*(1.-exp(-uEye.y/430.))/max(uEye.y,1.)/8500.);}`;
const F_LIGHT='in vec2 q;flat in vec3 z;flat in vec3 col;out vec4 o;void main(){vec2 p=vec2(max(abs(q.x)-z.x,0.),q.y)/z.y;p.x=mix(p.x,abs(q.x/z.y),step(.01,z.z))-z.z;float d=dot(p,p);o=vec4(col*max(exp(-d*(4.5+z.z*22.))-.011,0.),0.);}';
/* ---- the cars themselves on the two avenues we fly over; every other one is a yellow cab ---- */
const V_CAR=AIR+`layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec4 A;layout(location=3) in vec4 C;flat out vec3 n;out vec3 w,k;flat out float s;
void main(){float g=sign(C.y);vec3 p=vec3(a.x,a.y,a.z*g);s=A.w;n=vec3(b.x,b.y,b.z*g);k=a;w=vec3(A.x+p.x,p.y,C.z+mod(C.x*C.w+C.y*uEye.w,C.w)+p.z-1.9*g);if(w.z>-143.||C.z+C.w<w.z+6.)w.y=-3.;gl_Position=uVP*vec4(w,1.);}`;
const F_CAR=AIR+`flat in vec3 n;in vec3 w,k;flat in float s;out vec4 o;void main(){float h=hash(s*7.7);vec3 c=h<.52?vec3(.85,.42,.02):h<.72?vec3(.03):h<.88?vec3(.45,.46,.5):vec3(.30,.02,.03);if(k.y>1.02&&abs(n.y)<.5)c=vec3(.02);
  vec3 l=vec3(.10,.09,.13)+LAMP*(.55+.45*cos(w.z*.2167))*.9+TSQ*.35*(.5+.5*sin(w.z*.11+w.x));c*=l*(n.y>.5?1.:.55);if(n.z*sign(k.z)>.5&&abs(k.y-.65)<.14&&abs(abs(k.x)-.62)<.2)c+=k.z>0.?vec3(3.,2.7,2.2):vec3(2.4,.16,.07);if(h<.52&&k.y>1.52)c+=vec3(1.,.8,.4)*.5;o=vec4(air(c,w),1.);}`;
/* the light that hangs in the air over the square */
const V_GLOW='uniform vec4 uAt;out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vec4 c=uVP*vec4(uAt.xyz,1.);c.xy+=q*vec2(uP[0][0],uP[1][1])*uAt.w;gl_Position=c.w<uAt.w*.1?vec4(2.,2.,2.,1.):vec4(c.xy/c.w,0.,1.);}';
const F_GLOW='in vec2 q;out vec4 o;uniform vec3 uCol;void main(){float d=dot(q,q);if(d>1.)discard;float a=1.-d;o=vec4(uCol*a*a*a*(.35+.65/(1.+d*14.)),0.);}';

/* ---- cloud ---- */
const F_NOISE=`in vec2 uv;out vec4 o;uniform float uZ;
float vh(ivec3 c,int n){c=((c%n)+n)%n;return hash(vec3(c)+.5);}
float vn(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);float a[8];for(int k=0;k<8;k++)a[k]=vh(i+ivec3(k&1,(k>>1)&1,k>>2),n);
  return mix(mix(mix(a[0],a[1],f.x),mix(a[2],a[3],f.x),f.y),mix(mix(a[4],a[5],f.x),mix(a[6],a[7],f.x),f.y),f.z);}
float wo(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p);float m=9.;for(int k=0;k<27;k++){ivec3 g=ivec3(k%3-1,(k/3)%3-1,k/9-1);ivec3 c=((i+g)%n+n)%n;vec3 h=vec3(hash(vec3(c)+.5),hash(vec3(c)+17.5),hash(vec3(c)+41.5));vec3 d=vec3(g)+h-f;m=min(m,dot(d,d));}return 1.-sqrt(min(m,1.));}
void main(){vec3 p=vec3(uv,uZ);float a=vn(p,4)*.5+vn(p,8)*.27+vn(p,16)*.15+vn(p,32)*.08,b=wo(p,5)*.6+wo(p,10)*.28+wo(p,20)*.12;o=vec4(clamp((a-.5)*1.7+.5,0.,1.),b,0.,1.);}`;
const F_CLOUD=SHEETS+`in vec2 uv;out vec4 o;uniform highp sampler3D uN;uniform mat4 uInv;uniform vec4 uK;
const vec3 DEEP=vec3(.0427,.0478,.1068);                      /* becomes display-linear (.050,.056,.125) on the film */
/* how thick the cloud is: torn rags from five hundred metres, a broken layer above fifteen hundred, closed above twenty-four hundred */
float body(vec3 p,float lod){
  float y=p.y,cov=.28*smoothstep(420.,800.,y)+.15*smoothstep(1100.,1700.,y)+.15*smoothstep(1800.,2500.,y)+.10*smoothstep(2500.,3100.,y);if(cov<=0.)return 0.;
  vec4 a=textureLod(uN,p*vec3(1.,1.3,1.)/2300.+vec3(.13,.0,.37),lod);if(a.r*.60+a.g*.32+.33<.95-cov&&y>1700.)return 0.;vec4 b=textureLod(uN,p.zyx*vec3(1.,1.2,1.)/690.,lod);float low=1.-smoothstep(900.,1700.,y),n=mix(a.r*.60+a.g*.32+b.g*.20+(b.r-.5)*.22,.10+a.r*.34+a.g*.16+b.g*.34+(b.r-.5)*.42,low);
  if(lod<.5)n+=(textureLod(uN,p.yxz/215.,0.).g-.5)*mix(.18,.40,low);
  return clamp((n-(.95-cov))*3.6,0.,1.);}
void main(){
  vec2 s=uv*2.-1.;vec4 e=uInv*vec4(s,1.,1.);vec3 v=normalize(e.xyz/e.w-uEye.xyz);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  const int N=22;float t0=0.,T=1.;vec3 c=vec3(0);vec3 moon=normalize(vec3(-.35,.8,.35));
  float far=v.y<-.02?min(3600.,(uEye.y-380.)/-v.y):3600.;
  for(int i=0;i<N;i++){if(float(i)>=uK.z)break;
    float k=(float(i)+1.)/uK.z,t1=far*(k*k*.88+.12*k),dt=t1-t0,t=mix(t0,t1,.25+.5*j);t0=t1;vec3 p=uEye.xyz+v*t;if(p.y<400.)break;
    float d=body(p,0.);if(d<.004)continue;
    float up=body(p+moon*190.,1.),dn=p.y<2300.?body(p-vec3(0.,150.,0.),1.):1.;
    vec3 g=textureLod(uS2,at(uB[2],p.xz),6.).rgb*6.;
    float a=1.-exp(-d*d*dt*.024*mix(.12,1.,smoothstep(60.,620.,t))),sh=exp(-up*3.);            /* right in front of the lens it is thinner than it should be, or there would be nothing to see */
    vec3 l=(g*vec3(.95,.62,.42)+vec3(.030,.013,.010))*exp(-dn*3.)*exp(-max(p.y-800.,0.)/700.)+vec3(.105,.135,.27)*sh*smoothstep(400.,1800.,p.y)*(1.+2.2*smoothstep(2100.,2900.,p.y))+DEEP*mix(.20,.42,smoothstep(900.,2600.,p.y));
    c+=T*a*l;T*=1.-a;if(T<.02)break;}
  float a=1.-T;c=a>.001?c/a:DEEP;
  c=mix(c,DEEP,uK.x);a=mix(a,1.,uK.w);o=vec4(c*a,a);}`;
const F_OVER='in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 X;void main(){vec4 c=texture(uT,uv+X*vec2(.5,.5))+texture(uT,uv+X*vec2(-.5,.5))+texture(uT,uv+X*vec2(.5,-.5))+texture(uT,uv+X*vec2(-.5,-.5));o=c*.25;}';

/* ================= building the houses ================= */
const span=z=>{let a=1e9,b=-1e9;const q=MAP.man,n=q.length;for(let i=0;i<n;i+=2){const x0=q[i]*10,z0=q[i+1]*10,x1=q[(i+2)%n]*10,z1=q[(i+3)%n]*10;if((z0-z)*(z1-z)<=0&&z0!==z1){const x=x0+(x1-x0)*(z-z0)/(z1-z0);a=Math.min(a,x);b=Math.max(b,x)}}return[a,b]};
let H=[],tanks=[],beacons=[],keep=[],dry=false;                             /* keep: the ground that landmarks stand on; dry: only find out where that is */
/* s: 0 stone, 1 office glass, 2 flats in glass, 3 bare, 4 crown in floodlight, 5 the white pencil with its square windows */
const box=(x,z,w,d,y,h,s,seed)=>{if(!dry)H.push([x,z,y,h,w,d,seed,s])};
function stack(x,z,w,d,list,seed){let y=0;list.forEach(a=>{box(x,z,w*a[0],d*a[1],y,a[2],a[3],seed);y+=a[2]});return y}
function house(x,z,w,d,h,s,r,close){
  const q=r();if(!dry&&keep.length&&keep.some(k=>Math.abs(k[0]-x)<(k[2]+w)/2&&Math.abs(k[1]-z)<(k[3]+d)/2)){box(x,z,w,d,0,Math.min(h,12+q*13),0,q);return}
  if(h<42){box(x,z,w,d,0,h,s,q);if(close&&w>10)box(x+(r()-.5)*w*.5,z+(r()-.5)*d*.4,3+r()*5,3+r()*5,h,2.5+r()*2.5,3,q)}
  else if(h<92||(s===0&&h<120)){const k=.62+.2*r();box(x,z,w,d,0,h*k,s,q);box(x,z,w*.80,d*.76,h*k,h*(1-k),s,q);if(close)box(x+w*.1*(r()-.5),z,w*.3,d*.3,h,5+4*r(),3,q)}
  else if(s===0){const lit=r()<.4;stack(x,z,w,d,[[1,1,h*.42,0],[.80,.80,h*.27,0],[.60,.62,h*.19,0],[.42,.44,h*.12,lit?4:0],[.2,.2,h*.06,lit?4:3]],q)}
  else{const p=16+r()*16,a=clamp(38/w,.5,.92),b=clamp(40/d,.6,.94),lit=r()<.22;box(x,z,w,d,0,p,s,q);box(x,z,w*a,d*b,p,h-p,s,q);box(x,z,w*a*(lit?1:.7),d*b*(lit?1:.7),h,lit?5:7,lit?4:3,q+.1);
    if(close&&w*a<w-9)box(x+w*.36,z,5,8,p,3,3,q)}
  if(close&&z>-520&&Math.abs(x)<330&&w>16){const y=h<42?h:h<92||(s===0&&h<120)?h:0;if(y)for(let i=0;i<7;i++){const k=h<42?.86:.62,a=(r()-.5)*w*k,b=(r()-.5)*d*k,l=r()<.35;box(x+a,z+b,l?1.2:1.5+r()*3.4,l?5+r()*8:1.5+r()*3,y,l?.9:1+r()*2.4,3,q+i*.37)}}      /* what stands about on the nearest roofs */
  if(close&&s===0&&h<150&&r()<.6)tanks.push([x-w*.22,z+d*.12*(r()-.5),h<42?h:h<120?h*.62-1:h*.42,7.5+r()*2,4.4+r(),4.4+r(),q,3]);
  if(h>150)beacons.push([x,h+12,z,r()])}
async function houses(){
  dry=true;landmarks();dry=false;beacons=[];tanks=[];
  const r=rng(2027),rows=R.small?(R.tier?82:66):106;
  for(let k=0;k<rows;k++){
    const n=45+k,z1=-ST*k-(BIG[n]?14:8),z0=-ST*(k+1)+(BIG[n+1]?14:8),zm=(z0+z1)/2,D=z1-z0,sp=span(zm);
    for(let i=0;i<15;i++){
      if(n>=59&&n<110&&i>=4&&i<=6)continue;                                   /* the park */
      const xa=Math.max(AV[i]+HW[i],sp[0]+34),xb=i>13?sp[1]-34:Math.min(AV[i+1]-HW[i+1],sp[1]-34);if(xb-xa<14)continue;
      let x=xa;while(x<xb-6){
        const c=Math.exp(-Math.pow((x-430)/760,2)-Math.pow((zm+330)/900,2)),mid=c>.22,first=x===xa;let w=mid?24+r()*44:n>=110?34+r()*46:26+r()*36;if(first&&!mid)w=30;let last=xb-(x+w)<16;if(last)w=xb-x;if(w>78){w/=2;last=false}
        const X=x+w/2,ave=first||last,close=!R.small&&zm>-1200&&Math.abs(X)<900;x+=w;
        if(Math.abs(X)<141+w/2&&z1>-141)continue;                          /* the square's own ground */
        const b=bway(zm);if(Math.abs(X-b)<w/2+11&&Math.abs(X-b)<90&&n>47){if(w<30)continue;const side=X<b?-1:1,lo=side<0?X-w/2:b+13,hi=side<0?b-13:X+w/2;if(hi-lo<9)continue;house((lo+hi)/2,zm,hi-lo,D,mid?40+60*r():30+25*r(),0,r,false);continue}
        let full=mid?r()<.55:ave,h=0,s=0;
        const tall=()=>{const q=r();return q<.30*c+.02?120+170*r()*Math.min(1,c+.25):q<.62?55+95*c*r():24+40*r()};
        if(mid)h=tall();
        else if(X<-560&&n<59)h=r()<.12?95+80*r():15+11*r();
        else if(n<110){const e=X>560;h=i===3&&last?58+34*r():ave?(e&&X>1000&&r()<.25?85+45*r():42+24*r()):X<-835?38+18*r():r()<.05?55:15+7*r()}
        else h=r()<.10?44+16*r():16+8*r();
        if(Math.abs(X)<320&&zm>-560){const e=Math.hypot(X,zm-7);if(Math.max(0,Math.abs(X)-w/2)/e<.23)h=Math.min(h,.43*e*(.75+.25*r()));else h=Math.min(Math.max(h,60+80*r()),.60*e)}                       /* seen from the square: tall on both sides, open in the middle */
        s=h>85?(r()<.42?0:r()<.6?1:2):h>45&&mid?(r()<.45?1:0):0;if(h>85)full=true;
        if(full)house(X,zm,w-.6,D,h,s,r,close);
        else{const g=D/2-3.5;house(X,z1-g/2,w-.6,g,h,s,r,close);house(X,z0+g/2,w-.6,g,mid?tall()*.6+8:h*(.85+.3*r()),s,r,close)}}}
    if(k%4===3)await R.nap()}
  keep=[];landmarks();await R.nap();
  /* into cells of the map, so that what is out of sight is not drawn */
  const cells=new Map(),key=h=>h[3]+h[2]>70&&h[1]>-1700&&Math.abs(h[0])<1100?(h[1]>-560?'t0':'t1'):Math.floor(h[0]/700)+','+Math.floor(h[1]/800);H.forEach(h=>{const k=key(h);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(h)});await R.nap();
  const cube=cubes();let i=0;
  for(const [k,l] of cells){l.sort((a,b)=>b[1]-a[1]);const a=new Float32Array(l.length*4),b=new Float32Array(l.length*4);let q=[1e9,1e9,-1e9,-1e9,0];l.forEach((h,j)=>{a.set([h[0],h[1],h[2],h[3]],j*4);b.set([h[4],h[5],h[6],h[7]],j*4);q=[Math.min(q[0],h[0]-h[4]/2),Math.min(q[1],h[1]-h[5]/2),Math.max(q[2],h[0]+h[4]/2),Math.max(q[3],h[1]+h[5]/2),Math.max(q[4],h[2]+h[3])]});
    const m=R.mesh({attributes:[[0,3,cube.p],[1,3,cube.n],[2,4,a,1],[3,4,b,1]],index:cube.i});m.c=l.length;m.box=q;m.tall=k[0]==='t';cells_.push(m);if(++i%4===3)await R.nap()}
  if(tanks.length){const l=tanks,a=new Float32Array(l.flatMap(h=>[h[0],h[1],h[2],h[3]])),b=new Float32Array(l.flatMap(h=>[h[4],h[5],h[6],h[7]])),t=tank(),m=R.mesh({attributes:[[0,3,t.p],[1,3,t.n],[2,4,a,1],[3,4,b,1]],index:t.i});m.c=l.length;m.box=[-900,-1300,900,-140,150];m.tall=false;cells_.push(m);tanks=[]}
  count=H.length;H=[]}
let cells_=[],count=0;
/* a wooden water tank on its legs, as on every second roof of this town */
const tank=()=>{const p=[],n=[],i=[],N=9;const tri=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],m=M.norm(M.cross(u,v)),k=p.length/3;p.push(...a,...b,...c);n.push(...m,...m,...m);i.push(k,k+1,k+2)};
  for(let k=0;k<N;k++){const a=k/N*6.2832,b=(k+1)/N*6.2832,A=[Math.sin(a)*.5,Math.cos(a)*.5],B=[Math.sin(b)*.5,Math.cos(b)*.5];tri([A[0],.3,A[1]],[B[0],.3,B[1]],[B[0],.8,B[1]]);tri([A[0],.3,A[1]],[B[0],.8,B[1]],[A[0],.8,A[1]]);tri([A[0]*1.08,.79,A[1]*1.08],[B[0]*1.08,.79,B[1]*1.08],[0,1,0])}
  [[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]].forEach(q=>[[.05,0],[0,.05]].forEach(w=>{const a=[q[0]-w[0],0,q[1]-w[1]],b=[q[0]+w[0],0,q[1]+w[1]],c=[b[0],.31,b[2]],d=[a[0],.31,a[2]];tri(a,b,c);tri(a,c,d);tri(b,a,d);tri(b,d,c)}));
  return{p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(i)}};
const cubes=()=>{const p=[],n=[],i=[],f=(N,a,b,c,d)=>{const k=p.length/3;p.push(...a,...b,...c,...d);for(let j=0;j<4;j++)n.push(...N);i.push(k,k+1,k+2,k,k+2,k+3)},L=-.5,Q=.5;
  f([0,0,1],[L,0,Q],[Q,0,Q],[Q,1,Q],[L,1,Q]);f([1,0,0],[Q,0,Q],[Q,0,L],[Q,1,L],[Q,1,Q]);f([-1,0,0],[L,0,L],[L,0,Q],[L,1,Q],[L,1,L]);f([0,1,0],[L,1,Q],[Q,1,Q],[Q,1,L],[L,1,L]);f([0,0,-1],[Q,0,L],[L,0,L],[L,1,L],[Q,1,L]);
  return{p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(i)}};
/* what everybody knows, by shape only */
function landmarks(){
  const clear=(x,z,w,d)=>{if(dry)keep.push([x,z,w,d])};
  /* the great stepped tower with the lit crown */
  let x=168,z=-604;clear(x,z,96,58);stack(x,z,92,56,[[1,1,26,0],[.86,.94,58,0],[.70,.80,58,0],[.56,.68,150,0],[.50,.58,24,0],[.40,.46,20,4],[.30,.34,16,4],[.17,.2,20,4],[.09,.1,22,4],[.03,.035,46,3]],.137);beacons.push([x,442,z,.1]);
  /* the slim one that ends in a needle */
  x=424;z=-846;clear(x,z,58,58);stack(x,z,56,56,[[1,1,42,0],[.8,.8,50,0],[.58,.58,132,0],[.50,.50,14,4],[.41,.41,12,4],[.31,.31,11,4],[.21,.21,10,4],[.12,.12,12,4],[.045,.045,38,4]],.44);beacons.push([x,322,z,.6]);
  /* the pyramid of copper on Eighth Avenue */
  x=-396;z=-363;clear(x,z,64,60);stack(x,z,60,56,[[1,1,30,0],[.8,.8,170,0],[.68,.68,9,4],[.54,.54,9,4],[.40,.40,9,4],[.26,.26,9,4],[.12,.12,10,4]],.02);
  /* the pencils of 57th Street, on the edge of the park */
  const pen=(x,z,w,d,l,s)=>{clear(x,z,w+16,d+16);box(x,z,w+14,d+14,0,24,1,s);let y=24;l.forEach(a=>{box(x,z,w*a[0],d*(a[3]||a[0]),y,a[1],a[2],s);y+=a[1]});beacons.push([x,y+4,z,s])};
  pen(-206,-985,33,30,[[1,250,2],[.86,150,2],[.7,42,2],[.7,6,4]],.31);pen(176,-1002,18,26,[[1,190,2],[.98,70,2,.84],[.96,50,2,.66],[.9,40,2,.46],[.8,30,2,.28],[.7,30,4,.12]],.83);pen(88,-985,30,34,[[1,190,1],[.8,60,1],[.6,34,1]],.55);
  pen(772,-880,28.5,28.5,[[1,400,5]],.67);pen(330,-705,34,26,[[1,150,1],[.8,70,1],[.56,50,1],[.3,30,1]],.21);pen(-92,-1030,30,30,[[1,220,0],[.7,28,0],[.5,14,4]],.38);
  pen(-352,-1072,24,44,[[1,200,1],[1,6,4]],.71);pen(-306,-1072,24,44,[[1,200,1],[1,6,4]],.71);
  /* the twin towers along the park */
  [[-1990,1],[-2060,1],[-2330,0],[-3170,1],[-3420,1]].forEach(a=>{const X=-325,Z=a[0];clear(X,Z,44,60);box(X,Z,42,58,0,56,0,.3);[-17,17].forEach(q=>{box(X,Z+q,13,14,56,26,0,.3);box(X,Z+q,9,10,82,12,4,.03+a[1]*.2);box(X,Z+q,4.5,5,94,9,4,.03+a[1]*.2)})});
  [[620,-330,250],[905,-210,246],[380,-420,225],[-240,-620,180],[640,-690,210],[1010,-640,200],[-620,-300,210],[-1010,-150,230],[-1060,-520,170],[1230,-430,190],[-700,-900,165],[1480,-820,150]].forEach((a,i)=>{const r=rng(90+i);clear(a[0],a[1],52,50);house(a[0],a[1],48,46,a[2],i%3,r,false)});
}

/* ================= the lights ================= */
function lights(){
  const A=[],B=[],C=[],cars=[],ways=[],r=rng(77),few=R.small?.5:1,add=(x,y,z,s,c,k,g)=>{A.push(x,y,z,s);B.push(c[0],c[1],c[2],k);C.push(...(g||[0,0,0,1]))},W=[15,9.3,4],Q=[15,12.9,9.9],red=[9,.8,.3],white=[9,8,6];
  AV.forEach((x,i)=>{const h=HW[i],n=i===5?300:(i===0?260:190)*few,park=i===5||i===6;for(let j=0;j<n;j++){if(park&&j>n*.5)break;const f=FLOW[i]||(r()<.5?1:-1),lane=(FLOW[i]?r()*2-1:f*-r())*(h-4.5);let a=-9000,L=8860;if(park){a=-1115;L=1000}else if(i>12){a=-7000;L=6950}if(!park&&j%2){a=-4250;L=4200}
    const X=x+Math.round(lane/3.3)*3.3,g=[r(),f*(15+r()*9),a,L];if(i===5){g[1]=16;g[0]=((j*7.31)%61+r()*.4)/61;cars.push(X,0,0,r());ways.push(...g)}add(X,i===5?.7:1.3,0,.52,[21,21,21],1,g)}});
  for(let k=1;k<70;k++){const big=BIG[45+k],n=(big?26:5)*few,sp=span(-ST*k),pk=45+k>=59&&45+k<110;for(let j=0;j<n;j++){const f=big?(r()<.5?1:-1):(k%2?1:-1),e=pk?(r()<.5?[sp[0]+40,-300-sp[0]]:[585,sp[1]-630]):[sp[0]+40,sp[1]-sp[0]-80];add(0,1.3,-ST*k+(big?f*5:0),.5,[21,21,21],2,[r(),f*(9+r()*6),e[0],e[1]])}}
  /* lamps on the nearest avenues, traffic lights */
  AV.forEach((x,i)=>{if(i===0||i>12)return;for(let k=0;k<(R.small?26:52);k++){const z=-150-k*29;if(z<-1120&&(i===5||i===6))break;[-1,1].forEach(s=>add(x+s*(HW[i]-2.5),9,z+s*7,.62,W,0))}
    for(let k=2;k<15;k++)[-1,1].forEach(s=>add(x+s*(HW[i]-1.5),6,-ST*k-6*s,.5,[9,9,9],4,[k*.045+(FLOW[i]<0?.5:0),0,0,1]))});
  /* the drives by the water */
  const q=MAP.man;for(let i=0;i<q.length;i+=2){const j=(i+2)%q.length,x0=q[i]*10,z0=q[i+1]*10,x1=q[j]*10,z1=q[j+1]*10,m=Math.floor(Math.hypot(x1-x0,z1-z0)/34);if(z0>400||z0<-9300)continue;const s=x0<0?1:-1;for(let k=0;k<m;k++){const u=(k+.5)/m;add(mix(x0,x1,u)+s*24,9,mix(z0,z1,u),.8,Q,0);if(k%2)add(mix(x0,x1,u)+s*14,1.5,mix(z0,z1,u)+r()*20,1.1,r()<.5?white:red,0)}}
  beacons.forEach(b=>add(b[0],b[1],b[2],1.3,[22,1.2,.7],3,[b[3],0,0,1]));
  /* bridges: pearls on the cables. T: where the towers stand, 0..1 */
  const bridge=(a,b,T,deck,top,arch,step,k)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step);for(let i=0;i<=n;i++){const u=i/n,x=mix(a[0],b[0],u),z=mix(a[1],b[1],u);let y=deck;for(let j=0;j<=T.length;j++){const p=j?T[j-1]:-T[0]*.9,q=j<T.length?T[j]:2-T[T.length-1]*.95;if(u>=p&&u<=q){const w=(u-p)/(q-p)*2-1;y=arch?deck+(top-deck)*(1-w*w):deck+3+(top-deck-3)*w*w}}
      add(x,y,z,1.05*k,[20,17,13],0);add(x,deck,z,.9*k,W,0);if(i%3===0)add(x,deck,z+7,1.2*k,i%2?white:red,0)}
    T.forEach(u=>{for(let y=deck*.3;y<=top+4;y+=9)add(mix(a[0],b[0],u),y,mix(a[1],b[1],u),1.1*k,[8,6.2,4.4],0);add(mix(a[0],b[0],u),top+9,mix(a[1],b[1],u),1.5*k,[22,1.2,.7],3,[u,0,0,1])})};
  bridge([1700,-1012],[2960,-1112],[.10,.40,.55,.80],40,108,false,15,1);bridge([3470,-4530],[2790,-4790],[.2,.8],44,96,false,18,1.3);bridge([3550,-4820],[3520,-5570],[.18,.82],42,92,true,20,1.3);
  bridge([-3420,-10140],[-2120,-10580],[.09,.90],65,184,false,24,1);bridge([9500,-10090],[9010,-10960],[.17,.83],46,115,false,30,1);bridge([12170,-11440],[11610,-12530],[.2,.8],46,110,false,34,1);
  /* a few ships */
  [[-2150,-420],[-2020,-1900],[-2300,-3300],[2010,-520],[2090,-1750]].forEach(s=>{for(let j=0;j<14;j++)add(s[0]+(r()-.5)*12,3+(j%3)*3,s[1]+(j-7)*4.4,.8,j%5?W:Q,0)});
  const m=R.mesh({attributes:[[0,2,new Float32Array([-1,-1,1,-1,-1,1,1,1])],[1,4,new Float32Array(A),1],[2,4,new Float32Array(B),1],[3,4,new Float32Array(C),1]]});m.c=A.length/4;
  const p=[],n=[],q0=[],part=(x,y0,y1,z0,z1)=>{const c=cubes(),k=p.length/3;for(let i=0;i<c.p.length;i+=3)p.push(c.p[i]*x,mix(y0,y1,c.p[i+1]),mix(z0,z1,c.p[i+2]+.5));n.push(...c.n);c.i.forEach(i=>q0.push(i+k))};part(1.85,.3,1,-2.35,2.35);part(1.6,1,1.5,-1.7,.9);part(.7,1.5,1.7,-.5,-.2);
  mesh.car=R.mesh({attributes:[[0,3,new Float32Array(p)],[1,3,new Float32Array(n)],[2,4,new Float32Array(cars),1],[3,4,new Float32Array(ways),1]],index:new Uint16Array(q0)});mesh.car.c=cars.length/4;return m}

/* ================= getting ready ================= */
let sheets=[],mesh={},noise3=null,low=null;
function chart(s,N){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),k=N/(2*s[2]),X=v=>(v*10-s[0]+s[2])*k,Z=v=>(s[1]-v*10+s[2])*k;
  const path=(q,close)=>{x.beginPath();for(let i=0;i<q.length;i+=2)x.lineTo(X(q[i]),Z(q[i+1]));if(close)x.closePath()};
  x.fillStyle='#000';x.fillRect(0,0,N,N);x.fillStyle='rgb(150,0,0)';MAP.land.concat(MAP.isl).forEach(q=>{path(q,1);x.fill()});x.fillStyle='rgb(255,0,0)';path(MAP.man,1);x.fill();
  x.globalCompositeOperation='lighter';x.fillStyle='rgb(0,255,0)';MAP.dark.forEach(q=>{path(q,1);x.fill()});x.lineCap=x.lineJoin='round';
  MAP.road.forEach((q,i)=>{path(q);x.lineWidth=Math.max(1.1,34*k);x.strokeStyle='rgb(0,0,'+(i<9?190:140)+')';x.stroke()});
  return c}
async function paint(){
  await R.link(P.paint);
  const N=[R.small?1024:2048,R.small?(R.tier?2048:1024):2048,R.small?1024:2048,1024],fb=gl.createFramebuffer();
  for(let i=0;i<4;i++){const s=SHEET[i],n=N[i];let map=null;if(i){map=R.texture(1024,1024,{linear:true,mips:false},chart(s,1024));await R.nap(8)}
    const t=R.texture(n,n,{});sheets.push(t);
    for(let y=0;y<n;y+=512)for(let x=0;x<n;x+=512){if(dead)return;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,n,n);gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,512,512);gl.disable(gl.DEPTH_TEST);R.solid();const u=R.use(P.paint);
      if(map)R.bind(u.uMap,0,map);else R.bind(u.uMap,0,null);gl.uniform1f(u.uHas,map?1:0);gl.uniform4f(u.uBox,s[0],s[1],s[2],2*s[2]/n);R.tri();gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.flush();await R.nap(R.small?12:4)}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);if(map)gl.deleteTexture(map);await R.nap(10)}
  gl.deleteFramebuffer(fb)}
async function vapour(){
  const n=64,t=gl.createTexture(),fb=gl.createFramebuffer();noise3=t;await R.link(P.noise);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,t);gl.texStorage3D(gl.TEXTURE_3D,5,gl.RGBA8,n,n,n);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]].forEach(a=>gl.texParameteri(gl.TEXTURE_3D,a[0],a[1]));
  for(let z=0;z<n;z++){if(dead)return;const u=R.use(P.noise);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,z);gl.viewport(0,0,n,n);gl.disable(gl.DEPTH_TEST);R.solid();gl.uniform1f(u.uZ,(z+.5)/n);R.tri();if(z%8===7){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.flush();await R.nap()}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,t);gl.generateMipmap(gl.TEXTURE_3D);gl.bindTexture(gl.TEXTURE_3D,null)}
function sheet(){                                              /* rings of rectangles around the hole that belongs to the square */
  const h=[140,320,900,2600,8000,22000,59000],p=[];for(let i=1;i<h.length;i++){const a=h[i-1],b=h[i],q=(x0,z0,x1,z1)=>{const n=4;for(let k=0;k<n;k++)for(let j=0;j<n;j++){const X0=mix(x0,x1,k/n),X1=mix(x0,x1,(k+1)/n),Z0=mix(z0,z1,j/n),Z1=mix(z0,z1,(j+1)/n);p.push(X0,Z1,X1,Z1,X1,Z0,X0,Z1,X1,Z0,X0,Z0)}};
    q(-b,-b,b,-a);q(-b,a,b,b);q(-b,-a,-a,a);q(a,-a,b,a)}
  const m=R.mesh({attributes:[[0,2,new Float32Array(p)]]});m.c=p.length/2;return m}
const boxes=new Float32Array(SHEET.flatMap(s=>[s[0],s[1],s[2],0])),bindSheets=u=>{sheets.forEach((t,i)=>{if(u['uS'+i])R.bind(u['uS'+i],i+1,t)});gl.uniform4fv(u.uB,boxes)};

/* ================= a frame ================= */
/* is any corner of this box of the map in front of the lens? */
function seen(q){const v=R.vp;let l=0,r=0,b=0,t=0,n=0;for(let i=0;i<8;i++){const x=i&1?q[2]:q[0],y=i&2?q[4]:0,z=i&4?q[3]:q[1],X=v[0]*x+v[4]*y+v[8]*z+v[12],Y=v[1]*x+v[5]*y+v[9]*z+v[13],W=v[3]*x+v[7]*y+v[11]*z+v[15];if(X<-W)l++;if(X>W)r++;if(Y<-W)b++;if(Y>W)t++;if(W<0)n++}return l<8&&r<8&&b<8&&t<8&&n<8}
const DT=.011,was=t=>{const c=R.path?R.path(t-DT):R.cam;return M.mul(M.persp(c.fov,R.A,c.near,c.far),M.look(c.eye,c.at,c.up))};
function cloud(){
  const k=Math.min(.25,Math.sqrt((R.tier?52000:36000)/(R.W*R.H))),w=Math.max(8,Math.round(R.W*k)),h=Math.max(8,Math.round(R.H*k));if(!low||low.w!==w||low.h!==h){if(low){gl.deleteTexture(low.t);gl.deleteFramebuffer(low.b)}const t=gl.createTexture(),b=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
    gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);low={t:t,b:b,w:w,h:h}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,low.b);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);R.solid();const u=R.use(P.cloud);R.bind(u.uN,6,noise3,gl.TEXTURE_3D);
  bindSheets(u);gl.uniformMatrix4fv(u.uInv,false,M.inv(R.vp));gl.uniform4f(u.uK,smooth(25.42,25.62,R.t),0,R.small?16:22,smooth(25.36,25.5,R.t));R.tri();gl.enable(gl.DEPTH_TEST)}
return{
  late:1,
  async build(){
    gl=R.gl;P.ground=R.program(V_GROUND,F_GROUND);P.house=R.program(V_HOUSE,F_HOUSE);P.light=R.program(V_LIGHT,F_LIGHT);P.glow=R.program(V_GLOW,F_GLOW);P.car=R.program(V_CAR,F_CAR);P.paint=R.program(R.FULL,F_PAINT,PLAIN);P.noise=R.program(R.FULL,F_NOISE,PLAIN);P.cloud=R.program(R.FULL,F_CLOUD);P.over=R.program(R.FULL,F_OVER);
    await R.nap();await houses();mesh.light=lights();await R.nap();mesh.ground=sheet();await paint();await vapour();await R.link(Object.values(P))},
  update(){
    const t=R.t;R.veil=[.05,.056,.125,smooth(25.46,25.6,t)];
    if(t>22)R.bloom=mix(1,.66,smooth(22.2,23.6,t));                       /* so many lights: the lens would drown the dark between them */
    if(t>25.1)R.vignette=.42*(1-smooth(25.1,25.45,t));
    if(t>24&&t<25.6)cloud()},
  draw(){
    const t=R.t;if(t<.5||t>25.55)return;
    const all=t>=18.4,e=R.eye;gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);const w=R.use(P.house);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D_ARRAY,R.pics||null);gl.uniform1i(w.uPics,7);gl.uniform1f(w.uPicN,R.pics?Math.min(36,R.picCount||60):0);
    cells_.filter(m=>(all||m.tall)&&seen(m.box)).map(m=>[m,Math.hypot(clamp(e[0],m.box[0],m.box[2])-e[0],clamp(e[2],m.box[1],m.box[3])-e[2])]).sort((a,b)=>a[1]-b[1]).forEach(a=>{const m=a[0];gl.bindVertexArray(m.v);gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.type,0,m.c)});
    gl.disable(gl.CULL_FACE);if(t>20.5&&t<24.4){R.use(P.car);gl.bindVertexArray(mesh.car.v);gl.drawElementsInstanced(gl.TRIANGLES,mesh.car.n,mesh.car.type,0,mesh.car.c)}
    const u=R.use(P.ground);bindSheets(u);gl.bindVertexArray(mesh.ground.v);gl.drawArrays(gl.TRIANGLES,0,mesh.ground.c)},
  blend(){
    const t=R.t;if(t<.5||t>25.6)return;R.additive();
    if(t<25.4){const u=R.use(P.light);gl.uniformMatrix4fv(u.uWas,false,was(t));gl.uniform1f(u.uDt,DT);gl.bindVertexArray(mesh.light.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,mesh.light.c);
      if(t>20.5){const k=smooth(20.5,23,t),g=R.use(P.glow);gl.disable(gl.DEPTH_TEST);gl.uniform4f(g.uAt,0,40,-60,430);gl.uniform3f(g.uCol,.17*k,.075*k,.095*k);R.tri();gl.enable(gl.DEPTH_TEST)}}
    if(t>24&&low){R.alpha();gl.disable(gl.DEPTH_TEST);const u=R.use(P.over);R.bind(u.uT,0,low.t);gl.uniform2f(u.X,1/low.w,1/low.h);R.tri();gl.enable(gl.DEPTH_TEST)}},
  info:()=>({houses:count,lights:mesh.light.c,cells:cells_.length}),
  end(){dead=true;if(!gl)return;sheets.forEach(t=>gl.deleteTexture(t));if(noise3)gl.deleteTexture(noise3);if(low){gl.deleteTexture(low.t);gl.deleteFramebuffer(low.b)}
    cells_.concat(Object.values(mesh)).forEach(m=>{m.bufs.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(m.v)});Object.values(P).forEach(p=>gl.deleteProgram(p.p));sheets=[];cells_=[];mesh={}}
}};
})();
