/* 第 7 章：小波与其他图像变换 */
'use strict';

cp('7','0','ch7-intro','正交变换与小波导读','换一套标准图案拆解图像 · 能量集中、空间定位与多尺度分解',reading(H`
<p data-block-id="b-ch7-intro-lead">逐个像素记录一幅图像，就像逐毫秒抄写整首交响乐的气压读数——虽然忠实，却塞满了相邻像素反反复复的近似数值。第 4 章的傅里叶变换让我们第一次尝到了“换一套视角看图像”的甜头：把画面拆成不同快慢的正弦波后，平缓底色与锐利边缘立刻按频率分了家。但真正动手做图像压缩或保边去噪时，傅里叶变换还有两处让人头疼的短板：一是它输出复数，且默认把图像块首尾硬拼成周期图案，极易在块接缝处撞出本来没有的“假边缘”；二是<strong>每一条正弦波都从头铺到尾横跨整幅画，频谱只告诉你“图里出现过哪些频率”，却彻底忘掉了“这道边缘究竟落在画面的哪个位置”</strong>。</p>
<p data-block-id="b-ch7-intro-thread">本章就顺着一个最朴素的问题展开——<strong>“能不能换一套更趁手的标准图案来拆解图像？”</strong>先看下方同一幅建筑照片在三种视角下的模样，全章的演进脉络便一目了然：</p>

${cf('b-ch7-intro-fig','ch7-0-intro-visual','同一幅建筑实拍图的三种记录视角：逐像素灰度矩阵（左）→ 8×8 余弦变换将能量聚向左上角（中）→ 二维小波同时保留粗略缩略图与横、竖、斜边缘的空间位置（右）')}

<h2 data-block-id="b-ch7-intro-sections">全章五节的演进路线</h2>
<p data-block-id="b-ch7-intro-s1">前两节先解决<strong>“怎样不用复数，就能把整块像素的能量收拢到寥寥几个数字里”</strong>：<a href="#image-transforms">7.1 节</a>把图像变换讲成一场直观的“标准瓷砖拼图”——任何 $N\times N$ 小图块都可以由 $N^2$ 块固定图案按权重叠放出来，写成矩阵乘法就是干净利落的 $\mathbf{T} = \mathbf{A}\mathbf{F}\mathbf{A}^T$，既保证总能量分毫不差，又把大头能量挤进左上角；<a href="#dct-transforms">7.2 节</a>顺势请出工程界的绝对主力——<strong>离散余弦变换（DCT）</strong>，看它如何用“照镜子对折”的巧劲消除傅里叶变换的边界断崖，在真实照片分块实验中完胜 DFT 与方波变换（WHT）。</p>
<p data-block-id="b-ch7-intro-s2">后三节接着攻克<strong>“既要知道变化有多快（频率），又要钉死变化在哪儿（位置）”</strong>：<a href="#time-frequency-haar">7.3 节</a>从最简单的<strong>哈尔（Haar）变换</strong>算起，其实质不过是小学生都会的“相邻两数求平均留作粗轮廓、相邻两数求差抓局部跳变”；<a href="#fast-wavelet">7.4 节</a>把生硬的方波升级成光滑的局部小波，并展示只需“滤波 + 隔点取一”就能在 $O(N)$ 线性时间内飞快算完多级分解；最后 <a href="#wavelet-2d">7.5 节</a>回到二维真实照片，把画面拆成缩略图与横、竖、斜三张边缘细节图，顺手做成“剃掉满屏噪点却不糊边缘”的<strong>小波阈值去噪</strong>。</p>

<h2 data-block-id="b-ch7-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch7-goal-1">理解“基图像瓷砖加权拼图”的物理图景，掌握二维正交矩阵变换对 $\mathbf{T}=\mathbf{A}\mathbf{F}\mathbf{A}^T$ 与 $\mathbf{F}=\mathbf{A}^T\mathbf{T}\mathbf{A}$，能通过手算检验能量守恒与能量集中比例。</li>
  <li data-block-id="b-ch7-goal-2">看懂 DCT 隐含的“镜像对折延拓”为什么能消除块边界人工跳变，明确它在自然图像分块表示中优于 DFT 和 WHT 的原因。</li>
  <li data-block-id="b-ch7-goal-3">能手算短序列的多级 Haar 均值与差值分解，理解快速小波变换双通道滤波器组的结构及其 $O(N)$ 复杂度来源。</li>
  <li data-block-id="b-ch7-goal-4">能准确判读二维小波四个子带（<code>LL, LH, HL, HH</code>）各自点亮什么方向的边缘，并掌握软阈值与硬阈值去噪的思路。</li>
</ul>

<h2 data-block-id="b-ch7-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch7-qp-list">
  <li><strong>可分离二维正交变换与能量守恒</strong>：正交矩阵 $\mathbf{A}$ 满足 $\mathbf{A}\mathbf{A}^T=\mathbf{I}$（逆矩阵即转置），二维变换写作 $\mathbf{T}=\mathbf{A}\mathbf{F}\mathbf{A}^T$、逆变换 $\mathbf{F}=\mathbf{A}^T\mathbf{T}\mathbf{A}=\sum T(u,v)\mathbf{S}_{u,v}$（基图像 $\mathbf{S}_{u,v}=\mathbf{a}_u\mathbf{a}_v^T$）；正交变换只相当于换坐标系，<strong>总平方能量 $\sum F^2 = \sum T^2$ 严格不变</strong>，所谓“能量集中”是把分散在各像素的能量聚拢到少数低频系数上。<a class="qp-ref" href="#image-transforms">7.1 节</a></li>
  <li><strong>DCT 镜像延拓优势与 K-L 变换定位</strong>：DFT 默认首尾周期拼接，块左右两端亮度不同时会撞出人工断崖并泄露高频能量；<strong>DCT 等价于镜像偶对称折返，消除了人为边界断崖</strong>，纯实数运算且能量集中度极度逼近理论最优（但因依赖每张图自身统计协方差而无固定通用基的）K-L 变换（KLT / PCA）。<a class="qp-ref" href="#image-transforms">7.1 节</a><a class="qp-ref" href="#dct-transforms">7.2 节</a></li>
  <li><strong>局部空间定位与 Haar 多尺度分解</strong>：全局正余弦波铺满整幅图，“只知频率、不知位置”；小波采用自动伸缩的探测窗口（测慢趋势用宽窗、抓急跳变用窄窗）；最简 Haar 变换通过相邻像素求均（留粗概貌）与求差（抓局部跳变）实现逐级多尺度分解。<a class="qp-ref" href="#time-frequency-haar">7.3 节</a></li>
  <li><strong>Mallat 快速小波变换（FWT）</strong>：每一级用低通与高通两个短滤波器配合 2 倍隔点下采样拆出近似与细节，下一级只对点数减半的低频近似继续拆解，总计算量为线性的 $O(N)$。<a class="qp-ref" href="#fast-wavelet">7.4 节</a></li>
  <li><strong>二维 DWT 四子带方向与阈值去噪</strong>：每级分解生成左上 <code>LL</code>（半尺寸缩略图）、右上 <code>LH</code>（水平横边细节）、左下 <code>HL</code>（垂直竖边细节）、右下 <code>HH</code>（对角细节）；真实边缘浓缩为少数大系数而白噪声摊薄为大量小系数，对细节子带做硬阈值或连续平滑的软阈值收缩即可保边去噪。<a class="qp-ref" href="#wavelet-2d">7.5 节</a></li>
</ul>
`));

