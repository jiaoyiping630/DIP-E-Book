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
    const root = mount(section, `<div class="controls">${select('map-source','测试图像',imageChoices,'bird')}${select('map-mode','变换类型（从简到繁）',transformOrder,'gain')}</div><div class="controls">${select('map-gamma','固定 γ 值',[['0.133','0.133'],['0.33','0.33'],['0.5','0.5'],['0.75','0.75'],['1','1.0'],['1.333','1.333'],['2','2.0'],['3.03','3.03'],['7.52','7.52']],'0.5')}${range('map-gain','线性斜率 a',.333,3,.001,1.8)}${range('map-threshold','阈值 T',0,255,1,128)}${range('map-low','第一控制点 / 区间下限',1,120,1,64)}${range('map-high','第二控制点 / 区间上限',135,254,1,192)}${range('map-log','对数参数 a',.2,30,.2,5)}</div><div class="image-pair">${figure('map-input','输入原图','点击图像，检查对应像素。')}${figure('map-output','实时计算结果','与输入使用相同的 0–255 显示范围。')}</div><div class="source-credit" id="map-credit"></div><div class="result-strip" id="map-result" aria-live="polite"></div><div class="plots">${plot('map-curve','灰度映射：横轴 r，纵轴 s（固定 0–255）')}${plot('map-hist','前后直方图：横轴灰度，纵轴频数')}</div>`);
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
      chart(g(root, 'map-hist'), [{values: C.histogram(im.gray), label: '输入'}, {values: C.histogram(out), label: '输出'}], {bars: true});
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

  // 3.03 实验课 L=8（720×900 = 648,000 像素，灰度级 0~7）真实图像的分步均衡化推演
  initializers['equalization-table'] = async section => {
    const root = mount(section, `<div class="image-pair">${figure('eq8-in','实验课 L=8 原图（乘 32 显示，偏暗）')}${figure('eq8-out','L=8 直方图均衡化结果（乘 32 显示）')}</div><div class="progress-steps"><span>01 统计真实频数</span><span>02 求累积分布 CDF</span><span>03 计算 round(7×CDF)</span><span>04 合并频数并映射图像</span></div><div class="step-controls"><button id="eq-prev">上一步</button><span id="eq-step"></span><button id="eq-next" class="primary">下一步</button><button id="eq-all">直接看完整结果</button></div><div class="data-wrap"><table class="data-table" id="eq-table"></table></div><div class="controls">${range('eq-row','点选或拖动查看指定灰度级 rₖ 的代入计算',0,7,1,1)}</div><div class="calc" id="eq-calc" aria-live="polite"></div><div class="plots">${plot('eq-input-h','原图 8 级灰度频数直方图 (0 ~ 7)')}${plot('eq-output-h','均衡化后 8 级灰度频数直方图 (0 ~ 7)')}</div><div class="result-strip" id="eq-summary"></div><p class="print-note">打印说明：表格显示当前步骤；查看完整解答时，请先点击“直接看完整结果”。</p>`);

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

    let step = 3, row = 1;
    function update() {
      row = C.clamp(row, 0, L - 1);
      paint(g(root, 'eq8-in'), rawDisplay, im.w, im.h);
      paint(g(root, 'eq8-out'), step >= 2 ? eqDisplay : rawDisplay, im.w, im.h);

      const table = g(root, 'eq-table');
      table.innerHTML = '<thead><tr><th>原灰度 rₖ</th><th>像素频数 nₖ</th><th>概率 p(rₖ) = nₖ/MN</th><th>累积分布 Fₖ</th><th>(L−1)Fₖ = 7Fₖ</th><th>新灰度 sₖ = round(7Fₖ)</th></tr></thead><tbody>' +
        counts.map((n, k) => `<tr class="click-row ${row === k ? 'selected' : ''}" data-row="${k}" tabindex="0" aria-label="选择灰度${k}"><td>${k}</td><td>${n}</td><td>${(n / r.N).toFixed(5)}</td><td>${step >= 1 ? r.cdf[k].toFixed(5) : '—'}</td><td>${step >= 2 ? fmt((L - 1) * r.cdf[k], 4) : '—'}</td><td class="current">${step >= 2 ? r.mapping[k] : '—'}</td></tr>`).join('') +
        '</tbody>';
      $$('[data-row]', table).forEach(tr => {
        const pick = () => { row = Number(tr.dataset.row); update(); };
        tr.onclick = pick;
        tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
      });
      g(root, 'eq-row').value = row;
      ranges(root);
      $$('.progress-steps span', root).forEach((el, i) => el.classList.toggle('on', i <= step));
      g(root, 'eq-step').textContent = ['第 1 步：统计 0~7 级频数', '第 2 步：累加求 CDF', '第 3 步：乘 7 四舍五入建立映射表', '第 4 步：合并同级频数并输出图像'][step];
      g(root, 'eq-prev').disabled = step === 0;
      g(root, 'eq-next').disabled = step === 3;

      const cumCount = counts.slice(0, row + 1).reduce((s, v) => s + v, 0);
      let line = `输入灰度 r_${row} = ${row}：频数 n_${row} = ${counts[row]}，概率 p = ${counts[row]} / ${r.N} = ${r.prob[row].toFixed(5)}`;
      if (step >= 1) line += `；累积频数 = ${cumCount}，F_${row} = ${r.cdf[row].toFixed(5)}`;
      if (step >= 2) line += `；7 × F_${row} = ${fmt(7 * r.cdf[row], 4)} → 四舍五入得新灰度 s_${row} = ${r.mapping[row]}`;
      if (step >= 3) {
        const from = counts.map((_, i) => i).filter(i => r.mapping[i] === r.mapping[row]);
        line += `。原灰度 [${from.join(', ')}] 映射到新灰度 ${r.mapping[row]}，合并后频数 = ${from.map(i => counts[i]).join(' + ')} = ${r.output[r.mapping[row]]}。`;
      }
      g(root, 'eq-calc').textContent = line;

      const maxBar = Math.max(...counts, ...r.output);
      chart(g(root, 'eq-input-h'), [{values: counts, label: '原图频数 nₖ'}], {bars: true, selected: row, max: maxBar, xEnd: 7});
      chart(g(root, 'eq-output-h'), [{values: step === 3 ? r.output : Array(L).fill(0), label: step === 3 ? '均衡化后频数' : '完成第 4 步后显示', color: '#bb653e'}], {bars: true, selected: step === 3 ? r.mapping[row] : -1, max: maxBar, xEnd: 7});
      g(root, 'eq-summary').textContent =
        `图像尺寸 ${im.w} × ${im.h} = ${r.N} 像素，灰度级 L = 8（0 ~ 7）｜` +
        (step >= 2 ? `灰度映射表：[0..7] → [${r.mapping.join(', ')}]` : '点击“下一步”查看累积概率与灰度映射表') +
        (step === 3 ? `；输出各级频数：[${r.output.join(', ')}]（像素总数仍为 ${r.output.reduce((a, b) => a + b, 0)}）。` : '。');
      root.dataset.result = JSON.stringify(r);
      root.dataset.ready = 'true';
    }

    g(root, 'eq-row').oninput = () => { row = num(root, 'eq-row'); update(); };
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
    const root = mount(section, `<div class="image-pair">${figure('blend-a','图像 A')}${figure('blend-b','图像 B')}</div><div class="controls">${select('blend-mode','混合方式',[['constant','常数权重'],['gradient','横向渐变遮罩'],['multiply','正片叠底']],'gradient')}${range('blend-weight','A 的权重 / 遮罩位置',0,1,.05,.5)}</div><div class="image-pair">${figure('blend-mask','遮罩 m（白色取 A，黑色取 B）')}${figure('blend-out','实时混合结果')}</div><div class="result-strip" id="blend-info"></div>`);
    const [a, b] = await Promise.all([imageData('blendA'), imageData('blendB')]);
    paint(g(root, 'blend-a'), a.rgb, a.w, a.h, null, true);
    paint(g(root, 'blend-b'), b.rgb, b.w, b.h, null, true);
    function update() {
      const mode = value(root, 'blend-mode'), weight = num(root, 'blend-weight'), out = new Float64Array(a.rgb.length), mask = new Float64Array(a.gray.length);
      $('[data-control]', root).hidden = mode === 'multiply';
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
        let i = y * a.w + x, m = mode === 'gradient' ? C.clamp(1 - x / (a.w - 1) + 2 * (weight - .5), 0, 1) : weight;
        mask[i] = mode === 'multiply' ? 255 : m * 255;
        for (let c = 0; c < 3; c++) out[i * 4 + c] = mode === 'multiply' ? a.rgb[i * 4 + c] * b.rgb[i * 4 + c] / 255 : m * a.rgb[i * 4 + c] + (1 - m) * b.rgb[i * 4 + c];
      }
      paint(g(root, 'blend-mask'), mask, a.w, a.h);
      paint(g(root, 'blend-out'), out, a.w, a.h, null, true);
      g(root, 'blend-info').textContent = `${mode==='multiply'?'逐通道正片叠底 C = AB/255，此模式不使用遮罩；白色遮罩仅作为全权重提示。':mode==='gradient'?'空间渐变混合 C = m(x)A + [1−m(x)]B；m(x) = clip(1−x/(W−1)+2(t−0.5), 0, 1)，当前 t = '+weight+'。':'常数权重线性混合 C = '+weight+'A + '+fmt(1-weight)+'B。'} 混合直接作用于两幅图像的 R、G、B 通道。`;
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

  initializers['separable-lab'] = async section => {
    const root = mount(section, `<div class="matrix-area"><div class="matrix-block"><div class="matrix-caption">3×4 待检验滤波核：可修改系数</div><div id="sep-kernel"></div></div><span class="matrix-arrow">≈</span><div class="matrix-block"><div class="matrix-caption">由候选行列向量恢复的核</div><div id="sep-restored"></div></div></div><div class="status-error" id="sep-error" role="alert"></div><div class="calc" id="sep-calc"></div><div class="stat-row"><div class="stat">直接二维运算<strong>12</strong>每像素乘法次数</div><div class="stat">可分离时两次一维运算<strong>7</strong>每像素乘法次数</div><div class="stat">最大恢复误差<strong id="sep-difference">0</strong>逐项比较</div></div><div class="result-strip" id="sep-result"></div>`);
    let kernel = [2, 1, 1, 3, 4, 2, 2, 6, 2, 1, 1, 3];
    function update() {
      const i = kernel.findIndex(x => Math.abs(x) > 1e-12);
      let c, r, E, restored;
      if (i < 0) { c = [0, 0, 0]; r = [0, 0, 0, 0]; E = 1; restored = Array(12).fill(0); }
      else {
        E = kernel[i];
        const y = Math.floor(i / 4), x = i % 4;
        c = [kernel[x], kernel[4 + x], kernel[8 + x]];
        r = kernel.slice(y * 4, y * 4 + 4);
        restored = c.flatMap(v => r.map(t => v * t / E));
      }
      const error = Math.max(...kernel.map((v, i) => Math.abs(v - restored[i])));
      g(root, 'sep-kernel').innerHTML = matrix(kernel, 4, {inputs: true});
      g(root, 'sep-restored').innerHTML = matrix(restored, 4);
      g(root, 'sep-difference').textContent = fmt(error, 5);
      g(root, 'sep-calc').textContent = `候选列 c=[${c.join(', ')}]ᵀ，候选行 r=[${r.join(', ')}]，E=${E}；恢复矩阵 = c·r/E。`;
      g(root, 'sep-result').textContent = error < 1e-9 ? '恢复结果与原核一致；该核可精确分离。理论乘法次数从 12 减少到 7。' : '恢复结果与原核不一致；当前核不能用这一次行列外积精确表示，因此不能直接按 7 次乘法替代原运算。';
      $$('[data-kernel]', root).forEach(el => el.onchange = () => {
        const v = Number(el.value);
        if (!el.value.trim() || !Number.isFinite(v) || Math.abs(v) > 10000) {
          g(root, 'sep-error').textContent = '请输入绝对值不超过 10000 的有限系数。';
          return;
        }
        g(root, 'sep-error').textContent = '';
        kernel[Number(el.dataset.kernel)] = v;
        update();
      });
      root.dataset.ready = 'true';
    }
    update();
  };

  initializers['smoothing-lab'] = async section => {
    const root = mount(section, `<div class="controls">${select('smooth-image','测试图像',[['cat','含噪小猫图像'],['board','含椒盐噪声电路板'],['test','综合分辨率测试图']],'cat')}${select('smooth-mode','滤波方法',[['median','中值'],['mean','均值 / 盒式'],['gaussian','高斯'],['min','最小值'],['max','最大值'],['bilateral','双边〔拓展〕']],'median')}${select('smooth-size','窗口大小',[['3','3×3'],['5','5×5'],['7','7×7'],['9','9×9']],'3')}</div><div class="controls">${range('smooth-sigma','空间 σ',.4,4,.1,1)}${range('smooth-range','灰度 σ（0–255单位）',5,100,1,30)}</div><div class="image-pair">${figure('smooth-in','输入图像','点击图像，可查看该像素的局部计算。')}${figure('smooth-out','实时滤波结果','默认对称扩展（重复端点）。')}</div><div class="source-credit" id="smooth-credit"></div><div class="result-strip" id="smooth-info" aria-live="polite"></div><div class="calc" id="smooth-local"></div>`);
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
