/* New Year 2027 · the crossing, every firework, and the numerals made of them. See cross.js for the contract.

   shells     the kinds of sky.js, moved into the real space of the square: each star is a ribbon the vertex shader lays along its own closed-form flight
   the one    13.0 s: some ten thousand stars in four spheres; they fall, turn, run together in four streams and write 2027, and are the same stars all the while
   smoke      drawn small, in two sheets (behind the towers, between them), lit by every shell; also the glow of the air around a light
   lamps      what the fireworks throw on the towers, the street and the people
   Everything is a function of R.t alone. */
(function(){
'use strict';
const NY=window.NY=window.NY||{},{sin,cos,tan,exp,sqrt,PI,min,max,abs,floor,hypot,pow,log,atan2,sign}=Math;

/* ================= the drawing of the numerals: hero.js's outlines, a little slimmer. One unit is their height ================= */
const HALF=.118,SLIM=.90,CELL=3.44/4;                       /* half a stroke, how narrow, width of a cell */
const meet=(p,d,q,e)=>{const k=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/(d[0]*e[1]-d[1]*e[0]);return[p[0]+d[0]*k,p[1]+d[1]*k]};
const arc=(cx,cy,rx,ry,a,b,n,e)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n,c=cos(t),s=sin(t),k=2/(e||2);return[cx+rx*sign(c)*pow(abs(c),k),cy+ry*sign(s)*pow(abs(s),k)]});
/* each: loops (even-odd) and pen, the line a hand would write */
const TWO=(()=>{const xl=-.41,xr=.435,ro=.392,ri=ro-2*HALF,rm=ro-HALF,c=[-.012,.508-ro],foot=-.5+2*HALF,q=[xl,-.265],v=[c[0]-q[0],c[1]-q[1]],th=atan2(v[1],v[0])-Math.asin(ri/hypot(v[0],v[1])),d=[cos(th),sin(th)],an=th-PI/2,a0=PI*1.02,To=[c[0]+ro*cos(an),c[1]+ro*sin(an)],Tm=[c[0]+rm*cos(an),c[1]+rm*sin(an)];
  return{loops:[[...arc(c[0],c[1],ro,ro,a0,an,70),meet(To,d,[0,foot],[1,0]),[xr,foot],[xr,-.5],[xl,-.5],q,...arc(c[0],c[1],ri,ri,an,a0,50)]],pen:[...arc(c[0],c[1],rm,rm,a0,an,60),meet(Tm,d,[0,-.5+HALF],[1,0]),[xr,-.5+HALF]]}})();
const SEVEN=(()=>{const xl=-.40,xr=.405,bar=.5-2*HALF,yr=.25,xf=-.262;let a=.4;for(let i=0;i<30;i++)a=atan2(xr-(xf+2*HALF/cos(a)),yr+.5);const f=xf+2*HALF/cos(a),d=[sin(a),cos(a)];
  return{loops:[[[xl,.5],[xl,bar],meet([xf,-.5],d,[0,bar],[1,0]),[xf,-.5],[f,-.5],[xr,yr],[xr,.5]]],pen:[[xl,.5-HALF],meet([(xf+f)/2,-.5],d,[0,.5-HALF],[1,0]),[(xf+f)/2,-.5]]}})();
const ZERO={loops:[arc(0,0,.425,.512,0,2*PI,110,2.2),arc(0,0,.425-2*HALF,.512-2*HALF,0,2*PI,80,2.1)],pen:arc(0,0,.425-HALF,.512-HALF,PI/2,PI/2+2*PI,110,2.15)};
const GLYPH=[TWO,ZERO,TWO,SEVEN];
/* a polyline by its length: at(s) in 0..1 */
function wire(P){const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],(P[i][2]||0)-(P[i-1][2]||0)));const n=L[L.length-1];
  return{len:n,at:s=>{s*=n;let a=0,b=L.length-1;while(b-a>1){const m=a+b>>1;L[m]<=s?a=m:b=m}const k=(s-L[a])/((L[b]-L[a])||1);return[0,1,2].map(j=>(P[a][j]||0)+((P[b][j]||0)-(P[a][j]||0))*k)}}}
const inside=(loops,x,y)=>{let c=false;for(const P of loops)for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};

/* ================= shaders ================= */
const RND=`uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
`;
/* One star of a shell: a round head and a ribbon of K pieces behind it. U is sky.js's:
   0 centre (m), age    1 reach, drag (>0 log, <0 exp), its scale, count      2 fall speed, fall drag, wind, seed
   3 life, spread of lives, tail seconds, ember drift    4 head px, tail px, head light, tail light    5 tail decay, grain, glitter delay, late twinkle
   6 mode, slowest speed, arms, angle    7 split time, its spread, pieces, their reach (<0 a cross)    8 colour change, colours to deal, wave, strobe Hz    9 axis, step/duration/parent light
   modes: 0 sphere 1 ring 2 palm arms 3 fan of comets 4 fountain 5 one rising comet. V: metres per unit, px, light, - */
