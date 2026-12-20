/* 第 11-4 章：特征匹配 */
'use strict';

cp('11-4','0','ch11-4-intro','特征匹配导读','距离度量选型 · 暴力匹配 BF · Lowe 比率检验 · 双向 BF 交叉验证 · FLANN 近似最近邻加速 · MeanShift 区域特征匹配*',reading(H`
<p data-block-id="b-ch11-4-intro-lead">前面三章把图像特征工具箱准备得整整齐齐：第 11-2 章能在两幅不同视角照片里各自提炼出几百个关键点的局部描述子（SIFT 128 维浮点向量或 BRIEF/ORB 二值位串），第 11-3 章能为整块目标区域统计全局分布（如颜色/纹理直方图）。现在迎来视觉流水线临门一脚的关键任务——<strong>特征匹配（Feature Matching）</strong>：<strong>怎样在两幅图像（或前后两帧视频）的特征之间，既快又准地找到真实的物理对应关系，同时把遮挡、噪声和重复纹理引起的张冠李戴挡在门外？</strong></p>

<figure data-block-id="b-ch11-4-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 164" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第11-4章离散关键点描述子匹配与连续区域分布均值漂移匹配两条主线">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="16" y="18" width="444" height="128" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="238" y="42" font-size="13" font-weight="700" fill="#176d67">11-4.1 离散关键点描述子匹配（多对多特征距离寻优）</text>
    <text x="238" y="61" font-size="10.6" fill="#3b6158">衔接第 11-2 章：图 A 的 N 个关键点 ↔ 图 B 的 M 个关键点</text>
    <line x1="34" y1="71" x2="442" y2="71" stroke="#cde0d9"/>
    <text x="238" y="93" font-size="11.1" fill="#223e37"><tspan font-weight="700">精确穷举基准</tspan>：暴力匹配 BF（算完整 N×M 距离矩阵找最近邻）</text>
    <text x="238" y="112" font-size="11.1" fill="#223e37"><tspan font-weight="700">两大去伪利器</tspan>：Lowe 比率检验 (d₁/d₂ &lt; τ) · 双向 BF 互为最近邻</text>
    <text x="238" y="131" font-size="11.1" fill="#223e37"><tspan font-weight="700">大库极速索引</tspan>：FLANN（随机 KD 树 / LSH 近似最近邻）+ RANSAC</text>

    <rect x="476" y="18" width="248" height="128" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="600" y="42" font-size="13" font-weight="700" fill="#9c4c27">11-4.2 区域分布爬山匹配 *</text>
    <text x="600" y="61" font-size="10.6" fill="#78533f">衔接第 11-3 章：连续帧目标跟踪定位</text>
    <line x1="492" y1="71" x2="708" y2="71" stroke="#e6d5c8"/>
    <text x="600" y="94" font-size="11" fill="#473226"><tspan font-weight="700">直方图反向投影</tspan>：转为目标似然图</text>
    <text x="600" y="114" font-size="11" fill="#473226"><tspan font-weight="700">MeanShift 均值漂移</tspan>：向加权质心</text>
    <text x="600" y="132" font-size="10.5" fill="#5e4537">迭代爬山，免除全图暴力滑窗搜索</text>
  </g>
</svg>
<figcaption>第 11-4 章两条匹配路线：离散关键点集合的距离筛选与索引加速（左），以及连续视频帧中区域统计特征的密度梯度爬山（右）</figcaption>
</figure>

<h2 data-block-id="b-ch11-4-intro-logic">全章两节的核心思路</h2>
<p data-block-id="b-ch11-4-intro-p1"><a href="#descriptor-matching">11-4.1 节（关键点描述子匹配：BF、Lowe 比率检验、双向 BF 与 FLANN）</a>围绕两幅图的描述子集合展开：先从最朴素的<strong>暴力匹配（Brute-Force, BF）</strong>出发，剖析为什么在存在遮挡和重复窗户纹理时“只找第一名”会产生满屏错线；进而引入无需调参即可消除“多抢一”冲突的<strong>双向 BF（交叉验证）</strong>与剔除模糊多解的 <strong>Lowe 最近邻比率检验</strong>；再针对海量特征库检索场景介绍用随机 KD 树或局部敏感哈希换取数量级提速的 <strong>FLANN</strong>，并在扩展框中串联随机抽样一致几何拟合（RANSAC）。</p>
<p data-block-id="b-ch11-4-intro-p2"><a href="#meanshift-tracking">11-4.2 节（区域分布特征匹配与目标跟踪：MeanShift *）</a>则补充另一类经典工程视角：当视频里的运动目标发生非刚体形变或动态模糊、单点角点难以稳定复现时，如何用目标框的<strong>区域颜色/特征直方图</strong>配合<strong>均值漂移（MeanShift）</strong>加权质心迭代，在下一帧里不靠全图穷举滑窗就顺滑锁定目标新位置。</p>

<h2 data-block-id="b-ch11-4-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch11-4-goal-1">掌握不同类型描述子的距离度量选型原则（浮点向量用欧氏距离 $L_2$，二值位串用异或汉明距离），理解 $N\times M$ 暴力匹配距离矩阵的物理含义。</li>
  <li data-block-id="b-ch11-4-goal-2">熟练掌握 Lowe 比率检验（$d_1 / d_2 \lt \tau$，明确阈值 $\tau$ 大小与严苛程度的关系）和双向 BF 交叉验证的筛选规则，能给定小规模距离矩阵独立手算两种策略保留的匹配对。</li>
  <li data-block-id="b-ch11-4-goal-3">理解 FLANN“以微小近似换取数量级搜索加速”的索引思想，了解随机 KD 树森林与局部敏感哈希（LSH）的适用对象，以及 MeanShift 直方图反向投影跟踪的迭代质心收敛原理。</li>
</ul>

<h2 data-block-id="b-ch11-4-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch11-4-qp-list">
  <li><strong>暴力匹配（BF）与距离配对</strong>：SIFT/HOG 等浮点描述子配<strong>欧氏距离</strong>，BRIEF/ORB 等二进制描述子配<strong>汉明距离</strong>；BF 计算全部 $N\times M$ 对距离保证找到精确最近邻，但复杂度达 $O(NMd)$ 且会给遮挡点强行指派假匹配。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>Lowe 比率检验与双向 BF</strong>：<strong>Lowe 比率检验</strong>比较最近邻 $d_1$ 与次近邻 $d_2$，仅接受 $r = d_1 / d_2 \lt \tau$（<strong>$\tau$ 越小要求越严格</strong>），专门淘汰重复纹理引起的冠亚军难分歧义；<strong>双向 BF</strong> 要求 $b_j$ 是 $a_i$ 在图 B 的最近邻<strong>且</strong> $a_i$ 同时也是 $b_j$ 在图 A 的最近邻，彻底消除“多对一”单向错配。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>FLANN 与几何验证</strong>：<strong>FLANN</strong> 通过预建空间索引（高维浮点特征用<strong>多棵随机 KD 树或层次 K-means 树</strong>，二值位串用 <strong>LSH</strong>）实现大数据量快速近似最近邻查询，同样支持取 $k=2$ 叠加 Lowe 比率检验；匹配后常接 <strong>RANSAC</strong> 拟合单应/仿射矩阵以剔除违背全局几何一致性的离群外点。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>MeanShift 区域分布匹配</strong>：本质是核密度峰值爬山算法；用于视频目标跟踪时，利用<strong>直方图反向投影</strong>把下一帧像素映射为属于目标颜色分布的似然权重 $w_i$，再迭代将搜索框中心移向窗口内权重的加权质心直至收敛。<a class="qp-ref" href="#meanshift-tracking">11-4.2 节</a></li>
</ul>
`));

