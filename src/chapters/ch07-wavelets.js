/* 第 7 章：小波与其他图像变换 */
'use strict';

cp('7','0','ch7-intro','正交变换与小波导读','更换基图像拼图 · 能量紧致化、时频局部化与多尺度分解',reading(H`
<p data-block-id="b-ch7-intro-lead">第 4 章的傅里叶变换让我们第一次体会到“换一套坐标系看图像”的威力：把像素矩阵投影到二维正弦平面波上后，平缓背景与锐利边缘便按频率快慢分离开来。但随着任务走向高倍率图像压缩与保边去噪，傅里叶变换暴露出两处明显的不便：第一，它的系数是复数，且默认信号首尾周期硬接，在子块边界处极易激发出虚假高频；第二，每一条正弦波都从头铺到尾横跨整幅画面，<strong>频谱只告诉你“图里出现过哪些频率”，却弄丢了“高频突变究竟发生在画面的哪个位置”</strong>。</p>
<p data-block-id="b-ch7-intro-thread">本章就顺着<strong>“能不能换一套更好的标准图案（正交基）来拆解图像？”</strong>这条线索，把散见于不同年代的实值正交变换与多尺度小波体系串成一条清晰的进化链：</p>

<figure data-block-id="b-ch7-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 144" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="从全局复正弦基到实余弦基再到局部多尺度小波基的演进路线">
  <defs>
    <marker id="ch7-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <rect x="16" y="24" width="214" height="96" rx="7" fill="#ffffff" stroke="#cbd6ce" stroke-width="1.5"/>
    <text x="123" y="49" font-size="13" font-weight="700" fill="#1c3039">7.1 统一正交矩阵框架</text>
    <text x="123" y="71" font-size="11.5" fill="#4f6159">T = A · F · Aᵀ，逆变换即转置</text>
    <text x="123" y="90" font-size="11" fill="#6b7c74">用 N² 块“基图像瓷砖”加权拼图</text>
    <text x="123" y="108" font-size="10.5" fill="#176d67">总能量守恒 · 追求能量集中</text>

    <line x1="230" y1="72" x2="262" y2="72" stroke="#176d67" stroke-width="1.9" marker-end="url(#ch7-arr)"/>

    <rect x="266" y="24" width="210" height="96" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="371" y="49" font-size="13" font-weight="700" fill="#176d67">7.2 离散余弦变换 (DCT)</text>
    <text x="371" y="71" font-size="11.5" fill="#35584f">隐含镜像偶延拓，消除边界跳变</text>
    <text x="371" y="90" font-size="11" fill="#35584f">纯实数余弦基 vs. WHT 方波基</text>
    <text x="371" y="108" font-size="10.5" fill="#176d67">极强能量紧致化（8.4 节 JPEG 核心）</text>

    <line x1="476" y1="72" x2="508" y2="72" stroke="#176d67" stroke-width="1.9" marker-end="url(#ch7-arr)"/>

    <rect x="512" y="24" width="212" height="96" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="618" y="49" font-size="13" font-weight="700" fill="#9c4c27">7.3–7.5 多尺度小波变换</text>
    <text x="618" y="71" font-size="11.5" fill="#5e4537">同时锁定“频率快慢 + 空间位置”</text>
    <text x="618" y="90" font-size="11" fill="#5e4537">Haar 均值半差 → O(N) 滤波器组</text>
    <text x="618" y="108" font-size="10.5" fill="#9c4c27">二维四子带方向分解与阈值去噪</text>
  </g>
</svg>
<figcaption>第 7 章演进脉络：从全局正交矩阵变换（7.1–7.2 节）迈向兼具频率与空间定位能力的多分辨率小波（7.3–7.5 节）</figcaption>
</figure>

<h2 data-block-id="b-ch7-intro-sections">全章五节的逻辑衔接</h2>
<p data-block-id="b-ch7-intro-s1">前两节站在<strong>全局正交矩阵变换</strong>的高度梳理“能量集中”：<a href="#image-transforms">7.1 节</a>把一维和二维可分离正交变换统一写成干净的矩阵乘法 $\mathbf{T} = \mathbf{A}\mathbf{F}\mathbf{A}^T$，把逆变换解释为用 $N^2$ 块标准“基图像瓷砖”按系数权重拼回原图，并通过 $2\times 2$ 手算直观验证正交变换既保持总能量不变、又能把绝大部分能量挤进左上角少数低频系数；<a href="#dct-transforms">7.2 节</a>顺势请出工程界的明星——<strong>离散余弦变换（DCT）</strong>，解释它如何靠镜像偶延拓克服 DFT 的周期断崖，在 $8\times 8$ 分块截断实验中大幅胜过 DFT 与沃尔什—阿达玛方波变换（WHT）。</p>
<p data-block-id="b-ch7-intro-s2">后三节则专门攻克全局基“没有空间位置感”的短板，正式跨入<strong>多尺度小波分析</strong>：<a href="#time-frequency-haar">7.3 节</a>用乐谱同时记录音高与节拍作比，引出时频平面上的探测格砖，并从最简单的<strong>哈尔（Haar）变换</strong>入手，看清“相邻求平均留作粗轮廓、相邻求半差抓局部跳变”的多尺度思想；<a href="#fast-wavelet">7.4 节</a>把这一过程提炼为双通道低通/高通滤波加二倍下采样的 <strong>Mallat 快速小波变换（FWT）</strong>，总计算量仅需线性的 $O(N)$；最后 <a href="#wavelet-2d">7.5 节</a>通过行列分离将图像拆成 <code>LL</code>（近似缩略图）与 <code>LH</code>、<code>HL</code>、<code>HH</code>（水平、垂直、对角边缘细节）塔式子带，实现“抹除细碎小系数白噪声而不模糊大幅值真实边缘”的<strong>小波软/硬阈值收缩去噪</strong>。</p>

<h2 data-block-id="b-ch7-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch7-goal-1">掌握二维正交矩阵变换对 $\mathbf{T}=\mathbf{A}\mathbf{F}\mathbf{A}^T$ 与 $\mathbf{F}=\mathbf{A}^T\mathbf{T}\mathbf{A}$，能计算外积基图像并检验能量守恒与能量紧致化比例。</li>
  <li data-block-id="b-ch7-goal-2">理解 DCT 隐含 $2N$ 镜像偶延拓消除块边界跳变的机理，明确其在自然图像分块表示中优于 DFT 和 WHT 的原因。</li>
  <li data-block-id="b-ch7-goal-3">能手算短序列的多级 Haar 均值与半差分解，理解快速小波变换双通道滤波器组的结构及其 $O(N)$ 时间复杂度来源。</li>
  <li data-block-id="b-ch7-goal-4">能准确判读二维小波变换四个子带（<code>LL, LH, HL, HH</code>）对应的空间边缘方向，并理解软阈值与硬阈值收缩去噪的原理。</li>
</ul>

<h2 data-block-id="b-ch7-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch7-qp-list">
  <li><strong>可分离二维正交变换与能量守恒</strong>：正交矩阵 $\mathbf{A}$ 满足 $\mathbf{A}\mathbf{A}^T=\mathbf{I}$，二维变换写作 $\mathbf{T}=\mathbf{A}\mathbf{F}\mathbf{A}^T$、逆变换 $\mathbf{F}=\mathbf{A}^T\mathbf{T}\mathbf{A}=\sum T(u,v)\mathbf{S}_{u,v}$（基图像外积 $\mathbf{S}_{u,v}=\mathbf{a}_u\mathbf{a}_v^T$）；正交变换只旋转坐标系，<strong>总能量 $\sum F^2 = \sum T^2$ 严格守恒</strong>，所谓“能量集中”是将能量向少数低频系数聚拢。<a class="qp-ref" href="#image-transforms">7.1 节</a></li>
  <li><strong>DCT 胜过 DFT 与 K-L 变换定位</strong>：DFT 隐含首尾周期平铺易在块边界制造跳变悬崖导致高频能量泄露；<strong>DCT 隐含镜像偶延拓消除了人为边界断崖</strong>，且纯实数运算、能量紧致性极度逼近理论最优（但因依赖输入协方差统计而无通用固定基的）K-L 变换（KLT/PCA）。<a class="qp-ref" href="#image-transforms">7.1 节</a><a class="qp-ref" href="#dct-transforms">7.2 节</a></li>
  <li><strong>时频局部化与 Haar 多尺度分解</strong>：全局傅里叶基跨满整幅图像，“只知频率、不知位置”；小波采用可变宽度时频窗口（低频宽窗高频率分辨率、高频窄窗高空间定位）；最简 Haar 变换通过相邻像素求均（尺度系数）与求差（小波细节系数）实现逐级多尺度分解。<a class="qp-ref" href="#time-frequency-haar">7.3 节</a></li>
  <li><strong>Mallat 快速小波变换（FWT）</strong>：双通道低通/高通分解滤波器组配合 2 倍下采样，仅对低频近似通道递归迭代，总计算复杂度为线性的 $O(N)$（优于 FFT 的 $O(N\log N)$）。<a class="qp-ref" href="#fast-wavelet">7.4 节</a></li>
  <li><strong>二维 DWT 四子带与阈值收缩去噪</strong>：每级分解产生 <code>LL</code>（低频粗略缩略图）、<code>LH</code>（水平边缘细节）、<code>HL</code>（垂直边缘细节）、<code>HH</code>（对角细节）四个子带；小波阈值去噪利用“真实边缘对应少数大幅值系数、白噪声分散在大量小幅值系数”的特性，用硬阈值或连续平滑的软阈值收缩高频子带即可保边抑噪。<a class="qp-ref" href="#wavelet-2d">7.5 节</a></li>
</ul>
`));

