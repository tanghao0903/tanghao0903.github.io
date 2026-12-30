/* New Year 2027 · sound. NY.sound = {on, auto(), toggle(), button(), tick(n), zero({cross}), skip(t), say(n), greet(i)}

   Voices are recordings (/2027/voices/, made with open speech models, see LICENSES.txt there); everything else is made here with WebAudio
   and arithmetic. If the recordings can't be loaded, everything else still plays.
     the minute    a square full of people coming closer. 120 to the minute in D major, four seconds a chord (D A Bm G), a beat more every
                   quarter of a minute. Each picture cuts in with a chord, a bell and a shutter, and an announcer calls its number in the
                   language of the place; music and crowd make room for the voice
     ten to one    the square shouts along in that language, drums, a chord a second, the scale climbing A B C# D E F# G A B C#; three, two,
                   one in all languages together; a riser and a roll through the last five
     the breath    after "one" everything is damped, street and hall included
     midnight      the scale arrives: D major. Detonation, bells, the roar, "happy new year" in twenty-five languages from all sides, horns and
                   whistles; shells where sky.js bursts them; from 6.5 s the last line of Auld Lang Syne, which lands on the great willow at
                   13 s; a music box remembers its first line; quiet by 25 s
     the crossing  when cross.js can run, a second recording of 47 s lies on top (score() in the workshop) and the first one steps back for it:
                   the page falls and slams, towers clack upright, one comet, sparks become numerals, strings and wind up to the clouds, and then
                   nothing: orbit, a pulse, somebody humming the old tune, and at 37.6 s the sun in D major; quiet by 47 s
   Silent until somebody turns the switch; every page load begins silent again.
   Beats are booked ahead against NY.left(), so they fall on the second whatever the frame rate is doing. */
