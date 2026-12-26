/* 第 4-2 章：图像的频率域滤波 */
'use strict';

cp('4-2',"1","spectrum","二维 DFT 与频谱解释","二维平面波基函数 · 对数谱与中心化 · 相位主导性与频谱重建",H`<div class="spectrum-reading">
<p data-block-id="b-efca548e8cb244d6">掌握了一维序列向正弦波的投影，跨入二维图像可谓顺理成章：设图像高 $M$ 行、宽 $N$ 列（列坐标 $x=0,\ldots,N-1$，行坐标 $y=0,\ldots,M-1$），<strong>二维离散傅里叶变换（2D DFT）及其逆变换（2D IDFT）</strong>只需把指数里的相位扩展为横向与纵向之和：</p>
<div data-block-kind="formula" class="formula" data-block-id="b-d7da7e1c29a54c7f">\[F[u,v]=\sum_{x=0}^{N-1}\sum_{y=0}^{M-1}f[x,y]\,e^{-j2\pi(ux/N+vy/M)}\]</div>
<div data-block-kind="formula" class="formula" data-block-id="b-6779420f8c1c413b">\[f[x,y]=\frac1{MN}\sum_{u=0}^{N-1}\sum_{v=0}^{M-1}F[u,v]\,e^{j2\pi(ux/N+vy/M)}\]<div class="equation-note">u = 0, …, N−1 为横向频率下标，v = 0, …, M−1 为纵向频率下标。因为 e^{−j2π(ux/N+vy/M)} = e^{−j2πux/N}·e^{−j2πvy/M} 可分离，二维 FFT 只需先对每一行做一维 FFT，再对所得结果的每一列做一维 FFT 即可完成。</div></div>

<h2 data-block-id="b-spectrum-basis-heading">1. 频谱上的一个点 $(u,v)$，在图像空间里究竟长什么样？</h2>
<p data-block-id="b-spectrum-basis-description">这是读懂图像频谱最关键的一步：<strong>频谱矩阵 $F[u,v]$ 里某一个坐标 $(u,v)$ 上的数字，绝不是原图 $(u,v)$ 那个位置的像素亮度，而是代表整幅图像里含有多少“$(u,v)$ 号二维平面条纹波”！</strong>在上面的逆变换公式中，我们若只取某个 $F[u,v] = 1$、其余全部取 $0$，就可以直接观察到 $(u,v)$ 这个频率点在熟悉的空间域里对应的图案模式。取二维基函数的实部来看：</p>
<div data-block-kind="formula" class="formula" data-block-id="b-spectrum-real-basis">\[B_{u,v}[x,y]=\cos\!\left[2\pi\left(\frac{ux}{N}+\frac{vy}{M}\right)\right]\]</div>
<p data-block-id="rev-20261108-basis-observe">一维正弦波只有变化快慢之分，而二维平面波既有<strong>疏密快慢</strong>，又有<strong>倾斜方向</strong>：当 $(u,v)=(2,0)$ 时，相位只随横坐标 $x$ 变化、与 $y$ 无关，画出来是左右明暗交替的<strong>竖直条纹</strong>；当 $(u,v)=(0,2)$ 时，则是上下交替的<strong>水平条纹</strong>；当 $u, v$ 同时非零时，就形成斜向条纹，且<strong>频率向量 $(u/N, v/M)$ 所指的方向，恰好垂直于等亮度条纹的延伸方向（即指向明暗起伏最剧烈的法线方向）</strong>。在下方实验中改变频率坐标 $(u,v)$，观察对应的二维平面波条纹：</p>
${lab("basis2d-lab","二维频率点 (u, v) 与对应的平面条纹基函数","在左图频率平面上直接拖动圆点（或点击预设按钮），观察右图对应的二维余弦条纹是如何随 (u, v) 改变方向与疏密的。")}

<h2 data-block-id="b-8657824c29ac490d">2. 幅度谱、相位谱与对数显示（为什么直接画 $|F|$ 一片漆黑？）</h2>
<p data-block-id="b-90114c76c9a24910">实数图像 $f[x,y]$ 经过二维 DFT 后，得到的是同样大小 $M\times N$ 的<strong>复数矩阵</strong> $F[u,v]=R[u,v]+jI[u,v]$。我们定义它的<strong>幅度谱</strong> $|F[u,v]|=\sqrt{R^2+I^2}$、<strong>功率谱</strong> $P[u,v]=|F[u,v]|^2$，以及<strong>相位谱</strong> $\phi[u,v]=\operatorname{atan2}(I,R)$。</p>
<p data-block-id="b-841f5af3b7b34a13">留意零频率点 $(u,v)=(0,0)$：代入公式得 $F[0,0]=\sum_{x,y}f[x,y]=MN\bar{f}$，也称为<strong>直流分量</strong>（Direct Current，DC）。在常规数字图像中，所有的数都是 $0\sim 255$ 的非负数，把全图所有像素加起来的总和动辄几十万甚至上百万，比周围带正负抵消的高频系数高出三四个数量级！如果直接把 $|F|$ 线性映射到 <code>0–255</code> 显示，除了直流那一个白点，其余几万个频点全被压成了 <code>0</code>（纯黑）。因此观察频谱时几乎总会套用第三章学过的<strong>对数变换 $\log(1+|F[u,v]|)$</strong>，把微弱的高频结构清晰地托举出来：</p>
${lab("magnitude2d-lab","幅度谱的线性显示 vs. 对数显示","点击按钮切换 |F| 与 ln(1 + |F|)，对比未取对数时几乎全黑的画面与取对数后浮现出的丰富频谱纹理及直方图分布。")}

<h2 data-block-id="b-spectrum-shift-heading">3. 频谱中心化（<code>fftshift</code>）与三类典型图像的频谱长相</h2>
<p data-block-id="b-1083d07fda464dad">实际编程时有一个极易踩坑的细节：<strong>直接调用 <code>fft2(I)</code> 算出的原始频谱矩阵，低频在哪里？</strong>由于 DFT 的周期性（$u=N-1$ 等价于负低频 $u=-1$），未移位的原始矩阵中<strong>低频分散在四个角落，矩阵正中央反而是最高频</strong>！为了方便人眼观察和按对称中心设计滤波器，我们用 <code>fftshift</code> 把矩阵四个象限对角互换（数学上也等价于变换前先把原图乘上棋盘符号因子 $(-1)^{x+y}$），把零频率 $F[0,0]$ 移到画面正中心——中心越往外，空间变化频率就越高。</p>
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
${lab("spectrum-upload-lab","动手查看任意图像的中心化频谱","既可切换内置的四类典型图像，也可点击“本机图片”读取本地照片，观察它的边缘走向如何反映在频谱亮线上。")}

<h2 data-block-id="b-431f6754feb84e9a">4. 二维 DFT 的核心性质：平移、旋转与“相位的决定性作用”</h2>
<ul>
<li data-block-id="b-spectrum-property-linear"><strong>线性、可分离性与周期性</strong>：加权和的变换等于变换的加权和；二维变换可拆成先逐行、再逐列的一维变换；且空域与频域矩阵均默认以 $N, M$ 为周期向全平面循环平铺。</li>
<li><span data-block-id="b-111cce1ce56a4c51"><strong>中心共轭对称性</strong>：实图像的频谱满足 $F[-u,-v]=F^*[u,v]$，即关于中心原点对称的两个频点<strong>幅度完全相等、相位互为相反数</strong>。这就是为什么你看到的所有实图像幅度谱永远是中心对称的，也决定了后续设计频域滤波器时必须成对中心对称地操作，才能保证反变换回来的图像没有虚部。</span></li>
<li><span data-block-id="b-spectrum-property-translation"><strong>平移性质（空域移位只改相位、不改幅度；空域调制对应频域移位）</strong>：将图像在周期画布上平移 $(x_0, y_0)$，频谱只乘上一个线性相位因子，<strong>幅度谱 $|F(u,v)|$ 纹丝不动</strong>（说明<strong>物体的空间位置信息主要编码在相位谱里</strong>）；对称地，在空域乘以复指数调制因子，则将频谱平移 $(u_0, v_0)$：</span>${formula('b-spectrum-translation-formula',H`f[x-x_0,y-y_0]\;\Longleftrightarrow\; F[u,v]\,e^{-j2\pi(ux_0/N+vy_0/M)},\qquad f[x,y]\,e^{j2\pi(u_0 x/N+v_0 y/M)}\;\Longleftrightarrow\; F[u-u_0,v-v_0]`)}</li>
<li><span data-block-id="b-spectrum-property-rotation"><strong>旋转性质（空域转多少度，频谱就同步转多少度）</strong>：把原图旋转角度 $\theta_0$，图像中边缘的法线方向随之旋转 $\theta_0$，对应的频谱亮线也会绕中心旋转完全相同的角度 $\theta_0$。</span>${formula('b-spectrum-rotation-formula',H`f(r,\theta+\theta_0)\quad\Longleftrightarrow\quad F(\omega,\varphi+\theta_0)`)}</li>
</ul>
<p data-block-id="iq-20261108-phase-link">下面两个实验分别验证二维频谱的平移性质与旋转性质：图像循环平移时幅度谱保持不变而相位谱随之改变（若保持幅度谱不变、仅将相位随机打乱，空间结构便会彻底瓦解）；图像旋转时，频谱的主能量方向同步旋转相同角度：</p>
${lab("spectrum-shift-lab","实验 A：循环平移与相位信息的重要性","在左上“处理用原图”上按住鼠标拖动平移，点击“显示相位谱”对比幅度与相位的变化；强烈推荐点开底部“探究：幅度谱不变，图像还能认出来吗？”拖动相位扰动滑块。")}
${lab("spectrum-rotate-lab","实验 B：图像旋转与频谱同步旋转","拖动旋转角度滑块，观察建筑边缘倾斜时，幅度谱中的十字亮线是如何以相同角度同步旋转的。")}
${disclosure('为何正负交替因子能够将低频移至中央',H`
<p data-block-id="b-alt-sign-shift-p1">考虑到二维 DFT 在频域<strong>隐含了周期性</strong> $F[u,v]=F[u+k_1 N,\,v+k_2 M]$：当把单个频谱向四周周期平铺时（如下方动图左侧），在四个相邻周期交汇的十字顶点处，四个四分之一低频亮角（<code>D, C, B, A</code>）恰好严丝合缝地拼成了一个完整的低频中心！因此，只需将整个频谱<strong>沿横、纵方向各做图像尺寸一半的平移</strong>，就能把低频完整移到 $M\times N$ 观测窗口的正中央：</p>
${cf('b-alt-sign-shift-gif','ch4-2-half-period-shift','利用二维 DFT 隐含的周期延拓，沿横纵方向各做图像尺寸一半的平移 (u₀ = N/2, v₀ = M/2)，即可将分散在四角的低频汇聚至画面正中央')}
<p data-block-id="b-alt-sign-shift-p2">故在上面的<strong>频域平移公式</strong> $f[x,y]\,e^{j2\pi(u_0 x/N + v_0 y/M)} \Longleftrightarrow F[u-u_0,\,v-v_0]$ 中，直接令平移量为尺寸的一半 <strong>$u_0 = \frac{N}{2},\; v_0 = \frac{M}{2}$</strong>（设 $M, N$ 为偶数），并代入欧拉公式 $e^{j\pi}=-1$：</p>
${formula('b-alt-sign-shift-eq1',H`f[x,y]\,e^{j2\pi\left(\frac{(N/2)x}{N}+\frac{(M/2)y}{M}\right)}=f[x,y]\,e^{j\pi(x+y)}=f[x,y](-1)^{x+y}\quad\Longleftrightarrow\quad F\!\left[u-\frac{N}{2},\;v-\frac{M}{2}\right]`)}
<p data-block-id="b-alt-sign-shift-p3">这就水到渠成地证明了：空间域乘上正负交替因子 $(-1)^{x+y}$，效果正是把频谱向右下平移半个周期 $(N/2,\,M/2)$，从而将低频移至中央。</p>
`,'b-alt-sign-shift-disclosure')}

<h2 data-block-id="b-spectrum-reconstruction-heading">5. 用频率条纹一层层“拼”回原图</h2>
<p data-block-id="b-reconstruction-intro">既然正变换是把图像拆成几万对不同方向和疏密的二维条纹波，那么逆变换（IDFT）就是把这些条纹波按各自的幅度和相位一层层叠回画布上。按照幅度从大到小的顺序，在下方实验中点击“下一组”，亲眼看着一幅模糊云团是怎样随着高频条纹的加入一步步长出舞者轮廓和衣褶细节的：</p>
${lab("spectrum-reconstruct-lab","按幅度从大到小逐组叠加二维基函数恢复图像","点击“下一组”或拖动滑块：中间面板展示当前新加入那一对共轭频点的二维条纹波，右侧展示累计拼出的图像，左侧展示尚未恢复的残差细节。")}
<details><summary>查看频点逐级累加恢复图像的完整动图</summary><figure class="reading-figure" data-block-id="b-reconstruction-original-gif"><img data-asset="sp-reconstruct-gif" alt="频率分量逐步累加恢复图像的动图"><figcaption>随保留频点比例增加，人物轮廓与衣褶细节逐步显现。</figcaption></figure></details>
${disclosure('扩展阅读：频域数字水印与交互绘制实验',H`
<p data-block-id="b-watermark-intro">理解了空间与频谱的对应后，再来看一个有趣的跨界应用——<strong>频域数字水印（盲水印雏形）</strong>：如果在远离中心的高频暗区用画笔悄悄写几个字（自动保持中心共轭对称），再反变换回空间域，由于改动的是人眼不太敏感的细微高频纹理，照片肉眼看起来几乎毫无异样；可一旦有人盗图，只要对图片做一次 <code>fft2</code> 查看对数幅度谱，藏在频域里的签名立刻原形毕露！在下面的频谱画布上亲手写两笔试试看：</p>
<div class="image-triple">
<figure class="reading-figure" data-block-id="b-watermark-ppt-original"><img data-asset="sp-watermark-original" alt="未加标记的空间原图"><figcaption>未加标记的空间原图</figcaption></figure>
<figure class="reading-figure" data-block-id="b-watermark-ppt-result"><img data-asset="sp-watermark-result" alt="写入频域水印后的空间图像"><figcaption>写入频域水印后的空间图像</figcaption></figure>
<figure class="reading-figure" data-block-id="b-watermark-ppt-spectrum"><img data-asset="sp-watermark-spectrum" alt="含标记的对数幅度谱"><figcaption>做二维 FFT 后清晰浮现的对称水印字样</figcaption></figure></div>
${lab("spectrum-paint-lab","在频谱画布上亲手绘制对称数字水印","在第二幅“中心化对数幅度谱”上按住鼠标写字或画线（先试着画在外围高频区，再试着画在靠近中心低频区），对比反变换图像的外观变化与 10 倍放大的差值图。")}
`,'b-watermark-disclosure')}
${reviewHeading('b-ch4-2-1-review')}
${quiz('spectrum-phase','如果完整保留一幅人物照片的二维 DFT 幅度谱 |F(u,v)|，但把所有频点的相位 φ(u,v) 全部清零后再做逆变换，能否看清原来的人物轮廓？',['能看清，幅度谱已经记录了主要结构','不能看清，失去相位对齐后各正弦波峰谷错位，原有空间边缘结构彻底瓦解'],1,'幅度只说明每种条纹有多强，相位才决定成千上万条正弦波在哪个空间坐标同相叠加拼出鼻子、眼睛和轮廓；丢掉相位后能量虽在，空间结构已完全丧失。')}
${exercise('ch4-double-shift-bug', {
  badge: '代码诊断题',
  title: '二维频谱可视化代码诊断',
  prompt: H`<p>某同学希望计算并显示下方左图 $f$（尺寸 $M\times N$ 均为偶数）的中心化对数幅度谱，编写了以下程序，然而实际运行后得到的却是下方右图所示的频谱图像。请诊断这段代码中存在的问题，解释产生右图现象的原因，并给出修正方法。</p>
    ${cf('b-ex-ch4-double-shift-fig','ch4-2-double-shift-diag','代码运行前后对比：(a) 输入灰度原图 f；(b) 上述代码运行输出的频谱图像')}
    ${codeExample('b-ex-ch4-double-shift-code', {
      title: '待诊断的二维频谱可视化代码',
      matlab: {
        filename: 'spectrum_vis_diag.m',
        key: H`[M, N] = size(f);
[X, Y] = meshgrid(0:N-1, 0:M-1);
f_mod = f .* (-1).^(X + Y);
F_vis = fftshift(fft2(f_mod));
imshow(log(1 + abs(F_vis)), []);`,
        full: H`clear; close all;
file = 'input.png';
f = im2double(imread(file));
if size(f, 3) == 3, f = rgb2gray(f); end
[M, N] = size(f);
M = M - mod(M, 2); N = N - mod(N, 2);
f = f(1:M, 1:N);

[X, Y] = meshgrid(0:N-1, 0:M-1);
f_mod = f .* (-1).^(X + Y);
F_vis = fftshift(fft2(f_mod));

subplot(1, 2, 1); imshow(f, []);                  title('输入灰度原图 f');
subplot(1, 2, 2); imshow(log(1 + abs(F_vis)), []); title('代码运行输出图像');`
      },
      python: {
        filename: 'spectrum_vis_diag.py',
        env: '仅依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
        key: H`M, N = f.shape
X, Y = np.meshgrid(np.arange(N), np.arange(M))
f_mod = f * ((-1.0) ** (X + Y))
F_vis = np.fft.fftshift(np.fft.fft2(f_mod))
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
F_vis = np.fft.fftshift(np.fft.fft2(f_mod))

fig, axes = plt.subplots(1, 2, figsize=(8, 4))
axes[0].imshow(f, cmap='gray');                   axes[0].set_title('输入灰度原图 f')
axes[1].imshow(np.log1p(np.abs(F_vis)), cmap='gray'); axes[1].set_title('代码运行输出图像')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
      }
    })}`,
  hint: H`对照代码中的第 3 行与第 4 行：每一行各自将零频平移了多少周期？两次平移叠加在一起相当于发生了什么？`,
  answer: H`<p><strong>问题诊断与原因说明</strong>：代码中同时执行了“空域乘 $(-1)^{x+y}$”与“频域调用 <code>fftshift</code>”，<strong>两种中心化操作重复叠加、相互抵消</strong>，导致输出退化成了未移位的原始频谱（四个角落异常明亮、正中央一片暗淡）。</p>
    <p>正如前文折叠栏目所证，空域乘正负交替因子 $(-1)^{x+y}$ 已经把频谱平移了半个周期 $(N/2,\,M/2)$，执行 <code>fft2(f_mod)</code> 后零频低频就已经位于画面正中央；紧接着再调用一次 <code>fftshift</code> 将四个象限对角互换，相当于又平移了半个周期 $(N/2,\,M/2)$。两次半周期移位累计凑成整周期 $(N,\,M)$，在周期频谱上完全抵消，中心低频被重新搬回了四个角落。</p>
    <p><strong>修正方法</strong>：两种中心化方式<strong>二选一即可，切勿混用</strong>。推荐删去空域乘正负交替因子，直接写 <code>F_vis = fftshift(fft2(f))</code>（Python：<code>np.fft.fftshift(np.fft.fft2(f))</code>）；或保留 <code>f_mod</code> 而去掉 <code>fftshift</code>，直接对 <code>fft2(f_mod)</code> 取模做对数显示。</p>`
})}</div>`);

cp('4-2','2','frequency-padding','卷积定理与补零','二维卷积定理 · 循环交叠伪影 · 最小补零尺寸与核中心对齐',reading(H`
<p data-block-id="b-44ec4d38a38e4b2e">费力气把图像变换到频率域，真正的重头戏现在开场——<strong>二维卷积定理（2D Convolution Theorem）</strong>告诉我们：空间域里繁琐的二维滑动窗口卷积 $f * h$，变换到频率域后居然变成了极其简单的<strong>同位置逐元素相乘 $F \cdot H$</strong>！</p>
${formula('b-2deb076bd99c48d4',H`(f*h)[x,y]\quad\Longleftrightarrow\quad F[u,v]\cdot H[u,v]`)}
<h2 data-block-id="b-circular-convolution-heading">1. 周期性中隐藏的交叠错误</h2>
<p data-block-id="b-c9cae826a4f74737">初学频域滤波时几乎人人都会踩一个坑：既然卷积等于频域相乘，那把 $M\times N$ 的图像和填充到 $M\times N$ 的高斯核直接做 <code>fft2</code>、相乘、再 <code>ifft2</code> 不就大功告成了吗？</p>
<p data-block-id="b-circular-convolution-intro">回忆 4-1.1 节末尾埋下的伏笔——<strong>DFT 在数学上默认输入信号是按周期无限循环平铺的！</strong>因此在有限网格上直接把 $F[u,v]$ 和 $H[u,v]$ 相乘再逆变换，算出来的并不是普通线性卷积，而是<strong>循环卷积（Circular Convolution）</strong>。对照下面的一维卷积动图一眼就能看明白：当周期只有 $T=400$ 时，紧挨在旁边的“隔壁周期副本”靠得太近，卷积滑窗在边界处把隔壁周期的尾巴也卷了进来，造成<strong>交叠错误（Wraparound Error）</strong>；而在原信号后面<strong>补上一截零（Zero Padding）</strong>把周期撑大到 $800$，就把隔壁周期远远推开了，有效区间内算出的结果便与纯净的线性卷积完全一致！</p>
<div class="image-pair"><figure class="reading-figure" data-block-id="b-circular-convolution-gif"><img data-asset="conv-overlap" alt="一维卷积循环重叠动图"><figcaption>未补零（周期 400）：相邻周期靠得太近，卷积尾巴互相侵入产生交叠错误</figcaption></figure><figure class="reading-figure" data-block-id="b-zero-padding-convolution-gif"><img data-asset="conv-padding" alt="一维卷积补零动图"><figcaption>补零撑大周期（800）：相邻周期被隔开，观测区间内完全消除串扰</figcaption></figure></div>
<p data-block-id="rev-20261108-padding-observe">把同样的现象放到二维彩色图像上更是一目了然：在下方实验画布上，左边放一个红方块、右边放一个绿方块，当它们靠近左右边缘时，如果不补零直接做频域高斯平滑，左边的红光会顺着周期边界“瞬移”渗到最右边的绿块旁，右边的绿光也会渗到最左边！点击“显示补零结果”对比看看：</p>
${lab('padding-overlap-lab','二维频域滤波的循环串色与补零消除实验','在位置 0%（红绿块紧贴左右边界）状态下观察右图左右两侧边缘渗入的异色光晕；点击“显示补零结果”切换为 256×256 补零滤波，再拖动滑块将方块移向中央对比。')}
<h2 data-block-id="b-padding-size-heading">2. 补零到底要补多大？</h2>
<p data-block-id="rev-20261108-padding-size">从数学上严格计算：长度为 $A$ 的序列与长度为 $C$ 的有限滤波核做线性卷积，非零结果总长度为 $A+C-1$。因此对于 $A\times B$ 的图像与 $C\times D$ 的空间滤波核，只需将两者都在右下侧补零扩展到至少：</p>
${formula('b-padding-min-formula',H`P \ge A + C - 1,\qquad Q \ge B + D - 1`)}
<p data-block-id="b-double-padding-note">例如用 $7\times 7$ 高斯核在频域滤 $512\times 512$ 图像，至少需补零到 $518\times 518$（此时频域核 $H(u,v)$ 的尺寸同样是 $518\times 518$！）。而下一节我们直接在频率域用公式写出理想、巴特沃斯或高斯传递函数 $H(u,v)$ 时，对应的空间响应往往遍布整个画布，工程上统一采用<strong>双倍尺寸补零（$P=2M,\; Q=2N$）</strong>，滤波完成后再把左上角 $M\times N$ 的原图区域裁剪出来，就能干净地抑制周期边界串扰。</p>
${disclosure('编程实战细节：复现红绿方块交叠实验与空间核中心对齐',H`
<p data-block-id="b-67813b0910644040">若用代码复现上方红绿方块的频域高斯平滑，把 $15\times 15$ 的空间高斯核放到画布左上角后直接做二维 FFT，核中心会偏离 DFT 零位移原点（MATLAB 中为 <code>(8, 8)</code> 偏离 <code>(1, 1)</code>，Python 中为 <code>(7, 7)</code> 偏离 <code>(0, 0)</code>），导致输出整体向右下偏移 7 个像素。先将核循环左/上移 7 格把核中心对齐到原点（MATLAB 用 <code>circshift(h_pad, [-7, -7])</code>，Python 用 <code>np.roll(h_pad, (-7, -7), axis=(0, 1))</code>），频域相乘结果就能与空域线性卷积逐像素精确对齐：</p>
${codeExample('b-padding-kernel-wrong-code', {
  title: '复现红绿方块边界交叠与空间核中心对齐',
  matlab: {
    filename: 'padding_rgb_blocks_align.m',
    key: H`P = 142; Q = 142;                              % P >= A + C - 1 (128 + 15 - 1)
f_pad = zeros(P, Q, 3); f_pad(1:128, 1:128, :) = img;
h_pad = zeros(P, Q);    h_pad(1:15, 1:15) = kernel;
h_pad = circshift(h_pad, [-7, -7]);            % 将 15×15 核中心 (8,8) 对齐至原点 (1,1)
g = real(ifft2(fft2(f_pad) .* fft2(h_pad)));   % 三通道频域相乘逆变换，再取 g(1:128,1:128,:)`,
    full: H`clear; close all;

% 1. 构造 128×128 左红右绿方块彩色测试图（紧贴左右边界）
img = zeros(128, 128, 3);
img(44:85, 7:24, 1)   = 236/255; img(44:85, 7:24, 2)   = 55/255;  img(44:85, 7:24, 3)   = 65/255;
img(44:85, 105:122, 1)= 55/255;  img(44:85, 105:122, 2)= 210/255; img(44:85, 105:122, 3)= 105/255;

% 2. 生成 15×15 空间高斯核
[x, y] = meshgrid(-7:7, -7:7);
kernel = exp(-(x.^2 + y.^2) / (2 * 5^2));
kernel = kernel / sum(kernel, 'all');

% 3. 未补零直接做 128×128 频域滤波（左右边界出现红绿跨界串色！）
h_no_pad = zeros(128, 128);
h_no_pad(1:15, 1:15) = kernel;
h_no_pad = circshift(h_no_pad, [-7, -7]);      % 将核中心 (8,8) 对齐至 DFT 原点 (1,1)
img_circ = real(ifft2(fft2(img) .* fft2(h_no_pad)));

% 4. 补零至 P = 128+15-1 = 142 后做频域滤波并裁回 128×128（彻底消除串色！）
P = 142; Q = 142;
f_pad = zeros(P, Q, 3); f_pad(1:128, 1:128, :) = img;
h_pad = zeros(P, Q);    h_pad(1:15, 1:15) = kernel;
h_pad = circshift(h_pad, [-7, -7]);
g_pad = real(ifft2(fft2(f_pad) .* fft2(h_pad)));
img_padded = g_pad(1:128, 1:128, :);

figure;
subplot(1,3,1); imshow(img);        title('原图：左红右绿方块');
subplot(1,3,2); imshow(img_circ);   title('未补零频域（左右边缘异色串扰）');
subplot(1,3,3); imshow(img_padded); title('补零频域滤波（消除交叠错误）');`,
    note: '对比第 2 与第 3 幅子图左右边缘，可清楚看到未补零时跨过周期边界渗入的异色光晕是如何被补零彻底隔绝的。'
  },
  python: {
    filename: 'padding_rgb_blocks_align.py',
    env: '仅依赖 numpy, matplotlib：pip install numpy matplotlib',
    key: H`P, Q = 142, 142                                    # P >= A + C - 1 (128 + 15 - 1)
f_pad = np.zeros((P, Q, 3)); f_pad[:128, :128] = img
h_pad = np.zeros((P, Q));    h_pad[:15, :15] = kernel
h_pad = np.roll(h_pad, (-7, -7), axis=(0, 1))      # 将 15×15 核中心 (7,7) 对齐至原点 (0,0)
G = np.fft.fft2(f_pad, axes=(0, 1)) * np.fft.fft2(h_pad)[..., None]
g = np.fft.ifft2(G, axes=(0, 1)).real[:128, :128]`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = np.zeros((128, 128, 3), dtype=float)
img[43:85, 6:24]    = [236/255, 55/255, 65/255]    # 左侧红块
img[43:85, 104:122] = [55/255, 210/255, 105/255]   # 右侧绿块

ax = np.arange(-7, 8, dtype=float)
xx, yy = np.meshgrid(ax, ax)
kernel = np.exp(-(xx**2 + yy**2) / (2 * 5.0**2))
kernel /= kernel.sum()

h_no_pad = np.zeros((128, 128))
h_no_pad[:15, :15] = kernel
h_no_pad = np.roll(h_no_pad, (-7, -7), axis=(0, 1))
img_circ = np.clip(np.fft.ifft2(
    np.fft.fft2(img, axes=(0, 1)) * np.fft.fft2(h_no_pad)[..., None], axes=(0, 1)
).real, 0, 1)

P, Q = 142, 142
f_pad = np.zeros((P, Q, 3)); f_pad[:128, :128] = img
h_pad = np.zeros((P, Q));    h_pad[:15, :15] = kernel
h_pad = np.roll(h_pad, (-7, -7), axis=(0, 1))
img_padded = np.clip(np.fft.ifft2(
    np.fft.fft2(f_pad, axes=(0, 1)) * np.fft.fft2(h_pad)[..., None], axes=(0, 1)
).real[:128, :128], 0, 1)

fig, axes = plt.subplots(1, 3, figsize=(11, 3.7))
for ax_i, im, ttl in zip(axes, [img, img_circ, img_padded],
                         ['原图：左红右绿方块', '未补零频域（左右边缘异色串扰）', '补零频域滤波（消除交叠错误）']):
    ax_i.imshow(im)
    ax_i.set_title(ttl)
    ax_i.axis('off')
plt.tight_layout()
plt.show()`,
    note: 'Python 索引从 0 起算，15×15 核的几何中心位于 (7, 7)，沿两轴分别循环左/上移 7 格即可对齐到 (0, 0) 原点。'
  }
})}
`,'b-574a9beb304748e1')}
${reviewHeading('b-ch4-2-2-review')}
${quiz('ch4-2-fft2-kernel-pad-exam',H`在 MATLAB 中可以使用 <code>fft2(kernel, M, N)</code>（Python 中对应 <code>np.fft.fft2(kernel, s=(M, N))</code>）对一个尺寸很小的空间滤波核 <code>kernel</code>（如 $3\times 3$）做二维傅里叶变换，使其输出成为尺寸为 $(M, N)$ 的频率域矩阵以便与图像频谱逐元素相乘。该调用背后的内部实现机制是：（2023-2024学年 A卷）`,[
  '先在空间域对 kernel 补零扩展至 (M, N)，再做二维傅里叶变换',
  '先对 kernel 做二维傅里叶变换，再在频率域镜像填充至 (M, N)',
  '先对 kernel 做二维傅里叶变换，再在频率域补零扩展至 (M, N)',
  '先对 kernel 做二维傅里叶变换，再用双线性插值缩放到 (M, N)'
],0,H`由二维卷积定理可知，小空间核与图像必须在同一尺寸 $(M, N)$ 的空间周期画布上分别求取 DFT 才能逐点相乘。<strong>先在空间域补零至 $(M, N)$ 再做二维 DFT</strong>，既保持了原小尺寸滤波核的有限空间冲激响应完全不变，又等价于在频率域对它的连续频率响应做 $(M, N)$ 均匀加密采样；反之，若先对 $3\times 3$ 核做 DFT 再在<strong>频率域补零</strong>（选项 C），则会把所有新扩展的高频分量强行置为 $0$，彻底改变原滤波核的传递特性。`)}
`));

