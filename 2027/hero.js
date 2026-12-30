/* New Year 2027 · the wordmark "2027" in real 3D (raw WebGL2, no libraries), on a transparent canvas over the sky.
   Four inflated numerals in candy lacquer: a deep colour of its own in each, a clear coat over it that mirrors studio
   lamps, the neighbours and the fireworks. Scrolling flies the camera through the opening of the 0.
   The shapes: a flat outline is blurred, the blur's value says how far in a point lies, and that gives the height. So the
   surface is smooth everywhere and the same numbers make the mesh, its normals and the map its self-reflections are read from.
   World units: a numeral is 1 high, x right, y up, z towards the viewer. */
(function(){
'use strict';
const NY=window.NY=window.NY||{},doc=document,{clamp,mix,smooth}=NY,PI=Math.PI,sin=Math.sin,cos=Math.cos,exp=Math.exp,abs=Math.abs;

/* ================= the drawing ================= */
const H2=.142,DZ=.19,PW=2.2,SIG=.04;                          /* half stroke, half thickness, how square the section is, how soft the corners are */
/* where two lines, each a point and a direction, meet */
const cross2=(p,d,q,e)=>{const k=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/(d[0]*e[1]-d[1]*e[0]);return[p[0]+d[0]*k,p[1]+d[1]*k]};
/* e: 2 is an ellipse, more is squarer */
const arc=(cx,cy,rx,ry,a,b,n,e)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n,c=cos(t),s=sin(t),k=2/(e||2);return[cx+rx*Math.sign(c)*Math.pow(abs(c),k),cy+ry*Math.sign(s)*Math.pow(abs(s),k)]});
/* 2: most of a circle, the straight that leaves it at a tangent, the foot */
const TWO=(function(){
  const xl=-.41,xr=.435,ro=.392,ri=ro-2*H2,c=[-.012,.508-ro],foot=-.5+2*H2,q=[xl,-.245];
  const v=[c[0]-q[0],c[1]-q[1]],th=Math.atan2(v[1],v[0])-Math.asin(ri/Math.hypot(v[0],v[1])),d=[cos(th),sin(th)],an=th-PI/2,a0=PI*1.02,To=[c[0]+ro*cos(an),c[1]+ro*sin(an)];
  return[[[...arc(c[0],c[1],ro,ro,a0,an,90),cross2(To,d,[0,foot],[1,0]),[xr,foot],[xr,-.5],[xl,-.5],q,...arc(c[0],c[1],ri,ri,an,a0,60)]]]})();
/* 7: the bar, and a leg cut level at the foot */
const SEVEN=(function(){
  const xl=-.40,xr=.405,bar=.5-2*H2,yr=.25,xf=-.262;let a=.4;for(let i=0;i<30;i++)a=Math.atan2(xr-(xf+2*H2/cos(a)),yr+.5);
  const f=xf+2*H2/cos(a),d=[sin(a),cos(a)];return[[[[xl,.5],[xl,bar],cross2([xf,-.5],d,[0,bar],[1,0]),[xf,-.5],[f,-.5],[xr,yr],[xr,.5]]]]})();
const ZERO=[[arc(0,0,.425,.512,0,2*PI,140,2.2),arc(0,0,.16,.247,0,2*PI,100,2.1)]];
const GLYPHS=[{s:TWO,w:[-.41,.435]},{s:ZERO,w:[-.425,.425]},{s:TWO,w:[-.41,.435]},{s:SEVEN,w:[-.40,.405]}];

/* ---------- outline -> how far in ---------- */
const X0=-.6,Y0=-.68,GX=150,GY=170,GH=.008;
/* exact coverage of every cell; shapes are added up, loops inside one shape cut each other out */
function*raster(shapes,x0,y0,nx,ny,h){
  const m=new Float64Array(nx*ny),SUB=8;
  for(let j=0;j<ny*SUB;j++){if(j%64===0)yield;const y=y0+(j+.5)/SUB*h,sp=[];
    shapes.forEach(function(loops){const xs=[];loops.forEach(p=>{for(let i=0,n=p.length;i<n;i++){const a=p[i],b=p[(i+1)%n];if(a[1]>y!==b[1]>y)xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}});xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)sp.push([xs[i],xs[i+1]])});
    sp.sort((a,b)=>a[0]-b[0]);let end=-1e9;
    sp.forEach(function(s){let a=Math.max(s[0],end),b=s[1];if(b<=a)return;end=b;a=clamp((a-x0)/h,0,nx);b=clamp((b-x0)/h,0,nx);for(let i=Math.floor(a);i<b;i++)m[(j/SUB|0)*nx+i]+=(Math.min(b,i+1)-Math.max(a,i))/SUB})}
  return m}
function*blur(m,nx,ny,s){const r=Math.ceil(s*4.2),k=[],t=new Float64Array(nx*ny),o=new Float64Array(nx*ny);let sum=0;for(let i=-r;i<=r;i++){k.push(exp(-i*i/(2*s*s)));sum+=k[i+r]}
  for(let i=0;i<k.length;i++)k[i]/=sum;
  for(let y=0;y<ny;y++){if(y%16===0)yield;for(let x=0;x<nx;x++){let v=0;for(let i=Math.max(-r,-x);i<=r&&x+i<nx;i++)v+=m[y*nx+x+i]*k[i+r];t[y*nx+x]=v}}
  for(let y=0;y<ny;y++){if(y%16===0)yield;for(let x=0;x<nx;x++){let v=0;for(let i=Math.max(-r,-y);i<=r&&y+i<ny;i++)v+=t[(y+i)*nx+x]*k[i+r];o[y*nx+x]=v}}
  return o}
/* the blur across a straight stroke is known exactly; undoing it turns a blurred value into 1-(distance from the middle)^PW */
const RT=SIG*Math.SQRT2,erf=x=>{const s=x<0?-1:1;x=abs(x);const t=1/(1+.3275911*x);return s*(1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*exp(-x*x))};
const across=x=>.5*(erf((H2-x)/RT)+erf((H2+x)/RT)),across1=x=>(exp(-Math.pow((H2+x)/RT,2))-exp(-Math.pow((H2-x)/RT,2)))/(RT*Math.sqrt(PI));
const MID=across(0),CURVE=H2/(SIG*SIG*SIG*Math.sqrt(2*PI))*exp(-H2*H2/(2*SIG*SIG))*H2*H2;
const LUT=(function(){const o=new Float64Array(1025);let x=H2+4*SIG;for(let i=0;i<1025;i++){const v=i/1024*MID;while(x>0&&across(x)<v)x-=.0004;o[i]=Math.max(x,0)}return o})();
/* -> [height term, its slope by the blurred value] */
function lift(b){
  if(b>=MID){const u=(b-MID)/CURVE;return[1+Math.pow(u,PW/2),PW/2*Math.pow(u,PW/2-1)/CURVE]}
  let x=LUT[Math.min(1024,Math.max(0,b)/MID*1024|0)];if(b<.002)return[1-Math.pow(x/H2,PW),20];
  for(let i=0;i<4;i++){const s=across1(x);if(s>-1e-7){x=Math.sqrt((MID-b)/CURVE)*H2;break}x=clamp(x-(across(x)-b)/s,1e-5,.4)}
  const u=x/H2,s=across1(x);return[1-Math.pow(u,PW),s<-1e-7?-PW*Math.pow(u,PW-1)/H2/s:0]}
