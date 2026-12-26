/* 第 11-1 章：边界、轮廓与形状 */
'use strict';

cp('11','0','ch11-1-intro','特征提取与匹配导读','第11-1章边界与形状矩 · 第11-2章关键点检测与描述 · 第11-3章图像全局特征 · 第11-4章特征匹配与鲁棒拟合',reading(H`
<p data-block-id="b-ch11-1-intro-lead">前面十章帮我们完成了图像增强、复原与区域分割，但对于后续的<strong>零件测量、全景拼接、以图搜图、行人检测或视频目标跟踪</strong>而言，直接抱着成千上万个原始像素坐标依然寸步难行——同一个物体稍微平移旋转、拉近拉远或是局部被遮挡，像素矩阵就会面目全非。本章融合经典数字图像处理与现代计算机视觉体系，沿着<strong>“从已分割轮廓区域，到免分割局部关键点，再到整图全局表征，最终实现跨图/跨帧特征与目标匹配”</strong>的四步脉络，打通从处理像素走向理解视觉内容的完整闭环：</p>

<figure data-block-id="b-ch11-1-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 232" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第11章特征提取与匹配四大分支结构图">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- 11-1 -->
    <rect x="14" y="14" width="352" height="94" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="190" y="37" font-size="12.6" font-weight="700" fill="#176d67">第 11-1 章 · 边界、轮廓与形状（已分割目标）</text>
    <line x1="30" y1="48" x2="350" y2="48" stroke="#cde0d9"/>
    <text x="190" y="68" font-size="10.7" fill="#223e37"><tspan font-weight="700">外轮廓</tspan>：Moore 追踪 → Freeman 链码/形状数 → 傅里叶描述子</text>
    <text x="190" y="88" font-size="10.7" fill="#223e37"><tspan font-weight="700">内区域</tspan>：纯二值几何拓扑 (圆度/欧拉数) vs. 耦合灰度的矩 &amp; regionprops</text>

    <!-- 11-2 -->
    <rect x="384" y="14" width="352" height="94" rx="7" fill="#f7f5ee" stroke="#7a6f48" stroke-width="1.6"/>
    <text x="560" y="37" font-size="12.6" font-weight="700" fill="#574d2c">第 11-2 章 · 关键点检测与描述（免分割局部特征）</text>
    <line x1="400" y1="48" x2="720" y2="48" stroke="#e2dcc8"/>
    <text x="560" y="68" font-size="10.7" fill="#3d3722"><tspan font-weight="700">找角点</tspan>：FAST 圆周连续弧 · Harris 结构张量特征值判据</text>
    <text x="560" y="88" font-size="10.7" fill="#3d3722"><tspan font-weight="700">建描述</tspan>：BRIEF / LBP 相对大小二值码 · SIFT / SURF* 尺度旋转不变</text>

    <!-- 11-3 -->
    <rect x="14" y="122" width="352" height="94" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="190" y="145" font-size="12.6" font-weight="700" fill="#9c4c27">第 11-3 章 · 图像全局特征（整图/固定窗定长向量）</text>
    <line x1="30" y1="156" x2="350" y2="156" stroke="#e6d5c8"/>
    <text x="190" y="176" font-size="10.7" fill="#473226"><tspan font-weight="700">色彩与纹理</tspan>：颜色矩 / 聚合向量 CCV · GLCM · Gabor 滤波组</text>
    <text x="190" y="196" font-size="10.7" fill="#473226"><tspan font-weight="700">结构与深度</tspan>：HOG / PHOG / GIST 结构 · 深度全局特征与可解释性*</text>

    <!-- 11-4 -->
    <rect x="384" y="122" width="352" height="94" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="560" y="145" font-size="12.6" font-weight="700" fill="#27477a">第 11-4 章 · 特征匹配（描述子配对、全局指派与鲁棒拟合）</text>
    <line x1="400" y1="156" x2="720" y2="156" stroke="#ced9ec"/>
    <text x="560" y="176" font-size="10.7" fill="#1f3456"><tspan font-weight="700">描述子配对</tspan>：暴力匹配 BF · Lowe 比率检验 · 双向 BF · FLANN 索引</text>
    <text x="560" y="196" font-size="10.7" fill="#1f3456"><tspan font-weight="700">指派与除噪</tspan>：二分图匈牙利全局最优分配 · RANSAC 含外点鲁棒拟合</text>
  </g>
</svg>
<figcaption>第 11 章四大模块全景：已分割轮廓与区域形状矩（11-1）、局部关键点检测与描述（11-2）、整图全局特征（11-3）与特征及目标匹配（11-4）</figcaption>
</figure>

<h2 data-block-id="b-ch11-1-intro-logic">四大分支章节的核心脉络</h2>
<p data-block-id="b-ch11-1-intro-p2"><strong>第 11-1 章（边界、轮廓与形状）</strong>面向已被分割出的前景区域：既可沿外边界用 <a href="#chain-codes">11-1.1 节</a>的 Moore 顺时针追踪、Freeman 链码与形状数编码，或借 <a href="#boundary-descriptors">11-1.2 节</a>的多边形近似、极径标记与复数<strong>傅里叶描述子</strong>提取抗几何变换的轮廓特征；也可在 <a href="#region-features">11-1.3 节</a>深入区域内部，厘清<strong>纯二值几何形状量</strong>（面积、圆度、欧拉数）与<strong>耦合像素灰度值的统计矩</strong>（灰度加权质心、Hu 不变矩）及 <code>regionprops</code> 工具。</p>
<p data-block-id="b-ch11-2-intro-p2"><strong>第 11-2 章（关键点检测与描述）</strong>突破自然场景遮挡下难以完整分割的瓶颈，直接在灰度图上提取可重复定位的局部锚点：<a href="#keypoints">11-2.1 节</a>由“孔径问题”引出 <strong>FAST</strong> 圆周连续弧测试与 <strong>Harris</strong> 结构张量特征值角点判据；<a href="#binary-descriptors">11-2.2 节</a>并列讲解以像素相对大小关系生成抗光照二进制码的 <strong>BRIEF 与 LBP</strong>；<a href="#sift-features">11-2.3 节</a>拆解 <strong>SIFT</strong> 的 DoG 多尺度极值、主方向对齐与 128 维描述子闭环（附 <strong>SURF*</strong> 与积分图加速）。</p>
<p data-block-id="b-ch11-3-intro-p2"><strong>第 11-3 章（图像全局特征）</strong>解释为什么局部关键点个数不定、不能直接硬拼送入常规分类器，转而将整幅图（或固定检测窗）统一编码为定长特征向量：<a href="#glcm-gabor">11-3.1 节</a>从<strong>颜色矩与颜色聚合向量（CCV）</strong>起步，进而在空间邻接层面以<strong>灰度共生矩阵（GLCM）</strong>和 <strong>Gabor 多方向滤波器组</strong>刻画材质纹理；<a href="#hog-deep-features">11-3.2 节</a>以 <strong>HOG 方向梯度直方图</strong>及同族的 <strong>PHOG 空间金字塔、GIST 场景包络</strong>刻画全局几何轮廓结构；<a href="#deep-global-features">11-3.3 节 *</a>则专门探讨现代深度网络的<strong>全局特征提取位置</strong>（ResNet、ViT、自监督 DINO、自编码器瓶颈层与 BiGAN 编码器）以及<strong>深度模型的可视化与可解释性</strong>（高维降维、神经元激活最大化与 CAM / Grad-CAM 热点定位）。</p>
<p data-block-id="b-ch11-4-intro-p1"><strong>第 11-4 章（特征匹配）</strong>把提取出的特征真正用于跨图像配对与几何一致性筛选：<a href="#descriptor-matching">11-4.1 节</a>讲清两幅图之间的局部描述子距离配对（<strong>BF、Lowe 比率检验、双向 BF 与 FLANN</strong>）；<a href="#bipartite-matching">11-4.2 节</a>解决多目标一对一无冲突关联的 0-1 整数规划与<strong>二分图匈牙利算法</strong>全局最优分配；<a href="#ransac-fitting">11-4.3 节</a>针对匹配点集中残余的离群错配外点，系统展开<strong>RANSAC 随机抽样一致算法</strong>，为第 12 章立体视觉与全景图像拼接打通最后一道几何关口（跨时间帧的连续视频目标跟踪将在第 13 章系统展开）。</p>

<h2 data-block-id="b-ch11-1-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch11-1-goal-1">掌握 Moore 边界追踪终止准则、Freeman 链码的一阶模差分与形状数手算、轮廓傅里叶描述子的几何变换规律，能准确区分二值形状特征（圆度、欧拉数 $E = C - H$）与耦合灰度的图像矩（中心矩、归一化中心矩、Hu 不变矩）。</li>
  <li data-block-id="b-ch11-2-goal-1">理解局部孔径问题，掌握 FAST-9 判据与 Harris 结构张量两特征值 $(\lambda_1, \lambda_2)$ 的区域判别规律；理解 BRIEF 与 LBP 相对大小二值编码的抗光照本质，掌握 SIFT 实现尺度与旋转不变的核心步骤。</li>
  <li data-block-id="b-ch11-3-goal-1">掌握小矩阵灰度共生矩阵（GLCM）手算及五大统计指标含义、二维 Gabor“高斯窗 × 正弦波”构造、HOG 特征流程与总维数计算，了解常见深度网络提取全局特征的典型层位及模型可视化与可解释性方法。</li>
  <li data-block-id="b-ch11-4-goal-1">掌握浮点/二值描述子的距离选配原则，能给定距离矩阵手算单向 BF、双向 BF 与 Lowe 比率检验；理解多目标一对一分配的二分图匈牙利算法，掌握 RANSAC 含外点鲁棒模型拟合原理与理论最少抽样次数计算。</li>
</ul>

<h2 data-block-id="b-ch11-1-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch11-1-qp-list">
  <li><strong>链码归一化、傅里叶描述子与形状/矩分野</strong>：Freeman 链码用<strong>循环一阶模差分</strong>消除整步旋转、<strong>最小循环移位</strong>消除起点依赖得<strong>形状数</strong>；复数轮廓 $s[k]=x[k]+jy[k]$ 的<strong>平移仅改变直流项 $a[0]$</strong>，旋转与改起点不改非零频幅值 $|a[u]|$；圆度 $4\pi A/P^2$ 与<strong>欧拉数 $E=C-H$</strong> 仅取决于二值掩膜，而统计矩 $m_{pq}=\sum x^p y^q f(x,y)$ 同时耦合像素灰度（中心矩抗平移、归一化中心矩抗缩放、Hu 矩抗平缩旋）。<a class="qp-ref" href="#chain-codes">11-1.1 节</a><a class="qp-ref" href="#boundary-descriptors">11-1.2 节</a><a class="qp-ref" href="#region-features">11-1.3 节</a></li>
  <li><strong>FAST / Harris 角点与 BRIEF / LBP / SIFT 描述</strong>：Harris 结构张量 $M$ 两特征值<strong>均小为平坦、一大一小为边缘（$R\lt 0$）、均大且相当为角点（$R\gg 0$）</strong>（抗旋转但不抗缩放）；BRIEF 与 LBP 均以<strong>相对灰度大小比较</strong>生成二值码而对单调亮度变化免疫（汉明距离比对）；SIFT 每组检 $S$ 个尺度需 <strong>$S+2$ 层 DoG 与 $S+3$ 层高斯图</strong>，在三维 <strong>$26$ 邻域</strong>取极值，主方向对齐后按 $4\times 4\times 8$ 拼成 <strong>$128$ 维</strong>向量。<a class="qp-ref" href="#keypoints">11-2.1 节</a><a class="qp-ref" href="#binary-descriptors">11-2.2 节</a><a class="qp-ref" href="#sift-features">11-2.3 节</a></li>
  <li><strong>颜色矩 / CCV、GLCM、Gabor、HOG 与深度全局特征</strong>：颜色一至三阶矩浓缩整体均值、标准差与偏度，<strong>颜色聚合向量（CCV）</strong>按连通域面积门限拆分为聚合与非聚合像素以区分大色块与细碎点；$M\times N$ 图像水平向右一步的 GLCM 总配对数恒为 $M(N-1)$，元素越集中于<strong>主对角线</strong>则同质性高、对比度低；Gabor 由<strong>高斯核 × 正弦平面波</strong>构成多尺度多方向滤波组；HOG 采用 <strong>$0^\circ\sim 180^\circ$ 无符号梯度</strong>分 $9$ 柱在 Cell 投票、重叠 Block 内归一化拼接；深度全局特征常取自分类头前的 <strong>GAP 层 / ViT <code>[class]</code> 向量</strong>、自监督教师主干、自编码器<strong>瓶颈层</strong>或 BiGAN 编码器输出，并借 t-SNE/UMAP 降维、激活最大化与 <strong>Grad-CAM</strong> 检验可解释性。<a class="qp-ref" href="#glcm-gabor">11-3.1 节</a><a class="qp-ref" href="#hog-deep-features">11-3.2 节</a><a class="qp-ref" href="#deep-global-features">11-3.3 节</a></li>
  <li><strong>描述子匹配（BF / Lowe 比率 / 双向 BF / FLANN）</strong>：浮点特征配<strong>欧氏距离</strong>，二值位串配<strong>汉明距离</strong>；<strong>Lowe 比率检验</strong>仅接受最近邻与次近邻之比 $d_1/d_2 \lt \tau$（$\tau$ 越小越严格）以剔除重复纹理歧义；<strong>双向 BF</strong> 要求互为最近邻以消除多对一错配；<strong>FLANN</strong> 用随机 KD 树/K-means 树（浮点）或 LSH（二值）加速大库检索。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>二分图全局分配与 RANSAC 鲁棒模型拟合</strong>：多对多无争抢一对一配对建模为最小化总代价的 0-1 规划<strong>二分图线性指派问题（匈牙利算法 $O(N^3)$ 求精确全局最优）</strong>；面对含离群外点的模型拟合，普通最小二乘法易被强外点平方残差严重带偏，而 <strong>RANSAC</strong> 每次随机抽取最小样本数 $k$ 拟合候选模型并统计内点投票，在置信度 $p$、外点比例 $\varepsilon$ 下所需抽样轮数为 $N \ge \ln(1-p)/\ln(1-(1-\varepsilon)^k)$。<a class="qp-ref" href="#bipartite-matching">11-4.2 节</a><a class="qp-ref" href="#ransac-fitting">11-4.3 节</a></li>
</ul>
`));

