/* 第 10-1 章：点、线与边缘 */
'use strict';

cp('10','0','ch10-intro','图像分割导读','第10-1章 点、线与边缘（导数灰度变化检测与 Hough 直线检测） · 第10-2章 区域分割（阈值与 Otsu、分水岭、区域生长、聚类与语义分割） · 第10-3章 目标检测与实例分割（现代检测/实例分割任务头与病理细胞实例分割）',reading(H`
<p data-block-id="b-ch10-intro-lead">回顾第 2 章到第 9 章，无论是空间滤波、频域复原还是形态学顶帽校正，算法的输入是一幅图像，输出依然是一幅图像（属于低层图像处理）；从<strong>图像分割（Image Segmentation）</strong>开始，我们正式跨入“把像素变成对象”的中层视觉阶段——把整幅像素网格 $R$ 拆分成若干互不重叠、各自连通且内部属性一致的子区域 $R_1, R_2, \ldots, R_n$，从而回答“目标在哪里、边界长什么样”。小到把局部颜色相近的像素聚成紧凑小块的<strong>超像素（Superpixels）</strong>，大到按对象类别逐像素划定归属的<strong>语义分割（Semantic Segmentation）</strong>，本质上都是在做这种区域划分：</p>
<figure data-block-id="b-ch10-1-seg-concept-fig" data-block-kind="object" class="reading-figure"><img data-asset="ch10-1-seg-concept-triple" alt="图像分割区域划分概念三联图：原始桌面场景、SLIC超像素分割与多类别语义分割"><figcaption>图像分割的区域划分概念示例：(a) 原始真实桌面图像 $R$；(b) 超像素分割按局部颜色与空间邻近性将画面拆分为约 180 个紧贴边缘的均匀小块 $R_1,\dots,R_n$；(c) 语义分割按高层对象类别将画面划分为笔记本电脑、水杯、桌面、墙面与电源线五个语义子区域（原图与语义掩膜源自 <a href="https://commons.wikimedia.org/wiki/File:Image-segmentation-example.jpg" target="_blank" rel="noopener">Wikimedia Commons / Martin Thoma</a>，CC0 公有领域）</figcaption></figure>
<p data-block-id="b-ch10-1-cues-lead">怎样让计算机自动完成这种切分？本章按两条互补的技术路线展开：</p>
<ul data-block-id="ch10-1-two-cues">
  <li><strong>路线一：检测灰度的剧烈变化（点、线、边缘与直线）</strong>（第 10-1 章）：先用导数找出灰度剧烈跳变的边缘像素，再从中检测直线等几何结构来锁定目标边界——例如在车头照片中先提取梯度边缘线，再检测出车牌上、下、左、右四条边界直线，四线交汇即可定位出矩形牌照框；</li>
  <li><strong>路线二：按像素灰度或颜色的相似性直接划分区域</strong>（第 10-2 章）：当前景目标与背景的灰度（或颜色）反差鲜明时，无需绕道寻找边界直线，直接依据直方图阈值（或借助空间连通生长、像素颜色聚类）就能一步把目标区域切分出来：</li>
</ul>
<figure data-block-id="b-ch10-1-two-routes-fig" data-block-kind="object" class="reading-figure"><img data-asset="ch10-1-two-routes-examples" alt="图像分割两条技术路线的真实实例对比：上排车头边缘与直线检测定位车牌，下排显微镜血细胞直方图阈值直接分割区域"><figcaption>两条分割路线的真实场景对照：上排对应第 10-1 章“点、线、边缘 → 直线”路线——从实拍车头图像（a）提取梯度边缘线（b），再检测车牌四条边界直线交汇定位出牌照位置（c，原图源自 <a href="https://commons.wikimedia.org/wiki/File:Volkswagen_Golf_Alltrack_(2020)_1X7A0289.jpg" target="_blank" rel="noopener">Wikimedia Commons / Alexander Migl</a>，CC BY-SA 4.0）；下排对应第 10-2 章“区域相似性”路线——针对前景细胞与明亮玻片背景反差鲜明的显微镜血细胞图像（d），直接依据双峰灰度直方图求取 Otsu 最优阈值 $T$（e）一步切分出全部细胞区域（f，原图源自 <a href="https://commons.wikimedia.org/wiki/File:Blood_cells_under_the_microscope_01.jpg" target="_blank" rel="noopener">Wikimedia Commons / Sadia Afrin</a>，CC BY 4.0）</figcaption></figure>

<figure data-block-id="b-ch10-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 332" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第10章图像分割三分支体系总览图">
  <defs>
    <marker id="ch10u-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch10u-arro" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#a8592e"/>
    </marker>
    <marker id="ch10u-arrp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#5b4398"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Top Branch: 10-1 Point, Line, Edge -->
    <rect x="14" y="14" width="198" height="88" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.7"/>
    <text x="113" y="39" font-size="12.8" font-weight="700" fill="#176d67">第 10-1 章 · 点、线与边缘</text>
    <text x="113" y="59" font-size="10.8" fill="#223e37">导数捕捉灰度的剧烈变化</text>
    <text x="113" y="77" font-size="10.1" fill="#466960">提取孤立点、细线与边缘</text>
    <text x="113" y="92" font-size="10.1" fill="#466960">再用 Hough 变换检测直线</text>

    <path d="M212,58 L232,58" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#ch10u-arr)"/>

    <rect x="236" y="14" width="500" height="88" rx="7" fill="#ffffff" stroke="#bdd0c8" stroke-width="1.4"/>
    <text x="486" y="36" font-size="11.5" font-weight="700" fill="#176d67">10-1.1 导数与孤立点、方向线模板 → 10-1.2 一阶梯度与 Canny 边缘检测</text>
    <text x="486" y="56" font-size="10.6" fill="#2b4a43">Roberts / Prewitt / Sobel 梯度 → 高斯平滑 + 沿梯度方向 NMS 细化 + 双阈值滞后追踪</text>
    <line x1="252" y1="67" x2="720" y2="67" stroke="#e2ece8"/>
    <text x="486" y="87" font-size="11" fill="#223e37"><tspan font-weight="700">10-1.3 二阶边缘</tspan>：LoG 墨西哥草帽过零点与 DoG 近似 ｜ <tspan font-weight="700">10-1.4 直线检测</tspan>：Hough 变换参数投票</text>

    <!-- Middle Branch: 10-2 Region Segmentation -->
    <rect x="14" y="118" width="198" height="92" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.7"/>
    <text x="113" y="143" font-size="12.8" font-weight="700" fill="#9c4c27">第 10-2 章 · 区域分割</text>
    <text x="113" y="163" font-size="10.8" fill="#473226">直接输出图像的一个区域</text>
    <text x="113" y="181" font-size="10.1" fill="#6f5344">从灰度阈值与空间连通生长</text>
    <text x="113" y="196" font-size="10.1" fill="#6f5344">到像素聚类、图割与语义分割</text>

    <path d="M212,164 L232,164" fill="none" stroke="#a8592e" stroke-width="1.7" marker-end="url(#ch10u-arro)"/>

    <rect x="236" y="118" width="500" height="92" rx="7" fill="#ffffff" stroke="#e2cfc0" stroke-width="1.4"/>
    <text x="486" y="141" font-size="11.4" font-weight="700" fill="#9c4c27">10-2.1 灰度阈值与 Otsu 最优切分 → 10-2.2 分水岭分割 → 10-2.3 区域生长与分裂合并</text>
    <text x="486" y="161" font-size="10.5" fill="#5e4537">前景背景显著差异图的类间方差最大化 · 粘连目标浸没筑坝切分 · 种子扩张与四叉树并集检验</text>
    <line x1="252" y1="173" x2="720" y2="173" stroke="#eee2d8"/>
    <text x="486" y="194" font-size="10.7" fill="#473226"><tspan font-weight="700" fill="#176d67">10-2.4*</tspan> K-means 像素聚类 ｜ <tspan font-weight="700" fill="#176d67">10-2.5*</tspan> 图割与 GrabCut ｜ <tspan font-weight="700" fill="#176d67">10-2.6*</tspan> 有监督语义分割与 SAM</text>

    <!-- Bottom Branch: 10-3 Object Detection & Instance Segmentation -->
    <rect x="14" y="226" width="198" height="92" rx="7" fill="#f3effa" stroke="#6b52ae" stroke-width="1.7"/>
    <text x="113" y="251" font-size="12.2" font-weight="700" fill="#523a96">第 10-3 章 · 目标检测与实例分割</text>
    <text x="113" y="271" font-size="10.8" fill="#322653">从语义掩膜走向独立个体</text>
    <text x="113" y="289" font-size="10.1" fill="#56477e">现代网络任务头与损失设计</text>
    <text x="113" y="304" font-size="10.1" fill="#56477e">及高密度病理细胞实例分割</text>

    <path d="M212,272 L232,272" fill="none" stroke="#5b4398" stroke-width="1.7" marker-end="url(#ch10u-arrp)"/>

    <rect x="236" y="226" width="500" height="92" rx="7" fill="#ffffff" stroke="#d5cce9" stroke-width="1.4"/>
    <text x="486" y="249" font-size="11.1" font-weight="700" fill="#523a96">10-3.1* 问题与路线总览 → 10-3.2* R-CNN 两阶段演进 ｜ 10-3.3* YOLO 单阶段演进</text>
    <text x="486" y="269" font-size="10.3" fill="#433666">RPN / RoIAlign 与类解耦掩膜头 · 双向金字塔 / 解耦无锚框 / 免 NMS 双分配与原型分割头</text>
    <line x1="252" y1="281" x2="720" y2="281" stroke="#e6e0f3"/>
    <text x="486" y="302" font-size="10.5" fill="#322653"><tspan font-weight="700" fill="#523a96">10-3.4*</tspan> DETR 集合预测与 Mask2Former ｜ <tspan font-weight="700" fill="#523a96">10-3.5*</tspan> 病理实例分割三大路线（HoVer / Cellpose / CellSAM）</text>
  </g>
</svg>
<figcaption>第 10 章图像分割与目标实例解析全貌：第 10-1 章借导数检测点、线、边缘与直线；第 10-2 章按区域属性做经典分割与语义分割；第 10-3 章延伸解读现代目标检测、实例分割与病理细胞实例分割的任务头设计</figcaption>
</figure>

<h2 data-block-id="b-ch10-intro-story">三条分支路线各自解决什么工程问题？</h2>
<p data-block-id="b-ch10-intro-p1"><strong>第一分支（第 10-1 章 点、线与边缘）</strong>从“导数能够检测出灰度的变化”这一基本事实出发——图像中灰度发生剧烈变化的位置恰恰对应于孤立点、线与边缘，导数正是检测这些局部模式的基础。<a href="#point-line">10-1.1 节</a>先厘清一阶与二阶导数在灰阶变化剖面上的响应特点，给出孤立点检测核与四方向细线检测核；<a href="#edge-detectors">10-1.2 节</a>展开 Roberts、Prewitt、Sobel 一阶梯度检测，并引出融合高斯平滑、沿梯度方向非极大值抑制（NMS）与高低双阈值滞后连接的 <strong>Canny 边缘检测算法</strong>；<a href="#log-dog">10-1.3 节</a>介绍“先高斯平滑再找二阶零交叉”的 <strong>LoG 与 DoG</strong> 体系；<a href="#hough">10-1.4 节</a>进一步通过斜截式与极坐标法线式 <strong>Hough 变换</strong>在参数空间投票寻峰，检测图像中的几何直线。</p>
<p data-block-id="b-ch10-2-intro-p1"><strong>第二分支（第 10-2 章 区域分割）</strong>直接输出图像的一个区域：我们从最简单的阈值法来区分前景与背景灰度差异明显的图像开始（<a href="#thresholding">10-2.1 节</a>），通过 <strong>Otsu 最大类间方差法</strong>寻求数学意义上的最优切分；当多个目标彼此挨擦粘连时，<a href="#watershed">10-2.2 节</a>利用<strong>分水岭算法</strong>在粘连处筑坝切开；<a href="#region-growing">10-2.3 节</a>结合空间邻接关系实现种子<strong>区域生长与四叉树分裂合并</strong>；进一步到了彩色图像（<a href="#clustering-segmentation">10-2.4 节</a>），我们简单地将像素的 RGB 视作特征，就可以开始使用 <strong>K-means</strong> 这样经典的机器学习算法实现图像分割；选读拓展则延伸至交互式图割 <strong>GrabCut</strong>（<a href="#graph-segmentation">10-2.5 节</a>）与以 U-Net、<strong>SAM</strong> 为代表的有监督语义分割与分割大模型（<a href="#supervised-sam-segmentation">10-2.6 节</a>）。</p>
<p data-block-id="b-ch10-3-intro-p1"><strong>第三分支（第 10-3 章 目标检测与实例分割，高阶延伸选读）</strong>承接 10-2.6 节的语义分割与 SAM，聚焦“无需人工点击提示，网络如何自动定位并切分同类别的不同个体”，按技术路线脉络分五节循序展开：<a href="#detection-instance-basics">10-3.1 节</a>从粘连同类个体切入，梳理全章四大技术路线并讲透框回归（IoU $\to$ GIoU）与 NMS 去重的几何本质；<a href="#rcnn-two-stage-evolution">10-3.2 节</a>独立剖析两阶段 <strong>R-CNN 系列</strong>（<code>R-CNN → Fast → Faster [RPN] → Mask R-CNN [RoIAlign]</code>）的四代破局演进；<a href="#yolo-one-stage-evolution">10-3.3 节</a>独立梳理单阶段实时 <strong>YOLO 系列</strong>从网格直出、双向多尺度金字塔、解耦无锚框头到免 NMS 端到端及 <strong>YOLACT / YOLO-Seg</strong> 原型线性组合实例分割的五代跃迁；<a href="#vit-detr-query-heads">10-3.4 节</a>解析基于 Transformer 查询与匈牙利一对一匹配的集合预测范式（<strong>DETR / Deformable / RT-DETR</strong> 与 <strong>Mask2Former</strong>）；<a href="#pathology-instance-segmentation">10-3.5 节</a>归纳高密度<strong>病理与显微细胞实例分割</strong>的三大破局路线（质心距离断崖 <strong>HoVer-Net / HoVer-NeXt / Cerberus / CellViT</strong>、拓扑热扩散流场 <strong>Cellpose</strong> 与自动框提示基础模型 <strong>CellSAM</strong>）。</p>

<h2 data-block-id="b-ch10-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch10-goal-1">理解一阶与二阶导数在斜坡、台阶、孤立点与细线上的响应差异，掌握 Roberts、Prewitt、Sobel 一阶梯度算子构造及梯度幅值与法线方向计算（明确梯度方向与边缘走向互相垂直）。</li>
  <li data-block-id="b-ch10-goal-2">全面掌握 Canny 边缘检测的三条准则与完整四步流程（高斯平滑、梯度幅值与方向、沿梯度方向的非极大值抑制 NMS、高低双阈值 8-连通滞后连接）。</li>
  <li data-block-id="b-ch10-goal-3">理解直线的斜截式对偶困境与极坐标法线式 $\rho = x\cos\theta + y\sin\theta$ Hough 变换检测直线的投票原理，了解 LoG 零交叉边缘定位与 DoG 近似的思想。</li>
  <li data-block-id="b-ch10-2-goal-1">掌握基础全局迭代阈值法与 Otsu 最大类间方差准则 $\sigma_B^2(T) = \omega_0\omega_1(\mu_0-\mu_1)^2$，理解噪声与光照变化对阈值分割的影响及平滑预处理、局部阈值的应对思路。</li>
  <li data-block-id="b-ch10-2-goal-2">理解分水岭浸没水位上升时的筑坝条件、种子区域生长与四叉树分裂合并规则，以及将像素 RGB 视作特征向量的 K-means 聚类分割思想。</li>
  <li data-block-id="b-ch10-3-goal-1">（延伸选读）理解现代目标检测与实例分割的核心任务头与损失演进：GIoU/DIoU 框损失与 Focal Loss、Mask R-CNN 的 RoIAlign 与类解耦掩膜头、YOLO 解耦头与原型线性组合、DETR/Mask2Former 匈牙利集合匹配，以及病理细胞实例分割中 HoVer 距离梯度场与 Cellpose 拓扑流场的设计逻辑。</li>
</ul>

<h2 data-block-id="b-ch10-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch10-qp-list">
  <li><strong>一阶梯度算子与先平滑原则</strong>：Roberts（$2\times 2$ 对角差分）、Prewitt、Sobel（中心行/列加权 $2$ 兼顾切向平滑）求偏导 $G_x, G_y$ 并合成梯度幅值 $G=\sqrt{G_x^2+G_y^2}$；一阶差分对噪点敏感，工程上常先平滑降噪再求梯度。<a class="qp-ref" href="#edge-detectors">10-1.2 节</a></li>
  <li><strong>Canny 四步流程与两大机制避坑</strong>：① 高斯平滑 $\to$ ② 求梯度幅值与方向 $\to$ ③ <strong>非极大值抑制（NMS）</strong>：必须<strong>仅沿梯度方向与前后两邻点比较</strong>（<strong>不可与整个 $3\times 3$ 邻域最大值比较</strong>，否则会沿边缘切向误断线条）$\to$ ④ <strong>双阈值滞后连接</strong>：强边缘（$\ge T_H$）无条件保留，弱边缘（$T_L \le M \lt T_H$）<strong>仅当经 8-连通路径连到强边缘时保留</strong>。<a class="qp-ref" href="#edge-detectors">10-1.2 节</a></li>
  <li><strong>二阶 LoG / DoG 与 Hough 直线检测</strong>：$\nabla^2(G_\sigma*f)=(\nabla^2 G_\sigma)*f$（墨西哥草帽核），常用双高斯差 <strong>DoG</strong> 高效近似，零交叉定位需检查相对邻域异号且幅值差超门限；Hough 变换改用有界极坐标法线式 $\rho=x\cos\theta+y\sin\theta$ 避免竖直线斜率无穷大，共线点在 $(\theta,\rho)$ 累加器中交汇成峰从而检出直线。<a class="qp-ref" href="#log-dog">10-1.3 节</a><a class="qp-ref" href="#hough">10-1.4 节</a></li>
  <li><strong>Otsu 阈值准则、平滑预处理与局部阈值</strong>：Otsu <strong>仅需灰度直方图即可计算</strong>，准则是<strong>最大化类间方差 $\sigma_B^2(k)$（等价于最小化类内方差）</strong>；强高斯噪声下先做空间平滑反而能使宽缓单峰直方图重新裂变为尖锐双峰（说明<strong>空间平滑并不总会使灰度直方图变得更平滑</strong>）；<strong>非均匀光照或阴影文档</strong>须改用<strong>局部自适应阈值</strong>。<a class="qp-ref" href="#thresholding">10-2.1 节</a></li>
  <li><strong>分水岭筑坝条件与区域生长/分裂合并</strong>：浸没升水位时，<strong>仅当两个不同的已有集水盆地即将相遇合并时</strong>才构筑堤坝；切分粘连圆盘常对前景内部欧氏距离取负号并配合填谷标记抑制过分割；四叉树相邻块合并必须检验<strong>并集 $R_j \cup R_k$ 整体</strong>是否满足均匀性谓词。<a class="qp-ref" href="#watershed">10-2.2 节</a><a class="qp-ref" href="#region-growing">10-2.3 节</a></li>
  <li><strong>像素 RGB 特征与 K-means 聚类分割</strong>：将每个像素的颜色值（如 $(R,G,B)$）视作特征空间中的样本点，即可直接运用 K-means 迭代“按最近均值中心归类 $\to$ 重算各簇均值”完成区域聚类分割（需预先指定簇数 $K$）。<a class="qp-ref" href="#clustering-segmentation">10-2.4 节</a></li>
  <li><strong>目标检测与实例分割任务头演进（延伸）</strong>：两阶段 <strong>Mask R-CNN</strong> 用双线性插值 <code>RoIAlign</code> 与类解耦 $K\times m\times m$ Sigmoid BCE 掩膜头精准抠图；单阶段 <strong>YOLO / YOLO-Seg</strong> 采用分类回归双支路解耦头并以“$32$ 张全图原型 $\times$ $32$ 维框系数”高速组装实例掩膜；<strong>DETR / Mask2Former</strong> 以可学习查询配合二分图匈牙利一对一匹配损失免除手工 NMS；高密度<strong>病理与细胞分割</strong>则弃用重叠严重的外接框，以质心距离梯度断崖（HoVer-Net）、三分类 BCB 图（HoVer-NeXt）、掩膜内热扩散拓扑流场（Cellpose）或 DETR 自动框提示赋能 SAM（CellSAM）实现密集个体分离。<a class="qp-ref" href="#detection-instance-basics">10-3.1～10-3.4 节</a></li>
</ul>
`));

