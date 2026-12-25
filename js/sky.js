// The valley seen from straight above: ground, five sheets of mist that move with the five winds,
// the balloon's crown, a paper chart that unfolds under it, and the cloud we climb through.
// World units: the middle photo is 1 wide and .5625 high; four more photos lie around it like a plus sign.
export const TALL = .5625, FEET = 5280, WORLD = [-1200 / 2720, -980 / 2720, 5120 / 2720, 3400 / 2720];   // left, top, width, height of land.webp
// how far inside the photographed land a point lies; below zero there is only cloud
const ARMS = [[.5, .1011, .5, .4614, 0], [.5, .4443, .5, .4443, 0], [.7198, .2813, .7198, .2813, 0], [.0006, .3294, .5, .2813, .1845]];
export const land = (x, y) => Math.max(...ARMS.map(([cx, cy, w, h, a]) => { const c = Math.cos(a), s = Math.sin(a), u = x - cx, v = y - cy; return Math.min(w - Math.abs(u * c - v * s), h - Math.abs(u * s + v * c)); }));
const VS = `#version 300 es
layout(location=0) in vec2 p;out vec2 q;void main(){q=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const COMMON = `#version 300 es
precision highp float;
uniform sampler2D noi,cld;uniform vec2 px;uniform vec4 cam;   // cam: middle of the screen in the world, width, height shown
uniform vec4 wind[5];                                     // direction, distance blown so far
uniform float lay[5],time,high;                      // lay: how far above the ground each sheet lies, 0..1
const vec2 SUN=vec2(.82,-.57);
float bil(vec2 w){return texture(noi,w).r*.52+texture(noi,w*2.3+.31).r*.30+texture(noi,w*5.3+.67).r*.18;}
// the clouds are a photo as well; w is in photo widths. Bright tops close first, so the edge follows the billows
vec3 cloud(vec2 w){return texture(cld,vec2(w.x,w.y/.5625)).rgb;}
float tops(vec3 c){return dot(c,vec3(.3,.5,.2));}
// thin mist of one sheet; it is drawn out along its wind and carried by it
float mist(int i,vec2 s){
  vec2 w=cam.xy+(s-.5)*cam.zw*(1.-lay[i]*.62)-wind[i].zw,d=wind[i].xy;
  vec2 a=vec2(dot(w,d),dot(w,vec2(-d.y,d.x)))+float(i)*.217;
  float big=texture(noi,a*vec2(1.7,3.1)).g,thin=texture(noi,a*vec2(3.2,15.)).g,puff=texture(noi,a*vec2(5.,11.)).r;
  return smoothstep(.50,.80,big*.62+thin*.38)*(.45+.75*puff);}
`;
const GROUND = COMMON + `
in vec2 q;out vec4 o;
uniform sampler2D val,riv,lnd;uniform vec4 bal,aim,truck,flk;     // balloon x,y,radius,height 0..1; aim x,y; truck x,y,direction
uniform float dim,act,lod;
const vec4 WORLD=vec4(${WORLD.join(',')});
float arm(vec2 g,vec2 c,vec2 h){g=h-abs(g-c);return min(g.x,g.y);}
float land(vec2 g){vec2 w=g-vec2(.0006,.3294);w=vec2(w.x*.98303-w.y*.18346,w.x*.18346+w.y*.98303);
  return max(max(arm(g,vec2(.5,.1011),vec2(.5,.4614)),arm(g,vec2(.5,.4443),vec2(.5,.4443))),max(arm(g,vec2(.7198,.2813),vec2(.7198,.2813)),arm(w,vec2(0.),vec2(.5,.2813))));}