cp('11-1','1','chain-codes','边界追踪与链码','Moore 顺时针边界追踪 · Freeman 方向链码 · 一阶模差分与形状数',reading(H`
<p data-block-id="ch11-1-hook">分割算法输出的二值掩膜只是一张标明哪些像素为 <code>1</code>、哪些像素为 <code>0</code> 的静态网格，它并没有告诉计算机“沿着目标外轮廓走一圈，先后经过哪些点”。要想紧凑地编码一条轮廓，第一步就是把杂乱无序的边界像素排成首尾相接的<strong>有序点列</strong>，随后再用方向步进码代替冗长的二维坐标。</p>

<h2 data-block-id="ch11-1-moore">1. Moore 边界追踪：把无序掩膜排成有序闭合轮廓</h2>
<p data-block-id="iq-20261108-moore-link"><strong>Moore 边界追踪算法</strong>用一套类似“左手扶着背景墙顺时针摸索”的局部规则，自动将连通前景的外轮廓排成有序序列：先按从上到下、从左到右逐行扫描，找到最左上角的第一个前景像素作为起点 $b_0$（它正左方紧邻的那个背景像素记为初始回溯点 $c_0$）。每当走到当前边界点 $b_k$ 时，从上一步刚进入之前的背景邻居 $c_k$ 出发，按<strong>顺时针次序</strong>依次检查 $b_k$ 的 8-邻域——碰到的<strong>第一个前景像素</strong>即为下一个边界点 $b_{k+1}$，而紧挨在 $b_{k+1}$ 前面刚刚查过的那个背景像素则更新为新的回溯点 $c_{k+1}$。</p>
<p data-block-id="b-ch11-1-moore-stop">这里有一个极易出错的工程细节——<strong>什么时候才算走完一整圈？</strong>算法绝不能“一旦再次踩到起点 $b_0$ 就立刻停下”（见下图 b）：试想一个上下两环在中间共用单个像素的“8”字形前景，只走完上半圈就会提前途经细腰点，若 $b_0$ 恰在单像素连接处便会半途而废。正确的闭合判据（Jacob 停止准则）是：<strong>不仅当前位置回到 $b_0$，而且下一步迈出的点也恰好重现最初第一步的 $b_1$（即以完全相同的进入方向再次经过有向边 $b_0 \to b_1$）</strong>，此时才宣告整圈严丝合缝地闭合。</p>
${cf('b-ch11-1-moore-fig','ch11-1-moore-trace-schematic','Moore 顺时针边界追踪原理与终止判据：(a) 在当前边界点 b_k 处从上一背景回溯点 c_k 出发顺时针扫描 8-邻域，碰到的首个前景定为 b_{k+1}，其紧邻前驱背景格更新为 c_{k+1}；(b) 单像素细腰“8”字形区域中，唯有满足 Jacob 有向边闭合准则（再次迈出 b₀ → b₁）方可避免半程截断')}

<h2 data-block-id="b-d6982e77fa184d89">2. Freeman 链码与起点、旋转归一化（形状数）</h2>
<p data-block-id="b-e68a80ed9b894f1e">一旦边界排成了有序点列，相邻两点只差一个网格步长，根本无需重复存储每个点的完整二维坐标 $(x,y)$——只需记下起点坐标，随后每一步用一个 $0\sim 7$（或 $0\sim 3$）的小整数标明迈步方向即可完整重建整条数字边界，这就是 1961 年提出的 <strong>Freeman 链码（Chain Code）</strong>。标准的 8-方向逆时针编码约定为：<code>0</code> 向右、<code>1</code> 右上、<code>2</code> 向上、<code>3</code> 左上、<code>4</code> 向左、<code>5</code> 左下、<code>6</code> 向下、<code>7</code> 右下（若采用 4-方向编码则依次以 <code>0, 1, 2, 3</code> 表示右、上、左、下）。实际工程中往往先将边界重采样到略粗的辅助网格上再编码，以免单像素级的细微锯齿抖动干扰链码。</p>
${cf('b-2a4844716e984e9d','C11-1-019-02','轮廓重采样后的有序边界点与 8-方向 Freeman 链码示例')}
<p data-block-id="ch11-1-lab1-lead">下面沿着示例轮廓逐点核对链码序列 <code>00056664442131</code>，并观察 Moore 边界追踪如何从二值前景生成闭合有序链码：</p>
${lab('chain-walk-lab','链码序列逐步追踪','移动点序号核对坐标与方向码；展开 Moore 探究可编辑二值形状并自动追踪生成链码。')}
<p data-block-id="b-fa9f64ab989d4330">原始链码虽然极其紧凑，但它直接受<strong>追踪起点</strong>和<strong>目标旋转角度</strong>的左右：换一个起点，同一条闭合轮廓的链码就会发生循环移位；把目标在网格上逆时针旋转 $45^\circ$（8-方向）或 $90^\circ$（4-方向），每个方向码又会整体加上一个常数偏移！我们分两步把这两个干扰统统消除：</p>
<ol data-block-id="ch11-1-norm-steps">
  <li><strong>循环一阶模差分（消除整步旋转偏移）</strong>：不记每一步的绝对方向 $c_i$，改记当前步相对于上一步<strong>逆时针拐过了几个方向单位</strong>（闭合轮廓首尾相连，第 1 步需减去最后一步，8-方向取 $\bmod 8$，4-方向取 $\bmod 4$）：
  ${formula('b-4925f1535ca64e7b',H`d_i = (c_i - c_{i-1}) \bmod M,\qquad M \in \{4, 8\}`)}
  例如单位正方形的逆时针 4-方向链码 <code>0123</code> 旋转 $90^\circ$ 后变为 <code>1230</code>，两者的循环模 4 差分均为 <code>1111</code>（记录四个 $90^\circ$ 左转角），整步方向偏移被彻底抵消！</li>
  <li><strong>最小循环整数（消除起点依赖 $\to$ 形状数 Shape Number）</strong>：把闭合的一阶差分序列看作一个首尾相接的圆环，列出从任意位置切开读出的所有循环移位写法，挑出<strong>按字典序（十进制整数）最小</strong>的那一串，定义为该边界唯一的<strong>形状数（Shape Number，其长度称为形状数的阶）</strong>。这样无论从哪个边界点出发、也无论按网格对齐旋转多少个整步，同一个形状都会收敛到唯一的形状数！（注：若图像发生任意非整倍角度的连续旋转，离散栅格阶梯数会发生改变，此时更适合采用下一节的傅里叶描述子。）</li>
</ol>
`)+lab('chain-lab','链码的起点与旋转归一化','沿用闭合链码序列 00056664442131，改变起点与整步方向偏移，比较原始链码、一阶差分与唯一形状数。')+reading(H`
${codeExample('b-second-chain-core', {
  title: '提取闭合边界并计算 8-方向 Freeman 链码、一阶模差分与形状数',
  matlab: {
    filename: 'chain_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（提供 bwboundaries）。',
    key: H`B = bwboundaries(BW, 8, 'noholes');
p = B{1}; delta = diff(p, 1, 1);                  % 相邻边界点行列位移 [dy, dx]
dirs = [0 1; -1 1; -1 0; -1 -1; 0 -1; 1 -1; 1 0; 1 1]; % 0~7 逆时针方向表
[~, idx] = ismember(delta, dirs, 'rows');
c = idx - 1;                                      % 8-方向 Freeman 链码
d = mod(c - [c(end); c(1:end-1)], 8);             % 循环一阶模 8 差分`,
    full: H`clear; clc; close all;
% 构造一个 L 形二值工件掩膜（也可替换为 imread 本地二值图）
BW = false(12, 12);
BW(3:9, 3:5) = true;
BW(7:9, 3:9) = true;

B = bwboundaries(BW, 8, 'noholes');
p = B{1};
delta = diff(p, 1, 1);
dirs = [0 1; -1 1; -1 0; -1 -1; 0 -1; 1 -1; 1 0; 1 1];
[valid, idx] = ismember(delta, dirs, 'rows');
c = (idx(valid) - 1)';                            % 行向量链码
d = mod(c - [c(end), c(1:end-1)], 8);             % 循环一阶模 8 差分

% 枚举所有循环移位求字典序最小的形状数
K = numel(d);
shifts = strings(K, 1);
for k = 0:K-1
    shifts(k+1) = join(string(circshift(d, -k)), "");
end
shape_num = min(shifts);

fprintf('原始 8-方向链码 (%d 阶): %s\\n', K, join(string(c), ""));
fprintf('循环一阶模 8 差分      : %s\\n', join(string(d), ""));
fprintf('唯一形状数             : %s\\n', shape_num);
figure; imshow(BW, 'InitialMagnification', 2400); hold on;
plot(p(:,2), p(:,1), 'r.-', 'LineWidth', 1.8, 'MarkerSize', 14);
title('Moore 边界追踪与有序轮廓');`
  },
  python: {
    filename: 'chain_code_shape_number.py',
    env: '依赖 numpy, matplotlib：pip install numpy matplotlib',
    key: H`# Moore 8-邻域顺时针追踪方向与 Freeman 0~7 逆时针码映射
FREEMAN = {(0,1):0, (-1,1):1, (-1,0):2, (-1,-1):3, (0,-1):4, (1,-1):5, (1,0):6, (1,1):7}
c = [FREEMAN[(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1])] for i in range(len(pts)-1)]
d = [(c[i] - c[i - 1]) % 8 for i in range(len(c))]            # 循环一阶模 8 差分
shape_num = min(d[k:] + d[:k] for k in range(len(d)))         # 最小循环移位得形状数`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

def moore_trace(bw):
    # 顺时针 8 邻域偏移表 (dr, dc)
    cw = [(0,-1), (-1,-1), (-1,0), (-1,1), (0,1), (1,1), (1,0), (1,-1)]
    fg = np.argwhere(bw > 0)
    b0 = tuple(fg[0])
    c0 = (b0[0], b0[1] - 1)
    pts = [b0]
    b, c = b0, c0
    first_b1 = None
    while True:
        start = cw.index((c[0] - b[0], c[1] - b[1]))
        for step in range(1, 9):
            dr, dc = cw[(start + step) % 8]
            nb = (b[0] + dr, b[1] + dc)
            if 0 <= nb[0] < bw.shape[0] and 0 <= nb[1] < bw.shape[1] and bw[nb] > 0:
                prev_dr, prev_dc = cw[(start + step - 1) % 8]
                nc = (b[0] + prev_dr, b[1] + prev_dc)
                break
        if first_b1 is None:
            first_b1 = nb
        elif b == b0 and nb == first_b1:
            break
        pts.append(nb)
        b, c = nb, nc
    return pts

BW = np.zeros((12, 12), dtype=np.uint8)
BW[2:9, 2:5] = 1
BW[6:9, 2:9] = 1

pts = moore_trace(BW)
FREEMAN = {(0,1):0, (-1,1):1, (-1,0):2, (-1,-1):3, (0,-1):4, (1,-1):5, (1,0):6, (1,1):7}
c = [FREEMAN[(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1])] for i in range(len(pts)-1)]
d = [(c[i] - c[i - 1]) % 8 for i in range(len(c))]
shape_num = min(d[k:] + d[:k] for k in range(len(d)))

