/* 第 3 章：灰度变换与空间滤波交互实验模块 */
(function (root) {
'use strict';
root.registerSpatialLabs = function ({
  initializers, C, imageData, paint, pixelClick, chart,
  select, range, figure, plot, credit, mount, onControls,
  g, value, num, fmt, ranges, $, $$
}) {
  const imageChoices = [['bird','曝光不足小鸟'],['seeds','低对比度种子'],['spine','脊柱 MRI 原图'],['dance','低对比度舞者'],['landscape','薄雾山景']];

  // 3.01 灰度映射总览实验（按从简到繁顺序排列，默认线性增益）
  initializers['mapping-lab'] = async section => {
    const transformOrder = [
      ['gain', '线性增益'],
      ['identity', '恒等变换'],
      ['negative', '反色变换'],
      ['threshold', '阈值化'],
      ['piecewise', '分段线性拉伸'],
      ['slice', '灰度级切片'],
      ['gamma', '幂律（Gamma）'],
      ['log', '对数变换'],
    ];
    const root = mount(section, `<div class="controls">${select('map-source','测试图像',imageChoices,'bird')}${select('map-mode','变换类型（从简到繁）',transformOrder,'gain')}</div><div class="controls">${select('map-gamma','固定 γ 值',[['0.133','0.133'],['0.33','0.33'],['0.5','0.5'],['0.75','0.75'],['1','1.0'],['1.333','1.333'],['2','2.0'],['3.03','3.03'],['7.52','7.52']],'0.5')}${range('map-gain','线性斜率 a',.333,3,.001,1.8)}${range('map-threshold','阈值 T',0,255,1,128)}${range('map-low','第一控制点 / 区间下限',1,120,1,64)}${range('map-high','第二控制点 / 区间上限',135,254,1,192)}${range('map-log','对数参数 a',.2,30,.2,5)}</div><div class="image-pair">${figure('map-input','输入原图','点击图像，检查对应像素。')}${figure('map-output','实时计算结果','与输入使用相同的 0–255 显示范围。')}</div><div class="source-credit" id="map-credit"></div><div class="result-strip" id="map-result" aria-live="polite"></div><div style="max-width:520px;margin:10px auto 0">${plot('map-curve','灰度映射曲线 s = T(r)：横轴输入 r，纵轴输出 s（固定 0–255）')}</div>`);
    let im, point, run = 0;
    async function update() {
      const id = ++run;
      const source = value(root, 'map-source'), mode = value(root, 'map-mode');
      const loaded = await imageData(source);
      if (id !== run) return;
      if (im !== loaded) { im = loaded; point = {x: Math.floor(im.w * .46), y: Math.floor(im.h * .4)}; }
      const p = {
        gamma: num(root, 'map-gamma'),
        gain: num(root, 'map-gain'),
        threshold: num(root, 'map-threshold'),
        low: num(root, 'map-low'),
        high: num(root, 'map-high'),
        log: num(root, 'map-log')
      };
      const show = {gamma: ['map-gamma'], gain: ['map-gain'], threshold: ['map-threshold'], piecewise: ['map-low', 'map-high'], slice: ['map-low', 'map-high'], log: ['map-log']}[mode] || [];
      $$('[data-control]', root).forEach(el => el.hidden = !show.includes(el.dataset.control));
      g(root, 'map-gamma').closest('.control').hidden = mode !== 'gamma';
      const lut = C.mapping(mode, p), out = Float64Array.from(im.gray, v => lut[v]), i = point.y * im.w + point.x, clipped = out.reduce((n, v) => n + (v < 0 || v > 255), 0);
      paint(g(root, 'map-input'), im.gray, im.w, im.h, point);
      paint(g(root, 'map-output'), out, im.w, im.h, point);
      g(root, 'map-input').classList.add('clickable');
      pixelClick(g(root, 'map-input'), im, (x, y) => { point = {x, y}; update(); });
      g(root, 'map-credit').textContent = credit(im);
      g(root, 'map-result').textContent = `${g(root,'map-mode').selectedOptions[0].textContent}${mode==='gamma'?' · γ='+p.gamma:mode==='gain'?' · a='+p.gain:''}｜选中像素（列 ${point.x}，行 ${point.y}）：${im.gray[i]} → 计算值 ${fmt(out[i])} → 显示值 ${C.byte(out[i])}；越界截断像素 ${clipped} 个。${mode==='piecewise'?'控制点为 (0,0)、('+p.low+',20)、('+p.high+',235)、(255,255)。':''}`;
      chart(g(root, 'map-curve'), [{values: Array.from({length: 256}, (_, i) => i), label: '恒等', color: '#b4bdb3'}, {values: lut, label: '当前映射'}], {min: 0, max: 255, xEnd: 255, selected: im.gray[i]});
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    await update();
  };

  // 3.01 新增：幂律（Gamma）变换专项实验（以 γ = 1 为对称中心、轴上等距而互为倒数的非均匀刻度滑块）
  const GAMMA_STOPS = [
    {label: '1/5', val: 1 / 5},
    {label: '1/3', val: 1 / 3},
    {label: '1/2', val: 1 / 2},
    {label: '3/4', val: 3 / 4},
    {label: '7/8', val: 7 / 8},
    {label: '1',   val: 1},
    {label: '8/7', val: 8 / 7},
    {label: '4/3', val: 4 / 3},
    {label: '2',   val: 2},
    {label: '3',   val: 3},
    {label: '5',   val: 5},
  ];

  initializers['gamma-lab'] = async section => {
    const gammaImages = [
      ['spine', '偏暗脊柱 MRI（观察 γ < 1 提亮暗部）'],
      ['bird', '曝光不足小鸟（观察 γ < 1 提亮暗部）'],
      ['landscape', '薄雾偏亮山景（观察 γ > 1 压暗增反差）'],
      ['dance', '低对比度舞者'],
    ];
    const ticksHtml = GAMMA_STOPS.map((s, idx) => `<span data-gtick="${idx}">${s.label}</span>`).join('');
    const root = mount(section, `<div class="controls">${select('gm-source','测试图像',gammaImages,'spine')}<div class="control" style="flex:2"><label for="gm-idx">幂律指数 γ（以 1 为中心对称倒数刻度）<output id="gm-label">1/2 (0.500)</output></label><input id="gm-idx" type="range" min="0" max="${GAMMA_STOPS.length - 1}" step="1" value="2"><div class="gamma-ticks">${ticksHtml}</div></div></div><div class="image-triple">${figure('gm-in','输入原图')}<figure class="figure-stage"><span class="figure-label">幂律变换函数 s = r^γ</span><canvas id="gm-curve" width="320" height="320" style="width:100%;aspect-ratio:1;background:#fbfcfa;border:1px solid #dce4de;border-radius:4px" role="img" aria-label="幂律变换函数曲线"></canvas><figcaption id="gm-curve-cap">对角虚线为 γ = 1 恒等参考线</figcaption></figure>${figure('gm-out','幂律变换结果')}</div><div class="result-strip" id="gm-info" aria-live="polite"></div>`);

    function drawSquareGammaCurve(cv, gamma, labelText) {
      const S = 320, padL = 42, padR = 20, padT = 20, padB = 38, W = S - padL - padR, H = S - padT - padB;
      cv.width = S; cv.height = S;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fbfcfa';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(padL, padT, W, H);
      ctx.strokeStyle = '#d5ded8';
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, padT, W, H);

      // Grid lines at 0.25, 0.5, 0.75
      ctx.strokeStyle = '#edf2ee';
      for (const t of [0.25, 0.5, 0.75]) {
        const x = padL + t * W, y = padT + (1 - t) * H;
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + W, y); ctx.stroke();
      }

      // Diagonal s = r
      ctx.strokeStyle = '#9aa8a1';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(padL, padT + H);
      ctx.lineTo(padL + W, padT);
      ctx.stroke();
      ctx.setLineDash([]);

      // Gamma curve
      ctx.strokeStyle = gamma < 1 ? '#176d67' : gamma > 1 ? '#bb653e' : '#3f625d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k <= 255; k++) {
        const r = k / 255, s = Math.pow(r, gamma);
        const x = padL + r * W, y = padT + (1 - s) * H;
        k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#5c6d65';
      ctx.font = '12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('0', padL, padT + H + 16);
      ctx.fillText('0.5', padL + W * 0.5, padT + H + 16);
      ctx.fillText('1', padL + W, padT + H + 16);
      ctx.fillText('归一化输入灰度 r', padL + W * 0.5, S - 6);
      ctx.textAlign = 'right';
      ctx.fillText('0', padL - 6, padT + H + 4);
      ctx.fillText('0.5', padL - 6, padT + H * 0.5 + 4);
      ctx.fillText('1', padL - 6, padT + 5);
      ctx.save();
      ctx.translate(14, padT + H * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('输出灰度 s', 0, 0);
      ctx.restore();

      ctx.fillStyle = gamma < 1 ? '#176d67' : gamma > 1 ? '#bb653e' : '#3f625d';
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`γ = ${labelText}`, padL + 12, padT + 22);
    }

    let serial = 0;
    async function update() {
      const id = ++serial;
      const im = await imageData(value(root, 'gm-source'));
      if (id !== serial) return;
      const idx = Math.max(0, Math.min(GAMMA_STOPS.length - 1, Math.round(num(root, 'gm-idx'))));
      const stop = GAMMA_STOPS[idx], gamma = stop.val;
      g(root, 'gm-label').textContent = stop.label === '1' ? '1 (恒等不变)' : `${stop.label} (≈ ${fmt(gamma, 3)})`;
      $$('[data-gtick]', root).forEach(el => el.classList.toggle('active', Number(el.dataset.gtick) === idx));

      const lut = Float64Array.from({length: 256}, (_, k) => 255 * Math.pow(k / 255, gamma));
      const out = Float64Array.from(im.gray, v => lut[v]);
      paint(g(root, 'gm-in'), im.gray, im.w, im.h);
      paint(g(root, 'gm-out'), out, im.w, im.h);
      drawSquareGammaCurve(g(root, 'gm-curve'), gamma, stop.label);
      g(root, 'gm-curve-cap').textContent = gamma < 1
        ? `γ = ${stop.label} < 1：曲线拱起于对角线上方，暗部陡斜率拉伸提亮`
        : gamma > 1
          ? `γ = ${stop.label} > 1：曲线凹陷于对角线下方，整体压暗并拉开亮部层次`
          : 'γ = 1：曲线与恒等对角线重合，输出与输入完全一致';
      const darkSample = Math.round(lut[64]), brightSample = Math.round(lut[192]);
      g(root, 'gm-info').textContent =
        `当前 γ = ${stop.label}｜暗部像素 r = 64 (0.25) → 输出 s = ${darkSample}；亮部像素 r = 192 (0.75) → 输出 s = ${brightSample}；端点 0 → 0、255 → 255 始终不越界。`;
      root.dataset.ready = 'true';
    }

    g(root, 'gm-idx').addEventListener('input', update);
    g(root, 'gm-source').addEventListener('change', update);
    await update();
  };

  // 3.02 灰度直方图：固定使用舞者图像，采用均匀行列分块交换代替随机乱码洗牌，下方并排展示打乱前后的两张相同频数直方图
  function blockPermute(gray, w, h, rowOrder, colOrder) {
    const nR = rowOrder.length, nC = colOrder.length;
    const rBounds = Array.from({length: nR + 1}, (_, i) => Math.floor(i * h / nR));
    const cBounds = Array.from({length: nC + 1}, (_, j) => Math.floor(j * w / nC));
    // Build exact 1-to-1 row index permutation and col index permutation
    const rMap = [];
    for (const rg of rowOrder) {
      for (let y = rBounds[rg]; y < rBounds[rg + 1]; y++) rMap.push(y);
    }
    const cMap = [];
    for (const cg of colOrder) {
      for (let x = cBounds[cg]; x < cBounds[cg + 1]; x++) cMap.push(x);
    }
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) {
      const sy = rMap[y] * w, dy = y * w;
      for (let x = 0; x < w; x++) {
        out[dy + x] = gray[sy + cMap[x]];
      }
    }
    return out;
  }

  const BLOCK_PRESETS = [
    {rows: [2, 1, 0, 3], cols: [0, 3, 2, 1], desc: '将行与列各均分为 4 组，交换第 1↔3 行带与第 2↔4 列带'},
    {rows: [0, 3, 2, 1], cols: [2, 1, 0, 3], desc: '将行与列各均分为 4 组，交换第 2↔4 行带与第 1↔3 列带'},
    {rows: [1, 0, 3, 2], cols: [1, 0, 3, 2], desc: '将行与列各均分为 4 组，相邻行带与相邻列带成对互换'},
  ];

  initializers['histogram-lab'] = async section => {
    const root = mount(section, `<div class="controls"><button id="shuffle" class="primary">分块交换行列</button><button id="unshuffle">恢复原图</button></div><div class="image-pair">${figure('hist-before','原始舞者图像')}${figure('hist-after','行列分块交换后的图像')}</div><div class="plots">${plot('hist-counts-before','打乱前的灰度频数直方图')}${plot('hist-counts-after','打乱后的灰度频数直方图')}</div><div class="result-strip" id="hist-result" aria-live="polite"></div>`);
    const im = await imageData('dance');
    let presetIdx = 0, shuffled = true;
    function update() {
      const preset = BLOCK_PRESETS[presetIdx % BLOCK_PRESETS.length];
      const out = shuffled ? blockPermute(im.gray, im.w, im.h, preset.rows, preset.cols) : im.gray;
      const h1 = C.histogram(im.gray), h2 = C.histogram(out);
      const peak = Math.max(1, ...h1, ...h2);
      paint(g(root, 'hist-before'), im.gray, im.w, im.h);
      paint(g(root, 'hist-after'), out, im.w, im.h);
      chart(g(root, 'hist-counts-before'), [{values: h1, label: '原图频数 nₖ', color: '#176d67'}], {bars: true, max: peak});
      chart(g(root, 'hist-counts-after'), [{values: h2, label: '重排后频数 nₖ', color: '#176d67'}], {bars: true, max: peak});
      const diffSum = h1.reduce((s, x, i) => s + Math.abs(x - h2[i]), 0);
      g(root, 'hist-result').textContent =
        `${shuffled ? preset.desc : '当前显示未交换的原始图像'}｜全图共 ${im.gray.length} 个像素，左右两张频数直方图逐级频数差的绝对值之和 = ${diffSum}（两张直方图完全一致）。`;
      root.dataset.ready = 'true';
    }
    g(root, 'shuffle').onclick = () => {
      if (shuffled) presetIdx++;
      shuffled = true;
      update();
    };
    g(root, 'unshuffle').onclick = () => { shuffled = false; update(); };
    update();
  };

  // 3-1.2 新增：上传任意本地图片，自动识别灰度图 / 彩色图并分层展示通道、灰度化结果与直方图
  initializers['hist-upload-lab'] = async section => {
    const presetOptions = [
      ['iq-sky', '内置彩色图：河畔城镇与蓝天'],
      ['histologyA', '内置彩色图：病理染色切片'],
      ['building', '内置灰度图：建筑立面'],
      ['monet-sunrise', '内置灰度图：《日出·印象》（低对比度）'],
      ['bird', '内置灰度图：小鸟（偏暗）'],
    ];
    const root = mount(section, `<div class="controls">${select('hu-preset','内置示例图像',presetOptions,'iq-sky')}${select('hu-mode','直方图纵轴',[['counts','频数 h(rₖ)'],['prob','归一化概率 p(rₖ)']],'counts')}<div class="control" style="flex:0 0 auto;justify-content:flex-end"><label for="hu-file">使用自己的图片（仅本地浏览处理）</label><label style="display:inline-flex;align-items:center;justify-content:center;padding:7px 14px;border:1.5px solid #176d67;border-radius:6px;background:#edf6f3;color:#176d67;font-weight:600;font-size:13px;cursor:pointer;white-space:nowrap">上传本地图片…<input id="hu-file" type="file" accept="image/*" style="display:none"></label></div></div><div id="hu-row1" class="image-quad" style="align-items:stretch"><figure class="figure-stage" id="hu-orig-card"><span class="figure-label">彩色原图（RGB）</span><canvas id="hu-orig" aria-label="彩色原图" role="img"></canvas><figcaption>原始三通道彩色画面</figcaption></figure><figure class="figure-stage" id="hu-rgb-hist-card"><span class="figure-label">彩色直方图（RGB 叠加）</span><canvas id="hu-rgb-hist" aria-label="Photoshop 式 RGB 叠加彩色直方图" role="img"></canvas><figcaption>三通道直方图颜色混叠</figcaption></figure><figure class="figure-stage"><span class="figure-label" id="hu-gray-label">灰度化图像</span><canvas id="hu-gray" aria-label="灰度图像" role="img"></canvas><figcaption id="hu-gray-cap">0.299R + 0.587G + 0.114B</figcaption></figure><figure class="figure-stage"><span class="figure-label" id="hu-hist-label">灰度直方图</span><canvas id="hu-hist" aria-label="实时灰度直方图" role="img"></canvas><figcaption id="hu-hist-cap">灰度级 0 ~ 255 分布</figcaption></figure></div><div id="hu-row2" class="image-triple" style="margin-top:14px;align-items:stretch">${figure('hu-ch-r','R（红）通道灰度图','红色分量强度 (0~255)')}${figure('hu-ch-g','G（绿）通道灰度图','绿色分量强度 (0~255)')}${figure('hu-ch-b','B（蓝）通道灰度图','蓝色分量强度 (0~255)')}</div><div id="hu-row3" class="image-triple" style="margin-top:10px;align-items:stretch"><figure class="figure-stage"><span class="figure-label">R 通道直方图</span><canvas id="hu-hist-r" aria-label="R 通道灰度直方图" role="img"></canvas><figcaption>红色通道 0 ~ 255 分布</figcaption></figure><figure class="figure-stage"><span class="figure-label">G 通道直方图</span><canvas id="hu-hist-g" aria-label="G 通道灰度直方图" role="img"></canvas><figcaption>绿色通道 0 ~ 255 分布</figcaption></figure><figure class="figure-stage"><span class="figure-label">B 通道直方图</span><canvas id="hu-hist-b" aria-label="B 通道灰度直方图" role="img"></canvas><figcaption>蓝色通道 0 ~ 255 分布</figcaption></figure></div><div class="result-strip" id="hu-info" aria-live="polite"></div>`);

    let customImg = null;
    let serial = 0;

    function detectColor(rgb, nPixels) {
      let colorfulCount = 0;
      const stride = Math.max(1, Math.floor(nPixels / 8000));
      for (let i = 0; i < nPixels; i += stride) {
        const o = i * 4;
        const diff = Math.abs(rgb[o] - rgb[o + 1]) + Math.abs(rgb[o + 1] - rgb[o + 2]);
        if (diff > 6) {
          colorfulCount++;
          if (colorfulCount >= 12) return true;
        }
      }
      return false;
    }

    function drawSingleHistogram(cv, vals, isProb, targetW, targetH, barColor = '#176d67', sharedMax = null) {
      const cw = 460;
      const ratio = C.clamp(targetH / Math.max(1, targetW), 0.56, 0.92);
      const ch = Math.round(cw * ratio);
      cv.width = cw;
      cv.height = ch;
      const ctx = cv.getContext('2d');
      const left = 46, right = 14, top = 16, bottom = 28;
      const W = cw - left - right, H = ch - top - bottom;
      ctx.fillStyle = '#fbfcfa';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(left, top, W, H);
      ctx.strokeStyle = '#d5ded8';
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, W, H);

      const hi = (sharedMax ?? Math.max(isProb ? 0.005 : 1, ...vals)) * 1.06;
      const Y = v => top + H * (1 - Math.min(v, hi) / hi);

      ctx.font = '10.5px Segoe UI, sans-serif';
      ctx.fillStyle = '#6c7c74';
      ctx.strokeStyle = '#edf2ee';
      for (let j = 0; j <= 2; j++) {
        const val = hi * j / 2;
        const y = Y(val);
        if (j === 1) {
          ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + W, y); ctx.stroke();
        }
        const txt = isProb ? val.toFixed(3) : (val >= 10000 ? (val / 1000).toFixed(1) + 'k' : String(Math.round(val)));
        ctx.textAlign = 'right';
        ctx.fillText(txt, left - 5, y + 4);
      }
      ctx.textAlign = 'center';
      for (const tick of [0, 128, 255]) {
        const x = left + (tick / 255) * W;
        ctx.fillText(String(tick), x, top + H + 15);
      }

      const bw = W / 256;
      ctx.fillStyle = barColor;
      for (let k = 0; k < 256; k++) {
        const v = vals[k];
        if (v <= 0) continue;
        const y = Y(v), hBar = Math.max(0.8, top + H - y);
        ctx.fillRect(left + k * bw, y, Math.max(1.05, bw * 0.96), hBar);
      }
    }

    function drawPhotoshopRgbHistogram(cv, valsR, valsG, valsB, isProb, targetW, targetH, sharedMax) {
      const cw = 460;
      const ratio = C.clamp(targetH / Math.max(1, targetW), 0.56, 0.92);
      const ch = Math.round(cw * ratio);
      cv.width = cw;
      cv.height = ch;
      const ctx = cv.getContext('2d');
      const left = 46, right = 14, top = 16, bottom = 28;
      const W = cw - left - right, H = ch - top - bottom;

      ctx.fillStyle = '#fbfcfa';
      ctx.fillRect(0, 0, cw, ch);
      // Dark Photoshop-style plot background so additive RGB screen blending produces true Yellow/Cyan/Magenta/White overlaps!
      ctx.fillStyle = '#1b2327';
      ctx.fillRect(left, top, W, H);

      const hi = sharedMax * 1.06;
      const Y = v => top + H * (1 - Math.min(v, hi) / hi);

      ctx.strokeStyle = '#2d393f';
      ctx.lineWidth = 1;
      const yMid = Y(hi * 0.5);
      ctx.beginPath(); ctx.moveTo(left, yMid); ctx.lineTo(left + W, yMid); ctx.stroke();

      // Additive Screen blending across R, G, B histograms
      const bw = W / 256;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, W, H);
      ctx.clip();
      ctx.globalCompositeOperation = 'screen';
      const channels = [
        [valsR, 'rgba(235, 58, 58, 0.90)'],
        [valsG, 'rgba(42, 198, 94, 0.90)'],
        [valsB, 'rgba(56, 130, 246, 0.92)'],
      ];
      for (const [arr, col] of channels) {
        ctx.fillStyle = col;
        for (let k = 0; k < 256; k++) {
          const v = arr[k];
          if (v <= 0) continue;
          const y = Y(v), hBar = Math.max(0.8, top + H - y);
          ctx.fillRect(left + k * bw, y, Math.max(1.15, bw * 1.02), hBar);
        }
      }
      ctx.restore();

      ctx.strokeStyle = '#c8d3cd';
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, W, H);

      ctx.font = '10.5px Segoe UI, sans-serif';
      ctx.fillStyle = '#6c7c74';
      for (let j = 0; j <= 2; j++) {
        const val = hi * j / 2;
        const y = Y(val);
        const txt = isProb ? val.toFixed(3) : (val >= 10000 ? (val / 1000).toFixed(1) + 'k' : String(Math.round(val)));
        ctx.textAlign = 'right';
        ctx.fillText(txt, left - 5, y + 4);
      }
      ctx.textAlign = 'center';
      for (const tick of [0, 128, 255]) {
        const x = left + (tick / 255) * W;
        ctx.fillText(String(tick), x, top + H + 15);
      }
    }

    function renderImage(im, nameLabel) {
      const N = im.gray.length;
      const isColor = detectColor(im.rgb, N);
      const isProb = value(root, 'hu-mode') === 'prob';

      const row1 = g(root, 'hu-row1');
      const origCard = g(root, 'hu-orig-card');
      const rgbHistCard = g(root, 'hu-rgb-hist-card');
      const row2 = g(root, 'hu-row2');
      const row3 = g(root, 'hu-row3');

      row1.className = isColor ? 'image-quad' : 'image-pair';
      for (const el of [origCard, rgbHistCard, row2, row3]) {
        el.hidden = !isColor;
        el.style.display = isColor ? '' : 'none';
      }

      const grayCounts = C.histogram(im.gray);
      const grayVals = isProb ? grayCounts.map(c => c / N) : grayCounts;

      if (isColor) {
        const chR = new Float64Array(N), chG = new Float64Array(N), chB = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          chR[i] = im.rgb[i * 4];
          chG[i] = im.rgb[i * 4 + 1];
          chB[i] = im.rgb[i * 4 + 2];
        }
        const cR = C.histogram(chR), cG = C.histogram(chG), cB = C.histogram(chB);
        const vR = isProb ? cR.map(c => c / N) : cR;
        const vG = isProb ? cG.map(c => c / N) : cG;
        const vB = isProb ? cB.map(c => c / N) : cB;
        const sharedMax = Math.max(isProb ? 0.005 : 1, ...vR, ...vG, ...vB);

        paint(g(root, 'hu-orig'), im.rgb, im.w, im.h, null, true);
        drawPhotoshopRgbHistogram(g(root, 'hu-rgb-hist'), vR, vG, vB, isProb, im.w, im.h, sharedMax);
        paint(g(root, 'hu-ch-r'), chR, im.w, im.h, null, false);
        paint(g(root, 'hu-ch-g'), chG, im.w, im.h, null, false);
        paint(g(root, 'hu-ch-b'), chB, im.w, im.h, null, false);
        drawSingleHistogram(g(root, 'hu-hist-r'), vR, isProb, im.w, im.h, '#d64242', sharedMax);
        drawSingleHistogram(g(root, 'hu-hist-g'), vG, isProb, im.w, im.h, '#249650', sharedMax);
        drawSingleHistogram(g(root, 'hu-hist-b'), vB, isProb, im.w, im.h, '#2e6dc4', sharedMax);

        g(root, 'hu-gray-label').textContent = '灰度化图像';
        g(root, 'hu-gray-cap').textContent = '0.299R + 0.587G + 0.114B';
        g(root, 'hu-hist-label').textContent = '灰度化图像的直方图';
      } else {
        g(root, 'hu-gray-label').textContent = '输入灰度图像';
        g(root, 'hu-gray-cap').textContent = '图像本身即为单通道灰度图';
        g(root, 'hu-hist-label').textContent = '灰度直方图';
      }

      paint(g(root, 'hu-gray'), im.gray, im.w, im.h, null, false);
      drawSingleHistogram(g(root, 'hu-hist'), grayVals, isProb, im.w, im.h, '#176d67');
      g(root, 'hu-hist-cap').textContent = isProb
        ? '纵轴：归一化概率 p(rₖ)'
        : '纵轴：像素频数 h(rₖ)';

      let minV = 255, maxV = 0, sum = 0;
      for (let i = 0; i < N; i++) {
        const v = im.gray[i];
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
        sum += v;
      }
      const mean = sum / N;
      let varSum = 0;
      for (let i = 0; i < N; i++) {
        const d = im.gray[i] - mean;
        varSum += d * d;
      }
      const std = Math.sqrt(varSum / N);
      const diag = std < 28
        ? '动态范围较窄（偏低对比度）'
        : mean < 85
          ? '整体偏暗（柱子集中偏左）'
          : mean > 175
            ? '整体偏亮（柱子集中偏右）'
            : '明暗分布较宽广（对比度良好）';

      g(root, 'hu-info').textContent =
        `当前图像：${nameLabel}（识别为${isColor ? '彩色图，已分三行展示 RGB 混叠直方图、灰度化及 R/G/B 单通道分解' : '灰度图，直接展示原图与灰度直方图'}｜尺寸 ${im.w}×${im.h} = ${N} 像素）｜灰度范围 [${Math.round(minV)}, ${Math.round(maxV)}]，均值 μ = ${fmt(mean, 1)}，标准差 σ = ${fmt(std, 1)}（${diag}）。`;
      root.dataset.ready = 'true';
    }

    async function update() {
      const id = ++serial;
      if (customImg) {
        renderImage(customImg, customImg.label);
        return;
      }
      const key = value(root, 'hu-preset');
      const im = await imageData(key, 440);
      if (id !== serial) return;
      renderImage(im, g(root, 'hu-preset').selectedOptions[0].textContent);
    }

    g(root, 'hu-preset').addEventListener('change', () => {
      customImg = null;
      g(root, 'hu-file').value = '';
      update();
    });
    g(root, 'hu-mode').addEventListener('change', update);
    g(root, 'hu-file').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 480;
          const factor = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * factor));
          const h = Math.max(1, Math.round(img.naturalHeight * factor));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d', {willReadFrequently: true});
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const rgb = ctx.getImageData(0, 0, w, h).data;
          const gray = new Float64Array(w * h);
          for (let i = 0; i < gray.length; i++) {
            gray[i] = C.byte(0.299 * rgb[i * 4] + 0.587 * rgb[i * 4 + 1] + 0.114 * rgb[i * 4 + 2]);
          }
          customImg = {w, h, rgb, gray, label: `本地文件 ${file.name}`};
          update();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    await update();
  };

  // 3-1.3 新增：直方图均衡化的思想原理——按暗到亮保序依次切出每份 1/256 像素并赋值 0..255
  initializers['eq-rank-lab'] = async section => {
    const rankImages = [
      ['monet-sunrise', '《日出·印象》（低对比度）'],
      ['dance', '低对比度舞者'],
      ['bird', '曝光不足小鸟'],
      ['landscape', '薄雾山景'],
    ];
    const root = mount(section, `<div class="controls">${select('eqr-source','测试图像',rankImages,'monet-sunrise')}<div class="control" style="flex:0 0 auto;display:flex;flex-direction:row;align-items:flex-end;gap:6px;flex-wrap:wrap"><button id="eqr-step1" class="primary">+1 步（下一份 1/256）</button><button id="eqr-step8">+8 步</button><button id="eqr-play">自动演示</button><button id="eqr-reset">清空重置</button></div></div><div class="controls">${range('eqr-k','已依次分配的灰度级数 k（共 256 份，每份占全图 1/256）',0,256,1,32)}</div><div class="image-pair">${figure('eqr-src','原图：橙红 = 本步选中的 1/256，淡青 = 已分配')}${figure('eqr-dst','目标结果图像：按顺序填入灰度 0 → 255')}</div><div class="plots">${plot('eqr-h-in','原图灰度直方图（橙色标出当前正在切分的原灰度）')}${plot('eqr-h-out','结果直方图（每级恰好 1/256 像素，逐级铺成均匀分布）')}</div><div class="result-strip" id="eqr-info" aria-live="polite"></div>`);

    let im = null;
    let order = null;
    let origHist = null;
    let timer = null;
    let serial = 0;

    function stopPlay() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      g(root, 'eqr-play').textContent = '自动演示';
    }

    // O(N) counting sort by gray value ascending; ties broken strictly left-to-right (x outer, y inner)
    function buildOrder(image) {
      const w = image.w, h = image.h, N = w * h;
      const counts = new Uint32Array(256);
      for (let i = 0; i < N; i++) counts[C.byte(image.gray[i])]++;
      const offsets = new Uint32Array(256);
      let acc = 0;
      for (let v = 0; v < 256; v++) { offsets[v] = acc; acc += counts[v]; }
      const ord = new Uint32Array(N);
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          const idx = y * w + x;
          const v = C.byte(image.gray[idx]);
          ord[offsets[v]++] = idx;
        }
      }
      return {ord, hist: Array.from(counts)};
    }

    function renderStep(k) {
      if (!im || !order) return;
      k = C.clamp(Math.round(k), 0, 256);
      g(root, 'eqr-k').value = String(k);
      ranges(root);

      const w = im.w, h = im.h, N = w * h;
      const srcRgb = new Uint8ClampedArray(N * 4);
      const dstRgb = new Uint8ClampedArray(N * 4);

      // Base: left = original grayscale, right = light transparency checkerboard (unfilled)
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const v = C.byte(im.gray[i]);
          const o = i * 4;
          srcRgb[o] = srcRgb[o + 1] = srcRgb[o + 2] = v;
          srcRgb[o + 3] = 255;

          const chk = (((x >> 3) + (y >> 3)) & 1) === 0 ? 240 : 225;
          dstRgb[o] = chk; dstRgb[o + 1] = chk + 3; dstRgb[o + 2] = chk + 1;
          dstRgb[o + 3] = 255;
        }
      }

      const outHist = new Array(256).fill(0);
      const prevEnd = k > 0 ? Math.floor((k - 1) * N / 256) : 0;
      const curEnd = Math.floor(k * N / 256);

      // Paint already-assigned slices 0 .. k-2
      for (let s = 0; s < k - 1; s++) {
        const a = Math.floor(s * N / 256), b = Math.floor((s + 1) * N / 256);
        outHist[s] = b - a;
        for (let p = a; p < b; p++) {
          const idx = order[p], o = idx * 4;
          const v = C.byte(im.gray[idx]);
          // Soft teal tint on source for already-assigned pixels
          srcRgb[o]     = Math.round(v * 0.72 + 23 * 0.28);
          srcRgb[o + 1] = Math.round(v * 0.72 + 109 * 0.28);
          srcRgb[o + 2] = Math.round(v * 0.72 + 103 * 0.28);
          // Assigned new gray s on destination
          dstRgb[o] = dstRgb[o + 1] = dstRgb[o + 2] = s;
        }
      }

      // Highlight latest slice k-1
      let rMin = -1, rMax = -1, batchCount = 0;
      if (k > 0) {
        const s = k - 1;
        outHist[s] = curEnd - prevEnd;
        batchCount = curEnd - prevEnd;
        rMin = 255; rMax = 0;
        for (let p = prevEnd; p < curEnd; p++) {
          const idx = order[p], o = idx * 4;
          const origV = C.byte(im.gray[idx]);
          if (origV < rMin) rMin = origV;
          if (origV > rMax) rMax = origV;
          // Vivid vermilion/amber highlight on source for the current 1/256 batch
          srcRgb[o] = 232; srcRgb[o + 1] = 92; srcRgb[o + 2] = 42;
          dstRgb[o] = dstRgb[o + 1] = dstRgb[o + 2] = s;
        }
      }

      paint(g(root, 'eqr-src'), srcRgb, w, h, null, true);
      paint(g(root, 'eqr-dst'), dstRgb, w, h, null, true);

      const inPeak = Math.max(1, ...origHist);
      const outPeak = Math.max(1, Math.ceil((N / 256) * 1.45));
      chart(g(root, 'eqr-h-in'), [{values: origHist, label: '原图频数', color: '#546861'}], {bars: true, max: inPeak, selected: rMax >= 0 ? rMax : -1, xEnd: 255});
      chart(g(root, 'eqr-h-out'), [{values: outHist, label: `目标均匀频数（≈ ${Math.round(N / 256)} / 级）`, color: '#176d67'}], {bars: true, max: outPeak, selected: k > 0 ? k - 1 : -1, xEnd: 255});

      const pct = (k / 256 * 100).toFixed(1);
      g(root, 'eqr-info').textContent = k === 0
        ? `尚未开始分配（0 / 256）｜全图共 ${N} 像素，按目标均匀分布每份 1/256 约含 ${Math.round(N / 256)} 个像素。点击“+1 步”或拖动滑块开始切分。`
        : `已完成第 ${k} / 256 份（累计 ${pct}% 像素）｜本步找出原图第 ${k} 暗的 1/256（${batchCount} 个像素，原灰度处于 ${rMin === rMax ? `r = ${rMin}` : `r ∈ [${rMin}, ${rMax}]`}，同灰度按先左后右切分），统一赋予新灰度 s = ${k - 1} 填入右图。`;
      root.dataset.ready = 'true';
    }

    async function loadSource() {
      stopPlay();
      const id = ++serial;
      const loaded = await imageData(value(root, 'eqr-source'), 320);
      if (id !== serial) return;
      im = loaded;
      const built = buildOrder(im);
      order = built.ord;
      origHist = built.hist;
      renderStep(num(root, 'eqr-k'));
    }

    g(root, 'eqr-source').addEventListener('change', loadSource);
    g(root, 'eqr-k').addEventListener('input', () => { stopPlay(); renderStep(num(root, 'eqr-k')); });
    g(root, 'eqr-step1').onclick = () => { stopPlay(); renderStep(Math.min(256, num(root, 'eqr-k') + 1)); };
    g(root, 'eqr-step8').onclick = () => { stopPlay(); renderStep(Math.min(256, num(root, 'eqr-k') + 8)); };
    g(root, 'eqr-reset').onclick = () => { stopPlay(); renderStep(0); };
    g(root, 'eqr-play').onclick = () => {
      if (timer) { stopPlay(); return; }
      if (num(root, 'eqr-k') >= 256) renderStep(0);
      g(root, 'eqr-play').textContent = '暂停演示';
      timer = setInterval(() => {
        if (!document.body.contains(root)) { stopPlay(); return; }
        const next = Math.min(256, num(root, 'eqr-k') + 2);
        renderStep(next);
        if (next >= 256) stopPlay();
      }, 45);
    };

    await loadSource();
  };

  // 3.03 L=8（720×900 = 648,000 像素，灰度级 0~7）真实图像的四步均衡化推演
  initializers['equalization-table'] = async section => {
    const root = mount(section, `<div class="image-pair">${figure('eq8-in','L=8 原图（乘 32 显示，偏暗）')}${figure('eq8-out','L=8 直方图均衡化结果（完成第 4 步后更新）')}</div><div class="progress-steps"><span>01 统计真实频数</span><span>02 求累积分布 CDF</span><span>03 计算 round(7×CDF)</span><span>04 合并频数并映射图像</span></div><div class="step-controls"><button id="eq-prev">上一步</button><span id="eq-step"></span><button id="eq-next" class="primary">下一步</button><button id="eq-all">直接看完整结果</button></div><div class="data-wrap"><table class="data-table" id="eq-table"></table></div><div class="plots">${plot('eq-input-h','原图 8 级灰度频数直方图 (0 ~ 7)')}${plot('eq-output-h','均衡化后 8 级灰度频数直方图 (0 ~ 7)')}</div><div class="result-strip" id="eq-summary"></div><p class="print-note">打印说明：表格显示当前步骤；查看完整解答时，请先点击“直接看完整结果”。</p>`);

    // Load native 720x900 pixels (max=1000 prevents downsampling so counts match MATLAB histcounts 100%)
    const im = await imageData('exp3-l8-portrait', 1000);
    const L = 8, counts = Array(L).fill(0);
    for (let i = 0; i < im.gray.length; i++) {
      const v = C.clamp(Math.round(im.gray[i]), 0, L - 1);
      counts[v]++;
    }
    const r = C.equalizeCounts(counts);
    const rawDisplay = Float64Array.from(im.gray, v => Math.min(255, v * 32));
    const eqDisplay = Float64Array.from(im.gray, v => Math.min(255, r.mapping[C.clamp(Math.round(v), 0, L - 1)] * 32));

    let step = 0;
    function update() {
      paint(g(root, 'eq8-in'), rawDisplay, im.w, im.h);
      paint(g(root, 'eq8-out'), step === 3 ? eqDisplay : rawDisplay, im.w, im.h);

      const table = g(root, 'eq-table');
      table.innerHTML = '<thead><tr><th>原灰度 rₖ</th><th>像素频数 nₖ</th><th>概率 p(rₖ) = nₖ/MN</th><th>累积分布 Fₖ</th><th>(L−1)Fₖ = 7Fₖ</th><th>新灰度 sₖ = round(7Fₖ)</th></tr></thead><tbody>' +
        counts.map((n, k) => `<tr><td>${k}</td><td>${n}</td><td>${(n / r.N).toFixed(5)}</td><td>${step >= 1 ? r.cdf[k].toFixed(5) : '—'}</td><td>${step >= 2 ? fmt((L - 1) * r.cdf[k], 4) : '—'}</td><td class="current">${step >= 2 ? r.mapping[k] : '—'}</td></tr>`).join('') +
        '</tbody>';
      $$('.progress-steps span', root).forEach((el, i) => el.classList.toggle('on', i <= step));
      g(root, 'eq-step').textContent = ['第 1 步：统计 0~7 级频数', '第 2 步：累加求 CDF', '第 3 步：乘 7 四舍五入建立映射表', '第 4 步：合并同级频数并输出图像'][step];
      g(root, 'eq-prev').disabled = step === 0;
      g(root, 'eq-next').disabled = step === 3;

      const maxBar = Math.max(...counts, ...r.output);
      chart(g(root, 'eq-input-h'), [{values: counts, label: '原图频数 nₖ'}], {bars: true, max: maxBar, xEnd: 7});
      chart(g(root, 'eq-output-h'), [{values: step === 3 ? r.output : Array(L).fill(0), label: step === 3 ? '均衡化后频数' : '完成第 4 步后显示', color: '#bb653e'}], {bars: true, max: maxBar, xEnd: 7});
      g(root, 'eq-summary').textContent =
        `图像尺寸 ${im.w} × ${im.h} = ${r.N} 像素，灰度级 L = 8（0 ~ 7）｜` +
        (step >= 2 ? `灰度映射表：[0..7] → [${r.mapping.join(', ')}]` : '点击“下一步”依次展开累积概率与灰度映射表') +
        (step === 3 ? `；输出各级频数：[${r.output.join(', ')}]（像素总数仍为 ${r.output.reduce((a, b) => a + b, 0)}）。` : '。');
      root.dataset.result = JSON.stringify(r);
      root.dataset.ready = 'true';
    }

    g(root, 'eq-prev').onclick = () => { step--; update(); };
    g(root, 'eq-next').onclick = () => { step++; update(); };
    g(root, 'eq-all').onclick = () => { step = 3; update(); };
    update();
  };

  initializers['equalization-image'] = async section => {
    const root = mount(section, `<div class="controls">${select('eq-image','测试图像',[['dance','低对比度舞者'],['landscape','薄雾山景'],['seeds','低对比度种子']],'dance')}</div><div class="image-pair">${figure('eq-img-in','输入原图')}${figure('eq-img-out','直方图均衡化结果')}</div><div class="source-credit" id="eq-img-credit"></div><div class="plots">${plot('eq-img-hist','前后直方图：频数')}${plot('eq-img-cdf','累计分布：输入与输出')}</div><div class="result-strip" id="eq-img-info"></div>`);
    let serial = 0;
    async function update() {
      const id = ++serial, im = await imageData(value(root, 'eq-image'));
      if (id !== serial) return;
      const r = C.equalize(im.gray), out = C.equalizeCounts(r.output);
      paint(g(root, 'eq-img-in'), im.gray, im.w, im.h);
      paint(g(root, 'eq-img-out'), r.values, im.w, im.h);
      chart(g(root, 'eq-img-hist'), [{values: r.counts, label: '输入'}, {values: r.output, label: '输出'}], {bars: true});
      chart(g(root, 'eq-img-cdf'), [{values: r.cdf, label: '输入CDF'}, {values: out.cdf, label: '输出CDF'}], {max: 1});
      g(root, 'eq-img-credit').textContent = credit(im);
      g(root, 'eq-img-info').textContent = `L=256；直接使用 round(255×CDF)，不减最小非零 CDF。输入使用 ${r.counts.filter(n=>n>0).length} 个灰度级，输出使用 ${r.output.filter(n=>n>0).length} 个灰度级；像素总数保持 ${r.N}。`;
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    await update();
  };

  initializers['matching-lab'] = async section => {
    const root = mount(section, `<div class="controls">${select('match-input','输入图像',[['dance','低对比度舞者'],['bird','曝光不足小鸟']],'dance')}${select('match-ref','参考图像',[['landscape','薄雾山景'],['seedsResult','高对比度种子参考图'],['spine','脊柱 MRI 原图']],'seedsResult')}</div><div class="image-triple">${figure('match-a','输入原图')}${figure('match-ref-img','参考图像')}${figure('match-result','匹配结果')}</div><div class="plots">${plot('match-cdf','输入 / 参考 / 输出 CDF')}${plot('match-lut','输入灰度 → 输出灰度')}</div><div class="result-strip" id="match-info"></div>`);
    let serial = 0;
    async function update() {
      const id = ++serial;
      const [a, b] = await Promise.all([imageData(value(root, 'match-input')), imageData(value(root, 'match-ref'))]);
      if (id !== serial) return;
      const r = C.matching(a.gray, b.gray), o = C.equalizeCounts(C.histogram(r.values));
      paint(g(root, 'match-a'), a.gray, a.w, a.h);
      paint(g(root, 'match-ref-img'), b.gray, b.w, b.h);
      paint(g(root, 'match-result'), r.values, a.w, a.h);
      chart(g(root, 'match-cdf'), [{values: r.source.cdf, label: '输入'}, {values: r.target.cdf, label: '参考'}, {values: o.cdf, label: '输出'}], {max: 1});
      chart(g(root, 'match-lut'), [{values: r.lut, label: '匹配映射'}], {max: 255});
      g(root, 'match-info').textContent = `输入：${a.label}；参考：${b.label}。按最近 CDF 匹配，并列取低灰度；参考图只提供目标灰度分布，不要求空间内容对应。`;
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    await update();
  };

  initializers['arithmetic-lab'] = async section => {
    const root = mount(section, `<div class="image-pair">${figure('blend-a','图像 A')}${figure('blend-b','图像 B')}</div><div class="controls">${select('blend-mode','混合方式（从简到繁）',[['constant','常数权重'],['gradient','横向渐变遮罩']],'constant')}${range('blend-weight','A 的权重 / 遮罩位置',0,1,.05,.5)}</div><div class="image-pair">${figure('blend-mask','权重遮罩 m（白色 = 1 取 A，黑色 = 0 取 B）')}${figure('blend-out','实时线性混合结果')}</div><div class="result-strip" id="blend-info"></div>`);
    const [a, b] = await Promise.all([imageData('blendA'), imageData('blendB')]);
    paint(g(root, 'blend-a'), a.rgb, a.w, a.h, null, true);
    paint(g(root, 'blend-b'), b.rgb, b.w, b.h, null, true);
    function update() {
      const mode = value(root, 'blend-mode'), weight = num(root, 'blend-weight'), out = new Float64Array(a.rgb.length), mask = new Float64Array(a.gray.length);
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
        const i = y * a.w + x, m = mode === 'gradient' ? C.clamp(1 - x / (a.w - 1) + 2 * (weight - .5), 0, 1) : weight;
        mask[i] = m * 255;
        for (let c = 0; c < 3; c++) out[i * 4 + c] = m * a.rgb[i * 4 + c] + (1 - m) * b.rgb[i * 4 + c];
      }
      paint(g(root, 'blend-mask'), mask, a.w, a.h);
      paint(g(root, 'blend-out'), out, a.w, a.h, null, true);
      g(root, 'blend-info').textContent = `${mode==='gradient'?'空间渐变混合 C = m(x)A + [1−m(x)]B；m(x) = clip(1−x/(W−1)+2(t−0.5), 0, 1)，当前位置参数 t = '+weight+'。':'常数权重线性混合 C = '+weight+'A + '+fmt(1-weight)+'B。'} 混合直接逐像素作用于 R、G、B 三个通道。`;
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    update();
  };

  function matrix(values, cols, {selected = -1, neighbors = [], inputs = false, prefix = '', precision = 2} = {}) {
    return `<div class="matrix" style="grid-template-columns:repeat(${cols},1fr)">${Array.from(values, (v, i) => {
      const cls = `${i===selected?'sel ':''}${neighbors.includes(i)?'neighbor ':''}${v<0?'negative':v!==0?'nonzero':''}`;
      return inputs
        ? `<input aria-label="核第${Math.floor(i/cols)+1}行第${i%cols+1}列" type="number" step="any" data-kernel="${i}" value="${fmt(v,6)}" class="${cls}">`
        : prefix
          ? `<button class="${cls}" data-${prefix}="${i}" title="第${Math.floor(i/cols)+1}行，第${i%cols+1}列：${fmt(v,5)}">${fmt(v,precision)}</button>`
          : `<span class="${cls}" title="${fmt(v,5)}">${fmt(v,precision)}</span>`;
    }).join('')}</div>`;
  }

  // 3-2.1 节首引入实验：3×3 区域平均点击验算与全图滑窗扫描动画
  initializers['sliding-avg-lab'] = async section => {
    if (section._swStop) section._swStop();
    const base = await imageData('ch3-2-landscape-sp', 42);
    const w = base.w, h = base.h, N = w * h, cell = 10;
    const src = Float64Array.from(base.gray);
    // 在低分辨率网格上植入固定位置的可点选椒盐噪点（含白盐粒 255 与黑胡椒 0），方便学生点击核对
    const noiseSeeds = [
      [11, 4, 0], [21, 3, 0], [29, 5, 255], [7, 9, 255], [18, 10, 0],
      [34, 9, 255], [14, 15, 255], [24, 14, 255], [31, 16, 0], [9, 19, 255],
      [20, 20, 0], [27, 21, 255], [16, 24, 255], [35, 23, 0]
    ];
    for (const [nx, ny, nv] of noiseSeeds) {
      if (nx < w && ny < h) src[ny * w + nx] = nv;
    }
    const outExact = new Float64Array(N);
    const outByte = new Uint8Array(N);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) s += C.sample(src, w, h, x + dx, y + dy, 'replicate');
        }
        outExact[y * w + x] = s / 9;
        outByte[y * w + x] = C.byte(s / 9);
      }
    }

    const root = mount(section,
      `<div class="step-controls" style="justify-content:space-between;margin:0 0 14px">` +
        `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">` +
          `<button type="button" id="sw-play" class="primary">▶ 播放滑窗计算动画</button>` +
          `<button type="button" id="sw-step">单步滑移 →</button>` +
          `<button type="button" id="sw-finish">显示完整结果</button>` +
        `</div>` +
        `<span id="sw-progress"></span>` +
      `</div>` +
      `<div class="image-pair">` +
        `${figure('sw-in', '含噪输入图像（点击任意像素移动 3×3 窗口）', '橙框为当前 3×3 邻域窗口，青色内框为中心像素。')}` +
        `${figure('sw-out', '3×3 区域平均滤波结果（点击像素亦可反查）', '橙框标示当前窗口算出的对应输出像素位置。')}` +
      `</div>` +
      `<div class="source-credit" id="sw-credit"></div>` +
      `<div class="matrix-area" style="margin-top:10px">` +
        `<div class="matrix-block"><div class="matrix-caption" id="sw-win-cap">当前 3×3 邻域像素值</div><div id="sw-win-grid"></div></div>` +
        `<span class="matrix-arrow">×</span>` +
        `<div class="matrix-block"><div class="matrix-caption">均值卷积核 w（全 1/9）</div><div id="sw-kernel-grid"></div></div>` +
        `<span class="matrix-arrow">→</span>` +
        `<div class="matrix-block" style="max-width:400px;text-align:left"><div class="matrix-caption">逐项相乘求和（等价于 9 像素算术平均）</div><div class="calc" id="sw-calc" aria-live="polite"></div></div>` +
      `</div>` +
      `<div class="result-strip" id="sw-info"></div>`
    );

    g(root, 'sw-kernel-grid').innerHTML = `<div class="matrix" style="grid-template-columns:repeat(3,1fr)">${Array(9).fill('<span class="nonzero" title="1/9 ≈ 0.1111">1/9</span>').join('')}</div>`;

    const cvIn = g(root, 'sw-in'), cvOut = g(root, 'sw-out'), playBtn = g(root, 'sw-play');
    cvIn.width = cvOut.width = w * cell;
    cvIn.height = cvOut.height = h * cell;
    cvIn.classList.add('clickable');
    cvOut.classList.add('clickable');
    g(root, 'sw-credit').textContent = credit(base);

    // 默认选中湖面上一颗白盐噪点 (24, 14)，直观展示孤立亮点如何被周围 8 个暗邻居拉平
    let px = Math.min(24, w - 2), py = Math.min(14, h - 2);
    let filledCount = N; // N 表示右图已完整显示；动画进行中为当前已算完像素数 (1..N)
    let animId = null, lastTs = 0, acc = 0;

    function stopAnim() {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
      if (playBtn) playBtn.textContent = filledCount < N ? '▶ 继续滑窗动画' : '▶ 播放滑窗计算动画';
    }
    section._swStop = stopAnim;

    function drawGridCanvas(cv, arr, limit, markX, markY, showWindow) {
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#edf2ee';
      ctx.fillRect(0, 0, w * cell, h * cell);
      for (let i = 0; i < N; i++) {
        const x = i % w, y = Math.floor(i / w);
        if (i < limit) {
          const v = C.byte(arr[i]);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#eef2ee' : '#e4ebe6';
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
      // 细像素网格线，增强像素方格与窗口移动的空间感
      ctx.strokeStyle = 'rgba(115, 132, 124, 0.16)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let x = 1; x < w; x++) { ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, h * cell); }
      for (let y = 1; y < h; y++) { ctx.moveTo(0, y * cell); ctx.lineTo(w * cell, y * cell); }
      ctx.stroke();

      if (showWindow) {
        const x0 = Math.max(0, (markX - 1) * cell), y0 = Math.max(0, (markY - 1) * cell);
        const x1 = Math.min(w * cell, (markX + 2) * cell), y1 = Math.min(h * cell, (markY + 2) * cell);
        ctx.fillStyle = 'rgba(235, 122, 52, 0.16)';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = '#e86f2c';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
        ctx.strokeStyle = '#17b5a8';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(markX * cell + 1, markY * cell + 1, cell - 2, cell - 2);
        const tagW = 54, tagH = 15;
        const tx = markX * cell + 24 + tagW <= w * cell ? markX * cell + 18 : Math.max(2, x0 - tagW - 3);
        const ty = y0 >= tagH + 3 ? y0 - tagH - 2 : Math.min(h * cell - tagH - 2, y1 + 2);
        ctx.fillStyle = 'rgba(28, 48, 57, 0.84)';
        ctx.fillRect(tx, ty, tagW, tagH);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        ctx.fillText('核 w: 1/9', tx + 5, ty + 11);
      } else {
        ctx.strokeStyle = '#e86f2c';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(markX * cell + 1, markY * cell + 1, cell - 2, cell - 2);
      }
    }

    function render() {
      drawGridCanvas(cvIn, src, N, px, py, true);
      drawGridCanvas(cvOut, outByte, filledCount, px, py, false);
      const win = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) win.push(C.sample(src, w, h, px + dx, py + dy, 'replicate'));
      }
      const sum = win.reduce((a, b) => a + b, 0);
      const idx = py * w + px;
      const origV = src[idx], newExact = outExact[idx], newV = outByte[idx];
      g(root, 'sw-win-cap').textContent = `输入 3×3 邻域（中心：第 ${py} 行，第 ${px} 列）`;
      g(root, 'sw-win-grid').innerHTML = matrix(win, 3, {selected: 4, precision: 0});
      g(root, 'sw-calc').textContent =
        win.map(v => `(1/9)×${v}`).join(' + ') + ` = (${win.join(' + ')}) ÷ 9 = ${sum} ÷ 9 ≈ ${fmt(newExact, 2)} → 取整 ${newV}`;
      g(root, 'sw-progress').textContent =
        filledCount < N ? `滑窗扫描进度：${filledCount} / ${N} 像素（第 ${py} 行，第 ${px} 列）` : `共 ${w}×${h} = ${N} 像素｜当前选中：第 ${py} 行，第 ${px} 列`;
      const onBorder = px === 0 || py === 0 || px === w - 1 || py === h - 1;
      g(root, 'sw-info').textContent =
        `位置（行 ${py}，列 ${px}）：原灰度 ${origV}，与全 1/9 卷积核逐项乘加（即求 3×3 算术平均）后输出 ${newV}` +
        (Math.abs(origV - newV) >= 60 ? '（孤立极端噪点被周围邻居显著拉平！）' : '（平缓区域邻域均值与原值接近，主体层次得以保留）') +
        (onBorder ? '；注：窗口悬出图像边界的一侧暂取紧邻边缘像素，边界处理详见下文第 2 小节。' : '。');
      root.dataset.ready = 'true';
    }

    function bindCanvasPick(cv) {
      cv.onclick = e => {
        stopAnim();
        const r = cv.getBoundingClientRect();
        px = C.clamp(Math.floor((e.clientX - r.left) / r.width * w), 0, w - 1);
        py = C.clamp(Math.floor((e.clientY - r.top) / r.height * h), 0, h - 1);
        const targetIdx = py * w + px;
        if (filledCount < N && targetIdx >= filledCount) filledCount = N;
        playBtn.textContent = filledCount < N ? '▶ 继续滑窗动画' : '▶ 播放滑窗计算动画';
        render();
      };
    }
    bindCanvasPick(cvIn);
    bindCanvasPick(cvOut);

    g(root, 'sw-step').onclick = () => {
      stopAnim();
      let cur = filledCount < N ? filledCount : (py * w + px + 1) % N;
      if (filledCount === N && cur === 0) filledCount = 1;
      else if (filledCount < N) filledCount = Math.min(N, filledCount + 1);
      const showIdx = filledCount < N ? filledCount - 1 : cur;
      px = showIdx % w;
      py = Math.floor(showIdx / w);
      playBtn.textContent = filledCount < N ? '▶ 继续滑窗动画' : '▶ 播放滑窗计算动画';
      render();
    };

    g(root, 'sw-finish').onclick = () => {
      stopAnim();
      filledCount = N;
      playBtn.textContent = '▶ 播放滑窗计算动画';
      render();
    };

    playBtn.onclick = () => {
      if (animId !== null) {
        stopAnim();
        return;
      }
      if (filledCount >= N) {
        filledCount = 1;
        px = 0;
        py = 0;
        render();
      }
      playBtn.textContent = '⏸ 暂停动画';
      lastTs = 0;
      acc = 0;
      function tick(ts) {
        if (!document.body.contains(playBtn)) {
          stopAnim();
          return;
        }
        if (!lastTs) lastTs = ts;
        const dt = Math.min(100, ts - lastTs);
        lastTs = ts;
        // 首行较慢（约 16 像素/秒）以便看清 3×3 窗口逐格右移与换行；第 2 行起平稳加速扫完全图
        const rate = filledCount <= w ? 16 : 210;
        acc += (dt / 1000) * rate;
        const steps = Math.floor(acc);
        if (steps >= 1) {
          acc -= steps;
          filledCount = Math.min(N, filledCount + steps);
          const cur = filledCount - 1;
          px = cur % w;
          py = Math.floor(cur / w);
          render();
        }
        if (filledCount >= N) {
          stopAnim();
          return;
        }
        animId = requestAnimationFrame(tick);
      }
      animId = requestAnimationFrame(tick);
    };

    render();
  };

  initializers['convolution-lab'] = async section => {
    const root = mount(section, `<div class="controls">${select('conv-mode','运算类型',[['corr','空间相关（不翻转滤波核）'],['conv','空间卷积（先将核旋转 180°）']],'corr')}</div><div class="matrix-area"><div class="matrix-block"><div class="matrix-caption">输入 f（5×5 中心单位脉冲，边界补零）</div><div id="conv-input-grid"></div></div><div class="matrix-block"><div class="matrix-caption">固定原始核 w（1–9 非对称核）</div><div id="conv-kernel-grid"></div></div><div class="matrix-block"><div class="matrix-caption">输出 g（点击格子选择计算位置）</div><div id="conv-output-grid"></div></div></div><div class="step-controls"><button id="conv-prev">← 上一位置</button><span id="conv-position"></span><button id="conv-next" class="primary">下一位置 →</button></div><div class="matrix-area"><div class="matrix-block"><div class="matrix-caption">当前 3×3 邻域窗口（含补零）</div><div id="conv-window"></div></div><span class="matrix-arrow">×</span><div class="matrix-block"><div class="matrix-caption" id="effective-label">有效核</div><div id="conv-effective"></div></div><span class="matrix-arrow">=</span><div class="matrix-block"><div class="matrix-caption">逐项乘积</div><div id="conv-products"></div></div></div><div class="calc" id="conv-sum" aria-live="polite"></div><div class="result-strip" id="conv-info"></div>`);
    const kernel = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const a = Array(25).fill(0);
    a[12] = 1;
    let pos = 6;
    function update() {
      const conv = value(root, 'conv-mode') === 'conv';
      const out = C.correlate(a, 5, 5, kernel, 3, 'zero', conv), x = pos % 5, y = Math.floor(pos / 5);
      const effective = conv ? kernel.slice().reverse() : kernel.slice(), win = [], neighbors = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        win.push(C.sample(a, 5, 5, x + i, y + j, 'zero'));
        if (x + i >= 0 && x + i < 5 && y + j >= 0 && y + j < 5) neighbors.push((y + j) * 5 + x + i);
      }
      g(root, 'conv-input-grid').innerHTML = matrix(a, 5, {neighbors, selected: pos, precision: 0});
      g(root, 'conv-kernel-grid').innerHTML = matrix(kernel, 3, {precision: 0});
      g(root, 'conv-output-grid').innerHTML = matrix(out, 5, {prefix: 'position', selected: pos, precision: 0});
      g(root, 'conv-window').innerHTML = matrix(win, 3, {selected: 4, precision: 0});
      g(root, 'conv-effective').innerHTML = matrix(effective, 3, {precision: 0});
      g(root, 'conv-products').innerHTML = matrix(win.map((v, i) => v * effective[i]), 3, {precision: 0});
      g(root, 'effective-label').textContent = conv ? '有效核：原核旋转 180°' : '有效核：保持原核方向';
      g(root, 'conv-position').textContent = `当前输出位置：第 ${y} 行，第 ${x} 列（从 0 起算）`;
      g(root, 'conv-sum').textContent = win.map((v, i) => `${v}×${effective[i]}`).join(' + ') + ` = ${out[pos]}`;
      g(root, 'conv-info').textContent = conv
        ? '当前为空间卷积：核旋转 180° 后再滑动乘加，5×5 中心单位脉冲激发出的非零响应恰与原始核 1–9 朝向一致。'
        : '当前为空间相关：不翻转核直接滑动乘加，5×5 中心单位脉冲激发出的非零响应呈倒置的 9–1 朝向。';
      $$('[data-position]', root).forEach(el => el.onclick = () => { pos = Number(el.dataset.position); update(); });
      root.dataset.result = JSON.stringify({input: a, kernel, effective, output: Array.from(out), pos});
      root.dataset.ready = 'true';
    }
    g(root, 'conv-mode').onchange = update;
    g(root, 'conv-prev').onclick = () => { pos = (pos + 24) % 25; update(); };
    g(root, 'conv-next').onclick = () => { pos = (pos + 1) % 25; update(); };
    update();
  };

  // 3-2.1 边界窗口对应关系与浅粉补零交互示意（固定 6×6 原图 + 3×3 全 1/9 核）
  initializers['padding-window-lab'] = async section => {
    const W = 6, H = 6, k = 3, a = 1;
    const f = [
      40,  50,  60,  60,  50,  40,
      50,  90, 120, 120,  90,  50,
      60, 120, 180, 180, 120,  60,
      60, 120, 180, 180, 120,  60,
      50,  90, 120, 120,  90,  50,
      40,  50,  60,  60,  50,  40
    ];
    const ker = Array(9).fill(1 / 9);
    const out = C.correlate(f, W, H, ker, k, 'zero', false);
    const root = mount(section,
      `<div class="matrix-area">` +
        `<div class="matrix-block">` +
          `<div class="matrix-caption" id="pw-in-cap">原图 f（6×6，青绿实线框）及当前 3×3 窗口（浅粉色为越界补 0）</div>` +
          `<div class="pad-stage-grid" id="pw-in-wrap"><div id="pw-in-grid"></div><div class="pad-img-frame" id="pw-img-box"></div><div class="pad-win-frame" id="pw-win-box"></div></div>` +
        `</div>` +
        `<span class="matrix-arrow">⇄</span>` +
        `<div class="matrix-block">` +
          `<div class="matrix-caption">结果图 g（6×6，点击任意位置观察左侧原图对应窗口）</div>` +
          `<div id="pw-out-grid"></div>` +
        `</div>` +
      `</div>` +
      `<div class="matrix-area" style="padding-top:6px">` +
        `<div class="matrix-block"><div class="matrix-caption" id="pw-sub-cap">当前 3×3 窗口数据</div><div id="pw-sub-grid"></div></div>` +
        `<span class="matrix-arrow">×</span>` +
        `<div class="matrix-block"><div class="matrix-caption">滤波核 w（3×3 全 1/9）</div><div id="pw-ker-grid"></div></div>` +
        `<span class="matrix-arrow">=</span>` +
        `<div class="matrix-block" style="max-width:340px;text-align:left"><div class="matrix-caption" id="pw-calc-cap">当前位置乘加结果</div><div class="calc" id="pw-calc" aria-live="polite"></div></div>` +
      `</div>` +
      `<div class="result-strip" id="pw-info" aria-live="polite"></div>`
    );

    g(root, 'pw-ker-grid').innerHTML = `<div class="matrix" style="grid-template-columns:repeat(3,1fr)">${Array(9).fill('<span class="nonzero" title="1/9 ≈ 0.1111">1/9</span>').join('')}</div>`;

    // 默认停在左上角点 (0, 0)，一眼看清窗口悬出原图外并由浅粉色补 0 的效果
    let gx = 0, gy = 0;

    function updateFrames() {
      const gridEl = g(root, 'pw-in-grid').querySelector('.matrix');
      if (!gridEl) return;
      const cells = gridEl.children;
      const totalCols = W + 2 * a;
      const imgTL = cells[a * totalCols + a];
      const imgBR = cells[(a + H - 1) * totalCols + (a + W - 1)];
      const winTL = cells[gy * totalCols + gx];
      const winBR = cells[(gy + k - 1) * totalCols + (gx + k - 1)];
      if (imgTL && imgBR) {
        const box = g(root, 'pw-img-box');
        box.style.left = (imgTL.offsetLeft - 2) + 'px';
        box.style.top = (imgTL.offsetTop - 2) + 'px';
        box.style.width = (imgBR.offsetLeft + imgBR.offsetWidth - imgTL.offsetLeft + 4) + 'px';
        box.style.height = (imgBR.offsetTop + imgBR.offsetHeight - imgTL.offsetTop + 4) + 'px';
      }
      if (winTL && winBR) {
        const wbox = g(root, 'pw-win-box');
        wbox.style.left = (winTL.offsetLeft - 2) + 'px';
        wbox.style.top = (winTL.offsetTop - 2) + 'px';
        wbox.style.width = (winBR.offsetLeft + winBR.offsetWidth - winTL.offsetLeft + 4) + 'px';
        wbox.style.height = (winBR.offsetTop + winBR.offsetHeight - winTL.offsetTop + 4) + 'px';
      }
    }

    function update() {
      const totalCols = W + 2 * a, totalRows = H + 2 * a;

      let inHtml = `<div class="matrix" style="grid-template-columns:repeat(${totalCols},1fr);border-color:transparent">`;
      let subHtml = `<div class="matrix" style="grid-template-columns:repeat(${k},1fr)">`;
      let insideCnt = 0, padCnt = 0;
      const winVals = [];

      for (let py = 0; py < totalRows; py++) {
        for (let px = 0; px < totalCols; px++) {
          const fx = px - a, fy = py - a;
          const inImg = fx >= 0 && fx < W && fy >= 0 && fy < H;
          const inWin = Math.abs(fx - gx) <= a && Math.abs(fy - gy) <= a;
          const isCenter = fx === gx && fy === gy;
          if (inImg) {
            const val = f[fy * W + fx];
            const cls = `${isCenter ? 'sel ' : inWin ? 'neighbor ' : ''}nonzero`;
            inHtml += `<button type="button" class="${cls}" data-pw-pick="${fy * W + fx}" title="原图 f(${fy}, ${fx}) = ${val}">${val}</button>`;
          } else if (inWin) {
            inHtml += `<span class="pad-zero" title="窗口越出原图边界，补 0">0</span>`;
          } else {
            inHtml += `<span class="pad-ghost" aria-hidden="true">·</span>`;
          }
        }
      }
      inHtml += `</div>`;

      for (let dy = -a; dy <= a; dy++) {
        for (let dx = -a; dx <= a; dx++) {
          const fx = gx + dx, fy = gy + dy;
          const inImg = fx >= 0 && fx < W && fy >= 0 && fy < H;
          const isCenter = dx === 0 && dy === 0;
          if (inImg) {
            insideCnt++;
            const val = f[fy * W + fx];
            winVals.push(val);
            subHtml += `<span class="${isCenter ? 'sel ' : 'neighbor '}nonzero" title="来自原图 f(${fy}, ${fx})">${val}</span>`;
          } else {
            padCnt++;
            winVals.push(0);
            subHtml += `<span class="pad-zero" title="越界位置补 0">0</span>`;
          }
        }
      }
      subHtml += `</div>`;

      const sumIn = winVals.reduce((s, v) => s + v, 0);
      const exactVal = out[gy * W + gx];

      g(root, 'pw-in-grid').innerHTML = inHtml;
      g(root, 'pw-sub-grid').innerHTML = subHtml;
      g(root, 'pw-sub-cap').textContent = `当前 3×3 窗口（原图内 ${insideCnt} 格 + 浅粉补零 ${padCnt} 格）`;
      g(root, 'pw-calc-cap').textContent = `对应输出像素 g(${gy}, ${gx})`;
      g(root, 'pw-calc').textContent = `(${winVals.join(' + ')}) × (1/9) = ${sumIn} ÷ 9 ≈ ${fmt(exactVal, 1)} → 取整 ${Math.round(exactVal)}`;
      g(root, 'pw-out-grid').innerHTML = `<div class="matrix" style="grid-template-columns:repeat(${W},1fr)">` +
        Array.from(out, (v, i) => {
          const y = Math.floor(i / W), x = i % W;
          const onEdge = x < a || x >= W - a || y < a || y >= H - a;
          const cls = `${i === gy * W + gx ? 'sel ' : ''}nonzero`;
          return `<button type="button" class="${cls}" data-pw-pick="${i}" title="结果图 g(${y}, ${x}) ≈ ${fmt(v, 1)}${onEdge ? '（靠近边界，需补零）' : '（内部位置，无需补零）'}">${Math.round(v)}</button>`;
        }).join('') + `</div>`;

      g(root, 'pw-info').textContent = padCnt > 0
        ? `当前选中结果图边角位置 g(${gy}, ${gx})：3×3 窗口有 ${padCnt} 个位置悬在原图 f 外面（以浅粉色显示补出的 0），与全 1/9 核乘加得 ${sumIn} ÷ 9 ≈ ${fmt(exactVal, 1)}。试着点击中央内部格子（如第 2 行第 3 列）对比无需补零的情形！`
        : `当前选中结果图内部位置 g(${gy}, ${gx})：3×3 窗口全部 9 格都完整落在原图 f 内部，无需补零，与全 1/9 核乘加得 ${sumIn} ÷ 9 ≈ ${fmt(exactVal, 1)}。试着点击最外圈边角格子，观察悬出边界的浅粉色补零区！`;

      $$('[data-pw-pick]', root).forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.pwPick);
          gy = Math.floor(idx / W);
          gx = idx % W;
          update();
        };
      });
      requestAnimationFrame(updateFrames);
      root.dataset.ready = 'true';
    }

    update();
  };

  // --- 3-2.3 辅助函数：可分离高斯平滑（复制填充 duplicate/replicate）及 7×7 局部视野 + 3×3 参与运算区域渲染 ---
  function sepGaussianReplicate(gray, w, h, k, sigma) {
    const r = (k - 1) >> 1;
    const ker = new Float64Array(k);
    let sum = 0;
    for (let i = -r; i <= r; i++) {
      const v = Math.exp(-(i * i) / (2 * sigma * sigma));
      ker[i + r] = v;
      sum += v;
    }
    for (let i = 0; i < k; i++) ker[i] /= sum;
    const tmp = new Float64Array(w * h);
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let i = -r; i <= r; i++) {
          const sx = x + i < 0 ? 0 : (x + i >= w ? w - 1 : x + i);
          acc += gray[rowOff + sx] * ker[i + r];
        }
        tmp[rowOff + x] = acc;
      }
    }
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let j = -r; j <= r; j++) {
          const sy = y + j < 0 ? 0 : (y + j >= h ? h - 1 : y + j);
          acc += tmp[sy * w + x] * ker[j + r];
        }
        out[y * w + x] = acc;
      }
    }
    return out;
  }

  function meanAbsDiff(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
    return s / Math.max(1, a.length);
  }

  function drawFovOverlay(cv, w, h, px, py) {
    const ctx = cv.getContext('2d');
    ctx.save();
    const padOuter = Math.max(3.5, Math.min(w, h) * 0.018);
    ctx.strokeStyle = '#17b5a8';
    ctx.lineWidth = Math.max(1.4, Math.min(w, h) * 0.0055);
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(px - padOuter, py - padOuter, padOuter * 2 + 1, padOuter * 2 + 1);
    ctx.setLineDash([]);
    const padInner = Math.max(1.5, Math.min(w, h) * 0.0075);
    ctx.strokeStyle = '#ff7a2f';
    ctx.lineWidth = Math.max(1.6, Math.min(w, h) * 0.0065);
    ctx.strokeRect(px - padInner, py - padInner, padInner * 2 + 1, padInner * 2 + 1);
    ctx.restore();
  }

  function renderFov7x7(arr, w, h, cx, cy) {
    let html = `<div class="matrix fov-matrix" style="grid-template-columns:repeat(7,1fr)">`;
    const win3 = [];
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const v = Math.round(C.sample(arr, w, h, cx + dx, cy + dy, 'replicate'));
        const in3 = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
        const isCenter = dx === 0 && dy === 0;
        if (in3) win3.push(v);
        const cls = isCenter ? 'sel nonzero' : (in3 ? 'neighbor nonzero' : 'fov-outer');
        const fx = C.clamp(cx + dx, 0, w - 1), fy = C.clamp(cy + dy, 0, h - 1);
        html += `<button type="button" class="${cls}" data-fov-dx="${dx}" data-fov-dy="${dy}" title="点击将中心移至 (行 ${fy}, 列 ${fx})，灰度 = ${v}">${v}</button>`;
      }
    }
    html += `</div>`;
    return {html, win3};
  }

  function positionFovFrame(wrapEl) {
    const gridEl = wrapEl.querySelector('.fov-matrix');
    const frameEl = wrapEl.querySelector('.fov-win-frame');
    if (!gridEl || !frameEl || gridEl.children.length < 49) return;
    const tl = gridEl.children[2 * 7 + 2];
    const br = gridEl.children[4 * 7 + 4];
    frameEl.style.left = (tl.offsetLeft - 2) + 'px';
    frameEl.style.top = (tl.offsetTop - 2) + 'px';
    frameEl.style.width = (br.offsetLeft + br.offsetWidth - tl.offsetLeft + 4) + 'px';
    frameEl.style.height = (br.offsetTop + br.offsetHeight - tl.offsetTop + 4) + 'px';
  }

  // 3-2.3 实验：高斯核尺寸截断规则验证（尺寸 3, 7, 11, 21, 31, 51；以较广的 99×99 高斯核作参照；按钮选 σ = 3, 5, 11；复制填充）
  initializers['gauss-trunc-lab'] = async section => {
    const sizes = [3, 7, 11, 21, 31, 51];
    const sigmas = [3, 5, 11];
    const refK = 99;
    const im = await imageData('test', 220);
    const cacheBySigma = new Map();

    const makeCards = list => list.map(k =>
      `<figure class="figure-stage"><span class="figure-label" id="gt-lbl-${k}">${k}×${k} 高斯核</span><canvas id="gt-cv-${k}" aria-label="${k}×${k} 高斯核滤波结果" role="img"></canvas><figcaption id="gt-cap-${k}"></figcaption></figure>`
    ).join('');

    const root = mount(section,
      `<div class="step-controls" style="justify-content:space-between;margin:0 0 16px">` +
        `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">` +
          `<span style="font-weight:600;color:#35594e">选择高斯标准差 σ：</span>` +
          sigmas.map(s => `<button type="button" data-gt-sigma="${s}" id="gt-btn-${s}">σ = ${s}</button>`).join('') +
        `</div>` +
        `<span style="font-size:11.5px;color:#5f7068">边界统一采用复制填充（duplicate / replicate）</span>` +
      `</div>` +
      `<div class="image-triple">${makeCards([3, 7, 11])}</div>` +
      `<div class="image-triple" style="margin-top:14px">${makeCards([21, 31, 51])}</div>` +
      `<div class="result-strip" id="gt-info" aria-live="polite"></div>`
    );

    let curSigma = 3;

    function getComputed(sigma) {
      if (cacheBySigma.has(sigma)) return cacheBySigma.get(sigma);
      const refOut = sepGaussianReplicate(im.gray, im.w, im.h, refK, sigma);
      const outs = sizes.map(k => sepGaussianReplicate(im.gray, im.w, im.h, k, sigma));
      const maesRef = outs.map(o => meanAbsDiff(o, refOut));
      const pack = {outs, maesRef};
      cacheBySigma.set(sigma, pack);
      return pack;
    }

    function render() {
      for (const s of sigmas) {
        g(root, `gt-btn-${s}`).classList.toggle('primary', s === curSigma);
      }
      const {outs, maesRef} = getComputed(curSigma);

      sizes.forEach((k, i) => {
        paint(g(root, `gt-cv-${k}`), outs[i], im.w, im.h);
        g(root, `gt-lbl-${k}`).textContent = `${k}×${k} 高斯核`;
        g(root, `gt-cap-${k}`).textContent = `与 99×99 高斯核的平均灰度差：${fmt(maesRef[i], 3)}`;
      });

      g(root, 'gt-info').textContent =
        curSigma === 3
          ? `当前 σ = 3（6σ = 18）：留意后三幅图（21×21、31×31、51×51）视觉差异极小，与较广的 99×99 高斯核的平均灰度差已降至 ${fmt(maesRef[3], 3)} 以内，说明核尺寸跨过 ⌈6σ⌉ 奇数（19×19）后继续扩窗几乎不改变结果。`
          : curSigma === 5
            ? `当前 σ = 5（6σ = 30）：前四幅图模糊度持续加深，而最后两幅图（31×31 与 51×51）视觉差异已非常微弱，与 99×99 高斯核的平均灰度差均小于 ${fmt(maesRef[4], 3)}。`
            : `当前 σ = 11（6σ = 66）：由于 51×51 仍小于 6σ 宽度，从 3×3 到 51×51 画面始终在继续变模糊（51×51 与 99×99 高斯核的平均灰度差仍有 ${fmt(maesRef[5], 2)}）。`;
      root.dataset.ready = 'true';
    }

    for (const s of sigmas) {
      g(root, `gt-btn-${s}`).onclick = () => { curSigma = s; render(); };
    }
    render();
  };

  // 3-2.4 实验 1：复现 3-2.1 含噪风景图——原图、3×3 盒式滤波、3×3 中值滤波同屏对比 + 7×7 视野内 3×3 运算矩阵点选观察
  initializers['median-vs-box-lab'] = async section => {
    const im = await imageData('ch3-2-landscape-sp', 540);
    const w = im.w, h = im.h;
    const outBox = C.smooth(im.gray, w, h, 'mean', 3);
    const outMed = C.smooth(im.gray, w, h, 'median', 3);

    let px = Math.min(101, w - 4), py = Math.min(199, h - 4);

    const root = mount(section,
      `<div class="step-controls" style="justify-content:space-between;margin:0 0 14px">` +
        `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">` +
          `<button type="button" id="mvb-salt" class="primary">📍 跳至湖面盐噪声点 (255)</button>` +
          `<button type="button" id="mvb-pep">📍 跳至水面椒噪声点 (0)</button>` +
          `<span style="font-size:11.5px;color:#5f7068">（也可直接点击上方任一图像或下方 7×7 矩阵任意格子切换位置）</span>` +
        `</div>` +
      `</div>` +
      `<div class="image-triple">` +
        `${figure('mvb-in', '(a) 含椒盐噪声的风景原图（点击选区）', '青色虚线为 7×7 局部视野，橙框为中心 3×3 运算窗口。')}` +
        `${figure('mvb-box', '(b) 3×3 盒式均值滤波结果', '噪点被摊成灰斑，且山脊边缘轻度变糊。')}` +
        `${figure('mvb-med', '(c) 3×3 中值滤波结果', '孤立盐噪声与椒噪声无痕消失，山林与水岸轮廓清晰。')}` +
      `</div>` +
      `<div class="source-credit" id="mvb-credit"></div>` +
      `<div class="matrix-area" style="margin-top:12px;align-items:flex-start">` +
        `<div class="matrix-block">` +
          `<div class="matrix-caption" id="mvb-fov-cap">原图 7×7 局部视野（橙框内 3×3 区域参与当前像素运算）</div>` +
          `<div class="fov-stage-grid" id="mvb-fov-wrap"><div id="mvb-fov-grid"></div><div class="fov-win-frame"></div></div>` +
        `</div>` +
        `<div class="matrix-block" style="flex:1;min-width:290px;max-width:460px;text-align:left">` +
          `<div class="matrix-caption">中心 3×3 运算区：盒式均值 vs. 中值排序实时对照</div>` +
          `<div class="calc" id="mvb-calc" aria-live="polite"></div>` +
        `</div>` +
      `</div>` +
      `<div class="result-strip" id="mvb-info"></div>`
    );

    g(root, 'mvb-credit').textContent = credit(im);
    const cvs = [g(root, 'mvb-in'), g(root, 'mvb-box'), g(root, 'mvb-med')];
    cvs.forEach(cv => cv.classList.add('clickable'));

    function render() {
      paint(cvs[0], im.gray, w, h);
      paint(cvs[1], outBox, w, h);
      paint(cvs[2], outMed, w, h);
      cvs.forEach(cv => drawFovOverlay(cv, w, h, px, py));

      const {html, win3} = renderFov7x7(im.gray, w, h, px, py);
      g(root, 'mvb-fov-cap').textContent = `原图 7×7 局部视野（中心：行 ${py}，列 ${px}；橙框为参与运算的 3×3 窗口）`;
      const wrap = g(root, 'mvb-fov-wrap');
      g(root, 'mvb-fov-grid').innerHTML = html;
      requestAnimationFrame(() => positionFovFrame(wrap));

      const sum9 = win3.reduce((a, b) => a + b, 0);
      const idx = py * w + px;
      const origV = Math.round(im.gray[idx]);
      const boxExact = outBox[idx], boxV = C.byte(boxExact);
      const sorted = win3.slice().sort((a, b) => a - b);
      const medV = sorted[4];
      const rankedStr = sorted.map((v, i) => i === 4 ? `【${v}】` : String(v)).join(', ');

      g(root, 'mvb-calc').innerHTML =
        `<div><strong>① 3×3 盒式均值滤波：</strong>(${win3.join(' + ')}) ÷ 9 = ${sum9} ÷ 9 ≈ ${fmt(boxExact, 1)} → 输出 <strong>${boxV}</strong></div>` +
        `<div style="margin-top:8px;border-top:1px dashed #d5ded8;padding-top:8px"><strong>② 3×3 中值滤波（9 数升序取第 5 名）：</strong><br>[${rankedStr}] → 输出 <strong>${medV}</strong></div>`;

      g(root, 'mvb-info').textContent =
        `当前位置（行 ${py}，列 ${px}）：原灰度 ${origV}｜盒式均值输出 ${boxV}，中值滤波输出 ${medV}。` +
        ((origV === 255 || origV === 0) ? ' 极端脉冲噪点在排序中被推至首尾两端，中位数稳稳取回周围正常背景灰度，而算术平均却被极端值拉偏留下了灰斑。' : '');

      $$('[data-fov-dx]', wrap).forEach(btn => {
        btn.onclick = () => {
          px = C.clamp(px + Number(btn.dataset.fovDx), 0, w - 1);
          py = C.clamp(py + Number(btn.dataset.fovDy), 0, h - 1);
          g(root, 'mvb-salt').classList.remove('primary');
          g(root, 'mvb-pep').classList.remove('primary');
          render();
        };
      });
      root.dataset.ready = 'true';
    }

    cvs.forEach(cv => {
      pixelClick(cv, im, (x, y) => {
        px = x; py = y;
        g(root, 'mvb-salt').classList.remove('primary');
        g(root, 'mvb-pep').classList.remove('primary');
        render();
      });
    });

    g(root, 'mvb-salt').onclick = () => {
      px = 101; py = 199;
      g(root, 'mvb-salt').classList.add('primary');
      g(root, 'mvb-pep').classList.remove('primary');
      render();
    };
    g(root, 'mvb-pep').onclick = () => {
      px = 394; py = 208;
      g(root, 'mvb-pep').classList.add('primary');
      g(root, 'mvb-salt').classList.remove('primary');
      render();
    };

    render();
  };

  // 3-2.4 实验 2（独立）：最小值滤波处理盐噪声电路板 + 两个跳转按钮（盐噪声点处 vs. 被扩大的暗引脚边缘）
  initializers['min-filter-lab'] = async section => {
    const im = await imageData('ch3-2-circuit-salt', 420);
    const w = im.w, h = im.h;
    const outMin = C.smooth(im.gray, w, h, 'min', 3);
    const NOISE_PT = {x: 191, y: 60};
    const EDGE_PT  = {x: 48,  y: 24};
    let px = NOISE_PT.x, py = NOISE_PT.y, activePreset = 'noise';

    const root = mount(section,
      `<div class="step-controls" style="justify-content:flex-start;margin:0 0 14px">` +
        `<button type="button" id="min-btn-noise" class="primary">📍 跳转到盐噪声点处</button>` +
        `<button type="button" id="min-btn-edge">📍 跳转到被扩大的暗引脚边缘</button>` +
        `<span style="font-size:11.5px;color:#5f7068">（也可直接点击图像或下方 7×7 矩阵任意像素）</span>` +
      `</div>` +
      `<div class="image-pair">` +
        `${figure('min-in', '含“盐噪声”的电路板原图（点击选区）', '青色虚线为 7×7 视野，橙框为中心 3×3 窗口。')}` +
        `${figure('min-out', '3×3 最小值滤波结果', '盐噪声被彻底滤除；留意黑色引脚变粗一圈、白色圆焊盘缩窄一圈。')}` +
      `</div>` +
      `<div class="matrix-area" style="margin-top:12px;align-items:flex-start">` +
        `<div class="matrix-block">` +
          `<div class="matrix-caption" id="min-fov-cap">原图 7×7 局部视野（中心橙框 3×3 取最小值）</div>` +
          `<div class="fov-stage-grid" id="min-fov-wrap"><div id="min-fov-grid"></div><div class="fov-win-frame"></div></div>` +
        `</div>` +
        `<div class="matrix-block" style="flex:1;min-width:280px;max-width:440px;text-align:left">` +
          `<div class="matrix-caption">中心 3×3 窗口排序取队首（最小值）</div>` +
          `<div class="calc" id="min-calc" aria-live="polite"></div>` +
        `</div>` +
      `</div>` +
      `<div class="result-strip" id="min-info"></div>`
    );

    const cvIn = g(root, 'min-in'), cvOut = g(root, 'min-out');
    cvIn.classList.add('clickable');
    cvOut.classList.add('clickable');

    function render() {
      g(root, 'min-btn-noise').classList.toggle('primary', activePreset === 'noise');
      g(root, 'min-btn-edge').classList.toggle('primary', activePreset === 'edge');
      paint(cvIn, im.gray, w, h);
      paint(cvOut, outMin, w, h);
      drawFovOverlay(cvIn, w, h, px, py);
      drawFovOverlay(cvOut, w, h, px, py);

      const {html, win3} = renderFov7x7(im.gray, w, h, px, py);
      g(root, 'min-fov-cap').textContent = `原图 7×7 局部视野（中心：行 ${py}，列 ${px}；橙框为 3×3 窗口）`;
      const wrap = g(root, 'min-fov-wrap');
      g(root, 'min-fov-grid').innerHTML = html;
      requestAnimationFrame(() => positionFovFrame(wrap));

      const origV = Math.round(im.gray[py * w + px]);
      const sorted = win3.slice().sort((a, b) => a - b);
      const minV = sorted[0];
      const rankedStr = sorted.map((v, i) => i === 0 ? `【${v}】` : String(v)).join(', ');

      g(root, 'min-calc').innerHTML =
        `<div><strong>中心像素原值：</strong>${origV}</div>` +
        `<div style="margin-top:6px"><strong>3×3 窗口 9 数升序排列（取第 1 名最小值）：</strong><br>[${rankedStr}] → 输出 <strong>${minV}</strong></div>`;

      g(root, 'min-info').textContent =
        activePreset === 'noise'
          ? `盐噪声点处（行 ${py}，列 ${px}）：中心盐噪声点 255 被排到队尾，3×3 最小值直接取回周围灰度 ${minV}，盐噪声被干净抹除。请点击上方“📍 跳转到被扩大的暗引脚边缘”观察几何效应！`
          : activePreset === 'edge'
            ? `暗引脚边缘处（行 ${py}，列 ${px}）：该像素原本属于亮背景（灰度 ${origV}），只因 3×3 窗口右侧碰到了黑色引脚（灰度 ${minV}），取最小值后亮背景像素直接被拉黑为 ${minV}——导致暗色区域向外扩张一圈、亮色物体向内收缩一圈！`
            : `当前位置（行 ${py}，列 ${px}）：原灰度 ${origV} → 3×3 邻域最小值输出 ${minV}。凡窗口触及暗区的边缘像素均会被最小值拉暗，使暗区扩大、亮区缩小。`;

      $$('[data-fov-dx]', wrap).forEach(btn => {
        btn.onclick = () => {
          px = C.clamp(px + Number(btn.dataset.fovDx), 0, w - 1);
          py = C.clamp(py + Number(btn.dataset.fovDy), 0, h - 1);
          activePreset = '';
          render();
        };
      });
      root.dataset.ready = 'true';
    }

    [cvIn, cvOut].forEach(cv => pixelClick(cv, im, (x, y) => { px = x; py = y; activePreset = ''; render(); }));
    g(root, 'min-btn-noise').onclick = () => { px = NOISE_PT.x; py = NOISE_PT.y; activePreset = 'noise'; render(); };
    g(root, 'min-btn-edge').onclick = () => { px = EDGE_PT.x; py = EDGE_PT.y; activePreset = 'edge'; render(); };
    render();
  };

  // 3-2.4 实验 3（独立）：最大值滤波处理椒噪声电路板 + 两个跳转按钮（椒噪声点处 vs. 被扩大的亮焊盘边缘）
  initializers['max-filter-lab'] = async section => {
    const im = await imageData('ch3-2-circuit-pepper', 420);
    const w = im.w, h = im.h;
    const outMax = C.smooth(im.gray, w, h, 'max', 3);
    const NOISE_PT = {x: 182, y: 60};
    const EDGE_PT  = {x: 52,  y: 99};
    let px = NOISE_PT.x, py = NOISE_PT.y, activePreset = 'noise';

    const root = mount(section,
      `<div class="step-controls" style="justify-content:flex-start;margin:0 0 14px">` +
        `<button type="button" id="max-btn-noise" class="primary">📍 跳转到椒噪声点处</button>` +
        `<button type="button" id="max-btn-edge">📍 跳转到被扩大的亮焊盘边缘</button>` +
        `<span style="font-size:11.5px;color:#5f7068">（也可直接点击图像或下方 7×7 矩阵任意像素）</span>` +
      `</div>` +
      `<div class="image-pair">` +
        `${figure('max-in', '含“椒噪声”的电路板原图（点击选区）', '青色虚线为 7×7 视野，橙框为中心 3×3 窗口。')}` +
        `${figure('max-out', '3×3 最大值滤波结果', '椒噪声被彻底滤除；留意白色圆形焊盘向外胖了一圈、黑色细引脚变细一圈。')}` +
      `</div>` +
      `<div class="matrix-area" style="margin-top:12px;align-items:flex-start">` +
        `<div class="matrix-block">` +
          `<div class="matrix-caption" id="max-fov-cap">原图 7×7 局部视野（中心橙框 3×3 取最大值）</div>` +
          `<div class="fov-stage-grid" id="max-fov-wrap"><div id="max-fov-grid"></div><div class="fov-win-frame"></div></div>` +
        `</div>` +
        `<div class="matrix-block" style="flex:1;min-width:280px;max-width:440px;text-align:left">` +
          `<div class="matrix-caption">中心 3×3 窗口排序取队尾（最大值）</div>` +
          `<div class="calc" id="max-calc" aria-live="polite"></div>` +
        `</div>` +
      `</div>` +
      `<div class="result-strip" id="max-info"></div>`
    );

    const cvIn = g(root, 'max-in'), cvOut = g(root, 'max-out');
    cvIn.classList.add('clickable');
    cvOut.classList.add('clickable');

    function render() {
      g(root, 'max-btn-noise').classList.toggle('primary', activePreset === 'noise');
      g(root, 'max-btn-edge').classList.toggle('primary', activePreset === 'edge');
      paint(cvIn, im.gray, w, h);
      paint(cvOut, outMax, w, h);
      drawFovOverlay(cvIn, w, h, px, py);
      drawFovOverlay(cvOut, w, h, px, py);

      const {html, win3} = renderFov7x7(im.gray, w, h, px, py);
      g(root, 'max-fov-cap').textContent = `原图 7×7 局部视野（中心：行 ${py}，列 ${px}；橙框为 3×3 窗口）`;
      const wrap = g(root, 'max-fov-wrap');
      g(root, 'max-fov-grid').innerHTML = html;
      requestAnimationFrame(() => positionFovFrame(wrap));

      const origV = Math.round(im.gray[py * w + px]);
      const sorted = win3.slice().sort((a, b) => a - b);
      const maxV = sorted[8];
      const rankedStr = sorted.map((v, i) => i === 8 ? `【${v}】` : String(v)).join(', ');

      g(root, 'max-calc').innerHTML =
        `<div><strong>中心像素原值：</strong>${origV}</div>` +
        `<div style="margin-top:6px"><strong>3×3 窗口 9 数升序排列（取第 9 名最大值）：</strong><br>[${rankedStr}] → 输出 <strong>${maxV}</strong></div>`;

      g(root, 'max-info').textContent =
        activePreset === 'noise'
          ? `椒噪声点处（行 ${py}，列 ${px}）：中心椒噪声点 0 被排到队首，3×3 最大值直接取回周围灰度 ${maxV}，椒噪声被干净抹除。请点击上方“📍 跳转到被扩大的亮焊盘边缘”观察几何效应！`
          : activePreset === 'edge'
            ? `亮焊盘外缘处（行 ${py}，列 ${px}）：该像素原本是灰暗基板（灰度 ${origV}），只因 3×3 窗口右下角碰到了亮白色圆焊盘（灰度 ${maxV}），取最大值后直接被拉亮为 ${maxV}——导致亮色区域向外扩张一圈、暗色引脚向内收缩变细一圈！`
            : `当前位置（行 ${py}，列 ${px}）：原灰度 ${origV} → 3×3 邻域最大值输出 ${maxV}。凡窗口触及亮区的边缘像素均会被最大值拉亮，使亮区扩大、暗区缩小。`;

      $$('[data-fov-dx]', wrap).forEach(btn => {
        btn.onclick = () => {
          px = C.clamp(px + Number(btn.dataset.fovDx), 0, w - 1);
          py = C.clamp(py + Number(btn.dataset.fovDy), 0, h - 1);
          activePreset = '';
          render();
        };
      });
      root.dataset.ready = 'true';
    }

    [cvIn, cvOut].forEach(cv => pixelClick(cv, im, (x, y) => { px = x; py = y; activePreset = ''; render(); }));
    g(root, 'max-btn-noise').onclick = () => { px = NOISE_PT.x; py = NOISE_PT.y; activePreset = 'noise'; render(); };
    g(root, 'max-btn-edge').onclick = () => { px = EDGE_PT.x; py = EDGE_PT.y; activePreset = 'edge'; render(); };
    render();
  };

  // --- 3-2.5 观察拉普拉斯实验 A：月球四邻域拉普拉斯响应与局部邻域三维曲面地形（含 z = 0 半透明水平基准面开关） ---
  function drawRoiBox(cv, px, py, r) {
    const ctx = cv.getContext('2d');
    ctx.save();
    ctx.strokeStyle = '#ff7a2f';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - r, py - r, r * 2 + 1, r * 2 + 1);
    ctx.restore();
  }

  function renderSignedLaplacian3D(canvas, grid, gw, gh, {az = -38, el = 30, zBound = 120, showZeroPlane = true} = {}) {
    const W = 620, H = 356;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f6f8f6';
    ctx.fillRect(0, 0, W, H);

    const azR = az * Math.PI / 180, elR = el * Math.PI / 180;
    const cosA = Math.cos(azR), sinA = Math.sin(azR), cosE = Math.cos(elR), sinE = Math.sin(elR);
    const zMin = -zBound, zMax = zBound, spanZ = Math.max(1e-6, zMax - zMin);
    const scaleXY = Math.min(W, H) * 0.66;
    const scaleZ  = Math.min(W, H) * 0.38;
    const cyScreen = H * 0.53;

    function proj(gx, gy, gz) {
      const nx = gx / Math.max(1, gw - 1) - 0.5;
      const ny = gy / Math.max(1, gh - 1) - 0.5;
      const nz = (gz - zMin) / spanZ - 0.5; // z = 0 sits cleanly at nz = 0
      const rx = nx * cosA - ny * sinA;
      const ry = nx * sinA + ny * cosA;
      const sx = W * 0.5 + rx * scaleXY;
      const sy = cyScreen + ry * sinE * scaleXY - nz * cosE * scaleZ;
      const depth = ry * cosE + nz * sinE;
      return [sx, sy, depth];
    }

    // 底部外包参考框
    const baseCorners = [[0, 0], [gw - 1, 0], [gw - 1, gh - 1], [0, gh - 1]].map(([x, y]) => proj(x, y, zMin));
    ctx.strokeStyle = '#d8e1db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    baseCorners.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.closePath();
    ctx.stroke();

    const P = new Array(gw * gh);
    const PZ = showZeroPlane ? new Array(gw * gh) : null;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const idx = y * gw + x;
        P[idx] = proj(x, y, C.clamp(grid[idx], zMin, zMax));
        if (PZ) PZ[idx] = proj(x, y, 0);
      }
    }

    function bipolarColor(z, shade) {
      const u = C.clamp(z / zBound, -1, 1);
      let r, g, b;
      if (u >= 0) {
        const t = Math.pow(u, 0.8);
        r = 178 + 72 * t;
        g = 186 - 52 * t;
        b = 182 - 110 * t;
      } else {
        const t = Math.pow(-u, 0.8);
        r = 178 - 138 * t;
        g = 186 - 78 * t;
        b = 182 - 12 * t;
      }
      const s = 0.76 + 0.30 * shade;
      return `rgb(${C.byte(r * s)},${C.byte(g * s)},${C.byte(b * s)})`;
    }

    // 将曲面面片与 z = 0 半透明水平面面片统一按深度由远及近排序绘制，实现正峰穿出水平面、负谷沉入水平面下方的真实遮挡关系
    const items = [];
    for (let y = 0; y < gh - 1; y++) {
      for (let x = 0; x < gw - 1; x++) {
        const i00 = y * gw + x, i10 = i00 + 1, i11 = i00 + gw + 1, i01 = i00 + gw;
        const dSurf = (P[i00][2] + P[i10][2] + P[i11][2] + P[i01][2]) * 0.25;
        items.push({depth: dSurf, kind: 'surf', i00, i10, i11, i01});
        if (PZ) {
          const dZero = (PZ[i00][2] + PZ[i10][2] + PZ[i11][2] + PZ[i01][2]) * 0.25;
          items.push({depth: dZero, kind: 'zero', i00, i10, i11, i01});
        }
      }
    }
    items.sort((a, b) => a.depth - b.depth);

    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      if (it.kind === 'surf') {
        const z00 = grid[it.i00], z10 = grid[it.i10], z11 = grid[it.i11], z01 = grid[it.i01];
        const avgZ = (z00 + z10 + z11 + z01) * 0.25;
        const dzdx = ((z10 - z00) + (z11 - z01)) * 0.5 / spanZ * 10;
        const dzdy = ((z01 - z00) + (z11 - z10)) * 0.5 / spanZ * 10;
        const shade = C.clamp(0.54 + (-dzdx * 0.45 - dzdy * 0.35), 0, 1);
        const p0 = P[it.i00], p1 = P[it.i10], p2 = P[it.i11], p3 = P[it.i01];
        ctx.fillStyle = bipolarColor(avgZ, shade);
        ctx.strokeStyle = 'rgba(28, 46, 40, 0.22)';
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const q0 = PZ[it.i00], q1 = PZ[it.i10], q2 = PZ[it.i11], q3 = PZ[it.i01];
        ctx.fillStyle = 'rgba(23, 165, 152, 0.24)';
        ctx.strokeStyle = 'rgba(23, 118, 108, 0.14)';
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    if (PZ) {
      const zeroRim = [PZ[0], PZ[gw - 1], PZ[gw * gh - 1], PZ[(gh - 1) * gw]];
      ctx.strokeStyle = 'rgba(18, 128, 116, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      zeroRim.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.closePath();
      ctx.stroke();
    }

    ctx.fillStyle = '#4f625a';
    ctx.font = '11px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.fillText('按住鼠标拖拽可自由旋转三维视角｜暖橙凸峰：正响应（暗侧）｜冷青凹谷：负响应（亮侧）', 12, H - 11);
  }

  initializers['laplacian-terrain-lab'] = async section => {
    const im = await imageData('moon');
    const w = im.w, h = im.h;
    const lap4 = C.sharpen(im.gray, w, h, false, 1).response;
    let minL = 0, maxL = 0;
    for (let i = 0; i < lap4.length; i++) {
      if (lap4[i] < minL) minL = lap4[i];
      if (lap4[i] > maxL) maxL = lap4[i];
    }
    const spanL = Math.max(1e-6, maxL - minL);
    const lapVis01 = Float64Array.from(lap4, v => (v - minL) / spanL * 255);

    const PATCH_R = 13, GW = PATCH_R * 2 + 1; // 27×27 局部邻域
    let px = Math.min(72, w - PATCH_R - 1), py = Math.min(300, h - PATCH_R - 1);
    let view = {az: -38, el: 30};

    const root = mount(section,
      `<div class="step-controls" style="justify-content:space-between;margin:0 0 14px">` +
        `<label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;color:#1c3039;cursor:pointer">` +
          `<input type="checkbox" id="lt-zero-chk" checked style="width:16px;height:16px;accent-color:#176d67">` +
          `渲染 0 值半透明水平基准面（z = 0）` +
        `</label>` +
        `<span style="font-size:11.5px;color:#5f7068">点击左/右图像任意位置选择 27×27 邻域，拖拽下方曲面可旋转视角</span>` +
      `</div>` +
      `<div class="image-pair">` +
        `${figure('lt-moon', '月球北极原图 f（点击选择观察点）', '橙框标出当前送入下方三维地形的 27×27 邻域。')}` +
        `${figure('lt-lap', '拉普拉斯响应（点击亦可移动选区）', '平缓太空与月海响应为 0，边缘两侧紧挨着正峰与负谷。')}` +
      `</div>` +
      `<div style="margin-top:14px">` +
        `<figure class="figure-stage" style="max-width:680px;margin:0 auto">` +
          `<span class="figure-label" id="lt-3d-lbl">选中邻域的拉普拉斯三维曲面地形</span>` +
          `<canvas id="lt-3d" aria-label="局部邻域拉普拉斯三维曲面地形图" role="img" style="max-height:360px;cursor:grab"></canvas>` +
        `</figure>` +
      `</div>` +
      `<div class="result-strip" id="lt-info" aria-live="polite"></div>`
    );

    const cvMoon = g(root, 'lt-moon'), cvLap = g(root, 'lt-lap'), cv3d = g(root, 'lt-3d'), chk = g(root, 'lt-zero-chk');
    cvMoon.classList.add('clickable');
    cvLap.classList.add('clickable');

    function extractPatch() {
      const sub = new Float64Array(GW * GW);
      let lo = Infinity, hi = -Infinity;
      for (let dy = -PATCH_R; dy <= PATCH_R; dy++) {
        for (let dx = -PATCH_R; dx <= PATCH_R; dx++) {
          const sx = C.clamp(px + dx, 0, w - 1), sy = C.clamp(py + dy, 0, h - 1);
          const v = lap4[sy * w + sx];
          sub[(dy + PATCH_R) * GW + (dx + PATCH_R)] = v;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      return {sub, lo, hi};
    }

    function render3DOnly() {
      const {sub, lo, hi} = extractPatch();
      const zBound = Math.max(35, Math.abs(lo), Math.abs(hi));
      renderSignedLaplacian3D(cv3d, sub, GW, GW, {
        az: view.az, el: view.el, zBound, showZeroPlane: chk.checked
      });
      const cVal = lap4[py * w + px];
      g(root, 'lt-3d-lbl').textContent =
        `局部 27×27 拉普拉斯曲面地形（中心：行 ${py}，列 ${px}；邻域响应范围 [${fmt(lo, 0)}, +${fmt(Math.max(0, hi), 0)}]）`;
      g(root, 'lt-info').textContent =
        `当前选中点（行 ${py}，列 ${px}）：原灰度 f = ${im.gray[py * w + px]}，拉普拉斯响应 = ${fmt(cVal, 0)}。` +
        (chk.checked ? '半透明青色平面标示 z = 0 基准面：高于平面的暖色山脊为正响应，沉在平面下方的冷色深沟为负响应，两者交界穿平面处即边缘零交叉线。' : '已隐藏 z = 0 基准平面，勾选上方复选框可直观区分高于 0 的正响应峰与低于 0 的负响应谷。');
    }

    function renderAll() {
      paint(cvMoon, im.gray, w, h);
      paint(cvLap, lapVis01, w, h);
      drawRoiBox(cvMoon, px, py, PATCH_R);
      drawRoiBox(cvLap, px, py, PATCH_R);
      render3DOnly();
      root.dataset.ready = 'true';
    }

    [cvMoon, cvLap].forEach(cv => {
      pixelClick(cv, im, (x, y) => {
        px = C.clamp(x, PATCH_R, w - PATCH_R - 1);
        py = C.clamp(y, PATCH_R, h - PATCH_R - 1);
        renderAll();
      });
    });

    chk.onchange = render3DOnly;

    let dragging = false, sx = 0, sy = 0, saz = 0, sel = 0;
    cv3d.addEventListener('pointerdown', e => {
      dragging = true; sx = e.clientX; sy = e.clientY; saz = view.az; sel = view.el;
      cv3d.setPointerCapture(e.pointerId);
      cv3d.style.cursor = 'grabbing';
    });
    cv3d.addEventListener('pointermove', e => {
      if (!dragging) return;
      view = {
        az: saz - (e.clientX - sx) * 0.55,
        el: C.clamp(sel + (e.clientY - sy) * 0.42, 10, 78)
      };
      render3DOnly();
    });
    const stopDrag = () => { dragging = false; cv3d.style.cursor = 'grab'; };
    cv3d.addEventListener('pointerup', stopDrag);
    cv3d.addEventListener('pointercancel', stopDrag);

    renderAll();
  };

  // --- 3-2.5 观察拉普拉斯实验 B（独立）：原图、0–1 归一化、非负截断归一化、绝对值后归一化对比 + 上方局部放大观察 ---
  initializers['laplacian-vis-lab'] = async section => {
    const im = await imageData('moon');
    const w = im.w, h = im.h;
    const lap4 = C.sharpen(im.gray, w, h, false, 1).response;
    let minL = 0, maxL = 0, maxAbs = 1;
    for (let i = 0; i < lap4.length; i++) {
      const v = lap4[i];
      if (v < minL) minL = v;
      if (v > maxL) maxL = v;
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
    }
    const span01 = Math.max(1e-6, maxL - minL);
    const posMax = Math.max(1e-6, maxL);

    const imgOrig = im.gray;
    const img01   = Float64Array.from(lap4, v => (v - minL) / span01 * 255);
    const imgPos  = Float64Array.from(lap4, v => Math.max(0, v) / posMax * 255);
    const imgAbs  = Float64Array.from(lap4, v => Math.abs(v) / maxAbs * 255);
    const maps = [imgOrig, img01, imgPos, imgAbs];

    const ZOOM_R = 16, ZW = ZOOM_R * 2 + 1, SCALE = 6;
    let px = Math.min(72, w - ZOOM_R - 1), py = Math.min(300, h - ZOOM_R - 1);

    const root = mount(section,
      `<div class="edge-op-stage-title" style="margin-top:0">上方局部放大观察（33×33 邻域像素级放大，中心十字对准当前点击位置）</div>` +
      `<div class="image-quad">` +
        `${figure('lv-z0', '原图（局部放大）', '原始明暗边缘过渡')}` +
        `${figure('lv-z1', '0–1 归一化（局部放大）', '0 呈中灰，正白负黑紧贴成双边')}` +
        `${figure('lv-z2', '非负截断归一化（局部放大）', '负值归黑 0，仅剩正响应亮边')}` +
        `${figure('lv-z3', '绝对值后归一化（局部放大）', '正峰与负谷同变亮，呈双亮线轮廓')}` +
      `</div>` +
      `<div class="edge-op-stage-title" style="margin-top:16px">下方全图灰度显示（点击任意一幅图像的任意位置，即可移动上方放大窗口）</div>` +
      `<div class="image-quad">` +
        `${figure('lv-f0', '(a) 月球北极原图', '点击选择放大位置')}` +
        `${figure('lv-f1', '(b) 0–1 归一化', '(L − min) / (max − min)')}` +
        `${figure('lv-f2', '(c) 非负截断归一化', 'max(L, 0) / max')}` +
        `${figure('lv-f3', '(d) 绝对值后归一化', '|L| / max(|L|)')}` +
      `</div>` +
      `<div class="source-credit" id="lv-credit"></div>` +
      `<div class="result-strip" id="lv-info" aria-live="polite"></div>`
    );

    g(root, 'lv-credit').textContent = credit(im);
    const fullCvs = [0, 1, 2, 3].map(i => g(root, `lv-f${i}`));
    const zoomCvs = [0, 1, 2, 3].map(i => g(root, `lv-z${i}`));
    fullCvs.forEach(cv => cv.classList.add('clickable'));

    function paintZoom(cv, arr) {
      cv.width = ZW * SCALE;
      cv.height = ZW * SCALE;
      const ctx = cv.getContext('2d');
      for (let dy = -ZOOM_R; dy <= ZOOM_R; dy++) {
        for (let dx = -ZOOM_R; dx <= ZOOM_R; dx++) {
          const sx = C.clamp(px + dx, 0, w - 1), sy = C.clamp(py + dy, 0, h - 1);
          const v = C.byte(arr[sy * w + sx]);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect((dx + ZOOM_R) * SCALE, (dy + ZOOM_R) * SCALE, SCALE, SCALE);
        }
      }
      const c0 = ZOOM_R * SCALE;
      ctx.strokeStyle = '#ff7a2f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(c0 + 0.5, c0 + 0.5, SCALE - 1, SCALE - 1);
    }

    function render() {
      for (let i = 0; i < 4; i++) {
        paint(fullCvs[i], maps[i], w, h);
        drawRoiBox(fullCvs[i], px, py, ZOOM_R);
        paintZoom(zoomCvs[i], maps[i]);
      }
      const idx = py * w + px;
      const rawL = lap4[idx];
      g(root, 'lv-info').textContent =
        `当前点击位置（行 ${py}，列 ${px}）：原灰度 f = ${imgOrig[idx]}，真实拉普拉斯值 L₄*f = ${fmt(rawL, 0)}（全图范围 [${fmt(minL, 0)}, +${fmt(maxL, 0)}]）｜` +
        `三种显示灰度分别为：0–1 归一化 ${C.byte(img01[idx])}、非负截断归一化 ${C.byte(imgPos[idx])}、绝对值后归一化 ${C.byte(imgAbs[idx])}。`;
      root.dataset.ready = 'true';
    }

    fullCvs.forEach(cv => {
      pixelClick(cv, im, (x, y) => {
        px = C.clamp(x, ZOOM_R, w - ZOOM_R - 1);
        py = C.clamp(y, ZOOM_R, h - ZOOM_R - 1);
        render();
      });
    });

    render();
  };

  initializers['smoothing-lab'] = async section => {
    const root = mount(section, `<div class="controls">${select('smooth-image','测试图像',[['cat','含噪小猫图像'],['board','含椒盐噪声电路板'],['test','综合分辨率测试图']],'cat')}${select('smooth-mode','滤波方法（从简到繁）',[['mean','均值 / 盒式'],['gaussian','高斯'],['median','中值'],['min','最小值'],['max','最大值'],['bilateral','双边〔拓展〕']],'mean')}${select('smooth-size','窗口大小',[['3','3×3'],['5','5×5'],['7','7×7'],['9','9×9']],'3')}</div><div class="controls">${range('smooth-sigma','空间 σ',.4,4,.1,1)}${range('smooth-range','灰度 σ（0–255单位）',5,100,1,30)}</div><div class="image-pair">${figure('smooth-in','输入图像','点击图像，可查看该像素的局部计算。')}${figure('smooth-out','实时滤波结果','默认对称扩展（重复端点）。')}</div><div class="source-credit" id="smooth-credit"></div><div class="result-strip" id="smooth-info" aria-live="polite"></div><div class="calc" id="smooth-local"></div>`);
    let im, point, serial = 0;
    async function update() {
      const id = ++serial, loaded = await imageData(value(root, 'smooth-image'), 360);
      if (id !== serial) return;
      if (loaded !== im) { im = loaded; point = {x: Math.floor(im.w * .5), y: Math.floor(im.h * .45)}; }
      const mode = value(root, 'smooth-mode'), n = num(root, 'smooth-size'), sigma = num(root, 'smooth-sigma'), rs = num(root, 'smooth-range');
      $('[data-control="smooth-sigma"]', root).hidden = !['gaussian', 'bilateral'].includes(mode);
      $('[data-control="smooth-range"]', root).hidden = mode !== 'bilateral';
      const out = C.smooth(im.gray, im.w, im.h, mode, n, sigma, rs);
      paint(g(root, 'smooth-in'), im.gray, im.w, im.h, point);
      paint(g(root, 'smooth-out'), out, im.w, im.h, point);
      g(root, 'smooth-in').classList.add('clickable');
      pixelClick(g(root, 'smooth-in'), im, (x, y) => { point = {x, y}; update(); });
      g(root, 'smooth-credit').textContent = credit(im);
      const idx = point.y * im.w + point.x;
      g(root, 'smooth-info').textContent = `${g(root,'smooth-mode').selectedOptions[0].textContent} · ${n}×${n}${['gaussian','bilateral'].includes(mode)?' · 空间σ='+sigma:''}${mode==='bilateral'?' · 灰度σ='+rs:''}。选中像素（列${point.x}，行${point.y}）：${im.gray[idx]} → ${fmt(out[idx])}，显示为 ${C.byte(out[idx])}。`;
      const win = [], r = (n - 1) / 2;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) win.push(C.sample(im.gray, im.w, im.h, point.x + i, point.y + j));
      const sorted = win.slice().sort((a, b) => a - b);
      g(root, 'smooth-local').textContent = mode === 'median' ? `邻域排序：[${sorted.join(', ')}]。共 ${n*n} 个值，取第 ${(n*n+1)/2} 个，得到 ${sorted[(n*n-1)/2]}。` : mode === 'mean' ? `邻域总和 ${win.reduce((a,b)=>a+b,0)} ÷ ${n*n} = ${fmt(out[idx])}。` : ['min', 'max'].includes(mode) ? `邻域最小值 ${sorted[0]}；最大值 ${sorted[sorted.length-1]}。当前取${mode==='min'?'最小值':'最大值'}。` : mode === 'gaussian' ? `高斯权重在 ${n}×${n} 窗口采样并归一化；权重和为 1。逐项加权后得到 ${fmt(out[idx])}。` : `以当前中心灰度 ${im.gray[idx]} 计算灰度相似性权重，与空间权重相乘并归一化，结果为 ${fmt(out[idx])}。`;
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    await update();
  };

  initializers['derivatives-lab'] = async section => {
    const root = mount(section, `<div class="controls">${select('derivative-source','剖面来源',[['ramp','小序列：斜坡'],['step','小序列：阶跃'],['point','小序列：孤立亮点'],['moon','月面环形山扫描行']],'ramp')}${range('derivative-row','月面剖面行位置（%）',0,100,1,50)}</div><div class="detail-row"><div id="derivative-photo">${figure('derivative-image','月球北极原图','橙线标明当前剖面。')}<div class="source-credit" id="derivative-credit"></div></div><div>${plot('derivative-gray','原灰度 f')}${plot('derivative-first','一阶前向差分 Δf')}${plot('derivative-second','二阶中心差分 Δ²f')}</div></div><div class="calc" id="derivative-values"></div><div class="result-strip" id="derivative-info"></div>`);
    const im = await imageData('moon');
    function update() {
      const mode = value(root, 'derivative-source'), row = Math.round(num(root, 'derivative-row') / 100 * (im.h - 1)), simple = {ramp: [10, 10, 20, 30, 30], step: [10, 10, 30, 30, 30], point: [10, 10, 30, 10, 10]}, a = mode === 'moon' ? Array.from(im.gray.slice(row * im.w, (row + 1) * im.w)) : simple[mode], d = C.derivatives(a);
      g(root, 'derivative-photo').hidden = mode !== 'moon';
      g(root, 'derivative-row').closest('[data-control]').hidden = mode !== 'moon';
      paint(g(root, 'derivative-image'), im.gray, im.w, im.h, {row});
      chart(g(root, 'derivative-gray'), [{values: a, label: '原灰度'}], {max: mode === 'moon' ? 255 : 40});
      chart(g(root, 'derivative-first'), [{values: d.first.slice(0, -1), label: '相邻像素差', color: '#bb754c'}]);
      chart(g(root, 'derivative-second'), [{values: d.second, label: '二阶差分', color: '#718d89'}]);
      g(root, 'derivative-credit').textContent = credit(im);
      g(root, 'derivative-values').textContent = mode === 'moon' ? '' : 'f=[' + a.join(', ') + ']；Δf=[' + Array.from(d.first.slice(0, -1)).join(', ') + ']；Δ²f=[' + Array.from(d.second).join(', ') + ']。';
      g(root, 'derivative-info').textContent = (mode === 'moon' ? '当前第 ' + row + ' 行（从0计数）。' : '自制数值示例。') + '一阶横轴 i 表示输入 i 与 i+1 之间的差；二阶横轴 i 表示输入位置 i。两端复制值扩展。三幅图纵轴分别标度。';
      root.dataset.ready = 'true';
      root.dataset.signature = JSON.stringify(a);
    }
    onControls(root, update);
    update();
  };

  initializers['sharpening-lab'] = async section => {
    const root = mount(section,
      `<div class="controls">${range('sharp-alpha','锐化强度 α',0,3,.1,1)}</div>` +
      `<div class="image-triple">` +
        `${figure('sharp-in', '(a) 月球北极原图 f', '原始环形山与明暗边界')}` +
        `${figure('sharp-out4', '(b) 4 邻域拉普拉斯锐化', 'g₄ = f − α(L₄ * f)')}` +
        `${figure('sharp-out8', '(c) 8 邻域拉普拉斯锐化', 'g₈ = f − α(L₈ * f)，纳入对角差分，锐化更强')}` +
      `</div>` +
      `<div class="source-credit" id="sharp-credit"></div>` +
      `<div class="result-strip" id="sharp-info" aria-live="polite"></div>`
    );
    const im = await imageData('moon');
    function update() {
      const alpha = num(root, 'sharp-alpha');
      const r4 = C.sharpen(im.gray, im.w, im.h, false, alpha);
      const r8 = C.sharpen(im.gray, im.w, im.h, true, alpha);
      paint(g(root, 'sharp-in'), im.gray, im.w, im.h);
      paint(g(root, 'sharp-out4'), r4.values, im.w, im.h);
      paint(g(root, 'sharp-out8'), r8.values, im.w, im.h);
      g(root, 'sharp-credit').textContent = credit(im);
      const clip4 = r4.values.reduce((n, v) => n + (v < 0 || v > 255), 0);
      const clip8 = r8.values.reduce((n, v) => n + (v < 0 || v > 255), 0);
      g(root, 'sharp-info').textContent = `当前锐化强度 α = ${alpha}（全程代入带正负号的原始拉普拉斯响应计算）：4 邻域锐化有 ${clip4} 个像素超出 [0, 255] 显示截断，8 邻域因一并纳入四个对角方向差分，边缘反差更强烈（${clip8} 个像素截断）。`;
      root.dataset.outputSignature = String(r4.values.reduce((s, v, i) => s + v * (i % 11 + 1), 0) + r8.values.reduce((s, v, i) => s + v * (i % 7 + 1), 0));
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    update();
  };
};
})(typeof window !== 'undefined' ? window : globalThis);
