/* 第 4 章：频率域滤波 */
'use strict';

cp('4','0','ch4-intro','频率域滤波导读','空间—频率变换闭环 · 正交分解、频谱判读与补零滤波',reading(H`
<p data-block-id="b-ch4-intro-lead">第 3 章的所有运算都直接在像素网格 $(x,y)$ 上调灰度或滑窗口，直观好懂；初学第 4 章时，许多同学心里都会冒出一个疑问：<strong>“既然空间域滑窗卷积就能做平滑和锐化，为什么还要费力气把图像变到看不见摸不着的频率域去处理？”</strong></p>
<p data-block-id="b-ch4-intro-why">不妨想两个空间域很难下手的真实场景：第一，如果整张照片被周期性的扫描横纹或摩尔纹污染，条纹铺满每一个角落，空间域的小窗口走到哪儿都分不清条纹和景物；可一旦换到频率域，整片规则条纹会自动浓缩成频谱上孤立的几颗亮星，抹掉亮星再变回来，条纹便应声消失（第 5.3 节）。第二，空间域用大尺寸核（如 $43\times 43$）做卷积要逐像素做上千次乘加，而在频率域里，<strong>繁琐的二维卷积直接变成了同位置逐元素相乘</strong>！这种“先借傅里叶变换绕道频率域按快慢筛分量，再逆变换回空间域”的思路，就是<strong>频率域滤波</strong>的核心逻辑：</p>

<figure data-block-id="b-ch4-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 166" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="空间域卷积与频率域逐点相乘的绕道等价闭环框图">
  <defs>
    <marker id="ch4-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch4-arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#8b9a92"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <!-- Left & Right Spatial Boxes -->
    <rect x="20" y="96" width="142" height="52" rx="7" fill="#ffffff" stroke="#b9c7bf" stroke-width="1.5"/>
    <text x="91" y="119" font-size="13" font-weight="600" fill="#1c3039">空间域原图 f(x, y)</text>
    <text x="91" y="137" font-size="10.5" fill="#6b7c74">补零扩展至 P × Q</text>

    <rect x="578" y="96" width="142" height="52" rx="7" fill="#ffffff" stroke="#b9c7bf" stroke-width="1.5"/>
    <text x="649" y="119" font-size="13" font-weight="600" fill="#1c3039">滤波结果 g(x, y)</text>
    <text x="649" y="137" font-size="10.5" fill="#6b7c74">取实部并裁回 M × N</text>

    <!-- Bottom direct convolution arrow -->
    <line x1="162" y1="122" x2="572" y2="122" stroke="#8b9a92" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#ch4-arr-muted)"/>
    <text x="370" y="142" font-size="11" fill="#6b7c74">第 3 章空间域直接滑动窗口卷积：(f * h)(x, y)</text>

    <!-- Top Frequency Detour -->
    <path d="M91,96 L91,42 L196,42" fill="none" stroke="#176d67" stroke-width="2" marker-end="url(#ch4-arr)"/>
    <text x="136" y="32" font-size="11" font-weight="600" fill="#176d67">2D FFT + 中心化</text>

    <rect x="202" y="16" width="136" height="52" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="270" y="39" font-size="12.5" font-weight="700" fill="#176d67">中心化频谱 F(u, v)</text>
    <text x="270" y="57" font-size="10.5" fill="#35584f">中心低频 · 外围高频</text>

    <line x1="338" y1="42" x2="394" y2="42" stroke="#176d67" stroke-width="2" marker-end="url(#ch4-arr)"/>

    <rect x="400" y="16" width="148" height="52" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="474" y="39" font-size="12.5" font-weight="700" fill="#9c4c27">逐点相乘 G = H · F</text>
    <text x="474" y="57" font-size="10.5" fill="#6e4b3a">低通平滑 / 高通提边缘</text>

    <path d="M548,42 L649,42 L649,90" fill="none" stroke="#176d67" stroke-width="2" marker-end="url(#ch4-arr)"/>
    <text x="602" y="32" font-size="11" font-weight="600" fill="#176d67">去中心化 + 2D IFFT</text>
  </g>
</svg>
<figcaption>本章核心闭环：借助二维卷积定理，将空间域复杂的滑动乘加转化为频率域直观的逐元素相乘</figcaption>
</figure>

<h2 data-block-id="b-ch4-intro-roadmap">从一维正弦波到二维图像滤波的五步阶梯</h2>
<p data-block-id="b-ch4-intro-p1">为了让没有信号处理背景的同学也能顺畅走通上面的闭环，本章没有一上来就抛二维大公式，而是拆成五级平缓的台阶：</p>
<p data-block-id="b-ch4-intro-p2"><strong>第一级：建立“正交投影”直觉与采样频谱观（<a href="#fourier-series">4.1</a>–<a href="#dft">4.2 节</a>）</strong>。4.1 节从用正弦波叠加合成方波出发，用“三维几何向量点乘求坐标”类比傅里叶系数求解，并解释空间采样为何会令频谱周期重复、采样过稀为何会引发无法事后消除的<strong>混叠（Aliasing）</strong>；4.2 节落到计算机真正执行的有限长<strong>离散傅里叶变换（DFT）</strong>与快速算法 <strong>FFT</strong>，通过四点序列手算把复数实虚部、振幅与初相位彻底算透。</p>
<p data-block-id="b-ch4-intro-p3"><strong>第二级：学会“看谱识图”（<a href="#spectrum">4.3 节</a>）</strong>。跨入二维图像后，频谱上的每一个坐标 $(u,v)$ 都对应一幅特定疏密和朝向的<strong>二维平面条纹波</strong>。理解为什么直接画 $|F|$ 只见一颗白点而必须做 $\log(1+|F|)$ 对数拉伸，为什么要用 <code>fftshift</code> 把分散在四角的低频搬到画面正中央，以及为什么<strong>幅度谱只管每种条纹有多强、相位谱才决定物体的轮廓边缘出现在哪里</strong>。</p>
<p data-block-id="b-ch4-intro-p4"><strong>第三级：打通补零规范与频域高低通滤波器（<a href="#frequency-padding">4.4</a>–<a href="#frequency-filters">4.5 节</a>）</strong>。4.4 节揭示初学者最常踩的坑——DFT 默认图像周期循环平铺，不补零直接相乘会让左右上下边缘互相“串色”，因此必须先补零隔开相邻周期；4.5 节在此基础上总结出标准的<strong>六步频域滤波流程</strong>，系统对比理想、巴特沃斯与高斯低通/高通滤波器，并反推回空间域看清“一刀切”的理想滤波器为何会激发出明暗交替的<strong>振铃波纹（Ringing）</strong>。</p>

<h2 data-block-id="b-ch4-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch4-goal-1">能用正交基内积投影解释 DFT 系数的物理意义，独立完成 4 点序列 DFT 手算以及直流分量、最高频分量的快速判读。</li>
  <li data-block-id="b-ch4-goal-2">掌握二维频谱中心化（空域乘 $(-1)^{x+y}$ 与频域 <code>fftshift</code> 二选一）、对数显示、旋转同步性以及相位谱的主导作用。</li>
  <li data-block-id="b-ch4-goal-3">理解循环卷积交叠误差的成因，能写出最小补零尺寸条件 $P \ge A+C-1,\; Q \ge B+D-1$ 及频域滤波的完整六步流程。</li>
  <li data-block-id="b-ch4-goal-4">掌握理想、巴特沃斯与高斯低通/高通传递函数的特性差异，能从空间域 $\operatorname{sinc}$ 旁瓣角度解释理想滤波器的振铃效应。</li>
</ul>

<h2 data-block-id="b-ch4-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch4-qp-list">
  <li><strong>四类傅里叶变换与采样混叠</strong>：傅里叶级数对应连续周期信号；令周期趋于无穷过渡为连续傅里叶变换；离散等间隔采样（DTFT）使原频谱以采样率 $f_s=1/\Delta T$ 周期性无穷复制，满足 $f_s \ge 2f_{\max}$ 时副本分离不混叠；DFT 则是复数域到复数域的可逆离散线性变换。<a class="qp-ref" href="#fourier-series">4.1 节</a><a class="qp-ref" href="#dft">4.2 节</a></li>
  <li><strong>一维 DFT 手算速记</strong>：$X[k]=\sum_{n=0}^{N-1} x[n]e^{-j2\pi kn/N}$，牢记欧拉公式 $e^{j\pi}=-1$ 及两个高频特例——直流分量 $X[0]=\sum x[n]$，奈奎斯特高频 $X[N/2]=\sum (-1)^n x[n]$；对 $N=4$ 序列，$k=1$ 权重依次为 $[1,-j,-1,j]$；<strong>实部（cos）与虚部（sin）共同决定幅值与相位</strong>，绝非各自单独决定。<a class="qp-ref" href="#dft">4.2 节</a></li>
  <li><strong>二维频谱核心性质</strong>：直流项 $F(0,0)=\sum\sum f(x,y)=MN\bar{f}$（非负图像通常在直流处幅值最大，而非在 $(N/2,N/2)$ 最高频处最大）；实值图像频谱具有<strong>共轭中心对称性</strong> $F(-u,-v)=F^*(u,v)$；空间旋转 $\theta_0$ 使频谱同向旋转 $\theta_0$；<strong>相位谱外观虽不直观，却承载物体位置与轮廓结构，至关重要</strong>。<a class="qp-ref" href="#spectrum">4.3 节</a></li>
  <li><strong>中心化、对数显示与功率谱防坑</strong>：偶数尺寸图像空间乘 $(-1)^{x+y}=e^{j\pi(x+y)}$ 等价于频谱沿两维各移半周期（与 <code>fftshift</code> 互换四象限同效）；可视化幅度谱须用 $\log(1+|F|)$ 压缩动态范围；功率谱定义为 $|F|^2 = \mathrm{abs}(F)^2 = \Re(F)^2+\Im(F)^2 = F\cdot F^*$，<strong>切勿错写成复数平方 <code>F.^2</code></strong>。<a class="qp-ref" href="#spectrum">4.3 节</a></li>
  <li><strong>卷积定理与补零（Zero-padding）的根本目的</strong>：空域卷积 $\leftrightarrow$ 频域相乘、空域相乘 $\leftrightarrow$ 频域卷积；频域滤波前把 $M\times N$ 图像补零扩至 $2M\times 2N$，核心目的是<strong>消除 DFT 循环卷积引起的交叠误差（Wraparound Error）</strong>，而非凑 2 的幂次；若由小空间核构造频域传递函数，须将其补零至与图像同尺寸再做 FFT。<a class="qp-ref" href="#frequency-padding">4.4 节</a></li>
  <li><strong>六步频域滤波、高低通互补与振铃效应</strong>：补零 $\to$ 中心化 FFT $\to$ 构造实值中心对称传递函数 $H(u,v)$ $\to$ 逐点相乘 $G=H\cdot F$ $\to$ 去中心化 <code>ifftshift</code> 后 <code>real(ifft2)</code> $\to$ 裁剪回 $M\times N$；高通与低通互补 $H_{\mathrm{HP}}=1-H_{\mathrm{LP}}$；<strong>理想低通（ILPF）因频域断崖截断对应空域振荡 $\operatorname{sinc}$ 旁瓣，最易产生振铃效应</strong>，高斯低通（GLPF）无振铃，巴特沃斯（BLPF）阶数越高振铃越明显。<a class="qp-ref" href="#frequency-filters">4.5 节</a></li>
</ul>
${callout('b-ch4-intro-note','编程与符号约定','本章讨论的频率域滤波器 H(u,v) 均为非负实值中心对称矩阵（只按比例缩放各频点模长，不改变相位）。编写 MATLAB / Python 代码时务必保持移位配对：正变换后用 fftshift 将零频移至中心与 H 相乘，逆变换 ifft2 前必须先调用 ifftshift 还原至四角，最后取 real 消除浮点舍入虚部并裁剪左上角 M×N 原图区域。')}
`));