cp('7','1','image-transforms','线性矩阵变换与二维基图像','用标准图案瓷砖拼照片 · 二维正交变换 T = AFAᵀ · 能量守恒与能量集中手算',reading(H`
<p data-block-id="ch7-1-hook">日常存一张 $8\times 8$ 的小图像块，最老实的办法是挨个记下 64 个格子的灰度值。但请先看下方从摄影师实拍图（人物头部与明亮天空的斜向交界处）抠出来的一块真实 $8\times 8$ 像素：尽管里面有 64 个各不相同的数字，它呈现出的图案其实非常单纯——“右上角天空亮、左下角头发暗”。<strong>如果我们预先准备一套画着平涂底色、左右渐变、上下渐变和条纹的“标准图案瓷砖”，是不是只要挑出三五块瓷砖叠在一起，就能把这块真实画面八九不离十地拼出来？</strong></p>

${cf('ch7-1-puzzle-fig','ch7-1-real-patch-puzzle','真实照片 8×8 局部拼图实验：无需死记全部 64 个像素，只挑出权重最大的前 3 块平滑瓷砖叠放，就能还原 95% 以上的波动结构；用到前 8 块时肉眼已几乎难辨差异')}

<p data-block-id="ch7-1-idea">这幅“用少数几块标准瓷砖拼出原图”的画面，就是本章所有<strong>正交图像变换</strong>最朴素的本质。下面我们用最简单的线性代数，把“挑瓷砖、算份数、拼回去”写成一套通用公式。</p>

<h2 data-block-id="ch7-1-1d-matrix">1. 拆装自如的秘诀：正交变换矩阵 $\mathbf{A}$</h2>
<p data-block-id="ch7-1-1d-text">先从一排长度为 $N$ 的像素列向量 $\mathbf{f} = [f(0), f(1), \dots, f(N-1)]^T$ 说起。我们要挑选 $N$ 条固定不变的“标准波形” $\mathbf{a}_0, \mathbf{a}_1, \dots, \mathbf{a}_{N-1}$ 当作尺子。怎样挑尺子最省心？只需满足两条规矩：第一，每条波形自身平方和等于 $1$（单位长度）；第二，任意两条不同波形逐点相乘再相加严格等于 $0$（互不重叠干扰，即<strong>两两正交</strong>）。</p>
<p data-block-id="ch7-1-1d-ortho">把这 $N$ 条标准波形横着叠成矩阵的 $N$ 行，就得到了 $N \times N$ 的<strong>正交变换矩阵 $\mathbf{A}$</strong>。它有一个让工程师喜出望外的好性质：因为行与行两两垂直且长度为 $1$，矩阵乘上自己的转置恰好等于单位阵（$\mathbf{A}\mathbf{A}^T = \mathbf{A}^T\mathbf{A} = \mathbf{I}$），也就是说<strong>求逆矩阵根本不用解方程，把矩阵行列对调（转置 $\mathbf{A}^T$）就是逆变换！</strong></p>
${formula('ch7-1-1d-eq',H`\mathbf{t} = \mathbf{A}\mathbf{f},\qquad \mathbf{f} = \mathbf{A}^T\mathbf{t} = \sum_{u=0}^{N-1} t(u)\,\mathbf{a}_u`,'正变换 t = Af 逐行做内积，算出原信号里含有多少份第 u 号标准波形；逆变换 f = Aᵀt 把各波形按份数 t(u) 重新叠回原信号。')}
<p data-block-id="ch7-1-2d-text">从一排像素推广到 $N \times N$ 的二维图像块 $\mathbf{F}$，只需分两步走——<strong>先拿 $\mathbf{A}$ 对图像的每一列做一次一维变换（左乘 $\mathbf{A}$），再拿同一个 $\mathbf{A}$ 对结果的每一行做一次一维变换（右乘 $\mathbf{A}^T$）</strong>，就得到了贯穿全章的二维正交变换对：</p>
${formula('ch7-1-2d-eq',H`\mathbf{T} = \mathbf{A}\mathbf{F}\mathbf{A}^T,\qquad \mathbf{F} = \mathbf{A}^T\mathbf{T}\mathbf{A}`,'F 是 N×N 原始像素块，T 是算出的 N×N 变换系数矩阵；若矩阵含复数（如傅里叶基），把转置 T 换成共轭转置即可。')}

<h2 data-block-id="ch7-1-basis-img">2. 什么是“基图像”？——亲手算懂能量守恒与能量集中</h2>
<p data-block-id="ch7-1-basis-text">把逆变换 $\mathbf{F} = \mathbf{A}^T\mathbf{T}\mathbf{A}$ 拆开来写，每一项外积 $\mathbf{S}_{u,v} = \mathbf{a}_u \mathbf{a}_v^T$（竖着摆一列 $\mathbf{a}_u$，横着乘一行 $\mathbf{a}_v^T$）就是一张固定不变的 $N \times N$ 小图案，称为第 $(u,v)$ 号<strong>基图像（Basis Image）</strong>——也就是开头图里那一套“标准图案瓷砖”：</p>
${formula('ch7-1-basis-eq',H`\mathbf{F} = \sum_{u=0}^{N-1}\sum_{v=0}^{N-1} T(u,v)\,\mathbf{S}_{u,v},\qquad \mathbf{S}_{u,v} = \mathbf{a}_u \mathbf{a}_v^T`,'系数 T(u,v) 的大白话含义：要拼出原图块 F，第 (u,v) 号标准瓷砖需要掺入多少份权重。')}
<p data-block-id="ch7-1-hand-calc">光看字母不够踏实，我们亲手算一个 $2 \times 2$ 的小例子（冈萨雷斯例 7.2）。取两条最简单的正交单位向量 $[1, 1]/\sqrt{2}$（管求和）与 $[1, -1]/\sqrt{2}$（管求差）拼成矩阵 $\mathbf{A}$，作用在一块 $2 \times 2$ 像素 $\mathbf{F}$ 上：</p>
${formula('ch7-1-ex72',H`\mathbf{A} = \frac{1}{\sqrt{2}}\begin{bmatrix}1 & 1 \\ 1 & -1\end{bmatrix},\quad \mathbf{F} = \begin{bmatrix}20 & 63 \\ 21 & 128\end{bmatrix}\quad\Longrightarrow\quad \mathbf{T} = \mathbf{A}\mathbf{F}\mathbf{A}^T = \frac{1}{2}\begin{bmatrix}1 & 1 \\ 1 & -1\end{bmatrix}\begin{bmatrix}20 & 63 \\ 21 & 128\end{bmatrix}\begin{bmatrix}1 & 1 \\ 1 & -1\end{bmatrix} = \begin{bmatrix}116 & -75 \\ -33 & 32\end{bmatrix}`)}
<p data-block-id="ch7-1-energy-rule">别小看这四个算出来的数字，它们其实干了四件一目了然的事：$116$ 是四格总亮度的折半（整体有多亮），$-75$ 是左列减右列的亮度差，$-33$ 是上行减下行的亮度差，$32$ 则是对角交叉差！再核对一下平方和，正交变换最核心的两条看家本领便水落石出：</p>
<ul data-block-id="ch7-1-props">
  <li><strong>总能量分毫不差（能量守恒）</strong>：原像素四个数的平方和为 $20^2 + 63^2 + 21^2 + 128^2 = 21194$；变换后四个系数的平方和为 $116^2 + (-75)^2 + (-33)^2 + 32^2 = 13456 + 5625 + 1089 + 1024 = 21194$，一分不多、一分不少！正交变换就像在空间里把坐标轴转了个方向，向量的真实长度绝不会凭空变大或缩小。</li>
  <li><strong>大头全归了前几项（能量集中 / 去相关）</strong>：变换前四个像素各占一块数值；变换后光左上角均值项 $T(0,0)=116$ 一个数就揽下了总能量的 $13456 / 21194 \approx \mathbf{63.5\%}$，加上 $T(0,1)=-75$ 两项更是集中了 $\mathbf{90.0\%}$ 的能量！因为自然照片里相邻像素本来就差不多亮，做完求和与求差后，<strong>大头能量全涌向了代表整体趋势的前几块瓷砖，剩下代表细碎差异的瓷砖权重全都变得很小</strong>——后面做压缩时扔掉那些接近零的小尾巴，画面自然几乎不受伤。</li>
</ul>
<p data-block-id="ch7-1-lab-lead">如果在 $8 \times 8$ 小块上取最平庸的单位阵 $\mathbf{A} = \mathbf{I}$（逐像素脉冲基），每块瓷砖只点亮 1 个像素格、其余 63 格全黑，那就退化回了死记 64 个像素；而只要把 $\mathbf{A}$ 换成平滑余弦波、正负方波或局部阶跃波（具体公式将在 7.2 与 7.3 节展开），外积 $\mathbf{S}_{u,v} = \mathbf{a}_u \mathbf{a}_v^T$ 就会变出 64 块各具神通的图案瓷砖。先在下方图谱中点击任意瓷砖看清它的长相，再到第二个实验里亲手从真实照片上抓块拼图：</p>
`)+lab('basis-images-lab','四类 8×8 正交变换的 64 块“基图像瓷砖”图谱','可从“标准单位脉冲基（A = I，每次只亮 1 个像素）”切换至余弦波瓷砖、方波瓷砖与局部阶跃瓷砖；中灰代表 0、亮白为正、深黑为负，点击任意 (u, v) 小格可放大查看它如何由一列波形乘一行波形生成。')+lab('patch-tile-puzzle-lab','在真实照片上任取 8×8 小块：用前 K 块标准瓷砖现场拼图','点击左侧摄影师或建筑照片的任意边缘、天空或衣领处抓取真实 8×8 像素块，拖动滑块只拿权重最大的前 K 块瓷砖叠放，对比余弦瓷砖、方波瓷砖与逐像素单点脉冲在相同块数下的还原清晰度。')+reading(H`
${disclosure('扩展阅读：数学上有没有“能量最集中”的冠军瓷砖？——K-L 变换（KLT / 主成分分析 PCA）','<p>既然我们希望用尽可能少的几块瓷砖收拢最多的能量，数学上确实存在理论第一名——<strong>K-L 变换（Karhunen–Loève Transform，在数据分析中就是大家熟知的主成分分析 PCA）</strong>。它专门统计当前这张照片所有小块的协方差矩阵，算出特征向量当作量身定制的瓷砖，能保证变换后各系数之间相关性彻底清零。但它的麻烦也出在“量身定制”上：每换一张照片，整套 64 块瓷砖都得重算一遍，既没有通用快速算法，发图片时还得把这套专属瓷砖一起打包发给对方。而下一节要讲的离散余弦变换（DCT）采用永远固定的一套余弦瓷砖，在自然照片上的能量集中本领却紧咬 K-L 变换不放，因此成了工程标准的首选。</p>','ch7-1-klt-ext')}
${codeExample('ch7-1-code', {
  title: '构造 8×8 正交矩阵并验证“64 块基图像瓷砖加权拼图 = 原图像块”',
  matlab: {
    filename: 'ch7_1_orthogonal_basis_demo.m',
    key: H`A2 = [1 1; 1 -1] / sqrt(2);           % 2×2 求和/求差正交矩阵
A  = kron(A2, kron(A2, A2));          % 扩展为 8×8 实正交阵 (满足 A*A' = I)
S_1_2 = A(2, :)' * A(3, :);           % 外积生成第 (u=1, v=2) 号基图像瓷砖
T = A * F * A';                       % 正变换算各块瓷砖权重（sum(T(:).^2) == sum(F(:).^2)）
F_rec = A' * T * A;                   % 逆变换仅需转置相乘即可无损拼回原块`,
    full: H`clear; clc;
A2 = [1 1; 1 -1] / sqrt(2);
A  = kron(A2, kron(A2, A2));
fprintf('正交性核验 ||A*A'' - I|| = %.2e\\n', norm(A * A' - eye(8), 'fro'));

% 构造一个左暗右亮的真实感 8×8 斜向渐变块 F
[X, Y] = meshgrid(0:7, 0:7);
F = round(40 + 18 * X + 8 * Y);

T = A * F * A';
F_rec = A' * T * A;
fprintf('原像素块总平方能量 = %.1f | 变换系数总平方能量 = %.1f\\n', sum(F(:).^2), sum(T(:).^2));

% 按权重从大到小排序，验证只取前 4 块瓷砖就能还原绝大多数能量
[~, idx] = sort(abs(T(:)), 'descend');
T_top4 = zeros(8, 8);
T_top4(idx(1:4)) = T(idx(1:4));
F_top4 = A' * T_top4 * A;
fprintf('仅用前 4/64 块瓷砖收拢能量比例 = %.2f%%, 重建均方根误差 = %.2f 灰阶\\n', ...
    100 * sum(T_top4(:).^2) / sum(T(:).^2), sqrt(mean((F(:) - F_top4(:)).^2)));`
  },
  python: {
    filename: 'ch7_1_orthogonal_basis_demo.py',
    env: '仅依赖 numpy：pip install numpy',
    key: H`A2 = np.array([[1.0, 1.0], [1.0, -1.0]]) / np.sqrt(2.0)
A  = np.kron(A2, np.kron(A2, A2))     # 构造 8×8 实正交基矩阵 (满足 A @ A.T = I)
S_1_2 = np.outer(A[1, :], A[2, :])    # 外积生成 (u=1, v=2) 号基图像瓷砖
T = A @ F @ A.T                       # 二维正变换算各瓷砖权重
F_rec = A.T @ T @ A                   # 二维逆变换转置拼回原图块`,
    full: H`import numpy as np

A2 = np.array([[1.0, 1.0], [1.0, -1.0]]) / np.sqrt(2.0)
A = np.kron(A2, np.kron(A2, A2))
print(f"正交性误差 ||A @ A.T - I|| = {np.linalg.norm(A @ A.T - np.eye(8)):.2e}")

# 构造一个左暗右亮的 8×8 渐变像素块 F
y, x = np.mgrid[0:8, 0:8]
F = np.round(40 + 18 * x + 8 * y).astype(np.float64)

T = A @ F @ A.T
F_rec = A.T @ T @ A
print(f"原像素总平方能量 = {np.sum(F**2):.1f} | 变换域总平方能量 = {np.sum(T**2):.1f}")

# 用 64 块外积基图像瓷砖按权重叠加核对，并测试只用前 4 块瓷砖
flat_order = np.argsort(np.abs(T).ravel())[::-1]
T_top4 = np.zeros_like(T)
T_top4.ravel()[flat_order[:4]] = T.ravel()[flat_order[:4]]
F_top4 = sum(T_top4[u, v] * np.outer(A[u], A[v]) for u in range(8) for v in range(8))
pct = 100.0 * np.sum(T_top4**2) / np.sum(T**2)
rmse = np.sqrt(np.mean((F - F_top4) ** 2))
print(f"仅用前 4/64 块瓷砖收拢能量 = {pct:.2f}% | 拼图 RMSE = {rmse:.2f} 灰阶")`
  }
})}
${reviewHeading('b-ch7-1-review')}
${quiz('ch7-1-quiz','设 A 为 8×8 实正交变换矩阵（满足 AAᵀ = I），对任意 8×8 图像块 F 计算变换 T = AFAᵀ。把原像素块 F 里 64 个数的平方和，与变换系数 T 里 64 个数的平方和相比，结果如何？',['T 的平方和更大，因为能量被放大集中了','两者严格相等，正交变换只把能量重新归拢到少数系数上，总能量分毫不差','T 的平方和缩小为原来的 1/64'],1,'实正交变换相当于高维空间里的刚体旋转或镜像翻转，全部元素的平方和 ∑F² = ∑T² 严格守恒；所谓“能量集中”，是指原本散落在 64 个像素上的能量被汇集到了左上角少数几个系数中。')}
`));

cp('7','2','dct-transforms','离散余弦变换与实值正交变换','照镜子对折消除边界断崖 · 二维 DCT 公式 · 只用加减法的方波 WHT · 真图分块对决',reading(H`
<p data-block-id="ch7-2-hook">学完第 4 章的傅里叶变换后，大家几乎都会冒出一个疑问：<strong>既然二维傅里叶变换（DFT）早就有了飞快的 FFT 算法，为什么后来通行全世界的照片与视频标准偏偏不用它，而众口一词地选了离散余弦变换（Discrete Cosine Transform, DCT）？</strong></p>