(function(){
'use strict';
var NY=window.NY=window.NY||{},doc=document,AC=window.AudioContext||window.webkitAudioContext,
  mix=function(a,b,t){return a+(b-a)*t},clamp=function(v,a,b){return v<a?a:v>b?b:v},hz=function(m){return 440*Math.pow(2,(m-69)/12)};

/* ---------- the recordings: seconds into the file, seconds long, counted from a click at the start of it, because decoders
   disagree about how much silence they put in front ---------- */
/*SPRITE*/
var NUM={60:[0.222,0.803],59:[1.095,0.711],58:[1.876,0.731],57:[2.678,0.951],56:[3.699,0.981],55:[4.749,0.701],54:[5.52,0.903],53:[6.493,0.912],52:[7.475,0.668],51:[8.212,0.957],50:[9.239,0.46],49:[9.77,0.947],48:[10.787,0.845],47:[11.701,0.948],46:[12.719,0.946],45:[13.735,0.805],44:[14.61,0.95],43:[15.63,0.901],42:[16.601,0.666],41:[17.337,0.67],40:[18.077,0.81],39:[18.957,0.956],38:[19.983,0.952],37:[21.005,0.965],36:[22.04,0.989],35:[23.099,0.836],34:[24.006,0.943],33:[25.019,0.806],32:[25.895,0.88],31:[26.845,0.975],30:[27.89,0.722],29:[28.683,0.916],28:[29.668,0.935],27:[30.673,0.982],26:[31.725,0.681],25:[32.476,0.876],24:[33.422,0.944],23:[34.436,0.88],22:[35.386,0.615],21:[36.071,0.604],20:[36.745,0.559],19:[37.374,0.907],18:[38.351,0.882],17:[39.304,0.566],16:[39.94,0.542],15:[40.551,0.604],14:[41.225,0.669],13:[41.965,0.812],12:[42.847,0.674],11:[43.591,0.674],10:[44.334,0.646],9:[45.05,0.635],8:[45.755,0.704],7:[46.529,0.474],6:[47.073,0.563],5:[47.706,0.468],4:[48.244,0.653],3:[48.967,0.492],2:[49.529,0.372],1:[49.971,0.347]},
  GREET=[[50.388,1.217],[51.675,0.864],[52.609,1.089],[53.768,0.673],[54.512,1.205],[55.787,1.231],[57.088,1.522],[58.68,0.991],[59.741,1.417],[61.228,0.754],[62.052,1.286],[63.408,1.098],[64.576,0.926],[65.572,1.345],[66.988,1.479],[68.537,0.818],[69.425,0.98],[70.475,1.421],[71.967,0.876],[72.913,1.025],[74.008,1.057],[75.135,1.116],[76.321,1.115],[77.505,1.208],[78.783,1.171]],                         /* in the order of NY.GREET */
  SHOUT={10:[0.222,1.3],9:[1.592,1.3],8:[2.962,1.3],7:[4.332,1.3],6:[5.702,1.3],5:[7.072,1.3],4:[8.442,1.3],3:[9.812,1.3],2:[11.182,1.3],1:[12.552,1.3]},WORLD=[13.922,17.0];
/*END*/
var DIR='/2027/voices/',VER='?v=1',CLICK=.1;

/* ---------- the workshop: plain arithmetic, normally in a worker, so it must not use anything from outside ---------- */
function workshop(){
  var SR=32000,seed=2027,z=1;
  function R(){seed=seed+1831565813|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  function G(){return(R()+R()+R()-1.5)*.9}                   /* roughly normal, mostly within one */
  function pick(a){return a[R()*a.length|0]}
  function tape(s){var n=Math.round(s*SR);return[new Float32Array(n),new Float32Array(n)]}
  /* a list of values spread evenly over 0..1, joined smoothly */
  function along(a,u){var x=u*(a.length-1),i=Math.min(x|0,a.length-2),t=x-i;t=t*t*(3-2*t);return a[i]+(a[i+1]-a[i])*t}
  var V={a:[820,1220,2650],ae:[700,1650,2550],e:[540,1850,2600],ei:[400,2150,2800],o:[500,880,2500],u:[340,820,2350],er:[500,1450,2300],i:[310,2250,3000]};
  /* One throat: a buzz and some breath through three formants that keep moving. Written round the end of the tape, so loops have no seam.
     o: at, dur, f (pitches), a (loudness), v (vowels), buzz, air, tilt (brightness), size (small heads sit higher), g, pan */
  function voice(T,o){
    var L=T[0],E=T[1],N=L.length,n=o.dur*SR|0,i0=Math.round(o.at*SR),ph=R(),lp=0,wob=0,f=0,e=0,de=0,p=(o.pan+1)*.7854,gl=Math.cos(p)*o.g,gr=Math.sin(p)*o.g,
      ear=Math.round(o.pan*.0006*SR),dl=ear>0?ear:0,dr=ear<0?-ear:0,size=o.size||1,A=[1,.62,.34],B=o.wide?[170,240,330]:[95,130,210],
      c1=[0,0,0],c2=[0,0,0],k=[0,0,0],a0=0,a1=0,b0=0,b1=0,d0=0,d1=0,air=o.air,buzz=o.buzz,tilt=o.tilt;
    for(var i=0;i<n;i++){
      if(!(i&63)){
        var u=i/n;wob+=(G()*.05-wob)*.22;f=along(o.f,u)*(1+wob*(o.rough||1))/SR;de=(along(o.a,Math.min(1,(i+64)/n))-e)/64;
        for(var j=0;j<3;j++){var F=0,x=u*(o.v.length-1),q=Math.min(x|0,o.v.length-2),t=x-q;t=t*t*(3-2*t);F=(o.v[q][j]+(o.v[q+1][j]-o.v[q][j])*t)*size;
          var r=Math.exp(-Math.PI*B[j]/SR),w=6.2831853*Math.min(F,SR*.46)/SR;c1[j]=2*r*Math.cos(w);c2[j]=-r*r;k[j]=(1-r)*Math.sqrt(1-2*r*Math.cos(2*w)+r*r)*A[j]*3}}
      e+=de;ph+=f;if(ph>=1)ph-=1;z=Math.imul(z,1664525)+1013904223|0;
      lp+=((2*ph-1)*buzz+z*4.656e-10*air-lp)*tilt;
      var y0=k[0]*lp+c1[0]*a0+c2[0]*a1,y1=k[1]*lp+c1[1]*b0+c2[1]*b1,y2=k[2]*lp+c1[2]*d0+c2[2]*d1;a1=a0;a0=y0;b1=b0;b0=y1;d1=d0;d0=y2;
      var s=(y0+y1+y2)*e;L[(i0+i+dl)%N]+=s*gl;E[(i0+i+dr)%N]+=s*gr}
  }
  /* The street: a few hard returns from the fronts opposite, then a short dark tail. loop: run it twice so the seam rings through */
  function street(T,wet,far,loop){
    var N=T[0].length,D=[.061,.079,.101,.127].map(function(s){return Math.round(s*SR)}),M=D.map(function(d){return new Float32Array(d)}),at=[0,0,0,0],lp=[0,0,0,0],
      X=[T[0].slice(),T[1].slice()],taps=(far?[.187,.329,.518,.812]:[.043,.088,.151,.236]).map(function(s){return Math.round(s*SR)}),el=0,er=0,H=far?.12:.30,fb=far?.80:.72;
    for(var pass=loop?0:1;pass<2;pass++)for(var i=0;i<N;i++){
      var a=0,b=0;for(var j=0;j<4;j++){var q=i-taps[j];if(q<0){if(!loop)continue;q+=N}var g=.62-.12*j;if(j&1){a+=X[0][q]*g;b+=X[1][q]*g*.35}else{a+=X[1][q]*g*.35;b+=X[0][q]*g}}
      el+=(a-el)*H;er+=(b-er)*H;
      var m0=M[0][at[0]],m1=M[1][at[1]],m2=M[2][at[2]],m3=M[3][at[3]],h=(m0+m1+m2+m3)*.5,In=[el,er,X[0][i]*.5,X[1][i]*.5];
      var o=[m0-h,m1-h,m2-h,m3-h];for(j=0;j<4;j++){lp[j]+=(o[j]*fb+In[j]-lp[j])*(far?.22:.38);M[j][at[j]]=lp[j];if(++at[j]>=D[j])at[j]=0}
      if(pass){T[0][i]=X[0][i]+(el+(m0+m2)*.6)*wet;T[1][i]=X[1][i]+(er+(m1+m3)*.6)*wet}}
    return T}
  /* cut the rumble, then set the level: by loudness for loops, by peak for single sounds */
  function finish(T,rms,peak,cut){
    cut=cut||.957;T.forEach(function(d){for(var p=0;p<2;p++){var x=0,y=0;for(var i=0;i<d.length;i++){var v=d[i];y=cut*(y+v-x);x=v;d[i]=y}}});
    var s=0,m=0;T.forEach(function(d){for(var i=0;i<d.length;i++){s+=d[i]*d[i];m=Math.max(m,Math.abs(d[i]))}});
    var g=rms?rms/Math.sqrt(s/2/T[0].length):peak/m;T.forEach(function(d){for(var i=0;i<d.length;i++)d[i]*=g});return T}
  function person(){var w=R()<.5;return{f:w?210+R()*70:105+R()*50,size:w?1.14+R()*.08:.96+R()*.08,w:w}}
  /* thousands at once: breath shaped by wandering mouths, each part of the crowd with its own */
  function mass(T,at,dur,amps,vowels,g,n,loop){
    for(var i=0;i<n;i++){var v=[],a=[],k=Math.max(3,Math.round(dur*3.2)),j;for(j=0;j<=k;j++){v.push(pick(vowels).map(function(x){return x*(1+G()*.10)}));a.push(along(amps,j/k)*(.72+R()*.56))}
      if(loop){v[k]=v[0];a[k]=a[0]}
      voice(T,{at:at+(loop?0:R()*.05),dur:dur,f:[100,100],a:a,v:v,buzz:0,air:1.5,tilt:.5+R()*.45,size:.95+R()*.3,g:g/Math.sqrt(n),pan:n<2?0:-.95+1.9*i/(n-1),wide:1})}}
  function cheer(T,at,g,far,long){
    var p=person(),k=R(),d=(long||.6)+R()*1.5,f=p.f*(1.55+R()*.75),v=k<.34?[V.u,V.u,V.o,V.u]:k<.68?[V.i,V.ae,V.a,V.a]:[V.a,V.a,V.o];
    voice(T,{at:at,dur:d,f:[f*.8,f*1.08,f*(1.1+R()*.15),f*.8],a:[0,1,.95,.7,0],v:v,buzz:.9,air:.35+R()*.5,tilt:far?.24:.6,size:p.size,g:g*(.4+R()*.6),pan:G()*1.1<-1?-1:Math.max(-1,Math.min(1,G()*1.1)),rough:1.6})}
  /* two fingers in the mouth */
  function whistle(T,at,g,pan){
    var L=T[0],E=T[1],n=(.35+R()*.6)*SR|0,i0=at*SR|0,b=1700+R()*1300,c=[b*.8,b*1.18,b*(1.1+R()*.2),b*.72],ph=0,lp=0,p=(pan+1)*.7854,gl=Math.cos(p)*g,gr=Math.sin(p)*g;
    for(var i=0;i<n&&i0+i<L.length;i++){var u=i/n,f=along(c,u)*(1+.012*Math.sin(i/SR*6.283*7.5));z=Math.imul(z,1664525)+1013904223|0;lp+=(z*4.656e-10-lp)*.3;ph+=6.2831853*f/SR+lp*.05;
      var e=Math.min(1,u*14)*Math.min(1,(1-u)*7)*(.8+.2*lp),s=(Math.sin(ph)+.12*Math.sin(2*ph)+lp*.25)*e;L[i0+i]+=s*gl;E[i0+i]+=s*gr}}
  function clap(T,at,g,pan){
    var i0=at*SR|0,w=6.2831853*(850+R()*1700)/SR,r=.955+R()*.02,c=2*r*Math.cos(w),d=-r*r,y=0,y1=0,p=(pan+1)*.7854,gl=Math.cos(p)*g,gr=Math.sin(p)*g,N=T[0].length;
    for(var i=0;i<420&&i0+i<N;i++){z=Math.imul(z,1664525)+1013904223|0;var x=i<70?z*4.656e-10*(1-i/70):0,s=x*.5+c*y+d*y1;y1=y;y=s;T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}}
  /* a shell: the crack, the body you feel, the air rolling away. near 0..1 */
  function shell(T,at,near,pan,g){
    var i0=at*SR|0,n=(near>.5?1.5:2.4)*SR|0,N=T[0].length,ph=0,lp=0,lq=0,p=(pan+1)*.7854,gl=Math.cos(p)*g,gr=Math.sin(p)*g,f0=near>.5?118:78,dk=near>.5?.24:.42;
    for(var i=0;i<n&&i0+i<N;i++){var t=i/SR,f=36+(f0-36)*Math.exp(-t/.075);ph+=6.2831853*f/SR;z=Math.imul(z,1664525)+1013904223|0;var x=z*4.656e-10,c=near>.5?.05+.52*Math.exp(-t/.07):.018+.07*Math.exp(-t/.15);
      lp+=(x-lp)*c;lq+=(lp-lq)*Math.min(1,c*2.5);
      var s=Math.tanh(1.5*Math.sin(ph)*Math.exp(-t/dk))*.62+lq*(near>.5?1.5:3.6)*Math.exp(-t/(dk*1.35))+(near>.5?x*.55*Math.exp(-t/.0045):0);s*=Math.min(1,i/(near>.5?12:260))*Math.min(1,(n-i)/2000);T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}}
  function crackle(T,at,dur,pan,g){
    var N=T[0].length;for(var t=0;t<dur;t+=-Math.log(1-R())/(150*Math.sin(Math.PI*Math.min(1,(t+.12)/dur*.9+.05))+12)){
      var i0=(at+t)*SR|0,a=g*(.10+.5*Math.pow(R(),3))*(1-t/dur*.6),w=6.2831853*(2600+R()*5200)/SR,r=.80+R()*.12,c=2*r*Math.cos(w),d=-r*r,y=0,y1=0,p=(Math.max(-1,Math.min(1,pan+G()*.5))+1)*.7854,gl=Math.cos(p)*a,gr=Math.sin(p)*a;
      for(var i=0;i<130&&i0+i<N;i++){z=Math.imul(z,1664525)+1013904223|0;var s=(i<26?z*4.656e-10:0)+c*y+d*y1;y1=y;y=s;T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}}}
  /* A saw without the harsh corner, through a lowpass that closes: the building block of chords and plucks. amp and cut are functions of seconds */
  function saw(T,at,dur,f,g,pan,amp,cut){
    var i0=Math.round(at*SR),n=Math.min(dur*SR|0,T[0].length-i0),ph=R(),d=f/SR,a=0,b=0,k=0,e=0,de=0,p=(pan+1)*.7854,gl=Math.cos(p)*g,gr=Math.sin(p)*g;
    for(var i=0;i<n;i++){
      if(!(i&31)){k=1-Math.exp(-6.2831853*Math.min(cut(i/SR),SR*.4)/SR);de=(amp((i+32)/SR)-e)/32}
      e+=de;ph+=d;if(ph>=1)ph-=1;var y=2*ph-1,t;if(ph<d){t=ph/d;y-=t+t-t*t-1}else if(ph>1-d){t=(ph-1)/d;y-=t*t+t+t+1}
      a+=(y-a)*k;b+=(a-b)*k;T[0][i0+i]+=b*e*gl;T[1][i0+i]+=b*e*gr}}
  /* a struck skin: a tone that drops, and the stick */
  function skin(T,at,f0,f1,fall,drop,g,pan,stick){
    var i0=Math.round(at*SR),n=Math.min(fall*7*SR|0,T[0].length-i0),ph=0,lp=0,p=(pan+1)*.7854,gl=Math.cos(p)*g,gr=Math.sin(p)*g;
    for(var i=0;i<n;i++){var t=i/SR;ph+=6.2831853*(f1+(f0-f1)*Math.exp(-t/drop))/SR;z=Math.imul(z,1664525)+1013904223|0;lp+=(z*4.656e-10-lp)*.35;
      var s=(Math.tanh(1.7*Math.sin(ph)*Math.exp(-t/fall))+lp*stick*Math.exp(-t/.012))*Math.min(1,i/20)*Math.min(1,(n-i)/400);T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}}
  /* a paper party horn: a reed, blown into and let go */
  function horn(T,at,g,pan){var f=300+R()*260,w=[900+R()*200,1800+R()*400,3100];
    voice(T,{at:at,dur:.35+R()*.8,f:[f*.72,f,f*1.02,f*1.01,f*.66],a:[0,1,.9,1,0],v:[w,w],buzz:1,air:.12,tilt:.85,size:1,g:g,pan:pan,rough:.35})}
  /* a rocket on its way up */
  function whizz(T,at,dur,g,pan,f0,f1){
    var i0=at*SR|0,n=dur*SR|0,ph=0,lp=0,p=(pan+1)*.7854,gl=Math.cos(p)*g,gr=Math.sin(p)*g;
    for(var i=0;i<n&&i0+i<T[0].length;i++){var u=i/n;z=Math.imul(z,1664525)+1013904223|0;lp+=(z*4.656e-10-lp)*.4;ph+=6.2831853*(f0+(f1-f0)*Math.pow(u,.7))*(1+.004*Math.sin(i/SR*70))/SR;
      var s=(Math.sin(ph)*.5+lp*.7)*Math.sin(Math.PI*Math.pow(u,1.6))*(.75+.25*Math.sin(i/SR*113));T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}}
  /* ---------- the score of the crossing: 47 seconds, written against the timeline in cross.js. It is played on top of the finale, which steps back
     for it. Three rooms: the street, the air above it, and space. sr: on phones a lower rate will do ---------- */
  var SINE=null,CYC={};
  /* curves through [seconds, value]; lev: the values are decibels */
  function keys(K){return function(t){var n=K.length,i=1,a,b,u;if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];while(K[i][0]<t)i++;a=K[i-1];b=K[i];u=(t-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*u*u*(3-2*u)}}
  function lev(K){return function(t){var n=K.length,i=1,a,b;if(t<=K[0][0])return K[0][1]<=-60?0:Math.pow(10,K[0][1]/20);if(t>=K[n-1][0])return K[n-1][1]<=-60?0:Math.pow(10,K[n-1][1]/20);while(K[i][0]<t)i++;a=K[i-1];b=K[i];
    return Math.pow(10,(a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]))/20)}}
  function hz(m){return 440*Math.pow(2,(m-69)/12)}
  function mix(a,b,u){return a+(b-a)*u}
  function sides(p){p=(Math.max(-1,Math.min(1,p))+1)*.7854;return[Math.cos(p)*1.4142,Math.sin(p)*1.4142]}
  /* one period of a tone out of its overtones, every one of them below the limit of the tape; loudness 1. The phases depend on the overtone only, so that
     two colours of a tone can be blended */
  function cycle(name,m){
    var id=name+m,d=CYC[id];if(d)return d;var f0=hz(m),amp=TONE[name],H=Math.min(200,Math.min(SR*.44,10500)/f0|0),e=0,i,h;d=CYC[id]=new Float32Array(4097);
    for(h=1;h<=H;h++){var a=amp(h*f0,h,f0),p=h*h*1237+h*431&4095;if(a<2e-5)continue;for(i=0;i<4096;i++)d[i]+=a*SINE[h*i+p&4095];e+=a*a/2}
    e=1/Math.sqrt(e);for(i=0;i<4096;i++)d[i]*=e;d[4096]=d[0];return d}
  function ring(f,F){for(var s=0,i=0;i<F.length;i++){var x=(f-F[i][0])/F[i][1];s+=F[i][2]/Math.sqrt(1+x*x*(1+.25*x*x))}return s}
  function wood(f){return .55+ring(f,[[285,70,.7],[470,90,.55],[1050,260,.35],[2500,600,.5]])}
  function cut(f,c){f/=c;return 1/(1+f*f*f)}
  var TONE={                                                 /* loudness of an overtone at f, h its number, f0 the tone itself */
    soft:function(f,h){return wood(f)*cut(f,620)/h},bow:function(f,h){return wood(f)*cut(f,2300)/Math.pow(h,.95)},gleam:function(f,h){return wood(f)*cut(f,4600)/Math.pow(h,.8)},
    horn:function(f,h){return ring(f,[[380,190,1]])*cut(f,900)/Math.pow(h,.5)},brass:function(f,h){return ring(f,[[430,260,1],[1100,420,.3]])*cut(f,1900)/Math.pow(h,.35)},
    oo:function(f,h,f0){return ring(f,[[Math.max(340,f0*1.02),110,1],[880,190,.30],[2650,260,.035],[3300,280,.025]])/Math.pow(h,.8)},
    ah:function(f,h,f0){return ring(f,[[Math.max(640,f0),170,1],[1180,190,.55],[2750,260,.11],[3400,280,.08]])/Math.pow(h,.7)}};
  /* some players, or singers, on one note. o: at, dur, m; g loudness of all of them together; a, b the colours between which c(t) leads (0..1); e(t) loudness;
     rise, fall; n how many; cents, vib, pan, wide; from: the note they come from; shake: tremolo; lead: how far the first one stands out */
  function players(T,o){
    var A=cycle(o.a,o.m),B=cycle(o.b||o.a,o.m),n=o.n||4,L=T[0],E=T[1],N=L.length,rise=o.rise||.4,fall=o.fall||.6,k0=4096*hz(o.m)/SR,slide=o.slide||.16;
    for(var p=0;p<n;p++){
      var one=o.lead&&!p,q=sides((o.pan||0)+(n>1&&!one?(o.wide===undefined?.8:o.wide)*((p*2+1)/n-1):0)),v=o.g*(one?o.lead:1)/Math.sqrt(o.lead?n-1+o.lead*o.lead:n),gl=q[0]*v,gr=q[1]*v,at=o.at+R()*(o.lag===undefined?.04:o.lag),i0=Math.round((at-(T.t0||0))*SR),len=Math.round((o.dur+fall)*SR),
        det=(o.cents||5)*(R()+R()-1),vr=(o.rate||5.2)*(.9+R()*.2),vp=R()*6.28,ph=R()*4096,x=0,dx=0,c=0,dc=0,dr=0,fl=0,sh=R()*6.28,sr=11+R()*3;
      for(var i=0;i<len;i++){
        if(!(i&31)){var t=(i+32)/SR,w=Math.min(1,t/rise)*(t>o.dur?Math.max(0,1-(t-o.dur)/fall):1);w*=w*(3-2*w);fl+=(G()*.35-fl)*.05;dr+=(G()*9-dr)*.012;
          var sw=(o.vib||7)*Math.min(1,Math.max(0,(t-.18)/.7)),wa=vp+t*6.283*vr;w*=o.e(at+t)*(1+fl)*(1+sw*.011*Math.sin(wa+sh));if(o.shake)w*=1-o.shake*(.5+.5*Math.sin(sh+t*6.283*sr));dx=(w-x)/32;dc=(Math.max(0,Math.min(1,(o.c?o.c(at+t):0)+sw*.010*Math.sin(wa+sh*2)))-c)/32;
          var z0=det+dr+sw*Math.sin(wa);if(o.from&&t<slide){var u=1-t/slide;z0+=(o.from-o.m)*100*u*u*(3-2*u)*(p%2?.8:1)}
          var inc=k0*Math.pow(2,z0/1200)}
        x+=dx;c+=dc;ph+=inc;if(ph>=4096)ph-=4096;var j=ph|0,r=ph-j,y=A[j]+(A[j+1]-A[j])*r;y+=(B[j]+(B[j+1]-B[j])*r-y)*c;y*=x;var k=i0+i;if(k>=0&&k<N){L[k]+=y*gl;E[k]+=y*gr}}}}
  /* moving air: noise through a filter that wanders. kind 0 band, 1 low, 2 high; f(t), g(t); wide 0..1; pan(t) */
  function air(T,at,dur,kind,q,f,g,wide,pan){
    var L=T[0],E=T[1],i0=Math.round((at-(T.t0||0))*SR),n=Math.round(dur*SR),k=1/q,a1=0,a2=0,a3=0,s=[0,0,0,0],x=0,dx=0,pl=1,pr=1,hi=4.656e-10*Math.sqrt(SR/48000),m=Math.sqrt(1-wide*wide*.5),d=wide*.7071;
    for(var i=0;i<n;i++){
      if(!(i&31)){var t=at+i/SR,w=Math.tan(Math.PI*Math.min(f(t),SR*.45)/SR);a1=1/(1+w*(w+k));a2=w*a1;a3=w*a2;dx=(g(t+32/SR)-x)/32;if(pan){var p=sides(pan(t));pl=p[0];pr=p[1]}}
      x+=dx;z=Math.imul(z,1664525)+1013904223|0;var u=z*hi;z=Math.imul(z,1664525)+1013904223|0;var v=z*hi,j=i0+i;if(j<0||j>=L.length)continue;
      for(var c=0;c<2;c++){var y=c?u*m-v*d:u*m+v*d,i1=c*2,v3=y-s[i1+1],v1=a1*s[i1]+a2*v3,v2=s[i1+1]+a2*s[i1]+a3*v3;s[i1]=2*v1-s[i1];s[i1+1]=2*v2-s[i1+1];y=(kind?kind>1?y-k*v1-v2:v2:v1*k)*x;if(c)E[j]+=y*pr;else L[j]+=y*pl}}}
  /* something hard is hit: its tones [frequency, loudness, seconds to fade], and the tick of the blow itself */
  function knock(T,at,M,g,pan,tick,soft){
    var q=sides(pan),gl=q[0]*g,gr=q[1]*g,i0=Math.round((at-(T.t0||0))*SR),N=T[0].length;
    M.forEach(function(m){if(m[0]>SR*.44)return;var w=6.2831853*m[0]/SR,r=Math.exp(-1/(m[2]*SR)),c=2*r*Math.cos(w),d=r*r,y1=-m[1]*Math.sin(w)/r,y2=-m[1]*Math.sin(2*w)/d,n=Math.min(m[2]*7*SR|0,N-i0),on=1/((soft||.0004)*SR);
      for(var i=0;i<n;i++){var y=c*y1-d*y2;y2=y1;y1=y;var s=y*Math.min(1,i*on);T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}});
    if(tick){var lp=0,h=tick*2;for(var i=0;i<SR*.012&&i0+i<N;i++){z=Math.imul(z,1664525)+1013904223|0;var x=z*4.656e-10*Math.exp(-i/(SR*.0016)),s=(x-lp)*h;lp+=(x-lp)*.35;T[0][i0+i]+=s*gl;T[1][i0+i]+=s*gr}}}
  /* a harp string */
  function harp(T,at,m,g,pan){var f=hz(m),M=[];for(var h=1;h<9&&f*h<9000;h++)M.push([f*h*(1+.00012*h*h),Math.sin(h*.62)/h,(1.5/(1+.42*h))*Math.pow(260/f,.35)]);knock(T,at,M,g,pan,.03,.0012)}
  /* a room: eight delays feeding each other. Gives back only the reflections. o: size, long (seconds to -60 dB), dark (Hz) */
  function room(X,o){
    var N=X[0].length,Y=[new Float32Array(N),new Float32Array(N)],K=[.0437,.0493,.0571,.0631,.0709,.0797,.0887,.0971],pre=Math.round((o.pre||.012)*SR),
      D=K.map(function(k){return k*o.size*SR}),M=D.map(function(d){return new Float32Array(Math.ceil(d)+12)}),fb=K.map(function(k){return Math.pow(10,-3*k*o.size/o.long)}),lp=new Float32Array(8),out=new Float32Array(8),pos=new Int32Array(8),
      q=1-Math.exp(-6.2831853*o.dark/SR),off=new Float32Array(8),AP=[[.0047,.0036,.0127],[.0051,.0033,.0119]].map(function(a){return a.map(function(s){return{b:new Float32Array(Math.round(s*SR)),i:0}})}),hp=[0,0],In=[0,0];
    for(var i=0;i<N;i++){
      if(!(i&31))for(var j=0;j<8;j++)off[j]=D[j]-5+4*Math.sin(i/SR*(.31+j*.067)*6.283+j*1.7)*SR/48000;
      var c,y;for(c=0;c<2;c++){y=i>=pre?X[c][i-pre]:0;hp[c]+=(y-hp[c])*.012;y-=hp[c];for(j=0;j<3;j++){var a=AP[c][j],v=a.b[a.i],w=y+v*.6;y=v-w*.6;a.b[a.i]=w;if(++a.i>=a.b.length)a.i=0}In[c]=y}
      var sum=0;for(j=0;j<8;j++){var m=M[j],l=m.length,r=pos[j]-off[j];if(r<0)r+=l;var k=r|0,u=r-k;v=m[k]+(m[k+1<l?k+1:0]-m[k])*u;lp[j]+=(v-lp[j])*q;out[j]=lp[j]*fb[j];sum+=out[j]}
      sum*=.25;for(j=0;j<8;j++){m=M[j];m[pos[j]]=out[j]-sum+In[j&1]*(j&2?-.35:.35);if(++pos[j]>=m.length)pos[j]=0}
      Y[0][i]=out[0]+out[2]-out[4]+out[6];Y[1][i]=out[1]-out[3]+out[5]+out[7]}
    return Y}
  function part(t0,t1){var T=[new Float32Array((t1-t0)*SR|0),new Float32Array((t1-t0)*SR|0)];T.t0=t0;return T}
  /* put one tape on another; g(t) */
  function lay(T,X,t0,g){for(var c=0;c<2;c++)for(var i=0,j=Math.round((t0-(T.t0||0))*SR),d=X[c],e=T[c],v=0,dv=0;i<d.length;i++,j++){if(!(i&63))dv=(g(t0+(i+64)/SR)-v)/64;v+=dv;if(j>=0&&j<e.length)e[j]+=d[i]*v}}
  /* drive a tape: everything above the ceiling c is folded into warmth instead of sticking out */
  function drive(X,g,c){X.forEach(function(d){for(var i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*g/c)*c});return X}
  /* a lowpass that closes */
  function veil(X,f){for(var c=0;c<2;c++){var a=0,b=0,k=1,d=X[c];for(var i=0;i<d.length;i++){if(!(i&63))k=1-Math.exp(-6.2831853*Math.min(f(X.t0+i/SR),SR*.48)/SR);a+=(d[i]-a)*k;b+=(a-b)*k;d[i]=b}}}

  var CLACK=[[1.00,-.5,.34],[1.08,.5,.36],[1.24,-.6,.32],[1.32,.6,.30],[1.41,-.65,.28],[1.49,.65,.28],[1.55,-.75,.33],[1.64,.75,.40],[1.72,-.9,.42],[1.80,.9,.42],[1.93,0,.42]];       /* a tower stands: when, where, how heavy (cross-square.js: far ones first, the front pair late, the narrow one last) */
  /* 0-3: the page falls over; the towers stand up; the screens turn */
  function street0(){
    var O=part(0,6),T=part(0,2),i,j,t,f,k,S=1.15,one=function(){return 1};
    for(t=.03;t<1.02;t+=(.075-.057*t)*(.7+R()*.6)){k=1+.35*t;f=lev([[0,-22],[.35,-13],[.7,-13],[1.02,-24]])(t);knock(T,t,[[171,.8,.030],[263,1,.034],[411,.9,.026],[655,.7,.020],[1010,.55,.016],[1530,.34,.011]].map(function(m){return[m[0]*k*(1+G()*.02),m[1]*(.6+R()*.6),m[2]]}),f,-.35+.5*t+G()*.1,.5)}
    air(T,0,1.16,0,.8,keys([[0,1300],[.5,950],[1.13,230]]),lev([[0,-60],[.15,-30],[.6,-8],[1.0,9],[1.13,14],[1.152,-60]]),.7);
    air(T,0,1.16,0,1.1,keys([[0,3400],[1.13,1100]]),lev([[0,-60],[.3,-34],[.9,-14],[1.13,-5],[1.15,-60]]),1);
    /* flat on wet asphalt: the weight of it, driven hard, and over that the water */
    var W=part(1,6);knock(W,S,[[43,1.1,.26],[61,.8,.19],[97,.8,.15]],.42,0,0,.003);knock(W,S,[[148,.9,.12],[219,.9,.10],[331,.9,.085],[487,.85,.070],[742,.75,.052],[1080,.55,.036],[1490,.35,.024]],.62,0,1.2);
    (function(){for(var ph=0,i0=(S-1)*SR|0,i=0;i<.5*SR;i++){var t=i/SR;ph+=6.2831853*(40+170*Math.exp(-t/.030))/SR;var s=Math.sin(ph)*Math.exp(-t/.11)*.5*Math.min(1,i/30);W[0][i0+i]+=s;W[1][i0+i]+=s}})();
    air(W,S,.7,0,.5,keys([[S,1500],[S+.14,480]]),lev([[S,9],[S+.06,5],[S+.20,-9],[S+.65,-60]]),.55);air(W,S,3.2,1,.6,keys([[S,260],[S+2,70]]),lev([[S,-60],[S+.05,0],[S+.45,-9],[S+1.5,-26],[S+3.1,-60]]),.6);
    W.forEach(function(d){for(var i=0,p=0,k=1-Math.exp(-6.2831853*5200/SR);i<d.length;i++){p+=(Math.tanh(d[i]*1.7)*.70-p)*k;d[i]=p}});lay(O,drive(T,.62,.46),0,one);lay(O,W,1,one);
    T=part(1,6);          /* what is loose, and the towers */
    air(T,S,1.1,0,.6,keys([[S,3400],[S+.5,5200]]),lev([[S,-4],[S+.03,-9],[S+.2,-19],[S+1.0,-60]]),1);
    for(i=0;i<150;i++){t=S+.03+Math.pow(R(),2)*.95;knock(T,t,[[2300+R()*4600,1,.0025+R()*.003]],.055*(1-.75*(t-S))*(.3+R()),R()*2-1,.3)}
    [.088,.160,.219,.267,.306,.338,.364,.386].forEach(function(d,j){knock(T,S+d,[[205+j*14,1,.036],[318+j*21,.9,.030],[590,.6,.018],[1120,.4,.012]],.21*Math.pow(.76,j),(j%2?.5:-.5),1)});
    /* solid, quick, each a little higher than the last; a moment later its upper storeys */
    CLACK.forEach(function(c,j){var top=j===10,p=c[1],g=c[2];f=232*Math.pow(1.105,j);air(T,c[0]-.13,.135,0,1.2,keys([[c[0]-.13,500],[c[0],1500+90*j]]),lev([[c[0]-.13,-40],[c[0]-.012,-17],[c[0],-60]]),.2,function(){return p});
      if(top){f*=.8;knock(T,c[0],[[88,1,.12],[141,.8,.09]],.22,0,0,.002)}
      knock(T,c[0],[[f*.5,.9,.050],[f,1,.036],[f*1.59,.8,.026],[f*2.32,.62,.018],[f*3.4,.4,.012],[f*5.1,.24,.008]],g,p,1.5);knock(T,c[0]+.031,[[f*1.06,.8,.026],[f*1.7,.6,.018],[f*3.1,.35,.010]],g*.34,p*.9,.8);
      knock(T,c[0]+.15+G()*.012,[[f*1.9,.9,.020],[f*3.2,.6,.012],[f*5.3,.3,.007]],g*.36,p*.8,.7)});
    /* the screens turn over, near ones first */
    for(i=0;i<40;i++){t=1.87+1.36*Math.pow((R()+R())/2,1.15);k=(t-1.87)/1.4;var side=(i%2?1:-1)*(1-.8*k)*(.5+.5*R()),b=.8+R()*.5;for(j=0;j<5;j++)knock(T,t+j*(.019+.003*b),[[330*b,.7,.010],[1250*b,.8,.0055],[2300*b,.6,.004]],.20*(1-.40*k)*(.55+.45*Math.sin((j+.6)/5*3.1))*(.6+R()*.5),side,.75)}
    lay(O,drive(T,.62,.40),1,one);T=O;
    /* the fronts opposite throw it back */
    var X=[T[0].slice(),T[1].slice()];[[.163,2400,.40,1],[.307,1700,.28,0],[.468,1100,.20,1],[.671,750,.13,0]].forEach(function(e){var d=Math.round(e[0]*SR),k=1-Math.exp(-6.2831853*e[1]/SR),a=0,b=0;for(i=0;i+d<X[0].length;i++){var m=X[0][i]*.6+X[1][i]*.4;a+=(m-a)*k;b+=(a-b)*k;T[e[3]][i+d]+=b*e[2]*1.2;T[1-e[3]][i+d]+=b*e[2]*.3}});
    lay(T,room(X,{size:1.25,long:1.9,dark:2600}),0,lev([[0,-9],[6,-9]]));return T}
  /* 11.55-12.90: one comet. A thin whistle and the air around it; it stops dead */
  function comet(T){
    var t0=11.55,t1=12.9,i0=Math.round(t0*SR),n=(t1-t0)*SR|0,ph=0,w=0,f=function(t){var u=(t-t0)/(t1-t0);return 690*Math.pow(3.35,.55*u+.45*u*u)},g=lev([[t0,-60],[t0+.05,-42],[t0+.5,-24],[t1-.2,-15.5],[t1,-14.5]]);
    for(var i=0;i<n;i++){var t=t0+i/SR;z=Math.imul(z,1664525)+1013904223|0;w+=(z*4.656e-10-w)*.02;ph+=6.2831853*f(t)*(1+.05*w+.0025*Math.sin(t*41))/SR;var s=(Math.sin(ph)+.10*Math.sin(2.003*ph))*g(t)*(1+1.2*w)*Math.min(1,(n-i)/(.004*SR));T[0][i0+i]+=s*.98;T[1][i0+i]+=s}
    air(T,t0,t1-t0,0,7,f,function(t){return g(t)*1.9*Math.min(1,(t1-t)/.005)},.5);air(T,t0,t1-t0,0,1.1,function(t){return 2.6*f(t)},function(t){return g(t)*.55*Math.min(1,(t1-t)/.005)},1)}
  /* 13.9-25.6: sparks become numerals; a warm chord; and up, faster and faster */
  function rise0(){
    var T=part(13.5,26.3),i,u,t,PENTA=[0,2,4,7,9],a=13.9,z0=15.8,turn=function(u){return Math.sin(6.283*3*Math.pow(u,1.7)-.8)*.88};
    for(i=0;i<250;i++){u=Math.pow(R(),.60);t=a+(z0-a-.03)*u;var step=Math.round(u*14+G()*3.2),m=74+12*Math.floor(step/5)+PENTA[(step%5+5)%5],f;while(m>105)m-=12;f=hz(m);knock(T,t,[[f,1,.10+.18*R()],[f*2.756,.14,.05],[f*5.4,.05,.02]],.034*(.35+.9*u)*(.35+R()),turn(u)+G()*.2,.05,.0015)}
    for(i=0;i<520;i++){u=Math.pow(R(),.55);t=a+(z0-a)*u;knock(T,t,[[2800+R()*5600,1,.0015+R()*.002]],.034*(.2+.8*u)*(.3+R()*R()),turn(u)+G()*.3,.5)}
    air(T,14.5,1.34,2,.8,keys([[14.5,7000],[15.8,3600]]),lev([[14.5,-60],[15.0,-44],[15.78,-27],[15.84,-60]]),1);
    /* they lock */
    [[74,.085,1.5],[81,.05,1.2],[86,.055,1.6],[90,.03,1.0],[62,.07,1.2]].forEach(function(b,j){var f=hz(b[0]);knock(T,z0+j*.006,[[f,1,b[2]],[f*2.003,.35,b[2]*.6],[f*2.99,.18,b[2]*.4],[f*4.2,.08,.2]],b[1],(j%2?.3:-.3)*(j>0),.2,.002)});
    knock(T,z0,[[73.4,1,.55],[146.8,.5,.4],[110,.3,.3]],.15,0,.05,.006);
    [50,57,62,66,69,74].forEach(function(m,j){players(T,{at:14.35,dur:1.42,m:m,g:.34,a:'soft',b:'bow',e:lev([[14.35,-52],[15.1,-38],[15.78,-24]]),c:keys([[14.35,0],[15.8,.5]]),rise:.3,fall:.10,n:3,wide:1,cents:8,vib:8,shake:.4});if(j>2)players(T,{at:14.4,dur:1.38,m:m,g:.26,a:'oo',b:'ah',e:lev([[14.35,-52],[15.1,-38],[15.78,-24]]),rise:.3,fall:.10,n:3,wide:1,vib:8})});
    var loud=lev([[15.75,-23],[16.4,-25],[17.6,-32],[18.3,-32],[19.6,-27.5],[21.0,-23],[21.85,-20.5],[22.1,-19.5],[23.2,-19],[24.3,-17],[25.6,-14.5]]),open=keys([[15.8,.25],[17.5,.08],[18.5,.10],[21,.32],[22.1,.62],[24.4,1]]);
    /* D, A/C#, Bm7, Gmaj9, A7sus, A: and the highest voice climbs through all of it to a C sharp that is left hanging */
    [[15.78,2.5,[50,57,62,66]],[18.22,2.2,[49,57,61,64]],[20.38,1.65,[47,54,62,66]],[21.98,1.38,[43,50,59,62,66]],[23.32,1.05,[45,52,57,62,67]],[24.33,1.3,[45,52,57,61,64,69]]].forEach(function(c,k){c[2].forEach(function(m,j){
        players(T,{at:c[0],dur:c[1],m:m,g:(k?.36:.42)*Math.pow(.95,j),a:'soft',b:'bow',e:loud,c:open,rise:k?.34:.16,fall:.5,n:m<56?4:5,wide:.9,cents:7,vib:9,shake:k>2?.30:0});
        if(j)players(T,{at:c[0]+.03,dur:c[1],m:m+(j>2?0:12),g:.26,a:'oo',b:'ah',e:loud,c:open,rise:k?.42:.3,fall:.55,n:4,wide:1,cents:9,vib:11,rate:5});
        if(j<3)players(T,{at:c[0]+.05,dur:c[1],m:m,g:.30,a:'horn',b:'brass',e:loud,c:open,rise:.45,fall:.4,n:2,wide:.4,cents:4,vib:3})});
      if(k>1)players(T,{at:c[0],dur:c[1],m:c[2][0]-12,g:.40,a:'soft',b:'bow',e:loud,c:open,rise:.12,fall:.3,n:3,wide:.25,cents:4,vib:3})});
    var LINE=[[18.22,69],[19.3,71],[19.95,73],[20.5,74],[21.3,76],[21.98,78],[22.72,81],[23.45,83],[24.33,85]];
    LINE.forEach(function(n,k){var e=k<8?LINE[k+1][0]:25.65,o={at:n[0],dur:e-n[0]+.02,m:n[1],from:k?LINE[k-1][1]:0,e:loud,c:open,rise:.14,fall:.22,cents:7,lag:.02};
      o.g=.42;o.a='soft';o.b='gleam';o.n=6;o.vib=14;o.wide=.8;players(T,o);o.m-=12;if(o.from)o.from-=12;o.g=.30;o.b='bow';players(T,o);o.m+=12;if(o.from)o.from+=12;o.g=.34;o.a='oo';o.b='ah';o.n=5;o.vib=16;o.wide=1;players(T,o)});
    /* short bows underneath, a few to a chord at first, then more and more: that is what makes it faster and faster */
    [[18.22,2.16,4,[45,57,52,57]],[20.38,1.60,8,[47,59,54,59,50,62,54,59]],[21.98,1.34,12,[43,55,50,55,47,59,50,55,43,62,50,59]],[23.32,1.01,10,[45,57,52,57,50,62,52,57,50,64]],[24.33,1.27,14,[45,57,52,57,49,61,52,57,45,64,52,61,57,69]]].forEach(function(c,k){for(var i=0;i<c[2];i++){
      var a=c[0]+c[1]*i/c[2],b=c[3][i%c[3].length],ac=(i%4?.7:1)*[2.5,2.6,2.5,2.2,1.7][k],o={at:a,dur:.035,m:b,g:.95*ac,a:'bow',b:'gleam',e:loud,c:function(t){return Math.min(1,open(t)+.4)},rise:.007,fall:.13-.012*k,n:4,wide:.5,pan:i%2?.35:-.35,cents:6,vib:1,lag:.012};players(T,o);o.m+=12;o.g=.5*ac;o.pan=-o.pan;players(T,o);if(!(i%4))knock(T,a,[[82,1,.10],[131,.6,.07],[205,.3,.04]],loud(a)*1.5,0,.12,.002)}});
    /* the floor drops away as we go through the nought */
    knock(T,22,[[49,1,.75],[98,.5,.5],[146.8,.30,.35]],.23,0,0,.02);
    lay(T,room(T,{size:1.5,long:3.2,dark:5200,pre:.02}),13.5,lev([[13.5,-8],[24,-7],[26,-9]]));
    veil(T,keys([[24.25,21000],[24.72,2600],[25.1,900],[25.6,520]]));
    return T}
  /* the square falls away below: a hundred thousand people as one far breath, and ships on the river blowing in the new year */
  function below(T){
    var X=part(16.6,26),f=keys([[16.6,2600],[19,1900],[21,1100],[23,650],[25.6,380]]);
    mass(X,0,8.9,[0,.9,1,.95,.8,.7,.6,.5],[V.a,V.ae,V.o,V.a],1,9);for(var i=0;i<26;i++)cheer(X,.4+R()*5.4,.10,1);
    finish(X,.055,0);
    [[2.75,38,2.5,-.6],[3.95,45,2.2,.65],[6.0,50,1.5,.2]].forEach(function(h){players(X,{at:16.6+h[0],dur:h[2],m:h[1],g:.075,a:'horn',b:'brass',e:function(){return 1},c:function(){return .7},rise:.35,fall:.5,n:2,wide:.1,pan:h[3],cents:5,vib:1})});
    var Y=room(X,{size:1.9,long:3.6,dark:2400,pre:.05});veil(X,f);Y.t0=X.t0;veil(Y,f);var g=lev([[16.6,-60],[17.6,-6],[19.5,-3],[22,-6],[24,-13],[25.6,-22]]);lay(T,X,16.6,function(t){return t>25.6?0:g(t)*.7});lay(T,Y,16.6,function(t){return t>25.6?0:g(t)*.8})}
  /* the wind: roar, body, edge */
  function wind(O){
    var T=part(17.9,25.9),gust=[],i;for(i=0;i<140;i++)gust.push([18+i*.06,(i&1?1:-1)*R()]);var gu=keys(gust),v=keys([[17.8,0],[20,.16],[22,.46],[23.4,.72],[24.7,1],[25.6,1.12]]);
    function lv(K,deep){var l=lev(K);return function(t){return l(t)*(1+deep*gu(t))*(t>25.6?Math.exp(-(t-25.6)/.022):1)}}
    air(T,18,7.8,1,.7,function(t){return 90+130*v(t)},lv([[18,-60],[19,-24],[21.8,-10],[24.6,4],[25.6,8]],.45),.8);
    air(T,18,7.8,0,.7,function(t){return(260+620*v(t))*(1+.18*gu(t))},lv([[18,-60],[19,-33],[21.8,-20],[24.5,-4],[25.0,1],[25.6,5]],.3),1);
    air(T,18,7.8,0,3.5,function(t){return(700+1100*v(t))*(1+.12*gu(t+.4))},lv([[18,-60],[20,-40],[22,-28],[24.5,-16],[25.1,-24],[25.6,-28]],.5),.9);
    air(T,18,7.8,2,.6,function(t){return 3000+1500*v(t)},lv([[18,-60],[20,-48],[22,-34],[24.5,-21],[24.9,-27],[25.6,-25]],.2),1);
    air(T,24.55,1.0,1,.8,keys([[24.55,190],[25.5,80]]),lev([[24.55,-60],[24.72,8],[25.0,-2],[25.5,-60]]),.3);
    /* through the opening of the 0 at 22.0: it goes by on both sides, and it fizzes */
    [-1,1].forEach(function(s){air(T,21.35,1.7,0,.9,keys([[21.35,420],[21.98,2300],[22.12,1500],[23,300]]),lev([[21.35,-60],[21.7,-25],[21.99,-6],[22.10,-9],[22.45,-24],[23.05,-60]]),.3,keys([[21.5,s*.15],[21.99,s*.9],[22.2,s]]));
      for(i=0;i<130;i++){var t=22+G()*.16;knock(T,t,[[2400+R()*5200,1,.002+R()*.002]],.05*(.2+R())*Math.exp(-Math.abs(t-22)*5),s*(.4+.6*R()),.5)}});
    veil(T,keys([[23.6,21000],[24.7,3600],[25.2,1500],[25.6,1000]]));lay(O,T,17.9,function(){return 1})}
  /* from 25.6: weightless. From 35.5: the sun */
  function orbit(){
    var T=part(25.5,47.5),q=.88,m0=28.03,i,t,quiet=lev([[25.5,-60],[25.72,-50],[26.8,-44],[28,-42],[31.5,-38],[34.2,-36],[35.5,-33],[36.5,-27],[37.55,-20.5],[38.6,-22],[40.5,-28],[43,-36],[45.5,-47],[47.1,-60]]),
      light=keys([[25.6,0],[31.5,.10],[35.5,.22],[37.6,1],[39,.7],[42,.15],[45,0]]);
    function chord(at,dur,N,o){N.forEach(function(m,j){players(T,{at:at,dur:dur,m:m,g:(o.g||.5)*Math.pow(.95,j),a:o.a,b:o.b,e:quiet,c:light,rise:o.rise||1.1,fall:o.fall||1.5,n:o.n||4,wide:o.wide||1,cents:o.cents||8,vib:o.vib||6,rate:4.6,lag:.12,shake:o.shake})})}
    /* open fifths without a third, then B minor, G, E minor, A: every harmony a little lighter than the one before */
    [[25.62,2.5,[62,69,76]],[m0,2*q,[59,66,69,74]],[m0+2*q,2*q,[55,62,66,71]],[m0+4*q,2*q,[52,59,62,67,74]],[m0+6*q,q,[57,62,64,67]],[m0+7*q,35.5-m0-7*q,[54,62,64,69,74]]].forEach(function(c,k){
      chord(c[0],c[1],c[2],{a:'soft',b:'bow',rise:k?1.0:.5,g:.5});chord(c[0]+.1,c[1],c[2].slice(-3),{a:'oo',b:'ah',rise:1.2,g:.34,n:3})});
    players(T,{at:25.6,dur:9.5,m:93,g:.16,a:'soft',e:quiet,rise:.35,fall:2.5,n:4,wide:1,cents:5,vib:4});                  /* a thread of light that was there all along */
    /* the pulse: slow, deep, soft */
    for(i=-1;i<4;i++){var g=.050+.009*i;t=m0+i*2*q;knock(T,t,[[73.4,1,.34],[36.7,.6,.4],[146.8,.40,.22],[220,.18,.14]],g,0,0,.018);knock(T,t+.27,[[73.4,1,.24],[146.8,.22,.16]],g*.5,0,0,.018)}
    /* far bells */
    [[25.93,86,.022,.35],[27.0,93,.018,-.6],[29.79,90,.020,.65],[31.55,88,.020,-.5],[33.31,93,.020,.5],[34.6,98,.018,-.3]].forEach(function(b){var f=hz(b[1]);knock(T,b[0],[[f,1,1.1],[f*1.0009,.5,1.2],[f*2.756,.16,.35],[f*5.4,.04,.1]],b[2],b[3],.02,.003)});
    /* somebody remembers the tune: should auld acquaintance be forgot, and */
    var sing=lev([[27,-38],[28.1,-33],[30.7,-30],[33,-31],[34.3,-29],[35.5,-27],[36.6,-22.5],[37.7,-19.5],[38.8,-21.5],[40.2,-31],[41,-60]]),open=keys([[27,.35],[30.8,.65],[32.9,.5],[34.4,.7],[36.5,.9],[37.7,1],[40,.6]]),
      TUNE=[[m0-q,69,.92],[m0,74,1.5],[m0+1.5*q,74,.5],[m0+2*q,74,1],[m0+3*q,78,1],[m0+4*q,76,1.5],[m0+5.5*q,74,.5],[m0+6*q,76,1],[m0+7*q,78,1.48],[35.5,81,1.19],[36.55,83,1.19],[37.6,86,3.0]];
    TUNE.forEach(function(n,k){var same=k&&TUNE[k-1][1]===n[1],again=k<11&&TUNE[k+1][1]===n[1],o={at:n[0],dur:n[2]*q-(again?.13:.03),m:n[1],from:k&&!same?TUNE[k-1][1]:0,e:function(t){return sing(t)*(1+.28*Math.exp((n[0]-t)/.22))},c:open,rise:k?same?.10:.14:.45,fall:k===11?1.6:again?.11:.17,lag:.018,cents:6,slide:.12};
      o.g=k<9?1:.80;o.a='oo';o.b='ah';o.n=5;o.lead=k<9?3:2;o.vib=17;o.rate=5.3;o.wide=.34;players(T,o);o.m-=12;if(o.from)o.from-=12;o.g=k<9?.26:.50;o.a='soft';o.b='bow';o.n=k<9?3:6;o.lead=0;o.vib=11;o.wide=.5;players(T,o);if(k>8){o.a='horn';o.b='brass';o.n=3;o.g=.46;o.vib=4;o.wide=.25;players(T,o)}
      air(T,n[0],n[2]*q,0,2.2,function(){return 2100},function(t){return .10*sing(t)*Math.min(1,(t-n[0])/.1)},.5)});
    /* sunrise: G, A, D */
    [[35.4,1.2,[43,50,59,62,67,69,74]],[36.5,1.15,[45,52,57,61,64,69,76]],[37.56,3.2,[38,45,50,57,62,66,69,74,78]],[40.6,1.9,[50,55,59,62,67,71]],[42.3,3.0,[50,57,62,66,69]]].forEach(function(c,k){
      chord(c[0],c[1],c[2],{a:'soft',b:'bow',g:.46,n:5,rise:k===2?.16:k>2?1.1:.6,fall:k<2?.5:1.7,vib:10});chord(c[0]+.05,c[1],c[2].slice(-4),{a:'oo',b:'ah',g:.32,n:4,rise:k===2?.3:.8,fall:k<2?.5:1.8,vib:12});
      chord(c[0],c[1],c[2].slice(0,k<3?4:2),{a:'horn',b:'brass',g:.44,n:3,wide:.5,rise:k===2?.12:.7,fall:k<2?.35:1.6,vib:3,cents:4})});
    var high=lev([[35.5,-60],[36.2,-42],[37.55,-26],[38.4,-28],[41,-45],[43,-60]]);[[86,-.5],[90,.5],[93,-.2],[98,.2]].forEach(function(n,j){players(T,{at:35.6+j*.45,dur:7-j*.45,m:n[0],g:.5*Math.pow(.8,j),a:'soft',b:'bow',e:high,c:light,rise:.8,fall:1,n:6,pan:n[1],wide:.5,cents:9,vib:12,shake:.35})});
    /* drum and cymbal rolling towards the light, and the light */
    for(i=0;i<64;i++){t=35.7+i*.0297;var u=i/64;knock(T,t,[[73.4*(1+G()*.004),1,.26],[110,.5,.18],[165,.24,.1]],.010+.045*u*u,G()*.3,.10,.004)}
    air(T,35.8,5.6,2,.6,keys([[35.8,5200],[37.6,3300],[41,7000]]),lev([[35.8,-60],[36.4,-44],[37.58,-24],[37.8,-25],[39,-36],[41.3,-60]]),1);
    [57,61,64,69,71,73,76,78,81,83,85,88,90,93].forEach(function(m,j){harp(T,36.78+.80*Math.pow(j/14,.86),m,.022+.0022*j,-.6+1.2*j/13)});[[37.6,50,.10],[37.6,62,.09],[37.63,74,.07],[38.47,69,.045],[38.9,74,.045],[39.35,78,.045],[39.8,81,.04]].forEach(function(b,j){harp(T,b[0],b[1],b[2],j%2?.35:-.35)});
    knock(T,37.6,[[36.7,1,.9],[73.4,.9,.7],[110,.4,.4],[146.8,.4,.35]],.19,0,.08,.006);
    [[0,74,.06],[0,86,.06],[.09,81,.032],[.20,90,.034],[.33,93,.029],[.47,98,.022],[.64,102,.015],[.85,105,.011],[1.9,93,.02],[2.6,98,.014]].forEach(function(b,j){var f=hz(b[1]);knock(T,37.6+b[0],[[f,1,1.2],[f*1.001,.5,1.4],[f*2.756,.2,.35],[f*5.4,.05,.1]],b[2],j%2?.45:-.45,.03,.002)});
    /* and once more, almost too soft to be sure */
    [[42.3,81,.022],[43.05,86,.024],[44.1,90,.016]].forEach(function(b,j){var f=hz(b[1]);knock(T,b[0],[[f,1,1.0],[f*1.001,.5,1.1],[f*2.756,.12,.3]],b[2],j%2?.3:-.3,.02,.003)});
    lay(T,room(T,{size:2.1,long:5.6,dark:4200,pre:.035}),25.5,lev([[25.5,-3],[35,-4],[37.6,-8],[41,-5],[47,-5]]));
    return T}
  /* a limiter that sees what is coming; c(t): how loud a peak may be, less while the finale needs the space */
  function ceiling(T,c){
    var B=Math.round(.0015*SR),N=T[0].length,n=Math.ceil(N/B)+2,g=new Float32Array(n).fill(1),k,i,m,q;
    for(k=0;k<n-1;k++){m=1e-9;for(i=k*B;i<N&&i<k*B+B;i++)m=Math.max(m,Math.abs(T[0][i]),Math.abs(T[1][i]));q=c(k*B/SR)/m;if(q<1){g[k]=Math.min(g[k],q);g[k+1]=Math.min(g[k+1],q)}}
    for(k=1;k<n;k++)g[k]=Math.min(g[k],g[k-1]+(1-g[k-1])*.028);for(k=n-2;k>=0;k--)g[k]=Math.min(g[k],g[k+1]+.14);
    T.forEach(function(d){for(i=0;i<N;i++){k=i/B|0;d[i]*=g[k]+(g[k+1]-g[k])*(i/B-k)}})}
  function score(sr){
    var was=SR,one=function(){return 1};SR=sr;seed=2027;z=1;SINE=new Float32Array(4096);for(var i=0;i<4096;i++)SINE[i]=Math.sin(i/4096*6.2831853);
    var T=part(0,47.5);lay(T,street0(),0,one);comet(T);lay(T,rise0(),13.5,function(t){return t>25.6?Math.exp(-(t-25.6)/.05):1});below(T);wind(T);lay(T,orbit(),25.5,function(t){return Math.min(1,Math.max(0,(47.4-t)/2))});
    ceiling(T,keys([[0,.46],[1.1,.55],[1.149,.72],[1.45,.62],[1.75,.48],[2.4,.36],[3.4,.28],[11.5,.32],[15.2,.29],[15.7,.29],[15.86,.36],[18,.5],[21.5,.62],[24,.76],[47,.76]]));SR=was;SINE=null;CYC={};return T}
  return{SR:SR,score:score,
    /* people talking all over a square; nothing in it is a word */
    murmur:function(){seed=11;var T=tape(9),all=Object.keys(V);
      for(var k=0;k<46;k++){var p=person(),pan=Math.max(-1,Math.min(1,G()*1.2)),g=.25+R()*R()*.9,t=R()*9,end=t+7.4;
        while(t<end){var d=.7+R()*1.9,m=Math.max(2,Math.round(d*(3.8+R()*1.6))),a=[0],v=[V[pick(all)]],f=[],lift=1+G()*.12;
          for(var j=0;j<m;j++){a.push(.55+R()*.45,j<m-1?.06+R()*.22:0);v.push(V[pick(all)],V[pick(all)])}
          for(j=0;j<=m;j++)f.push(p.f*lift*(1.16-.26*j/m+G()*.10));
          voice(T,{at:t,dur:d,f:f,a:a,v:v,buzz:1,air:.16,tilt:.16+R()*.3,size:p.size,g:g,pan:pan});t+=d+.25+R()*.9}}
      mass(T,0,9,[1,1],[V.er,V.o,V.e,V.a],.42,5,1);return finish(street(T,.42,0,1),.1)},
    /* the same square, excited */
    cheer:function(){seed=12;var T=tape(9);for(var k=0;k<74;k++)cheer(T,R()*9,.55,R()<.45);mass(T,0,9,[1,1],[V.a,V.ae,V.o,V.a],1.5,8,1);
      for(k=0;k<3;k++)whistle(T,1+k*2.6+R(),.022,G());return finish(street(T,.45,0,1),.1)},
    /* thousands on one beat: "hey". i: which take */
    shout:function(i){seed=900+i*77;var T=tape(1.35);
      for(var k=0;k<84;k++){var p=person(),f=p.f*(1.75+R()*.6),lag=k<22?Math.abs(G())*.018:Math.abs(G())*.040+R()*.035,d=.29+R()*.17,near=k<22;
        voice(T,{at:.004+lag,dur:.05,f:[f,f],a:[0,1,.6],v:[V.e,V.e],buzz:0,air:1.2,tilt:.6,size:p.size,g:.35,pan:0});
        voice(T,{at:.022+lag,dur:d,f:[f*.9,f*1.1,f*1.04,f*.90,f*.68],a:[0,.9,1,.95,.86,.72,.52,.3,.12,0],v:[V.e,V.ae,V.e,V.ei],buzz:1,air:.5,tilt:near?.62:.30,size:p.size,g:near?1:.7,pan:Math.max(-1,Math.min(1,G()*1.25)),rough:2,wide:1})}
      mass(T,.010,.44,[.2,1,.9,.6,.28,.1,0],[V.e,V.ae,V.e],3.8,8);return finish(street(T,.5),0,.9)},
    /* single far voices for the first fifty seconds */
    call:function(i){seed=400+i*31;var T=tape(1.9),k;if(i<2){whistle(T,.05,.8,0);if(i)whistle(T,.62,.7,.1)}else if(i<4)for(k=0;k<3;k++)cheer(T,.05+k*.09,1,0,.5);else for(k=0;k<16;k++)cheer(T,.04+R()*.3,.8,0,.45);
      return finish(street(T,.75),0,.5)},
    /* one chord of the festival, short and bright. i: D A Bm G */
    stab:function(i){seed=40+i;var T=tape(1.15);
      [[50,57,62,66,69,74],[45,57,61,64,69,73],[47,59,62,66,71,74],[43,55,59,62,67,71]][i].forEach(function(m,j){[-8,0,7].forEach(function(c,s){
        saw(T,.002,1.05,440*Math.pow(2,(m-69+c/100)/12),.5*Math.pow(.93,j),(s-1)*(.35+j*.09),function(t){return Math.min(1,t/.003)*(.8*Math.exp(-t/.13)+.2*Math.exp(-t/.42))*Math.min(1,(1.05-t)*8)},function(t){return 620+6200*Math.exp(-t/.085)})})});
      return finish(street(T,.20),0,.9)},
    /* plucked string at A4 and little bell at D6; other notes by playing them faster or slower */
    pluck:function(){seed=50;var T=tape(.7);[-5,5].forEach(function(c,s){saw(T,.001,.65,440*Math.pow(2,c/1200),.6,s?.4:-.4,function(t){return Math.min(1,t/.002)*Math.exp(-t/.13)*Math.min(1,(.65-t)*12)},function(t){return 700+6500*Math.exp(-t/.045)})});return finish(T,0,.9)},
    glock:function(){var T=tape(2.4);[[1,1,.62],[2,.10,.4],[2.756,.34,.26],[5.404,.12,.09],[8.93,.05,.04]].forEach(function(p,j){var w=6.2831853*1174.66*p[0]/SR;
      for(var i=0;i<T[0].length;i++){var t=i/SR,s=Math.sin(w*i)*p[1]*Math.exp(-t/p[2])*Math.min(1,i/24)*Math.min(1,(2.4-t)*4);T[0][i]+=s*(j&1?.7:1);T[1][i]+=s*(j&1?1:.8)}});return finish(T,0,.9)},
    kick:function(){seed=60;var T=tape(.5);skin(T,.001,175,49,.115,.026,.9,0,.5);return finish(T,0,.95,.998)},
    /* a row of big drums, not quite together */
    drum:function(){seed=61;var T=tape(1.9);[[0,64,-.5],[.006,58,.45],[.011,78,.1],[.017,70,-.2],[.021,88,.6]].forEach(function(d){skin(T,.002+d[0],d[1]*2.3,d[1],.24,.045,.6,d[2],1.1)});
      for(var k=0;k<14;k++)clap(T,.002+R()*.02,1.2,R()*2-1);return finish(street(T,.55),0,.95,.995)},
    /* everybody claps on the same beat, nearly */
    claps:function(){seed=62;var T=tape(.8);for(var k=0;k<150;k++)clap(T,Math.max(.001,.03+G()*(k<50?.010:.020)),.3+R()*R(),Math.max(-1,Math.min(1,G()*1.3)));return finish(street(T,.42),0,.9)},
    hat:function(){seed=63;var T=tape(.09),h=0;for(var i=0;i<T[0].length;i++){var x=R()*2-1,t=i/SR,s=(x-h)*Math.exp(-t/.016)*Math.min(1,i/8);h=x;T[0][i]=s;T[1][i]=s*(.8+.2*Math.sin(i*.3))}return finish(T,0,.9)},
    /* four seconds of drum roll, from nothing */
    roll:function(){seed=64;var T=tape(3.55);for(var k=0;k<56;k++){var t=k/16,u=k/56,g=(.10+.9*u*u)*(k&1?.72:1);skin(T,t+.001,330,196,.030,.012,g*.5,k&1?.25:-.25,2.6)}return finish(street(T,.30),0,.9)},
    /* midnight: the roar and everything in it. A second wave when the great willow opens */
    people:function(){seed=1;var T=tape(23),k,t,E=[0,1,1,.98,.92,.86,.78,.70,.64,.66,.74,.66,.34,.72,.80,.62,.45,.32,.22,.15,.10,.06,.03,0],e=function(t){return along(E,Math.min(1,t/23))};
      mass(T,.01,22.8,E.map(function(x,i){return i?x:.35}),[V.a,V.a,V.ae,V.o],5.5,12);mass(T,.03,3.4,[.3,1,1,.95,.85,.7,.5,.28,.1,0],[V.a,V.ae],6.5,8);mass(T,12.95,3.6,[0,.8,1,.85,.6,.35,.15,0],[V.o,V.a,V.o],5,6);
      for(k=0;k<136;k++){var p=person(),f=p.f*(1.9+R()*.8),w=k>95;voice(T,{at:w?12.98+R()*.35:.02+Math.abs(G())*.12,dur:1.1+R()*2.1,f:[f*.75,f*1.05,f*1.16,f*1.08,f*.85],a:[0,1,1,.9,.6,0],v:w?[V.u,V.o,V.a,V.o]:[V.ae,V.a,V.a,V.a,V.o],buzz:1,air:.6,tilt:k%3?.28:.6,size:p.size,g:.95,pan:Math.max(-1,Math.min(1,G()*1.3)),rough:2.2,wide:1})}
      for(k=0;k<190;k++){t=.6+18*Math.pow(R(),1.35);cheer(T,t,1.15*e(t),t>5||R()<.5)}
      for(k=0;k<30;k++){t=.5+16*Math.pow(R(),1.2);whistle(T,t,.34*Math.sqrt(e(t))*(.35+R()*.65),Math.max(-1,Math.min(1,G()*1.1)))}
      for(k=0;k<34;k++){t=.35+15*Math.pow(R(),1.3);horn(T,t,1.0*Math.sqrt(e(t))*(.3+R()*.7),Math.max(-1,Math.min(1,G()*1.3)))}
      for(k=0;k<5200;k++){t=.9+18*Math.pow(R(),1.1);clap(T,t,.62*Math.min(1,(t-.7)/1.6)*Math.sqrt(e(t))*(.2+R()*R()*.8),R()*2-1)}
      return finish(street(T,.40),0,.9)},
    /* the shells, where sky.js bursts them (light is faster than sound, hence the little lag) */
    fire:function(){seed=5;var T=tape(23),lag=.05;
      [[0,1,0,1.1],[1.5,1,-.7,.75],[1.8,1,.7,1],[2.35,0,0,.7],[4.2,0,.5,.85],[4.4,1,-.5,.75],[6.5,1,-.45,.8],[6.7,1,.5,.8],[7.8,1,-.45,.8],[8.5,1,.1,.8],[9.2,1,-.6,1],[9.35,1,.65,1],[9.7,0,0,.95],[10.45,1,-.35,.95],[10.65,0,.4,.95],[10.8,1,0,1.1],
        [13,1,0,1.7],[13.03,0,-.6,1.5],[13.09,0,.6,1.5],[18.8,0,-.5,.28],[20.6,0,.6,.22]].forEach(function(s){shell(T,s[0]+lag,s[1],s[2],s[3])});
      [-.8,-.4,0,.4,.8].forEach(function(p,i){whizz(T,5.95+i*.05,.75,.11,p,700+i*60,1500+i*90)});whizz(T,11.6,.95,.075,0,820,2500);
      [[.7,1.6,0,.6],[2.3,1.2,.5,.4],[8.45,.8,0,.6],[8.6,.8,-.7,.5],[8.8,.8,.7,.5],[9.4,.8,-.4,.4],[9.8,1.2,.2,.5],[11,1.0,0,.55],[13.5,4.6,0,.55],[14.2,3.0,-.6,.28],[14.4,3.0,.6,.28],[19.1,1.0,-.5,.12]].forEach(function(c){crackle(T,c[0],c[1],c[2],c[3])});
      T.forEach(function(d){for(var i=0;i<d.length;i++)d[i]=Math.tanh(d[i])});return finish(street(T,.62,1),0,.9,.9935)},
    /* the square sings a line without words. Starts at 6.4 s */
    choir:function(){seed=70;var T=tape(9.4);[[6.5,71,.5],[7,69,.75],[7.75,66,.25],[8,66,.5],[8.5,62,.5],[9,64,.75],[9.75,62,.25],[10,64,.5],[10.5,66,.5],[11,62,.75],[11.75,59,.25],[12,59,.5],[12.5,57,.5],[13,62,2.6]].forEach(function(n){
        for(var k=0;k<22;k++){var m=k%2,f=440*Math.pow(2,(n[1]-69-(m?12:0)+G()*.16)/12),j=Math.abs(G())*.035;
          voice(T,{at:n[0]-6.4+j,dur:n[2]+.09,f:[f*.97,f,f,f*1.003,f],a:n[2]>.4?[0,1,.95,.9,.8,.25,0]:[0,1,.8,0],v:[V.o,V.a,V.a,V.o],buzz:1,air:.22,tilt:.22+R()*.2,size:m?1:1.16,g:.6,pan:Math.max(-1,Math.min(1,G()*1.4)),rough:.7})}});
      return finish(street(T,.6),0,.8)},
    /* a concert hall for the convolver, at the context's own rate: 25 ms of nothing, a few walls, then a tail in which the treble dies first */
    hall:function(sr,s){seed=3;var len=Math.round(sr*s),T=[new Float32Array(len),new Float32Array(len)],pre=Math.round(sr*.025);
      T.forEach(function(d,ch){var lo=0,lo2=0;
        for(var i=pre;i<len;i++){var t=(i-pre)/sr,k=.62*Math.exp(-t*2.1)+.035;lo+=(R()*2-1-lo)*k;lo2+=(lo-lo2)*Math.min(1,k*2.2);d[i]=lo2/Math.sqrt(k)*Math.exp(-t*1.75)*Math.min(1,t/.05+.15)*(1-i/len)}
        [[.011,.5],[.019,-.42],[.031,.36],[.043,-.27],[.061,.2],[.078,-.16]].forEach(function(e,j){d[pre+Math.round(sr*(e[0]+ch*.0037+j*ch*.0011))]+=e[1]*1.6})});
      return T}
  };
}
/* what is made, in the order it is wanted; anything missing when its moment comes is simply left out */
var kit={},making=null,HALL=NY.touch?3.2:4.2;
function buffer(T,sr){var b;try{b=new AudioBuffer({numberOfChannels:2,length:T[0].length,sampleRate:sr})}catch(e){b=ac.createBuffer(2,T[0].length,sr)}b.getChannelData(0).set(T[0]);b.getChannelData(1).set(T[1]);return b}
function make(sr){
  return making=making||new Promise(function(done){
    var jobs=[['hall',sr,HALL],['kick'],['pluck'],['glock'],['hat'],['claps'],['stab',0],['stab',1],['stab',2],['stab',3],['drum'],['roll'],['shout',0],['shout',1],['shout',2],['cheer'],['murmur'],['people'],['fire'],['choir']],i;for(i=0;i<5;i++)jobs.push(['call',i]);
    var left=jobs.length;
    function got(j,T){if(j[0]==='score'){try{kit.score=buffer(T,j[1])}catch(e){}joined();return}
      try{var n=j[0];kit[n==='hall'?n+j[1]:n+(j[1]===undefined?'':j[1])]=buffer(T,n==='hall'?j[1]:32000)}catch(e){}if(!--left)done()}
    function here(){var W=workshop();(function next(){var j=jobs.shift();if(!j)return;got(j,W[j[0]](j[1],j[2]));setTimeout(next,40)})()}
    try{
      var url=URL.createObjectURL(new Blob(['var W=('+workshop+')();onmessage=function(e){e.data.forEach(function(j){var T=W[j[0]](j[1],j[2]);postMessage([j,T],[T[0].buffer,T[1].buffer])});close()}'],{type:'text/javascript'})),w=new Worker(url);
      w.onmessage=function(e){got(e.data[0],e.data[1])};w.onerror=function(){if(left===jobs.length)here()};w.postMessage(NY.reduce?jobs:jobs.concat([['score',NY.touch?(navigator.deviceMemory||4)<4?24000:32000:Math.min(sr,48000)]]));      /* the crossing comes last; without a worker there is none */
      setTimeout(function(){URL.revokeObjectURL(url)},4000);
    }catch(e){here()}
  });
}

/* ---------- fetching the recordings: up to six tries, decoded once ---------- */
var coming={};
function need(name){
  return coming[name]=coming[name]||new Promise(function(ok,no){var n=0;(function go(){
    fetch(DIR+name+'.mp3'+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.arrayBuffer()})
      .then(function(a){return new Promise(function(y,x){var p=context().decodeAudioData(a,y,x);if(p&&p.catch)p.catch(x)})})
      .then(function(b){kit[name]={b:b,t:start(b)};ok(kit[name])})
      .catch(function(e){if(++n<6)setTimeout(go,[800,2000,5000,12000,30000][n-1]);else{coming[name]=null;no(e)}})})()});
}
/* where the click is, less the place it was put */
function start(b){var d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.19|0),m=0,k=0;for(var i=0;i<n;i++)if(Math.abs(d[i])>m){m=Math.abs(d[i]);k=i}return k/b.sampleRate-CLICK}