cp('4','1','fourier-series','离散傅里叶变换的理论基础','傅里叶级数展开 · 连续与离散时间变换 · 采样混叠与 DFT',reading(H`
<p data-block-id="b-5594bbcb201c4425">频率域图像处理从一个奇妙又朴素的想法出发：<strong>无论一个信号看起来多么复杂曲折，能不能把它拆解成若干个简单正弦波、余弦波的叠加？</strong>如果能拆开，原本在像素网格上纠缠不清的周期条纹、柔和背景与锐利边缘，就会按“变化快慢（频率）”各就各位。本节从<strong>连续周期信号的傅里叶级数分解</strong>出发，依次过渡到连续傅里叶变换（FT）、离散时间傅里叶变换（DTFT），直至本章将广泛用于数字图像的<strong>离散傅里叶变换（DFT）</strong>。</p>
${callout('b-ch4-reading-guide','阅读路标：如何轻松跨过数学门槛？','初次接触傅里叶体系的同学不必在连续积分细节上纠结。第一遍阅读只需抓牢三个核心直觉：① 求频率系数本质上就是像三维向量求坐标一样做“正交基内积投影”；② 对连续图像做空间采样，会导致频谱周期性重复（采样太稀就会混叠）；③ 有限像素阵列最终使用的是求和形式的 DFT。')}
<h2 data-block-id="b-fourier-series-heading">1. 傅里叶级数：用平滑正弦波拼出锐利方波</h2>
<p data-block-id="b-fourier-series-intro">法国数学家傅里叶指出，任何满足基本可积条件的周期为 $T$ 的信号 $f(t)$，都可以表示为不同频率的正弦波与余弦波之和。哪怕是棱角分明、瞬间跳变的理想方波，只要把基波与更高倍频的奇次谐波一项项叠加上去，也能越来越逼近它的形状。在下方实验中拖动滑块增加谐波项数：左侧绿色曲线是累加合成波形，右侧频率域窗口中的每一根竖线代表一个参与叠加的频率分量，谱线的高度就可以直接理解为对应正弦波的幅值。</p>
${lab('fourier-series-lab','用正弦奇次谐波逐步合成方波','从 1 项谐波逐步拖到 15 项，观察左侧平台段如何逐渐变平、跳变边缘如何变陡（留意跳变角点附近始终残留约 9% 的吉布斯过冲），以及右侧频谱线的衰减规律。')}
<p data-block-id="b-fourier-series-formula-intro">数学上，周期为 $T$（基波角频率 $\omega_0 = 2\pi/T$）的信号 $f(t)$，其傅里叶级数展开形式写作：</p>
${formula('b-fourier-series-formula',H`f(t)=a_0+\sum_{k=1}^{\infty}\left[a_k\cos(k\omega_0t)+b_k\sin(k\omega_0t)\right],\qquad \omega_0=\frac{2\pi}{T}`)}
<p data-block-id="b-fourier-series-coefficients-intro">上式将 $f(t)$ 拆成了直流均值 $a_0$、各阶余弦分量（权重为 $a_k$）与各阶正弦分量（权重为 $b_k$）的总和。<strong>那么面对一条混在一起的信号曲线 $f(t)$，怎么把每个频率各自的系数 $a_k, b_k$ 单独算出来？</strong></p>
<p data-block-id="rev-20261108-projection-primer">不妨用大家最熟悉的<strong>三维几何向量</strong>打一个通透的比方：空间向量 $\mathbf{n}=(3,4,5)=3\mathbf{i}+4\mathbf{j}+5\mathbf{k}$，为什么它在 $\mathbf{i}=(1,0,0)$ 轴上的坐标恰好是 $3$？因为三个坐标轴两两垂直正交（$\mathbf{i}\cdot\mathbf{j}=\mathbf{i}\cdot\mathbf{k}=0$，且 $\mathbf{i}\cdot\mathbf{i}=1$），只要拿 $\mathbf{n}$ 和基向量 $\mathbf{i}$ 做一次<strong>点乘（对应分量相乘再相加）</strong>，$\mathbf{j}$ 和 $\mathbf{k}$ 方向自动抵消为 $0$，立刻筛出坐标 $\mathbf{n}\cdot\mathbf{i}=3$！再看离散四点小向量：令 $u=[1,1,1,1]$、$v=[1,-1,1,-1]$，逐项相乘之和为 $1-1+1-1=0$（正交），各自平方和（模长平方）均为 $4$；要分解信号 $x=[1,2,4,4]$，只需拿 $x$ 分别和 $u, v$ 逐项相乘求和再除以 $4$，便算出它在两个基上的展开系数 $(1+2+4+4)/4 = 11/4$ 与 $(1-2+4-4)/4 = -1/4$。</p>
<p data-block-id="b-fourier-series-projection">把“有限维向量的逐项相乘求和”推广到“连续函数在一个周期 $T$ 内的乘积积分”，三角恒等式保证了基函数族 $\{1, \cos(k\omega_0 t), \sin(k\omega_0 t)\}$ 在一个完整周期上同样<strong>两两正交</strong>（不同频率或正余弦相乘在一个周期内正负面积恰好完全抵消为 $0$；常数基 $1$ 的平方积分为 $T$，$\cos$ 与 $\sin$ 的平方积分为 $T/2$）。于是求傅里叶系数本质上就是<strong>把信号 $f(t)$ 向各个正余弦基信号做正交投影</strong>：</p>
${formula('b-fourier-series-coefficients',H`a_0=\frac1T\int_0^T f(t)\,dt,\qquad a_k=\frac2T\int_0^T f(t)\cos(k\omega_0t)\,dt,\qquad b_k=\frac2T\int_0^T f(t)\sin(k\omega_0t)\,dt\quad(k\ge1)`)}
${disclosure('复数与欧拉公式：把正弦和余弦合二为一',H`<p data-block-id="rev-20261108-complex-primer">每次都分开写 $\cos$ 和 $\sin$ 两串公式显得有些繁琐。借助欧拉公式 $e^{j\theta}=\cos\theta+j\sin\theta$（其中虚数单位满足 $j^2=-1$），一个复数 $R+jI$ 可以同时装下余弦与正弦两路正交分量：其模长 $\sqrt{R^2+I^2}$ 给出合成振幅，辐角 $\operatorname{atan2}(I,R)$ 给出初相位。将 $\cos\theta=(e^{j\theta}+e^{-j\theta})/2$ 与 $\sin\theta=(e^{j\theta}-e^{-j\theta})/(2j)$ 代入傅里叶级数，就能合并成极其简洁的复指数形式：$f(t)=\sum_{n=-\infty}^{\infty}c_n e^{j n\omega_0 t}$，其中复系数 $c_n=\frac{1}{T}\int_{-T/2}^{T/2}f(t)e^{-j n\omega_0 t}\,dt$（正负下标 $c_n$ 与 $c_{-n}$ 互为共轭，成对合起来正好还原一个实正弦波）。</p>`)}
<h2 data-block-id="b-fourier-transform-heading">2. 从傅里叶级数到连续傅里叶变换（FT）</h2>
<p data-block-id="b-fourier-transform-intro">现实中的一张照片并不是无限循环的周期信号，怎么把傅里叶级数推广到非周期信号？思路很巧妙：在脉冲两侧不断补零，把重复周期 $T$ 越拉越长，直至 $T\to\infty$。随着 $T$ 增大，相邻谐波的频率间隔 $\Delta\omega = 2\pi/T$ 越来越密；虽然单个级数系数 $c_k$ 因除以了 $T$ 而按比例变小，但乘上周期后的量 $T\cdot c_k$ 却始终稳稳落在同一条固定的包络曲线上——当 $T\to\infty$ 时，离散谱线最终连成一片连续的频率函数，这就是<strong>连续傅里叶变换（FT）</strong>：</p>
${formula('b-fourier-transform-formula',H`F(\omega)=\int_{-\infty}^{\infty}f(t)e^{-j\omega t}\,dt,\qquad f(t)=\frac{1}{2\pi}\int_{-\infty}^{\infty}F(\omega)e^{j\omega t}\,d\omega`)}
${lab('fourier-transform-lab','周期拉长时离散谱线如何过渡为连续傅里叶变换','拖动滑块增大两个矩形脉冲之间的补零间隔（即增大周期 T）：上图展示级数系数 cₖ，下图展示乘以 T 后的采样点 T·cₖ 如何越来越密集地铺满连续变换曲线 F(ω)。')}
<h2 data-block-id="b-dtft-heading">3. 采样对频谱做了什么？——冲激串、DTFT 与混叠</h2>
<p data-block-id="b-sampling-motivation">第二章我们知道，数字图像是对连续光场信号做<strong>空间采样</strong>获取的。为了研究数字图像的频率特性，一个绕不开的核心问题是：<strong>“每隔固定间隔采一个点”这个动作，究竟会对原信号的频谱带来什么变化？</strong>下面分四步清晰地揭开谜底：</p>
<p data-block-id="b-impulse-sampling-text"><strong>第一步（用冲激串描述采样）</strong>：单位冲激函数 $\delta(t)$ 只在 $t=0$ 处无穷窄地跃起且积分面积为 $1$，与任意信号相乘积分能精准“筛”出该时刻的函数值。用时间间隔为 $T_s$ 的无穷冲激串 $p(t)=\sum_{n=-\infty}^{\infty}\delta(t-nT_s)$ 乘以连续信号 $f(t)$，就得到了采样信号：</p>
${formula('b-sampled-signal-formula',H`f_s(t)=f(t)p(t)=\sum_{n=-\infty}^{\infty}f(nT_s)\,\delta(t-nT_s),\qquad x[n]=f(nT_s)`)}
<p data-block-id="b-impulse-transform-text"><strong>第二步（冲激串自身的傅里叶变换）</strong>：数学上可以证明，时间间隔为 $T_s$ 的周期冲激串，其傅里叶变换在频率域<strong>依然是一串等间隔的冲激串</strong>，且频率间隔恰好是采样率 $f_s = 1/T_s$（若用角频率表示则为 $\Omega_s = 2\pi/T_s$）：</p>
${formula('b-impulse-transform-formula',H`\mathcal F\{\delta(t)\}=1,\qquad P(\Omega)=\mathcal F\{p(t)\}=\frac{2\pi}{T_s}\sum_{m=-\infty}^{\infty}\delta(\Omega-m\Omega_s)`)}
<p data-block-id="b-sampling-convolution-text"><strong>第三步（借助卷积定理架桥）</strong>：傅里叶分析中有一条极其重要的<strong>卷积定理</strong>（4.4 节将在二维图像上专门运用它）：空间/时间域的卷积对应频率域的逐点相乘；对称地，<strong>时间域的逐点相乘对应频率域的卷积</strong>：</p>
${formula('b-sampling-convolution-formula',H`\mathcal F\{f*h\}=F(\Omega)H(\Omega),\qquad \mathcal F\{f\cdot p\}=\frac{1}{2\pi}\big(F*P\big)(\Omega)`)}
<p data-block-id="b-spectrum-copies-text"><strong>第四步（得出核心结论：频谱的无穷周期复制！）</strong>：因为采样 $f_s = f\cdot p$ 是时域相乘，它的频谱 $F_s(\Omega)$ 就是原信号频谱 $F(\Omega)$ 与频域冲激串 $P(\Omega)$ 做卷积。而任何函数与一个平移冲激 $\delta(\Omega - m\Omega_s)$ 做卷积，效果就是把该函数原封不动地搬移到 $m\Omega_s$ 处！于是，<strong>离散采样后的频谱，变成了原连续频谱每隔采样率 $f_s$（或角频率 $\Omega_s$）无限重复排列的周期拷贝</strong>：</p>
${formula('b-spectrum-copies-formula',H`F_s(\Omega)=\frac{1}{T_s}\sum_{m=-\infty}^{\infty}F(\Omega-m\Omega_s),\qquad X(e^{j\omega})=\sum_{n=-\infty}^{\infty}x[n]e^{-j\omega n}`)}
<p data-block-id="b-dtft-sampling-intro">上式右端直接写成离散样本 $x[n]$ 的求和，就是<strong>离散时间傅里叶变换（DTFT）</strong>，它的频率变量连续但频谱以 $2\pi$（对应物理频率 $f_s$）为周期无限循环。这幅“周期拷贝图景”瞬间解释了第二章采样不足造成的锯齿与摩尔纹：设原信号包含的最高频率为 $\mu_{\max}$，如果采样率足够高（$f_s > 2\mu_{\max}$，即著名的<strong>奈奎斯特采样定理</strong>），各个三角形频谱副本之间井水不犯河水，总能用低通滤波器完美还原原信号；一旦采样太稀疏导致 $f_s < 2\mu_{\max}$，相邻频谱副本的尾巴就会互相交叠相加——高频细节伪装成虚假的低频波纹混了进来，这就是无法事后挽回的<strong>混叠（Aliasing）</strong>！在下方实验中拖动采样率滑块即可亲眼看到副本分离与重叠交错的过程：</p>
${lab('dtft-sampling-lab','采样率、周期频谱副本与混叠（奈奎斯特准则）','将采样率 fₛ 从 8 慢慢调小到 4（小于三角频谱半宽 3 的两倍 6），观察右图相邻周期副本是如何撞在一起发生重叠变形（粉红色高亮区即混叠区）的。')}
<h2 data-block-id="b-dft-meaning-heading">4. 终点站：适合计算机数组计算的离散傅里叶变换（DFT）</h2>
<p data-block-id="b-dft-meaning-intro">DTFT 虽然处理了离散样本，但它的频率变量 $\omega$ 依然是连续实数，而且求和上下限是无穷大。实际处理一幅有限尺寸的数字图像时，我们手头只有有限个样本 $x[0], x[1], \ldots, x[N-1]$。在它的一个 $2\pi$ 频谱周期内均匀地采出 $N$ 个离散频率点 $\omega_k = 2\pi k/N$（$k=0, 1, \ldots, N-1$），就得到了输入是 $N$ 个数、输出也是 $N$ 个复数的<strong>离散傅里叶变换（DFT）</strong>：</p>
${formula('b-dft-sampling-formula',H`X[k]=\sum_{n=0}^{N-1}x[n]e^{-j2\pi kn/N},\qquad k=0,1,\ldots,N-1`)}
${table('rev-20261108-transform-map',['傅里叶家族成员','时域 / 空域信号特征','频域频谱特征（对称规律：周期 ↔ 离散）'],[['傅里叶级数（FS）','连续、以 T 为周期重复','离散谱线（非周期）'],['连续傅里叶变换（FT）','连续、非周期','连续频率函数（非周期）'],['离散时间傅里叶变换（DTFT）','离散序列、非周期','连续频率函数、以采样率（2π）为周期重复'],['离散傅里叶变换（DFT）','有限 N 点离散序列（隐含周期 N）','有限 N 点离散频谱（隐含周期 N，可直接编程计算）']])}
<p data-block-id="b-dft-meaning-conclusion">留意上表中那条美妙的对偶律：“<strong>一域周期，则另一域离散；一域离散，则另一域周期</strong>”。既然 DFT 在时域和频域都是离散的，它其实在数学上默认把有限的 $N$ 点序列（或 $M\times N$ 图像）看成首尾相接无限循环的一个周期——记住这个小小的伏笔，4.4 节图像频域滤波为什么要“补零”就全靠它来解释！</p>
`));

