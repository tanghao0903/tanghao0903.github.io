/* New Year 2027 · the living sky behind the whole new page, and the fireworks.
   NY.sky = {prepare(canvas), start(), stop(), mood(t), launch({at}), poke(x,y), lights(), css(t)}

   sky        one ramp of colour per mood, hand-picked and blended in OKLab, plus drifting high cloud, sun, smoke and the light the shells throw
              on all of it. Drawn small, because nothing in it is sharp.
   sparks     every star is a ribbon the vertex shader lays along its own flight path (closed-form drag and gravity, nothing is simulated), so any
              moment can be drawn directly: a slow device drops frames, never time. HDR, additive, then bloom.
   Space: half the screen height is 1, the screen is the plane z=0, the eye is at z=CZ.
   launch({at}): at = performance.now() of the detonation, default now. The show is a function of the time since then. */
(function(){
'use strict';
var NY=window.NY=window.NY||{},doc=document,CZ=2.6,PHONE=Math.min(innerWidth,innerHeight)<600,R=Math.random,
  clamp=function(v,a,b){return v<a?a:v>b?b:v},mix=function(a,b,t){return a+(b-a)*t},smooth=function(a,b,v){v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
function reduced(){return NY.reduce!==undefined?NY.reduce:matchMedia('(prefers-reduced-motion: reduce)').matches}

/* ---------- colour ---------- */
function lin(h){return[1,3,5].map(function(i){var v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)})}
function lab(c){var l=Math.cbrt(.4122214708*c[0]+.5363325363*c[1]+.0514459929*c[2]),m=Math.cbrt(.2119034982*c[0]+.6806995451*c[1]+.1073969566*c[2]),s=Math.cbrt(.0883024619*c[0]+.2817188376*c[1]+.6299787005*c[2]);
  return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function unlab(c){var l=c[0]+.3963377774*c[1]+.2158037573*c[2],m=c[0]-.1055613458*c[1]-.0638541728*c[2],s=c[0]-.0894841775*c[1]-1.291485548*c[2];l*=l*l;m*=m*m;s*=s*s;
  return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(function(v){return clamp(v,0,1)})}
function css3(c){return'rgb('+c.map(function(v){return Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))}).join(',')+')'}

/* The journey. m: mood; s: the sky from the top of the screen to the bottom (at Y); hi: cloud where the light catches it, lo: its deep side; c: how much cloud.
   From gold to blue it goes round by pink and lilac, never straight across, which would be grey. */
var Y=[0,.2,.4,.58,.74,.88,1],DAY=[
  {m:0,s:['#03020F','#06041A','#0C0832','#150E4E','#21166E','#3A2198','#6A2EC2'],hi:'#4A2EBC',lo:'#070524',c:.36},
  {m:.1,s:['#0C0839','#160E5A','#25187F','#3D22AE','#5F2ED6','#8B38E4','#BE43D8'],hi:'#9A4BFF',lo:'#1B0F66',c:.5},
  {m:.2,s:['#1D1172','#321AA8','#4F27D6','#6E34F3','#943DF8','#C042E8','#EE4ABF'],hi:'#C45CFF',lo:'#3C1BB4',c:.55},
  {m:.3,s:['#4420BC','#642ADF','#8A33F3','#B438EC','#DB3BCF','#F740A4','#FF5C8C'],hi:'#FF6FD8',lo:'#6D26D8',c:.6},
  {m:.4,s:['#7C2CE2','#A632E4','#D133CD','#F230A0','#FF3984','#FF566E','#FF7E5C'],hi:'#FF7FAE',lo:'#B02BD0',c:.6},
  {m:.5,s:['#B42DD2','#DF2EB0','#FB348E','#FF4871','#FF6556','#FF8644','#FFAA40'],hi:'#FF9A70',lo:'#D62AA6',c:.6},
  {m:.6,s:['#EE3399','#FF4079','#FF545D','#FF6E47','#FF8B38','#FFAA3A','#FFC850'],hi:'#FFBC62',lo:'#F53A7C',c:.6},
  {m:.7,s:['#FF5374','#FF6A58','#FF8443','#FF9F37','#FFB93D','#FFD058','#FFE48C'],hi:'#FFE09A',lo:'#FF5F62',c:.6},
  {m:.8,s:['#FF7F78','#FF9560','#FFAC4E','#FFC24E','#FFD465','#FFE48C','#FFF1BC'],hi:'#FFF3CC',lo:'#FF8A5A',c:.55},
  {m:.87,s:['#D79BE6','#F2A9CF','#FFBCB0','#FFCF9C','#FFE0A0','#FFECB8','#FFF6D8'],hi:'#FFF8E8',lo:'#F7A0C0',c:.5},
  {m:.905,s:['#8FA2FF','#B7AEFF','#E6B8F4','#FFC2D6','#FFD5BC','#FFE4B2','#FFF2CA'],hi:'#FFF0F4',lo:'#C49CF2',c:.5},
  {m:.94,s:['#4C94FF','#6CA9FF','#94BFFF','#C0D5FF','#EFD8F6','#FFE1D0','#FFEFC4'],hi:'#FFFFFF',lo:'#A9BEFF',c:.5},
  {m:1,s:['#1F7BFF','#3B93FF','#5DACFF','#84C5FF','#ABDBFF','#D0EDFF','#EEF9FF'],hi:'#FFFFFF',lo:'#7DBBFF',c:.55}];
DAY.forEach(function(k){k.s=k.s.map(function(h){return lab(lin(h))});k.hi=lab(lin(k.hi));k.lo=lab(lin(k.lo))});
function mid(a,b,t){return[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]}
/* everything about the sky at mood t */
function sky(t){
  t=clamp(t,0,1);var i=0;while(i<DAY.length-2&&t>DAY[i+1].m)i++;
  var a=DAY[i],b=DAY[i+1],k=clamp((t-a.m)/(b.m-a.m),0,1);
  return{s:a.s.map(function(c,j){return mid(c,b.s[j],k)}),hi:unlab(mid(a.hi,b.hi,k)),lo:unlab(mid(a.lo,b.lo,k)),c:mix(a.c,b.c,k),
    night:1-smooth(.16,.40,t),up:smooth(.50,.80,t),day:smooth(.80,1,t)}
}
function ramp(k,n,out){                                      /* n samples top to bottom, smooth through the stops */
  for(var i=0;i<n;i++){var y=i/(n-1),j=0;while(j<Y.length-2&&y>Y[j+1])j++;
    var t=(y-Y[j])/(Y[j+1]-Y[j]),p0=k.s[Math.max(0,j-1)],p1=k.s[j],p2=k.s[j+1],p3=k.s[Math.min(Y.length-1,j+2)],h=Y[j+1]-Y[j],
      h0=j?Y[j+1]-Y[j-1]:h,h1=j<Y.length-2?Y[j+2]-Y[j]:h,t2=t*t,t3=t2*t,c=[0,1,2].map(function(q){
        var m1=(p2[q]-p0[q])/h0*h,m2=(p3[q]-p1[q])/h1*h;return(2*t3-3*t2+1)*p1[q]+(t3-2*t2+t)*m1+(3*t2-2*t3)*p2[q]+(t3-t2)*m2});
    c=unlab(c);out[i*4]=c[0];out[i*4+1]=c[1];out[i*4+2]=c[2];out[i*4+3]=1}
  return out;
}
/* the sun: place in half screen heights from the middle, radius, strength of its glow */
function sun(k,asp){var u=Math.min(1,asp*1.25);return{x:k.day*k.day*asp*.52,y:mix(-1.75,-.86,k.up)+k.day*1.56,r:mix(.36,.13,k.day)*u,g:k.up*mix(1,.62,k.day),d:smooth(.55,.9,k.up)*(1-smooth(.05,.5,k.day))}}            /* d: the disc itself; higher up it is all glare */
var cssKey=-1,cssVal='';
function cssOf(t){
  var q=Math.round(clamp(t,0,1)*400)/400;if(q===cssKey)return cssVal;cssKey=q;
  var k=sky(q),n=13,a=ramp(k,n,[]),st=[],asp=innerWidth/Math.max(1,innerHeight),s=sun(k,asp),v='';
  for(var i=0;i<n;i++)st.push(css3([a[i*4],a[i*4+1],a[i*4+2]])+' '+(i/(n-1)*100).toFixed(1)+'%');
  if(s.g>.01){var ray=function(g,b,al){return'rgba(255,'+Math.round(mix(g,255,k.day))+','+Math.round(mix(b,255,k.day))+','+(al*s.g).toFixed(2)+')'};
    v='radial-gradient(circle at '+(50+s.x/asp*50).toFixed(1)+'% '+(50-s.y*50).toFixed(1)+'%,'+ray(251,236,1)+' 0,'+ray(242,200,.74)+' '+(s.r*48).toFixed(1)+'vh,'+ray(228,160,.28)+' '+(s.r*95).toFixed(1)+'vh,'+ray(220,150,0)+' 90vh),'}
  return cssVal=v+'linear-gradient(180deg,'+st.join(',')+')';
}

/* ---------- shaders ---------- */
var HEAD='#version 300 es\nprecision highp float;precision highp int;\n',
FULL=HEAD+'out vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}',
HASH=`uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
`,
/* One star: a round head and a ribbon of K segments behind it. U holds the shell:
   0 centre, age              1 reach, drag (>0 log, <0 exp), its scale, count      2 fall speed, fall drag, wind, seed
   3 life, spread of lives, tail seconds, ember drift    4 head px, tail px, head light, tail light    5 tail decay, grain, glitter delay, late twinkle
   6 mode, slowest speed, arms, angle    7 split time, its spread, pieces, their reach (<0 a cross; with one piece: how flat the shell is)    8 colour change, colours to deal, wave, strobe Hz    9 axis, step/duration/parent light
   modes: 0 sphere 1 ring 2 palm arms 3 fan of comets 4 fountain 5 rising shell. C: first, second colour, tail hot, tail cool. V: view. P: view shift, px, light */
V_STAR=HEAD+`uniform vec4 U[10],V,P;uniform vec3 C[4];uniform int K;
out vec4 vA;out vec3 vC;flat out vec4 vG;
`+HASH+`vec3 rnd(int i,int k){return vec3(pcg(uvec3(i,k,int(U[2].w))))/4294967295.;}
vec3 D,D2,E;float SP,TS;
float ex(float t){return(U[1].y>0.?log(1.+U[1].y*t):1.-exp(U[1].y*t))*U[1].z;}
vec3 at(float t){
  if(U[6].x>4.5){float s=clamp(t/U[3].x,0.,1.),q=pow(1.-s,1.7);return U[9].xyz*q+D*.006*sin(s*9.)*q;}
  vec3 p=D*(U[1].x*SP*ex(min(t,TS)));
  if(t>TS)p+=D2*log(1.+12.*(t-TS))*.39;
  p.y-=U[2].x*(t-(1.-exp(-U[2].y*t))/U[2].y);p.x+=U[2].z*t*t;return p;}
vec3 ember(float te,float a){vec3 p=at(te)+E*(1.-exp(-1.6*a));p.y-=.13*(a-(1.-exp(-2.5*a))/2.5);return p;}
vec4 eye(vec3 p){p=p*V.z+U[0].xyz;float d=max(${CZ.toFixed(1)}-p.z,.12);return vec4(p.x*${CZ.toFixed(1)}/d,p.y*${CZ.toFixed(1)}/d+P.x,d,1.);}   /* half screen heights */
vec3 fib(int i,int n){float z=1.-2.*(float(i)+.5)/float(n),f=float(i)*2.3999632,r=sqrt(max(0.,1.-z*z));return vec3(r*cos(f),r*sin(f),z);}
void main(){
  int i=gl_InstanceID,m=max(1,int(U[7].z)),par=i/m,ch=i-par*m,n=int(U[1].w)/m,mode=int(U[6].x+.5),deal=par;
  vec3 r=rnd(par,1),q=rnd(i,2),ax=normalize(U[9].xyz+vec3(1e-4)),bx=normalize(abs(ax.y)<.9?cross(ax,vec3(0,1,0)):cross(ax,vec3(1,0,0))),cx=cross(ax,bx);
  float t=U[0].w,on=1.,lead=1.;SP=mix(U[6].y,1.,sqrt(r.x));E=(q*2.-1.)*U[3].w;TS=1e3;D2=vec3(0);
  if(mode==0){D=fib(par,n);D=normalize(bx*D.x+cx*D.y+ax*D.z+(rnd(par,3)-.5)*.16);}
  else if(mode==1){float a=6.2831853*(float(par)+.6*r.y)/float(n);D=bx*cos(a)+cx*sin(a)+ax*(r.z-.5)*.05;}
  else if(mode==2){int A=int(U[6].z),k=par%A;vec3 w=rnd(k,5);deal=k;D=fib(k,A);D=normalize(bx*D.x+cx*D.y+ax*D.z+(w-.5)*.45);SP=mix(U[6].y,1.,w.x);lead=par<A?1.:0.;}
  else if(mode==3){int G=int(U[6].z),k=par%G;vec3 w=rnd(k,5);deal=k;float a=U[6].w*(2.*(float(k)+.3*(w.x-.5))/float(max(1,G-1))-1.);float c=cos(a),s=sin(a);
    D=vec3(U[9].x*c-U[9].y*s,U[9].x*s+U[9].y*c,(w.y-.5)*.35);SP=mix(U[6].y,1.,w.z);t-=float(k)*U[9].w;lead=par<G?1.:0.;}
  else if(mode==4){float g=r.x*U[3].x,b=mod(U[0].w-g,U[3].x),e=U[0].w-b;on=e<0.||e>U[9].w?0.:smoothstep(0.,.5,e)*(1.-smoothstep(U[9].w-.7,U[9].w,e));t=b;
    r=rnd(par,7+int(floor((U[0].w-g)/U[3].x)));float a=(r.x+r.y-1.)*U[6].w,b2=6.283*r.z;D=vec3(sin(a)*cos(b2)+U[9].x,cos(a),sin(a)*sin(b2));SP=mix(U[6].y,1.,q.x);}
  else D=vec3(cos(q.x*6.283),0.,sin(q.x*6.283))*(i==0?0.:1.);
  if(mode==5)lead=i==0?1.:0.;
  if(m==1)D.z*=1.-U[7].w;                                                          /* a flattened shell keeps its long tails off the lens */
  float life=U[3].x*(1.-U[3].y*(m>1?q.z:r.z));
  bool kid=false;
  if(m>1){TS=U[7].x*(1.+U[7].y*((U[9].w>0.?r.y:q.x)-.5));kid=t>TS;
    if(U[7].w<0.){float a=1.5707963*float(ch)+r.z*6.283;D2=normalize(cross(D,vec3(r.x-.5,.3,r.y-.4)));D2=(D2*cos(a)+cross(D,D2)*sin(a)*.95+D*.25)*-U[7].w;}
    else{D2=fib(ch,m);float a=r.z*6.283;D2=vec3(D2.x*cos(a)-D2.z*sin(a),D2.y,D2.x*sin(a)+D2.z*cos(a))*U[7].w*(U[9].w>0.?.86+.14*q.y:.15+.85*q.y);}      /* crackle: every bit in its own time */
    if(!kid)on*=ch==0?U[9].w:0.;life+=TS;}
  float tail=U[3].z;
  gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0);vA=vec4(0);vG=vec4(0);
  if(t<=0.||t>life+tail||on<=0.)return;
  float th=min(t,life),x=m>1&&kid?clamp((t-TS)/(life-TS),0.,1.):m>1?0.:clamp(t/life,0.,1.);
  /* colour of the star now */
  float f=smoothstep(U[8].x-.09,U[8].x+.09,x+(r.x-.5)*.08+U[8].z*dot(D,ax)*.32),wave=U[8].z>0.?1.+2.2*exp(-pow((x-U[8].x+U[8].z*dot(D,ax)*.32)/.07,2.))-.75*smoothstep(.0,.35,x)*(1.-f):1.;
  vec3 col=mix(C[0],C[1],f);int cy=int(U[8].y);if(cy>0)col=C[(cy>1?deal:0)%cy];
  float lum=(.72+.56*r.y)*wave*(1.-smoothstep(.52,1.,x));
  if(U[5].w>0.){float fl=rnd(i,int(floor(t*22.+r.x*9.))+31).x;lum*=mix(1.,fl*fl*3.2,U[5].w*smoothstep(.35,.85,x));}
  if(U[8].w>0.){float b=fract(t*U[8].w*(.8+.4*r.x)+r.y);lum*=mix(1.,b<.34?3.1:.02,smoothstep(.16,.30,x));}
  float px=P.y,age,te;int v=gl_VertexID;bool head=v<5;
  vec2 o;
  if(head){
    if(v==4)v=3;if(t>life)return;
    vec4 c=eye(at(t));float per=${CZ.toFixed(1)}/c.z,near=smoothstep(.16,.55,c.z),blur=max(0.,per-1.5)*1.5*px,w=U[4].x*px*mix(1.,per,.8),w2=max(w+blur,1.);near*=mix(1.,per,.7);
    o=vec2(v&1,v>>1)*2.-1.;vA=vec4(o,0.,0.);
    vC=col*U[4].z*lum*on*lead*near*(w/w2)*(w/w2)*P.w;
    gl_Position=vec4((c.xy+o*w2*2.3*V.w)*V.xy,0.,1.);return;}
  int j=max(v-6,0);float side=float(j&1)*2.-1.,u=min(1.,float(j>>1)/float(K));
  float t1=max(t-tail,m>1&&kid?(U[9].w>0.&&ch==0?0.:TS):0.);if(t1>=th)return;
  te=mix(th,t1,pow(u,1.5));age=t-te;
  float h=max(.004,(th-t1)*.02),tb=max(0.,te-h),ta=min(th,te+h);
  vec4 c=eye(ember(te,age)),c1=eye(ember(ta,t-ta)),c0=eye(ember(tb,t-tb));
  vec2 g=c1.xy-c0.xy;float gl=length(g);g=gl>1e-5?g/gl:vec2(0,1);
  float per=${CZ.toFixed(1)}/c.z,near=smoothstep(.16,.55,c.z),blur=max(0.,per-1.5)*1.5*px,w=U[4].y*px*mix(1.,per,.8)*(1.+.35*age),w2=max(w+blur,1.);near*=mix(1.,per,.7)*exp(-max(0.,t-life)*3.5);
  vec3 tc=mix(C[2],C[3],smoothstep(0.,1.,age*U[5].x*.8));if(U[5].y<=0.)tc=mix(col,tc,.35);if(cy>0)tc=mix(col,tc,.25);
  vA=vec4(side,ex(min(te,TS))*U[1].x*SP*V.z*per/(px*V.w)+(kid?te*40.:0.),age,1.);
  vG=vec4(U[5].y,U[5].z,q.x*97.,U[0].w);
  vC=tc*U[4].w*on*(.7+.6*r.y)*exp(-age*U[5].x)*(1.-smoothstep(.35,1.,u))*near*(w/w2)*P.w*(U[5].z>0.?1.:mix(1.,lum,U[5].y<=0.?1.:.35*(1.-u)));
  gl_Position=vec4((c.xy+vec2(-g.y,g.x)*side*w2*1.7*V.w)*V.xy,0.,1.);
}`,
F_STAR=HEAD+`in vec4 vA;in vec3 vC;flat in vec4 vG;out vec4 o;
`+HASH+`void main(){
  float I,hot=0.;
  if(vA.w<.5){float r=dot(vA.xy,vA.xy);if(r>1.)discard;I=(exp(-r*7.)+.10*exp(-r*2.2))*(1.-r);hot=.55*exp(-r*22.);}
  else{
    I=max(0.,exp(-vA.x*vA.x*3.2)-.04);
    if(vG.x>0.){                                     /* a tail of embers: points left hanging where they were shed */
      float c=vA.y/3.2,f=fwidth(c),row=floor(vA.x*1.5+.5);vec3 h=vec3(pcg(uvec3(uint(int(floor(c))+4096),uint(int(row)+8),uint(vG.z*631.))))/4294967295.;
      vec2 d=vec2(fract(c)-.25-.5*h.x,vA.x*1.5+.5-row-.5);float p=exp(-dot(d,d)*9.),b;
      if(vG.y>0.){float a=(vA.z-vG.y*(.45+1.3*h.y))/.075;b=exp(-a*a)*15.*step(.55,h.z)+.10*p;}    /* glitter: dark, then each ember flashes once */
      else b=h.z*h.z*h.z*5.*(.55+.45*sin(vG.w*(9.+26.*h.y)+h.x*40.))+.25;
      I=mix(I,mix(p*b*1.5,I*(vG.y>0.?.12:.38),smoothstep(.45,1.3,f)),vG.x);hot=.22*p*p*min(b,6.)*vG.x*(1.-smoothstep(.3,.9,f));}
  }
  o=vec4(vC*I+max(vC.r,max(vC.g,vC.b))*vec3(1.,.92,.76)*hot,1.);}`,      /* the middle of anything burning is nearly white */
/* the stars of the night: fixed, a few large ones, all of them breathing slowly. P: aspect, view shift, px, light */
V_NIGHT=HEAD+`uniform vec4 P;uniform vec2 uT;out vec2 vA;flat out vec3 vC;
`+HASH+`void main(){vec3 h=vec3(pcg(uvec3(gl_InstanceID,7,3)))/4294967295.,k=vec3(pcg(uvec3(gl_InstanceID,9,5)))/4294967295.;
  vec2 p=vec2((h.x*2.-1.)*P.x,mod(h.y*3.4+P.y*(.55+.25*k.x),3.4)-1.7);
  float band=exp(-pow((p.y-.55*p.x-.25)*1.9,2.)),b=pow(k.y,5.),s=(.62+1.15*b)*P.z*(1.+.25*k.z);
  float tw=1.-(.25+.35*k.x)*(.5+.5*sin(uT.x*(.5+2.1*k.z)+k.x*40.)),low=smoothstep(-1.05,.1,p.y);
  vA=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.);vC=mix(mix(vec3(.62,.72,1.),vec3(1.,.93,1.),smoothstep(.2,.7,h.z)),vec3(1.,.82,.72),smoothstep(.82,.95,h.z))*(.20+1.05*b+.26*k.z*band)*tw*low*P.w;
  gl_Position=vec4((p+vA*s*2.4*uT.y)/vec2(P.x,1.),0.,1.);}`,
F_NIGHT=HEAD+`in vec2 vA;flat in vec3 vC;out vec4 o;void main(){float r=dot(vA,vA);if(r>1.)discard;o=vec4(vC*(exp(-r*7.)+.05*(1.-r)),0.);}`,
/* the sky itself, small. L: lights (x,y, reach, -), M: their colour; S: smoke (x,y, radius, density), N: its own glow */
F_SKY=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uRamp;uniform vec4 A,B,G,L[6],S[8];uniform vec3 M[6],N[8],uHi,uLo;uniform ivec2 uN;
float hs(vec2 p){p=fract(p*vec2(.1031,.1030)+.5);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*13.);}
float ns(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
void main(){
  vec2 p=vec2((uv.x*2.-1.)*A.x,uv.y*2.-1.);float T=A.y,mo=A.z,t=T*.012;            /* A aspect, time, view shift, cloud; B night, up, day, exposure */
  float w=ns(vec2(p.x*.55+t*1.7,p.y*.9-mo*.5+3.)),w2=ns(vec2(p.x*.4-t*1.1+9.,p.y*.7-mo*.5));
  float y=(1.-uv.y)+(w-.5)*.17+(w2-.5)*.10+.035*sin(p.x*1.1+w*4.+t*3.);
  vec3 c=texture(uRamp,vec2(clamp(y,0.,1.)*.984375+.0078125,.5)).rgb;
  vec2 q=vec2(p.x*.62+p.y*.22+t*2.2,(p.y-mo)*1.9-p.x*.30);                         /* high, thin, combed by the wind */
  float a=fbm(q+vec2(0.,w*1.5)),b=fbm(q*vec2(1.2,2.7)+vec2(a*1.6+t*3.,4.7)),cov=smoothstep(.40,.86,a*.55+b*.62),rim=smoothstep(.30,.85,b);
  float hgt=mix(1.,smoothstep(1.15,.1,abs(p.y+.15)),.5);cov*=hgt*A.w;
  vec3 hi=mix(texture(uRamp,vec2(min(.99,y*.9+.30),.5)).rgb,uHi,mix(.30,.85,B.z));     /* a cloud catches the colour from further down the sky, so it never greys */
  c=mix(c,uLo,cov*.42*(1.-rim)*(1.-.5*B.z));c=mix(c,hi,cov*(.18+.62*rim));
  if(B.x>0.){float k=(p.y-.55*p.x-.25-mo*.6)*1.7,m=exp(-k*k)*(.35+.9*fbm(p*2.3+vec2(4.,-mo*.6*2.3)));c+=B.x*m*(vec3(.014,.008,.110)+vec3(.034,.001,.06)*smoothstep(.45,.85,a))*smoothstep(-.9,.3,p.y);}
  if(G.w>0.){vec2 d=p-G.xy;float r=length(d),an=atan(d.x,d.y);                          /* the sun's glow, and faint rays in the haze */
    float ry=.72+.28*ns(vec2(an*5.+t*2.,T*.05))+.22*(ns(vec2(an*13.-t*3.,2.))-.5);
    vec3 gc=mix(vec3(1.,.66,.20),vec3(1.,.90,.72),smoothstep(1.4,.0,r)*.8+B.z*.5);
    c=1.-(1.-c)*(1.-gc*clamp(G.w*(.95*exp(-max(0.,r-G.z)*3.4)+.42*exp(-r*1.15)*ry),0.,1.)*(1.-.35*B.z));
    c=mix(c,vec3(1.,.97,.88),G.w*mix(exp(-max(0.,r-G.z*.9)*7.),exp(-r*r*16./(G.z*G.z*9.))+.35*exp(-r*5.),smoothstep(.1,.6,B.z)));}
  vec3 lit=vec3(0);
  if(uN.x>0||uN.y>0){
    float hz=exp(-(p.y+1.)*2.3);
    for(int i=0;i<uN.x;i++){vec2 d=p-L[i].xy;float r2=dot(d,d)/(L[i].z*L[i].z);
      lit+=M[i]*(.026/(1.+r2*2.2)+.040/((1.+r2*9.)*(1.+r2*9.))+hz*.06*exp(-d.x*d.x*.8))*(.55+.9*b);}
    float fs=fbm(p*3.1+vec2(-T*.05,-T*.03)+w*1.3),f2=ns(p*9.+a*4.+vec2(T*.06,0.));
    for(int i=0;i<uN.y;i++){vec2 d=p-S[i].xy;float g=exp(-dot(d,d)/(S[i].z*S[i].z));if(g<.004)continue;
      float den=g*S[i].w*smoothstep(.34,.80,fs*.85+f2*.22+g*.10);vec3 li=N[i];
      for(int j=0;j<uN.x;j++){vec2 e=p-L[j].xy;li+=M[j]*.24/(1.+dot(e,e)*7.);}
      lit+=den*li;}
  }
  o=vec4(c*B.w+lit,1.);}`,
/* bloom: a chain of soft halvings, added back on the way up */
F_DOWN=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec4 X;vec3 g(vec2 d){return texture(uTex,uv+d*X.xy).rgb;}
void main(){vec3 a=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)),b=g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)),c=g(vec2(0));
  o=vec4(min((a*.15+b*.06+c*.16),vec3(60.)),1.);}`,
F_UP=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec4 X;vec3 g(vec2 d){return texture(uTex,uv+d*X.xy).rgb;}
void main(){o=vec4(((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))+2.*(g(vec2(-1,0))+g(vec2(1,0))+g(vec2(0,-1))+g(vec2(0,1)))+4.*g(vec2(0)))/16.*X.z,1.);}`,
/* the photograph. F: seconds since launch (<0: none), light on, aspect, 1/K of the light buffer; Z: centre of the blast, sun disc strength; G: sun */
F_OUT=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uSky,uSc,uBl;uniform vec4 F,Z,G;
vec3 film(vec3 c){                                    /* one curve on the brightest channel: the hue holds, burns paler, and only the very hottest go to cream */
  float m=max(c.r,max(c.g,c.b));if(m<1e-4)return c;vec3 h=c/m;float w=1.-exp(-max(0.,m-1.4)*.22);
  h.g*=mix(1.,mix(.60,1.,smoothstep(.0,.9,m)),smoothstep(.0,.35,h.r-h.b)*step(h.g,h.r));      /* dying gold goes amber, not olive */
  vec3 pale=mix(pow(h,vec3(.36)),vec3(1.,.96,.88),smoothstep(5.,26.,m)*.75);return mix(h,pale,w)*(1.-exp(-m*1.2));}
vec3 heat(float h){                                   /* a flash cooling down: cream, gold, orange, magenta, violet */
  vec3 c=mix(vec3(.10,.03,.62),vec3(.62,.03,.62),smoothstep(.0,.20,h));c=mix(c,vec3(1.,.05,.24),smoothstep(.16,.36,h));c=mix(c,vec3(1.,.24,.03),smoothstep(.32,.54,h));
  c=mix(c,vec3(1.,.58,.08),smoothstep(.50,.72,h));return mix(c,vec3(1.,.896269,.715694),smoothstep(.68,.98,h));}
void main(){
  vec3 s=texture(uSky,uv).rgb;vec2 p=vec2((uv.x*2.-1.)*F.z,uv.y*2.-1.);
  if(Z.z>0.){float r=length(p-G.xy);s=mix(s,vec3(1.,.985,.93),Z.z*smoothstep(G.z+Z.w,G.z-Z.w,r));}
  vec3 l=vec3(0);
  if(F.y>0.)l=(texture(uSc,uv).rgb+texture(uBl,uv).rgb*.19)*F.w;
  float al=0.,hh=0.;
  if(F.x>=0.&&F.x<1.6){
    float t=F.x,r=length(p-Z.xy),e=max(0.,t-.04),R0=4.4*(1.-exp(-e*2.6)),d=r-R0,w=.012+.10*e;
    float k=3.4*exp(-e*3.6)*smoothstep(0.,.05,e);
    l+=k*(mix(vec3(1.,.55,.12),vec3(1.,.06,.34),smoothstep(0.,.5,e))*exp(-d*d/(w*w))+vec3(.9,.10,.7)*.30*exp(-max(0.,-d)*5.)*step(d,0.)+vec3(.12,.10,1.)*.4*exp(-max(0.,d)*9.)*step(0.,d));
    float q=r*r/min(1.,.25+.6*F.z*F.z);
    l+=mix(vec3(1.,.64,.24),vec3(1.,.09,.42),smoothstep(.3,1.05,e))*14.*exp(-e*2.9)*smoothstep(1.6,1.1,t)/(1.+q*22.)/(1.+q*2.5);     /* the heart of it goes on glowing */
    float x=clamp(e/.52,0.,1.);hh=1.36*(1.-x)*(1.-x*.35)-r*.62*smoothstep(0.,.45,x);if(e<=0.)hh=2.;al=smoothstep(0.,.42,hh);}
  l=film(l);s=min(s,1.);vec3 c=s*(1.-max(l.r,max(l.g,l.b)))+l;          /* laid over the sky, not mixed with it: gold stays gold */
  if(al>0.)c=mix(c,heat(hh)+l*(1.-heat(hh))*(1.-smoothstep(.7,1.,hh)),al);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  o=vec4(c+(n-.5)/255.*(al>=1.&&hh>=.98?0.:1.),1.);}`;

