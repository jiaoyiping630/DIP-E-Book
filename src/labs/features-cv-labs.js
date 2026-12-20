/* 第 11-2 ~ 11-4 章新增交互实验：LBP/BRIEF 光照不变编码、GLCM 与 Gabor 实时纹理探针、HOG 单元格投票、特征匹配策略对比 */
'use strict';
(() => {
const C = BookCore;

function circularMin8(code) {
 let best = code & 255;
 for (let s = 1; s < 8; s++) {
  const rot = ((code << s) | (code >>> (8 - s))) & 255;
  if (rot < best) best = rot;
 }
 return best;
}

function toBin8(code) {
 return (code & 255).toString(2).padStart(8, '0');
}

function popcount32(x) {
 x = x - ((x >>> 1) & 0x55555555);
 x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
 return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24;
}

function boxBlur3(gray, w, h) {
 const out = new Float64Array(w * h);
 for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
   let s = 0, c = 0;
   for (let dy = -1; dy <= 1; dy++) {
    const yy = Math.min(h - 1, Math.max(0, y + dy));
    for (let dx = -1; dx <= 1; dx++) {
     const xx = Math.min(w - 1, Math.max(0, x + dx));
     s += gray[yy * w + xx];
     c++;
    }
   }
   out[y * w + x] = s / c;
  }
 }
 return out;
}

