/* 第 5 章：图像复原与重建 */
'use strict';

cp('5','0','ch5-intro','图像复原导读','基于退化机理的逆向恢复 · 空域去噪、频域陷波与反卷积',reading(H`
<p data-block-id="b-ch5-intro-lead">学完第 3 章和第 4 章的平滑、锐化与高低通滤波，很多初学者会好奇：<strong>“既然前面已经讲过去噪和变清晰，第 5 章的‘图像复原’跟前面的‘图像增强’到底有什么不同？”</strong></p>
<p data-block-id="b-ch5-intro-diff">一句话就能分清两者的立场：<strong>图像增强</strong>好比“主观修图”，手里没有标准答案，只要调出来的明暗反差让人眼看着舒服就算成功；而<strong>图像复原（Image Restoration）</strong>好比“顺藤摸瓜还原现场”——它假设眼前这幅糟糕的观测图 $g(x,y)$ 是由某幅客观存在的清晰原图 $f(x,y)$ 经过物理退化（如快门手抖拖影、镜头失焦、大气湍流模糊）并混入传感器噪声 $\eta(x,y)$ 造成的。我们的任务是先对退化过程建立数学模型，再按客观误差最小准则设计逆向滤波器，尽可能真实地把原图估计 $\hat{f}(x,y)$ 恢复出来：</p>
${formula('b-ch5-intro-eq',H`g(x,y)=(h*f)(x,y)+\eta(x,y)\quad\Longleftrightarrow\quad G(u,v)=H(u,v)F(u,v)+N(u,v)`,'h(x,y) 为空间点扩散函数（PSF），H(u,v) 为其傅里叶变换（退化传递函数），η 与 N 分别为空间域和频率域的加性噪声。')}

<h2 data-block-id="b-ch5-intro-route">按“退化里含有哪些成分”串起全章五节</h2>
<p data-block-id="b-ch5-intro-r1">盯住上面这行核心方程里的两项干扰——<strong>加性噪声 $N$</strong> 与<strong>退化核 $H$</strong>，全章五节的排布逻辑就一目了然：</p>
<p data-block-id="b-ch5-intro-r2"><strong>第一步：认识噪声分布与退化模型（<a href="#degradation">5.1 节</a>）</strong>。先认识常见的加性随机噪声分布，学习如何截取图像中的平坦背景块，从局部直方图的形状识别高斯噪声、均匀噪声、瑞利噪声或椒盐脉冲噪声并估出均值与方差；再建立包含模糊核与加性噪声的线性位置不变退化系统模型，理解点扩散函数（PSF）的物理意义。</p>
<p data-block-id="b-ch5-intro-r3"><strong>第二步：只有噪声、没有模糊核时的针对性去噪（<a href="#noise-filters">5.2</a>–<a href="#periodic-noise">5.3 节</a>）</strong>。此时 $g = f + \eta$，按噪声的空间规律兵分两路：对于随机散落的像素级噪声（5.2 节），在空间域系统比较算术/几何/谐波/反谐波均值、排序统计滤波以及能够“看菜下饭”保住边缘细节的<strong>局部方差自适应滤波与自适应中值滤波</strong>——很多知识你在第三章的空间滤波中已经很熟悉；对于铺满全图的规则周期条纹干扰（5.3 节），则切换到频率域，用成对中心对称的<strong>陷波滤波器（Notch Filter）</strong>精准剔除干扰尖峰——这是我们学过的第四章频率域的基本概念——频率域里的一个点对应于空间域的一种条纹模式。</p>
<p data-block-id="b-ch5-intro-r4"><strong>第三步：既被模糊又含噪声时的反卷积与定量评价（<a href="#restoration">5.4</a>–<a href="#restoration-evaluation">5.5 节</a>）</strong>。这是本章的重头戏：5.4 节首先揭示为什么最朴素的“直接除以 $H(u,v)$（直接逆滤波）”会在 $|H|$ 接近零的高频处把微弱噪声放大成满屏雪花，进而推导出兼顾去模糊与抑噪的<strong>维纳滤波（最小均方误差复原）</strong>与<strong>约束最小二乘方滤波</strong>；最后在 5.5 节介绍有参考真值时的客观评价指标（<strong>MSE 与 PSNR</strong>）及现代复原方法的发展思路。</p>

<div class="image-pair">${cf('b-ch5-intro-fig1','C5-023-01','仅受加性随机噪声污染的观测图像（对应 5.2 节空间域统计与自适应去噪）')}${cf('b-ch5-intro-fig2','C5-038-00','受周期性扫描条纹污染的月球影像（对应 5.3 节频率域共轭对称陷波复原）')}</div>

<h2 data-block-id="b-ch5-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch5-goal-1">掌握线性退化模型 $G = HF + N$，能根据噪声类型（高斯、单极盐/椒噪声、双极椒盐、混合噪声）准确选配空间域滤波器。</li>
  <li data-block-id="b-ch5-goal-2">理解自适应局部降噪滤波器在平坦区与强边缘处的权重切换机理。</li>
  <li data-block-id="b-ch5-goal-3">能从频域方程 $\hat{F} = F + N/H$ 阐明直接逆滤波病态崩溃的原因，掌握维纳滤波与约束最小二乘方滤波的公式结构及大参数 $K, \gamma$ 的画面效应差异。</li>
  <li data-block-id="b-ch5-goal-4">了解均方误差（MSE）与峰值信噪比（PSNR）等客观评价指标的基本含义及适用边界。</li>
</ul>

<h2 data-block-id="b-ch5-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch5-qp-list">
  <li><strong>噪声直方图判别与退化建模</strong>：由平坦背景区直方图可识别噪声分布——钟形对称（高斯）、等高平顶（均匀）、单侧衰减（指数）、两端尖峰（椒盐）；线性退化模型为空域 $g=h*f+\eta \Longleftrightarrow$ 频域 $G=HF+N$，实验法估 PSF 通过在相同条件下拍摄孤立小亮点并归一化求 FFT 获得 $H(u,v)$。<a class="qp-ref" href="#degradation">5.1 节</a></li>
  <li><strong>均值滤波器与反谐波阶数 $Q$ 的符号规律</strong>：窗口内只要混入 $0$ 值椒噪点，<strong>几何均值与谐波均值都会立刻崩溃归零</strong>；反谐波均值 $\hat{f}=\sum g^{Q+1}/\sum g^Q$ 在 $Q=0$ 退化为算术均值、$Q=-1$ 退化为谐波均值，其中 <strong>$Q\gt 0$ 专除暗椒噪声、$Q\lt 0$ 专除亮盐噪声</strong>，符号用反会放大噪点。<a class="qp-ref" href="#noise-filters">5.2 节</a></li>
  <li><strong>排序滤波与混合噪声手算</strong>：最大值除椒噪声、最小值除盐噪声、中值除中低密度双极椒盐；<strong>修正阿尔法均值（Alpha-Trimmed Mean）</strong>先排序对称掐掉首尾各 $d/2$ 个极值再对中间 $m-d$ 个样本求平均，专治“高斯 + 椒盐”混合噪声。<a class="qp-ref" href="#noise-filters">5.2 节</a></li>
  <li><strong>自适应局部降噪三情形</strong>：$\hat{f}=g-\min(1,\sigma_\eta^2/\sigma_L^2)(g-m_L)$——无噪声（$\sigma_\eta^2=0$）或强边缘/纹理区（$\sigma_L^2 \gg \sigma_\eta^2$）权重趋近 $0$、原样保留 $g$ 以保边；平坦背景区（$\sigma_L^2\approx\sigma_\eta^2$）权重趋近 $1$、输出局部均值 $m_L$ 全力降噪。<a class="qp-ref" href="#noise-filters">5.2 节</a></li>
  <li><strong>周期噪声与陷波滤波</strong>：扫描条纹或摩尔纹在中心化频谱上表现为<strong>成对共轭对称尖峰</strong>（连线垂直于条纹走向），最优武器是<strong>频域陷波阻带滤波</strong>，而非会无差别损失高频细节的普通低通滤波。<a class="qp-ref" href="#periodic-noise">5.3 节</a></li>
  <li><strong>逆滤波、维纳滤波与 CLSF</strong>：直接全逆滤波 $\hat{F}=F+N/H$ 在高频 $|H|\to 0$ 处会急剧放大噪声，常需限制在低频半径内做受限逆滤波；维纳滤波 $\hat{F}=\frac{H^*}{|H|^2+K}G$ 在 $K$ 过大时连直流增益 $1/(1+K)$ 也一并衰减，使<strong>画面整体变暗</strong>；约束最小二乘方（CLSF）$\hat{F}=\frac{H^*}{|H|^2+\gamma|P|^2}G$ 因拉普拉斯核满足 $P(0,0)=0$ 保持直流增益为 $1$，$\gamma$ 过大时<strong>画面不显著变暗但趋于平滑模糊</strong>。<a class="qp-ref" href="#restoration">5.4 节</a></li>
</ul>
`));

