/* 第 3-2 章：空间滤波 */
'use strict';

cp('3-2','0','ch3-2-intro','空间滤波导读','邻域相关与卷积 · 平滑去噪 · 微分与图像锐化',reading(H`
<p data-block-id="b-ch3-2-intro-lead">第 3-1 章的灰度变换只看像素自己的取值，遇到一个致命局限：同样是灰度 <code>255</code> 的两个亮像素，一个孤零零地嵌在黑背景里（白盐噪点），另一个紧挨着一排亮像素组成物体边界——单点映射根本分不清谁该抹掉、谁该保留！要看懂局部空间结构，算子必须把视野扩大到像素周围的一小片邻域窗口，这就是<strong>空间滤波（Spatial Filtering）</strong>：</p>

<figure data-block-id="b-ch3-2-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 156" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第3-2章空间滤波三大模块脉络图">
  <defs>
    <marker id="ch32-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch32-arr-o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#a8592e"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <rect x="18" y="42" width="186" height="72" rx="7" fill="#ffffff" stroke="#b9c7bf" stroke-width="1.5"/>
    <text x="111" y="68" font-size="13" font-weight="700" fill="#1c3039">3-2.1–3-2.2 运算基石</text>
    <text x="111" y="88" font-size="11" fill="#4b5e57">相关与卷积（核旋转 180°）</text>
    <text x="111" y="105" font-size="10.5" fill="#6b7c74">越界处理 · 可分离核拆解加速</text>

    <path d="M204,64 L240,42 L268,42" fill="none" stroke="#176d67" stroke-width="1.9" marker-end="url(#ch32-arr)"/>
    <path d="M204,92 L240,114 L268,114" fill="none" stroke="#a8592e" stroke-width="1.9" marker-end="url(#ch32-arr-o)"/>

    <rect x="274" y="14" width="446" height="56" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="497" y="36" font-size="12.5" font-weight="700" fill="#176d67">3-2.3 平滑与去噪（局部加权平均或排序）</text>
    <text x="497" y="56" font-size="11" fill="#35584f">线性：盒式均值 / 高斯加权（系数和为 1） ｜ 非线性：中值 / 极值 / 双边保边</text>

    <rect x="274" y="86" width="446" height="56" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="497" y="108" font-size="12.5" font-weight="700" fill="#9c4c27">3-2.4–3-2.5 微分与锐化（负系数实现差分）</text>
    <text x="497" y="128" font-size="11" fill="#5e4537">典型信号的一阶与二阶差分特征 → 二维拉普拉斯算子与图像锐化</text>
  </g>
</svg>
<figcaption>第 3-2 章知识结构：从邻域相关、卷积与可分离拆解出发，分化为“平滑去噪”与“微分锐化”两大应用方向</figcaption>
</figure>

<h2 data-block-id="b-ch3-2-intro-logic">全章五节的递进关系</h2>
<p data-block-id="b-ch3-2-intro-p1">前两节打通<strong>邻域运算的基础规则与加速方法</strong>：<a href="#convolution">3-2.1 节</a>讲清空间相关与卷积的乘加规则、核翻转 $180^\circ$ 的意义及窗口超出图像边界的处理；<a href="#separable">3-2.2 节</a>讨论哪些二维滤波核可以拆成两次一维滤波依次执行，从而成倍降低计算量。</p>
<p data-block-id="b-ch3-2-intro-p2">后三节兵分<strong>“平滑去噪”与“微分锐化”</strong>两路：<a href="#smoothing">3-2.3 节</a>对比线性平滑（盒式均值、高斯滤波）与非线性排序滤波（中值、最小/最大值及双边保边），看清为什么对付椒盐脉冲必须靠排序中位数；<a href="#derivatives">3-2.4 节</a>中，我们发现负系数可以实现差分，并讨论在典型信号模式中一阶、二阶差分的模样；<a href="#sharpening">3-2.5 节</a>顺理成章导出二维拉普拉斯算子与锐化滤波器，为第 10 章边缘检测埋下伏笔。</p>

<h2 data-block-id="b-ch3-2-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-c85eebf0ae6e4371">掌握空间相关与卷积的邻域乘加规则，理解卷积核旋转 $180^\circ$ 的原因、窗口超出边界的处理方式以及可分离核的分解加速原理。</li>
  <li data-block-id="b-e05d6adc086d4ecc">熟悉盒式、高斯、中值与极值滤波的适用场景与线性/非线性界限，理解平滑核系数归一化为 $1$ 的物理意义。</li>
  <li data-block-id="b-ch3-2-goal-3">能手算并绘制一维边缘剖面的一阶与二阶差分波形，掌握四/八邻域拉普拉斯核的符号约定及拉普拉斯图像锐化公式。</li>
</ul>

<h2 data-block-id="b-ch3-2-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch3-2-qp-list">
  <li><strong>相关、卷积与边界暗边</strong>：空间卷积等价于先将核旋转 $180^\circ$ 再做相关，仅当核中心对称（如标准高斯核）时两者结果一致；平滑核保持平坦区平均亮度不变的充要条件是<strong>核系数总和为 1</strong>；零填充（Zero-padding）在边界引入额外 $0$ 值，大核平滑时会在四边产生明显暗边。<a class="qp-ref" href="#convolution">3-2.1 节</a></li>
  <li><strong>可分离核的判定与分解</strong>：非零二维核可分离 $\iff$ 矩阵秩为 $1$（各行互成比例），<strong>应能够判断给定二维核是否可分离，并将其分解为列向量与行向量的外积 $w = v\,h^T$</strong>（盒式核与轴对齐二维高斯核均属可分离线性核）。<a class="qp-ref" href="#separable">3-2.2 节</a></li>
  <li><strong>线性平滑 vs. 非线性统计排序</strong>：盒式（核越大模糊越强）、高斯（增大高斯 $\sigma$ 模糊增强，核宽已达 $\lceil 6\sigma\rceil$ 后继续扩窗效果几乎不变）均属线性滤波；中值、最大值（除暗胡椒）、最小值（除白盐粒）属<strong>非线性统计排序滤波</strong>。<a class="qp-ref" href="#smoothing">3-2.3 节</a></li>
  <li><strong>一二阶导数与拉普拉斯锐化</strong>：对上升斜坡边缘，一阶导数呈宽正单峰、二阶导数仅在起止拐点出现正负双峰并在边缘中心过零；采用中心为负的四/八邻域拉普拉斯核（系数和为 $0$）时，锐化公式为 $g=f-\alpha(L*f)$，计算时必须使用带正负号的原始浮点响应。<a class="qp-ref" href="#derivatives">3-2.4 节</a><a class="qp-ref" href="#sharpening">3-2.5 节</a></li>
</ul>
`));