float box(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// cranes in a wedge; p in half wingspans, x along the flight. returns cover and shade
vec2 cranes(vec2 p,float soft){
  vec2 r=vec2(0.,1.);if(abs(p.x+4.)>8.5||abs(p.y)>10.)return r;
  for(int i=0;i<9;i++){float n=float((i+1)/2),sd=(i%2==1)?1.:-1.,k=n*2.4+sd*.8;
    vec2 q=p-vec2(-n*1.75-(sd>0.?.45:0.)*step(.5,n)+.22*sin(time*.7+k),sd*n*1.72+.20*sin(time*.53+k*1.7));if(dot(q,q)>2.2)continue;
    float glide=smoothstep(-.2,.5,sin(time*.42+k*.35)),f=mix(1.,.66+.34*cos(time*7.-n*.8),glide),y=abs(q.y)/f;
    float wing=abs(q.x-.10+.30*smoothstep(.25,1.,y))-.17*(1.-.62*y*y),w=max(wing,y-1.);
    float body=max(abs(q.y)-.085*(1.-.75*smoothstep(.2,.95,abs(q.x-.02))),abs(q.x+.04)-.94);
    float a=smoothstep(soft,-soft,min(w,body));if(a>r.x){r=vec2(a,mix(.98,.20,smoothstep(.62,.74,y)*step(w,body)));}}
  return r;}
void main(){
  vec2 g=cam.xy+(q-.5)*cam.zw,uv=vec2(g.x,g.y/.5625),cu=clamp((g-WORLD.xy)/WORLD.zw,.001,.999);
  float edge=land(g),mid=min(min(g.x,1.-g.x),min(g.y,.5625-g.y));
  vec3 col=texture(lnd,cu).rgb;
  if(lod<.9){vec3 soft=textureLod(lnd,cu,1.7).rgb;col+=(col-soft)*.45;}
  vec3 vc=texture(val,uv).rgb;if(lod<.6){vec3 soft=textureLod(val,uv,1.8).rgb;vc+=(vc-soft)*.38;}
  col=mix(col,vc,smoothstep(.018,.034,mid));
  // the river takes the colour of the sky and glitters towards the sun
  vec3 r=texture(riv,cu).rgb;vec2 to=(g-bal.xy-SUN*cam.z*.13)/(cam.z*.24);float near=exp(-dot(to,to));
  float gl=texture(noi,g*31.+vec2(time*.013,-time*.009)).r*texture(noi,g*47.-vec2(time*.011,time*.017)).r;
  col=mix(col,vec3(.93,.62,.56)*(.62+.55*dot(col,vec3(.33))),r.r*(.20+.42*r.g));
  col+=vec3(1.,.74,.48)*r.r*(.30+.9*r.g)*near*(.24+smoothstep(.42,.60,gl)*1.9);
  // dawn: ink in the shadows, copper on the tops
  float lum=dot(col,vec3(.3,.59,.11));col=mix(col*vec3(.66,.92,1.22),col*vec3(1.09,1.,.93),smoothstep(.05,.42,lum));col*=1.04;
  // cloth cross and the truck
  vec2 c=rot(.62)*(g-aim.xy);float pxl=cam.z/px.x;
  float cr=min(box(c,vec2(.0118,.0024),.0004),box(c,vec2(.0024,.0118),.0004)),cs=min(box(c-rot(.62)*vec2(-.0010,.0007),vec2(.0118,.0024),.0004),box(c-rot(.62)*vec2(-.0010,.0007),vec2(.0024,.0118),.0004));
  col*=1.-.5*smoothstep(pxl*1.5,-pxl*1.5,cs);
  col=mix(col,vec3(1.,.98,.95)*(.84+.20*texture(noi,c*vec2(38.,16.)).g),smoothstep(pxl,-pxl,cr));
  vec2 t=rot(-truck.z)*(g-truck.xy),ts=rot(-truck.z)*(g-truck.xy+SUN*.0021);
  col*=1.-.62*smoothstep(.0008,-.0006,box(ts,vec2(.0040,.0017),.0006));
  float body=smoothstep(pxl,-pxl,box(t,vec2(.0040,.00165),.0006));vec3 tc=vec3(.95,.27,.24);
  tc=mix(tc,vec3(.10,.12,.15),smoothstep(pxl,-pxl,box(t-vec2(-.0021,0.),vec2(.0015,.00125),.0002)));
  tc=mix(tc,vec3(.13,.24,.33),smoothstep(pxl,-pxl,box(t-vec2(.0017,0.),vec2(.00045,.0013),.0002)));col=mix(col,tc,body);
  // the balloon's shadow slides out as we climb, and softens
  vec2 sp=g-bal.xy+SUN*(.003+.20*bal.w);float al=dot(sp,-SUN),ac=dot(sp,vec2(SUN.y,-SUN.x)),R=.0145;
  float sd=length(vec2((al-R*.9)/1.9,ac))/R;col*=1.-mix(.68,.36,bal.w)*smoothstep(1.+.10+.75*bal.w,1.-.10-.75*bal.w,sd)*vec3(1.,.88,.72);
  if(flk.w>0.){float u=cam.z*.0098;mat2 m=rot(-flk.z);vec2 p=m*(g-flk.xy)/u;float sf=pxl/u;
    col*=1.-.50*cranes(m*(g-flk.xy+SUN*cam.z*.052)/u,sf+.16).x*vec3(1.,.9,.74);}
  // air
  col=mix(col,vec3(.50,.60,.76),.03+.20*high);
  for(int i=0;i<5;i++){float m=mist(i,q)*mix(.20,.36,1.-min(1.,abs(act-float(i))));col=mix(col,mix(vec3(.66,.75,.88),vec3(1.,.95,.91),float(i)*.22),m*(1.-dim*.6));}
  if(flk.w>0.){float u=cam.z*.0098;vec2 c2=cranes(rot(-flk.z)*(g-flk.xy)/u,pxl/u*.8);col=mix(col,vec3(1.,.94,.88)*c2.y,c2.x);}
  // the valley lies in a gap in the clouds
  if(edge<.13){float zz=min(1.,1.25/cam.z);vec2 w=(g-cam.xy)*1.15*zz+cam.xy*1.15+vec2(time*.0006,.07);vec3 cc=cloud(w);float n=tops(cc)+(texture(noi,g*3.1).g-.5)*.5;
    float bk=smoothstep(.030,-.022,edge-.030-(n-.62)*.10),sc=smoothstep(.040,-.02,edge-.030-(tops(textureLod(cld,vec2(w.x+.012,(w.y-.008)/.5625),3.).rgb)+(texture(noi,g*3.1).g-.5)*.5-.62)*.10);
    col*=1.-.34*sc;col=mix(col,cc,bk);}
  col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.50,.62,.78),dim*.62)*(1.-dim*.42);
  vec2 vq=q-.5;col*=1.-dot(vq,vq)*.42;
  o=vec4(col,1.);}`;
const CROWN_V = `#version 300 es
layout(location=0) in vec2 p;uniform vec4 at;uniform float turn;out vec2 c,q;   // at: middle and radius on screen, 0..1
void main(){vec2 s=at.xy+p*at.zw*1.04;q=s;c=p*1.04;float a=cos(turn),b=sin(turn);c=mat2(a,-b,b,a)*c;gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0,1);}`;
const CROWN = COMMON + `
in vec2 c,q;out vec4 o;uniform sampler2D crn;uniform float heat,idx,dim,tint;
vec3 hue(vec3 c,float a){float s=sin(a),k=cos(a);vec3 n=vec3(.57735);return max(vec3(0.),c*k+cross(n,c)*s+n*dot(n,c)*(1.-k));}
void main(){
  if(abs(c.x)>.999||abs(c.y)>.999)discard;vec4 t=texture(crn,c*.5+.5);float d=length(c);if(t.a<.004)discard;if(tint!=0.)t.rgb=hue(t.rgb,tint);
  vec3 col=t.rgb*1.05;col+=t.rgb*vec3(1.5,1.02,.55)*heat*(.12+.55*exp(-d*d*3.2))+vec3(1.,.50,.18)*heat*.13*exp(-d*d*5.);
  col=mix(col,vec3(.50,.60,.76),.02+.05*high);
  for(int i=0;i<5;i++){float ab=smoothstep(-.1,.5,float(i)-idx);if(ab>0.)col=mix(col,vec3(.98,.95,.93),mist(i,q)*.15*ab*(1.-dim));}
  o=vec4(col*t.a,t.a);}`;
const FOG = COMMON + `
in vec2 q;out vec4 o;uniform float rise;
void main(){
  // two sheets of cloud pass the camera, the near one faster; then they draw apart from the middle
  vec2 s=(q-.5)*vec2(1.,px.y/px.x);float a=rise*2.,e=smoothstep(0.,1.,a*.5),k;
  float z1=mix(1.05,.52,e),z2=mix(.62,.20,e);vec2 fall=vec2(0.,-a*.34);
  vec3 c1=cloud(s*z1+vec2(.5,.35)+fall*.55),c2=cloud(s*z2+vec2(.31,.62)+fall);float t1=tops(c1),t2=tops(c2),soft=texture(noi,s*1.3+vec2(.2,-a*.5)).g-.5;
  if(a<1.)k=a*2.7-.62-q.y*.95;else k=2.05-(a-1.)*3.5-(.62-length(s))*1.5*smoothstep(0.,.3,a-1.);
  float d1=smoothstep(0.,.55,k+(t1-.62)*1.3+soft*.7),d2=smoothstep(.25,1.,k-.35+(t2-.62)*1.6+soft*.8)*.92;
  float white=smoothstep(.72,1.,1.-abs(a-1.))*.30;
  vec3 c=mix(c1,c2,d2);float d=1.-(1.-d1)*(1.-d2);if(d<.003)discard;c=mix(c,vec3(.95,.91,.90),white);
  o=vec4(c*d,d);}`;
// the chart: six pleats side by side, and the lower half folded up behind the upper one like a book
const MAP_V = `#version 300 es
layout(location=0) in vec3 s;layout(location=1) in vec2 k;    // s: place on the sheet 0..1, pleat end; k: column, row
uniform vec4 from,flat4;uniform float m;out vec2 uv;out float sh,crease,back;
void main(){
  float a=1.45*(1.-smoothstep(.04,.66,m)),f=3.14159*(1.-smoothstep(.42,.98,m)),up=mod(k.x,2.)<.5?1.:-1.;
  float cx=cos(a),x=(s.x-.5)*cx+.5,z=(up>0.?s.z:1.-s.z)*sin(a)/6.;
  float y=s.y;if(k.y>.5){y=.5+(s.y-.5)*cos(f);z+=(s.y-.5)*sin(f)*.9;}
  float e=smoothstep(0.,.8,m);
  vec4 r=mix(from,flat4,e);                                   // middle and size on screen
  vec2 size=vec2(mix(from.z/cos(1.45),flat4.z,e),mix(from.w*2.,flat4.w,e));
  vec2 c=r.xy;c.y+=size.y*.25*(1.-smoothstep(.42,.98,m));
  vec2 pos=c+(vec2(x,y)-.5)*size*(1.+z*.35);
  uv=s.xy;sh=up*sin(a)*.26+(k.y>.5?-sin(f)*.35:0.)+up*.016;crease=s.z;back=(k.y>.5&&cos(f)<0.)?1.:0.;
  gl_Position=vec4(pos.x*2.-1.,1.-pos.y*2.,0,1);}`;
const MAP_F = `#version 300 es
precision highp float;in vec2 uv;in float sh,crease,back;out vec4 o;uniform sampler2D pap,noi;uniform float m;
void main(){
  float n=texture(noi,uv*vec2(3.,1.7)).r*.6+texture(noi,uv*vec2(11.,6.)).r*.4;vec3 c;
  if(back>.5){float k=texture(noi,uv*vec2(.62,.40)+.2).g*13.,f=abs(fract(k)-.5),wd=fwidth(k);c=mix(vec3(1.,.93,.82),vec3(.80,.20,.19),smoothstep(wd*1.1,wd*2.4,f));}   // contour lines on the cover side
  else c=texture(pap,uv).rgb;
  float d=min(crease,1.-crease),e=abs(uv.y-.5);c*=.965+.06*n;
  c*=(1.+sh)*(1.-.13*exp(-d*70.))*(1.-.12*exp(-e*170.));c+=.05*exp(-abs(d-.018)*130.);
  o=vec4(c,1.);}`;

export function createSky(view) {
  const { gl, quad } = view, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const L = {}; return { p, u: (n) => L[n] ??= gl.getUniformLocation(p, n) }; };
  const G = prog(VS, GROUND), C = prog(CROWN_V, CROWN), F = prog(VS, FOG), M = prog(MAP_V, MAP_F);
  const UNIT = { val: 9, riv: 10, crn: 11, pap: 12, cld: 13, lnd: 14 }, tex = {};
  const put = (n, img, first = true) => {
    gl.activeTexture(gl.TEXTURE0 + UNIT[n]); if (!tex[n]) { tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[n]); for (const [a, b] of [[gl.TEXTURE_WRAP_S, n === 'cld' ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, n === 'cld' ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); } else gl.bindTexture(gl.TEXTURE_2D, tex[n]);
    if (first) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  };
  for (const [P, n] of [[G, 'val'], [G, 'lnd'], [G, 'riv'], [C, 'crn'], [M, 'pap'], [G, 'cld'], [F, 'cld']]) { gl.useProgram(P.p); gl.uniform1i(P.u(n), UNIT[n]); }
  for (const P of [G, C, F, M]) { gl.useProgram(P.p); gl.uniform1i(P.u('noi'), 7); }
  const sq = gl.createVertexArray(); gl.bindVertexArray(sq); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const mv = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) mv.push((c + a) / 6, (r + b) / 2, a, c, r);
  const ma = gl.createVertexArray(); gl.bindVertexArray(ma); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(quad);
  const common = (P, s) => { gl.useProgram(P.p); const W = gl.canvas.width, H = gl.canvas.height; gl.uniform2f(P.u('px'), W, H); gl.uniform4f(P.u('cam'), ...s.cam); gl.uniform4fv(P.u('wind'), s.wind); gl.uniform1fv(P.u('lay'), s.lay); gl.uniform1f(P.u('time'), s.time); gl.uniform1f(P.u('high'), s.high); };
  const blend = (on) => { if (on) { gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); };
  return {
    put,
    // one pixel drawn ahead of time: the card takes in the big pictures now, not inside the cloud
    warm() { const z = new Array(20).fill(0); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); const s = { cam: [.5, .28, 1, .5], wind: z, lay: z.slice(0, 5), time: 0, high: 1, idx: 2, bal: [.5, .28, .01, 1], aim: [.3, .2], truck: [.3, .2, 0], flock: [.5, .28, 0, 1], dim: 0, map: .5, from: [.5, .5, .1, .1], flat: [.5, .5, 1, 1], at: [.5, .5, .5, .5], turn: 0, heat: 0 }; this.draw(s); this.fog(.5, s); gl.disable(gl.SCISSOR_TEST); },
    draw(s) {
      common(G, s); gl.bindVertexArray(quad); gl.uniform4f(G.u('bal'), ...s.bal); gl.uniform4f(G.u('aim'), ...s.aim, 0, 0); gl.uniform4f(G.u('truck'), ...s.truck, 0); gl.uniform4f(G.u('flk'), ...s.flock); gl.uniform1f(G.u('dim'), s.dim); gl.uniform1f(G.u('act'), s.idx); gl.uniform1f(G.u('lod'), s.cam[2] * 2720 / gl.canvas.width);
      gl.drawArrays(gl.TRIANGLES, 0, 3); blend(true);
      if (s.map > .002) { gl.useProgram(M.p); gl.bindVertexArray(ma); gl.uniform1f(M.u('m'), s.map); gl.uniform4f(M.u('from'), ...s.from); gl.uniform4f(M.u('flat4'), ...s.flat); gl.drawArrays(gl.TRIANGLES, 0, 72); }
      common(C, s); gl.bindVertexArray(sq); gl.uniform4f(C.u('at'), ...s.at); gl.uniform1f(C.u('turn'), s.turn); gl.uniform1f(C.u('heat'), s.heat); gl.uniform1f(C.u('idx'), s.idx); gl.uniform1f(C.u('tint'), s.tint || 0); gl.uniform1f(C.u('dim'), s.dim); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(quad); blend(false);
    },
    fog(rise, s) { common(F, s); gl.bindVertexArray(quad); gl.uniform1f(F.u('rise'), rise); blend(true); gl.drawArrays(gl.TRIANGLES, 0, 3); blend(false); }
  };
}