<h2 data-block-id="ch7-2-even-ext">1. 核心秘密：把“首尾硬撞的断崖”变成“照镜子对折的缓坡”</h2>
<p data-block-id="ch7-2-even-text">表面上看，DCT 全程只算实数余弦、没有虚部，比复数 DFT 省事一半；但它真正压倒性的胜算，藏在<strong>把照片切成小块以后的边界接缝</strong>里！</p>
<p data-block-id="ch7-2-even-explain">自然照片切出来的 $8\times 8$ 或 $24$ 像素小条里，最常见的就是脸颊、天空、墙面那种“左边偏暗、右边偏亮”的平缓过渡。我们直接从真实照片上抽出一行 24 像素的平缓渐变，看看 DFT 和 DCT 在暗地里各自对它干了什么：</p>

${cf('ch7-2-real-ext-fig','ch7-2-dct-vs-dft-real','从真实照片抽出一行 24 像素平缓渐变：DFT 默认首尾周期硬接，在交界处撞出 190→48 的人工悬崖，迫使大量高频波去修补断口（第 1 项仅占 60.8%）；DCT 等价于先照镜子左右对折再延拓，暗接暗、亮接亮毫无断崖，仅第 1 项余弦波就收拢了 98.5% 的波动能量')}

<p data-block-id="ch7-2-even-summary">看清这张对比图，道理简直再明白不过：<strong>DFT 默认把小块当成瓷砖头尾顺着贴</strong>，每块最右边的亮像素旁边突然撞上下一块最左边的暗像素，凭空造出一道原图里根本没有的陡峭悬崖，白白耗费一大串高频系数去填补这道假断崖；而 <strong>DCT 在数学上等价于先把这段信号像照镜子一样左右翻折成 $2N$ 点偶对称波形</strong>，折返处亮端接亮端、暗端接暗端，顺滑得没有一丝棱角，一两条慢悠悠的低频余弦拱线就能把整段趋势贴得服服帖帖！</p>

<h2 data-block-id="ch7-2-dct-def">2. 一维与二维离散余弦变换（DCT）公式怎么读</h2>
<p data-block-id="ch7-2-dct-text">工程和教材里通用的标准形式叫 <strong>DCT-II</strong>。设一排像素有 $N$ 个点（位置下标 $x = 0, \dots, N-1$，频率下标 $u = 0, \dots, N-1$），它的正变换矩阵第 $u$ 行就是一条在区间内拱起 $u$ 个半波的余弦曲线：</p>
${formula('ch7-2-dct1d',H`T(u) = \alpha(u)\sum_{x=0}^{N-1} f(x)\cos\!\left[\frac{(2x+1)u\pi}{2N}\right],\qquad \alpha(u) = \begin{cases}\sqrt{1/N}, & u = 0 \\ \sqrt{2/N}, & u = 1,2,\dots,N-1\end{cases}`,'括号里的 (2x+1) 相当于在每个像素格正中间采样，使左右两端的镜面恰好落在第 0 格左沿与最后一格右沿，镜像对折后正弦虚部全部抵消为零。')}
<p data-block-id="ch7-2-dct2d-text">把它代入上一节的“先算列、再算行”矩阵乘法 $\mathbf{T} = \mathbf{A}_C\mathbf{F}\mathbf{A}_C^T$，<strong>二维 $N \times N$ 离散余弦正变换与逆变换</strong>就顺理成章写出来了：</p>
${formula('ch7-2-dct2d',H`T(u,v) = \alpha(u)\alpha(v)\sum_{x=0}^{N-1}\sum_{y=0}^{N-1} f(x,y)\cos\!\left[\frac{(2x+1)u\pi}{2N}\right]\cos\!\left[\frac{(2y+1)v\pi}{2N}\right]`)}
${formula('ch7-2-idct2d',H`f(x,y) = \sum_{u=0}^{N-1}\sum_{v=0}^{N-1} \alpha(u)\alpha(v)\,T(u,v)\cos\!\left[\frac{(2x+1)u\pi}{2N}\right]\cos\!\left[\frac{(2y+1)v\pi}{2N}\right]`,'左上角第一格 T(0,0) 处 cos 0 = 1，算出来的就是整块像素的平均总亮度，俗称“直流系数（DC）”；其余描述明暗起伏的项统称“交流系数（AC）”。')}
<p data-block-id="ch7-2-dct-hand">拿四点均匀斜坡 $f = [10, 20, 30, 40]$（$N=4$）心算验证一下：直流项 $T(0) = \frac{1}{2}(10+20+30+40) = 50$；第一条半拱余弦波 $T(1) \approx -22.30$；第二项因左右对称正负相消严格得 $T(2) = \mathbf{0}$，最高频项也只有微不足道的 $T(3) \approx -1.58$——整条斜坡 $99.5\%$ 的起伏能量全被 $T(1)$ 一个数装进了口袋！</p>

<h2 data-block-id="ch7-2-wht">3. 沃尔什—阿达玛变换（WHT）：连乘法都省掉的 $\pm 1$ 方波瓷砖</h2>
<p data-block-id="ch7-2-wht-text">既然余弦波这么好用，早年硬件工程师还琢磨过另一个极端偷懒的主意：<strong>余弦值全是带小数点的无理数，能不能干脆连小数乘法都省掉，只用 $+1$ 和 $-1$ 来造一套正交矩阵？</strong>这就是<strong>沃尔什—阿达玛变换（Walsh–Hadamard Transform, WHT）</strong>。当长度 $N = 2^n$ 时，它像细胞分裂一样用 $2\times 2$ 积木成倍复制出来：</p>
${formula('ch7-2-hadamard',H`\mathbf{H}_1 = [1],\qquad \mathbf{H}_{2k} = \begin{bmatrix}\mathbf{H}_k & \mathbf{H}_k \\ \mathbf{H}_k & -\mathbf{H}_k\end{bmatrix},\qquad \mathbf{A}_W = \frac{1}{\sqrt{N}}\,\operatorname{sort}_{\mathrm{seq}}(\mathbf{H}_N)`,'把生成矩阵的各行按正负变号次数（称为“序率”，相当于方波跳变快慢）从 0 到 N−1 排好队再除以 √N，就是正交 WHT 矩阵。')}

${cf('ch7-2-waves-fig','ch7-2-cosine-vs-walsh-waves','前 4 条一维标准波形直观对比：DCT 基（左）是平滑拱起的余弦曲线，天生贴合照片里的柔和光影；WHT 基（右）全是棱角分明的 ±1 方波，算起来只需加减法，但拼斜坡时难免露出乐高积木般的台阶')}

