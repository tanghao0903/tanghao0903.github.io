/* Christmas 2026 · the light behind the whole page. One fixed WebGL2 canvas, one set of particles:
   a spark falls -> the tree lights up -> scrolling flies the camera through it -> the lights land as 365 day tiles
   -> they drift apart into bokeh behind the recap -> and gather into a tree (or someone's name) at the end.
   Pipeline: particles + tiles into a half-float buffer, bloom chain, then one tone-mapped composite pass. */
(function(){
'use strict';
const X=window.XMAS,{clamp,smooth,mix,rng}=X,reduce=X.reduce;
const cv=X.$('sky');
const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
if(!gl){document.documentElement.classList.add('nogl');X.scene=null;return}
const HDR=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');

/* ================= shaders ================= */
const CAM=`
uniform vec3 uEye;uniform vec2 uCam;uniform float uF;uniform vec2 uRes;
vec4 proj(vec3 w,out float z){
  vec3 v=w-uEye;float c=cos(uCam.x),s=sin(uCam.x);v.xz=vec2(c*v.x-s*v.z,s*v.x+c*v.z);
  c=cos(uCam.y);s=sin(uCam.y);v.yz=vec2(c*v.y-s*v.z,s*v.y+c*v.z);
  z=-v.z;return vec4(v.x*uF*uRes.y/uRes.x,v.y*uF,0.,z);
}
float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}`;
const DOF=`
uniform float uFocus,uAper;
/* point size with depth of field: a blurred point spreads the same light over a bigger disc */
void lens(float base,float z,inout float lum,out float size,out float blur,float dice){
  float s=max(base,1.25),coc=uAper*abs(z-uFocus)/max(z,.05)*uRes.y,t=sqrt(s*s+coc*coc);
  lum*=(base*base)/(s*s);blur=smoothstep(1.6,3.2,t/s);
  float cap=uRes.y*.20;if(t>cap){t=cap;}
  float big=uRes.y*.022;if(t>big){float keep=clamp(big*big/(t*t)*1.6,.02,1.);if(dice>keep){size=0.;return;}lum/=mix(keep,1.,.35);}
  lum*=mix(1.,(s*s)/(t*t)*5.,blur);size=t;
}`;
const FLOOR='-1.14';

const vsPoint=`#version 300 es
precision highp float;
layout(location=0) in vec3 aTree;layout(location=1) in vec3 aFrom;layout(location=2) in vec3 aTo;
layout(location=3) in vec4 aSeed;layout(location=4) in vec4 aCol;layout(location=5) in vec3 aCell;layout(location=6) in vec3 aCellCol;
${CAM}${DOF}
uniform float uT,uYaw,uMorph,uIntro,uGrid,uTiles,uBokeh,uMirror,uStorm,uPx,uScale,uPocket;
uniform vec2 uKinds;uniform vec3 uTile;uniform vec3 uShift;uniform vec3 uTrail[6];uniform vec2 uNote[4];
out vec3 vC;out float vB;
void main(){
  float e=ease(uMorph*1.6-aSeed.x*.6);
  vec3 q=mix(aFrom,aTo,e);float shape=mix(uKinds.x,uKinds.y,e),arc=sin(3.14159*e);
  vec3 rd=normalize(aSeed.yzw-.5);float dice=aSeed.w,soft=0.;
  q+=arc*(rd*.45+vec3(-q.z,.12,q.x)*.8);
  float h=(aTree.y+1.)*.5,tw=.62+.38*sin(uT*(1.2+aSeed.y*2.6)+aSeed.z*40.);
  vec3 col=aCol.rgb;float size=aCol.w;
  /* text and shapes: warm white to gold, a little crimson */
  vec3 sc=aSeed.w<.05?vec3(1.5,.13,.10):mix(vec3(1.25,.50,.12),mix(vec3(1.05,.84,.58),vec3(1.25,.66,.22),aSeed.y),smoothstep(.3,.7,aSeed.z));
  col=mix(col,sc*(.07+1.6*aSeed.z*aSeed.z),shape);size=mix(size,.66+aSeed.x*.5,shape);
  /* one light in two hundred is a cut crystal: now and then it catches the light and throws a small cross */
  float gl=step(.9952,aSeed.y)*step(-1.05,aTree.y),gk=pow(max(sin(uT*(.5+aSeed.x*.9)+aSeed.z*400.),0.),10.);if(gl>.5)col=vec3(1.5,1.02,.55);
  /* ignition: light climbs the tree from the floor */
  float li=clamp((uIntro*1.4-h)/.34,0.,1.),lk=1.-ease(li);
  if(uIntro<1.){float a=lk*2.8;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz*(1.+lk*.9);q.y-=lk*.35;
    col*=smoothstep(0.,.25,li)*(1.+4.*exp(-pow((li-.45)*4.5,2.)));if(aTree.y<-1.09)col*=smoothstep(0.,.3,uIntro);}
  col*=mix(1.,tw,step(.9,size)*.7);
  /* a ring of light runs up the tree with every note */
  for(int i=0;i<4;i++){float d=(q.y+1.)*.5-uNote[i].x;col*=1.+uNote[i].y*3.2*exp(-d*d*90.);}
  float c=cos(uYaw),s=sin(uYaw);vec3 p=vec3(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
  /* the pointer stirs the lights */
  float stir=0.;
  for(int i=0;i<6;i++){vec2 d=p.xy-uTrail[i].xy;float f=exp(-dot(d,d)*26.)*uTrail[i].z;stir+=f;
    p+=(vec3(normalize(d+1e-4),0.)*.16+vec3(-d.y,d.x,0.)*1.3+rd*.16)*f;}
  /* the far side of the tree is behind its own branches */
  col*=mix(mix(.16,1.,smoothstep(-.34,.30,p.z/(.12+.62*(1.-h)))),1.,max(shape,step(aTree.y,-1.05)));
  col*=1.+stir*1.6;
  if(uStorm>0.){float a=uT*2.4+aSeed.x*6.283,r=(.4+1.5*aSeed.y);vec3 w=vec3(cos(a)*r,(fract(aSeed.z+uT*.13*(.5+aSeed.w))-.5)*2.9,sin(a)*r);
    p=mix(p,w,ease(uStorm*1.5-aSeed.w*.5));}
  p=p*uScale+uShift;
  /* 365 cells */
  float g=ease(uGrid*3.1-aCell.z*1.75-aSeed.x*.35);
  vec3 cell=vec3(uTile.x+aCell.x*uTile.z,uTile.y-aCell.y*uTile.z,0.);
  cell.xy+=(aSeed.yz-.5)*uTile.z*.62;
  /* they leave in the order of the days, pour through one arc over the top and fill the tree from its root up */
  if(g>0.&&g<1.){float k=g*(1.-g)*4.,a=aCell.z*21.+g*5.+aSeed.y*.7,r=.09+.10*aSeed.w;
    vec3 C=vec3(uTile.x*.42,1.62,.55)+vec3(cos(a)*r,sin(a*.7)*r*.6,sin(a)*r)*2.+rd*.07;
    p=mix(mix(p,C,g),mix(C,cell,g),g);col=mix(col,vec3(1.35,.56,.13)*(.35+1.3*aSeed.z*aSeed.z),smoothstep(0.,.25,g));
  }else p=mix(p,cell,g);
  col=mix(col,aCellCol*.55,smoothstep(.80,1.,g));size=mix(size,.62,g);
  col*=1.-g*uTiles*.96;
  /* bokeh drifting behind the recap */
  if(uBokeh>0.){float b=ease(uBokeh*1.4-aSeed.x*.4);
    vec3 k=vec3((fract(aSeed.y*7.3)-.5)*mix(8.5,4.,aSeed.w),mod(aSeed.z*5.+uT*.045*(.4+aSeed.w),5.)-2.5,-2.2+aSeed.w*4.6);k.x+=sin(uT*.13+aSeed.z*30.)*.12;
    float keep=step(aSeed.x,uPx);p=mix(p,k,b);
    float big=step(.87,fract(aSeed.z*13.7)),br=fract(aSeed.x*911.);vec3 bc=big>.5?vec3(.55,.010,.030):br<.34?vec3(1.,.045,.07):mix(vec3(1.,.40,.11),vec3(1.,.66,.36),br);
    col=mix(col*(1.-b),bc*mix(mix(.14,.032,smoothstep(.1,.75,aSeed.y)),.010,big)*keep*(.75+.25*sin(uT*(.3+aSeed.y*.5)+aSeed.z*50.)),b);size=mix(size,mix(size,mix(3.5+34.*pow(aSeed.y,2.6),150.+70.*aSeed.y,big),keep),b);soft=b*keep*mix(.06+.10*aSeed.w,1.,big);dice=mix(dice,0.,step(.3,soft));}
  float fade=1.;
  if(uMirror>.5){float dy=p.y-(${FLOOR});if(dy<0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
    fade=.34*exp(-dy*1.25);p.y=${FLOOR}-dy;p.x+=sin(p.y*38.+uT*1.3)*.012*(1.+dy*2.);size*=1.5;fade/=1.7;}
  float z;gl_Position=proj(p,z);
  if(z<.08){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
  float lum=fade,ps,bl;lens(size*uF*uRes.y*.5/z*.0072*uScale,z,lum,ps,bl,dice);bl=max(bl,step(.01,soft))+soft;
  lum*=smoothstep(.08,.5,z);
  /* a clearing in the lights where the caption stands */
  if(uPocket>0.){vec2 sp=gl_Position.xy/z*vec2(min(uRes.x/uRes.y,1.6),1.)*vec2(1.25,3.1);lum*=1.-uPocket*.86*exp(-dot(sp,sp)*.9);}
  if(gl>.5&&uBokeh<=0.&&uMirror<.5&&bl<.4){float k=gk*(1.-g)*(1.-uStorm);ps=max(ps,uRes.y*.046*uScale*k);if(k>.05){bl=-1.;lum*=k;}}
  gl_PointSize=ps;vB=bl;vC=col*lum;
}`;
const fsPoint=`#version 300 es
precision highp float;in vec3 vC;in float vB;out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;
  if(vB<0.){vec2 a=abs(p);o=vec4(vC*(exp(-r*r*90.)*2.4+(exp(-a.y*70.-a.x*5.)+exp(-a.x*70.-a.y*5.))*.9)*(1.-r),0.);return;}
  float core=exp(-r*r*4.5)*1.5,disc=mix(smoothstep(1.,.88,r)*(.5+.5*smoothstep(.35,.95,r)),(1.-r*r)*(1.-r*r),clamp(vB-1.,0.,1.));
  o=vec4(vC*mix(core,disc,min(vB,1.)),0.);}`; /* alpha stays 0: in the buffer it marks what is solid */

/* snow: its own set of points, wrapped in a box around the camera */
const vsSnow=`#version 300 es
precision highp float;layout(location=0) in vec4 aS;${CAM}${DOF}
uniform float uT,uWind,uAmt,uFall;out vec3 vC;out float vB;
void main(){
  if(aS.w>uAmt){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
  vec3 p=vec3(aS.x,aS.y,aS.z);float v=.5+fract(aS.w*97.)*.7;
  p.y=fract(p.y-uFall*v);p.x=fract(p.x+uWind*v+sin(uT*.35+aS.w*50.)*.012);
  vec3 w=vec3((p.x-.5)*7.,(p.y-.5)*4.6,mix(-3.,4.6,p.z));float z;gl_Position=proj(w,z);
  if(z<.15){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
  float lum=1.,ps,bl;lens((.9+fract(aS.w*31.))*uF*uRes.y*.5/z*.0050,z,lum,ps,bl,fract(aS.w*11.));
  ps*=mix(1.,1.5,bl);lum/=1.+pow(ps/(uRes.y*.0085),2.2);gl_PointSize=ps;vB=0.;vC=vec3(.60,.64,.72)*lum*(.35+.65*smoothstep(-3.,2.,w.z))*mix(.8,.055,bl);
}`;

/* fireworks: rays from up to 8 bursts, each ray drawn as a short tail */
const vsFire=`#version 300 es
precision highp float;layout(location=0) in vec4 aD;layout(location=1) in vec2 aB;${CAM}
uniform vec4 uB[8];uniform vec3 uBC[8];out vec3 vC;out float vB;
void main(){int i=int(aB.x);vec4 b=uB[i];float t=b.w-aB.y*.045;
  if(b.w<0.||t<0.||b.w>3.2){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
  vec3 p=b.xyz+aD.xyz*aD.w*(1.-exp(-1.9*t))+vec3(0.,-.11*t*t,0.);float z;gl_Position=proj(p,z);
  float f=exp(-t*1.15)*smoothstep(3.2,1.8,b.w)*(.55+.45*sin(b.w*24.+aD.x*90.));
  gl_PointSize=max(1.5,uF*uRes.y*.5/z*.011*(1.-aB.y*.09));vB=0.;vC=mix(uBC[i],vec3(1.6,1.3,.9),exp(-t*3.5))*f*(1.7-aB.y*.2);}`;

/* flat quads: the giant characters behind the tree, the star's glow, shooting stars */
const vsQuad=`#version 300 es
precision highp float;layout(location=0) in vec2 aP;${CAM}
uniform vec4 uRect;uniform float uZ,uMirror;out vec2 vUv;out vec3 vW;
void main(){vec3 w=vec3(uRect.xy+aP*uRect.zw,uZ);vUv=aP*.5+.5;vW=w;if(uMirror>.5)w.y=2.*(${FLOOR})-w.y;float z;gl_Position=proj(w,z);if(z<.05)gl_Position=vec4(2.,2.,2.,1.);}`;
/* the characters are solid: LAYERS copies of the glyphs stacked back to front; the last one is the lit face, the rest are the sides */
const LAYERS=16,vsText=`#version 300 es
precision highp float;layout(location=0) in vec2 aP;${CAM}
uniform vec4 uRect;uniform float uZ,uDeep;out vec2 vUv;out vec3 vW;out float vL;
void main(){vL=float(gl_InstanceID)/float(${LAYERS-1});vec3 w=vec3(uRect.xy+aP*uRect.zw,uZ-uDeep*(1.-vL));vUv=aP*.5+.5;vW=w;float z;gl_Position=proj(w,z);if(z<.05)gl_Position=vec4(2.,2.,2.,1.);}`;
const fsText=`#version 300 es
precision highp float;in vec2 vUv;in vec3 vW;in float vL;out vec4 o;uniform sampler2D uTex,uBev;uniform vec2 uHalf;uniform vec3 uEye;uniform float uA,uT,uLit,uFree;
float B(vec2 u){return textureLod(uBev,u,0.).r;}
void main(){
  vec2 uv=vec2(uHalf.x+vUv.x*uHalf.y,1.-vUv.y);float a=texture(uTex,uv).r;if(a<.02)discard;
  /* where this ray crosses the tree's own plane: the tree stands in front of the letters */
  float x0=uEye.x+(vW.x-uEye.x)*uEye.z/(uEye.z-vW.z),y0=uEye.y+(vW.y-uEye.y)*uEye.z/(uEye.z-vW.z),rad=.7*clamp((1.02-y0)*.5,0.,1.);
  float occ=max(uFree,smoothstep(rad*.80,rad*1.1+.02,abs(x0)));
  /* the slope of the blurred glyph rounds off every edge */
  vec2 e=vec2(1./1024.,1./280.)*1.2,g=vec2(B(uv+vec2(e.x,0.))-B(uv-vec2(e.x,0.)),B(uv-vec2(0.,e.y))-B(uv+vec2(0.,e.y)))*2.4;
  float gl=length(g),face=step(.97,vL),fl=.95+.05*sin(uT*2.1)+.03*sin(uT*5.3);
  /* the tree is a column of light standing in front of them */
  vec3 to=vec3(-vW.x,clamp(vW.y,-.9,.7)*.55-vW.y,.50-vW.z-.42),V=normalize(uEye-vW);float d2=dot(to,to),fall=1./(1.+d2*.85);to=normalize(to);
  vec3 c;
  if(face<.5){vec3 n=vec3(-g/max(gl,.05),0.);
    c=vec3(1.,.36,.075)*(max(dot(n,to),0.)*fall*1.25+.018+.030*max(n.y,0.))*(.25+.75*vL);
  }else{vec3 n=normalize(vec3(-g*1.7,1.)),r=reflect(-V,n);float dif=max(dot(n,to),0.)*fall,sp=pow(max(dot(r,to),0.),14.)*fall;
    /* satin metal: a long soft light slides across the row as you move, the rounded edges pick up the tree and the sky */
    float s=r.x*.9+r.y*.5+sin(uT*.21)*.16,bar=smoothstep(.085,.0,abs(s-.13))*.8+smoothstep(.026,.0,abs(s-.27))*.8+smoothstep(.06,.0,abs(s+.24))*.6,ch=smoothstep(.14,.80,gl);
    c=vec3(1.,.60,.30)*(.040+.47*dif)*(1.-.75*ch)+vec3(1.,.62,.32)*bar*(.030+.13*fall)*(1.-ch)+vec3(1.,.60,.26)*(ch*(.055+.75*pow(max(n.y,0.),1.5)*(.35+.65*fall)+1.05*dif)+sp*ch*.9);
    c*=mix(1.15,.80,1.-vUv.y);}
  c*=fl*uLit*uA;o=vec4(c*a*occ,a*occ*uA);
}`;
const fsGlow=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform float uA,uT;
void main(){vec2 p=vUv*2.-1.;float r=length(p);
  float g=exp(-r*15.)*.62+exp(-r*4.8)*.045;
  float k=(1./(1.+abs(p.x)*150.)*exp(-abs(p.y)*4.6)+1./(1.+abs(p.y)*150.)*exp(-abs(p.x)*6.));
  vec2 q=mat2(.7071,-.7071,.7071,.7071)*p;k+=.35*(1./(1.+abs(q.x)*170.)*exp(-abs(q.y)*10.)+1./(1.+abs(q.y)*170.)*exp(-abs(q.x)*10.));
  o=vec4((vec3(1.,.47,.13)*g+vec3(1.,.62,.28)*k*(.75+.25*sin(uT*2.3)))*uA*smoothstep(1.,.7,r),0.);}`;
const vsMeteor=`#version 300 es
precision highp float;layout(location=0) in vec2 aP;uniform vec4 uM;uniform vec2 uL;uniform vec2 uRes;out vec2 vUv;
void main(){vUv=aP;vec2 d=vec2(cos(uM.z),sin(uM.z)),n=vec2(-d.y,d.x);float asp=uRes.x/uRes.y;
  vec2 p=uM.xy*vec2(asp,1.)+d*(aP.x-1.)*.5*uL.x+n*aP.y*uL.y;gl_Position=vec4(p/vec2(asp,1.),0.,1.);}`;
const fsMeteor=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform vec4 uM;
void main(){float t=vUv.x*.5+.5,w=exp(-vUv.y*vUv.y*mix(60.,9.,t*t));float head=exp(-pow((1.-t)*26.,2.))*exp(-vUv.y*vUv.y*14.);
  o=vec4((vec3(1.,.78,.45)*pow(t,3.)*w*.9+vec3(1.4,1.25,1.)*head*2.4)*uM.w,0.);}`;

/* the star: a small faceted mesh, so it is never edge-on and always catches light */
const vsStar=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;${CAM}
uniform vec4 uS;uniform float uR,uMirror;out vec3 vN;
void main(){float c=cos(uR),s=sin(uR);vec3 p=vec3(c*aP.x+s*aP.z,aP.y,c*aP.z-s*aP.x);vN=vec3(c*aN.x+s*aN.z,aN.y,c*aN.z-s*aN.x);
  p=p*uS.w+uS.xyz;if(uMirror>.5)p.y=2.*(${FLOOR})-p.y;float z;gl_Position=proj(p,z);}`;
const fsStar=`#version 300 es
precision highp float;in vec3 vN;out vec4 o;uniform float uA,uT;
void main(){vec3 n=normalize(vN);float a=max(dot(n,normalize(vec3(-.5,.7,.6))),0.),b=max(dot(n,normalize(vec3(.8,-.1,.5))),0.);
  vec3 c=vec3(1.,.47,.09)*(.22+1.25*a+.30*b)+vec3(1.,.82,.55)*(pow(a,10.)*1.9+pow(b,18.)*.5);o=vec4(c*uA,uA);}`;

/* 365 glass bricks: rounded, bevelled solids. The whole wall of them turns (uTilt) about its own centre (uPiv) */
const vsTile=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aT;layout(location=3) in vec4 aC;${CAM}
uniform vec3 uTile,uPiv;uniform vec2 uTilt;uniform float uOn,uOff,uT,uWave,uPick,uMirror,uFloor;uniform vec3 uHover;uniform vec2 uWaveO;
out vec3 vP,vN,vW,vV;out vec4 vC;out float vK,vFlip,vLift,vFade;
vec3 turn(vec3 p){float c=cos(uTilt.y),s=sin(uTilt.y);p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);c=cos(uTilt.x);s=sin(uTilt.x);p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x);return p;}
void main(){
  vec2 cell=aT.xy;float id=aT.z/364.;
  float a=clamp(uOn*1.7-id*.7,0.,1.);a=a<=0.?0.:1.+2.2*pow(a-1.,3.)+1.2*pow(a-1.,2.);
  float hsh=fract(sin(aT.z*12.9898)*43758.5453),off=ease(uOff*1.6-hsh*.6);a*=1.-off;
  vec2 dh=cell-uHover.xy;float lift=exp(-dot(dh,dh)*.42)*uHover.z,isPick=1.-step(.5,abs(aT.z-uPick));
  float wd=length(cell-uWaveO)*.05,w=clamp((uWave-wd)*1.1,0.,1.),ang=ease(w)*6.28318+off*(hsh-.5)*4.;
  float sc=a*(1.+lift*.10+isPick*.12),c=cos(ang),s=sin(ang);
  vec3 p=aP*uTile.z*sc,n=aN;p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);
  p+=vec3(uTile.x+cell.x*uTile.z,uTile.y-cell.y*uTile.z,(lift*.45+isPick*.45+sin(3.14159*w)*2.4)*uTile.z);
  p+=off*vec3((hsh-.5)*1.2,.5+hsh*.6,.8);
  p=turn(p-uPiv)+uPiv;p+=normalize(uEye-p)*max(lift,isPick)*4.2*uTile.z; /* a touched brick comes towards the eye, so it stays under the pointer */
  vN=turn(n);vV=turn(vec3(0.,0.,1.));
  vP=aP;vC=aC;vK=aT.w;vLift=lift+isPick;vFlip=sin(3.14159*w);vW=p;vFade=1.;if(uMirror>.5){float dy=max(p.y-uFloor,0.);vFade=.42*exp(-dy*4.2);p.y=uFloor-dy;}float z;gl_Position=proj(p,z);gl_Position.z=z*clamp(2.*(z-1.)/13.-1.,-1.,1.);
}`;
const fsTile=`#version 300 es
precision highp float;in vec3 vP,vN,vW,vV;in vec4 vC;in float vK,vFlip,vLift,vFade;out vec4 o;uniform vec3 uEye,uStar;uniform float uT,uMirror,uFloor;uniform vec3 uPt;
/* a dark studio hung with tall soft lights: because every face lies in one plane, each light runs across the whole wall as it turns */
float win(vec3 r){float s=cos((r.x*.8+r.y*.42)*23.);return smoothstep(.62,.93,s)*.75+smoothstep(.2,.95,r.y)*.45;}
void main(){
  vec3 eye=uEye;if(uMirror>.5)eye.y=2.*uFloor-eye.y;
  vec3 n=normalize(vN),v=normalize(eye-vW),l=normalize(vec3(-.5,.75,.62)),r=reflect(-v,n);
  float dif=max(dot(n,l),0.),fr=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),4.),front=smoothstep(.75,.98,dot(n,normalize(vV)));
  float w=win(r)*front,sp=pow(max(dot(r,l),0.),48.),edge=(1.-front)*(.10+.95*max(n.y,0.)+.25*max(dot(n,l),0.));
  /* the star above lights the tree: bright at the top, deep at the root; the pointer carries a lamp */
  vec3 ts=uStar-vW;float ds=dot(ts,ts),ls=max(dot(n,normalize(ts)),0.)/(1.+ds*9.),fall=.34+1.15/(1.+ds*1.5);
  vec3 tp=uPt-vW;float lp=(max(dot(n,normalize(tp)),0.)*.8+.2)/(1.+dot(tp,tp)*16.),spP=pow(max(dot(r,normalize(tp)),0.),60.)/(1.+dot(tp,tp)*4.);
  /* look through the face: dark glass at the top, light gathering towards the bottom, the far edges showing as a bent bright frame */
  vec2 q=vP.xy*1.10-v.xy*.30;float bq=max(abs(q.x),abs(q.y)),frame=smoothstep(.29,.38,bq)*smoothstep(.50,.41,bq),t=clamp(.5-q.y*1.15,0.,1.),body=.22+1.05*t*t;
  vec3 b=vC.rgb,c;float a=1.;
  if(vK<.5){a=.08+.60*(1.-front)+fr*.4;c=vec3(.62,.72,.66)*(.014+edge*.10+frame*.035+fr*.25)+w*.022;
  }else if(vK<1.5){c=(b*(body*front+frame*front*.45+edge*1.25)+vec3(.004,.009,.007)*edge)*fall*.82+vec3(.70,1.,.86)*(w*.022*(.4+fall)+sp*.35);
  }else if(vK<2.5){float core=exp(-dot(q,q)*9.);c=vec3(1.,.36,.035)*(front*(.10+.55*body+frame*.35+core*(.42+.16*sin(uT*2.+vP.x+vC.g*40.)))+edge*.9)+vec3(1.,.75,.42)*(w*.07+sp*.7);
  }else{float core=exp(-dot(q,q)*9.);c=vec3(1.,.88,.72)*(front*(.12+.5*body+frame*.3+core*(.5+.45*sin(uT*3.)))+edge*.9)+w*.08;}
  if(vC.a>.5){float core=exp(-dot(q,q)*9.);c=vec3(.95,.010,.022)*(front*(.12+.55*body+frame*.4+core*(.45+.22*sin(uT*2.4)))+edge*.9)+vec3(1.,.5,.42)*(w*.05+sp*.5);a=1.;}
  vec3 al=vK<.5?vec3(.05):b+vec3(.012);
  c+=al*vec3(1.,.55,.20)*ls*(vC.a>.5||vK>1.5?1.5:4.2)+al*lp*1.35+vec3(1.,.9,.75)*spP*.35*(vK<.5?.3:1.);
  c+=vec3(1.1,.42,.06)*vFlip*(.35+dif);a=max(a,vFlip);{float k=pow(min(vLift,1.),6.);c=c*(1.+vLift*.45+1.2*k)+(b+vec3(.16,.22,.17))*k*(.22+frame*.5)*(.3+front);}
  o=vec4(c*a,a)*vFade;
}`;

const vsFull=`#version 300 es
precision highp float;out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fsDown=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPxl;uniform float uFirst;
void main(){vec3 a=texture(uTex,vUv+uPxl*vec2(-1.,-1.)).rgb,b=texture(uTex,vUv+uPxl*vec2(1.,-1.)).rgb,c=texture(uTex,vUv+uPxl*vec2(-1.,1.)).rgb,d=texture(uTex,vUv+uPxl).rgb;
  if(uFirst>.5){a/=1.+max(a.r,max(a.g,a.b))*.25;b/=1.+max(b.r,max(b.g,b.b))*.25;c/=1.+max(c.r,max(c.g,c.b))*.25;d/=1.+max(d.r,max(d.g,d.b))*.25;}
  o=vec4((a+b+c+d)*.25,1.);}`;
const fsUp=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPxl;uniform float uK;
void main(){vec3 s=texture(uTex,vUv).rgb*4.;vec2 d=uPxl;
  s+=(texture(uTex,vUv+vec2(d.x,0.)).rgb+texture(uTex,vUv-vec2(d.x,0.)).rgb+texture(uTex,vUv+vec2(0.,d.y)).rgb+texture(uTex,vUv-vec2(0.,d.y)).rgb)*2.;
  s+=texture(uTex,vUv+d).rgb+texture(uTex,vUv-d).rgb+texture(uTex,vUv+vec2(d.x,-d.y)).rgb+texture(uTex,vUv+vec2(-d.x,d.y)).rgb;
  o=vec4(s/16.*uK,1.);}`;
const fsOut=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex,uBloom;uniform float uT,uWarm,uRed,uAur,uFlash,uGlow,uDim;uniform vec2 uRes,uAxis;uniform vec3 uPool;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
void main(){
  float asp=uRes.x/uRes.y;vec2 p=(vUv-.5)*vec2(asp,1.);
  vec2 uv=vUv,hit=p-uAxis-vec2(0.,.30);float ring=0.;
  /* the moment it lights up: a thin wave of light runs outward and bends the picture as it passes */
  if(uFlash>0.){float d=length(hit),R=1.75*(1.-min(uFlash/1.1,1.)),k=(d-R)*mix(9.,5.,min(R,1.));ring=exp(-k*k)*uFlash*smoothstep(0.,.12,R)*smoothstep(1.35,.35,R);uv+=hit/max(d,.001)*vec2(1./asp,1.)*ring*(-k)*.020;}
  vec4 t=texture(uTex,uv);float solid=clamp(t.a,0.,1.);
  vec3 bl=texture(uBloom,uv).rgb,c=t.rgb+bl*(uGlow+uFlash*.55);c*=uDim;
  /* warm air around the tree and a pool of light on the floor */
  vec2 a=p-vec2(uAxis.x,uAxis.y);
  c+=vec3(.024,.0072,.0016)*uWarm*exp(-dot(a*vec2(1.5,1.),a*vec2(1.5,1.))*4.2);
  vec2 f=(p-vec2(uAxis.x,uAxis.y-.36))*vec2(1.7,9.);c+=vec3(.110,.042,.010)*uWarm*exp(-dot(f,f)*3.);
  /* the brick tree stands on the same dark mirror */
  if(uPool.z>0.){vec2 g=(p-uPool.xy)*vec2(3.1,15.);c+=(vec3(.0035,.0165,.0088)*exp(-dot(g,g)*1.1)+vec3(.030,.011,.003)*exp(-dot(g*vec2(2.2,1.),g*vec2(2.2,1.))*2.))*uPool.z;}
  /* the recap's night: velvet, one crimson light high on the right, a warmer heart inside it, the rest falls to near black */
  if(uRed>0.){vec2 r=(p-vec2(asp*(.27+.05*sin(uT*.13)),.30+.05*cos(uT*.11)))*vec2(.80,1.);float d=dot(r,r);
    vec2 r2=p-vec2(-asp*(.40+.05*cos(uT*.09)),-.46);float fold=.86+.14*sin(p.x*5.2+p.y*3.1+sin(p.y*4.+uT*.10)*1.1+uT*.06);
    c+=uRed*((vec3(.060,.0010,.0052)*exp(-d*2.6)+vec3(.045,.0050,.0040)*exp(-d*9.))*fold+vec3(.018,.0004,.0022)*exp(-dot(r2,r2)*2.8)+vec3(.0058,.0016,.0024));}
  if(uAur>0.){ /* curtains of light behind everything solid: a bright hem, tall fine rays, folding slowly */
    vec3 au=vec3(0.);for(int i=0;i<3;i++){float k=float(i),x=p.x*(1.05+k*.42)+k*3.7,sw=ns(vec2(x*1.1+uT*.05,k*3.+uT*.07));
      x+=sw*.55;float hem=.57+k*.115+.085*sin(x*1.7+uT*(.15+k*.05))+.07*(sw-.5),t=vUv.y-hem;
      float ray=ns(vec2(x*26.+uT*.30,k*5.+uT*.10))*.6+ns(vec2(x*61.-uT*.4,k*9.))*.4,band=smoothstep(.22,.85,ns(vec2(x*1.25-uT*.06,k*7.+uT*.05)));
      ray=mix(ray,.5,smoothstep(.05,-.02,t)*.6);
      au+=smoothstep(-.035,.018,t)*exp(-max(t,0.)*mix(11.,4.6,ray))*(.25+1.5*ray*ray)*band*mix(mix(vec3(.10,.62,.30),vec3(.02,.42,.27),smoothstep(0.,.10,t)),vec3(.10,.05,.26),smoothstep(.08,.42,t))*(1.-k*.27);}
    float lit=dot(c,vec3(.6,.5,.2));c+=uAur*au*.62*(1.-solid)/(1.+lit*22.);}
  c+=vec3(1.,.46,.13)*(ring*.085+uFlash*uFlash*.15*exp(-length(hit)*6.5));
  c*=1.-.42*smoothstep(.45,1.15,length(p*vec2(.82,1.)));
  c*=1.15;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));
  float g=dot(c,vec3(.3,.59,.11));c=clamp(mix(vec3(g),c,1.12),0.,1.);
  o=vec4(c+(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)/150.,1.);
}`;

/* ================= small GL helpers ================= */
function program(vs,fs){
  const p=gl.createProgram();
  [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(function(a){const s=gl.createShader(a[0]);gl.shaderSource(s,a[1]);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)});
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}
  return{p:p,u:u};
}
const vao=f=>{const v=gl.createVertexArray();gl.bindVertexArray(v);f();gl.bindVertexArray(null);return v};
function attr(loc,data,size,div,usage){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage||gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);if(div)gl.vertexAttribDivisor(loc,div);return b}
let P;
try{P={point:program(vsPoint,fsPoint),snow:program(vsSnow,fsPoint),fire:program(vsFire,fsPoint),text:program(vsText,fsText),glow:program(vsQuad,fsGlow),meteor:program(vsMeteor,fsMeteor),
  star:program(vsStar,fsStar),tile:program(vsTile,fsTile),down:program(vsFull,fsDown),up:program(vsFull,fsUp),out:program(vsFull,fsOut)}}