cp('4','2','dft','离散傅里叶变换的意义','正交内积投影 · 复数实虚部与相位 · 四点手算与快速算法 FFT',reading(H`
<p data-block-id="b-968dd109fe144d31">上一节从连续信号一路推到了 DFT 求和公式，但很多同学第一次盯着 $X[k]=\sum_{n=0}^{N-1}x[n]e^{-j2\pi kn/N}$ 看时，心里还是难免犯嘀咕：这串复指数乘来加去，到底是怎样像变魔术一样把混在一起的波形拆分开的？不妨换上“纯离散正交投影”的视角，用一组看得见摸得着的 100 点波形把它的底牌彻底掀开。</p>
<h2 data-block-id="b-7c03481e85b44d2e">1. 把混在一起的三条波形重新“筛”出来</h2>
<p data-block-id="b-4923a5d9d1cf4c9f">把三个频率、振幅和初相各不相同的正余弦波加在一起，生成一条长度为 $N=100$ 的离散信号序列 $x[n]$：</p>
${formula('b-8501580005b340e3',H`x[n]=\underbrace{\cos\!\left(\frac{2\pi\cdot 2n}{100}+\frac{\pi}{3}\right)}_{\text{每 100 点震荡 2 周}}+\underbrace{2\sin\!\left(\frac{2\pi\cdot 4n}{100}\right)}_{\text{每 100 点震荡 4 周}}+\underbrace{0.5\cos\!\left(\frac{2\pi\cdot 5n}{100}\right)}_{\text{每 100 点震荡 5 周}},\quad n=0,1,\ldots,99`)}
<p data-block-id="b-a7fca874401f4fd1">单看合成后的波形曲线 $x[n]$，肉眼已经很难认出里面藏着哪几个频率。现在我们派出两支“探测波”去扫描第 $k$ 号频率（即在 100 个采样点内恰好完整震荡 $k$ 个周期的波）：一支是余弦基 $\cos(2\pi kn/100)$，另一支是负正弦基 $-\sin(2\pi kn/100)$。把 $x[n]$ 与这两支探测波逐点相乘，再把 100 个乘积全部加起来，就分别得到了 $X[k]$ 的实部和虚部：</p>
${formula('b-ac7510a3c95f44ab',H`\operatorname{Re}X[k]=\sum_{n=0}^{99}x[n]\cos\!\left(\frac{2\pi kn}{100}\right),\qquad\operatorname{Im}X[k]=\sum_{n=0}^{99}x[n]\left[-\sin\!\left(\frac{2\pi kn}{100}\right)\right]`)}
<p data-block-id="rev-20261108-dft-observe">在下面的交互实验室里，先选信号中真实存在的频率 $k=2$、$k=4$、$k=5$，再故意选一个信号里根本没有的频率 $k=3$，对比乘积曲线的正负面积抵消情况与最终累加和：</p>`)+lab('projection-lab','100 点三分量信号的逐频率投影探测','切换频率下标 k = 2、3、4、5（或拖动步进观察逐项累加），对比存在该频率时乘积偏向正/负一侧累积出大数值，而 k = 3 不匹配时正负波瓣精准抵消为 0 的现象。')+reading(H`
<h2 data-block-id="b-dft-projection-heading">2. 正式读懂 DFT 与 IDFT 公式</h2>
<p data-block-id="b-dft-formula-intro">用欧拉公式 $\cos\theta - j\sin\theta = e^{-j\theta}$ 把刚才的余弦求和（实部）与负正弦求和（虚部）拼成一个复数，离散傅里叶正变换（DFT）与逆变换（IDFT）的公式便水到渠成：</p>
${formula('b-d38ce5766ff3493e',H`X[k]=\sum_{n=0}^{N-1}x[n]e^{-j2\pi kn/N},\qquad x[n]=\frac1N\sum_{k=0}^{N-1}X[k]e^{j2\pi kn/N}`)}
<p data-block-id="b-a16f6286a2fd42dc">在正变换中，$n$ 是输入样本的位置下标，$k$ 是正在探测的<strong>频率</strong>下标（表示在全长 $N$ 个点内震荡 $k$ 周）。尽管这个公式乍看符号繁多，但仔细观察就会发现：一旦序列长度 $N$ 和当前要计算的频率点 $k$ 固定下来，随着 $n=0,1,\ldots,N-1$ 变化算出的那一串复指数 $e^{-j2\pi kn/N}$，不过是一组均匀分布在<strong>复平面单位圆</strong>上的固定权重系数，拿它们和输入序列 $x[n]$ 做一次内积点乘，就得到了 $X[k]$。写成 MATLAB 代码其实只有短短三四行：</p>
${codeExample('b-code-dft-core', {
  title: '按定义直接计算单个频率点 X[k] 与内置 FFT 对照',
  matlab: {
    filename: 'dft_definition_vs_fft.m',
    key: H`N = numel(x);
n = 0:N-1;
k = 2;                         % 指定要探测的频率下标 k
basis = exp(-1j*2*pi*k*n/N);   % 单位圆上的复指数基向量
Xk = sum(x .* basis);          % 逐项相乘再求和（内积投影）`,
    full: H`% ===== 输入 4 点测试序列 =====
x = [1, 2, 4, 4];
N = numel(x);
n = 0:N-1;

% ===== 1. 按求和定义逐项计算 DFT =====
X_by_definition = zeros(1, N);
for k = 0:N-1
    basis = exp(-1j*2*pi*k*n/N);
    X_by_definition(k+1) = sum(x .* basis);
end

% ===== 2. 调用快速傅里叶变换 FFT =====
X = fft(x);

% ===== 3. 按求和定义逐项计算 IDFT =====
x_by_definition = zeros(1, N);
for n0 = 0:N-1
    basis = exp(1j*2*pi*(0:N-1)*n0/N);
    x_by_definition(n0+1) = sum(X .* basis) / N;
end

% ===== 4. 调用 IFFT 恢复原序列并核对数值误差 =====
x_recovered = ifft(X);
fprintf('DFT 定义与 fft 的最大差异：%.3g\n', max(abs(X_by_definition - X)));
fprintf('IDFT 定义与 ifft 的最大差异：%.3g\n', max(abs(x_by_definition - x_recovered)));`,
    env: '基础 MATLAB 即可运行：可见定义求和与内置 fft 的差异在 10⁻¹⁵ 机器精度量级。',
    note: '把 k 从 0 循环到 N−1，就算出了全部 N 个 DFT 系数，结果与内置 fft(x) 完全一致。'
  },
  python: {
    filename: 'dft_definition_vs_fft.py',
    env: '仅依赖 numpy：pip install numpy',
    key: H`N = len(x)
n = np.arange(N)
k = 2                                   # 指定要探测的频率下标 k
basis = np.exp(-1j * 2 * np.pi * k * n / N)
Xk = np.sum(x * basis)                  # 复指数基向量内积投影`,
    full: H`import numpy as np

x = np.array([1, 2, 4, 4], dtype=float)
N = len(x)
n = np.arange(N)

# 1. 按求和定义逐项计算 DFT
X_by_def = np.array([np.sum(x * np.exp(-1j * 2 * np.pi * k * n / N)) for k in range(N)])

# 2. 调用 NumPy 快速傅里叶变换
X_fft = np.fft.fft(x)

# 3. 按求和定义逐项计算 IDFT 并与 np.fft.ifft 核对
k_idx = np.arange(N)
x_by_def = np.array([np.sum(X_fft * np.exp(1j * 2 * np.pi * k_idx * n0 / N)) / N for n0 in range(N)])
x_ifft = np.fft.ifft(X_fft)

for k in range(N):
    print(f'k={k}: X[k] = {X_by_def[k]:.4f}, |X[k]| = {np.abs(X_by_def[k]):.4f}')
print('DFT 定义与 np.fft.fft 最大差异:', np.max(np.abs(X_by_def - X_fft)))
print('IDFT 定义与 np.fft.ifft 最大差异:', np.max(np.abs(x_by_def - x_ifft)))`,
    note: 'NumPy 的 np.fft.fft / ifft 与教材及 MATLAB 采用完全一致的正逆变换归一化约定（1/N 放在逆变换前）。'
  }
})}