cp('3-2','1','convolution','邻域、相关与卷积','邻域窗口与滑窗计算 · 核翻转 180° 与冲激响应 · 四种边界填充',H`
 <div class="reading"><p data-block-id="rev-20261108-neighborhood-example">承接上一章末尾的问题：观察下方左图这幅混入了一点椒盐噪点的湖山风景照——天空、山坡与平静湖面上散落着刺眼的纯白与纯黑孤立噪点，只看像素自己的灰度根本分不清它是噪点还是雪峰高光。现在换一种朴素的邻域思路：对图中的每一个像素，不再只看它自己，而是<strong>把它连同周围一圈共 $3\times 3 = 9$ 个像素加起来求平均</strong>。对比下方右图的结果：孤立噪点周围的 8 个邻居都是正常景物灰度（例如暗色湖面上混入一颗 $255$ 的白噪点，周围 8 个邻居约为 $70$，求平均后降为 $(8\times 70 + 255)/9 \approx 91$），刺眼的黑白杂点立刻大幅减弱、融入周围环境，而大片连贯的山体与水面则由于邻域灰度彼此相近，依然保留了原有的明暗层次：</p>
 <div class="image-pair">${cf('b-ch3-2-land-sp','ch3-2-landscape-sp','(a) 含少量椒盐噪点的湖山风景图像')}${cf('b-ch3-2-land-avg','ch3-2-landscape-avg3','(b) 对每个像素取 3×3 邻域平均值后的处理结果')}</div>
 <p data-block-id="b-21e42127596f411d">这种<strong>在每个像素位置取一个小窗口，用预设规则组合窗口内所有邻居来计算当前位置新像素值</strong>的方法，就叫做<strong>空间滤波（Spatial Filtering）</strong>。当组合规则是“对应位置乘上固定权重再相加”时，称为<strong>线性空间滤波</strong>，那个装满权重的 $m\times n$ 小矩阵 $w$ 就叫做<strong>滤波核（Filter Kernel）</strong>。例如刚才的 $3\times 3$ 区域求平均，用滤波核来写就是一个 9 项权重全为 $\frac{1}{9}$ 的 $3\times 3$ 矩阵：</p>
 ${formula('b-ch3-2-box3-kernel','w = \\frac{1}{9}\\begin{bmatrix}1 & 1 & 1 \\\\ 1 & 1 & 1 \\\\ 1 & 1 & 1\\end{bmatrix} = \\begin{bmatrix}1/9 & 1/9 & 1/9 \\\\ 1/9 & 1/9 & 1/9 \\\\ 1/9 & 1/9 & 1/9\\end{bmatrix}','将 3×3 邻域的 9 个像素分别与该全 1/9 滤波核逐项相乘再相加：(1/9)f₁ + ⋯ + (1/9)f₉ = (f₁ + ⋯ + f₉)/9，在数学上就完全等价于求这 9 个像素的算术平均值。')}
 <h2 data-block-id="b-53c348b9349e4de6">1. 空间相关（Correlation）与空间卷积（Convolution）</h2>
 <p data-block-id="b-ch3-2-slide-intro">在写下一般数学公式之前，先在下方交互实验里直观感受一下这个全 $1/9$ 滤波核是如何在整幅图像上移动计算的：左图是上方含噪风景图的像素网格采样，点击任意像素（默认选中湖面上的一颗白噪点），即可查看 $3\times 3$ 邻域与全 $1/9$ 核逐项相乘求和（即算术平均）算出右图对应结果的过程；再点击<strong>“▶ 播放滑窗计算动画”</strong>，观察 $3\times 3$ 滤波核窗口从左上角出发逐格向右、逐行向下扫过所有位置的“<strong>滑窗</strong>”全过程：</p></div>
 ${lab('sliding-avg-lab','3×3 全 1/9 核区域平均：点击像素验算与全图“滑窗”动画','点击左图或右图任意像素，查看下方 3×3 邻域与全 1/9 卷积核逐项相乘求和的计算过程；点击“▶ 播放滑窗计算动画”，直观体验 3×3 窗口携带全 1/9 核逐行滑过整幅图像、逐点生成滤波结果的过程。')}
 <div class="reading"><p data-block-id="b-d6897ad8754d479a">把刚才的 $3\times 3$ 等权平均推广到任意权重：把奇数尺寸 $m\times n$（设 $m=2a+1, n=2b+1$）的滤波核 $w$ 的中心原点依次对准输入图像的每个位置 $(x,y)$，直接将核系数 $w(s,t)$ 与下方压住的图像像素 $f(x+s,y+t)$ 逐项相乘再求和，这个直观的滑动乘加运算在数学上叫做<strong>相关（Correlation）</strong>：</p>
 ${formula('b-9aa3a2480d89446b','g_{\\mathrm{corr}}(x,y)=(w\\,\\vec{\\star}\\,f)(x,y)=\\sum_{s=-a}^{a}\\sum_{t=-b}^{b}w(s,t)\\,f(x+s,y+t)','注意：所有输出位置 g(x,y) 的计算都读取原始输入图像 f，绝不能算出一格就原地覆盖 f，否则后续邻域读到的就是已被污染的值。')}
 <p data-block-id="b-bdde856775a74a56">而信号处理中更常提及的<strong>卷积（Convolution）</strong>，定义式与相关只有一个符号之差——把 $f(x+s,y+t)$ 里的加号换成了减号：</p>
 ${formula('b-3bbf3c707c164d52','g_{\\mathrm{conv}}(x,y)=(w * f)(x,y)=\\sum_{s=-a}^{a}\\sum_{t=-b}^{b}w(s,t)\\,f(x-s,y-t)')}
 <p data-block-id="b-9383d8d40e9e491f"><strong>为什么要多此一举地把加号改成减号（等价于先把滤波核绕中心旋转 180°，再做普通相关）？</strong>一个简洁的“单位脉冲测试”可以把原因照得一清二楚：在一张全黑（全 $0$）的 $5\times 5$ 图像正中央放唯一一个值为 $1$ 的亮点，然后拿一个不对称的 <code>1~9</code> 滤波核滑过去。在下面的实验中亲手对比“相关”和“卷积”的输出矩阵：</p></div>
 ${lab('convolution-lab','用单位脉冲看懂“相关”与“卷积”的区别','输入固定为 5×5 中心单位脉冲、边界补零、滤波核固定为非对称 1–9 核；切换“相关”与“卷积（旋转核 180°）”对比输出矩阵的数字朝向，点击输出矩阵任意格子可查看该位置的九项乘加算式。')}
 <div class="reading"><p data-block-id="b-conv-flip-reason">看到了吗？如果不翻转核直接做<strong>相关</strong>，单位脉冲的输出居然变成了倒过来的 <code>9~1</code>！而先把核旋转 180° 再滑窗（即<strong>卷积</strong>），单位脉冲激发出的响应（称为系统的冲激响应）才原原本本地还原出滤波核自身的朝向 <code>1~9</code>。不仅如此，如下表所示，只有经过这次翻转，卷积才同时具备<strong>交换律</strong>与<strong>结合律</strong>（借结合律可把连续多次线性滤波预先合并为一个等效核 $w_1 * w_2$，也是下一节可分离核加速的理论根基）：</p>
 ${table('b-ch3-2-conv-corr-table',
   ['运算性质', '卷积（Convolution，$*$）', '相关（Correlation，$\\vec{\\star}$）'],
   [
     ['交换律（Commutative）', '$f * g = g * f$', '—（一般不成立）'],
     ['结合律（Associative）', '$f * (g * h) = (f * g) * h$', '—（一般不成立）'],
     ['分配律（Distributive）', '$f * (g + h) = (f * g) + (f * h)$', '$f \\,\\vec{\\star}\\, (g + h) = (f \\,\\vec{\\star}\\, g) + (f \\,\\vec{\\star}\\, h)$']
   ]
 )}
 ${quiz('conv','下列哪一个条件能够保证任意输入图像与滤波核 w 做“相关”和做“卷积”得到完全相同的结果？',['滤波核 w 关于水平轴或垂直轴轴对称','滤波核 w 关于中心原点对称（即旋转 180° 后与自身完全重合）','滤波核 w 的所有元素之和等于 1'],1,'卷积等价于先把滤波核绕中心旋转 180° 再做相关。注意“轴对称”（例如仅上下对称但左右不对称）旋转 180° 后左右仍会颠倒；只有满足中心对称 w(s, t) = w(−s, −t)（如均值核、高斯核、标准拉普拉斯核）时，相关与卷积的结果才完全一致。')}
 <h2 data-block-id="b-000c496ae33f4368">2. 图像边缘不够放窗口怎么办？（边界填充 Padding）</h2>
 <p data-block-id="b-b6697243ffd44f29">当 $m\times n$ 窗口的中心移到图像最外圈边缘附近时，窗口有一部分会悬在原图外面而缺少像素数据。为了让输出图像保持与原图相同的 $M\times N$ 尺寸，计算前需要先在原图四周向外扩展一圈虚拟像素（对 $3\times 3$ 核向外扩 $1$ 圈；一般地，纵向扩 $a=(m-1)/2$ 行，横向扩 $b=(n-1)/2$ 列）。在下方交互示意中点击右侧结果图 $g$ 的不同位置，观察它对应左侧原图 $f$ 的哪个窗口，以及靠近边界时悬出原图外的位置是如何补上数值的：</p></div>
 ${lab('padding-window-lab','结果图位置与原图 3×3 窗口对应示意（浅粉色标示越界补零）','点击右侧 6×6 结果图 g 的任意格子（默认停在左上角点 (0, 0)），观察左侧原图 f 上对应的 3×3 窗口覆盖范围（悬出边界处以浅粉色补 0），下方同步列出取出的 3×3 窗口与全 1/9 滤波核的乘加结果。')}
 <div class="reading"><p data-block-id="b-ch3-2-pad-four-lead">除了像上方示意那样在边界外补 $0$，工程上（如 MATLAB 的 <code>padarray</code>、Python NumPy 的 <code>np.pad</code>）最常用的边界填充（Padding）方式共有四种：</p>
 <ul>
 <li data-block-id="b-pad-zero"><strong>补零填充（Zero padding）</strong>：图像外一律填 $0$。实现最简单，但若原图边缘较亮，大核平滑滤波后图像四周会因为混入了黑边而出现一圈暗框；</li>
 <li data-block-id="b-pad-sym"><strong>镜像对称填充（Symmetric / Reflect）</strong>：以图像边界为镜面将内部像素向外翻转映射，边缘过渡最为柔和自然；</li>
 <li data-block-id="b-pad-rep"><strong>复制填充（Replicate）</strong>：直接把最外侧边缘像素的值向外延伸复制，能自然避免黑框；</li>
 <li data-block-id="b-pad-circ"><strong>周期延拓（Circular）</strong>：把图像看作上下、左右首尾相接的周期平铺瓷砖，超出右边界就去最左边取像素，适用于周期性重复纹理或环视全景拼接场景。</li>
 </ul>
 ${assetFigure('b-ch3-padding-modes-fig','padding-four-modes','四种边界扩展方式的直观对比（白框内为原始图像，从左至右依次为：补零填充、镜像对称填充、复制填充与周期延拓）')}
 ${disclosure('扩展阅读：深度学习卷积层中的边界填充（以 PyTorch 为例）',H`<p data-block-id="b-ch3-2-dl-pad-p1">在现代卷积神经网络（CNN）中，每一层二维卷积同样面临完全相同的边界问题：若不做填充（<code>padding=0</code>），每经过一层 $3\times 3$ 卷积，特征图的高和宽就会各缩水 $2$ 个像素，网络堆叠几十层后空间尺寸便会消耗殆尽。因此在 PyTorch 的 <code>torch.nn.Conv2d</code> 中，通常设置 <code>padding=(k-1)//2</code>（例如 $3\times 3$ 核设 <code>padding=1</code>，或步长为 $1$ 时直接写 <code>padding='same'</code>）来保持输入与输出特征图尺寸一致，并通过 <code>padding_mode</code> 参数指定上面学到的四种填充方式：</p>
<pre class="code-key-pre">import torch.nn as nn

# 3×3 卷积设 padding=1（步长为 1 时也可写 padding='same'），使输出特征图与输入高宽一致
# padding_mode 可选：'zeros'（默认补零）| 'reflect'（镜像对称）| 'replicate'（边缘复制）| 'circular'（周期延拓）
conv = nn.Conv2d(in_channels=3, out_channels=16, kernel_size=3, padding=1, padding_mode='zeros')</pre>`,'b-ch3-2-pytorch-padding')}
 ${libraryCode('b-bc0088be52b54fab', {
   title: '在空间滤波函数中显式指定相关 / 卷积与边界填充方式',
   matlab: {
     filename: 'imfilter_corr_conv_demo.m',
     key: H`W = [1 2 3; 4 5 6; 7 8 9];
R_corr = imfilter(I, W, 'symmetric', 'corr', 'same'); % 空间相关（imfilter 默认行为）
R_conv = imfilter(I, W, 'symmetric', 'conv', 'same'); % 空间卷积（自动将核翻转 180°）`,
     full: H`clear; close all;
% 1. 在 5×5 中心单位脉冲上验证相关与卷积的数字朝向差异
impulse = zeros(5, 5); impulse(3, 3) = 1;
W = [1 2 3; 4 5 6; 7 8 9];

disp('imfilter 相关输出（中心脉冲处呈现 180° 倒置的 9~1）：');
disp(imfilter(impulse, W, 0, 'corr', 'same'));

disp('imfilter 卷积输出（中心脉冲处原样还原 1~9）：');
disp(imfilter(impulse, W, 0, 'conv', 'same'));

% 2. 在真实灰度图上显式指定镜像对称边界 'symmetric'
file = 'input.png';
if isfile(file)
    I = im2double(imread(file));
    if size(I, 3) == 3, I = rgb2gray(I); end
    h_box = ones(15, 15) / 225;
    J_zero = imfilter(I, h_box, 0,           'conv', 'same'); % 补零边界（四周发暗）
    J_sym  = imfilter(I, h_box, 'symmetric', 'conv', 'same'); % 镜像填充（边缘自然）
    subplot(1, 2, 1); imshow(J_zero); title('补零边界 (四周黑框)');
    subplot(1, 2, 2); imshow(J_sym);  title('symmetric 镜像边界');
end`,
     note: 'MATLAB 的 imfilter 默认执行相关（\'corr\'）且默认补零，而 conv2 执行卷积；调用时显式写出选项最稳妥。'
   },
   python: {
     filename: 'ndimage_corr_conv_demo.py',
     env: '依赖 numpy, pillow, scipy, matplotlib：pip install numpy pillow scipy matplotlib',
     key: H`from scipy.ndimage import correlate, convolve
W = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]], dtype=float)
R_corr = correlate(I, W, mode='reflect')   # 空间相关（不翻转核）
R_conv = convolve(I, W, mode='reflect')    # 空间卷积（自动翻转 180°）`,
     full: H`import os
import numpy as np
from PIL import Image
from scipy.ndimage import correlate, convolve
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

impulse = np.zeros((5, 5), dtype=float)
impulse[2, 2] = 1.0
W = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]], dtype=float)

print('correlate 输出（9~1）：\n', correlate(impulse, W, mode='constant', cval=0.0))
print('convolve  输出（1~9）：\n', convolve(impulse, W, mode='constant', cval=0.0))

if os.path.exists('input.png'):
    I = np.asarray(Image.open('input.png').convert('L'), dtype=float) / 255.0
    h_box = np.ones((15, 15), dtype=float) / 225.0
    J_zero = convolve(I, h_box, mode='constant', cval=0.0)
    J_sym  = convolve(I, h_box, mode='reflect')
    fig, axes = plt.subplots(1, 2, figsize=(8, 4))
    axes[0].imshow(J_zero, cmap='gray'); axes[0].set_title('补零边界 (mode=constant)')
    axes[1].imshow(J_sym, cmap='gray');  axes[1].set_title('镜像边界 (mode=reflect)')
    for ax in axes: ax.axis('off')
    plt.tight_layout(); plt.show()`,
     note: 'scipy.ndimage 默认采用镜像边界 mode=\'reflect\'；补零需指定 mode=\'constant\', cval=0。'
   }
 })}
