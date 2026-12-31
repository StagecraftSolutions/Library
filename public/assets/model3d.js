// 3D-Vorschau für die Katalogseite – ohne fremde Bibliotheken, nur WebGL.
// Liest STL (binär/ASCII), OBJ und glTF/GLB (Dreiecke, Knoten-Transformationen, Grundfarbe; mit Texturen auch Normalen,
// Bilder, Normalenbild, Glanz). Modelle ohne Normalen sehen aus wie bisher.
// Nutzung: const info = await Model3D.mount(element, { url, format, up }); info.dims = [B, H, T] in mm
(() => {
  'use strict';

  // ---------- Matrizen (4×4, spaltenweise wie in WebGL) ----------
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
    }
    return o;
  };
  const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const rotX = t => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = t => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  const trs = n => {
    if (n.matrix) return n.matrix.slice();
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
    return [
      (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
      tx, ty, tz, 1];
  };
  const apply = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

  // ---------- Formate → Teile [{ pos: Float32Array (Dreiecke), color: [r,g,b] }] ----------
  function parseSTL(buf) {
    const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    if (n && 84 + n * 50 === buf.byteLength) {
      const p = new Float32Array(n * 9);
      for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) p[i * 9 + k] = dv.getFloat32(84 + i * 50 + 12 + k * 4, true);
      return [{ pos: p }];
    }
    const out = [], re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, txt = new TextDecoder().decode(buf);
    for (let m; (m = re.exec(txt));) out.push(+m[1], +m[2], +m[3]);
    return [{ pos: new Float32Array(out) }];
  }

  function parseOBJ(buf) {
    const v = [], out = [];
    for (const line of new TextDecoder().decode(buf).split('\n')) {
      const t = line.trim().split(/\s+/);
      if (t[0] === 'v') v.push([+t[1], +t[2], +t[3]]);
      else if (t[0] === 'f') {
        const idx = t.slice(1).map(x => { const i = parseInt(x, 10); return i < 0 ? v.length + i : i - 1; });
        for (let k = 1; k + 1 < idx.length; k++) out.push(...v[idx[0]], ...v[idx[k]], ...v[idx[k + 1]]);
      }
    }
    return [{ pos: new Float32Array(out) }];
  }

  async function parseGLTF(buf, isGLB, base) {
    let json, bin;
    if (isGLB) {
      const dv = new DataView(buf);
      for (let off = 12; off + 8 <= buf.byteLength;) {
        const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true), chunk = buf.slice(off + 8, off + 8 + len);
        if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(chunk)); else if (type === 0x004E4942) bin = chunk;
        off += 8 + len;
      }
    } else json = JSON.parse(new TextDecoder().decode(buf));
    if (!json) throw new Error('glTF ohne JSON');
    const buffers = await Promise.all((json.buffers || []).map(b => !b.uri ? bin
      : fetch(new URL(b.uri, base)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })));
    const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
    const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const acc = i => {
      const a = json.accessors[i], bv = json.bufferViews[a.bufferView], T = TYPES[a.componentType], C = SIZE[a.type], es = T.BYTES_PER_ELEMENT;
      const b = buffers[bv.buffer], off = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || C * es;
      if (stride === C * es) return new T(b.slice(off, off + a.count * C * es));
      const out = new T(a.count * C);
      for (let k = 0; k < a.count; k++) out.set(new T(b.slice(off + k * stride, off + k * stride + C * es)), k * C);
      return out;
    };
    // Modelle mit Texturen: Farben sind nach glTF linear, Bilder kommen aus der Datei
    const rich = !!json.textures?.length || !!json.meshes?.some(q => q.primitives.some(r => r.attributes.NORMAL !== undefined)), srgb = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
    const images = rich ? await Promise.all((json.images || []).map(async im => {
      const v = json.bufferViews[im.bufferView], url = im.uri ? new URL(im.uri, base).href : URL.createObjectURL(new Blob([buffers[v.buffer].slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)], { type: im.mimeType }));
      const i = new Image(); i.src = url; await i.decode(); if (!im.uri) URL.revokeObjectURL(url); return i;
    })) : [];
    const image = t => t && json.textures[t.index] ? images[json.textures[t.index].source] : null;
    const parts = [];
    const visit = (ni, parent, up, hitch) => {
      const n = json.nodes[ni], m = mul(parent, trs(n)), node = n.extras?.motion ? n.name : up, h = n.extras?.hitch ?? hitch;   // beweglicher Knoten: gilt auch für seine Kinder
      if (n.mesh !== undefined) for (const pr of json.meshes[n.mesh].primitives) {
        if ((pr.mode ?? 4) !== 4 || pr.attributes.POSITION === undefined) continue;
        const P = acc(pr.attributes.POSITION), idx = pr.indices !== undefined ? acc(pr.indices) : null;
        const cnt = idx ? idx.length : P.length / 3, pos = new Float32Array(cnt * 3);
        for (let k = 0; k < cnt; k++) { const j = idx ? idx[k] : k; pos.set(apply(m, P[j * 3], P[j * 3 + 1], P[j * 3 + 2]), k * 3); }
        const mat = json.materials?.[pr.material], pbr = mat?.pbrMetallicRoughness, f = pbr?.baseColorFactor;
        const part = { pos, color: f ? f.slice(0, 3) : null, node, hitch: h };
        if (rich) {
          const N = pr.attributes.NORMAL !== undefined && acc(pr.attributes.NORMAL), T = pr.attributes.TEXCOORD_0 !== undefined && acc(pr.attributes.TEXCOORD_0);
          part.color = (f || [1, 1, 1]).slice(0, 3).map(srgb);
          if (N) { const o = apply(m, 0, 0, 0); part.nrm = new Float32Array(cnt * 3); for (let k = 0; k < cnt; k++) { const j = idx ? idx[k] : k, v = apply(m, N[j * 3], N[j * 3 + 1], N[j * 3 + 2]).map((x, a) => x - o[a]), l = Math.hypot(...v) || 1; part.nrm.set(v.map(x => x / l), k * 3); } }
          if (T) { part.uv = new Float32Array(cnt * 2); for (let k = 0; k < cnt; k++) { const j = idx ? idx[k] : k; part.uv[k * 2] = T[j * 2]; part.uv[k * 2 + 1] = T[j * 2 + 1]; } }
          part.look = { map: image(pbr?.baseColorTexture), normal: image(mat?.normalTexture), rough: pbr?.roughnessFactor ?? 1, metal: pbr?.metallicFactor ?? 1, alpha: mat?.alphaMode === 'BLEND' ? f?.[3] ?? 1 : 1 };
        }
        parts.push(part);
      }
      for (const c of n.children || []) visit(c, m, node, h);
    };
    const scene = json.scenes?.[json.scene ?? 0];
    for (const ni of scene ? scene.nodes : (json.nodes || []).map((_, i) => i)) visit(ni, I());
    return parts;
  }

  const formatOf = name => { const x = name.split(/[?#]/)[0].split('.').pop().toLowerCase(); return x === 'stp' ? 'step' : x; };
  const VIEWABLE = ['stl', 'obj', 'glb', 'gltf'];

  // ---------- WebGL ----------
  const VS = `attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute vec2 t;uniform mat4 mvp;uniform mat4 rot;varying vec3 vn;varying vec3 vc;varying vec3 vp;varying vec2 vt;
    uniform vec3 fo,fa,fb;uniform vec2 fl;   // Schwanenhals: Fuß, Achse, Biegerichtung, [Länge, Winkel]
    void main(){vec3 P=p,N=n;
    if(fl.x>0.&&fl.y>.001){vec3 q=p-fo,c3=cross(fa,fb);float s=dot(q,fa),t=clamp(s,0.,fl.x),k=fl.y/fl.x,f=k*t,S=sin(f),C=cos(f);
    vec3 T=fa*C+fb*S,B=fb*C-fa*S;P=fo+fa*(S/k)+fb*((1.-C)/k)+T*(s-t)+B*dot(q,fb)+c3*dot(q,c3);N=T*dot(n,fa)+B*dot(n,fb)+c3*dot(n,c3);}
    vn=(rot*vec4(N,0.)).xyz;vc=c;vt=t;vp=(rot*vec4(P,0.)).xyz;gl_Position=mvp*vec4(P,1.);}`;
  // look: x = Oberfläche mit Glanz (Modelle mit Texturen), y = Bild, z = Normalenbild; gloss: Stärke und Schärfe des Glanzes
  const FS = deriv => `${deriv ? '#extension GL_OES_standard_derivatives : enable\n' : ''}precision highp float;varying vec3 vn;varying vec3 vc;varying vec3 vp;varying vec2 vt;uniform vec2 lum;uniform vec3 look;uniform vec2 gloss;uniform float opa;uniform sampler2D tc,tn;
    void main(){vec3 n=normalize(vn);if(look.x<.5&&!gl_FrontFacing)n=-n;vec3 c=vc;
    if(look.y>.5)c*=texture2D(tc,vt).rgb;
    ${deriv ? `if(look.z>.5){vec3 dx=dFdx(vp),dy=dFdy(vp);vec2 u=dFdx(vt),v=dFdy(vt);vec3 a=cross(dy,n),b=cross(n,dx),T=a*u.x+b*v.x,B=a*u.y+b*v.y;
    float s=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));vec3 q=texture2D(tn,vt).xyz*2.-1.;n=normalize(T*s*q.x-B*s*q.y+n*q.z);}` : ''}
    vec3 k1=normalize(vec3(.35,.6,.75)),k2=normalize(vec3(-.6,-.2,.5));
    float d=.38*lum.x+lum.y*(.55*max(dot(n,k1),0.)+.22*max(dot(n,k2),0.));
    if(look.x>.5){d=.4*lum.x*(.8+.2*n.y)+lum.y*(1.05*max(dot(n,k1),0.)+.45*max(dot(n,k2),0.));vec3 e=vec3(0.,0.,1.);c+=(c*.6+.4)*lum.y*gloss.x*(pow(max(dot(n,normalize(k1+e)),0.),gloss.y)+.4*pow(max(dot(n,normalize(k2+e)),0.),gloss.y));}
    gl_FragColor=vec4(c*d,1.)*opa;}`;

  function build(parts, upZ, scale) {
    let tri = 0; for (const p of parts) tri += p.pos.length / 9;
    const P = new Float32Array(tri * 9), N = new Float32Array(tri * 9), C = new Float32Array(tri * 9), T = new Float32Array(tri * 6);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let o = 0; const ranges = [];
    for (const part of parts) {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], first = o / 3;
      const col = part.color || [0.74, 0.78, 0.82], s = part.pos;
      for (let i = 0; i < s.length; i += 9) {
        const v = [0, 1, 2].map(k => {
          const x = s[i + k * 3] * scale, y = s[i + k * 3 + 1] * scale, z = s[i + k * 3 + 2] * scale;
          return upZ ? [x, z, -y] : [x, y, z];
        });
        const u = [0, 1, 2].map(k => v[1][k] - v[0][k]), w = [0, 1, 2].map(k => v[2][k] - v[0][k]);
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
        for (let k = 0; k < 3; k++) {
          for (let a = 0; a < 3; a++) {
            const x = v[k][a]; P[o + a] = x; N[o + a] = part.nrm ? part.nrm[i + k * 3 + a] : n[a]; C[o + a] = col[a];
            if (x < lo[a]) lo[a] = x; if (x > hi[a]) hi[a] = x;
          }
          if (part.uv) { T[o / 3 * 2] = part.uv[(i / 3 + k) * 2]; T[o / 3 * 2 + 1] = part.uv[(i / 3 + k) * 2 + 1]; }
          o += 3;
        }
      }
      if (!part.strand) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], lo[a]); max[a] = Math.max(max[a], hi[a]); }
      ranges.push({ first, count: o / 3 - first, node: part.node, hitch: part.hitch, strand: part.strand, look: part.look, min: lo, max: hi });
    }
    return { P, N, C, T, count: tri * 3, min, max, ranges };
  }

  // ---------- Gelenke (Feld motion, siehe docs/bewegung.md) ----------
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const RAD = Math.PI / 180;
  const turn = ([x, y, z], [a, b, c], deg) => {   // Drehung um die Achse durch einen Punkt
    const s = Math.sin(deg * RAD), k = Math.cos(deg * RAD), t = 1 - k;
    return mul(mul(trans(x, y, z), [t * a * a + k, t * a * b + s * c, t * a * c - s * b, 0, t * a * b - s * c, t * b * b + k, t * b * c + s * a, 0, t * a * c + s * b, t * b * c - s * a, t * c * c + k, 0, 0, 0, 0, 1]), trans(-x, -y, -z));
  };
  // Richtung 0° für Kugelgelenk und Schwanenhals: senkrecht zur Achse, möglichst nach rechts (x)
  const side = a => { const h = Math.abs(a[0]) < .9 ? [1, 0, 0] : [0, 1, 0], d = h[0] * a[0] + h[1] * a[1] + h[2] * a[2], v = h.map((x, i) => x - d * a[i]), l = Math.hypot(...v); return v.map(x => x / l); };
  function jointMatrix(j, v) {
    if (j.type === 'slide') return trans(...j.axis.map(x => x * v));
    if (j.type === 'hinge') return turn(j.origin, j.axis, v);
    if (j.type === 'ball') return mul(turn(j.origin, j.axis, v[1]), turn(j.origin, cross(j.axis, side(j.axis)), v[0]));
    return I();
  }
  const bendOf = (j, v) => ({ o: j.origin, a: j.axis, b: apply(turn([0, 0, 0], j.axis, v[1]), ...side(j.axis)), l: j.length, w: v[0] * RAD });
  // Lage des Endes eines gebogenen Schwanenhalses, für alles, was daran hängt
  function bendMatrix({ o, a, b, l, w }) {
    const k = w / l, end = w < 1e-4 ? a.map(x => x * l) : a.map((x, i) => x * Math.sin(w) / k + b[i] * (1 - Math.cos(w)) / k), top = o.map((x, i) => x + a[i] * l);
    return mul(trans(...end.map((x, i) => x - a[i] * l)), turn(top, cross(a, b), w / RAD));
  }

  // ---------- Ketten (Feld strands, siehe docs/hebezeuge.md): ganze Länge entlang y, gezeichnet wird nur das freie Stück ----------
  const LINK = 36;   // Ecken je Kettenglied (Quader)
  function chain(s, scale, up) {
    const n = Math.ceil(s.length / s.pitch), pos = new Float32Array(n * LINK * 3), l = s.pitch / 2 + s.d / 2, w = s.d * 1.6, t = s.d / 2; let o = 0;
    for (let i = 0; i < n; i++) {
      const y = (i + .5) * s.pitch, [hx, hz] = i % 2 ? [w, t] : [t, w];   // Glieder abwechselnd um 90° gedreht
      for (let a = 0; a < 3; a++) for (const e of [-1, 1]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const q = []; q[a] = e; q[(a + 1) % 3] = u * e; q[(a + 2) % 3] = v;
        const p = [q[0] * hx, y + q[1] * l, q[2] * hz]; pos.set((up ? [p[0], -p[2], p[1]] : p).map(x => x / scale), o); o += 3;
      }
    }
    return { pos, color: [.55, .57, .6], strand: s };
  }
  // Lage der y-Achse von A nach B
  function along(A, B) {
    const d = B.map((v, i) => v - A[i]), l = Math.hypot(...d) || 1, y = d.map(v => v / l), h = Math.abs(y[0]) < .9 ? [1, 0, 0] : [0, 0, 1], z0 = cross(h, y), zl = Math.hypot(...z0), z = z0.map(v => v / zl), x = cross(y, z);
    return { l, m: [...x, 0, ...y, 0, ...z, 0, ...A, 1] };
  }

  async function mount(el, { url, format, up, motion = [], strands = [], hitches = [] } = {}) {
    const fmt = format || formatOf(url);
    if (!VIEWABLE.includes(fmt)) throw Object.assign(new Error(`Keine Vorschau für ${fmt.toUpperCase()}`), { code: 'format' });
    const buf = await fetch(url).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); });
    const parts = fmt === 'stl' ? parseSTL(buf) : fmt === 'obj' ? parseOBJ(buf) : await parseGLTF(buf, fmt === 'glb', new URL(url, location.href));
    const isGL = fmt === 'glb' || fmt === 'gltf';
    const upZ = (up || (fmt === 'stl' ? 'z' : 'y')) === 'z', unit = isGL ? 1000 : 1;
    for (const s of strands || []) parts.push(chain(s, unit, upZ));
    const g = build(parts, upZ, unit);   // glTF in Metern → mm
    if (!g.count) throw new Error('Modell enthält keine Dreiecke');

    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '3D-Modell, mit der Maus drehbar');
    el.replaceChildren(canvas);
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) throw Object.assign(new Error('WebGL nicht verfügbar'), { code: 'webgl' });
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS(gl.getExtension('OES_standard_derivatives')))); gl.linkProgram(prog); gl.useProgram(prog);
    for (const [name, data, size] of [['p', g.P, 3], ['n', g.N, 3], ['c', g.C, 3], ['t', g.T, 2]]) {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    const uMVP = gl.getUniformLocation(prog, 'mvp'), uRot = gl.getUniformLocation(prog, 'rot'), uLum = gl.getUniformLocation(prog, 'lum'), uF = ['fo', 'fa', 'fb', 'fl'].map(n => gl.getUniformLocation(prog, n));
    gl.enable(gl.DEPTH_TEST);
    // Texturen: Kantenlängen sind Zweierpotenzen, damit Kacheln und Verkleinern auch in WebGL 1 gehen
    const uLook = gl.getUniformLocation(prog, 'look'), uGloss = gl.getUniformLocation(prog, 'gloss'), uOpa = gl.getUniformLocation(prog, 'opa'), aniso = gl.getExtension('EXT_texture_filter_anisotropic'), textures = new Map();
    const texture = (img, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit); if (textures.has(img)) return gl.bindTexture(gl.TEXTURE_2D, textures.get(img));
      const t = gl.createTexture(); textures.set(img, t); gl.bindTexture(gl.TEXTURE_2D, t);
      if (!img) return gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    };
    gl.uniform1i(gl.getUniformLocation(prog, 'tc'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'tn'), 1);

    // Gelenke (motion im Artikel): Lage eines Teils = Gelenk seines Elternteils mal eigenes Gelenk, alles in mm
    const pose = {}, joints = Object.fromEntries(motion.map(j => [j.id, j]));
    const place = (id, own) => {
      const j = joints[id]; if (!j) return I();
      const two = j.type === 'ball' || j.type === 'flex', v = pose[id] ?? (two ? [0, 0] : 0);
      const m = j.type !== 'flex' ? jointMatrix(j, v) : own ? I() : bendMatrix(bendOf(j, v));   // der Hals selbst wird im Shader gebogen
      return j.parent ? mul(place(j.parent), m) : m;
    };
    let center, half, radius, hitch = hitches?.[0]?.id;   // Anschlagart: sichtbar ist nur ihr Knoten
    const measure = () => {   // Hüllquader in der aktuellen Stellung
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const q of g.ranges) {
        if (q.hitch && q.hitch !== hitch) continue;
        if (q.strand) {
          const [A, B] = ['from', 'to'].map(k => apply(place(q.strand[k].part), ...q.strand[k].origin)), { l, m } = along(A, B);
          q.m = m; q.bend = null; q.count = Math.min(Math.ceil(l / q.strand.pitch), Math.ceil(q.strand.length / q.strand.pitch)) * LINK;
          for (const P of [A, B]) P.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
          continue;
        }
        q.m = place(q.node, true); const j = joints[q.node]; q.bend = j?.type === 'flex' ? bendOf(j, pose[j.id] ?? [0, 0]) : null;
        const add = p => apply(q.m, ...p).forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
        if (q.bend) for (let n = 0; n <= 12; n++) {   // Stützpunkte entlang des Halses, 15 mm Rand
          const p = apply(bendMatrix({ ...q.bend, l: q.bend.l * (n || .01) / 12, w: q.bend.w * n / 12 }), ...q.bend.o.map((x, k) => x + q.bend.a[k] * q.bend.l * (n || .01) / 12));
          add(p.map(x => x - 15)); add(p.map(x => x + 15));
        } else for (let i = 0; i < 8; i++) add([0, 1, 2].map(k => i >> k & 1 ? q.max[k] : q.min[k]));
      }
      center = lo.map((v, k) => (v + hi[k]) / 2); half = lo.map((v, k) => (hi[k] - v) / 2); radius = Math.hypot(...half) || 1;
    };
    measure();
    const FOV = 0.6, VIEWS = { iso: [-0.6, 0.45], front: [0, 0], rear: [Math.PI, 0], side: [-Math.PI / 2, 0], top: [0, Math.PI / 2 - 0.001], bottom: [0, -Math.PI / 2 + 0.001] };
    const st = { yaw: VIEWS.iso[0], pitch: VIEWS.iso[1], zoom: 1 };
    // Abstand, bei dem der Hüllquader in der aktuellen Blickrichtung ganz ins Bild passt (mit Rand)
    const tan = Math.tan(FOV / 2);
    const need = (rot, asp) => {
      let d = 0;
      for (let i = 0; i < 8; i++) {
        const [x, y, z] = apply(rot, i & 1 ? half[0] : -half[0], i & 2 ? half[1] : -half[1], i & 4 ? half[2] : -half[2]);
        d = Math.max(d, z + Math.abs(x) / (tan * asp), z + Math.abs(y) / tan);
      }
      return d * 1.12;
    };
    let base = 0, queued = false;
    const draw = () => {
      queued = false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = el.clientWidth, h = el.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const asp = canvas.width / Math.max(canvas.height, 1);
      const rot = mul(rotX(st.pitch), rotY(st.yaw));
      base = Math.max(base, need(rot, asp));   // beim Drehen nur weiter weg, damit das Bild nicht pumpt
      const dist = base * st.zoom;
      const px = 2 * dist * tan / Math.max(canvas.height, 1);   // mm je Bildpunkt
      const mv = mul(trans(0, 0, -dist), mul(rot, trans(-center[0], -center[1], -center[2])));
      const vp = mul(persp(FOV, asp, Math.max(dist - radius * 1.1, dist / 50), dist + radius * 1.1), mv);
      gl.uniform2f(uLum, window.Light3D.ambient, window.Light3D.direct);
      for (const q of g.ranges.filter(q => !q.hitch || q.hitch === hitch).sort((a, b) => (b.look?.alpha ?? 1) - (a.look?.alpha ?? 1))) {   // Durchsichtiges zuletzt
        // Ketten aus der Ferne verbreitern, sonst sind sie schmaler als ein Bildpunkt und reißen auf
        const wide = q.strand ? Math.max(1, 1.0 * px / q.strand.d) : 1, m = wide > 1 ? q.m.map((v, i) => i < 4 || (i > 7 && i < 12) ? v * wide : v) : q.m;
        gl.uniformMatrix4fv(uMVP, false, new Float32Array(mul(vp, m))); gl.uniformMatrix4fv(uRot, false, new Float32Array(mul(rot, q.m)));
        if (q.bend) { gl.uniform3fv(uF[0], q.bend.o); gl.uniform3fv(uF[1], q.bend.a); gl.uniform3fv(uF[2], q.bend.b); }
        gl.uniform2f(uF[3], q.bend ? q.bend.l : 0, q.bend ? q.bend.w : 0);
        const L = q.look; gl.uniform3f(uLook, L ? 1 : 0, L?.map ? 1 : 0, L?.normal ? 1 : 0); texture(L?.map || null, 0); texture(L?.normal || null, 1);
        if (L) { const s = Math.max(1 - L.rough, 0); gl.uniform2f(uGloss, .5 * s * s + .5 * L.metal, 6 + 70 * s * s); }
        const o = L?.alpha ?? 1; gl.uniform1f(uOpa, o); gl.depthMask(o === 1); if (o < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, q.first, q.count);
      }
    };
    const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

    let drag = null;
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      st.yaw += (e.clientX - drag.x) * 0.01;
      st.pitch = Math.max(-1.55, Math.min(1.55, st.pitch + (e.clientY - drag.y) * 0.01));
      drag = { x: e.clientX, y: e.clientY }; redraw();
    });
    canvas.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); st.zoom = Math.max(0.2, Math.min(4, st.zoom * Math.exp(e.deltaY * 0.0015))); redraw(); }, { passive: false });
    canvas.addEventListener('dblclick', () => { base = 0; Object.assign(st, { yaw: VIEWS.iso[0], pitch: VIEWS.iso[1], zoom: 1 }); redraw(); });
    new ResizeObserver(() => { base = 0; redraw(); }).observe(el);
    window.Light3D.on(canvas, redraw); redraw();

    const dims = [0, 1, 2].map(k => g.max[k] - g.min[k]);   // Breite (x), Höhe (y), Tiefe (z)
    return {
      dims, triangles: g.count / 3,
      move: motion.length ? (id, v) => { pose[id] = v; measure(); redraw(); } : null,
      hitch: hitches?.length ? id => { hitch = id; base = 0; measure(); redraw(); } : null,
      view(name) { const v = VIEWS[name]; if (!v) return; base = 0; Object.assign(st, { yaw: v[0], pitch: v[1], zoom: 1 }); redraw(); },
    };
  }

  window.Model3D = { mount, formatOf, VIEWABLE };
})();