/* ---------- one evening of sound on any context (the live one, or an offline one) ---------- */
function hall(ac){var sr=ac.sampleRate,k='hall'+sr;return kit[k]=kit[k]||buffer(workshop().hall(sr,HALL),sr)}
var hiss={};
function noise(ac){
  var sr=ac.sampleRate;if(hiss[sr])return hiss[sr];
  var b=ac.createBuffer(1,sr*3,sr),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;return hiss[sr]=b;
}
/* D A Bm G: a bass note and four above it */
var CHORD=[[38,[62,66,69,74]],[33,[61,64,69,73]],[35,[62,66,71,74]],[31,[62,67,71,74]]],LAST=[1,3,1,0,1,0,3,1,3,1];           /* LAST: ten..one */
function chord(n){return n>12?Math.floor((60-n)/4)%4:n>10?0:n>0?LAST[10-n]:0}
function Engine(ac,dest,spread){
  var dead=false,live=[],pad=null,crowd=null,yard=null,struck=false;
  function gain(v,to){var g=ac.createGain();g.gain.value=v;if(to)g.connect(to);return g}
  function slow(p){try{p.automationRate='k-rate'}catch(e){}return p}                  /* once every 128 samples is plenty, and far cheaper */
  function filter(type,f,q,to){var x=ac.createBiquadFilter();slow(x.frequency);x.type=type;x.frequency.value=f;x.Q.value=q;if(to)x.connect(to);return x}
  function pan(v,to){if(!v||!ac.createStereoPanner)return to;var p=ac.createStereoPanner();p.pan.value=v;p.connect(to);return p}
  function delay(s,to){var d=ac.createDelay(.5);d.delayTime.value=s;d.connect(to);return d}
  /* last in line: a limiter, then a curve that cannot give out more than .77 */
  var clip=ac.createWaveShaper(),cv=new Float32Array(4097);
  for(var i=0;i<4097;i++){var x=(i/2048-1)*2,a=Math.abs(x);cv[i]=(x<0?-1:1)*(a<.53?a:.53+.24*Math.tanh((a-.53)/.24))}
  /* floor: everything that happens on the ground; far: it gets duller as we rise; top: where the crossing joins it, and a soft ceiling at .77 for the two together */
  var last=gain(1,dest),stage=gain(1,last),lid=ac.createWaveShaper(),lv=new Float32Array(4097);for(i=0;i<4097;i++){x=(i/2048-1)*2;a=Math.abs(x);lv[i]=(x<0?-1:1)*(a<.7?a:.7+.07*Math.tanh((a-.7)/.07))}
  lid.curve=lv;lid.connect(stage);var top=gain(.5,lid),far=filter('lowpass',ac.sampleRate/2,0,top),floor=gain(1,far),T0=0,mode=null,above=null;
  clip.curve=cv;clip.connect(gain(.9,floor));
  var half=gain(.42,clip),lim=ac.createDynamicsCompressor(),master=gain(1,lim);lim.connect(half);
  lim.threshold.value=-7;lim.knee.value=5;lim.ratio.value=18;lim.attack.value=.002;lim.release.value=.22;
  /* Two ways into it. Music and square make room, above all in the middle where speech lives; voices and deep drums go straight in */
  var room=gain(1,gain(1.55,master)),shine=filter('highshelf',4200,.7,room),notch=filter('peaking',1500,.5,shine);shine.gain.value=6;notch.gain.value=0;slow(notch.gain);
  var dry=gain(1,notch),low=gain(1,gain(.46,master)),voice=gain(1,master),wet=gain(1,notch),rev=ac.createConvolver();rev.buffer=hall(ac);rev.connect(wet);
  [[.118,2700,.17,-.7],[.241,1900,.11,.7]].forEach(function(e){voice.connect(delay(e[0],filter('lowpass',e[1],.3,gain(e[2],pan(e[3],master)))))});      /* loudspeakers down the avenue */
  voice.connect(gain(.05,rev));
  /* where a sound goes: straight on, and some of it into the hall */
  function out(send){var g=gain(1,dry);if(send)g.connect(gain(send,rev));return g}
  var drums=out(.10),tops=out(.08),chords=out(.22),bells=out(.45);
  function play(s,at,end,off,len){if(off===undefined)s.start(at);else s.start(at,off,len);s.stop(end);live.push(s);s.onended=function(){var k=live.indexOf(s);if(k>=0)live.splice(k,1)};return s}
  function hit(name,at,v,side,to,rate){var b=kit[name];if(!b||v<.004)return;var s=ac.createBufferSource();rate=rate||1;s.buffer=b;if(rate!==1)s.playbackRate.value=rate;s.connect(gain(v,pan(side,to)));play(s,at,at+b.duration/rate)}
  function env(p,at,rise,peak,fall){p.setValueAtTime(0,at);p.linearRampToValueAtTime(peak,at+rise);p.exponentialRampToValueAtTime(Math.max(1e-5,peak*.0008),at+rise+fall);p.setValueAtTime(0,at+rise+fall+.005)}
  function tone(type,f,at,rise,peak,fall,to,f0,drop){
    var o=ac.createOscillator(),g=gain(0,to);o.type=type;
    if(f0){o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f,at+drop)}else o.frequency.value=f;
    env(g.gain,at,rise,peak,fall);o.connect(g);return play(o,at,at+rise+fall+.02)}
  function puff(type,f,q,at,rise,peak,fall,to,f1,sweep){
    var s=ac.createBufferSource(),g=gain(0,to),x=filter(type,f,q,g);s.buffer=noise(ac);s.loop=true;
    if(f1){x.frequency.setValueAtTime(f,at);x.frequency.exponentialRampToValueAtTime(f1,at+sweep)}
    env(g.gain,at,rise,peak,fall);s.connect(x);s.start(at,Math.random()*2);s.stop(at+rise+fall+.02);live.push(s);return s}
  /* a bell without the usual minor third in it, so it can stand on a major chord */
  function bell(f,at,v,long,to){
    [[.5,.42,1],[1,1,.86],[1.002,.5,.8],[1.5,.22,.55],[2,.55,.6],[2.52,.2,.42],[3.01,.26,.36],[4.17,.14,.24],[5.43,.08,.15],[6.8,.045,.09]].forEach(function(p){
      if(f*p[0]<9000)tone('sine',f*p[0],at,p[0]<1?.02:.003,v*p[1],long*p[2],to)});
  }
  function ting(m,at,v,side){hit('glock',at,v,side,bells,Math.pow(2,(m-86)/12))}

  /* --- everything that lasts: every value is a function of the seconds left, so it can start anywhere in the minute --- */
  var P=function(l){return clamp(1-l/60,0,1)};
  function draw(p,at,left,f,step){step=step||1.5;p.setValueAtTime(f(left),at);for(var l=Math.ceil(left/step)*step-step;l>1;l-=step)p.linearRampToValueAtTime(f(l),at+left-l);if(left>1)p.linearRampToValueAtTime(f(1),at+left-1)}
  /* it all goes through a gate that opens quickly and is shut again for the breath before midnight */
  function gate(at,left,rise,to){var g=gain(0,to),end=at+left,a=Math.min(at+rise,end-.82);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,a);g.gain.setValueAtTime(1,Math.max(a,end-.80));g.gain.linearRampToValueAtTime(0,end-.47);return g}
  /* warm strings on the chord of the moment, a bass under them that breathes with the drum, and a little moving air */
  function bed(left,at){
    if(pad||left<1.4)return;
    var end=at+left,level=gain(0,pad=gain(1,gate(at,left,left>55?.6:.5,out(.24)))),bass=gain(0,gate(at,left,.3,low)),pump=gain(1,bass);bed.pump=pump.gain;
    draw(level.gain,at,left,function(l){return mix(.22,.36,Math.pow(P(l),1.3))});draw(bass.gain,at,left,function(l){return l>45.5?.10:mix(.22,.42,P(l))});
    function sing(o,which,add){                              /* follow the chords */
      o.frequency.setValueAtTime(hz(which(CHORD[chord(Math.ceil(left))])+add),at);for(var n=Math.ceil(left)-1;n>0;n--)if(chord(n)!==chord(n+1))o.frequency.setValueAtTime(hz(which(CHORD[chord(n)])+add),end-n)}
    function open(l){return 420*Math.pow(9,Math.pow(P(l),1.2))}
    var L=filter('lowpass',400,.4,pan(-.4,level)),H=filter('lowpass',400,.4,pan(.4,level));draw(L.frequency,at,left,open);draw(H.frequency,at,left,open);
    [0,1,2,3].forEach(function(j){[-6,6].forEach(function(c,i){var o=ac.createOscillator();o.type='sawtooth';slow(o.frequency);o.detune.value=c+j;sing(o,function(h){return h[1][j]},0);o.connect(gain(.13-.015*j,i?H:L));play(o,at,end)})});
    [['sine',0,.8],['triangle',12,.5]].forEach(function(v){var o=ac.createOscillator();o.type=v[0];slow(o.frequency);sing(o,function(h){return h[0]},v[1]);o.connect(gain(v[2],pump));play(o,at,end)});
    var s=ac.createBufferSource(),g=gain(0,level),x=filter('bandpass',400,.8,g);s.buffer=noise(ac);s.loop=true;s.connect(x);play(s,at,end);
    draw(x.frequency,at,left,function(l){return 700*Math.pow(8,P(l))});draw(g.gain,at,left,function(l){return mix(.03,.10,P(l))});
    riser(left,at);
  }
  /* the last five seconds pull upwards */
  function riser(left,at){
    var end=at+left,a=Math.max(at,end-5),z=end-.55,k=(a-end+5)/4.45,o=gate(at,left,.3,out(.3)),g=gain(0,o),x=filter('bandpass',500,1.4,g),s=ac.createBufferSource();if(k>.95)return;
    g.gain.setValueAtTime(.006*Math.pow(40,k),a);g.gain.exponentialRampToValueAtTime(.24,z);x.frequency.setValueAtTime(420*Math.pow(15,k),a);x.frequency.exponentialRampToValueAtTime(6300,z);
    s.buffer=noise(ac);s.loop=true;s.connect(x);play(s,a,end);
    [-9,8].forEach(function(c,i){var u=ac.createOscillator(),h=gain(0,pan(i?.5:-.5,o)),y=filter('lowpass',900,.7,h);u.type='sawtooth';slow(u.frequency);u.detune.value=c;
      u.frequency.setValueAtTime(220*Math.pow(2,k),a);u.frequency.exponentialRampToValueAtTime(440,z);y.frequency.setValueAtTime(mix(700,3600,k),a);y.frequency.linearRampToValueAtTime(3600,z);
      h.gain.setValueAtTime(.002*Math.pow(28,k),a);h.gain.exponentialRampToValueAtTime(.056,z);u.connect(y);play(u,a,end)});
    if(left>4.1)hit('roll',end-4.05,.62,0,gate(at,left,.3,drums));
  }
  /* --- the square: a murmur that comes closer, cheering that wins over it, single voices out of the dark --- */
  function swell(l){var s=0;for(var k=1;k<6;k++){var d=(l-10*k+.5)/(l<10*k-.5?2.1:1.1);s+=Math.exp(-d*d)*mix(1,.62,(k-1)/4)}return s}
  var CALLS=[[57.6,4,-.6],[54.2,0,.8],[51.3,2,.4],[47.4,3,-.8],[44.1,1,-.5],[41.6,4,.7],[37.5,2,-.3],[35.2,0,.6],[32.7,3,.9],[31,4,-.7],[27.8,1,.5],[25.6,2,-.9],[23.4,4,.3],[21.7,0,-.6],[18.6,3,.6],[16.9,1,-.8],[14.7,4,-.2],[13.1,2,.8],[11.8,0,.3]];
  function people(left,at){
    if(crowd||left<1.4||!kit.murmur||!kit.cheer)return;
    var end=at+left,g=gate(at,left,left>55?.5:.8,out(.10));crowd=gain(1,g);
    function loop(b,rate,off,f,cut,side){
      var s=ac.createBufferSource(),v=gain(0,pan(side,crowd)),x=filter('lowpass',800,.3,v);s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(x);draw(v.gain,at,left,f,.5);draw(x.frequency,at,left,cut);
      s.start(at,off);s.stop(end);live.push(s)}
    function near(l){return 1900*Math.pow(4.6,P(l))}
    loop(kit.murmur,.96,0,function(l){return mix(.30,.26,P(l))},near,-.25);loop(kit.murmur,1.07,4.3,function(l){return mix(.18,.22,P(l))},near,.3);
    function up(l){return .05+.30*Math.pow(P(l),1.5)+swell(l)*mix(.16,.27,P(l))}
    loop(kit.cheer,1,0,up,near,.2);loop(kit.cheer,.89,5.1,function(l){return .8*up(l)*P(l)},near,-.3);
    CALLS.forEach(function(c){var b=kit['call'+c[1]],l=c[0],t=end-l;if(!b||t<at+.2)return;
      var s=ac.createBufferSource(),v=gain(mix(.16,.34,P(l))*(c[1]<2?.38:1),pan(c[2],g)),x=filter('lowpass',mix(2400,6500,P(l)),.3,v);s.buffer=b;s.playbackRate.value=.92+((l*7)%5)*.04;s.connect(x);play(s,t,t+2.2)});
  }
  /* --- the voices --- */
  function duck(at,len,deep){                                /* the others make room */
    var a=Math.max(ac.currentTime,at-.05),z=at+len-.06;
    room.gain.setTargetAtTime(mix(1,.46,deep),a,.018);room.gain.setTargetAtTime(1,z,.08);notch.gain.setTargetAtTime(-9*deep,a,.018);notch.gain.setTargetAtTime(0,z,.08)}
  function speak(rec,span,at,v,side,to,from){               /* from: seconds already missed */
    var s=ac.createBufferSource(),d=from||0,len=span[1]-d;if(len<.05)return;s.buffer=rec.b;s.connect(gain(v,pan(side,to||voice)));play(s,at,at+len+.02,Math.max(0,rec.t+span[0]+d),len+.02)}
  /* its middle a little before the middle of the second, so that it reads as "the number" */
  function call(n,at,ten){
    var c=NUM[n],r=kit.voices;if(!r||!c)return;
    var t=Math.max(ac.currentTime+.003,at+(ten?-.015:clamp(.42-c[1]/2,-.03,.10)));
    speak(r,c,t,ten?.85:mix(.95,1.05,P(n)),ten?0:n%2?-.22:.22);if(!ten)duck(t,c[1],1)}
  /* from ten on the whole square shouts in that language, and draws breath in between */
  function shout(n,at,k){
    var c=SHOUT[n],r=kit.square,b=kit['shout'+n%3],t=Math.max(ac.currentTime+.003,at-.02);
    if(!yard)yard=gain(1,voice);
    if(r&&c){speak(r,c,t,mix(.80,1.05,k),0,yard);duck(t,.78,1.08)}
    if(b)[[1,0,-.35,1],[1.06,.013,.4,.72]].forEach(function(p){var s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=p[0]*mix(.96,1.07,k);s.connect(gain(mix(.24,.50,k)*p[3]*(r&&c?.20:1),pan(p[2],yard)));play(s,t+p[1],at+1.5)});
    if(n===1){yard.gain.setValueAtTime(1,at+.42);yard.gain.linearRampToValueAtTime(0,at+.62)}
    if(crowd){var g=crowd.gain;g.setValueAtTime(.80,Math.max(at-.05,ac.currentTime));g.linearRampToValueAtTime(1.35,at+.05);g.linearRampToValueAtTime(.80,at+.80)}
  }
  /* a picture cuts in: air rushing towards the beat, then two blades. Every second a little different */
  function cut(n,at,w){
    var v=(n*5)%7/7,side=n%2?-.55:.55,o=tops,t=.20+.08*v,a=at-t;
    if(a>ac.currentTime){var s=ac.createBufferSource(),g=gain(0,null),p=pan(side,o),x=filter('bandpass',400,.9+v,g);g.connect(p);s.buffer=noise(ac);s.loop=true;s.connect(x);
      g.gain.setValueAtTime(.004,a);g.gain.exponentialRampToValueAtTime(.34*w,at-.006);g.gain.linearRampToValueAtTime(0,at+.012);x.frequency.setValueAtTime(320+260*v,a);x.frequency.exponentialRampToValueAtTime(3000+1800*v,at);
      if(p.pan){p.pan.setValueAtTime(side,a);p.pan.linearRampToValueAtTime(-side*.4,at)}play(s,a,at+.03)}
    [[0,.34],[.050+.030*v,.22]].forEach(function(b,i){puff('bandpass',(i?3400:2500)+700*v,2.4,at+b[0],.0008,b[1]*w,.018,o)})}

  /* live, the parts of a beat are put together a few milliseconds apart, so that no frame has to wait for all of them */
  function chore(i,at,f){if(spread&&at-ac.currentTime>.4)setTimeout(function(){if(!dead)f()},i*40);else f()}

  /* --- the beats --- */
  var SCALE=[73,71,69,67,66,64,62,61,59,57];                 /* one..ten */
  function beat(n,at){
    var k=clamp((60-n)/50,0,1),ten=n<=10,q=clamp((10-n)/9,0,1),last=n===1,c=chord(n),turn=n===60||n<10||c!==chord(n+1),h=CHORD[c][1];
    chore(0,at,function(){if(ten)shout(n,at,q);call(n,at,ten)});
    chore(1,at,function(){
      /* drums: one a second, then four to the bar, then hands on every second beat, then the big ones */
      hit('kick',at,ten?mix(.62,.80,q):mix(.34,.58,k),0,low);if(n<=45&&!last)hit('kick',at+.5,mix(.26,.52,k),0,low);
      if(ten||(turn&&n<60))hit('drum',at,ten?mix(.42,.85,q):mix(.16,.40,k),0,low,ten?mix(.96,1.06,q):1);
      if(n<=45&&!last)hit('claps',at+.5,mix(.16,.42,k),0,drums);if(n<=30&&n%4===1&&!last)hit('claps',at+.75,mix(.18,.34,k),.2,drums);
      if(bed.pump){var p=bed.pump;[0,.5].forEach(function(t){if(!t||n<=45){p.setTargetAtTime(.3,at+t,.008);p.setTargetAtTime(1,at+t+.07,.09)}})}});
    chore(2,at,function(){
      hit('stab'+c,at,(ten?mix(.40,.55,q):mix(.18,.40,k))*(turn?1.25:.8),0,chords);
      if(n<=40&&!last)[[.375,.62],[.75,.8]].forEach(function(s){hit('stab'+c,at+s[0],mix(.14,.32,k)*s[1],0,chords)});
      cut(n,at,ten?mix(.7,1,q):mix(.42,.62,k))});
    chore(3,at,function(){
      if(ten){ting(SCALE[n-1]+12,at,mix(.20,.32,q),0);tone('triangle',hz(SCALE[n-1]),at,.004,mix(.10,.17,q),last?.4:.9,chords);tone('sine',hz(SCALE[n-1]+12),at,.004,mix(.05,.10,q),last?.35:.7,chords)}
      else{ting(h[[3,1,2,0][n%4]]+12,at,mix(.13,.20,k),n%2?.3:-.3);if(turn)ting(h[3]+24,at+.02,.08,0)}
      if(!last)[0,.25,.5,.75].forEach(function(t,i){hit('pluck',at+t,mix(.12,.22,k),i%2?.45:-.45,chords,Math.pow(2,(h[[0,2,1,3][i]]+(n%2&&i>1?12:0)-69)/12))})});
    chore(4,at,function(){(last?[.25]:n<=25?[.125,.25,.375,.625,.75,.875]:[.25,.75]).forEach(function(t){hit('hat',at+t,mix(.12,.30,k)*(t%.25?.5:1),t<.5?.35:-.25,tops)})});
    if(last){[wet,drums,tops,chords,bells].forEach(function(g){g.gain.setValueAtTime(1,at+.24);g.gain.linearRampToValueAtTime(0,at+.54)});      /* even the hall holds its breath */
      low.gain.setValueAtTime(1,at+.30);low.gain.linearRampToValueAtTime(0,at+.58);gasp(at+1)}
  }
  /* one breath in, all together */
  function gasp(at){var s=ac.createBufferSource(),g=gain(0,master),x=filter('bandpass',900,.8,g),a=Math.max(ac.currentTime,at-.36);s.buffer=noise(ac);s.loop=true;s.connect(x);
    g.gain.setValueAtTime(.0015,a);g.gain.exponentialRampToValueAtTime(.12,at-.02);g.gain.linearRampToValueAtTime(0,at);x.frequency.setValueAtTime(700,a);x.frequency.exponentialRampToValueAtTime(3800,at);play(s,a,at+.01)}

  /* --- midnight; late: seconds already missed --- */
  var LINE=[[6.5,71,.5],[7,69,.75],[7.75,66,.25],[8,66,.5],[8.5,62,.5],[9,64,.75],[9.75,62,.25],[10,64,.5],[10.5,66,.5],[11,62,.75],[11.75,59,.25],[12,59,.5],[12.5,57,.5],[13,62,4]],      /* "for auld lang syne", public domain */
    BOX=[[15.5,57],[16.05,62],[16.88,62],[17.15,62],[17.7,66],[18.25,64],[19.08,62],[19.35,64],[19.9,66],[20.5,62]];
  function env0(at){var g=gain(0,floor);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+.25);return g}
  /* strings on a chord from t to z */
  function strings(notes,at,t,z,v,bright,to){
    var L=filter('lowpass',bright,.3,pan(-.45,to)),H=filter('lowpass',bright*.9,.3,pan(.45,to));
    notes.forEach(function(m,j){[-1,1].forEach(function(side){var o=ac.createOscillator(),g=gain(0,side<0?L:H);o.type='sawtooth';slow(o.frequency);o.frequency.value=hz(m);o.detune.value=side*(4+j*.4);
      g.gain.setValueAtTime(0,at+t);g.gain.linearRampToValueAtTime(v*Math.pow(.93,j),at+t+.09);g.gain.setValueAtTime(v*Math.pow(.93,j),at+z-.06);g.gain.linearRampToValueAtTime(0,at+z+.20);o.connect(g);play(o,at+t,at+z+.25)})})}
  /* D major opening upwards, low to high, behind one filter: the light coming in */
  function bloom(at,v,long){
    var body=gain(v,out(.7));body.gain.setValueAtTime(v,at+long-2);body.gain.linearRampToValueAtTime(0,at+long);
    var L=filter('lowpass',240,.35,pan(-.45,body)),M=filter('lowpass',240,.35,pan(.45,body));
    [L,M].forEach(function(x){x.frequency.setValueAtTime(320,at);x.frequency.exponentialRampToValueAtTime(6200,at+.7);x.frequency.exponentialRampToValueAtTime(700,at+long)});
    [38,45,50,54,57,62,66,69,74,78,81,86].forEach(function(m,j){[-1,1].forEach(function(side){
      var o=ac.createOscillator(),g=gain(0,side<0?L:M),w=.118*Math.pow(.91,j),t0=at+j*.022,rise=.03+j*.018;
      o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=side*(j<3?1.2+j:4+j*.35);
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(w,t0+rise);g.gain.setTargetAtTime(w*.6,t0+rise,.9);g.gain.setTargetAtTime(0,at+long*.45+j*.05,long*.2);
      o.connect(g);play(o,t0,at+long+.05)})})}
  function boom(at,v){
    var o=out(.45);
    tone('sine',34,at,.003,.85*v,3.0,low,120,.15);tone('sine',69,at,.003,.46*v,1.6,low,250,.07);tone('triangle',138,at,.003,.24*v,.7,o,420,.05);
    puff('lowpass',2800,.5,at,.002,.60*v,.8,o,170,.5);puff('bandpass',1900,.8,at,.001,.26*v,.05,o);puff('highpass',5200,.4,at,.004,.16*v,2.8,out(.5))}      /* and a cymbal */
  function strike(at,ready,late){
    if(struck)return;struck=true;late=late||0;T0=at-late;if(late>1&&(!ready||late>LONG-1))return;
    if(ready){var r=ac.createBufferSource();r.buffer=ready;var solo=bare&&kit.square,to=late?env0(at):floor;r.connect(solo?gain(.72,to):to);r.start(at,late);live.push(r);
      if(solo)speak(kit.square,WORLD,at+Math.max(0,.1-late),.5,0,to,Math.max(0,late-.1));return}      /* the greetings came too late to be mixed in */
    [wet,drums,tops,chords,bells,low].forEach(function(g){g.gain.cancelScheduledValues(Math.max(0,at-.02));g.gain.setValueAtTime(1,at)});
    half.gain.setValueAtTime(.5,at);      /* midnight is louder than the minute before it */
    var D=[50,57,62,66,69,74],A=[45,57,61,64,69,73],G=[43,55,59,62,67,71],i;
    boom(at,1);boom(at+13,.95);bloom(at,.8,6.2);bloom(at+13,.95,10.5);
    puff('bandpass',420,.7,at,.42,.12,3.2,out(.8),5200,.55);
    /* the band comes back on its feet, runs up with the shells, holds still, and lets go at thirteen */
    var B=gain(1,out(.35));[[3,5,G],[5,6.95,A],[7,8.95,D],[9,10.95,A],[11,11.95,G],[12,12.9,A]].forEach(function(s){strings(s[2],at,s[0],s[1],s[0]===12?.030:mix(.036,.062,clamp((s[0]-3)/8,0,1)),s[0]===12?900:mix(1500,3600,clamp((s[0]-3)/8,0,1)),B);
      var o=ac.createOscillator(),g=gain(0,low);o.frequency.value=hz(s[2][0]-(s[2][0]>45?12:0));g.gain.setValueAtTime(0,at+s[0]);g.gain.linearRampToValueAtTime(s[0]===12?.10:.26,at+s[0]+.04);g.gain.setValueAtTime(s[0]===12?.10:.26,at+s[1]-.05);g.gain.linearRampToValueAtTime(0,at+s[1]+.05);o.connect(g);play(o,at+s[0],at+s[1]+.08)});
    for(i=6;i<24;i++){var t=i/2,up=clamp((t-3)/8.5,0,1);hit('kick',at+t,mix(.30,.62,up),0,low);if(i%2)hit('claps',at+t,mix(.16,.42,up),0,drums);hit('hat',at+t+.25,mix(.14,.32,up),i%2?.3:-.3,tops);
      hit('stab'+(t<5?3:t<7?1:t<9?0:t<11?1:3),at+t,mix(.10,.26,up)*(i%4?.7:1),0,chords)}
    [11.5,11.625,11.75,11.875].forEach(function(t,j){hit('drum',at+t,.30+.08*j,0,low,1+j*.06)});
    /* bells: a great one, a peal over it, then the line */
    var great=out(.7),far=out(1);bell(hz(62),at+.004,.23,11,great);bell(hz(62),at+13,.24,11,great);bell(hz(74),at+13,.10,8,great);
    [[69,.62,.055,-.5],[78,1.24,.042,.5],[74,1.86,.048,-.2],[81,2.72,.032,.35],[79,3.5,.03,-.35],[74,4.25,.034,.3],[76,5,.034,-.3],[73,5.75,.03,.2],[78,13.7,.040,-.5],[81,14.3,.032,.5],[74,14.9,.034,-.2]].forEach(function(b){bell(hz(b[0]),at+b[1],b[2],6,pan(b[3],far))});
    LINE.forEach(function(m){var w=mix(.050,.085,clamp((m[0]-6.5)/6.5,0,1)),b=out(.5);bell(hz(m[1]+12),at+m[0],w,Math.max(1.6,m[2]*2.4),pan(m[1]%2?.2:-.2,b));ting(m[1]+24,at+m[0],w*1.3,0);
      [-5,6].forEach(function(c){var o=ac.createOscillator(),g=gain(0,filter('lowpass',2300,.4,b)),z=at+m[0]+Math.min(m[2],2.4);o.type='sawtooth';o.frequency.value=hz(m[1]);o.detune.value=c;g.gain.setValueAtTime(0,at+m[0]);g.gain.linearRampToValueAtTime(w*.62,at+m[0]+.04);g.gain.setValueAtTime(w*.62,z-.03);g.gain.linearRampToValueAtTime(0,z+.12);o.connect(g);play(o,at+m[0],z+.15)})});
    /* afterwards, a music box: the first line, unhurried */
    BOX.forEach(function(m,j){ting(m[1]+24,at+m[0],.075-.003*j,j%2?.25:-.25);tone('sine',hz(m[1]+12),at+m[0],.005,.018,1.6,bells)});strings([50,57,62,66],at,15.6,18.1,.020,900,B);strings([45,57,61,64],at,18.25,20.3,.018,800,B);strings([50,57,62,66],at,20.5,24,.018,700,B);
    /* the square, the sky above it, and the whole world wishing you a happy new year */
    [['people',.95,0],['fire',.90,0],['choir',.50,6.4]].forEach(function(b){var x=kit[b[0]];if(!x)return;var s=ac.createBufferSource();s.buffer=x;s.connect(gain(b[1],out(.12)));play(s,at+b[2],at+b[2]+x.duration)});
    if(kit.square&&WORLD[1]){var near=filter('highshelf',3200,.7,master);near.gain.value=5;speak(kit.square,WORLD,at+.10,1.65,0,near);shine.gain.setValueAtTime(9,at);
      [[room.gain,1,.45],[notch.gain,0,-9]].forEach(function(p){p[0].cancelScheduledValues(at);p[0].setValueAtTime(p[1],at+.10);      /* how far the others step back: [seconds, 0..1] */
        [[.32,1],[2.2,1],[3.2,.5],[12.6,.5],[12.98,0],[13.6,0],[14,.6],[16.3,.6],[17.5,0]].forEach(function(q){p[0].linearRampToValueAtTime(mix(p[1],p[2],q[1]),at+q[0])})})}
  }
  /* how midnight goes on from there: over by 25 s, or up and away. May be called again if it turns out otherwise */
  var STAY=[[0,1],[20.5,1],[23,.35],[25.3,0]],AWAY=[[0,1],[.4,.88],[1.08,.72],[1.148,.30],[1.25,.34],[1.45,.58],[1.72,.74],[1.95,.74],[2.6,.82],[3.4,1],[12.5,1],[12.88,.88],[12.97,1],[13.8,1],[14.7,.84],[15.75,.72],[16.1,.74],[16.6,.86],[18,.86],[20,.80],[21.5,.60],[23,.28],[25.3,0]],
    DULL=[[0,0],[18,0],[18.7,12000],[20.2,3800],[21.5,1600],[23,700],[25,350]];
  function follow(p,K,now){for(var i=1,t=Math.max(0,now-T0),v;i<K.length-1&&K[i][0]<=t;)i++;v=K[i-1][1]+(K[i][1]-K[i-1][1])*clamp((t-K[i-1][0])/(K[i][0]-K[i-1][0]),0,1);
    p.cancelScheduledValues(0);if(t>.5){p.setValueAtTime(p.value,now);p.linearRampToValueAtTime(v,now+.08)}else p.setValueAtTime(v,Math.max(now,T0));for(;i<K.length;i++)if(K[i][0]>t+.1)p.linearRampToValueAtTime(K[i][1],T0+K[i][0])}
  function scene(up){
    up=!!(up&&kit.score);if(!struck||mode===up)return;mode=up;var now=ac.currentTime+.01,nyq=ac.sampleRate/2;
    follow(floor.gain,up?AWAY:STAY,now);follow(far.frequency,up?DULL.map(function(k){return[k[0],k[1]||nyq]}):[[0,nyq],[1,nyq]],now);
    if(above){above[1].gain.setTargetAtTime(0,now,.02);above[0].stop(now+.2);above=null}
    if(up)above=rise(Math.max(now,T0),now-T0,.06,top)}
  /* the score from its second t on, faded in unless it starts at the beginning */
  function rise(at,t,fade,to){var s=ac.createBufferSource(),g=gain(1,to);t=Math.max(0,t);if(t>=kit.score.duration)return null;s.buffer=kit.score;if(t>.02){g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+fade)}s.connect(g);s.start(at,t);live.push(s);return[s,g]}
  /* a jump ahead to second t: what was there goes, what comes is there in .6 s */
  function leap(t){
    var now=ac.currentTime+.01,g=stage.gain;g.setValueAtTime(1,now);g.linearRampToValueAtTime(0,now+(kit.score?.6:1.5));T0=now-t;struck=true;
    var old=live.splice(0);old.forEach(function(s){try{s.stop(now+1.6)}catch(e){}});mode=true;if(kit.score)above=rise(now,t,.6,last)}
  return{bed:bed,people:people,beat:beat,strike:strike,scene:scene,leap:leap,ways:{room:room,voice:voice,low:low},get struck(){return struck},
    ping:function(at){bell(hz(74),at,.075,2.6,out(.7));bell(hz(81),at+.13,.045,2.4,out(.7))},
    kill:function(at){dead=true;last.gain.setValueAtTime(1,at);last.gain.linearRampToValueAtTime(0,at+.07);
      setTimeout(function(){live.splice(0).forEach(function(s){try{s.onended=null;s.stop();s.disconnect()}catch(e){}});try{last.disconnect();lim.disconnect();rev.disconnect()}catch(e){}},160)}};
}
var LONG=25.5,END=47.5,cross=false,shift=0;                  /* seconds from midnight to silence, without and with the crossing. cross: it is running; shift: seconds skipped */