<h2 data-block-id="b-23e5c12c924c47d2">3. 为什么必须同时保留正弦虚部？（相位与共轭对称）</h2>
<p data-block-id="b-b7749d80daf34954">这里顺便回答一个关键疑问：如果只拿余弦波 $\cos(2\pi kn/N)$ 去投影，遇到像分量 2 那样纯正弦的 $2\sin(2\pi\cdot 4n/100)$，一乘一加居然等于 $0$，整条波就漏检了！哪怕是对带初相 $\pi/3$ 的分量 1，只看余弦投影也无从得知波形左右平移了多少角度。唯有让余弦（实部）和负正弦（虚部）配成复数协同工作，才能完整锁定该频率分量的<strong>振幅 $A_k$</strong> 与<strong>初相位 $\phi_k$</strong>。</p>
<p data-block-id="b-70e8d926077d48d0">同时，对于任何实数值序列 $x[n]$，根据 $\cos(-x)=\cos x$、$\sin(-x)=-\sin x$，第 $k$ 号频点与第 $N-k$ 号频点必然满足<strong>共轭对称性</strong> $X[N-k] = X^*[k]$（模长相等、虚部反号）。它们在逆变换中一正一负成对叠加，虚部正好互相抵消，合力拼回原来的那一个实正弦波。因此在除直流 $k=0$（以及偶数长度中点 $k=N/2$）外的一般整数频率处，单边复系数模长 $|X[k]|$ 与原实余弦振幅 $A_k$ 的换算关系为：</p>
${formula('b-d48f3ae2f56440a9',H`A_k=\frac{2}{N}|X[k]|,\qquad \phi_k=\operatorname{atan2}\big(\operatorname{Im}X[k],\operatorname{Re}X[k]\big)\qquad(1\le k < N/2)`)}
<p data-block-id="b-f79834df6b444fe0">拿上面 100 点实验算出的数值一核对立刻严丝合缝：$X[2]=25+j25\sqrt{3}$（与共轭伙伴 $X[98]=25-j25\sqrt{3}$ 配对），模长 $|X[2]|=50$，代入 $2\times 50/100 = 1$，相位 $\operatorname{atan2}(25\sqrt{3}, 25)=\pi/3$；$X[4]=-j100$，振幅 $2\times 100/100=2$，相位 $-\pi/2$（即 $\cos(\theta-\pi/2)=\sin\theta$）；$X[5]=25$，振幅 $2\times 25/100=0.5$，相位 $0$——三个隐藏分量的振幅和初相分毫不差地全部还原！</p>

<h2 data-block-id="b-one-dft-heading">4. 动手算一道题：四点序列的 DFT</h2>
<p data-block-id="rev-20261108-dft-fourpoint">检验自己是否真懂了 DFT 公式，最好的办法就是亲手算一次四点序列 $x=[1, 2, 4, 4]$（$N=4$）。由于 $N=4$ 时单位圆四等分点恰好是最好算的 $1, -j, -1, j$（分别对应角度 $0, -\pi/2, -\pi, -3\pi/2$）：</p>
<ul>
<li data-block-id="b-4pt-k0">当 $k=0$（直流分量）时，四个权重全是 $e^0 = 1$，直接把样本加起来：$X[0] = 1 + 2 + 4 + 4 = 11$；</li>
<li data-block-id="b-4pt-k1">当 $k=1$ 时，权重依次转 $90^\circ$ 取 $1, -j, -1, j$，逐项相乘相加：$X[1] = 1(1) + 2(-j) + 4(-1) + 4(j) = -3 + 2j$。</li>
</ul>
<p data-block-id="b-one-dft-intro">剩下的 $X[2]$ 和 $X[3]$ 是多少（别忘了还可以直接用共轭对称性秒出 $X[3]=X^*[1]$！）？先独立动笔写出完整结果，再点击下方按钮展开核对：</p>
${exercise('dft-4pt', {
  badge: '手算推演题',
  title: '四点离散序列 x = [1, 2, 4, 4] 的 DFT 完整手算与逆变换核对',
  prompt: H`
    <p>对长度 $N = 4$ 的实序列 $x = [1, 2, 4, 4]$，按一维 DFT 正变换公式：</p>
    ${formula('b-ex-dft4-eq', H`X[k] = \sum_{n=0}^{3} x[n]\,e^{-j2\pi kn/4},\qquad k = 0, 1, 2, 3`)}
    <p>试分别写出 $X[0],\, X[1],\, X[2],\, X[3]$ 的复数值及对应的幅值 $|X[k]|$，并检验 $\frac{1}{4}\sum_{k=0}^{3} X[k]$ 是否还原首项 $x[0]=1$。</p>
  `,
  hint: '当 k = 2 时，旋转因子 e^{−jπn} = (−1)ⁿ 依次为 [1, −1, 1, −1]；当 k = 3 时，既可代入 [1, j, −1, −j]，也可直接用实序列共轭对称 X[4−1] = X*[1]。',
  answer: H`
    <p><strong>解：</strong>将 $N=4$ 时各频点在单位圆上的旋转因子逐项代入求和：</p>
    <ul>
      <li>$k=0$（权重 $[1, 1, 1, 1]$）：$X[0] = 1 + 2 + 4 + 4 = 11$；</li>
      <li>$k=1$（权重 $[1, -j, -1, j]$）：$X[1] = 1 - 2j - 4 + 4j = -3 + 2j$，幅值 $|X[1]| = \sqrt{(-3)^2 + 2^2} = \sqrt{13} \approx 3.606$；</li>
      <li>$k=2$（奈奎斯特交替权重 $[1, -1, 1, -1]$）：$X[2] = 1 - 2 + 4 - 4 = -1$，幅值 $|X[2]| = 1$；</li>
      <li>$k=3$（权重 $[1, j, -1, -j]$，或由共轭对称 $X[3] = X^*[1]$）：$X[3] = 1 + 2j - 4 - 4j = -3 - 2j$，幅值 $|X[3]| = \sqrt{13} \approx 3.606$。</li>
    </ul>
    ${table('b-ex-dft4-table', ['频率下标 k', '旋转因子序列 e^{−jπkn/2}', '复系数 X[k]', '幅值 |X[k]|'], [
      ['0（直流）', '[1, 1, 1, 1]', '11', '11'],
      ['1（基频）', '[1, −j, −1, j]', '−3 + 2j', '√13 ≈ 3.606'],
      ['2（最高频）', '[1, −1, 1, −1]', '−1', '1'],
      ['3（共轭负基频）', '[1, j, −1, −j]', '−3 − 2j', '√13 ≈ 3.606']
    ])}
    <p><strong>IDFT 首项核验：</strong>当 $n=0$ 时逆变换所有旋转因子均为 $1$，故 $x[0] = \frac{1}{4}(X[0]+X[1]+X[2]+X[3]) = \frac{1}{4}(11 - 3 + 2j - 1 - 3 - 2j) = \frac{4}{4} = 1$，虚部精准抵消，与原序列首项严丝合缝。</p>
  `
})}
<p data-block-id="b-ch4-mental-dft-lead">你可能不相信，一些特殊情况下的 DFT 可以直接口算——哪怕序列长度扩展到 8 点甚至更长，只要抓住直流项（$k=0$）与最高频奈奎斯特项（$k=N/2$）在单位圆上的特殊旋转因子，完全不用列任何三角函数就能一秒心算出来。试试下面这道题：</p>
${quiz('dft-8pt-mental','给定长度为 N = 8 的整数序列 x = [3, 1, 4, 2, 5, 1, 2, 2]，试直接口算它的直流分量 X[0] 与最高频分量 X[4] 分别是多少？',['X[0] = 20，X[4] = 8','X[0] = 20，X[4] = -8','X[0] = 10，X[4] = 8 - 2j','X[0] = 20，X[4] = 4'],0,'口算规律：① 当 k = 0 时，旋转因子恒为 e⁰ = 1，故 X[0] 就是全部 8 项直接求和：3+1+4+2+5+1+2+2 = 20；② 当 k = N/2 = 4 时，旋转因子为 e^{−j2π·4n/8} = e^{−jπn} = (−1)ⁿ，即交替正负的 [1, −1, 1, −1, 1, −1, 1, −1]，完全没有虚部！只需把相邻两项两两相减再相加：(3−1)+(4−2)+(5−1)+(2−2) = 2+2+4+0 = 8。')}

<h2 data-block-id="b-f6a03fe851fd48f3">5. 快速傅里叶变换（FFT）：化 $O(N^2)$ 为 $O(N\log_2 N)$ 的分治巧思</h2>
<p data-block-id="b-fda6dd4969f64595">按定义直接算 $N$ 点 DFT 相当于用一个 $N\times N$ 的复数矩阵乘列向量，需要做 $N^2$ 次复数乘法。对于一幅 $1024\times 1024$（一百万像素）的图像，直接二维按定义算需要上万亿次运算！1965 年库利与图基（Cooley–Tukey）普及的<strong>快速傅里叶变换（FFT）</strong>利用复指数旋转因子 $W_N = e^{-j2\pi/N}$ 的周期对称性（如 $W_N^{k+N/2} = -W_N^k$ 且 $W_N^2 = W_{N/2}$），把长度为 $N$ 的序列拆成<strong>偶数下标子序列 $E[k]$</strong> 和<strong>奇数下标子序列 $O[k]$</strong> 两半，算出两个 $N/2$ 点变换后只需一加一减（蝶形运算）就能拼出全部 $N$ 个结果：</p>
${formula('b-75196c2178cc47e1',H`X[k]=E[k]+W_N^k\,O[k],\qquad X[k+N/2]=E[k]-W_N^k\,O[k],\qquad W_N=e^{-j2\pi/N}`)}
<p data-block-id="b-0a9a5f552ecc406b">当 $N=2^p$ 时层层递归对半拆分，总运算量骤降为 $O(N\log_2 N)$。记住一句话就够了：<strong>FFT 并不是一种新的变换，它只是把同一个 DFT 算得快了成千上万倍的聪明算法</strong>，正是它让频率域图像处理真正走进了实用工程。</p>
${quiz('dft-dc','对于四点实序列 x = [1, 2, 4, 4]，在本教材正变换公式下，直流项 X[0] 与序列算术均值分别是多少？',['11 与 11','11 与 2.75','2.75 与 11'],1,'k = 0 时所有复指数基均为 1，故 X[0] 等于全部样本之和 1+2+4+4 = 11；除以序列长度 N = 4 即得平均灰度 2.75（这正是逆变换公式前面有系数 1/N 的原因）。')}
`));

cp('4',"3","spectrum","二维 DFT 与频谱解释","二维平面波基函数 · 对数谱与中心化 · 相位主导性与频域水印",H`<div class="spectrum-reading">
<p data-block-id="b-efca548e8cb244d6">掌握了一维序列向正弦波的投影，跨入二维图像可谓顺理成章：设图像高 $M$ 行、宽 $N$ 列（列坐标 $x=0,\ldots,N-1$，行坐标 $y=0,\ldots,M-1$），<strong>二维离散傅里叶变换（2D DFT）及其逆变换（2D IDFT）</strong>只需把指数里的相位扩展为横向与纵向之和：</p>
<div data-block-kind="formula" class="formula" data-block-id="b-d7da7e1c29a54c7f">\[F[u,v]=\sum_{x=0}^{N-1}\sum_{y=0}^{M-1}f[x,y]\,e^{-j2\pi(ux/N+vy/M)}\]</div>
<div data-block-kind="formula" class="formula" data-block-id="b-6779420f8c1c413b">\[f[x,y]=\frac1{MN}\sum_{u=0}^{N-1}\sum_{v=0}^{M-1}F[u,v]\,e^{j2\pi(ux/N+vy/M)}\]<div class="equation-note">u = 0, …, N−1 为横向频率下标，v = 0, …, M−1 为纵向频率下标。因为 e^{−j2π(ux/N+vy/M)} = e^{−j2πux/N}·e^{−j2πvy/M} 可分离，二维 FFT 只需先对每一行做一维 FFT，再对所得结果的每一列做一维 FFT 即可完成。</div></div>

<h2 data-block-id="b-spectrum-basis-heading">1. 频谱上的一个点 $(u,v)$，在图像空间里究竟长什么样？</h2>
<p data-block-id="b-spectrum-basis-description">这是读懂图像频谱最关键的一步：<strong>频谱矩阵 $F[u,v]$ 里某一个坐标 $(u,v)$ 上的数字，绝不是原图 $(u,v)$ 那个位置的像素亮度，而是代表整幅图像里含有多少“$(u,v)$ 号二维平面条纹波”！</strong>取二维基函数的实部来看：</p>
<div data-block-kind="formula" class="formula" data-block-id="b-spectrum-real-basis">\[B_{u,v}[x,y]=\cos\!\left[2\pi\left(\frac{ux}{N}+\frac{vy}{M}\right)\right]\]</div>
<p data-block-id="rev-20261108-basis-observe">一维正弦波只有变化快慢之分，而二维平面波既有<strong>疏密快慢</strong>，又有<strong>倾斜方向</strong>：当 $(u,v)=(2,0)$ 时，相位只随横坐标 $x$ 变化、与 $y$ 无关，画出来是左右明暗交替的<strong>竖直条纹</strong>；当 $(u,v)=(0,2)$ 时，则是上下交替的<strong>水平条纹</strong>；当 $u, v$ 同时非零时，就形成斜向条纹，且<strong>频率向量 $(u/N, v/M)$ 所指的方向，恰好垂直于等亮度条纹的延伸方向（即指向明暗起伏最剧烈的法线方向）</strong>。在下方 $80\times 60$ 网格实验里亲手拖动频点 $(u,v)$ 看一看：</p>
${lab("basis2d-lab","二维频率点 (u, v) 与对应的平面条纹基函数","在左图频率平面上直接拖动圆点（或点击预设按钮），观察右图对应的二维余弦条纹是如何随 (u, v) 改变方向与疏密的。")}