const V_STAR=`uniform vec4 U[10],V;uniform vec3 C[4];uniform int K;
out vec4 vA;out vec3 vC;flat out vec4 vG;
`+RND+`vec3 rnd(int i,int k){return vec3(pcg(uvec3(i,k,int(U[2].w))))/4294967295.;}
vec3 D,D2,E;float SP,TS;
float ex(float t){return(U[1].y>0.?log(1.+U[1].y*t):1.-exp(U[1].y*t))*U[1].z;}
vec3 at(float t){
  if(U[6].x>4.5){float s=clamp(t/U[3].x,0.,1.),q=pow(1.-s,1.75);return U[9].xyz*q+(vec3(sin(s*6.5+.6),0.,cos(s*5.))+D*.9)*U[6].w*q*sqrt(s);}
  vec3 p=D*(U[1].x*SP*ex(min(t,TS)));
  if(t>TS)p+=D2*log(1.+12.*(t-TS))*.39;
  p.y-=U[2].x*(t-(1.-exp(-U[2].y*t))/U[2].y);p.x+=U[2].z*t*t;return p;}
vec3 ember(float te,float a){vec3 p=at(te)+E*(1.-exp(-1.6*a));p.y-=.13*(a-(1.-exp(-2.5*a))/2.5);return p;}
float yw;
vec4 eye(vec3 p){p=p*V.x+U[0].xyz;yw=p.y;vec4 c=uVP*vec4(p,1.);float w=max(c.w,.05);return vec4(c.xy/w*uView.yz*.5,c.z/w,c.w);}      /* pixels from the middle, depth, metres away */
float grow(float d){return pow(80./max(d,1.),.55);}
vec3 fib(int i,int n){float z=1.-2.*(float(i)+.5)/float(n),f=float(i)*2.3999632,r=sqrt(max(0.,1.-z*z));return vec3(r*cos(f),r*sin(f),z);}
void main(){
  int i=gl_InstanceID,m=max(1,int(U[7].z)),par=i/m,ch=i-par*m,n=int(U[1].w)/m,mode=int(U[6].x+.5),deal=par;
  vec3 r=rnd(par,1),q=rnd(i,2),ax=normalize(U[9].xyz+vec3(1e-4)),bx=normalize(abs(ax.y)<.9?cross(ax,vec3(0,1,0)):cross(ax,vec3(1,0,0))),cx=cross(ax,bx);
  float t=U[0].w,on=1.,lead=1.;SP=mix(U[6].y,1.,sqrt(r.x));E=(q*2.-1.)*U[3].w;TS=1e3;D2=vec3(0);
  if(mode==0){D=fib(par,n);D=normalize(bx*D.x+cx*D.y+ax*D.z+(rnd(par,3)-.5)*.16);}
  else if(mode==1){float a=TAU*(float(par)+.6*r.y)/float(n);D=bx*cos(a)+cx*sin(a)+ax*(r.z-.5)*.05;}
  else if(mode==2){int A=int(U[6].z),k=par%A;vec3 w=rnd(k,5);deal=k;D=fib(k,A);D=normalize(bx*D.x+cx*D.y+ax*D.z+(w-.5)*.45);SP=mix(U[6].y,1.,w.x);lead=par<A?1.:0.;}
  else if(mode==3){int G=int(U[6].z),k=par%G;vec3 w=rnd(k,5);deal=k;float a=U[6].w*(2.*(float(k)+.3*(w.x-.5))/float(max(1,G-1))-1.);float c=cos(a),s=sin(a);
    D=vec3(U[9].x*c-U[9].y*s,U[9].x*s+U[9].y*c,(w.y-.5)*.35);SP=mix(U[6].y,1.,w.z);t-=float(k)*U[9].w;lead=par<G?1.:0.;}
  else if(mode==4){float g=r.x*U[3].x,b=mod(U[0].w-g,U[3].x),e=U[0].w-b;on=e<0.||e>U[9].w?0.:smoothstep(0.,.5,e)*(1.-smoothstep(U[9].w-.7,U[9].w,e));t=b;
    r=rnd(par,7+int(floor((U[0].w-g)/U[3].x)));float a=(r.x+r.y-1.)*U[6].w,b2=TAU*r.z;D=vec3(sin(a)*cos(b2)+U[9].x,cos(a),sin(a)*sin(b2));SP=mix(U[6].y,1.,q.x);}
  else D=vec3(cos(q.x*TAU),0.,sin(q.x*TAU))*(i==0?0.:1.);
  if(mode==5)lead=i==0?1.:0.;
  float life=U[3].x*(1.-U[3].y*(m>1?q.z:r.z));
  bool kid=false;
  if(m>1){TS=U[7].x*(1.+U[7].y*((U[9].w>0.?r.y:q.x)-.5));kid=t>TS;
    if(U[7].w<0.){float a=1.5707963*float(ch)+r.z*TAU;D2=normalize(cross(D,vec3(r.x-.5,.3,r.y-.4)));D2=(D2*cos(a)+cross(D,D2)*sin(a)*.95+D*.25)*-U[7].w;}
    else{D2=fib(ch,m);float a=r.z*TAU;D2=vec3(D2.x*cos(a)-D2.z*sin(a),D2.y,D2.x*sin(a)+D2.z*cos(a))*U[7].w*(U[9].w>0.?.86+.14*q.y:.15+.85*q.y);}
    if(!kid)on*=ch==0?U[9].w:0.;life+=TS;}
  float tail=U[3].z;
  gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0);vA=vec4(0);vG=vec4(0);
  if(t<=0.||t>life+tail||on<=0.)return;
  float th=min(t,life),x=m>1&&kid?clamp((t-TS)/(life-TS),0.,1.):m>1?0.:clamp(t/life,0.,1.);
  float f=smoothstep(U[8].x-.09,U[8].x+.09,x+(r.x-.5)*.08+U[8].z*dot(D,ax)*.32),wave=U[8].z>0.?1.+2.2*exp(-pow((x-U[8].x+U[8].z*dot(D,ax)*.32)/.07,2.))-.75*smoothstep(.0,.35,x)*(1.-f):1.;
  vec3 col=mix(C[0],C[1],f);int cy=int(U[8].y);if(cy>0)col=C[(cy>1?deal:0)%cy];
  float lum=(.72+.56*r.y)*wave*(1.-smoothstep(.52,1.,x));
  if(U[5].w>0.){float fl=rnd(i,int(floor(t*22.+r.x*9.))+31).x;lum*=mix(1.,fl*fl*3.2,U[5].w*smoothstep(.35,.85,x));}
  if(U[8].w>0.){float b=fract(t*U[8].w*(.8+.4*r.x)+r.y);lum*=mix(1.,b<.34?3.1:.02,smoothstep(.16,.30,x));}
  float px=V.y,age,te;int v=gl_VertexID;
  if(v<5){                                                                         /* the head */
    if(v==4)v=3;if(t>life)return;
    vec4 c=eye(at(t));if(c.w<1.||uMode.x>.5&&yw<0.)return;
    float blur=max(0.,16./c.w-1.)*4.*px,w=U[4].x*px*grow(c.w),w2=max(w+blur,1.);
    vec2 o=vec2(v&1,v>>1)*2.-1.;vA=vec4(o,0.,0.);
    vC=col*U[4].z*lum*on*lead*smoothstep(2.,20.,yw)*smoothstep(1.,7.,c.w)*(w/w2)*(w/w2)*V.z;
    gl_Position=vec4((c.xy+o*w2*2.3)/(uView.yz*.5),c.z,1.);return;}
  int j=max(v-6,0);float side=float(j&1)*2.-1.,u=min(1.,float(j>>1)/float(K));
  float t1=max(t-tail,m>1&&kid?(U[9].w>0.&&ch==0?0.:TS):0.);if(t1>=th)return;
  te=mix(th,t1,pow(u,1.5));age=t-te;
  float h=max(.004,(th-t1)*.02),tb=max(0.,te-h),ta=min(th,te+h);
  vec4 c1=eye(ember(ta,t-ta)),c0=eye(ember(tb,t-tb)),c=eye(ember(te,age));if(c.w<1.||c1.w<.5||c0.w<.5||uMode.x>.5&&yw<0.)return;
  vec2 g=c1.xy-c0.xy;float gl=length(g);g=gl>1e-4?g/gl:vec2(0,1);
  float blur=max(0.,16./c.w-1.)*4.*px,w=U[4].y*px*grow(c.w)*(1.+.35*age),w2=max(w+blur,1.);
  vec3 tc=mix(C[2],C[3],smoothstep(0.,1.,age*U[5].x*.8));if(U[5].y<=0.)tc=mix(col,tc,.35);if(cy>0)tc=mix(col,tc,.25);
  vA=vec4(side,(ex(min(te,TS))*U[1].x*SP+(mode==5?length(U[9].xyz)*(1.-pow(1.-clamp(te/U[3].x,0.,1.),1.75)):0.))*V.x/(c.w*uView.w*px)+(kid?te*40.:0.),age,1.);
  vG=vec4(U[5].y,U[5].z,q.x*97.,uEye.w);
  vC=tc*U[4].w*on*(.7+.6*r.y)*exp(-age*U[5].x)*(1.-smoothstep(.35,1.,u))*smoothstep(2.,20.,mode==5?yw+6.:yw)*smoothstep(1.,7.,c.w)*exp(-max(0.,t-life)*3.5)*(w/w2)*V.z*(U[5].z>0.?1.:mix(1.,lum,U[5].y<=0.?1.:.35*(1.-u)));
  gl_Position=vec4((c.xy+vec2(-g.y,g.x)*side*w2*1.7)/(uView.yz*.5),c.z,1.);
}`,
F_STAR=`in vec4 vA;in vec3 vC;flat in vec4 vG;out vec4 o;
`+RND+`void main(){
  float I,hot=0.;
  if(vA.w<.5){float r=dot(vA.xy,vA.xy);if(r>1.)discard;I=(exp(-r*7.)+.10*exp(-r*2.2))*(1.-r);hot=.55*exp(-r*22.);}
  else{
    I=max(0.,exp(-vA.x*vA.x*3.2)-.04);
    if(vG.x>0.){                                     /* a tail of embers: points left hanging where they were shed */
      float row=floor(vA.x*1.5+.5),c=vA.y/3.7+fract(row*.618+vG.z*.37)*7.,f=fwidth(vA.y)/3.7;vec3 h=vec3(pcg(uvec3(uint(int(floor(c))+4096),uint(int(row)+8),uint(vG.z*631.))))/4294967295.;
      vec2 d=vec2((fract(c)-.2-.6*h.x)*1.15,vA.x*1.5-row-(h.y-.5)*.55);float p=exp(-dot(d,d)*(6.+13.*h.y)),b;
      if(vG.y>0.){float a=(vA.z-vG.y*(.45+1.3*h.y))/.075;b=exp(-a*a)*15.*step(.55,h.z)+.10*p;}    /* glitter: dark, then each ember flashes once */
      else b=h.z*h.z*h.z*5.*(.55+.45*sin(vG.w*(9.+26.*h.y)+h.x*40.))+.25;
      I=mix(I,mix(p*b*1.5,I*(vG.y>0.?.12:.38),smoothstep(.45,1.3,f)),vG.x);hot=.22*p*p*min(b,6.)*vG.x*(1.-smoothstep(.3,.9,f));}
  }
  o=vec4(vC*I+max(vC.r,max(vC.g,vC.b))*vec3(1.,.92,.76)*hot,1.);}`;

/* The one. aD: where in the burst (1 = the radius of the outermost sphere), and which sphere; aT: place across the stroke, and how far along its stream;
   aM: when it arrives, which numeral, 1 on the outline, chance. In a drip aT is the place it falls from, aM: phase, period, numeral, chance.
   uN: middle of the numerals, height; uB: middle of the burst, radius; uO: the camera a shutter earlier; uW: pieces, tail seconds, px, light; uTr: light of a trail;
   uQ: when we pass the 0, half its opening (m), speed of the streams, how far a star wavers; uG: the way we fly from there on */