cp('5','1','degradation','加性噪声与图像退化模型','加性噪声统计估计 · 退化与复原系统模型 · 点扩散函数（PSF）',reading(H`
<p data-block-id="b-78cc59ad0e924a71">拍自家活蹦乱跳的宠物，心里期待的是毛发根根分明的清晰照片，按下快门得到的却常常是满屏暗光噪点外加一团模糊残影。图像在形成、记录、处理和传输过程中，由于传感器电子热扰动、光学镜头失焦、快门期间相对运动以及大气湍流等不完善因素导致质量下降，这种现象叫做<strong>图像退化（Image Degradation）</strong>。</p>
<p data-block-id="b-restoration-vs-enhancement">第三章和第四章学的“图像增强”主要围绕人眼主观观感来调明暗、拉反差；而本章的<strong>图像复原（Image Restoration）</strong>则走一条更讲究物理依据的路线：先搞清楚“清晰原图 $f(x,y)$ 究竟经历了怎样的噪声污染与模糊退化才变成眼前这幅观测 $g(x,y)$ 的”，再据此设计滤波器去抑制噪声、逆转退化，尽可能客观地恢复出原图估计 $\hat{f}(x,y)$。</p>

<h2 data-block-id="b-9b1a80c15679441f">1. 加性噪声家族与局部平坦区噪声估计</h2>
<p data-block-id="b-2c8b4390a2bc48b7">我们先从最普遍的第一类退化因素——<strong>加性随机噪声 $\eta(x,y)$</strong> 看起（在没有光学模糊时，观测图像即为 $g(x,y)=f(x,y)+\eta(x,y)$）。噪声主要源于弱光下的光子散粒波动、传感器暗电流、电路读出热扰动以及传输开关故障。为了定量分析噪声，我们将噪声幅值（或受加性噪声污染后的平坦区像素灰度）视作随机变量 $z$，用<strong>概率密度函数（PDF）$p(z)$</strong> 来刻画它的统计分布。图像处理中最常遇到的六类标准噪声分布公式如下：</p>
<ul data-block-id="b-ch5-noise-pdf-list">
  <li><strong>高斯噪声（Gaussian，正态分布）</strong>：源于电子电路热扰动与低照度传感器读出噪声，概率密度呈关于均值 $\bar{z}$ 对称的钟形曲线（约 $70\%$ 的取值落在 $[\bar{z}-\sigma,\ \bar{z}+\sigma]$ 内）：
  ${formula('b-ch5-pdf-gauss',H`p(z)=\frac{1}{\sqrt{2\pi}\,\sigma}\exp\!\left[-\frac{(z-\bar{z})^2}{2\sigma^2}\right]`,'z̄ 为均值，σ 为标准差，σ² 为方差。')}</li>
  <li><strong>瑞利噪声（Rayleigh）</strong>：常见于距离成像与雷达幅值图像，在起点 $a$ 右侧呈不对称右偏单峰：
  ${formula('b-ch5-pdf-rayleigh',H`p(z)=\begin{cases}\dfrac{2}{b}(z-a)\exp\!\left[-\dfrac{(z-a)^2}{b}\right], & z \ge a \\[4pt] 0, & z \lt a\end{cases}`,'均值 z̄ = a + √(πb/4)，方差 σ² = b(4 − π)/4。')}</li>
  <li><strong>厄兰（伽马）噪声（Erlang / Gamma）与指数噪声（Exponential）</strong>：常用于激光散斑成像统计建模（其中 $a \gt 0$，$b$ 为正整数；当 $b=1$ 时厄兰分布直接简化为单侧衰减的<strong>指数噪声</strong> $p(z)=ae^{-az},\ z\ge 0$）：
  ${formula('b-ch5-pdf-erlang',H`p(z)=\begin{cases}\dfrac{a^b z^{b-1}}{(b-1)!}e^{-az}, & z \ge 0 \\[4pt] 0, & z \lt 0\end{cases}`,'厄兰噪声均值 z̄ = b/a，方差 σ² = b/a²；取 b = 1 即得指数噪声（均值 1/a，方差 1/a²）。')}</li>
  <li><strong>均匀噪声（Uniform）</strong>：在区间 $[a, b]$ 内等概率取值，常作为随机数仿真与量化舍入误差的基准模型：
  ${formula('b-ch5-pdf-uniform',H`p(z)=\begin{cases}\dfrac{1}{b-a}, & a \le z \le b \\[4pt] 0, & \text{其他}\end{cases}`,'均值 z̄ = (a + b)/2，方差 σ² = (b − a)²/12。')}</li>
  <li><strong>脉冲（椒盐）噪声（Impulse / Salt-and-Pepper）</strong>：源于快门瞬态切换或模数转换位错误，表现为两个极端灰度处的离散脉冲概率 $P(z)$：
  ${formula('b-ch5-pdf-sp',H`P(z)=\begin{cases}P_s, & z = s\text{（高灰度亮盐点，如 }255\text{）} \\ P_p, & z = p\text{（低灰度暗椒点，如 }0\text{）} \\ 1-(P_s+P_p), & \text{像素未受脉冲污染}\end{cases}`,'若 P_s = 0 或 P_p = 0 称为单极脉冲噪声；若两者均非零且近似相等，散落在画面上形同黑白椒盐颗粒。')}</li>
</ul>
${cf('b-ch5-noise-pdfs-fig','ch5-noise-pdfs','六类常见噪声的概率密度函数 p(z)（及离散脉冲概率）理论曲线对照')}
<p data-block-id="b-ch5-pdf-space-indep"><strong>阅读上述六个公式时请特别注意一点：所有公式的自变量都只有灰度/幅值 $z$，完全不包含空间坐标 $(x,y)$——也就是说，这些分布函数描述的仅仅是噪声数值大小的统计分布，与噪声出现在图像中的哪个空间位置没有任何关系！</strong></p>
${disclosure('扩展阅读：概念思辨——“高斯噪声”一定就是“白噪声”吗？',H`
<p data-block-id="b-ch5-white-vs-gauss">不一定！这两个词描述的是完全不同的维度：上面列出的“<strong>高斯、瑞利、厄兰、均匀、椒盐</strong>”描述的是单个像素上噪声<strong>数值大小</strong>服从什么概率分布 $p(z)$；而“<strong>白噪声（White Noise）</strong>”仿照白光包含所有频率的光学概念，指的是不同空间位置上的噪声起伏互不相关、其傅里叶功率谱在各频率上近似平坦。因此，空间互不相关的均匀噪声或椒盐噪声同样属于白噪声；反之，如果把一张高斯白噪声图像先拿高斯低通滤波器平滑一遍，相邻像素之间产生了空间相关性（高频功率被削弱），它每个像素的幅值依然服从高斯分布，但已不再是白噪声（而变成了“有色高斯噪声”）。</p>
`,'b-ch5-white-vs-gauss-disc')}
<div class="image-pair">${cf('b-97adfe7994a24bed','C5-016-01','测试原图叠加高斯、瑞利、厄兰（伽马）噪声及其直方图形状对照')}${cf('b-ec830df67c1f41f0','C5-017-01','测试原图叠加指数、均匀、椒盐脉冲噪声及其直方图形状对照')}</div>
<p data-block-id="b-batch-noise-example">对比上面六幅直方图可以看到：高斯噪声呈对称钟形，瑞利与厄兰呈右偏单峰，均匀噪声呈平顶矩形，而椒盐噪声则在黑白两端竖起两根尖刺。实际拿到一张含噪照片时，由于全图直方图混杂着景物本身的明暗起伏，我们怎么估计里面藏着什么噪声、方差 $\sigma_\eta^2$ 有多大？工程上的标准做法是：<strong>在图像中框选一小块原本灰度均匀平坦的背景区域（如灰墙或净空）</strong>——在平坦区里原图灰度近似常数，像素值的起伏几乎全由噪声贡献（例如真值为 $100$ 的灰块测得 $98, 101, 103$，减去均值即分离出噪声波动 $-2, 1, 3$）！在下方两个实验中亲手体验噪声统计与选区估计：</p>
${lab('noise-lab','平坦背景噪声统计与取样框位置探究','默认展示灰度 100 常量块叠加高斯噪声的直方图与均值/方差；强烈推荐点开底部“探究：取样区域怎样影响噪声估计？”，把黄色取样框分别拖到平坦区、跨边界处和右侧纹理区，对比估计方差与点击“揭示真值”后的真实噪声方差！')}
${lab('noise-residual-lab','对照查看：真实图像直方图 vs. 纯噪声直方图','调节噪声标准差并点击图像任意像素，核对“清晰原值 + 随机噪声 = 含噪观测”，对比下方左侧纯噪声的钟形直方图与右侧含景物结构的观测图直方图。')}

<h2 data-block-id="b-degradation-function-heading">2. 退化系统模型与点扩散函数（PSF）</h2>
<p data-block-id="b-degradation-lpi-intro">除了叠加随机噪声，镜头失焦、相机抖动或大气湍流还会使图像本身变得模糊。把这类空间退化算子 $H$ 与前面认识的加性噪声 $\eta(x,y)$ 结合起来，当退化算子满足<strong>线性、位置不变（Linear, Position-Invariant）</strong>假设时，完整的图像退化与复原过程就可用如下系统框图与空频对偶方程来刻画：</p>
<figure data-block-id="b-degradation-model-diagram" class="reading-figure">
<svg viewBox="0 0 760 176" role="img" aria-label="图像退化与复原系统框图" style="width:100%;max-width:740px;height:auto;display:block;margin:0 auto;background:#fffdf8;border:1px solid #d8dfd8;border-radius:10px;padding:8px 6px">
  <defs>
    <marker id="deg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M1 1L9 5L1 9Z" fill="#3c4a45"/>
    </marker>
  </defs>
  <text x="18" y="106" font-size="14" font-weight="600" fill="#1f2421">原图 f(x, y)</text>
  <line x1="98" y1="101" x2="146" y2="101" stroke="#3c4a45" stroke-width="2" marker-end="url(#deg-arr)"/>
  <rect x="150" y="73" width="136" height="56" rx="8" fill="#eef6f4" stroke="#267b70" stroke-width="2"/>
  <text x="218" y="98" text-anchor="middle" font-size="14" font-weight="700" fill="#1d5e55">退化算子 H</text>
  <text x="218" y="117" text-anchor="middle" font-size="11.5" fill="#496560">模糊卷积核 h(x, y)</text>
  <line x1="286" y1="101" x2="340" y2="101" stroke="#3c4a45" stroke-width="2" marker-end="url(#deg-arr)"/>
  <text x="360" y="26" text-anchor="middle" font-size="13.5" font-weight="600" fill="#a6522b">加性噪声 η(x, y)</text>
  <line x1="360" y1="34" x2="360" y2="77" stroke="#a6522b" stroke-width="2" marker-end="url(#deg-arr)"/>
  <circle cx="360" cy="101" r="18" fill="#fdf3ec" stroke="#bb754c" stroke-width="2"/>
  <text x="360" y="107" text-anchor="middle" font-size="18" font-weight="700" fill="#a6522b">+</text>
  <line x1="378" y1="101" x2="482" y2="101" stroke="#3c4a45" stroke-width="2" marker-end="url(#deg-arr)"/>
  <text x="430" y="90" text-anchor="middle" font-size="13" font-weight="600" fill="#1f2421">退化图 g(x, y)</text>
  <rect x="486" y="73" width="142" height="56" rx="8" fill="#f4f1ea" stroke="#5b6d67" stroke-width="2"/>
  <text x="557" y="98" text-anchor="middle" font-size="14" font-weight="700" fill="#2b3834">复原滤波器</text>
  <text x="557" y="117" text-anchor="middle" font-size="11.5" fill="#52605b">逆转模糊 · 抑制噪声</text>
  <line x1="628" y1="101" x2="668" y2="101" stroke="#3c4a45" stroke-width="2" marker-end="url(#deg-arr)"/>
  <text x="674" y="98" font-size="14" font-weight="600" fill="#1d5e55">复原估计</text>
  <text x="674" y="117" font-size="14" font-weight="700" fill="#1d5e55">f̂(x, y)</text>
  <rect x="136" y="58" width="258" height="92" rx="10" fill="none" stroke="#b8c4be" stroke-dasharray="5 4"/>
  <text x="265" y="166" text-anchor="middle" font-size="12" fill="#5c6b66">退化过程：g = h * f + η  ⟺  G = H·F + N</text>
</svg>
<figcaption>线性位置不变退化与图像复原过程的系统模型框图</figcaption>
</figure>
${formula('b-419df58808a04983',H`g(x,y)=(h*f)(x,y)+\eta(x,y)\quad\Longleftrightarrow\quad G(u,v)=H(u,v)F(u,v)+N(u,v)`)}
<p data-block-id="b-degradation-convolution-view">从空间域看，理想图像 $f$ 先与退化核 $h$ 作卷积（造成失焦或运动拖影模糊），再叠加随机噪声 $\eta$；根据第四章卷积定理，从频率域看，原图频谱 $F$ 与退化传递函数 $H$ 变为逐点相乘关系，再加上噪声频谱 $N$。</p>
<p data-block-id="b-c30882647533407a">为什么镜头失焦或相机手抖可以用卷积 $h * f$ 来描述？想象漆黑夜空里只有一颗理想亮点（单位冲激）：如果相机稳稳对焦，拍出来仍是一个点；如果曝光瞬间手向右下抖了一小段距离，这颗亮点就会在底片上拖出一条细线段。这个“理想单点经过系统后扩散成的形状”就叫做<strong>点扩散函数（Point Spread Function, PSF）</strong>，也就是退化核 $h(x,y)$。由于整幅图像可以看作无数不同亮度的像素点拼成，在线性位置不变条件下，所有点各自拖出的小线段按位置叠加起来，恰好就是原图 $f$ 与运动核 $h$ 的卷积！</p>
<p data-block-id="rev-20261108-degrade-observe">在下面的交互实验中，我们准备了一张清晰原图和一个 $21\times 21$ 的退化核画布：当位移长度为 $0$ 时，核正中心为 $1$、其余全为 $0$，图像丝毫无损；试着拉大位移长度并转动角度，亲眼看看单点线段核是怎样把整张图像沿指定方向拖糊的：</p>
${lab('degradation-lab','模拟相机手抖：运动模糊退化核与卷积效果','先从位移长度 0 拉大到 12，观察中间 21×21 核中亮线段的伸展与右图的拖影；再旋转位移方向（−90° ~ 90°），观察水平边缘与竖直边缘在不同运动方向下谁更模糊。')}
<p data-block-id="b-b742a6291c5847c6">实际工程中获取未知退化函数 $H(u,v)$ 主要有三条途径：一是<strong>图像观察法</strong>，从画面里已知原本锐利的边缘局部反推；二是<strong>实验测量法</strong>，用同款相机在相同配置下专门拍一颗极小亮点，直接测出冲激响应；三是<strong>物理建模法</strong>，例如根据长曝光大气湍流物理规律建立高斯型衰减模型 $H(u,v)=e^{-k(u^2+v^2)^{5/6}}$，或根据匀速直线运动积分导出运动模糊传递函数。</p>
${codeExample('b-batch-motion-core', {
  kind: 'library',
  title: 'MATLAB 生成运动模糊退化图像',
  matlab: {
    filename: 'batch_motion_demo.m',
    key: H`h = fspecial('motion', 15, 30);          % 长度 15 像素、角度 30° 的运动核
g = imfilter(I, h, 'conv', 'symmetric'); % 空间卷积模拟运动退化`,
    full: H`clear; close all;
file = 'input.png';                      % 替换为你的清晰图像路径
I = im2double(imread(file));
if size(I,3) == 3, I = rgb2gray(I); end

h = fspecial('motion', 15, 30);
g = imfilter(I, h, 'conv', 'symmetric');

subplot(1,3,1); imshow(I); title('清晰原图 f');
subplot(1,3,2); imagesc(h); axis image; colorbar; title('运动退化核 h (PSF)');
subplot(1,3,3); imshow(g); title('运动退化图像 g');`
  }
})}
<p data-block-id="b-degradation-two-factors">认清了<strong>噪声 $\eta$</strong> 与<strong>退化核 $h$</strong> 这两大退化推手，接下来三节便按由简到繁的顺序逐一击破：① 没有模糊、只有纯加性随机噪声时，在空间域做统计与自适应滤波去噪（5.2 节）；② 混入规则周期条纹干扰时，到频率域用对称陷波滤波器精准滤除（5.3 节）；③ 模糊核 $h$ 与随机噪声 $\eta$ 同时在场时，联合 $H(u,v)$ 与噪声统计做逆向反卷积复原（5.4 节）。</p>
`));