catch(e){console.warn('scene:',e.message);document.documentElement.classList.add('nogl');X.scene=null;return}

/* ================= particles ================= */
const small=Math.min(innerWidth,innerHeight)<560,N=small?12000:25000,rnd=rng(1225),TAU=Math.PI*2;
const tree=new Float32Array(N*3),seed=new Float32Array(N*4),pcol=new Float32Array(N*4),cell=new Float32Array(N*3),ccol=new Float32Array(N*3);
/* layered silhouette: eleven tiers, each widest at its lower edge */
const TIERS=11,RAD=.74;
function profile(h){const f=(h*TIERS)%1;return RAD*((1-h)*.8+.2*(1-f)*(1-h*.62))*(1-Math.pow(h,14))}
for(let i=0;i<N;i++){
  const r=rnd(),o=i*3;let x,y,z,c,s;
  if(r<.6){ /* needles, bunched into branches */
    const h=1-Math.sqrt(rnd()),t=Math.floor(h*TIERS),nb=Math.round(17*(1-h)+5),b=Math.floor(rnd()*nb),q=Math.pow(rnd(),.42),
      a=((b+t*.5)/nb+(rnd()-.5)*(.92-.5*q)/nb)*TAU+t*2.4,rr=profile(h)*q;
    x=Math.cos(a)*rr;z=Math.sin(a)*rr;y=-1+h*2-.07*q*q*(1-h)+(rnd()-.5)*.02;
    const f=(h*TIERS)%1,v=(.3+rnd()*.9)*(.3+.95*Math.pow(1-f,1.4))*(.35+.75*q),frost=rnd()<.05;c=frost?[.4*v,.44*v,.4*v]:[.012*v,.25*v,.10*v];s=.75+rnd()*.7;
  }else if(r<.8){ /* lights on the branch tips */
    const h=1-Math.sqrt(rnd()),a=rnd()*TAU,rr=profile(h)*(.86+rnd()*.16),w=rnd(),v=.35+Math.pow(rnd(),3)*2.4;
    x=Math.cos(a)*rr;z=Math.sin(a)*rr;y=-1+h*2-.05*(1-h);
    c=w<.13?[1.7*v,.07*v,.06*v]:w<.8?[1.35*v,.58*v,.12*v]:[1.1*v,.9*v,.62*v];s=.7+Math.pow(rnd(),2.4)*2.4;
  }else if(r<.93){ /* three garlands winding up */
    const h=1-Math.pow(rnd(),.62),arm=Math.floor(rnd()*3),a=arm/3*TAU+h*4.2*TAU+(rnd()-.5)*.05,rr=profile(h)*.98+.035,v=.75+rnd()*1.1;
    x=Math.cos(a)*rr;z=Math.sin(a)*rr;y=-1+h*2+(rnd()-.5)*.012;c=[1.25*v,.66*v,.23*v];s=.75+rnd()*.75;
  }else{ /* light spilled on the floor */
    const a=rnd()*TAU,rr=.25+Math.pow(rnd(),.7)*1.5,v=.62*Math.exp(-rr*1.1)*Math.pow(1-Math.pow((rr-.25)/1.5,2),1.5);x=Math.cos(a)*rr;z=Math.sin(a)*rr;y=-1.13+rnd()*.012;c=[1.2*v,.7*v,.32*v];s=.6+rnd()*.7;
  }
  tree[o]=x;tree[o+1]=y;tree[o+2]=z;
  for(let k=0;k<4;k++){seed[i*4+k]=rnd()}
  pcol[i*4]=c[0];pcol[i*4+1]=c[1];pcol[i*4+2]=c[2];pcol[i*4+3]=s;
}
/* day colours: deep pine at the roots rising to a lighter green, months told apart by a small step */
function dayColor(c){const k=X.kind(c);if(k==='trunk')return[.085,.034,.012];const t=c.d/364,m=new Date(X.YEAR,0,1+c.d).getMonth()%2,v=(.62+.55*t)*(m?1.28:.8);return[.02*v*t+.004,(.05+.21*Math.pow(t,1.15))*(m?1.25:.8),(.024+.082*t)*(m?1.25:.8)]}
const TK={future:0,trunk:1,day:1,mile:2,today:3};
for(let i=0;i<N;i++){const c=X.CELLS[i%365],k=X.kind(c),g=k==='mile'?[1.3,.7,.16]:k==='today'?[1.2,1.15,1.05]:k==='future'?[.05,.06,.055]:dayColor(c).map(v=>v*5);
  cell[i*3]=c.col-13;cell[i*3+1]=c.row;cell[i*3+2]=c.d/364;ccol[i*3]=g[0];ccol[i*3+1]=g[1];ccol[i*3+2]=g[2]}
