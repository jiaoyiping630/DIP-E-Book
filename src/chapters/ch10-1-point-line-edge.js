/* 第 10-1 章：点、线与边缘 */
'use strict';

cp('10','0','ch10-intro','图像分割导读','第10-1章不连续性路线（点、线、边缘与Hough） · 第10-2章相似性路线（阈值、分水岭、生长、聚类与图割*）',reading(H`
<p data-block-id="b-ch10-intro-lead">回顾第 2 章到第 9 章，无论是空间滤波、频域复原还是形态学顶帽校正，算法的输入是一幅图像，输出依然是一幅图像（属于低层图像处理）；从<strong>图像分割（Image Segmentation）</strong>开始，我们正式跨入“把像素变成对象”的中层视觉阶段——将整幅图像区域 $R$ 划分为若干互不重叠、各自连通的子区域 $R_1, R_2, \ldots, R_n$，明确回答“目标在哪里、边界到哪里为止”。人类视觉与经典算法切分图像，依靠的都是<strong>“灰度的不连续性”</strong>与<strong>“灰度及特征的相似性”</strong>两条互补线索，这也构成了本章上下两个分支：</p>

<figure data-block-id="b-ch10-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 236" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第10章图像分割双分支体系总览图">
  <defs>
    <marker id="ch10u-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch10u-arro" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#a8592e"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Top Branch: 10-1 Discontinuity -->
    <rect x="14" y="14" width="198" height="88" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.7"/>
    <text x="113" y="39" font-size="12.8" font-weight="700" fill="#176d67">第 10-1 章 · 点、线与边缘</text>
    <text x="113" y="59" font-size="10.8" fill="#223e37">线索一：灰度的不连续性</text>
    <text x="113" y="77" font-size="10.1" fill="#466960">找交界处的灰度剧烈突变</text>
    <text x="113" y="92" font-size="10.1" fill="#466960">再将断续边缘点连成几何轮廓</text>

    <path d="M212,58 L232,58" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#ch10u-arr)"/>

    <rect x="236" y="14" width="500" height="88" rx="7" fill="#ffffff" stroke="#bdd0c8" stroke-width="1.4"/>
    <text x="486" y="36" font-size="11.5" font-weight="700" fill="#176d67">10-1.1 孤立点与四方向线核（附罗盘算子*） → 10-1.2 一阶梯度与 Canny 最优边缘</text>
    <text x="486" y="56" font-size="10.6" fill="#2b4a43">Roberts / Prewitt / Sobel 梯度 → 高斯平滑 + 沿梯度方向 NMS 细化 + 双阈值滞后追踪</text>
    <line x1="252" y1="67" x2="720" y2="67" stroke="#e2ece8"/>
    <text x="486" y="87" font-size="11" fill="#223e37"><tspan font-weight="700">10-1.3 二阶边缘</tspan>：LoG 墨西哥草帽过零点与 DoG 近似 ｜ <tspan font-weight="700">10-1.4 边缘连接</tspan>：Hough 对偶投票</text>

    <!-- Bottom Branch: 10-2 Similarity -->
    <rect x="14" y="120" width="198" height="102" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.7"/>
    <text x="113" y="146" font-size="12.8" font-weight="700" fill="#9c4c27">第 10-2 章 · 区域分割</text>
    <text x="113" y="166" font-size="10.8" fill="#473226">线索二：灰度与特征的相似性</text>
    <text x="113" y="184" font-size="10.1" fill="#6f5344">依据直方图、连通性、多维聚类</text>
    <text x="113" y="199" font-size="10.1" fill="#6f5344">或图能量直接聚合闭合前景区域</text>

    <path d="M212,171 L232,171" fill="none" stroke="#a8592e" stroke-width="1.7" marker-end="url(#ch10u-arro)"/>

    <rect x="236" y="120" width="500" height="102" rx="7" fill="#ffffff" stroke="#e2cfc0" stroke-width="1.4"/>
    <text x="486" y="142" font-size="11.3" font-weight="700" fill="#9c4c27">10-2.1 全局/Otsu/局部自适应阈值 → 10-2.2 负距离地形与标记分水岭 → 10-2.3 生长与分裂合并</text>
    <text x="486" y="161" font-size="10.5" fill="#5e4537">一维直方图类间方差最大化 · 粘连颗粒颈部筑坝切分 · 空间连通种子扩张与四叉树并集检验</text>
    <line x1="252" y1="173" x2="720" y2="173" stroke="#eee2d8"/>
    <text x="486" y="193" font-size="11" fill="#473226"><tspan font-weight="700" fill="#176d67">10-2.4 聚类分割</tspan>：K-means / SLIC 超像素 / MeanShift ｜ <tspan font-weight="700" fill="#27477a">10-2.5 图割分割 *</tspan>：s-t 最大流最小割与 GrabCut</text>
    <text x="486" y="211" font-size="10.2" fill="#6b5a50">从单通道灰度延伸至多维颜色-空间特征空间与全局图论能量优化</text>
  </g>
</svg>
<figcaption>第 10 章图像分割全貌：沿“不连续性”检出边界并连成几何轮廓（第 10-1 章），沿“相似性”直接聚合闭合连通区域（第 10-2 章）</figcaption>
</figure>

<h2 data-block-id="b-ch10-intro-story">两条分支路线各自解决什么工程问题？</h2>
<p data-block-id="b-ch10-intro-p1"><strong>第一分支（第 10-1 章 点、线与边缘——基于不连续性）</strong>追求“边缘定位准、线条单像素细且不断裂”：<a href="#point-line">10-1.1 节</a>先厘清一阶与二阶导数在斜坡、台阶与细线剖面上的分工，给出孤立点核、四方向细线检测核与八方向 Kirsch 罗盘算子*；<a href="#edge-detectors">10-1.2 节</a>展开 Roberts、Prewitt、Sobel 一阶梯度检测，并引出融合高斯平滑、沿梯度方向非极大值抑制（NMS）与高低双阈值滞后连接的 <strong>Canny 边缘检测算法</strong>；<a href="#log-dog">10-1.3 节</a>介绍“先高斯平滑再找二阶零交叉”的 <strong>LoG 与 DoG</strong> 体系；面对遮挡或噪声打断的零散边缘点，<a href="#hough">10-1.4 节</a>通过斜截式与极坐标法线式 <strong>Hough 变换</strong>在参数空间投票寻峰，将共线点重新连成完整直线。</p>
<p data-block-id="b-ch10-2-intro-p1"><strong>第二分支（第 10-2 章 区域分割——基于相似性与能量优化）</strong>直接输出封闭的目标区域掩膜：光照均匀时，<a href="#thresholding">10-2.1 节</a>的 <strong>Otsu 最大类间方差法</strong>仅凭直方图自动求全局最优阈值，遇到浓重阴影文档则改用<strong>局部自适应阈值</strong>；当多颗米粒或细胞彼此挨擦粘连时，<a href="#watershed">10-2.2 节</a>利用<strong>负距离变换与标记控制分水岭</strong>在粘连颈部精准筑坝切开；<a href="#region-growing">10-2.3 节</a>结合空间连通性实现种子<strong>区域生长与四叉树分裂合并</strong>；进一步面向彩色自然图像，<a href="#clustering-segmentation">10-2.4 节</a>在多维特征空间引入 <strong>K-means、SLIC 超像素与免设类别数 $K$ 的 MeanShift</strong>，<a href="#graph-segmentation">10-2.5 节</a>则以带权 $s$-$t$ 图的<strong>最大流—最小割（Graph Cut / GrabCut*）</strong>求取兼顾颜色似然与边界平滑的全局最优抠图。</p>

<h2 data-block-id="b-ch10-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch10-goal-1">理解一阶与二阶导数在斜坡、台阶、孤立点与细线上的响应差异，掌握 Roberts、Prewitt、Sobel 一阶梯度算子构造及梯度幅值与法线方向计算（明确梯度方向与边缘走向互相垂直）。</li>
  <li data-block-id="b-ch10-goal-2">全面掌握 Canny 边缘检测的三条准则与完整四步流程（高斯平滑、梯度幅值与方向、沿梯度方向的非极大值抑制 NMS、高低双阈值 8-连通滞后连接）。</li>
  <li data-block-id="b-ch10-goal-3">理解直线的斜截式对偶困境与极坐标法线式 $\rho = x\cos\theta + y\sin\theta$ Hough 投票原理，了解 LoG 零交叉边缘定位与 DoG 近似的思想。</li>
  <li data-block-id="b-ch10-2-goal-1">掌握基础全局迭代阈值法与 Otsu 最大类间方差准则 $\sigma_B^2(T) = \omega_0\omega_1(\mu_0-\mu_1)^2$，理解强噪声、悬殊面积与非均匀光照下全局阈值失效的原因及平滑预处理、局部自适应阈值对策。</li>
  <li data-block-id="b-ch10-2-goal-2">理解分水岭浸没水位上升时的筑坝条件、标记控制抑制过分割的原理，以及种子区域生长、四叉树分裂合并、聚类分割（K-means / SLIC / MeanShift）与 $s$-$t$ 图最小割的基本建模思想。</li>
</ul>

<h2 data-block-id="b-ch10-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch10-qp-list">
  <li><strong>一阶梯度算子与先平滑原则</strong>：Roberts（$2\times 2$ 对角差分）、Prewitt、Sobel（中心行/列加权 $2$ 兼顾切向平滑）求偏导 $G_x, G_y$ 并合成梯度幅值 $G=\sqrt{G_x^2+G_y^2}$；一阶差分对噪点敏感，工程上常先平滑降噪再求梯度。<a class="qp-ref" href="#edge-detectors">10-1.2 节</a></li>
  <li><strong>Canny 四步流程与两大机制避坑</strong>：① 高斯平滑 $\to$ ② 求梯度幅值与方向 $\to$ ③ <strong>非极大值抑制（NMS）</strong>：必须<strong>仅沿梯度方向与前后两邻点比较</strong>（<strong>不可与整个 $3\times 3$ 邻域最大值比较</strong>，否则会沿边缘切向误断线条）$\to$ ④ <strong>双阈值滞后连接</strong>：强边缘（$\ge T_H$）无条件保留，弱边缘（$T_L \le M \lt T_H$）<strong>仅当经 8-连通路径连到强边缘时保留</strong>。<a class="qp-ref" href="#edge-detectors">10-1.2 节</a></li>
  <li><strong>二阶 LoG / DoG 与 Hough 对偶投票</strong>：$\nabla^2(G_\sigma*f)=(\nabla^2 G_\sigma)*f$（墨西哥草帽核），常用双高斯差 <strong>DoG</strong> 高效近似，零交叉定位需检查相对邻域异号且幅值差超门限；Hough 变换改用有界极坐标法线式 $\rho=x\cos\theta+y\sin\theta$ 避免竖直线斜率无穷大，共线点在 $(\theta,\rho)$ 累加器中交汇成峰。<a class="qp-ref" href="#log-dog">10-1.3 节</a><a class="qp-ref" href="#hough">10-1.4 节</a></li>
  <li><strong>Otsu 阈值准则、平滑预处理与局部阈值</strong>：Otsu <strong>仅需灰度直方图即可计算</strong>，准则是<strong>最大化类间方差 $\sigma_B^2(k)$（等价于最小化类内方差）</strong>；强高斯噪声下先做空间平滑反而能使宽缓单峰直方图重新裂变为尖锐双峰（说明<strong>空间平滑并不总会使灰度直方图变得更平滑</strong>）；<strong>非均匀光照或阴影文档</strong>须改用<strong>局部自适应阈值</strong>。<a class="qp-ref" href="#thresholding">10-2.1 节</a></li>
  <li><strong>分水岭筑坝条件与区域生长/分裂合并</strong>：浸没升水位时，<strong>仅当两个不同的已有集水盆地即将相遇合并时</strong>才构筑堤坝；切分粘连圆盘常对前景内部欧氏距离取负号并配合填谷标记抑制过分割；四叉树相邻块合并必须检验<strong>并集 $R_j \cup R_k$ 整体</strong>是否满足均匀性谓词。<a class="qp-ref" href="#watershed">10-2.2 节</a><a class="qp-ref" href="#region-growing">10-2.3 节</a></li>
  <li><strong>聚类分割与图割分割核心对比</strong>：纯颜色 K-means 需预设 $K$ 且忽略空间邻近；<strong>SLIC 超像素</strong>在 $(L^*,a^*,b^*,x,y)$ 五维空间限 $2S\times 2S$ 局部窗搜索（复杂度 $O(N)$）；<strong>MeanShift</strong> 向核密度峰值爬山而<strong>无需预设类别数 $K$</strong>；<strong>Graph Cut / GrabCut*</strong> 以 T-links 编码颜色似然、N-links 编码邻域平滑，借最大流—最小割求全局最优分割。<a class="qp-ref" href="#clustering-segmentation">10-2.4 节</a><a class="qp-ref" href="#graph-segmentation">10-2.5 节</a></li>
</ul>
`));

