/* New Year 2027 · the crossing: the people in the square, and the foil in the air.

   people   24 cut-outs (17 people seen from behind, 7 raised arms) modelled and rendered once, each lit by three lamps kept apart: from the sky in front, from the
            left, from the right; plus a light from behind. The shader mixes them with what is really shining at that spot of the street now, so a red shell on the
            left draws a red line along the left side of every head. Files: cross/crowd-{f,l,r,a,b}.webp (one grey plane each: front, left, right, coverage, back),
            crowd-m.webp (what is what: red coat, green hat and scarf, blue skin, black hair, white the screen of a phone); -s: half size, for phones.
   near     whoever stands close to the lens is drawn again in order, with soft edges (out of focus); everybody else goes through the depth buffer with covered samples.
   foil     each flake is a mirror on a closed-form flight; what it shows is the colour of the screen or the shell it happens to point at. */
(function(){
'use strict';
const NY=window.NY=window.NY||{};
/* cut-outs: name, place in the sheet (x y w h, from the bottom), place on the person in metres (left, bottom, width, height); arms start at the shoulder */
const SHEET=/*SHEET*/Math.min(innerWidth,innerHeight)<600?[['man1',.32324,.33984,.16309,.21387,-.31923,.89962,.675,.88269],['woman1',.66016,.33984,.15137,.21094,-.34423,.89962,.625,.87115],['parka',.50879,.00879,.16504,.24023,-.33654,.89962,.68269,.99423],['bobble',.68262,.00879,.14941,.22461,-.27115,.89962,.61731,.92692],['man2',.82031,.33984,.16406,.20703,-.32885,.89962,.67692,.85769],['bunny',.00879,.56348,.15332,.20703,-.31346,.89962,.63462,.85769],['curls',.84082,.00879,.14844,.22168,-.32885,.89962,.61538,.91538],['pony',.4082,.56348,.14648,.20605,-.26538,.89962,.60385,.85385],['quilt',.49512,.33984,.15625,.21387,-.31923,.89962,.64615,.88269],['pack',.16406,.33984,.15039,.21484,-.30385,.89962,.62115,.88654],['shawl',.73438,.56348,.15137,.20508,-.30769,.89962,.62692,.84615],['bob',.00879,.33984,.14648,.21484,-.32885,.89962,.60577,.89038],['party',.19043,.00879,.1543,.25977,-.31731,.89923,.63846,1.075],['capman',.56348,.56348,.16211,.20508,-.36923,.89962,.66923,.84808],['stars',.35352,.00879,.14648,.24707,-.26346,.89923,.60385,1.02115],['pair',.1709,.56348,.22852,.20703,-.47538,.89808,.94615,.85769],['child',.00879,.00879,.17285,.32227,-.35654,.89885,.71538,1.33077],['a_phone',.22949,.7793,.04883,.14453,-.07885,.01846,.20192,.59615],['a_phone2',.12402,.7793,.04395,.15918,-.06538,.01846,.18077,.65962],['a_open',.00879,.7793,.0498,.16211,-.07692,.01846,.20769,.66923],['a_fist',.17676,.7793,.04395,.14941,-.06923,.01846,.18269,.61731],['a_vee',.06738,.7793,.04785,.16113,-.06538,.01846,.19615,.66731],['a_mitten',.89453,.56348,.0459,.16211,-.06538,.01846,.19038,.67115],['a_two',.28711,.7793,.15137,.12305,-.31308,.01923,.62692,.50962]]:
  [['man1',.32324,.33936,.16309,.21338,-.31923,.89962,.675,.88269],['woman1',.66016,.33936,.15137,.21045,-.34423,.89962,.625,.87115],['parka',.5083,.00879,.16504,.24023,-.33654,.89962,.68269,.99423],['bobble',.68213,.00879,.14941,.22412,-.27115,.89962,.61731,.92692],['man2',.82031,.33936,.16357,.20752,-.32885,.89962,.67692,.85769],['bunny',.00879,.56348,.15332,.20752,-.31346,.89962,.63462,.85769],['curls',.84033,.00879,.14893,.22119,-.32885,.89962,.61538,.91538],['pony',.40869,.56348,.146,.20654,-.26538,.89962,.60385,.85385],['quilt',.49512,.33936,.15625,.21338,-.31923,.89962,.64615,.88269],['pack',.16406,.33936,.15039,.21436,-.30385,.89962,.62115,.88654],['shawl',.73389,.56348,.15137,.20459,-.30769,.89962,.62692,.84615],['bob',.00879,.33936,.14648,.21533,-.32885,.89962,.60577,.89038],['party',.19043,.00879,.1543,.25977,-.31731,.89923,.63846,1.075],['capman',.56348,.56348,.16162,.20508,-.36923,.89962,.66923,.84808],['stars',.35352,.00879,.146,.24707,-.26346,.89923,.60385,1.02115],['pair',.1709,.56348,.229,.20752,-.47538,.89808,.94615,.85769],['child',.00879,.00879,.17285,.32178,-.35654,.89885,.71538,1.33077],['a_phone',.22949,.77979,.04883,.14404,-.07885,.01846,.20192,.59615],['a_phone2',.12402,.77979,.04395,.15967,-.06538,.01846,.18077,.65962],['a_open',.00879,.77979,.05029,.16162,-.07692,.01846,.20769,.66923],['a_fist',.17676,.77979,.04395,.14941,-.06923,.01846,.18269,.61731],['a_vee',.06787,.77979,.04736,.16113,-.06538,.01846,.19615,.66731],['a_mitten',.89404,.56348,.0459,.16211,-.06538,.01846,.19038,.67115],['a_two',.28711,.77979,.15137,.12305,-.31308,.01923,.62692,.50962]]/*END*/;
const COAT='17181d 1d2a4a 33363f 17181d 3c402b 7d5c39 531824 d8262e 2456d6 f2b62a e8dcc6 14716f c82a74 e2631f 7d828c 5b35b5 e7a6b4 1f4d3a'.split(' '),
  WEAR='e8352b f0b83a e9dcc4 1fa9d6 e02f7c 1fa868 2f5fdc ea6f1c 6b3ad6 c9cbd2 24262e 7d1c34'.split(' '),HAIR='14100e 1d1410 2b1a12 4f3220 6e2f18 b98d55 8b8a88 24140e'.split(' ');
const FOIL='FFC53D FFC53D FF2E88 FF2E88 16C7FF 7A3DFF FF3B30 1FD17A 2F6BFF FF7A1A E8E6F0 FFE9A8'.split(' ');

(NY.crossParts=NY.crossParts||{}).crowd=function(R){
  const gl=R.gl,{mix,smooth,clamp}=R,small=R.small,T=R.T,X={},ids={};let P=null,F=null,K=null,Q=null,ground=null,A=null,B=null,far=null,near=null,foil=null,glint=null,list=[],nNear=0,mid=0,total=0,nFoil=0;
  SHEET.forEach((s,i)=>ids[s[0]]=i);const ARM=SHEET.findIndex(s=>s[0].slice(0,2)==='a_');

  /* ================= who stands where ================= */
  const SHORTS=['man1','woman1','parka','bobble','man2','bunny','curls','pony','quilt','pack','shawl','bob','party','capman','stars'],
    ODDS=[1.3,1.4,1.1,1.3,1.2,.8,.9,1,1.1,.9,.7,.9,0,1,0],SUM=ODDS.reduce((a,b)=>a+b),FEM={woman1:1,bobble:1,bunny:1,pony:1,shawl:1,bob:1,stars:1};
  async function people(){
    const r=R.rng(2027),o=[],put=(x,z,name,size,c,arms,wild)=>{
      const flip=r()<.5?64:0,seed=r()*100,k=c||[r()*COAT.length|0,COAT.length+(r()*WEAR.length|0),COAT.length+WEAR.length+(r()*HAIR.length|0)],w=wild===undefined?r():wild;
      const one=(id,fl,dx,dy,time)=>o.push([x,z,size,id+fl,seed,dx,dy,r(),k[0],k[1],k[2],w,time[0],time[1],time[2],time[3]]);
      one(ids[name],flip,0,0,[0,99,99,99]);const wide=FEM[name]?.155:.176;
      (arms||[]).forEach(a=>{const two=a[0]==='a_two',s=a[1]||1;one(ids[a[0]],s<0?64:0,two?0:s*wide,FEM[name]?1.405:1.42,a[2])})};
    /* what the hands do: [up, down, up again, down again] in seconds */
    const cheer=()=>{const q=r(),a=q<.45?[1.9+r()*1.2,4.5+r()*3]:q<.8?[9.1+r()*.6,10.9+r()*.6]:[4+r()*4,8+r()*3];return a.concat([13.12+r()*.55,16.2+r()*7])},film=()=>r()<.55?[2.6+r()*6,11.3+r()*.8,12.6+r()*2.2,30]:[2.8+r()*7,30,99,99],late=()=>[99,99,13.5+r()*1.6,30];
    const CH=['a_open','a_fist','a_vee','a_mitten','a_open','a_open'],PH=['a_phone','a_phone2'];
    const some=()=>{const q=r(),s=r()<.5?-1:1;if(q<.15)return[[PH[r()*2|0],s,film()]];if(q<.21)return[['a_two',1,film()]];if(q<.34)return[[CH[r()*6|0],s,cheer()]];if(q<.44){const c=cheer(),n=CH[r()*6|0];return[[n,1,c],[n,-1,c.map(v=>v+.04)]]}return q<.50?[[PH[r()*2|0],s,late()]]:null};
    /* the ones around us are cast by hand: x, z, who, how tall, [coat, wear, hair], arms */
    const c=(a,b,d)=>[a,COAT.length+b,COAT.length+WEAR.length+d];
    [[-1.34,3.30,'pair',1.03,c(5,0,3),null],[1.62,2.95,'child',1.0,c(1,1,2),null],[.52,3.55,'bobble',1.0,c(7,2,3),null],[-.40,3.72,'man1',1.02,c(1,7,0),[['a_phone',1,[3.4,11.2,13.7,30]]]],
     [1.06,4.05,'woman1',.985,c(10,0,4),null],[-2.35,3.75,'parka',1.03,c(3,9,0),[['a_open',-1,[2.2,6.5,13.2,17.4]]]],[2.62,3.65,'curls',1.02,c(8,1,0),[['a_two',1,[4.2,30,99,99]]]],
     [-3.35,3.05,'pony',1.0,c(12,4,1),[['a_vee',1,[9.2,11.1,13.3,19]]]],[3.55,3.15,'man2',1.05,c(5,6,2),null],[0.08,2.55,'party',.99,c(2,1,3),[['a_fist',-1,[9.3,11,13.2,16.4]]]],[-.92,2.35,'stars',.98,c(9,1,5),[['a_phone2',-1,[5.4,30,99,99]]]],
     [.98,2.05,'capman',1.03,c(17,10,1),[['a_open',1,[9.15,11,13.15,17]],['a_open',-1,[9.2,11,13.2,17]]]],[-1.98,2.1,'bobble',1.0,c(16,4,2),[['a_mitten',1,[99,99,13.3,17.8]]]],[2.18,1.75,'pack',1.02,c(4,0,3),null],[-.18,1.3,'quilt',1.0,c(13,0,0),[['a_phone2',1,[6.4,30,99,99]]]]]
      .forEach(a=>put(a[0],a[1],a[2],a[3],a[4],a[5],.8));
    const cast=o.filter(a=>(a[3]&63)<ARM).map(a=>[a[0],a[1]]);
    const props=[[-11,-34],[12,-52],[-9,-74]],W=z=>(R.street?R.street(z):33+Math.min(0,z+10)*.09)-1.2,q=R.A<1?.75:1.7;
    let t0=performance.now();const seen=o.filter(a=>(a[3]&63)<ARM).map(a=>[a[0],a[1],SHEET[a[3]&63][0]]);for(let z=13.4;z>-134;){const g=z>-8?.58:z>-30?mix(.80,.62,(z+30)/22):1.06,gap=small?g*1.32:g,w=W(z),see=Math.max(6,(16-z)*q);
      for(let x=-Math.min(w,see)+r()*gap;x<Math.min(w,see);x+=gap*(.8+.5*r())){const px=x,pz=z+(r()-.5)*gap*.8;if(r()<.07)continue;
        if(pz<-96.5&&pz>-115.5&&Math.abs(px)<9.4)continue;if(props.some(p=>Math.hypot(px-p[0],pz-p[1])<1.3))continue;
        if(pz<4.6&&pz>.9&&cast.some(k=>Math.hypot(k[0]-px,(k[1]-pz)*1.2)<.60))continue;if(pz<4.3&&pz>2.4&&Math.abs(px)<.9)continue;
        let n;const u=r();if(u<.022)n='pair';else if(u<.034)n='child';else{let k=0;do{let v=r()*SUM,i=0;while((v-=ODDS[i])>0&&i<14)i++;n=SHORTS[i]}while(k++<9&&seen.some(s=>s[2]===n&&Math.abs(s[1]-pz)<1.9&&Math.abs(s[0]-px)<2.1))}seen.push([px,pz,n]);if(seen.length>(pz>-6?260:2))seen.shift();
        const dark=r()<.72;put(px,pz,n,(FEM[n]?.955:1.0)*(1+(r()+r()-1)*.065),[dark?r()*7|0:7+(r()*11|0),COAT.length+(r()*WEAR.length|0),COAT.length+WEAR.length+(r()*HAIR.length|0)],n==='pair'||n==='child'?null:some())}
      z-=gap*(z>-30?.92:1.15);if(performance.now()-t0>9){await R.nap();t0=performance.now()}}
    o.forEach(a=>a.k=a[1]-((a[3]&63)>=ARM?.1:0));o.sort((a,b)=>b.k-a.k);return o}

  /* ================= shaders ================= */
  const ARR=`float arrive(vec2 p){vec2 q=vec2(abs(p.x)-uPage.x,abs(p.y+11.)-11.);float o=length(max(q,vec2(0))),i=length(vec2(p.x/uPage.x,(p.y+11.)/11.));return o>0.?1.19+(o<50.?-log(1.-o/60.)/1.9:.943+(o-50.)/70.):1.17+.16*i;}`;
  const PV=(sky,NS)=>`${sky}
  layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;layout(location=3) in vec4 d;
  /* a: x, z, height factor, cut-out (+64: mirrored); b: seed, shoulder, chance; c: colours, how wild; d: arm up, down, up, down */
  uniform vec4 uS[${NS}],uQ[${NS}],uMove,uWay,uPage;uniform vec3 uCol[40],uSL[8],uSR[8];uniform int uRows;uniform float uNum;uniform vec4 uPh[3];uniform vec4 uSee;
  /* uMove: bounce, sway, jump, tiptoe; uWay: pass (0 all, 1 near), near distance, blur, feet; uPage: half width of the page; uSee: where the phones look on the last picture, its size */
  out vec2 vU;out vec3 vM;flat out vec3 cC,cW,cH,cS,lF,lL,lR,lB,vFog;flat out vec4 vK;flat out vec4 vP;flat out vec2 vPh;flat out vec3 vGl;flat out vec3 vL2;
  ${ARR}
  float up(float t,float a){float u=clamp((t-a)/.42,0.,1.);return u*u*(3.-2.*u)*(1.+.10*sin(u*3.14159)*step(u,.999));}
  void main(){
    float t=uEye.w,z=a.z;int id=int(a.w+.5);float fl=id>63?-1.:1.;id&=63;bool arm=id>=${ARM};vec4 q=uQ[id],s=uS[id];gl_Position=vec4(2.,2.,2.,1.);
    float seed=b.x;vec2 at=a.xy;float dz=uEye.z-a.y,dx=a.x-uEye.x,cl=(id==${ids.pair}?.98:.62+.22*fract(seed*1.7))*smoothstep(3.3,1.25,dz)*step(-1.5,dz);if(abs(dx)<cl)at.x=uEye.x+(dx<0.?-cl:cl);        /* they make room for the camera */
    vec2 to=uEye.xz-at;float D=length(to);if(uWay.x<.5?D<uWay.y:D>=uWay.y)return;if(D<.42)return;vec2 dh=to/D;
    float ta=arrive(a.xy)+fract(b.x*7.7)*.30;if(t<=ta)return;
    int k=gl_VertexID;vec2 g=vec2(float(k&1),float(k>>1)/float(uRows));                                     /* a strip of uRows pieces, bottom to top */
    float lv=1.;if(arm){lv=up(t,d.x)*(1.-up(t,d.y))+up(t,d.z)*(1.-up(t,d.w));if(lv<.02)return;}
    vec2 p,uv=g;bool foot=uWay.w>.5&&!arm&&k<2;
    if(uWay.w>.5&&!arm)uv.y=k<2?.012+q.y/q.w:mix(.012,1.,float((k>>1)-1)/float(uRows-1));
    p=vec2(q.x+uv.x*q.z,foot?0.:q.y+uv.y*q.w);vM=vec3(p,arm?1.:0.);vL2=id==${ids.pair}?vec3(-.17,.215,.80):vec3(0.,0.,mix(.70,.82,fract(b.x*4.1)));
    float w=c.w,ph=seed*6.2832,beat=t+.09*sin(seed*9.)+a.x*.004;
    if(arm){float sw=(.10+.13*w)*uMove.x*sin(beat*PI*(1.+floor(w*2.))+ph)+uMove.y*.20*sin(t*1.5708+a.x*.12+a.y*.05);if(id==${ARM}||id==${ARM+1}||id==${ids.a_two})sw=sw*.22+.02*sin(t*1.3+ph);
      float an=fl*(.45*(1.-lv))*-1.+sw,cs=cos(an),sn=sin(an);p.x*=fl;p=vec2(p.x*cs+p.y*sn,p.y*cs-p.x*sn);p.y=p.y*(.72+.28*lv)-(1.-lv)*.62;p+=vec2(b.y,b.z);}
    else p.x*=fl;
    float h=max(p.y,0.),hop=uMove.x*(.018+.035*w)*abs(sin(beat*PI+.35*sin(ph)))+uMove.z*step(.45,w)*.12*max(0.,sin(beat*TAU*1.02+ph*.6));
    p.y+=hop+uMove.w*.03*smoothstep(.3,1.,h);p.x+=h*h*(.018*sin(t*(.6+.5*w)+ph)+.030*uMove.x*(w-.3)*sin(beat*PI+ph)+uMove.y*.030*sin(t*1.5708+a.x*.12+a.y*.05-.4));p.y*=1.+.004*sin(t*1.7+ph);p*=z;
    /* up from the ground like a figure in a pop-up book, a little too far, and back */
    float u=clamp((t-ta)/.58,0.,1.),pop=1.5708*(1.-(1.+2.2*pow(u-1.,3.)+1.2*pow(u-1.,2.)));if(u>=1.)pop=0.;
    float el=atan(max(uEye.y-1.6,0.),D),tilt=pop+max(0.,el-.06)*.8;vec3 rt=vec3(dh.y,0.,-dh.x),bk=vec3(-dh.x,0.,-dh.y);
    vec3 base=vec3(at.x,0.,at.y),pw=base+rt*p.x+(vec3(0.,1.,0.)*cos(tilt)+bk*sin(tilt))*p.y+(arm?bk*.09*z:vec3(0.));
    gl_Position=uVP*vec4(pw,1.);vU=s.xy+uv*s.zw;
    /* light at this spot */
    vec3 o=base+vec3(0.,1.55*z,0.);vec3 vL=-rt;float zi=clamp((10.-a.y)/16.,0.,6.999);int i0=int(zi);float zf=zi-float(i0),xr=clamp(a.x/30.,-1.,1.);
    vec3 sl=mix(uSL[i0],uSL[i0+1],zf)*(1.-.45*xr),sr=mix(uSR[i0],uSR[i0+1],zf)*(1.+.45*xr),ah=(uSL[6]+uSR[6]+uSL[4]+uSR[4])*.25;
    lL=lamps(o,normalize(vL+vec3(0.,.35,0.)+bk*.25),.12)*1.25+sl*1.25;lR=lamps(o,normalize(rt+vec3(0.,.35,0.)+bk*.25),.12)*1.25+sr*1.25;
    lF=lamps(o,normalize(bk*.72+vec3(0.,.70,0.)),.10)*1.35+ah*.55+uAmb.rgb*1.6;lB=lamps(o,normalize(-bk+vec3(0.,.5,0.)),.45)*.30+(sl+sr)*.13+uAmb.rgb*1.3;
    vec3 nl=mix(vec3(1.,.42,.26),mix(vec3(1.,.66,.28),vec3(.42,.34,1.),smoothstep(-.1,.8,a.x/18.)),smoothstep(-1.,-.1,a.x/18.))*uNum/(1.+dot(at-vec2(0.,-40.),at-vec2(0.,-40.))/6000.);lF+=nl;lL+=nl*.22;lR+=nl*.22;
    float hit=exp(-(t-ta)*2.1)*smoothstep(4.5,2.,t);lF+=vec3(1.,.86,.66)*hit*1.5;lL+=vec3(.55,.30,.95)*hit*.7;lR+=vec3(.20,.62,1.)*hit*.7;lB+=vec3(.75,.55,.85)*hit*.8;      /* the ring of light goes through them */
    vec3 tmp=vL;if(fl<0.){tmp=lL;lL=lR;lR=tmp;}
    cC=uCol[int(c.x+.5)];cW=uCol[int(c.y+.5)];cH=uCol[int(c.z+.5)];float sk=fract(seed*7.31);cS=sk<.30?vec3(.46,.25,.16):sk<.55?vec3(.36,.18,.11):sk<.75?vec3(.22,.105,.06):sk<.88?vec3(.09,.045,.028):vec3(.52,.31,.22);
    if(fract(seed*3.17)<.34)cS=fract(seed*5.7)<.5?vec3(.03,.032,.04):cW*.8;
    float px=1./(D*uView.w),tpm=s.z*${small?'1024.':'2048.'}/q.z/z;                                         /* pixels and texels in a metre here */
    vK=vec4(log2(max(tpm/px*max(1.,uWay.z*(1./D-.12)/uView.w),.001)),uWay.z*(1./D-.12)*D*tpm,seed,D);
    int j=id==${ARM}?0:id==${ARM+1}?1:id==${ids.a_two}?2:-1;vP=vec4(0.);vPh=vec2(1.);vGl=vec3(0.);if(j>=0){vP=uPh[j];float two=j==2?1.:0.;vPh=two>.5?vec2(.0698,.0333):vec2(.0342,.0708);
      vGl=(lF*.8+vec3(.05,.07,.14)*2.+(sl+sr)*.5)*(.9+.5*fract(seed*2.3));}
    float fg=exp(-D*.0035);vFog=${sky?'nightSky(-vec3(dh.x,0.,dh.y))':'vec3(.010,.010,.028)'}*(1.-fg);lF*=fg;lL*=fg;lR*=fg;lB*=fg;}`;
  const PF=`uniform sampler2D uA,uB,uLast,uGlowT;uniform vec4 uWay,uSee;in vec2 vU;in vec3 vM;flat in vec3 cC,cW,cH,cS,lF,lL,lR,lB,vFog;flat in vec4 vK;flat in vec4 vP;flat in vec2 vPh;flat in vec3 vGl;flat in vec3 vL2;out vec4 o;
  void main(){vec4 A,B;
    if(uWay.x>.5){vec2 e=vec2(max(vK.y,0.)*.55/${small?'1024.':'2048.'});float l=min(vK.x,5.);A=(textureLod(uA,vU+e*vec2(.38,.92),l)+textureLod(uA,vU+e*vec2(-.92,.38),l)+textureLod(uA,vU+e*vec2(-.38,-.92),l)+textureLod(uA,vU+e*vec2(.92,-.38),l))*.25;B=textureLod(uB,vU,max(l-1.,0.));}
    else{float l=min(vK.x,${small?'3.6':'4.4'});A=textureLod(uA,vU,l);B=textureLod(uB,vU,max(l-1.,0.));}
    float al=A.a;if(uWay.x<.5){al=clamp((al-.46)/max(fwidth(al),.02)+.5,0.,1.);if(al<.08)discard;}else if(uWay.x<1.5){if(al<.94)discard;al=1.;}else if(al<.012||al>=.94)discard;
    if(vM.z<.5&&vM.y<vL2.z){                                                                     /* below the hem: two dark legs, and shoes */
      float x=abs(vM.x-vL2.x)<abs(vM.x-vL2.y)?vM.x-vL2.x:vM.x-vL2.y,r=mix(.056,.088,smoothstep(.05,.80,vM.y))+.016*smoothstep(.10,.03,vM.y),d=(abs(x)-mix(.105,.088,vM.y))/r,n=d*sign(x);
      al=clamp((1.-abs(d))/max(fwidth(d),.02)+.5,0.,1.);if(al<.08||(uWay.x==1.&&al<.94))discard;vec3 c=mix(vec3(.012,.014,.022),vec3(.030,.034,.050),fract(vK.z*2.9))*(lB+(lL*max(-n,0.)*n*n+lR*max(n,0.)*n*n)*1.4)*mix(.35,1.,vM.y);
      o=uWay.x>1.5?vec4((c+vFog)*al,al):vec4(c+vFog,uWay.x>.5?1.:al);return;}
    float ia=1./max(A.a,.04);vec3 e=min(A.rgb*ia,vec3(1.));e*=e*1.25;vec4 b=min(B*ia,vec4(1.));b.a*=b.a*1.25;
    float sc=smoothstep(.35,.9,min(b.r,min(b.g,b.b)));vec3 m=max(b.rgb-sc,vec3(0.));float r=max(0.,1.-m.r-m.g-m.b);vec3 alb=cC*m.r+cW*m.g+cS*m.b+cH*r*(1.-sc)+.012;
    float low=vM.z>.5?1.:mix(.16,1.,smoothstep(1.02,1.50,vM.y));                                          /* it is dark down between the bodies */
    vec3 li=lF*e.r+lL*e.g+lR*e.b,ed=pow(e,vec3(3.5)),c=(alb*(li*2.1+lB*b.a*.7)+(alb*2.2+.15)*(lF*ed.r*2.3+(lL*ed.g+lR*ed.b)*1.35))*low;
    if(sc>.01){vec2 q=vM.xy-vP.xy;q=vec2(q.x*vP.z-q.y*vP.w,q.x*vP.w+q.y*vP.z)/vPh;                       /* a phone: the picture this very camera took a moment ago */
      vec3 v=vGl;if(vK.w<16.&&uSee.z>.5){vec2 z=vPh.x>vPh.y?vec2(.30,.30*vPh.y/vPh.x*uView.x):vec2(.40*vPh.x/vPh.y/uView.x,.40);vec2 w=uSee.xy+vec2(fract(vK.z*3.3)-.5,fract(vK.z*5.1)-.35)*vec2(.10,.12)+q*z;
        vec2 h=z*.05;vec3 s=(texture(uLast,w+h*vec2(.5,.2)).rgb+texture(uLast,w+h*vec2(-.5,-.2)).rgb+texture(uLast,w+h*vec2(.2,-.5)).rgb+texture(uLast,w+h*vec2(-.2,.5)).rgb)*.25;s=min(s,vec3(9.))+texture(uGlowT,w).rgb*.35;v=mix(s*1.7+vec3(.02,.025,.05),vGl,smoothstep(9.,16.,vK.w));
        vec2 y=vPh.x>vPh.y?vec2(q.x-.84,q.y*vPh.y/vPh.x):vec2(q.x*vPh.x/vPh.y,q.y+.84);float d=length(y);v=mix(v,vec3(1.3),smoothstep(.012,0.,abs(d-.075)-.008));v=mix(v,vec3(2.2,.10,.08),smoothstep(.012,0.,d-.045));}
      c=mix(c,v,sc);}
    o=uWay.x>1.5?vec4((c+vFog)*al,al):vec4(c+vFog,al);}`;
  /* one grey plane into one channel of the sheet */
  const CF='in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec4 uC;void main(){vec4 a=texture(uT,uv);o=uC.w>1.5?vec4(a.rgb,0.):vec4(a.r);}';

  /* between so many legs no light reaches the ground */
  const QV=ar=>`layout(location=0) in vec2 a;out vec2 w;uniform vec4 uPage;void main(){w=a;gl_Position=uVP*vec4(a.x,.025,a.y,1.);}`,
    QF=ar=>`in vec2 w;out vec4 o;uniform vec4 uPage;${ar}void main(){float t=uEye.w-arrive(w)-.12,k=smoothstep(0.,.35,t)*.90;if(k<.01)discard;o=vec4(vec3(.004,.004,.008)*k,k);}`;
  /* flashes of cameras in the dark */
  const GV=`layout(location=0) in vec4 a;out vec2 q;flat out vec3 c;uniform vec4 uMove;void main(){gl_Position=vec4(2.,2.,2.,1.);float t=uEye.w,k=floor(t*2.2+a.w),f=fract(t*2.2+a.w);if(hash(vec2(k,a.w*77.))>uMove.x||f>.16)return;
    vec2 j=vec2(hash(vec2(k,a.w*31.)),hash(vec2(k+7.,a.w*13.)))-.5;vec3 p=vec3(a.x+j.x*9.,1.72+j.y*.5,a.y+j.y*12.);q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 h=uVP*vec4(p,1.);float d=distance(uEye.xyz,p),r=max(3.,(.10/d+.0035)/uView.w);h.xy+=q*r*h.w*2./uView.yz;gl_Position=h;c=vec3(1.,.97,.92)*mix(16.,0.,f/.16)*exp(-d*.006);}`,
    GF='in vec2 q;flat in vec3 c;out vec4 o;void main(){float d=length(q);if(d>1.)discard;float s=max(0.,1.-abs(q.x*q.y)*22.)*(1.-d);o=vec4(c*(exp(-d*d*9.)+s*s*.35),0.);}';

  /* ================= foil ================= */
  const FV=glow=>`${glow}
  layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;layout(location=3) in vec4 d;
  /* a: from where, when; b: velocity, drag; c: half size, fall, seed; d: colour, turns (<0: rocks), how early it is gone, tissue */
  uniform vec3 uCol[12],uSL[8],uSR[8];uniform vec4 uAir;                                            /* how much foil there is, blur, shutter, - */
  out vec2 q;flat out vec2 k;out vec4 vC;
  vec3 at(float t,out vec3 A,out vec3 B,out vec3 n){float z=c.w,s=z*TAU,w=abs(d.y),calm=smoothstep(.1,1.6,t),g=c.z;vec3 p=a.xyz+b.xyz*(1.-exp(-b.w*t))/b.w;p.y-=g*(t-.5*(1.-exp(-2.*t)));
    float yr=(fract(z*7.31)-.5)*1.7;yr+=yr<0.?-.2:.2;float y0=s*3.,y=y0+yr*t,th=w*t+s*5.;vec3 h=vec3(cos(y),0.,sin(y)),o=vec3(-h.z,0.,h.x);
    if(d.y<0.){float m=sin(th),L=g/w*1.6*calm;p+=h*(L*m);p.y+=.3*L*m*m;th=1.1*m;}else{p.xz+=g*(.2+.6*fract(z*3.7))*vec2(sin(y)-sin(y0),cos(y0)-cos(y))/yr;th+=.35*sin(2.*th);}
    p+=calm*vec3(.75*sin(p.y*.11+uEye.w*.33+a.z*.05)+.3*sin(p.y*.31+p.z*.1),.0,.7*cos(p.y*.09+uEye.w*.27+a.x*.06));
    float e=.6*sin(.9*t+s*5.)+(fract(z*13.1)-.5)*1.;A=o*cos(e)+vec3(0.,sin(e),0.);vec3 u=vec3(0.,cos(e),0.)-o*sin(e);B=h*cos(th)+u*sin(th);n=u*cos(th)-h*sin(th);return p;}
  void main(){gl_Position=vec4(2.,2.,2.,1.);float t=uEye.w-a.w;if(t<=0.)return;float on=smoothstep(0.,.08,uAir.x-d.z)*smoothstep(0.,.25,t+(dot(b.xyz,b.xyz)>1.?.2:0.));if(on<=0.)return;
    vec3 A,B,n,p=at(t,A,B,n);if(p.y<.05)return;vec3 v=uEye.xyz-p;float D=length(v);v/=D;vec4 h=uVP*vec4(p,1.);if(h.w<.22||abs(h.x)>h.w*1.25+.4||abs(h.y)>h.w*1.25+.4)return;
    vec2 hf=c.xy*on;vec4 ha=uVP*vec4(A*hf.x,0.),hb=uVP*vec4(B*hf.y,0.);vec2 R2=uView.yz*.5,pa=(ha.xy-h.xy/h.w*ha.w)/h.w*R2,pb=(hb.xy-h.xy/h.w*hb.w)/h.w*R2;                       /* half sides in pixels */
    vec3 x1,x2,x3;vec4 h0=h.w<9.?uVP*vec4(at(max(t-uAir.z,0.),x1,x2,x3),1.):vec4(0.);vec2 mv=h0.w>.1?(h.xy/h.w-h0.xy/h0.w)*R2*.5:vec2(0.);if(length(mv)>90.)mv*=90./length(mv);
    float bl=.62+max(0.,uAir.y*(1./h.w-.10))/uView.w,la=length(pa),lb=length(pb);if(la<.6)pa=la>1e-3?pa/la*.6:vec2(.6,0.);if(lb<.6)pb=lb>1e-3?pb/lb*.6:vec2(0.,.6);float ar0=max(la,.01)*max(lb,.01),sn=abs(pa.x*pb.y-pa.y*pb.x)/(length(pa)*length(pb));
    if(sn<.25)pb=vec2(-pa.y,pa.x)/length(pa)*max(length(pb)*sn,.6);la=length(pa);lb=length(pb);                              /* seen from its edge: keep a hair of width */
    vec2 r=vec2(bl/la+abs(dot(mv,pa))/(la*la),bl/lb+abs(dot(mv,pb))/(lb*lb));k=r;q=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*(1.+r);h.xy+=(pa*q.x+pb*q.y)/R2*h.w;gl_Position=h;
    float dim=clamp(ar0*max(sn,.1)/(la*lb)+.12,0.,1.);
    /* what does it mirror */
    vec3 N=normalize(n+A*q.x*.22+B*q.y*.10);if(dot(N,v)<0.)N=-N;vec3 rf=reflect(-v,N),base=uCol[int(d.x+.5)];float zi=clamp((10.-p.z)/16.,0.,6.999);int i0=int(zi);float zf=zi-float(i0);
    vec3 sl=mix(uSL[i0],uSL[i0+1],zf),sr=mix(uSR[i0],uSR[i0+1],zf),hd=vec3(0.),df=lamps(p,N,.4)+lamps(p,-N,.4)*.45;
    float wl=smoothstep(.25,.85,-rf.x)*smoothstep(.75,.2,abs(rf.y-.15)),wr=smoothstep(.25,.85,rf.x)*smoothstep(.75,.2,abs(rf.y-.15)),bar=.35+1.5*pow(.5+.5*sin(rf.y*17.+rf.z*11.+c.w*40.),3.);
    vec3 en=(sl*wl+sr*wr)*bar*2.6+uAmb.rgb*(1.+smoothstep(.1,-.7,rf.y)*4.)+vec3(.010,.012,.035);
    for(int i=0;i<6;i++){vec3 l=uLP[i].xyz-p;float dd=dot(l,l);hd+=uLC[i].rgb/(1.+dd/max(uLP[i].w,1.))*(pow(max(dot(rf,l/sqrt(dd)),0.),14.)*3.+.10);}
    ${glow?'vec3 ga=glowAll(p);en+=ga*.55;df+=ga;':'df+=(sl+sr)*.5;'}
    vec3 col=mix(base*(en*1.5+hd*1.5+df*.9+.07+uAir.w),(base*.8+.12)*(df*2.4+.05+uAir.w),d.w)+min(hd,vec3(3.))*pow(max(0.,1.-dot(N,v)),4.)*.25;float fg=exp(-D*.0035);
    vC=vec4(min(col,vec3(9.))*fg,dim);}`,
    FF='in vec2 q;flat in vec2 k;in vec4 vC;out vec4 o;void main(){vec2 a=clamp((1.+k-abs(q))/(2.*min(k,vec2(1.))),0.,1.)*min(vec2(1.),1./k);float f=a.x*a.y*vC.a;if(f<.004)discard;o=vec4(vC.rgb*f,f);}';
  async function flakes(){let t0=performance.now();const rest=async()=>{if(performance.now()-t0>9){await R.nap();t0=performance.now()}};
    const r=R.rng(77),o=[],g=()=>(r()+r()+r()-1.5)/1.5,N=small?(R.tier?4200:2400):R.tier>1?14000:8000,hw=11*R.A,push=(p,at,v,k,near,gone)=>{const s=(near?.020:.042)*(.6+.8*r()),tis=r()<.22;o.push([...p,at,...v,k,s*(1+r()*.9),s,(tis?.75:1.05)*(.8+.7*r()),r(),r()*FOIL.length|0,(r()<.35?-1:1)*(3+7*r()),gone===undefined?r():gone,tis?1:0])};
    /* the blow throws it up: from the page itself and from under its edges */
    for(let i=0;i<N*.34;i++){if(!(i&255))await rest();const e=r()<.55,x=(r()*2-1)*hw*1.05,z=e?(r()<.6?1.5*r():-22-r()*2):-22*r(),s=12+34*r()*r();push([x,.1,z],T.SLAM+r()*.05,[g()*5+x/hw*4,s,(e&&z>-5?1:-.3)*(2+6*r())+g()*4],.85+r()*.6,false)}
    /* cannons on both sides, on the beat */
    const C=[1.95,2.45,3.2,4.0,5.0,6.0,7.0,8.0,9.2,9.7,10.2];for(let i=0;i<N*.32;i++){if(!(i&255))await rest();const c=r()*C.length|0,s=(c+(r()<.25?1:0))%2?-1:1,z=[-6,-14,-26,-10,-34,-18,-44,-12,-8,-22,-36][c],w=(R.street?R.street(z):30)-2,v=11+17*r();push([s*w,8+(c*37%5),z+g()],C[c]+r()*.12,[-s*v*(.55+.25*g()),v*(.75+.25*g()),g()*5+1.5],.75+r()*.5,false)}
    /* and it rains between the towers */
    for(let i=o.length;i<N*.94;i++){if(!(i&255))await rest();const z=r()<.62?12.5-34*r():-20-55*r(),w=Math.min((R.street?R.street(z):30)-1,(18-z)*(R.A<1?.8:1.25));push([(r()*2-1)*w,3+52*r(),z],1.5+1.9*r(),[0,0,0],1,false)}
    /* close to the lens */
    for(let i=o.length;i<N;i++){const t=1.5+r()*17,c=R.path?R.path(t+2.5).eye:[0,1.5,13-t*.42],z=c[2]-.6-4.5*r();push([c[0]+(r()*2-1)*(R.A<1?1.6:3.4)*(c[2]-z+.6)/2.2,5+2.5*r(),z],t,[g()*.5,0,g()*.4],1,true,r()*(t>9?1:.8))}
    return o}

  /* ================= building ================= */
  const pic=async n=>{const r=await fetch('/2027/cross/crowd-'+n+(small?'-s':'')+'.webp');if(!r.ok)throw new Error('crowd-'+n+' '+r.status);return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'flipY'})};
  const params=(a,b)=>[[gl.TEXTURE_MIN_FILTER,a],[gl.TEXTURE_MAG_FILTER,b],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(q=>gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]));
  function sheet(n){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.log2(n)+1|0,gl.RGBA8,n,n);params(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);return t}
  function buffer(rows,live){const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,rows,live?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);return{v:v,b:b}}
  const flat=o=>{const f=new Float32Array(o.length*o[0].length);o.forEach((a,i)=>f.set(a,i*a.length));return f},cols=l=>new Float32Array(l.flatMap(h=>R.lin('#'+h).map(v=>Math.max(v,.006))));

  const NMAX=140;
  async function build(){
    const NS=SHEET.length,names=['f','l','r','a','b','m'];
    P=R.program(PV(R.skyGLSL||'',NS),PF);F=R.program(FV(R.glowGLSL||''),FF);K=R.program(GV,GF);Q=R.program(QV(),QF(ARR));const C=R.program(R.FULL,CF,'#version 300 es\nprecision highp float;\n'),load=names.map(pic);load.forEach(p=>p.catch(()=>{}));
    await R.link([P,F,K,Q,C]);
    /* the sheets are put together on the graphics card, plane by plane */
    const n=small?1024:2048;A=sheet(n);B=sheet(n/2);const fb=gl.createFramebuffer();
    for(let i=0;i<6;i++){const im=await load[i],t=gl.createTexture(),one=i<5;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texStorage2D(gl.TEXTURE_2D,1,one?gl.R8:gl.RGBA8,im.width,im.height);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,im.width,im.height,one?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,im);im.close();params(gl.LINEAR,gl.LINEAR);
      await R.nap();const to=i<4?A:B,s=i<4?n:n/2,u=R.use(C);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,to,0);gl.viewport(0,0,s,s);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
      if(i===0||i===4){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}gl.colorMask(i===0||i===5,i===1||i===5,i===2||i===5,i===3||i===4);R.bind(u.uT,0,t);gl.uniform4f(u.uC,0,0,0,i===5?2:1);R.tri();gl.colorMask(true,true,true,true);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteTexture(t);await R.nap()}
    gl.deleteFramebuffer(fb);gl.deleteProgram(C.p);for(const t of[A,B]){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);await R.nap(10)}
    list=await people();await R.nap();total=list.length;mid=list.findIndex(a=>a[1]<-9);far=buffer(flat(list));near=buffer(new Float32Array(32*NMAX),true);X.near=new Float32Array(32*NMAX);await R.nap();
    const f=await flakes();nFoil=f.length;foil=buffer(flat(f));const r=R.rng(5),g=[];for(let i=0;i<(small?70:130);i++){const z=-95*r();g.push([(r()*2-1)*(R.street?R.street(z)-3:24),z,0,r()*100])}glint={n:g.length,v:gl.createVertexArray(),b:gl.createBuffer()};
    gl.bindVertexArray(glint.v);gl.bindBuffer(gl.ARRAY_BUFFER,glint.b);gl.bufferData(gl.ARRAY_BUFFER,flat(g),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);
    const e=[];for(let z=13;z>=-134;z-=7){const w=(R.street?R.street(z):31)-1;e.push(-w,z,w,z)}ground={v:gl.createVertexArray(),b:gl.createBuffer(),n:e.length/2};gl.bindVertexArray(ground.v);gl.bindBuffer(gl.ARRAY_BUFFER,ground.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(e),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
    X.S=new Float32Array(SHEET.flatMap(s=>s.slice(1,5)));X.Q=new Float32Array(SHEET.flatMap(s=>s.slice(5,9)));X.col=cols(COAT.concat(WEAR,HAIR));X.foil=cols(FOIL);X.L=new Float32Array(24);X.R=new Float32Array(24);X.m=[0,0,0,0];X.see=[.5,.5,0,0];X.reach=0;X.air=1;
    X.ph=new Float32Array([-.0111,.5357,Math.cos(-.0698),Math.sin(-.0698), .0007,.5966,Math.cos(.122),Math.sin(.122), 0,.4762,1,0]);this.count=[total,mid,nFoil]}

  /* ================= every frame ================= */
  const NEAR=4.3;
  function update(){
    const t=R.t,e=R.eye;const side=(o,k,s)=>{const q=R[k];for(let i=0;i<8;i++){const c=q&&q[i]||[R.amb[0]*3+.05*(1+Math.sin(t*.7+i+s)),R.amb[1]*3+.04*(1+Math.sin(t*.9+i*2+s*2)),R.amb[2]*3+.08*(1+Math.sin(t*.6+i*3+s))];o[i*3]=c[0];o[i*3+1]=c[1];o[i*3+2]=c[2]}};side(X.L,'sideL',0);side(X.R,'sideR',2);
    /* bounce, sway to the music box, jumping, on tiptoe while the comet climbs */
    X.m=[R.curve([[1.6,.2],[2.6,1],[4,.7],[8.8,.7],[9.4,1.15],[10.9,1.1],[11.6,.04],[13.05,.04],[13.4,1.1],[15.4,.9],[16.4,.35],[18,.15]],t),smooth(15.2,16.4,t),R.curve([[1.9,0],[2.4,.6],[4,.15],[9.1,.2],[9.5,.9],[10.9,.7],[11.4,0],[13.1,0],[13.35,1],[14.8,.7],[15.8,0]],t),smooth(11.4,12.6,t)*(1-smooth(13.1,13.5,t))];
    X.air=t<11.4?1.1:mix(1.1,.30,smooth(11.4,12.9,t))*(1-.5*smooth(18,22,t));
    const q=R.M.app(R.vp,[R.num.x,R.num.y-3,R.num.z]);X.see=[q[3]>0?clamp(q[0]/q[3]*.5+.5,-.2,1.2):.5,q[3]>0?clamp(q[1]/q[3]*.5+.5,-.2,1.2):.5,R.last&&t>1?1:0,0];
    /* those close to us, from the back to the front */
    X.reach=t>2.4&&t<21?NEAR:0;nNear=0;if(X.reach){const w=Math.tan(R.fov/2)*R.A,c=[];for(let i=0;i<list.length;i++){const a=list[i];if(a[1]<e[2]-NEAR)break;const x=a[0]-e[0],z=e[2]-a[1],d=Math.hypot(x,z);if(z<.15||d>=NEAR||Math.abs(x)>z*w*1.12+1.1)continue;c.push([d+(a.k<a[1]?.1:0),a])}
      c.sort((a,b)=>b[0]-a[0]);nNear=Math.min(NMAX,c.length);c.slice(-nNear).forEach((a,i)=>{X.near.set(a[1],i*16);X.near.set(a[1],(2*nNear-1-i)*16)});      /* once from the back, once from the front */if(nNear){gl.bindBuffer(gl.ARRAY_BUFFER,near.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,X.near,0,nNear*32)}}}
  function start(pass,rows,feet){const u=R.use(P);R.bind(u.uA,0,A);R.bind(u.uB,1,B);gl.uniform4fv(u.uS,X.S);gl.uniform4fv(u.uQ,X.Q);gl.uniform3fv(u.uCol,X.col);gl.uniform3fv(u.uSL,X.L);gl.uniform3fv(u.uSR,X.R);gl.uniform4fv(u.uMove,X.m);gl.uniform4fv(u.uPh,X.ph);gl.uniform4f(u.uPage,11*R.A,0,0,0);
    gl.uniform4f(u.uWay,pass,X.reach,pass?.0034:0,feet?1:0);gl.uniform1i(u.uRows,rows);R.bind(u.uLast,2,R.last||A);R.bind(u.uGlowT,3,R.lastGlow||R.last||A);gl.uniform4fv(u.uSee,X.see);gl.uniform1f(u.uNum,.75*smooth(14.3,15.7,R.t)*(1-smooth(18.6,21,R.t)));return u}
  const strip=(v,rows,from,n)=>{if(n<1)return;gl.bindVertexArray(v.v);gl.bindBuffer(gl.ARRAY_BUFFER,v.b);for(let i=0;i<4;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16+from*64);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,rows*2+2,n)};
  function draw(){
    const t=R.t;if(t<1.17||t>23.5)return;const all=t<3.4||R.eye[1]>2.4;
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);/* the ground is dark where they stand */if(ground){R.alpha();const g=R.use(Q);gl.uniform4f(g.uPage,11*R.A,0,0,0);gl.bindVertexArray(ground.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,ground.n);R.solid()}
    let r=4,u=start(0,r,true);strip(far,r,0,mid);if(!all)gl.uniform4f(u.uWay,0,X.reach,0,0);r=all?2:1;gl.uniform1i(u.uRows,r);strip(far,r,mid,total-mid);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if(nNear){start(1,5,true);strip(near,5,nNear,nNear)}}
  function blend(){
    const t=R.t;if(t<T.SLAM||t>24)return;
    if(nNear){R.alpha();start(2,5,true);strip(near,5,0,nNear)}
    if(t>1.6){R.additive();const u=R.use(K);gl.uniform4f(u.uMove,R.curve([[1.8,0],[2.6,.5],[5,.22],[9,.3],[9.8,.7],[11.2,.1],[13,.12],[13.5,.95],[16,.8],[18,.5],[22,.5]],t),0,0,0);gl.bindVertexArray(glint.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,glint.n)}
    R.alpha();const u=R.use(F);gl.uniform3fv(u.uCol,X.foil);gl.uniform3fv(u.uSL,X.L);gl.uniform3fv(u.uSR,X.R);gl.uniform4f(u.uAir,X.air,.0075,1/70,t<T.SLAM?0:.9*Math.exp(-(t-T.SLAM)*1.1));if(R.glowBind&&u.uGlow)R.glowBind(u.uGlow,0);strip(foil,1,0,nFoil)}
  return{build:build,update:update,draw:draw,blend:blend,
    end(){[A,B].forEach(t=>t&&gl.deleteTexture(t));[P,F,K,Q].forEach(p=>p&&gl.deleteProgram(p.p));[far,near,foil,glint,ground].forEach(b=>{if(b){gl.deleteBuffer(b.b);gl.deleteVertexArray(b.v)}});list=[];A=B=far=near=foil=glint=ground=null}}};
})();
