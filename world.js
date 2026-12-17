// =====================================================================
// UNDER THE DOME · world.js
// Layer 4: INTERFACE. The pixel campus, drawn with sprite stacking.
// This file only READS the game (who is where, what time it is).
// It never changes a stat: that is the systems layer's job.
// =====================================================================
'use strict';

const TAU = Math.PI * 2, SQ = 0.72;          // SQ squashes the ground: the camera's tilt
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- noise and colour helpers ----------
function hash2(x, y, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const hashf = (x, y, s) => hash2(x, y, s) / 4294967296;
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hashf(xi, yi, s), b = hashf(xi + 1, yi, s), c = hashf(xi, yi + 1, s), d = hashf(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { return (vnoise(x, y, s) * 4 + vnoise(x * 2.1, y * 2.1, s + 7) * 2 + vnoise(x * 4.3, y * 4.3, s + 13)) / 7; }
function shade(c, f) {
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  if (f <= 1) { r *= f; g *= f; b *= f; } else { const t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; }
  return (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255);
}
function mixc(a, b, t) {
  return ((lerp((a >> 16) & 255, (b >> 16) & 255, t) | 0) << 16) | ((lerp((a >> 8) & 255, (b >> 8) & 255, t) | 0) << 8) | (lerp(a & 255, b & 255, t) | 0);
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function speck(cols, seed) {
  let tot = 0; for (const c of cols) tot += c[1];
  return (x, y, z) => { let r = hashf(x * 7 + z * 3, y * 5 - z, seed) * tot; for (const c of cols) { r -= c[1]; if (r <= 0) return c[0]; } return cols[0][0]; };
}

// =====================================================================
// VOXELS → SPRITE STACKS
// A Vox is a small 3D grid of coloured blocks. toModel() slices it into
// one flat image per height level. Drawing those slices one pixel apart,
// rotated and squashed, makes them look like a solid 3D object.
// =====================================================================
class Vox {
  constructor(sx, sy, sz) { this.sx = sx; this.sy = sy; this.sz = sz; this.c = new Uint32Array(sx * sy * sz); this.f = new Uint8Array(sx * sy * sz); }
  in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz; }
  i(x, y, z) { return x + this.sx * (y + this.sy * z); }
  get(x, y, z) { return this.in(x, y, z) ? this.f[this.i(x, y, z)] : 0; }
  set(x, y, z, c, fl) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (!this.in(x, y, z)) return;
    if (typeof c === 'function') { c = c(x, y, z); if (c == null || c < 0) return; }
    const i = this.i(x, y, z); this.c[i] = c; this.f[i] = fl || 1;
  }
  del(x, y, z) { if (this.in(x, y, z)) this.f[this.i(x, y, z)] = 0; }
  box(x0, y0, z0, x1, y1, z1, c, fl) { for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.set(x, y, z, c, fl); return this; }
  cut(x0, y0, z0, x1, y1, z1) { for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.del(x, y, z); return this; }
  ell(cx, cy, cz, rx, ry, rz, c, fl) {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, dz = (z + .5 - cz) / rz;
      if (dx * dx + dy * dy + dz * dz <= 1) this.set(x, y, z, c, fl);
    }
    return this;
  }
  cyl(cx, cy, z0, z1, r, c, fl) {
    for (let z = z0; z < z1; z++) {
      const rr = typeof r === 'function' ? r((z - z0) / Math.max(1, z1 - z0 - 1)) : r;
      for (let y = Math.floor(cy - rr); y <= Math.ceil(cy + rr); y++) for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++) {
        const dx = x + .5 - cx, dy = y + .5 - cy; if (dx * dx + dy * dy <= rr * rr) this.set(x, y, z, c, fl);
      }
    }
    return this;
  }
  paint(fn) {
    for (let z = 0; z < this.sz; z++) for (let y = 0; y < this.sy; y++) for (let x = 0; x < this.sx; x++) {
      const i = this.i(x, y, z); if (!this.f[i]) continue;
      const top = !this.get(x, y, z + 1);
      const side = !this.get(x - 1, y, z) || !this.get(x + 1, y, z) || !this.get(x, y - 1, z) || !this.get(x, y + 1, z);
      if (!top && !side) continue;
      const r = fn(x, y, z, this.c[i], top, side, this.f[i]);
      if (r != null) { if (Array.isArray(r)) { this.c[i] = r[0]; this.f[i] = r[1]; } else if (r < 0) this.f[i] = 0; else this.c[i] = r; }
    }
    return this;
  }
  // A bigger copy of this model: every block is stretched by factor f.
  scaled(f) {
    if (f === 1) return this;
    const o = new Vox(Math.round(this.sx * f), Math.round(this.sy * f), Math.round(this.sz * f));
    for (let z = 0; z < o.sz; z++) for (let y = 0; y < o.sy; y++) for (let x = 0; x < o.sx; x++) {
      const i = this.i(Math.min(this.sx - 1, Math.floor(x / f)), Math.min(this.sy - 1, Math.floor(y / f)), Math.min(this.sz - 1, Math.floor(z / f)));
      if (this.f[i]) { const j = o.i(x, y, z); o.f[j] = this.f[i]; o.c[j] = this.c[i]; }
    }
    return o;
  }
  // o.glow: keep only glowing voxels (flag 2), everything else black,
  // for the night-time light layer.
  toModel(o = {}) {
    const { sx, sy, sz } = this, sw = sx + 2, sh = sy + 2;
    const strip = makeCanvas(sw * sz, sh), ctx = strip.getContext('2d');
    const img = ctx.createImageData(sw * sz, sh), d = img.data;
    let top = 0, anyGlow = false;
    const out = new Uint32Array(sx * sy * sz);
    for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      const i = this.i(x, y, z), fl = this.f[i]; if (!fl) continue;
      if (z > top) top = z;
      let c = this.c[i];
      if (o.glow) {
        if (fl === 2 && hashf(x, y, z + 5) < (o.lit || 0.75)) { c = o.glowColor ? o.glowColor(x, y, z) : 0xffc867; anyGlow = true; } else c = 0;
      } else if (fl !== 2) {
        const up = !this.get(x, y, z + 1);
        let nx = 0, ny = 0;
        if (!this.get(x - 1, y, z)) nx--; if (!this.get(x + 1, y, z)) nx++;
        if (!this.get(x, y - 1, z)) ny--; if (!this.get(x, y + 1, z)) ny++;
        let f;
        if (up) {
          f = 1;
          if (this.get(x - 1, y, z + 1) || this.get(x + 1, y, z + 1) || this.get(x, y - 1, z + 1) || this.get(x, y + 1, z + 1)) f = .86;
          if (fl !== 3 && (nx || ny)) f += .06 * (-.55 * nx - .83 * ny) / (Math.hypot(nx, ny) || 1);
        } else f = fl === 3 ? .9 : .74 + .15 * (-.55 * nx - .83 * ny) / (Math.hypot(nx, ny) || 1);
        if (z < 2 && !up) f *= .9;
        if (o.grain) f *= 1 + (hashf(x, y, z * 31 + 5) - .5) * o.grain;
        c = shade(c, f);
      }
      out[i] = c;
    }
    // Walls two blocks deep: the camera tilt squashes each slice and can drop a
    // one-block-thin row (a front wall seen straight on), so copy every wall face
    // onto the hidden block just behind it.
    for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      const i = this.i(x, y, z); if (!this.f[i]) continue;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        if (this.get(x + dx, y + dy, z)) continue;                 // not a face on this side
        const bx = x - dx, by = y - dy;
        if (!this.get(bx, by, z) || !this.get(bx, by, z + 1)) continue;   // nothing behind, or its top shows
        if (!this.get(bx - dy, by + dx, z) || !this.get(bx + dy, by - dx, z)) continue; // behind block is itself an edge
        if (this.get(bx - dx, by - dy, z)) out[this.i(bx, by, z)] = out[i];
      }
    }
    for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      const i = this.i(x, y, z); if (!this.f[i]) continue;
      const c = out[i], p = ((y + 1) * sw * sz + z * sw + x + 1) * 4;
      d[p] = (c >> 16) & 255; d[p + 1] = (c >> 8) & 255; d[p + 2] = c & 255; d[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return { strip, sw, sh, n: top + 1, N: o.N || 1, outline: o.outline, shadow: o.shadow, cache: [], anyGlow };
  }
}

// Bake one viewing angle of a model into an image (done once, then reused).
const OUTLINE = [24, 20, 34];
function bakeAngle(m, idx) {
  const { sw, sh, n, strip } = m, a = idx / m.N * TAU, c = Math.cos(a), s = Math.sin(a);
  const R = Math.ceil(Math.hypot(sw, sh) / 2) + 1, cw = 2 * R + 4, ch = Math.ceil(2 * R * SQ) + n + 4;
  const ax = R + 2, ay = ch - 2 - Math.ceil(R * SQ);
  const cv = makeCanvas(cw, ch), x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  for (let k = 0; k < n; k++) { x.setTransform(c, s * SQ, -s, c * SQ, ax, ay - k); x.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
  x.setTransform(1, 0, 0, 1, 0, 0);
  const img = x.getImageData(0, 0, cw, ch), d = img.data, solid = new Uint8Array(cw * ch);
  for (let i = 0, p = 3; i < cw * ch; i++, p += 4) { if (d[p] > 110) { solid[i] = 1; d[p] = 255; } else d[p] = 0; }
  if (m.outline !== false) {
    const oa = m.outline === 'soft' ? 110 : 220;
    for (let yy = 1; yy < ch - 1; yy++) for (let xx = 1; xx < cw - 1; xx++) {
      const i = yy * cw + xx;
      if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - cw] || solid[i + cw])) { const p = i * 4; d[p] = OUTLINE[0]; d[p + 1] = OUTLINE[1]; d[p + 2] = OUTLINE[2]; d[p + 3] = oa; }
    }
  }
  x.putImageData(img, 0, 0);
  let shadow = null;
  if (m.shadow !== false) {
    if (!m.sil) { m.sil = makeCanvas(strip.width, strip.height); const sx = m.sil.getContext('2d'); sx.drawImage(strip, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, strip.width, strip.height); }
    const ex = Math.ceil(n * .7) + 2, sc = makeCanvas(cw + ex, Math.ceil(2 * R * SQ) + 6 + Math.ceil(n * .4)), s2 = sc.getContext('2d');
    const sax = ax, say = Math.ceil(R * SQ) + 2;
    s2.imageSmoothingEnabled = false;
    for (let k = 0; k < n; k += n > 20 ? 2 : 1) { s2.setTransform(c, s * SQ, -s, c * SQ, sax + Math.round(k * .7), say + Math.round(k * .4)); s2.drawImage(m.sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
    shadow = { img: sc, ax: sax, ay: say };
  }
  return { img: cv, ax, ay, shadow };
}
function spriteAt(m, ang) { let i = Math.round(ang / TAU * m.N) % m.N; if (i < 0) i += m.N; return m.cache[i] || (m.cache[i] = bakeAngle(m, i)); }

// A gold ring hugging a sprite's outline, made once per viewing angle (for the selected building).
function goldRing(sp) {
  if (sp.ring) return sp.ring;
  const P = 2, w = sp.img.width + P * 2, h = sp.img.height + P * 2;
  const sil = makeCanvas(w, h), sx = sil.getContext('2d');
  sx.drawImage(sp.img, P, P); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#ffd24a'; sx.fillRect(0, 0, w, h);
  const ring = makeCanvas(w, h), rx = ring.getContext('2d');
  for (let dy = -P; dy <= P; dy++) for (let dx = -P; dx <= P; dx++) if (Math.abs(dx) + Math.abs(dy) <= P && (dx || dy)) rx.drawImage(sil, dx, dy);
  rx.globalCompositeOperation = 'destination-out'; rx.drawImage(sp.img, P, P);
  return (sp.ring = { img: ring, P });
}

// A 3x5 pixel font for hall initials on banners.
const PIX_FONT = Object.fromEntries(Object.entries({
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', '?': '111001010000010',
}).map(([k, v]) => [k, [0, 1, 2, 3, 4].map(r => v.slice(r * 3, r * 3 + 3))]));

// Live stacking for characters, who turn and walk every frame.
const _scr = makeCanvas(72, 72), _sx = _scr.getContext('2d'), _sil = makeCanvas(72, 72), _ix = _sil.getContext('2d');
function drawLive(ctx, m, sx, sy, ang, o = {}) {
  const { sw, sh, n, strip } = m, c = Math.cos(ang), s = Math.sin(ang), sc = o.scale || 1;
  _sx.setTransform(1, 0, 0, 1, 0, 0); _sx.clearRect(0, 0, 72, 72); _sx.imageSmoothingEnabled = false;
  for (let k = 0; k < n; k++) { _sx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, 36, 60 - k * sc); _sx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
  _ix.globalCompositeOperation = 'copy'; _ix.drawImage(_scr, 0, 0);
  _ix.globalCompositeOperation = 'source-in'; _ix.fillStyle = o.outlineColor || 'rgb(24,20,34)'; _ix.fillRect(0, 0, 72, 72);
  const X = Math.round(sx) - 36, Y = Math.round(sy) - 60;
  const a0 = ctx.globalAlpha;
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.drawImage(_sil, X - 1, Y); ctx.drawImage(_sil, X + 1, Y); ctx.drawImage(_sil, X, Y - 1); ctx.drawImage(_sil, X, Y + 1);
  ctx.drawImage(_scr, X, Y);
  ctx.globalAlpha = a0;
}

// =====================================================================
// MODELS: everything on campus is built from boxes, cylinders and blobs.
// =====================================================================
const GLASS = 0x2c3d57;
function vBuilding(o) {
  const W = o.w, D = o.d, H = o.wallH, front = o.front || 0;
  const rise = o.roof === 'gable' ? Math.ceil((D + 2) / 2 * (o.pitch || 1)) + 1 : o.roof === 'hip' ? Math.ceil(Math.min(W, D) / 2 * (o.pitch || .5)) + 1 : 2;
  const v = new Vox(W + 2, D + 2 + front, H + rise + (o.extraZ || 0));
  const wall = o.brick ? speck([[o.wall, 6], [shade(o.wall, .9), 2], [shade(o.wall, 1.08), 2]], o.seed || 3) : o.wall;
  v.box(1, 1, 0, W + 1, D + 1, H, wall);
  // windows on every face, a row per floor
  const winH = o.tallWindows ? 7 : 3, floorH = o.tallWindows ? 10 : 6;
  v.paint((x, y, z, c, top, side) => {
    if (top || !side || z < 2 || z > H - 3) return null;
    const onX = y === 1 || y === D, onY = x === 1 || x === W;
    if (onX === onY) return null;
    const u = onX ? x - 1 : y - 1, len = onX ? W : D;
    const fz = (z - 2) % floorH;
    if (fz < winH && u > 1 && u < len - 2 && (u - 2) % (o.winStep || 4) < 2) return [GLASS, 2];
    return null;
  });
  if (o.band) v.box(1, 1, H - 1, W + 1, D + 1, H, o.trim);
  if (o.base) v.box(1, 1, 0, W + 1, D + 1, 1, o.trim);
  // roof
  const roofC = (x, y, z) => ((x + z) % 4 === 0) ? shade(o.roofC, .88) : o.roofC;
  if (o.roof === 'gable') {
    for (let k = 0; ; k++) {
      const ya = Math.floor(k / (o.pitch || 1)), yb = D + 1 - ya; if (ya > yb) break;
      v.box(0, ya, H + k, W + 2, yb + 1, H + k + 1, roofC);
      if (H + k + 1 >= v.sz) break;
    }
  } else if (o.roof === 'hip') {
    for (let k = 0; ; k++) {
      const a = Math.floor(k / (o.pitch || .5)), xb = W + 1 - a, yb = D + 1 - a; if (a > xb || a > yb || H + k >= v.sz) break;
      v.box(a, a, H + k, xb + 1, yb + 1, H + k + 1, roofC);
    }
  } else {
    v.box(1, 1, H, W + 1, D + 1, H + 1, o.roofC);
    for (let x = 1; x <= W; x++) for (let y = 1; y <= D; y++) if (x === 1 || x === W || y === 1 || y === D) v.set(x, y, H + 1, o.trim || o.wall);
  }
  // front door, centred on the +y face
  const dx = Math.floor((W + 2) / 2);
  v.box(dx - 2, D, 0, dx + 2, D + 1, 6, o.doorC || 0x5a3a26);
  v.box(dx - 3, D, 6, dx + 3, D + 1, 7, o.trim || 0xd9cdb0);
  v.box(dx - 1, D, 4, dx + 1, D + 1, 5, 0xffd77a, 2);
  if (o.steps) v.box(dx - 4, D + 1, 0, dx + 4, D + 3, 1, 0xd8d2c4);
  return v;
}

function mainBuilding() {
  const v = vBuilding({ w: 56, d: 32, wallH: 24, roof: 'hip', pitch: .45, wall: 0xe6d3a8, brick: 1, roofC: 0x55606e, trim: 0xf1e6cc, band: 1, base: 1, extraZ: 30, front: 6, doorC: 0x4a3324, seed: 11 });
  const cx = 29, cy = 17;
  // front portico with columns and the famous steps
  v.box(22, 33, 0, 37, 39, 2, 0xd8d2c4); v.box(24, 33, 2, 35, 37, 3, 0xd8d2c4);
  for (const x of [24, 27, 31, 34]) v.box(x, 35, 3, x + 1, 36, 16, 0xf3ecd8);
  v.box(23, 33, 16, 36, 37, 19, 0xf1e6cc);
  // drum, golden dome, lantern, statue
  v.cyl(cx, cy, 24, 34, 10, (x, y, z) => (z === 29 || z === 30) && ((x + y) % 3 === 0) ? GLASS : 0xf1e6cc);
  v.paint((x, y, z, c) => c === GLASS ? [GLASS, 2] : null);
  for (let z = 34; z < 48; z++) {
    const t = (z - 34) / 14, r = 10.5 * Math.sqrt(1 - t * t) + .4;
    v.cyl(cx, cy, z, z + 1, r, (x, y) => ((Math.round(Math.atan2(y - cy, x - cx) * 5) & 1) ? 0xf2c23c : 0xe0a821));
  }
  v.cyl(cx, cy, 47, 51, 2.2, 0xf2c23c); v.cyl(cx, cy, 51, 52, 1.2, 0xf2c23c);
  v.box(cx - 1, cy, 52, cx + 1, cy + 1, 56, 0xffd75a);
  return v;
}
function library() {
  const v = new Vox(52, 40, 60), stone = speck([[0xd9cfb6, 5], [0xcfc4a8, 3], [0xe3dac4, 2]], 5);
  v.box(1, 6, 0, 51, 36, 9, stone);                           // wide base wing
  v.box(13, 9, 9, 39, 31, 56, stone);                         // the tower
  v.paint((x, y, z, c, top, side) => {
    if (top || !side) return null;
    if (z >= 10 && z < 54 && z % 4 !== 0) {
      if ((y === 9 || y === 30) && x > 13 && x < 38 && (x - 13) % 3 !== 0) return [GLASS, 2];
      if ((x === 13 || x === 38) && y > 9 && y < 30 && (y - 9) % 3 !== 0) return [GLASS, 2];
    }
    if (z >= 2 && z < 7 && (x + y) % 5 < 2) return [GLASS, 2];
    return null;
  });
  // The south face: a tall panel of abstract mosaic tiles in blues, teals and golds.
  const bg = speck([[0x2f5f8a, 4], [0x3d6f78, 3], [0x7a5a3a, 2], [0xb08a4a, 1]], 13);
  v.paint((x, y, z, c, top) => {
    if (top || y !== 30 || x < 15 || x > 36 || z < 12 || z > 53) return null;
    if (x === 15 || x === 36 || z === 12 || z === 53) return [0xc4b89a, 1];
    if ((x + z) % 9 === 0 || (x - z + 90) % 9 === 0) return [0xe2b52a, 1];   // a gold lattice
    return [bg(x, 0, z), 1];
  });
  v.box(12, 8, 56, 40, 32, 57, 0xc4b89a); v.box(15, 11, 57, 37, 29, 58, 0x8e8778);
  v.box(22, 35, 0, 30, 36, 6, 0x4a3324); v.box(23, 35, 4, 29, 36, 5, 0xffd77a, 2);
  v.box(18, 36, 0, 34, 39, 1, 0xd8d2c4);
  return v;
}
function stadium() {
  const A = 56, B = 43, v = new Vox(2 * A + 2, 2 * B + 2, 22), cx = A + 1, cy = B + 1;
  for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) {
    const dx = (x + .5 - cx) / A, dy = (y + .5 - cy) / B, r = Math.hypot(dx, dy);
    if (r > 1) continue;
    const fx = Math.abs(x + .5 - cx), fy = Math.abs(y + .5 - cy);
    if (fx < 33 && fy < 17) { // the field
      let c = ((x >> 2) & 1) ? 0x3f8a3a : 0x4a9a42;
      if (fx > 27) c = ((Math.round(x + y) % 6) < 3) ? 0x0c2340 : 0x15346a;   // striped end zones
      if (fx > 32.2) c = 0xf0ede4;
      else if (Math.round(fx) % 5 === 0) c = 0xf0ede4;
      if (Math.abs(fy - 16.5) < .7) c = 0xf0ede4;
      if (fx < 2.5 && fy < 2.5) c = 0xe2b52a;
      v.set(x, y, 0, c, 3); continue;
    }
    const t = clamp((r - .62) / .38, 0, 1), h = Math.round(3 + t * 16);
    for (let z = 0; z < h; z++) {
      const outer = r > .955;
      const c = outer ? (z % 5 === 3 ? 0xb9a47e : z === h - 1 ? 0xe2d3b2 : 0xd2bf9a) : (z === h - 1 ? ((Math.floor(r * 60) & 1) ? 0x8d929c : 0x6f7480) : 0x5d626d);
      v.set(x, y, z, c, outer ? 1 : 3);
    }
    if (r > .955 && (Math.round(Math.atan2(dy, dx) * 18) & 1)) for (let z = 2; z < 6; z++) v.set(x, y, z, 0x5b5046);
  }
  v.cut(0, cy - 4, 0, 14, cy + 5, 22);                       // west gate
  return v;
}
function grotto() {
  const v = new Vox(34, 26, 22), rock = speck([[0x9c978c, 4], [0xaaa499, 3], [0x837e74, 3]], 9);
  v.ell(17, 11, 0, 16, 11, 20, rock);
  v.ell(17, 18, 0, 8, 8, 13, -1); v.cut(9, 14, 0, 26, 26, 12);
  v.box(9, 18, 0, 26, 22, 1, 0x3a352f);
  for (let i = 0; i < 24; i++) { const x = 11 + (i * 7) % 14, y = 15 + (i * 3) % 6, z = 1 + (i % 3); v.set(x, y, z, i % 4 ? 0xffd96a : 0xd9483b, 2); }
  v.box(16, 6, 14, 18, 8, 19, 0xf3f0e8); v.set(16, 7, 19, 0xf3f0e8); v.set(17, 7, 19, 0x6aa0d8);
  v.paint((x, y, z, c, top) => top && hashf(x, y, 4) < .35 && c !== 0xf3f0e8 && z > 6 ? 0x5b8a3c : null);
  return v;
}
// A bed of pink tulips with a low stone border (long along x).
function tulipBed(len) {
  const v = new Vox(len, 5, 4), pinks = [0xf27aa8, 0xe85c95, 0xf59cc0, 0xd94f86, 0xf7b0cc];
  v.box(0, 0, 0, len, 5, 1, 0x5a3a24);
  for (let x = 0; x < len; x++) { v.set(x, 0, 0, 0xa8a297); v.set(x, 4, 0, 0xa8a297); v.set(x, 0, 1, 0xb8b2a6); v.set(x, 4, 1, 0xb8b2a6); }
  for (let x = 1; x < len - 1; x++) for (let y = 1; y <= 3; y++) {
    const h = hashf(x, y, 31);
    v.set(x, y, 1, h < .5 ? 0x4f8a3a : 0x5f9c45);
    if (h < .8) v.set(x, y, 2, pinks[Math.floor(hashf(x, y, 7) * pinks.length)], 2);
  }
  return v;
}
// Eddy Street Commons: a red-brick row of shops with bright awnings.
function eddyStreet() {
  const W = 50, D = 18, v = vBuilding({ w: W, d: D, wallH: 13, roof: 'flat', wall: 0x9c4a36, brick: 1, roofC: 0x4a4f5c, trim: 0xe8dcc0, band: 1, front: 3, doorC: 0x1c2b4a, seed: 11 });
  const awn = [0x0c2340, 0xe2b52a, 0x2f7a3a, 0xc8322a, 0x0c2340];
  for (let i = 0; i < 5; i++) { const x0 = 2 + i * 10; for (let x = x0; x < x0 + 8; x++) for (let y = D + 1; y <= D + 3; y++) v.set(x, y, 6 - (y - D - 1), (x + y) % 2 ? awn[i] : 0xf3efe4); }
  return v;
}
function gym() {
  const v = vBuilding({ w: 40, d: 26, wallH: 14, roof: 'gable', pitch: .9, wall: 0xd2b783, brick: 1, roofC: 0x5a5f6a, trim: 0xece4d0, band: 1, base: 1, extraZ: 18, steps: 1, seed: 5 });
  const tx = 15; const stone = 0xd9cdb0;
  v.box(tx, 9, 0, tx + 12, 21, 28, (x, y, z) => (z > 18 && z < 24 && (x === tx || x === tx + 11 || y === 9 || y === 20) && (x + y) % 3 === 0) ? 0x23262e : 0xd2b783);
  v.box(tx - 1, 8, 27, tx + 13, 22, 29, stone);
  for (let k = 0; k < 6; k++) v.box(tx + k, 9 + k, 29 + k, tx + 12 - k, 21 - k, 30 + k, 0x5a5f6a);
  return v;
}
function trees() {
  const out = {};
  const leaf = (a, b, c, s) => speck([[a, 3], [b, 5], [c, 2]], s);
  const broad = (r, h, cols, seed) => {
    const S = r * 2 + 6, c = S / 2, v = new Vox(S, S, h + 3), cr = Math.round(r * .8);
    v.cyl(c, c, 0, h - cr, 1.4, 0x5e432c);
    const f = leaf(cols[0], cols[1], cols[2], seed);
    v.ell(c, c, h - cr, r, r, cr, f);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + seed, d = r * .45; v.ell(c + Math.cos(a) * d, c + Math.sin(a) * d, h - cr - 1 + (i & 1) * 2, r * .62, r * .62, cr * .7, f); }
    return v;
  };
  const pine = (r, h, seed) => {
    const S = r * 2 + 3, c = S / 2, v = new Vox(S, S, h + 1), f = leaf(0x1f4a34, 0x2b6040, 0x3d7a4c, seed);
    v.cyl(c, c, 0, 5, 1.2, 0x5a3c27);
    for (let t = 0; t < 4; t++) { const z0 = 4 + t * (h - 4) / 4 | 0, rb = r * (1 - t * .2); v.cyl(c, c, z0, Math.min(h + 1, z0 + (h - 4) / 3 | 0), tt => rb * (1 - tt * .9) + .5, f); }
    return v;
  };
  out.oak = [broad(8, 22, [0x2f6a34, 0x3f8443, 0x5a9e4a], 1), broad(10, 26, [0x356f36, 0x47883f, 0x63a24c], 2), broad(7, 19, [0x2f6a34, 0x3f8443, 0x5a9e4a], 3)];
  out.maple = [broad(8, 21, [0xb5452b, 0xd8662f, 0xeaa03a], 4), broad(9, 23, [0xc9822a, 0xe4a93a, 0xf2cd5a], 5)];
  out.pine = [pine(6, 26, 6), pine(7, 30, 7)];
  return out;
}
// Posts are 2 voxels thick: a 1-voxel post gets squashed to under a pixel by the camera tilt and vanishes.
// The Basilica: a long nave running north-south, a tall spire at the south end, stained glass.
function basilica() {
  const W = 22, D = 44, H = 18, v = new Vox(W + 2, D + 6, 74), brick = speck([[0xe6d3a8, 6], [0xd8c495, 2], [0xf0e2bd, 2]], 31);
  v.box(1, 1, 0, W + 1, D + 1, H, brick);
  const glass = [0x2f5fb8, 0xc8442f, 0xe2b52a, 0x2f8f6e];
  v.paint((x, y, z, c, top, side) => {
    if (top || !side || z < 3 || z > H - 3) return null;
    const onSide = x === 1 || x === W;
    if (onSide && (y - 2) % 6 < 2 && y > 2 && y < D - 1) return [glass[(y + z) % 4], 2];
    return null;
  });
  for (let k = 0; ; k++) { const xa = k, xb = W + 1 - k; if (xa > xb) break; v.box(xa, 0, H + k, xb + 1, D + 2, H + k + 1, (x, y, z) => ((y + z) % 4 === 0) ? 0x4b5664 : 0x55606e); }
  // the front tower and spire (south end)
  const tx0 = 7, tx1 = 17, ty0 = D - 6, ty1 = D + 5;
  v.box(tx0, ty0, 0, tx1, ty1, 40, (x, y, z) => (z > 30 && z < 37 && (x + y) % 3 === 0) ? 0x23262e : 0xe6d3a8);
  for (let z = 40; z < 68; z++) { const r = 5.2 * (1 - (z - 40) / 28) + .4; v.cyl(12, ty0 + 5.5, z, z + 1, r, (x, y) => ((x + y + z) % 5 === 0) ? 0x4b5664 : 0x55606e); }
  v.box(11, ty0 + 5, 68, 13, ty0 + 6, 74, 0xf2c23c); v.box(10, ty0 + 5, 71, 14, ty0 + 6, 72, 0xf2c23c);
  v.box(10, ty1 - 1, 0, 14, ty1, 8, 0x4a3324); v.box(11, ty1 - 1, 9, 13, ty1, 13, [0x2f5fb8, 0xc8442f][0], 2);
  v.box(8, ty1, 0, 16, ty1 + 1, 1, 0xd8d2c4);
  return v;
}
// Mendoza College of Business: buff brick with limestone bands, two tall A-frame
// slate roofs on the wings, a lower glassy middle and a limestone entrance tower.
const BUFF = speck([[0xd9c08e, 6], [0xcdb27e, 2], [0xe3cc9c, 2]], 41), LIME = 0xe8e1d0, SLATE = 0x5a5f6a;
function mendozaBuilding() {
  const W = 62, D = 30, H = 16, v = new Vox(W + 2, D + 6, 46);
  v.box(1, 1, 0, W + 1, D + 1, H, BUFF);
  v.box(1, 1, 0, W + 1, D + 1, 1, LIME); v.box(1, 1, 5, W + 1, D + 1, 6, LIME); v.box(1, 1, H - 1, W + 1, D + 1, H, LIME);
  v.paint((x, y, z, c, top, side) => {
    if (top || !side || z < 2 || z > H - 3 || z === 5) return null;
    const onX = y === 1 || y === D, onY = x === 1 || x === W; if (onX === onY) return null;
    const u = onX ? x : y, fz = z < 5 ? z - 2 : z - 7;
    if (fz >= 0 && fz < 3 && u % 4 < 2 && u > 2 && u < (onX ? W - 1 : D - 1)) return [GLASS, 2];
    return null;
  });
  // the two A-frame wings: ridge runs front to back, so the "A" faces the quad
  for (const [x0, x1] of [[1, 19], [44, 62]]) {
    for (let k = 0; ; k++) {
      const xa = x0 + Math.floor(k / 1.7), xb = x1 - Math.floor(k / 1.7); if (xa > xb) break;
      v.box(xa, 0, H + k, xb + 1, D + 2, H + k + 1, (x, y, z) => ((x + z) % 4 === 0) ? shade(SLATE, .88) : SLATE);
    }
    const mid = Math.floor((x0 + x1) / 2);
    v.box(mid, D + 1, H, mid + 2, D + 2, H + 13, BUFF);          // brick strip up the front of the "A"
    v.box(mid, 0, H, mid + 2, 1, H + 13, BUFF);
  }
  // lower middle: a clerestory of glass under a flat roof
  v.box(20, 6, H, 44, 25, H + 5, (x, y, z) => (z < H + 4 && (x % 3 || y === 6 || y === 24)) ? GLASS : LIME, 1);
  v.paint((x, y, z, c) => c === GLASS && z >= H ? [GLASS, 2] : null);
  v.box(20, 6, H + 5, 44, 25, H + 6, 0x8e8778);
  // limestone entrance tower with a tall glass bay
  const tx = 27;
  v.box(tx, D - 2, 0, tx + 10, D + 5, H + 8, LIME);
  v.box(tx + 3, D + 4, 5, tx + 7, D + 5, H + 6, GLASS, 2);
  v.box(tx + 3, D + 4, 0, tx + 7, D + 5, 5, 0x4a3324);
  v.box(tx + 4, D + 4, 3, tx + 6, D + 5, 4, 0xffd77a, 2);
  v.box(tx - 1, D + 5, 0, tx + 11, D + 6, 1, 0xd8d2c4);
  return v;
}
function washingtonHall() {
  const v = vBuilding({ w: 30, d: 20, wallH: 16, roof: 'gable', pitch: 1.2, wall: 0xd9b98a, brick: 1, roofC: 0x55606e, trim: 0xf1e6cc, band: 1, base: 1, tallWindows: 1, winStep: 5, steps: 1, extraZ: 16, seed: 21 });
  // a slim corner tower with a pointed cap
  v.box(1, 1, 0, 8, 8, 28, (x, y, z) => (z > 20 && z < 25 && (x + y) % 3 === 0) ? 0x23262e : 0xd9b98a);
  for (let k = 0; k < 5; k++) v.box(1 + k, 1 + k, 28 + k, 8 - k, 8 - k, 29 + k, 0x55606e);
  return v;
}
// A bicycle, built like everything else: voxels. 17 long, 5 wide, 12 tall; it faces +x.
function bicycle(color) {
  const v = new Vox(17, 5, 12), tyre = 0x1b1b20, rim = 0xb8bec8, dark = 0x2b2b33, y = 2;
  const line = (x0, z0, x1, z1, c, yy = y) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 3); for (let k = 0; k <= n; k++) v.set(x0 + (x1 - x0) * k / n, yy, z0 + (z1 - z0) * k / n, c); };
  for (const cx of [3.5, 13]) {   // wheels: a thick tyre, a bright rim, a hub
    for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; v.set(cx + Math.cos(t) * 3.4, y, 3.6 + Math.sin(t) * 3.4, tyre); v.set(cx + Math.cos(t) * 2.4, y, 3.6 + Math.sin(t) * 2.4, rim); }
    v.set(cx, y, 3.6, dark);
  }
  const hubR = [3.5, 3.6], bb = [7.5, 3.4], seat = [6.6, 8.2], head = [11.6, 8.6], headLow = [11.9, 7], hubF = [13, 3.6];
  line(...hubR, ...bb, color); line(...hubR, ...seat, color); line(...bb, ...seat, color);   // the back triangle
  line(...seat, ...head, color); line(...bb, ...headLow, color); line(...head, ...headLow, color);   // top tube, down tube, head tube
  line(...headLow, ...hubF, color);   // the fork
  for (let yy = 1; yy <= 3; yy++) v.set(7.5, yy, 3.4, rim);   // the crank
  v.box(5, 1, 9, 8, 4, 10, 0x3a2a1c);   // the saddle
  line(11.6, 8.6, 11.2, 10, dark); v.box(11, 0, 10, 12, 5, 11, dark);   // stem and handlebars
  return v;
}
function lampPost() { const v = new Vox(6, 6, 17); v.box(2, 2, 0, 4, 4, 13, 0x2b2f3a); v.box(1, 1, 0, 5, 5, 1, 0x2b2f3a); v.box(1, 1, 13, 5, 5, 15, 0xfff1c4, 2); v.box(1, 1, 15, 5, 5, 16, 0x2b2f3a); v.box(2, 2, 16, 4, 4, 17, 0x2b2f3a); return v; }
function taxiSign() { const v = new Vox(4, 14, 22); v.box(1, 6, 0, 3, 8, 14, 0x2b2f3a); v.box(0, 1, 14, 4, 13, 21, (x, y, z) => (z === 14 || z === 20 || y === 1 || y === 12) ? 0x15171c : ((z === 17) && y > 2 && y < 11 && (y & 1) ? 0x15171c : 0xf2c230), 3); return v; }
function taxiCar() {
  const L = 26, W = 13, v = new Vox(L, W, 13), Y = 0xf2c230, K = 0x15171c, G = 0x2c3d57;
  v.box(0, 0, 1, L, W, 6, Y);
  for (const z of [0, 1, 2, 3, 4, 5]) { v.del(0, 0, z); v.del(0, W - 1, z); v.del(L - 1, 0, z); v.del(L - 1, W - 1, z); }
  for (let x = 1; x < L - 1; x++) for (const y of [0, W - 1]) v.set(x, y, 3, ((x >> 1) & 1) ? K : 0xf5f1e6);
  for (let z = 6; z < 10; z++) { const k = z - 6, xa = 6 + k, xb = 19 - k; for (let x = xa; x <= xb; x++) for (let y = 1; y < W - 1; y++) v.set(x, y, z, z === 9 ? Y : (x === xa || x === xb || y === 1 || y === W - 2) ? G : Y); }
  v.box(10, 4, 10, 15, 9, 12, (x, y, z) => z === 11 ? 0xf5f1e6 : K);
  for (const wx of [3, 18]) for (const y of [0, W - 1]) { v.box(wx, y, 0, wx + 5, y + 1, 3, K); v.set(wx + 2, y, 1, 0x9a9aa6); }
  for (const y of [1, 2, W - 3, W - 2]) { v.set(L - 1, y, 4, 0xfff2b0, 2); v.set(0, y, 4, 0xe0262c, 2); }
  return v;
}
function bench() { const v = new Vox(10, 4, 6); v.box(0, 0, 2, 10, 4, 3, 0x8a6240); v.box(0, 0, 3, 10, 1, 6, 0x8a6240); for (const x of [1, 8]) v.box(x, 0, 0, x + 1, 4, 2, 0x2b2b33); return v; }
function bush(seed, flower) { const v = new Vox(10, 10, 6); v.ell(5, 5, 1, 4.5, 4.5, 4, speck([[0x2f6a34, 3], [0x3f8443, 5], [0x5a9e4a, 2]], seed)); if (flower) v.paint((x, y, z, c, top) => top && hashf(x, y, seed) < .3 ? flower : null); return v; }

