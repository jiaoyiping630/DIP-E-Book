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
    const root = mount(section, `<div class="controls">${select('sharp-kernel','拉普拉斯核',[['four','4邻域 · 中心−4'],['eight','8邻域 · 中心−8']],'four')}${range('sharp-alpha','锐化强度 α',0,3,.1,1)}${select('sharp-display','仅改变响应图显示',[['signed','零中心：负暗正亮'],['absolute','绝对值显示'],['clip','截断负值显示']],'signed')}</div><div class="image-triple">${figure('sharp-in','月球北极原图')}${figure('sharp-response','拉普拉斯响应（显示图）')}${figure('sharp-out','实时锐化结果')}</div><div class="source-credit" id="sharp-credit"></div><div class="result-strip" id="sharp-info" aria-live="polite"></div><div class="calc" id="sharp-range"></div>`);
    const im = await imageData('moon');
    function update() {
      const alpha = num(root, 'sharp-alpha'), eight = value(root, 'sharp-kernel') === 'eight', display = value(root, 'sharp-display'), r = C.sharpen(im.gray, im.w, im.h, eight, alpha);
      let max = 1, min = 0, hi = 0;
      for (const v of r.response) { max = Math.max(max, Math.abs(v)); min = Math.min(min, v); hi = Math.max(hi, v); }
      const vis = Float64Array.from(r.response, v => display === 'signed' ? 128 + 127 * v / max : display === 'absolute' ? 255 * Math.abs(v) / max : 255 * Math.max(0, v) / max);
      paint(g(root, 'sharp-in'), im.gray, im.w, im.h);
      paint(g(root, 'sharp-response'), vis, im.w, im.h);
      paint(g(root, 'sharp-out'), r.values, im.w, im.h);
      g(root, 'sharp-credit').textContent = credit(im);
      g(root, 'sharp-info').textContent = `${eight?'8':'4'}邻域核，α=${alpha}。g=f−α×响应；${r.values.reduce((n,v)=>n+(v<0||v>255),0)} 个像素超出 0–255，最终显示时截断。改变中间图的显示方式，不改变右侧锐化计算。`;
      g(root, 'sharp-range').textContent = `真实响应范围 [${min}, ${hi}]。${display==='signed'?`零中心显示：0→128，±${max} 对应显示两端。`:display==='absolute'?`绝对值显示：|响应|/${max}×255。`:`截断显示：max(响应,0)/${max}×255。`} 锐化始终使用完整的带符号响应。`;
      root.dataset.outputSignature = String(r.values.reduce((s, v, i) => s + v * (i % 11 + 1), 0));
      root.dataset.ready = 'true';
    }
    onControls(root, update);
    update();
  };
};
})(typeof window !== 'undefined' ? window : globalThis);