let bFrom,bTo,cur=tree;
const vPoint=vao(function(){attr(0,tree,3);bFrom=attr(1,tree,3,0,gl.DYNAMIC_DRAW);bTo=attr(2,tree,3,0,gl.DYNAMIC_DRAW);attr(3,seed,4);attr(4,pcol,4);attr(5,cell,3);attr(6,ccol,3)});
const NS=small?1500:3200,vSnow=vao(function(){const a=new Float32Array(NS*4);for(let i=0;i<a.length;i++)a[i]=rnd();attr(0,a,4)});
const RAYS=150,LAG=7,NF=8*RAYS*LAG,vFire=vao(function(){const d=new Float32Array(NF*4),b=new Float32Array(NF*2);let k=0;
  for(let i=0;i<8;i++)for(let r=0;r<RAYS;r++){const u=rnd()*2-1,a=rnd()*TAU,q=Math.sqrt(1-u*u),sp=.62+rnd()*.2;for(let l=0;l<LAG;l++){d.set([Math.cos(a)*q,u,Math.sin(a)*q,sp],k*4);b.set([i,l],k*2);k++}}
  attr(0,d,4);attr(1,b,2)});
const QUAD=new Float32Array([-1,-1,1,-1,-1,1,1,1]),vQuad=vao(function(){attr(0,QUAD,2)}),vNone=vao(function(){});
/* one brick, in cell units: rounded outline, bevelled front, straight walls */
const BRICKZ=.27;let BRICKN=0;
const vTile=vao(function(){
  const o=[],R=.13,A=.42,Z=BRICKZ,K=.06,pos=[],nor=[];
  for(let q=0;q<4;q++)for(let k=0;k<=3;k++){const a=q*Math.PI/2+k/3*Math.PI/2,sx=[1,-1,-1,1][q],sy=[1,1,-1,-1][q];o.push([sx*(A-R),sy*(A-R),Math.cos(a),Math.sin(a)])}
  const pt=(p,r,z)=>[p[0]+p[2]*r,p[1]+p[3]*r,z],tri=(a,b,c,na,nb,nc)=>{pos.push(...a,...b,...c);nor.push(...na,...nb,...nc)},F1=[0,0,1];
  for(let i=0;i<o.length;i++){const p=o[i],q=o[(i+1)%o.length],np=[p[2],p[3],0],nq=[q[2],q[3],0];
    const a=pt(p,R-K,Z),b=pt(q,R-K,Z),c=pt(p,R,Z-K),d=pt(q,R,Z-K),e=pt(p,R,-Z),f=pt(q,R,-Z);
    tri([0,0,Z],a,b,F1,F1,F1);tri(a,c,d,F1,np,nq);tri(a,d,b,F1,nq,F1);tri(c,e,f,np,np,nq);tri(c,f,d,np,nq,nq);tri([0,0,-Z],f,e,[0,0,-1],[0,0,-1],[0,0,-1])}
  BRICKN=pos.length/3;attr(0,new Float32Array(pos),3);attr(1,new Float32Array(nor),3);
  const t=new Float32Array(365*4),c=new Float32Array(365*4);
  /* solid bricks first, empty glass ones last, so the glass blends over what is behind it */
  X.CELLS.slice().sort((a,b)=>(X.kind(a)==='future')-(X.kind(b)==='future')).forEach(function(q,i){t.set([q.col-13,q.row,q.d,TK[X.kind(q)]],i*4);c.set(dayColor(q).concat(q.d===X.DEC25?1:0),i*4)});attr(2,t,4,1);attr(3,c,4,1)});