/* ---------- WebGL ---------- */
var cv=null,gl=null,P={},par=null,none=null,ready=false,dead=false,prep=null,FL=true,K=1,Q=1,W=0,H=0,D=1,G=null,resized=true,flat=null,rampT=null,rampA=new Float32Array(64*4),nq=PHONE?.5:1;
var SRC={night:[V_NIGHT,F_NIGHT],sky:[FULL,F_SKY],out:[FULL,F_OUT],star:[V_STAR,F_STAR],down:[FULL,F_DOWN],up:[FULL,F_UP]};
function build(s){var p=gl.createProgram();[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].forEach(function(t,i){var h=gl.createShader(t);gl.shaderSource(h,s[i]);gl.compileShader(h);gl.attachShader(p,h)});gl.linkProgram(p);return{p:p,u:null}}
function linked(k){
  var p=P[k].p,u={};if(gl.isContextLost())return false;
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.warn('sky '+k+':',gl.getProgramInfoLog(p),gl.getAttachedShaders(p).map(function(s){return gl.getShaderInfoLog(s)}).join('\n'));return false}
  for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){var a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}
  P[k].u=u;return true;
}
function target(w,h,small){
  var t=gl.createTexture(),b=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texStorage2D(gl.TEXTURE_2D,1,K!==1?gl.RGBA8:FL&&!small?gl.R11F_G11F_B10F:gl.RGBA16F,w,h);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(a){gl.texParameteri(gl.TEXTURE_2D,a[0],a[1])});
  gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  return{t:t,b:b,w:w,h:h};
}
function drop(){if(G)[G.sky,G.sc].concat(G.mips).forEach(function(t){if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.b)}});G=null}
function size(){
  if(!resized)return;resized=false;
  var w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,budget=PHONE?1.0e6:2.5e6;
  var d=Math.min(window.devicePixelRatio||1,PHONE?1.75:1.5);d=Math.min(d,Math.sqrt(budget/(w*h)))*Q;
  var x=Math.max(2,Math.round(w*d)),y=Math.max(2,Math.round(h*d));
  W=w;H=h;D=y/h;if(G&&cv.width===x&&cv.height===y)return;
  cv.width=x;cv.height=y;drop();
  var k=Math.min(1,(PHONE?440:560)/Math.max(x,y)),mips=[],a=x,b=y;
  for(var i=0;i<(PHONE?6:7)&&Math.min(a,b)>7;i++){a=Math.max(1,a>>1);b=Math.max(1,b>>1);mips.push(target(a,b,true))}
  G={sky:target(Math.round(x*k),Math.round(y*k),true),sc:target(x,y,false),mips:mips};dirty=true;
}
function use(k){gl.useProgram(P[k].p);return P[k].u}
function tex(u,i,t){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)}
function into(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.b:null);gl.viewport(0,0,t?t.w:cv.width,t?t.h:cv.height)}
function tri(){gl.drawArrays(gl.TRIANGLES,0,3)}
function lost(e){                                            /* the same sky goes on in plain CSS, in the canvas's place */
  if(e)e.preventDefault();var was=ready;dead=true;ready=false;cancelAnimationFrame(raf);raf=0;LI.length=0;
  if(was&&cv.parentNode){flat=doc.createElement('div');flat.className=cv.className;flat.style.background=cssOf(mood);cv.parentNode.replaceChild(flat,cv)}else cv.remove()}