/* ---------- live ---------- */
var ac=null,eng=null,done={},buttons=[],restT=0,offT=0,upT=0,nextT=0;
var S=NY.sound={on:false,engine:Engine,kit:kit,make:make,need:need,
  /* nothing is ever heard before somebody has switched it on. This only gets everything ready for that moment; harmless to call again */
  auto:function(){if(!AC)return;try{context()}catch(e){}prepare();sync()},
  toggle:function(){set(!S.on);return S.on},
  rest:function(){turn++;hush();if(eng&&left()<0){drop();rest(1)}},           /* the film has begun: the square falls silent */
  tick:function(n){
    if(doc.hidden)return;
    if(!S.on)return;
    if(!ac||ac.state!=='running'||!eng)wake();else book(n)},
  /* o.cross: the page has fallen over and we are on our way up; otherwise the finale as it is. Until then NY.cross.ready is the best guess */
  zero:function(o){
    cross=!!(o&&o.cross);sync();
    if(!S.on||!ac||ac.state!=='running')return;
    try{if(!eng)eng=Engine(ac,ac.destination,true);if(!eng.struck)eng.strike(ac.currentTime+.005,cooked);eng.scene(cross);rest(till()+1)}catch(e){console.warn('sound:',e)}},
  /* straight to the sunrise */
  skip:function(t){t=t||35.9;var now=shift-left();if(!cross||now>=t)return;shift+=t-now;try{if(eng&&ac.state==='running'){eng.leap(t);rest(till()+1)}}catch(e){console.warn('sound:',e)}},
  /* one number, or one greeting, on request; silent while the sound is switched off. Both answer with
     the length of what they say in seconds, 0 if nothing can be heard */
  say:function(n){return talk(NUM[n])},
  greet:function(i){return talk(GREET[((i|0)%GREET.length+GREET.length)%GREET.length])},
  /* the switch. plain: only the icon, for a page that has words of its own next to it */
  button:function(plain){
    css();var b=doc.createElement('button');b.type='button';b.className='f27-snd'+(plain?'':' f27-sw');b.hidden=!AC;
    b.innerHTML=plain?'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">'+
      [[4,2.2],[8,5],[12,8],[16,4.2],[20,2.6]].map(function(l){return'<path class="f27-w" d="M'+l[0]+' '+(12-l[1])+'V'+(12+l[1])+'"/>'}).join('')+'<path class="f27-x" d="M4.5 19.5L19.5 4.5"/></svg>':
      '<span class="f27-l">声音</span><span class="f27-k"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f27-b" d="M4 9.2v5.6h3.6l5 4.1V5.1l-5 4.1z"/><path class="f27-on" d="M16 9a4.4 4.4 0 0 1 0 6M18.6 6.6a8 8 0 0 1 0 10.8"/><path class="f27-off" d="m16.2 9.6 4.8 4.8m0-4.8-4.8 4.8"/></svg></i></span>';
    if(!plain)b.setAttribute('role','switch');
    b.addEventListener('click',function(){set(!S.on)});buttons.push(b);show(b);return b}
};
function left(){return NY.left?NY.left():-1}
function till(){return(cross?END:LONG)-Math.max(0,shift-left())}                      /* seconds until everything has been said */
function joined(){if(cross&&eng)try{eng.scene(true)}catch(e){}}                       /* the score was finished only after midnight */
function no(){}
function show(b){
  var sw=b.classList.contains('f27-sw'),t=S.on?'关闭声音':'打开声音';b.setAttribute(sw?'aria-checked':'aria-pressed',S.on?'true':'false');b.setAttribute('aria-label',sw?'声音':t);b.title=t}