const vStar=vao(function(){const p=[],n=[],v=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.46:1;v.push([Math.cos(a)*r,Math.sin(a)*r,0])}
  for(let sgn=1;sgn>=-1;sgn-=2)for(let i=0;i<10;i++){const a=v[i],b=v[(i+1)%10],c=[0,0,.36*sgn],T=sgn>0?[a,b,c]:[b,a,c];
    const u=[T[1][0]-T[0][0],T[1][1]-T[0][1],T[1][2]-T[0][2]],w=[T[2][0]-T[0][0],T[2][1]-T[0][1],T[2][2]-T[0][2]],m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(m[0],m[1],m[2]);
    T.forEach(function(q){p.push(q[0],q[1],q[2]);n.push(m[0]/l,m[1]/l,m[2]/l)})}
  attr(0,new Float32Array(p),3);attr(1,new Float32Array(n),3)});

/* ---------- other things the same lights can become ---------- */
const FONT='"Noto Sans SC","PingFang SC","Microsoft YaHei","Inter",sans-serif';
/* lines of text -> points. Fits the lines into the width and height available. */
function textShape(lines,maxW,maxH){
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),px=150;c.width=1400;c.height=Math.round(px*1.25*lines.length+20);
  const fs=lines.map(function(l){x.font='900 '+px+'px '+FONT;const w=x.measureText(l.t).width*(l.k||1);return px*(l.k||1)*Math.min(1,1340/w)});
  x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';let y=10;const pts=[],rim=[];
  lines.forEach(function(l,i){const lh=fs[i]*1.22;x.font='900 '+fs[i]+'px '+FONT;x.fillText(l.t,700,y+lh/2);y+=lh});
  const im=x.getImageData(0,0,c.width,c.height).data,on=(i,j)=>im[(j*c.width+i)*4+3]>120;let x0=1e9,x1=0,y0=1e9,y1=0,li=0,end=10+fs[0]*1.22;
  /* big lines are drawn by their outline, small ones by the middle of each stroke */
  for(let j=0;j<c.height;j+=2){if(j>end&&li<lines.length-1){li++;end+=fs[li]*1.22}const sm=(lines[li].k||1)<1;
    for(let i=0;i<c.width;i+=2)if(on(i,j)){const e=2,inside=on(i-e,j)&&on(i+e,j)&&on(i,j-e)&&on(i,j+e);pts.push(i,j,sm?.15:1);if(inside===sm)rim.push(i,j,sm?.15:1);if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}}
  const out=new Float32Array(N*3);if(!pts.length){out.set(tree);return out}
  const sc=Math.min(maxW/(x1-x0+1),maxH/(y1-y0+1)),r=rng(9),cx=(x0+x1)/2,cy=(y0+y1)/2,D=Math.min(.07,(y1-y0)*sc*.055);
  /* the brighter lights draw the outline, on the front and the back of a solid letter; the dim ones fill it in */
  for(let i=0;i<N;i++){const e=seed[i*4+2]>.42&&rim.length,a=e?rim:pts,k=Math.floor(r()*a.length/3)*3,f=r(),d=D*a[k+2];out[i*3]=(a[k]+r()*2-cx)*sc;out[i*3+1]=-(a[k+1]+r()*2-cy)*sc;out[i*3+2]=e?(f<.62?d:f<.88?-d:(r()*2-1)*d):d*(r()*2-1)}
  return out;
}
function flakeShape(){
  const seg=[],r=rng(66);const add=(a,b,w)=>seg.push([a,b,w,Math.hypot(b[0]-a[0],b[1]-a[1])]);
  for(let k=0;k<6;k++){const a=Math.PI/2+k*Math.PI/3,d=[Math.cos(a),Math.sin(a)],at=(t,off)=>[d[0]*t-d[1]*off,d[1]*t+d[0]*off];
    add([0,0],at(.98,0),1.15);
    [[.26,.13],[.42,.25],[.6,.3],[.76,.19],[.88,.1]].forEach(function(b){for(let s=-1;s<=1;s+=2){add(at(b[0],0),at(b[0]+b[1]*.62,s*b[1]),.85);
      if(b[1]>.2)add(at(b[0]+b[1]*.34,s*b[1]*.55),at(b[0]+b[1]*.34+.1,s*b[1]*.55),.6)}});
    const e=[Math.cos(a+Math.PI/3),Math.sin(a+Math.PI/3)];add([d[0]*.18,d[1]*.18],[e[0]*.18,e[1]*.18],.9)}
  const tot=seg.reduce((s,q)=>s+q[3]*q[2],0),out=new Float32Array(N*3);
  for(let i=0;i<N;i++){let u=r()*tot,k=0;while(u>seg[k][3]*seg[k][2]){u-=seg[k][3]*seg[k][2];k++}
    const q=seg[k],t=r(),w=(r()+r()-1)*.017*q[2];const dx=(q[1][0]-q[0][0])/q[3],dy=(q[1][1]-q[0][1])/q[3];
    out[i*3]=q[0][0]+(q[1][0]-q[0][0])*t-dy*w;out[i*3+1]=q[0][1]+(q[1][1]-q[0][1])*t+dx*w;out[i*3+2]=(r()-.5)*.05}
  return out;
}
/* a snow globe: shell, base, and the tree itself, tiny, inside */
function globeShape(){
  const r=rng(77),out=new Float32Array(N*3),R=.82;
  for(let i=0;i<N;i++){const o=i*3,q=r();
    if(q<.42){const s=.52;let k=i;if(tree[k*3+1]<-1.05)k=(i*7+3)%N;out[o]=tree[k*3]*s;out[o+1]=tree[k*3+1]*s-.02;out[o+2]=tree[k*3+2]*s}
    else if(q<.74){const u=r()*1.86-.86,a=r()*TAU,k=Math.sqrt(1-u*u),l=r()<.5?Math.round(a/TAU*18)/18*TAU:a;out[o]=Math.cos(l)*k*R;out[o+1]=.12+u*R;out[o+2]=Math.sin(l)*k*R}
    else if(q<.84){const a=r()*TAU,k=Math.sqrt(r())*.62;out[o]=Math.cos(a)*k;out[o+1]=-.55-.04*k+r()*.03;out[o+2]=Math.sin(a)*k}
    else{const a=r()*TAU,lv=Math.floor(r()*5)/4,k=.5+lv*.16;out[o]=Math.cos(a)*k;out[o+1]=-.6-lv*.24;out[o+2]=Math.sin(a)*k}
  }
  return out;
}
const SHAPES=[{n:'圣诞树',k:0},{n:'雪花',k:1},{n:'2026',k:1},{n:'水晶球',k:.55},{n:'祝福',k:1}];