/* ---------- shells ---------- */
/* light of each colour, evened out: a pure blue needs far more of it than gold to look as bright */
var INKS=(function(){var c=NY.C||{},o={},b={g:1,o:1.1,r:1.25,m:1.2,v:1.7,b:1.9,c:1.05,e:1.05,w:.95},
  f={g:'#FFB234',o:c.orange||'#FF7A1A',r:c.red||'#FF3B30',m:c.magenta||'#FF2E88',v:c.violet||'#7A3DFF',b:c.blue||'#2F6BFF',c:c.cyan||'#16C7FF',e:c.green||'#1FD17A',w:'#DDE6FF'};
  for(var k in f)o[k]=lin(f[k]).map(function(v){return v*b[k]});o.k=lin('#FFA02A');o.l=lin('#FFDD9C');o.d=lin('#F0641A').map(function(v){return v*.8});return o})();
/* one layer of a shell; o names what differs from a plain star */
function layer(o){
  var d={n:300,R:.5,A:11,vt:.16,kf:1.4,wind:.004,life:2,lj:.25,tail:.09,drift:0,hw:1.75,tw:1.2,hl:5,tl:2.2,dec:1.5,grain:0,glit:0,late:.6,mode:0,slow:.94,arms:0,ang:0,ts:0,tj:0,m:1,r2:0,chg:2,deal:0,wave:0,hz:0,ax:null,x:0,c:'gg',seg:4};
  for(var k in o)d[k]=o[k];
  if(!d.ax){var a=R()*6.283,z=R()*2-1,q=Math.sqrt(1-z*z);d.ax=[q*Math.cos(a),q*Math.sin(a),z]}
  var c=[];for(k=0;k<4;k++){var i=INKS[d.c[k]||(k>1?d.c[0]:d.c[k-1])];c.push(i[0],i[1],i[2])}
  d.u=new Float32Array([0,0,0,0, d.R,d.A,d.A>0?1/Math.log(1+d.A):1,0, d.vt,d.kf,d.wind,R()*60000|0, d.life,d.lj,d.tail,d.drift, d.hw,d.tw,d.hl,d.tl, d.dec,d.grain,d.glit,d.late,
    d.mode,d.slow,d.arms,d.ang, d.ts,d.tj,d.m,d.r2, d.chg,d.deal,d.wave,d.hz, d.ax[0],d.ax[1],d.ax[2],d.x]);
  d.C=new Float32Array(c);d.end=(d.mode===4?d.x:d.ts*(1+d.tj*.5))+d.life+d.tail+(d.mode===3?d.arms*d.x:0);return d;
}
/* the vocabulary. s: projected radius in half screen heights (before the screen's own scale), c: colours, k: how many stars for that size */
var KIND={
  peony:function(s,c,k){return[layer({n:560*k,R:s,c:c,chg:c[1]===c[0]?2:.42,life:2.1,tail:.13}),layer({n:110*k,R:s*.42,c:(c[2]||c[1])+(c[2]||c[1]),life:1.7,hl:4,hw:1.5})]},
  chrys:function(s,c,k){return[layer({n:300*k,R:s,c:c[0]+c[1]+c[0]+(c[2]||'d'),chg:.5,life:2.5,tail:.95,tl:1.5,tw:1.15,dec:1.3,grain:.55,seg:8,vt:.2,slow:.9}),layer({n:90*k,R:s*.4,c:c[1]+c[1],life:1.6,hl:4})]},
  willow:function(s,c,k){return[layer({n:360*k,R:s,A:7,c:'gokd',chg:.4,life:3.5,lj:.35,tail:2.3,drift:.035,vt:.42,kf:.8,tl:1.7,tw:1.3,hl:2.6,hw:1.4,dec:.75,grain:1,seg:12,slow:.35,r2:.4})]},
  brocade:function(s,c,k){return[layer({n:420*k,R:s,A:7,c:'glgk',life:3.1,lj:.35,tail:2,drift:.05,vt:.34,kf:.9,tl:2.6,tw:1.8,hl:2,hw:1.3,dec:.35,grain:1,glit:.55,seg:10,slow:.4,r2:.4})]},
  palm:function(s,c,k){return[layer({n:13*(8+8*k|0),R:s*1.05,A:6,mode:2,arms:13,c:c[0]+c[0]+'k'+'d',life:2.3,tail:1.2,drift:.026,vt:.34,tl:1.3,tw:1.25,hl:7,hw:2.6,dec:1.5,grain:.9,seg:10,slow:.72}),
    layer({n:64*k,R:s*.33,c:(c[1]||'m')+(c[2]||c[1]||'m'),chg:.5,life:1.5,slow:.5})]},
  ring:function(s,c,k){var a=axis(.55);return[layer({n:110*Math.sqrt(k),R:s,mode:1,ax:a,c:c[0]+c[0],life:2,hw:2.1,slow:.985}),layer({n:80*k,R:s*.4,c:(c[1]||c[0])+(c[1]||c[0]),life:1.7})]},
  rings:function(s,c,k){return[layer({n:120*Math.sqrt(k),R:s,mode:1,ax:axis(.5),c:c[0]+c[0],life:2.2,hw:2.1,slow:.985}),layer({n:120*Math.sqrt(k),R:s*.98,mode:1,ax:axis(.9),c:c[1]+c[1],life:2.2,hw:2.1,slow:.985}),
    layer({n:150*k,R:s*.45,c:(c[2]||c[0])+(c[2]||c[0]),life:1.8})]},
  ghost:function(s,c,k){return[layer({n:520*k,R:s,c:c[0]+c[1],chg:.40,wave:1,life:2.7,lj:.12,hl:4.4,ax:[.8,.6,.1]})]},
  strobe:function(s,c,k){return[layer({n:260*k,R:s,c:c[0]+c[0],hz:7,life:3.4,lj:.3,vt:.2,hl:4,hw:1.35,late:0,slow:.3}),layer({n:200*k,R:s*.92,c:(c[1]||c[0])+(c[1]||c[0]),life:1.2,hl:3.4})]},
  cross:function(s,c,k){return[layer({n:4*(20+14*k|0),R:s*.72,m:4,ts:.72,tj:.1,r2:-.30*s-.05,x:1,c:c[0]+c[1]+c[0]+(c[2]||c[1]),chg:.35,life:1.15,tail:.45,tl:2.6,tw:1.5,hl:7,hw:2.2,dec:2.2,grain:.25,seg:7,lj:.15}),layer({n:70*k,R:s*.26,c:c[1]+c[1],life:1.5})]},
  multi:function(s,c,k){var m=clamp(84*k|0,26,110);return[layer({n:11*m,R:s*.80,m:m,ts:.60,tj:.5,r2:s*.46,x:1,deal:3,c:c[0]+c[1]+c[2]+'k',life:1.7,tail:.2,hl:4.6,tl:1.8,seg:5})]},
  crackle:function(s,c,k){var u=layer({n:300*k,R:s,c:c[0]+c[1]+c[0]+'d',chg:.6,life:1.5,lj:.04,tail:.5,tl:1.3,seg:6,late:.2}),v=layer({n:5*(300*k|0),R:s,m:5,ts:1.5,tj:.45,r2:.10,x:0,c:'lggk',life:.55,lj:.6,hl:6,hw:.95,tail:.05,late:0,hz:10});
    v.u[11]=u.u[11];v.u.set(u.u.subarray(36,39),36);return[u,v]},
  /* from the bottom edge; ang is the half angle of the fan, step the seconds between comets */
  fan:function(s,c,k,o){return[layer({n:o.g*(7+7*k|0),R:s,A:-1.05,mode:3,arms:o.g,ang:o.ang,x:o.step,ax:[o.lean||0,1,0],c:c[0]+(c[1]||c[0])+c[0]+(c[2]||'d'),deal:c[1]&&c[1]!==c[0]?2:0,life:2.3,lj:.1,tail:.9,drift:.028,vt:.75,kf:.9,hl:7,hw:2.4,tl:1.5,tw:1.3,dec:1.7,grain:.85,seg:9,slow:.9,late:.2})]},
  fount:function(s,c,k,o){return[layer({n:640*k,R:s,A:-1.3,mode:4,ang:o.ang||.3,x:o.dur,ax:[o.lean||0,0,0],slow:.55,c:c[0]+(c[1]||c[0])+c[0]+(c[2]||'d'),chg:.45,life:1.7,tail:.22,vt:.95,kf:1,hl:3,hw:1.1,tl:1.8,tw:.9,dec:3.5,grain:.5,seg:4,late:.8})]}
};
function axis(f){var a=R()*6.283;return[Math.cos(a)*f,Math.sin(a)*f,1]}       /* a ring facing us, tipped by f */
/* The detonation. Colours in the order of the spectrum from the core outwards, thrown past the camera; then the gold that stays hanging, and crackle. */
function nova(k){return[
  layer({n:1500*k,R:3.6,A:16,c:'vbvb',chg:.45,life:2.3,tail:.42,tl:2,hl:6,hw:2.2,tw:1.4,slow:.42,vt:.1,seg:6}),
  layer({n:1700*k,R:2.5,A:15,c:'mvmv',chg:.55,life:2.5,tail:.45,tl:2,hl:6,hw:2.1,tw:1.4,slow:.4,vt:.12,seg:6}),
  layer({n:1500*k,R:1.65,A:14,c:'ommm',chg:.5,life:2.6,tail:.55,tl:1.9,hl:6,hw:2,slow:.45,vt:.14,seg:6}),
  layer({n:900*k,R:1.12,A:12,c:'lgkd',chg:.35,life:3.1,lj:.4,tail:1.5,tl:1.7,hl:5,grain:.7,dec:.9,drift:.02,slow:.5,vt:.22,seg:10}),
  layer({n:4*(330*k|0),R:2.1,A:13,m:4,ts:1.75,tj:.9,r2:.13,x:0,c:'lggk',life:.6,lj:.6,hl:6,hw:.95,tail:.05,late:0,hz:10,slow:.3})]}