/* cubic lookup with slopes */
const cub=(t,o)=>{const a=t*t,b=a*t;o[0]=(-b+2*a-t)/2;o[1]=(3*b-5*a+2)/2;o[2]=(-3*b+4*a+t)/2;o[3]=(b-a)/2;o[4]=(-3*a+4*t-1)/2;o[5]=(9*a-10*t)/2;o[6]=(-9*a+8*t+1)/2;o[7]=(3*a-2*t)/2};
const wx=new Float64Array(8),wy=new Float64Array(8);
function blurred(B,x,y,o){let u=(x-X0)/GH-.5,v=(y-Y0)/GH-.5;const i=clamp(Math.floor(u),1,GX-3),j=clamp(Math.floor(v),1,GY-3);cub(clamp(u-i,0,1),wx);cub(clamp(v-j,0,1),wy);let f=0,fx=0,fy=0;
  for(let b=0;b<4;b++){const q=(j-1+b)*GX+i-1,r=B[q]*wx[0]+B[q+1]*wx[1]+B[q+2]*wx[2]+B[q+3]*wx[3],s=B[q]*wx[4]+B[q+1]*wx[5]+B[q+2]*wx[6]+B[q+3]*wx[7];f+=r*wy[b];fx+=s*wy[b];fy+=r*wy[4+b]}
  o[0]=f;o[1]=fx/GH;o[2]=fy/GH;return o}
const B3=[0,0,0];
/* the solid: inside where lift(x,y) > |z/DZ|^PW. -> [value, gradient] */
function solid(B,x,y,z,o){blurred(B,x,y,B3);const h=lift(B3[0]),a=abs(z)/DZ;o[0]=h[0]-Math.pow(a,PW);o[1]=B3[1]*h[1];o[2]=B3[2]*h[1];o[3]=-PW*Math.pow(a,PW-1)*Math.sign(z)/DZ;return o}
function*field(s){return yield*blur(yield*raster(s,X0,Y0,GX,GY,GH),GX,GY,SIG/GH)}

/* ---------- -> mesh (surface nets, then every point is pulled onto the true surface) ---------- */
const COARSE=.036;                                            /* the glow is drawn from a much simpler mesh */
function*mesh(B,MX){
  const nx=Math.ceil(.98/MX),ny=Math.ceil(1.12/MX),nz=2*Math.ceil((DZ+.014)/MX),ox=-nx*MX/2,oy=-ny*MX/2,oz=-nz*MX/2,h=new Float64Array((nx+1)*(ny+1)),hz=new Float64Array(nz+1),id=new Int32Array(nx*ny*nz).fill(-1);
  for(let j=0;j<=ny;j++){if(j%8===0)yield;for(let i=0;i<=nx;i++)h[j*(nx+1)+i]=lift(blurred(B,ox+i*MX,oy+j*MX,B3)[0])[0]}
  for(let k=0;k<=nz;k++)hz[k]=Math.pow(abs(oz+k*MX)/DZ,PW);
  const P=[],N=[],idx=[],c=new Float64Array(8),g=[0,0,0,0];
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){if(j%30===0)yield;for(let i=0;i<nx;i++){
    const q=j*(nx+1)+i;let bits=0;for(let a=0;a<8;a++){c[a]=h[q+(a&1)+(a>>1&1)*(nx+1)]-hz[k+(a>>2)];if(c[a]>0)bits|=1<<a}
    if(bits===0||bits===255)continue;
    let x=0,y=0,z=0,n=0;for(let a=0;a<8;a++)for(let e=1;e<8;e<<=1){if(a&e)continue;const b=a|e;if((bits>>a&1)===(bits>>b&1))continue;const t=c[a]/(c[a]-c[b]);x+=(a&1)+(e===1?t:0);y+=(a>>1&1)+(e===2?t:0);z+=(a>>2)+(e===4?t:0);n++}
    x=ox+(i+x/n)*MX;y=oy+(j+y/n)*MX;z=oz+(k+z/n)*MX;
    for(let s=0;s<4;s++){solid(B,x,y,z,g);const l=g[1]*g[1]+g[2]*g[2]+g[3]*g[3]+1e-9,m=clamp(g[0]/l,-.02,.02);x-=g[1]*m;y-=g[2]*m;z-=g[3]*m}
    solid(B,x,y,z,g);const l=-Math.hypot(g[1],g[2],g[3]);id[(k*ny+j)*nx+i]=P.length/3;P.push(x,y,z);N.push(g[1]/l,g[2]/l,g[3]/l)}}
  const at=(i,j,k)=>id[(k*ny+j)*nx+i],quad=(a,b,c,d,f)=>{if(f)idx.push(a,b,c,a,c,d);else idx.push(a,c,b,a,d,c)};
  for(let k=1;k<nz;k++){yield;for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){const q=j*(nx+1)+i,s=h[q]>hz[k];
    if(s!==h[q+1]>hz[k])quad(at(i,j-1,k-1),at(i,j,k-1),at(i,j,k),at(i,j-1,k),s);
    if(s!==h[q+nx+1]>hz[k])quad(at(i-1,j,k-1),at(i-1,j,k),at(i,j,k),at(i,j,k-1),s);
    if(s!==h[q]>hz[k+1])quad(at(i-1,j-1,k),at(i,j-1,k),at(i,j,k),at(i-1,j,k),s)}}
  /* how much of its surroundings a point sees past the rest of its own numeral */
  const flat=new Float32Array(GX*GY);for(let i=0;i<flat.length;i++){if(i%3000===0)yield;flat[i]=lift(B[i])[0]}
  const D=[];for(let i=0;i<34;i++){const y=1-(i+.5)/17,r=Math.sqrt(1-y*y),a=i*2.39996;D.push([r*cos(a),y,r*sin(a)])}
  const n=P.length/3,v=new Int16Array(n*8);
  for(let i=0;i<n;i++){if(i%400===0)yield;const a=i*3;let w=0,o=0;
    for(const d of D){const f=d[0]*N[a]+d[1]*N[a+1]+d[2]*N[a+2];if(f<.12)continue;w+=f;for(let s=.05;s<.62;s*=1.62){const X=(P[a]+N[a]*.015+d[0]*s-X0)/GH|0,Y=(P[a+1]+N[a+1]*.015+d[1]*s-Y0)/GH|0;if(X<0||Y<0||X>=GX||Y>=GY)break;if(flat[Y*GX+X]>Math.pow(abs(P[a+2]+N[a+2]*.015+d[2]*s)/DZ,PW)){o+=f*(1-s*.9);break}}}
    for(let k=0;k<3;k++){v[i*8+k]=Math.round(P[a+k]*32767);v[i*8+4+k]=Math.round(N[a+k]*32767)}v[i*8+3]=Math.round((1-o/w)*32767)}
  return{v:v,i:n<65536?new Uint16Array(idx):new Uint32Array(idx),P:P,flat:flat}}