// ---------- people ----------
// Looks are interface data: change outfits here without touching the rules.
 const LOOKS = {
  joe:        { skin: 0xf0c8a0, hair: 0x1d1b1f, shirt: 0x2b3b5c, collar: 0x9cc0e8, pants: 0x3a3a44, shoes: 0x2a1d16, glasses: 1 },
  ackermann:  { skin: 0xe8b88c, hair: 0x8a8a90, shirt: 0x4b505c, tie: 0xc8442f, pants: 0x4b505c, shoes: 0x1a1a1f },
  freeman:    { skin: 0xc68e5e, hair: 0x1d1b1f, shirt: 0x0c2340, pants: 0xc9b88f, shoes: 0xf0ede4, cap: 0x0c2340, brim: 0xc99700 },
  fatherbob:  { skin: 0xf0c8a0, hair: 0xe3c46a, shirt: 0x1b1b20, collar: 0xf5f5f5, pants: 0x1b1b20, shoes: 0x111114, glasses: 1 },
  roommate:   { skin: 0x8a5a3c, hair: 0x1a1a1f, shirt: 0x3f8a4f, pants: 0x3a5a8a, shoes: 0xf0ede4 },
  leprechaun: { skin: 0xf0c8a0, hair: 0xd96a2a, beard: 0xd96a2a, shirt: 0x2f8f3e, pants: 0x2f8f3e, shoes: 0x1a1a1f, tophat: 0x2f8f3e, buckle: 0xe2b52a },
  montana:    { skin: 0xf3d0b0, hair: 0xd8b86a, shirt: 0x0c2340, pants: 0xc9a227, shoes: 0xf0ede4, big: 1, number: 0xf2c230 },
  footballers: { skin: 0x8a5a3c, hair: 0x1a1a1f, shirt: 0x0c2340, pants: 0xc9a227, shoes: 0xf0ede4, big: 1, number: 0xf0ede4 },
  irishguard: { skin: 0xf0c8a0, hair: 0x5a3a24, shirt: 0xb3262e, pants: 0x2f6a44, shoes: 0x111114, tophat: 0x15151a, buckle: 0x15151a, tall: 1 },
  gipper:     { skin: 0xdcf7ea, hair: 0xc0ecd8, shirt: 0x8fd8b8, pants: 0x7fc8a8, shoes: 0x6fb898, number: 0xeafff6, cap: 0xa8dcc4, brim: 0xa8dcc4, ghost: 1, mist: '#c8f5e0' },
  sorin:      { skin: 0xece6ff, hair: 0xf6f2ff, beard: 0xf6f2ff, shirt: 0xb3a4e0, pants: 0xb3a4e0, shoes: 0x9a8cd0, collar: 0xf6f2ff, ghost: 1, mist: '#e2d8ff' },
  bandmember: { skin: 0xf3d0b0, hair: 0xe8c862, long: 1, shirt: 0x0c2340, pants: 0x0c2340, shoes: 0x111114, shako: 0x0c2340, plume: 0xf2c230, trim: 0xe2b52a, braid: 0xe2b52a, trumpet: 0xf2c23c, gloves: 0xf5f5f5 },
  miamifan:   { skin: 0x6e4630, hair: 0xe8c862, long: 1, shirt: 0xf47321, pants: 0x005030, shoes: 0xf0ede4, cap: 0x005030, brim: 0xf47321, glasses: 1, chain: 0xf2c23c },
  fatherpete: { skin: 0xf0c8a0, hair: 0x7a6a5a, bald: 1, shirt: 0x1b1b20, collar: 0xf5f5f5, pants: 0x1b1b20, shoes: 0x111114 },
  usher:      { skin: 0xe8b88c, hair: 0xb8b8bc, shirt: 0xd9a92a, pants: 0x8a7a5a, shoes: 0x2a1d16, cap: 0x0c2340, brim: 0x0c2340, glasses: 1 },
  ndpd:       { skin: 0xc68e5e, hair: 0x1d1b1f, long: 1, shirt: 0x1c2b4a, pants: 0x1c2b4a, shoes: 0x111114, cap: 0x1c2b4a, brim: 0x111114, tie: 0xe2b52a },
  servicedog: { animal: 'dog', fur: 0xd9a45a, vest: 0xc8442f },
  uscfan:     { skin: 0xf0c8a0, hair: 0xd9b45a, long: 1, shirt: 0x990000, pants: 0x3a3a44, shoes: 0xf0ede4, cap: 0xffcc00, brim: 0x990000 },
  tommendoza: { skin: 0xf0c8a0, hair: 0xd8d4cc, shirt: 0x1c2b4a, collar: 0xf0ede4, tie: 0xc99700, pocket: 0xc99700, pants: 0x1c2b4a, shoes: 0x111114 },   // silver hair, navy suit, gold tie
  cdonovan:   { skin: 0xf3d0b0, hair: 0xc9a06a, shirt: 0x6b2f4a, collar: 0xf0ede4, pants: 0x2b2b33, shoes: 0x111114, long: 1 },
  waddell:    { skin: 0xf3d0b0, hair: 0x7a4a2a, long: true, shirt: 0x2f7f8f, pants: 0x2b2b33, shoes: 0x1a1a1f },
  wendelborn: { skin: 0xf0c8a0, hair: 0x6a4a2c, shirt: 0x0c2340, tie: 0xc99700, pants: 0x3a3f4a, shoes: 0x1a1a1f },
  olsen:      { skin: 0xf3d0b0, hair: 0x8a6a4c, shirt: 0x1c2b4a, collar: 0xe8e1d0, pants: 0xc9b88f, shoes: 0x2a1d16 },
  reed:       { skin: 0xf3d0b0, hair: 0xf3d0b0, bald: 1, glasses: 1, shirt: 0x7a4e2a, collar: 0xf0ede4, tie: 0x0c2340, pocket: 0xe2b52a, pants: 0x4a3a2c, shoes: 0x2a1d16, cap: 0x0c2340, brim: 0x0c2340, capLogo: 0xe2b52a },   // fully bald (hair drawn in skin colour), glasses, brown blazer, tie, pocket square, ball cap
  angst:      { skin: 0xf0c8a0, hair: 0x3a2618, shirt: 0x2e6f6a, collar: 0xf0ede4, pants: 0x2b2b33, shoes: 0x111114, long: 1 },
  battalio:   { skin: 0xf0c8a0, hair: 0x5a3a24, shirt: 0x6a6f7a, collar: 0xf0ede4, pants: 0x3a3a44, shoes: 0x2a1d16, glasses: 1 },
  rockne:     { skin: 0xdbeeff, hair: 0xc0d8f0, shirt: 0xa8c8e8, pants: 0x8fb0d8, shoes: 0x7fa0c8, cap: 0xb8d4ee, brim: 0xb8d4ee, ghost: 1 },
};
const AVATAR_OPTIONS = {
  shirt: [0x0c2340, 0xc99700, 0x2f8f3e, 0xf0ede4, 0xc8442f, 0x8a8f99],
  pants: [0x3a5a8a, 0x2b2b33, 0xc9b88f, 0x8a8f99, 0x2f6f3e, 0x7a2a3a],
  hatColor: [0x0c2340, 0xc99700, 0x2f8f3e, 0xf0ede4, 0xc8442f, 0x2b2b33],
  pack: [0x0c2340, 0xc99700, 0x2f8f3e, 0xc8442f, 0x6a4a9a],
  hairstyles: [['short', 'Short'], ['long', 'Long'], ['bob', 'Bob'], ['bun', 'Bun'], ['pony', 'Ponytail'], ['curly', 'Curly'], ['buzz', 'Buzz']],
  bottoms: [['pants', 'Pants'], ['shorts', 'Shorts'], ['skirt', 'Skirt']],
  hats: [['none', 'None'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['bucket', 'Bucket']],
  eyes: [['none', 'None'], ['glasses', 'Glasses'], ['shades', 'Sunglasses']],
  hair:  [0x1d1b1f, 0x5a3a24, 0xd9b45a, 0xb34a2a, 0x8a8a90, 0x2f4f8a],
  skin:  [0xf3d0b0, 0xe0b088, 0xb07a4e, 0x6e4630],
};
// People: small and round, with big heads, two dot eyes and rosy cheeks.
// Front of the body is +x; the body is centred on y = 6.
function mixC(a, b, t) { const m = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (m(16) << 16) | (m(8) << 8) | m(0); }
function vPerson(L, frame) { return vPersonCore(L, frame); }
function vPersonCore(L, frame) {
  // the player's own choices (hat style and color, hairstyle) become the same parts the townsfolk use
  if (L.hat && L.hat !== 'none') L = { ...L, ...(L.hat === 'cap' ? { cap: L.hatColor, brim: shade(L.hatColor, .8) } : L.hat === 'beanie' ? { beanie: L.hatColor, cuff: shade(L.hatColor, .85), pom: 0xf0ede4 } : { bucket: L.hatColor }) };
  const hs = L.hs || (L.long ? 'long' : 'short');
  const v = new Vox(9, 13, 25), step = frame === 1 ? 1 : frame === 2 ? -1 : 0, b = L.big ? 1 : 0, INK = 0x1b1b20;
  const corners = (x0, y0, x1, y1, z0, z1) => { for (let z = z0; z < z1; z++) for (const x of [x0, x1 - 1]) for (const y of [y0, y1 - 1]) v.del(x, y, z); };
  // short legs and round shoes
  const legs = L.bottom === 'skirt' || L.bottom === 'shorts' ? L.skin : L.pants;
  for (const [y0, s] of [[4, step], [7, -step]]) { v.box(3 + s, y0, 1, 5 + s, y0 + 2, 4, legs); if (L.bottom === 'shorts') v.box(3 + s, y0, 3, 5 + s, y0 + 2, 4, L.pants); v.box(3 + s, y0, 0, 6 + s, y0 + 2, 1, L.shoes); }
  // a soft, rounded body (football players are a size bigger)
  v.box(2, 3 - b, 4, 6, 10 + b, 10, L.shirt); corners(2, 3 - b, 6, 10 + b, 9, 10);
  if (L.bottom === 'skirt') { v.box(2, 3, 4, 6, 10, 6, L.pants); v.box(1, 2, 2, 7, 11, 4, L.pants); corners(1, 2, 7, 11, 2, 4); }   // a skirt from the waist, flaring out at the hem
  if (L.pack) {   // a backpack on the back (-x), with shoulder straps and a front pocket
    const P = L.pack, D = shade(P, .72); v.box(0, 4, 4, 2, 9, 10, P); v.box(0, 5, 5, 1, 8, 8, D); v.set(0, 6, 9, D);
    for (const y of [4, 8]) { v.box(2, y, 9, 6, y + 1, 10, D); v.set(5, y, 8, D); }
  }
  if (L.trumpet) {   // arms forward, playing
    for (const y of [2, 10]) { v.box(3, y, 7, 7, y + 1, 9, L.shirt); v.set(7, y, 8, L.gloves || L.skin); }
    const T = L.trumpet; v.box(6, 6, 10, 9, 7, 11, T); v.box(8, 5, 9, 9, 8, 12, T); v.set(7, 6, 10, shade(T, .75));
  } else for (const [y, s] of [[2 - b, -step], [10 + b, step]]) { v.box(3 + s, y, 5, 5 + s, y + 1, 10, L.shirt); v.box(3 + s, y, 4, 5 + s, y + 1, 5, L.gloves || L.skin); }
  if (L.braid) { for (const z of [5, 7, 9]) v.set(5, 6, z, L.braid); v.box(2, 3, 9, 6, 4, 10, L.braid); v.box(2, 9, 9, 6, 10, 10, L.braid); }
  if (L.chain) { v.set(5, 5, 9, L.chain); v.set(5, 7, 9, L.chain); v.set(5, 6, 8, L.chain); }
  if (L.number) { v.box(2, 5, 5, 3, 6, 9, L.number); v.box(2, 7, 5, 3, 8, 9, L.number); v.set(2, 6, 8, L.number); v.set(2, 6, 5, L.number); }
  if (L.collar) { v.set(5, 5, 9, L.collar); v.set(5, 7, 9, L.collar); v.set(5, 6, 9, L.collar); }
  if (L.tie) for (let z = 5; z < 9; z++) v.set(5, 6, z, L.tie);
  if (L.pocket) v.set(5, 8, 8, L.pocket);
  // a big round head
  v.box(1, 2, 10, 7, 11, 16, L.skin);
  // face: two dot eyes, rosy cheeks, a tiny mouth
  const cheek = mixC(L.skin, 0xff7a86, L.ghost ? .15 : .35);
  for (const y of [4, 8]) { v.set(6, y, 12, INK); v.set(6, y, 13, INK); }
  v.set(6, 3, 11, cheek); v.set(6, 9, 11, cheek);
  v.set(6, 6, 11, L.ghost ? shade(L.skin, .8) : mixC(L.skin, 0x8a2f3a, .55));
  if (L.shades) { for (const y0 of [3, 7]) v.box(6, y0, 12, 7, y0 + 3, 14, INK); v.set(6, 6, 13, INK); v.set(6, 4, 13, 0x5a6a80); v.set(6, 8, 13, 0x5a6a80); }   // sunglasses
  else if (L.glasses) { const G = 0x4a4652; for (const y of [3, 5, 7, 9]) v.set(6, y, 13, G); v.set(6, 6, 13, G); for (const y of [4, 8]) v.set(6, y, 14, G); }   // thin frames around the eyes
  // hair
  if (L.bald) { v.box(1, 2, 12, 3, 11, 15, L.hair); v.box(1, 2, 12, 5, 3, 14, L.hair); v.box(1, 10, 12, 5, 11, 14, L.hair); }
  else if (hs === 'buzz') { v.box(1, 2, 16, 7, 11, 17, L.hair); v.box(1, 2, 12, 2, 11, 16, L.hair); v.box(1, 2, 14, 5, 3, 16, L.hair); v.box(1, 10, 14, 5, 11, 16, L.hair); }   // close-cropped
  else if (hs === 'curly') {   // a big round cloud of curls
    const top = L.cap || L.beanie || L.bucket ? 16 : 19;   // flatter under a hat
    v.box(0, 1, 15, 6, 12, top, L.hair); v.box(0, 1, 10, 2, 12, 16, L.hair); v.box(1, 1, 11, 6, 2, 16, L.hair); v.box(1, 11, 11, 6, 12, 16, L.hair);
    for (const y of [3, 5, 7, 9]) v.set(6, y, 15, L.hair);   // curls falling over the forehead
    corners(0, 1, 6, 12, 15, top); if (top > 17) for (const [y, z] of [[3, 18], [6, 18], [9, 18], [1, 17], [11, 17]]) v.del(0, y, z);
  }
  else {
    v.box(1, 2, 15, 7, 11, 17, L.hair); v.box(1, 2, 11, 3, 11, 16, L.hair);
    v.box(1, 2, 13, 6, 3, 16, L.hair); v.box(1, 10, 13, 6, 11, 16, L.hair);
    v.set(6, 3, 14, L.hair); v.set(6, 4, 14, L.hair); v.set(6, 9, 14, L.hair);   // side-swept bangs
  }
  if (hs === 'long') { v.box(0, 2, 7, 2, 11, 16, L.hair); v.box(2, 1, 9, 6, 2, 15, L.hair); v.box(2, 11, 9, 6, 12, 15, L.hair); }
  if (hs === 'bun' && !(L.cap || L.beanie || L.bucket)) { v.box(2, 5, 17, 5, 8, 20, L.hair); corners(2, 5, 5, 8, 19, 20); }     // a top bun
  if (hs === 'pony') { v.box(0, 5, 9, 1, 8, 15, L.hair); v.box(0, 5, 14, 2, 8, 16, L.hair); v.set(0, 6, 8, L.hair); }   // a ponytail down the back
  if (hs === 'bob') { v.box(1, 1, 10, 6, 2, 15, L.hair); v.box(1, 11, 10, 6, 12, 15, L.hair); v.box(0, 2, 10, 2, 11, 16, L.hair); }   // chin-length
  if (L.beard) { v.box(5, 3, 10, 7, 10, 12, L.beard); v.set(6, 6, 11, shade(L.beard, .8)); }
  if (hs !== 'curly') corners(1, 2, 7, 11, 10, 17);
  // hats
  if (L.bucket) { v.box(0, 1, 15, 8, 12, 16, L.bucket); corners(0, 1, 8, 12, 15, 16); v.box(1, 2, 16, 7, 11, 18, L.bucket); corners(1, 2, 7, 11, 17, 18); v.box(1, 2, 16, 7, 11, 17, shade(L.bucket, .8)); }
  if (L.cap) { v.box(1, 2, 15, 7, 11, 18, L.cap); corners(1, 2, 7, 11, 17, 18); v.box(7, 3, 15, 8, 10, 16, L.brim || L.cap); if (L.capLogo) v.set(6, 6, 16, L.capLogo); }
  if (L.beanie) {
    v.box(1, 2, 16, 7, 11, 19, L.beanie); corners(1, 2, 7, 11, 18, 19); if (L.stripe) v.box(1, 2, 17, 7, 11, 18, L.stripe);
    v.box(1, 2, 15, 7, 11, 16, L.cuff || L.beanie); v.box(7, 3, 15, 8, 10, 16, L.cuff || L.beanie);
    if (L.pom) { v.box(3, 5, 19, 5, 8, 21, L.pom); } else v.set(4, 6, 19, L.cuff || L.beanie);
  }
  if (L.shako) { v.box(1, 2, 15, 7, 11, 16, L.trim); v.box(1, 2, 16, 7, 11, 20, L.shako); corners(1, 2, 7, 11, 15, 20); v.box(7, 3, 15, 8, 10, 16, INK); v.set(6, 6, 18, L.trim); v.box(3, 5, 20, 5, 8, 23, L.plume); v.set(4, 4, 22, L.plume); v.set(4, 8, 22, L.plume); }
  if (L.tall && L.tophat) { v.box(1, 2, 15, 7, 11, 23, L.tophat); corners(1, 2, 7, 11, 15, 23); }
  else if (L.tophat) { v.box(0, 1, 15, 8, 12, 16, L.tophat); corners(0, 1, 8, 12, 15, 16); v.box(1, 3, 16, 7, 10, 21, L.tophat); v.box(1, 3, 16, 7, 10, 17, INK); v.set(6, 6, 16, L.buckle); }
  return v;
}
// A dog, built the same way as everything else: boxes in a grid.
function vDog(L, frame) {
  const v = new Vox(14, 11, 12), s = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  for (const [x, y, d] of [[3, 3, s], [3, 6, -s], [9, 3, -s], [9, 6, s]]) v.box(x + d, y, 0, x + d + 2, y + 2, 4, L.fur);
  v.box(2, 3, 4, 12, 8, 8, L.fur);
  v.box(5, 3, 7, 10, 8, 9, L.vest); v.box(5, 2, 5, 10, 3, 8, L.vest); v.box(5, 8, 5, 10, 9, 8, L.vest);
  v.box(11, 4, 7, 14, 7, 11, L.fur); v.box(13, 5, 7, 14, 6, 8, 0x1b1b20); v.set(13, 4, 9, 0x1b1b20); v.set(13, 6, 9, 0x1b1b20);
  v.box(11, 3, 9, 12, 4, 12, shade(L.fur, .8)); v.box(11, 7, 9, 12, 8, 12, shade(L.fur, .8));
  v.box(0, 5, 7, 2, 6, 10, L.fur);
  return v;
}
const _people = {};
// ---------- idle life: who does what ----------
// Scenes: a person at one spot who stays put and does something there.
// Two people who roam alone and meet: how often they walk on together, for how long, and how long before either does it again.
const PAIR = { chance: .5, minT: 10, maxT: 18, cool: 70 };
const SCENES = { 'joe@mendoza@1': 'desk', 'wendelborn@dining': 'tea', 'ackermann@lake': 'fish' };
// What a person does when alone (people not listed pick the phone, the paper or a thought).
// Anyone else, alone, mostly shows what's on their mind (their own emotes), and sometimes checks a phone.
const every = (t, h, n, k) => Math.floor((t + h) / 8) % n < k;   // true for k of every n eight-second stretches
const cycle = (t, h, list) => list[Math.floor((t + h) / 8) % list.length];   // one thing for eight seconds, then the next
const SIGNATURE_ACT = {
  freeman: 'football', waddell: (t, h) => every(t, h, 3, 2) ? 'tennis' : 'think',
  joe: (t, h) => every(t, h, 2, 1) ? 'laptop' : 'think',
  reed: (t, h) => cycle(t, h, ['pullup', 'think', 'paper', 'think']),          // finance, and fitness
  battalio: (t, h) => cycle(t, h, ['pullup', 'think', 'paper', 'think']),
  olsen: (t, h) => cycle(t, h, ['megaphone', 'think', 'phone', 'think']),      // marketing
  cdonovan: (t, h) => cycle(t, h, ['calc', 'think']),                          // accounting
  ackermann: (t, h) => cycle(t, h, ['coin', 'think']),                         // finance: heads, $10 now; tails, $15 Friday
  tommendoza: (t, h) => cycle(t, h, ['phone', 'think']),
  fatherpete: (t, h) => cycle(t, h, ['candle', 'think']),
  angst: (t, h) => cycle(t, h, ['dance', 'think', 'think']),                   // and sometimes she dances
  fatherbob: (t, h) => cycle(t, h, ['dove', 'think']),
};
const human = L => !!L && !L.ghost && !L.animal;
const isPack = a => !!(a && a.id && a.id.includes('#'));
const hashStr = s => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 997;
function line(ctx, x0, y0, x1, y1, col) {   // a one-pixel line
  ctx.fillStyle = col; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
}
function bubble(ctx, x, y, w, h) {   // a white speech or thought bubble with a dark edge
  ctx.fillStyle = '#1b1d24'; ctx.fillRect(x, y - 1, w, 1); ctx.fillRect(x, y + h, w, 1); ctx.fillRect(x - 1, y, 1, h); ctx.fillRect(x + w, y, 1, h);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#1b1d24'; ctx.fillRect(x + 1, y + h + 1, 1, 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + h, 1, 1);
}
const FONT3 = { H: '101101111101101', A: '010101111101101', '?': '110001010000010', '$': '011110010011110', '{': '011010110010011', '}': '110010011010110', '<': '001010100010001', '>': '100010001010100', '/': '001001010100100', '1': '010110010010111', '0': '010101101101010', '!': '010010010000010' };
function glyph(ctx, s, x, y, col) { ctx.fillStyle = col; [...s].forEach((ch, i) => { const g = FONT3[ch]; if (g) for (let k = 0; k < 15; k++) if (g[k] === '1') ctx.fillRect(x + i * 4 + k % 3, y + Math.floor(k / 3), 1, 1); }); }
function heart(ctx, x, y, ph) { ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#ff5a8a'; ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 2, y, 1, 1); ctx.fillRect(x - 1 + 1, y + 1, 3, 1); ctx.fillRect(x + 1, y + 2, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 3, y, 1, 1); ctx.fillRect(x - 1, y + 1, 5, 1); ctx.globalAlpha = 1; }
function codeBits(ctx, x, y, t, h, many) {   // bits of code floating up: { } </> 01
  const bits = ['{}', '</>', '01', '$'];
  for (let k = 0; k < (many ? 2 : 1); k++) { const ph = (t * .45 + k / 2 + h * .01) % 1, s = bits[(Math.floor(t * .45 + k / 2 + h) + k) % bits.length];
    ctx.globalAlpha = Math.min(1, (1 - ph) * 1.6); glyph(ctx, s, Math.round(x + 2 + Math.sin(ph * 5 + k * 3) * 3 - s.length * 2), Math.round(y - ph * 12), k ? '#e2b52a' : '#5ee08a'); }
  ctx.globalAlpha = 1;
}
// ---------- moods: little pictures in a speech bubble, so you can tell who is talking about what ----------
const PAL = { k: '#1b1d24', g: '#2f9d55', G: '#5ee08a', r: '#d8402f', y: '#e2b52a', Y: '#ffd257', b: '#1f5fae', B: '#7fd0ff', s: '#8a8f99', n: '#7a4524', N: '#c98a4a', p: '#ff5a8a', o: '#e8b04a', w: '#ffffff', v: '#3b3e48', m: '#c8322a' };
const ICONS = {
  computer: ['.kkkkkkk', '.kGGGGGk', '.kGkGGGk', '.kkkkkkk', '...sss..'],
  code: ['.k.....k.', 'k..gGg..k', 'k.......k', 'k..gGg..k', '.k.....k.'],
  money: ['.ggg.', 'g.g..', '.ggg.', '..g.g', '.ggg.'],
  fish: ['...ss...', '.ssssss.s', 'sksssssss', '.ssssss.s', '...ss...'],
  hourglass: ['yyyyy', '.kYk.', '..Y..', '.kYk.', 'yyyyy'],
  football: ['...nnn...', '.nnwnwnn.', 'nnwwwwwnn', 'wnnnnnnnw', '.nnnnnnn.', '...nnn...'],
  star: ['...y...', '..yYy..', 'yyyyyyy', '.yyYyy.', '.yy.yy.'],
  heart: ['.pp.pp.', 'ppppppp', '.ppppp.', '..ppp..', '...p...'],
  dome: ['...y...', '..yYy..', '.yyyyy.', '.sksks.', 'sssssss'],
  sun: ['y.y.y', '.YYY.', 'yYYYy', '.YYY.', 'y.y.y'],
  candle: ['..o..', '..Y..', '.NNN.', '.NNN.', 'sssss'],
  briefcase: ['..kkk..', 'nnnnnnn', 'nnnyynn', 'nnnnnnn', 'nnnnnnn'],
  bulb: ['.YYY.', 'YYYYY', 'YYYYY', '.YYY.', '.sss.'],
  camera: ['.kk....', 'kkkkkkk', 'kksBskk', 'kkkkkkk'],
  up: ['....ggg', '.....gg', '...g.g.', 'g.g....', '.g.....'],
  down: ['r......', '.r.r...', '...r.r.', '.....rr', '....rrr'],
  globe: ['.bgb.', 'bgggb', 'bbgbb', 'bgbbb', '.bbb.'],
  calculator: ['kkkkk', 'kGGGk', 'ksksk', 'ksksk', 'kkkkk'],
  bell: ['...bb...', '..b..b..', '.b....b.', 'b......b', 'kkkkkkkk'],
  bars: ['......r', '....g.r', '..b.g.r', '..b.g.r', 'kkkkkkk'],
  tea: ['.s.s..', 'yyyyy.', 'wwwwwk', 'wwwww.', '.sss..'].map(r => r.replace(/w/g, 'B')),
  book: ['bbb.mmm', 'bsb.msm', 'bbbkmmm', 'bbb.mmm'],
  question: ['.bbb.', 'b...b', '..bb.', '.....', '..b..'],
  aplus: ['.m......', 'm.m..g..', 'mmm.ggg.', 'm.m..g..', 'm.m.....'],
  ticket: ['yyyyyyy', 'yykykyy', 'yyyyyyy'],
  coffee: ['.s.s..', '......', 'nnnnn.', 'NNNNNk', 'NNNNN.', '.NNN..'],
  note: ['..kkkk', '..k..k', '..k..k', 'kkk.kk', 'kk..kk'],
  pizza: ['ooooooo', '.oroor.', '..ooo..', '..oro..', '...o...'],
  tube: ['.s.', '.s.', 'sGs', 'sGs', '.s.'],
  clover: ['.gg.gg.', 'gGgggGg', '.gg.gg.', 'gGg.gGg', '.gg.gg.', '...g...'],
  gpa: ['b.b..bbb', 'b.b..b.b', 'bbb..b.b', '..b..b.b', '..b.kbbb'],
  ai: ['.m..bbb', 'm.m..b.', 'mmm..b.', 'm.m..b.', 'm.m.bbb'],
  nd: ['y...y.yyy.', 'yy..y.y..y', 'y.y.y.y..y', 'y..yy.y..y', 'y...y.yyy.'],
  pct: ['yy...b', 'yy..b.', '...b..', '..b.gg', '.b..gg'],
  helmet: ['..yyyy.', '.yyyyyy', 'yyyy.kk', 'yyyyk..', '.yy.kkk'],
  trophy: ['yyyyy', 'yYYYy', '.yYy.', '..y..', '.yyy.'],
  whistle: ['.sss..', 'sssssk', 'ssss.k', '.ss...'],
  gradcap: ['...k...', '.kkkkk.', 'kkkkkkk', '..kkk.y', '..kkk.y'],
  sheet: ['kkkkkkk', 'kGkGkGk', 'kkkkkkk', 'kGkGkGk', 'kkkkkkk'],
  megaphone: ['....r', '..rrr', 'krrrr', '..rrr', '....r'],
  coin: ['.yyy.', 'yYyYy', 'yyYyy', 'yYyYy', '.yyy.'],
  sweat: ['..B..', '.BBB.', 'BBBBB', 'BBBBB', '.BBB.'],
  smile: ['.yyyyy.', 'yykykyy', 'yyyyyyy', 'ykyyyky', '.ykkky.'],
  badge: ['.yyyyy.', 'yybbbyy', 'yybYbyy', '.ybbby.', '..yyy..'],
  dog: ['n...n..', 'nn.nn..', 'nnnnnk.', 'nnnnnnn', '.n...n.'],
  smile: ['.yyyyy.', 'yYkYkYy', 'yYYYYYy', 'ykYYYky', 'yYkkkYy', '.yyyyy.'],
  cool: ['.yyyyy.', 'ykkYkky', 'ykkYkky', 'yYYYYYy', 'yYYkkYy', '.yyyyy.'],
  laugh: ['.yyyyy.', 'ykYYYky', 'yYkYkYy', 'yYYYYYy', 'ykkkkky', '.ykmky.'],
  wink: ['.yyyyy.', 'yYkYYYy', 'yYkYkky', 'yYYYYYy', 'yYkkkYy', '.yyyyy.'],
  hearteyes: ['.yyyyy.', 'ypYYYpy', 'yppYppy', 'yYYYYYy', 'yYkkkYy', '.yyyyy.'],
  stareyes: ['.yyyyy.', 'yoYYYoy', 'yooYooy', 'yYYYYYy', 'ykYYYky', '.ykkky.'],
  wow: ['.yyyyy.', 'yYkYkYy', 'yYYYYYy', 'yYYkYYy', 'yYkYkYy', '.yykyy.'],
  sleepy: ['.yyyyy.', 'yYYYYYy', 'ykkYkky', 'yYYYYYy', 'yYYkYYy', '.yyyyy.'],
  nerd: ['.yyyyy.', 'kkkYkkk', 'kBkkkBk', 'yYYYYYy', 'yYkkkYy', '.yyyyy.'],
  moneyface: ['.yyyyy.', 'ygYYYgy', 'yggYggy', 'yYYYYYy', 'ykkkkky', '.yyyyy.'],
  fire: ['..o....', '.oo.o..', '.oYoo..', 'ooYYoo.', 'oYYYYo.', '.oooo..'],
  thumbs: ['..Y...', '..YY..', 'YYYYYk', 'YYYYYk', 'YYYYk.'],
  gheart: ['.gg.gg.', 'gGgggGg', '.ggggg.', '..ggg..', '...g...'],
  ha: null,   // drawn as letters
};
// What each person has on their mind (anyone not listed: everyday student things).
const MOODS = {
  joe: ['code', 'computer', 'ai', 'bulb', 'nerd', 'cool'],                     // Python and AI
  waddell: ['bell', 'pct', 'bars', 'nerd', 'wow'],                             // stats
  reed: ['up', 'down', 'cool', 'coin', 'fire'],                   // the market (and the pull-up bar)
  ackermann: ['money', 'hourglass', 'sheet', 'fish', 'cool', 'wink'],     // $10 now or $15 later; Fridays at the lake
  cdonovan: ['calculator', 'sheet', 'money', 'nerd', 'smile'],                 // accounting
  battalio: ['aplus', 'gpa', 'question', 'wink', 'fire'],                      // pop quizzes (and pull-ups)
  wendelborn: ['gradcap', 'tea', 'book', 'gpa', 'smile'],                      // advising
  tommendoza: ['briefcase', 'money', 'trophy', 'nd', 'cool'],                  // the business school's namesake
  olsen: ['megaphone', 'camera', 'heart', 'stareyes', 'laugh'],                // marketing
  angst: ['globe', 'bulb', 'heart', 'smile'],                                  // impact consulting
  freeman: ['helmet', 'whistle', 'trophy', 'fire', 'cool'],                    // the coach
  fatherbob: ['dome', 'nd', 'heart', 'sun', 'smile'],                          // the president
  fatherpete: ['candle', 'heart', 'clover', 'sun', 'smile'],                   // campus ministry
  leprechaun: ['clover', 'coin', 'note', 'wink', 'laugh'],                     // luck of the Irish
  usher: ['ticket', 'helmet', 'smile', 'hearteyes'], ndpd: ['badge', 'whistle', 'coffee', 'cool'], bandmember: ['note', 'nd', 'laugh', 'stareyes'],
  irishguard: ['note', 'clover', 'nd', 'cool'], uscfan: ['sweat', 'football', 'gheart', 'wow'], miamifan: ['sweat', 'sun', 'gheart', 'wow'],
  roommate: ['tube', 'pizza', 'gpa', 'coffee', 'sleepy', 'laugh'],            // a chemistry major
  footballers: ['helmet', 'football', 'pizza', 'trophy', 'fire', 'cool'], montana: ['trophy', 'helmet', 'nd', 'cool', 'stareyes'], servicedog: ['dog', 'heart', 'hearteyes'],
};
const EVERYDAY = ['heart', 'coffee', 'pizza', 'sun', 'book', 'football', 'smile', 'laugh', 'cool', 'sleepy', 'wink'];
const THINK_ICONS = ['question', 'bulb', 'football', 'coffee', 'pizza', 'money'];
function mood(base, t, h) { const L = MOODS[base] || EVERYDAY; return L[(Math.floor((t + h) / 3.1) + h) % L.length]; }
const prand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // a repeatable random number for n
// Things two people do together now and then while chatting.
const MOMENTS = ['laugh', 'highfive', 'wow', 'love', 'idea', 'thumbs', 'cheers', 'music'];
// A football: pointed at both ends, white laces on top. tilt 1: turned on its side (it tumbles in the air).
function drawFootball(ctx, x, y, tilt) {
  const rows = tilt ? ['...nn', '..nwn', '.nwn.', 'nwn..', 'nn...'] : ['.nnnnn.', 'nnwwwnn', 'nnnnnnn', '.nnnnn.'];
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { ctx.fillStyle = ch === 'w' ? '#ffffff' : (j === 0 && !tilt ? '#9a5a30' : '#7a4524'); ctx.fillRect(x - 3 + i, y - 1 + j, 1, 1); } }));
  if (!tilt) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3, y + 1, 1, 1); ctx.fillRect(x + 3, y + 1, 1, 1); }   // the white stripes near the tips
}
const pullLift = (t, h) => Math.round(Math.abs(Math.sin((t + h) * 2.4)) * 6);
// One icon on its own (no bubble), for things that fly out of props.
function moodIcon(ctx, x, y, name, alpha = 1) { const rows = ICONS[name]; ctx.globalAlpha = Math.max(0, alpha); rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { ctx.fillStyle = PAL[ch]; ctx.fillRect(x + i, y + j, 1, 1); } })); ctx.globalAlpha = 1; }
// The big heart after a good interaction: pops in, pulses, floats up and fades.
const BIG_HEART = ['.XXX...XXX.', 'XXHXX.XXXXX', 'XHXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....'];
function bigHeart(ctx, x, y, age, col) {
  const [C, D, H] = col === 'green' ? ['#2f9d55', '#1d6a38', '#9ff0b8'] : ['#e8283c', '#9a1426', '#ffc2c8'];
  const s = age < .25 ? age / .25 : 1 + Math.sin(age * 10) * .08 * Math.max(0, 1 - age), rise = Math.round(age * 6), fade = age > 2 ? 1 - (age - 2) / .6 : 1;
  ctx.globalAlpha = Math.max(0, fade);
  const px = Math.max(1, Math.round(s * 2)) / 2;   // 1 or 1.5 or 2 screen pixels per heart pixel
  const W = BIG_HEART[0].length * px, X0 = Math.round(x - W / 2), Y0 = Math.round(y - BIG_HEART.length * px - rise);
  BIG_HEART.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; ctx.fillStyle = ch === 'H' ? H : C; ctx.fillRect(X0 + Math.floor(i * px), Y0 + Math.floor(j * px), Math.ceil(px), Math.ceil(px)); }));
  ctx.fillStyle = D; for (let i = 0; i < 4; i++) ctx.fillRect(X0 + Math.floor((3 + i) * px), Y0 + Math.floor((7 + Math.floor(i / 2)) * px) , 1, 1);
  if (age < 1.2) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + age, r = 6 + age * 14; ctx.fillStyle = k % 2 ? H : C; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 8 - rise + Math.sin(a) * r * .7), 1, 1); }   // a little burst
  ctx.globalAlpha = 1;
}
// A speech bubble just big enough for one little picture. x, y: the bubble's bottom-left, above the speaker's head.
function moodBubble(ctx, x, y, name) {
  const rows = ICONS[name] || ICONS.question, w = Math.max(...rows.map(r => r.length)), hh = rows.length;
  bubble(ctx, x, y - hh - 3, w + 3, hh + 2);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { ctx.fillStyle = PAL[ch]; ctx.fillRect(x + 2 + i, y - hh - 2 + j, 1, 1); } }));
}
// A newspaper held up to read, with a masthead, a headline, a photo and columns. Now and then a page turns.
// From behind (away) you see the inside pages around the reader's head. Prof. Reed reads a salmon-pink financial paper.
function drawPaper(ctx, x, y, t, h, away, pink, skin) {
  const P = pink ? '#f6d2bd' : '#f3efe2', D = pink ? '#d9ad97' : '#d3ccb6', INK = '#3b3e48', L = '#8f8a7c', X = x - 8, Y = y - 16 + ((Math.floor(t * 1.1 + h) % 6) === 0 ? -1 : 0);
  const R = (a, b, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, hh); };
  R(X - 1, Y - 1, 19, 11, '#2a2630');                 // a dark edge so it reads against grass and stone
  R(X, Y, 17, 9, P); R(X + 8, Y, 1, 9, D);             // the two pages and the fold
  if (!away) {   // the front page, facing us
    R(X + 1, Y + 1, 7, 1, INK); R(X + 9, Y + 1, 7, 1, INK);                      // the masthead runs across both halves
    R(X + 1, Y + 3, 4, 3, pink ? '#2f9d55' : '#6f8fb0'); if (pink) { R(X + 1, Y + 5, 1, 1, '#d8402f'); R(X + 3, Y + 3, 1, 1, '#f6d2bd'); }   // a photo (or Reed's chart)
    R(X + 6, Y + 3, 2, 1, L); R(X + 6, Y + 5, 2, 1, L); R(X + 1, Y + 7, 6, 1, L);
    R(X + 9, Y + 3, 6, 1, INK); for (const r of [5, 6, 7]) R(X + 9, Y + r, r === 7 ? 4 : 6, 1, L);   // a headline and columns
  } else for (const r of [1, 3, 4, 5, 6, 7]) { R(X + 1, Y + r, r === 1 ? 5 : 7, 1, L); R(X + 9, Y + r, r === 7 ? 4 : 7, 1, L); }
  // a page turning: the right page lifts, crosses over and lands on the left
  const f = ((t + h * .37) % 8) / .7;
  if (f < 1) { const w = Math.round(Math.abs(Math.cos(f * Math.PI)) * 8), left = f > .5; R(left ? X + 8 - w : X + 9, Y - 1, w, 10, '#2a2630'); R(left ? X + 8 - w : X + 9, Y, Math.max(0, w - (left ? 0 : 1)), 9, '#fbf8ee'); }
  const S = '#' + ((skin >>> 0) & 0xffffff).toString(16).padStart(6, '0');   // two hands holding it
  R(X - 1, Y + 4, 2, 2, S); R(X + 16, Y + 4, 2, 2, S);
}
// Little thoughts: a question mark, a light bulb, a football, a coffee, a slice of pizza, money.
const THINK = [
  (c, x, y) => glyph(c, '?', x + 1, y, '#1f5fae'),
  (c, x, y) => { c.fillStyle = '#ffd257'; c.fillRect(x + 1, y, 3, 3); c.fillRect(x, y + 1, 5, 2); c.fillStyle = '#8a8f99'; c.fillRect(x + 1, y + 4, 3, 1); },
  (c, x, y) => { c.fillStyle = '#7a4524'; c.fillRect(x, y + 2, 5, 2); c.fillRect(x + 1, y + 1, 3, 4); c.fillStyle = '#fff'; c.fillRect(x + 2, y + 2, 1, 2); },
  (c, x, y) => { c.fillStyle = '#f4f0e2'; c.fillRect(x, y + 1, 4, 4); c.fillRect(x + 4, y + 2, 1, 2); c.fillStyle = '#6b4426'; c.fillRect(x, y + 1, 4, 1); },
  (c, x, y) => { c.fillStyle = '#e8b04a'; c.fillRect(x, y, 5, 1); c.fillRect(x + 1, y + 1, 3, 1); c.fillRect(x + 1, y + 2, 3, 1); c.fillRect(x + 2, y + 3, 1, 2); c.fillStyle = '#d8402f'; c.fillRect(x + 1, y + 1, 1, 1); c.fillRect(x + 3, y + 2, 1, 1); },
  (c, x, y) => glyph(c, '$', x + 1, y, '#2f9d55'),
];
function personModel(key, look, frame) {
  const k = key + ':' + frame;
  return _people[k] || (_people[k] = (look.animal === 'dog' ? vDog(look, frame) : vPerson(look, frame)).toModel({ N: 1 }));
}