cp('10-1','1','point-line','孤立点与线检测','重新认识导数与零和滤波核 · 一维与二维导数地形 · 孤立点与四方向线检测核',reading(H`
<h2 data-block-id="b-c0d121579081490a">重新认识导数与滤波</h2>
<p data-block-id="b-01771837cfac42ac">沿着一条水平扫描线穿过图像中的不同目标，像素灰度随坐标起伏构成一维剖面。常见的局部结构可归纳为渐变过渡的<strong>斜坡边缘（Ramp）</strong>、<strong>孤立点（Isolated Point）</strong>、两侧暗中间亮的窄<strong>细线（Line）</strong>以及瞬间跳变的<strong>台阶边缘（Step）</strong>。对比一阶差分 $\Delta f(x) = f(x+1) - f(x)$ 与二阶差分 $\Delta^2 f(x) = f(x+1) + f(x-1) - 2f(x)$ 在这些剖面上的表现，可以清楚看到两者的特性差异：</p>
<ul data-block-id="ch10-1-deriv-compare">
  <li>在<strong>平坦灰度区</strong>，一阶导数与二阶导数恒为 $0$；</li>
  <li>在<strong>斜坡与台阶边缘</strong>上，一阶导数在整个斜坡段都持续非零（形成一条较宽的响应带），用于判断边缘是否存在及其强弱；二阶导数仅在斜坡起点和终点（或台阶两侧）产生一正一负的<strong>双峰脉冲</strong>，两峰连线中间穿过零点（<strong>零交叉，Zero-crossing</strong>），便于精确定位边缘中心；</li>
  <li>对于<strong>孤立点与窄细线</strong>，二阶导数把两侧符号相反的差分叠加在一起（例如下图孤立亮点处一阶导为 $+6/-6$，二阶导则达到 $-12$），响应比一阶导数强烈得多，但同时也对高频随机噪声更加敏感。</li>
</ul>
${cf('b-ch10-1-deriv-1d-fig','ch10-1-deriv-1d-profile','一维灰度扫描线剖面上一阶导数与二阶导数的响应特性对比：(a) 课本包含渐变斜坡、孤立亮点、平坦段、细线与台阶边缘的二维图像及扫描线差分数值；(b) 原剖面 f(x)、一阶差分 Δf 与二阶差分 Δ²f 的对齐波形')}
${disclosure('延伸观察：从一维剖面到二维边缘的偏导数与拉普拉斯三维地形',H`
<p data-block-id="b-ch10-1-2d-terrain-lead">看懂了一维扫描线上的起伏规律，再把视线放到二维图像平面 $f(x,y)$ 上：当一条边缘呈斜向（如 $30^\circ$）或弯曲圆弧时，沿横向与纵向求一阶偏导 $\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}$、二阶偏导 $\frac{\partial^2 f}{\partial x^2}, \frac{\partial^2 f}{\partial y^2}$ 以及各向同性的拉普拉斯 $\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}$，各自会长成怎样的三维曲面？在下方实验中切换 $30^\circ$ 倾斜边缘与经典几何边缘观察联动三维地形：</p>
${lab('deriv-2d-terrain-lab','二维边缘的一阶偏导、二阶偏导与拉普拉斯联动三维地形','切换 30° 倾斜边缘、圆盘边缘与方块细线亮点图案；按住任意一幅三维地形图拖拽即可联动旋转全部六个三维曲面（暖橙代表正响应峰，冷蓝代表负响应谷，虚线框标示零基准面）。')}
`,'b-ch10-1-2d-terrain-disc')}
<p data-block-id="b-ch10-1-rethink-filter">在动手构造具体的点、线检测模板之前，不妨退后一步，<strong>从空间滤波的视角重新审视这些导数算子</strong>。回顾一阶差分核 $\begin{bmatrix}-1 & 1\end{bmatrix}$、二阶差分核 $\begin{bmatrix}-1 & 2 & -1\end{bmatrix}$ 以及第 3-2 章的拉普拉斯核，它们有一个共同特征：<strong>核内所有系数之和严格等于 $0$</strong>（$\sum_{s,t} w(s,t) = 0$）。在零和条件下，空间滤波（无论是相关还是卷积，每个窗口位置做的都是权重与局部像素的<strong>点积</strong> $\sum w_i f_i$）呈现出一种极其直观的物理含义：</p>
<ul>
  <li data-block-id="b-ch10-1-rethink-b1">在任何灰度恒定的平坦区域（$f_i \equiv c$），正负系数完全抵消，点积输出恒为 $0$；</li>
  <li data-block-id="b-ch10-1-rethink-b2">要想让点积产生<strong>高正值响应</strong>，图像局部窗口里<strong>亮的像素（大数值）必须恰好对准核里的正系数，暗的像素（小数值）必须恰好对准核里的负系数</strong>！</li>
</ul>
<p data-block-id="b-ch10-1-rethink-p2">换句话说，<strong>如果把零和滤波核里的正数涂成亮色、负数涂成暗色，滤波核本身就长成了一幅微缩的“目标明暗外观图”；空间滤波的本质，就是在图像中逐点匹配与核外观相似的明暗模式</strong>（如下图所示）。理解了这一点，接下来用拉普拉斯核检测孤立点、用方向核检测指定走向的细线，就变得再自然不过了：</p>
<figure data-block-id="b-ch10-1-kernel-pattern-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 650 148" style="width:100%;max-width:636px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="零和导数核的明暗外观与图像局部模式点积匹配示意图">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
      <!-- 1. [-1, +1] edge matcher -->
      <text x="104" y="24" font-size="11.5" font-weight="700" fill="#1c3039">① 一阶差分核 [−1, +1]</text>
      <rect x="52" y="46" width="48" height="48" fill="#23312d" stroke="#6c7d76" stroke-width="1.2"/>
      <text x="76" y="75" font-size="14" font-weight="700" fill="#f1f5f3">−1</text>
      <rect x="100" y="46" width="48" height="48" fill="#f8faf9" stroke="#6c7d76" stroke-width="1.2"/>
      <text x="124" y="75" font-size="14" font-weight="700" fill="#166534">+1</text>
      <text x="100" y="116" font-size="10.8" fill="#35524a">左暗右亮 → 匹配竖直边缘</text>
      <text x="100" y="133" font-size="10" fill="#647a72">(系数和 = −1 + 1 = 0)</text>

      <line x1="206" y1="18" x2="206" y2="134" stroke="#dce4de" stroke-width="1.2"/>

      <!-- 2. [-1, +2, -1] bright line profile matcher -->
      <text x="322" y="24" font-size="11.5" font-weight="700" fill="#1c3039">② 二阶差分核 [−1, +2, −1]</text>
      <rect x="253" y="46" width="44" height="48" fill="#23312d" stroke="#6c7d76" stroke-width="1.2"/>
      <text x="275" y="75" font-size="13.5" font-weight="700" fill="#f1f5f3">−1</text>
      <rect x="297" y="46" width="44" height="48" fill="#ffffff" stroke="#166534" stroke-width="1.4"/>
      <text x="319" y="75" font-size="13.5" font-weight="700" fill="#166534">+2</text>
      <rect x="341" y="46" width="44" height="48" fill="#23312d" stroke="#6c7d76" stroke-width="1.2"/>
      <text x="363" y="75" font-size="13.5" font-weight="700" fill="#f1f5f3">−1</text>
      <text x="320" y="116" font-size="10.8" fill="#35524a">两暗夹一亮 → 匹配窄亮细线</text>
      <text x="320" y="133" font-size="10" fill="#647a72">(系数和 = −1 + 2 − 1 = 0)</text>

      <line x1="432" y1="18" x2="432" y2="134" stroke="#dce4de" stroke-width="1.2"/>

      <!-- 3. 3x3 isolated bright point Laplacian matcher -->
      <text x="542" y="24" font-size="11.5" font-weight="700" fill="#1c3039">③ 3×3 拉普拉斯核（中心正）</text>
      ${(() => {
        const ox = 497, oy = 34, cs = 26;
        const vals = [-1,-1,-1, -1,8,-1, -1,-1,-1];
        let s = '';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const v = vals[r * 3 + c], x = ox + c * cs, y = oy + r * cs;
            const bright = v > 0;
            s += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${bright ? '#ffffff' : '#23312d'}" stroke="${bright ? '#166534' : '#6c7d76'}" stroke-width="${bright ? '1.4' : '1.0'}"/>`;
            s += `<text x="${x + cs/2}" y="${y + cs/2 + 4.2}" font-size="11.5" font-weight="700" fill="${bright ? '#166534' : '#f1f5f3'}">${bright ? '+8' : '−1'}</text>`;
          }
        }
        return s;
      })()}
      <text x="542" y="128" font-size="10.8" fill="#35524a">四周暗中心亮 → 匹配孤立亮点</text>
    </g>
  </svg>
  <figcaption>把零和导数核按正（亮白）、负（深暗）填上背景明暗色后，每个滤波核本身就是待检测结构的微缩模板：点积滤波高响应点即图像中与核外观最匹配的模式</figcaption>