cp('5','2','noise-filters','均值、排序与自适应去噪','算术/几何/谐波/反谐波均值 · 排序统计滤波 · 自适应局部与中值去噪',reading(H`
<p data-block-id="b-34ae35be74254dbf">当图像没有明显模糊（$h=\delta$），退化完全来自加性随机噪声 $g(x,y)=f(x,y)+\eta(x,y)$ 时，空间域滑动窗口滤波就是最直接有效的复原武器。第三章我们已经见识过算术均值和中值滤波，本节把空间去噪工具箱进一步扩充完整——看看面对高斯噪声、单极盐/椒噪声和高密度双极椒盐噪声时，如何精准出招。</p>

<h2 data-block-id="b-mean-family-heading">1. 均值滤波器四兄弟与反谐波阶数 $Q$ 的“正负号陷阱”</h2>
<p data-block-id="b-6369f8bc65fd4370">设局部窗口 $S_{xy}$ 内共有 $m$ 个像素样本 $g_i$，除了最熟悉的<strong>算术平均</strong>，教材还定义了<strong>几何平均</strong>、<strong>谐波（调和）平均</strong>以及把它们统一起来的<strong>反谐波平均（Contraharmonic Mean）</strong>：</p>
${formula('b-f1c19eb547804363',H`\hat f_{\mathrm{arith}}=\frac1m\sum_{i=1}^{m}g_i,\qquad\hat f_{\mathrm{geom}}=\left(\prod_{i=1}^{m}g_i\right)^{1/m},\qquad\hat f_{\mathrm{harm}}=\frac{m}{\sum_{i=1}^{m}1/g_i}`)}
${formula('b-02be4c970f654593',H`\hat f_{\mathrm{ch}}(x,y)=\frac{\sum_{(s,t)\in S_{xy}} g(s,t)^{Q+1}}{\sum_{(s,t)\in S_{xy}} g(s,t)^Q}`,'Q 称为反谐波滤波器的阶数：代入 Q = 0 退化为算术平均；代入 Q = −1 则退化为谐波平均。')}
<p data-block-id="b-0390dab2903d4ed4">不用死记谁除盐、谁除胡椒，把反谐波公式改写成加权平均 $\frac{\sum g_i^Q \cdot g_i}{\sum g_i^Q}$ 一眼就能看穿：每个像素 $g_i$ 分到的发言权重正比于 $g_i^Q$！</p>
<ul>
<li data-block-id="b-ch-pos-q"><strong>当 $Q > 0$（正阶数）时</strong>：大数值的 $Q$ 次方很大、权重占绝对主导，而接近 $0$ 的黑胡椒噪点（Pepper）权重几乎为 $0$ 被直接忽略——因此<strong>正阶数 $Q > 0$ 专门滤除暗胡椒噪声</strong>！但万一图里混的是亮白盐粒（$255$），正阶数反而会把 $255$ 当宝贝放大，把一颗盐粒扩张成一整个 $3\times 3$ 大白块！</li>
<li data-block-id="b-ch-neg-q"><strong>当 $Q < 0$（负阶数，含 $Q=-1$ 谐波平均）时</strong>：幂次在分母上，数值越小权重反而越大，高灰度白盐粒（Salt）权重极小被顺利压制——因此<strong>负阶数 $Q < 0$ 专门滤除亮盐噪声</strong>！同理，若遇到值为 $0$ 的黑胡椒噪点，分母趋于无穷大（零除），整片窗口瞬间塌缩成纯黑块！（几何平均连乘里只要混进一个 $0$ 也会全军覆没变黑，因此几何与谐波平均都处理不了胡椒噪声，但处理高斯噪声时几何平均比算术平均能保留更多边缘细节。）</li>
</ul>
<p data-block-id="rev-20261108-noise-window-start">在下方局部窗口计算器中点击含噪原图不同位置，拖动阶数 $Q$ 从 $-2$ 到 $+2$，观察这几种均值在同一组 9 个数字上算出的巨大反差：</p>
${lab('restoration-window-lab','3×3 局部窗口内的四类均值滤波验算','点击含噪图像中的亮斑、暗点或平坦背景，拖动阶数 Q 从 −2 到 +2，在同一组 9 个像素样本上对比算术、几何、谐波与反谐波均值的计算结果。')}
${codeExample('b-batch-counter-core', {
  title: '实现反谐波均值滤波（以 Q = 1 滤除胡椒噪声为例）',
  matlab: {
    filename: 'contraharmonic_mean_demo.m',
    key: H`W = ones(3); Q = 1;
num = imfilter(I.^(Q+1), W, 'symmetric');
den = imfilter(I.^Q,     W, 'symmetric');
J = zeros(size(I)); valid = den > 1e-12;
J(valid) = num(valid) ./ den(valid);`,
    full: H`clear; close all;
file = 'input.png';
I = im2double(imread(file));
if size(I,3) == 3, I = rgb2gray(I); end

Q = 1; W = ones(3);                       % Q > 0 用于抑制暗胡椒噪声；若改为负值需避开零值像素
num = imfilter(I.^(Q+1), W, 'symmetric');
den = imfilter(I.^Q,     W, 'symmetric');
J = zeros(size(I)); valid = den > 1e-12;
J(valid) = num(valid) ./ den(valid);

imshowpair(I, J, 'montage'); title('输入图像 vs. 反谐波均值滤波结果');`
  },
  python: {
    filename: 'contraharmonic_mean_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`Q = 1.0
P = np.pad(I, 1, mode='symmetric')
patches = np.stack([P[r:r+M, c:c+N] for r in range(3) for c in range(3)], axis=0)
num = np.sum(patches ** (Q + 1.0), axis=0)
den = np.sum(patches ** Q, axis=0)
J = np.divide(num, den, out=np.zeros_like(I), where=den > 1e-12)`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=np.float64) / 255.0
M, N = I.shape

Q = 1.0  # Q > 0 滤除暗胡椒噪声；若取 Q < 0 滤除白盐噪声，需先用 np.maximum(patches, 1e-6) 防零除
P = np.pad(I, 1, mode='symmetric')
patches = np.stack([P[r:r+M, c:c+N] for r in range(3) for c in range(3)], axis=0)
num = np.sum(patches ** (Q + 1.0), axis=0)
den = np.sum(patches ** Q, axis=0)
J = np.divide(num, den, out=np.zeros_like(I), where=den > 1e-12)

fig, axes = plt.subplots(1, 2, figsize=(8, 4))
axes[0].imshow(I, cmap='gray', vmin=0, vmax=1); axes[0].set_title('输入图像')
axes[1].imshow(np.clip(J, 0, 1), cmap='gray', vmin=0, vmax=1); axes[1].set_title(f'反谐波均值滤波 (Q={Q:g})')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}

<h2 data-block-id="b-order-stat-heading">2. 统计排序滤波器：同时存在黑白双极椒盐怎么办？</h2>
<p data-block-id="b-ed43015a45c04335">既然反谐波均值一次只能对付单极脉冲（要么纯盐、要么纯椒），当画面同时撒满了黑白<strong>双极椒盐噪声</strong>时，<strong>中值滤波（Median Filter）</strong>便成了不二之选。此外，排序统计家族还有三位实用成员：<strong>最小值滤波</strong>（除白盐粒）、<strong>最大值滤波</strong>（除黑胡椒），以及融合了排序与平均优点的<strong>修正阿尔法均值滤波（Alpha-Trimmed Mean Filter）</strong>——先把窗口内 $m$ 个像素从小到大排好队，对称掐掉队首最低的 $d/2$ 个极暗值和队尾最高的 $d/2$ 个极亮值，再把中间剩下的 $m-d$ 个温和像素求平均，非常适合同时混有<strong>高斯随机噪声 + 椒盐脉冲噪声</strong>的复杂图像！</p>
${cf('b-8010848bfd174d3e','C5-023-01','受加性随机噪声污染的人像测试图：可在下方实验中对比均值与各类统计排序滤波器的去噪表现')}
${lab('noise-filter-lab','在含噪测试图上对比均值与统计排序滤波器','切换不同含噪测试图、滤波方法（中值、修正阿尔法均值、算术均值、高斯、最大/最小值）及窗口尺寸（3×3 ~ 7×7），点击图像任意点可在底栏查看该窗口完整的排序、剪裁或平均算式。')}

<h2 data-block-id="b-5fc85dd098624259">3. 更聪明的“看菜下饭”：两种自适应滤波器</h2>
<p data-block-id="b-2645e6f543f44b06">前面所有滤波器对整张图都用死板的同一套规则：窗口小了除不净噪，窗口大了又把精细边缘全抹糊了。能不能让滤波器自己观察当前窗口里的局势，动态调整动作？下面介绍两种思路非常巧妙的<strong>自适应滤波器</strong>：</p>
<p data-block-id="b-adaptive-local-explain"><strong>（1）自适应局部降噪滤波器</strong>：假设我们已经用 5.1 节的平坦块方法估出了全图噪声方差 $\sigma_\eta^2$，滑窗走到 $(x,y)$ 时实时算出当前窗口的局部均值 $m_L$ 和局部方差 $\sigma_L^2$，按如下公式输出：</p>
${formula('b-5276f95160634a0e',H`\hat f(x,y)=g(x,y)-\min\!\left(1,\,\frac{\sigma_\eta^2}{\sigma_L^2}\right)\big[g(x,y)-m_L\big]`,'m_L 与 σ²_L 为当前窗口样本均值与方差；取 min(1, ·) 防止抽样波动使 σ²_L < σ²_η 时产生反向过冲。')}
<p data-block-id="b-adaptive-three-cases">把三种典型局部情形代入上式，公式的设计巧思便跃然纸上：</p>
<ul data-block-id="b-adaptive-three-cases-list">
<li><strong>① 全图根本无噪声（$\sigma_\eta^2=0$）</strong>：括号修正系数为 $0$，公式直接原样返回观测值 $g(x,y)$；</li>
<li><strong>② 窗口正好跨在明暗反差剧烈的真实边缘或纹理上（$\sigma_L^2 \gg \sigma_\eta^2$）</strong>：局部方差远大于噪声方差，比值趋近于 $0$，同样近似原样保留 $g(x,y)$，<strong>绝不模糊真实边缘</strong>；</li>
<li><strong>③ 窗口处在原本平滑的背景区（$\sigma_L^2 \approx \sigma_\eta^2$）</strong>：像素波动全由噪声引起，比值约等于 $1$，$g(x,y)$ 被减掉后恰好输出<strong>局部算术均值 $m_L$</strong>，全力抹平背景噪声！</li>
</ul>
${lab('adaptive-local-lab','自适应局部降噪滤波器：平坦区平滑与边缘保护的自动切换','调节估计噪声方差 σ²_η 与窗口大小，同屏对比含噪输入、固定算术均值与自适应局部降噪结果；点击平坦背景或五官高反差边缘，核对底栏局部方差 σ²_L 与权重 min(1, σ²_η / σ²_L) 的实时切换。')}
<p data-block-id="b-616ebba17d8f434f"><strong>（2）自适应中值滤波器（Adaptive Median Filter）</strong>：普通 $3\times 3$ 中值滤波在椒盐噪声密度超过 $20\%\sim 30\%$ 时就会力不从心——因为 $9$ 个格子里可能塞进了 $5$ 颗以上噪点，连排在正中间的中位数 $z_{\mathrm{med}}$ 自己也变成了 $0$ 或 $255$！自适应中值通过<strong>阶段 A（验中位数真身）</strong>和<strong>阶段 B（验中心点清白）</strong>两步走完美化解了这个难题：</p>
<ul>
<li data-block-id="b-am-stage-a"><strong>阶段 A</strong>：检查当前窗口的中位数是否严格夹在极小与极大值之间（$z_{\min} < z_{\mathrm{med}} < z_{\max}$）。如果<strong>不满足</strong>，说明中位数自己也落在了黑白脉冲极值上，当前窗口太小不可信——立刻<strong>把窗口从 $3\times 3$ 扩大到 $5\times 5$、$7\times 7$……</strong>重新找中位数（若扩到预设上限 $S_{\max}$ 仍全为极值则直接输出 $z_{\mathrm{med}}$）；一旦满足，说明找到了干净可靠的中位数，转入阶段 B！</li>
<li data-block-id="b-am-stage-b"><strong>阶段 B</strong>：回头检查当前中心像素自己 $z_{xy}$ 是不是夹在 $(z_{\min}, z_{\max})$ 之间？<strong>如果是，说明中心像素本身根本不是脉冲噪点，原封不动保留 $z_{xy}$</strong>（连细线和真实细节都毫发无损！）；只有当中心像素自己确实是极端脉冲时，才拿刚才算准的干净中位数 $z_{\mathrm{med}}$ 替换它。</li>
</ul>
${lab('adaptive-median-lab','自适应中值滤波的两阶段决策追踪与高密度椒盐去噪','先在上方 9×9 网格中点击“下一步”观察窗口如何从 3×3 自动扩大避开极值中位数；再在下方整图对比中把椒盐密度拉到 0.45~0.60，对比固定 3×3 中值崩溃成麻点而自适应中值依然干净保住细线的效果！')}
${table('b-f77e91015fa343d0',['主要噪声类型','推荐优先选用的空间滤波器','核心原因总结'],[['高斯白噪声 / 均匀随机噪声','算术均值、高斯滤波、几何均值或自适应局部降噪','正负零均值随机起伏通过多样本平均相互抵消，自适应滤波还能兼顾保边'],['单极亮盐噪声（纯白脉冲）','负阶数反谐波均值（Q < 0，含谐波均值）或最小值滤波','赋予高灰度极小权重（或直接取窗口最小值）抑制白点'],['单极暗胡椒噪声（纯黑脉冲）','正阶数反谐波均值（Q > 0）或最大值滤波','赋予零/低灰度极小权重（或直接取窗口最大值）抑制黑点'],['中低密度双极椒盐噪声','标准中值滤波（3×3）','黑白极值排在队列首尾两端，不影响居中排位的中位数'],['高密度椒盐噪声（如 > 30%）','自适应中值滤波','按需动态扩大窗口确保中位数干净，且对非脉冲中心像素零误伤'],['高斯 + 椒盐混合噪声','修正阿尔法均值滤波（Alpha-Trimmed Mean）','先排序剪除两端极端椒盐脉冲，再对中间样本求平均抑制高斯波动']])}

<h2 data-block-id="b-ch5-nlm-heading">4. 跳出紧邻小窗口：非局部均值去噪（NLM）与块匹配思想 *</h2>
<p data-block-id="b-ch5-nlm-lead">前面所有空间去噪算子都有一个共同的思维惯性：要给像素 $p$ 去噪，就只在紧挨着它的 $3\times 3$ 或 $5\times 5$ 小邻域里找帮手。可仔细观察下方建筑立面 (a)：自然图像中到处都是<strong>重复出现的自相似结构</strong>——同一道竖直窗框、同一排平行砖缝、同一片织物肌理。站在窗框亮边上的像素 $p$（橙框中心），跟它仅隔 $1$ 像素的暗玻璃其实根本不是同类；反倒是沿着窗框上下相隔十几像素、甚至隔壁另一扇窗户同位置上的像素 $q$（绿框中心），不仅真实灰度与 $p$ 完全一致，连周围一整块小邻域的长相都如出一辙！</p>
${cf('b-ch5-nlm-fig','ch5-nlm-demo','非局部均值（Non-Local Means）跨空间相似块匹配机理示意（a）及强高斯噪声下传统局部高斯平滑与 NLM 保纹理效果对比（b–d）')}
<p data-block-id="b-ch5-nlm-explain">2005 年 Buades 等人提出的<strong>非局部均值滤波（Non-Local Means, NLM）</strong>彻底打破了“局部紧邻”的束缚：在一个较大的搜索区域 $\Omega$ 内考察候选像素 $q$，不再看 $p$ 和 $q$ 两个孤立点的距离，而是直接比较<strong>以 $p$ 为中心的图像块 $\mathcal{N}_p$ 与以 $q$ 为中心的图像块 $\mathcal{N}_q$ 之间的整块欧氏距离</strong>来分配高斯权重：</p>
${formula('b-ch5-nlm-eq',H`\hat{f}(p)=\frac{1}{C(p)}\sum_{q\in\Omega} w(p,q)\,g(q),\qquad w(p,q)=\exp\!\left(-\frac{\|\mathcal{N}_p-\mathcal{N}_q\|_2^2}{h^2}\right)`)}
<p data-block-id="b-ch5-nlm-bridge">只要两处局部图像块的结构图案高度相似（$\|\mathcal{N}_p-\mathcal{N}_q\|_2^2$ 很小），即便相隔较远也能获得高权重共同平均抵消随机噪声；而结构不匹配的异类块权重自动趋近于 $0$。在此基础上进一步将找到的一摞相似二维小块叠成三维立方体、在三维变换域联合阈值收缩，便诞生了传统非学习去噪的巅峰算法 <strong>BM3D</strong>。更值得品味的是，NLM 这种“<strong>打破局部网格限制，按内容相似度在全局范围动态计算加权平均</strong>”的数学形式，正是如今深度学习视觉大模型中<strong>自注意力机制（Self-Attention）</strong>在经典图像处理里的直系先驱！</p>
${disclosure('扩展阅读：从非局部块匹配到修图软件的“污点修复画笔 / 消除笔”',H`
<p data-block-id="b-ch5-healing-p1">大家平时在 Photoshop 或美图秀秀里用<strong>“污点修复画笔（Spot Healing Brush）”、“消除笔”或“内容识别填充（Content-Aware Fill）”</strong>随手涂掉脸上的痘印、天空的电线或背景里的路人时，背后工作的核心正是同一套<strong>非局部相似块匹配（Exemplar-Based Inpainting / PatchMatch）</strong>思想！</p>
<p data-block-id="b-ch5-healing-p2">早期的普通“仿制图章”需要人工按住快捷键去别处挑一块干净皮肤复制过来；而自动修复画笔与内容识别填充（底层以 Criminisi 样本块修复与 Barnes 等人的快速随机近邻块搜索 <strong>PatchMatch</strong> 为代表）把这一步完全自动化了：当你涂抹出一块待填补的缺口区域后，算法沿着缺口边缘取出一圈带部分已知像素的局部小块 $\mathcal{N}_p$，自动跳出局部邻域、在全图完好区域中飞速搜索结构距离 $\|\mathcal{N}_p-\mathcal{N}_q\|_2^2$ 最小的最佳匹配纹理块 $\mathcal{N}_q$（例如顺着砖缝走向从隔壁墙面借来严丝合缝的砖纹，或从脸颊旁借来毛孔肌理一致的皮肤块），将匹配纹理填补进来，并再叠加上一步泊松梯度融合（Poisson Blending）使补丁的明暗色调与周围环境无缝衔接。</p>
`,'b-ch5-healing-disclosure')}
`));