const V_ONE=`layout(location=0) in vec4 aD;layout(location=1) in vec4 aT;layout(location=2) in vec4 aM;
uniform sampler2D uWay;uniform vec4 uLen,uJ,uN,uB,uW,uQ;uniform mat4 uO;uniform vec3 uG[8],uTint[4],uInk[4];uniform int uKind;uniform float uTr;
out vec4 vA;out vec3 vC;
`+RND+`vec3 R1,R2;float yw;
vec3 way(int g,float l,out vec3 T){float f=clamp(l/uLen[g],0.,1.)*127.;int i=int(min(f,126.));vec3 a=texelFetch(uWay,ivec2(i,g),0).xyz,b=texelFetch(uWay,ivec2(i+1,g),0).xyz;T=normalize(b-a);return mix(a,b,f-float(i));}
vec3 turn(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
const vec3 AX=vec3(.10,-.60,.794);                                                 /* from the burst towards the crowd: the sky turns about it */
/* what the wind of our passing does to the sparks: they give way, swirl, and some are torn out and strung along the way we fly */
vec3 wake(vec3 p,float t){
  float a=t-uQ.x;if(a<-.8)return p;
  vec3 h=uN.xyz+vec3(-.43*uN.w,0.,0.);vec2 d=p.xy-h.xy;float r=length(d),k=smoothstep(-.75,.08,a)*exp(-max(0.,r-uQ.y)*.10);
  float pull=k*k*pow(R2.x,1.6)*(R2.y<.55?1.:.18),f=pull*6.99;int i=int(f);vec3 to=mix(uG[i],uG[min(i+1,7)],f-float(i))-uG[0];
  float b=k*(.55+1.5*R1.y)+pull*3.2,c=cos(b),s=sin(b);d=mat2(c,s,-s,c)*d;
  d*=(max(r,uQ.y*.9)+pull*uQ.y*(.15+1.1*R2.z))/max(r,.01);
  return vec3(h.xy+d,p.z)+to+(R1-.5)*pull*2.4;}
vec3 flight(float t){
  float s=max(0.,t-13.),rr=length(aD.xyz);
  /* thrown, braked by the air, then falling, ever more gently */
  float e=1.-exp(-s*(4.1+.6*R1.x)),dr=s*s/(1.+.55*s);
  vec3 di=aD.xyz/max(rr,.01);float lump=.5*sin(di.x*7.1+di.y*5.3+aD.w*2.)*sin(di.y*8.7-di.z*6.9+aD.w)+.6*sin(di.z*11.3+di.x*9.1-di.y*4.+aD.w*3.);
  vec3 q=aD.xyz*(1.+.04*lump-(aD.w>.5?.30:.13)*R1.x*R1.x)*uB.w*(e+.05*s)+vec3(sin(aD.w*2.4),cos(aD.w*1.9),sin(aD.w*4.))*uB.w*.030*e*step(.5,aD.w);q.y-=dr*(3.1+2.*R1.y);
  /* the sky begins to turn: the inner ones faster, so arms appear */
  float w=smoothstep(.62,2.3,s);q=turn(q,AX,w*(1.7+2.3*(1.-rr)))*(1.-.42*w);
  vec3 p=uB.xyz+q;
  float x=aM.x-t,L=aT.w,l=L-(x>0.?uQ.z*x*x/(x+.13):0.),join=R2.y*uJ[int(aM.y)]*.8,k=smoothstep(join-2.4,join+1.0,l)*smoothstep(.60+.25*R1.z,1.40+.15*R1.z,s);
  if(k>0.){
    l=max(l,join);vec3 T,S=way(int(aM.y),l,T);float gone=L-l,g=smoothstep(.1,2.2,gone);
    S+=turn(aT.xyz+g*g*(R1-.5)*vec3(.55,.55,.9),T,gone*1.25);                          /* a stream is a rope that untwists as it arrives */
    S+=g*.11*vec3(sin(l*4.+t*3.+aM.y*2.),sin(l*5.2-t*2.4+aM.y),sin(l*3.1+t*2.+1.));    /* the flock wavers as one */
    p=mix(p,uN.xyz+S*uN.w,k);}
  float a=t-aM.x;if(a>0.){
    p+=smoothstep(0.,.8,a)*uQ.w*(vec3(sin(t*(1.1+R1.x)+R1.y*40.),sin(t*(1.3+R1.y)+R1.z*40.),2.*sin(t*(.9+R1.z)+R1.x*40.))+vec3(0.,0.,2.2*sin(t*.9+aT.x*2.+aM.y*1.7)));p=wake(p,t);}
  return p;}
vec3 drip(float t,float t0){float a=max(0.,t-t0);vec3 p=uN.xyz+aT.xyz*uN.w+(R1-.5)*vec3(2.6,1.2,2.6)*(1.-exp(-a*1.5));p.y-=(4.4+2.6*R2.x)*(a-(1.-exp(-1.3*a))/1.3);return p;}
vec4 clip(vec3 p,float k){yw=p.y;vec4 a=uVP*vec4(p,1.);return k>0.?mix(a,uO*vec4(p,1.),k):a;}
void main(){
  R1=vec3(pcg(uvec3(gl_InstanceID,11,uKind)))/4294967295.;R2=vec3(pcg(uvec3(gl_InstanceID,23,uKind)))/4294967295.;
  float t=uEye.w,t0=0.,px=uW.z;gl_Position=vec4(2.,2.,2.,1.);vA=vec4(0);vC=vec3(0);
  float size,lum,hot=.6;vec3 col;
  if(uKind==1){                                                                    /* burning crumbs from the lower edges */
    float per=aM.y,c=floor((t-aM.x)/per);t0=c*per+aM.x;R1=vec3(pcg(uvec3(gl_InstanceID,int(c)+50,3)))/4294967295.;R2=vec3(pcg(uvec3(gl_InstanceID,int(c)+90,5)))/4294967295.;
    float life=per*(.55+.4*R1.z),a=(t-t0)/life;if(a>1.||t0<14.95+R2.y||t0>uQ.x-.4||R2.z>smoothstep(15.,17.,t0)*.75)return;
    col=mix(mix(vec3(1.,.62,.20),uTint[int(aM.z)],.25),vec3(1.,.16,.02),smoothstep(.25,.9,a));lum=5.5*(1.-a)*(1.-a)*(.55+.9*hash(floor(t*19.+R1.x*7.)+R1.y*78.));size=.95;
  }else{
    float s=t-13.;if(s<=0.)return;
    int g=int(aM.y),shell=int(aD.w);bool edge=aM.z>.5;float a=t-aM.x;
    float tw=.5+.5*sin(t*(3.+8.*R1.x)+R1.y*50.),tw2=pow(.5+.5*sin(t*(1.7+5.*R1.z)+R2.x*60.),12.);
    vec3 di=normalize(aD.xyz);float fr=dot(di,AX),face=mix(1.,(.42+.95*smoothstep(-.7,.9,sin(di.x*4.3+di.y*3.1+aD.w*2.)*sin(di.y*4.1-di.z*3.7)+.5*sin(di.z*8.1+di.x*6.)))*mix(1.15,.62,fr*fr*fr*fr),smoothstep(.05,.3,s));
    vec3 own=uInk[shell],hold=edge?mix(uTint[g],vec3(1.,.70,.28),.04+.30*R2.y*R2.y*R2.y):mix(uTint[g],vec3(1.,.52,.10),g==1?.0:.02+.26*R2.x*R2.x*R2.x);
    float glint=smoothstep(.45,.95,tw2);hold=mix(hold,vec3(1.,.80,.50),glint*(edge?.35:.55));
    float k=smoothstep(-.35,.25,a);col=mix(own,hold,k);
    float fly=(.20+.80*smoothstep(0.,.30,s))*(shell==0?mix(3.4,.62,smoothstep(.55,1.45,s)):mix(2.3,.62,smoothstep(.15,1.2,s)))*(R2.x>.90?2.6:.22+1.0*R1.z*R1.z)*face*mix(1.,.30+1.9*tw*tw,smoothstep(.5,1.,s));          /* burning low, they begin to glitter */
    float stay=edge?1.8+1.1*tw+6.5*tw2:1.2+1.0*tw+9.*tw2*step(.45,R2.y);
    float dense=smoothstep(-.95,-.5,a)*(1.-smoothstep(-.12,.12,a));
    lum=(mix(fly*mix(1.,.62,dense),stay,k)+2.2*exp(-a*a/.007)*(edge?1.:.3))*(1.-smoothstep(uQ.x+.35,uQ.x+.95,t));
    hot=mix(.55,.04+.75*glint,k);size=mix(R2.x>.90?1.45:.72+.35*R2.z,edge?1.15+.5*R2.z:1.05+.95*R2.z*R2.z*R2.z,k);}
  int K=int(uW.x),j=gl_VertexID>>1;float side=float(gl_VertexID&1)*2.-1.,u=float(j)/float(K),u0=K>1?max(0.,u-.5/float(K)):0.,u1=K>1?min(1.,u+.5/float(K)):1.;
  float ta=t-uW.y*u0,tb=t-uW.y*u1;vec3 pa,pb;
  if(uKind==1){pa=drip(ta,t0);pb=drip(max(tb,t0),t0);}else{pa=flight(ta);pb=flight(max(tb,13.));}
  vec4 A=clip(pa,K>1?0.:u0),B=clip(pb,K>1?0.:u1);if(uMode.x>.5&&yw<0.)return;
  const float N=.35;if(A.w<N&&B.w<N)return;if(A.w<N)A=mix(A,B,(N-A.w)/(B.w-A.w));if(B.w<N)B=mix(B,A,(N-B.w)/(A.w-B.w));      /* cut at the lens */
  vec2 H=uView.yz*.5,a2=A.xy/A.w*H,b2=B.xy/B.w*H,d=a2-b2;float len=length(d);d=len>1e-3?d/len:vec2(0,1);
  float D=mix(A.w,B.w,j==0?0.:j==K?1.:.5),w=size*px*pow(82./max(D,1.),.52),w2=max(w,.95),e=(w/w2)*(w/w2);w2+=max(0.,5./D-1.)*2.*px;
  float z=mix(A.z/A.w,B.z/B.w,j==0?0.:j==K?1.:.5);
  if(K>1){vec2 c=j==0?a2:j==K?b2:.5*(a2+b2);w2=max(w2*uW.w,.8);vA=vec4(side,u,-1.,0.);float am=smoothstep(.0,.8,u);if(uKind==0&&aD.w<.5)col=mix(col,mix(col,vec3(1.,.30,.03),am*.8),1.-smoothstep(14.,14.6,t));vC=col*lum*smoothstep(1.,6.,D)*smoothstep(1.5,11.,yw)*uTr*(aD.w<.5?1.:.6);gl_Position=vec4((c+vec2(-d.y,d.x)*side*w2*1.8)/H,z,1.);return;}
  float L=len/w2;vA=vec4(side*1.6,j==0?-1.6:L+1.6,0.,L);
  vC=col*lum*e*smoothstep(1.5,11.,yw)*smoothstep(.6,5.,D)*uW.w/(1.+.22*L);vA.z=hot;
  gl_Position=vec4(((j==0?a2+d*w2*1.6:b2-d*w2*1.6)+vec2(-d.y,d.x)*side*w2*1.6)/H,z,1.);
}`,
F_ONE=`in vec4 vA;in vec3 vC;out vec4 o;void main(){
  if(vA.z<-.5){float I=exp(-vA.x*vA.x*3.)-.05,f=1.-vA.y;o=vec4(vC*max(I,0.)*f*f*smoothstep(0.,.06,vA.y),1.);return;}
  float y=clamp(vA.y,0.,vA.w),d=vA.x*vA.x+(vA.y-y)*(vA.y-y),h=vA.x*vA.x+vA.y*vA.y;if(d>2.56)discard;
  float f=vA.w>0.?y/vA.w:0.;vec3 c=vC*(exp(-d*2.5)-.0017)*mix(1.,.28,f);
  o=vec4(c+max(vC.r,max(vC.g,vC.b))*vec3(1.,.86,.62)*vA.z*exp(-h*5.),1.);}`;