</div>`);

cp('3-2','2','separable','可分离滤波核','秩 1 矩阵判据 · 行列外积分解 · 两次一维卷积加速',H`
 <div class="reading"><p data-block-id="b-fbcf81b103af450c">在高清图像上使用大尺寸滤波核（比如用 $43\times 43$ 的高斯核做强模糊）时，直接二维卷积的计算开销非常可观：对于 $M\times N$ 的图像和 $m\times n$ 的核，每个像素要做 $mn$ 次乘法，全图总共需要 $C_1 = M N m n$ 次乘法。有没有办法在不改变任何数学结果的前提下，大幅削减计算量？</p>
 <p data-block-id="rev-20261108-separable-example">借助卷积的结合律，如果一个二维滤波核 $w$ 恰好能拆成一个<strong>列向量 $\mathbf{v}$（$m\times 1$）与一个行向量 $\mathbf{w}^T$（$1\times n$）的外积</strong>，即 $w = \mathbf{v}\mathbf{w}^T$，我们就称它是<strong>可分离滤波核（Separable Kernel）</strong>：</p>
 ${formula('b-14fa534b5e484c69','w=\\mathbf{v}\\mathbf{w}^T,\\qquad \\begin{bmatrix}1&2&1\\\\2&4&2\\\\1&2&1\\end{bmatrix}=\\begin{bmatrix}1\\\\2\\\\1\\end{bmatrix}\\begin{bmatrix}1&2&1\\end{bmatrix}')}
 <p data-block-id="b-6e23d0457af1405a">一旦滤波核可以这样拆分，二维卷积 $f * (\mathbf{v} * \mathbf{w}^T)$ 就能分两步依次完成：<strong>第一步先用一维行核 $\mathbf{w}^T$ 对每行做横向卷积，第二步再对所得中间矩阵的每列用一维列核 $\mathbf{v}$ 做纵向卷积</strong>。下面在一个 $5\times 5$ 输入矩阵上将“两步一维卷积”与“直接 $3\times 3$ 二维核卷积”上下对照核验：</p>
 <figure data-block-id="b-ch3-2-sep-5x5-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 732 452" style="width:100%;max-width:732px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:7px" role="img" aria-label="5×5 图像上可分离两步一维卷积与直接 3×3 二维卷积的上下对照图解">
  <defs><marker id="sep-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M1 1L9 5L1 9Z" fill="#176d67"/></marker></defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle" font-size="11">
    <!-- 上排：可分离核两步一维卷积 -->
    <text x="89.5" y="26" font-size="12" font-weight="700" fill="#1c3039">5×5 输入图像 f（四周补 0）</text>
      <rect x="22" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="55.5" fill="#344943">1</text><rect x="49" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="62.5" y="55.5" fill="#344943">2</text><rect x="76" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="89.5" y="55.5" fill="#344943">0</text><rect x="103" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="116.5" y="55.5" fill="#344943">1</text><rect x="130" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="55.5" fill="#344943">3</text>
      <rect x="22" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="82.5" fill="#344943">0</text><rect x="49" y="65" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="62.5" y="82.5" font-weight="600" fill="#1c463c">2</text><rect x="76" y="65" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="89.5" y="82.5" font-weight="600" fill="#1c463c">4</text><rect x="103" y="65" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="116.5" y="82.5" font-weight="600" fill="#1c463c">2</text><rect x="130" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="82.5" fill="#344943">1</text>
      <rect x="22" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="109.5" fill="#344943">2</text><rect x="49" y="92" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="62.5" y="109.5" font-weight="600" fill="#1c463c">1</text><rect x="76" y="92" width="27" height="27" fill="#f6e8dc" stroke="#d96b27" stroke-width="1.8"/><text x="89.5" y="109.5" font-weight="700" fill="#8b4927">3</text><rect x="103" y="92" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="116.5" y="109.5" font-weight="600" fill="#1c463c">0</text><rect x="130" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="109.5" fill="#344943">2</text>
      <rect x="22" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="136.5" fill="#344943">1</text><rect x="49" y="119" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="62.5" y="136.5" font-weight="600" fill="#1c463c">3</text><rect x="76" y="119" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="89.5" y="136.5" font-weight="600" fill="#1c463c">2</text><rect x="103" y="119" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="116.5" y="136.5" font-weight="600" fill="#1c463c">4</text><rect x="130" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="136.5" fill="#344943">0</text>
      <rect x="22" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="163.5" fill="#344943">0</text><rect x="49" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="62.5" y="163.5" fill="#344943">1</text><rect x="76" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="89.5" y="163.5" fill="#344943">2</text><rect x="103" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="116.5" y="163.5" fill="#344943">1</text><rect x="130" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="163.5" fill="#344943">2</text>
    <text x="225" y="66" font-size="10.8" font-weight="600" fill="#176d67">第 1 步：逐行卷积</text>
      <rect x="189" y="76" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="201.0" y="92.0" font-weight="600" fill="#1c463c">1</text><rect x="213" y="76" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="225.0" y="92.0" font-weight="600" fill="#1c463c">2</text><rect x="237" y="76" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="249.0" y="92.0" font-weight="600" fill="#1c463c">1</text>
    <line x1="172" y1="117" x2="276" y2="117" stroke="#176d67" stroke-width="1.9" marker-end="url(#sep-arr)"/>
    <text x="225" y="135" font-size="10" fill="#5b6f67">1×3 行核 wᵀ</text>
    <text x="357.5" y="26" font-size="12" font-weight="700" fill="#176d67">中间结果 f_row = f * wᵀ</text>
      <rect x="290" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="303.5" y="55.5" fill="#344943">4</text><rect x="317" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="330.5" y="55.5" fill="#344943">5</text><rect x="344" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="357.5" y="55.5" fill="#344943">3</text><rect x="371" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="384.5" y="55.5" fill="#344943">5</text><rect x="398" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="411.5" y="55.5" fill="#344943">7</text>
      <rect x="290" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="303.5" y="82.5" fill="#344943">2</text><rect x="317" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="330.5" y="82.5" fill="#344943">8</text><rect x="344" y="65" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="357.5" y="82.5" font-weight="600" fill="#1c463c">12</text><rect x="371" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="384.5" y="82.5" fill="#344943">9</text><rect x="398" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="411.5" y="82.5" fill="#344943">4</text>
      <rect x="290" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="303.5" y="109.5" fill="#344943">5</text><rect x="317" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="330.5" y="109.5" fill="#344943">7</text><rect x="344" y="92" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="357.5" y="109.5" font-weight="600" fill="#1c463c">7</text><rect x="371" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="384.5" y="109.5" fill="#344943">5</text><rect x="398" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="411.5" y="109.5" fill="#344943">4</text>
      <rect x="290" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="303.5" y="136.5" fill="#344943">5</text><rect x="317" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="330.5" y="136.5" fill="#344943">9</text><rect x="344" y="119" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="357.5" y="136.5" font-weight="600" fill="#1c463c">11</text><rect x="371" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="384.5" y="136.5" fill="#344943">10</text><rect x="398" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="411.5" y="136.5" fill="#344943">4</text>
      <rect x="290" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="303.5" y="163.5" fill="#344943">1</text><rect x="317" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="330.5" y="163.5" fill="#344943">4</text><rect x="344" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="357.5" y="163.5" fill="#344943">6</text><rect x="371" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="384.5" y="163.5" fill="#344943">6</text><rect x="398" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="411.5" y="163.5" fill="#344943">5</text>
    <text x="501" y="50" font-size="10.8" font-weight="600" fill="#176d67">第 2 步：逐列卷积</text>
      <rect x="489" y="58" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="501.0" y="74.0" font-weight="600" fill="#1c463c">1</text>
      <rect x="489" y="82" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="501.0" y="98.0" font-weight="600" fill="#1c463c">2</text>
      <rect x="489" y="106" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="501.0" y="122.0" font-weight="600" fill="#1c463c">1</text>
    <line x1="442" y1="144" x2="558" y2="144" stroke="#176d67" stroke-width="1.9" marker-end="url(#sep-arr)"/>
    <text x="501" y="162" font-size="10" fill="#5b6f67">3×1 列核 v</text>
    <text x="641.5" y="26" font-size="12" font-weight="700" fill="#9c4c27">两步一维结果 g = f_row * v</text>
      <rect x="574" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="55.5" fill="#344943">10</text><rect x="601" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="55.5" fill="#344943">18</text><rect x="628" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="55.5" fill="#344943">18</text><rect x="655" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="55.5" fill="#344943">19</text><rect x="682" y="38" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="55.5" fill="#344943">18</text>
      <rect x="574" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="82.5" fill="#344943">13</text><rect x="601" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="82.5" fill="#344943">28</text><rect x="628" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="82.5" fill="#344943">34</text><rect x="655" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="82.5" fill="#344943">28</text><rect x="682" y="65" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="82.5" fill="#344943">19</text>
      <rect x="574" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="109.5" fill="#344943">17</text><rect x="601" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="109.5" fill="#344943">31</text><rect x="628" y="92" width="27" height="27" fill="#f6e8dc" stroke="#d96b27" stroke-width="1.8"/><text x="641.5" y="109.5" font-weight="700" fill="#8b4927">37</text><rect x="655" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="109.5" fill="#344943">29</text><rect x="682" y="92" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="109.5" fill="#344943">16</text>
      <rect x="574" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="136.5" fill="#344943">16</text><rect x="601" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="136.5" fill="#344943">29</text><rect x="628" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="136.5" fill="#344943">35</text><rect x="655" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="136.5" fill="#344943">31</text><rect x="682" y="119" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="136.5" fill="#344943">17</text>
      <rect x="574" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="163.5" fill="#344943">7</text><rect x="601" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="163.5" fill="#344943">17</text><rect x="628" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="163.5" fill="#344943">23</text><rect x="655" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="163.5" fill="#344943">22</text><rect x="682" y="146" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="163.5" fill="#344943">14</text>

    <!-- 分隔虚线与右侧结果等价标识 -->
    <line x1="22" y1="196" x2="558" y2="196" stroke="#d5e0da" stroke-width="1.2" stroke-dasharray="5 4"/>
    <rect x="574" y="185" width="135" height="22" rx="11" fill="#f6e8dc" stroke="#e2b497"/>
    <text x="641.5" y="200" font-size="10.5" font-weight="700" fill="#8b4927">↕ 25 格结果完全相等</text>

    <!-- 下排：直接与 3×3 二维核卷积对照 -->
    <text x="89.5" y="232" font-size="12" font-weight="700" fill="#1c3039">5×5 输入图像 f（四周补 0）</text>
      <rect x="22" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="261.5" fill="#344943">1</text><rect x="49" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="62.5" y="261.5" fill="#344943">2</text><rect x="76" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="89.5" y="261.5" fill="#344943">0</text><rect x="103" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="116.5" y="261.5" fill="#344943">1</text><rect x="130" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="261.5" fill="#344943">3</text>
      <rect x="22" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="288.5" fill="#344943">0</text><rect x="49" y="271" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="62.5" y="288.5" font-weight="600" fill="#1c463c">2</text><rect x="76" y="271" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="89.5" y="288.5" font-weight="600" fill="#1c463c">4</text><rect x="103" y="271" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="116.5" y="288.5" font-weight="600" fill="#1c463c">2</text><rect x="130" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="288.5" fill="#344943">1</text>
      <rect x="22" y="298" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="315.5" fill="#344943">2</text><rect x="49" y="298" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="62.5" y="315.5" font-weight="600" fill="#1c463c">1</text><rect x="76" y="298" width="27" height="27" fill="#f6e8dc" stroke="#d96b27" stroke-width="1.8"/><text x="89.5" y="315.5" font-weight="700" fill="#8b4927">3</text><rect x="103" y="298" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="116.5" y="315.5" font-weight="600" fill="#1c463c">0</text><rect x="130" y="298" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="315.5" fill="#344943">2</text>
      <rect x="22" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="342.5" fill="#344943">1</text><rect x="49" y="325" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="62.5" y="342.5" font-weight="600" fill="#1c463c">3</text><rect x="76" y="325" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="89.5" y="342.5" font-weight="600" fill="#1c463c">2</text><rect x="103" y="325" width="27" height="27" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="116.5" y="342.5" font-weight="600" fill="#1c463c">4</text><rect x="130" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="342.5" fill="#344943">0</text>
      <rect x="22" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="35.5" y="369.5" fill="#344943">0</text><rect x="49" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="62.5" y="369.5" fill="#344943">1</text><rect x="76" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="89.5" y="369.5" fill="#344943">2</text><rect x="103" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="116.5" y="369.5" fill="#344943">1</text><rect x="130" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="143.5" y="369.5" fill="#344943">2</text>
    <text x="365" y="244" font-size="10.8" font-weight="600" fill="#176d67">直接与 3×3 二维核 w = v wᵀ 卷积</text>
      <rect x="329" y="254" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="341.0" y="270.0" font-weight="600" fill="#1c463c">1</text><rect x="353" y="254" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="365.0" y="270.0" font-weight="600" fill="#1c463c">2</text><rect x="377" y="254" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="389.0" y="270.0" font-weight="600" fill="#1c463c">1</text>
      <rect x="329" y="278" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="341.0" y="294.0" font-weight="600" fill="#1c463c">2</text><rect x="353" y="278" width="24" height="24" fill="#f6e8dc" stroke="#d96b27" stroke-width="1.8"/><text x="365.0" y="294.0" font-weight="700" fill="#8b4927">4</text><rect x="377" y="278" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="389.0" y="294.0" font-weight="600" fill="#1c463c">2</text>
      <rect x="329" y="302" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="341.0" y="318.0" font-weight="600" fill="#1c463c">1</text><rect x="353" y="302" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="365.0" y="318.0" font-weight="600" fill="#1c463c">2</text><rect x="377" y="302" width="24" height="24" fill="#e2efe7" stroke="#8db5a2" stroke-width="1.1"/><text x="389.0" y="318.0" font-weight="600" fill="#1c463c">1</text>
    <line x1="174" y1="342" x2="556" y2="342" stroke="#176d67" stroke-width="1.9" marker-end="url(#sep-arr)"/>
    <text x="365" y="360" font-size="10" fill="#5b6f67">一步二维滑窗（每像素 3×3 = 9 次乘法；上排两步共 3+3 = 6 次乘法）</text>
    <text x="641.5" y="232" font-size="12" font-weight="700" fill="#9c4c27">直接二维结果 g = f * w</text>
      <rect x="574" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="261.5" fill="#344943">10</text><rect x="601" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="261.5" fill="#344943">18</text><rect x="628" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="261.5" fill="#344943">18</text><rect x="655" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="261.5" fill="#344943">19</text><rect x="682" y="244" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="261.5" fill="#344943">18</text>
      <rect x="574" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="288.5" fill="#344943">13</text><rect x="601" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="288.5" fill="#344943">28</text><rect x="628" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="288.5" fill="#344943">34</text><rect x="655" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="288.5" fill="#344943">28</text><rect x="682" y="271" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="288.5" fill="#344943">19</text>
      <rect x="574" y="298" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="315.5" fill="#344943">17</text><rect x="601" y="298" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="315.5" fill="#344943">31</text><rect x="628" y="298" width="27" height="27" fill="#f6e8dc" stroke="#d96b27" stroke-width="1.8"/><text x="641.5" y="315.5" font-weight="700" fill="#8b4927">37</text><rect x="655" y="298" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="315.5" fill="#344943">29</text><rect x="682" y="298" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="315.5" fill="#344943">16</text>
      <rect x="574" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="342.5" fill="#344943">16</text><rect x="601" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="342.5" fill="#344943">29</text><rect x="628" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="342.5" fill="#344943">35</text><rect x="655" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="342.5" fill="#344943">31</text><rect x="682" y="325" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="342.5" fill="#344943">17</text>
      <rect x="574" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="587.5" y="369.5" fill="#344943">7</text><rect x="601" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="614.5" y="369.5" fill="#344943">17</text><rect x="628" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="641.5" y="369.5" fill="#344943">23</text><rect x="655" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="668.5" y="369.5" fill="#344943">22</text><rect x="682" y="352" width="27" height="27" fill="#fff" stroke="#cfd9d3"/><text x="695.5" y="369.5" fill="#344943">14</text>

    <!-- 底部中心像素 (2, 2) 两种路径验算对照 -->
    <rect x="22" y="394" width="688" height="44" rx="5" fill="#edf4ef" stroke="#d1dfd7"/>
    <text x="366" y="412" font-size="11" fill="#1f3b34">以中心格 (2, 2) 核对：上排先按 [1, 2, 1] 横向得 [12, 7, 11]ᵀ，再按 [1, 2, 1]ᵀ 纵向算 1×12 + 2×7 + 1×11 = <tspan font-weight="700" fill="#9c4c27">37</tspan>；</text>
    <text x="366" y="429" font-size="11" fill="#1f3b34">下排直接与 3×3 核逐项相乘求和：(1×2+2×4+1×2) + (2×1+4×3+2×0) + (1×3+2×2+1×4) = 12 + 14 + 11 = <tspan font-weight="700" fill="#9c4c27">37</tspan>。</text>
  </g>
