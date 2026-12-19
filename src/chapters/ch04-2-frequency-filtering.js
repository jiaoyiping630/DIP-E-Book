/* 第 4-2 章：图像的频率域滤波 */
'use strict';

cp('4-2','0','ch4-2-intro','图像的频率域滤波导读','二维频谱判读 · 卷积定理与补零规范 · 六步低通与高通滤波',reading(H`
<p data-block-id="b-ch4-intro-why">有了第 4-1 章的一维傅里叶基础，现在我们正式把镜头转向二维数字图像，回答初学者最常问的问题：<strong>“既然第 3-2 章空间域滑窗卷积就能做平滑和锐化，为什么还要费力气把图像变到频率域去处理？”</strong>想两个典型场景就明白：第一，面对铺满全图的周期扫描条纹或摩尔纹，空间小窗口束手无策，而在二维频谱上整片条纹会浓缩成孤立的几颗亮星，精准挖除即可复原（第 5.3 节）；第二，空间域用大核（如 $43\times 43$）卷积计算量惊人，而在频率域里<strong>繁琐的二维卷积直接化作同位置逐元素相乘</strong>！这种“借二维 FFT 绕道频率域按快慢筛分量，再逆变换回空间域”的闭环，正是本章的核心主线：</p>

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
    <text x="370" y="142" font-size="11" fill="#6b7c74">第 3-2 章空间域直接滑动窗口卷积：(f * h)(x, y)</text>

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

<h2 data-block-id="b-ch4-2-intro-roadmap">全章三节如何打通二维频域滤波闭环？</h2>
<p data-block-id="b-ch4-intro-p3"><strong>第一步：学会“看谱识图”（<a href="#spectrum">4-2.1 节</a>）</strong>。二维频谱上的每一个点都对应一幅特定疏密和朝向的<strong>二维平面条纹波</strong>。本节带你理解为什么观察频谱图必须做对数显示与中心化平移，以及为什么<strong>幅度谱只管每种条纹有多强、相位谱才决定物体的轮廓边缘出现在哪里</strong>。</p>
<p data-block-id="b-ch4-intro-p4"><strong>第二步：掌握卷积定理与补零处理（<a href="#frequency-padding">4-2.2 节</a>）</strong>。解释为什么直接在频率域相乘会让图像上下左右边界互相干扰，以及为什么进入频率域滤波前必须先在图像四周补零。</p>
<p data-block-id="b-ch4-2-intro-p3"><strong>第三步：走通频域滤波流程与高低通滤波器（<a href="#frequency-filters">4-2.3 节</a>）</strong>。梳理规范的<strong>频率域滤波步骤</strong>，系统对比理想、巴特沃斯与高斯低通/高通滤波器的平滑与锐化效果，并解释“一刀切”的理想滤波器为何会在边缘周围激发出明暗交替的<strong>振铃波纹（Ringing）</strong>。</p>

<h2 data-block-id="b-ch4-2-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch4-goal-2">掌握二维频谱中心化（空域乘 $(-1)^{x+y}$ 与频域 <code>fftshift</code> 二选一）、对数显示、旋转同步性以及相位谱的主导作用。</li>
  <li data-block-id="b-ch4-goal-3">理解循环卷积交叠误差的成因，能写出最小补零尺寸条件 $P \ge A+C-1,\; Q \ge B+D-1$ 及频域滤波的完整六步流程。</li>
  <li data-block-id="b-ch4-goal-4">掌握理想、巴特沃斯与高斯低通/高通传递函数的特性差异，能从空间域 $\operatorname{sinc}$ 旁瓣角度解释理想滤波器的振铃效应。</li>
</ul>

<h2 data-block-id="b-ch4-2-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch4-2-qp-list">
  <li><strong>二维频谱核心性质</strong>：直流项 $F(0,0)=\sum\sum f(x,y)=MN\bar{f}$ 正比于全图平均灰度；实值图像频谱具有<strong>共轭中心对称性</strong> $F(-u,-v)=F^*(u,v)$；图像在空间域旋转 $\theta_0$ 时其频谱同向旋转 $\theta_0$；<strong>相位谱外观虽不直观，却承载物体位置与轮廓结构，至关重要</strong>。<a class="qp-ref" href="#spectrum">4-2.1 节</a></li>
  <li><strong>频谱中心化、对数显示与功率谱</strong>：偶数尺寸图像在空间域乘 $(-1)^{x+y}$ 等价于将零频移至频谱中心（与频域四象限对调同效）；可视化幅度谱常借 $\log(1+|F|)$ 压缩动态范围，功率谱定义为 $P(u,v)=|F(u,v)|^2=\Re(F)^2+\Im(F)^2$。<a class="qp-ref" href="#spectrum">4-2.1 节</a></li>
  <li><strong>二维卷积定理与补零目的</strong>：空域卷积 $\leftrightarrow$ 频域相乘、空域相乘 $\leftrightarrow$ 频域卷积；频率域滤波前将图像补零扩展（满足 $P \ge A+C-1,\; Q \ge B+D-1$，常取 $2M\times 2N$），根本目的是<strong>消除 DFT 隐含周期延拓导致的循环卷积交叠误差</strong>。<a class="qp-ref" href="#frequency-padding">4-2.2 节</a></li>
  <li><strong>频域滤波流程、高低通互补与振铃效应</strong>：补零 $\to$ 中心化正变换 $\to$ 乘实值中心对称传递函数 $H(u,v)$ $\to$ 去中心化逆变换取实部 $\to$ 裁剪回原尺寸；高通与低通满足 $H_{\mathrm{HP}}=1-H_{\mathrm{LP}}$；<strong>理想低通（ILPF）因频域阶跃截断对应空域振荡 $\operatorname{sinc}$ 旁瓣而产生明显振铃效应</strong>，高斯低通（GLPF）无振铃，巴特沃斯（BLPF）阶数越高越接近理想滤波器、振铃越明显。<a class="qp-ref" href="#frequency-filters">4-2.3 节</a></li>
</ul>
${callout('b-ch4-intro-note','编程与符号约定','本章讨论的频率域滤波器 H(u,v) 均为非负实值中心对称矩阵（只按比例缩放各频点模长，不改变相位）。编写 MATLAB / Python 代码时务必保持移位配对：正变换后用 fftshift 将零频移至中心与 H 相乘，逆变换 ifft2 前必须先调用 ifftshift 还原至四角，最后取 real 消除浮点舍入虚部并裁剪左上角 M×N 原图区域。')}
`));