// =====================================================================
// CAMPUS LAYOUT (world units: one voxel = one unit)
// =====================================================================
let WORLD_W = 1000, WORLD_H = 780;
const PATH_NODES = {
  dome: [500, 236], quadN: [500, 262], quadC: [500, 320], cross: [500, 420], south: [500, 520],
  west: [330, 420], dining: [226, 420], westEnd: [90, 420],
  east: [650, 420], dorm: [720, 420], eastEnd: [930, 420],
  lake: [380, 260], grotto: [262, 172],
  libW: [650, 262], library: [790, 262],
  mendoza: [520, 646], gymMid: [390, 545], gym: [300, 590],
  stadW: [660, 540], stadium: [722, 556], eddy: [120, 712], gate: [1000, 420], wash: [612, 214], basil: [408, 194],
};
const PATH_EDGES = [
  ['dome', 'quadN', 16], ['quadN', 'quadC', 16], ['quadC', 'cross', 16], ['cross', 'south', 14], ['south', 'mendoza', 12],
  ['cross', 'west', 12], ['west', 'dining', 12], ['dining', 'westEnd', 10], ['cross', 'east', 12], ['east', 'dorm', 12], ['dorm', 'eastEnd', 10],
  ['quadC', 'lake', 10], ['lake', 'grotto', 10], ['quadN', 'libW', 12], ['libW', 'library', 12],
  ['south', 'gymMid', 10], ['gymMid', 'gym', 10], ['gym', 'eddy', 10], ['south', 'stadW', 10], ['stadW', 'stadium', 10], ['east', 'stadW', 10], ['eastEnd', 'gate', 14], ['wash', 'libW', 10], ['basil', 'quadN', 10],
];
const POOLS = [{ x: 790, y: 300, hw: 26, hh: 14 }];   // Hesburgh Library's reflecting pool
const LAKES = [{ x: 150, y: 120, rx: 125, ry: 74 }, { x: 125, y: 290, rx: 80, ry: 52 }];
// Buildings: which systems "place" they are, where, their model and their door.
const BUILDINGS = [
  { place: 'dome', x: 500, y: 175, make: mainBuilding, N: 32, foot: [29, 19], door: [500, 210] },
  { place: 'library', x: 790, y: 210, make: library, N: 32, foot: [26, 16], door: [790, 241] },
  { place: 'stadium', x: 800, y: 556, make: stadium, N: 32, foot: 'ellipse', door: [736, 556], scale: 1 },
  { place: 'grotto', x: 262, y: 140, make: grotto, N: 24, foot: [16, 10], door: [262, 172] },
  { place: 'gym', x: 300, y: 562, make: gym, N: 32, foot: [21, 14], door: [300, 594] },
  { place: 'eddy', x: 175, y: 668, make: eddyStreet, N: 32, foot: [26, 10], door: [175, 690] },
  { place: 'mendoza', x: 520, y: 612, make: mendozaBuilding, N: 32, foot: [32, 16], door: [520, 646] },
  // Mendoza 101: a tiny buff-brick office beside Mendoza (advisors and club sign-ups).
  { place: 'm101', x: 620, y: 626, make: () => vBuilding({ w: 18, d: 14, wallH: 10, roof: 'hip', pitch: .7, wall: 0xd2b783, brick: 1, roofC: 0x4f5866, trim: 0xe8dcc0, band: 1, steps: 1, doorC: 0x0c2340, seed: 7 }), N: 24, foot: [10, 8], door: [620, 644] },
  { place: 'dining', x: 226, y: 390, make: () => vBuilding({ w: 64, d: 24, wallH: 15, roof: 'gable', pitch: 1.3, wall: 0xd6c8a6, brick: 1, roofC: 0x55606e, trim: 0xb7a888, band: 1, tallWindows: 1, winStep: 6, steps: 1, seed: 2 }), N: 32, foot: [33, 13], door: [226, 420] },
  { place: 'taxi', x: 870, y: 398, make: taxiSign, N: 16, foot: [2, 3], door: [870, 418], noDoorPad: true, scale: 1 },
  { place: 'basilica', x: 398, y: 150, make: basilica, N: 32, foot: [13, 27], door: [398, 186] },
  { place: 'washington', x: 612, y: 180, make: washingtonHall, N: 32, foot: [16, 11], door: [612, 206] },
  { place: 'dorm', x: 720, y: 388, make: () => vBuilding({ w: 46, d: 26, wallH: 17, roof: 'gable', pitch: .9, wall: 0xd6bd8a, brick: 1, roofC: 0x4a4f5c, trim: 0xece4d0, band: 1, steps: 1, doorC: 0x0c2340, seed: 4 }), N: 32, foot: [24, 14], door: [720, 420] },
];
const QUAD = [500, 330];
// Statues were here; the campus is small enough without them.
const LANDMARKS = [];
const TAXI_PARK = [906, 434];
// Where people wait outside a building: off to the sides, never in the walkway to the door.
const SPOT_OFFSETS = [[-26, 8], [26, 8], [-46, 16], [46, 16], [-30, 30], [30, 30]];
// Mendoza and Mendoza 101 are neighbors: Mendoza's people stand to the west of its door, Mendoza 101's to the east, so the two groups never crowd.
const SPOT_OFFSETS_AT = { mendoza: [[-26, 8], [-50, 14], [-30, 30], [14, 12], [-58, 30], [-6, 34]], m101: [[24, 8], [46, 16], [28, 30], [50, 34], [8, 32]] };