</figure>

<h2 data-block-id="b-ch10-1-noise-sens-h2">导数对噪声的敏感性</h2>
<p data-block-id="b-ch10-1-noise-sens-p1">在正式将上述导数核用于实际图像之前，还必须警惕微分运算的一项天然代价——<strong>导数对高频噪声极其敏感，且导数阶数越高敏感性越剧烈</strong>。观察下方课本与课件中的经典实验：最左列是一条原本平滑干净的渐变斜坡边缘，由上至下依次叠加标准差为 $\sigma = 0,\; 0.1,\; 1.0,\; 10.0$ 的零均值高斯噪声：</p>
${cf('b-ch10-1-noise-sens-fig','ch10-1-deriv-noise-sensitivity','导数对随机噪声的敏感性对比：从上到下依次向斜坡边缘叠加 σ = 0、0.1、1.0、10.0 的高斯噪声；早在 σ = 0.1（左图肉眼几乎看不出噪声）时，右列二阶导数的正负双脉冲便已被杂峰严重淹没，到 σ = 10.0 时连中列一阶导数也彻底淹没在随机噪声中')}
<p data-block-id="b-ch10-1-noise-sens-p2">结果令人警醒：在第二行 $\sigma = 0.1$ 时，左列的灰度图像与剖面曲线在肉眼看来几乎完美无瑕，然而右列<strong>二阶导数</strong>在斜坡两端的真实双脉冲已经被剧烈跳动的随机毛刺淹没；当噪声增大到 $\sigma = 1.0$ 和 $10.0$ 时，二阶导数彻底沦为无序杂波，中列的<strong>一阶导数</strong>方波也逐步被噪声吞噬。原因很直观：随机噪声在相邻像素之间上下乱跳，一阶差分把两个独立噪声项相减使噪声方差翻倍，二阶差分 $f(x+1)+f(x-1)-2f(x)$ 则进一步将噪声幅度急剧放大（方差放大至单像素噪声的 $6$ 倍）！<strong>因此在工程实践中，对含噪图像求导检测点、线或边缘之前，通常必须先做一次平滑滤波来压制噪声。</strong>在下方实验中对标准边缘逐步调大噪声强度，亲自观察一阶导数与二阶导数波形的恶化速度：</p>
${lab('deriv-noise-1d-lab','标准边缘加噪后的一阶导数与二阶导数变化实验','切换平滑斜坡边缘与陡峭台阶边缘，从 0 逐步调大高斯噪声标准差 σ，同步观察含噪边缘条带及灰度剖面 f(x)、一阶导数 Δf(x) 与二阶导数 Δ²f(x)（虚线为无噪理想参考波形）。')}

<h2 data-block-id="b-8594bf007eb94424">孤立点检测与四方向线检测核</h2>
<p data-block-id="b-2b3ef427dd324f93">有了以上关于导数与滤波的铺垫，我们就可以从最简单的模式——<strong>孤立点</strong>开始了。检测孤立点直接使用如下所示各向同性的 $3\times 3$ 拉普拉斯核（中心为 $+8$、周围 8 邻域全为 $-1$），并对滤波响应的绝对值设置门限 $|R(x,y)| \ge T$：</p>
<figure data-block-id="b-ch10-1-point-kernel-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 240 138" style="width:100%;max-width:228px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="中心为+8、周围8邻域为-1的3x3孤立点检测拉普拉斯核">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
      ${(() => {
        const ox = 73, oy = 14, cs = 31;
        const vals = [-1,-1,-1, -1,8,-1, -1,-1,-1];
        let s = '';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const v = vals[r * 3 + c], x = ox + c * cs, y = oy + r * cs;
            const isPos = v > 0;
            s += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${isPos ? '#ffffff' : '#23312d'}" stroke="${isPos ? '#166534' : '#6c7d76'}" stroke-width="${isPos ? '1.4' : '0.95'}"/>`;
            s += `<text x="${x + cs/2}" y="${y + cs/2 + 4.5}" font-size="13" font-weight="700" fill="${isPos ? '#166534' : '#eef3f0'}">${isPos ? '+8' : '−1'}</text>`;
          }
        }
        s += `<text x="120" y="${oy + 3*cs + 20}" font-size="11.5" font-weight="700" fill="#1c3039">孤立点检测拉普拉斯核</text>`;
        return s;
      })()}
    </g>
  </svg>
  <figcaption>各向同性 3×3 拉普拉斯点检测核（中心 +8，周围八邻域均为 −1，系数总和为 0）</figcaption>
</figure>
<p data-block-id="b-ch10-1-turbine-p">在均匀或平缓过渡的区域中，核内系数之和为 $0$ 故响应接近于 $0$；唯有极小尺寸的孤立缺陷（如涡轮叶片 X 射线片右上方的微小气孔）与核“中心独异、四周一致”的外观高度吻合，在拉普拉斯响应图中激发出突出的极值尖峰，再经阈值化即可准确定位：</p>
${cf('b-3c1b37e86597464c','ch10-1-turbine-point-triple','利用拉普拉斯响应与阈值检测涡轮叶片 X 射线图像中的孤立气孔缺陷：(a) 含气孔缺陷的涡轮叶片 X 射线原图；(b) 拉普拉斯滤波响应图；(c) 按 |R(x,y)| ≥ T 阈值处理后检出的单个孤立气孔点（箭头所指处）')}
<p data-block-id="b-267abf34aecb4d1a">同样的明暗模板匹配思想立刻可以推广到检测特定朝向的单像素宽<strong>细线</strong>：只需沿着目标直线穿过的三个格子赋予正权重 $+2$（亮），在两侧其余六个格子赋予负权重 $-1$（暗），使核内系数总和仍为 $0$。给下方水平、$+45^\circ$、垂直、$-45^\circ$ 四组 $3 \times 3$ 线检测核填上对应的亮暗底色，一眼就能看出它们各自在图像中搜寻哪一种走向的亮细线：</p>
<figure data-block-id="b-ch10-line-kernels" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 656 156" style="width:100%;max-width:642px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="带亮暗背景色对照的四方向3x3细线检测核：水平、+45度、垂直与-45度">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
      ${[
        ['W_水平（0° 水平亮线）', [-1,-1,-1, 2,2,2, -1,-1,-1]],
        ['W_+45°（+45° 斜亮线）', [-1,-1,2, -1,2,-1, 2,-1,-1]],
        ['W_垂直（90° 垂直亮线）', [-1,2,-1, -1,2,-1, -1,2,-1]],
        ['W_−45°（−45° 斜亮线）', [2,-1,-1, -1,2,-1, -1,-1,2]]
      ].map(([lbl, g], idx) => {
        const ox = 32 + idx * 158, oy = 18, cs = 31;
        let s = '';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const v = g[r * 3 + c], x = ox + c * cs, y = oy + r * cs;
            const isPos = v > 0;
            const fill = isPos ? '#ffffff' : '#23312d';
            const stroke = isPos ? '#166534' : '#6c7d76';
            const sw = isPos ? '1.3' : '0.95';
            const tcol = isPos ? '#166534' : '#eef3f0';
            const txt = isPos ? '+2' : '−1';
            s += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
            s += `<text x="${x + cs/2}" y="${y + cs/2 + 4.5}" font-size="13" font-weight="700" fill="${tcol}">${txt}</text>`;
          }
        }
        s += `<text x="${ox + 1.5*cs}" y="${oy + 3*cs + 22}" font-size="11.5" font-weight="700" fill="#1c3039">${lbl}</text>`;
        return s;
      }).join('')}
    </g>
  </svg>
  <figcaption>四方向 3×3 细线检测核（数值背后按正值亮白、负值深暗填色）：每个核内系数之和均为 0，平坦区域响应恒为 0，仅在与亮白“+2”条带走向一致的亮细线上产生强正响应</figcaption>
</figure>
<p data-block-id="b-ch10-1-argmax-lead">当图像（如下方集成电路芯片的引线键合模板）中同时包含不同朝向的细线时，我们还可以让这四个核互相“竞争”，在超过响应门限的像素处根据胜出的优胜核涂上不同的颜色（如下图中红色代表水平 $0^\circ$、绿色代表垂直 $90^\circ$、黄色代表 $-45^\circ$、洋红色代表 $+45^\circ$）：</p>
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

