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

 // ==================== 10.4 斜截式 y = kx + b 点—线对偶与竖直线发散实验 ====================
 initializers['hough-slope-lab'] = async section => {
  const presets = {
   single: [[2, 2]],
   collinear: [[1, 3], [2, 2], [4, 0]],
   twolines: [[-2, 0], [0, 1], [2, 2], [4, 3], [0, 4], [1, 3], [3, 1], [4, 0]],
   vertical: [[2.0, -1], [2.08, 1], [2.16, 3]],
   custom: [[1, 3], [2, 2], [4, 0]]
  };
  let pts = presets.single.map(p => [p[0], p[1]]);
  const palette = ['#176d67', '#c96432', '#3d5a80', '#9c3d85', '#2a9d8f', '#e76f51', '#5c6b73', '#b56576', '#457b9d', '#6d597a'];

  const root = mount(section,
   `<div class="controls">${
    select('hs-preset', '分步实验场景（从单点旋转到自由布点）', [
     ['single', '① 单个边缘点 P(2, 2)：在左图拖拽（或滑块）绕 P 旋转直线'],
     ['collinear', '② 三个共线点 (1,3)、(2,2)、(4,0)：三条参数直线交于唯一解'],
     ['twolines', '③ 两条相交直线的混合点集：参数空间自然浮现两个交汇峰'],
     ['vertical', '④ 逼近竖直的共线点（Δx → 0）：交点斜率 k* → ∞ 飞出参数表！'],
     ['custom', '⑤ 自由增删边缘点：点击左图网格自行添加或删除点']
    ], 'single')
   }${
    range('hs-k', '绕 P(2,2) 旋转直线斜率 k', -3.5, 3.5, 0.05, 1.0)
   }</div><div class="image-pair">${
    figure('hs-xy', '图像空间 xOy（场景 ① 拖拽旋转直线；场景 ⑤ 点击增删点）', '方程 y = k x + b：过同一个点的无数条直线对应不同 (k, b)。')
   }${
    figure('hs-kb', '斜截式参数空间 kOb（对偶直线 b = −xᵢ·k + yᵢ）', '图像空间每 1 个点变成这里的 1 条直线；多条对偶线的交点即公共直线参数 (k*, b*)。')
   }</div><div class="result-strip" id="hs-info" aria-live="polite"></div>`
  );

  const xyCv = g(root, 'hs-xy'), kbCv = g(root, 'hs-kb');
  xyCv.classList.add('clickable');
  const XMIN = -3, XMAX = 6, YMIN = -2, YMAX = 6;
  const KMIN = -4, KMAX = 4, BMIN = -4, BMAX = 6;

  function makeMapper(W, H, pad, xmin, xmax, ymin, ymax) {
   const pw = W - 2 * pad, ph = H - 2 * pad;
   return {
    toX: x => pad + (x - xmin) / (xmax - xmin) * pw,
    toY: y => H - pad - (y - ymin) / (ymax - ymin) * ph,
    fromX: px => xmin + (px - pad) / pw * (xmax - xmin),
    fromY: py => ymin + (H - pad - py) / ph * (ymax - ymin)
   };
  }

  function drawAxes(ctx, W, H, pad, map, xmin, xmax, ymin, ymax, xLbl, yLbl) {
   ctx.fillStyle = '#fbfcfa'; ctx.fillRect(0, 0, W, H);
   ctx.strokeStyle = '#e7eeea'; ctx.lineWidth = 1;
   ctx.font = '10px Segoe UI, sans-serif'; ctx.fillStyle = '#687a73';
   for (let x = Math.ceil(xmin); x <= Math.floor(xmax); x++) {
    const px = map.toX(x);
    ctx.beginPath(); ctx.moveTo(px, pad); ctx.lineTo(px, H - pad); ctx.stroke();
    if (x !== 0) ctx.fillText(String(x), px - 4, map.toY(0) + 13);
   }
   for (let y = Math.ceil(ymin); y <= Math.floor(ymax); y++) {
    const py = map.toY(y);
    ctx.beginPath(); ctx.moveTo(pad, py); ctx.lineTo(W - pad, py); ctx.stroke();
    if (y !== 0) ctx.fillText(String(y), map.toX(0) + 5, py + 3);
   }
   ctx.strokeStyle = '#526861'; ctx.lineWidth = 1.5;
   ctx.beginPath(); ctx.moveTo(pad, map.toY(0)); ctx.lineTo(W - pad, map.toY(0)); ctx.stroke();
   ctx.beginPath(); ctx.moveTo(map.toX(0), pad); ctx.lineTo(map.toX(0), H - pad); ctx.stroke();
   ctx.font = '700 11.5px Segoe UI, Microsoft YaHei, sans-serif'; ctx.fillStyle = '#1c3039';
   ctx.fillText(xLbl, W - pad - 18, map.toY(0) - 6);
   ctx.fillText(yLbl, map.toX(0) + 7, pad + 11);
  }

  function update() {
   const preset = value(root, 'hs-preset');
   const testK = num(root, 'hs-k');
   const kCtrl = root.querySelector('[data-control="hs-k"]');
   const showKSlider = (preset === 'single' && pts.length === 1);
   if (kCtrl) kCtrl.style.display = showKSlider ? '' : 'none';

   const W = 340, H = 290, pad = 26;
   xyCv.width = W; xyCv.height = H;
   kbCv.width = W; kbCv.height = H;
   const c1 = xyCv.getContext('2d'), c2 = kbCv.getContext('2d');
   const m1 = makeMapper(W, H, pad, XMIN, XMAX, YMIN, YMAX);
   const m2 = makeMapper(W, H, pad, KMIN, KMAX, BMIN, BMAX);

   drawAxes(c1, W, H, pad, m1, XMIN, XMAX, YMIN, YMAX, 'x', 'y');
   drawAxes(c2, W, H, pad, m2, KMIN, KMAX, BMIN, BMAX, 'k', 'b');

   // Find pairwise intersections in (k, b) space & cluster collinear peaks ( >= 2 lines intersecting )
   const peaks = [];
   for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
     const dx = pts[i][0] - pts[j][0];
     if (Math.abs(dx) < 1e-6) continue;
     const kStar = (pts[i][1] - pts[j][1]) / dx;
     const bStar = pts[i][1] - kStar * pts[i][0];
     const votes = pts.filter(p => Math.abs(p[1] - (kStar * p[0] + bStar)) < 0.08).length;
     if (votes >= Math.min(3, pts.length) && pts.length >= 2) {
      if (!peaks.some(pk => Math.hypot(pk.k - kStar, pk.b - bStar) < 0.12)) {
       peaks.push({k: kStar, b: bStar, votes});
      }
     }
    }
   }

   // Draw detected lines on xOy first
   peaks.forEach(pk => {
    c1.save();
    c1.beginPath(); c1.rect(pad, pad, W - 2 * pad, H - 2 * pad); c1.clip();
    c1.strokeStyle = 'rgba(201, 100, 50, 0.55)'; c1.lineWidth = 2.4; c1.setLineDash([5, 4]);
    c1.beginPath();
    c1.moveTo(m1.toX(XMIN), m1.toY(pk.k * XMIN + pk.b));
    c1.lineTo(m1.toX(XMAX), m1.toY(pk.k * XMAX + pk.b));
    c1.stroke();
    c1.restore();
   });

   // Single-point trial line mode (Slide 85 of PPT: rotating candidate lines through P0!)
   if (pts.length >= 1) {
    const [x0, y0] = pts[0];
    const bTrial = y0 - testK * x0;
    if (pts.length === 1) {
     c1.save();
     c1.beginPath(); c1.rect(pad, pad, W - 2 * pad, H - 2 * pad); c1.clip();
     // Faint fan of other possible lines
     [-1, 0, 0.5, 2].forEach(kf => {
      const bf = y0 - kf * x0;
      c1.strokeStyle = 'rgba(23, 109, 103, 0.16)'; c1.lineWidth = 1.1;
      c1.beginPath(); c1.moveTo(m1.toX(XMIN), m1.toY(kf * XMIN + bf));
      c1.lineTo(m1.toX(XMAX), m1.toY(kf * XMAX + bf)); c1.stroke();
     });
     // Current active trial line
     c1.strokeStyle = '#c96432'; c1.lineWidth = 2.2;
     c1.beginPath(); c1.moveTo(m1.toX(XMIN), m1.toY(testK * XMIN + bTrial));
     c1.lineTo(m1.toX(XMAX), m1.toY(testK * XMAX + bTrial)); c1.stroke();
     c1.restore();
    }
   }

   // Draw points on xOy and dual lines b = -x_i * k + y_i on kOb
   pts.forEach((p, idx) => {
    const col = palette[idx % palette.length];
    const px = m1.toX(p[0]), py = m1.toY(p[1]);
    c1.fillStyle = col; c1.strokeStyle = '#ffffff'; c1.lineWidth = 1.6;
    c1.beginPath(); c1.arc(px, py, 5.2, 0, Math.PI * 2); c1.fill(); c1.stroke();
    c1.font = '600 10px Segoe UI, sans-serif'; c1.fillStyle = col;
    c1.fillText(`P${idx + 1}(${fmt(p[0], 1)},${fmt(p[1], 1)})`, px + 6, py - 5);

    c2.save();
    c2.beginPath(); c2.rect(pad, pad, W - 2 * pad, H - 2 * pad); c2.clip();
    c2.strokeStyle = col; c2.lineWidth = 1.9;
    c2.beginPath();
    c2.moveTo(m2.toX(KMIN), m2.toY(-p[0] * KMIN + p[1]));
    c2.lineTo(m2.toX(KMAX), m2.toY(-p[0] * KMAX + p[1]));
    c2.stroke();
    c2.restore();
   });

   // Highlight moving parameter dot in single-point mode, or intersection peaks in multi-point mode
   if (pts.length === 1) {
    const [x0, y0] = pts[0], bTrial = y0 - testK * x0;
    const kx = m2.toX(testK), by = m2.toY(bTrial);
    c2.fillStyle = '#c96432'; c2.strokeStyle = '#1c3039'; c2.lineWidth = 1.6;
    c2.beginPath(); c2.arc(kx, by, 5.8, 0, Math.PI * 2); c2.fill(); c2.stroke();
    c2.font = '600 10.5px Segoe UI, sans-serif'; c2.fillStyle = '#9c3d10';
    c2.fillText(`(k=${fmt(testK,2)}, b=${fmt(bTrial,2)})`, Math.min(W - 125, kx + 8), Math.max(pad + 14, by - 8));
    g(root, 'hs-info').innerHTML =
     `单点对偶核验：在左图按住鼠标拖拽绕 <code>P1(${fmt(x0,1)}, ${fmt(y0,1)})</code> 旋转直线（或拖动上方滑块），当前斜率 $k=${fmt(testK,2)}$ 时截距必为 $b = ${fmt(y0,1)} - (${fmt(x0,1)})k = $<strong>${fmt(bTrial,2)}</strong>——右图橙色参数点始终紧贴对偶直线 $b = -${fmt(x0,1)}k + ${fmt(y0,1)}$ 移动！`;
   } else if (preset === 'vertical' || peaks.some(pk => Math.abs(pk.k) > KMAX || pk.b < BMIN || pk.b > BMAX)) {
    const pk = peaks[0] || {k: Infinity, b: -Infinity};
    c2.fillStyle = 'rgba(230, 57, 70, 0.12)';
    c2.fillRect(pad + 8, pad + 8, W - 2 * pad - 16, 44);
    c2.font = '700 10.5px Microsoft YaHei, sans-serif'; c2.fillStyle = '#c1121f';
    c2.fillText(`⚠ 三条对偶线几乎平行！真实交点 k* = ${fmt(pk.k, 1)}`, pad + 16, pad + 26);
    c2.fillText(`b* = ${fmt(pk.b, 1)} 已远远飞出有限参数表范围！`, pad + 16, pad + 43);
    g(root, 'hs-info').innerHTML =
     `<strong>斜截式的致命软肋</strong>：左图三点接近竖直线 $x \\approx 2.1$，斜率飙升至 $k^* = $<strong>${fmt(pk.k, 1)}</strong>、截距 $b^* = $<strong>${fmt(pk.b, 1)}</strong>，远远冲出右图 $[-4, 4]$ 累加器边界（完全竖直时 $k^* \\to \\pm\\infty$ 彻底无解）——这正是下面必须改用极坐标法线式 $\\rho = x\\cos\\theta + y\\sin\\theta$ 的原因！`;
   } else if (peaks.length > 0) {
    peaks.forEach(pk => {
     const kx = m2.toX(pk.k), by = m2.toY(pk.b);
     c2.fillStyle = '#ffd166'; c2.strokeStyle = '#c96432'; c2.lineWidth = 2.2;
     c2.beginPath(); c2.arc(kx, by, 6.5, 0, Math.PI * 2); c2.fill(); c2.stroke();
     c2.font = '700 10.5px Segoe UI, sans-serif'; c2.fillStyle = '#9c3d10';
     c2.fillText(`交点 (${fmt(pk.k,2)}, ${fmt(pk.b,2)}) [${pk.votes}票]`, Math.min(W - 140, kx + 8), Math.max(pad + 15, by - 9));
    });
    const desc = peaks.map(pk => `<code>(k*=${fmt(pk.k,2)}, b*=${fmt(pk.b,2)})</code>（共 ${pk.votes} 条对偶线交汇，对应直线 $y = ${fmt(pk.k,2)}x + ${fmt(pk.b,2)}$）`).join('；');
    const tailHint = preset === 'custom' ? '你可以在左图网格点击继续添加或删去边缘点。' : '如需自行点击增删边缘点，请切换至场景 ⑤。';
    g(root, 'hs-info').innerHTML = `当前共 ${pts.length} 个边缘点，参数空间交汇峰值：${desc}。${tailHint}`;
   } else {
    g(root, 'hs-info').innerHTML = `当前共 ${pts.length} 个点；在左图点击共线位置凑齐 3 个及以上共线点，观察右图多条对偶直线汇聚成峰。`;
   }
   if (window.renderMathInElement) window.renderMathInElement(g(root, 'hs-info'), {delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});
  }

  function pointerToXY(e) {
   const r = xyCv.getBoundingClientRect();
   const scale = Math.min(r.width / xyCv.width, r.height / xyCv.height);
   const ox = (r.width - scale * xyCv.width) / 2, oy = (r.height - scale * xyCv.height) / 2;
   const m1 = makeMapper(xyCv.width, xyCv.height, 26, XMIN, XMAX, YMIN, YMAX);
   return [
    m1.fromX((e.clientX - r.left - ox) / scale),
    m1.fromY((e.clientY - r.top - oy) / scale)
   ];
  }

  function rotateSingleLineTo(e) {
   if (value(root, 'hs-preset') !== 'single' || pts.length !== 1) return;
   const [mx, my] = pointerToXY(e);
   const [x0, y0] = pts[0];
   const dx = mx - x0, dy = my - y0;
   if (Math.hypot(dx, dy) < 0.12) return;
   let kNew = Math.abs(dx) < 0.08 ? (dy * (dx >= 0 ? 1 : -1) >= 0 ? 3.5 : -3.5) : (dy / dx);
   kNew = Math.max(-3.5, Math.min(3.5, Math.round(kNew * 20) / 20));
   const kInput = g(root, 'hs-k');
   if (kInput) {
    kInput.value = String(kNew);
    ranges(root);
    update();
   }
  }

  let draggingSingle = false;
  xyCv.addEventListener('pointerdown', e => {
   const preset = value(root, 'hs-preset');
   if (preset === 'single') {
    draggingSingle = true;
    if (xyCv.setPointerCapture) xyCv.setPointerCapture(e.pointerId);
    rotateSingleLineTo(e);
   } else if (preset === 'custom') {
    const [rawX, rawY] = pointerToXY(e);
    const gx = Math.round(rawX * 2) / 2;
    const gy = Math.round(rawY * 2) / 2;
    if (gx < XMIN || gx > XMAX || gy < YMIN || gy > YMAX) return;
    const hit = pts.findIndex(p => Math.hypot(p[0] - gx, p[1] - gy) < 0.4);
    if (hit >= 0 && pts.length > 1) pts.splice(hit, 1);
    else if (hit < 0 && pts.length < 12) pts.push([gx, gy]);
    update();
   }
  });
  xyCv.addEventListener('pointermove', e => {
   if (draggingSingle) rotateSingleLineTo(e);
  });
  xyCv.addEventListener('pointerup', () => { draggingSingle = false; });
  xyCv.addEventListener('pointercancel', () => { draggingSingle = false; });

  g(root, 'hs-preset').addEventListener('change', () => {
   const key = value(root, 'hs-preset');
   pts = (presets[key] || presets.single).map(p => [p[0], p[1]]);
   xyCv.style.cursor = (key === 'single') ? 'grab' : (key === 'custom' ? 'crosshair' : 'default');
   update();
  });
  xyCv.style.cursor = 'grab';
  onControls(root, update);
  ranges(root);
  update();
 };

 // ==================== 10.9 交互式网格图割 Graph Cut：种子、N/T-links 与全局最小割 ====================
 initializers['graphcut-grid-lab'] = async section => {
  const cat = await imageData('cat', 192);
  const GN = 16, N = GN * GN;
  const CW = cat.w, CH = cat.h;

  // Compute average RGB color per 16x16 super-grid cell
  const cellRGB = new Float64Array(N * 3);
  for (let gy = 0; gy < GN; gy++) {
   const y0 = Math.floor(gy * CH / GN), y1 = Math.max(y0 + 1, Math.floor((gy + 1) * CH / GN));
   for (let gx = 0; gx < GN; gx++) {
    const x0 = Math.floor(gx * CW / GN), x1 = Math.max(x0 + 1, Math.floor((gx + 1) * CW / GN));
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
     const p = (y * CW + x) * 4;
     sr += cat.rgb[p]; sg += cat.rgb[p + 1]; sb += cat.rgb[p + 2]; cnt++;
    }
    const id = gy * GN + gx;
    cellRGB[id * 3] = sr / cnt; cellRGB[id * 3 + 1] = sg / cnt; cellRGB[id * 3 + 2] = sb / cnt;
   }
  }

  // Seed state: 0 = unmarked, 1 = FG (Red -> S), 2 = BG (Blue -> T)
  const seeds = new Uint8Array(N);
  function resetDefaultSeeds() {
   seeds.fill(0);
   // Foreground stroke on cat face/body center, Background stroke along outer border
   for (let gy = 4; gy <= 11; gy++) for (let gx = 6; gx <= 10; gx++) {
    if (gx === 8 || (gy >= 6 && gy <= 9 && gx >= 7 && gx <= 9)) seeds[gy * GN + gx] = 1;
   }
   for (let g0 = 0; g0 < GN; g0++) {
    seeds[0 * GN + g0] = 2;
    seeds[(GN - 1) * GN + g0] = 2;
    seeds[g0 * GN + 0] = 2;
    seeds[g0 * GN + (GN - 1)] = 2;
   }
  }
  resetDefaultSeeds();

  // Exact Edmonds-Karp max-flow / min-cut on 258-node graph
  function solveGraphCut(lamSmooth) {
   // Estimate mean FG and BG RGB prototypes (multi-seed nearest prototype distance for rich multimodal support!)
   const fgList = [], bgList = [];
   for (let i = 0; i < N; i++) {
    if (seeds[i] === 1) fgList.push(i);
    else if (seeds[i] === 2) bgList.push(i);
   }
   function minColorDist(i, list) {
    if (!list.length) return 60;
    let best = Infinity;
    const r = cellRGB[i * 3], gg = cellRGB[i * 3 + 1], b = cellRGB[i * 3 + 2];
    for (const k of list) {
     const dr = r - cellRGB[k * 3], dg = gg - cellRGB[k * 3 + 1], db = b - cellRGB[k * 3 + 2];
     const d = Math.sqrt(dr * dr + dg * dg + db * db);
     if (d < best) best = d;
    }
    return best;
   }

   const capS = new Float64Array(N), capT = new Float64Array(N);
   const HARD = 1e5, lamData = 5.5;
   for (let i = 0; i < N; i++) {
    const dfg = minColorDist(i, fgList), dbg = minColorDist(i, bgList);
    const tot = dfg + dbg + 1e-6;
    // Likelihood of FG = dbg / tot => Source capacity proportional to dbg/tot!
    if (seeds[i] === 1) { capS[i] = HARD; capT[i] = 0; }
    else if (seeds[i] === 2) { capS[i] = 0; capT[i] = HARD; }
    else {
     capS[i] = lamData * (dbg / tot);
     capT[i] = lamData * (dfg / tot);
    }
   }

   // Build 4-neighbor N-links & median sigma^2
   const nEdges = [];
   const d2s = [];
   for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) {
    const u = y * GN + x;
    if (x + 1 < GN) {
     const v = u + 1;
     const dr = cellRGB[u*3]-cellRGB[v*3], dg = cellRGB[u*3+1]-cellRGB[v*3+1], db = cellRGB[u*3+2]-cellRGB[v*3+2];
     const d2 = dr*dr + dg*dg + db*db;
     nEdges.push([u, v, d2]); d2s.push(d2);
    }
    if (y + 1 < GN) {
     const v = u + GN;
     const dr = cellRGB[u*3]-cellRGB[v*3], dg = cellRGB[u*3+1]-cellRGB[v*3+1], db = cellRGB[u*3+2]-cellRGB[v*3+2];
     const d2 = dr*dr + dg*dg + db*db;
     nEdges.push([u, v, d2]); d2s.push(d2);
    }
   }
   const sortedD2 = d2s.slice().sort((a, b) => a - b);
   const sig2 = Math.max(25, sortedD2[Math.floor(sortedD2.length * 0.55)]);

   // Directed residual graph: S = N, T = N + 1, total V = N + 2
   const SRC = N, SNK = N + 1, V = N + 2;
   const adj = Array.from({length: V}, () => []);
   const to = [], cap = [], rev = [];
   function addDirEdge(u, v, c1, c2 = 0) {
    const id1 = to.length, id2 = id1 + 1;
    to.push(v); cap.push(c1); rev.push(id2); adj[u].push(id1);
    to.push(u); cap.push(c2); rev.push(id1); adj[v].push(id2);
   }
   for (let i = 0; i < N; i++) {
    if (capS[i] > 0) addDirEdge(SRC, i, capS[i], 0);
    if (capT[i] > 0) addDirEdge(i, SNK, capT[i], 0);
   }
   const nWeights = new Float64Array(nEdges.length);
   for (let e = 0; e < nEdges.length; e++) {
    const [u, v, d2] = nEdges[e];
    const w = lamSmooth * Math.exp(-d2 / (2 * sig2));
    nWeights[e] = w;
    addDirEdge(u, v, w, w); // undirected N-link = symmetric capacity w
   }

   // Edmonds-Karp BFS loop
   let maxFlow = 0;
   const parV = new Int32Array(V), parE = new Int32Array(V), q = new Int32Array(V);
   while (true) {
    parV.fill(-1); parV[SRC] = SRC;
    let qh = 0, qt = 0; q[qt++] = SRC;
    while (qh < qt && parV[SNK] === -1) {
     const u = q[qh++];
     const list = adj[u];
     for (let k = 0; k < list.length; k++) {
      const eid = list[k], v = to[eid];
      if (parV[v] === -1 && cap[eid] > 1e-7) {
       parV[v] = u; parE[v] = eid; q[qt++] = v;
       if (v === SNK) break;
      }
     }
    }
    if (parV[SNK] === -1) break;
    let push = Infinity;
    for (let v = SNK; v !== SRC; v = parV[v]) push = Math.min(push, cap[parE[v]]);
    for (let v = SNK; v !== SRC; v = parV[v]) {
     const eid = parE[v];
     cap[eid] -= push;
     cap[rev[eid]] += push;
    }
    maxFlow += push;
   }

   // Reachable set from SRC in residual graph = Foreground S-side of Min-Cut!
   const isFG = new Uint8Array(V);
   let qh = 0, qt = 0; q[qt++] = SRC; isFG[SRC] = 1;
   while (qh < qt) {
    const u = q[qh++];
    for (const eid of adj[u]) {
     if (cap[eid] > 1e-7 && !isFG[to[eid]]) {
      isFG[to[eid]] = 1; q[qt++] = to[eid];
     }
    }
   }
   let cutEdges = 0;
   for (let e = 0; e < nEdges.length; e++) {
    if (isFG[nEdges[e][0]] !== isFG[nEdges[e][1]]) cutEdges++;
   }
   return {isFG: isFG.subarray(0, N), nEdges, nWeights, capS, capT, maxFlow, cutEdges};
  }

  const root = mount(section,
   `<div class="controls">${
    select('gc-brush', '鼠标涂抹画笔模式', [
     ['fg', '🔴 涂抹前景种子（连向源点 S = ∞）'],
     ['bg', '🔵 涂抹背景种子（连向汇点 T = ∞）'],
     ['erase', '⚪ 擦除该格种子约束']
    ], 'fg')
   }${
    range('gc-smooth', '邻域平滑边权重 λ_smooth', 0.2, 10.0, 0.4, 4.2)
   }</div><div class="image-pair">${
    figure('gc-left', '(1) 前景/背景交互种子涂抹（左，可拖拽涂画） | (2) N-links 四邻域亲和度边（右）', '在左半幅猫咪图上点击或拖动即可实时改画红/蓝种子；右半幅边越粗代表相邻颜色越接近、越难被割断。')
   }${
    figure('gc-right', '(3) T-links 源汇倾向热力图（左） | (4) 全局最小割抠图结果与割线（右）', '黄线标出被最小割切断的边界 N-links；试着把 λ_smooth 调到 0.2 对比缺乏边界平滑项时的碎裂孤岛。')
   }</div><div class="result-strip" id="gc-info" aria-live="polite"></div>`
  );

  const leftCv = g(root, 'gc-left'), rightCv = g(root, 'gc-right');
  leftCv.classList.add('clickable');

  const S = 176, GAP = 12, PW = S * 2 + GAP, PH = S + 20;
  function drawBasePhoto(ctx, ox, oy, alpha = 1.0) {
   const tmp = ctx.createImageData(S, S);
   for (let y = 0; y < S; y++) {
    const sy = Math.min(CH - 1, Math.floor(y * CH / S));
    for (let x = 0; x < S; x++) {
     const sx = Math.min(CW - 1, Math.floor(x * CW / S));
     const p = (sy * CW + sx) * 4, q = (y * S + x) * 4;
     tmp.data[q]     = Math.round(cat.rgb[p] * alpha + 28 * (1 - alpha));
     tmp.data[q + 1] = Math.round(cat.rgb[p + 1] * alpha + 34 * (1 - alpha));
     tmp.data[q + 2] = Math.round(cat.rgb[p + 2] * alpha + 36 * (1 - alpha));
     tmp.data[q + 3] = 255;
    }
   }
   ctx.putImageData(tmp, ox, oy);
  }

  function update() {
   const lam = num(root, 'gc-smooth');
   const res = solveGraphCut(lam);
   const cs = S / GN;

   leftCv.width = PW; leftCv.height = PH;
   rightCv.width = PW; rightCv.height = PH;
   const lc = leftCv.getContext('2d'), rc = rightCv.getContext('2d');
   lc.fillStyle = '#fbfcfa'; lc.fillRect(0, 0, PW, PH);
   rc.fillStyle = '#fbfcfa'; rc.fillRect(0, 0, PW, PH);

   lc.font = '600 10.5px Microsoft YaHei, sans-serif'; lc.fillStyle = '#1c3039';
   lc.fillText('(1) 交互种子 (点击/拖拽涂画)', 4, 14);
   lc.fillText('(2) N-links 邻域边权重网', S + GAP + 4, 14);
   rc.font = '600 10.5px Microsoft YaHei, sans-serif'; rc.fillStyle = '#1c3039';
   rc.fillText('(3) T-links 源(红)/汇(蓝)倾向', 4, 14);
   rc.fillText('(4) 最大流—最小割全局分割', S + GAP + 4, 14);

   // Panel (1): Photo + grid + FG/BG seeds
   drawBasePhoto(lc, 0, 19, 0.92);
   for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const id = gy * GN + gx;
    if (seeds[id] === 1) {
     lc.fillStyle = 'rgba(235, 64, 52, 0.58)';
     lc.fillRect(gx * cs, 19 + gy * cs, cs, cs);
    } else if (seeds[id] === 2) {
     lc.fillStyle = 'rgba(45, 125, 220, 0.55)';
     lc.fillRect(gx * cs, 19 + gy * cs, cs, cs);
    }
    lc.strokeStyle = 'rgba(255,255,255,0.22)'; lc.lineWidth = 0.6;
    lc.strokeRect(gx * cs, 19 + gy * cs, cs, cs);
   }

   // Panel (2): Dimmed photo + N-links thickness proportional to affinity weight
   drawBasePhoto(lc, S + GAP, 19, 0.35);
   for (let e = 0; e < res.nEdges.length; e++) {
    const [u, v] = res.nEdges[e];
    const wNorm = res.nWeights[e] / Math.max(0.2, lam);
    const ux = (u % GN + 0.5) * cs + S + GAP, uy = Math.floor(u / GN + 0.5) * cs + 19;
    const vx = (v % GN + 0.5) * cs + S + GAP, vy = Math.floor(v / GN + 0.5) * cs + 19;
    lc.strokeStyle = `rgba(82, 225, 205, ${0.18 + 0.78 * wNorm})`;
    lc.lineWidth = 0.5 + 2.5 * wNorm;
    lc.beginPath(); lc.moveTo(ux, uy); lc.lineTo(vx, vy); lc.stroke();
   }

   // Panel (3): T-links heatmap (warm red = prefers Source S, cool blue = prefers Sink T)
   drawBasePhoto(rc, 0, 19, 0.45);
   for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const id = gy * GN + gx;
    const csVal = seeds[id] === 1 ? 1 : (seeds[id] === 2 ? 0 : res.capS[id] / (res.capS[id] + res.capT[id] + 1e-6));
    const r = Math.round(240 * csVal + 35 * (1 - csVal));
    const b = Math.round(45 * csVal + 235 * (1 - csVal));
    rc.fillStyle = `rgba(${r}, 75, ${b}, 0.58)`;
    rc.fillRect(gx * cs + 1, 19 + gy * cs + 1, cs - 2, cs - 2);
   }

   // Panel (4): Min-cut foreground extraction + bright yellow cut boundary lines!
   const outIm = rc.createImageData(S, S);
   for (let y = 0; y < S; y++) {
    const gy = Math.min(GN - 1, Math.floor(y / cs)), sy = Math.min(CH - 1, Math.floor(y * CH / S));
    for (let x = 0; x < S; x++) {
     const gx = Math.min(GN - 1, Math.floor(x / cs)), sx = Math.min(CW - 1, Math.floor(x * CW / S));
     const fg = res.isFG[gy * GN + gx] === 1;
     const p = (sy * CW + sx) * 4, q = (y * S + x) * 4;
     outIm.data[q]     = fg ? cat.rgb[p]     : Math.round(cat.rgb[p] * 0.22);
     outIm.data[q + 1] = fg ? cat.rgb[p + 1] : Math.round(cat.rgb[p + 1] * 0.24);
     outIm.data[q + 2] = fg ? cat.rgb[p + 2] : Math.round(cat.rgb[p + 2] * 0.30);
     outIm.data[q + 3] = 255;
    }
   }
   rc.putImageData(outIm, S + GAP, 19);
   // Draw yellow Min-Cut boundary segments between adjacent FG and BG cells!
   rc.strokeStyle = '#ffd166'; rc.lineWidth = 2.3;
   for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const u = gy * GN + gx;
    if (gx + 1 < GN && res.isFG[u] !== res.isFG[u + 1]) {
     const bx = S + GAP + (gx + 1) * cs;
     rc.beginPath(); rc.moveTo(bx, 19 + gy * cs); rc.lineTo(bx, 19 + (gy + 1) * cs); rc.stroke();
    }
    if (gy + 1 < GN && res.isFG[u] !== res.isFG[u + GN]) {
     const by = 19 + (gy + 1) * cs;
     rc.beginPath(); rc.moveTo(S + GAP + gx * cs, by); rc.lineTo(S + GAP + (gx + 1) * cs, by); rc.stroke();
    }
   }

   const fgCount = res.isFG.reduce((a, b) => a + b, 0);
   g(root, 'gc-info').innerHTML =
    `<strong>全局最小割求解完毕</strong>（$16\\times 16 = 256$ 节点网络）：最大流 $=$ 最小割总代价 <code>${fmt(res.maxFlow, 2)}</code>，` +
    `共切断 <strong>${res.cutEdges}</strong> 条跨边界细弱 <code>N-links</code>（右图黄线），提取前景块 <strong>${fgCount}</strong> / ${N} 格。`;
   if (window.renderMathInElement) window.renderMathInElement(g(root, 'gc-info'), {delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});
  }

  let painting = false;
  function paintAt(e) {
   const r = leftCv.getBoundingClientRect();
   const scale = Math.min(r.width / leftCv.width, r.height / leftCv.height);
   const ox = (r.width - scale * leftCv.width) / 2, oy = (r.height - scale * leftCv.height) / 2;
   const lx = (e.clientX - r.left - ox) / scale, ly = (e.clientY - r.top - oy) / scale - 19;
   if (lx < 0 || lx >= S || ly < 0 || ly >= S) return;
   const gx = C.clamp(Math.floor(lx / (S / GN)), 0, GN - 1);
   const gy = C.clamp(Math.floor(ly / (S / GN)), 0, GN - 1);
   const brush = value(root, 'gc-brush');
   const val = brush === 'fg' ? 1 : (brush === 'bg' ? 2 : 0);
   const id = gy * GN + gx;
   if (seeds[id] !== val) { seeds[id] = val; update(); }
  }
  leftCv.addEventListener('mousedown', e => { painting = true; paintAt(e); });
  window.addEventListener('mouseup', () => { painting = false; });
  leftCv.addEventListener('mousemove', e => { if (painting) paintAt(e); });

  onControls(root, update);
  ranges(root);
  update();
 };

 // ==================== 10-2.5 Ford-Fulkerson 增广路径分步推演 vs 无反向边朴素基线 ====================
 initializers['ford-fulkerson-lab'] = async section => {
  // Exact 6-node classroom network from CV lecture Slides 98-102:
  // Nodes: 0:s, 1:v1, 2:v2, 3:v3, 4:v4, 5:t
  // Edges:
  // 0: s->v1 (4), 1: s->v2 (2), 2: v1->v2 (1), 3: v1->v3 (2),
  // 4: v1->v4 (4), 5: v2->v4 (2), 6: v3->t (3), 7: v4->t (3)
  const nodes = [
   {id: 's',  lbl: 's',  x: 175, y: 36,  role: 'src'},
   {id: 'v1', lbl: 'v₁', x: 64,  y: 112, role: 'mid'},
   {id: 'v2', lbl: 'v₂', x: 286, y: 112, role: 'mid'},
   {id: 'v3', lbl: 'v₃', x: 64,  y: 214, role: 'mid'},
   {id: 'v4', lbl: 'v₄', x: 286, y: 214, role: 'mid'},
   {id: 't',  lbl: 't',  x: 175, y: 288, role: 'snk'}
  ];
  const baseEdges = [
   {u: 0, v: 1, cap: 4}, // 0: s -> v1
   {u: 0, v: 2, cap: 2}, // 1: s -> v2
   {u: 1, v: 2, cap: 1}, // 2: v1 -> v2
   {u: 1, v: 3, cap: 2}, // 3: v1 -> v3
   {u: 1, v: 4, cap: 4}, // 4: v1 -> v4
   {u: 2, v: 4, cap: 2}, // 5: v2 -> v4
   {u: 3, v: 5, cap: 3}, // 6: v3 -> t
   {u: 4, v: 5, cap: 3}  // 7: v4 -> t
  ];

  // 5 discrete pedagogical steps (initial state = step 0!)
  const steps = [
   {
    stdFlows:   [0, 0, 0, 0, 0, 0, 0, 0],
    naiveFlows: [0, 0, 0, 0, 0, 0, 0, 0],
    stdTotal: 0, naiveTotal: 0,
    stdPath: [], naivePath: [],
    note: '<strong>步骤 0 / 4（初始残差管网）</strong>：所有正向管道初始流量均为 $0$，剩余可用容量等于原始容量（该图真实全局最小割为切断 $v_1\\!\\to\\!v_3$ 与 $v_4\\!\\to\\!t$，容量 $2 + 3 = \\mathbf{5}$）。点击<strong>“下一步 ▶”</strong>开始推送第 1 条增广路径。'
   },
   {
    stdFlows:   [3, 0, 0, 0, 3, 0, 0, 3],
    naiveFlows: [3, 0, 0, 0, 3, 0, 0, 3],
    stdTotal: 3, naiveTotal: 3,
    stdPath:   [{e: 0, rev: false}, {e: 4, rev: false}, {e: 7, rev: false}],
    naivePath: [{e: 0, rev: false}, {e: 4, rev: false}, {e: 7, rev: false}],
    note: '<strong>步骤 1 / 4（第 1 条增广路：$s \\to v_1 \\to v_4 \\to t$，瓶颈 $\\Delta = \\min(4, 4, 3) = 3$）</strong>：两侧算法均灌入 $+3$ 流量，$v_4\\!\\to\\!t$ 满载饱和（$3/3$）。<strong>关键分歧埋下伏笔</strong>：左图自动登记了 3 条<strong>橙色虚线反向残差边</strong>（如 $v_4 \\dashrightarrow v_1$ 可退流容量 $3$），右图朴素基线则直接删去满载边且不留任何反向边。'
   },
   {
    stdFlows:   [4, 0, 0, 1, 3, 0, 1, 3],
    naiveFlows: [4, 0, 0, 1, 3, 0, 1, 3],
    stdTotal: 4, naiveTotal: 4,
    stdPath:   [{e: 0, rev: false}, {e: 3, rev: false}, {e: 6, rev: false}],
    naivePath: [{e: 0, rev: false}, {e: 3, rev: false}, {e: 6, rev: false}],
    note: '<strong>步骤 2 / 4（第 2 条增广路：$s \\to v_1 \\to v_3 \\to t$，瓶颈 $\\Delta = \\min(1, 2, 3) = 1$）</strong>：利用 $s\\!\\to\\!v_1$ 仅剩的 $1$ 单位容量灌入 $+1$ 流量，当前总流量均升至 $4$，此时左上咽喉管 $s\\!\\to\\!v_1$（$4/4$）与右下出口管 $v_4\\!\\to\\!t$（$3/3$）双双满载！下一步从唯一未满的 $s\\!\\to\\!v_2$ 出发会发生什么？'
   },
   {
    stdFlows:   [4, 1, 0, 2, 2, 1, 2, 3],
    naiveFlows: [4, 0, 0, 1, 3, 0, 1, 3],
    stdTotal: 5, naiveTotal: 4,
    stdPath:   [{e: 1, rev: false}, {e: 5, rev: false}, {e: 4, rev: true}, {e: 3, rev: false}, {e: 6, rev: false}],
    naiveDead: [0, 2, 4],
    naivePath: [],
    note: '<strong>步骤 3 / 4（反向边退流改道：$s \\to v_2 \\to v_4 \\dashrightarrow v_1 \\to v_3 \\to t$，瓶颈 $\\Delta = 1$）</strong>：<strong>右图朴素基线</strong>沿 $s\\!\\to\\!v_2\\!\\to\\!v_4$ 走到 $v_4$ 后无路可去，<strong>提前卡死在次优流量 $4$</strong>！而<strong>左图 Ford–Fulkerson</strong> 顺着反向边 $v_4 \\dashrightarrow v_1$ 退回 $1$ 单位流量（把 $v_1\\!\\to\\!v_4$ 从 $3/4$ 退为 $2/4$，腾出 $v_4\\!\\to\\!t$ 的 $1$ 个名额交给 $v_2$，同时把 $v_1$ 省下的 $1$ 单位水改道送往 $v_1\\!\\to\\!v_3\\!\\to\\!t$），总流量成功攀升至 <strong>$5$</strong>！'
   },
   {
    stdFlows:   [4, 1, 0, 2, 2, 1, 2, 3],
    naiveFlows: [4, 0, 0, 1, 3, 0, 1, 3],
    stdTotal: 5, naiveTotal: 4,
    stdPath: [], naivePath: [],
    showCut: true,
    naiveDead: [0, 2, 4],
    note: '<strong>步骤 4 / 4（算法收敛与全局最小割验证）</strong>：左图残差网中从 $s$ 仍可达的绿色顶点集为 $V_S = \\{s, v_1, v_2, v_4\\}$（经 $s\\!\\to\\!v_2\\!\\to\\!v_4\\!\\dashrightarrow\\!v_1$ 均还有残差），不可达集为 $V_T = \\{v_3, t\\}$；横跨两集合的两根正向管 $v_1\\!\\to\\!v_3$（$2/2$）与 $v_4\\!\\to\\!t$（$3/3$）全部 $100\\%$ 满载，金色虚线即<strong>全局最小割（容量 $2+3=5=$ 最大流）</strong>，而右图无反向边基线永久停留在错误次优解 $4$！'
   }
  ];

  let curStep = 0;
  const root = mount(section,
   `<div class="controls" style="align-items:flex-end;gap:12px">` +
    `<div style="display:flex;flex-direction:row;gap:8px;align-items:center;flex-wrap:nowrap">` +
     `<button type="button" id="ff-prev" style="white-space:nowrap">◀ 上一步</button>` +
     `<button type="button" id="ff-next" class="primary" style="white-space:nowrap">下一步 ▶</button>` +
    `</div>` +
    select('ff-step', '当前推演步骤', [
     ['0', '步骤 0：初始管网（总流量 0 vs 0）'],
     ['1', '步骤 1：增广路 ① s→v₁→v₄→t（+3，登记反向边）'],
     ['2', '步骤 2：增广路 ② s→v₁→v₃→t（+1，双管满载）'],
     ['3', '步骤 3：反向边 v₄⇢v₁ 退流改道（+1 破局 vs 死胡同卡死）'],
     ['4', '步骤 4：收敛终态与全局最小割验证（最大流 5 vs 次优 4）']
    ], '0') +
   `</div><div class="image-pair">${
    figure('ff-std', '标准 Ford–Fulkerson（保留橙色虚线反向退流边）', '标签 f / c 表示“当前流量 / 容量”；橙色弯虚线为反向残差边（可退流容量）。')
   }${
    figure('ff-naive', '不考虑反向边的朴素基线（满载即删边，无后悔药）', '一旦早期路径占满 v₄→t，水流在 v₄ 撞入死胡同，提前卡死在次优流量 4！')
   }</div><div class="result-strip" id="ff-info" aria-live="polite"></div>`
  );

  const stdCv = g(root, 'ff-std'), naiveCv = g(root, 'ff-naive');
  const prevBtn = g(root, 'ff-prev'), nextBtn = g(root, 'ff-next'), stepSel = g(root, 'ff-step');

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
   const ang = Math.atan2(y2 - y1, x2 - x1);
   ctx.save();
   ctx.fillStyle = color;
   ctx.beginPath();
   ctx.moveTo(x2, y2);
   ctx.lineTo(x2 - size * Math.cos(ang - 0.42), y2 - size * Math.sin(ang - 0.42));
   ctx.lineTo(x2 - size * Math.cos(ang + 0.42), y2 - size * Math.sin(ang + 0.42));
   ctx.closePath();
   ctx.fill();
   ctx.restore();
  }

  function renderGraph(cv, isStd, st) {
   const W = 350, H = 330, R = 18;
   cv.width = W; cv.height = H;
   const ctx = cv.getContext('2d');
   ctx.fillStyle = '#fbfcfa'; ctx.fillRect(0, 0, W, H);

   const flows = isStd ? st.stdFlows : st.naiveFlows;
   const activePath = isStd ? st.stdPath : st.naivePath;
   const totalFlow = isStd ? st.stdTotal : st.naiveTotal;

   // Header banner with live total flow badge
   ctx.fillStyle = isStd ? '#eaf5f2' : '#fbf0ec';
   ctx.fillRect(0, 0, W, 24);
   ctx.font = '700 11px Microsoft YaHei, Segoe UI, sans-serif';
   ctx.fillStyle = isStd ? '#145a55' : '#9c3d24';
   ctx.textAlign = 'center';
   const statusTag = (!isStd && curStep >= 3) ? `当前总流量 = ${totalFlow}（❌ 提前卡死，真值 5）`
                   : (isStd && curStep >= 3)  ? `当前总流量 = ${totalFlow}（✓ 抵达全局最大流 5）`
                   : `当前总流量 = ${totalFlow}`;
   ctx.fillText(statusTag, W / 2, 16);

   // Draw forward edges
   baseEdges.forEach((ed, ei) => {
    const pU = nodes[ed.u], pV = nodes[ed.v];
    const f = flows[ei], c = ed.cap, rem = c - f;
    const dx = pV.x - pU.x, dy = pV.y - pU.y, L = Math.hypot(dx, dy);
    const ux = dx / L, uy = dy / L;
    const sx = pU.x + ux * (R + 2), sy = pU.y + uy * (R + 2) + 8;
    const ex = pV.x - ux * (R + 4), ey = pV.y - uy * (R + 4) + 8;

    const onFwdPath = activePath.some(p => p.e === ei && !p.rev);
    const onDeadProbe = (!isStd && st.naiveDead && (
     (ed.u === 0 && ed.v === 2) || (ed.u === 2 && ed.v === 4)
    ));

    ctx.save();
    if (onFwdPath) {
     ctx.strokeStyle = '#178577'; ctx.lineWidth = 3.6;
    } else if (onDeadProbe) {
     ctx.strokeStyle = '#d62828'; ctx.lineWidth = 2.6; ctx.setLineDash([5, 3]);
    } else if (rem === 0) {
     ctx.strokeStyle = isStd ? '#b56576' : '#b8c2be';
     ctx.lineWidth = 2.0;
     if (!isStd) ctx.setLineDash([3, 3]);
    } else {
     ctx.strokeStyle = '#627972'; ctx.lineWidth = 1.9;
    }
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]);
    drawArrowHead(ctx, sx, sy, ex, ey, onFwdPath ? 8.5 : 7, ctx.strokeStyle);
    ctx.restore();

    // Draw Reverse Residual Edge in Ford-Fulkerson whenever f > 0!
    if (isStd && f > 0) {
     const onRevPath = activePath.some(p => p.e === ei && p.rev);
     const nx = -uy, ny = ux;
     const bend = (ei === 4) ? -22 : 18;
     const mx = (sx + ex) / 2 + nx * bend, my = (sy + ey) / 2 + ny * bend;
     const rsx = pV.x - ux * (R + 2) + nx * (bend * 0.25), rsy = pV.y - uy * (R + 2) + 8 + ny * (bend * 0.25);
     const rex = pU.x + ux * (R + 5) + nx * (bend * 0.25), rey = pU.y + uy * (R + 5) + 8 + ny * (bend * 0.25);

     ctx.save();
     ctx.strokeStyle = onRevPath ? '#e76f51' : 'rgba(224, 112, 48, 0.78)';
     ctx.lineWidth = onRevPath ? 3.4 : 1.5;
     ctx.setLineDash([4, 3]);
     ctx.beginPath(); ctx.moveTo(rsx, rsy); ctx.quadraticCurveTo(mx, my, rex, rey); ctx.stroke();
     ctx.setLineDash([]);
     drawArrowHead(ctx, mx, my, rex, rey, onRevPath ? 8.5 : 6.2, ctx.strokeStyle);
     if (onRevPath || ei === 4) {
      const lx = (rsx + 2 * mx + rex) / 4, ly = (rsy + 2 * my + rey) / 4;
      ctx.fillStyle = onRevPath ? '#d9480f' : '#c96432';
      ctx.font = (onRevPath ? '700 ' : '600 ') + '9.8px Microsoft YaHei, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(onRevPath ? `反向退流 1 (原退容 3)` : `退容 ${f}`, lx, ly - 3);
     }
     ctx.restore();
    }

    // Forward label pill "f / c"
    let lx = (sx + ex) / 2, ly = (sy + ey) / 2;
    if (ei === 2) ly -= 10;       // v1 -> v2 horizontal
    else if (ei === 4) { lx += 14; ly += 8; } // diagonal v1 -> v4
    else if (ei === 3) lx -= 18;  // left vertical v1 -> v3
    else if (ei === 5) lx += 18;  // right vertical v2 -> v4
    else if (ei === 0 || ei === 6) lx -= 14;
    else lx += 14;

    const txt = `${f}/${c}`;
    ctx.font = '700 10.2px Segoe UI, sans-serif';
    const tw = ctx.measureText(txt).width + 8;
    ctx.fillStyle = rem === 0 ? '#fde8ea' : (onFwdPath ? '#dff5f0' : '#ffffff');
    ctx.strokeStyle = rem === 0 ? '#d64550' : (onFwdPath ? '#178577' : '#cbd7d2');
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.rect(lx - tw / 2, ly - 8, tw, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = rem === 0 ? '#b01e28' : '#1d3238';
    ctx.textAlign = 'center';
    ctx.fillText(txt, lx, ly + 3);
   });

   // Draw Min-Cut curve on Step 4 (Standard FF) cutting (v1->v3) and (v4->t)
   if (isStd && st.showCut) {
    ctx.save();
    ctx.strokeStyle = '#e09f1f'; ctx.lineWidth = 3.0; ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(18, 168);
    ctx.bezierCurveTo(120, 168, 165, 258, 332, 262);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff8dc'; ctx.strokeStyle = '#d48c00'; ctx.lineWidth = 1.2;
    ctx.fillRect(114, 198, 132, 19); ctx.strokeRect(114, 198, 132, 19);
    ctx.fillStyle = '#8f5b00'; ctx.font = '700 10px Microsoft YaHei, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('全局最小割 = 2 + 3 = 5', 180, 211);
    ctx.restore();
   }

   // Draw Dead-end warning badge on Naive step >= 3
   if (!isStd && curStep >= 3) {
    ctx.save();
    ctx.fillStyle = '#fff0f0'; ctx.strokeStyle = '#d62828'; ctx.lineWidth = 1.3;
    ctx.fillRect(172, 160, 168, 22); ctx.strokeRect(172, 160, 168, 22);
    ctx.fillStyle = '#c1121f'; ctx.font = '700 10px Microsoft YaHei, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕ 在 v₄ 撞死胡同 (缺 v₄⇢v₁)', 256, 175);
    ctx.restore();
   }

   // Draw Nodes
   const reachVS = new Set([0, 1, 2, 4]);
   nodes.forEach((nd, ni) => {
    const ny = nd.y + 8;
    ctx.save();
    if (isStd && st.showCut) {
     ctx.fillStyle = reachVS.has(ni) ? '#d8f3dc' : '#ffe5ec';
     ctx.strokeStyle = reachVS.has(ni) ? '#1b7f5c' : '#c9184a';
    } else if (!isStd && curStep >= 3 && ni === 4) {
     ctx.fillStyle = '#ffe3e3'; ctx.strokeStyle = '#d62828';
    } else if (nd.role === 'src') {
     ctx.fillStyle = '#dff5f0'; ctx.strokeStyle = '#176d67';
    } else if (nd.role === 'snk') {
     ctx.fillStyle = '#fbe9e3'; ctx.strokeStyle = '#b55233';
    } else {
     ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3d5a68';
    }
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(nd.x, ny, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1c3039';
    ctx.font = '700 12.5px Segoe UI, Microsoft YaHei, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(nd.lbl, nd.x, ny + 4);
    ctx.restore();
   });
  }

  function syncUI() {
   stepSel.value = String(curStep);
   prevBtn.disabled = (curStep === 0);
   nextBtn.disabled = (curStep === steps.length - 1);
   const st = steps[curStep];
   renderGraph(stdCv, true, st);
   renderGraph(naiveCv, false, st);
   g(root, 'ff-info').innerHTML = st.note;
   if (window.renderMathInElement) {
    window.renderMathInElement(g(root, 'ff-info'), {delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});
   }
  }

  prevBtn.addEventListener('click', () => { if (curStep > 0) { curStep--; syncUI(); } });
  nextBtn.addEventListener('click', () => { if (curStep < steps.length - 1) { curStep++; syncUI(); } });
  stepSel.addEventListener('change', () => { curStep = Number(stepSel.value) || 0; syncUI(); });
  syncUI();
 };

 // ==================== 11-2.3 SIFT 原图与 DoG 像素地形对照及 Hessian 主曲率交互探索 ====================
 initializers['sift-hessian-curvature-lab'] = async section => {
  const N_PIX = 23, HALF = 11; // integer pixel grid [-11..11] x [-11..11]
  const STEP = 0.5, PAD_PIX = 11, R_SUB = Math.round((HALF + PAD_PIX) / STEP), M_SUB = 2 * R_SUB + 1;
  const TH_DEG = 25, TH = TH_DEG * Math.PI / 180, CT = Math.cos(TH), ST = Math.sin(TH);
  const SIG1 = 1.75, SIG2 = 1.75 * 1.6;
  const R_WIN = 3.0, Z_GAIN = 3.2;

  function erfApprox(x) {
   const s = x < 0 ? -1 : 1, ax = Math.abs(x);
   const t = 1 / (1 + 0.3275911 * ax);
   const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
   return s * y;
  }
  const smoothStep = t => 0.5 * (1 + erfApprox(t / 0.85));

  function rawImage(kind, x, y) {
   const u = x * CT + y * ST, v = -x * ST + y * CT;
   if (kind === 'edge') {
    const ramp = smoothStep(u);
    const undul = 0.11 * Math.exp(-0.5 * (v / 4.45) * (v / 4.45));
    return 0.10 + (0.78 + undul) * ramp;
   }
   if (kind === 'corner') {
    const edgeDist = (u + 3.6) - 2.15 * (Math.sqrt(v * v + 0.09) - 0.30);
    return 0.10 + 0.84 * smoothStep(edgeDist * 0.70);
   }
   if (kind === 'blob') {
    const r = Math.hypot(u / 1.05, v);
    return 0.10 + 0.85 * smoothStep(2.65 - r);
   }
   const r1 = Math.hypot(u / 1.15, v - 3.30), r2 = Math.hypot(u / 1.15, v + 3.30);
   return 0.10 + 0.85 * Math.min(1.0, smoothStep(2.60 - r1) + smoothStep(2.60 - r2));
  }

  function convSepSub(src, sigmaPix) {
   const sigSub = sigmaPix / STEP, rad = Math.ceil(sigSub * 3.5);
   const ker = new Float64Array(2 * rad + 1);
   let ks = 0;
   for (let k = -rad; k <= rad; k++) { const w = Math.exp(-0.5 * (k / sigSub) * (k / sigSub)); ker[k + rad] = w; ks += w; }
   for (let i = 0; i < ker.length; i++) ker[i] /= ks;
   const tmp = new Float64Array(M_SUB * M_SUB), out = new Float64Array(M_SUB * M_SUB);
   for (let r = 0; r < M_SUB; r++) {
    const rOff = r * M_SUB;
    for (let c = 0; c < M_SUB; c++) {
     let acc = 0;
     for (let k = -rad; k <= rad; k++) {
      const cc = c + k < 0 ? 0 : (c + k >= M_SUB ? M_SUB - 1 : c + k);
      acc += src[rOff + cc] * ker[k + rad];
     }
     tmp[rOff + c] = acc;
    }
   }
   for (let c = 0; c < M_SUB; c++) {
    for (let r = 0; r < M_SUB; r++) {
     let acc = 0;
     for (let k = -rad; k <= rad; k++) {
      const rr = r + k < 0 ? 0 : (r + k >= M_SUB ? M_SUB - 1 : r + k);
      acc += tmp[rr * M_SUB + c] * ker[k + rad];
     }
     out[r * M_SUB + c] = acc;
    }
   }
   return out;
  }

  function sampleBicubic(arr, x, y) {
   const fx = x / STEP + R_SUB, fy = y / STEP + R_SUB;
   const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
   const crm = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
   const cols = [0, 0, 0, 0];
   for (let j = 0; j < 4; j++) {
    const yy = Math.max(0, Math.min(M_SUB - 1, iy + j - 1)), off = yy * M_SUB;
    const c0 = Math.max(0, Math.min(M_SUB - 1, ix - 1)), c1 = Math.max(0, Math.min(M_SUB - 1, ix));
    const c2 = Math.max(0, Math.min(M_SUB - 1, ix + 1)), c3 = Math.max(0, Math.min(M_SUB - 1, ix + 2));
    cols[j] = crm(arr[off + c0], arr[off + c1], arr[off + c2], arr[off + c3], tx);
   }
   return crm(cols[0], cols[1], cols[2], cols[3], ty);
  }

  const SCENE_META = {
   edge:   { label: '① 狭长边缘：原图为陡峭斜坡 → DoG 化为狭长山脊与沟槽（r > 10，剔除 ✗）', isSaddle: false, shortOrig: '左暗右亮陡峭斜坡（无山峰）', shortDog: '一正一负狭长山脊与深沟' },
   corner: { label: '② 明亮角点：原图为尖角高台 → DoG 在角顶汇聚孤立椭圆峰（r < 10，保留 ✓）', isSaddle: false, shortOrig: '暗底上的明亮尖角高台', shortDog: '角顶内侧汇聚孤立椭圆正峰' },
   blob:   { label: '③ 圆对称斑点：原图为圆形亮斑 → DoG 中心耸起对称圆锥峰（r ≈ 1，保留 ✓）', isSaddle: false, shortOrig: '暗底中央的圆形亮斑', shortDog: '中心耸起圆锥高峰（外环浅负槽）' },
   saddle: { label: '④ 过渡鞍点：原图为双亮斑窄桥 → DoG 垭口呈一正一负马鞍面（Det(H) < 0，剔除 ✗）', isSaddle: true, shortOrig: '两个相邻亮斑之间的桥接区', shortDog: '两座正峰之间的马鞍形垭口' }
  };

  function buildScene(key) {
   const meta = SCENE_META[key];
   const subI = new Float64Array(M_SUB * M_SUB);
   for (let ir = 0; ir < M_SUB; ir++) {
    const y = (ir - R_SUB) * STEP;
    for (let ic = 0; ic < M_SUB; ic++) subI[ir * M_SUB + ic] = rawImage(key, (ic - R_SUB) * STEP, y);
   }
   const g1 = convSepSub(subI, SIG1), g2 = convSepSub(subI, SIG2);
   const subD = new Float64Array(M_SUB * M_SUB);
   for (let i = 0; i < subD.length; i++) subD[i] = g1[i] - g2[i];

   // Discrete 23x23 pixel grids + 24x24 shared corner vertex grids (watertight in 3D, exact pixel squares at 90° sky view!)
   const pixI = new Float64Array(N_PIX * N_PIX), pixD = new Float64Array(N_PIX * N_PIX);
   for (let r = 0; r < N_PIX; r++) {
    const py = r - HALF;
    for (let c = 0; c < N_PIX; c++) {
     const px = c - HALF;
     const idxSub = Math.round(py / STEP + R_SUB) * M_SUB + Math.round(px / STEP + R_SUB);
     pixI[r * N_PIX + c] = subI[idxSub];
     pixD[r * N_PIX + c] = subD[idxSub];
    }
   }
   const NV = N_PIX + 1;
   const vertI = new Float64Array(NV * NV), vertD = new Float64Array(NV * NV);
   for (let vr = 0; vr < NV; vr++) {
    for (let vc = 0; vc < NV; vc++) {
     let sumI = 0, sumD = 0, cnt = 0;
     for (let dr = -1; dr <= 0; dr++) {
      const pr = vr + dr;
      if (pr < 0 || pr >= N_PIX) continue;
      for (let dc = -1; dc <= 0; dc++) {
       const pc = vc + dc;
       if (pc < 0 || pc >= N_PIX) continue;
       sumI += pixI[pr * N_PIX + pc];
       sumD += pixD[pr * N_PIX + pc];
       cnt++;
      }
     }
     vertI[vr * NV + vc] = sumI / cnt;
     vertD[vr * NV + vc] = sumD / cnt;
    }
   }

   // Locate exact stationary point ★ = (xs, ys) along symmetry axis v = 0
   let ustar = 0;
   if (key !== 'blob' && key !== 'saddle') {
    let bestD = -1e9;
    for (let k = -500; k <= 500; k++) {
     const uu = k * 0.01, val = sampleBicubic(subD, uu * CT, uu * ST);
     if (val > bestD) { bestD = val; ustar = uu; }
    }
   }
   const xs = ustar * CT, ys = ustar * ST;
   const evalZ = (lx, ly) => Z_GAIN * sampleBicubic(subD, xs + R_WIN * lx, ys + R_WIN * ly);
   const h = 0.06, z0 = evalZ(0, 0);
   const dxx = (evalZ(h, 0) + evalZ(-h, 0) - 2 * z0) / (h * h);
   const dyy = (evalZ(0, h) + evalZ(0, -h) - 2 * z0) / (h * h);
   const dxy = (evalZ(h, h) - evalZ(h, -h) - evalZ(-h, h) + evalZ(-h, -h)) / (4 * h * h);
   const tr = dxx + dyy, det = dxx * dyy - dxy * dxy;
   const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det));
   const k1 = 0.5 * (-tr + disc), k2 = 0.5 * (-tr - disc);
   const alpha = k1 >= k2 ? k1 : k2, beta = k1 >= k2 ? k2 : k1;

   let zLocalMin = z0, zLocalMax = z0;
   for (let i = -8; i <= 8; i++) {
    for (let j = -8; j <= 8; j++) {
     const zz = evalZ((i / 8) * 1.25, (j / 8) * 1.25);
     if (zz < zLocalMin) zLocalMin = zz;
     if (zz > zLocalMax) zLocalMax = zz;
    }
   }
   return {
    key, label: meta.label, isSaddle: meta.isSaddle, shortOrig: meta.shortOrig, shortDog: meta.shortDog,
    thetaDeg: TH_DEG, subI, subD, pixI, pixD, vertI, vertD,
    xs, ys, evalZ, z0, zLocalMin, zLocalMax, dxx, dxy, dyy, alpha, beta
   };
  }

  const SCENES = {
   edge: buildScene('edge'),
   corner: buildScene('corner'),
   blob: buildScene('blob'),
   saddle: buildScene('saddle')
  };

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('shc-case', '考察场景与候选点 ★ 位置', [
    ['edge', SCENES.edge.label],
    ['corner', SCENES.corner.label],
    ['blob', SCENES.blob.label],
    ['saddle', SCENES.saddle.label]
   ], 'edge') +
   range('shc-phi', '截平面旋转角 φ（°）', 0, 180, 1, 25) +
   `<div style="display:flex;gap:6px;flex-wrap:wrap">` +
   `<button id="shc-sky" type="button">⬇ 从天空俯视（看像素图）</button>` +
   `<button id="shc-play" type="button" class="primary">▶ 自动旋转截面</button>` +
   `<button id="shc-align" type="button">对齐主曲率方向</button>` +
   `</div></div>` +
   `<div class="image-pair">` +
   figure('shc-orig-terrain', '① 原图灰度地形图 I(x, y)（像素网格填色）', '每个网格填涂该像素的原图灰度并按亮度隆起；垂直向下俯视即为二维原像素图（拖拽顶图可同步调节俯仰视角）。') +
   figure('shc-dog-terrain', '② 高斯差分地形图 DoG D(x, y)（像素网格填色）', '展示细尺度减粗尺度 [G(σ)−G(kσ)]*I（与粗减细仅差整体正负号，海森比值完全相同；中灰为 0，亮白为正峰/山脊，深黑为负沟槽）。虚线框内 ★ 放大至下方三图。') +
   `</div>` +
   `<div class="image-triple">` +
   figure('shc-3d', '③ ★ 处局部 DoG 放大曲面与正交双截平面', '红面 Π(φ) 与蓝面 Π(φ+90°) 均过考察点 ★ 的法线 n 且互相垂直（支持拖拽微调视角）。') +
   figure('shc-prof', '④ 两条正交法截线展开剖面与密切曲率圆', '实线为两平面截出的 DoG 剖面曲线，虚线圆为 ★ 处的密切曲率圆（曲率越大，曲率圆越小）。') +
   figure('shc-curv', '⑤ 法曲率 κ(φ) 随旋转角变化与 Hessian 判据', '红点为 κ(φ)，蓝点为正交方向 κ(φ+90°)，水平虚线标出两主曲率 α 与 β。') +
   `</div>` +
   `<div class="result-strip" id="shc-info"></div>`
  );

  const cvOrig = g(root, 'shc-orig-terrain'), cvDog = g(root, 'shc-dog-terrain');
  const cv3d = g(root, 'shc-3d'), cvProf = g(root, 'shc-prof'), cvCurv = g(root, 'shc-curv');
  cvOrig.width = 460; cvOrig.height = 302;
  cvDog.width = 460; cvDog.height = 302;
  cv3d.width = 360; cv3d.height = 290;
  cvProf.width = 360; cvProf.height = 290;
  cvCurv.width = 360; cvCurv.height = 290;
  for (const cv of [cvOrig, cvDog, cv3d]) {
   cv.style.cursor = 'grab';
   cv.style.touchAction = 'none';
  }

  const OBLIQUE_YAW = -0.56, OBLIQUE_ELEV = 0.62;
  let topYaw = OBLIQUE_YAW, topElev = OBLIQUE_ELEV, skyAnimId = 0;
  let yaw = -0.62, pitch = 0.52;
  let dragTarget = '', lastX = 0, lastY = 0;
  let playing = false, rafId = 0, lastTs = 0, phiFloat = 25;

  const isSkyView = () => topElev > Math.PI / 2 - 0.035 && Math.abs(topYaw) < 0.05;
  function syncSkyBtn() {
   g(root, 'shc-sky').textContent = isSkyView() ? '⛰ 恢复斜视（看三维地形）' : '⬇ 从天空俯视（看像素图）';
  }

  // Downward bending curvature kappa(phi) = -d^2 z / ds^2 at ★ (exact directional derivative of Hessian)
  function evalKappa(phiDeg, sc) {
   const rad = phiDeg * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
   return -(sc.dxx * ca * ca + 2 * sc.dxy * ca * sa + sc.dyy * sa * sa);
  }

  // Orthographic projection for top pixel-grid terrains: at topElev = pi/2 & topYaw = 0, collapses strictly to 2D pixel grid!
  function makeTopProjector(W, H, zRef) {
   const cy = Math.cos(topYaw), sy = Math.sin(topYaw);
   const ce = Math.cos(topElev), se = Math.sin(topElev);
   const cellPx = 10.1;
   const cx = W * 0.50, midY = H * 0.515;
   return (gx, gy, gz) => {
    const rx = gx * cy - gy * sy;
    const ry = gx * sy + gy * cy;
    return {
     sx: cx + rx * cellPx,
     sy: midY + (ry * se - (gz - zRef) * ce) * cellPx,
     closeness: ry * ce + gz * se
    };
   };
  }

  function dogToGray(dVal) {
   // Map D=0 -> 128 mid-gray, D>0 -> bright white, D<0 -> dark charcoal
   const norm = Math.tanh(dVal / 0.115);
   return Math.max(10, Math.min(252, Math.round(128 + norm * 122)));
  }

  function drawTopTerrain(cv, sc, mode, phiDeg) {
   const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   const isOrig = mode === 'orig';
   const zScale = isOrig ? 8.0 : 33.0;
   const zRef = isOrig ? 3.8 : 1.5;
   const proj = makeTopProjector(W, H, zRef);
   const vert = isOrig ? sc.vertI : sc.vertD;
   const pix = isOrig ? sc.pixI : sc.pixD;
   const NV = N_PIX + 1;
   const ce = Math.cos(topElev); // 0 at vertical sky view, ~0.81 at oblique 3D view

   // Optional D = 0 zero-elevation perimeter frame in oblique DoG mode
   if (!isOrig && ce > 0.04) {
    const b0 = proj(-HALF - 0.5, -HALF - 0.5, 0), b1 = proj(HALF + 0.5, -HALF - 0.5, 0);
    const b2 = proj(HALF + 0.5, HALF + 0.5, 0), b3 = proj(-HALF - 0.5, HALF + 0.5, 0);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.50)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(b0.sx, b0.sy); ctx.lineTo(b1.sx, b1.sy);
    ctx.lineTo(b2.sx, b2.sy); ctx.lineTo(b3.sx, b3.sy);
    ctx.closePath(); ctx.stroke();
    ctx.restore();
   }

   // Build 23x23 pixel-grid terrain quads
   const cells = new Array(N_PIX * N_PIX);
   let idx = 0;
   for (let r = 0; r < N_PIX; r++) {
    const y0 = r - HALF - 0.5, y1 = y0 + 1;
    for (let c = 0; c < N_PIX; c++) {
     const x0 = c - HALF - 0.5, x1 = x0 + 1;
     const z00 = vert[r * NV + c] * zScale, z10 = vert[r * NV + c + 1] * zScale;
     const z11 = vert[(r + 1) * NV + c + 1] * zScale, z01 = vert[(r + 1) * NV + c] * zScale;
     const p00 = proj(x0, y0, z00), p10 = proj(x1, y0, z10), p11 = proj(x1, y1, z11), p01 = proj(x0, y1, z01);
     const rawVal = pix[r * N_PIX + c];
     let baseG = isOrig ? Math.round(C.clamp(rawVal, 0, 1) * 255) : dogToGray(rawVal);
     // Subtle slope shading ONLY when tilted in 3D (vanishes to 0 at 90° sky view so sky view is 100% pure pixel intensity!)
     if (ce > 0.01) {
      const dzx = (z10 + z11 - z00 - z01) * 0.5, dzy = (z01 + z11 - z00 - z10) * 0.5;
      const shade = C.clamp((-dzx * 0.45 - dzy * 0.35) * 6.5 * ce, -16, 16);
      baseG = Math.round(C.clamp(baseG + shade, 6, 253));
     }
     cells[idx++] = {
      p00, p10, p11, p01,
      closeness: 0.25 * (p00.closeness + p10.closeness + p11.closeness + p01.closeness),
      gray: baseG
     };
    }
   }
   cells.sort((a, b) => a.closeness - b.closeness);

   const gridAlpha = 0.24 + 0.14 * (1 - ce);
   for (let i = 0; i < cells.length; i++) {
    const q = cells[i], gv = q.gray;
    ctx.fillStyle = `rgb(${gv},${gv},${gv})`;
    ctx.strokeStyle = gv > 145 ? `rgba(52, 70, 63, ${gridAlpha.toFixed(2)})` : `rgba(210, 222, 216, ${(gridAlpha * 0.85).toFixed(2)})`;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(q.p00.sx, q.p00.sy);
    ctx.lineTo(q.p10.sx, q.p10.sy);
    ctx.lineTo(q.p11.sx, q.p11.sy);
    ctx.lineTo(q.p01.sx, q.p01.sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
   }

   // Surface height sampler for draping the local inspection window & ★ pin cleanly over the terrain
   const surfZ = (x, y) => sampleBicubic(isOrig ? sc.subI : sc.subD, x, y) * zScale + 0.12 * ce;

   // Dashed local zoom window [xs - R_WIN, xs + R_WIN] x [ys - R_WIN, ys + R_WIN]
   const segs = 12;
   const corners = [[-R_WIN, -R_WIN], [R_WIN, -R_WIN], [R_WIN, R_WIN], [-R_WIN, R_WIN], [-R_WIN, -R_WIN]];
   ctx.save();
   ctx.setLineDash([4, 3]);
   ctx.strokeStyle = '#f59e0b';
   ctx.lineWidth = 1.9;
   ctx.beginPath();
   let started = false;
   for (let e = 0; e < 4; e++) {
    const [ax, ay] = corners[e], [bx, by] = corners[e + 1];
    for (let k = 0; k <= segs; k++) {
     if (e > 0 && k === 0) continue;
     const t = k / segs, xx = sc.xs + ax + (bx - ax) * t, yy = sc.ys + ay + (by - ay) * t;
     const pt = proj(xx, yy, surfZ(xx, yy));
     if (!started) { ctx.moveTo(pt.sx, pt.sy); started = true; } else ctx.lineTo(pt.sx, pt.sy);
    }
   }
   ctx.stroke();
   ctx.restore();

   // On DoG terrain, also draw the two rotating orthogonal section traces inside the zoom box!
   if (!isOrig) {
    for (const [ang, col] of [[phiDeg + 90, '#2563eb'], [phiDeg, '#dc2626']]) {
     const rad = ang * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
     ctx.strokeStyle = col;
     ctx.lineWidth = 2.2;
     ctx.beginPath();
     for (let k = -10; k <= 10; k++) {
      const s = (k / 10) * (R_WIN * 0.95);
      const xx = sc.xs + s * ca, yy = sc.ys + s * sa;
      const pt = proj(xx, yy, surfZ(xx, yy) + 0.08 * ce);
      if (k === -10) ctx.moveTo(pt.sx, pt.sy); else ctx.lineTo(pt.sx, pt.sy);
     }
     ctx.stroke();
    }
   }

   // Candidate inspection point ★
   const pStar = proj(sc.xs, sc.ys, surfZ(sc.xs, sc.ys) + 0.18 * ce);
   ctx.fillStyle = '#dc2626';
   ctx.strokeStyle = '#ffffff';
   ctx.lineWidth = 1.8;
   ctx.beginPath();
   ctx.arc(pStar.sx, pStar.sy, 4.6, 0, Math.PI * 2);
   ctx.fill();
   ctx.stroke();

   // Top-left status badge & top-right scene feature tag
   const elevDeg = Math.round(topElev * 180 / Math.PI);
   ctx.font = 'bold 11.2px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#1c3039';
   ctx.fillText(elevDeg >= 88 ? `视角：天空垂直俯视 (90° 二维像素图)` : `视角：斜视三维地形 (俯仰 ${elevDeg}°)`, 12, 19);
   ctx.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#0f5f58';
   ctx.fillText(isOrig ? `形态：${sc.shortOrig}` : `响应：${sc.shortDog}`, 12, 36);

   // Bottom compact grayscale legend bar
   const barW = 112, barH = 8, barX = W - barW - 14, barY = H - 19;
   const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
   grad.addColorStop(0, 'rgb(12,12,12)');
   grad.addColorStop(0.5, 'rgb(128,128,128)');
   grad.addColorStop(1, 'rgb(250,250,250)');
   ctx.fillStyle = grad;
   ctx.fillRect(barX, barY, barW, barH);
   ctx.strokeStyle = '#94a3b8';
   ctx.lineWidth = 0.8;
   ctx.strokeRect(barX, barY, barW, barH);
   ctx.font = '10.2px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#52655d';
   ctx.textAlign = 'right';
   ctx.fillText(isOrig ? '黑 0 (低) → 白 255 (高)' : '负槽 (<0) · 中灰 0 · 正峰 (>0)', barX - 7, barY + 7.5);
   ctx.textAlign = 'left';
   ctx.fillStyle = '#b45309';
   ctx.fillText('橙色虚线框 + 红点 ★：下方放大考察邻域', 12, H - 11.5);
  }

  // Smooth local DoG surface z(lx, ly) on [-L, L]^2 directly zoomed from ★ in Top-Right DoG terrain!
  const L = 1.25;
  function proj3D(x, y, z, zCenter) {
   const zShift = z - zCenter;
   const cy = Math.cos(yaw), sy = Math.sin(yaw);
   const cp = Math.cos(pitch), sp = Math.sin(pitch);
   const x1 = x * cy - y * sy;
   const y1 = x * sy + y * cy;
   const y2 = y1 * cp - zShift * sp;
   const z2 = y1 * sp + zShift * cp;
   const scale = 108 * (3.6 / (3.6 + y2 * 0.40));
   return {
    sx: cv3d.width * 0.50 + x1 * scale,
    sy: cv3d.height * 0.56 - z2 * scale,
    depth: y2
   };
  }

  function draw3DPanel(sc, phiDeg) {
   const ctx = cv3d.getContext('2d');
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, cv3d.width, cv3d.height);

   const zCenter = 0.5 * (sc.zLocalMin + sc.z0);
   const span = Math.max(0.35, sc.zLocalMax - sc.zLocalMin);

   // 1. Painter's algorithm surface mesh quads (colored consistently with DoG grayscale + subtle warm teal tint)
   const N = 22, step = (2 * L) / N, quads = [];
   for (let i = 0; i < N; i++) {
    const x0 = -L + i * step, x1 = x0 + step;
    for (let j = 0; j < N; j++) {
     const y0 = -L + j * step, y1 = y0 + step;
     const z00 = sc.evalZ(x0, y0), z10 = sc.evalZ(x1, y0), z11 = sc.evalZ(x1, y1), z01 = sc.evalZ(x0, y1);
     const p00 = proj3D(x0, y0, z00, zCenter), p10 = proj3D(x1, y0, z10, zCenter);
     const p11 = proj3D(x1, y1, z11, zCenter), p01 = proj3D(x0, y1, z01, zCenter);
     const zm = 0.25 * (z00 + z10 + z11 + z01);
     quads.push({
      pts: [p00, p10, p11, p01],
      depth: 0.25 * (p00.depth + p10.depth + p11.depth + p01.depth),
      zm
     });
    }
   }
   quads.sort((a, b) => b.depth - a.depth);
   for (const q of quads) {
    const t = C.clamp((q.zm - sc.zLocalMin) / span, 0, 1);
    const rr = Math.round(226 - 88 * (1 - t));
    const gg = Math.round(234 - 76 * (1 - t));
    const bb = Math.round(228 - 62 * (1 - t));
    ctx.fillStyle = `rgba(${rr},${gg},${bb},0.88)`;
    ctx.strokeStyle = 'rgba(72, 94, 86, 0.26)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
    ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
    ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
    ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
   }

   // 2. Draw two mutually perpendicular translucent vertical planes passing through normal n
   const zTop = Math.max(sc.zLocalMax, sc.z0) + 0.36, zBot = sc.zLocalMin - 0.14, R_PLANE = L * 0.96;
   function drawNormalPlane(angDeg, fillCol, strokeCol) {
    const rad = angDeg * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
    const c1 = proj3D(-R_PLANE * ca, -R_PLANE * sa, zBot, zCenter);
    const c2 = proj3D(R_PLANE * ca, R_PLANE * sa, zBot, zCenter);
    const c3 = proj3D(R_PLANE * ca, R_PLANE * sa, zTop, zCenter);
    const c4 = proj3D(-R_PLANE * ca, -R_PLANE * sa, zTop, zCenter);
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(c1.sx, c1.sy); ctx.lineTo(c2.sx, c2.sy);
    ctx.lineTo(c3.sx, c3.sy); ctx.lineTo(c4.sx, c4.sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
   }
   drawNormalPlane(phiDeg + 90, 'rgba(37, 99, 235, 0.14)', 'rgba(37, 99, 235, 0.55)');
   drawNormalPlane(phiDeg, 'rgba(225, 65, 52, 0.15)', 'rgba(225, 65, 52, 0.60)');

   // 3. Draw the two bold 3D intersection curves on the zoomed DoG surface
   function drawSectionCurve3D(angDeg, color) {
    const rad = angDeg * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    const M = 64;
    for (let k = 0; k <= M; k++) {
     const s = -R_PLANE + (2 * R_PLANE * k) / M;
     const x = s * ca, y = s * sa, z = sc.evalZ(x, y);
     const pt = proj3D(x, y, z, zCenter);
     if (k === 0) ctx.moveTo(pt.sx, pt.sy); else ctx.lineTo(pt.sx, pt.sy);
    }
    ctx.stroke();
   }
   drawSectionCurve3D(phiDeg + 90, '#1d4ed8');
   drawSectionCurve3D(phiDeg, '#dc2626');

   // 4. Vertical surface normal vector n at ★
   const pBase = proj3D(0, 0, zBot, zCenter), pApex = proj3D(0, 0, sc.z0, zCenter), pTip = proj3D(0, 0, zTop + 0.10, zCenter);
   ctx.save();
   ctx.setLineDash([3, 3]);
   ctx.strokeStyle = '#334155';
   ctx.lineWidth = 1.2;
   ctx.beginPath(); ctx.moveTo(pBase.sx, pBase.sy); ctx.lineTo(pApex.sx, pApex.sy); ctx.stroke();
   ctx.restore();

   ctx.strokeStyle = '#0f172a';
   ctx.lineWidth = 2.0;
   ctx.beginPath(); ctx.moveTo(pApex.sx, pApex.sy); ctx.lineTo(pTip.sx, pTip.sy); ctx.stroke();
   ctx.fillStyle = '#0f172a';
   ctx.beginPath();
   ctx.moveTo(pTip.sx, pTip.sy - 3);
   ctx.lineTo(pTip.sx - 4, pTip.sy + 5);
   ctx.lineTo(pTip.sx + 4, pTip.sy + 5);
   ctx.closePath(); ctx.fill();
   ctx.font = 'bold 12px Segoe UI, sans-serif';
   ctx.fillText('法线 n', pTip.sx + 7, pTip.sy + 4);

   ctx.fillStyle = '#dc2626';
   ctx.strokeStyle = '#ffffff';
   ctx.lineWidth = 2.0;
   ctx.beginPath(); ctx.arc(pApex.sx, pApex.sy, 4.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

   ctx.font = '11.5px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#dc2626';
   ctx.fillText(`━ 截线 ① (φ = ${phiDeg}°)`, 10, 18);
   ctx.fillStyle = '#1d4ed8';
   ctx.fillText(`━ 正交截线 ② (φ+90° = ${(phiDeg + 90) % 180}°)`, 10, 35);
  }

  function drawProfilePanel(sc, phiDeg) {
   const ctx = cvProf.getContext('2d');
   const W = cvProf.width, H = cvProf.height;
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   // Equal-scale 2D coordinate frame (s, z) so osculating circles are true geometric circles!
   const cx = W * 0.50, z0 = sc.z0;
   const scale = 96;
   const apexY = sc.isSaddle ? H * 0.52 : H * 0.40;
   const toX = s => cx + s * scale;
   const toY = z => apexY - (z - z0) * scale;

   ctx.strokeStyle = '#e3ebe6';
   ctx.lineWidth = 1;
   for (let gVal = -1.5; gVal <= 1.5; gVal += 0.5) {
    ctx.beginPath(); ctx.moveTo(toX(gVal), 16); ctx.lineTo(toX(gVal), H - 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, apexY + gVal * scale); ctx.lineTo(W - 18, apexY + gVal * scale); ctx.stroke();
   }
   ctx.strokeStyle = '#94a3b8';
   ctx.lineWidth = 1.1;
   ctx.beginPath(); ctx.moveTo(20, apexY); ctx.lineTo(W - 20, apexY); ctx.stroke();
   ctx.beginPath(); ctx.moveTo(cx, 18); ctx.lineTo(cx, H - 22); ctx.stroke();

   const k1 = evalKappa(phiDeg, sc), k2 = evalKappa(phiDeg + 90, sc);

   ctx.save();
   ctx.beginPath(); ctx.rect(14, 14, W - 28, H - 36); ctx.clip();

   function drawOsculatingCircle(kappa, color) {
    if (Math.abs(kappa) < 0.025) {
     ctx.save();
     ctx.setLineDash([5, 4]);
     ctx.strokeStyle = color;
     ctx.lineWidth = 1.4;
     ctx.beginPath(); ctx.moveTo(20, apexY); ctx.lineTo(W - 20, apexY); ctx.stroke();
     ctx.restore();
     return;
    }
    const R = 1.0 / Math.abs(kappa);
    const centerZ = kappa > 0 ? (z0 - R) : (z0 + R);
    const py = toY(centerZ), pr = R * scale;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(cx, py, Math.min(pr, 9000), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
   }

   drawOsculatingCircle(k2, 'rgba(29, 78, 216, 0.52)');
   drawOsculatingCircle(k1, 'rgba(220, 38, 38, 0.55)');

   function draw2DSection(angDeg, color) {
    const rad = angDeg * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const M = 80, S_MAX = 1.24;
    for (let i = 0; i <= M; i++) {
     const s = -S_MAX + (2 * S_MAX * i) / M;
     const z = sc.evalZ(s * ca, s * sa);
     const px = toX(s), py = toY(z);
     if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
   }
   draw2DSection(phiDeg + 90, '#1d4ed8');
   draw2DSection(phiDeg, '#dc2626');
   ctx.restore();

   ctx.fillStyle = '#dc2626';
   ctx.strokeStyle = '#ffffff';
   ctx.lineWidth = 2.0;
   ctx.beginPath(); ctx.arc(cx, apexY, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

   ctx.font = '11.5px Segoe UI, Microsoft YaHei, sans-serif';
   const r1Str = Math.abs(k1) < 0.025 ? '∞' : fmt(1 / Math.abs(k1), 2);
   const r2Str = Math.abs(k2) < 0.025 ? '∞' : fmt(1 / Math.abs(k2), 2);
   ctx.fillStyle = '#dc2626';
   ctx.fillText(`截线 ①: κ(φ) = ${fmt(k1, 2)} (曲率圆半径 R₁ = ${r1Str})`, 16, 24);
   ctx.fillStyle = '#1d4ed8';
   ctx.fillText(`截线 ②: κ(φ+90°) = ${fmt(k2, 2)} (半径 R₂ = ${r2Str})`, 16, 42);
   ctx.fillStyle = '#566860';
   ctx.font = '10.8px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.textAlign = 'center';
   ctx.fillText('横轴：截面内水平距离 s ｜ 虚线圆：★ 处密切曲率圆 R = 1/|κ|', W / 2, H - 7);
   ctx.textAlign = 'left';
  }

  function drawCurvatureChart(sc, phiDeg) {
   const ctx = cvCurv.getContext('2d');
   const W = cvCurv.width, H = cvCurv.height;
   ctx.fillStyle = '#fbfcfa';
   ctx.fillRect(0, 0, W, H);

   const padL = 44, padR = 18, padT = 26, padB = 82;
   const pw = W - padL - padR, ph = H - padT - padB;
   const kMin = sc.isSaddle ? -2.30 : -0.18;
   const kMax = sc.isSaddle ? 1.50 : 2.15;
   const toY = k => padT + (1 - (k - kMin) / (kMax - kMin)) * ph;

   ctx.fillStyle = '#ffffff';
   ctx.strokeStyle = '#cbd6ce';
   ctx.lineWidth = 1;
   ctx.fillRect(padL, padT, pw, ph);
   ctx.strokeRect(padL, padT, pw, ph);

   const yZero = toY(0);
   ctx.strokeStyle = '#94a3b8';
   ctx.lineWidth = 1;
   ctx.beginPath(); ctx.moveTo(padL, yZero); ctx.lineTo(padL + pw, yZero); ctx.stroke();

   function drawHRef(val, label, col) {
    const y = toY(val);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = col;
    ctx.font = 'bold 10.5px Segoe UI, sans-serif';
    ctx.fillText(label, padL + 5, y > padT + 14 ? y - 4 : y + 12);
   }
   drawHRef(sc.alpha, `主曲率 α = ${fmt(sc.alpha, 2)}`, '#b45309');
   drawHRef(sc.beta, `主曲率 β = ${fmt(sc.beta, 2)}`, '#0f766e');

   ctx.fillStyle = '#4f6159';
   ctx.font = '10px Segoe UI, sans-serif';
   ctx.textAlign = 'right';
   for (const tv of (sc.isSaddle ? [-2.0, -1.0, 0, 1.0] : [0, 0.5, 1.0, 1.5, 2.0])) {
    if (tv < kMin || tv > kMax) continue;
    ctx.fillText(tv.toFixed(1), padL - 5, toY(tv) + 3.5);
   }
   ctx.textAlign = 'center';
   for (const deg of [0, 45, 90, 135, 180]) {
    ctx.fillText(`${deg}°`, padL + (deg / 180) * pw, padT + ph + 14);
   }

   ctx.strokeStyle = '#1c3039';
   ctx.lineWidth = 2.0;
   ctx.beginPath();
   for (let d = 0; d <= 180; d++) {
    const xx = padL + (d / 180) * pw, yy = toY(evalKappa(d, sc));
    if (d === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
   }
   ctx.stroke();

   const d1 = ((phiDeg % 180) + 180) % 180, d2 = (d1 + 90) % 180;
   const k1 = evalKappa(d1, sc), k2 = evalKappa(d2, sc);
   for (const [d, k, col] of [[d2, k2, '#1d4ed8'], [d1, k1, '#dc2626']]) {
    const xx = padL + (d / 180) * pw, yy = toY(k);
    ctx.save();
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(xx, yZero); ctx.lineTo(xx, yy); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = col;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(xx, yy, 5.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   }

   const tr = sc.dxx + sc.dyy, det = sc.dxx * sc.dyy - sc.dxy * sc.dxy;
   const ratioVal = (tr * tr) / det;
   const retained = det > 0 && ratioVal < 12.1;

   const boxY = padT + ph + 22;
   ctx.fillStyle = retained ? '#ecf8f3' : '#fef2f2';
   ctx.strokeStyle = retained ? '#176d67' : '#dc2626';
   ctx.lineWidth = 1.2;
   ctx.fillRect(12, boxY, W - 24, 52);
   ctx.strokeRect(12, boxY, W - 24, 52);

   ctx.textAlign = 'left';
   ctx.font = '11px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = '#1c3039';
   ctx.fillText(`DoG Hessian H = [ ${fmt(sc.dxx, 2)} , ${fmt(sc.dxy, 2)} ; ${fmt(sc.dxy, 2)} , ${fmt(sc.dyy, 2)} ]`, 18, boxY + 18);
   const rStr = sc.beta > 0 ? `r = α/β = ${fmt(sc.alpha / sc.beta, 1)}` : 'α, β 异号';
   ctx.font = 'bold 11.2px Segoe UI, Microsoft YaHei, sans-serif';
   ctx.fillStyle = retained ? '#0f5f58' : '#b91c1c';
   const verdict = det <= 0
    ? `Det(H) = ${fmt(det, 2)} < 0 → 异号鞍点，剔除 ✗`
    : `Tr(H)²/Det(H) = ${fmt(ratioVal, 2)} ${retained ? '< 12.1 → 保留关键点 ✓' : '> 12.1 → 边缘点剔除 ✗'}`;
   ctx.fillText(`${rStr} ｜ ${verdict}`, 18, boxY + 39);
  }

  function render() {
   const sc = SCENES[value(root, 'shc-case')];
   const phiDeg = num(root, 'shc-phi');
   syncSkyBtn();
   drawTopTerrain(cvOrig, sc, 'orig', phiDeg);
   drawTopTerrain(cvDog, sc, 'dog', phiDeg);
   draw3DPanel(sc, phiDeg);
   drawProfilePanel(sc, phiDeg);
   drawCurvatureChart(sc, phiDeg);

   const k1 = evalKappa(phiDeg, sc), k2 = evalKappa(phiDeg + 90, sc);
   const tr = sc.dxx + sc.dyy, det = sc.dxx * sc.dyy - sc.dxy * sc.dxy;
   const ratioVal = (tr * tr) / det;
   if (sc.isSaddle) {
    g(root, 'shc-info').textContent =
     `原图→DoG 对照：原图为${sc.shortOrig}，经高斯差分后在中心 ★ 处形成${sc.shortDog}。` +
     `当前截面角 φ = ${phiDeg}°：κ(φ) = ${fmt(k1, 2)}，κ(φ+90°) = ${fmt(k2, 2)}；两主曲率一正一负（α = ${fmt(sc.alpha, 2)}, β = ${fmt(sc.beta, 2)}），Det(H) = ${fmt(det, 2)} < 0，不是局部极值，SIFT 直接剔除。`;
   } else {
    const r = sc.alpha / sc.beta;
    const retained = ratioVal < 12.1;
    g(root, 'shc-info').textContent =
     `原图→DoG 对照：原图为${sc.shortOrig}，经高斯差分后化为${sc.shortDog}。` +
     `在 DoG 考察点 ★ 处（φ = ${phiDeg}°）：κ(φ) = ${fmt(k1, 2)}，κ(φ+90°) = ${fmt(k2, 2)}（κ(φ)+κ(φ+90°) ≡ |Tr(H)| = ${fmt(Math.abs(tr), 2)} 恒定）。` +
     `主曲率比 r = α/β = ${fmt(r, 1)}，Tr(H)²/Det(H) = (r+1)²/r = ${fmt(ratioVal, 2)} ${retained ? '< 12.1（门限 r_th = 10），两个方向弯曲均显著，作为稳定关键点保留 ✓' : '> 12.1（门限 r_th = 10），顺 DoG 山脊延伸方向近乎水平直线，判定为不稳定边缘响应并剔除 ✗'}`;
   }
   root.dataset.ready = 'true';
  }

  // Smooth camera transition between oblique 3D terrain view and 90° sky-down 2D pixel view
  g(root, 'shc-sky').addEventListener('click', () => {
   if (skyAnimId) { cancelAnimationFrame(skyAnimId); skyAnimId = 0; }
   const toSky = !isSkyView();
   const y0 = topYaw, e0 = topElev;
   const y1 = toSky ? 0 : OBLIQUE_YAW, e1 = toSky ? Math.PI / 2 : OBLIQUE_ELEV;
   const tStart = performance.now(), dur = 380;
   function stepCam(now) {
    const u = Math.min(1, (now - tStart) / dur);
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    topYaw = y0 + (y1 - y0) * ease;
    topElev = e0 + (e1 - e0) * ease;
    render();
    if (u < 1) skyAnimId = requestAnimationFrame(stepCam);
    else skyAnimId = 0;
   }
   skyAnimId = requestAnimationFrame(stepCam);
  });

  function animLoop(ts) {
   if (!playing) return;
   if (!lastTs) lastTs = ts;
   const dt = Math.min(80, ts - lastTs);
   lastTs = ts;
   phiFloat = (phiFloat + dt * 0.036) % 180;
   g(root, 'shc-phi').value = Math.round(phiFloat) % 180;
   ranges(root);
   render();
   rafId = requestAnimationFrame(animLoop);
  }

  function stopAnim() {
   playing = false;
   if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
   g(root, 'shc-play').textContent = '▶ 自动旋转截面';
  }

  g(root, 'shc-play').addEventListener('click', () => {
   if (playing) { stopAnim(); return; }
   phiFloat = num(root, 'shc-phi');
   playing = true;
   lastTs = 0;
   g(root, 'shc-play').textContent = '⏸ 暂停旋转';
   rafId = requestAnimationFrame(animLoop);
  });

  g(root, 'shc-align').addEventListener('click', () => {
   stopAnim();
   const sc = SCENES[value(root, 'shc-case')];
   phiFloat = sc.thetaDeg;
   g(root, 'shc-phi').value = sc.thetaDeg;
   ranges(root);
   render();
  });

  function bindDrag(cv, kind) {
   cv.addEventListener('pointerdown', ev => {
    if (kind === 'top' && skyAnimId) { cancelAnimationFrame(skyAnimId); skyAnimId = 0; }
    dragTarget = kind;
    lastX = ev.clientX; lastY = ev.clientY;
    cv.style.cursor = 'grabbing';
    if (cv.setPointerCapture) cv.setPointerCapture(ev.pointerId);
   });
   cv.addEventListener('pointermove', ev => {
    if (dragTarget !== kind) return;
    const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
    lastX = ev.clientX; lastY = ev.clientY;
    if (kind === 'top') {
     topYaw -= dx * 0.011;
     topElev = C.clamp(topElev + dy * 0.009, 0.20, Math.PI / 2);
    } else {
     yaw += dx * 0.011;
     pitch = C.clamp(pitch + dy * 0.009, 0.15, 1.25);
    }
    render();
   });
   const endDrag = () => { dragTarget = ''; cv.style.cursor = 'grab'; };
   cv.addEventListener('pointerup', endDrag);
   cv.addEventListener('pointercancel', endDrag);
  }
  bindDrag(cvOrig, 'top');
  bindDrag(cvDog, 'top');
  bindDrag(cv3d, 'bot');

  onControls(root, ev => {
   if (ev && ev.target && ev.target.id && ev.target.id.endsWith('shc-phi')) {
    stopAnim();
    phiFloat = num(root, 'shc-phi');
   }
   render();
  });
  render();
 };
};
})();
