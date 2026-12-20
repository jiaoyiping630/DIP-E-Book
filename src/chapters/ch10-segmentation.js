/* 第 10 章：图像分割 */
'use strict';

cp('10','0','ch10-intro','图像分割导读','从像素阵列到目标区域 · 灰度不连续边缘与灰度相似区域两条路线',reading(H`
<p data-block-id="b-ch10-intro-lead">回顾第 2 章到第 9 章，无论是空间滤波、频域复原还是灰度顶帽校正，算法的输入是一幅图像，输出依然是一幅图像（属于低层图像处理）；从第 10 章<strong>图像分割（Image Segmentation）</strong>开始，我们正式跨入“把像素变成对象”的中层视觉阶段——将整幅图像区域 $R$ 划分为若干互不重叠、各自连通的语义子区域 $R_1, R_2, \ldots, R_n$，明确回答“目标在哪里、轮廓到哪里为止”。</p>
<p data-block-id="b-ch10-intro-cues">面对一张陌生的数字矩阵，计算机究竟凭什么把目标与背景切分开？本章全部七个小节看似方法众多，实则完全沿着<strong>两条互补的天然视觉线索</strong>展开——要么去抓物体交界处的<strong>“剧烈突变（找边界）”</strong>，要么去聚物体内部的<strong>“彼此相近（划区域）”</strong>：</p>

<figure data-block-id="b-ch10-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 182" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第10章图像分割基于灰度不连续性与基于灰度相似性的双路线结构图">
  <defs>
    <marker id="ch10-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch10-arr-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#a8592e"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <!-- Left Root -->
    <rect x="16" y="62" width="118" height="58" rx="7" fill="#ffffff" stroke="#b9c7bf" stroke-width="1.5"/>
    <text x="75" y="87" font-size="13" font-weight="700" fill="#1c3039">待分割图像</text>
    <text x="75" y="106" font-size="11" fill="#6b7c74">像素阵列 f(x, y)</text>

    <!-- Branch arrows -->
    <path d="M134,80 L166,48 L192,48" fill="none" stroke="#176d67" stroke-width="1.9" marker-end="url(#ch10-arr-t)"/>
    <path d="M134,102 L166,134 L192,134" fill="none" stroke="#a8592e" stroke-width="1.9" marker-end="url(#ch10-arr-b)"/>

    <!-- Route 1: Discontinuity (10.1 - 10.4) -->
    <rect x="198" y="16" width="524" height="66" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="460" y="38" font-size="12.8" font-weight="700" fill="#176d67">路线一 · 基于灰度不连续性（先找突变边缘，再连接成线：10.1–10.4 节）</text>
    <text x="460" y="57" font-size="11" fill="#2f524a">10.1 孤立点与方向细线核  →  10.2 一阶梯度 (Roberts/Prewitt/Sobel) 与 Canny 算法</text>
    <text x="460" y="73" font-size="10.8" fill="#466960">10.3 二阶高斯拉普拉斯零交叉 (LoG / DoG)  →  10.4 参数空间对偶投票连接共线点 (Hough 变换)</text>

    <!-- Route 2: Similarity (10.5 - 10.7) -->
    <rect x="198" y="100" width="524" height="66" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="460" y="122" font-size="12.8" font-weight="700" fill="#9c4c27">路线二 · 基于灰度相似性（按统计或空间一致性直接聚合成片：10.5–10.7 节）</text>
    <text x="460" y="141" font-size="11" fill="#5e4537">10.5 全局迭代阈值、Otsu 最大类间方差与局部自适应阈值</text>
    <text x="460" y="157" font-size="10.8" fill="#6f5344">10.6 负距离变换 + 标记控制分水岭（切开粘连颗粒）  →  10.7 种子区域生长与四叉树分裂合并</text>
  </g>
</svg>
<figcaption>第 10 章双主线地图：上篇（10.1–10.4）靠微分算子与参数投票勾勒边界，下篇（10.5–10.7）靠阈值、地形分水岭与连通合并划分区域</figcaption>
</figure>

<h2 data-block-id="b-ch10-intro-story">两条路线各自解决什么痛点？</h2>
<p data-block-id="b-ch10-intro-p1"><strong>在“不连续性（边缘）”路线上</strong>，核心目标是<strong>“既要边缘定位准、线条细，又要抗噪声、不断裂”</strong>：<a href="#point-line">10.1 节</a>从灰度跳变的一二阶差分特征出发，给出孤立点与特定方向细线的检测核；<a href="#edge-detectors">10.2 节</a>重点介绍一阶梯度边缘检测（Roberts、Prewitt、Sobel），看清为什么仅靠梯度加单一阈值难以兼顾细边缘与连续性，进而引出融合平滑降噪、边缘细化与高低双阈值连接的 <strong>Canny 边缘检测算法</strong>；<a href="#log-dog">10.3 节</a>补充先平滑再找二阶过零点的二阶边缘检测思路；当遮挡或噪声使检出的边缘断成零散点时，<a href="#hough">10.4 节</a>通过参数空间投票的 <strong>Hough 变换</strong>将共线边缘点重新连接为完整直线。</p>
<p data-block-id="b-ch10-intro-p2"><strong>在“相似性（区域）”路线上</strong>，核心矛盾是<strong>“非均匀光照与目标相互粘连”</strong>：如果背景照明均匀、直方图双峰分明，<a href="#thresholding">10.5 节</a>的<strong>Otsu 算法</strong>无需任何人工初值就能直接算出使类间方差最大（等价于类内方差最小）的最优全局阈值 $T^*$；一旦遇到浓重阴影文稿导致全局单阈值彻底失效，改用基于邻域均值的<strong>局部自适应阈值</strong>即可迎刃而解。更进一步，倘若二值化后前景虽然干净分离出来，但好几颗米粒或细胞紧紧挨擦连成了一整块怎么办？<a href="#watershed">10.6 节</a>引入<strong>负距离变换与标记控制分水岭</strong>，精准在颗粒颈部筑起单像素分水坝将粘连目标切开；<a href="#region-growing">10.7 节</a>最后介绍结合空间邻接约束的种子区域生长与四叉树分裂合并。</p>

<h2 data-block-id="b-ch10-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch10-goal-1">理解一阶与二阶导数在斜坡边缘、台阶边缘、孤立点与细线上的响应差异，掌握 Roberts、Prewitt、Sobel 一阶梯度算子的构造与梯度幅值、方向计算。</li>
  <li data-block-id="b-ch10-goal-2">全面掌握 Canny 边缘检测的三条准则与完整步骤（高斯滤波与梯度计算、沿梯度法向四方向量化的非极大值抑制 NMS、高低双阈值 8-连通滞后追踪）。</li>
  <li data-block-id="b-ch10-goal-3">理解直线的极坐标法线参数化 $\rho = x\cos\theta + y\sin\theta$ 及点—线对偶投票原理，了解 LoG 算子“先平滑抑噪、再借零交叉定位”的思想。</li>
  <li data-block-id="b-ch10-goal-4">掌握全局迭代阈值法与 Otsu 最大类间方差准则 $\sigma_B^2(T) = \omega_0\omega_1(\mu_0-\mu_1)^2$，了解全局阈值失效的典型场景及局部自适应阈值、标记分水岭与区域生长的基本思想。</li>
</ul>

<h2 data-block-id="b-ch10-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch10-qp-list">
  <li><strong>一阶梯度算子与先平滑原则</strong>：Roberts（$2\times 2$ 对角差分）、Prewitt、Sobel（中心行/列加权 $2$ 兼顾切向平滑）通过差分求水平/垂直偏导 $G_x, G_y$ 并合成梯度幅值 $G=\sqrt{G_x^2+G_y^2}$；一阶差分对孤立噪点敏感，工程上常先配合平滑降噪再求梯度。<a class="qp-ref" href="#edge-detectors">10.2 节</a></li>
  <li><strong>Canny 四步流程与两大核心机制避坑</strong>：① 高斯平滑 $\to$ ② 求梯度幅值与方向 $\to$ ③ <strong>非极大值抑制（NMS）</strong>：把粗边缘削成单像素脊线，必须<strong>仅沿梯度方向与前后两邻点比较</strong>（<strong>不可与整个 $3\times 3$ 邻域最大值比较</strong>，否则会沿边缘切向误断线条！）$\to$ ④ <strong>双阈值滞后连接</strong>：强边缘（$\ge T_H$）无条件保留，弱边缘（$T_L \le M < T_H$）<strong>仅当经 8-连通路径连到强边缘时保留</strong>，孤立弱响应一律舍弃。<a class="qp-ref" href="#edge-detectors">10.2 节</a></li>
  <li><strong>二阶高斯拉普拉斯（LoG）与零交叉</strong>：由卷积结合律得 $\nabla^2(G_\sigma*f)=(\nabla^2 G_\sigma)*f$（墨西哥草帽核）；二维 LoG 是两项可分离核之和而非单个可分离核，工程上常用两个不同尺度高斯的差（<strong>DoG</strong>）高效近似 LoG；零交叉边缘定位需检查相对邻域的正负号异号且跨零幅值差超过设定门限。<a class="qp-ref" href="#log-dog">10.3 节</a></li>
  <li><strong>Hough 直线投票</strong>：改用有界的极坐标法线式 $\rho=x\cos\theta+y\sin\theta$ 避开竖直线斜率无穷大；图像空间共线点在 $(\theta,\rho)$ 参数空间画出的正弦曲线束汇聚于同一峰值格。<a class="qp-ref" href="#hough">10.4 节</a></li>
  <li><strong>Otsu 阈值准则、先平滑预处理与全局失效场景</strong>：Otsu <strong>仅需灰度直方图即可计算</strong>（与像素空间位置无关），准则是<strong>最大化类间方差 $\sigma_B^2(k)$（等价于最小化类内方差）</strong>；强高斯噪声会把两色目标的双峰直方图淹没为平滑宽单峰导致直接 Otsu 失效，先做空间平滑压低噪声后直方图反而重新裂变为尖锐双峰（这也说明<strong>对图像做空间平滑并不会总是让灰度直方图变得更平滑</strong>）；当两类面积极度悬殊时阈值易偏向大类，遇到<strong>局部阴影或非均匀光照文档</strong>则须改用<strong>局部自适应阈值</strong>（或顶帽光照校正）。<a class="qp-ref" href="#thresholding">10.5 节</a></li>
  <li><strong>分水岭筑坝条件</strong>：从局部极小值浸没升水位时，<strong>仅当两个不同的已有集水盆地即将相遇合并时</strong>才构建堤坝；单个盆地扩张或新极小值产生新盆地均不筑坝。<a class="qp-ref" href="#watershed">10.6 节</a></li>
</ul>
`));