<p data-block-id="ch7-2-lab-lead">一分耕耘一分收获：WHT 在微型单片机上只需做整数加减法就能飞速跑完，但拿直角方波去拼柔和的人脸和天空时，保留同样多的系数总会留下细碎的方块台阶。马上在下方实验中拿真实照片做一场公平较量——把整张照片切成 $8 \times 8$ 小块，分别用 <strong>DFT、WHT 和 DCT</strong> 变换后，每块<strong>只留下绝对值最大的前 $p\%$ 个系数</strong>，看看谁拼回来的照片最细腻干净：</p>
`)+lab('transform-compaction-lab','8×8 分块下 DFT、WHT 与 DCT 的真图截断重建同台对决','把保留比例滑块压低到 6%–12%（即每 64 个系数只留 4–8 个），直观对比左图 DFT 接缝处的明暗伪影、中图 WHT 的细碎方块锯齿，以及右图 DCT 依然柔和干净的画面与最高 PSNR。')+reading(H`
${disclosure('扩展阅读：傅里叶家族另外两位实数亲戚——离散正弦变换（DST）与哈特利变换（DHT）','<p>除了偶对称折返的 DCT，还有一种按“奇对称折返且强制边界归零”设计的<strong>离散正弦变换（DST）</strong>：它在已知边界温度恒为零的物理热传导方程里极好使，但普通照片切块边缘很少恰好全黑为零，拿去压照片反倒会在边界撞出跳变（现代 H.265/HEVC 视频标准只在方向性很强的残差小块里偶尔请它帮忙）。另一位亲戚<strong>离散哈特利变换（DHT）</strong>把 $\\cos\\theta + \\sin\\theta$ 合写成一个实核，正逆变换长相一模一样，但在分块能量集中度上同样不及消除边界断崖的 DCT。</p>','ch7-2-fourier-rel-ext')}
${codeExample('ch7-2-code', {
  kind: 'library',
  title: '对真实灰度图像做 8×8 分块 DCT 截断并重建对比（MATLAB / Python）',
  matlab: {
    filename: 'block_dct_demo.m',
    env: '需要 Image Processing Toolbox（提供 blockproc、dct2 与 idct2）。',
    key: H`T = blockproc(I, [8 8], @(b) dct2(b.data));  % 逐个 8×8 小块计算二维 DCT
T(abs(T) < 15) = 0;                          % 抹掉幅值小于 15 的微弱高频系数
I_rec = blockproc(T, [8 8], @(b) idct2(b.data)); % 逐块逆变换拼回全图`,
    full: H`clear; close all;
I = double(imread('cameraman.tif'));         % 也可换为任意本地灰度图

T = blockproc(I, [8 8], @(b) dct2(b.data));
zero_pct = mean(abs(T(:)) < 15) * 100;
T(abs(T) < 15) = 0;
I_rec = blockproc(T, [8 8], @(b) idct2(b.data));

psnr_val = 10 * log10(255^2 / mean((I(:) - I_rec(:)).^2));
subplot(1, 2, 1); imshow(I, [0 255]);     title('输入灰度原图');
subplot(1, 2, 2); imshow(I_rec, [0 255]);
title(sprintf('8×8 分块 DCT 重建（置零 %.1f%% 系数，PSNR = %.2f dB）', zero_pct, psnr_val));`
  },
  python: {
    filename: 'block_dct_demo.py',
    env: '依赖 numpy、scipy、pillow：pip install numpy scipy pillow',
    key: H`from scipy.fft import dctn, idctn
# 将 (H, W) 图像重排为 (H//8, W//8, 8, 8) 批量计算正交归一化 8×8 DCT
blocks = img.reshape(H // 8, 8, W // 8, 8).swapaxes(1, 2)
T = dctn(blocks, axes=(-2, -1), norm='ortho')
T[np.abs(T) < 15.0] = 0.0                    # 抹掉微弱高频系数
rec = idctn(T, axes=(-2, -1), norm='ortho').swapaxes(1, 2).reshape(H, W)`,
    full: H`import numpy as np
from PIL import Image
from scipy.fft import dctn, idctn

# 读取任意图片并裁剪为 8 的整数倍尺寸（若无本地图则生成平滑渐变测试图）
try:
    img = np.array(Image.open('input.png').convert('L'), dtype=np.float64)
except FileNotFoundError:
    y, x = np.mgrid[0:256, 0:256]
    img = 50 + 140 * np.exp(-((x - 120)**2 + (y - 110)**2) / (2 * 55**2))

H, W = (img.shape[0] // 8) * 8, (img.shape[1] // 8) * 8
img = img[:H, :W]

blocks = img.reshape(H // 8, 8, W // 8, 8).swapaxes(1, 2)
T = dctn(blocks, axes=(-2, -1), norm='ortho')
zero_pct = np.mean(np.abs(T) < 15.0) * 100.0
T[np.abs(T) < 15.0] = 0.0
rec = np.clip(idctn(T, axes=(-2, -1), norm='ortho').swapaxes(1, 2).reshape(H, W), 0, 255)

mse = np.mean((img - rec) ** 2)
psnr = 10.0 * np.log10(255.0**2 / max(mse, 1e-12))
print(f"已将 {zero_pct:.1f}% 的微弱 DCT 系数清零 | 重建 PSNR = {psnr:.2f} dB")`
  }
})}
${reviewHeading('b-ch7-2-review')}
${quiz('ch7-2-quiz','把同一幅自然灰度照片切成 8×8 小块，分别做二维 DFT 与二维 DCT，并在每块中只保留绝对值最大的 6 个系数。为什么 DCT 重建画面的块接缝比 DFT 轻得多？',['因为 DCT 丢掉了所有低频平均值','因为 DCT 等价于照镜子式的 2N 偶对称折返，消除了首尾周期硬接造成的人工边界断崖','因为 DCT 是一种非线性中值滤波'],1,'DFT 默认 N 点周期平铺，小块左右两端亮度不等时会形成陡峭的人工跳变并耗费大量高频波去修补；DCT 等价于 2N 镜像对折延拓，折返处平滑连续，仅靠少数低频余弦波就能自然贴合块内光影趋势。')}
`));

cp('7','3','time-frequency-haar','局部定位需求与 Haar 小波初探','为什么全局余弦波找不到突变位置 · 宽窄自动伸缩的探测窗 · 相邻求均与求差的 Haar 手算',reading(H`
<p data-block-id="ch7-3-hook">无论是第 4 章的傅里叶变换（DFT）还是上一节大显身手的余弦变换（DCT），它们都有一个与生俱来的盲区——<strong>每一条正弦或余弦波都从最左头一直铺到最右尾，眼里只有“整段信号抖得有多快”，却根本记不住“突变究竟发生在哪一个位置”！</strong></p>
<p data-block-id="ch7-3-spike-story">口说无凭，我们直接做个一清二楚的对比实验：在一行 64 点平缓起伏的背景上叠加一根窄窄的亮针（好比晴朗天空下竖着一根明亮的避雷针），第一次把亮针放在左边 $x=14$ 处，第二次挪到右边 $x=50$ 处。请看下方中列的全段 DCT 幅度谱与右列的局部求差细节系数：</p>

${cf('ch7-3-spike-fig','ch7-3-spike-shift-demo','亮针搬家实验：把同一根尖峰从 x = 14（上排）挪到 x = 50（下排），中列的全局 DCT 幅度谱几乎看不出亮针搬去了哪儿（位置信息被打散藏进了全部频点的正负号与微妙配比里，一旦截断就会牵连全段泛起波纹）；而右列的局部相邻求差系数 d₁ 直接在 k = 7 与 k = 25 处原地拉响警报')}

<p data-block-id="ch7-3-music-analogy">打个日常生活的比方：<strong>全局傅里叶/余弦频谱就像一份“只统计了整首钢琴曲按响过哪些琴键，却没写每个音在第几小节响起”的清单</strong>；而图像处理真正渴望的是一份<strong>五线谱</strong>——既分得清低音慢趋势与高音急跳变，又能手指一指就点出“跳变就在第 50 号像素这儿”！</p>

<h2 data-block-id="ch7-3-tiles">1. 鱼与熊掌怎样兼顾？——“宽尺子量慢背景，窄放大镜抓急边缘”</h2>
<p data-block-id="ch7-3-tiles-text">想要同时看清“变化快慢（频率）”和“空间位置”，探测工具的窗口该怎么选？这里藏着一条非常朴素的常识：<strong>要判断背景是不是在缓慢渐变，你必须退后一步看一大片像素（窗口宽）；而要钉死一道 1 像素宽的锋利边缘或噪点，你的探针必须缩得极窄（窗口窄）才不会糊成一团。</strong>对照下方四张图，看看四代变换工具各自是怎么划分“位置—频率”分工表的：</p>
<figure data-block-id="ch7-3-svg-tiles" class="reading-figure">
<svg viewBox="0 0 760 210" role="img" aria-label="逐像素记录、全局DFT/DCT、固定窗口短时傅里叶与多尺度小波的位置频率探测窗口对比" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Panel 1: Standard impulse -->
  <g transform="translate(26,22)">
    <text x="68" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#1c3039">(a) 逐像素记录</text>
    <rect x="0" y="22" width="136" height="136" fill="#fff" stroke="#7d9088" stroke-width="1.4"/>
    <line x1="27" y1="22" x2="27" y2="158" stroke="#176d67" stroke-width="1.2"/><line x1="54" y1="22" x2="54" y2="158" stroke="#176d67" stroke-width="1.2"/><line x1="81" y1="22" x2="81" y2="158" stroke="#176d67" stroke-width="1.2"/><line x1="108" y1="22" x2="108" y2="158" stroke="#176d67" stroke-width="1.2"/>
    <rect x="54" y="22" width="27" height="136" fill="#176d67" opacity="0.18"/>
    <text x="68" y="176" text-anchor="middle" font-size="11" fill="#5e7069">只知位置，不分快慢频率</text>
  </g>
  <!-- Panel 2: Fourier / DCT -->
  <g transform="translate(208,22)">
    <text x="68" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#1c3039">(b) 全局 DFT / DCT</text>
    <rect x="0" y="22" width="136" height="136" fill="#fff" stroke="#7d9088" stroke-width="1.4"/>
    <line x1="0" y1="49" x2="136" y2="49" stroke="#176d67" stroke-width="1.2"/><line x1="0" y1="76" x2="136" y2="76" stroke="#176d67" stroke-width="1.2"/><line x1="0" y1="103" x2="136" y2="103" stroke="#176d67" stroke-width="1.2"/><line x1="0" y1="130" x2="136" y2="130" stroke="#176d67" stroke-width="1.2"/>
    <rect x="0" y="76" width="136" height="27" fill="#176d67" opacity="0.18"/>
    <text x="68" y="176" text-anchor="middle" font-size="11" fill="#5e7069">只分频率，弄丢空间位置</text>
  </g>
  <!-- Panel 3: Windowed STFT -->
  <g transform="translate(390,22)">
    <text x="68" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#1c3039">(c) 固定切块加窗变换</text>
    <rect x="0" y="22" width="136" height="136" fill="#fff" stroke="#7d9088" stroke-width="1.4"/>
    <line x1="34" y1="22" x2="34" y2="158" stroke="#176d67" stroke-width="1"/><line x1="68" y1="22" x2="68" y2="158" stroke="#176d67" stroke-width="1"/><line x1="102" y1="22" x2="102" y2="158" stroke="#176d67" stroke-width="1"/>
    <line x1="0" y1="56" x2="136" y2="56" stroke="#176d67" stroke-width="1"/><line x1="0" y1="90" x2="136" y2="90" stroke="#176d67" stroke-width="1"/><line x1="0" y1="124" x2="136" y2="124" stroke="#176d67" stroke-width="1"/>
    <rect x="34" y="56" width="34" height="34" fill="#bb653e" opacity="0.22"/>
    <text x="68" y="176" text-anchor="middle" font-size="11" fill="#5e7069">窗口死板固定，顾此失彼</text>
  </g>
  <!-- Panel 4: Wavelet dyadic tiles -->
  <g transform="translate(572,22)">
    <text x="76" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">(d) 小波自动伸缩窗口</text>
    <rect x="0" y="22" width="152" height="136" fill="#fff" stroke="#176d67" stroke-width="1.6"/>
    <!-- High freq top half: narrow dt, tall dw -->
    <line x1="0" y1="90" x2="152" y2="90" stroke="#176d67" stroke-width="1.3"/>
    <line x1="19" y1="22" x2="19" y2="90" stroke="#176d67" stroke-width="1"/><line x1="38" y1="22" x2="38" y2="90" stroke="#176d67" stroke-width="1"/><line x1="57" y1="22" x2="57" y2="90" stroke="#176d67" stroke-width="1"/><line x1="76" y1="22" x2="76" y2="90" stroke="#176d67" stroke-width="1"/><line x1="95" y1="22" x2="95" y2="90" stroke="#176d67" stroke-width="1"/><line x1="114" y1="22" x2="114" y2="90" stroke="#176d67" stroke-width="1"/><line x1="133" y1="22" x2="133" y2="90" stroke="#176d67" stroke-width="1"/>
    <rect x="57" y="22" width="19" height="68" fill="#bb653e" opacity="0.26"/>
    <!-- Mid freq -->
    <line x1="0" y1="124" x2="152" y2="124" stroke="#176d67" stroke-width="1.3"/>
    <line x1="38" y1="90" x2="38" y2="124" stroke="#176d67" stroke-width="1"/><line x1="76" y1="90" x2="76" y2="124" stroke="#176d67" stroke-width="1"/><line x1="114" y1="90" x2="114" y2="124" stroke="#176d67" stroke-width="1"/>
    <!-- Low freq bottom: wide dt, narrow dw -->
    <line x1="0" y1="141" x2="152" y2="141" stroke="#176d67" stroke-width="1.2"/>
    <line x1="76" y1="124" x2="76" y2="158" stroke="#176d67" stroke-width="1"/>
    <rect x="0" y="141" width="76" height="17" fill="#176d67" opacity="0.24"/>
    <text x="76" y="176" text-anchor="middle" font-size="11" font-weight="600" fill="#176d67">低频用宽尺，高频用窄镜</text>
  </g>
  <text x="12" y="95" font-size="11" fill="#5e7069" transform="rotate(-90 12,95)">变化快慢（频率）↑</text>