print('原始 8-方向链码:', ''.join(map(str, c)))
print('一阶模 8 差分  :', ''.join(map(str, d)))
print('唯一形状数     :', ''.join(map(str, shape_num)))`
  }
})}
${reviewHeading('b-ch11-1-1-review')}
${quiz('chain-shape-num',H`设某闭合边界采用 4-方向逆时针链码（<code>0</code> 右、<code>1</code> 上、<code>2</code> 左、<code>3</code> 下）编码得到序列 <code>003221</code>。它的循环一阶模 4 差分及最终形状数分别是多少？`,['一阶差分为 303303，形状数为 033033','一阶差分为 033033，形状数为 033033','一阶差分为 103303，形状数为 031033'],0,H`注意闭合轮廓的<strong>首项必须减去末项</strong>：首项 $(0 - 1)\bmod 4 = (-1)\bmod 4 = 3$，后续依次为 $(0-0)\bmod 4 = 0$、$(3-0)\bmod 4 = 3$、$(2-3)\bmod 4 = 3$、$(2-2)\bmod 4 = 0$、$(1-2)\bmod 4 = 3$，故一阶差分为 <code>303303</code>；将其看作圆环枚举所有循环移位，字典序最小者为从第 2 位起读出的 <code>033033</code>。`)}
${exercise('ch11-1-chain-handcalc', {
  badge: '手算推演题',
  title: '矩形轮廓旋转前后的 4-方向链码与形状数不变性核验',
  prompt: H`<p>在离散网格上有一个宽为 $2$ 步、高为 $1$ 步的水平小矩形轮廓，从左下角顶点出发<strong>顺时针</strong>绕行一圈的位移依次为：向上 $1$ 步 $\to$ 向右 $2$ 步 $\to$ 向下 $1$ 步 $\to$ 向左 $2$ 步。采用标准 4-方向链码约定（<code>0</code> 向右、<code>1</code> 向上、<code>2</code> 向左、<code>3</code> 向下）：</p>
  <p>（1）写出该矩形原始的 6 阶 4-方向链码 $c$，计算循环一阶模 4 差分 $d_i = (c_i - c_{i-1})\bmod 4$ 及对应的形状数；<br>
  （2）将该矩形整体<strong>逆时针旋转 $90^\circ$</strong>（变为宽 $1$ 步、高 $2$ 步的竖直矩形），并改从右上角顶点出发顺时针绕行一圈，重新写出新链码 $c'$ 与其形状数，核验两者是否严格一致。</p>`,
  hint: H`顺时针左转/右转在逆时针编号体系下每次右转 90° 对应 $(c_i - c_{i-1}) \bmod 4 = 3$，直行一步对应差分为 $0$；注意首项 $d_0 = (c_0 - c_5)\bmod 4$。`,
  answer: H`<p><strong>（1）水平矩形计算：</strong></p>
  <ul>
    <li>按“上 1、右 2、下 1、左 2”对应的 4-方向码依次为：$c = \mathtt{100322}$。</li>
    <li>逐位计算循环模 4 差分（首项用 $c_0 - c_5 = 1 - 2 = -1 \equiv 3 \pmod 4$）：$d = \mathtt{330330}$。</li>
    <li>枚举 <code>330330</code> 的全部 6 种循环移位（<code>330330</code>、<code>303303</code>、<code>033033</code>、<code>330330</code>…），字典序最小串即<strong>形状数为 <code>033033</code></strong>。</li>
  </ul>
  <p><strong>（2）逆时针旋转 $90^\circ$ 并更换起点后核验：</strong></p>
  <ul>
    <li>竖直矩形从右上角出发顺时针走一圈，位移依次为“下 2、左 1、上 2、右 1”，新链码为 $c' = \mathtt{332110}$（与原链码外观完全不同）。</li>
    <li>计算循环模 4 差分：首项 $(3 - 0)\bmod 4 = 3$，后续依次为 $0, 3, 3, 0, 3$，得到 $d' = \mathtt{303303}$。</li>
    <li>取最小循环移位同样收敛到 <strong><code>033033</code></strong>！直观验证了形状数对<strong>任意起点更换</strong>与<strong>$90^\circ$ 整步旋转</strong>的完全不变性。</li>
  </ul>`
})}
`));

cp('11-1','2','boundary-descriptors','多边形、边界标记与傅里叶描述子','最小周长多边形（MPP） · 极径边界标记函数 · 复数轮廓傅里叶描述子',reading(H`
<p data-block-id="ch11-2-hook">拿到 11-1.1 节追踪出的有序闭合边界点列 $(x_0, y_0), (x_1, y_1), \dots, (x_{K-1}, y_{K-1})$ 后，像素级的数字轮廓往往带着细碎的栅格阶梯，点数也动辄成百上千。怎样用更精炼的几何骨架或少量全局系数抓住轮廓的本质形态？下面沿着“几何折线近似 $\to$ 一维角度函数转换 $\to$ 复平面频域截断”介绍三种经典的边界表示与描述方法。</p>

