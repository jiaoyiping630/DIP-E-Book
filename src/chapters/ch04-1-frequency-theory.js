/* 第 4-1 章：频率域理论基础 */
'use strict';

cp('4','0','ch4-intro','频率域滤波导读','第4-1章一维傅里叶变换与采样混叠 · 第4-2章二维频谱判读、高低通滤波与CT成像Radon变换*',reading(H`
<p data-block-id="b-ch4-intro-lead">第 3 章的所有运算都直接在像素网格 $(x,y)$ 上调灰度或滑窗口，直观好懂；<strong>既然空间域滑窗卷积就能做平滑和锐化，为什么还要费力气把图像变到频率域去处理？</strong>想两个典型场景就能豁然开朗：第一，面对铺满整幅画面的规则周期条纹或摩尔纹，空间小窗口束手无策，而在频率域里整片条纹会高度浓缩成孤立的几颗亮星，精准挖除即可复原（第 5.3 节）；第二，空间域使用大尺寸核卷积时计算量惊人，而在频率域里<strong>复杂的二维滑动卷积直接化作了同位置逐元素相乘 $G = H \cdot F$</strong>！为彻底打通这套“空—频转换”体系，本章分为<strong>理论基础（第 4-1 章）</strong>与<strong>二维图像滤波（第 4-2 章）</strong>上下两篇循序推进：</p>

<h2 data-block-id="b-ch4-intro-roadmap">第一部分（第 4-1 章 频率域理论基础）：在一维信号上打牢正交投影与离散采样地基</h2>
<p data-block-id="b-ch4-intro-p2">跨入二维图像之前，先在一维信号上弄懂“任何波形为什么能拆成正弦波之和”以及“离散采样如何影响频谱”：<a href="#fourier-series">4-1.1 节</a>借向量空间正交投影串起<strong>傅里叶级数（FS）$\to$ 傅里叶变换（FT）$\to$ 离散时间傅里叶变换（DTFT，采样引起频谱周期复制与混叠）$\to$ 离散傅里叶变换（DFT）</strong>的四步演进，当场完成四点 DFT 手算并选学快速傅里叶变换（<strong>FFT*</strong>）；<a href="#dft">4-1.2 节</a>则抛开连续积分，直接从 24 点离散序列与正余弦基的内积出发，给出频谱对称性与复数测相位的直观解释。</p>
${cf('b-ch4-1-intro-svg','ch4-1-four-transforms','第 4-1 章核心脉络：四类傅里叶变换（FS、FT、DTFT、DFT）的原始信号与变换频谱形态演进（一域周期 ↔ 另一域离散，一域非周期 ↔ 另一域连续）')}

<h2 data-block-id="b-ch4-2-intro-roadmap">第二部分（第 4-2 章 图像的频率域滤波）：从二维看谱识图到六步高低通滤波闭环</h2>
<p data-block-id="b-ch4-intro-p3">有了一维 DFT 基础，第 4-2 章正式把镜头转向二维图像：<a href="#spectrum">4-2.1 节</a>建立“频谱上一点对应空间域一幅二维平面条纹波”的核心直觉，阐明对数显示、频谱中心化以及<strong>相位谱承载物体位置与轮廓结构的主导地位</strong>；<a href="#frequency-padding">4-2.2 节</a>揭示二维卷积定理下隐含周期延拓带来的边界<strong>交叠错误</strong>及四周补零的原因；<a href="#frequency-filters">4-2.3 节</a>走通完整的<strong>频率域滤波步骤</strong>，系统对比理想、巴特沃斯与高斯低通/高通滤波器，并追溯理想阶跃截断引发<strong>振铃效应</strong>的空域根源；最后在选学小节 <a href="#radon-transform">4-2.4 节*</a>（源自冈萨雷斯教材第 5 章）中，看二维频谱的径向切片与一维高通滤波如何联手解开医学 <strong>CT 断层成像（Radon 变换与滤波反投影）</strong>的工程难题。</p>
${cf('b-ch4-intro-svg','ch4-2-intro-glpf-flow','第 4-2 章核心闭环（以建筑图像的频率域高斯低通滤波为例）：借二维卷积定理将空间滑窗卷积转化为频率域逐元素相乘 G = H · F')}

<h2 data-block-id="b-ch4-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch4-1-goal-1">理解傅里叶级数、傅里叶变换、离散时间傅里叶变换（DTFT）与离散傅里叶变换（DFT）的适用对象及“一域周期则另一域离散”的对偶关系，掌握奈奎斯特采样定理 $f_s \ge 2f_{\max}$。</li>
  <li data-block-id="b-ch4-goal-1">熟练独立完成 4 点、6 点、8 点序列的一维 DFT 手算（特别是直流项 $X[0]$ 与奈奎斯特项 $X[N/2]$），理解复数实部与虚部如何共同决定幅值与初相位。</li>
  <li data-block-id="b-ch4-goal-2">掌握二维频谱中心化（空域乘 $(-1)^{x+y}$ 与频域 <code>fftshift</code> 二选一）、对数显示以及相位谱的重要性。</li>
  <li data-block-id="b-ch4-goal-3">理解循环卷积交叠错误的成因与补零的原因，掌握频率域滤波的完整流程。</li>
  <li data-block-id="b-ch4-goal-4">掌握理想、巴特沃斯与高斯低通/高通传递函数的特性差异，能从空间域 $\operatorname{sinc}$ 旁瓣角度解释理想滤波器的振铃效应。</li>
</ul>

<h2 data-block-id="b-ch4-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch4-qp-list">
  <li><strong>四类傅里叶变换的对应关系</strong>：傅里叶级数用于连续周期信号；令周期趋于无穷即过渡为非周期信号的傅里叶变换；<strong>离散时间傅里叶变换（DTFT）</strong>使原频谱以采样率 $f_s=1/\Delta T$ <strong>周期性无穷复制</strong>，满足 $f_s \ge 2f_{\max}$ 时相邻频谱副本分离不混叠；DFT 是 <strong>DTFT 取一个周期再均匀采样的版本，使其适配计算机存储</strong>。<a class="qp-ref" href="#fourier-series">4-1.1 节</a></li>
  <li><strong>一维 DFT 手算与高频特例</strong>：<strong>应能够按定义 $X[k]=\sum_{n=0}^{N-1} x[n]e^{-j2\pi kn/N}$ 独立手算短序列（如 4 点、8 点）的一维 DFT</strong>；其中直流项恒为序列之和 $X[0]=\sum x[n]$，偶数长序列的奈奎斯特高频项恒为正负交替之和 $X[N/2]=\sum (-1)^n x[n]$。<a class="qp-ref" href="#fourier-series">4-1.1 节</a></li>
  <li><strong>实部/虚部与幅值/相位的易错辨析</strong>：DFT 展开同时包含 $\cos$（实部 $a$）与 $-\sin$（虚部 $b$），但<strong>绝不是 $\cos$ 单独决定幅值、$\sin$ 单独决定相位</strong>——信号平移会同时改变余弦与正弦投影值，幅值 $\sqrt{a^2+b^2}$ 与相位 $\operatorname{atan2}(b,a)$ 均由实部与虚部共同决定。<a class="qp-ref" href="#dft">4-1.2 节</a></li>
  <li><strong>二维频谱核心性质</strong>：直流项 $F(0,0)=\sum\sum f(x,y)=MN\bar{f}$ 正比于全图平均灰度；实值图像频谱具有<strong>共轭中心对称性</strong> $F(-u,-v)=F^*(u,v)$；空间域旋转 $\theta_0$ 时频谱同向旋转 $\theta_0$；<strong>相位谱外观虽不直观，却承载物体位置与轮廓结构，至关重要</strong>。<a class="qp-ref" href="#spectrum">4-2.1 节</a></li>
  <li><strong>频谱中心化、对数显示与功率谱</strong>：偶数尺寸图像在空间域乘 $(-1)^{x+y}$ 等价于将零频移至对称中心（与频域四象限对调同效）；可视化幅度谱常借 $\log(1+|F|)$ 压缩动态范围，功率谱定义为 $P(u,v)=|F(u,v)|^2=\Re(F)^2+\Im(F)^2$。<a class="qp-ref" href="#spectrum">4-2.1 节</a></li>
  <li><strong>二维卷积定理与补零目的</strong>：空域卷积 $\leftrightarrow$ 频域相乘、空域相乘 $\leftrightarrow$ 频域卷积；频域滤波前将图像补零扩展（常取 $2M\times 2N$），根本目的是<strong>消除 DFT 隐含周期延拓导致的循环卷积交叠错误</strong>。<a class="qp-ref" href="#frequency-padding">4-2.2 节</a></li>
  <li><strong>频域滤波流程、高低通互补与振铃效应</strong>：补零 $\to$ 中心化正变换 $\to$ 乘实值中心对称传递函数 $H(u,v)$ $\to$ 去中心化逆变换取实部 $\to$ 裁剪回原尺寸；高通与低通满足 $H_{\mathrm{HP}}=1-H_{\mathrm{LP}}$；<strong>理想低通（ILPF）因频域阶跃截断对应空域振荡 $\operatorname{sinc}$ 旁瓣而产生明显振铃效应</strong>，高斯低通（GLPF）无振铃，巴特沃斯（BLPF）阶数越高越接近理想滤波器、振铃越明显。<a class="qp-ref" href="#frequency-filters">4-2.3 节</a></li>
</ul>
${callout('b-ch4-intro-note','编程与符号约定','第 4-2 章讨论的频率域滤波器 H(u,v) 默认为非负实值中心对称矩阵（按对称中心缩放各频点幅值，不改变相位）。编写 MATLAB / Python 代码时务必保持移位配对：正变换后用 fftshift 将零频移至中心与 H 相乘，逆变换 ifft2 前必须先调用 ifftshift 还原至四角，最后取 real 消除浮点舍入虚部并裁剪左上角 M×N 原图区域。')}
`));