cp('11-4','1','descriptor-matching','描述子匹配：BF、Lowe 比率、双向 BF 与 FLANN','距离矩阵与暴力匹配 · Lowe 最近邻比率检验 · 双向交叉验证 · FLANN 快速近似最近邻索引',reading(H`
<p data-block-id="b-ch11-4-dm-hook">设我们在图 A 中提取了 $N$ 个关键点描述子 $\{\mathbf{a}_1, \dots, \mathbf{a}_N\}$，在图 B 中提取了 $M$ 个描述子 $\{\mathbf{b}_1, \dots, \mathbf{b}_M\}$。要把两幅图里的同名物理点认出来，第一步当然是选一把合适的“尺子”量一量两个描述子在特征空间里相距多远：对于 SIFT、SURF 等<strong>浮点型向量</strong>，通常计算<strong>欧氏距离</strong> $D(\mathbf{a}, \mathbf{b}) = \|\mathbf{a} - \mathbf{b}\|_2$；对于 BRIEF、ORB 等<strong>二进制位串</strong>，则直接计算按位异或后的<strong>汉明距离</strong>。有了距离尺子，下面沿着“算全表找冠军 $\to$ 考察冠亚军差距 $\to$ 双向互选确认 $\to$ 建树加速大库搜索”四步掌握现代特征匹配的核心策略。</p>

<h2 data-block-id="b-ch11-4-bf-h2">1. 暴力匹配（Brute-Force, BF）：耿直但容易“乱点鸳鸯谱”的基准</h2>
<p data-block-id="b-ch11-4-bf-p1"><strong>暴力匹配（Brute-Force Matcher，简称蛮力法 BF）</strong>的逻辑直截了当：对图 A 里的每一个特征点 $\mathbf{a}_i$，老老实实把它与图 B 里的全部 $M$ 个特征点逐一算一遍距离，填满一张形状为 <strong>$N \times M$ 的完整距离矩阵 $D$</strong>（在 Python 中一行 <code>scipy.spatial.distance.cdist(A, B)</code> 即可算出），然后在矩阵的每一行挑出<strong>距离最小的那个列下标</strong> $j^* = \arg\min_j D_{ij}$，宣布 $(\mathbf{a}_i, \mathbf{b}_{j^*})$ 配对成功！</p>
<p data-block-id="b-ch11-4-bf-flaw">暴力匹配的优点是<strong>保证 $100\%$ 找到数学上的精确全局最近邻</strong>；但直接拿单向 BF 的结果去拼接图像往往惨不忍睹（见下图 a 满屏横七竖八的红线）：① 如果图 A 左下角的某个建筑角点在图 B 中<strong>被路牌遮挡或移出了画面</strong>，它在图 B 里根本没有真身，单向 BF 却依然会“强扭的瓜硬配”，从图 B 里硬抓一个最像的假点连上去；② 建筑立面上有几十扇长相几乎一模一样的窗户，图 A 的五六个不同窗角可能一窝蜂全抢图 B 里的同一个窗角（“多对一”踩踏冲突）。为此，我们必须引入精细的去伪筛选准则。</p>
${cf('b-ch11-4-match-fig','ch11-4-matching-comparison','含视角变换、重复立柱与局部遮挡的建筑双图匹配实测：(a) 单向暴力匹配 BF（95 对全留，准确率仅 34%）；(b) 双向 BF 交叉验证（准确率跃升至 70%）；(c) Lowe 比率检验 d₁/d₂ < 0.72（准确率达 81%）')}

<h2 data-block-id="b-ch11-4-lowe-h2">2. Lowe 比率检验（Ratio Test）：冠军必须大幅甩开亚军</h2>
<p data-block-id="b-ch11-4-lowe-p1">David Lowe 在提出 SIFT 时洞察到了一个极妙的统计学规律：为图 A 的特征点 $\mathbf{a}_i$ 在图 B 中不仅找出<strong>第 1 近的冠军候选（距离记为 $d_1$）</strong>，还顺带找出<strong>第 2 近的亚军候选（距离记为 $d_2$，显然 $d_1 \le d_2$）</strong>，考察两者的<strong>距离比值 $r = d_1 / d_2$</strong>：</p>
${formula('b-ch11-4-lowe-eq',H`r = \frac{d_1}{d_2} \lt \tau,\qquad \tau \in (0, 1)\;\;(\text{工程常用 }\tau = 0.7 \sim 0.8)`)}
<ul data-block-id="b-ch11-4-lowe-list">
  <li><strong>为什么看比值 $d_1 / d_2$ 比卡固定距离阈值 $d_1 \lt T$ 聪明得多？</strong>如果图 A 的点是一个独一无二的真地标且在图 B 中可见，真对应点是唯一的，其余非对应点本质都是随机无关背景——此时<strong>冠军会一骑绝尘地甩开亚军（$d_1 \ll d_2 \Rightarrow r$ 很小，如 $0.35$）</strong>；反之，如果该点落在整排一模一样的窗户上，或者真身已被遮挡，图 B 里就会冒出好几个长相半斤八两的相似候选，<strong>冠亚军成绩咬得极紧（$d_1 \approx d_2 \Rightarrow r \approx 0.95$）</strong>，被比率门槛当场一票否决！</li>
  <li><strong>阈值 $\tau$ 的松紧规律</strong>：<strong>$\tau$ 越小，要求冠军领先亚军的优势越大，筛选越严格</strong>（留下来的匹配对数量更少，但正确率极高）；$\tau$ 越接近 $1$，筛选越宽松（当 $\tau = 1$ 时退化为几乎不筛除的原始 BF）。Lowe 在大量真实照片上统计得出，$\tau = 0.8$ 能剔除约 $90\%$ 的错误匹配，而仅损失不到 $5\%$ 的正确匹配！</li>
</ul>

<h2 data-block-id="b-ch11-4-bidir-h2">3. 双向暴力匹配（Bidirectional BF / 交叉验证）：双向奔赴才算数</h2>
<p data-block-id="b-ch11-4-bidir-p1">另一种完全不需要人工调节阈值超参数 $\tau$ 的经典去伪策略是<strong>双向暴力匹配（Bidirectional BF，OpenCV 中称为 <code>crossCheck=True</code>，MATLAB 中对应 <code>'Unique', true</code>）</strong>。它的规则就像“双向互选”：做两遍常规最近邻查找——先按距离矩阵的<strong>每一行找最小值</strong>（从图 A 找图 B 的最近邻），再按<strong>每一列找最小值</strong>（反过来从图 B 找图 A 的最近邻），<strong>只有当 $\mathbf{b}_j$ 是 $\mathbf{a}_i$ 在图 B 中的第一选择，同时 $\mathbf{a}_i$ 也恰好是 $\mathbf{b}_j$ 在图 A 中的第一选择时，才保留配对 $(\mathbf{a}_i, \mathbf{b}_j)$</strong>：</p>
${formula('b-ch11-4-bidir-eq',H`j = \arg\min_{k \in \{1..M\}} D_{i,k}\quad\text{且}\quad i = \arg\min_{l \in \{1..N\}} D_{l,j}`)}
<p data-block-id="b-ch11-4-bidir-mini">不妨用一张 $3 \times 3$ 距离小表一眼看穿双向 BF 与 Lowe 比率检验的威力：设图 A 三点 $\mathbf{a}_1, \mathbf{a}_2, \mathbf{a}_3$ 与图 B 三点 $\mathbf{b}_1, \mathbf{b}_2, \mathbf{b}_3$ 的距离矩阵为 $D = \begin{bmatrix} 0.20 & 0.80 & 0.90 \\ 0.45 & 0.82 & 0.88 \\ 0.76 & 0.30 & 0.32 \end{bmatrix}$。单向 BF 会给出 $(\mathbf{a}_1\to\mathbf{b}_1)$、$(\mathbf{a}_2\to\mathbf{b}_1)$、$(\mathbf{a}_3\to\mathbf{b}_2)$ 三条线——其中 $\mathbf{a}_2$ 其实是被遮挡点，硬去倒贴抢了 $\mathbf{b}_1$，而 $\mathbf{a}_3$ 则落在了两扇相似窗户 $\mathbf{b}_2, \mathbf{b}_3$ 之间！一旦启用<strong>双向 BF</strong>：第 1 列最小值为 $0.20$（$\mathbf{b}_1$ 只认 $\mathbf{a}_1$），倒贴的 $(\mathbf{a}_2\to\mathbf{b}_1)$ 立刻出局；再叠加 <strong>Lowe 比率检验（$\tau = 0.75$）</strong>：第 3 行 $d_1 / d_2 = 0.30 / 0.32 \approx 0.94 \gt 0.75$，模棱两可的 $(\mathbf{a}_3\to\mathbf{b}_2)$ 也被精准拿下，最终只留下 $100\%$ 可靠的黄金配对 $(\mathbf{a}_1, \mathbf{b}_1)$（$r = 0.20/0.80 = 0.25$）！</p>
<p data-block-id="b-ch11-4-lab-lead">在下方实时匹配实验中切换四种匹配策略并拖动比率阈值 $\tau$，还可以点击左图任意特征点，直观查看它在右图的冠军候选（黄实线 $d_1$）与亚军候选（橙虚线 $d_2$）：</p>
`)+lab('matching-strategy-lab','单向 BF、双向 BF 与 Lowe 比率检验实时交互对比','切换匹配策略并拖动阈值 τ，对比总保留匹配数与青色正确内点准确率；点击左图任意特征点，直观观察它在右图的第一最近邻（黄实线 d₁）与第二近邻（橙虚线 d₂）。')+reading(H`
<h2 data-block-id="b-ch11-4-flann-h2">4. FLANN（快速近似最近邻）：给十万级特征库建好“空间目录树”</h2>
<p data-block-id="b-ch11-4-flann-p1">当两幅图各只有几百个特征点时，$500 \times 500 = 25$ 万次距离计算只需几毫秒，暴力匹配游刃有余；然而在无人机大范围航拍三维重建（SfM）或百万级商品图库检索中，每次查询都要面对成千上万张图、数百万个 128 维向量——此时 $O(NMd)$ 的线性扫描就会慢得无法忍受。</p>
<p data-block-id="b-ch11-4-flann-p2">Muja 与 Lowe（2009）开发的 <strong>FLANN（Fast Library for Approximate Nearest Neighbors，快速近似最近邻库）</strong>给出了标准工程解：<strong>放弃“必须 $100\%$ 保证找到绝对最近那一个点”的执念，允许极小概率返回距离几乎一样近的次优近邻，从而利用空间划分树或哈希桶把单次查询复杂度从 $O(M)$ 骤降到近似对数级！</strong>需要注意，FLANN 并不是单一某棵简单的树，而是一套会根据特征类型与数据分布自动选配最优结构的智能索引框架：</p>
<ul>
  <li data-block-id="b-ch11-4-flann-kdtree"><strong>面向 SIFT / SURF 等高维浮点向量——随机化 KD 树森林（Randomized KD-Trees）或层次 K-means 树</strong>：单棵传统 KD 树在超过 20 维的高维空间里回溯开销急剧膨胀；FLANN 同时构建多棵（如 <code>trees = 4 ~ 8</code>）随机化 KD 树——每次在方差最大的前几个维度中随机挑一维按中位数切分超平面，查询时用优先队列跨多棵树优先探索离查询点最近的分支，并在查满指定叶节点预算（如 <code>checks = 50</code>）后立刻止步返回当前最优的 $k=2$ 个近邻！</li>
  <li data-block-id="b-ch11-4-flann-lsh"><strong>面向 BRIEF / ORB 等二值位串——多探针局部敏感哈希（Multi-Probe LSH）</strong>：从位串中随机抽取若干比特位拼成哈希桶地址，汉明距离越近的两个位串撞进同一个（或相邻 1 位翻转的）哈希桶的概率越高，只需在命中的小桶内部做几次 <code>XOR</code> 即可闪电般找齐近邻。</li>
  <li data-block-id="b-ch11-4-flann-combo"><strong>无缝结合 Lowe 比率检验</strong>：FLANN 同样支持一次查询近似最近的前两名 <code>knnMatch(descA, descB, k=2)</code>，因此工程大库匹配的黄金搭档正是 <strong>“FLANN $k=2$ 快速搜索 + Lowe 比率检验 $d_1/d_2 \lt 0.75$”</strong>！</li>
</ul>

${table('b-ch11-4-matcher-tbl', ['匹配策略', '核心机制', '计算复杂度（N×M 点）', '主要优势与局限'], [
  ['<strong>单向暴力匹配（BF）</strong>', '算全表 $N\times M$ 距离，每行取最小', '$O(NMd)$', '精确找到全局最近邻；慢，且遮挡/重复纹理下误配极多'],
  ['<strong>Lowe 比率检验</strong>', '检验冠亚军距离比 $d_1 / d_2 \lt \tau$', '同底层搜索器（需查 $k=2$）', '极擅长剔除重复纹理与无对应点的模糊多解；需设阈值 $\tau$'],
  ['<strong>双向 BF（交叉验证）</strong>', '行最小与列最小互为唯一最近邻', '$O(NMd)$', '零超参数自动消除“多抢一”冲突；大数据量下仍受制于全表距离'],
  ['<strong>FLANN 近似最近邻</strong>', '预建随机 KD 树森林 / 层次聚类 / LSH', '建树后查询远快于 $O(NMd)$', '大尺度特征库提速一至两个数量级；极少数边界点为近似次优解']
])}

${disclosure('扩展阅读：特征匹配之后的最后一道几何铁闸——为什么图像拼接总要接一步 RANSAC？',H`
<p data-block-id="b-ch11-4-ransac-p1">哪怕同时闯过了双向验证和 Lowe 比率检验，留下的候选匹配对里偶尔仍会混入几个局部花纹碰巧神似、但物理位置完全驴唇不对马嘴的<strong>离群外点（Outliers）</strong>。如果直接把全部保留点对丢进普通最小二乘法（OLS）去拟合两幅图之间的平面透视单应矩阵 $H$（或仿射变换），由于最小二乘最小化的是残差<strong>平方</strong>和，哪怕只有 $1 \sim 2$ 个离群大错配点，也会产生巨大的平方惩罚把整张拼接平面彻底拽歪！</p>
<p data-block-id="b-ch11-4-ransac-p2">Fischler 与 Bolles（1981）提出的<strong>随机抽样一致算法（RANSAC, RANdom SAmple Consensus）</strong>用“少数点提案、全体点投票”彻底解决了含外点拟合难题：① 每次只随机抽取拟合几何模型所需的<strong>最小样本数 $s$</strong>（例如拟合二维直线只需 $s=2$ 个点，拟合平面透视单应矩阵 $H$ 只需 $s=4$ 对匹配点）；② 用这 $s$ 对点算出一个候选变换模型，拿全体匹配点去检验投影误差——凡是误差小于门限的点都投一票赞成，记作该模型的<strong>一致内点集（Inliers）</strong>；③ 重复随机抽样 $K$ 轮，<strong>得票最多的那个模型就赢下全局</strong>，最后仅用它名下的纯净内点集重做一次最小二乘精修！设外点比例为 $e$，单轮抽到的 $s$ 个点全都是干净内点的概率为 $(1-e)^s$；若希望在 $K$ 轮内以至少 $p$（如 $p = 99\%$）的把握抽中至少一次全内点组合，所需理论迭代轮数仅为：</p>
${formula('b-ch11-4-ransac-k',H`1 - \bigl[1 - (1 - e)^s\bigr]^K \ge p \quad\Longrightarrow\quad K \ge \frac{\ln(1 - p)}{\ln\bigl(1 - (1 - e)^s\bigr)}`)}
<p data-block-id="b-ch11-4-ransac-p3">举个直观算例：即便匹配点里有一半都是错配外点（$e = 0.5$），拟合单应矩阵（$s = 4$）要达到 $p = 99\%$ 的成功率，代入上式也只需抽样 $K = \lceil \ln(0.01)/\ln(1 - 0.5^4)\rceil = \lceil -4.605 / -0.0645\rceil = \mathbf{72}$ 次——在现代计算机上不到 $1$ 毫秒即可干净利落地揪出全部错配外点！</p>
`,'b-ch11-4-ransac-disclosure')}

${codeExample('b-ch11-4-matching-code', {
  kind: 'library',
  title: '描述子暴力匹配、双向验证、Lowe 比率检验与 FLANN 快速匹配实现',
  matlab: {
    filename: 'feature_matching_strategies.m',
    env: '需要 MATLAB Computer Vision Toolbox（matchFeatures 同时支持 Exhaustive 精确 BF 与 Approximate FLANN 近似搜索）。',
    key: H`% Method='Exhaustive' 为精确 BF，'Approximate' 为基于随机 KD 树/LSH 的快速近似最近邻（FLANN 类）
% Unique=true 开启双向最近邻交叉验证；MaxRatio=0.75 开启 Lowe 比率检验 (默认 0.6)
pairs_bf    = matchFeatures(f1, f2, 'Method', 'Exhaustive',  'MaxRatio', 1.0,  'Unique', false);
pairs_clean = matchFeatures(f1, f2, 'Method', 'Approximate', 'MaxRatio', 0.75, 'Unique', true);`,
    full: H`clear; clc; close all;
I1 = imread('cameraman.tif');
% 构造旋转 12°、缩放 0.9 倍并带局部遮挡的第二视角图像 I2
I2 = imrotate(imresize(I1, 0.9), 12, 'bilinear', 'crop');
I2(140:195, 30:90) = 30;

p1 = detectSIFTFeatures(I1); p2 = detectSIFTFeatures(I2);
[f1, v1] = extractFeatures(I1, p1);
[f2, v2] = extractFeatures(I2, p2);

% 1. 单向无比率筛选 BF  vs.  2. 近似最近邻 + 双向互选 + Lowe 比率检验 (0.75)
pairs_raw   = matchFeatures(f1, f2, 'Method', 'Exhaustive',  'MaxRatio', 1.0,  'Unique', false, 'MatchThreshold', 100);
pairs_clean = matchFeatures(f1, f2, 'Method', 'Approximate', 'MaxRatio', 0.75, 'Unique', true,  'MatchThreshold', 100);

figure('Position', [80, 100, 960, 380]);
subplot(1, 2, 1);
showMatchedFeatures(I1, I2, v1(pairs_raw(:,1)), v2(pairs_raw(:,2)), 'montage');
title(sprintf('单向原始 BF (%d 对)', size(pairs_raw, 1)));

subplot(1, 2, 2);
showMatchedFeatures(I1, I2, v1(pairs_clean(:,1)), v2(pairs_clean(:,2)), 'montage');
title(sprintf('近似搜索 + 双向验证 + Lowe 比率 (%d 对)', size(pairs_clean, 1)));`
  },
  python: {
    filename: 'feature_matching_strategies.py',
    env: '纯 SciPy/scikit-image 即可运行距离矩阵版；OpenCV 亦内置 cv2.BFMatcher 与 cv2.FlannBasedMatcher。',
    key: H`from scipy.spatial.distance import cdist
D = cdist(desc1, desc2, metric='euclidean')        # N×M 距离矩阵（二值描述子改 metric='hamming'）
idx_sort = np.argsort(D, axis=1)                   # 每行从小到大排序列号
j1, j2 = idx_sort[:, 0], idx_sort[:, 1]            # 冠军列号 j1 与亚军列号 j2
lowe_mask  = (D[np.arange(len(D)), j1] / D[np.arange(len(D)), j2]) < 0.75  # Lowe 比率检验
bidir_mask = (np.argmin(D, axis=0)[j1] == np.arange(len(D)))               # 双向 BF 交叉验证`,
    full: H`import numpy as np
from scipy.spatial.distance import cdist
from skimage import data, transform
from skimage.feature import SIFT, plot_matches
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I1 = data.camera().astype(float) / 255.0
tf = transform.SimilarityTransform(scale=0.9, rotation=np.deg2rad(10), translation=(18, -12))
I2 = transform.warp(I1, tf.inverse, mode='reflect')
I2[150:215, 25:95] = 0.15                          # 模拟局部遮挡

s1, s2 = SIFT(), SIFT()
s1.detect_and_extract(I1); s2.detect_and_extract(I2)
k1, d1 = s1.keypoints[:120], s1.descriptors[:120].astype(float)
k2, d2 = s2.keypoints[:120], s2.descriptors[:120].astype(float)

# 计算 N×M 欧氏距离矩阵并对比三种策略
D = cdist(d1, d2, metric='euclidean')
rows = np.arange(len(d1))
order = np.argsort(D, axis=1)
j1, j2 = order[:, 0], order[:, 1]

matches_bf    = np.column_stack([rows, j1])
bidir_ok      = np.argmin(D, axis=0)[j1] == rows
lowe_ok       = (D[rows, j1] / (D[rows, j2] + 1e-9)) < 0.75
matches_clean = np.column_stack([rows[bidir_ok & lowe_ok], j1[bidir_ok & lowe_ok]])

print(f'原始 BF: {len(matches_bf)} 对 | 双向验证: {bidir_ok.sum()} 对 | 双向+Lowe(0.75): {len(matches_clean)} 对')

# 补充：若使用 OpenCV 调用 FLANN 随机 KD 树森林 (SIFT 浮点特征)：
# flann = cv2.FlannBasedMatcher(dict(algorithm=1, trees=5), dict(checks=50))
# knn_pairs = flann.knnMatch(d1.astype(np.float32), d2.astype(np.float32), k=2)

fig, axes = plt.subplots(1, 2, figsize=(11, 4.4))
plot_matches(axes[0], I1, I2, k1, k2, matches_bf[::2], only_matches=True)
axes[0].set_title(f'单向 BF (共 {len(matches_bf)} 对)'); axes[0].axis('off')
plot_matches(axes[1], I1, I2, k1, k2, matches_clean, only_matches=True)
axes[1].set_title(f'双向 BF + Lowe 比率 < 0.75 ({len(matches_clean)} 对)'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-4-1-review')}
${quiz('lowe-ratio-quiz',H`在使用 Lowe 比率检验（接受条件为 $d_1 / d_2 \lt \tau$）筛选特征匹配对时，如果将比率阈值 $\tau$ 从 $0.85$ 调小至 $0.60$，匹配结果会发生什么变化？`,['筛选条件变得更严格：保留下来的匹配对数量减少，但误匹配比例显著降低','筛选条件变得更宽松：保留下来的匹配对数量增加，召回更多边缘弱特征','只影响匹配搜索耗时，不改变保留下来的匹配对集合'],0,H`$d_1 / d_2 \lt 0.60$ 要求第一最近邻距离 $d_1$ 比第二近邻距离 $d_2$ 至少小 $40\%$ 以上（领先优势更大），因此<strong>$\tau$ 越小要求越严格</strong>，模棱两可的候选对被大量淘汰，保留点对更少但纯度更高。`)}
${exercise('ch11-4-distmat-ex', {
  badge: '手算推演题',
  title: '由 3×4 特征距离矩阵分别求解单向 BF、双向 BF 与 Lowe 比率检验结果',
  prompt: H`<p>设图 A 提取了 $3$ 个特征点 $\{\mathbf{a}_1, \mathbf{a}_2, \mathbf{a}_3\}$，图 B 提取了 $4$ 个特征点 $\{\mathbf{b}_1, \mathbf{b}_2, \mathbf{b}_3, \mathbf{b}_4\}$，两两特征距离构成的 $3 \times 4$ 距离矩阵 $D$ 如下：</p>
  ${formula('b-ex-ch11-4-dmat',H`D = \begin{array}{c|cccc} & \mathbf{b}_1 & \mathbf{b}_2 & \mathbf{b}_3 & \mathbf{b}_4 \\ \hline \mathbf{a}_1 & 12 & 30 & 35 & 40 \\ \mathbf{a}_2 & 18 & 28 & 29 & 36 \\ \mathbf{a}_3 & 42 & 15 & 16 & 38 \end{array}`)}
  <p>请分别写出：（1）以图 A 为基准的<strong>单向暴力匹配（BF）</strong>配对结果；（2）<strong>双向暴力匹配（Bidirectional BF）</strong>保留的配对结果；（3）在单向 BF 基础上施加阈值 $\tau = 0.75$ 的 <strong>Lowe 比率检验</strong>所保留的配对结果。</p>`,
  hint: H`双向 BF 需同时检查“该元素既是所在行的唯一最小值，又是所在列的唯一最小值”；Lowe 比率检验需对每行算出最小元素 $d_1$ 与次小元素 $d_2$ 之比 $d_1/d_2$。`,
  answer: H`<p><strong>（1）单向暴力匹配（每行取最小值）：</strong></p>
  <ul>
    <li>第 1 行最小为 $D_{1,1} = 12 \Rightarrow (\mathbf{a}_1, \mathbf{b}_1)$；</li>
    <li>第 2 行最小为 $D_{2,1} = 18 \Rightarrow (\mathbf{a}_2, \mathbf{b}_1)$（注意 $\mathbf{a}_1$ 与 $\mathbf{a}_2$ 发生了争抢 $\mathbf{b}_1$ 的多对一冲突！）；</li>
    <li>第 3 行最小为 $D_{3,2} = 15 \Rightarrow (\mathbf{a}_3, \mathbf{b}_2)$。</li>
  </ul>
  <p><strong>（2）双向暴力匹配（再核对每列最小值：第 1~4 列最小值依次落在 $(\mathbf{a}_1,\mathbf{b}_1)=12$、$(\mathbf{a}_3,\mathbf{b}_2)=15$、$(\mathbf{a}_3,\mathbf{b}_3)=16$、$(\mathbf{a}_2,\mathbf{b}_4)=36$）：</strong></p>
  <ul>
    <li>$(\mathbf{a}_1, \mathbf{b}_1)$ 既是第 1 行最小又是第 1 列最小 $\to$ <strong>保留</strong>；</li>
    <li>$(\mathbf{a}_2, \mathbf{b}_1)$ 在第 1 列中 $18 \gt 12$（$\mathbf{b}_1$ 的最近邻是 $\mathbf{a}_1$ 而非 $\mathbf{a}_2$）$\to$ <strong>剔除</strong>；</li>
    <li>$(\mathbf{a}_3, \mathbf{b}_2)$ 既是第 3 行最小又是第 2 列最小 $\to$ <strong>保留</strong>。<br>
    故双向 BF 保留 <strong>$(\mathbf{a}_1, \mathbf{b}_1)$ 与 $(\mathbf{a}_3, \mathbf{b}_2)$</strong>。</li>
  </ul>
  <p><strong>（3）Lowe 比率检验（阈值 $\tau = 0.75$）：</strong></p>
  <ul>
    <li>$\mathbf{a}_1$：$d_1 = 12,\, d_2 = 30 \Rightarrow r_1 = 12 / 30 = \mathbf{0.40} \lt 0.75 \to$ <strong>保留 $(\mathbf{a}_1, \mathbf{b}_1)$</strong>；</li>
    <li>$\mathbf{a}_2$：$d_1 = 18,\, d_2 = 28 \Rightarrow r_2 = 18 / 28 \approx \mathbf{0.643} \lt 0.75 \to$ <strong>保留 $(\mathbf{a}_2, \mathbf{b}_1)$</strong>（由此可见单靠比率检验未必能排除多对一冲突，工程上将“双向验证 + 比率检验”联用效果最佳！）；</li>
    <li>$\mathbf{a}_3$：$d_1 = 15,\, d_2 = 16 \Rightarrow r_3 = 15 / 16 = \mathbf{0.9375} \ge 0.75$（$\mathbf{b}_2$ 与 $\mathbf{b}_3$ 距离几乎打平，存在严重重复纹理歧义）$\to$ <strong>剔除</strong>！</li>
  </ul>`
})}
`));

