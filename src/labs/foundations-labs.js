'use strict';
// Geometric & data-mapping teaching illustrations for Chapter 1–2 labs.
window.registerFoundationsLabs = function (A) {
  const {initializers, select, range, figure, mount, g, num, value, onControls, paint, imageData, pixelClick, C} = A;
  const done = (r, a) => {
    r.dataset.ready = 'true';
    r.dataset.signature = JSON.stringify(Array.from(a.slice ? a.slice(0, 64) : a));
  };

  // 1.1 像素图与矢量图（源采样固定为 128×128，降低认知负担）
  initializers['pixel-vector-lab'] = async section => {
    const N = 128;
    const r = mount(section, `<div class="controls">${range('pv-zoom','显示倍率',1,12,.25,1)}${select('pv-method','像素图显示',[['nearest','最近邻（显示真实像素格）'],['smooth','双线性平滑插值']],'nearest')}</div><div class="image-pair"><figure class="figure-stage"><span class="figure-label">像素图（128 × 128 采样网格）</span><canvas id="pv-raster" width="512" height="512" style="width:100%;aspect-ratio:1" aria-label="同源像素图，点击读取像素"></canvas></figure><figure class="figure-stage"><span class="figure-label">矢量图（几何图元实时绘制）</span><svg id="pv-vector" viewBox="0 0 128 128" style="width:100%;aspect-ratio:1;display:block" role="img" aria-label="同源矢量图"></svg></figure></div><div id="pv-info" class="result-strip" aria-live="polite"></div>`);
    const geometry = '<rect width="128" height="128" fill="#f8f5e8"/><circle cx="98" cy="27" r="13" fill="#e8a54a"/><path d="M0 105Q32 84 64 102T128 98V128H0Z" fill="#bdcfae"/><rect x="34" y="55" width="60" height="48" fill="#ede5d0" stroke="#244a4f" stroke-width="2"/><path d="M25 56L64 23L103 56Z" fill="#d27551" stroke="#244a4f" stroke-width="2"/><rect x="45" y="66" width="16" height="16" fill="#72adac" stroke="#244a4f" stroke-width="2"/><path d="M53 66V82M45 74H61" stroke="#244a4f"/><path d="M72 103V78A8 8 0 0 1 88 78V103Z" fill="#315e5e"/>';
    const small = document.createElement('canvas'), ctx = small.getContext('2d', {willReadFrequently: true}), im = new Image();
    small.width = small.height = N;
    g(r, 'pv-vector').innerHTML = geometry;
    await new Promise((resolve, reject) => {
      im.onload = resolve;
      im.onerror = reject;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">' + geometry + '</svg>');
    });
    ctx.drawImage(im, 0, 0, N, N);
    let sel = {x: 92, y: 38};
    function view() {
      const z = num(r, 'pv-zoom'), s = N / z;
      return {s, x: (N - s) * 92 / N, y: (N - s) * 42 / N};
    }
    function read() {
      const rgb = Array.from(ctx.getImageData(sel.x, sel.y, 1, 1).data).slice(0, 3);
      g(r, 'pv-info').textContent = `固定源网格 ${N} × ${N}（共 ${N * N} 个像素）｜当前点选像素（列 ${sel.x}，行 ${sel.y}）：RGB = (${rgb.join(', ')})。放大视野时，左侧只能放大已有像素格，右侧矢量图则按几何方程重新渲染光滑边缘。`;
    }
    function draw() {
      const {s, x, y} = view(), c = g(r, 'pv-raster').getContext('2d');
      c.imageSmoothingEnabled = value(r, 'pv-method') === 'smooth';
      c.clearRect(0, 0, 512, 512);
      c.drawImage(small, x, y, s, s, 0, 0, 512, 512);
      g(r, 'pv-vector').setAttribute('viewBox', `${x} ${y} ${s} ${s}`);
      read();
      done(r, ctx.getImageData(0, 0, 16, 16).data);
    }
    function pickPoint(e) {
      const box = e.currentTarget.getBoundingClientRect(), {s, x, y} = view();
      sel = {
        x: Math.max(0, Math.min(N - 1, Math.floor(x + (e.clientX - box.left) * s / box.width))),
        y: Math.max(0, Math.min(N - 1, Math.floor(y + (e.clientY - box.top) * s / box.height)))
      };
      read();
    }
    for (const id of ['pv-raster', 'pv-vector']) g(r, id).onclick = pickPoint;
    onControls(r, draw);
    draw();
  };

  // 2.2 坐标、完整 64×64 矩阵与局部 5×5 灰度矩阵三联对应（四角特征鲜明的 64×64 测试图案）
  initializers['coord-matrix-lab'] = section => {
    const N = 64;
    const r = mount(section, `<div class="controls"><div class="control" style="flex:1 1 auto"><label>快速跳至四角与中心核对坐标方位</label><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="cm-tl">左上 · 亮圆环</button><button type="button" id="cm-tr">右上 · 斜条纹</button><button type="button" id="cm-bl">左下 · 亮三角</button><button type="button" id="cm-br">右下 · 棋盘格</button><button type="button" id="cm-cc">中央 · 十字</button></div></div></div><div class="image-triple"><figure class="figure-stage"><span class="figure-label">① 64 × 64 图像（点击选点）</span><canvas id="cm-img" width="256" height="256" style="width:100%;aspect-ratio:1;image-rendering:pixelated;border:1px solid #cbd6ce;border-radius:4px" class="clickable" aria-label="四角方位特征灰度图"></canvas><figcaption>左上圆环｜右上斜纹｜左下三角｜右下棋盘</figcaption></figure><figure class="figure-stage"><span class="figure-label">② 完整 64 × 64 矩阵与当前视野位置</span><canvas id="cm-full" width="832" height="832" style="width:100%;aspect-ratio:1;border:1px solid #cbd6ce;border-radius:4px;background:#fbfcfa" class="clickable" aria-label="完整 64×64 数值矩阵及当前 5×5 视野高亮"></canvas><figcaption>橙框标出当前 5 × 5 视野在完整矩阵中的相对位置（亦可直接点击）</figcaption></figure><div class="figure-stage"><span class="figure-label" id="cm-mat-title">③ 局部 5 × 5 灰度矩阵</span><div id="cm-table-wrap" style="overflow-x:auto;margin-top:4px"></div><p class="note" style="margin-top:8px">行号向下递增、列号向右递增，三栏方位严格一致。</p></div></div><div id="cm-info" class="result-strip" aria-live="polite"></div>`);

    // Construct crisp 64x64 grayscale pattern with unmistakable unique landmarks in all 4 corners + center
    const gray = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let v = 42;
        if (x < 32 && y < 32) {
          const d = Math.hypot(x - 14, y - 14);
          v = d < 3.4 ? 250 : (d >= 7.2 && d <= 10.6 ? 225 : 24);
        } else if (x >= 32 && y < 32) {
          v = ((x + y) % 8) < 4 ? 235 : 55;
        } else if (x < 32 && y >= 32) {
          const lx = x - 5, ly = y - 37;
          v = (lx >= 0 && ly >= 0 && lx <= ly && ly <= 21) ? 240 : 68;
        } else {
          v = (((Math.floor((x - 32) / 4) + Math.floor((y - 32) / 4)) % 2) === 0) ? 245 : 30;
        }
        if (x === 31 || x === 32 || y === 31 || y === 32) v = 135;
        if (Math.abs(x - 32) <= 6 && Math.abs(y - 32) <= 6) {
          v = (Math.abs(x - 32) <= 1 || Math.abs(y - 32) <= 1) ? 255 : 95;
        }
        gray[y * N + x] = v;
      }
    }

    // Pre-render static 64x64 full numeric matrix base layer once so clicks respond instantaneously
    const MW = 832, PAD_L = 46, PAD_T = 44, CELL = 12, GRID = N * CELL;
    const baseFull = document.createElement('canvas');
    baseFull.width = baseFull.height = MW;
    {
      const bctx = baseFull.getContext('2d');
      bctx.fillStyle = '#fbfcfa';
      bctx.fillRect(0, 0, MW, MW);

      // Matrix axis labels & tick numbers (0, 8, 16, 24, 32, 40, 48, 56, 63)
      bctx.fillStyle = '#4a5e56';
      bctx.font = 'bold 13px system-ui, "Microsoft YaHei", sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillText('列索引 col (0 → 63)', PAD_L + GRID / 2, 13);
      bctx.save();
      bctx.translate(13, PAD_T + GRID / 2);
      bctx.rotate(-Math.PI / 2);
      bctx.fillText('行索引 row (0 → 63)', 0, 0);
      bctx.restore();

      bctx.font = '11px Consolas, monospace';
      bctx.fillStyle = '#5c7068';
      for (const idx of [0, 16, 32, 48, 63]) {
        bctx.textAlign = 'center';
        bctx.fillText(String(idx), PAD_L + idx * CELL + CELL / 2, PAD_T - 11);
        bctx.textAlign = 'right';
        bctx.fillText(String(idx), PAD_L - 8, PAD_T + idx * CELL + CELL / 2);
      }

      // Draw all 64x64 matrix cells with soft grayscale paper tint + actual numeric value
      bctx.font = '6.4px Consolas, monospace';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      for (let rr = 0; rr < N; rr++) {
        const py = PAD_T + rr * CELL;
        for (let cc = 0; cc < N; cc++) {
          const px = PAD_L + cc * CELL, val = gray[rr * N + cc];
          // Soft contrast-compressed tint [70..248] so numbers stay readable while preserving clear 64x64 spatial landmarks
          const bgV = Math.round(72 + (val / 255) * 176);
          bctx.fillStyle = `rgb(${bgV},${bgV},${bgV})`;
          bctx.fillRect(px, py, CELL - 0.6, CELL - 0.6);
          bctx.fillStyle = bgV < 152 ? '#f7faf8' : '#1b2b26';
          bctx.fillText(String(val), px + CELL * 0.5, py + CELL * 0.52);
        }
      }

      // Crisp mathematical square brackets [ ... ] around the 64x64 matrix
      bctx.strokeStyle = '#263c35';
      bctx.lineWidth = 2.6;
      const bx0 = PAD_L - 3, bx1 = PAD_L + GRID + 3, by0 = PAD_T - 3, by1 = PAD_T + GRID + 3, hook = 11;
      bctx.beginPath();
      bctx.moveTo(bx0 + hook, by0); bctx.lineTo(bx0, by0); bctx.lineTo(bx0, by1); bctx.lineTo(bx0 + hook, by1);
      bctx.moveTo(bx1 - hook, by0); bctx.lineTo(bx1, by0); bctx.lineTo(bx1, by1); bctx.lineTo(bx1 - hook, by1);
      bctx.stroke();
    }

    let sel = {row: 14, col: 14};

    function render() {
      // 1) Left: 64x64 image
      const cv = g(r, 'cm-img'), ctx = cv.getContext('2d'), S = 256, scale = S / N;
      const off = document.createElement('canvas');
      off.width = off.height = N;
      const octx = off.getContext('2d'), imd = octx.createImageData(N, N);
      for (let i = 0; i < N * N; i++) {
        imd.data[i * 4] = imd.data[i * 4 + 1] = imd.data[i * 4 + 2] = gray[i];
        imd.data[i * 4 + 3] = 255;
      }
      octx.putImageData(imd, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(off, 0, 0, S, S);

      const r0 = Math.max(0, Math.min(N - 5, sel.row - 2));
      const c0 = Math.max(0, Math.min(N - 5, sel.col - 2));
      ctx.strokeStyle = '#ef6c2f';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(c0 * scale + 0.5, r0 * scale + 0.5, 5 * scale - 1, 5 * scale - 1);
      ctx.strokeStyle = '#18d4c4';
      ctx.lineWidth = 2;
      ctx.strokeRect(sel.col * scale + 0.5, sel.row * scale + 0.5, scale - 1, scale - 1);

      // 2) Middle: Complete 64x64 matrix with active 5x5 field-of-view & row/col index projection lines
      const fcv = g(r, 'cm-full'), fctx = fcv.getContext('2d');
      fctx.clearRect(0, 0, MW, MW);
      fctx.drawImage(baseFull, 0, 0);

      const fx0 = PAD_L + c0 * CELL, fy0 = PAD_T + r0 * CELL;
      const fcx = PAD_L + sel.col * CELL, fcy = PAD_T + sel.row * CELL;

      // Subtle dim veil outside 5x5 window so the current 5x5 field-of-view pops immediately
      fctx.fillStyle = 'rgba(18, 30, 26, 0.16)';
      fctx.fillRect(PAD_L, PAD_T, GRID, fy0 - PAD_T);
      fctx.fillRect(PAD_L, fy0 + 5 * CELL, GRID, PAD_T + GRID - (fy0 + 5 * CELL));
      fctx.fillRect(PAD_L, fy0, fx0 - PAD_L, 5 * CELL);
      fctx.fillRect(fx0 + 5 * CELL, fy0, PAD_L + GRID - (fx0 + 5 * CELL), 5 * CELL);

      // Dashed guide lines from selected cell straight to top col ruler & left row ruler
      fctx.save();
      fctx.strokeStyle = 'rgba(217, 95, 48, 0.82)';
      fctx.lineWidth = 2;
      fctx.setLineDash([5, 4]);
      fctx.beginPath();
      fctx.moveTo(PAD_L - 4, fcy + CELL / 2); fctx.lineTo(fx0, fcy + CELL / 2);
      fctx.moveTo(fcx + CELL / 2, PAD_T - 4); fctx.lineTo(fcx + CELL / 2, fy0);
      fctx.stroke();
      fctx.setLineDash([]);

      // Highlight selected center cell & 5x5 orange window border
      fctx.fillStyle = '#d95f30';
      fctx.fillRect(fcx, fcy, CELL, CELL);
      fctx.fillStyle = '#ffffff';
      fctx.font = 'bold 6.8px Consolas, monospace';
      fctx.textAlign = 'center';
      fctx.textBaseline = 'middle';
      fctx.fillText(String(gray[sel.row * N + sel.col]), fcx + CELL * 0.5, fcy + CELL * 0.52);

      fctx.strokeStyle = '#ef6c2f';
      fctx.lineWidth = 4.2;
      fctx.strokeRect(fx0 - 1, fy0 - 1, 5 * CELL + 2, 5 * CELL + 2);
      fctx.strokeStyle = '#18d4c4';
      fctx.lineWidth = 2.2;
      fctx.strokeRect(fcx, fcy, CELL, CELL);

      // Active row & col coordinate badges on the matrix margins
      const drawAxisBadge = (bx, by, txt) => {
        fctx.font = 'bold 12px Consolas, monospace';
        const bw = Math.max(24, fctx.measureText(txt).width + 10), bh = 18;
        fctx.fillStyle = '#d95f30';
        fctx.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
        fctx.fillStyle = '#ffffff';
        fctx.fillText(txt, bx, by + 0.5);
      };
      drawAxisBadge(PAD_L - 17, Math.max(PAD_T + 9, Math.min(PAD_T + GRID - 9, fcy + CELL / 2)), String(sel.row));
      drawAxisBadge(Math.max(PAD_L + 12, Math.min(PAD_L + GRID - 12, fcx + CELL / 2)), PAD_T - 13, String(sel.col));
      fctx.restore();

      // 3) Right: Zoomed 5x5 local numeric table
      let html = '<table class="data-table" style="min-width:0;text-align:center;font-variant-numeric:tabular-nums"><thead><tr><th>行 \\ 列</th>';
      for (let dc = 0; dc < 5; dc++) html += `<th style="text-align:center">${c0 + dc}</th>`;
      html += '</tr></thead><tbody>';
      for (let dr = 0; dr < 5; dr++) {
        const rr = r0 + dr;
        html += `<tr><th style="text-align:center">${rr}</th>`;
        for (let dc = 0; dc < 5; dc++) {
          const cc = c0 + dc, val = gray[rr * N + cc], isCenter = (rr === sel.row && cc === sel.col);
          const bg = isCenter ? '#d95f30' : `rgb(${val},${val},${val})`;
          const fg = isCenter ? '#ffffff' : (val < 128 ? '#f4f7f5' : '#1b2c2a');
          html += `<td style="background:${bg};color:${fg};font-weight:${isCenter ? '700' : '500'};padding:6px 5px;border:1px solid #d4ded8">${val}</td>`;
        }
        html += '</tr>';
      }
      html += '</tbody></table>';
      g(r, 'cm-table-wrap').innerHTML = html;

      const val = gray[sel.row * N + sel.col];
      const quad = (sel.row < 32 ? '上' : '下') + (sel.col < 32 ? '左' : '右') + '区域';
      g(r, 'cm-mat-title').textContent = `③ 局部 5 × 5 矩阵（行 ${r0}~${r0 + 4}，列 ${c0}~${c0 + 4}）`;
      g(r, 'cm-info').textContent =
        `当前位于【${quad}】｜0 起算（Python/NumPy）：I[${sel.row}, ${sel.col}] = ${val} ｜ ` +
        `1 起算（MATLAB）：I(${sel.row + 1}, ${sel.col + 1}) = ${val}。三栏同步展示了“屏幕图像像素 ↔ 完整 64×64 二维矩阵位置 ↔ 局部 5×5 放大数值”的严格对应。`;
      done(r, [sel.row, sel.col, val]);
    }

    g(r, 'cm-img').onclick = e => {
      const box = e.currentTarget.getBoundingClientRect();
      const col = C.clamp(Math.floor((e.clientX - box.left) * N / box.width), 0, N - 1);
      const row = C.clamp(Math.floor((e.clientY - box.top) * N / box.height), 0, N - 1);
      sel = {row, col};
      render();
    };
    g(r, 'cm-full').onclick = e => {
      const box = e.currentTarget.getBoundingClientRect();
      const mx = (e.clientX - box.left) * (MW / box.width);
      const my = (e.clientY - box.top) * (MW / box.height);
      const col = C.clamp(Math.floor((mx - PAD_L) / CELL), 0, N - 1);
      const row = C.clamp(Math.floor((my - PAD_T) / CELL), 0, N - 1);
      sel = {row, col};
      render();
    };
    const presets = [['cm-tl', 14, 14], ['cm-tr', 12, 50], ['cm-bl', 51, 13], ['cm-br', 48, 48], ['cm-cc', 32, 32]];
    for (const [id, row, col] of presets) g(r, id).onclick = () => { sel = {row, col}; render(); };
    render();
  };

  // Standard 256-entry colormaps matching MATLAB jet(256), hot(256), parula-like
  function buildColormap(kind) {
    const lut = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let R = 0, G = 0, B = 0;
      if (kind === 'jet') {
        R = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 3)));
        G = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 2)));
        B = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 1)));
      } else if (kind === 'hot') {
        R = Math.min(1, t / 0.375);
        G = Math.max(0, Math.min(1, (t - 0.375) / 0.375));
        B = Math.max(0, Math.min(1, (t - 0.75) / 0.25));
      } else {
        // parula-inspired perceptual blue -> teal -> yellow
        R = Math.max(0, Math.min(1, 0.20 + 0.95 * Math.pow(t, 1.45)));
        G = Math.max(0, Math.min(1, 0.16 + 0.82 * t));
        B = Math.max(0, Math.min(1, 0.55 + 0.42 * Math.sin(Math.PI * (1 - t * 0.85)) - 0.35 * t * t));
      }
      lut[i * 3] = Math.round(R * 255);
      lut[i * 3 + 1] = Math.round(G * 255);
      lut[i * 3 + 2] = Math.round(B * 255);
    }
    return lut;
  }

  // 2.3 真实灰度图的显示映射：imshow(X)、imshow(X, []) 与 imshow(X_norm, cmap)
  initializers['display-mapping-lab'] = async section => {
    const r = mount(section, `<div class="controls">${select('dm-cmap','伪彩色色表 cmap',[['jet','jet(256)（经典冷暖彩虹色表）'],['hot','hot(256)（黑—红—黄—白热力色表）'],['parula','parula(256)（蓝—青—黄柔和色表）']],'jet')}</div><div class="image-triple">${figure('dm-raw','1. imshow(X)','固定按 0–255 标尺直接显示')}${figure('dm-norm','2. imshow(X, [])','将 [min, max] 线性拉伸至 0–255')}${figure('dm-pseudo','3. imshow(X_norm, cmap)','归一化后查伪彩色表显示')}</div><div style="margin:8px 0 4px"><div style="display:flex;justify-content:space-between;font-size:12px;color:#5d6e65;margin-bottom:3px"><span>色表索引 0（对应原图最小值）</span><span id="dm-cbar-label">jet(256) 颜色查找表</span><span>色表索引 255（对应原图最大值）</span></div><canvas id="dm-colorbar" width="512" height="16" style="width:100%;height:16px;border-radius:4px;border:1px solid #d5ddd6;display:block" aria-label="伪彩色色标条"></canvas></div><div class="source-credit" id="dm-credit"></div><div class="result-strip" id="dm-info" aria-live="polite"></div>`);
    const im = await imageData('xray-narrow', 440);
    const xrayMeta = window.BOOK_ASSETS && window.BOOK_ASSETS['xray-narrow'];
    if (xrayMeta && xrayMeta.sourceUrl) {
      g(r, 'dm-credit').innerHTML = `测试图像来源：<a class="fig-source-link" href="${xrayMeta.sourceUrl}" target="_blank" rel="noopener noreferrer">${xrayMeta.sourceName || '原始图源'} ↗</a>`;
    }
    let lo = 255, hi = 0;
    for (let i = 0; i < im.gray.length; i++) {
      if (im.gray[i] < lo) lo = im.gray[i];
      if (im.gray[i] > hi) hi = im.gray[i];
    }
    const span = Math.max(1, hi - lo);
    const normGray = Float64Array.from(im.gray, v => Math.round((v - lo) * 255 / span));
    let pt = {x: Math.floor(im.w * 0.48), y: Math.floor(im.h * 0.42)};

    function drawBar(lut) {
      const cv = g(r, 'dm-colorbar'), ctx = cv.getContext('2d'), img = ctx.createImageData(256, 1);
      cv.width = 256; cv.height = 1;
      for (let i = 0; i < 256; i++) {
        img.data[i * 4] = lut[i * 3];
        img.data[i * 4 + 1] = lut[i * 3 + 1];
        img.data[i * 4 + 2] = lut[i * 3 + 2];
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }

    function update() {
      const cmapName = value(r, 'dm-cmap'), lut = buildColormap(cmapName);
      const pseudoRgba = new Uint8ClampedArray(im.w * im.h * 4);
      for (let i = 0; i < normGray.length; i++) {
        const idx = C.clamp(Math.round(normGray[i]), 0, 255);
        pseudoRgba[i * 4] = lut[idx * 3];
        pseudoRgba[i * 4 + 1] = lut[idx * 3 + 1];
        pseudoRgba[i * 4 + 2] = lut[idx * 3 + 2];
        pseudoRgba[i * 4 + 3] = 255;
      }
      paint(g(r, 'dm-raw'), im.gray, im.w, im.h, pt);
      paint(g(r, 'dm-norm'), normGray, im.w, im.h, pt);
      paint(g(r, 'dm-pseudo'), pseudoRgba, im.w, im.h, pt, true);
      drawBar(lut);
      g(r, 'dm-cbar-label').textContent = `${cmapName}(256) 颜色查找表（原值 ${lo} → 0，原值 ${hi} → 255）`;
      const k = pt.y * im.w + pt.x, rawVal = im.gray[k], nVal = normGray[k];
      const R = lut[nVal * 3], G = lut[nVal * 3 + 1], B = lut[nVal * 3 + 2];
      g(r, 'dm-info').textContent =
        `全图底层范围 [${lo}, ${hi}]｜选中位置 X(行 ${pt.y}, 列 ${pt.x}) = ${rawVal} → ` +
        `imshow(X) 显示灰度 ${rawVal}；imshow(X, []) 归一化为 ${nVal}；` +
        `imshow(X_norm, ${cmapName}(256)) 查第 ${nVal} 行得 RGB(${R}, ${G}, ${B})。`;
      done(r, [lo, hi, rawVal, nVal, R, G, B]);
    }

    for (const cid of ['dm-raw', 'dm-norm', 'dm-pseudo']) {
      g(r, cid).classList.add('clickable');
      pixelClick(g(r, cid), im, (x, y) => { pt = {x, y}; update(); });
    }
    onControls(r, update);
    update();
  };
};