</svg>
<figcaption>横轴为空间位置，纵轴为变化快慢（频率）：小波变换（d）在低频底层拉宽视野看大势，在高频顶层缩窄探针钉死边缘坐标</figcaption>
</figure>
<p data-block-id="ch7-3-tile-rule">这正是<strong>“小波”（Wavelet，字面意思就是“只在一小段局部起伏、两边迅速归零的小波浪”）</strong>名字的由来：拿一个大号宽波浪去量平缓背景，再把它成倍捏窄去抓细碎边缘，长短搭配，各司其职！</p>

<h2 data-block-id="ch7-3-haar">2. 最接地气的第一朵小波：Haar 变换（相邻求平均留概貌，相邻求差抓跳变）</h2>
<p data-block-id="ch7-3-haar-intro">听起来很巧妙的“自动伸缩窗口”，做起来难不难？一点也不难！数学家哈尔（Alfréd Haar）早在 1910 年造出的历史上第一组正交小波，核心动作只有一句话——<strong>把相邻两个数 $(a, b)$ 配成一对，一个算“加和”留作粗略概貌 $c$，一个算“相减”记下局部跳变 $d$</strong>：</p>
${formula('ch7-3-haar-pair',H`c = \frac{a + b}{\sqrt{2}},\qquad d = \frac{a - b}{\sqrt{2}}\quad\Longleftrightarrow\quad a = \frac{c + d}{\sqrt{2}},\qquad b = \frac{c - d}{\sqrt{2}}`,'初学者常问：求平均为什么除以 √2 而不是除以 2？答：纯粹是为了满足 7.1 节的正交能量守恒 c² + d² = (a+b)²/2 + (a−b)²/2 = a² + b²！它与日常均值 (a+b)/2 只差一个固定倍数 √2。')}
<p data-block-id="ch7-3-haar-hand">想一想：如果这一小块是平坦天空（$a = b = 10$），相减算出的细节 $d$ 当场就是 $\mathbf{0}$！只有撞上边缘或亮针（$a \neq b$），$d$ 才会跳出来报信。我们拿冈萨雷斯例 7.20 的四点序列 $f = [1, 4, -3, 0]$ 亲手算两轮，所谓“多尺度分解”30 秒就能摸透：</p>
<ol data-block-id="ch7-3-haar-steps">
  <li><strong>第一级（细窗口，两两配对 $[1, 4]$ 和 $[-3, 0]$）</strong>：算出两个粗略概貌 $c_1 = \bigl[\frac{1+4}{\sqrt{2}}, \frac{-3+0}{\sqrt{2}}\bigr] = \bigl[\frac{5}{\sqrt{2}}, -\frac{3}{\sqrt{2}}\bigr]$；同时剥离出两个细窗口差值 $d_1 = \bigl[\frac{1-4}{\sqrt{2}}, \frac{-3-0}{\sqrt{2}}\bigr] = \bigl[-\frac{3}{\sqrt{2}}, -\frac{3}{\sqrt{2}}\bigr]$（分别管左半边和右半边的精细跳变，存档收好！）。</li>
  <li><strong>第二级（宽窗口，只把概貌 $c_1$ 再配一次对！）</strong>：刚才存好的细差值 $d_1$ 不再动它，只拿两个概貌 $\bigl[\frac{5}{\sqrt{2}}, -\frac{3}{\sqrt{2}}\bigr]$ 继续求和求差——得出全段总概貌 $c_0 = \frac{5/\sqrt{2} + (-3/\sqrt{2})}{\sqrt{2}} = \mathbf{1}$，以及衡量“左半段比右半段整体高多少”的宽窗口差值 $d_0 = \frac{5/\sqrt{2} - (-3/\sqrt{2})}{\sqrt{2}} = \mathbf{4}$！</li>
</ol>
<p data-block-id="ch7-3-haar-matrix">把最后留下的四个数 $\mathbf{t} = \bigl[1,\; 4,\; -\frac{3}{\sqrt{2}},\; -\frac{3}{\sqrt{2}}\bigr]^T$ 写成 7.1 节的矩阵乘法 $\mathbf{t} = \mathbf{A}_H \mathbf{f}$，你会惊喜地发现 $4 \times 4$ <strong>Haar 正交矩阵 $\mathbf{A}_H$</strong> 长得如此直白——第 3 行后半截全为 $0$（只盯左半段），第 4 行前半截全为 $0$（只盯右半段），这不就是活生生的局部放大镜吗！</p>
${formula('ch7-3-haar4-mat',H`\mathbf{A}_H = \frac{1}{2}\begin{bmatrix}1 & 1 & 1 & 1 \\ 1 & 1 & -1 & -1 \\ \sqrt{2} & -\sqrt{2} & 0 & 0 \\ 0 & 0 & \sqrt{2} & -\sqrt{2}\end{bmatrix},\qquad \mathbf{A}_H\begin{bmatrix}1\\4\\-3\\0\end{bmatrix} = \begin{bmatrix}1 \\ 4 \\ -3/\sqrt{2} \\ -3/\sqrt{2}\end{bmatrix}`)}
<p data-block-id="ch7-3-lab-lead">在下方 8 点交互推演台里，试着切换不同波形或自己改几个数字，亲眼看着平坦区域的细节系数成片归零、而单点尖峰被局部差值稳稳逮住：</p>
`)+lab('haar-1d-lab','8 点序列的三级 Haar“求均留概貌 + 求差抓跳变”手算核对台','切换预设序列（或直接在输入框填入任意 8 个数字），逐级对照表格里的近似序列 cⱼ 与局部差值 dⱼ，验证平坦区自动归零、总平方能量恒定以及逆变换分毫不差还原。')+reading(H`
${reviewHeading('b-ch7-3-review')}
${quiz('ch7-3-quiz','对 8 点序列 [10, 10, 10, 10, 10, 10, 50, 10]（前 6 点平坦，仅第 7 个点有一根尖峰）做第一级 Haar 分解，算出的 4 个细尺度细节系数 d₁ 中有几个非零值？',['全部 4 个都非零','只有第 4 个细节系数 (50−10)/√2 非零，前 3 对平坦像素相减全为 0','全部为 0'],1,'前 3 对相邻像素均为 [10, 10]，差值严格为 0；只有第 4 对 [50, 10] 恰好框住了尖峰所在位置，因此仅第 4 个细节系数非零，一眼锁定尖峰位于第 7～8 点区间。')}
`));

cp('7','4','fast-wavelet','从方波到平滑小波：多尺度分解与快速算法','像地图缩放一样层层剥离细节 · 平滑 Daubechies 小波 · 滤波加隔点取样的 O(N) 快速算法',reading(H`
<p data-block-id="ch7-4-hook">上一节的 Haar 小波虽然算起来痛快，但也有个跟 WHT 一样的毛病：它的波形是直上直下的直角台阶。如果照片里有一片从暗到亮柔和渐变的斜坡（比如傍晚的天空），相邻两个像素并不相等，Haar 相减还是会留下一串细碎的非零台阶；一旦压缩时把这些小系数扔掉，平滑的天空就会裂出一条条锯齿横纹。20 世纪 80 年代末，多贝西（Ingrid Daubechies）和马拉（Stéphane Mallat）把这套“求均 + 求差”的思想彻底升级：<strong>既造出了圆润光滑的局部小波，又发现算小波根本不用积分，只靠两个短滤波器就能飞快跑完！</strong></p>