% 1. 孤立点检测核（中心 +8 拉普拉斯）
L = [-1 -1 -1; -1 8 -1; -1 -1 -1];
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
<p data-block-id="b-ch10-1-compass-p1">刚才的四个细线核横截面都是 <code>[−1, 2, −1]</code>（二阶差分结构），专门针对<strong>两侧暗、中间亮的单像素窄线条</strong>。如果我们想把同样的多模板竞争思路推广去检测<strong>明暗区域交界处的台阶或斜坡边缘</strong>，并把方向细化到东、南、西、北与四个斜角共 <strong>8 个罗盘方位</strong>，该怎样设计滤波核？</p>
<p data-block-id="b-ch10-1-compass-p2">1971 年提出的 <strong>Kirsch 罗盘算子（Kirsch Compass Operators）</strong>将外圈系数每次顺时针旋转一格（每步 $45^\circ$），构造出如下图所示的指北（N）至东北（NE）共 8 个零和方向模板 $K_0, \dots, K_7$，对每个像素取最大响应与优胜方向：</p>
${formula('b-ch10-1-kirsch-eq',H`M_{\text{Kirsch}}(x,y) = \max_{k \in \{0..7\}} \bigl(K_k * f\bigr)(x,y),\qquad d^*(x,y) = \arg\max_{k \in \{0..7\}} \bigl(K_k * f\bigr)(x,y)`)}
${cf('b-ch10-1-kirsch-fig','ch10-1-kirsch-compass','Kirsch 八方向罗盘算子与建筑图像边缘方向响应：(a) 外圈系数每步旋转 45° 生成的 8 个零和方向核（N ~ NE）；(b) 建筑原图与 8 核最大响应幅值 M_Kirsch；(c) 按优胜核着色的八方向边缘罗盘图')}
<p data-block-id="b-ch10-1-compass-bridge">我们已经讨论了四方向和八方向的检测模板，这本质上是一种按离散角度<strong>近似枚举</strong>的方法。下一节我们将看到，通过将两个正交方向的导数组成<strong>梯度（Gradient）</strong>，只需两次滤波就可以实现连续任意方向的边缘检测。</p>
`));

cp('10-1','2','edge-detectors','一阶边缘检测与 Canny 算法','二维梯度向量合成 · 离散梯度算子 · 一阶边缘检测四步流程 · Canny 算法',reading(H`
<p data-block-id="ch10-2-first-hook">孤立点与单像素细线在自然图像中只是少数特殊结构，场景中最普遍、承载绝大多数物体轮廓信息的是不同灰度区域之间的交界——<strong>边缘（Edge）</strong>。由于光学聚焦、物体曲面遮挡和离散采样，真实图像中的边缘几乎都是跨越若干像素的<strong>斜坡过渡带（Ramp Edge）</strong>。一阶导数在斜坡段持续产生显著极值，对噪声的敏感度远低于二阶导数，因此成为边缘检测最核心的基础路线。</p>

<h2 data-block-id="b-7d4a7eaeb9334d51">1. 二维梯度向量与边缘法向关系</h2>
<p data-block-id="b-48933804ee624b83">在二维连续图像 $f(x,y)$ 中，描述每个位置灰度局部变化率与变化方向的主力工具是<strong>梯度向量（Gradient）</strong>：</p>
${formula('b-3fe0a68a161f4787',H`\nabla f = \begin{bmatrix} g_x \\ g_y \end{bmatrix} = \begin{bmatrix} \partial f / \partial x \\ \partial f / \partial y \end{bmatrix},\qquad M(x,y) = \sqrt{g_x^2 + g_y^2},\qquad \alpha(x,y) = \operatorname{atan2}(g_y, g_x)`)}
<p data-block-id="b-ch10-1-synth-lead">为什么两个一维方向导数就能拼出指向任意角度的二维梯度？在每个像素处，水平偏导数 $g_x$ 单独度量“沿水平方向从左往右变亮了多少”（一个纯水平分量矢量），垂直偏导数 $g_y$ 单独度量“沿垂直方向从上往下变亮了多少”（一个纯垂直分量矢量）；将这两个互相正交的分量按矢量平行四边形法则合成为 $\nabla f = [g_x, g_y]^T$，便自然指向该点灰度增长最快的二维方向。在下方柯达鹦鹉喙部局部图上依次点击右侧三个标签卡片，对比观察水平导数、垂直导数与合成后的二维梯度向量场：</p>
${lab('gradient-synthesis-lab','从水平与垂直导数合成二维梯度向量','左侧为柯达鹦鹉喙部局部灰度图，右侧通过标签卡片依次切换水平导数 gₓ、垂直导数 gᵧ（均以 0 为 127 中灰并叠加对应方向箭头）及合成后的二维梯度向量场 ∇f = [gₓ, gᵧ]ᵀ，点击任意像素可查看两正交分量的矢量合成关系。')}
<p data-block-id="b-ch10-1-quiver-lead">看清“两正交导数合成梯度向量”的机理后，我们再把梯度向量场与梯度幅值图铺回完整的自然与建筑图像上，重点观察<strong>物体边缘走向与梯度场朝向的几何关系</strong>，以及局部边缘处梯度幅值的三维山脊形态：</p>
${lab('gradient-quiver-lab','图像梯度向量场与梯度幅值地形观察','在柯达标准鹦鹉图等图像上点击或拖动琥珀色方框移动 26×26 局部区域，上排观察梯度箭头朝向与边缘走向的正交关系，下排对照全图梯度幅值灰度图与局部梯度幅值三维山脊地形。')}
<p data-block-id="ch10-1-grad-dir">放大观察上方鹦鹉喙部与头部弧形边缘上的红色小箭头，可以归纳出两条核心几何性质：第一，<strong>梯度模值（幅值）$M(x,y)$</strong>（工程上有时用 $|g_x| + |g_y|$ 近似以加速计算）反映局部边缘强弱——平坦羽毛或背景内部几乎没有箭头，越是明暗反差剧烈的交界处模值越大，且具有旋转不变性；第二，所有梯度小箭头都<strong>由暗侧穿出边界指向亮侧</strong>，即梯度角 $\alpha(x,y)$ 指向灰度增长最快的<strong>法线方向</strong>，总是与边缘本身的切线走向<strong>互相垂直（相差 $90^\circ$）</strong>。例如一条竖直的左暗右亮边界，边缘走向是竖直的，而梯度向量水平向右（$g_x \gt 0, g_y = 0$）。</p>

<h2 data-block-id="b-ch10-1-grad-ops-h2">2. 离散梯度算子</h2>
<p data-block-id="b-b88b96785e954cda">在离散数字图像中，近似计算水平与垂直偏导分量 $(g_x, g_y)$ 的空间滤波核统称为<strong>离散梯度算子（Gradient Operators）</strong>。从最朴素的相邻像素作差到兼顾局部平滑的 $3\times 3$ 模板，最经典的四组梯度算子依次递进如下：</p>
<ul data-block-id="b-ch10-1-grad-ops-list">
  <li><strong>水平/垂直简单差分算子（$1\times 2$ 与 $2\times 1$）</strong>：直接取同一行左右相邻两像素或同一列上下相邻两像素相减，计算最简，但完全没有跨行或跨列平均，抗噪能力最弱；</li>
  <li><strong>Roberts 交叉梯度算子（$2\times 2$）</strong>：沿 $\pm 45^\circ$ 两条对角线做交叉差分，对斜向精细边缘响应灵敏，但同样缺乏邻域平滑且中心落在像素格之间；</li>
  <li><strong>Prewitt 算子（$3\times 3$）</strong>：在一个方向做跨中心像素的中心差分求导，同时在与之正交的方向上以 $[1, 1, 1]^T$ 做三行（或三列）等权平均，把“求一阶导数”与“沿边缘切向平滑抑噪”合二为一；</li>
  <li><strong>Sobel 算子（$3\times 3$）</strong>：在 Prewitt 基础上将正交方向的平滑权重改为中心加重的 $[1, 2, 1]^T$（二项式高斯近似），赋予中心行/列更高权重以抑制局部噪声并改善各向同性响应，是一阶梯度计算的工程首选。</li>