/* smoke and glowing air. The left half of the picture is what lies behind the towers, the right half what hangs between them.
   S: middle, radius; Q: density, seed, hollow 0..1, sheet; L: lamp, its w; M: its colour, sheet in W */
const F_SMOKE=`in vec2 uv;out vec4 o;uniform highp sampler3D uNo;uniform vec3 uX,uY,uZ;uniform vec4 S[12],Q[12],L[8],M[8];uniform ivec2 uC;uniform vec4 uA;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uNo,(i+f+.5)/32.).r;}
float fb(vec3 p){return n3(p)*.5+n3(p*2.13+7.)*.28+n3(p*4.4+3.)*.15+n3(p*9.1)*.07;}
void main(){
  float sheet=step(.5,uv.x);vec2 n=vec2(fract(uv.x*2.),uv.y)*2.-1.;vec3 d=normalize(uX*n.x+uY*n.y+uZ),e=uEye.xyz,c=vec3(0);float T=1.;
  for(int i=0;i<uC.x;i++){
    if(abs(Q[i].w-sheet)>.5)continue;
    vec3 q=S[i].xyz-e;float b=dot(q,d),r=S[i].w;if(b<0.)continue;float h=(dot(q,q)-b*b)/(r*r);if(h>2.2)continue;
    float hol=Q[i].z,g=exp(-h*1.7);
    if(hol>0.){float k=sqrt(h);g=mix(g,exp(-pow((k-.84)/.20,2.))*.9+.22*smoothstep(1.,.5,k)*k*k,hol);}
    vec3 p=d*b-q,x=e+d*b;float f=fb(p/r*2.6+Q[i].y+vec3(0.,-uA.x*.05,uA.x*.03));
    float f2=fb(p/r*2.6+Q[i].y+d*1.1+vec3(0.,-uA.x*.05,uA.x*.03));
    float a=clamp(Q[i].x*g*smoothstep(.30,.72,f*.62+f2*.38+g*.12-.04)*smoothstep(2.2,1.4,h),0.,.92);if(a<.002)continue;
    vec3 li=vec3(0);for(int j=0;j<uC.y;j++){vec3 v=L[j].xyz-x;float k=dot(v,v);li+=M[j].rgb*.62/(1.+k/(L[j].w*.40));}
    c+=T*a*li*(.45+.9*smoothstep(.35,.7,f));T*=1.-a;}
  /* light scattered by the air itself, along the whole ray */
  for(int j=0;j<uC.y;j++){if(abs(M[j].w-sheet)>.5)continue;vec3 v=L[j].xyz-e;float b=dot(v,d),h=sqrt(max(dot(v,v)-b*b,0.)+L[j].w*.03);c+=M[j].rgb*uA.y*(atan(b/h)+1.5708)/h*exp(-h*h/(L[j].w*2.4));}
  o=vec4(c,1.-T);}`;
const F_LAY=`in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec3 X;void main(){vec2 p=vec2(clamp(uv.x,X.y,1.-X.y)*.5+X.x,uv.y);vec4 c=texture(uT,p);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=c*X.z+vec4(c.rgb*(n-.5)*.03,0.);}`;
const F_ADD='out vec4 o;uniform sampler2D uT;void main(){o=vec4(texelFetch(uT,ivec2(gl_FragCoord.xy),0).rgb,1.);}';
const V_LAY='uniform float uD;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,uD,1.);}';

