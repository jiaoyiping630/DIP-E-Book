/* 第 11-3 章：图像全局特征 */
'use strict';

cp('11-3','1','glcm-gabor','颜色与纹理统计：颜色聚合向量、灰度共生矩阵与 Gabor','颜色矩与颜色聚合向量（CCV） · 像素对共现统计 GLCM · 二维 Gabor 滤波器组',reading(H`
<p data-block-id="b-ch11-3-glcm-hook">当我们要做以图搜图、材质识别或场景分类时，第 11-2 章的局部关键点每张图检出个数各不相同，无法直接拼成一条固定长度的向量送入常规分类器；此时就需要将整幅图像浓缩为定长向量的<strong>全局特征（Global Features）</strong>。最直观的全局特征莫过于色彩与纹理统计，但其中暗藏着一个初学者极易忽略的盲区——<strong>普通直方图完全丢掉了像素的空间排布信息</strong>。本节从最轻量的全局颜色矩起步，逐步引入注入空间连通度与邻接共现信息的<strong>颜色聚合向量（CCV）</strong>、<strong>灰度共生矩阵（GLCM）</strong>以及多尺度多方向 <strong>Gabor 滤波器组</strong>。</p>

<h2 data-block-id="b-ch11-3-color-h2">1. 全局颜色统计特征：颜色矩与颜色聚合向量（CCV）</h2>
<p data-block-id="b-ch11-3-cm-p1">如果需要用最少的数字概括一幅彩色图像的整体色调风格，甚至不必存储上百维的颜色直方图——Stricker 与 Orengo（1995）指出，在 RGB、HSV 或 CIELAB 空间的每个颜色通道 $c$ 上直接计算<strong>一阶矩（均值 $\mu_c$）、二阶中心矩开方（标准差 $\sigma_c$）与三阶中心矩开三次方（偏度 $s_c$）</strong>，就能高度浓缩全局颜色分布的主要形态：</p>
${formula('b-ch11-3-cm-eq',H`\mu_c = \frac{1}{N}\sum_{i=1}^{N} I_{c,i},\qquad \sigma_c = \left[\frac{1}{N}\sum_{i=1}^{N}(I_{c,i}-\mu_c)^2\right]^{1/2},\qquad s_c = \left[\frac{1}{N}\sum_{i=1}^{N}(I_{c,i}-\mu_c)^3\right]^{1/3}`)}
<p data-block-id="b-ch11-3-ccv-p1">三个通道合计仅需 $3 \times 3 = 9$ 个浮点数（均值刻画整体明暗与主色调，标准差刻画色彩反差跨度，偏度刻画分布是不对称地偏向亮部还是暗部）。无论是颜色矩还是普通颜色直方图，都天然具备<strong>平移、旋转与近似尺度不变性</strong>，但代价是彻底无视空间结构：观察下方图 (a) 中的一整块蓝色背包与图 (b) 中等像素数的满屏细碎蓝点，两幅图的普通颜色直方图<strong>分毫不差</strong>！</p>
${cf('b-ch11-3-ccv-fig','ch11-3-ccv-comparison','普通颜色直方图的空间盲区与颜色聚合向量（CCV）对比：(a) 连片大色块图像；(b) 颜色总像素数完全相同的零散碎块图像；(c) 普通直方图无法区分二者，而 CCV 按连通分量面积阈值 τ 拆分为聚合像素 α_j 与非聚合像素 β_j 后一目了然')}
<p data-block-id="b-ch11-3-ccv-p2">为弥补这一缺陷，Pass 等人（1996）提出<strong>颜色聚合向量（Color Coherence Vector, CCV）</strong>：先对图像做适度平滑并将色彩量化为 $J$ 种离散颜色桶；对第 $j$ 种颜色，利用第 9.4 节的连通分量标记找出该颜色的所有连通区域，设定面积门限 $\tau$（常取全图总像素数的 $1\%$ 左右）——凡所属连通块面积 $\ge \tau$ 的像素计入<strong>聚合像素数 $\alpha_j$（Coherent，成片大色块）</strong>，面积 $< \tau$ 的计入<strong>非聚合像素数 $\beta_j$（Incoherent，零星散点）</strong>。于是原来单一的直方图柱高 $h_j = \alpha_j + \beta_j$ 被拆解为二元对：
$$\mathrm{CCV} = \bigl\langle (\alpha_1, \beta_1),\; (\alpha_2, \beta_2),\; \dots,\; (\alpha_J, \beta_J) \bigr\rangle$$
如上图 (c) 所示，图 A 的蓝色全部落在 $\alpha_{\text{蓝}}=480, \beta_{\text{蓝}}=0$，图 B 则全部落在 $\alpha_{\text{蓝}}=0, \beta_{\text{蓝}}=480$，既保留了直方图简洁稳健的统计形式，又巧妙编码了同色区域的空间连片度。</p>

<h2 data-block-id="b-ch11-3-glcm-h2">2. 灰度共生矩阵（GLCM）：统计“迈出一步碰到谁”</h2>
<p data-block-id="b-ch11-3-glcm-lead2">CCV 只统计“同一种颜色自己连不连成片”；如果进一步考察<strong>不同灰度的像素在精细纹理中“谁挨着谁”</strong>（例如细密黑白棋盘纹与左右对半黑白块），Haralick 在 1973 年提出了最经典的二阶空间统计工具——<strong>灰度共生矩阵（Gray-Level Co-occurrence Matrix, GLCM）</strong>。</p>
<p data-block-id="b-ch11-3-glcm-def">设定一个固定的空间位移步长 $(\Delta x, \Delta y)$（例如水平向右一步 $\Delta x = 1, \Delta y = 0$，即检查每一对左右紧挨的像素）。<strong>灰度共生矩阵的第 $(i, j)$ 个元素 $C(i, j)$，就定义为整幅图像中“起点像素灰度等于 $i$，且迈出 $(\Delta x, \Delta y)$ 后落点像素灰度恰好等于 $j$”的像素对总次数</strong>；再除以总有效配对数 $N_{\mathrm{pairs}}$，即得联合概率矩阵 $P(i, j) = C(i, j) / N_{\mathrm{pairs}}$。</p>
<p data-block-id="b-ch11-3-glcm-ex">拿一个只有 $L = 4$ 个灰度级（<code>0, 1, 2, 3</code>）的 $4\times 4$ 小图像手算一遍水平向右一步 $(\Delta x=1, \Delta y=0)$ 的 GLCM，规则瞬间一清二楚：</p>
${formula('b-ch11-3-glcm-mini',H`I = \begin{bmatrix} 0 & 0 & 1 & 1 \\ 0 & 0 & 1 & 1 \\ 0 & 2 & 2 & 2 \\ 2 & 2 & 3 & 3 \end{bmatrix} \;\xrightarrow{(\Delta x=1,\,\Delta y=0)}\; C_{(1,0)} = \begin{array}{c|cccc} i\backslash j & 0 & 1 & 2 & 3 \\ \hline 0 & \mathbf{2} & \mathbf{2} & \mathbf{1} & 0 \\ 1 & 0 & \mathbf{2} & 0 & 0 \\ 2 & 0 & 0 & \mathbf{3} & \mathbf{1} \\ 3 & 0 & 0 & 0 & \mathbf{1} \end{array}`)}
<p data-block-id="b-ch11-3-glcm-tricks">手算与工程实现时有两条极其实用的经验法则：</p>
<ul>
  <li data-block-id="b-ch11-3-glcm-trick1"><strong>总配对数一秒验算技巧</strong>：在 $M$ 行 $N$ 列的图像中，水平向右一步 $(\Delta x = 1, \Delta y = 0)$ 时每行恰好凑出 $N-1$ 对相邻像素，全图所有格子里的频数加起来必定严格等于 <strong>$M(N - 1)$</strong>（上例 $4 \times (4 - 1) = 12$，核对矩阵元素之和 $2+2+1+2+3+1+1 = 12$，一个不漏！同理，一般位移 $(\Delta x, \Delta y)$ 的总配对数必为 $(M - |\Delta y|)(N - |\Delta x|)$）。若希望消除正反方向差异，可将 $(\Delta x, \Delta y)$ 与 $(-\Delta x, -\Delta y)$ 计数相加，即得对称共生矩阵 $C + C^T$。</li>
  <li data-block-id="b-ch11-3-glcm-trick2"><strong>为什么要先做灰度区间量化？</strong>普通 8 位灰度图有 $256$ 个灰度级，直接算 GLCM 会得到一张 $256 \times 256 = 65\,536$ 格的大矩阵——绝大多数格子都是 $0$，既浪费算力又容易受细微噪声干扰。因此工程上总是<strong>先把 $0\sim 255$ 均匀合并量化为 $L = 8$ 或 $16$ 个灰度区间</strong>（如 <code>I_q = floor(I / 32)</code> 得 $0\sim 7$），再构造紧凑稳健的 $8\times 8$ 或 $16\times 16$ 共生矩阵。</li>
</ul>
<p data-block-id="b-ch11-3-glcm-stats-lead">虽然归一化后的 $P(i,j)$ 本身就能展平当特征，但更常见的做法是从 $P(i,j)$ 中浓缩出 Haralick 定义的几个<strong>物理含义鲜明的标量统计量</strong>（常对 $0^\circ, 45^\circ, 90^\circ, 135^\circ$ 四个方向分别提取再取均值以获得旋转稳健性）：</p>
${table('b-ch11-3-haralick-tbl', ['统计量名称', '数学定义', '矩阵分布特征与直观纹理解读'], [
  ['<strong>对比度（Contrast）</strong>', H`$\displaystyle\sum_{i,j} (i - j)^2 P(i,j)$`, H`以离主对角线距离的平方 $(i-j)^2$ 加权：<strong>纹理沟壑越深、相邻明暗跳变越剧烈</strong>（元素越远离主对角线），对比度越大；纯色平坦区为 $0$`],
  ['<strong>同质性 / 逆差距（Homogeneity）</strong>', H`$\displaystyle\sum_{i,j} \frac{P(i,j)}{1 + (i - j)^2}$`, H`与对比度正好相反：元素越<strong>紧贴主对角线 $i \approx j$</strong>（局部灰度过渡越平缓均匀），分母越接近 $1$，同质性越接近最大值 $1$`],
  ['<strong>能量 / 角二阶矩（ASM / Energy）</strong>', H`$\displaystyle\mathrm{ASM} = \sum_{i,j} P(i,j)^2$`, H`衡量概率分布的集中程度：<strong>纯色背景或高度规则的周期纹理</strong>只落在极少数格点上，平方和（能量）最大；杂乱随机纹理铺满全表时最小（注：<code>skimage</code> 中 <code>energy</code> 取 $\sqrt{\mathrm{ASM}}$）`],
  ['<strong>熵（Entropy）</strong>', H`$-\displaystyle\sum_{i,j} P(i,j)\log_2 P(i,j)$`, H`度量纹理的随机复杂性：当所有共现组合等概率均匀散落时<strong>熵达最大</strong>（如杂乱草地、白噪声），规则单一纹理熵最小`],
  ['<strong>相关性（Correlation）</strong>', H`$\displaystyle\sum_{i,j}\frac{(i-\mu_i)(j-\mu_j)P(i,j)}{\sigma_i \sigma_j}$`, H`度量沿 $(\Delta x,\Delta y)$ 方向灰度的线性延续性：<strong>顺着条纹延伸方向</strong>走相邻灰度高度一致、相关性接近 $1$；垂直跨过细密条纹时相关性骤降甚至为负`]
])}
${cf('b-ch11-3-glcm-gabor-fig','ch11-3-glcm-gabor-real','上排：平滑天空、规则砖墙与杂乱草地三类真实纹理的 8×8 GLCM 分布及统计量实测；下排：二维 Gabor 滤波核的空间构造本质与建筑横竖纹理定向提取')}

<h2 data-block-id="b-ch11-3-gabor-h2">3. Gabor 滤波特征：能同时挑“粗细”和“朝向”的局部正弦探针</h2>
<p data-block-id="b-ch11-3-gabor-p1">除了统计像素对，人类视觉皮层（V1 区简单细胞）识别木材年轮、指纹脊线、织物经纬线时走的其实是另一条滤波路线：<strong>大脑里准备了一整套具有不同条纹粗细（频率）和不同倾斜角度的感受野探测器</strong>，哪一族探测器被强烈激活，说明图像里就含有对应粗细与走向的纹理！以全息术发明者、1971 年诺贝尔物理学奖得主 Dennis Gabor 命名的<strong>二维 Gabor 滤波器</strong>，正是这一机制最优雅的数学模型。</p>
<p data-block-id="b-ch11-3-gabor-plain">用最朴实的话讲透它的构造（见上图 e）：在第 4 章傅里叶变换中，纯粹的二维正弦平面波铺满整张无限大画布，知道频率却不知道纹理出现在哪个局部位置；我们只需<strong>拿一个二维高斯钟形窗口去乘（调制）这个倾斜的正弦平面波</strong>，把正弦波约束在局部小邻域内，就得到了二维 Gabor 滤波核（实部余弦核）：</p>
${formula('b-ch11-3-gabor-eq',H`g(x,y;\,\lambda,\theta,\psi,\sigma,\gamma) = \exp\!\left(-\frac{x'^2 + \gamma^2 y'^2}{2\sigma^2}\right)\cos\!\left(2\pi\frac{x'}{\lambda} + \psi\right),\qquad \begin{cases} x' = x\cos\theta + y\sin\theta \\ y' = -x\sin\theta + y\cos\theta \end{cases}`)}
<p data-block-id="b-ch11-3-gabor-params">公式里的五个参数就像五个直观的调谐旋钮：① <strong>波长 $\lambda$</strong> 控制核内正负条纹的间距，决定专门响应<strong>粗条纹还是细条纹</strong>；② <strong>方向角 $\theta$</strong> 旋转局部坐标 $x'$，决定专门响应<strong>横纹、竖纹还是斜纹</strong>（见上图 g、h 对同一座国会大厦分别挑出竖直立柱与水平屋檐）；③ <strong>高斯标准差 $\sigma$</strong> 控制局部感受野窗口的大小；④ <strong>空间纵横比 $\gamma$</strong> 控制高斯包络是正圆（$\gamma=1$）还是顺着条纹拉长的椭圆（$\gamma \lt 1$）；⑤ <strong>相位偏移 $\psi$</strong>（取 $\psi=0$ 为偶对称条纹检测核，取 $\psi=-\pi/2$ 为奇对称边缘检测核，两者响应平方和开方即得与相位无关的局部纹理能量）。</p>
<p data-block-id="b-ch11-3-gabor-global"><strong>怎样把滤波响应图汇总成固定维度的全局特征？</strong>工程上通常按等间隔角度（如 $0^\circ, 30^\circ, 60^\circ, 90^\circ, 120^\circ, 150^\circ$ 共 $6$ 个方向）搭配多个倍频波长（如 $4$ 个尺度）生成一套含 $4 \times 6 = 24$ 个核的 <strong>Gabor 滤波器组（Filter Bank）</strong>；将输入图像依次与 24 个核卷积得到 24 张响应幅值图后，对每张响应图计算<strong>全局平均值 $\mu_k$ 与全局标准差 $\sigma_k$（全局平均池化）</strong>，拼起来就得到一条紧凑的 $24 \times 2 = 48$ 维全局纹理特征向量！（若还想保留粗略的空间方位，可把每张响应图切成 $2\times 2$ 或 $4\times 4$ 网格分别求均值后再拼接。）</p>
<p data-block-id="b-ch11-3-lab1-lead">在下方交互实验中切换真实建筑立柱、猫咪毛发、平滑天空与标准斜条纹样本，自由改变 GLCM 位移步长 $(\Delta x, \Delta y)$ 以及 Gabor 方向角 $\theta$、波长 $\lambda$，直观验证两类全局纹理特征的响应规律：</p>
`)+lab('glcm-gabor-lab','灰度共生矩阵（GLCM）与二维 Gabor 滤波实时纹理实验','切换测试纹理样本，调节 GLCM 位移 (Δx, Δy) 观察右侧 8×8 共生矩阵分布与五项统计量；转动 Gabor 方向角 θ 与波长 λ，观察左侧滤波响应如何精准点亮同方向同尺度的条纹结构。')+reading(H`
${codeExample('b-ch11-3-glcm-gabor-code', {
  kind: 'library',
  title: '提取多方向灰度共生矩阵（GLCM）统计特征与 Gabor 滤波器组全局特征向量',
  matlab: {
    filename: 'glcm_and_gabor_global.m',
    env: '需要 MATLAB Image Processing Toolbox（提供 graycomatrix、graycoprops、gabor 与 imgaborfilt）。',
    key: H`% 1. GLCM：4 个方向 (0°, 45°, 90°, 135°) 量化为 8 级并提取四项 Haralick 统计量
offsets = [0 1; -1 1; -1 0; -1 -1];
glcms = graycomatrix(I, 'NumLevels', 8, 'Offset', offsets, 'Symmetric', true);
stats = graycoprops(glcms, {'Contrast', 'Homogeneity', 'Energy', 'Correlation'});

% 2. Gabor 滤波器组：3 个波长 × 6 个方向 = 18 通道，全局池化均值与标准差为 36 维向量
bank = gabor([4 8 16], 0:30:150);
mag = imgaborfilt(I, bank);                        % H × W × 18 响应幅值张量
gaborFeat = [squeeze(mean(mag,[1 2])); squeeze(std(mag,0,[1 2]))]';`,
    full: H`clear; clc; close all;
I = imread('cameraman.tif');

% 1. 多方向 GLCM 纹理特征
offsets = [0 1; -1 1; -1 0; -1 -1];
glcms = graycomatrix(I, 'NumLevels', 8, 'Offset', offsets, 'Symmetric', true);
stats = graycoprops(glcms, {'Contrast', 'Homogeneity', 'Energy', 'Correlation'});
glcmFeat = [mean(stats.Contrast), mean(stats.Homogeneity), ...
            mean(stats.Energy),   mean(stats.Correlation)];
fprintf('4 方向平均 GLCM 特征 [Contrast, Homog, Energy, Corr]:\\n');
disp(glcmFeat);

% 2. 多尺度多方向 Gabor 滤波器组全局特征
wavelengths = [4, 8, 16];
orientations = 0:30:150;
bank = gabor(wavelengths, orientations);
mag = imgaborfilt(I, bank);
mu  = squeeze(mean(mag, [1, 2]));
sig = squeeze(std(mag, 0, [1, 2]));
gaborFeat = [mu; sig]';
fprintf('Gabor 全局特征向量维度: 1 × %d\\n', numel(gaborFeat));`
  },
  python: {
    filename: 'glcm_and_gabor_global.py',
    env: '依赖 numpy, scikit-image, matplotlib：pip install numpy scikit-image matplotlib',
    key: H`from skimage.feature import graycomatrix, graycoprops
from skimage.filters import gabor
I_q = (I_uint8 // 32).astype(np.uint8)             # 256 级量化为 8 个灰度区间 (0~7)
P = graycomatrix(I_q, distances=[1], angles=[0, np.pi/4, np.pi/2, 3*np.pi/4], levels=8, symmetric=True, normed=True)
glcm_feat = [graycoprops(P, k).mean() for k in ('contrast', 'homogeneity', 'ASM', 'correlation')]
real, imag = gabor(I_float, frequency=1.0/8.0, theta=np.deg2rad(30))  # 单通道 Gabor 实虚部响应`,
    full: H`import numpy as np
from skimage import data
from skimage.feature import graycomatrix, graycoprops
from skimage.filters import gabor
import matplotlib.pyplot as plt

I = data.brick()                                   # 真实砖墙纹理图像
I_q = (I // 32).astype(np.uint8)                   # 量化至 0~7 共 8 级

# 1. 提取 4 方向对称归一化 GLCM 及统计量
angles = [0, np.pi / 4, np.pi / 2, 3 * np.pi / 4]
P = graycomatrix(I_q, distances=[1], angles=angles, levels=8, symmetric=True, normed=True)
for prop in ('contrast', 'homogeneity', 'ASM', 'energy', 'correlation'):
    vals = graycoprops(P, prop)[0]
    print(f'{prop:12s}: 各方向 = {np.round(vals, 3)} -> 均值 = {vals.mean():.4f}')

# 2. 构建 3 波长 × 6 方向 = 18 核 Gabor 滤波器组，池化为 36 维全局向量
I_f = I.astype(np.float64) / 255.0
gabor_feats = []
for lam in (4.0, 8.0, 16.0):
    for deg in range(0, 180, 30):
        r, im = gabor(I_f, frequency=1.0 / lam, theta=np.deg2rad(deg))
        mag = np.hypot(r, im)
        gabor_feats.extend([mag.mean(), mag.std()])
gabor_vec = np.array(gabor_feats)
print('Gabor 全局特征向量形状:', gabor_vec.shape)`
  }
})}
${reviewHeading('b-ch11-3-1-review')}
${quiz('glcm-pair-sum-quiz',H`一幅尺寸为 $6 \times 8$（$6$ 行 $8$ 列）、灰度已量化为 $4$ 个等级（$0\sim 3$）的图像，在计算未归一化的水平向右相邻一步（$\Delta x = 1, \Delta y = 0$，不做双向对称累加）灰度共生矩阵 $C$ 时，$4\times 4$ 共生矩阵全部 $16$ 个元素的总和必定等于多少？若该图像是一幅左半边全为灰度 $0$、右半边全为灰度 $3$ 的竖直分界图，矩阵中最大的元素落在哪个位置？`,['元素总和为 42；最大元素落在主对角线 C(0,0) 与 C(3,3)（各为 18）','元素总和为 48；最大元素落在非对角线 C(0,3)','元素总和为 42；最大元素落在非对角线 C(0,3)（值为 36）'],0,H`每行 $8$ 个像素共有 $8 - 1 = 7$ 对水平相邻像素，$6$ 行合计必有 $6 \times 7 = \mathbf{42}$ 对！对于左 $4$ 列全 $0$、右 $4$ 列全 $3$ 的图像，每行左侧内部产生 $3$ 对 $(0,0)$、交界处仅产生 $1$ 对 $(0,3)$、右侧内部产生 $3$ 对 $(3,3)$，因此 $6$ 行累计 $C(0,0) = 18,\, C(3,3) = 18,\, C(0,3) = 6$，绝大部分计数紧贴主对角线。`)}
${exercise('ch11-3-glcm-hand-ex', {
  badge: '手算推演题',
  title: '3×4 棋盘条纹小图像的 GLCM 手算与对比度/能量计算',
  prompt: H`<p>已知一幅仅含灰度级 $\{0, 1, 2\}$ 的 $3 \times 4$ 小图像：</p>
  ${formula('b-ex-ch11-3-mat',H`I = \begin{bmatrix} 0 & 2 & 0 & 2 \\ 0 & 2 & 0 & 2 \\ 1 & 1 & 1 & 1 \end{bmatrix}`)}
  <p>（1）求水平向右一步（$\Delta x = 1, \Delta y = 0$，单向非对称）的 $3 \times 3$ 频数共生矩阵 $C_{(1,0)}$ 与归一化概率矩阵 $P_{(1,0)}$，并用配对总数公式核验；<br>
  （2）根据 $P_{(1,0)}$ 计算该方向的<strong>对比度（Contrast）</strong>与<strong>角二阶矩能量（ASM）</strong>。</p>`,
  hint: H`$3$ 行 $\times (4-1)$ 列共 $9$ 对水平相邻像素：前两行水平交替出现 $(0,2), (2,0), (0,2)$，第三行全为 $(1,1)$。`,
  answer: H`<p><strong>（1）逐行清点水平相邻配对 $(i \to j)$：</strong></p>
  <ul>
    <li>第 1 行 <code>[0, 2, 0, 2]</code>：产生 $(0,2), (2,0), (0,2)$；第 2 行完全相同，再产生 $(0,2), (2,0), (0,2)$；</li>
    <li>第 3 行 <code>[1, 1, 1, 1]</code>：产生 $3$ 个 $(1,1)$；</li>
    <li>汇总得总配对数 $3 \times (4 - 1) = 9$ 对，频数矩阵与归一化概率矩阵分别为：</li>
  </ul>
  ${formula('b-ex-ch11-3-ans',H`C_{(1,0)} = \begin{bmatrix} 0 & 0 & 4 \\ 0 & 3 & 0 \\ 2 & 0 & 0 \end{bmatrix},\qquad P_{(1,0)} = \frac{1}{9}\begin{bmatrix} 0 & 0 & 4 \\ 0 & 3 & 0 \\ 2 & 0 & 0 \end{bmatrix}`)}
  <p><strong>（2）计算对比度与能量（ASM）：</strong></p>
  <ul>
    <li><strong>对比度</strong>：仅非对角元 $(0,2)$ 与 $(2,0)$ 有贡献（主对角元 $(1-1)^2 = 0$），故 $\mathrm{Contrast} = (0-2)^2\cdot\dfrac{4}{9} + (2-0)^2\cdot\dfrac{2}{9} = 4\times\dfrac{6}{9} = \dfrac{24}{9} = \mathbf{\dfrac{8}{3} \approx 2.667}$（反映前两行强烈的黑白竖条纹跳变！）；</li>
    <li><strong>角二阶矩（ASM）</strong>：$\mathrm{ASM} = \left(\dfrac{4}{9}\right)^2 + \left(\dfrac{3}{9}\right)^2 + \left(\dfrac{2}{9}\right)^2 = \dfrac{16 + 9 + 4}{81} = \mathbf{\dfrac{29}{81} \approx 0.358}$。</li>
  </ul>`
})}
`));

cp('11-3','2','hog-deep-features','方向梯度直方图（HOG）与全局结构特征','无符号梯度与 Cell 方向投票 · 重叠 Block 局部归一化与维数计算 · PHOG 空间金字塔与 GIST 场景包络',reading(H`
<p data-block-id="b-ch11-3-hog-hook">11-3.1 节的 GLCM 与 Gabor 擅长分辨“这是砖墙、草地还是木纹”；但如果任务换成在街景窗口里判断“这里有没有一名直立行走的行人或一辆汽车”，行人今天穿白衬衫还是黑风衣、衣服上是纯色还是格子纹都无关紧要，真正稳定不变的是<strong>“头肩、躯干与双腿在各个局部网格里勾勒出的边缘走向”</strong>。Dalal 与 Triggs 在 CVPR 2005 提出的<strong>方向梯度直方图（Histogram of Oriented Gradients, HOG）</strong>正是抓住了“局部梯度方向统计 + 规则空间网格拼接”这一核心机制，成为传统目标检测最具代表性的全局结构特征；沿此思路在多尺度层级网格上统计边缘或滤波能量的<strong>金字塔方向梯度直方图（PHOG）</strong>与 <strong>GIST 场景包络特征</strong>，也构成了同一谱系的经典全局结构描述方法。</p>
${cf('b-ch11-3-hog-deep-fig','ch11-3-hog-overview','方向梯度直方图（HOG）核心步骤：(a) 实拍人物窗口的 8×8 Cell 与重叠 2×2 Block 划分；(b) 全窗口无符号梯度朝向玫瑰图；(c) 选中局部 Cell 的 9 柱幅值加权方向直方图')}

<h2 data-block-id="b-ch11-3-hog-h2">1. 方向梯度直方图（HOG）：用稠密网格锁定刚体轮廓</h2>
<p data-block-id="b-ch11-3-hog-lead">对比 <a href="#sift-features">11-2.3 节</a>的 SIFT，HOG 同样统计局部梯度方向直方图，但定位完全不同：SIFT 只围绕少数稀疏关键点旋转对齐提取局部片，而 <strong>HOG 不做主方向旋转对齐、直接铺满整个检测窗口的规则网格</strong>（因为直立行人与横躺物体的绝对朝向本身就是关键判据）。标准 HOG 分四步完成：</p>
<ol data-block-id="b-ch11-3-hog-steps">
  <li><strong>计算梯度幅值与无符号方向角（$0^\circ \sim 180^\circ$）</strong>：（可选对原图做平方根 Gamma 压缩后）用简洁的一维中心差分核 $[-1, 0, 1]$ 与 $[-1, 0, 1]^T$ 算出每个像素的水平梯度 $G_x$ 和垂直梯度 $G_y$（实验表明不加额外平滑比大核梯度更能保留锐利轮廓；对于三通道 RGB 彩色图，通常分别计算 R、G、B 三个通道的梯度并在每个像素处取梯度幅值最大的那一通道作为该点梯度），求梯度幅值 $M = \sqrt{G_x^2 + G_y^2}$ 与方向角。HOG 默认采用<strong>无符号梯度方向 $\theta \in [0^\circ, 180^\circ)$</strong>（把相差 $180^\circ$ 的相反方向归为同一方向）：因为深色背景前的浅色大衣（梯度向外）与浅色墙面前的深色大衣（梯度向内）勾勒的是完全相同的人体竖直轮廓。</li>
  <li><strong>划分单元格（Cell）进行 9 柱加权投票</strong>：把检测窗口切成互不重叠的 $8 \times 8$ 像素小方格（<strong>Cell</strong>，上图 a 青色小格），将 $0^\circ \sim 180^\circ$ 均分为 <strong>$9$ 个方向柱（每柱宽 $20^\circ$）</strong>。Cell 内的 64 个像素<strong>以各自的梯度幅值 $M$ 作为投票权重</strong>（平坦噪点票重近乎 $0$，强轮廓边缘权重显著），按角度距离向相邻两个方向柱做双线性分摊投票，浓缩成一条 9 维方向直方图（上图 c）。</li>
  <li><strong>组成重叠块（Block）做局部对比度归一化</strong>：假如行人左半身处在阳光下、右半身处在树影里，左右两侧的梯度幅值会相差数倍。为此将相邻 $2 \times 2$ 个 Cell（即 $16\times 16$ 像素，上图 a 橙框）合并为一个<strong>块（Block）</strong>，把 4 个 Cell 的直方图拼成 $4 \times 9 = 36$ 维向量 $\mathbf{v}$，并在块内做 $L_2$ 归一化 $\hat{\mathbf{v}} = \mathbf{v} / \sqrt{\|\mathbf{v}\|_2^2 + \epsilon^2}$（或截断后再归一化的 L2-Hys），将阴影区和强光区的相对方向比例拉回同一尺度。</li>
  <li><strong>重叠滑窗拼接成整图全局向量</strong>：让 $2 \times 2$ 的 Block 以 <strong>$1$ 个 Cell（$8$ 像素）为步长</strong>在窗口上横向、纵向滑动（使绝大多数内部 Cell 在四个不同相邻 Block 里各参与一次归一化，空间过渡更稳健），将所有位置上的 36 维归一化块向量首尾拼接并送入线性支持向量机（SVM）等分类器。<br>
  <strong>经典维数核算（以 Dalal-Triggs 标准 $64 \times 128$ 行人窗口为例）</strong>：横向有 $64 / 8 = 8$ 个 Cell，纵向有 $128 / 8 = 16$ 个 Cell；$2\times 2$ 的 Block 以 1 个 Cell 为步长滑动，横向可停靠 $8 - 2 + 1 = 7$ 个位置，纵向可停靠 $16 - 2 + 1 = 15$ 个位置，共计 $7 \times 15 = 105$ 个重叠 Block，最终输出一条固定为 <strong>$105 \times (2\times 2\times 9) = \mathbf{3780}$ 维</strong>的全局特征向量。</li>
</ol>
<p data-block-id="b-ch11-3-hog-lab-lead">在下方交互实验中点击建筑或猫咪图像的任意 $8 \times 8$ Cell，实时查看该小格内部的像素梯度场、9 柱无符号方向投票直方图以及 $2\times 2$ Block 的归一化能量：</p>
`)+lab('hog-cell-lab','HOG 单元格梯度投票与朝向玫瑰图实验','点击左图任意 8×8 Cell 小格，在右侧查看该格内 64 个像素的梯度方向短线及加权投票生成的 9 柱（0°~180°）方向直方图；切换叠加模式可单独观察纯 HOG 边缘骨架。')+reading(H`
<h2 data-block-id="b-ch11-3-phog-gist-h2">2. 同族传统全局结构特征：PHOG 空间金字塔与 GIST 场景包络</h2>
<p data-block-id="b-ch11-3-phog-gist-lead">标准 HOG 采用单一固定尺度的细密 Cell 网格，要求目标大致对齐在固定宽高比的检测框内；若要描述整幅任意场景或兼顾从宏观轮廓到局部细节的多层级空间布局，传统计算机视觉沿同一“局部方向统计 + 空间划分拼接”脉络发展出两类广泛应用的全局结构特征：</p>

<h3 data-block-id="b-ch11-3-phog-sub">（1）金字塔方向梯度直方图（Pyramid HOG, PHOG）</h3>
<p data-block-id="b-ch11-3-phog-gist-list">Bosch 等人（2007）引入空间金字塔思想（如下图所示）——先提取图像的 Canny 轮廓边缘与梯度方向，随后按多级分辨率依次划分空间网格：第 $0$ 层（$L=0$）将整幅图视作 $1\times 1$ 单格统计一条 $K$ 柱梯度方向直方图，刻画最宏观的整体朝向比例；第 $1$ 层（$L=1$）四等分为 $2\times 2 = 4$ 个象限子格分别统计方向分布；第 $2$ 层（$L=2$）细分为 $4\times 4 = 16$ 个子格统计局部结构……直至第 $L$ 层，把所有层级的子格直方图首尾归一化拼接，总维数为 $K\sum_{l=0}^{L} 4^l$（例如下图取 $K=8, L=2$ 时共 $8 \times (1 + 4 + 16) = 168$ 维），在目标形状分类与商标检索中兼顾了整体轮廓与局部空间方位：</p>
${cf('b-ch11-3-phog-fig','ch11-3-phog-demo','金字塔方向梯度直方图（PHOG）原理与实测运行效果：(a) 输入图像与 Canny 边缘；(b)–(d) L = 0 (1×1)、L = 1 (2×2)、L = 2 (4×4) 三级空间金字塔各子格内的边缘朝向玫瑰图；(e) 首尾拼接并归一化得到的 168 维 PHOG 全局形状特征向量')}

<h3 data-block-id="b-ch11-3-gist-sub">（2）GIST 场景空间包络特征（Spatial Envelope）</h3>
<p data-block-id="b-ch11-3-gist-p">心理物理学实验表明，人类瞥一眼照片不到 $100\text{ ms}$、尚未来得及看清任何单个物体，就能瞬间分辨出“开阔山水海岸”还是“城市高楼建筑”。Oliva 与 Torralba（2001）提出的 <strong>GIST</strong> 特征正是对此宏观场景感知机制的建模（如下图所示）：先用一组多尺度多方向二维 Gabor 滤波器（如 $4$ 个空间频率尺度 $\times 8$ 个方向 $= 32$ 个通道）对整幅图像滤波，再将每张响应幅值图划分为 $4\times 4 = 16$ 个粗空间网格求区块平均能量，首尾拼接为 $32 \times 16 = 512$ 维定长向量。对比下图上下两行可见，它无需分割任何单个物体，便能清晰区分“开阔自然山水以横向地平线能量为主”与“城市建筑立面满屏强横纵正交结构”的空间频率—朝向包络差异：</p>
${cf('b-ch11-3-gist-fig','ch11-3-gist-demo','GIST 场景空间包络特征在两类典型场景上的运行效果对比：上排开阔山水场景与下排城市建筑场景经多尺度多方向 Gabor 滤波后，在 4×4 粗空间网格上统计出的方向能量极坐标包络谱呈现出截然不同的宏观空间结构')}

${codeExample('b-ch11-3-hog-deep-code', {
  kind: 'library',
  title: '在标准 64×128 窗口上提取 3780 维 HOG 全局结构特征并可视化方向玫瑰图',
  matlab: {
    filename: 'hog_global_features.m',
    env: '需要 MATLAB Computer Vision Toolbox（提供 extractHOGFeatures）。',
    key: H`% 标准 HOG 全局特征（64×128 窗口，8×8 Cell，2×2 Block，重叠步长 1 Cell → 3780 维）
I_win = imresize(I, [128, 64]);
[hogVec, hogVis] = extractHOGFeatures(I_win, 'CellSize', [8 8], ...
                                      'BlockSize', [2 2], 'BlockOverlap', [1 1], 'NumBins', 9);`,
    full: H`clear; clc; close all;
I = imread('cameraman.tif');

% 提取 64×128 标准行人检测窗 HOG 特征并可视化方向玫瑰图
I_win = imresize(I, [128, 64]);
[hogVec, hogVis] = extractHOGFeatures(I_win, 'CellSize', [8 8], ...
                                      'BlockSize', [2 2], 'BlockOverlap', [1 1], 'NumBins', 9);
fprintf('64×128 窗口 HOG 全局特征维度: 1 × %d\\n', numel(hogVec));

figure('Position', [100, 100, 620, 380]);
subplot(1, 2, 1); imshow(I_win); title('64×128 归一化窗口');
subplot(1, 2, 2); imshow(I_win); hold on; plot(hogVis); title('HOG 梯度朝向玫瑰图');`
  },
  python: {
    filename: 'hog_global_features.py',
    env: '依赖 numpy, scikit-image, matplotlib：pip install numpy scikit-image matplotlib',
    key: H`from skimage.feature import hog
hog_vec, hog_img = hog(I_win, orientations=9, pixels_per_cell=(8, 8),
                       cells_per_block=(2, 2), block_norm='L2-Hys',
                       visualize=True, feature_vector=True)`,
    full: H`import numpy as np
from skimage import data, transform
from skimage.feature import hog
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

# 标准 64×128 (宽 64, 高 128) 窗口 HOG 特征提取与 3780 维核验
I = data.camera()
I_win = transform.resize(I, (128, 64), anti_aliasing=True)
hog_vec, hog_img = hog(I_win, orientations=9, pixels_per_cell=(8, 8),
                       cells_per_block=(2, 2), block_norm='L2-Hys',
                       visualize=True, feature_vector=True)
print('HOG 特征向量形状:', hog_vec.shape)   # (3780,)

fig, axes = plt.subplots(1, 2, figsize=(6.5, 4.2))
axes[0].imshow(I_win, cmap='gray'); axes[0].set_title('128×64 输入窗口'); axes[0].axis('off')
axes[1].imshow(hog_img, cmap='inferno'); axes[1].set_title(f'HOG 玫瑰图 ({len(hog_vec)} 维)'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-3-2-review')}
${quiz('hog-dim-quiz',H`对一幅 $64 \times 64$ 像素的交通标志检测窗口提取 HOG 特征，设定单元格（Cell）尺寸为 $8 \times 8$ 像素，每个 Cell 统计 $9$ 柱无符号梯度方向直方图；块（Block）由 $2 \times 2$ 个 Cell 组成，并以 $1$ 个 Cell（$8$ 像素）为步长在窗口内横向、纵向滑动拼接。最终得到的 HOG 全局特征向量共有多少维？`,['1764 维','2304 维','576 维'],0,H`分三步心算：① 窗口包含 $(64/8) \times (64/8) = 8 \times 8$ 个 Cell；② $2\times 2$ 的 Block 以 $1$ 个 Cell 为步长滑动，横向与纵向各有 $8 - 2 + 1 = 7$ 个有效停靠位置，共 $7 \times 7 = 49$ 个重叠 Block；③ 每个 Block 含 $2 \times 2 \times 9 = 36$ 维，因此总维数为 $49 \times 36 = \mathbf{1764}$ 维。`)}
`));

cp('11-3','3','deep-global-features','深度全局特征与模型可解释性 *','四类典型网络的特征提取位置 · 迁移与特征融合应用 · 降维投影、激活最大化与 CAM/Grad-CAM 可解释性',reading(H`
<p data-block-id="b-ch11-3-deep-p1">回顾前两节的 CCV、GLCM、Gabor 与 HOG，它们统称为<strong>手工设计特征（Handcrafted Features）</strong>——由人类研究者依据物理与几何直觉预先设定“算什么滤波器、按什么网格做怎样的直方图统计”。这种范式透明清晰，但面对类内姿态多变的自然物种、形态微妙的医学病灶或复杂剧烈的室外光照，固定公式难以兼顾高层语义抽象。随着深度卷积神经网络（CNN）与视觉 Transformer（ViT）的兴起，现代视觉系统转而让深层网络在大规模图像库上通过端到端优化<strong>自动习得层次化的全局特征表征（Deep Global Features / Image Embeddings）</strong>。</p>
<p data-block-id="b-ch11-3-deep-bridge">当我们剖析训练完毕的深度视觉模型时，会发现它与前几章的传统图像处理并非割裂：<strong>第一层卷积核自动学出的权重图案，往往正是一组不同倾角、不同频率的类 Gabor 边缘探针与色彩对立斑块滤波器</strong>；随着网络层数加深，浅层的边缘与纹理响应逐级组合为局部部件（如车轮、窗户、眼睛），最终在网络深层汇聚成对平移、尺度与背景干扰高度稳健的高层语义向量。</p>

<h2 data-block-id="b-ch11-3-deep-where-h2">1. 通常从深度网络的哪些位置提取全局特征？</h2>
<p data-block-id="b-ch11-3-deep-where-lead">在实际工程中，我们极少从零设计并训练一个全新的特征提取器，而是针对已有深度网络架构截取其<strong>已完成高层语义浓缩、且尚未退化为原训练任务特定类别概率</strong>的紧凑张量层。如下图所示，四类主流深度学习架构各自对应着明确的特征截取位置：</p>
${cf('b-ch11-3-deep-arch-fig','ch11-3-deep-arch-extraction','四类主流深度模型原论文架构及全局特征截取位置（红色/青色虚线框标注）：(a1) 有监督 CNN（VGG 截取末端 fc 4096 展平全连接层，ResNet 去掉 fc 1000 分类头直接截取 avg pool 全局平均池化层）；(a2) 视觉 Transformer（ViT 截取 Transformer Encoder 顶部输出的 [class] 全局汇聚向量）；(b) 自监督无标注预训练网络 DINO（截取动量教师主干 teacher 在投影头与 softmax 之前的输出）；(c) 自编码器结构（截取编码器与解码器之间最紧凑的 1×1 中间瓶颈层）；(d) 含编码器分支的生成对抗网络 BiGAN（截取编码器 E(x) 输出的潜特征向量）')}
<ul data-block-id="b-ch11-3-deep-list">
  <li><strong>有监督预训练主干网络（如 ResNet、VGG、ViT）</strong>：在大规模标注数据集（如 ImageNet）上训练好的分类网络中，最末端的全连接 Softmax 层（如 <code>fc 1000</code> 或 <code>MLP Head</code>）专门绑定了旧数据集的类别体系，迁移时应直接去掉。在 <strong>ResNet、ConvNeXt 等现代卷积网络</strong>中（上图 a1 右列），标准做法是<strong>截取分类头前紧邻的全局平均池化层（Global Average Pooling, <code>avg pool</code> / GAP）输出的一维向量</strong>（如 ResNet-18 输出 $512$ 维、ResNet-50 输出 $2048$ 维；早期含多层全连接头的 VGG-19 则常截取展平后的 <code>fc 4096</code> 激活向量）。在 <strong>Vision Transformer（ViT，上图 a2）</strong>中，输入图像块序列开头拼接了一个可学习的全局汇聚标记 <code>0*</code>（<code>[class]</code> token），经过多层自注意力全局交互后，<strong>直接截取 <code>Transformer Encoder</code> 顶部输出的 <code>[class]</code> 对应向量</strong>（或对全部图像块输出向量做全局平均池化）作为整幅图像的全局特征。</li>
  <li><strong>自监督与跨模态预训练网络（如 DINO、MAE、CLIP）</strong>：有监督分类标签容易丢失细粒度几何与背景上下文，而自监督学习无需任何人工标注即可在海量图像上习得更丰富的通用表征。以无标签自蒸馏框架 <strong>DINO</strong>（Caron et al., ICCV 2021，上图 b）为例，同一图像的两个随机增强视图分别送入学生网络与动量更新的教师网络对齐分布；训练完成后<strong>舍弃训练期专用的投影头（Projection Head）与温度 <code>softmax</code> 层，直接提取教师主干（<code>teacher</code> ViT 的 <code>[CLS]</code> 向量或 ResNet 的 GAP 向量）</strong>，仅配合无需训练的 $k$ 近邻（$k$-NN）检索即可展现极强的类别可分性（图文对比预训练模型 CLIP 同理提取其图像编码器输出的归一化全局嵌入向量）。</li>
  <li><strong>自编码器结构的中间瓶颈层（AutoEncoder / VAE Bottleneck）</strong>：在无标签场景下，<strong>自编码器（上图 c）</strong>采用对称的“编码器（Encoder）—瓶颈层—解码器（Decoder）”沙漏结构，训练目标是让解码器仅凭中间最窄处的低维表示尽可能无损地重建输入原图。由于通道与空间尺寸在<strong>中间瓶颈层（Bottleneck，如图中央 <code>1×1</code> 紧凑潜张量）</strong>被急剧压缩，冗余背景噪点被滤除，唯有决定全图结构与外观的核心全局信息才能通过该信息窄道，因此工程上直接截取<strong>瓶颈层输出的紧凑张量（展平为一维向量）</strong>作为全局特征。</li>
  <li><strong>含编码器结构的生成模型编码器输出（如 BiGAN 与 GAN 反演编码器）</strong>：原始 GAN 仅包含从随机噪声 $\mathbf{z}$ 生成图像 $\hat{\mathbf{x}}$ 的生成器 $\mathcal{G}(\mathbf{z})$，缺乏将真实图像反向映射为特征向量的通道。<strong>双向生成对抗网络（BiGAN，Donahue et al., ICLR 2017，上图 d）</strong>（以及对抗自编码器 AAE、StyleGAN 反演编码器 pSp / e4e 等）与生成器并列引入了一个<strong>编码器分支 $\mathcal{E}(\mathbf{x})$</strong>，将真实图像映射至潜空间 $\hat{\mathbf{z}} = \mathcal{E}(\mathbf{x})$，并让判别器 $\mathcal{D}$ 在联合空间中分辨 $(\mathbf{x}, \mathcal{E}(\mathbf{x}))$ 与 $(\mathcal{G}(\mathbf{z}), \mathbf{z})$。博弈收敛后，<strong>编码器 $\mathcal{E}(\mathbf{x})$ 输出的潜向量 $\hat{\mathbf{z}}$</strong> 便天然成为解耦高层语义属性的紧凑全局特征。</li>
</ul>

<h2 data-block-id="b-ch11-3-deep-use-h2">2. 深度全局特征的三种典型工程范式</h2>
<p data-block-id="b-ch11-3-deep-use-lead">取出定长深度特征向量后，下游视觉系统通常按样本规模与可解释性需求采用以下三种落地方式：</p>
<ul data-block-id="b-ch11-3-deep-use-list">
  <li><strong>冻结主干提取特征 + 轻量分类或向量检索</strong>：在工业表面瑕疵检测、罕见医学影像筛查等仅有数百张标注样本的小数据场景中，冻结预训练主干参数直接将每幅图像转换为 $512$ 或 $768$ 维特征向量，后接线性 SVM、逻辑回归，或直接计算<strong>余弦相似度</strong>构建“以图搜图”向量检索库，无需昂贵算力即可避免小样本过拟合。</li>
  <li><strong>预训练权重迁移 + 端到端微调（Fine-tuning）</strong>：当下游目标域（如卫星遥感、内窥镜影像）拥有数千至数万张样本时，以预训练主干作为参数初始化起点，换上新任务的轻量输出头并以较小学习率联合微调深层权重，使特征空间进一步贴合目标域特性。</li>
  <li><strong>深度语义特征与传统手工特征 / 多模态特征融合</strong>：深度特征擅长宏观语义概括，但在亚像素几何尺寸计量或特定周期微纹理量化上未必比得过确定性数学公式。因此现代精密工业与医学研究常采用<strong>双流特征融合</strong>——例如在晶圆缺陷分类与机械磨粒磨损检测中将 CNN 深度特征同空频域 Gabor/GLCM 纹理特征及第 11-1 章的几何形状矩拼接，或在肿瘤预后分析中将病理切片深度图像特征与基因组学特征跨模态融合。</li>
</ul>

<h2 data-block-id="b-ch11-3-interp-h2">3. 深度模型的可视化与可解释性：三层递进追问路线</h2>
<p data-block-id="b-ch11-3-interp-lead">与每一维物理意义透明的 GLCM 或 HOG 不同，深度网络输出的成百上千维浮点数常被视作难以直接读懂的“黑盒”。初学者面对文献中五花八门的可解释性方法名不必眼花缭乱——它们其实只是沿着<strong>由宏观整体到微观神经元、再到单张具体测试图</strong>的顺序，依次回答以下三个质朴的追问：</p>

<figure data-block-id="b-ch11-3-interp-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 756 128" style="width:100%;max-width:746px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="深度模型可视化与可解释性三层追问技术路线图">
  <defs>
    <marker id="itp-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="14" y="16" width="224" height="96" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="126" y="38" font-size="11.6" font-weight="700" fill="#176d67">追问 ① 宏观特征空间合理吗？</text>
    <text x="126" y="58" font-size="10.0" fill="#223e37">把整批样本高维特征压到 2D 散点图</text>
    <text x="126" y="76" font-size="10.0" fill="#223e37">看同类是否聚拢、异类是否分明</text>
    <text x="126" y="96" font-size="9.8" font-weight="700" fill="#176d67">核心方法：PCA → t-SNE / UMAP</text>

    <path d="M238,64 L262,64" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#itp-arr)"/>

    <rect x="264" y="16" width="228" height="96" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="378" y="38" font-size="11.6" font-weight="700" fill="#9c4c27">追问 ② 单个神经元偏爱什么图案？</text>
    <text x="378" y="58" font-size="10.0" fill="#473226">冻结网络权重，从白噪声起步用梯度</text>
    <text x="378" y="76" font-size="10.0" fill="#473226">上升反推最能激发该节点的视觉原型</text>
    <text x="378" y="96" font-size="9.8" font-weight="700" fill="#9c4c27">核心方法：激活最大化（ActMax）</text>

    <path d="M492,64 L516,64" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#itp-arr)"/>

    <rect x="518" y="16" width="224" height="96" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="630" y="38" font-size="11.6" font-weight="700" fill="#27477a">追问 ③ 这张图凭哪块区域下结论？</text>
    <text x="630" y="58" font-size="10.0" fill="#1f3456">定位单张测试图上的空间判别热点</text>
    <text x="630" y="76" font-size="10.0" fill="#1f3456">排查“看背景白雪认成狼”等捷径伪相关</text>
    <text x="630" y="96" font-size="9.8" font-weight="700" fill="#27477a">核心方法：Grad-CAM · ViT 自注意力</text>
  </g>
</svg>
<figcaption>打开深度视觉模型“黑盒”的三层追问脉络：先检验样本集特征流形分布，再合成内部神经元视觉原型，最后定位单张决策的像素归因热区</figcaption>
</figure>

<h3 data-block-id="b-ch11-3-interp-sub1">（1）特征空间降维可视化：从线性 PCA 到非线性流形 t-SNE / UMAP</h3>
<p data-block-id="b-ch11-3-interp-p1">面对一批图像提取出的 $512$ 维或 $2048$ 维特征向量，最直观的整体检验手段是将其投影到二维平面绘制散点图，并按样本真实类别着色（如下图所示）。<strong>线性降维代表主成分分析（PCA）</strong>直接寻找全局方差最大的两条正交投影轴，计算极快，但当高维特征盘旋在弯曲的非线性流形上时，不同类别投影后极易相互重叠（图左一）。因此现代深度表征分析普遍采用<strong>保持局部邻域亲和度的非线性流形降维</strong>——最主流的是 <strong>t-SNE</strong>（用二维重尾学生 $t$ 分布拟合高维样本间的局部相似概率，擅长拉开紧致语义簇）与 <strong>UMAP</strong>（基于黎曼流形拓扑图布局，在大样本上速度更快且能更好保留不同类别簇之间的全局相对远近）：</p>
${cf('b-ch11-3-interp-fig','ch11-3-interp-dimred','高维深度特征经线性 PCA 与非线性流形 t-SNE、UMAP、LargeVis 降维后的二维语义簇散点对比')}

<h3 data-block-id="b-ch11-3-interp-sub2">（2）调优输入图像最大化神经元激活（Activation Maximization）</h3>
<p data-block-id="b-ch11-3-interp-p2">降维散点图看的是“样本之间的关系”，而如果我们想追问<strong>“网络第 $l$ 层第 $j$ 个神经元本身最喜欢看什么样的图案”</strong>，就需要反过来把网络全部权重固定不动，将<strong>输入图像 $\mathbf{x}$ 当作待优化的变量</strong>：从一张随机高斯白噪声图像 $\mathbf{x}^{(0)}$ 起步，计算目标神经元激活值 $a_j(\mathbf{x})$ 对输入图像每个像素的偏导数，通过<strong>梯度上升（Gradient Ascent）</strong>不断修改输入像素以推高该神经元的响应（同时施加总变分平滑、高频衰减或随机抖动正则项 $R(\mathbf{x})$，防止演化出无视觉意义的高频对抗噪点）：</p>
${formula('b-ch11-3-actmax-eq',H`\mathbf{x}^* = \arg\max_{\mathbf{x}}\;\bigl(a_j(\mathbf{x}) - \lambda\,R(\mathbf{x})\bigr),\qquad \mathbf{x}^{(t+1)} = \mathbf{x}^{(t)} + \eta\,\frac{\partial\bigl(a_j(\mathbf{x}^{(t)}) - \lambda\,R(\mathbf{x}^{(t)})\bigr)}{\partial \mathbf{x}^{(t)}}`)}
${cf('b-ch11-3-actmax-fig','ch11-3-interp-actmax','固定网络权重、从白噪声调优输入图像最大化目标神经元激活的迭代演化过程（上排）与深层类别视觉原型（下排，Olah et al., Distill 2017）')}
<p data-block-id="b-ch11-3-interp-p2b">如上图上排所示，从毫无结构的 <code>Step 0</code> 白噪声出发，历经 <code>Step 4 → Step 48 → Step 2048</code> 梯度上升调优后，该神经元偏好的立体几何网格结构清晰浮现；对不同深度的神经元执行激活最大化，可以直观看到浅层卷积核偏爱定向边缘与色彩条纹，中层偏爱蜂窝、毛发与车轮部件，而末端类别输出节点则浮现出蜡烛火苗、球体缝线、铜管乐器与红绿灯等高度凝练的类别视觉原型（上图下排）。</p>

<h3 data-block-id="b-ch11-3-interp-sub3">（3）CAM 与 Grad-CAM 系列的热点区域定位</h3>
<p data-block-id="b-ch11-3-interp-p3">激活最大化展示的是模型记住的“通用概念原型”；而在面对一张具体输入照片时，工程与医疗诊断更关心<strong>“模型究竟是依据图中哪一块空间区域做出了当前预测”</strong>。围绕卷积特征图空间保留特性的<strong>类激活映射（Class Activation Mapping, CAM）</strong>系列正是解决这一问题的标准工具：</p>
${cf('b-ch11-3-gradcam-fig','ch11-3-interp-gradcam','Grad-CAM 梯度加权类激活映射原论文架构（a）及同一幅猫狗图像针对不同目标类别的热点定位与遮挡归因对比（b，Selvaraju et al., ICCV 2017）')}
<ul data-block-id="b-ch11-3-cam-list">
  <li><strong>从 CAM 到通用免改结构的 Grad-CAM</strong>：Zhou 等人（CVPR 2016）提出的早期 <strong>CAM</strong> 要求网络末端必须严格采用“最后一层卷积特征图 $A^k \to$ 全局平均池化 GAP $\to$ 单层线性分类器”的特定拓扑，直接取目标类别 $c$ 的全连接权重 $w_k^c$ 对各通道二维特征图加权求和，因而无法直接应用于含多层全连接头、图像描述（Image Captioning）或视觉问答（VQA）的一般网络。Selvaraju 等人（ICCV 2017）提出的 <strong>Grad-CAM</strong>（上图 a）用<strong>反向传播梯度</strong>巧妙替代了固定线性头权重：任取网络末端富含高层语义且仍保留空间网格的最后一层卷积特征图 $\{A^k\}_{k=1}^K$，计算目标类别得分 $y^c$（Softmax 之前）对第 $k$ 张特征图各空间位置 $(i,j)$ 的偏导数，并在宽高维度上做全局平均（共 $Z = H\times W$ 个位置），即得第 $k$ 个特征通道对判定类别 $c$ 的重要性权重 $\alpha_k^c$；再对各通道特征图加权求和并经 $\operatorname{ReLU}$ 截断：
  ${formula('b-ch11-3-gradcam-eq',H`\alpha_k^c = \frac{1}{Z}\sum_{i}\sum_{j}\frac{\partial y^c}{\partial A_{ij}^k},\qquad L_{\mathrm{Grad\text{-}CAM}}^c = \operatorname{ReLU}\!\left(\sum_{k=1}^{K} \alpha_k^c\, A^k\right)`)}
  式外包裹 $\operatorname{ReLU}$ 是因为我们只关心<strong>对提升目标类别 $c$ 得分起正向支撑作用</strong>的特征区域（负值像素多属于其他竞争类别）；当网络恰为“卷积 + GAP + 单层线性分类头”结构时，$\alpha_k^c$ 在数学上严格退化为 CAM 的分类权重 $w_k^c$，可见 CAM 正是 Grad-CAM 的特例。</li>
  <li><strong>类别判别性与“捷径作弊”诊断</strong>：观察上图 (b) 的猫狗同框原图，输入同一张图像，当查询类别设为 <code>'Cat'</code> 时（上排 c、f），Grad-CAM 红色高热区精准锁定右下方的虎斑猫；当查询类别改为 <code>'Dog'</code> 时（下排 i、l），高热区立即切换至左上方的斗牛犬。在工程实践中，Grad-CAM 最重要的用途正是排查数据集偏差导致的伪相关——例如分类器把照片判为“狼”，Grad-CAM 却显示热点全落在背景白雪而非动物躯干上，即可当场揪出模型学到了“有雪即是狼”的错误捷径。</li>
</ul>

<h3 data-block-id="b-ch11-3-interp-sub4">（4）黑盒遮挡验证与视觉 Transformer 的自注意力图</h3>
<ul data-block-id="b-ch11-3-other-interp">
  <li><strong>无需内部梯度的黑盒遮挡归因（Occlusion Sensitivity）</strong>：如果面对的是无法读取内部特征与梯度的封闭 API 模型，最朴素的验证办法就是拿一块灰色滑窗依次遮挡输入图像的不同位置并记录目标类别得分的跌幅（见上一幅图 b 第 5 列 Occlusion map：滑窗挡住猫脸时 <code>'Cat'</code> 得分暴跌呈深蓝热点，结论与单次反向传播的 Grad-CAM 高度印证，只是需滑窗前向推理几十上百次）。</li>
  <li><strong>视觉 Transformer 的自注意力图（Self-Attention Maps）</strong>：在 ViT 架构中，每一层的多头自注意力权重本身就显式记录了全局 <code>[CLS]</code> 标记正在关注哪些局部图像块。如下图所示，经自监督 DINO 训练的 ViT 无需任何人工框或掩膜标注，其末端 <code>[CLS]</code> 标记的自注意力热力图便自动勾勒出飞鸟、长颈鹿、帆船与宠物狗的完整前景轮廓：</li>
</ul>
${cf('b-ch11-3-attn-fig','ch11-3-interp-attn','自监督 DINO 训练后视觉 Transformer（ViT）末端 [CLS] 自注意力图自动涌现前景物体分割轮廓（Caron et al., ICCV 2021）')}

${disclosure('扩展阅读：更多降维与归因进阶方法速览（Isomap / LLE、Grad-CAM++ / Score-CAM、积分梯度与 LIME / SHAP）',H`
<ul data-block-id="b-ch11-3-interp-ext-list">
  <li><strong>其他经典降维分支</strong>：有监督线性降维常用<strong>线性判别分析（LDA）</strong>最大化类间散度与类内散度之比；早期流形降维还包括沿近邻图最短路保持测地线距离的 <strong>Isomap</strong> 以及保持局部近邻线性重构权重的 <strong>LLE</strong>。</li>
  <li><strong>CAM 家族后续改进</strong>：针对同一图中存在多个同类目标或梯度饱和问题，<strong>Grad-CAM++</strong> 引入二阶与三阶偏导加权；<strong>Score-CAM</strong> 则彻底不用反向梯度，直接将各通道归一化特征图作为掩膜遮住原图送入前向传播，以目标得分增量作为通道权重。</li>
  <li><strong>像素级梯度与博弈论黑盒归因</strong>：直接对输入像素求偏导（Saliency / Guided Backprop）或沿全黑基线到原图的直线对输入梯度做路径积分（<strong>积分梯度 Integrated Gradients</strong>，满足归因完备性公理）能精确到单像素边缘，常与 Grad-CAM 相乘（Guided Grad-CAM）兼顾细边缘与类别区分度；而通用黑盒解释工具 <strong>LIME</strong> 与 <strong>SHAP</strong> 则通过对 SLIC 超像素块做随机开关掩码采样，拟合局部线性代理模型或计算合作博弈 Shapley 贡献值。</li>
</ul>`)}

${codeExample('b-ch11-3-deep-gradcam-code', {
  kind: 'library',
  title: '截取预训练 ResNet 全局平均池化（GAP）深度特征并计算 Grad-CAM 判别热力图',
  matlab: {
    filename: 'deep_feature_and_gradcam.m',
    env: '需要 MATLAB Deep Learning Toolbox 及 ResNet-18 预训练模型支持包（R2020b+ 内置 gradCAM）。',
    key: H`net = resnet18;
I_in = imresize(I_rgb, net.Layers(1).InputSize(1:2));
% 1. 截取末端分类头前的全局平均池化层 'pool5'，获得 1×512 深度全局特征向量
deepVec = squeeze(activations(net, I_in, 'pool5'))';
% 2. 计算预测类别对应的 Grad-CAM 空间判别热力图
label = classify(net, I_in);
scoreMap = gradCAM(net, I_in, label);`,
    full: H`clear; clc; close all;
net = resnet18;
I_rgb = imread('peppers.png');
inSize = net.Layers(1).InputSize(1:2);
I_in = imresize(I_rgb, inSize);

% 1. 提取全局平均池化层 'pool5' 的 512 维深度全局特征并做 L2 归一化
deepVec = squeeze(activations(net, I_in, 'pool5'))';
deepVecNorm = deepVec / norm(deepVec);
fprintf('ResNet-18 GAP 深度全局特征维度: 1 × %d\\n', numel(deepVecNorm));

% 2. 计算并叠加显示 Grad-CAM 热点区域
[predLabel, scores] = classify(net, I_in);
camMap = gradCAM(net, I_in, predLabel);

figure('Position', [100, 100, 680, 320]);
subplot(1, 2, 1); imshow(I_in); title('输入彩色图像');
subplot(1, 2, 2); imshow(I_in); hold on;
imagesc(camMap, 'AlphaData', 0.48); colormap jet; colorbar;
title(sprintf('Grad-CAM 热点定位 (%s)', string(predLabel)));`
  },
  python: {
    filename: 'deep_feature_and_gradcam.py',
    env: '依赖 numpy, matplotlib, scikit-image, torch, torchvision：pip install numpy matplotlib scikit-image torch torchvision',
    key: H`# 1. 预训练 ResNet-18：在 avgpool 层截取 512 维全局特征；在 layer4 挂载钩子计算 Grad-CAM
feat_gap = backbone_to_avgpool(inp).flatten(1)          # (1, 512) 深度全局特征
score = logits[0, target_cls]; score.backward()         # 对目标类别得分反向传播
alpha = grads.mean(dim=(2, 3), keepdim=True)            # 全局平均池化梯度得通道权重 α_k^c
grad_cam = torch.relu((alpha * acts).sum(dim=1))        # ReLU(∑ α_k^c A^k)`,
    full: H`import numpy as np
import matplotlib.pyplot as plt
from skimage import data, transform
import torch
from torchvision import models, transforms

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img_np = data.chelsea()                                 # 300×451×3 真实猫咪彩色图
weights = models.ResNet18_Weights.DEFAULT
net = models.resnet18(weights=weights).eval()

# 注册前向与反向钩子：捕获最后一层卷积 layer4 的特征图 A^k 及其梯度 ∂y^c/∂A^k
saved = {}
net.layer4.register_forward_hook(lambda m, i, o: saved.setdefault('act', o))
net.layer4.register_full_backward_hook(lambda m, gi, go: saved.setdefault('grad', go[0]))
net.avgpool.register_forward_hook(lambda m, i, o: saved.setdefault('gap', o.detach().flatten()))

inp = weights.transforms()(transforms.ToPILImage()(img_np)).unsqueeze(0)
logits = net(inp)
top_cls = int(logits.argmax(dim=1).item())
cls_name = weights.meta['categories'][top_cls]

net.zero_grad()
logits[0, top_cls].backward()

# 1. 提取 512 维 GAP 深度全局特征
deep_vec = saved['gap'].numpy()
print(f'预测类别: {cls_name} | GAP 深度全局特征维度: {deep_vec.shape}')

# 2. 按公式计算 Grad-CAM: ReLU(sum_k alpha_k * A^k)
acts = saved['act'][0]                                  # (512, 7, 7)
grads = saved['grad'][0]                                # (512, 7, 7)
alpha = grads.mean(dim=(1, 2), keepdim=True)            # (512, 1, 1)
cam = torch.relu((alpha * acts).sum(dim=0)).detach().numpy()
cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)
cam_up = transform.resize(cam, img_np.shape[:2], order=1, anti_aliasing=True)

fig, axes = plt.subplots(1, 2, figsize=(7.6, 3.4))
axes[0].imshow(img_np); axes[0].set_title('输入图像'); axes[0].axis('off')
axes[1].imshow(img_np); axes[1].imshow(cam_up, cmap='jet', alpha=0.46)
axes[1].set_title(f'Grad-CAM 判别热点 ({cls_name})'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-3-3-review')}
${quiz('deep-feat-gradcam-quiz',H`关于深度全局特征的提取位置与深度模型可解释性方法，下列说法<strong>正确</strong>的是：`,['将 ImageNet 预训练 ResNet-50 迁移用于医学细胞图像检索时，最合理的做法是保留最末端的 1000 维 Softmax 类别概率输出作为通用全局特征','激活最大化（Activation Maximization）是在保持单张测试照片不变的前提下微调网络卷积核权重；而 Grad-CAM 必须先把网络末端改造成“GAP + 单层全连接”才能计算','通常应去掉绑定原任务的末端分类头，从 ResNet 的全局平均池化（GAP）层、ViT 的 [class] 汇聚向量、自编码器中间瓶颈层或 BiGAN 的编码器输出端提取紧凑特征；Grad-CAM 则通过对目标类别得分关于末端卷积特征图的偏导数做空间平均加权并经 ReLU 定位正向判别热点'],2,H`预训练网络最末端的 1000 类 Softmax 输出已高度坍缩至旧数据集特定类别，通用全局特征应当在分类头之前截取（如 CNN 的 GAP 层、ViT 的 <code>[class]</code> 标记输出、自编码器紧凑瓶颈层或 BiGAN 的编码器 $\mathcal{E}(\mathbf{x})$ 输出）。激活最大化是<strong>固定网络权重、通过梯度上升调优输入图像像素</strong>以合成神经元偏好的视觉模式；而 Grad-CAM 借助反向梯度求通道权重 $\alpha_k^c$，无需像早期 CAM 那样强行修改或重训网络结构。`)}
`));
