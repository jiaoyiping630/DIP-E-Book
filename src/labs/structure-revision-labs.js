'use strict';
(() => {
const X = CourseCore;

// 1. Fast O(W*H) Van Herk / Gil-Werman 1D sliding extreme -> exact flat square morphology at any radius r in ~1.5ms!
function lineExtreme1D(src, len, stride, offset0, r, isMax) {
 const win = 2 * r + 1;
 if (r <= 0 || len <= 0) return;
 const f = new Float64Array(len), g = new Float64Array(len), out = new Float64Array(len);
 for (let i = 0; i < len; i++) {
  const v = src[offset0 + i * stride];
  f[i] = (i % win === 0) ? v : (isMax ? Math.max(f[i - 1], v) : Math.min(f[i - 1], v));
 }
 for (let i = len - 1; i >= 0; i--) {
  const v = src[offset0 + i * stride];
  g[i] = (i === len - 1 || (i + 1) % win === 0) ? v : (isMax ? Math.max(g[i + 1], v) : Math.min(g[i + 1], v));
 }
 for (let i = 0; i < len; i++) {
  const a = i - r, b = i + r;
  if (a < 0 && b >= len) {
   out[i] = g[0];
  } else if (a < 0) {
   out[i] = f[b];
  } else if (b >= len) {
   out[i] = g[a];
  } else {
   out[i] = isMax ? Math.max(g[a], f[b]) : Math.min(g[a], f[b]);
  }
 }
 for (let i = 0; i < len; i++) src[offset0 + i * stride] = out[i];
}

function fastSquareExtreme(a, w, h, r, isMax) {
 const out = Float64Array.from(a);
 if (r <= 0) return out;
 for (let y = 0; y < h; y++) lineExtreme1D(out, w, 1, y * w, r, isMax);
 for (let x = 0; x < w; x++) lineExtreme1D(out, h, w, x, r, isMax);
 return out;
}

function fastSquareMorph(a, w, h, r, mode) {
 if (r <= 0) return Float64Array.from(a);
 if (mode === 'erode') return fastSquareExtreme(a, w, h, r, false);
 if (mode === 'dilate') return fastSquareExtreme(a, w, h, r, true);
 if (mode === 'open') return fastSquareExtreme(fastSquareExtreme(a, w, h, r, false), w, h, r, true);
 if (mode === 'close') return fastSquareExtreme(fastSquareExtreme(a, w, h, r, true), w, h, r, false);
 return Float64Array.from(a);
}

// 2. Fast exact disk extreme using chord decomposition: O(W*H*(2r+1)) instead of O(W*H*pi*r^2)
function fastDiskExtreme(a, w, h, r, isMax, replicateBorder = true) {
 if (r <= 0) return Float64Array.from(a);
 const chords = [];
 for (let dy = -r; dy <= r; dy++) {
  chords.push([dy, Math.floor(Math.sqrt(r * r - dy * dy))]);
 }
 const rowBufs = new Map();
 for (const [, hw] of chords) {
  if (!rowBufs.has(hw)) {
   const buf = Float64Array.from(a);
   for (let y = 0; y < h; y++) lineExtreme1D(buf, w, 1, y * w, hw, isMax);
   rowBufs.set(hw, buf);
  }
 }
 const out = new Float64Array(w * h);
 for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
   let best = isMax ? -Infinity : Infinity;
   for (let k = 0; k < chords.length; k++) {
    const dy = chords[k][0], hw = chords[k][1];
    let yy = y + dy;
    if (yy < 0 || yy >= h) {
     if (!replicateBorder) {
      const q = 0;
      best = isMax ? Math.max(best, q) : Math.min(best, q);
      continue;
     }
     yy = yy < 0 ? 0 : h - 1;
    }
    const v = rowBufs.get(hw)[yy * w + x];
    if (isMax ? v > best : v < best) best = v;
   }
   out[y * w + x] = best;
  }
 }
 return out;
}

function fastDiskMorph(a, w, h, r, mode) {
 if (r <= 0) return Float64Array.from(a);
 if (mode === 'erode') return fastDiskExtreme(a, w, h, r, false, true);
 if (mode === 'dilate') return fastDiskExtreme(a, w, h, r, true, true);
 if (mode === 'open') return fastDiskExtreme(fastDiskExtreme(a, w, h, r, false, true), w, h, r, true, true);
 if (mode === 'close') return fastDiskExtreme(fastDiskExtreme(a, w, h, r, true, true), w, h, r, false, true);
 if (mode === 'bottom') {
  const cl = fastDiskExtreme(fastDiskExtreme(a, w, h, r, true, true), w, h, r, false, true);
  return Float64Array.from(a, (v, i) => cl[i] - v);
 }
 if (mode === 'top') {
  const op = fastDiskExtreme(fastDiskExtreme(a, w, h, r, false, true), w, h, r, true, true);
  return Float64Array.from(a, (v, i) => v - op[i]);
 }
 return Float64Array.from(a);
}

// 3. Exact O(W*H) Meijster / Felzenszwalb 2D Euclidean Distance Transform (distance inside foreground mask>0 to nearest 0)
function exactEDT(mask, w, h) {
 const INF = 1e12, g = new Float64Array(w * h);
 // Pass 1: columns (include 1px virtual background outside image border? Wait: MATLAB bwdist(~BW) only measures distance to actual 0 pixels inside image, NOT virtual outside border!)
 for (let x = 0; x < w; x++) {
  let d = INF;
  for (let y = 0; y < h; y++) {
   d = mask[y * w + x] ? d + 1 : 0;
   g[y * w + x] = d * d;
  }
  d = INF;
  for (let y = h - 1; y >= 0; y--) {
   d = mask[y * w + x] ? d + 1 : 0;
   if (d * d < g[y * w + x]) g[y * w + x] = d * d;
  }
 }
 // Pass 2: rows via lower envelope of parabolas
 const out = new Float64Array(w * h), v = new Int32Array(w), z = new Float64Array(w + 1);
 for (let y = 0; y < h; y++) {
  const rowOff = y * w;
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < w; q++) {
   const gq = g[rowOff + q];
   let s = ((gq + q * q) - (g[rowOff + v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
   while (s <= z[k]) {
    k--;
    s = ((gq + q * q) - (g[rowOff + v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
   }
   k++;
   v[k] = q;
   z[k] = s;
   z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < w; q++) {
   while (z[k + 1] < q) k++;
   const dx = q - v[k];
   out[rowOff + q] = mask[rowOff + q] ? Math.sqrt(dx * dx + g[rowOff + v[k]]) : 0;
  }
 }
 return out;
}

// 4. Hybrid grayscale reconstruction by erosion: R^E_mask(marker), where marker >= mask
function erodeReconstruct(marker, mask, w, h) {
 const rec = Float64Array.from(marker);
 for (let pass = 0; pass < 3; pass++) {
  for (let y = 0; y < h; y++) {
   for (let x = 0; x < w; x++) {
    const idx = y * w + x;
    let m = rec[idx];
    if (y > 0) {
     m = Math.min(m, rec[(y - 1) * w + x]);
     if (x > 0) m = Math.min(m, rec[(y - 1) * w + x - 1]);
     if (x + 1 < w) m = Math.min(m, rec[(y - 1) * w + x + 1]);
    }
    if (x > 0) m = Math.min(m, rec[y * w + x - 1]);
    rec[idx] = Math.max(mask[idx], m);
   }
  }
  for (let y = h - 1; y >= 0; y--) {
   for (let x = w - 1; x >= 0; x--) {
    const idx = y * w + x;
    let m = rec[idx];
    if (y + 1 < h) {
     m = Math.min(m, rec[(y + 1) * w + x]);
     if (x > 0) m = Math.min(m, rec[(y + 1) * w + x - 1]);
     if (x + 1 < w) m = Math.min(m, rec[(y + 1) * w + x + 1]);
    }
    if (x + 1 < w) m = Math.min(m, rec[y * w + x + 1]);
    rec[idx] = Math.max(mask[idx], m);
   }
  }
 }
 const q = new Int32Array(w * h * 4);
 let head = 0, tail = 0;
 const inQ = new Uint8Array(w * h);
 for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
   const idx = y * w + x, rv = rec[idx];
   outer: for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
     const xx = x + dx, yy = y + dy;
     if (xx >= 0 && xx < w && yy >= 0 && yy < h) {
      const j = yy * w + xx;
      if (rec[j] > rv + 1e-9 && rec[j] > mask[j] + 1e-9) {
       q[tail++] = idx;
       inQ[idx] = 1;
       break outer;
      }
     }
    }
   }
  }
 }
 while (head < tail) {
  const idx = q[head++ % q.length];
  inQ[idx] = 0;
  const x = idx % w, y = (idx / w) | 0, rv = rec[idx];
  for (let dy = -1; dy <= 1; dy++) {
   for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const xx = x + dx, yy = y + dy;
    if (xx >= 0 && xx < w && yy >= 0 && yy < h) {
     const j = yy * w + xx, cand = Math.max(mask[j], rv);
     if (cand < rec[j] - 1e-9) {
      rec[j] = cand;
      if (!inQ[j]) { q[tail++ % q.length] = j; inQ[j] = 1; }
     }
    }
   }
  }
 }
 return rec;
}

// 5. True 8-connected regional minima inside foreground mask
function regionalMinima(terrain, mask, w, h) {
 const visited = new Uint8Array(w * h), regMin = new Uint8Array(w * h), q = new Int32Array(w * h), zone = new Int32Array(w * h);
 const centroids = [];
 for (let i = 0; i < w * h; i++) {
  if (!mask[i] || visited[i]) continue;
  const v = terrain[i];
  let head = 0, tail = 0, zLen = 0, isMin = true, sx = 0, sy = 0;
  visited[i] = 1;
  q[tail++] = i;
  while (head < tail) {
   const cur = q[head++], cx = cur % w, cy = (cur / w) | 0;
   zone[zLen++] = cur;
   sx += cx; sy += cy;
   for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
     if (!dx && !dy) continue;
     const nx = cx + dx, ny = cy + dy;
     if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
      const j = ny * w + nx, nv = terrain[j];
      if (nv < v - 1e-7) {
       isMin = false;
      } else if (Math.abs(nv - v) <= 1e-7 && mask[j] && !visited[j]) {
       visited[j] = 1;
       q[tail++] = j;
      }
     }
    }
   }
  }
  if (isMin) {
   for (let k = 0; k < zLen; k++) regMin[zone[k]] = 1;
   centroids.push({ x: sx / zLen, y: sy / zLen, val: v, label: centroids.length + 1, pixels: Array.from(zone.subarray(0, zLen)) });
  }
 }
 return { regMin, centroids };
}

// 6. Priority-Flood Marker Watershed inside foreground mask (returns labels & 1px watershed ridge lines)
function watershedFromMinima(mask, terrain, minimaCentroids, w, h) {
 const N = w * h, labels = new Int32Array(N), cost = new Float64Array(N).fill(Infinity);
 const heapCost = [], heapSerial = [], heapIdx = [], heapLab = [];
 let serial = 0;
 const less = (i, j) => heapCost[i] < heapCost[j] || (heapCost[i] === heapCost[j] && heapSerial[i] < heapSerial[j]);
 const swap = (i, j) => {
  let t = heapCost[i]; heapCost[i] = heapCost[j]; heapCost[j] = t;
  t = heapSerial[i]; heapSerial[i] = heapSerial[j]; heapSerial[j] = t;
  t = heapIdx[i]; heapIdx[i] = heapIdx[j]; heapIdx[j] = t;
  t = heapLab[i]; heapLab[i] = heapLab[j]; heapLab[j] = t;
 };
 function push(c, idx, lab) {
  let i = heapCost.length;
  heapCost.push(c); heapSerial.push(serial++); heapIdx.push(idx); heapLab.push(lab);
  while (i > 0) {
   const p = (i - 1) >> 1;
   if (!less(i, p)) break;
   swap(i, p); i = p;
  }
 }
 function pop() {
  const c = heapCost[0], idx = heapIdx[0], lab = heapLab[0], last = heapCost.length - 1;
  if (last > 0) {
   swap(0, last);
   heapCost.pop(); heapSerial.pop(); heapIdx.pop(); heapLab.pop();
   let i = 0;
   while (i * 2 + 1 < heapCost.length) {
    let j = i * 2 + 1;
    if (j + 1 < heapCost.length && less(j + 1, j)) j++;
    if (!less(j, i)) break;
    swap(i, j); i = j;
   }
  } else {
   heapCost.pop(); heapSerial.pop(); heapIdx.pop(); heapLab.pop();
  }
  return [c, idx, lab];
 }
 for (const m of minimaCentroids) {
  for (const idx of m.pixels) {
   labels[idx] = m.label;
   cost[idx] = terrain[idx];
   push(terrain[idx], idx, m.label);
  }
 }
 while (heapCost.length) {
  const [c, idx, lab] = pop();
  if (c > cost[idx] + 1e-12 || labels[idx] !== lab) continue;
  const x = idx % w, y = (idx / w) | 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
   const nx = x + dx, ny = y + dy;
   if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
   const j = ny * w + nx;
   if (!mask[j]) continue;
   const nextC = Math.max(c, terrain[j]) + (dx && dy ? 1e-4 : 0);
   if (nextC < cost[j] - 1e-9) {
    cost[j] = nextC;
    labels[j] = lab;
    push(nextC, j, lab);
   }
  }
 }
 const ridge = new Uint8Array(N);
 for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
   const i = y * w + x, l = labels[i];
   if (!l) continue;
   if ((x + 1 < w && labels[i + 1] && labels[i + 1] !== l) || (y + 1 < h && labels[i + w] && labels[i + w] !== l)) {
    ridge[i] = 1;
   }
  }
 }
 return { labels, ridge };
}

// 7. Orbit drag binder for 3D canvases
function bindOrbit(canvas, getView, setView) {
 let dragging = false, sx = 0, sy = 0, saz = 0, sel = 0;
 canvas.style.cursor = 'grab';
 canvas.style.touchAction = 'none';
 canvas.addEventListener('pointerdown', e => {
  dragging = true; sx = e.clientX; sy = e.clientY;
  const v = getView(); saz = v.az; sel = v.el;
  canvas.style.cursor = 'grabbing';
  try { canvas.setPointerCapture(e.pointerId); } catch {}
 });
 canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const az = saz - (e.clientX - sx) * 0.55;
  const el = Math.max(12, Math.min(78, sel + (e.clientY - sy) * 0.45));
  setView({ az, el });
 });
 const stop = () => { dragging = false; canvas.style.cursor = 'grab'; };
 canvas.addEventListener('pointerup', stop);
 canvas.addEventListener('pointercancel', stop);
}

// 8. 3D Height-field Surface Painter (back-to-front painter's algorithm with lighting & optional wireframe reference)
function render3DSurface(canvas, grid, gw, gh, {
 refGrid = null, markers = [], zMin = 0, zMax = 255, az = -36, el = 32,
 palette = 'terrain', invertShading = false, titleHint = ''
} = {}) {
 const W = 540, H = 340;
 canvas.width = W; canvas.height = H;
 const ctx = canvas.getContext('2d');
 ctx.fillStyle = '#f6f8f6';
 ctx.fillRect(0, 0, W, H);

 const azR = az * Math.PI / 180, elR = el * Math.PI / 180;
 const cosA = Math.cos(azR), sinA = Math.sin(azR), cosE = Math.cos(elR), sinE = Math.sin(elR);
 const spanZ = Math.max(1e-6, zMax - zMin);
 const scaleXY = Math.min(W, H) * 0.62;
 const scaleZ = Math.min(W, H) * 0.34;
 const cyScreen = H * 0.57;

 function proj(gx, gy, gz) {
  const nx = gx / Math.max(1, gw - 1) - 0.5;
  const ny = gy / Math.max(1, gh - 1) - 0.5;
  const nz = (gz - zMin) / spanZ - 0.35;
  const rx = nx * cosA - ny * sinA;
  const ry = nx * sinA + ny * cosA;
  const sx = W * 0.5 + rx * scaleXY;
  const sy = cyScreen + ry * sinE * scaleXY - nz * cosE * scaleZ;
  const depth = ry * cosE + nz * sinE; // smaller = farther from camera, larger = closer
  return [sx, sy, depth];
 }

 // Draw subtle base bounding box (and dashed z=0 reference plane when signed)
 const baseCorners = [[0, 0], [gw - 1, 0], [gw - 1, gh - 1], [0, gh - 1]].map(([x, y]) => proj(x, y, zMin));
 ctx.strokeStyle = '#d3ddd5';
 ctx.lineWidth = 1;
 ctx.beginPath();
 baseCorners.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
 ctx.closePath();
 ctx.stroke();
 if (zMin < -1e-6 && zMax > 1e-6) {
  const zeroCorners = [[0, 0], [gw - 1, 0], [gw - 1, gh - 1], [0, gh - 1]].map(([x, y]) => proj(x, y, 0));
  ctx.save();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  zeroCorners.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
 }

 // Precompute projected vertices
 const P = new Array(gw * gh);
 for (let y = 0; y < gh; y++) {
  for (let x = 0; x < gw; x++) {
   P[y * gw + x] = proj(x, y, grid[y * gw + x]);
  }
 }
 let PRef = null;
 if (refGrid) {
  PRef = new Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) PRef[y * gw + x] = proj(x, y, refGrid[y * gw + x]);
 }

 // Sort quads back-to-front by average depth
 const quads = [];
 for (let y = 0; y < gh - 1; y++) {
  for (let x = 0; x < gw - 1; x++) {
   const i00 = y * gw + x, i10 = i00 + 1, i11 = i00 + gw + 1, i01 = i00 + gw;
   const d = (P[i00][2] + P[i10][2] + P[i11][2] + P[i01][2]) * 0.25;
   quads.push([d, x, y, i00, i10, i11, i01]);
  }
 }
 quads.sort((a, b) => a[0] - b[0]);

 function colorFor(t, shade) {
  t = Math.max(0, Math.min(1, t));
  let r, g, b;
  if (palette === 'diverging') {
   // Signed derivative terrain: t=0 -> deep blue negative valley, t=0.5 -> neutral pale silver 0, t=1 -> warm coral-amber positive peak
   if (t < 0.5) {
    const u = t / 0.5;
    r = 37 + 189 * u; g = 99 + 131 * u; b = 235 - 5 * u;
   } else {
    const u = (t - 0.5) / 0.5;
    r = 226 + 25 * u; g = 230 - 118 * u; b = 230 - 190 * u;
   }
  } else if (palette === 'basin') {
   // Deep cyan-blue at valley bottom (t=0) -> emerald/gold -> warm sand/ivory at rim (t=1)
   if (t < 0.45) {
    const u = t / 0.45;
    r = 22 + 48 * u; g = 88 + 92 * u; b = 152 + 28 * u;
   } else {
    const u = (t - 0.45) / 0.55;
    r = 70 + 172 * u; g = 180 + 62 * u; b = 180 - 65 * u;
   }
  } else {
   // Grayscale terrain: cool slate-teal valleys -> warmochre/cream peaks
   if (t < 0.5) {
    const u = t / 0.5;
    r = 36 + 74 * u; g = 62 + 96 * u; b = 78 + 76 * u;
   } else {
    const u = (t - 0.5) / 0.5;
    r = 110 + 138 * u; g = 158 + 82 * u; b = 154 + 46 * u;
   }
  }
  const s = 0.72 + 0.34 * shade;
  return `rgb(${Math.min(255, Math.round(r * s))},${Math.min(255, Math.round(g * s))},${Math.min(255, Math.round(b * s))})`;
 }

 ctx.lineWidth = 0.45;
 for (let k = 0; k < quads.length; k++) {
  const [, x, y, i00, i10, i11, i01] = quads[k];
  const z00 = grid[i00], z10 = grid[i10], z11 = grid[i11], z01 = grid[i01];
  const avgZ = (z00 + z10 + z11 + z01) * 0.25;
  const dzdx = ((z10 - z00) + (z11 - z01)) * 0.5 / spanZ * 12;
  const dzdy = ((z01 - z00) + (z11 - z10)) * 0.5 / spanZ * 12;
  const shade = Math.max(0, Math.min(1, 0.55 + (-dzdx * 0.45 - dzdy * 0.35)));
  const p0 = P[i00], p1 = P[i10], p2 = P[i11], p3 = P[i01];
  ctx.fillStyle = colorFor((avgZ - zMin) / spanZ, invertShading ? 1 - shade : shade);
  ctx.strokeStyle = 'rgba(28,46,40,0.22)';
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
 }

 // Overlay sparse reference wireframe of original terrain if different
 if (PRef) {
  ctx.strokeStyle = 'rgba(196, 82, 42, 0.48)';
  ctx.lineWidth = 1.05;
  const stride = Math.max(2, Math.round(gw / 18));
  for (let y = 0; y < gh; y += stride) {
   ctx.beginPath();
   for (let x = 0; x < gw; x++) {
    const p = PRef[y * gw + x];
    x ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
   }
   ctx.stroke();
  }
  for (let x = 0; x < gw; x += stride) {
   ctx.beginPath();
   for (let y = 0; y < gh; y++) {
    const p = PRef[y * gw + x];
    y ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
   }
   ctx.stroke();
  }
 }

 // Draw vertical glowing pins for markers (e.g., local minima water holes!)
 for (const m of markers) {
  const pBot = proj(m.x, m.y, m.z);
  const pTop = proj(m.x, m.y, m.z + spanZ * 0.22);
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pBot[0], pBot[1]);
  ctx.lineTo(pTop[0], pTop[1]);
  ctx.stroke();
  ctx.fillStyle = '#00e5ff';
  ctx.strokeStyle = '#102a2e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(pBot[0], pBot[1], 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
 }

 ctx.fillStyle = '#5a6b63';
 ctx.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
 ctx.fillText(titleHint || '按住鼠标拖拽可自由旋转三维视角', 12, H - 10);
}

// Helper to create synthetic binary shapes for 9.2 window-wiping labs
function makeOpeningWipeMask(W, H) {
 // M-shaped polygon with sharp outer corners, rounded bay, thin bridge to a right lobe, narrow top spur, and isolated dot
 const cv = document.createElement('canvas');
 cv.width = W; cv.height = H;
 const ctx = cv.getContext('2d');
 ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
 ctx.fillStyle = '#fff';
 // Left main polygon with sharp upper-left 50-deg corner, sharp upper-right peak, wide rounded bottom lobe
 ctx.beginPath();
 ctx.moveTo(42, 42);
 ctx.lineTo(155, 96);
 ctx.lineTo(256, 36);
 ctx.lineTo(278, 196);
 ctx.quadraticCurveTo(276, 248, 212, 248);
 ctx.lineTo(86, 248);
 ctx.quadraticCurveTo(44, 248, 44, 198);
 ctx.closePath();
 ctx.fill();
 // Thin horizontal bridge (height 12px) connecting to a circular right island (radius 48)
 ctx.fillRect(265, 146, 78, 12);
 ctx.beginPath();
 ctx.arc(384, 152, 50, 0, Math.PI * 2);
 ctx.fill();
 // Narrow protruding spur on bottom-left (width 10px)
 ctx.fillRect(128, 244, 10, 26);
 // Small isolated foreground noise speck (radius 6px)
 ctx.beginPath();
 ctx.arc(332, 66, 7, 0, Math.PI * 2);
 ctx.fill();
 const data = ctx.getImageData(0, 0, W, H).data;
 return Uint8Array.from({ length: W * H }, (_, i) => data[i * 4] > 127 ? 1 : 0);
}

function makeClosingWipeMask(W, H) {
 // Foreground A with: (1) a narrow deep V-groove on top, (2) a wide smooth bay on bottom that cloth CAN enter,
 // (3) two internal holes smaller than cloth, and (4) a narrow vertical slit between two lobes!
 const cv = document.createElement('canvas');
 cv.width = W; cv.height = H;
 const ctx = cv.getContext('2d');
 ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
 ctx.fillStyle = '#fff';
 // Main body
 ctx.beginPath();
 ctx.moveTo(54, 48);
 ctx.lineTo(148, 48);
 ctx.lineTo(166, 134); // Narrow V-groove (mouth width 36px, narrows to point!)
 ctx.lineTo(184, 48);
 ctx.lineTo(268, 48);
 ctx.quadraticCurveTo(302, 48, 302, 86);
 ctx.lineTo(302, 224);
 // Wide bottom concave bay (width ~95px so cloth easily enters!)
 ctx.lineTo(238, 224);
 ctx.quadraticCurveTo(235, 174, 185, 174);
 ctx.quadraticCurveTo(135, 174, 132, 224);
 ctx.lineTo(54, 224);
 ctx.closePath();
 ctx.fill();
 // Right neighbor lobe separated by a narrow 11px vertical gap
 ctx.beginPath();
 ctx.roundRect ? ctx.roundRect(313, 76, 52, 126, 18) : ctx.rect(313, 76, 52, 126);
 ctx.fill();
 // Cut two small internal holes inside main body (radii 8px and 10px)
 ctx.fillStyle = '#000';
 ctx.beginPath(); ctx.arc(98, 122, 9, 0, Math.PI * 2); ctx.fill();
 ctx.beginPath(); ctx.arc(244, 118, 10, 0, Math.PI * 2); ctx.fill();
 const data = ctx.getImageData(0, 0, W, H).data;
 return Uint8Array.from({ length: W * H }, (_, i) => data[i * 4] > 127 ? 1 : 0);
}

// Helper to map pointer event to canvas logical pixel coordinates
function canvasXY(canvas, e) {
 const rect = canvas.getBoundingClientRect();
 const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
 const ox = (rect.width - scale * canvas.width) * 0.5;
 const oy = (rect.height - scale * canvas.height) * 0.5;
 return [
  Math.max(0, Math.min(canvas.width - 1, Math.round((e.clientX - rect.left - ox) / scale))),
  Math.max(0, Math.min(canvas.height - 1, Math.round((e.clientY - rect.top - oy) / scale)))
 ];
}

// Stamp a filled disk of radius r onto Uint8Array acc
function stampDisk(acc, W, H, cx, cy, r) {
 const r2 = r * r;
 const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
 const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
 for (let y = y0; y <= y1; y++) {
  const dy2 = (y - cy) * (y - cy);
  for (let x = x0; x <= x1; x++) {
   if ((x - cx) * (x - cx) + dy2 <= r2 + 1e-6) acc[y * W + x] = 1;
  }
 }
}

// Find nearest valid center z* where distAllowed[z*] >= r within search radius maxSearch
function findNearestValidCenter(distAllowed, W, H, x, y, r, maxSearch) {
 if (distAllowed[y * W + x] >= r) return [x, y, true];
 let bestX = -1, bestY = -1, bestD2 = maxSearch * maxSearch + 1;
 const y0 = Math.max(0, y - maxSearch), y1 = Math.min(H - 1, y + maxSearch);
 const x0 = Math.max(0, x - maxSearch), x1 = Math.min(W - 1, x + maxSearch);
 for (let yy = y0; yy <= y1; yy++) {
  const dy2 = (yy - y) * (yy - y);
  if (dy2 >= bestD2) continue;
  for (let xx = x0; xx <= x1; xx++) {
   if (distAllowed[yy * W + xx] >= r) {
    const d2 = (xx - x) * (xx - x) + dy2;
    if (d2 < bestD2) { bestD2 = d2; bestX = xx; bestY = yy; }
   }
  }
 }
 return bestX >= 0 ? [bestX, bestY, false] : [-1, -1, false];
}

// ==================== Rising-Water Dam Animation in Section 10.5 ====================
let activeFloodAnimCancel = null;
function initFloodDamAnimation() {
 if (activeFloodAnimCancel) { activeFloodAnimCancel(); activeFloodAnimCancel = null; }
 const cv = document.getElementById('watershed-flood-canvas');
 if (!cv) return;
 const slider = document.getElementById('watershed-flood-slider');
 const playBtn = document.getElementById('watershed-flood-play');
 const statusEl = document.getElementById('watershed-flood-status');
 const W = 760, H = 290;
 cv.width = W; cv.height = H;
 const ctx = cv.getContext('2d');

 // 2D double+triple basin terrain (140x140 logical grid) whose middle horizontal slice matches T[1]->T[2]->T[3]!
 const GW = 136, GH = 136;
 const terrain = new Float64Array(GW * GH);
 // Three basins along y = GH/2:
 // C1 (left deep basin at x=34, depth -46), C3 (middle shallow basin at x=78, depth -26), C2 (right medium basin at x=104, depth -32)
 // Saddle between C3 & C2 is low (-16 -> merges first to build Dam 1!), saddle between C1 & C3 is higher (-9 -> builds Dam 2!)
 for (let y = 0; y < GH; y++) {
  const ny = (y - GH * 0.5) / 26;
  for (let x = 0; x < GW; x++) {
   const d1 = -46 * Math.exp(-(((x - 34) / 20) ** 2 + ny * ny));
   const d3 = -27 * Math.exp(-(((x - 77) / 11.5) ** 2 + (ny * 1.15) ** 2));
   const d2 = -33 * Math.exp(-(((x - 103) / 12.5) ** 2 + (ny * 1.1) ** 2));
   terrain[y * GW + x] = Math.min(0, d1 + d3 + d2);
  }
 }
 // Exact basin assignment via watershed from the 3 regional minima
 const seeds = [
  { label: 1, pixels: [(GH >> 1) * GW + 34], val: terrain[(GH >> 1) * GW + 34] },
  { label: 2, pixels: [(GH >> 1) * GW + 103], val: terrain[(GH >> 1) * GW + 103] },
  { label: 3, pixels: [(GH >> 1) * GW + 77], val: terrain[(GH >> 1) * GW + 77] },
 ];
 const allMask = new Uint8Array(GW * GH).fill(1);
 const ws = watershedFromMinima(allMask, terrain, seeds, GW, GH);
 // Also compute exact merge threshold height at each dam pixel: min over neighbor basins of max saddle height
 const damTrigger = new Float64Array(GW * GH).fill(999);
 // Along cross-section y = GH/2, find exact dam x positions and saddle heights
 const midY = GH >> 1;
 const slice = Float64Array.from({ length: GW }, (_, x) => terrain[midY * GW + x]);
 const sliceLab = Int32Array.from({ length: GW }, (_, x) => ws.labels[midY * GW + x]);
 // Saddle 1 between basin 3 (middle) and basin 2 (right); Saddle 2 between basin 1 (left) and basin 3 (middle)
 let damX12 = 90, damX13 = 60;
 for (let x = 40; x < 76; x++) if (sliceLab[x] !== sliceLab[x + 1]) damX13 = x;
 for (let x = 78; x < 103; x++) if (sliceLab[x] !== sliceLab[x + 1]) damX12 = x;
 const saddleH12 = Math.max(slice[damX12], slice[damX12 + 1]);
 const saddleH13 = Math.max(slice[damX13], slice[damX13 + 1]);

 // Colors for C1 (teal-green), C2 (cobalt blue), C3 (amber-cyan)
 const BASIN_RGB = {
  1: [38, 152, 126],
  2: [42, 118, 210],
  3: [92, 178, 224],
 };

 let progress = 0.58, playing = true, rafId = 0, lastT = performance.now();

 function drawFrame() {
  const level = -47 + progress * 45.5; // -47 -> -1.5
  ctx.fillStyle = '#fbfcfa';
  ctx.fillRect(0, 0, W, H);

  // Left Panel: 2D Top-Down Inverted Terrain & Rising Catchment Basins (250x220 at x=26, y=38)
  const ox = 28, oy = 38, pw = 228, ph = 220;
  ctx.fillStyle = '#25332e';
  ctx.font = 'bold 13px Segoe UI, Microsoft YaHei, sans-serif';
  ctx.fillText('俯视地形与积水蔓延（红线为修筑的分水坝）', ox, 24);

  const im2d = ctx.createImageData(GW, GH);
  for (let i = 0; i < GW * GH; i++) {
   const v = terrain[i], g = Math.round(248 + v * 3.8); // valley dark, plateau bright
   if (v <= level) {
    const lab = ws.labels[i];
    // Check if dam should be erected here (both sides already flooded up to this pixel's terrain height)
    if (ws.ridge[i] && v <= level) {
     im2d.data[i * 4] = 220; im2d.data[i * 4 + 1] = 44; im2d.data[i * 4 + 2] = 44; im2d.data[i * 4 + 3] = 255;
    } else {
     const c = BASIN_RGB[lab] || [120, 160, 180];
     im2d.data[i * 4] = Math.round(g * 0.28 + c[0] * 0.72);
     im2d.data[i * 4 + 1] = Math.round(g * 0.28 + c[1] * 0.72);
     im2d.data[i * 4 + 2] = Math.round(g * 0.28 + c[2] * 0.72);
     im2d.data[i * 4 + 3] = 255;
    }
   } else {
    im2d.data[i * 4] = im2d.data[i * 4 + 1] = im2d.data[i * 4 + 2] = Math.max(40, g);
    im2d.data[i * 4 + 3] = 255;
   }
  }
  const offCv = document.createElement('canvas');
  offCv.width = GW; offCv.height = GH;
  offCv.getContext('2d').putImageData(im2d, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offCv, ox, oy, pw, ph);
  ctx.strokeStyle = '#cad6ce';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, pw, ph);
  // Dashed cross-section line
  ctx.strokeStyle = 'rgba(180, 95, 38, 0.75)';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(ox, oy + ph * 0.5);
  ctx.lineTo(ox + pw, oy + ph * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Right Panel: 1D Cross-Section Profile with Rising Water & Vertical Dams!
  const rx = 296, ry = 38, rw = 436, rh = 220;
  ctx.fillStyle = '#25332e';
  ctx.font = 'bold 13px Segoe UI, Microsoft YaHei, sans-serif';
  ctx.fillText('虚线剖面水位上涨与分水坝（Dam）形成过程', rx, 24);
  ctx.fillStyle = '#f3f6f4';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = '#cad6ce';
  ctx.strokeRect(rx, ry, rw, rh);

  const X = x => rx + (x / (GW - 1)) * rw;
  const Y = z => ry + 22 + ((-z) / 50) * (rh - 38); // z=0 near top, z=-50 near bottom

  // Fill water columns per x along slice
  for (let x = 0; x < GW - 1; x++) {
   const z = slice[x];
   if (z < level) {
    const lab = sliceLab[x], c = BASIN_RGB[lab] || [80, 150, 200];
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.84)`;
    const x0 = X(x), x1 = X(x + 1) + 0.6;
    const yTop = Y(level), yBot = Y(z);
    ctx.fillRect(x0, yTop, x1 - x0, Math.max(0, yBot - yTop));
   }
  }

  // Fill rock ground underneath terrain curve
  ctx.fillStyle = '#dce4de';
  ctx.beginPath();
  ctx.moveTo(X(0), ry + rh);
  for (let x = 0; x < GW; x++) ctx.lineTo(X(x), Y(slice[x]));
  ctx.lineTo(X(GW - 1), ry + rh);
  ctx.closePath();
  ctx.fill();

  // Terrain curve stroke
  ctx.strokeStyle = '#263832';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x < GW; x++) x ? ctx.lineTo(X(x), Y(slice[x])) : ctx.moveTo(X(x), Y(slice[x]));
  ctx.stroke();

  // Water level dashed line
  ctx.strokeStyle = '#4b6b7a';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(rx + 6, Y(level));
  ctx.lineTo(rx + rw - 6, Y(level));
  ctx.stroke();
  ctx.setLineDash([]);

  // Erect vertical red Dams as soon as water reaches saddle height!
  const drawDam = (dx, saddleH, label) => {
   if (level >= saddleH) {
    const px = X(dx + 0.5), yBase = Y(saddleH), yCrest = Y(Math.min(0, level + 4.5));
    ctx.fillStyle = '#d93829';
    ctx.fillRect(px - 2.6, yCrest, 5.2, yBase - yCrest + 2);
    ctx.fillStyle = '#b42518';
    ctx.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
    ctx.fillText(label, px - 24, yCrest - 5);
   }
  };
  drawDam(damX12, saddleH12, '筑坝 Dam 1');
  drawDam(damX13, saddleH13, '筑坝 Dam 2');

  // Basin labels C1, C3, C2
  ctx.font = 'bold 12px Segoe UI, Microsoft YaHei, sans-serif';
  if (level > -45) { ctx.fillStyle = '#186351'; ctx.fillText('C₁', X(34) - 7, Y(Math.min(level, -22)) + 15); }
  if (level > -32) { ctx.fillStyle = '#1d569e'; ctx.fillText('C₂', X(103) - 7, Y(Math.min(level, -18)) + 14); }
  if (level > -26.5) { ctx.fillStyle = '#1c6d94'; ctx.fillText('C₃（新盆地）', X(77) - 26, Y(-27) + 18); }

  if (statusEl) {
   let stageMsg = '水位尚在深谷底部：仅最深的盆地 C₁ 积水';
   if (level >= saddleH13) stageMsg = '水位越过第二道山鞍：在 C₁ 与 C₃ 交界处筑起第二座分水坝，三片盆地彻底隔开且互不混合';
   else if (level >= saddleH12) stageMsg = '水位漫至右侧山鞍：盆地 C₃ 与 C₂ 即将汇合，立即在鞍部交界处筑起单像素分水坝（Dam 1）！';
   else if (level > -27) stageMsg = '水位继续抬升：除原有 C₁、C₂ 扩张外，中部浅谷涌现新的汇水盆地 C₃';
   else if (level > -33) stageMsg = '水位升至右侧谷底：第二个汇水盆地 C₂ 开始积水';
   statusEl.textContent = `当前水位高度 ${level.toFixed(1)} ｜ ${stageMsg}`;
  }
 }

 function tick(now) {
  const dt = Math.min(0.08, (now - lastT) / 1000);
  lastT = now;
  if (playing) {
   progress += dt * 0.14;
   if (progress > 1.08) progress = 0.02;
   const clamped = Math.min(1, progress);
   if (slider) slider.value = Math.round(clamped * 100);
   drawFrame();
  }
  rafId = requestAnimationFrame(tick);
 }

 if (slider) {
  slider.oninput = () => {
   playing = false;
   if (playBtn) playBtn.textContent = '继续自动漫水';
   progress = Number(slider.value) / 100;
   drawFrame();
  };
 }
 if (playBtn) {
  playBtn.onclick = () => {
   playing = !playing;
   playBtn.textContent = playing ? '暂停动画' : '继续自动漫水';
   lastT = performance.now();
  };
 }
 drawFrame();
 rafId = requestAnimationFrame(tick);
 activeFloodAnimCancel = () => cancelAnimationFrame(rafId);
}

window.addEventListener('book:rendered', initFloodDamAnimation);

// ==================== Register Interactive Labs ====================
window.registerStructureRevisionLabs = function(A) {
 const { initializers, C, imageData, paint, chart, select, range, figure, plot, mount, onControls, g, value, num, fmt, ranges } = A;
 const finish = (root, a) => {
  root.dataset.ready = 'true';
  root.dataset.signature = String(Array.from(a).slice(0, 512).reduce((s, v, i) => s + v * (i % 17 + 1), 0));
 };

 // 1. 9.2 Opening Wipe Lab ("开运算：在前景内部擦窗户")
 initializers['opening-wipe-lab'] = async section => {
  const W = 460, H = 285, mask = makeOpeningWipeMask(W, H), distIn = exactEDT(mask, W, H);
  const wiped = new Uint8Array(W * H);
  const r = mount(section, `<div class="controls">${range('ow-radius', '圆形抹布半径 r（像素）', 8, 28, 2, 16)}<button id="ow-fill-all" type="button" class="primary">一键擦遍全部可达前景</button><button id="ow-clear" type="button">清空重擦</button></div>${figure('ow-canvas', '在前景 A 内部移动或拖动圆形抹布（绿色可擦除，红色越界碰壁）', '青绿色已擦区域即为目前已探明的开运算子集；擦遍全部可达位置即得完整 A ∘ B。')}<div class="result-strip" id="ow-info"></div>`);
  const cv = g(r, 'ow-canvas');
  cv.width = W; cv.height = H;
  cv.style.cursor = 'crosshair';
  cv.style.touchAction = 'none';

  let cursor = { x: 132, y: 162, active: true, blocked: false, validX: 132, validY: 162 };

  function seedInitialStroke() {
   wiped.fill(0);
   const rad = num(r, 'ow-radius');
   for (let x = 96; x <= 172; x += 4) {
    if (distIn[162 * W + x] >= rad) stampDisk(wiped, W, H, x, 162, rad);
   }
  }

  function fullTheoreticalOpen(rad) {
   const full = new Uint8Array(W * H);
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     if (distIn[y * W + x] >= rad) stampDisk(full, W, H, x, y, rad);
    }
   }
   return full;
  }

  function render() {
   const rad = num(r, 'ow-radius');
   const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H);
   let fgCount = 0, wipedCount = 0;
   for (let i = 0; i < W * H; i++) {
    if (!mask[i]) {
     // Dark slate window frame (background)
     im.data[i * 4] = 28; im.data[i * 4 + 1] = 36; im.data[i * 4 + 2] = 34; im.data[i * 4 + 3] = 255;
    } else {
     fgCount++;
     if (wiped[i]) {
      wipedCount++;
      // Vivid teal wiped region!
      im.data[i * 4] = 44; im.data[i * 4 + 1] = 166; im.data[i * 4 + 2] = 146; im.data[i * 4 + 3] = 255;
     } else {
      // Unwiped pale frosted foreground glass
      im.data[i * 4] = 228; im.data[i * 4 + 1] = 236; im.data[i * 4 + 2] = 232; im.data[i * 4 + 3] = 255;
     }
    }
   }
   ctx.putImageData(im, 0, 0);

   if (cursor.active) {
    if (cursor.validX >= 0) {
     ctx.fillStyle = 'rgba(44, 196, 152, 0.28)';
     ctx.strokeStyle = '#0f6d59';
     ctx.lineWidth = 2.2;
     ctx.beginPath();
     ctx.arc(cursor.validX, cursor.validY, rad, 0, Math.PI * 2);
     ctx.fill();
     ctx.stroke();
     ctx.fillStyle = '#0f6d59';
     ctx.beginPath();
     ctx.arc(cursor.validX, cursor.validY, 2.5, 0, Math.PI * 2);
     ctx.fill();
    }
    if (cursor.blocked) {
     ctx.strokeStyle = '#e04f3e';
     ctx.lineWidth = 2;
     ctx.setLineDash([5, 4]);
     ctx.beginPath();
     ctx.arc(cursor.x, cursor.y, rad, 0, Math.PI * 2);
     ctx.stroke();
     ctx.setLineDash([]);
    }
   }
   g(r, 'ow-info').textContent = `抹布半径 r = ${rad} 像素｜前景总面积 ${fgCount} 像素，当前已擦到 ${wipedCount} 像素（${(100 * wipedCount / fgCount).toFixed(1)}%）。试着把抹布推向左上锐角、中间细连接桥、底部窄毛刺或右上孤立白点——凡是抹布塞不进去的细窄部位都无法被涂上颜色！`;
   finish(r, [rad, wipedCount]);
  }

  function applyPointer(x, y) {
   const rad = num(r, 'ow-radius');
   const [vx, vy, exact] = findNearestValidCenter(distIn, W, H, x, y, rad, Math.round(rad * 1.15));
   cursor = { x, y, active: true, blocked: !exact, validX: vx, validY: vy };
   if (vx >= 0) stampDisk(wiped, W, H, vx, vy, rad);
   render();
  }

  let prevPt = null;
  cv.addEventListener('pointermove', e => {
   const [x, y] = canvasXY(cv, e);
   if (prevPt) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x - prevPt[0], y - prevPt[1]) / 3));
    for (let s = 1; s <= steps; s++) {
     const ix = Math.round(prevPt[0] + (x - prevPt[0]) * s / steps);
     const iy = Math.round(prevPt[1] + (y - prevPt[1]) * s / steps);
     const rad = num(r, 'ow-radius');
     const [vx, vy] = findNearestValidCenter(distIn, W, H, ix, iy, rad, Math.round(rad * 1.15));
     if (vx >= 0) stampDisk(wiped, W, H, vx, vy, rad);
    }
   }
   prevPt = [x, y];
   applyPointer(x, y);
  });
  cv.addEventListener('pointerdown', e => { const [x, y] = canvasXY(cv, e); prevPt = [x, y]; applyPointer(x, y); });
  cv.addEventListener('pointerleave', () => { prevPt = null; cursor.active = false; render(); });

  g(r, 'ow-fill-all').onclick = () => {
   wiped.set(fullTheoreticalOpen(num(r, 'ow-radius')));
   cursor.active = false;
   render();
  };
  g(r, 'ow-clear').onclick = () => { wiped.fill(0); render(); };
  g(r, 'ow-radius').addEventListener('input', () => { ranges(r); seedInitialStroke(); render(); });
  seedInitialStroke();
  render();
 };

 // 2. 9.2 Closing Wipe Lab ("闭运算：在背景中涂抹 + 补集实时联动")
 initializers['closing-wipe-lab'] = async section => {
  const W = 400, H = 272, fgMask = makeClosingWipeMask(W, H);
  const bgMask = Uint8Array.from(fgMask, v => v ? 0 : 1);
  const distBg = exactEDT(bgMask, W, H);
  const wipedBg = new Uint8Array(W * H);

  const r = mount(section, `<div class="controls">${range('cw-radius', '圆形抹布半径 r（像素）', 8, 26, 2, 15)}<button id="cw-fill-all" type="button" class="primary">一键擦遍全部可达背景</button><button id="cw-clear" type="button">清空重擦</button></div><div class="image-pair">${figure('cw-bg-canvas', '① 在背景 Aᶜ 中用抹布涂抹（深色为前景障碍物 A）', '移动鼠标涂抹外围背景：窄 V 形凹槽、两块前景间的窄缝与内部小孔都擦不到。')}${figure('cw-comp-canvas', '② 对左图已涂抹背景实时取补集', '凡是左图背景没擦到的区域都保留为白色；当背景擦遍后，右图恰好收敛为闭运算 A ∙ B！')}</div><div class="result-strip" id="cw-info"></div>`);
  const cvBg = g(r, 'cw-bg-canvas'), cvComp = g(r, 'cw-comp-canvas');
  cvBg.width = W; cvBg.height = H; cvComp.width = W; cvComp.height = H;
  cvBg.style.cursor = 'crosshair'; cvBg.style.touchAction = 'none';

  let cursor = { x: 28, y: 28, active: true, blocked: false, validX: 28, validY: 28 };

  function seedInitialBgWipe() {
   wipedBg.fill(0);
   const rad = num(r, 'cw-radius');
   // Pre-wipe outer left & top margin so complement relation is immediately clear on load
   for (let y = rad; y < H - rad; y += 6) {
    for (let x = rad; x < 60; x += 6) {
     if (distBg[y * W + x] >= rad) stampDisk(wipedBg, W, H, x, y, rad);
    }
   }
  }

  function fullTheoreticalBgOpen(rad) {
   const full = new Uint8Array(W * H);
   // Also allow disk extending outside canvas frame (exterior background is infinite!)
   const pad = rad + 2, PW = W + 2 * pad, PH = H + 2 * pad, pBg = new Uint8Array(PW * PH).fill(1);
   for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fgMask[y * W + x]) pBg[(y + pad) * PW + (x + pad)] = 0;
   const pDist = exactEDT(pBg, PW, PH);
   const pFull = new Uint8Array(PW * PH);
   for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (pDist[y * PW + x] >= rad) stampDisk(pFull, PW, PH, x, y, rad);
   for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) full[y * W + x] = pFull[(y + pad) * PW + (x + pad)];
   return full;
  }

  // Padded background distance so user can wipe flush up to the outer border of the canvas!
  const MAXP = 32, PW = W + 2 * MAXP, PH = H + 2 * MAXP, pBgFixed = new Uint8Array(PW * PH).fill(1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fgMask[y * W + x]) pBgFixed[(y + MAXP) * PW + (x + MAXP)] = 0;
  const distBgFree = (() => {
   const pDist = exactEDT(pBgFixed, PW, PH), out = new Float64Array(W * H);
   for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = pDist[(y + MAXP) * PW + (x + MAXP)];
   return out;
  })();

  function render() {
   const rad = num(r, 'cw-radius');
   const ctx1 = cvBg.getContext('2d'), ctx2 = cvComp.getContext('2d');
   const im1 = ctx1.createImageData(W, H), im2 = ctx2.createImageData(W, H);
   let bgTotal = 0, bgWiped = 0, compAdded = 0;
   for (let i = 0; i < W * H; i++) {
    if (fgMask[i]) {
     // Left: solid dark slate obstacle A
     im1.data[i * 4] = 42; im1.data[i * 4 + 1] = 54; im1.data[i * 4 + 2] = 52; im1.data[i * 4 + 3] = 255;
     // Right: original foreground A in crisp white
     im2.data[i * 4] = 246; im2.data[i * 4 + 1] = 248; im2.data[i * 4 + 2] = 247; im2.data[i * 4 + 3] = 255;
    } else {
     bgTotal++;
     if (wipedBg[i]) {
      bgWiped++;
      // Left: wiped background in sky blue
      im1.data[i * 4] = 92; im1.data[i * 4 + 1] = 176; im1.data[i * 4 + 2] = 224; im1.data[i * 4 + 3] = 255;
      // Right: complement of wiped background -> carved away to black background!
      im2.data[i * 4] = 22; im2.data[i * 4 + 1] = 28; im2.data[i * 4 + 2] = 27; im2.data[i * 4 + 3] = 255;
     } else {
      compAdded++;
      // Left: unwiped background (pale cream)
      im1.data[i * 4] = 240; im1.data[i * 4 + 1] = 238; im1.data[i * 4 + 2] = 228; im1.data[i * 4 + 3] = 255;
      // Right: unwiped background stays in the complement (highlighted in warm teal-white to show newly filled grooves/holes!)
      im2.data[i * 4] = 132; im2.data[i * 4 + 1] = 216; im2.data[i * 4 + 2] = 196; im2.data[i * 4 + 3] = 255;
     }
    }
   }
   ctx1.putImageData(im1, 0, 0);
   ctx2.putImageData(im2, 0, 0);

   if (cursor.active) {
    if (cursor.validX >= 0) {
     ctx1.fillStyle = 'rgba(52, 152, 219, 0.28)';
     ctx1.strokeStyle = '#1b6ca8';
     ctx1.lineWidth = 2.2;
     ctx1.beginPath();
     ctx1.arc(cursor.validX, cursor.validY, rad, 0, Math.PI * 2);
     ctx1.fill();
     ctx1.stroke();
    }
    if (cursor.blocked) {
     ctx1.strokeStyle = '#e04f3e';
     ctx1.lineWidth = 2;
     ctx1.setLineDash([5, 4]);
     ctx1.beginPath();
     ctx1.arc(cursor.x, cursor.y, rad, 0, Math.PI * 2);
     ctx1.stroke();
     ctx1.setLineDash([]);
    }
   }
   g(r, 'cw-info').textContent = `抹布半径 r = ${rad} 像素｜已涂抹背景 ${bgWiped}/${bgTotal} 像素；右图补集中除原前景外，保留了 ${compAdded} 个抹布探不进去的背景像素（浅青色）。点击“一键擦遍全部可达背景”，可见宽凹湾被擦除，唯独顶部的窄 V 形凹槽、右侧窄缝与两个内部小孔因擦不到而永久并入前景！`;
   finish(r, [rad, bgWiped, compAdded]);
  }

  function applyBgPointer(x, y) {
   const rad = num(r, 'cw-radius');
   const [vx, vy, exact] = findNearestValidCenter(distBgFree, W, H, x, y, rad, Math.round(rad * 1.2));
   cursor = { x, y, active: true, blocked: !exact, validX: vx, validY: vy };
   if (vx >= 0) stampDisk(wipedBg, W, H, vx, vy, rad);
   render();
  }

  let prevPt = null;
  cvBg.addEventListener('pointermove', e => {
   const [x, y] = canvasXY(cvBg, e);
   if (prevPt) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x - prevPt[0], y - prevPt[1]) / 3));
    for (let s = 1; s <= steps; s++) {
     const ix = Math.round(prevPt[0] + (x - prevPt[0]) * s / steps);
     const iy = Math.round(prevPt[1] + (y - prevPt[1]) * s / steps);
     const rad = num(r, 'cw-radius');
     const [vx, vy] = findNearestValidCenter(distBgFree, W, H, ix, iy, rad, Math.round(rad * 1.2));
     if (vx >= 0) stampDisk(wipedBg, W, H, vx, vy, rad);
    }
   }
   prevPt = [x, y];
   applyBgPointer(x, y);
  });
  cvBg.addEventListener('pointerdown', e => { const [x, y] = canvasXY(cvBg, e); prevPt = [x, y]; applyBgPointer(x, y); });
  cvBg.addEventListener('pointerleave', () => { prevPt = null; cursor.active = false; render(); });

  g(r, 'cw-fill-all').onclick = () => {
   wipedBg.set(fullTheoreticalBgOpen(num(r, 'cw-radius')));
   cursor.active = false;
   render();
  };
  g(r, 'cw-clear').onclick = () => { wipedBg.fill(0); render(); };
  g(r, 'cw-radius').addEventListener('input', () => { ranges(r); seedInitialBgWipe(); render(); });
  seedInitialBgWipe();
  render();
 };

 // Helper to draw crisp labeled pixel grid on a canvas
 function drawPixelGrid(canvas, gw, gh, cellPainter, cellPx = 26) {
  const pad = 10, W = gw * cellPx + pad * 2, H = gh * cellPx + pad * 2;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbfcfa';
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < gh; y++) {
   for (let x = 0; x < gw; x++) {
    const rx = pad + x * cellPx, ry = pad + y * cellPx;
    cellPainter(ctx, x, y, rx, ry, cellPx);
    ctx.strokeStyle = '#9aa8a0';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 0.5, ry + 0.5, cellPx, cellPx);
   }
  }
 }

 function bindGridClick(canvas, gw, gh, cellPx, fn) {
  const pad = 10;
  canvas.style.cursor = 'pointer';
  canvas.onclick = e => {
   const [px, py] = canvasXY(canvas, e);
   const gx = Math.floor((px - pad) / cellPx), gy = Math.floor((py - pad) / cellPx);
   if (gx >= 0 && gx < gw && gy >= 0 && gy < gh) fn(gx, gy);
  };
 }

 // 2b. 9.1 Pixel-Grid Erosion & Dilation Interactive SE Overlay Lab ("morph-step-lab")
 initializers['morph-step-lab'] = async section => {
  const GW = 11, GH = 11, CELL = 25;
  // Pedagogical 11x11 binary shape A:
  // - 5x5 main block at x=2..6, y=3..7 with a 1px internal pinhole at (4,5)
  // - 1px protruding horizontal spur at (7,5), (8,5)
  // - isolated single foreground noise pixel at (8,2)
  // - narrow 1px bottom notch at (4,7) -> wait: pinhole at (4,5) + top-right corner notch so Cross vs Square clearly differ!
  const A = new Uint8Array(GW * GH);
  for (let y = 3; y <= 7; y++) {
   for (let x = 2; x <= 6; x++) A[y * GW + x] = 1;
  }
  A[5 * GW + 4] = 0; // internal 1x1 pinhole (filled by dilation, causes neighbors to erode!)
  A[5 * GW + 7] = 1; A[5 * GW + 8] = 1; // 1px thin right spur (erased by erosion!)
  A[2 * GW + 8] = 1; // isolated 1x1 white noise dot (erased by erosion!)

  let focus = { x: 3, y: 4 }; // (3,4) is diagonal to pinhole (4,5): survives Cross erosion, stripped by Square erosion!

  const r = mount(section,
   `<div class="controls">` +
   select('msl-se', '3×3 结构元 B（中心圆点为原点）', [
    ['cross', '3×3 十字形结构元（上下左右及中心共 5 格）'],
    ['square', '3×3 方形结构元（周围一圈及中心共 9 格）']
   ], 'cross') +
   `</div>` +
   `<div class="image-triple">` +
   figure('msl-raw', '① 原二值集合 A（点击任意格移动结构元）', '深青色为前景像素（1），白格为背景（0）；蓝色半透明蒙版为平移后的结构元 B_z。') +
   figure('msl-erode', '② 腐蚀结果 A ⊖ B（红叉标出被剥去的像素）', '仅当蒙版 B_z 完全落在 A 内才保留中心；粉底红叉 × 为因蒙版探出背景而被腐蚀剥去的原前景。') +
   figure('msl-dilate', '③ 膨胀结果 A ⊕ B（金底加号标出新扩张像素）', '只要蒙版 B_z 擦到任意一个原前景格即点亮中心；暖金格 + 为新并入前景的原背景像素。') +
   `</div>` +
   `<div class="result-strip" id="msl-info"></div>`
  );

  function getOffsets(shape) {
   return shape === 'cross'
    ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
    : [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  }

  function overlayShiftedSE(canvas, offsets, mode, E, D) {
   const pad = 10, ctx = canvas.getContext('2d');
   for (const [dx, dy] of offsets) {
    const gx = focus.x + dx, gy = focus.y + dy;
    if (gx < 0 || gx >= GW || gy < 0 || gy >= GH) continue;
    const rx = pad + gx * CELL, ry = pad + gy * CELL;
    const inA = A[gy * GW + gx] === 1;
    // Semi-transparent blue mask for B_z; highlight culprit cells on erode/dilate!
    if (mode === 'erode' && !inA) {
     ctx.fillStyle = 'rgba(220, 56, 38, 0.28)';
     ctx.strokeStyle = '#c92a1d';
    } else if (mode === 'dilate' && inA) {
     ctx.fillStyle = 'rgba(37, 99, 235, 0.30)';
     ctx.strokeStyle = '#1d4ed8';
    } else {
     ctx.fillStyle = 'rgba(37, 99, 235, 0.20)';
     ctx.strokeStyle = '#2563eb';
    }
    ctx.fillRect(rx + 1, ry + 1, CELL - 2, CELL - 2);
    ctx.lineWidth = (dx === 0 && dy === 0) ? 2.4 : 1.5;
    ctx.strokeRect(rx + 1.5, ry + 1.5, CELL - 3, CELL - 3);
   }
   // Origin marker at focus = z
   const ox = pad + focus.x * CELL + CELL / 2, oy = pad + focus.y * CELL + CELL / 2;
   ctx.fillStyle = '#ffffff';
   ctx.strokeStyle = '#1e3a8a';
   ctx.lineWidth = 2;
   ctx.beginPath();
   ctx.arc(ox, oy, 4.2, 0, Math.PI * 2);
   ctx.fill();
   ctx.stroke();
  }

  function update() {
   const shape = value(r, 'msl-se'), offsets = getOffsets(shape);
   const E = new Uint8Array(GW * GH), D = new Uint8Array(GW * GH);
   for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
     let allIn = 1, anyIn = 0;
     for (const [dx, dy] of offsets) {
      const nx = x + dx, ny = y + dy;
      const val = (nx >= 0 && nx < GW && ny >= 0 && ny < GH) ? A[ny * GW + nx] : 0;
      if (!val) allIn = 0;
      if (val) anyIn = 1;
     }
     E[y * GW + x] = allIn;
     D[y * GW + x] = anyIn;
    }
   }

   // 1. Original grid A
   drawPixelGrid(g(r, 'msl-raw'), GW, GH, (ctx, x, y, rx, ry, s) => {
    ctx.fillStyle = A[y * GW + x] ? '#267b70' : '#ffffff';
    ctx.fillRect(rx, ry, s, s);
   }, CELL);
   overlayShiftedSE(g(r, 'msl-raw'), offsets, 'raw', E, D);

   // 2. Erosion grid A ⊖ B (mark stripped pixels A=1 & E=0 with rose tint + red ×)
   drawPixelGrid(g(r, 'msl-erode'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    if (E[idx]) {
     ctx.fillStyle = '#267b70';
     ctx.fillRect(rx, ry, s, s);
    } else if (A[idx]) {
     ctx.fillStyle = '#fde6df';
     ctx.fillRect(rx, ry, s, s);
     ctx.strokeStyle = '#d95338';
     ctx.lineWidth = 1.8;
     ctx.beginPath();
     ctx.moveTo(rx + 5, ry + 5); ctx.lineTo(rx + s - 5, ry + s - 5);
     ctx.moveTo(rx + s - 5, ry + 5); ctx.lineTo(rx + 5, ry + s - 5);
     ctx.stroke();
    } else {
     ctx.fillStyle = '#ffffff';
     ctx.fillRect(rx, ry, s, s);
    }
   }, CELL);
   overlayShiftedSE(g(r, 'msl-erode'), offsets, 'erode', E, D);

   // 3. Dilation grid A ⊕ B (mark newly added pixels A=0 & D=1 with warm gold + plus sign)
   drawPixelGrid(g(r, 'msl-dilate'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    if (A[idx]) {
     ctx.fillStyle = '#267b70';
     ctx.fillRect(rx, ry, s, s);
    } else if (D[idx]) {
     ctx.fillStyle = '#fce8a6';
     ctx.fillRect(rx, ry, s, s);
     ctx.strokeStyle = '#b76e14';
     ctx.lineWidth = 1.8;
     const cx = rx + s / 2, cy = ry + s / 2;
     ctx.beginPath();
     ctx.moveTo(cx - 5, cy); ctx.lineTo(cx + 5, cy);
     ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5);
     ctx.stroke();
    } else {
     ctx.fillStyle = '#ffffff';
     ctx.fillRect(rx, ry, s, s);
    }
   }, CELL);
   overlayShiftedSE(g(r, 'msl-dilate'), offsets, 'dilate', E, D);

   // Explain current clicked cell z = (focus.x, focus.y)
   const fIdx = focus.y * GW + focus.x;
   let hitCnt = 0, missCnt = 0;
   for (const [dx, dy] of offsets) {
    const nx = focus.x + dx, ny = focus.y + dy;
    const val = (nx >= 0 && nx < GW && ny >= 0 && ny < GH) ? A[ny * GW + nx] : 0;
    if (val) hitCnt++; else missCnt++;
   }
   const strippedTotal = A.reduce((s, v, i) => s + (v && !E[i] ? 1 : 0), 0);
   const addedTotal = D.reduce((s, v, i) => s + (v && !A[i] ? 1 : 0), 0);
   const erodeWhy = E[fIdx]
    ? `腐蚀输出 1（保留）：B_z 的全部 ${offsets.length} 个格子均落在前景 A 内（B_z ⊆ A）`
    : A[fIdx]
    ? `腐蚀输出 0（被剥去 ×）：原为前景，但蒙版 B_z 中有 ${missCnt} 格探入背景（中图红框格），不满足完全包含`
    : `腐蚀输出 0（保持背景）：蒙版 B_z 有 ${missCnt} 格位于背景`;
   const dilateWhy = D[fIdx]
    ? (A[fIdx]
      ? `膨胀输出 1（原前景保留）：蒙版与 A 重叠 ${hitCnt} 格`
      : `膨胀输出 1（新扩张 +）：原为背景，但蒙版 B_z 擦到了 ${hitCnt} 个原前景格（B_z ∩ A ≠ ∅）`)
    : `膨胀输出 0（保持背景）：蒙版 B_z 的 ${offsets.length} 格完全未接触任何前景（B_z ∩ A = ∅）`;

   g(r, 'msl-info').textContent =
    `当前点击位置 z = (列 ${focus.x}, 行 ${focus.y})｜${erodeWhy}；${dilateWhy}。` +
    `（全图统计：原前景 ${A.reduce((a, b) => a + b, 0)} 格；腐蚀剥去 ${strippedTotal} 格 ×，孤立噪点与单像素细刺全部消失；膨胀新增 ${addedTotal} 格 +，中心单像素小孔被填实。试点击 (列 3, 行 4) 切换十字形与方形结构元对比对角判定的差异！）`;
   finish(r, [...E, ...D]);
  }

  for (const id of ['msl-raw', 'msl-erode', 'msl-dilate']) {
   bindGridClick(g(r, id), GW, GH, CELL, (gx, gy) => { focus = { x: gx, y: gy }; update(); });
  }
  onControls(r, update);
  update();
 };

 // 3. 9.3 Pixel-Grid Connected Component Extraction Lab ("cc-grid-lab")
 initializers['cc-grid-lab'] = async section => {
  const GW = 12, GH = 12, CELL = 24;
  // Component 1: Exact 11x11 diagonal hollow-loop component from Gonzalez Fig. 9.19 + Component 2: separate bottom-right L-island
  const I = new Uint8Array(GW * GH);
  const comp1Coords = [
   [6,1],[7,1],[8,1],
   [6,2],[7,2],[8,2],
   [5,3],[6,3],[8,3],
   [5,4],[6,4],[7,4],[8,4],
   [3,5],[4,5],[5,5],
   [2,6],[3,6],[4,6],
   [1,7],[4,7],
   [2,8],[3,8],[4,8]
  ];
  const comp2Coords = [
   [8,8],[9,8],
   [8,9],
   [8,10],[9,10],[10,10]
  ];
  for (const [x, y] of [...comp1Coords, ...comp2Coords]) I[y * GW + x] = 1;

  let seed = { x: 3, y: 6 }; // Matches X_0 in Fig. 9.19!
  const r = mount(section, `<div class="controls">${select('ccg-conn', '结构元 B', [['8', '3×3 全 1 方形（8-连通）'], ['4', '3×3 十字形（4-连通）']], '8')}${range('ccg-step', '当前迭代步 k', 0, 8, 1, 1)}<button id="ccg-prev" type="button">← 上一步</button><button id="ccg-next" type="button" class="primary">下一步 →</button><button id="ccg-end" type="button">跳至收敛</button></div><div class="image-triple">${figure('ccg-prev-grid', '① 当前状态 Xₖ₋₁（点击任意灰蓝前景格更换起点 X₀）', '浅灰蓝格为掩膜 I 的全部前景；深青色为上一步集合，圆点为初始种子 X₀。')}${figure('ccg-dilate-grid', '② 先做膨胀 Xₖ₋₁ ⊕ B', '向邻域扩张一步：越出掩膜跑到背景里的溢出格以橙红斜线标出。')}${figure('ccg-inter-grid', '③ 再与掩膜取交 Xₖ = (Xₖ₋₁ ⊕ B) ∩ I', '橙红溢出格被 ∩ I 全部拦截剔除，生长严格锁在当前连通分量内！')}</div><div class="result-strip" id="ccg-info"></div>`);

  function computeHistory(conn) {
   const offsets = conn === 4 ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : X.offsets(1, 'square');
   const dilate = src => {
    const d = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (src[y * GW + x]) {
     for (const [dx, dy] of offsets) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < GW && ny >= 0 && ny < GH) d[ny * GW + nx] = 1;
     }
    }
    return d;
   };
   const Xlist = [], Dlist = [];
   const x0 = new Uint8Array(GW * GH);
   if (I[seed.y * GW + seed.x]) x0[seed.y * GW + seed.x] = 1;
   Xlist.push(x0);
   Dlist.push(x0);
   for (let k = 1; k <= 24; k++) {
    const prev = Xlist[k - 1], d = dilate(prev);
    const xk = Uint8Array.from(d, (v, i) => (v && I[i]) ? 1 : 0);
    Dlist.push(d);
    Xlist.push(xk);
    if (xk.every((v, i) => v === prev[i])) break;
   }
   return { Xlist, Dlist, convK: Xlist.length - 1 };
  }

  function update() {
   const conn = Number(value(r, 'ccg-conn')), hist = computeHistory(conn);
   const maxK = hist.convK;
   g(r, 'ccg-step').max = maxK;
   let k = Math.min(maxK, num(r, 'ccg-step'));
   if (k !== num(r, 'ccg-step')) g(r, 'ccg-step').value = k;
   ranges(r);
   g(r, 'ccg-prev').disabled = k <= 0;
   g(r, 'ccg-next').disabled = k >= maxK;

   const prevSet = k === 0 ? hist.Xlist[0] : hist.Xlist[k - 1];
   const dilSet = hist.Dlist[k];
   const curSet = hist.Xlist[k];

   // Grid 1: Mask I + X_{k-1}
   drawPixelGrid(g(r, 'ccg-prev-grid'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    ctx.fillStyle = prevSet[idx] ? '#267b70' : I[idx] ? '#cbd8e6' : '#ffffff';
    ctx.fillRect(rx, ry, s, s);
    if (x === seed.x && y === seed.y) {
     ctx.fillStyle = '#ffffff';
     ctx.beginPath(); ctx.arc(rx + s / 2, ry + s / 2, 3.6, 0, Math.PI * 2); ctx.fill();
    }
   }, CELL);

   // Grid 2: Dilation X_{k-1} ⊕ B (highlight overflow outside I!)
   drawPixelGrid(g(r, 'ccg-dilate-grid'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    if (k === 0) {
     ctx.fillStyle = curSet[idx] ? '#267b70' : I[idx] ? '#e4ecf4' : '#ffffff';
     ctx.fillRect(rx, ry, s, s);
     return;
    }
    if (dilSet[idx] && I[idx]) {
     ctx.fillStyle = prevSet[idx] ? '#267b70' : '#57b8a6';
     ctx.fillRect(rx, ry, s, s);
    } else if (dilSet[idx] && !I[idx]) {
     // Overflow into background!
     ctx.fillStyle = '#fde6df';
     ctx.fillRect(rx, ry, s, s);
     ctx.strokeStyle = '#d95338';
     ctx.lineWidth = 1.6;
     ctx.beginPath();
     ctx.moveTo(rx + 4, ry + 4); ctx.lineTo(rx + s - 4, ry + s - 4);
     ctx.moveTo(rx + s - 4, ry + 4); ctx.lineTo(rx + 4, ry + s - 4);
     ctx.stroke();
    } else {
     ctx.fillStyle = I[idx] ? '#e4ecf4' : '#ffffff';
     ctx.fillRect(rx, ry, s, s);
    }
   }, CELL);

   // Grid 3: Intersection X_k = (X_{k-1} ⊕ B) ∩ I
   drawPixelGrid(g(r, 'ccg-inter-grid'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    ctx.fillStyle = curSet[idx] ? (prevSet[idx] || k === 0 ? '#267b70' : '#45a896') : I[idx] ? '#e4ecf4' : '#ffffff';
    ctx.fillRect(rx, ry, s, s);
    if (x === seed.x && y === seed.y) {
     ctx.fillStyle = '#ffffff';
     ctx.beginPath(); ctx.arc(rx + s / 2, ry + s / 2, 3.4, 0, Math.PI * 2); ctx.fill();
    }
   }, CELL);

   const nPrev = prevSet.reduce((a, b) => a + b, 0);
   const nDil = dilSet.reduce((a, b) => a + b, 0);
   const nCur = curSet.reduce((a, b) => a + b, 0);
   const nOverflow = nDil - nCur;
   g(r, 'ccg-info').textContent = k === 0
    ? `初始状态 k = 0：起点 X₀ = (列 ${seed.x}, 行 ${seed.y})，包含 1 个前景像素。点击“下一步”观察膨胀与交集如何协同推进。`
    : `第 k = ${k} 步｜上一步 |Xₖ₋₁| = ${nPrev} 格 → 膨胀后 |Xₖ₋₁ ⊕ B| = ${nDil} 格（其中 ${nOverflow} 格越出掩膜，在中间图以红叉标出）→ 与掩膜 I 取交集后 |Xₖ| = ${nCur} 格。${k === maxK ? '此时 Xₖ = Xₖ₋₁，迭代正式收敛，目标连通分量已完整提取，且绝不波及右下角另一连通分量！' : ''}`;
   finish(r, curSet);
  }

  bindGridClick(g(r, 'ccg-prev-grid'), GW, GH, CELL, (gx, gy) => {
   if (!I[gy * GW + gx]) return;
   seed = { x: gx, y: gy };
   g(r, 'ccg-step').value = 1;
   update();
  });
  g(r, 'ccg-prev').onclick = () => { g(r, 'ccg-step').value = Math.max(0, num(r, 'ccg-step') - 1); update(); };
  g(r, 'ccg-next').onclick = () => { g(r, 'ccg-step').value = num(r, 'ccg-step') + 1; update(); };
  g(r, 'ccg-end').onclick = () => { g(r, 'ccg-step').value = 99; update(); };
  onControls(r, update);
  update();
 };

 // 4. 9.3 Pixel-Grid Single-Seed Hole Filling Lab ("hole-grid-lab")
 initializers['hole-grid-lab'] = async section => {
  const GW = 11, GH = 11, CELL = 25;
  // Foreground I: Classic Fig. 9.17 closed ring/figure-8 hole on left + a second closed ring hole on right!
  const I = new Uint8Array(GW * GH);
  const wallCoords = [
   // Left elongated ring (matches Fig. 9.17 topology: 8-connected wall enclosing an 8-pixel vertical hole!)
   [2,1],[3,1],
   [1,2],[4,2],
   [1,3],[4,3],
   [2,4],[4,4],
   [2,5],[4,5],
   [1,6],[5,6],
   [1,7],[5,7],
   [1,8],[2,8],[3,8],[4,8],
   // Right small closed ring enclosing a 2x2 hole at (7..8, 3..4)
   [7,2],[8,2],
   [6,3],[9,3],
   [6,4],[9,4],
   [7,5],[8,5]
  ];
  for (const [x, y] of wallCoords) I[y * GW + x] = 1;

  let seed = { x: 2, y: 2 }; // Inside the left hole, exact X_0 of Fig. 9.17!
  const r = mount(section, `<div class="controls">${range('hfg-step', '当前迭代步 k', 0, 9, 1, 1)}<button id="hfg-prev" type="button">← 上一步</button><button id="hfg-next" type="button" class="primary">下一步 →</button><button id="hfg-end" type="button">跳至收敛</button></div><div class="image-triple">${figure('hfg-prev-grid', '① 洞内集合 Xₖ₋₁（点击任一孔洞白格更换起点 X₀）', '灰蓝格为前景墙壁 I，白格为补集 Iᶜ；深青色为当前已生长的洞内像素。')}${figure('hfg-dilate-grid', '② 十字膨胀与补集约束 (Xₖ₋₁ ⊕ B) ∩ Iᶜ', '采用 4-连通十字 B 膨胀：撞上前景墙壁的格以橙红叉标出并被 ∩ Iᶜ 拦回。')}${figure('hfg-union-grid', '③ 与原前景取并集 Xₖ ∪ I', '收敛时 Xₖ 填满整个封闭孔洞，与原前景 I 取并集即得实心目标！')}</div><div class="result-strip" id="hfg-info"></div>`);

  function computeHoleHistory() {
   const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; // 4-connected cross B!
   const Xlist = [], Dlist = [];
   const x0 = new Uint8Array(GW * GH);
   if (!I[seed.y * GW + seed.x]) x0[seed.y * GW + seed.x] = 1;
   Xlist.push(x0);
   Dlist.push(x0);
   for (let k = 1; k <= 30; k++) {
    const prev = Xlist[k - 1], d = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (prev[y * GW + x]) {
     for (const [dx, dy] of offsets) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < GW && ny >= 0 && ny < GH) d[ny * GW + nx] = 1;
     }
    }
    const xk = Uint8Array.from(d, (v, i) => (v && !I[i]) ? 1 : 0); // ∩ I^c
    Dlist.push(d);
    Xlist.push(xk);
    if (xk.every((v, i) => v === prev[i])) break;
   }
   return { Xlist, Dlist, convK: Xlist.length - 1 };
  }

  function update() {
   const hist = computeHoleHistory(), maxK = hist.convK;
   g(r, 'hfg-step').max = maxK;
   let k = Math.min(maxK, num(r, 'hfg-step'));
   if (k !== num(r, 'hfg-step')) g(r, 'hfg-step').value = k;
   ranges(r);
   g(r, 'hfg-prev').disabled = k <= 0;
   g(r, 'hfg-next').disabled = k >= maxK;

   const prevSet = k === 0 ? hist.Xlist[0] : hist.Xlist[k - 1];
   const dilSet = hist.Dlist[k];
   const curSet = hist.Xlist[k];

   // Grid 1: Foreground wall I + X_{k-1}
   drawPixelGrid(g(r, 'hfg-prev-grid'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    ctx.fillStyle = I[idx] ? '#9ab0c7' : prevSet[idx] ? '#267b70' : '#ffffff';
    ctx.fillRect(rx, ry, s, s);
    if (x === seed.x && y === seed.y) {
     ctx.fillStyle = '#ffffff';
     ctx.beginPath(); ctx.arc(rx + s / 2, ry + s / 2, 3.6, 0, Math.PI * 2); ctx.fill();
    }
   }, CELL);

   // Grid 2: Cross dilation hitting wall I + resulting X_k = (X_{k-1} ⊕ B) ∩ I^c
   drawPixelGrid(g(r, 'hfg-dilate-grid'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    if (dilSet[idx] && I[idx] && k > 0) {
     // Hit foreground wall -> blocked by ∩ I^c!
     ctx.fillStyle = '#cbd8e6';
     ctx.fillRect(rx, ry, s, s);
     ctx.strokeStyle = '#d95338';
     ctx.lineWidth = 1.8;
     ctx.beginPath();
     ctx.moveTo(rx + 4, ry + 4); ctx.lineTo(rx + s - 4, ry + s - 4);
     ctx.moveTo(rx + s - 4, ry + 4); ctx.lineTo(rx + 4, ry + s - 4);
     ctx.stroke();
    } else if (curSet[idx]) {
     ctx.fillStyle = (prevSet[idx] || k === 0) ? '#267b70' : '#52b6a4';
     ctx.fillRect(rx, ry, s, s);
    } else {
     ctx.fillStyle = I[idx] ? '#cbd8e6' : '#ffffff';
     ctx.fillRect(rx, ry, s, s);
    }
   }, CELL);

   // Grid 3: Union X_k ∪ I
   drawPixelGrid(g(r, 'hfg-union-grid'), GW, GH, (ctx, x, y, rx, ry, s) => {
    const idx = y * GW + x;
    ctx.fillStyle = I[idx] ? '#5b7c99' : curSet[idx] ? '#3ca593' : '#ffffff';
    ctx.fillRect(rx, ry, s, s);
   }, CELL);

   const nCur = curSet.reduce((a, b) => a + b, 0);
   const nBlocked = dilSet.reduce((s, v, i) => s + (v && I[i] ? 1 : 0), 0);
   const leaked = curSet[0] === 1;
   g(r, 'hfg-info').textContent = leaked
    ? `注意：你把起点点在了孔洞外侧的外部背景上！由于外部背景四面连通，第 ${k} 步已向外蔓延至 ${nCur} 格——请点击左侧“8”字环或右侧小方环内部的白格体验封闭孔洞填充。`
    : k === 0
    ? `初始状态 k = 0：洞内起始点 X₀ = (列 ${seed.x}, 行 ${seed.y})。注意墙壁在斜对角相接处仅有 8-连通，因此膨胀必须使用十字形 4-连通结构元 B 才不会从斜缝漏出！`
    : `第 k = ${k} 步｜十字膨胀撞上前景墙壁被 ∩ Iᶜ 拦回 ${nBlocked} 格（中间图红叉），洞内已填充 ${nCur} 格。${k === maxK ? '此时 Xₖ = Xₖ₋₁ 收敛停机，右图并集 Xₖ ∪ I 已将该封闭孔洞严丝合缝填实！还可点击右侧小圆环内部白格试试填另一个孔。' : ''}`;
   finish(r, curSet);
  }

  bindGridClick(g(r, 'hfg-prev-grid'), GW, GH, CELL, (gx, gy) => {
   if (I[gy * GW + gx]) return;
   seed = { x: gx, y: gy };
   g(r, 'hfg-step').value = 1;
   update();
  });
  g(r, 'hfg-prev').onclick = () => { g(r, 'hfg-step').value = Math.max(0, num(r, 'hfg-step') - 1); update(); };
  g(r, 'hfg-next').onclick = () => { g(r, 'hfg-step').value = num(r, 'hfg-step') + 1; update(); };
  g(r, 'hfg-end').onclick = () => { g(r, 'hfg-step').value = 99; update(); };
  onControls(r, update);
  update();
 };

 // Helper: Area-averaged downsampling to a crisp (gw x gh) height-field grid for lag-free 3D surface rendering
 function sampleTerrainGrid(src, w, h, gw, gh) {
  const grid = new Float64Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) {
   const y0 = Math.floor(gy * h / gh), y1 = Math.max(y0 + 1, Math.floor((gy + 1) * h / gh));
   for (let gx = 0; gx < gw; gx++) {
    const x0 = Math.floor(gx * w / gw), x1 = Math.max(x0 + 1, Math.floor((gx + 1) * w / gw));
    let sum = 0, cnt = 0;
    for (let y = y0; y < y1; y++) {
     const row = y * w;
     for (let x = x0; x < x1; x++) { sum += src[row + x]; cnt++; }
    }
    grid[gy * gw + gx] = sum / (cnt || 1);
   }
  }
  return grid;
 }

 // 5. 9.5 Oblique 3D Grayscale Terrain Lab ("gray-surface-3d-lab")
 initializers['gray-surface-3d-lab'] = async section => {
  const monet = await imageData('C6-100-00', 220);
  const GW = 54, GH = 54;
  // Build standard synthetic terrain (narrow bright peak + wide flat plateau + narrow dark trench + bright ridge)
  const syn = new Float64Array(GW * GH);
  for (let y = 0; y < GH; y++) {
   for (let x = 0; x < GW; x++) {
    let v = 95 + 18 * Math.sin(x * 0.11) * Math.cos(y * 0.11);
    // Broad flat-topped mesa (radius ~12 -> survives opening!)
    const dMesa = Math.hypot(x - 17, y - 20);
    if (dMesa < 13) v += 82 / (1 + Math.exp((dMesa - 10.5) * 1.6));
    // Narrow bright spire peak (radius ~2.5 -> shaved flat by opening!)
    const dPeak = Math.hypot(x - 39, y - 16);
    v += 135 * Math.exp(-(dPeak * dPeak) / 8.5);
    // Second narrow bright ridge
    if (Math.abs(y - 40) <= 2 && x >= 10 && x <= 28) v += 92 * Math.exp(-((y - 40) ** 2) / 2.2);
    // Narrow dark valley/trench (width ~3px -> filled flat by closing!)
    const dVal = Math.abs((x - 36) * 0.8 + (y - 36) * 0.6);
    if (x > 24 && x < 48 && y > 24 && y < 48) v -= 88 * Math.exp(-(dVal * dVal) / 4.2);
    // Deep narrow pit
    const dPit = Math.hypot(x - 16, y - 38);
    if (x < 24 && y > 32) v = 95 - 75 * Math.exp(-(dPit * dPit) / 6.5);
    syn[y * GW + x] = Math.max(8, Math.min(250, v));
   }
  }
  // Real patch from Monet's Woman with a Parasol (parasol edge + bright clouds + dress highlights)
  const monetPatch = new Float64Array(GW * GH);
  for (let y = 0; y < GH; y++) {
   for (let x = 0; x < GW; x++) {
    const sx = Math.min(monet.w - 1, Math.round((0.18 + 0.62 * x / (GW - 1)) * monet.w));
    const sy = Math.min(monet.h - 1, Math.round((0.06 + 0.52 * y / (GH - 1)) * monet.h));
    monetPatch[y * GW + x] = monet.gray[sy * monet.w + sx];
   }
  }

  let view = { az: -36, el: 31 };
  const r = mount(section, `<div class="controls">${select('gs3d-src', '地形数据源', [['syn', '标准教学地形（含宽台地、窄亮尖峰与窄暗沟）'], ['monet', '《撑阳伞的女人》画作局部灰度地形']], 'syn')}${select('gs3d-op', '灰度形态学运算', [['open', '灰度开运算 f ∘ B（削去窄亮尖峰）'], ['close', '灰度闭运算 f ∙ B（填平窄暗深谷）'], ['erode', '灰度腐蚀 f ⊖ B（取邻域极小）'], ['dilate', '灰度膨胀 f ⊕ B（取邻域极大）']], 'open')}${range('gs3d-rad', '平坦圆盘结构元半径 r', 1, 7, 1, 4)}</div><div class="image-triple">${figure('gs3d-raw', '原始二维灰度图 f', '固定展示处理前的原始灰度分布（亮高暗低）。')}${figure('gs3d-2d', '处理后二维灰度图', '当前形态学运算输出的结果图像。')}${figure('gs3d-mesh', '斜视角三维灰度地形曲面', '按住鼠标拖动旋转视角，橙色细网格标示原地形轮廓。')}</div><div class="result-strip" id="gs3d-info"></div>`);

  function upscale2D(src) {
   const upScale = 4, UW = GW * upScale, UH = GH * upScale, up = new Float64Array(UW * UH);
   for (let y = 0; y < UH; y++) for (let x = 0; x < UW; x++) up[y * UW + x] = src[((y / upScale) | 0) * GW + ((x / upScale) | 0)];
   return { up, UW, UH };
  }

  function update() {
   const base = value(r, 'gs3d-src') === 'syn' ? syn : monetPatch;
   const op = value(r, 'gs3d-op'), rad = num(r, 'gs3d-rad');
   const out = op === 'raw' ? base : fastDiskMorph(base, GW, GH, rad, op);
   const raw2d = upscale2D(base), out2d = upscale2D(out);
   paint(g(r, 'gs3d-raw'), raw2d.up, raw2d.UW, raw2d.UH);
   paint(g(r, 'gs3d-2d'), out2d.up, out2d.UW, out2d.UH);
   render3DSurface(g(r, 'gs3d-mesh'), out, GW, GH, {
    refGrid: op === 'raw' ? null : base,
    zMin: 0, zMax: 255, az: view.az, el: view.el, palette: 'terrain',
    titleHint: '按住鼠标拖拽旋转三维地形｜橙色细网格标示处理前的原始地形轮廓'
   });
   const explain = {
    raw: '当前显示未经处理的原始三维灰度地形曲面。',
    erode: '灰度腐蚀 f ⊖ B 在局部邻域取最小值：所有亮山峰向内缩窄下沉，窄亮尖峰被直接抹掉，而暗沟则变宽加深。',
    dilate: '灰度膨胀 f ⊕ B 在局部邻域取最大值：所有亮山峰向外肥大抬升，窄暗沟被两侧高地挤占填高。',
    open: '灰度开运算 f ∘ B（先腐蚀后膨胀）：直径大于 2r 的宽阔亮台地恢复原高，而塞不下结构元的窄亮尖峰（见橙色悬空网格）被齐根削平！',
    close: '灰度闭运算 f ∙ B（先膨胀后腐蚀）：宽阔地形保持原貌，而结构元压不下去的窄暗深沟与暗坑被整整齐齐填平！'
   }[op];
   g(r, 'gs3d-info').textContent = `结构元半径 r = ${rad}｜${explain}`;
   finish(r, out);
  }

  bindOrbit(g(r, 'gs3d-mesh'), () => view, v => { view = v; update(); });
  onControls(r, update);
  update();
 };

 // 6. 9.5 Monet Progressive Grayscale Opening & Closing Labs ("monet-opening-lab" & "monet-closing-lab")
 function makeMonetScaleLab(mode) {
  const isOpen = mode === 'open';
  const prefix = isOpen ? 'mo' : 'mc';
  return async section => {
   const im = await imageData('C6-100-00', 360);
   const r = mount(section, `<div class="controls">${range(prefix + '-rad', '平坦结构元尺度半径 r（像素）', 0, 28, 1, 8)}<button id="${prefix}-play" type="button" class="primary">自动播放尺度递增</button></div><div class="image-pair">${figure(prefix + '-in', '《撑阳伞的女人》灰度原图 f')}${figure(prefix + '-out', isOpen ? '灰度开运算结果 f ∘ Bᵣ（不断削去亮笔触）' : '灰度闭运算结果 f ∙ Bᵣ（不断填平暗笔触）')}</div><div class="result-strip" id="${prefix}-info"></div>`);
   paint(g(r, prefix + '-in'), im.gray, im.w, im.h);
   let timer = null;

   function stopPlay() {
    if (timer) { clearInterval(timer); timer = null; }
    const btn = g(r, prefix + '-play');
    if (btn) btn.textContent = '自动播放尺度递增';
   }

   function update() {
    const rad = num(r, prefix + '-rad');
    const out = fastSquareMorph(im.gray, im.w, im.h, rad, mode);
    paint(g(r, prefix + '-out'), out, im.w, im.h);
    const meanIn = im.gray.reduce((a, b) => a + b, 0) / im.gray.length;
    const meanOut = out.reduce((a, b) => a + b, 0) / out.length;
    g(r, prefix + '-info').textContent = isOpen
     ? `当前窗口尺寸 ${2 * rad + 1}×${2 * rad + 1}（半径 r = ${rad}）｜全图平均灰度 ${meanIn.toFixed(1)} → ${meanOut.toFixed(1)}。随着结构元尺度不断增大，小于窗口的白色云朵高光、裙摆亮褶与碎亮叶逐级被“削峰”抹平，画面化作大块沉稳的暗调平涂基底（注意：对同一个固定 B 重复开运算具有幂等性，此处动图效果来自不断增大结构元尺度 r）。`
     : `当前窗口尺寸 ${2 * rad + 1}×${2 * rad + 1}（半径 r = ${rad}）｜全图平均灰度 ${meanIn.toFixed(1)} → ${meanOut.toFixed(1)}。随着结构元尺度不断增大，小于窗口的深色草丛阴影、面部暗部乃至整把深色阳伞逐级被“填谷”抹去，画面化作大块明亮的平涂色块！`;
    finish(r, out);
   }

   g(r, prefix + '-play').onclick = () => {
    if (timer) { stopPlay(); return; }
    g(r, prefix + '-play').textContent = '暂停播放';
    if (num(r, prefix + '-rad') >= 28) g(r, prefix + '-rad').value = 0;
    timer = setInterval(() => {
     if (!document.body.contains(r)) { stopPlay(); return; }
     let next = num(r, prefix + '-rad') + 1;
     if (next > 28) next = 0;
     g(r, prefix + '-rad').value = next;
     ranges(r);
     update();
    }, 130);
   };
   g(r, prefix + '-rad').addEventListener('input', () => { stopPlay(); ranges(r); update(); });
   update();
  };
 }
 initializers['monet-opening-lab'] = makeMonetScaleLab('open');
 initializers['monet-closing-lab'] = makeMonetScaleLab('close');

 // 6b. 9.5 White Top-Hat Rice Background Correction Lab with Before/After 3D Terrains ("gray-morphology-lab")
 initializers['gray-morphology-lab'] = async section => {
  const im = await imageData('C9-139-04', 152);
  const GW = 52, GH = 52;
  const rawGrid = sampleTerrainGrid(im.gray, im.w, im.h, GW, GH);
  let view = { az: -36, el: 30 };
  const r = mount(section, `<div class="controls">${range('gm-radius', '圆盘结构元半径 r（像素，上限设为 8 防卡顿）', 1, 8, 1, 7)}</div><div class="image-triple">${figure('gm-in', '照明不均米粒原图 f')}${figure('gm-bg', '开运算估计慢变背景 f ∘ Bᵣ')}${figure('gm-out', '白顶帽背景校正结果 f − (f ∘ Bᵣ)')}</div><div class="image-pair" style="margin-top:10px">${figure('gm-mesh-in', '校正前三维灰度地形 f（倾斜背景斜坡上的亮米粒峰）', '按住鼠标拖动可同步旋转两侧地形视角。')}${figure('gm-mesh-out', '白顶帽校正后三维灰度地形 f − (f ∘ Bᵣ)（倾斜基底拉平归零）', '起伏背景斜坡被减除，米粒峰统一立在平坦零海拔基准面上。')}</div><div class="result-strip" id="gm-info"></div>`);
  paint(g(r, 'gm-in'), im.gray, im.w, im.h);

  function renderMeshes(outGrid) {
   render3DSurface(g(r, 'gm-mesh-in'), rawGrid, GW, GH, {
    zMin: 0, zMax: 255, az: view.az, el: view.el, palette: 'terrain',
    titleHint: '校正前：米粒尖峰叠在显著倾斜的照明背景斜坡上'
   });
   render3DSurface(g(r, 'gm-mesh-out'), outGrid, GW, GH, {
    zMin: 0, zMax: 255, az: view.az, el: view.el, palette: 'terrain',
    titleHint: '校正后：慢变斜坡被减除，米粒落在同一平坦零基底上'
   });
  }

  let curOutGrid = rawGrid;
  function update() {
   const radius = num(r, 'gm-radius');
   const bg = fastDiskMorph(im.gray, im.w, im.h, radius, 'open');
   const out = Float64Array.from(im.gray, (v, i) => Math.max(0, v - bg[i]));
   paint(g(r, 'gm-bg'), bg, im.w, im.h);
   paint(g(r, 'gm-out'), out, im.w, im.h);
   curOutGrid = sampleTerrainGrid(out, im.w, im.h, GW, GH);
   renderMeshes(curOutGrid);
   g(r, 'gm-info').textContent = `圆盘半径 r = ${radius} 像素｜${radius < 6 ? '当前半径小于单粒米短轴宽度，圆盘钻入米粒内部导致开运算背景仍残留米粒亮影，相减后米粒峰顶被削矮掏空' : '当前半径已大于单粒米宽度，开运算将亮米粒彻底削去、仅保留平滑倾斜的背景照明，白顶帽相减后全图米粒整齐落在平坦零基底上'}（各面板均固定 0–255 显示）。`;
   finish(r, out);
  }

  bindOrbit(g(r, 'gm-mesh-in'), () => view, v => { view = v; renderMeshes(curOutGrid); });
  bindOrbit(g(r, 'gm-mesh-out'), () => view, v => { view = v; renderMeshes(curOutGrid); });
  onControls(r, update);
  update();
 };

 // 7. 9.5 Dedicated Bottom-Hat Washers Lab ("bottom-hat-lab")
 initializers['bottom-hat-lab'] = async section => {
  const im = await imageData('washers-bottomhat', 298);
  const GW = 54, GH = 54;
  const rawGrid = sampleTerrainGrid(im.gray, im.w, im.h, GW, GH);
  let view = { az: -36, el: 31 };
  const r = mount(section, `<div class="controls">${range('bh-radius', '圆盘结构元半径 r（像素）', 2, 26, 1, 18)}</div><div class="image-triple">${figure('bh-in', '非均匀亮背景暗垫片原图 f')}${figure('bh-bg', '闭运算估计亮背景 f ∙ Bᵣ')}${figure('bh-out', '黑底帽结果 (f ∙ Bᵣ) − f')}</div><div class="image-pair" style="margin-top:10px">${figure('bh-mesh-in', '校正前三维灰度地形 f（起伏亮高台上的暗环形深谷）', '按住鼠标拖动可同步旋转两侧地形视角。')}${figure('bh-mesh-out', '黑底帽提取后三维灰度地形 (f ∙ Bᵣ) − f（平坦基底上的等高亮环）', '非均匀明亮背景被拉平归零，暗垫片翻转为清晰的亮环凸起。')}</div><div class="result-strip" id="bh-info"></div>`);
  paint(g(r, 'bh-in'), im.gray, im.w, im.h);

  let curOutGrid = rawGrid;
  function renderMeshes(outGrid) {
   render3DSurface(g(r, 'bh-mesh-in'), rawGrid, GW, GH, {
    zMin: 0, zMax: 255, az: view.az, el: view.el, palette: 'terrain',
    titleHint: '校正前：明亮且不均匀的高台背景上凹陷着 6 处暗垫片环形谷'
   });
   render3DSurface(g(r, 'bh-mesh-out'), outGrid, GW, GH, {
    zMin: 0, zMax: 255, az: view.az, el: view.el, palette: 'terrain',
    titleHint: '黑底帽校正后：起伏亮背景归零，暗垫片变换为整齐亮环山峰'
   });
  }

  function update() {
   const rad = num(r, 'bh-radius');
   const bg = fastDiskMorph(im.gray, im.w, im.h, rad, 'close');
   const out = Float64Array.from(im.gray, (v, i) => Math.max(0, bg[i] - v));
   paint(g(r, 'bh-bg'), bg, im.w, im.h);
   paint(g(r, 'bh-out'), out, im.w, im.h);
   curOutGrid = sampleTerrainGrid(out, im.w, im.h, GW, GH);
   renderMeshes(curOutGrid);
   const maxDiff = Math.round(Math.max(...out));
   g(r, 'bh-info').textContent = `圆盘半径 r = ${rad} 像素｜垫片环壁厚度约 16 像素：当 r < 9 时圆盘会掉进暗垫片环壁内部，导致闭运算背景图残留暗环、底帽结果中心发黑；当 r ≥ 16 时闭运算将 6 枚暗垫片彻底填平为光滑亮背景，相减后提取出亮度均匀的垫片目标（峰值差 ${maxDiff}，各面板均按固定 0–255 显示）。`;
   finish(r, out);
  }
  bindOrbit(g(r, 'bh-mesh-in'), () => view, v => { view = v; renderMeshes(curOutGrid); });
  bindOrbit(g(r, 'bh-mesh-out'), () => view, v => { view = v; renderMeshes(curOutGrid); });
  onControls(r, update);
  update();
 };

 // 8. 9.5 Wood Dowels Granulometry Lab ("granulometry-lab")
 initializers['granulometry-lab'] = async section => {
  const im = await imageData('C9-144-01', 225);
  // Smooth slightly with 3x3 Gaussian/box (standard Gonzalez Example 9.12 step to suppress wood-grain surface texture before granulometry!)
  const smoothed = C.smooth(im.gray, im.w, im.h, 'gaussian', 5, 1.0);
  const MAXR = 20;
  const openedByR = new Array(MAXR + 1);
  const surfaceSum = new Float64Array(MAXR + 1);
  openedByR[0] = smoothed;
  surfaceSum[0] = smoothed.reduce((a, b) => a + b, 0);
  for (let rad = 1; rad <= MAXR; rad++) {
   const op = fastDiskMorph(smoothed, im.w, im.h, rad, 'open');
   openedByR[rad] = op;
   surfaceSum[rad] = op.reduce((a, b) => a + b, 0);
  }
  const normSum = Float64Array.from(surfaceSum, v => v / surfaceSum[0]);
  const diffSpec = new Float64Array(MAXR + 1);
  for (let rad = 1; rad <= MAXR; rad++) diffSpec[rad] = Math.max(0, (surfaceSum[rad - 1] - surfaceSum[rad]) / surfaceSum[0] * 100);

  const r = mount(section, `<div class="controls">${range('gran-rad', '圆盘结构元半径 r（像素）', 0, MAXR, 1, 10)}</div><div class="image-pair">${figure('gran-in', '木塞颗粒平滑原图（含大小两批木塞）')}${figure('gran-out', '当前半径 r 的灰度开运算 f ∘ Bᵣ')}</div><div class="plots">${plot('gran-curve', '归一化表面总灰度 S(r) / S(0)')}${plot('gran-diff', '相邻半径灰度减少百分比 −ΔS(r)（粒度谱双峰）')}</div><div class="result-strip" id="gran-info"></div>`);
  paint(g(r, 'gran-in'), smoothed, im.w, im.h);

  // Find the two dominant radii peaks in diffSpec (small dowels ~ r=6..8, large dowels ~ r=12..15)
  let p1 = 6, p2 = 13;
  for (let k = 4; k <= 9; k++) if (diffSpec[k] > diffSpec[p1]) p1 = k;
  for (let k = 10; k <= 18; k++) if (diffSpec[k] > diffSpec[p2]) p2 = k;

  function update() {
   const rad = num(r, 'gran-rad');
   paint(g(r, 'gran-out'), openedByR[rad], im.w, im.h);
   chart(g(r, 'gran-curve'), [{ values: normSum, label: '剩余表面总灰度比例' }], { min: Math.min(...normSum) * 0.95, max: 1.02, selected: rad, xEnd: MAXR });
   chart(g(r, 'gran-diff'), [{ values: diffSpec, label: '单步灰度减少量 (%)', color: '#bb754c' }], { bars: true, min: 0, selected: rad, xEnd: MAXR });
   g(r, 'gran-info').textContent = `当前圆盘半径 r = ${rad}｜剩余表面总灰度 ${(normSum[rad] * 100).toFixed(1)}%，本步减少量 ${diffSpec[rad].toFixed(2)}%。右图粒度谱无需分割单个目标，直接呈现出清晰的双峰：第一峰（r ≈ ${p1}）对应整批小木塞被集中抹平的半径，第二峰（r ≈ ${p2}）对应整批大木塞被集中抹平的半径！`;
   finish(r, openedByR[rad]);
  }
  onControls(r, update);
  update();
 };

 // 9. 10.5 High-Res Touching Disks + 3D Valley-Filling Watershed Lab ("watershed-process-lab")
 initializers['watershed-process-lab'] = async section => {
  const im = await imageData('C10-2-049-01', 460); // Full native 455x390 crisp resolution!
  const W = im.w, H = im.h, bw = Uint8Array.from(im.gray, v => v > 127 ? 1 : 0);
  const dist = exactEDT(bw, W, H), ndc = Float64Array.from(dist, d => -d);

  // Cache computed terrains + watershed results by (mode, strength) so slider scrubbing & 3D rotation are instant!
  const wsCache = new Map();
  function getWatershedState(mode, strength) {
   const key = mode + ':' + strength;
   if (wsCache.has(key)) return wsCache.get(key);
   let terrain;
   if (strength === 0) {
    terrain = ndc;
   } else if (mode === 'close') {
    terrain = fastDiskMorph(ndc, W, H, strength, 'close');
   } else {
    const h = strength * 0.6;
    const marker = Float64Array.from(ndc, v => v + h);
    terrain = erodeReconstruct(marker, ndc, W, H);
   }
   const minRes = regionalMinima(terrain, bw, W, H);
   const ws = watershedFromMinima(bw, terrain, minRes.centroids, W, H);
   const res = { terrain, minRes, ws };
   wsCache.set(key, res);
   return res;
  }

  const ROI_SIZE = 104;
  const presets = {
   arrow: { x: 266, y: 26, label: '右上典型细长粘连簇' },
   center: { x: 162, y: 146, label: '中部密集多圆盘粘连簇' },
   left: { x: 26, y: 42, label: '左上多盘交汇簇' },
  };
  let roi = { x: presets.arrow.x, y: presets.arrow.y };
  let view = { az: -34, el: 36 };

  const r = mount(section, `<div class="controls">${select('ws-prep-mode', '谷底预处理方法', [['hmin', 'H-minima 测地腐蚀填谷 Rᴱ(−D + h)'], ['close', '灰度闭运算填谷 (−D) ∙ Bᵣ']], 'hmin')}${range('ws-prep-strength', '抑制深度档位（0 = 不预处理）', 0, 5, 1, 3)}${select('ws-roi', '三维观察子区（亦可直接点击左图）', [['arrow', '右上典型过切分圆盘簇'], ['center', '中部密集粘连圆盘簇'], ['left', '左上粘连圆盘簇']], 'arrow')}</div><div class="image-pair">${figure('ws-highres', '二值圆盘分水岭切分结果（455×390）', '青色圆点为谷底局部极小值（打洞出水点），红线为分水岭切分线，金框为右侧三维放大子区。')}${figure('ws-3d-terrain', '金框子区的三维负距离地形图', '蓝色深坑对应圆盘中心谷底，青色圆点与红柱标出每一个局部极小出水口。')}</div><div class="result-strip" id="ws-info"></div>`);

  function paintHighRes(state) {
   const cv = g(r, 'ws-highres');
   cv.width = W; cv.height = H;
   const ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
   const ridge = state.ws.ridge;
   for (let i = 0; i < W * H; i++) {
    if (!bw[i]) {
     img.data[i * 4] = 18; img.data[i * 4 + 1] = 22; img.data[i * 4 + 2] = 22; img.data[i * 4 + 3] = 255;
    } else if (ridge[i]) {
     img.data[i * 4] = 232; img.data[i * 4 + 1] = 44; img.data[i * 4 + 2] = 38; img.data[i * 4 + 3] = 255;
    } else {
     img.data[i * 4] = 245; img.data[i * 4 + 1] = 247; img.data[i * 4 + 2] = 246; img.data[i * 4 + 3] = 255;
    }
   }
   ctx.putImageData(img, 0, 0);
   // Draw cyan dots at regional minima centroids
   ctx.fillStyle = '#00bcd4';
   ctx.strokeStyle = '#0b3942';
   ctx.lineWidth = 1;
   for (const c of state.minRes.centroids) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
   }
   // Draw gold ROI box
   ctx.strokeStyle = '#f5a623';
   ctx.lineWidth = 2.4;
   ctx.strokeRect(roi.x + 1, roi.y + 1, ROI_SIZE - 2, ROI_SIZE - 2);
  }

  function paint3D(state) {
   const step = 2, GW = (ROI_SIZE / step) | 0, GH = (ROI_SIZE / step) | 0;
   const sub = new Float64Array(GW * GH);
   for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
     const sx = Math.min(W - 1, roi.x + x * step), sy = Math.min(H - 1, roi.y + y * step);
     sub[y * GW + x] = state.terrain[sy * W + sx];
    }
   }
   const localMarkers = [];
   for (const c of state.minRes.centroids) {
    if (c.x >= roi.x && c.x < roi.x + ROI_SIZE && c.y >= roi.y && c.y < roi.y + ROI_SIZE) {
     localMarkers.push({ x: (c.x - roi.x) / step, y: (c.y - roi.y) / step, z: c.val });
    }
   }
   render3DSurface(g(r, 'ws-3d-terrain'), sub, GW, GH, {
    markers: localMarkers,
    zMin: -28, zMax: 0, az: view.az, el: view.el, palette: 'basin',
    titleHint: `子区内共 ${localMarkers.length} 个谷底出水口｜按住鼠标拖拽旋转三维盆地`
   });
   return localMarkers.length;
  }

  function update() {
   const mode = value(r, 'ws-prep-mode'), strength = num(r, 'ws-prep-strength');
   const state = getWatershedState(mode, strength);
   paintHighRes(state);
   const nLocal = paint3D(state);
   const totalMin = state.minRes.centroids.length;
   const paramText = strength === 0
    ? '未做谷底预处理（0 档）'
    : mode === 'close'
    ? `灰度闭运算圆盘半径 r = ${strength} 像素`
    : `H-minima 测地抑制深度 h = ${(strength * 0.6).toFixed(1)}`;
   g(r, 'ws-info').textContent = `${paramText}｜全图局部极小值（打洞出水点）共 ${totalMin} 个，金框子区内 ${nLocal} 个。将滑块调回 0 档对比可见：原始负距离谷底因边界像素锯齿存在大量微小浅坑（全图达 153 个出水点），导致同一枚圆盘内部多处同时冒水筑坝而横向切碎；经填谷预处理抹平浅坑后，每枚圆盘底部只剩唯一平滑谷底，分水岭仅在粘连颈部精准切开！`;
   finish(r, [totalMin, nLocal, strength]);
  }

  g(r, 'ws-roi').addEventListener('change', () => {
   const p = presets[value(r, 'ws-roi')];
   if (p) { roi = { x: p.x, y: p.y }; update(); }
  });
  g(r, 'ws-highres').style.cursor = 'pointer';
  g(r, 'ws-highres').onclick = e => {
   const [px, py] = canvasXY(g(r, 'ws-highres'), e);
   roi = {
    x: Math.max(0, Math.min(W - ROI_SIZE, Math.round(px - ROI_SIZE / 2))),
    y: Math.max(0, Math.min(H - ROI_SIZE, Math.round(py - ROI_SIZE / 2)))
   };
   update();
  };
  bindOrbit(g(r, 'ws-3d-terrain'), () => view, v => { view = v; paint3D(getWatershedState(value(r, 'ws-prep-mode'), num(r, 'ws-prep-strength'))); });
  g(r, 'ws-prep-mode').addEventListener('change', update);
  g(r, 'ws-prep-strength').addEventListener('input', () => { ranges(r); update(); });
  update();
 };

 // Separable 1D Gaussian pre-smoothing with replicate border clamping (fast O(W*H*r) for sigma >= 0)
 function gaussianSmooth2D(src, w, h, sigma) {
  if (sigma <= 0.01) return Float64Array.from(src);
  const rad = Math.max(1, Math.ceil(sigma * 3));
  const ker = new Float64Array(2 * rad + 1);
  let sum = 0;
  for (let i = -rad; i <= rad; i++) {
   const wt = Math.exp(-(i * i) / (2 * sigma * sigma));
   ker[i + rad] = wt;
   sum += wt;
  }
  for (let i = 0; i < ker.length; i++) ker[i] /= sum;
  const tmp = new Float64Array(w * h), out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
   const row = y * w;
   for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let k = -rad; k <= rad; k++) {
     const xx = x + k < 0 ? 0 : (x + k >= w ? w - 1 : x + k);
     acc += src[row + xx] * ker[k + rad];
    }
    tmp[row + x] = acc;
   }
  }
  for (let y = 0; y < h; y++) {
   for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let k = -rad; k <= rad; k++) {
     const yy = y + k < 0 ? 0 : (y + k >= h ? h - 1 : y + k);
     acc += tmp[yy * w + x] * ker[k + rad];
    }
    out[y * w + x] = acc;
   }
  }
  return out;
 }

 // 10. 10.2 First-Order Edge Detection 4-Step Pipeline Lab ("first-order-edge-lab")
 initializers['first-order-edge-lab'] = async section => {
  const OP_META = {
   sobel: { name: 'Sobel 算子', lx: '②a 水平梯度幅值 |gₓ|（竖直边缘）', ly: '②b 垂直梯度幅值 |gᵧ|（水平边缘）', lm: '③ 合成梯度模值 M = √(gₓ² + gᵧ²)' },
   prewitt: { name: 'Prewitt 算子', lx: '②a 水平梯度幅值 |gₓ|（竖直边缘）', ly: '②b 垂直梯度幅值 |gᵧ|（水平边缘）', lm: '③ 合成梯度模值 M = √(gₓ² + gᵧ²)' },
   roberts: { name: 'Roberts 交叉算子', lx: '②a +45° 对角梯度幅值 |g₁|', ly: '②b −45° 对角梯度幅值 |g₂|', lm: '③ 合成梯度模值 M = √(g₁² + g₂²)' },
   hv: { name: '水平/垂直简单差分', lx: '②a 水平差分幅值 |gₓ|（竖直边缘）', ly: '②b 垂直差分幅值 |gᵧ|（水平边缘）', lm: '③ 合成梯度模值 M = √(gₓ² + gᵧ²)' },
  };

  const r = mount(section,
   `<div class="controls">` +
   select('foe-src', '测试图像', [
    ['C10-1-046-00', '屋顶与砖墙建筑图（斜屋脊与瓦片纹理）'],
    ['building', '古典穹顶与廊柱建筑图'],
    ['C10-2-064-00', '摄影师与三脚架图像']
   ], 'C10-1-046-00') +
   select('foe-op', '离散梯度算子', [
    ['sobel', 'Sobel 算子（3×3 中心加权，默认）'],
    ['prewitt', 'Prewitt 算子（3×3 等权平滑差分）'],
    ['roberts', 'Roberts 交叉算子（2×2 对角差分）'],
    ['hv', '水平/垂直简单差分（1×2 与 2×1）']
   ], 'sobel') +
   range('foe-sigma', '① 高斯平滑尺度 σ（像素，0 为不平滑）', 0, 3.0, 0.25, 0) +
   range('foe-th', '④ 二值化阈值比例 τ（占最大梯度 %）', 4, 55, 1, 20) +
   `</div>` +
   `<div class="image-triple">${figure('foe-raw', '输入灰度原图 f(x, y)')}${figure('foe-smooth', '① 平滑滤波图像 f_s = G_σ * f', ' ')}${figure('foe-gx', '②a 水平梯度幅值 |gₓ|（竖直边缘）')}</div>` +
   `<div class="image-triple" style="margin-top:8px">${figure('foe-gy', '②b 垂直梯度幅值 |gᵧ|（水平边缘）')}${figure('foe-mag', '③ 合成梯度模值 M = √(gₓ² + gᵧ²)')}${figure('foe-bin', '④ 阈值二值化边缘（M ≥ T）', ' ')}</div>` +
   `<div class="result-strip" id="foe-info"></div>`
  );

  let curKey = '', curIm = null, serial = 0;

  function computeOp(S, w, h, kind) {
   const N = w * h;
   const ax = new Float64Array(N), ay = new Float64Array(N), mag = new Float64Array(N);
   const at = (x, y) => S[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
   let maxM = 0;
   for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
     let gx = 0, gy = 0;
     if (kind === 'hv') {
      gx = at(x + 1, y) - at(x, y);
      gy = at(x, y + 1) - at(x, y);
     } else if (kind === 'roberts') {
      gx = at(x + 1, y + 1) - at(x, y);
      gy = at(x, y + 1) - at(x + 1, y);
     } else if (kind === 'prewitt') {
      gx = (at(x + 1, y - 1) + at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + at(x - 1, y) + at(x - 1, y + 1));
      gy = (at(x - 1, y + 1) + at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + at(x, y - 1) + at(x + 1, y - 1));
     } else {
      gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
     }
     const idx = y * w + x;
     const abx = Math.abs(gx), aby = Math.abs(gy), m = Math.hypot(gx, gy);
     ax[idx] = abx; ay[idx] = aby; mag[idx] = m;
     if (m > maxM) maxM = m;
    }
   }
   return { ax, ay, mag, maxM: maxM || 1 };
  }

  async function update() {
   const run = ++serial;
   const srcKey = value(r, 'foe-src');
   if (srcKey !== curKey || !curIm) {
    const loaded = await imageData(srcKey, 340);
    if (run !== serial) return;
    curKey = srcKey;
    curIm = loaded;
   }
   const { w, h, gray } = curIm, N = w * h;
   const opKey = value(r, 'foe-op') || 'sobel';
   const meta = OP_META[opKey] || OP_META.sobel;
   const sigma = num(r, 'foe-sigma'), tau = num(r, 'foe-th');
   const S = gaussianSmooth2D(gray, w, h, sigma);

   paint(g(r, 'foe-raw'), gray, w, h);
   paint(g(r, 'foe-smooth'), S, w, h);

   const setTitle = (id, txt) => {
    const strong = g(r, id)?.closest('figure')?.querySelector('strong');
    if (strong) strong.textContent = txt;
   };
   setTitle('foe-gx', meta.lx);
   setTitle('foe-gy', meta.ly);
   setTitle('foe-mag', meta.lm);

   const smoothCap = g(r, 'foe-smooth').closest('figure')?.querySelector('figcaption');
   if (smoothCap) {
    smoothCap.textContent = sigma <= 0.01
     ? 'σ = 0（未做平滑，保留细密瓦片与砖缝）'
     : `σ = ${sigma.toFixed(2)}（核尺寸 ${2 * Math.ceil(sigma * 3) + 1}×${2 * Math.ceil(sigma * 3) + 1}）`;
   }

   const res = computeOp(S, w, h, opKey);
   const inv = 255 / res.maxM;
   const T = (tau / 100) * res.maxM;
   const vGx = new Float64Array(N), vGy = new Float64Array(N), vMag = new Float64Array(N), vBin = new Float64Array(N);
   let edgeCnt = 0;
   for (let i = 0; i < N; i++) {
    vGx[i] = Math.min(255, res.ax[i] * inv);
    vGy[i] = Math.min(255, res.ay[i] * inv);
    vMag[i] = Math.min(255, res.mag[i] * inv);
    if (res.mag[i] >= T) { vBin[i] = 255; edgeCnt++; }
   }
   paint(g(r, 'foe-gx'), vGx, w, h);
   paint(g(r, 'foe-gy'), vGy, w, h);
   paint(g(r, 'foe-mag'), vMag, w, h);
   paint(g(r, 'foe-bin'), vBin, w, h);

   const pct = (100 * edgeCnt / N).toFixed(1);
   const binCap = g(r, 'foe-bin').closest('figure')?.querySelector('figcaption');
   if (binCap) binCap.textContent = `T = ${T.toFixed(1)}（${tau}% · M_max）｜ 边缘占比 ${pct}%`;

   g(r, 'foe-info').textContent =
    `当前算子：${meta.name} ｜ 高斯平滑 σ = ${sigma.toFixed(2)}，二值化阈值比例 τ = ${tau}%（边缘像素占比 ${pct}%）。` +
    `调大 σ（如 1.25~2.0）并配合适当阈值比例 τ，即可压制屋顶瓦片与砖墙细缝、干净提炼建筑主体轮廓；同时可以看到单阈值二值边缘在强轮廓处仍呈多像素粗带，这正是下文 Canny 引入非极大值抑制的原因。`;
   finish(r, vBin);
  }

  onControls(r, update);
  await update();
 };

 // 11. 10.2 Fixed-Default Canny Dual-Threshold Hysteresis Expansion Lab ("canny-lab")
 initializers['canny-lab'] = async section => {
  const SIGMA = 1.25, LOW = 0.10, HIGH = 0.28;
  const scale = a => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return Float64Array.from(a, v => 255 * v / (m || 1)); };
  const r = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('canny-src', '测试图像', [
    ['C10-1-046-00', '屋顶与砖墙建筑图'],
    ['C10-1-061-00', '人物与猫灰度图像（课件同图）'],
    ['building', '古典穹顶与廊柱建筑图'],
    ['C10-2-064-00', '摄影师与三脚架图像']
   ], 'C10-1-046-00') +
   `<button id="canny-play" type="button" class="primary">▶ 播放扩展过程</button>` +
   `<button id="canny-step" type="button">单步扩展</button>` +
   `<button id="canny-init-btn" type="button">初始红绿分界</button>` +
   `<button id="canny-final-btn" type="button">扩展结束结果</button>` +
   `</div>` +
   `<div class="image-pair">${figure('canny-in', '① 输入灰度原图')}${figure('canny-mag', '② 平滑后的 Sobel 梯度幅值')}</div>` +
   `<div class="image-pair" style="margin-top:10px">${figure('canny-thin', '③ 非极大值抑制（NMS）单像素细化脊线')}${figure('canny-out', '④ 双阈值滞后连接（红：强边缘及已纳入的弱边缘｜绿：未被纳入的弱响应）', ' ')}</div>` +
   `<div class="result-strip" id="canny-info"></div>`
  );

  const playBtn = g(r, 'canny-play'), outCv = g(r, 'canny-out');
  const outCap = outCv.closest('figure')?.querySelector('figcaption');

  let curKey = '', curIm = null, serial = 0;
  let stateArr = null, waveDist = null, maxWave = 0;
  let strongCount = 0, totalWeakCount = 0, rescuedCount = 0, rejectedWeak = 0;
  let thLow = 0, thHigh = 0;
  // viewStep: 0 = initial pure Red/Green split; 1..maxWave = BFS expansion wave (maxWave = finished expansion, unreached weak remain Green!)
  let viewStep = 0, animTimer = null;

  function stopAnim() {
   if (animTimer) { clearTimeout(animTimer); animTimer = null; }
   playBtn.textContent = '▶ 播放扩展过程';
  }

  function computeHysteresisWaves(thin, w, h, tL, tH) {
   const n = w * h;
   stateArr = new Uint8Array(n); // 0: <tL, 1: [tL, tH), 2: >=tH
   waveDist = new Int32Array(n).fill(1e9);
   const q = new Int32Array(n);
   let head = 0, tail = 0;
   strongCount = 0; totalWeakCount = 0;

   for (let i = 0; i < n; i++) {
    const v = thin[i];
    if (v >= tH) {
     stateArr[i] = 2;
     waveDist[i] = 0;
     q[tail++] = i;
     strongCount++;
    } else if (v >= tL) {
     stateArr[i] = 1;
     totalWeakCount++;
    }
   }

   maxWave = 0;
   rescuedCount = 0;
   while (head < tail) {
    const idx = q[head++], d = waveDist[idx];
    const x = idx % w, y = (idx / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
     const ny = y + dy;
     if (ny < 0 || ny >= h) continue;
     for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      if (nx < 0 || nx >= w) continue;
      const ni = ny * w + nx;
      if (stateArr[ni] === 1 && waveDist[ni] > d + 1) {
       waveDist[ni] = d + 1;
       if (d + 1 > maxWave) maxWave = d + 1;
       rescuedCount++;
       q[tail++] = ni;
      }
     }
    }
   }
   rejectedWeak = totalWeakCount - rescuedCount;
  }

  function renderPanel4() {
   if (!curIm || !stateArr) return;
   const n = curIm.w * curIm.h, edgeRgb = new Uint8ClampedArray(n * 4);
   const isDone = viewStep >= maxWave;
   let promotedSoFar = 0, remainingGreen = 0;

   for (let i = 0; i < n; i++) {
    edgeRgb[i * 4 + 3] = 255;
    const st = stateArr[i];
    if (st === 2) {
     edgeRgb[i * 4] = 242; edgeRgb[i * 4 + 1] = 62; edgeRgb[i * 4 + 2] = 54;
    } else if (st === 1) {
     if (waveDist[i] <= viewStep) {
      edgeRgb[i * 4] = 242; edgeRgb[i * 4 + 1] = 62; edgeRgb[i * 4 + 2] = 54;
      promotedSoFar++;
     } else {
      // Un-incorporated weak lines remain visible in Green even when expansion finishes
      edgeRgb[i * 4] = 46; edgeRgb[i * 4 + 1] = 218; edgeRgb[i * 4 + 2] = 98;
      remainingGreen++;
     }
    }
   }
   paint(outCv, edgeRgb, curIm.w, curIm.h, null, true);

   if (outCap) {
    if (viewStep === 0) {
     outCap.textContent = `初始双阈值划分（第 0 步）：红 = 强边缘 ${strongCount} 像素（≥ T_H），绿 = 全部待定弱边缘 ${totalWeakCount} 像素（[T_L, T_H)）`;
    } else if (!isDone) {
     outCap.textContent = `扩展第 ${viewStep} / ${maxWave} 轮：已有 ${promotedSoFar} 个连通绿像素并入红色，当前剩余绿色像素 ${remainingGreen} 个`;
    } else {
     outCap.textContent = `扩展结束：红色有效边缘共 ${strongCount + rescuedCount} 像素（强边缘 ${strongCount} + 已并入弱边缘 ${rescuedCount}）｜ 绿色未被纳入的孤立弱响应 ${rejectedWeak} 像素`;
    }
   }

   g(r, 'canny-info').textContent =
    `默认参数（σ = ${SIGMA}，T_L = 0.10·M_max = ${fmt(thLow, 1)}，T_H = 0.28·M_max = ${fmt(thHigh, 1)}）｜ ` +
    (isDone
     ? `扩展结束：共 ${rescuedCount} 个与强边缘连通的弱边缘像素已并入红色范畴（最终保留红色边缘），其余 ${rejectedWeak} 个互不连通的绿色线条未被纳入（最终将被舍弃）。点击“▶ 播放扩展过程”可重播从初始红绿分界逐层并入的过程。`
     : `正在扩展（第 ${viewStep}/${maxWave} 轮）：已把 ${promotedSoFar} 个与红色相邻连通的绿色像素并入红色范畴。`);
   finish(r, [strongCount, rescuedCount, rejectedWeak]);
  }

  async function update() {
   stopAnim();
   const run = ++serial;
   const srcKey = value(r, 'canny-src');
   if (srcKey !== curKey || !curIm) {
    const loaded = await imageData(srcKey, 240);
    if (run !== serial) return;
    curKey = srcKey;
    curIm = loaded;
   }
   const res = X.canny(curIm.gray, curIm.w, curIm.h, SIGMA, LOW, HIGH);
   thLow = LOW * res.maximum;
   thHigh = HIGH * res.maximum;

   computeHysteresisWaves(res.thin, curIm.w, curIm.h, thLow, thHigh);
   paint(g(r, 'canny-in'), curIm.gray, curIm.w, curIm.h);
   paint(g(r, 'canny-mag'), scale(res.mag), curIm.w, curIm.h);
   paint(g(r, 'canny-thin'), scale(res.thin), curIm.w, curIm.h);

   // Directly show finished expansion state (Red = strong + incorporated weak; Green = un-incorporated weak)
   viewStep = maxWave;
   renderPanel4();
  }

  playBtn.addEventListener('click', () => {
   if (animTimer) { stopAnim(); return; }
   viewStep = 0;
   renderPanel4();
   if (maxWave <= 0) return;
   playBtn.textContent = '⏸ 暂停扩展';
   const stride = Math.max(1, Math.ceil(maxWave / 38));

   function tick() {
    viewStep = Math.min(maxWave, viewStep + stride);
    renderPanel4();
    if (viewStep < maxWave) {
     animTimer = setTimeout(tick, 65);
    } else {
     stopAnim();
    }
   }
   animTimer = setTimeout(tick, 420);
  });

  g(r, 'canny-step').addEventListener('click', () => {
   stopAnim();
   if (viewStep >= maxWave) viewStep = 0;
   else viewStep = Math.min(maxWave, viewStep + 1);
   renderPanel4();
  });

  g(r, 'canny-init-btn').addEventListener('click', () => {
   stopAnim();
   viewStep = 0;
   renderPanel4();
  });

  g(r, 'canny-final-btn').addEventListener('click', () => {
   stopAnim();
   viewStep = maxWave;
   renderPanel4();
  });

  onControls(r, update);
  await update();
 };

 // ==================== 9.3 击中—击不中变换（HMT）滑动窗口逐格匹配与全图自动扫描实验 ====================
 initializers['hmt-sliding-lab'] = async section => {
  const W = 108, H = 34, R_HALF = 4, WIN = 9;
  const MIN_R = R_HALF, MAX_R = H - 1 - R_HALF, MIN_C = R_HALF, MAX_C = W - 1 - R_HALF;
  const SCAN_COLS = MAX_C - MIN_C + 1, SCAN_ROWS = MAX_R - MIN_R + 1, TOTAL_STEPS = SCAN_COLS * SCAN_ROWS;

  function parseGlyph(rows) {
   const gh = rows.length, gw = rows[0].length, out = new Uint8Array(gh * gw);
   for (let r = 0; r < gh; r++) {
    for (let c = 0; c < gw; c++) out[r * gw + c] = rows[r][c] === '#' ? 1 : 0;
   }
   return { w: gw, h: gh, a: out };
  }
  function cloneGlyph(gl, muts) {
   const cp = { w: gl.w, h: gl.h, a: Uint8Array.from(gl.a) };
   for (const [r, c, v] of muts) cp.a[r * cp.w + c] = v;
   return cp;
  }

  const O_EXACT = parseGlyph([
   '.......', '.......', '.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.', '.......', '.......'
  ]);
  const O_VAR1 = cloneGlyph(O_EXACT, [[3, 4, 1]]);
  const O_VAR2 = cloneGlyph(O_EXACT, [[5, 6, 0]]);
  const O_VAR3 = cloneGlyph(O_EXACT, [[2, 0, 1]]);
  const O_VAR4 = cloneGlyph(O_EXACT, [[7, 2, 1], [7, 6, 0]]);
  const GLYPHS = {
   m: parseGlyph(['.........','.........','##.##.##.','#########','##..#..##','##..#..##','##..#..##','##..#..##','##..#..##','.........','.........']),
   n: parseGlyph(['.......','.......','##.###.','#######','##...##','##...##','##...##','##...##','##...##','.......','.......']),
   c: parseGlyph(['.......','.......','.#####.','##...##','##.....','##.....','##.....','##...##','.#####.','.......','.......']),
   r: parseGlyph(['......','......','##.##.','######','##....','##....','##....','##....','##....','......','......']),
   p: parseGlyph(['.......','.......','######.','##...##','##...##','##...##','##...##','##...##','######.','##.....','##.....']),
   d: parseGlyph(['.....##','.....##','.######','##...##','##...##','##...##','##...##','##...##','.######','.......','.......']),
   e: parseGlyph(['.......','.......','.#####.','##...##','##...##','#######','##.....','##...##','.#####.','.......','.......']),
   t: parseGlyph(['.....','..##.','#####','..##.','..##.','..##.','..##.','..##.','...##','.....','.....']),
   l: parseGlyph(['....','.##.','.##.','.##.','.##.','.##.','.##.','.##.','..##','....','....'])
  };

  // Build 108x34 binary image: "moon  crop" / "code  tool" + large solid 5-pointed star ★
  const img = new Uint8Array(W * H);
  const oCenters = [];
  function placeWord(y0, xStart, seq) {
   let x = xStart;
   for (const item of seq) {
    if (item === ' ') { x += 9; continue; }
    const gl = typeof item === 'string' ? GLYPHS[item] : item.g;
    for (let gr = 0; gr < gl.h; gr++) {
     for (let gc = 0; gc < gl.w; gc++) {
      if (gl.a[gr * gl.w + gc] && y0 + gr < H && x + gc < W) img[(y0 + gr) * W + (x + gc)] = 1;
     }
    }
    if (typeof item !== 'string') oCenters.push({ r: y0 + 5, c: x + 3, label: item.label, exact: item.exact });
    x += gl.w + 2;
   }
  }
  placeWord(3, 4, ['m', { g: O_EXACT, label: '标准 o₁', exact: true }, { g: O_VAR1, label: '微差 o₂', exact: false }, 'n', ' ', 'c', 'r', { g: O_VAR2, label: '微差 o₃', exact: false }, 'p']);
  placeWord(19, 4, ['c', { g: O_EXACT, label: '标准 o₄', exact: true }, 'd', 'e', ' ', 't', { g: O_VAR3, label: '微差 o₅', exact: false }, { g: O_VAR4, label: '微差 o₆', exact: false }, 'l']);

  // Rasterize solid 5-pointed star centered at (cx=92.5, cy=16.5)
  const starVerts = [];
  for (let k = 0; k < 10; k++) {
   const ang = -Math.PI / 2 + k * Math.PI / 5, rad = (k % 2 === 0) ? 13.6 : 6.0;
   starVerts.push([92.5 + rad * Math.cos(ang), 16.5 + rad * Math.sin(ang)]);
  }
  function pointInPoly(px, py, poly) {
   let inside = false;
   for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
   }
   return inside;
  }
  for (let r = 0; r < H; r++) {
   for (let c = 0; c < W; c++) {
    if (pointInPoly(c, r, starVerts)) img[r * W + c] = 1;
   }
  }

  // Build 9x9 templates: 1 = foreground B1, 0 = background B2, -1 = don't-care (unconstrained)
  const strictGrid = new Int8Array(81); // default 0 (background B2)
  for (let r = 0; r < 7; r++) {
   for (let c = 0; c < 7; c++) strictGrid[(r + 1) * 9 + (c + 1)] = O_EXACT.a[(r + 2) * 7 + c];
  }
  const fgOnlyGrid = new Int8Array(81).fill(-1);
  const bgOnlyGrid = new Int8Array(81).fill(-1);
  for (let i = 0; i < 81; i++) {
   if (strictGrid[i] === 1) fgOnlyGrid[i] = 1;
   else bgOnlyGrid[i] = 0;
  }
  const optRows = [
   '000000000',
   '0..111..0',
   '0.1.0.1.0',
   '0.1.0.1.0',
   '0.10001.0',
   '0.1.0.1.0',
   '0.1.0.1.0',
   '0..111..0',
   '000000000'
  ];
  const optGrid = new Int8Array(81);
  for (let r = 0; r < 9; r++) {
   for (let c = 0; c < 9; c++) {
    const ch = optRows[r][c];
    optGrid[r * 9 + c] = ch === '1' ? 1 : (ch === '0' ? 0 : -1);
   }
  }
  const TEMPLATES = { fg: fgOnlyGrid, bg: bgOnlyGrid, strict: strictGrid, opt: optGrid };

  function precomputeHits(tpl) {
   const hits = new Uint8Array(W * H);
   let count = 0;
   for (let r = MIN_R; r <= MAX_R; r++) {
    for (let c = MIN_C; c <= MAX_C; c++) {
     let ok = true;
     for (let dr = -R_HALF; dr <= R_HALF && ok; dr++) {
      for (let dc = -R_HALF; dc <= R_HALF; dc++) {
       const req = tpl[(dr + R_HALF) * 9 + (dc + R_HALF)];
       if (req >= 0 && img[(r + dr) * W + (c + dc)] !== req) { ok = false; break; }
      }
     }
     if (ok) { hits[r * W + c] = 1; count++; }
    }
   }
   return { hits, count };
  }
  const HIT_CACHE = {
   fg: precomputeHits(fgOnlyGrid),
   bg: precomputeHits(bgOnlyGrid),
   strict: precomputeHits(strictGrid),
   opt: precomputeHits(optGrid)
  };

  function rcToStep(r, c) {
   return (C.clamp(r, MIN_R, MAX_R) - MIN_R) * SCAN_COLS + (C.clamp(c, MIN_C, MAX_C) - MIN_C);
  }
  function stepToRc(step) {
   const s = ((step % TOTAL_STEPS) + TOTAL_STEPS) % TOTAL_STEPS;
   return { r: MIN_R + Math.floor(s / SCAN_COLS), c: MIN_C + (s % SCAN_COLS) };
  }

  const LANDMARKS = [
   { key: 'o1', label: '标准 o₁', r: oCenters[0].r, c: oCenters[0].c },
   { key: 'o2', label: '微差 o₂ (内角多1格)', r: oCenters[1].r, c: oCenters[1].c },
   { key: 'p',  label: '干扰字母 p', r: 8, c: 71 },
   { key: 'd',  label: '干扰字母 d', r: 24, c: 25 },
   { key: 'sp', label: '词间空白', r: 8, c: 42 },
   { key: 'st', label: '实心五角星 ★ 内部', r: 16, c: 92 }
  ];

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:8px;align-items:flex-end">` +
   select('hmt-mode', '匹配策略与结构元', [
    ['fg', '① 仅考虑前景 B₁：A ⊖ B₁（无背景约束）'],
    ['bg', '② 仅考虑背景 B₂：Aᶜ ⊖ B₂（无前景约束）'],
    ['strict', '③ 前景 + 背景同时匹配：(A ⊖ B₁) ∩ (Aᶜ ⊖ B₂)（严格互补无忽略元）'],
    ['opt', '④ 引入忽略元（×）优化后的三值结构元（容忍 1 像素字形微差）']
   ], 'strict') +
   select('hmt-speed', '自动扫描速度', [
    ['slow', '慢速（逐格观察滑动）'],
    ['mid', '中速（逐行流畅推进）'],
    ['fast', '快速（约 1.5 秒扫完全图）']
   ], 'mid') +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="hmt-prev" type="button" title="向左后退 1 个滑动位置">◀ 上一步</button>` +
   `<button id="hmt-next" type="button" title="向右前进 1 个滑动位置">下一步 ▶</button>` +
   `<button id="hmt-play" type="button" class="primary">▶ 自动扫描全图</button>` +
   `<button id="hmt-all" type="button">立即扫完全图</button>` +
   `<button id="hmt-reset" type="button">从头重扫</button>` +
   `</div></div>` +
   `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 8px;font-size:12.5px;color:#465a52">` +
   `<span>快捷跳至典型位置：</span>` +
   LANDMARKS.map((lm, i) => `<button type="button" data-lm="${i}" style="padding:2px 8px;font-size:12px;border-radius:999px;border:1px solid #c5d4cc;background:#f5faf7;color:#1c3b35;cursor:pointer">${lm.label}</button>`).join('') +
   `</div>` +
   figure('hmt-scene', '二值图像滑动扫描视窗（点击或拖动任意位置可移动结构元窗口）',
    '半透明翡翠绿 ■ = 结构元前景 B₁（要求底下为白 1）；半透明天蓝 ■ = 结构元背景 B₂（要求底下为黑 0）；红叉 × = 当前位置不满足模板要求的冲突像素；金色圆点 ● = 已检出的命中中心。') +
   `<div class="image-pair" style="margin-top:10px">` +
   figure('hmt-se-view', '当前结构元 SE (9×9 模板定义)', '翡翠绿为前景核 B₁（1），天蓝色为背景核 B₂（0），灰格 × 为不作限制的忽略元，中心圆点为原点。') +
   figure('hmt-zoom-view', '当前滑动窗口 (9×9 放大逐格核对)', '底层黑白为图像像素，上层叠有半透明绿/蓝结构元；✓ 表示该格满足要求，红框 × 表示冲突。') +
   `</div>` +
   `<div class="result-strip" id="hmt-info"></div>`
  );

  const CELL = 8, PAD = 10;
  const sceneCv = g(root, 'hmt-scene');
  sceneCv.width = W * CELL + PAD * 2;
  sceneCv.height = H * CELL + PAD * 2;
  sceneCv.style.cursor = 'crosshair';
  sceneCv.style.touchAction = 'none';

  const ZCELL = 24, ZPAD = 12;
  const seCv = g(root, 'hmt-se-view'), zoomCv = g(root, 'hmt-zoom-view');
  seCv.width = zoomCv.width = WIN * ZCELL + ZPAD * 2;
  seCv.height = zoomCv.height = WIN * ZCELL + ZPAD * 2;

  let pos = { r: oCenters[0].r, c: oCenters[0].c };
  let scannedStep = TOTAL_STEPS - 1; // Initially show full-image scan hits while window rests on o₁
  let scanning = false, rafId = 0, lastTs = 0, stepAccum = 0;

  function stopScan() {
   scanning = false;
   if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
   g(root, 'hmt-play').textContent = (scannedStep < TOTAL_STEPS - 1 && scannedStep > 0) ? '▶ 继续自动扫描' : '▶ 自动扫描全图';
  }

  function drawSEPanel(tpl) {
   const ctx = seCv.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, seCv.width, seCv.height);
   for (let r = 0; r < WIN; r++) {
    for (let c = 0; c < WIN; c++) {
     const req = tpl[r * WIN + c], x = ZPAD + c * ZCELL, y = ZPAD + r * ZCELL;
     if (req === 1) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.72)';
     } else if (req === 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.62)';
     } else {
      ctx.fillStyle = '#e5ebe8';
     }
     ctx.fillRect(x, y, ZCELL, ZCELL);
     ctx.strokeStyle = '#7e9188';
     ctx.lineWidth = 0.9;
     ctx.strokeRect(x + 0.5, y + 0.5, ZCELL - 1, ZCELL - 1);
     ctx.textAlign = 'center';
     ctx.textBaseline = 'middle';
     if (req === 1) {
      ctx.fillStyle = '#072e18';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText('1', x + ZCELL / 2, y + ZCELL / 2 + 0.5);
     } else if (req === 0) {
      ctx.fillStyle = '#082f49';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText('0', x + ZCELL / 2, y + ZCELL / 2 + 0.5);
     } else {
      ctx.fillStyle = '#64756d';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.fillText('×', x + ZCELL / 2, y + ZCELL / 2 + 0.5);
     }
    }
   }
   // Origin ring at center (4,4)
   const ox = ZPAD + 4.5 * ZCELL, oy = ZPAD + 4.5 * ZCELL;
   ctx.strokeStyle = '#d9480f';
   ctx.lineWidth = 2.2;
   ctx.strokeRect(ZPAD + 4 * ZCELL + 1.5, ZPAD + 4 * ZCELL + 1.5, ZCELL - 3, ZCELL - 3);
   ctx.beginPath();
   ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
   ctx.fillStyle = '#d9480f';
   ctx.fill();
  }

  function render() {
   const mode = value(root, 'hmt-mode');
   const tpl = TEMPLATES[mode], cache = HIT_CACHE[mode];
   drawSEPanel(tpl);

   // Evaluate current window (pos.r, pos.c)
   let fgReq = 0, fgOk = 0, bgReq = 0, bgOk = 0;
   const zctx = zoomCv.getContext('2d');
   zctx.fillStyle = '#fbfcfa';
   zctx.fillRect(0, 0, zoomCv.width, zoomCv.height);

   const sctx = sceneCv.getContext('2d');
   sctx.fillStyle = '#0f1615';
   sctx.fillRect(0, 0, sceneCv.width, sceneCv.height);

   // 1. Draw base 108x34 binary image + faint scanned progress tint when mid-scan
   const isPartialScan = scannedStep < TOTAL_STEPS - 1;
   for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
     const px = PAD + c * CELL, py = PAD + r * CELL;
     const v = img[r * W + c];
     sctx.fillStyle = v ? '#f2f6f4' : '#141d1b';
     sctx.fillRect(px, py, CELL, CELL);
     if (isPartialScan && r >= MIN_R && r <= MAX_R && c >= MIN_C && c <= MAX_C) {
      const st = (r - MIN_R) * SCAN_COLS + (c - MIN_C);
      if (st <= scannedStep && !v) {
       sctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
       sctx.fillRect(px, py, CELL, CELL);
      }
     }
     sctx.strokeStyle = v ? 'rgba(140,160,152,0.32)' : 'rgba(65,84,78,0.32)';
     sctx.lineWidth = 0.6;
     sctx.strokeRect(px + 0.3, py + 0.3, CELL - 0.6, CELL - 0.6);
    }
   }

   // 2. Draw discovered hit markers up to scannedStep
   let shownHits = 0;
   for (let st = 0; st <= scannedStep; st++) {
    const mr = MIN_R + Math.floor(st / SCAN_COLS), mc = MIN_C + (st % SCAN_COLS);
    if (cache.hits[mr * W + mc]) {
     shownHits++;
     const cx = PAD + (mc + 0.5) * CELL, cy = PAD + (mr + 0.5) * CELL;
     if (mode === 'bg') {
      // bg-only produces hundreds of background hits; render crisp compact amber dots so scene stays legible
      sctx.fillStyle = 'rgba(250, 204, 21, 0.82)';
      sctx.beginPath();
      sctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      sctx.fill();
     } else {
      sctx.fillStyle = '#facc15';
      sctx.strokeStyle = '#b45309';
      sctx.lineWidth = 1.2;
      sctx.beginPath();
      sctx.arc(cx, cy, 3.3, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
     }
    }
   }

   // 3. Draw semi-transparent SE foreground (B1 = emerald green) & background (B2 = sky blue) right on sliding window + zoomed panel!
   for (let dr = -R_HALF; dr <= R_HALF; dr++) {
    for (let dc = -R_HALF; dc <= R_HALF; dc++) {
     const rr = pos.r + dr, cc = pos.c + dc;
     const req = tpl[(dr + R_HALF) * WIN + (dc + R_HALF)];
     const val = (rr >= 0 && rr < H && cc >= 0 && cc < W) ? img[rr * W + cc] : 0;
     const sx = PAD + cc * CELL, sy = PAD + rr * CELL;
     const zx = ZPAD + (dc + R_HALF) * ZCELL, zy = ZPAD + (dr + R_HALF) * ZCELL;

     // Base pixel in zoomed panel
     zctx.fillStyle = val ? '#f4f7f5' : '#141d1b';
     zctx.fillRect(zx, zy, ZCELL, ZCELL);

     let conflict = false;
     if (req === 1) {
      fgReq++;
      if (val === 1) fgOk++; else conflict = true;
      // Semi-transparent emerald green for SE Foreground B1
      sctx.fillStyle = 'rgba(34, 197, 94, 0.54)';
      sctx.fillRect(sx, sy, CELL, CELL);
      zctx.fillStyle = 'rgba(34, 197, 94, 0.50)';
      zctx.fillRect(zx, zy, ZCELL, ZCELL);
     } else if (req === 0) {
      bgReq++;
      if (val === 0) bgOk++; else conflict = true;
      // Semi-transparent sky blue for SE Background B2 (clearly visible over both black 0 and white 1!)
      sctx.fillStyle = 'rgba(56, 189, 248, 0.46)';
      sctx.fillRect(sx, sy, CELL, CELL);
      zctx.fillStyle = 'rgba(56, 189, 248, 0.44)';
      zctx.fillRect(zx, zy, ZCELL, ZCELL);
     }

     zctx.strokeStyle = '#6f827a';
     zctx.lineWidth = 0.85;
     zctx.strokeRect(zx + 0.5, zy + 0.5, ZCELL - 1, ZCELL - 1);

     if (conflict) {
      // Crisp red conflict outline + cross on both main canvas and zoomed grid
      sctx.strokeStyle = '#ff4d4f';
      sctx.lineWidth = 1.2;
      sctx.strokeRect(sx + 0.6, sy + 0.6, CELL - 1.2, CELL - 1.2);
      sctx.beginPath();
      sctx.moveTo(sx + 1.6, sy + 1.6); sctx.lineTo(sx + CELL - 1.6, sy + CELL - 1.6);
      sctx.moveTo(sx + CELL - 1.6, sy + 1.6); sctx.lineTo(sx + 1.6, sy + CELL - 1.6);
      sctx.stroke();

      zctx.strokeStyle = '#ef4444';
      zctx.lineWidth = 2.0;
      zctx.strokeRect(zx + 1.2, zy + 1.2, ZCELL - 2.4, ZCELL - 2.4);
      zctx.fillStyle = '#dc2626';
      zctx.font = 'bold 13px Segoe UI, sans-serif';
      zctx.textAlign = 'center'; zctx.textBaseline = 'middle';
      zctx.fillText('×', zx + ZCELL / 2, zy + ZCELL / 2 + 0.5);
     } else if (req >= 0) {
      zctx.fillStyle = val ? '#064e3b' : '#bae6fd';
      zctx.font = 'bold 11px Segoe UI, sans-serif';
      zctx.textAlign = 'center'; zctx.textBaseline = 'middle';
      zctx.fillText('✓', zx + ZCELL / 2, zy + ZCELL / 2 + 0.5);
     } else {
      zctx.fillStyle = val ? 'rgba(60,72,68,0.55)' : 'rgba(180,195,188,0.45)';
      zctx.font = '10px Segoe UI, sans-serif';
      zctx.textAlign = 'center'; zctx.textBaseline = 'middle';
      zctx.fillText('·', zx + ZCELL / 2, zy + ZCELL / 2);
     }
    }
   }

   const isHit = (fgOk === fgReq) && (bgOk === bgReq);
   // Outer 9x9 sliding window frame on main canvas
   const wx = PAD + (pos.c - R_HALF) * CELL, wy = PAD + (pos.r - R_HALF) * CELL;
   sctx.strokeStyle = isHit ? '#22c55e' : '#f59e0b';
   sctx.lineWidth = isHit ? 2.4 : 1.8;
   sctx.strokeRect(wx - 0.5, wy - 0.5, WIN * CELL + 1, WIN * CELL + 1);

   // Center origin marker on sliding window & zoomed window
   const scx = PAD + (pos.c + 0.5) * CELL, scy = PAD + (pos.r + 0.5) * CELL;
   sctx.fillStyle = isHit ? '#22c55e' : '#ffffff';
   sctx.strokeStyle = isHit ? '#052e16' : '#d9480f';
   sctx.lineWidth = 1.6;
   sctx.beginPath();
   sctx.arc(scx, scy, 2.8, 0, Math.PI * 2);
   sctx.fill(); sctx.stroke();

   zctx.strokeStyle = isHit ? '#16a34a' : '#d9480f';
   zctx.lineWidth = 2.2;
   zctx.strokeRect(ZPAD + 4 * ZCELL + 1.5, ZPAD + 4 * ZCELL + 1.5, ZCELL - 3, ZCELL - 3);

   const fgText = fgReq > 0 ? `前景 B₁ 满足 ${fgOk}/${fgReq} 格` : '前景 B₁ 未设约束';
   const bgText = bgReq > 0 ? `背景 B₂ 满足 ${bgOk}/${bgReq} 格` : '背景 B₂ 未设约束';
   const scanPct = Math.round(((scannedStep + 1) / TOTAL_STEPS) * 100);
   g(root, 'hmt-info').textContent =
    `当前窗口中心 (行 ${pos.r}, 列 ${pos.c})｜${fgText}，${bgText} → 当前位置判定：${isHit ? '1（完全匹配，击中 ●！）' : '0（存在红叉冲突，未击中）'}。` +
    `全图扫描进度：${scannedStep + 1}/${TOTAL_STEPS}（${scanPct}%），已检出命中点：${shownHits} 处（该策略全图共 ${cache.count} 处命中，图中真实目标字母 o 共 6 个）。`;
   finish(root, [pos.r, pos.c, Number(isHit), shownHits, cache.count]);
  }

  function stepAnimation(ts) {
   if (!scanning) return;
   if (!lastTs) lastTs = ts;
   const dt = Math.min(80, ts - lastTs);
   lastTs = ts;
   const spd = value(root, 'hmt-speed');
   // Steps per second: slow = 18 steps/s, mid = 220 steps/s, fast = 1800 steps/s
   const rate = spd === 'slow' ? 18 : (spd === 'mid' ? 240 : 1800);
   stepAccum += (dt / 1000) * rate;
   const adv = Math.floor(stepAccum);
   if (adv >= 1) {
    stepAccum -= adv;
    const nextStep = Math.min(TOTAL_STEPS - 1, scannedStep + adv);
    scannedStep = nextStep;
    pos = stepToRc(scannedStep);
    render();
    if (scannedStep >= TOTAL_STEPS - 1) {
     stopScan();
     return;
    }
   }
   rafId = requestAnimationFrame(stepAnimation);
  }

  function moveByPointer(ev) {
   const rect = sceneCv.getBoundingClientRect();
   if (!rect.width || !rect.height) return;
   const x = (ev.clientX - rect.left) * (sceneCv.width / rect.width);
   const y = (ev.clientY - rect.top) * (sceneCv.height / rect.height);
   const c = C.clamp(Math.floor((x - PAD) / CELL), MIN_C, MAX_C);
   const r = C.clamp(Math.floor((y - PAD) / CELL), MIN_R, MAX_R);
   stopScan();
   pos = { r, c };
   if (scannedStep < TOTAL_STEPS - 1) scannedStep = Math.max(scannedStep, rcToStep(r, c));
   render();
  }

  let dragging = false;
  sceneCv.addEventListener('pointerdown', ev => {
   dragging = true;
   if (sceneCv.setPointerCapture) sceneCv.setPointerCapture(ev.pointerId);
   moveByPointer(ev);
  });
  sceneCv.addEventListener('pointermove', ev => { if (dragging) moveByPointer(ev); });
  sceneCv.addEventListener('pointerup', () => { dragging = false; });
  sceneCv.addEventListener('pointercancel', () => { dragging = false; });

  g(root, 'hmt-prev').addEventListener('click', () => {
   stopScan();
   const cur = rcToStep(pos.r, pos.c);
   pos = stepToRc(cur - 1);
   render();
  });
  g(root, 'hmt-next').addEventListener('click', () => {
   stopScan();
   const cur = rcToStep(pos.r, pos.c) + 1;
   if (cur < TOTAL_STEPS) {
    pos = stepToRc(cur);
    if (scannedStep < cur) scannedStep = cur;
   } else {
    pos = stepToRc(0);
   }
   render();
  });
  g(root, 'hmt-play').addEventListener('click', () => {
   if (scanning) { stopScan(); render(); return; }
   if (scannedStep >= TOTAL_STEPS - 1) {
    scannedStep = 0;
    pos = stepToRc(0);
   }
   scanning = true;
   lastTs = 0;
   stepAccum = 0;
   g(root, 'hmt-play').textContent = '⏸ 暂停扫描';
   render();
   rafId = requestAnimationFrame(stepAnimation);
  });
  g(root, 'hmt-all').addEventListener('click', () => {
   stopScan();
   scannedStep = TOTAL_STEPS - 1;
   render();
  });
  g(root, 'hmt-reset').addEventListener('click', () => {
   stopScan();
   scannedStep = 0;
   pos = stepToRc(0);
   render();
  });

  root.querySelectorAll('[data-lm]').forEach(btn => {
   btn.addEventListener('click', () => {
    stopScan();
    const lm = LANDMARKS[Number(btn.dataset.lm)];
    pos = { r: lm.r, c: lm.c };
    render();
   });
  });

  onControls(root, () => { render(); });
  render();
 };

 // ==================== 9.6 全自动孔洞填充：四周边框测地漫灌与取补集动态演示（借鉴 PPT Slides 116-118） ====================
 initializers['geodesic-hole-fill-lab'] = async section => {
  const W = 196, H = 98;

  function buildScene(kind) {
   const I = new Uint8Array(W * H);
   const fillEllipse = (cx, cy, rx, ry, val) => {
    const x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(W - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(H - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y++) {
     const dy = (y - cy) / ry;
     for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      if (dx * dx + dy * dy <= 1.0) I[y * W + x] = val;
     }
    }
   };

   if (kind === 'ppt') {
    // Exact 6 shapes matching PPT Slide 118 (including tilted open-ended corridor & border-cut right arch!)
    const fillRotRing = (cx, cy, rxOut, ryOut, rxIn, ryIn, deg) => {
     const rad = deg * Math.PI / 180, ct = Math.cos(rad), st = Math.sin(rad);
     for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
       const dx = x - cx, dy = y - cy;
       const u = dx * ct + dy * st, v = -dx * st + dy * ct;
       const dOut = (u * u) / (rxOut * rxOut) + (v * v) / (ryOut * ryOut);
       if (dOut <= 1.0) {
        const dIn = rxIn > 0 ? (u * u) / (rxIn * rxIn) + (v * v) / (ryIn * ryIn) : 2.0;
        I[y * W + x] = dIn > 1.0 ? 1 : 0;
       }
      }
     }
    };
    // 1. Left horizontal single-hole ring
    fillEllipse(24, 54, 15, 11.5, 1);
    fillEllipse(24, 54, 6.8, 4.4, 0);
    // 2. Tilted single-hole ring
    fillRotRing(63, 52, 12.5, 22, 5.2, 13.5, 18);
    // 3. Tall tilted ring crossing BOTH top and bottom borders (both white walls AND inner corridor touch y=0 and y=H-1!)
    fillRotRing(104, 49, 11.5, 78, 4.4, 63, 21);
    // 4. Top-right nested object (outer white -> ring hole -> white inner island -> inner pinhole)
    fillEllipse(142, 24, 14, 14, 1);
    fillEllipse(142, 20, 7.6, 6.6, 0);
    fillEllipse(142, 20, 5.0, 4.2, 1);
    fillEllipse(142, 20, 2.2, 1.9, 0);
    // 5. Bottom-right-center two-hole object
    fillRotRing(135, 74, 12, 15, 0, 0, -24);
    fillEllipse(131, 66, 3.3, 2.8, 0);
    fillEllipse(139, 81, 3.3, 2.8, 0);
    // 6. Far bottom-right tilted ring cut open by bottom & right borders!
    fillRotRing(175, 78, 19, 31, 11.5, 22, 18);
   } else {
    // Scene B: Multi-hole coins & border-touching partial coins (PPT Slide 115)
    const coins = [
     [24, 24, 17, [[22, 23, 5.5]]],
     [66, 20, 13, [[66, 20, 4]]],
     [114, 18, 15, [[112, 18, 4.8]]],
     [168, 26, 16, [[165, 25, 4.5], [173, 30, 2.5]]],
     [0, 52, 14, []],
     [46, 62, 19, [[42, 57, 5], [51, 67, 4.2]]],
     [94, 52, 21, [[94, 52, 7.5]]],
     [140, 62, 16, [[140, 62, 5.2]]],
     [192, 68, 15, [[193, 68, 6]]], // border-open cavity on right border!
     [108, 95, 16, [[108, 96, 6.5]]] // border-open cavity on bottom border!
    ];
    for (const [cx, cy, r, holes] of coins) {
     fillEllipse(cx, cy, r, r, 1);
     for (const [hx, hy, hr] of holes) fillEllipse(hx, hy, hr, hr, 0);
    }
   }
   return I;
  }

  // Exact 4-connected BFS geodesic distance map inside mask I^c from marker F
  function computeFlood(I, sourceMode) {
   const dist = new Int32Array(W * H).fill(-1);
   const q = new Int32Array(W * H);
   let head = 0, tail = 0;

   const pushSeed = (x, y) => {
    const idx = y * W + x;
    if (I[idx] === 0 && dist[idx] === -1) {
     dist[idx] = 0;
     q[tail++] = idx;
    }
   };

   for (let x = 0; x < W; x++) { pushSeed(x, 0); pushSeed(x, H - 1); }
   for (let y = 1; y < H - 1; y++) { pushSeed(0, y); pushSeed(W - 1, y); }

   let maxStep = 0;
   const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
   while (head < tail) {
    const idx = q[head++], d = dist[idx];
    if (d > maxStep) maxStep = d;
    const x = idx % W, y = (idx - x) / W;
    for (const [dx, dy] of dirs) {
     const nx = x + dx, ny = y + dy;
     if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
      const nIdx = ny * W + nx;
      if (I[nIdx] === 0 && dist[nIdx] === -1) {
       dist[nIdx] = d + 1;
       q[tail++] = nIdx;
      }
     }
    }
   }
   return { dist, maxStep, totalReached: tail };
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('ghf-scene', '测试场景', [
    ['ppt', '综合拓扑场景（单孔、双孔、上下贯通分隔环、嵌套岛洞与底边开口半环）'],
    ['coins', '多孔硬币二值掩膜（含单孔、双孔与边界截断残环）']
   ], 'ppt') +
   range('ghf-step', '测地膨胀轮数 k', 0, 100, 1, 100) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="ghf-play" type="button" class="primary">▶ 播放漫灌动画</button>` +
   `<button id="ghf-end" type="button">直达收敛终态</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('ghf-flood', '① 补集围栏内的测地膨胀漫灌 D_{Iᶜ}^{(k)}(F)', '白色为原前景墙壁 I；红色墨水从四条外边框背景种子 F 出发沿 4-连通黑色区域向内蔓延，蔓延不到的即为封闭孔洞。') +
   figure('ghf-comp', '② 取补集输出 [D_{Iᶜ}^{(k)}(F)]ᶜ（收敛时即为填孔结果 H）', '红色可达外部背景取反后变为纯黑背景 0；所有未被红水触及的封闭内孔（暖金色标示新填部分）自动并入前景！') +
   `</div>` +
   `<div class="result-strip" id="ghf-info"></div>`
  );

  const SCALE = 2;
  const cvFlood = g(root, 'ghf-flood'), cvComp = g(root, 'ghf-comp');
  cvFlood.width = cvComp.width = W * SCALE;
  cvFlood.height = cvComp.height = H * SCALE;

  let curSceneKey = '', curI = null, curFlood = null;
  let playing = false, rafId = 0, lastTs = 0, stepFloat = 0;

  function ensureData() {
   const sk = value(root, 'ghf-scene');
   if (sk !== curSceneKey || !curI) {
    curSceneKey = sk;
    curI = buildScene(sk);
    curFlood = computeFlood(curI, 'border4');
    const slider = g(root, 'ghf-step');
    slider.max = String(curFlood.maxStep);
    slider.value = String(curFlood.maxStep);
    stepFloat = curFlood.maxStep;
    ranges(root);
   }
  }

  function paintScaled(cv, rgbBuf) {
   const ctx = cv.getContext('2d'), im = ctx.createImageData(W * SCALE, H * SCALE), d = im.data;
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     const si = (y * W + x) * 3;
     const r = rgbBuf[si], gg = rgbBuf[si + 1], b = rgbBuf[si + 2];
     for (let dy = 0; dy < SCALE; dy++) {
      for (let dx = 0; dx < SCALE; dx++) {
       const di = ((y * SCALE + dy) * (W * SCALE) + (x * SCALE + dx)) * 4;
       d[di] = r; d[di + 1] = gg; d[di + 2] = b; d[di + 3] = 255;
      }
     }
    }
   }
   ctx.putImageData(im, 0, 0);
  }

  function render() {
   ensureData();
   const k = C.clamp(num(root, 'ghf-step'), 0, curFlood.maxStep);
   const converged = k >= curFlood.maxStep;
   const bufL = new Uint8Array(W * H * 3), bufR = new Uint8Array(W * H * 3);
   let reachedNow = 0, unreachedBg = 0;

   for (let i = 0; i < W * H; i++) {
    const o = i * 3;
    if (curI[i] === 1) {
     // Original foreground wall: crisp white on both panels
     bufL[o] = 244; bufL[o + 1] = 247; bufL[o + 2] = 245;
     bufR[o] = 244; bufR[o + 1] = 247; bufR[o + 2] = 245;
    } else {
     const d = curFlood.dist[i];
     if (d >= 0 && d <= k) {
      reachedNow++;
      // Reached by red water! Bright coral wavefront on leading 2 steps, deep crimson behind
      if (!converged && d >= k - 2) {
       bufL[o] = 255; bufL[o + 1] = 128; bufL[o + 2] = 112;
      } else {
       bufL[o] = 220; bufL[o + 1] = 32; bufL[o + 2] = 38;
      }
      // Complement of reached external water -> pure black background 0!
      bufR[o] = 18; bufR[o + 1] = 24; bufR[o + 2] = 23;
     } else {
      unreachedBg++;
      // Dry background / enclosed hole on left panel -> pure black 0
      bufL[o] = 18; bufL[o + 1] = 24; bufL[o + 2] = 23;
      if (converged) {
       // Converged! Dry pixels are filled holes -> bright warm gold-white so user sees filled holes & solid mask!
       bufR[o] = 252; bufR[o + 1] = 216; bufR[o + 2] = 108;
      } else {
       // Mid-propagation: not yet reached external background shown in muted slate so student knows propagation isn't done
       bufR[o] = 118; bufR[o + 1] = 132; bufR[o + 2] = 126;
      }
     }
    }
   }

   paintScaled(cvFlood, bufL);
   paintScaled(cvComp, bufR);

   const srcNote = converged
    ? `【漫灌已收敛（k = ${k} 步）】红水已漫满左、右两室全部可达外部背景（包括上下敞口的斜缝与底边开口半环），所有封闭内孔（共 ${unreachedBg} 像素，右图暖金色）滴水未进，取补集后一次性全部自动填平！`
    : `【测地膨胀传播中：第 k = ${k} / ${curFlood.maxStep} 步】红色水流正从四条外边框沿黑色区域 Iᶜ 向内蔓延（已覆盖外部背景 ${reachedNow} 像素），尚未收敛前右图灰区仍含未到达的外部背景。`;

   g(root, 'ghf-info').textContent = srcNote;
   finish(root, [k, reachedNow, unreachedBg, Number(converged)]);
  }

  function stopAnim() {
   playing = false;
   if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
   g(root, 'ghf-play').textContent = '▶ 播放漫灌动画';
  }

  function animTick(ts) {
   if (!playing) return;
   if (!lastTs) lastTs = ts;
   const dt = Math.min(80, ts - lastTs);
   lastTs = ts;
   stepFloat += dt * 0.042; // ~42 geodesic dilation steps per second -> ~2.5s smooth flood!
   const nextK = Math.min(curFlood.maxStep, Math.floor(stepFloat));
   g(root, 'ghf-step').value = String(nextK);
   ranges(root);
   render();
   if (nextK >= curFlood.maxStep) {
    stopAnim();
    return;
   }
   rafId = requestAnimationFrame(animTick);
  }

  g(root, 'ghf-play').addEventListener('click', () => {
   ensureData();
   if (playing) { stopAnim(); return; }
   if (num(root, 'ghf-step') >= curFlood.maxStep) {
    stepFloat = 0;
    g(root, 'ghf-step').value = '0';
    ranges(root);
   } else {
    stepFloat = num(root, 'ghf-step');
   }
   playing = true;
   lastTs = 0;
   g(root, 'ghf-play').textContent = '⏸ 暂停动画';
   render();
   rafId = requestAnimationFrame(animTick);
  });

  g(root, 'ghf-end').addEventListener('click', () => {
   stopAnim();
   ensureData();
   g(root, 'ghf-step').value = String(curFlood.maxStep);
   ranges(root);
   render();
  });

  onControls(root, ev => {
   const tid = (ev && ev.target && ev.target.id) || '';
   if (tid.endsWith('ghf-step')) {
    stopAnim();
   } else if (tid.endsWith('ghf-scene')) {
    stopAnim();
    curSceneKey = ''; // trigger rebuild & auto-set maxStep
   }
   render();
  });
  render();
 };

 // ==================== 9.5 形态学四向迭代凸包与外接边界框限制实验（借鉴 PPT Slides 91-96） ====================
 initializers['convex-hull-lab'] = async section => {
  const GW = 13, GH = 14, CELL = 20, PAD = 12;
  // Exact 4 directional 3x3 HMT templates B^1..B^4 (1 = foreground, 0 = background at center, -1 = don't-care ×)
  const B_TPLS = [
   { name: 'B¹（左三格为 1 → 向右填凹）', g: [1, -1, -1, 1, 0, -1, 1, -1, -1], col: '#0d9488' },
   { name: 'B²（上三格为 1 → 向下填凹）', g: [1, 1, 1, -1, 0, -1, -1, -1, -1], col: '#d97706' },
   { name: 'B³（右三格为 1 → 向左填凹）', g: [-1, -1, 1, -1, 0, 1, -1, -1, 1], col: '#2563eb' },
   { name: 'B⁴（下三格为 1 → 向上填凹）', g: [-1, -1, -1, -1, 0, -1, 1, 1, 1], col: '#9333ea' }
  ];

  function buildPreset(kind) {
   const A = new Uint8Array(GW * GH);
   const set = (r, cols) => { for (const c of cols) A[(r + 1) * GW + (c + 1)] = 1; };
   if (kind === 'ppt') {
    // Exact 26-cell shape A from Gonzalez Fig. 9.21 / PPT Slides 92-96 (shifted +1,+1 inside expanded 13x14 grid!)
    set(1, [3, 4, 5]);
    set(2, [2, 3, 4, 5, 6]);
    set(3, [2, 3, 4, 5]);
    set(4, [4, 5, 7]);
    set(5, [4, 5, 7]);
    set(6, [4, 5, 6]);
    set(7, [6]);
    set(8, [6]);
    set(9, [5, 6]);
    set(10, [5]);
   } else {
    // C-shaped deep bay
    set(2, [3, 4, 5, 6, 7]);
    set(3, [2, 3, 7, 8]);
    set(4, [2, 3]);
    set(5, [2, 3]);
    set(6, [2, 3]);
    set(7, [2, 3]);
    set(8, [2, 3, 7, 8]);
    set(9, [3, 4, 5, 6, 7]);
   }
   return A;
  }

  let A = buildPreset('ppt');

  function runDirectionSteps(srcA, dirIdx) {
   const tpl = B_TPLS[dirIdx].g;
   const frames = [Uint8Array.from(srcA)];
   let cur = Uint8Array.from(srcA);
   while (true) {
    const next = Uint8Array.from(cur);
    let added = 0;
    for (let r = 0; r < GH; r++) {
     for (let c = 0; c < GW; c++) {
      if (cur[r * GW + c] === 1) continue;
      let hit = true;
      for (let dr = -1; dr <= 1 && hit; dr++) {
       for (let dc = -1; dc <= 1; dc++) {
        const req = tpl[(dr + 1) * 3 + (dc + 1)];
        if (req < 0) continue;
        const rr = r + dr, cc = c + dc;
        const val = (rr >= 0 && rr < GH && cc >= 0 && cc < GW) ? cur[rr * GW + cc] : 0;
        if (val !== req) { hit = false; break; }
       }
      }
      if (hit) { next[r * GW + c] = 1; added++; }
     }
    }
    if (!added) break;
    frames.push(next);
    cur = next;
   }
   return frames;
  }

  function computeEuclideanHull(srcA) {
   const pts = [];
   for (let r = 0; r < GH; r++) {
    for (let c = 0; c < GW; c++) {
     if (srcA[r * GW + c]) pts.push([c + 0.5, r + 0.5]);
    }
   }
   if (pts.length <= 2) return pts;
   pts.sort((a, b) => a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]);
   const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
   const lower = [];
   for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
   }
   const upper = [];
   for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
   }
   lower.pop(); upper.pop();
   return lower.concat(upper);
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('ch-preset', '输入图形 A', [
    ['ppt', '课本与 PPT 经典凹陷图形 A（点击左图可增删像素）'],
    ['cbay', '深海湾 C 形图形']
   ], 'ppt') +
   select('ch-dir', '当前观察的方向模板 Bⁱ', [
    ['0', B_TPLS[0].name],
    ['1', B_TPLS[1].name],
    ['2', B_TPLS[2].name],
    ['3', B_TPLS[3].name]
   ], '0') +
   range('ch-step', '当前方向迭代步 k', 0, 6, 1, 6) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="ch-play" type="button" class="primary">▶ 自动演示生长过程</button>` +
   `</div></div>` +
   `<div class="image-triple">` +
   figure('ch-dir-cv', '① 单方向迭代生长 Xₖⁱ = (Xₖ₋₁ⁱ ⊛ Bⁱ) ∪ Xₖ₋₁ⁱ', '蓝灰格为原集合 A，右上角附当前 3×3 结构元 Bⁱ；点击任意格可切换前景/背景。') +
   figure('ch-raw-cv', '② 四方向收敛并集 C_raw = ⋃ Dⁱ（未裁剪）', '绿/橙/蓝/紫圆点标识各方向补入的像素；虚线框为 A 的最小外接矩形，框外可见 45° 过度生长格。') +
   figure('ch-lim-cv', '③ 外接边界框限制后的凸包 C(A) 与欧氏凸包', '裁去虚线外接框以外的多余像素后，离散凸包与蓝色粗线绘出的欧氏凸多边形高度吻合。') +
   `</div>` +
   `<div class="result-strip" id="ch-info"></div>`
  );

  const cvDir = g(root, 'ch-dir-cv'), cvRaw = g(root, 'ch-raw-cv'), cvLim = g(root, 'ch-lim-cv');
  const CW = GW * CELL + PAD * 2, CH = GH * CELL + PAD * 2;
  cvDir.width = cvRaw.width = cvLim.width = CW;
  cvDir.height = cvRaw.height = cvLim.height = CH;
  cvDir.style.cursor = 'pointer';

  let playing = false, timerId = 0;

  function stopPlay() {
   playing = false;
   if (timerId) { clearInterval(timerId); timerId = 0; }
   g(root, 'ch-play').textContent = '▶ 自动演示生长过程';
  }

  function getBBox(srcA) {
   let rMin = GH, rMax = -1, cMin = GW, cMax = -1;
   for (let r = 0; r < GH; r++) {
    for (let c = 0; c < GW; c++) {
     if (srcA[r * GW + c]) {
      if (r < rMin) rMin = r;
      if (r > rMax) rMax = r;
      if (c < cMin) cMin = c;
      if (c > cMax) cMax = c;
     }
    }
   }
   return rMax < 0 ? null : { rMin, rMax, cMin, cMax };
  }

  function drawGridLines(ctx, bbox) {
   ctx.strokeStyle = '#9aa8a0';
   ctx.lineWidth = 0.85;
   for (let r = 0; r <= GH; r++) {
    const y = PAD + r * CELL + 0.5;
    ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(PAD + GW * CELL, y); ctx.stroke();
   }
   for (let c = 0; c <= GW; c++) {
    const x = PAD + c * CELL + 0.5;
    ctx.beginPath(); ctx.moveTo(x, PAD); ctx.lineTo(x, PAD + GH * CELL); ctx.stroke();
   }
   if (bbox) {
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(
     PAD + bbox.cMin * CELL,
     PAD + bbox.rMin * CELL,
     (bbox.cMax - bbox.cMin + 1) * CELL,
     (bbox.rMax - bbox.rMin + 1) * CELL
    );
    ctx.restore();
   }
  }

  function drawMiniSE(ctx, dirIdx) {
   const tpl = B_TPLS[dirIdx].g, col = B_TPLS[dirIdx].col;
   const ms = 14, ox = CW - PAD - 3 * ms - 4, oy = PAD + 4;
   ctx.fillStyle = 'rgba(255,255,255,0.94)';
   ctx.fillRect(ox - 3, oy - 3, 3 * ms + 6, 3 * ms + 6);
   for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
     const v = tpl[r * 3 + c], x = ox + c * ms, y = oy + r * ms;
     ctx.fillStyle = v === 1 ? '#bed6d0' : '#ffffff';
     ctx.fillRect(x, y, ms, ms);
     ctx.strokeStyle = col;
     ctx.lineWidth = 0.9;
     ctx.strokeRect(x, y, ms, ms);
     if (v === -1) {
      ctx.fillStyle = '#64748b';
      ctx.font = '10px Segoe UI, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('×', x + ms / 2, y + ms / 2 + 0.5);
     }
    }
   }
   ctx.fillStyle = '#182825';
   ctx.beginPath(); ctx.arc(ox + 1.5 * ms, oy + 1.5 * ms, 2.0, 0, Math.PI * 2); ctx.fill();
  }

  function render() {
   const dirIdx = Number(value(root, 'ch-dir')) || 0;
   const allFrames = [0, 1, 2, 3].map(i => runDirectionSteps(A, i));
   const frames = allFrames[dirIdx];
   const maxK = frames.length - 1;
   const slider = g(root, 'ch-step');
   slider.max = String(maxK);
   const k = C.clamp(num(root, 'ch-step'), 0, maxK);
   if (String(k) !== slider.value) { slider.value = String(k); ranges(root); }

   const curX = frames[k], prevX = k > 0 ? frames[k - 1] : A;
   const bbox = getBBox(A);

   // Panel 1: Single direction growth X_k^i
   const ctx1 = cvDir.getContext('2d');
   ctx1.fillStyle = '#ffffff'; ctx1.fillRect(0, 0, CW, CH);
   for (let r = 0; r < GH; r++) {
    for (let c = 0; c < GW; c++) {
     const idx = r * GW + c, x = PAD + c * CELL, y = PAD + r * CELL;
     if (A[idx]) {
      ctx1.fillStyle = '#b9cde0';
      ctx1.fillRect(x, y, CELL, CELL);
     } else if (curX[idx]) {
      const isNew = !prevX[idx];
      ctx1.fillStyle = isNew ? '#fde68a' : '#d6efe8';
      ctx1.fillRect(x, y, CELL, CELL);
      ctx1.fillStyle = B_TPLS[dirIdx].col;
      ctx1.font = 'bold 11px Segoe UI, sans-serif';
      ctx1.textAlign = 'center'; ctx1.textBaseline = 'middle';
      ctx1.fillText(isNew ? '+' : '•', x + CELL / 2, y + CELL / 2);
     }
    }
   }
   drawGridLines(ctx1, null);
   drawMiniSE(ctx1, dirIdx);

   // Panel 2: Union of all 4 converged D^i (untrimmed)
   const ctx2 = cvRaw.getContext('2d');
   ctx2.fillStyle = '#ffffff'; ctx2.fillRect(0, 0, CW, CH);
   let rawCount = 0, overCount = 0;
   for (let r = 0; r < GH; r++) {
    for (let c = 0; c < GW; c++) {
     const idx = r * GW + c, x = PAD + c * CELL, y = PAD + r * CELL;
     const inD = [0, 1, 2, 3].filter(i => allFrames[i][allFrames[i].length - 1][idx] === 1);
     if (!inD.length) continue;
     rawCount++;
     const inBox = bbox && r >= bbox.rMin && r <= bbox.rMax && c >= bbox.cMin && c <= bbox.cMax;
     if (!inBox) overCount++;
     if (A[idx]) {
      ctx2.fillStyle = '#b9cde0';
      ctx2.fillRect(x, y, CELL, CELL);
     } else {
      ctx2.fillStyle = inBox ? '#eef7f4' : '#fee2e2';
      ctx2.fillRect(x, y, CELL, CELL);
      const firstDir = inD[0];
      ctx2.fillStyle = B_TPLS[firstDir].col;
      ctx2.beginPath();
      ctx2.arc(x + CELL / 2, y + CELL / 2, 3.6, 0, Math.PI * 2);
      ctx2.fill();
     }
    }
   }
   drawGridLines(ctx2, bbox);

   // Panel 3: Bounding-box limited C(A) + blue Euclidean convex polygon
   const ctx3 = cvLim.getContext('2d');
   ctx3.fillStyle = '#ffffff'; ctx3.fillRect(0, 0, CW, CH);
   let limCount = 0;
   for (let r = 0; r < GH; r++) {
    for (let c = 0; c < GW; c++) {
     const idx = r * GW + c, x = PAD + c * CELL, y = PAD + r * CELL;
     const inBox = bbox && r >= bbox.rMin && r <= bbox.rMax && c >= bbox.cMin && c <= bbox.cMax;
     if (!inBox) continue;
     const anyD = [0, 1, 2, 3].some(i => allFrames[i][allFrames[i].length - 1][idx] === 1);
     if (!anyD) continue;
     limCount++;
     ctx3.fillStyle = A[idx] ? '#b9cde0' : '#d6efe8';
     ctx3.fillRect(x, y, CELL, CELL);
    }
   }
   drawGridLines(ctx3, bbox);

   const hullPoly = computeEuclideanHull(A);
   if (hullPoly.length >= 3) {
    ctx3.strokeStyle = '#0369a1';
    ctx3.lineWidth = 2.6;
    ctx3.beginPath();
    hullPoly.forEach(([hc, hr], idx) => {
     const px = PAD + hc * CELL, py = PAD + hr * CELL;
     if (idx === 0) ctx3.moveTo(px, py); else ctx3.lineTo(px, py);
    });
    ctx3.closePath();
    ctx3.stroke();
   }

   const origCount = A.reduce((s, v) => s + v, 0);
   const dirTotal = frames[maxK].reduce((s, v) => s + v, 0) - origCount;
   g(root, 'ch-info').textContent =
    `当前方向 ${B_TPLS[dirIdx].name}：第 k = ${k}/${maxK} 步（该方向收敛共补入 ${dirTotal} 格）。` +
    `原集合 A 共 ${origCount} 格；四方向并集 ⋃ Dⁱ 共 ${rawCount} 格（其中超出红色虚线外接框的 45° 过度生长像素有 ${overCount} 格，已在 ② 中以浅红底标出）；经边界框裁剪后的形态学凸包 C(A) 共 ${limCount} 格（凸缺填补 ${limCount - origCount} 格），与 ③ 中蓝色欧氏凸包高度贴合。`;
   finish(root, [dirIdx, k, origCount, rawCount, limCount]);
  }

  cvDir.addEventListener('click', ev => {
   stopPlay();
   const rect = cvDir.getBoundingClientRect();
   const x = (ev.clientX - rect.left) * (CW / rect.width) - PAD;
   const y = (ev.clientY - rect.top) * (CH / rect.height) - PAD;
   const c = Math.floor(x / CELL), r = Math.floor(y / CELL);
   if (c >= 0 && c < GW && r >= 0 && r < GH) {
    A[r * GW + c] ^= 1;
    g(root, 'ch-step').value = '99';
    render();
   }
  });

  g(root, 'ch-play').addEventListener('click', () => {
   if (playing) { stopPlay(); return; }
   playing = true;
   g(root, 'ch-play').textContent = '⏸ 暂停演示';
   let d = 0, st = 0;
   g(root, 'ch-dir').value = '0';
   g(root, 'ch-step').value = '0';
   ranges(root);
   render();
   timerId = setInterval(() => {
    const maxK = runDirectionSteps(A, d).length - 1;
    if (st < maxK) {
     st++;
    } else if (d < 3) {
     d++;
     st = 0;
     g(root, 'ch-dir').value = String(d);
    } else {
     stopPlay();
     return;
    }
    g(root, 'ch-step').value = String(st);
    ranges(root);
    render();
   }, 420);
  });

  onControls(root, ev => {
   const tid = (ev && ev.target && ev.target.id) || '';
   stopPlay();
   if (tid.endsWith('ch-preset')) {
    A = buildPreset(value(root, 'ch-preset'));
    g(root, 'ch-dir').value = '0';
    g(root, 'ch-step').value = '99';
   } else if (tid.endsWith('ch-dir')) {
    g(root, 'ch-step').value = '99';
   }
   render();
  });
  render();
 };

 // ==================== 9.5 “数字图像处理”二值文字的细化、粗化与骨架化三组独立动态实验 ====================
 let _dipTextMorphCache = null;
 async function getDipTextMorphData() {
  if (_dipTextMorphCache) return _dipTextMorphCache;
  const loaded = await imageData('ch9-dip-text-bw', 492);
  const W = loaded.w, H = loaded.h, N = W * H;
  const BW0 = new Uint8Array(N);
  for (let i = 0; i < N; i++) BW0[i] = loaded.gray[i] > 128 ? 1 : 0;

  const SE8 = [
   [0, 0, 0, -1, 1, -1, 1, 1, 1],
   [-1, 0, 0, 1, 1, 0, 1, 1, -1],
   [1, -1, 0, 1, 1, 0, 1, -1, 0],
   [1, 1, -1, 1, 1, 0, -1, 0, 0],
   [1, 1, 1, -1, 1, -1, 0, 0, 0],
   [-1, 1, 1, 0, 1, 1, 0, 0, -1],
   [0, -1, 1, 0, 1, 1, 0, -1, 1],
   [0, 0, -1, 0, 1, 1, -1, 1, 1]
  ].map(arr => {
   const ones = [], zeros = [];
   for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
     const v = arr[r * 3 + c];
     if (v === 1) ones.push([r - 1, c - 1]);
     else if (v === 0) zeros.push([r - 1, c - 1]);
    }
   }
   return { ones, zeros };
  });

  function thinSubStep(buf, se, outPadVal) {
   const hit = new Uint8Array(N);
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     if (!buf[y * W + x]) continue;
     let ok = true;
     for (let i = 0; i < se.ones.length; i++) {
      const ny = y + se.ones[i][0], nx = x + se.ones[i][1];
      const v = (ny < 0 || ny >= H || nx < 0 || nx >= W) ? outPadVal : buf[ny * W + nx];
      if (v !== 1) { ok = false; break; }
     }
     if (!ok) continue;
     for (let i = 0; i < se.zeros.length; i++) {
      const ny = y + se.zeros[i][0], nx = x + se.zeros[i][1];
      const v = (ny < 0 || ny >= H || nx < 0 || nx >= W) ? outPadVal : buf[ny * W + nx];
      if (v !== 0) { ok = false; break; }
     }
     if (ok) hit[y * W + x] = 1;
    }
   }
   let changed = 0;
   for (let i = 0; i < N; i++) {
    if (hit[i]) { buf[i] = 0; changed++; }
   }
   return changed;
  }

  function erode3x3(src) {
   const out = new Uint8Array(N);
   for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
     const idx = y * W + x;
     if (src[idx] && src[idx - 1] && src[idx + 1] &&
         src[idx - W - 1] && src[idx - W] && src[idx - W + 1] &&
         src[idx + W - 1] && src[idx + W] && src[idx + W + 1]) {
      out[idx] = 1;
     }
    }
   }
   return out;
  }

  function dilate3x3(src) {
   const out = new Uint8Array(N);
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     if (!src[y * W + x]) continue;
     const y0 = Math.max(0, y - 1), y1 = Math.min(H - 1, y + 1);
     const x0 = Math.max(0, x - 1), x1 = Math.min(W - 1, x + 1);
     for (let ny = y0; ny <= y1; ny++) {
      for (let nx = x0; nx <= x1; nx++) out[ny * W + nx] = 1;
     }
    }
   }
   return out;
  }

  const thinFrames = [Uint8Array.from(BW0)];
  {
   const cur = Uint8Array.from(BW0);
   for (let iter = 0; iter < 30; iter++) {
    let diff = 0;
    for (let s = 0; s < 8; s++) diff += thinSubStep(cur, SE8[s], 0);
    if (diff === 0) break;
    thinFrames.push(Uint8Array.from(cur));
   }
  }

  const thickFrames = [Uint8Array.from(BW0)];
  {
   const bg = new Uint8Array(N);
   for (let i = 0; i < N; i++) bg[i] = BW0[i] ? 0 : 1;
   for (let iter = 0; iter < 22; iter++) {
    let diff = 0;
    for (let s = 0; s < 8; s++) diff += thinSubStep(bg, SE8[s], 1);
    const fg = new Uint8Array(N);
    for (let i = 0; i < N; i++) fg[i] = bg[i] ? 0 : 1;
    thickFrames.push(fg);
    if (diff === 0) break;
   }
  }

  const skelFrames = [{ core: Uint8Array.from(BW0), acc: new Uint8Array(N), fresh: new Uint8Array(N) }];
  {
   let cur = Uint8Array.from(BW0);
   const acc = new Uint8Array(N);
   while (true) {
    let anyFg = false;
    for (let i = 0; i < N; i++) if (cur[i]) { anyFg = true; break; }
    if (!anyFg) break;
    const ero = erode3x3(cur);
    const opened = dilate3x3(ero);
    const fresh = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
     if (cur[i] && !opened[i]) { fresh[i] = 1; acc[i] = 1; }
    }
    skelFrames.push({ core: ero, acc: Uint8Array.from(acc), fresh });
    cur = ero;
   }
  }

  _dipTextMorphCache = { W, H, N, BW0, thinFrames, thickFrames, skelFrames };
  return _dipTextMorphCache;
 }

 function mountDipTextAnimLab(section, prefix, sliderLabel, maxK, fig1Title, fig1Cap, fig2Title, fig2Cap, intervalMs, renderFn) {
  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   range(`${prefix}-k`, sliderLabel, 0, maxK, 1, maxK) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="${prefix}-prev" type="button">◀ 上一步</button>` +
   `<button id="${prefix}-next" type="button">下一步 ▶</button>` +
   `<button id="${prefix}-play" type="button" class="primary">▶ 连续播放</button>` +
   `<button id="${prefix}-end" type="button">直达终态</button>` +
   `<button id="${prefix}-reset" type="button">回到 k=0</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure(`${prefix}-c0`, fig1Title, fig1Cap) +
   figure(`${prefix}-c1`, fig2Title, fig2Cap) +
   `</div>` +
   `<div class="result-strip" id="${prefix}-info"></div>`
  );
  const cv0 = g(root, `${prefix}-c0`), cv1 = g(root, `${prefix}-c1`), infoEl = g(root, `${prefix}-info`);
  let timerId = 0;
  function stopPlay() {
   if (timerId) { clearInterval(timerId); timerId = 0; }
   g(root, `${prefix}-play`).textContent = '▶ 连续播放';
  }
  function update() {
   const k = C.clamp(num(root, `${prefix}-k`), 0, maxK);
   renderFn(k, cv0, cv1, infoEl);
   root.dataset.ready = 'true';
  }
  function startPlay() {
   stopPlay();
   if (num(root, `${prefix}-k`) >= maxK) {
    g(root, `${prefix}-k`).value = '0';
    ranges(root);
    update();
   }
   g(root, `${prefix}-play`).textContent = '⏸ 暂停';
   timerId = setInterval(() => {
    const cur = num(root, `${prefix}-k`);
    if (cur >= maxK) { stopPlay(); return; }
    g(root, `${prefix}-k`).value = String(cur + 1);
    ranges(root);
    update();
    if (cur + 1 >= maxK) stopPlay();
   }, intervalMs);
  }
  g(root, `${prefix}-prev`).addEventListener('click', () => {
   stopPlay();
   g(root, `${prefix}-k`).value = String(Math.max(0, num(root, `${prefix}-k`) - 1));
   ranges(root); update();
  });
  g(root, `${prefix}-next`).addEventListener('click', () => {
   stopPlay();
   g(root, `${prefix}-k`).value = String(Math.min(maxK, num(root, `${prefix}-k`) + 1));
   ranges(root); update();
  });
  g(root, `${prefix}-end`).addEventListener('click', () => {
   stopPlay();
   g(root, `${prefix}-k`).value = String(maxK);
   ranges(root); update();
  });
  g(root, `${prefix}-reset`).addEventListener('click', () => {
   stopPlay();
   g(root, `${prefix}-k`).value = '0';
   ranges(root); update();
  });
  g(root, `${prefix}-play`).addEventListener('click', () => {
   if (timerId) { stopPlay(); return; }
   startPlay();
  });
  onControls(root, () => { stopPlay(); update(); });
  update();
 }

 initializers['text-thinning-lab'] = async section => {
  const { W, H, N, BW0, thinFrames } = await getDipTextMorphData();
  const maxK = thinFrames.length - 1;
  mountDipTextAnimLab(
   section, 'tthin', '细化迭代轮数 k', maxK,
   '① 输入二值文字图像 A', '备课文字原图“数字图像处理”（白色前景 1，黑色背景 0）。',
   '② 顺序细化演化结果', '每轮依次扫描 B¹～B⁸ 剥除边界（亮粉红为本轮刚剥去的边缘像素），最终收敛为处处连通的单像素笔画中心线。',
   300,
   (k, cv0, cv1, infoEl) => {
    if (cv0.width !== W) {
     cv0.width = W; cv0.height = H;
     const ctx0 = cv0.getContext('2d'), im0 = ctx0.createImageData(W, H), d0 = im0.data;
     for (let i = 0; i < N; i++) {
      const o = i * 4;
      d0[o] = BW0[i] ? 245 : 14; d0[o + 1] = BW0[i] ? 248 : 19; d0[o + 2] = BW0[i] ? 246 : 18; d0[o + 3] = 255;
     }
     ctx0.putImageData(im0, 0, 0);
    }
    cv1.width = W; cv1.height = H;
    const cur = thinFrames[k], prev = k > 0 ? thinFrames[k - 1] : null;
    const ctx1 = cv1.getContext('2d'), im1 = ctx1.createImageData(W, H), d1 = im1.data;
    let remain = 0, strippedNow = 0;
    for (let i = 0; i < N; i++) {
     const o = i * 4;
     if (cur[i]) {
      remain++;
      d1[o] = 246; d1[o + 1] = 250; d1[o + 2] = 248;
     } else if (prev && prev[i]) {
      strippedNow++;
      d1[o] = 255; d1[o + 1] = 92; d1[o + 2] = 147;
     } else if (BW0[i]) {
      d1[o] = 36; d1[o + 1] = 52; d1[o + 2] = 47;
     } else {
      d1[o] = 14; d1[o + 1] = 19; d1[o + 2] = 18;
     }
     d1[o + 3] = 255;
    }
    ctx1.putImageData(im1, 0, 0);
    const lbl = cv1.closest('figure').querySelector('.figure-label');
    if (lbl) lbl.textContent = k >= maxK ? `② 细化结果（第 ${maxK} 轮已收敛）` : `② 细化演化（第 ${k} / ${maxK} 轮）`;
    infoEl.textContent = k === 0
     ? `初始状态 k = 0：粗笔画前景共 ${remain} 个像素；点击“▶ 连续播放”或“下一步 ▶”观察逐层剥边过程。`
     : (k >= maxK
       ? `第 k = ${k} 轮已收敛：本轮剥去 ${strippedNow} 个像素，剩余 ${remain} 个单像素宽前景，6 个汉字的所有笔画拓扑连通性均保持完好。`
       : `第 k = ${k}/${maxK} 轮细化：本轮扫描 B¹～B⁸ 安全剥除边界像素 ${strippedNow} 个（亮粉红处），剩余前景 ${remain} 个。`);
   }
  );
 };

 initializers['text-thickening-lab'] = async section => {
  const { W, H, N, BW0, thickFrames } = await getDipTextMorphData();
  const maxK = thickFrames.length - 1;
  mountDipTextAnimLab(
   section, 'tthick', '对偶粗化轮数 k', maxK,
   '① 输入二值文字图像 A', '备课文字原图“数字图像处理”（白色前景 1，黑色背景 0）。',
   '② 对偶粗化演化结果', '对背景补集 C = Aᶜ 做细化再取反（浅青绿为向外新扩张的前景）：各笔画均匀变粗，并在相邻笔画间的单像素黑丝分界网前自动止步。',
   230,
   (k, cv0, cv1, infoEl) => {
    if (cv0.width !== W) {
     cv0.width = W; cv0.height = H;
     const ctx0 = cv0.getContext('2d'), im0 = ctx0.createImageData(W, H), d0 = im0.data;
     for (let i = 0; i < N; i++) {
      const o = i * 4;
      d0[o] = BW0[i] ? 245 : 14; d0[o + 1] = BW0[i] ? 248 : 19; d0[o + 2] = BW0[i] ? 246 : 18; d0[o + 3] = 255;
     }
     ctx0.putImageData(im0, 0, 0);
    }
    cv1.width = W; cv1.height = H;
    const cur = thickFrames[k];
    const ctx1 = cv1.getContext('2d'), im1 = ctx1.createImageData(W, H), d1 = im1.data;
    let grown = 0;
    for (let i = 0; i < N; i++) {
     const o = i * 4;
     if (BW0[i]) {
      d1[o] = 248; d1[o + 1] = 250; d1[o + 2] = 249;
     } else if (cur[i]) {
      grown++;
      d1[o] = 167; d1[o + 1] = 228; d1[o + 2] = 205;
     } else {
      d1[o] = 14; d1[o + 1] = 19; d1[o + 2] = 18;
     }
     d1[o + 3] = 255;
    }
    ctx1.putImageData(im1, 0, 0);
    const lbl = cv1.closest('figure').querySelector('.figure-label');
    if (lbl) lbl.textContent = `② 对偶粗化结果（第 ${k} / ${maxK} 轮）`;
    infoEl.textContent = k === 0
     ? '初始状态 k = 0：尚未向外粗化；点击“▶ 连续播放”观察对背景细化再取补集的扩张效果。'
     : `第 k = ${k}/${maxK} 轮对偶粗化：已向外新增前景 ${grown} 个像素（浅青绿色），相邻笔画与相邻汉字之间始终隔着背景细化留下的单像素黑色分界网，互不粘连合并。`;
   }
  );
 };

 initializers['text-skeleton-lab'] = async section => {
  const { W, H, N, BW0, skelFrames } = await getDipTextMorphData();
  const maxK = skelFrames.length - 1;
  mountDipTextAnimLab(
   section, 'tskel', '腐蚀与骨架层数 k', maxK,
   '① 残余腐蚀图像 A ⊖ kB', '随层数 k 增大，粗笔画被 3×3 结构元 B 逐层向内腐蚀缩小，直至全部变为空集。',
   '② 已累积提取的形态学骨架 ⋃ Sⱼ(A)', '由 Sⱼ = (A ⊖ jB) − [(A ⊖ jB) ∘ B] 逐层累加（暖黄标示当前层刚析出的脊线），对照第 2 小节细化可见拐角处的 45° 对角分叉与局部离散断点。',
   380,
   (k, cv0, cv1, infoEl) => {
    cv0.width = W; cv0.height = H;
    cv1.width = W; cv1.height = H;
    const st = skelFrames[k];
    const ctx0 = cv0.getContext('2d'), im0 = ctx0.createImageData(W, H), d0 = im0.data;
    const ctx1 = cv1.getContext('2d'), im1 = ctx1.createImageData(W, H), d1 = im1.data;
    let coreCnt = 0, skelCnt = 0, freshCnt = 0;
    for (let i = 0; i < N; i++) {
     const o = i * 4;
     if (st.core[i]) {
      coreCnt++;
      d0[o] = 245; d0[o + 1] = 248; d0[o + 2] = 246;
     } else if (BW0[i]) {
      d0[o] = 36; d0[o + 1] = 52; d0[o + 2] = 47;
     } else {
      d0[o] = 14; d0[o + 1] = 19; d0[o + 2] = 18;
     }
     d0[o + 3] = 255;

     if (k > 0 && st.fresh[i]) {
      freshCnt++; skelCnt++;
      d1[o] = 251; d1[o + 1] = 191; d1[o + 2] = 36;
     } else if (st.acc[i]) {
      skelCnt++;
      d1[o] = 246; d1[o + 1] = 250; d1[o + 2] = 248;
     } else if (BW0[i]) {
      d1[o] = 30; d1[o + 1] = 42; d1[o + 2] = 38;
     } else {
      d1[o] = 14; d1[o + 1] = 19; d1[o + 2] = 18;
     }
     d1[o + 3] = 255;
    }
    ctx0.putImageData(im0, 0, 0);
    ctx1.putImageData(im1, 0, 0);
    const lbl0 = cv0.closest('figure').querySelector('.figure-label');
    const lbl1 = cv1.closest('figure').querySelector('.figure-label');
    if (lbl0) lbl0.textContent = `① 残余腐蚀图像 A ⊖ ${k}B`;
    if (lbl1) lbl1.textContent = k === 0 ? '② 已提取骨架（尚未提取）' : `② 已累积骨架 ⋃_{j=0..${k - 1}} Sⱼ(A)`;
    infoEl.textContent = k === 0
     ? `初始状态 k = 0：左图为原文字 A（共 ${coreCnt} 像素），尚未提取首层骨架 S₀；点击“▶ 连续播放”观察残余核收缩与骨架析出过程。`
     : (coreCnt === 0
       ? `已提取全部 ${maxK} 层骨架（残余腐蚀核已变为空集，总骨架像素 ${skelCnt} 个）：与第 2 小节细化结果对照，可见“图”“理”等直角框拐角处留有最大内切方块的 45° 对角线脊刺及局部断点。`
       : `已完成 j = 0..${k - 1} 层提取：本层新析出骨架像素 ${freshCnt} 个（右图暖黄色），当前残余腐蚀核 A ⊖ ${k}B 尚余 ${coreCnt} 个像素。`);
   }
  );
 };

 // ==================== 9.6.1 测地膨胀与膨胀形态学重建逐步推演（10×10 像素网格） ====================
 initializers['geodesic-dilation-lab'] = async section => {
  const N = 10, CELL = 25, PAD = 12, CW = N * CELL + PAD * 2, CH = N * CELL + PAD * 2;
  const G_MASK = new Uint8Array(N * N);
  const setG = (r, cols) => { for (const c of cols) G_MASK[r * N + c] = 1; };
  // Component 1: exact Gonzalez Fig. 9.25 / PPT Slide 113 mask shape (with internal hole at (6,4))
  setG(2, [2]);
  setG(3, [2, 3]);
  setG(4, [3]);
  setG(5, [3, 4, 5]);
  setG(6, [3, 5]);
  setG(7, [3, 4, 5]);
  // Component 2: unmarked separate island on top-right
  setG(2, [7, 8]);
  setG(3, [7, 8]);

  function defaultF() {
   const f = new Uint8Array(N * N);
   f[2 * N + 2] = 1;
   f[7 * N + 3] = 1;
   f[7 * N + 4] = 1;
   return f;
  }
  let F_SEED = defaultF();

  function dilateOnce(src, conn) {
   const out = new Uint8Array(N * N);
   for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
     if (!src[r * N + c]) continue;
     for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
       if (conn === 4 && Math.abs(dr) + Math.abs(dc) > 1) continue;
       const nr = r + dr, nc = c + dc;
       if (nr >= 0 && nr < N && nc >= 0 && nc < N) out[nr * N + nc] = 1;
      }
     }
    }
   }
   return out;
  }

  function buildSteps(conn) {
   const list = [];
   let cur = Uint8Array.from(F_SEED);
   while (true) {
    const dil = dilateOnce(cur, conn);
    const next = new Uint8Array(N * N);
    let diff = 0;
    for (let i = 0; i < N * N; i++) {
     next[i] = dil[i] & G_MASK[i];
     if (next[i] !== cur[i]) diff++;
    }
    list.push({ prev: cur, dil, cur: next, converged: diff === 0 });
    if (diff === 0 || list.length >= 16) break;
    cur = next;
   }
   return list;
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('gd-conn', '基本结构元 B', [
    ['8', '8-连通（3×3 全 1 方形核）'],
    ['4', '4-连通（3×3 十字核）']
   ], '8') +
   range('gd-k', '测地膨胀阶数 k', 1, 7, 1, 1) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="gd-prev" type="button">◀ 上一步</button>` +
   `<button id="gd-next" type="button">下一步 ▶</button>` +
   `<button id="gd-play" type="button" class="primary">▶ 自动推进至收敛</button>` +
   `<button id="gd-reset" type="button">重置</button>` +
   `</div></div>` +
   `<div class="image-triple">` +
   figure('gd-c1', '① 上一轮集合 D_G^(k−1)(F) 与掩膜 G', '深青格为上一轮标记像素（k=1 时即起始标记 F），青色内框标出掩膜护栏 G（点击护栏内格子可增删起点 F）。') +
   figure('gd-c2', '② 第一小步：普通膨胀 D_G^(k−1)(F) ⊕ B', '暖黄格为本轮向外膨胀出的像素；凡跨出掩膜护栏 G 的越界像素均标为浅粉红 ×。') +
   figure('gd-c3', '③ 第二小步：取交集 D_G^(k)(F) = (⋯ ⊕ B) ∩ G', '所有越出护栏的红 × 像素被交集 ∩ G 拦回剔除，合法新并入像素标 +；不再新增时即收敛为 R_G^D(F)。') +
   `</div>` +
   `<div class="result-strip" id="gd-info"></div>`
  );

  const cv1 = g(root, 'gd-c1'), cv2 = g(root, 'gd-c2'), cv3 = g(root, 'gd-c3');
  for (const cv of [cv1, cv2, cv3]) { cv.width = CW; cv.height = CH; }
  cv1.style.cursor = 'pointer';

  let timerId = 0;
  function stopPlay() {
   if (timerId) { clearInterval(timerId); timerId = 0; }
   g(root, 'gd-play').textContent = '▶ 自动推进至收敛';
  }

  function drawGridAndMask(ctx) {
   ctx.strokeStyle = '#b4c2ba';
   ctx.lineWidth = 0.85;
   for (let i = 0; i <= N; i++) {
    const p = PAD + i * CELL + 0.5;
    ctx.beginPath(); ctx.moveTo(PAD, p); ctx.lineTo(PAD + N * CELL, p); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p, PAD); ctx.lineTo(p, PAD + N * CELL); ctx.stroke();
   }
   for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
     if (!G_MASK[r * N + c]) continue;
     ctx.strokeStyle = '#0f766e';
     ctx.lineWidth = 1.65;
     ctx.strokeRect(PAD + c * CELL + 2, PAD + r * CELL + 2, CELL - 4, CELL - 4);
    }
   }
  }

  function render() {
   const conn = Number(value(root, 'gd-conn')) || 8;
   const steps = buildSteps(conn);
   const maxK = steps.length;
   const slider = g(root, 'gd-k');
   slider.max = String(maxK);
   const k = C.clamp(num(root, 'gd-k'), 1, maxK);
   if (String(k) !== slider.value) { slider.value = String(k); ranges(root); }
   const st = steps[k - 1];

   const lbl1 = cv1.closest('figure').querySelector('.figure-label');
   const lbl2 = cv2.closest('figure').querySelector('.figure-label');
   const lbl3 = cv3.closest('figure').querySelector('.figure-label');
   if (lbl1) lbl1.textContent = k === 1 ? '① 起始标记 F (= D_G^(0)) 与掩膜护栏 G' : `① 上一轮结果 D_G^(${k - 1})(F) 与掩膜 G`;
   if (lbl2) lbl2.textContent = `② 普通膨胀 D_G^(${k - 1})(F) ⊕ B`;
   if (lbl3) lbl3.textContent = st.converged ? `③ 收敛终态 D_G^(${k})(F) = R_G^D(F)` : `③ 取交集 D_G^(${k})(F) = (⋯ ⊕ B) ∩ G`;

   // Panel 1: prev + mask G
   const ctx1 = cv1.getContext('2d');
   ctx1.fillStyle = '#ffffff'; ctx1.fillRect(0, 0, CW, CH);
   for (let i = 0; i < N * N; i++) {
    const r = Math.floor(i / N), c = i % N, x = PAD + c * CELL, y = PAD + r * CELL;
    if (st.prev[i]) {
     ctx1.fillStyle = '#267b70';
     ctx1.fillRect(x, y, CELL, CELL);
    } else if (G_MASK[i]) {
     ctx1.fillStyle = '#eef7f5';
     ctx1.fillRect(x, y, CELL, CELL);
    }
   }
   drawGridAndMask(ctx1);

   // Panel 2: ordinary dilation (prev ⊕ B)
   const ctx2 = cv2.getContext('2d');
   ctx2.fillStyle = '#ffffff'; ctx2.fillRect(0, 0, CW, CH);
   let outClipped = 0, addedValid = 0;
   for (let i = 0; i < N * N; i++) {
    const r = Math.floor(i / N), c = i % N, x = PAD + c * CELL, y = PAD + r * CELL;
    if (st.prev[i]) {
     ctx2.fillStyle = '#267b70';
     ctx2.fillRect(x, y, CELL, CELL);
    } else if (st.dil[i]) {
     if (G_MASK[i]) {
      addedValid++;
      ctx2.fillStyle = '#fde68a';
      ctx2.fillRect(x, y, CELL, CELL);
     } else {
      outClipped++;
      ctx2.fillStyle = '#fee2e2';
      ctx2.fillRect(x, y, CELL, CELL);
      ctx2.fillStyle = '#dc2626';
      ctx2.font = 'bold 13px Segoe UI, sans-serif';
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.fillText('×', x + CELL / 2, y + CELL / 2 + 0.5);
     }
    } else if (G_MASK[i]) {
     ctx2.fillStyle = '#eef7f5';
     ctx2.fillRect(x, y, CELL, CELL);
    }
   }
   drawGridAndMask(ctx2);

   // Panel 3: intersected with G -> D_G^(k)(F)
   const ctx3 = cv3.getContext('2d');
   ctx3.fillStyle = '#ffffff'; ctx3.fillRect(0, 0, CW, CH);
   let curCount = 0;
   for (let i = 0; i < N * N; i++) {
    const r = Math.floor(i / N), c = i % N, x = PAD + c * CELL, y = PAD + r * CELL;
    if (st.cur[i]) {
     curCount++;
     const isNew = !st.prev[i];
     ctx3.fillStyle = isNew ? '#6ee7b7' : '#267b70';
     ctx3.fillRect(x, y, CELL, CELL);
     if (isNew) {
      ctx3.fillStyle = '#064e3b';
      ctx3.font = 'bold 13px Segoe UI, sans-serif';
      ctx3.textAlign = 'center'; ctx3.textBaseline = 'middle';
      ctx3.fillText('+', x + CELL / 2, y + CELL / 2);
     }
    } else if (G_MASK[i]) {
     ctx3.fillStyle = '#eef7f5';
     ctx3.fillRect(x, y, CELL, CELL);
    }
   }
   drawGridAndMask(ctx3);

   g(root, 'gd-info').textContent =
    `第 k = ${k}/${maxK} 步测地膨胀：普通膨胀向外探出 ${addedValid + outClipped} 格，其中 ${outClipped} 格越出掩膜 G 被 ∩ G 拦回（中图红 ×），` +
    (st.converged
     ? `本步新增 0 格，满足 D_G^(${k})(F) = D_G^(${k - 1})(F)，已抵达膨胀形态学重建终态 R_G^D(F)（共保留 ${curCount} 格，未含种子的右上角掩膜块被筛除）！`
     : `掩膜护栏内合法新并入 ${addedValid} 格（右图绿 +），当前集合共 ${curCount} 格。`);
   root.dataset.ready = 'true';
  }

  cv1.addEventListener('click', ev => {
   stopPlay();
   const rect = cv1.getBoundingClientRect();
   const c = Math.floor(((ev.clientX - rect.left) * (CW / rect.width) - PAD) / CELL);
   const r = Math.floor(((ev.clientY - rect.top) * (CH / rect.height) - PAD) / CELL);
   if (c >= 0 && c < N && r >= 0 && r < N && G_MASK[r * N + c]) {
    const idx = r * N + c;
    const nextVal = F_SEED[idx] ? 0 : 1;
    const sumNow = F_SEED.reduce((s, v) => s + v, 0);
    if (nextVal === 0 && sumNow <= 1) return; // keep at least 1 seed pixel in F
    F_SEED[idx] = nextVal;
    g(root, 'gd-k').value = '1';
    ranges(root);
    render();
   }
  });

  g(root, 'gd-prev').addEventListener('click', () => {
   stopPlay();
   g(root, 'gd-k').value = String(Math.max(1, num(root, 'gd-k') - 1));
   ranges(root); render();
  });
  g(root, 'gd-next').addEventListener('click', () => {
   stopPlay();
   const maxK = Number(g(root, 'gd-k').max) || 1;
   g(root, 'gd-k').value = String(Math.min(maxK, num(root, 'gd-k') + 1));
   ranges(root); render();
  });
  g(root, 'gd-reset').addEventListener('click', () => {
   stopPlay();
   F_SEED = defaultF();
   g(root, 'gd-k').value = '1';
   ranges(root); render();
  });
  g(root, 'gd-play').addEventListener('click', () => {
   if (timerId) { stopPlay(); return; }
   const maxK = Number(g(root, 'gd-k').max) || 1;
   if (num(root, 'gd-k') >= maxK) { g(root, 'gd-k').value = '1'; ranges(root); render(); }
   g(root, 'gd-play').textContent = '⏸ 暂停推进';
   timerId = setInterval(() => {
    const curK = num(root, 'gd-k'), mK = Number(g(root, 'gd-k').max) || 1;
    if (curK >= mK) { stopPlay(); return; }
    g(root, 'gd-k').value = String(curK + 1);
    ranges(root); render();
    if (curK + 1 >= mK) stopPlay();
   }, 650);
  });

  onControls(root, ev => {
   stopPlay();
   if (ev && ev.target && ev.target.id && ev.target.id.endsWith('gd-conn')) {
    g(root, 'gd-k').value = '1';
    ranges(root);
   }
   render();
  });
  render();
 };

 // ==================== 9.6.2 测地腐蚀与腐蚀形态学重建逐步推演（10×10 像素网格） ====================
 initializers['geodesic-erosion-lab'] = async section => {
  const N = 10, CELL = 25, PAD = 12, CW = N * CELL + PAD * 2, CH = N * CELL + PAD * 2;
  // Protected floor Mask G (includes a 2x3 core + a 1-pixel thin arm at row 5 cols 4..5 that ordinary erosion would destroy!)
  const G_CORE = new Uint8Array(N * N);
  const setMask = (buf, r, cols) => { for (const c of cols) buf[r * N + c] = 1; };
  setMask(G_CORE, 3, [2, 3]);
  setMask(G_CORE, 4, [2, 3]);
  setMask(G_CORE, 5, [2, 3, 4, 5]);

  function defaultBloatedF() {
   const f = new Uint8Array(N * N);
   // Bloated region wrapping G_CORE (F ⊇ G)
   for (let r = 1; r <= 7; r++) {
    for (let c = 1; c <= 6; c++) f[r * N + c] = 1;
   }
   // Extra spurious 3x3 foreground block on the right containing NO protected G_CORE pixels
   for (let r = 2; r <= 4; r++) {
    for (let c = 7; c <= 9; c++) f[r * N + c] = 1;
   }
   // Note col 6 & 7 touch if c=6 and c=7 both 1; keep a 1-col gap so right noise block is independent: make left c=1..5 + (5,5) wrapped!
   f.fill(0);
   for (let r = 1; r <= 7; r++) for (let c = 1; c <= 5; c++) f[r * N + c] = 1;
   setMask(f, 4, [6]); setMask(f, 5, [6]); setMask(f, 6, [6]);
   // Independent 3x3 spurious block at top-right r=1..3, c=7..9
   for (let r = 1; r <= 3; r++) for (let c = 7; c <= 9; c++) f[r * N + c] = 1;
   for (let i = 0; i < N * N; i++) if (G_CORE[i]) f[i] = 1;
   return f;
  }
  let F_INIT = defaultBloatedF();

  function erodeOnce(src, conn) {
   const out = new Uint8Array(N * N);
   for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
     if (!src[r * N + c]) continue;
     let ok = 1;
     for (let dr = -1; dr <= 1 && ok; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
       if (conn === 4 && Math.abs(dr) + Math.abs(dc) > 1) continue;
       const nr = r + dr, nc = c + dc;
       if (nr < 0 || nr >= N || nc < 0 || nc >= N || !src[nr * N + nc]) { ok = 0; break; }
      }
     }
     out[r * N + c] = ok;
    }
   }
   return out;
  }

  function buildSteps(conn) {
   const list = [];
   let cur = Uint8Array.from(F_INIT);
   while (true) {
    const ero = erodeOnce(cur, conn);
    const next = new Uint8Array(N * N);
    let diff = 0;
    for (let i = 0; i < N * N; i++) {
     next[i] = ero[i] | G_CORE[i];
     if (next[i] !== cur[i]) diff++;
    }
    list.push({ prev: cur, ero, cur: next, converged: diff === 0 });
    if (diff === 0 || list.length >= 16) break;
    cur = next;
   }
   return list;
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('ge-conn', '基本结构元 B', [
    ['4', '4-连通（3×3 十字核）'],
    ['8', '8-连通（3×3 全 1 方形核）']
   ], '4') +
   range('ge-k', '测地腐蚀阶数 k', 1, 5, 1, 1) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="ge-prev" type="button">◀ 上一步</button>` +
   `<button id="ge-next" type="button">下一步 ▶</button>` +
   `<button id="ge-play" type="button" class="primary">▶ 自动推进至收敛</button>` +
   `<button id="ge-reset" type="button">重置</button>` +
   `</div></div>` +
   `<div class="image-triple">` +
   figure('ge-c1', '① 上一轮集合 E_G^(k−1)(F) 与保底核 G', '蓝青格为当前集合像素（满足 F ⊇ G），琥珀橙粗内框标出绝不允许被削穿的保底掩膜 G（点击橙框外格子可增删 F）。') +
   figure('ge-c2', '② 第一小步：普通腐蚀 E_G^(k−1)(F) ⊖ B', '灰淡 − 为本轮被剥去的外圈像素；亮粉红 ! 标出被普通腐蚀误削掉的保底掩膜 G 像素。') +
   figure('ge-c3', '③ 第二小步：取并集 E_G^(k)(F) = (⋯ ⊖ B) ∪ G', '并集 ∪ G 将所有被误削的保底像素强制补回（暖金 ↺）；最终不含保底核的噪块彻底消失，主区域收敛定格在 R_G^E(F)。') +
   `</div>` +
   `<div class="result-strip" id="ge-info"></div>`
  );

  const cv1 = g(root, 'ge-c1'), cv2 = g(root, 'ge-c2'), cv3 = g(root, 'ge-c3');
  for (const cv of [cv1, cv2, cv3]) { cv.width = CW; cv.height = CH; }
  cv1.style.cursor = 'pointer';

  let timerId = 0;
  function stopPlay() {
   if (timerId) { clearInterval(timerId); timerId = 0; }
   g(root, 'ge-play').textContent = '▶ 自动推进至收敛';
  }

  function drawGridAndCore(ctx) {
   ctx.strokeStyle = '#b4c2ba';
   ctx.lineWidth = 0.85;
   for (let i = 0; i <= N; i++) {
    const p = PAD + i * CELL + 0.5;
    ctx.beginPath(); ctx.moveTo(PAD, p); ctx.lineTo(PAD + N * CELL, p); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p, PAD); ctx.lineTo(p, PAD + N * CELL); ctx.stroke();
   }
   for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
     if (!G_CORE[r * N + c]) continue;
     ctx.strokeStyle = '#d97706';
     ctx.lineWidth = 2.0;
     ctx.strokeRect(PAD + c * CELL + 2, PAD + r * CELL + 2, CELL - 4, CELL - 4);
    }
   }
  }

  function render() {
   const conn = Number(value(root, 'ge-conn')) || 4;
   const steps = buildSteps(conn);
   const maxK = steps.length;
   const slider = g(root, 'ge-k');
   slider.max = String(maxK);
   const k = C.clamp(num(root, 'ge-k'), 1, maxK);
   if (String(k) !== slider.value) { slider.value = String(k); ranges(root); }
   const st = steps[k - 1];

   const lbl1 = cv1.closest('figure').querySelector('.figure-label');
   const lbl2 = cv2.closest('figure').querySelector('.figure-label');
   const lbl3 = cv3.closest('figure').querySelector('.figure-label');
   if (lbl1) lbl1.textContent = k === 1 ? '① 起始集合 F (= E_G^(0)) 与保底核 G' : `① 上一轮结果 E_G^(${k - 1})(F) 与保底核 G`;
   if (lbl2) lbl2.textContent = `② 普通腐蚀 E_G^(${k - 1})(F) ⊖ B`;
   if (lbl3) lbl3.textContent = st.converged ? `③ 收敛终态 E_G^(${k})(F) = R_G^E(F)` : `③ 取并集 E_G^(${k})(F) = (⋯ ⊖ B) ∪ G`;

   // Panel 1
   const ctx1 = cv1.getContext('2d');
   ctx1.fillStyle = '#ffffff'; ctx1.fillRect(0, 0, CW, CH);
   for (let i = 0; i < N * N; i++) {
    if (!st.prev[i]) continue;
    const r = Math.floor(i / N), c = i % N;
    ctx1.fillStyle = G_CORE[i] ? '#267b70' : '#8fb8b0';
    ctx1.fillRect(PAD + c * CELL, PAD + r * CELL, CELL, CELL);
   }
   drawGridAndCore(ctx1);

   // Panel 2: ordinary erosion
   const ctx2 = cv2.getContext('2d');
   ctx2.fillStyle = '#ffffff'; ctx2.fillRect(0, 0, CW, CH);
   let strippedOuter = 0, hurtCore = 0;
   for (let i = 0; i < N * N; i++) {
    const r = Math.floor(i / N), c = i % N, x = PAD + c * CELL, y = PAD + r * CELL;
    if (st.ero[i]) {
     ctx2.fillStyle = G_CORE[i] ? '#267b70' : '#8fb8b0';
     ctx2.fillRect(x, y, CELL, CELL);
    } else if (st.prev[i]) {
     if (G_CORE[i]) {
      hurtCore++;
      ctx2.fillStyle = '#fbcfe8';
      ctx2.fillRect(x, y, CELL, CELL);
      ctx2.fillStyle = '#be185d';
      ctx2.font = 'bold 13px Segoe UI, sans-serif';
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.fillText('!', x + CELL / 2, y + CELL / 2 + 0.5);
     } else {
      strippedOuter++;
      ctx2.fillStyle = '#f1f5f3';
      ctx2.fillRect(x, y, CELL, CELL);
      ctx2.fillStyle = '#64748b';
      ctx2.font = 'bold 12px Segoe UI, sans-serif';
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.fillText('−', x + CELL / 2, y + CELL / 2);
     }
    }
   }
   drawGridAndCore(ctx2);

   // Panel 3: union with G -> E_G^(k)(F)
   const ctx3 = cv3.getContext('2d');
   ctx3.fillStyle = '#ffffff'; ctx3.fillRect(0, 0, CW, CH);
   let curCount = 0;
   for (let i = 0; i < N * N; i++) {
    if (!st.cur[i]) continue;
    curCount++;
    const r = Math.floor(i / N), c = i % N, x = PAD + c * CELL, y = PAD + r * CELL;
    const rescued = !st.ero[i] && G_CORE[i];
    ctx3.fillStyle = rescued ? '#fde68a' : (G_CORE[i] ? '#267b70' : '#8fb8b0');
    ctx3.fillRect(x, y, CELL, CELL);
    if (rescued) {
     ctx3.fillStyle = '#92400e';
     ctx3.font = 'bold 12px Segoe UI, sans-serif';
     ctx3.textAlign = 'center'; ctx3.textBaseline = 'middle';
     ctx3.fillText('↺', x + CELL / 2, y + CELL / 2 + 0.5);
    }
   }
   drawGridAndCore(ctx3);

   g(root, 'ge-info').textContent =
    `第 k = ${k}/${maxK} 步测地腐蚀：普通腐蚀剥去外围像素 ${strippedOuter} 格，同时误削了保底掩膜 G 的像素 ${hurtCore} 格（中图亮粉 !）；经 ∪ G 强制补回全部保底像素（右图暖金 ↺）。` +
    (st.converged
     ? ` 本步集合不再变化，满足 E_G^(${k})(F) = E_G^(${k - 1})(F)，已收敛至腐蚀形态学重建终态 R_G^E(F)（右上角无保底核的孤立块已被彻底抹除，共余 ${curCount} 格）！`
     : ` 当前剩余 ${curCount} 格。`);
   root.dataset.ready = 'true';
  }

  cv1.addEventListener('click', ev => {
   stopPlay();
   const rect = cv1.getBoundingClientRect();
   const c = Math.floor(((ev.clientX - rect.left) * (CW / rect.width) - PAD) / CELL);
   const r = Math.floor(((ev.clientY - rect.top) * (CH / rect.height) - PAD) / CELL);
   if (c >= 0 && c < N && r >= 0 && r < N && !G_CORE[r * N + c]) {
    F_INIT[r * N + c] ^= 1;
    g(root, 'ge-k').value = '1';
    ranges(root);
    render();
   }
  });

  g(root, 'ge-prev').addEventListener('click', () => {
   stopPlay();
   g(root, 'ge-k').value = String(Math.max(1, num(root, 'ge-k') - 1));
   ranges(root); render();
  });
  g(root, 'ge-next').addEventListener('click', () => {
   stopPlay();
   const maxK = Number(g(root, 'ge-k').max) || 1;
   g(root, 'ge-k').value = String(Math.min(maxK, num(root, 'ge-k') + 1));
   ranges(root); render();
  });
  g(root, 'ge-reset').addEventListener('click', () => {
   stopPlay();
   F_INIT = defaultBloatedF();
   g(root, 'ge-k').value = '1';
   ranges(root); render();
  });
  g(root, 'ge-play').addEventListener('click', () => {
   if (timerId) { stopPlay(); return; }
   const maxK = Number(g(root, 'ge-k').max) || 1;
   if (num(root, 'ge-k') >= maxK) { g(root, 'ge-k').value = '1'; ranges(root); render(); }
   g(root, 'ge-play').textContent = '⏸ 暂停推进';
   timerId = setInterval(() => {
    const curK = num(root, 'ge-k'), mK = Number(g(root, 'ge-k').max) || 1;
    if (curK >= mK) { stopPlay(); return; }
    g(root, 'ge-k').value = String(curK + 1);
    ranges(root); render();
    if (curK + 1 >= mK) stopPlay();
   }, 680);
  });

  onControls(root, ev => {
   stopPlay();
   if (ev && ev.target && ev.target.id && ev.target.id.endsWith('ge-conn')) {
    g(root, 'ge-k').value = '1';
    ranges(root);
   }
   render();
  });
  render();
 };

 // ==================== 10-1.1 二维边缘的一阶偏导、二阶偏导与拉普拉斯联动三维地形 ====================
 initializers['deriv-2d-terrain-lab'] = async section => {
  const N = 35;
  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('d2t-scene', '测试二维边缘图案', [
    ['tilt30', '30° 倾斜平滑边缘（左上暗 → 右下亮）'],
    ['disk', '经典圆盘边缘（全方向弯曲轮廓）'],
    ['combo', '方形角点、细线与孤立亮点（二维综合图案）']
   ], 'tilt30') +
   `<div style="display:flex;gap:6px;align-items:center">` +
   `<button type="button" id="d2t-reset-view">重置三维视角</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('d2t-gray', '① 二维灰度图像 f(x, y)', '二维平面俯视灰度图（暗 = 低数值，亮 = 高数值）。') +
   figure('d2t-f3d', '② 原图灰度三维地形 f(x, y)', '把像素灰度映射为海拔高度的三维曲面（按住任意三维图拖拽可联动旋转）。') +
   `</div>` +
   `<div class="image-pair" style="margin-top:12px">` +
   figure('d2t-fx', '③ 横向一阶导数 ∂f/∂x 地形', '沿水平 x 方向求一阶差分：在横向发生明暗过渡的斜坡带上隆起单脊（或凹下单谷）。') +
   figure('d2t-fy', '④ 纵向一阶导数 ∂f/∂y 地形', '沿竖直 y 方向（向下为正）求一阶差分：在纵向发生明暗过渡的斜坡带上产生单峰/单谷。') +
   `</div>` +
   `<div class="image-triple" style="margin-top:12px">` +
   figure('d2t-fxx', '⑤ 横向二阶导数 ∂²f/∂x²', '边缘两侧呈现一正（暖橙）一负（冷蓝）双峰夹谷，中间穿过虚线零平面。') +
   figure('d2t-fyy', '⑥ 纵向二阶导数 ∂²f/∂y²', '捕获纵向曲率转折，与横向二阶导数互补。') +
   figure('d2t-lap', '⑦ 拉普拉斯 ∇²f = ∂²f/∂x² + ∂²f/∂y²', '横、纵二阶偏导之和，具有各向同性：任意朝向边缘均呈正负双波夹零交叉，孤立亮点呈深尖峰！') +
   `</div>` +
   `<div class="result-strip" id="d2t-info"></div>`
  );

  const cvGray = g(root, 'd2t-gray');
  const cv3Ds = ['d2t-f3d', 'd2t-fx', 'd2t-fy', 'd2t-fxx', 'd2t-fyy', 'd2t-lap'].map(id => g(root, id));
  let view = { az: -34, el: 30 };
  let curScene = '', data = null;

  function buildData(kind) {
   const f = new Float64Array(N * N);
   const cx = (N - 1) * 0.5, cy = (N - 1) * 0.5;
   for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
     let v = 30;
     if (kind === 'tilt30') {
      const d = 0.5 * (x - cx) + 0.8660254 * (y - cy);
      v = 30 + 200 / (1 + Math.exp(-d / 1.55));
     } else if (kind === 'disk') {
      const r = Math.hypot(x - cx, y - cy);
      v = 30 + 200 / (1 + Math.exp((r - 9.8) / 1.25));
     } else {
      const sx = 1 / (1 + Math.exp(-(x - 17) / 1.05)) * (1 / (1 + Math.exp((x - 29) / 1.05)));
      const sy = 1 / (1 + Math.exp(-(y - 17) / 1.05)) * (1 / (1 + Math.exp((y - 29) / 1.05)));
      const sq = 185 * sx * sy;
      const pt = 210 * Math.exp(-((x - 8) ** 2 + (y - 9) ** 2) / (2 * 1.15 ** 2));
      const lx = Math.max(16, Math.min(29, x));
      const ln = 155 * Math.exp(-((x - lx) ** 2 + (y - 8) ** 2) / (2 * 1.05 ** 2));
      v = 28 + Math.min(215, sq + pt + ln);
     }
     f[y * N + x] = v;
    }
   }

   const fx = new Float64Array(N * N), fy = new Float64Array(N * N);
   const fxx = new Float64Array(N * N), fyy = new Float64Array(N * N), lap = new Float64Array(N * N);
   const at = (xx, yy) => f[C.clamp(yy, 0, N - 1) * N + C.clamp(xx, 0, N - 1)];

   let max1 = 1e-6, max2 = 1e-6;
   for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
     const i = y * N + x, c = at(x, y);
     const dx = 0.5 * (at(x + 1, y) - at(x - 1, y));
     const dy = 0.5 * (at(x, y + 1) - at(x, y - 1));
     const dxx = at(x + 1, y) + at(x - 1, y) - 2 * c;
     const dyy = at(x, y + 1) + at(x, y - 1) - 2 * c;
     const dl = dxx + dyy;
     fx[i] = dx; fy[i] = dy; fxx[i] = dxx; fyy[i] = dyy; lap[i] = dl;
     max1 = Math.max(max1, Math.abs(dx), Math.abs(dy));
     max2 = Math.max(max2, Math.abs(dxx), Math.abs(dyy), Math.abs(dl));
    }
   }
   return { f, fx, fy, fxx, fyy, lap, max1, max2 };
  }

  function paint2DGray(cv, f) {
   const S = 340, cell = S / N;
   cv.width = 540; cv.height = 340;
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#f6f8f6';
   ctx.fillRect(0, 0, 540, 340);
   const ox = (540 - S) * 0.5;
   for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
     const v = Math.max(0, Math.min(255, Math.round(f[y * N + x])));
     ctx.fillStyle = `rgb(${v},${v},${v})`;
     ctx.fillRect(ox + x * cell, y * cell, Math.ceil(cell), Math.ceil(cell));
    }
   }
   ctx.strokeStyle = '#94a3b8';
   ctx.lineWidth = 1.2;
   ctx.strokeRect(ox + 0.5, 0.5, S - 1, S - 1);
   ctx.fillStyle = '#176d67';
   ctx.font = 'bold 12px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillText('x (横向) →', ox + S - 68, 18);
   ctx.fillText('↓ y (纵向)', ox + 8, S - 10);
  }

  function render() {
   const sk = value(root, 'd2t-scene');
   if (sk !== curScene || !data) {
    curScene = sk;
    data = buildData(sk);
   }
   paint2DGray(cvGray, data.f);
   const common = { az: view.az, el: view.el };
   render3DSurface(cv3Ds[0], data.f, N, N, { ...common, zMin: 0, zMax: 255, palette: 'terrain' });
   render3DSurface(cv3Ds[1], data.fx, N, N, { ...common, zMin: -data.max1, zMax: data.max1, palette: 'diverging' });
   render3DSurface(cv3Ds[2], data.fy, N, N, { ...common, zMin: -data.max1, zMax: data.max1, palette: 'diverging' });
   render3DSurface(cv3Ds[3], data.fxx, N, N, { ...common, zMin: -data.max2, zMax: data.max2, palette: 'diverging' });
   render3DSurface(cv3Ds[4], data.fyy, N, N, { ...common, zMin: -data.max2, zMax: data.max2, palette: 'diverging' });
   render3DSurface(cv3Ds[5], data.lap, N, N, { ...common, zMin: -data.max2, zMax: data.max2, palette: 'diverging' });

   const notes = {
    tilt30: '30° 倾斜平滑边缘：边缘同时在 x 与 y 方向上升，故 ③ ∂f/∂x 与 ④ ∂f/∂y 均呈正脊线（因纵向坡度更陡，∂f/∂y 脊峰更高）；二阶偏导 ⑤⑥ 与拉普拉斯 ⑦ 则在边缘暗侧隆起正峰（暖橙）、亮侧凹下负谷（冷蓝），零交叉面恰好贴合 30° 边缘中心。',
    disk: '圆盘边缘：横向偏导 ③⑤ 只能捕获左右两侧近竖直的圆弧，上下水平弧段响应趋近 0；纵向偏导 ④⑥ 恰好相反；而各向同性的拉普拉斯 ⑦（⑤+⑥）将两者无缝拼合为完整的 360° 环形正负双波。',
    combo: '方块、细线与孤立亮点：对照一维剖面规律，孤立亮点与窄细线在二阶导数与拉普拉斯 ⑦ 中激发出远比方块台阶边缘更尖锐的正负极值（亮点中心呈深蓝色强负尖谷，四周环绕暖橙正圈）。'
   };
   g(root, 'd2t-info').textContent = `当前视角（方位角 ${Math.round(view.az)}°，俯仰角 ${Math.round(view.el)}°）｜` + (notes[curScene] || '');
   root.dataset.ready = 'true';
  }

  for (const cv of cv3Ds) {
   bindOrbit(cv, () => view, v => { view = v; render(); });
  }
  g(root, 'd2t-reset-view').addEventListener('click', () => {
   view = { az: -34, el: 30 };
   render();
  });
  onControls(root, render);
  render();
 };

 // ==================== 10-1.2 从水平与垂直导数合成二维梯度向量（柯达鹦鹉局部 + 标签卡片切换） ====================
 initializers['gradient-synthesis-lab'] = async section => {
  const S = 24, X0 = 74, Y0 = 30; // 150×100 柯达鹦鹉右侧亮白弯喙局部 24×24 区域
  let tab = 'gx';
  let selX = 6, selY = 5; // 默认选中左上斜弧边缘像素（gₓ > 0 且 gᵧ > 0，清晰展示正交分量合成斜向梯度）

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:center">` +
   `<div class="control" style="min-width:auto">` +
   `<span>右侧显示图层（标签卡片切换）</span>` +
   `<div class="tabs" style="margin:0;gap:0">` +
   `<button type="button" data-gs-tab="gx" aria-pressed="true" style="border-radius:4px 0 0 4px">水平方向导数 gₓ</button>` +
   `<button type="button" data-gs-tab="gy" aria-pressed="false" style="border-radius:0;margin-left:-1px">垂直方向导数 gᵧ</button>` +
   `<button type="button" data-gs-tab="grad" aria-pressed="false" style="border-radius:0 4px 4px 0;margin-left:-1px">梯度向量场 ∇f = [gₓ, gᵧ]ᵀ</button>` +
   `</div></div></div>` +
   `<div class="image-pair">` +
   figure('gs-src', '① 柯达鹦鹉喙部局部灰度图 f(x, y)（点击任意像素查看分量合成）', '左暗右亮为竖直边缘，上暗下亮为水平边缘，弧形喙沿同时具有水平与垂直灰度变化。') +
   figure('gs-out', '② 水平方向导数 gₓ（以 0 为 127 中灰 + 水平分量箭头）', '0 映射为 127 中灰；gₓ > 0 呈亮白（箭头向右 →），gₓ < 0 呈深暗（箭头向左 ←）。') +
   `</div>` +
   `<div class="result-strip" id="gs-info" aria-live="polite"></div>`
  );

  const cvSrc = g(root, 'gs-src'), cvOut = g(root, 'gs-out');
  const outFig = cvOut.closest('figure');
  const outLabel = outFig?.querySelector('.figure-label');
  const outCap = outFig?.querySelector('figcaption');
  cvSrc.style.cursor = 'pointer';
  cvOut.style.cursor = 'pointer';

  const loaded = await imageData('ch6-hsv-macaws', 150);
  const patch = new Float64Array(S * S);
  for (let r = 0; r < S; r++) {
   for (let c = 0; c < S; c++) {
    const xx = C.clamp(X0 + c, 0, loaded.w - 1);
    const yy = C.clamp(Y0 + r, 0, loaded.h - 1);
    patch[r * S + c] = loaded.gray[yy * loaded.w + xx];
   }
  }

  // 采用中心差分计算水平导数 gₓ 与垂直导数 gᵧ（图像坐标系 x 向右、y 向下）
  const gxArr = new Float64Array(S * S), gyArr = new Float64Array(S * S), magArr = new Float64Array(S * S);
  let maxComp = 1e-6, maxMag = 1e-6;
  const at = (c, r) => patch[C.clamp(r, 0, S - 1) * S + C.clamp(c, 0, S - 1)];
  for (let r = 0; r < S; r++) {
   for (let c = 0; c < S; c++) {
    const gx = 0.5 * (at(c + 1, r) - at(c - 1, r));
    const gy = 0.5 * (at(c, r + 1) - at(c, r - 1));
    const m = Math.hypot(gx, gy);
    const idx = r * S + c;
    gxArr[idx] = gx;
    gyArr[idx] = gy;
    magArr[idx] = m;
    if (Math.abs(gx) > maxComp) maxComp = Math.abs(gx);
    if (Math.abs(gy) > maxComp) maxComp = Math.abs(gy);
    if (m > maxMag) maxMag = m;
   }
  }

  function drawVec(ctx, x0, y0, dx, dy, color, lw = 1.6, head = 4.2, dash = []) {
   const len = Math.hypot(dx, dy);
   if (len < 1.8) return;
   const x1 = x0 + dx, y1 = y0 + dy;
   ctx.save();
   ctx.strokeStyle = color;
   ctx.fillStyle = color;
   ctx.lineWidth = lw;
   ctx.setLineDash(dash);
   ctx.beginPath();
   ctx.moveTo(x0, y0);
   ctx.lineTo(x1, y1);
   ctx.stroke();
   ctx.setLineDash([]);
   const hl = Math.min(head, len * 0.55), ang = Math.atan2(dy, dx);
   ctx.beginPath();
   ctx.moveTo(x1, y1);
   ctx.lineTo(x1 - hl * Math.cos(ang - 0.48), y1 - hl * Math.sin(ang - 0.48));
   ctx.lineTo(x1 - hl * Math.cos(ang + 0.48), y1 - hl * Math.sin(ang + 0.48));
   ctx.closePath();
   ctx.fill();
   ctx.restore();
  }

  function render() {
   const CW = 384, cell = CW / S;
   cvSrc.width = CW; cvSrc.height = CW;
   cvOut.width = CW; cvOut.height = CW;
   const cS = cvSrc.getContext('2d'), cO = cvOut.getContext('2d');

   for (let r = 0; r < S; r++) {
    for (let c = 0; c < S; c++) {
     const v = C.byte(Math.round(patch[r * S + c]));
     cS.fillStyle = `rgb(${v},${v},${v})`;
     cS.fillRect(c * cell, r * cell, cell, cell);
    }
   }
   cS.strokeStyle = 'rgba(120, 138, 130, 0.25)';
   cS.lineWidth = 0.75;
   for (let i = 0; i <= S; i++) {
    const p = i * cell;
    cS.beginPath(); cS.moveTo(p, 0); cS.lineTo(p, CW); cS.stroke();
    cS.beginPath(); cS.moveTo(0, p); cS.lineTo(CW, p); cS.stroke();
   }
   cS.strokeStyle = '#06b6d4';
   cS.lineWidth = 2.2;
   cS.strokeRect(selX * cell + 1, selY * cell + 1, cell - 2, cell - 2);

   if (tab === 'gx') {
    if (outLabel) outLabel.textContent = '② 水平方向导数 gₓ（以 0 为 127 中灰 + 水平分量箭头）';
    if (outCap) outCap.textContent = '0 映射为 127 中灰；gₓ > 0 呈亮白（箭头向右 →），gₓ < 0 呈深暗（箭头向左 ←）。';
   } else if (tab === 'gy') {
    if (outLabel) outLabel.textContent = '② 垂直方向导数 gᵧ（以 0 为 127 中灰 + 垂直分量箭头）';
    if (outCap) outCap.textContent = '0 映射为 127 中灰；gᵧ > 0 呈亮白（箭头向下 ↓），gᵧ < 0 呈深暗（箭头向上 ↑）。';
   } else {
    if (outLabel) outLabel.textContent = '② 合成梯度向量场 ∇f = [gₓ, gᵧ]ᵀ（两正交导数矢量的合成）';
    if (outCap) outCap.textContent = '每个像素的红箭头由该点水平分量 [gₓ, 0]ᵀ 与垂直分量 [0, gᵧ]ᵀ 正交矢量相加而成（青框处展示分量合成）。';
   }

   for (let r = 0; r < S; r++) {
    for (let c = 0; c < S; c++) {
     const idx = r * S + c;
     let v = 127;
     if (tab === 'gx') {
      v = C.clamp(Math.round(127 + 128 * (gxArr[idx] / maxComp)), 0, 255);
     } else if (tab === 'gy') {
      v = C.clamp(Math.round(127 + 128 * (gyArr[idx] / maxComp)), 0, 255);
     } else {
      v = C.byte(Math.round(patch[idx]));
     }
     cO.fillStyle = `rgb(${v},${v},${v})`;
     cO.fillRect(c * cell, r * cell, cell, cell);
    }
   }

   cO.strokeStyle = 'rgba(120, 138, 130, 0.24)';
   cO.lineWidth = 0.75;
   for (let i = 0; i <= S; i++) {
    const p = i * cell;
    cO.beginPath(); cO.moveTo(p, 0); cO.lineTo(p, CW); cO.stroke();
    cO.beginPath(); cO.moveTo(0, p); cO.lineTo(CW, p); cO.stroke();
   }

   const arrowScale = (cell * 1.18) / maxComp;
   const gradScale = (cell * 1.18) / maxMag;
   for (let r = 0; r < S; r++) {
    for (let c = 0; c < S; c++) {
     const idx = r * S + c;
     const cx = (c + 0.5) * cell, cy = (r + 0.5) * cell;
     if (tab === 'gx') {
      if (Math.abs(gxArr[idx]) < maxComp * 0.14) continue;
      const dx = gxArr[idx] * arrowScale;
      drawVec(cO, cx - dx * 0.42, cy, dx, 0, '#2563eb', 1.75, 4.4);
     } else if (tab === 'gy') {
      if (Math.abs(gyArr[idx]) < maxComp * 0.14) continue;
      const dy = gyArr[idx] * arrowScale;
      drawVec(cO, cx, cy - dy * 0.42, 0, dy, '#d97706', 1.75, 4.4);
     } else {
      if (magArr[idx] < maxMag * 0.14) continue;
      const dx = gxArr[idx] * gradScale, dy = gyArr[idx] * gradScale;
      drawVec(cO, cx - dx * 0.35, cy - dy * 0.35, dx, dy, '#ef233c', 1.65, 4.2);
     }
    }
   }

   cO.strokeStyle = '#06b6d4';
   cO.lineWidth = 2.2;
   cO.strokeRect(selX * cell + 1, selY * cell + 1, cell - 2, cell - 2);

   const sIdx = selY * S + selX;
   const sgx = gxArr[sIdx], sgy = gyArr[sIdx], sm = magArr[sIdx];
   const scx = (selX + 0.5) * cell, scy = (selY + 0.5) * cell;

   if (tab === 'grad' && sm > maxMag * 0.06) {
    const bigSc = (cell * 2.4) / maxMag;
    const vx = sgx * bigSc, vy = sgy * bigSc;
    drawVec(cO, scx, scy, vx, 0, '#38bdf8', 2.2, 5.5, [3, 2]);
    drawVec(cO, scx + vx, scy, 0, vy, '#fbbf24', 2.2, 5.5, [3, 2]);
    drawVec(cO, scx, scy, vx, vy, '#facc15', 2.7, 6.8);
   }

   const dispGx = C.clamp(Math.round(127 + 128 * (sgx / maxComp)), 0, 255);
   const dispGy = C.clamp(Math.round(127 + 128 * (sgy / maxComp)), 0, 255);
   const angDeg = (Math.atan2(sgy, sgx) * 180 / Math.PI).toFixed(1);
   g(root, 'gs-info').textContent =
    `选中像素 (列 ${selX}, 行 ${selY})：原图灰度 = ${Math.round(patch[sIdx])} ｜ ` +
    `水平导数 gₓ = ${sgx.toFixed(1)}（显示灰度 ${dispGx}，${Math.abs(sgx) < 1 ? '近乎无水平变化' : (sgx > 0 ? '向右变亮 →' : '向左变亮 ←')}），` +
    `垂直导数 gᵧ = ${sgy.toFixed(1)}（显示灰度 ${dispGy}，${Math.abs(sgy) < 1 ? '近乎无垂直变化' : (sgy > 0 ? '向下变亮 ↓' : '向上变亮 ↑')}） ⇒ ` +
    `合成梯度向量 ∇f = [${sgx.toFixed(1)}, ${sgy.toFixed(1)}]ᵀ（模长 M = ${sm.toFixed(1)}，方向角 α = ${angDeg}°）。`;
   root.dataset.ready = 'true';
  }

  function pickCell(canvas, ev) {
   const b = canvas.getBoundingClientRect();
   selX = C.clamp(Math.floor((ev.clientX - b.left) * (S / b.width)), 0, S - 1);
   selY = C.clamp(Math.floor((ev.clientY - b.top) * (S / b.height)), 0, S - 1);
   render();
  }
  cvSrc.addEventListener('click', ev => pickCell(cvSrc, ev));
  cvOut.addEventListener('click', ev => pickCell(cvOut, ev));

  root.querySelectorAll('[data-gs-tab]').forEach(btn => {
   btn.addEventListener('click', () => {
    tab = btn.dataset.gsTab;
    root.querySelectorAll('[data-gs-tab]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    render();
   });
  });

  render();
 };

 // ==================== 10-1.2 图像梯度向量场与局部边缘法向放大观察（柯达标准鹦鹉图等） ====================
 initializers['gradient-quiver-lab'] = async section => {
  const WIN = 26;
  let arrowMode = 'norm';
  let magView = { az: -36, el: 32 };
  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:flex-end">` +
   select('gq-src', '测试图像', [
    ['ch6-hsv-macaws', '柯达标准鹦鹉图（kodim23，公有研究测试图）'],
    ['ch6-hsv-balloon', '彩虹热气球与蓝天雪地（Wikimedia Commons CC0）'],
    ['building', '现代建筑几何立面（水平/竖直/斜向直线边缘）']
   ], 'ch6-hsv-macaws') +
   `<div class="control" style="min-width:auto">` +
   `<span>箭头长度</span>` +
   `<div class="tabs" style="margin:0;gap:0">` +
   `<button type="button" data-gq-mode="norm" aria-pressed="true" style="border-radius:4px 0 0 4px">等长</button>` +
   `<button type="button" data-gq-mode="mag" aria-pressed="false" style="border-radius:0 4px 4px 0;margin-left:-1px">缩放</button>` +
   `</div></div>` +
   `<div id="gq-presets" style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button type="button" data-gq-spot="0.532,0.445">右鹦鹉亮喙弧边</button>` +
   `<button type="button" data-gq-spot="0.128,0.455">左鹦鹉暗喙弧边</button>` +
   `<button type="button" data-gq-spot="0.625,0.222">头顶弧形轮廓</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('gq-full', '① 灰度原图与梯度场总览（点击或拖动琥珀框移位）', '稀疏红箭头勾勒全图主要梯度方向；琥珀色方框标示右侧 26×26 局部放大区域。') +
   figure('gq-zoom', '② 26×26 局部放大与梯度向量场 ∇f = [gₓ, gᵧ]ᵀ', '红箭头由暗侧垂直穿出边缘指向亮侧；青框选中像素同时画出绿色虚线边缘切向（与梯度成 90°）。') +
   `</div>` +
   `<div class="image-pair" style="margin-top:14px">` +
   figure('gq-mag-full', '③ 梯度幅值灰度图 M(x, y)（点击或拖动琥珀框同步移位）', '亮度正比于梯度幅值：平坦区域接近纯黑，强边缘交界处呈现明亮脊带。') +
   figure('gq-mag-3d', '④ 26×26 局部窗口梯度幅值三维地形图', '跨越边缘过渡带的梯度幅值隆起为数像素宽的山脊（红针标示青框选中像素，可拖拽旋转视角）。') +
   `</div>` +
   `<div class="source-credit" id="gq-credit"></div>` +
   `<div class="result-strip" id="gq-info"></div>`
  );

  const cvFull = g(root, 'gq-full'), cvZoom = g(root, 'gq-zoom');
  const cvMagFull = g(root, 'gq-mag-full'), cvMag3d = g(root, 'gq-mag-3d');
  cvFull.style.cursor = 'crosshair';
  cvFull.style.touchAction = 'none';
  cvMagFull.style.cursor = 'crosshair';
  cvMagFull.style.touchAction = 'none';
  cvZoom.style.cursor = 'pointer';

  let curKey = '', img = null, gxArr = null, gyArr = null, magArr = null, maxMag = 1;
  let roiCx = 0, roiCy = 0, pickOffX = null, pickOffY = null, serial = 0;

  function drawArrow(ctx, x0, y0, dx, dy, len, color, lw, headLen) {
   const m = Math.hypot(dx, dy);
   if (m < 1e-6 || len < 1.5) return;
   const ux = dx / m, uy = dy / m;
   const sx = x0 - ux * len * 0.35, sy = y0 - uy * len * 0.35;
   const ex = x0 + ux * len * 0.65, ey = y0 + uy * len * 0.65;
   ctx.strokeStyle = color;
   ctx.fillStyle = color;
   ctx.lineWidth = lw;
   ctx.beginPath();
   ctx.moveTo(sx, sy);
   ctx.lineTo(ex, ey);
   ctx.stroke();
   const hl = Math.min(headLen, len * 0.52), ang = Math.atan2(uy, ux);
   ctx.beginPath();
   ctx.moveTo(ex, ey);
   ctx.lineTo(ex - hl * Math.cos(ang - 0.48), ey - hl * Math.sin(ang - 0.48));
   ctx.lineTo(ex - hl * Math.cos(ang + 0.48), ey - hl * Math.sin(ang + 0.48));
   ctx.closePath();
   ctx.fill();
  }

  async function loadScene() {
   const run = ++serial, key = value(root, 'gq-src');
   const loaded = await imageData(key, 384);
   if (run !== serial) return false;
   curKey = key;
   const w = loaded.w, h = loaded.h, gray = loaded.gray;
   img = { w, h, gray };
   gxArr = new Float64Array(w * h);
   gyArr = new Float64Array(w * h);
   magArr = new Float64Array(w * h);
   maxMag = 1e-6;
   for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1), yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
     const xm = Math.max(0, x - 1), xp = Math.min(w - 1, x + 1);
     const tl = gray[ym * w + xm], tc = gray[ym * w + x], tr = gray[ym * w + xp];
     const ml = gray[y * w + xm], mr = gray[y * w + xp];
     const bl = gray[yp * w + xm], bc = gray[yp * w + x], br = gray[yp * w + xp];
     const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
     const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
     const m = Math.hypot(gx, gy);
     const idx = y * w + x;
     gxArr[idx] = gx; gyArr[idx] = gy; magArr[idx] = m;
     if (m > maxMag) maxMag = m;
    }
   }

   const presetWrap = g(root, 'gq-presets');
   if (key === 'ch6-hsv-macaws') {
    presetWrap.hidden = false;
    roiCx = Math.round(w * 0.532);
    roiCy = Math.round(h * 0.445);
    g(root, 'gq-credit').textContent = '图像来源：Kodak Lossless True Color Image Suite 标准测试图 kodim23（双金刚鹦鹉）';
   } else if (key === 'ch6-hsv-balloon') {
    presetWrap.hidden = true;
    roiCx = Math.round(w * 0.48);
    roiCy = Math.round(h * 0.36);
    g(root, 'gq-credit').innerHTML = '图像来源：<a href="https://commons.wikimedia.org/wiki/File:Winthrop_Hot_Air_Balloon_Roundup.jpg" target="_blank" rel="noopener">Wikimedia Commons / Winthrop Hot Air Balloon Roundup (CC0 公有领域)</a>';
   } else {
    presetWrap.hidden = true;
    roiCx = Math.round(w * 0.46);
    roiCy = Math.round(h * 0.44);
    g(root, 'gq-credit').textContent = '图像来源：教材内置现代建筑立面公开测试图';
   }
   pickOffX = null; pickOffY = null;
   return true;
  }

  function clampRoi(win) {
   if (!img) return { x0: 0, y0: 0 };
   const half = Math.floor(win / 2);
   const x0 = C.clamp(roiCx - half, 0, Math.max(0, img.w - win));
   const y0 = C.clamp(roiCy - half, 0, Math.max(0, img.h - win));
   roiCx = x0 + half;
   roiCy = y0 + half;
   return { x0, y0 };
  }

  function drawRoiFrame(ctx, x0, y0, win) {
   ctx.strokeStyle = '#0f172a';
   ctx.lineWidth = 3.0;
   ctx.strokeRect(x0 + 0.5, y0 + 0.5, win, win);
   ctx.strokeStyle = '#fbbf24';
   ctx.lineWidth = 1.8;
   ctx.strokeRect(x0 + 0.5, y0 + 0.5, win, win);
  }

  async function render() {
   if (value(root, 'gq-src') !== curKey || !img) {
    const ok = await loadScene();
    if (!ok) return;
   }
   const { w, h, gray } = img;
   const win = WIN;
   const normMode = arrowMode === 'norm';
   const { x0, y0 } = clampRoi(win);

   // 1. Top-left overview canvas: grayscale + sparse quiver + amber zoom box
   cvFull.width = w; cvFull.height = h;
   const ctxF = cvFull.getContext('2d');
   const imF = ctxF.createImageData(w, h), dF = imF.data;
   for (let i = 0; i < w * h; i++) {
    const v = Math.round(gray[i]), o = i * 4;
    dF[o] = v; dF[o + 1] = v; dF[o + 2] = v; dF[o + 3] = 255;
   }
   ctxF.putImageData(imF, 0, 0);

   const step = 11, ovThresh = maxMag * 0.11;
   for (let y = 6; y < h - 5; y += step) {
    for (let x = 6; x < w - 5; x += step) {
     const idx = y * w + x, m = magArr[idx];
     if (m < ovThresh) continue;
     const len = normMode ? 8.8 : (3.5 + 8.5 * (m / maxMag));
     drawArrow(ctxF, x, y, gxArr[idx], gyArr[idx], len, 'rgba(239, 56, 56, 0.88)', 1.2, 3.3);
    }
   }
   drawRoiFrame(ctxF, x0, y0, win);

   // 2. Top-right zoomed pixel grid + high-clarity gradient quiver
   const ZW = 390, ZH = 390, cell = ZW / win;
   cvZoom.width = ZW; cvZoom.height = ZH;
   const ctxZ = cvZoom.getContext('2d');
   ctxZ.fillStyle = '#111816';
   ctxZ.fillRect(0, 0, ZW, ZH);

   let bestDx = Math.floor(win / 2), bestDy = Math.floor(win / 2), bestM = -1, roiMaxM = 1e-6;
   const roiMag = new Float64Array(win * win);
   for (let dy = 0; dy < win; dy++) {
    for (let dx = 0; dx < win; dx++) {
     const m = magArr[(y0 + dy) * w + (x0 + dx)];
     roiMag[dy * win + dx] = m;
     if (m > roiMaxM) roiMaxM = m;
     if (m > bestM) { bestM = m; bestDx = dx; bestDy = dy; }
    }
   }
   const selDx = (pickOffX !== null && pickOffX >= 0 && pickOffX < win) ? pickOffX : bestDx;
   const selDy = (pickOffY !== null && pickOffY >= 0 && pickOffY < win) ? pickOffY : bestDy;

   for (let dy = 0; dy < win; dy++) {
    for (let dx = 0; dx < win; dx++) {
     const v = Math.round(gray[(y0 + dy) * w + (x0 + dx)]);
     ctxZ.fillStyle = `rgb(${v},${v},${v})`;
     ctxZ.fillRect(dx * cell, dy * cell, Math.ceil(cell), Math.ceil(cell));
    }
   }
   if (win <= 28) {
    ctxZ.strokeStyle = 'rgba(120, 138, 130, 0.28)';
    ctxZ.lineWidth = 0.75;
    for (let i = 0; i <= win; i++) {
     const p = i * cell;
     ctxZ.beginPath(); ctxZ.moveTo(p, 0); ctxZ.lineTo(p, ZH); ctxZ.stroke();
     ctxZ.beginPath(); ctxZ.moveTo(0, p); ctxZ.lineTo(ZW, p); ctxZ.stroke();
    }
   }

   const zStep = win > 32 ? 2 : 1;
   const zThresh = Math.max(maxMag * 0.07, roiMaxM * 0.14);
   for (let dy = 0; dy < win; dy += zStep) {
    for (let dx = 0; dx < win; dx += zStep) {
     const idx = (y0 + dy) * w + (x0 + dx), m = magArr[idx];
     if (m < zThresh) continue;
     const cx = (dx + 0.5) * cell, cy = (dy + 0.5) * cell;
     const baseSpan = cell * zStep * 0.88;
     const len = normMode ? baseSpan : baseSpan * (0.32 + 0.82 * (m / roiMaxM));
     drawArrow(ctxZ, cx, cy, gxArr[idx], gyArr[idx], len, '#ef233c', win <= 20 ? 1.85 : 1.45, Math.max(3.6, cell * 0.34));
    }
   }

   const sIdx = (y0 + selDy) * w + (x0 + selDx);
   const sgx = gxArr[sIdx], sgy = gyArr[sIdx], sm = magArr[sIdx];
   const scx = (selDx + 0.5) * cell, scy = (selDy + 0.5) * cell;
   ctxZ.strokeStyle = '#06b6d4';
   ctxZ.lineWidth = 2.2;
   ctxZ.strokeRect(selDx * cell + 1, selDy * cell + 1, cell - 2, cell - 2);

   if (sm >= maxMag * 0.03) {
    const ux = sgx / sm, uy = sgy / sm;
    const tx = -uy, ty = ux, tHalf = Math.max(24, cell * 2.1);
    ctxZ.save();
    ctxZ.strokeStyle = '#10b981';
    ctxZ.lineWidth = 2.2;
    ctxZ.setLineDash([5, 3]);
    ctxZ.beginPath();
    ctxZ.moveTo(scx - tx * tHalf, scy - ty * tHalf);
    ctxZ.lineTo(scx + tx * tHalf, scy + ty * tHalf);
    ctxZ.stroke();
    ctxZ.restore();
    drawArrow(ctxZ, scx, scy, sgx, sgy, Math.max(22, cell * 1.65), '#facc15', 2.6, 7.0);
   }

   // 3. Bottom-left full-image gradient magnitude grayscale map + synced amber ROI box
   cvMagFull.width = w; cvMagFull.height = h;
   const ctxM = cvMagFull.getContext('2d');
   const imM = ctxM.createImageData(w, h), dM = imM.data;
   const magGain = 255 / maxMag;
   for (let i = 0; i < w * h; i++) {
    const mv = C.byte(Math.round(magArr[i] * magGain)), o = i * 4;
    dM[o] = mv; dM[o + 1] = mv; dM[o + 2] = mv; dM[o + 3] = 255;
   }
   ctxM.putImageData(imM, 0, 0);
   drawRoiFrame(ctxM, x0, y0, win);

   // 4. Bottom-right rotatable 3D terrain of the 26x26 local gradient magnitude window
   render3DSurface(cvMag3d, roiMag, win, win, {
    zMin: 0,
    zMax: Math.max(roiMaxM * 1.05, maxMag * 0.22),
    az: magView.az,
    el: magView.el,
    palette: 'terrain',
    markers: [{ x: selDx, y: selDy, z: sm }]
   });

   const deg = (Math.atan2(sgy, sgx) * 180 / Math.PI).toFixed(1);
   g(root, 'gq-info').textContent =
    `放大框中心 (${roiCx}, ${roiCy})｜当前青框像素 (${x0 + selDx}, ${y0 + selDy})：灰度 = ${Math.round(gray[sIdx])}，` +
    `Sobel 梯度 (gₓ, gᵧ) = (${Math.round(sgx)}, ${Math.round(sgy)})，幅值 M = ${Math.round(sm)}，梯度角 α = ${deg}°` +
    (sm >= maxMag * 0.03 ? '（亮黄箭头为该点梯度法向 ∇f，绿色虚线为与其成 90° 垂直的局部边缘切线方向；红针标示三维幅值山脊上的对应位置）。' : '（当前点处于平坦谷底区，点击边缘像素可查看法向与三维梯度山脊）。');
   root.dataset.ready = 'true';
  }

  function bindFullPick(canvas) {
   let dragging = false;
   function moveFromEv(ev) {
    if (!img) return;
    const b = canvas.getBoundingClientRect();
    roiCx = Math.round((ev.clientX - b.left) * (img.w / b.width));
    roiCy = Math.round((ev.clientY - b.top) * (img.h / b.height));
    pickOffX = null; pickOffY = null;
    render();
   }
   canvas.addEventListener('pointerdown', ev => {
    dragging = true;
    try { canvas.setPointerCapture(ev.pointerId); } catch {}
    moveFromEv(ev);
   });
   canvas.addEventListener('pointermove', ev => { if (dragging) moveFromEv(ev); });
   const stopDrag = () => { dragging = false; };
   canvas.addEventListener('pointerup', stopDrag);
   canvas.addEventListener('pointercancel', stopDrag);
  }
  bindFullPick(cvFull);
  bindFullPick(cvMagFull);
  bindOrbit(cvMag3d, () => magView, v => { magView = v; render(); });

  cvZoom.addEventListener('click', ev => {
   const win = WIN;
   const b = cvZoom.getBoundingClientRect();
   pickOffX = C.clamp(Math.floor((ev.clientX - b.left) * (win / b.width)), 0, win - 1);
   pickOffY = C.clamp(Math.floor((ev.clientY - b.top) * (win / b.height)), 0, win - 1);
   render();
  });

  root.querySelectorAll('[data-gq-mode]').forEach(btn => {
   btn.addEventListener('click', () => {
    arrowMode = btn.dataset.gqMode;
    root.querySelectorAll('[data-gq-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    render();
   });
  });

  root.querySelectorAll('[data-gq-spot]').forEach(btn => {
   btn.addEventListener('click', () => {
    if (!img) return;
    const [fx, fy] = btn.dataset.gqSpot.split(',').map(Number);
    roiCx = Math.round(img.w * fx);
    roiCy = Math.round(img.h * fy);
    pickOffX = null; pickOffY = null;
    render();
   });
  });

  onControls(root, () => { pickOffX = null; pickOffY = null; render(); });
  await render();
 };

 // ==================== 10-1.2 非极大值抑制（NMS）局部放大与全图二值化对照（柯达鹦鹉固定默认参数） ====================
 initializers['canny-nms-macaw-lab'] = async section => {
  const WIN = 24;
  const loaded = await imageData('ch6-hsv-macaws', 360);
  const { w, h, gray } = loaded, N = w * h;

  // 固定默认参数（无需调节）：高斯平滑 σ = 1.0，Sobel 梯度模值与四方向 NMS，统一默认阈值 T = 0.18 * M_max
  const res = X.canny(gray, w, h, 1.0, 0.18, 0.18);
  let maxM = 1e-6;
  for (let i = 0; i < N; i++) if (res.mag[i] > maxM) maxM = res.mag[i];
  const T_FIXED = 0.18 * maxM;

  const magDisp = new Uint8Array(N);
  const rawBin = new Uint8Array(N);
  const nmsBin = new Uint8Array(N);
  let rawTotal = 0, nmsTotal = 0;
  for (let i = 0; i < N; i++) {
   magDisp[i] = C.byte(Math.round((res.mag[i] / maxM) * 255));
   if (res.mag[i] >= T_FIXED) { rawBin[i] = 255; rawTotal++; }
   if (res.thin[i] >= T_FIXED) { nmsBin[i] = 255; nmsTotal++; }
  }

  let roiCx = Math.round(w * 0.532), roiCy = Math.round(h * 0.445);

  const root = mount(section,
   `<div class="image-triple">` +
   figure('nms-loc-mag', '局部视野 ①：梯度模值 M(x, y)', '边缘斜坡过渡带横跨数个像素，形成中间亮、两侧渐暗的宽脊带。') +
   figure('nms-loc-raw', '局部视野 ②：直接二值化（无 NMS）', '山脊两侧高于门限的像素均被保留，形成 3～5 像素宽的粗边缘。') +
   figure('nms-loc-thin', '局部视野 ③：加入 NMS 后的二值化', '沿梯度法向仅保留局部峰值像素，在相同阈值下收敛为单像素细边。') +
   `</div>` +
   `<div class="image-quad" style="margin-top:14px">` +
   figure('nms-full-src', '全图 ①：柯达鹦鹉原图', '点击或拖动任一全图切换上方局部视野。') +
   figure('nms-full-mag', '全图 ②：梯度模值图', '高斯平滑（σ = 1.0）后的 Sobel 梯度模值。') +
   figure('nms-full-raw', '全图 ③：默认阈值直接二值化', '未加 NMS 的二值边缘。') +
   figure('nms-full-thin', '全图 ④：加入 NMS 后的二值化', '加入 NMS 后的单像素二值边缘。') +
   `</div>` +
   `<div class="result-strip" id="nms-info" aria-live="polite"></div>`
  );

  const locCanvases = [
   [g(root, 'nms-loc-mag'), magDisp],
   [g(root, 'nms-loc-raw'), rawBin],
   [g(root, 'nms-loc-thin'), nmsBin]
  ];
  const fullCanvases = [
   [g(root, 'nms-full-src'), gray],
   [g(root, 'nms-full-mag'), magDisp],
   [g(root, 'nms-full-raw'), rawBin],
   [g(root, 'nms-full-thin'), nmsBin]
  ];

  function paintZoomTile(cv, arr, x0, y0) {
   const ZW = 288, cell = ZW / WIN; // 24 * 12 = 288
   cv.width = ZW; cv.height = ZW;
   const ctx = cv.getContext('2d');
   for (let dy = 0; dy < WIN; dy++) {
    for (let dx = 0; dx < WIN; dx++) {
     const v = C.byte(Math.round(arr[(y0 + dy) * w + (x0 + dx)]));
     ctx.fillStyle = `rgb(${v},${v},${v})`;
     ctx.fillRect(dx * cell, dy * cell, cell, cell);
    }
   }
   ctx.strokeStyle = 'rgba(110, 128, 120, 0.28)';
   ctx.lineWidth = 0.75;
   for (let i = 0; i <= WIN; i++) {
    const p = i * cell;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, ZW); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(ZW, p); ctx.stroke();
   }
  }

  function paintFullWithBox(cv, arr, x0, y0) {
   cv.width = w; cv.height = h;
   const ctx = cv.getContext('2d');
   const imd = ctx.createImageData(w, h), d = imd.data;
   for (let i = 0; i < N; i++) {
    const v = C.byte(Math.round(arr[i])), o = i * 4;
    d[o] = v; d[o + 1] = v; d[o + 2] = v; d[o + 3] = 255;
   }
   ctx.putImageData(imd, 0, 0);
   ctx.strokeStyle = '#0f172a';
   ctx.lineWidth = 3.0;
   ctx.strokeRect(x0 + 0.5, y0 + 0.5, WIN, WIN);
   ctx.strokeStyle = '#fbbf24';
   ctx.lineWidth = 1.8;
   ctx.strokeRect(x0 + 0.5, y0 + 0.5, WIN, WIN);
  }

  function render() {
   const half = Math.floor(WIN / 2);
   const x0 = C.clamp(roiCx - half, 0, w - WIN);
   const y0 = C.clamp(roiCy - half, 0, h - WIN);
   roiCx = x0 + half;
   roiCy = y0 + half;

   for (const [cv, arr] of locCanvases) paintZoomTile(cv, arr, x0, y0);
   for (const [cv, arr] of fullCanvases) paintFullWithBox(cv, arr, x0, y0);

   let locRaw = 0, locNms = 0;
   for (let dy = 0; dy < WIN; dy++) {
    for (let dx = 0; dx < WIN; dx++) {
     const idx = (y0 + dy) * w + (x0 + dx);
     if (rawBin[idx]) locRaw++;
     if (nmsBin[idx]) locNms++;
    }
   }
   g(root, 'nms-info').textContent =
    `当前 24×24 局部窗口中心 (${roiCx}, ${roiCy})：窗口内直接二值化边缘像素 ${locRaw} 个 → 加入 NMS 后细化为 ${locNms} 个单像素峰值` +
    `（全图统计：直接二值化 ${rawTotal} 像素 → 加入 NMS 后 ${nmsTotal} 像素，在完全相同的平滑尺度与阈值下消除了多像素粗边缘带）。`;
   root.dataset.ready = 'true';
  }

  for (const [cv] of fullCanvases) {
   cv.style.cursor = 'crosshair';
   cv.style.touchAction = 'none';
   let dragging = false;
   const pick = ev => {
    const b = cv.getBoundingClientRect();
    roiCx = Math.round((ev.clientX - b.left) * (w / b.width));
    roiCy = Math.round((ev.clientY - b.top) * (h / b.height));
    render();
   };
   cv.addEventListener('pointerdown', ev => {
    dragging = true;
    try { cv.setPointerCapture(ev.pointerId); } catch {}
    pick(ev);
   });
   cv.addEventListener('pointermove', ev => { if (dragging) pick(ev); });
   const stop = () => { dragging = false; };
   cv.addEventListener('pointerup', stop);
   cv.addEventListener('pointercancel', stop);
  }

  render();
 };

 /* =========================================================================
    10-1.1 导数对噪声的敏感性一维边缘交互实验 (deriv-noise-1d-lab)
    ========================================================================= */
 initializers['deriv-noise-1d-lab'] = section => {
  const N = 128, STRIP_H = 32;
  let edgeKind = 'ramp';
  let seed = 20261223;
  let z2d = new Float32Array(STRIP_H * N);

  function mulberry32(a) {
   return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
   };
  }

  function resampleNoise() {
   const rng = mulberry32(seed);
   for (let i = 0; i < z2d.length; i += 2) {
    const u1 = Math.max(1e-7, rng()), u2 = rng();
    const r = Math.sqrt(-2 * Math.log(u1)), th = 2 * Math.PI * u2;
    z2d[i] = r * Math.cos(th);
    if (i + 1 < z2d.length) z2d[i + 1] = r * Math.sin(th);
   }
  }
  resampleNoise();

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:flex-end">` +
   `<div class="control"><label>标准边缘类型</label>` +
   `<div class="tabs" role="group" aria-label="标准边缘类型">` +
   `<button type="button" data-dn1-edge="ramp" aria-pressed="true">平滑斜坡边缘</button>` +
   `<button type="button" data-dn1-edge="step" aria-pressed="false">陡峭台阶边缘</button>` +
   `</div></div>` +
   range('dn1-sigma', '高斯噪声标准差 σ', 0, 10, 0.1, 0.5) +
   `<button id="dn1-reseed" type="button">重新采样随机噪声</button>` +
   `</div>` +
   `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 8px;font-size:12.5px;color:#465a52">` +
   `<span>快捷切至课本四档噪声：</span>` +
   [0, 0.1, 1.0, 10.0].map(s =>
    `<button type="button" data-dn1-preset="${s}" style="padding:2px 9px;font-size:12px;border-radius:999px;border:1px solid #c5d4cc;background:#f5faf7;color:#1c3b35;cursor:pointer">σ = ${s}</button>`
   ).join('') +
   `</div>` +
   `<div class="image-triple">` +
   figure('dn1-cv-f', '① 含噪边缘条带与剖面 f(x)', '上方为叠加零均值高斯噪声后的二维灰度条带（青色虚线为中间扫描线），下方为剖面曲线（灰虚线为无噪基准）。') +
   figure('dn1-cv-d1', '② 一阶导数条带与剖面 Δf(x)', 'Δf(x) = f(x+1) − f(x)：无噪斜坡对应平稳方波（台阶对应单峰），噪声标准差放大为 √2·σ。') +
   figure('dn1-cv-d2', '③ 二阶导数条带与剖面 Δ²f(x)', 'Δ²f(x) = f(x+1) + f(x−1) − 2f(x)：噪声标准差放大为 √6·σ，微弱噪声即淹没边缘双脉冲。') +
   `</div>` +
   `<div class="result-strip" id="dn1-info"></div>`
  );

  const cvF = g(root, 'dn1-cv-f'), cvD1 = g(root, 'dn1-cv-d1'), cvD2 = g(root, 'dn1-cv-d2');
  const CW = 340, CH = 252;
  [cvF, cvD1, cvD2].forEach(cv => { cv.width = CW; cv.height = CH; });

  function cleanValue(x) {
   if (edgeKind === 'ramp') {
    const x0 = 32, x1 = 96;
    if (x <= x0) return 68;
    if (x >= x1) return 132;
    return 68 + (132 - 68) * ((x - x0) / (x1 - x0)); // slope = 1.0 gray level / px
   }
   // Steep step transition across 3 pixels so 1st & 2nd discrete pulses are crisp and bounded
   const c = 64;
   if (x <= c - 2) return 68;
   if (x >= c + 2) return 132;
   return 68 + (132 - 68) * ((x - (c - 2)) / 4);
  }

  function drawPanel(cv, stripVals, stripScale, cleanCurve, noisyCurve, yMin, yMax, lineCol, zeroCentered) {
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, CW, CH);

   const padL = 34, padR = 12, stripY = 10, stripH = 54, plotTop = 80, plotBot = CH - 22;
   const plotW = CW - padL - padR, plotH = plotBot - plotTop;

   // Draw 2D strip via offscreen ImageData
   const tmp = document.createElement('canvas');
   tmp.width = N; tmp.height = STRIP_H;
   const tctx = tmp.getContext('2d');
   const imd = tctx.createImageData(N, STRIP_H);
   for (let r = 0; r < STRIP_H; r++) {
    for (let x = 0; x < N; x++) {
     const raw = stripVals[r * N + x];
     const gVal = zeroCentered
      ? C.clamp(Math.round(128 + (raw / stripScale) * 110), 0, 255)
      : C.clamp(Math.round(raw), 0, 255);
     const p = (r * N + x) * 4;
     imd.data[p] = gVal; imd.data[p + 1] = gVal; imd.data[p + 2] = gVal; imd.data[p + 3] = 255;
    }
   }
   tctx.putImageData(imd, 0, 0);
   ctx.imageSmoothingEnabled = false;
   ctx.drawImage(tmp, padL, stripY, plotW, stripH);
   ctx.strokeStyle = '#9fb2aa';
   ctx.lineWidth = 1;
   ctx.strokeRect(padL + 0.5, stripY + 0.5, plotW - 1, stripH - 1);

   // Scanline indicator in the middle of the strip
   const midY = stripY + stripH * 0.5;
   ctx.save();
   ctx.strokeStyle = 'rgba(20, 184, 166, 0.85)';
   ctx.lineWidth = 1.2;
   ctx.setLineDash([4, 3]);
   ctx.beginPath();
   ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY);
   ctx.stroke();
   ctx.restore();

   // Plot background & grid
   ctx.fillStyle = '#ffffff';
   ctx.fillRect(padL, plotTop, plotW, plotH);
   ctx.strokeStyle = '#d7e2dc';
   ctx.lineWidth = 1;
   ctx.strokeRect(padL + 0.5, plotTop + 0.5, plotW - 1, plotH - 1);

   const yToPx = v => plotBot - ((v - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;
   const xToPx = i => padL + (i / (N - 1)) * plotW;

   if (zeroCentered) {
    const zy = yToPx(0);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padL, zy); ctx.lineTo(padL + plotW, zy); ctx.stroke();
   }

   // Y-axis tick labels
   ctx.fillStyle = '#52665e';
   ctx.font = '10.5px Segoe UI, sans-serif';
   ctx.textAlign = 'right';
   ctx.textBaseline = 'middle';
   const fmtTick = v => Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1);
   ctx.fillText(fmtTick(yMax), padL - 4, plotTop + 6);
   if (zeroCentered) ctx.fillText('0', padL - 4, yToPx(0));
   ctx.fillText(fmtTick(yMin), padL - 4, plotBot - 5);

   // Dashed clean baseline curve
   ctx.save();
   ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
   ctx.lineWidth = 1.4;
   ctx.setLineDash([4, 3]);
   ctx.beginPath();
   for (let x = 0; x < N; x++) {
    const px = xToPx(x), py = C.clamp(yToPx(cleanCurve[x]), plotTop + 1, plotBot - 1);
    if (x === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
   }
   ctx.stroke();
   ctx.restore();

   // Solid noisy curve
   ctx.strokeStyle = lineCol;
   ctx.lineWidth = 1.75;
   ctx.beginPath();
   for (let x = 0; x < N; x++) {
    const px = xToPx(x), py = C.clamp(yToPx(noisyCurve[x]), plotTop + 1, plotBot - 1);
    if (x === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
   }
   ctx.stroke();
  }

  function render() {
   const sigma = num(root, 'dn1-sigma');
   const cleanF = new Float32Array(N);
   for (let x = 0; x < N; x++) cleanF[x] = cleanValue(x);

   const stripF = new Float32Array(STRIP_H * N);
   const stripD1 = new Float32Array(STRIP_H * N);
   const stripD2 = new Float32Array(STRIP_H * N);
   for (let r = 0; r < STRIP_H; r++) {
    const off = r * N;
    for (let x = 0; x < N; x++) stripF[off + x] = cleanF[x] + sigma * z2d[off + x];
    for (let x = 0; x < N; x++) {
     const xp = Math.min(N - 1, x + 1), xm = Math.max(0, x - 1);
     stripD1[off + x] = stripF[off + xp] - stripF[off + x];
     stripD2[off + x] = stripF[off + xp] + stripF[off + xm] - 2 * stripF[off + x];
    }
   }

   const cleanD1 = new Float32Array(N), cleanD2 = new Float32Array(N);
   let maxSigD1 = 0.5, maxSigD2 = 0.5;
   for (let x = 0; x < N; x++) {
    const xp = Math.min(N - 1, x + 1), xm = Math.max(0, x - 1);
    cleanD1[x] = cleanF[xp] - cleanF[x];
    cleanD2[x] = cleanF[xp] + cleanF[xm] - 2 * cleanF[x];
    maxSigD1 = Math.max(maxSigD1, Math.abs(cleanD1[x]));
    maxSigD2 = Math.max(maxSigD2, Math.abs(cleanD2[x]));
   }

   const midOff = Math.floor(STRIP_H / 2) * N;
   const rowF = stripF.subarray(midOff, midOff + N);
   const rowD1 = stripD1.subarray(midOff, midOff + N);
   const rowD2 = stripD2.subarray(midOff, midOff + N);

   let peakD1 = maxSigD1 * 1.25, peakD2 = maxSigD2 * 1.25;
   for (let x = 0; x < N; x++) {
    peakD1 = Math.max(peakD1, Math.abs(rowD1[x]) * 1.08);
    peakD2 = Math.max(peakD2, Math.abs(rowD2[x]) * 1.08);
   }

   const padF = Math.max(18, sigma * 2.8);
   drawPanel(cvF, stripF, 1, cleanF, rowF, Math.min(35, 68 - padF), Math.max(165, 132 + padF), '#1c3039', false);
   drawPanel(cvD1, stripD1, peakD1, cleanD1, rowD1, -peakD1, peakD1, '#0f766e', true);
   drawPanel(cvD2, stripD2, peakD2, cleanD2, rowD2, -peakD2, peakD2, '#c2410c', true);

   const s1 = (Math.SQRT2 * sigma).toFixed(2), s2 = (Math.sqrt(6) * sigma).toFixed(2);
   g(root, 'dn1-info').textContent =
    `当前边缘：${edgeKind === 'ramp' ? '平滑斜坡（跨 64 像素上升 64 灰阶，理想斜率 = 1.0）' : '陡峭台阶（跨 4 像素上升 64 灰阶，理想峰值斜率 = 16.0）'}｜` +
    `原剖面噪声标准差 σ = ${sigma.toFixed(1)} → 一阶导数噪声标准差 √2·σ = ${s1}（理想信号峰值 ${maxSigD1.toFixed(1)}），` +
    `二阶导数噪声标准差 √6·σ = ${s2}（理想双脉冲幅值 ±${maxSigD2.toFixed(1)}）。`;
  }

  root.querySelectorAll('[data-dn1-edge]').forEach(btn => {
   btn.addEventListener('click', () => {
    edgeKind = btn.dataset.dn1Edge;
    root.querySelectorAll('[data-dn1-edge]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    render();
   });
  });

  root.querySelectorAll('[data-dn1-preset]').forEach(btn => {
   btn.addEventListener('click', () => {
    const inp = g(root, 'dn1-sigma');
    inp.value = String(btn.dataset.dn1Preset);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
   });
  });

  g(root, 'dn1-reseed').addEventListener('click', () => {
   seed = (seed + 7919) >>> 0;
   resampleNoise();
   render();
  });

  onControls(root, render);
  render();
 };

 /* =========================================================================
    10-2.1 基本全局迭代阈值分步推演交互实验 (basic-global-threshold-lab)
    ========================================================================= */
 initializers['basic-global-threshold-lab'] = async section => {
  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:8px;align-items:center">` +
   `<button id="bgt-use-std" type="button" class="primary">使用课本标准指纹图</button>` +
   `<button id="bgt-upload-btn" type="button">上传本地图片（自动转灰度）</button>` +
   `<input id="bgt-file" type="file" accept="image/*" style="display:none">` +
   `<span style="width:1px;height:22px;background:#d5dfd9;margin:0 2px"></span>` +
   `<button id="bgt-first" type="button">⏮ 初值 T₀</button>` +
   `<button id="bgt-prev" type="button">◀ 上一步</button>` +
   `<button id="bgt-next" type="button" class="primary">下一步 ▶</button>` +
   `<button id="bgt-auto" type="button">▶ 自动迭代</button>` +
   `</div>` +
   `<div id="bgt-steps-bar" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:7px 0 9px;font-size:12.5px;color:#465a52"></div>` +
   `<div class="image-pair">` +
   figure('bgt-cv-orig', '① 输入灰度图像 f(x, y)', '默认采用课本标准含噪指纹图，也可上传任意彩色或灰度图片（自动按亮度转换为 0～255 灰度图）。') +
   figure('bgt-cv-bin', '② 当前阈值 Tₖ 二值分割结果', '像素灰度 f(x, y) > Tₖ 判为亮区（白 255），f(x, y) ≤ Tₖ 判为暗区（黑 0）。') +
   `</div>` +
   `<div style="margin-top:10px">` +
   figure('bgt-cv-hist', '③ 当前步灰度直方图分组（左蓝 ≤ Tₖ / 右红 > Tₖ）、两侧均值 m₁, m₂ 与新阈值 Tₖ₊₁',
    '蓝色直方柱为阈值左侧像素组 G₁（均值 m₁），红色直方柱为阈值右侧像素组 G₂（均值 m₂）；绿色竖线标出两均值正中间的新阈值 Tₖ₊₁ = (m₁ + m₂) / 2。') +
   `</div>` +
   `<div class="result-strip" id="bgt-info"></div>`
  );

  const cvOrig = g(root, 'bgt-cv-orig'), cvBin = g(root, 'bgt-cv-bin'), cvHist = g(root, 'bgt-cv-hist');
  let img = null; // { w, h, gray: Float32Array, hist: Uint32Array, label: string }
  let steps = [];
  let curStep = 0;
  let timer = 0;

  function stopAuto() {
   if (timer) { clearInterval(timer); timer = 0; }
   g(root, 'bgt-auto').textContent = '▶ 自动迭代';
  }

  function buildIterations(w, h, gray, label) {
   const N = w * h;
   const hist = new Uint32Array(256);
   let sumAll = 0;
   for (let i = 0; i < N; i++) {
    const v = C.clamp(Math.round(gray[i]), 0, 255);
    hist[v]++;
    sumAll += gray[i];
   }
   const T0 = N > 0 ? sumAll / N : 127.5;
   const seq = [];
   let Tk = T0;
   for (let k = 0; k < 25; k++) {
    let sum1 = 0, n1 = 0, sum2 = 0, n2 = 0;
    for (let i = 0; i < N; i++) {
     const v = gray[i];
     if (v <= Tk) { sum1 += v; n1++; }
     else { sum2 += v; n2++; }
    }
    const m1 = n1 > 0 ? (sum1 / n1) : 0;
    const m2 = n2 > 0 ? (sum2 / n2) : 255;
    const Tnext = 0.5 * (m1 + m2);
    const diff = Math.abs(Tnext - Tk);
    const converged = diff <= 0.05 || k === 24;
    seq.push({ k, Tk, m1, m2, n1, n2, Tnext, diff, converged });
    if (converged) break;
    Tk = Tnext;
   }
   img = { w, h, gray, hist, label };
   steps = seq;
   curStep = 0;
   rebuildStepPills();
   render();
  }

  function rebuildStepPills() {
   const bar = g(root, 'bgt-steps-bar');
   bar.innerHTML = `<span>迭代步跳转（共 ${steps.length} 步收敛）：</span>` +
    steps.map((st, idx) => {
     const tag = idx === 0 ? `k=0 (初值 T₀=${st.Tk.toFixed(1)})` : (st.converged ? `k=${idx} (收敛 T=${st.Tk.toFixed(1)})` : `k=${idx} (T=${st.Tk.toFixed(1)})`);
     return `<button type="button" data-bgt-k="${idx}" style="padding:2px 9px;font-size:12px;border-radius:999px;border:1px solid #c5d4cc;cursor:pointer">${tag}</button>`;
    }).join('');
   bar.querySelectorAll('[data-bgt-k]').forEach(btn => {
    btn.addEventListener('click', () => {
     stopAuto();
     curStep = Number(btn.dataset.bgtK);
     render();
    });
   });
  }

  function paintGrayCanvas(cv, w, h, fnVal) {
   cv.width = w; cv.height = h;
   const ctx = cv.getContext('2d');
   const imd = ctx.createImageData(w, h);
   for (let i = 0; i < w * h; i++) {
    const v = fnVal(i), p = i * 4;
    imd.data[p] = v; imd.data[p + 1] = v; imd.data[p + 2] = v; imd.data[p + 3] = 255;
   }
   ctx.putImageData(imd, 0, 0);
  }

  function drawHistogram(st) {
   const HW = 760, HH = 290;
   cvHist.width = HW; cvHist.height = HH;
   const ctx = cvHist.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, HW, HH);

   const padL = 46, padR = 22, padT = 62, padB = 34;
   const pw = HW - padL - padR, ph = HH - padT - padB;
   ctx.fillStyle = '#ffffff';
   ctx.fillRect(padL, padT, pw, ph);
   ctx.strokeStyle = '#d7e2dc';
   ctx.lineWidth = 1;
   ctx.strokeRect(padL + 0.5, padT + 0.5, pw - 1, ph - 1);

   // Compute robust max bin height (cap single extreme spike slightly only if 1 bin dominates > 5x 98th percentile)
   const sorted = Array.from(img.hist).sort((a, b) => a - b);
   const p99 = sorted[253] || 1, maxH = Math.max(1, sorted[255]);
   const yCap = maxH > p99 * 2.6 && p99 > 0 ? p99 * 2.1 : maxH * 1.08;

   const xOf = gVal => padL + (C.clamp(gVal, 0, 255) / 255) * pw;
   const barW = Math.max(1.5, pw / 256 - 0.35);

   // 1. Draw histogram bars: LEFT of Tk (<= Tk) in BLUE, RIGHT of Tk (> Tk) in RED
   for (let i = 0; i < 256; i++) {
    const cnt = img.hist[i];
    if (!cnt) continue;
    const bh = Math.min(ph - 2, (cnt / yCap) * (ph - 6));
    const bx = padL + (i / 256) * pw;
    ctx.fillStyle = (i <= st.Tk) ? 'rgba(37, 99, 235, 0.80)' : 'rgba(220, 38, 38, 0.80)';
    ctx.fillRect(bx, padT + ph - bh, barW, bh);
   }

   // X-axis ticks
   ctx.fillStyle = '#475952';
   ctx.font = '11.5px Segoe UI, sans-serif';
   ctx.textAlign = 'center';
   ctx.textBaseline = 'top';
   for (const tk of [0, 50, 100, 150, 200, 255]) {
    const tx = xOf(tk);
    ctx.strokeStyle = '#9fb2aa';
    ctx.beginPath(); ctx.moveTo(tx, padT + ph); ctx.lineTo(tx, padT + ph + 4); ctx.stroke();
    ctx.fillText(String(tk), tx, padT + ph + 7);
   }

   const xm1 = xOf(st.m1), xm2 = xOf(st.m2), xTk = xOf(st.Tk), xTn = xOf(st.Tnext);

   // Midpoint bracket between m1 and m2 just above plot box
   const brY = padT - 12;
   ctx.save();
   ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
   ctx.lineWidth = 1.2;
   ctx.setLineDash([3, 3]);
   ctx.beginPath();
   ctx.moveTo(xm1, brY); ctx.lineTo(xm2, brY);
   ctx.stroke();
   ctx.restore();

   // Helper for pill badge
   function drawBadge(cx, y, text, bg, border, fg) {
    ctx.font = 'bold 11.5px Segoe UI, Microsoft YaHei, sans-serif';
    const tw = ctx.measureText(text).width + 12;
    const bx = C.clamp(cx - tw / 2, 6, HW - tw - 6);
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, y, tw, 20, 5);
    else ctx.rect(bx, y, tw, 20);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + tw / 2, y + 10.5);
    return { bx, tw };
   }

   // 2. Left mean m1 (blue dashed vertical line)
   ctx.save();
   ctx.strokeStyle = '#1d4ed8';
   ctx.lineWidth = 2.0;
   ctx.setLineDash([5, 4]);
   ctx.beginPath(); ctx.moveTo(xm1, padT - 14); ctx.lineTo(xm1, padT + ph); ctx.stroke();
   ctx.restore();
   drawBadge(xm1, 34, `左均值 m₁ = ${st.m1.toFixed(1)}`, '#eff6ff', '#3b82f6', '#1e40af');

   // 3. Right mean m2 (red dashed vertical line)
   ctx.save();
   ctx.strokeStyle = '#b91c1c';
   ctx.lineWidth = 2.0;
   ctx.setLineDash([5, 4]);
   ctx.beginPath(); ctx.moveTo(xm2, padT - 14); ctx.lineTo(xm2, padT + ph); ctx.stroke();
   ctx.restore();
   drawBadge(xm2, 34, `右均值 m₂ = ${st.m2.toFixed(1)}`, '#fef2f2', '#ef4444', '#991b1b');

   // 4. Current threshold Tk (dark slate solid line)
   ctx.strokeStyle = '#1e293b';
   ctx.lineWidth = 2.3;
   ctx.beginPath(); ctx.moveTo(xTk, padT - 34); ctx.lineTo(xTk, padT + ph); ctx.stroke();

   // 5. New threshold T_{k+1} = (m1 + m2) / 2 (emerald green solid line + movement arrow from Tk to T_{k+1})
   ctx.strokeStyle = '#059669';
   ctx.lineWidth = 2.5;
   ctx.beginPath(); ctx.moveTo(xTn, padT - 34); ctx.lineTo(xTn, padT + ph); ctx.stroke();

   if (Math.abs(xTn - xTk) > 6) {
    const ay = padT + 22, dir = xTn > xTk ? 1 : -1;
    ctx.strokeStyle = '#059669';
    ctx.fillStyle = '#059669';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(xTk, ay); ctx.lineTo(xTn - dir * 5, ay); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xTn, ay);
    ctx.lineTo(xTn - dir * 7, ay - 4);
    ctx.lineTo(xTn - dir * 7, ay + 4);
    ctx.closePath();
    ctx.fill();
   }

   // Top row badges for Tk and T_{k+1} (offset vertically if too close so they never overlap)
   const tkText = st.k === 0 ? `当前 T₀ = ${st.Tk.toFixed(1)} (全图均值)` : `当前 T_${st.k} = ${st.Tk.toFixed(1)}`;
   const tnText = `新阈值 T_${st.k + 1} = ${st.Tnext.toFixed(1)}`;
   if (Math.abs(xTn - xTk) < 155) {
    const leftFirst = xTk <= xTn;
    const spread = 82;
    const mid = 0.5 * (xTk + xTn);
    drawBadge(mid + (leftFirst ? -spread : spread), 6, tkText, '#f1f5f9', '#475569', '#0f172a');
    drawBadge(mid + (leftFirst ? spread : -spread), 6, tnText, '#ecfdf5', '#10b981', '#065f46');
   } else {
    drawBadge(xTk, 6, tkText, '#f1f5f9', '#475569', '#0f172a');
    drawBadge(xTn, 6, tnText, '#ecfdf5', '#10b981', '#065f46');
   }
  }

  function render() {
   if (!img || !steps.length) return;
   const st = steps[curStep];
   paintGrayCanvas(cvOrig, img.w, img.h, i => C.clamp(Math.round(img.gray[i]), 0, 255));
   paintGrayCanvas(cvBin, img.w, img.h, i => img.gray[i] > st.Tk ? 255 : 0);
   drawHistogram(st);

   root.querySelectorAll('[data-bgt-k]').forEach(btn => {
    const active = Number(btn.dataset.bgtK) === curStep;
    btn.style.background = active ? '#176d67' : '#f5faf7';
    btn.style.color = active ? '#ffffff' : '#1c3b35';
    btn.style.borderColor = active ? '#176d67' : '#c5d4cc';
    btn.style.fontWeight = active ? '700' : '400';
   });

   g(root, 'bgt-prev').disabled = curStep === 0;
   g(root, 'bgt-first').disabled = curStep === 0;
   g(root, 'bgt-next').disabled = curStep >= steps.length - 1;

   const N = img.w * img.h;
   const p1 = ((st.n1 / Math.max(1, N)) * 100).toFixed(1);
   const p2 = ((st.n2 / Math.max(1, N)) * 100).toFixed(1);
   g(root, 'bgt-info').textContent =
    `图像：${img.label}｜第 k = ${st.k} 步：当前阈值 T_${st.k} = ${st.Tk.toFixed(2)}${st.k === 0 ? '（全图平均灰度）' : ''} → ` +
    `左侧蓝色组 (≤ T_${st.k}，占 ${p1}%) 均值 m₁ = ${st.m1.toFixed(2)}，右侧红色组 (> T_${st.k}，占 ${p2}%) 均值 m₂ = ${st.m2.toFixed(2)} → ` +
    `新阈值 T_${st.k + 1} = (m₁ + m₂) / 2 = ${st.Tnext.toFixed(2)}（|T_${st.k + 1} − T_${st.k}| = ${st.diff.toFixed(3)}${st.converged ? '，已收敛稳定' : '，点击“下一步”继续更新'}）。`;
   root.dataset.ready = 'true';
  }

  async function loadStandardFingerprint() {
   stopAuto();
   const loaded = await imageData('ch10-2-fingerprint', 340);
   const gray = new Float32Array(loaded.w * loaded.h);
   for (let i = 0; i < gray.length; i++) gray[i] = loaded.gray[i];
   buildIterations(loaded.w, loaded.h, gray, '课本标准指纹图');
  }

  g(root, 'bgt-use-std').addEventListener('click', () => { loadStandardFingerprint(); });
  g(root, 'bgt-upload-btn').addEventListener('click', () => { g(root, 'bgt-file').click(); });
  g(root, 'bgt-file').addEventListener('change', ev => {
   const file = ev.target.files && ev.target.files[0];
   if (!file) return;
   stopAuto();
   const url = URL.createObjectURL(file);
   const im = new Image();
   im.onload = () => {
    const maxDim = 340;
    const scale = Math.min(1, maxDim / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
    const w = Math.max(8, Math.round((im.naturalWidth || 256) * scale));
    const h = Math.max(8, Math.round((im.naturalHeight || 256) * scale));
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(im, 0, 0, w, h);
    const rgba = tctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
     const p = i * 4;
     gray[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
    }
    URL.revokeObjectURL(url);
    buildIterations(w, h, gray, `上传图片 (${file.name})`);
   };
   im.onerror = () => { URL.revokeObjectURL(url); };
   im.src = url;
   ev.target.value = '';
  });

  g(root, 'bgt-first').addEventListener('click', () => { stopAuto(); curStep = 0; render(); });
  g(root, 'bgt-prev').addEventListener('click', () => { stopAuto(); if (curStep > 0) { curStep--; render(); } });
  g(root, 'bgt-next').addEventListener('click', () => { stopAuto(); if (curStep < steps.length - 1) { curStep++; render(); } });
  g(root, 'bgt-auto').addEventListener('click', () => {
   if (timer) { stopAuto(); return; }
   if (curStep >= steps.length - 1) curStep = 0;
   render();
   g(root, 'bgt-auto').textContent = '⏸ 暂停演示';
   timer = setInterval(() => {
    if (curStep < steps.length - 1) {
     curStep++;
     render();
    } else {
     stopAuto();
    }
   }, 950);
  });

  await loadStandardFingerprint();
 };

 /* =========================================================================
    10-2.1A Otsu 局部三阈值标签切换实验：局部图、直方图切分线与组内/组间方差 (otsu-lena-local-lab)
    ========================================================================= */
 initializers['otsu-lena-local-lab'] = async section => {
  const S = 24, ROI_X = 108, ROI_Y = 146; // Lenna 512×512 帽檐明暗交界局部区域（左暗背景 ~78，右亮帽檐 ~165~210）
  const CASES = [
   { key: 'low', T: 78, label: '阈值偏低（T = 78）', note: '切分线落入左侧暗峰内部，将大片暗背景混入亮组 C₂，导致亮组方差 σ₂² 激增，组内方差很大、组间方差很小。' },
   { key: 'mid', T: 125, label: '阈值适中（T = 125）', note: '切分线恰好落在暗背景与亮帽檐两簇之间的谷区，暗组与亮组内部各自紧凑（组内方差最小），且两组均值差距显著（组间方差最大）。' },
   { key: 'high', T: 174, label: '阈值偏高（T = 174）', note: '切分线落入右侧亮峰内部，把大半亮帽檐像素划给暗组 C₁，导致暗组方差 σ₁² 激增，组内方差显著变大、组间方差明显变小。' }
  ];
  let curIdx = 1; // 默认展示“阈值适中（T = 125）”，方便向两侧切换对比

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:center">` +
   `<div class="control" style="min-width:auto">` +
   `<span>候选切分点（点击标签切换）</span>` +
   `<div class="tabs" style="margin:0;gap:0">` +
   CASES.map((c, idx) => {
    const rad = idx === 0 ? '4px 0 0 4px' : (idx === CASES.length - 1 ? '0 4px 4px 0' : '0');
    const ml = idx === 0 ? '0' : '-1px';
    return `<button type="button" data-oll-idx="${idx}" aria-pressed="${idx === curIdx}" style="border-radius:${rad};margin-left:${ml}">${c.label}</button>`;
   }).join('') +
   `</div></div></div>` +
   `<div class="image-pair">` +
   figure('oll-patch', '① Lenna 帽檐局部灰度图及两组切分情况', '上方展示局部原图（含全图取样位置），下方展示按当前阈值切分出的暗组 C₁（≤ T，蓝框）与亮组 C₂（> T，红框）及其组内统计量。') +
   figure('oll-hist', '② 局部直方图（含切分线 T）与组内/组间方差', '直方图以阈值 T 为界分为暗组（蓝）与亮组（红），并标出两组均值 μ₁、μ₂ 与固定全局均值 μ_G，下方对比组内方差 σ²_W 与组间方差 σ²_B。') +
   `</div>` +
   `<div class="result-strip" id="oll-info"></div>`
  );

  const cvPatch = g(root, 'oll-patch'), cvHist = g(root, 'oll-hist');
  const loaded = await imageData('ch10-2-lenna', 600); // 保持 512×512 原始像素
  const N = S * S;
  const patch = new Int32Array(N);
  for (let r = 0; r < S; r++) {
   for (let c = 0; c < S; c++) {
    patch[r * S + c] = C.clamp(Math.round(loaded.gray[(ROI_Y + r) * loaded.w + (ROI_X + c)]), 0, 255);
   }
  }

  let sumG = 0;
  for (let i = 0; i < N; i++) sumG += patch[i];
  const muG = sumG / N;
  let sumSqG = 0;
  for (let i = 0; i < N; i++) sumSqG += (patch[i] - muG) ** 2;
  const varG = sumSqG / N;

  // 32-bin histogram (bin width 8: 0..7, ..., 248..255) for clean local bimodal profile
  const NBINS = 32, BW = 8;
  const bins = new Int32Array(NBINS);
  let maxBin = 1;
  for (let i = 0; i < N; i++) {
   const b = Math.min(NBINS - 1, patch[i] >> 3);
   bins[b]++;
   if (bins[b] > maxBin) maxBin = bins[b];
  }

  function statsAt(T) {
   let n1 = 0, s1 = 0, n2 = 0, s2 = 0;
   for (let i = 0; i < N; i++) {
    const v = patch[i];
    if (v <= T) { n1++; s1 += v; } else { n2++; s2 += v; }
   }
   const P1 = n1 / N, P2 = n2 / N;
   const mu1 = n1 > 0 ? s1 / n1 : 0, mu2 = n2 > 0 ? s2 / n2 : 0;
   let v1 = 0, v2 = 0;
   for (let i = 0; i < N; i++) {
    const v = patch[i];
    if (v <= T) v1 += (v - mu1) ** 2; else v2 += (v - mu2) ** 2;
   }
   const sig1Sq = n1 > 0 ? v1 / n1 : 0, sig2Sq = n2 > 0 ? v2 / n2 : 0;
   const sigmaW = P1 * sig1Sq + P2 * sig2Sq;
   const sigmaB = P1 * (mu1 - muG) ** 2 + P2 * (mu2 - muG) ** 2;
   return { T, n1, n2, P1, P2, mu1, mu2, sig1Sq, sig2Sq, sigmaW, sigmaB };
  }
  const caseStats = CASES.map(c => ({ ...c, ...statsAt(c.T) }));

  // Build context thumbnail & 24x24 patch offscreen canvases once
  const CTX_S = 128, ctxX0 = C.clamp(ROI_X - 52, 0, loaded.w - CTX_S), ctxY0 = C.clamp(ROI_Y - 52, 0, loaded.h - CTX_S);
  const thumbCv = document.createElement('canvas');
  thumbCv.width = CTX_S; thumbCv.height = CTX_S;
  {
   const tctx = thumbCv.getContext('2d'), imd = tctx.createImageData(CTX_S, CTX_S);
   for (let r = 0; r < CTX_S; r++) {
    for (let c = 0; c < CTX_S; c++) {
     const v = C.clamp(Math.round(loaded.gray[(ctxY0 + r) * loaded.w + (ctxX0 + c)]), 0, 255);
     const p = (r * CTX_S + c) * 4;
     imd.data[p] = v; imd.data[p + 1] = v; imd.data[p + 2] = v; imd.data[p + 3] = 255;
    }
   }
   tctx.putImageData(imd, 0, 0);
  }

  function makeGroupCanvas(predFn) {
   const cv = document.createElement('canvas');
   cv.width = S; cv.height = S;
   const c2 = cv.getContext('2d'), imd = c2.createImageData(S, S);
   for (let i = 0; i < N; i++) {
    const v = patch[i], p = i * 4;
    if (predFn(v)) {
     imd.data[p] = v; imd.data[p + 1] = v; imd.data[p + 2] = v; imd.data[p + 3] = 255;
    } else {
     imd.data[p] = 241; imd.data[p + 1] = 245; imd.data[p + 2] = 243; imd.data[p + 3] = 255;
    }
   }
   c2.putImageData(imd, 0, 0);
   return cv;
  }
  const rawPatchCv = makeGroupCanvas(() => true);

  function drawPatchPanel(st) {
   const W = 420, H = 336;
   cvPatch.width = W; cvPatch.height = H;
   const ctx = cvPatch.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   // Top row: context thumbnail (left) -> zoomed 24x24 local image (right)
   const tX = 36, tY = 26, tS = 116;
   ctx.fillStyle = '#1c3039';
   ctx.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.textAlign = 'center';
   ctx.fillText('Lenna 帽檐附近视野', tX + tS / 2, 16);
   ctx.imageSmoothingEnabled = true;
   ctx.drawImage(thumbCv, tX, tY, tS, tS);
   ctx.strokeStyle = '#647a72'; ctx.lineWidth = 1;
   ctx.strokeRect(tX + 0.5, tY + 0.5, tS - 1, tS - 1);

   const sc = tS / CTX_S;
   const rx = tX + (ROI_X - ctxX0) * sc, ry = tY + (ROI_Y - ctxY0) * sc, rs = S * sc;
   ctx.strokeStyle = '#06b6d4'; ctx.lineWidth = 2;
   ctx.strokeRect(rx, ry, rs, rs);

   const pX = 216, pY = 26, pS = 116;
   ctx.fillStyle = '#1c3039';
   ctx.fillText('局部图 f(x, y)（左暗右亮）', pX + pS / 2, 16);
   ctx.imageSmoothingEnabled = false;
   ctx.drawImage(rawPatchCv, pX, pY, pS, pS);
   ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 1.4;
   ctx.strokeRect(pX + 0.5, pY + 0.5, pS - 1, pS - 1);

   ctx.save();
   ctx.strokeStyle = 'rgba(8, 145, 178, 0.45)';
   ctx.setLineDash([4, 3]);
   ctx.beginPath();
   ctx.moveTo(rx + rs, ry); ctx.lineTo(pX, pY);
   ctx.moveTo(rx + rs, ry + rs); ctx.lineTo(pX, pY + pS);
   ctx.stroke();
   ctx.restore();

   // Bottom row: split into Dark Group C1 (<= T) and Bright Group C2 (> T)
   const gY = 176, gS = 104, c1X = 42, c2X = 236;
   const c1Cv = makeGroupCanvas(v => v <= st.T);
   const c2Cv = makeGroupCanvas(v => v > st.T);

   ctx.font = 'bold 11.5px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#1d4ed8';
   ctx.fillText(`暗组 C₁（f ≤ ${st.T}）`, c1X + gS / 2, gY - 8);
   ctx.imageSmoothingEnabled = false;
   ctx.drawImage(c1Cv, c1X, gY, gS, gS);
   ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2;
   ctx.strokeRect(c1X, gY, gS, gS);

   ctx.fillStyle = '#b91c1c';
   ctx.fillText(`亮组 C₂（f > ${st.T}）`, c2X + gS / 2, gY - 8);
   ctx.drawImage(c2Cv, c2X, gY, gS, gS);
   ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
   ctx.strokeRect(c2X, gY, gS, gS);

   // Stats under each split box
   ctx.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#1e3a8a';
   ctx.fillText(`占比 P₁ = ${(st.P1 * 100).toFixed(1)}%，均值 μ₁ = ${st.mu1.toFixed(1)}`, c1X + gS / 2 + 12, gY + gS + 18);
   ctx.fillStyle = st.sig1Sq > 500 ? '#dc2626' : '#1d4ed8';
   ctx.fillText(`组内方差 σ₁² = ${st.sig1Sq.toFixed(1)}`, c1X + gS / 2 + 12, gY + gS + 36);

   ctx.fillStyle = '#7f1d1d';
   ctx.fillText(`占比 P₂ = ${(st.P2 * 100).toFixed(1)}%，均值 μ₂ = ${st.mu2.toFixed(1)}`, c2X + gS / 2 + 12, gY + gS + 18);
   ctx.fillStyle = st.sig2Sq > 900 ? '#dc2626' : '#b91c1c';
   ctx.fillText(`组内方差 σ₂² = ${st.sig2Sq.toFixed(1)}`, c2X + gS / 2 + 12, gY + gS + 36);
  }

  function drawHistPanel(st) {
   const W = 420, H = 336;
   cvHist.width = W; cvHist.height = H;
   const ctx = cvHist.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   const padL = 38, padR = 20, padT = 26, histH = 158;
   const pw = W - padL - padR;
   const xOf = gVal => padL + (C.clamp(gVal, 0, 255) / 255) * pw;

   ctx.fillStyle = '#ffffff';
   ctx.fillRect(padL, padT, pw, histH);
   ctx.strokeStyle = '#d7e2dc'; ctx.lineWidth = 1;
   ctx.strokeRect(padL + 0.5, padT + 0.5, pw - 1, histH - 1);

   // Histogram bars colored by threshold split T
   const barW = pw / NBINS;
   for (let b = 0; b < NBINS; b++) {
    const cnt = bins[b];
    if (!cnt) continue;
    const gLo = b * BW, gHi = gLo + BW - 1, gMid = gLo + 3.5;
    const bh = (cnt / maxBin) * (histH - 18);
    const bx = padL + b * barW + 0.8, by = padT + histH - bh;
    if (gHi <= st.T) ctx.fillStyle = 'rgba(37, 99, 235, 0.78)';
    else if (gLo > st.T) ctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
    else ctx.fillStyle = gMid <= st.T ? 'rgba(37, 99, 235, 0.78)' : 'rgba(220, 38, 38, 0.78)';
    ctx.fillRect(bx, by, Math.max(1, barW - 1.6), bh);
   }

   // Mean dashed markers (mu1, muG, mu2)
   function vLine(gv, col, dash, lw) {
    const x = xOf(gv);
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x, padT + 2); ctx.lineTo(x, padT + histH); ctx.stroke();
    ctx.restore();
    return x;
   }
   vLine(muG, '#64748b', [3, 3], 1.3);
   if (st.n1 > 0) vLine(st.mu1, '#1d4ed8', [4, 2], 1.5);
   if (st.n2 > 0) vLine(st.mu2, '#b91c1c', [4, 2], 1.5);

   // Bold threshold cut line T
   const xT = xOf(st.T);
   ctx.strokeStyle = '#0f172a';
   ctx.lineWidth = 2.4;
   ctx.beginPath(); ctx.moveTo(xT, padT - 4); ctx.lineTo(xT, padT + histH + 2); ctx.stroke();

   ctx.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.textAlign = 'center';
   ctx.fillStyle = '#0f172a';
   ctx.fillText(`切分线 T = ${st.T}`, C.clamp(xT, padL + 42, padL + pw - 42), 15);

   // Grayscale axis ticks
   ctx.font = '10.5px Segoe UI, sans-serif';
   ctx.fillStyle = '#475569';
   for (const tk of [0, 50, 100, 150, 200, 255]) {
    const tx = xOf(tk);
    ctx.fillText(String(tk), tx, padT + histH + 13);
   }
   ctx.font = '10.5px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillText(`全局均值 μ_G = ${muG.toFixed(1)}（固定灰虚线）`, padL + pw / 2, padT + histH + 28);

   // Lower card: calculated Within-group Variance vs Between-group Variance bars
   const cY = 224, cH = 100;
   ctx.fillStyle = '#f4f8f6';
   ctx.strokeStyle = '#cbd9d2';
   ctx.lineWidth = 1;
   ctx.beginPath();
   if (ctx.roundRect) ctx.roundRect(18, cY, W - 36, cH, 8);
   else ctx.rect(18, cY, W - 36, cH);
   ctx.fill(); ctx.stroke();

   const barX = 166, barMaxW = 168;
   ctx.textAlign = 'left';
   ctx.font = 'bold 11.5px Segoe UI, Microsoft YaHei, sans-serif';

   // Row 1: Within-group variance
   ctx.fillStyle = '#1e3a8a';
   ctx.fillText('组内方差 σ²_W（越小越好）', 28, cY + 26);
   ctx.fillStyle = '#e2e8f0';
   ctx.fillRect(barX, cY + 16, barMaxW, 13);
   ctx.fillStyle = '#2563eb';
   ctx.fillRect(barX, cY + 16, barMaxW * C.clamp(st.sigmaW / varG, 0, 1), 13);
   ctx.textAlign = 'right';
   ctx.fillStyle = '#1d4ed8';
   ctx.fillText(st.sigmaW.toFixed(1), W - 26, cY + 26);

   // Row 2: Between-group variance
   ctx.textAlign = 'left';
   ctx.fillStyle = '#991b1b';
   ctx.fillText('组间方差 σ²_B（越大越好）', 28, cY + 56);
   ctx.fillStyle = '#e2e8f0';
   ctx.fillRect(barX, cY + 46, barMaxW, 13);
   ctx.fillStyle = '#dc2626';
   ctx.fillRect(barX, cY + 46, barMaxW * C.clamp(st.sigmaB / varG, 0, 1), 13);
   ctx.textAlign = 'right';
   ctx.fillStyle = '#b91c1c';
   ctx.fillText(st.sigmaB.toFixed(1), W - 26, cY + 56);

   // Row 3: Sum = total variance
   ctx.textAlign = 'center';
   ctx.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#334155';
   ctx.fillText(`σ²_W + σ²_B = ${st.sigmaW.toFixed(1)} + ${st.sigmaB.toFixed(1)} = ${varG.toFixed(1)}（局部总方差 σ²_G 恒定）`, W / 2, cY + 84);
  }

  function render() {
   const st = caseStats[curIdx];
   root.querySelectorAll('[data-oll-idx]').forEach((btn, idx) => {
    btn.setAttribute('aria-pressed', idx === curIdx ? 'true' : 'false');
   });
   drawPatchPanel(st);
   drawHistPanel(st);
   g(root, 'oll-info').textContent =
    `${st.label}｜暗组均值 μ₁ = ${st.mu1.toFixed(1)}（σ₁² = ${st.sig1Sq.toFixed(1)}），亮组均值 μ₂ = ${st.mu2.toFixed(1)}（σ₂² = ${st.sig2Sq.toFixed(1)}） → ` +
    `组内方差 σ²_W = ${st.sigmaW.toFixed(1)}，组间方差 σ²_B = ${st.sigmaB.toFixed(1)}。${st.note}`;
   root.dataset.ready = 'true';
  }

  root.querySelectorAll('[data-oll-idx]').forEach(btn => {
   btn.addEventListener('click', () => {
    curIdx = Number(btn.dataset.ollIdx) || 0;
    render();
   });
  });

  render();
 };

 /* =========================================================================
    10-2.1B Otsu 全图阈值扫描与组内/组间方差关系实验 (otsu-patch-variance-lab)
    ========================================================================= */
 initializers['otsu-patch-variance-lab'] = async section => {
  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('opv-src', '测试图像', [
    ['ch10-2-lenna', 'Lenna 标准图像（默认）'],
    ['ch10-2-wiki-otsu-house', 'Wikipedia Otsu 示例图（半木结构建筑）'],
    ['C10-2-043-01', '课本聚合物囊泡显微图'],
    ['ch10-2-fingerprint', '课本标准指纹图']
   ], 'ch10-2-lenna') +
   range('opv-th', '候选阈值 T', 1, 254, 1, 109) +
   `<button id="opv-play-btn" type="button" class="primary">▶ 播放扫描</button>` +
   `<button id="opv-best-btn" type="button">跳至最优阈值 T*</button>` +
   `</div>` +
   `<div class="image-pair">` +
   figure('opv-orig', '① 输入灰度原图 f(x, y)') +
   figure('opv-seg', '② 按当前阈值 T 的整体二值分割图（黑：f ≤ T，白：f > T）', ' ') +
   `</div>` +
   `<div style="margin-top:10px">` +
   figure('opv-cv-chart', '③ 组内方差 σ²_W(T) 与组间方差 σ²_B(T) 随阈值 T 的变化曲线',
    '蓝线为组内方差 σ²_W(T)（越小越好），红线为组间方差 σ²_B(T)（越大越好），上方水平虚线为恒定的全图总方差 σ²_G。可直接点击或拖动曲线图切换阈值 T。') +
   `</div>` +
   `<div class="result-strip" id="opv-info"></div>`
  );

  const cvOrig = g(root, 'opv-orig'), cvSeg = g(root, 'opv-seg'), cvChart = g(root, 'opv-cv-chart');
  const playBtn = g(root, 'opv-play-btn'), thInput = g(root, 'opv-th');
  const segCap = cvSeg.closest('figure')?.querySelector('figcaption');

  let curKey = '', curIm = null, serial = 0;
  let curveStats = [], muG = 0, varG = 1, bestT = 120, bestTs = [120], tStart = 1, tEnd = 254;
  const visited = new Uint8Array(256);
  let prevT = 109, timer = null;

  function stopPlay() {
   if (timer) { clearInterval(timer); timer = null; }
   playBtn.textContent = '▶ 播放扫描';
  }

  function buildImageStats(im) {
   const { w, h, gray } = im, N = w * h;
   const u8 = new Uint8Array(N), hist = new Float64Array(256);
   for (let i = 0; i < N; i++) {
    const v = C.clamp(Math.round(gray[i]), 0, 255);
    u8[i] = v;
    hist[v]++;
   }
   im.u8 = u8;

   let sumG = 0, sumSqG = 0, lo = 255, hi = 0;
   for (let i = 0; i < 256; i++) {
    if (hist[i] > 0) { if (i < lo) lo = i; if (i > hi) hi = i; }
    const p = hist[i] / N;
    sumG += i * p;
    sumSqG += i * i * p;
   }
   muG = sumG;
   varG = Math.max(1e-6, sumSqG - muG * muG);
   tStart = C.clamp(lo, 1, 253);
   tEnd = C.clamp(hi - 1, tStart + 1, 254);

   curveStats = new Array(256);
   let cN = 0, cS = 0, cSq = 0;
   let bestSb = -1;
   bestTs = [];
   const totS = sumG * N, totSq = sumSqG * N;

   for (let t = 0; t < 256; t++) {
    const cnt = hist[t];
    cN += cnt;
    cS += t * cnt;
    cSq += t * t * cnt;
    const n1 = cN, n2 = N - cN;
    const P1 = n1 / N, P2 = n2 / N;
    const mu1 = n1 > 0 ? cS / n1 : 0;
    const mu2 = n2 > 0 ? (totS - cS) / n2 : 0;
    const sig1Sq = n1 > 0 ? Math.max(0, cSq / n1 - mu1 * mu1) : 0;
    const sig2Sq = n2 > 0 ? Math.max(0, (totSq - cSq) / n2 - mu2 * mu2) : 0;
    const sigmaW = P1 * sig1Sq + P2 * sig2Sq;
    const sigmaB = P1 * (mu1 - muG) ** 2 + P2 * (mu2 - muG) ** 2;
    curveStats[t] = { T: t, n1, n2, P1, P2, mu1, mu2, sig1Sq, sig2Sq, sigmaW, sigmaB };
    if (t >= 1 && t <= 254 && n1 > 0 && n2 > 0) {
     if (sigmaB > bestSb + 1e-9) { bestSb = sigmaB; bestTs = [t]; }
     else if (Math.abs(sigmaB - bestSb) <= 1e-9) { bestTs.push(t); }
    }
   }
   bestT = bestTs.length ? Math.round(bestTs.reduce((a, b) => a + b, 0) / bestTs.length) : 128;
  }

  function drawVarianceChart(st) {
   const W = 760, H = 250;
   cvChart.width = W; cvChart.height = H;
   const ctx = cvChart.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   const padL = 58, padR = 24, padT = 26, padB = 34;
   const pw = W - padL - padR, ph = H - padT - padB;
   ctx.fillStyle = '#ffffff';
   ctx.fillRect(padL, padT, pw, ph);
   ctx.strokeStyle = '#d7e2dc';
   ctx.lineWidth = 1;
   ctx.strokeRect(padL + 0.5, padT + 0.5, pw - 1, ph - 1);

   const yMax = varG * 1.13;
   const xOf = t => padL + (C.clamp(t, 0, 255) / 255) * pw;
   const yOf = v => padT + ph - (C.clamp(v, 0, yMax) / yMax) * ph;

   // Horizontal constant total variance line sigma_G^2
   const yTot = yOf(varG);
   ctx.save();
   ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
   ctx.lineWidth = 1.2;
   ctx.setLineDash([4, 3]);
   ctx.beginPath(); ctx.moveTo(padL, yTot); ctx.lineTo(padL + pw, yTot); ctx.stroke();
   ctx.restore();
   ctx.fillStyle = '#475569';
   ctx.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.textAlign = 'right';
   ctx.textBaseline = 'bottom';
   ctx.fillText(`全图总方差 σ²_G = ${varG.toFixed(1)}（σ²_W + σ²_B 恒等于此常数）`, padL + pw - 8, yTot - 3);

   // Axes ticks
   ctx.fillStyle = '#475952';
   ctx.font = '11px Segoe UI, sans-serif';
   ctx.textAlign = 'center';
   ctx.textBaseline = 'top';
   for (const tk of [0, 50, 100, 150, 200, 255]) {
    const tx = xOf(tk);
    ctx.strokeStyle = '#9fb2aa';
    ctx.beginPath(); ctx.moveTo(tx, padT + ph); ctx.lineTo(tx, padT + ph + 4); ctx.stroke();
    ctx.fillText(String(tk), tx, padT + ph + 6);
   }
   ctx.textAlign = 'right';
   ctx.textBaseline = 'middle';
   for (const yv of [0, Math.round(varG * 0.5), Math.round(varG)]) {
    ctx.fillText(String(yv), padL - 6, yOf(yv));
   }

   // 1. Pre-drawn subtle gray dashed full guide curves across valid non-empty range [tStart..tEnd]
   function strokeGuide(getter) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let t = tStart; t <= tEnd; t++) {
     const px = xOf(t), py = yOf(getter(curveStats[t]));
     if (t === tStart) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
   }
   strokeGuide(d => d.sigmaW);
   strokeGuide(d => d.sigmaB);

   // 2. Solid swept blue & red curves for visited thresholds
   function strokeVisited(getter, col) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    let pen = false;
    for (let t = tStart; t <= tEnd; t++) {
     if (visited[t]) {
      const px = xOf(t), py = yOf(getter(curveStats[t]));
      if (!pen) { ctx.moveTo(px, py); pen = true; }
      else ctx.lineTo(px, py);
     } else {
      pen = false;
     }
    }
    ctx.stroke();
   }
   strokeVisited(d => d.sigmaW, '#2563eb');
   strokeVisited(d => d.sigmaB, '#dc2626');

   // Optimal T* subtle vertical marker
   const xBest = xOf(bestT);
   ctx.save();
   ctx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
   ctx.lineWidth = 1.2;
   ctx.setLineDash([3, 3]);
   ctx.beginPath(); ctx.moveTo(xBest, padT); ctx.lineTo(xBest, padT + ph); ctx.stroke();
   ctx.restore();
   ctx.fillStyle = '#0f766e';
   ctx.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.textAlign = 'center';
   ctx.textBaseline = 'bottom';
   ctx.fillText(`T* = ${bestT}`, xBest, padT - 3);

   // 3. Current threshold vertical cursor & live dots
   const cx = xOf(st.T), yW = yOf(st.sigmaW), yB = yOf(st.sigmaB);
   ctx.strokeStyle = '#1e293b';
   ctx.lineWidth = 1.6;
   ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ph); ctx.stroke();

   for (const [py, fillCol] of [[yW, '#2563eb'], [yB, '#dc2626']]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fillCol;
    ctx.beginPath(); ctx.arc(cx, py, 4.0, 0, Math.PI * 2); ctx.fill();
   }

   const onRight = cx < padL + pw * 0.66;
   const lx = onRight ? cx + 9 : cx - 9;
   ctx.textAlign = onRight ? 'left' : 'right';
   ctx.textBaseline = 'middle';
   ctx.font = 'bold 11.5px Segoe UI, Microsoft YaHei, sans-serif';
   const sep = Math.abs(yW - yB) < 18 ? 10 : 0;
   const wOff = yW <= yB ? -sep : sep;
   const bOff = yW <= yB ? sep : -sep;
   ctx.fillStyle = '#1d4ed8';
   ctx.fillText(`组内 σ²_W(${st.T}) = ${st.sigmaW.toFixed(1)}`, lx, C.clamp(yW + wOff, padT + 12, padT + ph - 12));
   ctx.fillStyle = '#b91c1c';
   ctx.fillText(`组间 σ²_B(${st.T}) = ${st.sigmaB.toFixed(1)}`, lx, C.clamp(yB + bOff, padT + 12, padT + ph - 12));
  }

  function renderFrame() {
   if (!curIm) return;
   const T = C.clamp(Math.round(num(root, 'opv-th')), 1, 254);
   const lo = Math.min(prevT, T), hi = Math.max(prevT, T);
   for (let t = lo; t <= hi; t++) visited[t] = 1;
   prevT = T;

   const { w, h, u8 } = curIm, N = w * h;
   const bin = new Float64Array(N);
   for (let i = 0; i < N; i++) bin[i] = u8[i] > T ? 255 : 0;
   paint(cvSeg, bin, w, h);

   const st = curveStats[T];
   if (segCap) {
    segCap.textContent = `T = ${T} ｜ 暗组 (≤ T) 占 ${(st.P1 * 100).toFixed(1)}%（μ₁ = ${st.mu1.toFixed(1)}），亮组 (> T) 占 ${(st.P2 * 100).toFixed(1)}%（μ₂ = ${st.mu2.toFixed(1)}）`;
   }
   drawVarianceChart(st);

   const assetMeta = (window.BOOK_ASSETS && window.BOOK_ASSETS[curKey]) || {};
   const isOpt = bestTs.includes(T);
   let html =
    `候选阈值 T = ${T}${isOpt ? `（已达最优阈值 T* = ${bestT}，组内方差谷底与组间方差峰值精确重合！）` : `（本图最优阈值 T* = ${bestT}）`} ｜ ` +
    `组内方差 σ²_W = ${st.sigmaW.toFixed(1)}，组间方差 σ²_B = ${st.sigmaB.toFixed(1)}，二者相加 = ${(st.sigmaW + st.sigmaB).toFixed(1)} ≡ 全图总方差 σ²_G。`;
   if (assetMeta.sourceUrl) {
    html += ` <span style="opacity:0.86">（测试图来源：<a href="${assetMeta.sourceUrl}" target="_blank" rel="noopener">${assetMeta.sourceName || 'Wikimedia Commons'}</a>）</span>`;
   }
   g(root, 'opv-info').innerHTML = html;
   finish(root, bin);
  }

  async function onSourceOrControlChange(ev) {
   const srcKey = value(root, 'opv-src');
   if (srcKey !== curKey || !curIm) {
    stopPlay();
    const run = ++serial;
    const loaded = await imageData(srcKey, 360);
    if (run !== serial) return;
    curKey = srcKey;
    curIm = loaded;
    paint(cvOrig, loaded.gray, loaded.w, loaded.h);
    buildImageStats(loaded);
    visited.fill(0);
    for (let t = tStart; t <= bestT; t++) visited[t] = 1;
    thInput.value = String(bestT);
    const valSpan = thInput.parentElement?.querySelector('output, .val');
    if (valSpan) valSpan.textContent = String(bestT);
    prevT = bestT;
   } else if (ev && ev.target === thInput) {
    stopPlay();
   }
   renderFrame();
  }

  function setSliderT(newT) {
   const clamped = C.clamp(Math.round(newT), 1, 254);
   thInput.value = String(clamped);
   thInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  playBtn.addEventListener('click', () => {
   if (timer) { stopPlay(); return; }
   visited.fill(0);
   let curT = tStart;
   visited[curT] = 1;
   prevT = curT;
   thInput.value = String(curT);
   const outEl = thInput.parentElement?.querySelector('output');
   if (outEl) outEl.textContent = String(curT);
   renderFrame();

   playBtn.textContent = '⏸ 暂停扫描';
   timer = setInterval(() => {
    curT += 3;
    if (curT >= tEnd) {
     curT = tEnd;
     stopPlay();
    }
    thInput.value = String(curT);
    const o2 = thInput.parentElement?.querySelector('output');
    if (o2) o2.textContent = String(curT);
    renderFrame();
   }, 45);
  });

  g(root, 'opv-best-btn').addEventListener('click', () => {
   stopPlay();
   setSliderT(bestT);
  });

  // Direct click/drag scrubbing on variance chart canvas
  cvChart.style.cursor = 'ew-resize';
  let chartDrag = false;
  function scrubChart(e) {
   const rect = cvChart.getBoundingClientRect();
   const padL = 58, padR = 24, W = 760;
   const xCanvas = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
   const frac = (xCanvas - padL) / (W - padL - padR);
   stopPlay();
   setSliderT(1 + frac * 253);
  }
  cvChart.addEventListener('pointerdown', e => {
   chartDrag = true;
   try { cvChart.setPointerCapture(e.pointerId); } catch {}
   scrubChart(e);
  });
  cvChart.addEventListener('pointermove', e => { if (chartDrag) scrubChart(e); });
  const endChartDrag = () => { chartDrag = false; };
  cvChart.addEventListener('pointerup', endChartDrag);
  cvChart.addEventListener('pointercancel', endChartDrag);

  onControls(root, onSourceOrControlChange);
  await onSourceOrControlChange();
 };

 // ==================== 10-2.2 连通域 q 内双盆地受限膨胀判坝交互实验 ====================
 initializers['watershed-dam-dilation-lab'] = async section => {
  const GW = 25, GH = 15, N = GW * GH;
  // Construct hourglass connected component q containing left basin C1 and right basin C2 (matching Gonzalez Fig. 10.55)
  const inQ = new Uint8Array(N), initC1 = new Uint8Array(N), initC2 = new Uint8Array(N);
  for (let y = 0; y < GH; y++) {
   for (let x = 0; x < GW; x++) {
    const d1 = Math.hypot((x - 6.2) / 5.4, (y - 7.2) / 5.8);
    const d2 = Math.hypot((x - 18.2) / 5.6, (y - 7.0) / 6.0);
    const neck = (x >= 9 && x <= 15 && y >= 4 && y <= 10);
    if (d1 <= 1.0 || d2 <= 1.0 || neck) inQ[y * GW + x] = 1;
    if (Math.hypot((x - 5.8) / 3.2, (y - 7.2) / 3.9) <= 1.0) initC1[y * GW + x] = 1;
    if (Math.hypot((x - 18.5) / 3.4, (y - 7.0) / 4.1) <= 1.0) initC2[y * GW + x] = 1;
   }
  }
  // Precompute steps k = 0..4 of 3x3 constrained dilation inside q with dam building
  const MAXK = 4, frames = [];
  let c1 = Uint8Array.from(initC1), c2 = Uint8Array.from(initC2), dam = new Uint8Array(N);
  frames.push({ c1: Uint8Array.from(c1), c2: Uint8Array.from(c2), dam: Uint8Array.from(dam), d1Only: new Uint8Array(N), d2Only: new Uint8Array(N), overlap: new Uint8Array(N), newDamCount: 0 });
  const dilate3x3InQ = src => {
   const out = new Uint8Array(N);
   for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    if (!inQ[i] || dam[i]) continue;
    let hit = 0;
    for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1; dx++) {
     const nx = x + dx, ny = y + dy;
     if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && src[ny * GW + nx]) { hit = 1; break; }
    }
    if (hit) out[i] = 1;
   }
   return out;
  };
  for (let k = 1; k <= MAXK; k++) {
   const d1 = dilate3x3InQ(c1), d2 = dilate3x3InQ(c2);
   const nextC1 = Uint8Array.from(c1), nextC2 = Uint8Array.from(c2), nextDam = Uint8Array.from(dam);
   const d1Only = new Uint8Array(N), d2Only = new Uint8Array(N), overlap = new Uint8Array(N);
   let newDamCount = 0;
   for (let i = 0; i < N; i++) {
    if (!inQ[i] || dam[i]) continue;
    if (d1[i] && d2[i]) {
     overlap[i] = 1; nextDam[i] = 1; newDamCount++;
    } else if (d1[i] && !c1[i]) {
     // Also check if adding i to C1 would directly 8-touch C2!
     const x = i % GW, y = (i / GW) | 0;
     let touch2 = false;
     for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && c2[ny * GW + nx]) touch2 = true;
     }
     if (touch2) { overlap[i] = 1; nextDam[i] = 1; newDamCount++; }
     else { d1Only[i] = 1; nextC1[i] = 1; }
    } else if (d2[i] && !c2[i]) {
     const x = i % GW, y = (i / GW) | 0;
     let touch1 = false;
     for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && nextC1[ny * GW + nx]) touch1 = true;
     }
     if (touch1) { overlap[i] = 1; nextDam[i] = 1; newDamCount++; }
     else { d2Only[i] = 1; nextC2[i] = 1; }
    }
   }
   c1 = nextC1; c2 = nextC2; dam = nextDam;
   frames.push({ c1: Uint8Array.from(c1), c2: Uint8Array.from(c2), dam: Uint8Array.from(dam), d1Only, d2Only, overlap, newDamCount });
  }

  const r = mount(section,
   `<div class="controls">${range('wdd-step', '受限 3×3 膨胀步数 k', 0, MAXK, 1, 2)}<button id="wdd-play" type="button" class="primary">▶ 播放膨胀判坝过程</button></div>` +
   `<div class="image-pair">` +
    `${figure('wdd-state', '① 连通域 q 内的盆地扩张与分水坝（点击格子查看 3×3 邻域）', '深蓝/浅蓝为 C₁，深绿/浅绿为 C₂，灰色为 q 内待淹像素，红叉格 ☒ 为构筑的单像素分水坝。')}` +
    `${figure('wdd-test', '② 本步两侧 3×3 膨胀前沿相交判定', '蓝框为 (C₁⊕B)∩q 新前沿，绿框为 (C₂⊕B)∩q 新前沿；两者同时覆盖的重叠像素即刻筑为堤坝 ☒。')}` +
   `</div><div class="result-strip" id="wdd-info"></div>`
  );
  let probe = { x: 12, y: 7 }, timer = null;
  const CS = 17, PAD = 14, CW = GW * CS + PAD * 2, CH = GH * CS + PAD * 2;
  function drawGrid(canvas, mode, k) {
   canvas.width = CW; canvas.height = CH;
   const ctx = canvas.getContext('2d'), f = frames[k], prev = frames[Math.max(0, k - 1)];
   ctx.fillStyle = '#fbfcfa'; ctx.fillRect(0, 0, CW, CH);
   for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, px = PAD + x * CS, py = PAD + y * CS;
    let fill = '#ffffff';
    if (inQ[i]) {
     if (mode === 'state') {
      if (f.dam[i]) fill = '#fee2e2';
      else if (k > 0 && prev.c1[i]) fill = '#2563eb';
      else if (f.c1[i]) fill = '#93c5fd';
      else if (k > 0 && prev.c2[i]) fill = '#0d9488';
      else if (f.c2[i]) fill = '#99f6e4';
      else fill = '#cbd5e1';
     } else {
      if (f.overlap[i]) fill = '#fecaca';
      else if (f.dam[i]) fill = '#f1f5f9';
      else if (f.d1Only[i]) fill = '#dbeafe';
      else if (f.d2Only[i]) fill = '#ccfbf1';
      else if (prev.c1[i]) fill = '#3b82f6';
      else if (prev.c2[i]) fill = '#14b8a6';
      else fill = '#e2e8f0';
     }
    }
    ctx.fillStyle = fill;
    ctx.fillRect(px, py, CS, CS);
    ctx.strokeStyle = inQ[i] ? '#64748b' : '#eef2f0';
    ctx.lineWidth = inQ[i] ? 0.9 : 0.5;
    ctx.strokeRect(px, py, CS, CS);
    if (f.dam[i]) {
     const isNew = f.overlap[i];
     ctx.strokeStyle = isNew ? '#dc2626' : '#991b1b';
     ctx.lineWidth = isNew ? 2.0 : 1.5;
     ctx.strokeRect(px + 1.5, py + 1.5, CS - 3, CS - 3);
     ctx.beginPath();
     ctx.moveTo(px + 2.5, py + 2.5); ctx.lineTo(px + CS - 2.5, py + CS - 2.5);
     ctx.moveTo(px + CS - 2.5, py + 2.5); ctx.lineTo(px + 2.5, py + CS - 2.5);
     ctx.stroke();
    } else if (mode === 'test' && f.d1Only[i]) {
     ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 1.4; ctx.strokeRect(px + 2, py + 2, CS - 4, CS - 4);
    } else if (mode === 'test' && f.d2Only[i]) {
     ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 1.4; ctx.strokeRect(px + 2, py + 2, CS - 4, CS - 4);
    }
   }
   // Draw outer contour of q boldly
   ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.0;
   for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x; if (!inQ[i]) continue;
    const px = PAD + x * CS, py = PAD + y * CS;
    if (y === 0 || !inQ[(y - 1) * GW + x]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + CS, py); ctx.stroke(); }
    if (y === GH - 1 || !inQ[(y + 1) * GW + x]) { ctx.beginPath(); ctx.moveTo(px, py + CS); ctx.lineTo(px + CS, py + CS); ctx.stroke(); }
    if (x === 0 || !inQ[y * GW + x - 1]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + CS); ctx.stroke(); }
    if (x === GW - 1 || !inQ[y * GW + x + 1]) { ctx.beginPath(); ctx.moveTo(px + CS, py); ctx.lineTo(px + CS, py + CS); ctx.stroke(); }
   }
   // Draw 3x3 structuring element probe box
   if (probe) {
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.0; ctx.setLineDash([4, 2]);
    ctx.strokeRect(PAD + (probe.x - 1) * CS, PAD + (probe.y - 1) * CS, CS * 3, CS * 3);
    ctx.setLineDash([]);
   }
   ctx.font = 'bold 12px Segoe UI, sans-serif';
   ctx.fillStyle = '#ffffff'; ctx.fillText('C₁', PAD + 5.1 * CS, PAD + 7.6 * CS);
   ctx.fillText('C₂', PAD + 17.8 * CS, PAD + 7.5 * CS);
   ctx.fillStyle = '#334155'; ctx.fillText('q', PAD + 11.8 * CS, PAD + 2.8 * CS);
  }
  function stopPlay() { if (timer) { clearInterval(timer); timer = null; } g(r, 'wdd-play').textContent = '▶ 播放膨胀判坝过程'; }
  function update() {
   const k = num(r, 'wdd-step'), f = frames[k], prev = frames[Math.max(0, k - 1)];
   drawGrid(g(r, 'wdd-state'), 'state', k);
   drawGrid(g(r, 'wdd-test'), 'test', k);
   const pi = probe.y * GW + probe.x;
   let pDesc = '';
   if (k > 0 && inQ[pi]) {
    let hit1 = false, hit2 = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
     const nx = probe.x + dx, ny = probe.y + dy;
     if (nx >= 0 && nx < GW && ny >= 0 && ny < GH) {
      if (prev.c1[ny * GW + nx]) hit1 = true;
      if (prev.c2[ny * GW + nx]) hit2 = true;
     }
    }
    pDesc = `｜当前橙框中心 (${probe.x},${probe.y}) 的 3×3 邻域：${hit1 && hit2 ? '同时触及上一轮 C₁ 与 C₂ → 判定为分水坝 ☒！' : hit1 ? '仅触及 C₁ → 正常并入 C₁' : hit2 ? '仅触及 C₂ → 正常并入 C₂' : '尚未触及任何盆地'}`;
   }
   const totalDam = f.dam.reduce((a, b) => a + b, 0);
   g(r, 'wdd-info').textContent = k === 0
    ? `初始状态（k = 0）：水位刚升至第 n 层，连通域 q（灰框内）同时包住了上一层互不相连的两个盆地 C₁（蓝）与 C₂（绿）。点击“播放”或向右拖动步数观察 3×3 受限膨胀判坝。`
    : `第 k = ${k} 步受限膨胀：本步新增分水坝像素 ${f.newDamCount} 个（累计筑坝 ${totalDam} 个）${pDesc}。由于堤坝像素绝不并入 C₁ 或 C₂，两侧盆地在整个 q 被填满后依然严格隔离！`;
   finish(r, [k, totalDam, f.newDamCount]);
  }
  g(r, 'wdd-play').onclick = () => {
   if (timer) { stopPlay(); return; }
   let cur = 0; const sl = g(r, 'wdd-step'); sl.value = '0'; ranges(r); update();
   g(r, 'wdd-play').textContent = '⏸ 暂停';
   timer = setInterval(() => {
    cur++; sl.value = String(cur); ranges(r); update();
    if (cur >= MAXK) stopPlay();
   }, 850);
  };
  for (const id of ['wdd-state', 'wdd-test']) {
   g(r, id).style.cursor = 'pointer';
   g(r, id).onclick = e => {
    const [cx, cy] = canvasXY(g(r, id), e);
    const gx = Math.max(1, Math.min(GW - 2, Math.floor((cx - PAD) / CS)));
    const gy = Math.max(1, Math.min(GH - 2, Math.floor((cy - PAD) / CS)));
    probe = { x: gx, y: gy }; update();
   };
  }
  g(r, 'wdd-step').addEventListener('input', () => { stopPlay(); ranges(r); update(); });
  update();
 };

 // ==================== 10-2.2 PPT P42 局部斑点梯度地形动态淹水与分水岭构建 ====================
 initializers['gradient-watershed-simple-lab'] = async section => {
  const full = await imageData('C10-2-043-01', 260);
  // Crop a clean ~104x104 sub-region containing ~5 distinct dark gel spots (top-left of electrophoresis gel, matching PPT P42!)
  const W = Math.min(104, full.w), H = Math.min(104, full.h), x0 = 6, y0 = 6;
  const subGray = new Float64Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) subGray[y * W + x] = full.gray[(y0 + y) * full.w + (x0 + x)];
  const sm = gaussianSmooth2D(subGray, W, H, 2.1);
  const sob = X.sobel(sm, W, H);
  let gMax = 1e-6;
  for (let i = 0; i < sob.mag.length; i++) if (sob.mag[i] > gMax) gMax = sob.mag[i];
  const gradNorm = Float64Array.from(sob.mag, v => (v / gMax) * 255);
  // Suppress shallow gradient ripples via H-minima (geodesic erosion reconstruction) so each dark spot is one clean basin!
  const marker = Float64Array.from(gradNorm, v => v + 22);
  const gradClean = erodeReconstruct(marker, gradNorm, W, H);
  const allOnes = new Uint8Array(W * H).fill(1);
  const minRes = regionalMinima(gradClean, allOnes, W, H);
  // Priority-flood recording arrival water level `floodLevel[i]` for every pixel & dam contact level!
  const seeds = minRes.centroids.map(c => c.pixels[0]);
  const negD = Float64Array.from(gradClean, v => -v); // X.floodMarkers expects positive d and floods -d from min to max!
  const fl = X.floodMarkers(allOnes, W, H, negD, seeds);
  // fl.cost[i] is the water elevation (in [0..255]) at which pixel i gets flooded!
  let cMin = Infinity, cMax = -Infinity;
  for (let i = 0; i < W * H; i++) {
   if (fl.cost[i] < cMin) cMin = fl.cost[i];
   if (fl.cost[i] > cMax) cMax = fl.cost[i];
  }
  const basinColors = [[56, 189, 248], [52, 211, 153], [251, 191, 36], [167, 139, 250], [244, 114, 182], [96, 165, 250], [74, 222, 128], [251, 146, 60]];

  const r = mount(section,
   `<div class="controls"><button id="gws-play" type="button" class="primary">▶ 播放淹水过程</button>${range('gws-lv', '梯度地形淹没水位（%）', 0, 100, 1, 100)}</div>` +
   `<div class="image-triple">` +
    `${figure('gws-gray', '① 局部斑点灰度图与分水线')}` +
    `${figure('gws-grad', '② 预处理后的梯度响应图 |∇f|')}` +
    `${figure('gws-3d', '③ 三维梯度地形动态淹水')} ` +
   `</div><div class="result-strip" id="gws-info"></div>`
  );
  let view = { az: -36, el: 34 }, timer = null;
  const GW = 36, GH = 36;
  function render3DFlood(waterZ) {
   const cv = g(r, 'gws-3d');
   const CW = 380, CH = 270; cv.width = CW; cv.height = CH;
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#f6f8f6'; ctx.fillRect(0, 0, CW, CH);
   const azR = view.az * Math.PI / 180, elR = view.el * Math.PI / 180;
   const cosA = Math.cos(azR), sinA = Math.sin(azR), cosE = Math.cos(elR), sinE = Math.sin(elR);
   const sXY = Math.min(CW, CH) * 0.64, sZ = Math.min(CW, CH) * 0.34, cyS = CH * 0.62;
   const proj = (gx, gy, gz) => {
    const nx = gx / (GW - 1) - 0.5, ny = gy / (GH - 1) - 0.5, nz = gz / 255 - 0.25;
    const rx = nx * cosA - ny * sinA, ry = nx * sinA + ny * cosA;
    return [CW * 0.5 + rx * sXY, cyS + ry * sinE * sXY - nz * cosE * sZ, ry * cosE + nz * sinE];
   };
   const hGrid = new Float64Array(GW * GH), lGrid = new Int32Array(GW * GH), damGrid = new Uint8Array(GW * GH);
   for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const sx = Math.min(W - 1, Math.round(gx * (W - 1) / (GW - 1)));
    const sy = Math.min(H - 1, Math.round(gy * (H - 1) / (GH - 1)));
    const idx = sy * W + sx, gi = gy * GW + gx;
    hGrid[gi] = gradClean[idx];
    lGrid[gi] = fl.cost[idx] <= waterZ ? fl.labels[idx] : 0;
    // Check 3x3 neighborhood for active dam pixel (both sides already flooded up to waterZ)
    let hasDam = 0;
    for (let dy = -1; dy <= 1 && !hasDam; dy++) for (let dx = -1; dx <= 1; dx++) {
     const xx = Math.min(W - 1, Math.max(0, sx + dx)), yy = Math.min(H - 1, Math.max(0, sy + dy));
     const j = yy * W + xx;
     if (fl.lines[j] && fl.cost[j] <= waterZ + 1.5) { hasDam = 1; break; }
    }
    damGrid[gi] = hasDam;
   }
   const quads = [];
   for (let gy = 0; gy < GH - 1; gy++) for (let gx = 0; gx < GW - 1; gx++) {
    const i00 = gy * GW + gx, i10 = i00 + 1, i11 = i00 + GW + 1, i01 = i00 + GW;
    const isDam = damGrid[i00] > 0;
    const isSub = !isDam && lGrid[i00] > 0 && hGrid[i00] <= waterZ;
    const zTer = i => isDam ? Math.max(hGrid[i], Math.min(255, waterZ + 12)) : hGrid[i];
    const p00 = proj(gx, gy, zTer(i00)), p10 = proj(gx + 1, gy, zTer(i10)), p11 = proj(gx + 1, gy + 1, zTer(i11)), p01 = proj(gx, gy + 1, zTer(i01));
    const d = (p00[2] + p10[2] + p11[2] + p01[2]) * 0.25;
    quads.push({ kind: 'terrain', isDam, isSub, d, i00, p00, p10, p11, p01 });

    // Add a translucent water-surface quad above submerged valley terrain so valley relief remains faintly visible underneath
    if (!isDam) {
     const subCnt = (lGrid[i00] > 0 && hGrid[i00] <= waterZ ? 1 : 0) +
                    (lGrid[i10] > 0 && hGrid[i10] <= waterZ ? 1 : 0) +
                    (lGrid[i11] > 0 && hGrid[i11] <= waterZ ? 1 : 0) +
                    (lGrid[i01] > 0 && hGrid[i01] <= waterZ ? 1 : 0);
     const bLbl = lGrid[i00] || lGrid[i10] || lGrid[i11] || lGrid[i01];
     if (subCnt >= 2 && bLbl > 0) {
      const w00 = proj(gx, gy, waterZ), w10 = proj(gx + 1, gy, waterZ), w11 = proj(gx + 1, gy + 1, waterZ), w01 = proj(gx, gy + 1, waterZ);
      const dw = (w00[2] + w10[2] + w11[2] + w01[2]) * 0.25 + 0.003;
      quads.push({ kind: 'water', bLbl, d: dw, i00, p00: w00, p10: w10, p11: w11, p01: w01 });
     }
    }
   }
   quads.sort((a, b) => a.d - b.d);
   for (const qd of quads) {
    const gi = qd.i00;
    if (qd.kind === 'water') {
     const bc = basinColors[(qd.bLbl - 1) % basinColors.length];
     ctx.fillStyle = `rgba(${bc[0]},${bc[1]},${bc[2]},0.30)`;
     ctx.strokeStyle = `rgba(${bc[0]},${bc[1]},${bc[2]},0.22)`;
     ctx.lineWidth = 0.5;
    } else if (qd.isDam) {
     ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#991b1b';
     ctx.lineWidth = 0.65;
    } else if (qd.isSub) {
     // Faint, desaturated terrain floor beneath the translucent water
     const u = Math.min(1, hGrid[gi] / 255);
     const bc = basinColors[(lGrid[gi] - 1) % basinColors.length];
     const tr = 196 + 44 * u, tg = 206 + 38 * u, tb = 214 + 32 * u;
     const cr = Math.round(tr * 0.84 + bc[0] * 0.16);
     const cg = Math.round(tg * 0.84 + bc[1] * 0.16);
     const cb = Math.round(tb * 0.84 + bc[2] * 0.16);
     ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
     ctx.strokeStyle = 'rgba(100,116,139,0.16)';
     ctx.lineWidth = 0.5;
    } else {
     const u = Math.min(1, hGrid[gi] / 255);
     const cr = Math.round(74 + 162 * u), cg = Math.round(88 + 142 * u), cb = Math.round(98 + 94 * u);
     ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
     ctx.strokeStyle = 'rgba(30,41,59,0.24)';
     ctx.lineWidth = 0.6;
    }
    ctx.beginPath();
    ctx.moveTo(qd.p00[0], qd.p00[1]); ctx.lineTo(qd.p10[0], qd.p10[1]);
    ctx.lineTo(qd.p11[0], qd.p11[1]); ctx.lineTo(qd.p01[0], qd.p01[1]);
    ctx.closePath(); ctx.fill(); ctx.stroke();
   }
  }
  function stopPlay() { if (timer) { clearInterval(timer); timer = null; } g(r, 'gws-play').textContent = '▶ 播放淹水过程'; }
  function update() {
   const pct = num(r, 'gws-lv');
   const waterZ = cMin + (pct / 100) * (cMax - cMin + 0.5);
   const grayOut = new Uint8ClampedArray(W * H * 4), gradOut = new Uint8ClampedArray(W * H * 4);
   let damPixels = 0;
   for (let i = 0; i < W * H; i++) {
    const gv = Math.round(subGray[i]), grv = Math.round(gradClean[i]);
    const isDam = fl.lines[i] && fl.cost[i] <= waterZ + 0.5;
    if (isDam) {
     damPixels++;
     grayOut[i * 4] = 235; grayOut[i * 4 + 1] = 38; grayOut[i * 4 + 2] = 38;
     gradOut[i * 4] = 235; gradOut[i * 4 + 1] = 38; gradOut[i * 4 + 2] = 38;
    } else {
     grayOut[i * 4] = gv; grayOut[i * 4 + 1] = gv; grayOut[i * 4 + 2] = gv;
     if (fl.cost[i] <= waterZ && pct < 100) {
      const bc = basinColors[(fl.labels[i] - 1) % basinColors.length];
      gradOut[i * 4] = Math.round(grv * 0.45 + bc[0] * 0.55);
      gradOut[i * 4 + 1] = Math.round(grv * 0.45 + bc[1] * 0.55);
      gradOut[i * 4 + 2] = Math.round(grv * 0.45 + bc[2] * 0.55);
     } else {
      gradOut[i * 4] = grv; gradOut[i * 4 + 1] = grv; gradOut[i * 4 + 2] = grv;
     }
    }
    grayOut[i * 4 + 3] = 255; gradOut[i * 4 + 3] = 255;
   }
   paint(g(r, 'gws-gray'), grayOut, W, H, null, true);
   paint(g(r, 'gws-grad'), gradOut, W, H, null, true);
   render3DFlood(waterZ);
   g(r, 'gws-info').textContent = `当前水位进度 ${pct}%｜局部斑点内部灰度均匀（梯度谷底，共 ${seeds.length} 个汇水盆地），边缘梯度呈火山口状环形高脊；随着各盆地积水上涨并在环形山脊相遇，已自动筑起红色分水坝像素 ${damPixels} 个，恰好在左图贴合出暗色凝胶斑点的闭合轮廓。`;
   finish(r, [pct, damPixels]);
  }
  bindOrbit(g(r, 'gws-3d'), () => view, v => { view = v; update(); });
  g(r, 'gws-play').onclick = () => {
   if (timer) { stopPlay(); return; }
   let cur = 0; const sl = g(r, 'gws-lv'); sl.value = '0'; ranges(r); update();
   g(r, 'gws-play').textContent = '⏸ 暂停淹水';
   timer = setInterval(() => {
    cur = Math.min(100, cur + 3); sl.value = String(cur); ranges(r); update();
    if (cur >= 100) stopPlay();
   }, 45);
  };
  g(r, 'gws-lv').addEventListener('input', () => { stopPlay(); ranges(r); update(); });
  update();
 };

 // ==================== 10-2.2 完整电泳凝胶图梯度过分割与高斯平滑交互实验 ====================
 initializers['gradient-watershed-smooth-lab'] = async section => {
  const im = await imageData('C10-2-043-01', 210);
  const W = im.w, H = im.h, allOnes = new Uint8Array(W * H).fill(1);
  const cache = new Map();
  function getSigmaState(sigma) {
   const key = sigma.toFixed(2);
   if (cache.has(key)) return cache.get(key);
   const sm = gaussianSmooth2D(im.gray, W, H, sigma);
   const mag = X.sobel(sm, W, H).mag;
   // Quantize negligible floating noise < 0.15 so flat plateaus don't create machine-epsilon artifacts
   const qMag = Float64Array.from(mag, v => Math.round(v * 4) / 4);
   const minRes = regionalMinima(qMag, allOnes, W, H);
   const ws = watershedFromMinima(allOnes, qMag, minRes.centroids, W, H);
   const st = { sm, mag, nBasins: minRes.centroids.length, ridge: ws.ridge };
   cache.set(key, st);
   return st;
  }
  const r = mount(section,
   `<div class="controls">${range('gwsm-sigma', '前置高斯平滑尺度 σ（0 = 未平滑原始过分割）', 0, 4.5, 0.5, 0)}</div>` +
   `<div class="image-triple">` +
    `${figure('gwsm-sm', '① 平滑后凝胶灰度图 G_σ * f')}` +
    `${figure('gwsm-grad', '② 梯度幅值地形 |∇(G_σ * f)|')}` +
    `${figure('gwsm-ws', '③ 分水岭分割结果（红线为分水线）')}` +
   `</div><div class="result-strip" id="gwsm-info"></div>`
  );
  function update() {
   const sigma = num(r, 'gwsm-sigma'), st = getSigmaState(sigma);
   paint(g(r, 'gwsm-sm'), st.sm, W, H);
   let gMax = 1e-6; for (let i = 0; i < st.mag.length; i++) if (st.mag[i] > gMax) gMax = st.mag[i];
   paint(g(r, 'gwsm-grad'), Float64Array.from(st.mag, v => 255 * v / gMax), W, H);
   const out = new Uint8ClampedArray(W * H * 4);
   for (let i = 0; i < W * H; i++) {
    if (st.ridge[i]) { out[i * 4] = 232; out[i * 4 + 1] = 42; out[i * 4 + 2] = 38; }
    else { const v = Math.round(im.gray[i]); out[i * 4] = v; out[i * 4 + 1] = v; out[i * 4 + 2] = v; }
    out[i * 4 + 3] = 255;
   }
   paint(g(r, 'gwsm-ws'), out, W, H, null, true);
   const baseN = getSigmaState(0).nBasins;
   g(r, 'gwsm-info').textContent = sigma === 0
    ? `未做平滑（σ = 0）：原始梯度地形中存在多达 ${st.nBasins} 个微小局部极小值，直接运行分水岭导致画面碎成密密麻麻的过分割网格。试着向右调大 σ 观察平滑的改善效果。`
    : `高斯平滑 σ = ${sigma.toFixed(1)}：梯度局部极小值从 ${baseN} 个减少至 ${st.nBasins} 个，细碎网格显著消退（部分缓解了过分割）；但平坦背景内部仍被切成若干不规则块，且继续加大 σ 会使弱斑点边界模糊——因此要彻底按目标个体分割，还需结合下文的内部与外部标记控制。`;
   finish(r, [sigma, st.nBasins]);
  }
  onControls(r, update);
  update();
 };

 // ==================== 10-2.4 三维 RGB 颜色空间的动态 K-means 聚类迭代实验 (K = 5) ====================
 initializers['kmeans-rgb-3d-lab'] = async section => {
  const im = await imageData('iq-sky', 160);
  const W = im.w, H = im.h, N = W * H, K = 5;
  // Subsample ~625 pixels uniformly across the image for 3D RGB scatter cloud
  const samples = [];
  const stepX = Math.max(1, Math.floor(W / 25)), stepY = Math.max(1, Math.floor(H / 25));
  for (let y = Math.floor(stepY / 2); y < H; y += stepY) {
   for (let x = Math.floor(stepX / 2); x < W; x += stepX) {
    const p = (y * W + x) * 4;
    samples.push([im.rgb[p], im.rgb[p + 1], im.rgb[p + 2]]);
   }
  }
  // Forgy initialization: draw K = 5 real pixel samples directly from the image point cloud
  // (using a fixed deterministic random draw so every initial center sits inside the true data distribution,
  //  yet starts unevenly clustered in the upper sky/cloud region so iterative migration along the cloud is clear)
  const pickIndices = [
   Math.floor(samples.length * 0.06),
   Math.floor(samples.length * 0.14),
   Math.floor(samples.length * 0.29),
   Math.floor(samples.length * 0.53),
   Math.floor(samples.length * 0.86)
  ];
  const initCenters = pickIndices.map(idx => {
   const s = samples[Math.min(samples.length - 1, Math.max(0, idx))];
   return [s[0], s[1], s[2]];
  });
  const clusterBorderCols = ['#f59e0b', '#ef4444', '#10b981', '#3b82f6', '#a855f7'];
  const MAX_IT = 8, history = [];
  let curC = initCenters.map(c => [c[0], c[1], c[2]]);
  for (let it = 0; it <= MAX_IT; it++) {
   const labels = new Uint8Array(N);
   const sums = Array.from({ length: K }, () => [0, 0, 0, 0]);
   let sse = 0;
   for (let i = 0; i < N; i++) {
    const r0 = im.rgb[i * 4], g0 = im.rgb[i * 4 + 1], b0 = im.rgb[i * 4 + 2];
    let bestK = 0, bestD = Infinity;
    for (let k = 0; k < K; k++) {
     const dr = r0 - curC[k][0], dg = g0 - curC[k][1], db = b0 - curC[k][2];
     const d2 = dr * dr + dg * dg + db * db;
     if (d2 < bestD) { bestD = d2; bestK = k; }
    }
    labels[i] = bestK; sse += bestD;
    sums[bestK][0] += r0; sums[bestK][1] += g0; sums[bestK][2] += b0; sums[bestK][3]++;
   }
   const sampleLabels = new Uint8Array(samples.length);
   for (let s = 0; s < samples.length; s++) {
    const [r0, g0, b0] = samples[s];
    let bestK = 0, bestD = Infinity;
    for (let k = 0; k < K; k++) {
     const d2 = (r0 - curC[k][0]) ** 2 + (g0 - curC[k][1]) ** 2 + (b0 - curC[k][2]) ** 2;
     if (d2 < bestD) { bestD = d2; bestK = k; }
    }
    sampleLabels[s] = bestK;
   }
   history.push({ centers: curC.map(c => [c[0], c[1], c[2]]), labels, sampleLabels, rms: Math.sqrt(sse / N) });
   curC = curC.map((old, k) => sums[k][3] > 0 ? [sums[k][0] / sums[k][3], sums[k][1] / sums[k][3], sums[k][2] / sums[k][3]] : old);
  }

  const r = mount(section,
   `<div class="controls"><button id="km3d-play" type="button" class="primary">▶ 播放 K-means 迭代</button>${range('km3d-it', '迭代轮数 t（固定 K = 5 与初始中心）', 0, MAX_IT, 1, 0)}</div>` +
   `<div class="image-pair">` +
    `${figure('km3d-cube', '① 三维 RGB 空间像素样本与 5 个聚类中心迁移轨迹', '圆点为抽样像素的真实 RGB 位置，大圆盘为 5 个聚类中心 μ₁~μ₅ 及其迭代移动轨迹。')}` +
    `${figure('km3d-img', '② 当前迭代步下的图像聚类分割结果（按簇中心着色）', '同一簇像素赋予该簇中心 RGB 均值，可见远处与近处同色像素被归入同一类。')}` +
   `</div><div class="result-strip" id="km3d-info"></div>`
  );
  let view = { az: -34, el: 24 }, timer = null;
  function drawCube(it) {
   const cv = g(r, 'km3d-cube'), CW = 420, CH = 320;
   cv.width = CW; cv.height = CH;
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#fbfcfa'; ctx.fillRect(0, 0, CW, CH);
   const azR = view.az * Math.PI / 180, elR = view.el * Math.PI / 180;
   const cosA = Math.cos(azR), sinA = Math.sin(azR), cosE = Math.cos(elR), sinE = Math.sin(elR);
   const sc = Math.min(CW, CH) * 0.54;
   const proj = (R, G, B) => {
    const x = R / 255 - 0.5, y = G / 255 - 0.5, z = B / 255 - 0.5;
    const rx = x * cosA - y * sinA, ry = x * sinA + y * cosA;
    return [CW * 0.5 + rx * sc, CH * 0.54 + ry * sinE * sc - z * cosE * sc, ry * cosE + z * sinE];
   };
   // Draw RGB cube wireframe edges
   const corners = [[0,0,0],[255,0,0],[255,255,0],[0,255,0],[0,0,255],[255,0,255],[255,255,255],[0,255,255]].map(c => proj(c[0],c[1],c[2]));
   const edges = [[0,1,'#dc2626','R'],[0,3,'#16a34a','G'],[0,4,'#2563eb','B'],[1,2],[2,3],[4,5],[5,6],[6,7],[7,4],[1,5],[2,6],[3,7]];
   for (const e of edges) {
    const p1 = corners[e[0]], p2 = corners[e[1]];
    ctx.strokeStyle = e[2] || '#cbd5e1'; ctx.lineWidth = e[2] ? 2.0 : 1.0;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    if (e[3]) { ctx.fillStyle = e[2]; ctx.font = 'bold 11px Segoe UI'; ctx.fillText(e[3], p2[0] + 4, p2[1] + 4); }
   }
   const st = history[it];
   // Depth-sort sampled RGB points
   const pts = samples.map((c, idx) => {
    const p = proj(c[0], c[1], c[2]);
    return { x: p[0], y: p[1], d: p[2], c, k: st.sampleLabels[idx] };
   });
   pts.sort((a, b) => a.d - b.d);
   for (const pt of pts) {
    ctx.fillStyle = `rgb(${pt.c[0]},${pt.c[1]},${pt.c[2]})`;
    ctx.strokeStyle = clusterBorderCols[pt.k];
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   }
   // Draw migration trails from t=0..it and bold cluster centroids
   for (let k = 0; k < K; k++) {
    ctx.strokeStyle = clusterBorderCols[k]; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let t = 0; t <= it; t++) {
     const cp = proj(...history[t].centers[k]);
     if (t === 0) ctx.moveTo(cp[0], cp[1]); else ctx.lineTo(cp[0], cp[1]);
    }
    ctx.stroke();
    // Initial hollow marker at t=0
    const p0 = proj(...history[0].centers[k]);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = clusterBorderCols[k]; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(p0[0], p0[1], 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Current centroid large sphere
    const cc = st.centers[k], pc = proj(cc[0], cc[1], cc[2]);
    ctx.fillStyle = `rgb(${Math.round(cc[0])},${Math.round(cc[1])},${Math.round(cc[2])})`;
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(pc[0], pc[1], 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = clusterBorderCols[k]; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(pc[0], pc[1], 9.2, 0, Math.PI * 2); ctx.stroke();
   }
  }
  function stopPlay() { if (timer) { clearInterval(timer); timer = null; } g(r, 'km3d-play').textContent = '▶ 播放 K-means 迭代'; }
  function update() {
   const it = num(r, 'km3d-it'), st = history[it];
   drawCube(it);
   const seg = new Uint8ClampedArray(N * 4);
   for (let i = 0; i < N; i++) {
    const c = st.centers[st.labels[i]];
    seg[i * 4] = Math.round(c[0]); seg[i * 4 + 1] = Math.round(c[1]); seg[i * 4 + 2] = Math.round(c[2]); seg[i * 4 + 3] = 255;
   }
   paint(g(r, 'km3d-img'), seg, W, H, null, true);
   g(r, 'km3d-info').textContent = `迭代步 t = ${it} / ${MAX_IT}（K = 5，初始中心从真实像素样本点中随机抽取，位于点云内部）｜均方根颜色重构误差 RMSE = ${st.rms.toFixed(1)}（t = 0 初值为 ${history[0].rms.toFixed(1)}）。观察左图轨迹可见：最初偏聚在局部样本处的 5 个中心沿点云分布逐步舒展迁移，收敛至各颜色团块质心。`;
   finish(r, [it, Math.round(st.rms * 10)]);
  }
  bindOrbit(g(r, 'km3d-cube'), () => view, v => { view = v; drawCube(num(r, 'km3d-it')); });
  g(r, 'km3d-play').onclick = () => {
   if (timer) { stopPlay(); return; }
   let cur = 0; const sl = g(r, 'km3d-it'); sl.value = '0'; ranges(r); update();
   g(r, 'km3d-play').textContent = '⏸ 暂停迭代';
   timer = setInterval(() => {
    cur++; sl.value = String(cur); ranges(r); update();
    if (cur >= MAX_IT) stopPlay();
   }, 550);
  };
  g(r, 'km3d-it').addEventListener('input', () => { stopPlay(); ranges(r); update(); });
  update();
 };

 // ==================== 10-2.4 MeanShift 动态爬山与三维核密度地形梯度实验 ====================
 initializers['meanshift-3d-kde-lab'] = async section => {
  // Deterministic 3-mode 2D sample cloud in [-3, 3]^2
  let seed = 42;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const randn = () => Math.sqrt(-2 * Math.log(Math.max(1e-8, rand()))) * Math.cos(2 * Math.PI * rand());
  const trueModes = [[-1.45, -0.95, 38, 0.48], [1.45, -0.80, 34, 0.46], [-0.05, 1.38, 36, 0.50]];
  const basePts = [];
  trueModes.forEach(([mx, my, cnt, sd]) => {
   for (let i = 0; i < cnt; i++) {
    basePts.push([
     Math.max(-2.75, Math.min(2.75, mx + randn() * sd)),
     Math.max(-2.75, Math.min(2.75, my + randn() * sd))
    ]);
   }
  });
  const NP = basePts.length, MAX_T = 12, G = 35, XMIN = -3.0, XMAX = 3.0;
  const palette = ['#2563eb', '#d97706', '#0d9488', '#9333ea', '#e11d48', '#16a34a'];

  function buildSimulation(h) {
   const h2 = h * h;
   // Evaluate Gaussian KDE & analytical gradient on GxG grid and arbitrary (x,y)
   const kdeAt = (x, y) => {
    let s = 0, gx = 0, gy = 0;
    for (let i = 0; i < NP; i++) {
     const dx = basePts[i][0] - x, dy = basePts[i][1] - y;
     const w = Math.exp(-(dx * dx + dy * dy) / (2 * h2));
     s += w; gx += w * dx / h2; gy += w * dy / h2;
    }
    return { p: s / (NP * 2 * Math.PI * h2), gx: gx / (NP * 2 * Math.PI * h2), gy: gy / (NP * 2 * Math.PI * h2) };
   };
   const grid = new Float64Array(G * G);
   let pMax = 1e-6;
   for (let gy = 0; gy < G; gy++) {
    const y = XMIN + (gy / (G - 1)) * (XMAX - XMIN);
    for (let gx = 0; gx < G; gx++) {
     const x = XMIN + (gx / (G - 1)) * (XMAX - XMIN);
     const v = kdeAt(x, y).p;
     grid[gy * G + gx] = v;
     if (v > pMax) pMax = v;
    }
   }
   // Trace MeanShift trajectories z^(0) -> z^(1) -> ... -> z^(MAX_T) using Gaussian kernel window
   const traj = Array.from({ length: MAX_T + 1 }, () => new Array(NP));
   for (let i = 0; i < NP; i++) traj[0][i] = [basePts[i][0], basePts[i][1]];
   for (let t = 0; t < MAX_T; t++) {
    for (let i = 0; i < NP; i++) {
     const [cx, cy] = traj[t][i];
     let wx = 0, wy = 0, ws = 0;
     for (let j = 0; j < NP; j++) {
      const dx = basePts[j][0] - cx, dy = basePts[j][1] - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 2.6 * h2) {
       const w = Math.exp(-d2 / (2 * h2));
       wx += w * basePts[j][0]; wy += w * basePts[j][1]; ws += w;
      }
     }
     traj[t + 1][i] = ws > 1e-9 ? [wx / ws, wy / ws] : [cx, cy];
    }
   }
   // Group converged final positions into natural clusters
   const peaks = [], clusterId = new Uint8Array(NP);
   for (let i = 0; i < NP; i++) {
    const fin = traj[MAX_T][i];
    let cid = peaks.findIndex(pk => Math.hypot(pk[0] - fin[0], pk[1] - fin[1]) < 0.35);
    if (cid < 0) { cid = peaks.length; peaks.push([fin[0], fin[1]]); }
    clusterId[i] = cid;
   }
   return { h, grid, pMax, kdeAt, traj, peaks, clusterId };
  }

  const r = mount(section,
   `<div class="controls"><button id="ms3d-play" type="button" class="primary">▶ 播放均值漂移爬山</button>${range('ms3d-t', '漂移迭代步数 t', 0, MAX_T, 1, 0)}${range('ms3d-h', '核带宽 h', 0.45, 1.35, 0.15, 0.75)}</div>` +
   `<div class="image-pair">` +
    `${figure('ms3d-2d', '① 二维特征平面动态均值漂移（点击样本查看带宽窗口）', '等高背景为核密度分布，箭头为指向局部窗口加权质心的均值漂移向量 Δz = m(z) − z。')}` +
    `${figure('ms3d-surf', '② 三维核密度地形图与各样本点的梯度上升方向', '曲面高度代表样本局部密度 p(z)，样本点沿地形切向梯度箭头一路爬上各自的密度山峰。')}` +
   `</div><div class="result-strip" id="ms3d-info"></div>`
  );
  let view = { az: -35, el: 32 }, selIdx = 6, timer = null, sim = buildSimulation(0.75);

  function draw2D(t) {
   const cv = g(r, 'ms3d-2d'), W = 400, H = 320, pad = 26;
   cv.width = W; cv.height = H;
   const ctx = cv.getContext('2d');
   const pw = W - 2 * pad, ph = H - 2 * pad;
   const toX = x => pad + (x - XMIN) / (XMAX - XMIN) * pw;
   const toY = y => H - pad - (y - XMIN) / (XMAX - XMIN) * ph;
   // Paint smooth KDE heatmap background
   const img = ctx.createImageData(W, H);
   for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const idx = (py * W + px) * 4;
    if (px < pad || px >= W - pad || py < pad || py >= H - pad) {
     img.data[idx] = 251; img.data[idx + 1] = 252; img.data[idx + 2] = 250; img.data[idx + 3] = 255; continue;
    }
    const gx = ((px - pad) / pw) * (G - 1), gy = ((H - pad - py) / ph) * (G - 1);
    const ix = Math.min(G - 2, gx | 0), iy = Math.min(G - 2, gy | 0), fx = gx - ix, fy = gy - iy;
    const v = (1 - fx) * (1 - fy) * sim.grid[iy * G + ix] + fx * (1 - fy) * sim.grid[iy * G + ix + 1] +
              (1 - fx) * fy * sim.grid[(iy + 1) * G + ix] + fx * fy * sim.grid[(iy + 1) * G + ix + 1];
    const u = Math.min(1, v / sim.pMax);
    // Quantized contour bands + soft viridis-like tint
    const band = Math.floor(u * 8) / 8;
    img.data[idx] = Math.round(246 - 110 * u + 12 * band);
    img.data[idx + 1] = Math.round(250 - 45 * u);
    img.data[idx + 2] = Math.round(246 - 95 * (1 - u * 0.4) * u);
    img.data[idx + 3] = 255;
   }
   ctx.putImageData(img, 0, 0);
   ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(pad, pad, pw, ph);

   // Highlight selected point's circular window of radius h
   const sp = sim.traj[t][selIdx];
   ctx.strokeStyle = '#e11d48'; ctx.fillStyle = 'rgba(225,29,72,0.09)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
   ctx.beginPath(); ctx.arc(toX(sp[0]), toY(sp[1]), (sim.h / (XMAX - XMIN)) * pw, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   ctx.setLineDash([]);

   // Draw trajectories 0..t, current dots, and mean-shift uphill vector arrows to t+1
   for (let i = 0; i < NP; i++) {
    const col = palette[sim.clusterId[i] % palette.length];
    if (t > 0) {
     ctx.strokeStyle = col + '77'; ctx.lineWidth = i === selIdx ? 2.2 : 1.1;
     ctx.beginPath();
     for (let s = 0; s <= t; s++) {
      const p = sim.traj[s][i];
      if (s === 0) ctx.moveTo(toX(p[0]), toY(p[1])); else ctx.lineTo(toX(p[0]), toY(p[1]));
     }
     ctx.stroke();
    }
    const cur = sim.traj[t][i], nxt = sim.traj[Math.min(MAX_T, t + 1)][i];
    const x1 = toX(cur[0]), y1 = toY(cur[1]), x2 = toX(nxt[0]), y2 = toY(nxt[1]);
    const distPx = Math.hypot(x2 - x1, y2 - y1);
    if (distPx > 2.2) {
     const ang = Math.atan2(y2 - y1, x2 - x1), ex = x1 + (x2 - x1) * 1.35, ey = y1 + (y2 - y1) * 1.35;
     ctx.strokeStyle = i === selIdx ? '#be123c' : '#0f172a';
     ctx.lineWidth = i === selIdx ? 2.1 : 1.15;
     ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.stroke();
     ctx.fillStyle = ctx.strokeStyle;
     ctx.beginPath();
     ctx.moveTo(ex, ey);
     ctx.lineTo(ex - 5 * Math.cos(ang - 0.5), ey - 5 * Math.sin(ang - 0.5));
     ctx.lineTo(ex - 5 * Math.cos(ang + 0.5), ey - 5 * Math.sin(ang + 0.5));
     ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = col; ctx.strokeStyle = i === selIdx ? '#ffe4e6' : '#ffffff'; ctx.lineWidth = i === selIdx ? 2.2 : 1.1;
    ctx.beginPath(); ctx.arc(x1, y1, i === selIdx ? 5.2 : 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   }
   // Mark converged density peaks
   sim.peaks.forEach((pk, cid) => {
    const px = toX(pk[0]), py = toY(pk[1]);
    ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#fde047'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(px, py, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   });
  }

  function draw3D(t) {
   const cv = g(r, 'ms3d-surf'), W = 420, H = 320;
   cv.width = W; cv.height = H;
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#f6f8f6'; ctx.fillRect(0, 0, W, H);
   const azR = view.az * Math.PI / 180, elR = view.el * Math.PI / 180;
   const cosA = Math.cos(azR), sinA = Math.sin(azR), cosE = Math.cos(elR), sinE = Math.sin(elR);
   const sXY = Math.min(W, H) * 0.66, sZ = Math.min(W, H) * 0.42, cyS = H * 0.65;
   const proj = (x, y, zNorm) => {
    const nx = (x - XMIN) / (XMAX - XMIN) - 0.5, ny = (y - XMIN) / (XMAX - XMIN) - 0.5;
    const rx = nx * cosA - ny * sinA, ry = nx * sinA + ny * cosA;
    return [W * 0.5 + rx * sXY, cyS + ry * sinE * sXY - zNorm * cosE * sZ, ry * cosE + zNorm * sinE];
   };
   // Build & depth-sort terrain quads
   const V = new Array(G * G);
   for (let gy = 0; gy < G; gy++) {
    const y = XMIN + (gy / (G - 1)) * (XMAX - XMIN);
    for (let gx = 0; gx < G; gx++) {
     const x = XMIN + (gx / (G - 1)) * (XMAX - XMIN);
     V[gy * G + gx] = proj(x, y, sim.grid[gy * G + gx] / sim.pMax);
    }
   }
   const items = [];
   for (let gy = 0; gy < G - 1; gy++) for (let gx = 0; gx < G - 1; gx++) {
    const i00 = gy * G + gx, i10 = i00 + 1, i11 = i00 + G + 1, i01 = i00 + G;
    const u = (sim.grid[i00] + sim.grid[i10] + sim.grid[i11] + sim.grid[i01]) / (4 * sim.pMax);
    const d = (V[i00][2] + V[i10][2] + V[i11][2] + V[i01][2]) * 0.25;
    items.push({ kind: 'q', d, u, p0: V[i00], p1: V[i10], p2: V[i11], p3: V[i01] });
   }
   // Add 3D sample points & their tangent uphill gradient arrows!
   for (let i = 0; i < NP; i++) {
    const [cx, cy] = sim.traj[t][i];
    const kd = sim.kdeAt(cx, cy), zn = kd.p / sim.pMax;
    const pStart = proj(cx, cy, zn + 0.018);
    const gNorm = Math.hypot(kd.gx, kd.gy);
    let pEnd = null;
    if (gNorm > 1e-4) {
     const stepLen = Math.min(0.42, 0.14 + 0.22 * (gNorm / (sim.pMax * 2.2)));
     const ex = cx + (kd.gx / gNorm) * stepLen, ey = cy + (kd.gy / gNorm) * stepLen;
     const ezn = sim.kdeAt(ex, ey).p / sim.pMax;
     pEnd = proj(ex, ey, ezn + 0.022);
    }
    items.push({ kind: 'pt', d: pStart[2] + 0.03, i, pStart, pEnd, col: palette[sim.clusterId[i] % palette.length] });
   }
   items.sort((a, b) => a.d - b.d);
   for (const it of items) {
    if (it.kind === 'q') {
     const u = Math.min(1, it.u);
     const cr = Math.round(45 + 195 * u), cg = Math.round(105 + 115 * Math.sin(u * Math.PI * 0.85)), cb = Math.round(155 - 105 * u);
     ctx.fillStyle = `rgba(${cr},${cg},${cb},0.88)`;
     ctx.strokeStyle = 'rgba(15,23,42,0.16)'; ctx.lineWidth = 0.55;
     ctx.beginPath();
     ctx.moveTo(it.p0[0], it.p0[1]); ctx.lineTo(it.p1[0], it.p1[1]);
     ctx.lineTo(it.p2[0], it.p2[1]); ctx.lineTo(it.p3[0], it.p3[1]);
     ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
     const isSel = it.i === selIdx;
     if (it.pEnd) {
      const dx = it.pEnd[0] - it.pStart[0], dy = it.pEnd[1] - it.pStart[1];
      if (Math.hypot(dx, dy) > 2.0) {
       const ang = Math.atan2(dy, dx);
       ctx.strokeStyle = isSel ? '#be123c' : '#0f172a';
       ctx.lineWidth = isSel ? 2.2 : 1.25;
       ctx.beginPath(); ctx.moveTo(it.pStart[0], it.pStart[1]); ctx.lineTo(it.pEnd[0], it.pEnd[1]); ctx.stroke();
       ctx.fillStyle = ctx.strokeStyle;
       ctx.beginPath();
       ctx.moveTo(it.pEnd[0], it.pEnd[1]);
       ctx.lineTo(it.pEnd[0] - 5 * Math.cos(ang - 0.5), it.pEnd[1] - 5 * Math.sin(ang - 0.5));
       ctx.lineTo(it.pEnd[0] - 5 * Math.cos(ang + 0.5), it.pEnd[1] - 5 * Math.sin(ang + 0.5));
       ctx.closePath(); ctx.fill();
      }
     }
     ctx.fillStyle = it.col; ctx.strokeStyle = isSel ? '#ffe4e6' : '#ffffff'; ctx.lineWidth = isSel ? 2.0 : 1.0;
     ctx.beginPath(); ctx.arc(it.pStart[0], it.pStart[1], isSel ? 4.8 : 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
   }
  }

  function stopPlay() { if (timer) { clearInterval(timer); timer = null; } g(r, 'ms3d-play').textContent = '▶ 播放均值漂移爬山'; }
  function update() {
   const h = num(r, 'ms3d-h');
   if (Math.abs(h - sim.h) > 1e-4) sim = buildSimulation(h);
   const t = num(r, 'ms3d-t');
   draw2D(t); draw3D(t);
   g(r, 'ms3d-info').textContent = `核带宽 h = ${h.toFixed(2)}，漂移步数 t = ${t} / ${MAX_T}｜无需预设类别数 K，全部 ${NP} 个样本点顺着三维核密度地形（右图）的梯度上升箭头爬坡，最终自动汇聚为 ${sim.peaks.length} 座自然密度峰顶（黄点）！`;
   finish(r, [t, sim.peaks.length, Math.round(h * 100)]);
  }
  bindOrbit(g(r, 'ms3d-surf'), () => view, v => { view = v; draw3D(num(r, 'ms3d-t')); });
  g(r, 'ms3d-2d').style.cursor = 'pointer';
  g(r, 'ms3d-2d').onclick = e => {
   const [cx, cy] = canvasXY(g(r, 'ms3d-2d'), e);
   const pad = 26, pw = 400 - 52, ph = 320 - 52, t = num(r, 'ms3d-t');
   const fx = XMIN + ((cx - pad) / pw) * (XMAX - XMIN), fy = XMIN + ((320 - pad - cy) / ph) * (XMAX - XMIN);
   let best = 0, bestD = Infinity;
   for (let i = 0; i < NP; i++) {
    const d = Math.hypot(sim.traj[t][i][0] - fx, sim.traj[t][i][1] - fy);
    if (d < bestD) { bestD = d; best = i; }
   }
   selIdx = best; update();
  };
  g(r, 'ms3d-play').onclick = () => {
   if (timer) { stopPlay(); return; }
   let cur = 0; const sl = g(r, 'ms3d-t'); sl.value = '0'; ranges(r); update();
   g(r, 'ms3d-play').textContent = '⏸ 暂停爬山';
   timer = setInterval(() => {
    cur++; sl.value = String(cur); ranges(r); update();
    if (cur >= MAX_T) stopPlay();
   }, 320);
  };
  g(r, 'ms3d-t').addEventListener('input', () => { stopPlay(); ranges(r); update(); });
  g(r, 'ms3d-h').addEventListener('input', () => { stopPlay(); ranges(r); update(); });
  update();
 };

 // ==================== 10-2.4 SLIC 超像素离散参数（粒度与空间位置权重 λ）对比实验 ====================
 initializers['slic-params-lab'] = async section => {
  const im = await imageData('ch10-2-slic-oia', 320);
  const W = im.w, H = im.h, N = W * H;

  // Precompute exact CIELAB (L*, a*, b*) for every pixel once
  const labL = new Float32Array(N), labA = new Float32Array(N), labB = new Float32Array(N);
  const srgbLin = v => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
  const fLab = t => t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116);
  for (let i = 0; i < N; i++) {
   const rl = srgbLin(im.rgb[i * 4]), gl = srgbLin(im.rgb[i * 4 + 1]), bl = srgbLin(im.rgb[i * 4 + 2]);
   const Xv = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047;
   const Yv = (0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl);
   const Zv = (0.0193339 * rl + 0.1191920 * gl + 0.9503041 * bl) / 1.08883;
   const fx = fLab(Xv), fy = fLab(Yv), fz = fLab(Zv);
   labL[i] = 116 * fy - 16;
   labA[i] = 500 * (fx - fy);
   labB[i] = 200 * (fy - fz);
  }

  const countSteps = [60, 160, 320, 560];
  const lambdaSteps = [
   { val: 0.04, tag: '0.04（极重颜色贴合）' },
   { val: 0.30, tag: '0.30（均衡默认）' },
   { val: 1.80, tag: '1.80（偏重空间紧致）' },
   { val: 9.00, tag: '9.00（强空间方格化）' }
  ];
  const cache = new Map();

  function runSlic(targetK, lam) {
   const key = targetK + ':' + lam;
   if (cache.has(key)) return cache.get(key);
   const S = Math.max(4, Math.round(Math.sqrt(N / targetK)));
   // 1. Regular grid initialization + 3x3 lowest gradient perturbation
   const cL = [], cA = [], cB = [], cX = [], cY = [];
   for (let gy = Math.floor(S / 2); gy < H - 1; gy += S) {
    for (let gx = Math.floor(S / 2); gx < W - 1; gx += S) {
     let bx = gx, by = gy, bestG = Infinity;
     for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
       const x = Math.min(W - 2, Math.max(1, gx + dx));
       const y = Math.min(H - 2, Math.max(1, gy + dy));
       const p = y * W + x;
       const g2 = (labL[p + 1] - labL[p - 1]) ** 2 + (labL[p + W] - labL[p - W]) ** 2;
       if (g2 < bestG) { bestG = g2; bx = x; by = y; }
      }
     }
     const bp = by * W + bx;
     cL.push(labL[bp]); cA.push(labA[bp]); cB.push(labB[bp]); cX.push(bx); cY.push(by);
    }
   }
   const M = cL.length;
   const labels = new Int32Array(N).fill(-1);
   const dists = new Float32Array(N);

   // 2. Local 2S x 2S iterative assignment using D^2 = d_lab^2 + lambda * d_xy^2
   for (let it = 0; it < 7; it++) {
    dists.fill(1e20);
    for (let k = 0; k < M; k++) {
     const cx0 = cX[k], cy0 = cY[k], l0 = cL[k], a0 = cA[k], b0 = cB[k];
     const xMin = Math.max(0, Math.floor(cx0 - S)), xMax = Math.min(W - 1, Math.ceil(cx0 + S));
     const yMin = Math.max(0, Math.floor(cy0 - S)), yMax = Math.min(H - 1, Math.ceil(cy0 + S));
     for (let y = yMin; y <= yMax; y++) {
      const dy2 = (y - cy0) * (y - cy0);
      const row = y * W;
      for (let x = xMin; x <= xMax; x++) {
       const p = row + x;
       const dl = labL[p] - l0, da = labA[p] - a0, db = labB[p] - b0;
       const dx = x - cx0;
       const d2 = dl * dl + da * da + db * db + lam * (dx * dx + dy2);
       if (d2 < dists[p]) { dists[p] = d2; labels[p] = k; }
      }
     }
    }
    const sL = new Float64Array(M), sA = new Float64Array(M), sB = new Float64Array(M);
    const sX = new Float64Array(M), sY = new Float64Array(M), cnt = new Int32Array(M);
    for (let y = 0; y < H; y++) {
     const row = y * W;
     for (let x = 0; x < W; x++) {
      const p = row + x, k = labels[p];
      if (k >= 0) {
       sL[k] += labL[p]; sA[k] += labA[p]; sB[k] += labB[p];
       sX[k] += x; sY[k] += y; cnt[k]++;
      }
     }
    }
    for (let k = 0; k < M; k++) {
     if (cnt[k] > 0) {
      cL[k] = sL[k] / cnt[k]; cA[k] = sA[k] / cnt[k]; cB[k] = sB[k] / cnt[k];
      cX[k] = sX[k] / cnt[k]; cY[k] = sY[k] / cnt[k];
     }
    }
   }

   // 3. Enforce spatial connectivity (absorb tiny orphan fragments < S*S/4 into nearest adjacent label)
   const minFrag = Math.max(4, Math.floor(S * S * 0.22));
   const conn = new Int32Array(N).fill(-1);
   const q = new Int32Array(N);
   let nextLbl = 0, adjLbl = 0;
   for (let p0 = 0; p0 < N; p0++) {
    if (conn[p0] >= 0) continue;
    conn[p0] = nextLbl;
    let head = 0, tail = 0;
    q[tail++] = p0;
    const origK = labels[p0];
    // Find an already-assigned neighbor label in case this fragment is tiny
    const x0 = p0 % W, y0 = (p0 / W) | 0;
    if (x0 > 0 && conn[p0 - 1] >= 0) adjLbl = conn[p0 - 1];
    else if (y0 > 0 && conn[p0 - W] >= 0) adjLbl = conn[p0 - W];
    while (head < tail) {
     const cur = q[head++], cx = cur % W, cy = (cur / W) | 0;
     if (cx > 0 && conn[cur - 1] < 0 && labels[cur - 1] === origK) { conn[cur - 1] = nextLbl; q[tail++] = cur - 1; }
     if (cx + 1 < W && conn[cur + 1] < 0 && labels[cur + 1] === origK) { conn[cur + 1] = nextLbl; q[tail++] = cur + 1; }
     if (cy > 0 && conn[cur - W] < 0 && labels[cur - W] === origK) { conn[cur - W] = nextLbl; q[tail++] = cur - W; }
     if (cy + 1 < H && conn[cur + W] < 0 && labels[cur + W] === origK) { conn[cur + W] = nextLbl; q[tail++] = cur + W; }
    }
    if (tail < minFrag && nextLbl > 0) {
     for (let i = 0; i < tail; i++) conn[q[i]] = adjLbl;
    } else {
     nextLbl++;
    }
   }

   // 4. Compute region mean RGB & boundary overlay buffers
   const sumR = new Float64Array(nextLbl), sumG = new Float64Array(nextLbl), sumB = new Float64Array(nextLbl), cCnt = new Int32Array(nextLbl);
   for (let i = 0; i < N; i++) {
    const k = conn[i];
    sumR[k] += im.rgb[i * 4]; sumG[k] += im.rgb[i * 4 + 1]; sumB[k] += im.rgb[i * 4 + 2]; cCnt[k]++;
   }
   const bndImg = new Uint8ClampedArray(N * 4);
   const avgImg = new Uint8ClampedArray(N * 4);
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     const i = y * W + x, k = conn[i];
     const isEdge = (x + 1 < W && conn[i + 1] !== k) || (y + 1 < H && conn[i + W] !== k);
     if (isEdge) {
      bndImg[i * 4] = 250; bndImg[i * 4 + 1] = 224; bndImg[i * 4 + 2] = 45;
     } else {
      bndImg[i * 4] = im.rgb[i * 4]; bndImg[i * 4 + 1] = im.rgb[i * 4 + 1]; bndImg[i * 4 + 2] = im.rgb[i * 4 + 2];
     }
     const inv = 1 / Math.max(1, cCnt[k]);
     avgImg[i * 4] = Math.round(sumR[k] * inv);
     avgImg[i * 4 + 1] = Math.round(sumG[k] * inv);
     avgImg[i * 4 + 2] = Math.round(sumB[k] * inv);
     bndImg[i * 4 + 3] = 255; avgImg[i * 4 + 3] = 255;
    }
   }
   const out = { bndImg, avgImg, actualCount: nextLbl };
   cache.set(key, out);
   return out;
  }

  const r = mount(section,
   `<div class="controls">` +
    `<div class="control"><label for="slic-k-idx">超像素数量档位<output id="slic-k-out">约 160 块</output></label><input id="slic-k-idx" type="range" min="0" max="3" step="1" value="1"></div>` +
    `<div class="control"><label for="slic-lam-idx">空间位置权重 λ 档位<output id="slic-lam-out">0.30（均衡默认）</output></label><input id="slic-lam-idx" type="range" min="0" max="3" step="1" value="1"></div>` +
   `</div>` +
   `<div class="image-pair">` +
    `${figure('slic-bnd-cv', '① SLIC 超像素网格边界叠加', '亮黄细线为超像素分界线：对比蓝天平坦区的网格规整度与前景三角梅、枝叶处的贴边变形。')}` +
    `${figure('slic-avg-cv', '② 超像素区域均值着色结果', '将每个超像素内部填充为其平均颜色，直观检验细小结构（如钟楼拱洞、旗帜条纹、花瓣）是否被独立保留。')}` +
   `</div><div class="result-strip" id="slic-info"></div>`
  );

  function update() {
   const ki = num(r, 'slic-k-idx'), li = num(r, 'slic-lam-idx');
   const targetK = countSteps[ki], lamObj = lambdaSteps[li];
   g(r, 'slic-k-out').textContent = `约 ${targetK} 块`;
   g(r, 'slic-lam-out').textContent = lamObj.tag;
   const res = runSlic(targetK, lamObj.val);
   paint(g(r, 'slic-bnd-cv'), res.bndImg, W, H, null, true);
   paint(g(r, 'slic-avg-cv'), res.avgImg, W, H, null, true);
   g(r, 'slic-info').textContent = `当前配置：目标粒度 ≈ ${targetK} 块（连通后实得 ${res.actualCount} 个超像素），空间权重 λ = ${lamObj.val.toFixed(2)}｜` +
    (li === 0
     ? 'λ 极小时距离几乎由 CIELAB 色差主导，超像素边界高度蜿蜒以紧咬细碎枝叶与云丝，但形状较不规则。'
     : (li === 3
      ? 'λ 极大时空间坐标距离占主导，整幅图（无论天空还是花丛）均趋向整齐划一的近方形网格，细碎边缘偶有跨界。'
      : '适中的 λ 兼顾了两端优势：平坦蓝天处排列成紧凑均匀的蜂窝网格，遇到钟楼白墙、蓝顶与前景红花边界则自动贴合轮廓。'));
   finish(r, [res.actualCount, ki, li]);
  }
  g(r, 'slic-k-idx').addEventListener('input', update);
  g(r, 'slic-lam-idx').addEventListener('input', update);
  update();
 };
};
})();