function kamuro(k){return[
  layer({n:1050*k,R:1.5,A:5.5,c:'gokd',chg:.6,life:4.9,lj:.22,tail:3,drift:.05,vt:.46,kf:.55,tl:1.9,tw:1.4,hl:3.4,hw:1.6,dec:.52,grain:1,seg:16,slow:.28,r2:.5}),
  layer({n:620*k,R:1.45,A:5.5,c:'lglk',life:4.6,lj:.25,tail:2.4,drift:.09,vt:.42,kf:.6,tl:2.6,tw:1.8,hl:1.5,hw:1.3,dec:.25,grain:1,glit:.9,seg:12,slow:.3,r2:.5})]}

/* sky positions: x and y in -1..1 of the screen. A tall screen has no room at the sides, so it stacks what a wide one lays out */
function place(x,y){return W/H<.85?[x*.62,clamp(.06+y*1.02+x*.10,-1.2,.92)]:[x,y]}
var live=[],T0=-1,cues=null,next=0,serial=0;
function fire(o){                                            /* o: t burst (s), kind, x,y, s, c, z, rise, o */
  var p=o.raw||o.y<-1?[o.x*(o.raw?1:.95),o.y]:place(o.x,o.y),k=nq*(PHONE?1:1.35)*clamp(o.s*o.s*3.2,.4,1.6);
  var S={t:o.t,x:p[0],y:p[1],z:o.z||0,s:o.s,rise:o.rise||0,L:o.kind==='nova'?nova(nq):o.kind==='kamuro'?kamuro(nq):KIND[o.kind](o.s,o.c,k,o.o||{}),low:o.kind==='fan'||o.kind==='fount',force:!!o.force,
    glow:o.kind==='nova'?3:o.kind==='kamuro'?1.8:o.kind==='fan'||o.kind==='fount'?.5:clamp(o.s*1.5,.3,1.3),dim:o.dim||1,v:reduced()?.5:1};
  S.end=S.L.reduce(function(m,l){return Math.max(m,l.end)},0);
  S.i=INKS[o.c?o.c[0]:'g'];S.i2=INKS[o.c?o.c[1]||o.c[0]:'o'];
  if(S.rise)S.up=layer({n:7,mode:5,A:-1,life:S.rise,lj:0,tail:.5,drift:.07,c:'lgkd',hl:4,hw:1.25,tl:1.2,tw:.7,dec:4.5,grain:1,seg:8,late:0});
  live.push(S);return S;
}