cp('7','1','image-transforms','线性矩阵变换与二维基图像','通用正交变换矩阵 · 二维可分离变换 T = AFAᵀ · 基图像加权拼图与能量集中',reading(H`
<p data-block-id="ch7-1-hook">在第 4 章中，我们把一幅 $N \times N$ 的图像拆解成不同频率和方向的二维正弦平面波。回想当时求傅里叶系数的核心动作——<strong>拿信号与每一条正交基函数逐点相乘再求和（做内积投影）</strong>。一个自然的问题随之而来：除了复数形式的正弦波，我们还能选用别的“标准图案”作为基来分解图像吗？如果换一套基，能不能既省去复数运算，又把整幅图像的能量集中到更少的几个系数上？本章就从这一统一视角出发，串联起现代图像处理中最核心的<strong>正交矩阵变换、离散余弦变换（DCT）与多尺度小波变换</strong>。</p>

<h2 data-block-id="ch7-1-1d-matrix">1. 从内积投影到矩阵乘法：一维与二维正交变换</h2>
<p data-block-id="ch7-1-1d-text">先看长度为 $N$ 的一维离散列向量 $\mathbf{f} = [f(0), f(1), \dots, f(N-1)]^T$。假设我们挑好了 $N$ 个两两正交且长度为 $1$ 的实单位基向量 $\mathbf{a}_0, \mathbf{a}_1, \dots, \mathbf{a}_{N-1}$（满足当 $u=v$ 时内积 $\mathbf{a}_u^T\mathbf{a}_v = 1$，当 $u \neq v$ 时 $\mathbf{a}_u^T\mathbf{a}_v = 0$）。把这 $N$ 个基向量的转置依次叠成矩阵的 $N$ 行，就构成了一个 $N \times N$ 的<strong>正交变换矩阵 $\mathbf{A}$</strong>。由于行与行标准正交，矩阵满足 $\mathbf{A}\mathbf{A}^T = \mathbf{A}^T\mathbf{A} = \mathbf{I}$，即<strong>逆矩阵就是它自身的转置 $\mathbf{A}^{-1} = \mathbf{A}^T$</strong>。求信号在各基向量上的投影坐标（正变换）与用坐标拼回原信号（逆变换），便简化成一对干净利落的矩阵乘法：</p>
${formula('ch7-1-1d-eq',H`\mathbf{t} = \mathbf{A}\mathbf{f},\qquad \mathbf{f} = \mathbf{A}^T\mathbf{t} = \sum_{u=0}^{N-1} t(u)\,\mathbf{a}_u`,'t(u) 为第 u 个变换系数，恰好等于输入向量 f 与第 u 行基向量 aᵤ 的内积。')}
<p data-block-id="ch7-1-2d-text">推广到 $N \times N$ 的二维图像矩阵 $\mathbf{F}$，只要采用行列可分离的变换规则——<strong>先用 $\mathbf{A}$ 对图像的每一列做一维变换（左乘 $\mathbf{A}$），再用同一个 $\mathbf{A}$ 对所得结果的每一行做一维变换（右乘 $\mathbf{A}^T$）</strong>，就得到了统一的二维正交矩阵变换对：</p>
${formula('ch7-1-2d-eq',H`\mathbf{T} = \mathbf{A}\mathbf{F}\mathbf{A}^T,\qquad \mathbf{F} = \mathbf{A}^T\mathbf{T}\mathbf{A}`,'F 为 N×N 空间像素矩阵，T 为 N×N 变换系数矩阵；若基矩阵含复数（如酉 DFT），将转置 T 换为共轭转置 * 即可。')}

<h2 data-block-id="ch7-1-basis-img">2. 什么是“基图像”（Basis Images）？——用 $N^2$ 块标准瓷砖拼出任意画面</h2>
<p data-block-id="ch7-1-basis-text">把上面的逆变换 $\mathbf{F} = \mathbf{A}^T\mathbf{T}\mathbf{A}$ 按矩阵元素展开，会看到一幅极具几何美感的拼图图景：令 $\mathbf{a}_u$ 表示矩阵 $\mathbf{A}$ 第 $u$ 行转置而成的列向量，那么外积 $\mathbf{S}_{u,v} = \mathbf{a}_u \mathbf{a}_v^T$ 就是一幅固定不变的 $N \times N$ 小图像，称为第 $(u,v)$ 号<strong>基图像</strong>。任意一幅 $N \times N$ 图像 $\mathbf{F}$，都不外乎是这 $N^2$ 幅基图像按权重 $T(u,v)$ 线性叠加的总和：</p>
${formula('ch7-1-basis-eq',H`\mathbf{F} = \sum_{u=0}^{N-1}\sum_{v=0}^{N-1} T(u,v)\,\mathbf{S}_{u,v},\qquad \mathbf{S}_{u,v} = \mathbf{a}_u \mathbf{a}_v^T`,'变换系数 T(u,v) 的直观物理含义：原图 F 里究竟掺入了多少份“第 (u,v) 号基图像瓷砖”。')}
<p data-block-id="ch7-1-hand-calc">我们亲手算一个 $2 \times 2$ 的极简正交变换（冈萨雷斯例 7.2），把公式和能量规律一次摸透。取两条正交单位向量拼成矩阵 $\mathbf{A}$，作用于 $2 \times 2$ 像素块 $\mathbf{F}$：</p>
${formula('ch7-1-ex72',H`\mathbf{A} = \frac{1}{\sqrt{2}}\begin{bmatrix}1 & 1 \\ 1 & -1\end{bmatrix},\quad \mathbf{F} = \begin{bmatrix}20 & 63 \\ 21 & 128\end{bmatrix}\quad\Longrightarrow\quad \mathbf{T} = \mathbf{A}\mathbf{F}\mathbf{A}^T = \frac{1}{2}\begin{bmatrix}1 & 1 \\ 1 & -1\end{bmatrix}\begin{bmatrix}20 & 63 \\ 21 & 128\end{bmatrix}\begin{bmatrix}1 & 1 \\ 1 & -1\end{bmatrix} = \begin{bmatrix}116 & -75 \\ -33 & 32\end{bmatrix}`)}
<p data-block-id="ch7-1-energy-rule">仔细核对这四个数字，立刻就能抓到正交图像变换的两条黄金性质：</p>
<ul data-block-id="ch7-1-props">
  <li><strong>总能量严格守恒（帕塞瓦尔性质）</strong>：原像素平方和为 $20^2 + 63^2 + 21^2 + 128^2 = 21194$；变换后四个系数的平方和为 $116^2 + (-75)^2 + (-33)^2 + 32^2 = 13456 + 5625 + 1089 + 1024 = 21194$，分毫不差！正交变换只是在空间里旋转了坐标系，绝不凭空增减向量模长。</li>
  <li><strong>去相关与能量紧致化（Energy Compaction）</strong>：原像素块四个角落数值散落，而变换后仅左上角直流项 $T(0,0)=116$ 一个系数就独占了总能量的 $13456 / 21194 \approx \mathbf{63.5\%}$，连同 $T(0,1)=-75$ 两项更集中了 $\mathbf{90.0\%}$ 的能量！原本彼此高度相关的相邻像素，变换后被重新打包成“极少数大系数 + 一大片接近零的小系数”——这正是后续图像去噪与有损压缩赖以成立的根基。</li>
</ul>
<p data-block-id="ch7-1-lab-lead">如果在 $8 \times 8$ 图像块上取最平凡的单位矩阵 $\mathbf{A} = \mathbf{I}$（标准单位脉冲基），每幅基图像 $\mathbf{S}_{u,v}$ 都只有第 $(u,v)$ 个像素亮、其余 63 格全为 $0$，这就是日常逐像素记录图像的方式；而只要把 $\mathbf{A}$ 换成满足 $\mathbf{A}\mathbf{A}^T = \mathbf{I}$ 的正交波形行向量组——例如平滑起伏的余弦波基、正负跳变的方波基，或是逐级缩窄的局部阶跃基（这三族经典正交矩阵的具体公式将在 7.2 与 7.3 节依次推导）——外积 $\mathbf{S}_{u,v} = \mathbf{a}_u \mathbf{a}_v^T$ 就会组成一套截然不同的 64 块“标准瓷砖”。在下方实验中从标准单位基出发依次切换预览，并点击任意一块瓷砖查看它的外积生成细节：</p>
`)+lab('basis-images-lab','四类 8×8 正交变换的二维基图像图谱','可从“标准单位脉冲基（A = I）”出发，依次预览余弦波基、方波基与多尺度局部阶跃基的全套 64 幅基图像 S_{u,v}（中性灰代表 0，亮白为正，深黑为负），点击任意 (u, v) 子格放大查看行基向量 aᵤ 与列基向量 aᵥ 的外积分解。')+reading(H`
${extBox('ch7-1-klt-ext','理论上能量最集中的变换：K-L 变换（KLT / 主成分分析 PCA）','既然正交变换的目标是消除像素间相关性、把能量尽量挤进前几个系数，数学上是否存在“绝对最优”的正交基？答案是肯定的——它就是以图像块协方差矩阵的特征向量作为行基构成的 Karhunen–Loève 变换（KLT，在特征提取与统计学中即主成分分析 PCA），变换后不同系数之间的协方差严格为零。然而 KLT 的基向量依赖于具体输入图像的统计分布，每换一张图都要重新估计协方差并求解特征值，既无通用快速算法，解码端还必须额外获知基矩阵。因此实际图像标准（如 JPEG）普遍选用固定基且性能极度逼近 KLT 的离散余弦变换（DCT，详见下一节）。')}
${codeExample('ch7-1-code', {
  title: '构造 8×8 实正交基矩阵并验证外积基图像与 T = A * F * Aᵀ',
  matlab: {
    filename: 'ch7_1_orthogonal_basis_demo.m',
    key: H`A2 = [1 1; 1 -1] / sqrt(2);           % 例 7.2 的 2×2 正交基矩阵
A  = kron(A2, kron(A2, A2));          % 克罗内克积扩展为 8×8 实正交阵 (满足 A*A' = I)
S_1_2 = A(2, :)' * A(3, :);           % 外积生成 (u=1, v=2) 号基图像 (MATLAB 下标从 1 起算)
T = A * F * A';                       % 二维正交正变换（总能量 norm(T,'fro')^2 == norm(F,'fro')^2）
F_rec = A' * T * A;                   % 二维正交逆变换无损还原`,
    full: H`clear; clc;
% 由例 7.2 的 2×2 正交阵通过张量积构造 8×8 实正交矩阵 A
A2 = [1 1; 1 -1] / sqrt(2);
A  = kron(A2, kron(A2, A2));
fprintf('正交性误差 ||A*A'' - I||_F = %.2e\\n', norm(A * A' - eye(8), 'fro'));

% 随机生成或读取一个 8×8 图像块 F
rng(7);
F = round(255 * rand(8, 8));

% 正变换、逆变换与能量守恒核对
T = A * F * A';
F_rec = A' * T * A;
fprintf('原像素块能量 sum(F.^2) = %.2f, 变换域能量 sum(T.^2) = %.2f\\n', ...
    sum(F(:).^2), sum(T(:).^2));
fprintf('最大逆变换重构误差 = %.2e\\n', max(abs(F(:) - F_rec(:))));

% 用全部 64 幅基图像 S_{u,v} = a_u * a_v^T 按权重 T(u,v) 叠加还原 F
F_tiles = zeros(8, 8);
for u = 1:8
    for v = 1:8
        S_uv = A(u, :)' * A(v, :);
        F_tiles = F_tiles + T(u, v) * S_uv;
    end
end
fprintf('64 块基图像瓷砖加权拼图误差 = %.2e\\n', max(abs(F(:) - F_tiles(:))));`
  },
  python: {
    filename: 'ch7_1_orthogonal_basis_demo.py',
    env: '仅依赖 numpy：pip install numpy',
    key: H`A2 = np.array([[1.0, 1.0], [1.0, -1.0]]) / np.sqrt(2.0)
A  = np.kron(A2, np.kron(A2, A2))     # 构造 8×8 实正交基矩阵 (满足 A @ A.T = I)
S_1_2 = np.outer(A[1, :], A[2, :])    # 外积生成 (u=1, v=2) 号基图像 S_{1,2} = a_1 a_2^T
T = A @ F @ A.T                       # 二维正交正变换
F_rec = A.T @ T @ A                   # 二维正交逆变换无损还原`,
    full: H`import numpy as np

# 由例 7.2 的 2×2 正交基矩阵构造 8×8 实正交矩阵 A
A2 = np.array([[1.0, 1.0], [1.0, -1.0]]) / np.sqrt(2.0)
A = np.kron(A2, np.kron(A2, A2))
print(f"正交性误差 ||A @ A.T - I|| = {np.linalg.norm(A @ A.T - np.eye(8)):.2e}")

rng = np.random.default_rng(7)
F = rng.integers(0, 256, size=(8, 8)).astype(np.float64)

T = A @ F @ A.T
F_rec = A.T @ T @ A
print(f"空间域总能量 ∑F² = {np.sum(F ** 2):.2f} | 变换域总能量 ∑T² = {np.sum(T ** 2):.2f}")
print(f"逆变换最大重构误差 = {np.max(np.abs(F - F_rec)):.2e}")

# 用 64 幅外积基图像 S_{u,v} 线性叠加拼回原图块 F
F_tiles = sum(T[u, v] * np.outer(A[u, :], A[v, :]) for u in range(8) for v in range(8))
print(f"64 块基图像加权拼图误差 = {np.max(np.abs(F - F_tiles)):.2e}")`
  }
})}
${quiz('ch7-1-quiz','设 A 为 8×8 实正交变换矩阵（满足 AAᵀ = I），对任意 8×8 图像块 F 计算变换 T = AFAᵀ。若将矩阵 F 所有元素的平方和与矩阵 T 所有元素的平方和相比，结果如何？',['T 的平方和更大，因为能量被放大集中了','两者严格相等，正交变换只重新分配能量而不改变总能量','T 的平方和变为原来的 1/64'],1,'实正交变换相当于高维欧氏空间中的刚体旋转或镜像，Frobenius 范数平方 tr(FFᵀ) = tr(AᵀTAAᵀTᵀA) = tr(TTᵀ) 严格守恒，所谓“能量集中”是指总能量向少数几个低频系数汇集。')}
`));

cp('7','2','dct-transforms','离散余弦变换与实值正交变换','镜像偶延拓消除边界悬崖 · 二维 DCT 公式 · 沃尔什—阿达玛方波基 · 能量紧致化对比',reading(H`
<p data-block-id="ch7-2-hook">学完第 4 章的傅里叶变换后，几乎每位初学者都会好奇一个问题：<strong>既然二维 DFT 已经具备快速算法 FFT，为什么后来统治全世界的图像与视频压缩标准（JPEG、MPEG、H.264/HEVC）全都不用 DFT，而一致选择了离散余弦变换（Discrete Cosine Transform, DCT）？</strong></p>

