// Draws the field: clip frames while the balloon fills, then the standing balloon cut free of the ground.
// The headline lies between the sky and the balloon, and the burner lights it.
import { billows } from './cloud.js';
const VS = `#version 300 es
in vec2 p;out vec2 q,q0;void main(){q=q0=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D fA,fB,lit,cold,emp,mat,txt;
uniform vec4 box;      // picture units shown: left, top, width, height
uniform vec4 ext;      // extra width on the left and right (stretched), ground fade start, 1 on tall screens
uniform vec2 px;       // screen size
uniform vec4 ts;       // screen box of the headline cloud: left, top, width, height

uniform float mixF,still,heat,fire,alt,puff,time,sway;
uniform vec2 flame;    // where the light comes from, picture units
float hash(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
float widen(float t,float L,float e){float S=L+e;if(e<=0.||t>=S)return t-e;float b=e/(S*S);return t*(1.-2.*b*S)+b*t*t;}
vec2 pic(vec2 s){
  vec2 v=box.xy+s*box.zw;float x=v.x;
  if(x<.4)x=widen(x+ext.x,.4,ext.x);
  if(x>.87)x=1.-widen(1.+ext.y-x,.13,ext.y);
  return vec2(x,v.y);}
vec3 frame(sampler2D t,vec2 v){return textureLod(t,vec2(v.x,clamp(v.y,.001,.998)*.8),0.).rgb;}
float fmask(sampler2D t,vec2 v){return v.y<.004||v.y>.99?0.:smoothstep(.1,.86,textureLod(t,vec2(clamp(v.x,.001,.999),.8+clamp(v.y,.012,.99)*.2),0.).r);}
void main(){
  vec2 v=pic(q),c=clamp(v,vec2(.001),vec2(.999));
  // the clip
  float sm=smoothstep(0.,1.,still);vec3 a=vec3(0.);float am=0.;
  if(sm<1.){a=mix(frame(fA,c),frame(fB,c),mixF);am=mix(fmask(fA,v),fmask(fB,v),mixF);}
  float glow=fire*heat;
  a*=mix(1.,mix(.74,1.,heat),am*fire);
  // the standing balloon
  vec3 bal=vec3(0.),bg=vec3(0.);float bm=0.;
  if(sm>0.){
  vec3 L=textureLod(lit,c,0.).rgb,C=textureLod(cold,c,0.).rgb,E=textureLod(emp,c,0.).rgb;
  vec2 u=v+vec2(-sway*(1.-v.y)*.5,alt);vec2 uc=clamp(u,vec2(.001),vec2(.999));
  bm=u.y>.0&&u.y<.95?textureLod(mat,uc,0.).r:0.;
  bal=mix(textureLod(cold,uc,0.).rgb,textureLod(lit,uc,0.).rgb,heat);
  vec2 g=(v-vec2(.684,.905))/vec2(.17+alt*.7,.036+alt*.14);
  vec3 pool=E*vec3(2.5,1.25,.42)*exp(-dot(g,g))*heat*1.25/(1.+alt*7.);
  float k=smoothstep(0.,.010,alt+abs(sway)*.4);
  bg=mix(mix(C,L,heat),E+pool*step(.8,v.y),k);
  }
  // text and light
  vec3 back=mix(a,bg,sm);float m=mix(am,bm,sm);
  float T=0.;
  vec2 as=vec2(1.7778,1.);float fd=length((v-flame)*as);
  vec3 warm=vec3(1.,.55,.24);
  vec3 haze=warm*glow*.085*exp(-fd*2.6)*(1.-smoothstep(.80,.88,v.y));back+=haze;
  vec2 tq=(q-ts.xy)/ts.zw;
  if(min(tq.x,tq.y)>0.&&max(tq.x,tq.y)<1.){vec4 cl=texture(txt,vec2(tq.x,1.-tq.y));back=cl.rgb+back*(1.-cl.a);T=cl.a;}
  vec3 col=mix(back,mix(a+haze,bal+haze*.4,sm),m);
  // tall screens: sky above the picture and dark ground below it
  if(ext.w>.5){
    vec3 top=mix(vec3(.012,.055,.115),vec3(.02,.10,.19),smoothstep(-.35,0.,v.y));
    col=mix(mix(top,col,smoothstep(-.02,.16,v.y)),col,max(T,m));
    col=mix(col,vec3(.016,.055,.095),smoothstep(ext.z,ext.z+.09,v.y));
  }else col*=1.-.42*smoothstep(.86,1.02,v.y);
  col+=(hash(q*px+fract(time*7.3)*61.)-.5)*.014;
  o=vec4(col,1.);}`;