</ul>
${formula('b-ch10-grad-matrices',H`\begin{aligned}
&\text{水平/垂直差分：} && D_x = \begin{bmatrix} -1 & 1 \end{bmatrix},\quad D_y = \begin{bmatrix} -1 \\ 1 \end{bmatrix} \\[6pt]
&\text{Roberts：} && G_x = \begin{bmatrix} -1 & 0 \\ 0 & 1 \end{bmatrix},\quad G_y = \begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix} \\[6pt]
&\text{Prewitt：} && G_x = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix},\quad G_y = \begin{bmatrix} -1 & -1 & -1 \\ 0 & 0 & 0 \\ 1 & 1 & 1 \end{bmatrix} \\[6pt]
&\text{Sobel：}   && S_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix},\quad S_y = S_x^T = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
\end{aligned}`,'四组离散梯度核：水平梯度核 Dₓ / Gₓ / Sₓ 沿列方向作差，专门响应竖直边缘；垂直梯度核 Dᵧ / Gᵧ / Sᵧ 沿行方向作差，专门响应水平边缘；Roberts 则沿 ±45° 对角方向作差。')}
<p data-block-id="b-ch10-1-house-grad-p">将上述四组离散梯度算子分别作用于屋顶与砖墙建筑灰度图像，下图按列对比了四种算子在两个方向上的梯度分量幅值与合成梯度模值 $M(x,y)$（暂不做阈值二值化）：第一行水平差分幅值 $|g_x|$ 专门凸显墙角竖棱、门窗侧框与灯杆等竖直边缘，第二行垂直差分幅值 $|g_y|$ 专门点亮水平屋檐、横梁与砖墙横缝（Roberts 算子的前两行则分别响应 $\pm 45^\circ$ 对角方向边缘），倾斜屋脊因兼具两个方向的灰度跳变而在两幅分量图中同时可见，第三行合成梯度模值 $M(x,y)$ 则汇合了各个走向的边缘强度。总体而言，<strong>四种离散梯度算子的响应虽有细微差异，在整体边缘结构上并不显著，一般习惯上选择 Sobel 算子</strong>。</p>
<figure data-block-id="b-ch10-1-house-orig-fig" data-block-kind="object" class="reading-figure"><img data-asset="C10-1-046-00" alt="屋顶与砖墙建筑灰度原图" style="max-height:220px"><figcaption>测试输入：屋顶与砖墙建筑灰度原图 $f(x,y)$</figcaption></figure>
${cf('b-ch10-1-house-grad-fig','ch10-1-house-gradient-quad','四种离散梯度算子在屋顶与砖墙建筑图上的第一方向梯度幅值、第二方向梯度幅值与合成梯度模值 M 对比（暂不二值化）：从左至右依次为水平/垂直简单差分、Roberts 交叉算子、Prewitt 算子与 Sobel 算子')}
${codeExample('b-second-line-core', {
  title: 'Sobel 水平/垂直梯度分量与合成梯度幅值计算',
  matlab: {
    filename: 'sobel_edge_demo.m',
    env: '无需额外工具箱，基础 MATLAB 即可直接运行（替换第 2 行图片路径）。',
    key: H`Sx = [-1 0 1; -2 0 2; -1 0 1];        % 水平方向 Sobel 梯度核（垂直方向为其转置 Sx'）
Gx = filter2(Sx, I, 'same');          % 水平梯度分量 g_x
Gy = filter2(Sx', I, 'same');         % 垂直梯度分量 g_y
M  = hypot(Gx, Gy);                   % 合成梯度幅值 √(g_x² + g_y²)`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = double(imread(file));
if size(I, 3) == 3, I = double(rgb2gray(uint8(I))); end

Sx = [-1 0 1; -2 0 2; -1 0 1];        % 水平方向 Sobel 核（垂直核为 Sx'）
Gx = filter2(Sx, I, 'same');          % 水平梯度 g_x
Gy = filter2(Sx', I, 'same');         % 垂直梯度 g_y
M  = hypot(Gx, Gy);                   % 合成梯度幅值

subplot(2, 2, 1); imshow(I, []);       title('(a) 输入灰度原图');
subplot(2, 2, 2); imshow(abs(Gx), []); title('(b) 水平梯度幅值 |g_x|');
subplot(2, 2, 3); imshow(abs(Gy), []); title('(c) 垂直梯度幅值 |g_y|');
subplot(2, 2, 4); imshow(M, []);       title('(d) 合成梯度幅值 M');`
  },
  python: {
    filename: 'sobel_edge_demo.py',
    env: '依赖 numpy, scipy, pillow, matplotlib：pip install numpy scipy pillow matplotlib',
    key: H`Sx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)
Gx = correlate2d(I, Sx, mode='same', boundary='symm')   # 水平梯度分量 g_x
Gy = correlate2d(I, Sx.T, mode='same', boundary='symm') # 垂直梯度分量 g_y
M  = np.hypot(Gx, Gy)                                   # 合成梯度幅值 √(g_x²+g_y²)`,
    full: H`import numpy as np
from PIL import Image
from scipy.signal import correlate2d
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float)
Sx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)
Gx = correlate2d(I, Sx, mode='same', boundary='symm')
Gy = correlate2d(I, Sx.T, mode='same', boundary='symm')
M  = np.hypot(Gx, Gy)

fig, axes = plt.subplots(2, 2, figsize=(9.6, 7.2))
axes[0, 0].imshow(I, cmap='gray');          axes[0, 0].set_title('(a) 输入灰度原图')
axes[0, 1].imshow(np.abs(Gx), cmap='gray'); axes[0, 1].set_title('(b) 水平梯度幅值 |g_x|')
axes[1, 0].imshow(np.abs(Gy), cmap='gray'); axes[1, 0].set_title('(c) 垂直梯度幅值 |g_y|')
axes[1, 1].imshow(M, cmap='gray');          axes[1, 1].set_title('(d) 合成梯度幅值 M')
for ax in axes.ravel(): ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
${quiz('horiz-diff-edge-dir',H`用水平一阶差分核 $D_x = \begin{bmatrix}-1 & 1\end{bmatrix}$（对同一行内左右相邻两列像素作差）对图像滤波并取响应幅值，它专门检测下列哪一种黑白条示意图中的边缘？`,[
  H`<span style="display:inline-flex;align-items:center;gap:8px;vertical-align:middle"><svg width="54" height="36" viewBox="0 0 54 36" style="border:1px solid #9aa8a0;border-radius:3px;flex-shrink:0"><rect x="0" y="0" width="54" height="12" fill="#18221f"/><rect x="0" y="12" width="54" height="12" fill="#f7faf8"/><rect x="0" y="24" width="54" height="12" fill="#18221f"/></svg><span>横向黑白条（水平走向边缘）</span></span>`,
  H`<span style="display:inline-flex;align-items:center;gap:8px;vertical-align:middle"><svg width="54" height="36" viewBox="0 0 54 36" style="border:1px solid #9aa8a0;border-radius:3px;flex-shrink:0"><rect x="0" y="0" width="18" height="36" fill="#18221f"/><rect x="18" y="0" width="18" height="36" fill="#f7faf8"/><rect x="36" y="0" width="18" height="36" fill="#18221f"/></svg><span>纵向黑白条（竖直走向边缘）</span></span>`,
  H`<span style="display:inline-flex;align-items:center;gap:8px;vertical-align:middle"><svg width="54" height="36" viewBox="0 0 54 36" style="border:1px solid #9aa8a0;border-radius:3px;flex-shrink:0"><rect x="0" y="0" width="54" height="36" fill="#a8b3ad"/></svg><span>平坦均匀灰块（无明暗交界）</span></span>`
],1,H`核 $\begin{bmatrix}-1 & 1\end{bmatrix}$ 沿水平方向对左右相邻两列像素作差，计算的是<strong>水平梯度分量 $g_x$</strong>。在 A 的横向黑白条中，同一行左右相邻像素灰度相同，差分为 $0$；只有在 B 的<strong>纵向黑白条（竖直走向边缘）</strong>交界处，左右两列一黑一白才产生最强响应——梯度差分方向与所检测的边缘走向互相垂直。`)}

<h2 data-block-id="b-ch10-1-foe-pipe-h2">3. 完整的一阶边缘检测流程</h2>
<p data-block-id="b-ch10-1-foe-pipe-p1">观察上一小节建筑图的合成梯度模值 $M(x,y)$（第三行），虽然房屋主轮廓已经凸显，但它仍然只是一幅连续灰度的“边缘强度图”，而且屋顶细密的瓦片与砖墙灰缝也在图中留下了大量细碎响应。若要从真实图像中提取出干净明确的二值主轮廓，<strong>完整的一阶边缘检测流程</strong>应当依次执行以下四个步骤：</p>
<figure data-block-id="b-ch10-1-foe-pipe-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 760 96" style="width:100%;max-width:748px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="完整的一阶边缘检测四步标准流程图：平滑滤波、求两方向梯度、求梯度模值、阈值二值化">
    <defs>
      <marker id="foe-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/>
      </marker>
    </defs>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
      <rect x="12" y="22" width="104" height="52" rx="7" fill="#f1f5f9" stroke="#64748b" stroke-width="1.3"/>
      <text x="64" y="45" font-size="11.5" font-weight="700" fill="#1e293b">输入图像</text>
      <text x="64" y="63" font-size="10.5" fill="#475569">f(x, y)</text>

      <line x1="116" y1="48" x2="140" y2="48" stroke="#475569" stroke-width="1.6" marker-end="url(#foe-arr)"/>

      <rect x="144" y="18" width="132" height="60" rx="7" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.4"/>
      <text x="210" y="42" font-size="11.5" font-weight="700" fill="#0c4a6e">① 平滑滤波</text>
      <text x="210" y="62" font-size="10.3" fill="#0369a1">f_s = G_σ * f（抑噪去纹）</text>

      <line x1="276" y1="48" x2="300" y2="48" stroke="#475569" stroke-width="1.6" marker-end="url(#foe-arr)"/>

      <rect x="304" y="18" width="136" height="60" rx="7" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.4"/>
      <text x="372" y="42" font-size="11.5" font-weight="700" fill="#4c1d95">② 求两方向梯度</text>
      <text x="372" y="62" font-size="10.3" fill="#5b21b6">水平 g_x 与垂直 g_y</text>

      <line x1="440" y1="48" x2="464" y2="48" stroke="#475569" stroke-width="1.6" marker-end="url(#foe-arr)"/>

      <rect x="468" y="18" width="132" height="60" rx="7" fill="#fef3c7" stroke="#d97706" stroke-width="1.4"/>
      <text x="534" y="42" font-size="11.5" font-weight="700" fill="#78350f">③ 求梯度模值</text>
      <text x="534" y="62" font-size="10.3" fill="#b45309">M = √(g_x² + g_y²)</text>

      <line x1="600" y1="48" x2="624" y2="48" stroke="#475569" stroke-width="1.6" marker-end="url(#foe-arr)"/>

      <rect x="628" y="18" width="120" height="60" rx="7" fill="#dcfce7" stroke="#16a34a" stroke-width="1.4"/>
      <text x="688" y="42" font-size="11.5" font-weight="700" fill="#14532d">④ 二值化判决</text>
      <text x="688" y="62" font-size="10.3" fill="#15803d">M(x, y) ≥ T → 0/1</text>
    </g>
  </svg>
  <figcaption>完整的一阶边缘检测四步流程：先平滑抑制高频噪声与细碎纹理，再经正交梯度滤波、模值合成与阈值二值化输出边缘掩膜</figcaption>
</figure>
<ol data-block-id="b-ch10-1-foe-pipe-ol">
  <li><strong>平滑滤波</strong>：先用尺度为 $\sigma$ 的高斯低通滤波核（或均值核）平滑原图得 $f_s = G_\sigma * f$，压制随机噪声与非目标的细密纹理（如屋顶瓦片和砖缝）；</li>
  <li><strong>求两正交方向梯度</strong>：选用一组离散梯度算子（如 Sobel 核 $S_x, S_y$）对平滑后的图像 $f_s$ 分别滤波，得到水平梯度分量 $g_x$ 与垂直梯度分量 $g_y$；</li>
  <li><strong>求梯度模值</strong>：逐像素合成梯度模值图像 $M(x,y) = \sqrt{g_x^2 + g_y^2}$（或快速近似 $|g_x| + |g_y|$），汇合任意走向的边缘强度；</li>
  <li><strong>阈值二值化</strong>：设定门限 $T$（常取全局最大梯度模值的比例 $T = \tau \cdot M_{\max}$），将满足 $M(x,y) \ge T$ 的像素置为边缘前景 <code>1</code>、其余置为背景 <code>0</code>，输出最终二值边缘图。</li>
</ol>
<p data-block-id="b-ch10-foe-lab-lead">在下方实验中以默认选中的 Sobel 算子（也可在下拉列表中切换其他梯度算子）结合屋顶与砖墙建筑图等场景走通上述四步流程：先观察 $\sigma = 0$（不平滑）时细密瓦片和砖缝留下的琐碎响应，再逐步调大高斯平滑尺度 $\sigma$ 并调节二值化阈值比例 $\tau$，观察如何滤除砖瓦细纹、干净提取出房屋的主体结构边缘：</p>
${lab('first-order-edge-lab','完整的一阶边缘检测四步流程实验','默认采用 Sobel 算子（可在下拉列表中切换其他离散梯度算子），调节高斯平滑尺度 σ 与二值化阈值比例 τ，依次观察平滑滤波、两方向梯度幅值、合成梯度模值与阈值二值化边缘。')}

<h2 data-block-id="b-981f75e8bf264f4f">4. 从梯度单阈值到一阶最优边缘：Canny 算法</h2>
<p data-block-id="ch10-2-hook">从上方的四步一阶边缘检测流程可以直观看到，仅靠“高斯平滑 + 梯度模值 + 单一阈值二值化”在真实图像上仍面临两大核心难题：一是斜坡边缘过渡带较宽，直接阈值化会产生<strong>多像素宽的粗边缘带</strong>；二是单一阈值面对<strong>阴影弱边缘与背景微弱杂波</strong>时往往顾此失彼。1986 年，John Canny 将理想边缘检测器概括为三条基本目标——<strong>低误检率</strong>、<strong>高定位精度</strong>以及<strong>单边缘单响应（一条真实边缘只输出单像素宽响应）</strong>，在高斯平滑与梯度计算之后，分别通过<strong>非极大值抑制（NMS）</strong>与<strong>双阈值滞后连接</strong>两项关键技术逐一破解上述两大难题。</p>

<h3 data-block-id="b-ch10-1-nms-h3">（1）非极大值抑制（Non-Maximum Suppression, NMS）</h3>
<p data-block-id="b-ch10-1-nms-p1">先解决较粗的强边缘问题。将局部强边缘放大观察（如下图 a 所示），真实图像的明暗过渡往往横跨好几个像素，导致梯度模值 $|\nabla f|$ 在边缘附近形成一条<strong>很宽的亮响应条带</strong>，直接卡阈值必然留下多像素宽的粗边。但同时观察该处的梯度向量场 $\nabla f$ 可以再次发现一个关键规律：<strong>在这条宽响应带内部，各个像素的梯度方向基本一致，全都顺着横跨边缘的同一条法线方向</strong>。既然真正的边缘中心就位于梯度变化最剧烈的山脊最高峰处，我们只需<strong>沿着梯度法线方向与前后相邻像素比大小，只保留局部最大值（图中红色箭头），而将法线两侧山坡上的非极大值像素（青色箭头）全部置 $0$ 抑制掉</strong>。再看下图 (b) 所示的亮线（屋脊边缘）：亮脊两侧斜坡分别对应“由暗变亮”与“由亮变暗”两条边界，两侧梯度箭头相差 $180^\circ$ 并各自保留一列峰值（红色箭头）；这两个相反方向落在同一条法线上，沿法线比大小时视为同一个比较方向。</p>
${cf('b-ch10-1-nms-strip-fig','ch10-1-nms-wide-strip','局部边缘的宽响应条带、法线梯度场与峰值保留（红色箭头为保留的局部极大值，青色箭头为被抑制像素）：(a) 斜坡强边缘宽亮带内梯度方向基本一致，沿法线只保留单列最强峰顶；(b) 屋脊边缘（亮线）两侧梯度方向相差 180° 但共处同一法线，相反方向视为同一比较方向')}
<p data-block-id="b-ch10-1-nms-p2">实际中，图像边缘走向千差万别，计算出的梯度方向也是各异的；为了方便在离散 $3\times 3$ 邻域中与相邻像素比较，<strong>我们将所有方向划分为 4 组不同的对称区间</strong>——即<strong>水平（$0^\circ / 180^\circ$）、垂直（$\pm 90^\circ$）、$+45^\circ$ 对角、$-45^\circ$ 对角</strong>四个梯度方向扇区（如下图所示）。以中心像素 $g_5$ 为例：若其梯度方向落入水平区间，只需沿水平梯度方向考察左右邻居 $g_4$ 与 $g_6$——仅当 $M(g_5) \ge M(g_4)$ 且 $M(g_5) \ge M(g_6)$ 时保留 $g_N(x,y) = M(g_5)$，否则直接令 $g_N(x,y) \leftarrow 0$。这样一来，该方向上只有达到顶峰的那个像素的梯度会被保留，就不会再产生很宽的响应带了。</p>
<figure data-block-id="b-ch10-1-nms-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 640 190" style="width:100%;max-width:626px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="非极大值抑制（NMS）的四个梯度方向量化扇区与 3x3 邻域峰值保留示意图">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif">
      <!-- Left: 4 quantized gradient direction sectors wheel -->
      <text x="152" y="24" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1c3039">① 梯度方向的四个对称量化扇区（±22.5°）</text>
      <g transform="translate(152, 108)">
        <!-- Horizontal sector (-22.5..22.5 & 157.5..202.5) -->
        <path d="M0,0 L63,-26 A68,68 0 0,1 63,26 Z" fill="#dbeafe" stroke="#3b82f6" stroke-width="1"/>
        <path d="M0,0 L-63,26 A68,68 0 0,1 -63,-26 Z" fill="#dbeafe" stroke="#3b82f6" stroke-width="1"/>
        <!-- +45/-45 diagonal sectors -->
        <path d="M0,0 L26,-63 A68,68 0 0,1 63,-26 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1"/>
        <path d="M0,0 L-26,63 A68,68 0 0,1 -63,26 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1"/>
        <path d="M0,0 L63,26 A68,68 0 0,1 26,63 Z" fill="#dcfce7" stroke="#16a34a" stroke-width="1"/>
        <path d="M0,0 L-63,-26 A68,68 0 0,1 -26,-63 Z" fill="#dcfce7" stroke="#16a34a" stroke-width="1"/>
        <!-- Vertical sector -->
        <path d="M0,0 L-26,-63 A68,68 0 0,1 26,-63 Z" fill="#ede9fe" stroke="#7c3aed" stroke-width="1"/>
        <path d="M0,0 L26,63 A68,68 0 0,1 -26,63 Z" fill="#ede9fe" stroke="#7c3aed" stroke-width="1"/>
        <circle cx="0" cy="0" r="3" fill="#0f172a"/>
        <text x="88" y="4" text-anchor="middle" font-size="10.2" font-weight="700" fill="#1d4ed8">水平方向</text>
        <text x="0" y="-73" text-anchor="middle" font-size="10.2" font-weight="700" fill="#5b21b6">垂直方向</text>
        <text x="74" y="-52" text-anchor="start" font-size="9.8" font-weight="600" fill="#b45309">对角方向</text>
        <text x="74" y="58" text-anchor="start" font-size="9.8" font-weight="600" fill="#15803d">反对角方向</text>
      </g>

      <line x1="312" y1="18" x2="312" y2="172" stroke="#dce4de" stroke-width="1.2"/>

      <!-- Right: 3x3 window horizontal gradient direction example -->
      <text x="476" y="24" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1c3039">② 3×3 邻域沿梯度方向比大小示例</text>
      ${(() => {
        const ox = 366, oy = 44, cs = 34;
        const names = ['g₁','g₂','g₃','g₄','g₅','g₆','g₇','g₈','g₉'];
        let s = '';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const idx = r * 3 + c, x = ox + c * cs, y = oy + r * cs;
            const isCenter = idx === 4, isNb = idx === 3 || idx === 5;
            const fc = isCenter ? '#dbeafe' : (isNb ? '#eff6ff' : '#f8fafc');
            const ec = (isCenter || isNb) ? '#2563eb' : '#cbd5e1';
            s += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${fc}" stroke="${ec}" stroke-width="${isCenter ? '1.8' : '1.1'}"/>`;
            s += `<text x="${x + cs/2}" y="${y + cs/2 + 4}" text-anchor="middle" font-size="12" font-weight="${isCenter || isNb ? '700' : '400'}" fill="${isCenter ? '#1e3a8a' : '#334155'}">${names[idx]}</text>`;
          }
        }
        return s;
      })()}
      <line x1="378" y1="95" x2="456" y2="95" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="3,2"/>
      <text x="484" y="72" font-size="11" font-weight="700" fill="#1e3a8a">若 g₅ 梯度落入水平扇区：</text>
      <text x="484" y="94" font-size="10.8" fill="#1e293b">当 M(g₅) ≥ M(g₄) 且 M(g₅) ≥ M(g₆)</text>
      <text x="484" y="114" font-size="10.8" font-weight="700" fill="#15803d">→ 位于山脊峰顶，保留原模值</text>
      <text x="484" y="134" font-size="10.8" font-weight="700" fill="#b91c1c">→ 否则属山坡侧面，置 g₅ ← 0</text>
    </g>
  </svg>
  <figcaption>非极大值抑制（NMS）原理：将梯度方向划分为四个对称量化扇区，仅当中心像素模值不小于沿梯度方向两侧邻居时保留，从而把宽梯度山脊削成单像素脊线</figcaption>