<h2 data-block-id="ch7-2-even-ext">1. 核心秘密：从“首尾硬撞的周期悬崖”到“严丝合缝的镜像偶延拓”</h2>
<p data-block-id="ch7-2-even-text">表面上看，DCT 省去了复数虚部，把实数像素直接变成实数系数，节省了一半存储操作；但更深层的决定性优势，藏在<strong>块边界的隐含延拓方式</strong>里！</p>
<p data-block-id="ch7-2-even-explain">观察下方几何对照图中的一条从左暗到右亮平缓爬升的 $N$ 点图像块剖面。回忆第 4-1.1 节，<strong>$N$ 点 DFT 在数学上默认把这段序列首尾相接做周期平铺</strong>——于是每一段末尾的最高亮像素右边，突然硬生生接上了下一周期开头的最暗像素！这道原图里根本不存在的<strong>人工周期跳变悬崖</strong>，会激发出成串缓慢衰减的高频正弦分量，导致能量大量泄露到高频区。而 <strong>DCT 在数学上等价于先把 $N$ 点序列向右镜像翻折，拼成长度为 $2N$ 的偶对称序列后再做周期延拓</strong>：暗端接暗端、亮端接亮端，折返处平滑如山峰山谷，彻底消除了人为边界跳变！</p>
<figure data-block-id="ch7-2-svg-ext" class="reading-figure">
<svg viewBox="0 0 760 215" role="img" aria-label="DFT 周期延拓边界跳变与 DCT 2N 镜像偶延拓平滑过渡几何对比" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <g transform="translate(22,18)">
    <text x="8" y="16" font-size="13" font-weight="600" fill="#1c3039">(a) DFT 隐含的 N 点周期延拓：周期接缝处产生剧烈人工跳变（激发虚假高频）</text>
    <line x1="10" y1="78" x2="700" y2="78" stroke="#d5ded8" stroke-width="1"/>
    <rect x="240" y="26" width="220" height="58" fill="#e9f3ef" opacity="0.7"/>
    <text x="302" y="40" font-size="11" fill="#176d67" font-weight="600">原始 N 点序列</text>
    <!-- Periodic sawtooth ramps -->
    <polyline points="20,72 225,32" fill="none" stroke="#8aa098" stroke-width="2" stroke-dasharray="4 3"/>
    <line x1="225" y1="32" x2="248" y2="72" stroke="#c84b31" stroke-width="2.4" stroke-dasharray="3 2"/>
    <polyline points="248,72 452,32" fill="none" stroke="#176d67" stroke-width="3"/>
    <line x1="452" y1="32" x2="475" y2="72" stroke="#c84b31" stroke-width="2.4" stroke-dasharray="3 2"/>
    <polyline points="475,72 680,32" fill="none" stroke="#8aa098" stroke-width="2" stroke-dasharray="4 3"/>
    <!-- Dots on main N=4 -->
    <circle cx="248" cy="72" r="4" fill="#176d67"/><circle cx="316" cy="59" r="4" fill="#176d67"/><circle cx="384" cy="45" r="4" fill="#176d67"/><circle cx="452" cy="32" r="4" fill="#176d67"/>
    <text x="458" y="57" font-size="11" fill="#c84b31" font-weight="600">← 悬崖跳变！</text>
  </g>
  <g transform="translate(22,115)">
    <text x="8" y="16" font-size="13" font-weight="600" fill="#1c3039">(b) DCT 隐含的 2N 点镜像偶延拓：折返处首尾等高衔接，能量高度聚拢于低频</text>
    <line x1="10" y1="78" x2="700" y2="78" stroke="#d5ded8" stroke-width="1"/>
    <rect x="240" y="26" width="220" height="58" fill="#e9f3ef" opacity="0.7"/>
    <rect x="460" y="26" width="220" height="58" fill="#f7f2e7" opacity="0.7"/>
    <text x="302" y="40" font-size="11" fill="#176d67" font-weight="600">原始 N 点</text>
    <text x="520" y="40" font-size="11" fill="#8c734b" font-weight="600">镜像偶对称 N 点</text>
    <!-- Symmetric tent wave -->
    <polyline points="25,32 225,72 248,72" fill="none" stroke="#8aa098" stroke-width="2" stroke-dasharray="4 3"/>
    <polyline points="248,72 452,32" fill="none" stroke="#176d67" stroke-width="3"/>
    <line x1="460" y1="24" x2="460" y2="84" stroke="#8c734b" stroke-width="1.4" stroke-dasharray="4 3"/>
    <polyline points="452,32 468,32 672,72" fill="none" stroke="#bb653e" stroke-width="2.5"/>
    <circle cx="248" cy="72" r="4" fill="#176d67"/><circle cx="316" cy="59" r="4" fill="#176d67"/><circle cx="384" cy="45" r="4" fill="#176d67"/><circle cx="452" cy="32" r="4" fill="#176d67"/>
    <circle cx="468" cy="32" r="3.5" fill="#bb653e"/><circle cx="536" cy="45" r="3.5" fill="#bb653e"/><circle cx="604" cy="59" r="3.5" fill="#bb653e"/><circle cx="672" cy="72" r="3.5" fill="#bb653e"/>
    <text x="472" y="26" font-size="11" fill="#176d67" font-weight="600">平滑折返，零跳变</text>
  </g>