/* ================= state ================= */
let W=1,H=1,CW=1,CH=1,DPR=1,q=1,fbo=null,mips=[];
const S={intro:reduce?1:0,introT:-1,morph:1,kFrom:0,kTo:0,shape:0,yaw:.5,vy:.0,drag:null,p:0,dive:0,grid:0,tiles:0,bokeh:0,mode:'scene',covered:false,storm:0,stormT:0,flash:0,aur:0,aurT:0,wave:-1,pick:-1,name:null,
  textA:1,starA:1,tx:0,ty:0,turn:0,vturn:0,mx:0,my:0,cx:0,cy:0,fall:0,wind:0,finale:0,final:0};
let D0=5.9,visH=3.16,visW=5,fitW=0,phone=false,TILE=[0,0,.07];
const F=1/Math.tan(15*Math.PI/180);
const trail=[];for(let i=0;i<6;i++)trail.push([9,9,0]);
const notes=[[0,0],[0,0],[0,0],[0,0]];let noteI=0;
const meteors=[],bursts=[];for(let i=0;i<8;i++)bursts.push({x:0,y:0,z:0,t:-1,c:[1,1,1]});
const hover={col:99,row:99,a:0,on:false};
let cam={eye:[0,0,6],yaw:0,pitch:0};

/* ---------- the giant characters behind the tree ---------- */
const tTex=gl.createTexture(),tBev=gl.createTexture();let words='';
/* the glyphs at half size, blurred a little: the slope of this is a smooth rounded edge on every stroke */
function edges(px,w,h){
  const n=w*h;let f=new Float32Array(n),g=new Float32Array(n);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*2*w*2+i*2)*4;f[j*w+i]=(px[o]+px[o+4]+px[o+w*8]+px[o+w*8+4])/4}
  const blur=function(a,b,st,len,step,cnt){for(let c=0;c<cnt;c++){const o=c*step;let s=a[o]*3+a[o+st]+a[o+2*st];for(let q=0;q<len;q++){b[o+q*st]=s/5;s+=a[o+Math.min(len-1,q+3)*st]-a[o+Math.max(0,q-2)*st]}}};
  for(let k=0;k<3;k++){blur(f,g,1,w,w,h);blur(g,f,w,h,1,w)}
  return Uint8Array.from(f,v=>v+.5);
}
/* two halves, one each side of the tree. Four characters fill two each; two English words share one letter size,
   each centred in its own half: beside the tree on wide screens, stacked above it on phones */
const LATIN='"Roboto Flex","Inter","Helvetica Neue",Arial,sans-serif',latin=()=>/^[a-z0-9 ]+$/i.test(words);
let wordsFor=null;
function setWords(w){
  words=w;wordsFor=phone;const c=document.createElement('canvas');c.width=2048;c.height=560;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,2048,560);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='center';
  if(latin()){const p=w.split(' '),f=n=>'800 extra-condensed '+n+'px '+LATIN;if('letterSpacing' in x)x.letterSpacing='.03em';x.font=f(200);const n=Math.min(400,200*992/Math.max(...p.map(t=>x.measureText(t).width)));x.font=f(n);x.textBaseline='alphabetic';
    p.forEach(function(t,i){x.textAlign='center';x.fillText(t,512+i*1024+(phone||i?0:(992-x.measureText(t).width)*.22),280+n*.355)})}
  else{x.font='900 480px '+FONT;for(let i=0;i<4;i++)x.fillText(w[i],256+i*512,292)}
  gl.bindTexture(gl.TEXTURE_2D,tTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const b=edges(x.getImageData(0,0,2048,560).data,1024,280);gl.bindTexture(gl.TEXTURE_2D,tBev);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1024,280,0,gl.RED,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
}

/* ================= size ================= */
function target(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  if(HDR)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t:t,f:f,w:w,h:h}}
let msaa=null;
function multi(w,h){const f=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),fmt=HDR?gl.RGBA16F:gl.RGBA8,ok=gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES),n=ok&&ok.length?Math.min(4,ok[0]):0;
  gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,fmt,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);return{f:f,c:c,d:d}}
function freeMulti(){if(msaa){gl.deleteFramebuffer(msaa.f);gl.deleteRenderbuffer(msaa.c);gl.deleteRenderbuffer(msaa.d);msaa=null}}
function free(b){if(b){gl.deleteTexture(b.t);gl.deleteFramebuffer(b.f)}}
function resize(){
  /* the canvas's own size in css pixels: not the window's, which adds a scrollbar and, on phones, drops the url bar */
  const w=CW=cv.clientWidth||innerWidth,h=CH=cv.clientHeight||innerHeight,cap=small?1.5e6:2.4e6;
  DPR=Math.min(window.devicePixelRatio||1,2,Math.sqrt(cap/(w*h)))*q;
  const nw=Math.max(2,Math.round(w*DPR)),nh=Math.max(2,Math.round(h*DPR));if(nw===W&&nh===H&&fbo)return;W=nw;H=nh;
  cv.width=W;cv.height=H;free(fbo);freeMulti();mips.forEach(free);mips=[];fbo=target(W,H);
  let a=W,b=H;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);mips.push(target(a,b))}
  const asp=W/H;phone=asp<.8;if(words&&wordsFor!==null&&wordsFor!==phone)setWords(words);D0=5.9;visH=2*D0/F;visW=visH*asp;
  if(visW<1.78){D0*=1.78/visW;visH=2*D0/F;visW=visH*asp}
  if(phone){const pt=Math.min(visW*.9/27,visH*.56/34);TILE=[0,visH*.5-visH*.385,pt]}
  else{const pt=visH*.82/34;TILE=[Math.min(visW*.22,visW*.5-14.5*pt),visH*.41-1.9*pt,pt]}
  /* a name or a shape is fitted to the screen it was made for: fit it again (not when only the resolution changed) */
  if(words&&Math.abs(visW-fitW)>.02){fitW=visW;const d=S.name?nameShape(S.name):S.shape>0&&S.kTo>0?shapeData(S.shape):null;if(d){cur=d;upload(bTo,d)}}
}
function shapeData(i){
  if(i===1)return flakeShape();if(i===2)return textShape([{t:'2026'}],Math.min(2.9,visW*.84),1.3);if(i===3)return globeShape();
  if(i===4)return phone?textShape([{t:'Merry'},{t:'Christmas'}],visW*.86,1.5):textShape([{t:'Merry'},{t:'Christmas'}],Math.min(3,visW*.84),1.5);return tree}
function upload(b,d){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW)}
function morphTo(data,k){upload(bFrom,cur);upload(bTo,data);S.kFrom=S.kTo;S.kTo=k;cur=data;S.morph=reduce?1:0;wake()}