// lights the height map and frays its edges; drawn smaller than the screen, since cloud is soft
const LF = `#version 300 es
precision highp float;in vec2 q0;out vec4 o;
uniform sampler2D hgt,noi;uniform vec4 ts,box;uniform vec2 px,flame;uniform float em,lo,puff,time,fire,heat;
float tx(vec2 p,float l){p=(p-ts.xy)/ts.zw;p.y=1.-p.y;return min(p.x,p.y)<.001||max(p.x,p.y)>.999?0.:textureLod(hgt,p,max(0.,l+lo)).r;}
void main(){
    vec2 q=ts.xy+q0*ts.zw,v=box.xy+q*box.zw,as=vec2(1.7778,1.);float fd=length((v-flame)*as),glow=fire*heat;vec3 warm=vec3(1.,.55,.24);o=vec4(0.);
    vec2 e=vec2(px.y/px.x,1.)*em,w=vec2(q.x*px.x/px.y,q.y)/em;     // one em on screen, and the place in ems
    vec3 n1=texture(noi,w*.31+vec2(-time*.006,0.)).rgb,n2=texture(noi,w*.83+vec2(-time*.011,time*.003)).rgb;
    vec2 wq=q+((n1.gb-.5)*.085+(n2.gb-.5)*.042)*mix(.25,1.,puff)*e;  // the wind frays the letters a little
    float bump=n1.r*.55+n2.r*.45,h=tx(wq,mix(2.4,.9,puff)),wide=tx(wq,3.5);
    float body=h+(bump-.52)*.085*mix(.3,1.,puff);
    float T=smoothstep(mix(.0,.002,puff),mix(.021,.080,puff),body)*smoothstep(.0,.016,h+wide*.35);T*=mix(.80,1.,puff);
    float trail=max(tx(q+(n1.gb-.5)*.20*e,4.2),max(tx(q+((n2.gb-.5)*.18-vec2(.10,-.012))*e,4.6)*.8,tx(q+((n1.bg-.5)*.24-vec2(.21,-.03))*e,5.)*.6));   // vapour pulled off by the wind
    float veil=smoothstep(.004,.085,trail)*(.10+.50*smoothstep(.36,.72,n1.g*.6+n2.b*.4))*mix(.55,.85,puff);
    if(T+veil>.003){
      vec2 g=vec2(0.);
      for(int i=0;i<3;i++){float s=i==0?.014:i==1?.034:.075,l=1.+float(i)*1.3;g+=vec2(tx(wq+vec2(s*e.x,0.),l)-tx(wq-vec2(s*e.x,0.),l),tx(wq+vec2(0.,s*e.y),l)-tx(wq-vec2(0.,s*e.y),l))/(2.*s)*(i==2?.95:.27);}
      vec2 k1=vec2(.012,0.);
      g+=vec2(texture(noi,(w+k1.xy)*.83+vec2(-time*.011,time*.003)).r-texture(noi,(w-k1.xy)*.83+vec2(-time*.011,time*.003)).r,texture(noi,(w+k1.yx)*.83+vec2(-time*.011,time*.003)).r-texture(noi,(w-k1.yx)*.83+vec2(-time*.011,time*.003)).r)*mix(.5,1.05,puff);
      vec3 n=normalize(vec3(-g*.95,1.));
      vec2 to=normalize((flame-v)*as);
      float up=dot(n,normalize(vec3(-.30,-.80,.52)))*.5+.5,low=max(dot(n,normalize(vec3(-.55,.70,.45))),0.),side=max(dot(n,normalize(vec3(to,.35))),0.);
      float deep=smoothstep(-.05,.07,h-wide*1.05+(bump-.5)*.07);       // creases between the puffs stay darker
      vec3 cl=mix(vec3(.34,.45,.64),vec3(.98,.985,1.),smoothstep(.26,.90,up))*mix(.80,1.03,deep);
      cl+=vec3(1.,.56,.34)*low*low*.34;                                 // the dawn from below left
      cl=mix(cl,cl*vec3(.80,.86,.95),fire*.35);
      cl+=warm*glow*side*1.15*exp(-fd*1.2);
      float va=veil*(1.-T)*.85,ta=T*mix(.90,mix(.46,.80,smoothstep(.015,.115,h+(n1.g-.5)*.05)),puff);vec3 vc=vec3(.80,.87,.95)+warm*glow*.35*exp(-fd*1.4);
      o=vec4(cl*ta+vc*va*(1.-ta),1.-(1.-ta)*(1.-va));
    }
}`;
const CV = `#version 300 es
layout(location=0) in vec2 p;layout(location=1) in vec4 a;layout(location=2) in vec4 b;out vec2 c;out float r;
uniform vec2 dim;uniform float grow,time;
void main(){float g=smoothstep(b.y*.42,b.y*.42+.56,grow);r=mix(.028+.010*b.z,b.x,g);
  vec2 o=mix(a.zw,a.xy,g)+vec2(sin(time*.45+b.y*40.),cos(time*.37+b.z*40.))*mix(.004,.011,g);
  c=p;vec2 s=(o+p*r)/dim*2.-1.;gl_Position=vec4(s.x,-s.y,0.,1.);}`;