</figure>
<p data-block-id="b-ch10-1-nms-lab-lead">在下方柯达鹦鹉图像的实验中固定相同的平滑与二值化默认门限，点击第二行全图任意边缘位置，在第一行局部视野中直接对比梯度模值、未加 NMS 的直接二值化与加入 NMS 后的单像素细化结果：</p>
${lab('canny-nms-macaw-lab','通过非极大值抑制收紧粗边缘响应','第一行展示 24×24 局部视野下的梯度模值、默认参数直接二值化与加入 NMS 后的二值化对比；在第二行全图任意位置点击或拖动，即可切换观察不同轮廓处的单像素细化效果。')}

<h3 data-block-id="b-ch10-1-hyst-h3">（2）双阈值滞后连接（Hysteresis Thresholding）</h3>
<p data-block-id="b-ch10-1-hyst-p1">非极大值抑制（NMS）只解决了粗边缘中的冗余像素，但并没有办法挽救因视角倾斜、光照变化等原因导致的真实存在但梯度响应较弱的边缘。在经过 NMS 细化得到的单像素脊线图 $g_N(x,y)$ 中，较小的响应值可能源于两种截然不同的情况：一种确实<strong>并非边缘</strong>，只是平坦背景或细微纹理的随机波动；另一种<strong>确实是真实边缘</strong>，只是局部对比度偏弱。如果只用单一阈值去切，调高了会截断真实弱边缘，调低了又会放进孤立的背景伪边缘。但注意到，一条真实存在的边缘线尽管因为某些原因导致其中一部分达不到较高阈值，<strong>若我们确信其中一部分较强的信号确实构成了边缘，就可以利用边缘的空间连续性，顺着连通关系识别并纳入那些较弱的边缘段</strong>。</p>
<p data-block-id="b-ch10-1-hyst-p2">为此，Canny 引入<strong>高阈值 $T_H$ 与低阈值 $T_L$（通常取 $T_H : T_L \approx 2:1 \sim 3:1$）</strong>构成<strong>滞后阈值处理（Hysteresis Thresholding）</strong>，将单像素脊线划分为三个区间（如下图所示）：</p>
<figure data-block-id="b-ch10-1-hyst-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 640 168" style="width:100%;max-width:626px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="Canny双阈值滞后连接的一维剖面示意图：高阈值以上强边缘直接保留，低阈值以下直接舍弃，中间待定弱边缘按是否与强边缘连通决定去留">
    <defs>
      <clipPath id="hyst-above-th">
        <rect x="56" y="16" width="374" height="38"/>
      </clipPath>
    </defs>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif">
      <!-- Axes -->
      <line x1="56" y1="138" x2="430" y2="138" stroke="#334155" stroke-width="1.5"/>
      <line x1="56" y1="138" x2="56" y2="20" stroke="#334155" stroke-width="1.5"/>
      <text x="48" y="26" text-anchor="end" font-size="11" font-weight="700" fill="#1e293b">g_N</text>
      <text x="242" y="157" text-anchor="middle" font-size="10.8" fill="#475569">沿轮廓及背景的一维 NMS 响应剖面</text>

      <!-- High and Low Threshold lines -->
      <line x1="56" y1="54" x2="424" y2="54" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="5,3"/>
      <text x="50" y="58" text-anchor="end" font-size="10.5" font-weight="700" fill="#dc2626">高阈值 T_H</text>
      <line x1="56" y1="98" x2="424" y2="98" stroke="#d97706" stroke-width="1.3" stroke-dasharray="5,3"/>
      <text x="50" y="102" text-anchor="end" font-size="10.5" font-weight="700" fill="#b45309">低阈值 T_L</text>

      <!-- Connected curve: exact same Bezier path drawn in green, then clipped above T_H (y <= 54) in red so red overlays green 100% -->
      <path d="M 74,132 C 95,130 105,30 132,30 C 158,30 172,76 204,76 C 232,76 244,130 266,132" fill="none" stroke="#16a34a" stroke-width="2.6"/>
      <path d="M 74,132 C 95,130 105,30 132,30 C 158,30 172,76 204,76 C 232,76 244,130 266,132" fill="none" stroke="#dc2626" stroke-width="3.2" clip-path="url(#hyst-above-th)"/>
      <text x="133" y="21" text-anchor="middle" font-size="10.3" font-weight="700" fill="#dc2626">强边缘锚点（保留）</text>
      <text x="206" y="68" text-anchor="middle" font-size="10.2" font-weight="700" fill="#15803d">与强边缘连通 → 救回保留</text>

      <!-- Isolated weak noise peak (Rejected!) -->
      <path d="M 294,133 C 314,132 324,74 344,74 C 364,74 374,132 396,133" fill="none" stroke="#94a3b8" stroke-width="2.3" stroke-dasharray="4,3"/>
      <text x="344" y="66" text-anchor="middle" font-size="10.2" font-weight="700" fill="#64748b">孤立弱峰 → 舍弃</text>

      <!-- Right Zone Legend -->
      <rect x="444" y="22" width="180" height="32" rx="5" fill="#fef2f2" stroke="#fca5a5"/>
      <text x="534" y="42" text-anchor="middle" font-size="10.8" font-weight="700" fill="#b91c1c">≥ T_H：强边缘（无条件保留）</text>
      <rect x="444" y="61" width="180" height="36" rx="5" fill="#ecfdf5" stroke="#86efac"/>
      <text x="534" y="76" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">[T_L, T_H)：待定弱边缘</text>
      <text x="534" y="91" text-anchor="middle" font-size="9.8" fill="#166534">8-连通接强边缘则保留，否则舍弃</text>
      <rect x="444" y="104" width="180" height="32" rx="5" fill="#f1f5f9" stroke="#cbd5e1"/>
      <text x="534" y="124" text-anchor="middle" font-size="10.8" font-weight="700" fill="#475569">&lt; T_L：非边缘（无条件舍弃）</text>
    </g>
  </svg>
  <figcaption>双阈值滞后连接机制：以高于 T_H 的强边缘为可信种子，沿 8-连通路径救回落在 [T_L, T_H) 内的连续弱边缘，同时剔除无强边缘相连的孤立弱杂峰</figcaption>
</figure>
<p data-block-id="iq-20261108-canny-link">在下方实验中切换不同测试图像，采用固定默认参数观察双阈值滞后连接的结果；点击播放按钮可从双阈值红（强边缘）、绿（弱边缘）初始状态出发，观察与红色像素相邻的绿色像素逐步并入红色范畴的动态过程（未被连通纳入的弱响应仍保持绿色显示）：</p>
${lab('canny-lab','通过双阈值纳入较弱边缘','采用固定默认参数（无需调节滑块），切换测试图直接查看扩展结束结果；点击上方“▶ 播放扩展过程”观察与红色像素相邻的绿色弱边缘像素逐步并入红色，未被纳入的孤立弱边缘仍保留绿色显示。')}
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
<p data-block-id="b-666231c7520d4b93">上一节的梯度算子与 Canny 算法沿着“一阶导数极值”路线寻找边缘；那么二阶导数（拉普拉斯算子）在真实照片的边缘上究竟会长成什么样子？先看下面这幅真实建筑灰度图的屋檐斜边：对平滑后的局部区域求二维拉普拉斯响应并画成三维地形图，可以一眼看到——紧贴在一起的一道蓝色深谷（亮侧负响应）与一道红色高岭（暗侧正响应），从谷底爬向峰顶穿过零平面的那条“零交叉（Zero-crossing）”线，恰好严丝合缝地落在真实边缘中心。一言以蔽之，<strong>Laplacian 较高的正负值的过零点，就是边缘所在的位置</strong>。本节沿着“真实边缘的二阶检测原理 → 单核化简 → 工程高效逼近”三步，完整梳理经典的 <strong>Marr-Hildreth、LoG 与 DoG</strong> 体系。</p>
${cf('b-ch10-lap-terrain','laplacian-valley-peak','真实建筑屋檐边缘处的二维拉普拉斯响应三维地形图：亮侧凹成负谷、暗侧隆起正峰，谷—峰之间的零交叉线精准对应真实灰度边缘中心')}

<h2 data-block-id="ch10-2-log-dog">1. Marr-Hildreth 算法：二阶边缘检测原理与零交叉门限</h2>
<p data-block-id="b-ch10-mh-intro">经典的 <strong>Marr-Hildreth 算法</strong>正是完全基于上面的原理，其过程可概括为三步：</p>
<ol data-block-id="b-ch10-mh-steps">
  <li><strong>高斯平滑抑噪</strong>：正如 <a href="#point-line">10-1.1 节</a>一维导数剖面所展示的，二阶导数对噪声极为敏感，因此先用标准差为 $\sigma$ 的二维高斯核 $G_\sigma$ 对输入图像 $f$ 做平滑滤波以抑制噪声，得到 $G_\sigma * f$；</li>
  <li><strong>计算拉普拉斯二阶响应</strong>：对平滑图像求二维拉普拉斯响应 $L(x,y) = \nabla^2(G_\sigma * f)$；</li>
  <li><strong>零交叉检测与幅值门限</strong>：检查每个像素 $3\times 3$ 邻域内四组相对方向（左/右、上/下、两条对角线）是否存在符号相反的像素对。此外，由于平坦背景中极微弱的噪声抖动也会在 $0$ 附近反复变号，必须附加<strong>跨零幅值差门限</strong>（如 $|L_+ - L_-| \ge T$，工程上常取峰值的 $4\%\sim 10\%$）过滤微弱伪影。</li>
