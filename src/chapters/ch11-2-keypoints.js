/* 第 11-2 章：关键点检测与描述 */
'use strict';

cp('11-2','0','ch11-2-intro','关键点检测与描述导读','孔径问题与角点定位 · FAST 与 Harris 检测 · BRIEF、LBP 二值对比描述 · SIFT 尺度旋转不变描述',reading(H`
<p data-block-id="b-ch11-2-intro-lead">第 11-1 章的链码、傅里叶描述子和区域矩都有一个隐含前提：<strong>目标已经被完整、干净地分割成了独立的前景掩膜</strong>。然而在自动驾驶、无人机航拍拼接、增强现实（AR）定位以及日常自然场景识别中，这个前提几乎总会被打破——不同视角下同一栋建筑一半被树木遮挡、背景杂乱相连、光照深浅剧变，根本不可能在两幅图里分割出完全一致的闭合轮廓！</p>
<p data-block-id="b-ch11-2-intro-p1">现代计算机视觉化解这一困局的核心范式是<strong>局部特征（Local Features）</strong>：放弃分割整件物体，改在灰度图像上直接寻找一批<strong>局部结构高度独特、换个视角或亮度依然能被重复精准定位的“视觉锚点”</strong>，称为<strong>关键点（Keypoints / 兴趣点）</strong>，再围绕每个关键点的小邻域提取一张抗干扰的数字身份证——<strong>局部描述子（Local Descriptor）</strong>。</p>

<figure data-block-id="b-ch11-2-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 166" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第11-2章关键点检测与局部描述三节递进结构">
  <defs><marker id="kp-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M1 1L9 5L1 9Z" fill="#176d67"/></marker></defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="16" y="20" width="220" height="126" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="126" y="44" font-size="12.5" font-weight="700" fill="#176d67">11-2.1 关键点检测（找锚点）</text>
    <line x1="30" y1="55" x2="222" y2="55" stroke="#cde0d9"/>
    <text x="126" y="77" font-size="10.8" fill="#223e37">突破平坦区与直边“孔径歧义”</text>
    <text x="126" y="98" font-size="11" font-weight="600" fill="#176d67">FAST：16 点圆周连续 9 点亮/暗弧</text>
    <text x="126" y="118" font-size="11" font-weight="600" fill="#176d67">Harris：结构张量 M 双大特征值</text>
    <text x="126" y="136" font-size="10" fill="#526e66">输出：可重复定位的角点坐标 (x, y)</text>

    <line x1="240" y1="83" x2="262" y2="83" stroke="#176d67" stroke-width="2" marker-end="url(#kp-arr)"/>

    <rect x="268" y="20" width="222" height="126" rx="7" fill="#f7f5ee" stroke="#7a6f48" stroke-width="1.5"/>
    <text x="379" y="44" font-size="12.5" font-weight="700" fill="#574d2c">11-2.2 二值对比描述（轻量极速）</text>
    <line x1="282" y1="55" x2="476" y2="55" stroke="#e2dcc8"/>
    <text x="379" y="77" font-size="10.8" fill="#3d3722">像素相对大小比较 (&lt; / ≥) → 比特串</text>
    <text x="379" y="98" font-size="11" font-weight="600" fill="#574d2c">BRIEF：平滑邻域随机点对比较</text>
    <text x="379" y="118" font-size="11" font-weight="600" fill="#574d2c">LBP：周围邻域与中心像素比大小</text>
    <text x="379" y="136" font-size="10" fill="#6b6347">天然抵御单调光照 · 汉明距离极速比对</text>

    <line x1="494" y1="83" x2="516" y2="83" stroke="#176d67" stroke-width="2" marker-end="url(#kp-arr)"/>

    <rect x="522" y="20" width="202" height="126" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="623" y="44" font-size="12.5" font-weight="700" fill="#9c4c27">11-2.3 尺度旋转不变标杆</text>
    <line x1="536" y1="55" x2="710" y2="55" stroke="#e6d5c8"/>
    <text x="623" y="77" font-size="10.8" fill="#473226">应对大幅缩放、旋转与视角变化</text>
    <text x="623" y="98" font-size="11" font-weight="600" fill="#9c4c27">SIFT：DoG 26 邻域尺度空间极值</text>
    <text x="623" y="118" font-size="11" font-weight="600" fill="#9c4c27">36 柱梯度定主方向 + 4×4×8 描述</text>
    <text x="623" y="136" font-size="10" fill="#78533f">输出：128 维归一化浮点特征向量</text>
  </g>
</svg>
<figcaption>第 11-2 章递进脉络：先由 FAST / Harris 锁定角点位置，再用轻量二值对比（BRIEF / LBP）或多尺度梯度统计（SIFT）构建局部描述子</figcaption>
</figure>

<h2 data-block-id="b-ch11-2-intro-roadmap">全章三节的设计逻辑</h2>
<p data-block-id="b-ch11-2-intro-p2"><a href="#keypoints">11-2.1 节（角点检测：FAST 与 Harris）</a>首先回答“什么样的点最值得抓”：避开无特征的平坦区和存在切向滑动歧义的直线边缘，锁定两个正交方向灰度均剧烈变化的<strong>角点（Corner）</strong>——既讲不做导数、专攻实时视频的 16 点圆周连续弧测试法 <strong>FAST</strong>，也推导基于局部梯度结构张量 $M$ 特征值分解的经典标杆 <strong>Harris</strong>。</p>
<p data-block-id="b-ch11-2-intro-p3"><a href="#binary-descriptors">11-2.2 节（二值对比描述子：BRIEF 与 LBP）</a>将底层哲学高度一致的两大轻量描述子放在一起对照：<strong>BRIEF</strong> 在平滑邻域内挑若干随机点对比较谁亮谁暗，<strong>LBP（局部二值模式）</strong>则将周围环状邻居逐一与中心像素比大小——两者都把易受曝光影响的绝对灰度化作了<strong>对单调光照变化天然免疫的二进制比特</strong>！最后，<a href="#sift-features">11-2.3 节（多尺度旋转不变特征：SIFT 与 SURF*）</a>攻克相机拉远拉近与任意旋转的挑战，完整拆解 SIFT 的 DoG 金字塔 26 邻域极值、梯度主方向对齐与 128 维描述子闭环，并在节末拓展介绍利用多尺度方框核与积分图实现大幅提速的 <strong>SURF*</strong>。</p>

<h2 data-block-id="b-ch11-2-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch11-2-goal-1">理解局部窗口的“孔径问题”，掌握 FAST-9 圆周连续亮/暗弧判据与四正交点预筛加速机制。</li>
  <li data-block-id="b-ch11-2-goal-2">掌握 Harris 结构张量 $M$ 的构造（明确窗口加权求和 $\sum w(x,y)$ 不可省略的原因）、两特征值 $(\lambda_1, \lambda_2)$ 与平坦区/边缘/角点的对应关系，以及响应函数 $R = \det M - k(\operatorname{tr} M)^2$ 的几何不变性。</li>
  <li data-block-id="b-ch11-2-goal-3">理解 BRIEF 与 LBP“以灰度大小关系代替绝对灰度”的抗光照本质，掌握汉明距离计算、ORB 灰度质心转向与旋转不变 LBP 循环最小移位原理。</li>
  <li data-block-id="b-ch11-2-goal-4">掌握 SIFT 四大核心步骤，能准确解释其尺度不变性（DoG 多尺度极值）、旋转不变性（局部梯度主方向旋转对齐）和光照鲁棒性（$L_2$ 归一化与截断）的来源。</li>
</ul>

<h2 data-block-id="b-ch11-2-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch11-2-qp-list">
  <li><strong>FAST 与 Harris 角点判据</strong>：FAST 检查半径 $3$ 的 $16$ 像素圆周上是否存在连续 $9$ 个像素同时亮于 $I_p + t$ 或同时暗于 $I_p - t$；Harris 考察局部结构张量 $M$ 的特征值 $\lambda_1, \lambda_2$——<strong>均小为平坦区、一大一小为边缘（$R \lt 0$）、两者均大且相当为角点（$R \gg 0$）</strong>；Harris 具备旋转不变性但<strong>不具备尺度不变性</strong>。<a class="qp-ref" href="#keypoints">11-2.1 节</a></li>
  <li><strong>BRIEF 与 LBP 的共性与差异</strong>：两者均利用邻域像素<strong>相对大小关系（$\lt$ / $\ge$）</strong>生成二进制码，对严格单调的亮度变换天然不变；BRIEF 用随机点对拼长位串并以异或<strong>汉明距离</strong>极速匹配关键点（配合 ORB 灰度质心主方向可获旋转不变性），LBP 以中心像素阈值化环状邻居编码微纹理（单个 LBP 码属类别符号，通常统计区域<strong>LBP 直方图</strong>作特征）。<a class="qp-ref" href="#binary-descriptors">11-2.2 节</a></li>
  <li><strong>SIFT 尺度与旋转不变闭环</strong>：若每组（Octave）需检测 $S$ 个有效尺度的三维极值，须构建 <strong>$S+2$ 层 DoG 图像与 $S+3$ 层高斯模糊图像</strong>；关键点在同层 $8$ 邻域加相邻两尺度层各 $9$ 邻域共 <strong>$26$ 个邻居</strong>中取极值，经主方向旋转对齐后在 $4\times 4$ 子块各统计 $8$ 方向梯度直方图，拼成 <strong>$128$ 维</strong>归一化向量。<a class="qp-ref" href="#sift-features">11-2.3 节</a></li>
</ul>
`));