function sync(){buttons.forEach(show)}
function set(v){
  if(v&&!AC||v===S.on)return;
  S.on=v;sync();if(v)wake(true);else sleep();
}
function context(){if(!ac||ac.state==='closed'){ac=new AC({latencyHint:'interactive'});eng=null}return ac}
/* the context has to be running before anything can be booked on its clock */
function wake(fresh){
  clearTimeout(offT);clearTimeout(restT);clearTimeout(upT);
  try{
    var c=context(),go=function(){if(S.on&&!doc.hidden&&c===ac&&c.state==='running')begin(fresh)};
    if(c.state==='running'){go();return}
    var p=c.resume();if(p&&p.then)p.then(go,function(){});
    setTimeout(function(){if(S.on&&c.state!=='running'&&!doc.hidden){S.on=false;sync()}},2500);      /* the browser said no: do not pretend */
  }catch(e){console.warn('sound:',e);S.on=false;sync()}
}
/* Midnight is the busiest moment for the pictures, and it alone is some hundred voices: once the parts are there render all of it ahead,
   off the main thread, and play it back as a single sound. If there was no time for that it is simply played live. */
var cooked=null,cooking=false,chopping=false,bare=false,patience=0;
function prepare(){
  if(!ac||left()<=0||left()>=900)return;
  need('voices').catch(no);var world=need('square').catch(no);if(chopping)return;chopping=true;
  /* the greetings belong into it, but it doesn't wait for them for ever */
  make(ac.sampleRate).then(function(){return Promise.race([world,new Promise(function(r){setTimeout(r,Math.max(0,(left()-14)*1000))})])}).then(cook);
}
function cook(){
  var O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(cooked||cooking||!O||!ac||left()<2)return;cooking=true;bare=!kit.square;
  try{var o=new O(2,Math.ceil(ac.sampleRate*LONG),ac.sampleRate);Engine(o,o.destination).strike(0);
    o.oncomplete=function(e){cooked=e.renderedBuffer};var p=o.startRendering();if(p&&p.catch)p.catch(no)}catch(e){}
}
function begin(fresh){
  var l=left();prepare();
  if(!eng){
    if(l>0&&l<900&&!kit['hall'+ac.sampleRate]&&patience++<15){setTimeout(function(){if(S.on&&!eng&&ac.state==='running')begin(fresh)},60);return}      /* the hall comes first, any moment now */
    eng=Engine(ac,ac.destination,true);done={}}
  if(l>0&&l<=60.2){book(Math.ceil(l),.12);return}
  if(l<=0&&till()>7&&(cooked||cross&&kit.score)){if(!eng.struck){eng.strike(ac.currentTime+.03,cooked,shift-l);eng.scene(cross)}rest(till()+1);return}
  if(fresh){eng.ping(ac.currentTime+.03);if(l<=0)setTimeout(function(){if(S.on)S.greet(0)},420)}
  if(l<=0||l>600)rest(4);
  if(l>0)upT=setTimeout(function(){if(S.on)wake()},Math.min((l>600?l-590:l-60.15)*1000,2e9));      /* awake again in good time */
}
/* tick(n) comes with the frame after second n: play n if that has not been booked yet. The next one is booked a little later, on a frame
   that has less to do than this one, but far enough ahead to start exactly on its second */