</svg>
<figcaption>同一条渐变图像行在 DFT 周期延拓（上）与 DCT 镜像偶延拓（下）下的边界连续性差异</figcaption>
</figure>

<h2 data-block-id="ch7-2-dct-def">2. 一维与二维离散余弦变换（DCT）标准公式</h2>
<p data-block-id="ch7-2-dct-text">工程与教科书中默认使用的标准形式称为 <strong>DCT-II</strong>。设一维序列长度为 $N$（空间下标 $x = 0, \dots, N-1$，频率下标 $u = 0, \dots, N-1$），其正变换核与逆变换核完全相同，均为实正交余弦基：</p>
${formula('ch7-2-dct1d',H`T(u) = \alpha(u)\sum_{x=0}^{N-1} f(x)\cos\!\left[\frac{(2x+1)u\pi}{2N}\right],\qquad \alpha(u) = \begin{cases}\sqrt{1/N}, & u = 0 \\ \sqrt{2/N}, & u = 1,2,\dots,N-1\end{cases}`,'相位中的 (2x+1) 半像素偏移确保镜像对称轴恰好落在 x = −0.5 与 x = N − 0.5 处，使 2N 偶延拓后纯正弦虚部严格抵消为零。')}
<p data-block-id="ch7-2-dct2d-text">套用上一节的 $\mathbf{T} = \mathbf{A}_C\mathbf{F}\mathbf{A}_C^T$，<strong>二维 $N \times N$ 离散余弦正变换与逆变换</strong>即刻写出：</p>
${formula('ch7-2-dct2d',H`T(u,v) = \alpha(u)\alpha(v)\sum_{x=0}^{N-1}\sum_{y=0}^{N-1} f(x,y)\cos\!\left[\frac{(2x+1)u\pi}{2N}\right]\cos\!\left[\frac{(2y+1)v\pi}{2N}\right]`)}
${formula('ch7-2-idct2d',H`f(x,y) = \sum_{u=0}^{N-1}\sum_{v=0}^{N-1} \alpha(u)\alpha(v)\,T(u,v)\cos\!\left[\frac{(2x+1)u\pi}{2N}\right]\cos\!\left[\frac{(2y+1)v\pi}{2N}\right]`,'u = v = 0 处的 T(0,0) = (1/N)∑∑f(x,y) 称为直流系数（DC），其余 63 项（当 N=8 时）统称为交流系数（AC）。')}
<p data-block-id="ch7-2-dct-hand">拿四点平滑斜坡序列 $f = [10, 20, 30, 40]$（$N=4$）心算验证一下：直流项 $T(0) = \frac{1}{2}(10+20+30+40) = 50$；第一交流项 $T(1) \approx -22.30$；而对称偶次项因余弦奇对称正负相消，算得 $T(2) = \mathbf{0}$，最高频项也仅有 $T(3) \approx -1.58$！整条序列 $99.9\%$ 以上的非直流波动能量都被 $T(1)$ 一项干净利落地收拢了。</p>

<h2 data-block-id="ch7-2-wht">3. 沃尔什—阿达玛变换（WHT）：只用加减法的方波正交基</h2>
<p data-block-id="ch7-2-wht-text">在余弦平滑波之外，还有一类在超低功耗硬件与快速模式匹配中独树一帜的实正交变换——<strong>沃尔什—阿达玛变换（Walsh–Hadamard Transform, WHT）</strong>。当 $N = 2^n$ 时，未归一化的自然阿达玛矩阵 $\mathbf{H}_N$ 通过极简的分块递推构造，元素<strong>只有 $+1$ 和 $-1$ 两种取值</strong>：</p>
${formula('ch7-2-hadamard',H`\mathbf{H}_1 = [1],\qquad \mathbf{H}_{2k} = \begin{bmatrix}\mathbf{H}_k & \mathbf{H}_k \\ \mathbf{H}_k & -\mathbf{H}_k\end{bmatrix},\qquad \mathbf{A}_W = \frac{1}{\sqrt{N}}\,\operatorname{sort}_{\mathrm{seq}}(\mathbf{H}_N)`,'将 H_N 各行按符号变号次数（称为“序率” Sequency，类比正弦波过零频率）从 0 到 N−1 升序重排并除以 √N，即得序率排列的正交 WHT 矩阵。')}
<p data-block-id="ch7-2-wht-compare">因为矩阵里只有 $\pm 1$，计算 WHT 完全不需要浮点三角函数乘法，仅靠整数加减法就能飞快完成。不过正所谓一分耕耘一分收获：自然照片的光影多为连续平滑过渡，拿棱角生硬的 $\pm 1$ 方波去拟合平滑斜面时，需要动用更多高频方波去修补台阶，因此<strong>能量集中能力明显弱于平滑余弦基 DCT</strong>，低保留率截断时容易露出细碎的方块锯齿。</p>
<p data-block-id="ch7-2-lab-lead">在下方实验中，我们将真实图像划分为 $8 \times 8$ 子块，分别做二维 <strong>DFT、WHT 与 DCT</strong>，并在每个子块内<strong>只保留幅值最大的前 $p\%$ 个系数</strong>（其余置零后逆变换还原），同台对比三者的重建画面与均方误差 MSE：</p>
`)+lab('transform-compaction-lab','8×8 分块下 DFT、WHT 与 DCT 的能量紧致化同台对决','拖动“每块保留最大系数比例”滑块（特别是压低到 6%–15%，即每 64 个系数仅留 4–10 个），对比三种变换重建图像的块边界平滑度与底部实时计算的均方误差 MSE / PSNR。')+reading(H`
${extBox('ch7-2-fourier-rel-ext','其他实值三角变换简览：离散正弦变换（DST）与哈特利变换（DHT）','除 DCT 外，傅里叶家族还有两个偶见的实值亲戚：离散正弦变换（DST）隐含奇对称延拓且两端固定为零，适合边界值已知趋零的偏微分方程求解，但因自然图像块边界很少恰好为零，压缩表现不及 DCT；离散哈特利变换（DHT）用 cas(θ) = cos θ + sin θ 合并实虚部，正逆变换完全同形，但要获取振幅与相位仍需成对组合下标，在图像压缩中已被 DCT 全面取代。')}
${codeExample('ch7-2-code', {
  kind: 'library',
  title: 'MATLAB 二维分块 DCT 截断重建示例',
  matlab: {
    filename: 'block_dct_demo.m',
    env: '需要 Image Processing Toolbox（提供 blockproc、dct2 与 idct2）。',
    key: H`fun_dct = @(block) dct2(block.data);
fun_idct = @(block) idct2(block.data);
T = blockproc(I, [8 8], fun_dct);            % 对全图逐个 8×8 子块计算二维 DCT
T(abs(T) < 15) = 0;                          % 将微弱高频系数置零
I_rec = blockproc(T, [8 8], fun_idct);       % 逐块逆变换还原图像`,
    full: H`clear; close all;
file = 'input.png';
I = double(imread(file));
if size(I, 3) == 3, I = double(rgb2gray(uint8(I))); end

fun_dct  = @(block) dct2(block.data);
fun_idct = @(block) idct2(block.data);

T = blockproc(I, [8 8], fun_dct);
zero_ratio = mean(abs(T(:)) < 15) * 100;
T(abs(T) < 15) = 0;
I_rec = blockproc(T, [8 8], fun_idct);

psnr_val = 10 * log10(255^2 / mean((I(:) - I_rec(:)).^2));
subplot(1, 2, 1); imshow(I, [0 255]);     title('输入灰度原图');
subplot(1, 2, 2); imshow(I_rec, [0 255]);
title(sprintf('8×8 分块 DCT 重建（置零 %.1f%%，PSNR = %.2f dB）', zero_ratio, psnr_val));`
  }
})}
${quiz('ch7-2-quiz','将同一幅自然灰度图像划分为 8×8 子块，分别做二维 DFT 与二维 DCT，并在每块中只保留幅值最大的 6 个系数。为什么 DCT 重建图像的块接缝通常比 DFT 轻得多？',['因为 DCT 丢掉了所有低频直流分量','因为 DCT 隐含 2N 镜像偶延拓，消除了 N 点周期首尾硬接产生的人工边界跳变','因为 DCT 是非线性滤波运算'],1,'DFT 默认 N 点周期重复，块左端与右端灰度不同时会形成人工阶跃并耗费大量高频系数去拟合该跳变；DCT 等价于 2N 偶对称镜像延拓，折返处连续无跳变，低频余弦即可平滑贴合块内趋势。')}
`));

cp('7','3','time-frequency-haar','时频局部化与 Haar 变换初探','全局正弦基的位置盲区 · 时频平面海森堡格砖 · Haar 均值与半差多尺度手算',reading(H`
<p data-block-id="ch7-3-hook">无论是第 4 章的 DFT 还是上一节大放异彩的 DCT，它们都有一个与生俱来的共同短板——<strong>每一条正余弦基函数都从头到尾铺满整个观测区间，毫无局部空间定位能力！</strong></p>
<p data-block-id="ch7-3-music-analogy">设想图像某一行像素中，左侧是一大片柔和渐变的天空，右侧第 $210$ 列处突然竖着一根 $1$ 像素宽的明亮避雷针。当你对这一整行做完傅里叶变换或余弦变换，频谱上确实会出现许多高频分量；可只看幅度谱，这根亮针留在第 $210$ 列还是挪到第 $30$ 列，幅度谱几乎没有区别（位置信息被搅碎打散进了成百上千个频点的微妙相位差里，一旦某个频点被量化截断，整行都会泛起波纹）。打个形象的比方：<strong>傅里叶频谱只告诉了你“整首曲子按响过哪些琴键（频率）”，却弄丢了最重要的五线谱信息——“每个音符究竟在第几拍响起（时间/空间位置）”！</strong></p>

