/* 第 10-2 章：区域分割 */
'use strict';

cp('10-2','0','ch10-2-intro','区域分割导读','图像分割的相似性路线 · Otsu 与局部自适应阈值 · 标记控制分水岭 · 区域生长与分裂合并 · 聚类分割 · 图割 Graph Cut*',reading(H`
<p data-block-id="b-ch10-2-intro-lead">第 10-1 章通过梯度极值与 Hough 投票勾勒出了灰度剧烈突变的边界线，但在真实视觉工程（例如统计培养皿细胞面积、提取阴影文档字迹或从复杂自然背景里抠出前景物体）中，零散的边缘线往往存在细小缺口，并不直接等同于封闭连通的目标掩膜。<strong>第 10-2 章（区域分割）</strong>转向另一条同样根本的视觉路线——<strong>直接依据像素之间的相似性、空间连通性、多维特征分布乃至全局图能量，把整幅图像划分为互不重叠的闭合区域</strong>。</p>

<figure data-block-id="b-ch10-2-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 184" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第10-2章区域分割五节方法演进图">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Top Row: 3 classic DIP region methods -->
    <rect x="16" y="14" width="226" height="72" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="129" y="36" font-size="12.2" font-weight="700" fill="#9c4c27">10-2.1 阈值分割（一维统计）</text>
    <text x="129" y="55" font-size="10.6" fill="#473226">全局迭代法 · Otsu 最大类间方差</text>
    <text x="129" y="72" font-size="10.4" fill="#6f5344">抗阴影文档的局部均值自适应阈值</text>

    <rect x="257" y="14" width="226" height="72" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="370" y="36" font-size="12.2" font-weight="700" fill="#9c4c27">10-2.2 形态学分水岭（粘连切分）</text>
    <text x="370" y="55" font-size="10.6" fill="#473226">谷底涌水与双盆地汇合筑坝</text>
    <text x="370" y="72" font-size="10.4" fill="#6f5344">负距离地形 + 填谷标记抑制过分割</text>

    <rect x="498" y="14" width="226" height="72" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.5"/>
    <text x="611" y="36" font-size="12.2" font-weight="700" fill="#9c4c27">10-2.3 区域生长与分裂合并</text>
    <text x="611" y="55" font-size="10.6" fill="#473226">绑定二维空间邻接性：种子连通生长</text>
    <text x="611" y="72" font-size="10.4" fill="#6f5344">自顶向下四叉树分裂与并集均匀合并</text>

    <!-- Bottom Row: Feature-space clustering & Global Graph Optimization -->
    <rect x="16" y="100" width="344" height="70" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="188" y="122" font-size="12.2" font-weight="700" fill="#176d67">10-2.4 基于聚类的分割（多维特征空间）</text>
    <text x="188" y="141" font-size="10.6" fill="#223e37">颜色空间 K-means → 五维局部搜索 SLIC 超像素 O(N)</text>
    <text x="188" y="158" font-size="10.4" fill="#3b6158">→ 无需预设类别数 K 的 MeanShift 密度峰值爬山聚类</text>

    <rect x="380" y="100" width="344" height="70" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="552" y="122" font-size="12.2" font-weight="700" fill="#27477a">10-2.5 基于图（Graph）的分割 *（全局能量优化）</text>
    <text x="552" y="141" font-size="10.6" fill="#1f3456">带权 s-t 图（T-links 数据项 + N-links 边界平滑项）</text>
    <text x="552" y="158" font-size="10.4" fill="#3c5680">最大流—最小割定理实时求解 → 单矩形框迭代 GrabCut</text>
  </g>
</svg>
<figcaption>第 10-2 章区域分割五节阶梯：从单通道灰度阈值与粘连颗粒分水岭，走向空间邻接生长、多维特征空间聚类与全局图论能量最小化</figcaption>
</figure>

<h2 data-block-id="b-ch10-2-intro-story">全章五节如何随场景难度层层升级？</h2>
<p data-block-id="b-ch10-2-intro-p1">学习本章时，不妨顺着“前一种方法在哪种真实图像上会碰壁”来串联全章逻辑：当背景照明均匀、前景与背景灰度双峰分明时，<a href="#thresholding">10-2.1 节</a>的 <strong>Otsu 最大类间方差法</strong>仅凭一维直方图就能自动算出全局最优阈值 $T^*$；一旦画面笼罩浓重局部阴影使全局单阈值彻底失效，改用对比身边邻域均值的<strong>局部自适应阈值</strong>即可迎刃而解。阈值化分出干净前景掩膜后，倘若多颗米粒或硬币紧紧挨擦粘成了一整块怎么办？<a href="#watershed">10-2.2 节</a>构造<strong>负欧氏距离变换地形</strong>并配合填谷标记控制<strong>分水岭</strong>，精准在粘连颗粒最窄的颈部筑起单像素分水坝。</p>
<p data-block-id="b-ch10-2-intro-p2">当场景中不同物体的灰度碰巧相同、必须依靠空间连通关系加以区分时，<a href="#region-growing">10-2.3 节</a>给出自底向上的<strong>种子区域生长</strong>与自顶向下的<strong>四叉树分裂合并</strong>；进一步迈向色彩丰富的自然照片，<a href="#clustering-segmentation">10-2.4 节</a>把每个像素投射到多维特征空间，从纯颜色 <strong>K-means</strong> 出发，引入 $(L^*,a^*,b^*,x,y)$ 五维局部窗口聚类得到紧致贴边的 <strong>SLIC 超像素</strong>，再引出无需事先猜类别数 $K$ 的 <strong>MeanShift 均值漂移</strong>分割；最后 <a href="#graph-segmentation">10-2.5 节</a>把“区域颜色似然”与“边界高反差平滑”统一写进带权 $s$-$t$ 网络图的全局能量函数，利用<strong>最大流—最小割定理</strong>实现交互式 <strong>Graph Cut 与单框 GrabCut</strong> 自动抠图。</p>

<h2 data-block-id="b-ch10-2-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch10-2-goal-1">掌握基础全局迭代阈值法与 Otsu 最大类间方差准则 $\sigma_B^2(T) = \omega_0\omega_1(\mu_0-\mu_1)^2$（明确最大化类间方差等价于最小化类内方差），理解强噪声、悬殊面积与非均匀光照下全局阈值失效的原因及局部自适应阈值对策。</li>
  <li data-block-id="b-ch10-2-goal-2">理解分水岭浸没水位上升时的三种拓扑情形与筑坝条件、梯度分水岭过分割的标记控制原理，以及利用负距离变换切分粘连二值目标的流程。</li>
  <li data-block-id="b-ch10-2-goal-3">理解种子区域生长的相似性谓词设计与四叉树分裂合并的并集检验要求，了解 K-means、SLIC 超像素、MeanShift 聚类分割以及 $s$-$t$ 图最小割（Graph Cut / GrabCut）的核心建模思想。</li>
</ul>

<h2 data-block-id="b-ch10-2-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch10-2-qp-list">
  <li><strong>Otsu 阈值准则、先平滑预处理与全局失效场景</strong>：Otsu <strong>仅需灰度直方图即可计算</strong>（与像素空间位置无关），准则是<strong>最大化类间方差 $\sigma_B^2(k)$（等价于最小化类内方差）</strong>；强高斯噪声会把两色目标的双峰直方图淹没为宽缓单峰导致直接 Otsu 失效，先做空间平滑压低噪声后直方图反而重新裂变为尖锐双峰（说明<strong>对图像做空间平滑并不会总是让灰度直方图变得更平滑</strong>）；遇到<strong>局部阴影或非均匀光照文档</strong>须改用<strong>局部自适应阈值</strong>（或第 9.5 节顶帽光照校正）。<a class="qp-ref" href="#thresholding">10-2.1 节</a></li>
  <li><strong>分水岭筑坝条件与粘连目标分离</strong>：从局部极小值浸没升水位时，<strong>仅当两个不同的已有集水盆地即将相遇合并时</strong>才构建堤坝（单个盆地扩张或新极小值涌现均不筑坝）；切分粘连二值圆盘时对前景内部欧氏距离取负号 <code>-bwdist(~BW)</code> 构造中心深谷与颈部鞍脊，并配合灰度闭运算或 H-minima 填平浅锯齿坑以防止过分割。<a class="qp-ref" href="#watershed">10-2.2 节</a></li>
  <li><strong>区域生长与分裂合并避坑</strong>：固定种子容差生长等价于连通形态学重建，若仅比较相邻像素差则易沿平缓斜坡发生“渐变泄漏”；四叉树相邻块合并必须检验<strong>并集 $R_j \cup R_k$ 整体</strong>是否满足均匀性谓词。<a class="qp-ref" href="#region-growing">10-2.3 节</a></li>
  <li><strong>聚类分割三剑客（K-means / SLIC / MeanShift）</strong>：纯颜色 K-means 忽略空间位置易出碎岛且需预设 $K$；<strong>SLIC 超像素</strong>在 $(L^*,a^*,b^*,x,y)$ 五维空间仅在 $2S\times 2S$ 局部窗搜索，复杂度降至线性 $O(N)$；<strong>MeanShift</strong> 沿局部窗口加权质心向密度峰顶爬山，<strong>无需预设类别数 $K$</strong>。<a class="qp-ref" href="#clustering-segmentation">10-2.4 节</a></li>
  <li><strong>图割（Graph Cut / GrabCut）能量与最大流—最小割</strong>：像素节点与源点 $S$、汇点 $T$ 构成带权图，<strong>T-links（终端边）编码前景/背景颜色似然数据项</strong>，<strong>N-links（邻域边）编码相邻像素颜色平滑亲和项</strong>（色差越大边越细易割断）；由最大流—最小割定理求全局最小能量割线，GrabCut 进一步交替迭代 RGB 高斯混合模型（GMM）与图割实现单矩形框抠图。<a class="qp-ref" href="#graph-segmentation">10-2.5 节</a></li>
</ul>
`));