function book(n,late){
  clearTimeout(restT);clearTimeout(nextT);if(n>60)return;
  try{
    var l=left();if(l<=0)return;
    eng.bed(l,ac.currentTime+.03);eng.people(l,ac.currentTime+.03);one(n,late||.3);
    nextT=setTimeout(function(){if(S.on&&eng&&ac.state==='running')one(n-1)},clamp((l-n+1)*1000-650,0,320));
  }catch(e){console.warn('sound:',e)}
}
function one(n,late){
  if(done[n]||n<0)return;
  var now=ac.currentTime,at=now+(left()-n)-clamp(ac.outputLatency||ac.baseLatency||0,0,.25);if(at<now){if(at<now-(late||.3))return;at=now+.004}
  done[n]=1;if(n)eng.beat(n,at);else{eng.strike(at,cooked);eng.scene(NY.cross&&NY.cross.ready);rest(END+1)}
}
/* a single voice, close by, with a wall behind it. The last one asked for is the one that is heard */
var turn=0,mouth=null,busy=0;                                 /* busy: nobody may suspend the hardware before this moment */
function talk(span){
  if(!AC||!S.on||!span)return Promise.resolve(0);
  var me=++turn,c,up;busy=Date.now()+9000;clearTimeout(offT);
  try{c=context();up=c.state==='running'?0:c.resume()}catch(e){return Promise.resolve(0)}
  return Promise.race([Promise.all([need('voices'),up]),new Promise(function(r){setTimeout(r,8000)})]).then(function(ok){
    if(me!==turn)return 0;hush();if(!ok||c!==ac||c.state!=='running'||doc.hidden){busy=0;return 0}
    var r=ok[0],t=c.currentTime+.02,s=c.createBufferSource(),g=c.createGain(),d=c.createDelay(.3),e=c.createGain(),f=c.createBiquadFilter();
    g.gain.value=.62;d.delayTime.value=.095;f.type='lowpass';f.frequency.value=2400;e.gain.value=.16;s.buffer=r.b;s.connect(g);g.connect(c.destination);g.connect(d);d.connect(f);f.connect(e);e.connect(c.destination);
    s.start(t,Math.max(0,r.t+span[0]),span[1]+.02);mouth=[s,g];busy=Date.now()+span[1]*1000+300;
    setTimeout(function(){g.disconnect();e.disconnect();if(mouth&&mouth[0]===s)mouth=null;if(ac&&!eng&&Date.now()>=busy&&ac.state==='running')ac.suspend()},span[1]*1000+700);
    return span[1]},function(){busy=0;return 0});
}
function hush(){if(!mouth)return;try{var g=mouth[1].gain,t=ac.currentTime;g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.05);mouth[0].stop(t+.06)}catch(e){}mouth=null}
/* nothing to play for a while: let the audio hardware sleep */
function rest(s){clearTimeout(restT);restT=setTimeout(function(){if(Date.now()<busy){rest(1.5);return}if(ac&&ac.state==='running'){drop();ac.suspend();
  if(left()<0){cooked=null;coming.square=null;Object.keys(kit).forEach(function(k){if(k.slice(0,4)!=='hall'&&k!=='voices')delete kit[k]})}}},s*1000)}