<h2 data-block-id="ch7-3-tiles">1. 时频平面上的四种“探测格砖”</h2>
<p data-block-id="ch7-3-tiles-text">我们能不能设计一套既能分辨频率快慢、又能锁定空间坐标的基函数？物理学与信号分析中的<strong>测不准原理（海森堡框）</strong>指出：任何基函数在空间/时间轴上的有效宽度 $\Delta t$ 与在频率轴上的有效带宽 $\Delta \omega$，两者的乘积（即下方<strong>时频格砖的面积</strong>）存在一个不可压缩的固定正下界——想把位置卡得越窄（$\Delta t$ 极小），频率范围就必然摊得越宽（$\Delta \omega$ 变大），反之亦然。对照下面四幅时频平面剖分图，四代基函数的设计哲学一目了然：</p>
<figure data-block-id="ch7-3-svg-tiles" class="reading-figure">
<svg viewBox="0 0 760 210" role="img" aria-label="标准冲激基、傅里叶/DCT基、加窗短时傅里叶与小波变换的时频平面格砖对比" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Panel 1: Standard impulse -->
  <g transform="translate(26,22)">
    <text x="68" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#1c3039">(a) 标准脉冲基 δ</text>
    <rect x="0" y="22" width="136" height="136" fill="#fff" stroke="#7d9088" stroke-width="1.4"/>
    <line x1="27" y1="22" x2="27" y2="158" stroke="#176d67" stroke-width="1.2"/><line x1="54" y1="22" x2="54" y2="158" stroke="#176d67" stroke-width="1.2"/><line x1="81" y1="22" x2="81" y2="158" stroke="#176d67" stroke-width="1.2"/><line x1="108" y1="22" x2="108" y2="158" stroke="#176d67" stroke-width="1.2"/>
    <rect x="54" y="22" width="27" height="136" fill="#176d67" opacity="0.18"/>
    <text x="68" y="176" text-anchor="middle" font-size="11" fill="#5e7069">纯空间定位，无频率分辨率</text>
  </g>
  <!-- Panel 2: Fourier / DCT -->
  <g transform="translate(208,22)">
    <text x="68" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#1c3039">(b) DFT / DCT 基</text>
    <rect x="0" y="22" width="136" height="136" fill="#fff" stroke="#7d9088" stroke-width="1.4"/>
    <line x1="0" y1="49" x2="136" y2="49" stroke="#176d67" stroke-width="1.2"/><line x1="0" y1="76" x2="136" y2="76" stroke="#176d67" stroke-width="1.2"/><line x1="0" y1="103" x2="136" y2="103" stroke="#176d67" stroke-width="1.2"/><line x1="0" y1="130" x2="136" y2="130" stroke="#176d67" stroke-width="1.2"/>
    <rect x="0" y="76" width="136" height="27" fill="#176d67" opacity="0.18"/>
    <text x="68" y="176" text-anchor="middle" font-size="11" fill="#5e7069">纯频率分辨，无空间定位</text>
  </g>
  <!-- Panel 3: Windowed STFT -->
  <g transform="translate(390,22)">
    <text x="68" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#1c3039">(c) 加窗傅里叶 STFT</text>
    <rect x="0" y="22" width="136" height="136" fill="#fff" stroke="#7d9088" stroke-width="1.4"/>
    <line x1="34" y1="22" x2="34" y2="158" stroke="#176d67" stroke-width="1"/><line x1="68" y1="22" x2="68" y2="158" stroke="#176d67" stroke-width="1"/><line x1="102" y1="22" x2="102" y2="158" stroke="#176d67" stroke-width="1"/>
    <line x1="0" y1="56" x2="136" y2="56" stroke="#176d67" stroke-width="1"/><line x1="0" y1="90" x2="136" y2="90" stroke="#176d67" stroke-width="1"/><line x1="0" y1="124" x2="136" y2="124" stroke="#176d67" stroke-width="1"/>
    <rect x="34" y="56" width="34" height="34" fill="#bb653e" opacity="0.22"/>
    <text x="68" y="176" text-anchor="middle" font-size="11" fill="#5e7069">全谱固定窗宽，高低频难兼顾</text>
  </g>
  <!-- Panel 4: Wavelet dyadic tiles -->
  <g transform="translate(572,22)">
    <text x="76" y="12" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">(d) 小波变换多尺度格砖</text>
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
    <text x="76" y="176" text-anchor="middle" font-size="11" font-weight="600" fill="#176d67">低频宽窗辨趋势，高频窄窗锁突变</text>
  </g>
  <!-- Shared axis hint -->
  <text x="12" y="95" font-size="11" fill="#5e7069" transform="rotate(-90 12,95)">频率 ω ↑</text>
</svg>
<figcaption>横轴为空间/时间位置 t，纵轴为频率 ω：小波基（d）保持每块格砖面积恒定，但随频率升高自动缩窄空间跨度</figcaption>
</figure>
<p data-block-id="ch7-3-tile-rule">看清图（d）那排长短交错的砖块，你就抓住了小波变换最精妙的灵魂：自然图像里，<strong>低频背景往往绵延一大片区域</strong>，不需要精确到 1 个像素，因此用扁宽格砖做长距离平滑统计；而<strong>高频边缘与噪点总是骤然出现在极窄的一两个像素处</strong>，因此小波自动把探针缩成瘦高格砖，像显微镜一样精准钉死突变发生的坐标！</p>