// =====================================================================
// THE WORLD: ground, scenery, actors, camera, lighting
// =====================================================================
// ---------- layout knobs: bigger buildings on a tighter campus ----------
// BUILDING_SCALE stretches every building model; MAP_SCALE pulls the whole campus together.
// Doors and paths are then moved so nothing ends up inside a building.
const BUILDING_SCALE = 1.45, MAP_SCALE = 0.74;
(function relayout() {
  const m = MAP_SCALE, sc = p => [Math.round(p[0] * m), Math.round(p[1] * m)];
  WORLD_W = Math.round(WORLD_W * m); WORLD_H = Math.round(WORLD_H * m);
  for (const k in PATH_NODES) PATH_NODES[k] = sc(PATH_NODES[k]);
  for (const l of LAKES) { l.x *= m; l.y *= m; l.rx *= m; l.ry *= m; }
  for (const l of LANDMARKS) [l.x, l.y] = sc([l.x, l.y]);
  [QUAD[0], QUAD[1]] = sc(QUAD);
  for (const b of BUILDINGS) {
    const k = b.scale || BUILDING_SCALE, cx = Math.round(b.x * m), cy = Math.round(b.y * m);
    b.door = [Math.round(cx + (b.door[0] - b.x) * k), Math.round(cy + (b.door[1] - b.y) * k)];
    b.x = cx; b.y = cy; b.k = k;
    b.ell = [57 * k, 44 * k];
    if (b.foot !== 'ellipse') b.foot = [b.foot[0] * k, b.foot[1] * k];
  }
  const DOOR_NODE = { eddy: 'eddy', dome: 'dome', library: 'library', stadium: 'stadium', grotto: 'grotto', gym: 'gym', mendoza: 'mendoza', dining: 'dining', dorm: 'dorm', washington: 'wash', basilica: 'basil' };
  for (const b of BUILDINGS) if (DOOR_NODE[b.place]) PATH_NODES[DOOR_NODE[b.place]] = [b.door[0], b.door[1] + 6];
  // push anything else that now sits inside a building out to its nearest side
  const pushOut = (p, pad) => {
    for (const b of BUILDINGS) {
      if (b.foot === 'ellipse') continue;
      const hw = b.foot[0] + pad, hh = b.foot[1] + pad, dx = p[0] - b.x, dy = p[1] - b.y;
      if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
        if (hw - Math.abs(dx) < hh - Math.abs(dy)) p[0] = b.x + Math.sign(dx || 1) * hw; else p[1] = b.y + Math.sign(dy || 1) * hh;
      }
    }
    return p;
  };
  const doorNodes = Object.values(DOOR_NODE);
  for (const k in PATH_NODES) if (!doorNodes.includes(k)) PATH_NODES[k] = pushOut(PATH_NODES[k], 10);
  for (const l of LANDMARKS) [l.x, l.y] = pushOut([l.x, l.y], 12);
  const lib = BUILDINGS.find(b => b.place === 'library'), taxi = BUILDINGS.find(b => b.place === 'taxi');
  POOLS[0].x = lib.door[0]; POOLS[0].y = lib.door[1] + 40;
  TAXI_PARK[0] = taxi.door[0] + 30; TAXI_PARK[1] = taxi.door[1] + 14;
})();