</svg>
<figcaption>5×5 图像上“可分离两步一维卷积”（上排）与“直接 3×3 二维核卷积”（下排）的完整数值对照：两条路径在全部 25 个像素位置上的输出结果逐格一致</figcaption>
</figure>
 <p data-block-id="b-ch3-2-sep-cost">对比两种算账方式：在 $M\times N$ 图像上用 $m\times n$ 二维核直接卷积共需 $C_1 = MNmn$ 次乘法，而拆成两次一维卷积后仅需 $C_2 = MN(m+n)$ 次乘法，计算量之比为 $\frac{C_2}{C_1} = \frac{m+n}{mn}$（加速比达 $\frac{mn}{m+n}$）——对于 $43\times 43$ 的大尺寸高斯核，乘法次数直接缩减为原来的 $\frac{43+43}{43\times 43} \approx \frac{1}{21.5}$，快了二十多倍！</p>
 <h2 data-block-id="b-d87071102a2b4059">如何快速判断一个核是否可分离？</h2>
 <p data-block-id="b-4e4ddf9664854f05">在线性代数中，非零矩阵能写成“一列乘一行”当且仅当它的<strong>矩阵秩为 1（$\operatorname{rank}(w)=1$，即所有行成比例、所有列也成比例）</strong>。手算检验和分解只需按以下三步操作：</p>
 <ol>
 <li data-block-id="b-sep-step1">在核 $w$ 中任找一个非零元素，记其数值为 $E$；</li>
 <li data-block-id="b-sep-step2">直接把 $E$ 所在的整列取出记为列向量 $\mathbf{c}$，所在的整行取出记为行向量 $\mathbf{r}$；</li>
 <li data-block-id="b-sep-step3">计算外积 $\frac{1}{E}\mathbf{c}\mathbf{r}$：<strong>如果算出的矩阵与原核 $w$ 每一个位置都相等</strong>，则该核可分离，令 $\mathbf{v}=\mathbf{c}$、$\mathbf{w}^T=\mathbf{r}/E$ 即完成分解；只要有一处对不上，说明秩大于 1，不可分离。</li>
 </ol>
 <p data-block-id="b-d2f0cc9019354920">常见的盒式均值核与二维高斯核 $e^{-(s^2+t^2)/(2\sigma^2)} = e^{-s^2/(2\sigma^2)}\cdot e^{-t^2/(2\sigma^2)}$ 天生都是可分离的（这也是工程中高斯模糊极快的原因）；而标准 4-邻域拉普拉斯核 $\bigl[\begin{smallmatrix}0&1&0\\1&-4&1\\0&1&0\end{smallmatrix}\bigr]$ 秩大于 1，不可分离。</p>
 ${quiz('sep','若一个 3×4 的滤波核满足可分离条件，拆成两次一维滤波后，每个输出像素的乘法次数从多少次降为多少次？',['从 12 次降为 7 次','从 12 次降为 3 次','从 7 次变为 12 次'],0,'直接二维计算每像素需 3 × 4 = 12 次乘法；拆成列（3 次）与行（4 次）两步一维滤波后，每像素只需 3 + 4 = 7 次乘法。')}
 ${exercise('ch3-sep-decomp', {
   badge: '典型推演题',
   title: '可分离卷积核的秩 1 检验与外积拆分',
   prompt: H`<p>（1）给定一个 $3\times 4$ 卷积核：</p>
     ${formula('b-ex-ch3-sep-w1', 'w_1 = \\begin{bmatrix} 3 & 6 & 9 & 6 \\\\ 1 & 2 & 3 & 2 \\\\ 2 & 4 & 6 & 4 \\end{bmatrix}')}
     <p>请判断 $w_1$ 是否为可分离滤波核？若是，请写出任意一种“列向量 $\times$ 行向量”的分解方案；若不是，请说明理由。<br>（2）若仅将 $w_1$ 右下角末项的 $4$ 改为 $5$，得到核 $w_2 = \begin{bmatrix}3 & 6 & 9 & 6 \\ 1 & 2 & 3 & 2 \\ 2 & 4 & 6 & 5\end{bmatrix}$，它是否仍然可分离？为什么？</p>`,
   hint: H`按正文的非零元素检验法：任取一个非零元素 $E$（如第 2 行第 1 列的 $E = 1$），取出它所在的整列 $\mathbf{c}$ 与整行 $\mathbf{r}$，检验 $\frac{1}{E}\mathbf{c}\mathbf{r}$ 是否与原矩阵每个位置都严格相等。`,
   answer: H`<p><strong>（1）$w_1$ 是可分离核</strong>。取第 2 行第 1 列的非零元素 $E = 1$，其所在列为 $\mathbf{c} = [3, 1, 2]^T$，所在行为 $\mathbf{r} = [1, 2, 3, 2]$。计算外积：</p>
     ${formula('b-ex-ch3-sep-a1', '\\frac{1}{E}\\mathbf{c}\\mathbf{r} = \\begin{bmatrix} 3 \\\\ 1 \\\\ 2 \\end{bmatrix} \\begin{bmatrix} 1 & 2 & 3 & 2 \\end{bmatrix} = \\begin{bmatrix} 3 & 6 & 9 & 6 \\\\ 1 & 2 & 3 & 2 \\\\ 2 & 4 & 6 & 4 \\end{bmatrix} = w_1')}
     <p>外积结果与 $w_1$ 逐元素完全一致（各行均是 $[1, 2, 3, 2]$ 的倍数，矩阵秩为 $1$），因此可拆分为列核 $\mathbf{v} = [3, 1, 2]^T$ 与行核 $\mathbf{w}^T = [1, 2, 3, 2]$（任意常数倍缩放配对如 $[6, 2, 4]^T$ 与 $[0.5, 1, 1.5, 1]$ 均等价），依次沿竖直方向和水平方向做两次一维卷积即可。</p>
     <p><strong>（2）$w_2$ 不可分离</strong>。第 3 行前三个元素均为第 2 行的 $2$ 倍，唯独末项 $5 \ne 2\times 2 = 4$，破坏了行间比例关系；例如取第 2、3 行与第 3、4 列构成的 $2\times 2$ 子式 $\det\begin{bmatrix}3 & 2 \\ 6 & 5\end{bmatrix} = 3\times 5 - 2\times 6 = 3 \ne 0$，故 $\operatorname{rank}(w_2) \ge 2$，无法表示为单个列向量与单个行向量的外积。</p>`
 })}</div>`);

cp('3-2','3','smoothing','平滑与排序统计滤波','盒式与高斯线性平滑 · 中值与极值排序滤波 · 保边去噪权衡',H`
 <div class="reading"><p data-block-id="b-de49f22006154e80">弄懂了滑窗运算机制，我们正式用它来解决第一类实际任务：<strong>平滑与去噪（Smoothing）</strong>。基本思想很直观——随机噪点往往是孤立突变的，而真实景物的灰度在局部小范围内大多平缓相近；用邻域像素互相“拉一把”，就能抚平突兀的毛刺。按邻域组合规则的数学性质，空间平滑滤波器分为两大阵营：一类是固定权重乘加求和的<strong>线性空间滤波</strong>（如盒式均值与高斯滤波，本质上是窗口内像素的固定线性组合，可统一写成滤波核卷积）；另一类是依赖数值大小比较排序的<strong>非线性空间滤波</strong>（如中值、最大值与最小值滤波，它们同样使用滑动窗口，但求中位数或极值无法写成一组像素的固定线性组合，因此不能表示为固定滤波核的卷积）。两类方法面对不同噪声时表现截然不同。</p>
 <h2 data-block-id="b-b25be05b29404142">1. 线性平滑：盒式均值滤波与高斯滤波</h2>
 <p data-block-id="b-d9162444cc9449d9">最朴素的线性平滑是<strong>盒式滤波器（Box Filter）</strong>：窗口内所有像素平起平坐，权重一律取 $1/(mn)$。但“一视同仁”有个明显缺点：离中心很远的边缘像素居然和紧挨中心的像素拥有一样高的话语权，窗口稍大就会让物体边缘模糊出明显的方框感。更合理的做法是<strong>按距离远近分配权重——越靠近中心权重越大，越往外越平滑衰减</strong>，这就是经典的<strong>高斯滤波器（Gaussian Filter）</strong>：</p>
 ${formula('b-f0e80ef145bf4b34','w_{\\mathrm{box}}(s,t)=\\frac{1}{mn},\\qquad w_G(s,t)=\\frac{e^{-(s^2+t^2)/(2\\sigma^2)}}{\\sum_{u,v}e^{-(u^2+v^2)/(2\\sigma^2)}}','σ（标准差）控制高斯钟形曲面的宽窄：σ 越大，周围像素参与度越高，模糊越强。')}
 <p data-block-id="b-c00dfa85ab1843b5">实现高斯滤波有两个实用细节：第一是<strong>核尺寸截断规则</strong>——连续高斯函数在距离中心 $3\sigma$ 以外的值已经微乎其微，工程上通常取略大于 $6\sigma$ 的最小奇数作为窗口边长（即 $\lceil 6\sigma\rceil$，如 $\sigma=7$ 时取 $43\times 43$），再大几乎看不出差别却白白耗费算力；第二是<strong>归一化（除以全部系数之和）</strong>——保证所有权重加起来严格等于 $1$。为什么必须归一化为 $1$？因为在一片灰度恒为 $c$ 的均匀背景上滤波时，输出是 $c\sum w(s,t)$：若核总和大于 $1$，每滤一次整张图就变亮一截；总和小于 $1$ 则越滤越暗，唯有总和等于 $1$ 才能保持画面原有整体亮度不变。</p>
 <h2 data-block-id="b-cf14f5010ff24c50">2. 非线性排序统计滤波：为什么对付椒盐噪点要用“中位数”？</h2>
 <p data-block-id="rev-20261108-smoothing-example">如果照片里混入的不是轻微起伏的高斯噪点，而是像撒了盐粒（纯白 $255$）和胡椒粉（纯黑 $0$）一样的极端脉冲噪声，均值和高斯滤波就会立刻露怯。算一笔小账就明白：设 $3\times 3$ 窗口里原本有 8 个灰度为 $10$ 的暗背景，混进了 1 颗灰度 $250$ 的白盐粒。求算术平均得到 $(8\times 10 + 250)/9 \approx 36.7$——白噪点没除干净，反倒摊成了一团灰斑！</p>
 <p data-block-id="b-b8377d8ab31a4222"><strong>中值滤波器（Median Filter）</strong>换了一种干脆利落的思路：不做加权乘法，直接把窗口内 $mn$ 个像素从小到大排队，取正中间第 $(mn+1)/2$ 名作为输出（例如将邻域九个数排序为 <code>45, 113, 127, 166, 166, 171, 205, 217, 242</code>，直接取正中间第 5 名 <code>166</code>）：</p>
 ${formula('b-f186992f46484bc5','g(x,y)=\\operatorname{median}_{(s,t)\\in S_{xy}}f(s,t)')}
 <p data-block-id="b-8b2d537e2510420d">在刚才“八个 $10$ 加一个 $250$”的窗口里，排队结果是 <code>10, 10, 10, 10, [10], 10, 10, 10, 250</code>——极端的 $250$ 被一把推到了队尾，正中间第 5 名稳稳当当还是 $10$，噪点被无痕抹除且丝毫不模糊边缘！当然，中值滤波也不是万能灵药：如果窗口里穿过的是一条只有 1 像素宽的真实亮细线（3 个 $250$ 和 6 个 $10$），排队后占少数的 3 个亮点同样抢不到第 5 名，真实细线也会被误当成噪点抹掉。</p>
 <h2 data-block-id="b-08a2628c83b94069">3. 最大值、最小值与双边保边滤波</h2>
 <p data-block-id="b-e7dfdb603eca4bde">既然能取队伍正中间的第 50% 分位，自然也能取队首或队尾：<strong>最小值滤波（Min Filter）</strong>专挑窗口里最暗的值，能一口吃掉纯白“盐噪声”（同时会让亮物体收缩一圈）；<strong>最大值滤波（Max Filter）</strong>专挑最亮的值，能吃掉纯黑“胡椒噪声”（同时会让亮物体扩张一圈）。</p>
 <p data-block-id="b-0368d27334cb4797">〔拓展〕此外，在线性高斯平滑的基础上还能演化出一种兼顾“平滑平坦区”与“拒绝跨边缘模糊”的非线性工具——<strong>双边滤波（Bilateral Filter）</strong>。普通高斯滤波只看空间距离：哪怕邻居像素跨过了明暗悬殊的物体边界，只要离得近就照样给高权重，所以边缘一定会变糊。双边滤波在此基础上多乘了一项“灰度相似度高斯权重”：</p>
 ${formula('b-e0a82833d14d4167','g(p)=\\frac{\\sum_{q\\in S_p}w_s(\\|p-q\\|)\\,w_r(|f(p)-f(q)|)\\,f(q)}{\\sum_{q\\in S_p}w_s(\\|p-q\\|)\\,w_r(|f(p)-f(q)|)}')}
 <p data-block-id="b-bda09bdd92874327">只有“位置既近（$w_s$ 大）、灰度又差不多（$w_r$ 大）”的同类像素才会互相平均；一旦跨越边缘导致灰度差 $|f(p)-f(q)|$ 很大，$w_r$ 迅速衰减趋近于 $0$，自动切断跨边界混色，从而实现经典的“磨皮保边”效果。现在到下方的含噪小猫与电路板图像上亲自比一比这几类滤波器的表现：</p></div>