cp('4-1','1','fourier-series','离散傅里叶变换的理论基础','傅里叶级数展开 · 采样混叠与 DTFT · DFT 手算 · 快速算法 FFT*',reading(H`
<p data-block-id="b-5594bbcb201c4425">频率域图像处理从一个奇妙又朴素的想法出发：<strong>无论一个信号看起来多么复杂曲折，能不能把它拆解成若干个简单正弦波、余弦波的叠加？</strong>如果能拆开，原本在像素网格上纠缠不清的周期条纹、柔和背景与锐利边缘，就会按“变化快慢（频率）”各就各位。本节从<strong>连续周期信号的傅里叶级数分解</strong>出发，依次过渡到傅里叶变换（FT）、离散时间傅里叶变换（DTFT），直至本章广泛用于数字图像的<strong>离散傅里叶变换（DFT）</strong>与快速算法（FFT*）。</p>
<h2 data-block-id="b-fourier-series-heading">1. 傅里叶级数：用平滑正弦波拼出锐利方波</h2>
<p data-block-id="b-fourier-series-intro">法国数学家傅里叶指出，任何满足基本可积条件的周期为 $T$ 的信号 $f(t)$，都可以表示为不同频率的正弦波与余弦波之和。哪怕是棱角分明、瞬间跳变的理想方波，只要把基波与更高倍频的奇次谐波一项项叠加上去，也能越来越逼近它的形状。在下方实验中改变叠加的奇次谐波项数，并从三维时频视角观察两域的几何对应：沿频率轴方向看去是一排离散谱线（stem），转过 $90^\circ$ 沿时间轴看去，每一根谱线正是一条正弦时序信号，各阶正弦波叠加起来便逐步逼近方波。</p>
${lab('fourier-series-lab','用正弦奇次谐波逐步合成方波','拖动滑块在 1 ~ 15 项奇次谐波间调节，观察左上合成方波（留意跳变角点附近约 9% 的吉布斯过冲）与右上频谱线；按住下方三维图拖拽旋转视角，直观观察每根频域谱线沿时间轴展开的正弦波形及其叠加过程。')}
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
${disclosure('复数与欧拉公式：把正弦和余弦合二为一',H`<p data-block-id="rev-261108-complex-primer">每次都分开写 $\cos$ 和 $\sin$ 两串公式显得有些繁琐。借助欧拉公式 $e^{j\theta}=\cos\theta+j\sin\theta$（其中虚数单位满足 $j^2=-1$），一个复数 $R+jI$ 可以同时装下余弦与正弦两路正交分量：其模长 $\sqrt{R^2+I^2}$ 给出合成振幅，辐角 $\operatorname{atan2}(I,R)$ 给出初相位。将 $\cos\theta=(e^{j\theta}+e^{-j\theta})/2$ 与 $\sin\theta=(e^{j\theta}-e^{-j\theta})/(2j)$ 代入傅里叶级数，就能合并成极其简洁的复指数形式：$f(t)=\sum_{n=-\infty}^{\infty}c_n e^{j n\omega_0 t}$，其中复系数 $c_n=\frac{1}{T}\int_{-T/2}^{T/2}f(t)e^{-j n\omega_0 t}\,dt$（正负下标 $c_n$ 与 $c_{-n}$ 互为共轭，成对合起来正好还原一个实正弦波）。</p>`)}
<h2 data-block-id="b-fourier-transform-heading">2. 从傅里叶级数到傅里叶变换（FT）</h2>
<p data-block-id="b-fourier-transform-intro">现实中的一张照片并不是无限循环的周期信号，怎么把傅里叶级数推广到非周期信号？思路很巧妙：在脉冲两侧不断补零，把重复周期 $T$ 越拉越长，直至 $T\to\infty$。随着 $T$ 增大，相邻谐波的频率间隔 $\Delta\omega = 2\pi/T$ 越来越密；虽然单个级数系数 $c_k$ 因除以了 $T$ 而按比例变小，但乘上周期后的量 $T\cdot c_k$ 却始终稳稳落在同一条固定的包络曲线上——当 $T\to\infty$ 时，离散谱线最终连成一片连续的频率函数，这就是<strong>傅里叶变换（FT）</strong>：</p>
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
<p data-block-id="b-sampling-convolution-text"><strong>第三步（借助卷积定理架桥）</strong>：傅里叶分析中有一条极其重要的<strong>卷积定理</strong>：空间/时间域的卷积对应频率域的逐点相乘；对称地，<strong>时间域的逐点相乘对应频率域的卷积</strong>：</p>
${formula('b-sampling-convolution-formula',H`\mathcal F\{f*h\}=F(\Omega)H(\Omega),\qquad \mathcal F\{f\cdot p\}=\frac{1}{2\pi}\big(F*P\big)(\Omega)`)}
<p data-block-id="b-spectrum-copies-text"><strong>第四步（得出核心结论：频谱的无穷周期复制！）</strong>：因为采样 $f_s = f\cdot p$ 是时域相乘，它的频谱 $F_s(\Omega)$ 就是原信号频谱 $F(\Omega)$ 与频域冲激串 $P(\Omega)$ 做卷积。而任何函数与一个平移冲激 $\delta(\Omega - m\Omega_s)$ 做卷积，效果就是把该函数原封不动地搬移到 $m\Omega_s$ 处！于是，<strong>离散采样后的频谱，变成了原连续频谱每隔采样率 $f_s$（或角频率 $\Omega_s$）无限重复排列的周期拷贝</strong>：</p>
${formula('b-spectrum-copies-formula',H`F_s(\Omega)=\frac{1}{T_s}\sum_{m=-\infty}^{\infty}F(\Omega-m\Omega_s),\qquad X(e^{j\omega})=\sum_{n=-\infty}^{\infty}x[n]e^{-j\omega n}`)}
<p data-block-id="b-dtft-sampling-intro">上式右端直接写成离散样本 $x[n]$ 的求和，就是<strong>离散时间傅里叶变换（DTFT）</strong>，它的频率变量连续但频谱以 $2\pi$（对应物理频率 $f_s$）为周期无限循环。这幅“周期拷贝图景”瞬间解释了第二章采样不足造成的锯齿与摩尔纹：设原信号包含的最高频率为 $\mu_{\max}$，如果采样率足够高（$f_s \gt 2\mu_{\max}$，即著名的<strong>奈奎斯特采样定理</strong>），各个三角形频谱副本之间井水不犯河水，总能用低通滤波器完美还原原信号；一旦采样太稀疏导致 $f_s \lt 2\mu_{\max}$，相邻频谱副本的尾巴就会互相交叠相加——高频细节伪装成虚假的低频波纹混了进来，这就是无法事后挽回的<strong>混叠（Aliasing）</strong>！在下方实验中拖动采样率滑块即可亲眼看到副本分离与重叠交错的过程：</p>
${lab('dtft-sampling-lab','采样率、周期频谱副本与混叠（奈奎斯特准则）','将采样率 fₛ 从 8 慢慢调小到 4（小于三角频谱半宽 3 的两倍 6），观察右图相邻周期副本是如何撞在一起发生重叠变形（粉红色高亮区即混叠区）的。')}

<h2 data-block-id="b-dft-meaning-heading">4. 终点站：适合计算机数组计算的离散傅里叶变换（DFT）</h2>
<p data-block-id="b-dft-meaning-intro">DTFT 虽然处理了离散样本，但它的频率变量 $\omega$ 依然是连续实数，而且求和上下限是无穷大。实际处理一幅有限尺寸的数字图像时，我们手头只有有限个样本 $x[0], x[1], \ldots, x[N-1]$。在 DTFT 的一个 $2\pi$ 频谱周期内均匀地采出 $N$ 个离散频率点 $\omega_k = 2\pi k/N$（$k=0, 1, \ldots, N-1$），就得到了输入是 $N$ 个数、输出也是 $N$ 个复数的<strong>离散傅里叶变换（DFT）</strong>及其逆变换（IDFT）：</p>
${formula('b-dft-sampling-formula',H`X[k]=\sum_{n=0}^{N-1}x[n]e^{-j2\pi kn/N},\qquad x[n]=\frac{1}{N}\sum_{k=0}^{N-1}X[k]e^{j2\pi kn/N}\qquad(k,n=0,1,\ldots,N-1)`)}
<p data-block-id="rev-20261108-dft-fourpoint">检验自己是否真懂了 DFT 公式，最好的办法就是当场亲手算一次四点序列 $x=[1, 2, 4, 4]$（$N=4$）。由于 $N=4$ 时复平面单位圆的四等分点恰好是最好算的 $1, -j, -1, j$（分别对应角度 $0, -\pi/2, -\pi, -3\pi/2$）：</p>
<ul>
  <li data-block-id="b-4pt-k0">当 $k=0$（直流分量）时，四个旋转因子全是 $e^0 = 1$，直接把样本加起来：$X[0] = 1 + 2 + 4 + 4 = 11$；</li>
  <li data-block-id="b-4pt-k1">当 $k=1$ 时，旋转因子依次转 $-90^\circ$ 取 $1, -j, -1, j$，逐项相乘相加：$X[1] = 1(1) + 2(-j) + 4(-1) + 4(j) = -3 + 2j$。</li>
</ul>
<p data-block-id="b-one-dft-intro">剩下的 $X[2]$ 和 $X[3]$ 是多少？不妨先独立动笔算出结果，再展开下方解答核对：</p>
${exercise('dft-4pt', {
  badge: '手算推演题',
  title: '四点离散序列 x = [1, 2, 4, 4] 的 DFT 完整手算与逆变换核对',
  prompt: H`
    <p>对长度 $N = 4$ 的实序列 $x = [1, 2, 4, 4]$，按一维 DFT 正变换公式：</p>
    ${formula('b-ex-dft4-eq', H`X[k] = \sum_{n=0}^{3} x[n]\,e^{-j2\pi kn/4},\qquad k = 0, 1, 2, 3`)}
    <p>试分别写出 $X[0],\, X[1],\, X[2],\, X[3]$ 的复数值及对应的幅值 $|X[k]|$，并检验 $\frac{1}{4}\sum_{k=0}^{3} X[k]$ 是否还原首项 $x[0]=1$。</p>
  `,
  hint: '当 k = 2 时，旋转因子 e^{−jπn} = (−1)ⁿ 依次为 [1, −1, 1, −1]；当 k = 3 时，旋转因子依次为 [1, j, −1, −j]（恰好是 k = 1 的复共轭）。',
  answer: H`
    <p><strong>解：</strong>将 $N=4$ 时各频点在单位圆上的旋转因子逐项代入求和：</p>
    <ul>
      <li>$k=0$（权重 $[1, 1, 1, 1]$）：$X[0] = 1 + 2 + 4 + 4 = 11$；</li>
      <li>$k=1$（权重 $[1, -j, -1, j]$）：$X[1] = 1 - 2j - 4 + 4j = -3 + 2j$，幅值 $|X[1]| = \sqrt{(-3)^2 + 2^2} = \sqrt{13} \approx 3.606$；</li>
      <li>$k=2$（奈奎斯特交替权重 $[1, -1, 1, -1]$）：$X[2] = 1 - 2 + 4 - 4 = -1$，幅值 $|X[2]| = 1$；</li>
      <li>$k=3$（权重 $[1, j, -1, -j]$，与 $X[1]$ 互为复共轭）：$X[3] = 1 + 2j - 4 - 4j = -3 - 2j$，幅值 $|X[3]| = \sqrt{13} \approx 3.606$。</li>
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
<p data-block-id="b-ch4-mental-dft-lead">对于任意偶数长度的序列，直流项（$k=0$，权重全为 $1$）与最高频奈奎斯特项（$k=N/2$，权重正负交替为 $(-1)^n$）完全不用列三角函数，一秒即可口算：</p>
${quiz('dft-dc','对于上方四点实序列 x = [1, 2, 4, 4]，在本教材正变换公式下，直流项 X[0] 与序列算术均值分别是多少？',['11 与 11','11 与 2.75','2.75 与 11'],1,'k = 0 时所有复指数基均为 1，故 X[0] 等于全部样本之和 1+2+4+4 = 11；除以序列长度 N = 4 即得平均灰度 2.75（这正是逆变换公式前面有系数 1/N 的原因）。')}
${quiz('dft-8pt-mental','给定长度为 N = 8 的整数序列 x = [3, 1, 4, 2, 5, 1, 2, 2]，试直接口算它的直流分量 X[0] 与最高频分量 X[4] 分别是多少？',['X[0] = 20，X[4] = 8','X[0] = 20，X[4] = -8','X[0] = 10，X[4] = 8 - 2j','X[0] = 20，X[4] = 4'],0,'口算规律：① 当 k = 0 时，旋转因子恒为 e⁰ = 1，故 X[0] 就是全部 8 项直接求和：3+1+4+2+5+1+2+2 = 20；② 当 k = N/2 = 4 时，旋转因子为 e^{−j2π·4n/8} = e^{−jπn} = (−1)ⁿ，即交替正负的 [1, −1, 1, −1, 1, −1, 1, −1]，只需把相邻两项两两相减再相加：(3−1)+(4−2)+(5−1)+(2−2) = 2+2+4+0 = 8。')}
${codeExample('b-code-dft-core', {
  title: '按定义直接计算单个频率点 X[k] 与内置 FFT 对照',
  matlab: {
    filename: 'dft_definition_vs_fft.m',
    key: H`N = numel(x);
n = 0:N-1;
k = 1;                         % 指定要计算的频率下标 k
basis = exp(-1j*2*pi*k*n/N);   % 单位圆上的复指数旋转因子
Xk = sum(x .* basis);          % 逐项相乘再求和`,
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

% ===== 3. 调用 IFFT 恢复原序列并核对数值误差 =====
x_recovered = ifft(X);
disp('DFT 结果：'); disp(X_by_definition);
fprintf('DFT 定义与 fft 的最大差异：%.3g\n', max(abs(X_by_definition - X)));
fprintf('IFFT 恢复与原序列的最大差异：%.3g\n', max(abs(x - x_recovered)));`,
    env: '基础 MATLAB 即可运行：可见定义求和与内置 fft 的差异在 10⁻¹⁵ 机器精度量级。',
    note: '把 k 从 0 循环到 N−1，就算出了全部 N 个 DFT 系数，结果与内置 fft(x) 完全一致。'
  },
  python: {
    filename: 'dft_definition_vs_fft.py',
    env: '仅依赖 numpy：pip install numpy',
    key: H`N = len(x)
n = np.arange(N)
k = 1                                   # 指定要计算的频率下标 k
basis = np.exp(-1j * 2 * np.pi * k * n / N)
Xk = np.sum(x * basis)                  # 逐项相乘再求和`,
    full: H`import numpy as np

x = np.array([1, 2, 4, 4], dtype=float)
N = len(x)
n = np.arange(N)

# 1. 按求和定义逐项计算 DFT
X_by_def = np.array([np.sum(x * np.exp(-1j * 2 * np.pi * k * n / N)) for k in range(N)])

# 2. 调用 NumPy 快速傅里叶变换与逆变换
X_fft = np.fft.fft(x)
x_ifft = np.fft.ifft(X_fft)

for k in range(N):
    print(f'k={k}: X[k] = {X_by_def[k]:.4f}, |X[k]| = {np.abs(X_by_def[k]):.4f}')
print('DFT 定义与 np.fft.fft 最大差异:', np.max(np.abs(X_by_def - X_fft)))
print('IFFT 恢复与原序列最大差异:', np.max(np.abs(x - x_ifft)))`,
    note: 'NumPy 的 np.fft.fft / ifft 与教材及 MATLAB 采用完全一致的正逆变换归一化约定（1/N 放在逆变换前）。'
  }
})}

${table('rev-20261108-transform-map',['傅里叶家族成员','时域 / 空域信号特征','频域频谱特征（对称规律：周期 ↔ 离散）'],[['傅里叶级数（FS）','连续、以 T 为周期重复','离散谱线（非周期）'],['傅里叶变换（FT）','连续、非周期','连续频率函数（非周期）'],['离散时间傅里叶变换（DTFT）','离散序列、非周期','连续频率函数、以采样率（2π）为周期重复'],['离散傅里叶变换（DFT）','有限 N 点离散序列（隐含周期 N）','有限 N 点离散频谱（隐含周期 N，适配计算机存储）']])}
<p data-block-id="b-dft-meaning-conclusion">留意上表中那条美妙的对偶律：“<strong>一域周期，则另一域离散；一域离散，则另一域周期</strong>”。既然 DFT 在时域和频域都是离散的，它其实在<strong>数学上默认把有限的 $N$ 点序列（或 $M\times N$ 图像）看成首尾相接无限循环的一个周期</strong>——记住这个小小的伏笔，4-2.2 节图像频域滤波为什么要“补零”就全靠它来解释！</p>

<h2 data-block-id="b-f6a03fe851fd48f3">5. 从 DFT 到快速傅里叶变换（FFT）*</h2>
<p data-block-id="b-fda6dd4969f64595">快速傅里叶变换的系统推导属于《数字信号处理》课程范畴，本节仅从矩阵分块视角展示其降维加速巧思。如果把 $N$ 点 DFT 的 $N$ 个求和式全部展开，可以发现每一项指数里都重复出现同一个共性底数（下图绿色高亮部分）。令 $w = e^{-j2\pi/N}$，整套 DFT 就化为了一个 $N\times N$ 系数矩阵 $F_N$ 与输入列向量 $\mathbf{x}$ 的矩阵乘法 $\mathbf{X} = F_N\mathbf{x}$，直接相乘需要 $N^2$ 次复数乘法（$O(N^2)$）：</p>
${cf('b-ch4-1-fft-common-fig','ch4-1-fft-common-w','提取 DFT 展开式中的绿色共性旋转底数 w = exp(−j2π/N)，将 N 点 DFT 整理为 N×N 矩阵乘法 X = F_N x')}
<p data-block-id="b-fft-f6-explain">怎么把 $O(N^2)$ 的矩阵乘法大刀阔斧地削减掉？以 $N=6$（旋转底数 $w = e^{-j2\pi/6}$）为例：把原矩阵 $F_6$ 的<strong>偶数列（绿，$n=0,2,4$）</strong>移到左半边、<strong>奇数列（粉，$n=1,3,5$）</strong>移到右半边得到 $\widetilde{F}_6$，再沿正中间十字切开，这个 $6\times 6$ 矩阵立刻分裂成了四个高度关联的 $3\times 3$ 小矩阵块！利用单位圆上 $w_6^2 = w_3$（6 等分走 2 步等于 3 等分走 1 步）、$w_6^6 = 1$ 与 $w_6^3 = -1$（转半圈反号），四个子块全部都能用同一个 $3\times 3$ 的小 DFT 矩阵 $F_3$ 表示出来：</p>
${cf('b-ch4-1-fft-f6-fig','ch4-1-fft-f6-blocks','以 6×6 DFT 矩阵 F₆ 为例的分块分解：按偶数列（绿）与奇数列（粉）重排后，四个 3×3 子块分别化为 F₃、F₃、D₃F₃ 与 −D₃F₃')}
<p data-block-id="b-fft-general-lead">推广到任意偶数长度 $N$，将输入序列同样按偶数下标 $\mathbf{x}_{\mathrm{even}}$ 与奇数下标 $\mathbf{x}_{\mathrm{odd}}$ 重排，并记对角旋转因子矩阵 $D_{N/2}=\operatorname{diag}(1, w, w^2, \dots, w^{N/2-1})$，$N$ 点 DFT 矩阵乘法就分解为（Cooley–Tukey 分治公式）：</p>
${formula('b-75196c2178cc47e1',H`\mathbf{X}=\begin{bmatrix}I & D_{N/2}\\I & -D_{N/2}\end{bmatrix}\begin{bmatrix}F_{N/2} & \mathbf{0}\\\mathbf{0} & F_{N/2}\end{bmatrix}\begin{bmatrix}\mathbf{x}_{\mathrm{even}}\\\mathbf{x}_{\mathrm{odd}}\end{bmatrix}\quad\Longleftrightarrow\quad \begin{cases}\mathbf{X}_{\text{前半}}=\mathbf{E}+D_{N/2}\mathbf{O}\\\mathbf{X}_{\text{后半}}=\mathbf{E}-D_{N/2}\mathbf{O}\end{cases}`)}
<p data-block-id="b-0a9a5f552ecc406b">原本要做 $N^2$ 次乘法的 $N$ 点变换，瞬间拆成了两个规模减半的 $N/2$ 点变换（$\mathbf{E}=F_{N/2}\mathbf{x}_{\mathrm{even}}$ 与 $\mathbf{O}=F_{N/2}\mathbf{x}_{\mathrm{odd}}$）外加一加一减的组合！当 $N=2^p$ 时，把这种奇偶对半拆分一路递归 $\log_2 N$ 层，总运算量便从 $O(N^2)$ 骤降为 $O(N\log_2 N)$。记住一句话就够了：<strong>FFT 并不是一种新的变换，它只是利用旋转因子矩阵的分块冗余把同一个 DFT 算得快了成千上万倍的聪明算法</strong>。</p>
`));

cp('4-1','2','dft','离散傅里叶变换的另一视角','通过余弦投影找频率与对称性 · 平移信号与负正弦复数相位 · 24 点三分量信号拆解',reading(H`
<p data-block-id="b-968dd109fe144d31">上一节我们顺着连续信号积分与采样的脉络推导出了一维 DFT 公式；现在不妨抛开连续函数与冲激串，换一种纯离散的视角把问题直接摆在桌面上：假设有一个长度为 $N=24$ 的离散信号 $x[n]\;(n=0,1,\ldots,23)$，<strong>我们想知道可以用哪些“基本信号”把它线性组合（合成）出来</strong>。这里所说的“基本信号”（即<strong>基</strong>），是指在 $24$ 个时间步长内完整震荡了不同周期数 $k$ 的正余弦信号——例如 $k=0$ 是不震荡的常数序列，$k=1$ 在 $24$ 个时间步内震荡 $1$ 个周期，$k=2$ 震荡 $2$ 个周期……下图展示了若干具有代表性的长度为 $24$ 的余弦基（橙色虚线画出了对应的连续余弦信号）：</p>
${cf('b-ch4-1-alt-bases-fig','ch4-1-alt-cos-bases','长度为 24 的代表性余弦基（k = 0 独占首行，k = 1 与 23、2 与 22、3 与 21 成对同行）：橙色虚线为连续余弦信号，可见 k 与 24−k 的连续频率虽不同，但在全部 24 个离散采样格点上的数据一模一样')}
<p data-block-id="b-alt-intro-inverse">有了这组候选基信号，核心问题就可以直接摆出来了：<strong>如果只给定一串长度为 $24$ 的未知信号，你能算出它究竟是由哪些基、按怎样的权重构成的吗？</strong>让我们从最简单的情况开始。</p>

<h2 data-block-id="b-7c03481e85b44d2e">1. 通过投影找到基：单频信号的频率探测与对称性</h2>
<p data-block-id="b-alt-step1-p1">先看下面这串长度为 $N=24$ 的离散信号 $x_1[n]$。如果直接把这个信号交给你，对照上一幅图里的各个候选余弦基，你能看出它是如何构成的吗？</p>
${cf('b-ch4-1-alt-s1-sig-fig','ch4-1-alt-step1-signal','待分析的 24 点离散信号 x₁[n]（n = 0, 1, …, 23）')}
<p data-block-id="b-alt-step1-p2b">单凭肉眼对比你很快就能回答：它在 $24$ 个采样点内恰好完整震荡了 $2$ 个周期、峰值为 $1$，跟前面 <strong>$k=2$（或者 $k=22$）的余弦基</strong>长得一模一样，那它自然就是由这支基构成的：</p>
${formula('b-alt-step1-eq',H`x_1[n]=\cos\!\left(2\pi\cdot\frac{2n}{24}\right),\qquad n=0,1,\ldots,23`)}
<p data-block-id="b-alt-step1-p2"><strong>但计算机并不具备人类这样一眼辨认波形长相的观察能力，那它会怎么算呢？</strong>回顾向量空间的知识：一个信号里含有多少某种成分（基），对应的权重就是它在该基方向上的<strong>坐标</strong>；而坐标可以用信号向对应的基上做<strong>投影</strong>得到。这里类比向量的点积，我们把两支离散信号的<strong>投影</strong>定义为它们<strong>逐元素相乘再相加</strong>，即依次拿待分析信号与 $24$ 支候选余弦基 $\cos\!\left(2\pi\frac{kn}{24}\right)\;(k=0,1,\ldots,23)$ 做逐点乘积求和：$C_{\cos}[k]=\sum_{n=0}^{23}x_1[n]\cos\!\left(2\pi\frac{kn}{24}\right)$：</p>
${cf('b-ch4-1-alt-s1-fig','ch4-1-alt-step1-cos','24 点单频余弦序列向各频率余弦基做内积投影：(a) 频率不匹配（如 k=1）时乘积正负抵消为 0；(b)(c) 仅 k=2 与对称位置 k=22 累加得出整洁的 12，除以 N/2=12 即精确还原振幅 1')}
<p data-block-id="b-alt-step1-p3">结果一目了然：凡是频率对不上的候选基（如 $k=1,3,4,\ldots$），正负乘积在一个完整周期内全部互相抵消，总和严格等于 $0$；唯独在真实频率 <strong>$k=2$</strong> 处，每一项乘积都是非负的 $\cos^2\!\left(2\pi\frac{2n}{24}\right)$，累加得到整整齐齐的 <strong>$12$</strong>——恰好等于 $\frac{N}{2}$<strong>，除以 $12$ 就立刻算出了原信号的系数（振幅）$12 \div 12 = 1$</strong>！</p>
<p data-block-id="b-alt-step1-sym">同时留意右端那个同样高达 $12$ 的孪生尖峰 <strong>$k = 24 - 2 = 22$</strong>：为什么“$24$ 步震荡 $22$ 周”也会被筛出来？因为在整数采样格点 $n$ 上，$2\pi n$ 恰是整圈的倍数，三角恒等式给出 $\cos\!\left(2\pi\frac{(N-k)n}{N}\right)=\cos\!\left(2\pi n - 2\pi\frac{kn}{N}\right)=\cos\!\left(2\pi\frac{kn}{N}\right)$——<strong>第 $N-k$ 号余弦基在全部 $24$ 个离散点上的取值，与第 $k$ 号余弦基逐点完全相同！</strong>这就是实信号离散频谱左右对称的根本原因。</p>

<h2 data-block-id="b-23e5c12c924c47d2">2. 正弦与相位：把信号平移后为什么必须引入复数？</h2>
<p data-block-id="b-b7749d80daf34954">看起来我们已经掌握了一个很管用的方法：只需要把原信号依次向各个余弦基做投影，就能够得到构成该信号的基的系数。但在我们下结论之前，不妨考虑一个相似的问题——<strong>真实信号仍然由 $k=2$ 的基构成，但含有初始相位 $\theta = \frac{\pi}{3}$</strong>：</p>
${formula('b-alt-step2-sig',H`x_2[n]=\cos\!\left(2\pi\cdot\frac{2n}{24}+\frac{\pi}{3}\right),\qquad n=0,1,\ldots,23`)}
<p data-block-id="b-alt-step2-p2">如果此时仍然只按余弦基 $\cos\!\left(2\pi\frac{kn}{24}\right)$ 投影，会发生什么？观察下方平移后的信号、$k=2$ 的余弦基以及逐点乘积下方的有符号面积：由于波形错开了相位，原本全为非负的乘积出现了橙色负面积抵消，$k=2$ 处的投影累加和从 $12$ 缩水为 $\mathbf{6}$！倘若仅靠余弦投影去还原信号，得到的将是 $\frac{6}{12}\cos\!\left(2\pi\frac{2n}{24}\right)=\mathbf{0.5\cos\!\left(2\pi\frac{2n}{24}\right)}$——<strong>不仅振幅从 $1$ 缩水成了 $0.5$，平移角 $\frac{\pi}{3}$ 也彻底丢失了</strong>（更极端地，若平移 $\frac{\pi}{2}$ 变成纯正弦波，正负乘积面积将完全抵消为 $0$，整条波漏检！）：</p>
${cf('b-ch4-1-alt-s2-prod-fig','ch4-1-alt-step2-cos-prod','平移后的信号 x₂[n]、k = 2 的余弦基以及逐点乘积有符号面积图：波形错开相位后出现负乘积面积抵消，导致 24 点累加总和从 12 降至 +6')}
<p data-block-id="b-alt-step2-p3">再审视余弦投影的结果，其中最奇怪的现象就是<strong>左右对称性</strong>（$k$ 与 $24-k$ 的投影值恒相等，$24$ 个输出里有一半是重复冗余的）——这意味着单靠余弦投影，原始信号的信息并没有被充分捕获！倘若我们再派出一支与之正交的<strong>负正弦探测基 $-\sin\!\left(2\pi\frac{kn}{24}\right)$</strong>，同样将信号向负正弦基逐点相乘再相加呢？先像上面一样观察 $k=2$ 时的负正弦探测基（下图左）以及信号与它逐点相乘的正负面积图（下图右）：由于左移 $\frac{\pi}{3}$ 后的波形恰好与负正弦基大面积同号对齐，右图中绿色正乘积面积占了绝对优势，24 点累加求和得出 $\mathbf{+6\sqrt{3}\approx +10.39}$（而在对称频点 $k=22$ 处，因 $-\sin(2\pi\frac{22n}{24}) = +\sin(2\pi\frac{2n}{24})$ 恰好整体反号，累加和变为 $\mathbf{-6\sqrt{3}}$）：</p>
${cf('b-ch4-1-alt-s2-sin-prod-fig','ch4-1-alt-step2-sin-prod','平移后的信号 x₂[n] 向 k = 2 负正弦探测基投影：(a) k = 2 的负正弦探测基 −sin(2π·2n/24)（蓝色点线为平移信号 x₂[n]）；(b) 逐点相乘有符号面积图，正面积显著占优，24 点累加总和为 +6√3 ≈ +10.39')}
<p data-block-id="b-alt-step2-p3b">把余弦投影作为<strong>实部</strong>、负正弦投影作为<strong>虚部</strong>组合成复数（借助欧拉公式 $\cos\alpha - j\sin\alpha = e^{-j\alpha}$），就得到了下方全部 $24$ 个频点的实部、虚部谱柱（Stem 图），DFT 公式的完整面貌也随之豁然开朗：</p>
${formula('b-ac7510a3c95f44ab',H`X[k]=\underbrace{\sum_{n=0}^{N-1}x[n]\cos\!\left(\frac{2\pi kn}{N}\right)}_{\text{实部 }\operatorname{Re}X[k]}+j\underbrace{\sum_{n=0}^{N-1}x[n]\left[-\sin\!\left(\frac{2\pi kn}{N}\right)\right]}_{\text{虚部 }\operatorname{Im}X[k]}=\sum_{n=0}^{N-1}x[n]e^{-j2\pi kn/N}`)}
${cf('b-ch4-1-alt-s2-fig','ch4-1-alt-step2-phase','平移信号 x₂[n] = cos(2π·2n/24 + π/3) 的双路投影与复数合成：(a) 仅靠余弦还原导致振幅减半且丢相位；(b)(c) 余弦实部得 +6，负正弦虚部得 +6√3（k=22 处虚部反号为 −6√3，呈共轭对称）；(d) 合成复数 X[2] = 6 + j6√3 的模长 12 找回振幅 1，相角 π/3 恰好对应初相位')}
<p data-block-id="b-70e8d926077d48d0">对照上图右侧的复平面直角三角形，实部 $6$ 与虚部 $6\sqrt{3}$ 合成为复数 $X[2]=6+j\,6\sqrt{3}$（对称位置为共轭复数 $X[22]=6-j\,6\sqrt{3}$）：<strong>复数的模长</strong> $|X[2]|=\sqrt{6^2+(6\sqrt{3})^2}=\sqrt{144}=\mathbf{12}$ 除以 $\frac{N}{2}=12$ 精确还原了振幅 $1$，而<strong>复数的相角</strong> $\operatorname{atan2}(6\sqrt{3},6)=\mathbf{\frac{\pi}{3}}$ 恰好就等于信号的初相位！</p>

<h2 data-block-id="b-alt-step3-heading">3. 组合信号的拆解：24 点三分量混合序列的一一对应</h2>
<p data-block-id="b-4923a5d9d1cf4c9f">弄清了单个频率的振幅、相位与共轭对称规律，现在我们终于可以处理真正复杂的混合波形了！将三个频率、振幅、相位各不相同的正余弦波叠加，生成长度为 $N=24$ 的组合序列 $x[n]$：</p>
${formula('b-8501580005b340e3',H`x[n]=\underbrace{\cos\!\left(2\pi\frac{2n}{24}+\frac{\pi}{3}\right)}_{\text{分量 1：}k=2\text{，振幅 }1\text{，初相 }\pi/3}+\underbrace{2\sin\!\left(2\pi\frac{4n}{24}\right)}_{\text{分量 2：}k=4\text{，振幅 }2}+\underbrace{0.5\cos\!\left(2\pi\frac{5n}{24}\right)}_{\text{分量 3：}k=5\text{，振幅 }0.5},\qquad n=0,1,\ldots,23`)}
<p data-block-id="rev-20261108-dft-observe">单看混合后的曲折序列 $x[n]$，肉眼早已分辨不出里面藏着哪几条波；但在下方交互实验中从 $k = 0, 1, 2, \ldots, 6$（及共轭位置 $k = 22$）依次切换探测频率，由于不同频率的正余弦基两两正交，其他分量的干扰在 $24$ 点求和后自动归零，三个隐藏频率分量（$k = 2, 4, 5$）被干干净净地逐个“筛”了出来：</p>`)+lab('projection-lab','24 点三分量混合信号的逐频率投影探测','按顺序点击快捷按钮探测 k = 0 ~ 6 与共轭项 k = 22（或切换余弦/负正弦分支），观察逐点乘积面积、底部 24 点实部/虚部频谱，以及展开表格首行的投影总和。')+reading(H`
<p data-block-id="b-f79834df6b444fe0">将实验底部扫出的非零频点汇总成下表（每个正频率 $k$ 均在 $24-k$ 处有一对共轭伙伴 $X[24-k]=X^*[k]$），拿模长除以 $\frac{N}{2}=12$、再看复数相角，三组计算结果与原表达式中的每一项严丝合缝、一一对应：</p>
${table('b-alt-3comp-table',['筛出的频点 k（及共轭项）','DFT 复系数 X[k]','模长 |X[k]|','还原振幅 |X[k]| ÷ 12','复数相角 φₖ','一一对应的原信号分量'],[
  ['k = 2（配对 k = 22）',H`$6 + j\,6\sqrt{3}$`,'12','12 ÷ 12 = 1',H`$+\frac{\pi}{3}$`,H`$\cos\!\left(2\pi\frac{2n}{24}+\frac{\pi}{3}\right)$`],
  ['k = 4（配对 k = 20）',H`$-24j$`,'24','24 ÷ 12 = 2',H`$-\frac{\pi}{2}$`,H`$2\cos\!\left(2\pi\frac{4n}{24}-\frac{\pi}{2}\right)=2\sin\!\left(2\pi\frac{4n}{24}\right)$`],
  ['k = 5（配对 k = 19）',H`$6$`,'6','6 ÷ 12 = 0.5','0',H`$0.5\cos\!\left(2\pi\frac{5n}{24}\right)$`]
])}
<p data-block-id="b-alt-dft-summary">总结这一节的实验与推演可以看到：<strong>我们可以把任意一个信号分解为若干同长度、不同频率分量的基本信号之和，而分解的方法就是将原信号依次向各个余弦基与负正弦基上做投影；当把这两路投影结果分别作为复数的实部与虚部后，我们便能从所得复数的模长与相角完全复原原始信号的组成——这就是离散傅里叶变换（DFT）的物理意义。</strong></p>
<p data-block-id="b-dft-epicycle-lead">虽然前面我们都是在实数信号上举的例子，但从计算过程可以看出，<strong>DFT 本质上是复数序列到复数序列的运算</strong>，这可以引出一个十分有趣的几何应用：平面上任意一条闭合多边形或闭合曲线，按顺序均匀采样后都可以看作复平面上的一个点序列 $z[n] = x_n + j y_n$；对其进行 DFT 并写回逆变换求和 $z[n] = \sum_{k} \left(\frac{1}{N}Z[k]\right) e^{j2\pi kn/N}$，其中每一个频率分量都对应复平面上一个<strong>以恒定角速度旋转的圆周运动</strong>（半径由幅值 $|Z[k]|/N$ 决定，初始角度由相位决定，转速与转向由频率下标 $k$ 决定）。把这些圆按“后一个圆的圆心挂载在前一个圆周向量的末端”层层嵌套运动，最末端的笔尖就能逼近并描绘出任意复杂的闭合曲线！在下方实验中手绘任意闭合曲线，观察嵌套旋转圆周如何逼近目标轮廓：</p>
${lab('dft-epicycle-lab','用 DFT 嵌套旋转圆圈逼近闭合曲线','直接在画布上按住鼠标画一笔任意形状（松手后自动首尾闭合），拖动滑块改变参与叠加的旋转圆圈个数，观察多个匀速圆周运动圆心相接如何逐步逼近多边形的折角与轮廓。')}
`));