class World {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.cam = { x: 720, y: 440, ang: 0, target: 0 };
    this.player = { x: 720, y: 430, ang: Math.PI / 2, moving: false, step: 0, look: null };
    this.actors = {};           // NPCs currently on campus, by id
    this.walkers = [];          // background students, just for life
    this.particles = [];
    this.time = 0;
  }

  // Build everything once. progress(fraction, label) lets the page show a bar.
  async build(progress) {
    const tick = () => new Promise(r => setTimeout(r, 0));
    progress(.05, 'Laying paths'); await tick();
    this.buildGround(); progress(.35, 'Raising buildings'); await tick();
    for (const b of BUILDINGS) {
      const v = b.make().scaled(b.k);
      b.model = v.toModel({ N: b.N, grain: .05 });
      b.glow = v.toModel({ N: b.N, glow: true, outline: false, shadow: false, lit: b.place === 'dorm' ? .85 : .6 });
    }
    progress(.65, 'Planting trees'); await tick();
    this.models = { trees: trees(), lamp: lampPost().toModel({ N: 1 }), lampGlow: lampPost().toModel({ N: 1, glow: true, lit: 1, outline: false, shadow: false }), bench: bench().toModel({ N: 16 }), bush: [bush(3), bush(5, 0xe0504a), bush(7, 0xf2d24a)].map(v => v.toModel({ N: 1 })) };
    for (const k of ['oak', 'maple', 'pine']) this.models.trees[k] = this.models.trees[k].map(v => v.toModel({ N: 1, grain: .06 }));
    this.models.taxi = taxiCar().toModel({ N: 48 });
    this.models.tulips = tulipBed(40).toModel({ N: 32 });
    this.models.bikes = [0xc8442f, 0x1f5fae, 0x2f8f3e, 0xe2b52a].map(c => bicycle(c).toModel({ N: 32 }));
    this.taxi = { x: TAXI_PARK[0], y: TAXI_PARK[1], ang: 0, v: 0, phase: 'parked', m: this.models.taxi, kind: 'taxi' };
    this.placeScenery();
    this.buildCollision();
    this.buildNav();
    progress(.85, 'Waking up students'); await tick();
    this.spawnWalkers();
    this.spawnLife();
    const glow = makeCanvas(48, 48), g = glow.getContext('2d'), grd = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    grd.addColorStop(0, 'rgba(255,214,140,.55)'); grd.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = grd; g.fillRect(0, 0, 48, 48);
    this.glowSprite = glow;
    // A golden aura for legendary people.
    const gold = makeCanvas(64, 64), q = gold.getContext('2d'), gg = q.createRadialGradient(32, 32, 2, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,226,120,.85)'); gg.addColorStop(.45, 'rgba(255,190,40,.45)'); gg.addColorStop(1, 'rgba(255,170,0,0)'); q.fillStyle = gg; q.fillRect(0, 0, 64, 64);
    this.goldSprite = gold;
    progress(1, 'Ready');
  }

  // ---------- small life: grass, leaves, squirrels, birds on the lakes ----------
  spawnLife() {
    const rnd = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const gd = this.ground.getContext('2d').getImageData(0, 0, WORLD_W, WORLD_H).data;
    const grass = (x, y) => { const i = (Math.floor(y) * WORLD_W + Math.floor(x)) * 4; return gd[i + 1] > gd[i] + 18 && gd[i + 1] > gd[i + 2] + 18; };
    this.tufts = [];
    for (let i = 0; i < 2600 && this.tufts.length < 520; i++) { const x = rnd() * WORLD_W, y = rnd() * WORLD_H; if (grass(x, y) && this.walkable(x, y)) this.tufts.push({ x, y, ph: rnd() * TAU, c: rnd() < .5 ? '#3f7a34' : '#4f8f3c' }); }
    this.leaves = [];
    const leafy = this.trees.filter(t => t.m !== this.models.trees.pine?.[0]);
    this.squirrels = Array.from({ length: 5 }, (_, i) => { const t = leafy[Math.floor(rnd() * leafy.length)]; return { x: t.x + 4, y: t.y + 3, from: null, to: null, k: 0, wait: 1 + rnd() * 3 }; });
    this.fowl = [];
    LAKES.forEach((L, li) => { for (let i = 0; i < (li ? 3 : 5); i++) { const a = rnd() * TAU, r = rnd() * .6; this.fowl.push({ lake: L, x: L.x + Math.cos(a) * L.rx * r, y: L.y + Math.sin(a) * L.ry * r, tx: null, ty: null, kind: i % 3 === 0 ? 'swan' : 'goose', ang: 0 }); } });
    this.flock = null; this.flockIn = 6;
    const G = BUILDINGS.find(b => b.place === 'grotto');
    this.candles = [];   // candle positions in the Grotto, in world units
    for (let i = 0; i < 24; i++) { const x = 11 + (i * 7) % 14, y = 15 + (i * 3) % 6, z = 1 + (i % 3); this.candles.push({ x: G.x + (x - 17) * G.k, y: G.y + (y - 13) * G.k, z: z * G.k + 1, ph: rnd() * TAU }); }
    this.grottoMouth = [G.x, G.y + 6 * G.k];
  }
  updateLife(dt) {
    // leaves drift down from the oaks and maples
    if (this.trees && Math.random() < dt * 3) {
      const t = this.trees[Math.floor(Math.random() * this.trees.length)];
      this.leaves.push({ x: t.x + (Math.random() - .5) * 10, y: t.y + (Math.random() - .5) * 6, z: 16 + Math.random() * 10, vx: 4 + Math.random() * 6, c: ['#d9622b', '#e8a531', '#c8322a', '#b9842f'][Math.floor(Math.random() * 4)], rest: 2.5 });
    }
    for (const l of this.leaves) { if (l.z > 0) { l.z -= dt * 7; l.x += (l.vx + Math.sin(this.time * 3 + l.y) * 6) * dt; } else l.rest -= dt; }
    this.leaves = this.leaves.filter(l => l.rest > 0);
    // squirrels hop from tree to tree
    for (const q of this.squirrels || []) {
      if (q.to) { q.k += dt / q.dur; const t = Math.min(1, q.k); q.x = q.from[0] + (q.to[0] - q.from[0]) * t; q.y = q.from[1] + (q.to[1] - q.from[1]) * t; q.h = Math.abs(Math.sin(t * Math.PI * q.hops)) * 3; if (t >= 1) { q.to = null; q.h = 0; q.wait = 1 + Math.random() * 4; } }
      else if ((q.wait -= dt) <= 0) {
        const near = this.trees.filter(t => { const d = Math.hypot(t.x - q.x, t.y - q.y); return d > 12 && d < 70; });
        if (near.length) { const t = near[Math.floor(Math.random() * near.length)], d = Math.hypot(t.x - q.x, t.y - q.y); q.from = [q.x, q.y]; q.to = [t.x + 4, t.y + 3]; q.k = 0; q.dur = d / 38; q.hops = Math.max(2, Math.round(d / 9)); q.face = t.x > q.x ? 1 : -1; }
        else q.wait = 2;
      }
    }
    // geese and swans paddle slowly around the lakes
    for (const f of this.fowl || []) {
      if (f.tx === null || Math.hypot(f.tx - f.x, f.ty - f.y) < 2) { const a = Math.random() * TAU, r = Math.random() * .65; f.tx = f.lake.x + Math.cos(a) * f.lake.rx * r; f.ty = f.lake.y + Math.sin(a) * f.lake.ry * r; }
      const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy) || 1; f.x += dx / d * 4 * dt; f.y += dy / d * 4 * dt; f.ang = Math.atan2(dy, dx);
    }
    // now and then, a V of geese flies over campus
    if (this.flock) { this.flock.x += this.flock.vx * dt; this.flock.y += this.flock.vy * dt; if (this.flock.x > WORLD_W + 120 || this.flock.x < -120) { this.flock = null; this.flockIn = 14 + Math.random() * 16; } }
    else if ((this.flockIn -= dt) <= 0) { const east = Math.random() < .5; this.flock = { x: east ? -100 : WORLD_W + 100, y: 100 + Math.random() * (WORLD_H - 200), vx: east ? 36 : -36, vy: (Math.random() - .5) * 10, n: 5 }; }
  }
  // Wind: a slow breeze with gusts that roll across campus from west to east.
  wind(x, y) {
    const t = this.time, gust = Math.max(0, Math.sin(t * .45 - x * .006 + y * .002));
    return .3 + (Math.sin(t * 1.1 - x * .02 + y * .01) * .5 + Math.sin(t * 2.3 - x * .045) * .2) * (.35 + gust * .9);
  }
  // A tree in the wind: the trunk stays put, the crown leans a pixel or two,
  // the top more than the middle. Whole-pixel shifts keep the pixel art crisp.
  drawTreeInWind(ctx, o, sp, bx, by) {
    if (sp.top === undefined) { const { width, height } = sp.img, d = sp.img.getContext('2d').getImageData(0, 0, width, height).data; sp.top = 0; outer: for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (d[(y * width + x) * 4 + 3] > 0) { sp.top = y; break outer; } }
    const img = sp.img, H = sp.ay - sp.top, w = this.wind(o.x, o.y) * (o.pine ? .6 : 1);
    const cutLow = Math.round(sp.ay - H * .32), cutMid = Math.round(sp.ay - H * .66);
    const x0 = bx - sp.ax, y0 = by - sp.ay, mid = Math.round(w * 1.1), topOff = Math.round(w * 2.1);
    ctx.drawImage(img, 0, cutLow, img.width, img.height - cutLow, x0, y0 + cutLow, img.width, img.height - cutLow);   // trunk
    ctx.drawImage(img, 0, cutMid, img.width, cutLow - cutMid, x0 + mid, y0 + cutMid, img.width, cutLow - cutMid);     // lower crown
    ctx.drawImage(img, 0, 0, img.width, cutMid, x0 + topOff, y0, img.width, cutMid);                                   // upper crown
  }
  // Grass and anything lying on the ground: drawn before the upright sprites.
  drawGroundLife(ctx, W, H) {
    const t = this.time;
    for (const g of this.tufts || []) {
      const [sx, sy] = this.toScreen(g.x, g.y); if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
      const x = Math.round(sx), y = Math.round(sy), sway = Math.round(this.wind(g.x, g.y) * 1.2 + Math.sin(t * 3 + g.ph) * .3);
      ctx.fillStyle = g.c; ctx.fillRect(x, y - 2, 1, 2); ctx.fillRect(x + 2, y - 1, 1, 1);
      ctx.fillStyle = '#6fae4c'; ctx.fillRect(x + sway, y - 3, 1, 1);
    }
    for (const f of this.fowl || []) {
      const [sx, sy] = this.toScreen(f.x, f.y); if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
      const x = Math.round(sx), y = Math.round(sy), dir = Math.cos(f.ang - this.cam.ang) >= 0 ? 1 : -1, bob = Math.round(Math.sin(t * 2 + f.x) * .5);
      ctx.fillStyle = 'rgba(220,235,250,.55)'; ctx.fillRect(x - dir * 5, y + 1, 2, 1); ctx.fillRect(x - dir * 8, y + 2, 2, 1);   // ripples
      if (f.kind === 'swan') {
        ctx.fillStyle = '#f7f5ef'; ctx.fillRect(x - 3, y - 1 + bob, 6, 2); ctx.fillRect(x + dir * 2, y - 4 + bob, 1, 3); ctx.fillRect(x + dir * 2 + (dir > 0 ? 0 : -1), y - 5 + bob, 2, 1);
        ctx.fillStyle = '#e87b2a'; ctx.fillRect(x + dir * 4 - (dir > 0 ? 0 : 1), y - 5 + bob, 1, 1);
      } else {
        ctx.fillStyle = '#7a6a56'; ctx.fillRect(x - 3, y - 1 + bob, 6, 2); ctx.fillStyle = '#d8ccb8'; ctx.fillRect(x - 2, y + bob, 4, 1);
        ctx.fillStyle = '#16161a'; ctx.fillRect(x + dir * 2, y - 4 + bob, 1, 3); ctx.fillRect(x + dir * 2 + (dir > 0 ? 0 : -1), y - 5 + bob, 2, 1);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x + dir * 2, y - 3 + bob, 1, 1);   // the white chin strap
      }
    }
    for (const l of this.leaves || []) if (l.z <= 0) { const [sx, sy] = this.toScreen(l.x, l.y); ctx.globalAlpha = Math.min(1, l.rest); ctx.fillStyle = l.c; ctx.fillRect(Math.round(sx), Math.round(sy), 2, 1); }
    ctx.globalAlpha = 1;
  }
  // Small creatures that stand up: squirrels. Pushed into the sorted draw list.
  drawSquirrel(ctx, q, sx, sy) {
    const x = Math.round(sx), y = Math.round(sy - (q.h || 0)), f = q.face || 1;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(sx) - 2, Math.round(sy), 4, 1);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(x - 2, y - 2, 4, 2); ctx.fillRect(x + f * 2 - (f > 0 ? 0 : 1), y - 3, 2, 2);
    ctx.fillStyle = '#b07a46'; ctx.fillRect(x - f * 3 - (f > 0 ? 0 : 1), y - 5, 2, 4);   // the bushy tail
    ctx.fillStyle = '#16161a'; ctx.fillRect(x + f * 3 - (f > 0 ? 0 : 1), y - 3, 1, 1);
  }
  // Things above everything: falling leaves, flying geese, candle flicker.
  drawSkyLife(ctx, W, H) {
    const t = this.time;
    for (const l of this.leaves || []) if (l.z > 0) { const [sx, sy] = this.toScreen(l.x, l.y); ctx.fillStyle = l.c; ctx.fillRect(Math.round(sx), Math.round(sy - l.z), Math.sin(t * 6 + l.x) > 0 ? 2 : 1, 1); }
    for (const c of this.candles || []) {
      const [sx, sy] = this.toScreen(c.x, c.y), on = Math.sin(t * 11 + c.ph * 3) + Math.sin(t * 17 + c.ph) > -.4;
      ctx.fillStyle = on ? '#ffe28a' : '#ff9a3c'; ctx.fillRect(Math.round(sx), Math.round(sy - c.z), 1, on ? 2 : 1);
    }
    if (this.flock) {
      const F = this.flock, flap = Math.floor(t * 6) % 2;
      for (let i = 0; i < F.n; i++) {
        const back = Math.ceil(i / 2) * 9, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 7, dir = Math.sign(F.vx);
        const [sx, sy] = this.toScreen(F.x - dir * back, F.y + side), x = Math.round(sx), y = Math.round(sy) - 46;
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - 1, Math.round(sy), 3, 1);
        ctx.fillStyle = '#2a2a30'; ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 2, y - flap, 2, 1); ctx.fillRect(x + 1, y - flap, 2, 1);
      }
    }
  }
  // The Grotto's candle glow: soft and flickering by day, bright at night.
  drawCandleGlow(ctx, night) {
    if (!this.grottoMouth || !this.glowSprite) return;
    const [sx, sy] = this.toScreen(this.grottoMouth[0], this.grottoMouth[1]), f = .75 + Math.sin(this.time * 9) * .1 + Math.sin(this.time * 23) * .08;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (night ? .95 : .35) * f;
    ctx.drawImage(this.glowSprite, Math.round(sx) - 36, Math.round(sy) - 40, 72, 60);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  segDist(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
  }
  inLake(x, y, pad = 0) {
    for (const l of LAKES) { const n = (fbm(x / 30, y / 30, 3) - .5) * .25; if (((x - l.x) / (l.rx + pad)) ** 2 + ((y - l.y) / (l.ry + pad)) ** 2 < 1 + n) return true; }
    return false;
  }

  buildGround() {
    const W = WORLD_W, H = WORLD_H;
    // 1. path mask drawn as thick lines, then read back
    const mask = makeCanvas(W, H), mx = mask.getContext('2d');
    mx.lineCap = 'round'; mx.strokeStyle = '#fff'; mx.fillStyle = '#fff';
    for (const [a, b, w] of PATH_EDGES) { mx.lineWidth = w; mx.beginPath(); mx.moveTo(...PATH_NODES[a]); mx.lineTo(...PATH_NODES[b]); mx.stroke(); }
    for (const b of BUILDINGS) if (!b.noDoorPad) mx.fillRect(b.door[0] - 16, b.door[1] - 8, 32, 18);
    mx.beginPath(); mx.ellipse(QUAD[0], QUAD[1] - 8, 34, 24, 0, 0, TAU); mx.lineWidth = 8; mx.stroke();
    { const g = BUILDINGS.find(b => b.place === 'grotto'); mx.fillRect(g.door[0] - 8, g.door[1], 16, 46); }   // the walk up to the Grotto
    const md = mx.getImageData(0, 0, W, H).data;
    const path = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : md[(y * W + x) * 4 + 3];
    // 2. colour every ground pixel
    this.ground = makeCanvas(W, H);
    const gx = this.ground.getContext('2d'), img = gx.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c;
      const p = path(x, y);
      let lakeD = 0;
      for (const l of LAKES) { const n = (fbm(x / 30, y / 30, 3) - .5) * .25; const r = ((x - l.x) / l.rx) ** 2 + ((y - l.y) / l.ry) ** 2 - n; lakeD = Math.max(lakeD, 1 - r); }
      const pool = POOLS.find(q => Math.abs(x - q.x) <= q.hw + 2 && Math.abs(y - q.y) <= q.hh + 2);
      if (pool) {
        const rim = Math.abs(x - pool.x) > pool.hw - 1 || Math.abs(y - pool.y) > pool.hh - 1;
        c = rim ? 0xd8d2c4 : ((x + y) % 7 === 0 ? 0x6fb0dc : 0x3f86c0);
        if (!rim && (x - pool.x) % 9 === 0 && (y - pool.y) % 7 === 0) c = 0xd8eefa;
      } else if (lakeD > 0) {
        c = lakeD < .06 ? 0xcdbb8a : mixc(0x4f93c4, 0x2a6299, clamp(lakeD * 2.2, 0, 1));
        if (lakeD > .06 && hashf(x >> 1, y, 9) < .012) c = 0xb8dcf2;
      } else if (p > 120) {
        const edge = path(x - 1, y) < 120 || path(x + 1, y) < 120 || path(x, y - 1) < 120 || path(x, y + 1) < 120;
        const tile = hashf((x + ((y >> 2) & 1) * 3) / 6 | 0, y / 4 | 0, 2);
        c = edge ? 0xb4a88c : shade(0xd8ceb4, .94 + tile * .1);
        if (!edge && (y % 4 === 0 || (x + ((y >> 2) & 1) * 3) % 6 === 0)) c = shade(c, .95);
      } else {
        const n = fbm(x / 46, y / 46, 1);
        c = mixc(0x5a9440, 0x74b252, clamp((n - .3) * 2, 0, 1));
        const h = hashf(x, y, 5);
        if (h < .07) c = shade(c, .86); else if (h > .985) c = shade(c, 1.12);
        if (h > .9985) c = hashf(x, y, 6) < .5 ? 0xf5f1e6 : 0xf2d24a;
        if (p > 0) c = shade(c, .9);
      }
      const i = (y * W + x) * 4; d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
    }
    gx.putImageData(img, 0, 0);
    this.pathAt = (x, y) => path(Math.round(x), Math.round(y)) > 60;
  }

  placeScenery() {
    const rnd = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    this.props = [];
    for (const b of BUILDINGS) this.props.push({ kind: 'building', x: b.x, y: b.y, m: b.model, glow: b.glow, ang: 0, b });
    const near = (x, y, r) => LANDMARKS.some(l => Math.hypot(x - l.x, y - l.y) < r + 10) || BUILDINGS.some(b => b.foot === 'ellipse' ? Math.hypot((x - b.x) / (b.ell[0] + 13), (y - b.y) / (b.ell[1] + 12)) < 1 + r / 60 : Math.abs(x - b.x) < b.foot[0] + r && Math.abs(y - b.y) < b.foot[1] + r + 10);
    const trees = [];
    let tries = 0;
    while (trees.length < 150 && tries++ < 6000) {
      const x = 20 + rnd() * (WORLD_W - 40), y = 30 + rnd() * (WORLD_H - 50);
      if (this.inLake(x, y, 8) || near(x, y, 14)) continue;
      if (PATH_EDGES.some(([a, b, w]) => this.segDist(x, y, PATH_NODES[a], PATH_NODES[b]) < w / 2 + 10)) continue;
      if (Math.hypot(x - QUAD[0], y - QUAD[1]) < 46) continue;
      // keep the ground clear where people wait: in front of every door, and all around Mendoza and Mendoza 101
      if (BUILDINGS.some(b => Math.abs(x - b.door[0]) < 60 && y > b.door[1] - 12 && y < b.door[1] + 55)) continue;
      if (BUILDINGS.some(b => (b.place === 'mendoza' || b.place === 'm101') && Math.abs(x - b.x) < b.foot[0] + 50 && y > b.y - b.foot[1] - 30 && y < b.door[1] + 80)) continue;
      if (POOLS.some(q => Math.abs(x - q.x) < q.hw + 12 && Math.abs(y - q.y) < q.hh + 12)) continue;
      if (trees.some(t => Math.hypot(t.x - x, t.y - y) < 17)) continue;
      const r = rnd(), kind = r < .5 ? 'oak' : r < .78 ? 'maple' : 'pine', list = this.models.trees[kind];
      trees.push({ kind: 'tree', x, y, m: list[Math.floor(rnd() * list.length)], ang: 0, r: 3, pine: kind === 'pine' });
    }
    // two tulip beds line the walk up to the Grotto
    const G = BUILDINGS.find(b => b.place === 'grotto'), beds = [-1, 1].map(s => ({ kind: 'tulips', x: G.door[0] + s * 13, y: G.door[1] + 24, m: this.models.tulips, ang: Math.PI / 2, r: 0 }));
    const clear = t => !beds.some(b => Math.abs(t.x - b.x) < 12 && Math.abs(t.y - b.y) < 30);
    this.trees = trees.filter(clear);
    this.props.push(...this.trees, ...beds);
    // lamps along every path, benches and flower beds around the quad
    for (const [a, b, w] of PATH_EDGES) {
      const A = PATH_NODES[a], B = PATH_NODES[b], len = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len;
      for (let t = 40; t < len - 10; t += 90) {
        const x = A[0] + (B[0] - A[0]) * t / len + nx * (w / 2 + 4), y = A[1] + (B[1] - A[1]) * t / len + ny * (w / 2 + 4);
        if (!near(x, y, 4) && !this.inLake(x, y, 2)) this.props.push({ kind: 'lamp', x, y, m: this.models.lamp, glow: this.models.lampGlow, ang: 0, r: 2 });
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + .5, x = QUAD[0] + Math.cos(a) * 46, y = QUAD[1] - 8 + Math.sin(a) * 34;
      if (BUILDINGS.some(b => Math.hypot(b.door[0] - x, b.door[1] + 8 - y) < 22)) continue;   // never block a door
      this.props.push({ kind: 'bench', x, y, m: this.models.bench, ang: a + Math.PI / 2, r: 4 });
    }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.props.push({ kind: 'bush', x: QUAD[0] + Math.cos(a) * 20, y: QUAD[1] - 8 + Math.sin(a) * 13, m: this.models.bush[i % 3], ang: 0, r: 0 }); }
  }

  buildCollision() {
    const C = 4, gw = Math.ceil(WORLD_W / C), gh = Math.ceil(WORLD_H / C), grid = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const x = gx * C + 2, y = gy * C + 2;
      let block = this.inLake(x, y, -3) || POOLS.some(q => Math.abs(x - q.x) < q.hw && Math.abs(y - q.y) < q.hh);
      for (const b of BUILDINGS) {
        if (b.foot === 'ellipse') { if (Math.hypot((x - b.x) / b.ell[0], (y - b.y) / b.ell[1]) < 1) block = true; }
        else if (Math.abs(x - b.x) < b.foot[0] && Math.abs(y - b.y) < b.foot[1]) block = true;
      }
      if (block) grid[gy * gw + gx] = 1;
    }
    // Only buildings (and water) block you: trees, lamps and benches you can walk past.
    this.grid = { C, gw, gh, grid };
  }
  // A grid map for walkers, with obstacles grown by one cell so nobody brushes a wall.
  buildNav() {
    const { gw, gh, grid } = this.grid, nav = new Uint8Array(gw * gh);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      let b = 0;
      for (let dy = -1; dy <= 1 && !b; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh || grid[Y * gw + X]) { b = 1; break; } }
      nav[y * gw + x] = b;
    }
    this.nav = nav; this.routes = {};
  }
  // Breadth-first search from one point to another, then straightened out.
  route(from, to) {
    const { C, gw, gh } = this.grid, nav = this.nav;
    const cell = (x, y) => {
      const cx = clamp(Math.floor(x / C), 0, gw - 1), cy = clamp(Math.floor(y / C), 0, gh - 1);
      for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < gw && Y < gh && !nav[Y * gw + X]) return Y * gw + X; }
      return cy * gw + cx;
    };
    const s = cell(from[0], from[1]), t = cell(to[0], to[1]), prev = new Int32Array(gw * gh).fill(-1), q = [s];
    prev[s] = s;
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi]; if (c === t) break;
      const x = c % gw, y = (c / gw) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
        const n = Y * gw + X; if (prev[n] !== -1 || nav[n]) continue;
        if (dx && dy && (nav[y * gw + X] || nav[Y * gw + x])) continue;
        prev[n] = c; q.push(n);
      }
    }
    if (prev[t] === -1) return [to];
    const cells = []; for (let c = t; c !== s; c = prev[c]) cells.push(c); cells.reverse();
    const pts = cells.map(c => [(c % gw) * C + C / 2, ((c / gw) | 0) * C + C / 2]);
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (nav[Math.floor(y / C) * gw + Math.floor(x / C)]) return false; } return true; };
    const out = []; let last = from;
    for (let i = 0; i < pts.length; i++) if (i === pts.length - 1 || !clear(last, pts[i + 1])) { out.push(pts[i]); last = pts[i]; }
    return out;
  }
  nodeRoute(a, b) { const k = a + '>' + b; return this.routes[k] || (this.routes[k] = this.route(PATH_NODES[a], PATH_NODES[b])); }
  // Walk someone one step along a route between path nodes. Returns true on arrival.
  stepRoute(w, speed, dt) {
    if (!w.next) { const opts = PATH_EDGES.filter(e => e[0] === w.node || e[1] === w.node).map(e => e[0] === w.node ? e[1] : e[0]); w.next = opts[Math.floor(Math.random() * opts.length)]; w.path = this.nodeRoute(w.node, w.next); w.wi = 0; }
    const t = w.path[w.wi], dx = t[0] - w.x, dy = t[1] - w.y, d = Math.hypot(dx, dy);
    if (d < 1.5) { w.wi++; if (w.wi >= w.path.length) { w.node = w.next; w.next = null; } return; }
    const st = Math.min(d, speed * dt);
    w.x += dx / d * st; w.y += dy / d * st; w.ang = Math.atan2(dy, dx); w.step += dt * 8;
  }
  walkable(x, y) {
    const { C, gw, gh, grid } = this.grid;
    if (x < 6 || y < 6 || x > WORLD_W - 6 || y > WORLD_H - 6) return false;
    for (const [ox, oy] of [[0, 0], [-3, 0], [3, 0], [0, -2], [0, 2]]) {
      const gx = Math.floor((x + ox) / C), gy = Math.floor((y + oy) / C);
      if (gx < 0 || gy < 0 || gx >= gw || gy >= gh || grid[gy * gw + gx]) return false;
    }
    return true;
  }

  // Game day (Saturday): three times the crowd, and everyone in green.
  setGameDay(on) {
    on = !!on; if (on === this.gameDay) return;
    this.gameDay = on; this.walkers = []; this.spawnWalkers();
    this.planes = []; this.nextFlyby = on ? 2 : Infinity;   // the first flyover comes right away, so Saturday is hard to miss
  }
  // Game day: two small planes cross the sky in formation, towing GAME DAY and GO IRISH banners.
  updatePlanes(dt) {
    if (!this.gameDay) { this.planes = []; return; }
    this.planes = (this.planes || []).filter(p => p.x - (p.len + 22) * 2 < this.W + 20);
    for (const p of this.planes) { p.x += p.v * dt; p.y -= p.v * .08 * dt; }
    if ((this.nextFlyby -= dt) <= 0 && !this.planes.length && !this.noFlyby) {
      const y = 22 + Math.random() * Math.max(10, this.H * .14);
      for (const [i, text] of ['GAME DAY', 'GO IRISH'].entries()) {
        const len = text.length * 4 + 8;
        this.planes.push({ text, x: -20 - i * (len + 34) * 2, y: y + i * 26, v: 40, len, seed: i * 2.3 });
      }
      this.nextFlyby = 30 + Math.random() * 20;
    }
  }
  // A gold map pin bobbing over a pinned place (from My offers).
  drawPin(ctx, spot) {
    const b = BUILDINGS.find(b => b.place === spot); if (!b) return;
    const [sx, sy] = this.toScreen(b.door[0], b.door[1]), y = Math.round(sy - 46 + Math.sin(this.time * 3) * 3), x = Math.round(sx);
    const inView = x > 6 && x < this.W - 6 && y > 6 && y < this.H - 6;
    const px = inView ? x : Math.max(10, Math.min(this.W - 10, x)), py = inView ? y : Math.max(14, Math.min(this.H - 14, y));
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(px - 5, py + 13, 10, 2);
    ctx.fillStyle = '#15171c'; ctx.fillRect(px - 6, py - 7, 12, 12); ctx.fillRect(px - 2, py + 5, 4, 6);
    ctx.fillStyle = '#f2c230'; ctx.fillRect(px - 5, py - 6, 10, 10); ctx.fillRect(px - 1, py + 4, 2, 6);
    ctx.fillStyle = '#15171c'; ctx.fillRect(px - 2, py - 3, 4, 4);
  }
  drawPlanes(ctx) {
    const K = 2;   // everything about the flyover is drawn at double size, so it reads from far away
    for (const p of this.planes || []) {
      const X = Math.round(p.x), Y = Math.round(p.y), t = this.time;
      const px = (dx, dy, w, h) => ctx.fillRect(X + dx * K, Y + dy * K, w * K, h * K);
      // the plane, flying right: body, nose, tail fin, wings, a spinning propeller
      ctx.fillStyle = '#e9e4d6'; px(-13, -1, 13, 3); px(0, 0, 2, 1);
      ctx.fillStyle = '#c8442f'; px(-13, -4, 2, 3); px(-6, -1, 1, 3);
      ctx.fillStyle = '#9aa1ad'; px(-8, 1, 5, 1); px(-7, -2, 4, 1);
      ctx.fillStyle = '#2b2f3a'; px(-13, 2, 13, 1); px(-3, -1, 1, 1);
      if (Math.floor(t * 30) % 2) { ctx.fillStyle = 'rgba(220,220,220,.8)'; px(2, -2, 1, 5); }
      // the tow line and the banner, rippling as it goes
      const H = 9, bx = -13 - 8 - p.len, by = -4;
      ctx.fillStyle = 'rgba(40,40,48,.7)'; for (let k = 0; k < 8; k++) px(-14 - k, Math.round(k * .25), 1, 1);
      const wave = c => Math.round(Math.sin(t * 7 - c * .45 + p.seed) * (c < 2 ? 0 : 1.2));
      for (let c = 0; c < p.len; c++) {
        const oy = wave(c), edge = c === 0 || c === p.len - 1;
        ctx.fillStyle = edge ? '#e2b52a' : '#0c2340'; px(bx + c, by + oy, 1, H);
        ctx.fillStyle = '#e2b52a'; px(bx + c, by + oy, 1, 1); px(bx + c, by + oy + H - 1, 1, 1);
      }
      let gx = bx + 4;
      ctx.fillStyle = '#f2c230';
      for (const ch of p.text) {
        if (ch === ' ') { gx += 3; continue; }
        const g = PIX_FONT[ch] || PIX_FONT['?'];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '1') px(gx + c, by + 2 + r + wave(gx + c - bx), 1, 1);
        gx += 4;
      }
      // its shadow, far below on the grass
      ctx.fillStyle = 'rgba(0,0,0,.12)'; px(-13, 40, 15, 1); px(bx, 41, p.len, 1);
    }
  }

  spawnWalkers() {
    const names = Object.keys(PATH_NODES), rnd = (() => { let s = 9; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const gd = this.gameDay, GREENS = [0x1f7a3a, 0x2f8f3e, 0x23864a, 0x0f6a34];
    for (let i = 0; i < (gd ? 24 : 5); i++) {   // a few people around on a normal day; a crowd on game day
      const at = names[Math.floor(rnd() * names.length)];
      const look = { skin: AVATAR_OPTIONS.skin[i % 4], hair: AVATAR_OPTIONS.hair[(i * 5) % 6], shirt: gd ? GREENS[i % 4] : [0x0c2340, 0xc99700, 0x2f8f3e, 0xf0ede4, 0xc8442f, 0x8a8f99, 0x6a4a9a, 0x35a8a0][i % 8], pants: [0x3a5a8a, 0x2b2b33, 0xc9b88f][i % 3], shoes: 0xf0ede4 };
      // a cyclist and a priest among them (a couple more of each on game day)
      const ride = i % 10 === 4 ? 'bike' : null, priest = i % 10 === 1 || (gd && i % 10 === 7);
      this.walkers.push({ key: (gd ? 'gd' : 'w') + i + (ride ? ride[0] : ''), look: priest ? { skin: AVATAR_OPTIONS.skin[(i + 1) % 4], hair: i % 20 === 7 ? 0xb8b0a0 : 0x3a2a1c, shirt: 0x15151a, collar: 0xf4f1ea, pants: 0x15151a, shoes: 0x0e0e10 } : look, ride, bikeColor: i % 4, x: PATH_NODES[at][0], y: PATH_NODES[at][1], node: at, next: null, ang: 0, step: rnd() * 10,
        speed: ride ? 58 + rnd() * 12 : priest ? 18 + rnd() * 6 : 22 + rnd() * 12 });
    }
  }

  // ---------- spots: where the systems layer says people are ----------
  spotPos(spot, index) {
    if (spot === 'lake') {   // the shore of St. Mary's Lake, nearest the Grotto path, one step back from the water
      const L = LAKES[0], g = PATH_NODES.grotto; let best = null;
      for (let k = 0; k < 72; k++) { const t = k / 72 * TAU, x = L.x + Math.cos(t) * L.rx * 1.06, y = L.y + Math.sin(t) * L.ry * 1.1;
        if (!this.walkable(x, y) || BUILDINGS.some(b => Math.hypot(x - b.x, y - b.y) < 55)) continue;   // well clear of the Grotto
        const d = Math.hypot(x - g[0], y - g[1]) * .3 + (1 - Math.sin(t)) * 60;   // the south shore, so the water is in front of him
        if (!best || d < best.d) best = { x, y, d, t }; }
      return best ? [best.x + index * 14, best.y] : [L.x, L.y + L.ry + 8];
    }
    if (spot === 'quad') { const a = index * 2.1; return [QUAD[0] + Math.cos(a) * 28, QUAD[1] + 18 + Math.sin(a) * 10]; }
    const b = BUILDINGS.find(b => b.place === spot), OFF = SPOT_OFFSETS_AT[spot] || SPOT_OFFSETS, o = OFF[index % OFF.length];
    let x = b.door[0] + o[0], y = b.door[1] + o[1] + Math.floor(index / OFF.length) * 14;
    // never inside a wall, a tree or a lamp: step outward until the spot is open
    for (let r = 0; r < 40 && !this.walkable(x, y); r += 3) { y += 3; if (!this.walkable(x, y)) x += (o[0] >= 0 ? 3 : -3); }
    return [x, y];
  }
  // npcs: the systems layer's NPC table, read for group members' names.
  // Someone with a spot (a professor outside Mendoza, Father Bob at the Basilica...) stands a while,
  // then strolls a few steps around it, pauses, and now and then wanders back: never far, never into a doorway.
  idleStroll(a, dt) {
    if (!a.home) a.home = [a.x, a.y];
    if (!a.goal) {
      a.moving = false;
      if ((a.idleT -= dt) > 0) return;
      const back = Math.hypot(a.x - a.home[0], a.y - a.home[1]) > 8 && Math.random() < .45;
      for (let tries = 0; tries < 8 && !a.goal; tries++) {
        const t = Math.random() * Math.PI * 2, r = 6 + Math.random() * 12;
        const g = back ? a.home.slice() : [a.home[0] + Math.cos(t) * r, a.home[1] + Math.sin(t) * r * .8];
        const inDoorway = BUILDINGS.some(b => Math.hypot(g[0] - b.door[0], g[1] - b.door[1]) < 14);
        const crowded = Object.values(this.actors).some(o => o !== a && Math.hypot(o.x - g[0], o.y - g[1]) < 9);
        if (back || (this.walkable(g[0], g[1]) && !inDoorway && !crowded)) a.goal = g;
      }
      a.idleT = 3 + Math.random() * 6;   // the next pause
      return;
    }
    const dx = a.goal[0] - a.x, dy = a.goal[1] - a.y, d = Math.hypot(dx, dy), v = (a.look.ghost ? 8 : 13) * dt;
    if (d < 1) { a.goal = null; a.moving = false; return; }
    const nx = a.x + dx / d * Math.min(v, d), ny = a.y + dy / d * Math.min(v, d);
    if (!this.walkable(nx, ny)) { a.goal = null; a.moving = false; return; }
    a.x = nx; a.y = ny; a.ang = Math.atan2(dy, dx); a.moving = !a.look.ghost; a.step += dt * 5;
  }
  syncActors(present, npcs = {}) {
    const seen = {}, nodes = Object.keys(PATH_NODES);
    for (const p of present) {
      const group = npcs[p.id] && npcs[p.id].group;
      const members = group ? Array.from({ length: p.count || group.length }, (_, k) => { const i = ((p.offset || 0) + k) % group.length; return { key: p.id + '#' + i, name: group[i], i }; }) : [{ key: p.id, name: null, i: 0 }];
      for (const m of members) {
        seen[m.key] = 1;
        let a = this.actors[m.key];
        if (a && a.spot === p.spot) continue;
        let x, y;
        const h = [...m.key].reduce((a, ch) => a + ch.charCodeAt(0), 0), startNode = nodes[(m.i * 5 + h) % nodes.length];
        if (p.spot === 'roam') { const n = PATH_NODES[startNode]; x = n[0]; y = n[1]; }
        else {
          // the first spot near the door that nobody is already standing on
          let idx = 0, pos;
          do { pos = this.spotPos(p.spot, idx++); } while (idx < 20 && Object.values(this.actors).some(o => !o.roam && Math.hypot(o.x - pos[0], o.y - pos[1]) < 20));
          [x, y] = pos;
        }
        const base = LOOKS[p.id] || LOOKS.roommate, look = group ? { ...base, skin: AVATAR_OPTIONS.skin[(m.i * 3 + 2) % 4], hair: AVATAR_OPTIONS.hair[m.i % 2 ? 0 : 1] } : base;
        const legendary = !!(npcs[p.id] && npcs[p.id].legendary);
        const lead = group && members[0].key !== m.key ? members[0].key : null, L = lead && this.actors[lead];
        if (L && p.spot === 'roam') { x = L.x - 6 * (members.indexOf(m)); y = L.y + 4 * (members.indexOf(m)); }   // start beside the leader
        a = this.actors[m.key] = { id: m.key, base: p.id, name: m.name, look, spot: p.spot, roam: p.spot === 'roam', node: startNode, x, y, home: [x, y], idleT: 2 + Math.random() * 6, ang: Math.PI / 2, step: 0, moving: false, legendary, follow: lead, slotK: members.indexOf(m) };
        // a few people have a scene of their own at one spot: they stay put and do their thing
        if (!a.roam) this.poof(x, y, legendary ? '#ffd257' : look.ghost ? '#cfe6ff' : '#f2d24a');
        if (legendary) for (let k = 0; k < 3; k++) this.poof(x, y, ['#ffe9a0', '#ffc43a', '#fff6d8'][k]);
      }
    }
    for (const id in this.actors) if (!seen[id]) { this.poof(this.actors[id].x, this.actors[id].y, '#ffffff'); delete this.actors[id]; }
  }
  // Game-day banners on the light posts: navy with a gold stripe, or green with gold, swaying a little.
  // The player's own hall flies its colors: a banner each side of the front door, with the hall's initials.
  setHall(d) {
    if (!d) { this.hallBanner = null; return; }
    const hx = c => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6);
    const words = (d.short || d.name.replace(/ (Hall|Community)$/, '')).replace(/[^A-Za-z -]/g, '').split(/[ -]+/).filter(Boolean);
    const text = (words.length > 1 ? words[0][0] + words[1][0] : words[0][0]).toUpperCase();
    this.hallBanner = { main: hx(d.colors[0]), trim: hx(d.colors[1]), text };
  }
  drawHallBanners(ctx, b) {
    const H = this.hallBanner; if (!H) return;
    const [dx, dy] = this.toScreen(b.door[0], b.door[1]), [cx, cy] = this.toScreen(b.x, b.y);
    if (dy < cy + 2) return;   // the door faces away from the camera: the banners are round the back
    const W = 11, HT = 17;
    for (const side of [-1, 1]) {
      const [fx, fy] = this.toScreen(b.door[0] + side * 12, b.y + b.foot[1] + 1);   // on the front wall itself (the door point is out on the lawn), either side of the door
      const x = Math.round(fx - W / 2), y = Math.round(fy - 27), sway = Math.round(Math.sin(this.time * 1.8 + side) * .7);
      ctx.fillStyle = '#2b2f3a'; ctx.fillRect(x - 1, y - 1, W + 2, 1);                      // the rod
      ctx.fillStyle = H.main; ctx.fillRect(x + sway, y, W, HT);                              // the cloth
      ctx.fillStyle = H.trim; ctx.fillRect(x + sway, y, 1, HT); ctx.fillRect(x + sway + W - 1, y, 1, HT);   // side trim
      ctx.fillRect(x + sway + 1, y + 11, W - 2, 1); ctx.fillRect(x + sway + 3, y + 13, W - 6, 1);           // a chevron
      // the initials, in a 3x5 pixel font
      const glyphs = [...H.text].map(ch => PIX_FONT[ch] || PIX_FONT['?']), tw = glyphs.length * 4 - 1;
      let gx = x + sway + Math.round((W - tw) / 2);
      for (const g of glyphs) { for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '1') ctx.fillRect(gx + c, y + 3 + r, 1, 1); gx += 4; }
      ctx.fillStyle = H.main; ctx.fillRect(x + sway, y + HT, 4, 2); ctx.fillRect(x + sway + W - 4, y + HT, 4, 2);   // a swallowtail
    }
  }
  drawBanner(ctx, x, top, seed) {
    const green = (Math.round(seed) >> 3) & 1, sway = Math.round(Math.sin(this.time * 2.2 + seed) * .8);
    const bx = x + 2, by = top + 6, wdt = 5, hgt = 9;
    ctx.fillStyle = '#2b2f3a'; ctx.fillRect(x, by - 1, 7, 1);   // the bracket
    ctx.fillStyle = green ? '#1f7a3a' : '#0c2340'; ctx.fillRect(bx + sway, by, wdt, hgt);
    ctx.fillStyle = '#e2b52a'; ctx.fillRect(bx + sway, by + 2, wdt, 1); ctx.fillRect(bx + sway + 2, by + 4, 1, 3);
    ctx.fillStyle = green ? '#1f7a3a' : '#0c2340'; ctx.fillRect(bx + sway, by + hgt, 2, 1); ctx.fillRect(bx + sway + 3, by + hgt, 2, 1);   // a swallowtail
  }
  // Legendary people glow gold: a soft pulsing halo and a ring on the ground behind them,
  // then sparkles drifting up in front of them.
  drawAura(ctx, sx, sy, front, ghost) {
    const t = this.time, x = Math.round(sx), y = Math.round(sy);
    if (!front) {
      const pulse = .8 + Math.sin(t * 2.6) * .2, s = Math.round(60 + Math.sin(t * 2.6) * 5);
      ctx.save(); ctx.globalAlpha = pulse * .55;   // a warm gold wash, visible even in daylight
      ctx.drawImage(this.goldSprite, x - s / 2, y - 16 - s / 2, s, s);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = pulse * (ghost ? .25 : .7);   // ghosts are see-through: a softer glow keeps their faces readable
      ctx.drawImage(this.goldSprite, x - s / 2, y - 16 - s / 2, s, s);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = .55 + Math.sin(t * 2.6) * .2; ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x + .5, y + .5, 10 + Math.sin(t * 2.6), 4, 0, 0, TAU); ctx.stroke(); ctx.restore();
      return;
    }
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const ph = (t * .55 + i / 7) % 1, ang = i * 2.4 + t * .8;
      const px = x + Math.round(Math.cos(ang) * (6 + i % 3 * 2)), py = y - 2 - Math.round(ph * 30);
      ctx.globalAlpha = Math.sin(ph * Math.PI) * .95;
      ctx.fillStyle = i % 2 ? '#fff3c4' : '#ffc93a';
      ctx.fillRect(px, py, 1, 1); if (i % 3 === 0) { ctx.fillRect(px - 1, py, 3, 1); ctx.fillRect(px, py - 1, 1, 3); }
    }
    ctx.restore();
  }
  poof(x, y, col) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; this.particles.push({ x, y, z: 6, vx: Math.cos(a) * 18, vy: Math.sin(a) * 18, vz: 10 + (i % 3) * 6, life: .7, col }); } }

  // What can the player interact with right now? NPCs first, then doors.
  nearby() {
    const p = this.player;
    let best = null, bd = 1e9;
    for (const id in this.actors) { const a = this.actors[id], d = Math.hypot(a.x - p.x, a.y - p.y); if (d < 20 && d < bd) { bd = d; best = { type: 'npc', id: a.base, actor: id, name: a.name, spot: a.spot }; } }
    // Standing right at a door always means "go in", even with people chatting nearby.
    for (const b of BUILDINGS) if (!b.noEntry && Math.hypot(b.door[0] - p.x, b.door[1] - p.y) < 13) return { type: 'place', id: b.place };
    // whichever is closest wins: a person or a door
    for (const b of BUILDINGS) {
      if (b.noEntry) continue;
      let d = Math.hypot(b.door[0] - p.x, b.door[1] - p.y) + 2;
      // touching any wall of the building counts too, not just the front door
      if (b.foot === 'ellipse') { if (Math.hypot((p.x - b.x) / b.ell[0], (p.y - b.y) / b.ell[1]) < 1.15) d = Math.min(d, 14); }
      else { const ex = Math.max(0, Math.abs(p.x - b.x) - b.foot[0]), ey = Math.max(0, Math.abs(p.y - b.y) - b.foot[1]); d = Math.min(d, Math.hypot(ex, ey) + 10); }
      if (d < 22 && d < bd) { bd = d; best = { type: 'place', id: b.place }; }
    }
    return best;
  }
  // The interface asks the world to play the taxi animation; the rules live in systems.js.
  taxiLeave(done) { const t = this.taxi; this.player.hidden = true; t.phase = 'leaving'; t.v = 0; t.ang = 0; t.done = done; }
  taxiReturn(done) { const t = this.taxi; t.phase = 'arriving'; t.x = WORLD_W + 70; t.done = () => { this.player.hidden = false; this.player.x = TAXI_PARK[0] - 30; this.player.y = TAXI_PARK[1] - 10; this.player.ang = Math.PI; done && done(); }; }
  doorOf(place) { return BUILDINGS.find(b => b.place === place).door; }
  // How far the player is from a building: its door or any of its walls, whichever is closer
  // (the same rule nearby() uses to offer "Enter").
  distToPlace(place) {
    const b = BUILDINGS.find(b => b.place === place), p = this.player; if (!b) return 1e9;
    let d = Math.hypot(b.door[0] - p.x, b.door[1] - p.y);
    if (b.foot === 'ellipse') { if (Math.hypot((p.x - b.x) / b.ell[0], (p.y - b.y) / b.ell[1]) < 1.15) d = Math.min(d, 14); }
    else { const ex = Math.max(0, Math.abs(p.x - b.x) - b.foot[0]), ey = Math.max(0, Math.abs(p.y - b.y) - b.foot[1]); d = Math.min(d, Math.hypot(ex, ey) + 10); }
    return d;
  }
  warp(place) { const d = this.doorOf(place); this.player.x = d[0]; this.player.y = d[1] + 10; this.player.target = null; this.cam.x = this.player.x; this.cam.y = this.player.y; }

  // ---------- camera maths ----------
  // Screen point just above a building's roof, from its baked sprite at the current camera angle.
  roofTop(b) {
    const [sx, sy] = this.toScreen(b.x, b.y), sp = spriteAt(b.model, this.cam.ang);
    if (sp.top === undefined) {   // first visible row of the sprite, found once per angle
      const { width, height } = sp.img, d = sp.img.getContext('2d').getImageData(0, 0, width, height).data;
      sp.top = 0;
      outer: for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (d[(y * width + x) * 4 + 3] > 0) { sp.top = y; break outer; }
    }
    return [sx, sy - sp.ay + sp.top];
  }
  // Smooth scrolling for pixel art: the camera is snapped to whole pixels, so everything
  // on the map rounds the same way and nothing wobbles against anything else. The leftover
  // fraction of a pixel (fx, fy) slides the whole canvas instead (see draw and resize).
  camSnap() {
    const c = Math.cos(this.cam.ang), s = Math.sin(this.cam.ang);
    const px = c * this.cam.x - s * this.cam.y, py = (s * this.cam.x + c * this.cam.y) * SQ;
    return [Math.floor(px), Math.floor(py), px - Math.floor(px), py - Math.floor(py), c, s];
  }
  toScreen(x, y) {
    const [X, Y, , , c, s] = this.camSnap();
    return [this.W / 2 + c * x - s * y - X, this.H * .56 + (s * x + c * y) * SQ - Y];
  }
  toWorld(sx, sy) {
    const [X, Y, , , c, s] = this.camSnap(), a = sx - this.W / 2 + X, b = (sy - this.H * .56 + Y) / SQ;
    return [c * a + s * b, -s * a + c * b];
  }
  // Screen directions (up, right) turned into world directions.
  screenDir(ix, iy) { const c = Math.cos(this.cam.ang), s = Math.sin(this.cam.ang); return [c * ix + s * iy, -s * ix + c * iy]; }

  // One spare pixel on the right and bottom, so the canvas can slide by a fraction of a pixel.
  resize(cssW, cssH, scale) {
    this.S = scale; this.W = Math.ceil(cssW / scale) + 1; this.H = Math.ceil(cssH / scale) + 1; this.cv.width = this.W; this.cv.height = this.H;
    this.cv.style.width = this.W * scale + 'px'; this.cv.style.height = this.H * scale + 'px'; this.fx = this.fy = 0;
  }

  // ---------- per-frame update (movement only; no game rules here) ----------
  update(dt, input, frozen) {
    this.updatePlanes(dt);
    this.time += dt;
    const p = this.player;
    let mx = 0, my = 0;
    if (!frozen) {
      if (input.x || input.y) { [mx, my] = this.screenDir(input.x, input.y); p.target = null; }
      else if (p.target) { const dx = p.target[0] - p.x, dy = p.target[1] - p.y, d = Math.hypot(dx, dy); if (d < 2) { p.target = null; if (p.onArrive) { const f = p.onArrive; p.onArrive = null; f(); } } else { mx = dx / d; my = dy / d; } }
    }
    const len = Math.hypot(mx, my);
    p.moving = len > 0;
    if (p.moving) {
      mx /= len; my /= len;
      const sp = 100 * dt, nx = p.x + mx * sp, ny = p.y + my * sp;
      const moved = this.walkable(nx, ny) ? (p.x = nx, p.y = ny, 1) : this.walkable(nx, p.y) ? (p.x = nx, 1) : this.walkable(p.x, ny) ? (p.y = ny, 1) : 0;
      if (!moved && p.target) { p.target = null; p.onArrive = null; }
      p.ang = Math.atan2(my, mx); p.step += dt * 9;
      if (Math.random() < dt * 6) this.particles.push({ x: p.x - mx * 3, y: p.y - my * 3, z: 0, vx: 0, vy: 0, vz: 6, life: .45, col: this.pathAt(p.x, p.y) ? '#efe6cf' : '#8cc06a' });
    }
    // camera follows, and turns smoothly toward its target angle
    this.cam.x += (p.x - this.cam.x) * Math.min(1, dt * 5);
    this.cam.y += (p.y - this.cam.y) * Math.min(1, dt * 5);
    this.cam.ang += (this.cam.target - this.cam.ang) * Math.min(1, dt * 7);
    if (Math.abs(this.cam.target - this.cam.ang) < .002) this.cam.ang = this.cam.target;
    // NPCs: face the player when close; the leprechaun hops around the quad; the ghost floats
    for (const id in this.actors) {
      const a = this.actors[id];
      a.scene = SCENES[a.base + '@' + a.spot + '@' + this.slot] || SCENES[a.base + '@' + a.spot] || null;   // (this.slot: the time of day, from the last draw)
      if (a.scene === 'fish' && a.sceneAng == null) { const L = LAKES[0]; a.sceneAng = Math.atan2(L.y - a.y, L.x - a.x); }
      if (a.scene) { a.moving = false; a.goal = null; a.ang = a.scene === 'fish' ? a.sceneAng : Math.PI / 2 - this.cam.ang; continue; }
      if (a.roam) {
        if (a.buddy && (!this.actors[a.buddy] || (a.buddyT -= dt) <= 0)) { const B = this.actors[a.buddy]; if (B) B.buddyCool = PAIR.cool; a.buddy = null; a.buddyCool = PAIR.cool; }
        const L = a.follow ? this.actors[a.follow] : a.buddy ? this.actors[a.buddy] : null;
        if (!L) {   // walking alone: stop now and then to do something (the paper, the phone), then walk on
          if (a.pauseT > 0) { a.pauseT -= dt; a.moving = false; if (Math.hypot(p.x - a.x, p.y - a.y) < 28) a.ang = Math.atan2(p.y - a.y, p.x - a.x); continue; }
          if ((a.walkT = (a.walkT == null ? 6 + Math.random() * 14 : a.walkT) - dt) <= 0) { a.walkT = 14 + Math.random() * 18; a.pauseT = 5 + Math.random() * 6; }
        }
        const close = Math.hypot(p.x - a.x, p.y - a.y) < 28 || (L && Math.hypot(p.x - L.x, p.y - L.y) < 28);
        if (close) { a.moving = false; a.ang = Math.atan2(p.y - a.y, p.x - a.x); continue; }
        if (L) {   // walk a step behind and beside the leader, as a pack
          // Follow like a string: aim for a point a few steps from the leader, on the follower's own side of them.
          // The target depends only on where the two of them are, never on which way the leader faces, so a leader
          // who turns around at the end of a path is simply walked past, never circled.
          const k = a.follow ? a.slotK : 1, gap = a.follow ? 7 + 3 * k : 14, dist = Math.hypot(L.x - a.x, L.y - a.y) || .01;
          let mx = 0, my = 0;
          if (dist > gap) { const v = Math.min(dist - gap, (dist > 24 ? 60 : 34) * dt); mx = (L.x - a.x) / dist * v; my = (L.y - a.y) / dist * v; }
          for (const o of Object.values(this.actors)) if (o !== a && !o.scene) { const dx = a.x - o.x, dy = a.y - o.y, dd = Math.hypot(dx, dy); if (dd > 0 && dd < 6) { mx += dx / dd * 10 * dt; my += dy / dd * 10 * dt; } }   // don't stand on anyone
          if (Math.hypot(mx, my) > .05 && this.walkable(a.x + mx, a.y + my)) { a.x += mx; a.y += my; if (dist > gap) { a.ang = Math.atan2(my, mx); a.moving = true; a.step += dt * 5; } else a.moving = false; }
          else a.moving = false;
          continue;
        }
        this.stepRoute(a, 30, dt); a.moving = true;
        for (const o of Object.values(this.actors)) if (o !== a && !o.scene) { const dx = a.x - o.x, dy = a.y - o.y, dd = Math.hypot(dx, dy); if (dd > 0 && dd < 8) { const nx = a.x + dx / dd * 12 * dt, ny = a.y + dy / dd * 12 * dt; if (this.walkable(nx, ny)) { a.x = nx; a.y = ny; } } }   // step aside instead of walking through someone
        continue;
      }
      if (a.base === 'leprechaun') {
        // every few seconds he stops for a jig
        if (a.dance > 0) { a.dance -= dt; a.moving = false; if (a.dance <= 0) a.danceIn = 4 + Math.random() * 5; continue; }
        if ((a.danceIn = (a.danceIn == null ? 2 : a.danceIn) - dt) <= 0) { a.dance = 2.6 + Math.random() * 1.4; continue; }
        if (!a.goal || Math.hypot(a.goal[0] - a.x, a.goal[1] - a.y) < 2) { const t = this.time * .7 + Math.random() * 6; a.goal = [QUAD[0] + Math.cos(t) * 40, QUAD[1] + 4 + Math.sin(t) * 26]; }
        const near = Math.hypot(p.x - a.x, p.y - a.y) < 26;
        if (!near) { const dx = a.goal[0] - a.x, dy = a.goal[1] - a.y, d = Math.hypot(dx, dy), nx = a.x + dx / d * 26 * dt, ny = a.y + dy / d * 26 * dt; if (this.walkable(nx, ny)) { a.x = nx; a.y = ny; } else a.goal = null; a.ang = Math.atan2(dy, dx); a.step += dt * 11; a.moving = true; }
        else { a.moving = false; a.ang = Math.atan2(p.y - a.y, p.x - a.x); }
        if (Math.random() < dt * 4) this.particles.push({ x: a.x + (Math.random() - .5) * 8, y: a.y, z: 4 + Math.random() * 10, vx: 0, vy: 0, vz: 8, life: .8, col: '#f2d24a' });
      } else {
        const near = Math.hypot(p.x - a.x, p.y - a.y) < 40;
        if (near) { a.moving = false; a.goal = null; a.idleT = Math.max(a.idleT || 0, 2); a.ang += Math.atan2(Math.sin(Math.atan2(p.y - a.y, p.x - a.x) - a.ang), Math.cos(Math.atan2(p.y - a.y, p.x - a.x) - a.ang)) * Math.min(1, dt * 6); }
        else this.idleStroll(a, dt);
        if (a.look.ghost && Math.random() < dt * 5) this.particles.push({ x: a.x + (Math.random() - .5) * 10, y: a.y, z: 2 + Math.random() * 14, vx: 0, vy: 0, vz: 5, life: 1.1, col: a.look.mist || '#cfe6ff' });
      }
    }
    this.pairRoamers(dt);
    this.updateActs(dt);
    // background students wander the path network
    for (const w of this.walkers) this.stepRoute(w, w.speed, dt);
    // the taxi: parked, driving off east, or coming back
    const tx = this.taxi;
    if (tx.phase === 'leaving') { tx.v = Math.min(140, tx.v + 110 * dt); tx.x += tx.v * dt; if (Math.random() < dt * 30) this.particles.push({ x: tx.x - 13, y: tx.y + (Math.random() - .5) * 8, z: 1, vx: -10, vy: 0, vz: 6, life: .6, col: '#d8d0c0' }); if (tx.x > WORLD_W + 70) { tx.phase = 'gone'; const f = tx.done; tx.done = null; f && f(); } }
    if (tx.phase === 'arriving') { const d = tx.x - TAXI_PARK[0]; tx.x -= Math.max(14, Math.min(140, d * 2.2)) * dt; tx.ang = Math.PI; if (d <= 0.5) { tx.x = TAXI_PARK[0]; tx.phase = 'parked'; tx.ang = 0; const f = tx.done; tx.done = null; f && f(); } }
    for (const q of this.particles) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 20 * dt; q.life -= dt; }
    this.particles = this.particles.filter(q => q.life > 0);
    this.updateLife(dt);
  }

  // ---------- idle life: what each person is doing while you're not talking to them ----------
  // Two people who roam alone and meet sometimes walk on together for a while (the second one follows).
  pairRoamers(dt) {
    const solo = Object.values(this.actors).filter(a => a.roam && !a.follow && !isPack(a) && human(a.look));
    for (const a of solo) if (a.buddyCool > 0) a.buddyCool -= dt;
    for (const a of solo) {
      if (a.buddy || a.buddyCool > 0) continue;
      const b = solo.find(o => o !== a && !o.buddy && !(o.buddyCool > 0) && o.buddy !== a.id && Math.hypot(o.x - a.x, o.y - a.y) < 24);
      if (!b || Object.values(this.actors).some(o => o.buddy === a.id)) continue;
      // One roll per meeting: most of the time they just pass by. Either way, neither looks for company again for a while.
      const paired = Math.random() < PAIR.chance;
      a.buddyCool = b.buddyCool = paired ? PAIR.cool : PAIR.cool * .4;
      if (paired) { a.buddy = b.id; a.buddyT = PAIR.minT + Math.random() * (PAIR.maxT - PAIR.minT); a.pauseT = 0; }   // a follows b
    }
  }
  // act: 'chat' (with someone close by), a signature thing, or something to pass the time alone.
  updateActs(dt) {
    const p = this.player, list = Object.values(this.actors);
    for (const a of list) {
      if (!a.em || this.time > a.em.until) {
        const L = MOODS[a.base] || EVERYDAY, prev = a.em && a.em.name, opts = L.length > 1 ? L.filter(n => n !== prev) : L, gap = a.em ? 1 + Math.random() * 2.5 : Math.random() * 2;
        a.em = { name: opts[Math.floor(Math.random() * opts.length)], from: this.time + gap, until: this.time + gap + 4.5 + Math.random() * 5 };
      }
      a.act = null; a.with = null;
      if (!human(a.look) || a.base === 'leprechaun') continue;
      if (a.scene) { a.act = a.scene; continue; }
      const sig = SIGNATURE_ACT[a.base], h = hashStr(a.id);
      if (a.moving) {
        const L = a.follow ? this.actors[a.follow] : a.buddy ? this.actors[a.buddy] : list.find(o => o.buddy === a.id || o.follow === a.id);
        const mates = a.base === 'footballers' && !a.follow ? list.filter(o => o.follow === a.id) : [];
        if (mates.length) { a.act = 'football'; a.with = mates[Math.floor((this.time + h) / 2.4) % mates.length].id; }
        else if (L && human(L.look)) { a.act = 'walkchat'; a.with = L.id; }
        else if (a.base === 'olsen' && Math.sin(this.time * .23 + h) > .35) a.act = 'phone';   // sometimes on his phone, even walking
        continue;
      }
      if (Math.hypot(p.x - a.x, p.y - a.y) < 40) continue;   // listening to you
      if (a.base === 'freeman') { a.act = 'football'; a.with = this.catchFor(a); continue; }
      const near = list.find(o => o !== a && !o.scene && human(o.look) && o.base !== 'leprechaun' && Math.hypot(o.x - a.x, o.y - a.y) < 30);
      if (near) {
        a.act = 'chat'; a.with = near.id;
        const want = Math.atan2(near.y - a.y, near.x - a.x); a.ang += Math.atan2(Math.sin(want - a.ang), Math.cos(want - a.ang)) * Math.min(1, dt * 5);
        continue;
      }
      if (sig) { const k = typeof sig === 'function' ? sig(this.time, h) : sig; if (k) { a.act = k; continue; } }
      a.act = every(this.time, h * 3, 4, 1) ? 'phone' : 'think';
    }
  }
  // Coach Freeman's catch partner: the nearest person in range, kept until they leave.
  catchFor(a) {
    const ok = q => q && Math.hypot(q.x - a.x, q.y - a.y) < 70;
    const cur = a.catchId && (this.actors[a.catchId] || this.walkers.find(w => w.key === a.catchId));
    if (ok(cur) && cur !== a) return a.catchId;
    let best = null, bd = 70;
    for (const q of [...Object.values(this.actors).filter(o => o !== a && human(o.look) && !o.scene).map(o => ({ id: o.id, q: o })), ...this.walkers.map(w => ({ id: w.key, q: w }))]) {
      const d = Math.hypot(q.q.x - a.x, q.q.y - a.y); if (d > 14 && d < bd) { bd = d; best = q.id; } }
    a.catchId = best; return best;
  }
  whoIs(id) { return id && (this.actors[id] || this.walkers.find(w => w.key === id)); }
  // After a good interaction, a big heart pops over the person (a green one for the visiting USC and Miami fans).
  cheer(id) { const a = this.actors[id]; if (a) { a.cheerAt = this.time; a.cheerCol = a.base === 'uscfan' || a.base === 'miamifan' ? 'green' : 'red'; } }

  // ---------- drawing ----------
  draw(game, opts = {}) {
    const ctx = this.ctx, W = this.W, H = this.H, cam = this.cam, c = Math.cos(cam.ang), s = Math.sin(cam.ang);
    const snap = this.camSnap(); this.fx = snap[2]; this.fy = snap[3];
    this.cv.style.transform = `translate(${(-this.fx * this.S).toFixed(2)}px,${(-this.fy * this.S).toFixed(2)}px)`;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2b4a2a'; ctx.fillRect(0, 0, W, H);
    // ground: one big image, rotated and squashed like everything else
    const [ox, oy] = this.toScreen(0, 0);
    ctx.setTransform(c, s * SQ, -s, c * SQ, ox, oy); ctx.drawImage(this.ground, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawGroundLife(ctx, W, H);

    // gather everything that stands up, cull, and sort back to front
    const list = [], margin = 140;
    for (const p of this.props) { const [sx, sy] = this.toScreen(p.x, p.y); if (sx > -margin && sx < W + margin && sy > -margin && sy < H + margin * 1.5) list.push({ o: p, sx, sy }); }
    if (this.taxi && this.taxi.phase !== 'gone') { const [sx, sy] = this.toScreen(this.taxi.x, this.taxi.y); list.push({ o: this.taxi, sx, sy }); }
    const night = game ? game.slot >= 2 : false; this.slot = game ? game.slot : 1;
    const people = [];
    if (opts.showPlayer !== false && !this.player.hidden) people.push({ key: 'player', look: this.player.look, ...this.player });
    for (const id in this.actors) people.push({ key: id, ...this.actors[id] });
    if (!(game && game.isNight)) for (const w of this.walkers) people.push({ ...w, moving: true });
    for (const p of people) { const [sx, sy] = this.toScreen(p.x, p.y); if (sx > -40 && sx < W + 40 && sy > -40 && sy < H + 60) list.push({ person: p, sx, sy }); }
    for (const q of this.squirrels || []) { const [sx, sy] = this.toScreen(q.x, q.y); if (sx > -10 && sx < W + 10 && sy > -10 && sy < H + 10) list.push({ squirrel: q, sx, sy }); }
    list.sort((a, b) => a.sy - b.sy);

    // shadows first, all at once
    ctx.globalAlpha = .26;
    for (const it of list) {
      if (it.o && it.o.m) { const sp = spriteAt(it.o.m, it.o.ang + cam.ang); if (sp.shadow) ctx.drawImage(sp.shadow.img, Math.round(it.sx) - sp.shadow.ax, Math.round(it.sy) - sp.shadow.ay); }
      else if (it.person && it.person.look && !it.person.look.ghost) { ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(Math.round(it.sx) + 2, Math.round(it.sy) + 1, 5, 2.5, 0, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    for (const it of list) {
      if (it.squirrel) { this.drawSquirrel(ctx, it.squirrel, it.sx, it.sy); continue; }
      if (it.o) {
        const sp = spriteAt(it.o.m, it.o.ang + cam.ang), bx = Math.round(it.sx), by = Math.round(it.sy);
        if (it.o.kind === 'tree') this.drawTreeInWind(ctx, it.o, sp, bx, by);
        else ctx.drawImage(sp.img, bx - sp.ax, by - sp.ay);
        if (this.gameDay && it.o.kind === 'lamp') this.drawBanner(ctx, bx, by - sp.ay, it.o.x + it.o.y);
        if (it.o.kind === 'building' && it.o.b.place === 'dorm') this.drawHallBanners(ctx, it.o.b);
        continue;
      }
      const p = it.person, frame = p.moving && !p.ride ? 1 + (Math.floor(p.step) & 1) : 0;
      if (p.ride === 'bike') { drawLive(ctx, this.models.bikes[p.bikeColor], it.sx, it.sy, p.ang + cam.ang); it.sy -= 7; }   // the bike, then the rider on the saddle
      const legend = this.actors[p.key] && this.actors[p.key].legendary;
      if (legend) this.drawAura(ctx, it.sx, it.sy, false, p.look.ghost);
      const A = this.actors[p.key], dancing = A && (A.dance > 0 || A.act === 'dance'), seated = A && (A.scene === 'desk' || A.scene === 'tea');
      const fr = dancing ? 1 + (Math.floor(this.time * 8) & 1) : frame;
      const m = personModel(p.key === 'player' ? 'player:' + JSON.stringify(p.look) : p.key, p.look, fr);
      const M = A && (A.act === 'chat' || A.act === 'walkchat') && this.moment(A), laugh = M && M !== 'idea';
      const lift = A && A.act === 'pullup' ? pullLift(this.time, hashStr(A.id)) : 0;
      if (lift || (A && A.act === 'pullup')) p.ang = Math.PI / 2 - cam.ang;
      const ghost = p.look.ghost, bob = lift ? -lift : ghost ? Math.sin(this.time * 2.5) * 2 - 3 : dancing ? -Math.round(Math.abs(Math.sin(this.time * 8)) * 3) : seated ? 2 : laugh ? -(Math.floor(this.time * 7) & 1) : (p.moving && frame ? -1 : 0);
      const spin = dancing ? Math.sin(this.time * 4) * 1.3 : 0;
      if (A && A.act) this.drawAct(ctx, A, it.sx, it.sy, true);
      drawLive(ctx, m, it.sx, it.sy + bob, p.ang + cam.ang + spin, ghost ? { alpha: .62 + Math.sin(this.time * 3) * .1, outlineColor: legend ? 'rgb(255,206,90)' : 'rgb(120,170,220)' } : legend ? { outlineColor: 'rgb(150,100,0)' } : {});
      if (A && A.act) this.drawAct(ctx, A, it.sx, it.sy, false);
      if (A && A.cheerAt != null && this.time - A.cheerAt < 2.6) bigHeart(ctx, Math.round(it.sx) + 15, Math.round(it.sy) - 6, this.time - A.cheerAt, A.cheerCol);
      if (dancing) this.drawNotes(ctx, it.sx, it.sy, A);
      else if (A && A.base === 'leprechaun' && Math.floor(this.time / 2.5) % 2 === 0) moodBubble(ctx, Math.round(it.sx) + 3, Math.round(it.sy) - 22, 'clover');
      if (legend) this.drawAura(ctx, it.sx, it.sy, true);
      // (names float over people as HTML labels; see index.html)
    }
    // the selected building (at its door, or its menu open): a pulsing gold border, drawn over everything
    if (this.selected) {
      const b = BUILDINGS.find(b => b.place === this.selected);
      if (b) {
        const [sx, sy] = this.toScreen(b.x, b.y), sp = spriteAt(b.model, cam.ang), r = goldRing(sp);
        ctx.globalAlpha = .85 + Math.sin(this.time * 4) * .15;
        ctx.drawImage(r.img, Math.round(sx) - sp.ax - r.P, Math.round(sy) - sp.ay - r.P);
        ctx.globalAlpha = 1;
      }
    }
    if (this.snow) {
      if (!this.flakes) this.flakes = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), s: .4 + Math.random() * .6 }));
      ctx.fillStyle = '#ffffff';
      for (const f of this.flakes) { f.y += .0018 * f.s; f.x += Math.sin(this.time * 1.3 + f.s * 9) * .0004; if (f.y > 1) { f.y = 0; f.x = Math.random(); } ctx.globalAlpha = .55 + f.s * .45; ctx.fillRect(Math.round(f.x * W), Math.round(f.y * H), f.s > .8 ? 2 : 1, f.s > .8 ? 2 : 1); }
      ctx.globalAlpha = 1;
    }
    this.drawSkyLife(ctx, W, H);
    if (game && !game.isNight) this.drawPlanes(ctx);
    if (this.pin) this.drawPin(ctx, this.pin);
    for (const q of this.particles) { const [sx, sy] = this.toScreen(q.x, q.y); ctx.globalAlpha = clamp(q.life * 1.6, 0, 1); ctx.fillStyle = q.col; ctx.fillRect(Math.round(sx), Math.round(sy - q.z), 1, 1); }
    ctx.globalAlpha = 1;

    // time-of-day light: tint everything, then add the glows back on top
    const slot = game ? game.slot : 1;
    const tint = ['rgb(255,238,218)', null, 'rgb(255,178,150)', 'rgb(64,78,148)'][slot];
    if (tint) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
    if (night) {
      ctx.globalCompositeOperation = 'lighter';
      const k = slot === 3 ? 1 : .55;
      ctx.globalAlpha = k;
      for (const it of list) {
        if (!it.o || !it.o.glow) continue;
        const sp = spriteAt(it.o.glow, it.o.ang + cam.ang); ctx.drawImage(sp.img, Math.round(it.sx) - sp.ax, Math.round(it.sy) - sp.ay);
        if (it.o.kind === 'lamp') ctx.drawImage(this.glowSprite, Math.round(it.sx) - 24, Math.round(it.sy) - 34);
      }
      for (const id in this.actors) if (this.actors[id].legendary) { const [sx, sy] = this.toScreen(this.actors[id].x, this.actors[id].y); ctx.globalAlpha = .3; ctx.drawImage(this.goldSprite, Math.round(sx) - 32, Math.round(sy) - 48); }
      for (const id in this.actors) if (this.actors[id].look.ghost && !this.actors[id].legendary) { const [sx, sy] = this.toScreen(this.actors[id].x, this.actors[id].y); ctx.globalAlpha = .9; ctx.drawImage(this.glowSprite, Math.round(sx) - 24, Math.round(sy) - 34); }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
    this.drawCandleGlow(ctx, night);
  }

  // ---------- little pixel props for idle life (screen space, 1 px = 1 canvas pixel) ----------
  // Shared moments between two people chatting: in each 10-second window a pair may have one, at a random point, for 2 seconds.
  moment(a) {
    if (!a.with) return null;
    const pair = hashStr([a.id, a.with].sort().join()), win = Math.floor((this.time + pair % 10) / 10), r = prand(pair * 7 + win * 13);
    if (r > .7) return null;   // not every window
    const at = (this.time + pair % 10) % 10, start = prand(pair + win * 31) * 7;
    return at >= start && at < start + 2 ? MOMENTS[Math.floor(prand(pair * 3 + win * 17) * MOMENTS.length)] : null;
  }
  drawMoment(ctx, a, x, y, M, first) {
    const t = this.time, o = this.whoIs(a.with);
    switch (M) {
      case 'laugh': bubble(ctx, x + 3, y - 28, 11, 7); glyph(ctx, first ? 'HA' : 'HA', x + 5, y - 27, '#c8322a'); break;
      case 'highfive': if (first && o) { const [ox, oy] = this.toScreen(o.x, o.y), mx = Math.round((x + ox) / 2), my = Math.round((y + oy) / 2) - 16, k = Math.floor(t * 8) % 2;
        ctx.fillStyle = '#ffd257'; for (const [dx, dy] of [[0, -3 - k], [0, 3 + k], [-3 - k, 0], [3 + k, 0], [-2, -2], [2, 2], [-2, 2], [2, -2]]) ctx.fillRect(mx + dx, my + dy, 1, 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 1, my - 1, 3, 3); } break;
      case 'wow': bubble(ctx, x + 3, y - 28, 9, 7); glyph(ctx, '!?', x + 4, y - 27, '#1f5fae'); break;
      case 'love': for (let k = 0; k < 2; k++) { const ph = (t * .8 + k / 2) % 1; heart(ctx, x + 2 + Math.round(Math.sin(ph * 6 + k) * 3), y - 20 - Math.round(ph * 10), ph); } break;
      case 'idea': moodBubble(ctx, x + 3, y - 20, 'bulb'); break;
      case 'thumbs': moodBubble(ctx, x + 3, y - 20, 'thumbs'); break;
      case 'cheers': moodBubble(ctx, x + 3, y - 20, first ? 'coffee' : 'tea'); if (first && o) { const [ox] = this.toScreen(o.x, o.y); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round((x + ox) / 2), y - 24 - Math.floor(t * 6) % 2, 1, 1); } break;
      case 'music': for (let k = 0; k < 2; k++) { const ph = (t * .9 + k / 2) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = k ? '#2f9d55' : '#e2b52a'; const nx = x + 3 + Math.round(Math.sin(ph * 6 + k) * 3), ny = y - 20 - Math.round(ph * 10); ctx.fillRect(nx, ny + 3, 2, 2); ctx.fillRect(nx + 1, ny, 1, 4); ctx.fillRect(nx + 2, ny, 1, 1); } ctx.globalAlpha = 1; break;
    }
  }
  // back = true: the part behind the body (drawn first). The face is at about sy-12; hands at about sy-6.
  drawAct(ctx, a, sx, sy, back) {
    if (a.act === 'pullup') { this.drawPullup(ctx, a, Math.round(sx), Math.round(sy), back); return; }
    if (a.act === 'megaphone' || a.act === 'calc' || a.act === 'coin' || a.act === 'candle' || a.act === 'dove') { this.drawThemed(ctx, a, Math.round(sx), Math.round(sy), back); return; }
    const t = this.time, h = hashStr(a.id), A = a.ang + this.cam.ang, fx = Math.cos(A), fy = Math.sin(A) * SQ, away = fy < -.15;
    const x = Math.round(sx), y = Math.round(sy), R = (X, Y, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(X), Math.round(Y), w, hh); };
    const hx = x + Math.round(fx * 4), hy = y - 7 + Math.round(fy * 2);   // the hands, in front of the body
    const held = (draw) => { if (back === away) draw(); };                 // held things go behind the body when facing away
    switch (a.act) {
      case 'phone': held(() => {
        R(hx - 1, hy - 3, 3, 5, '#1b1d24'); R(hx, hy - 2, 1, 3, (Math.floor(t * 3 + h) % 4) ? '#7fd0ff' : '#c8f0ff');
        if (!back && a.base === 'olsen') for (let k = 0; k < 2; k++) { const ph = (t * .7 + k / 2 + h) % 1; if (ph < .9) heart(ctx, hx + 2 + Math.round(Math.sin(ph * 7 + k) * 3), hy - 6 - Math.round(ph * 14), ph); }
      }); break;
      case 'paper': held(() => drawPaper(ctx, x, y, t, h, away, a.base === 'reed', a.look.skin));
        if (!back && a.base === 'reed') { const k = (t + h) % 9; if (k < 3) this.drawTicker(ctx, x, y, h, Math.min(1, k * 4, (3 - k) * 4)); }   // the market pops up for a moment
        break;
      case 'think': if (!back) {
        if (!a.em || t < a.em.from) break;   // a pause between thoughts
        R(x + 5, y - 17, 1, 1, '#fff'); R(x + 6, y - 19, 1, 1, '#fff');
        moodBubble(ctx, x + 6, y - 20, a.em.name);
      } break;
      case 'laptop': held(() => {   // Prof. Ke, coding wherever he is
        R(hx - 4, hy - 1, 9, 2, '#8a8f99'); R(hx - 4, hy - 7, 9, 6, '#2a2e38'); R(hx - 3, hy - 6, 7, 4, '#0f1a14');
        for (let r = 0; r < 3; r++) R(hx - 3 + (r % 2), hy - 6 + r + (r > 1 ? 1 : 0), 2 + ((Math.floor(t * 4) + r * 3 + h) % 4), 1, r === 1 ? '#e2b52a' : '#5ee08a');
      }); if (!back) codeBits(ctx, x, y - 18, t, h); break;
      case 'desk': if (!back) {   // Prof. Ke at his table, coding
        R(x - 10, y - 5, 21, 2, '#a7774a'); R(x - 10, y - 3, 21, 2, '#7d5634'); R(x - 9, y - 1, 2, 4, '#5e3f25'); R(x + 8, y - 1, 2, 4, '#5e3f25');
        R(x - 9, y - 6, 8, 1, '#8a8f99'); R(x - 9, y - 10, 8, 4, '#3a3f4b'); R(x - 6, y - 8, 2, 1, '#e2b52a');   // the laptop, off to one side, lid toward us
        R(x - 8, y - 10, 6, 1, Math.floor(t * 2) % 2 ? '#7cffb0' : '#4fd98a');                               // its screen glow over the top
        R(x + 5, y - 8, 3, 3, '#f4f0e2'); R(x + 8, y - 7, 1, 1, '#f4f0e2'); R(x + 5, y - 8, 3, 1, '#6b4426');   // a coffee mug
        codeBits(ctx, x - 6, y - 16, t, h, true);
      } break;
      case 'tea': if (back) { R(x + 11, y - 27, 1, 30, '#5a5f6a'); break; }   // the umbrella pole, behind him
        { const cx = x + 4, top = y - 28;   // a navy and gold umbrella
          for (let r = 0; r < 7; r++) { const w = 6 + r * 4; for (let i = 0; i < w; i++) { const col = (Math.floor((i - w / 2) / 4) & 1) ? '#e2b52a' : '#0c2340'; R(cx - w / 2 + i, top + r, 1, 1, col); } }
          for (let i = -15; i < 15; i += 3) R(cx + i, top + 7, 2, 1, '#f4f0e2');
          R(cx, top - 2, 1, 2, '#e2b52a');
          R(x - 6, y - 5, 13, 2, '#f4f0e2'); R(x - 6, y - 3, 13, 1, '#cfc8b4'); R(x, y - 2, 1, 5, '#5a5f6a'); R(x - 2, y + 2, 5, 1, '#5a5f6a');   // the little round table
          const sip = (t + h) % 7 < 1.2;   // now and then he sips
          const ux = sip ? x + 2 : x + 2, uy = sip ? y - 12 : y - 8;
          R(ux - 3, uy + 2, 7, 1, '#ffffff'); R(ux - 2, uy - 1, 4, 3, '#ffffff'); R(ux - 2, uy - 1, 4, 1, '#e2b52a'); R(ux + 2, uy, 1, 1, '#ffffff');
          if (!sip) for (let k = 0; k < 2; k++) { const ph = (t * .6 + k / 2) % 1; ctx.globalAlpha = 1 - ph; R(ux - 1 + k + Math.round(Math.sin(ph * 6 + k) * 1), uy - 3 - Math.round(ph * 7), 1, 1, '#ffffff'); ctx.globalAlpha = 1; } }
        break;
      case 'fish': {   // Prof. Ackermann, fishing: rod, line, a bobber, and now and then a fish
        const [wx, wy] = this.toScreen(a.x + Math.cos(a.ang) * 26, a.y + Math.sin(a.ang) * 26), [tx0, ty0] = this.toScreen(a.x + Math.cos(a.ang) * 13, a.y + Math.sin(a.ang) * 13);
        const tipX = Math.round(tx0), tipY = Math.round(ty0) - 17, bob = (t + h) % 9, bite = bob > 7 && bob < 8.2;
        if (back === away) { line(ctx, hx, hy, tipX, tipY, '#6b4426'); }
        if (back) { R(x - 7, y - 3, 4, 4, '#8a9099'); R(x - 7, y - 3, 4, 1, '#b6bcc6'); break; }   // his bucket
        const bx = Math.round(wx), by = Math.round(wy) + (bite ? 1 : Math.round(Math.sin(t * 2.2) * .6));
        ctx.globalAlpha = .7; line(ctx, tipX, tipY, bx, by - 1, '#e8e8e8'); ctx.globalAlpha = 1;
        R(bx - 1, by - 1, 2, 1, '#e8473a'); R(bx - 1, by, 2, 1, '#ffffff');
        const rp = (t * .8) % 1; ctx.globalAlpha = .6 * (1 - rp); ctx.strokeStyle = '#d8eef8'; ctx.beginPath(); ctx.ellipse(bx, by + 1, 2 + rp * 6, 1 + rp * 2.5, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        if (bite) { R(x - 1, y - 25, 2, 4, '#ffd257'); R(x - 1, y - 20, 2, 1, '#ffd257'); }
        if (bob > 7.4 && bob < 8.6) { const f = (bob - 7.4) / 1.2, fxp = bx + 4 + f * 8, fyp = by - Math.sin(f * Math.PI) * 12; R(fxp - 2, fyp, 4, 2, '#b8c6d2'); R(fxp + 2, fyp - 1, 1, 1, '#b8c6d2'); R(fxp + 2, fyp + 2, 1, 1, '#b8c6d2'); R(fxp - 1, fyp, 1, 1, '#1b1b20'); }
      } break;
      case 'football': {   // Coach Freeman plays catch with whoever is near, or tosses it up to himself
        if (back) break;
        const q = this.whoIs(a.with), P = 2.4, ph = (t + h) % P;
        let px0 = hx, py0 = hy - 2, px1 = hx, py1 = hy - 2, f, high;
        if (q) { const [qx, qy] = this.toScreen(q.x, q.y); px1 = Math.round(qx); py1 = Math.round(qy) - 9; if (!a.moving) a.ang = Math.atan2(q.y - a.y, q.x - a.x); }
        if (q) { if (ph < 1) { f = ph; } else if (ph > 1.2 && ph < 2.2) { f = 1 - (ph - 1.2); } else f = ph < 1.2 ? 1 : 0; high = 16; }
        else { f = 0; high = 0; const u = (t * 1.4 + h) % 1; py0 = hy - 2 - Math.round(Math.sin(u * Math.PI) * 14); py1 = py0; }
        const bx = px0 + (px1 - px0) * f, by = py0 + (py1 - py0) * f - Math.sin(f * Math.PI) * high;
        drawFootball(ctx, Math.round(bx), Math.round(by), f > 0 && f < 1 ? Math.floor(t * 9) % 2 : 0);
      } break;
      case 'tennis': {   // Prof. Waddell: a little rally, ball out and back with a bounce
        const P = 1.8, ph = ((t + h) % P) / P, out = ph < .5 ? ph * 2 : (1 - ph) * 2;
        const rx = x + (fx >= 0 ? 5 : -6), ry = y - 9, swing = ph < .08 || ph > .92 ? -2 : 0;
        if (back) break;
        R(rx, ry + 3 + swing, 1, 4, '#3b3e48'); R(rx - 2, ry - 4 + swing, 5, 7, '#1f5fae'); R(rx - 1, ry - 3 + swing, 3, 5, '#d8ecf8'); R(rx, ry - 3 + swing, 1, 5, '#9fbcd6');   // the racket
        const [ex, ey] = this.toScreen(a.x + Math.cos(a.ang) * 22, a.y + Math.sin(a.ang) * 22);
        const bx = rx + 1 + (ex - rx) * out, groundY = ey, by = (ry + (groundY - ry) * out) - Math.abs(Math.sin(out * Math.PI * 2)) * 6;
        R(bx - 1, by - 1, 3, 3, '#5a6a10'); R(bx, by - 1, 2, 2, '#e4ff4a');
        if (out > .97) { R(bx - 1, groundY + 1, 1, 1, '#ffffff'); R(bx + 2, groundY + 1, 1, 1, '#ffffff'); }
      } break;
      case 'chat': case 'walkchat': if (!back) {
        const M = this.moment(a), pair = hashStr([a.id, a.with || ''].sort().join()), first = a.id < (a.with || '');
        if (M) { this.drawMoment(ctx, a, x, y, M, first); break; }
        const turn = Math.floor((t + pair % 5) / 5) % 2 === (first ? 0 : 1);   // about five seconds each to "talk"
        if (turn && a.em && t >= a.em.from && (a.act === 'chat' || Math.floor(t / 6 + pair) % 2 === 0)) moodBubble(ctx, x + 3, y - 20, a.em.name);
      } break;
    }
  }
  // Pull-ups on a little bar: posts behind, the bar and hands in front, a rep count and a drop of sweat.
  drawPullup(ctx, a, x, y, back) {
    const R = (X, Y, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, w, hh); }, h = hashStr(a.id), lift = pullLift(this.time, h), top = y - 25;
    if (back) { R(x - 10, top, 2, 26, '#4a4f5c'); R(x + 9, top, 2, 26, '#4a4f5c'); R(x - 11, y, 4, 1, '#2b2f3a'); R(x + 8, y, 4, 1, '#2b2f3a'); return; }
    R(x - 10, top - 1, 21, 2, '#8a8f99'); R(x - 10, top - 1, 21, 1, '#b6bcc6');   // the bar
    const S = '#' + ((a.look.skin >>> 0) & 0xffffff).toString(16).padStart(6, '0'), sh = '#' + ((a.look.shirt >>> 0) & 0xffffff).toString(16).padStart(6, '0');
    for (const side of [-1, 1]) { const hx = x + side * 4; R(hx, top - 1, 2, 2, S); line(ctx, hx + (side < 0 ? 1 : 0), top + 1, x + side * 4, y - 9 - lift, sh); }   // hands on the bar, arms down to the shoulders
    const reps = Math.floor((this.time + h) * 2.4 / Math.PI) % 10 + 1;
    ctx.globalAlpha = .9; glyph(ctx, String(reps % 10), x + 12, top - 6, '#2f9d55'); ctx.globalAlpha = 1;
    if (lift > 4) R(x + 5, y - 17 - lift + Math.round(this.time * 6) % 3, 1, 2, '#7fd0ff');   // a drop of sweat at the top
  }
  // Themed props: Olsen's megaphone (marketing), Donovan's adding machine (accounting), Ackermann's coin flip (finance),
  // Father Pete's candle and Father Bob's dove (gentle, peaceful signs).
  drawThemed(ctx, a, x, y, back) {
    const t = this.time, h = hashStr(a.id), R = (X, Y, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, w, hh); };
    const A = a.ang + this.cam.ang, fx = Math.cos(A), away = Math.sin(A) * SQ < -.15, hx = x + Math.round(fx * 4), hy = y - 7;
    const prop = back === away;   // the held thing: behind the body when facing away, in front otherwise; effects always in front
    switch (a.act) {
      case 'megaphone': {   // shouting about Mendoza: a red cone, sound waves, and a heart or a star flying out
        const d = fx >= 0 ? 1 : -1, mx = hx + d * 1, my = hy - 5;
        if (prop) { R(mx, my, 2, 3, '#f4f0e2'); for (let i = 0; i < 5; i++) R(mx + d * (2 + i), my - Math.floor(i / 2), 1, 3 + Math.floor(i / 2) * 2, i === 4 ? '#f4f0e2' : '#d8402f'); }
        if (back) break;
        for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k / 3) % 1, wx = mx + d * (8 + ph * 10); ctx.globalAlpha = 1 - ph; R(Math.round(wx), my - 1 - Math.round(ph * 2), 1, 5 + Math.round(ph * 4), '#ffffff'); }
        ctx.globalAlpha = 1; const ph = (t * .7 + h * .01) % 1; if (ph < .8) moodIcon(ctx, Math.round(mx + d * (10 + ph * 10)), Math.round(my - 6 - ph * 8), (Math.floor(t * .7) % 2) ? 'heart' : 'star', 1 - ph);
      } break;
      case 'calc': {   // an adding machine, its paper tape curling out, numbers adding up
        if (prop) { R(hx - 3, hy - 3, 7, 5, '#3b3e48'); R(hx - 2, hy - 2, 5, 1, '#5ee08a'); R(hx - 2, hy, 1, 1, '#b6bcc6'); R(hx, hy, 1, 1, '#b6bcc6'); R(hx + 2, hy, 1, 1, '#d8402f'); }
        if (back) break;
        const len = Math.floor((t * 3 + h) % 12); for (let i = 0; i < len; i++) R(hx - 1 + Math.round(Math.sin(i * .6) * 1), hy - 4 - i, 3, 1, i % 3 === 2 ? '#8a8f99' : '#f4f0e2');
        const ph = (t * .8 + h * .01) % 1; ctx.globalAlpha = 1 - ph; glyph(ctx, '$', hx + 6, Math.round(hy - 10 - ph * 8), '#2f9d55'); ctx.globalAlpha = 1;
      } break;
      case 'coin': {   // flipping a coin: up, spinning, caught
        if (back) break;
        const P = 1.3, ph = ((t + h) % P) / P, hgt = Math.sin(ph * Math.PI) * 16, w = Math.max(1, Math.round(Math.abs(Math.cos(t * 14)) * 3));
        const cx = hx, cy = Math.round(hy - 3 - hgt); R(cx - Math.floor(w / 2), cy - 1, w, 3, '#e2b52a'); if (w > 1) R(cx, cy, 1, 1, '#ffd257');
      } break;
      case 'candle': {   // a small lit candle held in both hands, with a soft glow
        if (prop) { R(hx - 1, hy - 5, 2, 5, '#f4f0e2'); R(hx - 2, hy - 1, 4, 1, '#e2b52a'); }
        if (back) break;
        const fl = Math.round(Math.sin(t * 9 + h) * .6); ctx.globalAlpha = .25; ctx.fillStyle = '#ffd257'; ctx.beginPath(); ctx.arc(hx, hy - 8, 5 + fl, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        R(hx - 1, hy - 8 + fl, 2, 2, '#ffb43a'); R(hx, hy - 9 + fl, 1, 1, '#fff2b0');
      } break;
      case 'dove': {   // a white dove circling gently overhead
        if (back) break;
        const ang = t * 1.4 + h, dx = Math.round(x + Math.cos(ang) * 12), dy = Math.round(y - 22 + Math.sin(ang) * 2), flap = Math.floor(t * 6) % 2;
        const dir = Math.cos(ang + 1.6) > 0 ? 1 : -1;
        R(dx - 2, dy, 6, 2, '#ffffff'); R(dx + (dir > 0 ? 4 : -3), dy - 1, 2, 2, '#ffffff'); R(dx + (dir > 0 ? 5 : -3), dy - 1, 1, 1, '#1b1d24'); R(dx + (dir > 0 ? 6 : -4), dy, 1, 1, '#e8b04a');   // body, head, eye, beak
        R(dx - (dir > 0 ? 3 : -4), dy + 1, 1, 1, '#e8eef6');   // tail
        R(dx - 1, dy - 1 - flap * 2, 3, 1 + flap, '#e8eef6'); R(dx, dy - 2 - flap * 2, 2, 1, '#ffffff');   // the wing, flapping
        ctx.globalAlpha = .5; R(dx + 1, dy + 3 + flap, 1, 1, '#ffd257'); ctx.globalAlpha = 1;
      } break;
    }
  }
  // Prof. Reed's market: a tiny floating chart, green going up, red going down.
  drawTicker(ctx, x, y, h, pop = 1) {
    ctx.globalAlpha = pop;
    const t = this.time, X = x + 7, Y = y - 28 + Math.round((1 - pop) * 4 + Math.sin(t * 1.5) * 1);
    ctx.fillStyle = '#11131a'; ctx.fillRect(X - 1, Y - 1, 17, 11); ctx.fillStyle = '#f4f0e2'; ctx.fillRect(X, Y, 15, 9);
    let prev = null;
    for (let i = 0; i < 8; i++) {
      const v = Math.round(4 + Math.sin(t * 1.7 + i * .9 + h) * 2.2 + Math.sin(t * .6 + i * 1.7) * 1.5), px = X + 1 + i * 2, py = Y + 8 - Math.max(1, Math.min(7, v));
      if (prev) line(ctx, prev[0], prev[1], px, py, py <= prev[1] ? '#2f9d55' : '#d8402f');
      prev = [px, py];
    }
    const up = Math.sin(t * 1.7 + 7 * .9 + h) > Math.sin(t * 1.7 + 6 * .9 + h);
    ctx.fillStyle = up ? '#2f9d55' : '#d8402f';
    if (up) { ctx.fillRect(X + 17, Y + 1, 1, 1); ctx.fillRect(X + 16, Y + 2, 3, 1); ctx.fillRect(X + 15, Y + 3, 5, 1); }
    else { ctx.fillRect(X + 15, Y + 5, 5, 1); ctx.fillRect(X + 16, Y + 6, 3, 1); ctx.fillRect(X + 17, Y + 7, 1, 1); }
    ctx.globalAlpha = 1;
  }
  // The leprechaun's jig: music notes floating up around him.
  drawNotes(ctx, sx, sy, a) {
    for (let k = 0; k < 3; k++) {
      const ph = (this.time * .9 + k / 3) % 1, x = Math.round(sx + Math.sin(ph * 6 + k * 2) * 8), y = Math.round(sy - 22 - ph * 16);
      ctx.globalAlpha = 1 - ph; ctx.fillStyle = k % 2 ? '#2f9d55' : '#e2b52a';
      ctx.fillRect(x, y + 3, 2, 2); ctx.fillRect(x + 1, y, 1, 4); ctx.fillRect(x + 2, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // Portrait for the dialogue box: the same model, bigger, turned to face you.
  portrait(canvas, key, look, t) {
    const W = canvas.width, H = canvas.height, x = canvas.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false;
    const m = personModel(key === 'player' ? 'player:' + JSON.stringify(look) : key, look, 0);
    const sc = 3, ang = Math.PI / 2 - .45 + Math.sin(t || 0) * .15;
    const { sw, sh, n, strip } = m, c = Math.cos(ang), s = Math.sin(ang);
    const base = Math.max(H - 10, n * sc + 2);   // tall hats: show from the chest up
    const pc = this._pc && this._pc.width === W && this._pc.height === H ? this._pc : (this._pc = makeCanvas(W, H)), px = pc.getContext('2d');
    px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, W, H); px.imageSmoothingEnabled = false;
    // draw every layer sc times so the layers touch (no see-through stripes)
    for (let k = 0; k < n; k++) for (let j = 0; j < sc; j++) { px.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, W / 2, base - k * sc - j); px.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
    px.setTransform(1, 0, 0, 1, 0, 0);
    // a dark outline, like the people on the map
    const ol = this._po && this._po.width === W && this._po.height === H ? this._po : (this._po = makeCanvas(W, H)), ox = ol.getContext('2d');
    ox.globalCompositeOperation = 'copy'; ox.drawImage(pc, 0, 0); ox.globalCompositeOperation = 'source-in'; ox.fillStyle = 'rgb(24,20,34)'; ox.fillRect(0, 0, W, H); ox.globalCompositeOperation = 'source-over';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) x.drawImage(ol, dx, dy);
    x.drawImage(pc, 0, 0);
  }

}

window.DomerWorld = { World, LOOKS, AVATAR_OPTIONS, BUILDINGS, LANDMARKS };