<h2 data-block-id="ch7-4-mra">1. 多尺度分解的朴素本质：每次缩成半尺寸概貌，顺手存下剥落的细节</h2>
<p data-block-id="ch7-4-mra-text">很多教材一讲“多分辨率分析（MRA）”就端出一串抽象的函数空间符号，其实它的物理画面就像我们在手机上<strong>双指捏合缩小一张高清照片</strong>：假设手头有一行 128 像素的清晰扫描线，把它平滑缩小成 64 个点的粗略轮廓时，原本 1 像素宽的细小棱角被抹平了——<strong>别把抹掉的棱角扔了，单独存成一张 64 点的“第 1 层细节账单”！</strong>接着把 64 点的粗轮廓再缩小成 32 点，又剥下一张 32 点的“第 2 层细节账单”……如此层层剥洋葱，只要手头留着<strong>“最底层的小小概貌 + 一路上剥下来的各层细节账单”</strong>，随时都能倒着一层层贴回去，100% 还原最初的高清信号！</p>
${formula('ch7-4-mra-eq',H`V_{j+1} = V_j \oplus W_j \quad\Longrightarrow\quad V_J = V_0 \oplus W_0 \oplus W_1 \oplus \cdots \oplus W_{J-1}`,'这行常见的数学简写讲的就是上面那句大白话：细一级画面 V_{j+1} = 粗一级概貌 V_j + 这一层剥离的正交细节 W_j；最精细原画面 V_J 等于最粗概貌 V_0 加上各层细节之和。')}
<p data-block-id="ch7-4-phi-psi">负责提取“粗略概貌”的平滑平均探针叫做<strong>尺度函数 $\varphi(x)$</strong>（总面积为 $1$），负责捕捉“剥落细节”的正负振荡探针叫做<strong>小波函数 $\psi(x)$</strong>（正负面积严格抵消为 $0$）。把母小波 $\psi(x)$ 的宽度每捏窄一半（$2^j x$）、左右挪动位置（$-k$），就派生出覆盖全尺度、全位置的小波家族：</p>
${formula('ch7-4-basis-scale',H`\varphi_{j,k}(x) = 2^{j/2}\varphi(2^j x - k),\qquad \psi_{j,k}(x) = 2^{j/2}\psi(2^j x - k)`,'下标 j 管窗口粗细（j 越大探针越窄，专抓越细的突变），下标 k 管探针滑到了哪个空间位置。')}
<p data-block-id="ch7-4-daub-text">Daubechies 的妙招，是把 Haar 只看相邻 <strong>2 个点</strong>的加减法，放宽到同时看相邻 <strong>4 个点（<code>db2</code> 小波）</strong>或 <strong>8 个点（<code>db4</code> 小波）</strong>并精心调配权重：不仅小波曲线本身变得柔和顺滑，而且当探针滑过<strong>均匀倾斜的渐变斜坡</strong>时，正负瓣的加权和也能严丝合缝地<strong>自动抵消为 0</strong>（专业术语叫“消失矩更高”，说白了就是<strong>连平滑斜坡和缓弯都能当成背景静默放过，只在真正的边缘拐点处才出声</strong>）！请看下方真实摄影师照片扫描线的实测效果：</p>

${cf('ch7-4-scan-fig','ch7-4-wavelet-shapes-and-scanline','上排：从直角方波 Haar 到平滑紧支集小波 db2（4 抽头）、db4（8 抽头）的波形升级；下排：从摄影师实拍图第 y = 112 行抽出的真实灰度曲线，经 3 级 db2 分解后，仅 32 点的粗轮廓 c₃ 就稳稳托住了天空与人物的明暗大势，而细节 d₁ 在平缓天空处几乎全躺平为 0，仅在大衣边界与三脚架亮杆处立起尖峰')}

<figure data-block-id="b-wavelet-sweep-figure" class="reading-figure hue-sweep-stage" style="max-width:680px">
<canvas id="wavelet-sweep-canvas" width="680" height="230" role="img" aria-label="小波探针沿一维复合信号平移滑动并实时激发边缘响应的动态示意"></canvas>
<figcaption>动态演示：局部小波探针 ψ 沿信号从左向右滑过——在平缓波浪区正负瓣相消（下方响应贴近零线），一旦撞上台阶与窄尖峰立刻激发出醒目极值</figcaption>
</figure>

<h2 data-block-id="ch7-4-fwt">2. Mallat 快速小波变换（FWT）：只靠“滤波 + 隔点取一”的 $O(N)$ 算法</h2>
<p data-block-id="ch7-4-fwt-text">真正写程序算小波时，完全不需要去画上面那些连续曲线！Mallat 发现，每往下剥一层，干的活儿其实就是再熟悉不过的<strong>一维卷积滤波加隔点抽样</strong>：拿上一层的序列同时穿过一个<strong>短低通平滑滤波器 $h_\varphi$</strong>（算概貌）和一个<strong>短高通差分滤波器 $h_\psi$</strong>（算细节）；既然平滑后相邻两点信息重复，两条支路各自<strong>每隔一个点留一个数（二倍下采样 <code>↓2</code>）</strong>，点数刚好变成 $N/2 + N/2 = N$，既不涨数据，又能完美倒推回去！</p>
<figure data-block-id="ch7-4-svg-fwt" class="reading-figure">
<svg viewBox="0 0 760 195" role="img" aria-label="一维快速小波正变换双通道滤波下采样与逆变换插零滤波相加框图" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Forward Analysis Bank -->
  <g transform="translate(18,16)">
    <text x="165" y="14" text-anchor="middle" font-size="13" font-weight="600" fill="#176d67">(a) 拆解一层（滤波后隔点取一 ↓2）</text>
    <text x="4" y="92" font-size="12" font-weight="600" fill="#1c3039">c_{j+1}[n]</text>
    <line x1="64" y1="88" x2="94" y2="88" stroke="#1c3039" stroke-width="1.8"/>
    <circle cx="94" cy="88" r="3" fill="#1c3039"/>
    <path d="M94 88 V48 H122 M94 88 V128 H122" fill="none" stroke="#1c3039" stroke-width="1.6"/>
    <!-- Lowpass + down 2 -->
    <rect x="122" y="32" width="84" height="32" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="164" y="52" text-anchor="middle" font-size="12" fill="#176d67" font-weight="600">低通平滑 h_φ</text>
    <line x1="206" y1="48" x2="228" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="244" cy="48" r="15" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="244" y="53" text-anchor="middle" font-size="12" font-weight="700" fill="#176d67">↓2</text>
    <line x1="259" y1="48" x2="286" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <text x="292" y="52" font-size="12" font-weight="600" fill="#176d67">粗概貌 c_j</text>
    <!-- Highpass + down 2 -->
    <rect x="122" y="112" width="84" height="32" rx="4" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.5"/>
    <text x="164" y="132" text-anchor="middle" font-size="12" fill="#bb653e" font-weight="600">高通求差 h_ψ</text>
    <line x1="206" y1="128" x2="228" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="244" cy="128" r="15" fill="#fff" stroke="#bb653e" stroke-width="1.5"/>
    <text x="244" y="133" text-anchor="middle" font-size="12" font-weight="700" fill="#bb653e">↓2</text>
    <line x1="259" y1="128" x2="286" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <text x="292" y="132" font-size="12" font-weight="600" fill="#bb653e">细差值 d_j</text>
  </g>
  <line x1="382" y1="20" x2="382" y2="175" stroke="#dce3dd" stroke-width="1.2" stroke-dasharray="4 4"/>
  <!-- Inverse Synthesis Bank -->
  <g transform="translate(398,16)">
    <text x="172" y="14" text-anchor="middle" font-size="13" font-weight="600" fill="#1c3039">(b) 还原一层（相邻插零 ↑2 后滤波相加）</text>
    <text x="2" y="52" font-size="12" font-weight="600" fill="#176d67">c_j</text>
    <line x1="32" y1="48" x2="60" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="76" cy="48" r="15" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="76" y="53" text-anchor="middle" font-size="12" font-weight="700" fill="#176d67">↑2</text>
    <line x1="91" y1="48" x2="114" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <rect x="114" y="32" width="80" height="32" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="154" y="52" text-anchor="middle" font-size="12" fill="#176d67" font-weight="600">低通重建</text>

    <text x="2" y="132" font-size="12" font-weight="600" fill="#bb653e">d_j</text>
    <line x1="32" y1="128" x2="60" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="76" cy="128" r="15" fill="#fff" stroke="#bb653e" stroke-width="1.5"/>
    <text x="76" y="133" text-anchor="middle" font-size="12" font-weight="700" fill="#bb653e">↑2</text>
    <line x1="91" y1="128" x2="114" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <rect x="114" y="112" width="80" height="32" rx="4" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.5"/>
    <text x="154" y="132" text-anchor="middle" font-size="12" fill="#bb653e" font-weight="600">高通重建</text>

    <path d="M194 48 H242 V74 M194 128 H242 V102" fill="none" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="242" cy="88" r="14" fill="#fff" stroke="#1c3039" stroke-width="1.6"/>
    <text x="242" y="93" text-anchor="middle" font-size="15" font-weight="700" fill="#1c3039">+</text>
    <line x1="256" y1="88" x2="280" y2="88" stroke="#1c3039" stroke-width="1.8"/>
    <text x="285" y="92" font-size="12" font-weight="600" fill="#1c3039">c_{j+1}[n]</text>
  </g>