cp('4-2','3','frequency-filters','图像的频率域滤波','六步频域滤波流程 · 理想/巴特沃斯/高斯低通与高通 · 振铃效应溯源',reading(H`
<h2 data-block-id="b-frequency-intro-heading">1. 频域滤波直觉：留住想要的频率，抹掉不想要的频率</h2>
<p data-block-id="b-frequency-intro">先做一个直观的热身测试：对于下面的舞蹈图像，如果我们只保留全图幅值最大的前 10% 频点（几乎全聚在中心低频区）、把其余 90% 较弱的高频统统置零，反变换回来的图像依然完整保留了人物姿态与柔和光影，只是衣褶和发丝边缘稍微变柔了一点：</p>
<div class="image-triple" data-block-id="b-frequency-intro-ppt"><figure class="reading-figure"><img data-asset="sp-dance" alt="舞蹈原图"><figcaption>舞蹈原图</figcaption></figure><figure class="reading-figure"><img data-asset="sp-dance-top10-spectrum" alt="保留幅度最大的10%频率系数后的频谱"><figcaption>仅保留前 10% 大幅值频点的频谱</figcaption></figure><figure class="reading-figure"><img data-asset="sp-dance-top10" alt="舞蹈图保留幅度最大的10%频率系数后的结果"><figcaption>逆变换还原图像（主体清晰，边缘略柔）</figcaption></figure></div>
<p data-block-id="b-4154ef721c744b91">上面这个例子是按“当前图像谁的幅值大留谁”来筛选；而在通用的<strong>频率域滤波</strong>中，我们不再依赖具体某张图的幅值高低，而是直接<strong>根据频点 $(u,v)$ 离中心零频率的距离远近</strong>，预先构造一张与频谱同尺寸的实值中心对称传递函数矩阵 $H(u,v)$，在每个频点上执行逐元素相乘 $G(u,v) = H(u,v)F(u,v)$（本课程暂不讨论复数传递函数）。</p>
<p data-block-id="b-frequency-ilpf-explain">例如对应于上方的舞蹈图像，我们改用一张固定半径的圆形掩膜作为滤波器 $H(u,v)$（正中央圆盘内取 $1$、圆外统统取 $0$，即下文将讲到的<strong>理想低通滤波器</strong>）：与中心化频谱逐点相乘后，只有中央特定半径内的低频成分被完整保留下来，外围高频一概归零；再反变换回空间域，主体轮廓与明暗层次依然保持，而发丝、衣褶等灰度突变细节则明显平滑变柔：</p>
<div class="image-quad" data-block-id="b-frequency-ilpf-demo"><figure class="reading-figure"><img data-asset="sp-dance" alt="舞蹈原图"><figcaption>舞蹈原图</figcaption></figure><figure class="reading-figure"><img data-asset="ch4-2-dance-ilpf-mask" alt="中央圆形低通滤波器 H(u,v)"><figcaption>圆形低通滤波器 H(u,v)</figcaption></figure><figure class="reading-figure"><img data-asset="ch4-2-dance-ilpf-spec" alt="滤波后保留中央圆盘的频谱"><figcaption>滤波后频谱 G = H · F</figcaption></figure><figure class="reading-figure"><img data-asset="ch4-2-dance-ilpf-out" alt="反变换回空间域的结果"><figcaption>反变换回空间域图像</figcaption></figure></div>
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
${disclosure('扩展阅读：为什么本章的传递函数 $H(u,v)$ 都是实数？复数传递函数有什么用？',H`
<p data-block-id="b-complex-tf-p1"><strong>1. 为什么本章统一采用实值传递函数（零相移滤波）？</strong><br>由傅里叶变换的对称性可知：<strong>空间实滤波核中心偶对称（$h(-x,-y)=h(x,y)$）$\Longleftrightarrow$ 频率域传递函数 $H(u,v)$ 为纯实数</strong>。本章做平滑去噪或同向锐化时，只希望按比例缩放各频率条纹的振幅，而不希望不同频率的波形发生相对位移（否则图像边缘会分裂错位、产生物体位置漂移），因此采用的都是非负实值的<strong>零相移滤波器（Zero-Phase-Shift Filter）</strong>。但只要空间操作打破偶对称，$H(u,v)$ 就必然变成复数——而且它在课程内外都有极其精彩的应用：</p>
<ul data-block-id="b-complex-tf-list1">
<li><strong>一阶微分与方向边缘算子（纯虚数传递函数，$\pm 90^\circ$ 相移）</strong>：二阶拉普拉斯算子中心偶对称，传递函数是实数 $-4\pi^2(u^2+v^2)$；但一阶偏导 $\frac{\partial f}{\partial x}\Longleftrightarrow j2\pi u\,F(u,v)$（以及第 3-2 章、第 10-1 章奇对称的 Sobel、Prewitt 核 $h(-x,-y)=-h(x,y)$），其传递函数其实是<strong>纯虚数</strong>！从波动视角看，$\cos$ 求导变成 $-\sin$ 正是把所有正弦波统一相移 $90^\circ$——恰好将平坦亮区中心的“波峰”移成零点（变暗），而将灰度剧烈爬坡处的“过零斜坡”移成波峰（凸显亮边缘）。进一步将偶对称实核与奇对称虚核组合成复数 Gabor 小波或二维希尔伯特变换（$H=H_{\mathrm{even}}+jH_{\mathrm{odd}}$），还能导出视觉计算中著名的<strong>相位一致性（Phase Congruency）</strong>边缘检测理论。</li>
<li><strong>第 5 章运动模糊复原与亚像素配准（线性复相位 $e^{-j\phi}$）</strong>：快门开启期间相机或物体沿 $(a,b)$ 匀速移动时，曝光轨迹偏向一侧（不再中心对称），第 5 章推导出的运动退化传递函数 $H(u,v)=\frac{T}{\pi(ua+vb)}\sin[\pi(ua+vb)]\,e^{-j\pi(ua+vb)}$ 天然携带复指数相移项；做维纳滤波复原时，必须依靠共轭复数 $H^*(u,v)$ 才能把这半段运动位移“倒拨”回原位。同理，在频域乘上模长恒为 $1$ 的纯相位全通函数 $H(u,v)=e^{-j2\pi(u\Delta x/N+v\Delta y/M)}$，就能突破离散像素网格限制，实现 $0.01$ 像素精度的无损<strong>亚像素平移配准</strong>（广泛用于遥感多光谱对齐与超分辨率重建）。</li>
</ul>
<p data-block-id="b-complex-tf-p2"><strong>2. 通向波动光学与计算成像的深层桥梁</strong></p>
<ul data-block-id="b-complex-tf-list2">
<li><strong>相衬显微镜（1953 年诺贝尔物理学奖）</strong>：在傅里叶光学中，凸透镜的后焦面在物理上就是光波场的二维傅里叶频谱面——挡光光圈改变实振幅 $|H(u,v)|$，而透明介质的厚度差（光程差）直接实现复相位因子 $e^{j\phi(u,v)}$。活体细胞几乎完全透明（不吸收光强，只改变穿过光线的相位），在普通显微镜下难以看清，染色又会杀死细胞。荷兰物理学家泽尔尼克（F. Zernike）在透镜后焦面的频谱中心点了一小片透明相移薄膜，<strong>仅将零频直流分量 $F(0,0)$ 的相位推迟 $\pi/2$</strong>（相当于复传递函数在原点取 $j$、其余频点取 $1$），逆变换回像面后，微弱的细胞厚度相位差与移相背景发生干涉，瞬间转化为肉眼清晰可见的明暗对比度！</li>
<li><strong>数字全息“先拍照后调焦”与天文自适应光学</strong>：光波在空气中自由传播距离 $z$（离焦衍射），在频域等价于乘上纯相位角谱传递函数 $H(u,v;z)=\exp\!\left(j2\pi z\sqrt{\lambda^{-2}-u^2-v^2}\right)$——也就是说空气本身就是一个纯相位复数滤波器，离焦并未抹掉高频能量（$|H|=1$），只是搅乱了各频率相位；数字全息显微镜据此可在拍下失焦全息图后，在计算机里乘上共轭复传递函数实现任意深度重聚焦。现代巨型天文望远镜（如韦伯太空望远镜 JWST）的自适应光学同样是通过实时测算光瞳复传递函数 $P(u,v)=A(u,v)e^{jW(u,v)}$ 中的波前相位畸变 $W(u,v)$，驱动可变形镜施加共轭复相位补偿，从而消除大气湍流闪烁、逼近物理衍射极限。</li>
</ul>
`,'b-complex-transfer-disclosure')}

<h2 data-block-id="b-low-pass-heading">2. 三种经典径向低通滤波器（ILPF、BLPF、GLPF）</h2>
<p data-block-id="b-bcf2ee18147f4077">因为图像里的平缓色块集中在中心低频，尖锐边缘和噪点分布在四周高频，所以<strong>保留中心低频、衰减外围高频的低通滤波器（Lowpass Filter）</strong>就能起到平滑去噪的作用。设频点 $(u,v)$ 到频谱中心的距离为 $D(u,v)$，以截止频率 $D_0$ 控制通带半径，最常用的三种低通滤波器（理想、巴特沃斯、高斯）响应都只取决于半径 $D$ 而与角度无关，因此统称为<strong>径向滤波器</strong>。其中理想低通的形式最简单、最容易理解——你可以把它想象成平面上的矩形门函数绕着纵轴旋转一周扫出来的圆柱台；而巴特沃斯（由阶数 $n$ 控制陡峭度）和高斯低通则是边缘平滑滑落的钟形曲面：</p>
${formula('b-ed84970a8edb40e0',H`H_{\mathrm{ILPF}}(D)=\begin{cases}1,&D\le D_0\\0,&D > D_0\end{cases},\qquad H_{\mathrm{BLPF}}(D)=\frac{1}{1+(D/D_0)^{2n}},\qquad H_{\mathrm{GLPF}}(D)=e^{-D^2/(2D_0^2)}`)}
<p data-block-id="b-d9798c7e41954d13">注意在恰好等于截止半径 $D=D_0$ 的圆周上：理想低通从 $1$ 垂直断崖跳到 $0$；巴特沃斯低通不论阶数 $n$ 取多少，响应恒为半功率点 $0.5$；高斯低通则平滑衰减至 $e^{-0.5}\approx 0.607$。先通过下方的传递函数三维曲面 $H(u,v)$ 与一维径向剖面 $H(D)$ 对比三者的衰减形态，再把高斯低通代入标准六步流程写出代码骨架，并在图像滤波实验中观察三者处理字符测试图时的奇特差异：</p>
${lab('lowpass-transfer-3d-lab','三种径向低通传递函数的三维地形与一维剖面','按住第一行任意三维地形图拖拽即可旋转变换视角（三图同步联动），调节截止频率 D₀ 与巴特沃斯阶数 n，对照观察理想圆柱台（ILPF）与平滑钟形曲面（BLPF、GLPF）的截断过渡特性。')}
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
${lab('ringing-kernel-lab','从空间域等效卷积核看懂“振铃效应”的根源','拖动截止频率 D₀，上下两行同步对比“理想低通”与“高斯低通”在频域和空域的一维剖面与二维形态：上行理想低通空间核两侧起伏的橙色负旁瓣正是制造边缘波纹的元凶，而下行高斯空间核全程非负平滑。')}

<h2 data-block-id="b-high-pass-heading">4. 频率域高通滤波器：反转保留与抑制的频带</h2>
<p data-block-id="b-high-pass-complement">理解了低通平滑，<strong>高通滤波器（Highpass Filter）</strong>不费吹灰之力就能写出——对应于前文介绍的三种低通滤波器，只需<strong>反转需要抑制和保留的频率部分</strong>（把中心的 $1$ 变成 $0$ 抹掉平缓背景和直流均值，把外围的 $0$ 变成 $1$ 保留急剧跳变的边缘和细节），即得理想（IHPF）、巴特沃斯（BHPF）与高斯高通滤波器（GHPF）：</p>
${formula('b-high-pass-complement-formula',H`H_{\mathrm{HP}}(u,v)=1-H_{\mathrm{LP}}(u,v)`)}
${lab('frequency-highpass-lab','频域高通滤波对比：理想、巴特沃斯与高斯','切换三种高通滤波器并调节截止频率 D₀，观察中心低频被挖空后的滤波频谱，以及反变换图像中平缓区域变暗、灰度突变细节被保留的效果（留意理想高通同样伴随振铃现象）。')}
<p data-block-id="b-f5eb70c7b39f43bf">注意，由于高通滤波器在原点处 $H_{\mathrm{HP}}(0,0)=0$，整幅图像的平均亮度被清零，反变换结果既有正值也有负值。为了便于可视化，高通滤波实验部分<strong>我们采用零中心显示，即数值 $0$ 可视化为 $128$ 级别的灰（正值偏亮、负值偏暗）</strong>；这与 3-2.5 节显示拉普拉斯响应的做法完全一致（实际上，拉普拉斯算子搬到频域正是简洁的抛物面高通 $H(u,v)=-4\pi^2 D^2(u,v)$！）。</p>
${quiz('frequency-constant','一幅所有像素值全相等的非零常量灰度图，在理想周期边界下通过 H(0,0) = 0 的纯高通滤波器，输出图像是什么？',['仍然是原来的常量灰度图','全零图像（所有像素值均为 0）','亮度翻倍的常量图'],1,'常量图像没有任何空间起伏，它的全部能量 100% 集中在零频直流项 F(0,0) 上，其余频率全为 0；高通滤波器令 H(0,0) = 0 把唯一的直流项也抹掉了，因此逆变换结果恒为 0。')}

<h2 data-block-id="b-ch4-2-homomorphic-heading">5. 同态滤波：放大高频信号 *</h2>
<p data-block-id="b-ch4-2-homo-lead">回顾前面几节的低通与高通滤波器，我们默认传递函数 $H(u,v)$ 乘上的实数都在 $0\sim 1$ 之间，本质上只做“削弱”——压掉一部分频率模式、原样放行另一部分。但频率域滤波完全不必把增益局限在 $1$ 以内：<strong>我们同样可以在某些频段选用数值大于 $1$ 的传递函数（$H(u,v) \gt 1$），主动强化、放大对应的频率模式！</strong></p>
<p data-block-id="b-ch4-2-homo-explain">观察下方图 (a) 的径向传递曲线 $H(D)$：在中心低频区取 <strong>$\gamma_L \lt 1$</strong>（如 $0.4$），适度削弱大尺度明暗阴影跨度（同时不像 $H(0,0)=0$ 的纯高通那样把整体底色全抹黑）；越往外围高频走，曲线一路爬升越过基准线 $1.0$ 达到 <strong>$\gamma_H \gt 1$</strong>（如 $1.75$），直接把代表羽毛、枝叶纹理的高频信号成倍放大：</p>
${formula('b-ch4-2-homo-eq',H`H(u,v)=(\gamma_H-\gamma_L)\!\left[1-e^{-c\,D^2(u,v)/D_0^2}\right]+\gamma_L\qquad(0 \lt \gamma_L \lt 1,\ \gamma_H \gt 1)`,'D(u,v) 为到频谱中心的距离，D₀ 与常数 c 控制从低频削弱区过渡到高频放大区的坡度。')}
<p data-block-id="b-ch4-2-homo-model">在实际处理大动态阴影图像（如图 b 左下角藏在暗影里的枝叶与鸟羽）时，若在进入频率域前先对图像取对数 $z(x,y)=\ln f(x,y)$，经上述“压低频、放大高频”的 $H(u,v)$ 滤波反变换后，再用指数函数 $g(x,y)=\exp(\cdot)$ 映射回灰度域（顺带保证暗部像素恒正、不因高频放大而产生负值截断），这套完整流程就称为<strong>同态滤波（Homomorphic Filtering）</strong>：</p>
${cf('b-ch4-2-homo-fig','ch4-2-homomorphic-demo','同态滤波径向传递函数曲线（低频 γ_L < 1 削弱大块阴影、高频 γ_H > 1 主动放大细节信号）与暗部羽毛枝叶增强对比')}
${disclosure('扩展阅读：为什么同态滤波要在滤波前后套一对 ln 与 exp？——照射—反射成像模型',H`
<p data-block-id="b-ch4-2-homo-ir">从光学成像物理来看，相机接收到的图像灰度 $f(x,y)$ 可以建模为环境<strong>照射光强 $i(x,y)$</strong>（随空间缓慢渐变的大尺度照明阴影，集中在低频）与物体表面<strong>反射率 $r(x,y)$</strong>（材质纹理与边界跳变，富含高频）的<strong>乘积</strong>：$f(x,y) = i(x,y)\cdot r(x,y)$。由于乘积的傅里叶变换不等于各自频谱直接相乘（$\mathcal{F}\{i\cdot r\}\ne \mathcal{F}\{i\}\cdot\mathcal{F}\{r\}$），直接对 $f$ 做 FFT 无法把照明和反射拆开；而先两边取自然对数 $\ln f(x,y) = \ln i(x,y) + \ln r(x,y)$ <strong>化乘为加</strong>后，线性傅里叶变换就能满足 $Z(u,v) = F_i(u,v) + F_r(u,v)$，用 $\gamma_L \lt 1$ 压缩低频照明跨度、用 $\gamma_H \gt 1$ 放大高频反射细节，最后取 $\exp(\cdot)$ 还原即可（这种把非线性乘性问题经对数映射转化为线性滤波求解的系统结构，在信号处理中统称为“同态系统”）。</p>
`,'b-ch4-2-homo-ir-disc')}
${codeExample('b-ch4-2-homo-code', {
  title: '同态滤波核心实现（ln 化乘为加 → 频域高频增强 → exp 还原）',
  matlab: {
    filename: 'homomorphic_filter_demo.m',
    key: H`z = log(f + 1e-3);                                      % 1. 取对数将 i(x,y)*r(x,y) 化乘为加
Z = fftshift(fft2(z, 2*M, 2*N));                        % 2. 双倍补零 FFT 并中心化
H = (gH - gL) * (1 - exp(-c * (D.^2) / (D0^2))) + gL;   % 3. gL < 1 压低频阴影，gH > 1 提振高频细节
gp = real(ifft2(ifftshift(H .* Z)));
g = exp(gp(1:M, 1:N));                                  % 4. 裁剪并取指数 exp 还原回灰度域`,
    full: H`clear; close all;
f = im2double(imread('input.png'));
if size(f, 3) == 3, f = rgb2gray(f); end
[M, N] = size(f); P = 2*M; Q = 2*N;

[u, v] = meshgrid((-floor(Q/2)):(ceil(Q/2)-1), (-floor(P/2)):(ceil(P/2)-1));
D = hypot(u, v);
gL = 0.4; gH = 1.75; c = 1.0; D0 = 25;
H = (gH - gL) * (1 - exp(-c * (D.^2) / (D0^2))) + gL;

z = log(f + 1e-3);
Z = fftshift(fft2(z, P, Q));
gp = real(ifft2(ifftshift(H .* Z)));
g = exp(gp(1:M, 1:N));
g = mat2gray(g);

subplot(1,2,1); imshow(f); title('非均匀照明原图');
subplot(1,2,2); imshow(g); title('同态滤波增强结果');`
  },
  python: {
    filename: 'homomorphic_filter_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`z = np.log(f + 1e-3)                                    # 1. 取对数将乘性光照与反射拆为加性
Z = np.fft.fftshift(np.fft.fft2(z, s=(2*M, 2*N)))       # 2. 双倍补零 FFT 并中心化
H = (gH - gL) * (1.0 - np.exp(-c * D**2 / D0**2)) + gL  # 3. gL < 1 压低频，gH > 1 提中高频
gp = np.real(np.fft.ifft2(np.fft.ifftshift(H * Z)))[:M, :N]
g = np.exp(gp)                                          # 4. 指数映射还原`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

f = np.asarray(Image.open('input.png').convert('L'), dtype=float) / 255.0
M, N = f.shape; P, Q = 2*M, 2*N
U, V = np.meshgrid(np.arange(-Q//2, Q - Q//2), np.arange(-P//2, P - P//2))
D = np.hypot(U, V)

gL, gH, c, D0 = 0.4, 1.75, 1.0, 25.0
H = (gH - gL) * (1.0 - np.exp(-c * (D**2) / (D0**2))) + gL

Z = np.fft.fftshift(np.fft.fft2(np.log(f + 1e-3), s=(P, Q)))
gp = np.real(np.fft.ifft2(np.fft.ifftshift(H * Z)))[:M, :N]
g = np.exp(gp)
g = (g - g.min()) / (g.max() - g.min() + 1e-9)

fig, axes = plt.subplots(1, 2, figsize=(8.5, 3.8))
axes[0].imshow(f, cmap='gray'); axes[0].set_title('非均匀照明原图'); axes[0].axis('off')
axes[1].imshow(g, cmap='gray'); axes[1].set_title('同态滤波增强结果'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch4-2-3-review')}
${exercise('ch4-ilpf-workflow', {
  badge: '综合简答与编程题',
  title: '512 × 512 图像的理想低通滤波（ILPF）完整流程描述',
  prompt: H`<p>设有一张尺寸为 $512\times 512$ 的灰度图像，现希望使用截止频率 $D_0 = 100$（按补零扩展后频率网格上的距离计）的<strong>理想低通滤波器（ILPF）</strong>对该图像进行频率域滤波。请按先后顺序完整描述滤波的具体步骤，并写出核心实现代码。</p>`,
  hint: H`围绕“双倍补零防交叠 → 正变换与中心化 → 构造理想圆盘掩膜相乘 → 逆移位、逆变换取实部并裁回左上角原尺寸”四个关键环节组织表述，留意补零后画布尺寸变为 $1024\times 1024$。`,
  answer: H`<p>按题设截止频率 $D_0 = 100$ 定义在补零后的 $1024\times 1024$ 频率网格上，完整步骤如下：</p>
    <ol>
      <li><strong>转浮点与双倍补零</strong>：将 $512\times 512$ 输入灰度图像转为双精度浮点型（<code>double</code>），在图像右侧和下侧补零扩展至 $1024\times 1024$（原图位于左上角 <code>1:512, 1:512</code>），以避免循环卷积边界交叠错误。</li>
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
<p data-block-id="b-ch4-2-to-radon-bridge">至此，我们已经能熟练运用二维频谱分析与改造一幅现成的图像；而在下一节选学内容中，我们将看到二维傅里叶频谱的径向结构与高通滤波还能走得更远——即使手里只有从人体外部照射得到的一圈一维 X 射线阴影，也能隔空重建出人体内部的二维断层解剖图像。</p>
`));

cp('4-2','4','radon-transform','CT成像中的Radon变换 *','旋转平行束投影与正弦图 · 傅里叶切片定理 · 斜坡高通滤波反投影（FBP）',reading(H`
<p data-block-id="b-ch4-radon-origin-note"><em>说明：本节内容源自冈萨雷斯《数字图像处理》教材第 5 章“图像复原与重建”。由于其核心数学桥梁（傅里叶切片定理）及重建关键步骤（一维斜坡高通滤波）与本章前几节的二维频谱性质、高低通滤波一脉相承，本数字教材将其移至第 4-2 章末尾，以便趁热打铁串联理解。</em></p>
<p data-block-id="b-ch5-radon-lead">前面三节处理的都是相机已经直接拍好的二维图像 $f(x,y)$；可如果面对的是医院里的病人，在<strong>绝不切开人体</strong>的前提下，怎么看清胸腹腔内部一个二维横截面 $f(x,y)$ 的骨骼、血管与脏器结构？荣获 1979 年诺贝尔生理学或医学奖的 <strong>X 射线计算机断层扫描（CT，Computed Tomography）</strong>给出了一套精妙的几何与频域解法。</p>

<h2 data-block-id="b-ch5-radon-heading">1. 从旋转投射到正弦图，再到“直接反投影”</h2>
<p data-block-id="b-ch4-radon-sino-explain">想象把一排平行的细 X 射线束从人体一侧射入，在对面放一排探测器测量穿出后的衰减总量：射线穿过高密度脊柱或亮病灶时被吸收得多，探测器上就鼓起一座波峰；穿过低密度软组织时吸收得少，读数就偏低。这样，<strong>单次照射只能测到一条一维阴影曲线</strong>，分不清病灶究竟藏在这条射线的前半段还是后半段。</p>
<p data-block-id="b-ch4-radon-sino-explain2">于是 CT 机让射线源与探测器绕着人体横截面旋转半圈（$\theta \in [0^\circ, 180^\circ)$），每隔一度测一条一维线积分投影 $g(\rho, \theta)$——这在数学上就称为二维函数 $f(x,y)$ 的 <strong>Radon 变换</strong>：</p>
${formula('b-ch4-radon-eq',H`g(\rho,\theta)=\iint_{-\infty}^{\infty} f(x,y)\,\delta(x\cos\theta + y\sin\theta - \rho)\,dx\,dy`,'δ(·) 约束积分严格沿着法向角为 θ、距旋转中心有向距离为 ρ 的那条直线累加像素衰减值。')}
<p data-block-id="b-ch4-radon-gif1-lead">如果把每个角度 $\theta$ 测得的一维投影曲线竖立起来，按角度从 $0^\circ$ 到 $180^\circ$ <strong>一列挨一列排成一张二维矩阵图</strong>，会发生什么？观察下方动图中的高亮目标 A $(x_0, y_0)$：随着机架旋转，它在探测器上的投影落点恰好按 $\rho(\theta) = x_0\cos\theta + y_0\sin\theta$ 上下摆动，在右侧矩阵上画出一条标准的<strong>正弦曲线</strong>（离中心越远振幅越大，所在方位决定初相位）！正因如此，Radon 变换图在医学成像中被称为<strong>正弦图（Sinogram）</strong>：</p>
${cf('b-ch5-radon-fig','ch4-2-radon-sinogram','平行束 X 射线旋转扫描与正弦图（Sinogram）的动态生成：左图每个角度测得的一维衰减波形（亮黄曲线）逐列排入右图，偏离中心的局部病灶自动描绘出标准正弦轨迹')}
<p data-block-id="b-ch4-fbp-intuition">既然正弦图已经把 180 个方向的一维阴影全都记录了下来，怎样把它还原回二维图像？最直观的逆向操作是<strong>直接反投影（Direct Backprojection）</strong>：从正弦图最左列（$\theta=0^\circ$）开始从左向右逐列取出角度 $\theta$ 的一维投影波形，既然单看这一列并不知道射线路径上具体哪一点贡献了吸收量，干脆把这列一维亮度<strong>顺着原射线路径均匀“涂抹”回二维画布</strong>（拉成一幅平行亮条带），再把所有角度涂出的条带逐次叠加到同一张画布上：</p>
${cf('b-ch4-sino-bp-fig','ch4-2-sinogram-backproject','顺接上图正弦图的“直接反投影”逐步累加过程：(a) 从正弦图从左向右逐列取出一维投影；(b) 将该列波形顺着原射线方向均匀拉成二维平行条带；(c) 各角度条带在画布上逐次累加——交汇处虽找回了目标 A、B，但全非负条带层层铺底也使整幅画布笼罩在浓重白雾之中')}
<p data-block-id="b-ch4-bp-fog-problem">顺着上方动图 (b) $\to$ (c) 可以清楚看到直接反投影的得与失：一方面，不同角度的亮条带在真实病灶 A、B 所在的位置反复交叉重叠，确实把两个目标点的空间位置重新汇聚了出来；但另一方面，由于正弦图每一列的读数<strong>全是非负数（$\ge 0$）</strong>，每涂回一个角度，哪怕在没有病灶的空白背景处也会留下一道浅灰色正条带——上百个方向的正条带铺满画布后<strong>只有相加、没有任何负值去抵消它们</strong>，最终在整幅图像上垫出了一团向外按 $1/r$ 缓慢弥散的<strong>浓重白雾</strong>！怎样才能彻底驱散这层反投影白雾？</p>

<h2 data-block-id="b-ch4-fbp-heading">2. 消除反投影白雾：负旁瓣相消与傅里叶切片定理</h2>
<p data-block-id="b-ch4-fbp-lobe-explain">医院 CT 真正使用的<strong>滤波反投影（Filtered Backprojection, FBP）</strong>给出了一个四两拨千斤的解法：在把一维投影顺原路涂回画布<strong>之前</strong>，先对正弦图的每一列做一次<strong>一维高通滤波</strong>！对比下方动图的上下两排：高通滤波会滤除直流背景，并在每个正亮峰的左右两侧各挖出一道<strong>蓝色的负值凹槽（负旁瓣）</strong>；当上百个角度再次交叉叠加时，目标中心处正峰与正峰叠加依然锐利明亮，而目标外围残留的正尾巴恰好被相邻角度扫过来的<strong>蓝色负旁瓣正负抵消归零</strong>，困扰直接反投影的白雾便随之烟消云散：</p>
${cf('b-ch4-fbp-anim-fig','ch4-2-fbp-negative-lobes','未滤波直接反投影（上排：全非负条带层层垫高成白雾）与滤波反投影 FBP（下排：一维高通滤波在亮峰两侧生成蓝色负旁瓣，多角度交叉叠加时正负相消褪去星芒伪影）的动态对比')}

<p data-block-id="b-ch5-radon-slice">那么，究竟该选一个什么形状的高通滤波器，才能不多不少、分毫不差地把白雾刚好抵消掉？答案就藏在 <a href="#spectrum">4-2.1 节</a>与 <a href="#frequency-filters">4-2.3 节</a>刚学过的二维傅里叶频谱里！令二维图像傅里叶变换公式 $F(u,v)=\iint f(x,y)e^{-j2\pi(ux+vy)}\,dx\,dy$ 中的 $v=0$（即横轴切片），积分立刻化为 $\int \bigl[\int f(x,y)\,dy\bigr] e^{-j2\pi ux}\,dx$——括号里对 $y$ 竖直积分不就是 $\theta=0^\circ$ 的一维投影吗！再结合 <a href="#spectrum">4-2.1 节</a>的<strong>旋转性质（空域转 $\theta$ 角，频谱同步转 $\theta$ 角）</strong>，便一步证出了著名的<strong>傅里叶切片定理（Fourier Slice Theorem）</strong>：</p>
${formula('b-ch4-slice-theorem-eq',H`\mathcal{F}_{\mathrm{1D}}\big\{g(\rho,\theta)\big\}(\omega) = F\big(\omega\cos\theta,\;\omega\sin\theta\big)`,'截面 f(x,y) 在角度 θ 下的一维投影做一维傅里叶变换，严格等于原图像二维频谱 F(u,v) 沿同角度 θ 穿过直流原点 (0,0) 的一条径向切片！')}
${cf('b-ch4-slice-diagram-fig','ch4-2-fourier-slice','从第 4-2 章频谱视角看清 CT 重建本质：(a) 傅里叶切片定理；(b) 多角度径向切片在中心低频 (0,0) 极度拥挤、外围高频稀疏（直接反投影产生白雾的频域根源）；(c) 乘以一维斜坡高通滤波器 H(ω) = |ω| 一步拉平频域密度')}
<p data-block-id="b-ch5-radon-fbp">对照上图 (b) 与 (c)，空间域里的“白雾”与“负旁瓣”在频率域中豁然贯通：180 条径向频谱切片像车轮辐条一样<strong>全部交汇在直流中心 $(0,0)$</strong>，中心低频被重复累加了上百遍，而越往外圈高频走辐条间距越宽（采样密度按 $1/|\omega|$ 递减，等效于给原图强加了一个 $1/\sqrt{u^2+v^2}$ 低通模糊核）！因此，在反投影之前，只需先在频率域给每个角度的一维投影频谱乘上 <a href="#frequency-filters">4-2.3 节</a>高通家族中最简洁的 <strong>V 形斜坡高通滤波器 $H(\omega)=|\omega|$</strong>（数学上恰好是极坐标积分换元 $du\,dv = |\omega|\,d\omega\,d\theta$ 缺失的雅可比因子：令 $H(0)=0$ 压制重复堆积的零频，并按频率半径 $|\omega|$ 成比例补偿稀疏高频），再反变换回空间域（即生出那对蓝色负旁瓣）做反投影叠加，就能精确还原内部断层图像。</p>

<h2 data-block-id="b-ch4-radon-lab-h2">3. 多角度反投影重建交互验证</h2>
<p data-block-id="b-ch5-radon-lab-lead">以经典的 Shepp-Logan 头部组织标准模型与真实腹部增强 CT 横断面影像（含高密度腰椎与肋骨、腹主动脉及肝、肾、脾脏器）为例，在下方实验中逐步增加投影角度数 $K$，对比未滤波直接反投影的白雾现象与一维斜坡高通滤波反投影（FBP）褪去星芒伪影、凝聚精细结构的过程：</p>
`)+lab('radon-fbp-lab','Shepp-Logan 标准模型与真实腹部 CT 的多角度反投影重建','将投影角度数 K 从 1 逐步增至 120，对照观察投射方向束、Radon 正弦图已采集列，以及“直接反投影”与“高通滤波反投影 (FBP)”的断层重建结果。'));