/* ================= the part ================= */
(NY.crossParts=NY.crossParts||{}).sparks=function(R){
const gl=R.gl,{M,clamp,mix,smooth,lin}=R,T=R.T;
let P={},big=null,drips=null,wayT=null,noT=null,smoke=null,none=null,ways=null,joins=new Float32Array(4),Rn=Math.random,shown=0;
const BANG=[0,62,-66],REACH=62,SPEED=3.9,PASS=22.0;            /* the burst (m), its radius; how fast the streams run (numeral heights a second); when we go through the 0 */

/* ---------- colour: evened out, a pure blue needs more light than gold to look as bright ---------- */
const INK=(()=>{const c=NY.C||{},o={},b={g:1,o:1.1,r:1.25,m:1.2,v:1.7,b:1.9,c:1.05,e:1.05,w:.95},f={g:'#FFB234',o:c.orange||'#FF7A1A',r:c.red||'#FF3B30',m:c.magenta||'#FF2E88',v:c.violet||'#7A3DFF',b:c.blue||'#2F6BFF',c:c.cyan||'#16C7FF',e:c.green||'#1FD17A',w:'#DDE6FF'};
  for(const k in f)o[k]=lin(f[k]).map(v=>v*b[k]);o.k=lin('#FFA02A');o.l=lin('#FFDD9C');o.d=lin('#F0641A').map(v=>v*.8);return o})();
const TINT=[[1.25,.010,.16],[1.15,.42,.022],[.012,.22,1.9],[.42,.022,1.8]];                    /* red-magenta, gold, blue, violet: the page's glossy numerals */
const SPHERE=[INK.g,INK.m,INK.v,INK.c];

/* ---------- the vocabulary, from sky.js. s: radius in units; k: how many stars ---------- */
function layer(o){
  const d={n:300,R:.5,A:11,vt:.16,kf:1.4,wind:.004,life:2,lj:.25,tail:.09,drift:0,hw:1.75,tw:1.2,hl:5,tl:2.2,dec:1.5,grain:0,glit:0,late:.6,mode:0,slow:.94,arms:0,ang:0,ts:0,tj:0,m:1,r2:0,chg:2,deal:0,wave:0,hz:0,ax:null,x:0,c:'gg',seg:4};Object.assign(d,o);
  if(!d.ax){const a=Rn()*6.283,z=Rn()*2-1,q=sqrt(1-z*z);d.ax=[q*cos(a),q*sin(a),z]}
  const c=[];for(let k=0;k<4;k++)c.push(...INK[d.c[k]||(k>1?d.c[0]:d.c[k-1])]);
  d.u=new Float32Array([0,0,0,0, d.R,d.A,d.A>0?1/log(1+d.A):1,0, d.vt,d.kf,d.wind,Rn()*60000|0, d.life,d.lj,d.tail,d.drift, d.hw,d.tw,d.hl,d.tl, d.dec,d.grain,d.glit,d.late, d.mode,d.slow,d.arms,d.ang, d.ts,d.tj,d.m,d.r2, d.chg,d.deal,d.wave,d.hz, d.ax[0],d.ax[1],d.ax[2],d.x]);
  d.C=new Float32Array(c);d.end=(d.mode===4?d.x:d.ts*(1+d.tj*.5))+d.life+d.tail+(d.mode===3?d.arms*d.x:0);return d}
const tip=f=>{const a=Rn()*6.283;return[cos(a)*f,sin(a)*f,1]};
const KIND={
  peony:(s,c,k)=>[layer({n:560*k,R:s,c:c,chg:c[1]===c[0]?2:.42,life:2.1,tail:.13}),layer({n:110*k,R:s*.42,c:(c[2]||c[1])+(c[2]||c[1]),life:1.7,hl:4,hw:1.5})],
  chrys:(s,c,k)=>[layer({n:300*k,R:s,c:c[0]+c[1]+c[0]+(c[2]||'d'),chg:.5,life:2.5,tail:.95,tl:1.5,tw:1.15,dec:1.3,grain:.55,seg:8,vt:.2,slow:.9}),layer({n:90*k,R:s*.4,c:c[1]+c[1],life:1.6,hl:4})],
  brocade:(s,c,k)=>[layer({n:330*k,R:s,A:7,c:c[0]+c[1]+'gk',chg:.35,life:3.0,lj:.35,tail:1.6,drift:.05,vt:.36,kf:.9,tl:2.2,tw:1.5,hl:4,hw:1.5,dec:.55,grain:1,seg:11,slow:.4}),layer({n:150*k,R:s*.96,A:7,c:'glgk',life:2.8,lj:.35,tail:1.6,drift:.06,vt:.34,kf:.9,tl:2.6,tw:1.8,hl:1.5,hw:1.2,dec:.35,grain:1,glit:.55,seg:10,slow:.4})],
  willow:(s,c,k)=>[layer({n:300*k,R:s,A:7,c:'gokd',chg:.4,life:4.2,lj:.35,tail:2.6,drift:.035,vt:.46,kf:.8,tl:1.7,tw:1.3,hl:2.6,hw:1.4,dec:.7,grain:1,seg:13,slow:.35})],
  palm:(s,c,k)=>[layer({n:13*(8+8*k|0),R:s*1.05,A:6,mode:2,arms:13,c:c[0]+c[0]+'kd',life:2.3,tail:1.2,drift:.026,vt:.34,tl:1.3,tw:1.25,hl:7,hw:2.6,dec:1.5,grain:.9,seg:10,slow:.72}),layer({n:64*k,R:s*.33,c:(c[1]||'m')+(c[2]||c[1]||'m'),chg:.5,life:1.5,slow:.5})],
  ring:(s,c,k)=>{const a=tip(.55);return[layer({n:110*sqrt(k),R:s,mode:1,ax:a,c:c[0]+c[0],life:2,hw:2.1,slow:.985}),layer({n:80*k,R:s*.4,c:(c[1]||c[0])+(c[1]||c[0]),life:1.7})]},
  rings:(s,c,k)=>[layer({n:120*sqrt(k),R:s,mode:1,ax:tip(.5),c:c[0]+c[0],life:2.2,hw:2.1,slow:.985}),layer({n:120*sqrt(k),R:s*.98,mode:1,ax:tip(.9),c:c[1]+c[1],life:2.2,hw:2.1,slow:.985}),layer({n:150*k,R:s*.45,c:(c[2]||c[0])+(c[2]||c[0]),life:1.8})],
  ghost:(s,c,k)=>[layer({n:520*k,R:s,c:c[0]+c[1],chg:.40,wave:1,life:2.7,lj:.12,hl:4.4,ax:[.8,.6,.1]})],
  strobe:(s,c,k)=>[layer({n:260*k,R:s,c:c[0]+c[0],hz:7,life:3.4,lj:.3,vt:.2,hl:4,hw:1.35,late:0,slow:.3}),layer({n:200*k,R:s*.92,c:(c[1]||c[0])+(c[1]||c[0]),life:1.2,hl:3.4})],
  cross:(s,c,k)=>[layer({n:4*(20+14*k|0),R:s*.72,m:4,ts:.72,tj:.1,r2:-.30*s-.05,x:1,c:c[0]+c[1]+c[0]+(c[2]||c[1]),chg:.35,life:1.15,tail:.45,tl:2.6,tw:1.5,hl:7,hw:2.2,dec:2.2,grain:.25,seg:7,lj:.15}),layer({n:70*k,R:s*.26,c:c[1]+c[1],life:1.5})],
  multi:(s,c,k)=>{const m=clamp(84*k|0,26,110);return[layer({n:11*m,R:s*.80,m:m,ts:.60,tj:.5,r2:s*.46,x:1,deal:3,c:c[0]+c[1]+c[2]+'k',life:1.7,tail:.2,hl:4.6,tl:1.8,seg:5})]},
  crackle:(s,c,k)=>{const u=layer({n:300*k,R:s,c:c[0]+c[1]+c[0]+'d',chg:.6,life:1.5,lj:.04,tail:.5,tl:1.3,seg:6,late:.2}),v=layer({n:5*(300*k|0),R:s,m:5,ts:1.5,tj:.45,r2:.10,x:0,c:'lggk',life:.55,lj:.6,hl:6,hw:.95,tail:.05,late:0,hz:10});v.u[11]=u.u[11];v.u.set(u.u.subarray(36,39),36);return[u,v]},
  fan:(s,c,k,o)=>[layer({n:o.g*(7+7*k|0),R:s,A:-1.05,mode:3,arms:o.g,ang:o.ang,x:o.step,ax:[o.lean||0,1,0],c:c[0]+(c[1]||c[0])+c[0]+(c[2]||'d'),deal:c[1]&&c[1]!==c[0]?2:0,life:2.3,lj:.1,tail:.9,drift:.028,vt:.75,kf:.9,hl:7,hw:2.4,tl:1.5,tw:1.3,dec:1.7,grain:.85,seg:9,slow:.9,late:.2})],
  fount:(s,c,k,o)=>[layer({n:640*k,R:s,A:-1.3,mode:4,ang:o.ang||.3,x:o.dur,ax:[o.lean||0,0,0],slow:.55,c:c[0]+(c[1]||c[0])+c[0]+(c[2]||'d'),chg:.45,life:1.7,tail:.22,vt:.95,kf:1,hl:3,hw:1.1,tl:1.8,tw:.9,dec:3.5,grain:.5,seg:4,late:.8})],
  nova:(s,c,k)=>[layer({n:1300*k,R:1.36,A:16,c:'vbvb',chg:.45,life:1.75,tail:.36,tl:2,hl:6,hw:2.2,tw:1.4,slow:.42,vt:.1,seg:6}),layer({n:1400*k,R:1.12,A:15,c:'mvmv',chg:.55,life:1.85,tail:.38,tl:2,hl:6,hw:2.1,tw:1.4,slow:.4,vt:.12,seg:6}),
    layer({n:1200*k,R:.86,A:14,c:'ommm',chg:.5,life:1.9,tail:.42,tl:1.9,hl:6,hw:2,slow:.45,vt:.14,seg:6}),layer({n:800*k,R:.62,A:12,c:'lgkd',chg:.35,life:2.0,lj:.4,tail:.8,tl:1.7,hl:5,grain:.7,dec:1.4,drift:.02,slow:.5,vt:.22,seg:10})],
  comet:(s,c,k,o)=>[layer({n:R.small?44:70,mode:5,A:-1,life:o.life,lj:0,tail:o.tail,drift:o.drift,ang:1.5,c:'lgkd',hl:15,hw:4.0,tl:1.5,tw:.85,dec:2.3,grain:1,seg:22,late:0,ax:o.from})]
};
/* When, what, where. t, kind and side are the score of sky.js, which the sound follows. x, y: place in the picture at that moment (-1..1, y already above the roofs);
   d: metres away (over 125: behind the towers); s: radius in half picture heights there */
const SHOW=[];
(()=>{const a=(t,kind,x,y,d,s,c,o)=>SHOW.push(Object.assign({t,kind,x,y,d,s,c,rise:0},o));
  a(.045,'nova',0,0,120,1,'go',{glow:3,at:[0,82,-98],m:44});
  a(1.5,'brocade',-.46,.84,112,.66,'gog',{rise:.9});a(1.8,'chrys',.48,.84,116,.62,'mgm',{rise:.9});a(2.35,'peony',.02,.84,170,.42,'gmm',{rise:.9});
  a(2.7,'palm',.42,.36,190,.44,'gm',{rise:.8});a(2.9,'palm',-.44,.34,190,.44,'gm',{rise:.8});a(3.2,'brocade',-.32,.92,112,.50,'omg',{rise:.8});a(3.45,'peony',.34,.88,104,.48,'mgg',{rise:.8});
  a(4.2,'ghost',.34,.76,108,.68,'cv',{rise:.9});a(4.4,'rings',-.36,.74,90,.56,'cvb',{rise:.9});a(4.8,'peony',-.36,.34,230,.42,'vcc',{rise:.8});a(5,'strobe',.42,.36,230,.46,'wb',{rise:.8});
  a(5.25,'ring',-.02,.76,92,.46,'vc',{rise:.8});a(5.5,'peony',.10,.40,270,.36,'cbw',{rise:.8});
  a(6,'fan',-1,0,0,1.0,'og',{roof:-1,o:{g:9,ang:.42,step:.05,lean:.34}});a(6,'fan',1,0,0,1.0,'og',{roof:1,o:{g:9,ang:-.42,step:.05,lean:-.34}});a(6.6,'fan',0,0,0,1.05,'gr',{roof:0,o:{g:11,ang:.62,step:.03}});
  a(6.5,'palm',-.34,.66,82,.70,'gr',{rise:.9});a(6.7,'palm',.36,.70,92,.70,'gr',{rise:.9});a(6.95,'crackle',0,.66,130,.56,'rg',{rise:.8});a(7.15,'crackle',-.40,.40,190,.42,'og',{rise:.8});a(7.3,'crackle',.44,.42,190,.42,'og',{rise:.8});
  a(7.8,'multi',-.34,.60,110,.82,'egc',{rise:.9});a(8,'cross',.38,.66,84,.72,'egg',{rise:.9});a(8.25,'cross',-.40,.34,220,.46,'cee',{rise:.8});a(8.35,'chrys',.44,.34,230,.46,'egg',{rise:.8});a(8.5,'multi',.06,.70,130,.78,'cbe',{rise:.9});
  a(9.2,'brocade',-.42,.62,82,.88,'mvv',{rise:.9});a(9.35,'chrys',.46,.66,94,.86,'cbb',{rise:.9});
  [-1,-.55,0,.55,1].forEach((x,i)=>a(9.2+abs(i-2)*.12,'fount',x,0,0,.85,'gmo'[i%2?1:0]+'g',{roof:x,o:{dur:1.9,ang:.34,lean:-x*.18}}));
  a(9.7,'peony',0,.68,112,.66,'gmm',{rise:.9});a(9.8,'strobe',.02,.62,170,.80,'gr',{rise:.8});a(9.95,'cross',-.22,.36,210,.48,'goo',{rise:.8});a(10.1,'peony',.24,.38,230,.46,'vmm',{rise:.8});a(10.15,'chrys',-.46,.46,170,.56,'gmo',{rise:.8});a(10.25,'chrys',.50,.48,170,.56,'gmo',{rise:.8});
  a(10.4,'multi',.10,.76,100,.60,'mgc',{rise:.8});a(10.45,'crackle',0,.54,150,.80,'gm',{rise:.7});a(10.65,'peony',-.36,.74,82,.60,'mvv',{rise:.8});a(10.8,'willow',.30,.76,78,.72,'cvv',{rise:.8});
  a(T.COMET+.05,'comet',0,0,0,1,'gg',{at:BANG,m:1,o:{life:1.35,tail:1.15,drift:3.6,from:[1.5,-66,-16]}});
  /* far off, for the hour after: the sound has them faintly */
  a(18.8,'chrys',-.40,.44,260,.40,'gmo',{rise:.9});a(19.7,'peony',.46,.40,300,.34,'cvb',{rise:.9});a(20.6,'peony',.36,.30,280,.36,'mgg',{rise:.9});
  /* from above: small flowers opening over the dark park and the rivers */
  const b=(t,kind,x,y,up,m,c)=>a(t,kind,x,y,0,1,c,{up,m,high:true}),far=(t,kind,p,m,c)=>a(t,kind,0,0,0,1,c,{at:p,m,high:true});
  b(22.45,'chrys',-.46,.30,150,40,'gog');b(22.75,'peony',.34,.42,190,46,'mvv');b(23.0,'rings',-.30,-.02,190,38,'cvb');b(23.2,'chrys',.36,-.06,200,44,'gog');b(23.4,'peony',-.42,-.34,230,40,'cbw');b(23.55,'cross',.12,.20,230,64,'goo');
  b(23.7,'peony',.46,-.36,280,46,'vmm');b(23.8,'chrys',-.34,.12,260,74,'mgm');b(24.0,'ghost',.10,-.30,300,58,'cv');b(24.1,'peony',-.52,-.22,300,62,'rgg');b(24.2,'brocade',.42,.02,280,96,'gog');
  far(23.1,'chrys',[320,220,-1700],120,'gog');far(23.35,'multi',[120,260,-1500],150,'egc');far(23.45,'chrys',[-2050,240,-1300],170,'gmo');far(23.6,'peony',[260,300,-2300],150,'vmm');far(23.7,'palm',[-170,240,-1650],140,'gr');
  far(23.8,'peony',[2100,220,-1100],170,'cvv');far(23.9,'chrys',[330,250,-1420],130,'rgg');far(24.0,'peony',[0,270,-2050],160,'goo');far(24.15,'peony',[-200,240,-1220],130,'mgg');far(24.25,'brocade',[180,260,-1750],170,'gog');far(24.35,'peony',[420,240,-1180],120,'cbb');
})();
const SIDE=[-1,-.55,0,.55,1],ROOF=[[-35,43,-50],[-22,54,-111],[0,60.2,-102],[25,47,-109],[35,40,-51]];          /* where a crew stands; the square gives its own as R.roofs */
let laid=-1,live=[];
/* the show, laid out for this picture's shape */
function lay(){
  laid=R.A;const u=min(1,.18+.86*R.A),q=R.small?.52:R.tier>1?1.15:.85;live=[];
  SHOW.forEach((o,i)=>{Rn=R.rng(77+i*131);const S={t:o.t,rise:o.rise,glow:o.glow||clamp(o.s*1.5,.3,1.3),high:!!o.high,low:o.roof!==undefined,kind:o.kind,d:o.d};
    if(o.at){S.p=o.at;S.m=o.m}
    else if(o.roof!==undefined){S.p=(R.roofs||ROOF)[SIDE.indexOf(o.roof)].slice();S.p[1]+=.5;S.m=38}
    else{const c=R.ground(o.t+(o.high?.55:.4)),z=M.norm(M.sub(c.at,c.eye)),x=M.norm(M.cross(z,c.up)),y=M.cross(x,z),h=tan(c.fov/2),slim=R.A<.85,ny=slim?o.y*.92-.02:o.y,nx=slim?o.x*1.15:o.x;
      const v=M.norm([0,1,2].map(j=>z[j]+x[j]*nx*h*R.A+y[j]*ny*h));S.p=M.add(c.eye,v,o.d||clamp((c.eye[1]-o.up)/max(.05,-v[1]),90,900));S.m=o.m||o.d*h*u}
    const n=q*(o.high?.42:clamp(o.s*o.s*3.2,.4,1.6)),s=o.high?.8:o.s;S.L=KIND[o.kind](s,o.c,n,o.o||{});if(o.kind==='nova')S.m=44*max(.62,u);
    S.end=S.L.reduce((a,l)=>max(a,l.end),0);S.i=INK[o.c[0]];S.i2=INK[o.c[1]||o.c[0]];S.R=s*S.m;S.sheet=o.d>125?0:1;
    if(S.rise)S.up=layer({n:9,mode:5,A:-1,ang:.012,life:S.rise,lj:0,tail:.55,drift:.05,c:'lgkd',hl:5,hw:1.5,tl:1.6,tw:.8,dec:4,grain:1,seg:8,late:0,ax:[-S.p[0]*.12/S.m,-max(10,S.p[1]-(o.d>125?30:8))/S.m,0]});
    live.push(S)})}

/* ---------- light ---------- */
let LI=[];
/* what is left of the shells dies away in the held breath */
const hush=(t,S)=>S.t<T.COMET-.3?(1-.9*smooth(11.0,12.0,t))*(1-smooth(12.2,12.9,t)):1;
function lights(t){
  LI=[];const add=(p,c,I,w,near,haze)=>{if(I>.004)LI.push({haze:haze||1,x:p[0],y:p[1],z:p[2],r:c[0]*I,g:c[1]*I,b:c[2]*I,w:w,I:I*max(c[0],c[1],c[2]),near:near})},two=(a,b,k)=>[0,1,2].map(j=>mix(a[j],b[j],k));
  for(const S of live){const a=t-S.t;if(a<=0||a>4||S.kind==='comet')continue;const f=smooth(.3,1.4,a);
    if(S.kind==='nova'){add(S.p,two([1,.62,.26],[1,.10,.40],smooth(.2,1.2,a)),3.4*(1-exp(-a*30))*(.75*exp(-a*3)+.45*exp(-a*a/.9)),5200,1);continue}
    const I=S.glow*(S.high?.35:S.low?.55:1)*(1-exp(-a*13))*(.9*exp(-a*3.2)+.75*exp(-pow(a/1.35,2)));
    add([S.p[0],S.p[1]-(S.low?-10:a*a*1.2),S.p[2]],two(S.i,S.i2,f),I*.95*hush(t,S),S.high?S.m*S.m*3:S.d>125?9000:3000,S.sheet)}
  if(t>T.COMET&&t<13.1){const s=clamp((t-T.COMET-.05)/1.35,0,1),q=pow(1-s,1.75);add([BANG[0]+1.5*q,BANG[1]-66*q,BANG[2]-16*q],[1,.52,.14],1.5*smooth(11.6,12.1,t)*(1-smooth(12.84,12.94,t)),1500,1)}
  const s=t-T.BOOM;
  if(s>0&&s<4){const k=exp(-s*1.9);add([BANG[0],BANG[1]-s*5,BANG[2]+8],two([1,.66,.30],[1,.30,.26],smooth(.05,.9,s)),(1-exp(-s*28))*(7*exp(-s*3.6)+1.8*k)*(1-smooth(1.6,3,s)),4600,1,.5)}
  /* the numerals: three slow warm lamps */
  const on=smooth(14.3,15.9,t)*(1-smooth(PASS,PASS+.7,t));
  if(on>0){const N=R.num,b=i=>.93+.07*sin(t*1.5+i*2.1);add([N.x-.31*N.w,N.y-2,N.z+3],[1,.34,.20],.95*on*b(0),1500,1);add([N.x,N.y-3,N.z+3],[1,.56,.20],.95*on*b(1),1500,1);add([N.x+.31*N.w,N.y-2,N.z+3],[.62,.40,.72],.95*on*b(2),1500,1)}
  LI.sort((a,b)=>b.I-a.I);
  /* six lamps at most, and nobody comes or goes with a jump */
  const cut=LI[6]?LI[6].I:0;R.lights.length=0;LI.slice(0,6).forEach(l=>{const k=(l.I-cut)/l.I;if(k>.001)R.lights.push({x:l.x,y:l.y,z:l.z,r:l.r*k,g:l.g*k,b:l.b*k,w:l.w})})}

/* ---------- smoke ---------- */
const sS=new Float32Array(48),sQ=new Float32Array(48),sL=new Float32Array(32),sM=new Float32Array(32);
function air(t){
  const was=gl.getParameter(gl.FRAMEBUFFER_BINDING);
  const w=max(32,R.W/(R.small?5:4)|0),h=max(32,R.H/(R.small?5:4)|0);
  if(!smoke||smoke.w!==w*2||smoke.h!==h){if(smoke){gl.deleteTexture(smoke.t);gl.deleteFramebuffer(smoke.b)}const x=gl.createTexture(),b=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w*2,h);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);smoke={t:x,b:b,w:w*2,h:h}}
  const L=[],up=1-smooth(20.6,21.7,t);
  const puff=(p,r,d,seed,hol,sheet)=>{if(d>.012)L.push({p,r,d,seed,hol,sheet})};
  if(up>0)for(const S of live){const a=t-S.t;if(a<.08||a>8||S.low||S.high||S.kind==='comet')continue;const nova=S.kind==='nova';
    puff([S.p[0]+a*1.5,S.p[1]-a*.9,S.p[2]],nova?52+9*a:S.R*(.55+.11*a),up*smooth(.08,.8,a)*exp(-a*(nova?.55:.38))*(nova?.34:S.sheet?.36:.24),S.t*7.3%17,0,S.sheet)}
  const s=t-T.BOOM;
  if(s>.02&&up>0){puff([BANG[0],BANG[1]-s*1.5,BANG[2]-6],18+72*(1-exp(-s*2.1)),up*.62*smooth(.02,.12,s)*exp(-s*1.15),3.1,1,1);                    /* the shock */
    puff([BANG[0]+s*.8,BANG[1]-s*1.2,BANG[2]-14],30+26*(1-exp(-s*1.4)),up*.46*smooth(.1,.9,s)*exp(-s*.30),8.7,0,1);puff([BANG[0]-26,BANG[1]-10,BANG[2]-26],34+s*2,up*.28*smooth(.3,1.6,s)*exp(-s*.2),12.1,0,1);puff([BANG[0]+27,BANG[1]-7,BANG[2]-24],34+s*2,up*.28*smooth(.3,1.7,s)*exp(-s*.2),5.3,0,1)}
  if(t>22)for(const S of live){const a=t-S.t;if(!S.high||a<.05||a>3)continue;puff([S.p[0]+a*3,S.p[1]-a,S.p[2]],S.R*(.5+.2*a),.22*smooth(.05,.6,a)*exp(-a*.5)*(1-smooth(24.2,24.9,t)),S.t*5.1%13,0,1)}
  L.sort((a,b)=>b.d*b.r-a.d*a.r);L.length=min(L.length,R.small?8:12);
  const far=p=>hypot(p[0]-R.eye[0],p[1]-R.eye[1],p[2]-R.eye[2]);L.sort((a,b)=>far(a.p)-far(b.p));
  L.forEach((p,i)=>{sS.set([p.p[0],p.p[1],p.p[2],p.r],i*4);sQ.set([p.d,p.seed,p.hol,p.sheet],i*4)});
  const nl=min(8,LI.length);for(let i=0;i<nl;i++){const l=LI[i];sL.set([l.x,l.y,l.z,l.w],i*4);const k=l.haze;sM.set([l.r*k,l.g*k,l.b*k,l.near?1:0],i*4)}
  smoke.on=L.length+nl>0&&t<25;if(!smoke.on){gl.bindFramebuffer(gl.FRAMEBUFFER,was);return}
  gl.bindFramebuffer(gl.FRAMEBUFFER,smoke.b);gl.viewport(0,0,smoke.w,smoke.h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);R.solid();
  const u=R.use(P.smoke),v=R.v,h2=tan(R.fov/2);gl.uniform3f(u.uX,v[0]*h2*R.A,v[4]*h2*R.A,v[8]*h2*R.A);gl.uniform3f(u.uY,v[1]*h2,v[5]*h2,v[9]*h2);gl.uniform3f(u.uZ,-v[2],-v[6],-v[10]);
  gl.uniform4fv(u.S,sS);gl.uniform4fv(u.Q,sQ);gl.uniform4fv(u.L,sL);gl.uniform4fv(u.M,sM);gl.uniform2i(u.uC,L.length,nl);gl.uniform4f(u.uA,t,t>22?.03:mix(.20,.09,smooth(14.2,15.8,t)),0,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,noT);gl.uniform1i(u.uNo,0);R.tri();gl.bindTexture(gl.TEXTURE_3D,null);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,was);gl.viewport(0,0,R.W,R.H);gl.enable(gl.DEPTH_TEST)}