cp('5','3','periodic-noise','周期噪声与陷波滤波','周期条纹与摩尔纹 · 频谱对称尖峰 · 共轭对称陷波阻带与带通滤波',reading(H`
<p data-block-id="b-e690352d3b3e4792">空间滤波器对付局部随机噪点得心应手，可一旦遇到早期遥感卫星扫描条带（如阿波罗登月传回的扫描条纹影像）、老电视电源交流哼声条纹，或是拿手机翻拍电脑显示器出现的<strong>摩尔纹（Moiré Pattern）</strong>，空间小窗口就彻底犯了难：这种明暗条纹规律地铺满整幅画面，局部看和真实景物边缘毫无区别，用大窗口强行磨平只会把整张照片毁成一团浆糊。</p>
<p data-block-id="b-batch-notch-predict">然而只要把图像变换到<strong>二维频率域</strong>，局势瞬间逆转！我们在 4-2.1 节刚刚学过，一整片固定间距、固定方向的周期正弦条纹，在中心化频谱上并不会到处乱跑，而是把全部能量高度浓缩成<strong>对称分布的几颗刺眼亮星（尖峰脉冲）</strong>：条纹越密，亮星离中心越远；且亮星与原点的连线方向恰好垂直于条纹走向（指向明暗交替变化的法线方向）。</p>
<div class="image-pair">${cf('b-d8bb2ff40c9e406e','C5-038-00','叠加了周期扫描条纹的阿波罗月面影像')}${cf('b-56a5c1b7c0bc4a69','C5-038-03','在频率域精准挖除对称干扰亮斑后的复原结果')}</div>
<h2 data-block-id="b-notch-symmetry-heading">成对共轭对称的陷波阻带滤波器（Notch Reject Filter）</h2>
<p data-block-id="b-7d4b9888a0542e1">既然周期干扰只占了频谱上的寥寥几个小点，我们犯不着用低通滤波器把所有高频细节“一竹竿打翻一船人”——只需像外科手术一样，<strong>专门在干扰亮星所在的小邻域 $(u_0, v_0)$ 处挖一个小坑（令传递函数 $H \approx 0$），其余所有频率一律令 $H=1$ 放行</strong>，这就是<strong>陷波阻带滤波器（Notch Reject Filter）</strong>！</p>
<p data-block-id="b-e4aec37273e94c21">设计陷波滤波器有一条基本准则：因为实值图像的傅里叶变换具有中心共轭对称性，一组实条纹必定同时在 $(u_0, v_0)$ 和中心对称位置 $(-u_0, -v_0)$ 激发出<strong>成对亮斑</strong>。因此陷波凹口也<strong>必须关于中心原点成对对称放置</strong>（否则破坏共轭对称，逆变换就会冒出大量虚部残差）。工程上常用一对平移到 $(u_0,v_0)$ 与 $(-u_0,-v_0)$ 的高斯高通因子相乘，构造平滑无振铃的高斯陷波器：</p>
${formula('b-89c07b7114b94653',H`H_{\mathrm{NR}}(u,v)=\prod_{k=1}^{Q}\left[1-e^{-D_k^2(u,v)/(2\sigma^2)}\right]\left[1-e^{-D_{-k}^2(u,v)/(2\sigma^2)}\right]`,'Dₖ 与 D₋ₖ 分别为频点 (u, v) 到第 k 对共轭干扰中心 (uₖ, vₖ) 与 (−uₖ, −vₖ) 的欧氏距离，σ 控制凹口半径宽窄。')}
<p data-block-id="rev-20261108-notch-task">在下面的交互实验室里，我们不仅提供了<strong>成对高斯凹口</strong>的精细频率调参，还支持直接切换为<strong>“画笔抹除频率”模式</strong>——直接拿鼠标在原图频谱上把那几颗刺眼的对称亮星涂黑（程序会自动帮你同步涂黑中心对称的共轭伙伴！），看看月面、人像和建筑上的条纹是如何应声消失的：</p>
`)+lab('notch-lab','频域对称陷波与频谱画笔去条纹实验','既可在“成对高斯凹口”模式下微调频率坐标与宽度，也可切换为“画笔抹除频率”模式直接在下方左图频谱上涂抹干扰亮星（支持切换月面、人像、建筑三种测试样例，注意不要误涂正中心的直流亮点！）。')+reading(H`
<p data-block-id="b-5cd413601b744480">操作画笔时可以顺手做两个有趣的小测试：① 如果把建筑图频谱横纵十字亮带上的正常边缘频率也误涂掉，建筑窗框就会跟着变模糊——提醒我们频谱上的亮纹未必全是噪声（规则纹理如百叶窗同样会产生亮峰），下笔前要结合条纹方向对照判断；② 顺便想一想，如果反过来令 $H_{\mathrm{NP}}(u,v) = 1 - H_{\mathrm{NR}}(u,v)$（只留下那几个小孔里的频率，叫做<strong>陷波带通滤波器</strong>），逆变换回空间域会看到什么？正是被我们单独剥离出来的那张纯净周期干扰条纹图！</p>
${codeExample('b-batch-notch-code', {
  title: 'MATLAB 构造一对对称高斯陷波滤波器',
  matlab: {
    filename: 'batch_notch_code_demo.m',
    key: H`[u, v] = meshgrid((-floor(N/2):ceil(N/2)-1)/N, ...
                  (-floor(M/2):ceil(M/2)-1)/M);
H = (1 - exp(-((u-u0).^2 + (v-v0).^2)/(2*sigma^2))) .* ...
    (1 - exp(-((u+u0).^2 + (v+v0).^2)/(2*sigma^2)));
J = real(ifft2(ifftshift(fftshift(fft2(I)) .* H)));`,
    full: H`clear; close all;
file = 'input.png';
I = im2double(imread(file));
if size(I,3) == 3, I = rgb2gray(I); end

[M, N] = size(I);
u0 = 0.10; v0 = 0.12; sigma = 0.015;     % 根据频谱亮斑位置设定归一化频率 (u0, v0)
[u, v] = meshgrid((-floor(N/2):ceil(N/2)-1)/N, ...
                  (-floor(M/2):ceil(M/2)-1)/M);
H = (1 - exp(-((u-u0).^2 + (v-v0).^2)/(2*sigma^2))) .* ...
    (1 - exp(-((u+u0).^2 + (v+v0).^2)/(2*sigma^2)));

F = fftshift(fft2(I));
J = real(ifft2(ifftshift(F .* H)));

subplot(1,3,1); imshow(I); title('含周期干扰原图');
subplot(1,3,2); imagesc(log(1 + abs(F .* H))); axis image; title('陷波后的对数频谱');
subplot(1,3,3); imshow(J); title('陷波复原图像');`
  }
})}
`));

