// The field at dawn with ten balloons, one camera move from the grass to straight above. Everything is photographs:
// the horizon is one picture, the ground another one laid flat, a balloon is a turned body with its photo from the side and its photo from above.
import { billows } from './cloud.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const HUE = `vec3 hue(vec3 c,float a){float s=sin(a),k=cos(a);vec3 n=vec3(.57735);return max(vec3(0.),c*k+cross(n,c)*s+n*dot(n,c)*(1.-k));}`;
const VS = `#version 300 es
layout(location=0) in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const BG = `#version 300 es
precision highp float;out vec4 o;
uniform sampler2D sky,grs,noi;uniform vec2 px,mid;uniform vec3 eye;uniform float foc,pit,day,hor;uniform float ref,big;uniform vec2 org;uniform vec4 pic;   // mid: where the camera looks on screen; pic: horizon picture x, width, height; hor: its horizon
uniform vec4 lit[3];uniform vec3 halo[3];uniform vec4 spot[10];
void main(){
  vec2 q=vec2(gl_FragCoord.x,px.y-gl_FragCoord.y);float s=sin(pit),c=cos(pit);
  vec3 r=vec3((q.x-mid.x)/foc,0.,1.);float v=-(q.y-mid.y)/foc;r=vec3(r.x,v*c-s,v*s+c);
  float hy=mid.y-tan(min(pit,1.45))*foc,dn=(q.y-hy)/px.y;           // the horizon on screen
  vec2 t=vec2((q.x-pic.x)/pic.y,hor+(q.y-hy)/pic.z);t.y=t.y<0.?-t.y*.2:t.y;
  vec3 far=textureLod(sky,clamp(t,.001,.999),0.).rgb,col=far;
  if(r.y<-.0005){
    vec3 g=eye+r*(-eye.y/r.y);float d=length(g-eye);vec2 w=g.xz;
    float low=smoothstep(.06,.42,pit),n2=texture(noi,w*.017+.3).b;vec2 gv=w-org;
    vec3 tx=low>0.?texture(grs,gv/vec2(big,-big*.5625)+.5).rgb:vec3(0.);float l=dot(tx,vec3(.3,.55,.15));
    vec3 night=mix(vec3(l),tx,.55)*vec3(.27,.31,.40)*(.62+.8*n2),dawn=tx*vec3(.90,.83,.76);
    // the lower half of the picture is thrown on the ground from where it was taken, so it slides under the balloons as it should
    float z=max(.05,g.z);vec2 tp=vec2(.5+foc*g.x/z/pic.y,hor+foc*ref/z/pic.z);tp.x=abs(mod(tp.x+1.,2.)-1.);tp.y=min(tp.y,.998);
    vec3 own=textureGrad(sky,tp,vec2(1./pic.y,0.),vec2(0.,1./pic.z)).rgb;
    tx=mix(own*2.2,tx,low);col=mix(own,mix(night,dawn,day),low);
    float dark=1.,fl=0.;for(int i=0;i<10;i++){vec2 e=(w-spot[i].xy)/vec2(spot[i].z,.20);dark*=1.-.62*exp(-dot(e,e)*2.2)*spot[i].w;}col*=dark;
    for(int i=0;i<3;i++){vec2 e=w-lit[i].xy;float m=lit[i].z/(1.+dot(e,e)*1.9);col+=tx*vec3(1.,.50,.19)*m*(.72*(1.-day)+.1);}
  }
  for(int i=0;i<3;i++)if(lit[i].z>.01){float d=length(q-halo[i].xy)/max(1.,halo[i].z);col+=vec3(1.,.47,.17)*lit[i].z*(.17*exp(-d*d*.8)+.05*exp(-d*.9))*(1.-day);}
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(col,1.);}`;
// a turned body: angle and row; the wind bends it, the basket stays on the grass
const BV = `#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;   // a: sin, cos, radius, height; b: slope of the profile, middle, picture row
uniform vec2 px,mid;uniform vec3 eye,at;uniform float foc,pit,lean;out vec2 uv,cr;out vec3 nor,see;
void main(){vec3 p=vec3(a.x*a.z+b.y,a.w,-a.y*a.z);cr=vec2(a.x,a.y)*a.z*2.;uv=vec2(.5+(p.x)*1.0,b.z);nor=normalize(vec3(a.x,b.x,-a.y));
  float h=max(0.,p.y-.16);p.x+=lean*(h*.55+h*h*.45);p+=at;vec3 r=p-eye;see=-r;float s=sin(pit),c=cos(pit),d=-r.y*s+r.z*c,u=r.y*c+r.z*s;
  gl_Position=vec4(2.*foc/px.x*r.x+(2.*mid.x/px.x-1.)*d,2.*foc/px.y*u+(1.-2.*mid.y/px.y)*d,0.,d);}`;
const BF = `#version 300 es
precision highp float;in vec2 uv,cr;in vec3 nor,see;out vec4 o;uniform sampler2D cold,warm,crn;uniform float heat,turn,fade,day,pit,dist;
${HUE}
void main(){vec3 n=normalize(nor);if(dot(n,see)<0.)discard;
  vec4 c=texture(cold,uv),w=texture(warm,uv);c.rgb/=max(c.a,.004);w.rgb/=max(w.a,.004);float al=max(c.a,w.a*heat);
  vec3 k=c.rgb*mix(1.15,2.1,day);k=mix(k,vec3(.10,.15,.24),dist);vec3 col=mix(k,w.rgb*1.12,heat);
  vec4 t=texture(crn,cr*.489+.5);float up=smoothstep(.12,.72,n.y)*smoothstep(.12,.55,pit);
  vec3 top=t.rgb/max(t.a,.01)*mix(vec3(.30,.36,.50),vec3(.96,.93,.90),day);top+=top*vec3(1.1,.62,.3)*heat*(1.-day)*1.5;
  col=mix(col,top,up);al=mix(al,1.,up);if(uv.y<.80){col=hue(col,turn);float l=dot(col,vec3(.3,.55,.15)),h=heat*(1.-up);col=mix(col,vec3(l),.10+.12*h);col=mix(col,l*vec3(1.75,1.0,.42)+.03,h*.42);}
  float rim=smoothstep(.0,.22,dot(n,normalize(see)));al*=mix(1.,rim,step(uv.y,.80)*.85*(1.-smoothstep(.0,.3,pit)*.4));
  al*=fade;o=vec4(col*al,al);}`;
const LV = `#version 300 es
layout(location=0) in vec2 p;uniform vec2 px,mid;uniform vec3 eye,at;uniform vec2 dim;uniform float foc,pit;out vec2 uv;
void main(){uv=p*.5+.5;vec3 r=at+vec3(p.x*abs(dim.x)*.5,uv.y*dim.y-.02,0.)-eye;if(dim.x<0.)uv.x=1.-uv.x;uv.y=1.-uv.y;float s=sin(pit),c=cos(pit),d=-r.y*s+r.z*c,u=r.y*c+r.z*s;
  gl_Position=vec4(2.*foc/px.x*r.x+(2.*mid.x/px.x-1.)*d,2.*foc/px.y*u+(1.-2.*mid.y/px.y)*d,0.,d);}`;
const LF = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D lie;uniform float turn,fade,dist,heat;
${HUE}
void main(){vec4 c=texture(lie,uv);vec3 k=c.rgb/max(c.a,.01);k=mix(k*1.25,vec3(.10,.15,.24),dist)*(1.+heat*.9);if(uv.x<.80)k=hue(k,turn);float a=c.a*fade;o=vec4(k*a,a);}`;
export const TURNS = [0, 2.2, -.55, 3.5, .62, 4.3, -1.1, 1.5, 2.9, 5.0];