cp('10','1','point-line','孤立点与线检测','灰度不连续性 · 一二阶导数剖面 · 孤立点检测与四方向线检测核',reading(H`
<p data-block-id="ch10-1-hook">前几章的增强、复原与形态学变换，输入是一幅图像，输出通常仍是一幅图像；从第 10 章<strong>图像分割（Image Segmentation）</strong>开始，我们的输出逐渐转向对场景结构的划分——把整幅像素网格 $R$ 拆分成若干互不重叠、各自连通且内部属性一致的子区域 $R_1, R_2, \dots, R_n$，从而回答“目标在哪里、边界长什么样”。人类视觉与经典算法把图像切分开来，依靠的都是两条最根本的线索：</p>
<ul data-block-id="ch10-1-two-cues">
  <li><strong>基于灰度的不连续性（Discontinuity）</strong>：寻找灰度发生剧烈跳变的局部位置（孤立点、细线与边缘），再把它们连接成物体轮廓（第 10.1–10.4 节）；</li>
  <li><strong>基于灰度的相似性（Similarity）</strong>：按照预设的一致性准则，把灰度或局部统计相近的像素直接聚合成区域，如阈值处理、分水岭与区域生长/分裂合并（第 10.5–10.7 节）。</li>
</ul>

<h2 data-block-id="b-c0d121579081490a">一维灰度剖面：一阶导数与二阶导数的分工</h2>
<p data-block-id="b-01771837cfac42ac">沿着一条水平扫描线穿过不同目标，像素灰度随坐标起伏构成一维剖面，常见的局部结构可归纳为三种基本边缘/线条模型：瞬间跳变的<strong>台阶边缘（Step Edge）</strong>、因光学模糊而平缓过渡的<strong>斜坡边缘（Ramp Edge）</strong>，以及两侧暗中间亮（或反之）的窄脉冲<strong>屋脊线（Roof / Line）</strong>。对比一阶差分 $f'(x) = f(x+1) - f(x)$ 与二阶差分 $f''(x) = f(x+1) + f(x-1) - 2f(x)$ 在这些剖面上的表现，可以清楚看到两者的特性差异：</p>
<ul data-block-id="ch10-1-deriv-compare">
  <li>在平坦灰度区，一阶导数与二阶导数恒为 $0$；</li>
  <li>在<strong>斜坡边缘</strong>上，一阶导数在整个斜坡段都非零（形成一条较宽的响应带），用于判断边缘是否存在及其强弱；二阶导数仅在斜坡起点和终点产生一正一负的<strong>双峰脉冲</strong>，中间穿过零点（<strong>零交叉，Zero-crossing</strong>），便于精确定位边缘中心；</li>
  <li>对于<strong>孤立点与窄细线</strong>，二阶导数两侧符号相反的差分叠加在一起，响应比一阶导数强烈得多，但同时也对高频随机噪声更加敏感。</li>
</ul>

<h2 data-block-id="b-8594bf007eb94424">孤立点检测与四方向线检测核</h2>
<p data-block-id="b-2b3ef427dd324f93">检测<strong>孤立点</strong>直接使用第 3-2 章学过的各向同性二阶导数——拉普拉斯核（例如中心为 $-8$、周围 8 邻域全为 $1$ 的滤波核），并对响应绝对值设置门限 $|R(x,y)| \ge T$。在均匀背景中，核内系数之和为 $0$ 故输出为 $0$；唯有极小尺寸的突兀亮点或暗孔（如涡轮叶片 X 射线片中的微小气孔缺陷）会激发出远超门限的尖峰。</p>
${cf('b-3c1b37e86597464c','C10-1-015-00','利用拉普拉斯响应与阈值检测涡轮叶片 X 射线图像中的孤立气孔缺陷')}
<p data-block-id="b-267abf34aecb4d1a">若要检测特定朝向的单像素宽<strong>细线</strong>，则把二阶差分的思想做成各向异性滤波核：沿目标直线方向赋予正权重 $2$，在两侧平行邻居赋予负权重 $-1$（核系数总和仍为 $0$）。工程上常用水平、$+45^\circ$、垂直、$-45^\circ$ 四组 $3 \times 3$ 线检测核。例如用水平核 $[-1,-1,-1;\; 2,2,2;\; -1,-1,-1]$ 扫过一条水平亮线（中间行灰度为 $5$、上下行为 $0$），乘加响应高达 $2\times(5+5+5) = 30$；若落到值为 $5$ 的均匀块上，正负抵消响应严格为 $0$。在下方实验中点击建筑图像的水平檐线、竖直窗框与平坦墙面，逐项核对九个位置的乘加贡献：</p>
${formula('b-ch10-line-kernels',H`W_{\text{水平}} = \begin{bmatrix} -1 & -1 & -1 \\ 2 & 2 & 2 \\ -1 & -1 & -1 \end{bmatrix},\quad W_{+45^\circ} = \begin{bmatrix} -1 & -1 & 2 \\ -1 & 2 & -1 \\ 2 & -1 & -1 \end{bmatrix},\quad W_{\text{垂直}} = \begin{bmatrix} -1 & 2 & -1 \\ -1 & 2 & -1 \\ -1 & 2 & -1 \end{bmatrix},\quad W_{-45^\circ} = \begin{bmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{bmatrix}`,'四方向 3×3 线检测核：每个核内所有系数之和均为 0，平坦区域响应恒为 0，仅在与正权重走向一致的单像素细线上产生强极值。')}
${lab('line-response-lab','方向线核的九项乘加','在建筑图像上选取水平线、竖直线和均匀区域，切换四个方向线检测核核对响应来源。')}
${codeExample('b-ch10-point-line-core', {
  title: 'MATLAB 中的孤立点与方向细线检测',
  matlab: {
    filename: 'point_line_demo.m',
    key: H`L  = [1 1 1; 1 -8 1; 1 1 1];              % 8-邻域拉普拉斯孤立点检测核
Wh = [-1 -1 -1; 2 2 2; -1 -1 -1];          % 水平细线检测核（其余方向类推）
Rp = abs(conv2(I, L, 'same')) >= T_point;  % 阈值化提取孤立点
Rl = conv2(I, Wh, 'same');                 % 提取水平方向亮细线响应`
  }
})}
`));

cp('10','2','edge-detectors','一阶边缘检测与 Canny 算法','二维梯度向量 · 经典一阶梯度算子对比 · Canny 最优边缘检测',reading(H`
<p data-block-id="ch10-2-first-hook">孤立点与单像素细线在自然图像中只是少数特殊结构，场景中最普遍、承载绝大多数物体轮廓信息的是不同灰度区域之间的交界——<strong>边缘（Edge）</strong>。由于光学聚焦、物体曲面遮挡和离散采样，真实图像中的边缘几乎都是跨越若干像素的<strong>斜坡过渡带（Ramp Edge）</strong>。一阶导数在斜坡段持续产生显著极值，对噪声的敏感度远低于二阶导数，因此成为边缘检测最核心的基础路线。</p>

<h2 data-block-id="b-7d4a7eaeb9334d51">一阶梯度算子与边缘法向关系</h2>
<p data-block-id="b-48933804ee624b83">在二维连续图像 $f(x,y)$ 中，描述灰度局部变化率与方向的主力工具是<strong>梯度向量（Gradient）</strong>：</p>
${formula('b-3fe0a68a161f4787',H`\nabla f = \begin{bmatrix} g_x \\ g_y \end{bmatrix} = \begin{bmatrix} \partial f / \partial x \\ \partial f / \partial y \end{bmatrix},\qquad M(x,y) = \sqrt{g_x^2 + g_y^2},\qquad \alpha(x,y) = \operatorname{atan2}(g_y, g_x)`)}
<p data-block-id="ch10-1-grad-dir">这里有两个初学者最容易混淆但至关重要的几何事实：第一，梯度幅值 $M(x,y)$（工程上有时用 $|g_x| + |g_y|$ 近似以加速计算）反映边缘强弱，具有旋转不变性；第二，梯度角 $\alpha(x,y)$ 指向<strong>灰度增长最快的法线方向</strong>，它与边缘本身的切线走向<strong>互相垂直（相差 $90^\circ$）</strong>——例如一条竖直的左暗右亮边界，边缘走向是竖直的，而梯度向量水平向右（$g_x > 0, g_y = 0$）。</p>
<p data-block-id="b-b88b96785e954cda">离散图像中近似计算 $(g_x, g_y)$ 的滤波核从简到繁可分为四组：最基础的<strong>水平/垂直简单差分</strong>直接取相邻两像素相减，完全没有跨行或跨列平均；<strong>Roberts 交叉算子</strong>采用 $2 \times 2$ 对角差分，对 $\pm 45^\circ$ 斜边灵敏但同样缺乏抗噪能力；<strong>Prewitt 算子</strong>采用 $3 \times 3$ 滤波核（一个方向做中心差分求导、正交方向以 $[1, 1, 1]^T$ 等权平均），把“求导”与“正交平滑”结合起来；<strong>Sobel 算子</strong>进一步将正交方向的平滑权重改为 $[1, 2, 1]^T$，赋予中心行/列更高权重以抑制局部噪声并改善方向响应一致性。当图像含有较强噪声或细密背景纹理（如屋顶瓦片、砖墙灰缝）时，求导前仍需先做一次高斯低通平滑，否则微小的随机起伏也会被差分放大成满屏伪边缘。</p>
${formula('b-ch10-grad-matrices',H`\begin{aligned}
&\text{水平/垂直差分：} && D_x = \begin{bmatrix} -1 & 1 \end{bmatrix},\quad D_y = \begin{bmatrix} -1 \\ 1 \end{bmatrix} \\[6pt]
&\text{Roberts：} && G_x = \begin{bmatrix} -1 & 0 \\ 0 & 1 \end{bmatrix},\quad G_y = \begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix} \\[6pt]
&\text{Prewitt：} && G_x = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix},\quad G_y = \begin{bmatrix} -1 & -1 & -1 \\ 0 & 0 & 0 \\ 1 & 1 & 1 \end{bmatrix} \\[6pt]
&\text{Sobel：}   && S_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix},\quad S_y = S_x^T = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
\end{aligned}`,'四组一阶离散梯度核：水平梯度核 Gₓ / Sₓ 检测列间灰度跳变（竖直边缘），垂直梯度核 Gᵧ / Sᵧ 检测行间灰度跳变（水平边缘）；Roberts 则沿 ±45° 对角方向求差。')}
${codeExample('b-second-line-core', {
  title: 'Sobel 梯度卷积与边缘强度计算',
  matlab: {
    filename: 'sobel_edge_demo.m',
    env: '无需额外工具箱，基础 MATLAB 即可直接运行（替换第 2 行图片路径）。',
    key: H`Sx = [-1 0 1; -2 0 2; -1 0 1];        % 水平方向 Sobel 算子（垂直方向为其转置 Sx'）