/* one sheet of it, standing at d metres, so that the towers in front hide it */
function sheet(i,d){const u=R.use(P.lay);R.bind(u.uT,0,smoke.t);gl.uniform1f(u.uD,clamp((R.p[10]*-d+R.p[14])/d,-1,.99999));gl.uniform3f(u.X,i*.5,1/smoke.w,1);R.tri()}

/* ---------- drawing ---------- */
/* Desktop: sparks go into a buffer of their own, one sample a pixel, with the scene's depth, and are added in one go: soft dots gain nothing from multisampling, and
   blending them into four samples is what costs. A phone blends within its tiles and would lose more by leaving the picture halfway. */
let own=null,ownOk=!R.small;
function open(){
  if(!ownOk)return false;const ms=gl.getParameter(gl.FRAMEBUFFER_BINDING);
  if(!own||own.w!==R.W||own.h!==R.H){shut();const t=gl.createTexture(),b=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.getExtension('EXT_color_buffer_float')?gl.R11F_G11F_B10F:gl.RGBA16F,R.W,R.H);
    [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,R.W,R.H);
    gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);own={t,b,d,w:R.W,h:R.H};
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){shut();ownOk=false;gl.bindFramebuffer(gl.FRAMEBUFFER,ms);return false}}
  own.ms=ms;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,own.b);gl.blitFramebuffer(0,0,R.W,R.H,0,0,R.W,R.H,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,own.b);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return true}