</svg>
<figcaption>Mallat 快速小波变换流水线：例如 Haar 的低通滤波器就是 [1/√2, 1/√2]，高通滤波器就是 [1/√2, −1/√2]；换成 4 个精心设计的系数就升级为平滑的 db2 小波</figcaption>
</figure>
<p data-block-id="ch7-4-complexity">算一笔工作量就能明白它有多快：假设短滤波器只有固定的 $L$ 个抽头（如 <code>db2</code> 的 $L=4$），第一层算 $N$ 个点；因为下一层只对留下的那一半粗概貌继续拆，第二层只需算 $N/2$ 个点，第三层只算 $N/4$ 个点……哪怕一直拆到底，总乘法次数也不过是 $L(N + N/2 + N/4 + \cdots) \lt 2LN = \mathbf{O(N)}$，与数据长度成正比，比快速傅里叶变换 FFT 的 $O(N\log_2 N)$ 还要轻巧！现在就在下方实验里点击真实照片的不同高度，观察照片扫描线的小波拆解：</p>
`)+lab('fwt-1d-lab','真实照片扫描线与合成波形在 Haar / db2 / db4 下的多级快速小波分解','默认从左侧真实照片抽取橙色水平扫描线（点击照片任意高度可上下移动扫描线，也可切换为“理想合成测试波”核验斜坡归零性质），对比粗轮廓 cA_J 与各级边缘尖峰 cD₁..cD_J。')+reading(H`
${disclosure('扩展阅读：既要波形光滑、又要左右严格对称怎么办？——双正交小波（Biorthogonal Wavelets）','<p>数学上有个奇妙的小遗憾：除了方波 Haar 之外，任何有限长度的实正交小波（如 <code>db2</code>、<code>db4</code>）都没法做到左右完全对称，有损截断时偶尔会让边缘往一侧偏半个像素。解决办法很简单：不再死守“拆解滤波器与还原滤波器必须长一个样”，而是配一对一宽一窄、各自左右严格对称且互为搭档的滤波器组——这就是<strong>双正交小波</strong>，在高质量图像压缩中应用极广。</p>','ch7-4-bior-ext')}
${codeExample('ch7-4-code', {
  kind: 'library',
  title: '一维多级快速小波分解与完美重构（MATLAB / Python）',
  matlab: {
    filename: 'wavedec_1d_demo.m',
    env: '需要 Wavelet Toolbox（提供 wavedec、appcoef、detcoef 与 waverec）。',
    key: H`[C, L] = wavedec(x, 3, 'db2');       % 用 4 抽头平滑小波 db2 做 3 级快速分解
cA3 = appcoef(C, L, 'db2', 3);       % 取出最底层的粗略轮廓系数
cD1 = detcoef(C, L, 1);              % 取出第 1 级最精细的边缘细节系数
x_rec = waverec(C, L, 'db2');        % 逆变换零误差还原原扫描线`,
    full: H`clear; close all;
I = double(imread('cameraman.tif'));
x = I(112, :);                       % 抽取真实照片第 112 行像素作为一维信号

[C, L] = wavedec(x, 3, 'db2');
cA3 = appcoef(C, L, 'db2', 3);
cD1 = detcoef(C, L, 1);
x_rec = waverec(C, L, 'db2');

fprintf('逆变换最大绝对误差: %.3e\n', max(abs(x - x_rec)));
subplot(3, 1, 1); plot(x, 'LineWidth', 1.2);   title('照片第 112 行原始灰度曲线 x');
subplot(3, 1, 2); plot(cA3, 'LineWidth', 1.4); title('第 3 级粗略轮廓 cA3（长度缩为 1/8）');
subplot(3, 1, 3); stem(cD1, 'Marker', 'none'); title('第 1 级高频边缘细节 cD1（平坦区近零，边缘处立起尖峰）');`
  },
  python: {
    filename: 'wavedec_1d_demo.py',
    env: '依赖 numpy、pywavelets：pip install numpy PyWavelets',
    key: H`import pywt
# 3 级一维快速小波分解，返回 [最粗概貌 cA3, 粗细节 cD3, 中细节 cD2, 细细节 cD1]
cA3, cD3, cD2, cD1 = pywt.wavedec(x, 'db2', level=3)
x_rec = pywt.waverec([cA3, cD3, cD2, cD1], 'db2')[:len(x)]`,
    full: H`import numpy as np
import pywt

# 构造一条含平滑斜坡、台阶跳变与单点亮针的 256 点扫描线（也可替换为真实图像某一行 img[112, :]）
t = np.arange(256) / 256.0
x = 40.0 + 120.0 * t + 65.0 * (t >= 0.5)
x[200] += 90.0

coeffs = pywt.wavedec(x, 'db2', level=3)
cA3, cD3, cD2, cD1 = coeffs
x_rec = pywt.waverec(coeffs, 'db2')[:len(x)]

print(f"原始长度 = {len(x)} | cA3 长度 = {len(cA3)}, cD1 长度 = {len(cD1)}")
print(f"斜坡内部 cD1 平均绝对值 = {np.mean(np.abs(cD1[5:55])):.3e}（平滑斜坡细节近乎归零）")
print(f"逆变换最大重构误差 = {np.max(np.abs(x - x_rec)):.3e}")`
  }
})}
${reviewHeading('b-ch7-4-review')}
${quiz('ch7-4-quiz','使用抽头长度固定的短滤波器（如 4 抽头的 db2 小波）对长度为 N = 2^J 的信号做多级快速小波变换（FWT），它的总计算时间复杂度是多少？',['O(N²)','O(N log₂ N)','O(N)'],2,'第一级处理 N 个点，下采样后留给第二级的低频概貌只有 N/2 个点，第三级只有 N/4 个点……各级工作量相加 N + N/2 + N/4 + … < 2N，因此总时间复杂度是线性的 O(N)。')}
`));

cp('7','5','wavelet-2d','二维离散小波变换与保边去噪','真实照片的田字格四子带 · 横竖斜边缘方向秒懂口诀 · 抹掉噪点却不糊边缘的阈值收缩',reading(H`
<p data-block-id="ch7-5-hook">学会了给一行像素拆出“概貌 + 细节”，回到整张二维照片就只剩一层窗户纸了：<strong>先把照片的每一行拆成左右两半（左半放平滑概貌 <code>L</code>，右半放左右差值 <code>H</code>），再把所得结果的每一列拆成上下两半（上半放平滑概貌 <code>L</code>，下半放上下差值 <code>H</code>）</strong>。一轮做完，一张 $M\times N$ 的照片就整整齐齐分成了四张半宽半高的“田字格”子图（总像素数依然是 $4 \times \frac{M}{2} \times \frac{N}{2} = MN$，一个没多）！</p>

<h2 data-block-id="ch7-5-subbands">1. 看图秒懂“田字格”四个子带：谁亮横边，谁亮竖边？</h2>
<p data-block-id="ch7-5-subband-rule">先看下方现代建筑实拍图拆出来的田字格。很多同学初学时总把右上角 <code>LH</code> 和左下角 <code>HL</code> 的边缘方向记反，其实只要记住<strong>“第一个字母管行（左右），第二个字母管列（上下），高通 <code>H</code> 落在哪儿就沿哪儿求差”</strong>，对着建筑屋檐和窗框看一眼就再也不会忘：</p>

${cf('ch7-5-sub-fig','ch7-5-real-2d-dwt-annotated','现代建筑实拍图的二维小波田字格拆解：左上 LL₁ 是干净的半尺寸缩略图；右上 LH₁ 沿上下求差，专门点亮水平屋檐横边；左下 HL₁ 沿左右求差，专门点亮竖直窗框立柱；右下 HH₁ 响应斜角纹理。第 2 级分解只把左上角缩略图 LL₁ 再切一轮田字格')}

<ul data-block-id="ch7-5-four-bands">
  <li><strong>左上角 <code>LL</code>（低频缩略图）</strong>：左右平滑 + 上下平滑。它就是原图的一张半尺寸缩略照片，收拢了全图九成以上的总能量。</li>
  <li><strong>右上角 <code>LH</code>（水平横边细节）</strong>：左右平滑（<code>L</code>）+ <strong>上下求差（<code>H</code>）</strong>。想一想一道<strong>水平横着的屋檐</strong>：顺着屋檐左右走亮度不变，跨过屋檐一上一下亮度剧变——所以横边专门把右上角 <code>LH</code> 点得雪亮！</li>
  <li><strong>左下角 <code>HL</code>（垂直竖边细节）</strong>：<strong>左右求差（<code>H</code>）</strong>+ 上下平滑（<code>L</code>）。一排<strong>竖直站立的窗框立柱</strong>左右一明一暗、上下连贯，正好集中点亮左下角 <code>HL</code>！</li>
  <li><strong>右下角 <code>HH</code>（对角拐角细节）</strong>：左右和上下同时求差，专门捕捉斜向线条与网格拐角，普通照片里这一格的能量最微弱。</li>
</ul>
<p data-block-id="ch7-5-pyramid">如果要做第 2 级、第 3 级多尺度分解，刚才拆出来的三张细节图（<code>LH₁, HL₁, HH₁</code>）原地留档不动，<strong>只拿左上角那张缩略图 <code>LL₁</code> 再切一次田字格</strong>，变出更小一圈的 <code>LL₂, LH₂, HL₂, HH₂</code>（见上图右栏）。马上在下方实验里试一试：如果把左上角缩略图 <code>LL</code> 关掉只做逆变换，或者只单独留下 <code>LH</code> / <code>HL</code>，看看拼出来的会是什么！</p>
`)+lab('dwt2-subband-lab','真实照片的多级二维小波田字格分解与方向边缘剥离','切换 1–3 级分解观察左图田字格结构（细节子带以中灰 128 代表 0）；在“子带重构方式”中选“屏蔽低频近似 LL”可直接抽出全图多尺度边缘，选“仅保留 LH / HL”可亲手验证横边与竖边的精准分离。')+reading(H`
${disclosure('扩展阅读：二维小波田字格与 7.1 节直接乘矩阵 A_H F A_Hᵀ 完全一模一样吗？','<p>在一维信号上，多级快速 Haar 分解与直接左乘 Haar 矩阵的结果分毫不差；但在二维图像上，标准二维小波（上图田字格）比直接做全局 $\\mathbf{A}_H\\mathbf{F}\\mathbf{A}_H^T$ 更讲究：全局矩阵乘法会把“最粗尺度的行”与“最细尺度的列”混搭成狭长条子带，而二维快速小波每次只拿正方形缩略图 <code>LL</code> 继续四等分，确保每一层拆出的横、竖、斜细节都处在同一个空间粗细尺度上，更符合视觉分析习惯。此外，若遇到指纹或织物这类中高频条纹特别丰富的图像，还可以把 <code>LH, HL, HH</code> 也一并继续四等分，称为<strong>小波包分解（Wavelet Packets）</strong>。</p>','ch7-5-haar-note')}
${quiz('ch7-5-quiz','对一幅挂满水平百叶窗横条纹的照片做单级二维小波分解，除了左上角缩略图 LL 外，哪一个细节子带的亮纹响应最强？',['右上角 LH（行方向低通平滑、列方向高通上下求差）','左下角 HL（行方向高通左右求差、列方向低通平滑）','右下角 HH（对角细节子带）'],0,'水平百叶窗沿左右方向灰度平缓连贯（顺利通过行低通 L），而在上下相邻行之间明暗剧烈交替（强烈激发列高通 H），因此能量集中在右上角水平细节子带 LH。')}