const CF = `#version 300 es
precision highp float;in vec2 c;in float r;out vec4 o;void main(){float d=dot(c,c);if(d>1.)discard;o=vec4(r*sqrt(1.-d),0.,0.,1.);}`;

export async function createView(canvas, small) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}, u = (n) => U[n] ??= gl.getUniformLocation(P, n), NAMES = ['fA', 'fB', 'lit', 'cold', 'emp', 'mat', 'txt', 'noi', 'hgt'], tex = {};
  NAMES.forEach((n, i) => {
    gl.uniform1i(u(n), i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n] = gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(['txt', 'mat', 'hgt'].includes(n) ? 4 : [6, 32, 60, 255]));
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, n === 'hgt' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  });
  const put = (n, img) => { gl.activeTexture(gl.TEXTURE0 + NAMES.indexOf(n)); gl.bindTexture(gl.TEXTURE_2D, tex[n]); const t = tex[n], w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (t.w === w && t.h === h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); t.w = w; t.h = h; } };

  // noise for the cloud
  const no = billows(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex.noi); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, no.N, no.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, no.data); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  // the puffs are drawn as a height map: the highest puff wins
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const Q = gl.createProgram(); gl.attachShader(Q, sh(gl.VERTEX_SHADER, CV)); gl.attachShader(Q, sh(gl.FRAGMENT_SHADER, CF)); gl.linkProgram(Q);
  const qu = (n) => gl.getUniformLocation(Q, n), qd = qu('dim'), qg = qu('grow'), qt = qu('time'), cva = gl.createVertexArray(), cb = gl.createBuffer(), fb = gl.createFramebuffer(); let cl = null;
  gl.bindVertexArray(cva); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, cb); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); }
  gl.bindVertexArray(quad); gl.useProgram(P);
  function puffPass(grow, time) {
    if (!cl) return; gl.useProgram(Q); gl.bindVertexArray(cva); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, cl.tw, cl.th); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.uniform2f(qd, cl.w, cl.h); gl.uniform1f(qg, grow); gl.uniform1f(qt, time); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cl.n); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P); gl.bindVertexArray(quad); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, tex.hgt); gl.generateMipmap(gl.TEXTURE_2D);
  }
  const L = gl.createProgram(); gl.attachShader(L, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(L, sh(gl.FRAGMENT_SHADER, LF)); gl.bindAttribLocation(L, 0, 'p'); gl.linkProgram(L); if (!gl.getProgramParameter(L, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(L));
  const LU = {}, lu = (n) => LU[n] ??= gl.getUniformLocation(L, n), fl = gl.createFramebuffer(); gl.useProgram(L); gl.uniform1i(lu('hgt'), 8); gl.uniform1i(lu('noi'), 7); gl.useProgram(P);
  function light(s) {
    gl.useProgram(L); gl.bindFramebuffer(gl.FRAMEBUFFER, fl); gl.viewport(0, 0, cl.lw, cl.lh);
    gl.uniform4f(lu('ts'), ...cl.ts); gl.uniform4f(lu('box'), ...s.box); gl.uniform2f(lu('px'), canvas.width, canvas.height); gl.uniform2f(lu('flame'), s.fx, s.fy); gl.uniform1f(lu('em'), cl.em); gl.uniform1f(lu('lo'), cl.lo);
    for (const k of ['puff', 'time', 'fire', 'heat']) gl.uniform1f(lu(k), s[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P);
  }
  let wait = 9;

  // clip: compressed frames stay in memory, only a few neighbours are decoded
  const VF = [...Array(32).keys()].map((i) => 16 + i * 2).concat([...Array(72).keys()].map((i) => 80 + i), [...Array(17).keys()].map((i) => 152 + i * 2)), N = VF.length, dir = small ? 'img/rise-s/' : 'img/rise-m/', blobs = [], bits = new Map(), busy = new Set(); let has = 0, stood = false;
  const again = async (f) => { for (let n = 0; ; n++) try { return await f(); } catch (e) { if (n > 3) throw e; await new Promise((r) => setTimeout(r, 400 * 2 ** n)); } };
  const load = (i) => again(async () => { if (!blobs[i]) { const r = await fetch(`${dir}${String(i).padStart(3, '0')}.webp`); if (!r.ok) throw new Error('frame ' + i); blobs[i] = await r.blob(); has++; } return blobs[i]; });
  const bit = (i) => { if (i < 0 || i >= N || bits.has(i) || busy.has(i) || !blobs[i]) return; busy.add(i); createImageBitmap(blobs[i], { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then((b) => { bits.set(i, b); }).catch(() => {}).finally(() => busy.delete(i)); };
  const shown = { fA: -1, fB: -1 };
  let fresh = false;
  function frames(f, dir) {
    fresh = false;
    const a = Math.max(0, Math.min(N - 2, Math.floor(f))), b = a + 1;
    for (let j = -2; j < 8; j++) bit(a + j * (dir < 0 ? -1 : 1));
    for (const [i, x] of bits) if (Math.abs(i - a) > 10) { x.close(); bits.delete(i); }
    // take whichever texture already holds a wanted frame
    if (shown.fB === a && shown.fA !== a) { [tex.fA, tex.fB] = [tex.fB, tex.fA]; [shown.fA, shown.fB] = [shown.fB, shown.fA]; bind(); }
    else if (shown.fA === b && shown.fB !== b) { [tex.fA, tex.fB] = [tex.fB, tex.fA]; [shown.fA, shown.fB] = [shown.fB, shown.fA]; bind(); }
    if (shown.fA !== a && bits.has(a)) { put('fA', bits.get(a)); shown.fA = a; fresh = true; }
    else if (shown.fB !== b && bits.has(b)) { put('fB', bits.get(b)); shown.fB = b; fresh = true; }
    if (shown.fA === a && shown.fB === b) { const x = Math.min(1, Math.max(0, (f - a - .25) * 2)); return x * x * (3 - 2 * x); }   // a short blend, so that edges do not double
    return shown.fA < 0 ? 1 : shown.fB < 0 ? 0 : Math.abs(shown.fA - f) < Math.abs(shown.fB - f) ? 0 : 1;
  }
  const bind = () => ['fA', 'fB'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); });

  await load(0); const b0 = await createImageBitmap(blobs[0]); bits.set(0, b0); put('fA', b0); put('fB', b0); shown.fA = 0;
  const ready = (async () => {
    const still = Promise.all(['lit', 'cold', 'empty', 'matte'].map(async (n) => { const i = await again(async () => { const i = new Image(); i.src = `img/${n}.webp`; await i.decode(); return i; }); put({ empty: 'emp', matte: 'mat' }[n] || n, i); })).then(() => { stood = true; });
    let nx = 1; await Promise.all(Array.from({ length: 6 }, async () => { while (nx < N) await load(nx++); })); await still;
  })();

  return {
    N, ready, get fresh() { return fresh; }, get loaded() { let i = 0; while (i < N && blobs[i]) i++; return i < N ? (VF[Math.max(0, i - 1)] - 16) / 168 : stood ? 1 : .95; },
    index(p) { const t = 16 + 168 * p; let i = t < 80 ? (t - 16) / 2 : t < 152 ? t - 48 : 104 + (t - 152) / 2; return Math.min(N - 1, i); },
    gl, quad,
    size(w, h) { gl.useProgram(P); canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(u('px'), w, h); },
    // pf: puffs in ems; x, y, size: place and letter size in canvas pixels
    cloud(pf, x, y, size) {
      gl.useProgram(P);
      const m = .28, data = pf.data.slice(); for (let i = 0; i < data.length; i += 8) { data[i] += m; data[i + 1] += m; data[i + 2] += m; data[i + 3] += m; }
      const w = pf.w + 2 * m, h = pf.h + 2 * m, k = Math.min(1, Math.max(.62, 60 / size), 1100 / (w * size)), tw = Math.round(w * size * k), th = Math.round(h * size * k); cl = { w, h, tw, th, n: data.length / 8 };
      gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const lk = Math.min(1, Math.max(.58, 80 / size)), lw = Math.round(w * size * lk), lh = Math.round(h * size * lk);
      Object.assign(cl, { lw, lh, em: size / canvas.height, lo: Math.log2(th / h / 81), ts: [(x - m * size) / canvas.width, (y - m * size) / canvas.height, w * size / canvas.width, h * size / canvas.height] }); wait = 9;
      gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, tex.hgt); gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, tw, th, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tex.txt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [f, t] of [[fb, tex.hgt], [fl, tex.txt]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.uniform4f(u('ts'), ...cl.ts);
    },
    draw(s) {
      gl.useProgram(P); gl.bindVertexArray(quad);
      const mix = frames(s.f, s.dir);
      // the cloud moves slowly: it is redrawn every other refresh, and not together with a new picture
      if (cl && ++wait > 1 && (!fresh || wait > 3)) { puffPass(s.grow, s.time); light(s); wait = 0; }
      gl.uniform1f(u('mixF'), mix);
      for (const k of ['still', 'heat', 'fire', 'alt', 'puff', 'time', 'sway']) gl.uniform1f(u(k), s[k]);
      gl.uniform2f(u('flame'), s.fx, s.fy); gl.uniform4f(u('box'), ...s.box); gl.uniform4f(u('ext'), ...s.ext);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
