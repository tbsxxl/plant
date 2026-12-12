/* Impasto-Skizzenbuch – dasselbe Farbrelief wie paint() in engine.js, aber auf der Grafikkarte (WebGL2).
   Idee aus der Impasto-Engine von Lemo-Opuscar (github.com/lemomo-ai/lemo-opuscar, MIT): Farbe und Pastenhöhe
   in zwei Float-Puffer malen, jeder Strich ein Zeichenaufruf, danach ein Licht-Durchgang über die Höhenkarte.
   Die Formeln sind 1:1 aus paint() übernommen, damit das Bild gleich aussieht. Ohne WebGL2 + Float-Blending
   (oder bei Fehlern) gibt paintGL() null zurück und paint() rechnet wie bisher auf dem Prozessor. */
'use strict';
const RGL = (() => {
  let gl = null, cv = null, failed = false, P = {}, fb = null, fbB = null, tH = null, tC = null, tBH = null, tBC = null, tP = null, size = [0, 0], baseKey = '';
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
  const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes;
float gs(float v){ return exp(-v*v); }
vec2 px(){ return vec2(gl_FragCoord.x - .5, uRes.y - gl_FragCoord.y - .5); }   /* Pixel wie in paint(): (0,0) oben links */
`;
  /* 1 · Grundbahnen (dome, Kanten, Rillen) – identisch zur Schleife in paint() */
  const FS_BANDS = HEAD + `
layout(location=0) out vec4 oH; layout(location=1) out vec4 oC;
uniform int uN, uRill; uniform float uK, uOx, uOy, uW1, uW2, uEdge, uWob;
uniform float uX0[80], uX1[80], uDome[80]; uniform vec3 uCol[80], uFr[80], uAm[80]; uniform vec4 uPh[80];
void main(){ vec2 p = px(); float yc = (p.y + uOy)/uK, off = (sin(yc*.21+uW1)*.35 + sin(yc*.07+uW2)*.6)*uWob, xc = (p.x + uOx)/uK + off;
  int bi = 0; for (int i = 0; i < 80; i++) { if (i >= uN - 1) break; if (xc > uX1[bi]) bi++; else break; }
  float x0 = uX0[bi], x1 = uX1[bi], lx = xc - x0, u = lx/(x1 - x0); vec3 fr = uFr[bi], am = uAm[bi]; vec4 ph = uPh[bi];
  float hc = .3 + uDome[bi]*sin(3.14159265358979*min(1., max(0., u))) + uEdge*gs((1.-u)/.1);
  if (uRill == 1) hc += .013*sin(xc*15.7 + sin(yc*.9+ph.w)*1.6) + .006*sin(xc*39. + ph.z + yc*.15);
  hc += am.x*sin(lx*fr.x*6.283+ph.x+yc*.05) + am.y*sin(lx*fr.y*6.283+ph.y) + am.z*sin(lx*fr.z*6.283+ph.z+sin(yc*.8)*.5) + .03*sin(yc*1.7+ph.w);
  float v = 1. + (u-.5)*.03; oH = vec4(hc*uK, 0., 0., 1.); oC = vec4(uCol[bi]*v, 1.); }`;
  /* 2 · ein Spachtelstrich: nächstes Segment suchen, dann Wulst (uPass 0, additiv) oder Paste (uPass 1, überdecken) */
  const FS_STROKE = HEAD + `
layout(location=0) out vec4 oH; layout(location=1) out vec4 oC;
uniform sampler2D uP; uniform int uNP, uPass, uBase, uZG, uCapCut; uniform float uK, uHW, uRim, uPad, uL, uT, uT0, uAm, uFar, uP1, uP2, uP3; uniform vec3 uC;
void main(){ vec2 q = px(); float x = q.x, y = q.y; float best = 1e9, sA = 0., side = 1.; bool cap = false;
  vec4 A = texelFetch(uP, ivec2(0, 0), 0);
  for (int j = 0; j < 4096; j++) { if (j >= uNP - 1) break; vec4 B = texelFetch(uP, ivec2(j+1, 0), 0);
    vec2 a = A.xy, b = B.xy; A = B;
    if (x < floor(min(a.x,b.x)-uPad) || x > ceil(max(a.x,b.x)+uPad) || y < floor(min(a.y,b.y)-uPad) || y > ceil(max(a.y,b.y)+uPad)) continue;
    float dx = b.x-a.x, dy = b.y-a.y, l2 = dx*dx + dy*dy; if (l2 == 0.) l2 = 1e-6; float sl = sqrt(l2);
    float t = ((x-a.x)*dx + (y-a.y)*dy)/l2; bool cp = (j == 0 && t < 0.) || (j == uNP-2 && t > 1.); t = clamp(t, 0., 1.);
    float ex = x-a.x-t*dx, ey = y-a.y-t*dy, dd = sqrt(ex*ex + ey*ey);
    if (dd < best) { best = dd; sA = texelFetch(uP, ivec2(j, 0), 0).z + t*sl; cap = cp; side = (dx*(y-a.y) - dy*(x-a.x)) >= 0. ? 1. : -1.; } }
  float dd = best, s = sA; if (dd > uFar) discard;
  float hwL = uHW + uAm*(.09*sin(s/uK*1.1+uP1) + .06*sin(s/uK*2.9+uP2) + .035*sin(s/uK*7.3+uP3) + .02*sin(s/uK*17.+uP1));
  if (dd > hwL + uRim) discard;
  if (cap && uCapCut == 1) discard;
  if (uPass == 0) { if (dd <= hwL || uRim <= 0.) discard; oH = vec4(.75*uT0*gs((dd-hwL-uRim*.32)/(uRim*.4)), 0., 0., 0.); oC = vec4(0.); return; }
  if (dd > hwL + 1.) discard;
  float a = min(1., max(0., hwL-dd+.5)), u = side*min(1., dd/hwL), sn = s/uL; bool zb = uZG == 1 && uBase == 1;
  float core = zb ? .75 + .25*pow(max(0., 1.-u*u), .5) : pow(max(0., 1.-u*u), .3), ridge = (zb ? .18 : .5)*gs((abs(u)-.86)/(zb ? .12 : .07));
  float along = .55 + .45*min(1., sn*4.), lip = .7*gs((uL-s)/(uHW*.9)), uc = u*uHW/uK;
  float stri = .05*sin(u*9.+uP1) + .022*sin(u*19.+uP2) + .03*sin(s/uK*.7+uP3) + (zb ? .022*sin(uc*38.+uP1+.4*sin(s/uK*.9)) + .014*sin(uc*15.+uP2) - .04*sin(u*9.+uP1) : 0.);
  float sh = uT*(along*(core+ridge) + lip*core + stri), v = .975 + .025*sin(u*9.+uP2);
  oH = vec4((.3*uK + sh)*a, 0., 0., (zb ? 1. : .9)*a); oC = vec4(uC*v*a, a); }`;
  /* 3 · dicker Pastenrand an den Leinwandkanten (Zug-Textur) */
  const FS_EDGE = HEAD + `
layout(location=0) out vec4 oH; layout(location=1) out vec4 oC;
uniform float uK, uOx, uOy, uFW, uFH, uRb, uQ1, uQ2;
void main(){ vec2 p = px(); float gx = p.x + uOx, gy = p.y + uOy, e = min(min(gx, gy), min(uFW-1.-gx, uFH-1.-gy)); if (e >= uRb) discard;
  float t = 1. - e/uRb, along = (gx + gy)/uK, j = .7 + .22*sin(along*.45+uQ1) + .12*sin(along*1.3+uQ2);
  oH = vec4(uK*.7*t*t*j, 0., 0., 0.); oC = vec4(0.); }`;
  /* 4 · Licht: Normale aus der Höhenkarte, Streiflicht von links oben, Glanz, Schatten hinter hohen Graten */
  const FS_LIGHT = HEAD + `
out vec4 o; uniform sampler2D uH, uC; uniform float uRef; uniform int uFlat;
float H(int x, int y){ return texelFetch(uH, ivec2(x, int(uRes.y) - 1 - y), 0).r; }
void main(){ vec2 p = px(); int x = int(p.x), y = int(p.y), W = int(uRes.x), Hh = int(uRes.y);
  float h0 = H(x, y), dx = (H(min(W-1, x+1), y) - H(max(0, x-1), y))*.45, dy = (H(x, min(Hh-1, y+1)) - H(x, max(0, y-1)))*.45;
  float nl = sqrt(dx*dx + dy*dy + 1.), nx = -dx/nl, ny = -dy/nl, nz = 1./nl;
  vec3 L = normalize(vec3(-.5, -.62, .6)), Hv = vec3(L.xy, L.z + 1.); float hl = length(Hv);
  float diff = max(0., nx*L.x + ny*L.y + nz*L.z), sp = pow(max(0., (nx*Hv.x + ny*Hv.y + nz*Hv.z)/hl), 48.)*.5;
  float occ = 0.; ivec2 S[5] = ivec2[5](ivec2(1,2), ivec2(3,4), ivec2(5,6), ivec2(7,9), ivec2(9,11)); float SS[5] = float[5](2., 5., 8., 11., 14.);
  for (int i = 0; i < 5; i++) { int xs = x - S[i].x, ys = y - S[i].y; if (xs < 0 || ys < 0) break; float dh = H(xs, ys) - h0 - SS[i]*.55; if (dh > occ) occ = dh; }
  float lit = (.5 + .6*diff)*(1. - min(.3, occ/uRef*.3)); vec3 c = texelFetch(uC, ivec2(x, Hh - 1 - y), 0).rgb;
  if (uFlat == 1) { lit = 1.; sp = 0.; }
  o = vec4(clamp(c*lit + sp*255., 0., 255.)/255., 1.); }`;

  function prog(fs) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }
  function init() {
    if (gl || failed) return !!gl;
    try {
      cv = document.createElement('canvas');
      gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false, premultipliedAlpha: false });
      if (!gl || !gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('EXT_float_blend')) throw new Error('kein Float-Blending');
      /* reines Software-WebGL (keine echte Grafikkarte) ist langsamer als der Prozessor-Weg mit Zwischenspeicher */
      const ri = gl.getExtension('WEBGL_debug_renderer_info'), rn = ri ? String(gl.getParameter(ri.UNMASKED_RENDERER_WEBGL)) : '';
      if (/swiftshader|llvmpipe|software|basic render/i.test(rn) && !/[?&]gl=soft/.test(location.search)) throw new Error('nur Software-Rendering (' + rn + ')');
      P.bands = prog(FS_BANDS); P.stroke = prog(FS_STROKE); P.edge = prog(FS_EDGE); P.light = prog(FS_LIGHT);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tP = gl.createTexture(); fb = gl.createFramebuffer(); fbB = gl.createFramebuffer();
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; failed = true; });
      return true;
    } catch (e) { console.warn('Relief auf der Grafikkarte nicht möglich – rechne auf dem Prozessor.', e.message); gl = null; failed = true; return false; }
  }
  const tex = (W, H) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  function targets(W, H) {
    if (size[0] === W && size[1] === H) return;
    if (tH) [tH, tC, tBH, tBC].forEach(t => gl.deleteTexture(t));
    tH = tex(W, H); tC = tex(W, H); tBH = tex(W, H); tBC = tex(W, H); size = [W, H]; baseKey = '';
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tBH, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tBC, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tH, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tC, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer unvollständig');
  }

  /* Grundschicht (Bahnen + Schwünge) sichern / zurückholen – wie BASE in engine.js */
  function copy(from, to, W, H) {
    for (const i of [0, 1]) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.drawBuffers(i ? [gl.NONE, gl.COLOR_ATTACHMENT1] : [gl.COLOR_ATTACHMENT0, gl.NONE]);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  }
  /* d, M, excl, vp wie paint(). Ergebnis: Canvas (mit .hmap bei paint.keepH) oder null */
  function paintGL(d, M, excl, vp) {
    if (!init()) return null;
    const k = M / d.w, FW = Math.max(2, Math.round(M)), FH = Math.max(2, Math.round(d.h * k)), ox = vp ? vp[0] : 0, oy = vp ? vp[1] : 0, W = vp ? vp[2] : FW, H = vp ? vp[3] : FH;
    const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE); if (W > mx || H > mx || W < 1 || H < 1) return null;
    try {
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      targets(W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
      const bKey = [d.bg, d.seed, d.tex, d.w, d.h, M, vp ? vp.join() : ''].join('|'), bHit = baseKey === bKey; let u;
      if (bHit) copy(fbB, fb, W, H); else {
      /* Grundbahnen: gleiche Zufallsfolge wie paint() */
      const r = rng(d.seed), bands = [], RI = d.tex === 'rillen' || d.tex === 'schwung' || d.tex === 'zug'; let x0 = -2;
      while (x0 < d.w + 3) { const bw = RI ? 6 + r()*8 : 2.6 + r()*3.6; bands.push({x0, x1:x0+bw, col:mix(d.bg,(r()-.5)*(RI ? .05 : .1)), fr:[.35+r()*.5,1.1+r()*1.2,2.6+r()*1.6], am:RI ? [.012+r()*.01,.006+r()*.006,.003] : [.05+r()*.05,.02+r()*.02,.008+r()*.008], ph:[r()*6,r()*6,r()*6,r()*6], dome:RI ? .03+r()*.05 : .12+r()*.22}); x0 += bw; }
      if (bands.length > 80) return null;
      const w1 = r()*6, w2 = r()*6;
      u = P.bands.u; gl.useProgram(P.bands.p);
      gl.uniform2f(u.uRes, W, H); gl.uniform1i(u.uN, bands.length); gl.uniform1i(u.uRill, d.tex === 'rillen' ? 1 : 0);
      gl.uniform1f(u.uK, k); gl.uniform1f(u.uOx, ox); gl.uniform1f(u.uOy, oy); gl.uniform1f(u.uW1, w1); gl.uniform1f(u.uW2, w2); gl.uniform1f(u.uEdge, RI ? .17 : .09); gl.uniform1f(u.uWob, RI ? .35 : 1);
      const f1 = f => new Float32Array(bands.flatMap(f));
      gl.uniform1fv(u.uX0, f1(b => [b.x0])); gl.uniform1fv(u.uX1, f1(b => [b.x1])); gl.uniform1fv(u.uDome, f1(b => [b.dome]));
      gl.uniform3fv(u.uCol, f1(b => b.col)); gl.uniform3fv(u.uFr, f1(b => b.fr)); gl.uniform3fv(u.uAm, f1(b => b.am)); gl.uniform4fv(u.uPh, f1(b => b.ph));
      gl.drawArrays(gl.TRIANGLES, 0, 3); }
      /* Striche: erst die Grundschwünge, dann die eigenen */
      const SQ = d.tex === 'schwung', ZG = d.tex === 'zug';
      u = P.stroke.u; gl.useProgram(P.stroke.p); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uK, k); gl.uniform1i(u.uZG, ZG ? 1 : 0); gl.uniform1i(u.uP, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tP);
      gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST);
      const stroke = (st, base) => { if (st.pts.length < 2) return;
        const Pp = st.pts.map(p => [p[0]*k - ox, p[1]*k - oy]), hw = st.w*k/2, rim = base ? 0 : Math.max(3, (.35 + st.w*.05)*k), pad = hw*1.25 + rim + 2, cum = [0];
        for (let j = 1; j < Pp.length; j++) cum.push(cum[j-1] + Math.hypot(Pp[j][0]-Pp[j-1][0], Pp[j][1]-Pp[j-1][1]));
        const L = cum[cum.length-1] || 1; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; Pp.forEach(p => { bx0 = Math.min(bx0,p[0]); by0 = Math.min(by0,p[1]); bx1 = Math.max(bx1,p[0]); by1 = Math.max(by1,p[1]); });
        bx0 = Math.max(0, Math.floor(bx0-pad)); by0 = Math.max(0, Math.floor(by0-pad)); bx1 = Math.min(W-1, Math.ceil(bx1+pad)); by1 = Math.min(H-1, Math.ceil(by1+pad)); if (bx1 < bx0 || by1 < by0) return;
        const rr = rng(st.seed || 7), p1 = rr()*6, p2 = rr()*6, p3 = rr()*6, T = (base ? (ZG ? .2 : .32) : .42)*k*Math.sqrt(st.w/4), c = rgb(st.color);
        const am = Math.min(hw, .9*k)*(ZG && base ? .3 : 1), far = hw + am*.205 + rim;
        const buf = new Float32Array(Pp.length*4); Pp.forEach((p, j) => { buf[j*4] = p[0]; buf[j*4+1] = p[1]; buf[j*4+2] = cum[j]; });
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, Pp.length, 1, 0, gl.RGBA, gl.FLOAT, buf);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.uniform1i(u.uNP, Pp.length); gl.uniform1i(u.uBase, base ? 1 : 0); gl.uniform1i(u.uCapCut, (base || (SQ && L > 3*hw)) ? 1 : 0);
        gl.uniform1f(u.uHW, hw); gl.uniform1f(u.uRim, rim); gl.uniform1f(u.uPad, pad); gl.uniform1f(u.uL, L); gl.uniform1f(u.uT, T); gl.uniform1f(u.uT0, T);
        gl.uniform1f(u.uAm, am); gl.uniform1f(u.uFar, far); gl.uniform1f(u.uP1, p1); gl.uniform1f(u.uP2, p2); gl.uniform1f(u.uP3, p3); gl.uniform3f(u.uC, c[0], c[1], c[2]);
        gl.scissor(bx0, H - 1 - by1, bx1 - bx0 + 1, by1 - by0 + 1);
        if (rim > 0) { gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(u.uPass, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.uPass, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (!bHit) { swathes(d).forEach(st => stroke(st, true)); gl.disable(gl.SCISSOR_TEST); copy(fb, fbB, W, H); baseKey = bKey; gl.enable(gl.SCISSOR_TEST); }
      d.items.forEach((st, si) => { if (st.k === 's' && si !== excl) stroke(st, false); });
      gl.disable(gl.SCISSOR_TEST);
      if (ZG) { const rr2 = rng((d.seed|0) + 99), q1 = rr2()*6, q2 = rr2()*6; u = P.edge.u; gl.useProgram(P.edge.p); gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uK, k); gl.uniform1f(u.uOx, ox); gl.uniform1f(u.uOy, oy); gl.uniform1f(u.uFW, FW); gl.uniform1f(u.uFH, FH); gl.uniform1f(u.uRb, 1.6*k); gl.uniform1f(u.uQ1, q1); gl.uniform1f(u.uQ2, q2);
        gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.disable(gl.BLEND);
      let hmap = null;
      if (paint.keepH) { const raw = new Float32Array(W*H*4); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, raw);
        hmap = new Float32Array(W*H); for (let y = 0; y < H; y++) { const src = (H - 1 - y)*W*4, dst = y*W; for (let x = 0; x < W; x++) hmap[dst + x] = raw[src + x*4]; } }
      /* Licht auf die sichtbare Leinwand */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); u = P.light.u; gl.useProgram(P.light.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tH); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tC);
      gl.uniform1i(u.uH, 0); gl.uniform1i(u.uC, 1); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uRef, k*.22); gl.uniform1i(u.uFlat, paint.flat ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL-Fehler');
      const out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d').drawImage(cv, 0, 0);
      if (hmap) out.hmap = hmap;
      return out;
    } catch (e) { console.warn('Relief auf der Grafikkarte fehlgeschlagen – rechne auf dem Prozessor.', e.message); failed = true; gl = null; return null; }
  }
  return { paint: paintGL, ok: () => init() };
})();