/* ================= public actions ================= */
function next(){S.name=null;S.shape=(S.shape+1)%SHAPES.length;const s=SHAPES[S.shape];morphTo(shapeData(S.shape),s.k);if(S.shape===0)X.find('shapes');X.say('光点变成了'+s.n);return SHAPES[(S.shape+1)%SHAPES.length].n}
function toTree(){if(S.kTo===0&&!S.name)return;S.name=null;S.shape=0;morphTo(tree,0)}
/* a long name on a phone takes two lines: Chinese, Japanese and Korean break anywhere, everything else only at a space */
const CJK=/^[\p{scx=Han}\p{scx=Hira}\p{scx=Kana}\p{scx=Hang}]+$/u;
function nameLines(name){const l=[...name];if(!phone||l.length<6)return[name];const m=Math.ceil(l.length/2);if(CJK.test(name))return[l.slice(0,m).join(''),l.slice(m).join('')];
  let at=-1;l.forEach((c,i)=>{if(/\s/.test(c)&&i&&i<l.length-1&&(at<0||Math.abs(i-m)<Math.abs(at-m)))at=i});return at<0?[name]:[l.slice(0,at).join('').trim(),l.slice(at+1).join('').trim()]}
function nameShape(name){const r=nameLines(name),two=r.length>1;return textShape(r.map(t=>({t:t})).concat({t:'Merry Christmas',k:two||[...name].length<5?.27:.4}),Math.min(3.5,visW*.84),two?1.7:1.55)}
function spell(name){S.name=name;S.shape=-1;morphTo(nameShape(name),1)}
function meteor(n){for(let i=0;i<n;i++)meteors.push({x:-.2+Math.random()*1.5,y:.65+Math.random()*.7,a:Math.PI+.42+Math.random()*.16,t:-i*(.16+Math.random()*.12),l:.5+Math.random()*.6,v:1.5+Math.random()*.9});wake()}
const PAL=[[1.7,.75,.2],[1.6,.14,.16],[1.3,1.05,.7],[.2,1.1,.55]];
function burst(x,y,c){const b=bursts.reduce((a,o)=>o.t<0||o.t>a.t?(a.t<0?a:o):a,bursts[0]);b.x=x;b.y=y;b.z=-.3+Math.random()*.8;b.t=0;b.c=c||PAL[Math.floor(Math.random()*PAL.length)];wake()}
let fireLeft=0,fireAt=0;
function fireworks(n){if(reduce){S.flash=.6;wake();return}fireLeft=n;fireAt=0;wake()}
function blizzard(){if(S.storm>0||reduce)return;S.stormT=5.2;X.find('blizzard');X.say('暴风雪');wake()}
function wave(d){const c=X.CELLS[d];S.wave=0;S.waveO=[c.col-13,c.row];wake()}
function aurora(s){S.aurT=s;wake()}

/* ================= camera ================= */
function look(eye,at){const dx=at[0]-eye[0],dz=at[2]-eye[2],yaw=Math.atan(dx/dz),z2=Math.sin(yaw)*dx+Math.cos(yaw)*dz;return{eye:eye,yaw:yaw,pitch:Math.atan((at[1]-eye[1])/z2)}}
/* screen point (css px) -> world point on the plane z */
function unproject(px,py,z){
  const nx=(px/CW*2-1)*W/H/F,ny=(1-py/CH*2)/F,cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw);
  let y=cp*ny+sp*-1,dz=-sp*ny+cp*-1,x=nx;const X2=cy*x+sy*dz,Z2=-sy*x+cy*dz;const t=(z-cam.eye[2])/Z2;return[cam.eye[0]+X2*t,cam.eye[1]+y*t]}
function project(x,y,z){let a=x-cam.eye[0],b=y-cam.eye[1],c=z-cam.eye[2];const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  const a2=cy*a-sy*c,c2=sy*a+cy*c,b2=cp*b-sp*c2,c3=sp*b+cp*c2;return[(a2*F*H/W/-c3*.5+.5)*CW,(.5-b2*F/-c3*.5)*CH]}

/* the brick wall turns about this point */
const pivot=()=>[TILE[0],TILE[1]-14.5*TILE[2],0],floorY=()=>TILE[1]-30.6*TILE[2];
function tilt(p){const c=pivot();let x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2],a=Math.cos(S.ty),b=Math.sin(S.ty);[y,z]=[a*y-b*z,b*y+a*z];a=Math.cos(S.tx);b=Math.sin(S.tx);[x,z]=[a*x+b*z,a*z-b*x];return[x+c[0],y+c[1],z+c[2]]}
function untilt(x,y,z){let a=Math.cos(S.tx),b=Math.sin(S.tx);[x,z]=[a*x-b*z,a*z+b*x];a=Math.cos(S.ty);b=Math.sin(S.ty);[y,z]=[a*y+b*z,a*z-b*y];return[x,y,z]}
/* screen point -> position on the wall's front face, in its own turned space */
function onWall(px,py){const c=pivot(),e=untilt(cam.eye[0]-c[0],cam.eye[1]-c[1],cam.eye[2]-c[2]),w=unproject(px,py,0),q=untilt(w[0]-c[0],w[1]-c[1],-c[2]),f=TILE[2]*BRICKZ,t=(f-e[2])/(q[2]-e[2]);
  return[e[0]+(q[0]-e[0])*t+c[0],e[1]+(q[1]-e[1])*t+c[1]]}

/* ================= frame ================= */
let T=0,last=0,raf=0,sum=0,prevAvg=0,steady=false,frames=0;
function starPos(){ /* where the star sits in each state */
  const g=S.grid,a=[0,1.09,0,.125],b=tilt([TILE[0],TILE[1]+TILE[2]*2,0]).concat(TILE[2]*1.3),e=smooth(0,1,g);
  const fs=S.final?.72:1,o=[a[0],a[1]*fs+(S.final?-.32:0),0,a[3]*fs];
  return[mix(o[0],b[0],e),mix(o[1],b[1],e)+Math.sin(Math.PI*e)*.3,Math.sin(Math.PI*e)*.6+b[2]*e,mix(o[3],b[3],e)]}
function update(dt){
  T+=reduce?0:dt;
  if(S.introT>=0&&S.intro<1){S.introT+=dt;S.intro=clamp((S.introT-.95)/2.5,0,1);if(S.introT>3.1&&!S.lit){S.lit=1;S.flash=1.1;X.emit('lit')}}
  if(S.morph<1)S.morph=Math.min(1,S.morph+dt/2.1);
  S.flash*=Math.exp(-dt*2.6);if(S.flash<.004)S.flash=0;
  S.stormT=Math.max(0,S.stormT-dt);S.storm+=((S.stormT>1.2?1:0)-S.storm)*(1-Math.exp(-dt*(S.stormT>1.2?2.2:1.5)));if(S.stormT<=0&&S.storm<.01)S.storm=0;
  S.aurT=Math.max(0,S.aurT-dt);S.aur+=((S.aurT>0?1:0)-S.aur)*(1-Math.exp(-dt*.8));if(S.aurT<=0&&S.aur<.004)S.aur=0;
  if(S.wave>=0){S.wave+=dt;if(S.wave>3.2)S.wave=-1}
  const wantText=(S.kTo===0?1:0)*(1-smooth(.02,.16,S.p))*(S.final?0:1);S.textA=reduce?wantText:S.textA+(wantText-S.textA)*(1-Math.exp(-dt*4));
  const wantStar=(S.kTo===0||S.grid>.3)?1:0;S.starA=reduce?wantStar:S.starA+(wantStar-S.starA)*(1-Math.exp(-dt*4));
  /* turning: the tree keeps rotating, flat shapes come round to face you */
  if(!S.drag){
    const idle=reduce?0:.22;
    if(S.kTo===1){const t=Math.round(S.yaw/TAU)*TAU+Math.sin(T*.5)*.26;S.vy+=((t-S.yaw)*3.2-S.vy)*(1-Math.exp(-dt*4))}
    else S.vy+=(idle-S.vy)*(1-Math.exp(-dt*1.1));
    S.yaw+=S.vy*dt;
  }
  if(reduce&&S.kTo===1&&!S.drag)S.yaw=0;
  S.cx+=(S.mx-S.cx)*(1-Math.exp(-dt*3));S.cy+=(S.my-S.cy)*(1-Math.exp(-dt*3));
  { /* wall: follows the pointer, can be turned by dragging, springs back */
    const on=smooth(.5,1,S.tiles)*(1-S.bokeh);if(!(S.drag&&S.drag.wall)){S.vturn+=(-S.turn*26-S.vturn*5.2)*dt;S.turn+=S.vturn*dt}
    const sway=reduce?0:Math.sin(T*.45)*.05;S.tx=((phone?.16:.30)+S.cx*.25+sway+S.turn)*on;S.ty=(.07+S.cy*.14)*on}
  S.fall+=dt*(.052+S.storm*.5);S.wind+=dt*(.006+S.storm*.75);
  trail.forEach(t=>{t[2]*=Math.exp(-dt*2.4)});notes.forEach(n=>{n[1]*=Math.exp(-dt*2.8);n[0]+=dt*.12});
  hover.a+=((hover.on?1:0)-hover.a)*(1-Math.exp(-dt*9));
  for(let i=meteors.length-1;i>=0;i--){const m=meteors[i];m.t+=dt;if(m.t>1.5)meteors.splice(i,1)}
  bursts.forEach(b=>{if(b.t>=0){b.t+=dt;if(b.t>3.2)b.t=-1}});
  if(fireLeft>0){fireAt-=dt;if(fireAt<=0){fireLeft--;fireAt=.22+Math.random()*.34;burst((Math.random()-.5)*visW*.72,.25+Math.random()*visH*.32);X.sound.ping(Math.floor(Math.random()*11))}}
  /* camera */
  const d=S.dive,k=S.final;const dd=1-Math.pow(1-d,1.6);let dist=mix(D0,phone?1.12:.98,dd)*(k?1.12:1),ey=mix(.02,-.66,d),ly=mix(phone?-.02:-.12,.06,d);
  if(S.grid>0||S.mode==='recap'){const g=smooth(0,.8,Math.max(S.grid,S.mode==='recap'?1:0));dist=mix(dist,D0,g);ey=mix(ey,0,g);ly=mix(ly,0,g)}
  if(k){ey=0;ly=0}
  const want=phone&&latin()?.33:0;S.up=S.up===undefined||reduce?want:S.up+(want-S.up)*(1-Math.exp(-dt*3));if(!k&&S.mode!=='recap'){const up=S.up*(1-d)*(1-S.grid);ey+=up;ly+=up}   /* room above the star for the two stacked words */
  cam=look([S.cx*.74*(1-d*.6)*(1-S.grid*.6),ey-S.cy*.30*(1-d*.6)*(1-S.grid*.5),dist],[0,ly,0]);
}
function common(p){gl.useProgram(p.p);const u=p.u;if(u.uEye)gl.uniform3fv(u.uEye,cam.eye);if(u.uCam)gl.uniform2f(u.uCam,cam.yaw,cam.pitch);if(u.uF)gl.uniform1f(u.uF,F);if(u.uRes)gl.uniform2f(u.uRes,W,H);if(u.uT)gl.uniform1f(u.uT,T);
  if(u.uFocus){gl.uniform1f(u.uFocus,mix(mix(D0,1.02,1-Math.pow(1-S.dive,1.6)),D0,smooth(0,.6,S.grid)));gl.uniform1f(u.uAper,mix(mix(.0065,.02,S.dive),S.bokeh>0?.03:.004,Math.max(S.grid*(1-S.bokeh),S.bokeh)))}return u}
