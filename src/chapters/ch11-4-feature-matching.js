/* 第 11-4 章：特征匹配 */
'use strict';

cp('11-4','0','ch11-4-intro','特征匹配导读','描述子匹配 (BF / Lowe 比率 / 双向 BF / FLANN) · 目标的匹配 (二分图匈牙利算法 / MeanShift) · 运动滤波追踪 (卡尔曼 / 粒子滤波)*',reading(H`
<p data-block-id="b-ch11-4-intro-lead">前面三章把图像特征工具箱准备得整整齐齐：第 11-2 章能在不同视角照片里提炼出几百个关键点的局部描述子（SIFT 128 维浮点向量或 BRIEF/ORB 二值位串），第 11-1 与 11-3 章能为检测出的连通目标或候选框提取质心与区域统计分布。现在迎来视觉流水线承上启下的关键一环——<strong>特征匹配与目标关联（Feature &amp; Target Matching）</strong>：<strong>从底层的“同名特征点配对”，到跨视频帧的“多目标/单目标匹配”，再到融入动力学预测的“状态滤波追踪”，计算机究竟如何既快又准地锁定物理对应关系？</strong></p>

<figure data-block-id="b-ch11-4-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 176" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第11-4章关键点描述子匹配、跨帧目标匹配与运动状态滤波追踪三层体系">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Col 1: 11-4.1 -->
    <rect x="14" y="16" width="246" height="144" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="137" y="39" font-size="12.6" font-weight="700" fill="#176d67">11-4.1 描述子匹配（点级）</text>
    <text x="137" y="57" font-size="10.3" fill="#3b6158">两幅图像的局部关键点特征寻优</text>
    <line x1="28" y1="67" x2="246" y2="67" stroke="#cde0d9"/>
    <text x="137" y="88" font-size="10.8" fill="#223e37"><tspan font-weight="700">精确基准</tspan>：暴力匹配 BF (N×M 距离表)</text>
    <text x="137" y="108" font-size="10.8" fill="#223e37"><tspan font-weight="700">去伪准则</tspan>：Lowe 比率 (d₁/d₂ &lt; τ)</text>
    <text x="137" y="126" font-size="10.8" fill="#223e37">与双向 BF 交叉验证（互为最近邻）</text>
    <text x="137" y="146" font-size="10.8" fill="#223e37"><tspan font-weight="700">大库提速</tspan>：FLANN 树/LSH + RANSAC</text>

    <!-- Col 2: 11-4.2 -->
    <rect x="272" y="16" width="234" height="144" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="389" y="39" font-size="12.6" font-weight="700" fill="#9c4c27">11-4.2 目标的匹配（对象级）</text>
    <text x="389" y="57" font-size="10.3" fill="#78533f">前后视频帧中的多目标与单目标关联</text>
    <line x1="286" y1="67" x2="492" y2="67" stroke="#e6d5c8"/>
    <text x="389" y="88" font-size="10.8" fill="#473226"><tspan font-weight="700">检测后多目标关联</tspan>：果蝇追踪 →</text>
    <text x="389" y="106" font-size="10.8" fill="#473226">0-1 规划与<tspan font-weight="700">二分图匈牙利算法</tspan></text>
    <text x="389" y="127" font-size="10.8" fill="#473226"><tspan font-weight="700">免检测区域分布匹配</tspan>：直方图反向</text>
    <text x="389" y="145" font-size="10.8" fill="#473226">投影 + <tspan font-weight="700">MeanShift</tspan> 加权质心追踪</text>

    <!-- Col 3: 11-4.3 -->
    <rect x="518" y="16" width="208" height="144" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="622" y="39" font-size="12.6" font-weight="700" fill="#27477a">11-4.3 运动状态滤波追踪 *</text>
    <text x="622" y="57" font-size="10.3" fill="#4a638c">动力学预测 + 观测融合抗遮挡</text>
    <line x1="532" y1="67" x2="712" y2="67" stroke="#ced9ec"/>
    <text x="622" y="88" font-size="10.8" fill="#1f3456"><tspan font-weight="700">卡尔曼滤波</tspan>：线性高斯预测与</text>
    <text x="622" y="106" font-size="10.8" fill="#1f3456">方差加权更新 (DeepSORT 核心)</text>
    <text x="622" y="127" font-size="10.8" fill="#1f3456"><tspan font-weight="700">粒子滤波</tspan>：蒙特卡洛粒子传播、</text>
    <text x="622" y="145" font-size="10.8" fill="#1f3456">赋权与重采样（抗非线性/多峰）</text>
  </g>
</svg>
<figcaption>第 11-4 章三层递进脉络：从关键点描述子配对（11-4.1），上升到跨帧个体目标的二分图全局匹配与均值漂移追踪（11-4.2），再引入时序运动滤波抗遮挡（11-4.3）</figcaption>
</figure>

<h2 data-block-id="b-ch11-4-intro-logic">全章三节的核心思路</h2>
<p data-block-id="b-ch11-4-intro-p1"><a href="#descriptor-matching">11-4.1 节（描述子匹配：BF、Lowe 比率、双向 BF 与 FLANN）</a>解决两幅图像之间的<strong>局部关键点配对</strong>：从完整 $N\times M$ 距离矩阵的<strong>暴力匹配（BF）</strong>出发，针对遮挡与重复纹理错配引入 <strong>Lowe 最近邻比率检验</strong>与<strong>双向 BF 交叉验证</strong>，再针对大规模特征库介绍 <strong>FLANN</strong> 快速近似最近邻索引与 RANSAC 几何精筛。</p>
<p data-block-id="b-ch11-4-intro-p2"><a href="#meanshift-tracking">11-4.2 节（目标的匹配：二分图分配与均值漂移）</a>将视野从“匹配局部点”提升到视频序列中的<strong>“匹配完整目标”</strong>：第一条路线面向已检出多个目标个体的场景（如果蝇行为学追踪、多车辆跟踪），揭示贪心就近配对为何会在轨迹交叉时发生错配，进而将跨帧关联建立为 <strong>0-1 整数规划与二分图最小权匹配（匈牙利算法）</strong>；第二条路线面向不逐帧运行检测器的非刚体目标，利用第 10-2.4 节学过的 <strong>MeanShift</strong> 在颜色直方图反向投影图上迭代加权质心实现快速追踪。</p>
<p data-block-id="b-ch11-4-intro-p3"><a href="#motion-filtering-tracking">11-4.3 节（运动状态估计与滤波追踪：卡尔曼滤波与粒子滤波 *）</a>进一步回答“当目标高速运动或被短暂遮挡时怎样不丢目标”：介绍在线性高斯假设下按方差最优融合惯性预测与检测观测的<strong>卡尔曼滤波</strong>（并串联“卡尔曼预测 + 匈牙利二分图匹配”的现代 DeepSORT 框架），以及用随机加权粒子群应对非线性运动与多峰遮挡歧义的<strong>粒子滤波</strong>。</p>

<h2 data-block-id="b-ch11-4-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch11-4-goal-1">掌握浮点描述子（欧氏距离）与二进制描述子（汉明距离）的距离配对原则，能给定小规模距离矩阵独立手算单向 BF、双向 BF 与 Lowe 比率检验结果。</li>
  <li data-block-id="b-ch11-4-goal-2">理解多目标跨帧匹配的 0-1 整数规划建模与二分图匈牙利算法全局最优思想，掌握直方图反向投影结合 MeanShift 加权质心迭代的目标追踪流程。</li>
  <li data-block-id="b-ch11-4-goal-3">理解 FLANN 近似最近邻加速策略，了解卡尔曼滤波“预测—更新”闭环与粒子滤波“传播—赋权—重采样”的适用场景差异。</li>
</ul>

<h2 data-block-id="b-ch11-4-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch11-4-qp-list">
  <li><strong>暴力匹配（BF）与距离配对</strong>：SIFT/HOG 等浮点描述子配<strong>欧氏距离</strong>，BRIEF/ORB 等二进制描述子配<strong>汉明距离</strong>；BF 计算全部 $N\times M$ 对距离保证找到精确最近邻，但复杂度达 $O(NMd)$ 且会给遮挡点强行指派假匹配。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>Lowe 比率检验与双向 BF</strong>：<strong>Lowe 比率检验</strong>比较最近邻 $d_1$ 与次近邻 $d_2$，仅接受 $r = d_1 / d_2 \lt \tau$（<strong>$\tau$ 越小要求越严格</strong>），专门淘汰重复纹理引起的冠亚军难分歧义；<strong>双向 BF</strong> 要求 $b_j$ 是 $a_i$ 在图 B 的最近邻<strong>且</strong> $a_i$ 同时也是 $b_j$ 在图 A 的最近邻，彻底消除“多对一”单向错配。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>FLANN 与几何验证</strong>：<strong>FLANN</strong> 通过预建空间索引（高维浮点特征用<strong>多棵随机 KD 树或层次 K-means 树</strong>，二值位串用 <strong>LSH</strong>）实现大数据量快速近似最近邻查询，同样支持取 $k=2$ 叠加 Lowe 比率检验；匹配后常接 <strong>RANSAC</strong> 拟合单应/仿射矩阵剔除外点。<a class="qp-ref" href="#descriptor-matching">11-4.1 节</a></li>
  <li><strong>目标匹配的两大范式（二分图匈牙利算法 vs. MeanShift）</strong>：已检出多目标点集时，跨帧一对一关联建模为最小化总代价 $\sum_{i,j} C_{ij} X_{ij}$ 的<strong>二分图分配问题</strong>，用<strong>匈牙利算法</strong>在 $O(N^3)$ 时间内求全局最优解（避免贪心争抢）；免检测追踪单个变形目标时，用<strong>直方图反向投影 + MeanShift 加权质心爬山</strong>免去全图滑窗。<a class="qp-ref" href="#meanshift-tracking">11-4.2 节</a></li>
  <li><strong>卡尔曼滤波与粒子滤波追踪</strong>：<strong>卡尔曼滤波</strong>假定线性高斯状态，通过“运动惯性预测 + 卡尔曼增益方差加权更新”平滑轨迹并在短时遮挡期平稳滑行（与匈牙利匹配结合即构成 SORT/DeepSORT）；<strong>粒子滤波</strong>用加权蒙特卡洛粒子云“传播—赋权—重采样”，可表达<strong>非线性运动与多峰非高斯后验分布</strong>。<a class="qp-ref" href="#motion-filtering-tracking">11-4.3 节</a></li>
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

cp('11-4','2','meanshift-tracking','目标的匹配：二分图分配与均值漂移','果蝇运动追踪与 0-1 整数规划 · 二分图全局最优匹配与匈牙利算法 · 直方图反向投影与 MeanShift 目标追踪',reading(H`
<p data-block-id="b-ch11-4-ms-hook">上一节的 BF、Lowe 比率和 FLANN 处理的都是离散关键点集合之间的逐点配对；而在生物行为学实验、交通监控或体育转播分析等连续视频任务中，我们更常面对的是<strong>对象级的“目标匹配（Target Matching）”</strong>——<strong>在前后相邻两帧画面之间，把同一个运动个体（如培养皿里爬行的果蝇、道路上的车辆或奔跑的运动员）准确对应起来，形成连贯的运动轨迹。</strong>根据是否已经在每一帧单独检出了候选目标，计算机视觉发展出了两条互补的经典路线：<strong>“先检测后二分图全局分配”</strong>与<strong>“免逐帧检测的 MeanShift 区域分布爬山”</strong>。</p>

<h2 data-block-id="b-ch11-4-bipartite-h2">1. 先检测后关联：从果蝇运动追踪到二分图匈牙利算法</h2>
<p data-block-id="b-ch11-4-fly-p1">让我们从一个经典的真实科研问题切入——<strong>果蝇运动行为学追踪</strong>：在浅色圆形培养皿中同时放进 $N$ 只果蝇，利用第 10-2.1 节的阈值分割与第 11-1.3 节的连通区域质心提取，我们很容易在第 $t$ 帧测出 $N$ 个果蝇坐标 $\{\mathbf{p}_1^{(t)}, \dots, \mathbf{p}_N^{(t)}\}$，又在下一帧 $t+1$ 测出新的 $N$ 个坐标 $\{\mathbf{q}_1^{(t+1)}, \dots, \mathbf{q}_N^{(t+1)}\}$。难题来了：<strong>所有果蝇的黑点外观几乎一模一样，没法靠 SIFT 纹理区分身份；当两只果蝇擦肩而过时，怎样判断第 $t$ 帧的哪只果蝇变成了第 $t+1$ 帧的哪一个点？</strong></p>
<p data-block-id="b-ch11-4-fly-greedy">最容易想到的土办法是<strong>“按顺序先到先得”的贪心最近邻</strong>，但看一眼下图 (a) 的 $3$ 只果蝇擦肩交叉算例就会发现它有多脆弱：第 $t$ 帧果蝇 $A_1$ 离下一帧的 $B_2$ 稍近一点（距离 $1.0 \lt 1.4$），如果让 $A_1$ 先挑并抢走 $B_2$，旁边的 $A_2$ 就被迫跨越整个皿面去配遥远的 $B_1$（距离高达 $3.2$，总位移 $1.0 + 3.2 + 1.3 = \mathbf{5.5}$），直接造成两只果蝇的<strong>身份互换错配（ID Switch）</strong>！反观全局统筹配对 $(A_1\!\to\!B_1,\; A_2\!\to\!B_2,\; A_3\!\to\!B_3)$，虽然 $A_1$ 退一步选了距离 $1.4$ 的 $B_1$，却换来三只果蝇总位移骤降到 $1.4 + 1.2 + 1.3 = \mathbf{3.9}$ 的平滑真实轨迹！</p>
${cf('b-ch11-4-bipartite-fig','ch11-4-bipartite-hungarian','从果蝇跨帧追踪到二分图全局最优匹配：(a) 两只果蝇接近交叉时，贪心就近抢占导致另一只被迫远距离错配，而全局最小代价和准确还原真实轨迹；(b) 帧间代价矩阵 C 与满足行列和均为 1 的 0-1 分配矩阵 X*；(c) 二分图匈牙利算法求解最小权完美匹配')}
<p data-block-id="b-ch11-4-ilp-p1">把“让所有目标的总体匹配代价之和最小，且不许争抢、不许漏配”写成数学语言，首先构造一张 $N \times N$ 的<strong>代价矩阵 $C$</strong>（在果蝇追踪中取帧间欧氏距离 $C_{ij} = \|\mathbf{p}_i^{(t)} - \mathbf{q}_j^{(t+1)}\|_2$；在通用多目标跟踪中也可融合检测框交并比 $1-\mathrm{IoU}$ 与外观特征余弦距离），再引入二值决策变量 $X_{ij} \in \{0, 1\}$（$X_{ij}=1$ 表示第 $t$ 帧目标 $i$ 与第 $t+1$ 帧目标 $j$ 配成一对，否则为 $0$），就得到了运筹学与计算机视觉中最经典的<strong>线性指派问题（Linear Assignment Problem，0-1 整数线性规划）</strong>：</p>
${formula('b-ch11-4-assign-eq',H`\min_{X}\; \sum_{i=1}^{N}\sum_{j=1}^{N} C_{ij}\,X_{ij} \qquad \text{s.t.}\quad \sum_{j=1}^{N} X_{ij} = 1\;\;(\forall i),\quad \sum_{i=1}^{N} X_{ij} = 1\;\;(\forall j),\quad X_{ij} \in \{0, 1\}`)}
<p data-block-id="b-ch11-4-hungarian-p2">从图论视角看（上图 c），把第 $t$ 帧的目标集合 $U$ 排在左列、第 $t+1$ 帧的候选集合 $V$ 排在右列，凡是跨帧连接边都只在左右两列之间相连、同列内部绝无连边，这就构成了一张<strong>加权二分图（Weighted Bipartite Graph）</strong>；行和为 $1$、列和为 $1$ 的约束恰恰要求找出一个左右顶点一一配对、互不冲突的<strong>最小权完美匹配</strong>！倘若暴力枚举全部排列组合，计算量是可怕的阶乘级 $O(N!)$（仅 $20$ 只果蝇就有 $2.4 \times 10^{18}$ 种配法！）；而 Kuhn 与 Munkres 提出的<strong>匈牙利算法（Hungarian Algorithm）</strong>利用矩阵行/列减最小值的等价零元素增广路定理，在<strong>$O(N^3)$ 多项式时间</strong>内就能 $100\%$ 算出精确全局最优解 $X^*$！（工程中若两帧目标个数不等 $N \neq M$，或有新目标入场/旧目标离场，只需补虚拟哑节点并附加最大允许关联距离门限 $C_{ij} \le d_{\max}$ 即可优雅处理。）</p>
${codeExample('b-ch11-4-hungarian-code', {
  kind: 'library',
  title: '多目标跨帧关联的二分图匈牙利全局最优匹配实现',
  matlab: {
    filename: 'bipartite_hungarian_tracking.m',
    env: 'MATLAB R2019a+ 基础环境内置 matchpairs 函数（直接求解矩形代价矩阵的全局最小权二分图分配，支持未匹配惩罚门限）。',
    key: H`C = pdist2(pts_t, pts_next);                 % 计算第 t 帧与第 t+1 帧目标质心的 N×M 欧氏距离代价矩阵
costUnmatched = 25.0;                        % 超过 25×2 像素距离的离群目标宁可判为新入场/消失也不强配
[pairs, unA, unB] = matchpairs(C, costUnmatched); % 匈牙利算法求全局最小总代价一对一匹配`,
    full: H`clear; clc;
% 第 t 帧 3 只果蝇坐标 pts_t 与第 t+1 帧检测坐标 pts_next（对应正文交叉算例）
pts_t    = [1.0, 3.0;  1.0, 1.4;  3.6, 0.8];
pts_next = [2.2, 3.8;  1.9, 2.5;  4.8, 1.3];

C = pdist2(pts_t, pts_next);
[pairs, unA, unB] = matchpairs(C, 10.0);     % 全局最优二分图指派

total_cost = sum(C(sub2ind(size(C), pairs(:,1), pairs(:,2))));
fprintf('匈牙利全局最优配对 (总位移 = %.2f):\\n', total_cost);
for k = 1:size(pairs, 1)
    i = pairs(k, 1); j = pairs(k, 2);
    fprintf('  A%d -> B%d (距离 = %.2f)\\n', i, j, C(i, j));
end`
  },
  python: {
    filename: 'bipartite_hungarian_tracking.py',
    env: '依赖 numpy, scipy：pip install numpy scipy',
    key: H`from scipy.spatial.distance import cdist
from scipy.optimize import linear_sum_assignment
C = cdist(pts_t, pts_next, metric='euclidean')  # 构建帧间目标 N×M 代价矩阵
row_ind, col_ind = linear_sum_assignment(C)     # 匈牙利算法 O(N³) 求全局最小总代价匹配`,
    full: H`import numpy as np
from scipy.spatial.distance import cdist
from scipy.optimize import linear_sum_assignment

# 第 t 帧与第 t+1 帧 3 只果蝇的质心坐标
pts_t    = np.array([[1.0, 3.0], [1.0, 1.4], [3.6, 0.8]])
pts_next = np.array([[2.2, 3.8], [1.9, 2.5], [4.8, 1.3]])

C = np.round(cdist(pts_t, pts_next), 2)
print('帧间欧氏距离代价矩阵 C:\\n', C)

# 1. 贪心按序最近邻（反面基准）
used = set()
greedy_pairs = []
for i in range(len(pts_t)):
    j = min((j for j in range(len(pts_next)) if j not in used), key=lambda k: C[i, k])
    used.add(j)
    greedy_pairs.append((i, j))
greedy_cost = sum(C[i, j] for i, j in greedy_pairs)

# 2. 二分图匈牙利算法全局最优分配
row_ind, col_ind = linear_sum_assignment(C)
opt_cost = C[row_ind, col_ind].sum()

print(f'贪心按序配对: {[(i+1, j+1) for i, j in greedy_pairs]}, 总代价 = {greedy_cost:.2f}')
print(f'匈牙利最优配对: {list(zip(row_ind+1, col_ind+1))}, 总代价 = {opt_cost:.2f}')`
  }
})}

<h2 data-block-id="b-ch11-4-ms-steps">2. 免逐帧检测的区域分布目标匹配：直方图反向投影与 MeanShift 追踪</h2>
<p data-block-id="b-ch11-4-ms-steps-lead">二分图匹配的前提是“每一帧都已经先把目标个体的中心检出来了”。但如果我们要在视频里持续追踪一个<strong>没有现成检测器、且不断发生非刚体形变或运动模糊的单目标</strong>（例如宇航员随身体摆动的胸章、球场上转身奔跑的球员），在每一帧全图穷举滑动搜索框去比对直方图未免太慢。此时，我们在 <a href="#clustering-segmentation">第 10-2.4 节</a> 刚刚学过的 <strong>MeanShift（均值漂移）</strong>就能换一身戎装直接上阵！第 10-2.4 节已经讲清了 MeanShift“向局部窗口样本重心迭代爬山直至登顶密度峰值”的聚类原理；在这里，我们只需专注于<strong>如何把下一帧图像变成一张“目标相似度地形图”，让搜索框顺坡滑进目标新位置</strong>（对照下图 a→b→c 仅需三步）：</p>

<figure data-block-id="b-ch11-4-ms-fig" class="reading-figure"><img data-asset="ch11-4-meanshift-tracking" alt="基于颜色直方图反向投影的 MeanShift 均值漂移跨帧目标匹配与跟踪"><figcaption>基于区域颜色直方图反向投影的 MeanShift 目标匹配与追踪：(a) 第 t 帧框选目标统计色调-饱和度特征分布；(b) 第 t+1 帧直方图反向投影似然图与从旧中心出发 7 步爬上密度峰值的轨迹；(c) 收敛锁定新位置（底图源自 <a href="https://commons.wikimedia.org/wiki/File:Eileen_Collins_-_GPN-2000-001177.jpg" target="_blank" rel="noopener">Wikimedia Commons / NASA 公有领域宇航员 Eileen Collins 实拍影像</a>）</figcaption></figure>

<ol data-block-id="b-ch11-4-ms-ol">
  <li><strong>建立目标框颜色特征模板</strong>：在初始第 $t$ 帧框选目标窗口（上图 a 青框），转到对阴影明暗变化不敏感的 <strong>HSV 颜色空间</strong>，统计目标框在色调（Hue，或 Hue–Saturation 二维）上的归一化直方图 $\{q_u\}_{u=1..B}$（除以背景同颜色占比还能进一步抑制大面积同色背景干扰）。</li>
  <li><strong>下一帧直方图反向投影（Histogram Backprojection）——生成相似度密度地图</strong>：进入第 $t+1$ 帧，对每个像素坐标 $\mathbf{x}_i = (x_i, y_i)$，查出它当前颜色落在第几个直方图柱 $u(\mathbf{x}_i)$，直接将该像素灰度赋值为目标模板中这一柱的似然权重 $w_i = q_{u(\mathbf{x}_i)}$（或 Bhattacharyya 导出的比值权重 $\sqrt{q_u / p_u}$）。这张越亮代表“越像目标颜色”的权重图就是<strong>反向投影图</strong>（上图 b 热力图）。</li>
  <li><strong>从旧框中心出发迭代加权质心直至收敛</strong>：因为相邻两帧间隔仅几十分之一秒，第 $t$ 帧的旧窗口 $N(\mathbf{x})$ 仍能盖住第 $t+1$ 帧目标亮斑的一角。直接以反向投影权重 $w_i$ 计算窗口内亮斑的<strong>加权质心 $\mathbf{m}(\mathbf{x})$</strong> 与均值漂移向量 $\Delta\mathbf{x}$：
  ${formula('b-ch11-4-meanshift-eq',H`\mathbf{m}(\mathbf{x}) = \frac{\sum_{\mathbf{x}_i \in N(\mathbf{x})} K(\mathbf{x}_i - \mathbf{x})\,w_i\,\mathbf{x}_i}{\sum_{\mathbf{x}_i \in N(\mathbf{x})} K(\mathbf{x}_i - \mathbf{x})\,w_i},\qquad \Delta\mathbf{x} = \mathbf{m}(\mathbf{x}) - \mathbf{x}`)}
  令搜索框中心跳向加权质心 $\mathbf{x} \leftarrow \mathbf{m}(\mathbf{x})$，通常仅需迭代 $4 \sim 8$ 步满足 $\|\Delta\mathbf{x}\| \lt \varepsilon$ 即可稳稳爬上目标新中心（上图 c 橙框），完全免除了全图暴力滑窗！</li>
</ol>
<p data-block-id="b-ch11-4-camshift-note"><strong>自适应尺度延拓（CamShift）与局限</strong>：为解决目标靠近镜头时固定搜索框框不住的问题，Bradski（1998）提出的 <strong>CamShift</strong> 在每帧 MeanShift 收敛后，顺带计算窗口内反向投影亮斑的<strong>零阶矩（估算面积）与二阶中心矩（估算等效椭圆长短轴与方向角）</strong>动态调整跟踪框尺寸与倾角。不过，无论是二分图位置就近分配还是 MeanShift 局部窗口爬山，一旦遇到<strong>目标高速位移超出窗口重叠范围</strong>或<strong>经过障碍物背后完全被遮挡几帧</strong>，仅靠当前帧观测就会瞬间迷失方向——这正是下一节引入<strong>卡尔曼滤波与粒子滤波</strong>运动状态估计的根本动力！</p>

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
${quiz('bipartite-vs-greedy-quiz',H`在多目标跨帧运动追踪（例如培养皿中 $N$ 只外观相同的果蝇追踪）中，为什么要将两帧检测点之间的关联建模为二分图线性指派问题并用匈牙利算法求解，而不直接按编号顺序采用贪心最近邻配对？`,['因为贪心最近邻无法计算两个二维坐标之间的欧氏距离','因为在两只目标轨迹靠近或交叉时，先配对的目标可能抢走另一目标的真实对应点，迫使后者远距离错配引发身份切换；匈牙利算法可在 O(N³) 时间内求出一对一约束下全局总代价最小的精确最优解','因为匈牙利算法不需要任何帧间距离矩阵就能随机生成运动轨迹'],1,H`贪心局部最优不等于全局最优：当两目标擦肩而过时，“先下手为强”的局部最小距离往往导致后续目标无路可走而发生连锁错配；二分图匈牙利算法在满足行和=1、列和=1 的一对一约束下严格最小化全局总匹配代价 $\sum_{i,j} C_{ij} X_{ij}$。`)}
${quiz('meanshift-principle-quiz',H`在基于颜色直方图反向投影的 MeanShift 视频目标跟踪中，当进入下一帧图像后，MeanShift 是通过什么方式把搜索框移动到目标新位置的？`,['在当前搜索框内以反向投影似然值为权重计算加权质心，将窗口中心反复漂移至该加权质心直至收敛','在整幅新图像的所有像素坐标上逐一滑动窗口，穷举比较直方图欧氏距离最小值','在窗口内检测 SIFT 角点并求解两帧之间的透视单应矩阵 H'],0,H`MeanShift 跟踪的核心优势正是<strong>免除全图暴力滑窗搜索</strong>：利用直方图反向投影得到每个像素属于目标颜色的权重 $w_i$ 后，每次仅在当前局部窗口内计算一阶加权质心并将中心移过去，沿着局部相似度密度梯度在数步之内爬上目标新中心。`)}
`));

cp('11-4','3','motion-filtering-tracking','运动状态估计与滤波追踪：卡尔曼滤波与粒子滤波 *','线性高斯状态预测与方差融合 · 卡尔曼增益与遮挡滑行 · DeepSORT 追踪闭环 · 非线性多峰粒子滤波',reading(H`
<p data-block-id="b-ch11-4-3-hook">无论上一节是用二分图匹配前后帧的检测点，还是用 MeanShift 在局部窗口爬山，它们都只盯着“上一帧停在哪儿、这一帧观测在哪儿”，完全没有利用物体运动的<strong>物理惯性（速度与方向）</strong>。试想：画面里一辆汽车匀速向右行驶，途中被路边的广告牌或迎面错车的卡车完全挡住了 $3$ 帧——人眼绝不会跟丢，因为我们脑海里会自动估算“按刚才的车速，过 $3$ 帧它应该从广告牌右边露头了”！把<strong>“物理运动规律的先验预测”</strong>与<strong>“带有噪声甚至偶尔缺失的视觉观测”</strong>在概率框架下动态融合起来，正是本节两座里程碑算法——<strong>卡尔曼滤波（Kalman Filter）</strong>与<strong>粒子滤波（Particle Filter）</strong>的拿手好戏。</p>

<h2 data-block-id="b-ch11-4-kf-h2">1. 卡尔曼滤波（Kalman Filter）：按不确定度方差最优折中的“预测—更新”闭环</h2>
<p data-block-id="b-ch11-4-kf-p1">1960 年鲁道夫·卡尔曼（Rudolf Kálmán）提出的<strong>卡尔曼滤波</strong>曾护送阿波罗飞船精准登月，如今更是每一套自动驾驶与多目标跟踪系统的标配。很多初学者一看见卡尔曼滤波的五个矩阵公式就发怵，其实脱掉矩阵外壳，它的核心思想朴实得一句话就能讲透：<strong>给运动目标建立一个包含“位置 + 速度”的状态向量 $\mathbf{x}_t = [x_t,\, y_t,\, v_x,\, v_y]^T$（连同衡量当前有多没把握的协方差矩阵 $P_t$），在每一帧重复跳一支“先按惯性猜一步、再拿观测拉一把”的双人舞</strong>：</p>
<ol data-block-id="b-ch11-4-kf-steps">
  <li><strong>预测步（Predict，只靠物理惯性往前推）</strong>：根据上一帧的状态估计 $\mathbf{x}_{t-1}$，按匀速（或匀加速）运动矩阵 $F$ 推算这一帧目标<em>应该</em>出现在哪里；因为运动过程本身可能有突发加减速扰动（过程噪声协方差 $Q$），预测完后不确定度椭圆 $P_{t|t-1}$ 会稍微变大一圈：
  ${formula('b-ch11-4-kf-pred',H`\hat{\mathbf{x}}_{t|t-1} = F\,\mathbf{x}_{t-1},\qquad P_{t|t-1} = F\,P_{t-1}\,F^T + Q`)}
  <strong>遇到遮挡怎么办？</strong>如果第 $t$ 帧目标恰好钻进了遮挡物背后、检测器没找到观测值 $\mathbf{z}_t$，算法只需<strong>跳过后面的更新步，直接把惯性预测 $\hat{\mathbf{x}}_{t|t-1}$ 当作当前帧位置</strong>继续往前滑行（见下图 a 灰色遮挡区），等目标一露头立刻无缝重新接上！</li>
  <li><strong>更新步（Update，按方差权重融合视觉检测 $\mathbf{z}_t$）</strong>：当检测器测出当前帧目标坐标 $\mathbf{z}_t$（带观测噪声协方差 $R$，观测矩阵 $H$ 从四维状态里取出二维位置 $H\mathbf{x} = [x, y]^T$）时，算出核心桥梁——<strong>卡尔曼增益（Kalman Gain）$K_t$</strong>，对预测值做加权纠偏并收紧不确定度椭圆：
  ${formula('b-ch11-4-kf-upd',H`K_t = P_{t|t-1}H^T\bigl(H P_{t|t-1} H^T + R\bigr)^{-1},\qquad \mathbf{x}_t = \hat{\mathbf{x}}_{t|t-1} + K_t\bigl(\mathbf{z}_t - H\hat{\mathbf{x}}_{t|t-1}\bigr),\qquad P_t = (I - K_t H)P_{t|t-1}`)}</li>
</ol>
<p data-block-id="b-ch11-4-kf-1d">先别被矩阵求逆吓住！退回一维标量位置（$H=1$，设惯性预测方差为 $\sigma_{\mathrm{pred}}^2$、检测器测量方差为 $\sigma_{\mathrm{obs}}^2$），卡尔曼增益瞬间化简成连小学生都能看懂的<strong>方差反比权重</strong>：</p>
${formula('b-ch11-4-kf-scalar',H`K_t = \frac{\sigma_{\mathrm{pred}}^2}{\sigma_{\mathrm{pred}}^2 + \sigma_{\mathrm{obs}}^2} \in (0, 1),\qquad x_t = (1 - K_t)\,\hat{x}_{\mathrm{pred}} + K_t\,z_t`)}
<p data-block-id="b-ch11-4-kf-deepsort">看清这个分式就彻底懂了卡尔曼滤波的灵魂：① 如果这帧图像模糊、检测器抖动极大（$\sigma_{\mathrm{obs}}^2 \gg \sigma_{\mathrm{pred}}^2$），则 $K_t \to 0$，滤波器<strong>更相信物理惯性预测</strong>，自动滤除观测毛刺；② 如果目标刚从遮挡区出来、预测积攒的不确定度很大（$\sigma_{\mathrm{pred}}^2 \gg \sigma_{\mathrm{obs}}^2$），则 $K_t \to 1$，滤波器<strong>迅速倒向新测到的视觉位置</strong>！更妙的是，在线性高斯假设下，融合后的新方差 $\sigma_t^2 = \frac{\sigma_{\mathrm{pred}}^2 \sigma_{\mathrm{obs}}^2}{\sigma_{\mathrm{pred}}^2 + \sigma_{\mathrm{obs}}^2}$ <strong>严格小于单独预测或单独观测中的任何一个</strong>！现代工业界最主流的多目标跟踪框架 <strong>SORT 与 DeepSORT</strong>（Wojke 等，2017），正是将本节的<strong>卡尔曼滤波预测框</strong>与上一节的<strong>匈牙利二分图匹配</strong>珠联璧合：每帧先用卡尔曼滤波预测所有在追轨迹的新位置，综合预测位置马氏距离与深度外观特征距离构建代价矩阵 $C_{ij}$，经匈牙利算法一对一配对成功后，再用配上的检测框执行卡尔曼更新！</p>

${cf('b-ch11-4-kf-pf-fig','ch11-4-kalman-particle','卡尔曼滤波与粒子滤波运动追踪对比：(a) 卡尔曼滤波融合速度惯性预测与带噪检测，在连续 3 帧遮挡期平稳预测滑行并重新捕获目标；(b) 粒子滤波通过“随机传播 → 观测似然赋权（可同时保留两个候选峰）→ 优胜劣汰重采样”应对非线性机动与相似物干扰')}

<h2 data-block-id="b-ch11-4-pf-h2">2. 粒子滤波（Particle Filter）：用蒙特卡洛“粒子群”化解非线性与多峰歧义</h2>
<p data-block-id="b-ch11-4-pf-p1">卡尔曼滤波虽然又快又准，却建立在两条硬性前提之上：<strong>运动与观测模型必须是线性的</strong>，且所有不确定度都服从<strong>单峰高斯分布</strong>（只能画出一个中心椭圆）。然而在真实视觉追踪中，飞舞的蝴蝶或急转弯的球员随时发生剧烈非线性机动；更棘手的是，当目标经过一个颜色外观极其相似的干扰物（或半透明树枝）附近时，“目标此刻究竟在左边这一团还是右边那一团”的真实概率分布会裂变成<strong>两个山峰（双峰非高斯分布）</strong>——如果强行用一个单峰高斯均值去代表它，均值恰恰会落在两个山峰中间空无一物的死地上导致跟丢！</p>
<p data-block-id="b-ch11-4-pf-p2">Isard 与 Blake（1998）引入计算机视觉的<strong>粒子滤波（Particle Filter，又称序贯蒙特卡洛方法 / Condensation 算法）</strong>给出了极具想象力的解法：<strong>既然单峰高斯公式写不出奇形怪状的概率分布，干脆不要解析公式了——直接在画面上撒出几百个带权重的随机候选框（称为“粒子” $\{(\mathbf{x}_t^{(i)}, w_t^{(i)})\}_{i=1}^{N_p}$），用粒子密集的地方代表高概率、稀疏的地方代表低概率！</strong>每一帧只需像自然界进化一样循环三步（对照上图 b）：</p>
<ol data-block-id="b-ch11-4-pf-steps">
  <li><strong>状态传播（Predict，惯性漂移 + 随机扩散）</strong>：把上一帧的每一个粒子 $\mathbf{x}_{t-1}^{(i)}$ 代入运动模型（可以是任意复杂的非线性方程）往前推一步，并叠加一点随机高斯扰动，让粒子云在预测位置附近撒开一张搜索网；</li>
  <li><strong>观测似然赋权（Weighting，谁长得像目标谁分高）</strong>：在当前帧图像上逐一检查每个粒子所在的候选框与目标模板有多像（例如直接计算该框 HSV 颜色直方图与目标直方图的 Bhattacharyya 相似度，越像指数得分越高），更新粒子权重 $w_t^{(i)} \propto p(\mathbf{z}_t \mid \mathbf{x}_t^{(i)})$ 并归一化使 $\sum_{i=1}^{N_p} w_t^{(i)} = 1$。注意在上图 b 中间一栏，遇到相似干扰物时粒子云可以<strong>同时在真目标和干扰物上维持两团高权重粒子</strong>，绝不轻易把鸡蛋全押在一个篮子里；</li>
  <li><strong>重采样（Resampling，“优胜劣汰”防退化）</strong>：如果一直不清理，几帧之后绝大多数背景粒子的权重都会跌到接近 $0$ 白白浪费算力。因此按权重概率 $w_t^{(i)}$ 重新抽取 $N_p$ 个等权新粒子（权重为 $1/N_p$）——<strong>得分高的优质粒子被复制出好几份子代，得分极低的背景粒子直接被淘汰出局</strong>！等下一帧真目标按自身轨迹继续运动、与静止干扰物分道扬镳时，停在干扰物上的那一小簇粒子自然失分消亡，粒子群重新稳稳收拢到真目标身上。</li>
</ol>

${table('b-ch11-4-kf-pf-tbl', ['对比维度', '卡尔曼滤波（Kalman Filter）', '粒子滤波（Particle Filter）'], [
  ['<strong>状态分布表示</strong>', '参数化<strong>单峰高斯分布</strong>（仅维护均值向量 $\\mathbf{x}_t$ 与协方差矩阵 $P_t$）', '非参数化<strong>蒙特卡洛加权粒子群</strong> $\\{(\\mathbf{x}_t^{(i)}, w_t^{(i)})\\}_{i=1}^{N_p}$，可表达<strong>任意多峰非高斯分布</strong>'],
  ['<strong>运动与观测模型</strong>', '标准版要求<strong>线性模型 + 高斯白噪声</strong>（温和非线性可用扩展 EKF / 无迹 UKF）', '支持<strong>任意高度非线性动力学与非高斯似然函数</strong>（如直方图相似度）'],
  ['<strong>单帧计算开销</strong>', '极低（仅 $4\\times 4$ 或 $6\\times 6$ 小矩阵乘法，单帧微秒级，可同时追上百个目标）', '较高（与粒子数 $N_p = 200 \\sim 1000$ 成正比，每个粒子均需评估候选框特征）'],
  ['<strong>典型视觉场景</strong>', '多目标框实时平滑与遮挡预测（如自动驾驶车辆/行人追踪 SORT、DeepSORT）', '复杂杂波背景、相似物交错遮挡或剧烈机动下的鲁棒单目标追踪']
])}

${codeExample('b-ch11-4-kf-pf-code', {
  title: '二维匀速卡尔曼滤波（含遮挡滑行）与蒙特卡洛粒子滤波追踪演示',
  matlab: {
    filename: 'kalman_and_particle_demo.m',
    env: '纯基础 MATLAB 即可直接运行（Computer Vision Toolbox 另提供封装类 vision.KalmanFilter 与 trackingPF）。',
    key: H`% 卡尔曼滤波每帧两步闭环：1. 惯性预测 x = F*x, P = F*P*F' + Q；2. 若未遮挡则算增益 K 融合观测 z
x_pred = F * x;  P_pred = F * P * F' + Q;
if ~isnan(z(1))                              % 若当前帧有检测观测（未被遮挡）
    K = P_pred * H' / (H * P_pred * H' + R); % 卡尔曼增益
    x = x_pred + K * (z - H * x_pred);       % 状态纠偏更新
    P = (eye(4) - K * H) * P_pred;
end`,
    full: H`clear; clc; close all;
rng(7);
T = 22; dt = 1.0;
F = [1 0 dt 0; 0 1 0 dt; 0 0 1 0; 0 0 0 1];  % 二维匀速状态转移矩阵 [x; y; vx; vy]
H = [1 0 0 0; 0 1 0 0];                      % 仅观测二维位置 [x; y]
Q = diag([0.05, 0.05, 0.04, 0.04]);          % 过程噪声协方差
R = 1.2^2 * eye(2);                          % 检测器观测噪声协方差

% 生成真实弧线轨迹与带 3 帧遮挡的带噪观测
t_vec = 1:T;
gt = [2 + 1.5 * t_vec; 2 + 3.2 * sin(0.16 * t_vec) + 0.35 * t_vec];
obs = gt + 1.2 * randn(2, T);
obs(:, 11:13) = NaN;                         % 模拟第 11~13 帧目标被完全遮挡

x = [obs(:,1); 1.5; 0.8]; P = eye(4) * 2;
est = zeros(2, T);
for k = 1:T
    xp = F * x; Pp = F * P * F' + Q;         % 1. 预测步
    if ~isnan(obs(1, k))                     % 2. 更新步（遮挡帧自动跳过更新，纯靠惯性滑行）
        K = Pp * H' / (H * Pp * H' + R);
        x = xp + K * (obs(:, k) - H * xp);
        P = (eye(4) - K * H) * Pp;
    else
        x = xp; P = Pp;
    end
    est(:, k) = x(1:2);
end

figure('Color', 'w'); hold on; grid on;
plot(gt(1,:),  gt(2,:),  'k--', 'LineWidth', 1.8, 'DisplayName', '真实轨迹');
plot(obs(1,:), obs(2,:), 'rx',  'MarkerSize', 8, 'LineWidth', 1.5, 'DisplayName', '带噪检测 (11~13帧遮挡缺失)');
plot(est(1,:), est(2,:), 'b-o', 'LineWidth', 2.0, 'MarkerSize', 4.5, 'DisplayName', '卡尔曼滤波估计轨迹');
legend('Location', 'northwest'); xlabel('x'); ylabel('y');
title('二维匀速卡尔曼滤波轨迹平滑与遮挡抗丢演示');`
  },
  python: {
    filename: 'kalman_and_particle_demo.py',
    env: '依赖 numpy, matplotlib：pip install numpy matplotlib',
    key: H`# --- 卡尔曼滤波：预测 + 遮挡判断更新 ---
xp, Pp = F @ x, F @ P @ F.T + Q
if obs is not None:                                  # 有观测时按卡尔曼增益融合，遮挡时直接取 xp
    K = Pp @ H.T @ np.linalg.inv(H @ Pp @ H.T + R)
    x, P = xp + K @ (obs - H @ xp), (np.eye(4) - K @ H) @ Pp
# --- 粒子滤波：传播 -> 似然赋权 -> 按权重概率重采样 ---
particles += velocity + rng.normal(0, sigma_mot, particles.shape)
weights = np.exp(-0.5 * np.sum((particles - obs)**2, axis=1) / sigma_obs**2); weights /= weights.sum()
particles = particles[rng.choice(Np, size=Np, p=weights)]`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

rng = np.random.default_rng(7)
T, dt = 24, 1.0
t_arr = np.arange(T)
gt = np.column_stack([2.0 + 1.5 * t_arr, 2.0 + 3.2 * np.sin(0.16 * t_arr) + 0.35 * t_arr])
obs = gt + rng.normal(0, 1.15, gt.shape)
occluded = {11, 12, 13}                              # 第 11~13 帧目标被遮挡，无检测框

# 1. 二维匀速卡尔曼滤波 [x, y, vx, vy]
F = np.array([[1, 0, dt, 0], [0, 1, 0, dt], [0, 0, 1, 0], [0, 0, 0, 1]], float)
H = np.array([[1, 0, 0, 0], [0, 1, 0, 0]], float)
Q = np.diag([0.05, 0.05, 0.05, 0.05])
R = (1.15 ** 2) * np.eye(2)
x = np.array([obs[0, 0], obs[0, 1], 1.5, 0.8])
P = np.eye(4) * 2.0
kf_est = []
for k in range(T):
    xp, Pp = F @ x, F @ P @ F.T + Q
    if k not in occluded:
        K = Pp @ H.T @ np.linalg.inv(H @ Pp @ H.T + R)
        x = xp + K @ (obs[k] - H @ xp)
        P = (np.eye(4) - K @ H) @ Pp
    else:
        x, P = xp, Pp                                # 遮挡帧依靠惯性速度状态平滑预测
    kf_est.append(x[:2].copy())
kf_est = np.array(kf_est)

# 2. 粒子滤波（Np = 300 个带位置与速度的粒子 [x, y, vx, vy]）
Np = 300
particles = np.column_stack([
    obs[0, 0] + rng.normal(0, 1.0, Np), obs[0, 1] + rng.normal(0, 1.0, Np),
    1.5 + rng.normal(0, 0.4, Np),       0.8 + rng.normal(0, 0.4, Np),
])
pf_est = []
for k in range(T):
    if k > 0:
        particles[:, :2] += particles[:, 2:] * dt + rng.normal(0, 0.35, (Np, 2))
        particles[:, 2:] += rng.normal(0, 0.18, (Np, 2))
    if k not in occluded:
        d2 = np.sum((particles[:, :2] - obs[k]) ** 2, axis=1)
        w = np.exp(-0.5 * d2 / (1.3 ** 2)) + 1e-12
        w /= w.sum()
        pf_est.append(np.average(particles[:, :2], axis=0, weights=w))
        idx = rng.choice(Np, size=Np, p=w)           # 优胜劣汰重采样
        particles = particles[idx]
    else:
        pf_est.append(particles[:, :2].mean(axis=0))
pf_est = np.array(pf_est)

vis_idx = [k for k in range(T) if k not in occluded]
plt.figure(figsize=(8.6, 4.2))
plt.plot(gt[:, 0], gt[:, 1], 'k--', lw=1.8, label='真实运动轨迹')
plt.scatter(obs[vis_idx, 0], obs[vis_idx, 1], c='#d84b37', marker='x', s=55, label='带噪观测 (11~13帧遮挡)')
plt.plot(kf_est[:, 0], kf_est[:, 1], 'o-', color='#176d67', lw=2.0, ms=4, label='卡尔曼滤波轨迹')
plt.plot(pf_est[:, 0], pf_est[:, 1], 's-', color='#365c96', lw=1.6, ms=3.5, alpha=0.85, label='粒子滤波期望轨迹')
plt.axvspan(gt[10, 0] + 0.6, gt[13, 0] + 0.6, color='gray', alpha=0.15, label='遮挡无观测区间')
plt.legend(); plt.title('卡尔曼滤波与粒子滤波在带噪与遮挡场景下的运动追踪'); plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-4-3-review')}
${quiz('kalman-vs-particle-quiz',H`对比视觉追踪中的卡尔曼滤波（Kalman Filter）与粒子滤波（Particle Filter），下列说法错误的是：`,['当目标被障碍物短暂完全遮挡导致当前帧缺失检测观测时，卡尔曼滤波仍可利用状态向量中的速度分量执行预测步，维持轨迹惯性滑行','在一维高斯情形下，若检测器观测噪声方差远大于运动预测方差，卡尔曼增益 K_t 会趋近于 0，滤波器更信任运动惯性预测','标准卡尔曼滤波能够同时维护多个互不相连的高概率峰值，因此比粒子滤波更擅长处理两个外观相同的目标交错遮挡时的多峰非高斯分布'],2,H`标准卡尔曼滤波假设后验状态始终服从<strong>单峰高斯分布</strong>（仅由单个均值和协方差椭圆刻画），无法同时表达“既可能在位置 A 又可能在位置 B”的双峰/多峰分布；而粒子滤波用大量离散加权粒子采样近似后验密度，天然能够维持多峰非高斯分布直至歧义消除。`)}
`));