<h2 data-block-id="ch11-2-mpp">1. 最小周长多边形（MPP）与极径边界标记函数 $r(\theta)$</h2>
<p data-block-id="b-f24e9e97a7ce4f99">最直观的轮廓简化是用折线段代替曲折的像素阶梯，即<strong>多边形近似</strong>。为了在抹平栅格锯齿的同时守住真正的几何拐角，经典方法是<strong>最小周长多边形（Minimum-Perimeter Polygon, MPP，见下图）</strong>：沿着数字边界内外两侧砌出一圈宽度为一个网格单元的“空心走廊围墙”，再想象把一根闭合橡皮筋放进走廊通道里任其自然收缩绷紧——橡皮筋最终紧贴着内凸角（内墙拐点）和外凹角（外墙拐点）折成的最短闭合多边形就是 MPP。网格单元越大，过滤掉的局部小起伏越多，留下的顶点越精简。</p>
${cf('b-ch11-1-mpp-fig','ch11-1-mpp-corridor','最小周长多边形（MPP）几何图解：(a) 原始像素级数字边界充满直角栅格锯齿；(b) 在一格宽空心走廊围墙内让闭合橡皮筋自然收缩绷紧，自动抹平微小栅格阶梯并锁定真实几何拐角')}
<p data-block-id="b-3a3d7c5dd2424b45">第二条思路是<strong>几何降维</strong>：把二维平面上的闭合边界映射成一条一维波形曲线，称为<strong>边界标记函数（Signature）</strong>。最常用的做法是以目标质心 $(x_c, y_c)$ 为极坐标原点，记录从质心出发沿角度 $\theta \in [0, 2\pi)$ 到边界的距离 $r(\theta)$：</p>
<ul data-block-id="ch11-2-signature-props">
  <li><strong>几何辨识一目了然</strong>：圆心到圆周处处等距，因此圆的 $r(\theta)$ 是一条平坦的水平常数线；而正方形有四个向外突出的对角顶点，其 $r(\theta)$ 呈现整齐的四峰周期波！</li>
  <li><strong>几何变换极易归一化</strong>：因为参考原点就定在质心上，目标平移完全不改变 $r(\theta)$；目标旋转只相当于把一维波形沿横轴 $\theta$ 循环平移（以曲线全局最大值处对齐起点即可消除旋转）；目标缩放只按比例拉伸纵轴幅值（将幅值线性归一化到 $[0, 1]$ 即可消除尺度差异）。</li>
</ul>
${cf('b-f1d39492eff446b7','C11-1-045-00','圆形与正方形的质心极径边界标记函数 r(θ) 对比')}

