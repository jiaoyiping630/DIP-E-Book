/* 第 4-1 章：频率域理论基础 */
'use strict';

cp('4-1','0','ch4-intro','频率域理论基础导读','傅里叶级数与正交投影 · 采样混叠 · 一维离散傅里叶变换（DFT）与 FFT',reading(H`
<p data-block-id="b-ch4-intro-lead">第 3-1 与第 3-2 章的所有运算都直接在像素网格 $(x,y)$ 上调灰度或滑窗口，直观好懂；跨入频率域之前，我们先在<strong>第 4-1 章</strong>把一维信号的“频率分解与离散采样”地基打牢——弄懂任何波形为什么能拆成正弦波之和、计算机离散采样为何会引起频谱周期复制与混叠，以及有限长序列的<strong>离散傅里叶变换（DFT）</strong>到底是怎么算出来的。我们将依次简要介绍<strong>傅里叶级数</strong>、<strong>傅里叶变换</strong>、<strong>离散时间傅里叶变换</strong>，与<strong>离散傅里叶变换</strong>。</p>

${cf('b-ch4-1-intro-svg','ch4-1-four-transforms','四类傅里叶变换的演进与时频形态比对：依次展示傅里叶级数（FS）、傅里叶变换（FT）、离散时间傅里叶变换（DTFT）与离散傅里叶变换（DFT）的原始信号与变换后频谱形态（周期 ↔ 离散，非周期 ↔ 连续）')}

<h2 data-block-id="b-ch4-intro-roadmap">两节内容如何搭建直觉？</h2>
<p data-block-id="b-ch4-intro-p2"><strong>第一步：正交投影直觉与采样频谱观（<a href="#fourier-series">4-1.1 节</a>）</strong>。从不同频率的正弦波叠加拼出方波出发，借用“三维几何向量点乘求坐标”类比傅里叶系数的求解，逐步看懂连续信号与离散序列在频率域的对应关系，以及离散采样为何会令频谱周期性重复、采样过稀为何会引发不可逆的<strong>混叠（Aliasing）</strong>。</p>
<p data-block-id="b-ch4-1-intro-p2"><strong>第二步：手算一维 DFT 与读懂复数频谱（<a href="#dft">4-1.2 节</a>）</strong>。落到计算机真正处理的有限长序列离散傅里叶变换（DFT），通过四点序列手算读懂复数频谱如何表达各频率分量的幅值与相位，并了解快速傅里叶变换（<strong>FFT</strong>）成倍降低计算量的基本思路，为第 4-2 章进入二维图像频率域滤波做好准备。</p>

<h2 data-block-id="b-ch4-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch4-1-goal-1">理解傅里叶级数、傅里叶变换、离散时间傅里叶变换（DTFT）与离散傅里叶变换（DFT）的适用对象与“一域周期则另一域离散”的对偶关系，掌握奈奎斯特采样定理 $f_s \ge 2f_{\max}$。</li>
  <li data-block-id="b-ch4-goal-1">能用正交基内积投影解释 DFT 系数的物理意义，熟练独立完成 4 点、6 点、8 点序列的 DFT 手算（特别是直流项 $X[0]$ 与奈奎斯特项 $X[N/2]$）。</li>
  <li data-block-id="b-ch4-1-goal-3">理解复数频谱实部与虚部如何共同决定幅值与相位，了解 FFT 分治蝶形计算将复杂度从 $O(N^2)$ 降至 $O(N\log_2 N)$ 的核心思想。</li>
</ul>

<h2 data-block-id="b-ch4-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch4-qp-list">
  <li><strong>四类傅里叶变换的对应关系</strong>：傅里叶级数用于连续周期信号；令周期趋于无穷即过渡为非周期信号的傅里叶变换；<strong>离散时间傅里叶变换（DTFT）</strong>使原频谱以采样率 $f_s=1/\Delta T$ <strong>周期性无穷复制</strong>，满足 $f_s \ge 2f_{\max}$ 时相邻频谱副本分离不混叠；DFT 是 <strong>DTFT 取一个周期再均匀采样的版本，使其适配计算机存储</strong>。<a class="qp-ref" href="#fourier-series">4-1.1 节</a><a class="qp-ref" href="#dft">4-1.2 节</a></li>
  <li><strong>一维 DFT 手算与高频特例</strong>：<strong>应能够按定义 $X[k]=\sum_{n=0}^{N-1} x[n]e^{-j2\pi kn/N}$ 独立手算短序列（如 4 点、8 点）的一维 DFT</strong>；其中直流项恒为序列之和 $X[0]=\sum x[n]$，偶数长序列的奈奎斯特高频项恒为正负交替之和 $X[N/2]=\sum (-1)^n x[n]$。<a class="qp-ref" href="#dft">4-1.2 节</a></li>
  <li><strong>实部/虚部与幅值/相位的易错辨析</strong>：DFT 展开同时包含 $\cos$（实部 $a$）与 $\sin$（虚部 $b$），但<strong>绝不是 $\cos$ 单独决定幅值、$\sin$ 单独决定相位</strong>——幅值 $\sqrt{a^2+b^2}$ 与相位 $\operatorname{atan2}(b,a)$ 均由实部与虚部共同决定。<a class="qp-ref" href="#dft">4-1.2 节</a></li>
</ul>
`));