${lab('smoothing-lab','平滑滤波与排序统计去噪对比','默认选中最基础的“均值 / 盒式”滤波，随后可按从简到繁的顺序依次切换“高斯”“中值”“最小值”“最大值”与“双边〔拓展〕”，在含噪小猫和椒盐噪声电路板上对比去噪与保边差异；点击图像可查看选中像素邻域的求和或排序过程。')}
 <div class="reading">
 ${disclosure('查看不同窗口尺寸下的盒式均值滤波模糊对照',assetFigure('b-59833f009c074b82','testReference','测试原图及 3×3、11×11、21×21 盒式均值滤波随窗口增大逐渐模糊的效果'))}
 ${quiz('median','用 3×3 中值滤波器处理含噪电路板图像时，它能否在去除孤立椒盐噪点的同时，保证绝对不损伤任何单像素宽的细导线？',['能保证','不能保证，窗口内占少数的细线像素同样可能在排序中被替换掉'],1,'3×3 窗口共 9 个像素，一条穿过中心的单像素细线只占 3 个像素（不足半数 5 个），中位数仍会落到背景灰度上，导致细线断裂或尖角变钝。')}</div>`);

cp('3-2','4','derivatives','差分与图像细节','一阶与二阶有限差分 · 斜坡与阶跃边缘响应 · 零交叉特性',H`
 <div class="reading"><p data-block-id="b-b8ab09b3c1ed4906">如果说平滑滤波的本质是“邻域求和平均（对应微积分中的<strong>积分</strong>）”，专门抚平突变、模糊细节；那么反过来，想突出边缘与细微纹理——也就是<strong>图像锐化（Sharpening）</strong>——自然就要反其道而行之，去寻找灰度剧烈变化的地方，它对应的数学工具正是<strong>导数与微分</strong>。</p>
 <p data-block-id="b-6b13625957624147">在离散像素序列上，导数用相邻像素的<strong>有限差分（Finite Difference）</strong>来定义。沿着图像的一行取出灰度序列 $f(x)$，一阶前向差分与二阶中心差分分别写作：</p>
 ${formula('b-e0e882b584e8439','\\Delta f(x)=f(x+1)-f(x),\\qquad \\Delta^2f(x)=\\Delta f(x)-\\Delta f(x-1)=f(x+1)+f(x-1)-2f(x)','一阶差分衡量灰度变化的快慢（斜率）；二阶差分衡量斜率本身发生转折的剧烈程度。')}
 <h2 data-block-id="b-881533153b5c4b69">从一行灰度剖面看懂一阶与二阶差分的性格差异</h2>
 <p data-block-id="rev-20261108-derivative-observe">观察一条同时包含<strong>平坦段、渐变斜坡（Ramp）、陡峭阶跃（Step）和孤立亮点</strong>的一维灰度剖面，可以把一阶与二阶差分的不同脾气对比得淋漓尽致。先拿一个小序列 <code>[10, 10, 20, 30, 30]</code> 心算体会一下：相邻相减得到一阶差分 <code>[0, 10, 10, 0]</code>——只要处在斜坡上升途中，一阶差分就持续非零（对应较宽的边缘带）；再对斜率变化求二阶差分，斜坡中段每秒匀速涨 $10$，斜率没变，二阶差分反倒等于 $0$！只有在<strong>刚踏上斜坡的起点</strong>（由平转升，算出 $+10$）和<strong>刚走完斜坡的终点</strong>（由升转平，算出 $-10$）才会冒出一正一负两个尖峰。</p>
 <p data-block-id="b-fe9e2c497fee44d5">对照下方经典的一维水平扫描线灰度序列及其一阶、二阶差分响应图，可以直观核对每一段波形的对应关系：</p>
 <figure data-block-id="b-ch3-1d-deriv-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 680 390" style="width:100%;max-width:680px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="一维灰度扫描线及一阶、二阶差分对照图（教材图 3.44）">
