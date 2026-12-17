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