</ol>
<div class="image-pair">${cf('b-ch10-mh-raw','mh-zero-raw','未加跨零门限时的 Marr-Hildreth 零交叉：平坦天空与墙面布满微弱噪声引起的虚假闭环（“意大利面效应”）')}${cf('b-ch10-mh-thresh','mh-zero-thresh','加入 4% 峰值跨零门限后：背景伪闭环被干净剔除，建筑主体轮廓清晰显现')}</div>
<p data-block-id="b-ch10-mh-lab-lead">除了抑制噪声，<strong>平滑尺度 $\sigma$ 还能帮助我们筛选是关注细密的线条，还是仅保留那些显著的、宏观的边缘</strong>。以斑马图像为例，在下方实验中由小到大调节 $\sigma$：较小的 $\sigma$ 会把斑马脸颊处细密的窄条纹清晰检出；随着 $\sigma$ 增大，细密条纹在平滑阶段被抹平融合，最终仅保留颈背宽条纹与头部整体轮廓（同时也可将差值门限调回 $0$，对比未加门限时的背景闭合伪环）：</p>
${lab('log-dog-lab','平滑尺度对 Marr-Hildreth 算法的影响','以斑马与建筑图像为例调节高斯平滑尺度 σ（并保留跨零差值门限控件），观察小尺度下细密条纹的保留与大尺度下显著宏观边缘的筛选效果。')}

<h2 data-block-id="b-ch10-log-heading">2. 卷积结合律与高斯拉普拉斯（LoG）：墨西哥草帽算子</h2>
<p data-block-id="b-ch10-log-assoc">回顾上面 Marr-Hildreth 的前两步：先把图像 $f$ 与高斯核 $G_\sigma$ 卷积，再把结果与拉普拉斯核 $L$ 卷积，写成 $(f * G_\sigma) * L$。借助第 3-2.1 节的<strong>卷积结合律</strong>，可以把这两步预先合并为一个复合核 $G_\sigma * L$，这就是<strong>高斯拉普拉斯（Laplacian of Gaussian, LoG）</strong>算子。换而言之，<strong>先平滑原图，再求 Laplacian，这样的两次卷积操作，等价于用原图直接与 LoG 算子做卷积</strong>：</p>
${formula('b-d5fedd56945b448a',H`(f * G_\sigma) * L = f * (G_\sigma * L) \;\Longleftrightarrow\; \nabla^2(G_\sigma * f) = (\nabla^2 G_\sigma) * f`)}
<p data-block-id="b-ch10-log-deriv-lead">对二维高斯函数 $G_\sigma(x,y) = \exp\!\bigl(-\frac{x^2+y^2}{2\sigma^2}\bigr)$（或带归一化系数 $\frac{1}{2\pi\sigma^2}$）分别求关于 $x$ 与 $y$ 的二阶偏导并相加，即可得到 LoG 核的解析公式：</p>
${formula('b-ch10-log-formula',H`\nabla^2 G_\sigma(x,y) = \frac{\partial^2 G_\sigma}{\partial x^2} + \frac{\partial^2 G_\sigma}{\partial y^2} = \left(\frac{x^2 + y^2 - 2\sigma^2}{\sigma^4}\right) e^{-\frac{x^2 + y^2}{2\sigma^2}}`,'当 r² = x² + y² = 2σ² 时恰好为零，故中心主瓣的过零圆直径严格等于 2√2 σ；核内所有系数积分总和严格为 0。')}
<p data-block-id="b-482e36420b6c4922">将 $-\nabla^2 G_\sigma(x,y)$ 绘制成三维曲面，中心高耸成尖顶、外围环绕一圈下凹负槽，形状酷似一顶<strong>墨西哥草帽（Mexican Hat）</strong>，具有完美的各向同性（旋转不变）特征。下图展示了 LoG 的三维草帽曲面、二维灰度核、一维剖面，以及最经典的 $5\times 5$ 离散近似核（中心为 <code>16</code>，周围负权重之和为 <code>−16</code>，总和严格为 <code>0</code>）：</p>
${cf('b-ch10-log-mexican-hat','log-mexican-hat','高斯拉普拉斯（LoG）的经典四视图：三维“墨西哥草帽”曲面、二维灰度核、一维中心剖面与 5×5 离散整数近似核')}
${quiz('log-separable',H`二维高斯核 $G_\sigma(x, y) = g(x)g(y)$ 是可分离滤波核（可写成单个列向量与单个行向量的外积）。对它求拉普拉斯导数得到的二维高斯拉普拉斯（LoG）核 $\nabla^2 G_\sigma(x, y)$，是否仍然是可分离的单个二维核？`,[
  '可以，仍然能拆成单个一维列核与单个一维行核的外积',
  '不能，从核内各行数值的正负分布即可看出各行并不互成比例，无法拆成单列与单行的外积'
],1,H`若一个二维核可分离为 $w(x,y) = c(x)\,r(y)$，则它的<strong>任意两个非零行都必须互成常数倍</strong>，各行的正负变号位置与零元素位置必须完全一致（或整体反号）。直接观察上方 $-\text{LoG}$ 核（无论是连续曲面还是 $5\times 5$ 离散近似核）：中心行沿横向呈“负 $\to$ 正 $\to$ 负”两次变号（如 <code>[-1, -2, 16, -2, -1]</code>），而外围负环所在的行却全程非正、并无中心正峰（如 <code>[0, -1, -2, -1, 0]</code>）。变号行绝不可能是不变号行的常数倍，因此 LoG 核不可分离。（从代数上看，$\nabla^2 G_\sigma(x,y) = g''(x)g(y) + g(x)g''(y)$：正因为恒正的 $g$ 与有正有负的 $g''$ 线性无关，这两项秩 1 矩阵相加才不会退化合并，最终矩阵秩为 $2$；工程上虽不能单核分离，仍可利用卷积分配律拆成这两路可分离卷积分别计算后再相加。）`)}

<h2 data-block-id="b-ch10-dog-heading">3. 高斯差分（DoG）：用双高斯相减精准逼近 LoG</h2>
<p data-block-id="b-f6863ec2fcb84ddd">在神经视觉生理学（如哺乳动物视网膜神经节细胞的中心兴奋—周边抑制感受野）以及多尺度图像特征分析中，连二阶偏导核都可以省去——只需用两个不同标准差 $\sigma_1 \lt \sigma_2$ 的二维归一化高斯核直接相减，便构成<strong>高斯差分（Difference of Gaussians, DoG）</strong>：</p>
${formula('b-ch10-dog-formula',H`D_G(x,y) = G_{\sigma_1}(x,y) - G_{\sigma_2}(x,y) = \frac{1}{2\pi\sigma_1^2} e^{-\frac{x^2+y^2}{2\sigma_1^2}} - \frac{1}{2\pi\sigma_2^2} e^{-\frac{x^2+y^2}{2\sigma_2^2}}`)}
<p data-block-id="b-ch10-dog-match">两个同心高斯钟形相减，中心窄高高斯减去宽矮高斯呈正峰、外围反被宽高斯超出呈负环，天然也是一顶“墨西哥草帽”！令 $D_G(x,y) = 0$ 可解出其过零圆半径满足 $r_0^2 = 2\sigma_{\mathrm{eq}}^2$，从而给出 DoG 与 LoG 过零点精确对齐的等效尺度关系：</p>
${formula('b-ch10-dog-sigma-eq',H`\sigma_{\mathrm{eq}}^2 = \frac{\sigma_1^2\,\sigma_2^2}{\sigma_2^2 - \sigma_1^2}\ln\!\left(\frac{\sigma_2^2}{\sigma_1^2}\right)`,'当尺度比 k = σ₂ / σ₁ 取经典值 1.6（或趋近于 1）时，归一化后的 DoG 曲线与等效尺度 −∇²G 几乎完全重合。')}
${disclosure('延伸阅读：为什么 k = 1.6 常被称为经典视网膜比例？',H`<p>这一经验比例同时源于<strong>生物视觉生理建模</strong>与<strong>工程差分信噪比折中</strong>两方面：</p><ul><li><strong>视网膜拮抗感受野的 DoG 模型</strong>：生理学家 Kuffler（1953）发现哺乳动物视网膜神经节细胞具有同心圆状的“中心兴奋—周边抑制”（或中心抑制—周边兴奋）拮抗感受野；Rodieck 与 Stone（1965）及 Enroth-Cugell 与 Robson（1966）进一步指出，这类感受野的空间灵敏度分布恰好可以用“窄高斯兴奋中心（$\sigma_1$）减去宽高斯抑制周边（$\sigma_2$）”的 DoG 函数刻画（生理实测周边与中心的尺度比约为 $1.75:1$ 至 $5:1$）。</li><li><strong>Marr-Hildreth 逼近精度与抗抵消折中</strong>：从数学上看，二维归一化高斯函数满足热传导方程 $\frac{\partial G_\sigma}{\partial \sigma} = \sigma \nabla^2 G_\sigma$。记 $\sigma_2 = k\sigma_1$，当尺度比 $k \to 1$ 时有 $\frac{G_{k\sigma_1} - G_{\sigma_1}}{(k - 1)\sigma_1} \to \sigma_1 \nabla^2 G_{\sigma_1}$，即单纯论归一化波形形状，$k$ 越趋近于 $1$，DoG 与 $-\text{LoG}$ 就越完全重合。然而若真取 $k \approx 1$（即 $\sigma_2 \approx \sigma_1$），两个几乎相同的模糊图像相减会使差分信号幅值趋近于零，极易被量化误差或神经噪声淹没；反之若 $k$ 过大，频带过宽又会偏离 LoG 波形。Marr 与 Hildreth（1980）综合空间频带带宽、波形拟合度与差分响应强度指出，<strong>$\sigma_2 / \sigma_1 \approx 1.6$</strong> 是用 DoG 模拟生物视觉 LoG 算子最理想的折中比例，课本与后续多尺度视觉算法（如 SIFT）均沿用了这一经典参考值。</li></ul>`,'b-ch10-dog-retina-note')}
<p data-block-id="b-ch10-dog-lab-lead">真的这么像吗？在下方核形态对比实验中调节基准尺度 $\sigma_1$ 与尺度比 $k = \sigma_2 / \sigma_1$（可对比经典视网膜比例 <code>k = 1.6</code> 与 <code>k = 1.1</code>），直接核对一维墨西哥草帽曲线的重合度、二维核外观以及皮尔逊相关系数 $r$：</p>
${lab('dog-approx-log-lab','交互验证：高斯差分（DoG）如何精准逼近 LoG 墨西哥草帽','调节基准尺度 σ₁ 与尺度比 k = σ₂ / σ₁，左侧观察两个高斯钟形 G_{σ₁} 与 G_{σ₂} 的形态，右侧同轴叠加归一化 DoG 与等效尺度 LoG 剖面，下方并排对比两者的二维核图与相关系数 r。')}
<p data-block-id="b-ch10-dog-summary">回顾本节脉络，二阶边缘检测本质上始终围绕着拉普拉斯算子展开：<strong>Marr-Hildreth 算法</strong>按部就班地依次执行高斯平滑、求拉普拉斯二阶响应与高响应过零点检测；<strong>LoG 算子</strong>利用卷积结合律，发现可以把“平滑”与“求拉普拉斯”合并在一步单核卷积中完成；而 <strong>DoG 算子</strong>则进一步用两个不同尺度高斯核的差分来近似 LoG。</p>
${disclosure('工程拓展：既然 LoG 可以合并为单核卷积，为什么实际视觉算法仍偏爱 DoG？',H`
<p data-block-id="b-ch10-dog-why-lead">既然 $\nabla^2(G_\sigma * f) = (\nabla^2 G_\sigma) * f$ 已经能用一个预先算好的二维 LoG 核一步卷积完成，为什么工业界和许多经典视觉算法还要绕道用两个高斯核相减（DoG）去近似它？核心原因在于<strong>大尺度可分离加速</strong>与<strong>多尺度金字塔零开销复用</strong>两项工程红利：</p>
<ul data-block-id="b-ch10-dog-why-list">
  <li><strong>大尺度核下的可分离计算量优势</strong>：对于 $5\times 5$ 这类单一小尺度核，直接做二维 LoG 卷积每像素只需 $25$ 次乘加，计算开销本就可接受；但正如前文自测题所验证的，<strong>二维 LoG 核不可分离为单个列核与行核的外积</strong>，一旦平滑尺度增大（例如取 $\sigma = 4$，核宽约 $K = 25$），直接二维 LoG 卷积每像素高达 $K^2 = 625$ 次乘加。反观 DoG 所用的两个二维高斯核 $G_{\sigma_1}, G_{\sigma_2}$ 均<strong>严格可分离</strong>，各自拆成一维行卷积加一维列卷积再相减，每像素仅需 $2K + 2K + 1 = 101$ 次运算，核尺寸越大加速比越显著。</li>
  <li><strong>多尺度高斯金字塔中的“顺手相减、零额外卷积”</strong>：在斑点检测与局部特征提取（典型如第 <a href="#sift-features">11-2.3 节</a>的 SIFT 算法）中，为了同时寻找不同大小的图像结构，算法原本就必须用可分离高斯核连续平滑图像，构建一整套尺度按比例递增的高斯尺度空间 $\{G_{k^i\sigma} * f\}$。在此框架下，根本无需再额外设计任何二阶导数核去做卷积——<strong>直接将金字塔中相邻两层现成的高斯平滑图像逐像素相减</strong>，仅花每像素 $1$ 次减法的极低代价，就能顺带拿齐所有尺度上的二阶带通响应！</li>
</ul>
`,'b-ch10-dog-why-disc')}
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
<p data-block-id="b-ch10-4-kb-lab-lead">先别急着背后面的三角函数公式！在下方斜截式交互实验中按顺序切换五个场景：① 先在左图拖拽（或拖动滑块）让候选直线绕单点 $P_1(2,2)$ 旋转，观察其参数 $(k,b)$ 如何在右图扫出对偶直线 $b = -2k + 2$；② 再看三个共线点如何在 $(k, b)$ 平面三线交于唯一解；③ 看两条直线如何形成双交点；④ 切换到“逼近竖直线”，亲眼看看斜截式会撞上什么麻烦；⑤ 最后也可切到自由布点模式，自行点击网格增删边缘点验证多线交汇：</p>
${lab('hough-slope-lab','斜截式 y = kx + b 的点—线对偶与参数空间交汇实验','按 ① 绕单点 P(2,2) 旋转直线 → ② 三共线点交汇 → ③ 双直线双峰 → ④ 逼近竖直线斜率发散 → ⑤ 自由增删边缘点 五步切换场景，直观理解图像点如何变成 (k, b) 参数直线并交汇投票。')}