function close(){gl.bindFramebuffer(gl.FRAMEBUFFER,own.b);gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);gl.bindFramebuffer(gl.FRAMEBUFFER,own.ms);const u=R.use(P.add);R.bind(u.uT,0,own.t);gl.disable(gl.DEPTH_TEST);R.tri();gl.enable(gl.DEPTH_TEST);gl.bindTexture(gl.TEXTURE_2D,null)}
function shut(){if(own){gl.deleteTexture(own.t);gl.deleteFramebuffer(own.b);gl.deleteRenderbuffer(own.d);own=null}}
const busy=t=>live.some(S=>t>S.t-S.rise&&t<S.t+S.end&&hush(t,S)>.01)||t>T.BOOM&&t<PASS+1;
const pixel=()=>(R.reflecting?R.H/2:R.H)/900*(R.small?.92:1)*clamp(sqrt(900/R.cssH),.9,1.15);
function shells(t){
  const u=R.use(P.star),px=max(R.reflecting?.6:.75,pixel()),fade=1-smooth(24.3,24.95,t);gl.bindVertexArray(none);
  const one=(S,l,a,I)=>{if(a<=0||a>l.end)return;const c=l.u,n=R.reflecting?l.n*.6|0:floor(l.n);c[0]=S.p[0];c[1]=S.p[1];c[2]=S.p[2];c[3]=a;c[7]=floor(l.n);
    gl.uniform4f(u.V,S.m,px,I,0);gl.uniform4fv(u.U,c);gl.uniform3fv(u.C,l.C);gl.uniform1i(u.K,l.seg);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,R.reflecting?4:6+2*(l.seg+1),n);shown+=n};
  for(const S of live){const a=t-S.t;if(a<-S.rise||a>S.end||R.reflecting&&S.high)continue;
    if(S.up&&a<.6)one(S,S.up,a+S.rise,1.2);
    if(a>0){const I=hush(t,S)*(1-(R.small?.34:.2)*smooth(9.5,10.1,t)*(1-smooth(11,11.6,t)))*(S.kind==='comet'?1.25:(S.high?1.25:1.5)*fade*(S.kind==='nova'?mix(.12,.9,smooth(.05,1.4,a)):mix(.38,1,smooth(0,.6,a))));for(const l of S.L)one(S,l,a,I)}}}
const uG=new Float32Array(24),FLIP=new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1]);let old=null;
function theOne(t){
  if(t<=T.BOOM||t>PASS+1||!big)return;const N=R.num,u=R.use(P.one),px=max(.7,pixel());
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,wayT);gl.uniform1i(u.uWay,0);gl.uniform4fv(u.uLen,ways);gl.uniform4fv(u.uJ,joins);gl.uniform4f(u.uN,N.x,N.y,N.z,N.h);gl.uniform4f(u.uB,BANG[0],BANG[1],BANG[2],REACH*clamp(.62+.42*R.A,.78,1));
  gl.uniform4f(u.uQ,PASS,(.425-2*HALF)*SLIM*N.h,SPEED,.055);gl.uniformMatrix4fv(u.uO,false,R.reflecting?M.mul(R.vp,FLIP):old);gl.uniform3fv(u.uTint,TINT.flat());gl.uniform3fv(u.uInk,SPHERE.flat());gl.uniform3fv(u.uG,uG);gl.uniform1f(u.uTr,0);
  const I=1/pow(big.n/46000,.22);gl.uniform1i(u.uKind,0);gl.bindVertexArray(big.v);
  /* fine trails behind some of them, as long as they fly */
  const fly=smooth(13.03,13.3,t)*(1-smooth(15.5,16.2,t));
  if(!R.reflecting&&fly>0){const k=R.small?7:10,n=min(big.n,R.small?1300:R.tier>1?8000:4500);gl.uniform4f(u.uW,k,min(.05+.55*(t-13),mix(.55,.19,smooth(13.75,14.45,t))),px,.50);gl.uniform1f(u.uTr,.42*fly*mix(1.15,1.1,smooth(13.7,14.5,t)));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*(k+1),n);shown+=n}
  gl.uniform4f(u.uW,1,mix(.011,.026,smooth(13.3,14.0,t))*mix(1,.6,smooth(19,20.5,t)*(1-smooth(21.62,21.95,t))),px,(R.reflecting?2.4:1)*I);const n=R.reflecting?big.n*.3|0:big.n;gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);shown+=n;
  if(t>14.95){gl.uniform1i(u.uKind,1);gl.bindVertexArray(drips.v);gl.uniform4f(u.uW,1,.075,px,1.15);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,drips.n)}
  gl.bindVertexArray(null)}