<h2 data-block-id="b-8657824c29ac490d">2. 幅度谱、相位谱与对数显示（为什么直接画 $|F|$ 一片漆黑？）</h2>
<p data-block-id="b-90114c76c9a24910">实数图像 $f[x,y]$ 经过二维 DFT 后，得到的是同样大小 $M\times N$ 的<strong>复数矩阵</strong> $F[u,v]=R[u,v]+jI[u,v]$。我们定义它的<strong>幅度谱</strong> $|F[u,v]|=\sqrt{R^2+I^2}$、<strong>功率谱</strong> $P[u,v]=|F[u,v]|^2$，以及<strong>相位谱</strong> $\phi[u,v]=\operatorname{atan2}(I,R)$。</p>
<p data-block-id="b-841f5af3b7b34a13">留意零频率点 $(u,v)=(0,0)$：代入公式得 $F[0,0]=\sum_{x,y}f[x,y]=MN\bar{f}$，它是全图所有非负像素灰度加起来的总和（直流分量 DC），数值动辄几十万甚至上百万，比周围带正负抵消的高频系数高出三四个数量级！如果直接把 $|F|$ 线性映射到 <code>0–255</code> 显示，除了直流那一个白点，其余几万个频点全被压成了 <code>0</code>（纯黑）。因此观察频谱时几乎总会套用第三章学过的<strong>对数变换 $\log(1+|F[u,v]|)$</strong>，把微弱的高频结构清晰地托举出来：</p>
${lab("magnitude2d-lab","幅度谱的线性显示 vs. 对数显示","点击按钮切换 |F| 与 ln(1 + |F|)，对比未取对数时几乎全黑的画面与取对数后浮现出的丰富频谱纹理及直方图分布。")}

<h2 data-block-id="b-spectrum-shift-heading">3. 频谱中心化（<code>fftshift</code>）与三类典型图像的频谱长相</h2>
<p data-block-id="b-1083d07fda464dad">实际编程时有一个极易踩坑的细节：<strong>直接调用 <code>fft2(I)</code> 算出的原始频谱矩阵，低频在哪里？</strong>由于 DFT 的周期性（$u=N-1$ 等价于负低频 $u=-1$），未移位的原始矩阵中<strong>低频分散在四个角落，矩阵正中央反而是最高频</strong>！为了方便人眼观察和按圆环设计滤波器，我们用 <code>fftshift</code> 把矩阵四个象限对角互换（数学上也等价于变换前先把原图乘上棋盘符号因子 $(-1)^{x+y}$），把零频率 $F[0,0]$ 移到画面正中心——中心越往外，空间变化频率就越高。</p>
<p data-block-id="b-spectrum-examples">把零频移到中心并取对数后，我们就能像看 X 光片一样“看谱识图”了。对照下面三组具有代表性的自然与建筑图像，仔细体会空间结构与频谱亮纹的一一对应：</p>
<div class="spectrum-gallery">
<h3 data-block-id="b-spectrum-aurora-title">案例一：柔和渐变的极光（能量高度聚拢在中心低频）</h3><div class="image-triple">
<figure class="reading-figure" data-block-id="b-spectrum-aurora-color"><img data-asset="sp-aurora-color" alt="极光彩色原图"><figcaption>极光彩色原图</figcaption></figure>
<figure class="reading-figure" data-block-id="b-spectrum-aurora-gray"><img data-asset="sp-aurora-gray" alt="极光灰度图"><figcaption>灰度图（大片平缓明暗过渡）</figcaption></figure>
<figure class="reading-figure" data-block-id="b-spectrum-aurora-spectrum"><img data-asset="sp-aurora-spectrum" alt="极光中心化对数幅度谱"><figcaption>中心化对数幅度谱（亮区紧聚中心）</figcaption></figure></div>
<h3 data-block-id="b-spectrum-building-title">案例二：棱角分明的现代建筑（横竖边缘激发出明亮十字谱线）</h3><div class="image-triple">
<figure class="reading-figure" data-block-id="b-spectrum-building-color"><img data-asset="sp-building-color" alt="建筑彩色原图"><figcaption>建筑彩色原图</figcaption></figure>
<figure class="reading-figure" data-block-id="b-d6eaeac254464c2c"><img data-asset="sp-building-gray" alt="建筑灰度原图"><figcaption>灰度图（密集水平与垂直窗框）</figcaption></figure>
<figure class="reading-figure" data-block-id="b-49364bffbc9e4d22"><img data-asset="sp-building-spectrum" alt="建筑中心化对数幅度谱"><figcaption>中心化对数幅度谱（显著横纵十字亮带）</figcaption></figure></div>
<h3 data-block-id="b-spectrum-noise-title">案例三：粗糙颗粒柏油路（细碎高频能量均匀弥散至全谱）</h3><div class="image-triple">
<figure class="reading-figure" data-block-id="b-spectrum-noise-image"><img data-asset="sp-noise" alt="柏油路原图"><figcaption>柏油路原图</figcaption></figure>
<figure class="reading-figure" data-block-id="b-spectrum-noise-spectrum"><img data-asset="sp-noise-spectrum" alt="柏油路中心化对数幅度谱"><figcaption>中心化对数幅度谱（外围高频广泛分布）</figcaption></figure>
<figure class="reading-figure" data-block-id="b-spectrum-noise-detail"><img data-asset="sp-noise-detail" alt="柏油路局部放大图"><figcaption>局部放大可见密集随机砂砾</figcaption></figure></div></div>
${lab("spectrum-upload-lab","动手查看任意图像的中心化频谱","既可切换内置的四类典型图像，也可点击“本机图片”读取你电脑里的一张照片（纯本地浏览器计算），观察它的边缘走向如何反映在频谱亮线上。")}

<h2 data-block-id="b-431f6754feb84e9a">4. 二维 DFT 的核心性质：平移、旋转与“相位的决定性作用”</h2>
<ul>
<li data-block-id="b-spectrum-property-linear"><strong>线性、可分离性与周期性</strong>：加权和的变换等于变换的加权和；二维变换可拆成先逐行、再逐列的一维变换；且空域与频域矩阵均默认以 $N, M$ 为周期向全平面循环平铺。</li>
<li><span data-block-id="b-111cce1ce56a4c51"><strong>中心共轭对称性</strong>：实图像的频谱满足 $F[-u,-v]=F^*[u,v]$，即关于中心原点对称的两个频点<strong>幅度完全相等、相位互为相反数</strong>。这就是为什么你看到的所有实图像幅度谱永远是中心对称的，也决定了后续设计频域滤波器（尤其是第五章陷波器）时必须成对对称操作，才能保证反变换回来的图像没有虚部。</span></li>
<li><span data-block-id="b-spectrum-property-translation"><strong>平移性质（移位只改相位、不改幅度）</strong>：将图像在周期画布上平移 $(\Delta x, \Delta y)$，频谱只乘上一个线性相位因子，<strong>幅度谱 $|F(u,v)|$ 纹丝不动</strong>！这从反面提醒我们：<strong>物体在画面里的空间位置信息，主要编码在相位谱里！</strong></span>${formula('b-spectrum-translation-formula',H`f[x-\Delta x,y-\Delta y]\quad\Longleftrightarrow\quad F[u,v]\,e^{-j2\pi(u\Delta x/N+v\Delta y/M)}`)}</li>
<li><span data-block-id="b-spectrum-property-rotation"><strong>旋转性质（空域转多少度，频谱就同步转多少度）</strong>：把原图旋转角度 $\theta_0$，图像中边缘的法线方向随之旋转 $\theta_0$，对应的频谱亮线也会绕中心旋转完全相同的角度 $\theta_0$。</span>${formula('b-spectrum-rotation-formula',H`f(r,\theta+\theta_0)\quad\Longleftrightarrow\quad F(\omega,\varphi+\theta_0)`)}</li>
</ul>
<p data-block-id="iq-20261108-phase-link">在下面两个连续实验中，先按住原图拖动体验“循环平移时幅度谱稳如泰山、相位谱条纹飞速流转”，并点开里面的<strong>“探究：幅度谱完全不变、只扰乱相位”</strong>（哪怕保留原图 100% 精确的幅度谱，只要把相位打乱，高楼大厦也会瞬间瓦解！）；随后在第二个实验中旋转图像，观察频谱亮十字如何跟着一起旋转：</p>
${lab("spectrum-shift-lab","实验 A：循环平移与相位信息的重要性","在左上“处理用原图”上按住鼠标拖动平移，点击“显示相位谱”对比幅度与相位的变化；强烈推荐点开底部“探究：幅度谱不变，图像还能认出来吗？”拖动相位扰动滑块。")}
${lab("spectrum-rotate-lab","实验 B：图像旋转与频谱同步旋转","拖动旋转角度滑块，观察建筑边缘倾斜时，幅度谱中的十字亮线是如何以相同角度同步旋转的。")}

