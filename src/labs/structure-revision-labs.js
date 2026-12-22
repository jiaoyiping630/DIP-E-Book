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

 // Draw subtle base bounding box
 const baseCorners = [[0, 0], [gw - 1, 0], [gw - 1, gh - 1], [0, gh - 1]].map(([x, y]) => proj(x, y, zMin));
 ctx.strokeStyle = '#d3ddd5';
 ctx.lineWidth = 1;
 ctx.beginPath();
 baseCorners.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
 ctx.closePath();
 ctx.stroke();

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
  if (palette === 'basin') {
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

  const r = mount(section, `<div class="controls">${select('ws-prep-mode', '谷底预处理方法', [['close', '灰度闭运算填谷 (−D) ∙ Bᵣ'], ['hmin', 'H-minima 测地填谷 Rᴱ(−D + h)']], 'close')}${range('ws-prep-strength', '填谷强度档位（0 = 不预处理）', 0, 5, 1, 3)}${select('ws-roi', '三维观察子区（亦可直接点击左图）', [['arrow', '右上典型过切分圆盘簇'], ['center', '中部密集粘连圆盘簇'], ['left', '左上粘连圆盘簇']], 'arrow')}</div><div class="image-pair">${figure('ws-highres', '高清二值圆盘分水岭切分结果（455×390）', '青色圆点为谷底局部极小值（打洞出水点），红线为分水岭切分线，金框为右侧三维放大子区。')}${figure('ws-3d-terrain', '金框子区的三维负距离地形图（拖拽可旋转视角）', '蓝色深坑对应圆盘中心谷底，青色圆点与红柱标出每一个局部极小出水口。')}</div><div class="result-strip" id="ws-info"></div>`);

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

 // 10. 10.2 Side-by-Side First-Order Edge Operators Comparison Lab ("first-order-edge-lab")
 initializers['first-order-edge-lab'] = async section => {
  const OPS = [
   { key: 'hv', name: '水平/垂直简单差分', sub: '1×2 与 2×1 邻接差分', lx: '竖直边缘响应 |Gₓ|', ly: '水平边缘响应 |Gᵧ|' },
   { key: 'roberts', name: 'Roberts 交叉算子', sub: '2×2 对角交叉差分', lx: '+45° 对角响应 |Gₓ|', ly: '−45° 对角响应 |Gᵧ|' },
   { key: 'prewitt', name: 'Prewitt 算子', sub: '3×3 正交等权平滑差分', lx: '竖直边缘响应 |Gₓ|', ly: '水平边缘响应 |Gᵧ|' },
   { key: 'sobel', name: 'Sobel 算子', sub: '3×3 正交 [1,2,1] 加权差分', lx: '竖直边缘响应 |Gₓ|', ly: '水平边缘响应 |Gᵧ|' },
  ];

  const r = mount(section,
   `<div class="controls">` +
   select('foe-src', '测试图像', [
    ['C10-1-046-00', '屋顶与砖墙建筑图（斜屋脊与瓦片纹理）'],
    ['building', '古典穹顶与廊柱建筑图'],
    ['C10-2-064-00', '摄影师与三脚架图像']
   ], 'C10-1-046-00') +
   range('foe-sigma', '高斯预处理尺度 σ（像素，0 为不平滑）', 0, 3.0, 0.25, 0) +
   range('foe-th', '二值化阈值比例 τ（占各算子最大梯度 %）', 4, 55, 1, 20) +
   `</div>` +
   `<div class="image-pair edge-op-ref">${figure('foe-raw', '输入灰度原图 I')}${figure('foe-smooth', '高斯预处理图像 G_σ * I')}</div>` +
   `<div class="edge-op-head">${OPS.map(o => `<div>${o.name}<small>${o.sub}</small></div>`).join('')}</div>` +
   `<div class="edge-op-stage-title">① 第一方向滤波幅值 |Gₓ|（按各算子峰值归一化显示）</div>` +
   `<div class="image-quad">${OPS.map(o => figure('foe-gx-' + o.key, o.lx)).join('')}</div>` +
   `<div class="edge-op-stage-title">② 第二方向滤波幅值 |Gᵧ|（按各算子峰值归一化显示）</div>` +
   `<div class="image-quad">${OPS.map(o => figure('foe-gy-' + o.key, o.ly)).join('')}</div>` +
   `<div class="edge-op-stage-title">③ 合成梯度幅值 G = √(Gₓ² + Gᵧ²)</div>` +
   `<div class="image-quad">${OPS.map(o => figure('foe-mag-' + o.key, o.name + ' 梯度幅值')).join('')}</div>` +
   `<div class="edge-op-stage-title">④ 阈值化二值边缘结果（G ≥ T，T = τ · G_max）</div>` +
   `<div class="image-quad">${OPS.map(o => figure('foe-bin-' + o.key, o.name + ' 二值边缘', ' ')).join('')}</div>` +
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
    const loaded = await imageData(srcKey, 240);
    if (run !== serial) return;
    curKey = srcKey;
    curIm = loaded;
   }
   const { w, h, gray } = curIm, N = w * h;
   const sigma = num(r, 'foe-sigma'), tau = num(r, 'foe-th');
   const S = gaussianSmooth2D(gray, w, h, sigma);

   paint(g(r, 'foe-raw'), gray, w, h);
   paint(g(r, 'foe-smooth'), S, w, h);
   const smoothCap = g(r, 'foe-smooth').closest('figure')?.querySelector('figcaption');
   if (smoothCap) {
    smoothCap.textContent = sigma <= 0.01
     ? 'σ = 0（未做平滑预处理，直接求导会保留细碎砖缝与高频噪声）'
     : `σ = ${sigma.toFixed(2)}（核尺寸 ${2 * Math.ceil(sigma * 3) + 1}×${2 * Math.ceil(sigma * 3) + 1}，高频细碎纹理被平滑压制）`;
   }

   const stats = [];
   let sigArr = null;
   for (const op of OPS) {
    const res = computeOp(S, w, h, op.key);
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
    paint(g(r, 'foe-gx-' + op.key), vGx, w, h);
    paint(g(r, 'foe-gy-' + op.key), vGy, w, h);
    paint(g(r, 'foe-mag-' + op.key), vMag, w, h);
    paint(g(r, 'foe-bin-' + op.key), vBin, w, h);
    const pct = (100 * edgeCnt / N).toFixed(1);
    const binCap = g(r, 'foe-bin-' + op.key).closest('figure')?.querySelector('figcaption');
    if (binCap) binCap.textContent = `T = ${T.toFixed(1)} ｜ 边缘占比 ${pct}%`;
    stats.push(`${op.name} ${pct}%`);
    if (op.key === 'sobel') sigArr = vBin;
   }

   g(r, 'foe-info').textContent =
    `当前参数：高斯预处理 σ = ${sigma.toFixed(2)}，阈值比例 τ = ${tau}% ｜ 二值边缘像素占比：${stats.join('；')}。` +
    `对比可见：1×2 差分与 2×2 Roberts 无正交平滑，对瓦片/砖缝细碎纹理最为敏感；3×3 Prewitt 与 Sobel 借助正交方向平滑抑制局部微扰，配合适当增大 σ（如 1.25~2.0）可滤除屋顶瓦片纹理、干净提炼建筑主轮廓（但注意单阈值二值边缘仍呈多像素粗带，这正是下文 Canny 引入非极大值抑制的原因）。`;
   finish(r, sigArr || S);
  }

  onControls(r, update);
  await update();
 };

 // 11. 10.2 Enhanced Canny 4-Stage Lab with Multi-Image Selector ("canny-lab")
 initializers['canny-lab'] = async section => {
  const scale = a => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return Float64Array.from(a, v => 255 * v / (m || 1)); };
  const r = mount(section,
   `<div class="controls">` +
   select('canny-src', '测试图像', [
    ['C10-1-046-00', '屋顶与砖墙建筑图（与上方算子实验同图对照）'],
    ['C10-1-061-00', '人物与猫灰度图像'],
    ['building', '古典穹顶与廊柱建筑图'],
    ['C10-2-064-00', '摄影师与三脚架图像']
   ], 'C10-1-046-00') +
   range('canny-sigma', '高斯平滑尺度 σ（像素）', 0.5, 3.0, 0.25, 1.25) +
   range('canny-low', '低阈值比例 T_L', 0.02, 0.40, 0.02, 0.10) +
   range('canny-high', '高阈值比例 T_H', 0.10, 0.80, 0.02, 0.28) +
   `</div>` +
   `<div class="image-pair">${figure('canny-in', '① 输入灰度原图')}${figure('canny-mag', '② 高斯平滑后的 Sobel 梯度幅值')}</div>` +
   `<div class="image-pair" style="margin-top:10px">${figure('canny-thin', '③ 非极大值抑制（NMS）单像素细化脊线')}${figure('canny-out', '④ 双阈值滞后连接（红：强边缘｜绿：救回的弱边缘）')}</div>` +
   `<div class="result-strip" id="canny-info"></div>`
  );
  let curKey = '', curIm = null, serial = 0;
  async function update() {
   const run = ++serial;
   const srcKey = value(r, 'canny-src');
   if (srcKey !== curKey || !curIm) {
    const loaded = await imageData(srcKey, 240);
    if (run !== serial) return;
    curKey = srcKey;
    curIm = loaded;
   }
   const low = num(r, 'canny-low'), high = Math.max(low, num(r, 'canny-high'));
   if (high !== num(r, 'canny-high')) { g(r, 'canny-high').value = high; ranges(r); }
   const res = X.canny(curIm.gray, curIm.w, curIm.h, num(r, 'canny-sigma'), low, high);
   const thLow = low * res.maximum, thHigh = high * res.maximum;
   const n = curIm.w * curIm.h, edgeRgb = new Uint8ClampedArray(n * 4);
   let strongCount = 0, rescuedCount = 0, rejectedWeak = 0;
   for (let i = 0; i < n; i++) {
    edgeRgb[i * 4 + 3] = 255;
    if (res.values[i]) {
     if (res.thin[i] >= thHigh) {
      edgeRgb[i * 4] = 242; edgeRgb[i * 4 + 1] = 62; edgeRgb[i * 4 + 2] = 54;
      strongCount++;
     } else {
      edgeRgb[i * 4] = 46; edgeRgb[i * 4 + 1] = 218; edgeRgb[i * 4 + 2] = 98;
      rescuedCount++;
     }
    } else if (res.thin[i] > 0 && res.thin[i] >= thLow) {
     rejectedWeak++;
    }
   }
   paint(g(r, 'canny-in'), curIm.gray, curIm.w, curIm.h);
   paint(g(r, 'canny-mag'), scale(res.mag), curIm.w, curIm.h);
   paint(g(r, 'canny-thin'), scale(res.thin), curIm.w, curIm.h);
   paint(g(r, 'canny-out'), edgeRgb, curIm.w, curIm.h, null, true);
   g(r, 'canny-info').textContent = `四步同屏对照：② 梯度幅值呈多像素粗带；③ NMS 沿梯度法向削成单像素宽脊线；④ 双阈值（T_L = ${fmt(thLow, 1)}，T_H = ${fmt(thHigh, 1)}）直接保留强边缘 ${strongCount} 像素（红色），沿 8-邻接追踪救回连通弱边缘 ${rescuedCount} 像素（绿色），并剔除孤立弱响应 ${rejectedWeak} 像素（合计输出 ${strongCount + rescuedCount} 像素）。`;
   finish(r, [strongCount, rescuedCount, rejectedWeak]);
  }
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

   if (sourceMode === 'border4') {
    for (let x = 0; x < W; x++) { pushSeed(x, 0); pushSeed(x, H - 1); }
    for (let y = 1; y < H - 1; y++) { pushSeed(0, y); pushSeed(W - 1, y); }
   } else {
    // Counterexample: only single top-left corner pixel (0, 0)
    pushSeed(0, 0);
   }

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
   select('ghf-src', '标记图 F 的注水位置', [
    ['border4', '标准算法：四条外边框全部背景像素同时注水'],
    ['corner1', '反例对照：仅从左上角 (0, 0) 单点注水（会被贯通长环挡住！）']
   ], 'border4') +
   range('ghf-step', '测地膨胀轮数 k', 0, 100, 1, 100) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="ghf-play" type="button" class="primary">▶ 播放漫灌动画</button>` +
   `<button id="ghf-end" type="button">直达收敛终态</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('ghf-flood', '① 补集围栏内的测地膨胀漫灌 D_{Iᶜ}^{(k)}(F)', '白色为原前景墙壁 I；红色墨水从边框种子 F 出发沿 4-连通背景漫延，滴水不进的区域即为封闭孔洞。') +
   figure('ghf-comp', '② 取补集输出 [D_{Iᶜ}^{(k)}(F)]ᶜ（收敛时即为填孔结果 H）', '红色可达背景取反后变为纯黑背景 0；所有未被红水触及的封闭内孔（暖金色标示新填部分）自动并入前景！') +
   `</div>` +
   `<div class="result-strip" id="ghf-info"></div>`
  );

  const SCALE = 2;
  const cvFlood = g(root, 'ghf-flood'), cvComp = g(root, 'ghf-comp');
  cvFlood.width = cvComp.width = W * SCALE;
  cvFlood.height = cvComp.height = H * SCALE;

  let curSceneKey = '', curSrcKey = '', curI = null, curFlood = null;
  let playing = false, rafId = 0, lastTs = 0, stepFloat = 0;

  function ensureData() {
   const sk = value(root, 'ghf-scene'), mk = value(root, 'ghf-src');
   if (sk !== curSceneKey || mk !== curSrcKey || !curI) {
    curSceneKey = sk;
    curSrcKey = mk;
    curI = buildScene(sk);
    curFlood = computeFlood(curI, mk);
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

   const srcNote = curSrcKey === 'corner1'
    ? '【单角注水反例】红水仅从左上角进入，被中央上下贯通的白色长环彻底挡在左半室，导致右半室整片外部背景无法进水而在取补集时被误填！'
    : (converged
      ? `【漫灌已收敛（k = ${k} 步）】红水已漫满左、右两室全部可达外部背景（并顺底边缺口漫入右下开口半环），所有封闭内孔（共 ${unreachedBg} 像素，右图暖金色）滴水未进，取补集后一次性全部自动填平！`
      : `【测地膨胀传播中：第 k = ${k} / ${curFlood.maxStep} 步】红色水流正从四周边框沿补集 Iᶜ 向内推进（已覆盖外部背景 ${reachedNow} 像素），尚未收敛前右图灰区仍含未到达的外部背景。`);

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
   } else if (tid.endsWith('ghf-scene') || tid.endsWith('ghf-src')) {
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

 // ==================== 9.6 其他形态学重建与应用（清除贴边目标 & 保形重建开运算） ====================
 initializers['morph-recon-apps-lab'] = async section => {
  const W = 160, H = 108, SCALE = 2;

  function makeHelpers(buf) {
   const fillDisk = (cx, cy, r, v = 1) => {
    const x0 = Math.max(0, Math.floor(cx - r - 1)), x1 = Math.min(W - 1, Math.ceil(cx + r + 1));
    const y0 = Math.max(0, Math.floor(cy - r - 1)), y1 = Math.min(H - 1, Math.ceil(cy + r + 1));
    for (let y = y0; y <= y1; y++) {
     for (let x = x0; x <= x1; x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) buf[y * W + x] = v;
     }
    }
   };
   const fillRect = (x0, y0, x1, y1, v = 1) => {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) {
     for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) buf[y * W + x] = v;
    }
   };
   const fillPoly = (poly, v = 1) => {
    let minX = W - 1, maxX = 0, minY = H - 1, maxY = 0;
    for (const [px, py] of poly) {
     if (px < minX) minX = px; if (px > maxX) maxX = px;
     if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    minX = Math.max(0, Math.floor(minX)); maxX = Math.min(W - 1, Math.ceil(maxX));
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(H - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
     for (let x = minX; x <= maxX; x++) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
       const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
       if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
      }
      if (inside) buf[y * W + x] = v;
     }
    }
   };
   const fillStar = (cx, cy, rOut, rIn, nPts = 5) => {
    const pts = [];
    for (let k = 0; k < nPts * 2; k++) {
     const ang = -Math.PI / 2 + (k * Math.PI) / nPts;
     const rad = (k % 2 === 0) ? rOut : rIn;
     pts.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]);
    }
    fillPoly(pts, 1);
   };
   const fillCapsule = (x0, y0, x1, y1, r) => {
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)), maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + r + 1));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)), maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + r + 1));
    const vx = x1 - x0, vy = y1 - y0, len2 = vx * vx + vy * vy || 1;
    for (let y = minY; y <= maxY; y++) {
     for (let x = minX; x <= maxX; x++) {
      const t = C.clamp(((x - x0) * vx + (y - y0) * vy) / len2, 0, 1);
      const dx = x - (x0 + t * vx), dy = y - (y0 + t * vy);
      if (dx * dx + dy * dy <= r * r) buf[y * W + x] = 1;
     }
    }
   };
   return { fillDisk, fillRect, fillPoly, fillStar, fillCapsule };
  }

  function erodeDisk(src, rad) {
   const out = new Uint8Array(W * H), offs = [];
   for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) if (dx * dx + dy * dy <= rad * rad) offs.push([dx, dy]);
   }
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     if (!src[y * W + x]) continue;
     let ok = 1;
     for (let i = 0; i < offs.length; i++) {
      const nx = x + offs[i][0], ny = y + offs[i][1];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H || !src[ny * W + nx]) { ok = 0; break; }
     }
     out[y * W + x] = ok;
    }
   }
   return out;
  }

  function dilateDisk(src, rad) {
   const out = new Uint8Array(W * H), offs = [];
   for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) if (dx * dx + dy * dy <= rad * rad) offs.push([dx, dy]);
   }
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     if (!src[y * W + x]) continue;
     for (let i = 0; i < offs.length; i++) {
      const nx = x + offs[i][0], ny = y + offs[i][1];
      if (nx >= 0 && nx < W && ny >= 0 && ny < H) out[ny * W + nx] = 1;
     }
    }
   }
   return out;
  }

  function computeGeodesicDist8(marker, mask) {
   const dist = new Int32Array(W * H).fill(-1);
   const q = new Int32Array(W * H);
   let head = 0, tail = 0, maxStep = 0;
   for (let i = 0; i < W * H; i++) {
    if (marker[i] && mask[i]) { dist[i] = 0; q[tail++] = i; }
   }
   while (head < tail) {
    const idx = q[head++], d = dist[idx];
    if (d > maxStep) maxStep = d;
    const x = idx % W, y = (idx - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
     for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
       const ni = ny * W + nx;
       if (mask[ni] && dist[ni] === -1) { dist[ni] = d + 1; q[tail++] = ni; }
      }
     }
    }
   }
   return { dist, maxStep };
  }

  function buildAppData(mode) {
   const I = new Uint8Array(W * H), h = makeHelpers(I);
   if (mode === 'border') {
    h.fillStar(48, 42, 18, 8, 5);
    h.fillCapsule(88, 28, 114, 44, 8.5);
    h.fillRect(32, 74, 62, 86, 1); h.fillRect(32, 66, 44, 86, 1);
    h.fillDisk(106, 78, 13.5, 1); h.fillDisk(106, 78, 5.2, 0);
    h.fillCapsule(130, 48, 138, 72, 7.2);
    h.fillDisk(62, -2, 15, 1);
    h.fillCapsule(-4, 48, 15, 62, 9.5);
    h.fillPoly([[76, 108], [86, 86], [104, 92], [112, 108]], 1);
    h.fillDisk(162, 30, 16, 1);

    const F = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) { F[x] = I[x]; F[(H - 1) * W + x] = I[(H - 1) * W + x]; }
    for (let y = 0; y < H; y++) { F[y * W] = I[y * W]; F[y * W + (W - 1)] = I[y * W + (W - 1)]; }
    const { dist, maxStep } = computeGeodesicDist8(F, I);
    return { I, F, dist, maxStep, stdOpen: null };
   }

   const R_SE = 6;
   h.fillStar(46, 54, 33, 14.2, 5);
   h.fillRect(94, 22, 144, 37, 1);
   h.fillRect(111, 22, 127, 88, 1);
   h.fillPoly([[94, 22], [87, 30], [94, 37]], 1);
   h.fillPoly([[144, 22], [151, 30], [144, 37]], 1);
   h.fillDisk(16, 20, 3.6, 1);
   h.fillDisk(82, 17, 3.2, 1);
   h.fillDisk(84, 62, 4.0, 1);
   h.fillDisk(146, 66, 3.8, 1);
   h.fillDisk(22, 92, 3.4, 1);
   h.fillDisk(92, 93, 3.5, 1);
   h.fillCapsule(68, 82, 86, 94, 2.2);
   h.fillCapsule(134, 82, 150, 94, 2.4);
   h.fillCapsule(10, 52, 20, 68, 2.0);

   const F = erodeDisk(I, R_SE);
   const stdOpen = dilateDisk(F, R_SE);
   const { dist, maxStep } = computeGeodesicDist8(F, I);
   return { I, F, dist, maxStep, stdOpen };
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('mra-mode', '形态学重建应用', [
    ['border', '应用 ①：清除接触边界的残缺目标（I − R_I^D(F)）'],
    ['openrec', '应用 ②：保形重建开运算（R_I^D(I ⊖ nB) 对比常规开运算）']
   ], 'border') +
   range('mra-step', '测地膨胀轮数 k', 0, 40, 1, 0) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="mra-play" type="button" class="primary">▶ 重新播放生长动画</button>` +
   `<button id="mra-end" type="button">直达收敛终态</button>` +
   `</div></div>` +
   `<div class="image-triple">` +
   figure('mra-c1', '① 原图掩膜 I 与起始标记种子 F', '') +
   figure('mra-c2', '② 掩膜内的测地膨胀过程', '') +
   figure('mra-c3', '③ 重建输出结果', '') +
   `</div>` +
   `<div class="result-strip" id="mra-info"></div>`
  );

  const cv1 = g(root, 'mra-c1'), cv2 = g(root, 'mra-c2'), cv3 = g(root, 'mra-c3');
  for (const cv of [cv1, cv2, cv3]) { cv.width = W * SCALE; cv.height = H * SCALE; }
  const fig1 = cv1.closest('figure'), fig2 = cv2.closest('figure'), fig3 = cv3.closest('figure');
  const setFigText = (fig, title, cap) => {
   const lbl = fig.querySelector('.figure-label'), fc = fig.querySelector('figcaption');
   if (lbl) lbl.textContent = title;
   if (fc) fc.textContent = cap;
  };

  let curMode = '', appData = null, playing = false, rafId = 0, lastTs = 0, kFloat = 0;

  function drawBuf(cv, rgb) {
   const ctx = cv.getContext('2d'), im = ctx.createImageData(W * SCALE, H * SCALE), d = im.data;
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     const si = (y * W + x) * 3, r = rgb[si], gg = rgb[si + 1], b = rgb[si + 2];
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
   const k = num(root, 'mra-step');
   const { I, F, dist, maxStep } = appData;
   const b1 = new Uint8Array(W * H * 3), b2 = new Uint8Array(W * H * 3), b3 = new Uint8Array(W * H * 3);

   if (curMode === 'border') {
    setFigText(fig1, '① 原图 I 与四边框前景种子 F', '白色为全部前景目标；亮橙红标出位于四条外边框上的前景像素 F (k = 0)。');
    setFigText(fig2, `② 掩膜 I 内的测地膨胀 D_I^(${k})(F)`, '橙红水流沿接触边界的目标内部逐步蔓延，中央不挨边框的完整目标绝不会被波及。');
    setFigText(fig3, `③ 作差清除结果 I − D_I^(${k})(F)`, '从原图 I 中减去已被橙红标记的像素；收敛后 4 个贴边残缺目标整块清除，5 个完整目标毫发无损。');

    let removedCnt = 0;
    for (let i = 0; i < W * H; i++) {
     const o = i * 3;
     if (!I[i]) {
      b1[o] = b2[o] = b3[o] = 18; b1[o + 1] = b2[o + 1] = b3[o + 1] = 25; b1[o + 2] = b2[o + 2] = b3[o + 2] = 23;
     } else {
      if (F[i]) { b1[o] = 239; b1[o + 1] = 68; b1[o + 2] = 68; }
      else { b1[o] = 242; b1[o + 1] = 247; b1[o + 2] = 244; }

      const reached = dist[i] >= 0 && dist[i] <= k;
      if (reached) {
       removedCnt++;
       const isFront = dist[i] === k && k < maxStep;
       b2[o] = isFront ? 253 : 235; b2[o + 1] = isFront ? 186 : 72; b2[o + 2] = isFront ? 64 : 62;
       b3[o] = 18; b3[o + 1] = 25; b3[o + 2] = 23;
      } else {
       b2[o] = 242; b2[o + 1] = 247; b2[o + 2] = 244;
       b3[o] = 242; b3[o + 1] = 247; b3[o + 2] = 244;
      }
     }
    }
    g(root, 'mra-info').textContent =
     `清除贴边残缺目标（当前步数 k = ${k} / ${maxStep}）：已顺着前景掩膜 I 追踪并剥除贴边像素 ${removedCnt} 个。` +
     (k >= maxStep ? ' 已达收敛终态 R_I^D(F)：4 个接触画框边界的半截目标全部剔除，画面中央 5 个完整目标（含五角星与圆环）100% 原样保留。' : ' 测地膨胀正在贴边目标内部推进……');
   } else {
    setFigText(fig1, '① 含碎屑原图 I 与腐蚀种子 F = I ⊖ nB', '圆盘腐蚀彻底抹空散落细碎杂物，在大五角星与 T 字内部留下翠绿色幸存内核种子 F。');
    setFigText(fig2, '② 对照：常规开运算 (I ⊖ nB) ⊕ nB', '普通圆盘膨胀虽不会让碎屑再生，但把五角星的 5 个锐利尖角与 T 字直角全部削钝（亮粉红标示丢失的尖角像素）！');
    setFigText(fig3, `③ 保形重建开运算 D_I^(${k})(F) → R_I^D(F)`, '以腐蚀内核 F 为起点、原图 I 为掩膜护栏做测地膨胀：生长波一路填回全部锐利尖角，碎屑因无种子永久消失！');

    const stdOpen = appData.stdOpen;
    let lostByStd = 0, grownCnt = 0, targetCnt = 0;
    for (let i = 0; i < W * H; i++) {
     const o = i * 3;
     if (dist[i] >= 0) targetCnt++;
     if (!I[i]) {
      b1[o] = b2[o] = b3[o] = 18; b1[o + 1] = b2[o + 1] = b3[o + 1] = 25; b1[o + 2] = b2[o + 2] = b3[o + 2] = 23;
     } else {
      if (F[i]) { b1[o] = 16; b1[o + 1] = 185; b1[o + 2] = 129; }
      else { b1[o] = 232; b1[o + 1] = 239; b1[o + 2] = 235; }

      if (stdOpen[i]) {
       b2[o] = 242; b2[o + 1] = 247; b2[o + 2] = 244;
      } else if (dist[i] >= 0) {
       lostByStd++;
       b2[o] = 255; b2[o + 1] = 92; b2[o + 2] = 147;
      } else {
       b2[o] = 44; b2[o + 1] = 54; b2[o + 2] = 50;
      }

      const reached = dist[i] >= 0 && dist[i] <= k;
      if (reached) {
       grownCnt++;
       const isFront = dist[i] === k && k < maxStep;
       if (isFront) { b3[o] = 251; b3[o + 1] = 191; b3[o + 2] = 36; }
       else { b3[o] = 242; b3[o + 1] = 247; b3[o + 2] = 244; }
      } else if (dist[i] >= 0) {
       b3[o] = 48; b3[o + 1] = 78; b3[o + 2] = 70;
      } else {
       b3[o] = 18; b3[o + 1] = 25; b3[o + 2] = 23;
      }
     }
    }
    g(root, 'mra-info').textContent =
     `保形重建开运算（当前步数 k = ${k} / ${maxStep}）：常规开运算削丢了主目标尖角共 ${lostByStd} 个像素（中图亮粉红处）；` +
     `而测地膨胀沿原图掩膜生长已恢复 ${grownCnt} / ${targetCnt} 个主目标像素` +
     (k >= maxStep ? ' —— 已收敛至 R_I^D(I ⊖ nB)：细碎杂物清零，五角星尖角与 T 字棱角一像素不差地完全重建！' : '……');
   }

   drawBuf(cv1, b1);
   drawBuf(cv2, b2);
   drawBuf(cv3, b3);
   root.dataset.ready = 'true';
  }

  function stopAnim() {
   playing = false;
   if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
   g(root, 'mra-play').textContent = '▶ 重新播放生长动画';
  }

  function animStep(ts) {
   if (!playing) return;
   if (!lastTs) lastTs = ts;
   const dt = Math.min(80, ts - lastTs);
   lastTs = ts;
   const speed = Math.max(14, appData.maxStep * 0.62);
   kFloat += (dt / 1000) * speed;
   const slider = g(root, 'mra-step');
   if (kFloat >= appData.maxStep) {
    slider.value = String(appData.maxStep);
    ranges(root);
    stopAnim();
    render();
    return;
   }
   slider.value = String(Math.floor(kFloat));
   ranges(root);
   render();
   rafId = requestAnimationFrame(animStep);
  }

  function startAutoPlay() {
   stopAnim();
   kFloat = 0;
   g(root, 'mra-step').value = '0';
   ranges(root);
   render();
   playing = true;
   lastTs = 0;
   g(root, 'mra-play').textContent = '⏸ 暂停动画';
   rafId = requestAnimationFrame(animStep);
  }

  function switchMode(autoAnim) {
   curMode = value(root, 'mra-mode');
   appData = buildAppData(curMode);
   const slider = g(root, 'mra-step');
   slider.max = String(appData.maxStep);
   if (autoAnim) {
    startAutoPlay();
   } else {
    slider.value = String(appData.maxStep);
    ranges(root);
    render();
   }
  }

  g(root, 'mra-play').addEventListener('click', () => {
   if (playing) { stopAnim(); return; }
   startAutoPlay();
  });
  g(root, 'mra-end').addEventListener('click', () => {
   stopAnim();
   g(root, 'mra-step').value = String(appData.maxStep);
   ranges(root);
   render();
  });

  onControls(root, ev => {
   const tid = (ev && ev.target && ev.target.id) || '';
   if (tid.endsWith('mra-mode')) {
    switchMode(true);
   } else {
    stopAnim();
    render();
   }
  });

  switchMode(true);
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
};
})();