cp('10-1','1','point-line','孤立点与线检测','灰度不连续性 · 一二阶导数剖面 · 孤立点检测与四方向线检测核',reading(H`
<p data-block-id="ch10-1-hook">前几章的增强、复原与形态学变换，输入是一幅图像，输出通常仍是一幅图像；从第 10-1 与 10-2 章<strong>图像分割（Image Segmentation）</strong>开始，我们的输出逐渐转向对场景结构的划分——把整幅像素网格 $R$ 拆分成若干互不重叠、各自连通且内部属性一致的子区域 $R_1, R_2, \dots, R_n$，从而回答“目标在哪里、边界长什么样”。人类视觉与经典算法把图像切分开来，依靠的都是两条最根本的线索：</p>
<ul data-block-id="ch10-1-two-cues">
  <li><strong>基于灰度的不连续性（Discontinuity）</strong>：寻找灰度发生剧烈跳变的局部位置（孤立点、细线与边缘），再把它们连接成物体轮廓（本章 10-1.1–10-1.4 节）；</li>
  <li><strong>基于灰度的相似性（Similarity）</strong>：按照预设的一致性准则、特征空间聚类或图能量优化，把灰度或局部特征相近的像素聚合成区域（第 10-2 章 10-2.1–10-2.5 节）。</li>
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
<p data-block-id="b-ch10-1-argmax-lead">如果一幅图像（例如下方集成电路芯片的引线键合模板）里同时包含横、竖、斜各种走向的细导线，怎样在一张图上同时检出所有细线并区分它们的朝向？最清爽的做法是：用上述 4 个方向核 $W_1, W_2, W_3, W_4$ 分别与原图卷积得到四幅响应图 $R_1, R_2, R_3, R_4$；对每个像素先取四者中的最大响应 $R_{\max}(x,y) = \max_{k \in \{1..4\}} R_k(x,y)$ 判断是否跨过细线门限 $T$，一旦跨过门限，就按<strong>取得最大响应的核编号 $k^* = \arg\max_k R_k(x,y)$</strong> 将该像素分配给对应的主方向并用不同颜色着色（如下图中红色代表水平 $0^\circ$、绿色代表垂直 $90^\circ$、黄色代表 $-45^\circ$、洋红色代表 $+45^\circ$）：</p>
${cf('b-ch10-1-argmax-fig','ch10-1-four-dir-argmax','集成电路引线键合模板的四方向线检测与 argmax 主方向彩色编码：(a) 输入二值引线模板；(b) 对每个检出像素取 k* = argmax R_k 分配到四个方向之一并赋予红/绿/黄/洋红四色')}
${codeExample('b-ch10-point-line-core', {
  title: '孤立点检测与四方向细线核 argmax 主方向彩色编码',
  matlab: {
    filename: 'point_and_4dir_line_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（提供 label2rgb 伪彩色映射；基础卷积 conv2 无需工具箱）。',
    key: H`W = cat(3, [-1 -1 -1; 2 2 2; -1 -1 -1], [2 -1 -1; -1 2 -1; -1 -1 2], ...
           [-1 2 -1; -1 2 -1; -1 2 -1], [-1 -1 2; -1 2 -1; 2 -1 -1]); % 0°,-45°,90°,+45°
for k = 1:4, R(:,:,k) = conv2(I, W(:,:,k), 'same'); end
[Rmax, dirIdx] = max(R, [], 3);            % 取最大响应幅值与 argmax 主方向编号 (1..4)
dirMap = dirIdx .* (Rmax >= 0.4 * max(Rmax(:))); % 低于门限的背景置 0`,
    full: H`clear; close all;
% 构造含水平、垂直与 ±45° 引线的测试模板（也可替换为 imread 读取的灰度图）
I = zeros(180, 180);
I(30, 25:155) = 1; I(25:155, 30) = 1;
for t = 0:95
    I(45 + t, 50 + t) = 1;                 % -45° 斜线
    I(140 - t, 55 + t) = 1;                % +45° 斜线
end

% 1. 孤立点检测核（8-邻域拉普拉斯）
L = [1 1 1; 1 -8 1; 1 1 1];
I(20, 140) = 1;                            % 添加一个孤立测试亮点
Rp = abs(conv2(I, L, 'same')) >= 7.5;

% 2. 四方向细线核卷积 + argmax 方向着色
W = cat(3, [-1 -1 -1; 2 2 2; -1 -1 -1], ... % 1: 水平 0° (红)
           [-1 2 -1; -1 2 -1; -1 2 -1], ... % 2: 垂直 90° (绿)
           [2 -1 -1; -1 2 -1; -1 -1 2], ... % 3: -45° (黄)
           [-1 -1 2; -1 2 -1; 2 -1 -1]);    % 4: +45° (洋红)
R = zeros([size(I), 4]);
for k = 1:4
    R(:,:,k) = conv2(I, W(:,:,k), 'same');
end
[Rmax, dirIdx] = max(R, [], 3);
dirMap = dirIdx .* (Rmax >= 0.4 * max(Rmax(:)));
cmap = [1 0.25 0.25; 0.2 0.85 0.35; 1 0.85 0.2; 0.9 0.35 0.95];
rgbDir = label2rgb(dirMap, cmap, 'k');

subplot(1, 2, 1); imshow(I);      title('输入细线与孤立点模板');
subplot(1, 2, 2); imshow(rgbDir); title('四方向线核 argmax 彩色编码');`
  },
  python: {
    filename: 'point_and_4dir_line_demo.py',
    env: '依赖 numpy, scipy, matplotlib：pip install numpy scipy matplotlib',
    key: H`kernels = [Wh, Wv, W_m45, W_p45]                     # 水平、垂直、-45°、+45° 四个 3×3 线核
resps = np.stack([convolve2d(I, K, mode='same') for K in kernels], axis=0)
rmax, dir_idx = resps.max(axis=0), resps.argmax(axis=0)  # 最大响应与 argmax 主方向 (0..3)
valid = rmax >= 0.4 * rmax.max()                     # 仅保留超过门限的细线像素`,
    full: H`import numpy as np
from scipy.signal import convolve2d
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.zeros((180, 180), dtype=float)
I[30, 25:155] = 1.0
I[25:155, 30] = 1.0
idx = np.arange(95)
I[45 + idx, 50 + idx] = 1.0   # -45° 斜线
I[140 - idx, 55 + idx] = 1.0  # +45° 斜线

Wh    = np.array([[-1, -1, -1], [ 2,  2,  2], [-1, -1, -1]], dtype=float)
Wv    = np.array([[-1,  2, -1], [-1,  2, -1], [-1,  2, -1]], dtype=float)
W_m45 = np.array([[ 2, -1, -1], [-1,  2, -1], [-1, -1,  2]], dtype=float)
W_p45 = np.array([[-1, -1,  2], [-1,  2, -1], [ 2, -1, -1]], dtype=float)

resps = np.stack([convolve2d(I, K, mode='same', boundary='symm')
                  for K in (Wh, Wv, W_m45, W_p45)], axis=0)
rmax = resps.max(axis=0)
dir_idx = resps.argmax(axis=0)
valid = rmax >= 0.4 * rmax.max()

palette = np.array([[1.0, 0.28, 0.28], [0.22, 0.86, 0.38],
                    [1.0, 0.84, 0.18], [0.90, 0.36, 0.96]])
rgb = np.zeros((*I.shape, 3))
rgb[valid] = palette[dir_idx[valid]]

fig, axes = plt.subplots(1, 2, figsize=(8.8, 4.0))
axes[0].imshow(I, cmap='gray'); axes[0].set_title('输入细线模板'); axes[0].axis('off')
axes[1].imshow(rgb);            axes[1].set_title('四方向 argmax 彩色编码'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}

<h2 data-block-id="b-ch10-1-compass-h2">从四方向细线核到八方向罗盘算子（Kirsch Compass Operators）*</h2>
<p data-block-id="b-ch10-1-compass-p1">刚才的四个细线核横截面都是 <code>[−1, 2, −1]</code>（二阶差分结构），专门针对<strong>两侧暗、中间亮的单像素窄线条</strong>。如果我们想把同样直观的“多方向模板分别卷积 $\to$ 取 $\max$ 得强度、取 $\arg\max$ 定朝向”思路，推广去检测<strong>明暗大片区域交界处的台阶/斜坡边缘</strong>，并把方向分辨率细化到东、南、西、北与四个斜角共 <strong>8 个罗盘方位</strong>，该怎样设计滤波核？</p>
<p data-block-id="b-ch10-1-compass-p2">1971 年提出的 <strong>Kirsch 罗盘算子（Kirsch Compass Operators）</strong>给出了最经典的设计：以一个非对称的 $3 \times 3$ 模板为基准——朝向亮区一侧的 3 个外圈邻居全部赋正权 $+5$，背向暗区一侧的其余 5 个外圈邻居全部赋负权 $-3$，中心置 $0$（核内系数总和 $3\times 5 + 5\times(-3) = 0$，平坦区响应恒为 $0$）；随后<strong>将外圈 8 个系数沿顺时针每次旋转一格（对应每步旋转 $45^\circ$）</strong>，就依次得到指北（N）、西北（NW）、西（W）、西南（SW）、南（S）、东南（SE）、东（E）、东北（NE）全套 8 个方向边缘模板 $K_0, \dots, K_7$：</p>
${formula('b-ch10-1-kirsch-eq',H`M_{\text{Kirsch}}(x,y) = \max_{k \in \{0..7\}} \bigl(K_k * f\bigr)(x,y),\qquad d^*(x,y) = \arg\max_{k \in \{0..7\}} \bigl(K_k * f\bigr)(x,y)`)}
${cf('b-ch10-1-kirsch-fig','ch10-1-kirsch-compass','Kirsch 八方向罗盘算子与建筑图像边缘方向响应：上排为外圈系数每步旋转 45° 生成的 8 个零均值方向核（N ~ NE）；下排为建筑原图、8 核最大响应幅值 M_Kirsch 以及按 argmax 着色的八方向边缘罗盘图')}
<p data-block-id="b-ch10-1-compass-bridge">观察上图下排右图可以看到，圆弧形穹顶沿着顺时针方向呈现出平滑过渡的八色彩虹环，直观标示出了每一段边缘的局部法向方位！不过在每个像素处老老实实做 8 次卷积毕竟开销偏大——下一节我们将看到，借助二维微积分中的<strong>梯度向量合成</strong>，其实只需做<strong>水平与垂直 2 次正交一阶差分卷积</strong>，就能一步算出边缘强度与连续 $360^\circ$ 任意角度的法线方向。</p>
`));