<h2 data-block-id="b-spectrum-reconstruction-heading">5. 用频率条纹一层层“拼”回原图 & 频域数字水印</h2>
<p data-block-id="b-reconstruction-intro">既然正变换是把图像拆成几万对不同方向和疏密的二维条纹波，那么逆变换（IDFT）就是把这些条纹波按各自的幅度和相位一层层叠回画布上。按照幅度从大到小的顺序，在下方实验中点击“下一组”，亲眼看着一幅模糊云团是怎样随着高频条纹的加入一步步长出舞者轮廓和衣褶细节的：</p>
${lab("spectrum-reconstruct-lab","按幅度从大到小逐组叠加二维基函数恢复图像","点击“下一组”或拖动滑块：中间面板展示当前新加入那一对共轭频点的二维条纹波，右侧展示累计拼出的图像，左侧展示尚未恢复的残差细节。")}
<details><summary>查看频点逐级累加恢复图像的完整动图</summary><figure class="reading-figure" data-block-id="b-reconstruction-original-gif"><img data-asset="sp-reconstruct-gif" alt="频率分量逐步累加恢复图像的动图"><figcaption>随保留频点比例增加，人物轮廓与衣褶细节逐步显现。</figcaption></figure></details>
<p data-block-id="b-watermark-intro">理解了空间与频谱的对应后，再来看一个非常有趣的跨界应用——<strong>频域数字水印（盲水印雏形）</strong>：如果在远离中心的高频暗区用画笔悄悄写几个字（自动保持中心共轭对称），再反变换回空间域，由于改动的是人眼不太敏感的细微高频纹理，照片肉眼看起来几乎毫无异样；可一旦有人盗图，只要对图片做一次 <code>fft2</code> 查看对数幅度谱，藏在频域里的签名立刻原形毕露！在下面的频谱画布上亲手写两笔试试看：</p>
<div class="image-triple">
<figure class="reading-figure" data-block-id="b-watermark-ppt-original"><img data-asset="sp-watermark-original" alt="未加标记的空间原图"><figcaption>未加标记的空间原图</figcaption></figure>
<figure class="reading-figure" data-block-id="b-watermark-ppt-result"><img data-asset="sp-watermark-result" alt="写入频域水印后的空间图像"><figcaption>写入频域水印后的空间图像</figcaption></figure>
<figure class="reading-figure" data-block-id="b-watermark-ppt-spectrum"><img data-asset="sp-watermark-spectrum" alt="含标记的对数幅度谱"><figcaption>做二维 FFT 后清晰浮现的对称水印字样</figcaption></figure></div>
${lab("spectrum-paint-lab","在频谱画布上亲手绘制对称数字水印","在第二幅“中心化对数幅度谱”上按住鼠标写字或画线（先试着画在外围高频区，再试着画在靠近中心低频区），对比反变换图像的外观变化与 10 倍放大的差值图。")}
${quiz('spectrum-phase','如果完整保留一幅人物照片的二维 DFT 幅度谱 |F(u,v)|，但把所有频点的相位 φ(u,v) 全部清零后再做逆变换，能否看清原来的人物轮廓？',['能看清，幅度谱已经记录了主要结构','不能看清，失去相位对齐后各正弦波峰谷错位，原有空间边缘结构彻底瓦解'],1,'幅度只说明每种条纹有多强，相位才决定成千上万条正弦波在哪个空间坐标同相叠加拼出鼻子、眼睛和轮廓；丢掉相位后能量虽在，空间结构已完全丧失。')}
${exercise('ch4-double-shift-bug', {
  badge: '代码诊断题',
  title: '频谱中心化排错：同时乘 (−1)^(x+y) 又调用 fftshift 会发生什么？',
  prompt: H`<p>某同学在编写二维频谱可视化程序时，既按照教科书移位公式在空间域给图像乘上了棋盘符号因子 $(-1)^{x+y}$，又在变换后习惯性地调用了一次 <code>fftshift</code>（设图像高 $M$、宽 $N$ 均为偶数）：</p>
    ${codeExample('b-ex-ch4-double-shift-code', {
      title: '待诊断的频谱可视化代码片段（观察两处移位操作）',
      matlab: {
        filename: 'double_shift_bug_demo.m',
        key: H`[M, N] = size(f);
[X, Y] = meshgrid(0:N-1, 0:M-1);
f_mod = f .* (-1).^(X + Y);               % 操作 ①：空域乘 (-1)^(x+y)
F_vis = fftshift(fft2(f_mod));            % 操作 ②：频域再调用 fftshift
imshow(log(1 + abs(F_vis)), []);`,
        full: H`clear; close all;
file = 'input.png';
f = im2double(imread(file));
if size(f, 3) == 3, f = rgb2gray(f); end
[M, N] = size(f);
M = M - mod(M, 2); N = N - mod(N, 2);     % 取偶数尺寸以便直观对照
f = f(1:M, 1:N);

[X, Y] = meshgrid(0:N-1, 0:M-1);
f_mod = f .* (-1).^(X + Y);

F_bug  = fftshift(fft2(f_mod));           % 错误：双重移位相互抵消，低频退回四角
F_ok1  = fftshift(fft2(f));               % 正确写法 A：仅在频域用 fftshift
F_ok2  = fft2(f_mod);                     % 正确写法 B：仅在空域乘 (-1)^(x+y)

subplot(1, 3, 1); imshow(log(1 + abs(F_bug)), []); title('双重移位（低频重回四角）');
subplot(1, 3, 2); imshow(log(1 + abs(F_ok1)), []); title('仅 fftshift（常规中心化）');
subplot(1, 3, 3); imshow(log(1 + abs(F_ok2)), []); title('仅乘 (-1)^{x+y}（常规中心化）');`
      },
      python: {
        filename: 'double_shift_bug_demo.py',
        env: '仅依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
        key: H`M, N = f.shape
X, Y = np.meshgrid(np.arange(N), np.arange(M))
f_mod = f * ((-1.0) ** (X + Y))                   # 操作 ①：空域乘 (-1)^(x+y)
F_vis = np.fft.fftshift(np.fft.fft2(f_mod))       # 操作 ②：频域再调用 fftshift
plt.imshow(np.log1p(np.abs(F_vis)), cmap='gray')`,
        full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

f = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
M, N = f.shape[0] // 2 * 2, f.shape[1] // 2 * 2
f = f[:M, :N]

X, Y = np.meshgrid(np.arange(N), np.arange(M))
f_mod = f * ((-1.0) ** (X + Y))

F_bug = np.fft.fftshift(np.fft.fft2(f_mod))   # 错误：双重移位抵消
F_ok1 = np.fft.fftshift(np.fft.fft2(f))       # 正确写法 A：仅用 fftshift
F_ok2 = np.fft.fft2(f_mod)                    # 正确写法 B：仅空域乘 (-1)^(x+y)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(np.log1p(np.abs(F_bug)), cmap='gray'); axes[0].set_title('双重移位（低频重回四角）')
axes[1].imshow(np.log1p(np.abs(F_ok1)), cmap='gray'); axes[1].set_title('仅 fftshift（常规中心化）')
axes[2].imshow(np.log1p(np.abs(F_ok2)), cmap='gray'); axes[2].set_title('仅乘 (-1)^(x+y)（常规中心化）')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
      }
    })}
    <p>运行后发现，得到的并不是中心明亮、四周渐暗的常规中心化频谱，反而<strong>四个角落异常明亮、正中央一片暗淡</strong>。请分析出现这一异常现象的原因，并说明应如何修正。</p>`,
  hint: H`利用欧拉公式将 $(-1)^{x+y}$ 写成复指数 $e^{j\pi(x+y)} = e^{j2\pi(x\cdot\frac{N/2}{N} + y\cdot\frac{M/2}{M})}$，先看 <code>fft2(f_mod)</code> 算出的零频已经移到了哪个坐标，再想对它做一次四象限对角互换 <code>fftshift</code> 会移到哪里。`,
  answer: H`<p><strong>原因分析（双重半周期移位相互抵消）</strong>：</p>
    <ol>
      <li><strong>空域乘 $(-1)^{x+y}$ 已经完成了中心化</strong>：由 $(-1)^{x+y} = e^{j\pi(x+y)} = e^{j2\pi\left(\frac{N/2}{N}x + \frac{M/2}{M}y\right)}$ 及二维 DFT 的频率平移性质，有
      $$f[x,y](-1)^{x+y} \;\Longleftrightarrow\; F\!\left[u - \frac{N}{2},\, v - \frac{M}{2}\right]$$
      因此执行完 <code>fft2(f_mod)</code> 时，零频直流项 $F[0,0]$ <strong>就已经位于矩阵正中心 $(N/2, M/2)$</strong> 了。</li>
      <li><strong>再调用 <code>fftshift</code> 造成二次移位</strong>：<code>fftshift</code> 把四个象限对角互换，等价于在频域再循环平移一次 $(N/2, M/2)$。两次平移叠加后的总位移为 $(N/2 + N/2,\, M/2 + M/2) = (N, M)$；由于离散频谱以 $(N, M)$ 为周期（$F[u-N, v-M] = F[u, v]$），两次半周期移位恰好凑成整周期而<strong>完全抵消</strong>，中心低频又被重新搬回了四个角落，正中央反而变回了最高频 $(N/2, M/2)$。</li>
    </ol>
    <p><strong>修正方法</strong>：两种中心化手段<strong>二选一即可，切勿混用</strong>。实际编程推荐删去空域乘法，直接写 <code>F_vis = fftshift(fft2(f))</code>；若保留空域乘 <code>(-1).^(X + Y)</code>，则频域直接取 <code>fft2(f_mod)</code> 而不再调用 <code>fftshift</code>（可点击上方代码卡的“完整脚本 ↗”运行三图对照验证）。</p>`
})}</div>`);

cp('4','4','frequency-padding','卷积定理与补零','二维卷积定理 · 循环交叠伪影 · 最小补零尺寸与核中心对齐',reading(H`
<p data-block-id="b-44ec4d38a38e4b2e">费力气把图像变换到频率域，真正的重头戏现在开场——<strong>二维卷积定理（2D Convolution Theorem）</strong>告诉我们：空间域里繁琐的二维滑动窗口卷积 $f * h$，变换到频率域后居然变成了极其简单的<strong>同位置逐元素相乘 $F \cdot H$</strong>！</p>
${formula('b-2deb076bd99c48d4',H`(f*h)[x,y]\quad\Longleftrightarrow\quad F[u,v]\cdot H[u,v]`)}
<h2 data-block-id="b-circular-convolution-heading">1. 为什么直接 <code>ifft2(fft2(f) .* fft2(h))</code> 会在图像边缘“串色”？</h2>
<p data-block-id="b-c9cae826a4f74737">初学频域滤波时几乎人人都会踩一个坑：既然卷积等于频域相乘，那把 $M\times N$ 的图像和填充到 $M\times N$ 的高斯核直接做 <code>fft2</code>、相乘、再 <code>ifft2</code> 不就大功告成了吗？</p>
<p data-block-id="b-circular-convolution-intro">回忆 4.1 节末尾埋下的伏笔——<strong>DFT 在数学上默认输入信号是按周期无限循环平铺的！</strong>因此在有限网格上直接把 $F[u,v]$ 和 $H[u,v]$ 相乘再逆变换，算出来的并不是普通线性卷积，而是<strong>循环卷积（Circular Convolution）</strong>。对照下面的一维卷积动图一眼就能看明白：当周期只有 $T=400$ 时，紧挨在旁边的“隔壁周期副本”靠得太近，卷积滑窗在边界处把隔壁周期的尾巴也卷了进来，造成<strong>交叠错误（Wraparound Error）</strong>；而在原信号后面<strong>补上一截零（Zero Padding）</strong>把周期撑大到 $800$，就把隔壁周期远远推开了，有效区间内算出的结果便与纯净的线性卷积完全一致！</p>
<div class="image-pair"><figure class="reading-figure" data-block-id="b-circular-convolution-gif"><img data-asset="conv-overlap" alt="一维卷积循环重叠动图"><figcaption>未补零（周期 400）：相邻周期靠得太近，卷积尾巴互相侵入产生交叠错误</figcaption></figure><figure class="reading-figure" data-block-id="b-zero-padding-convolution-gif"><img data-asset="conv-padding" alt="一维卷积补零动图"><figcaption>补零撑大周期（800）：相邻周期被隔开，观测区间内完全消除串扰</figcaption></figure></div>
<p data-block-id="rev-20261108-padding-observe">把同样的现象放到二维彩色图像上更是一目了然：在下方实验画布上，左边放一个红方块、右边放一个绿方块，当它们靠近左右边缘时，如果不补零直接做频域高斯平滑，左边的红光会顺着周期边界“瞬移”渗到最右边的绿块旁，右边的绿光也会渗到最左边！点击“显示补零结果”对比看看：</p>
${lab('padding-overlap-lab','二维频域滤波的循环串色与补零消除实验','在位置 0%（红绿块紧贴左右边界）状态下观察右图左右两侧边缘渗入的异色光晕；点击“显示补零结果”切换为 256×256 补零滤波，再拖动滑块将方块移向中央对比。')}
<h2 data-block-id="b-padding-size-heading">2. 补零到底要补多大？</h2>
<p data-block-id="rev-20261108-padding-size">从数学上严格计算：长度为 $A$ 的序列与长度为 $C$ 的有限滤波核做线性卷积，非零结果总长度为 $A+C-1$。因此对于 $A\times B$ 的图像与 $C\times D$ 的空间滤波核，只需将两者都在右下侧补零扩展到至少：</p>
${formula('b-padding-min-formula',H`P \ge A + C - 1,\qquad Q \ge B + D - 1`)}
<p data-block-id="b-double-padding-note">例如用 $7\times 7$ 高斯核在频域滤 $512\times 512$ 图像，至少需补零到 $518\times 518$（此时频域核 $H(u,v)$ 的尺寸同样是 $518\times 518$！）。而下一节我们直接在频率域用公式写出理想、巴特沃斯或高斯传递函数 $H(u,v)$ 时，对应的空间响应往往遍布整个画布，工程上统一采用<strong>双倍尺寸补零（$P=2M,\; Q=2N$）</strong>，滤波完成后再把左上角 $M\times N$ 的原图区域裁剪出来，就能干净地抑制周期边界串扰。</p>
<h3 data-block-id="b-574a9beb304748e1">MATLAB 实战细节：空间核转频域时的中心原点对齐</h3>
<p data-block-id="b-67813b0910644040">如果把一个 $15\times 15$ 的空间高斯核放到大画布左上角 <code>1:15, 1:15</code> 后直接 <code>fft2</code>，核的正中心其实落在 <code>(8, 8)</code> 而不是 DFT 认定的零位移原点 <code>(1, 1)</code>，滤出来的图像就会整体向右下偏移 7 个像素。如下方代码所示，用 <code>circshift(kernel_pad, [-7, -7])</code>（或直接调用 MATLAB 的 <code>psf2otf</code> 函数）把核中心平移对齐到 <code>(1, 1)</code>，空域卷积与频域相乘的结果就能逐像素精确对齐：</p>
${codeExample('b-padding-kernel-wrong-code', {
  title: '复现白色矩形边界交叠与核中心对齐',
  matlab: {
    filename: 'padding_kernel_wrong_code_demo.m',
    key: H`P = 142; Q = 142;                              % P >= A + C - 1 (128 + 15 - 1)
f_pad = zeros(P, Q); f_pad(1:128, 1:128) = image;
h_pad = zeros(P, Q); h_pad(1:15, 1:15) = kernel;
h_pad = circshift(h_pad, [-7, -7]);            % 将 15×15 核中心 (8,8) 对齐至原点 (1,1)
g = real(ifft2(fft2(f_pad) .* fft2(h_pad)));   % 频域相乘逆变换，再取 g(1:128, 1:128)`,
    full: H`clear; close all;

% 1. 构造 128×128 双白块测试图（紧贴左右边界）
image = zeros(128, 128);
image(48:96, 1:20) = 1;
image(64:100, 100:128) = 1;

% 2. 生成 15×15 空间高斯核并做空域卷积参照
kernel = gaussian_kernel(5, 15);
image_spatial = conv2(image, kernel, 'same');

% 3. 未补零直接做 128×128 频域滤波（观察左右边缘互相渗亮的循环交叠！）
kernel_pad = zeros(size(image));
kernel_pad(1:15, 1:15) = kernel;
kernel_pad = circshift(kernel_pad, [-7, -7]); % 将核中心 (8,8) 移至 DFT 原点 (1,1)
image_circ = real(ifft2(fft2(image) .* fft2(kernel_pad)));

% 4. 补零至 P = 128+15-1 = 142 后做频域滤波并裁回 128×128（完全消除交叠！）
P = 142; Q = 142;
f_pad = zeros(P, Q); f_pad(1:128, 1:128) = image;
h_pad = zeros(P, Q); h_pad(1:15, 1:15) = kernel;
h_pad = circshift(h_pad, [-7, -7]);
g_pad = real(ifft2(fft2(f_pad) .* fft2(h_pad)));
image_padded_freq = g_pad(1:128, 1:128);

figure;
subplot(1,3,1); imshow(image_spatial, []); title('空域线性卷积');
subplot(1,3,2); imshow(image_circ, []);    title('未补零频域（注意左边缘串扰）');
subplot(1,3,3); imshow(image_padded_freq, []); title('补零频域滤波（精确一致）');

function kernel = gaussian_kernel(sigma, kernel_size)
    r = (kernel_size - 1) / 2;
    [x, y] = meshgrid(-r:r, -r:r);
    kernel = exp(-(x.^2 + y.^2) / (2 * sigma^2));
    kernel = kernel / sum(kernel, 'all');
end`,
    env: '对比第二幅与第三幅子图左侧边缘，可以非常直观地看到未补零时右侧白块渗过来的灰影是如何被补零彻底消除的。'
  }
})}
`));

cp('4','5','frequency-filters','图像的频率域滤波','六步频域滤波流程 · 理想/巴特沃斯/高斯低通与高通 · 振铃效应溯源',reading(H`
<h2 data-block-id="b-frequency-intro-heading">1. 频域滤波直觉：留住想要的频率，抹掉不想要的频率</h2>
<p data-block-id="b-frequency-intro">先做一个直观的热身测试：对于下面的舞蹈图像，如果我们只保留全图幅值最大的前 10% 频点（几乎全聚在中心低频区）、把其余 90% 较弱的高频统统置零，反变换回来的图像依然完整保留了人物姿态与柔和光影，只是衣褶和发丝边缘稍微变柔了一点：</p>
<div class="image-triple" data-block-id="b-frequency-intro-ppt"><figure class="reading-figure"><img data-asset="sp-dance" alt="舞蹈原图"><figcaption>舞蹈原图</figcaption></figure><figure class="reading-figure"><img data-asset="sp-dance-top10-spectrum" alt="保留幅度最大的10%频率系数后的频谱"><figcaption>仅保留前 10% 大幅值频点的频谱</figcaption></figure><figure class="reading-figure"><img data-asset="sp-dance-top10" alt="舞蹈图保留幅度最大的10%频率系数后的结果"><figcaption>逆变换还原图像（主体清晰，边缘略柔）</figcaption></figure></div>
<p data-block-id="b-4154ef721c744b91">上面这个例子是按“当前图像谁的幅值大留谁”来筛选；而在通用的<strong>频率域滤波</strong>中，我们不再依赖具体某张图的幅值高低，而是直接<strong>根据频点 $(u,v)$ 离中心零频率的距离远近</strong>，预先构造一张与频谱同尺寸的实值中心对称传递函数矩阵 $H(u,v)$，在每个频点上执行逐元素相乘 $G(u,v) = H(u,v)F(u,v)$（本课程暂不讨论复数传递函数）。</p>
<p data-block-id="rev-20261108-filter-complex-example">因为 $H(u,v)$ 是非负实数，相乘的意义极其透明：比如某频点原本是 $F=3+4j$（模长为 $5$），乘上 $H=1$ 就原封不动保留；乘上 $H=0.5$ 就变成 $1.5+2j$（模长减半，相位角完全不变！）；乘上 $H=0$ 就彻底剔除该频率分量。结合上一节的补零要求，<strong>频率域滤波的标准六步流程</strong>归纳如下：</p>
<div data-block-id="b-frequency-six-steps" class="frequency-steps"><ol>
<li><strong>补零扩展</strong>：将 $M\times N$ 输入图像补零（或镜像/复制扩展）至 $P\times Q$（通常取 $P=2M, Q=2N$），隔绝循环卷积边界串扰；</li>
<li><strong>正向变换与中心化</strong>：计算 <code>F = fftshift(fft2(fp))</code>，将零频率移至 $(P/2, Q/2)$ 中心；</li>
<li><strong>构造传递函数</strong>：围绕中心生成尺寸同为 $P\times Q$ 的实值对称滤波器矩阵 $H(u,v)$；</li>
<li><strong>频域逐点相乘</strong>：计算 <code>G = H .* F</code>，按预设权重衰减或保留各频带；</li>
<li><strong>去中心化与逆变换</strong>：计算 <code>gp = real(ifft2(ifftshift(G)))</code> 回到空间域；</li>
<li><strong>裁剪还原</strong>：截取左上角原图对应的 $1:M,\; 1:N$ 区域，得到最终滤波图像 $g(x,y)$。</li>
</ol></div>
<div class="image-triple"><figure class="reading-figure" data-block-id="b-frequency-process-p64"><img data-asset="sp-filter-process-p64" alt="第1步补零后的图像"><figcaption>步骤 1：图像补零至 2M×2N</figcaption></figure><figure class="reading-figure" data-block-id="b-frequency-process-p65"><img data-asset="sp-filter-process-p65" alt="第2步中心化后的频谱"><figcaption>步骤 2：FFT 并中心化频谱 F</figcaption></figure><figure class="reading-figure" data-block-id="b-frequency-process-p66"><img data-asset="sp-filter-process-p66" alt="第3步高斯低通传递函数"><figcaption>步骤 3：中心对称低通函数 H</figcaption></figure></div>
<div class="image-triple"><figure class="reading-figure" data-block-id="b-frequency-process-p67"><img data-asset="sp-filter-process-p67" alt="第4步频域逐点相乘结果"><figcaption>步骤 4：逐点相乘 G = H .* F</figcaption></figure><figure class="reading-figure" data-block-id="b-frequency-process-p68"><img data-asset="sp-filter-process-p68" alt="第5步逆变换后的补零图"><figcaption>步骤 5：逆变换回 2M×2N 空域</figcaption></figure><figure class="reading-figure" data-block-id="b-frequency-process-p69"><img data-asset="sp-filter-process-p69" alt="第6步裁剪回原尺寸结果"><figcaption>步骤 6：裁剪左上角还原 M×N</figcaption></figure></div>

