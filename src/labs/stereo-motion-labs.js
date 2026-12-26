/* 第 11-4、12、13 章新增交互实验：RANSAC 鲁棒拟合、针孔相机投影、四点平面单应矫正、双视图对极几何、ADI 累积差分、孔径问题与 L-K 光流、Horn–Schunck 扩散与 HSV 光流、MeanShift 反向投影爬山、卡尔曼抗遮挡滤波 */
'use strict';
(() => {
const C = BookCore;

// ==================== 通用线性代数与几何小工具 ====================
function solveLinearSystem(A, b) {
 const n = b.length;
 const M = A.map((row, i) => [...row, b[i]]);
 for (let col = 0; col < n; col++) {
  let piv = col, maxVal = Math.abs(M[col][col]);
  for (let r = col + 1; r < n; r++) {
   const v = Math.abs(M[r][col]);
   if (v > maxVal) { maxVal = v; piv = r; }
  }
  if (maxVal < 1e-11) return null;
  if (piv !== col) { const tmp = M[col]; M[col] = M[piv]; M[piv] = tmp; }
  const diag = M[col][col];
  for (let c = col; c <= n; c++) M[col][c] /= diag;
  for (let r = 0; r < n; r++) {
   if (r === col) continue;
   const f = M[r][col];
   if (Math.abs(f) < 1e-15) continue;
   for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
  }
 }
 return M.map(row => row[n]);
}

// 由 4 对二维点 (src[i] -> dst[i]) 求解 3x3 平面单应矩阵 H (h33 = 1)
function solveHomography4Pt(src, dst) {
 const A = [], b = [];
 for (let i = 0; i < 4; i++) {
  const [x, y] = src[i], [u, v] = dst[i];
  A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
  b.push(u);
  A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
  b.push(v);
 }
 const h = solveLinearSystem(A, b);
 if (!h) return null;
 return [
  [h[0], h[1], h[2]],
  [h[3], h[4], h[5]],
  [h[6], h[7], 1]
 ];
}

// 由 4 对二维点用最小二乘求解 6 自由度仿射变换矩阵 (强制 h31 = h32 = 0)
function solveAffineLeastSquares(src, dst) {
 const AtA1 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
 const Atu = [0, 0, 0], Atv = [0, 0, 0];
 for (let i = 0; i < src.length; i++) {
  const r = [src[i][0], src[i][1], 1];
  for (let j = 0; j < 3; j++) {
   Atu[j] += r[j] * dst[i][0];
   Atv[j] += r[j] * dst[i][1];
   for (let k = 0; k < 3; k++) AtA1[j][k] += r[j] * r[k];
  }
 }
 const p1 = solveLinearSystem(AtA1, Atu);
 const p2 = solveLinearSystem(AtA1, Atv);
 if (!p1 || !p2) return null;
 return [
  [p1[0], p1[1], p1[2]],
  [p2[0], p2[1], p2[2]],
  [0, 0, 1]
 ];
}

function invert3x3(M) {
 const [[a, b, c], [d, e, f], [g, h, i]] = M;
 const A = e * i - f * h, B = -(d * i - f * g), C0 = d * h - e * g;
 const D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g);
 const G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
 const det = a * A + b * B + c * C0;
 if (Math.abs(det) < 1e-11) return null;
 const inv = 1 / det;
 return [
  [A * inv, D * inv, G * inv],
  [B * inv, E * inv, H * inv],
  [C0 * inv, F * inv, I * inv]
 ];
}

function applyH(H, x, y) {
 const w = H[2][0] * x + H[2][1] * y + H[2][2];
 if (Math.abs(w) < 1e-9) return [NaN, NaN];
 return [
  (H[0][0] * x + H[0][1] * y + H[0][2]) / w,
  (H[1][0] * x + H[1][1] * y + H[1][2]) / w
 ];
}

function hsvToRgbByte(hNorm, s, v) {
 const h = ((hNorm % 1) + 1) % 1;
 const i = Math.floor(h * 6);
 const f = h * 6 - i;
 const p = v * (1 - s);
 const q = v * (1 - f * s);
 const t = v * (1 - (1 - f) * s);
 let r = 0, g = 0, b = 0;
 switch (i % 6) {
  case 0: r = v; g = t; b = p; break;
  case 1: r = q; g = v; b = p; break;
  case 2: r = p; g = v; b = t; break;
  case 3: r = p; g = q; b = v; break;
  case 4: r = t; g = p; b = v; break;
  case 5: r = v; g = p; b = q; break;
 }
 return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function mulberry32(seed) {
 let a = seed >>> 0;
 return function() {
  a |= 0; a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
 };
}

function randn(rng) {
 const u1 = Math.max(1e-7, rng()), u2 = rng();
 return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function canvasCoord(canvas, ev) {
 const r = canvas.getBoundingClientRect();
 const scale = Math.min(r.width / canvas.width, r.height / canvas.height);
 const ox = (r.width - canvas.width * scale) / 2;
 const oy = (r.height - canvas.height * scale) / 2;
 return [
  (ev.clientX - r.left - ox) / scale,
  (ev.clientY - r.top - oy) / scale
 ];
}

function matMul(A, B) {
 const m = A.length, k = B.length, n = B[0].length;
 const out = Array.from({length: m}, () => new Array(n).fill(0));
 for (let i = 0; i < m; i++) {
  for (let p = 0; p < k; p++) {
   for (let j = 0; j < n; j++) out[i][j] += A[i][p] * B[p][j];
  }
 }
 return out;
}

function matAdd(A, B, sign = 1) {
 return A.map((row, i) => row.map((v, j) => v + sign * B[i][j]));
}

function matTranspose(A) {
 return A[0].map((_, j) => A.map(row => row[j]));
}

window.registerStereoMotionLabs = function(A) {
 const {initializers, select, range, figure, mount, onControls, g, value, num, fmt, ranges} = A;

 // =========================================================================
 // 1. 11-4.3 RANSAC vs OLS 含外点鲁棒直线拟合实验
 // =========================================================================
 initializers['ransac-line-lab'] = async section => {
  let seedBase = 2026;
  let pts = [];          // {x, y, kind: 'in'|'out'|'user'}
  let trials = [];       // {i, j, line:{nx,ny,c}, inliers:number[]}
  let bestTrial = null;

  const TRUE_K = 0.56, TRUE_B = 1.05; // y = 0.56 x + 1.05 => 0.56 x - y + 1.05 = 0

  function generateDataset(seed) {
   const rng = mulberry32(seed);
   pts = [];
   // 22 个带微弱高斯噪声的真实共线内点
   for (let i = 0; i < 22; i++) {
    const x = 0.7 + (8.6 * i) / 21 + (rng() - 0.5) * 0.18;
    const y = TRUE_K * x + TRUE_B + randn(rng) * 0.17;
    pts.push({x: C.clamp(x, 0.4, 9.6), y: C.clamp(y, 0.4, 7.6), kind: 'in'});
   }
   // 9 个显著偏离主线的误匹配外点（偏向左上方与右下方，显著拉歪最小二乘直线）
   const outCoords = [
    [1.1, 6.8], [1.7, 6.2], [2.3, 6.9], [2.8, 5.7], [1.5, 5.3],
    [8.4, 1.1], [9.0, 1.6], [7.8, 0.8], [8.8, 2.3]
   ];
   for (const [ox, oy] of outCoords) {
    pts.push({
     x: C.clamp(ox + (rng() - 0.5) * 0.35, 0.4, 9.6),
     y: C.clamp(oy + (rng() - 0.5) * 0.35, 0.4, 7.6),
     kind: 'out'
    });
   }
   trials = [];
   bestTrial = null;
  }

  function lineFrom2Pts(p1, p2) {
   const dx = p2.x - p1.x, dy = p2.y - p1.y;
   const len = Math.hypot(dx, dy);
   if (len < 1e-6) return null;
   const nx = -dy / len, ny = dx / len;
   const c = -(nx * p1.x + ny * p1.y);
   return {nx, ny, c};
  }

  // 对给定点集拟合正交总体最小二乘直线 nx*x + ny*y + c = 0
  function fitTLS(indices) {
   if (indices.length < 2) return null;
   let mx = 0, my = 0;
   for (const idx of indices) { mx += pts[idx].x; my += pts[idx].y; }
   mx /= indices.length; my /= indices.length;
   let sxx = 0, syy = 0, sxy = 0;
   for (const idx of indices) {
    const dx = pts[idx].x - mx, dy = pts[idx].y - my;
    sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
   }
   // 最小特征值对应的法向量
   const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
   const nx = -Math.sin(theta), ny = Math.cos(theta);
   return {nx, ny, c: -(nx * mx + ny * my)};
  }

  function fitOLSAll() {
   const n = pts.length;
   let sx = 0, sy = 0, sxx = 0, sxy = 0;
   for (const p of pts) { sx += p.x; sy += p.y; sxx += p.x * p.x; sxy += p.x * p.y; }
   const denom = n * sxx - sx * sx;
   if (Math.abs(denom) < 1e-9) return {nx: 1, ny: 0, c: -sx / n, k: Infinity, b: 0};
   const k = (n * sxy - sx * sy) / denom;
   const b = (sy - k * sx) / n;
   const len = Math.hypot(k, -1);
   return {nx: k / len, ny: -1 / len, c: b / len, k, b};
  }

  function countInliers(line, delta) {
   const arr = [];
   for (let k = 0; k < pts.length; k++) {
    const d = Math.abs(line.nx * pts[k].x + line.ny * pts[k].y + line.c);
    if (d <= delta) arr.push(k);
   }
   return arr;
  }

  function recomputeScores(delta) {
   bestTrial = null;
   for (const tr of trials) {
    tr.inliers = countInliers(tr.line, delta);
    if (!bestTrial || tr.inliers.length > bestTrial.inliers.length) {
     bestTrial = tr;
    }
   }
  }

  let sampleRng = mulberry32(9001);
  function runTrials(count, delta) {
   const n = pts.length;
   if (n < 2) return;
   for (let c = 0; c < count; c++) {
    let i = Math.floor(sampleRng() * n);
    let j = Math.floor(sampleRng() * (n - 1));
    if (j >= i) j++;
    const line = lineFrom2Pts(pts[i], pts[j]);
    if (!line) continue;
    const inliers = countInliers(line, delta);
    const tr = {i, j, line, inliers};
    trials.push(tr);
    if (!bestTrial || tr.inliers.length > bestTrial.inliers.length) {
     bestTrial = tr;
    }
   }
   if (trials.length > 60) trials = trials.slice(trials.length - 60);
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   range('rl-delta', '内点垂直容差带 δ', 0.15, 1.10, 0.05, 0.40) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="rl-step1" type="button" class="primary">🎲 随机抽样 1 次</button>` +
   `<button id="rl-step15" type="button">⚡ 连抽 15 次</button>` +
   `<button id="rl-clear-user" type="button">清除手添外点</button>` +
   `<button id="rl-reset" type="button">重新生成样本</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('rl-plane', '① 含离群外点的观测点集与 OLS vs. RANSAC 拟合直线（点击空白处可添加极端外点）', '红色实线：被全部外点平方误差拖歪的最小二乘（OLS）；橙色虚线与双星点：本轮抽出的 2 颗种子；绿色实线与绿带：得票最高的 RANSAC 冠军模型。') +
   figure('rl-votes', '② 各轮随机抽样内点得票记录与理论所需抽样次数 N', '柱状图记录每轮 2 点假设赢得的内点票数；绿线标示历史最高票数。') +
   `</div>` +
   `<div class="result-strip" id="rl-info" aria-live="polite"></div>`
  );

  const cvPlane = g(root, 'rl-plane'), cvVotes = g(root, 'rl-votes');
  cvPlane.width = 480; cvPlane.height = 320;
  cvVotes.width = 440; cvVotes.height = 320;
  cvPlane.classList.add('clickable');

  const PAD = 34, XMAX = 10, YMAX = 8;
  const toX = x => PAD + (x / XMAX) * (cvPlane.width - 2 * PAD);
  const toY = y => cvPlane.height - PAD - (y / YMAX) * (cvPlane.height - 2 * PAD);
  const fromX = px => ((px - PAD) / (cvPlane.width - 2 * PAD)) * XMAX;
  const fromY = py => ((cvPlane.height - PAD - py) / (cvPlane.height - 2 * PAD)) * YMAX;

  function clipLineSegment(line, offsetC = 0) {
   // nx*x + ny*y + (c + offsetC) = 0 intersected with [0, XMAX] x [0, YMAX]
   const cc = line.c + offsetC;
   const hits = [];
   if (Math.abs(line.ny) > 1e-8) {
    const y0 = -(line.nx * 0 + cc) / line.ny;
    if (y0 >= -0.01 && y0 <= YMAX + 0.01) hits.push([0, y0]);
    const y1 = -(line.nx * XMAX + cc) / line.ny;
    if (y1 >= -0.01 && y1 <= YMAX + 0.01) hits.push([XMAX, y1]);
   }
   if (Math.abs(line.nx) > 1e-8) {
    const x0 = -(line.ny * 0 + cc) / line.nx;
    if (x0 > 0.01 && x0 < XMAX - 0.01) hits.push([x0, 0]);
    const x1 = -(line.ny * YMAX + cc) / line.nx;
    if (x1 > 0.01 && x1 < XMAX - 0.01) hits.push([x1, YMAX]);
   }
   if (hits.length < 2) return null;
   return [hits[0], hits[hits.length - 1]];
  }

  function drawBand(ctx, line, delta, fillStyle) {
   // Build polygon of |nx*x + ny*y + c| <= delta inside [0, XMAX] x [0, YMAX]
   let poly = [[0, 0], [XMAX, 0], [XMAX, YMAX], [0, YMAX]];
   function clipHalfPlane(polyIn, a, b, c) {
    // Keep a*x + b*y + c >= 0
    const out = [];
    for (let i = 0; i < polyIn.length; i++) {
     const P = polyIn[i], Q = polyIn[(i + 1) % polyIn.length];
     const vP = a * P[0] + b * P[1] + c, vQ = a * Q[0] + b * Q[1] + c;
     if (vP >= 0) out.push(P);
     if ((vP >= 0 && vQ < 0) || (vP < 0 && vQ >= 0)) {
      const t = vP / (vP - vQ);
      out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
     }
    }
    return out;
   }
   poly = clipHalfPlane(poly, line.nx, line.ny, line.c + delta);
   poly = clipHalfPlane(poly, -line.nx, -line.ny, -line.c + delta);
   if (poly.length < 3) return;
   ctx.fillStyle = fillStyle;
   ctx.beginPath();
   poly.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(toX(x), toY(y));
    else ctx.lineTo(toX(x), toY(y));
   });
   ctx.closePath();
   ctx.fill();
  }

  function drawLine(ctx, line, stroke, width, dash = []) {
   const seg = clipLineSegment(line, 0);
   if (!seg) return;
   ctx.save();
   ctx.strokeStyle = stroke;
   ctx.lineWidth = width;
   ctx.setLineDash(dash);
   ctx.beginPath();
   ctx.moveTo(toX(seg[0][0]), toY(seg[0][1]));
   ctx.lineTo(toX(seg[1][0]), toY(seg[1][1]));
   ctx.stroke();
   ctx.restore();
  }

  function render() {
   const delta = num(root, 'rl-delta');
   recomputeScores(delta);

   const ctx = cvPlane.getContext('2d');
   const W = cvPlane.width, H = cvPlane.height;
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   // Grid
   ctx.strokeStyle = '#e6ece8';
   ctx.lineWidth = 1;
   ctx.font = '10px Segoe UI, sans-serif';
   ctx.fillStyle = '#64748b';
   for (let x = 0; x <= XMAX; x += 2) {
    const px = toX(x);
    ctx.beginPath(); ctx.moveTo(px, PAD); ctx.lineTo(px, H - PAD); ctx.stroke();
    ctx.fillText(String(x), px - 3, H - PAD + 14);
   }
   for (let y = 0; y <= YMAX; y += 2) {
    const py = toY(y);
    ctx.beginPath(); ctx.moveTo(PAD, py); ctx.lineTo(W - PAD, py); ctx.stroke();
    ctx.fillText(String(y), PAD - 14, py + 3);
   }
   ctx.strokeStyle = '#94a3b8';
   ctx.strokeRect(PAD, PAD, W - 2 * PAD, H - 2 * PAD);

   // True underlying line (faint gray dashed)
   const trueLen = Math.hypot(TRUE_K, -1);
   const trueLine = {nx: TRUE_K / trueLen, ny: -1 / trueLen, c: TRUE_B / trueLen};
   drawLine(ctx, trueLine, '#94a3b8', 1.3, [4, 4]);

   // Champion RANSAC refined line & tolerance band
   let refinedLine = null;
   let bestInlierSet = new Set();
   if (bestTrial) {
    refinedLine = fitTLS(bestTrial.inliers) || bestTrial.line;
    const refInliers = countInliers(refinedLine, delta);
    bestInlierSet = new Set(refInliers.length >= bestTrial.inliers.length ? refInliers : bestTrial.inliers);
    drawBand(ctx, refinedLine, delta, 'rgba(22, 163, 74, 0.14)');
    drawLine(ctx, refinedLine, '#16a34a', 2.6);
   }

   // Current trial line (orange dashed)
   const lastTrial = trials.length ? trials[trials.length - 1] : null;
   if (lastTrial) {
    drawBand(ctx, lastTrial.line, delta, 'rgba(234, 88, 12, 0.08)');
    drawLine(ctx, lastTrial.line, '#ea580c', 1.6, [6, 4]);
   }

   // OLS line across ALL points (red solid)
   const ols = fitOLSAll();
   drawLine(ctx, ols, '#dc2626', 2.2);

   // Draw points
   pts.forEach((p, idx) => {
    const px = toX(p.x), py = toY(p.y);
    const isSeed = lastTrial && (idx === lastTrial.i || idx === lastTrial.j);
    const isChampIn = bestInlierSet.has(idx);
    ctx.beginPath();
    ctx.arc(px, py, isSeed ? 6.5 : 4.3, 0, Math.PI * 2);
    if (isSeed) {
     ctx.fillStyle = '#f97316';
     ctx.strokeStyle = '#7c2d12';
     ctx.lineWidth = 2.0;
    } else if (isChampIn) {
     ctx.fillStyle = '#16a34a';
     ctx.strokeStyle = '#ffffff';
     ctx.lineWidth = 1.2;
    } else if (p.kind === 'user') {
     ctx.fillStyle = '#b91c1c';
     ctx.strokeStyle = '#ffffff';
     ctx.lineWidth = 1.2;
    } else {
     ctx.fillStyle = '#64748b';
     ctx.strokeStyle = '#ffffff';
     ctx.lineWidth = 1.0;
    }
    ctx.fill();
    ctx.stroke();
   });

   // Legend overlay on left canvas
   ctx.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = 'rgba(255,255,255,0.88)';
   ctx.fillRect(PAD + 6, PAD + 6, 208, 62);
   ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
   ctx.strokeRect(PAD + 6, PAD + 6, 208, 62);
   ctx.fillStyle = '#dc2626'; ctx.fillText('━━ 普通最小二乘 OLS（受外点严重拉偏）', PAD + 12, PAD + 23);
   ctx.fillStyle = '#16a34a'; ctx.fillText('━━ RANSAC 最优一致集重拟合直线', PAD + 12, PAD + 41);
   ctx.fillStyle = '#ea580c'; ctx.fillText('╌╌ 本轮随机抽出的 2 点候选假设', PAD + 12, PAD + 59);

   // Right canvas: Vote bars + theoretical formula card
   const vc = cvVotes.getContext('2d');
   const VW = cvVotes.width, VH = cvVotes.height;
   vc.fillStyle = '#fbfcfa';
   vc.fillRect(0, 0, VW, VH);

   const cL = 42, cR = 16, cT = 24, cH = 148;
   const cW = VW - cL - cR;
   vc.fillStyle = '#ffffff';
   vc.strokeStyle = '#cbd5e1';
   vc.fillRect(cL, cT, cW, cH);
   vc.strokeRect(cL, cT, cW, cH);

   const maxPts = Math.max(10, pts.length);
   vc.fillStyle = '#64748b';
   vc.font = '10px Segoe UI, sans-serif';
   for (const frac of [0, 0.5, 1.0]) {
    const val = Math.round(maxPts * frac);
    const yy = cT + cH - frac * cH;
    vc.strokeStyle = '#eef2f6';
    vc.beginPath(); vc.moveTo(cL, yy); vc.lineTo(cL + cW, yy); vc.stroke();
    vc.fillText(String(val), cL - 22, yy + 3);
   }

   if (trials.length > 0) {
    const bw = Math.min(18, (cW - 8) / trials.length);
    let runBest = 0;
    const bestCurve = [];
    trials.forEach((tr, idx) => {
     const votes = tr.inliers.length;
     if (votes > runBest) runBest = votes;
     const h = (votes / maxPts) * (cH - 8);
     const x = cL + 4 + idx * ((cW - 8) / trials.length);
     const y = cT + cH - h;
     const isLast = idx === trials.length - 1;
     vc.fillStyle = isLast ? '#f97316' : (tr === bestTrial ? '#16a34a' : '#93c5fd');
     vc.fillRect(x, y, Math.max(2, bw - 2), h);
     bestCurve.push([x + Math.max(2, bw - 2) / 2, cT + cH - (runBest / maxPts) * (cH - 8)]);
    });
    vc.strokeStyle = '#15803d';
    vc.lineWidth = 2;
    vc.beginPath();
    bestCurve.forEach(([bx, by], i) => { if (i === 0) vc.moveTo(bx, by); else vc.lineTo(bx, by); });
    vc.stroke();
   }

   // Theoretical stats box
   const nonInCount = pts.filter(p => p.kind !== 'in').length;
   const eps = nonInCount / Math.max(1, pts.length);
   const pCleanPair = Math.pow(1 - eps, 2);
   const N99 = pCleanPair > 0.001 && pCleanPair < 0.9999
    ? Math.ceil(Math.log(1 - 0.99) / Math.log(1 - pCleanPair))
    : 1;

   const trueAng = Math.atan2(TRUE_K, 1) * 180 / Math.PI;
   const olsAng = Number.isFinite(ols.k) ? Math.atan2(ols.k, 1) * 180 / Math.PI : 90;
   const olsErr = Math.abs(olsAng - trueAng);
   let ransacErrStr = '待抽样';
   if (refinedLine) {
    const rk = Math.abs(refinedLine.ny) > 1e-6 ? -refinedLine.nx / refinedLine.ny : 1e6;
    const rAng = Math.atan2(rk, 1) * 180 / Math.PI;
    ransacErrStr = `${fmt(Math.abs(rAng - trueAng), 2)}°`;
   }

   const boxY = cT + cH + 18;
   vc.fillStyle = '#f8fafc';
   vc.strokeStyle = '#cbd5e1';
   vc.fillRect(14, boxY, VW - 28, VH - boxY - 12);
   vc.strokeRect(14, boxY, VW - 28, VH - boxY - 12);

   vc.font = '11.3px Segoe UI, Microsoft YaHei, sans-serif';
   vc.fillStyle = '#1e293b';
   vc.fillText(`总样本数: ${pts.length}（真实内点 22，外点 ${nonInCount}，外点率 ε = ${fmt(eps * 100, 1)}%）`, 24, boxY + 22);
   vc.fillText(`最小样本 s = 2，99% 置信理论所需抽样次数: N = ${N99} 次`, 24, boxY + 43);
   vc.fillStyle = '#15803d';
   vc.font = 'bold 11.4px Segoe UI, Microsoft YaHei, sans-serif';
   vc.fillText(`已抽样 ${trials.length} 轮 ｜ 最高得票: ${bestInlierSet.size} 票（本轮 ${lastTrial ? lastTrial.inliers.length : 0} 票）`, 24, boxY + 65);
   vc.fillStyle = '#b91c1c';
   vc.fillText(`倾角误差对比 — OLS: ${fmt(olsErr, 2)}°  vs.  RANSAC: ${ransacErrStr}`, 24, boxY + 87);

   g(root, 'rl-info').textContent =
    `当前容差 δ = ${fmt(delta, 2)}，外点率 ε = ${fmt(eps * 100, 1)}%（单次抽中全内点种子概率 (1−ε)² = ${fmt(pCleanPair * 100, 1)}%，理论抽 N = ${N99} 次即可达 99% 成功率）。` +
    `OLS 倾角偏差 ${fmt(olsErr, 2)}°，RANSAC 冠军模型（${bestInlierSet.size} 票）倾角偏差 ${ransacErrStr}。`;
   root.dataset.ready = 'true';
  }

  cvPlane.addEventListener('click', ev => {
   const [px, py] = canvasCoord(cvPlane, ev);
   const x = fromX(px), y = fromY(py);
   if (x >= 0.2 && x <= XMAX - 0.2 && y >= 0.2 && y <= YMAX - 0.2) {
    pts.push({x, y, kind: 'user'});
    render();
   }
  });

  g(root, 'rl-step1').addEventListener('click', () => { runTrials(1, num(root, 'rl-delta')); render(); });
  g(root, 'rl-step15').addEventListener('click', () => { runTrials(15, num(root, 'rl-delta')); render(); });
  g(root, 'rl-clear-user').addEventListener('click', () => {
   pts = pts.filter(p => p.kind !== 'user');
   render();
  });
  g(root, 'rl-reset').addEventListener('click', () => {
   seedBase += 17;
   generateDataset(seedBase);
   runTrials(1, num(root, 'rl-delta'));
   render();
  });

  generateDataset(seedBase);
  runTrials(3, 0.40);
  onControls(root, render);
  render();
 };

 // =========================================================================
 // 2. 12.1 针孔相机模型内外参联动三维投影实验
 // =========================================================================
 initializers['pinhole-projection-lab'] = async section => {
  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px">` +
   range('pp-f', '内参等效焦距 f（px）', 260, 860, 20, 480) +
   range('pp-cx', '内参主点横坐标 cₓ（px）', 180, 460, 10, 320) +
   range('pp-tz', '外参相机距离 t_z（m）', 2.4, 7.2, 0.2, 4.2) +
   range('pp-yaw', '外参相机偏航角 Yaw（°）', -40, 40, 2, 20) +
   `</div>` +
   `<div class="image-pair">` +
   figure('pp-3d', '① 世界坐标系中的三维目标与相机视锥几何', '相机光心 O_C 与视锥张角随 f、t_z、Yaw 同步变化；f 越大视锥张角越窄（长焦远摄），t_z 越小近大远小透视越强烈。') +
   figure('pp-2d', '② 640×480 二维像素成像平面 (u, v)', '红色十字标示主点 (cₓ, cᵧ = 240)，灰色虚线标示传感器几何中心 (320, 240)。') +
   `</div>` +
   `<div class="result-strip" id="pp-info" aria-live="polite"></div>`
  );

  const cv3d = g(root, 'pp-3d'), cv2d = g(root, 'pp-2d');
  cv3d.width = 460; cv3d.height = 320;
  cv2d.width = 460; cv2d.height = 320;

  // 非对称三维小房模型顶点 (X_W 向右, Y_W 向上, Z_W 朝外，成像时 Y_C 向下)
  const VERTS = [
   [-0.85, 0.0, -0.65], [0.85, 0.0, -0.65], [0.85, 0.0, 0.65], [-0.85, 0.0, 0.65], // 0..3 底面
   [-0.85, 1.05, -0.65], [0.85, 1.05, -0.65], [0.85, 1.05, 0.65], [-0.85, 1.05, 0.65], // 4..7 檐口
   [0.0, 1.68, -0.65], [0.0, 1.68, 0.65],                                             // 8,9 屋脊
   [-0.22, 0.0, -0.651], [0.22, 0.0, -0.651], [0.22, 0.68, -0.651], [-0.22, 0.68, -0.651], // 10..13 前门
   [0.851, 0.42, -0.22], [0.851, 0.42, 0.28], [0.851, 0.82, 0.28], [0.851, 0.82, -0.22]    // 14..17 侧窗
  ];
  const FACES = [
   {idx: [0, 1, 5, 4], fill: 'rgba(191, 219, 254, 0.65)', stroke: '#1d4ed8'},
   {idx: [1, 2, 6, 5], fill: 'rgba(167, 243, 208, 0.65)', stroke: '#047857'},
   {idx: [2, 3, 7, 6], fill: 'rgba(226, 232, 240, 0.55)', stroke: '#475569'},
   {idx: [3, 0, 4, 7], fill: 'rgba(254, 243, 199, 0.60)', stroke: '#b45309'},
   {idx: [4, 5, 8],    fill: 'rgba(254, 202, 202, 0.75)', stroke: '#b91c1c'},
   {idx: [7, 6, 9],    fill: 'rgba(252, 165, 165, 0.65)', stroke: '#991b1b'},
   {idx: [4, 8, 9, 7], fill: 'rgba(253, 186, 116, 0.72)', stroke: '#c2410c'},
   {idx: [5, 6, 9, 8], fill: 'rgba(251, 146, 60, 0.72)',  stroke: '#9a3412'},
   {idx: [10, 11, 12, 13], fill: 'rgba(124, 45, 18, 0.85)', stroke: '#431407'},
   {idx: [14, 15, 16, 17], fill: 'rgba(56, 189, 248, 0.85)', stroke: '#0369a1'}
  ];

  // 外部观察者把三维世界坐标投到左侧示意画布
  function obsProj(X, Y, Z) {
   const ay = -0.56, ax = 0.42;
   const x1 = X * Math.cos(ay) - Z * Math.sin(ay);
   const z1 = X * Math.sin(ay) + Z * Math.cos(ay);
   const y2 = Y * Math.cos(ax) - z1 * Math.sin(ax);
   const z2 = Y * Math.sin(ax) + z1 * Math.cos(ax);
   const sc = 56 * (9 / (9 + z2 * 0.35));
   return [255 + x1 * sc, 215 - y2 * sc, z2];
  }

  function render() {
   const f = num(root, 'pp-f');
   const cx = num(root, 'pp-cx'), cy = 240;
   const tz = num(root, 'pp-tz');
   const yawDeg = num(root, 'pp-yaw');
   const yaw = yawDeg * Math.PI / 180;

   // 相机光心绕房子中心 (0, 0.65, 0) 在半径 tz 圆弧上偏航观察
   const target = [0, 0.68, 0];
   const camPos = [
    target[0] + tz * Math.sin(yaw),
    target[1] + 0.55,
    target[2] - tz * Math.cos(yaw)
   ];
   // 构造相机坐标系正交基 (zAxis 指向房子中心, xAxis 水平向右, yAxis 像素向下)
   let zx = target[0] - camPos[0], zy = target[1] - camPos[1], zz = target[2] - camPos[2];
   const zLen = Math.hypot(zx, zy, zz);
   zx /= zLen; zy /= zLen; zz /= zLen;
   // up = (0, 1, 0), xAxis = normalize(zAxis x (-up)) = normalize(up x zAxis)?
   // 右手系：X_C 向右, Y_C 向下, Z_C 向前 => X_C x Y_C = Z_C => X_C = normalize(Z_C x (0,-1,0)) = normalize((zz, 0, -zx))?
   // 验证：当 camPos=(0, 0.68, -4), Z_C=(0, 0, 1)，希望世界 +X 在画面右侧 (+u): X_C = (1, 0, 0)!
   // (zz, 0, -zx) = (1, 0, 0)！且 Y_C = Z_C x X_C = (0,0,1)x(1,0,0) = (0, 1, 0)？不对，世界 Y 向上，像素 v 向下，所以 Y_C 应该指向 (0, -1, 0)！
   // 检查右手系：(1,0,0) x (0,-1,0) = (0, 0, -1) != Z_C。若世界系采用右手系 (X右, Y上, Z朝观察者)，当相机在 Z=-4 看向 +Z 时，画面右侧其实是世界 -X 或将世界 Z 取朝里！
   // 最清晰一致的右手世界系：X_W 向右，Y_W 向上，Z_W 朝屏幕里 (+Z_W 为深度方向)，相机位于 Z_W = -tz 看向 +Z_W：
   // 此时 X_C = (1,0,0) (向右), Y_C = (0,-1,0) (向下)? (1,0,0)x(0,-1,0)=(0,0,-1)，若要右手系 R det=+1，令世界系 (X_W 右, Y_W 下, Z_W 前) 或直接用 X_W 右, Z_W 深, Y_W 高(左手高度显示) 即可！
   let xx = zz, xy = 0, xz = -zx; // 当 Z_C=(0,0,1) 时 X_C=(1,0,0)
   const xLen = Math.hypot(xx, xy, xz) || 1;
   xx /= xLen; xz /= xLen;
   // 令 Y_C 指向画面下方（与 Z_C, X_C 正交）：up=(0,1,0) 投影取反
   let yx = -(zy * xz - zz * xy), yy = -(zz * xx - zx * xz), yz = -(zx * xy - zy * xx);
   const yLen = Math.hypot(yx, yy, yz) || 1;
   yx /= yLen; yy /= yLen; yz /= yLen;

   function worldToCam(P) {
    const dx = P[0] - camPos[0], dy = P[1] - camPos[1], dz = P[2] - camPos[2];
    return [
     dx * xx + dy * xy + dz * xz,
     dx * yx + dy * yy + dz * yz,
     dx * zx + dy * zy + dz * zz
    ];
   }

   // ---------- 绘制左图：三维世界与相机视锥 ----------
   const c3 = cv3d.getContext('2d');
   c3.fillStyle = '#fbfcfa';
   c3.fillRect(0, 0, cv3d.width, cv3d.height);

   // 地面参考网格
   c3.strokeStyle = '#e2e8f0';
   c3.lineWidth = 1;
   for (let g0 = -2; g0 <= 2; g0++) {
    const a = obsProj(g0, 0, -2), b = obsProj(g0, 0, 2);
    c3.beginPath(); c3.moveTo(a[0], a[1]); c3.lineTo(b[0], b[1]); c3.stroke();
    const c = obsProj(-2, 0, g0), d = obsProj(2, 0, g0);
    c3.beginPath(); c3.moveTo(c[0], c[1]); c3.lineTo(d[0], d[1]); c3.stroke();
   }

   // 绘制三维房子（按观察者深度排序）
   const houseFaces3D = FACES.map(fc => {
    const pts = fc.idx.map(i => obsProj(...VERTS[i]));
    const zAvg = pts.reduce((s, p) => s + p[2], 0) / pts.length;
    return {fc, pts, zAvg};
   }).sort((a, b) => b.zAvg - a.zAvg);

   for (const {fc, pts} of houseFaces3D) {
    c3.fillStyle = fc.fill;
    c3.strokeStyle = fc.stroke;
    c3.lineWidth = 1.2;
    c3.beginPath();
    pts.forEach((p, i) => { if (i === 0) c3.moveTo(p[0], p[1]); else c3.lineTo(p[0], p[1]); });
    c3.closePath();
    c3.fill();
    c3.stroke();
   }

   // 绘制相机光心与视锥 (虚拟像平面置于光心前方 dPlane = 1.05 m)
   const dPlane = 1.05;
   const halfW = (320 / f) * dPlane, halfH = (240 / f) * dPlane;
   const frustumCorners3D = [
    [-halfW, -halfH, dPlane],
    [ halfW, -halfH, dPlane],
    [ halfW,  halfH, dPlane],
    [-halfW,  halfH, dPlane]
   ].map(([lx, ly, lz]) => [
    camPos[0] + lx * xx + ly * yx + lz * zx,
    camPos[1] + lx * xy + ly * yy + lz * zy,
    camPos[2] + lx * xz + ly * yz + lz * zz
   ]);

   const oCam = obsProj(...camPos);
   const fPts = frustumCorners3D.map(P => obsProj(...P));

   // 投射两条代表性光线（屋脊顶点 8 -> 光心 O_C）
   for (const vi of [8, 1, 4]) {
    const vp = obsProj(...VERTS[vi]);
    c3.save();
    c3.setLineDash([4, 3]);
    c3.strokeStyle = 'rgba(234, 179, 8, 0.72)';
    c3.lineWidth = 1.1;
    c3.beginPath(); c3.moveTo(vp[0], vp[1]); c3.lineTo(oCam[0], oCam[1]); c3.stroke();
    c3.restore();
   }

   // 视锥棱线与虚拟成像平面
   c3.strokeStyle = '#0f766e';
   c3.lineWidth = 1.4;
   for (const fp of fPts) {
    c3.beginPath(); c3.moveTo(oCam[0], oCam[1]); c3.lineTo(fp[0], fp[1]); c3.stroke();
   }
   c3.fillStyle = 'rgba(20, 184, 166, 0.18)';
   c3.beginPath();
   fPts.forEach((fp, i) => { if (i === 0) c3.moveTo(fp[0], fp[1]); else c3.lineTo(fp[0], fp[1]); });
   c3.closePath();
   c3.fill();
   c3.stroke();

   // 光心圆点
   c3.fillStyle = '#0f172a';
   c3.beginPath(); c3.arc(oCam[0], oCam[1], 5.2, 0, Math.PI * 2); c3.fill();
   c3.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
   c3.fillText('相机光心 O_C', Math.max(8, oCam[0] - 34), Math.min(cv3d.height - 10, oCam[1] + 18));

   const fovDeg = 2 * Math.atan(320 / f) * 180 / Math.PI;
   c3.fillStyle = '#0f766e';
   c3.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   c3.fillText(`水平视场角 FOV = ${fmt(fovDeg, 1)}°  |  相机距离 t_z = ${fmt(tz, 1)} m`, 12, 20);

   // ---------- 绘制右图：640x480 像素平面 ----------
   const c2 = cv2d.getContext('2d');
   c2.fillStyle = '#f1f5f9';
   c2.fillRect(0, 0, cv2d.width, cv2d.height);

   const padX = 30, padY = 16;
   const sW = 400, sH = 300; // 4:3 等比对应 640x480
   const mapU = u => padX + (u / 640) * sW;
   const mapV = v => padY + (v / 480) * sH;

   c2.fillStyle = '#ffffff';
   c2.strokeStyle = '#334155';
   c2.lineWidth = 1.6;
   c2.fillRect(padX, padY, sW, sH);

   c2.save();
   c2.beginPath();
   c2.rect(padX, padY, sW, sH);
   c2.clip();

   // 传感器几何中心 (320, 240) 灰虚线
   c2.strokeStyle = '#e2e8f0';
   c2.lineWidth = 1;
   c2.setLineDash([4, 4]);
   c2.beginPath();
   c2.moveTo(mapU(320), padY); c2.lineTo(mapU(320), padY + sH);
   c2.moveTo(padX, mapV(240)); c2.lineTo(padX + sW, mapV(240));
   c2.stroke();
   c2.setLineDash([]);

   // 将所有顶点投影至像素坐标: u = f * X_C / Z_C + cx, v = f * Y_C / Z_C + cy
   const camVerts = VERTS.map(worldToCam);
   const pixVerts = camVerts.map(([XC, YC, ZC]) => {
    const zSafe = Math.max(0.15, ZC);
    return [f * (XC / zSafe) + cx, f * (YC / zSafe) + cy, ZC];
   });

   const sortedFaces2D = FACES.map(fc => {
    const zAvg = fc.idx.reduce((s, idx) => s + camVerts[idx][2], 0) / fc.idx.length;
    return {fc, zAvg};
   }).sort((a, b) => b.zAvg - a.zAvg);

   for (const {fc} of sortedFaces2D) {
    c2.fillStyle = fc.fill;
    c2.strokeStyle = fc.stroke;
    c2.lineWidth = 1.5;
    c2.beginPath();
    fc.idx.forEach((vi, i) => {
     const px = mapU(pixVerts[vi][0]), py = mapV(pixVerts[vi][1]);
     if (i === 0) c2.moveTo(px, py); else c2.lineTo(px, py);
    });
    c2.closePath();
    c2.fill();
    c2.stroke();
   }

   // 主点 (cx, cy) 红色十字准星
   const pcx = mapU(cx), pcy = mapV(cy);
   c2.strokeStyle = '#dc2626';
   c2.lineWidth = 1.6;
   c2.beginPath();
   c2.moveTo(pcx - 8, pcy); c2.lineTo(pcx + 8, pcy);
   c2.moveTo(pcx, pcy - 8); c2.lineTo(pcx, pcy + 8);
   c2.stroke();
   c2.fillStyle = '#dc2626';
   c2.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
   c2.fillText(`主点 (${cx}, 240)`, pcx + 6, pcy - 6);

   // 内参矩阵 K 小卡片
   c2.fillStyle = 'rgba(255,255,255,0.90)';
   c2.fillRect(padX + 8, padY + 8, 168, 54);
   c2.strokeStyle = '#cbd5e1'; c2.lineWidth = 1;
   c2.strokeRect(padX + 8, padY + 8, 168, 54);
   c2.fillStyle = '#1e293b';
   c2.font = '10.5px Consolas, Segoe UI, monospace';
   c2.fillText(`K = [ ${String(f).padStart(3)}   0   ${String(cx).padStart(3)} ]`, padX + 14, padY + 24);
   c2.fillText(`    [   0 ${String(f).padStart(3)}   240 ]`, padX + 14, padY + 39);
   c2.fillText(`    [   0   0     1 ]`, padX + 14, padY + 54);

   c2.restore();
   c2.strokeStyle = '#334155';
   c2.lineWidth = 1.6;
   c2.strokeRect(padX, padY, sW, sH);

   const apex = pixVerts[8];
   g(root, 'pp-info').textContent =
    `投影读数：内参 f = ${f} px（水平视场角 ${fmt(fovDeg, 1)}°），主点 (cₓ, cᵧ) = (${cx}, 240)；外参相机距离 t_z = ${fmt(tz, 1)} m，偏航角 Yaw = ${yawDeg}°。` +
    `当前屋脊顶点深度 Z_C = ${fmt(apex[2], 2)} m，投影至像素坐标 (u, v) = (${fmt(apex[0], 1)}, ${fmt(apex[1], 1)})。`;
   root.dataset.ready = 'true';
  }

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 3. 12.3 四点平面单应透视变换与斜拍文档矫正实验
 // =========================================================================
 initializers['homography-quad-lab'] = async section => {
  // 预渲染两张清晰源图：1) 正面标准教材卡片 (260x300) 并透视投影到斜拍桌面 (380x300)；2) 标准棋盘海报
  const DOC_W = 240, DOC_H = 280;
  const DESK_W = 380, DESK_H = 300;
  const TRUE_DOC_QUAD = [[92, 34], [296, 56], [344, 266], [44, 246]]; // 斜拍桌面中纸张的真实四角

  const docCleanCv = document.createElement('canvas');
  docCleanCv.width = DOC_W; docCleanCv.height = DOC_H;
  {
   const dc = docCleanCv.getContext('2d');
   dc.fillStyle = '#fffdf7';
   dc.fillRect(0, 0, DOC_W, DOC_H);
   dc.strokeStyle = '#1e3a8a'; dc.lineWidth = 4;
   dc.strokeRect(10, 10, DOC_W - 20, DOC_H - 20);
   // 标题横幅
   dc.fillStyle = '#1d4ed8';
   dc.fillRect(22, 24, DOC_W - 44, 34);
   dc.fillStyle = '#ffffff';
   dc.font = 'bold 16px Microsoft YaHei, sans-serif';
   dc.textAlign = 'center';
   dc.fillText('DIP 透视矫正页', DOC_W / 2, 47);
   // 正交参考方格与正圆（检验透视扶正后圆是否恢复正圆、横竖线是否垂直）
   dc.strokeStyle = '#94a3b8'; dc.lineWidth = 1;
   for (let r = 0; r <= 5; r++) {
    const yy = 74 + r * 30;
    dc.beginPath(); dc.moveTo(24, yy); dc.lineTo(DOC_W - 24, yy); dc.stroke();
   }
   for (let c = 0; c <= 6; c++) {
    const xx = 24 + c * 32;
    dc.beginPath(); dc.moveTo(xx, 74); dc.lineTo(xx, 224); dc.stroke();
   }
   dc.strokeStyle = '#0f766e'; dc.lineWidth = 3;
   dc.beginPath(); dc.arc(88, 149, 38, 0, Math.PI * 2); dc.stroke();
   dc.fillStyle = '#ea580c';
   dc.fillRect(148, 114, 52, 70);
   dc.fillStyle = '#ffffff';
   dc.font = 'bold 26px Segoe UI, sans-serif';
   dc.fillText('H', 174, 159);
   dc.fillStyle = '#334155';
   dc.font = '12px Microsoft YaHei, sans-serif';
   dc.fillText('平行与正交结构检验基准', DOC_W / 2, 252);
  }
  const docCleanPixels = docCleanCv.getContext('2d').getImageData(0, 0, DOC_W, DOC_H);

  // 将正面文档通过真实单应透视贴到木纹桌面上，生成斜拍照片
  const deskPixels = new Uint8ClampedArray(DESK_W * DESK_H * 4);
  {
   const H_doc_to_desk = solveHomography4Pt(
    [[0, 0], [DOC_W - 1, 0], [DOC_W - 1, DOC_H - 1], [0, DOC_H - 1]],
    TRUE_DOC_QUAD
   );
   const H_desk_to_doc = invert3x3(H_doc_to_desk);
   for (let y = 0; y < DESK_H; y++) {
    for (let x = 0; x < DESK_W; x++) {
     const idx = (y * DESK_W + x) * 4;
     // 桌面底色
     const grain = Math.sin(y * 0.14 + Math.sin(x * 0.04) * 2) * 8;
     deskPixels[idx] = C.byte(78 + grain);
     deskPixels[idx + 1] = C.byte(64 + grain * 0.8);
     deskPixels[idx + 2] = C.byte(52 + grain * 0.6);
     deskPixels[idx + 3] = 255;

     const [sx, sy] = applyH(H_desk_to_doc, x, y);
     if (sx >= 0 && sx <= DOC_W - 1 && sy >= 0 && sy <= DOC_H - 1) {
      const ix = Math.min(DOC_W - 2, Math.max(0, Math.floor(sx)));
      const iy = Math.min(DOC_H - 2, Math.max(0, Math.floor(sy)));
      const fx = sx - ix, fy = sy - iy;
      for (let c = 0; c < 3; c++) {
       const v00 = docCleanPixels.data[(iy * DOC_W + ix) * 4 + c];
       const v10 = docCleanPixels.data[(iy * DOC_W + ix + 1) * 4 + c];
       const v01 = docCleanPixels.data[((iy + 1) * DOC_W + ix) * 4 + c];
       const v11 = docCleanPixels.data[((iy + 1) * DOC_W + ix + 1) * 4 + c];
       const val = (1 - fx) * (1 - fy) * v00 + fx * (1 - fy) * v10 + (1 - fx) * fy * v01 + fx * fy * v11;
       deskPixels[idx + c] = C.byte(val);
      }
     }
    }
   }
  }

  let docHandles = [[66, 52], [312, 42], [326, 252], [56, 262]]; // 初始略微偏斜，方便用户拖拽或一键吸附
  let freeHandles = [[65, 42], [295, 58], [348, 258], [38, 242]];
  let affineLock = false;
  let dragIdx = -1;

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('hq-mode', '实验任务模式', [
    ['doc', '① 斜拍文档四点透视扶正（拖拽左图 4 个角点提取正面矩形）'],
    ['free', '② 自由透视变形（拖拽右图 4 个角点观察梯形近大远小与 h₃₁, h₃₂）']
   ], 'doc') +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="hq-snap" type="button" class="primary">✨ 一键对齐文档四角</button>` +
   `<button id="hq-affine" type="button">对比：切换为 6 自由度仿射 (h₃₁=h₃₂=0)</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('hq-left', '① 输入图像平面', '模式①中拖动 P₁~P₄ 套住斜拍纸张四角；彩色圆点代表 4 对同名控制点。') +
   figure('hq-right', '② 3×3 矩阵变换输出与实时 H 数值', '留意矩阵第三行透视项 [h₃₁, h₃₂, 1]：仅当含透视倾斜时非零；强制仿射无法消除梯形畸变。') +
   `</div>` +
   `<div class="result-strip" id="hq-info" aria-live="polite"></div>`
  );

  const cvL = g(root, 'hq-left'), cvR = g(root, 'hq-right');
  cvL.width = DESK_W; cvL.height = DESK_H;
  cvR.width = DESK_W; cvR.height = DESK_H;
  cvL.style.touchAction = 'none';
  cvR.style.touchAction = 'none';

  const HANDLE_COLS = ['#dc2626', '#2563eb', '#16a34a', '#d97706'];
  const HANDLE_LBLS = ['P₁(左上)', 'P₂(右上)', 'P₃(右下)', 'P₄(左下)'];

  function drawQuadHandles(ctx, quad, interactive) {
   ctx.save();
   ctx.strokeStyle = affineLock ? '#d97706' : '#14b8a6';
   ctx.lineWidth = 2.2;
   ctx.setLineDash(affineLock ? [5, 4] : []);
   ctx.beginPath();
   quad.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
   ctx.closePath();
   ctx.stroke();
   ctx.restore();

   quad.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, interactive ? 7.5 : 5.0, 0, Math.PI * 2);
    ctx.fillStyle = HANDLE_COLS[i];
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = 2.5;
    const lx = C.clamp(x + (i === 1 || i === 2 ? 10 : -52), 4, DESK_W - 56);
    const ly = C.clamp(y + (i < 2 ? -10 : 18), 14, DESK_H - 6);
    ctx.strokeText(HANDLE_LBLS[i], lx, ly);
    ctx.fillText(HANDLE_LBLS[i], lx, ly);
   });
  }

  function drawMatrixBadge(ctx, H) {
   if (!H) return;
   const bx = 8, by = 8, bw = 204, bh = 66;
   ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
   ctx.fillRect(bx, by, bw, bh);
   ctx.strokeStyle = affineLock ? '#f59e0b' : '#2dd4bf';
   ctx.lineWidth = 1.2;
   ctx.strokeRect(bx, by, bw, bh);
   ctx.font = '10.5px Consolas, Segoe UI, monospace';
   const f3 = v => (v >= 0 ? ' ' : '') + v.toFixed(4);
   ctx.fillStyle = '#e2e8f0';
   ctx.fillText(`H = [${f3(H[0][0])} ${f3(H[0][1])} ${H[0][2].toFixed(1).padStart(6)}]`, bx + 7, by + 18);
   ctx.fillText(`    [${f3(H[1][0])} ${f3(H[1][1])} ${H[1][2].toFixed(1).padStart(6)}]`, bx + 7, by + 36);
   ctx.fillStyle = affineLock ? '#fcd34d' : '#5eead4';
   ctx.fillText(`    [${f3(H[2][0])} ${f3(H[2][1])}  1.0000]`, bx + 7, by + 54);
  }

  function render() {
   const mode = value(root, 'hq-mode');
   g(root, 'hq-snap').textContent = mode === 'doc' ? '✨ 一键对齐文档四角' : '↺ 重置梯形透视四角';
   g(root, 'hq-affine').textContent = affineLock
    ? '当前：6 自由度仿射 (h₃₁=h₃₂=0)，点击切回单应 H'
    : '对比：切换为 6 自由度仿射 (h₃₁=h₃₂=0)';
   cvL.style.cursor = mode === 'doc' ? 'grab' : 'default';
   cvR.style.cursor = mode === 'free' ? 'grab' : 'default';

   const cL = cvL.getContext('2d'), cR = cvR.getContext('2d');
   const dstRect = [[70, 10], [70 + DOC_W - 1, 10], [70 + DOC_W - 1, 10 + DOC_H - 1], [70, 10 + DOC_H - 1]];
   const srcDocLocal = [[0, 0], [DOC_W - 1, 0], [DOC_W - 1, DOC_H - 1], [0, DOC_H - 1]];

   if (mode === 'doc') {
    // 左图：斜拍桌面 + 用户可拖拽的 4 个角点
    const imL = cL.createImageData(DESK_W, DESK_H);
    imL.data.set(deskPixels);
    cL.putImageData(imL, 0, 0);
    drawQuadHandles(cL, docHandles, true);

    // 求解 docHandles -> srcDocLocal 的矫正矩阵 H
    const H = affineLock
     ? solveAffineLeastSquares(docHandles, srcDocLocal)
     : solveHomography4Pt(docHandles, srcDocLocal);
    const Hinv = H ? invert3x3(H) : null;

    cR.fillStyle = '#e2e8f0';
    cR.fillRect(0, 0, DESK_W, DESK_H);
    if (Hinv) {
     const outIm = cR.createImageData(DOC_W, DOC_H);
     for (let y = 0; y < DOC_H; y++) {
      for (let x = 0; x < DOC_W; x++) {
       const [sx, sy] = applyH(Hinv, x, y);
       const oIdx = (y * DOC_W + x) * 4;
       if (sx >= 0 && sx < DESK_W - 1 && sy >= 0 && sy < DESK_H - 1) {
        const ix = Math.floor(sx), iy = Math.floor(sy);
        const fx = sx - ix, fy = sy - iy;
        for (let ch = 0; ch < 3; ch++) {
         const v00 = deskPixels[(iy * DESK_W + ix) * 4 + ch];
         const v10 = deskPixels[(iy * DESK_W + ix + 1) * 4 + ch];
         const v01 = deskPixels[((iy + 1) * DESK_W + ix) * 4 + ch];
         const v11 = deskPixels[((iy + 1) * DESK_W + ix + 1) * 4 + ch];
         outIm.data[oIdx + ch] = C.byte((1 - fx) * (1 - fy) * v00 + fx * (1 - fy) * v10 + (1 - fx) * fy * v01 + fx * fy * v11);
        }
        outIm.data[oIdx + 3] = 255;
       } else {
        outIm.data[oIdx] = 226; outIm.data[oIdx + 1] = 232; outIm.data[oIdx + 2] = 240; outIm.data[oIdx + 3] = 255;
       }
      }
     }
     cR.putImageData(outIm, 70, 10);
     cR.strokeStyle = '#334155'; cR.lineWidth = 1.5;
     cR.strokeRect(70, 10, DOC_W, DOC_H);
     drawMatrixBadge(cR, H);
    }

    const cornerErr = Math.sqrt(docHandles.reduce((s, p, i) => s + Math.hypot(p[0] - TRUE_DOC_QUAD[i][0], p[1] - TRUE_DOC_QUAD[i][1]) ** 2, 0) / 4);
    g(root, 'hq-info').textContent = affineLock
     ? `当前强制 6 自由度仿射变换（h₃₁ = h₃₂ = 0）：平行线被迫保持平行，只有 6 个自由度的仿射矩阵无法完全拟合 4 对透视角点，文档边框仍残留歪斜。`
     : `当前为 8 自由度单应透视变换（h₃₁ = ${H ? H[2][0].toFixed(5) : 0}, h₃₂ = ${H ? H[2][1].toFixed(5) : 0}）：4 个角点平均对齐误差 ${fmt(cornerErr, 1)} px${cornerErr < 3 ? '，斜拍梯形纸张已精准还原为正交矩形与正圆 ✓' : '（可拖动左图角点或点击“一键对齐文档四角”）'}。`;
   } else {
    // 模式②：左图为标准正面卡片，右图自由拖拽四角观察透视缩短与灭点
    cL.fillStyle = '#e2e8f0';
    cL.fillRect(0, 0, DESK_W, DESK_H);
    cL.putImageData(docCleanPixels, 70, 10);
    drawQuadHandles(cL, dstRect, false);

    // 若锁定仿射，强制第 3 个角点 P3 = P2 + P4 - P1 构成平行四边形
    const activeQuad = affineLock
     ? [
        freeHandles[0],
        freeHandles[1],
        [freeHandles[1][0] + freeHandles[3][0] - freeHandles[0][0], freeHandles[1][1] + freeHandles[3][1] - freeHandles[0][1]],
        freeHandles[3]
       ]
     : freeHandles;

    const H = affineLock
     ? solveAffineLeastSquares(srcDocLocal, activeQuad)
     : solveHomography4Pt(srcDocLocal, activeQuad);
    const Hinv = H ? invert3x3(H) : null;

    const outIm = cR.createImageData(DESK_W, DESK_H);
    for (let y = 0; y < DESK_H; y++) {
     for (let x = 0; x < DESK_W; x++) {
      const oIdx = (y * DESK_W + x) * 4;
      outIm.data[oIdx] = 241; outIm.data[oIdx + 1] = 245; outIm.data[oIdx + 2] = 249; outIm.data[oIdx + 3] = 255;
      if (Hinv) {
       const [sx, sy] = applyH(Hinv, x, y);
       if (sx >= 0 && sx < DOC_W - 1 && sy >= 0 && sy < DOC_H - 1) {
        const ix = Math.floor(sx), iy = Math.floor(sy);
        const fx = sx - ix, fy = sy - iy;
        for (let ch = 0; ch < 3; ch++) {
         const v00 = docCleanPixels.data[(iy * DOC_W + ix) * 4 + ch];
         const v10 = docCleanPixels.data[(iy * DOC_W + ix + 1) * 4 + ch];
         const v01 = docCleanPixels.data[((iy + 1) * DOC_W + ix) * 4 + ch];
         const v11 = docCleanPixels.data[((iy + 1) * DOC_W + ix + 1) * 4 + ch];
         outIm.data[oIdx + ch] = C.byte((1 - fx) * (1 - fy) * v00 + fx * (1 - fy) * v10 + (1 - fx) * fy * v01 + fx * fy * v11);
        }
       }
      }
     }
    }
    cR.putImageData(outIm, 0, 0);
    drawQuadHandles(cR, activeQuad, true);
    drawMatrixBadge(cR, H);

    g(root, 'hq-info').textContent = affineLock
     ? `仿射锁定模式（h₃₁ = 0, h₃₂ = 0）：P₃ 自动由平行四边形法则确定（仅 3 个独立点 = 6 自由度），方格间距处处均匀，平行线永不相交。`
     : `自由单应模式（8 自由度，h₃₁ = ${H ? H[2][0].toFixed(5) : 0}, h₃₂ = ${H ? H[2][1].toFixed(5) : 0}）：4 个角点可独立拖拽形成任意凸梯形，对边延长线交于灭点且网格间距呈现近宽远窄透视感。`;
   }
   root.dataset.ready = 'true';
  }

  function bindQuadDrag(canvas, targetMode) {
   canvas.addEventListener('pointerdown', ev => {
    if (value(root, 'hq-mode') !== targetMode) return;
    const [x, y] = canvasCoord(canvas, ev);
    const arr = targetMode === 'doc' ? docHandles : freeHandles;
    let best = -1, bestD = 22;
    arr.forEach((p, idx) => {
     if (affineLock && targetMode === 'free' && idx === 2) return;
     const d = Math.hypot(p[0] - x, p[1] - y);
     if (d < bestD) { bestD = d; best = idx; }
    });
    if (best >= 0) {
     dragIdx = best;
     if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId);
    }
   });
   canvas.addEventListener('pointermove', ev => {
    if (dragIdx < 0 || value(root, 'hq-mode') !== targetMode) return;
    const [x, y] = canvasCoord(canvas, ev);
    const arr = targetMode === 'doc' ? docHandles : freeHandles;
    arr[dragIdx] = [C.clamp(x, 12, DESK_W - 12), C.clamp(y, 12, DESK_H - 12)];
    render();
   });
   const stop = () => { dragIdx = -1; };
   canvas.addEventListener('pointerup', stop);
   canvas.addEventListener('pointercancel', stop);
  }
  bindQuadDrag(cvL, 'doc');
  bindQuadDrag(cvR, 'free');

  g(root, 'hq-snap').addEventListener('click', () => {
   if (value(root, 'hq-mode') === 'doc') {
    docHandles = TRUE_DOC_QUAD.map(p => [...p]);
   } else {
    freeHandles = [[65, 42], [295, 58], [348, 258], [38, 242]];
   }
   render();
  });
  g(root, 'hq-affine').addEventListener('click', () => {
   affineLock = !affineLock;
   render();
  });

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 4. 12.4 双视图对极几何、极点交汇与极线一维约束联动实验
 // =========================================================================
 initializers['epipolar-geometry-lab'] = async section => {
  const W = 350, H = 270;
  const f = 270, cx = 175, cy = 135;
  const K = [[f, 0, cx], [0, f, cy], [0, 0, 1]];
  const Kinv = invert3x3(K);
  const COLORS = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#9333ea'];

  // 左图特征点列表 (u1, v1) 及当前选中点索引
  let leftPts = [[112, 82], [136, 146], [104, 198]];
  let activeIdx = 1;

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('ep-rig', '双目相机几何构型', [
    ['converge', '① 一般汇聚/前移双目（清晰观察右图所有极线交汇于极点 e₂）'],
    ['parallel', '② 标准平行双目（极点推至无穷远，极线退化为同高水平扫描线 v₂ = v₁）']
   ], 'converge') +
   range('ep-z', '当前选中点深度 Z（m）', 2.2, 8.5, 0.1, 4.0) +
   `<div style="display:flex;gap:6px">` +
   `<button id="ep-reset-pts" type="button">重置 3 组代表点</button>` +
   `</div></div>` +
   `<div class="image-triple">` +
   figure('ep-left', '① 左相机视图 I₁（点击任意处新增/切换特征点 p₁）', '左图单点 p₁ 在空间中对应从左光心 O₁ 发出的整条视线射线。') +
   figure('ep-3d', '② 俯视三维对极平面 (O₁–O₂–P)', '拖动深度 Z：空间点 P 沿左视线 O₁p₁ 前后滑动，但始终落在同一对极平面内。') +
   figure('ep-right', '③ 右相机视图 I₂（极线 l₂ = F p̃₁ 与极点 e₂）', '无论深度 Z 如何变化，右图同名点 p₂ 严格被锁定在对应颜色的极线 l₂ 上移动！') +
   `</div>` +
   `<div class="result-strip" id="ep-info" aria-live="polite"></div>`
  );

  const cvL = g(root, 'ep-left'), cvM = g(root, 'ep-3d'), cvR = g(root, 'ep-right');
  cvL.width = W; cvL.height = H;
  cvM.width = W; cvM.height = H;
  cvR.width = W; cvR.height = H;
  cvL.classList.add('clickable');

  function getRig(kind) {
   if (kind === 'parallel') {
    // 相机 1 在 (0,0,0) R1=I；相机 2 在 (B=1.2, 0, 0) R2=I => X2 = X1 - [1.2, 0, 0]
    const B = 1.20;
    const R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const C2 = [B, 0, 0];
    const t = [-B, 0, 0]; // X2 = R (X1 - C2) = R X1 + t
    return {R, t, C2, B};
   }
   // 一般汇聚+微前移双目：C2 在 (1.35, 0, 0.95) 且向左偏航 -8°，使得左光心 O1 在相机 2 中或者紧贴右边缘可见为极点 e2！
   // 验证 O1=(0,0,0) 在相机 2 坐标系位置：X1 - C2 = (-1.35, 0, -0.95) -> Z2 < 0，反向延长穿过右像面：
   // X2(O1) = R (0 - C2) = t！齐次投影 K * t，只要 t[2] != 0 就有有限极点 e2 = (f * t[0]/t[2] + cx, f * t[1]/t[2] + cy)！
   // 当 C2 = (1.15, 0, 0.85)，无偏航或微偏航时：t = -R*C2 ≈ (-1.15, 0, -0.85) -> t[0]/t[2] = +1.35 => u_e2 = 270*0.58 + 175 = 331 (恰好落在右图右侧画面内部 u=331, v=135 处！)
   const yaw = -14 * Math.PI / 180;
   const cyw = Math.cos(yaw), syw = Math.sin(yaw);
   // 将世界点转到相机 2 (相机 2 向左转 yaw < 0 看向中心)：R = Ry(-yaw)
   const R = [[cyw, 0, -syw], [0, 1, 0], [syw, 0, cyw]];
   const C2 = [1.25, 0.0, 1.35];
   const t = [
    -(R[0][0] * C2[0] + R[0][2] * C2[2]),
    0,
    -(R[2][0] * C2[0] + R[2][2] * C2[2])
   ];
   return {R, t, C2, B: Math.hypot(C2[0], C2[2])};
  }

  function computeFundamental(R, t) {
   const tx = [
    [0, -t[2], t[1]],
    [t[2], 0, -t[0]],
    [-t[1], t[0], 0]
   ];
   const E = matMul(tx, R);
   return matMul(matTranspose(Kinv), matMul(E, Kinv));
  }

  function render() {
   const kind = value(root, 'ep-rig');
   const Z = num(root, 'ep-z');
   const {R, t, C2, B} = getRig(kind);
   const F = computeFundamental(R, t);

   const cL = cvL.getContext('2d'), cM = cvM.getContext('2d'), cR = cvR.getContext('2d');
   for (const c of [cL, cM, cR]) {
    c.fillStyle = '#fbfcfa';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 1.2;
    c.strokeRect(1, 1, W - 2, H - 2);
   }

   // 背景十字网格线（方便平行双目核对同高扫描线 v1 = v2）
   for (const c of [cL, cR]) {
    c.strokeStyle = '#eef2f6';
    c.lineWidth = 1;
    for (let y = 35; y < H; y += 50) {
     c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }
    for (let x = 35; x < W; x += 70) {
     c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
   }

   // 计算极点 e2 = K * t (O1 在右图中的像)
   let e2 = null;
   if (Math.abs(t[2]) > 1e-5) {
    e2 = [f * (t[0] / t[2]) + cx, f * (t[1] / t[2]) + cy];
   }

   // 绘制左图特征点、右图极线 l2 = F * [u1, v1, 1]^T 以及深度 Z 对应的同名点 p2
   let activeP2 = null, activeLine = null;
   leftPts.forEach(([u1, v1], idx) => {
    const col = COLORS[idx % COLORS.length];
    const isAct = idx === activeIdx;

    // 左图点
    cL.beginPath();
    cL.arc(u1, v1, isAct ? 6.5 : 4.8, 0, Math.PI * 2);
    cL.fillStyle = col;
    cL.strokeStyle = '#ffffff';
    cL.lineWidth = 1.8;
    cL.fill(); cL.stroke();
    if (isAct) {
     cL.strokeStyle = col; cL.lineWidth = 1.5;
     cL.beginPath(); cL.arc(u1, v1, 10.5, 0, Math.PI * 2); cL.stroke();
    }
    cL.fillStyle = col;
    cL.font = 'bold 11px Segoe UI, sans-serif';
    cL.fillText(`p₁(${idx + 1})`, u1 + 9, v1 - 7);

    // 右图极线 l2 = [a, b, c]: a*u + b*v + c = 0
    const a = F[0][0] * u1 + F[0][1] * v1 + F[0][2];
    const b = F[1][0] * u1 + F[1][1] * v1 + F[1][2];
    const c = F[2][0] * u1 + F[2][1] * v1 + F[2][2];
    if (Math.abs(b) > Math.abs(a)) {
     const y0 = -c / b, yW = -(a * W + c) / b;
     cR.save();
     cR.strokeStyle = col;
     cR.lineWidth = isAct ? 2.4 : 1.4;
     if (!isAct) cR.setLineDash([5, 4]);
     cR.beginPath(); cR.moveTo(0, y0); cR.lineTo(W, yW); cR.stroke();
     cR.restore();
    } else if (Math.abs(a) > 1e-9) {
     const x0 = -c / a, xH = -(b * H + c) / a;
     cR.save();
     cR.strokeStyle = col;
     cR.lineWidth = isAct ? 2.4 : 1.4;
     if (!isAct) cR.setLineDash([5, 4]);
     cR.beginPath(); cR.moveTo(x0, 0); cR.lineTo(xH, H); cR.stroke();
     cR.restore();
    }

    // 三维点 P(Z) 沿左相机射线 X1 = ((u1 - cx)/f * Z, (v1 - cy)/f * Z, Z)
    const X1 = [((u1 - cx) / f) * Z, ((v1 - cy) / f) * Z, Z];
    const X2 = [
     R[0][0] * X1[0] + R[0][1] * X1[1] + R[0][2] * X1[2] + t[0],
     R[1][0] * X1[0] + R[1][1] * X1[1] + R[1][2] * X1[2] + t[1],
     R[2][0] * X1[0] + R[2][1] * X1[1] + R[2][2] * X1[2] + t[2]
    ];
    if (X2[2] > 0.1) {
     const u2 = f * (X2[0] / X2[2]) + cx;
     const v2 = f * (X2[1] / X2[2]) + cy;
     if (isAct) {
      activeP2 = [u2, v2, X1, X2];
      activeLine = [a, b, c];
      // 同时在极线上标出 Z=2.2m 与 Z=8.5m 两个参考刻度点，直观展示沿极线滑行区间
      for (const zRef of [2.4, 8.0]) {
       const rX1 = [((u1 - cx) / f) * zRef, ((v1 - cy) / f) * zRef, zRef];
       const rZ2 = R[2][0] * rX1[0] + R[2][2] * rX1[2] + t[2];
       const rX2 = R[0][0] * rX1[0] + R[0][2] * rX1[2] + t[0];
       const rY2 = R[1][1] * rX1[1] + t[1];
       if (rZ2 > 0.1) {
        const ru = f * (rX2 / rZ2) + cx, rv = f * (rY2 / rZ2) + cy;
        cR.fillStyle = '#64748b';
        cR.beginPath(); cR.arc(ru, rv, 2.8, 0, Math.PI * 2); cR.fill();
       }
      }
     }
     cR.beginPath();
     cR.arc(u2, v2, isAct ? 6.5 : 4.2, 0, Math.PI * 2);
     cR.fillStyle = col;
     cR.strokeStyle = '#ffffff';
     cR.lineWidth = 1.8;
     cR.fill(); cR.stroke();
     if (isAct) {
      cR.fillStyle = col;
      cR.font = 'bold 10.8px Segoe UI, Microsoft YaHei, sans-serif';
      cR.fillText(`p₂(Z=${fmt(Z, 1)}m)`, C.clamp(u2 - 28, 6, W - 88), C.clamp(v2 - 10, 16, H - 10));
     }
    }
   });

   // 绘制右图极点 e2
   if (e2 && e2[0] >= -20 && e2[0] <= W + 20 && e2[1] >= -20 && e2[1] <= H + 20) {
    cR.fillStyle = '#0f172a';
    cR.strokeStyle = '#facc15';
    cR.lineWidth = 2.2;
    cR.beginPath(); cR.arc(e2[0], e2[1], 6.5, 0, Math.PI * 2); cR.fill(); cR.stroke();
    cR.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
    cR.fillStyle = '#0f172a';
    cR.fillText('极点 e₂ (左光心像)', Math.max(8, e2[0] - 108), Math.min(H - 10, e2[1] + 19));
   } else {
    cR.fillStyle = '#0f766e';
    cR.font = '10.8px Segoe UI, Microsoft YaHei, sans-serif';
    cR.fillText('平行双目：极点 e₂ → (∞, 0)，极线全部水平平行', 10, 20);
   }

   // ---------- 中间面板：俯视三维对极几何 (X - Z 平面) ----------
   const map3X = X => 125 + X * 52;
   const map3Z = Zv => H - 34 - Zv * 24;

   const o1x = map3X(0), o1y = map3Z(0);
   const o2x = map3X(C2[0]), o2y = map3Z(C2[2]);

   const [au1, av1] = leftPts[activeIdx];
   const aCol = COLORS[activeIdx % COLORS.length];
   const Pcur = [((au1 - cx) / f) * Z, ((av1 - cy) / f) * Z, Z];
   const Pfar = [((au1 - cx) / f) * 9.0, ((au1 - cy) / f) * 9.0, 9.0];
   const pxCur = map3X(Pcur[0]), pyCur = map3Z(Pcur[2]);
   const pxFar = map3X(Pfar[0]), pyFar = map3Z(Pfar[2]);

   // 对极平面三角形 O1 - O2 - P(Z)
   cM.fillStyle = 'rgba(37, 99, 235, 0.12)';
   cM.beginPath();
   cM.moveTo(o1x, o1y); cM.lineTo(o2x, o2y); cM.lineTo(pxCur, pyCur); cM.closePath();
   cM.fill();

   // 基线 O1 - O2
   cM.strokeStyle = '#334155'; cM.lineWidth = 2.0;
   cM.beginPath(); cM.moveTo(o1x, o1y); cM.lineTo(o2x, o2y); cM.stroke();

   // 左视线射线 O1 -> Pfar
   cM.save();
   cM.strokeStyle = aCol; cM.lineWidth = 1.8; cM.setLineDash([5, 3]);
   cM.beginPath(); cM.moveTo(o1x, o1y); cM.lineTo(pxFar, pyFar); cM.stroke();
   cM.restore();

   // 右相机看向当前三维点 P(Z) 的投影视线 O2 -> P(Z)
   cM.strokeStyle = '#0f766e'; cM.lineWidth = 1.7;
   cM.beginPath(); cM.moveTo(o2x, o2y); cM.lineTo(pxCur, pyCur); cM.stroke();

   // 光心 O1, O2 与空间点 P(Z)
   for (const [ox, oy, lbl] of [[o1x, o1y, '左光心 O₁'], [o2x, o2y, '右光心 O₂']]) {
    cM.fillStyle = '#0f172a';
    cM.beginPath(); cM.arc(ox, oy, 5.2, 0, Math.PI * 2); cM.fill();
    cM.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
    cM.fillText(lbl, ox - 24, oy + 17);
   }
   cM.fillStyle = aCol;
   cM.strokeStyle = '#ffffff'; cM.lineWidth = 1.8;
   cM.beginPath(); cM.arc(pxCur, pyCur, 6.2, 0, Math.PI * 2); cM.fill(); cM.stroke();
   cM.font = 'bold 10.8px Segoe UI, Microsoft YaHei, sans-serif';
   cM.fillText(`空间点 P (Z=${fmt(Z, 1)}m)`, C.clamp(pxCur - 40, 8, W - 125), C.clamp(pyCur - 10, 18, H - 18));

   if (kind === 'parallel' && activeP2) {
    const disp = au1 - activeP2[0];
    g(root, 'ep-info').textContent =
     `平行双目配置（基线 B = 1.20 m，焦距 f = ${f} px）：极线严格退化为同高水平扫描线 v₂ = v₁ = ${fmt(av1, 0)}！` +
     `当前深度 Z = ${fmt(Z, 1)} m，水平视差 d = u₁ − u₂ = ${fmt(disp, 1)} px（验证反比公式 f·B / d = ${fmt((f * 1.20) / Math.max(0.01, disp), 2)} m）。`;
   } else if (activeP2 && activeLine) {
    const algRes = Math.abs(activeLine[0] * activeP2[0] + activeLine[1] * activeP2[1] + activeLine[2]) / Math.hypot(activeLine[0], activeLine[1]);
    g(root, 'ep-info').textContent =
     `一般双目配置（基线 ${fmt(B, 2)} m）：左图全部特征点对应的右图极线 l₂ = F p̃₁ 严格交汇于同一极点 e₂ = (${e2 ? fmt(e2[0], 1) : '∞'}, ${e2 ? fmt(e2[1], 1) : '0'})。` +
     `选中点深度 Z = ${fmt(Z, 1)} m 时，右图同名点 p₂ 到极线垂直代数误差 = ${fmt(algRes, 4)} px（二维匹配降维为一维极线搜索）。`;
   }
   root.dataset.ready = 'true';
  }

  cvL.addEventListener('click', ev => {
   const [u, v] = canvasCoord(cvL, ev);
   if (u < 12 || u > W - 12 || v < 12 || v > H - 12) return;
   // 若点击已有特征点附近，则切换选中点；否则新增点（最多保留 5 个）
   let hit = -1;
   leftPts.forEach(([px, py], i) => { if (Math.hypot(px - u, py - v) < 14) hit = i; });
   if (hit >= 0) {
    activeIdx = hit;
   } else {
    if (leftPts.length >= 5) leftPts.shift();
    leftPts.push([Math.round(u), Math.round(v)]);
    activeIdx = leftPts.length - 1;
   }
   render();
  });

  g(root, 'ep-reset-pts').addEventListener('click', () => {
   leftPts = [[112, 82], [136, 146], [104, 198]];
   activeIdx = 1;
   render();
  });

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 5. 13.1 相邻帧间差分与绝对/正/负累积差分图像（ADI）分步对比实验
 // =========================================================================
 initializers['adi-motion-lab'] = async section => {
  const W = 180, H = 116;
  const OBJ_W = 36, OBJ_H = 26, STEP_X = 7; // 36 px 宽，每帧右移 7 px => 第 7 帧 (位移 42 px > 36 px) 完全移出首帧初位！
  const X0 = 18, Y0 = 48;
  let timer = 0;

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('adi-mode', '前景—背景灰度极性', [
    ['bright', '① 暗背景上的亮运动目标（R < 目标灰度，正 ADI 锁定初位）'],
    ['dark', '② 亮背景上的暗运动目标（R > 目标灰度，正/负 ADI 角色对调！）']
   ], 'bright') +
   range('adi-k', '当前帧序号 k', 1, 16, 1, 8) +
   range('adi-th', '抗噪差分阈值 T', 10, 80, 5, 30) +
   `<div style="display:flex;gap:6px">` +
   `<button id="adi-play" type="button" class="primary">▶ 自动播放序列</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('adi-cur', '① 当前第 k 帧画面 I_k（橙虚线为首帧参考位置，右侧静止地物保持不动）', '总面积 36×26 = 936 px 的均匀目标每帧向右匀速平移 7 px（第 7 帧完全离开首帧初位）。') +
   figure('adi-fdiff', '② 相邻两帧差分 |I_k − I_{k−1}| > T', '前后两帧目标重叠区灰度相同相减为 0，仅剩头尾两条窄边（典型“内部空洞”）。') +
   `</div>` +
   `<div class="image-triple">` +
   figure('adi-pos', '③ 正累积差分 P_k (R − I_j > T 计数)', '暗底亮目标下：完全移出后非零面积恒定锁定在目标面积 936 px！') +
   figure('adi-neg', '④ 负累积差分 N_k (R − I_j < −T 计数)', '暗底亮目标下：非零区域沿运动方向持续拉长，记录扫掠轨迹。') +
   figure('adi-abs', '⑤ 绝对累积差分 A_k = P_k + N_k', '同时包含首帧初始区域与后续全部运动路径。') +
   `</div>` +
   `<div class="result-strip" id="adi-info" aria-live="polite"></div>`
  );

  const cvCur = g(root, 'adi-cur'), cvFD = g(root, 'adi-fdiff');
  const cvPos = g(root, 'adi-pos'), cvNeg = g(root, 'adi-neg'), cvAbs = g(root, 'adi-abs');

  function synthFrame(k, brightTarget) {
   const bgVal = brightTarget ? 38 : 218;
   const fgVal = brightTarget ? 218 : 38;
   const landmarkVal = brightTarget ? 95 : 155;
   const arr = new Float32Array(W * H);
   const ox = X0 + (k - 1) * STEP_X;
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     let v = bgVal;
     // 静止背景参照物（右上角房屋轮廓，差分中完全抵消归零）
     if (x >= 136 && x <= 166 && y >= 14 && y <= 36) v = landmarkVal;
     // 匀速平移矩形目标
     if (x >= ox && x < ox + OBJ_W && y >= Y0 && y < Y0 + OBJ_H) v = fgVal;
     arr[y * W + x] = v;
    }
   }
   return arr;
  }

  function paintHeat(canvas, mat, maxVal, badgeText, drawInitBox = false, isGray = false) {
   canvas.width = W * 2;
   canvas.height = H * 2;
   const ctx = canvas.getContext('2d');
   const tmp = document.createElement('canvas');
   tmp.width = W; tmp.height = H;
   const tc = tmp.getContext('2d');
   const im = tc.createImageData(W, H);
   for (let i = 0; i < W * H; i++) {
    const v = mat[i];
    if (isGray) {
     const b = C.byte(v);
     im.data[i * 4] = b; im.data[i * 4 + 1] = b; im.data[i * 4 + 2] = b;
    } else if (v <= 0) {
     im.data[i * 4] = 15; im.data[i * 4 + 1] = 23; im.data[i * 4 + 2] = 42;
    } else {
     const t = Math.min(1, v / Math.max(1, maxVal));
     im.data[i * 4] = C.byte(45 + 210 * t);
     im.data[i * 4 + 1] = C.byte(110 + 135 * Math.pow(t, 0.7));
     im.data[i * 4 + 2] = C.byte(180 * (1 - 0.65 * t));
    }
    im.data[i * 4 + 3] = 255;
   }
   tc.putImageData(im, 0, 0);
   ctx.imageSmoothingEnabled = false;
   ctx.drawImage(tmp, 0, 0, W * 2, H * 2);

   if (drawInitBox) {
    ctx.save();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(X0 * 2, Y0 * 2, OBJ_W * 2, OBJ_H * 2);
    ctx.restore();
   }
   ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
   ctx.fillRect(6, 6, Math.min(W * 2 - 12, badgeText.length * 11 + 16), 22);
   ctx.fillStyle = '#f8fafc';
   ctx.font = 'bold 11.5px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillText(badgeText, 12, 21);
  }

  function render() {
   const bright = value(root, 'adi-mode') === 'bright';
   const K = num(root, 'adi-k');
   const T = num(root, 'adi-th');

   const R = synthFrame(1, bright);
   const Ik = synthFrame(K, bright);
   const Iprev = synthFrame(Math.max(1, K - 1), bright);

   const fdiff = new Float32Array(W * H);
   const P = new Float32Array(W * H);
   const N = new Float32Array(W * H);
   const A_adi = new Float32Array(W * H);

   let fdArea = 0;
   for (let i = 0; i < W * H; i++) {
    if (Math.abs(Ik[i] - Iprev[i]) > T) { fdiff[i] = 255; fdArea++; }
   }

   for (let j = 2; j <= K; j++) {
    const Ij = synthFrame(j, bright);
    for (let i = 0; i < W * H; i++) {
     const d = R[i] - Ij[i];
     if (Math.abs(d) > T) A_adi[i] += 1;
     if (d > T) P[i] += 1;
     if (d < -T) N[i] += 1;
    }
   }

   let pArea = 0, nArea = 0, aArea = 0;
   for (let i = 0; i < W * H; i++) {
    if (P[i] > 0) pArea++;
    if (N[i] > 0) nArea++;
    if (A_adi[i] > 0) aArea++;
   }

   const maxCnt = Math.max(1, K - 1);
   paintHeat(cvCur, Ik, 255, `第 k=${K} 帧 (目标真面积 ${OBJ_W * OBJ_H} px)`, true, true);
   paintHeat(cvFD, fdiff, 255, `两帧差分非零: ${fdArea} px`, true, false);
   paintHeat(cvPos, P, maxCnt, `正 ADI 非零面积: ${pArea} px`, true);
   paintHeat(cvNeg, N, maxCnt, `负 ADI 非零面积: ${nArea} px`, true);
   paintHeat(cvAbs, A_adi, maxCnt, `绝对 ADI 非零面积: ${aArea} px`, true);

   const exited = (K - 1) * STEP_X >= OBJ_W;
   if (bright) {
    g(root, 'adi-info').textContent =
     `暗底亮目标（第 k = ${K} 帧，累计右移 ${(K - 1) * STEP_X} px）：两帧差分仅检出前后边缘 ${fdArea} px（内部空洞）；` +
     `正 ADI 非零面积 = ${pArea} px${exited ? `（已完全移出初位，精确等于目标面积 ${OBJ_W * OBJ_H} px 且不再增长！）` : '（尚未完全移出初位，仍在增长中）'}；` +
     `负 ADI 非零面积 = ${nArea} px（随目标右移持续延伸尾迹）。`;
   } else {
    g(root, 'adi-info').textContent =
     `亮底暗目标（角色对调！第 k = ${K} 帧）：此时首帧暗目标处 R < 背景，移走后 R − I_k < −T，故换由【负 ADI】锁定初位面积（${nArea} px${exited ? ` ≡ 目标真面积 ${OBJ_W * OBJ_H} px` : ''}），而由【正 ADI】延伸运动尾迹（${pArea} px）！`;
   }
   root.dataset.ready = 'true';
  }

  function stopPlay() {
   if (timer) { clearInterval(timer); timer = 0; }
   g(root, 'adi-play').textContent = '▶ 自动播放序列';
  }

  g(root, 'adi-play').addEventListener('click', () => {
   if (timer) { stopPlay(); return; }
   g(root, 'adi-play').textContent = '⏸ 暂停播放';
   if (num(root, 'adi-k') >= 16) g(root, 'adi-k').value = 1;
   timer = setInterval(() => {
    let nxt = num(root, 'adi-k') + 1;
    if (nxt > 16) nxt = 1;
    g(root, 'adi-k').value = nxt;
    ranges(root);
    render();
   }, 320);
  });

  onControls(root, () => { render(); });
  render();
 };

 // =========================================================================
 // 6. 13.2 局部窗口孔径问题与 (u, v) 速度空间 L-K 约束线交汇实验
 // =========================================================================
 initializers['aperture-lk-lab'] = async section => {
  const S = 180;
  const U_TRUE = 1.25, V_TRUE = 0.80; // 真实刚体平移速度 (u*, v*)

  // 生成抗锯齿平滑旋转圆角多边形目标（既有长直斜边，又有锐利拐角，又有纯色平坦中心）
  function evalShape(x, y) {
   // 旋转 28° 的方形主体 + 局部圆角凹槽丰富角点梯度方向
   const cx = 86, cy = 90, th = 28 * Math.PI / 180;
   const rx = (x - cx) * Math.cos(th) + (y - cy) * Math.sin(th);
   const ry = -(x - cx) * Math.sin(th) + (y - cy) * Math.cos(th);
   const dBox = Math.max(Math.abs(rx) - 38, Math.abs(ry) - 32);
   // 平滑阶跃边缘 (sigma ~ 2.1 px，保证一阶泰勒展开高度精确)
   const sig = 2.1;
   const t = C.clamp(0.5 - 0.5 * Math.tanh(dBox / sig), 0, 1);
   return 35 + 185 * t;
  }

  const I1 = new Float64Array(S * S);
  const I2 = new Float64Array(S * S);
  for (let y = 0; y < S; y++) {
   for (let x = 0; x < S; x++) {
    I1[y * S + x] = evalShape(x, y);
    I2[y * S + x] = evalShape(x - U_TRUE, y - V_TRUE);
   }
  }

  // 预设窗口位置：斜直边缘、顶角点、纯色平坦中心
  const PRESETS = {
   edge:   [104, 56],
   corner: [68, 42],
   flat:   [86, 90]
  };
  let wx = PRESETS.edge[0], wy = PRESETS.edge[1];
  let dragging = false;

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('alk-preset', '快捷定位 9×9 局部观察窗（也可直接在左图拖拽青框）', [
    ['edge', '① 斜向直边缘（孔径问题：约束线平行重合，λ₂ ≈ 0，仅能定法向速度）'],
    ['corner', '② 多向梯度角点（AᵀA 满秩良态：不同倾角约束线交汇于唯一真速度 ★）'],
    ['flat', '③ 纯色平坦内部（Iₓ ≈ Iᵧ ≈ 0：无有效梯度约束线，AᵀA 奇异不可解）']
   ], 'edge') +
   `</div>` +
   `<div class="image-pair">` +
   figure('alk-img', '① 刚体平移帧对与 9×9 局部观察孔径（真实速度 u*=1.25, v*=0.80）', '点击或拖动青色局部窗口至边缘、角点或平坦内部；橙箭头为估计光流，虚线绿箭头为真实速度。') +
   figure('alk-uv', '② (u, v) 速度参数空间：窗内各像素约束直线 Iₓu + Iᵧv + Iₜ = 0', '每条蓝线代表窗内 1 个像素的光流约束方程；多方向直线交汇点即为 L-K 最小二乘解。') +
   `</div>` +
   `<div class="result-strip" id="alk-info" aria-live="polite"></div>`
  );

  const cvImg = g(root, 'alk-img'), cvUV = g(root, 'alk-uv');
  cvImg.width = 360; cvImg.height = 320;
  cvUV.width = 420; cvUV.height = 320;
  cvImg.style.cursor = 'grab';
  cvImg.style.touchAction = 'none';

  function render() {
   const R_HALF = 4; // 9x9 window
   const lines = [];
   let sxx = 0, syy = 0, sxy = 0, sxt = 0, syt = 0;

   for (let dy = -R_HALF; dy <= R_HALF; dy++) {
    for (let dx = -R_HALF; dx <= R_HALF; dx++) {
     const x = C.clamp(wx + dx, 2, S - 3);
     const y = C.clamp(wy + dy, 2, S - 3);
     // 双帧平均中心差分（Tustin 梯形积分，消除离散网格微偏置）
     const ix1 = 0.5 * (I1[y * S + x + 1] - I1[y * S + x - 1]);
     const ix2 = 0.5 * (I2[y * S + x + 1] - I2[y * S + x - 1]);
     const iy1 = 0.5 * (I1[(y + 1) * S + x] - I1[(y - 1) * S + x]);
     const iy2 = 0.5 * (I2[(y + 1) * S + x] - I2[(y - 1) * S + x]);
     const Ix = 0.5 * (ix1 + ix2), Iy = 0.5 * (iy1 + iy2);
     const It = I2[y * S + x] - I1[y * S + x];
     sxx += Ix * Ix; syy += Iy * Iy; sxy += Ix * Iy;
     sxt += Ix * It; syt += Iy * It;
     if (Math.hypot(Ix, Iy) > 2.2) lines.push({Ix, Iy, It});
    }
   }

   // A^T A 特征值 λ₁ >= λ₂
   const tr = sxx + syy, det = sxx * syy - sxy * sxy;
   const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det));
   const lam1 = 0.5 * (tr + disc), lam2 = Math.max(0, 0.5 * (tr - disc));

   // 判断满秩角点 vs 单向边缘（孔径问题）vs 平坦区
   let regime = 'flat';
   let uHat = 0, vHat = 0;
   if (lam1 > 120 && lam2 > 60 && lam1 / Math.max(1e-6, lam2) < 35) {
    regime = 'corner';
    uHat = (-syy * sxt + sxy * syt) / det;
    vHat = (sxy * sxt - sxx * syt) / det;
   } else if (lam1 > 120) {
    regime = 'edge';
    // 法向光流 (最小范数解：原点到约束线簇的垂足)
    // 主梯度方向 e1 对应最大特征值 lam1
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const ex = Math.cos(ang), ey = Math.sin(ang);
    const projB = -(ex * sxt + ey * syt) / lam1;
    uHat = projB * ex;
    vHat = projB * ey;
   }

   // ---------- 左画布：图像与 9x9 局部孔径 + 放大插图 ----------
   const ci = cvImg.getContext('2d');
   ci.fillStyle = '#0f172a';
   ci.fillRect(0, 0, cvImg.width, cvImg.height);

   const scale = cvImg.height / S;
   const offX = 12;
   const tmp = document.createElement('canvas');
   tmp.width = S; tmp.height = S;
   const tc = tmp.getContext('2d');
   const im = tc.createImageData(S, S);
   for (let i = 0; i < S * S; i++) {
    im.data[i * 4] = C.byte(I1[i]);
    im.data[i * 4 + 1] = C.byte(0.65 * I1[i] + 0.35 * I2[i]);
    im.data[i * 4 + 2] = C.byte(I2[i]);
    im.data[i * 4 + 3] = 255;
   }
   tc.putImageData(im, 0, 0);
   ci.drawImage(tmp, offX, 0, S * scale, S * scale);

   // 9x9 青色观察窗
   const bx = offX + (wx - R_HALF) * scale, by = (wy - R_HALF) * scale;
   const bw = (2 * R_HALF + 1) * scale;
   ci.strokeStyle = '#22d3ee';
   ci.lineWidth = 2.2;
   ci.strokeRect(bx, by, bw, bw);

   const cxPix = offX + wx * scale, cyPix = wy * scale;
   // 真实速度绿虚线箭头 (放大 28 倍方便观察)
   const VEC_SC = 28;
   function drawArrow(ctx, x0, y0, dx, dy, col, dash = []) {
    const x1 = x0 + dx, y1 = y0 + dy;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.save();
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.2;
    ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - 7 * Math.cos(a - 0.45), y1 - 7 * Math.sin(a - 0.45));
    ctx.lineTo(x1 - 7 * Math.cos(a + 0.45), y1 - 7 * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.restore();
   }
   drawArrow(ci, cxPix, cyPix, U_TRUE * VEC_SC, V_TRUE * VEC_SC, '#4ade80', [4, 3]);
   if (regime !== 'flat') {
    drawArrow(ci, cxPix, cyPix, uHat * VEC_SC, vHat * VEC_SC, '#fb923c');
   }

   // 右侧圆形孔径放大镜（直观看到透过小孔只能看见一段单向边缘/角点/纯色！）
   const magX = 334, magY = 54, magR = 36;
   ci.save();
   ci.beginPath(); ci.arc(magX, magY, magR, 0, Math.PI * 2); ci.clip();
   ci.drawImage(tmp, wx - 7, wy - 7, 15, 15, magX - magR, magY - magR, magR * 2, magR * 2);
   ci.restore();
   ci.strokeStyle = '#22d3ee'; ci.lineWidth = 2.2;
   ci.beginPath(); ci.arc(magX, magY, magR, 0, Math.PI * 2); ci.stroke();
   ci.fillStyle = '#e2e8f0';
   ci.font = '10.5px Segoe UI, Microsoft YaHei, sans-serif';
   ci.textAlign = 'center';
   ci.fillText('孔径内局部视野', magX, magY + magR + 15);
   ci.textAlign = 'left';

   // ---------- 右画布：(u, v) 速度空间约束线 ----------
   const cu = cvUV.getContext('2d');
   const UW = cvUV.width, UH = cvUV.height;
   cu.fillStyle = '#fbfcfa';
   cu.fillRect(0, 0, UW, UH);

   const padL = 42, padR = 18, padT = 20, padB = 82;
   const pw = UW - padL - padR, ph = UH - padT - padB;
   const UMIN = -1.5, UMAX = 2.8, VMIN = -1.5, VMAX = 2.5;
   const mapU = u => padL + ((u - UMIN) / (UMAX - UMIN)) * pw;
   const mapV = v => padT + ph - ((v - VMIN) / (VMAX - VMIN)) * ph;

   cu.fillStyle = '#ffffff';
   cu.strokeStyle = '#cbd5e1';
   cu.fillRect(padL, padT, pw, ph);

   cu.save();
   cu.beginPath(); cu.rect(padL, padT, pw, ph); cu.clip();

   // 速度网格与零点坐标轴
   cu.strokeStyle = '#eef2f6'; cu.lineWidth = 1;
   for (let g0 = -1; g0 <= 2; g0++) {
    cu.beginPath(); cu.moveTo(mapU(g0), padT); cu.lineTo(mapU(g0), padT + ph); cu.stroke();
    cu.beginPath(); cu.moveTo(padL, mapV(g0)); cu.lineTo(padL + pw, mapV(g0)); cu.stroke();
   }
   cu.strokeStyle = '#94a3b8'; cu.lineWidth = 1.2;
   cu.beginPath(); cu.moveTo(mapU(0), padT); cu.lineTo(mapU(0), padT + ph); cu.stroke();
   cu.beginPath(); cu.moveTo(padL, mapV(0)); cu.lineTo(padL + pw, mapV(0)); cu.stroke();

   // 绘制窗内每个梯度像素的约束直线 Ix*u + Iy*v + It = 0
   cu.strokeStyle = 'rgba(37, 99, 235, 0.34)';
   cu.lineWidth = 1.25;
   for (const {Ix, Iy, It} of lines) {
    if (Math.abs(Iy) >= Math.abs(Ix)) {
     const v0 = -(Ix * UMIN + It) / Iy, v1 = -(Ix * UMAX + It) / Iy;
     cu.beginPath(); cu.moveTo(mapU(UMIN), mapV(v0)); cu.lineTo(mapU(UMAX), mapV(v1)); cu.stroke();
    } else {
     const u0 = -(Iy * VMIN + It) / Ix, u1 = -(Iy * VMAX + It) / Ix;
     cu.beginPath(); cu.moveTo(mapU(u0), mapV(VMIN)); cu.lineTo(mapU(u1), mapV(VMAX)); cu.stroke();
    }
   }

   // 原点到解向量的箭头
   if (regime === 'edge') {
    drawArrow(cu, mapU(0), mapV(0), mapU(uHat) - mapU(0), mapV(vHat) - mapV(0), '#ea580c');
    cu.fillStyle = '#c2410c';
    cu.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
    cu.fillText('仅能唯一确定法向速度 v_⊥（切向任意滑动皆满足约束！）', padL + 10, padT + 18);
   } else if (regime === 'corner') {
    drawArrow(cu, mapU(0), mapV(0), mapU(uHat) - mapU(0), mapV(vHat) - mapV(0), '#16a34a');
    cu.fillStyle = '#16a34a';
    cu.beginPath(); cu.arc(mapU(uHat), mapV(vHat), 5.5, 0, Math.PI * 2); cu.fill();
   } else {
    cu.fillStyle = '#b91c1c';
    cu.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
    cu.fillText('窗内梯度近乎为零（无有效光流约束直线）', padL + 42, padT + ph / 2);
   }

   // 真实速度 (u*, v*) 绿色星标
   const tx = mapU(U_TRUE), ty = mapV(V_TRUE);
   cu.fillStyle = '#15803d';
   cu.strokeStyle = '#ffffff'; cu.lineWidth = 1.6;
   cu.beginPath(); cu.arc(tx, ty, 5.2, 0, Math.PI * 2); cu.fill(); cu.stroke();
   cu.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
   cu.fillText(`真值 ★ (${U_TRUE}, ${V_TRUE})`, tx + 8, ty - 7);

   cu.restore();
   cu.strokeStyle = '#cbd5e1'; cu.strokeRect(padL, padT, pw, ph);

   // 底部结构张量 A^T A 与特征值诊断框
   const boxY = padT + ph + 14;
   const bgCol = regime === 'corner' ? '#ecfdf5' : (regime === 'edge' ? '#fff7ed' : '#fef2f2');
   const bdCol = regime === 'corner' ? '#16a34a' : (regime === 'edge' ? '#ea580c' : '#dc2626');
   cu.fillStyle = bgCol; cu.strokeStyle = bdCol; cu.lineWidth = 1.2;
   cu.fillRect(14, boxY, UW - 28, 56);
   cu.strokeRect(14, boxY, UW - 28, 56);

   cu.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   cu.fillStyle = '#1e293b';
   cu.fillText(`结构张量 AᵀA 特征值: λ₁ = ${Math.round(lam1)} ,  λ₂ = ${Math.round(lam2)}`, 22, boxY + 20);
   cu.font = 'bold 11.2px Segoe UI, Microsoft YaHei, sans-serif';
   cu.fillStyle = bdCol;
   const verdict = regime === 'corner'
    ? `λ₁, λ₂ 均显著 → AᵀA 满秩良态，L-K 唯一解 (û, v̂) = (${fmt(uHat, 2)}, ${fmt(vHat, 2)}) ✓`
    : (regime === 'edge'
       ? `λ₁ ≫ λ₂ ≈ 0 → 孔径问题（秩≈1），仅能测出法向速度 (${fmt(uHat, 2)}, ${fmt(vHat, 2)})`
       : `λ₁ ≈ λ₂ ≈ 0 → 平坦无纹理区，AᵀA 奇异，局部光流不可解 ✗`);
   cu.fillText(verdict, 22, boxY + 43);

   g(root, 'alk-info').textContent =
    `当前 9×9 窗口中心 (${wx}, ${wy})：有效梯度像素 ${lines.length} 个，结构张量特征值 λ₁ = ${Math.round(lam1)}，λ₂ = ${Math.round(lam2)}。${verdict}`;
   root.dataset.ready = 'true';
  }

  function moveWin(ev) {
   const [px, py] = canvasCoord(cvImg, ev);
   const scale = cvImg.height / S;
   const x = Math.round((px - 12) / scale), y = Math.round(py / scale);
   if (x >= 8 && x <= S - 9 && y >= 8 && y <= S - 9) {
    wx = x; wy = y;
    render();
   }
  }
  cvImg.addEventListener('pointerdown', ev => {
   dragging = true;
   if (cvImg.setPointerCapture) cvImg.setPointerCapture(ev.pointerId);
   moveWin(ev);
  });
  cvImg.addEventListener('pointermove', ev => { if (dragging) moveWin(ev); });
  const endDrag = () => { dragging = false; };
  cvImg.addEventListener('pointerup', endDrag);
  cvImg.addEventListener('pointercancel', endDrag);

  onControls(root, () => {
   const p = PRESETS[value(root, 'alk-preset')];
   if (p) { wx = p[0]; wy = p[1]; }
   render();
  });
  render();
 };

 // =========================================================================
 // 7. 13.3 Horn–Schunck 全局光流边缘向内扩散迭代与 HSV 色轮编码实验
 // =========================================================================
 initializers['horn-schunck-diffusion-lab'] = async section => {
  const N = 56, MAX_IT = 80;
  // 构造含大片纯色无梯度内部的右上方平移方块 + 左下方反向平移圆盘
  const I1 = new Float64Array(N * N);
  const I2 = new Float64Array(N * N);

  function sceneVal(x, y, shiftSqX, shiftSqY, shiftDiskX, shiftDiskY) {
   // 方块中心 (23, 25), 半宽 11 (纯色内部约 18x18 完全零梯度！)
   const dSq = Math.max(Math.abs(x - (23 + shiftSqX)) - 11.0, Math.abs(y - (25 + shiftSqY)) - 11.0);
   const vSq = 0.5 - 0.5 * Math.tanh(dSq / 1.15);
   // 右下方小圆盘中心 (42, 41), 半径 6.5 (向相反方向左移，用来对比 HSV 色盘不同色相)
   const dDk = Math.hypot(x - (42 + shiftDiskX), y - (41 + shiftDiskY)) - 6.5;
   const vDk = 0.5 - 0.5 * Math.tanh(dDk / 1.15);
   return 20 + 210 * Math.max(vSq, 0.85 * vDk);
  }

  for (let y = 0; y < N; y++) {
   for (let x = 0; x < N; x++) {
    I1[y * N + x] = sceneVal(x, y, 0, 0, 0, 0);
    I2[y * N + x] = sceneVal(x, y, 1.15, -0.75, -1.05, 0.55);
   }
  }

  // 预计算空间与时间偏导 Ix, Iy, It (归一化至 [0, 1] 灰度区间使 alpha 量纲清爽)
  const Ix = new Float64Array(N * N), Iy = new Float64Array(N * N), It = new Float64Array(N * N);
  for (let y = 1; y < N - 1; y++) {
   for (let x = 1; x < N - 1; x++) {
    const idx = y * N + x;
    Ix[idx] = 0.25 * ((I1[idx + 1] - I1[idx - 1]) + (I2[idx + 1] - I2[idx - 1])) / 255;
    Iy[idx] = 0.25 * ((I1[idx + N] - I1[idx - N]) + (I2[idx + N] - I2[idx - N])) / 255;
    It[idx] = (I2[idx] - I1[idx]) / 255;
   }
  }

  let cachedAlpha = -1;
  let snapsU = [], snapsV = [];
  let animTimer = 0;

  function solveHS(alpha) {
   if (Math.abs(alpha - cachedAlpha) < 1e-6) return;
   cachedAlpha = alpha;
   const a2 = alpha * alpha;
   let u = new Float64Array(N * N), v = new Float64Array(N * N);
   snapsU = []; snapsV = [];

   for (let it = 1; it <= MAX_IT; it++) {
    const un = new Float64Array(N * N), vn = new Float64Array(N * N);
    for (let y = 1; y < N - 1; y++) {
     for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      // Horn-Schunck 经典加权四邻域+四对角平均核 [1/12, 1/6, 1/12; 1/6, 0, 1/6; 1/12, 1/6, 1/12]
      const uBar = (u[i - 1] + u[i + 1] + u[i - N] + u[i + N]) / 6 +
                   (u[i - N - 1] + u[i - N + 1] + u[i + N - 1] + u[i + N + 1]) / 12;
      const vBar = (v[i - 1] + v[i + 1] + v[i - N] + v[i + N]) / 6 +
                   (v[i - N - 1] + v[i - N + 1] + v[i + N - 1] + v[i + N + 1]) / 12;
      const ix = Ix[i], iy = Iy[i], it0 = It[i];
      const k = (ix * uBar + iy * vBar + it0) / (a2 + ix * ix + iy * iy);
      un[i] = uBar - ix * k;
      vn[i] = vBar - iy * k;
     }
    }
    u = un; v = vn;
    snapsU.push(u);
    snapsV.push(v);
   }
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   range('hsd-k', '扩散迭代轮数 k', 1, MAX_IT, 1, 2) +
   range('hsd-alpha', '全局平滑系数 α', 0.10, 1.20, 0.05, 0.35) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="hsd-play" type="button" class="primary">▶ 自动播放向内扩散 (k: 1→80)</button>` +
   `<button id="hsd-k1" type="button">回到 k = 1（仅边缘有光流）</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('hsd-quiver', '① 逐轮迭代的速度矢量场 (u⁽ᵏ⁾, v⁽ᵏ⁾)', '大方块纯色内部梯度为 0：第 1 步仅边缘出现速度箭头，随后依靠邻域均值 (ū, v̄) 逐层向内扩散填满方块！') +
   figure('hsd-hsv', '② 稠密光流 HSV 色盘编码图（右上角附方向色轮图例）', '色相 Hue 编码运动朝向（大方块右上运动 vs. 小圆盘左下运动呈互补色），饱和度编码速率，纯白代表静止背景。') +
   `</div>` +
   `<div class="result-strip" id="hsd-info" aria-live="polite"></div>`
  );

  const cvQ = g(root, 'hsd-quiver'), cvH = g(root, 'hsd-hsv');
  const CW = 392; // 56 * 7
  cvQ.width = CW; cvQ.height = CW;
  cvH.width = CW; cvH.height = CW;

  // 预绘右上角迷你 HSV 方向色盘图例
  const wheelCv = document.createElement('canvas');
  const WS = 74;
  wheelCv.width = WS; wheelCv.height = WS;
  {
   const wc = wheelCv.getContext('2d');
   const wim = wc.createImageData(WS, WS);
   const R = WS / 2 - 3;
   for (let y = 0; y < WS; y++) {
    for (let x = 0; x < WS; x++) {
     const dx = x - WS / 2, dy = y - WS / 2;
     const r = Math.hypot(dx, dy) / R;
     const idx = (y * WS + x) * 4;
     if (r <= 1.0) {
      const ang = (Math.atan2(dy, dx) + 2 * Math.PI) / (2 * Math.PI);
      const [rr, gg, bb] = hsvToRgbByte(ang, r, 1.0);
      wim.data[idx] = rr; wim.data[idx + 1] = gg; wim.data[idx + 2] = bb; wim.data[idx + 3] = 245;
     }
    }
   }
   wc.putImageData(wim, 0, 0);
   wc.strokeStyle = '#334155'; wc.lineWidth = 1.2;
   wc.beginPath(); wc.arc(WS / 2, WS / 2, R, 0, Math.PI * 2); wc.stroke();
  }

  function render() {
   const k = num(root, 'hsd-k');
   const alpha = num(root, 'hsd-alpha');
   solveHS(alpha);
   const u = snapsU[k - 1], v = snapsV[k - 1];
   const sc = CW / N;

   // 左图：灰度底图 + 速度箭头场
   const cq = cvQ.getContext('2d');
   const tmp = document.createElement('canvas');
   tmp.width = N; tmp.height = N;
   const tc = tmp.getContext('2d');
   const im = tc.createImageData(N, N);
   for (let i = 0; i < N * N; i++) {
    const b = C.byte(0.45 * I1[i] + 0.25 * I2[i]);
    im.data[i * 4] = b; im.data[i * 4 + 1] = b; im.data[i * 4 + 2] = C.byte(b + 12); im.data[i * 4 + 3] = 255;
   }
   tc.putImageData(im, 0, 0);
   cq.imageSmoothingEnabled = true;
   cq.drawImage(tmp, 0, 0, CW, CW);

   // 标出纯色无梯度中心区虚线框
   cq.save();
   cq.strokeStyle = 'rgba(250, 204, 21, 0.75)';
   cq.lineWidth = 1.4;
   cq.setLineDash([4, 3]);
   cq.strokeRect(16 * sc, 18 * sc, 14 * sc, 14 * sc);
   cq.restore();

   // 绘制稀疏采样箭头
   let maxMag = 0.01;
   for (let i = 0; i < N * N; i++) {
    const m = Math.hypot(u[i], v[i]);
    if (m > maxMag) maxMag = m;
   }

   cq.strokeStyle = '#22c55e';
   cq.fillStyle = '#22c55e';
   cq.lineWidth = 1.5;
   for (let y = 2; y < N - 2; y += 3) {
    for (let x = 2; x < N - 2; x += 3) {
     const ux = u[y * N + x], vy = v[y * N + x];
     const mag = Math.hypot(ux, vy);
     if (mag < 0.03) continue;
     const x0 = (x + 0.5) * sc, y0 = (y + 0.5) * sc;
     const x1 = x0 + ux * 15, y1 = y0 + vy * 15;
     cq.beginPath(); cq.moveTo(x0, y0); cq.lineTo(x1, y1); cq.stroke();
     const a = Math.atan2(vy, ux);
     cq.beginPath();
     cq.moveTo(x1, y1);
     cq.lineTo(x1 - 4.5 * Math.cos(a - 0.5), y1 - 4.5 * Math.sin(a - 0.5));
     cq.lineTo(x1 - 4.5 * Math.cos(a + 0.5), y1 - 4.5 * Math.sin(a + 0.5));
     cq.closePath(); cq.fill();
    }
   }

   const centerMag = Math.hypot(u[25 * N + 23], v[25 * N + 23]);
   const edgeMag = Math.hypot(u[25 * N + 34], v[25 * N + 34]);
   cq.fillStyle = 'rgba(15, 23, 42, 0.80)';
   cq.fillRect(8, 8, 250, 24);
   cq.fillStyle = '#f8fafc';
   cq.font = 'bold 11.2px Segoe UI, Microsoft YaHei, sans-serif';
   cq.fillText(`第 k = ${k} 步 ｜ 方块纯色中心速率: ${fmt(centerMag, 3)} px`, 14, 24);

   // 右图：白底 HSV 色盘编码图
   const ch = cvH.getContext('2d');
   const him = tc.createImageData(N, N);
   const refMax = Math.max(0.45, maxMag);
   for (let i = 0; i < N * N; i++) {
    const ux = u[i], vy = v[i];
    const mag = Math.min(1, Math.hypot(ux, vy) / refMax);
    const ang = (Math.atan2(vy, ux) + 2 * Math.PI) / (2 * Math.PI);
    const [rr, gg, bb] = hsvToRgbByte(ang, mag, 1.0);
    him.data[i * 4] = rr; him.data[i * 4 + 1] = gg; him.data[i * 4 + 2] = bb; him.data[i * 4 + 3] = 255;
   }
   tc.putImageData(him, 0, 0);
   ch.imageSmoothingEnabled = true;
   ch.drawImage(tmp, 0, 0, CW, CW);

   // 叠加右上角迷你色盘图例
   ch.fillStyle = 'rgba(255, 255, 255, 0.88)';
   ch.fillRect(CW - WS - 16, 8, WS + 8, WS + 20);
   ch.strokeStyle = '#cbd5e1'; ch.strokeRect(CW - WS - 16, 8, WS + 8, WS + 20);
   ch.drawImage(wheelCv, CW - WS - 12, 11);
   ch.fillStyle = '#334155';
   ch.font = '10px Segoe UI, Microsoft YaHei, sans-serif';
   ch.textAlign = 'center';
   ch.fillText('HSV 方向色轮', CW - WS / 2 - 12, WS + 23);
   ch.textAlign = 'left';

   const fillRatio = edgeMag > 1e-4 ? Math.min(100, (centerMag / edgeMag) * 100) : 0;
   g(root, 'hsd-info').textContent =
    `第 k = ${k} 轮迭代（平滑系数 α = ${fmt(alpha, 2)}）：边缘处速率 ${fmt(edgeMag, 2)} px/帧，纯色方块中心（黄虚线框内 Iₓ=Iᵧ=0）经邻域均值传播已达边缘速率的 ${fmt(fillRatio, 1)}%（${fmt(centerMag, 3)} px/帧）。` +
    `增大 α 会加快空间扩散并增强平滑，但也会使目标边界外的静止背景被略微拖曳染上浅色光晕。`;
   root.dataset.ready = 'true';
  }

  function stopAnim() {
   if (animTimer) { clearInterval(animTimer); animTimer = 0; }
   g(root, 'hsd-play').textContent = '▶ 自动播放向内扩散 (k: 1→80)';
  }

  g(root, 'hsd-play').addEventListener('click', () => {
   if (animTimer) { stopAnim(); return; }
   if (num(root, 'hsd-k') >= MAX_IT) g(root, 'hsd-k').value = 1;
   g(root, 'hsd-play').textContent = '⏸ 暂停扩散动画';
   animTimer = setInterval(() => {
    const nxt = num(root, 'hsd-k') + 1;
    g(root, 'hsd-k').value = Math.min(MAX_IT, nxt);
    ranges(root);
    render();
    if (nxt >= MAX_IT) stopAnim();
   }, 70);
  });

  g(root, 'hsd-k1').addEventListener('click', () => {
   stopAnim();
   g(root, 'hsd-k').value = 1;
   ranges(root);
   render();
  });

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 8. 13.4 直方图反向投影似然图上的 MeanShift 加权质心爬山实验
 // =========================================================================
 initializers['meanshift-track-lab'] = async section => {
  const W = 360, H = 260;
  const PREV_POS = [148, 108];   // 上一帧第 t 帧目标旧中心
  const TARGET_POS = [184, 134]; // 当前第 t+1 帧目标真实新中心（在旧窗口 38 px 半径覆盖范围内！）
  const WIN_R = 38;              // 搜索窗半宽

  // 生成第 t+1 帧彩色画面与对应的 HSV 色调反向投影似然权重图 w(x, y) in [0, 1]
  const rgbData = new Uint8ClampedArray(W * H * 4);
  const weightMap = new Float64Array(W * H);
  {
   const rng = mulberry32(77);
   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     const idx = y * W + x;
     // 草地/看台背景低似然度底噪 + 远处一个微弱同色小干扰斑 (302, 66)
     const dTarget = Math.hypot((x - TARGET_POS[0]) / 1.12, (y - TARGET_POS[1]) / 0.92);
     const dDistract = Math.hypot(x - 298, y - 64);
     const wMain = Math.exp(-0.5 * (dTarget / 22) * (dTarget / 22));
     const wDist = 0.42 * Math.exp(-0.5 * (dDistract / 13) * (dDistract / 13));
     const noise = rng() * 0.035;
     const w = C.clamp(wMain + wDist + noise, 0, 1);
     weightMap[idx] = w;

     // 对应第 t+1 帧模拟彩色画面：翠绿球场背景 + 醒目橙红色运动球衣目标
     const turf = 64 + 10 * Math.sin(x * 0.08) * Math.cos(y * 0.08);
     const fgMix = C.clamp(wMain * 1.15, 0, 1);
     const dMix = C.clamp(wDist * 1.2, 0, 0.55);
     rgbData[idx * 4]     = C.byte(turf * 0.65 * (1 - fgMix - dMix) + 238 * (fgMix + dMix));
     rgbData[idx * 4 + 1] = C.byte(turf * 1.35 * (1 - fgMix - dMix) + 86 * (fgMix + dMix));
     rgbData[idx * 4 + 2] = C.byte(turf * 0.60 * (1 - fgMix - dMix) + 42 * (fgMix + dMix));
     rgbData[idx * 4 + 3] = 255;
    }
   }
  }

  let path = [[...PREV_POS]];
  let dragging = false;

  function computeCentroid(cx, cy) {
   const x0 = Math.max(0, Math.round(cx - WIN_R)), x1 = Math.min(W - 1, Math.round(cx + WIN_R));
   const y0 = Math.max(0, Math.round(cy - WIN_R)), y1 = Math.min(H - 1, Math.round(cy + WIN_R));
   let sw = 0, sx = 0, sy = 0;
   for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
     // Epanechnikov 核对应的均匀核影子函数 K=1
     const w = weightMap[y * W + x];
     if (w < 0.05) continue; // 滤除极低背景响应底噪
     sw += w;
     sx += w * x;
     sy += w * y;
    }
   }
   if (sw < 1e-3) return {mx: cx, my: cy, sw: 0, dx: 0, dy: 0};
   const mx = sx / sw, my = sy / sw;
   return {mx, my, sw, dx: mx - cx, dy: my - cy};
  }

  function stepOnce() {
   const cur = path[path.length - 1];
   const {mx, my, dx, dy} = computeCentroid(cur[0], cur[1]);
   if (Math.hypot(dx, dy) < 0.15 || path.length >= 25) return false;
   path.push([mx, my]);
   return true;
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('mst-bg', '左图底图图层', [
    ['heat', '① 直方图反向投影似然图 w(x, y)（越亮越匹配目标颜色）'],
    ['rgb', '② 第 t+1 帧模拟彩色画面（橙红目标从旧位置移向新位置）']
   ], 'heat') +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="mst-step" type="button" class="primary">👣 下一步迭代（跳向质心）</button>` +
   `<button id="mst-conv" type="button">⚡ 一键收敛</button>` +
   `<button id="mst-near" type="button">正常跨帧起点（有重叠）</button>` +
   `<button id="mst-far" type="button">测试跨度过大（无重叠跟丢）</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('mst-stage', '① 搜索窗口迭代轨迹（点击或拖动画面任意处可重设初始蓝框起点）', '蓝虚线框为初始窗口；橙实线框为当前窗口；绿点 ● 为当前窗口内的似然加权质心 m(x)。') +
   figure('mst-detail', '② 当前窗口内部权重放大与漂移步长 ‖Δx‖ 收敛曲线', '上半部对比窗口几何中心 + 与加权质心 ● 的偏移牵引力；下半部记录每步漂移距离。') +
   `</div>` +
   `<div class="result-strip" id="mst-info" aria-live="polite"></div>`
  );

  const cvStage = g(root, 'mst-stage'), cvDet = g(root, 'mst-detail');
  cvStage.width = W; cvStage.height = H;
  cvDet.width = 360; cvDet.height = 260;
  cvStage.classList.add('clickable');
  cvStage.style.touchAction = 'none';

  function render() {
   const showHeat = value(root, 'mst-bg') === 'heat';
   const cs = cvStage.getContext('2d');
   const im = cs.createImageData(W, H);
   if (showHeat) {
    for (let i = 0; i < W * H; i++) {
     const w = weightMap[i];
     // Inferno-like warm likelihood colormap
     im.data[i * 4]     = C.byte(18 + 237 * Math.pow(w, 0.72));
     im.data[i * 4 + 1] = C.byte(22 + 195 * Math.pow(w, 1.45));
     im.data[i * 4 + 2] = C.byte(44 + 120 * Math.sin(Math.PI * Math.min(1, w * 0.9)));
     im.data[i * 4 + 3] = 255;
    }
   } else {
    im.data.set(rgbData);
   }
   cs.putImageData(im, 0, 0);

   const start = path[0];
   const cur = path[path.length - 1];
   const cen = computeCentroid(cur[0], cur[1]);

   // 初始蓝色虚线搜索框
   cs.save();
   cs.strokeStyle = '#38bdf8';
   cs.lineWidth = 1.8;
   cs.setLineDash([5, 4]);
   cs.strokeRect(start[0] - WIN_R, start[1] - WIN_R, WIN_R * 2, WIN_R * 2);
   cs.restore();

   // 历史爬山轨迹折线
   if (path.length > 1) {
    cs.strokeStyle = '#facc15';
    cs.lineWidth = 2.2;
    cs.beginPath();
    path.forEach(([px, py], i) => { if (i === 0) cs.moveTo(px, py); else cs.lineTo(px, py); });
    cs.stroke();
    path.forEach(([px, py]) => {
     cs.fillStyle = '#facc15';
     cs.beginPath(); cs.arc(px, py, 2.8, 0, Math.PI * 2); cs.fill();
    });
   }

   // 当前橙色活动搜索框
   cs.strokeStyle = '#fb923c';
   cs.lineWidth = 2.4;
   cs.strokeRect(cur[0] - WIN_R, cur[1] - WIN_R, WIN_R * 2, WIN_R * 2);

   // 窗口几何中心 '+' (蓝) 与加权质心 '●' (绿) 及漂移牵引向量
   cs.strokeStyle = '#38bdf8'; cs.lineWidth = 1.8;
   cs.beginPath();
   cs.moveTo(cur[0] - 5, cur[1]); cs.lineTo(cur[0] + 5, cur[1]);
   cs.moveTo(cur[0], cur[1] - 5); cs.lineTo(cur[0], cur[1] + 5);
   cs.stroke();

   if (Math.hypot(cen.dx, cen.dy) > 1.2) {
    cs.strokeStyle = '#4ade80'; cs.lineWidth = 2.0;
    cs.beginPath(); cs.moveTo(cur[0], cur[1]); cs.lineTo(cen.mx, cen.my); cs.stroke();
   }
   cs.fillStyle = '#22c55e';
   cs.strokeStyle = '#ffffff'; cs.lineWidth = 1.6;
   cs.beginPath(); cs.arc(cen.mx, cen.my, 5.2, 0, Math.PI * 2); cs.fill(); cs.stroke();

   // ---------- 右画布：上半部分展示漂移收敛折线，下半部分展示状态解读 ----------
   const cd = cvDet.getContext('2d');
   cd.fillStyle = '#fbfcfa';
   cd.fillRect(0, 0, cvDet.width, cvDet.height);

   const cL = 44, cT = 24, cW = 296, cH = 142;
   cd.fillStyle = '#ffffff';
   cd.strokeStyle = '#cbd5e1';
   cd.fillRect(cL, cT, cW, cH);
   cd.strokeRect(cL, cT, cW, cH);

   // 计算每一步的 ‖Δx‖
   const shifts = path.map(p => {
    const c0 = computeCentroid(p[0], p[1]);
    return Math.hypot(c0.dx, c0.dy);
   });
   const maxS = Math.max(15, ...shifts);

   cd.font = '10px Segoe UI, sans-serif';
   cd.fillStyle = '#64748b';
   for (const frac of [0, 0.5, 1]) {
    const yy = cT + cH - frac * (cH - 14) - 6;
    cd.strokeStyle = '#f1f5f9';
    cd.beginPath(); cd.moveTo(cL, yy); cd.lineTo(cL + cW, yy); cd.stroke();
    cd.fillText(fmt(maxS * frac, 1), 12, yy + 3);
   }

   cd.strokeStyle = '#0f766e';
   cd.lineWidth = 2.2;
   cd.beginPath();
   shifts.forEach((sv, idx) => {
    const xx = cL + 12 + (idx / Math.max(6, shifts.length - 1)) * (cW - 24);
    const yy = cT + cH - 6 - (sv / maxS) * (cH - 14);
    if (idx === 0) cd.moveTo(xx, yy); else cd.lineTo(xx, yy);
   });
   cd.stroke();
   shifts.forEach((sv, idx) => {
    const xx = cL + 12 + (idx / Math.max(6, shifts.length - 1)) * (cW - 24);
    const yy = cT + cH - 6 - (sv / maxS) * (cH - 14);
    cd.fillStyle = idx === shifts.length - 1 ? '#ea580c' : '#0f766e';
    cd.beginPath(); cd.arc(xx, yy, 3.8, 0, Math.PI * 2); cd.fill();
   });
   cd.fillStyle = '#334155';
   cd.font = '10.8px Segoe UI, Microsoft YaHei, sans-serif';
   cd.fillText('横轴：迭代步数 k ｜ 纵轴：本步均值漂移向量模长 ‖Δx‖ (px)', cL, cT - 7);

   const distToTrue = Math.hypot(cur[0] - TARGET_POS[0], cur[1] - TARGET_POS[1]);
   const curShift = Math.hypot(cen.dx, cen.dy);
   const locked = distToTrue < 6.0 && curShift < 1.0;
   const lost = cen.sw < 5.0 || (curShift < 1.0 && distToTrue > 25);

   const boxY = cT + cH + 16;
   cd.fillStyle = locked ? '#ecfdf5' : (lost ? '#fef2f2' : '#fff7ed');
   cd.strokeStyle = locked ? '#16a34a' : (lost ? '#dc2626' : '#ea580c');
   cd.fillRect(14, boxY, cvDet.width - 28, 66);
   cd.strokeRect(14, boxY, cvDet.width - 28, 66);

   cd.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   cd.fillStyle = '#1e293b';
   cd.fillText(`已迭代 ${path.length - 1} 步 ｜ 框中心 (${fmt(cur[0], 1)}, ${fmt(cur[1], 1)}) → 加权质心 (${fmt(cen.mx, 1)}, ${fmt(cen.my, 1)})`, 22, boxY + 22);
   cd.font = 'bold 11.2px Segoe UI, Microsoft YaHei, sans-serif';
   cd.fillStyle = locked ? '#15803d' : (lost ? '#b91c1c' : '#c2410c');
   const msg = locked
    ? `‖Δx‖ = ${fmt(curShift, 2)} px → 已稳稳登顶锁定第 t+1 帧目标新中心 ✓`
    : (lost
       ? `窗口未覆盖目标亮斑（总似然质量 ${fmt(cen.sw, 1)}），失去梯度牵引导致跟丢 ✗`
       : `待继续爬山：当前漂移步长 ‖Δx‖ = ${fmt(curShift, 2)} px（距真中心 ${fmt(distToTrue, 1)} px）`);
   cd.fillText(msg, 22, boxY + 46);

   g(root, 'mst-info').textContent =
    `起点 (${Math.round(start[0])}, ${Math.round(start[1])})，经 ${path.length - 1} 步加权质心跳转到达 (${fmt(cur[0], 1)}, ${fmt(cur[1], 1)})（目标真实新中心为 (${TARGET_POS[0]}, ${TARGET_POS[1]})）。${msg}`;
   root.dataset.ready = 'true';
  }

  function placeBox(ev) {
   const [x, y] = canvasCoord(cvStage, ev);
   path = [[C.clamp(x, WIN_R, W - WIN_R), C.clamp(y, WIN_R, H - WIN_R)]];
   render();
  }
  cvStage.addEventListener('pointerdown', ev => {
   dragging = true;
   if (cvStage.setPointerCapture) cvStage.setPointerCapture(ev.pointerId);
   placeBox(ev);
  });
  cvStage.addEventListener('pointermove', ev => { if (dragging) placeBox(ev); });
  const stopDrag = () => { dragging = false; };
  cvStage.addEventListener('pointerup', stopDrag);
  cvStage.addEventListener('pointercancel', stopDrag);

  g(root, 'mst-step').addEventListener('click', () => { stepOnce(); render(); });
  g(root, 'mst-conv').addEventListener('click', () => {
   for (let k = 0; k < 20; k++) { if (!stepOnce()) break; }
   render();
  });
  g(root, 'mst-near').addEventListener('click', () => { path = [[...PREV_POS]]; render(); });
  g(root, 'mst-far').addEventListener('click', () => { path = [[62, 194]]; render(); });

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 9. 13.5 带噪观测与遮挡区间下的卡尔曼滤波预测—更新实验
 // =========================================================================
 initializers['kalman-occlusion-lab'] = async section => {
  const T_STEPS = 28;
  const OCC_START = 11, OCC_END = 16; // 第 11~16 帧（共 6 帧）穿越灰色遮挡柱，完全无观测输入！
  let noiseSeed = 31415;
  let playTimer = 0;

  // 生成平滑微弯真实轨迹 (x_t, y_t)，单位 m (范围 x in [1..27], y in [2..16])
  const truePos = [];
  for (let t = 0; t < T_STEPS; t++) {
   const x = 1.2 + t * 0.92;
   const y = 8.5 + 4.4 * Math.sin(t * 0.14);
   truePos.push([x, y]);
  }

  let unitNoise = [];
  function sampleUnitNoise(seed) {
   const rng = mulberry32(seed);
   unitNoise = [];
   for (let t = 0; t < T_STEPS; t++) unitNoise.push([randn(rng), randn(rng)]);
  }
  sampleUnitNoise(noiseSeed);

  function runKalman(sigObs, sigProc) {
   // 状态 x = [px, py, vx, vy]^T, dt = 1
   const F = [
    [1, 0, 1, 0],
    [0, 1, 0, 1],
    [0, 0, 1, 0],
    [0, 0, 0, 1]
   ];
   const FT = matTranspose(F);
   const H = [
    [1, 0, 0, 0],
    [0, 1, 0, 0]
   ];
   const HT = matTranspose(H);
   const q = sigProc * sigProc;
   const Q = [
    [0.25 * q, 0, 0.5 * q, 0],
    [0, 0.25 * q, 0, 0.5 * q],
    [0.5 * q, 0, q, 0],
    [0, 0.5 * q, 0, q]
   ];
   const r = sigObs * sigObs;
   const R = [[r, 0], [0, r]];

   const z0 = [truePos[0][0] + unitNoise[0][0] * sigObs, truePos[0][1] + unitNoise[0][1] * sigObs];
   let x = [[z0[0]], [z0[1]], [0.9], [0.5]];
   let P = [
    [r, 0, 0, 0],
    [0, r, 0, 0],
    [0, 0, 1.0, 0],
    [0, 0, 0, 1.0]
   ];

   const history = [];
   for (let t = 0; t < T_STEPS; t++) {
    const stepNo = t + 1;
    const occluded = stepNo >= OCC_START && stepNo <= OCC_END;
    const z = occluded
     ? null
     : [truePos[t][0] + unitNoise[t][0] * sigObs, truePos[t][1] + unitNoise[t][1] * sigObs];

    if (t > 0) {
     // 1. 预测步
     x = matMul(F, x);
     P = matAdd(matMul(F, matMul(P, FT)), Q, 1);
    }

    let gainPos = 0;
    if (!occluded && t > 0) {
     // 2. 更新步
     const S = matAdd(matMul(H, matMul(P, HT)), R, 1);
     const detS = S[0][0] * S[1][1] - S[0][1] * S[1][0];
     const Sinv = [
      [ S[1][1] / detS, -S[0][1] / detS],
      [-S[1][0] / detS,  S[0][0] / detS]
     ];
     const K = matMul(P, matMul(HT, Sinv));
     gainPos = 0.5 * (K[0][0] + K[1][1]);
     const innov = [[z[0] - x[0][0]], [z[1] - x[1][0]]];
     x = matAdd(x, matMul(K, innov), 1);
     const I_KH = matAdd([[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]], matMul(K, H), -1);
     P = matMul(I_KH, P);
    } else if (t === 0) {
     gainPos = 1.0;
    }

    const est = [x[0][0], x[1][0]];
    const stdPos = Math.sqrt(0.5 * (P[0][0] + P[1][1]));
    const errEst = Math.hypot(est[0] - truePos[t][0], est[1] - truePos[t][1]);
    const errObs = z ? Math.hypot(z[0] - truePos[t][0], z[1] - truePos[t][1]) : null;
    history.push({stepNo, occluded, z, est, stdPos, gainPos, errEst, errObs, vx: x[2][0], vy: x[3][0]});
   }
   return history;
  }

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   range('ko-t', '观察至第 t 帧', 2, T_STEPS, 1, T_STEPS) +
   range('ko-obs', '检测器观测噪声 σ_obs', 0.3, 3.2, 0.1, 1.4) +
   range('ko-proc', '运动过程噪声 σ_proc', 0.05, 1.10, 0.05, 0.25) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="ko-play" type="button" class="primary">▶ 逐帧播放遮挡滑行</button>` +
   `<button id="ko-seed" type="button">🎲 重新采样观测噪点</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('ko-traj', '① 二维轨迹追踪与遮挡区协方差不确定度圆（第 11～16 帧完全遮挡）', '绿虚线：真实轨迹；红叉 ×：带噪检测器观测；蓝线与蓝圆：卡尔曼状态估计与 2σ 不确定度范围（遮挡期内逐帧膨胀，重捕后瞬间收缩）。') +
   figure('ko-chart', '② 卡尔曼增益 K_t 与位置不确定度随时间演化', '调节 σ_obs 与 σ_proc 观察增益 K_t 的权衡；灰色阴影区 K_t = 0（纯靠速度惯性预测滑行）。') +
   `</div>` +
   `<div class="result-strip" id="ko-info" aria-live="polite"></div>`
  );

  const cvTraj = g(root, 'ko-traj'), cvChart = g(root, 'ko-chart');
  cvTraj.width = 460; cvTraj.height = 300;
  cvChart.width = 440; cvChart.height = 300;

  function render() {
   const Tcur = num(root, 'ko-t');
   const sigObs = num(root, 'ko-obs');
   const sigProc = num(root, 'ko-proc');
   const hist = runKalman(sigObs, sigProc);

   // ---------- 左画布：二维空间轨迹 ----------
   const ct = cvTraj.getContext('2d');
   const W = cvTraj.width, H = cvTraj.height;
   ct.fillStyle = '#fbfcfa';
   ct.fillRect(0, 0, W, H);

   const pad = 26;
   const mapX = x => pad + (x / 28) * (W - 2 * pad);
   const mapY = y => H - pad - (y / 17) * (H - 2 * pad);
   const scX = (W - 2 * pad) / 28;

   ct.fillStyle = '#ffffff';
   ct.strokeStyle = '#cbd5e1';
   ct.fillRect(pad, pad, W - 2 * pad, H - 2 * pad);

   // 遮挡区灰色障碍带 (第 11~16 帧对应的横坐标区间)
   const occX0 = mapX(0.5 * (truePos[OCC_START - 2][0] + truePos[OCC_START - 1][0]));
   const occX1 = mapX(0.5 * (truePos[OCC_END - 1][0] + truePos[OCC_END][0]));
   ct.fillStyle = 'rgba(100, 116, 139, 0.17)';
   ct.fillRect(occX0, pad, occX1 - occX0, H - 2 * pad);
   ct.strokeStyle = '#94a3b8';
   ct.save(); ct.setLineDash([4, 3]);
   ct.strokeRect(occX0, pad, occX1 - occX0, H - 2 * pad);
   ct.restore();
   ct.fillStyle = '#475569';
   ct.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
   ct.textAlign = 'center';
   ct.fillText('障碍物遮挡区', (occX0 + occX1) / 2, pad + 18);
   ct.font = '10px Segoe UI, Microsoft YaHei, sans-serif';
   ct.fillText('(帧 11~16 无观测)', (occX0 + occX1) / 2, pad + 33);
   ct.textAlign = 'left';

   // 真实轨迹（绿虚线）
   ct.save();
   ct.strokeStyle = '#16a34a'; ct.lineWidth = 1.8; ct.setLineDash([5, 4]);
   ct.beginPath();
   for (let i = 0; i < Tcur; i++) {
    const px = mapX(truePos[i][0]), py = mapY(truePos[i][1]);
    if (i === 0) ct.moveTo(px, py); else ct.lineTo(px, py);
   }
   ct.stroke();
   ct.restore();

   // 卡尔曼协方差不确定度圆 (2 * stdPos)
   for (let i = 0; i < Tcur; i++) {
    const h = hist[i];
    const px = mapX(h.est[0]), py = mapY(h.est[1]);
    const rad = Math.min(54, 1.8 * h.stdPos * scX);
    ct.fillStyle = h.occluded ? 'rgba(234, 88, 12, 0.12)' : 'rgba(37, 99, 235, 0.09)';
    ct.strokeStyle = h.occluded ? 'rgba(234, 88, 12, 0.45)' : 'rgba(37, 99, 235, 0.25)';
    ct.lineWidth = 1;
    ct.beginPath(); ct.arc(px, py, rad, 0, Math.PI * 2); ct.fill(); ct.stroke();
   }

   // 带噪红叉观测 z_t
   ct.strokeStyle = '#dc2626'; ct.lineWidth = 1.6;
   for (let i = 0; i < Tcur; i++) {
    const z = hist[i].z;
    if (!z) continue;
    const zx = mapX(z[0]), zy = mapY(z[1]);
    ct.beginPath();
    ct.moveTo(zx - 3.8, zy - 3.8); ct.lineTo(zx + 3.8, zy + 3.8);
    ct.moveTo(zx + 3.8, zy - 3.8); ct.lineTo(zx - 3.8, zy + 3.8);
    ct.stroke();
   }

   // 卡尔曼滤波平滑估计轨迹（蓝实线，遮挡段橙色虚实高亮惯性滑行）
   ct.lineWidth = 2.4;
   for (let i = 1; i < Tcur; i++) {
    const p0 = hist[i - 1], p1 = hist[i];
    ct.strokeStyle = p1.occluded ? '#ea580c' : '#2563eb';
    ct.beginPath();
    ct.moveTo(mapX(p0.est[0]), mapY(p0.est[1]));
    ct.lineTo(mapX(p1.est[0]), mapY(p1.est[1]));
    ct.stroke();
   }
   const curH = hist[Tcur - 1];
   ct.fillStyle = curH.occluded ? '#ea580c' : '#1d4ed8';
   ct.strokeStyle = '#ffffff'; ct.lineWidth = 1.8;
   ct.beginPath(); ct.arc(mapX(curH.est[0]), mapY(curH.est[1]), 5.2, 0, Math.PI * 2); ct.fill(); ct.stroke();

   ct.strokeStyle = '#cbd5e1'; ct.lineWidth = 1;
   ct.strokeRect(pad, pad, W - 2 * pad, H - 2 * pad);

   // ---------- 右画布：上半部增益 K_t，下半部位置不确定度 stdPos ----------
   const cc = cvChart.getContext('2d');
   const CW = cvChart.width, CH = cvChart.height;
   cc.fillStyle = '#fbfcfa';
   cc.fillRect(0, 0, CW, CH);

   function drawSubPlot(topY, height, title, maxY, getter, col) {
    const cL = 44, cW = CW - 60;
    cc.fillStyle = '#ffffff'; cc.strokeStyle = '#cbd5e1';
    cc.fillRect(cL, topY, cW, height);
    // 遮挡阴影带
    const ox0 = cL + ((OCC_START - 1) / (T_STEPS - 1)) * cW;
    const ox1 = cL + ((OCC_END - 1) / (T_STEPS - 1)) * cW;
    cc.fillStyle = 'rgba(100, 116, 139, 0.16)';
    cc.fillRect(ox0, topY, ox1 - ox0, height);
    cc.strokeRect(cL, topY, cW, height);

    cc.fillStyle = '#334155';
    cc.font = 'bold 10.8px Segoe UI, Microsoft YaHei, sans-serif';
    cc.fillText(title, cL, topY - 6);

    cc.fillStyle = '#64748b';
    cc.font = '9.8px Segoe UI, sans-serif';
    cc.fillText(fmt(maxY, 1), 14, topY + 10);
    cc.fillText('0', 26, topY + height - 2);

    cc.strokeStyle = col; cc.lineWidth = 2.1;
    cc.beginPath();
    for (let i = 0; i < Tcur; i++) {
     const xx = cL + (i / (T_STEPS - 1)) * cW;
     const yy = topY + height - C.clamp(getter(hist[i]) / maxY, 0, 1) * (height - 8) - 3;
     if (i === 0) cc.moveTo(xx, yy); else cc.lineTo(xx, yy);
    }
    cc.stroke();
   }

   drawSubPlot(26, 102, '① 位置卡尔曼增益 K_t（越大越采信当前观测，遮挡期 K_t = 0）', 1.05, h => h.gainPos, '#0f766e');
   const maxStd = Math.max(1.5, ...hist.map(h => h.stdPos * 1.15));
   drawSubPlot(164, 106, '② 状态位置标准差 √P_pos（遮挡期仅预测不更新导致不确定度膨胀）', maxStd, h => h.stdPos, '#ea580c');

   // 统计非遮挡帧平均误差对比
   const visSteps = hist.slice(0, Tcur).filter(h => !h.occluded && h.errObs !== null);
   const meanObsErr = visSteps.reduce((s, h) => s + h.errObs, 0) / Math.max(1, visSteps.length);
   const meanAllEstErr = hist.slice(0, Tcur).reduce((s, h) => s + h.errEst, 0) / Tcur;

   g(root, 'ko-info').textContent =
    `第 t = ${Tcur} 帧（σ_obs = ${fmt(sigObs, 1)}，σ_proc = ${fmt(sigProc, 2)}）：` +
    (curH.occluded
     ? `当前处于完全遮挡区（无检测观测，K_t = 0），滤波器依靠速度记忆 (vₓ=${fmt(curH.vx, 2)}, vᵧ=${fmt(curH.vy, 2)}) 惯性滑行，不确定度升至 ${fmt(curH.stdPos, 2)}；`
     : `当前卡尔曼增益 K_t = ${fmt(curH.gainPos, 2)}，位置标准差收敛至 ${fmt(curH.stdPos, 2)}；`) +
    `全序列观测均方位置误差 ${fmt(meanObsErr, 2)} → 滤波后误差降至 ${fmt(meanAllEstErr, 2)}。`;
   root.dataset.ready = 'true';
  }

  function stopPlay() {
   if (playTimer) { clearInterval(playTimer); playTimer = 0; }
   g(root, 'ko-play').textContent = '▶ 逐帧播放遮挡滑行';
  }

  g(root, 'ko-play').addEventListener('click', () => {
   if (playTimer) { stopPlay(); return; }
   g(root, 'ko-t').value = 2;
   ranges(root);
   render();
   g(root, 'ko-play').textContent = '⏸ 暂停播放';
   playTimer = setInterval(() => {
    const nxt = num(root, 'ko-t') + 1;
    g(root, 'ko-t').value = Math.min(T_STEPS, nxt);
    ranges(root);
    render();
    if (nxt >= T_STEPS) stopPlay();
   }, 220);
  });

  g(root, 'ko-seed').addEventListener('click', () => {
   noiseSeed += 101;
   sampleUnitNoise(noiseSeed);
   render();
  });

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 10. 14.1 梯度域泊松无缝图像融合实时对比实验
 // =========================================================================
 initializers['poisson-cloning-lab'] = async section => {
  const W = 280, H = 200;
  const PW = 68, PH = 68, R = 27;
  const CX = 34, CY = 34;

  // 预生成具有明显冷暖明暗分区的目标场景 f*(x,y)（暖金晚霞 -> 深蓝夜空 -> 琥珀湖面倒影 + 远山剪影）
  const dstRgb = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) {
   const ny = y / (H - 1);
   for (let x = 0; x < W; x++) {
    const nx = x / (W - 1);
    const idx = (y * W + x) * 3;
    const ridgeY = 0.60 - 0.07 * Math.sin(nx * 7.2) - 0.04 * Math.cos(nx * 15.0);
    if (ny < ridgeY) {
     // 天空：左侧暖橙金色晚霞，右侧深靛蓝暮色
     const tSky = ny / 0.60;
     const sunGlow = Math.exp(-((nx - 0.24) ** 2 * 5.2 + (ny - 0.34) ** 2 * 10.0));
     const r = (1 - nx) * (0.86 + 0.12 * tSky) + nx * (0.16 + 0.18 * tSky) + 0.22 * sunGlow;
     const g0 = (1 - nx) * (0.50 + 0.14 * tSky) + nx * (0.20 + 0.16 * tSky) + 0.16 * sunGlow;
     const b = (1 - nx) * (0.26 + 0.06 * tSky) + nx * (0.48 + 0.14 * tSky) + 0.05 * sunGlow;
     dstRgb[idx] = C.clamp(r, 0, 1) * 255;
     dstRgb[idx + 1] = C.clamp(g0, 0, 1) * 255;
     dstRgb[idx + 2] = C.clamp(b, 0, 1) * 255;
    } else if (ny < ridgeY + 0.045) {
     // 远山深色剪影
     dstRgb[idx] = 36; dstRgb[idx + 1] = 34; dstRgb[idx + 2] = 44;
    } else {
     // 下方湖面波纹倒影
     const tLake = (ny - 0.64) / 0.36;
     const ripple = 0.035 * Math.sin(y * 1.35 + x * 0.18);
     const r = ((1 - nx) * 0.74 + nx * 0.18) * (0.92 - 0.25 * tLake) + ripple;
     const g0 = ((1 - nx) * 0.44 + nx * 0.22) * (0.90 - 0.25 * tLake) + ripple;
     const b = ((1 - nx) * 0.25 + nx * 0.44) * (0.92 - 0.20 * tLake) + ripple;
     dstRgb[idx] = C.clamp(r, 0, 1) * 255;
     dstRgb[idx + 1] = C.clamp(g0, 0, 1) * 255;
     dstRgb[idx + 2] = C.clamp(b, 0, 1) * 255;
    }
   }
  }

  // 预生成冷银蓝色底上的高精细月球环形山纹理源贴片 g(x,y)
  const srcRgb = new Float32Array(PW * PH * 3);
  const mask = new Uint8Array(PW * PH);
  const featherW = new Float32Array(PW * PH);
  const craters = [
   {x: 24, y: 24, r: 9.5, d: 36},
   {x: 44, y: 28, r: 7.2, d: 32},
   {x: 33, y: 44, r: 10.5, d: 40},
   {x: 21, y: 42, r: 4.8, d: 24},
   {x: 47, y: 45, r: 5.2, d: 26}
  ];
  for (let y = 0; y < PH; y++) {
   for (let x = 0; x < PW; x++) {
    const p = y * PW + x;
    const dist = Math.hypot(x - CX, y - CY);
    if (dist <= R) {
     mask[p] = 1;
     featherW[p] = C.clamp((R - dist) / 10.0, 0, 1);
    }
    // 基础微起伏与环形山立体凹凸阴影（左上受光、右下背光，产生鲜明梯度场）
    let relief = 8 * Math.sin(x * 0.22) * Math.cos(y * 0.20) + 4 * Math.cos((x + y) * 0.45);
    for (const cr of craters) {
     const dx = x - cr.x, dy = y - cr.y;
     const rd = Math.hypot(dx, dy);
     if (rd < cr.r * 1.35) {
      const rim = Math.exp(-((rd - cr.r * 0.85) ** 2) / 3.2);
      const dirShade = (dx * 0.72 + dy * 0.68) / (cr.r + 1e-3);
      const bowl = rd < cr.r * 0.82 ? -0.35 * (1 - (rd / (cr.r * 0.82)) ** 2) : 0;
      relief += cr.d * (dirShade * rim + bowl);
     }
    }
    srcRgb[p * 3] = C.clamp(158 + relief * 0.92, 12, 250);
    srcRgb[p * 3 + 1] = C.clamp(184 + relief * 0.96, 15, 252);
    srcRgb[p * 3 + 2] = C.clamp(224 + relief * 1.00, 25, 255);
   }
  }

  // 预索引掩膜内部像素及其 4-邻域离散拉普拉斯 Δg，实现 2ms 级 SOR 实时泊松求解
  const intX = [], intY = [];
  const idxMap = new Int32Array(PW * PH).fill(-1);
  for (let y = 1; y < PH - 1; y++) {
   for (let x = 1; x < PW - 1; x++) {
    const p = y * PW + x;
    if (mask[p]) {
     idxMap[p] = intX.length;
     intX.push(x); intY.push(y);
    }
   }
  }
  const N = intX.length;
  const nbIdx = new Int32Array(N * 4);
  const lapSrc = new Float32Array(N * 3);
  const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  for (let k = 0; k < N; k++) {
   const x = intX[k], y = intY[k], p = y * PW + x;
   for (let d = 0; d < 4; d++) {
    const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
    const q = ny * PW + nx;
    nbIdx[k * 4 + d] = idxMap[q];
    lapSrc[k * 3] += srcRgb[p * 3] - srcRgb[q * 3];
    lapSrc[k * 3 + 1] += srcRgb[p * 3 + 1] - srcRgb[q * 3 + 1];
    lapSrc[k * 3 + 2] += srcRgb[p * 3 + 2] - srcRgb[q * 3 + 2];
   }
  }

  let offX = 42, offY = 18; // 默认置于左上方暖金晚霞区（直接粘贴时冷蓝贴片与暖金天空对比极强烈）
  let dragging = false;
  const solBuf = new Float32Array(N * 3);
  const rhsBuf = new Float32Array(N * 3);

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:flex-end">` +
   select('pc-mode', '区域合成方法', [
    ['direct', '① 直接像素硬粘贴（保留源贴图绝对 RGB，边界色差明显）'],
    ['feather', '② 边界线性羽化过渡（边缘柔化但中心仍残留异色光晕）'],
    ['poisson', '③ 泊松梯度域无缝融合（求解 Δf = ∇·v，锁定背景边界）']
   ], 'direct') +
   `</div>` +
   `<div class="image-pair">` +
   figure('pc-src', '① 冷色调源贴片 g 与引导梯度幅值 |∇g|', '左半为带冷蓝底色的环形山源贴片，右半为泊松方程真正提取并保留的内部明暗起伏梯度场。') +
   figure('pc-dst', '② 目标场景合成结果（在图中拖动贴片位置）', '将贴片在左上暖金晚霞、右上深蓝夜空与下方湖面之间拖动，切换三种方法对比接缝变化。') +
   `</div>` +
   `<div class="result-strip" id="pc-info" aria-live="polite"></div>`
  );

  const srcCv = g(root, 'pc-src');
  const dstCv = g(root, 'pc-dst');
  srcCv.width = W; srcCv.height = H;
  dstCv.width = W; dstCv.height = H;
  dstCv.style.cursor = 'grab';

  // 绘制左侧静态源贴片与梯度场对照面板
  {
   const sc = srcCv.getContext('2d');
   sc.fillStyle = '#f8fafc';
   sc.fillRect(0, 0, W, H);
   const imgPatch = sc.createImageData(PW, PH);
   const imgGrad = sc.createImageData(PW, PH);
   for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
     const p = y * PW + x;
     imgPatch.data[p * 4] = C.byte(srcRgb[p * 3]);
     imgPatch.data[p * 4 + 1] = C.byte(srcRgb[p * 3 + 1]);
     imgPatch.data[p * 4 + 2] = C.byte(srcRgb[p * 3 + 2]);
     imgPatch.data[p * 4 + 3] = 255;

     const xm = Math.max(0, x - 1), xp = Math.min(PW - 1, x + 1);
     const ym = Math.max(0, y - 1), yp = Math.min(PH - 1, y + 1);
     const gx = (srcRgb[(y * PW + xp) * 3] - srcRgb[(y * PW + xm) * 3]) * 0.5;
     const gy = (srcRgb[(yp * PW + x) * 3] - srcRgb[(ym * PW + x) * 3]) * 0.5;
     const gm = C.clamp(Math.hypot(gx, gy) * 9.5, 0, 255);
     // Viridis-like perceptual ramp
     const t = gm / 255;
     imgGrad.data[p * 4] = C.byte(68 + 185 * (t ** 1.3));
     imgGrad.data[p * 4 + 1] = C.byte(1 + 215 * t);
     imgGrad.data[p * 4 + 2] = C.byte(84 + 120 * Math.sin(t * Math.PI * 0.85));
     imgGrad.data[p * 4 + 3] = 255;
    }
   }
   // 放大 1.5 倍绘制在左侧面板左右两侧
   const tmp = document.createElement('canvas');
   tmp.width = PW; tmp.height = PH;
   const tc = tmp.getContext('2d');
   tc.putImageData(imgPatch, 0, 0);
   sc.drawImage(tmp, 22, 36, 102, 102);
   tc.putImageData(imgGrad, 0, 0);
   sc.drawImage(tmp, 156, 36, 102, 102);

   sc.setLineDash([4, 3]);
   sc.lineWidth = 1.8;
   sc.strokeStyle = '#e11d48';
   sc.beginPath(); sc.arc(22 + 51, 36 + 51, R * 1.5, 0, Math.PI * 2); sc.stroke();
   sc.strokeStyle = '#facc15';
   sc.beginPath(); sc.arc(156 + 51, 36 + 51, R * 1.5, 0, Math.PI * 2); sc.stroke();
   sc.setLineDash([]);

   sc.fillStyle = '#1e293b';
   sc.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
   sc.textAlign = 'center';
   sc.fillText('源贴片 g(x, y)', 73, 158);
   sc.fillText('引导梯度幅值 |∇g|', 207, 158);
   sc.fillStyle = '#64748b';
   sc.font = '10px Segoe UI, Microsoft YaHei, sans-serif';
   sc.fillText('冷银蓝底色 + 环形山凹凸', 73, 175);
   sc.fillText('平坦区接近 0，仅环形山边缘显著', 207, 175);
  }

  function render() {
   const mode = value(root, 'pc-mode');
   const dc = dstCv.getContext('2d');
   const outImg = dc.createImageData(W, H);
   for (let i = 0, tot = W * H; i < tot; i++) {
    outImg.data[i * 4] = C.byte(dstRgb[i * 3]);
    outImg.data[i * 4 + 1] = C.byte(dstRgb[i * 3 + 1]);
    outImg.data[i * 4 + 2] = C.byte(dstRgb[i * 3 + 2]);
    outImg.data[i * 4 + 3] = 255;
   }

   let seamJump = 0, seamCnt = 0;

   if (mode === 'direct' || mode === 'feather') {
    for (let k = 0; k < N; k++) {
     const x = intX[k], y = intY[k], p = y * PW + x;
     const tx = offX + x, ty = offY + y;
     const dIdx = (ty * W + tx) * 3;
     const alpha = mode === 'direct' ? 1.0 : featherW[p];
     for (let c = 0; c < 3; c++) {
      const val = alpha * srcRgb[p * 3 + c] + (1 - alpha) * dstRgb[dIdx + c];
      outImg.data[(ty * W + tx) * 4 + c] = C.byte(val);
     }
    }
   } else {
    // 组装边界狄利克雷条件并用超松弛迭代（SOR, ω = 1.76）实时求解 4*f_p - sum f_q = b_p
    for (let k = 0; k < N; k++) {
     const x = intX[k], y = intY[k];
     const tx = offX + x, ty = offY + y;
     const baseD = (ty * W + tx) * 3;
     // 以目标背景加上源局部零均值起伏作为热启动初值，加速收敛
     solBuf[k * 3] = dstRgb[baseD];
     solBuf[k * 3 + 1] = dstRgb[baseD + 1];
     solBuf[k * 3 + 2] = dstRgb[baseD + 2];
     rhsBuf[k * 3] = lapSrc[k * 3];
     rhsBuf[k * 3 + 1] = lapSrc[k * 3 + 1];
     rhsBuf[k * 3 + 2] = lapSrc[k * 3 + 2];
     for (let d = 0; d < 4; d++) {
      if (nbIdx[k * 4 + d] < 0) {
       const bIdx = ((ty + DIRS[d][1]) * W + (tx + DIRS[d][0])) * 3;
       rhsBuf[k * 3] += dstRgb[bIdx];
       rhsBuf[k * 3 + 1] += dstRgb[bIdx + 1];
       rhsBuf[k * 3 + 2] += dstRgb[bIdx + 2];
      }
     }
    }
    const omega = 1.76;
    for (let iter = 0; iter < 160; iter++) {
     for (let k = 0; k < N; k++) {
      const n0 = nbIdx[k * 4], n1 = nbIdx[k * 4 + 1], n2 = nbIdx[k * 4 + 2], n3 = nbIdx[k * 4 + 3];
      let sr = rhsBuf[k * 3], sg = rhsBuf[k * 3 + 1], sb = rhsBuf[k * 3 + 2];
      if (n0 >= 0) { sr += solBuf[n0 * 3]; sg += solBuf[n0 * 3 + 1]; sb += solBuf[n0 * 3 + 2]; }
      if (n1 >= 0) { sr += solBuf[n1 * 3]; sg += solBuf[n1 * 3 + 1]; sb += solBuf[n1 * 3 + 2]; }
      if (n2 >= 0) { sr += solBuf[n2 * 3]; sg += solBuf[n2 * 3 + 1]; sb += solBuf[n2 * 3 + 2]; }
      if (n3 >= 0) { sr += solBuf[n3 * 3]; sg += solBuf[n3 * 3 + 1]; sb += solBuf[n3 * 3 + 2]; }
      solBuf[k * 3] += omega * (0.25 * sr - solBuf[k * 3]);
      solBuf[k * 3 + 1] += omega * (0.25 * sg - solBuf[k * 3 + 1]);
      solBuf[k * 3 + 2] += omega * (0.25 * sb - solBuf[k * 3 + 2]);
     }
    }
    for (let k = 0; k < N; k++) {
     const tx = offX + intX[k], ty = offY + intY[k];
     const o4 = (ty * W + tx) * 4;
     outImg.data[o4] = C.byte(solBuf[k * 3]);
     outImg.data[o4 + 1] = C.byte(solBuf[k * 3 + 1]);
     outImg.data[o4 + 2] = C.byte(solBuf[k * 3 + 2]);
    }
   }

   // 统计边界 ∂Ω 内外相邻像素的平均 RGB 跳变幅值
   for (let k = 0; k < N; k++) {
    const tx = offX + intX[k], ty = offY + intY[k];
    const o4 = (ty * W + tx) * 4;
    for (let d = 0; d < 4; d++) {
     if (nbIdx[k * 4 + d] < 0) {
      const b4 = ((ty + DIRS[d][1]) * W + (tx + DIRS[d][0])) * 4;
      const diff = Math.hypot(
       outImg.data[o4] - outImg.data[b4],
       outImg.data[o4 + 1] - outImg.data[b4 + 1],
       outImg.data[o4 + 2] - outImg.data[b4 + 2]
      );
      seamJump += diff;
      seamCnt++;
     }
    }
   }
   const avgSeam = seamJump / Math.max(1, seamCnt);

   dc.putImageData(outImg, 0, 0);
   // 仅在鼠标拖拽时画极淡的定位辅助虚线框，松手后完全展示纯净融合图像（仅标小十字拖柄提示）
   if (dragging) {
    dc.strokeStyle = 'rgba(255,255,255,0.65)';
    dc.lineWidth = 1.2;
    dc.setLineDash([3, 3]);
    dc.beginPath(); dc.arc(offX + CX, offY + CY, R + 1, 0, Math.PI * 2); dc.stroke();
    dc.setLineDash([]);
   }

   const modeDesc = mode === 'direct'
    ? '直接拷贝源贴图绝对 RGB 值，冷蓝圆盘与目标背景在边界 ∂Ω 处产生剧烈色差阶跃'
    : (mode === 'feather'
     ? '边界 10 px 线性混合虽削弱了硬边，但贴片中心仍残留与周围色调脱节的冷蓝团块'
     : '求解离散泊松方程 4f_p − ∑f_q = ∑(g_p − g_q)，边界严格衔接背景且内部环形山起伏完整保留');
   g(root, 'pc-info').textContent =
    `贴片中心坐标 (${offX + CX}, ${offY + CY}) ｜ 边界 ∂Ω 内外平均色彩跳变 ΔRGB = ${fmt(avgSeam, 1)}：${modeDesc}。`;
   root.dataset.ready = 'true';
  }

  function movePatch(ev) {
   const [mx, my] = canvasCoord(dstCv, ev);
   offX = Math.round(C.clamp(mx - CX, 4, W - PW - 4));
   offY = Math.round(C.clamp(my - CY, 4, H - PH - 4));
   render();
  }

  dstCv.addEventListener('pointerdown', ev => {
   dragging = true;
   dstCv.style.cursor = 'grabbing';
   dstCv.setPointerCapture(ev.pointerId);
   movePatch(ev);
  });
  dstCv.addEventListener('pointermove', ev => {
   if (!dragging) return;
   movePatch(ev);
  });
  const endDrag = () => {
   if (!dragging) return;
   dragging = false;
   dstCv.style.cursor = 'grab';
   render();
  };
  dstCv.addEventListener('pointerup', endDrag);
  dstCv.addEventListener('pointercancel', endDrag);

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 11. 14.1 三维曲面三角网格近似、重心坐标插值与 Z-Buffer 消隐实验
 // =========================================================================
 initializers['triangle-raster-lab'] = async section => {
  const W = 320, H = 240;
  const GX = 20, GY = 15, CELL = 14;
  const PAD_X = Math.floor((W - GX * CELL) / 2);
  const PAD_Y = 20;

  let az = -0.72, el = 0.48;
  let dragging3D = false, sx = 0, sy = 0, saz = 0, sel = 0;
  let hoverCol = 9, hoverRow = 7;

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:flex-end">` +
   range('tr-n', '左图：三角网格细分密度 N', 3, 16, 1, 5) +
   range('tr-z1', '右图：青色三角面右顶点深度 Z₁', 2.0, 8.0, 0.2, 6.8) +
   `</div>` +
   `<div class="image-pair">` +
   figure('tr-mesh', '① 三维曲面的平面三角形网格（Triangle Mesh）逼近', '每个子方格剖分为 2 个严格共面的平面三角形；增大 N 观察多面体折面如何收敛至光滑高斯曲面。') +
   figure('tr-zbuf', '② 屏幕栅格光栅化、重心插值与 Z-Buffer 穿插消隐', '橙色三角面位于深度 Z=5.0；调节青色面右端深度 Z₁ 观察两面相互穿插消隐，移动鼠标读取像素 (α,β,γ) 与 Z_buf。') +
   `</div>` +
   `<div class="result-strip" id="tr-info" aria-live="polite"></div>`
  );

  const meshCv = g(root, 'tr-mesh');
  const zbufCv = g(root, 'tr-zbuf');
  meshCv.width = W; meshCv.height = H;
  zbufCv.width = W; zbufCv.height = H;
  meshCv.style.cursor = 'grab';
  zbufCv.style.cursor = 'crosshair';

  function trueSurfZ(x, y) {
   return 1.05 * Math.exp(-1.35 * (x * x + y * y));
  }

  function proj3D(x, y, z) {
   const ca = Math.cos(az), sa = Math.sin(az);
   const ce = Math.cos(el), se = Math.sin(el);
   const xr = x * ca - y * sa;
   const yr = x * sa + y * ca;
   const sx2 = W * 0.5 + xr * 86;
   const sy2 = H * 0.68 - ((z - 0.35) * ce - yr * se) * 92;
   const depth = yr * ce + (z - 0.35) * se;
   return [sx2, sy2, depth];
  }

  function render() {
   const N = Math.round(num(root, 'tr-n'));
   const z1Right = num(root, 'tr-z1');

   // ---------------- 1. 绘制左侧三维曲面三角网格近似 ----------------
   const mc = meshCv.getContext('2d');
   mc.fillStyle = '#fbfcfa';
   mc.fillRect(0, 0, W, H);

   // 构造 N×N 网格顶点 -> 2*N^2 个平面三角形，并统计中心点最大几何逼近误差
   const verts = [];
   for (let j = 0; j <= N; j++) {
    const y = -1 + (2 * j) / N;
    const row = [];
    for (let i = 0; i <= N; i++) {
     const x = -1 + (2 * i) / N;
     const z = trueSurfZ(x, y);
     row.push({x, y, z, p: proj3D(x, y, z)});
    }
    verts.push(row);
   }

   const tris = [];
   let maxApproxErr = 0;
   const light = [0.45, -0.52, 0.72];
   for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
     const v00 = verts[j][i], v10 = verts[j][i + 1];
     const v01 = verts[j + 1][i], v11 = verts[j + 1][i + 1];
     for (const [A0, B0, C0] of [[v00, v10, v11], [v00, v11, v01]]) {
      const ux = B0.x - A0.x, uy = B0.y - A0.y, uz = B0.z - A0.z;
      const vx = C0.x - A0.x, vy = C0.y - A0.y, vz = C0.z - A0.z;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) + 1e-9;
      nx /= nl; ny /= nl; nz /= nl;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const ndotl = C.clamp(nx * light[0] + ny * light[1] + nz * light[2], 0.15, 1.0);
      const cx = (A0.x + B0.x + C0.x) / 3, cy = (A0.y + B0.y + C0.y) / 3, cz = (A0.z + B0.z + C0.z) / 3;
      maxApproxErr = Math.max(maxApproxErr, Math.abs(trueSurfZ(cx, cy) - cz));
      const dAvg = (A0.p[2] + B0.p[2] + C0.p[2]) / 3;
      tris.push({A0, B0, C0, ndotl, cz, dAvg});
     }
    }
   }
   tris.sort((a, b) => a.dAvg - b.dAvg);

   // 先画真曲面浅灰精细参考底网
   mc.strokeStyle = 'rgba(148, 163, 184, 0.35)';
   mc.lineWidth = 0.8;
   for (let k = -4; k <= 4; k += 2) {
    const cVal = k / 4;
    mc.beginPath();
    for (let s = 0; s <= 40; s++) {
     const t = -1 + (2 * s) / 40;
     const [px, py] = proj3D(t, cVal, trueSurfZ(t, cVal));
     if (s === 0) mc.moveTo(px, py); else mc.lineTo(px, py);
    }
    mc.stroke();
   }

   for (const tr of tris) {
    const hRatio = C.clamp(tr.cz / 1.05, 0, 1);
    const r = Math.round((36 + 120 * hRatio) * (0.42 + 0.65 * tr.ndotl));
    const gCol = Math.round((125 + 95 * hRatio) * (0.42 + 0.65 * tr.ndotl));
    const b = Math.round((155 + 50 * (1 - hRatio)) * (0.42 + 0.65 * tr.ndotl));
    mc.fillStyle = `rgb(${C.byte(r)},${C.byte(gCol)},${C.byte(b)})`;
    mc.strokeStyle = N <= 10 ? 'rgba(15,23,42,0.72)' : 'rgba(15,23,42,0.38)';
    mc.lineWidth = N <= 8 ? 1.1 : 0.6;
    mc.beginPath();
    mc.moveTo(tr.A0.p[0], tr.A0.p[1]);
    mc.lineTo(tr.B0.p[0], tr.B0.p[1]);
    mc.lineTo(tr.C0.p[0], tr.C0.p[1]);
    mc.closePath();
    mc.fill();
    mc.stroke();
   }

   mc.fillStyle = '#1e293b';
   mc.font = 'bold 10.5px Segoe UI, Microsoft YaHei, sans-serif';
   mc.fillText(`三角面总数：2 × ${N}² = ${2 * N * N} 个 ｜ 最大曲面逼近误差 Δz = ${fmt(maxApproxErr, 4)}`, 12, 18);

   // ---------------- 2. 绘制右侧屏幕像素栅格重心插值与 Z-Buffer ----------------
   const zc = zbufCv.getContext('2d');
   zc.fillStyle = '#fbfcfa';
   zc.fillRect(0, 0, W, H);

   // 两个在二维屏幕栅格 (20×15) 上的三角形：
   // 三角形 A（青蓝三原色插值斜穿面）：V0(2.1, 3.2, Z=2.6), V1(18.1, 4.1, Z=z1Right), V2(9.2, 13.4, Z=3.4)
   // 三角形 B（暖橙背景基准面，恒位于深度 Z=5.0）：U0(4.2, 12.6, Z=5.0), U1(16.8, 11.8, Z=5.0), U2(11.6, 1.8, Z=5.0)
   const triA = {
    name: '青彩三角面 A',
    v: [[2.1, 3.2], [18.1, 4.1], [9.2, 13.4]],
    z: [2.6, z1Right, 3.4],
    col: [[32, 196, 178], [59, 130, 246], [16, 145, 118]]
   };
   const triB = {
    name: '橙色三角面 B',
    v: [[4.2, 12.6], [16.8, 11.8], [11.6, 1.8]],
    z: [5.0, 5.0, 5.0],
    col: [[234, 118, 45], [245, 158, 66], [194, 82, 28]]
   };

   function barycentric(v, px, py) {
    const [A0, B0, C0] = v;
    const den = (B0[1] - C0[1]) * (A0[0] - C0[0]) + (C0[0] - B0[0]) * (A0[1] - C0[1]);
    const w0 = ((B0[1] - C0[1]) * (px - C0[0]) + (C0[0] - B0[0]) * (py - C0[1])) / den;
    const w1 = ((C0[1] - A0[1]) * (px - C0[0]) + (A0[0] - C0[0]) * (py - C0[1])) / den;
    const w2 = 1 - w0 - w1;
    return [w0, w1, w2];
   }

   let hoverReport = `悬停像素 (${hoverCol}, ${hoverRow})：位于两三角形外部（Z_buf = +∞，保留背景色）`;

   for (let r = 0; r < GY; r++) {
    for (let c = 0; c < GX; c++) {
     const px = c + 0.5, py = r + 0.5;
     let zBuf = Infinity;
     let rgb = [243, 246, 249];
     let winInfo = null;

     for (const tr of [triB, triA]) {
      const [a, b, g2] = barycentric(tr.v, px, py);
      if (a >= -1e-6 && b >= -1e-6 && g2 >= -1e-6) {
       // 透视精确逆深度插值 1/Z = a/Z0 + b/Z1 + g/Z2
       const invZ = a / tr.z[0] + b / tr.z[1] + g2 / tr.z[2];
       const zVal = 1 / invZ;
       if (zVal < zBuf) {
        zBuf = zVal;
        rgb = [
         Math.round(a * tr.col[0][0] + b * tr.col[1][0] + g2 * tr.col[2][0]),
         Math.round(a * tr.col[0][1] + b * tr.col[1][1] + g2 * tr.col[2][1]),
         Math.round(a * tr.col[0][2] + b * tr.col[1][2] + g2 * tr.col[2][2])
        ];
        winInfo = {name: tr.name, a, b, g2, zVal};
       }
      }
     }

     const sx0 = PAD_X + c * CELL, sy0 = PAD_Y + r * CELL;
     zc.fillStyle = `rgb(${C.byte(rgb[0])},${C.byte(rgb[1])},${C.byte(rgb[2])})`;
     zc.fillRect(sx0, sy0, CELL, CELL);
     zc.strokeStyle = '#cbd5e1';
     zc.lineWidth = 0.7;
     zc.strokeRect(sx0, sy0, CELL, CELL);

     if (c === hoverCol && r === hoverRow) {
      const [aA, bA, gA] = barycentric(triA.v, px, py);
      if (winInfo) {
       hoverReport =
        `像素 (${c}, ${r})：由【${winInfo.name}】赢得 Z-Buffer（当前最小深度 Z_buf = ${fmt(winInfo.zVal, 2)} m）；` +
        `该点对青彩面 A 的重心坐标 (α, β, γ) = (${fmt(aA, 2)}, ${fmt(bA, 2)}, ${fmt(gA, 2)})` +
        (aA >= 0 && bA >= 0 && gA >= 0 ? '（三项均 ≥ 0，属面 A 内点）' : '（含负分量，位于面 A 外部）') + '。';
      } else {
       hoverReport =
        `像素 (${c}, ${r})：Z_buf = +∞（背景）；对青彩面 A 的重心坐标 (α, β, γ) = (${fmt(aA, 2)}, ${fmt(bA, 2)}, ${fmt(gA, 2)})（含负值，在三角形外）。`;
      }
     }
    }
   }

   // 叠加连续几何三角形边界框与顶点深度标注
   function drawTriOutline(tr, strokeCol, dash) {
    zc.save();
    zc.strokeStyle = strokeCol;
    zc.lineWidth = 1.8;
    zc.setLineDash(dash);
    zc.beginPath();
    tr.v.forEach(([vx, vy], idx) => {
     const x = PAD_X + vx * CELL, y = PAD_Y + vy * CELL;
     if (idx === 0) zc.moveTo(x, y); else zc.lineTo(x, y);
    });
    zc.closePath();
    zc.stroke();
    zc.restore();
    tr.v.forEach(([vx, vy], idx) => {
     const x = PAD_X + vx * CELL, y = PAD_Y + vy * CELL;
     zc.fillStyle = strokeCol;
     zc.beginPath(); zc.arc(x, y, 3.3, 0, Math.PI * 2); zc.fill();
     zc.font = 'bold 9.5px Segoe UI, Microsoft YaHei, sans-serif';
     zc.fillText(`Z=${fmt(tr.z[idx], 1)}`, x - 14, vy < 6 ? y - 6 : y + 12);
    });
   }
   drawTriOutline(triB, '#9a3412', [4, 3]);
   drawTriOutline(triA, '#0f172a', []);

   // 高亮鼠标悬停像素格
   const hx = PAD_X + hoverCol * CELL, hy = PAD_Y + hoverRow * CELL;
   zc.strokeStyle = '#facc15';
   zc.lineWidth = 2.4;
   zc.strokeRect(hx + 0.5, hy + 0.5, CELL - 1, CELL - 1);

   g(root, 'tr-info').textContent = hoverReport;
   root.dataset.ready = 'true';
  }

  meshCv.addEventListener('pointerdown', ev => {
   dragging3D = true;
   sx = ev.clientX; sy = ev.clientY;
   saz = az; sel = el;
   meshCv.style.cursor = 'grabbing';
   meshCv.setPointerCapture(ev.pointerId);
  });
  meshCv.addEventListener('pointermove', ev => {
   if (!dragging3D) return;
   az = saz - (ev.clientX - sx) * 0.011;
   el = C.clamp(sel + (ev.clientY - sy) * 0.011, 0.12, 1.35);
   render();
  });
  const stop3D = () => { dragging3D = false; meshCv.style.cursor = 'grab'; };
  meshCv.addEventListener('pointerup', stop3D);
  meshCv.addEventListener('pointercancel', stop3D);

  function onHoverGrid(ev) {
   const [mx, my] = canvasCoord(zbufCv, ev);
   const col = Math.floor((mx - PAD_X) / CELL);
   const row = Math.floor((my - PAD_Y) / CELL);
   if (col >= 0 && col < GX && row >= 0 && row < GY) {
    if (col !== hoverCol || row !== hoverRow) {
     hoverCol = col; hoverRow = row;
     render();
    }
   }
  }
  zbufCv.addEventListener('pointermove', onHoverGrid);
  zbufCv.addEventListener('pointerdown', onHoverGrid);

  onControls(root, render);
  render();
 };
};
})();