<h2 data-block-id="b-2c75e7eb081341db">2. 复数轮廓的傅里叶描述子（Fourier Descriptors）</h2>
<p data-block-id="b-f6a129aa09c040b5">当物体轮廓存在较深凹湾甚至盘旋结构（非星形区域）时，从质心射出的一条射线可能会穿过边界好几次，使极径 $r(\theta)$ 变成棘手的多值函数。有没有一种无论轮廓多么曲折都能单值无损编码、还能像频率域低通滤波一样自由控制精细度的一维表示？答案是<strong>把图像二维平面直接看作复平面</strong>：将有序边界上的第 $k$ 个点 $(x[k], y[k])$ 写成一个复数 $s[k] = x[k] + j\,y[k]$（横坐标存实部、纵坐标存虚部，$k = 0, 1, \dots, K-1$），再对这串长度为 $K$ 的一维复数序列做第 4-1 章熟悉的<strong>一维离散傅里叶变换（DFT）</strong>：</p>
${formula('b-bd9bf04e99f14446',H`a[u] = \sum_{k=0}^{K-1} s[k]\,e^{-j2\pi uk/K},\qquad s[k] = \frac{1}{K}\sum_{u=0}^{K-1} a[u]\,e^{j2\pi uk/K}`)}
<p data-block-id="b-47527108a44a4a39">得到的频域复系数 $a[u]$ 就称为该边界的<strong>傅里叶描述子</strong>。注意这里的“频率 $u$”描述的是<strong>沿着闭合轮廓走一圈时，横纵坐标随步号 $k$ 摆动的快慢</strong>，各阶系数分工鲜明：</p>
<ul data-block-id="ch11-2-fd-meaning">
  <li><strong>零频直流项 $a[0]$</strong>：除以 $K$ 后就是所有边界点的平均复坐标（轮廓几何中心），只决定轮廓<strong>整体摆在画布哪个位置</strong>；</li>
  <li><strong>最低频谐波对（$u = +1$ 与 $u = K-1$ 即 $-1$ 阶等少量低频项）</strong>：像一对相反方向匀速旋转的圆周相量，勾勒出目标的<strong>圆或椭圆基本大轮廓与主朝向</strong>；</li>
  <li><strong>中高频谐波项</strong>：逐层雕刻出尖锐的转角、手指状凹凸分叉与像素级细微锯齿。</li>