/* ---------- the finale: a mood a wave, and a breath between them ---------- */
var WILLOW=13,CALM=17.5;                                   /* seconds after midnight: the last shell, and the end of the show */
function score(){
  var q=[],add=function(t,kind,x,y,s,c,o){o=o||{};q.push({t:t,kind:kind,x:x,y:y,s:s,c:c,z:o.z||0,rise:o.rise||0,o:o,dim:o.dim})};
  add(.045,'nova',0,.14,1,'go');
  /* gold and magenta, high and wide: the middle is full of paper now */
  add(1.5,'chrys',-.74,.56,.86,'gog',{rise:.9,z:-.8});add(1.8,'chrys',.76,.60,.84,'mgm',{rise:.9,z:-.7});add(2.35,'peony',0,.80,.52,'gmm',{rise:.9,z:-.4});
  add(2.7,'palm',.90,.30,.62,'gm',{rise:.8});add(2.9,'palm',-.90,.28,.62,'gm',{rise:.8});add(3.2,'chrys',-.42,.78,.62,'omg',{rise:.8,z:-.4});add(3.45,'peony',.46,.76,.54,'mgg',{rise:.8,z:-.3});
  /* cold water: cyan, blue, violet, silver */
  add(4.2,'ghost',.52,.52,.86,'cv',{rise:.9,z:-.8});add(4.4,'rings',-.54,.56,.66,'cvb',{rise:.9});add(4.8,'peony',-.92,.24,.50,'vcc',{rise:.8});add(5,'strobe',.90,.24,.54,'wb',{rise:.8});
  add(5.25,'ring',-.04,.72,.48,'vc',{rise:.8});add(5.5,'peony',.20,.40,.40,'cbw',{rise:.8,z:.3});
  /* fire from below: comets cross, palms open above them */
  add(6,'fan',-.92,-1.04,1.6,'og',{g:9,ang:.42,step:.05,lean:.28});add(6,'fan',.92,-1.04,1.6,'og',{g:9,ang:-.42,step:.05,lean:-.28});
  add(6.5,'palm',-.44,.52,.76,'gr',{rise:.9,z:-.4});add(6.7,'palm',.48,.58,.76,'gr',{rise:.9,z:-.4});add(6.6,'fan',0,-1.06,1.8,'gr',{g:11,ang:.62,step:.03});
  add(6.95,'crackle',0,.64,.62,'rg',{rise:.8});add(7.15,'crackle',-.88,.38,.48,'og',{rise:.8});add(7.3,'crackle',.88,.42,.48,'og',{rise:.8});
  /* spring: green, cyan, gold */
  add(7.8,'multi',-.44,.50,.90,'egc',{rise:.9,z:-.4});add(8,'cross',.52,.56,.76,'egg',{rise:.9});add(8.25,'cross',-.90,.20,.56,'cee',{rise:.8});add(8.35,'chrys',.90,.22,.58,'egg',{rise:.8});add(8.5,'multi',.10,.62,.84,'cbe',{rise:.9,z:-.6});
  /* everything */
  add(9.2,'chrys',-.62,.52,.94,'mvv',{rise:.9,z:-1});add(9.35,'chrys',.64,.56,.94,'cbb',{rise:.9,z:-1});
  [-.96,-.5,0,.5,.96].forEach(function(x,i){add(9.2+Math.abs(i-2)*.12,'fount',x,-1.05,1.7,'gmo'[i%2?1:0]+'g',{dur:1.9,ang:.34,lean:-x*.16})});
  add(9.7,'peony',0,.62,.72,'gmm',{rise:.9,z:-.3});add(9.95,'cross',-.34,.24,.56,'goo',{rise:.8});add(10.1,'peony',.36,.28,.54,'vmm',{rise:.8});add(10.15,'chrys',-.92,.36,.62,'gmo',{rise:.8});add(10.25,'chrys',.94,.38,.62,'gmo',{rise:.8});
  add(10.4,'multi',.12,.72,.64,'mgc',{rise:.8});add(9.8,'strobe',0,.60,.95,'wg',{rise:.8,z:-.6});add(10.45,'crackle',0,.46,.86,'gm',{rise:.7,z:-.2});add(10.65,'peony',-.50,.70,.64,'mvv',{rise:.8});add(10.8,'peony',.56,.70,.64,'cvv',{rise:.8});
  /* a breath, one long climb through it, and gold comes down over everything */
  add(WILLOW,'kamuro',0,.42,1.6,'gg',{rise:1.4,z:-1.1});
  return q.sort(function(a,b){return a.t-a.rise-b.t+b.rise});
}
/* afterwards, and on every ordinary visit */
var PAIR=['mgg','gog','cvb','vmm','egc','rgg','bcc','gmm','omg','ccv'],KINDS=['chrys','peony','willow','ghost','palm','rings','crackle','chrys','cross','multi','peony','strobe','brocade'],amb=0,nAmb=1;
function ambient(now){
  if(now<amb)return;
  if(now-amb>4||mood>=.3){amb=now+.4+R()*1.2;if(mood>=.3)return}
  var i=nAmb++,side=i%2?1:-1,kind=KINDS[(i*5+2)%KINDS.length],c=PAIR[(i*3)%PAIR.length],s=.50+.38*R(),rise=.95+.2*R(),up=mood*2.2;
  if(reduced()){fire({t:now+.2,kind:i%2?'peony':'chrys',x:side*(.25+.5*R()),y:.35+.4*R(),s:.5,c:c,z:-.4,dim:.6});amb=now+5+2*R();return}
  fire({t:now+rise,kind:kind,x:side*(.18+.62*R()),y:.26+.44*R()-up,s:kind==='willow'||kind==='brocade'?s+.12:s,c:c,z:-R(),rise:rise});
  if(i%2)fire({t:now+rise+.35+.3*R(),kind:i%4===1?'peony':'chrys',x:-side*(.35+.5*R()),y:.20+.5*R()-up,s:.36+.18*R(),c:PAIR[(i*3+1)%PAIR.length],rise:.8,z:-R()*.6});
  amb=now+(1.5+(mood>.12?2.5:1.7)*R());
}