<h2 data-block-id="ch7-5-denoise">2. 小波阈值去噪：为什么能“剃光满屏噪点，却不把边缘揉糊”？</h2>
<p data-block-id="ch7-5-denoise-why">回忆第 3-2 章和第 4-2 章做空间或频域低通滤波去噪时的两难困境：噪点是高频，清晰的物体边缘也是高频——拿低通滤波器一视同仁地砍高频，噪点是淡了，窗框和文字边缘也跟着糊成了一片。<strong>一旦换到二维小波田字格里，这对困扰了我们好几章的矛盾竟然迎刃而解！</strong></p>
<p data-block-id="ch7-5-denoise-sparse">秘诀就在于<strong>真边缘和假噪点在小波细节子带里的“脾气”截然相反</strong>：看下方实测图中间那列——建筑物的<strong>真窗框边缘</strong>在空间上连贯成线，能量全攒在边缘坐标处的<strong>极少数高大尖峰系数</strong>上；而<strong>随机白噪声</strong>撒进正交小波域后依然均匀摊薄在整张子带里，变成<strong>铺满背景的成千上万根微弱小毛刺</strong>！</p>

${cf('ch7-5-den-fig','ch7-5-wavelet-shrinkage-real','小波阈值收缩去噪实拍剖析：(a) 硬阈值“一刀切”与软阈值“向零平滑回缩”曲线；(b) 含噪建筑图的 HL₁ 垂直细节子带满是细碎灰斑，经软阈值剃除小毛刺后，背景恢复纯净中灰而窗框竖边毫发无损；(c) 逆变换局部放大对比，噪点尽除且窗格棱角依旧锐利')}

<p data-block-id="ch7-5-denoise-eq-lead">看懂了图（b），多诺霍（David Donoho）提出的大名鼎鼎的<strong>小波阈值收缩（Wavelet Shrinkage）</strong>就只剩三步极其简单的操作：① 左上角顶层缩略图 <code>LL</code> 原封不动留着；② 给各级细节子带定一道门槛 $\tau \gt 0$，凡是绝对值跨不过门槛 $|d| \le \tau$ 的小毛刺一律当成噪声清零；③ 跨过门槛的大系数留下来，最后逆变换拼回全图：</p>
${formula('ch7-5-shrink-eq',H`\eta_{\mathrm{hard}}(d,\tau) = \begin{cases}d, & |d| \gt \tau \\ 0, & |d| \le \tau\end{cases},\qquad \eta_{\mathrm{soft}}(d,\tau) = \begin{cases}\operatorname{sgn}(d)\bigl(|d| - \tau\bigr), & |d| \gt \tau \\ 0, & |d| \le \tau\end{cases}`,'左式叫“硬阈值”（够大就原样留着，不够就砍成 0）；右式叫“软阈值”（留下来的大系数也统一往零缩减 τ，使 ±τ 门口平滑过渡不跳变，画面更干净柔和）。')}
<p data-block-id="ch7-5-denoise-lead">在下方去噪实验台里亲手拉动门槛 $\tau$：观察门槛从 $0$ 慢慢推高时，原本麻麻赖赖的雪花背景如何迅速褪去，而环形山与建筑边缘依然锋利挺拔：</p>
`)+lab('wavelet-denoise-lab','真实图像二维小波硬阈值 vs. 软阈值保边去噪实验','调节高斯噪声强度 σ 与细节剃除门限 τ，切换软阈值与硬阈值，观察细节子带小系数被清零的比例、边缘清晰度以及 PSNR 的显著跃升。')+reading(H`
${codeExample('ch7-5-code', {
  kind: 'library',
  title: '二维小波四子带分解、边缘提取与软阈值保边去噪（MATLAB / Python）',
  matlab: {
    filename: 'dwt2_denoise_demo.m',
    env: '需要 Wavelet Toolbox（提供 dwt2 与 idwt2）。',
    key: H`[cA, cH, cV, cD] = dwt2(I, 'db2');           % 拆为缩略图 LL 与横 LH、竖 HL、斜 HH 细节
edges_only = idwt2(zeros(size(cA)), cH, cV, cD, 'db2'); % 关掉缩略图直接抽出全图边缘
tau = 22;
soft = @(x) sign(x) .* max(abs(x) - tau, 0); % 软阈值剃除微弱噪声毛刺
I_clean = idwt2(cA, soft(cH), soft(cV), soft(cD), 'db2');`,
    full: H`clear; close all;
I0 = double(imread('cameraman.tif'));
rng(17);
I = I0 + 18 * randn(size(I0));               % 叠加标准差 18 的高斯白噪声

[cA, cH, cV, cD] = dwt2(I, 'db2');
edges_only = idwt2(zeros(size(cA)), cH, cV, cD, 'db2');

tau = 25;
soft = @(x) sign(x) .* max(abs(x) - tau, 0);
I_clean = idwt2(cA, soft(cH), soft(cV), soft(cD), 'db2');

subplot(1, 3, 1); imshow(I, [0 255]);          title('含噪输入图像');
subplot(1, 3, 2); imshow(abs(edges_only), []); title('置零 LL 抽出的小波边缘');
subplot(1, 3, 3); imshow(I_clean, [0 255]);    title('二维小波软阈值保边去噪结果');`
  },
  python: {
    filename: 'dwt2_denoise_demo.py',
    env: '依赖 numpy、pywavelets、pillow：pip install numpy PyWavelets pillow',
    key: H`import pywt
# 多级二维小波分解：coeffs[0] 为顶层缩略图 LL，其余各项为各级 (cH, cV, cD) 细节三元组
coeffs = pywt.wavedec2(noisy, 'db2', level=2)
soft = lambda d: pywt.threshold(d, value=25.0, mode='soft')
clean_coeffs = [coeffs[0]] + [tuple(soft(b) for b in detail) for detail in coeffs[1:]]
clean = np.clip(pywt.waverec2(clean_coeffs, 'db2'), 0, 255)`,
    full: H`import numpy as np
import pywt
from PIL import Image

try:
    img = np.array(Image.open('input.png').convert('L'), dtype=np.float64)
except FileNotFoundError:
    y, x = np.mgrid[0:256, 0:256]
    img = np.where((x - 128)**2 + (y - 128)**2 < 70**2, 200.0, 50.0)

rng = np.random.default_rng(17)
noisy = img + 18.0 * rng.standard_normal(img.shape)

coeffs = pywt.wavedec2(noisy, 'db2', level=2)
tau = 28.0
clean_coeffs = [coeffs[0]] + [
    tuple(pywt.threshold(b, value=tau, mode='soft') for b in level_bands)
    for level_bands in coeffs[1:]
]
clean = np.clip(pywt.waverec2(clean_coeffs, 'db2')[:img.shape[0], :img.shape[1]], 0, 255)

psnr_in = 10 * np.log10(255**2 / np.mean((img - np.clip(noisy, 0, 255))**2))
psnr_out = 10 * np.log10(255**2 / np.mean((img - clean)**2))
print(f"去噪前 PSNR = {psnr_in:.2f} dB -> 2 级 db2 软阈值去噪后 PSNR = {psnr_out:.2f} dB")`
  }
})}

<h2 data-block-id="b-ch7-pyramid-heading">3. 高斯与拉普拉斯金字塔：多尺度无缝图像融合 *</h2>
<p data-block-id="b-ch7-pyr-lead">在正交小波诞生之前，Burt 与 Adelson（1983）提出的<strong>高斯金字塔（Gaussian Pyramid）</strong>与<strong>拉普拉斯金字塔（Laplacian Pyramid）</strong>就已经把“先缩出粗概貌、再一层层存下细节差”的思想用活了——它不仅为第 11 章的多尺度特征点检测铺平了道路，还造就了计算机视觉史上最经典的<strong>“半个红苹果 + 半个黄橘子”无缝拼接</strong>实验！</p>
<p data-block-id="b-ch7-pyr-explain">回顾第 3-1.5 节的渐变遮罩混合，为什么在原图上直接拿一条渐变带融合苹果和橘子总是顾此失彼？因为<strong>过渡带太窄时，红橙两大色块的底色落差太生硬，中间一眼看出接缝；可一旦把过渡带拉得很宽，两边果皮细小的毛孔和斑点又会在宽重叠区叠出模糊的双影！</strong>拉普拉斯金字塔的破局思路既朴素又漂亮——把底色大轮廓和表皮细纹理拆到不同层，各用各的过渡宽度：</p>
<figure data-block-id="b-ch7-pyr-fig" class="reading-figure"><img data-asset="ch7-laplacian-pyramid-blend" alt="拉普拉斯金字塔各尺度带通层与苹果橘子多频段无缝融合对比"><figcaption>拉普拉斯金字塔多尺度融合（上排：各尺度融合细节差值层 $L_0\sim L_2$ 与顶层低频底色层 $G_3$；下排：直接硬拼接、单尺度窄带羽化与金字塔多尺度无缝融合对比；素材源自 Wikimedia Commons <a href="https://commons.wikimedia.org/wiki/File:Honeycrisp-Apple.jpg" target="_blank" rel="noopener">File:Honeycrisp-Apple.jpg (CC0)</a> 与 <a href="https://commons.wikimedia.org/wiki/File:Orange-fruit-2.jpg" target="_blank" rel="noopener">File:Orange-fruit-2.jpg (Public Domain)</a>）</figcaption></figure>
<ol data-block-id="b-ch7-pyr-steps">
  <li><strong>搭起高斯与拉普拉斯两座塔</strong>：对原图 $G_0$ 反复做“高斯平滑 + 隔行隔列缩小一半”，得到一串越来越小的缩略图 $G_0, G_1, \ldots, G_N$（高斯金字塔）；再把小一号的 $G_{k+1}$ 放大回本层尺寸，记下缩小前被抹掉的那层细节差值 $L_k = G_k - \operatorname{Expand}(G_{k+1})$（连同最小底色图 $G_N$ 就组成了拉普拉斯金字塔——从小到大一层层把 $L_k$ 加回去就能分毫不差地还原原图！）；</li>
  <li><strong>粗层慢过渡融底色，细层快切换保纹理</strong>：把左右二值拼接掩膜 $M$ 也同步缩成一座高斯金字塔 $\{M_k\}$——在最顶层的小底色图 $G_N$ 上，多次模糊缩小后的掩膜相当于在全图拉开了<strong>极宽的柔和渐变带</strong>，红橙底色不知不觉融为一体；而在最底层的精细毛孔层 $L_0$ 上，掩膜保持<strong>极窄的利落交界</strong>，两边果皮纹理干脆衔接、绝不重影；</li>
  <li><strong>自顶向下叠回成图</strong>：把各层按 $L_k^{\mathrm{blend}} = M_k L_k^{(A)} + (1-M_k) L_k^{(B)}$ 混合后逐级放大相加，一颗浑然天成的“苹橘”便出炉了（今天手机拍全景照片与夜景多帧融合，背后依然活跃着这套金字塔思想）。</li>
</ol>
`));


// ==================== 第 8 章：图像压缩与数字水印 ====================
