/* 第 11-4 章：特征匹配 */
'use strict';

cp('11-4','1','descriptor-matching','描述子匹配：BF、Lowe 比率、双向 BF 与 FLANN','距离矩阵与暴力匹配 · Lowe 最近邻比率检验 · 双向交叉验证 · FLANN 快速近似最近邻索引',reading(H`
<p data-block-id="b-ch11-4-dm-hook">设我们在图 A 中提取了 $N$ 个关键点描述子 $\{\mathbf{a}_1, \dots, \mathbf{a}_N\}$，在图 B 中提取了 $M$ 个描述子 $\{\mathbf{b}_1, \dots, \mathbf{b}_M\}$。要把两幅图里的同名物理点既快又准地认出来，不能只靠单一算子硬拼，现代计算机视觉普遍采用<strong>“外观粗配 $\to$ 局部除歧 $\to$ 全局几何验真”的三级净化漏斗路线</strong>（统领整个第 11-4 章）：第一步选好距离尺子（SIFT 等浮点向量用<strong>欧氏距离</strong>，BRIEF/ORB 等二值位串用按位异或<strong>汉明距离</strong>）找最近邻（小库用暴力匹配 BF，大库用 FLANN 索引加速）；第二步在特征空间用 Lowe 比率检验与双向交叉验证筛掉绝大部分重复纹理假匹配；第三步再送入 <a href="#ransac-fitting">11-4.3 节</a>的 RANSAC 用空间几何变换模型清除残余外点：</p>

<figure data-block-id="b-ch11-4-funnel-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 756 112" style="width:100%;max-width:746px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="跨图像特征匹配三级净化漏斗技术路线图">
  <defs>
    <marker id="mf-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="14" y="16" width="224" height="80" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="126" y="38" font-size="11.6" font-weight="700" fill="#176d67">① 外观距离检索（11-4.1）</text>
    <text x="126" y="58" font-size="10.0" fill="#223e37">精确全表暴力匹配 BF，或建树/哈希桶</text>
    <text x="126" y="76" font-size="10.0" fill="#223e37">快速近似最近邻 FLANN 提速百倍</text>

    <path d="M238,56 L262,56" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#mf-arr)"/>

    <rect x="264" y="16" width="228" height="80" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="378" y="38" font-size="11.6" font-weight="700" fill="#9c4c27">② 特征空间除歧与指派（11-4.1~2）</text>
    <text x="378" y="58" font-size="10.0" fill="#473226">Lowe 冠亚军比率 d₁/d₂ &lt; τ + 双向互选</text>
    <text x="378" y="76" font-size="10.0" fill="#473226">（无缺失一对一场景用匈牙利全局指派）</text>

    <path d="M492,56 L516,56" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#mf-arr)"/>

    <rect x="518" y="16" width="224" height="80" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="630" y="38" font-size="11.6" font-weight="700" fill="#27477a">③ 空间几何模型验真（11-4.3）</text>
    <text x="630" y="58" font-size="10.0" fill="#1f3456">引入二维图像坐标，用 RANSAC 随机</text>
    <text x="630" y="76" font-size="10.0" fill="#1f3456">最小样本提案投票剔除残余错配外点</text>
  </g>
</svg>
<figcaption>跨视图特征匹配的三级净化路线：先在描述子空间高速找近邻并剔除模糊多解，再回到图像几何空间用 RANSAC 锁定全局一致内点</figcaption>
</figure>

<h2 data-block-id="b-ch11-4-bf-h2">1. 暴力匹配（Brute-Force, BF）：逐点穷举最近邻的基准</h2>
<p data-block-id="b-ch11-4-bf-p1"><strong>暴力匹配（Brute-Force Matcher，简称蛮力法 BF）</strong>的逻辑直截了当：对图 A 里的每一个特征点 $\mathbf{a}_i$，老老实实把它与图 B 里的全部 $M$ 个特征点逐一算一遍距离，填满一张形状为 <strong>$N \times M$ 的完整距离矩阵 $D$</strong>（在 Python 中一行 <code>scipy.spatial.distance.cdist(A, B)</code> 即可算出），然后在矩阵的每一行挑出<strong>距离最小的那个列下标</strong> $j^* = \arg\min_j D_{ij}$，宣布 $(\mathbf{a}_i, \mathbf{b}_{j^*})$ 配对成功！</p>
<p data-block-id="b-ch11-4-bf-flaw">暴力匹配的优点是<strong>保证 $100\%$ 找到数学上的精确全局最近邻</strong>；但直接拿单向 BF 的结果去拼接图像往往惨不忍睹（见下图 a 满屏横七竖八的红线）：① 如果图 A 左下角的某个建筑角点在图 B 中<strong>被路牌遮挡或移出了画面</strong>，它在图 B 里根本没有真身，单向 BF 仍会强行从图 B 里挑出距离最小的一个假点连上去；② 建筑立面上有几十扇长相几乎一模一样的窗户，图 A 的五六个不同窗角可能一窝蜂全抢图 B 里的同一个窗角（“多对一”踩踏冲突）。为此，我们必须引入精细的去伪筛选准则。</p>
${cf('b-ch11-4-match-fig','ch11-4-matching-comparison','含视角变换、重复立柱与局部遮挡的建筑双图匹配实测：(a) 单向暴力匹配 BF（95 对全留，准确率仅 34%）；(b) 双向 BF 交叉验证（准确率跃升至 70%）；(c) Lowe 比率检验 d₁/d₂ < 0.72（准确率达 81%）')}

<h2 data-block-id="b-ch11-4-lowe-h2">2. Lowe 比率检验（Ratio Test）：冠军必须大幅甩开亚军</h2>
<p data-block-id="b-ch11-4-lowe-p1">David Lowe 在提出 SIFT 时洞察到了一个极妙的统计学规律：为图 A 的特征点 $\mathbf{a}_i$ 在图 B 中不仅找出<strong>第 1 近的冠军候选（距离记为 $d_1$）</strong>，还顺带找出<strong>第 2 近的亚军候选（距离记为 $d_2$，显然 $d_1 \le d_2$）</strong>，考察两者的<strong>距离比值 $r = d_1 / d_2$</strong>：</p>
${formula('b-ch11-4-lowe-eq',H`r = \frac{d_1}{d_2} \lt \tau,\qquad \tau \in (0, 1)\;\;(\text{工程常用 }\tau = 0.7 \sim 0.8)`)}
<ul data-block-id="b-ch11-4-lowe-list">
  <li><strong>为什么看比值 $d_1 / d_2$ 比卡固定距离阈值 $d_1 \lt T$ 聪明得多？</strong>如果图 A 的点是一个独一无二的真地标且在图 B 中可见，真对应点是唯一的，其余非对应点本质都是随机无关背景——此时<strong>第一近邻距离会显著小于第二近邻（$d_1 \ll d_2 \Rightarrow r$ 很小，如 $0.35$）</strong>；反之，如果该点落在整排一模一样的窗户上，或者真身已被遮挡，图 B 里就会冒出好几个长相半斤八两的相似候选，<strong>冠亚军成绩咬得极紧（$d_1 \approx d_2 \Rightarrow r \approx 0.95$）</strong>，被比率门槛当场一票否决！</li>
  <li><strong>阈值 $\tau$ 的松紧规律</strong>：<strong>$\tau$ 越小，要求冠军领先亚军的优势越大，筛选越严格</strong>（留下来的匹配对数量更少，但正确率极高）；$\tau$ 越接近 $1$，筛选越宽松（当 $\tau = 1$ 时退化为几乎不筛除的原始 BF）。Lowe 在大量真实照片上统计得出，$\tau = 0.8$ 能剔除约 $90\%$ 的错误匹配，而仅损失不到 $5\%$ 的正确匹配！</li>
</ul>

<h2 data-block-id="b-ch11-4-bidir-h2">3. 双向暴力匹配（Bidirectional BF / 交叉验证）：双向奔赴才算数</h2>
<p data-block-id="b-ch11-4-bidir-p1">另一种完全不需要人工调节阈值超参数 $\tau$ 的经典去伪策略是<strong>双向暴力匹配（Bidirectional BF，OpenCV 中称为 <code>crossCheck=True</code>，MATLAB 中对应 <code>'Unique', true</code>）</strong>。它的规则就像“双向互选”：做两遍常规最近邻查找——先按距离矩阵的<strong>每一行找最小值</strong>（从图 A 找图 B 的最近邻），再按<strong>每一列找最小值</strong>（反过来从图 B 找图 A 的最近邻），<strong>只有当 $\mathbf{b}_j$ 是 $\mathbf{a}_i$ 在图 B 中的第一选择，同时 $\mathbf{a}_i$ 也恰好是 $\mathbf{b}_j$ 在图 A 中的第一选择时，才保留配对 $(\mathbf{a}_i, \mathbf{b}_j)$</strong>：</p>
${formula('b-ch11-4-bidir-eq',H`j = \arg\min_{k \in \{1..M\}} D_{i,k}\quad\text{且}\quad i = \arg\min_{l \in \{1..N\}} D_{l,j}`)}
<p data-block-id="b-ch11-4-bidir-mini">不妨用一张 $3 \times 3$ 距离小表一眼看穿双向 BF 与 Lowe 比率检验的威力：设图 A 三点 $\mathbf{a}_1, \mathbf{a}_2, \mathbf{a}_3$ 与图 B 三点 $\mathbf{b}_1, \mathbf{b}_2, \mathbf{b}_3$ 的距离矩阵为 $D = \begin{bmatrix} 0.20 & 0.80 & 0.90 \\ 0.45 & 0.82 & 0.88 \\ 0.76 & 0.30 & 0.32 \end{bmatrix}$。单向 BF 会给出 $(\mathbf{a}_1\to\mathbf{b}_1)$、$(\mathbf{a}_2\to\mathbf{b}_1)$、$(\mathbf{a}_3\to\mathbf{b}_2)$ 三条线——其中 $\mathbf{a}_2$ 其实是被遮挡点，硬去倒贴抢了 $\mathbf{b}_1$，而 $\mathbf{a}_3$ 则落在了两扇相似窗户 $\mathbf{b}_2, \mathbf{b}_3$ 之间！一旦启用<strong>双向 BF</strong>：第 1 列最小值为 $0.20$（$\mathbf{b}_1$ 只认 $\mathbf{a}_1$），倒贴的 $(\mathbf{a}_2\to\mathbf{b}_1)$ 立刻出局；再叠加 <strong>Lowe 比率检验（$\tau = 0.75$）</strong>：第 3 行 $d_1 / d_2 = 0.30 / 0.32 \approx 0.94 \gt 0.75$，模棱两可的 $(\mathbf{a}_3\to\mathbf{b}_2)$ 也被精准拿下，最终只留下 $100\%$ 可靠的黄金配对 $(\mathbf{a}_1, \mathbf{b}_1)$（$r = 0.20/0.80 = 0.25$）！</p>
<p data-block-id="b-ch11-4-lab-lead">在下方实验中对比单向暴力匹配、双向互选与 Lowe 比率检验（调节阈值 $\tau$）的匹配效果，观察重复纹理处最近邻距离 $d_1$ 与次近邻距离 $d_2$ 的差异：</p>
`)+lab('matching-strategy-lab','单向 BF、双向 BF 与 Lowe 比率检验匹配对比','切换匹配策略并调节阈值 τ，对比总保留匹配数与青色正确内点准确率；点击左图任意特征点，可观察它在右图的第一最近邻（黄实线 d₁）与第二近邻（橙虚线 d₂）。')+reading(H`
<h2 data-block-id="b-ch11-4-flann-h2">4. FLANN（快速近似最近邻）：给十万级特征库建好“空间目录树”</h2>
<p data-block-id="b-ch11-4-flann-p1">当两幅图各只有几百个特征点时，$500 \times 500 = 25$ 万次距离计算只需几毫秒，暴力匹配游刃有余；然而在无人机大范围航拍三维重建（SfM）或百万级商品图库检索中，每次查询都要面对成千上万张图、数百万个 128 维向量——此时 $O(NMd)$ 的线性扫描就会慢得无法忍受。</p>
<p data-block-id="b-ch11-4-flann-p2">Muja 与 Lowe（2009）开发的 <strong>FLANN（Fast Library for Approximate Nearest Neighbors，快速近似最近邻库）</strong>给出了标准工程解：<strong>放弃“必须 $100\%$ 保证找到绝对最近那一个点”的执念，允许极小概率返回距离几乎一样近的次优近邻，从而利用空间划分树或哈希桶把单次查询从遍历全库 $O(M)$ 骤降到只查寥寥几个局部叶桶！</strong>针对浮点与二值两类描述子，FLANN 分别采用截然不同的空间索引结构（对照下图 a、b）：</p>
${cf('b-ch11-4-flann-fig','ch11-4-flann-kdtree-lsh','FLANN 快速近似最近邻的两类核心索引机制：(a) 面向 SIFT 等高维浮点描述子的随机化 KD 树超平面递归切分与优先叶桶搜索；(b) 面向 BRIEF / ORB 等二值位串的局部敏感哈希（LSH）抽位拼键分桶与桶内异或极速检索')}
<ul>
  <li data-block-id="b-ch11-4-flann-kdtree"><strong>面向 SIFT / SURF 等高维浮点向量——随机化 KD 树森林（图 a）</strong>：预先沿方差较大的特征维度按中位数超平面将特征空间层层对半切分，把百万个特征点分装进不同叶桶；查询点 $\mathbf{q}$ 顺着超平面落入对应叶桶即可瞬间锁定近邻候选（工程上并列建 $4\sim 8$ 棵随机切分维度的树以防查询点恰好贴在切分边界上漏掉隔壁真近邻）。</li>
  <li data-block-id="b-ch11-4-flann-lsh"><strong>面向 BRIEF / ORB 等二值位串——局部敏感哈希 LSH（图 b）</strong>：直接从二进制串中抽取若干固定位置比特拼成哈希桶编号，汉明距离接近的两个位串天然高概率掉进同一个（或仅差 $1$ 位翻转的相邻）哈希桶，只需在命中的小桶内部做几次 <code>XOR</code> 即可找齐前 $k=2$ 名近邻，继续无缝衔接 <strong>Lowe 比率检验 $d_1/d_2 \lt 0.75$</strong>。</li>
</ul>
${disclosure('扩展阅读：FLANN 内部参数（trees / checks / 层次 K-means 树）与多探针 LSH 是如何平衡速度与精度的？',H`
<p data-block-id="b-ch11-4-flann-ext">单棵传统 KD 树在维度超过 $20$ 维时会遭遇“维数灾难”，回溯检查隔壁分支的次数退化得接近全库遍历。FLANN 的随机 KD 树森林维护一个跨所有树的全局<strong>优先队列</strong>，按查询点到各未探索分支分割超平面的垂直距离由近及远排队探索，一旦累计检查满人为设定的叶节点预算（如 OpenCV 中常设 <code>checks = 50</code>）便立即停止搜索返回当前最优解——调大 <code>checks</code> 精度逼近精确 BF，调小则速度极致提升。此外，当特征呈明显自然聚簇分布时，FLANN 也可自动切换为按 K-means 聚类递归划分球形子空间的<strong>层次 K-means 树（Hierarchical K-means Tree）</strong>；而在二值特征的<strong>多探针 LSH（Multi-Probe LSH）</strong>中，除探查主命中桶（如图 b <code>桶 010</code>）外，还会主动翻转哈希键中的 $1$ 至 $2$ 位探查邻桶（如 <code>桶 011</code>），从而用更少的哈希表数量保持极高的召回率。</p>`)}

${table('b-ch11-4-matcher-tbl', ['匹配策略', '核心机制', '计算复杂度（N×M 点）', '主要优势与局限'], [
  ['<strong>单向暴力匹配（BF）</strong>', '算全表 $N\times M$ 距离，每行取最小', '$O(NMd)$', '精确找到全局最近邻；慢，且遮挡/重复纹理下误配极多'],
  ['<strong>Lowe 比率检验</strong>', '检验冠亚军距离比 $d_1 / d_2 \lt \tau$', '同底层搜索器（需查 $k=2$）', '极擅长剔除重复纹理与无对应点的模糊多解；需设阈值 $\tau$'],
  ['<strong>双向 BF（交叉验证）</strong>', '行最小与列最小互为唯一最近邻', '$O(NMd)$', '零超参数自动消除“多抢一”冲突；大数据量下仍受制于全表距离'],
  ['<strong>FLANN 近似最近邻</strong>', '预建随机 KD 树森林 / 层次聚类 / LSH', '建树后查询远快于 $O(NMd)$', '大尺度特征库提速一至两个数量级；极少数边界点为近似次优解']
])}
<p data-block-id="b-ch11-4-ransac-bridge">即便联用了双向交叉验证与 Lowe 比率检验，由于单看局部小邻域花纹难免偶发巧合，保留下来的匹配集合中通常仍会混有少量空间位置完全错位的离群点——我们将在本章第 <a href="#ransac-fitting">11-4.3 节</a>利用全局几何约束与 RANSAC 算法将其彻底清除。</p>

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

cp('11-4','2','bipartite-matching','多目标一对一分配：二分图匹配与匈牙利算法','一对一指派约束与贪心抢占陷阱 · 0-1 整数线性规划 · 加权二分图与匈牙利算法',reading(H`
<p data-block-id="b-ch11-4-ms-hook">上一节的双向暴力匹配只保留“彼此互为第一选择”的孤立点对，宁可淘汰大量次近配对也不统筹全局；而在许多多对多对象匹配场景（例如在前后两幅显微或监控画面之间，把已分割出的 $N$ 个同类目标个体不重不漏地一一对应起来），每个目标在另一幅图中都有唯一的真实归属，此时必须在<strong>严格的一对一不争抢约束</strong>下寻求<strong>全局总匹配代价最小</strong>的最优解。</p>

<h2 data-block-id="b-ch11-4-bipartite-h2">1. 为什么不能按顺序贪心就近配对？果蝇交叉算例</h2>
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

${reviewHeading('b-ch11-4-2-review')}
${quiz('bipartite-vs-greedy-quiz',H`在多目标一对一全局匹配（例如将两幅画面中检出的 $N$ 个外观相同的果蝇个体一一配对）中，为什么要建模为二分图线性指派问题并用匈牙利算法求解，而不直接按编号顺序采用贪心最近邻配对？`,['因为贪心最近邻无法计算两个二维坐标之间的欧氏距离','因为在两个目标距离靠近或轨迹交叉时，先配对的目标可能抢走另一目标的真实对应点，迫使后者远距离错配引发身份切换；匈牙利算法可在 O(N³) 时间内求出一对一约束下全局总代价最小的精确最优解','因为匈牙利算法不需要任何代价矩阵就能随机生成配对关系'],1,H`贪心局部最优不等于全局最优：当两目标擦肩而过时，“先下手为强”的局部最小距离往往导致后续目标无路可走而发生连锁错配；二分图匈牙利算法在满足行和=1、列和=1 的一对一约束下严格最小化全局总匹配代价 $\sum_{i,j} C_{ij} X_{ij}$。`)}
`));

cp('11-4','3','ransac-fitting','含外点鲁棒模型拟合：RANSAC','离群外点对最小二乘的破坏 · 随机最小样本提案与内点投票 · 理论最少抽样次数推导',reading(H`
<p data-block-id="b-ch11-4-ransac-hook">经过 <a href="#descriptor-matching">11-4.1 节</a>的双向交叉验证和 Lowe 比率检验后，大多数模棱两可的错配已被淘汰，但局部小窗口纹理总有偶发撞衫的时候——留下来的匹配点集里往往仍混杂着 $10\% \sim 50\%$ 空间位置完全错误的<strong>离群外点（Outliers）</strong>。如果我们接下来要利用这批点对去拟合一个全局几何模型（例如二维直线，或第 12 章用于全景拼接的平面透视变换），怎样才能不被这些“害群之马”带偏？</p>

<h2 data-block-id="b-ch11-4-ols-trap">1. 普通最小二乘法（OLS）的外点脆弱性</h2>
<p data-block-id="b-ch11-4-ols-p1">不妨以大家最熟悉的<strong>二维直线拟合 $y = ax + b$</strong> 为例（对照下图 a）：经典的<strong>普通最小二乘法（Ordinary Least Squares, OLS）</strong>通过最小化所有样本点的<strong>平方残差之和</strong> $\sum_{i=1}^{M} (y_i - a x_i - b)^2$ 来求解参数。当误差仅来源于围绕真实直线的零均值微弱高斯抖动（即全体点都是<strong>内点 Inliers</strong>）时，最小二乘是统计最优估计；然而一旦数据中混入哪怕寥寥几颗偏离主线很远的<strong>强离群外点</strong>，残差一经<strong>平方</strong>放大就会产生几十乃至上百倍的拉拽力矩——为了迁就这几颗错得离谱的外点，OLS 会把整条红色拟合直线硬生生拽歪！</p>
${cf('b-ch11-4-ransac-fig','ch11-4-ransac-vs-ols','含离群错配外点下的模型拟合对比：(a) 普通最小二乘法（OLS）对全部样本无差别平方惩罚，被少数离群外点严重拽偏；(b) RANSAC 每次仅随机抽取最小 2 点样本生成候选直线，以 ±δ 容差走廊统计全场内点得票，彻底免疫外点干扰')}

<h2 data-block-id="b-ch11-4-ransac-steps-h2">2. RANSAC：“极少样本提案、全体数据投票”的鲁棒拟合框架</h2>
<p data-block-id="b-ch11-4-ransac-intro">1981 年 Fischler 与 Bolles 提出的<strong>随机抽样一致算法（RANSAC, RANdom SAmple Consensus）</strong>彻底颠覆了“一上来就把所有点混进一锅炖”的思路，改用<strong>“少数点提案、全体点投票”</strong>的四步迭代机制揪出外点：</p>
<ol data-block-id="b-ch11-4-ransac-ol">
  <li><strong>随机抽取最小样本子集</strong>：从全体 $M$ 个观测点中随机均匀抽取唯一确定该几何模型所需的<strong>最少样本个数 $k$</strong>（例如确定一条二维直线只需 $k = 2$ 个点；确定一个圆只需 $k = 3$ 个不共线点；第 12 章确定两个平面间的透视单应矩阵只需 $k = 4$ 对匹配点）；</li>
  <li><strong>拟合候选模型</strong>：仅由这 $k$ 个种子点精确解出一条候选模型参数；</li>
  <li><strong>容差带内点投票（Consensus Voting）</strong>：用全体 $M$ 个点检验该候选模型——凡是到模型几何距离不超过预设容差门限 $\delta$ 的点，都判定为支持该模型的<strong>一致内点（Inliers）</strong>并投出一票赞成，记录本轮得票总数（内点集大小）；</li>
  <li><strong>循环择优与纯净内点精修</strong>：重复上述随机抽样 $N$ 轮，保留历史<strong>得票最高</strong>的冠军模型及其对应的最大内点集合，最后剔除所有外点、仅在该纯净内点集合上执行一次最小二乘重拟合以消除微弱高斯抖动。</li>
</ol>
<p data-block-id="b-ch11-4-ransac-reason">它的物理直觉非常痛快：<strong>正确的内点彼此遵循同一个真实几何规律，一旦某轮运气好抽到的 $k$ 个种子全是内点，全场的其余内点都会蜂拥而至给它投票；而错误的离群外点各自天马行空、互不买账，一旦种子里混进一颗外点，算出的歪斜模型根本得不到几个点的附和，当场就会在票选里落败！</strong>在下方实验中点击画布添加远端离群点，直观对比普通最小二乘直线的倾斜失真与 RANSAC 逐轮随机抽样投票的过程：</p>
${lab('ransac-line-lab','普通最小二乘（OLS）与 RANSAC 随机抽样投票拟合对比','点击画布任意空白处可亲手添加离群外点观察红色 OLS 直线的偏移；点击“随机抽样 1 次”或“连抽 15 次”，观察本轮随机抽出的 2 颗种子点、±δ 容差带内点投票及绿色冠军模型锁定过程。')}

<h2 data-block-id="b-ch11-4-ransac-math-h2">3. 究竟要随机抽多少次才放心？理论抽样轮数公式</h2>
<p data-block-id="b-ch11-4-ransac-math-p1">初学者难免担心：如果数据里有一半都是错配外点，全靠随机盲抽，会不会抽几万次都撞不上一次“全内点种子”？用初等概率算一笔账就能打消顾虑。设数据集中<strong>外点所占比例为 $\varepsilon \in [0, 1)$</strong>（则内点比例为 $1 - \varepsilon$），每轮确定模型最少抽取 $k$ 个点：</p>
<ul data-block-id="b-ch11-4-ransac-prob">
  <li>单轮抽出的 $k$ 个点<strong>全部都是纯净内点</strong>的概率为 $(1 - \varepsilon)^k$；</li>
  <li>相应地，单轮抽样<strong>失败</strong>（至少混入 1 颗外点）的概率为 $1 - (1 - \varepsilon)^k$；</li>
  <li>独立重复抽样 $N$ 轮，<strong>连续 $N$ 轮全都失败</strong>的概率为 $\bigl[1 - (1 - \varepsilon)^k\bigr]^N$。</li>
</ul>
<p data-block-id="b-ch11-4-ransac-math-p2">如果我们要求“在 $N$ 轮抽样中<strong>至少有 1 轮成功抽到全内点子集</strong>”的置信概率不低于 $p$（工程通常取 $p = 0.99$，即 $99\%$ 把握），两边取自然对数（注意 $\ln(1 - (1-\varepsilon)^k) < 0$，除过去时不等号方向翻转）即得著名的 <strong>RANSAC 最少迭代次数公式</strong>：</p>
${formula('b-ch11-4-ransac-n-eq',H`1 - \bigl[1 - (1 - \varepsilon)^k\bigr]^N \ge p \quad\Longrightarrow\quad N \ge \frac{\ln(1 - p)}{\ln\bigl[1 - (1 - \varepsilon)^k\bigr]}`)}
<p data-block-id="b-ch11-4-ransac-tbl-lead">下表列出了在置信度 $p = 99\%$ 下，不同几何模型的最小样本数 $k$ 在不同外点比例 $\varepsilon$ 下所需的抽样轮数 $N$：可以看到，即便整整一半数据都是错配外点（$\varepsilon = 50\%$），拟合一条直线（$k=2$）仅需抽 <strong>$17$ 次</strong>，拟合第 12 章全景拼接的平面单应矩阵（$k=4$）也仅需抽 <strong>$72$ 次</strong>（耗时不足 1 毫秒）！这也揭示了为什么第 1步<strong>绝不能贪多每次抽 10 个点去算候选模型</strong>——$k$ 每增大一点，全内点命中率 $(1-\varepsilon)^k$ 就会按指数级衰减，所需轮数 $N$ 随之急剧暴增。</p>
${table('b-ch11-4-ransac-tbl', ['几何模型与应用场景', '最小样本数 k', 'ε = 20% 时轮数 N', 'ε = 50% 时轮数 N', 'ε = 70% 时轮数 N'], [
  ['<strong>二维直线拟合</strong>（边缘线段提取）', '$k = 2$', '$5$ 次', '$17$ 次', '$49$ 次'],
  ['<strong>二维仿射变换</strong>（刚体/平面近似配准）', '$k = 3$', '$7$ 次', '$35$ 次', '$169$ 次'],
  ['<strong>平面透视单应矩阵 H</strong>（全景图像拼接）', '$k = 4$', '$9$ 次', '$72$ 次', '$566$ 次'],
  ['<strong>双视图基础矩阵 F</strong>（立体视觉八点法）', '$k = 8$', '$26$ 次', '$1\,177$ 次', '$70\,188$ 次']
])}
${disclosure('扩展阅读：事先不知道外点比例 ε 怎么办？自适应更新轮数与现代改进变体（MSAC / MAGSAC++）',H`
<p data-block-id="b-ch11-4-ransac-ext">在实际匹配任务开工前，我们往往并不知道外点比例 $\varepsilon$ 到底是 $20\%$ 还是 $60\%$。标准工程实现（如 OpenCV 与 MATLAB）采用<strong>在线自适应收缩上界</strong>：先保守假定 $\varepsilon = 99\%$（把总轮数上限 $N$ 设得很大），随后在抽样过程中一旦某轮刷出历史最高内点数 $I_{\max}$（意味着真实外点率至多只有 $\hat{\varepsilon} = 1 - I_{\max}/M$），立刻将 $\hat{\varepsilon}$ 代回公式重算并大幅下调所需总轮数 $N$！此外，原始 RANSAC 在容差带 $[-\delta, +\delta]$ 内给所有内点一律记“$1$ 票”（不论贴在直线正中央还是勉强擦着容差带边缘），对阈值 $\delta$ 较敏感；现代改进算法如 <strong>MSAC / MLESAC</strong> 在容差带内按截断二次误差连续打分，而最新的 <strong>MAGSAC++</strong> 更通过对噪声尺度边缘化积分，实现了无需敏感人工距离阈值的超高精度鲁棒几何估计。</p>`)}
${codeExample('b-ch11-4-ransac-code', {
  title: '含强离群外点的 RANSAC 鲁棒直线拟合与普通最小二乘法对比',
  matlab: {
    filename: 'ransac_vs_ols_line.m',
    env: '纯基础 MATLAB 即可直接运行（Computer Vision Toolbox 另内置 fitPolynomialRANSAC 与 estgeotform2d）。',
    key: H`N = ceil(log(1 - 0.99) / log(1 - (1 - eps_out)^2)); % 99% 置信度理论抽样轮数 (直线 k=2)
for t = 1:N
    idx = randperm(M, 2);                           % 1. 随机抽取 k=2 个最小样本点
    n_vec = [-(Y(idx(2))-Y(idx(1))); X(idx(2))-X(idx(1))]; n_vec = n_vec / norm(n_vec);
    inliers = abs((X - X(idx(1)))*n_vec(1) + (Y - Y(idx(1)))*n_vec(2)) < delta; % 2. 容差投票
    if sum(inliers) > bestCount, bestCount = sum(inliers); bestMask = inliers; end
end
p_ransac = polyfit(X(bestMask), Y(bestMask), 1);    % 3. 仅在冠军内点集上做最小二乘精修`,
    full: H`clear; clc; close all;
rng(42);
% 构造 60 个真实直线 y = 0.6x + 1.5 的带噪内点 + 35 个强离群外点 (外点率约 37%)
x_in = linspace(0, 10, 60)';
y_in = 0.6 * x_in + 1.5 + 0.18 * randn(60, 1);
x_out = 10 * rand(35, 1);
y_out = -3 + 12 * rand(35, 1);
X = [x_in; x_out]; Y = [y_in; y_out];
M = numel(X);

% 1. 普通最小二乘法 (OLS)：直接对全部点拟合，被离群点严重拽偏
p_ols = polyfit(X, Y, 1);

% 2. RANSAC 随机抽样一致拟合
delta = 0.40; p_conf = 0.99; eps_est = 0.45;
N = ceil(log(1 - p_conf) / log(1 - (1 - eps_est)^2));
bestCount = 0; bestMask = false(M, 1);
for t = 1:N
    idx = randperm(M, 2);
    dx = X(idx(2)) - X(idx(1)); dy = Y(idx(2)) - Y(idx(1));
    L = hypot(dx, dy); if L < 1e-6, continue; end
    dist = abs(-dy * (X - X(idx(1))) + dx * (Y - Y(idx(1)))) / L;
    inliers = dist <= delta;
    if sum(inliers) > bestCount
        bestCount = sum(inliers); bestMask = inliers;
    end
end
p_ransac = polyfit(X(bestMask), Y(bestMask), 1);

xx = linspace(0, 10, 100);
figure('Color', 'w'); hold on; grid on;
plot(X(~bestMask), Y(~bestMask), 'rx', 'MarkerSize', 7, 'DisplayName', '判定的外点');
plot(X(bestMask),  Y(bestMask),  'bo', 'MarkerSize', 5, 'DisplayName', 'RANSAC 一致内点');
plot(xx, polyval(p_ols, xx),    'r--', 'LineWidth', 1.8, 'DisplayName', '普通最小二乘 (OLS)');
plot(xx, polyval(p_ransac, xx), 'g-',  'LineWidth', 2.4, 'DisplayName', sprintf('RANSAC (%d 轮抽样)', N));
legend('Location', 'northwest'); title('含强外点下的 OLS 与 RANSAC 直线拟合对比');`
  },
  python: {
    filename: 'ransac_vs_ols_line.py',
    env: '依赖 numpy, matplotlib（scikit-image 亦内置 skimage.measure.ransac）：pip install numpy matplotlib',
    key: H`N = int(np.ceil(np.log(1 - 0.99) / np.log(1 - (1 - eps_out)**2))) # 99% 置信度所需轮数
for _ in range(N):
    p1, p2 = pts[rng.choice(len(pts), size=2, replace=False)]     # 1. 随机抽 k=2 个种子点
    normal = np.array([-(p2[1]-p1[1]), p2[0]-p1[0]]); normal /= np.linalg.norm(normal) + 1e-12
    inliers = np.abs((pts - p1) @ normal) <= delta                # 2. 全体样本容差带投票
    if inliers.sum() > best_inliers.sum(): best_inliers = inliers
slope, intercept = np.polyfit(pts[best_inliers, 0], pts[best_inliers, 1], 1) # 3. 纯净内点重拟合`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

rng = np.random.default_rng(42)
x_in = np.linspace(0, 10, 60)
y_in = 0.6 * x_in + 1.5 + rng.normal(0, 0.18, 60)
x_out = rng.uniform(0, 10, 35)
y_out = rng.uniform(-3, 9, 35)
pts = np.column_stack([np.concatenate([x_in, x_out]), np.concatenate([y_in, y_out])])

# 1. 普通最小二乘法 (OLS)
a_ols, b_ols = np.polyfit(pts[:, 0], pts[:, 1], 1)

# 2. RANSAC 鲁棒拟合
delta, p_conf, eps_est = 0.40, 0.99, 0.45
N = int(np.ceil(np.log(1 - p_conf) / np.log(1 - (1 - eps_est) ** 2)))
best_inliers = np.zeros(len(pts), dtype=bool)
for _ in range(N):
    p1, p2 = pts[rng.choice(len(pts), size=2, replace=False)]
    v = p2 - p1
    L = np.linalg.norm(v)
    if L < 1e-6:
        continue
    normal = np.array([-v[1], v[0]]) / L
    inliers = np.abs((pts - p1) @ normal) <= delta
    if inliers.sum() > best_inliers.sum():
        best_inliers = inliers

a_ran, b_ran = np.polyfit(pts[best_inliers, 0], pts[best_inliers, 1], 1)
print(f'真实斜率截距: (0.60, 1.50) | OLS: ({a_ols:.2f}, {b_ols:.2f}) | RANSAC ({N}轮): ({a_ran:.2f}, {b_ran:.2f})')

xx = np.linspace(0, 10, 100)
plt.figure(figsize=(8.0, 4.4))
plt.scatter(pts[~best_inliers, 0], pts[~best_inliers, 1], c='#dc2626', marker='x', label='剔除的离群外点')
plt.scatter(pts[best_inliers, 0],  pts[best_inliers, 1],  c='#2563eb', s=22, label='RANSAC 一致内点')
plt.plot(xx, a_ols * xx + b_ols, 'r--', lw=1.8, label='普通最小二乘法 (OLS)')
plt.plot(xx, a_ran * xx + b_ran, '#16a34a', lw=2.4, label=f'RANSAC 拟合 (N={N} 轮)')
plt.legend(); plt.grid(alpha=0.3); plt.title('含强外点下的 OLS 与 RANSAC 直线拟合对比')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-4-3-review')}
${quiz('ransac-sample-size-quiz',H`在使用 RANSAC 拟合二维直线模型时，确定一条直线最少只需 $k = 2$ 个点。如果有人认为“每次随机抽 $k = 6$ 个点用最小二乘算候选直线会更稳”，在数据集含有 $50\%$ 离群外点（$\varepsilon = 0.5$）的情况下，这种做法会导致什么后果？`,['单轮抽到的 6 个点全都是干净内点的概率从 0.25 暴跌至 1/64，既极易在候选模型里混入外点把直线带偏，又使达到 99% 置信度所需的抽样轮数从 17 次暴增至近 300 次','每次抽点越多，达到 99% 置信度所需的抽样轮数 N 反而越少','RANSAC 的理论最少抽样轮数只与外点比例 ε 有关，与每轮抽取的样本个数 k 无关'],0,H`RANSAC 第一步精髓正是<strong>只抽取唯一确定模型所需的最小样本数 $k$</strong>：每多抽一个点，全内点命中概率 $(1-\varepsilon)^k$ 就再乘一个 $(1-\varepsilon)$ 按指数级缩水（$\varepsilon=0.5$ 时 $0.5^2 = 1/4$，而 $0.5^6 = 1/64$），不仅大幅增加了达到置信度 $p$ 所需的抽样次数 $N$，而且只要多抽的点里混入一颗外点就会污染该轮候选模型。内点的统计平均降噪应当留到最后一步在全体冠军内点集上完成！`)}
`));