cp('10-1','2','edge-detectors','一阶边缘检测与 Canny 算法','二维梯度向量 · 经典一阶梯度算子对比 · Canny 最优边缘检测',reading(H`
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

cp('10-1','3','log-dog','二阶边缘检测：LoG 与 DoG','Marr-Hildreth 算法 · 卷积结合律与 LoG 墨西哥草帽 · DoG 逼近验证',reading(H`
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

cp('10-1','4','hough','边缘连接与 Hough 变换','斜截式点—线对偶实验 · 极坐标法线方程 · 累加器寻峰与共线线段连接',reading(H`
<p data-block-id="ch10-3-hook">即便经过 Canny 精心检测，真实照片（例如车道线、机场跑道或建筑外立面）提取出的边缘图依然常常被树木遮挡、局部阴影或反光切成断断续续的像素段。如果我们想把共线的边缘点重新认成一条完整的几何直线，最笨的穷举法是从 $n$ 个边缘点里任取两点连成约 $n^2/2$ 条候选直线，再逐一检查其余 $n$ 个点离每条线有多近——计算量高达 $O(n^3)$，几千个边缘点就会慢得难以承受。1962 年保罗·霍夫（Paul Hough）提出的 <strong>Hough 变换（霍夫变换）</strong>用一个极其巧妙的“图像坐标—参数空间对偶投票”思想，把计算复杂度一举降到了与点数成正比的线性级。</p>

<h2 data-block-id="ch10-3-duality">1. 先从最直观的斜截式 $y = kx + b$ 看懂“点—线对偶”</h2>
<p data-block-id="b-29e673ae5007469a">初学者理解 Hough 变换，最容易上手的起点就是中学最熟悉的直线<strong>斜截式方程 $y = kx + b$</strong>。平时我们习惯固定斜率 $k$ 和截距 $b$，让 $(x, y)$ 变动画出图像平面上的一条直线；现在请把视角倒过来——<strong>固定图像里的某一个边缘点 $(x_i, y_i)$，反问“有哪些 $(k, b)$ 组合能让直线穿过这个点”？</strong>以单点 $P_1(2, 2)$ 为例，凡是穿过它的直线都必须满足 $2 = 2k + b$，移项整理即得参数空间 $(k, b)$ 里的线性方程：</p>
${formula('b-ch10-4-kb-duality',H`y_i = k x_i + b \;\Longleftrightarrow\; b = -x_i\,k + y_i`)}
<p data-block-id="b-ch10-4-kb-explain">这个简单的移项揭示了漂亮的<strong>点—线对偶性（Point-Line Duality）</strong>：</p>
<ul data-block-id="b-ch10-4-kb-list">
  <li>图像空间 $(x, y)$ 里<strong>穿过同一个点 $(x_i, y_i)$ 的无穷多条不同斜率直线</strong>，对应参数空间 $(k, b)$ 里的<strong>同一条直线 $b = -x_i k + y_i$</strong>；</li>
  <li>反过来，如果图像空间里有三个边缘点 $(x_1,y_1), (x_2,y_2), (x_3,y_3)$ 恰好<strong>共线</strong>（同处一条真实直线 $y = k^* x + b^*$ 上），那么它们各自在 $(k, b)$ 参数空间里画出的三条直线，就必定<strong>精准相交于同一个公共参数点 $(k^*, b^*)$</strong>！若图像中有两条不同的直线，参数空间里就会出现两个多线交汇的投票高峰。</li>
</ul>
<p data-block-id="b-ch10-4-kb-lab-lead">先别急着背后面的三角函数公式！在下方斜截式交互实验中按顺序点击四个预设场景：① 先看穿过单点 $P_1(2,2)$ 的束线如何随斜率 $k$ 旋转并在右图扫出直线 $b = -2k + 2$；② 再看三个共线点如何在 $(k, b)$ 平面三线交于一点；③ 看两条直线如何形成双交点；④ 最后点击“逼近竖直线”，亲眼看看斜截式会撞上什么麻烦（你也可以直接在左图网格上点击添加或删除测试点）：</p>
${lab('hough-slope-lab','斜截式 y = kx + b 的点—线对偶与参数空间交汇实验','按 ① 单点旋转斜率 k → ② 三共线点交汇 → ③ 双直线双峰 → ④ 逼近竖直线斜率爆炸 四步切换预设（或直接在左图网格点击增删点），直观理解图像点如何变成 (k, b) 参数直线并交汇投票。')}

<h2 data-block-id="b-ch10-4-normal-h2">2. 为什么还要引入极坐标法线式 $\rho = x\cos\theta + y\sin\theta$？</h2>
<p data-block-id="b-8b5c4256b8b54ebd">在上方实验点击第 ④ 个预设“逼近竖直线”时，你已经亲眼看到了斜截式的唯一致命软肋：当图像里的边缘越来越接近竖直（如建筑墙角、电线杆 $x = c$）时，斜率 $k \to \pm\infty$、截距 $b \to \mp\infty$，交点直接飞出了画布之外，计算机根本无法在内存里开辟一张覆盖 $(-\infty, +\infty)$ 的二维数组来统计票数！为了彻底消除“竖直线斜率无穷大”的奇异性，Duda 与 Hart（1972）改用直线的<strong>极坐标法线方程（Normal Representation）</strong>：</p>
${formula('b-6a36903b47ae4d4a',H`\rho = x\cos\theta + y\sin\theta`)}
<p data-block-id="ch10-3-normal-meaning">式中 $\theta$ 是从坐标原点向直线所作垂线（法线）与 $x$ 轴的夹角，$\rho$ 是原点沿该法线到直线的有向距离。这样一换，$\theta \in [-90^\circ, 90^\circ)$、$|\rho| \le \sqrt{M^2 + N^2}$（不超过图像对角线长度）<strong>全部严格有界</strong>！对偶投票的逻辑与刚才的斜截式完全一致，只不过图像空间中的每一个边缘点 $(x_i, y_i)$ 在 $(\theta, \rho)$ 参数平面上画出的轨迹从“直线”变成了一道有界的<strong>正弦曲线</strong>；而图像里共线的若干边缘点画出的多条正弦曲线，依然会在代表那条公共直线的 $(\theta^*, \rho^*)$ 处汇聚相交！</p>
${cf('b-cde0959f0300486a','C10-1-093-00','富含平行与正交直线边缘的建筑场景图像')}

<h2 data-block-id="b-c44310c5a66f4431">3. 离散累加器投票与有限线段提取</h2>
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

