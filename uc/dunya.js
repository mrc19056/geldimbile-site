// Geldim Bile: kaydirdikca ilerleyen 3B sahneler. Kendi kucuk WebGL2 cizicimiz; disaridan kutuphane yok.
// Modeller oyunun kendi modelleri (arac: geldimbile-3b/). Tek <canvas>, sahne basina tek paket (.bin, gzip) + tek doku.

/* ---------- matris ---------- */
const { sin, cos, tan, PI, abs, min, max, sqrt, hypot, floor, atan2, pow, round } = Math;
export const kis = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ara = (a, b, t) => a + (b - a) * t;
export const yum = (a, b, x) => { x = kis((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ara3 = (a, b, t) => [ara(a[0], b[0], t), ara(a[1], b[1], t), ara(a[2], b[2], t)];
const cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nor = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const car = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const birim = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const carp = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const tasi = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const donX = a => { const s = sin(a), c = cos(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const donY = a => { const s = sin(a), c = cos(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const donZ = a => { const s = sin(a), c = cos(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const olc = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
/** konum + donus (y ekseni) + olcek: yerlesim icin kisa yol */
export const yer = (x, y, z, a = 0, o = 1) => { const s = sin(a) * o, c = cos(a) * o; return [c, 0, -s, 0, 0, o, 0, 0, s, 0, c, 0, x, y, z, 1]; };
export const cevre = (m, p) => carp(tasi(...p), carp(m, tasi(-p[0], -p[1], -p[2])));
const ters = m => { // gorus matrisinin tersi gerekmez; yalniz izdusum * gorus tersi (gok icin)
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m, r = a * f - b * e, s = a * g - c * e, t = a * h - d * e, u = b * g - c * f, v = b * h - d * f, w = c * h - d * g,
    x = i * o - j * n, y = i * p - k * n, z = i * q - l * n, A = j * p - k * o, B = j * q - l * o, C = k * q - l * p, D = 1 / (r * C - s * B + t * A + u * z - v * y + w * x);
  return [(f * C - g * B + h * A) * D, (c * B - b * C - d * A) * D, (o * w - p * v + q * u) * D, (k * v - j * w - l * u) * D, (g * z - e * C - h * y) * D, (a * C - c * z + d * y) * D, (p * t - n * w - q * s) * D, (i * w - k * t + l * s) * D,
    (e * B - f * z + h * x) * D, (b * z - a * B - d * x) * D, (n * v - o * t + q * r) * D, (j * t - i * v - l * r) * D, (f * y - e * A - g * x) * D, (a * A - b * y + c * x) * D, (o * s - n * u - p * r) * D, (i * u - j * s + k * r) * D];
};
const bak = (e, h, u = [0, 1, 0]) => { const z = nor(cik(e, h)), x = nor(car(u, z)), y = car(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ic(x, e), -ic(y, e), -ic(z, e), 1]; };
const pers = (f, o, n, u) => { const t = 1 / tan(f / 2); return [t / o, 0, 0, 0, 0, t, 0, 0, 0, 0, (u + n) / (n - u), -1, 0, 0, 2 * u * n / (n - u), 0]; };
const dik = (r, n, u) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - u), 0, 0, 0, (u + n) / (n - u), 1];

/* ---------- golgelendiriciler ---------- */
const BAS = `#version 300 es
precision highp float;precision highp int;`;
const KOSE = `
layout(location=0) in vec3 aP;layout(location=1) in vec2 aK;layout(location=2) in vec3 aN;layout(location=3) in float aA;
layout(location=4) in vec3 aC;layout(location=5) in vec2 aT;layout(location=6) in mat4 aI;layout(location=10) in vec4 aR;
uniform mat4 uV;uniform mat4 uG[6];uniform vec4 uQ;uniform vec2 uZ;
vec4 yerK(){return aI*(uG[int(aK.x+.5)]*vec4(aP*uQ.w+uQ.xyz,1.));}`;
// malzeme siniflari: uc/model.py ile ayni sira. (puruz, metal, vernik, isima)
const MALZ = `const vec4 T[24]=vec4[](vec4(.82,0.,0.,0.),vec4(.42,0.,1.,0.),vec4(.1,1.,0.,0.),vec4(.36,.85,0.,0.),vec4(.8,0.,0.,0.),vec4(.07,0.,1.,0.),vec4(.92,0.,0.,0.),
vec4(.4,0.,0.,.25),vec4(.2,0.,1.,0.),vec4(.3,0.,.6,0.),vec4(.3,0.,.6,0.),vec4(.3,0.,.6,0.),vec4(.3,0.,.6,0.),vec4(.4,0.,0.,1.4),vec4(.3,.3,1.,0.),vec4(.7,0.,0.,0.),
vec4(.88,0.,0.,0.),vec4(.9,0.,0.,0.),vec4(.06,0.,1.,0.),vec4(.42,0.,1.,0.),vec4(.8,0.,0.,0.),vec4(.09,0.,0.,0.),vec4(1.,0.,0.,0.),vec4(.9,0.,0.,0.));`;
const GOKF = `uniform sampler2D uE;vec3 gok(vec3 d,float l){vec3 t=textureLod(uE,vec2(atan(d.x,-d.z)*.15915494+.5,acos(clamp(d.y,-1.,1.))*.31830989),l).rgb;return t*t*5.;}
uniform float uPoz;vec3 ton(vec3 x){x*=uPoz;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(.4545));}`;
const VS = BAS + KOSE + `
uniform mat4 uL,uL2;out vec3 vL2;out vec3 vP;out vec3 vN;out vec3 vC;out vec2 vT;flat out int vM;out float vA;out vec4 vR;out vec3 vL;
void main(){vec4 w=yerK();int k=int(aK.x+.5);vM=int(aK.y+.5);vP=w.xyz;vN=mat3(aI)*(mat3(uG[k])*aN);vC=aC;vT=aT;vA=aA;vR=aR;
vec3 g=normalize(vN);vec4 l=uL*vec4(w.xyz+g*uZ.x,1.);vL=l.xyz*.5+.5;l=uL2*vec4(w.xyz+g*uZ.y,1.);vL2=l.xyz*.5+.5;gl_Position=uV*w;}`;
const FS = BAS + `precision highp sampler2DShadow;
in vec3 vP;in vec3 vN;in vec3 vC;in vec2 vT;flat in int vM;in float vA;in vec4 vR;in vec3 vL;in vec3 vL2;out vec4 o;` + MALZ + GOKF + `
uniform vec3 uK,uS1,uS2,uH1,uH2,uH3;uniform sampler2D uD;uniform sampler2DShadow uG2,uG3;uniform vec4 uYol;uniform vec4 uB;uniform vec4 uF;uniform vec4 uY;uniform vec4 uW;
uniform vec4 uI[4];uniform vec4 uJ[4];uniform vec4 uO[4];
float kar(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kar(i),kar(i+vec2(1,0)),f.x),mix(kar(i+vec2(0,1)),kar(i+vec2(1,1)),f.x),f.y);}
float g1(sampler2DShadow m,vec3 q,float e,float b){if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;float s=0.;q.z-=b;
s+=texture(m,q)*2.;s+=texture(m,q+vec3(e,e*.4,0));s+=texture(m,q+vec3(-e*.4,e,0));s+=texture(m,q+vec3(-e,-e*.4,0));s+=texture(m,q+vec3(e*.4,-e,0));
vec2 k=smoothstep(vec2(.5),vec2(.46),abs(q.xy-.5));return mix(1.,s/6.,k.x*k.y);}
float golge(){return min(g1(uG2,vL,uB.x,uB.y),g1(uG3,vL2,uB.w,.0007));}
float cz(float d,float w){float f=max(fwidth(d),.004);return smoothstep(w+f,w-f,abs(d));}
float D(float a,float h){float d=h*h*(a*a-1.)+1.;return a*a/(3.1416*d*d+1e-5);}
void main(){vec4 m=T[vM];vec3 V=uK-vP;float uz=length(V);V/=uz;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
vec3 a=pow(vC,vec3(2.2));vec4 t=texture(uD,vT);
if(vM==15){float l=max(0.,log2(max(length(dFdx(vT)),length(dFdy(vT)))*1024.));if(t.a*(1.+l*.22)<.5)discard;}
vec3 tk=pow(t.rgb,vec3(2.2));a*=tk*uB.z;if(vM==19)a*=vR.rgb;
if(vM==22){float g=golge();vec2 q=(vT-.5)*2.;o=vec4(0.,0.,0.,(1.-g)*uYol.w*smoothstep(1.,.55,length(q)));return;}
float pz=m.x,mt=m.y,ver=m.z;
if(vM==16){float g=gur(vP.xz*9.)*.5+gur(vP.xz*31.)*.5;float b=gur(vP.xz*.35);a*=.78+.3*g+.25*(b-.5);pz=mix(.9,.26,uY.w*smoothstep(.3,.72,b+.15*g));a*=mix(1.,.72,uY.w*.6);
if(uYol.x>0.){vec2 q=(vT-vec2(.5,0.))*vec2(64.,512.);float c=cz(abs(q.x)-uYol.x,.07)*smoothstep(0.,fwidth(q.y)+.02,3.-mod(q.y,7.5))+cz(abs(q.x)-uYol.y,.06);a=mix(a,vec3(.62,.60,.55),clamp(c,0.,1.)*(.55+.45*g));pz=mix(pz,.6,c*.5);}}
if(vM==20){vec2 q=(vT-vec2(.5,0.))*vec2(64.,512.)/vec2(.4,.4);q.x+=floor(q.y)*.5;vec2 f=abs(fract(q)-.5),w=fwidth(q);float c=max(smoothstep(.5-.04-w.x,.5,f.x),smoothstep(.5-.04-w.y,.5,f.y))*clamp(1.-max(w.x,w.y)*1.6,0.,1.);a*=(.86+.26*kar(floor(q)))*(1.-.45*c);}
if(vM==17){float g=gur(vP.xz*1.7)*.6+gur(vP.xz*7.)*.4;a*=.8+.4*g;}
vec3 em=a*m.w;if(vM!=15)em+=tk*(1.-t.a)*1.275*uW.z;
if(vM==8)em=a*uF.x;if(vM==9)em=a*uF.y;if(vM==10)em=a*uF.z;if(vM==11||vM==12){float f=fract(uW.x*1.25+(vM==11?0.:.5)+vR.w*7.);f=step(f,.42)*step(.5,fract(f*7.1));em=a*f*uF.w*9.;a*=.4;}
if(vM==13)em=a*(1.2+uW.y*1.5);if(vM==23){em=a*vR.rgb*vR.w;a*=.05;}if(vM==18){em=a*uW.y*3.;a*=.35;}
float G=golge(),nl=dot(N,uS1);vec3 L=uS1,H=normalize(L+V);float nv=max(dot(N,V),.03);
float sar=(vM==15)?max(.25+.75*nl,0.)+max(-nl,0.)*.35:max(nl,0.);
if(vM==21){vec2 q=vP.xz;float z=uW.x;float k=clamp(1.-uz*.0016,.12,1.);vec2 g=vec2(gur(q*.11+z*.21)-gur(q*.11+vec2(1.3,0.)+z*.21),gur(q*.11+z*.17)-gur(q*.11+vec2(0.,1.3)+z*.17))*.5+vec2(gur(q*.7+z*.6)-gur(q*.7+vec2(.6,0.)+z*.6),gur(q*.7-z*.5)-gur(q*.7+vec2(0.,.6)-z*.5))*.35;N=normalize(vec3(g.x*k*.55,1.,g.y*k*.55));nl=max(dot(N,uS1),0.);nv=max(dot(N,V),.03);}
vec3 R=reflect(-V,N);if(vM==21)R.y=abs(R.y)+.01;vec3 F0=mix(vec3(mix(.045,.012,smoothstep(.45,.8,pz))),a,mt);float al=pz*pz;
float og=mix(vA,1.,.15);
og*=mix(1.-uW.w,1.,smoothstep(0.,5.,vP.y-uYol.z));
vec3 ort=(N.y>0.?mix(uH2,uH1,N.y):mix(uH2,uH3,-N.y))*og;
if(vM==6)ort*=1.+.35*pow(1.-nv,3.);
vec3 df=a*(1.-mt);
vec3 c=df*(ort+uS2*sar*G*mix(1.,vA,.5));
float Fs=pow(1.-nv,5.);vec3 F=F0+(max(vec3((1.-pz)*.8-.1),F0)-F0)*Fs;
float ufk=clamp(1.+R.y*1.6,0.,1.);float yt=og*mix(ufk*ufk,1.,.25);
c+=gok(R,pz*7.5)*F*yt*(vM==15||vM==17?.15:1.);
float nh=max(dot(N,H),0.);c+=uS2*max(nl,0.)*G*F0*min(D(max(al,.02),nh),40.)*.25/(max(nl,.15)*max(nv,.2)*4.)*4.;
if(ver>0.){float f=(.04+.96*pow(1.-nv,5.))*ver;c=mix(c,gok(R,.8)*yt,f);c+=uS2*max(nl,0.)*G*f*min(D(.0045,nh),260.)*.35;}
for(int i=0;i<4;i++){if(uJ[i].w<=0.)continue;vec3 q=uI[i].xyz-vP;float d=length(q);q/=d;float kon=uO[i].w>-1.?smoothstep(uO[i].w,mix(uO[i].w,1.,.8),dot(-q,uO[i].xyz)):1.;kon*=kon;float s=kon*uJ[i].w/(1.+d*d*uI[i].w);
c+=(df*max(dot(N,q),0.)+F0*D(max(al,.04),max(dot(N,normalize(q+V)),0.))*.3*max(dot(N,q),0.))*uJ[i].rgb*s;}
c+=em;
float sis=1.-exp(-max(0.,uz-uY.y)*uY.x*(vP.y<uY.z?1.:exp(-(vP.y-uY.z)*.03)));
vec3 sr=gok(normalize(vec3(-V.x,max(-V.y,.015),-V.z)),4.5);c=mix(c,sr,sis);
o=vec4(ton(c),1.);}`;
const VG = BAS + KOSE + `out vec2 vT;flat out int vM;void main(){vT=aT;vM=int(aK.y+.5);gl_Position=uV*yerK();}`;
const FG = BAS + `in vec2 vT;flat in int vM;uniform sampler2D uD;out vec4 o;void main(){if(vM==15&&texture(uD,vT).a<.5)discard;o=vec4(1);}`;
const VT = BAS + `out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,uD1,1.);}`.replace('uD1', '.99999');
// gok: bir kez 1024x512 haritaya pisirilir; hem arka plan hem yansima hem sis rengi buradan
const FE = BAS + `in vec2 v;out vec4 o;uniform vec3 uA[7];uniform vec4 uP;uniform vec3 uS1;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+1.7;a*=.5;}return s;}
void main(){float ph=(v.x-.5)*6.2831853,th=v.y*3.1415927;vec3 d=vec3(sin(ph)*sin(th),cos(th),-cos(ph)*sin(th));float y=d.y;
vec3 c=mix(uA[1],uA[0],smoothstep(.12,.75,y));c=mix(uA[2],c,smoothstep(.0,.2,y));
float g=max(dot(d,uS1),0.);c+=uA[3]*(pow(g,6.)*.35+pow(g,60.)*.8+smoothstep(.9992,.9997,g)*6.*uP.z);
if(y>.0){vec3 p=vec3(d.xz/(y+.16)*1.1+uP.y,uP.y);float b=fb(p*vec3(1.,1.6,1.));float k=smoothstep(uP.x,uP.x+.22,b)*smoothstep(.015,.16,y);float ic=smoothstep(uP.x+.05,uP.x+.4,fb(p*vec3(1.,1.6,1.)+vec3(uS1.x,uS1.z,0.)*.18));
vec3 bc=mix(uA[4],uA[5],ic)+uA[3]*pow(g,8.)*.5*(1.-ic);c=mix(c,bc,k*.85);
if(uP.w>0.){vec3 q=d*190.;float s=h(floor(q));float r=length(fract(q)-.5);c+=step(.9975,s)*smoothstep(.45,.0,r)*uP.w*(.4+.6*h(floor(q)+3.))*(1.-k)*smoothstep(.05,.3,y);}}
c=mix(c,uA[6],smoothstep(.01,-.1,y));o=vec4(sqrt(clamp(c/5.,0.,1.)),1.);}`;
const FB = BAS + `in vec2 v;out vec4 o;uniform mat4 uT;uniform vec3 uK;` + GOKF + `void main(){vec4 a=uT*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uK);o=vec4(ton(gok(d,0.)),1.);}`;
const VP_ = BAS + `layout(location=0) in vec4 aY;layout(location=1) in vec4 aR;uniform mat4 uV;uniform vec3 uX,uU;uniform vec4 uY;uniform vec3 uK;out vec2 v;out vec3 r;
void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 p=aY.xyz;vec3 k=normalize(uK-p);float s=abs(aY.w);vec3 q=p+k*.12*min(s,1.)+(aY.w<0.?vec3(0,1,0)*v.y*3.:uU*v.y)*s+uX*v.x*s;r=aR.rgb*aR.a*exp(-max(0.,length(uK-p)-uY.y)*uY.x);gl_Position=uV*vec4(q,1.);}`;
const FP = BAS + `in vec2 v;in vec3 r;out vec4 o;void main(){float d=length(v);float a=max(0.,1.-d);o=vec4(r*(a*a*a*.55+smoothstep(.16,.0,d)*.9),0.);}`;

const VK = BAS + `layout(location=0) in vec4 aY;layout(location=1) in vec4 aR;uniform mat4 uV;uniform vec3 uK;uniform vec4 uY;out vec2 v;out vec2 b;out float g;
void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;b=aR.xy;float s=sin(aY.w),c=cos(aY.w);vec2 q=v*(aR.xy+aR.w);v*=aR.xy+aR.w;vec3 p=aY.xyz+vec3(c*q.x+s*q.y,.018,-s*q.x+c*q.y);g=aR.z*exp(-max(0.,length(uK-p)-uY.y)*uY.x);b=vec2(aR.w);v=max(abs(v)-aR.xy+aR.w,0.)*vec2(1.);gl_Position=uV*vec4(p,1.);}`;
const FK = BAS + `in vec2 v;in vec2 b;in float g;out vec4 o;void main(){float d=length(v)/(b.x*2.);float a=g*(1.-smoothstep(0.,1.,d));o=vec4(vec3(1.-a),1.);}`;

/* ---------- cizici ---------- */
export class Cizici {
  constructor(tuval, { kalite = 1 } = {}) {
    const gl = this.gl = tuval.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) throw new Error('webgl2 yok');
    this.tuval = tuval; this.kalite = kalite; this.pr = {}; this.boy = kalite > 1 ? 2048 : 1024;
    const P = (ad, v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p['s' + t] = h; } gl.linkProgram(p); this.pr[ad] = { p, u: null, ad }; };
    P('ana', VS, FS); P('golge', VG, FG); P('env', VT, FE); P('gok', VT, FB); P('par', VP_, FP); P('leke', VK, FK);
    // beyaz doku
    this.beyaz = this._doku(1, 1, new Uint8Array([255, 255, 255, 255]));
    // golge haritalari: [0] hareketliler (kare basina), [1] duranlar (sahne basina bir kez)
    this.gd = [this.boy, 2048].map(n => {
      const d = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { d, f, n };
    }); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.bos = gl.createVertexArray();
    // parilti
    this.pv = gl.createVertexArray(); this.pb = gl.createBuffer(); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, 32 * 1024, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  /** golgelendiriciler arkada derlenirken bekler; tarayici bunu bildiremiyorsa hemen doner */
  async hazir() { const gl = this.gl, e = gl.getExtension('KHR_parallel_shader_compile'); if (e) for (const k in this.pr) while (!gl.getProgramParameter(this.pr[k].p, e.COMPLETION_STATUS_KHR)) await new Promise(t => setTimeout(t, 16)); return this; }
  _pr(ad) { const gl = this.gl, o = this.pr[ad]; if (!o.u) { if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error(ad + ' ' + (gl.getProgramInfoLog(o.p) || '') + gl.getShaderInfoLog(o.p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(o.p['s' + gl.FRAGMENT_SHADER])); o.u = {}; const n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(o.p, i).name.replace('[0]', ''); o.u[a] = gl.getUniformLocation(o.p, a); } } gl.useProgram(o.p); return o.u; }
  _doku(w, h, veri, mip) {
    const gl = this.gl, t = gl.createTexture(), U = veri instanceof Uint8Array; gl.bindTexture(gl.TEXTURE_2D, t);
    if (U || !veri) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, veri); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, veri);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip && veri) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  async doku(yol) {
    const b = await createImageBitmap(await (await fetch(yol)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), gl = this.gl, t = this._doku(0, 0, b, true); b.close();
    const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, this.kalite > 1 ? 8 : 4); return t;
  }
  async paket(yol) {
    const r = await fetch(yol); if (!r.ok) throw new Error(yol); let b = await r.arrayBuffer(); const u = new Uint8Array(b, 0, 2);
    if (u[0] === 31 && u[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(b).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), v = new Uint8Array(b, 4 + n), o = {};
    for (const ad in j.m) o[ad] = this._mesh(j.m[ad], v); return { ...j, m: o };
  }
  _mesh(h, B) {
    const gl = this.gl, n = h.v, ham = new ArrayBuffer(n * 20), u8 = new Uint8Array(ham), u16 = new Uint16Array(ham); let y = h.o;
    const d16 = k => { let s = 0; const a = y, b = y + n; for (let i = 0; i < n; i++) { const z = B[a + i] | B[b + i] << 8; s = s + ((z >>> 1) ^ -(z & 1)) & 65535; u16[i * 10 + k] = s; } y += 2 * n; };
    const d8 = k => { let s = 0; for (let i = 0; i < n; i++) { s = s + B[y + i] & 255; u8[i * 20 + k] = s; } y += n; };
    d16(0); d16(1); d16(2); d8(6); d8(7); d8(8); d8(9); d8(10); d8(11); d8(12); d8(13); d8(14); d16(8); d16(9);
    const g = n > 65535, ix = g ? new Uint32Array(h.i) : new Uint16Array(h.i), m = h.i; let hw = 0;
    for (let i = 0; i < m; i++) { let z = B[y + i] | B[y + m + i] << 8; if (g) z |= B[y + 2 * m + i] << 16 | B[y + 3 * m + i] << 24; const e = hw - z; ix[i] = e; if (e === hw) hw++; }
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, ham, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    return { vb, ib, n: m, t: g ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, q: [...h.l, h.s] };
  }
  /** duz ucgen listesinden mesh: [x,y,z, nx,ny,nz, r,g,b, sinif] satirlari (yol, zemin gibi kodla uretilenler) */
  elde(s, idx) {
    const P = s.map(k => k.slice(0, 3)), lo = [0, 1, 2].map(q => min(...P.map(k => k[q]))), o = max(...[0, 1, 2].map(q => max(...P.map(k => k[q])) - lo[q])) || 1, ham = new ArrayBuffer(s.length * 20), u16 = new Uint16Array(ham), u8 = new Uint8Array(ham), i8 = new Int8Array(ham);
    s.forEach((k, i) => { for (let q = 0; q < 3; q++) { u16[i * 10 + q] = round((k[q] - lo[q]) / o * 65535); i8[i * 20 + 8 + q] = round(k[3 + q] * 127); u8[i * 20 + 12 + q] = round(k[6 + q] * 255); } u8[i * 20 + 7] = k[9] || 0; u8[i * 20 + 11] = k[10] === undefined ? 255 : k[10] * 255; u16[i * 10 + 8] = (k[11] || 0) * 65535; u16[i * 10 + 9] = (k[12] || 0) * 65535; });
    const gl = this.gl, vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, ham, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    return { vb, ib, n: idx.length, t: gl.UNSIGNED_INT, q: [...lo, o] };
  }
  /** ayni mesh'in ornekleri. ms: mat4 listesi; rs: [r,g,b,ek] listesi; gr: 6 kemik grubu matrisi (yoksa birim) */
  nesne(mesh, ms, { doku = this.beyaz, kat = 1, rs, gr, golge = true, cift = false, durgun = false, saydam = false } = {}) {
    const gl = this.gl, va = gl.createVertexArray(), ob = gl.createBuffer(), o = { mesh, va, ob, doku, kat, gr, golge, cift, durgun, saydam, sayi: ms.length, v: new Float32Array(ms.length * 20), ac: true };
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib);
    for (const [l, n, t, nr, of] of [[0, 3, gl.UNSIGNED_SHORT, 1, 0], [1, 2, gl.UNSIGNED_BYTE, 0, 6], [2, 3, gl.BYTE, 1, 8], [3, 1, gl.UNSIGNED_BYTE, 1, 11], [4, 3, gl.UNSIGNED_BYTE, 1, 12], [5, 2, gl.UNSIGNED_SHORT, 1, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, !!nr, 20, of); }
    gl.bindBuffer(gl.ARRAY_BUFFER, ob); gl.bufferData(gl.ARRAY_BUFFER, o.v.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(6 + i); gl.vertexAttribPointer(6 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(6 + i, 1); }
    gl.bindVertexArray(null); this.ornek(o, ms, rs); return o;
  }
  ornek(o, ms, rs) { ms.forEach((m, i) => { o.v.set(m, i * 20); o.v.set(rs ? rs[i % rs.length] : [1, 1, 1, 0], i * 20 + 16); }); o.sayi = ms.length; o.kirli = true; }
  _yukle(o) { if (o.kirli) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, o.ob); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.v.subarray(0, o.sayi * 20)); o.kirli = false; } }
  /** gok haritasini pisir */
  gokyap(g) {
    const gl = this.gl, W = 1024, H = 512, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, W, H);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.CULL_FACE);
    const u = this._pr('env'); gl.uniform3fv(u.uA, [g.tepe, g.orta, g.ufuk, g.hale, g.bulut, g.bulutgolge, g.yer].flat()); gl.uniform4f(u.uP, g.ortu ?? .5, g.tohum ?? 1, g.disk ?? 1, g.yildiz ?? 0); gl.uniform3fv(u.uS1, nor(g.gunes));
    gl.bindVertexArray(this.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  _isikM(L, m, gr, n, u) { // isik yonunden bakan dik izdusum; doku adimina oturtulur ki golge titremesin
    const px = 2 * gr / n, LV = bak([m[0] + L[0] * u, m[1] + L[1] * u, m[2] + L[2] * u], m, abs(L[1]) > .98 ? [0, 0, 1] : [0, 1, 0]);
    LV[12] = round(LV[12] / px) * px; LV[13] = round(LV[13] / px) * px; return carp(dik(gr, 1, 2 * u + 20), LV);
  }
  _golge(g, ns, LP) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, g.f); gl.viewport(0, 0, g.n, g.n); gl.clear(gl.DEPTH_BUFFER_BIT); if (ns.length) this._hep(ns, this._pr('golge'), LP); }
  /** s: {gok, isik, nesneler, parilti, leke}; k: {e,h,f,u,kx,ky}; r: [x,y,w,h] cihaz pikseli (alt sol kose), kirp: ayni bicimde */
  ciz(s, k, r, kirp = r) {
    const gl = this.gl, I = s.isik, L = nor(I.yon); if (!s.env && s.gok) s.env = this.gokyap(s.gok);
    const ns = s.nesneler.filter(o => o.ac && o.sayi); ns.forEach(o => this._yukle(o));
    const gr = I.gr ?? 30, LP = this._isikM(L, I.odak ?? k.h, gr, this.boy, 90), dg = I.dgr ?? 60;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);
    for (const i of [2, 3]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    if (this.gs !== s) { this.gs = s; s.LD = this._isikM(L, I.dodak ?? [0, 0, 0], dg, 2048, dg * 1.5); this._golge(this.gd[1], ns.filter(o => o.golge && o.durgun), s.LD); }
    this._golge(this.gd[0], ns.filter(o => o.golge && !o.durgun), LP);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // ana
    gl.viewport(...r); gl.enable(gl.SCISSOR_TEST); gl.scissor(...kirp); gl.clearColor(0, 0, 0, 0); gl.clear(gl.DEPTH_BUFFER_BIT | (s.saydam ? gl.COLOR_BUFFER_BIT : 0));
    const V = bak(k.e, k.h, k.u), Pm = pers(k.f, r[2] / r[3], k.n ?? .12, k.uz ?? 900); Pm[8] = -(k.kx ?? 0); Pm[9] = -(k.ky ?? 0); const VP = carp(Pm, V);
    [s.env ?? this.beyaz, this.gd[0].d, this.gd[1].d].forEach((d, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, d); }); gl.activeTexture(gl.TEXTURE0);
    let u = this._pr('ana'); const c3 = (l, v, q = 1) => gl.uniform3f(l, v[0] * q, v[1] * q, v[2] * q);
    gl.uniform1i(u.uD, 0); gl.uniform1i(u.uE, 1); gl.uniform1i(u.uG2, 2); gl.uniform1i(u.uG3, 3); gl.uniformMatrix4fv(u.uL, false, LP); gl.uniformMatrix4fv(u.uL2, false, s.LD); c3(u.uK, k.e); c3(u.uS1, L); c3(u.uS2, I.renk, I.siddet); c3(u.uH1, I.ust); c3(u.uH2, I.yan); c3(u.uH3, I.alt);
    gl.uniform1f(u.uPoz, I.poz ?? 1); gl.uniform2f(u.uZ, 2.4 * gr / this.boy, 2.6 * dg / 2048); const Y = [I.sis ?? .004, I.sisbas ?? 15, I.sisyuk ?? 8, I.islak ?? 0]; gl.uniform4fv(u.uY, Y); gl.uniform4fv(u.uF, s.lamba ?? [1, .5, 0, 0]); gl.uniform4f(u.uW, s.zaman ?? 0, I.gece ?? 0, I.pencere ?? 0, I.dip ?? 0); gl.uniform4fv(u.uYol, s.yol ?? [0, 0, 0, .4]);
    const sp = s.isiklar ?? [], A = new Float32Array(16), B = new Float32Array(16), C = new Float32Array(16); sp.slice(0, 4).forEach((q, i) => { A.set([...q.p, q.a ?? .05], i * 4); B.set([...q.r, q.g ?? 1], i * 4); C.set([...(q.d ? nor(q.d) : [0, 0, 0]), q.d ? q.kon ?? .8 : -2], i * 4); }); gl.uniform4fv(u.uI, A); gl.uniform4fv(u.uJ, B); gl.uniform4fv(u.uO, C);
    this._hep(ns.filter(o => !o.saydam), u, VP, 1);
    const sy = ns.filter(o => o.saydam); if (sy.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this._hep(sy, u, VP, 1); gl.disable(gl.BLEND); }
    // temas golgeleri
    const orn = (l, ad, blend) => {
      const v = new Float32Array(min(l.length, 1024) * 8); l.slice(0, 1024).forEach((q, i) => v.set(q, i * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v);
      const u = this._pr(ad); gl.uniformMatrix4fv(u.uV, false, VP); if (u.uX) { gl.uniform3f(u.uX, V[0], V[4], V[8]); gl.uniform3f(u.uU, V[1], V[5], V[9]); } gl.uniform4fv(u.uY, Y); c3(u.uK, k.e);
      gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(...blend); gl.depthMask(false); gl.bindVertexArray(this.pv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.length / 8); gl.depthMask(true); gl.disable(gl.BLEND);
    };
    if (s.leke?.length) orn(s.leke, 'leke', [gl.ZERO, gl.SRC_COLOR]);
    // gok
    if (!s.saydam) { gl.disable(gl.CULL_FACE); u = this._pr('gok'); gl.uniform1i(u.uE, 1); gl.uniform1f(u.uPoz, I.poz ?? 1); gl.uniformMatrix4fv(u.uT, false, ters(VP)); c3(u.uK, k.e); gl.bindVertexArray(this.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (s.parilti?.length) orn(s.parilti, 'par', [gl.ONE, gl.ONE]);
    gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST);
  }
  _hep(ns, u, VP, px) {
    const gl = this.gl; gl.uniformMatrix4fv(u.uV, false, VP); let sd = null, sg, sc = null;
    for (const o of ns) {
      if (o.doku !== sd) { gl.bindTexture(gl.TEXTURE_2D, o.doku); sd = o.doku; } if (o.cift !== sc) { o.cift ? gl.disable(gl.CULL_FACE) : gl.enable(gl.CULL_FACE); sc = o.cift; }
      const g = o.gr || BG; if (g !== sg || o.gr) { const a = this.ga ||= new Float32Array(96); g.forEach((m, i) => a.set(m, i * 16)); gl.uniformMatrix4fv(u.uG, false, a); sg = g; }
      gl.uniform4fv(u.uQ, o.mesh.q); if (u.uB) gl.uniform4f(u.uB, 1.1 / this.boy, .0006, o.kat, 1.3 / 2048);
      gl.bindVertexArray(o.va); gl.drawElementsInstanced(gl.TRIANGLES, o.mesh.n, o.mesh.t, 0, o.sayi);
    }
  }
}
const BG = [birim(), birim(), birim(), birim(), birim(), birim()];
/** motorun grup matrisleri: aks [y,z,r, y,z,r] , teker acisi, gidon acisi, bas donusu */
export const motorGrup = (aks, aci, gidon = 0, bas = 0, mafsal = [0, .98, -.42], egim = .436) => {
  const d = carp(donX(egim), carp(donY(gidon), donX(-egim))), on = cevre(d, mafsal);
  return [birim(), on, carp(on, cevre(donX(-aci), [0, aks[0], aks[1]])), cevre(donX(-aci * aks[2] / aks[5]), [0, aks[3], aks[4]]), cevre(donY(bas), [0, 1.2, .18]), birim()];
};
