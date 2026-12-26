/* 第 10-3 章交互实验：1) 边界框 IoU/GIoU/DIoU 损失与重叠目标 NMS 实验；2) 致密粘连核与非凸弯曲细胞的 HoVer / BCB / Cellpose 拓扑流场对比实验 */
'use strict';
(() => {
const C = BookCore;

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

function boxMetrics(a, b) {
 // a, b: {x1, y1, x2, y2}
 const ix1 = Math.max(a.x1, b.x1), iy1 = Math.max(a.y1, b.y1);
 const ix2 = Math.min(a.x2, b.x2), iy2 = Math.min(a.y2, b.y2);
 const iw = Math.max(0, ix2 - ix1), ih = Math.max(0, iy2 - iy1);
 const inter = iw * ih;
 const areaA = Math.max(1e-6, (a.x2 - a.x1) * (a.y2 - a.y1));
 const areaB = Math.max(1e-6, (b.x2 - b.x1) * (b.y2 - b.y1));
 const union = areaA + areaB - inter;
 const iou = inter / union;

 const cx1 = Math.min(a.x1, b.x1), cy1 = Math.min(a.y1, b.y1);
 const cx2 = Math.max(a.x2, b.x2), cy2 = Math.max(a.y2, b.y2);
 const areaC = Math.max(1e-6, (cx2 - cx1) * (cy2 - cy1));
 const giou = iou - (areaC - union) / areaC;

 const acx = (a.x1 + a.x2) * 0.5, acy = (a.y1 + a.y2) * 0.5;
 const bcx = (b.x1 + b.x2) * 0.5, bcy = (b.y1 + b.y2) * 0.5;
 const rho2 = (acx - bcx) ** 2 + (acy - bcy) ** 2;
 const diag2 = Math.max(1e-6, (cx2 - cx1) ** 2 + (cy2 - cy1) ** 2);
 const diou = iou - rho2 / diag2;

 const l1 = (Math.abs(a.x1 - b.x1) + Math.abs(a.y1 - b.y1) + Math.abs(a.x2 - b.x2) + Math.abs(a.y2 - b.y2)) / 100;
 return {iou, giou, diou, l1, inter, union, areaC, enclosure: {x1: cx1, y1: cy1, x2: cx2, y2: cy2}};
}

window.registerDetectionPathologyLabs = function(A) {
 const {initializers, select, range, figure, mount, onControls, g, value, num, fmt} = A;

 // =========================================================================
 // 1. 10-3.1 边界框 IoU / GIoU / DIoU 损失与重叠目标 NMS 实验
 // =========================================================================
 initializers['iou-nms-head-lab'] = async section => {
  const W = 340, H = 230;
  const gtBox = {x1: 54, y1: 52, x2: 150, y2: 144};
  let predBox = {x1: 196, y1: 96, x2: 292, y2: 188}; // 初始完全不相交，直观暴露 IoU=0 梯度死区！
  let dragging = false, dragOffX = 0, dragOffY = 0;

  // 模式②：两颗紧邻高重叠的真实目标（细胞核 A 与细胞核 B），周围各有若干高分冗余候选框
  const crowdTargets = [
   {cx: 132, cy: 116, rx: 46, ry: 42, label: '真实个体 #1'},
   {cx: 188, cy: 120, rx: 46, ry: 42, label: '真实个体 #2'}
  ];
  const rawProposals = [
   {id: 'P1', score: 0.96, target: 1, x1: 86,  y1: 74, x2: 178, y2: 158}, // 个体 #1 最佳主框
   {id: 'P2', score: 0.89, target: 1, x1: 94,  y1: 80, x2: 184, y2: 164}, // 个体 #1 的冗余重框 (与 P1 IoU≈0.74)
   {id: 'P3', score: 0.92, target: 2, x1: 126, y1: 78, x2: 222, y2: 162}, // 个体 #2 紧邻交叉主框 (与 P1 IoU≈0.43!)
   {id: 'P4', score: 0.83, target: 2, x1: 136, y1: 84, x2: 230, y2: 168}, // 个体 #2 冗余偏框 (与 P3 IoU≈0.76)
   {id: 'P5', score: 0.76, target: 1, x1: 78,  y1: 68, x2: 170, y2: 152}  // 个体 #1 另一冗余框 (与 P1 IoU≈0.75)
  ];

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:12px;align-items:flex-end">` +
   select('in-mode', '实验观察模块', [
    ['loss', '① 框回归损失探究（拖动红框跨越不相交区，对比 IoU 死区与 GIoU / DIoU）'],
    ['nms',  '② 密集重叠目标的贪心 NMS 两难（调节阈值 τ_nms 观察去重 vs. 误杀真实邻居）']
   ], 'loss') +
   range('in-pw', '模式① 预测框宽度', 50, 150, 4, 96) +
   range('in-nms', '模式② NMS 抑制阈值 τ_nms', 0.25, 0.85, 0.05, 0.50) +
   `</div>` +
   `<div class="image-pair">` +
   figure('in-main', '① 几何空间交互画布', '模式①直接按住拖动红色预测框；模式②展示紧邻双目标的 5 个高置信度候选框经贪心 NMS 筛选后的去留状态。') +
   figure('in-chart', '② 损失函数响应 / 候选框去留判据图解', '模式①对比四项损失数值（留意不相交时 1−IoU 恒为 1.000）；模式②列出各候选框得分、与更高分框的最大 IoU 及保留/抑制原因。') +
   `</div>` +
   `<div class="result-strip" id="in-info" aria-live="polite"></div>`
  );

  const mainCv = g(root, 'in-main');
  const chartCv = g(root, 'in-chart');
  mainCv.width = W; mainCv.height = H;
  chartCv.width = W; chartCv.height = H;

  function syncControlsVis() {
   const isLoss = value(root, 'in-mode') === 'loss';
   const pwWrap = root.querySelector('[data-control="in-pw"]');
   const nmsWrap = root.querySelector('[data-control="in-nms"]');
   if (pwWrap) pwWrap.style.display = isLoss ? '' : 'none';
   if (nmsWrap) nmsWrap.style.display = isLoss ? 'none' : '';
   mainCv.style.cursor = isLoss ? (dragging ? 'grabbing' : 'grab') : 'default';
  }

  function render() {
   syncControlsVis();
   const mode = value(root, 'in-mode');
   const mc = mainCv.getContext('2d');
   const cc = chartCv.getContext('2d');
   mc.fillStyle = '#fbfcfa'; mc.fillRect(0, 0, W, H);
   cc.fillStyle = '#fbfcfa'; cc.fillRect(0, 0, W, H);

   // 背景坐标细网格
   mc.strokeStyle = '#eef2f6'; mc.lineWidth = 1;
   for (let x = 20; x < W; x += 20) { mc.beginPath(); mc.moveTo(x, 0); mc.lineTo(x, H); mc.stroke(); }
   for (let y = 20; y < H; y += 20) { mc.beginPath(); mc.moveTo(0, y); mc.lineTo(W, y); mc.stroke(); }

   if (mode === 'loss') {
    const pw = num(root, 'in-pw');
    const cxP = (predBox.x1 + predBox.x2) * 0.5;
    const cyP = (predBox.y1 + predBox.y2) * 0.5;
    const ph = predBox.y2 - predBox.y1;
    predBox.x1 = C.clamp(cxP - pw * 0.5, 8, W - pw - 8);
    predBox.x2 = predBox.x1 + pw;
    predBox.y1 = C.clamp(cyP - ph * 0.5, 8, H - ph - 8);
    predBox.y2 = predBox.y1 + ph;

    const m = boxMetrics(gtBox, predBox);
    const enc = m.enclosure;

    // 1. 最小闭包框 C
    mc.fillStyle = 'rgba(251, 191, 36, 0.13)';
    mc.fillRect(enc.x1, enc.y1, enc.x2 - enc.x1, enc.y2 - enc.y1);
    mc.strokeStyle = '#d97706'; mc.lineWidth = 1.6; mc.setLineDash([4, 3]);
    mc.strokeRect(enc.x1, enc.y1, enc.x2 - enc.x1, enc.y2 - enc.y1);
    mc.setLineDash([]);
    mc.fillStyle = '#b45309'; mc.font = 'bold 10px Segoe UI, Microsoft YaHei, sans-serif';
    mc.fillText('最小闭包框 C', enc.x1 + 4, Math.max(13, enc.y1 - 5));

    // 2. 真值框 A
    mc.fillStyle = 'rgba(23, 109, 103, 0.20)';
    mc.fillRect(gtBox.x1, gtBox.y1, gtBox.x2 - gtBox.x1, gtBox.y2 - gtBox.y1);
    mc.strokeStyle = '#176d67'; mc.lineWidth = 2.2;
    mc.strokeRect(gtBox.x1, gtBox.y1, gtBox.x2 - gtBox.x1, gtBox.y2 - gtBox.y1);
    mc.fillStyle = '#176d67';
    mc.fillText('真值框 A (固定)', gtBox.x1 + 6, gtBox.y1 + 16);

    // 3. 预测框 B (可拖动)
    mc.fillStyle = 'rgba(220, 38, 38, 0.18)';
    mc.fillRect(predBox.x1, predBox.y1, predBox.x2 - predBox.x1, predBox.y2 - predBox.y1);
    mc.strokeStyle = '#dc2626'; mc.lineWidth = 2.2;
    mc.strokeRect(predBox.x1, predBox.y1, predBox.x2 - predBox.x1, predBox.y2 - predBox.y1);
    mc.fillStyle = '#dc2626';
    mc.fillText('预测框 B (拖动我)', predBox.x1 + 6, predBox.y2 - 8);

    // 4. 交集高亮与中心连线 (DIoU 中心距)
    if (m.inter > 0) {
     const ix1 = Math.max(gtBox.x1, predBox.x1), iy1 = Math.max(gtBox.y1, predBox.y1);
     const ix2 = Math.min(gtBox.x2, predBox.x2), iy2 = Math.min(gtBox.y2, predBox.y2);
     mc.fillStyle = 'rgba(16, 185, 129, 0.42)';
     mc.fillRect(ix1, iy1, ix2 - ix1, iy2 - iy1);
    }
    const gcx = (gtBox.x1 + gtBox.x2) * 0.5, gcy = (gtBox.y1 + gtBox.y2) * 0.5;
    const pcx = (predBox.x1 + predBox.x2) * 0.5, pcy = (predBox.y1 + predBox.y2) * 0.5;
    mc.strokeStyle = '#6366f1'; mc.lineWidth = 1.5; mc.setLineDash([2, 2]);
    mc.beginPath(); mc.moveTo(gcx, gcy); mc.lineTo(pcx, pcy); mc.stroke();
    mc.setLineDash([]);
    mc.fillStyle = '#4f46e5';
    mc.beginPath(); mc.arc(gcx, gcy, 3.2, 0, Math.PI * 2); mc.fill();
    mc.beginPath(); mc.arc(pcx, pcy, 3.2, 0, Math.PI * 2); mc.fill();

    // 右侧横向柱状对比图：L_IoU (0..1), L_GIoU (0..2), L_DIoU (0..2), 归一化 L1
    const bars = [
     {name: 'L_IoU = 1 − IoU', val: 1 - m.iou, max: 2.0, col: m.inter === 0 ? '#94a3b8' : '#0f766e',
      note: m.inter === 0 ? '饱和于 1.000（零梯度死区！）' : `IoU = ${fmt(m.iou, 3)}`},
     {name: 'L_GIoU = 1 − GIoU', val: 1 - m.giou, max: 2.0, col: '#d97706',
      note: `GIoU = ${fmt(m.giou, 3)}（闭包空隙驱动靠近）`},
     {name: 'L_DIoU = 1 − DIoU', val: 1 - m.diou, max: 2.0, col: '#4f46e5',
      note: `DIoU = ${fmt(m.diou, 3)}（中心点直连拉力）`},
     {name: '归一化坐标误差 L₁', val: Math.min(2.0, m.l1 * 0.45), max: 2.0, col: '#64748b',
      note: `||b − b_gt||₁ / 100 = ${fmt(m.l1, 2)}`}
    ];
    cc.fillStyle = '#0f172a';
    cc.font = 'bold 11px Segoe UI, Microsoft YaHei, sans-serif';
    cc.fillText('实时框回归损失读数（取值范围 0 ~ 2）：', 16, 24);
    bars.forEach((b, idx) => {
     const y0 = 42 + idx * 45;
     cc.fillStyle = '#334155';
     cc.font = 'bold 10.2px Segoe UI, Microsoft YaHei, sans-serif';
     cc.fillText(b.name, 16, y0);
     cc.fillStyle = '#64748b';
     cc.font = '9.8px Segoe UI, Microsoft YaHei, sans-serif';
     cc.fillText(b.note, 148, y0);

     cc.fillStyle = '#e2e8f0';
     cc.fillRect(16, y0 + 6, W - 74, 15);
     const bw = C.clamp(b.val / b.max, 0, 1) * (W - 74);
     cc.fillStyle = b.col;
     cc.fillRect(16, y0 + 6, bw, 15);
     cc.fillStyle = '#0f172a';
     cc.font = 'bold 10px Consolas, monospace';
     cc.fillText(fmt(b.val, 3), W - 52, y0 + 17);
    });

    g(root, 'in-info').textContent =
     (m.inter === 0
      ? `当前两框完全不相交（IoU = 0）：标准 IoU 损失恒等于 1.000 无法指示移动方向；而 L_GIoU = ${fmt(1 - m.giou, 3)}、L_DIoU = ${fmt(1 - m.diou, 3)} 随距离缩小严格递减，持续提供梯度拉力。`
      : `当前两框已相交（IoU = ${fmt(m.iou, 3)}）：L_IoU = ${fmt(1 - m.iou, 3)}，L_GIoU = ${fmt(1 - m.giou, 3)}，L_DIoU = ${fmt(1 - m.diou, 3)}。`);
   } else {
    // 模式②：拥挤双目标的贪心 NMS 筛选模拟
    const tau = num(root, 'in-nms');
    // 画两个紧邻的部分重叠真实细胞/行人目标
    crowdTargets.forEach((t, idx) => {
     mc.fillStyle = idx === 0 ? 'rgba(20, 184, 166, 0.34)' : 'rgba(245, 158, 11, 0.34)';
     mc.strokeStyle = idx === 0 ? '#0f766e' : '#b45309';
     mc.lineWidth = 2;
     mc.beginPath();
     mc.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);
     mc.fill(); mc.stroke();
     mc.fillStyle = '#1e293b';
     mc.font = 'bold 10px Segoe UI, Microsoft YaHei, sans-serif';
     mc.fillText(t.label, t.cx - 26, t.cy + (idx === 0 ? -4 : 10));
    });

    const sorted = [...rawProposals].sort((a, b) => b.score - a.score);
    const kept = [];
    const decisions = [];
    for (const p of sorted) {
     let maxIou = 0, killer = '';
     for (const k of kept) {
      const iouVal = boxMetrics(p, k).iou;
      if (iouVal > maxIou) { maxIou = iouVal; killer = k.id; }
     }
     const isKept = maxIou <= tau;
     if (isKept) kept.push(p);
     decisions.push({...p, isKept, maxIou, killer});
    }

    for (const d of decisions) {
     mc.save();
     if (d.isKept) {
      mc.strokeStyle = d.target === 1 ? '#059669' : '#2563eb';
      mc.lineWidth = 2.3;
      mc.setLineDash([]);
     } else {
      mc.strokeStyle = 'rgba(220, 38, 38, 0.48)';
      mc.lineWidth = 1.3;
      mc.setLineDash([4, 3]);
     }
     mc.strokeRect(d.x1, d.y1, d.x2 - d.x1, d.y2 - d.y1);
     mc.fillStyle = d.isKept ? (d.target === 1 ? '#059669' : '#2563eb') : 'rgba(185, 28, 28, 0.75)';
     mc.font = 'bold 9.5px Segoe UI, sans-serif';
     mc.fillText(`${d.id}(${d.score.toFixed(2)})${d.isKept ? '✓' : '×'}`, d.x1 + 3, d.y1 + 11);
     mc.restore();
    }

    // 右侧画出 NMS 决策明细表
    cc.fillStyle = '#0f172a';
    cc.font = 'bold 10.8px Segoe UI, Microsoft YaHei, sans-serif';
    cc.fillText(`贪心 NMS 逐框裁决表（当前阈值 τ_nms = ${tau.toFixed(2)}）：`, 12, 22);
    decisions.forEach((d, i) => {
     const y = 46 + i * 36;
     const missedTarget2 = !d.isKept && d.id === 'P3';
     const dupKept = d.isKept && (d.id === 'P2' || d.id === 'P4' || d.id === 'P5');
     cc.fillStyle = missedTarget2 ? '#fef2f2' : (dupKept ? '#fffbeb' : '#f8fafc');
     cc.fillRect(10, y - 14, W - 20, 29);
     cc.strokeStyle = missedTarget2 ? '#ef4444' : (dupKept ? '#f59e0b' : '#cbd5e1');
     cc.strokeRect(10, y - 14, W - 20, 29);

     cc.fillStyle = d.isKept ? '#15803d' : '#b91c1c';
     cc.font = 'bold 10px Segoe UI, Microsoft YaHei, sans-serif';
     const statusTxt = d.isKept
      ? (dupKept ? '保留 (冗余重框虚警!)' : '✓ 保留 (正确主框)')
      : (missedTarget2 ? `× 误杀真实个体 #2! (与${d.killer} IoU=${d.maxIou.toFixed(2)})` : `× 抑制冗余 (与${d.killer} IoU=${d.maxIou.toFixed(2)})`);
     cc.fillText(`${d.id} [分数 ${d.score.toFixed(2)}, 属#${d.target}] → ${statusTxt}`, 16, y + 4);
    });

    const hasT1 = kept.some(k => k.target === 1);
    const hasT2 = kept.some(k => k.target === 2);
    const dupCount = kept.length - (Number(hasT1) + Number(hasT2));
    g(root, 'in-info').textContent =
     `NMS 阈值 τ_nms = ${tau.toFixed(2)}：共保留 ${kept.length} 个框 —— ` +
     (!hasT2
      ? `由于两真实目标紧邻交叠（P3 与 P1 的 IoU = 0.43 > ${tau.toFixed(2)}），个体 #2 的主框 P3 被更高分的 P1 误杀（发生漏检）！`
      : (dupCount > 0
       ? `阈值放宽至 ${tau.toFixed(2)} 后虽保住了个体 #2，但同一目标身上的 ${dupCount} 个高分冗余重框无法被抑制（产生一物多框虚警）！`
       : `当前恰好处在 (0.43, 0.74) 狭窄窗口内保留 P1 与 P3；在真实密集病理切片中不同细胞重叠度从 0.2 到 0.8 连续分布，任何单一固定 NMS 阈值均无法兼顾！`));
   }
   root.dataset.ready = 'true';
  }

  mainCv.addEventListener('pointerdown', ev => {
   if (value(root, 'in-mode') !== 'loss') return;
   const [mx, my] = canvasCoord(mainCv, ev);
   const cxP = (predBox.x1 + predBox.x2) * 0.5;
   const cyP = (predBox.y1 + predBox.y2) * 0.5;
   dragging = true;
   if (mx >= predBox.x1 && mx <= predBox.x2 && my >= predBox.y1 && my <= predBox.y2) {
    dragOffX = mx - cxP; dragOffY = my - cyP;
   } else {
    dragOffX = 0; dragOffY = 0;
   }
   mainCv.setPointerCapture(ev.pointerId);
   movePred(ev);
  });

  function movePred(ev) {
   const [mx, my] = canvasCoord(mainCv, ev);
   const pw = predBox.x2 - predBox.x1, ph = predBox.y2 - predBox.y1;
   const ncx = C.clamp(mx - dragOffX, pw * 0.5 + 6, W - pw * 0.5 - 6);
   const ncy = C.clamp(my - dragOffY, ph * 0.5 + 6, H - ph * 0.5 - 6);
   predBox.x1 = ncx - pw * 0.5; predBox.x2 = ncx + pw * 0.5;
   predBox.y1 = ncy - ph * 0.5; predBox.y2 = ncy + ph * 0.5;
   render();
  }

  mainCv.addEventListener('pointermove', ev => {
   if (!dragging) return;
   movePred(ev);
  });
  const stopDrag = () => { dragging = false; syncControlsVis(); };
  mainCv.addEventListener('pointerup', stopDrag);
  mainCv.addEventListener('pointercancel', stopDrag);

  onControls(root, render);
  render();
 };

 // =========================================================================
 // 2. 10-3.4 病理与细胞实例分割的三种空间表征场对比实验 (HoVer vs BCB vs Cellpose)
 // =========================================================================
 initializers['cell-instance-fields-lab'] = async section => {
  const W = 280, H = 200;
  // 构造 4 个极具代表性的细胞实例：
  // #1, #2, #3 为左侧三颗紧密挤压粘连的椭圆细胞核（二值掩膜完全连成一片无凹槽！）
  // #4 为右侧一个强烈弯曲的马蹄形/U 形非凸细胞（几何质心落在右侧凹湾背景中！）
  const instId = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
   for (let x = 0; x < W; x++) {
    const p = y * W + x;
    const d1 = ((x - 58) / 27) ** 2 + ((y - 74) / 23) ** 2;
    const d2 = ((x - 101) / 27) ** 2 + ((y - 70) / 23) ** 2;
    const d3 = ((x - 80) / 26) ** 2 + ((y - 114) / 23) ** 2;
    // 谁归一化椭圆半径更小归谁，形成真实挤压平直交界面
    const mMin = Math.min(d1, d2, d3);
    if (mMin <= 1.0) {
     instId[p] = mMin === d1 ? 1 : (mMin === d2 ? 2 : 3);
     continue;
    }
    // 右侧马蹄形非凸细胞 #4：圆环中心 (205, 100)，内径 22，外径 46，开口朝右 (-52° ~ +52° 挖空 + 两端圆头闭合)
    const dx = x - 205, dy = y - 100;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const inArc = rad >= 21 && rad <= 45 && Math.cos(ang) <= 0.42;
    const capTop = Math.hypot(x - (205 + 33 * 0.42), y - (100 - 33 * 0.907)) <= 12;
    const capBot = Math.hypot(x - (205 + 33 * 0.42), y - (100 + 33 * 0.907)) <= 12;
    if (inArc || capTop || capBot) {
     instId[p] = 4;
    }
   }
  }

  // 1) 计算每个真实实例的几何质心与 HoVer 归一化 (H, V) 距离场 + 3-Class BCB 边界-中心-背景图
  const comX = [0, 0, 0, 0, 0], comY = [0, 0, 0, 0, 0], cnts = [0, 0, 0, 0, 0];
  for (let y = 0; y < H; y++) {
   for (let x = 0; x < W; x++) {
    const k = instId[y * W + x];
    if (k > 0) { comX[k] += x; comY[k] += y; cnts[k]++; }
   }
  }
  for (let k = 1; k <= 4; k++) { comX[k] /= cnts[k]; comY[k] /= cnts[k]; }

  const maxPosX = [0, 1, 1, 1, 1], maxNegX = [0, 1, 1, 1, 1];
  const maxPosY = [0, 1, 1, 1, 1], maxNegY = [0, 1, 1, 1, 1];
  for (let y = 0; y < H; y++) {
   for (let x = 0; x < W; x++) {
    const k = instId[y * W + x];
    if (!k) continue;
    const dx = x - comX[k], dy = y - comY[k];
    if (dx >= 0) maxPosX[k] = Math.max(maxPosX[k], dx); else maxNegX[k] = Math.max(maxNegX[k], -dx);
    if (dy >= 0) maxPosY[k] = Math.max(maxPosY[k], dy); else maxNegY[k] = Math.max(maxNegY[k], -dy);
   }
  }

  const hoverH = new Float32Array(W * H);
  const hoverV = new Float32Array(W * H);
  const bcbMap = new Uint8Array(W * H); // 0: bg, 1: interior/center, 2: boundary (2px band)
  for (let y = 1; y < H - 1; y++) {
   for (let x = 1; x < W - 1; x++) {
    const p = y * W + x, k = instId[p];
    if (!k) continue;
    const dx = x - comX[k], dy = y - comY[k];
    hoverH[p] = dx >= 0 ? dx / maxPosX[k] : dx / maxNegX[k];
    hoverV[p] = dy >= 0 ? dy / maxPosY[k] : dy / maxNegY[k];

    let isBnd = false;
    for (let oy = -2; oy <= 2 && !isBnd; oy++) {
     for (let ox = -2; ox <= 2; ox++) {
      if (instId[(y + oy) * W + (x + ox)] !== k) { isBnd = true; break; }
     }
    }
    bcbMap[p] = isBnd ? 2 : 1;
   }
  }

  // Sobel 能量山脊 S_m = max(|∂H/∂x|, |∂V/∂y|)
  const sobelEnergy = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) {
   for (let x = 1; x < W - 1; x++) {
    const p = y * W + x;
    if (!instId[p]) continue;
    const gx = Math.abs(hoverH[p + 1] - hoverH[p - 1]);
    const gy = Math.abs(hoverV[p + W] - hoverV[p - W]);
    sobelEnergy[p] = C.clamp(Math.max(gx, gy) * 0.85, 0, 1);
   }
  }

  // 2) 预求解 Cellpose 掩膜内稳态热扩散温度场 u(x,y) 与单位拓扑向量流场 (flowX, flowY)
  // 内部拓扑热源 (Sink)：#1~(58,74), #2~(101,70), #3~(80,114), #4 马蹄形左弧中点 (172, 100)（稳稳位于腔道正中！）
  const sinks = [[0, 0], [58, 74], [101, 70], [80, 114], [172, 100]];
  const heatU = new Float32Array(W * H);
  const heatTmp = new Float32Array(W * H);
  for (let iter = 0; iter < 240; iter++) {
   for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
     const p = y * W + x, k = instId[p];
     if (!k) continue;
     const v0 = instId[p - 1] === k ? heatU[p - 1] : heatU[p];
     const v1 = instId[p + 1] === k ? heatU[p + 1] : heatU[p];
     const v2 = instId[p - W] === k ? heatU[p - W] : heatU[p];
     const v3 = instId[p + W] === k ? heatU[p + W] : heatU[p];
     heatTmp[p] = 0.25 * (v0 + v1 + v2 + v3);
    }
   }
   heatU.set(heatTmp);
   for (let k = 1; k <= 4; k++) {
    const [sx, sy] = sinks[k];
    for (let dy = -2; dy <= 2; dy++) {
     for (let dx = -2; dx <= 2; dx++) {
      heatU[(sy + dy) * W + (sx + dx)] = 1.0;
     }
    }
   }
  }

  const flowX = new Float32Array(W * H);
  const flowY = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) {
   for (let x = 1; x < W - 1; x++) {
    const p = y * W + x, k = instId[p];
    if (!k) continue;
    const uL = instId[p - 1] === k ? heatU[p - 1] : heatU[p];
    const uR = instId[p + 1] === k ? heatU[p + 1] : heatU[p];
    const uU = instId[p - W] === k ? heatU[p - W] : heatU[p];
    const uD = instId[p + W] === k ? heatU[p + W] : heatU[p];
    const gx = uR - uL, gy = uD - uU;
    const mag = Math.hypot(gx, gy) + 1e-8;
    flowX[p] = gx / mag;
    flowY[p] = gy / mag;
   }
  }

  // 采样用于动态粒子收敛动画的前景种子点
  const sampleParticles = [];
  for (let y = 6; y < H - 6; y += 7) {
   for (let x = 6; x < W - 6; x += 7) {
    const k = instId[y * W + x];
    if (k > 0) sampleParticles.push({x0: x, y0: y, x, y, k});
   }
  }
  let simStep = 0, timer = 0;

  const root = mount(section,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">` +
   select('cf-head', '病理/细胞实例任务头表征', [
    ['hover',    '① HoVer-Net 水平距离场 H ∈ [−1,+1] 与 Sobel 交界能量脊'],
    ['bcb',      '② HoVer-NeXt 边界—核中心—背景三分类图（3-Class BCB）'],
    ['cellpose', '③ Cellpose 绝热热扩散拓扑向量流场与欧拉粒子积分']
   ], 'hover') +
   `<button id="cf-play" type="button" class="primary">▶ 动态演示粒子收敛 / 实例还原</button>` +
   `</div>` +
   `<div class="image-pair">` +
   figure('cf-left', '① H&E 模拟染色输入与任务头空间场输出', '左侧含三颗无凹颈紧密挤压的细胞核与右侧一颗强烈弯曲的马蹄形非凸细胞（普通二值前景粘连成两团）。') +
   figure('cf-right', '② 边缘势垒 / 粒子运动与还原出的个体实例', '对比 HoVer 在强非凸细胞上的质心越界断裂 vs. Cellpose 拓扑流场顺着弯道完整汇聚至内部吸引子。') +
   `</div>` +
   `<div class="result-strip" id="cf-info" aria-live="polite"></div>`
  );

  const leftCv = g(root, 'cf-left');
  const rightCv = g(root, 'cf-right');
  leftCv.width = W; leftCv.height = H;
  rightCv.width = W; rightCv.height = H;

  function coolWarmRgb(val) {
   // val in [-1, 1]: -1 deep blue -> 0 pale yellow/green -> +1 crimson red
   const t = C.clamp((val + 1) * 0.5, 0, 1);
   const r = t < 0.5 ? 40 + 360 * t : 220 + 25 * (t - 0.5) * 2;
   const gC = t < 0.5 ? 90 + 290 * t : 235 - 350 * (t - 0.5);
   const b = t < 0.5 ? 235 - 120 * t : 175 - 310 * (t - 0.5);
   return [C.byte(r), C.byte(gC), C.byte(b)];
  }

  function hsvToByte(h, s, v) {
   const i = Math.floor(h * 6), f = h * 6 - i;
   const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
   let r = 0, gC = 0, b = 0;
   switch (i % 6) {
    case 0: r = v; gC = t; b = p; break;
    case 1: r = q; gC = v; b = p; break;
    case 2: r = p; gC = v; b = t; break;
    case 3: r = p; gC = q; b = v; break;
    case 4: r = t; gC = p; b = v; break;
    case 5: r = v; gC = p; b = q; break;
   }
   return [C.byte(r * 255), C.byte(gC * 255), C.byte(b * 255)];
  }

  const instPalette = [
   [245, 236, 244],
   [239, 68, 68],   // #1 红
   [16, 185, 129],  // #2 绿
   [59, 130, 246],  // #3 蓝
   [168, 85, 247],  // #4 紫 (或 HoVer 下若越界分裂为上下两半则下半显示橙色以直观揭示非凸分裂!)
   [245, 158, 11]
  ];

  function render() {
   const mode = value(root, 'cf-head');
   const lc = leftCv.getContext('2d');
   const rc = rightCv.getContext('2d');
   const imgL = lc.createImageData(W, H);
   const imgR = rc.createImageData(W, H);

   for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
     const p = y * W + x, k = instId[p];
     // 左图：任务头空间预测场可视化
     if (mode === 'hover') {
      if (!k) {
       imgL.data[p * 4] = 244; imgL.data[p * 4 + 1] = 236; imgL.data[p * 4 + 2] = 243;
      } else {
       const [r, gC, b] = coolWarmRgb(hoverH[p]);
       imgL.data[p * 4] = r; imgL.data[p * 4 + 1] = gC; imgL.data[p * 4 + 2] = b;
      }
     } else if (mode === 'bcb') {
      const cls = bcbMap[p];
      if (cls === 0) { imgL.data[p * 4] = 26; imgL.data[p * 4 + 1] = 32; imgL.data[p * 4 + 2] = 44; }
      else if (cls === 1) { imgL.data[p * 4] = 34; imgL.data[p * 4 + 1] = 197; imgL.data[p * 4 + 2] = 94; }
      else { imgL.data[p * 4] = 244; imgL.data[p * 4 + 1] = 63; imgL.data[p * 4 + 2] = 94; }
     } else {
      if (!k) {
       imgL.data[p * 4] = 20; imgL.data[p * 4 + 1] = 24; imgL.data[p * 4 + 2] = 34;
      } else {
       const hue = ((Math.atan2(-flowY[p], flowX[p]) / (2 * Math.PI)) % 1 + 1) % 1;
       const [r, gC, b] = hsvToByte(hue, 0.86, 0.96);
       imgL.data[p * 4] = r; imgL.data[p * 4 + 1] = gC; imgL.data[p * 4 + 2] = b;
      }
     }
     imgL.data[p * 4 + 3] = 255;

     // 右图：当处于动画推进态时显示底图，完成态 (simStep === 0 或 >= 45) 显示最终实例归属色块
     if (!k) {
      imgR.data[p * 4] = 248; imgR.data[p * 4 + 1] = 245; imgR.data[p * 4 + 2] = 250;
     } else if (mode === 'hover' && simStep > 0 && simStep < 45) {
      // 动画中途展示 Sobel 交界能量地形脊 (S_m)
      const e = sobelEnergy[p];
      imgR.data[p * 4] = C.byte(30 + 225 * e);
      imgR.data[p * 4 + 1] = C.byte(45 + 165 * (e ** 1.4));
      imgR.data[p * 4 + 2] = C.byte(95 - 60 * e);
     } else {
      // 实例分割结果：注意在 HoVer 直线质心场下，马蹄形细胞 #4 质心落在右侧凹湾背景 (203,100)，直线指向质心在上下两臂被凹口背景阻断，导致上下臂易断裂为 2 个伪实例！
      let outK = k;
      if (mode === 'hover' && k === 4 && x > 186 && y > 100) outK = 5;
      const col = instPalette[outK];
      const isEdge = bcbMap[p] === 2 || (mode === 'hover' && k === 4 && x > 186 && Math.abs(y - 100) <= 1);
      imgR.data[p * 4] = isEdge ? 255 : Math.round(col[0] * 0.78 + 52);
      imgR.data[p * 4 + 1] = isEdge ? 255 : Math.round(col[1] * 0.78 + 52);
      imgR.data[p * 4 + 2] = isEdge ? 255 : Math.round(col[2] * 0.78 + 52);
     }
     imgR.data[p * 4 + 3] = 255;
    }
   }

   lc.putImageData(imgL, 0, 0);
   rc.putImageData(imgR, 0, 0);

   // 叠加向量箭头、质心符号与粒子动态收敛圆点
   if (mode === 'hover') {
    // 标出 4 个几何质心（特别高亮 #4 的几何质心掉在细胞外侧空白凹口中！）
    for (let k = 1; k <= 4; k++) {
     lc.fillStyle = k === 4 ? '#dc2626' : '#0f172a';
     lc.beginPath(); lc.arc(comX[k], comY[k], 3.5, 0, Math.PI * 2); lc.fill();
    }
    lc.strokeStyle = '#dc2626'; lc.lineWidth = 1.4; lc.setLineDash([3, 2]);
    lc.beginPath(); lc.moveTo(214, 67); lc.lineTo(comX[4], comY[4]);
    lc.moveTo(214, 133); lc.lineTo(comX[4], comY[4]); lc.stroke();
    lc.setLineDash([]);
    lc.fillStyle = '#b91c1c';
    lc.font = 'bold 9.5px Segoe UI, Microsoft YaHei, sans-serif';
    lc.fillText('质心出界!', comX[4] + 5, comY[4] + 3);
    lc.fillStyle = '#1e293b';
    lc.fillText('水平距离场 H：左 −1(蓝) → +1(红)，交界处陡变', 10, 16);

    rc.fillStyle = '#991b1b';
    rc.font = 'bold 9.5px Segoe UI, Microsoft YaHei, sans-serif';
    rc.fillText('粘连三核完美切开；非凸马蹄细胞因质心越界易断裂', 10, 16);
   } else if (mode === 'bcb') {
    lc.fillStyle = '#f8fafc';
    lc.font = 'bold 9.8px Segoe UI, Microsoft YaHei, sans-serif';
    lc.fillText('绿色：核内部中心 (种子) ｜ 玫红：核边界 (堤坝) ｜ 深灰：背景', 8, 16);
    rc.fillStyle = '#0f766e';
    rc.font = 'bold 9.8px Segoe UI, Microsoft YaHei, sans-serif';
    rc.fillText('直接以绿色连通域为种子、玫红边界为势垒快速分水岭还原 4 实例', 8, 16);
   } else {
    // Cellpose 流场箭头
    lc.strokeStyle = 'rgba(255,255,255,0.85)'; lc.lineWidth = 1.1;
    for (let y = 14; y < H - 12; y += 15) {
     for (let x = 14; x < W - 12; x += 15) {
      const p = y * W + x;
      if (!instId[p]) continue;
      const vx = flowX[p] * 6.5, vy = flowY[p] * 6.5;
      lc.beginPath(); lc.moveTo(x - vx * 0.4, y - vy * 0.4); lc.lineTo(x + vx * 0.6, y + vy * 0.6); lc.stroke();
     }
    }
    for (let k = 1; k <= 4; k++) {
     const [sx, sy] = sinks[k];
     lc.fillStyle = '#22d3ee'; lc.strokeStyle = '#ffffff'; lc.lineWidth = 1.3;
     lc.beginPath(); lc.arc(sx, sy, 3.8, 0, Math.PI * 2); lc.fill(); lc.stroke();
    }
    lc.fillStyle = '#f8fafc';
    lc.font = 'bold 9.8px Segoe UI, Microsoft YaHei, sans-serif';
    lc.fillText('热扩散拓扑流场 (Fₓ, Fᵧ)：向量顺着马蹄形腔道绕弯指向汇点', 8, 16);
   }

   // 绘制粒子动态推进状态
   if (simStep > 0) {
    for (const pt of sampleParticles) {
     rc.fillStyle = '#0f172a';
     rc.beginPath(); rc.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2); rc.fill();
    }
   }

   const descMap = {
    hover: 'HoVer-Net 水平/垂直距离头：粘连核 #1/#2/#3 交界处 H 由 +1 骤降至 −1（MSGE 梯度损失激发出清晰分水岭能量墙）；但右侧马蹄形非凸细胞的几何质心落入凹湾背景，直线指向质心会穿出细胞边界。',
    bcb: 'HoVer-NeXt 三分类 BCB 头：网络一步预测背景（深色）、核中心内部（绿色种子）与核边界轮廓（玫红势垒），省去连续距离梯度求导与凸包修补，在十亿像素全切片上实现 17 倍吞吐加速。',
    cellpose: `Cellpose 拓扑热扩散流场头${simStep > 0 ? `（欧拉积分第 ${simStep} 步）` : ''}：热量受绝热边界约束只能沿细胞内部腔道扩散，使梯度向量在马蹄形上下两臂自然拐弯汇向左侧同一内部吸引子 (172, 100)，免分水岭完整还原非凸实例！`
   };
   g(root, 'cf-info').textContent = descMap[mode];
   root.dataset.ready = 'true';
  }

  function stopAnim() {
   if (timer) { clearInterval(timer); timer = 0; }
   g(root, 'cf-play').textContent = '▶ 动态演示粒子收敛 / 实例还原';
  }

  g(root, 'cf-play').addEventListener('click', () => {
   if (timer) { stopAnim(); return; }
   // 若当前不在 cellpose，也支持播放粒子沿对应场运动以直观对比直线质心场穿墙 vs 拓扑流场绕弯！
   for (const pt of sampleParticles) { pt.x = pt.x0; pt.y = pt.y0; }
   simStep = 1;
   g(root, 'cf-play').textContent = '⏸ 暂停演示';
   render();
   timer = setInterval(() => {
    const mode = value(root, 'cf-head');
    simStep++;
    for (const pt of sampleParticles) {
     const ix = C.clamp(Math.round(pt.x), 1, W - 2);
     const iy = C.clamp(Math.round(pt.y), 1, H - 2);
     const p = iy * W + ix;
     if (mode === 'cellpose') {
      pt.x += 1.45 * flowX[p];
      pt.y += 1.45 * flowY[p];
     } else {
      // 在 HoVer / BCB 模式下演示沿直线指向各自几何质心（若撞上背景边界则卡在凹口壁上无法汇合！）
      const k = pt.k;
      const dx = comX[k] - pt.x, dy = comY[k] - pt.y;
      const d = Math.hypot(dx, dy);
      if (d > 1.2) {
       const nx = pt.x + 1.35 * (dx / d), ny = pt.y + 1.35 * (dy / d);
       if (instId[Math.round(ny) * W + Math.round(nx)] === k) {
        pt.x = nx; pt.y = ny;
       }
      }
     }
    }
    render();
    if (simStep >= 48) stopAnim();
   }, 55);
  });

  onControls(root, () => {
   stopAnim();
   simStep = 0;
   render();
  });
  render();
 };
};
})();