/* ---------- frame ---------- */
var raf=0,on=false,mood=0,shown=-1,dirty=true,last=0,lastSky=0,LI=[],LB=[],expo=0,slow=0,frames=0,tune=0,first=0,sk=null;
for(var li=0;li<4;li++)LB.push({x:0,y:0,r:0,g:0,b:0});
var secs=function(){return performance.now()/1000};
function unit(){return Math.min(1,.18+.86*W/H)}
/* where the shells are, how bright, and what light they throw */
function lightsOf(now){
  LI.length=0;var a=W/H,shift=mood*2.6,fw=1-smooth(.22,.36,mood);
  for(var i=0;i<live.length;i++){var S=live[i],t=(now-S.t)*S.v;if(t<=0||t>3.6)continue;
    var big=S.s*unit(),long=S.end>5?1.6:1,I=S.glow*S.dim*(S.force?1:fw)*((1-Math.exp(-t*22))*((S.v<1?0:1.15)*Math.exp(-t*4.2)+.75*Math.exp(-Math.pow(t/(1.15*long),2))));
    if(I<.012)continue;var f=smooth(.4,1.5,t),y=S.y+shift-(S.low?-.25:t*t*.03);
    LI.push({x:S.x*a,y:y,R:.35+big*.9,I:I,r:mix(S.i[0],S.i2[0],f)*I,g:mix(S.i[1],S.i2[1],f)*I,b:mix(S.i[2],S.i2[2],f)*I});}
  LI.sort(function(p,q){return q.I-p.I});
}
var aL=new Float32Array(24),aM=new Float32Array(18),aS=new Float32Array(32),aN=new Float32Array(24);
function drawSky(now){
  if(mood!==shown||!sk){sk=sky(mood);shown=mood;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rampT);ramp(sk,64,rampA);if(K===1)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64,1,gl.RGBA,gl.FLOAT,rampA);
    else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(Array.prototype.map.call(rampA,function(v){return Math.round(v*255)})))}
  var a=W/H,u=use('sky'),s=sun(sk,a),nl=Math.min(6,LI.length),ns=0,i,shift=mood*2.6;
  for(i=0;i<nl;i++){var l=LI[i];aL[i*4]=l.x;aL[i*4+1]=l.y;aL[i*4+2]=l.R;
    var m=Math.max(l.r,l.g,l.b);aM[i*3]=.42*l.r+.16*m;aM[i*3+1]=.20*l.g+.03*m;aM[i*3+2]=.5*l.b+.40*m}         /* the air turns every light towards magenta and blue: gold on violet would go grey or brown */
  for(i=live.length-1;i>=0&&ns<(PHONE?5:8);i--){var S=live[i],t=now-S.t;if(S.low||t<.08||t>7)continue;               /* smoke stays behind where a shell went off */
    var big=S.s*unit(),d=smooth(.08,.7,t)*Math.exp(-t*.42)*(S.force?1:1-smooth(.2,.36,mood))*S.dim;
    aS[ns*4]=S.x*a+t*.018;aS[ns*4+1]=S.y+shift-t*.012;aS[ns*4+2]=big*(.52+.13*t)*(S.glow>2?1.5:1);aS[ns*4+3]=d*.30;aN[ns*3]=S.i2[0]*.05*d+.010;aN[ns*3+1]=S.i2[1]*.05*d+.005;aN[ns*3+2]=S.i2[2]*.05*d+.030;ns++}
  gl.disable(gl.BLEND);into(G.sky);tex(u.uRamp,0,rampT);
  gl.uniform4f(u.A,a,now%4096,-mood*1.6,sk.c);gl.uniform4f(u.B,sk.night,sk.up,sk.day,T0<0?1:mix(.42,1,Math.max(smooth(CALM-2.5,CALM+4,now-T0),smooth(0,.25,mood))));gl.uniform4f(u.G,s.x,s.y,s.r,s.g);
  gl.uniform3fv(u.uHi,sk.hi);gl.uniform3fv(u.uLo,sk.lo);gl.uniform2i(u.uN,nl,ns);gl.uniform4fv(u.L,aL);gl.uniform3fv(u.M,aM);gl.uniform4fv(u.S,aS);gl.uniform3fv(u.N,aN);tri();lastSky=now;
}
function drawShells(now){
  var a=W/H,u=use('star'),px=2/H*clamp(Math.sqrt(H/900),.86,1.25),n=0,shift=mood*2.6,fw=1-smooth(.22,.36,mood),un=unit();
  into(G.sc);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.uniform4f(u.P,shift,px*G.sc.h/2,0,1);
  function one(S,l,t,sc){
    if(t<=0||t>l.end)return;var c=l.u,d=CZ-S.z,cnt=Math.floor(l.n);
    c[0]=S.x*a*d/CZ;c[1]=S.y*d/CZ;c[2]=S.z;c[3]=t;c[7]=cnt;
    gl.uniform4f(u.V,1/a,1,sc,2/G.sc.h);gl.uniform4f(u.P,shift,px*G.sc.h/2,0,S.dim*(S.force?1:fw)*K*(S.z<-.3?1.25:1.4)*(S.glow>2?mix(.09,.9,smooth(.05,1.6,t)):S.glow>1.5?mix(.3,1,smooth(0,1.6,t)):mix(S.v<1?0:.38,1,smooth(0,.6,t))));
    gl.uniform4fv(u.U,c);gl.uniform3fv(u.C,l.C);gl.uniform1i(u.K,l.seg);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,6+2*(l.seg+1),cnt);n+=cnt;}
  for(var i=0;i<live.length;i++){var S=live[i],t=(now-S.t)*S.v,sc=un*(CZ-S.z)/CZ;if(S.low)sc=W/H<.85?.92:1;if(S.glow>2)sc=1;
    if(S.up&&t<.6){var c=S.up.u,d=CZ-S.z;c[36]=(S.x*-.10*a)*d/CZ/sc;c[37]=(-1.12-S.y)*d/CZ/sc;c[38]=0;one(S,S.up,t+S.rise,sc)}
    if(t>0)for(var j=0;j<S.L.length;j++)one(S,S.L[j],t,sc)}
  gl.disable(gl.BLEND);API.sparks=n;
}
function bloom(){
  var u=use('down'),from=G.sc,m=G.mips,i;
  for(i=0;i<m.length;i++){into(m[i]);tex(u.uTex,0,from.t);gl.uniform4f(u.X,1/from.w,1/from.h,1,0);tri();from=m[i]}
  u=use('up');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  for(i=m.length-1;i>0;i--){into(m[i-1]);tex(u.uTex,0,m[i].t);gl.uniform4f(u.X,1/m[i].w,1/m[i].h,[.75,.72,.70,.68,.66,.6][i-1],0);tri()}
  gl.disable(gl.BLEND);
}
function compose(now,lit){
  var u=use('out'),a=W/H,t=T0<0?-1:now-T0,s=sun(sk,a);
  into(null);tex(u.uSky,0,G.sky.t);tex(u.uSc,1,G.sc.t);tex(u.uBl,2,G.mips[0].t);
  gl.uniform4f(u.F,t,lit?1:0,a,1/K);gl.uniform4f(u.Z,0,place(0,.14)[1],s.d,1.5/H);gl.uniform4f(u.G,s.x,s.y,s.r,0);tri();
  var fl=t<0?0:1-smooth(.12,.75,t),n=sk.night*(1-fl);
  if(n>.01){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);u=use('night');gl.uniform4f(u.P,a,mood*1.6,D*(PHONE?.85:1)*clamp(Math.sqrt(H/900),.9,1.3),n*(1-.55*Math.min(1,expo)));gl.uniform2f(u.uT,now%4096,2/cv.height);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(clamp(W*H/1000,360,1500)));gl.disable(gl.BLEND)}
}
function flash(){var c=lin(NY.FLASH||'#FFF3DC').map(function(v){return Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))/255});into(null);gl.clearColor(c[0],c[1],c[2],1);gl.clear(gl.COLOR_BUFFER_BIT)}
function draw(now){
  if(!ready||dead)return;
  if(resized){size();dirty=true}
  if(T0>=0){var t=now-T0;while(cues&&next<cues.length&&t>=cues[next].t-cues[next].rise-.02){var c=cues[next++];if(t<c.t+4)fire(Object.assign({},c,{t:T0+c.t}))}
    if(t>CALM-.6||!cues)ambient(now);if(t>CALM+5){T0=-1;cues=null;amb=Math.max(amb,now)}}
  else ambient(now);
  for(var i=live.length-1;i>=0;i--)if((now-live[i].t)*live[i].v>Math.max(live[i].end,live[i].low?0:6.5))live.splice(i,1);
  lightsOf(now);var e=0;for(i=0;i<LI.length;i++)e+=LI[i].I;expo+=(e*.5-expo)*.12;
  drawSky(now);
  var any=live.some(function(S){return(now-S.t)*S.v<S.end})&&(mood<.36||live.some(function(S){return S.force}));
  if(any){drawShells(now);bloom()}
  compose(now,any);dirty=false;
}
function frame(){
  raf=requestAnimationFrame(frame);
  var now=secs(),dt=now-last,busy=live.length>0||T0>=0;last=now;
  if(!busy&&mood===shown&&!dirty&&now-lastSky<(mood<.36?.05:.085)){if(mood<.3)ambient(now);return}       /* nothing but slow cloud: twelve pictures a second are plenty */
  draw(now);
  if(dt>.2||!busy||tune>4)return;                            /* frames that keep running long: fewer pixels, then fewer sparks */
  frames++;slow+=dt;if(frames<30)return;var m=slow/frames;slow=frames=0;
  if(m<.0215)return;
  if(!tune)first=m;
  if(++tune<3){Q*=.78;resized=true}else if(tune===3&&m>first*.93){Q=1;resized=true;tune=9}        /* it made no difference: the screen itself runs at 30, so give the pixels back */
  else nq*=.7;
}