cp('10-2','1','thresholding','全局阈值、Otsu 与局部阈值','全局迭代阈值 · Otsu 最大类间方差法 · 局部自适应阈值',reading(H`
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

cp('10-2','2','watershed','分水岭与粘连目标分离','汇水盆地与筑坝直觉 · 梯度过分割抑制 · 负距离变换标记分水岭',reading(H`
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

cp('10-2','3','region-growing','区域生长与分裂合并','种子区域生长 · 相似性谓词与渐变泄漏 · 四叉树分裂与相邻合并',reading(H`
<p data-block-id="ch10-6-hook">第 10-2.1 节的阈值分割只管每个像素自己的灰度，完全不问空间上连不连通——假如照片里摄影师大衣的深灰色与远处阴影墙根的灰色一模一样，全局阈值会把它们统统归为一类；但如果我们只想提取<strong>摄影师身上这件大衣</strong>呢？这就需要把<strong>灰度相似性</strong>与<strong>空间邻接性</strong>直接绑定进区域构造过程，由此引出本节一“自底向上”、一“自顶向下”的两种经典区域分割算法：<strong>区域生长（Region Growing）</strong>与<strong>区域分裂合并（Region Splitting and Merging）</strong>。</p>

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
  },
  python: {
    filename: 'grow_demo.py',
    env: '依赖 numpy, pillow, scikit-image, matplotlib：pip install numpy pillow scikit-image matplotlib',
    key: H`from skimage.morphology import reconstruction
mask = np.abs(I - I[row, col]) <= 0.10              # 满足灰度容差的候选掩膜 M
seed = np.zeros_like(I, dtype=float); seed[row, col] = 1.0
region = reconstruction(seed, mask.astype(float), method='dilation') > 0.5`,
    full: H`import numpy as np
from skimage import data
from skimage.morphology import reconstruction
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = data.camera().astype(float) / 255.0
row, col = 160, 110                                 # 选取摄影师大衣内部一点作为种子
mask = np.abs(I - I[row, col]) <= 0.10
seed = np.zeros_like(I); seed[row, col] = 1.0
region = reconstruction(seed, mask.astype(float), method='dilation') > 0.5

fig, axes = plt.subplots(1, 3, figsize=(10.5, 3.6))
axes[0].imshow(I, cmap='gray'); axes[0].plot(col, row, 'r+', ms=10); axes[0].set_title('原图与种子点')
axes[1].imshow(mask, cmap='gray');   axes[1].set_title('全图满足灰度容差掩膜 M')
axes[2].imshow(region, cmap='gray'); axes[2].set_title('种子 8-连通生长区域 R')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
`));

cp('10-2','4','clustering-segmentation','基于聚类的分割','颜色空间 K-means 聚类 · 五维局部聚类 SLIC 超像素 · 无参数密度峰值聚类 MeanShift',reading(H`
<p data-block-id="b-ch10-8-hook">第 10-2.1 节的阈值分割在一维灰度轴上切一刀，适合明暗反差鲜明的单通道图像；而面对色彩缤纷、纹理丰富的自然彩色照片，单个像素往往拥有三个颜色分量 $(R, G, B)$ 或 $(L^*, a^*, b^*)$，甚至还可以连同它的二维空间坐标 $(x, y)$ 一起组成多维特征向量 $\mathbf{z}_i \in \mathbb{R}^d$。<strong>基于聚类的分割（Clustering-Based Segmentation）</strong>正是把整幅图像看作 $d$ 维特征空间里的一团散点云，用无监督机器学习中的“物以类聚”准则自动把相似像素归为同一区域。下面我们沿着<strong>“全局颜色 K-means $\to$ 融合空间局部约束的 SLIC 超像素 $\to$ 免预设类别数的 MeanShift 均值漂移”</strong>三步递进，看清每一代算法解决的核心痛点。</p>

<h2 data-block-id="b-ch10-8-kmeans-h2">1. 颜色空间的 K-means 聚类分割：迭代最近质心与空间碎片瓶颈</h2>
<p data-block-id="b-ch10-8-kmeans-p1">最基础的聚类分割方法是 <strong>K 均值聚类（K-means Clustering）</strong>：预先给定希望划分的区域类别数 $K$，在三维颜色空间（如 RGB 或感知均匀的 CIELAB）中初始化 $K$ 个聚类中心 $\boldsymbol{\mu}_1, \boldsymbol{\mu}_2, \ldots, \boldsymbol{\mu}_K$，随后反复交替执行极简的“两步迭代”直至簇中心不再变化：</p>
<ol data-block-id="b-ch10-8-kmeans-steps">
  <li><strong>最近质心归属（Assignment）</strong>：对图像中每一个像素的特征向量 $\mathbf{z}_i$，计算它到 $K$ 个中心的欧氏距离，将其归入距离最近的那一簇 $C_k$；</li>
  <li><strong>簇内均值更新（Update）</strong>：对每一簇 $C_k$，重新计算该簇名下所有像素特征的算术平均值，作为下一轮的新聚类中心 $\boldsymbol{\mu}_k = \frac{1}{|C_k|}\sum_{\mathbf{z}_i \in C_k}\mathbf{z}_i$。</li>
</ol>
${formula('b-ch10-8-kmeans-obj',H`\min_{\{C_k,\boldsymbol{\mu}_k\}_{k=1}^K}\; J = \sum_{k=1}^{K}\sum_{\mathbf{z}_i \in C_k} \bigl\|\mathbf{z}_i - \boldsymbol{\mu}_k\bigr\|_2^2`)}
<p data-block-id="b-ch10-8-kmeans-flaw">然而，直接把纯颜色空间的全局 K-means 用于自然照片（见下图 b，$K=5$）会暴露出两处明显短板：第一，由于<strong>完全忽略了像素的空间位置 $(x, y)$</strong>，远处水草与近处砂砾里颜色碰巧接近的像素会被统统划进同一簇，在画面各处散落成大量互不连通的细碎孤岛；第二，每轮迭代都要让全图 $N$ 个像素与全部 $K$ 个中心比距离（单轮耗时 $O(KN)$），当 $K$ 取几百个局部区域时计算开销急剧膨胀。</p>
${cf('b-ch10-slic-fig','ch10-kmeans-slic','纯颜色空间全局 K-means 聚类分割（K=5）与结合第 6 章 CIELAB 感知均匀色差和空间坐标的五维 SLIC 超像素分割对比')}

<h2 data-block-id="b-ch10-superpixel-heading">2. 引入空间位置约束的局部聚类：SLIC 超像素</h2>
<p data-block-id="b-ch10-slic-explain">怎样既保住 K-means 简单利落的迭代框架，又让聚出的区域在空间上紧凑成片、边缘严丝合缝贴紧物体轮廓？Achanta 等人（2012）提出的 <strong>SLIC（Simple Linear Iterative Clustering，简单线性迭代聚类）超像素算法</strong>（冈萨雷斯第四版第 10 章重点收录）与第 6.2 节学过的 <strong>CIELAB 感知均匀颜色空间</strong>擦出了绝妙火花：</p>
<ul data-block-id="b-ch10-8-slic-points">
  <li><strong>“感知颜色 + 空间坐标”五维联合特征</strong>：把每个像素表示为五维向量 $\mathbf{z}_i = [L_i^*,\,a_i^*,\,b_i^*,\,x_i,\,y_i]^T$，按网格步长 $S = \sqrt{N / K}$ 在全图均匀撒下 $K$ 个初始种子（并微调至 $3\times 3$ 邻域内梯度最低处，避开边缘与噪点）。由于颜色差与像素坐标差的量纲不同，引入紧致度权重 $m$ 构造归一化五维距离：
  ${formula('b-ch10-slic-eq',H`D = \sqrt{d_{\mathrm{lab}}^2 + \left(\frac{m}{S}\right)^2 d_{xy}^2},\qquad d_{\mathrm{lab}} = \sqrt{(L_i^*-L_k^*)^2 + (a_i^*-a_k^*)^2 + (b_i^*-b_k^*)^2},\quad d_{xy} = \sqrt{(x_i-x_k)^2 + (y_i-y_k)^2}`)}
  其中 $m$ 越大，空间距离惩罚越重，生成的超像素形状越方正紧致；$m$ 越小，则越贴合复杂的颜色边界。</li>
  <li><strong>局部 $2S \times 2S$ 搜索将复杂度降至 $O(N)$</strong>：既然单个超像素的平均宽高只有 $S\times S$，它的归属像素绝不可能跑到天边去！因此 SLIC 规定<strong>每个聚类中心只在自身周围 $2S \times 2S$ 的局部方形窗口内搜索候选像素</strong>——每个像素每轮最多只被周围 $4$ 个种子检查，使单轮总复杂度从 $O(KN)$ 一举降为<strong>与超像素个数 $K$ 无关的 $O(N)$ 严格线性时间</strong>！如上图 (c)(d) 所示，SLIC 将几十万个离散像素浓缩成几百个贴合鱼鳍与鳞片边界的<strong>超像素（Superpixels）</strong>，大幅加速后续高层识别与图模型分割。</li>
</ul>
${codeExample('b-ch10-slic-code', {
  kind: 'library',
  title: '调用标准库生成 K-means 颜色分割与 SLIC 超像素网格',
  matlab: {
    filename: 'kmeans_and_slic_demo.m',
    env: '需要 Image Processing Toolbox（提供 imsegkmeans、superpixels 与 boundarymask）。',
    key: H`L_km = imsegkmeans(I, 5);                    % 颜色空间 K-means 聚类分割 (K=5)
[L_slic, N] = superpixels(I, 200, 'Compactness', 15); % 生成约 200 个 SLIC 超像素
BW = boundarymask(L_slic);
imshow(imoverlay(I, BW, 'yellow'));`,
    full: H`clear; close all;
I = imread('peppers.png');

% 1. 颜色空间 K-means 分割 (K = 5)
L_km = imsegkmeans(I, 5);
rgb_km = label2rgb(L_km, 'jet', 'k', 'shuffle');

% 2. 五维局部聚类 SLIC 超像素 (K ≈ 200)
[L_slic, N] = superpixels(I, 200, 'Compactness', 15);
BW = boundarymask(L_slic);
J = zeros(size(I), 'like', I);
idx = label2idx(L_slic);
for k = 1:N
    for c = 1:3
        ch = I(:,:,c); out = J(:,:,c);
        out(idx{k}) = mean(ch(idx{k}));
        J(:,:,c) = out;
    end
end

subplot(1, 3, 1); imshow(rgb_km);                   title('颜色 K-means (K=5)');
subplot(1, 3, 2); imshow(imoverlay(I, BW, 'yellow')); title('SLIC 超像素网格边界');
subplot(1, 3, 3); imshow(J);                        title('SLIC 超像素均值着色');`
  },
  python: {
    filename: 'kmeans_and_slic_demo.py',
    env: '依赖 numpy, pillow, scipy, scikit-image, matplotlib：pip install numpy pillow scipy scikit-image matplotlib',
    key: H`from scipy.cluster.vq import kmeans2
from skimage.segmentation import slic, mark_boundaries
centers, km_lbl = kmeans2(img.reshape(-1, 3), 5, minit='++')         # 颜色 K-means (K=5)
slic_lbl = slic(img, n_segments=200, compactness=15.0, start_label=1) # 五维 SLIC 超像素`,
    full: H`import numpy as np
from scipy.cluster.vq import kmeans2
from skimage import data
from skimage.segmentation import slic, mark_boundaries
from skimage.color import label2rgb
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = data.coffee().astype(float) / 255.0
H_im, W_im, _ = img.shape

# 1. 三维颜色空间 K-means (K = 5)
centers, km_lbl = kmeans2(img.reshape(-1, 3), 5, minit='++', seed=0)
km_img = centers[km_lbl].reshape(H_im, W_im, 3)

# 2. 五维局部聚类 SLIC 超像素
slic_lbl = slic(img, n_segments=200, compactness=15.0, start_label=1)
mesh = mark_boundaries(img, slic_lbl, color=(1, 0.95, 0.3))
mean_img = label2rgb(slic_lbl, img, kind='avg')

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(km_img);   axes[0].set_title('颜色空间 K-means (K=5)')
axes[1].imshow(mesh);     axes[1].set_title('SLIC 超像素网格边界')
axes[2].imshow(mean_img); axes[2].set_title('SLIC 超像素区域均值')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}

<h2 data-block-id="b-ch10-8-ms-h2">3. 无需预设类别数 $K$ 的密度峰值聚类：MeanShift（均值漂移）分割</h2>
<p data-block-id="b-ch10-8-ms-p1">尽管 SLIC 解决了空间紧致性和速度问题，但 K-means 家族始终留着两个先天假设：<strong>必须由人工预先指定聚成几类（$K$ 值）</strong>，而且倾向于把特征空间切成球形或等尺寸团块——面对一张陌生的自然场景照片，我们事先怎么知道画面里究竟有 $3$ 种物体还是 $9$ 种物体呢？</p>
<p data-block-id="b-ch10-8-ms-p2">Fukunaga 与 Hostetler（1975）提出、Comaniciu 与 Meer（2002）成功引入图像分割的 <strong>MeanShift（均值漂移）算法</strong>，用一种极其符合直觉的<strong>“无参数核密度爬山（Mode-Seeking）”</strong>机制彻底摆脱了对预设 $K$ 的依赖。不妨想象自己蒙着眼睛站在特征空间的山坡上想找山顶（样本分布最密集的峰值中心）：</p>
<ol data-block-id="b-ch10-8-ms-steps">
  <li><strong>画邻域球算重心</strong>：以当前特征点 $\mathbf{z}$ 为中心，画一个带宽半径为 $h$ 的超球窗口（图像分割中常对空间坐标 $(x,y)$ 设空间带宽 $h_s$、对颜色 $(L^*,a^*,b^*)$ 设颜色带宽 $h_r$），算出窗口内所有样本点的<strong>加权平均质心 $\mathbf{m}(\mathbf{z})$</strong>；</li>
  <li><strong>顺着均值漂移向量爬坡</strong>：窗口内哪一侧的样本点更稠密，平均质心 $\mathbf{m}(\mathbf{z})$ 就自然偏向哪一侧！从当前位置指向平均质心的位移向量 $\Delta\mathbf{z} = \mathbf{m}(\mathbf{z}) - \mathbf{z}$ 称为<strong>均值漂移向量（Mean Shift Vector）</strong>——数学上可以证明，它严格指向局部核密度估计（KDE）的<strong>梯度上升方向</strong>：
  ${formula('b-ch10-8-ms-eq',H`\mathbf{m}(\mathbf{z}) = \frac{\sum_{i \in \mathcal{N}_h(\mathbf{z})} K\!\left(\frac{\|\mathbf{z}_i - \mathbf{z}\|^2}{h^2}\right)\mathbf{z}_i}{\sum_{i \in \mathcal{N}_h(\mathbf{z})} K\!\left(\frac{\|\mathbf{z}_i - \mathbf{z}\|^2}{h^2}\right)},\qquad \Delta\mathbf{z} = \mathbf{m}(\mathbf{z}) - \mathbf{z}`)}</li>
  <li><strong>汇入同一峰顶即归为一类</strong>：令当前点跳到新重心 $\mathbf{z} \leftarrow \mathbf{m}(\mathbf{z})$，反复迭代直至步长 $\|\Delta\mathbf{z}\| \lt \varepsilon$ 登顶局部密度最高峰（见下图 a）。对图像中所有像素分别在 $(L^*, a^*, b^*, x, y)$ 五维空间执行这一爬山过程，<strong>凡是最终爬到同一个密度峰顶（或距离极近的峰顶）的像素，就自动归并成同一个分割区域</strong>！</li>
</ol>
${cf('b-ch10-8-ms-fig','ch10-8-meanshift-seg','MeanShift 均值漂移无参数密度峰值聚类分割：(a) 二维特征空间中各样本点沿局部窗口质心向量迭代爬上各自的密度峰顶（自动涌现 3 个自然簇，无需预设 K）；(b)(c) 在真实咖啡杯照片的 (L*, a*, b*, x, y) 联合空间执行均值漂移聚类分割的结果')}
<p data-block-id="b-ch10-8-ms-summary">对比上图 (c) 与前面的 K-means / SLIC 可以一目了然地看出三者的定位差异：<strong>MeanShift 不需要预设类别数 $K$</strong>（仅由物理意义明确的平滑尺度带宽 $(h_s, h_r)$ 控制分割粗细），能贴合任意不规则形状的大片背景桌面与高光瓷杯，但由于每个像素都要独立迭代寻找密度峰顶，在大图上计算开销高于 $O(N)$ 的 SLIC。此外，“向局部加权质心迭代漂移爬山”这一核心机制，还将在第 <a href="#meanshift-tracking">11-4.2 节</a>大显身手——用于连续视频帧中的快速目标匹配与跟踪！</p>
${codeExample('b-ch10-8-ms-code', {
  kind: 'library',
  title: '在五维（颜色 + 空间坐标）特征空间执行 MeanShift 聚类图像分割',
  matlab: {
    filename: 'meanshift_seg_demo.m',
    env: '纯基础 MATLAB + Image Processing Toolbox 即可直接运行（演示五维特征空间 MeanShift 峰值爬山聚类）。',
    key: H`% 将彩色图像缩放并转为 [L*/hr, a*/hr, b*/hr, x/hs, y/hs] 归一化五维特征 Z (N×5)
% 对每个点迭代更新窗口均值 m = mean(Z(dist2 < 1, :), 1) 直至收敛，再合并相近峰顶
inWin = sum((Z - z).^2, 2) <= 1.0;           % 带宽归一化后的单位超球邻域
z_new = mean(Z(inWin, :), 1);                % 均值漂移一步更新至窗口质心`,
    full: H`clear; close all;
I = imresize(imread('peppers.png'), [90, 120]);
lab = rgb2lab(I);
[H_im, W_im, ~] = size(I);
[X, Y] = meshgrid(1:W_im, 1:H_im);

hs = 18; hr = 14;                            % 空间带宽 hs 与 CIELAB 颜色带宽 hr
Z = [reshape(lab(:,:,1)/hr, [], 1), reshape(lab(:,:,2)/hr, [], 1), ...
     reshape(lab(:,:,3)/hr, [], 1), X(:)/hs, Y(:)/hs];

N = size(Z, 1);
modes = Z;
for i = 1:N
    z = Z(i, :);
    for it = 1:15
        d2 = sum((Z - z).^2, 2);
        zn = mean(Z(d2 <= 1.0, :), 1);
        if norm(zn - z) < 1e-2, z = zn; break; end
        z = zn;
    end
    modes(i, :) = z;
end

% 合并距离小于 0.5 的收敛峰顶并赋予簇均值颜色
labels = zeros(N, 1); centers = [];
for i = 1:N
    if isempty(centers)
        centers = modes(i, :); labels(i) = 1;
    else
        [dmin, idx] = min(vecnorm(centers - modes(i, :), 2, 2));
        if dmin < 0.5, labels(i) = idx;
        else, centers(end+1, :) = modes(i, :); labels(i) = size(centers, 1); end %#ok<SAGROW>
    end
end
seg = zeros(size(I), 'like', I);
for k = 1:size(centers, 1)
    m = (labels == k);
    for c = 1:3
        ch = I(:,:,c); out = seg(:,:,c); out(m) = mean(ch(m)); seg(:,:,c) = out;
    end
end
subplot(1, 2, 1); imshow(I);   title('输入彩色原图');
subplot(1, 2, 2); imshow(seg); title(sprintf('MeanShift 分割 (自动聚为 %d 区)', size(centers, 1)));`
  },
  python: {
    filename: 'meanshift_seg_demo.py',
    env: '依赖 numpy, scikit-image, scikit-learn, matplotlib（OpenCV 亦提供 cv2.pyrMeanShiftFiltering）：pip install numpy scikit-image scikit-learn matplotlib',
    key: H`from sklearn.cluster import MeanShift
# 拼接归一化五维特征 [L*/hr, a*/hr, b*/hr, x/hs, y/hs]，以单位带宽执行 MeanShift 密度峰值聚类
Z = np.column_stack([lab.reshape(-1, 3) / hr, xx.ravel() / hs, yy.ravel() / hs])
labels = MeanShift(bandwidth=1.0, bin_seeding=True).fit_predict(Z)`,
    full: H`import numpy as np
from skimage import data, color, transform
from skimage.segmentation import mark_boundaries
from skimage.color import label2rgb
from sklearn.cluster import MeanShift
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = transform.resize(data.coffee(), (120, 160), anti_aliasing=True)
lab = color.rgb2lab(img)
H_im, W_im, _ = img.shape
yy, xx = np.mgrid[0:H_im, 0:W_im]

hs, hr = 22.0, 15.0  # 空间带宽 hs 与颜色带宽 hr
Z = np.column_stack([lab.reshape(-1, 3) / hr, xx.ravel() / hs, yy.ravel() / hs])

ms = MeanShift(bandwidth=1.0, bin_seeding=True)
labels = ms.fit_predict(Z).reshape(H_im, W_im)
seg_mean = label2rgb(labels, img, kind='avg')
seg_vis = mark_boundaries(seg_mean, labels, color=(0.15, 0.15, 0.15))

fig, axes = plt.subplots(1, 2, figsize=(8.8, 3.6))
axes[0].imshow(img);     axes[0].set_title('输入彩色原图'); axes[0].axis('off')
axes[1].imshow(seg_vis); axes[1].set_title(f'MeanShift 自动聚为 {labels.max()+1} 个区域'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch10-8-review')}
${quiz('ch10-8-cluster-quiz','对比 K-means、SLIC 超像素与 MeanShift 三种基于聚类的图像分割方法，下列说法正确的是：',['SLIC 超像素在每一轮迭代中都需要计算每个像素与全部 K 个种子中心的距离，时间复杂度为 O(KN)','MeanShift 属于无参数核密度峰值爬山聚类，只需设定空间/颜色核带宽 h，无需像 K-means 那样预先指定聚类类别数 K','纯颜色空间的全局 K-means 能够自动保证每个聚类簇在二维图像平面上都是单一连通区域'],1,'SLIC 将每个种子的搜索范围限制在 2S×2S 局部窗口内，使复杂度降为 O(N)；纯颜色 K-means 忽略了 (x,y) 空间坐标，容易产生散落孤岛；MeanShift 沿着局部样本加权质心向量爬上密度峰顶，由数据密度自然涌现簇数而无需预设 K。')}
`));

cp('10-2','5','graph-segmentation','基于图（Graph）的分割 *','像素带权 s-t 图构造 · 区域项与边界平滑项能量 · 最大流—最小割定理 · 交互 Graph Cut 与单框 GrabCut',reading(H`
<p data-block-id="b-ch10-9-hook">回顾前面的区域生长和局部边缘检测，它们都有一个共同局限：每一步只看局部邻居，缺乏“纵观全局”的统筹能力——阈值或容差稍紧就漏掉前景暗部，稍松又会从一处弱边界缺口成片泄漏到背景里。试想，在 Office 文档或修图软件里点击“删除背景”，用户往往只需涂几笔前景/背景提示线、甚至只在目标外围随手拉一个矩形框，算法就能顺着毛发和复杂轮廓一次性抠出干净闭合的前景！支撑这一惊艳体验的经典理论，正是把图像分割转化为<strong>图论全局能量最小化问题</strong>的 <strong>Graph Cut（图割，Boykov &amp; Jolly，2001）与 GrabCut（Rother 等，2004）</strong>。</p>

<h2 data-block-id="b-ch10-9-graph-h2">1. 把图像构造成带权 $s$-$t$ 图：顶点、两类边与分割能量</h2>
<p data-block-id="b-ch10-9-graph-p1">什么是理想的二值前景/背景分割（给每个像素 $p \in \mathcal{P}$ 指派标签 $L_p \in \{\text{fg}, \text{bg}\}$）？直觉上它应当同时满足两条要求：① <strong>区域颜色要对路（数据项）</strong>——分给前景的像素颜色要像前景模型，分给背景的像素要像背景模型；② <strong>边界要顺滑且贴紧强边缘（平滑项）</strong>——相邻两个像素如果颜色差不多，最好分进同一类（避免满屏胡椒盐碎块），只有在颜色剧烈跳变的真实物体边缘处才鼓励切开！把这两条要求加权相加，就得到全局分割能量函数：</p>
${formula('b-ch10-9-energy-eq',H`E(L) = \underbrace{\sum_{p \in \mathcal{P}} R_p(L_p)}_{\text{区域数据项 } R(L)} \;+\; \lambda \underbrace{\sum_{\{p,q\} \in \mathcal{N}} B_{p,q}\cdot \mathbb{I}[L_p \neq L_q]}_{\text{边界平滑惩罚项 } B(L)}`)}
<p data-block-id="b-ch10-9-graph-p2">式中 $\mathbb{I}[L_p \neq L_q]$ 在相邻像素 $p, q$ 被分进不同类别时取 $1$（产生割裂惩罚 $B_{p,q}$），分进同一类时取 $0$；系数 $\lambda \ge 0$ 控制边界平滑项的比重。绝妙的是，Boykov 与 Jolly 证明了只需把整幅图像构造成一张<strong>带权无向（或双向有向）网络图 $G = (V, E)$</strong>，上式就能与图上的“割（Cut）”一一对应：</p>
<ul data-block-id="b-ch10-9-links-list">
  <li><strong>顶点集合 $V = \mathcal{P} \cup \{S, T\}$</strong>：除了把每个像素当作一个普通节点外，额外设立两个超级终端节点——<strong>前景源点 $S$（Source）</strong>与<strong>背景汇点 $T$（Sink）</strong>。</li>
  <li><strong>终端边（T-links，连接每个像素 $p$ 与 $S$、$T$，编码区域项 $R_p$）</strong>：每个像素都有两条终端边 $(S, p)$ 和 $(p, T)$。注意这里极易弄反但一想就通的物理直觉：<strong>边越粗代表“越难被剪断”</strong>！如果某个像素被用户涂成了确定的前景种子（或颜色极像前景），我们就把连向源点 $S$ 的边 $(S, p)$ 设得极粗（硬种子直接赋无穷大 $\infty$），而把连向汇点 $T$ 的边 $(p, T)$ 设得极细（甚至为 $0$）——这样一来，剪刀自然会咔嚓剪断细边 $(p, T)$，让像素 $p$ 稳稳留在前景源点 $S$ 这一侧！写成负对数似然惩罚 $R_p(L_p) = -\ln P(I_p \mid \theta_{L_p})$ 时，恰好令 $w(S, p) = R_p(\text{bg})$、$w(p, T) = R_p(\text{fg})$。</li>
  <li><strong>邻域边（N-links，连接 4-邻域或 8-邻域相邻像素 $p, q$，编码边界项 $\lambda B_{p,q}$）</strong>：相邻像素之间的亲和度边权随它们颜色差 $\|I_p - I_q\|_2$ 的增大呈指数衰减：
  ${formula('b-ch10-9-nlink-eq',H`B_{p,q} = \frac{1}{\|p - q\|_2}\exp\!\left(-\frac{\|I_p - I_q\|_2^2}{2\sigma^2}\right)`)}
  在颜色均匀的物体内部，$\|I_p - I_q\| \approx 0$，N-links <strong>又粗又结实</strong>（极难割断，自动消灭内部碎洞）；而在前景与背景交界的高反差边缘处，$\|I_p - I_q\|$ 很大，N-links 骤降得<strong>细如游丝</strong>，天然成为最省力的下刀位置！</li>
</ul>

<h2 data-block-id="b-ch10-9-maxflow-h2">2. 最大流—最小割定理与 Ford–Fulkerson 增广路径求解</h2>
<p data-block-id="b-ch10-9-maxflow-p1">在这张图上，用一把剪刀剪断一部分边，使前景源点 $S$ 与背景汇点 $T$ 彻底不再连通，把所有顶点一分为二成 $(V_S, V_T)$ 两半（连着 $S$ 的像素即判为前景，连着 $T$ 的像素即判为背景），这套被剪断的边集就称为一个 <strong>$s$-$t$ 割（$s$-$t$ Cut）</strong>。核对一下刚才的边权设置就会惊喜地发现：<strong>任何一个合法 $s$-$t$ 割所剪断的边权总和（割的容量），在数值上分毫不差地严格等于式 $E(L)$ 的分割总能量！</strong>因此，寻找全局最优分割等价于求解图的<strong>最小割（Minimum Cut）</strong>。</p>
<p data-block-id="b-ch10-9-maxflow-p2">一幅 $N$ 像素图像的二值标签组合有 $2^N$ 种天文数字，为什么最小割却能在多项式时间内算出<strong>精确全局最优解</strong>？这要归功于 Ford 与 Fulkerson（1956）的<strong>最大流—最小割定理（Max-Flow / Min-Cut Theorem）</strong>：把整张图想象成自来水管道网，源点 $S$ 是高压水厂，汇点 $T$ 是排水总口，每条边的权重就是水管的<strong>最大允许流量（容量 $c$）</strong>；<strong>从 $S$ 能输送到 $T$ 的最大总水流量，严格等于卡住水流的那些“100% 满载瓶颈水管”的容量总和（即全局最小割容量）</strong>（见下图 a 的 4 节点水网：最大总流量 $2 + 2 = 4$，满载瓶颈边恰好给出容量为 $4$ 的最小割）！</p>
${cf('b-ch10-9-maxflow-fig','ch10-9-maxflow-grabcut','最大流—最小割求解与 GrabCut 迭代闭环：(a) 带权 s-t 管网推送最大流（总流量 4），满载饱和瓶颈边直接定位全局最小割；(b) GrabCut 从单矩形框出发交替更新 GMM 颜色模型与 s-t 最小割')}
<p data-block-id="b-ch10-9-ff-intro">具体怎样在管网中一步步把流量推到真正的最大值？经典的 <strong>Ford–Fulkerson 算法</strong>（采用广度优先最短路选路时即 Edmonds–Karp 算法）维护一张<strong>残差网络（Residual Network）</strong>，反复执行以下三步：</p>
<ol data-block-id="b-ch10-9-ff-steps">
  <li><strong>初始化残差网络</strong>：令所有管道初始流量 $f = 0$，每条正向边 $(u \to v)$ 的剩余可用容量（残差）等于原始容量 $r_f(u,v) = c(u,v)$；</li>
  <li><strong>寻找增广路径并按瓶颈灌流</strong>：在当前残差网络中寻找一条从源点 $s$ 到汇点 $t$ 且沿途残差均大于 $0$ 的<strong>增广路径（Augmenting Path）</strong>，取路径上最小的剩余容量作为瓶颈增量 $\Delta = \min_{(u,v)\in P} r_f(u,v)$，将整条路径的流量统一增加 $\Delta$；</li>
  <li><strong>更新正向残差并登记“反向退流边”</strong>：将路径上每条正向边的残差扣减 $\Delta$；<strong>与此同时，必须在相反方向 $(v \dashrightarrow u)$ 上增加 $\Delta$ 的反向残差容量！</strong>重复步骤 2–3 直至残差网络中再也找不到从 $s$ 通往 $t$ 的路径为止——此时从 $s$ 出发沿残差大于 $0$ 的边仍能到达的顶点集记为 $V_S$，其余不可达顶点记为 $V_T$，横跨 $(V_S, V_T)$ 的满载原图边即为<strong>全局最小割</strong>。</li>
</ol>
<p data-block-id="b-ch10-9-ff-why-rev">初学者最容易疑惑：<strong>水管明明是单向往汇点流的，为什么要多此一举登记“反向边”？</strong>试想：如果做完前两步后，某条早期随便挑的路径占满了下游咽喉管道，而不考虑反向边的<strong>朴素贪心基线</strong>只懂“扣减正向残差、满载就删边”，后续水流走到半路就会撞进死胡同提前卡死在次优流量！<strong>反向边 $(v \dashrightarrow u)$ 的物理本质是一剂“退流改道后悔药”</strong>——允许后续新路径从 $v$ 倒推回 $u$ 抵消一部分早期流向，把腾出来的咽喉容量让给新分支，而把原本来自 $u$ 的水量改道送往另一条未满支路。点击下方分步对比实验的<strong>“下一步”</strong>（特别留意<strong>步骤 3</strong>），亲眼见证标准 Ford–Fulkerson 如何借助橙色虚线反向边突破无反向边基线的死胡同、精准锁定容量为 $5$ 的全局最小割：</p>
${lab('ford-fulkerson-lab','Ford–Fulkerson 增广路径分步推演：标准反向残差网络 vs. 无反向边朴素基线','从初始管网（步骤 0）开始逐次点击“下一步”，同步对比左图标准 Ford–Fulkerson（保留橙色虚线反向残差边）与右图不考虑反向边的朴素基线在相同前两步选路后的分水岭表现。')}
<p data-block-id="b-ch10-9-lab-lead">看懂了 6 节点管网的最大流—最小割求解过程后，再把它直接放到真实图像上！下方实验将猫咪彩色照片离散化为可看清每根边粗细的 $16 \times 16$ 像素图网格，在浏览器内实时运行上述增广路径最大流/最小割求解器。试着切换“涂抹前景 (S)”与“涂抹背景 (T)”画笔在猫身和背景上点几笔，再把边界平滑权重 $\lambda$ 从 <code>0</code>（退化为纯逐像素颜色分类，出现零散误分块）拉大到 <code>1.2 ~ 2.5</code>，同步对照四幅视图理解 N-links、T-links 与黄色全局最小割线是如何协同工作的：</p>
${lab('graphcut-grid-lab','交互式 s-t 网格图割（Graph Cut）与实时最大流/最小割求解','在 16×16 猫咪网格上涂抹绿色前景种子或红色背景种子并拖动平滑权重 λ，实时运行最大流/最小割算法，同屏查看 (1) 交互种子、(2) N-links 邻域亲和度网、(3) T-links 源汇倾向与 (4) 全局最小割闭合轮廓。')}

<h2 data-block-id="b-ch10-9-grabcut-h2">3. 从双色涂鸦到只画一个框：GrabCut 迭代图割</h2>
<p data-block-id="b-ch10-grabcut-p1">基础 Graph Cut 需要用户分别在前景和背景上涂画种子笔触，并用简单的灰度直方图建模区域颜色。2004 年，Rother、Kolmogorov 与 Blake 提出 <strong>GrabCut</strong>，从三个方面大幅升级了彩色自然图像交互抠图的实用性（如上图 b 与下图所示）：</p>
<ol data-block-id="b-ch10-9-grabcut-steps">
  <li><strong>交互极简化——只需随手框一个矩形</strong>：用户只需在目标外围拉一个矩形框！框外所有像素直接锁定为确定背景（硬约束连向 $T$），框内像素暂定为“可能前景”初始化模型，免去了繁琐的双色涂鸦。</li>
  <li><strong>用 RGB 高斯混合模型（GMM）替代灰度直方图</strong>：自然照片里的前景（如色彩斑斓的热带鱼）和背景（水草、砂砾、阴影）各自包含多种颜色团块。GrabCut 为前景和背景各建立一个含 $K=5$ 个分量的三维 RGB <strong>高斯混合模型（Gaussian Mixture Model）</strong>，精准刻画复杂多色外观以计算 T-links 负对数似然代价。</li>
  <li><strong>“GMM 参数估计 $\leftrightarrow$ 图割求解”交替迭代收敛</strong>：像 EM 算法一样循环两步——① 按当前前景/背景标签重新拟合前景与背景的 GMM 参数；② 用更新后的 GMM 刷新框内所有像素的 T-links 边权（N-links 只依赖原图相邻色差，全程只需算一次），调用一次最大流/最小割更新前景划分。通常仅需迭代 $3 \sim 5$ 轮，分割能量便迅速收敛，割线顺着高反差鱼尾边缘利落闭合！若局部细节仍有粘连，用户只需补点一两笔前景/背景细化笔触即可瞬间修正。</li>
</ol>
${cf('b-ch10-grabcut-fig','ch10-graphcut-demo','s-t 网络图割（Graph Cut）能量建模示意与 GrabCut 单矩形框交互前景自动提取效果')}
${codeExample('b-ch10-9-graphcut-code', {
  kind: 'library',
  title: '基于矩形框初始化的 GrabCut 前景抠图实现',
  matlab: {
    filename: 'grabcut_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（R2018b+ 内置 grabcut 与 lazysnapping 图割函数）。',
    key: H`roi = false(size(I, 1), size(I, 2));
roi(y0:y1, x0:x1) = true;                    % 用户单矩形框内设为候选前景区 (框外自动作确定背景)
L = superpixels(I, 500);                     % 先提 SLIC 超像素构建区域图节点以大幅加速图割
BW = grabcut(I, L, roi);                     % 迭代 GMM + 最大流/最小割输出前景掩膜`,
    full: H`clear; close all;
I = imread('peppers.png');
[H_im, W_im, ~] = size(I);

% 1. 设定包含中心彩椒的矩形框 ROI（框外像素自动作为确定背景训练背景 GMM）
roi = false(H_im, W_im);
roi(round(0.15*H_im):round(0.88*H_im), round(0.18*W_im):round(0.82*W_im)) = true;

% 2. 结合 10-2.4 节的 SLIC 超像素作为图节点执行 GrabCut 迭代图割
L = superpixels(I, 500);
BW = grabcut(I, L, roi);

masked = I;
masked(repmat(~BW, [1 1 3])) = 0;

subplot(1, 3, 1); imshow(I); hold on;
rectangle('Position', [0.18*W_im, 0.15*H_im, 0.64*W_im, 0.73*H_im], 'EdgeColor', 'y', 'LineWidth', 2);
title('输入图像与单矩形框 ROI');
subplot(1, 3, 2); imshow(BW);     title('GrabCut 最小割二值掩膜');
subplot(1, 3, 3); imshow(masked); title('提取出的前景目标');`
  },
  python: {
    filename: 'grabcut_demo.py',
    env: '依赖 numpy, opencv-python, scikit-image, matplotlib：pip install numpy opencv-python scikit-image matplotlib',
    key: H`import cv2
mask = np.zeros(img_bgr.shape[:2], np.uint8)
bgdModel, fgdModel = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
# 仅传入单个外围矩形框 rect=(x, y, w, h)，迭代 5 轮 GMM + s-t 最小割
cv2.grabCut(img_bgr, mask, rect, bgdModel, fgdModel, iterCount=5, mode=cv2.GC_INIT_WITH_RECT)
fg_mask = (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)`,
    full: H`import numpy as np
import cv2
from skimage import data
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img_rgb = data.coffee()
img_bgr = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2BGR)
H_im, W_im = img_rgb.shape[:2]

# 仅指定包围咖啡杯的矩形框 (x, y, w, h)
rect = (int(0.18 * W_im), int(0.12 * H_im), int(0.64 * W_im), int(0.80 * H_im))
mask = np.zeros((H_im, W_im), np.uint8)
bgd_gmm = np.zeros((1, 65), np.float64)
fgd_gmm = np.zeros((1, 65), np.float64)

cv2.grabCut(img_bgr, mask, rect, bgd_gmm, fgd_gmm, iterCount=5, mode=cv2.GC_INIT_WITH_RECT)
fg_mask = (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)
cutout = img_rgb * fg_mask[:, :, None]

fig, axes = plt.subplots(1, 3, figsize=(11.2, 3.6))
axes[0].imshow(img_rgb)
axes[0].add_patch(Rectangle((rect[0], rect[1]), rect[2], rect[3], fill=False, ec='yellow', lw=2))
axes[0].set_title('单矩形框初始化'); axes[0].axis('off')
axes[1].imshow(fg_mask, cmap='gray'); axes[1].set_title('GrabCut 5 轮迭代前景掩膜'); axes[1].axis('off')
axes[2].imshow(cutout);               axes[2].set_title('自动抠出的咖啡杯前景'); axes[2].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch10-9-review')}
${quiz('ch10-9-graphcut-quiz','在基于 s-t 网络图的 Graph Cut 图像分割模型中，连接相邻两个像素节点 p 与 q 的邻域边（N-links）应当怎样设置边权，才能让最小割自动沿着真实物体轮廓切开？',['相邻两像素的颜色越相近，N-link 边权越大（难被割断）；颜色反差越剧烈的边缘处，N-link 边权越小（易被割断）','相邻两像素的颜色反差越剧烈，N-link 边权越大；平坦区域内部 N-link 边权设为 0','所有相邻像素的 N-link 边权一律设为相同常数，完全依靠终端边 T-links 决定边界形状'],0,'最小割追求“被切断边的权重总和最小”：平坦区域内部相邻像素色差极小，赋予粗大的 N-link 边权可防止在物体内部胡乱下刀产生碎块；而在前景与背景交界的高梯度边缘处，N-link 边权按指数衰减至极小值，最小割便会顺着这条代价最低的薄弱带精准切开。')}
`));