/* ---------- the stars of the one, made while the last minute runs ---------- */
async function stars(){
  const n=R.small?(R.tier?15000:10000):R.tier>1?46000:28000,rnd=R.rng(2027),aD=new Float32Array(n*4),aT=new Float32Array(n*4),aM=new Float32Array(n*4);
  const G=[];for(const[i,g]of GLYPH.entries()){await R.nap();const sq=p=>[p[0]*SLIM,p[1]],loops=g.loops.map(P=>P.map(sq)),pen=g.pen.map(sq),x=(i-1.5)*CELL,edge=loops.map(P=>wire(P.concat([P[0]]))),dots=[];
    edge.forEach(w=>{for(let k=0;k<w.len/.012;k++){const p=w.at(k*.012/w.len);dots.push(p[0],p[1])}});G.push({loops,pen,x,edge,dots:new Float32Array(dots)})}
  /* the four streams: from the turning sky in one sweep to the place where the pen begins, then along the stroke */
  const from=[[[-.2,2.2,-1.0],[-3.4,2.0,.6]],[[-1.0,1.9,-1.6],[1.6,2.1,-.8]],[[2.7,.2,1.0],[1.2,-2.6,1.2]],[[1.6,-1.5,-1.2],[3.6,1.6,-.4]]],lead=[1.0,1.1,1.0,1.1],row=new Float32Array(128*4*4);ways=new Float32Array(4);
  for(const[i,g]of G.entries()){await R.nap();const s=g.pen[0],e=g.pen[1],d=M.norm([e[0]-s[0],e[1]-s[1],0]),b=[s[0]+g.x,s[1],0],a=from[i][0],a1=from[i][1],b1=[b[0]-d[0]*lead[i],b[1]-d[1]*lead[i],.35],way=[];
    for(let k=0;k<80;k++){const t=k/80,u=1-t;way.push([0,1,2].map(j=>u*u*u*a[j]+3*u*u*t*a1[j]+3*u*t*t*b1[j]+t*t*t*b[j]))}
    const pen=wire(g.pen),inn=wire(way.concat([b]));for(let k=0;k<90;k++)way.push(M.add(pen.at(k/89),[g.x,0,0]));const w=wire(way);ways[i]=w.len;g.into=joins[i]=inn.len;g.wire=w;for(let k=0;k<128;k++)row.set(w.at(k/127),(i*128+k)*4);
    g.line=new Float32Array(256);for(let k=0;k<128;k++){const p=w.at((inn.len+(w.len-inn.len)*k/127)/w.len);g.line[k*2]=p[0];g.line[k*2+1]=p[1]}}
  wayT=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,wayT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,128,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,128,4,gl.RGBA,gl.FLOAT,row);[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
  await R.nap();
  /* which star goes where: shuffled, so that any first part of the list is a fair sample of all */
  const order=new Uint32Array(n);for(let i=0;i<n;i++)order[i]=i;for(let i=n-1;i>0;i--){const j=rnd()*(i+1)|0,x=order[i];order[i]=order[j];order[j]=x}
  const low=[];let c=0,halt=0,since=performance.now();const breath=async()=>{if(performance.now()-since>6){await R.nap();since=performance.now()}};      /* never more than a few milliseconds at once */
  for(let g=0;g<4;g++){const o=G[g],m=floor(n*(g+1)/4)-floor(n*g/4),ne=m*.44|0,sum=o.edge.reduce((a,w)=>a+w.len,0);let r2=rnd(),r3=rnd();
    for(let k=0;k<m;k++,c++){
      let x,y,z,edge=k<ne;
      if(edge){let s=(k+.8*rnd())/ne*sum,w=0;while(s>o.edge[w].len&&w<o.edge.length-1)s-=o.edge[w++].len;const p=o.edge[w].at(clamp(s/o.edge[w].len,0,1)),j=.009*(rnd()+rnd()-1);x=p[0]+j;y=p[1]+j*(rnd()*2-1);z=(rnd()+rnd()-1)*.05}
      else{do{r2=(r2+.7548776662)%1;r3=(r3+.5698402910)%1;x=(r2-.5)*.92;y=(r3-.5)*1.04}while(!inside(o.loops,x,y));let d=9;const D=o.dots;for(let q=0;q<D.length;q+=2){const a=D[q]-x,b=D[q+1]-y,e=a*a+b*b;if(e<d)d=e}d=min(1,sqrt(d)/HALF);
        x+=(rnd()-.5)*.008;y+=(rnd()-.5)*.008;z=(rnd()<.5?-1:1)*.082*sqrt(max(0,1-(1-d)*(1-d)))*(.7+.3*rnd())}
      const foot=(edge||rnd()<.3)&&!inside(o.loops,x,y-.03);let l=0,b=9;x+=o.x;for(let q=0;q<128;q++){const a=o.line[q*2]-x,c=o.line[q*2+1]-y,e=a*a+c*c;if(e<b){b=e;l=q}}
      const s=l/127,L=o.into+s*(o.wire.len-o.into),i=order[c];
      aT.set([x-o.line[l*2],y-o.line[l*2+1],z,L],i*4);if(foot&&low.length<6000)low.push([x,y,z,g]);
      aM.set([edge?14.66+.56*s+.20*rnd():14.92+.36*s+.52*rnd(),g,edge?1:0,rnd()],i*4);
      aD[i*4+3]=edge&&g!==1?[1,0,3,2][g]:rnd()<.13?1:rnd()<.13?2:0;
      if(++halt%16===0)await breath()}}
  /* directions: every sphere evenly filled; stars that fly together come from the same side */
  const rad=[1,.74,.50,.27],n0=M.norm([.10,-.60,.794]),ex=M.norm(M.cross([0,1,0],n0)),ey=M.cross(n0,ex),side=[2.9,.9,-1.7,-.2],cut=side.map((a,g)=>[a,g]).sort((a,b)=>a[0]-b[0]),rank=[];cut.forEach((c,k)=>rank[c[1]]=k);
  /* sorted by packing key (0..1) and number into one double: the native sort takes a moment where a comparing one would stop the page */
  const sorted=(m,key)=>{const a=new Float64Array(m);for(let k=0;k<m;k++)a[k]=floor(clamp(key(k),0,.999999)*2097152)*131072+k;a.sort();return k=>a[k]%131072};
  for(let s=0;s<4;s++){let m=0;const mine=new Uint32Array(n);for(let i=0;i<n;i++)if(aD[i*4+3]===s)mine[m++]=i;
    const dir=k=>{const z=1-2*(k+.5)/m,f=k*2.3999632,r=sqrt(1-z*z);return[r*cos(f),r*sin(f),z]};
    await R.nap();const dk=sorted(m,k=>{const d=dir(k);return(((atan2(M.dot(d,ey),M.dot(d,ex))-cut[0][0]+PI/4)%(2*PI)+2*PI)%(2*PI))/(2*PI)});
    await R.nap();const mk=sorted(m,k=>(rank[aM[mine[k]*4+1]]+aM[mine[k]*4+3]*.999)/4);await R.nap();
    for(let k=0;k<m;k++){const d=dir(dk(k)),i=mine[mk(k)],q=rad[s]*(s===3?pow(.12+.88*rnd(),.4):.965+.035*rnd());aD[i*4]=d[0]*q;aD[i*4+1]=d[1]*q;aD[i*4+2]=d[2]*q;if(k%512===511)await breath()}}
  const v=gl.createVertexArray(),bufs=[];for(const[i,a]of[aD,aT,aM].entries()){await R.nap();const b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(i,1);gl.bindVertexArray(null);bufs.push(b)}big={v,bufs,n};
  await R.nap();const dn=R.small?420:1100,dT=new Float32Array(dn*4),dM=new Float32Array(dn*4);for(let i=0;i<dn;i++){const p=low[rnd()*low.length|0];dT.set([p[0],p[1]-.005,p[2],0],i*4);dM.set([rnd()*3,1.5+1.5*rnd(),p[3],rnd()],i*4)}
  drips=R.mesh({attributes:[[0,4,dT,1],[1,4,dT,1],[2,4,dM,1]]});drips.n=dn}

return{late:0,
  async build(){
    none=gl.createVertexArray();P={star:R.program(V_STAR,F_STAR),one:R.program(V_ONE,F_ONE),smoke:R.program(R.FULL,F_SMOKE),lay:R.program(V_LAY,F_LAY),add:R.program(R.FULL,F_ADD)};
    await R.nap();const r=R.rng(5),N=new Uint8Array(32*32*32);for(let i=0;i<N.length;i++){N[i]=r()*256;if(i%8192===8191)await R.nap()}noT=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,noT);gl.texStorage3D(gl.TEXTURE_3D,1,gl.R8,32,32,32);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,32,32,32,gl.RED,gl.UNSIGNED_BYTE,N);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]].forEach(a=>gl.texParameteri(gl.TEXTURE_3D,a[0],a[1]));gl.bindTexture(gl.TEXTURE_3D,null);await R.nap();
    await stars();await R.link(Object.values(P))},
  update(){
    const t=R.t;if(abs(laid-R.A)>.004)lay();lights(t);
    const c=R.ground(max(0,t-mix(1/110,1/58,smooth(21.62,21.95,t))));old=M.mul(M.persp(c.fov,R.A,c.near,c.far),M.look(c.eye,c.at,c.up));
    if(t>20)for(let i=0;i<8;i++)uG.set(R.ground(PASS+i*.085).eye,i*3);
    air(t)},
  blend(){
    const t=R.t;shown=0;
    if(smoke&&smoke.on){R.alpha();if(t<22)sheet(0,170);sheet(1,t<21.6?66:t<23?300:700)}
    if(!busy(t))return;const mine=open();R.additive();shells(t);theOne(t);if(mine)close();R.solid();this.stars=shown},
  reflect(){if(!busy(R.t))return;R.additive();shells(R.t);theOne(R.t);R.solid()},
  end(){Object.values(P).forEach(p=>gl.deleteProgram(p.p));[wayT,smoke&&smoke.t,noT].forEach(x=>x&&gl.deleteTexture(x));if(smoke)gl.deleteFramebuffer(smoke.b);shut();if(big){big.bufs.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(big.v)}if(drips){drips.bufs.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(drips.v)}gl.deleteVertexArray(none);big=drips=smoke=null;live=[]}
}};
})();