window.registerFeaturesCvLabs = function(A) {
 const {initializers, imageData, pixelClick, select, range, figure, mount, onControls, g, value, num, fmt, ranges} = A;

 // ==================== 11-2.2 LBP 与 BRIEF 二值对比编码实验 ====================
 initializers['lbp-brief-lab'] = async section => {
  const im = await imageData('building', 220);
  const root = mount(section,
   `<div class="controls">${
    range('lb-gamma', '非线性光照幂律 γ', 0.45, 2.20, 0.05, 1.00)
   }${
    select('lb-preset', '快捷定位部位', [
     ['corner', '屋檐锐利拐角'],
     ['edge', '立柱竖直边缘'],
     ['flat', '天空平坦背景']
    ], 'corner')
   }</div><div class="image-pair">${
    figure('lb-src', '建筑实拍图（点击任意像素观察邻域编码）', '拖动 γ 模拟曝光剧烈变化；橙框标示当前采样中心。')
   }${
    figure('lb-detail', '3×3 LBP 环状比较与 8 对点 BRIEF 位串对照', '上半部对比原图与调光后的 3×3 邻域 LBP；下半部展示同点 8 对 BRIEF 比较。')
   }</div><div class="result-strip" id="lb-info" aria-live="polite"></div>`
  );

  const srcCv = g(root, 'lb-src'), detCv = g(root, 'lb-detail');
  srcCv.classList.add('clickable');

  // Find nice default points on building
  let px = Math.round(im.w * 0.46), py = Math.round(im.h * 0.36);
  const presets = {
   corner: [Math.round(im.w * 0.46), Math.round(im.h * 0.36)],
   edge:   [Math.round(im.w * 0.54), Math.round(im.h * 0.62)],
   flat:   [Math.round(im.w * 0.16), Math.round(im.h * 0.16)]
  };

  // Clockwise 8 neighbors starting from top-left: (-1,-1),(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0)
  const ring = [[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
  const briefPairs = [[-6,-5,5,4],[-7,3,6,-4],[-3,-7,4,6],[6,-6,-5,5],[-7,-1,7,2],[-2,7,2,-6],[4,6,-5,-3],[-4,4,6,5]];

  const smoothOrig = boxBlur3(im.gray, im.w, im.h);

  function computeLBP(arr, x, y) {
   const gc = Math.round(arr[y * im.w + x]);
   let code = 0;
   const bits = [];
   for (let k = 0; k < 8; k++) {
    const nx = C.clamp(x + ring[k][0], 0, im.w - 1);
    const ny = C.clamp(y + ring[k][1], 0, im.h - 1);
    const gp = Math.round(arr[ny * im.w + nx]);
    const b = gp >= gc ? 1 : 0;
    bits.push(b);
    code = (code << 1) | b;
   }
   return {gc, code, rotMin: circularMin8(code), bits};
  }

  function computeBRIEF8(arr, x, y) {
   const bits = [];
   for (let k = 0; k < briefPairs.length; k++) {
    const [dx1, dy1, dx2, dy2] = briefPairs[k];
    const p1 = arr[C.clamp(y + dy1, 0, im.h - 1) * im.w + C.clamp(x + dx1, 0, im.w - 1)];
    const p2 = arr[C.clamp(y + dy2, 0, im.h - 1) * im.w + C.clamp(x + dx2, 0, im.w - 1)];
    bits.push(p1 < p2 ? 1 : 0);
   }
   return bits;
  }

  function update() {
   const gamma = num(root, 'lb-gamma');
   const mod = new Float64Array(im.w * im.h);
   for (let i = 0; i < mod.length; i++) {
    mod[i] = Math.round(255 * Math.pow(im.gray[i] / 255, gamma));
   }
   const smoothMod = boxBlur3(mod, im.w, im.h);

   // Paint left image
   srcCv.width = im.w; srcCv.height = im.h;
   const sc = srcCv.getContext('2d'), idata = sc.createImageData(im.w, im.h);
   for (let i = 0; i < mod.length; i++) {
    const v = C.byte(mod[i]);
    idata.data[i * 4] = idata.data[i * 4 + 1] = idata.data[i * 4 + 2] = v;
    idata.data[i * 4 + 3] = 255;
   }
   sc.putImageData(idata, 0, 0);
   sc.strokeStyle = '#ff7b47'; sc.lineWidth = 2;
   sc.strokeRect(px - 7, py - 7, 15, 15);

   const lbp0 = computeLBP(im.gray, px, py);
   const lbp1 = computeLBP(mod, px, py);
   const br0 = computeBRIEF8(smoothOrig, px, py);
   const br1 = computeBRIEF8(smoothMod, px, py);

   // Draw right detail canvas
   const W = 360, H = 260;
   detCv.width = W; detCv.height = H;
   const dc = detCv.getContext('2d');
   dc.fillStyle = '#fbfcfa'; dc.fillRect(0, 0, W, H);

   function draw3x3(arr, ox, oy, title, lbpObj) {
    dc.font = '600 11px Segoe UI, Microsoft YaHei, sans-serif';
    dc.fillStyle = '#1c3039';
    dc.fillText(title, ox, oy - 7);
    const cs = 38;
    const gc = Math.round(arr[py * im.w + px]);
    for (let dy = -1; dy <= 1; dy++) {
     for (let dx = -1; dx <= 1; dx++) {
      const gx0 = ox + (dx + 1) * cs, gy0 = oy + (dy + 1) * cs;
      const v = Math.round(arr[C.clamp(py + dy, 0, im.h - 1) * im.w + C.clamp(px + dx, 0, im.w - 1)]);
      const isCtr = (dx === 0 && dy === 0);
      dc.fillStyle = isCtr ? '#fff3cd' : (v >= gc ? '#dff3ef' : '#f2f5f3');
      dc.fillRect(gx0, gy0, cs - 2, cs - 2);
      dc.strokeStyle = isCtr ? '#c96432' : '#9bb5ac';
      dc.lineWidth = isCtr ? 1.8 : 1;
      dc.strokeRect(gx0, gy0, cs - 2, cs - 2);
      dc.fillStyle = '#1c3039';
      dc.font = (isCtr ? '700 ' : '500 ') + '11px Segoe UI, sans-serif';
      dc.textAlign = 'center';
      dc.fillText(String(v), gx0 + (cs - 2) / 2, gy0 + 16);
      if (!isCtr) {
       dc.font = '700 10px Segoe UI, sans-serif';
       dc.fillStyle = v >= gc ? '#176d67' : '#8c9994';
       dc.fillText(v >= gc ? 'bit=1' : 'bit=0', gx0 + (cs - 2) / 2, gy0 + 30);
      } else {
       dc.font = '600 9.5px Microsoft YaHei, sans-serif';
       dc.fillStyle = '#9c4c27';
       dc.fillText('中心', gx0 + (cs - 2) / 2, gy0 + 30);
      }
     }
    }
    dc.textAlign = 'left';
    dc.font = '600 10.5px Consolas, Microsoft YaHei, monospace';
    dc.fillStyle = '#176d67';
    dc.fillText(`LBP: ${toBin8(lbpObj.code)} (${lbpObj.code})`, ox, oy + 3 * cs + 13);
    dc.fillStyle = '#526660';
    dc.fillText(`旋转最小码: ${lbpObj.rotMin}`, ox, oy + 3 * cs + 28);
   }

   draw3x3(im.gray, 22, 24, '原图 (γ = 1.00)', lbp0);
   draw3x3(mod, 202, 24, `调光后 (γ = ${gamma.toFixed(2)})`, lbp1);

   // Bottom strip inside canvas: 8-bit BRIEF comparison
   dc.fillStyle = '#eef4f1';
   dc.fillRect(16, 182, 328, 66);
   dc.strokeStyle = '#cfe0d8';
   dc.strokeRect(16, 182, 328, 66);
   dc.font = '600 11px Segoe UI, Microsoft YaHei, sans-serif';
   dc.fillStyle = '#1c3039';
   dc.fillText('同中心 15×15 邻域的 8 对点 BRIEF 位串对照：', 26, 201);
   const hamBrief = br0.reduce((acc, b, idx) => acc + (b !== br1[idx] ? 1 : 0), 0);
   dc.font = '600 11.5px Consolas, monospace';
   dc.fillStyle = '#176d67';
   dc.fillText(`原图 BRIEF: ${br0.join('')}   |   调光后: ${br1.join('')}`, 26, 221);
   dc.font = '500 10.5px Microsoft YaHei, sans-serif';
   dc.fillStyle = hamBrief === 0 ? '#176d67' : '#9c4c27';
   dc.fillText(`BRIEF 汉明距离 = ${hamBrief} / 8 位（相对大小比较天然抵御单调光照变化）`, 26, 239);

   const hamLbp = popcount32(lbp0.code ^ lbp1.code);
   g(root, 'lb-info').innerHTML =
    `采样点 <code>(${px}, ${py})</code>：中心灰度由 <strong>${lbp0.gc}</strong> 变为 <strong>${lbp1.gc}</strong>，` +
    `LBP 编码 <code>${toBin8(lbp0.code)}</code> → <code>${toBin8(lbp1.code)}</code>（差异 <strong>${hamLbp}</strong> 位），` +
    `旋转不变最小码 <strong>${lbp0.rotMin}</strong> → <strong>${lbp1.rotMin}</strong>。`;
  }

  g(root, 'lb-preset').addEventListener('change', () => {
   const p = presets[value(root, 'lb-preset')];
   if (p) { px = p[0]; py = p[1]; update(); }
  });
  pixelClick(srcCv, im, (x, y) => {
   px = C.clamp(x, 8, im.w - 9);
   py = C.clamp(y, 8, im.h - 9);
   update();
  });
  onControls(root, update);
  ranges(root);
  update();
 };

 // ==================== 11-3.1 GLCM 共生矩阵与 Gabor 纹理探针实验 ====================
 initializers['glcm-gabor-lab'] = async section => {
  const bldg = await imageData('building', 240);
  const cat = await imageData('cat', 240);
  const S = 96;

  function cropPatch(src, x0, y0) {
   const out = new Float64Array(S * S);
   for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
     const sx = C.clamp(x0 + x, 0, src.w - 1);
     const sy = C.clamp(y0 + y, 0, src.h - 1);
     out[y * S + x] = src.gray[sy * src.w + sx];
    }
   }
   return out;
  }

  // Build 4 contrasting 96x96 patches (3 from real images + 1 crisp oriented stripe reference)
  const patches = {
   columns: cropPatch(bldg, Math.round(bldg.w * 0.34), Math.round(bldg.h * 0.44)),
   sky:     cropPatch(bldg, 6, 6),
   fur:     cropPatch(cat, Math.round(cat.w * 0.28), Math.round(cat.h * 0.30)),
   stripes: (() => {
    const a = new Float64Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
     const wave = Math.sin(2 * Math.PI * (x * 0.866 + y * 0.5) / 10.0);
     a[y * S + x] = C.clamp(Math.round(128 + 95 * wave + 12 * Math.sin(x * 0.7) * Math.cos(y * 0.7)), 0, 255);
    }
    return a;
   })()
  };

  const root = mount(section,
   `<div class="controls">${
    select('gg-patch', '测试纹理样本', [
     ['columns', '建筑立柱与横檐（实拍方向结构）'],
     ['fur', '猫咪毛发与胡须（实拍细密纹理）'],
     ['sky', '建筑上方天空（实拍平滑背景）'],
     ['stripes', '斜向周期条纹（30° 标准参照）']
    ], 'columns')
   }${
    select('gg-step', 'GLCM 位移 (Δx, Δy)', [
     ['1,0', '水平相邻 (1, 0)'],
     ['0,1', '垂直相邻 (0, 1)'],
     ['1,1', '对角相邻 (1, 1)'],
     ['4,0', '水平跨距 (4, 0)']
    ], '1,0')
   }${
    range('gg-theta', 'Gabor 条纹方向 θ (°)', 0, 165, 15, 0)
   }${
    range('gg-lambda', 'Gabor 波长 λ (像素)', 5, 18, 1, 9)
   }</div><div class="image-pair">${
    figure('gg-left', '输入纹理块（左）与二维 Gabor 滤波响应（右，右上角为核）', '转动 θ 与调节 λ，观察当 Gabor 核条纹走向与建筑立柱或横檐对齐时响应最亮。')
   }${
    figure('gg-right', '8 级量化归一化灰度共生矩阵 P(i, j)', '虚线为主对角线 i = j；颜色越深代表该灰度对 (i, j) 共现概率越高。')
   }</div><div class="result-strip" id="gg-info" aria-live="polite"></div>`
  );

  const leftCv = g(root, 'gg-left'), rightCv = g(root, 'gg-right');

  function update() {
   const patch = patches[value(root, 'gg-patch')] || patches.columns;
   const [dx, dy] = value(root, 'gg-step').split(',').map(Number);
   const thetaDeg = num(root, 'gg-theta');
   const lambda = num(root, 'gg-lambda');

   // 1. Compute 8x8 GLCM
   const L = 8;
   const P = new Float64Array(L * L);
   let totalPairs = 0;
   for (let y = 0; y < S; y++) {
    const ny = y + dy;
    if (ny < 0 || ny >= S) continue;
    for (let x = 0; x < S; x++) {
     const nx = x + dx;
     if (nx < 0 || nx >= S) continue;
     const gi = Math.min(L - 1, patch[y * S + x] >>> 5);
     const gj = Math.min(L - 1, patch[ny * S + nx] >>> 5);
     P[gi * L + gj] += 1;
     totalPairs++;
    }
   }
   if (totalPairs > 0) for (let i = 0; i < L * L; i++) P[i] /= totalPairs;

   let contrast = 0, homog = 0, asm = 0, entropy = 0;
   let muI = 0, muJ = 0;
   for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) {
    const p = P[i * L + j];
    if (p <= 0) continue;
    contrast += (i - j) * (i - j) * p;
    homog += p / (1 + (i - j) * (i - j));
    asm += p * p;
    entropy -= p * Math.log2(p);
    muI += i * p;
    muJ += j * p;
   }
   let varI = 0, varJ = 0, cov = 0;
   for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) {
    const p = P[i * L + j];
    varI += (i - muI) * (i - muI) * p;
    varJ += (j - muJ) * (j - muJ) * p;
    cov += (i - muI) * (j - muJ) * p;
   }
   const corr = (varI > 1e-9 && varJ > 1e-9) ? cov / Math.sqrt(varI * varJ) : 1.0;

   // 2. Compute 2D Gabor response (real & imag quadrature energy)
   const rad = thetaDeg * Math.PI / 180;
   const cosT = Math.cos(rad), sinT = Math.sin(rad);
   const sigma = 0.52 * lambda, R = Math.min(10, Math.ceil(2.2 * sigma));
   const kSide = 2 * R + 1;
   const kCos = new Float64Array(kSide * kSide), kSin = new Float64Array(kSide * kSide);
   let sumCos = 0, normL1 = 0;
   for (let ky = -R; ky <= R; ky++) {
    for (let kx = -R; kx <= R; kx++) {
     const xp = kx * cosT + ky * sinT;
     const yp = -kx * sinT + ky * cosT;
     const env = Math.exp(-(xp * xp + 0.5 * yp * yp) / (2 * sigma * sigma));
     const ph = 2 * Math.PI * xp / lambda;
     const idx = (ky + R) * kSide + (kx + R);
     kCos[idx] = env * Math.cos(ph);
     kSin[idx] = env * Math.sin(ph);
     sumCos += kCos[idx];
     normL1 += env;
    }
   }
   // Zero-DC correction on real kernel so flat sky gives 0 response!
   const meanCos = sumCos / (kSide * kSide);
   for (let i = 0; i < kCos.length; i++) {
    kCos[i] = (kCos[i] - meanCos) / (normL1 || 1);
    kSin[i] /= (normL1 || 1);
   }

   const mag = new Float64Array(S * S);
   let magSum = 0, magMax = 1e-6;
   for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
     let rc = 0, rs = 0;
     for (let ky = -R; ky <= R; ky++) {
      const yy = C.clamp(y + ky, 0, S - 1);
      const kOff = (ky + R) * kSide;
      for (let kx = -R; kx <= R; kx++) {
       const xx = C.clamp(x + kx, 0, S - 1);
       const v = patch[yy * S + xx] / 255;
       rc += v * kCos[kOff + (kx + R)];
       rs += v * kSin[kOff + (kx + R)];
      }
     }
     const m = Math.hypot(rc, rs);
     mag[y * S + x] = m;
     magSum += m;
     if (m > magMax) magMax = m;
    }
   }
   const gMean = magSum / (S * S);
   let gVar = 0;
   for (let i = 0; i < S * S; i++) gVar += (mag[i] - gMean) * (mag[i] - gMean);
   const gStd = Math.sqrt(gVar / (S * S));

   // Render Left canvas: 2x upscaled input patch (192x192) + 2x upscaled Gabor magnitude (192x192)
   const LW = 404, LH = 216;
   leftCv.width = LW; leftCv.height = LH;
   const lc = leftCv.getContext('2d');
   lc.fillStyle = '#fbfcfa'; lc.fillRect(0, 0, LW, LH);

   function blit96(vals, ox, oy, isHeat) {
    const tmp = lc.createImageData(S * 2, S * 2);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
     const v = vals[y * S + x];
     let r, gg, b;
     if (!isHeat) {
      r = gg = b = C.byte(v);
     } else {
      const t = Math.min(1, v / Math.max(0.08, magMax));
      r = C.byte(255 * Math.min(1, t * 1.55));
      gg = C.byte(255 * Math.pow(t, 1.55) * 0.88);
      b = C.byte(85 * (1 - t) + 220 * Math.pow(t, 3));
     }
     for (let dy2 = 0; dy2 < 2; dy2++) for (let dx2 = 0; dx2 < 2; dx2++) {
      const p = ((y * 2 + dy2) * (S * 2) + (x * 2 + dx2)) * 4;
      tmp.data[p] = r; tmp.data[p + 1] = gg; tmp.data[p + 2] = b; tmp.data[p + 3] = 255;
     }
    }
    lc.putImageData(tmp, ox, oy);
    lc.strokeStyle = '#c5d2cc'; lc.strokeRect(ox, oy, S * 2, S * 2);
   }
   blit96(patch, 6, 18, false);
   blit96(mag, 206, 18, true);

   // Draw Gabor real kernel mini-inset at top-right of Gabor response
   const kScale = Math.max(2, Math.floor(46 / kSide));
   const kw = kSide * kScale, kx0 = 206 + S * 2 - kw - 4, ky0 = 22;
   let kPeak = 1e-8;
   for (let i = 0; i < kCos.length; i++) kPeak = Math.max(kPeak, Math.abs(kCos[i]));
   for (let ky = 0; ky < kSide; ky++) for (let kx = 0; kx < kSide; kx++) {
    const u = kCos[ky * kSide + kx] / kPeak;
    const lum = C.byte(128 + 122 * u);
    lc.fillStyle = `rgb(${lum},${lum},${lum})`;
    lc.fillRect(kx0 + kx * kScale, ky0 + ky * kScale, kScale, kScale);
   }
   lc.strokeStyle = '#ffd166'; lc.lineWidth = 1.3; lc.strokeRect(kx0, ky0, kw, kw);
   lc.font = '600 10.5px Microsoft YaHei, sans-serif';
   lc.fillStyle = '#1c3039';
   lc.fillText('96×96 纹理样本', 6, 13);
   lc.fillText(`Gabor 能量响应 (θ=${thetaDeg}°, λ=${lambda})`, 206, 13);

   // Render Right canvas: 8x8 GLCM matrix
   const RW = 270, RH = 216;
   rightCv.width = RW; rightCv.height = RH;
   const rc2 = rightCv.getContext('2d');
   rc2.fillStyle = '#fbfcfa'; rc2.fillRect(0, 0, RW, RH);
   const cell = 22, gx0 = 52, gy0 = 24;
   let pMax = 0.02;
   for (let i = 0; i < L * L; i++) if (P[i] > pMax) pMax = P[i];

   for (let i = 0; i < L; i++) {
    rc2.font = '10px Segoe UI, sans-serif';
    rc2.fillStyle = '#4e615b';
    rc2.fillText(String(i), gx0 + i * cell + 7, gy0 - 5);
    rc2.fillText(String(i), gx0 - 14, gy0 + i * cell + 15);
    for (let j = 0; j < L; j++) {
     const p = P[i * L + j];
     const t = Math.sqrt(p / pMax);
     const r = Math.round(248 - 225 * t), gg = Math.round(251 - 142 * t), b = Math.round(249 - 146 * t);
     rc2.fillStyle = `rgb(${r},${gg},${b})`;
     rc2.fillRect(gx0 + j * cell, gy0 + i * cell, cell - 1, cell - 1);
     if (p >= 0.02) {
      rc2.font = '600 8.5px Segoe UI, sans-serif';
      rc2.fillStyle = t > 0.55 ? '#ffffff' : '#1c3039';
      rc2.textAlign = 'center';
      rc2.fillText((p * 100).toFixed(0) + '%', gx0 + j * cell + cell / 2, gy0 + i * cell + 14);
      rc2.textAlign = 'left';
     }
    }
   }
   rc2.strokeStyle = '#c96432'; rc2.setLineDash([3, 3]); rc2.lineWidth = 1.4;
   rc2.beginPath(); rc2.moveTo(gx0, gy0); rc2.lineTo(gx0 + L * cell, gy0 + L * cell); rc2.stroke();
   rc2.setLineDash([]);
   rc2.strokeStyle = '#9db3aa'; rc2.lineWidth = 1;
   rc2.strokeRect(gx0, gy0, L * cell, L * cell);
   rc2.font = '10px Microsoft YaHei, sans-serif'; rc2.fillStyle = '#5a6e67';
   rc2.fillText('列 j（落点量化灰度 0~7）', gx0 + 22, gy0 + L * cell + 14);

   g(root, 'gg-info').innerHTML =
    `<strong>GLCM 统计量</strong>（共 ${totalPairs} 对）：对比度 <code>Contrast=${fmt(contrast, 3)}</code>，` +
    `同质性 <code>Homogeneity=${fmt(homog, 3)}</code>，能量 <code>ASM=${fmt(asm, 3)}</code>，熵 <code>Entropy=${fmt(entropy, 2)}</code>，相关性 <code>Corr=${fmt(corr, 2)}</code>；` +
    `<strong>Gabor 全局池化特征</strong>：响应均值 <code>μ=${fmt(gMean, 3)}</code>，标准差 <code>σ=${fmt(gStd, 3)}</code>。`;
  }

  onControls(root, update);
  ranges(root);
  update();
 };

 // ==================== 11-3.2 HOG 单元格梯度方向投票实验 ====================
 initializers['hog-cell-lab'] = async section => {
  const bldg = await imageData('building', 200);
  const cat = await imageData('cat', 200);
  const S = 160, CELL = 8, NC = S / CELL; // 20 x 20 cells

  function centerCrop160(im) {
   const out = new Float64Array(S * S);
   const x0 = Math.max(0, Math.floor((im.w - S) / 2));
   const y0 = Math.max(0, Math.floor((im.h - S) / 2));
   for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    out[y * S + x] = im.gray[C.clamp(y0 + y, 0, im.h - 1) * im.w + C.clamp(x0 + x, 0, im.w - 1)];
   }
   return out;
  }
  const srcs = { building: centerCrop160(bldg), cat: centerCrop160(cat) };

  const root = mount(section,
   `<div class="controls">${
    select('hc-img', '测试图像 (160×160)', [
     ['building', '国会大厦圆顶与立柱（20×20 个 Cell）'],
     ['cat', '猫咪轮廓与胡须（20×20 个 Cell）']
    ], 'building')
   }${
    select('hc-overlay', '左图叠加显示', [
     ['both', '原图 + HOG 单元格朝向玫瑰图'],
     ['rose', '仅显示 HOG 朝向玫瑰图（纯黑底）']
    ], 'both')
   }</div><div class="image-pair">${
    figure('hc-map', '8×8 Cell 网格与 HOG 边缘方向玫瑰图（点击任意小格）', '青色方框为当前选中的 8×8 Cell，橙色大框为包含它的 2×2 Cells 归一化 Block。')
   }${
    figure('hc-detail', '选中 8×8 Cell 的像素梯度矢量与 9 柱无符号方向直方图', '每个像素按梯度幅值向 0°~180° 的 9 个方向柱（每柱 20°）插值投票。')
   }</div><div class="result-strip" id="hc-info" aria-live="polite"></div>`
  );

  const mapCv = g(root, 'hc-map'), detCv = g(root, 'hc-detail');
  mapCv.classList.add('clickable');
  let selCx = 9, selCy = 7;

  function update() {
   const img = srcs[value(root, 'hc-img')] || srcs.building;
   const mode = value(root, 'hc-overlay');

   // Compute [-1, 0, 1] gradients & 20x20x9 cell histograms
   const gxArr = new Float64Array(S * S), gyArr = new Float64Array(S * S);
   const hists = new Float64Array(NC * NC * 9);
   let maxBinAll = 1e-6;

   for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
     const gx = img[y * S + Math.min(S - 1, x + 1)] - img[y * S + Math.max(0, x - 1)];
     const gy = img[Math.min(S - 1, y + 1) * S + x] - img[Math.max(0, y - 1) * S + x];
     gxArr[y * S + x] = gx;
     gyArr[y * S + x] = gy;
     const mag = Math.hypot(gx, gy);
     let deg = (Math.atan2(gy, gx) * 180 / Math.PI) % 180;
     if (deg < 0) deg += 180;
     // Bilinear voting into 9 bins (bin centers 10, 30, ..., 170)
     const pos = deg / 20 - 0.5;
     const b0 = ((Math.floor(pos) % 9) + 9) % 9;
     const f = pos - Math.floor(pos);
     const b1 = (b0 + 1) % 9;
     const base = ((y >>> 3) * NC + (x >>> 3)) * 9;
     hists[base + b0] += mag * (1 - f);
     hists[base + b1] += mag * f;
    }
   }
   for (let i = 0; i < hists.length; i++) if (hists[i] > maxBinAll) maxBinAll = hists[i];

   // Paint left canvas (2x scale = 320x320)
   const SCALE = 2, MW = S * SCALE;
   mapCv.width = MW; mapCv.height = MW;
   const mc = mapCv.getContext('2d');
   if (mode === 'rose') {
    mc.fillStyle = '#121c21'; mc.fillRect(0, 0, MW, MW);
   } else {
    const idata = mc.createImageData(MW, MW);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
     const v = C.byte(img[y * S + x] * 0.58);
     for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const p = ((y * 2 + dy) * MW + (x * 2 + dx)) * 4;
      idata.data[p] = idata.data[p + 1] = idata.data[p + 2] = v; idata.data[p + 3] = 255;
     }
    }
    mc.putImageData(idata, 0, 0);
   }

   // Subtle cell grid
   mc.strokeStyle = 'rgba(130, 190, 180, 0.22)'; mc.lineWidth = 1;
   for (let c = 1; c < NC; c++) {
    mc.beginPath(); mc.moveTo(c * 16, 0); mc.lineTo(c * 16, MW); mc.stroke();
    mc.beginPath(); mc.moveTo(0, c * 16); mc.lineTo(MW, c * 16); mc.stroke();
   }

   // Draw HOG orientation rose bars (tangent to edge = perpendicular to gradient!)
   for (let cy = 0; cy < NC; cy++) {
    for (let cx = 0; cx < NC; cx++) {
     const base = (cy * NC + cx) * 9;
     const px0 = cx * 16 + 8, py0 = cy * 16 + 8;
     for (let b = 0; b < 9; b++) {
      const w = hists[base + b] / maxBinAll;
      if (w < 0.08) continue;
      // Gradient angle = (b*20 + 10) deg; edge tangent direction = gradient + 90 deg
      const edgeRad = ((b * 20 + 10) + 90) * Math.PI / 180;
      const len = 6.8 * Math.min(1, w * 1.35);
      mc.strokeStyle = `rgba(255, ${Math.round(160 + 85 * w)}, 80, ${Math.min(1, 0.35 + w * 0.9)})`;
      mc.lineWidth = 1.4;
      mc.beginPath();
      mc.moveTo(px0 - len * Math.cos(edgeRad), py0 - len * Math.sin(edgeRad));
      mc.lineTo(px0 + len * Math.cos(edgeRad), py0 + len * Math.sin(edgeRad));
      mc.stroke();
     }
    }
   }

   // Highlight 2x2 Block & selected Cell
   const bx = Math.min(NC - 2, selCx), by = Math.min(NC - 2, selCy);
   mc.strokeStyle = '#ff7b47'; mc.lineWidth = 2.2;
   mc.strokeRect(bx * 16 + 0.5, by * 16 + 0.5, 31, 31);
   mc.strokeStyle = '#2ec4b6'; mc.lineWidth = 2.4;
   mc.strokeRect(selCx * 16 + 0.5, selCy * 16 + 0.5, 15, 15);

   // Paint Right canvas: 8x8 pixel zoom + 9-bin bar chart
   const DW = 360, DH = 320;
   detCv.width = DW; detCv.height = DH;
   const dc = detCv.getContext('2d');
   dc.fillStyle = '#fbfcfa'; dc.fillRect(0, 0, DW, DH);

   const zCell = 17, zx0 = 20, zy0 = 26;
   dc.font = '600 11px Microsoft YaHei, sans-serif'; dc.fillStyle = '#1c3039';
   dc.fillText(`Cell (${selCx}, ${selCy}) 内部 8×8 像素梯度场`, zx0, 17);
   let localMaxG = 10;
   for (let dy = 0; dy < 8; dy++) for (let dx = 0; dx < 8; dx++) {
    const idx = (selCy * 8 + dy) * S + (selCx * 8 + dx);
    localMaxG = Math.max(localMaxG, Math.hypot(gxArr[idx], gyArr[idx]));
   }
   for (let dy = 0; dy < 8; dy++) {
    for (let dx = 0; dx < 8; dx++) {
     const idx = (selCy * 8 + dy) * S + (selCx * 8 + dx);
     const lum = C.byte(img[idx]);
     const x0 = zx0 + dx * zCell, y0 = zy0 + dy * zCell;
     dc.fillStyle = `rgb(${lum},${lum},${lum})`;
     dc.fillRect(x0, y0, zCell - 1, zCell - 1);
     const gx = gxArr[idx], gy = gyArr[idx], m = Math.hypot(gx, gy) / localMaxG;
     if (m > 0.12) {
      const cxp = x0 + zCell / 2, cyp = y0 + zCell / 2, L = 7.2 * m;
      const ux = gx / (Math.hypot(gx, gy) || 1), uy = gy / (Math.hypot(gx, gy) || 1);
      dc.strokeStyle = '#ff7b47'; dc.lineWidth = 1.4;
      dc.beginPath(); dc.moveTo(cxp - ux * L * 0.4, cyp - uy * L * 0.4);
      dc.lineTo(cxp + ux * L, cyp + uy * L); dc.stroke();
     }
    }
   }
   dc.strokeStyle = '#2ec4b6'; dc.lineWidth = 1.8;
   dc.strokeRect(zx0 - 1, zy0 - 1, 8 * zCell + 1, 8 * zCell + 1);

   // Right-top legend summary
   const cellHist = hists.subarray((selCy * NC + selCx) * 9, (selCy * NC + selCx + 1) * 9);
   let peakBin = 0;
   for (let b = 1; b < 9; b++) if (cellHist[b] > cellHist[peakBin]) peakBin = b;
   dc.font = '10.5px Microsoft YaHei, sans-serif'; dc.fillStyle = '#2f4741';
   dc.fillText('• 橙短线：各像素梯度方向', 172, 48);
   dc.fillText(`• 主梯度柱：${peakBin * 20}°~${(peakBin + 1) * 20}°`, 172, 72);
   dc.fillText(`• 对应边缘走向：约 ${(peakBin * 20 + 10 + 90) % 180}°`, 172, 96);
   dc.fillText('• 窗口总维数计算：', 172, 124);
   dc.fillStyle = '#176d67';
   dc.fillText('  (20−1)×(20−1) 个重叠 Block', 172, 143);
   dc.fillText('  × 36 维 = 12,996 维', 172, 161);

   // Bottom 9-bin bar chart
   const bx0 = 36, by0 = 192, bwTot = 304, bhTot = 98;
   dc.fillStyle = '#f4f8f6'; dc.fillRect(bx0, by0, bwTot, bhTot);
   dc.strokeStyle = '#d3dfd9'; dc.strokeRect(bx0, by0, bwTot, bhTot);
   const hMax = Math.max(1, ...cellHist);
   const colW = bwTot / 9;
   for (let b = 0; b < 9; b++) {
    const h = (cellHist[b] / hMax) * (bhTot - 18);
    dc.fillStyle = b === peakBin ? '#c96432' : '#176d67';
    dc.fillRect(bx0 + b * colW + 6, by0 + bhTot - h - 1, colW - 12, Math.max(1, h));
    dc.font = '9.5px Segoe UI, sans-serif'; dc.fillStyle = '#475b55'; dc.textAlign = 'center';
    dc.fillText(`${b * 20 + 10}°`, bx0 + b * colW + colW / 2, by0 + bhTot + 13);
   }
   dc.textAlign = 'left';
   dc.font = '600 10.5px Microsoft YaHei, sans-serif'; dc.fillStyle = '#1c3039';
   dc.fillText('当前 Cell 的 9 柱无符号梯度方向直方图（中心角 10° ~ 170°）', bx0, by0 - 5);

   // Block L2 norm check
   let blockEnergy = 0;
   for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
    const h9 = hists.subarray(((by + dy) * NC + (bx + dx)) * 9, ((by + dy) * NC + (bx + dx) + 1) * 9);
    for (let k = 0; k < 9; k++) blockEnergy += h9[k] * h9[k];
   }
   g(root, 'hc-info').innerHTML =
    `选中 <code>Cell(${selCx}, ${selCy})</code>：最强梯度方向区间为 <strong>${peakBin * 20}°–${(peakBin + 1) * 20}°</strong>（票数 <code>${Math.round(cellHist[peakBin])}</code>）；` +
    `所在橙框 <code>2×2 Block</code> 拼接出 <strong>36 维</strong>局部向量（$L_2$ 范数 <code>${Math.round(Math.sqrt(blockEnergy))}</code>，归一化后抵消局部阴影差异）。`;
  }

  mapCv.onclick = e => {
   const r = mapCv.getBoundingClientRect();
   const scale = Math.min(r.width / mapCv.width, r.height / mapCv.height);
   const ox = (r.width - scale * mapCv.width) / 2, oy = (r.height - scale * mapCv.height) / 2;
   const x = C.clamp(Math.floor((e.clientX - r.left - ox) / scale / 16), 0, NC - 1);
   const y = C.clamp(Math.floor((e.clientY - r.top - oy) / scale / 16), 0, NC - 1);
   selCx = x; selCy = y;
   update();
  };
  onControls(root, update);
  update();
 };

 // ==================== 11-4.1 关键点描述子匹配策略对比实验 ====================
 initializers['matching-strategy-lab'] = async section => {
  const bldg = await imageData('building', 260);
  const W = 180, H = 180;

  // View A: crop (20, 20) 180x180; View B: shifted crop + slight brightness scale + occlusion rectangle!
  const dxTrue = -22, dyTrue = -12; // point (x, y) in A maps to (x + dxTrue, y + dyTrue) in B!
  const imgA = new Float64Array(W * H), imgB = new Float64Array(W * H);
  for (let y = 0; y < H; y++) {
   for (let x = 0; x < W; x++) {
    imgA[y * W + x] = bldg.gray[C.clamp(22 + y, 0, bldg.h - 1) * bldg.w + C.clamp(28 + x, 0, bldg.w - 1)];
    const bxSrc = C.clamp(28 + x - dxTrue, 0, bldg.w - 1);
    const bySrc = C.clamp(22 + y - dyTrue, 0, bldg.h - 1);
    // Slight linear contrast shift + deterministic sensor noise so descriptors aren't trivially byte-identical
    const noise = 3.5 * Math.sin(x * 12.9898 + y * 78.233);
    imgB[y * W + x] = C.clamp(Math.round(bldg.gray[bySrc * bldg.w + bxSrc] * 0.92 + 12 + noise), 0, 255);
   }
  }
  // Add dark occlusion board on View B so points in A falling there have NO true partner in B!
  const occ = {x0: 14, y0: 96, x1: 68, y1: 152};
  for (let y = occ.y0; y <= occ.y1; y++) for (let x = occ.x0; x <= occ.x1; x++) {
   imgB[y * W + x] = 36 + ((x + y) % 5);
  }

  // Detect ~55 well-spaced Harris corners on A and B, and extract normalized 32-D local gradient patch descriptors
  function detectAndDescribe(img) {
   const sm = boxBlur3(img, W, H);
   const gx = new Float64Array(W * H), gy = new Float64Array(W * H);
   for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    gx[y * W + x] = sm[y * W + x + 1] - sm[y * W + x - 1];
    gy[y * W + x] = sm[(y + 1) * W + x] - sm[(y - 1) * W + x];
   }
   const resp = [];
   for (let y = 12; y < H - 12; y++) {
    for (let x = 12; x < W - 12; x++) {
     let sxx = 0, syy = 0, sxy = 0;
     for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const ix = gx[(y + dy) * W + (x + dx)], iy = gy[(y + dy) * W + (x + dx)];
      sxx += ix * ix; syy += iy * iy; sxy += ix * iy;
     }
     const det = sxx * syy - sxy * sxy, tr = sxx + syy;
     const R = det - 0.05 * tr * tr;
     if (R > 1.2e5) resp.push({x, y, R});
    }
   }
   resp.sort((a, b) => b.R - a.R);
   const pts = [];
   for (const c of resp) {
    if (pts.every(p => Math.hypot(p.x - c.x, p.y - c.y) >= 11)) pts.push(c);
    if (pts.length >= 58) break;
   }
   // 2x2 subcells x 8 orientation bins = 32-D L2-normalized descriptor (mini-SIFT!)
   for (const p of pts) {
    const d = new Float64Array(32);
    for (let dy = -8; dy < 8; dy++) for (let dx = -8; dx < 8; dx++) {
     const idx = (p.y + dy) * W + (p.x + dx);
     const m = Math.hypot(gx[idx], gy[idx]);
     const b = ((Math.floor(((Math.atan2(gy[idx], gx[idx]) + Math.PI) / (2 * Math.PI)) * 8)) % 8 + 8) % 8;
     const sub = (dy >= 0 ? 2 : 0) + (dx >= 0 ? 1 : 0);
     d[sub * 8 + b] += m;
    }
    let norm = 1e-8;
    for (let k = 0; k < 32; k++) norm += d[k] * d[k];
    norm = Math.sqrt(norm);
    for (let k = 0; k < 32; k++) d[k] /= norm;
    p.desc = d;
   }
   return pts;
  }

  const ptsA = detectAndDescribe(imgA), ptsB = detectAndDescribe(imgB);
  // Precompute N x M L2 distance matrix
  const N = ptsA.length, M = ptsB.length;
  const distMat = Array.from({length: N}, (_, i) => {
   const row = new Float64Array(M);
   for (let j = 0; j < M; j++) {
    let s = 0;
    for (let k = 0; k < 32; k++) { const df = ptsA[i].desc[k] - ptsB[j].desc[k]; s += df * df; }
    row[j] = Math.sqrt(s);
   }
   return row;
  });

  const bestBforA = distMat.map(row => {
   let j1 = 0, j2 = 1;
   if (row[j2] < row[j1]) { j1 = 1; j2 = 0; }
   for (let j = 2; j < M; j++) {
    if (row[j] < row[j1]) { j2 = j1; j1 = j; }
    else if (row[j] < row[j2]) { j2 = j; }
   }
   return {j1, j2, d1: row[j1], d2: row[j2], ratio: row[j1] / (row[j2] + 1e-9)};
  });
  const bestAforB = Array.from({length: M}, (_, j) => {
   let bestI = 0;
   for (let i = 1; i < N; i++) if (distMat[i][j] < distMat[bestI][j]) bestI = i;
   return bestI;
  });

  const root = mount(section,
   `<div class="controls">${
    select('ms-mode', '特征匹配策略', [
     ['bf', '1. 单向暴力匹配（Raw BF：每个点强行指派最近邻）'],
     ['bidir', '2. 双向 BF 交叉验证（你选我第一，我也选你第一）'],
     ['lowe', '3. Lowe 比率检验（d₁ / d₂ < τ 淘汰模糊多解）'],
     ['both', '4. 双向 BF + Lowe 比率双重把关']
    ], 'lowe')
   }${
    range('ms-tau', 'Lowe 比率阈值 τ', 0.45, 1.00, 0.03, 0.75)
   }</div>${
    figure('ms-canvas', '左图 View A 与右图 View B（含视角平移、亮度变化与黄色遮挡块；点击左图特征点查看冠亚军候选）', '青绿连线为物理位置吻合的正确内点，红线为重复纹理或遮挡引起的误匹配。')
   }<div class="result-strip" id="ms-info" aria-live="polite"></div>`
  );

  const cv = g(root, 'ms-canvas');
  cv.classList.add('clickable');
  let selI = 0;

  function isGroundTruth(i, j) {
   const ax = ptsA[i].x + dxTrue, ay = ptsA[i].y + dyTrue;
   if (ax < 2 || ax >= W - 2 || ay < 2 || ay >= H - 2) return false;
   if (ax >= occ.x0 && ax <= occ.x1 && ay >= occ.y0 && ay <= occ.y1) return false;
   return Math.hypot(ax - ptsB[j].x, ay - ptsB[j].y) <= 6.5;
  }

  function update() {
   const mode = value(root, 'ms-mode'), tau = num(root, 'ms-tau');
   const GAP = 16, CW = W * 2 + GAP, CH = H;
   cv.width = CW; cv.height = CH;
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#e7eeea'; ctx.fillRect(0, 0, CW, CH);

   function blit(img, ox) {
    const id = ctx.createImageData(W, H);
    for (let k = 0; k < W * H; k++) {
     const v = C.byte(img[k]);
     id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = v; id.data[k * 4 + 3] = 255;
    }
    ctx.putImageData(id, ox, 0);
   }
   blit(imgA, 0);
   blit(imgB, W + GAP);

   // Occlusion label on View B
   ctx.strokeStyle = '#ffd166'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4;
   ctx.strokeRect(W + GAP + occ.x0, occ.y0, occ.x1 - occ.x0, occ.y1 - occ.y0);
   ctx.setLineDash([]);
   ctx.font = '600 10px Microsoft YaHei, sans-serif'; ctx.fillStyle = '#ffd166';
   ctx.fillText('遮挡区', W + GAP + occ.x0 + 12, (occ.y0 + occ.y1) / 2 + 3);

   // Filter matches
   let kept = 0, good = 0;
   for (let i = 0; i < N; i++) {
    const info = bestBforA[i], j = info.j1;
    const passBidir = bestAforB[j] === i;
    const passLowe = info.ratio < tau;
    const accept = mode === 'bf' ? true
                 : mode === 'bidir' ? passBidir
                 : mode === 'lowe' ? passLowe
                 : (passBidir && passLowe);
    if (!accept) continue;
    kept++;
    const ok = isGroundTruth(i, j);
    if (ok) good++;
    ctx.strokeStyle = ok ? 'rgba(46, 196, 182, 0.85)' : 'rgba(230, 57, 70, 0.78)';
    ctx.lineWidth = i === selI ? 2.4 : 1.25;
    ctx.beginPath();
    ctx.moveTo(ptsA[i].x, ptsA[i].y);
    ctx.lineTo(W + GAP + ptsB[j].x, ptsB[j].y);
    ctx.stroke();
   }

   // Draw keypoints & highlight selected point's 1st and 2nd nearest neighbors
   for (let i = 0; i < N; i++) {
    ctx.fillStyle = i === selI ? '#ffd166' : '#ffffff';
    ctx.strokeStyle = '#176d67'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(ptsA[i].x, ptsA[i].y, i === selI ? 4.5 : 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   }
   for (let j = 0; j < M; j++) {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#526b64'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(W + GAP + ptsB[j].x, ptsB[j].y, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   }
   if (selI >= 0 && selI < N) {
    const info = bestBforA[selI];
    const pA = ptsA[selI], pB1 = ptsB[info.j1], pB2 = ptsB[info.j2];
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(W + GAP + pB1.x, pB1.y); ctx.stroke();
    ctx.strokeStyle = '#ff9f1c'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(W + GAP + pB2.x, pB2.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(W + GAP + pB1.x, pB1.y, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(W + GAP + pB2.x, pB2.y, 3.8, 0, Math.PI * 2); ctx.fill();
   }

   const acc = kept > 0 ? Math.round(100 * good / kept) : 0;
   const sInfo = bestBforA[selI];
   const sMutual = bestAforB[sInfo.j1] === selI ? '是（双向互选）' : '否（单向错配）';
   g(root, 'ms-info').innerHTML =
    `全图保留匹配 <strong>${kept}</strong> / ${N} 对，其中正确内点 <strong>${good}</strong> 对（准确率 <strong>${acc}%</strong>）。` +
    `当前选中左图点 <code>#${selI}</code>：最近邻距离 $d_1=$<code>${fmt(sInfo.d1, 3)}</code>（黄实线），次近邻 $d_2=$<code>${fmt(sInfo.d2, 3)}</code>（橙虚线），` +
    `比值 $d_1/d_2=$<strong>${fmt(sInfo.ratio, 2)}</strong>，双向互为最近邻：<strong>${sMutual}</strong>。`;
   if (window.renderMathInElement) window.renderMathInElement(g(root, 'ms-info'), {delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});
  }

  cv.onclick = e => {
   const r = cv.getBoundingClientRect();
   const scale = Math.min(r.width / cv.width, r.height / cv.height);
   const ox = (r.width - scale * cv.width) / 2, oy = (r.height - scale * cv.height) / 2;
   const x = (e.clientX - r.left - ox) / scale, y = (e.clientY - r.top - oy) / scale;
   if (x <= W + 8) {
    let best = 0, bestD = Infinity;
    ptsA.forEach((p, idx) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bestD) { bestD = d; best = idx; } });
    selI = best;
    update();
   }
  };
  onControls(root, update);
  ranges(root);
  update();
 };
};
})();
