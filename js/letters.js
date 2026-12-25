// A headline made of cloud, on its own: puffs drawn as a height map, then lit. The first screen has the same thing built into view.js.
import { billows } from './cloud.js';
const VS = `#version 300 es
layout(location=0) in vec2 p;out vec2 q0;void main(){q0=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const PUT = `#version 300 es
precision highp float;in vec2 q0;out vec4 o;uniform sampler2D txt;uniform vec4 ts;uniform float fade;void main(){vec2 t=(q0-ts.xy)/ts.zw;if(min(t.x,t.y)<0.||max(t.x,t.y)>1.)discard;o=texture(txt,vec2(t.x,1.-t.y))*fade;}`;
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


// units: free texture units for the height map, the lit text and the noise
export function createLetters(gl, quad, prog, units) {
  const [HG, TX, NO] = units, Q = prog(CV, CF), L = prog(VS, LF), P = prog(VS, PUT), half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const tex = (unit, min, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  const no = billows(); tex(NO, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, no.N, no.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, no.data); gl.generateMipmap(gl.TEXTURE_2D);
  const hgt = tex(HG, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE), txt = tex(TX, gl.LINEAR, gl.CLAMP_TO_EDGE), fb = gl.createFramebuffer(), fl = gl.createFramebuffer();
  gl.useProgram(L.p); gl.uniform1i(L.u('hgt'), HG); gl.uniform1i(L.u('noi'), NO); gl.useProgram(P.p); gl.uniform1i(P.u('txt'), TX);
  const va = gl.createVertexArray(), cb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, cb); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(quad);
  let cl = null, wait = 9;
  return {
    place(pf, x, y, size) {   // canvas pixels
      const W = gl.canvas.width, H = gl.canvas.height, m = .28, data = pf.data.slice(); for (let i = 0; i < data.length; i += 8) { data[i] += m; data[i + 1] += m; data[i + 2] += m; data[i + 3] += m; }
      const w = pf.w + 2 * m, h = pf.h + 2 * m, k = Math.min(1, Math.max(.62, 60 / size), 1100 / (w * size)), tw = Math.round(w * size * k), th = Math.round(h * size * k), lk = Math.min(1, Math.max(.58, 80 / size)), lw = Math.round(w * size * lk), lh = Math.round(h * size * lk);
      cl = { w, h, tw, th, lw, lh, n: data.length / 8, em: size / H, lo: Math.log2(th / h / 81), ts: [(x - m * size) / W, (y - m * size) / H, w * size / W, h * size / H] }; wait = 9;
      gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.activeTexture(gl.TEXTURE0 + HG); gl.bindTexture(gl.TEXTURE_2D, hgt); gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, tw, th, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0 + TX); gl.bindTexture(gl.TEXTURE_2D, txt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [f, t] of [[fb, hgt], [fl, txt]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    // s: grow and puff 0..1, time, heat, flame place on screen 0..1
    draw(s, fade) {
      if (!cl) return; const W = gl.canvas.width, H = gl.canvas.height;
      if (++wait > 1) {
        wait = 0; gl.useProgram(Q.p); gl.bindVertexArray(va); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, cl.tw, cl.th); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
        gl.uniform2f(Q.u('dim'), cl.w, cl.h); gl.uniform1f(Q.u('grow'), s.grow); gl.uniform1f(Q.u('time'), s.time); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cl.n); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.activeTexture(gl.TEXTURE0 + HG); gl.generateMipmap(gl.TEXTURE_2D);
        const a = W / H / 1.7778; gl.useProgram(L.p); gl.bindVertexArray(quad); gl.bindFramebuffer(gl.FRAMEBUFFER, fl); gl.viewport(0, 0, cl.lw, cl.lh); gl.uniform4f(L.u('ts'), ...cl.ts); gl.uniform4f(L.u('box'), 0, 0, a, 1); gl.uniform2f(L.u('px'), W, H); gl.uniform2f(L.u('flame'), s.fx * a, s.fy); gl.uniform1f(L.u('em'), cl.em); gl.uniform1f(L.u('lo'), cl.lo); gl.uniform1f(L.u('puff'), s.puff); gl.uniform1f(L.u('time'), s.time); gl.uniform1f(L.u('fire'), 1); gl.uniform1f(L.u('heat'), s.heat);
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      }
      gl.useProgram(P.p); gl.bindVertexArray(quad); gl.uniform4f(P.u('ts'), ...cl.ts); gl.uniform1f(P.u('fade'), fade); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    }
  };
}