cp('11-4','2','meanshift-tracking','区域分布匹配与均值漂移（MeanShift）*','核密度峰值爬山本质 · 颜色直方图反向投影 · 加权质心迭代漂移跟踪与 CamShift',reading(H`
<p data-block-id="b-ch11-4-ms-hook">上一节的 BF、Lowe 比率和 FLANN 处理的都是<strong>离散关键点集合之间的逐点配对</strong>；但在连续视频目标跟踪（例如在监控或体育转播画面里持续框住一名高速奔跑的运动员、一只飞鸟或宇航员胸前的标志）中，目标往往伴随着运动模糊、姿态非刚体扭曲或分辨率偏低，很难在每一帧都在同一部位稳定检出相同的角点。此时，我们自然想到改用第 11-3 章的<strong>区域统计分布特征（如目标框的颜色直方图）</strong>去下一帧里找最相似的区域——而<strong>均值漂移（MeanShift）</strong>正是把这项“找最相似区域”的任务从笨重的全图逐像素滑窗解救出来的经典利器。</p>

<h2 data-block-id="b-ch11-4-ms-essence">1. 先厘清算法定位：MeanShift 的数学本质是什么？</h2>
<p data-block-id="b-ch11-4-ms-p1">初学者常常好奇：MeanShift 既会出现在“图像聚类分割”里，又会出现在“特征匹配与目标跟踪”里，它到底算什么算法？其实从数学根源上看，Fukunaga 与 Hostetler（1975）提出的 <strong>MeanShift（均值漂移）是一种无参数的核密度峰值爬山（Mode-Seeking）算法</strong>：</p>
<ul>
  <li data-block-id="b-ch11-4-ms-role1"><strong>在特征空间聚类分割中</strong>（可与第 10.7 节的 K-means 对比）：无需像 K-means 那样预先拍脑袋指定类别数 $k$，也无需假定聚类呈球形；让每个数据点在“颜色 + 空间位置”五维空间里反复以自身为中心画一个半径为 $h$ 的邻域球、算出球内所有样本的<strong>平均重心</strong>并把自身挪过去，顺着样本密度最稠的山坡一路爬到局部密度峰顶，爬到同一个峰顶的像素自然就聚成了同一分割区域！</li>
  <li data-block-id="b-ch11-4-ms-role2"><strong>在跨帧区域特征匹配与视觉跟踪中</strong>（Comaniciu 等，2000）：相邻两帧视频里目标的位移通常不会太大（上一帧的旧框与下一帧目标的新位置仍有部分重叠）。只要我们能把下一帧画面转换成一张<strong>“每个像素有多像目标颜色特征”的似然密度地图</strong>，从上一帧旧框中心出发运行一次 MeanShift 爬山，搜索框只需顺着密度梯度挪动寥寥几步，就能稳稳滑进下一帧相似度最高的目标中心！</li>
</ul>

<figure data-block-id="b-ch11-4-ms-fig" class="reading-figure"><img data-asset="ch11-4-meanshift-tracking" alt="基于颜色直方图反向投影的 MeanShift 均值漂移跨帧目标匹配与跟踪"><figcaption>基于区域颜色直方图反向投影的 MeanShift 目标匹配与跟踪：(a) 第 t 帧框选目标统计色调-饱和度特征分布；(b) 第 t+1 帧直方图反向投影似然图与从旧中心出发 7 步爬上密度峰值的轨迹；(c) 收敛锁定新位置（底图源自 <a href="https://commons.wikimedia.org/wiki/File:Eileen_Collins_-_GPN-2000-001177.jpg" target="_blank" rel="noopener">Wikimedia Commons / NASA 公有领域宇航员 Eileen Collins 实拍影像</a>）</figcaption></figure>

<h2 data-block-id="b-ch11-4-ms-steps">2. 直方图反向投影 + 加权质心漂移的三步闭环</h2>
<p data-block-id="b-ch11-4-ms-steps-lead">对照上图 (a)→(b)→(c)，用 MeanShift 完成跨帧区域特征匹配只需极清爽的三步：</p>
<ol data-block-id="b-ch11-4-ms-ol">
  <li><strong>建立目标区域颜色特征模板</strong>：在初始第 $t$ 帧框选目标窗口（上图 a 青框），转到对亮度阴影不敏感的 <strong>HSV 颜色空间</strong>，统计目标框在色调（Hue，或色调-饱和度二维）上的归一化直方图 $\{q_u\}_{u=1..B}$（若同时除以全图背景同颜色占比，还能进一步压制大面积橙色宇航服背景，凸显蓝白色胸章特征）。</li>
  <li><strong>下一帧直方图反向投影（Histogram Backprojection）</strong>：到了第 $t+1$ 帧，对画面上每一个像素 $\mathbf{x}_i = (x_i, y_i)$，查出它当前的颜色落入第几个直方图柱 $u(\mathbf{x}_i)$，直接把该像素替换成目标模板里这一柱的概率权重 $w_i = q_{u(\mathbf{x}_i)}$（或 Bhattacharyya 系数导出的比值权重 $\sqrt{q_u / p_u}$）。这样得到的新灰度图称为<strong>反向投影图</strong>（上图 b 热力图：越亮代表该像素越像目标特征！）。</li>
  <li><strong>向窗口加权质心迭代漂移直至收敛</strong>：以第 $t$ 帧的旧中心 $\mathbf{x}$ 为起点套上搜索窗口 $N(\mathbf{x})$，直接套用我们在 <a href="#region-features">11-1.3 节</a>学过的<strong>加权质心公式</strong>（结合径向核权重 $K$），算出窗口内反向投影亮斑的重心 $\mathbf{m}(\mathbf{x})$ 与<strong>均值漂移向量 $\Delta\mathbf{x}$</strong>：
  ${formula('b-ch11-4-meanshift-eq',H`\mathbf{m}(\mathbf{x}) = \frac{\sum_{\mathbf{x}_i \in N(\mathbf{x})} K(\mathbf{x}_i - \mathbf{x})\,w_i\,\mathbf{x}_i}{\sum_{\mathbf{x}_i \in N(\mathbf{x})} K(\mathbf{x}_i - \mathbf{x})\,w_i},\qquad \Delta\mathbf{x} = \mathbf{m}(\mathbf{x}) - \mathbf{x}`)}
  数学上可以严格证明，<strong>均值漂移向量 $\Delta\mathbf{x}$ 始终指向局部核密度估计的梯度上升方向</strong>！哪一侧目标颜色更密集，加权质心就偏向哪一侧；令窗口中心一步跳到新质心 $\mathbf{x} \leftarrow \mathbf{m}(\mathbf{x})$，通常只需迭代 $4 \sim 8$ 步满足 $\|\Delta\mathbf{x}\| \lt \varepsilon$ 即告收敛（上图 c 橙框），无需在整张大图上盲目穷举滑动！</li>
</ol>
<p data-block-id="b-ch11-4-camshift-note"><strong>工程延拓与适用边界</strong>：基础 MeanShift 的搜索框宽高固定不变，若目标朝镜头越走越近就会框不住；Bradski（1998）改进提出的 <strong>CamShift（Continuously Adaptive MeanShift）</strong>在每帧 MeanShift 收敛后，顺手计算窗口内反向投影亮斑的<strong>零阶矩（估算当前目标面积）与二阶中心矩（估算等效椭圆长短轴与倾角）</strong>来动态缩放和旋转搜索框！同时也要清醒认识到它的局限：由于颜色直方图丢掉了空间结构，一旦目标移动速度过快导致相邻两帧窗口完全脱节，或者目标经过一片与自身颜色一模一样的大背景前，MeanShift 就容易被背景“吸走”发生跟踪漂移（现代跟踪器常将其与深度特征响应图或卡尔曼滤波运动预测结合使用）。</p>

${codeExample('b-ch11-4-meanshift-code', {
  title: '颜色直方图反向投影与 MeanShift 加权质心迭代匹配核心实现',
  matlab: {
    filename: 'meanshift_backproj_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（Computer Vision Toolbox 另提供封装好的 vision.HistogramBasedTracker）。',
    key: H`% 1. 统计第 t 帧目标框 Hue 色调归一化直方图 q (16 柱)，反向投影到第 t+1 帧得权重图 W
q = histcounts(H1_roi, linspace(0, 1, 17), 'Normalization', 'probability');
bin2 = min(16, floor(H2 * 16) + 1);
W = q(bin2) .* (S2 > 0.2);                        % 反向投影似然权重图
% 2. 在搜索窗内反复计算加权质心 (sum(x.*w)/sum(w), sum(y.*w)/sum(w)) 并移动窗口中心`,
    full: H`clear; clc; close all;
% 合成两帧带纹理背景的彩色目标平移序列（也可替换为视频前后两帧）
[X, Y] = meshgrid(1:200, 1:160);
bg = uint8(60 + 25 * sin(X/9) .* cos(Y/9));
F1 = cat(3, bg, bg, bg); F2 = F1;
% 第 t 帧目标中心在 (75, 70)，第 t+1 帧移动至 (102, 88)
m1 = hypot(X - 75, Y - 70) <= 18;
m2 = hypot(X - 102, Y - 88) <= 18;
F1 = imoverlay_rgb(F1, m1, [230, 85, 45]);
F2 = imoverlay_rgb(F2, m2, [230, 85, 45]);

hsv1 = rgb2hsv(F1); hsv2 = rgb2hsv(F2);
H1 = hsv1(:,:,1); S1 = hsv1(:,:,2);
H2 = hsv2(:,:,1); S2 = hsv2(:,:,2);

% 提取初始框 [52..98, 47..93] 的 16 柱色调模板并向第 2 帧反向投影
roiH = H1(47:93, 52:98); roiS = S1(47:93, 52:98);
edges = linspace(0, 1, 17);
q = histcounts(roiH(roiS > 0.25), edges, 'Normalization', 'probability');
bin2 = min(16, floor(H2 * 16) + 1);
W = q(bin2) .* (S2 > 0.25);

% MeanShift 迭代爬山（搜索半宽 r = 32）
cx = 75; cy = 70; r = 32;
traj = [cx, cy];
for it = 1:15
    x0 = max(1, round(cx-r)); x1 = min(200, round(cx+r));
    y0 = max(1, round(cy-r)); y1 = min(160, round(cy+r));
    [xw, yw] = meshgrid(x0:x1, y0:y1);
    w = W(y0:y1, x0:x1);
    nx = sum(xw(:) .* w(:)) / (sum(w(:)) + eps);
    ny = sum(yw(:) .* w(:)) / (sum(w(:)) + eps);
    traj(end+1, :) = [nx, ny]; %#ok<SAGROW>
    if hypot(nx - cx, ny - cy) < 0.2, break; end
    cx = nx; cy = ny;
end
fprintf('MeanShift 经 %d 步收敛至 (%.1f, %.1f) [真值 (102, 88)]\\n', size(traj,1)-1, cx, cy);

function out = imoverlay_rgb(im, mask, col)
    out = im;
    for c = 1:3
        ch = out(:,:,c); ch(mask) = col(c); out(:,:,c) = ch;
    end
end`
  },
  python: {
    filename: 'meanshift_backproj_demo.py',
    env: '依赖 numpy, scikit-image, matplotlib（若安装 opencv-python 亦可直接调用 cv2.calcBackProject 与 cv2.meanShift）：pip install numpy scikit-image matplotlib',
    key: H`# 1. 直方图反向投影：按目标框颜色直方图 q_hist 查表生成下一帧似然权重图 backproj
backproj = q_hist[hue_bin_next] * (sat_next > 0.2)
# 2. MeanShift 局部窗口加权质心迭代更新（免全图穷举滑窗）
for _ in range(10):
    in_win = (np.abs(xx - cx) <= R) & (np.abs(yy - cy) <= R)
    w = backproj[in_win]
    cx, cy = np.sum(xx[in_win] * w) / w.sum(), np.sum(yy[in_win] * w) / w.sum()`,
    full: H`import numpy as np
from skimage import data, color
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

astro = data.astronaut()
# 取前后平移的两帧局部视野（胸前蓝色徽章在帧间向右下移动约 (+30, +24) 像素）
F1 = astro[302:467, 248:443]
F2 = astro[278:443, 218:413]

hsv1, hsv2 = color.rgb2hsv(F1), color.rgb2hsv(F2)
cx, cy, hw, hh = 68.0, 64.0, 24, 24                # 第 t 帧初始目标框中心与半宽高

# 用前景/背景颜色比值构建 16×16 (Hue, Sat) 反向投影查找表
hb1 = np.clip((hsv1[:, :, 0] * 16).astype(int), 0, 15)
sb1 = np.clip((hsv1[:, :, 1] * 16).astype(int), 0, 15)
bg_h = np.ones((16, 16)) * 2.0
np.add.at(bg_h, (hb1, sb1), 1.0)

fg_h = np.zeros((16, 16))
y0, y1, x0, x1 = int(cy - hh), int(cy + hh), int(cx - hw), int(cx + hw)
np.add.at(fg_h, (hb1[y0:y1, x0:x1], sb1[y0:y1, x0:x1]), 1.0)
lut = fg_h / bg_h
lut /= lut.max() + 1e-8

hb2 = np.clip((hsv2[:, :, 0] * 16).astype(int), 0, 15)
sb2 = np.clip((hsv2[:, :, 1] * 16).astype(int), 0, 15)
backproj = lut[hb2, sb2] * (hsv2[:, :, 1] > 0.18)

# MeanShift 加权质心迭代
yy, xx = np.mgrid[0:F2.shape[0], 0:F2.shape[1]]
R = 40
traj = [(cx, cy)]
for _ in range(12):
    m = (np.abs(xx - cx) <= R) & (np.abs(yy - cy) <= R)
    w = backproj[m]
    nx, ny = float((xx[m] * w).sum() / w.sum()), float((yy[m] * w).sum() / w.sum())
    traj.append((nx, ny))
    if np.hypot(nx - cx, ny - cy) < 0.4:
        cx, cy = nx, ny
        break
    cx, cy = nx, ny

print(f'迭代 {len(traj)-1} 步收敛: {traj[0]} -> ({cx:.1f}, {cy:.1f})')
fig, axes = plt.subplots(1, 2, figsize=(8.2, 3.6))
axes[0].imshow(backproj, cmap='hot')
axes[0].plot([p[0] for p in traj], [p[1] for p in traj], 'c-o', ms=4)
axes[0].set_title('反向投影图与质心爬山轨迹'); axes[0].axis('off')
axes[1].imshow(F2)
axes[1].add_patch(Rectangle((cx - hw, cy - hh), 2*hw, 2*hh, fill=False, ec='#ff7b47', lw=2.3))
axes[1].set_title('MeanShift 收敛新目标框'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-4-2-review')}
${quiz('meanshift-principle-quiz',H`在基于颜色直方图反向投影的 MeanShift 视频目标跟踪中，当进入下一帧图像后，MeanShift 是通过什么方式把搜索框移动到目标新位置的？`,['在当前搜索框内以反向投影似然值为权重计算加权质心，将窗口中心反复漂移至该加权质心直至收敛','在整幅新图像的所有像素坐标上逐一滑动窗口，穷举比较直方图欧氏距离最小值','在窗口内检测 SIFT 角点并求解两帧之间的透视单应矩阵 H'],0,H`MeanShift 跟踪的核心优势正是<strong>免除全图暴力滑窗搜索</strong>：利用直方图反向投影得到每个像素属于目标颜色的权重 $w_i$ 后，每次仅在当前局部窗口内计算一阶加权质心并将中心移过去，沿着局部相似度密度梯度在数步之内爬上目标新中心。`)}
`));