<h2 data-block-id="b-low-pass-heading">2. 三种经典径向低通滤波器（ILPF、BLPF、GLPF）</h2>
<p data-block-id="b-bcf2ee18147f4077">因为图像里的平缓色块集中在中心低频，尖锐边缘和噪点分布在四周高频，所以<strong>保留中心低频、衰减外围高频的低通滤波器（Lowpass Filter）</strong>就能起到平滑去噪的作用。设频点 $(u,v)$ 到频谱中心的距离为 $D(u,v)$，以截止频率 $D_0$ 控制通带半径，最常用的三种低通滤波器（理想、巴特沃斯、高斯）响应都只取决于半径 $D$ 而与角度无关，因此统称为<strong>径向滤波器</strong>。其中理想低通的形式最简单、最容易理解——你可以把它想象成平面上的矩形门函数绕着纵轴旋转一周扫出来的圆柱台；而巴特沃斯（由阶数 $n$ 控制陡峭度）和高斯低通则是边缘平滑滑落的钟形曲面：</p>
${formula('b-ed84970a8edb40e0',H`H_{\mathrm{ILPF}}(D)=\begin{cases}1,&D\le D_0\\0,&D > D_0\end{cases},\qquad H_{\mathrm{BLPF}}(D)=\frac{1}{1+(D/D_0)^{2n}},\qquad H_{\mathrm{GLPF}}(D)=e^{-D^2/(2D_0^2)}`)}
<p data-block-id="b-d9798c7e41954d13">注意在恰好等于截止半径 $D=D_0$ 的圆周上：理想低通从 $1$ 垂直断崖跳到 $0$；巴特沃斯低通不论阶数 $n$ 取多少，响应恒为半功率点 $0.5$；高斯低通则平滑衰减至 $e^{-0.5}\approx 0.607$。把上式的高斯低通函数 $H_{\mathrm{GLPF}}(D)$ 代入第 1 小节的标准六步流程，即可写出完整的频率域低通滤波代码骨架，随后在下方交互实验中对比这三种低通滤波器处理字符测试图时的奇特差异：</p>
${codeExample('b-code-frequency-filter-core', {
  title: '标准六步频率域滤波骨架（以高斯低通 GLPF 为例）',
  matlab: {
    filename: 'frequency_glpf_6steps.m',
    key: H`[M, N] = size(f); P = 2*M; Q = 2*N;
F = fftshift(fft2(f, P, Q));          % 步骤1+2：自动补零至 P×Q 并中心化
H = exp(-(D.^2) ./ (2 * D0^2));       % 步骤3：构造 P×Q 中心对称高斯低通 H
G = H .* F;                           % 步骤4：频域逐元素相乘
gp = real(ifft2(ifftshift(G)));       % 步骤5：去中心化后逆变换取实部
g = gp(1:M, 1:N);                     % 步骤6：裁剪左上角还原原图像尺寸`,
    full: H`clear; clc; close all;
imagePath = 'input.png';              % 替换为你的图像路径
f = im2double(imread(imagePath));
if ndims(f) == 3, f = rgb2gray(f); end

[M, N] = size(f);
P = 2 * M; Q = 2 * N;                 % 双倍画布尺寸防循环交叠

% 建立以中心点为原点的频率距离网格 D(u,v)
[u, v] = meshgrid((-floor(Q/2)):(ceil(Q/2)-1), ...
                  (-floor(P/2)):(ceil(P/2)-1));
D = sqrt(u.^2 + v.^2);

D0 = 50;                              % 截止频率（在 P×Q 网格上的像素半径）
H = exp(-(D.^2) ./ (2 * D0^2));       % 高斯低通传递函数 GLPF

F = fftshift(fft2(f, P, Q));
G = H .* F;
gp = real(ifft2(ifftshift(G)));
g = gp(1:M, 1:N);

figure('Name', '六步频域高斯低通滤波');
subplot(1, 3, 1); imshow(f);               title('输入灰度原图');
subplot(1, 3, 2); imshow(log(1+abs(G)),[]);title('滤波后对数频谱');
subplot(1, 3, 3); imshow(g);               title('裁剪还原低通结果');`,
    env: '注：网页下方实验中的截止频率 D₀ 采用归一化单位“周期/像素”（取值 0.01~0.45），与代码中像素半径 D0 的换算关系为 D₀_归一化 = D0 / P。',
    note: 'fft2(f, P, Q) 会自动在右下方补零至 P×Q；逆变换前务必先用 ifftshift 把零频移回左上角。'
  },
  python: {
    filename: 'frequency_glpf_6steps.py',
    env: '仅依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`M, N = f.shape; P, Q = 2 * M, 2 * N
F = np.fft.fftshift(np.fft.fft2(f, s=(P, Q)))     # 步骤1+2：右下补零至 P×Q 并中心化
H = np.exp(-(D ** 2) / (2.0 * D0 ** 2))           # 步骤3：中心对称高斯低通传递函数
G = H * F                                         # 步骤4：频域逐元素相乘
gp = np.real(np.fft.ifft2(np.fft.ifftshift(G)))   # 步骤5：去中心化并逆变换取实部
g = gp[:M, :N]                                    # 步骤6：裁剪左上角还原 M×N`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

f = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
M, N = f.shape
P, Q = 2 * M, 2 * N

u = np.arange(-Q // 2, Q - Q // 2)
v = np.arange(-P // 2, P - P // 2)
U, V = np.meshgrid(u, v)
D = np.hypot(U, V)

D0 = 50.0
H = np.exp(-(D ** 2) / (2.0 * D0 ** 2))

F = np.fft.fftshift(np.fft.fft2(f, s=(P, Q)))
G = H * F
gp = np.real(np.fft.ifft2(np.fft.ifftshift(G)))
g = np.clip(gp[:M, :N], 0.0, 1.0)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(f, cmap='gray');                  axes[0].set_title('输入灰度原图')
axes[1].imshow(np.log1p(np.abs(G)), cmap='gray');axes[1].set_title('滤波后对数幅度谱')
axes[2].imshow(g, cmap='gray');                  axes[2].set_title(f'六步频域高斯低通 (D0={D0:g})')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`,
    note: 'np.fft.fft2(f, s=(P, Q)) 同样自动在数组右下侧补零扩展至 (P, Q)，注意去中心化必须调用 ifftshift（在奇数尺寸下与 fftshift 不同）。'
  }
})}
${lab('frequency-lowpass-lab','频域低通滤波对比：理想、巴特沃斯与高斯','保持默认字符测试图与 D₀ = 0.08，依次切换“理想”“巴特沃斯（试着把阶数 n 从 1 调到 8）”和“高斯”，重点观察字母 a 和白色方块四周是否出现一圈圈虚假波纹！')}
`)+reading(H`
<h2 data-block-id="b-dc83ec98d7ba4eb6">3. 破案“振铃效应（Ringing）”：为什么一刀切的理想低通反而画蛇添足？</h2>
<p data-block-id="b-c0121b24794049a3">刚才的实验里，理想低通滤出来的字母周围像投石入水一样荡开了一圈圈明暗相间的重影波纹，这就是著名的<strong>振铃效应（Ringing Effect）</strong>！为什么看似最干脆的“一刀切”会产生这种伪影，而高斯低通却干干净净？</p>
<p data-block-id="b-ringing-space-intro">用卷积定理反推回空间域，答案一目了然：频域里乘上矩形门函数 $H_{\mathrm{ILPF}}$，等价于在空间域拿它的傅里叶逆变换——也就是<strong>带有无穷多正负交替旁瓣的 $\operatorname{sinc}$ 函数（二维为贝塞尔型同心波纹环）</strong>去和图像做卷积！当这个布满正负水波纹的核滑过黑白分明的字母边缘时，一正一负的旁瓣自然就在边缘两侧印出了一道道明暗涟漪。而高斯函数的傅里叶逆变换依然是一条纯正无负值的高斯曲线，没有任何负旁瓣，因此<strong>高斯低通在理论上永远不会产生振铃</strong>；巴特沃斯则在低阶（$n=1, 2$）时平滑无振铃，阶数 $n$ 调得越高越逼近理想截断，振铃也就随之浮现：</p>
${lab('ringing-kernel-lab','从空间域等效卷积核看懂“振铃效应”的根源','来回切换“理想低通”与“高斯低通”，对比下方对应的空间域卷积核曲线与二维波纹环：理想低通两侧起伏的正负旁瓣正是制造边缘波纹的元凶。')}

<h2 data-block-id="b-high-pass-heading">4. 频率域高通滤波器：反转保留与抑制的频带</h2>
<p data-block-id="b-high-pass-complement">理解了低通平滑，<strong>高通滤波器（Highpass Filter）</strong>不费吹灰之力就能写出——对应于前文介绍的三种低通滤波器，只需<strong>反转需要抑制和保留的频率部分</strong>（把中心的 $1$ 变成 $0$ 抹掉平缓背景和直流均值，把外围的 $0$ 变成 $1$ 保留急剧跳变的边缘和细节），即得理想（IHPF）、巴特沃斯（BHPF）与高斯高通滤波器（GHPF）：</p>
${formula('b-high-pass-complement-formula',H`H_{\mathrm{HP}}(u,v)=1-H_{\mathrm{LP}}(u,v)`)}
${lab('frequency-highpass-lab','频域高通滤波与边缘提取实验','切换三种高通滤波器并调节截止频率 D₀，观察中心直流被挖空后的滤波频谱，以及反变换图像中凸显出的边缘轮廓（留意理想高通同样伴随边缘振铃）。')}
<p data-block-id="b-f5eb70c7b39f43bf">注意，由于高通滤波器在原点处 $H_{\mathrm{HP}}(0,0)=0$，整幅图像的平均亮度被清零，反变换结果既有正值也有负值。为了便于可视化，高通滤波实验部分我们采用零中心显示，即数值 $0$ 可视化为 $128$ 级别的灰（正值偏亮、负值偏暗）；这与 3.10 节显示拉普拉斯响应的做法完全一致（实际上，拉普拉斯算子搬到频域正是简洁的抛物面高通 $H(u,v)=-4\pi^2 D^2(u,v)$！）。</p>
${quiz('frequency-constant','一幅所有像素值全相等的非零常量灰度图，在理想周期边界下通过 H(0,0) = 0 的纯高通滤波器，输出图像是什么？',['仍然是原来的常量灰度图','全零图像（所有像素值均为 0）','亮度翻倍的常量图'],1,'常量图像没有任何空间起伏，它的全部能量 100% 集中在零频直流项 F(0,0) 上，其余频率全为 0；高通滤波器令 H(0,0) = 0 把唯一的直流项也抹掉了，因此逆变换结果恒为 0。')}
${exercise('ch4-ilpf-workflow', {
  badge: '综合简答与编程题',
  title: '512 × 512 图像的理想低通滤波（ILPF）完整流程描述',
  prompt: H`<p>设有一张尺寸为 $512\times 512$ 的灰度图像，现希望使用截止频率 $D_0 = 100$（按补零扩展后频率网格上的距离计）的<strong>理想低通滤波器（ILPF）</strong>对该图像进行频率域滤波。请按先后顺序完整描述滤波的具体步骤，并写出核心实现代码。</p>`,
  hint: H`围绕“双倍补零防交叠 → 正变换与中心化 → 构造理想圆盘掩膜相乘 → 逆移位、逆变换取实部并裁回左上角原尺寸”四个关键环节组织表述，留意补零后画布尺寸变为 $1024\times 1024$。`,
  answer: H`<p>按题设截止频率 $D_0 = 100$ 定义在补零后的 $1024\times 1024$ 频率网格上，完整步骤如下：</p>
    <ol>
      <li><strong>转浮点与双倍补零</strong>：将 $512\times 512$ 输入灰度图像转为双精度浮点型（<code>double</code>），在图像右侧和下侧补零扩展至 $1024\times 1024$（原图位于左上角 <code>1:512, 1:512</code>），以避免循环卷积边界交叠误差。</li>
      <li><strong>计算中心化频谱与频率距离网格</strong>：对补零图像执行二维 DFT 并调用 <code>fftshift</code> 将零频移至中心；同时在 $[-512, 511]\times[-512, 511]$ 频率坐标网格上计算各频点到中心的欧氏距离 $D(u,v) = \sqrt{u^2 + v^2}$。</li>
      <li><strong>构造理想低通传递函数并逐元素相乘</strong>：令圆盘内 $D(u,v) \le 100$ 处 $H(u,v) = 1$、其余位置 $H(u,v) = 0$，将 $H(u,v)$ 与中心化频谱 $F(u,v)$ 逐元素相乘得 $G(u,v) = F(u,v)\cdot H(u,v)$。（注：若截止频率原本按未补零 $512\times 512$ 频率格点给定，补零到 $1024\times 1024$ 后截止半径须同步乘 $2$ 换算，避免改变实际截止频率。）</li>
      <li><strong>逆移位、逆 DFT 取实部并裁剪还原</strong>：对乘积频谱先做 <code>ifftshift</code> 去中心化，再做二维逆 DFT <code>ifft2</code> 并取实部 <code>real</code> 消除数值舍入虚部，最后裁剪左上角 $512\times 512$ 区域即得滤波图像。</li>
    </ol>
    ${codeExample('b-ex-ch4-ilpf-code', {
      title: '512 × 512 图像理想低通滤波（D₀ = 100）标准实现',
      matlab: {
        filename: 'ilpf_512_demo.m',
        key: H`f = double(image);                           % 512×512 输入图像转浮点
fp = zeros(1024, 1024); fp(1:512, 1:512) = f;% 步骤 1：右下补零至 1024×1024
F = fftshift(fft2(fp));                      % 步骤 2：计算中心化频谱
[U, V] = meshgrid(-512:511, -512:511);
H = double(hypot(U, V) <= 100);              % 步骤 3：D <= 100 处 H=1，其余为 0
gp = real(ifft2(ifftshift(F .* H)));         % 步骤 4：逆移位、逆 DFT 并取实部
g = gp(1:512, 1:512);                        % 裁回原尺寸 512×512`,
        full: H`clear; close all;
file = 'input.png';
image = imread(file);
if size(image, 3) == 3, image = rgb2gray(image); end
image = imresize(image, [512 512]);

f = double(image);
assert(isequal(size(f), [512 512]));
fp = zeros(1024, 1024);
fp(1:512, 1:512) = f;

F = fftshift(fft2(fp));
[U, V] = meshgrid(-512:511, -512:511);
H = double(hypot(U, V) <= 100);

gp = real(ifft2(ifftshift(F .* H)));
g = gp(1:512, 1:512);

subplot(1, 3, 1); imshow(f, [0 255]);              title('512×512 输入原图');
subplot(1, 3, 2); imshow(log(1 + abs(F .* H)), []);title('ILPF 截断后对数频谱');
subplot(1, 3, 3); imshow(g, [0 255]);              title('理想低通结果 (D0 = 100)');`
      },
      python: {
        filename: 'ilpf_512_demo.py',
        env: '仅依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
        key: H`f = np.asarray(image, dtype=float)           # 512×512 输入图像转浮点
fp = np.zeros((1024, 1024), dtype=float); fp[:512, :512] = f
F = np.fft.fftshift(np.fft.fft2(fp))         # 步骤 2：计算中心化频谱
U, V = np.meshgrid(np.arange(-512, 512), np.arange(-512, 512))
H = (np.hypot(U, V) <= 100).astype(float)    # 步骤 3：构造 D0=100 理想低通掩膜
gp = np.real(np.fft.ifft2(np.fft.ifftshift(F * H)))
g = gp[:512, :512]                           # 步骤 4：取实部并裁回 512×512`,
        full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = Image.open('input.png').convert('L').resize((512, 512))
f = np.asarray(img, dtype=float)
fp = np.zeros((1024, 1024), dtype=float)
fp[:512, :512] = f

F = np.fft.fftshift(np.fft.fft2(fp))
U, V = np.meshgrid(np.arange(-512, 512), np.arange(-512, 512))
H = (np.hypot(U, V) <= 100).astype(float)

gp = np.real(np.fft.ifft2(np.fft.ifftshift(F * H)))
g = np.clip(gp[:512, :512], 0, 255)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(f, cmap='gray', vmin=0, vmax=255);  axes[0].set_title('512×512 输入原图')
axes[1].imshow(np.log1p(np.abs(F * H)), cmap='gray'); axes[1].set_title('ILPF 截断后对数频谱')
axes[2].imshow(g, cmap='gray', vmin=0, vmax=255);  axes[2].set_title('理想低通结果 (D0 = 100)')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
      }
    })}`
})}
`));