<g font-family="Segoe UI, system-ui, sans-serif">
<text x="16" y="31" font-size="11.5" font-weight="600" fill="#1c3039">扫描线灰度 f(x)</text>
<text x="16" y="57" font-size="11.5" font-weight="600" fill="#176d67">一阶差分 Δf</text>
<text x="16" y="81" font-size="11.5" font-weight="600" fill="#bb653e">二阶差分 Δ²f</text>
<rect x="104" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="118" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="132" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="146" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="160" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="174" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="188" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="202" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="216" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="230" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">5</text>
<rect x="244" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="258" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">4</text>
<rect x="272" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="286" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">3</text>
<rect x="300" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="314" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">2</text>
<rect x="328" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="342" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">1</text>
<rect x="356" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="370" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">1</text>
<rect x="384" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="398" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">1</text>
<rect x="412" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="426" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">1</text>
<rect x="440" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="454" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">1</text>
<rect x="468" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="482" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">1</text>
<rect x="496" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="510" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="524" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="538" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="552" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="566" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="580" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="594" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<rect x="608" y="15" width="28" height="23" fill="#ffffff" stroke="#b9c7bf"/>
<text x="622" y="31" font-size="11.5" text-anchor="middle" fill="#1c3039">6</text>
<text x="146" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="174" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="202" y="57" font-size="11.5" font-weight="600" text-anchor="middle" fill="#176d67">-1</text>
<text x="230" y="57" font-size="11.5" font-weight="600" text-anchor="middle" fill="#176d67">-1</text>
<text x="258" y="57" font-size="11.5" font-weight="600" text-anchor="middle" fill="#176d67">-1</text>
<text x="286" y="57" font-size="11.5" font-weight="600" text-anchor="middle" fill="#176d67">-1</text>
<text x="314" y="57" font-size="11.5" font-weight="600" text-anchor="middle" fill="#176d67">-1</text>
<text x="342" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="370" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="398" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="426" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="454" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="482" y="57" font-size="11.5" font-weight="600" text-anchor="middle" fill="#176d67">5</text>
<text x="510" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="538" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="566" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="594" y="57" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="146" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="174" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="202" y="81" font-size="11.5" font-weight="600" text-anchor="middle" fill="#bb653e">-1</text>
<text x="230" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="258" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="286" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="314" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="342" y="81" font-size="11.5" font-weight="600" text-anchor="middle" fill="#bb653e">1</text>
<text x="370" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="398" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="426" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="454" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="482" y="81" font-size="11.5" font-weight="600" text-anchor="middle" fill="#bb653e">5</text>
<text x="510" y="81" font-size="11.5" font-weight="600" text-anchor="middle" fill="#bb653e">-5</text>
<text x="538" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="566" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<text x="594" y="81" font-size="11.5" font-weight="400" text-anchor="middle" fill="#87968f">0</text>
<line x1="104" y1="94" x2="640" y2="94" stroke="#e2e8e4"/>
<text x="146" y="110" font-size="10.5" fill="#6c777b" text-anchor="middle">平坦段</text>
<text x="272" y="110" font-size="10.5" fill="#176d67" font-weight="600" text-anchor="middle">← 渐变斜坡段 (Ramp) →</text>
<text x="412" y="110" font-size="10.5" fill="#6c777b" text-anchor="middle">平坦段</text>
<text x="496" y="110" font-size="10.5" fill="#bb653e" font-weight="600" text-anchor="middle">阶跃边缘 (Step)</text>
<text x="594" y="110" font-size="10.5" fill="#6c777b" text-anchor="middle">平坦段</text>
<line x1="202" y1="116" x2="202" y2="372" stroke="#e5ece7" stroke-dasharray="3 3"/>
<line x1="342" y1="116" x2="342" y2="372" stroke="#e5ece7" stroke-dasharray="3 3"/>
<line x1="482" y1="116" x2="482" y2="372" stroke="#e5ece7" stroke-dasharray="3 3"/>
<line x1="510" y1="116" x2="510" y2="372" stroke="#e5ece7" stroke-dasharray="3 3"/>
<line x1="104" y1="184.0" x2="640" y2="184.0" stroke="#d5ded8"/>
<text x="86" y="156" font-size="12" font-weight="600" fill="#1c3039" text-anchor="end">原剖面 f(x)</text>
<polyline points="118,132.3 146,132.3 174,132.3 202,132.3 230,140.9 258,149.5 286,158.2 314,166.8 342,175.4 370,175.4 398,175.4 426,175.4 454,175.4 482,175.4 510,132.3 538,132.3 566,132.3 594,132.3 622,132.3" fill="none" stroke="#1c3039" stroke-width="2.2"/>
<circle cx="118" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="146" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="174" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="202" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="230" cy="140.9" r="3.2" fill="#1c3039"/>
<circle cx="258" cy="149.5" r="3.2" fill="#1c3039"/>
<circle cx="286" cy="158.2" r="3.2" fill="#1c3039"/>
<circle cx="314" cy="166.8" r="3.2" fill="#1c3039"/>
<circle cx="342" cy="175.4" r="3.2" fill="#1c3039"/>
<circle cx="370" cy="175.4" r="3.2" fill="#1c3039"/>
<circle cx="398" cy="175.4" r="3.2" fill="#1c3039"/>
<circle cx="426" cy="175.4" r="3.2" fill="#1c3039"/>
<circle cx="454" cy="175.4" r="3.2" fill="#1c3039"/>
<circle cx="482" cy="175.4" r="3.2" fill="#1c3039"/>
<circle cx="510" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="538" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="566" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="594" cy="132.3" r="3.2" fill="#1c3039"/>
<circle cx="622" cy="132.3" r="3.2" fill="#1c3039"/>
<line x1="104" y1="254.0" x2="640" y2="254.0" stroke="#c8d4cd"/>
<text x="86" y="250" font-size="12" font-weight="600" fill="#176d67" text-anchor="end">一阶 Δf</text>
<polyline points="146,254.0 174,254.0 202,262.0 230,262.0 258,262.0 286,262.0 314,262.0 342,254.0 370,254.0 398,254.0 426,254.0 454,254.0 482,214.0 510,254.0 538,254.0 566,254.0 594,254.0" fill="none" stroke="#176d67" stroke-width="2.2"/>
<circle cx="146" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="174" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="202" cy="262.0" r="3.2" fill="#176d67"/>
<circle cx="230" cy="262.0" r="3.2" fill="#176d67"/>
<circle cx="258" cy="262.0" r="3.2" fill="#176d67"/>
<circle cx="286" cy="262.0" r="3.2" fill="#176d67"/>
<circle cx="314" cy="262.0" r="3.2" fill="#176d67"/>
<circle cx="342" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="370" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="398" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="426" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="454" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="482" cy="214.0" r="3.2" fill="#176d67"/>
<circle cx="510" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="538" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="566" cy="254.0" r="3.2" fill="#176d67"/>
<circle cx="594" cy="254.0" r="3.2" fill="#176d67"/>
<text x="258" y="278.0" font-size="10" fill="#176d67" text-anchor="middle">整个斜坡段持续非零</text>
<text x="518" y="218.0" font-size="10" fill="#176d67">阶跃单峰 (+5)</text>
<line x1="104" y1="332.0" x2="640" y2="332.0" stroke="#c8d4cd"/>
<text x="86" y="336" font-size="12" font-weight="600" fill="#bb653e" text-anchor="end">二阶 Δ²f</text>
<polyline points="146,332.0 174,332.0 202,339.2 230,332.0 258,332.0 286,332.0 314,332.0 342,324.8 370,332.0 398,332.0 426,332.0 454,332.0 482,296.0 510,368.0 538,332.0 566,332.0 594,332.0" fill="none" stroke="#bb653e" stroke-width="2.2"/>
<circle cx="146" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="174" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="202" cy="339.2" r="3.2" fill="#bb653e"/>
<circle cx="230" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="258" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="286" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="314" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="342" cy="324.8" r="3.2" fill="#bb653e"/>
<circle cx="370" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="398" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="426" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="454" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="482" cy="296.0" r="3.2" fill="#bb653e"/>
<circle cx="510" cy="368.0" r="3.2" fill="#bb653e"/>
<circle cx="538" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="566" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="594" cy="332.0" r="3.2" fill="#bb653e"/>
<circle cx="496.0" cy="332.0" r="4.2" fill="#ffffff" stroke="#bb653e" stroke-width="2"/>
<text x="258" y="319.0" font-size="10" fill="#bb653e" text-anchor="middle">仅斜坡起止拐点非零，中段为 0</text>
<text x="542.0" y="326.0" font-size="10" fill="#bb653e">正负双峰与零交叉点</text>
</g></svg>
<figcaption>一维水平扫描线的一阶与二阶差分对照（对应教材图 3.44）：上方为像素灰度序列及两阶差分数值，下方为对齐的三条响应波形</figcaption>
</figure>
 <p data-block-id="b-b5892926cd144494">对照上图归纳起来，一阶与二阶导数在图像处理中各有鲜明分工（这套规律到第十章图像分割还会再次挑大梁）：</p>
 <ul>
 <li data-block-id="b-der-prop-1"><strong>平坦区域</strong>：灰度恒定不变，一阶差分和二阶差分严格为 $0$，不会产生多余干扰；</li>
 <li data-block-id="b-der-prop-2"><strong>一阶差分的特点</strong>：对灰度阶跃产生较强的单峰响应，沿着整个渐变斜坡持续非零，适合用来稳健地检测边缘是否存在及其强弱（即梯度算子）；</li>
 <li data-block-id="b-der-prop-3"><strong>二阶差分的特点</strong>：对<strong>孤立细点、细线</strong>以及斜坡拐点的响应远比一阶差分强烈，且在陡峭阶跃边缘两侧产生一正一负的<strong>双峰效应</strong>（正负连线穿过零轴的位置即“零交叉点”，可用于精确定位边缘中心）。正是由于这种强烈的双侧对比反差，二阶导数成了下一节<strong>图像细节锐化</strong>的首选利器。</li>
 </ul>
 ${callout('b-860723b4cfcf4f50','求导的双刃剑：对噪声高度敏感','噪点本质上就是局部灰度的剧烈跳变。求一阶差分已经会放大随机波动，求二阶差分更是把波动再放大一轮。因此在噪声明显的图像上做锐化或边缘提取时，往往需要先配合适度平滑。')}
 ${quiz('diff','在一片灰度恒为 20 的平坦区域内部，像素序列 [20, 20, 20, 20] 内点的一阶差分与二阶差分分别是多少？',['一阶与二阶差分均为 0','一阶与二阶差分均为 20','一阶差分为 0，二阶差分为 −40'],0,'任何微分/差分算子设计的首要前提都是在灰度恒定区响应为 0：20 − 20 = 0，20 + 20 − 2×20 = 0。')}
 ${exercise('ch3-1d-edge-plot', {
   badge: '计算与作图题',
   title: '一维斜坡与阶跃序列的一阶、二阶差分计算及波形作图',
   prompt: H`
     <p>已知一条含 11 个采样点（坐标 $x = 0, 1, \dots, 10$）的水平扫描线灰度剖面：</p>
     ${formula('b-ex-ch3-1d-seq', H`f = [2,\; 2,\; 2,\; 4,\; 6,\; 8,\; 8,\; 8,\; 3,\; 3,\; 3]`)}
     <p>其中 $x=2\to 5$ 为平缓上升的斜坡边缘，$x=7\to 8$ 为陡峭下降的阶跃边缘。请按定义 $\Delta f(x) = f(x+1)-f(x)$（$x=0\dots 9$）与 $\Delta^2 f(x) = f(x+1)+f(x-1)-2f(x)$（内点 $x=1\dots 9$）计算两阶差分序列，并在坐标纸上画出对齐的三条折线图（点击插图可放大查看）。</p>
   `,
   hint: '留意两处关键特征：① 斜坡中间段（x = 3, 4）斜率恒为 +2，因此二阶差分为 0，仅在斜坡起点 x = 2 与终点 x = 5 各出一个尖峰；② 陡降阶跃（8 → 3）在亮侧 x = 7 产生负峰 −5、暗侧 x = 8 产生正峰 +5，中间穿过零点。',
   answer: H`
     <p><strong>解：</strong>逐点代入前向一阶差分与中心二阶差分公式，所得数值汇总如下表（首尾边界点二阶差分记为 <code>—</code>）：</p>
     ${table('b-ex-ch3-1d-tbl', ['坐标 x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [
       ['灰度 f(x)', '2', '2', '2', '4', '6', '8', '8', '8', '3', '3', '3'],
       ['一阶差分 Δf(x)', '0', '0', '+2', '+2', '+2', '0', '0', '−5', '0', '0', '—'],
       ['二阶差分 Δ²f(x)', '—', '0', '+2', '0', '0', '−2', '0', '−5', '+5', '0', '—']
     ])}
     <figure class="reading-figure">
       <svg viewBox="0 0 600 286" style="width:100%;max-width:600px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="一维斜坡与阶跃序列的一二阶差分作图解答">
         <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11">
           <text x="68" y="24" fill="#6c777b" font-size="10">x =</text>
           <g fill="#5b6c71" text-anchor="middle" font-size="10.5">
             <text x="95" y="24">0</text><text x="141" y="24">1</text><text x="187" y="24">2</text><text x="233" y="24">3</text><text x="279" y="24">4</text><text x="325" y="24">5</text><text x="371" y="24">6</text><text x="417" y="24">7</text><text x="463" y="24">8</text><text x="509" y="24">9</text><text x="555" y="24">10</text>
           </g>
           <g stroke="#eef2ee" stroke-width="1">
             <line x1="95" y1="30" x2="95" y2="262"/><line x1="141" y1="30" x2="141" y2="262"/><line x1="187" y1="30" x2="187" y2="262"/><line x1="233" y1="30" x2="233" y2="262"/><line x1="279" y1="30" x2="279" y2="262"/><line x1="325" y1="30" x2="325" y2="262"/><line x1="371" y1="30" x2="371" y2="262"/><line x1="417" y1="30" x2="417" y2="262"/><line x1="463" y1="30" x2="463" y2="262"/><line x1="509" y1="30" x2="509" y2="262"/><line x1="555" y1="30" x2="555" y2="262"/>
           </g>
           <!-- Row 1: f(x) in [0..8], y = 92 - 6.5*f -->
           <line x1="80" y1="92" x2="570" y2="92" stroke="#d5ded8"/>
           <text x="72" y="66" text-anchor="end" font-weight="600" fill="#1c3039">f(x)</text>
           <polyline points="95,79 141,79 187,79 233,66 279,53 325,40 371,40 417,40 463,72.5 509,72.5 555,72.5" fill="none" stroke="#1c3039" stroke-width="2.2"/>
           <g fill="#1c3039"><circle cx="95" cy="79" r="3.2"/><circle cx="141" cy="79" r="3.2"/><circle cx="187" cy="79" r="3.2"/><circle cx="233" cy="66" r="3.2"/><circle cx="279" cy="53" r="3.2"/><circle cx="325" cy="40" r="3.2"/><circle cx="371" cy="40" r="3.2"/><circle cx="417" cy="40" r="3.2"/><circle cx="463" cy="72.5" r="3.2"/><circle cx="509" cy="72.5" r="3.2"/><circle cx="555" cy="72.5" r="3.2"/></g>
           <!-- Row 2: Δf(x) in [-5..+2], zero line y = 142, scale 6.5px/unit -->
           <line x1="80" y1="142" x2="570" y2="142" stroke="#c8d4cd"/>
           <text x="72" y="146" text-anchor="end" font-weight="600" fill="#176d67">Δf(x)</text>
           <polyline points="95,142 141,142 187,129 233,129 279,129 325,142 371,142 417,174.5 463,142 509,142" fill="none" stroke="#176d67" stroke-width="2.2"/>
           <g fill="#176d67"><circle cx="95" cy="142" r="3.2"/><circle cx="141" cy="142" r="3.2"/><circle cx="187" cy="129" r="3.2"/><circle cx="233" cy="129" r="3.2"/><circle cx="279" cy="129" r="3.2"/><circle cx="325" cy="142" r="3.2"/><circle cx="371" cy="142" r="3.2"/><circle cx="417" cy="174.5" r="3.2"/><circle cx="463" cy="142" r="3.2"/><circle cx="509" cy="142" r="3.2"/></g>
           <text x="233" y="121" text-anchor="middle" fill="#176d67" font-size="10">斜坡持续 +2</text>
           <text x="417" y="188" text-anchor="middle" fill="#176d67" font-size="10">阶跃 −5</text>
           <!-- Row 3: Δ²f(x) in [-5..+5], zero line y = 228, scale 6.2px/unit -->
           <line x1="80" y1="228" x2="570" y2="228" stroke="#c8d4cd"/>
           <text x="72" y="232" text-anchor="end" font-weight="600" fill="#bb653e">Δ²f(x)</text>
           <polyline points="141,228 187,215.6 233,228 279,228 325,240.4 371,228 417,259 463,197 509,228" fill="none" stroke="#bb653e" stroke-width="2.2"/>
           <g fill="#bb653e"><circle cx="141" cy="228" r="3.2"/><circle cx="187" cy="215.6" r="3.2"/><circle cx="233" cy="228" r="3.2"/><circle cx="279" cy="228" r="3.2"/><circle cx="325" cy="240.4" r="3.2"/><circle cx="371" cy="228" r="3.2"/><circle cx="417" cy="259" r="3.2"/><circle cx="463" cy="197" r="3.2"/><circle cx="509" cy="228" r="3.2"/></g>
           <circle cx="440" cy="228" r="4" fill="#fff" stroke="#bb653e" stroke-width="2"/>
           <text x="187" y="208" text-anchor="middle" fill="#bb653e" font-size="10">+2</text>
           <text x="325" y="254" text-anchor="middle" fill="#bb653e" font-size="10">−2</text>
           <text x="440" y="274" text-anchor="middle" fill="#bb653e" font-size="10">阶跃双峰 (−5 → +5) 与零交叉点</text>
         </g>
       </svg>
       <figcaption>标准作图解答：斜坡段一阶差分呈宽台（+2）、二阶差分仅在起止点出现 +2 与 −2；陡降阶跃处二阶差分出现 −5 与 +5 双峰，连线中点恰为零交叉边缘中心（点击图形可放大）</figcaption>
     </figure>
   `
 })}</div>`);

cp('3-2','5','sharpening','拉普拉斯锐化','拉普拉斯二阶算子 · 带符号响应可视化 · 合成锐化滤波核',H`
 <div class="reading"><p data-block-id="b-b9f25c0432df4285">把上一节的一维二阶差分沿横向 $x$ 和纵向 $y$ 直接相加，就得到了二维图像中最简洁的各向同性（旋转不变）二阶微分算子——<strong>拉普拉斯算子（Laplacian）</strong>：</p>
 ${formula('b-lap-def-formula','\\nabla^2 f(x,y)=\\frac{\\partial^2 f}{\\partial x^2}+\\frac{\\partial^2 f}{\\partial y^2}=\\big[f(x+1,y)+f(x-1,y)+f(x,y+1)+f(x,y-1)\\big]-4f(x,y)')}
 <p data-block-id="b-6bff1ed5d22d417d">写成 $3\times 3$ 空间滤波核，就是上下左右为 $1$、中心为 $-4$ 的四邻域核 $L_4$（若把四个对角邻居也一并纳入，中心则改为 $-8$，得到八邻域核 $L_8$，核内所有权重之和始终等于 $0$）。</p>
 <h2 data-block-id="b-why-subtract-lap">1. 锐化公式里到底是“加”还是“减”拉普拉斯？</h2>
 <p data-block-id="rev-20261108-sharp-example">很多同学背公式时总记混正负号，其实根本不用死记，拿一个四点阶跃边缘 <code>[50, 50, 100, 100]</code> 算一下就永远不会错：在暗侧边缘点 <code>50</code> 处，二阶差分算出 $100 + 50 - 2\times 50 = +50$；在亮侧边缘点 <code>100</code> 处，算出 $100 + 50 - 2\times 100 = -50$。我们想要“锐化”边缘，就是希望<strong>暗侧更暗、亮侧更亮</strong>，把交界处的反差撑大！于是自然应该用<strong>原图减去二阶差分</strong>：暗侧 $50 - (+50) = 0$（更暗了），亮侧 $100 - (-50) = 150$（更亮了），原本只有 $50$ 的明暗落差一下子跃升到了 $150$！对照下方一维斜坡边缘的波形与灰度条带图可以看到这一机理：</p>
 <figure data-block-id="b-ch3-1d-sharpen-fig" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 650 304" style="width:100%;max-width:650px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="一维模糊边缘减去二阶差分实现锐化的机理图">
 <defs>
  <linearGradient id="grad-blur-edge" x1="0" x2="1" y1="0" y2="0">
   <stop offset="0%" stop-color="#484848"/><stop offset="26%" stop-color="#494949"/>
   <stop offset="38%" stop-color="#606060"/><stop offset="50%" stop-color="#868686"/>
   <stop offset="62%" stop-color="#ababab"/><stop offset="74%" stop-color="#c2c2c2"/>
   <stop offset="100%" stop-color="#c3c3c3"/>
  </linearGradient>
  <linearGradient id="grad-sharp-edge" x1="0" x2="1" y1="0" y2="0">
   <stop offset="0%" stop-color="#484848"/><stop offset="36%" stop-color="#474747"/>
   <stop offset="44%" stop-color="#363636"/><stop offset="48.2%" stop-color="#171717"/>
   <stop offset="50%" stop-color="#868686"/><stop offset="51.8%" stop-color="#f3f3f3"/>
   <stop offset="56%" stop-color="#d4d4d4"/><stop offset="64%" stop-color="#c3c3c3"/>
   <stop offset="100%" stop-color="#c3c3c3"/>
  </linearGradient>
 </defs>
 <g font-family="Segoe UI, system-ui, sans-serif">
  <!-- Vertical edge center line x=251 -->
  <line x1="251" y1="14" x2="251" y2="288" stroke="#dfe6e1" stroke-dasharray="4 3"/>

  <!-- Row 1: Wide blurry ramp edge f(x) -->
  <rect x="56" y="16" width="390" height="72" fill="#ffffff" stroke="#d5ded8"/>
  <line x1="56" y1="78.0" x2="446" y2="78.0" stroke="#eef2ef"/>
  <line x1="56" y1="26.0" x2="446" y2="26.0" stroke="#eef2ef"/>
  <polyline points="56.0,78.0 58.4,78.0 60.9,78.0 63.3,78.0 65.8,78.0 68.2,78.0 70.6,78.0 73.1,78.0 75.5,78.0 77.9,77.9 80.4,77.9 82.8,77.9 85.2,77.9 87.7,77.9 90.1,77.9 92.6,77.9 95.0,77.9 97.4,77.9 99.9,77.9 102.3,77.9 104.8,77.9 107.2,77.8 109.6,77.8 112.1,77.8 114.5,77.8 116.9,77.8 119.4,77.7 121.8,77.7 124.2,77.7 126.7,77.6 129.1,77.6 131.6,77.6 134.0,77.5 136.4,77.5 138.9,77.4 141.3,77.4 143.8,77.3 146.2,77.2 148.6,77.1 151.1,77.1 153.5,77.0 155.9,76.9 158.4,76.8 160.8,76.6 163.2,76.5 165.7,76.3 168.1,76.2 170.6,76.0 173.0,75.8 175.4,75.6 177.9,75.4 180.3,75.1 182.8,74.8 185.2,74.5 187.6,74.2 190.1,73.8 192.5,73.4 194.9,73.0 197.4,72.6 199.8,72.1 202.2,71.5 204.7,70.9 207.1,70.3 209.6,69.7 212.0,69.0 214.4,68.2 216.9,67.4 219.3,66.6 221.8,65.7 224.2,64.7 226.6,63.8 229.1,62.7 231.5,61.7 233.9,60.5 236.4,59.4 238.8,58.2 241.2,57.0 243.7,55.8 246.1,54.5 248.6,53.3 251.0,52.0 253.4,50.7 255.9,49.5 258.3,48.2 260.8,47.0 263.2,45.8 265.6,44.6 268.1,43.5 270.5,42.3 272.9,41.3 275.4,40.2 277.8,39.3 280.2,38.3 282.7,37.4 285.1,36.6 287.6,35.8 290.0,35.0 292.4,34.3 294.9,33.7 297.3,33.1 299.8,32.5 302.2,31.9 304.6,31.4 307.1,31.0 309.5,30.6 311.9,30.2 314.4,29.8 316.8,29.5 319.2,29.2 321.7,28.9 324.1,28.6 326.6,28.4 329.0,28.2 331.4,28.0 333.9,27.8 336.3,27.7 338.8,27.5 341.2,27.4 343.6,27.2 346.1,27.1 348.5,27.0 350.9,26.9 353.4,26.9 355.8,26.8 358.2,26.7 360.7,26.6 363.1,26.6 365.6,26.5 368.0,26.5 370.4,26.4 372.9,26.4 375.3,26.4 377.8,26.3 380.2,26.3 382.6,26.3 385.1,26.2 387.5,26.2 389.9,26.2 392.4,26.2 394.8,26.2 397.2,26.1 399.7,26.1 402.1,26.1 404.6,26.1 407.0,26.1 409.4,26.1 411.9,26.1 414.3,26.1 416.8,26.1 419.2,26.1 421.6,26.1 424.1,26.1 426.5,26.0 428.9,26.0 431.4,26.0 433.8,26.0 436.2,26.0 438.7,26.0 441.1,26.0 443.6,26.0 446.0,26.0" fill="none" stroke="#1c3039" stroke-width="2.4"/>
  <text x="46" y="56" font-size="13" font-weight="600" fill="#1c3039" text-anchor="end">f(x)</text>
  <rect x="466" y="25" width="164" height="50" rx="3" fill="url(#grad-blur-edge)" stroke="#c5d0c9"/>
  <text x="548" y="88" font-size="10.5" fill="#5f7068" text-anchor="middle">原宽斜坡过渡条带（边缘模糊发虚）</text>

  <!-- Row 2: Second derivative Δ²f(x) -->
  <rect x="56" y="106" width="390" height="74" fill="#ffffff" stroke="#d5ded8"/>
  <line x1="56" y1="143.0" x2="446" y2="143.0" stroke="#cbd6ce" stroke-dasharray="3 3"/>
  <polyline points="56.0,142.9 58.4,142.9 60.9,142.9 63.3,142.9 65.8,142.9 68.2,142.8 70.6,142.8 73.1,142.8 75.5,142.8 77.9,142.8 80.4,142.7 82.8,142.7 85.2,142.7 87.7,142.7 90.1,142.6 92.6,142.6 95.0,142.5 97.4,142.5 99.9,142.4 102.3,142.4 104.8,142.3 107.2,142.2 109.6,142.2 112.1,142.1 114.5,142.0 116.9,141.9 119.4,141.8 121.8,141.7 124.2,141.5 126.7,141.4 129.1,141.2 131.6,141.0 134.0,140.9 136.4,140.6 138.9,140.4 141.3,140.2 143.8,139.9 146.2,139.6 148.6,139.3 151.1,138.9 153.5,138.5 155.9,138.1 158.4,137.6 160.8,137.2 163.2,136.6 165.7,136.1 168.1,135.4 170.6,134.8 173.0,134.1 175.4,133.4 177.9,132.6 180.3,131.8 182.8,130.9 185.2,130.0 187.6,129.1 190.1,128.1 192.5,127.1 194.9,126.2 197.4,125.2 199.8,124.3 202.2,123.3 204.7,122.5 207.1,121.7 209.6,121.1 212.0,120.5 214.4,120.1 216.9,119.9 219.3,119.9 221.8,120.2 224.2,120.7 226.6,121.4 229.1,122.5 231.5,123.8 233.9,125.4 236.4,127.3 238.8,129.5 241.2,131.9 243.7,134.5 246.1,137.2 248.6,140.1 251.0,143.0 253.4,145.9 255.9,148.8 258.3,151.5 260.8,154.1 263.2,156.5 265.6,158.7 268.1,160.6 270.5,162.2 272.9,163.5 275.4,164.6 277.8,165.3 280.2,165.8 282.7,166.1 285.1,166.1 287.6,165.9 290.0,165.5 292.4,164.9 294.9,164.3 297.3,163.5 299.8,162.7 302.2,161.7 304.6,160.8 307.1,159.8 309.5,158.9 311.9,157.9 314.4,156.9 316.8,156.0 319.2,155.1 321.7,154.2 324.1,153.4 326.6,152.6 329.0,151.9 331.4,151.2 333.9,150.6 336.3,149.9 338.8,149.4 341.2,148.8 343.6,148.4 346.1,147.9 348.5,147.5 350.9,147.1 353.4,146.7 355.8,146.4 358.2,146.1 360.7,145.8 363.1,145.6 365.6,145.4 368.0,145.1 370.4,145.0 372.9,144.8 375.3,144.6 377.8,144.5 380.2,144.3 382.6,144.2 385.1,144.1 387.5,144.0 389.9,143.9 392.4,143.8 394.8,143.8 397.2,143.7 399.7,143.6 402.1,143.6 404.6,143.5 407.0,143.5 409.4,143.4 411.9,143.4 414.3,143.3 416.8,143.3 419.2,143.3 421.6,143.3 424.1,143.2 426.5,143.2 428.9,143.2 431.4,143.2 433.8,143.2 436.2,143.1 438.7,143.1 441.1,143.1 443.6,143.1 446.0,143.1" fill="none" stroke="#176d67" stroke-width="2.4"/>
  <text x="46" y="147" font-size="13" font-weight="600" fill="#176d67" text-anchor="end">Δ²f</text>
  <text x="196" y="121" font-size="10.5" fill="#176d67" text-anchor="end">暗侧正峰 (+)</text>
  <text x="306" y="172" font-size="10.5" fill="#176d67">亮侧负谷 (−)</text>
  <text x="548" y="141" font-size="11" fill="#4c5c60" text-anchor="middle">暗侧 Δ²f &gt; 0，亮侧 Δ²f &lt; 0</text>
  <text x="548" y="158" font-size="10.5" fill="#6c777b" text-anchor="middle">边缘中心恰对应零交叉点</text>

  <!-- Row 3: Sharpened f(x) - k Δ²f(x) with original f(x) dashed reference & distinct undershoot/overshoot -->
  <rect x="56" y="198" width="390" height="90" fill="#ffffff" stroke="#d5ded8"/>
  <line x1="56" y1="263.0" x2="446" y2="263.0" stroke="#e4ebe6" stroke-dasharray="3 3"/>
  <line x1="56" y1="223.0" x2="446" y2="223.0" stroke="#e4ebe6" stroke-dasharray="3 3"/>
  <!-- Faint gray dashed overlay of original blurry f(x) for immediate visual comparison -->
  <polyline points="56.0,263.0 58.4,263.0 60.9,263.0 63.3,263.0 65.8,263.0 68.2,263.0 70.6,263.0 73.1,263.0 75.5,263.0 77.9,263.0 80.4,263.0 82.8,263.0 85.2,262.9 87.7,262.9 90.1,262.9 92.6,262.9 95.0,262.9 97.4,262.9 99.9,262.9 102.3,262.9 104.8,262.9 107.2,262.9 109.6,262.9 112.1,262.8 114.5,262.8 116.9,262.8 119.4,262.8 121.8,262.8 124.2,262.8 126.7,262.7 129.1,262.7 131.6,262.7 134.0,262.6 136.4,262.6 138.9,262.6 141.3,262.5 143.8,262.5 146.2,262.4 148.6,262.3 151.1,262.3 153.5,262.2 155.9,262.1 158.4,262.0 160.8,261.9 163.2,261.8 165.7,261.7 168.1,261.6 170.6,261.5 173.0,261.3 175.4,261.1 177.9,261.0 180.3,260.8 182.8,260.6 185.2,260.3 187.6,260.1 190.1,259.8 192.5,259.5 194.9,259.2 197.4,258.8 199.8,258.4 202.2,258.0 204.7,257.6 207.1,257.1 209.6,256.6 212.0,256.1 214.4,255.5 216.9,254.9 219.3,254.2 221.8,253.5 224.2,252.8 226.6,252.0 229.1,251.3 231.5,250.4 233.9,249.6 236.4,248.7 238.8,247.8 241.2,246.9 243.7,245.9 246.1,244.9 248.6,244.0 251.0,243.0 253.4,242.0 255.9,241.1 258.3,240.1 260.8,239.1 263.2,238.2 265.6,237.3 268.1,236.4 270.5,235.6 272.9,234.7 275.4,234.0 277.8,233.2 280.2,232.5 282.7,231.8 285.1,231.1 287.6,230.5 290.0,229.9 292.4,229.4 294.9,228.9 297.3,228.4 299.8,228.0 302.2,227.6 304.6,227.2 307.1,226.8 309.5,226.5 311.9,226.2 314.4,225.9 316.8,225.7 319.2,225.4 321.7,225.2 324.1,225.0 326.6,224.9 329.0,224.7 331.4,224.5 333.9,224.4 336.3,224.3 338.8,224.2 341.2,224.1 343.6,224.0 346.1,223.9 348.5,223.8 350.9,223.7 353.4,223.7 355.8,223.6 358.2,223.5 360.7,223.5 363.1,223.4 365.6,223.4 368.0,223.4 370.4,223.3 372.9,223.3 375.3,223.3 377.8,223.2 380.2,223.2 382.6,223.2 385.1,223.2 387.5,223.2 389.9,223.2 392.4,223.1 394.8,223.1 397.2,223.1 399.7,223.1 402.1,223.1 404.6,223.1 407.0,223.1 409.4,223.1 411.9,223.1 414.3,223.1 416.8,223.1 419.2,223.0 421.6,223.0 424.1,223.0 426.5,223.0 428.9,223.0 431.4,223.0 433.8,223.0 436.2,223.0 438.7,223.0 441.1,223.0 443.6,223.0 446.0,223.0" fill="none" stroke="#9fb0a7" stroke-width="1.6" stroke-dasharray="4 3"/>
  <!-- Sharpened profile f(x) - k Δ²f(x) -->
  <polyline points="56.0,263.1 58.4,263.1 60.9,263.1 63.3,263.1 65.8,263.1 68.2,263.1 70.6,263.1 73.1,263.1 75.5,263.2 77.9,263.2 80.4,263.2 82.8,263.2 85.2,263.2 87.7,263.3 90.1,263.3 92.6,263.3 95.0,263.3 97.4,263.4 99.9,263.4 102.3,263.5 104.8,263.5 107.2,263.6 109.6,263.6 112.1,263.7 114.5,263.7 116.9,263.8 119.4,263.9 121.8,264.0 124.2,264.1 126.7,264.2 129.1,264.3 131.6,264.4 134.0,264.6 136.4,264.7 138.9,264.9 141.3,265.1 143.8,265.3 146.2,265.5 148.6,265.7 151.1,266.0 153.5,266.2 155.9,266.5 158.4,266.9 160.8,267.2 163.2,267.6 165.7,268.0 168.1,268.4 170.6,268.8 173.0,269.3 175.4,269.8 177.9,270.3 180.3,270.9 182.8,271.4 185.2,272.0 187.6,272.6 190.1,273.2 192.5,273.8 194.9,274.3 197.4,274.8 199.8,275.3 202.2,275.7 204.7,276.0 207.1,276.2 209.6,276.3 212.0,276.3 214.4,276.1 216.9,275.6 219.3,275.0 221.8,274.1 224.2,272.9 226.6,271.5 229.1,269.7 231.5,267.7 233.9,265.4 236.4,262.8 238.8,260.0 241.2,256.9 243.7,253.6 246.1,250.1 248.6,246.6 251.0,243.0 253.4,239.4 255.9,235.9 258.3,232.4 260.8,229.1 263.2,226.0 265.6,223.2 268.1,220.6 270.5,218.3 272.9,216.3 275.4,214.5 277.8,213.1 280.2,211.9 282.7,211.0 285.1,210.4 287.6,209.9 290.0,209.7 292.4,209.7 294.9,209.8 297.3,210.0 299.8,210.3 302.2,210.7 304.6,211.2 307.1,211.7 309.5,212.2 311.9,212.8 314.4,213.4 316.8,214.0 319.2,214.6 321.7,215.1 324.1,215.7 326.6,216.2 329.0,216.7 331.4,217.2 333.9,217.6 336.3,218.0 338.8,218.4 341.2,218.8 343.6,219.1 346.1,219.5 348.5,219.8 350.9,220.0 353.4,220.3 355.8,220.5 358.2,220.7 360.7,220.9 363.1,221.1 365.6,221.3 368.0,221.4 370.4,221.6 372.9,221.7 375.3,221.8 377.8,221.9 380.2,222.0 382.6,222.1 385.1,222.2 387.5,222.3 389.9,222.3 392.4,222.4 394.8,222.4 397.2,222.5 399.7,222.5 402.1,222.6 404.6,222.6 407.0,222.7 409.4,222.7 411.9,222.7 414.3,222.7 416.8,222.8 419.2,222.8 421.6,222.8 424.1,222.8 426.5,222.8 428.9,222.9 431.4,222.9 433.8,222.9 436.2,222.9 438.7,222.9 441.1,222.9 443.6,222.9 446.0,222.9" fill="none" stroke="#bb653e" stroke-width="2.6"/>
  <circle cx="209.6" cy="276.3" r="3" fill="#bb653e"/>
  <circle cx="292.4" cy="209.7" r="3" fill="#bb653e"/>
  <text x="50" y="246" font-size="12.5" font-weight="700" fill="#bb653e" text-anchor="end">f−kΔ²f</text>
  <text x="197" y="282" font-size="10" font-weight="600" fill="#bb653e" text-anchor="end">暗侧下冲凹谷（更黑）</text>
  <text x="305" y="211" font-size="10" font-weight="600" fill="#bb653e">亮侧上冲尖峰（更白）</text>
  <text x="438" y="255" font-size="9.2" fill="#81938a" text-anchor="end">虚线：原平滑剖面 f(x)</text>
  <rect x="466" y="215" width="164" height="50" rx="3" fill="url(#grad-sharp-edge)" stroke="#c5d0c9"/>
  <text x="548" y="280" font-size="10.5" fill="#bb653e" font-weight="600" text-anchor="middle">锐化后条带（马赫带反差鲜明）</text>
 </g>
