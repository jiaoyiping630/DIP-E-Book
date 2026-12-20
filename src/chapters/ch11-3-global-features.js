/* 第 11-3 章：图像全局特征 */
'use strict';

cp('11-3','0','ch11-3-intro','图像全局特征导读','为什么局部特征不能直接硬拼 · 灰度共生矩阵 GLCM · Gabor 多方向滤波 · HOG 方向梯度直方图 · 深度特征',reading(H`
<p data-block-id="b-ch11-3-intro-lead">学完第 11-2 章的 SIFT 和 BRIEF 后，很多同学会冒出一个非常自然的念头：<strong>既然每张图都能提炼出一批 128 维的局部关键点向量，那在做“以图搜图（相似商品检索）”“织物木材表面分类”或“整窗目标识别”时，能不能直接把一张图里所有关键点的向量首尾拼成一条长向量，当作整幅图的全局特征送进分类器？</strong></p>
<p data-block-id="b-ch11-3-intro-why">稍微推敲一下就会发现三条拦路虎：① <strong>关键点个数因图而异</strong>——纹理丰富的街景能检出上千个角点，光滑的瓷砖或天空只有寥寥十几个点，拼出来的向量长度根本不一致，无法直接输入常规机器学习模型；② <strong>点与点之间没有固定排列顺序</strong>；③ <strong>角点之外的大片材质区域被完全漏掉</strong>！因此，面向整图分类、图像检索与滑动窗口检测任务，我们需要专门把<strong>整幅图像（或固定尺寸窗口）统一编码为一条固定维度特征向量</strong>的<strong>图像全局特征（Global Features）</strong>。</p>

<figure data-block-id="b-ch11-3-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 168" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第11-3章四大类图像全局特征的技术演进图">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="16" y="18" width="344" height="132" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="188" y="42" font-size="13" font-weight="700" fill="#176d67">11-3.1 材质与频带纹理特征（GLCM + Gabor）</text>
    <text x="188" y="61" font-size="10.6" fill="#3b6158">刻画“表面肌理是粗糙、平滑、周期条纹还是随机杂乱”</text>
    <line x1="34" y1="71" x2="342" y2="71" stroke="#cde0d9"/>
    <text x="188" y="94" font-size="11.1" fill="#223e37"><tspan font-weight="700">灰度共生矩阵 GLCM</tspan>：固定步长 (Δx,Δy) 像素对联合概率</text>
    <text x="188" y="112" font-size="10.5" fill="#35584f">提炼对比度、同质性、能量（ASM）、熵与相关性</text>
    <text x="188" y="135" font-size="11.1" fill="#223e37"><tspan font-weight="700">Gabor 滤波器组</tspan>：高斯窗×正弦波，多尺度多方向响应池化</text>

    <rect x="380" y="18" width="344" height="132" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="552" y="42" font-size="13" font-weight="700" fill="#9c4c27">11-3.2 轮廓结构与深度表征（HOG + Deep）</text>
    <text x="552" y="61" font-size="10.6" fill="#78533f">从手工网格梯度方向统计走向端到端高层语义学习</text>
    <line x1="398" y1="71" x2="706" y2="71" stroke="#e6d5c8"/>
    <text x="552" y="94" font-size="11.1" fill="#473226"><tspan font-weight="700">方向梯度直方图 HOG</tspan>：8×8 Cell 9 柱方向投票 → Block 归一化</text>
    <text x="552" y="112" font-size="10.5" fill="#5e4537">重叠滑窗拼接成固定维长向量，精准刻画刚体轮廓朝向</text>
    <text x="552" y="135" font-size="11.1" fill="#473226"><tspan font-weight="700">深度特征 Deep Features</tspan>：预训练网络 GAP/瓶颈层语义嵌入</text>
  </g>
</svg>
<figcaption>第 11-3 章知识主线：从空间邻接与多频带纹理统计（左），到刚体梯度网格与深度神经网络全局语义嵌入（右）</figcaption>
</figure>

<h2 data-block-id="b-ch11-3-intro-roadmap">两节内容如何衔接全书知识？</h2>
<p data-block-id="b-ch11-3-intro-p2">你会惊喜地发现，本章的四种全局特征恰恰是前面多个章节思想的集大成者：<a href="#glcm-gabor">11-3.1 节</a>中，<strong>灰度共生矩阵（GLCM）</strong>弥补了第 3-1 章一阶直方图丢失像素空间位置关系的短板，改去统计<strong>成对相邻像素</strong>的二维联合分布；而 <strong>Gabor 滤波</strong>则是第 3-2 章高斯空间窗与第 4-2 章正弦频率波的联姻（即二维局部窗口傅里叶探针），专挑特定粗细与特定走向的纹理。<a href="#hog-deep-features">11-3.2 节</a>中，<strong>HOG</strong> 把第 11-2 章 SIFT 的局部梯度方向统计铺满整张规则网格，精准锁定行人或车辆的轮廓骨架；最后登场的<strong>深度特征（Deep Features）</strong>则揭示现代卷积网络与视觉 Transformer 如何自动学习从底层类 Gabor 边缘直到高层语义的紧凑全局向量。</p>

<h2 data-block-id="b-ch11-3-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch11-3-goal-1">理解灰度共生矩阵（GLCM）的定义与灰度区间量化必要性，能够独立手算小尺寸矩阵的 GLCM，并准确判读对比度、同质性、能量（ASM）、熵与相关性的物理意义。</li>
  <li data-block-id="b-ch11-3-goal-2">理解二维 Gabor 滤波核“高斯包络 × 正弦调制”的空间-频率双重局部化本质，掌握由多尺度多方向 Gabor 滤波器组池化构建全局特征向量的方法。</li>
  <li data-block-id="b-ch11-3-goal-3">掌握 HOG 特征的四步计算流程（无符号 $0^\circ\sim 180^\circ$ 梯度、Cell 9 柱投票、Block 局部对比度归一化与滑窗拼接），能够根据窗口与网格参数准确计算 HOG 特征总维数。</li>
  <li data-block-id="b-ch11-3-goal-4">明确预训练深度网络中提取全局特征的常用位置（GAP / Flatten / 编码器输出）、典型下游用法及降维（PCA / t-SNE / UMAP）与激活可视化思路。</li>
</ul>

<h2 data-block-id="b-ch11-3-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch11-3-qp-list">
  <li><strong>灰度共生矩阵（GLCM）手算与读图</strong>：统计从灰度 $i$ 出发经位移 $(\Delta x, \Delta y)$ 到达灰度 $j$ 的频数（$M\times N$ 图像水平向右一步的总配对数恒为 $M(N-1)$，工程中常先量化至 $8$ 或 $16$ 个灰度区间）；元素越集中于<strong>主对角线 $i=j$</strong> 则<strong>同质性高、对比度低</strong>，越集中于<strong>少数格点</strong>则<strong>能量（ASM）高、熵低</strong>。<a class="qp-ref" href="#glcm-gabor">11-3.1 节</a></li>
  <li><strong>Gabor 纹理特征构造</strong>：空间域上由<strong>二维高斯核与定向正弦平面波相乘</strong>得到（频域对应带高斯窗的局部带通滤波），调节波长 $\lambda$ 与角度 $\theta$ 即可生成多尺度多方向滤波器组，对各通道响应图做全局均值/标准差池化即得固定维度的全局纹理向量。<a class="qp-ref" href="#glcm-gabor">11-3.1 节</a></li>
  <li><strong>HOG 刚体轮廓描述与维数计算</strong>：采用 <strong>$0^\circ\sim 180^\circ$ 无符号梯度方向</strong>（忽略黑白前景背景反转）划分为 $9$ 柱（每柱 $20^\circ$）；在 Cell 内按梯度幅值加权投票，在重叠滑动的 Block 内做 $L_2$ 归一化抵消局部阴影，再将全部 Block 向量首尾拼接（如 $64\times 128$ 窗口、$8\times 8$ Cell、$2\times 2$ Block、步长 $8$ 像素共 $7\times 15\times 36 = 3780$ 维）。<a class="qp-ref" href="#hog-deep-features">11-3.2 节</a></li>
  <li><strong>深度全局特征（Deep Features）</strong>：通常截取预训练网络末端分类头之前的<strong>全局平均池化层（GAP）</strong>、展平层或编码器瓶颈张量；可直接接轻量分类器/余弦检索、与手工特征融合或微调，并借 PCA/t-SNE/UMAP 降维散点图和神经元激活热力图检验表征质量。<a class="qp-ref" href="#hog-deep-features">11-3.2 节</a></li>
</ul>
`));