export async function createField(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const L = {}; return { p, u: (n) => L[n] ??= gl.getUniformLocation(p, n) }; };
  const load = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(f)); i.src = f; });
  const names = ['dawn', 'grass', 'stand-cold', 'stand-lit', 'lying', 'crown'], pics = await Promise.all(names.map((n) => load(`img/${n}.webp`)));
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (unit, img, wrap) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); if (img.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, img.N, img.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, img.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); };
  const E = gl.CLAMP_TO_EDGE; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  tex(0, pics[0], E); tex(1, pics[1], gl.MIRRORED_REPEAT); tex(2, pics[2], E); tex(3, pics[3], E); tex(4, pics[4], E); tex(8, pics[5], E); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); tex(7, billows(), gl.REPEAT);
  const G = prog(VS, BG), B = prog(BV, BF), L = prog(LV, LF);
  for (const [P, m] of [[G, { sky: 0, grs: 1, noi: 7 }], [B, { cold: 2, warm: 3, crn: 8 }], [L, { lie: 4 }]]) { gl.useProgram(P.p); for (const k in m) gl.uniform1i(P.u(k), m[k]); }
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const sq = gl.createVertexArray(); gl.bindVertexArray(sq); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // the outline of the photographed balloon, row by row, is the profile of the body; one unit is the width of its picture
  const cw = pics[2].naturalWidth, ch = pics[2].naturalHeight, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(pics[2], 0, 0); const A = g.getImageData(0, 0, cw, ch).data, rows = []; let top = -1, foot = 0;
  for (let y = 0; y < ch; y++) { let a = -1, b = 0; for (let x = 0; x < cw; x++) if (A[(y * cw + x) * 4 + 3] > 110) { if (a < 0) a = x; b = x; } if (a >= 0) { if (top < 0) top = y; foot = y; rows[y] = [a, b + 1]; } }
  const M = 64, N = 40, prof = []; for (let i = 0; i <= M; i++) { const e = i / M, y = foot - (foot - top) * (e < .22 ? e : .22 + .78 * Math.sin((e - .22) / .78 * Math.PI / 2)), r = rows[Math.round(y)] || rows[foot], last = i === M; prof.push([last ? .0005 : (r[1] - r[0]) / 2 / cw, (foot - y) / cw, (r[0] + r[1]) / 2 / cw - .5, (y + .5) / ch]); }
  for (let n = 0; n < 6; n++) { const o = prof.map((q) => q[2]); for (let i = 14; i < M; i++) prof[i][2] = (o[i - 1] + o[i] * 2 + o[i + 1]) / 4; prof[M][2] = prof[M - 1][2]; }   // a calm axis, or the seams on top zigzag
  const vx = []; for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) for (const [k, l] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const p = prof[i + k], th = (j + l) / N * Math.PI * 2, a = prof[Math.max(0, i + k - 1)], b = prof[Math.min(M, i + k + 1)], sl = i + k === M ? 40 : clamp((a[0] - b[0]) / Math.max(.0004, b[1] - a[1]), -3, 40); vx.push(Math.sin(th), Math.cos(th), p[0], p[1], sl, p[2], p[3], 0); }
  const body = gl.createVertexArray(), count = vx.length / 8; gl.bindVertexArray(body); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vx), gl.STATIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); } gl.bindVertexArray(quad);
  const tall = (foot - top) / cw, asp = pics[0].naturalWidth / pics[0].naturalHeight;
  const cam = (P, s, D) => { gl.useProgram(P.p); gl.uniform2f(P.u('px'), canvas.width, canvas.height); gl.uniform2f(P.u('mid'), s.mid[0] * D, s.mid[1] * D); gl.uniform3f(P.u('eye'), ...s.eye); gl.uniform1f(P.u('foc'), s.foc * D); gl.uniform1f(P.u('pit'), s.pit); };
  // a place in the field to css pixels
  const project = (s, x, y, z) => { const a = Math.sin(s.pit), b = Math.cos(s.pit), X = x - s.eye[0], Y = y - s.eye[1], Z = z - s.eye[2], d = -Y * a + Z * b; return [s.mid[0] + s.foc * X / d, s.mid[1] - s.foc * (Y * b + Z * a) / d, s.foc / d, d]; };
  return {
    gl, quad, prog, tall, project, HORIZON: .402,
    size(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    // s: mid, eye, foc, pit, day, W, H; list: x, z, lean, heat, turn, fade, down (lying, -1 or 1)
    draw(s, list, D) {
      gl.disable(gl.BLEND); cam(G, s, D); gl.bindVertexArray(quad); const w = Math.max(s.W * 1.08, s.hor * s.H / .402 * 1.03 * asp) * D, x = (s.W * D - w) / 2 - s.eye[0] * s.foc * D * .012; gl.uniform4f(G.u('pic'), x, w, w / asp, 0); gl.uniform1f(G.u('ref'), s.ref); gl.uniform1f(G.u('big'), s.big); gl.uniform2f(G.u('org'), ...s.org); gl.uniform1f(G.u('hor'), this.HORIZON); gl.uniform1f(G.u('day'), s.day);
      const hot = list.filter((b) => b.heat > .01).sort((a, b) => b.heat - a.heat).slice(0, 3), li = [], ha = []; for (let i = 0; i < 3; i++) { const b = hot[i]; if (!b) { li.push(0, 0, 0, 0); ha.push(0, 0, 1); continue; } const p = project(s, b.x + (b.down ? 0 : b.lean * .5), b.down ? .1 : .8, b.z); li.push(b.x, b.z - .15, b.heat * b.fade * (b.down ? .12 : 1), 0); ha.push(p[0] * D, (s.H - 0) * 0 + p[1] * D, Math.max(1, p[2] * .62 * D)); }
      gl.uniform4fv(G.u('lit'), li); gl.uniform3fv(G.u('halo'), ha); gl.uniform4fv(G.u('spot'), list.flatMap((b) => [b.x, b.z, b.down ? .8 : .30, b.fade])); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const b of [...list].sort((a, c) => c.z - a.z)) {
        if (b.fade < .004) continue; const P = b.down ? L : B; cam(P, s, D); gl.uniform3f(P.u('at'), b.x, b.y || 0, b.z); gl.uniform1f(P.u('turn'), b.turn); gl.uniform1f(P.u('fade'), b.fade); gl.uniform1f(P.u('heat'), b.heat); gl.uniform1f(P.u('dist'), clamp((b.z - s.eye[2] - 5) * .045, 0, .3) * (1 - b.heat) * (1 - s.day));
        if (b.down) { gl.bindVertexArray(sq); gl.uniform2f(P.u('dim'), 1.62 * b.down, 1.62 * pics[4].naturalHeight / pics[4].naturalWidth); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        else { gl.bindVertexArray(body); gl.uniform1f(P.u('lean'), b.lean); gl.uniform1f(P.u('day'), s.day); gl.drawArrays(gl.TRIANGLES, 0, count); }
      }
      gl.bindVertexArray(quad); gl.disable(gl.BLEND);
    }
  };
}
export { clamp, smooth, mix };