cp('5','4','restoration','逆滤波、维纳滤波与模型误差','直接逆滤波病态性 · 维纳最小均方误差复原 · 约束最小二乘与湍流对比',reading(H`
<p data-block-id="b-batch-restore-intro">现在迎来本章最具挑战、也最精彩的重头戏：当图像既被退化核 $h$ 拖糊了，又不可避免地混入了随机噪声 $\eta$，即 $G(u,v) = H(u,v)F(u,v) + N(u,v)$ 时，我们怎样在已知（或估计出）退化函数 $H(u,v)$ 的前提下把清晰原图 $F(u,v)$ 救回来？</p>

<h2 data-block-id="b-inverse-fail-heading">1. 最直觉的“直接逆滤波”为什么连浮点舍入误差都扛不住？</h2>
<p data-block-id="b-3628aae65dbc4427">初看频域方程 $G = H F + N$，如果噪声微弱得肉眼几乎看不见，最自然的想法就是直接拿观测频谱 $G(u,v)$ 除以退化函数 $H(u,v)$，这叫做<strong>直接逆滤波（Inverse Filtering）</strong>。可一旦把真实的 $G = HF + N$ 代进去，灾难立刻浮出水面：</p>
${formula('b-2aab45045d764cb9',H`\hat F(u,v)=\frac{G(u,v)}{H(u,v)}=F(u,v)+\frac{N(u,v)}{H(u,v)}`)}
<p data-block-id="b-batch-frequency-number">以一幅 $512\times 512$ 的图像经历大气湍流退化 $H(u,v)=e^{-k(u^2+v^2)^{5/6}}$（取 $k=0.0025$，中心化频率坐标 $u,v\in[-256,255]$）为例：如果在频率域算出 $F(u,v)H(u,v)$ 后不回空间域、当场除以 $H(u,v)$，代数上自然能原样抵消还原；可真实场景中我们拿到的是空间域模糊图像 $g(x,y)$——<strong>哪怕全程保留 64 位双精度浮点数、不额外添加一丁点随机噪声，仅仅经历“逆变换回空间域得到 $g$，再正变换回频率域除以 $H$”这一轮往返，复原画面也会瞬间崩解成满屏刺眼的黑白棋盘格！</strong>原因就在四角的高频分母上：在 $(\pm 256,\pm 256)$ 处，$u^2+v^2=131\,072$，退化函数衰减到了惊人的 $H(\pm 256,\pm 256)=e^{-0.0025\times 131072^{5/6}}\approx 1.08\times 10^{-20}$，比 64 位双精度浮点数的机器相对精度（$\varepsilon\approx 2.22\times 10^{-16}$）还要小四个数量级！一次 <code>IFFT → FFT</code> 往返不可避免留下的 $\sim 10^{-11}$ 级浮点舍入残差被 $10^{-20}$ 一除，四角频谱幅值瞬间暴涨到 $\sim 6\times 10^9$，把真实图像频谱彻底淹没（若图像存成 <code>uint8</code> 整数或混入传感器实测噪声，更低退化强度下就会全线崩溃）。一种工程权宜之计是在 <code>G ./ H</code> 外再乘一个高阶巴特沃斯低通滤波器（如 $n=10$ 阶、截止半径 $D_0$），强行截断外圈 $|H|\to 0$ 的危险高频，称为<strong>受限（带截止）逆滤波</strong>：</p>
${codeExample('b-ch5-inverse-code', {
  title: '频域直接逆滤波与巴特沃斯带截止逆滤波核心代码',
  matlab: {
    filename: 'inverse_filtering_demo.m',
    env: '基础 MATLAB 即可运行（将 input.png 替换为本地 512×512 图像路径）。',
    key: H`G = fftshift(fft2(g));                          % 退化观测图 g 的中心化频谱
F_inv = G ./ H;                                 % 1. 全频带直接逆滤波（外围极小 H 会狂暴放大舍入/噪声）
H_blpf = 1 ./ (1 + (D ./ D0).^(2 * 10));        % 构造 10 阶巴特沃斯低通截断函数
F_cut = (G ./ H) .* H_blpf;                     % 2. 带截止逆滤波：切除高频病态区
J_cut = real(ifft2(ifftshift(F_cut)));`,
    full: H`clear; clc; close all;
I = double(imresize(imread('cameraman.tif'), [512, 512]));
[M, N] = size(I);

% 1. 构造中心化大气湍流传递函数 H(u,v) = exp(-k * (u^2 + v^2)^(5/6))
[U, V] = meshgrid(-floor(N/2):ceil(N/2)-1, -floor(M/2):ceil(M/2)-1);
D = hypot(U, V);
k = 0.0025;
H = exp(-k * (D.^2).^(5/6));                    % 四角最小处 H ≈ 1.08e-20 < eps

% 2. 生成空间域模糊图（先不加任何外部噪声，仅保留 double 浮点）
g_clean = real(ifft2(ifftshift(fftshift(fft2(I)) .* H)));
J_round_fail = real(ifft2(ifftshift(fftshift(fft2(g_clean)) ./ H)));

% 3. 叠加高斯噪声后对比全频带逆滤波与 10 阶巴特沃斯带截止逆滤波
rng(0);
g_noisy = g_clean + 2.0 * randn(M, N);
G = fftshift(fft2(g_noisy));
D0 = 35; n_ord = 10;
H_blpf = 1 ./ (1 + (D ./ D0).^(2 * n_ord));
J_cut = real(ifft2(ifftshift((G ./ H) .* H_blpf)));

figure('Name', '直接逆滤波的病态性与带截止逆滤波');
subplot(2,2,1); imshow(uint8(I));            title('512×512 原图');
subplot(2,2,2); imshow(uint8(g_noisy));      title('湍流模糊 + 微弱噪声 (σ=2)');
subplot(2,2,3); imshow(uint8(J_round_fail)); title('无外加噪声直接逆滤波（浮点舍入已崩溃）');
subplot(2,2,4); imshow(uint8(J_cut));        title(sprintf('含噪图带截止逆滤波 (D_0=%d)', D0));`,
    note: '提示：将 k 调小至 0.0010 时无噪双精度直接逆滤波可还原，但只要给 g_clean 加上 uint8 取整或 σ=0.5 的微弱噪声仍会立刻崩溃。'
  },
  python: {
    filename: 'inverse_filtering_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`G = np.fft.fftshift(np.fft.fft2(g))             # 退化观测图 g 的中心化频谱
F_inv = G / H                                   # 1. 全频带直接逆滤波（四角 H≈1e-20 放大误差至 1e9）
H_blpf = 1.0 / (1.0 + (D / D0) ** (2 * 10))     # 10 阶巴特沃斯低通截断函数
F_cut = (G / H) * H_blpf                        # 2. 带截止逆滤波：压制外围病态高频
J_cut = np.real(np.fft.ifft2(np.fft.ifftshift(F_cut)))`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L').resize((512, 512)), dtype=np.float64)
M, N = I.shape
u = np.arange(-N // 2, N // 2, dtype=np.float64)
v = np.arange(-M // 2, M // 2, dtype=np.float64)
U, V = np.meshgrid(u, v)
D = np.hypot(U, V)

k = 0.0025
H = np.exp(-k * ((D ** 2) ** (5.0 / 6.0)))      # 四角 H_min ≈ 1.08e-20

# 无外加噪声，仅经历一次 IFFT -> FFT 双精度往返
g_clean = np.real(np.fft.ifft2(np.fft.ifftshift(np.fft.fftshift(np.fft.fft2(I)) * H)))
J_round_fail = np.real(np.fft.ifft2(np.fft.ifftshift(np.fft.fftshift(np.fft.fft2(g_clean)) / H)))

# 叠加微弱噪声并用 10 阶巴特沃斯低通截断复原
rng = np.random.default_rng(0)
g_noisy = g_clean + 2.0 * rng.standard_normal((M, N))
G = np.fft.fftshift(np.fft.fft2(g_noisy))
D0 = 35.0
H_blpf = 1.0 / (1.0 + (D / D0) ** 20)
J_cut = np.real(np.fft.ifft2(np.fft.ifftshift((G / H) * H_blpf)))

fig, axes = plt.subplots(2, 2, figsize=(9, 8))
for ax, im, ttl in zip(axes.ravel(), [I, g_noisy, J_round_fail, J_cut],
                       ['512×512 原图', '湍流模糊 + 噪声 (σ=2)', '无外加噪声直接逆滤波（舍入误差崩溃）', f'带截止逆滤波 (D0={int(D0)})']):
    ax.imshow(np.clip(im, 0, 255), cmap='gray', vmin=0, vmax=255)
    ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
<p data-block-id="rev-20261108-inverse-small-example">在下方 $512\times 512$ 双精度浮点交互实验中亲自验证这两个层次的崩解现象：默认 $k=0.0025$、外加噪声 $\sigma=0$ 时，全频带直接逆滤波仅因 <code>IFFT → FFT</code> 浮点舍入误差就已经彻底毁成棋盘格；再把 $k$ 调小到 $0.0010$（此时 $\sigma=0$ 可正常还原），然后把噪声标准差 $\sigma$ 轻轻拨到 $0.5$，对比中间的全频带逆滤波与右侧巴特沃斯带截止逆滤波：</p>
${lab('known-restoration-lab','直接逆滤波的舍入/噪声雪崩与巴特沃斯截止抑制','第一步：默认 k = 0.0025、噪声 σ = 0 下，核对底栏 H_min ≈ 1.08×10⁻²⁰ 如何将双精度浮点舍入误差放大到 10⁹ 量级；第二步：将 k 调至 0.0010 后把噪声 σ 从 0 拉到 0.5~2，观察加性噪声引发的崩溃；第三步：拖动截止半径 D₀（如 20 ~ 60），观察右侧受限逆滤波如何在压制雪花与保留细节间权衡。')}

<h2 data-block-id="b-b00a34b27ec145cf">2. 维纳滤波（Wiener Filtering）：给极小分母装上智能“安全垫”</h2>
<p data-block-id="b-b2e0e4634f20491d">怎样既在 $|H|$ 较大的可靠频带做除法还原清晰边缘，又在 $|H|\to 0$ 的危险频带及时踩刹车压住噪声？控制论先驱诺伯特·维纳于 1942 年从<strong>最小化原图与复原图之间的统计均方误差 $e^2 = E\{(f-\hat{f})^2\}$</strong> 出发，推导出了里程碑式的<strong>维纳滤波器（又称最小均方误差滤波器）</strong>：</p>
${formula('b-046f0c975c8a4787',H`\hat F(u,v)=\left[\frac{1}{H(u,v)}\,\frac{|H(u,v)|^2}{|H(u,v)|^2+S_\eta(u,v)/S_f(u,v)}\right]G(u,v)\;\approx\;\frac{H^*(u,v)}{|H(u,v)|^2+K}\,G(u,v)`)}
<p data-block-id="b-d55bcf47af7b48d5">式中的 $S_\eta(u,v)=|N(u,v)|^2$ 与 $S_f(u,v)=|F(u,v)|^2$ 分别是噪声功率谱与未退化原图功率谱，它们的比值正是<strong>噪信功率比</strong>（实际应用中常简化为一个可调正常数 $K$）。考察括号内修正因子在两种极限情形下的表现，就能看清它的精妙之处：</p>
<ul>
<li data-block-id="b-wiener-case1"><strong>在信号很强、噪声极微弱的频点（$S_\eta \ll S_f$，即 $K\to 0$）</strong>：分母约等于 $|H|^2$，整个式子自动退化为 $H^*/|H|^2 = 1/H$——<strong>大胆执行逆滤波，全力消除模糊</strong>；</li>
<li data-block-id="b-wiener-case2"><strong>在退化函数趋于零（$|H|\to 0$）或噪声远强于信号的频点</strong>：分母由正数 $K$ 稳稳托底不再归零，而分子 $H^*\to 0$，整个增益平滑衰减趋近于 $0$——<strong>果断压制该频点，绝不让除零噪声爆炸</strong>！参数 $K$ 选得太小会残留噪点与振铃，选得过大则会过度压低频谱增益，实验中调到一个适中的数量级就能兼得清晰与干净。</li>
</ul>
${codeExample('b-batch-inverse-code', {
  title: 'MATLAB 频域维纳复原核心代码（psf2otf 自动对齐核中心）',
  matlab: {
    filename: 'wiener_restoration_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（提供 fspecial 与 psf2otf）。',
    key: H`H = psf2otf(h, size(I));                     % 将空间 PSF 转为同尺寸光学传递函数 H
G = fft2(g); K = 0.001;
J = real(ifft2(conj(H) ./ (abs(H).^2 + K) .* G));`,
    full: H`clear; close all;
file = 'input.png';
I = im2double(imread(file));
if size(I,3) == 3, I = rgb2gray(I); end

% 模拟运动模糊 + 微弱高斯噪声
h = fspecial('motion', 9, 30);
H = psf2otf(h, size(I));
rng(17);
g = real(ifft2(fft2(I) .* H)) + 0.005 * randn(size(I));
G = fft2(g);

% 1. 直接逆滤波（仅避开严格零点）
R = zeros(size(H)); good = abs(H) > 1e-8; R(good) = 1 ./ H(good);
J_inv = real(ifft2(R .* G));

% 2. 维纳滤波
K = 0.001;
J_wiener = real(ifft2(conj(H) ./ (abs(H).^2 + K) .* G));

subplot(1,3,1); imshow(g, [0 1]);        title('含噪运动模糊观测 g');
subplot(1,3,2); imshow(J_inv, [0 1]);    title('直接逆滤波（噪声放大）');
subplot(1,3,3); imshow(J_wiener, [0 1]); title('维纳滤波复原');`
  },
  python: {
    filename: 'wiener_restoration_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`H = psf2otf(h, g.shape)                      # 将空间核中心对齐到 (0,0) 后做二维 FFT
G = np.fft.fft2(g); K = 0.001
J = np.real(np.fft.ifft2(np.conj(H) / (np.abs(H)**2 + K) * G))`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

def psf2otf(psf, shape):
    pad = np.zeros(shape, dtype=np.float64)
    kh, kw = psf.shape
    pad[:kh, :kw] = psf
    pad = np.roll(pad, -(kh // 2), axis=0)
    pad = np.roll(pad, -(kw // 2), axis=1)
    return np.fft.fft2(pad)

I = np.array(Image.open('input.png').convert('L'), dtype=np.float64) / 255.0
h = np.eye(9, dtype=np.float64) / 9.0        # 9 像素对角线运动模糊核示例
H = psf2otf(h, I.shape)

rng = np.random.default_rng(17)
g = np.real(np.fft.ifft2(np.fft.fft2(I) * H)) + 0.005 * rng.standard_normal(I.shape)
G = np.fft.fft2(g)

J_inv = np.real(np.fft.ifft2(np.where(np.abs(H) > 1e-8, G / np.where(np.abs(H) > 1e-8, H, 1.0), 0.0)))
K = 0.001
J_wiener = np.real(np.fft.ifft2(np.conj(H) / (np.abs(H)**2 + K) * G))

fig, axes = plt.subplots(1, 3, figsize=(11, 3.8))
for ax, im, ttl in zip(axes, [g, J_inv, J_wiener], ['含噪运动模糊观测 g', '直接逆滤波（噪声放大）', '维纳滤波复原']):
    ax.imshow(np.clip(im, 0, 1), cmap='gray', vmin=0, vmax=1)
    ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${quiz('wiener-large-k',H`在维纳滤波公式 $\hat{F}(u,v)=\dfrac{H^*(u,v)}{|H(u,v)|^2+K}\,G(u,v)$（设归一化退化函数满足 $H(0,0)=1$，复原结果按原灰度范围 <code>0–255</code> 直接显示）中，假如参数 $K$ 取一个<strong>很大</strong>的值（如 $K \gg 1$），图像会出现什么显著变化？`,['变亮','变暗','被锐化','被模糊'],1,H`常数 $K$ 同时加在<strong>包括零频直流原点 $(0,0)$ 在内的所有频率点</strong>分母上。由于归一化退化函数满足 $H(0,0)=1$，维纳滤波在零频直流处的增益为 $\dfrac{1}{1+K}$：当 $K$ 取很大的值时，决定全图平均亮度的直流分量连同其余频率一起被大幅衰减趋近于 $0$，因此在未重新做亮度拉伸时，图像会<strong>整体明显变暗</strong>（可在上方实验中将 $\log_{10} K$ 拖到最右端验证）。`)}

<h2 data-block-id="b-kitty-case-heading">3. 实战破案：给真实手抖拍糊的小猫照片去模糊</h2>
<p data-block-id="b-kitty-case-text">在实验室模拟题里 $H(u,v)$ 是我们自己造的；可回到本章开头那张真实拍糊的猫咪照片，当时快门究竟沿哪个角度 $\theta$ 滑了多少个像素 $L$，谁也不知道！一种实用的工程解决思路是：假定快门期间近似匀速直线运动，在合理的运动长度 $L$ 与方向角 $\theta$ 网格上搜索试探，代入维纳滤波观察复原图像——<strong>当假定的 $(L,\theta)$ 与真实手抖轨迹不匹配时，猫耳与胡须边缘会出现明显的错位双影和波纹；而一旦拨到吻合的长度与角度附近，双影收拢，五官轮廓瞬间清晰浮现！</strong>在下方实验中亲手做一次这位“图像侦探”：</p>`)+lab('restoration-lab','真实运动模糊小猫的参数寻优维纳复原','在 Wiener 滤波模式下，试着调节“假定运动长度 L”（如 6~12 附近）、“运动方向 θ”（如 30°~40° 附近）与 log₁₀ K，对比参数吻合时五官变清晰与角度选反时出现严重重影的现象。')+reading(H`
<h2 data-block-id="b-61566da6f4f24cdd">4. 约束最小二乘方滤波（CLSF）：用拉普拉斯平滑度压制高频噪声</h2>
<p data-block-id="b-a7c85a24695b433d">维纳滤波用常数 $K$ 近似全谱信噪比已经很好用，此外还有一种不依赖原图未知功率谱的经典方法——<strong>约束最小二乘方滤波（Constrained Least Squares Filtering）</strong>。回忆第三章学过的拉普拉斯算子 $\nabla^2 f$：平坦柔和处它接近 $0$，而满屏雪花噪点处它的平方和极大！于是我们可以直接要求复原图像 $\hat{f}$ 在满足观测方程 $\|g - h*\hat{f}\|^2 = \|\eta\|^2$ 的前提下，<strong>使全图拉普拉斯二阶导数的总能量 $\sum_{x,y}(\nabla^2 \hat{f})^2$ 最小（最平滑自然）</strong>，在频域上导出：</p>
${formula('b-9f28fc4a96ba498c',H`\hat F(u,v)=\frac{H^*(u,v)}{|H(u,v)|^2+\gamma\,|P(u,v)|^2}\,G(u,v)`,'P(u,v) 为空间拉普拉斯核 [0,−1,0; −1,4,−1; 0,−1,0] 的傅里叶变换，γ ≥ 0 为控制平滑约束力度的正则化参数。')}
<p data-block-id="b-f9111eac0d8e4976">对比维纳公式与上式，两者结构如出一辙，唯一的进化是分母里的固定常数 $K$ 换成了随频率升高的 $\gamma |P(u,v)|^2$：在中心低频处 $|P(u,v)|\approx 0$，几乎不做额外惩罚；越往外围高频走 $|P(u,v)|^2$ 越大，自动加大对高频噪点的压制力度。</p>
${codeExample('b-ch5-clsf-code', {
  title: '频域约束最小二乘方（CLSF）复原核心代码',
  matlab: {
    filename: 'clsf_restoration_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（提供 fspecial 与 psf2otf）。',
    key: H`p = [0 -1 0; -1 4 -1; 0 -1 0];               % 空间拉普拉斯平滑约束算子
H = psf2otf(h, size(g));
P = psf2otf(p, size(g));                     % 转为同尺寸频域响应 P(u,v)
G = fft2(g); gamma = 0.002;
J = real(ifft2(conj(H) ./ (abs(H).^2 + gamma * abs(P).^2) .* G));`,
    full: H`clear; clc; close all;
file = 'input.png';
I = im2double(imread(file));
if size(I,3) == 3, I = rgb2gray(I); end

% 模拟运动模糊 + 加性高斯噪声
h = fspecial('motion', 9, 30);
H = psf2otf(h, size(I));
rng(17);
g = real(ifft2(fft2(I) .* H)) + 0.005 * randn(size(I));
G = fft2(g);

% 构造拉普拉斯算子的光学传递函数 P(u,v) 并执行 CLSF 复原
p = [0 -1 0; -1 4 -1; 0 -1 0];
P = psf2otf(p, size(g));
gamma = 0.002;
J_clsf = real(ifft2(conj(H) ./ (abs(H).^2 + gamma * abs(P).^2) .* G));

subplot(1,3,1); imshow(I, [0 1]);      title('清晰原图 f');
subplot(1,3,2); imshow(g, [0 1]);      title('含噪运动模糊观测 g');
subplot(1,3,3); imshow(J_clsf, [0 1]); title(sprintf('CLSF 复原 (\\gamma = %g)', gamma));`,
    note: '留意 P(0,0) = sum(p(:)) = 0，因此零频直流增益恒为 1，增大 γ 只会平滑高频而不会压暗全图平均亮度。'
  },
  python: {
    filename: 'clsf_restoration_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`p = np.array([[0, -1, 0], [-1, 4, -1], [0, -1, 0]], dtype=float)
H = psf2otf(h, g.shape)
P = psf2otf(p, g.shape)                     # 拉普拉斯核对应的频域响应 P(u,v)
G = np.fft.fft2(g); gamma = 0.002
J = np.real(np.fft.ifft2(np.conj(H) / (np.abs(H)**2 + gamma * np.abs(P)**2) * G))`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

def psf2otf(psf, shape):
    pad = np.zeros(shape, dtype=np.float64)
    kh, kw = psf.shape
    pad[:kh, :kw] = psf
    pad = np.roll(pad, -(kh // 2), axis=0)
    pad = np.roll(pad, -(kw // 2), axis=1)
    return np.fft.fft2(pad)

I = np.array(Image.open('input.png').convert('L'), dtype=np.float64) / 255.0
h = np.eye(9, dtype=np.float64) / 9.0
p = np.array([[0, -1, 0], [-1, 4, -1], [0, -1, 0]], dtype=np.float64)

H = psf2otf(h, I.shape)
P = psf2otf(p, I.shape)

rng = np.random.default_rng(17)
g = np.real(np.fft.ifft2(np.fft.fft2(I) * H)) + 0.005 * rng.standard_normal(I.shape)
G = np.fft.fft2(g)

gamma = 0.002
J_clsf = np.real(np.fft.ifft2(np.conj(H) / (np.abs(H)**2 + gamma * np.abs(P)**2) * G))

fig, axes = plt.subplots(1, 3, figsize=(11, 3.8))
for ax, im, ttl in zip(axes, [I, g, J_clsf], ['清晰原图 f', '含噪运动模糊观测 g', f'CLSF 复原 (γ={gamma})']):
    ax.imshow(np.clip(im, 0, 1), cmap='gray', vmin=0, vmax=1)
    ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
<h2 data-block-id="rev-20261119-turbulence">5. 综合实战：遥感航拍图像的大气湍流退化与四种复原对比</h2>
<p data-block-id="rev-20261119-turbulence-text">最后，我们将本节所学的<strong>直接逆滤波、巴特沃斯截止逆滤波、维纳滤波与约束最小二乘滤波</strong>放在同一幅航拍遥感地面建筑原图上同场竞技。试着调节大气湍流强度 $k$、噪声水平以及各方法的控制参数，直观感受四种经典复原方法在细节恢复、振铃抑制与抗噪稳定性上的高下：</p>
`)+lab('turbulence-lab','航拍遥感图像湍流退化的四种复原方法同台对比','调节湍流强度 k 与噪声标准差，对比同一张含噪模糊观测图在直接逆滤波、带截止半径 D₀ 的逆滤波、维纳滤波（调 K）和约束最小二乘（调 γ）下的画面清晰度与均方误差 MSE。')+reading(H`
${disclosure('扩展阅读：物理退化建模 + 自然图像先验的典范——暗通道先验单幅图像去雾',H`
<p data-block-id="b-ch5-dehaze-p1">雾霾天户外照片发白发灰，同样是一道经典的物理退化逆问题。大气散射模型将观测到的含雾彩色图像写为 $\mathbf{I}(x)=\mathbf{J}(x)\,t(x)+\mathbf{A}\big(1-t(x)\big)$：第一项是景物原本清晰辐射 $\mathbf{J}(x)$ 穿越大气衰减后的残留（$t(x)\in(0,1]$ 为随景深递减的<strong>透射率</strong>），第二项是空气中悬浮微粒散射混入的环境<strong>大气光 $\mathbf{A}=[A^R,A^G,A^B]$</strong>。<strong>我们的最终目标是从一张含雾观测图 $\mathbf{I}(x)$ 中解出清晰无雾图像 $\mathbf{J}(x)$</strong>——观察方程可知，只要能<strong>先把全局大气光 $\mathbf{A}$ 和每一点的透射率 $t(x)$ 单独估出来</strong>，最后代回原方程移项就能立刻算出 $\mathbf{J}(x)$！难点在于：手里只有一个方程，却同时绑着 $\mathbf{J}(x)$、$t(x)$、$\mathbf{A}$ <strong>三个未知量</strong>，必须借助物理与统计先验将它们<strong>分三步各个击破</strong>：</p>
<ol data-block-id="b-ch5-dehaze-ol">
  <li><strong>第一步：利用最浓雾区单独定出全局大气光 $\mathbf{A}$</strong>。在远方天空或浓雾最厚处，景物自身光线几乎衰减殆尽（$t(x)\to 0$），成像方程直接退化为 $\mathbf{I}(x)\approx \mathbf{A}$。工程上先在整幅含雾图上找出浓雾最深重的前 $0.1\%$ 像素（借下方暗通道图最亮处定位），取其中原图亮度最高点的 RGB 值，就率先锁定了全局常数向量 $\mathbf{A}=[A^R,A^G,A^B]$（各分量均为正数）。</li>
  <li><strong>第二步：引入“暗通道先验”，在求 $t(x)$ 时临时隐去未知项 $\mathbf{J}$，单独解出透射率 $\hat{t}(x)$</strong>。定出 $\mathbf{A}$ 后，方程里仍剩 $\mathbf{J}(x)$ 和 $t(x)$ 两个未知量相乘纠缠。何恺明等人（CVPR 2009 最佳论文）统计数千张晴朗户外无雾照片后发现了一条关键规律——<strong>暗通道先验（Dark Channel Prior）</strong>：在绝大多数非天空的无雾局部小窗口 $\Omega(x)$ 内，无论是鲜艳花草、彩色建筑还是深色树影，<strong>R、G、B 三个通道里总有至少一个通道的某些像素灰度极度接近 $0$</strong>：
  ${formula('b-ch5-dehaze-dcp',H`J^{\mathrm{dark}}(x)=\min_{y\in\Omega(x)}\!\left(\min_{c\in\{R,G,B\}} J^c(y)\right)\approx 0`)}
  这条先验恰恰给了我们一把“<strong>在求 $t(x)$ 时临时把未知数 $\mathbf{J}$ 变成 $0$</strong>”的钥匙！假设小窗口 $\Omega(x)$ 内透射率近似为局部常数 $t(y)\approx t(x)$，将成像方程第 $c$ 通道两边同除以已知正数 $A^c$，再对等式两边同时在窗口 $y\in\Omega(x)$ 与三通道 $c\in\{R,G,B\}$ 上取最小值（因 $t(x)\gt 0$ 且 $1-t(x)$ 在窗口内为常数，可直接提到 $\min$ 外）：
  ${formula('b-ch5-dehaze-min',H`\min_{y\in\Omega(x)}\min_{c}\frac{I^c(y)}{A^c}=t(x)\cdot\underbrace{\min_{y\in\Omega(x)}\min_{c}\frac{J^c(y)}{A^c}}_{\text{由暗通道先验 }\approx\,0}+\big(1-t(x)\big)`)}
  右端含未知无雾图 $J$ 的第一项瞬间归零隐去，等式里只剩唯一未知数 $t(x)$！移项即单独解出透射率（工程上常乘保留系数 $\omega=0.95$，为极远处留 $5\%$ 自然薄雾以保留空间纵深感）：$\hat{t}(x)=1-\omega\min_{y\in\Omega(x)}\min_c\frac{I^c(y)}{A^c}$。</li>
  <li><strong>第三步：将已知的 $\mathbf{A}$ 与 $\hat{t}(x)$ 代回原方程，解出最终目标 $\mathbf{J}(x)$</strong>。用第 3-2.3 节的引导滤波抹掉粗估透射率 $\hat{t}(x)$ 的窗口块效应后，回到最初的大气散射方程——此时 $\mathbf{A}$ 与 $\hat{t}(x)$ 均已就位，直接移项反解唯一剩下的目标未知量 $\mathbf{J}(x)=\frac{\mathbf{I}(x)-\mathbf{A}}{\max(\hat{t}(x),\,t_0)}+\mathbf{A}$（设下限 $t_0=0.1$ 防止浓雾处除以 $0$ 放大噪声），通透清晰的无雾原图便跃然眼前：</li>
</ol>
<figure data-block-id="b-ch5-dehaze-fig" class="reading-figure"><img data-asset="ch5-dehaze-demo" alt="暗通道先验单幅图像去雾四步中间量与复原效果"><figcaption>暗通道先验去雾全流程：(a) 含薄雾遥感图像；(b) 局部三通道最小值暗通道图（雾越浓越亮，最亮处用于定大气光 A）；(c) 引导滤波细化后的透射率估计 t̂(x)；(d) 代回原方程反解出的无雾图像 J(x)（底图源自 <a href="https://commons.wikimedia.org/wiki/File:Shenandoah_National_Park_(3771).jpg" target="_blank" rel="noopener">Wikimedia Commons / NASA &amp; NPS 公有领域谢南多厄国家公园卫星影像</a>）</figcaption></figure>
`,'b-ch5-dehaze-disclosure')}
${reviewHeading('b-ch5-4-review')}
${quiz('clsf-large-gamma',H`在约束最小二乘方滤波公式 $\hat{F}(u,v)=\dfrac{H^*(u,v)}{|H(u,v)|^2+\gamma\,|P(u,v)|^2}\,G(u,v)$（其中 $P(u,v)$ 为拉普拉斯核 $[0,-1,0;\,-1,4,-1;\,0,-1,0]$ 的傅里叶变换，且 $H(0,0)=1$）中，假如把正则化参数 $\gamma$ 取一个<strong>很大</strong>的值，复原图像会如何变化？`,['变亮','变暗','被锐化','被模糊'],3,H`与前一道题的维纳常数 $K$ 形成鲜明对照：空间拉普拉斯核系数之和为 $0$，其零频直流响应恒为 $P(0,0)=0$！因此不论 $\gamma$ 取多大，直流原点处的分母始终是 $|H(0,0)|^2+\gamma\cdot 0 = 1$，直流增益保持为 $1$，<strong>平均亮度不会像维纳滤波那样变暗</strong>；而在非零频率（尤其是高频区）$|P(u,v)|^2 > 0$，很大的 $\gamma$ 会强力压制中高频细节起伏，使图像<strong>被平滑模糊</strong>（可在上方湍流实验中分别将 $\log_{10} K$ 与 $\log_{10}\gamma$ 拉到最右端直观对比）。`)}
`));