<h2 data-block-id="ch7-3-haar">2. 最质朴的多尺度探针：Haar 变换（求均值留概貌，求差值抓跳变）</h2>
<p data-block-id="ch7-3-haar-intro">早在 1910 年数学家阿尔弗雷德·哈尔（Alfréd Haar）构造的一组阶跃正交基，正是历史上第一个、也是最好懂的正交小波！它的核心动作简单到小学生都能心算：把序列里相邻的两个数 $(a, b)$ 配成一对，同时算出一个<strong>加权和（缩放近似 $c$）</strong>和一个<strong>加权差（局部细节 $d$）</strong>：</p>
${formula('ch7-3-haar-pair',H`c = \frac{a + b}{\sqrt{2}},\qquad d = \frac{a - b}{\sqrt{2}}\quad\Longleftrightarrow\quad a = \frac{c + d}{\sqrt{2}},\qquad b = \frac{c - d}{\sqrt{2}}`,'乘以 1/√2 取代直觉上的 1/2，是为了严格保持正交能量守恒：c² + d² = (a+b)²/2 + (a−b)²/2 = a² + b²！')}
<p data-block-id="ch7-3-haar-hand">以冈萨雷斯例 7.20 的四点序列 $f = [1, 4, -3, 0]$ 为例，亲手走完两级分解，多尺度金字塔立刻跃然纸上：</p>
<ol data-block-id="ch7-3-haar-steps">
  <li><strong>第一级分解（细尺度，两两配对 $[1, 4]$ 与 $[-3, 0]$）</strong>：算出两个近似系数 $c_1 = \bigl[\frac{1+4}{\sqrt{2}}, \frac{-3+0}{\sqrt{2}}\bigr] = \bigl[\frac{5}{\sqrt{2}}, -\frac{3}{\sqrt{2}}\bigr]$，以及精确记录“左半段跳变”和“右半段跳变”的两个细尺度细节系数 $d_1 = \bigl[\frac{1-4}{\sqrt{2}}, \frac{-3-0}{\sqrt{2}}\bigr] = \bigl[-\frac{3}{\sqrt{2}}, -\frac{3}{\sqrt{2}}\bigr]$。</li>
  <li><strong>第二级分解（粗尺度，只对近似序列 $c_1$ 继续配对！）</strong>：细尺度细节 $d_1$ 原封不动存档，把刚才的 $c_1 = \bigl[\frac{5}{\sqrt{2}}, -\frac{3}{\sqrt{2}}\bigr]$ 再做一次和差：得到全序列总概貌 $c_0 = \frac{5/\sqrt{2} + (-3/\sqrt{2})}{\sqrt{2}} = \mathbf{1}$，以及反映“前半段与后半段整体落差”的粗尺度细节 $d_0 = \frac{5/\sqrt{2} - (-3/\sqrt{2})}{\sqrt{2}} = \mathbf{4}$！</li>
</ol>
<p data-block-id="ch7-3-haar-matrix">把最终留下的四个数排成一排 $\mathbf{t} = \bigl[1,\; 4,\; -\frac{3}{\sqrt{2}},\; -\frac{3}{\sqrt{2}}\bigr]^T$，它恰好等价于左乘下面这个 $4 \times 4$ <strong>Haar 正交变换矩阵 $\mathbf{A}_H$</strong>（注意第 3 行只在前半段非零、第 4 行只在后半段非零——局部定位能力在矩阵里的零元素上一眼可见！）：</p>
${formula('ch7-3-haar4-mat',H`\mathbf{A}_H = \frac{1}{2}\begin{bmatrix}1 & 1 & 1 & 1 \\ 1 & 1 & -1 & -1 \\ \sqrt{2} & -\sqrt{2} & 0 & 0 \\ 0 & 0 & \sqrt{2} & -\sqrt{2}\end{bmatrix},\qquad \mathbf{A}_H\begin{bmatrix}1\\4\\-3\\0\end{bmatrix} = \begin{bmatrix}1 \\ 4 \\ -3/\sqrt{2} \\ -3/\sqrt{2}\end{bmatrix}`)}
<p data-block-id="ch7-3-lab-lead">在下方 8 点序列实验里，观察“平坦台阶 + 孤立尖峰”信号经过三级 Haar 分解后，平坦段是怎样让细节系数成片归零、而孤立尖峰又是怎样被对应的局部细节格精准捕获的：</p>
`)+lab('haar-1d-lab','8 点序列的一维 Haar 三级分解与完美重构推演','切换预设波形（或直接在输入框修改 8 个数字），逐级查看“近似序列 cⱼ（左）”与“局部细节 dⱼ（右）”的塔式生成过程，核对总能量守恒与逆向无损还原。')+reading(H`
${quiz('ch7-3-quiz','对 8 点序列 [10, 10, 10, 10, 10, 10, 50, 10]（仅第 7 个点有一个尖峰）做第一级 Haar 分解，得到的 4 个细尺度细节系数 d₁ 中有几个非零值？',['全部 4 个都非零','只有第 4 个细节系数 (50−10)/√2 非零，前 3 个平坦配对的细节系数全为 0','全部为 0'],1,'前 3 对像素均为 [10, 10]，相减严格为 0；唯有第 4 对 [50, 10] 命中了尖峰所在的局部区间，细节系数精确锁定异常发生在第 4 个双点块内。')}
`));

cp('7','4','fast-wavelet','多分辨率分析与快速小波变换','嵌套子空间 Vⱼ₊₁ = Vⱼ ⊕ Wⱼ · 尺度函数与小波函数 · 双通道滤波器组与 O(N) 快速算法',reading(H`
<p data-block-id="ch7-4-hook">上一节的 Haar 变换虽然直观好算，但它的基函数全是棱角分明的直角方波——如果拿方波去近似照片里柔和渐变的脸颊或天空，一旦丢掉细微系数就会露出难看的阶梯锯齿。1980 年代末，斯特凡·马拉（Stéphane Mallat）与英格丽·多贝西（Ingrid Daubechies）等人建立起<strong>多分辨率分析（Multiresolution Analysis, MRA）</strong>框架，既造出了平滑紧支集的正交小波，又发现了一套复杂度仅为 $O(N)$ 的<strong>快速小波变换（Fast Wavelet Transform, FWT）</strong>滤波器组。</p>

<h2 data-block-id="ch7-4-mra">1. 多分辨率嵌套空间：粗近似 + 细节差 = 细信号</h2>
<p data-block-id="ch7-4-mra-text">不用被抽象的函数空间符号吓倒，直接拿上一节的 Haar 台阶来对号入座：设尺度下标 $j$ 越大代表网格越精细。所有“每 $2$ 个点保持同一常数值”的粗糙台阶信号组成近似空间 $V_{j}$，所有“单点精细变化”的信号组成更细一级的空间 $V_{j+1}$。从精细画面退回粗糙画面时<strong>被剥离出来的那一层局部起伏细节</strong>，就张成了正交细节子空间 $W_j$。层层向下剥洋葱，任意高分辨率信号都可以唯一拆解为“最底层粗概貌 + 各层细节之和”：</p>
${formula('ch7-4-mra-eq',H`V_{j+1} = V_j \oplus W_j \quad\Longrightarrow\quad V_J = V_0 \oplus W_0 \oplus W_1 \oplus \cdots \oplus W_{J-1}`,'符号 ⊕ 表示正交直和：同一尺度 j 下的近似基与细节基相互正交，不同尺度的细节基之间也两两正交。')}
<p data-block-id="ch7-4-phi-psi">支撑这两类空间的正是两大家族——<strong>尺度函数（Scaling Function，父小波）$\varphi_{j,k}(x)$</strong> 与 <strong>小波函数（Wavelet Function，母小波）$\psi_{j,k}(x)$</strong>：</p>
${formula('ch7-4-basis-scale',H`\varphi_{j,k}(x) = 2^{j/2}\varphi(2^j x - k),\qquad \psi_{j,k}(x) = 2^{j/2}\psi(2^j x - k)`,'整数 j 控制伸缩尺度（j 每加 1，波形宽度缩窄一半、幅值乘 √2 以保持单位能量），整数 k 控制沿空间轴的平移位置。')}
<p data-block-id="ch7-4-daub-text">其中尺度函数积分面积为 $1$（相当于低通平均探针），而小波函数正负交替、总积分面积恒为 $0$（相当于局部带通微分探针）。Daubechies 将 Haar 的 2 个滤波抽头扩展为 4 抽头（<code>db2</code>）、8 抽头（<code>db4</code>）等紧支集正交小波，使 $\varphi$ 与 $\psi$ 变得连续光滑，并且能让线性斜坡乃至高阶多项式光滑区间的细节系数精确归零（高阶消失矩）。下方自动循环动图直观展示了粗尺度平滑近似与细尺度小波探针是如何协同扫描同一条复合信号的：</p>

<figure data-block-id="b-wavelet-sweep-figure" class="reading-figure hue-sweep-stage" style="max-width:680px">
<canvas id="wavelet-sweep-canvas" width="680" height="230" role="img" aria-label="小波探针沿一维复合信号平移伸缩并实时激发细节响应的动态示意"></canvas>
<figcaption>局部紧支集小波探针 ψ_{j,k} 沿信号滑动：在平滑缓变段正负瓣相互抵消（响应近零），滑过阶跃与尖峰瞬间激发出显著极值</figcaption>
</figure>