cp('4-1','1','fourier-series','离散傅里叶变换的理论基础','傅里叶级数展开 · 连续与离散时间变换 · 采样混叠与 DFT',reading(H`
<p data-block-id="b-5594bbcb201c4425">频率域图像处理从一个奇妙又朴素的想法出发：<strong>无论一个信号看起来多么复杂曲折，能不能把它拆解成若干个简单正弦波、余弦波的叠加？</strong>如果能拆开，原本在像素网格上纠缠不清的周期条纹、柔和背景与锐利边缘，就会按“变化快慢（频率）”各就各位。本节从<strong>连续周期信号的傅里叶级数分解</strong>出发，依次过渡到连续傅里叶变换（FT）、离散时间傅里叶变换（DTFT），直至本章将广泛用于数字图像的<strong>离散傅里叶变换（DFT）</strong>。</p>
<h2 data-block-id="b-fourier-series-heading">1. 傅里叶级数：用平滑正弦波拼出锐利方波</h2>
<p data-block-id="b-fourier-series-intro">法国数学家傅里叶指出，任何满足基本可积条件的周期为 $T$ 的信号 $f(t)$，都可以表示为不同频率的正弦波与余弦波之和。哪怕是棱角分明、瞬间跳变的理想方波，只要把基波与更高倍频的奇次谐波一项项叠加上去，也能越来越逼近它的形状。在下方实验中拖动滑块改变谐波项数，并按住底部三维图左右旋转 $90^\circ$：从频率域方向看去是一排离散谱线（stem），转过 $90^\circ$ 就会看到每一根谱线实际上都是一条正弦时序信号，这些正弦信号叠加起来便逼近了方波。</p>
${lab('fourier-series-lab','用正弦奇次谐波逐步合成方波（含三维时频旋转视图）','拖动滑块在 1 ~ 15 项奇次谐波间调节，观察左上合成方波（留意跳变角点附近约 9% 的吉布斯过冲）与右上频谱线；按住下方三维图拖拽旋转视角，直观观察每根频域谱线沿时间轴展开的正弦波形及其叠加过程。')}
<p data-block-id="b-fourier-series-formula-intro">数学上，周期为 $T$（基波角频率 $\omega_0 = 2\pi/T$）的信号 $f(t)$，其傅里叶级数展开形式写作：</p>
${formula('b-fourier-series-formula',H`f(t)=a_0+\sum_{k=1}^{\infty}\left[a_k\cos(k\omega_0t)+b_k\sin(k\omega_0t)\right],\qquad \omega_0=\frac{2\pi}{T}`)}
<p data-block-id="b-fourier-series-coefficients-intro">上式将 $f(t)$ 拆成了直流均值 $a_0$、各阶余弦分量（权重为 $a_k$）与各阶正弦分量（权重为 $b_k$）的总和。<strong>那么面对一条混在一起的信号曲线 $f(t)$，怎么把每个频率各自的系数 $a_k, b_k$ 单独算出来？</strong></p>
<p data-block-id="rev-20261108-projection-primer">不妨用大家最熟悉的<strong>三维几何向量</strong>打一个通透的比方：空间向量 $\mathbf{n}=(3,4,5)=3\mathbf{i}+4\mathbf{j}+5\mathbf{k}$，为什么它在 $\mathbf{i}=(1,0,0)$ 轴上的坐标恰好是 $3$？因为三个坐标轴两两垂直正交（$\mathbf{i}\cdot\mathbf{j}=\mathbf{i}\cdot\mathbf{k}=0$，且 $\mathbf{i}\cdot\mathbf{i}=1$），只要拿 $\mathbf{n}$ 和基向量 $\mathbf{i}$ 做一次<strong>点乘（对应分量相乘再相加）</strong>，$\mathbf{j}$ 和 $\mathbf{k}$ 方向自动抵消为 $0$，立刻筛出坐标 $\mathbf{n}\cdot\mathbf{i}=3$！下面直接把向量空间与周期函数空间（傅里叶级数）的核心概念逐一对照：</p>
${table('b-vec-vs-fs-table',['对比维度','向量空间','函数空间（傅里叶级数）'],[
  ['对象',H`$[\dots, 1, 2, 0, 3, \dots]$`,H`周期函数 $f(t)$（周期为 $T$，如周期为 $2\pi$ 的实/复值函数）`],
  ['正交基',H`$[\dots,1,0,0,0,\dots],\ [\dots,0,1,0,0,\dots],\ \dots$`,H`$\{1(t),\ \cos(k\omega_0 t),\ \sin(k\omega_0 t)\}$（或复指数基 $\{1, e^{\pm jk\omega_0 t}, \dots\}$）`],
  ['加 / 减（线性组合）',H`$[\dots,1,0,0,0,\dots]+2[\dots,0,1,0,0,\dots]=[\dots,1,2,0,0,\dots]$`,H`$a_0\cdot 1(t)+\sum_{k=1}^{\infty}[a_k\cos(k\omega_0 t)+b_k\sin(k\omega_0 t)]$（或 $e^{j\omega_0 t}+2e^{-j2\omega_0 t}$）`],
  ['内积',H`$x_1 y_1 + x_2 y_2 + \cdots + x_n y_n$`,H`$\int_0^T f(t)g(t)\,dt$（复值函数为 $\int_0^T f(t)\overline{g(t)}\,dt$）`],
  ['模',H`$\sqrt{x_1^2 + x_2^2 + \cdots + x_n^2}$`,H`$\sqrt{\int_0^T |f(t)|^2\,dt}$`]
])}
<p data-block-id="b-fourier-series-projection">把向量空间中的<strong>投影</strong>概念推广到连续周期函数的情形，就成为了“<strong>两个函数在周期内的乘积的积分</strong>”。三角恒等式保证了基函数族 $\{1(t), \cos(k\omega_0 t), \sin(k\omega_0 t)\}$ 在一个完整周期 $T$ 上同样<strong>两两正交</strong>（不同频率或正余弦相乘在一个周期内正负面积恰好完全抵消为 $0$；常数基 $1(t)$ 的平方积分为 $T$，$\cos$ 与 $\sin$ 的平方积分为 $T/2$）。于是求傅里叶系数本质上就是<strong>把信号 $f(t)$ 向各个正交基信号做投影</strong>：</p>
${formula('b-fourier-series-coefficients',H`a_0=\frac1T\int_0^T \textcolor{#1d62b5}{f(t)}\,\textcolor{#c6362c}{1(t)}\,dt,\qquad a_k=\frac2T\int_0^T \textcolor{#1d62b5}{f(t)}\,\textcolor{#c6362c}{\cos(k\omega_0t)}\,dt,\qquad b_k=\frac2T\int_0^T \textcolor{#1d62b5}{f(t)}\,\textcolor{#c6362c}{\sin(k\omega_0t)}\,dt\quad(k\ge1)`,'蓝色 f(t) 为待投影的周期函数，红色 1(t)、cos(kω₀t)、sin(kω₀t) 为正交基函数（其中 1(t) ≡ 1 为直流常数基）。')}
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
${disclosure('推导证明：周期冲激串的傅里叶变换为什么仍是冲激串？',H`
<p data-block-id="b-impulse-proof-p1">周期为 $T_s$ 的冲激串 $p(t)=\sum_{n=-\infty}^{\infty}\delta(t-nT_s)$ 是周期函数，可先展开为复指数傅里叶级数 $p(t)=\sum_{m=-\infty}^{\infty}c_m e^{jm\Omega_s t}$（其中 $\Omega_s = 2\pi/T_s$）。在一个周期 $[-T_s/2,\,T_s/2]$ 内仅有原点处的一个冲激 $\delta(t)$，由冲激函数的筛分性质可得各阶系数全部相等：</p>
${formula('b-impulse-proof-eq1',H`c_m=\frac{1}{T_s}\int_{-T_s/2}^{T_s/2}\delta(t)e^{-jm\Omega_s t}\,dt=\frac{1}{T_s}e^{0}=\frac{1}{T_s}\quad\Longrightarrow\quad p(t)=\frac{1}{T_s}\sum_{m=-\infty}^{\infty}e^{jm\Omega_s t}`)}
<p data-block-id="b-impulse-proof-p2">又由傅里叶反变换公式 $\frac{1}{2\pi}\int_{-\infty}^{\infty}2\pi\delta(\Omega-m\Omega_s)e^{j\Omega t}\,d\Omega=e^{jm\Omega_s t}$ 可知，单频复指数的傅里叶变换为平移冲激 $\mathcal{F}\{e^{jm\Omega_s t}\}=2\pi\delta(\Omega-m\Omega_s)$。对上式级数逐项取傅里叶变换即得证：</p>
${formula('b-impulse-proof-eq2',H`P(\Omega)=\mathcal{F}\{p(t)\}=\frac{2\pi}{T_s}\sum_{m=-\infty}^{\infty}\delta(\Omega-m\Omega_s)`)}
`)}
<p data-block-id="b-sampling-convolution-text"><strong>第三步（借助卷积定理架桥）</strong>：傅里叶分析中有一条极其重要的<strong>卷积定理</strong>（4-2.2 节将在二维图像上专门运用它）：空间/时间域的卷积对应频率域的逐点相乘；对称地，<strong>时间域的逐点相乘对应频率域的卷积</strong>：</p>
${formula('b-sampling-convolution-formula',H`\mathcal F\{f*h\}=F(\Omega)H(\Omega),\qquad \mathcal F\{f\cdot p\}=\frac{1}{2\pi}\big(F*P\big)(\Omega)`)}
<p data-block-id="b-spectrum-copies-text"><strong>第四步（得出核心结论：频谱的无穷周期复制！）</strong>：因为采样 $f_s = f\cdot p$ 是时域相乘，它的频谱 $F_s(\Omega)$ 就是原信号频谱 $F(\Omega)$ 与频域冲激串 $P(\Omega)$ 做卷积。而任何函数与一个平移冲激 $\delta(\Omega - m\Omega_s)$ 做卷积，效果就是把该函数原封不动地搬移到 $m\Omega_s$ 处！于是，<strong>离散采样后的频谱，变成了原连续频谱每隔采样率 $f_s$（或角频率 $\Omega_s$）无限重复排列的周期拷贝</strong>：</p>
${formula('b-spectrum-copies-formula',H`F_s(\Omega)=\frac{1}{T_s}\sum_{m=-\infty}^{\infty}F(\Omega-m\Omega_s),\qquad X(e^{j\omega})=\sum_{n=-\infty}^{\infty}x[n]e^{-j\omega n}`)}
<p data-block-id="b-dtft-sampling-intro">上式右端直接写成离散样本 $x[n]$ 的求和，就是<strong>离散时间傅里叶变换（DTFT）</strong>，它的频率变量连续但频谱以 $2\pi$（对应物理频率 $f_s$）为周期无限循环。这幅“周期拷贝图景”瞬间解释了第二章采样不足造成的锯齿与摩尔纹：设原信号包含的最高频率为 $\mu_{\max}$，如果采样率足够高（$f_s > 2\mu_{\max}$，即著名的<strong>奈奎斯特采样定理</strong>），各个三角形频谱副本之间井水不犯河水，总能用低通滤波器完美还原原信号；一旦采样太稀疏导致 $f_s < 2\mu_{\max}$，相邻频谱副本的尾巴就会互相交叠相加——高频细节伪装成虚假的低频波纹混了进来，这就是无法事后挽回的<strong>混叠（Aliasing）</strong>！在下方实验中拖动采样率滑块即可亲眼看到副本分离与重叠交错的过程：</p>
${lab('dtft-sampling-lab','采样率、周期频谱副本与混叠（奈奎斯特准则）','将采样率 fₛ 从 8 慢慢调小到 4（小于三角频谱半宽 3 的两倍 6），观察右图相邻周期副本是如何撞在一起发生重叠变形（粉红色高亮区即混叠区）的。')}
<h2 data-block-id="b-dft-meaning-heading">4. 终点站：适合计算机数组计算的离散傅里叶变换（DFT）</h2>
<p data-block-id="b-dft-meaning-intro">DTFT 虽然处理了离散样本，但它的频率变量 $\omega$ 依然是连续实数，而且求和上下限是无穷大。实际处理一幅有限尺寸的数字图像时，我们手头只有有限个样本 $x[0], x[1], \ldots, x[N-1]$。在它的一个 $2\pi$ 频谱周期内均匀地采出 $N$ 个离散频率点 $\omega_k = 2\pi k/N$（$k=0, 1, \ldots, N-1$），就得到了输入是 $N$ 个数、输出也是 $N$ 个复数的<strong>离散傅里叶变换（DFT）</strong>：</p>
${formula('b-dft-sampling-formula',H`X[k]=\sum_{n=0}^{N-1}x[n]e^{-j2\pi kn/N},\qquad k=0,1,\ldots,N-1`)}
${table('rev-20261108-transform-map',['傅里叶家族成员','时域 / 空域信号特征','频域频谱特征（对称规律：周期 ↔ 离散）'],[['傅里叶级数（FS）','连续、以 T 为周期重复','离散谱线（非周期）'],['连续傅里叶变换（FT）','连续、非周期','连续频率函数（非周期）'],['离散时间傅里叶变换（DTFT）','离散序列、非周期','连续频率函数、以采样率（2π）为周期重复'],['离散傅里叶变换（DFT）','有限 N 点离散序列（隐含周期 N）','有限 N 点离散频谱（隐含周期 N，可直接编程计算）']])}
<p data-block-id="b-dft-meaning-conclusion">留意上表中那条美妙的对偶律：“<strong>一域周期，则另一域离散；一域离散，则另一域周期</strong>”。既然 DFT 在时域和频域都是离散的，它其实在<strong>数学上默认把有限的 $N$ 点序列（或 $M\times N$ 图像）看成首尾相接无限循环的一个周期</strong>——记住这个小小的伏笔，4-2.2 节图像频域滤波为什么要“补零”就全靠它来解释！</p>
<p data-block-id="b-dft-epicycle-lead">从另一个直观的几何视角来看，DFT 本质上是<strong>复数序列到复数序列的变换</strong>：平面上任意一条闭合多边形或闭合曲线，按顺序均匀采样后都可以看作复平面上的一个点序列 $z[n] = x_n + j y_n$；对其进行 DFT 并写回逆变换求和 $z[n] = \sum_{k} \left(\frac{1}{N}Z[k]\right) e^{j2\pi kn/N}$，其中每一个频率分量都对应复平面上一个<strong>以恒定角速度旋转的圆周运动</strong>（半径由幅值 $|Z[k]|/N$ 决定，初始角度由相位决定，转速与转向由频率下标 $k$ 决定）。把这些圆按“后一个圆的圆心挂载在前一个圆周向量的末端”层层嵌套运动，最末端的笔尖就能逼近并描绘出任意复杂的闭合曲线！在下方实验画布中一笔画出任意曲线（松手后自动首尾闭合），亲手体验用 DFT 旋转圆圈逼近曲线的过程：</p>
${lab('dft-epicycle-lab','用 DFT 嵌套旋转圆圈逼近闭合曲线（支持一笔手绘自动闭合）','直接在画布上按住鼠标画一笔任意形状（松手自动闭合），拖动滑块改变参与叠加的旋转圆圈个数，观察多个匀速圆周运动圆心相接如何逐步逼近多边形的折角与轮廓。')}
`));

cp('4-1','2','dft','离散傅里叶变换的意义','正交内积投影 · 复数实虚部与相位 · 四点手算与快速算法 FFT',reading(H`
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
<p data-block-id="b-a16f6286a2fd42dc">在正变换中，$n$ 是输入样本的位置下标，$k$ 是正在探测的<strong>频率</strong>下标（表示在全长 $N$ 个点内震荡 $k$ 周）。尽管这个公式乍看符号繁多，但仔细观察就会发现：一旦序列长度 $N$ 和当前要计算的频率点 $k$ 固定下来，随着 $n=0,1,\ldots,N-1$ 变化算出的那一串复指数 $e^{-j2\pi kn/N}$，不过是一组均匀分布在<strong>复平面单位圆</strong>上的固定权重系数，拿它们和输入序列 $x[n]$ 做一次内积点乘，就得到了 $X[k]$。写成 MATLAB 或 Python 代码其实都只有短短几行：</p>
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
<p data-block-id="b-ch4-mental-dft-lead">你可能不相信，一些特殊情况下的 DFT 可以直接口算——哪怕序列长度扩展到 8 点甚至更长，只要抓住直流项（$k=0$）与最高频奈奎斯特项（$k=N/2$）在单位圆上的特殊旋转因子，完全不用列任何三角函数就能一秒心算出来。试试下面这两道自测题：</p>
${quiz('dft-dc','对于上方四点实序列 x = [1, 2, 4, 4]，在本教材正变换公式下，直流项 X[0] 与序列算术均值分别是多少？',['11 与 11','11 与 2.75','2.75 与 11'],1,'k = 0 时所有复指数基均为 1，故 X[0] 等于全部样本之和 1+2+4+4 = 11；除以序列长度 N = 4 即得平均灰度 2.75（这正是逆变换公式前面有系数 1/N 的原因）。')}
${quiz('dft-8pt-mental','给定长度为 N = 8 的整数序列 x = [3, 1, 4, 2, 5, 1, 2, 2]，试直接口算它的直流分量 X[0] 与最高频分量 X[4] 分别是多少？',['X[0] = 20，X[4] = 8','X[0] = 20，X[4] = -8','X[0] = 10，X[4] = 8 - 2j','X[0] = 20，X[4] = 4'],0,'口算规律：① 当 k = 0 时，旋转因子恒为 e⁰ = 1，故 X[0] 就是全部 8 项直接求和：3+1+4+2+5+1+2+2 = 20；② 当 k = N/2 = 4 时，旋转因子为 e^{−j2π·4n/8} = e^{−jπn} = (−1)ⁿ，即交替正负的 [1, −1, 1, −1, 1, −1, 1, −1]，完全没有虚部！只需把相邻两项两两相减再相加：(3−1)+(4−2)+(5−1)+(2−2) = 2+2+4+0 = 8。')}

<h2 data-block-id="b-f6a03fe851fd48f3">5. 快速傅里叶变换（FFT）：化 $O(N^2)$ 为 $O(N\log_2 N)$ 的分治巧思</h2>
<p data-block-id="b-fda6dd4969f64595">按定义直接算 $N$ 点 DFT 相当于用一个 $N\times N$ 的复数矩阵乘列向量，需要做 $N^2$ 次复数乘法。对于一幅 $1024\times 1024$（一百万像素）的图像，直接二维按定义算需要上万亿次运算！1965 年库利与图基（Cooley–Tukey）普及的<strong>快速傅里叶变换（FFT）</strong>利用复指数旋转因子 $W_N = e^{-j2\pi/N}$ 的周期对称性（如 $W_N^{k+N/2} = -W_N^k$ 且 $W_N^2 = W_{N/2}$），把长度为 $N$ 的序列拆成<strong>偶数下标子序列 $E[k]$</strong> 和<strong>奇数下标子序列 $O[k]$</strong> 两半，算出两个 $N/2$ 点变换后只需一加一减（蝶形运算）就能拼出全部 $N$ 个结果：</p>
${formula('b-75196c2178cc47e1',H`X[k]=E[k]+W_N^k\,O[k],\qquad X[k+N/2]=E[k]-W_N^k\,O[k],\qquad W_N=e^{-j2\pi/N}`)}
<p data-block-id="b-0a9a5f552ecc406b">当 $N=2^p$ 时层层递归对半拆分，总运算量骤降为 $O(N\log_2 N)$。记住一句话就够了：<strong>FFT 并不是一种新的变换，它只是把同一个 DFT 算得快了成千上万倍的聪明算法</strong>，正是它让频率域图像处理真正走进了实用工程。</p>
`));