function drop(){clearTimeout(nextT);if(eng&&ac)eng.kill(ac.currentTime);eng=null;done={}}
function sleep(){clearTimeout(restT);clearTimeout(offT);clearTimeout(upT);try{hush();drop()}catch(e){eng=null}
  offT=setTimeout(function(){if(ac&&!eng&&ac.state==='running'&&Date.now()>=busy)ac.suspend()},220)}
doc.addEventListener('visibilitychange',function(){if(doc.hidden){busy=0;turn++;if(S.on)sleep();else if(mouth){hush();if(ac)ac.suspend()}}else if(S.on){if(left()>0||till()>7)wake()}});
addEventListener('pagehide',function(){if(S.on)sleep()});

function css(){
  if(doc.getElementById('f27-css'))return;var s=doc.createElement('style');s.id='f27-css';
  s.textContent='.f27-snd{font:inherit;position:relative;display:inline-grid;place-items:center;width:44px;height:44px;padding:0;margin:0;border:0;background:none;color:inherit;cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent}'+
  '.f27-snd[hidden]{display:none}.f27-snd::before{content:"";position:absolute;inset:0;border-radius:50%;background:currentColor;opacity:0;transition:opacity .25s}.f27-snd:active::before{opacity:.12}'+
  '@media(hover:hover){.f27-snd:hover::before{opacity:.08}}.f27-snd:focus-visible{outline:2px solid currentColor;outline-offset:2px}.f27-snd svg{display:block;position:relative;overflow:visible}'+
  '.f27-w{transform-origin:12px 12px;transform:scaleY(.62);opacity:.6;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .3s;vector-effect:non-scaling-stroke}'+
  '.f27-x{stroke-dasharray:21.3;stroke-dashoffset:0;transition:stroke-dashoffset .4s cubic-bezier(.4,0,.2,1)}.f27-snd[aria-pressed=true] .f27-x{stroke-dashoffset:-22.5;opacity:0;transition:stroke-dashoffset .4s cubic-bezier(.4,0,.2,1),opacity 0s .4s}'+
  '.f27-snd[aria-pressed=true] .f27-w{transform:none;opacity:1;animation:f27-w 1.5s ease-in-out infinite alternate}.f27-w:nth-child(2){animation-delay:-.45s!important}.f27-w:nth-child(3){animation-delay:-1.1s!important}.f27-w:nth-child(4){animation-delay:-.75s!important}.f27-w:nth-child(5){animation-delay:-1.35s!important}'+
  /* the switch: a word, a track and a knob with a loudspeaker in it; green is on */
  '.f27-sw{display:inline-flex;align-items:center;gap:10px;width:auto;height:44px;border-radius:22px;white-space:nowrap}.f27-sw::before{display:none}.f27-l{font-size:16px;font-weight:700;line-height:1;text-shadow:0 0 10px rgba(7,6,26,.75),0 0 2px rgba(7,6,26,.6)}'+
  '.f27-k{position:relative;flex:none;width:58px;height:32px;border-radius:16px;background:rgba(7,6,26,.62);box-shadow:inset 0 0 0 2px rgba(255,255,255,.85);transition:background .3s}'+
  '.f27-k i{position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:50%;background:#fff;display:grid;place-items:center;transition:transform .35s cubic-bezier(.3,1.3,.5,1)}'+
  '.f27-k svg{width:18px;height:18px;fill:none;stroke:#0B0B16;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.f27-b{fill:#0B0B16;stroke-width:1.4}.f27-on{opacity:0}'+
  '.f27-sw[aria-checked=true] .f27-k{background:#12A85F}.f27-sw[aria-checked=true] .f27-k i{transform:translateX(26px)}.f27-sw[aria-checked=true] .f27-on{opacity:1}.f27-sw[aria-checked=true] .f27-off{opacity:0}'+
  '@media(hover:hover){.f27-sw:hover .f27-k{background:rgba(7,6,26,.85)}.f27-sw[aria-checked=true]:hover .f27-k{background:#0E8F50}}'+
  '@media(prefers-reduced-motion:reduce){.f27-sw *{transition:none!important}}'+
  '@keyframes f27-w{0%{transform:scaleY(.55)}45%{transform:scaleY(1.05)}100%{transform:scaleY(.75)}}@media(prefers-reduced-motion:reduce){.f27-snd[aria-pressed=true] .f27-w{animation:none}.f27-snd *{transition:none!important}}';
  doc.head.appendChild(s);
}
})();