cp('11-3','1','glcm-gabor','纹理统计与多方向滤波：灰度共生矩阵与 Gabor','像素对空间共现统计 GLCM · 五大 Haralick 纹理指标 · 二维 Gabor 滤波器组与全局池化',reading(H`
<p data-block-id="b-ch11-3-glcm-hook">回忆 <a href="#histogram">3-1.2 节</a>学过的灰度直方图：如果把一张黑白相间的国际象棋盘所有黑格集中挪到左半边、所有白格集中挪到右半边，它的灰度直方图（一半黑、一半白）<strong>分毫不差</strong>，但人眼一眼就能看出细密棋盘纹与大色块的巨大差别！原因在于普通直方图只统计单个像素一阶概率，彻底丢掉了<strong>“谁挨着谁”的空间邻接信息</strong>。怎样把相邻像素的灰度搭配规律定量刻画出来？Haralick 在 1973 年给出了最经典的答案——<strong>灰度共生矩阵（Gray-Level Co-occurrence Matrix, GLCM）</strong>。</p>

<h2 data-block-id="b-ch11-3-glcm-h2">1. 灰度共生矩阵（GLCM）：统计“迈出一步碰到谁”</h2>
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

<h2 data-block-id="b-ch11-3-gabor-h2">2. Gabor 滤波特征：能同时挑“粗细”和“朝向”的局部正弦探针</h2>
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

cp('11-3','2','hog-deep-features','结构朝向与学习表征：HOG 与深度特征','无符号梯度与 Cell 方向投票 · Block 局部归一化与维数计算 · 预训练深度特征提取与可视化',reading(H`
<p data-block-id="b-ch11-3-hog-hook">11-3.1 节的 GLCM 与 Gabor 擅长分辨“这是砖墙、草地还是木纹”；但如果任务换成在街景窗口里判断“这里有没有一名直立行走的行人或一辆汽车”，行人今天穿白衬衫还是黑风衣、衣服上是纯色还是格子纹都无关紧要，真正稳定不变的是<strong>“头肩、躯干与双腿在各个局部网格里勾勒出的边缘走向”</strong>！Dalal 与 Triggs 在 CVPR 2005 提出的<strong>方向梯度直方图（Histogram of Oriented Gradients, HOG）</strong>正是抓住了“局部边缘方向分布 + 空间网格排布”这一本质，成为传统目标检测最成功的结构型全局特征，也直接启发我们理解后来深度卷积网络究竟在学什么。</p>
${cf('b-ch11-3-hog-deep-fig','ch11-3-hog-and-deep','上排：实拍人物窗口的 HOG 网格划分、全窗口梯度朝向玫瑰图与单个 Cell 的 9 柱无符号方向直方图；下排：预训练深度网络从浅层边缘到深层全局平均池化（GAP）特征向量的提取路径与降维聚类可视化')}

<h2 data-block-id="b-ch11-3-hog-h2">1. 方向梯度直方图（HOG）：用稠密网格锁定刚体轮廓</h2>
<p data-block-id="b-ch11-3-hog-lead">对比 <a href="#sift-features">11-2.3 节</a>的 SIFT，HOG 同样统计局部梯度方向直方图，但定位完全不同：SIFT 只围绕少数稀疏关键点旋转对齐提取局部片，而 <strong>HOG 不做旋转对齐、直接铺满整个检测窗口的规则网格</strong>（因为直立行人与横躺物体的绝对朝向本身就是关键判据！）。标准 HOG 分四步一气呵成：</p>
<ol data-block-id="b-ch11-3-hog-steps">
  <li><strong>计算梯度幅值与无符号方向角（$0^\circ \sim 180^\circ$）</strong>：（可选对原图做平方根 Gamma 压缩后）用最简洁的一维中心差分核 $[-1, 0, 1]$ 与 $[-1, 0, 1]^T$ 算出每个像素的水平梯度 $G_x$ 和垂直梯度 $G_y$（实验证明不加额外平滑比大核梯度更能保留锐利轮廓），求梯度幅值 $M = \sqrt{G_x^2 + G_y^2}$ 与方向角。注意一个精妙设计——HOG 默认采用<strong>无符号梯度方向 $\theta \in [0^\circ, 180^\circ)$</strong>（把相差 $180^\circ$ 的相反方向视为同一个方向）：因为深色背景前的浅色大衣（梯度向外）与浅色墙面前的深色大衣（梯度向内）勾勒的是完全相同的人体竖直轮廓！</li>
  <li><strong>划分单元格（Cell）进行 9 柱加权投票</strong>：把检测窗口切成互不重叠的 $8 \times 8$ 像素小方格（<strong>Cell</strong>，上图 a 青色小格），将 $0^\circ \sim 180^\circ$ 均分为 <strong>$9$ 个方向柱（每柱宽 $20^\circ$）</strong>。Cell 内的 64 个像素不再平起平坐，而是<strong>拿各自的梯度幅值 $M$ 当选票权重</strong>（平坦噪点票重近乎 $0$，强轮廓边缘一票顶百票！），按角度距离向相邻两个方向柱做线性分摊投票，浓缩成一条 9 维方向直方图（上图 c）。</li>
  <li><strong>组成重叠块（Block）做局部对比度归一化</strong>：假如行人左半身处在阳光下、右半身处在树影里，左右两侧的梯度幅值会相差好几倍。为此将相邻 $2 \times 2$ 个 Cell（即 $16\times 16$ 像素，上图 a 橙框）合并为一个<strong>块（Block）</strong>，把 4 个 Cell 的直方图拼成 $4 \times 9 = 36$ 维向量 $\mathbf{v}$，并在块内做 $L_2$ 归一化 $\hat{\mathbf{v}} = \mathbf{v} / \sqrt{\|\mathbf{v}\|_2^2 + \epsilon^2}$——阴影区和强光区的相对方向比例立刻拉回同一起跑线！</li>
  <li><strong>重叠滑窗拼接成整图全局向量</strong>：让 $2 \times 2$ 的 Block 以 <strong>$1$ 个 Cell（$8$ 像素）为步长</strong>在窗口上横向、纵向滑动（使绝大多数内部 Cell 在四个不同相邻 Block 里各参与一次归一化，过渡更稳健），将所有位置上的 36 维归一化块向量首尾拼接！<br>
  <strong>经典维数核算（以 Dalal-Triggs 标准 $64 \times 128$ 行人窗口为例）</strong>：横向有 $64 / 8 = 8$ 个 Cell，纵向有 $128 / 8 = 16$ 个 Cell；$2\times 2$ 的 Block 以 1 个 Cell 为步长滑动，横向可停靠 $8 - 2 + 1 = 7$ 个位置，纵向可停靠 $16 - 2 + 1 = 15$ 个位置，共计 $7 \times 15 = 105$ 个重叠 Block，最终输出一条固定为 <strong>$105 \times (2\times 2\times 9) = \mathbf{3780}$ 维</strong>的全局特征向量！</li>
</ol>
<p data-block-id="b-ch11-3-hog-lab-lead">在下方交互实验中点击建筑或猫咪图像的任意 $8 \times 8$ Cell，实时查看该小格内部的像素梯度场、9 柱无符号方向投票直方图以及 $2\times 2$ Block 的归一化能量：</p>
`)+lab('hog-cell-lab','HOG 单元格梯度投票与朝向玫瑰图实验','点击左图任意 8×8 Cell 小格，在右侧查看该格内 64 个像素的梯度方向短线及加权投票生成的 9 柱（0°~180°）方向直方图；切换叠加模式可单独观察纯 HOG 边缘骨架。')+reading(H`
<h2 data-block-id="b-ch11-3-deep-h2">2. 深度特征（Deep Features）：从手工设计特征到端到端表示学习</h2>
<p data-block-id="b-ch11-3-deep-p1">回顾从 GLCM、Gabor 到 HOG 的发展历程，它们统称为<strong>手工设计特征（Handcrafted Features）</strong>——由人类专家凭物理直觉预先规定死“先算什么滤波、再按什么网格做怎样的直方图统计”。这种范式透明优雅，但面对品种繁多的猫咪、病变形态微妙的医学影像或复杂多变的自然光照，手工公式很难兼顾高层语义。2012 年深度卷积神经网络（CNN）与随后的视觉 Transformer（ViT）彻底改变了游戏规则：不再由人手写特征公式，而是让多层网络在百万乃至上亿张图像上通过任务驱动（如分类或图文对比学习 CLIP）<strong>端到端自动习得最有效的层次化特征表示</strong>。</p>
<p data-block-id="b-ch11-3-deep-bridge">有趣的是，当我们把训练好的深度网络拆开观察时，发现它与传统数字图像处理并非割裂，而是一脉相承的升华：<strong>第一层卷积核自动学出来的权重图案，恰恰就是一组不同倾角、不同频率的类 Gabor 边缘与颜色斑块滤波器！</strong>随着层数加深，浅层的边缘与纹理响应在后续层被逐步组合为局部部件（如眼睛、车轮、窗格），最终在网络末端汇聚成对姿态、背景变化高度鲁棒的高层语义概念。</p>
<ul data-block-id="b-ch11-3-deep-list">
  <li><strong>从预训练网络的哪个位置取出“深度全局特征”？</strong>如前图 (d) 所示，拿来一个在大规模数据集（如 ImageNet）上预训练好的视觉主干网络（如 ResNet、VGG、ConvNeXt、ViT 或自编码器 AutoEncoder），<strong>砍掉最末端专门针对旧数据集类别的分类输出层（Softmax 全连接头），直接截取倒数第二层的全局平均池化层（Global Average Pooling, GAP）、展平层（Flatten）或编码器瓶颈层输出的一维紧凑实数向量</strong>（例如 ResNet-18 输出 $512$ 维、ResNet-50 输出 $2048$ 维），这就是整幅图像的深度全局特征（常称图像嵌入向量 Image Embedding）！</li>
  <li><strong>工程中如何使用深度全局特征？</strong>① <strong>冻结提取 + 轻量机器学习模型</strong>（在工业表面缺陷或医学罕见病等仅几百张样本的小数据场景中，无需昂贵显卡重新训练大模型，直接用冻结的预训练网络把每张图变成 512 维向量，后接线性 SVM、逻辑回归或直接算余弦相似度做以图搜图，往往就能取得极高起点）；② <strong>预训练 + 下游微调（Fine-tuning）</strong>；③ <strong>手工特征与深度特征融合</strong>（例如在晶圆缺陷或病理切片分析中，将深度语义特征与第 11-1 章的精确几何面积/圆度、11-3.1 章的 GLCM/Gabor 高频纹理特征拼接融合，兼顾宏观语义与精密物理可解释性）。</li>
  <li><strong>如何直观检验高维深度特征学得好不好？</strong>面对几百上千维的抽象数字，常用两把可视化手术刀：① <strong>高维降维投影</strong>——用主成分分析（PCA）、流形学习（Isomap / LLE）或最常用的 <strong>t-SNE / UMAP</strong> 将一批图像的 $512$ 维特征投影到二维平面画散点图（前图 e）：若不同语义类别自然聚成界限分明的簇，说明特征极具判别力；② <strong>神经元激活与类激活热力图（如 Grad-CAM）</strong>——反投回原图空间查看网络究竟聚焦在目标主体还是背景伪相关上。</li>
</ul>

${codeExample('b-ch11-3-hog-deep-code', {
  kind: 'library',
  title: '提取 HOG 全局梯度特征与预训练 ResNet 全局平均池化（GAP）深度特征',
  matlab: {
    filename: 'hog_and_deep_features.m',
    env: 'HOG 需要 Computer Vision Toolbox；深度特征示例需要 Deep Learning Toolbox 及预训练模型支持包。',
    key: H`% 1. 标准 HOG 全局特征（64×128 窗口，8×8 Cell，2×2 Block，重叠步长 1 Cell → 3780 维）
I_win = imresize(I, [128, 64]);
[hogVec, hogVis] = extractHOGFeatures(I_win, 'CellSize', [8 8], 'BlockSize', [2 2], 'NumBins', 9);

% 2. 从预训练深度网络（如 ResNet-18）的全局平均池化层 'pool5' 提取 512 维深度特征
net = resnet18;
I_rgb = imresize(repmat(I, [1 1 3]), net.Layers(1).InputSize(1:2));
deepVec = squeeze(activations(net, I_rgb, 'pool5'))';   % 1 × 512 全局语义特征向量`,
    full: H`clear; clc; close all;
I = imread('cameraman.tif');

% 1. 提取 HOG 特征并可视化方向玫瑰图
I_win = imresize(I, [128, 64]);
[hogVec, hogVis] = extractHOGFeatures(I_win, 'CellSize', [8 8], ...
                                      'BlockSize', [2 2], 'BlockOverlap', [1 1], 'NumBins', 9);
fprintf('64×128 窗口 HOG 全局特征维度: 1 × %d\\n', numel(hogVec));

figure('Position', [100, 100, 620, 380]);
subplot(1, 2, 1); imshow(I_win); title('64×128 归一化窗口');
subplot(1, 2, 2); imshow(I_win); hold on; plot(hogVis); title('HOG 梯度朝向玫瑰图');`
  },
  python: {
    filename: 'hog_and_deep_features.py',
    env: 'HOG 依赖 scikit-image；深度特征可选安装 PyTorch：pip install numpy scikit-image matplotlib torch torchvision',
    key: H`from skimage.feature import hog
hog_vec, hog_img = hog(I_win, orientations=9, pixels_per_cell=(8, 8),
                       cells_per_block=(2, 2), visualize=True, feature_vector=True)
# PyTorch 预训练 ResNet-18：去掉末端 fc 分类头，直接输出 GAP 后的 512 维深度特征
# backbone = torch.nn.Sequential(*list(models.resnet18(weights='DEFAULT').children())[:-1])`,
    full: H`import numpy as np
from skimage import data, transform
from skimage.feature import hog
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

# 1. 标准 64×128 (宽 64, 高 128) 窗口 HOG 特征提取与 3780 维核验
I = data.camera()
I_win = transform.resize(I, (128, 64), anti_aliasing=True)
hog_vec, hog_img = hog(I_win, orientations=9, pixels_per_cell=(8, 8),
                       cells_per_block=(2, 2), block_norm='L2-Hys',
                       visualize=True, feature_vector=True)
print('HOG 特征向量形状:', hog_vec.shape)   # (3780,)

# 2. 若已安装 torchvision，演示截取预训练 ResNet-18 的 GAP 层提取 512 维深度全局特征
try:
    import torch
    from torchvision import models, transforms
    weights = models.ResNet18_Weights.DEFAULT
    net = models.resnet18(weights=weights).eval()
    backbone = torch.nn.Sequential(*list(net.children())[:-1])  # 保留至 AdaptiveAvgPool2d (GAP)
    rgb_pil = transforms.ToPILImage()(np.stack([I]*3, axis=-1))
    inp = weights.transforms()(rgb_pil).unsqueeze(0)
    with torch.no_grad():
        deep_vec = backbone(inp).flatten().numpy()
    print('ResNet-18 GAP 深度全局特征形状:', deep_vec.shape)     # (512,)
except Exception as e:
    print('(提示：未安装或未联网加载 torchvision 权重，跳过深度特征提取演示)', e)

fig, axes = plt.subplots(1, 2, figsize=(6.5, 4.2))
axes[0].imshow(I_win, cmap='gray'); axes[0].set_title('128×64 输入窗口'); axes[0].axis('off')
axes[1].imshow(hog_img, cmap='inferno'); axes[1].set_title(f'HOG 玫瑰图 ({len(hog_vec)} 维)'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-3-2-review')}
${quiz('hog-dim-quiz',H`对一幅 $64 \times 64$ 像素的交通标志检测窗口提取 HOG 特征，设定单元格（Cell）尺寸为 $8 \times 8$ 像素，每个 Cell 统计 $9$ 柱无符号梯度方向直方图；块（Block）由 $2 \times 2$ 个 Cell 组成，并以 $1$ 个 Cell（$8$ 像素）为步长在窗口内横向、纵向滑动拼接。最终得到的 HOG 全局特征向量共有多少维？`,['1764 维','2304 维','576 维'],0,H`分三步心算：① 窗口包含 $(64/8) \times (64/8) = 8 \times 8$ 个 Cell；② $2\times 2$ 的 Block 以 $1$ 个 Cell 为步长滑动，横向与纵向各有 $8 - 2 + 1 = 7$ 个有效停靠位置，共 $7 \times 7 = 49$ 个重叠 Block；③ 每个 Block 含 $2 \times 2 \times 9 = 36$ 维，因此总维数为 $49 \times 36 = \mathbf{1764}$ 维。`)}
`));