<h2 data-block-id="b-ch10-4-normal-h2">2. 为什么还要引入极坐标法线式 $\rho = x\cos\theta + y\sin\theta$？</h2>
<p data-block-id="b-8b5c4256b8b54ebd">在上方实验切换到第 ④ 个场景“逼近竖直线”时，你已经亲眼看到了斜截式的唯一致命软肋：当图像里的边缘越来越接近竖直（如建筑墙角、电线杆 $x = c$）时，斜率 $k \to \pm\infty$、截距 $b \to \mp\infty$，交点直接飞出了画布之外，计算机根本无法在内存里开辟一张覆盖 $(-\infty, +\infty)$ 的二维数组来统计票数！为了彻底消除“竖直线斜率无穷大”的奇异性，Duda 与 Hart（1972）改用直线的<strong>极坐标法线方程（Normal Representation）</strong>。参照下图左侧的几何关系：从坐标原点向直线作垂线（法线），设法线长度为 $\rho$、法线与 $x$ 轴的夹角为 $\theta$，则在两个直角三角形中可立即读出直线在 $x$ 轴与 $y$ 轴上的截距分别为 $x_0 = \frac{\rho}{\cos\theta}$ 和 $y_0 = \frac{\rho}{\sin\theta}$；代入直线的截距式方程 $\frac{x}{x_0} + \frac{y}{y_0} = 1$ 并两边同乘 $\rho$，便得到法线方程：</p>
${formula('b-6a36903b47ae4d4a',H`\rho = x\cos\theta + y\sin\theta`)}
${cf('b-ch10-1-hough-norm-fig','ch10-1-hough-normal-principle','直线的极坐标法线表示与参数空间对偶曲线：(左) 由原点到直线的法线距离 ρ 与法线角 θ 确定唯一一条直线；(中) 图像空间共线两点 (xᵢ, yᵢ) 与 (xⱼ, yⱼ) 在 (θ, ρ) 参数平面映射为两条余弦曲线并交于公共直线参数 (θ′, ρ′)；(右) 严格有界的离散累加器网格')}
<p data-block-id="ch10-3-normal-meaning">为什么固定图像中的一个边缘点 $(x_i, y_i)$ 后，它在 $(\theta, \rho)$ 参数平面上画出的轨迹恰好是一条<strong>余弦曲线</strong>？不妨令该点到原点的距离为 $R = \sqrt{x_i^2 + y_i^2}$（非原点处 $R \gt 0$），由于 $\left(\frac{x_i}{R}\right)^2 + \left(\frac{y_i}{R}\right)^2 = 1$，总能找到唯一的辅助角 $\phi = \operatorname{atan2}(y_i, x_i)$ 使得 $\cos\phi = \frac{x_i}{R}$、$\sin\phi = \frac{y_i}{R}$，利用两角差的余弦公式化简即可一目了然：</p>
${formula('b-ch10-4-rho-cos-proof',H`\rho(\theta) = x_i\cos\theta + y_i\sin\theta = R\bigl(\cos\phi\cos\theta + \sin\phi\sin\theta\bigr) = \sqrt{x_i^2 + y_i^2}\,\cos(\theta - \phi)`)}
<p data-block-id="b-ch10-4-normal-bounded">这说明对任意给定的边缘点 $(x_i, y_i)$，$\rho$ 关于 $\theta$ 确实是振幅为 $\sqrt{x_i^2 + y_i^2}$、初相偏移为 $\phi$ 的严格余弦函数！更关键的是，此时 $\theta \in [-90^\circ, 90^\circ)$、$|\rho| \le \sqrt{M^2 + N^2}$（不超过图像对角线长度）<strong>全部严格有界</strong>。如上图中间所示，图像空间中每一个边缘点映射为参数平面上的一条有界余弦曲线，而共线的若干边缘点画出的多条余弦曲线，必定在代表那条公共直线的 $(\theta', \rho')$ 处汇聚相交！</p>

<h2 data-block-id="b-c44310c5a66f4431">3. 离散累加器投票与有限线段提取</h2>
<p data-block-id="b-second-hough-example">在计算机实现中，先对灰度原图执行边缘检测（如 Canny 算子）获得二值边缘点集，再如上图右侧所示将有界的 $(\theta, \rho)$ 平面划分为离散网格，称为<strong>累加器数组 $H(\theta, \rho)$</strong>（初值全为 $0$）。对每个边缘点 $(x_i, y_i)$，遍历所有离散角度 $\theta_k$ 算出 $\rho_k = x_i\cos\theta_k + y_i\sin\theta_k$ 并给对应格子投上一票（$H(\theta_k, \rho_k) \leftarrow H + 1$）；所有边缘点投完票后，票数高耸的局部极大值就对应画面中最显著的共线直线。在下方建筑图像实验中观察“原图 $\to$ Canny 边缘与检出直线叠加 $\to$ Hough 累加器”的完整流程，拖动滑块由最强峰值逐步放宽至前 $100$ 个较强峰值，对照累加器亮点与图像中的直线：</p>
${lab('hough-voting-lab','Hough 累加器峰值筛选与直线检出','完整展示“输入灰度原图 → Canny 边缘与前 K 条直线叠加 → Hough 累加器热力图与峰值点”；拖动滑块调节提取的最强峰值数 Top-K（1～100），或点击累加器峰值点高亮对应直线。')}
<p data-block-id="b-92729955fb6f49df">实际工程中使用 Hough 变换还需兼顾两项关键细节：一是<strong>累加器网格分辨率</strong>——格子太细会让原本共线的带噪边缘点把票投散到邻格，格子太粗又会把相近的平行线混为一谈；二是<strong>从无限直线回到有限线段</strong>——累加器峰值 $(\theta^*, \rho^*)$ 只给出了贯穿全图的无限长数学直线（见下图 a），而真实建筑窗框与墙棱都是有起止边界的有限线段。为此，工程上在寻峰后还需结合二值边缘图提取有效线段（例如 MATLAB 中的 <code>houghlines(E, theta, rho, P, 'FillGap', 5, 'MinLength', 7)</code>，或 Python 中的 <code>probabilistic_hough_line</code> / <code>cv2.HoughLinesP</code>）：沿着每条峰值直线扫描真正有边缘像素支撑的区间，将间隔不超过 <code>FillGap</code> 的断开小缺口自动桥接合并，同时剔除总长度短于 <code>MinLength</code> 的零碎杂波段，最终输出每条线段的精确起止端点 <code>point1</code> 与 <code>point2</code>（见下图 b）：</p>
${cf('b-ch10-1-houghlines-fig','ch10-1-houghlines-segments','从累加器峰值无限延伸直线到有限线段提取（建筑场景前 10 个峰值）：(a) 峰值参数直接绘出的贯穿全图无限直线；(b) 结合 Canny 边缘经 houghlines（FillGap = 5, MinLength = 7）恢复出的真实有限线段，黄 × 与红 × 分别标出每段起点与终点，青色高亮全图最长线段')}
${disclosure('拓展：圆、椭圆的 Hough 变换与任意形状的广义 Hough 变换',H`<p data-block-id="b-ad03aaba58b84acc">只要目标轮廓能写成参数方程，“边缘点向参数空间累加器投票寻峰”的思想就能直接推广：例如<strong>圆方程</strong> $(x - a)^2 + (y - b)^2 = r^2$ 含圆心 $(a,b)$ 与半径 $r$ 三个参数，可在三维累加器 $H(a,b,r)$ 中投票检出不同大小的圆（下图 a）；倾斜视角下的圆口在透视投影中会变形为含 $5$ 个参数的<strong>椭圆</strong>，同样可通过边缘点配对结合边缘梯度方向约束高效拟合（下图 b）。甚至对于<strong>完全写不出解析方程的任意非参数化刚性形状</strong>（下图 c），Ballard（1981）提出的<strong>广义 Hough 变换（Generalized Hough Transform, GHT）</strong>只需在模板轮廓上任选一个参考中心 $\mathbf{x}_c$，预先按边界梯度方向角 $\phi$ 建好一张记录“边缘点指向参考中心的相对位移向量 $\mathbf{r}(\phi)$”的查找表（<strong>R-table</strong>）；检测时每个边缘点按自身梯度方向查表向候选中心 $(x + \Delta x, y + \Delta y)$ 投票，即便画面存在其他形状干扰或局部遮挡缺口，累加器 $H(x_c, y_c)$ 依然能在真实目标中心激发出清晰的尖峰。</p>
${cf('b-ch10-1-hough-shapes-fig','ch10-1-hough-shapes-ght','Hough 投票思想从直线向其他参数化曲线与非参数化任意形状的推广：(a) 圆 Hough 变换自动检出实拍图像中不同面额与半径的硬币；(b) 椭圆 Hough 变换拟合倾斜视角下的咖啡杯口边缘；(c) 广义 Hough 变换利用 R-table 边界梯度位移表在多物体干扰与局部缺口下精准投票定位无解析方程的不规则形状')}`)}
${codeExample('b-second-hough-core', {
  kind: 'library',
  title: 'Canny 边缘 + Hough 累加器寻峰与有限线段端点提取',
  matlab: {
    filename: 'hough_demo.m',
    key: H`E = edge(I, 'canny');
[H, theta, rho] = hough(E);
P = houghpeaks(H, 10, 'threshold', ceil(0.3 * max(H(:))));
lines = houghlines(E, theta, rho, P, 'FillGap', 5, 'MinLength', 7);`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = imread(file);
if size(I, 3) == 3, I = rgb2gray(I); end
E = edge(I, 'canny');

% 1. 计算霍夫累加器并提取前 10 个显著峰值
[H, theta, rho] = hough(E);
P = houghpeaks(H, 10, 'threshold', ceil(0.3 * max(H(:))));

% 2. 沿峰值直线回查 Canny 边缘图：桥接 <=5 像素小缺口，剔除 <7 像素短碎片
lines = houghlines(E, theta, rho, P, 'FillGap', 5, 'MinLength', 7);

% 3. 在边缘图上绘制有限线段、起止端点（黄× / 红×）并高亮最长线段
figure; imshow(E); hold on;
max_len = 0; xy_long = [];
for k = 1:length(lines)
    xy = [lines(k).point1; lines(k).point2];
    plot(xy(:, 1), xy(:, 2), 'LineWidth', 2, 'Color', 'green');
    plot(xy(1, 1), xy(1, 2), 'x', 'LineWidth', 2, 'Color', 'yellow'); % 起点
    plot(xy(2, 1), xy(2, 2), 'x', 'LineWidth', 2, 'Color', 'red');    % 终点
    len = norm(lines(k).point1 - lines(k).point2);
    if len > max_len
        max_len = len;
        xy_long = xy;
    end
end
if ~isempty(xy_long)
    plot(xy_long(:, 1), xy_long(:, 2), 'LineWidth', 2.5, 'Color', 'cyan');
end
title('提取的有限直线段与起止端点');`,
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