/* ---------- colours ---------- */
const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.substr(i,2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
/* for each numeral two ends of a slope, and for each end: in the shade, itself, in the light. Shade turns towards the
   deeper neighbour on the colour wheel, never towards grey */
const INKS=[
  ['#54005C','#A0002C','#F40A78','#FF4E12','#FF6CA8','#FF9E52'],
  ['#D05200','#B02E00','#FFBA0C','#FF9200','#FFEE86','#FFD650'],
  ['#0C1290','#2008A0','#0A8AFF','#2C55FF','#5CE4FF','#6FB0FF'],
  ['#26089A','#78007A','#6A28FF','#F2189A','#A67EFF','#FF7AC6']];
const GLOW=[[.9,.10,.22],[1,.52,.06],[.04,.42,1],[.62,.07,.9]];       /* what each one throws on its neighbours */

/* ---------- one line 2027, or 20 over 27 ---------- */
function arrange(two){
  const w=g=>g.w[1]-g.w[0],gap=.055;
  const row=(a,y)=>{let W=-gap;a.forEach(i=>W+=w(GLYPHS[i])+gap);let x=-W/2;return a.map(i=>{const p=[x-GLYPHS[i].w[0],y,0];x+=w(GLYPHS[i])+gap;return p})};
  return two?row([0,1],.545).concat(row([2,3],-.545)):row([0,1,2,3],0)}

/* the long sums are generators, taken in small bites between frames */
async function bites(g){for(;;){const t=performance.now();let r;do r=g.next();while(!r.done&&performance.now()-t<7);if(r.done)return r.value;await new Promise(r=>setTimeout(r,0))}}
/* ---------- the same wordmark, flat ---------- */
/* the edge of 2, 0, 7 and a line inside it, traced once from the same field (a numeral is 1000 high, y down) */
const EDGE=[['M0 -506c84 3 171 36 235 89 65 53 114 132 133 213 19 82 9 174-26 250-14 32-34 61-54 90-9 15-21 32-17 49 1 8 9 16 16 20 31 16 70 7 102 18 14 5 26 14 33 26 14 24 13 54 13 82 0 28 1 56-1 84-1 22-5 46-20 62-23 25-65 23-99 23-133 1-267 0-400 0-68 0-137 0-205 0-34 0-76 2-99-23-24-24-21-66-21-100 0-28-1-56 3-83 3-22 12-44 28-60 19-20 44-33 68-48 92-54 184-108 276-163 46-27 101-57 118-107 8-26 5-58-8-81-13-24-39-43-65-49-26-6-57 1-80 16-28 20-43 56-72 75-28 19-67 19-101 21-28 2-56 5-84 4-17 0-37-4-50-15-13-11-19-30-20-47-1-35 10-70 23-102 26-62 69-120 122-161 54-42 120-70 187-79 21-3 43-4 65-4z',
   'M0 -451c67 2 136 26 190 67 54 40 96 100 117 164 21 64 22 137 2 202-12 41-34 80-61 115-26 33-65 71-57 112 3 17 16 33 30 42 30 18 68 17 102 19 17 1 38 4 48 18 10 15 9 34 10 52 0 22 1 45-3 67-1 11-6 22-15 29-14 10-34 9-52 10-85 1-170 0-256 0-106 0-213 0-320 0-17 0-36 0-53-3-11-2-22-7-28-16-10-15-9-34-10-52 0-22-1-45 3-67 3-17 12-34 25-45 21-19 47-31 71-46 91-54 184-107 275-163 37-22 76-47 99-83 19-29 29-65 26-100-3-34-18-69-41-94-29-30-75-50-118-49-34 1-69 15-96 36-17 15-30 33-45 50-9 10-22 19-35 23-21 7-44 7-66 8-18 1-36 3-54 0-8-2-18-6-22-14-8-15-2-35 3-52 25-79 87-152 161-191 51-27 112-42 170-39z'],
  ['M424 0c0 105-19 216-71 308-33 59-82 112-140 147-89 54-207 68-309 46-66-14-130-47-179-94-62-57-104-137-126-219-22-82-27-169-21-254 8-104 41-214 106-297 41-53 99-96 162-121 78-30 169-34 252-17 66 15 130 48 179 95 61 57 103 138 125 219 16 61 22 124 22 187zM158 0c0-67-15-141-59-192-22-25-56-45-90-48-34-3-70 12-95 35-61 56-77 155-71 238 5 66 29 141 82 181 21 17 50 27 77 26 34 0 69-18 93-43 47-51 63-128 63-197z',
   'M370 0c0 105-21 218-79 305-37 56-93 104-156 128-96 37-219 32-310-19-59-32-107-87-138-146-49-94-62-206-56-312 5-104 36-217 104-296 35-41 82-75 132-94 97-37 220-30 310 21 59 33 107 88 138 148 41 80 55 175 55 265zM212 0c0-83-22-177-80-237-29-31-72-53-114-58-43-4-89 10-124 35-53 39-86 108-98 174-20 102-7 224 57 306 27 33 65 61 107 71 41 10 89 3 127-19 46-26 81-75 100-125 18-46 25-97 25-147z'],
  ['M0 -500c85 0 171 0 256 0 28 0 56-1 84 3 17 2 35 9 47 23 17 21 17 52 18 80 0 34 1 69-2 104-5 68-40 130-69 191-57 121-114 242-171 362-23 50-46 99-70 148-12 25-25 52-47 69-27 20-66 20-101 20-35 0-70 1-104-1-22-1-48-5-61-22-9-11-9-27-7-40 6-27 19-53 31-78 57-120 114-241 171-362 18-39 38-78 55-119 8-20 17-44 8-64-6-12-20-21-33-24-27-8-55-6-83-6-68 0-137 0-205 0-34 0-76 1-98-25-18-21-18-52-19-80 0-35-2-70 2-104 2-22 9-46 27-59 22-16 53-16 81-16 96-1 193 0 290 0z',
   'M0 -446c85 0 171 0 256 0 18 0 36 0 54 2 10 2 22 6 29 14 11 14 11 34 12 51 1 44 2 89-10 130-10 34-27 65-42 97-56 120-113 241-170 361-23 50-47 99-70 149-14 30-29 70-61 81-20 8-44 7-66 7-22 0-45 1-67-3-7-2-14-4-18-10-6-6-5-17-3-25 6-22 17-41 26-62 57-120 114-241 170-362 19-39 40-78 55-119 9-26 14-56 3-81-8-20-28-36-48-44-33-11-69-10-104-10-68 0-136 0-205 0-17 0-36 1-53-3-10-3-21-9-26-19-9-15-8-34-8-52 0-22-2-45 3-67 2-10 9-22 18-27 16-8 35-7 52-8 91-1 182 0 273 0z']];
let ids=0;
/* colour, and one line of light inside the edge */
function svg(two){
  const A=arrange(two),x=A.map((p,i)=>p[0]+GLYPHS[i].w[1]),W=2*Math.max(...x)*100+3,H=(two?2.13:1.045)*100,id='h27g'+(++ids);
  const slope=(n,a,b)=>'<linearGradient id="'+id+n+'" x1=".12" y1="0" x2=".72" y2="1">'+a+b+'</linearGradient>',stop=(o,c,a)=>'<stop offset="'+o+'" stop-color="'+c+'"'+(a===undefined?'':' stop-opacity="'+a+'"')+'/>';
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+' '+H.toFixed(1)+'" aria-hidden="true" focusable="false"><defs>'+INKS.map((c,i)=>slope(i,stop(.08,c[2]),stop(.95,c[3]))).join('')+slope('l',stop(.1,'#fff',.95),stop(.62,'#fff',0))+'</defs>'
    +A.map(function(p,i){const X=p[0]+W/200,Y=H/200-p[1];const e=EDGE[[0,1,0,2][i]];return'<g transform="translate('+(X*100).toFixed(1)+' '+(Y*100).toFixed(1)+') scale(.1)"><path fill="url(#'+id+i+')" fill-rule="evenodd" d="'+e[0]+'"/><path fill="none" stroke="url(#'+id+'l)" stroke-width="22" d="'+e[1]+'"/></g>'}).join('')+'</svg>'}

/* ================= shaders ================= */
const n5=v=>(+v).toFixed(5),v2=a=>'vec2('+a.map(n5).join(',')+')',v3=a=>'vec3('+a.map(n5).join(',')+')';
const unit=a=>{const l=Math.hypot(a[0],a[1],a[2]);return a.map(v=>v/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const HEAD='#version 300 es\nprecision highp float;\n';
const VS=HEAD+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;
uniform mat3 uR,uV;uniform vec3 uO,uSc,uEye;uniform vec4 uCam;uniform float uTail;out vec3 vW,vN,vP;out float vO,vT;
void main(){vP=aP.xyz;vO=aP.w;vN=normalize(uR*(aN.xyz/uSc));vW=uO+uR*(aP.xyz*uSc);vT=0.;
  if(uTail>0.){vT=smoothstep(.15,-.45,vN.z);vW.z-=uTail*vT;}
  vec3 v=uV*(vW-uEye);const float n=.02,f=90.;
  gl_Position=vec4(v.xy*uCam.xy-uCam.zw*v.z,(-v.z*(f+n)-2.*f*n)/(f-n),-v.z);}`;
/* studio lights: k where it hangs, s its half size, r its corner, f how soft its edge is */
function lamp(k,s,r,f){k=unit(k);const x=unit(cr([0,1,0],k)),y=cr(k,x);return'lamp(d,'+[v3(k),v3(x),v3(y),v2(s),n5(r),'max('+n5(f)+',soft)'].join(',')+')'}
const FS=()=>HEAD+`in vec3 vW,vN,vP;in float vO,vT;out vec4 o;
uniform mat3 uR;uniform vec3 uEye,uC[6],uNb[3],uNc[3],uLC[4];uniform vec4 uL[4];uniform sampler2D uH;uniform vec2 uLean;uniform float uA,uHot,uTail,uSweep,uKey,uDots,uBurst,uGlow,uFlash,uLamp,uDeep;
const float D=${n5(DZ)},P=${n5(PW)};
vec3 out8(vec3 c){return mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
/* x: how much of the lamp is seen, yz: where on it */
vec3 lamp(vec3 d,vec3 k,vec3 x,vec3 y,vec2 s,float r,float f){float c=dot(d,k);if(c<=.02)return vec3(0.);vec2 u=vec2(dot(d,x),dot(d,y))/c,q=abs(u)-s+r;return vec3(smoothstep(f,-f,length(max(q,0.))+min(max(q.x,q.y),0.)-r),u/s);}
vec3 body(float l,float g){return mix(mix(mix(uC[0],uC[1],g),mix(uC[2],uC[3],g),smoothstep(0.,.5,l)),mix(uC[4],uC[5],g),smoothstep(.5,1.1,l));}
/* a firework seen in the coat: spokes with bright tips around l, as wide as w */
float burst(vec3 r,vec3 l,float w,float soft){
  if(dot(r,l)<.2||w<.02)return 0.;vec3 x=normalize(cross(l,vec3(.31,.94,.2))),y=cross(l,x);vec2 q=vec2(dot(r,x),dot(r,y));float d=length(q);if(d>w*1.25)return 0.;
  float s=(atan(q.y,q.x)/6.2831853+.5)*18.,h=hash(vec2(floor(s),7.)),len=w*(.72+.5*h),a=abs(fract(s)-.5)*d*.349,t=d/len,k=.006+.010*t;
  return smoothstep(k+soft*.6,0.,a)*smoothstep(1.02,.9,t)*(.25+2.2*t*t*t)*min(1.,k*2.2/(k+soft*.5))+.5*exp(-d*d/(w*w*.02));}
void main(){
  vec3 n=normalize(vN),v=normalize(uEye-vW),r=reflect(-v,n);float nv=clamp(dot(n,v),0.,1.),soft=clamp(length(fwidth(r))*.9,.004,.5);
  float g=smoothstep(0.,1.,.5+dot(vP.xy,vec2(.42,-.62))),ao=vO;vec3 mid=mix(uC[2],uC[3],g);
  /* its own other strokes, mirrored: a few steps along the reflection through the map of heights */
  float self=0.;vec3 rl=r*uR;{vec3 p0=vP+(n*uR)*.02;float k=.05;for(int i=0;i<5;i++){vec3 q=p0+rl*k;vec2 u=(q.xy-vec2(${n5(X0)},${n5(Y0)}))/vec2(${n5(GX*GH)},${n5(GY*GH)});float h=texture(uH,u).r*1.6-.6-pow(abs(q.z)/D,P);self=max(self,smoothstep(-.12,.28,h)*(1.-k*.8));k=k*1.5+.03;}}
  vec3 d=normalize(vec3(r.xy+uLean,r.z));
  /* the lamps */
  vec3 a=${lamp([-.26,.80,.60],[1.25,.36],.14,.012)},b=${lamp([-.95,.16,.42],[.20,.85],.12,.02)},c=${lamp([.93,.10,.34],[.07,1.0],.06,.02)},e=${lamp([.25,-.93,.36],[.9,.22],.2,.35)};
  float A=uLamp*a.x*mix(.30,.97,smoothstep(.9,-.9,a.z)),B=b.x*smoothstep(-1.2,.8,b.z)*.62,C=c.x*smoothstep(-1.,.5,c.z)*.55,E=e.x*.22;
  /* the lacquer: polished metal under colour. How bright the room is in the direction it mirrors, with a horizon */
  float y=d.y,hor=smoothstep(-.16,.13,y),room=mix(.10-.06*smoothstep(-.02,-.3,y)+.46*smoothstep(-.34,-.95,y),.84-.40*smoothstep(.10,.55,y)+.45*smoothstep(.40,.66,y)-.75*smoothstep(.78,1.,y),hor)-.25*smoothstep(.15,.85,abs(d.x));
  float L=room*mix(.30,1.,smoothstep(-.35,.6,d.z))*mix(.12,1.,smoothstep(.0,.62,nv))*mix(.2,1.,ao*ao);{float back=smoothstep(.15,-.45,d.z),f=atan(d.y,d.x),w=smoothstep(.08,.45,length(d.xy)),s=(sin(f*3.+.7)*.6+sin(f*7.+2.1)*.4)*w;      /* long streaks where it is seen along the surface, as in the tunnel of the 0 */
    L=mix(L,mix(.22,.10+.95*smoothstep(-.1,.9,s),back),max(self*.8,back*.75));C=max(C,uDeep*back*w*smoothstep(.90,.985,sin(f*4.+.35)*.7+sin(f*9.+1.4)*.3)*.75);}L+=uSweep*1.2*exp(-pow((vW.x+vW.y*.35-uKey)*3.2,2.));
  /* what the edges mirror: the night, the neighbours, or itself */
  vec3 side=mix(vec3(.05,.01,.22),vec3(.01,.05,.34),.5-.5*d.x)+vec3(.30,.01,.16)*smoothstep(.3,-.7,d.y),bounce=vec3(0.);float sa=.35;
  for(int i=0;i<3;i++){vec3 q=uNb[i]-vW;float m=dot(q,q);bounce+=uNc[i]*max(dot(n,q)/sqrt(m)+.15,0.)/(1.+m*m*2.2);
    const vec3 hs=vec3(1./.36,1./.47,1./.22);vec3 u=q*hs,w=r*hs;float t=dot(u,w)/dot(w,w),h=length(u-w*t),k=t>0.?smoothstep(1.1,.8,h):0.;side=mix(side,uNc[i]*(.7+.6*smoothstep(.8,.2,h)),k);sa=mix(sa,.85,k);}
  side=mix(side,body(.42,1.-g),self);
  /* the fireworks: they brighten the colour, draw a line of their own along the edge that faces them, and are mirrored */
  vec4 rim=vec4(0.);vec3 shine=vec3(0.);float lit=0.;
  for(int i=0;i<4;i++){vec3 lc=uLC[i];float w=max(lc.r,max(lc.g,lc.b));if(w<.003)continue;vec3 l=uL[i].xyz-vW;float dl=length(l);l/=dl;float at=1./(1.+dl*dl*.35),s=max(dot(r,l),0.);
    lit+=w*max(dot(n,l)*.75+.25,0.)*at;
    shine+=lc*(pow(s,14.)*.16+pow(s,220.)*1.6+burst(r,l,uL[i].w,soft)*uBurst)*at;
    float e=pow(max(dot(n.xy,normalize(l.xy+1e-4)),0.),2.)*at*w;rim+=vec4(lc/w*e*e,e*e);}
  L+=lit/(1.+lit*.5)*.15*ao+uFlash*.45;shine*=1.-self;
  vec3 col=body(L,g)+bounce*ao*.10;
  col+=mid*E*(1.-self);col=mix(col,side,smoothstep(.52,.12,nv)*sa);
  if(rim.w>0.)col=mix(col,rim.rgb/rim.w*1.05,smoothstep(.36,.10,nv)*min(1.,pow(rim.w,.3)*1.1)*.9);
  col+=shine;
  /* tiny flakes in the coat */
  if(uDots>0.){vec3 p=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vP*uDots+400.,id=floor(p),h=hash3(id);float m=length(fract(p)-.5-(h-.5)*.4),s=max(dot(normalize(n+(h.zxy-.5)*.95),normalize(v+vec3(-.25,.85,.55))),0.);col+=mix(uC[4],uC[5],g)*smoothstep(.34,.10,m)*pow(s,60.)*2.2*(1.-self);}
  col+=uHot*(vec3(1.,.88,.62)*1.5+mid);
  float m=max(col.r,max(col.g,col.b)),k=m<.75?1.:(.75+.25*(1.-exp(-(m-.75)/.25)))/m,seen=1.-self;col=mix(col*k,vec3(1.),smoothstep(1.2,5.,m));
  /* the lamps lie on top of everything, in clean white */
  col=mix(col,vec3(1.,.99,.97),A*seen);col=mix(col,vec3(.90,.96,1.),B*seen);col=mix(col,vec3(1.,.90,.97),C*seen);
  /* the small picture that is blurred into the glow: the bright parts, and a little of the colour itself */
  if(uGlow>0.){o=vec4((max(col-.74,0.)*.75+col*(.15+uHot*.4))*uA*(1.-vT*step(.0001,uTail)*.7),1.);return;}
  col=out8(col)+(hash(gl_FragCoord.xy)-.5)/255.;float al=uA*(1.-vT*step(.0001,uTail)*.96);o=vec4(col*al,al);}`;

/* the glow: blurred across, blurred down, added on top */
const VQ=HEAD+'uniform vec4 uBox;void main(){gl_Position=vec4(mix(uBox.xy,uBox.zw,vec2(gl_VertexID&1,gl_VertexID>>1)),0.,1.);}';
const FBLUR=HEAD+`uniform sampler2D uTx;uniform vec2 uStep;out vec4 o;void main(){vec2 p=gl_FragCoord.xy/vec2(textureSize(uTx,0));vec3 c=texture(uTx,p).rgb*.1100;
  ${[[1.46,.2056],[3.41,.1536],[5.36,.0902],[7.31,.0416],[9.27,.0151]].map(k=>'c+=(texture(uTx,p+uStep*'+n5(k[0])+').rgb+texture(uTx,p-uStep*'+n5(k[0])+').rgb)*'+n5(k[1])+';').join('')}o=vec4(c,1.);}`;
const FADD=HEAD+`uniform sampler2D uTx;uniform vec2 uRes;uniform float uK;out vec4 o;float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec3 c=texture(uTx,gl_FragCoord.xy/uRes).rgb*uK;c=pow(c,vec3(.8));c+=(hash(gl_FragCoord.xy)-.5)/255.*step(.002,c.r+c.g+c.b);o=vec4(max(c,0.),max(c.r,max(c.g,c.b))*.55);}`;

/* ================= the machine ================= */
let cv=null,slot=null,gl=null,small=null,P=null,ready=false,lost=false,plain=null,shapes=null,parts=null;
function compile(){
  const list={body:[VS,FS()],blur:[VQ,FBLUR],add:[VQ,FADD]},out={},ext=gl.getExtension('KHR_parallel_shader_compile');
  Object.keys(list).forEach(function(k){const p=gl.createProgram(),ss=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].map(function(t,i){const s=gl.createShader(t);gl.shaderSource(s,list[k][i]);gl.compileShader(s);gl.attachShader(p,s);return s});gl.linkProgram(p);out[k]={p:p,s:ss}});
  const all=Object.keys(out);
  return new Promise(function(done){let n=0;(function look(){
    if(!gl||gl.isContextLost()){done(null);return}
    if(ext&&n++<400&&!all.every(k=>gl.getProgramParameter(out[k].p,ext.COMPLETION_STATUS_KHR))){setTimeout(look,16);return}
    for(const k of all){const q=out[k];if(!gl.getProgramParameter(q.p,gl.LINK_STATUS)){console.warn('hero:',k,q.s.map(s=>gl.getShaderInfoLog(s)).join('\n'));done(null);return}
      q.u={};const c=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){const u=gl.getActiveUniform(q.p,i).name.replace('[0]','');q.u[u]=gl.getUniformLocation(q.p,u)}q.s.forEach(s=>gl.deleteShader(s))}
    done(out)})()})}
/* one mesh each for 2, 0 and 7 */
async function build(){if(shapes)return;const s=[];for(const i of[0,1,3]){const B=await bites(field(GLYPHS[i].s));s[i]=await bites(mesh(B,NY.touch?.021:.0165));s[i].small=await bites(mesh(B,COARSE))}s[2]=s[0];shapes=s}
function upload(){
  const put=function(s){const va=gl.createVertexArray();gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,s.v,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,s.i,gl.STATIC_DRAW);
    for(let a=0;a<2;a++){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.SHORT,true,16,a*8)}
    return{va:va,n:s.i.length,type:s.i instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}};
  parts=[];[0,1,3].forEach(function(i){const s=shapes[i];
    const t=gl.createTexture(),b=new Uint8Array(GX*GY);for(let k=0;k<b.length;k++)b[k]=Math.round(clamp((s.flat[k]+.6)/1.6,0,1)*255);
    gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,GX,GY,0,gl.RED,gl.UNSIGNED_BYTE,b);
    [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
    parts[i]={fine:put(s),small:put(s.small),t:t}});parts[2]=parts[0]}
function setup(){return Promise.all([compile(),build()]).then(function(a){if(!a[0]||gl.isContextLost())return false;P=a[0];upload();return true})}

/* ---------- size ---------- */
const CAM=5.2,BELOW=-.13;                                 /* how far the camera stands, and from where: a little from below */
let W=0,H=0,DP=1,q=1,A=null,two=false,S=1,F=1,pp=[0,0];
const mul=(A,B)=>{const o=new Array(9);for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=A[r]*B[c*3]+A[3+r]*B[c*3+1]+A[6+r]*B[c*3+2];return o};
const rot=(x,y,z)=>{const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);return mul(mul([c,0,-d,0,1,0,d,0,c],[1,0,0,0,a,b,0,-b,a]),[e,f,0,-f,e,0,0,0,1])};
const app=(M,v)=>[0,1,2].map(j=>M[j]*v[0]+M[3+j]*v[1]+M[6+j]*v[2]),inv=(M,v)=>[0,1,2].map(j=>M[j*3]*v[0]+M[j*3+1]*v[1]+M[j*3+2]*v[2]);
const restYaw=i=>(two?[-.16,.16,-.16,.16]:[-.24,-.10,.10,.24])[i];                 /* each turned a little outwards, so that its side shows */
function measure(guess){
  const b=cv.getBoundingClientRect(),s=slot.getBoundingClientRect();if((!b.width||!b.height)&&!guess)return false;
  const w=b.width||innerWidth,h=b.height||innerHeight,sw=s.width||w*.8,sh=s.height||h*.5,sx=s.width?s.left-b.left:w*.1,sy=s.height?s.top-b.top:h*.25,t=sw/sh<2;
  if(!A||t!==two||W!==w||H!==h||measure.k!==sw+','+sh){two=t;A=arrange(t);measure.k=sw+','+sh;
    /* what the wordmark really covers from where the camera stands, for a scale of 1 */
    const C=rot(BELOW,0,0),e=app(C,[0,0,CAM]);let x0=9,x1=-9,y0=9,y1=-9;
    A.forEach(function(p,i){const M=rot(0,restYaw(i),0),pt=shapes[i].P;for(let k=0;k<pt.length;k+=21){const u=app(M,[pt[k],pt[k+1],pt[k+2]]),c=inv(C,[u[0]+p[0]-e[0],u[1]+p[1]-e[1],u[2]+p[2]-e[2]]),x=-CAM*c[0]/c[2],y=-CAM*c[1]/c[2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}});
    measure.b=[x0,x1,y0,y1]}
  const m=measure.b;S=Math.min(sw/(m[1]-m[0]),sh/(m[3]-m[2]))*.985;F=S*CAM;pp=[sx+sw/2-(m[0]+m[1])/2*S,sy+sh/2+(m[2]+m[3])/2*S];
  const dpr=window.devicePixelRatio||1,most=NY.touch?2.2e6:4e6,d=Math.min(NY.touch?Math.min(dpr,2):Math.max(dpr,Math.min(dpr*2,1.4)),Math.sqrt(most/(w*h)))*q;
  const pw=Math.max(1,Math.round(w*d)),ph=Math.max(1,Math.round(h*d));
  if(W!==w||H!==h||cv.width!==pw||cv.height!==ph){W=w;H=h;cv.width=pw;cv.height=ph;moved=true}DP=cv.width/W;return true}

/* ---------- what is where ---------- */
const view={fly:0},tilt={x:0,y:0,vx:0,vy:0,tx:0,ty:0},toy=[0,1,2,3].map(()=>({s:0,vs:0,r:0,vr:0,z:0,vz:0}));let clock=0,idle=0,intro=null,fade=1;
const kick=(t,w,z)=>t<=0?0:exp(-z*w*t)*sin(w*Math.sqrt(1-z*z)*t);
const spring=(t,w,z)=>{if(t<=0)return 0;const k=Math.sqrt(1-z*z),d=w*k*t;return 1-exp(-z*w*t)*(cos(d)+z/k*sin(d))};
/* midnight: out of the light from very far away, past its place towards the viewer, then slammed back into it */
const LIVE={go:[.42,.53,.64,.75],out:.32,slam:.15,near:2.5,far:70,end:2.7},hitAt=i=>LIVE.go[i]+LIVE.out+LIVE.slam;
const SOFT={go:[0,.07,.14,.21],end:1.2};
function numeralAt(i){
  const o={x:0,y:0,z:0,yaw:0,pitch:0,roll:0,sx:1,sz:1,tail:0,hot:0,flash:0,lamp:1,a:1};if(!intro||NY.reduce)return o;const t=intro.t;
  if(intro.live){
    const u=(t-LIVE.go[i])/LIVE.out,h=t-hitAt(i),dir=i<2?1:-1;if(u<=0){o.a=0;return o}
    if(u<1){const k=mix(1/(CAM+LIVE.far),1/(CAM-LIVE.near),Math.pow(u,2.1)*(3.1-2.1*u));o.z=CAM-1/k;o.tail=Math.min(1,(1-u)*2.2)*(2+26*(1-u)*(1-u))}
    else if(h<0){const v=1+h/LIVE.slam;o.z=LIVE.near*(1-v*v)}
    /* on a straight line on the screen from the heart of the explosion */
    if(o.z<0&&u<1){const k=(1-CAM/(CAM-o.z))*(CAM-o.z)/F;o.x+=(W/2-pp[0])*k;o.y-=(H*.43-pp[1])*k}
    if(o.z>0){o.x=-A[i][0]*o.z/CAM*.92;o.y=-A[i][1]*o.z/CAM*.92}                /* huge, but still over its own place */
    const turn=clamp((t-LIVE.go[i])/(LIVE.out+LIVE.slam),0,1),e=1-Math.pow(1-turn,1.6);o.yaw=dir*(-1.5*PI*(1-e));o.pitch=(i%2?-1:1)*1.1*(1-e);o.roll=dir*.5*(1-e);
    o.hot=1.3*Math.pow(1-smooth(0,.62,turn),1.6);o.lamp=mix(.35,1,smooth(.55,1,turn));o.flash=h>0?exp(-7*h):0;
    if(h>0){const s=exp(-8.5*h)*cos(24*h);o.sz=1-.42*s;o.sx=1+.13*s;o.z-=.10*kick(h,20,.3)}
    /* every landing shakes the ones already there, the farther the later */
    for(let j=0;j<4;j++){const n=abs(i-j);if(!n)continue;const s=t-hitAt(j)-n*.055,m=(h>-.02?1:0)*Math.pow(.62,n-1);o.z+=.16*kick(s,17,.24)*m;o.y+=.045*kick(s,19,.22)*m;o.yaw+=(i<j?1:-1)*.17*kick(s,14,.22)*m;o.roll+=(i<j?1:-1)*.045*kick(s,15,.22)*m}
  }else{const s=spring(t-SOFT.go[i],7.4,.72),k=1-s;o.z=-3.4*k;o.y=-.5*k*(1-.3*k);o.yaw=-2.3*k;o.pitch=-.5*k;o.a=smooth(SOFT.go[i],SOFT.go[i]+.26,t);o.hot=.22*(1-smooth(0,.5,t-SOFT.go[i]))}
  return o}
function shake(){const o={x:0,y:0,r:0,k:0};if(!intro||!intro.live||NY.reduce)return o;
  for(let i=0;i<4;i++){const h=intro.t-hitAt(i),m=[.7,.75,.85,1.25][i];if(h<=0)continue;o.x+=m*.020*exp(-6.5*h)*sin(47*h+i*2);o.y+=m*.026*exp(-6.5*h)*sin(39*h+1+i);o.r+=m*.011*exp(-6*h)*sin(33*h+i);o.k+=m*.035*exp(-7*h)*cos(25*h)}return o}

function scene(){
  const f=view.fly,calm=NY.reduce?0:idle*(1-f),st=NY.reduce?0:1,sk=shake(),here=st*(1-smooth(0,.55,f));
  const a=(tilt.x*.17+calm*.055*sin(clock*.42))*here,b=BELOW*(1-smooth(0,.6,f))+(-tilt.y*.09+calm*.028*sin(clock*.33+1))*here;
  let C=rot(b,a,0),E=app(C,[0,0,CAM*(1-.012*calm*sin(clock*.27))]),c=[pp[0],pp[1]],fl=F*(1+sk.k);
  if(f>0){
    /* on towards the 0 and through it: its place on the screen goes to the middle, the distance shrinks at an even rate, the lens opens */
    const Z=A[1],v=inv(C,[Z[0]-E[0],Z[1]-E[1],Z[2]-E[2]]),d0=-v[2],w=1-smooth(0,.62,f),e=mix(f,f*f,.3),wide=.5*Math.max(W,H)/Math.tan(.9),end=.8*.32*wide/Math.hypot(W,H);
    fl=F*Math.pow(wide/F,smooth(.12,.95,f));const d=d0*Math.pow(end/d0,e),X=F*v[0]/d0*w,Y=F*v[1]/d0*w;
    E=[0,1,2].map(j=>Z[j]+C[6+j]*d-C[j]*X*d/fl-C[3+j]*Y*d/fl);c=[mix(pp[0],W/2,smooth(0,.6,f)),mix(pp[1],H/2,smooth(0,.6,f))];
    C=mul(C,rot(0,0,(W>H?.42:.2)*smooth(.15,1,f)*st))}
  if(sk.r){C=mul(C,rot(0,0,sk.r));c[0]+=sk.x*S;c[1]+=sk.y*S}
  const N=A.map(function(p,i){const o=numeralAt(i),y=toy[i],ph=i*1.7;
    return{i:i,a:o.a*fade,O:[p[0]+o.x,p[1]+o.y+calm*.010*sin(clock*.8+ph),p[2]+o.z+y.z+calm*.02*sin(clock*.6+ph)],hot:o.hot,flash:o.flash,lamp:o.lamp,tail:o.tail,
      M:rot(o.pitch+calm*.03*sin(clock*.55+ph)+tilt.y*.07*here,restYaw(i)*(1-smooth(.1,.7,f))+o.yaw+y.s+calm*.045*sin(clock*.5+ph)+tilt.x*.12*here,o.roll),sc:[o.sx*(1+y.r*.07),o.sx*(1-y.r*.08),o.sz*(1+y.r*.05)]}});
  return{C:C,E:E,F:fl,c:c,N:N}}
/* a point of the world on the canvas, CSS px */
const project=(Z,w)=>{const v=inv(Z.C,[w[0]-Z.E[0],w[1]-Z.E[1],w[2]-Z.E[2]]),k=Z.F/Math.max(-v[2],.02);return[Z.c[0]+v[0]*k,Z.c[1]-v[1]*k]};

/* ---------- light from the fireworks ---------- */
const lights=[0,1,2,3].map(()=>({x:0,y:0,c:[0,0,0],t:0,p:[0,0,0]}));
const OWN=[[1,.10,.45],[.08,.55,1],[1,.55,.10],[.5,.18,1]];
function glow(Z,dt){
  let L=null;try{L=NY.sky&&NY.sky.lights&&NY.sky.lights()}catch(e){}
  const r=L&&L.length?cv.getBoundingClientRect():null,dist=Math.max(.8,inv(Z.C,Z.E)[2]-1.1);
  lights.forEach(function(l,i){l.t+=dt;let x,y,c;
    if(L){const s=L[i];if(!s){c=[0,0,0];x=l.x;y=l.y}else{x=s.x-r.left;y=s.y-r.top;const m=Math.max(s.r,s.g,s.b,1e-4),k=2.7*(1-exp(-m*1.6))/m;c=[s.r*k,s.g*k,s.b*k]}}
    else{const w=clock*.16+i*1.57,z=Math.pow(.5+.5*sin(clock*.7+i*2.4),2);x=W*(.5+.55*sin(w*1.3+i));y=H*(.36+.3*cos(w+i*2));c=OWN[i].map(v=>v*(NY.reduce?.8:.25+1.3*z))}
    if(Math.hypot(x-l.x,y-l.y)>70)l.t=0;l.x=x;l.y=y;l.c=c;
    const u=(x-Z.c[0])/Z.F*dist,v=(Z.c[1]-y)/Z.F*dist;l.p=[0,1,2].map(j=>Z.E[j]+Z.C[j]*u+Z.C[3+j]*v-Z.C[6+j]*dist)})}

/* ================= drawing ================= */
let live=false,wiped=false,dtLast=.016;
/* L, C: the fireworks' places and colours as the shader takes them */
const F32={L:new Float32Array(16),C:new Float32Array(12)},INK=INKS.map(c=>new Float32Array(c.map(lin).reduce((a,b)=>a.concat(b))));
function wipe(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
/* two small buffers for the glow */
function buffers(){
  const w=Math.max(8,Math.ceil(cv.width/GLOWS)),h=Math.max(8,Math.ceil(cv.height/GLOWS));if(small&&small.w===w&&small.h===h)return small;
  if(small){small.t.forEach(t=>gl.deleteTexture(t));small.f.forEach(f=>gl.deleteFramebuffer(f));gl.deleteRenderbuffer(small.d)}
  const s=small={w:w,h:h,t:[],f:[],d:gl.createRenderbuffer()};gl.bindRenderbuffer(gl.RENDERBUFFER,s.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
  for(let i=0;i<2;i++){const t=s.t[i]=gl.createTexture(),f=s.f[i]=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(!i)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,s.d)}
  return s}
const GLOWS=6;
function numerals(Z,order,kind){
  const u=P.body.u;
  order.forEach(function(g){if(g.a<=0)return;const p=parts[g.i],m=p[kind],o=Z.N.filter(n=>n!==g);
    gl.uniformMatrix3fv(u.uR,false,g.M);gl.uniform3fv(u.uO,g.O);gl.uniform3fv(u.uSc,g.sc);gl.uniform3fv(u.uC,INK[g.i]);gl.uniform1f(u.uHot,g.hot);gl.uniform1f(u.uFlash,g.flash);gl.uniform1f(u.uLamp,g.lamp);gl.uniform1f(u.uTail,g.tail);gl.uniform1f(u.uA,g.a);
    gl.uniform3fv(u.uNb,[].concat(...o.map(n=>n.O)));gl.uniform3fv(u.uNc,[].concat(...o.map(n=>GLOW[n.i].map(v=>v*n.a))));
    gl.bindTexture(gl.TEXTURE_2D,p.t);gl.bindVertexArray(m.va);gl.drawElements(gl.TRIANGLES,m.n,m.type,0)})}
function draw(){
  if(!A||!W)return;if(plain){sketch();return}if(!P||lost)return;
  if(!live||view.fly>=1){if(!wiped)wipe();wiped=true;return}
  wiped=false;const Z=scene(),order=Z.N.slice().sort((a,b)=>b.O[2]-a.O[2]);glow(Z,dtLast);
  let u=P.body.u;gl.useProgram(P.body.p);
  gl.uniformMatrix3fv(u.uV,false,[Z.C[0],Z.C[3],Z.C[6],Z.C[1],Z.C[4],Z.C[7],Z.C[2],Z.C[5],Z.C[8]]);gl.uniform3fv(u.uEye,Z.E);gl.uniform4f(u.uCam,Z.F*2/W,Z.F*2/H,2*Z.c[0]/W-1,1-2*Z.c[1]/H);
  lights.forEach(function(l,i){F32.L.set(l.p,i*4);F32.L[i*4+3]=.46*(1-exp(-3.2*(l.t+.05)));F32.C.set(l.c,i*3)});gl.uniform4fv(u.uL,F32.L);gl.uniform3fv(u.uLC,F32.C);
  gl.uniform2f(u.uLean,tilt.x*.10+.05*sin(clock*.31),-tilt.y*.10+.03*sin(clock*.23));gl.uniform1i(u.uH,0);gl.activeTexture(gl.TEXTURE0);
  const cyc=(clock%7)/2.2;gl.uniform1f(u.uKey,mix(-2.6,2.6,cyc));gl.uniform1f(u.uSweep,cyc<1&&!NY.reduce?.45*sin(PI*cyc)*idle:0);
  gl.uniform1f(u.uDots,S*DP>150?Math.min(170,S*DP/3):0);gl.uniform1f(u.uDeep,smooth(.35,.65,view.fly));gl.uniform1f(u.uBurst,.8*(1-.85*smooth(.4,.75,view.fly)));
  const s=buffers();
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.f[0]);gl.viewport(0,0,s.w,s.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.uGlow,1);numerals(Z,order,'small');gl.uniform1f(u.uGlow,0);
  wipe();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);numerals(Z,order,'fine');
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  u=P.blur.u;gl.useProgram(P.blur.p);gl.uniform1i(u.uTx,0);gl.uniform4f(u.uBox,-1,-1,1,1);gl.viewport(0,0,s.w,s.h);
  for(let i=0;i<2;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,s.f[1-i]);gl.bindTexture(gl.TEXTURE_2D,s.t[i]);gl.uniform2f(u.uStep,i?0:1/s.w,i?1/s.h:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  u=P.add.u;gl.useProgram(P.add.p);gl.uniform1i(u.uTx,0);gl.uniform4f(u.uBox,-1,-1,1,1);gl.uniform2f(u.uRes,cv.width,cv.height);gl.uniform1f(u.uK,.7*fade);gl.bindTexture(gl.TEXTURE_2D,s.t[0]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

/* ================= time ================= */
let on=false,raf=0,last=0,since=0,count=0,drawn=0,moved=false;
function step(dt){
  clock+=dt;since+=dt;
  if(!NY.reduce){tilt.vx+=((tilt.tx-tilt.x)*55-tilt.vx*12.5)*dt;tilt.vy+=((tilt.ty-tilt.y)*55-tilt.vy*12.5)*dt;tilt.x+=tilt.vx*dt;tilt.y+=tilt.vy*dt}
  toy.forEach(function(y){y.vs+=(-y.s*24-y.vs*6.4)*dt;y.s+=y.vs*dt;y.vr+=(-y.r*900-y.vr*6.5)*dt;y.r+=y.vr*dt;y.vz+=(-y.z*120-y.vz*10)*dt;y.z+=y.vz*dt});
  if(intro){if(NY.reduce){fade=smooth(0,.5,intro.t);if(intro.t>=.5)finish()}else if(intro.t>=(intro.live?LIVE:SOFT).end)finish()}
  if(!intro||intro.t>1.6)idle=Math.min(1,idle+dt/2)}
function finish(){const i=intro;intro=null;fade=1;moved=true;if(i)i.done()}
/* frames too long for a while: fewer pixels. If that does not help it was not the pixels, and they come back */
let seen=0,sum=0,was=0,good=0,top=1,fixed=false;
function pace(ms){
  if(ms>120||since<.6||view.fly>=1)return;sum+=ms;if(++seen<30)return;const avg=sum/seen;seen=sum=0;
  if(was){if(avg>was*.9){q=top=Math.min(1,q/.8);fixed=true;measure()}was=0;return}
  if(avg>19.5){good=0;if(q>.5&&!fixed){was=avg;q=top=q*.8;measure()}}
  else if(q<top&&!intro&&++good>=3){good=0;q=Math.min(top,q*1.25);measure()}}
function frame(now){
  raf=0;const ms=last?now-last:0;last=now;let dt=Math.min(ms,50)/1000;dtLast=dt;
  if(++count%12===0||!A)measure();
  if(intro)intro.t+=Math.min(ms,300)/1000;                     /* the sky's explosion runs in real time, so must this */
  while(dt>0){const h=Math.min(dt,1/240);step(h);dt-=h}
  if(on)pace(ms);
  /* breathing alone does not need every frame */
  const calm=!intro&&!moved&&abs(tilt.vx)+abs(tilt.vy)+toy.reduce((a,y)=>a+abs(y.vs)+abs(y.vr),0)<.02&&!lights.some(l=>l.c[0]+l.c[1]+l.c[2]>.05);
  if(now-drawn>(calm?28:12)||moved){draw();drawn=now;moved=false}
  if((on&&view.fly<1&&!NY.reduce)||intro)ask()}
function ask(){if(!raf&&cv)raf=requestAnimationFrame(frame)}
function start(){if(on||!ready)return;on=live=true;last=0;since=0;seen=sum=0;measure();ask()}
function stop(){on=false;if(intro)finish();if(raf){cancelAnimationFrame(raf);raf=0}last=0}

/* ================= hands ================= */
let held=null;
function listen(){
  addEventListener('pointermove',function(e){if(e.pointerType==='touch'||!W)return;tilt.tx=clamp(e.clientX/innerWidth*2-1,-1,1);tilt.ty=clamp(e.clientY/innerHeight*2-1,-1,1)},{passive:true});
  doc.documentElement.addEventListener('pointerleave',function(){tilt.tx=tilt.ty=0});
  addEventListener('touchstart',function(e){const t=e.touches[0];held={x:t.clientX,y:t.clientY}},{passive:true});
  addEventListener('touchmove',function(e){const t=e.touches[0];if(!held)return;tilt.tx=clamp((t.clientX-held.x)/110,-1,1);tilt.ty=clamp((t.clientY-held.y)/200,-.6,.6)},{passive:true});
  ['touchend','touchcancel'].forEach(k=>addEventListener(k,function(){held=null;tilt.tx=tilt.ty=0},{passive:true}));
  const O=window.DeviceOrientationEvent;let g0=null;
  if(NY.touch&&!NY.reduce&&O&&!O.requestPermission)addEventListener('deviceorientation',function(e){if(e.gamma===null||e.beta===null||held)return;const a=screen.orientation&&screen.orientation.angle||0,x=a===90?e.beta:a===270?-e.beta:e.gamma,y=a===90?-e.gamma:a===270?e.gamma:e.beta;
    if(!g0)g0=[x,y];g0[0]+=(x-g0[0])*.02;g0[1]+=(y-g0[1])*.02;tilt.tx=clamp((x-g0[0])/28,-.7,.7);tilt.ty=clamp((y-g0[1])/34,-.6,.6)});
  const again=function(){if(cv&&measure())draw()};
  if('ResizeObserver' in window){const o=new ResizeObserver(again);o.observe(cv);o.observe(slot)}addEventListener('resize',again);addEventListener('orientationchange',function(){setTimeout(again,60)});
  doc.addEventListener('visibilitychange',function(){last=0;if(doc.hidden&&intro)finish()})}
/* which numeral is under x, y (canvas CSS px); -1 none */
function under(x,y){const Z=scene();let best=-1,near=1e9;
  Z.N.forEach(function(g){const d=app(Z.C,[(x-Z.c[0])/Z.F,(Z.c[1]-y)/Z.F,-1]),o=inv(g.M,[0,1,2].map(j=>Z.E[j]-g.O[j])),r=inv(g.M,d);
    for(const z of[DZ*.7,0,-DZ*.7]){const t=(z-o[2])/r[2],px=o[0]+r[0]*t,py=o[1]+r[1]*t;if(t<=0||abs(px)>.58||abs(py)>.66)continue;if(shapes[g.i].flat[((py-Y0)/GH|0)*GX+((px-X0)/GH|0)]>-.15&&t<near){near=t;best=g.i}}});return best}
function poke(x,y){
  if(!ready||!A||view.fly>.4)return false;const i=under(x,y);if(i<0)return false;
  if(!NY.reduce){const p=project(scene(),A[i]);toy[i].s-=2*PI*(x<p[0]?1:-1);toy[i].vr+=26;toy[i].vz+=2.4;[i-1,i+1].forEach(j=>{if(toy[j]){toy[j].vr+=8;toy[j].vs+=(j<i?-1:1)*1.1}});ask()}
  return true}

/* ---------- without WebGL after all: the same wordmark, flat ---------- */
function sketch(){
  if(!plain.v){plain.v=doc.createElement('div');plain.v.setAttribute('aria-hidden','true');cv.style.visibility='hidden';cv.parentNode.insertBefore(plain.v,cv.nextSibling)}
  const b=cv.getBoundingClientRect(),s=slot.getBoundingClientRect(),k=two+','+s.width+','+s.height;if(plain.k!==k){plain.k=k;plain.v.innerHTML=svg(two);plain.v.firstChild.style.cssText='width:100%;height:100%;display:block;overflow:visible';plain.v.style.cssText='position:absolute;pointer-events:none;left:'+(s.left-b.left)+'px;top:'+(s.top-b.top)+'px;width:'+s.width+'px;height:'+s.height+'px'}
  plain.v.style.opacity=fade*(1-smooth(0,.5,view.fly));plain.v.style.transform='scale('+(1+view.fly*2.5)+')'}
function watch(){
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();lost=true;P=null;small=null;setTimeout(function(){if(lost&&!plain&&A){plain={};draw()}},350)});
  cv.addEventListener('webglcontextrestored',function(){setup().then(function(ok){if(!ok){if(!plain)plain={};draw();return}
    lost=false;if(plain){if(plain.v)plain.v.remove();plain=null;cv.style.visibility=''}wiped=false;draw()})})}

/* ================= the contract ================= */
NY.hero={
  prepare:function(canvas,box){
    if(cv)return Promise.resolve(ready);cv=canvas;slot=box;
    try{gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'})}catch(e){gl=null}
    if(!gl){cv=null;return Promise.resolve(false)}
    watch();
    return setup().then(async function(ok){if(!ok){cv=null;return false}
      /* a few hidden frames, spread out because the last minute is running meanwhile: the first real one has nothing left
         to compile, and the time they take picks the resolution to begin with */
      const rest=ms=>new Promise(r=>setTimeout(r,ms)),b=new Uint8Array(4),hidden=()=>{live=true;draw();live=false};
      measure(true);hidden();const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
      for(let i=0;i<60&&f&&gl.clientWaitSync(f,0,0)===gl.TIMEOUT_EXPIRED;i++)await rest(16);
      let t=1e3;for(let i=0;i<3&&t>9;i++){await rest(30);if(lost)break;const a=performance.now();hidden();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);t=Math.min(t,performance.now()-a)}
      if(t>13&&t<1e3){q=clamp(Math.sqrt(13/t),.65,1);measure(true)}
      wipe();ready=true;listen();return true})},
  intro:function(o){
    if(!ready||!measure())return Promise.resolve();if(intro)finish();idle=0;
    return new Promise(function(done){intro={t:0,live:!!(o&&o.live),done:done};fade=NY.reduce?0:1;live=true;last=0;draw();ask()})},
  /* the opening of the 0 */
  rest:function(){if(!ready)return{x:0,y:0,w:0,h:0};if(!A)measure(true);const f=view.fly,i=intro;view.fly=0;intro=null;const Z=scene(),g=Z.N[1];view.fly=f;intro=i;const p=(x,y)=>{const u=app(g.M,[x,y,0]);return project(Z,[u[0]+g.O[0],u[1]+g.O[1],u[2]+g.O[2]])},a=p(-.16,.247),b=p(.16,-.247);return{x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:abs(b[0]-a[0]),h:abs(b[1]-a[1])}},
  pose:function(p){const f=clamp(p&&p.fly||0,0,1);if(f===view.fly)return;view.fly=f;live=moved=true;ask()},
  start:start,stop:stop,poke:poke,svg:svg};
})();