/* ---------- API ---------- */
var rest=function(ms){return new Promise(function(r){setTimeout(r,ms||0)})};
var API=NY.sky={sparks:0,
  prepare:function(c){return prep=prep||make(c)},
  start:function(){if(on||dead)return;on=true;last=secs();if(ready){if(T0<0)amb=Math.max(amb,last+.35);raf=requestAnimationFrame(frame)}},
  stop:function(){on=false;cancelAnimationFrame(raf);raf=0},
  mood:function(t){mood=clamp(+t||0,0,1);if(flat)flat.style.background=cssOf(mood)},
  launch:function(o){
    if(dead)return;o=o||{};var now=o.at!==undefined?o.at/1000:secs();
    live.length=0;next=0;frames=slow=0;
    if(reduced()){amb=now+1.2;if(!on)API.start();return}
    T0=now;cues=score();amb=now+CALM;
    if(ready){size();if(now>=secs()-.05)flash()}if(!on)API.start();
  },
  poke:function(x,y){
    if(!ready||dead)return;var i=serial++,k=['peony','chrys','cross','rings','crackle','palm','ghost','multi'][i%8];
    fire({t:secs(),kind:reduced()?'peony':k,raw:true,x:x/W*2-1,y:1-y/H*2-mood*2.6,s:.36,c:PAIR[(i*3+2)%PAIR.length],force:true,dim:reduced()?.6:1,z:.2});
  },
  lights:function(){
    var n=Math.min(4,LI.length);for(var i=0;i<4;i++){var o=LB[i],l=LI[i];if(i<n){o.x=(l.x/(W/H)*.5+.5)*W;o.y=(.5-l.y*.5)*H;o.r=l.r;o.g=l.g;o.b=l.b}else o.r=o.g=o.b=0}
    return LB;
  },
  css:cssOf
};
/* everything is built a little at a time: this runs while the last minute is on screen */
async function make(c){
  if(!c||dead)return false;cv=c;
  try{gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})}catch(e){gl=null}
  if(!gl){dead=true;cv.remove();return false}
  cv.addEventListener('webglcontextlost',lost);
  if(window.ResizeObserver)new ResizeObserver(function(){resized=true}).observe(cv);else addEventListener('resize',function(){resized=true});
  if(!gl.getExtension('EXT_color_buffer_float')){FL=false;if(!gl.getExtension('EXT_color_buffer_half_float'))K=1/6}
  par=gl.getExtension('KHR_parallel_shader_compile');none=gl.createVertexArray();gl.bindVertexArray(none);
  try{
    for(var k in SRC){P[k]=build(SRC[k]);await rest()}
    for(k in SRC){while(par&&!gl.isContextLost()&&!gl.getProgramParameter(P[k].p,par.COMPLETION_STATUS_KHR))await rest(12);if(!linked(k)){lost();return false}await rest()}
    rampT=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rampT);gl.texStorage2D(gl.TEXTURE_2D,1,K===1?gl.RGBA16F:gl.RGBA8,64,1);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(a){gl.texParameteri(gl.TEXTURE_2D,a[0],a[1])});
    size();gl.bindFramebuffer(gl.FRAMEBUFFER,G.sc.b);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){FL=false;drop();resized=true;size()}await rest(8);
    /* run every pass once, so the driver has nothing left to build at midnight */
    var now=secs();drawSky(now);await rest(8);fire({t:now-.4,kind:'peony',x:0,y:0,s:.2,c:'gmm'});lightsOf(now);drawShells(now);await rest(8);bloom();await rest(8);compose(now,true);live.length=0;gl.flush();await rest(8);
  }catch(e){console.warn('sky:',e);lost();return false}
  if(dead)return false;ready=true;if(on){last=secs();amb=last+.35;raf=requestAnimationFrame(frame)}return true;
}
})();