cp('4-2',"1","spectrum","二维 DFT 与频谱解释","二维平面波基函数 · 对数谱与中心化 · 相位主导性与频域水印",H`<div class="spectrum-reading">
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
<li><span data-block-id="b-111cce1ce56a4c51"><strong>中心共轭对称性</strong>：实图像的频谱满足 $F[-u,-v]=F^*[u,v]$，即关于中心原点对称的两个频点<strong>幅度完全相等、相位互为相反数</strong>。这就是为什么你看到的所有实图像幅度谱永远是中心对称的，也决定了后续设计频域滤波器时必须成对中心对称地操作，才能保证反变换回来的图像没有虚部。</span></li>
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

cp('4-2','2','frequency-padding','卷积定理与补零','二维卷积定理 · 循环交叠伪影 · 最小补零尺寸与核中心对齐',reading(H`
<p data-block-id="b-44ec4d38a38e4b2e">费力气把图像变换到频率域，真正的重头戏现在开场——<strong>二维卷积定理（2D Convolution Theorem）</strong>告诉我们：空间域里繁琐的二维滑动窗口卷积 $f * h$，变换到频率域后居然变成了极其简单的<strong>同位置逐元素相乘 $F \cdot H$</strong>！</p>
${formula('b-2deb076bd99c48d4',H`(f*h)[x,y]\quad\Longleftrightarrow\quad F[u,v]\cdot H[u,v]`)}
<h2 data-block-id="b-circular-convolution-heading">1. 为什么直接 <code>ifft2(fft2(f) .* fft2(h))</code> 会在图像边缘“串色”？</h2>
<p data-block-id="b-c9cae826a4f74737">初学频域滤波时几乎人人都会踩一个坑：既然卷积等于频域相乘，那把 $M\times N$ 的图像和填充到 $M\times N$ 的高斯核直接做 <code>fft2</code>、相乘、再 <code>ifft2</code> 不就大功告成了吗？</p>
<p data-block-id="b-circular-convolution-intro">回忆 4-1.1 节末尾埋下的伏笔——<strong>DFT 在数学上默认输入信号是按周期无限循环平铺的！</strong>因此在有限网格上直接把 $F[u,v]$ 和 $H[u,v]$ 相乘再逆变换，算出来的并不是普通线性卷积，而是<strong>循环卷积（Circular Convolution）</strong>。对照下面的一维卷积动图一眼就能看明白：当周期只有 $T=400$ 时，紧挨在旁边的“隔壁周期副本”靠得太近，卷积滑窗在边界处把隔壁周期的尾巴也卷了进来，造成<strong>交叠错误（Wraparound Error）</strong>；而在原信号后面<strong>补上一截零（Zero Padding）</strong>把周期撑大到 $800$，就把隔壁周期远远推开了，有效区间内算出的结果便与纯净的线性卷积完全一致！</p>
<div class="image-pair"><figure class="reading-figure" data-block-id="b-circular-convolution-gif"><img data-asset="conv-overlap" alt="一维卷积循环重叠动图"><figcaption>未补零（周期 400）：相邻周期靠得太近，卷积尾巴互相侵入产生交叠错误</figcaption></figure><figure class="reading-figure" data-block-id="b-zero-padding-convolution-gif"><img data-asset="conv-padding" alt="一维卷积补零动图"><figcaption>补零撑大周期（800）：相邻周期被隔开，观测区间内完全消除串扰</figcaption></figure></div>
<p data-block-id="rev-20261108-padding-observe">把同样的现象放到二维彩色图像上更是一目了然：在下方实验画布上，左边放一个红方块、右边放一个绿方块，当它们靠近左右边缘时，如果不补零直接做频域高斯平滑，左边的红光会顺着周期边界“瞬移”渗到最右边的绿块旁，右边的绿光也会渗到最左边！点击“显示补零结果”对比看看：</p>
${lab('padding-overlap-lab','二维频域滤波的循环串色与补零消除实验','在位置 0%（红绿块紧贴左右边界）状态下观察右图左右两侧边缘渗入的异色光晕；点击“显示补零结果”切换为 256×256 补零滤波，再拖动滑块将方块移向中央对比。')}
<h2 data-block-id="b-padding-size-heading">2. 补零到底要补多大？</h2>
<p data-block-id="rev-20261108-padding-size">从数学上严格计算：长度为 $A$ 的序列与长度为 $C$ 的有限滤波核做线性卷积，非零结果总长度为 $A+C-1$。因此对于 $A\times B$ 的图像与 $C\times D$ 的空间滤波核，只需将两者都在右下侧补零扩展到至少：</p>
${formula('b-padding-min-formula',H`P \ge A + C - 1,\qquad Q \ge B + D - 1`)}
<p data-block-id="b-double-padding-note">例如用 $7\times 7$ 高斯核在频域滤 $512\times 512$ 图像，至少需补零到 $518\times 518$（此时频域核 $H(u,v)$ 的尺寸同样是 $518\times 518$！）。而下一节我们直接在频率域用公式写出理想、巴特沃斯或高斯传递函数 $H(u,v)$ 时，对应的空间响应往往遍布整个画布，工程上统一采用<strong>双倍尺寸补零（$P=2M,\; Q=2N$）</strong>，滤波完成后再把左上角 $M\times N$ 的原图区域裁剪出来，就能干净地抑制周期边界串扰。</p>
<h3 data-block-id="b-574a9beb304748e1">编程实战细节：空间核转频域时的中心原点对齐</h3>
<p data-block-id="b-67813b0910644040">如果把一个 $15\times 15$ 的空间高斯核放到大画布左上角后直接做二维 FFT，核的正中心其实偏离了 DFT 认定的零位移原点（MATLAB 1 起算下中心在 <code>(8, 8)</code> 而原点在 <code>(1, 1)</code>；Python 0 起算下中心在 <code>(7, 7)</code> 而原点在 <code>(0, 0)</code>），滤出来的图像就会整体向右下偏移 7 个像素。如下方代码所示，先用循环移位把核中心对齐到零位移原点（MATLAB 调用 <code>circshift(kernel_pad, [-7, -7])</code> 或 <code>psf2otf</code>，Python 调用 <code>np.roll(kernel_pad, (-7, -7), axis=(0, 1))</code>），空域卷积与频域相乘的结果就能逐像素精确对齐：</p>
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
    note: '对比第二幅与第三幅子图左侧边缘，可以直观看到未补零时右侧白块渗过来的灰影是如何被补零彻底消除的。'
  },
  python: {
    filename: 'padding_kernel_align_demo.py',
    env: '依赖 numpy, scipy, matplotlib：pip install numpy scipy matplotlib',
    key: H`P, Q = 142, 142                                    # P >= A + C - 1 (128 + 15 - 1)
f_pad = np.zeros((P, Q)); f_pad[:128, :128] = image
h_pad = np.zeros((P, Q)); h_pad[:15, :15] = kernel
h_pad = np.roll(h_pad, (-7, -7), axis=(0, 1))      # 将 15×15 核中心 (7,7) 对齐至原点 (0,0)
g = np.fft.ifft2(np.fft.fft2(f_pad) * np.fft.fft2(h_pad)).real[:128, :128]`,
    full: H`import numpy as np
from scipy.signal import convolve2d
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

image = np.zeros((128, 128), dtype=float)
image[47:96, 0:20] = 1.0
image[63:100, 99:128] = 1.0

ax = np.arange(-7, 8, dtype=float)
xx, yy = np.meshgrid(ax, ax)
kernel = np.exp(-(xx**2 + yy**2) / (2 * 5.0**2))
kernel /= kernel.sum()

image_spatial = convolve2d(image, kernel, mode='same', boundary='fill', fillvalue=0)

k_no_pad = np.zeros_like(image)
k_no_pad[:15, :15] = kernel
k_no_pad = np.roll(k_no_pad, (-7, -7), axis=(0, 1))
image_circ = np.fft.ifft2(np.fft.fft2(image) * np.fft.fft2(k_no_pad)).real

P, Q = 142, 142
f_pad = np.zeros((P, Q)); f_pad[:128, :128] = image
h_pad = np.zeros((P, Q)); h_pad[:15, :15] = kernel
h_pad = np.roll(h_pad, (-7, -7), axis=(0, 1))
image_padded_freq = np.fft.ifft2(np.fft.fft2(f_pad) * np.fft.fft2(h_pad)).real[:128, :128]

fig, axes = plt.subplots(1, 3, figsize=(11, 3.7))
for ax_i, im, ttl in zip(axes, [image_spatial, image_circ, image_padded_freq],
                         ['空域线性卷积', '未补零频域（左边缘循环串扰）', '补零频域滤波（精确一致）']):
    ax_i.imshow(im, cmap='gray')
    ax_i.set_title(ttl)
    ax_i.axis('off')
plt.tight_layout()
plt.show()`,
    note: 'Python 索引从 0 起算，15×15 核的几何中心位于 (7, 7)，因此沿两轴分别循环左/上移 7 格即可对齐到 (0, 0) 原点。'
  }
})}
`));

cp('4-2','3','frequency-filters','图像的频率域滤波','六步频域滤波流程 · 理想/巴特沃斯/高斯低通与高通 · 振铃效应溯源',reading(H`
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
<p data-block-id="b-f5eb70c7b39f43bf">注意，由于高通滤波器在原点处 $H_{\mathrm{HP}}(0,0)=0$，整幅图像的平均亮度被清零，反变换结果既有正值也有负值。为了便于可视化，高通滤波实验部分我们采用零中心显示，即数值 $0$ 可视化为 $128$ 级别的灰（正值偏亮、负值偏暗）；这与 3-2.5 节显示拉普拉斯响应的做法完全一致（实际上，拉普拉斯算子搬到频域正是简洁的抛物面高通 $H(u,v)=-4\pi^2 D^2(u,v)$！）。</p>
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