</svg>
<figcaption>一维斜坡边缘的二阶微分锐化机理（第三行灰色虚线为原模糊剖面对照）：减去 k·Δ²f 后，暗侧正峰被减去而向下凹出更黑的下冲谷，亮侧负谷被减去（负负得正）而向上拱出更白的上冲峰，交界过渡斜率显著变陡，右侧对应的灰度条带随之呈现出清晰锐利的边缘反差</figcaption>
</figure>
 ${formula('b-43f346539b374aef','L_4=\\begin{bmatrix}0&1&0\\\\1&-4&1\\\\0&1&0\\end{bmatrix},\\quad L_8=\\begin{bmatrix}1&1&1\\\\1&-8&1\\\\1&1&1\\end{bmatrix},\\qquad g(x,y)=f(x,y)-\\alpha\\,(L*f)(x,y)','当核中心系数为负（−4 或 −8）时，锐化公式取减号（α ≥ 0 控制锐化强度）；若教科书或软件采用中心为 +4/+8 的相反核，公式相应改为加号即可。')}
 <h2 data-block-id="b-67ac59d2f0694bc6">2. 区分“看响应图”与“算锐化图”</h2>
 <p data-block-id="b-03542bd610114f27">在把拉普拉斯滤波结果单独画到屏幕上观察时，有一个极易混淆的关键细节：拉普拉斯本身的响应既有正数也有负数，平坦月海全为 $0$。单独把响应图渲染给人眼看时，由于显示器无法显示负亮度，我们常把 $0$ 平移到中灰色 <code>128</code>（<strong>零中心显示</strong>：负值偏黑、正值偏白），或者取<strong>绝对值显示</strong>、<strong>截断负值显示</strong>；但<strong>在代入 $g = f - \alpha(L*f)$ 合成锐化图像时，必须原封不动地使用带正负号的真实浮点响应</strong>——倘若先把负响应砍成 $0$ 或取了绝对值再去减，亮侧边缘非但不会变亮，反而全被减暗了！</p>
 <p data-block-id="b-moon-lab-intro">在下方经典的月球北极环形山图像上，先切换“仅改变响应图显示”观察中间拉普拉斯响应图在三种可视化方式下的外观差异，再调节锐化强度 $\alpha$ 验证右侧合成锐化图始终基于真实带符号响应计算：</p></div>
 ${lab('sharpening-lab','月球环形山拉普拉斯锐化实验','切换 4 邻域与 8 邻域核（8 邻域对斜向边缘响应更强），拖动 α 观察锐化强度变化；尝试切换“仅改变响应图显示”下拉框，验证它只改变中间面板的观察方式而不影响右侧真实锐化结果。')}
 <div class="reading"><h2 data-block-id="b-cbfa60589ce24b29">3. 合并成一步卷积的合成锐化核</h2>
 <p data-block-id="b-83e0c201ca014a2c">最后看一个很实用的合成技巧：既然原图本身等于和中心为 $1$ 的单位脉冲核 $\delta$ 做卷积，而卷积又满足线性分配律，那么“先算拉普拉斯、再从原图里减掉”这两步能不能直接合成<strong>一次空间卷积</strong>？当然可以！</p>
 ${formula('b-1b6c957b2cd344b9','g=f-\\alpha(L_4*f)=(\\delta-\\alpha L_4)*f,\\qquad \\text{当 }\\alpha=1\\text{ 时合成核为 }\\begin{bmatrix}0&-1&0\\\\-1&5&-1\\\\0&-1&0\\end{bmatrix}')}
 <p data-block-id="b-sharp-sum-one">看一眼合成核的系数之和：$5 - 1 - 1 - 1 - 1 = 1$！这与 3-2.3 节讲的“核系数之和等于 $1$ 保持平坦区平均亮度不变”完美呼应——平坦区域经过该核后毫发无损，而在明暗交界处则自动完成了“中心放大、四周抑制”的边缘锐化。</p>
 ${disclosure('查看月球北极原图与 8 邻域拉普拉斯锐化对照',`<div class="image-pair"><figure data-block-id="b-d6083b6a56ab410a" class="figure-stage"><img data-asset="moon" alt="月面原图"><figcaption>月球北极原图</figcaption></figure><figure data-block-id="b-9c5a3d0867c54857" class="figure-stage"><img data-asset="moonResult" alt="8邻域拉普拉斯锐化结果"><figcaption>8 邻域拉普拉斯锐化结果</figcaption></figure></div>`)}
 ${quiz('sharp','在计算拉普拉斯锐化图像 g = f − L₄ * f 时，如果误将拉普拉斯响应取了绝对值 g = f − |L₄ * f|，会发生什么？',['结果完全相同，而且不用担心负数','算法被破坏：原本应该提亮的亮侧边缘也被减暗，边缘出现双暗线失真'],1,'锐化依靠暗侧正响应被减去（更暗）、亮侧负响应被减去（负负得正而更亮）来拉开反差；一旦取绝对值，亮侧也变成减正数，明暗对比机制就失效了。')}</div>`);