</ul>
${cf('b-18dcd543d6c340a0','C11-1-056-01','将二维闭合轮廓表示为复平面有序序列 s(k) = x(k) + jy(k)')}
<p data-block-id="b-50f11833567d407d">更精妙的是，二维刚体变换在傅里叶描述子上全部化作了极其清爽的代数规则，只需简单归一化就能构造出几何不变轮廓特征：</p>
${table('b-ch11-1-fd-invariance-tbl', ['轮廓几何变化', '复序列 s[k] 的变化', '傅里叶描述子 a[u] 的对应变化', '构造不变量的归一化做法'], [
  ['整体平移 (Δx, Δy)', H`$s[k] + (\Delta x + j\Delta y)$`, H`仅直流项 $a[0]$ 加上 $K(\Delta x + j\Delta y)$，其余 $u \ne 0$ 项<strong>完全不变</strong>`, H`直接丢弃或置零直流项 $a[0] = 0$`],
  ['均匀缩放 α 倍', H`$\alpha\,s[k]$`, H`全体系数同步乘以常数 $\alpha\,a[u]$`, H`将各阶系数除以第一主谐波幅值 $|a[1]|$`],
  ['绕原点旋转 θ 角', H`$s[k]\,e^{j\theta}$`, H`全体系数同步乘以常相位因子 $a[u]\,e^{j\theta}$`, H`取复系数模长 $|a[u]|$（相位被消去）`],
  ['追踪起点移位 k₀ 步', H`$s[(k - k_0)\bmod K]$`, H`乘以线性相移 $a[u]\,e^{-j2\pi u k_0 / K}$`, H`取模长 $|a[u]|$ 同样<strong>完全不受起点移位影响</strong>`]
])}
<p data-block-id="b-ch11-1-fd-lab-lead">哪怕一条复杂染色体或叶片轮廓有近三千个边界点，往往只需保留正负最低频的十几对系数（其余高频统统置零再做 IDFT），就能以不到 $1\%$ 的数据量平滑重建出几乎不失真的整体形状！在下方交互实验中从仅留直流项开始，逐对增加保留的低频傅里叶描述子，亲眼观察一个静止点如何生长成椭圆、再一步步长出完整棱角：</p>
${lab('contour-process-lab','复数边界的 DFT 与重建','沿用闭合轮廓序列，从直流项开始逐步增加保留的低频系数对，观察轮廓如何由粗到细重建。')}
${codeExample('b-second-contour-core', {
  title: '复数轮廓构建与低频傅里叶描述子截断重建',
  matlab: {
    filename: 'contour_demo.m',
    env: '需要 MATLAB Image Processing Toolbox。',
    key: H`B = bwboundaries(BW, 8, 'noholes'); p = B{1}(1:end-1, :); % 去掉重复闭合末点
z = p(:, 2) + 1i * p(:, 1);       % 构造复数轮廓序列 s = x + j*y
F = fft(z); N = numel(z);
k = (0:N-1)';
keep = min(k, N - k) <= 5;        % 仅保留直流与正负前 5 阶低频项
z_rec = ifft(F .* keep);          % 逆变换得到平滑近似轮廓`,
    full: H`clear; close all;
% 生成带五个凸瓣的星形叶片测试掩膜（也可换为 imread 读取本地二值图）
[X, Y] = meshgrid(linspace(-1, 1, 240));
[TH, R] = cart2pol(X, Y);
BW = R <= (0.58 + 0.20 * cos(5 * TH + 0.4));

B = bwboundaries(BW, 8, 'noholes');
p = B{1}(1:end-1, :);
z = p(:, 2) + 1i * p(:, 1);
F = fft(z); N = numel(z);
k = (0:N-1)';

figure('Position', [100, 100, 920, 300]);
orders = [1, 5, 15];
for i = 1:3
    keep = min(k, N - k) <= orders(i);
    z_rec = ifft(F .* keep);
    subplot(1, 3, i);
    plot(real(z), imag(z), 'Color', [0.75 0.8 0.78], 'LineWidth', 1.2); hold on;
    plot(real(z_rec), imag(z_rec), 'r-', 'LineWidth', 1.8);
    axis equal ij; title(sprintf('保留 ±%d 阶 (共 %d/%d 项)', orders(i), sum(keep), N));
end`
  },
  python: {
    filename: 'fourier_descriptors_demo.py',
    env: '依赖 numpy, scikit-image, matplotlib：pip install numpy scikit-image matplotlib',
    key: H`contour = find_contours(BW, level=0.5)[0][:-1]     # 提取有序边界点 (row, col)
z = contour[:, 1] + 1j * contour[:, 0]             # 复数序列 s[k] = x[k] + j*y[k]
F = np.fft.fft(z); N = len(z)
freqs = np.minimum(np.arange(N), N - np.arange(N)) # 各下标对应的环绕频率阶数
z_rec = np.fft.ifft(F * (freqs <= 5))              # 仅保留直流与 ±1..±5 阶低频重建`,
    full: H`import numpy as np
from skimage.measure import find_contours
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

yy, xx = np.mgrid[-1:1:240j, -1:1:240j]
th, r = np.arctan2(yy, xx), np.hypot(xx, yy)
BW = (r <= 0.58 + 0.20 * np.cos(5 * th + 0.4)).astype(float)

contour = find_contours(BW, level=0.5)[0][:-1]
z = contour[:, 1] + 1j * contour[:, 0]
F = np.fft.fft(z)
N = len(z)
freqs = np.minimum(np.arange(N), N - np.arange(N))

fig, axes = plt.subplots(1, 3, figsize=(10, 3.4))
for ax, m in zip(axes, [1, 5, 15]):
    keep = freqs <= m
    z_rec = np.fft.ifft(F * keep)
    ax.plot(z.real, z.imag, color='#bcc7c2', lw=1.3, label='原始轮廓')
    ax.plot(z_rec.real, z_rec.imag, color='#c96432', lw=1.9, label=f'±{m} 阶重建')
    ax.invert_yaxis(); ax.set_aspect('equal')
    ax.set_title(f'保留 ±{m} 阶 ({int(keep.sum())}/{N} 项)')
    ax.legend(fontsize=8)
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-1-2-review')}
${quiz('fd-transform-quiz',H`对一条闭合轮廓提取长度为 $K$ 的复数傅里叶描述子 $a[0], a[1], \dots, a[K-1]$。若将图像中的该目标<strong>整体向右下方平移 $(30, 50)$ 个像素，同时更换边界追踪的起始顶点</strong>，那么非零频描述子的幅值 $|a[u]|$（$u = 1, 2, \dots, K-1$）会发生什么变化？`,['完全保持不变','整体加上常数偏移','随起点位移发生循环移位'],0,H`平移相当于给复序列每个点加上复常数 $\Delta z = 30 + j50$，在 DFT 中<strong>只影响零频直流项 $a[0]$</strong>，对所有 $u \ne 0$ 项贡献严格为 $0$；而更换追踪起点对应复序列循环移位 $s[k - k_0]$，在频域仅乘以模长为 $1$ 的旋转相移因子 $e^{-j2\pi u k_0/K}$，取模长 $|a[u]|$ 后相移亦完全消去，因此所有非零频幅值<strong>完全保持不变</strong>。`)}
`));

cp('11-1','3','region-features','形状、矩与 regionprops 详解','纯二值几何形状与欧拉数 · 结合像素灰度的图像矩 · regionprops 全景对照',reading(H`
<p data-block-id="ch11-3-hook">前两节聚焦在目标的外圈边界线上；而在工业零件质检、病理细胞筛查以及贯穿全书的<strong>米粒计数与品质分级</strong>中，直接利用整个连通区域内部的所有像素来计算<strong>形状特征（Shape）与图像矩（Moments）</strong>往往更加稳健。初学者在上手时最值得先想透一个核心问题：<strong>“形状”和“矩”究竟有什么本质区别？</strong></p>

<h2 data-block-id="b-ch11-1-shape-vs-moment-h2">1. 本质辨析：纯二值图的“形状” vs. 同时考虑灰度值的“矩”</h2>
<p data-block-id="b-ch11-1-shape-vs-moment-p1">一句话就能抓准两者的分野：<strong>几何与拓扑形状特征定义在二值掩膜 $BW(x,y) \in \{0, 1\}$ 上，区域内所有前景像素一律平权（只看“占地版图长什么样”）；而图像矩定义在灰度分布函数 $f(x,y)$ 上，同时把每个像素的真实灰度值当作该点的“局部密度/质量”纳入加权统计！</strong></p>
<p data-block-id="b-ch11-1-shape-vs-moment-p2">观察下方三幅对比图：图 (a) 中的面积、外接矩形、凸包、实度与等效椭圆都只取决于二值剪影；而在图 (b) 与图 (c) 中，同一枚圆形硬币具有<strong>分毫不差的二值圆形掩膜 $BW$</strong>——因此无论光照均匀还是右侧出现强烈反光，它的二值面积、周长、圆度和<strong>几何质心（<code>Centroid</code>，青色方块）</strong>都纹丝不动地锁在圆心 $(60, 60)$；但一旦把真实灰度 $I(x,y)$ 作为质量权重代入矩公式，右侧高光区的像素“更重”，<strong>灰度加权质心（<code>WeightedCentroid</code>，橙色三角）</strong>与高阶灰度中心矩就会灵敏地向高光或高密度核一侧偏移，帮我们揪出目标内部的偏光、镀层不均或细胞核偏位！</p>
${cf('b-ch11-1-shape-gray-fig','ch11-1-shape-vs-gray-moments','纯二值掩膜形状特征（a）与结合像素真实灰度的矩特征对比（b、c）：同一圆形掩膜在侧向偏光下几何质心保持不变，而灰度加权质心明显移向亮侧')}

<h2 data-block-id="ch11-3-geom">2. 二值形状的几何与拓扑描述子</h2>
<p data-block-id="b-5b0c6c954ecc4dec">只看二值连通前景区域 $BW(x,y)\in\{0,1\}$ 时，最核心的无量纲形状与拓扑指标包括：</p>
<ul>
  <li data-block-id="b-ch11-1-geom-li1"><strong>面积 $A$、周长 $P$ 与圆度（Circularity）</strong>：面积 $A$ 为区域内前景像素总数；周长 $P$ 为沿外边界一圈的长度（8-方向链码中横竖步计 $1$、对角步计 $\sqrt{2}$）。将两者组合成无量纲比例，即可消除放大缩小的影响：
  ${formula('b-a640ee7e65e6497c',H`C = \frac{P^2}{A},\qquad R = \frac{4\pi A}{P^2},\qquad d_{\mathrm{eq}} = 2\sqrt{\frac{A}{\pi}}`,'C 为紧致度（正圆取最小值 4π），R 为圆度（正圆取理论上限 1，越狭长或越曲折越趋向 0），d_eq 为等面积圆的等效直径。')}</li>
  <li data-block-id="b-ch11-1-geom-li2"><strong>凸包实度（Solidity）与等效椭圆偏心率（Eccentricity）</strong>：用一根橡皮筋从外围把区域紧紧包住得到的最小凸多边形称为<strong>凸包（Convex Hull）</strong>，区域面积与凸包面积之比 $\mathrm{Solidity} = A / A_{\mathrm{convex}} \in (0, 1]$ 直接度量边缘是否有明显凹陷缺口（如图 a 带缺口零件的实度降至 $0.91$）；而拟合一个与该二值区域具有相同二阶中心矩的<strong>等效椭圆</strong>，焦距与长轴之比即为偏心率（正圆为 $0$，细长线段趋近 $1$）。</li>
  <li data-block-id="b-ch11-1-geom-li3"><strong>拓扑欧拉数（Euler Number）</strong>：把图案画在橡皮膜上任意拉伸扭曲（只要不撕裂、不粘合）依然严格守恒的拓扑不变量，定义为连通分量数 $C$ 与内部孔洞数 $H$ 之差：
  ${formula('ch11-3-euler',H`E = C - H`)}
  例如实心字母 <code>C</code> 无孔（$C=1, H=0 \Rightarrow E=1$），字母 <code>O</code> 含单孔（$C=1, H=1 \Rightarrow E=0$），数字 <code>8</code> 含双孔（$C=1, H=2 \Rightarrow E=-1$）。即使手写字体歪斜拉伸，欧拉数也能瞬间将它们分入不同拓扑大类：</li>
</ul>
<figure data-block-id="b-euler-svg-diagram" class="reading-figure">
<svg viewBox="0 0 680 172" role="img" aria-label="二维连通区域的欧拉数拓扑示例" style="width:100%;max-width:660px;height:auto;display:block;margin:0 auto;background:#fffdf8;border:1px solid #d8dfd8;border-radius:10px;padding:8px 6px">
  <g transform="translate(36,16)">
    <rect x="0" y="0" width="180" height="106" rx="10" fill="#f7f4ec" stroke="#d8dfd8"/>
    <rect x="52" y="21" width="76" height="64" rx="14" fill="#267b70"/>
    <text x="90" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2421">实心连通块（如 I、C）</text>
    <text x="90" y="147" text-anchor="middle" font-size="12.5" fill="#1d5e55">C = 1，H = 0  ⇒  E = 1</text>
  </g>
  <g transform="translate(250,16)">
    <rect x="0" y="0" width="180" height="106" rx="10" fill="#f7f4ec" stroke="#d8dfd8"/>
    <path d="M90 15 A38 38 0 1 1 89.9 15 Z M90 35 A18 18 0 1 0 90.1 35 Z" fill="#267b70" fill-rule="evenodd"/>
    <text x="90" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2421">单孔圆环（如 O、D）</text>
    <text x="90" y="147" text-anchor="middle" font-size="12.5" fill="#8b4d27">C = 1，H = 1  ⇒  E = 0</text>
  </g>
  <g transform="translate(464,16)">
    <rect x="0" y="0" width="180" height="106" rx="10" fill="#f7f4ec" stroke="#d8dfd8"/>
    <path d="M56 14 H124 A18 18 0 0 1 142 32 V74 A18 18 0 0 1 124 92 H56 A18 18 0 0 1 38 74 V32 A18 18 0 0 1 56 14 Z M70 53 A15 15 0 1 0 70.1 53 Z M110 53 A15 15 0 1 0 110.1 53 Z" fill="#267b70" fill-rule="evenodd"/>
    <text x="90" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2421">双孔区域（如 8、B）</text>
    <text x="90" y="147" text-anchor="middle" font-size="12.5" fill="#9c3f2d">C = 1，H = 2  ⇒  E = −1</text>
  </g>
</svg>
<figcaption>三种典型二维拓扑构型的连通分量数 C、孔洞数 H 与欧拉数 E = C − H 对照</figcaption>
</figure>

<h2 data-block-id="b-a953724f611d4587">3. 图像矩体系：从原点矩、加权质心到 Hu 七阶不变矩</h2>
<p data-block-id="b-130202163800492d">借用经典力学中质量分布与转动惯量的概念，对区域内像素分布 $f(x,y)$（<strong>若令 $f(x,y)=BW(x,y)\in\{0,1\}$ 即退化为二值形状矩；若令 $f(x,y)=I(x,y)$ 即为真实的灰度矩</strong>），$(p+q)$ 阶<strong>二维原点矩 $m_{pq}$</strong> 与<strong>质心 $(\bar{x}, \bar{y})$</strong> 统一定义为：</p>
${formula('b-641f53a034984439',H`m_{pq} = \sum_{(x,y)\in R} x^p y^q f(x,y),\qquad \bar{x} = \frac{m_{10}}{m_{00}},\qquad \bar{y} = \frac{m_{01}}{m_{00}}`)}
<p data-block-id="b-668d92e0fef24348">零阶矩 $m_{00}$ 代表区域的“总质量”（二值图下即像素面积 $A$，灰度图下即区域灰度总和），一阶矩除以零阶矩就给出重心坐标（连续实数，不必落在整数网格点上）。为了让描述子逐级获得几何不变性，我们沿三级台阶层层递进：</p>
<ol data-block-id="b-ch11-1-moments-ladder">
  <li><strong>第一级（移到质心 $\to$ 平移不变的中心矩 $\mu_{pq}$）</strong>：以目标自身质心 $(\bar{x}, \bar{y})$ 为相对坐标原点，平移带来的坐标常数偏移在 $(x - \bar{x})$ 中彻底抵消（其中 $\mu_{20}, \mu_{02}$ 度量水平与垂直方向的展宽惯量，$\mu_{11}$ 决定主轴倾角 $\theta = \frac{1}{2}\operatorname{atan2}(2\mu_{11},\, \mu_{20}-\mu_{02})$）：
  ${formula('b-c5dfdb328f9045e6',H`\mu_{pq} = \sum_{(x,y)\in R} (x - \bar{x})^p (y - \bar{y})^q f(x,y),\qquad \eta_{pq} = \frac{\mu_{pq}}{\mu_{00}^{\,\gamma}},\quad \gamma = 1 + \frac{p+q}{2}\;\;(p+q \ge 2)`)}</li>
  <li><strong>第二级（除以总质量幂次 $\to$ 平移 + 尺度不变的归一化中心矩 $\eta_{pq}$）</strong>：如上式右半部，用 $\mu_{00}^{1+(p+q)/2}$ 消除均匀放大带来的面积与坐标幂次膨胀。</li>
  <li><strong>第三级（代数正交组合 $\to$ 平移 + 尺度 + 旋转不变的 Hu 七阶不变矩）</strong>：胡明奎（M.-K. Hu, 1962）利用二阶和三阶归一化中心矩构造出 7 个著名的非线性组合量 $\phi_1 \sim \phi_7$（例如最简洁的第一不变矩 $\phi_1 = \eta_{20} + \eta_{02}$ 正比于极转动惯量，无论刚体如何旋转都恒定不变；前 6 个对镜像翻转亦不变，第 7 个通过符号区分镜像手性）。</li>
</ol>
<p data-block-id="b-029392cf21764610">在下方交互实验中点击米粒掩膜中的不同颗粒并拖动平移滑块，亲自验证原点矩如何随位置改变、而中心矩如何纹丝不动：</p>
${lab('region-moments-lab','像素怎样贡献面积和矩','点击米粒掩膜中的一个区域查看面积、质心与二阶矩；拖动平移滑块验证中心矩的平移不变性。')}

<h2 data-block-id="b-ch11-1-regionprops-h2">4. 工程实战利器：<code>regionprops</code> 属性全景解析</h2>
<p data-block-id="b-ch11-1-regionprops-lead">无论在 MATLAB（<code>regionprops</code>）还是 Python <code>scikit-image</code>（<code>skimage.measure.regionprops</code>）中，工程上都无需手写循环逐个统计连通域，一条函数调用就能批量算出整幅图中成百上千个目标的全部特征。使用时最关键的诀窍正是刚才强调的二分法——<strong>只传二值掩膜/连通标记图 <code>regionprops(BW)</code>，只能提取纯二值几何与拓扑属性；同时把原始灰度图传进去 <code>regionprops(BW, I)</code>（Python 为 <code>regionprops(label_img, intensity_image=I)</code>），就能一并解锁耦合像素灰度的加权质心、灰度矩与强度统计！</strong>下表汇总了最核心的常用字段对照：</p>
${table('b-ch11-1-regionprops-tbl', ['特征类别', 'MATLAB 字段名', 'Python (skimage) 属性名', '物理含义与典型工程用途'], [
  ['二值几何', '<code>Area</code> / <code>Perimeter</code>', '<code>area</code> / <code>perimeter</code>', '前景像素总数与外边界周长；用于粒径筛选、杂质剔除'],
  ['二值几何', '<code>Centroid</code>', '<code>centroid</code>', '二值几何中心（注意 MATLAB 返回 <code>[x_col, y_row]</code>，Python 返回 <code>(row, col)</code>！）'],
  ['二值几何', '<code>BoundingBox</code>', '<code>bbox</code>', '紧贴目标的轴对齐外接矩形，用于裁剪目标 ROI 或计算填充度 <code>Extent</code>'],
  ['二值几何', '<code>Circularity</code>', '<code>4*π*area/perimeter²</code>', '圆度 $4\pi A/P^2$；区分浑圆气泡/细胞与细长划痕/碎米'],
  ['二值二阶矩椭圆', '<code>MajorAxisLength</code> / <code>MinorAxisLength</code>', '<code>axis_major_length</code> / <code>axis_minor_length</code>', '具有相同归一化二阶中心矩的等效椭圆长轴与短轴长度'],
  ['二值二阶矩椭圆', '<code>Eccentricity</code> / <code>Orientation</code>', '<code>eccentricity</code> / <code>orientation</code>', '等效椭圆偏心率 $[0,1)$ 与长轴倾角；用于测量米粒长宽比与零件摆放角度'],
  ['二值凸包与拓扑', '<code>Solidity</code> / <code>EulerNumber</code>', '<code>solidity</code> / <code>euler_number</code>', '凸包实度 $A/A_{\mathrm{convex}}$（检边缘缺口）与拓扑欧拉数 $C-H$（检内部穿孔数）'],
  ['<strong>耦合灰度值</strong>', '<code>WeightedCentroid</code>', '<code>centroid_weighted</code>', '以灰度 $I(x,y)$ 为质量权重的一阶矩质心；亚像素光斑定位、偏光与核偏位检测'],
  ['<strong>耦合灰度值</strong>', '<code>MeanIntensity</code> / <code>MaxIntensity</code>', '<code>intensity_mean</code> / <code>intensity_max</code>', '区域内部真实灰度的均值与极值；用于荧光细胞吸光度定量、焊点明暗分级'],
  ['<strong>耦合灰度矩</strong>', '手算或配合像素列表 <code>PixelValues</code>', '<code>moments_central</code> / <code>moments_hu</code> / <code>moments_weighted_hu</code>', '区域中心矩与 7 个 Hu 旋转缩放不变矩（<code>moments_weighted_hu</code> 同时融合灰度分布）']
])}
${cf('b-fd1832802f4c430c','C11-1-071-00','结直肠病理组织切片及其腺体分割掩膜：结合二值掩膜与原始染色灰度图调用 regionprops，可同步定量每个腺体的圆度、实度与平均染色强度')}
${codeExample('b-second-moments-core', {
  kind: 'library',
  title: '使用 regionprops 同时提取二值几何形状属性与耦合灰度的加权矩特征',
  matlab: {
    filename: 'regionprops_shape_and_gray.m',
    env: '需要 MATLAB Image Processing Toolbox。',
    key: H`CC = bwconncomp(BW, 8);  % 8-邻接连通分量标记
% 同时传入连通域 CC 与原始灰度图 I，一次性提取二值形状 + 灰度加权属性
S = regionprops(CC, I, 'Area', 'Perimeter', 'Circularity', 'Eccentricity', ...
                'Solidity', 'EulerNumber', 'Centroid', 'WeightedCentroid', 'MeanIntensity');`,
    full: H`clear; clc; close all;
I = imread('coins.png');                        % MATLAB 内置真实硬币灰度图
BW = imfill(imbinarize(I), 'holes');            % Otsu 阈值分割并填充内部反光孔洞
BW = bwareaopen(BW, 50);                        % 滤除微小噪点

% 模拟右侧强烈偏光，观察 Centroid 与 WeightedCentroid 的分离
[cols, rows] = meshgrid(1:size(I,2), 1:size(I,1));
I_skew = uint8(min(255, double(I) .* (0.3 + 1.4 * cols / size(I,2))));

CC = bwconncomp(BW, 8);
S = regionprops(CC, I_skew, 'Area', 'Circularity', 'Eccentricity', ...
                'EulerNumber', 'Centroid', 'WeightedCentroid', 'MeanIntensity');
disp(struct2table(S));

figure; imshow(I_skew); hold on;
for k = 1:numel(S)
    plot(S(k).Centroid(1), S(k).Centroid(2), 'cs', 'MarkerSize', 8, 'LineWidth', 1.8);
    plot(S(k).WeightedCentroid(1), S(k).WeightedCentroid(2), 'r^', 'MarkerSize', 8, 'LineWidth', 1.8);
end
legend('二值几何质心 Centroid', '灰度加权质心 WeightedCentroid');
title('偏光硬币：二值形状中心 vs. 灰度矩加权中心');`,
    note: '留意 MATLAB 的 Centroid 返回 [x_col, y_row]（先列后行），直接契合 plot(x, y) 绘图坐标。'
  },
  python: {
    filename: 'regionprops_shape_and_gray.py',
    env: '依赖 numpy, scikit-image, scipy, matplotlib：pip install numpy scikit-image scipy matplotlib',
    key: H`from skimage.measure import label, regionprops
label_img = label(BW, connectivity=2)           # 8-连通区域标记
# 传入 intensity_image=I 后，同时获得纯二值形状量与灰度加权矩 / Hu 不变矩
for p in regionprops(label_img, intensity_image=I):
    circ = 4 * np.pi * p.area / (p.perimeter ** 2)
    print(p.area, circ, p.centroid, p.centroid_weighted, p.moments_weighted_hu[:2])`,
    full: H`import numpy as np
from scipy.ndimage import binary_fill_holes
from skimage import data, filters, morphology, measure
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = data.coins()
BW = binary_fill_holes(I > filters.threshold_otsu(I))
BW = morphology.remove_small_objects(BW, min_size=80)

# 施加横向偏光渐变，对比几何质心与灰度加权质心
yy, xx = np.mgrid[0:I.shape[0], 0:I.shape[1]]
I_skew = np.clip(I.astype(float) * (0.3 + 1.4 * xx / I.shape[1]), 0, 255).astype(np.uint8)

lbl = measure.label(BW, connectivity=2)
props = measure.regionprops(lbl, intensity_image=I_skew)

fig, ax = plt.subplots(figsize=(7, 5.5))
ax.imshow(I_skew, cmap='gray')
for idx, p in enumerate(props[:6]):
    r_g, c_g = p.centroid
    r_w, c_w = p.centroid_weighted
    circ = 4 * np.pi * p.area / (p.perimeter ** 2 + 1e-8)
    if idx == 0:
        print(f'硬币 #1: Area={p.area}, 圆度={circ:.3f}, 欧拉数={p.euler_number}, '
              f'几何质心=({c_g:.1f},{r_g:.1f}), 灰度质心=({c_w:.1f},{r_w:.1f}), '
              f'灰度 Hu1={p.moments_weighted_hu[0]:.4e}')
    ax.plot(c_g, r_g, 'cs', markersize=7, label='几何质心 centroid' if idx == 0 else '')
    ax.plot(c_w, r_w, 'r^', markersize=7, label='灰度质心 centroid_weighted' if idx == 0 else '')
ax.legend(loc='upper right'); ax.set_title('scikit-image regionprops 二值几何质心与灰度质心对比')
ax.axis('off'); plt.tight_layout(); plt.show()`,
    note: '特别留意：scikit-image 的 centroid 与 centroid_weighted 返回 (row, col)（先行后列），用 matplotlib 绘制时需按 plot(col, row) 传入！'
  }
})}
${reviewHeading('b-ch11-1-3-review')}
${quiz('region-shape-vs-gray',H`对同一枚已分割出二值圆形掩膜 <code>BW</code> 的金属垫片（中间带有一个圆孔），当照明灯光从正上方均匀照射改为从右侧斜射（掩膜 <code>BW</code> 未变，但垫片右半边灰度显著变亮、左半边变暗）时，在 <code>regionprops(BW, I)</code> 提取的下列属性中，哪一项会随之发生明显改变？`,['欧拉数 EulerNumber（恒为 0）','圆度 Circularity 与等效直径','灰度加权质心 WeightedCentroid'],2,H`带单孔垫片满足 $C=1, H=1 \Rightarrow E = 0$，它与面积、周长、圆度、几何质心 <code>Centroid</code> 一样完全由二值掩膜 <code>BW</code> 决定，不受内部像素明暗变化影响；唯独 <code>WeightedCentroid</code> 以真实像素灰度 $I(x,y)$ 为权重计算一阶矩，右侧变亮后会明显向右偏移。`)}
${exercise('ch11-1-centroid-moments-ex', {
  badge: '计算与辨析题',
  title: '二值几何质心、灰度加权质心与二阶中心矩手算',
  prompt: H`<p>设某连通前景区域仅包含水平排成一排的 $3$ 个像素，其空间坐标分别为 $(x_1, y_1) = (1, 2)$、$(x_2, y_2) = (2, 2)$、$(x_3, y_3) = (3, 2)$，对应的真实灰度值依次为 $I_1 = 50$、$I_2 = 50$、$I_3 = 200$。</p>
  <p>（1）求该区域的<strong>二值几何质心</strong> $(\bar{x}_{\mathrm{BW}}, \bar{y}_{\mathrm{BW}})$ 以及二值水平二阶中心矩 $\mu_{20}^{\mathrm{BW}}$；<br>
  （2）求该区域的<strong>灰度加权质心</strong> $(\bar{x}_{I}, \bar{y}_{I})$，并说明若将该区域连同其灰度整体向右平移 $10$ 个像素，上述二阶中心矩是否改变。</p>`,
  hint: H`二值质心将三个前景点权重均视为 $1$；灰度加权质心以 $I_k$ 为权重求 $\sum x_k I_k / \sum I_k$。`,
  answer: H`<p><strong>（1）纯二值掩膜下（$f \equiv 1$）：</strong></p>
  <ul>
    <li>零阶矩（像素面积）$m_{00}^{\mathrm{BW}} = 1 + 1 + 1 = 3$；</li>
    <li>二值几何质心：$\bar{x}_{\mathrm{BW}} = \dfrac{1 + 2 + 3}{3} = 2$，$\bar{y}_{\mathrm{BW}} = \dfrac{2 + 2 + 2}{3} = 2$，即正中间像素 $(2, 2)$；</li>
    <li>二值水平二阶中心矩：$\mu_{20}^{\mathrm{BW}} = (1 - 2)^2\cdot 1 + (2 - 2)^2\cdot 1 + (3 - 2)^2\cdot 1 = 1 + 0 + 1 = 2$。</li>
  </ul>
  <p><strong>（2）结合真实像素灰度值（$f = I$）：</strong></p>
  <ul>
    <li>灰度零阶矩（总灰度质量）$m_{00}^{I} = 50 + 50 + 200 = 300$；</li>
    <li>灰度加权质心：$\bar{x}_{I} = \dfrac{1\times 50 + 2\times 50 + 3\times 200}{300} = \dfrac{750}{300} = \mathbf{2.5}$，$\bar{y}_{I} = 2$——清晰偏向右侧高灰度像素 $(3,2)$！</li>
    <li>整体向右平移 $10$ 个像素后，新坐标变为 $11, 12, 13$，新质心同步变为 $12$（二值）与 $12.5$（灰度），每个点与质心的差值 $(x_k - \bar{x})$ 分毫不差，故<strong>中心矩严格保持不变</strong>。</li>
  </ul>`
})}
`));