function render(){
  const fin=S.final,mirror=!S.bokeh&&S.grid<.6&&S.mode!=='recap',fadeFloor=1-S.dive;
  let u;gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);
  if(S.tiles>0&&S.bokeh<1){ /* the bricks get their own multisampled buffer with depth, then everything else is added on top */
    if(!msaa)msaa=multi(W,H);
    gl.bindFramebuffer(gl.FRAMEBUFFER,msaa.f);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    u=common(P.tile);gl.bindVertexArray(vTile);const st=starPos();
    gl.uniform3fv(u.uTile,TILE);gl.uniform3fv(u.uPiv,pivot());gl.uniform2f(u.uTilt,S.tx,S.ty);gl.uniform1f(u.uOn,S.tiles);gl.uniform1f(u.uOff,S.bokeh);gl.uniform1f(u.uWave,S.wave<0?0:S.wave);gl.uniform2fv(u.uWaveO,S.waveO||[0,0]);gl.uniform1f(u.uPick,S.pick);gl.uniform3f(u.uHover,hover.col,hover.row,hover.a);
    gl.uniform3f(u.uStar,st[0],st[1],st[2]+.1);const pt=ptr.in?unproject(ptr.x,ptr.y,.32):[9,9];gl.uniform3f(u.uPt,pt[0],pt[1],.32);gl.uniform1f(u.uFloor,floorY());
    gl.uniform1f(u.uMirror,1);gl.cullFace(gl.FRONT);gl.drawArraysInstanced(gl.TRIANGLES,0,BRICKN,365);gl.cullFace(gl.BACK);gl.uniform1f(u.uMirror,0);
    gl.drawArraysInstanced(gl.TRIANGLES,0,BRICKN,365);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msaa.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbo.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo.f);
  }else{gl.bindFramebuffer(gl.FRAMEBUFFER,fbo.f);gl.clear(gl.COLOR_BUFFER_BIT)}
  gl.blendFunc(gl.ONE,gl.ONE);
  /* characters */
  if(S.textA>.004&&words&&S.p<.16){u=common(P.text);gl.bindVertexArray(vQuad);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tTex);gl.uniform1i(u.uTex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tBev);gl.uniform1i(u.uBev,1);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u.uZ,-.42);gl.uniform1f(u.uA,S.textA*(1-smooth(.02,.16,S.p)));
    gl.uniform1f(u.uLit,smooth(.35,1,S.intro)*(1+S.flash*1.1)+notes.reduce((a,n)=>a+n[1]*.25,0));
    const vw=visW*(1+.5/D0),gap=phone?.12:Math.min(.47,vw*.1),eng=latin(),half=eng&&!phone?Math.min(vw*.5*.955-Math.min(.38,vw*.09),2.3):Math.min((vw*.5*.955-gap),1.98),hh=half*560/1024/2,cy=phone?.86:.31;
    const en=latin(),stack=en&&phone;gl.uniform1f(u.uDeep,en?(phone?.08:.12):phone?.16:.24);gl.uniform1f(u.uFree,stack?1:0);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(let k=0;k<2;k++){if(stack){const w=visW*.42;gl.uniform4f(u.uRect,0,k?1.42:1.42+w*.47,w,w*560/1024)}else gl.uniform4f(u.uRect,(k?1:-1)*((eng?Math.min(.38,vw*.09):gap)+half/2),eng?.40:cy,half/2,hh);gl.uniform2f(u.uHalf,k*.5,.5);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,LAYERS)}
    gl.blendFunc(gl.ONE,gl.ONE)}
  /* lights, first mirrored in the floor, then themselves */
  if(!(S.grid>=1&&S.tiles>=1&&S.bokeh<=0)){
    u=common(P.point);gl.bindVertexArray(vPoint);
    gl.uniform1f(u.uYaw,S.yaw+S.dive*2.3);gl.uniform1f(u.uMorph,S.morph);gl.uniform1f(u.uIntro,S.intro);gl.uniform1f(u.uGrid,S.grid);gl.uniform1f(u.uTiles,S.tiles);gl.uniform1f(u.uBokeh,S.bokeh);gl.uniform1f(u.uStorm,S.storm);
    gl.uniform1f(u.uPx,(small?52:120)/N);gl.uniform2f(u.uKinds,S.kFrom,S.kTo);gl.uniform3fv(u.uTile,TILE);gl.uniform1f(u.uScale,fin?.72:1);gl.uniform3f(u.uShift,0,fin?mix(-.32,-.12,S.kTo===1?smooth(0,1,S.morph):S.kFrom===1?1-smooth(0,1,S.morph):0):(S.kTo===1?.06*smooth(0,1,S.morph):0),0);
    gl.uniform3fv(u.uTrail,new Float32Array(trail.flat()));gl.uniform2fv(u.uNote,new Float32Array(notes.flat()));
    if(mirror&&fadeFloor>.05){gl.uniform1f(u.uPocket,0);gl.uniform1f(u.uMirror,1);gl.drawArrays(gl.POINTS,0,Math.floor(N*.55))}
    gl.uniform1f(u.uMirror,0);gl.uniform1f(u.uPocket,S.dive*smooth(.12,.22,S.p)*(1-smooth(.34,.42,S.p)));gl.drawArrays(gl.POINTS,0,N);
  }
  /* star */
  const st=starPos(),up=smooth(.86,1,S.intro),sa=S.starA*up*(1-S.bokeh)*(1-S.storm*.6);
  if(sa>.01){const sp=1+.35*S.flash;
    u=common(P.star);gl.bindVertexArray(vStar);gl.enable(gl.CULL_FACE);gl.uniform4f(u.uS,st[0],st[1],st[2],st[3]*mix(.2,1,up)*sp*S.starA);gl.uniform1f(u.uR,Math.sin(T*.7)*.7+S.cx*.3);gl.uniform1f(u.uA,sa);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.uMirror,0);gl.drawArrays(gl.TRIANGLES,0,60);gl.disable(gl.CULL_FACE);gl.blendFunc(gl.ONE,gl.ONE);
    const g=st[3]*7.5*(1+S.flash*1.2);u=common(P.glow);gl.bindVertexArray(vQuad);gl.uniform4f(u.uRect,st[0],st[1],g,g);gl.uniform1f(u.uZ,st[2]+.02);gl.uniform1f(u.uMirror,0);gl.uniform1f(u.uA,sa*(1+S.flash));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  /* the first spark */
  if(S.introT>=0&&S.introT<1.5){const t=S.introT,k=clamp(t/.95,0,1),e=k*k,y=mix(visH*.62,-1.1,e),x=Math.sin((1-e)*2.6)*.5*(1-e),f=t<.95?1:Math.exp(-(t-.95)*7),g=.34+(t>.95?(t-.95)*1.4:0);
    u=common(P.glow);gl.bindVertexArray(vQuad);gl.uniform4f(u.uRect,x,y,g,g);gl.uniform1f(u.uZ,0);gl.uniform1f(u.uMirror,0);gl.uniform1f(u.uA,1.6*f);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  /* snow */
  u=common(P.snow);gl.bindVertexArray(vSnow);gl.uniform1f(u.uFall,S.fall);gl.uniform1f(u.uWind,S.wind);gl.uniform1f(u.uAmt,(small?.3:.26)*(1-S.dive*.75)*(1-S.bokeh*.72)*smooth(.2,1,S.intro)+S.storm);gl.drawArrays(gl.POINTS,0,NS);
  if(meteors.length){u=common(P.meteor);gl.bindVertexArray(vQuad);meteors.forEach(function(m){if(m.t<0)return;const d=m.t*m.v,f=smooth(0,.12,m.t)*(1-smooth(.7,1.5,m.t));
    gl.uniform4f(u.uM,m.x+Math.cos(m.a)*d*H/W,m.y+Math.sin(m.a)*d,m.a,f*1.5);gl.uniform2f(u.uL,m.l,.012);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)})}
  if(bursts.some(b=>b.t>=0)){u=common(P.fire);gl.bindVertexArray(vFire);gl.uniform4fv(u.uB,new Float32Array(bursts.flatMap(b=>[b.x,b.y,b.z,b.t])));gl.uniform3fv(u.uBC,new Float32Array(bursts.flatMap(b=>b.c)));gl.drawArrays(gl.POINTS,0,NF)}
  gl.disable(gl.BLEND);
  /* bloom: down six levels, back up */
  gl.bindVertexArray(vNone);u=common(P.down);gl.uniform1i(u.uTex,0);gl.activeTexture(gl.TEXTURE0);let src=fbo;
  mips.forEach(function(m,i){gl.bindFramebuffer(gl.FRAMEBUFFER,m.f);gl.viewport(0,0,m.w,m.h);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform2f(u.uPxl,.5/src.w*1.6,.5/src.h*1.6);gl.uniform1f(u.uFirst,i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);src=m});
  u=common(P.up);gl.uniform1i(u.uTex,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=mips.length-1;i>0;i--){const a=mips[i],b=mips[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform2f(u.uPxl,1/a.w,1/a.h);gl.uniform1f(u.uK,.82);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.disable(gl.BLEND);
  /* composite */
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);u=common(P.out);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fbo.t);gl.uniform1i(u.uTex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mips[0].t);gl.uniform1i(u.uBloom,1);gl.activeTexture(gl.TEXTURE0);
  const fl=project(0,-1.14,0),ax=[(fl[0]/CW-.5)*W/H,.5-fl[1]/CH+.36];
  gl.uniform2f(u.uAxis,ax[0],ax[1]);gl.uniform1f(u.uWarm,smooth(.05,1,S.intro)*Math.pow(1-S.grid,2)*(1-S.dive*.6)*(1-S.bokeh)*(fin?.6:1)*(phone?.5:1)*(1-.75*(S.kTo>0?smooth(0,1,S.morph):S.kFrom>0?1-smooth(0,1,S.morph):0))*(1+S.flash));
  gl.uniform1f(u.uRed,S.red||0);gl.uniform1f(u.uAur,S.aur);gl.uniform1f(u.uFlash,S.flash);{const q=project(TILE[0],floorY(),0);gl.uniform3f(u.uPool,(q[0]/CW-.5)*W/H,.5-q[1]/CH,smooth(.35,1,S.tiles)*(1-S.bokeh))}gl.uniform1f(u.uGlow,mix(.62,.26,smooth(0,.6,S.tiles)*(1-S.bokeh)));gl.uniform1f(u.uDim,1-.42*S.dive);
  gl.drawArrays(gl.TRIANGLES,0,3);
}
function frame(now){
  raf=0;if(S.covered||!fbo)return;
  /* behind the recap everything is slow and out of focus: 30 redraws a second look the same, and the frosted cards above only re-blur when this changes */
  const calm=S.bokeh>=1;if(calm&&now-last<27){raf=requestAnimationFrame(frame);return}
  const ms=Math.max(0,now-last);last=now;const dt=Math.min(.05,ms/1000);/* the first frame's timestamp can be older than wake() */ update(dt);repick();render();
  /* if frames run long, lower the resolution a step instead of stuttering */
  if(ms<200&&!document.hidden&&!steady&&!calm){frames++;sum+=ms;if(frames>=50){const avg=sum/frames;frames=sum=0;
    if(q<1&&avg>prevAvg*.88){q=Math.min(1,q/.82);steady=true;resize()}      /* lowering it changed nothing, so the canvas is not what is slow: put it back and stop */
    else if(avg>25&&q>.5){prevAvg=avg;q=Math.max(.5,q*.82);resize()}else if(q<1)steady=true}}
  /* reduced motion: draw only while something the visitor started is still settling */
  const busy=S.morph<1||S.flash>0||S.aur>0||S.wave>=0||Math.abs((hover.on?1:0)-hover.a)>.01||Math.abs(S.turn)>.002||Math.abs(S.vturn)>.002||meteors.length||S.starA%1>.01&&S.starA<.99;
  if(!reduce||busy)raf=requestAnimationFrame(frame);
}
function wake(){if(!raf&&!S.covered&&fbo){last=performance.now();raf=requestAnimationFrame(frame)}}