cp('5','5','restoration-evaluation','复原评价与学习方法','均方误差（MSE）与峰值信噪比（PSNR） · 数据驱动与深度学习复原',reading(H`
<p data-block-id="b-batch-evaluate-intro">在上一节的航拍模拟实验里，除了用眼睛看建筑轮廓清不清楚，底部状态栏还实时报出了一个客观误差数字 <code>MSE</code>；而如果你翻阅过近年来基于深度学习的图像去噪、去模糊、图像复原或超分辨率（Super-Resolution）研究论文，更会发现在几乎每一篇论文的实验对比表格里，都少不了 <strong><code>PSNR</code></strong> 与 <strong><code>SSIM</code></strong> 这对黄金评价指标的身影。当我们在测试基准集上用已知清晰原图 $f(x,y)$ 与退化图像成对评测不同算法（或不同网络模型与参数）时，单靠肉眼观察既受主观偏好影响又难以分辨细微高下，必须借助这类客观定量指标来衡量复原结果 $\hat{f}(x,y)$ 与真实原图 $f(x,y)$ 的接近程度。</p>

<h2 data-block-id="b-5f76236329ea46ae">1. 有参考真值时的客观评价指标：MSE 与 PSNR</h2>
<p data-block-id="rev-20261108-mse-four">最基础的两个全参考评价指标是<strong>均方误差（Mean Squared Error, MSE）</strong>与<strong>峰值信噪比（Peak Signal-to-Noise Ratio, PSNR，单位为分贝 dB）</strong>：</p>
${formula('b-2fb3564826f64614',H`\operatorname{MSE}=\frac{1}{MN}\sum_{x=0}^{N-1}\sum_{y=0}^{M-1}\big[f(x,y)-\hat f(x,y)\big]^2,\qquad\operatorname{PSNR}=10\log_{10}\frac{L_{\max}^2}{\operatorname{MSE}}`,'对于 8 位灰度图像 L_max = 255；若图像已归一化到 [0, 1]，则取 L_max = 1（两者算出的 PSNR 分贝值完全相同）。')}
<p data-block-id="b-1321757d1f814f4a">拿四个像素小算例秒懂它们的脾气：设真实原值为 $[10, 20, 30, 40]$，复原估计为 $[12, 18, 30, 44]$，逐点误差为 $[2, -2, 0, 4]$；平方后变成 $[4, 4, 0, 16]$（正负误差不再互相抵消，且误差最大的第 4 个点独自贡献了总平方误差的三分之二！），取平均得 $\operatorname{MSE}=(4+4+0+16)/4=6$。若在 <code>0–255</code> 尺度下全图 $\operatorname{MSE}=100$，代入右式即得 $\operatorname{PSNR}=10\log_{10}(255^2/100)\approx 28.13\text{ dB}$。显然，<strong>复原越接近原图，MSE 越小，PSNR 越高</strong>。</p>
<p data-block-id="b-cdd24e13476d4186">当然，在实际生活中给一张已经拍糊的老照片或手机抓拍照做复原时（比如上一节的模糊小猫），我们手里并没有配对的清晰原图 $f$，自然无法计算 PSNR，此时就需要结合边缘重影是否消除、平坦区是否引入振铃噪点等视觉与任务特征来综合判断。先在下方实验中点击像素体会单点平方误差与全图 PSNR 的联动：</p>
${lab('restore-metrics-lab','从单像素误差到全图 MSE / PSNR 定量评价','拖动维纳滤波参数 log₁₀ K 寻找使 PSNR 达到最高（MSE 最小）的平衡点，点击图像不同位置查看平坦区与强边缘像素对误差平方的贡献。')}
${codeExample('b-batch-mse-code', {
  title: 'MATLAB 计算归一化图像的 MSE 与 PSNR',
  matlab: {
    filename: 'batch_mse_code_demo.m',
    key: H`err  = J - I;                       % I, J 均为 [0, 1] 范围的 double 图像
MSE  = mean(err(:).^2);
PSNR = 10 * log10(1 / MSE);         % 峰值信号强度 L_max = 1`
  }
})}
${disclosure('扩展阅读：为什么相同 MSE / PSNR 的图像人眼观感却天差地别？（结构相似性 SSIM）',H`
<p data-block-id="b-ch5-ssim-p1">MSE 与 PSNR 计算简单、物理意义明确，但它们把每个像素当成彼此独立的数字孤岛逐点相减，完全无视像素之间的空间结构关联。观察下方 (b)(c)(d) 三幅失真图像：它们相对于原图 (a) 的均方误差被严格控制为<strong>完全相同的 $\operatorname{MSE}=428.4$（$\operatorname{PSNR}=21.81\text{ dB}$）</strong>！然而 (b) 仅仅是全图整体亮度轻微偏移，人眼看去细节毫发无损；(c) 却已被高斯模糊抹平了五官与三脚架轮廓；(d) 更是布满刺眼雪花噪点。</p>
${cf('b-ch5-ssim-fig','ch5-mse-vs-ssim','严格具有相同 MSE = 428.4 与 PSNR = 21.81 dB 的三幅不同失真图像在人眼主观观感与结构相似性指标（SSIM）上的鲜明反差')}
<p data-block-id="b-ch5-ssim-p2">为弥补这一缺陷，王舟（Zhou Wang）等人提出了<strong>结构相似性指标（Structural Similarity, SSIM）</strong>：模拟人类视觉系统对局部结构高度敏感的特性，在滑动局部窗口内分别比较参考图 $x$ 与待测图 $y$ 的<strong>亮度（均值 $\mu_x,\mu_y$）</strong>、<strong>对比度（标准差 $\sigma_x,\sigma_y$）</strong>与<strong>结构相关性（协方差 $\sigma_{xy}$）</strong>，组合成取值在 $\le 1$ 区间（越接近 $1$ 越相似）的综合评分：$\operatorname{SSIM}(x,y)=\frac{(2\mu_x\mu_y+C_1)(2\sigma_{xy}+C_2)}{(\mu_x^2+\mu_y^2+C_1)(\sigma_x^2+\sigma_y^2+C_2)}$。如今在图像复原、超分辨率与压缩领域，同时汇报 <code>PSNR / SSIM</code> 已成为通行的评测标准。</p>
`,'b-ch5-ssim-disclosure')}

<h2 data-block-id="b-batch-learning-heading">2. 从物理建模走向数据驱动：基于学习的图像复原</h2>
<p data-block-id="b-f76cddac92b143af">回顾本章前面的维纳滤波与约束最小二乘滤波，它们走的都是<strong>“模型驱动（Model-Based）”</strong>路线：先写出简洁的线性位置不变方程 $g = h * f + \eta$，再手工推导解析解。然而真实世界里的图像退化往往要复杂得多——比如夜景照片里既有随深度变化的非均匀运动模糊、镜头边缘像差，又有传感器非线性暗光噪声与 JPEG 压缩块效应，很难用一个精确的数学公式 $H(u,v)$ 全盘概括。</p>
<p data-block-id="b-batch-learning-example">这自然引出了现代计算机视觉的另一主流范式——<strong>数据驱动与深度学习复原（Learning-Based Restoration）</strong>。它的基本逻辑可以用大家最熟悉的一元线性回归 $y = wx + b$ 来打比方：收集一大批成对的“退化输入图像 $g_i$”与“清晰真值图像 $f_i$”组成训练集，构建一个包含成百上千万可调权重参数 $\theta$ 的深度神经网络 $\Phi_\theta(\cdot)$，在训练阶段通过<strong>梯度下降法</strong>不断调整参数 $\theta$，最小化网络输出与清晰真值之间的误差损失：</p>
${formula('b-07131c1359fb4f23',H`\theta^*=\arg\min_\theta\sum_{i}\mathcal{L}\big(\Phi_\theta(g_i),\,f_i\big)`)}
<p data-block-id="b-20a57875ec5346b9">训练完成后固定权重 $\theta^*$，在<strong>推理（Inference）阶段</strong>只需把一张新的模糊或含噪照片 $g_{\mathrm{new}}$ 送进网络前向计算一次，就能直接输出复原图像 $\hat{f} = \Phi_{\theta^*}(g_{\mathrm{new}})$（如今广泛应用的 <code>DnCNN</code>、<code>SwinIR</code>、<code>Restormer</code>、<code>NAFNet</code> 等开源复原模型均遵循这一框架）。不过数据驱动方法同样有其软肋：模型学到的规律高度依赖训练数据的退化分布——如果拿只在轻微高斯白噪声上训练出来的网络去处理真实的手机摩尔纹或剧烈运动模糊，效果往往会大打折扣；而且生成式复原模型在极度模糊区域“脑补”出的漂亮纹理（例如把远处模糊路牌上的文字猜错成别的笔画），在医学诊断与司法取证等严肃场景下更需要格外审慎对待。</p>
${codeExample('b-batch-fit-full', {
  title: '最小二乘线性参数拟合示例（A \\ f 解析解）',
  matlab: {
    filename: 'batch_fit_demo.m',
    key: H`A = [g, ones(size(g))];             % 构造增广设计矩阵 [g, 1]
theta = A \ f;                      % 最小二乘求解斜率 a 与截距 b
pred  = A * theta;                  % 计算线性拟合预测值`,
    full: H`% 给定三组配对的退化观测灰度 g 与清晰参考灰度 f，最小二乘拟合 f ≈ a*g + b
g = [20; 40; 60];
f = [30; 50; 70];
A = [g, ones(size(g))];
theta = A \ f;                      % 最小二乘求解 [a; b]
pred  = A * theta;
disp(table(g, f, pred));
fprintf('拟合参数：斜率 a = %g，截距 b = %g\n', theta(1), theta(2));`
  }
})}

<h2 data-block-id="b-ch5-radon-heading">3. 从投影重建断层图像：Radon 变换与滤波反投影（CT 原理）*</h2>
<p data-block-id="b-ch5-radon-lead">本章完整标题常称为“图像复原与<strong>重建（Reconstruction）</strong>”——其中最具代表性的工程奇迹，正是荣获 1979 年诺贝尔生理学或医学奖的 <strong>X 射线计算机断层扫描（CT）</strong>。在不切开人体的前提下，X 射线源与探测器绕人体横截面 $f(x,y)$ 旋转扫描一圈（$\theta \in [0^\circ, 180^\circ)$），每个角度测到的只是一排穿透人体后的<strong>一维线积分衰减投影 $g(\rho, \theta)$</strong>（数学上称为 <strong>Radon 变换</strong>，把所有角度的一维投影按列拼成二维图像，点源轨迹呈正弦曲线，故称<strong>正弦图 Sinogram</strong>）：</p>
${cf('b-ch5-radon-fig','ch5-radon-fbp','CT 断层图像重建原理对比：(a) Shepp-Logan 头部组织断层模型；(b) 0°~180° Radon 投影正弦图；(c) 直接反投影引发严重低频模糊；(d) 斜坡高通滤波反投影（FBP）清晰还原断层解剖结构')}
<p data-block-id="b-ch5-radon-slice">只凭一圈一维阴影，怎么反推出内部二维截面？桥梁正是连接第四章与第五章的<strong>傅里叶中心切片定理（Fourier Slice Theorem）</strong>：<strong>截面 $f(x,y)$ 在角度 $\theta$ 下的一维投影做一维傅里叶变换，恰好等于原二维截面傅里叶频谱 $F(u,v)$ 沿角度 $\theta$ 穿过中心原点的一条径向切片！</strong></p>
<p data-block-id="b-ch5-radon-fbp">这一定理顺带解释了一个极有趣的反直觉现象：如果我们把每个方向测得的一维投影直接按原路“涂抹”回二维画布并累加（称为<strong>直接反投影 Backprojection</strong>），结果会像上图 (c) 那样糊成一团白雾！原因就在于所有角度的频谱切片全都交汇在中心原点 $(0,0)$ 附近——极坐标换到直角坐标雅可比行列式差了一个因子 $|\omega|$，导致中心低频被重复叠加了上百遍、外围高频极度稀疏（等效于给真值乘上了 $1/\sqrt{u^2+v^2}$ 低通模糊）。解决方法干净利落：<strong>在反投影之前，先在频率域给每个角度的一维投影乘上斜坡高通滤波器 $H(\omega)=|\omega|$（压低零频、按频率比例补偿高频），再反投影回空间域叠加</strong>——这就是至今仍是医院螺旋 CT 核心重建引擎的<strong>滤波反投影算法（Filtered Backprojection, FBP）</strong>！</p>
<p data-block-id="b-ch5-radon-lab-lead">在下方交互实验中，我们准备了一张<strong>真实的腹部增强 CT 横断面影像</strong>（含高密度腰椎与肋骨、亮白色的腹主动脉以及双侧肾脏、肝脏与脾脏，亦可切换至上方经典的 Shepp-Logan 头部模型）。试着把投影角度数 $K$ 从 <code>1</code> 慢慢向右推到 <code>120</code>，亲眼观察一束束一维阴影射线是如何在空间交叉叠加中一步步褪去星芒伪影、雕刻出精细脏器细节的（再切换为“未滤波直接反投影”对比白雾模糊）：</p>
`)+lab('radon-fbp-lab','真实腹部 CT 切面与 Shepp-Logan 模型的多角度逐步反投影重建实验','默认展示真实腹部增强 CT 切面；将投影角度数 K 从 1 逐步拖至 120，同步观察左图投射方向束、中图 Radon 正弦图已采集列与右图逐步凝聚清晰的断层重建结果，并可切换对比“斜坡高通滤波反投影 (FBP)”与“未滤波直接反投影”。'));