Gx = conv2(I, Sx, 'same');            % 计算水平梯度
Gy = conv2(I, Sx', 'same');           % 计算垂直梯度
G = sqrt(Gx.^2 + Gy.^2);              % 合成梯度幅值（边缘强度）
imshow(G, []);                        % 显示边缘检测结果`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = double(imread(file));
if size(I, 3) == 3, I = double(rgb2gray(uint8(I))); end

Sx = [-1 0 1; -2 0 2; -1 0 1];        % 水平方向 Sobel 算子（垂直方向为其转置 Sx'）
Gx = conv2(I, Sx, 'same');            % 计算水平梯度
Gy = conv2(I, Sx', 'same');           % 计算垂直梯度
G = sqrt(Gx.^2 + Gy.^2);              % 合成梯度幅值（边缘强度）

subplot(1, 3, 1); imshow(I, []);      title('输入灰度原图');
subplot(1, 3, 2); imshow(abs(Gx), []);title('水平梯度幅值 |Gx|');
subplot(1, 3, 3); imshow(G, []);      title('Sobel 合成梯度幅值 G');`
  },
  python: {
    filename: 'sobel_edge_demo.py',
    env: '依赖 numpy, scipy, pillow, matplotlib：pip install numpy scipy pillow matplotlib',
    key: H`Sx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)
Gx = convolve2d(I, Sx, mode='same', boundary='symm')   # 计算水平梯度
Gy = convolve2d(I, Sx.T, mode='same', boundary='symm') # 计算垂直梯度
G  = np.hypot(Gx, Gy)                                  # 合成梯度幅值 √(Gx²+Gy²)`,
    full: H`import numpy as np
from PIL import Image
from scipy.signal import convolve2d
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float)
Sx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)
Gx = convolve2d(I, Sx, mode='same', boundary='symm')
Gy = convolve2d(I, Sx.T, mode='same', boundary='symm')
G  = np.hypot(Gx, Gy)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(I, cmap='gray');          axes[0].set_title('输入灰度原图')
axes[1].imshow(np.abs(Gx), cmap='gray'); axes[1].set_title('水平梯度幅值 |Gx|')
axes[2].imshow(G, cmap='gray');          axes[2].set_title('Sobel 合成梯度幅值 G')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
<p data-block-id="b-ch10-foe-lab-lead">下面在真实屋顶砖墙建筑图及其他典型场景上直接动手对比<strong>水平/垂直简单差分、Roberts、Prewitt、Sobel</strong> 四组算子在“两个正交方向滤波、合成梯度幅值与阈值二值化”四个阶段的完整输出。试着先在 $\sigma = 0$ 下观察细密砖缝与瓦片的差异，再拖动高斯预处理 $\sigma$ 滑块与二值化阈值滑块，体会“先平滑抑噪、再梯度求导阈值化”提取主体结构轮廓的效果：</p>
${lab('first-order-edge-lab','四种一阶梯度算子的分向响应、梯度幅值与阈值化全流程对比','切换屋顶建筑等真实图像，调节高斯预处理 σ 与二值化阈值比例 τ，并排对比水平/垂直差分、Roberts、Prewitt 与 Sobel 的四阶段结果。')}

<h2 data-block-id="b-981f75e8bf264f4f">从梯度单阈值到一阶最优边缘：Canny 算法</h2>
<p data-block-id="ch10-2-hook">从上方的屋顶图实验可以直观看到，仅靠“高斯平滑 + Sobel 梯度幅值 + 单一阈值二值化”在真实照片上仍有两处明显缺憾：第一，斜坡过渡带会让二值化后的边缘变成<strong>好几个像素宽的粗边缘带</strong>；第二，单一阈值往往顾此失彼——阈值调高了，阴影处真实的弱边缘断成碎片；阈值调低了，屋顶瓦片纹理和背景噪点又成片涌出。1986 年，John Canny 在一阶梯度框架上将“好边缘”形式化为三条数学准则：<strong>低误检率</strong>、<strong>高定位精度</strong>以及<strong>单边缘单响应（不把一条边检成粗带或双线）</strong>，由此推导出环环相扣的标准流程：</p>
<ol data-block-id="ch10-2-canny-steps">
  <li><strong>高斯平滑与一阶梯度计算</strong>：先用高斯核 $G_\sigma$ 平滑抑制高频噪声，再用一阶导数算子求出每个像素的梯度幅值 $M(x,y)$ 与梯度法线角 $\alpha(x,y)$。</li>
  <li><strong>非极大值抑制（Non-Maximum Suppression, NMS）——把粗脊线削成单像素</strong>：将梯度角 $\alpha$ 量化到水平、垂直、$\pm 45^\circ$ 四个法线方向之一；在每个像素 $(x,y)$ 处，<strong>沿着梯度方向（即横跨边缘的方向）</strong>与前后两个邻居比大小——如果 $M(x,y)$ 小于任一邻居，说明它只是山坡侧面而非山脊最高峰，直接置 $0$ 淘汰；只有真正的局部山脊峰顶才保留原值 $g_N(x,y)$。</li>
  <li><strong>双阈值滞后连接（Hysteresis Thresholding）——保住弱边缘同时拒斥孤立噪点</strong>：设置高阈值 $T_H$ 与低阈值 $T_L$（通常取 $T_H : T_L \approx 2:1 \sim 3:1$）。凡是 $g_N \ge T_H$ 的像素标为可信的<strong>强边缘</strong>，无条件保留；凡是 $g_N < T_L$ 的像素直接剔除；介于 $[T_L, T_H)$ 之间的标为待定的<strong>弱边缘</strong>。随后从所有强边缘出发做 8-连通追踪：<strong>只要弱边缘能直接或经过一串弱边缘像素连到某条强边缘上，就整段救回</strong>；与任何强边缘都不相连的孤立弱响应则当作噪声彻底删去。</li>
</ol>
<p data-block-id="iq-20261108-canny-link">用一串简单的数字就能看懂滞后连接的妙处：假设沿某条轮廓各像素的 NMS 幅值为 <code>[1, 8, 4, 3, 1, 4]</code>，设低阈值 $T_L = 3$、高阈值 $T_H = 7$。其中 <code>8</code> 是强边缘锚点；紧挨着它的 <code>4</code> 和再往右的 <code>3</code> 虽然都没跨过 $7$，但顺着 $\ge 3$ 的路径与 <code>8</code> 相连，因此双双保留；而最右端的 <code>4</code> 被中间的 <code>1</code> 隔断，无法连接到任何强边缘，最终作为孤立噪声被果断舍弃。下面在同一张屋顶建筑图及人像图上，把原图、高斯平滑梯度幅值、非极大值抑制变细结果与双阈值滞后连接结果四张图同屏并列展示，对照上方单阈值结果验证每一环的作用：</p>
${lab('canny-lab','Canny 四步全流程同屏对照','调节高斯尺度 σ 与高、低阈值，同屏对照原图、梯度幅值、NMS 单像素细化脊线与双阈值滞后连接结果（④ 图中红色为强边缘，绿色为沿 8-连通路径被强边缘救回的弱边缘）。')}
${quiz('canny-weak','在 Canny 双阈值滞后连接中，如果一个弱边缘像素经过连续几个弱边缘像素最终连到了强边缘上，应当怎样处理？',['一律删除','沿连通路径保留为有效边缘','只有直接紧挨强边缘的第一圈弱像素才保留'],1,'滞后连接本质上是以强边缘为标记、以大于等于低阈值的像素为掩膜的 8-连通形态学重建：只要存在连通路径通向强边缘，整条弱边缘链都会保留；孤立不连通的弱响应才被剔除。')}
${codeExample('b-ch10-canny-core', {
  kind: 'library',
  title: 'Canny 双阈值与高斯尺度边缘检测',
  matlab: {
    filename: 'canny_edge_demo.m',
    key: H`sigma = 1.5;
Ecanny = edge(I, 'canny', [0.10 0.28], sigma); % [低阈值 高阈值], 高斯平滑尺度 sigma
imshow(Ecanny);`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end

Esobel = edge(I, 'sobel');                     % 默认单阈值 Sobel 边缘
Ecanny = edge(I, 'canny', [0.10 0.28], 1.5);   % Canny 双阈值与高斯尺度

subplot(1, 3, 1); imshow(I);      title('输入灰度原图');
subplot(1, 3, 2); imshow(Esobel); title('单阈值 Sobel 边缘');
subplot(1, 3, 3); imshow(Ecanny); title('Canny 边缘检测');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'canny_edge_demo.py',
    env: '依赖 numpy, pillow, matplotlib, scikit-image：pip install numpy pillow matplotlib scikit-image',
    key: H`from skimage.feature import canny
Ecanny = canny(I, sigma=1.5, low_threshold=0.10, high_threshold=0.28)`,
    full: H`import numpy as np
from PIL import Image
from skimage.feature import canny
from skimage.filters import sobel
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
G_sobel = sobel(I)
Esobel = G_sobel >= (0.25 * G_sobel.max())
Ecanny = canny(I, sigma=1.5, low_threshold=0.10, high_threshold=0.28)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(I, cmap='gray');      axes[0].set_title('输入灰度原图')
axes[1].imshow(Esobel, cmap='gray'); axes[1].set_title('单阈值 Sobel 边缘')
axes[2].imshow(Ecanny, cmap='gray'); axes[2].set_title('Canny 边缘检测')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
`));

cp('10','3','log-dog','二阶边缘检测：LoG 与 DoG','Marr-Hildreth 算法 · 卷积结合律与 LoG 墨西哥草帽 · DoG 逼近验证',reading(H`
<p data-block-id="b-666231c7520d4b93">上一节的梯度算子与 Canny 算法沿着“一阶导数极值”路线寻找边缘；那么二阶导数（拉普拉斯算子）在真实照片的边缘上究竟会长成什么样子？先看下面这幅真实建筑灰度图的屋檐斜边：对平滑后的局部区域求二维拉普拉斯响应并画成三维地形图，可以一眼看到——<strong>真实明暗交界处并非单一山脊，而是紧贴在一起的一道蓝色深谷（亮侧负响应）与一道红色高岭（暗侧正响应），从谷底爬向峰顶穿过零平面的那条“零交叉（Zero-crossing）”线，恰好严丝合缝地落在真实边缘中心！</strong>本节沿着“真实边缘的二阶检测原理 → 单核化简 → 工程高效逼近”三步，完整梳理经典的 <strong>Marr-Hildreth、LoG 与 DoG</strong> 体系。</p>
${cf('b-ch10-lap-terrain','laplacian-valley-peak','真实建筑屋檐边缘处的二维拉普拉斯响应三维地形图：亮侧凹成负谷、暗侧隆起正峰，谷—峰之间的零交叉线精准对应真实灰度边缘中心')}

<h2 data-block-id="ch10-2-log-dog">1. Marr-Hildreth 算法：二阶边缘检测原理与零交叉门限</h2>
<p data-block-id="b-ch10-mh-intro">为什么刚才必须先对建筑图做轻度高斯平滑，而不能直接对原始图像求拉普拉斯 $\nabla^2 f$ 找零交叉？因为二阶微分对孤立噪点极度敏感，微小的随机起伏都会被剧烈放大成虚假的正负跳变。1980 年，David Marr 与 Ellen Hildreth 指出：自然图像中的边缘存在于不同空间尺度上，理想的二阶边缘检测器应当先通过尺度可调的二维高斯低通核 $G_\sigma(x,y)$ 滤除高频噪声、锁定目标尺度，再做拉普拉斯二阶求导并寻找过零点。经典 <strong>Marr-Hildreth 算法</strong>可概括为清晰的三步：</p>
<ol data-block-id="b-ch10-mh-steps">
  <li><strong>高斯平滑抑噪</strong>：用标准差为 $\sigma$ 的 $n\times n$ 二维高斯低通核 $G_\sigma$ 卷积输入图像 $f$（核尺寸通常取略大于 $6\sigma$ 的最小奇数），得到平滑结果 $G_\sigma * f$。$\sigma$ 越小保留越细密的纹理边缘，$\sigma$ 越大则只提取粗尺度主体轮廓；</li>
  <li><strong>计算拉普拉斯二阶响应</strong>：对平滑图像求二维拉普拉斯响应 $L(x,y) = \nabla^2(G_\sigma * f)$；</li>
  <li><strong>零交叉检测与幅值门限</strong>：检查每个像素 $3\times 3$ 邻域内四组相对方向（左/右、上/下、两条对角线）是否存在符号相反的像素对——例如连续三点响应为 <code>[3, 1, −2]</code>，即便没有任何像素恰好等于 $0$，<code>1</code> 与 <code>−2</code> 之间的变号即标明了边缘中心（绝不能简单用 <code>L == 0</code> 判别，否则既会漏掉格间过零点，又会把平坦区全部误标为边缘！）。此外，由于平坦背景中极微弱的噪声抖动也会在 $0$ 附近反复变号，必须附加<strong>跨零幅值差门限</strong>（如 $|L_+ - L_-| \ge T$，工程上常取峰值的 $4\%\sim 10\%$）过滤微弱伪影。</li>
</ol>
<div class="image-pair">${cf('b-ch10-mh-raw','mh-zero-raw','未加跨零门限时的 Marr-Hildreth 零交叉：平坦天空与墙面布满微弱噪声引起的虚假闭环（“意大利面效应”）')}${cf('b-ch10-mh-thresh','mh-zero-thresh','加入 4% 峰值跨零门限后：背景伪闭环被干净剔除，建筑主体轮廓清晰显现')}</div>
<p data-block-id="b-ch10-mh-lab-lead">在下方精简交互实验中只调两个核心旋钮——试着先把跨零门限拉到 <code>0</code> 亲眼看看天空冒出的虚假闭环，再把门限推回 <code>0.06~0.12</code> 并增大高斯尺度 $\sigma$，直观体会 Marr-Hildreth 的尺度选择与门限去伪机制：</p>
${lab('log-dog-lab','Marr-Hildreth 零交叉实验：平滑尺度 σ 与跨零门限','仅保留高斯平滑尺度 σ 与跨零幅值门限比例两个核心控件，在真实建筑图像上实时观察拉普拉斯谷—峰响应与零交叉边缘变化。')}

<h2 data-block-id="b-ch10-log-heading">2. 卷积结合律与高斯拉普拉斯（LoG）：墨西哥草帽算子</h2>
<p data-block-id="b-ch10-log-assoc">回顾上面 Marr-Hildreth 的前两步：先把图像 $f$ 与高斯核 $G_\sigma$ 卷积，再把结果与拉普拉斯核 $L$ 卷积，写成 $(f * G_\sigma) * L$。借助第 3-2.1 节的<strong>卷积结合律</strong>，可以把“高斯平滑”与“拉普拉斯求导”预先合并成一步——先求高斯核的拉普拉斯导数，再只与原图做一次卷积，这就是<strong>高斯拉普拉斯（Laplacian of Gaussian, LoG）</strong>算子：</p>
${formula('b-d5fedd56945b448a',H`(f * G_\sigma) * L = f * (G_\sigma * L) \;\Longleftrightarrow\; \nabla^2(G_\sigma * f) = (\nabla^2 G_\sigma) * f`)}
<p data-block-id="b-ch10-log-deriv-lead">对二维高斯函数 $G_\sigma(x,y) = \exp\!\bigl(-\frac{x^2+y^2}{2\sigma^2}\bigr)$（或带归一化系数 $\frac{1}{2\pi\sigma^2}$）分别求关于 $x$ 与 $y$ 的二阶偏导并相加，即可得到 LoG 核的解析公式：</p>
${formula('b-ch10-log-formula',H`\nabla^2 G_\sigma(x,y) = \frac{\partial^2 G_\sigma}{\partial x^2} + \frac{\partial^2 G_\sigma}{\partial y^2} = \left(\frac{x^2 + y^2 - 2\sigma^2}{\sigma^4}\right) e^{-\frac{x^2 + y^2}{2\sigma^2}}`,'当 r² = x² + y² = 2σ² 时恰好为零，故中心主瓣的过零圆直径严格等于 2√2 σ；核内所有系数积分总和严格为 0。')}
<p data-block-id="b-482e36420b6c4922">将 $-\nabla^2 G_\sigma(x,y)$ 绘制成三维曲面，中心高耸成尖顶、外围环绕一圈下凹负槽，形状酷似一顶<strong>墨西哥草帽（Mexican Hat）</strong>，具有完美的各向同性（旋转不变）特征。下图同屏展示了 LoG 的三维草帽曲面、二维灰度核、过零宽度为 $2\sqrt{2}\sigma$ 的一维剖面，以及最经典的 $5\times 5$ 离散近似核（中心为 <code>16</code>，周围负权重之和为 <code>−16</code>，总和严格为 <code>0</code>）：</p>
${cf('b-ch10-log-mexican-hat','log-mexican-hat','高斯拉普拉斯（LoG）的经典四视图：三维“墨西哥草帽”曲面、二维灰度核、过零直径 2√2 σ 剖面与 5×5 离散整数近似核')}
${quiz('log-separable','二维高斯核 G_σ(x, y) = g(x)g(y) 本身是秩为 1 的可分离滤波核。对它求拉普拉斯导数得到的二维高斯拉普拉斯（LoG）核 ∇²G_σ(x, y)，能否拆成单个一维列核与单个一维行核的外积？',['可以，仍然能拆成单个列核与单个行核的外积','不能，因为 ∇²G_σ(x, y) = g″(x)g(y) + g(x)g″(y) 是两项可分离核之和（矩阵秩为 2），不可作为单个核分离'],1,'由偏导法则可知二维 LoG 等于两项秩 1 可分离矩阵之和，合成后的单个二维核矩阵秩为 2，无法写为单列乘单行（不过工程上仍可利用卷积分配律拆成两路一维可分离卷积再相加来加速计算）。')}

<h2 data-block-id="b-ch10-dog-heading">3. 高斯差分（DoG）：用双高斯相减精准逼近 LoG</h2>
<p data-block-id="b-f6863ec2fcb84ddd">在神经视觉生理学（如哺乳动物视网膜神经节细胞的中心兴奋—周边抑制感受野）以及多尺度图像特征分析中，连二阶偏导核都可以省去——只需用两个不同标准差 $\sigma_1 \lt \sigma_2$ 的二维归一化高斯核直接相减，便构成<strong>高斯差分（Difference of Gaussians, DoG）</strong>：</p>
${formula('b-ch10-dog-formula',H`D_G(x,y) = G_{\sigma_1}(x,y) - G_{\sigma_2}(x,y) = \frac{1}{2\pi\sigma_1^2} e^{-\frac{x^2+y^2}{2\sigma_1^2}} - \frac{1}{2\pi\sigma_2^2} e^{-\frac{x^2+y^2}{2\sigma_2^2}}`)}
<p data-block-id="b-ch10-dog-match">两个同心高斯钟形相减，中心窄高高斯减去宽矮高斯呈正峰、外围反被宽高斯超出呈负环，天然也是一顶“墨西哥草帽”！令 $D_G(x,y) = 0$ 可解出其过零圆半径满足 $r_0^2 = 2\sigma_{\mathrm{eq}}^2$，从而给出 DoG 与 LoG 过零点精确对齐的等效尺度关系：</p>
${formula('b-ch10-dog-sigma-eq',H`\sigma_{\mathrm{eq}}^2 = \frac{\sigma_1^2\,\sigma_2^2}{\sigma_2^2 - \sigma_1^2}\ln\!\left(\frac{\sigma_2^2}{\sigma_1^2}\right)`,'当尺度比 k = σ₂ / σ₁ 取经典值 1.6（或趋近于 1）时，归一化后的 DoG 曲线与等效尺度 −∇²G 几乎完全重合。')}
<p data-block-id="b-ch10-dog-lab-lead">真的这么像吗？在下方核形态对比实验中拖动基准尺度 $\sigma_1$ 与尺度比 $k = \sigma_2 / \sigma_1$（试试点击 <code>k = 1.6</code> 经典视网膜比例与 <code>k = 1.1</code>），直接核对一维墨西哥草帽曲线的重合度、二维核外观以及皮尔逊相关系数 $r$：</p>
${lab('dog-approx-log-lab','交互验证：高斯差分（DoG）如何精准逼近 LoG 墨西哥草帽','调节基准尺度 σ₁ 与尺度比 k = σ₂ / σ₁，左侧观察两个高斯钟形 G_{σ₁} 与 G_{σ₂} 的形态，右侧同轴叠加归一化 DoG 与等效尺度 LoG 剖面，下方并排对比两者的二维核图与相关系数 r。')}
${codeExample('b-second-edges-core', {
  kind: 'library',
  title: 'LoG 零交叉与 DoG 近似边缘响应',
  matlab: {
    filename: 'edges_demo.m',
    key: H`LoG  = fspecial('log', 9, 1.5);
Rlog = imfilter(I, LoG, 'symmetric');
Elog = edge(I, 'log', [], 1.5);                    % LoG 零交叉边缘检测
Rdog = imgaussfilt(I, 1.2) - imgaussfilt(I, 1.92); % DoG 近似 (k = 1.6)`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end

LoG  = fspecial('log', 9, 1.5);
Rlog = imfilter(I, LoG, 'symmetric');
Elog = edge(I, 'log', [], 1.5);
Rdog = imgaussfilt(I, 1.2) - imgaussfilt(I, 1.92); % σ₂ / σ₁ = 1.6

subplot(1, 3, 1); imagesc(-Rlog); axis image off; title('−LoG 滤波响应');
subplot(1, 3, 2); imagesc(Rdog);  axis image off; title('DoG 近似响应 (k=1.6)');
subplot(1, 3, 3); imshow(Elog);                   title('LoG 零交叉边缘');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'log_dog_demo.py',
    env: '依赖 numpy, scipy, pillow, matplotlib：pip install numpy scipy pillow matplotlib',
    key: H`from scipy.ndimage import gaussian_filter, gaussian_laplace
Rlog = -gaussian_laplace(I, sigma=1.5)
Rdog = gaussian_filter(I, sigma=1.2) - gaussian_filter(I, sigma=1.92)  # k = 1.6`,
    full: H`import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_laplace
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
Rlog = -gaussian_laplace(I, sigma=1.5)
Rdog = gaussian_filter(I, sigma=1.2) - gaussian_filter(I, sigma=1.92)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(I, cmap='gray');    axes[0].set_title('输入灰度原图')
axes[1].imshow(Rlog, cmap='gray'); axes[1].set_title('−LoG 响应 (σ=1.5)')
axes[2].imshow(Rdog, cmap='gray'); axes[2].set_title('DoG 近似响应 (1.2 vs 1.92)')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
`));

cp('10','4','hough','边缘连接与 Hough 变换','参数空间对偶投票 · 极坐标法线方程 · 累加器寻峰与共线线段连接',reading(H`
<p data-block-id="ch10-3-hook">即便经过 Canny 精心检测，真实照片（例如车道线、机场跑道或建筑外立面）提取出的边缘图依然常常被树木遮挡、局部阴影或反光切成断断续续的像素段。如果我们想把共线的边缘点重新认成一条完整的几何直线，最笨的穷举法是从 $n$ 个边缘点里任取两点连成约 $n^2/2$ 条候选直线，再逐一检查其余 $n$ 个点离每条线有多近——计算量高达 $O(n^3)$，几千个边缘点就会慢得难以承受。1962 年提出的 <strong>Hough 变换（霍夫变换）</strong>用一个漂亮的“坐标—参数对偶投票”思想，把计算复杂度一举降到了与点数成正比的线性级。</p>

<h2 data-block-id="ch10-3-duality">从斜截式困境到极坐标法线式 $\rho = x\cos\theta + y\sin\theta$</h2>
<p data-block-id="b-29e673ae5007469a">先看平面直线的斜截式 $y = mx + b$：在图像空间 $(x,y)$ 里已知一条直线，它对应参数空间 $(m,b)$ 里的<strong>一个点</strong>；反过来，固定图像里的一个边缘点 $(x_i, y_i)$，改写为 $b = -x_i m + y_i$，则穿过该点的无穷多条不同斜率的直线，恰好构成参数空间 $(m,b)$ 里的<strong>一条直线</strong>！于是，图像空间里共线的三个点 $(x_1,y_1), (x_2,y_2), (x_3,y_3)$，它们在参数空间里画出的三条直线必定<strong>相交于同一个参数点 $(m^*, b^*)$</strong>。</p>
<p data-block-id="b-8b5c4256b8b54ebd">不过斜截式有一个致命缺陷：当直线接近竖直时，斜率 $m \to \pm\infty$，无法用有限大小的二维数组建表。为此，Duda 与 Hart 改用直线的<strong>极坐标法线方程（Normal Representation）</strong>：</p>
${formula('b-6a36903b47ae4d4a',H`\rho = x\cos\theta + y\sin\theta`)}
<p data-block-id="ch10-3-normal-meaning">式中 $\theta$ 是从原点向直线所作垂线（法线）与 $x$ 轴的夹角，$\rho$ 是原点沿该法线到直线的有向距离。这样一来，$\theta \in [-90^\circ, 90^\circ)$、$|\rho| \le \sqrt{M^2 + N^2}$ 全部有界！此时，图像空间中的每一个边缘点 $(x_i, y_i)$ 在 $(\theta, \rho)$ 参数平面上不再对应直线，而是画出一道优美的<strong>正弦曲线</strong>；而共线的若干边缘点画出的多条正弦曲线，依然会在代表那条公共直线的 $(\theta^*, \rho^*)$ 处汇聚相交！</p>
${cf('b-cde0959f0300486a','C10-1-093-00','富含平行与正交直线边缘的建筑场景图像')}

<h2 data-block-id="b-c44310c5a66f4431">离散累加器投票与线段提取</h2>
<p data-block-id="b-second-hough-example">在计算机实现中，我们将 $(\theta, \rho)$ 平面划分成离散网格，称为<strong>累加器数组 $H(\theta, \rho)$</strong>（初值全为 $0$）。对每个边缘点 $(x_i, y_i)$，遍历所有离散角度 $\theta_k$ 算出 $\rho_k = x_i\cos\theta_k + y_i\sin\theta_k$，给对应的格子投上一票（$H(\theta_k, \rho_k) \leftarrow H + 1$）。不妨手算检验竖直线上的三个断开点 $(20, 10)$、$(20, 30)$、$(20, 50)$：当遍历到法线水平角 $\theta = 0^\circ$ 时，三点算出的 $\rho = x\cos 0^\circ + y\sin 0^\circ$ 全都等于 $20$，于是累加器格子 $(0^\circ, 20)$ 连收三票形成高亮峰值；而在其他角度下三票分散在不同格子里。点击下方实验逐步加入边缘点，观察正弦曲线束如何在累加器中叠出亮峰，并点击亮峰反查图像中的对应直线：</p>
${lab('hough-voting-lab','边缘点怎样投票','从一个边缘点开始逐渐加入其余点，观察正弦曲线交汇成峰；点击累加器亮峰查看对应图像直线。')}
<p data-block-id="b-92729955fb6f49df">实际工程中使用 Hough 变换还需兼顾两点：一是<strong>网格分辨率</strong>——格子太细会让原本共线的带噪点把票投散到邻格，格子太粗又会把相近的两条平行线混为一谈；二是<strong>从无限直线回到有限线段</strong>——累加器峰值 $(\theta^*, \rho^*)$ 只给出了一条贯穿全图的数学直线方程，后续需回到二值边缘图（如 MATLAB 的 <code>houghlines</code> 或 Python 的 <code>probabilistic_hough_line</code> / <code>cv2.HoughLinesP</code>），沿着该直线找出真正有边缘点支撑的起止端点，填补小于阈值的小缺口并剔除过短碎片。</p>
${disclosure('拓展：圆的 Hough 变换与广义 Hough 变换',H`<p data-block-id="b-ad03aaba58b84acc">只要目标轮廓能写成参数方程，投票思想就能照搬。例如圆方程 $(x - a)^2 + (y - b)^2 = r^2$ 含有圆心 $(a,b)$ 与半径 $r$ 三个未知参数：若半径 $r$ 已知，每个边缘点在二维 $(a,b)$ 累加器上画一个圆来投票；若半径未知，则在三维累加器 $H(a, b, r)$ 中画圆锥面投票（计算量随参数维数指数增长，常结合边缘梯度方向来缩减搜索范围）。对于没有解析方程的任意刚性形状，还可以预先建立一张记录“边界梯度方向 $\to$ 参考中心相对位移”的 R-table，这就是<strong>广义 Hough 变换</strong>。</p>`)}
${codeExample('b-second-hough-core', {
  kind: 'library',
  title: 'Canny 边缘 + Hough 累加器寻峰与线段恢复',
  matlab: {
    filename: 'hough_demo.m',
    key: H`E = edge(I, 'canny');
[H, theta, rho] = hough(E);
P = houghpeaks(H, 5);   % 提取票数最高的前 5 个参数峰
lines = houghlines(E, theta, rho, P, 'FillGap', 5, 'MinLength', 15);`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
E = edge(I, 'canny');
[H, theta, rho] = hough(E);
P = houghpeaks(H, 5);
lines = houghlines(E, theta, rho, P, 'FillGap', 5, 'MinLength', 15);
imshow(I); hold on;
for k = 1:numel(lines)
    xy = [lines(k).point1; lines(k).point2];
    plot(xy(:, 1), xy(:, 2), 'g-', 'LineWidth', 2);
end`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'hough_demo.py',
    env: '依赖 numpy, pillow, matplotlib, scikit-image：pip install numpy pillow matplotlib scikit-image',
    key: H`from skimage.feature import canny
from skimage.transform import hough_line, hough_line_peaks, probabilistic_hough_line

E = canny(I, sigma=1.5)
H, angles, dists = hough_line(E)
_, peak_angles, peak_dists = hough_line_peaks(H, angles, dists, num_peaks=5)
lines = probabilistic_hough_line(E, line_length=15, line_gap=5)`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt
from skimage.feature import canny
from skimage.transform import hough_line, hough_line_peaks, probabilistic_hough_line

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.asarray(Image.open('输入图片.png').convert('L'), dtype=float) / 255.0
E = canny(I, sigma=1.5)

# 1. 标准 Hough 累加器空间与前 5 个投票峰值
H, angles, dists = hough_line(E)
_, peak_angles, peak_dists = hough_line_peaks(H, angles, dists, num_peaks=5)

# 2. 提取有限长度线段（对应 MATLAB houghlines 的 MinLength 与 FillGap）
lines = probabilistic_hough_line(E, threshold=10, line_length=15, line_gap=5)

fig, axes = plt.subplots(1, 3, figsize=(12, 4))
axes[0].imshow(E, cmap='gray'); axes[0].set_title('Canny 二值边缘图 E'); axes[0].axis('off')

axes[1].imshow(np.log1p(H), cmap='hot', aspect='auto',
               extent=[np.rad2deg(angles[0]), np.rad2deg(angles[-1]), dists[-1], dists[0]])
axes[1].plot(np.rad2deg(peak_angles), peak_dists, 'co', markersize=6)
axes[1].set_title('Hough 累加器与前 5 峰值'); axes[1].set_xlabel('θ (度)'); axes[1].set_ylabel('ρ (像素)')

axes[2].imshow(I, cmap='gray')
for (p0, p1) in lines:
    axes[2].plot((p0[0], p1[0]), (p0[1], p1[1]), 'g-', linewidth=1.8)
axes[2].set_title('检测出的有限直线段'); axes[2].axis('off')
plt.tight_layout()
plt.show()`
  }
})}
`));

cp('10','5','thresholding','全局阈值、Otsu 与局部阈值','全局迭代阈值 · Otsu 最大类间方差法 · 局部自适应阈值',reading(H`
<p data-block-id="ch10-4-hook">离开“先找边界再连轮廓”的不连续性路线，从本节起我们转向直接按像素相似性划分区域的方法，其中最简洁、应用最广的当属<strong>阈值处理（Thresholding）</strong>：当亮目标位于暗背景上时，选定一个门限 $T$，凡满足 $f(x,y) > T$ 的像素直接归为前景 <code>1</code>，其余归为背景 <code>0</code>（若暗字符印在白纸上则取 $f(x,y) < T$）。当整幅图像共用同一个常数 $T$ 时称为<strong>全局阈值</strong>；当 $T(x,y)$ 随空间坐标自适应改变时称为<strong>可变（局部）阈值</strong>。</p>

<h2 data-block-id="b-504f826000c54136">基础全局迭代阈值与 Otsu 最大类间方差法</h2>
<p data-block-id="b-ec01eeadbc7843b0">如果图像的灰度直方图呈现清晰的<strong>双峰一谷</strong>，人眼很容易把阈值点在谷底；但计算机如何自动算出一个合理的 $T$？最直观的启发式算法是<strong>基础全局迭代法</strong>：先以整幅图的平均灰度作为初值 $T_0$，把像素分成 $G_1 (> T_k)$ 和 $G_2 (\le T_k)$ 两组，分别算出两组像素的平均灰度 $\mu_1, \mu_2$，再取两均值正中间 $T_{k+1} = \frac{1}{2}(\mu_1 + \mu_2)$ 更新阈值；通常只需迭代三五轮，$|T_{k+1} - T_k|$ 就会收敛稳定。</p>
<p data-block-id="b-5b8070b3544b4c72">比启发式迭代更严谨、完全无需初值参数的标准方法是 1979 年大津展之提出的 <strong>Otsu 方法（最大类间方差法）</strong>。它的核心思想非常符合统计学直觉：一个好的阈值把直方图切分成背景 $C_0$（灰度 $\le T$）和前景 $C_1$（灰度 $> T$）两类后，应当让<strong>类内各自尽可能紧凑、两类之间拉开最大差距</strong>。设归一化直方图为 $p_i$，全图总平均灰度为 $\mu_G = \sum_i i\,p_i$，全图总方差 $\sigma_G^2$ 恒等于加权<strong>类内方差（Within-class Variance）$\sigma_W^2(T)$</strong> 与<strong>类间方差（Between-class Variance）$\sigma_B^2(T)$</strong> 之和：</p>
${formula('b-e368261f25a84453',H`\sigma_G^2 = \sigma_W^2(T) + \sigma_B^2(T),\qquad \sigma_B^2(T) = \omega_0(T)\,\omega_1(T)\bigl[\mu_0(T) - \mu_1(T)\bigr]^2`)}
<p data-block-id="b-270a6e4778b94004">式中 $\omega_0 = \sum_{i \le T} p_i$ 与 $\omega_1 = 1 - \omega_0$ 分别是两类所占像素比例，$\mu_0, \mu_1$ 是两类各自的均值。由于全图总方差 $\sigma_G^2$ 与阈值无关，<strong>最大化类间方差 $\sigma_B^2(T)$ 完全等价于最小化类内方差 $\sigma_W^2(T)$</strong>！而且 $\sigma_B^2(T)$ 只依赖一维直方图（对于 8 位图像只需遍历 $0 \sim 254$ 共 255 个候选值），无需反复扫描二维图像即可瞬间算出全局最优解 $T^*$。</p>
<p data-block-id="b-0843dbcf94264633">在下方交互实验中左右滑动候选阈值 $T$，同步观察灰度直方图的切分位置、两类均值 $\mu_0, \mu_1$ 的移动，以及类间方差 $\sigma_B^2(T)$ 登顶与加权类内方差 $\sigma_W^2(T)$ 触底在同一最优阈值 $T^*$ 处精确吻合的过程：</p>
${lab('otsu-calculation-lab','Otsu 候选阈值与直方图、类内/类间方差联动','滑动候选阈值 T，同步观察直方图切分以及类内方差 σ²_W(T)、类间方差 σ²_B(T) 曲线的极值联动。')}

<h2 data-block-id="b-baf46a49e965479a">全局阈值失效的三大杀手与局部自适应阈值</h2>
<p data-block-id="b-8031f9552e5a46a6">以下三种常见情形会让全局阈值（包括 Otsu）陷入困境：①<strong>强随机噪声</strong>会把原本清晰的双峰直方图混叠抹平为宽缓的单峰钟形，直接套用 Otsu 会产生满屏误分颗粒；此时只需先用 $5\times 5$ 均值或高斯滤波做一次空间平滑压低噪声方差，像素灰度便会重新聚拢回原有的两个灰度值附近，使直方图重新裂变为深谷分明的两个尖锐窄峰（如下方对比图所示——这也直观说明了一道经典辨析：<strong>对图像进行空间平滑，并不意味着它的灰度直方图也会变得更平滑</strong>！）。②<strong>前景面积占比极小</strong>时，$\omega_1$ 极微弱，Otsu 会偏向把大背景一分为二（可只提取梯度较高的边缘邻域像素统计直方图，让前景与背景采样数拉平）；③日常拍摄中最常见的<strong>不均匀照明或阴影遮挡</strong>——例如一张右侧洒满阳光、左侧笼罩阴影的文稿，阴影里白纸的灰度（如 $90$）比阳光下黑字的灰度（如 $110$）还要低，整张图的灰度区间已经严重交叉重叠，世上根本不存在任何一个常数 $T$ 能同时分开两侧字迹！</p>
${cf('b-ch10-smooth-otsu-fig','ch10-smooth-otsu','利用空间平滑改善含噪图像的 Otsu 全局阈值分割：上排含噪两色图像的直方图混叠为宽缓单峰导致直接 Otsu 失败；下排经 5×5 均值平滑后直方图反而裂变为尖锐双峰，Otsu 得以准确分离目标')}
<p data-block-id="b-5bb954e303fb4089">应对不均匀照明，除了第 9.5 节的形态学顶帽背景减法，另一条直接路线是<strong>局部自适应阈值（Local / Adaptive Thresholding）</strong>：以每个像素 $(x,y)$ 为中心开一个略大于笔画或目标宽度的局部窗口 $S_{xy}$，算出局部平均灰度 $m_L(x,y)$（必要时还可结合局部标准差 $\sigma_L(x,y)$），再只判断当前像素比<strong>它自己身边的局部背景</strong>亮还是暗：</p>
${formula('ch10-4-local-formula',H`T(x,y) = \gamma\, m_L(x,y) \quad\text{或}\quad T(x,y) = m_L(x,y) - C`)}
<p data-block-id="b-429924ce9bf74541">面对左侧笼罩浓重阴影的印刷文稿这一具体问题，直接套用全局单阈值 Otsu 会因为左侧纸面整体低于全局门限而将整片阴影区涂黑淹没文字；而采用局部均值比例方案（取 $29\times 29$ 邻域均值，判据 $f(x,y) < 0.86\,m_L(x,y)$ 为深色笔迹）时，无论身处明亮区还是浓重阴影里，笔墨总比紧挨着它的局部纸面暗一截，全文得以干净利落地分离：</p>
<div class="image-triple">${cf('ch10-4-doc-raw','C10-2-028-00','① 非均匀光照印刷文稿原图（左侧浓重阴影、右侧明亮）')}${cf('ch10-4-doc-otsu','thresh-doc-otsu','② 直接全局 Otsu 阈值（失败基线）：阴影区纸面低于全局门限而整片涂黑淹没字迹')}${cf('ch10-4-doc-local','thresh-doc-local','③ 局部均值自适应阈值（f < 0.86·m_L）：逐像素对比局部纸面均值，全文字迹清晰分离')}</div>
${codeExample('b-second-threshold-core', {
  kind: 'library',
  title: 'Otsu 全局阈值与局部均值自适应阈值分割',
  matlab: {
    filename: 'otsu_and_local_threshold.m',
    key: H`T = graythresh(I);                % Otsu 自动求归一化阈值 T
BW_global = I > T;                % 亮前景全局分割
localMean = imboxfilt(I, 31);     % 31×31 窗口局部均值
BW_dark   = I < 0.85 * localMean; % 阴影文档暗前景自适应分割`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
T = graythresh(I);
BW_global = I > T;
localMean = imboxfilt(I, 31);
BW_dark   = I < 0.85 * localMean;
subplot(1, 3, 1); imshow(I);         title('原图');
subplot(1, 3, 2); imshow(BW_global); title('Otsu 亮前景全局阈值');
subplot(1, 3, 3); imshow(BW_dark);   title('局部均值暗前景阈值');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'otsu_and_local_threshold.py',
    env: '依赖 numpy, scipy, pillow, matplotlib, scikit-image：pip install numpy scipy pillow matplotlib scikit-image',
    key: H`T = threshold_otsu(I)                                # Otsu 最大类间方差阈值
BW_global = I > T                                    # 亮前景全局阈值分割
local_mean = uniform_filter(I, size=31, mode='reflect') # 31×31 局部邻域均值
BW_dark = I < (0.85 * local_mean)                    # 阴影文档暗笔迹自适应分割`,
    full: H`import numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
from skimage.filters import threshold_otsu
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
T = threshold_otsu(I)
BW_global = I > T
local_mean = uniform_filter(I, size=31, mode='reflect')
BW_dark = I < (0.85 * local_mean)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(I, cmap='gray');         axes[0].set_title('输入灰度原图')
axes[1].imshow(BW_global, cmap='gray'); axes[1].set_title(f'Otsu 全局阈值 (T={T:.3f})')
axes[2].imshow(BW_dark, cmap='gray');   axes[2].set_title('31×31 局部均值自适应阈值')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
`));

cp('10','6','watershed','分水岭与粘连目标分离','汇水盆地与筑坝直觉 · 梯度过分割抑制 · 负距离变换标记分水岭',reading(H`
<p data-block-id="ch10-5-hook">经过背景校正与阈值分割，米粒、细胞或硬币已经从背景中剥离成了干净的白色二值掩膜。但紧接着又会撞上工业与生物显微图像中最棘手的拦路虎——<strong>粘连目标（Touching Objects）</strong>：只要两粒米或两枚硬币边缘轻轻挨在一起，连通分量标记就会把它们当成同一个大连通块，导致计数少算、面积翻倍！<strong>形态学分水岭（Watershed Segmentation）</strong>借用自然界山川蓄水筑坝的直觉，为切开粘连目标提供了闭合且符合几何颈部特征的分界线。</p>

<h2 data-block-id="ch10-5-topography">地形淹没与筑坝：分水岭的物理直觉</h2>
<p data-block-id="b-51526332e4964c44">把任意一幅二维标量图像想象成高低起伏的地形地貌：每个像素的数值代表<strong>海拔高度</strong>，局部最低凹处称为<strong>区域极小值（Regional Minima）</strong>。现在设想在每一个区域极小值的谷底扎一个小孔，让地下水以完全相同的速度从所有谷底缓缓往外涌出、水位逐级抬升：</p>
<ul data-block-id="ch10-5-flooding">
  <li>起初，各个谷底各自积成互不相干的浅水洼，称为各自的<strong>汇水盆地（Catchment Basins）</strong>；</li>
  <li>随着水位继续升高，当来自<strong>两个不同盆地</strong>的水面即将在某条山鞍脊线上汇合漫流时，我们在交界处修筑一道比最高山峰还要高的单像素<strong>水坝（Dam）</strong>阻止两股水混合；</li>
  <li>等水位漫过整幅地形最高点时，所有水坝连成的闭合网络就是<strong>分水岭脊线（Watershed Lines）</strong>，它不留缺口地将整张图划分成一个个独立区域。</li>
</ul>
<figure class="figure-stage" data-block-id="ch10-5-flood-anim-box">
  <span class="figure-label">动态演示：水位逐级上涨与汇合处分水坝（Dam）的自动构筑</span>
  <canvas id="watershed-flood-canvas" aria-label="分水岭水位上涨与筑坝动画" role="img"></canvas>
  <div class="controls" style="margin-top:8px"><button id="watershed-flood-play" type="button" class="primary">暂停动画</button><div class="control" style="flex:1"><label for="watershed-flood-slider">手动拖动水位进度</label><input id="watershed-flood-slider" type="range" min="0" max="100" step="1" value="58"></div></div>
  <figcaption id="watershed-flood-status">随着谷底水位上涨，不同颜色的积水在山鞍交界处相遇并筑起红色单像素分水坝。</figcaption>
</figure>
<p data-block-id="ch10-5-dam-analysis">计算机没有人眼，它是怎样从水淹区域的变化中自动判断“刚才发生了什么、需不需要筑坝”的？设高度不高于第 $n$ 级水位的全部淹没像素集合为 $T[n] = \{(x,y) : g(x,y) < n\}$。当水位从 $n-1$ 抬升一级到 $n$ 时，算法逐一提取 $T[n]$ 中的每一个连通区域 $q$，回头检查 $q$ 覆盖了上一层已登记的哪几个汇水盆地 $C_i$（对照下方两幅区域演化与形态学筑坝示意图），只可能出现以下<strong>三种拓扑情形</strong>：</p>
<div class="image-pair">${cf('ch10-5-dam-t123','watershed-dam-stages','水位从 T[1] 升至 T[2]、T[3] 时的连通区域演化：对照已有盆地扩张、新局部极小盆地涌现与双盆地汇合')}${cf('ch10-5-dam-points','watershed-dam-dilation','两盆地 C₁、C₂ 即将在连通域 q 内合并时，利用受限形态学膨胀定位单像素分水坝（Dam points）')}</div>
<ol data-block-id="ch10-5-dam-three-cases">
  <li><strong>$q$ 与上一层淹没区完全不相交（$q \cap T[n-1] = \varnothing$，如左图 $T[2]$ 中的 $q_2$）</strong>：说明水位刚刚漫过一个新的局部极小谷底，立即将 $q$ 登记为一个<strong>全新的汇水盆地</strong>（记为 $C_3$）。</li>
  <li><strong>$q$ 恰好只包含上一层某一个盆地（如左图 $T[2]$ 中 $q_1 \supseteq C_1$、$q_3 \supseteq C_2$）</strong>：说明只是原有盆地顺着山坡正常向外漫延扩大，没有发生盆地碰撞，直接把该盆地的版图更新为 $q$。</li>
  <li><strong>$q$ 同时吞并了上一层两个或更多不同的盆地（如左图 $T[3]$ 与右图中连通域 $q$ 同时包含两个原有盆地）</strong>：警报拉响——两股来自不同谷底的积水已经漫过山鞍即将混合！此时如右下图所示，将这两个原有盆地限制在连通域 $q$ 内部，用 $3\times 3$ 结构元一轮轮做形态学膨胀；凡是在某一步膨胀中<strong>会令两片盆地首次接触连通的临界像素（标有 <code>☒</code> 的 Dam points）</strong>，一律禁止并入任何一方，而是原地修筑成单像素宽的<strong>分水坝</strong>！</li>
</ol>

<h2 data-block-id="b-770fcb6fdf924348">梯度分水岭的过分割与标记控制（Marker-Controlled Watershed）</h2>
<p data-block-id="b-6c563aacfe1a40bf">在实际分割灰度图时，物体内部灰度平缓、边界处梯度高耸，因此自然应当把<strong>梯度幅值图</strong>当作地形送入分水岭——理想情况下物体内部是盆地，高梯度边界正好成为筑坝的分水线。然而一旦直接对真实梯度图运行分水岭，往往会看到触目惊心的<strong>过分割（Over-segmentation）</strong>：图像噪声和表面细小纹理会在梯度图里制造出成百上千个微小的局部极小坑，每一个小坑都向外冒水筑坝，结果整张图碎成了密密麻麻的马赛克网格！</p>
<div class="image-pair">${cf('b-d3e2616922914889','C10-2-043-01','电泳凝胶斑点灰度原图')}${cf('b-7f572cec340e45a6','C10-2-043-02','未加标记控制直接对梯度图执行分水岭造成的严重过分割')}</div>
<p data-block-id="b-28b7691debde45b0">根治过分割的法宝是<strong>标记控制（Marker Control）</strong>：不允许随便哪个微小低坑都自己出水，而是由我们先通过平滑、形态学重建或距离峰值指定<strong>内部标记（Internal Markers，每个待测目标内部给一块可靠种子）</strong>与<strong>外部标记（External Markers，代表背景）</strong>，再用极小值强加运算（如 MATLAB 的 <code>imimposemin</code> 或 Python <code>skimage.morphology.reconstruction</code> 形态学重建）修改地形，强制规定<strong>只有这些合法标记处才是允许涌水的区域极小值</strong>。如此一来，有多少个目标标记就只产生多少个目标盆地，杂乱的伪分界线一扫而空。</p>

<h2 data-block-id="b-b2a4dfa660f2486d">粘连二值目标怎样切开？负距离变换地形 <code>-bwdist(~BW)</code></h2>
<p data-block-id="b-b14b8ff2787944ae">回到本节开头的两枚粘连硬币或两粒接触米粒：输入既然已经是只有 <code>0</code> 和 <code>1</code> 的二值掩膜 <code>BW</code>，内部平坦一片，去哪里找高低起伏的地形？这里最经典的技巧是<strong>欧氏距离变换（Distance Transform）</strong>：对每个前景像素 $p \in A$，计算它到<strong>最近背景像素</strong>的欧氏距离：</p>
${formula('b-16a16f9ed3834592',H`D(p) = \min_{q \notin A} \|p - q\|_2,\qquad p \in A`)}
<p data-block-id="b-9b471c530d304336">不妨顺着穿过两枚粘连圆盘中心的一条直线看距离变化：贴近外边界处距离为 $1$，越往第一枚圆盘中心走越厚（如 $1 \to 2 \to 4$），到了两盘轻轻接触的狭窄“颈部”处，因为离上下两侧凹进来的背景很近，距离重新跌落（如降回 $2$），随后进入第二枚圆盘中心又升高到 $4$！此时只需给距离图<strong>添上一个负号取反（$-D$，对应 MATLAB 的 <code>-bwdist(~BW)</code> 或 Python SciPy 的 <code>-distance_transform_edt(BW)</code>）</strong>：两枚圆盘各自最厚实的中心瞬间变成两座深邃的<strong>谷底盆地</strong>（$-4$），而粘连颈部恰好变成横亘在两盆地之间的<strong>鞍部山脊</strong>（$-2$）！水从两个中心谷底涌起，自然而然就在最窄的粘连颈部筑起一道干净利落的分水坝。</p>
<div class="image-pair">${cf('b-dd52add92ed44f63','C10-2-049-01','彼此接触粘连的二值圆盘掩膜')}${cf('b-2de69f9337b24f24','C10-2-054-01','基于负距离变换地形的分水岭自动切分结果')}</div>
<p data-block-id="b-2231f53c773449de">然而在真实的“彼此接触粘连的二值圆盘掩膜”上，如果直接对原始负距离地形 $-D$ 寻找局部极小值打洞出水，仍然会出现局部过切分：由于离散圆盘边缘存在像素级锯齿，或是圆盘略微拉长偏扁，单枚圆盘的谷底往往不是唯一一个平滑最低点，而是分裂出两三个深度相近的微小浅坑（全图多达 153 处局部极小值！），结果同一枚圆盘内部多处同时冒水筑坝，把完整圆盘硬生生横腰切碎。解决之道正是结合第 9.5 节学过的<strong>“填谷”预处理</strong>：先对负距离地形 $-D$ 做一次小半径<strong>灰度闭运算 $( -D ) \bullet B_r$</strong>（或等价的 <strong>H-minima 测地腐蚀重建</strong> <code>imextendedmin</code>），把谷底微小的锯齿浅坑抹平合并，再去寻找局部极小值打洞！在下方高分辨率实验中切换填谷档位并按住鼠标拖拽旋转右侧的三维负距离地形图，亲眼观察谷底多余的出水孔如何消失、过切分伪线又如何迎刃而解：</p>
${lab('watershed-process-lab','高分辨率粘连圆盘与三维负距离地形填谷预处理','对比 0 档（未填谷）与闭运算/H-minima 填谷后的局部极小值打洞数量，拖拽旋转右侧三维盆地地形观察过分割是如何消除的。')}
${codeExample('b-second-watershed-core', {
  kind: 'library',
  title: '负距离变换 + 标记控制切分粘连二值目标',
  matlab: {
    filename: 'watershed_demo.m',
    key: H`D = bwdist(~BW);                       % 前景像素到最近背景的欧氏距离
markers = imextendedmin(-D, 1) & BW;   % 抑制浅极小值，提取稳健中心标记
terrain = imimposemin(-D, markers | ~BW);
L = watershed(terrain);
separated = BW; separated(L == 0) = false; % 沿分水岭脊线 L==0 切开粘连块`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
D = bwdist(~BW);
markers = imextendedmin(-D, 1) & BW;
terrain = imimposemin(-D, markers | ~BW);
L = watershed(terrain);
separated = BW; separated(L == 0) = false;
subplot(1, 3, 1); imshow(D, []);        title('欧氏距离变换 D');
subplot(1, 3, 2); imshow(markers);      title('内部中心标记');
subplot(1, 3, 3); imshow(separated);    title('分水岭切分结果');`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}
`));

cp('10','7','region-growing','区域生长与分裂合并','种子区域生长 · 相似性谓词与渐变泄漏 · 四叉树分裂与相邻合并',reading(H`
<p data-block-id="ch10-6-hook">第 10.5 节的阈值分割只管每个像素自己的灰度，完全不问空间上连不连通——假如照片里摄影师大衣的深灰色与远处阴影墙根的灰色一模一样，全局阈值会把它们统统归为一类；但如果我们只想提取<strong>摄影师身上这件大衣</strong>呢？这就需要把<strong>灰度相似性</strong>与<strong>空间邻接性</strong>直接绑定进区域构造过程，由此引出本节一“自底向上”、一“自顶向下”的两种经典区域分割算法：<strong>区域生长（Region Growing）</strong>与<strong>区域分裂合并（Region Splitting and Merging）</strong>。</p>

<h2 data-block-id="ch10-6-growing">自底向上：种子区域生长与三种相似性准则</h2>
<p data-block-id="b-2a7ec4cad8eb4c10"><strong>区域生长</strong>从人工指定或自动检出（例如焊缝 X 射线缺陷检测中选取最高亮度的前 $1\%$ 像素）的一组<strong>种子点（Seeds）</strong>出发，每一轮检查当前区域四周紧邻的 4-邻域或 8-邻域候选像素：只要候选邻居满足预设的<strong>相似性谓词 $Q$</strong>，就将其吸纳进当前区域，如此向外扩张直到四周再无符合条件的邻居为止。</p>
<p data-block-id="b-9e2dbe654e124b28">设计区域生长时，相似性谓词 $Q$ 的写法直接决定了生长边界会不会“泄漏”：</p>
<ul data-block-id="ch10-6-predicates">
  <li><strong>与固定种子灰度比较 $|f(p) - f(p_0)| \le T$</strong>：所有允许进入的候选像素集合 $M$ 在生长前就已经固定，区域生长在数学上完全等价于第 9.3 节“以种子 $p_0$ 为标记、在允许掩膜 $M$ 内做连通分量形态学重建”：
  ${formula('b-796064d224284b62',H`M = \{p : |f(p) - f(p_0)| \le T\},\qquad R = \operatorname{Recon}_M(\{p_0\})`)}
  哪怕远处另一块区域灰度与 $p_0$ 完全相同，只要中间隔着一条灰度超出容差的隔离带，生长就绝不会跳过去。</li>
  <li><strong>与当前已生长区域的动态均值 $\bar{f}_R$ 比较 $|f(p) - \bar{f}_R| \le T$</strong>：每吸纳一批新像素就更新区域均值，能适应轻微的照明渐变，但生长结果与像素访问次序有关。</li>
  <li><strong>仅比较相邻两像素之差 $|f(p) - f(q)| \le T$（需警惕渐变泄漏！）</strong>：设想一条平缓过渡的灰度链 <code>[10, 12, 14, 16, ..., 200]</code>，相邻两像素每一步只差 $2$，若容差设为 $T = 2$，只看相邻差的生长就会像温水煮青蛙一样顺着缓坡一路泄漏到亮区！</li>
</ul>
<p data-block-id="ch10-6-lab1-lead">在下方摄影师图实验中点击不同位置播下种子并调节灰度容差 $T$，左右对比“全图满足灰度条件的像素掩膜 $M$”与“真正从种子连通生长出的区域 $R$”：</p>
${lab('region-lab','摄影师图像的种子区域生长','点击选取种子并调节灰度容差，对比“全图满足灰度条件的像素”与“从种子连通可达的区域”。')}

<h2 data-block-id="b-cde7cdf0a52044a2">自顶向下再聚合：四叉树区域分裂与合并</h2>
<p data-block-id="b-3be600ced8d14d20">当我们事先并不知道该把种子点在哪里时，可以反过来从整幅图像 $R$ 出发，采用<strong>区域分裂与合并（Split and Merge）</strong>。先选定一个衡量区域内部是否均匀的逻辑谓词 $Q(R_i)$（例如“块内像素标准差 $\sigma(R_i) \le \sigma_{\max}$ 且均值处于目标范围”），整个算法分两步配合完成：</p>
<ol data-block-id="ch10-6-split-merge-steps">
  <li><strong>四叉树递归分裂（Splitting）</strong>：若当前方形区域 $R_i$ 不满足均匀性谓词（$Q(R_i) = \text{false}$），就将其一分为四切成四个象限子块，并对不均匀的子块继续递归四等分，形成一棵<strong>四叉树（Quadtree）</strong>，直到每个叶节点要么已经均匀，要么达到最小允许块尺寸。</li>
  <li><strong>相邻同质块合并（Merging）</strong>：纯靠方形网格切分，同一个大背景或大目标必然被四叉树硬生生切碎成许多大小不一的相邻方块。因此必须补充合并步骤：对任意两个空间相邻的叶区域 $R_j$ 与 $R_k$，<strong>检查它们合并后的并集是否仍满足均匀性谓词 $Q(R_j \cup R_k) = \text{true}$</strong>——若满足则合为一体，反复执行直到没有任何相邻对还能合并。</li>
</ol>
${cf('b-f076ae8fc75340ee','C10-2-068-07','图像象限递归划分及其对应的四叉树（Quadtree）节点结构')}
<p data-block-id="b-00db89ec62ac43ed">注意合并检验必须针对<strong>并集 $R_j \cup R_k$</strong> 计算统计量，绝不能写成“$Q(R_j)$ 为真且 $Q(R_k)$ 为真就合并”——一块纯黑区域（灰度全 $0$，方差为 $0$）和一块纯白区域（灰度全 $255$，方差也为 $0$）各自都均匀到了极致，但把它们拼在一起后并集方差巨大，显然属于两个截然不同的物体！在下方实验中逐层增加最大分裂深度，观察四叉树方块网格如何一步步贴近物体轮廓、合并步骤又如何消除人工网格缝隙：</p>
${lab('split-merge-lab','四叉树分裂与相邻区域合并','逐步增加允许分裂层数，对比纯四叉树叶节点方块与联合方差检验合并后的区域。')}
${codeExample('b-second-grow-core', {
  kind: 'library',
  title: '基于形态学重建实现固定种子区域生长',
  matlab: {
    filename: 'grow_demo.m',
    key: H`row = round(size(I, 1) / 2); col = round(size(I, 2) / 2);
mask = abs(I - I(row, col)) <= 0.10;   % 满足灰度容差的候选掩膜 M
marker = false(size(I));
marker(row, col) = true;               % 单点种子标记
region = imreconstruct(marker, mask, 8); % 8-邻接连通生长`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
row = round(size(I, 1) / 2); col = round(size(I, 2) / 2);
mask = abs(I - I(row, col)) <= 0.10;
marker = false(size(I)); marker(row, col) = true;
region = imreconstruct(marker, mask, 8);
imshowpair(mask, region, 'montage'); % 左：全图灰度相似像素；右：种子连通生长区域`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}

<h2 data-block-id="b-ch10-superpixel-heading">特征空间聚类分割与 SLIC 超像素 *</h2>
<p data-block-id="b-ch10-slic-lead">面对色彩与纹理丰富的自然照片，除了在二维图像平面上做种子生长或四叉树切分，还可以把每个像素看作特征空间里的一个数据点，用无监督<strong>K 均值聚类（K-means Clustering）</strong>自动归类：先随机给定 $K$ 个聚类中心 $\boldsymbol{\mu}_1,\ldots,\boldsymbol{\mu}_K$，反复迭代“① 将每个像素归入距离最近的聚类中心；② 用簇内像素均值更新各聚类中心”直至收敛。但如果像下图 (b) 那样<strong>只在三维颜色空间中做全局 K-means</strong>，由于完全忽略了像素的空间位置 $(x,y)$，远处水草与近处砂砾中颜色碰巧相近的像素会被划进同一簇，产生大量零散孤岛。</p>
${cf('b-ch10-slic-fig','ch10-kmeans-slic','纯颜色空间 K-means 聚类分割（K=5）与结合第 6 章 CIELAB 感知均匀色差和空间坐标的五维 SLIC 超像素过分割对比')}
<p data-block-id="b-ch10-slic-explain">Achanta 等人提出的 <strong>SLIC（Simple Linear Iterative Clustering）超像素算法</strong>（Gonzalez 第四版第 10 章重点收录）与第 6.2 节学过的 <strong>CIELAB 感知均匀颜色空间</strong>擦出了绝妙火花：它把每个像素表示为<strong>“感知颜色 + 空间位置”五维特征向量 $\mathbf{z}=[L^*,\,a^*,\,b^*,\,x,\,y]^T$</strong>，按步长 $S=\sqrt{N/K}$ 均匀撒下初始种子，并且规定<strong>每个中心只在周围 $2S\times 2S$ 的局部邻域内搜索归属像素</strong>（使总复杂度从 $O(KN)$ 骤降至与超像素个数无关的 <strong>$O(N)$ 线性时间</strong>！），综合距离定义为：</p>
${formula('b-ch10-slic-eq',H`D=\sqrt{d_{\mathrm{lab}}^2+\left(\frac{m}{S}\right)^2 d_{xy}^2},\qquad d_{\mathrm{lab}}=\sqrt{(L_i^*-L_k^*)^2+(a_i^*-a_k^*)^2+(b_i^*-b_k^*)^2},\quad d_{xy}=\sqrt{(x_i-x_k)^2+(y_i-y_k)^2}`)}
<p data-block-id="b-ch10-slic-note">其中紧致度参数 $m$ 平衡颜色贴合度与形状规整度。如上图 (c)(d) 所示，SLIC 把原本几万甚至几百万个离散像素聚合成几百个大小均匀、边缘严丝合缝贴紧鱼鳍与鳞片轮廓的<strong>超像素（Superpixels）</strong>，作为后续目标分割与图模型推理的高效基本单元。</p>
${codeExample('b-ch10-slic-code', {
  kind: 'library',
  title: '调用标准库生成 SLIC 超像素分割与区域均值图',
  matlab: {
    filename: 'slic_superpixels_demo.m',
    env: '需要 Image Processing Toolbox（提供 superpixels 与 boundarymask）。',
    key: H`[L, numLabs] = superpixels(I, 200);          % 将彩色图像 I 划分为约 200 个 SLIC 超像素
BW = boundarymask(L);                        % 提取超像素网格边界掩膜
imshow(imoverlay(I, BW, 'yellow'));`,
    full: H`clear; close all;
I = imread('input_color.jpg');
[L, N] = superpixels(I, 200, 'Compactness', 15);
BW = boundarymask(L);

J = zeros(size(I), 'like', I);
idx = label2idx(L);
for k = 1:N
    for c = 1:3
        ch = I(:,:,c);
        ch_out = J(:,:,c);
        ch_out(idx{k}) = mean(ch(idx{k}));
        J(:,:,c) = ch_out;
    end
end
subplot(1,2,1); imshow(imoverlay(I, BW, 'yellow')); title('SLIC 超像素网格边界');
subplot(1,2,2); imshow(J);                          title('超像素区域均值着色');`
  },
  python: {
    filename: 'slic_superpixels_demo.py',
    env: '依赖 numpy, pillow, scikit-image, matplotlib：pip install numpy pillow scikit-image matplotlib',
    key: H`from skimage.segmentation import slic, mark_boundaries
from skimage.color import label2rgb
labels = slic(img, n_segments=200, compactness=15.0, start_label=1)
mesh = mark_boundaries(img, labels, color=(1, 0.95, 0.3))`,
    full: H`import numpy as np
from PIL import Image
from skimage.segmentation import slic, mark_boundaries
from skimage.color import label2rgb
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = np.asarray(Image.open('input_color.jpg').convert('RGB'), dtype=float) / 255.0
labels = slic(img, n_segments=200, compactness=15.0, start_label=1)
mesh = mark_boundaries(img, labels, color=(1, 0.95, 0.3))
mean_img = label2rgb(labels, img, kind='avg')

fig, axes = plt.subplots(1, 2, figsize=(9, 3.8))
axes[0].imshow(mesh);     axes[0].set_title('SLIC 超像素网格边界'); axes[0].axis('off')
axes[1].imshow(mean_img); axes[1].set_title('超像素区域均值着色'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${disclosure('扩展阅读：画一个框就能自动抠图——图割（Graph Cut / GrabCut）全局能量最小化思想',H`
<p data-block-id="b-ch10-grabcut-p1">在 Office 文档或修图软件里点击“删除背景”，用户往往只需在目标外围随手拉一个矩形框，算法就能顺着复杂的鱼尾边缘把前景干净抠出来——背后的经典功臣正是基于图论最大流/最小割定理的 <strong>Graph Cut 与 GrabCut（Rother 等，2004）</strong>。</p>
<p data-block-id="b-ch10-grabcut-p2">它把整幅图像构造成一张带权网络图：除每个像素节点外，额外设立“前景源点 $S$”与“背景汇点 $T$”。两类边共同编码分割能量：① <strong>终端边（t-links，数据项）</strong>连接每个像素与 $S, T$，边权取决于该像素颜色与前景/背景高斯混合颜色模型（GMM）的匹配概率；② <strong>邻域边（n-links，边界平滑项）</strong>连接相邻像素，颜色相近的平坦内部边权极粗（难割断，避免碎片孤岛），而颜色突变的高梯度边缘处边权极细（易割断）。求解将 $S$ 与 $T$ 完全分开且被切断边权总和最小的<strong>全局最小割（Min-Cut）</strong>，割线便会自动沿着物体高反差轮廓利落闭合：</p>
${cf('b-ch10-grabcut-fig','ch10-graphcut-demo','s-t 网络图割（Graph Cut）能量建模示意与 GrabCut 单矩形框交互前景自动提取效果')}
`,'b-ch10-grabcut-disclosure')}
`));