/* ================= scroll ================= */
const sec=X.$('scene'),sticky=sec.querySelector('.sticky'),recap=X.$('recap'),gift=X.$('gift'),fin=X.$('finale');
function scroll(){
  const vh=innerHeight,r=sec.getBoundingClientRect(),span=sec.offsetHeight-vh;let p=S.p=span>0?clamp(-r.top/span,0,1):0;
  const rr=recap.getBoundingClientRect(),g=gift.getBoundingClientRect();
  const past=g.top<=0;S.covered=g.top<=0&&g.bottom>=vh;
  if(S.covered&&!S.wasCovered)toTree();S.wasCovered=S.covered;
  if(reduce)p=S.p=p<.5?0:1;
  S.dive=past?0:smooth(.03,.32,p)*(1-smooth(.38,.56,p));
  S.grid=past?0:smooth(.4,.66,p);S.tiles=past?0:clamp((p-.56)/.17,0,1);
  const rin=past?0:clamp((vh-rr.top)/(vh*.62),0,1);S.bokeh=rin;S.red=past?0:smooth(.25,1,rin);S.mode=past?'final':rin>=1?'recap':'scene';S.final=past?1:0;
  if(p>.02&&!past&&S.kTo>0)toTree();
  if(p>.05&&S.intro<1){S.intro=1;S.introT=9;S.lit=1}
  const st=sticky.style;st.setProperty('--o1',(1-clamp(p/.06,0,1)).toFixed(3));
  st.setProperty('--o2',(clamp((p-.13)/.07,0,1)*clamp((.4-p)/.07,0,1)).toFixed(3));st.setProperty('--o3',clamp((p-.66)/.08,0,1).toFixed(3));
  sticky.classList.toggle('past',p>.06);sticky.classList.toggle('tiles',p>.74);
  if(!onBricks()&&hover.on){over=null;tell(null)}
  wake();
}
/* ================= pointer ================= */
const ptr={x:0,y:0,in:false,lx:0,ly:0};let trailI=0;
addEventListener('pointermove',function(e){ptr.x=e.clientX;ptr.y=e.clientY;ptr.in=true;if(e.pointerType!=='touch'&&!reduce){S.mx=e.clientX/CW*2-1;S.my=e.clientY/CH*2-1}},{passive:true});
function stir(e){const d=Math.hypot(e.clientX-ptr.lx,e.clientY-ptr.ly);if(d<14)return;ptr.lx=e.clientX;ptr.ly=e.clientY;const w=unproject(e.clientX,e.clientY,.25);trail[trailI]=[w[0],w[1],clamp(d/60,.25,1)];trailI=(trailI+1)%6}
function onStar(e){const s=starPos(),p=project(s[0],s[1],s[2]);return S.starA>.5&&Math.hypot(p[0]-e.clientX,p[1]-e.clientY)<Math.max(26,CH*.045)}
function cellAt(x,y){const w=onWall(x,y),c=Math.round((w[0]-TILE[0])/TILE[2]),r=Math.round((TILE[1]-w[1])/TILE[2]);return{c:c,r:r,d:X.CELLS.find(q=>q.col-13===c&&q.row===r)}}
/* 'day' goes out only when the day under the pointer, or its place on screen, has changed */
let told=null;
function tell(v){if(!v){hover.on=false;if(told){told=null;X.emit('day',null)}return}
  if(told&&told.cell===v.cell&&Math.abs(told.x-v.x)+Math.abs(told.y-v.y)<.5)return;told=v;X.emit('day',v)}
function dayAt(p){const h=cellAt(p.x,p.y);if(!h.d){tell(null);return}
  hover.col=h.c;hover.row=h.r;hover.on=true;const q=tilt([TILE[0]+h.c*TILE[2],TILE[1]-(h.r-.72)*TILE[2],TILE[2]*.7]),s=project(q[0],q[1],q[2]);tell({cell:h.d,x:s[0],y:s[1]});return h.d}
const onBricks=()=>S.tiles>=1&&S.bokeh<.2;
/* the wall keeps easing after the pointer stops, so what is under it is looked up again on every frame */
let over=null;
function repick(){if(!over)return;if(!onBricks()){over=null;tell(null);return}const d=dayAt(over);over.el.style.cursor=d&&(X.MILE[d.d]&&X.MILE[d.d].url||d.d===X.DEC25)?'pointer':'grab';return d}
let lastDay=-1;
function drop(){const d=S.drag;S.drag=null;if(d){d.el.classList.remove('drag');d.el.style.cursor='';if(d.el.hasPointerCapture(d.id))d.el.releasePointerCapture(d.id);wake()}return d}
function press(el){
  el.addEventListener('pointerdown',function(e){if(e.button||!e.isPrimary||e.target!==el&&!e.target.classList.contains('through'))return;
    S.drag={el:el,id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,m:0,v:0,t:performance.now(),star:S.dive<.05&&onStar(e),wall:onBricks()};ptr.lx=e.clientX;ptr.ly=e.clientY;if(S.tiles<1)el.classList.add('drag')});
  el.addEventListener('pointermove',function(e){
    if(S.drag&&S.drag.id===e.pointerId){
      if(e.pointerType==='mouse'&&!e.buttons)drop(); /* let go somewhere that never told us */
      /* a real drag stays ours when it runs over the nav or out of the window; a vertical swipe still scrolls, the browser then cancels it */
      else if(Math.hypot(e.clientX-S.drag.x0,e.clientY-S.drag.y0)>4&&!el.hasPointerCapture(e.pointerId))try{el.setPointerCapture(e.pointerId)}catch(_){}}
    if(S.drag&&S.drag.wall){const dx=e.clientX-S.drag.x;S.drag.x=e.clientX;S.drag.m+=Math.abs(dx);if(S.drag.m>8){S.turn=clamp(S.turn+dx*.0055,-1.15,1.15);S.vturn=0;over=null;tell(null);el.style.cursor='grabbing';wake();return}}
    if(onBricks()){if(e.pointerType!=='touch'){over={x:e.clientX,y:e.clientY,el:el};const d=repick();if(d&&d.d!==lastDay){lastDay=d.d;X.sound.ping(d.d%11)}wake()}return}
    stir(e);if(!S.drag){el.style.cursor=S.dive<.05&&onStar(e)?'pointer':'';return}
    const dx=e.clientX-S.drag.x,n=performance.now(),dt=Math.max(4,n-S.drag.t);S.drag.x=e.clientX;S.drag.t=n;S.drag.m+=Math.abs(dx);S.yaw+=dx*.007;S.drag.v=S.drag.v*.6+dx/dt*.4;S.vy=S.drag.v*7;
    if(Math.abs(S.drag.v)>2.1&&S.drag.m>160&&S.kTo===0){drop();blizzard()}wake()});
  el.addEventListener('pointerup',function(e){if(!S.drag||S.drag.id!==e.pointerId)return;const d=drop();
    if(onBricks()){if(d.m<8){const p={x:e.clientX,y:e.clientY};X.emit('dayclick',{day:dayAt(p),touch:e.pointerType==='touch'});wake()}return}
    if(d.m<8&&d.star){meteor(small?9:14);S.flash=.8;X.find('meteor');X.say('流星雨');X.sound.ping(9)}
    else if(d.m<8){for(let i=0;i<6;i++){const a=i/6*TAU,w=unproject(e.clientX,e.clientY,.25);trail[i]=[w[0]+Math.cos(a)*.1,w[1]+Math.sin(a)*.1,.9]}}});
  el.addEventListener('pointerleave',function(){over=null;tell(null);wake()});
}
/* however a drag ends, it ends */
['pointerup','pointercancel','lostpointercapture'].forEach(n=>addEventListener(n,function(e){if(S.drag&&S.drag.id===e.pointerId)drop()}));
press(sticky);if(fin)press(fin);
document.addEventListener('pointerleave',function(){ptr.in=false;S.mx=S.my=0});
/* phones: tilt the phone to look around, where the sensor reports without asking */
let base=null;addEventListener('deviceorientation',function(e){if(e.gamma===null||reduce||!X.touch)return;if(base===null)base=e.beta;base+=(e.beta-base)*.01;S.mx=clamp(e.gamma/24,-1,1);S.my=clamp((e.beta-base)/20,-1,1)},{passive:true});
X.on('note',function(h){notes[noteI]=[h*.82+.04,1];noteI=(noteI+1)%4});

/* ================= go ================= */
function ready(){setWords(words||'Merry Christmas')}
X.scene={next:next,toTree:toTree,spell:spell,meteor:meteor,blizzard:blizzard,fireworks:fireworks,burst:burst,wave:wave,aurora:aurora,words:setWords,nextName:()=>SHAPES[(Math.max(0,S.shape)+1)%SHAPES.length].n,flash:v=>{S.flash=v;wake()},
  pick:d=>{S.pick=d;wake()},state:S,
  /* start once the fonts for the big characters are in (or after a short wait) */
  start:function(w,after){words=w;let done=false;const go=function(){if(done)return;done=true;resize();ready();scroll();if(S.intro<1)S.introT=0;wake();if(after)after()};
    const f=X.font(/^[a-z0-9 ]+$/i.test(w)?'800 extra-condensed 200px "Roboto Flex"':'900 200px "Noto Sans SC"',w);X.font('900 150px "Noto Sans SC"','Merry Christmas').catch(()=>{});X.font('800 extra-condensed 200px "Roboto Flex"','Merry Christmas').catch(()=>{});
    f.then(go,go);setTimeout(go,1200);f.then(function(){if(done)ready()},function(){})},
  /* debug: jump the clock forward */
  tick:function(s){if(!fbo)return;for(let i=0;i<s*30;i++)update(1/30);repick();render()}};
addEventListener('scroll',scroll,{passive:true});
addEventListener('resize',function(){resize();scroll()});
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();S.covered=true;document.documentElement.classList.add('nogl')});
})();