cp('11-2','1','keypoints','角点检测：FAST 与 Harris','局部孔径问题 · FAST 16 点圆周连续弧 · Harris 结构张量特征值判据',reading(H`
<p data-block-id="ch11-4-hook">什么样的局部像素块最适合充当跨视角定位的“锚点”？想象你透过一个很小的圆形窥视孔观察一张建筑照片，会遇到三种截然不同的情形：① 窥视孔落在<strong>平坦的天空或白墙</strong>上，往任何方向挪动几像素画面都毫无变化，完全无法定位；② 落在<strong>笔直的屋檐边缘</strong>上，垂直跨过屋檐时明暗骤变，但<strong>顺着屋檐延伸方向滑动</strong>时孔内图案依然一成不变（这就是视觉中著名的<strong>“孔径问题 Aperture Problem”</strong>）；③ 唯有当窥视孔恰好罩住<strong>屋角拐点（Corner）或孤立斑点</strong>时，窗口无论朝哪个方向轻轻偏离都会引发剧烈的灰度变化，从而在二维平面上把坐标死死锁住！围绕这一直觉，本节介绍工程中最经典的两类角点检测器：追求极致速度的 <strong>FAST</strong> 与奠定微分几何判据的 <strong>Harris</strong>。</p>

<h2 data-block-id="b-4a98f5a258e54348">1. FAST 角点检测：16 点离散圆周上的连续亮暗弧</h2>
<p data-block-id="b-30ce61dad90b4366">在无人机视觉里程计（SLAM）或手机实时增强现实中，每秒钟要处理几十帧高清画面，连全图求导数卷积都嫌奢侈。Rosten 与 Drummond（2006）提出的 <strong>FAST（Features from Accelerated Segment Test）</strong>干脆不做任何导数运算，只以候选像素 $p$（灰度记为 $I_p$）为圆心，直接查看半径为 $3$ 的 Bresenham 离散圆周上顺时针排列的 <strong>16 个像素</strong>：</p>
<ul data-block-id="ch11-4-fast-rule">
  <li><strong>连续弧段判据</strong>：设定对比度阈值 $t \gt 0$，将圆周上每个点 $q$ 按灰度分为三类——显著更亮（$I_q \gt I_p + t$）、显著更暗（$I_q \lt I_p - t$）或与中心相近。如果在圆周 16 个点中存在<strong>连续 $N$ 个像素</strong>（工程上最通用 $N = 9$，即 <strong>FAST-9</strong>，有时也取 $N = 12$）<strong>全部显著亮于中心，或者全部显著暗于中心</strong>，就把 $p$ 判为候选角点！</li>
  <li><strong>为什么能精准筛掉直边与平坦区？</strong>如附图所示，当一个暗色尖角伸入浅色背景时，以角点尖端 $p$ 为圆心画圆，圆周有超过四分之三圈（约 $11\sim 12$ 个连续像素）落在外侧亮背景里，轻松跨过“连续 9 点同亮”的门槛；而笔直边缘两侧各占半圈（至多约 $8$ 个连续点），平坦区更是连超过阈值 $t$ 的点都寥寥无几。</li>
  <li><strong>四正交点极速预筛与非极大值抑制（NMS）</strong>：对于 <code>FAST-12</code>，若存在连续 12 个同向点，则圆周上北（1 号）、东（5 号）、南（9 号）、西（13 号）四个正交点里<strong>至少有 3 个</strong>必定同亮或同暗（<code>FAST-9</code> 也必有至少 2 个相邻正交点同向）——先抽查这 4 个点，一举就能在几次整数比较内提前淘汰 $90\%$ 以上的背景像素！最后为通过测试的相邻候选点计算角点响应得分，在 $3\times 3$ 邻域做<strong>非极大值抑制（NMS）</strong>，确保每个物理拐角只保留唯一的最强代表点。</li>
</ul>
${cf('b-86bcf93b17ae48ac','C11-2-009-00','FAST 角点检测原理：在半径为 3 的 16 像素离散圆周上检验是否存在连续 N 个同向更亮或更暗像素')}
<p data-block-id="ch11-4-lab1-lead">在下方建筑图实验中点击天空平坦区、直立柱边缘与屋檐拐角，调节阈值 $t$，实时核对 16 像素圆周上的最长连续亮弧/暗弧长度：</p>
${lab('fast-ring-lab','检查 FAST 圆周上的连续段','点击建筑的平坦区、直边和角点，调节阈值 t，核对 16 像素圆周上的最长连续亮/暗弧是否达到 9。')}

<h2 data-block-id="b-0212e3c87bac4a6a">2. 从 Moravec 到 Harris 角点：结构张量与特征值判据</h2>
<p data-block-id="b-7de1fe4de0b3497c">如果把开头“小窗口往任意方向挪动灰度都剧变”的直觉直接写成数学能量，Moravec（1980）最早尝试把局部窗口沿 8 个离散方向各平移 1 像素，取灰度平方差之和（SSD）的最小值衡量角点强度，但由于只测 8 个离散方向，对斜向边缘响应不具旋转各向同性。<strong>Harris 与 Stephens（1988）</strong>用微积分漂亮地补齐了这一短板：引入平滑圆形高斯权重窗 $w(x,y)$，并对任意微小连续位移 $(u,v)$ 作一阶泰勒展开 $I(x+u, y+v) \approx I(x,y) + I_x u + I_y v$，将窗口移动前后的加权灰度平方差之和 $E(u,v)$ 化简为一个简洁的<strong>二维二次型</strong>：</p>
${formula('b-0418c22453f54160',H`E(u,v) = \sum_{x,y} w(x,y)\bigl[I(x+u, y+v) - I(x,y)\bigr]^2 \approx \begin{bmatrix} u & v \end{bmatrix} M \begin{bmatrix} u \\ v \end{bmatrix},\qquad M = \sum_{x,y} w(x,y)\begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}`)}
<p data-block-id="b-b7583652b6fb4603">$2 \times 2$ 实对称半正定矩阵 $M$ 称为局部<strong>结构张量（Structure Tensor，或自相关矩阵）</strong>。初学者务必留意一个关键数学细节：<strong>外层的窗口加权求和 $\sum_{x,y} w(x,y)$ 绝对不能省！</strong>如果只看单个像素点，矩阵 $\begin{bmatrix}I_x^2 & I_x I_y\\ I_x I_y & I_y^2\end{bmatrix} = \nabla I\,\nabla I^T$ 的行列式恒为 $0$（秩至多为 $1$，永远有一个特征值等于 $0$）；只有把整个局部窗口内<strong>不同方向</strong>的边缘梯度加权汇总起来，当窗口同时跨过两条相互交汇的边缘时，$M$ 才会变成满秩矩阵！</p>
<p data-block-id="b-ch11-2-eigen-explain">记 $M$ 的两个非负特征值为 $\lambda_1 \ge \lambda_2 \ge 0$，它们直接刻画了误差碗状曲面 $E(u,v)$ 在变化最快和最慢两个正交主方向上的陡峭程度：</p>
<ul data-block-id="ch11-4-eigen-cases">
  <li><strong>$\lambda_1 \approx 0,\; \lambda_2 \approx 0$（平坦区域）</strong>：窗口内处处梯度微弱，$E(u,v)$ 朝任何方向都平坦如地面；</li>
  <li><strong>$\lambda_1 \gg \lambda_2 \approx 0$（直线边缘）</strong>：垂直跨过边缘时 $E$ 陡增（$\lambda_1$ 大），但顺着边缘滑动时 $E$ 几乎不变（$\lambda_2 \approx 0$，呈狭长山谷状）；</li>
  <li><strong>$\lambda_1$ 与 $\lambda_2$ 同时很大且量级相当（角点！）</strong>：两个正交主方向都陡峭抬升，窗口朝任意角度挪动都会引发显著误差跃升。</li>
</ul>
<p data-block-id="b-a8e41e7f115a47fd">为了免去逐像素开平方求特征值的计算开销，Harris 巧妙利用线性代数恒等式 $\det M = \lambda_1\lambda_2$ 与 $\operatorname{tr} M = \lambda_1 + \lambda_2$，直接定义<strong>角点响应函数 $R$</strong>：</p>
${formula('ch11-4-harris-r',H`R = \det M - k\,(\operatorname{tr} M)^2 = \lambda_1\lambda_2 - k(\lambda_1 + \lambda_2)^2,\qquad k \in [0.04,\, 0.06]`)}
<p data-block-id="ch11-4-harris-lead">当两特征值都大时 $\det M$ 占优，$R$ 呈现很大的正峰（<strong>$R \gg 0$ 判为角点</strong>）；当仅有一个特征值大时第二项占优，<strong>$R \lt 0$ 判为边缘</strong>；当两者都小时 $|R|$ 接近 $0$（<strong>平坦区</strong>）。从不变性角度看：① 矩阵特征值在坐标系旋转下严格不变，因此 <strong>Harris 角点天然具有旋转不变性</strong>；② 求偏导 $I_x, I_y$ 自动消去了常数亮度偏移 $I + b$，因此对<strong>加性光照偏移不变</strong>；③ <strong>但 Harris 不具备尺度不变性</strong>——当把图像大幅放大后，原本装在一个小窗口里的尖锐直角会被拉大成一段平缓圆弧或单侧直边，在原尺寸检测窗口眼里就退化成了普通边缘！在下方实验中点击建筑图不同部位读取 $(\lambda_1, \lambda_2)$，并可展开窗口平移误差曲面探究：</p>
`)+lab('harris-lab','建筑图像的 Harris 角点响应','调节统计窗口与响应阈值，点击图像读取局部结构张量特征值 (λ₁, λ₂)，并对照窗口平移灰度差探究。')+reading(H`
${codeExample('b-second-corners-core', {
  kind: 'library',
  title: 'FAST 与 Harris 角点检测的库函数调用与结构张量实现',
  matlab: {
    filename: 'fast_harris_demo.m',
    env: '需要 MATLAB Image Processing Toolbox 与 Computer Vision Toolbox。',
    key: H`ptsFAST   = detectFASTFeatures(I, 'MinContrast', 0.15);   % FAST-9 圆周连续弧检测
ptsHarris = detectHarrisFeatures(I, 'FilterSize', 5);     % Harris 结构张量角点检测
imshow(I); hold on; plot(ptsHarris.selectStrongest(80));  % 绘制响应最强的前 80 个角点`,
    full: H`clear; clc; close all;
I = im2double(imread('cameraman.tif'));

ptsFAST   = detectFASTFeatures(I, 'MinContrast', 0.15);
ptsHarris = detectHarrisFeatures(I, 'FilterSize', 5);

figure('Position', [100, 100, 820, 360]);
subplot(1, 2, 1); imshow(I); hold on;
plot(ptsFAST.selectStrongest(80));
title(sprintf('FAST 角点 (共检出 %d 个)', ptsFAST.Count));

subplot(1, 2, 2); imshow(I); hold on;
plot(ptsHarris.selectStrongest(80));
title(sprintf('Harris 角点 (共检出 %d 个)', ptsHarris.Count));`
  },
  python: {
    filename: 'fast_harris_demo.py',
    env: '依赖 numpy, scikit-image, matplotlib：pip install numpy scikit-image matplotlib',
    key: H`from skimage.feature import corner_fast, corner_harris, corner_peaks
pts_fast   = corner_peaks(corner_fast(I, n=9, threshold=0.15), min_distance=5)
pts_harris = corner_peaks(corner_harris(I, method='k', k=0.05, sigma=1.5), min_distance=5)`,
    full: H`import numpy as np
from skimage import data
from skimage.feature import corner_fast, corner_harris, corner_peaks
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = data.camera().astype(np.float64) / 255.0
resp_fast   = corner_fast(I, n=9, threshold=0.15)
resp_harris = corner_harris(I, method='k', k=0.05, sigma=1.5)

pts_fast   = corner_peaks(resp_fast, min_distance=6, num_peaks=80)
pts_harris = corner_peaks(resp_harris, min_distance=6, num_peaks=80)

fig, axes = plt.subplots(1, 2, figsize=(9.5, 4.4))
for ax, pts, ttl in zip(axes, [pts_fast, pts_harris], ['FAST-9 角点检测', 'Harris 角点检测 (k=0.05)']):
    ax.imshow(I, cmap='gray')
    ax.plot(pts[:, 1], pts[:, 0], '+', color='#ff7b47', markersize=7, mew=1.5)
    ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${disclosure('扩展阅读：除了点状角点，还能检测稳定的闭合斑块——最大稳定极值区域（MSER）',H`
<p data-block-id="b-c49250e24abe4431">车牌字符、招牌标志等对比度鲜明的闭合区域同样是极佳的跨视角锚点。Matas 等人提出的 <strong>MSER（Maximally Stable Extremal Regions）</strong>让二值化阈值 $T$ 从 $0$ 一级级扫到 $255$，持续跟踪每个连通暗区域（及反相亮区域）的面积 $A(T)$ 随阈值升高的相对扩张速度 $|A(T+\Delta) - A(T-\Delta)| / A(T)$：对于边界陡峭的稳定物体（如白底上的黑字），阈值在很宽一段区间内升高时面积几乎停滞不变（如 $100 \to 102 \to 105$，变化率仅约 $5\%$），直到漫过边界才突然并入大背景。挑选面积变化率取局部极小值的连通斑块输出，对大倾角透视仿射形变和单调光照变化均高度稳健（MATLAB 可直接调用 <code>detectMSERFeatures(I)</code>，OpenCV 可调用 <code>cv2.MSER_create()</code>）。</p>
`,'b-ch11-mser-disclosure')}
${reviewHeading('b-ch11-2-1-review')}
${quiz('harris-eigen-quiz',H`在 Harris 角点检测中，测得图像上 A、B、C 三个局部窗口的结构张量 $M$ 特征值分别为：A 点 $(\lambda_1, \lambda_2) = (5, 2)$，B 点 $(\lambda_1, \lambda_2) = (9200, 18)$，C 点 $(\lambda_1, \lambda_2) = (6800, 5400)$。取经验常数 $k = 0.05$，这三点分别对应什么图像结构？`,['A 为平坦区，B 为直线边缘（R < 0），C 为角点（R > 0）','A 为平坦区，B 为角点（R > 0），C 为直线边缘（R < 0）','A 为边缘，B 与 C 均为角点'],0,H`逐点核对：A 点两特征值均接近 $0$，属平坦背景；B 点 $\lambda_1 \gg \lambda_2$，代入 $R = 9200\times 18 - 0.05\times(9218)^2 \approx -4.08\times 10^6 \lt 0$，典型单向剧变的直线边缘；C 点两个正交方向特征值同时很大，$R = 6800\times 5400 - 0.05\times(12200)^2 = 3.672\times 10^7 - 0.744\times 10^7 \approx +2.93\times 10^7 \gg 0$，属于强角点。`)}
`));

cp('11-2','2','binary-descriptors','二值对比描述子：BRIEF 与 LBP','相对灰度大小比较 · BRIEF 点对位串与汉明距离 · ORB 质心方向 · LBP 环状微纹理编码',reading(H`
<p data-block-id="ch11-5-hook">11-2.1 节的检测器帮我们在左图找到了 200 个角点，在右图也找到了 200 个角点——接下来的问题是：<strong>左图第 17 号角点究竟对应右图里的哪一个角点？</strong>直接截取周围 $16\times 16$ 的原始灰度块去算差值平方和非常脆弱，云层飘过导致画面整体变暗或相机自动调整曝光曲线，所有像素的绝对灰度数值都会面目全非。</p>
<p data-block-id="b-ch11-2-binary-philosophy">有没有一种极简又抗曝光变化的编码思路？观察一个朴素的事实：哪怕整张照片被非线性提亮或压暗，局部邻域里<strong>“像素 A 比像素 B 更亮还是更暗”的相对大小顺序（$\lt$ 或 $\ge$）却几乎不会改变！</strong>如果我们完全抛弃具体的灰度数值，只把每次“比大小”的真假结果记作 <code>1</code> 或 <code>0</code>，就能拼出一串既轻巧又对单调光照变化天然免疫的二进制密码！在计算机视觉中，沿着这一思想诞生了两位原理高度相通的代表：用于关键点快速匹配的 <strong>BRIEF</strong>，以及用于局部微纹理刻画的 <strong>LBP</strong>。</p>
${cf('b-ch11-2-brief-lbp-fig','ch11-2-brief-vs-lbp','BRIEF 与 LBP 的底层共性对照：(a) BRIEF 在平滑邻域内对预设点对比较灰度大小（黄箭为 ORB 灰度质心主方向）；(b) LBP 将 3×3 周围 8 邻域与中心像素比较并顺时针编码；(c) 真实砖墙强非线性提亮前后的 LBP 纹理图保持高度一致')}

<h2 data-block-id="b-9f74ec1bfdc14a2a">1. BRIEF 描述子、汉明距离与 ORB 质心转向</h2>
<p data-block-id="b-a40f0fd6f914409c">Calonder 等人（2010）提出的 <strong>BRIEF（Binary Robust Independent Elementary Features）</strong>将“点对比较”发挥到了极致，计算只需三步：</p>
<ol data-block-id="b-ch11-2-brief-steps">
  <li><strong>邻域高斯平滑（必不可少的前置步骤）</strong>：因为单像素灰度比较对高频噪声极敏感，先在关键点周围（如 $31\times 31$ 窗口）做一次高斯平滑（$\sigma \approx 2$）以稳住局部亮度；</li>
  <li><strong>固定点对采样比较生成位串</strong>：按照预先按高斯分布随机生成并固定下来的一套模板，在窗口内挑出 $n$ 对采样位置 $(\mathbf{p}_i, \mathbf{q}_i)$（常用 $n = 128, 256$ 或 $512$），逐对做二值测试：
  ${formula('b-ch11-2-brief-eq',H`\tau(\mathbf{p}_i, \mathbf{q}_i) = \begin{cases} 1, & I(\mathbf{p}_i) \lt I(\mathbf{q}_i) \\ 0, & I(\mathbf{p}_i) \ge I(\mathbf{q}_i) \end{cases},\qquad f_n = \sum_{i=1}^{n} 2^{i-1}\tau(\mathbf{p}_i, \mathbf{q}_i)`)}
  $256$ 对点只占短短 $32$ 个字节（不到 128 维浮点 SIFT 内存的十六分之一）！</li>
  <li><strong>异或汉明距离极速比对与 ORB 旋转补偿</strong>：比较两串等长二进制位串有多相似，根本无需浮点乘加，只需做一次<strong>按位异或（<code>XOR</code>）再统计结果中 <code>1</code> 的个数</strong>——即<strong>汉明距离（Hamming Distance）</strong>（例如 <code>10110010</code> 与 <code>10100011</code> 仅有第 4、第 8 位不同，汉明距离为 $2$，现代 CPU 一条 <code>POPCNT</code> 硬件指令即可算完，比欧氏距离快一个数量级以上）。<br>
  <strong>注意原始 BRIEF 的软肋与改进</strong>：由于采样点对 $(\mathbf{p}_i, \mathbf{q}_i)$ 的坐标偏移是写死的，相机平面旋转超过十几度后点对就会转错位置！著名的 <strong>ORB（Oriented FAST and Rotated BRIEF，Rublee 等 2011）</strong>恰好借用了我们在 <a href="#region-features">11-1.3 节</a>刚学过的<strong>灰度质心</strong>：在关键点圆形邻域内算出灰度加权质心 $\mathbf{C} = (m_{10}/m_{00},\, m_{01}/m_{00})$，将关键点中心指向灰度质心的角度 $\theta = \operatorname{atan2}(m_{01}, m_{10})$ 定为主方向（上图 a 黄色箭头），先把采样点对模板旋转 $\theta$ 角再做灰度比较，几乎零额外成本就为 BRIEF 补上了旋转不变性！</li>
</ol>
<p data-block-id="b-second-descriptor-example">先在下方建筑双图实验中点击左图角点，对比右图真实平移对应点与旁边另一扇重复窗户的 8 位简化 BRIEF 位串及汉明距离：</p>
${lab('descriptor-compare-lab','同源双图的描述与对应','在左图选择参考位置，对比右图真实平移对应与邻近重复窗户候选点的八位二值描述、汉明距离及位置误差。')}

<h2 data-block-id="b-ch11-2-lbp-h2">2. LBP（局部二值模式）：以中心像素为基准的环状微纹理编码</h2>
<p data-block-id="b-ch11-2-lbp-p1">再看上图 (b) 的 <strong>LBP（Local Binary Pattern，Ojala 等 1996）</strong>，你会发现它与 BRIEF 简直是“同门师兄弟”：BRIEF 是挑随机点对互相比大小，而原始 LBP 则是在 $3\times 3$ 小窗口内，<strong>统一拿周围一圈 8 个邻居 $g_p$（$p=0,\dots,7$）去和正中心像素 $g_c$ 比大小</strong>——大于等于中心记 <code>1</code>、小于中心记 <code>0</code>，按顺时针（或逆时针）位权拼成一个 $8$ 位无符号整数（$0\sim 255$）：</p>
${formula('b-ch11-2-lbp-eq',H`\mathrm{LBP}_{P,R}(x_c, y_c) = \sum_{p=0}^{P-1} s(g_p - g_c)\,2^p,\qquad s(u) = \begin{cases} 1, & u \ge 0 \\ 0, & u \lt 0 \end{cases}`)}
<p data-block-id="b-ch11-2-lbp-props">在实际应用中，围绕 LBP 有三点必须准确把握的原理细节：</p>
<ul data-block-id="b-ch11-2-lbp-list">
  <li><strong>圆形邻域扩展与旋转不变移位</strong>：将方形 $3\times 3$ 推广为半径为 $R$ 的圆周上均匀采样 $P$ 个点（记作 $\mathrm{LBP}_{P,R}$，未落在整数网格上的采样点用第 2 章的<strong>双线性插值</strong>求灰度），即可适应不同粗细尺度的纹理；若图像发生旋转，圆周上的二进制位串只是发生了循环移位——<strong>枚举全部 $P$ 种循环移位并取十进制数值最小者</strong>作为编码值（与 <a href="#chain-codes">11-1.1 节</a>链码取最小循环移位求形状数如出一辙！），即得<strong>旋转不变 LBP</strong>。</li>
  <li><strong>为什么不能直接拿单个像素的 LBP 整数做欧氏距离比较？</strong>LBP 算出的整数（如 <code>120</code> 或 <code>15</code>）本质上是局部微结构（亮斑、暗坑、平直边、拐角）的<strong>类别编号（Categorical Code）</strong>而非连续数值大小——编码 <code>128</code>（<code>10000000</code>）与编码 <code>1</code>（<code>00000001</code>）只差相邻一位旋转，数值却差了 127！因此工程中通常在关键点邻域或分块网格内<strong>统计各类 LBP 模式出现的频数直方图</strong>（常结合至多含两次 <code>0↔1</code> 跳变的“等价模式 Uniform LBP”将 256 维压缩至 59 维）作为特征向量。</li>
  <li><strong>对单调光照变换的稳定性辨析</strong>：对于任意<strong>严格单调递增</strong>的连续灰度映射 $T(r)$（如线性对比度拉伸、任意 $\gamma \gt 0$ 的浮点幂律变换），由于 $r_1 \ge r_2 \Leftrightarrow T(r_1) \ge T(r_2)$，LBP 编码 $100\%$ 严格不变！不过若经过离散 <code>uint8</code> 取整或离散直方图均衡化，原本相差 $1$ 级的像素（如 $g_p = 89 \lt g_c = 90$，原记 <code>0</code>）可能被合并进同一个输出灰度级（变为 $g'_p = g'_c = 152$，因 $u \ge 0$ 含等号而翻转为 <code>1</code>），仅在极少数被量化合并的临界点产生微小扰动，整体纹理分布依然极度稳健。</li>
</ul>
<p data-block-id="b-ch11-2-lbp-lab-lead">在下方交互实验中拖动幂律指数 $\gamma$ 大幅改变画面明暗，并点击建筑不同位置，实时观察中心像素灰度剧变时 $3\times 3$ LBP 编码与 8 对点 BRIEF 位串的稳定性：</p>
`)+lab('lbp-brief-lab','单调光照变化下的 LBP 与 BRIEF 二值编码实验','拖动 γ 在 0.45（强提亮）至 2.20（强压暗）之间变化，点击建筑任意位置对比调光前后的 3×3 邻域 LBP 位串、旋转不变最小码与 8 对点 BRIEF 汉明距离。')+reading(H`
${codeExample('b-ch11-2-lbp-orb-code', {
  kind: 'library',
  title: '提取 ORB（转向 BRIEF）关键点描述子与 LBP 纹理特征直方图',
  matlab: {
    filename: 'orb_and_lbp_demo.m',
    env: '需要 MATLAB Image Processing Toolbox 与 Computer Vision Toolbox。',
    key: H`% 1. ORB：多尺度 FAST 检测 + 灰度质心主方向旋转 BRIEF 二值位串
pts = detectORBFeatures(I);
[orbFeatures, validPts] = extractFeatures(I, pts);   % binaryFeatures 对象（汉明距离匹配）
% 2. LBP：提取等价旋转不变局部二值模式直方图特征
lbpHist = extractLBPFeatures(I, 'NumNeighbors', 8, 'Radius', 1, 'Upright', false);`,
    full: H`clear; clc; close all;
I = imread('cameraman.tif');

% 1. 提取 ORB 二值关键点描述子并验证非线性提亮前后的汉明距离
I_bright = uint8(255 * (double(I) / 255).^0.5);
pts = detectORBFeatures(I);
[f1, vpts] = extractFeatures(I, pts);
[f2, ~]    = extractFeatures(I_bright, vpts);
pairs = matchFeatures(f1, f2, 'MatchThreshold', 30);
fprintf('ORB 关键点总数: %d, γ=0.5 强提亮后原位成功匹配数: %d\\n', vpts.Count, size(pairs,1));

% 2. 提取整图/分块 LBP 直方图特征
lbp1 = extractLBPFeatures(I, 'CellSize', [64 64]);
lbp2 = extractLBPFeatures(I_bright, 'CellSize', [64 64]);
fprintf('分块 LBP 直方图余弦相似度: %.4f\\n', dot(lbp1, lbp2) / (norm(lbp1)*norm(lbp2)));`
  },
  python: {
    filename: 'orb_and_lbp_demo.py',
    env: '依赖 numpy, scikit-image, matplotlib：pip install numpy scikit-image matplotlib',
    key: H`from skimage.feature import ORB, local_binary_pattern
orb = ORB(n_keypoints=120); orb.detect_and_extract(I)
binary_desc = orb.descriptors                                       # (N, 256) 布尔二值描述矩阵
lbp_map = local_binary_pattern(I_uint8, P=8, R=1, method='ror')     # 'ror' 为旋转不变最小码`,
    full: H`import numpy as np
from skimage import data
from skimage.feature import ORB, local_binary_pattern
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = data.camera()
I_bright = np.round(255.0 * ((I.astype(float) / 255.0) ** 0.5)).astype(np.uint8)

# 1. 提取 ORB (Oriented FAST + Steered BRIEF) 256 位二值描述子
orb = ORB(n_keypoints=100)
orb.detect_and_extract(I)
print('检出 ORB 关键点数:', len(orb.keypoints), '描述子形状:', orb.descriptors.shape)

# 2. 提取默认 LBP 与旋转不变 'uniform' LBP 直方图
lbp_orig   = local_binary_pattern(I, P=8, R=1, method='uniform')
lbp_bright = local_binary_pattern(I_bright, P=8, R=1, method='uniform')
h1, _ = np.histogram(lbp_orig.ravel(), bins=np.arange(0, 11), density=True)
h2, _ = np.histogram(lbp_bright.ravel(), bins=np.arange(0, 11), density=True)
cos_sim = np.dot(h1, h2) / (np.linalg.norm(h1) * np.linalg.norm(h2))
print(f'γ=0.5 提亮前后 Uniform LBP 直方图余弦相似度: {cos_sim:.4f}')

fig, axes = plt.subplots(1, 3, figsize=(10, 3.4))
axes[0].imshow(I, cmap='gray'); axes[0].plot(orb.keypoints[:,1], orb.keypoints[:,0], 'r.', ms=4)
axes[0].set_title('原图与 ORB 关键点'); axes[0].axis('off')
axes[1].imshow(local_binary_pattern(I, 8, 1, 'default'), cmap='gray')
axes[1].set_title('8 位标准 LBP 纹理编码图'); axes[1].axis('off')
axes[2].bar(np.arange(10) - 0.18, h1, width=0.35, label='原图')
axes[2].bar(np.arange(10) + 0.18, h2, width=0.35, label='γ=0.5 提亮')
axes[2].set_title(f'Uniform LBP 直方图 (相似度 {cos_sim:.3f})'); axes[2].legend()
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-2-2-review')}
${quiz('brief-lbp-quiz',H`已知两个关键点的 8 位简化 BRIEF 二值描述子分别为 <code>A = 10110100</code> 与 <code>B = 11100101</code>；另有一像素的 8 位环形 LBP 编码为 <code>10000110</code>（十进制 $134$）。它们的 BRIEF 汉明距离以及该像素的旋转不变最小 LBP 值分别是多少？`,['汉明距离为 3；旋转不变最小 LBP 为 13（二进制 00001101）','汉明距离为 2；旋转不变最小 LBP 为 7（二进制 00000111）','汉明距离为 3；旋转不变最小 LBP 为 25（二进制 00011001）'],0,H`逐位异或 <code>10110100 XOR 11100101 = 01010001</code>，共有第 2、第 4、第 8 位共 <strong>3 位不同</strong>，故汉明距离为 $3$；对环形串 <code>10000110</code> 注意到首尾相连有连续四个 <code>0</code>，将四个 <code>0</code> 移到最高位得到最小循环移位 <code>00001101</code>，换算十进制为 $8 + 4 + 1 = \mathbf{13}$。`)}
`));

cp('11-2','3','sift-features','多尺度旋转不变特征：SIFT 与 SURF*','高斯与 DoG 尺度金字塔 · 26 邻域三维极值 · 梯度主方向对齐 · 128 维 SIFT 与方框核加速 SURF*',reading(H`
<p data-block-id="b-ch11-2-sift-hook">前面介绍的固定窗口 FAST / Harris 角点一旦遇到<strong>相机大幅拉近或拉远（尺度缩放）</strong>就会漏检错位；而单点对比较的原始 BRIEF 面对视角倾斜和局部形变时容错率也有限。David Lowe（1999, 2004）提出的 <strong>SIFT（尺度不变特征变换，Scale-Invariant Feature Transform）</strong>之所以成为传统计算机视觉影响最深远的里程碑算法，正是因为它用一套严丝合缝的四步设计，同时攻克了<strong>尺度缩放、任意旋转、亮度对比度变化以及轻微三维视角畸变</strong>。</p>
${cf('b-ch11-2-sift-fig','ch11-2-sift-pipeline','SIFT 特征检测与描述四步核心流水线：(a) 高斯差分 DoG 尺度空间 26 邻域极值；(b) 建筑实拍图检出的多尺度定向特征圆；(c) 36 柱邻域梯度直方图锁定主方向；(d) 旋转对齐后 4×4×8 = 128 维归一化描述向量')}

<h2 data-block-id="b-ch11-2-sift-s1">1. 第一步：构建高斯差分（DoG）金字塔，在 26 个三维邻居中找尺度极值</h2>
<p data-block-id="b-ch11-2-sift-s1-p1">既然事先不知道目标在照片里被拍得有多大，最稳妥的办法就是<strong>把图像在所有可能的大小和模糊尺度上统统审视一遍</strong>，这套多模糊度图像族就叫做<strong>尺度空间（Scale Space）</strong>：</p>
<ul>
  <li data-block-id="b-ch11-2-sift-octave"><strong>多组（Octave）与多层（Scale）高斯金字塔</strong>：在同一分辨率组（Octave）内，用递增的标准差 $\sigma, k\sigma, k^2\sigma, \dots$（步进倍数 $k = 2^{1/S}$）对图像连续做高斯模糊；完成一组后，将尺度翻倍（$2\sigma$）的那层图像<strong>隔点降采样长宽减半</strong>作为下一组的底座，如此叠出金字塔。</li>
  <li data-block-id="b-ch11-2-sift-dog"><strong>相邻高斯图相减得 DoG（高效近似尺度归一化拉普拉斯）</strong>：回忆 <a href="#sharpening">3-2.5 节</a>提到的性质，同组相邻两层高斯模糊图直接相减得到的<strong>高斯差分（Difference of Gaussians, DoG）</strong>：
  ${formula('b-ch11-2-dog-eq',H`D(x, y, \sigma) = \bigl[G(x, y, k\sigma) - G(x, y, \sigma)\bigr] * I(x, y) \approx (k - 1)\,\sigma^2 \nabla^2 G * I`)}
  天然近似于带尺度因子 $\sigma^2$ 归一化的拉普拉斯斑点响应（Lindeberg 证明乘上 $\sigma^2$ 后不同尺度的响应幅值才可公平比大小，否则尺度越大导数天然越衰减），而且只需一次图像减法，计算开销几乎白送！</li>
  <li data-block-id="b-ch11-2-sift-26nb"><strong>三维 26 邻域极值搜索与层数公式</strong>：如上图 (a) 所示，把每个中间层像素 ★ 同时与<strong>同尺度层的 $8$ 个空间邻居</strong>以及<strong>上、下相邻两个 DoG 尺度层对应的 $9 \times 2 = 18$ 个跨尺度邻居</strong>（合计 <strong>$8 + 18 = 26$ 个时空邻居</strong>）比大小。只有严格大于全部 26 个邻居或严格小于全部 26 个邻居的点，才被选为候选关键点——这不仅定出了它的二维位置 $(x^*, y^*)$，还同时定出了最匹配该斑点大小的<strong>特征尺度 $\sigma^*$</strong>（赋予尺度不变性的根基）！<br>
  <strong>必考层数关系</strong>：由于每组最顶层和最底层的 DoG 图缺少单侧跨尺度邻居、无法做 26 邻域比较，若希望每组能完整覆盖 $S$ 个有效极值尺度层（Lowe 默认取 $S = 3$），则每组必须生成 <strong>$S + 2$ 层 DoG 图像</strong>，进而需要每组预先模糊出 <strong>$S + 3$ 层高斯图像</strong>（$S=3$ 时即 $6$ 层高斯图 $\to 5$ 层 DoG 图 $\to$ 中间 $3$ 层检极值）。</li>
</ul>

<h2 data-block-id="b-ch11-2-sift-s2">2. 第二步：关键点亚像素精化、低对比度剔除与去边缘响应</h2>
<p data-block-id="b-ch11-2-sift-s2-p1">离散网格找出的初选极值点里混着两类“伪地标”：① 平坦噪点产生的<strong>极弱对比度响应</strong>——通过三维二次泰勒展开插值出亚像素极值后，直接剔除 $|D(\hat{\mathbf{x}})| \lt 0.03$（归一化灰度下）的微弱点；② <strong>直线边缘上的不稳定极值点</strong>——DoG 对笔直边缘同样有较强响应，但顺着直边方向主曲率极平缓，受一丁点噪声干扰极值点就会沿边缘乱滑！SIFT 在关键点处构造 $2\times 2$ Hessian 二阶导数矩阵 $H = \begin{bmatrix}D_{xx} & D_{xy}\\ D_{xy} & D_{yy}\end{bmatrix}$，仿照 Harris 思想利用迹与行列式免求特征值：设两主曲率之比门限为 $r$（默认 $r = 10$），仅保留满足 $\dfrac{(\operatorname{tr} H)^2}{\det H} \lt \dfrac{(r+1)^2}{r}$ 的真斑点/角点，利落地把狭长边缘点拒之门外。</p>

<h2 data-block-id="b-ch11-2-sift-s3">3. 第三步：36 柱邻域梯度直方图定主方向（赋予旋转不变性）</h2>
<p data-block-id="b-ch11-2-sift-s3-p1">确定了关键点的位置 $(x^*, y^*)$ 和特征尺度 $\sigma^*$ 后，在对应尺度的高斯平滑图上，以 $\sigma^*$ 成正比的圆形半径采集邻域像素的梯度幅值与方向角，按每 $10^\circ$ 一柱统计覆盖 $0^\circ \sim 360^\circ$ 的 <strong>36 柱高斯加权梯度方向直方图</strong>（上图 c）：</p>
<ul>
  <li data-block-id="b-ch11-2-sift-ori1">直方图的<strong>最高峰方向</strong>即定为该关键点的<strong>主方向 $\theta^*$</strong>（若还存在高度达到主峰 $80\%$ 以上的次高峰，则在同一位置额外复制一个指向该辅方向的关键点，增强多边缘交汇角点的匹配稳健性）；</li>
  <li data-block-id="b-ch11-2-sift-ori2">在下一步提取描述子前，<strong>先把局部采样坐标轴整体旋转到与主方向 $\theta^*$ 对齐</strong>——无论相机在平面内转了 $30^\circ$ 还是 $180^\circ$，相对于主方向 $\theta^*$ 的局部纹理方位永远保持一致！</li>
</ul>

<h2 data-block-id="b-ch11-2-sift-s4">4. 第四步：$4 \times 4 \times 8 = 128$ 维梯度描述子与光照归一化</h2>
<p data-block-id="b-ch11-2-sift-s4-p1">最后，在按特征尺度 $\sigma^*$ 缩放、并按主方向 $\theta^*$ 旋转对齐后的关键点邻域窗口内，将其划分为 <strong>$4 \times 4 = 16$ 个子区域</strong>（上图 d）；在每个子区域内统计 <strong>$8$ 个相对方向（每 $45^\circ$ 一柱）</strong>的梯度幅值直方图（采用三线性插值避免边界突变），将 16 个子块的 8 维直方图按顺序拼接，便得到了大名鼎鼎的 <strong>$4 \times 4 \times 8 = 128$ 维 SIFT 特征向量 $\mathbf{f}$</strong>！</p>
<p data-block-id="b-ch11-2-sift-norm">出厂前的最后一道点睛工序是<strong>两步光照归一化</strong>：① 先将 128 维向量除以自身模长做 <strong>$L_2$ 单位长度归一化</strong> $\hat{\mathbf{f}} = \mathbf{f} / \|\mathbf{f}\|_2$（既然梯度消去了加性常数偏移 $I + b$，单位归一化又消去了乘性对比度缩放 $a\cdot I$，至此对任意线性光照变化 $aI + b$ 完全不变！）；② 将 $\hat{\mathbf{f}}$ 中所有超过 $0.2$ 的过大分量截断封顶为 $0.2$，再重新做一次单位长度归一化——有效防止局部金属反光或阴影非线性饱和单方面绑架整个向量。</p>

${codeExample('b-ch11-2-sift-code', {
  kind: 'library',
  title: '提取 SIFT 多尺度定向关键点与 128 维特征描述子',
  matlab: {
    filename: 'sift_extract_demo.m',
    env: '需要 MATLAB R2021b 及以上 Computer Vision Toolbox（提供内置 detectSIFTFeatures）。',
    key: H`pts = detectSIFTFeatures(I, 'ContrastThreshold', 0.015, 'EdgeThreshold', 10);
[features, validPts] = extractFeatures(I, pts);   % features 为 N×128 single 浮点矩阵
imshow(I); hold on; plot(validPts.selectStrongest(50), 'showOrientation', true);`,
    full: H`clear; clc; close all;
I = imread('cameraman.tif');

% 检测 SIFT 关键点（默认每组 Octave 含 NumLayersInOctave = 3 个有效极值层）
pts = detectSIFTFeatures(I, 'NumLayersInOctave', 3, ...
                         'ContrastThreshold', 0.015, 'EdgeThreshold', 10);
[features, validPts] = extractFeatures(I, pts);

fprintf('检出 SIFT 关键点数: %d, 描述子矩阵尺寸: %d × %d\\n', ...
        validPts.Count, size(features, 1), size(features, 2));

figure; imshow(I); hold on;
% 绘制最强的前 40 个关键点，圆圈大小代表特征尺度 Scale，半径线代表主方向 Orientation
plot(validPts.selectStrongest(40), 'showOrientation', true);
title('SIFT 多尺度关键点（圆圈=特征尺度，线段=主方向）');`
  },
  python: {
    filename: 'sift_extract_demo.py',
    env: '依赖 numpy, scikit-image（或 opencv-python）, matplotlib：pip install numpy scikit-image matplotlib',
    key: H`from skimage.feature import SIFT
sift = SIFT(n_scales=3, c_dog=0.015, c_edge=10)
sift.detect_and_extract(I)
kps, scales, oris, desc128 = sift.keypoints, sift.scales, sift.orientations, sift.descriptors`,
    full: H`import numpy as np
from skimage import data
from skimage.feature import SIFT
import matplotlib.pyplot as plt
from matplotlib.patches import Circle

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = data.camera()
sift = SIFT(n_scales=3, c_dog=0.015, c_edge=10)
sift.detect_and_extract(I)

print(f'检出 SIFT 关键点数: {len(sift.keypoints)}, 描述子矩阵形状: {sift.descriptors.shape}')

# 按尺度挑选前 45 个代表性关键点绘制特征圆与主方向
order = np.argsort(-sift.scales)
fig, ax = plt.subplots(figsize=(6.2, 6.2))
ax.imshow(I, cmap='gray')
drawn = 0
for idx in order:
    y, x = sift.keypoints[idx]
    sc, th = sift.scales[idx], sift.orientations[idx]
    if 2.0 <= sc <= 18.0:
        r = sc * 1.4
        ax.add_patch(Circle((x, y), r, fill=False, ec='#2ec4b6', lw=1.5))
        ax.plot([x, x + r * np.cos(th)], [y, y + r * np.sin(th)], '-', color='#ff7b47', lw=1.5)
        drawn += 1
        if drawn >= 45:
            break
ax.set_title('scikit-image SIFT 多尺度特征圆与主方向'); ax.axis('off')
plt.tight_layout(); plt.show()`,
    note: '若使用 OpenCV，等价写法为 sift = cv2.SIFT_create(); kps, desc128 = sift.detectAndCompute(I, None)。'
  }
})}

<h2 data-block-id="b-ch11-2-surf-h2">5. 加速稳健特征（SURF）：用多尺度方框核替代高斯金字塔 *</h2>
<p data-block-id="b-ch11-2-surf-p1">SIFT 稳健精准，但要在多组分辨率上一层接一层做浮点高斯卷积求 DoG、再逐像素计算梯度三角函数，实时视频处理时负担不轻。两年后 Herbert Bay 等人（ECCV 2006）提出的 <strong>SURF（Speeded-Up Robust Features，加速稳健特征）</strong>保留了 SIFT“多尺度极值 + 主方向对齐 + $4\times 4$ 子区域描述”的整体骨架，却将底层算子全部换成了<strong>分块常数矩形框（Box Filters）</strong>，把整体速度一举提升了 $3 \sim 5$ 倍：</p>
${cf('b-ch11-2-surf-fig','ch11-2-surf-box-kernels','SURF 加速设计三要素：(a) 用仅含 +1/−2/−1 的分块方框核近似高斯二阶偏导；(b) 原图不动，直接放大方框核构建多尺度空间；(c) Hessian 斑点极值及拉普拉斯正负极性区分')}
<ul data-block-id="b-ch11-2-surf-list">
  <li><strong>方框核近似 Hessian 行列式 + 直接放大滤波核构建尺度空间</strong>：观察上图 (a) 左侧的高斯二阶偏导核 $L_{yy}, L_{xy}$，本质上就是几块正负交替的平滑波瓣；SURF 大胆将它们裁剪简化为由 $2 \sim 4$ 个纯色矩形块拼成的方框核 $D_{xx}, D_{yy}, D_{xy}$，用近似 Hessian 行列式 $\det(\mathcal{H}_{\mathrm{approx}}) = D_{xx}D_{yy} - (0.9\,D_{xy})^2$ 的 26 邻域极值定位斑点。更关键的是（上图 b），SURF <strong>无需对图像逐层模糊和降采样</strong>，而是保持原图不动，直接并行使用 $9\times 9,\; 15\times 15,\; 21\times 21,\; 27\times 27,\; \dots,\; 99\times 99$ 等一系列越来越大的方框核直接扫描多尺度响应！</li>
  <li><strong>Haar 矩形小波描述（64 维）与拉普拉斯符号快速预筛</strong>：提取描述子时同样不再算逐像素导数，改用第 7.3 节熟悉的水平、垂直 <strong>Haar 正负相邻矩形求差</strong>得到响应 $d_x, d_y$；在旋转对齐后的 $4\times 4$ 子块内，每块仅汇总 $\bigl(\sum d_x,\; \sum d_y,\; \sum |d_x|,\; \sum |d_y|\bigr)$ 四个统计量，合成精炼的 <strong>$4\times 4\times 4 = 64$ 维</strong>向量（维数减半，后续特征匹配耗时也随之减半！）。此外，计算 Hessian 时顺手可得拉普拉斯迹 $D_{xx} + D_{yy}$ 的正负号（上图 c：区分“暗底亮斑”与“亮底暗斑”），匹配时极性相反的点对无需算 64 维距离即可直接跳过（在 MATLAB 中可直接调用内置 <code>detectSURFFeatures(I)</code> 提取）。</li>
</ul>
${disclosure('使用积分图加速计算海量盒式滤波',H`
<p data-block-id="b-ch11-ii-p1">读完上面的 SURF 原理自然会产生一个核心疑问：对于单一<strong>固定尺寸</strong>的小盒式核，拆成行列一维可分离滤波就够快了；但 <strong>SURF 多尺度方框核</strong>要在同一张图上同时计算从 $9\times 9$ 直到 $99\times 99$ 十几档尺寸迥异的大矩形块（类似的还有著名的 <strong>Viola–Jones 实时人脸检测器</strong>，在一个 $24\times 24$ 滑窗内需评估十多万种不同宽高比例的 Haar“白框和减黑框和”特征），常规卷积哪怕可分离，核越大依然越慢——<strong>为什么 SURF 把方框核放大十倍，计算耗时却丝毫不增加？</strong>秘诀就在于<strong>积分图（Integral Image，又称求和面积表 Summed-Area Table）</strong>：只需在开头扫一遍图像做一次预计算，此后<strong>无论查询的矩形是 $3\times 3$ 还是 $300\times 300$，永远只需查表 4 个角点、做 3 次加减法（严格的 $O(1)$ 常数时间，耗时与窗口面积彻底脱钩）</strong>！</p>
<p data-block-id="b-ch11-ii-p2">构造与查询均基于一目了然的二维几何容斥原理（对照下图 a、b、c）：预计算时令积分图每个位置 $I_\Sigma(x,y)=\sum_{x'\le x,\,y'\le y} f(x',y')$ 存放从左上角原点到 $(x,y)$ 的前缀矩形总和（一行递推式 $I_\Sigma(x,y)=f(x,y)+I_\Sigma(x-1,y)+I_\Sigma(x,y-1)-I_\Sigma(x-1,y-1)$ 即可单遍填完；MATLAB 内置 <code>integralImage(I)</code>，Python 仅需 <code>I.cumsum(0).cumsum(1)</code>）。此后求任意目标矩形区域（右下角为 $D$）的像素和，直接用大前缀块减去上侧与左侧多余块、再补回多减了两遍的左上角重叠块 $A$：</p>
${formula('b-ch11-2-ii-eq',H`S_{\text{矩形}} = I_\Sigma(D) - I_\Sigma(B) - I_\Sigma(C) + I_\Sigma(A)`)}
${cf('b-ch11-ii-fig','ch11-integral-image','5×5 像素矩阵的积分图预计算算例、四顶点容斥 O(1) 矩形求和公式及多尺度 Haar / SURF 方框特征加速原理')}
`,'b-ch11-integral-image-disclosure')}

${table('b-ch11-2-summary-tbl', ['算法名称', '角色定位', '尺度不变性', '旋转不变性', '描述子维度与类型', '典型适用场景'], [
  ['<strong>FAST</strong>', '仅关键点检测', '无（需外加图像金字塔）', '有（圆周测试）', '—', 'SLAM / AR 高帧率实时角点提取'],
  ['<strong>Harris</strong>', '仅关键点检测', '无（固定窗口尺度）', '有（特征值旋转不变）', '—', '精密相机标定、小尺度变化图像跟踪'],
  ['<strong>BRIEF / ORB</strong>', '二值局部描述（ORB 含多尺度 FAST）', '原始 BRIEF 无；ORB 借金字塔具备', '原始 BRIEF 无；ORB 借灰度质心具备', '128 / 256 位二进制串（汉明距离）', '移动端、无人机等算力受限实时匹配'],
  ['<strong>LBP</strong>', '微纹理二值编码', '借多半径 $(P,R)$ 扩展', '循环最小移位版具备', '8 位模式码 $\to$ 区域统计直方图', '表面材质缺陷、人脸微纹理与医学组织分类'],
  ['<strong>SIFT</strong>', '检测 + 描述一体化', '<strong>强</strong>（DoG 连续尺度空间极值）', '<strong>强</strong>（36 柱主方向对齐）', '128 维 <code>float</code> 向量（欧氏距离）', '大幅缩放/旋转航拍拼接、三维重建黄金基线'],
  ['<strong>SURF *</strong>', '检测 + 描述一体化（积分图加速）', '<strong>强</strong>（积分图并行放大方框核）', '<strong>强</strong>（Haar 响应扇区主方向）', '64 维 <code>float</code> 向量 + 极性符号', '兼顾尺度旋转鲁棒性与较高帧率的工程匹配']
])}
${reviewHeading('b-ch11-2-3-review')}
${quiz('sift-layers-quiz',H`在 SIFT 算法构建高斯金字塔时，如果希望每一组（Octave）能够完整检测 $S = 4$ 个有效尺度层的三维（$26$ 邻域）DoG 极值，那么每一组内部至少需要生成多少层 DoG 图像和多少层高斯模糊图像？`,['6 层 DoG 图像，7 层高斯模糊图像','4 层 DoG 图像，5 层高斯模糊图像','5 层 DoG 图像，6 层高斯模糊图像'],0,H`每个被检测的 DoG 中间层都必须同时拥有上一层和下一层 DoG 作为跨尺度比较邻居，因此首、尾两层 DoG 无法检极值，$S = 4$ 个有效极值层需要 $S + 2 = \mathbf{6}$ 层 DoG 图像；而每层 DoG 由相邻两层高斯图相减得到，故需要 $S + 3 = \mathbf{7}$ 层高斯模糊图像。`)}
${exercise('ch11-2-invariance-compare', {
  badge: '原理综合题',
  title: 'SIFT 是如何逐一实现尺度、旋转与线性光照不变性的？',
  prompt: H`<p>在航拍无人机测绘中，先后在 $100\text{ m}$ 高度朝北飞行和在 $200\text{ m}$ 高度朝东飞行（且太阳光照变强，画面整体灰度近似变为 $I'(x,y) = a\,I(x,y) + b$，$a \gt 1, b \gt 0$）对同一地面十字路口各拍了一张照片。请简明指出 SIFT 流水线中分别是哪三个具体环节抵消了<strong>高度翻倍（尺度变化）</strong>、<strong>航向转过 $90^\circ$（平面旋转）</strong>与<strong>线性光照变化 $aI + b$</strong> 的影响？</p>`,
  hint: H`分别从“检测半径随 $\sigma^*$ 自适应缩放”“36 柱梯度直方图主方向旋转坐标轴”以及“梯度差分消 $b$ + 128 维向量 $L_2$ 单位归一化消 $a$”三条链路作答。`,
  answer: H`<ol>
    <li><strong>抵消高度翻倍引起的尺度缩放（尺度不变性）</strong>：同一地面路口在 $100\text{ m}$ 与 $200\text{ m}$ 照片中尺寸相差一倍，但它们会在 DoG 尺度空间金字塔相差一个 Octave 的对应特征尺度 $\sigma_1^*$ 与 $\sigma_2^* \approx \frac{1}{2}\sigma_1^*$ 处各自取得 26 邻域三维极值；随后提取描述子时采样窗口半径按各自的特征尺度 $\sigma^*$ 等比例缩放，圈住的地面物理范围完全一致。</li>
    <li><strong>抵消航向转过 $90^\circ$（旋转不变性）</strong>：在特征尺度邻域内统计 36 柱梯度方向直方图确定主方向 $\theta^*$，航向旋转 $90^\circ$ 会使检出的主方向 $\theta^*$ 同步旋转 $90^\circ$；由于划分 $4\times 4$ 描述子网格前已将局部坐标轴旋转到与 $\theta^*$ 对齐，相对梯度方向保持不变。</li>
    <li><strong>抵消线性光照变化 $I' = aI + b$（光照鲁棒性）</strong>：首先求空间梯度 $I'_x = a I_x,\, I'_y = a I_y$ 时，加性亮度偏移常数 $+b$ 直接求导归零，梯度方向角 $\operatorname{atan2}(aI_y, aI_x)$ 不变；其次所有梯度幅值虽同乘了正系数 $a$，但在最后对 128 维描述子做 <strong>$L_2$ 单位长度归一化</strong> $\mathbf{f}/\|\mathbf{f}\|_2$ 时，公共因子 $a$ 在分子分母中彻底约去（再配合 $0.2$ 截断重归一化进一步抑制局部高光非线性饱和）。</li>
  </ol>`
})}
`));