<h2 data-block-id="ch7-4-fwt">2. Mallat 双通道滤波器组：无需连续积分的 $O(N)$ 快速算法</h2>
<p data-block-id="ch7-4-fwt-text">实际给数字信号算小波变换时，我们根本不需要去画连续曲线 $\psi(x)$！由于粗尺度基函数本身就是细尺度基函数的加权组合（双尺度方程），Mallat 证明：从第 $j+1$ 层近似系数 $c_{j+1}[n]$ 推算下一层近似系数 $c_j[k]$ 和细节系数 $d_j[k]$，<strong>只需要分别通过一个离散低通滤波器 $h_\varphi$ 和一个离散高通滤波器 $h_\psi$，再每隔一个点留一个样本（二倍下采样 <code>↓2</code>）</strong>！</p>
<figure data-block-id="ch7-4-svg-fwt" class="reading-figure">
<svg viewBox="0 0 760 195" role="img" aria-label="一维快速小波正变换分析滤波器组与逆变换综合滤波器组框图" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Forward Analysis Bank -->
  <g transform="translate(18,16)">
    <text x="165" y="14" text-anchor="middle" font-size="13" font-weight="600" fill="#176d67">(a) 单级正变换（分析滤波器组）</text>
    <text x="4" y="92" font-size="12" font-weight="600" fill="#1c3039">c_{j+1}[n]</text>
    <line x1="64" y1="88" x2="94" y2="88" stroke="#1c3039" stroke-width="1.8"/>
    <circle cx="94" cy="88" r="3" fill="#1c3039"/>
    <path d="M94 88 V48 H122 M94 88 V128 H122" fill="none" stroke="#1c3039" stroke-width="1.6"/>
    <!-- Lowpass + down 2 -->
    <rect x="122" y="32" width="84" height="32" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="164" y="52" text-anchor="middle" font-size="12" fill="#176d67" font-weight="600">低通 h_φ(−n)</text>
    <line x1="206" y1="48" x2="228" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="244" cy="48" r="15" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="244" y="53" text-anchor="middle" font-size="12" font-weight="700" fill="#176d67">↓2</text>
    <line x1="259" y1="48" x2="286" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <text x="292" y="52" font-size="12" font-weight="600" fill="#176d67">近似 c_j[k]</text>
    <!-- Highpass + down 2 -->
    <rect x="122" y="112" width="84" height="32" rx="4" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.5"/>
    <text x="164" y="132" text-anchor="middle" font-size="12" fill="#bb653e" font-weight="600">高通 h_ψ(−n)</text>
    <line x1="206" y1="128" x2="228" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="244" cy="128" r="15" fill="#fff" stroke="#bb653e" stroke-width="1.5"/>
    <text x="244" y="133" text-anchor="middle" font-size="12" font-weight="700" fill="#bb653e">↓2</text>
    <line x1="259" y1="128" x2="286" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <text x="292" y="132" font-size="12" font-weight="600" fill="#bb653e">细节 d_j[k]</text>
  </g>
  <line x1="382" y1="20" x2="382" y2="175" stroke="#dce3dd" stroke-width="1.2" stroke-dasharray="4 4"/>
  <!-- Inverse Synthesis Bank -->
  <g transform="translate(398,16)">
    <text x="172" y="14" text-anchor="middle" font-size="13" font-weight="600" fill="#1c3039">(b) 单级逆变换（综合滤波器组：插零 ↑2 后滤波相加）</text>
    <text x="2" y="52" font-size="12" font-weight="600" fill="#176d67">c_j[k]</text>
    <line x1="38" y1="48" x2="60" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="76" cy="48" r="15" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="76" y="53" text-anchor="middle" font-size="12" font-weight="700" fill="#176d67">↑2</text>
    <line x1="91" y1="48" x2="114" y2="48" stroke="#1c3039" stroke-width="1.6"/>
    <rect x="114" y="32" width="80" height="32" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="154" y="52" text-anchor="middle" font-size="12" fill="#176d67" font-weight="600">低通 h_φ(n)</text>

    <text x="2" y="132" font-size="12" font-weight="600" fill="#bb653e">d_j[k]</text>
    <line x1="38" y1="128" x2="60" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="76" cy="128" r="15" fill="#fff" stroke="#bb653e" stroke-width="1.5"/>
    <text x="76" y="133" text-anchor="middle" font-size="12" font-weight="700" fill="#bb653e">↑2</text>
    <line x1="91" y1="128" x2="114" y2="128" stroke="#1c3039" stroke-width="1.6"/>
    <rect x="114" y="112" width="80" height="32" rx="4" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.5"/>
    <text x="154" y="132" text-anchor="middle" font-size="12" fill="#bb653e" font-weight="600">高通 h_ψ(n)</text>

    <path d="M194 48 H242 V74 M194 128 H242 V102" fill="none" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="242" cy="88" r="14" fill="#fff" stroke="#1c3039" stroke-width="1.6"/>
    <text x="242" y="93" text-anchor="middle" font-size="15" font-weight="700" fill="#1c3039">+</text>
    <line x1="256" y1="88" x2="280" y2="88" stroke="#1c3039" stroke-width="1.8"/>
    <text x="285" y="92" font-size="12" font-weight="600" fill="#1c3039">c_{j+1}[n]</text>
  </g>
</svg>
<figcaption>Mallat 快速小波变换框图：正交小波的高通系数由低通系数正负交错反转生成 h_ψ[k] = (−1)^k h_φ[L−1−k]</figcaption>
</figure>
<p data-block-id="ch7-4-complexity">算一笔复杂度账就能明白它为什么叫“快速”小波变换：设滤波器抽头长度为常数 $L$，第一级分解处理 $N$ 个点，下采样后留下的低频支路只有 $N/2$ 个点；第二级只处理 $N/2$ 个点，第三级只处理 $N/4$ 个点……哪怕一直拆到底，总工作量也只是等比级数求和 $L(N + N/2 + N/4 + \cdots) < 2LN = \mathbf{O(N)}$，甚至比快速傅里叶变换 FFT 的 $O(N\log_2 N)$ 还要精简！在下方实验中对比 <code>haar</code>、<code>db2</code>、<code>db4</code> 三种正交小波对一维复合扫描信号的分解表现：</p>
`)+lab('fwt-1d-lab','一维信号在 Haar / db2 / db4 下的多级快速小波分解','切换小波基（2 抽头 Haar、4 抽头 db2、8 抽头 db4）与分解层数，观察平滑斜坡段、阶跃跳变与窄尖峰在各级细节子带 dⱼ 中的响应强弱。')+reading(H`
${extBox('ch7-4-bior-ext','扩展知识：为什么图像压缩标准偏爱“双正交小波”（Biorthogonal Wavelets）？','数学上有一条严格的限制：除了不连续的方波 Haar 之外，任何实系数、有限长度（紧支集）的正交小波都不可能做到左右严格对称（即不具备线性相位），在图像边缘量化时容易引起轻微的不对称偏移。如果放宽“分析核与综合核完全相同”的限制，改用两套一宽一窄、互为对偶且严格左右对称的滤波器组（称为双正交小波，如第 8.5 节 JPEG 2000 著名的 9/7 浮点小波与 5/3 整数小波），就能同时兼顾完美重构、平滑紧支集与严格对称性。')}
${codeExample('ch7-4-code', {
  kind: 'library',
  title: 'MATLAB 一维多级快速小波分解与完美重构',
  matlab: {
    filename: 'wavedec_1d_demo.m',
    env: '需要 Wavelet Toolbox（提供 wavedec、appcoef、detcoef 与 waverec）。',
    key: H`[C, L] = wavedec(x, 3, 'db2');       % 使用 4 抽头 Daubechies 小波做 3 级一维 FWT
cA3 = appcoef(C, L, 'db2', 3);       % 提取第 3 级粗尺度低频近似系数
cD1 = detcoef(C, L, 1);              % 提取第 1 级最精细高频细节系数
x_rec = waverec(C, L, 'db2');        % 综合滤波器组无损逆变换还原`,
    full: H`clear; close all;
N = 256; t = (0:N-1) / N;
% 构造含平滑斜坡、阶跃跳变与局部尖峰的测试扫描线信号
x = 0.6 * t + 0.5 * (t >= 0.45) + 0.8 * (abs(t - 0.78) < 0.01);

[C, L] = wavedec(x, 3, 'db2');
cA3 = appcoef(C, L, 'db2', 3);
cD1 = detcoef(C, L, 1);
x_rec = waverec(C, L, 'db2');

fprintf('重构最大绝对误差: %.3e\n', max(abs(x - x_rec)));
subplot(3, 1, 1); plot(x, 'LineWidth', 1.3);   title('原始一维信号 x');
subplot(3, 1, 2); stem(cA3, 'filled');         title('第 3 级低频近似系数 cA3');
subplot(3, 1, 3); stem(cD1, 'filled');         title('第 1 级高频细节系数 cD1（精准定位跳变与尖峰）');`
  }
})}
${quiz('ch7-4-quiz','使用固定抽头长度（如 L = 4 的 db2 小波）对长度为 N = 2^J 的一维序列执行多级快速小波变换（FWT），其渐近时间复杂度是多少？',['O(N²)','O(N log₂ N)','O(N)'],2,'每一级只对上一级留下的低频近似序列做固定长度卷积并二倍下采样，各层待处理点数依次为 N, N/2, N/4, …，几何级数总和严格小于 2N，因此时间复杂度为线性 O(N)。')}
`));

cp('7','5','wavelet-2d','二维离散小波变换与多尺度图像处理','行列分离四子带 LL/LH/HL/HH · 方向边缘判读 · 塔式多级分解与软硬阈值去噪',reading(H`
<p data-block-id="ch7-5-hook">掌握了一维双通道滤波器组，跨入二维图像只需再来一次熟悉的“行列可分离”操作：<strong>先对图像的每一行做一维低通/高通滤波并横向减半（<code>↓2</code>），再对所得结果的每一列做一维低通/高通滤波并纵向减半（<code>↓2</code>）</strong>。一幅 $M \times N$ 的原图经过一轮滤波下采样，便整齐地裂变为四幅尺寸各为 $\frac{M}{2} \times \frac{N}{2}$ 的子图像（总像素数依然守恒为 $MN$）！</p>

<h2 data-block-id="ch7-5-subbands">1. 读懂二维小波“田字格”四个子带的方向密码</h2>
<p data-block-id="ch7-5-subband-rule">初学者看二维小波谱时最容易把右上角和左下角的方向记混，其实只要顺着“沿哪个方向求差”想一遍，一辈子都不会忘：</p>
<ul data-block-id="ch7-5-four-bands">
  <li><strong>左上角 <code>LL</code>（低频近似子图 $T_\varphi$）</strong>：行低通 + 列低通。横向和纵向都做了平滑平均，相当于原图的一张高信噪比半尺寸缩略图，集中了全图绝大多数能量。</li>
  <li><strong>右上角 <code>LH</code>（水平细节子图 $T_\psi^H$）</strong>：行低通 + 列高通。沿着水平方向平滑保留，跨过上下相邻行求差——<strong>一道横跨画面的水平屋檐，上下明暗剧变而左右平稳，正好把 <code>LH</code> 点得雪亮！</strong></li>
  <li><strong>左下角 <code>HL</code>（垂直细节子图 $T_\psi^V$）</strong>：行高通 + 列低通。跨过左右相邻列求差，沿着竖直方向平滑保留——<strong>一排竖直矗立的建筑窗框或立柱，则会集中点亮 <code>HL</code>！</strong></li>
  <li><strong>右下角 <code>HH</code>（对角细节子图 $T_\psi^D$）</strong>：行高通 + 列高通。专门响应斜向纹理与拐角细节，自然照片中这一块的能量通常最微弱。</li>
</ul>
<p data-block-id="ch7-5-pyramid">做完第一级分解后，三个高频细节子带（<code>LH₁, HL₁, HH₁</code>）留在原地不动，<strong>第二级分解只把左上角的近似子图 <code>LL₁</code> 送进同一个滤波器组继续四等分</strong>，生成更小一圈的 <code>LL₂, LH₂, HL₂, HH₂</code>——层层嵌套下去，就构成了标志性的<strong>塔式多分辨率小波图谱</strong>！</p>
${callout('ch7-5-haar-note','细心辨析：二维 FWT 与第 7.1 节矩阵乘法 T = A_H F A_Hᵀ 完全一样吗？','在一维情况下，J 级 Haar 快速小波变换与直接乘 N×N Haar 矩阵的结果分毫不差；但在二维情况下两者略有不同：矩阵乘法 A_H F A_Hᵀ 会把“最粗尺度的行基”与“最细尺度的列基”也两两配对相乘，而二维 FWT 每次只分解同尺度的左上角 LL，保证每一层都纯粹由同一空间尺度的水平、垂直、对角三个清晰方向组成，更契合视觉特征分析。')}
<p data-block-id="ch7-5-lab1-lead">在下方实验中切换分解层数与小波基，并试着<strong>取消勾选左上角 <code>LL</code> 低频近似</strong>（或者只单独勾选 <code>LH</code> / <code>HL</code>），亲眼看看小波是怎样兵不血刃地把全图多尺度边缘或单一方向结构单独剥离出来的：</p>
`)+lab('dwt2-subband-lab','真实图像的多级二维小波塔式分解与方向子带重构','切换 1–3 级分解观察左图塔式子带排布（细节子带以中灰 128 表示零值）；取消勾选“保留低频近似 LL”即可直接提取多尺度边缘，单独保留 LH 或 HL 可验证水平与垂直边缘的方向分离。')+reading(H`
${extBox('ch7-5-packet-ext','扩展知识：小波包分解（Wavelet Packets）','标准二维离散小波变换每一层只对左上角的低频近似子图 LL 继续四等分，形成左密右疏的对数频带剖分；如果遇到像指纹脊线、织物纹理这类能量大量聚集在中高频窄带的特种图像，把右上 LH、左下 HL、右下 HH 也一并递归四等分，就构成了“小波包树”，能根据具体图像自适应挑选最优频带组合。')}

<h2 data-block-id="ch7-5-denoise">2. 小波阈值收缩去噪：为什么能“抹掉雪花噪点，却不糊边缘”？</h2>
<p data-block-id="ch7-5-denoise-why">回顾第 3 章和第 4 章的平滑去噪，我们一直受困于一对两难矛盾：边缘和噪声都含有高频，低通滤波器压制噪声的同时总会把物体的锐利边缘一起抹糊。<strong>换到二维小波域，这对矛盾迎刃而解！</strong></p>
<p data-block-id="ch7-5-denoise-sparse">原因就在于两者在小波域的分布脾气截然相反：<strong>真实的图像边缘在空间上高度连贯集中</strong>，经过紧支集小波内积后，能量会浓缩到边缘位置上的<strong>极少数大幅值细节系数</strong>上；而零均值高斯白噪声经过正交变换后<strong>依然是同方差的高斯白噪声</strong>，能量均匀散落成遍布全部细节子带的<strong>成千上万个微弱小系数</strong>！因此，只需完整保留顶层低频近似 <code>LL</code>，对所有高频细节系数 $d$ 设定一道门限 $\tau > 0$（David Donoho 提出的经典<strong>小波阈值收缩 Wavelet Shrinkage</strong>）：</p>
${formula('ch7-5-shrink-eq',H`\eta_{\mathrm{hard}}(d,\tau) = \begin{cases}d, & |d| > \tau \\ 0, & |d| \le \tau\end{cases},\qquad \eta_{\mathrm{soft}}(d,\tau) = \begin{cases}\operatorname{sgn}(d)\bigl(|d| - \tau\bigr), & |d| > \tau \\ 0, & |d| \le \tau\end{cases}`,'左式为硬阈值（一刀切清零，大系数原样不动）；右式为软阈值（越过门限的大系数也向零平滑减去 τ，消除 ±τ 处的跳变断点）。')}
<p data-block-id="ch7-5-denoise-lead">硬阈值在数值上往往保留更高的峰值边缘对比度，但因 $\pm\tau$ 处函数不连续，平坦背景偶尔会残留轻微伪影；软阈值由于连续平滑收缩，视觉观感往往更加干净自然。在下方实验中拖动门限 $\tau$，寻找把满屏噪点清零同时令 PSNR 登顶的黄金平衡点：</p>
`)+lab('wavelet-denoise-lab','二维小波硬阈值 vs. 软阈值收缩去噪实验','调节噪声强度与细节门限 τ，切换软阈值与硬阈值，对比细节子带清零比例、边缘锐度保留效果以及实时 PSNR 提升。')+reading(H`
${codeExample('ch7-5-code', {
  kind: 'library',
  title: 'MATLAB 二维小波分解、边缘提取与软阈值去噪',
  matlab: {
    filename: 'dwt2_denoise_demo.m',
    env: '需要 Wavelet Toolbox（提供 dwt2 与 idwt2）。',
    key: H`[cA, cH, cV, cD] = dwt2(I, 'db2');           % 单级二维小波分解为 LL, LH, HL, HH
edges_only = idwt2(zeros(size(cA)), cH, cV, cD, 'db2'); % 置零低频近似提取全方向边缘
tau = 20;                                    % 设定细节收缩门限
soft = @(x) sign(x) .* max(abs(x) - tau, 0); % 软阈值函数
I_clean = idwt2(cA, soft(cH), soft(cV), soft(cD), 'db2');`,
    full: H`clear; close all;
file = 'input.png';
I0 = double(imread(file));
if size(I0, 3) == 3, I0 = double(rgb2gray(uint8(I0))); end
rng(17);
I = I0 + 15 * randn(size(I0));               % 添加标准差为 15 的高斯白噪声

[cA, cH, cV, cD] = dwt2(I, 'db2');
edges_only = idwt2(zeros(size(cA)), cH, cV, cD, 'db2');

tau = 25;
soft = @(x) sign(x) .* max(abs(x) - tau, 0);
I_clean = idwt2(cA, soft(cH), soft(cV), soft(cD), 'db2');

subplot(1, 3, 1); imshow(I, [0 255]);          title('含噪输入图像');
subplot(1, 3, 2); imshow(abs(edges_only), []); title('置零 LL 提取小波边缘');
subplot(1, 3, 3); imshow(I_clean, [0 255]);    title('二维小波软阈值去噪结果');`
  }
})}
${quiz('ch7-5-quiz','在一幅满是水平百叶窗横条纹的图像上做单级二维离散小波变换，除左上角低频近似 LL 外，哪一个细节子带的响应幅值最强？',['右上角 LH（行低通、列高通的水平细节子带）','左下角 HL（行高通、列低通的垂直细节子带）','右下角 HH（对角细节子带）'],0,'水平条纹在每一行内部灰度平缓（通过行低通滤波），而在上下相邻行之间灰度剧烈交替（强烈激发列高通滤波），因此能量集中体现在水平细节子带 LH 中。')}
`));


// ==================== 第 8 章：图像压缩与数字水印 ====================
