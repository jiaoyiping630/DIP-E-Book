/* 第 3-1 章：灰度变换 */
'use strict';

cp('3','0','intro','灰度变换与空间滤波导读','空间域增强双支柱 · 第3-1章单点灰度变换 · 第3-2章邻域空间滤波',reading(H`
<p data-block-id="b-c813e36509ac4f62">逆光拍暗的照片想提亮看清羽毛纹理，蒙了一层灰雾的风景想拉开明暗层次，撒满噪点的画面想平滑降噪，边缘发虚的图像想强化轮廓——这些直接在图像像素网格 $(x,y)$ 上对灰度值做运算的处理统称为<strong>空间域处理（Spatial Domain Processing）</strong>，可统一记为算子形式 $g(x,y)=T\big[f(x,y)\big]$。按照算子 $T$ 在计算每个输出像素时<strong>“只看自己”还是“兼看周围邻居”</strong>，本章自然分为上下两个分支：</p>

<figure data-block-id="b-ch3-unified-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 218" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第3章灰度变换与空间滤波整体脉络图">
  <defs>
    <marker id="ch3u-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch3u-arr-o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#a8592e"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Top Branch: 3-1 Intensity Transformation -->
    <rect x="16" y="14" width="214" height="70" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.7"/>
    <text x="123" y="37" font-size="13" font-weight="700" fill="#176d67">第 3-1 章 · 灰度变换</text>
    <text x="123" y="56" font-size="11" fill="#2b5249">单像素点运算 s = T(r)</text>
    <text x="123" y="73" font-size="10.2" fill="#4f6e66">输出仅取决于当前像素自身灰度</text>

    <path d="M230,49 L254,49" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch3u-arr-t)"/>

    <rect x="260" y="14" width="474" height="70" rx="7" fill="#ffffff" stroke="#bdd0c8" stroke-width="1.4"/>
    <text x="497" y="36" font-size="11.8" font-weight="700" fill="#1c3039">从“手工指定映射曲线”走向“直方图自动生成曲线”与多图算术</text>
    <text x="497" y="55" font-size="10.8" fill="#35584f">3-1.1 基本映射（反色 / Gamma / 分段线性 / 对数） → 3-1.2 直方图统计</text>
    <text x="497" y="73" font-size="10.8" fill="#35584f">→ 3-1.3 直方图均衡化 &amp; 3-1.4 规定化* → 3-1.5 多图加减乘除与混合</text>

    <!-- Bottom Branch: 3-2 Spatial Filtering -->
    <rect x="16" y="114" width="214" height="88" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.7"/>
    <text x="123" y="139" font-size="13" font-weight="700" fill="#9c4c27">第 3-2 章 · 空间滤波</text>
    <text x="123" y="159" font-size="11" fill="#5e4537">局部邻域滑窗运算 (m×n 窗口)</text>
    <text x="123" y="177" font-size="10.2" fill="#785846">结合周围邻居分辨孤立噪点与边缘</text>
    <text x="123" y="193" font-size="10" fill="#8b6b59">3-2.1 相关/卷积/填充 · 3-2.2 可分离核</text>

    <path d="M230,142 L254,132" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch3u-arr-t)"/>
    <path d="M230,174 L254,184" fill="none" stroke="#a8592e" stroke-width="1.8" marker-end="url(#ch3u-arr-o)"/>

    <rect x="260" y="106" width="474" height="44" rx="6" fill="#edf6f3" stroke="#176d67" stroke-width="1.4"/>
    <text x="497" y="125" font-size="11.5" font-weight="700" fill="#176d67">平滑与去噪分支（3-2.3 线性盒式/高斯/双边* ｜ 3-2.4 统计排序中值/极值）</text>
    <text x="497" y="142" font-size="10.4" fill="#35584f">邻域加权平均压制连续随机起伏，邻域排位中值/极值剔除刺眼椒盐噪点</text>

    <rect x="260" y="160" width="474" height="44" rx="6" fill="#fdf5ee" stroke="#bb653e" stroke-width="1.4"/>
    <text x="497" y="179" font-size="11.5" font-weight="700" fill="#9c4c27">微分与锐化分支（3-2.5 一二阶差分特性与二维拉普拉斯锐化）</text>
    <text x="497" y="196" font-size="10.4" fill="#5e4537">带负系数核提取灰度突变，将二阶边缘跳变叠加回原图增强细节清晰度</text>
  </g>
</svg>
<figcaption>第 3 章整体架构：从只看单点灰度的“灰度变换（第 3-1 章）”，拓展到考察局部窗口结构的“空间滤波（第 3-2 章）”</figcaption>
</figure>

<h2 data-block-id="b-42dc38839a564c52">两大部分的递进逻辑</h2>
<p data-block-id="b-57ce3459bfb74c7b"><strong>第一部分（第 3-1 章 灰度变换：只看像素自身的点运算）</strong>围绕单点映射 $s=T(r)$ 展开：<a href="#mapping">3-1.1 节</a>先建立映射曲线“高低看亮暗、斜率看对比度”的读图法则，依次认识恒等、反色、幂律（Gamma）、分段线性与对数变换；<a href="#histogram">3-1.2 节</a>统计全图各灰度级的像素分布直方图，进而由 <a href="#equalization">3-1.3 节（直方图均衡化）</a>与 <a href="#matching">3-1.4 节（直方图规定化 *）</a>借助累积分布函数（CDF）自动生成对比度拉伸或风格匹配曲线；<a href="#arithmetic">3-1.5 节</a>再将单图逐点映射推广到多幅图像的逐像素加减乘除与渐变混合。</p>
<div class="image-pair">${cf('b-99fa20356df643dd','dance','低对比度舞者输入原图')}${cf('b-ch3-intro-dance-eq','danceResult','经直方图均衡化（3-1.3 节）自动拉开暗部与中间调层次后的结果')}</div>
<p data-block-id="b-ch3-2-intro-lead"><strong>第二部分（第 3-2 章 空间滤波：考察周围邻居的滑窗运算）</strong>解决单点映射的天然盲区——同样是灰度 <code>255</code> 的两个亮像素，一个孤立嵌在黑背景里（盐噪点），另一个紧挨着一排亮像素组成物体边界，只看自身灰度根本无从区分！把视野扩大到像素周围的局部小窗口后，<a href="#convolution">3-2.1 节</a>与 <a href="#separable">3-2.2 节</a>先夯实空间相关与卷积（核旋转 $180^\circ$）、越界边界填充以及可分离核外积加速的基础规则；随后兵分两路：<a href="#smoothing">3-2.3 节</a>与 <a href="#order-smoothing">3-2.4 节</a>系统讲解线性平滑（盒式、高斯及双边保边滤波*）与非线性统计排序滤波（中值、最小值、最大值去脉冲噪点），<a href="#sharpening">3-2.5 节</a>则从一维序列的一阶、二阶差分特性导出二维拉普拉斯图像锐化。</p>

<h2 data-block-id="b-7a820add02934374">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-61e001015e464103">学会从映射曲线 $s=T(r)$ 相对恒等对角线的高低与切线斜率判读明暗变化和局部对比度拉伸效应。</li>
  <li data-block-id="b-06cb836153a749ca">理解直方图与累积分布函数（CDF），能够独立手算离散图像的直方图均衡化映射表与输出直方图，掌握直方图规定化的双重 CDF 反查思路及防 <code>uint8</code> 截断溢出的图像算术规范。</li>
  <li data-block-id="b-c85eebf0ae6e4371">掌握空间相关与卷积的滑窗乘加规则，理解卷积核旋转 $180^\circ$ 的原因、边界填充方式以及秩 1 可分离核的分解加速原理。</li>
  <li data-block-id="b-e05d6adc086d4ecc">熟悉盒式、高斯、中值与极值滤波的适用场景及线性/非线性界限，理解平滑核系数总和归一化为 $1$ 的物理意义。</li>
  <li data-block-id="b-ch3-2-goal-3">能手算并绘制一维边缘剖面的一阶与二阶差分波形，掌握四/八邻域拉普拉斯核的符号约定及拉普拉斯图像锐化公式。</li>
</ul>

<h2 data-block-id="b-ch3-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch3-qp-list">
  <li><strong>映射曲线读图口诀与典型变换</strong>：以恒等线 $s = r$ 为参照——曲线位于上方（$s \gt r$）变亮，位于下方（$s \lt r$）变暗；切线斜率大于 $1$ 局部对比度增强，小于 $1$ 对比度减弱。牢记反色 $s = (L-1) - r$、幂律 $s = c r^\gamma$（$\gamma \lt 1$ 提亮并拉宽暗区反差，$\gamma \gt 1$ 压暗并拉宽亮区反差）与对数变换 $s = c\log(1+r)$（常用于压缩傅里叶频谱动态范围）；<strong>灰度变换函数未必单调递增</strong>（如反色严格递减、灰度级切片非单调）。<a class="qp-ref" href="#mapping">3-1.1 节</a></li>
  <li><strong>直方图位置无关性与子区域合成</strong>：直方图只统计各灰度级频数/概率，<strong>与像素空间位置无关</strong>（不同图像可拥有完全相同的直方图）；互不重叠子区域的频数直方图直接相加，归一化直方图按像素数加权平均。<a class="qp-ref" href="#histogram">3-1.2 节</a></li>
  <li><strong>直方图均衡化手算与离散特性</strong>：映射公式为 $s_k=\operatorname{round}((L-1)\cdot\mathrm{CDF}(k))$，单调非减；由于同一输入灰度只映射到一个输出灰度，<strong>离散直方图均衡化只会保持或减少实际出现的灰度级种类数，绝不会增加</strong>。<a class="qp-ref" href="#equalization">3-1.3 节</a></li>
  <li><strong>直方图规定化与图像算术混合</strong>：规定化先求原图与目标分布各自的均衡化映射，再按“最接近的 CDF 值”建立输入到目标灰度的查找表；图像相减凸显变化、多帧平均抵消随机噪声（标准差按 $1/\sqrt{K}$ 衰减）、正片叠底 $AB/255$ 隐去白底并使整体变暗，算术运算前须先转浮点型以防 <code>uint8</code> 溢出截断。<a class="qp-ref" href="#matching">3-1.4 节</a><a class="qp-ref" href="#arithmetic">3-1.5 节</a></li>
  <li><strong>相关、卷积与边界暗边</strong>：空间卷积等价于先将核旋转 $180^\circ$ 再做相关，仅当核中心对称（如标准高斯核）时两者结果一致；平滑核保持平坦区平均亮度不变的充要条件是<strong>核系数总和为 1</strong>；零填充（Zero-padding）在大核平滑时会在图像四边产生明显暗边。<a class="qp-ref" href="#convolution">3-2.1 节</a></li>
  <li><strong>可分离核的判定与分解</strong>：非零二维核可分离 $\iff$ 矩阵秩为 $1$（各行互成比例），<strong>应能够判断给定二维核是否可分离，并将其分解为列向量与行向量的外积 $w = v\,h^T$</strong>（盒式核与轴对齐二维高斯核均属可分离线性核）。<a class="qp-ref" href="#separable">3-2.2 节</a></li>
  <li><strong>线性平滑 vs. 统计排序平滑</strong>：盒式（核尺寸越大模糊越强）、高斯（增大 $\sigma$ 模糊增强，核宽达 $\lceil 6\sigma\rceil$ 后继续扩窗效果几乎不变）均属线性滤波；中值（除椒盐噪声）、最大值（除椒噪声）、最小值（除盐噪声）属<strong>非线性统计排序滤波</strong>。<a class="qp-ref" href="#smoothing">3-2.3 节</a><a class="qp-ref" href="#order-smoothing">3-2.4 节</a></li>
  <li><strong>一二阶差分与拉普拉斯锐化</strong>：对上升斜坡边缘，一阶差分呈宽正单峰、二阶差分仅在起止拐点出现正负双峰并在边缘中心过零；采用中心为负的四/八邻域拉普拉斯核（系数和为 $0$）时，锐化公式为 $g=f-\alpha(L*f)$，计算时须保留带正负号的原始浮点响应。<a class="qp-ref" href="#sharpening">3-2.5 节</a></li>
</ul>
${callout('b-a806abaed93b49ac','数值约定','除特别声明归一化到 [0, 1] 的公式（如幂律变换）外，本章默认以 8 位灰度图像（取值范围 0–255）为例展开讨论。灰度运算、查找表与带负系数的空间卷积建议先在浮点精度下完成，最终显示时再映射或截断回 8 位整数范围。')}
`));

cp('3-1','1','mapping','灰度映射与基本变换','恒等与反色 · 幂律（Gamma）校正 · 分段线性与对数变换',H`
 <div class="reading"><p data-block-id="b-2830fc9dde014174">观察下面这张曝光不足、暗得几乎看不清羽毛细节的小鸟照片。想让画面亮起来，最直觉的办法就是对每个像素原来的灰度 $r$ 做一次数学变换，算出新灰度 $s=T(r)$。不妨先考虑三个简单的候选算式：<code>255 - r</code>、<code>2 * r</code> 和 <code>r / 2</code>。你认为哪一个算式可以解决问题呢？回忆一下灰度的概念，灰度值越低画面越暗，灰度值越高画面越亮，因此 <code>s = 2 * r</code> 就可以让画面亮两倍，它就是我们要的选项！要系统掌握这类逐像素运算，我们先从最简单的变换形式出发，再结合映射曲线逐一认识各类常用变换。</p>
 ${cf('b-ch3-bird-three-ops','ch3-bird-three-ops','曝光不足的小鸟原图及三种简单变换算式（s = 255 − r、s = 2r、s = r / 2）的效果对比')}
 <p data-block-id="b-03cd700095d44c38">无论灰度变换函数 $s=T(r)$ 写成什么解析式，都可以画成一张横轴为输入灰度 $r$、纵轴为输出灰度 $s$ 的二维曲线图：</p>${formula('b-58953d50a14649ce','s=T(r),\\qquad g(x,y)=T\\big[f(x,y)\\big]','对整幅图像逐像素套用同一映射函数 T(r)，相同输入灰度始终映射为相同输出灰度。')}
 <p data-block-id="b-81e2364591904a10"><strong>恒等变换</strong>和<strong>反色变换</strong>是最简单的变换形式。恒等变换 $s=r$ 保持输入输出完全相同，常作为观察其他曲线的参照对角线；反色变换（图像反转） $s=(L-1)-r$（对于 8 位图像即 $s=255-r$）斜率为 $-1$，将纯黑翻成纯白、纯白翻成纯黑——在刚刚小鸟照片的例子中，$s=255-r$ 看起来会让较小的暗部灰度变大，能够让图像整体变亮，但它破坏了原先的亮暗相对关系，把画面颠倒成了底片。不过在医学乳腺 X 光片或天文底片观察中，这种反转却很有用：当大面积暗背景里藏着微弱的细小亮结构时，反色成“白底黑纹”往往更符合人眼的阅读习惯。</p>
 <div data-block-id="b-ch3-curve-identity-neg" data-block-kind="object" class="curve-row">
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="恒等变换与反色变换函数曲线">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#176d67" stroke-width="2.2" stroke-dasharray="5 4"/>
    <line x1="34" y1="18" x2="162" y2="146" stroke="#bb653e" stroke-width="2.5"/>
    <text x="115" y="52" font-size="10" fill="#176d67">恒等 s = r</text>
    <text x="86" y="128" font-size="10" fill="#bb653e">反色 s = L−1−r</text>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">L−1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">L−1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>恒等变换（虚线）与反色变换（橙线）</figcaption>
  </figure>
 </div>
 </div>
 
 <div class="reading"><h2 data-block-id="b-b5e1cb2e96724c32">1. 幂律变换（Gamma 变换）</h2>
 <p data-block-id="b-gamma-application">前面用 $s = 2r$ 直接提亮小鸟图像虽然直观，但如果图里原本就有偏亮的区域（例如 $r \gt 127$），乘以常数 $a \gt 1$ 会算出超过 255 的结果而被截断成一片死白。有没有一条平滑曲线，既能大幅提亮暗部，又能温柔地收住亮部、不让高光溢出至 255 之外？<strong>幂律变换（Power-Law / Gamma 变换）</strong>正是为此而生，它不仅广泛用于暗图与过曝图的层次增强，也是显示器、摄像机和印刷设备进行伽马亮度校准的标准工具。<strong>将输入灰度先归一化到 $r\in[0,1]$</strong>，幂律变换写为：</p>
 ${formula('b-26b1bb1ce85845b7','s=c\\,r^\\gamma','通常取 c = 1，r ∈ [0, 1]，γ > 0；计算完成后再乘以 255 转回 8 位灰度范围。')}
 <div data-block-id="b-ch3-curve-gamma" data-block-kind="object" class="curve-row">
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="幂律（Gamma）变换曲线族">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#9aa8a1" stroke-width="1.6" stroke-dasharray="4 4"/>
    <path d="M34 146 L40.4 72.1 L46.8 57.5 L59.6 42.9 L78.8 31.1 L104.4 23.8 L136.4 19.9 L162 18" fill="none" stroke="#176d67" stroke-width="2.1" opacity="0.65"/>
    <path d="M34 146 L40.4 117.4 L50 94.8 L66 74.0 L85.2 57.5 L110.8 40.3 L136.4 27.6 L162 18" fill="none" stroke="#176d67" stroke-width="2.5"/>
    <path d="M34 146 L59.6 140.9 L85.2 125.5 L110.8 100.0 L136.4 64.1 L149.2 42.3 L162 18" fill="none" stroke="#bb653e" stroke-width="2.5"/>
    <path d="M34 146 L85.2 142.7 L110.8 129.4 L130 105.5 L146 72.0 L155.6 45.4 L162 18" fill="none" stroke="#bb653e" stroke-width="2.0" opacity="0.65"/>
    <text x="56" y="38" font-size="9.5" fill="#176d67">γ &lt; 1</text>
    <text x="95" y="79" font-size="9.5" fill="#7c8b84">γ = 1</text>
    <text x="122" y="128" font-size="9.5" fill="#bb653e">γ &gt; 1</text>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">归一化输入 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>幂律变换曲线族（γ &lt; 1 上拱提亮，γ &gt; 1 下凹压暗）</figcaption>
  </figure>
 </div>
 <p data-block-id="b-curve-reading-rule">判读幂律曲线（以及后续任意灰度映射曲线），有一个非常实用的<strong>读图口诀——“高低看亮暗，斜率看对比度”</strong>：以连接 $(0,0)$ 到 $(1,1)$ 的对角虚线（恒等线 $s=r$）为基准，当某一段变换曲线位于<strong>对角线上方</strong>（$s \gt r$）时，说明该区间的像素输出变大了，画面对应区域<strong>变亮</strong>；位于<strong>对角线下方</strong>（$s \lt r$）时，对应区域<strong>变暗</strong>。与此同时，当曲线在某段区间的<strong>斜率大于 $1$</strong> 时，原本挤在很窄范围内的灰度级被拉宽到更大的输出跨度，层次细节更分明，<strong>对比度增强</strong>；反之，若<strong>斜率小于 $1$</strong>，灰度差别被压缩，<strong>对比度减弱</strong>。</p>
 <p data-block-id="b-cd88d7f5ff414eb4">用这条“对角线与斜率法则”一眼就能看透 $\gamma$ 的脾气：当 $\gamma \lt 1$（例如 $\gamma=0.5$，即开平方根）时，整条曲线向上拱起在对角线上方（例如暗部 $r=0.25$ 变成 $s=0.5$，而端点 $0$ 仍对 $0$、$1$ 仍对 $1$，绝不越界！）。更重要的是，它的形状<strong>对暗区与亮区有着截然不同的拉伸效应</strong>——曲线在暗部区间非常陡峭（斜率远大于 $1$），把原本挤在黑暗里的细节大幅拉开；到了高灰度亮区则变得平缓（斜率小于 $1$），适度压缩亮部跨度以避免过曝。反之，当 $\gamma \gt 1$（如 $\gamma=2$）时，曲线向下凹陷在对角线下方，整体压暗画面，同时在亮部保持大于 $1$ 的陡斜率，非常适合挽救曝光过度、一片发白的航拍或风景照片。</p>
 </div>
 ${lab('gamma-lab','幂律（Gamma）变换交互实验','切换偏暗影像（脊柱 MRI、小鸟）或偏亮薄雾山景，左右拖动以 γ = 1 为对称中心的等距滑块（左侧为 1/5 ~ 7/8，右侧为对应倒数 8/7 ~ 5），同屏观察原图、幂律变换曲线与增强结果。')}
 <div class="reading">
 ${disclosure('查看脊柱 MRI 的多组幂律（Gamma）增强对照图',assetFigure('b-815941d6ab6a4975','gammaReference','左上为偏暗的脊柱 MRI 原图，其余三幅依次为 γ = 0.6、0.4、0.3 的增强结果'))}
 ${quiz('gamma',H`<p>下图给出了归一化幂律变换 $s = r^{\gamma}$（取 $c = 1,\;\gamma = 0.5$）的映射曲线，虚线为恒等变换对角线 $s = r$。观察曲线在低灰度<strong>暗区</strong>（如 $r \in [0, 0.25]$ 着色区间）的位置与切线斜率，该变换对图像暗区的效应是什么？</p>
  <figure class="curve-card">
   <svg viewBox="0 0 210 192" role="img" aria-label="γ = 0.5 幂律变换曲线及暗区效应示意图">
    <rect x="38" y="16" width="144" height="144" fill="#ffffff" stroke="#d5ded8"/>
    <rect x="38" y="16" width="36" height="144" fill="#176d67" opacity="0.08"/>
    <line x1="38" y1="160" x2="182" y2="16" stroke="#9aa8a1" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="74" y1="160" x2="74" y2="88" stroke="#176d67" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.7"/>
    <line x1="38" y1="88" x2="74" y2="88" stroke="#176d67" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.7"/>
    <polyline points="38.0,160.0 39.4,145.6 43.8,131.2 51.0,116.8 61.0,102.4 74.0,88.0 89.8,73.6 108.6,59.2 130.2,44.8 154.6,30.4 182.0,16.0" fill="none" stroke="#176d67" stroke-width="2.6"/>
    <circle cx="74" cy="88" r="3" fill="#176d67"/>
    <text x="92" y="54" font-size="10" font-weight="600" fill="#176d67">s = r^0.5 (γ = 0.5)</text>
    <text x="128" y="88" font-size="9.5" fill="#7c8b84">s = r</text>
    <text x="56" y="152" font-size="8.8" fill="#176d67" text-anchor="middle">暗区</text>
    <text x="38" y="173" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="74" y="173" font-size="9" fill="#176d67" text-anchor="middle">0.25</text>
    <text x="182" y="173" font-size="9.5" fill="#6c777b" text-anchor="middle">1</text>
    <text x="32" y="163" font-size="9.5" fill="#6c777b" text-anchor="end">0</text>
    <text x="32" y="91" font-size="9" fill="#176d67" text-anchor="end">0.5</text>
    <text x="32" y="21" font-size="9.5" fill="#6c777b" text-anchor="end">1</text>
    <text x="110" y="187" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="11" y="88" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 11 88)">输出灰度 s</text>
   </svg>
   <figcaption>幂律变换 s = r^0.5 映射曲线（点击可放大）</figcaption>
  </figure>`,['变亮，且暗区对比度增强','变亮，但暗区对比度减弱','变暗，且暗区对比度增强','变暗，且暗区对比度减弱'],0,H`判读灰度映射曲线需分别看<strong>对角线上下位置</strong>与<strong>切线斜率大小</strong>：① <strong>在对角线 $s=r$ 以上</strong>，说明映射后的新灰度高于原灰度（$s > r$），画面<strong>变亮</strong>；反之在对角线以下则变暗。② <strong>斜率大于 $1$</strong>，说明原先较小的输入灰度范围（如暗区 $[0, 0.25]$，跨度 $0.25$）被映射成了更大的输出灰度范围（$[0, 0.50]$，跨度 $0.50$），局部<strong>对比度被增强</strong>；反之斜率小于 $1$（如该曲线的高灰度亮区）则对比度被压缩减弱。`)}
 <h2 data-block-id="b-bc17943dfa314f76">2. 其他常用变换函数</h2>
 <p data-block-id="b-other-transforms-intro">除了线性与幂律映射，实际工程中还常根据任务需要定制不同形状的变换曲线，常见的代表性形式可以归纳为以下几类：</p>
 <div data-block-id="b-ch3-other-curves-1" data-block-kind="object" class="curve-row">
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="分段线性拉伸映射曲线">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#9aa8a1" stroke-width="1.5" stroke-dasharray="4 4"/>
    <polyline points="34,146 74,126 122,38 162,18" fill="none" stroke="#176d67" stroke-width="2.5"/>
    <circle cx="74" cy="126" r="3" fill="#176d67"/><circle cx="122" cy="38" r="3" fill="#176d67"/>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">L−1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">L−1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>分段线性拉伸：陡斜率拉开目标段</figcaption>
  </figure>
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="S型对比度曲线">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#9aa8a1" stroke-width="1.5" stroke-dasharray="4 4"/>
    <path d="M34 143 C86 141, 110 23, 162 21" fill="none" stroke="#bb653e" stroke-width="2.5"/>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">L−1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">L−1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>S 型曲线：压暗阴影、增强中调</figcaption>
  </figure>
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="阈值化二值映射曲线">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#9aa8a1" stroke-width="1.5" stroke-dasharray="4 4"/>
    <polyline points="34,146 98,146 98,18 162,18" fill="none" stroke="#3f625d" stroke-width="2.5"/>
    <text x="98" y="159" font-size="9.5" fill="#3f625d" text-anchor="middle">T</text>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">L−1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">L−1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>阈值化：在 T 处阶跃为二值</figcaption>
  </figure>
 </div>
 ${formula('b-other-piecewise-formula','s=T_{\\mathrm{piecewise}}(r)\\quad\\text{（由控制点 }(r_1,s_1),(r_2,s_2)\\text{ 分段线性连接）}','适合已知目标灰度集中范围时，针对性地放大中间段斜率（对比度拉伸）。')}
 ${formula('b-other-sigmoid-formula','s=\\frac{1}{1+e^{-a(r-0.5)}}','S 型（Sigmoid）曲线，r, s ∈ [0, 1]，参数 a 控制中间过渡带的陡峭程度。')}
 ${formula('b-other-threshold-formula','s=\\begin{cases}0,&r < T\\\\L-1,&r \\ge T\\end{cases}','阈值化可视作分段线性拉伸在 r₁ = r₂ = T 时的极端形式，直接生成二值掩膜。')}
 <p data-block-id="b-7d53047e19fb4e5f">此外还有两类专项工具：一是<strong>灰度级切片（Intensity-Level Slicing）</strong>，专门将某一段特定灰度区间 $[A,B]$（如造影血管所在的亮度范围）提亮突出，其余背景要么压暗为低值、要么保持原样；二是<strong>对数变换（Log Transformation）</strong>：</p>
 ${formula('b-a43d2f20109c4350','s=c\\log(1+r)','在输入 r 极小时斜率极高，随 r 增大迅速平缓；加 1 保证 r = 0 时映射回 0。')}
 <div data-block-id="b-ch3-other-curves-2" data-block-kind="object" class="curve-row">
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="灰度级切片映射曲线">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#9aa8a1" stroke-width="1.5" stroke-dasharray="4 4"/>
    <polyline points="34,132 76,132 76,32 116,32 116,132 162,132" fill="none" stroke="#176d67" stroke-width="2.5"/>
    <text x="76" y="159" font-size="9.5" fill="#176d67" text-anchor="middle">A</text>
    <text x="116" y="159" font-size="9.5" fill="#176d67" text-anchor="middle">B</text>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">L−1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">L−1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>灰度级切片：高亮区间 [A, B]</figcaption>
  </figure>
  <figure class="curve-card">
   <svg viewBox="0 0 180 180" role="img" aria-label="对数变换映射曲线">
    <rect x="34" y="18" width="128" height="128" fill="#ffffff" stroke="#d5ded8"/>
    <line x1="34" y1="146" x2="162" y2="18" stroke="#9aa8a1" stroke-width="1.5" stroke-dasharray="4 4"/>
    <path d="M34 146 L38 112 L46 84 L60 61 L82 43 L116 28 L162 18" fill="none" stroke="#bb653e" stroke-width="2.5"/>
    <text x="30" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">0</text>
    <text x="160" y="159" font-size="9.5" fill="#6c777b" text-anchor="middle">L−1</text>
    <text x="27" y="23" font-size="9.5" fill="#6c777b" text-anchor="end">L−1</text>
    <text x="98" y="172" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度 r</text>
    <text x="12" y="84" font-size="10" fill="#4c5c60" text-anchor="middle" transform="rotate(-90 12 84)">输出 s</text>
   </svg>
   <figcaption>对数变换：强力提拉低幅值细节</figcaption>
  </figure>
 </div>
 <p data-block-id="b-81874d7f447340cd">对数变换最经典的用武之地就是第四章的<strong>傅里叶频谱可视化</strong>：一幅图像的频谱幅值 $|F(u,v)|$ 往往跨越 $0$ 到 $10^6$ 甚至更大的数量级。如下所示，如果将未对数化的 $|F|$ 直接线性映射到 <code>0–255</code>（中图），除了正中心最亮的直流点，其余细节几乎全黑看不见；只要套上 $\log(1+|F|)$ 强力压缩高幅值、提拉微弱幅值（右图），丰富的频谱纹理立刻纤毫毕现：</p>
 <div class="image-triple">
  <figure data-block-id="b-53d7d3b7a58145ff" class="figure-stage"><img data-asset="building" alt="建筑原图"><figcaption>建筑原图</figcaption></figure>
  <figure data-block-id="b-c5ef25570859413e" class="figure-stage"><img data-asset="building-fft-linear" alt="未对数化的频谱幅值 |F|"><figcaption>未对数化的 |F|（仅中心直流亮点可见）</figcaption></figure>
  <figure data-block-id="b-ch3-fft-log-fig" class="figure-stage"><img data-asset="building-fft-log" alt="对数变换后的频谱 log(1+|F|)"><figcaption>对数化的 log(1 + |F|)（纹理结构清晰显现）</figcaption></figure>
 </div>
 <p data-block-id="b-mapping-sandbox-lead">认识完上述全部基础与专项灰度变换函数后，现在可以在下方综合实验台中按从简到繁的顺序依次切换不同曲线，在同一幅测试图上对比它们的映射效果与截断行为：</p></div>
${lab('mapping-lab','灰度映射曲线与实时效果','默认选中开篇讨论的“线性增益”（拖动斜率 a 体验提亮与越界截断），随后可按从简到繁的顺序依次对比恒等、反色、阈值化、分段线性拉伸、灰度级切片、幂律与对数变换；点击原图任意位置可在下方映射曲线上核对输入 r 到输出 s 的查表位置。')}
 <div class="reading">${callout('b-a40c2e3fe45b4bad','为什么拉开一段对比度，另一段就会被压缩？','8 位图像的输出总跨度固定只有 0–255。只要映射曲线保持单调不越界，某一段区间斜率大于 1（多占了输出级数），其余区间的平均斜率就必然小于 1（少占输出级数，甚至多个输入级合并到同一输出级）。因此设计灰度映射的本质，是把宝贵的动态范围优先分配给人眼最关心的灰度区间。')}</div>`);

cp('3-1','2','histogram','灰度直方图','灰度频数与归一化分布 · 空间位置无关性 · 根据直方图推导变换函数',H`
 <div class="reading"><p data-block-id="b-f7061fcb5372477b">上一节设计分段线性或 Gamma 曲线时，我们得先知道“这张图的像素主要挤在哪个灰度区间”。怎样一眼看清整幅图的明暗家底？最直接的统计工具就是<strong>灰度直方图（Histogram）</strong>——把 $0$ 到 $L-1$ 的每一个灰度级 $r_k$ 当作一个桶，清点全图共有多少个像素落入第 $k$ 个桶，记为频数 $n_k$。若再除以图像总像素数 $MN$，就得到了<strong>归一化直方图</strong>（即各灰度级出现的经验概率分布 $p(r_k)$）：</p>
 ${formula('b-41ef93528d0a4c79','h(r_k)=n_k,\\qquad p(r_k)=\\frac{n_k}{MN},\\qquad \\sum_{k=0}^{L-1}p(r_k)=1','nₖ 为灰度级 rₖ 出现的像素个数，M×N 为图像总像素数，所有灰度级的归一化概率之和恒为 1。')}
 <p data-block-id="b-2a545dbd7f9b4c2e">为什么要做归一化？举一个很直观的例子：把同一张照片缩小一半（从 $940\times 1334$ 变成 $470\times 667$），像素总数变成了原来的四分之一，频数直方图 $h(r_k)$ 的柱子高度会整体矮四分之三，但两张图的明暗观感其实一模一样。改用归一化概率 $p(r_k)$ 后，纵轴反映的是各灰度的占比，不同尺寸的图像就能放在同一标准下直接比较了：</p>
 <ul>
 <li data-block-id="b-hist-type-1"><strong>偏暗图像</strong>：直方图的柱子成群挤在横轴左侧低灰度端；</li>
 <li data-block-id="b-hist-type-2"><strong>偏亮图像</strong>：柱子集中在横轴右侧高灰度端；</li>
 <li data-block-id="b-hist-type-3"><strong>低对比度图像</strong>：柱子狭窄地聚拢在某几个相邻灰度级上，画面发灰发闷；</li>
 <li data-block-id="b-hist-type-4"><strong>高对比度图像</strong>：柱子广泛而均衡地铺满从黑到白的整个灰度范围，明暗层次丰富。</li>
 </ul>
 ${cf('b-ch3-hist-four-types','ch3-hist-four-types','同一幅图像在偏暗、偏亮、低对比度与高对比度四种状态下的画面及对应灰度直方图对比')}
 <p data-block-id="b-ch3-hist-upload-lead">对照上面四组图像与直方图，可以直观看出画面明暗与柱子重心及宽度的对应关系。你也可以直接在下方实验中切换内置照片，或者<strong>上传自己电脑里的任意一张图片</strong>，让浏览器在本地实时完成灰度化并绘制出它的灰度直方图：</p></div>
${lab('hist-upload-lab','选择或上传图片，观察通道分解、灰度化与直方图','切换内置彩色/灰度示例或点击“上传本地图片…”（纯本地计算）：若为彩色图，第一行并排展示彩色原图、Photoshop 式 RGB 混叠彩色直方图、灰度化图像及灰度直方图，第二、三行分别对齐展示 R、G、B 三个通道的灰度图与直方图；若为灰度图，直接展示灰度图与直方图。')}
 <div class="reading"><h2 data-block-id="b-ee586b0b93ba41e0">直方图的三大性质：分块重排实验</h2>
 <p data-block-id="rev-20261108-hist-observe">既然直方图能如此清晰地概括图像的明暗与对比度，那么反过来问：<strong>给你一张直方图，你能猜出原图画的是什么空间结构吗？</strong>在下面的舞者图实验中点击“分块交换行列”，把画面均匀拆成若干行带与列带并进行少量的行列位置交换，对比左右两幅图像与下方各自对应的灰度频数直方图。</p></div>
${lab('histogram-lab','舞者图的行列分块重排与直方图不变性','点击“分块交换行列”打乱舞者图像的局部空间排布，对照下方左右两张打乱前后的灰度频数直方图。')}
<div class="reading"><p data-block-id="b-444fad2134bb4a7a">可以看到，右侧舞者的空间轮廓已经被切分错位，但下方打乱前后的两张灰度频数直方图依然一模一样！由此可以把直方图的核心性质总结为三句话：</p>
 <p data-block-id="b-51c47e161d4e41f8"><strong>性质 1（完全不包含空间位置信息）</strong>：直方图只管“每个灰度值有几个像素”，不管这些像素排在哪里；平移、旋转乃至随机打乱像素位置，直方图都保持不变。<br><strong>性质 2（一对多关系）</strong>：一幅确定的图像有唯一确定的直方图，但内容截然不同的多幅图像完全可以拥有一模一样的直方图。<br><strong>性质 3（区域可加性）</strong>：若把图像拆成互不重叠的若干子块，全图的频数直方图就等于各子块频数直方图直接相加；若是归一化直方图，则按各子块的像素个数加权平均：</p>
 ${formula('b-2ecef886b7ce4e50','p_{A\\cup B}(r_k)=\\frac{N_A\\,p_A(r_k)+N_B\\,p_B(r_k)}{N_A+N_B}','A、B 为互不重叠的两个区域，N_A、N_B 分别为各自的像素个数。')}
 <p data-block-id="b-6d906c7bf6cf432d">在归一化直方图的基础上，如果我们从灰度 $0$ 开始一路向右把概率累加起来，记录“灰度不超过 $r_k$ 的像素一共占了全图百分之多少”，就得到了<strong>累积分布函数（CDF）</strong> $F_k = \sum_{j=0}^k p(r_j)$。比如一个 8 像素小块在灰度 $0,1,2,3$ 上的频数为 $1,2,4,1$，概率依次为 $1/8, 2/8, 4/8, 1/8$，那么截至灰度 $2$ 的累积比例就是 $(1+2+4)/8 = 7/8$。下一节我们将利用这一累加量，自动推导对比度增强映射曲线。</p>
 ${quiz('hist','将一幅图像的所有像素位置随机打乱重排后，下列哪个量一定保持不变？',['物体的轮廓边缘','每个灰度级的像素频数（即直方图）','相邻像素之间的灰度差'],1,'打乱位置没有增减任何像素，也没有修改任何像素的数值，因此各灰度级的计数完全不变，而依赖相邻位置关系的边缘与差分则彻底改变。')}
 <h2 data-block-id="b-ch3-hist-derive-heading">根据直方图推导变换函数</h2>
 <p data-block-id="b-ch3-hist-derive-intro">读懂灰度直方图后，我们就能反过来<strong>看着直方图去推导增强用的灰度变换函数</strong>。以莫奈名画《日出·印象》的低对比度灰度版为例（下图左上）：绘制其灰度直方图（下图左下）可以一眼发现，整幅图的像素几乎全部密集挤压在中性灰 $r = 128$ 附近，左右两侧大片动态范围完全空置，因此画面显得灰蒙蒙一片。</p>
 ${cf('b-ch3-monet-stretch','ch3-monet-stretch','莫奈《日出·印象》以 128 为中心将灰度距离向外拉伸 2 倍前后的图像及灰度直方图对比')}
 <p data-block-id="b-ch3-hist-derive-math">既然像素挤在中心 $128$ 附近，最直观的改造思路就是<strong>以 $\text{center}=128$ 为不动中心，把每个灰度值到中心的距离向外推开 $\text{ratio}=2$ 倍</strong>：原来比 $128$ 亮 $d$ 级的像素，变换后比 $128$ 亮 $2d$ 级；原来比 $128$ 暗 $d$ 级的像素，变换后比 $128$ 暗 $2d$ 级。设原灰度为 $r$、新灰度为 $s$，按照这一关系可直接写出 $s - \text{center} = \text{ratio}\cdot(r - \text{center})$；移项整理并对超出 $[0, 255]$ 的越界值做限幅截断，就得到了目标灰度变换函数：</p>
 ${formula('b-ch3-hist-derive-formula','s = \\operatorname{clip}\\!\\Big(\\text{center} + \\text{ratio}\\cdot(r - \\text{center}),\\; 0,\\; 255\\Big) \\xrightarrow{\\text{center}=128,\\;\\text{ratio}=2} \\operatorname{clip}(2r - 128,\\; 0,\\; 255)','务必先将 uint8 转为双精度浮点再计算 r − center，否则小于 128 的像素做无符号减法会直接下溢归零！')}
 <p data-block-id="b-ch3-hist-derive-code-lead">对照上方变换前后的图像与直方图可以看到：直方图以 $128$ 为轴向两侧成倍铺展，小船剪影、海面波纹与港湾轮廓立刻清晰了许多。下面给出封装变换函数 <code>his_trans</code> 的核心代码，点击“完整脚本”可展开包含原图读取、向量化批量映射以及前后直方图对比绘制的完整可运行脚本：</p>
 ${codeExample('b-ch3-hist-stretch-code', {
   title: '以指定灰度 center 为中心按 ratio 倍率拉伸直方图（his_trans）',
   matlab: {
     filename: 'hist_center_stretch.m',
     env: '基础 MATLAB 即可运行（准备低对比度灰度图 example_image.jpg）。',
     key: H`function s = his_trans(r, center, ratio)
    r = double(r);                         % 先转双精度，防止 uint8 减法下溢或乘法上溢
    s = center + ratio * (r - center);     % 以 center 为中心向外拉伸 ratio 倍
    s(s < 0) = 0;                          % 低于 0 截断为纯黑
    s(s > 255) = 255;                      % 高于 255 截断为纯白
    s = uint8(s);                          % 转回 8 位无符号整数用于显示与保存
end`,
     full: H`clear; clc; close all;
image = imread('example_image.jpg');
if size(image, 3) == 3
    image = rgb2gray(image);
end

center = 128;
ratio  = 2;

% 写法一：由于 his_trans 内部全部是逐元素算子，可直接向量化作用于整张二维图像！
new_image = his_trans(image, center, ratio);

% （对比）若按双重循环逐像素调用，结果完全相同但运行更慢：
% [H, W] = size(image);
% new_image = zeros(H, W, 'uint8');
% for row = 1:H
%     for col = 1:W
%         new_image(row, col) = his_trans(image(row, col), center, ratio);
%     end
% end

figure('Name', '根据直方图推导中心拉伸变换');
subplot(2, 2, 1); imshow(image);     title('原图（低对比度）');
subplot(2, 2, 2); imshow(new_image); title(sprintf('拉伸后 (center=%d, ratio=%.1f)', center, ratio));
subplot(2, 2, 3); histogram(image, -0.5:1:255.5);     xlim([0, 255]); title('原图灰度直方图');
subplot(2, 2, 4); histogram(new_image, -0.5:1:255.5); xlim([0, 255]); title('变换后灰度直方图');

function s = his_trans(r, center, ratio)
    r = double(r);
    s = center + ratio * (r - center);
    s(s < 0) = 0;
    s(s > 255) = 255;
    s = uint8(s);
end`,
     note: '提示：MATLAB 中加减乘除与逻辑索引 s(s < 0) = 0 天生支持二维矩阵向量化运算，因此无需双重 for 循环，直接调用 his_trans(image, 128, 2) 即可一次性处理整幅图像。'
   },
   python: {
     filename: 'hist_center_stretch.py',
     env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
     key: H`def his_trans(r: np.ndarray, center: float = 128.0, ratio: float = 2.0) -> np.ndarray:
    r_f = r.astype(np.float64)                    # 先转浮点防 uint8 下溢/上溢
    s = center + ratio * (r_f - center)           # 以 center 为中心向外推开 ratio 倍
    return np.clip(s, 0, 255).astype(np.uint8)    # 限幅截断至 [0, 255] 并转回 uint8`,
     full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

def his_trans(r: np.ndarray, center: float = 128.0, ratio: float = 2.0) -> np.ndarray:
    r_f = r.astype(np.float64)
    s = center + ratio * (r_f - center)
    return np.clip(s, 0, 255).astype(np.uint8)

img = np.array(Image.open('example_image.jpg').convert('L'), dtype=np.uint8)
center, ratio = 128.0, 2.0
new_img = his_trans(img, center=center, ratio=ratio)

fig, axes = plt.subplots(2, 2, figsize=(10.5, 6.5))
axes[0, 0].imshow(img, cmap='gray', vmin=0, vmax=255);     axes[0, 0].set_title('原图（低对比度）'); axes[0, 0].axis('off')
axes[0, 1].imshow(new_img, cmap='gray', vmin=0, vmax=255); axes[0, 1].set_title(f'拉伸后 (center={center:.0f}, ratio={ratio})'); axes[0, 1].axis('off')
axes[1, 0].hist(img.ravel(), bins=256, range=(0, 256), color='#6c7a74');     axes[1, 0].set_xlim(0, 255); axes[1, 0].set_title('原图灰度直方图')
axes[1, 1].hist(new_img.ravel(), bins=256, range=(0, 256), color='#176d67'); axes[1, 1].set_xlim(0, 255); axes[1, 1].set_title('变换后灰度直方图')
plt.tight_layout()
plt.show()`,
     note: '提示：NumPy 数组运算天然支持向量化，his_trans 直接对整幅二维数组执行矩阵减法、数乘与 np.clip 截断，效率比 Python 嵌套循环快上百倍。'
   }
 })}
 </div>`);

cp('3-1','3','equalization','直方图均衡化','均衡化思想原理（保序与均匀切分） · 累积分布映射推导 · 八级手算与真实图像增强',H`
 <div class="reading"><p data-block-id="b-3d01218bf5b54a51">在 3-1.2 节末尾，我们观察《日出·印象》的灰度直方图，顺藤摸瓜推导出了“以 $128$ 为中心向外推开 $2$ 倍”的增强公式。不过细想一下，这种“先看直方图、再人工设定中心与倍率”的办法仍然高度依赖人工观察——换一张偏暗、过曝或双峰分布的新照片，又得重新推算参数。能不能设计一种<strong>完全不需要人工调参的自适应算法</strong>：不管输入图像的直方图长什么样，程序只要读取它的分布，就能自动造出一条变换曲线 $s=T(r)$，把拥挤的灰度均匀铺开到整个 <code>0–255</code> 范围？这就是图像处理中最著名的增强算法——<strong>直方图均衡化（Histogram Equalization）</strong>。</p>
 <h2 data-block-id="b-ch3-eq-idea-heading">1. 直方图均衡化的思想原理</h2>
 <p data-block-id="b-ch3-eq-two-reqs">要让算法自己决定每个像素该变成什么新灰度，我们只需先立下两条朴素而明确的目标要求：</p>
 <ol data-block-id="b-ch3-eq-req-list">
   <li><strong>保持亮暗的相对关系</strong>：变换后不能像反色那样把黑翻成白，原来较暗的像素变换后绝不能比原来较亮的像素更亮（即变换函数<strong>单调非减</strong>）；</li>
   <li><strong>变换后的直方图尽可能呈均匀分布</strong>：让 $0\sim 255$ 共 $256$ 个输出灰度级雨露均沾，每个灰度级大约各分到全图 $\frac{1}{256}$ 的像素。</li>
 </ol>
 <p data-block-id="b-ch3-eq-lineup-analogy">不要小看第一条“保持亮暗相对关系”——它其实隐含了极其强大的约束信息！想象全班同学按学号从小到大排成一列，现在允许大家前后走动调整间距，但规定<strong>任意两位同学（包括每一对相邻同学）的前后顺序都不能改变</strong>——你会立刻发现：无论队伍整体被拉长还是压缩，每个人在整支队伍中的<strong>整体排名次序是完全锁定不变的</strong>。</p>
 <p data-block-id="b-ch3-eq-slice-lead">把第二条“均匀分布”的要求叠加上去，每个像素的新灰度几乎立刻水落石出：既然 256 个新灰度级各占全图像素的 $\frac{1}{256}$，而像素从暗到亮的排列次序又锁死了，那就意味着<strong>原图中最暗的那 $\frac{1}{256}$ 像素，必然对应新图像中最暗的 $\frac{1}{256}$，只能被赋值为新灰度 $0$</strong>；紧接着次暗的那 $\frac{1}{256}$ 像素，必然赋值为新灰度 $1$；以此类推，直到最亮的那 $\frac{1}{256}$ 像素被赋值为 $255$！在下方交互实验中，每点击一次“+1 步”（或拖动滑块加快进度），系统就会按暗到亮保序找出下一份 $\frac{1}{256}$ 像素（同一灰度级若有多余，则按先左后右顺序切分）并依次填入结果图像——亲眼看看一幅高对比度图像和平坦直方图是如何一步步“拼”出来的：</p></div>
${lab('eq-rank-lab','直方图均衡化思想动态演示：按保序原则逐份切分 1/256 像素','点击“+1 步（下一份 1/256）”“+8 步”“自动演示”或直接拖动滑块 k，观察左图高亮的每一份 1/256 像素如何按顺序赋以新灰度 0 → 255 填入右图，并同步填满右侧平坦的均匀直方图。')}
 <div class="reading"><h2 data-block-id="b-19b7237caa61452a">2. 从“排位百分比”到累积分布函数（CDF）公式</h2>
 <p data-block-id="b-fcfef8bdbf6547c3">上面的动态演示已经把直方图均衡化的几何本质讲透了，但在真正的逐点灰度变换 $s = T(r)$ 中，我们并不需要把全图几十万个像素逐个排序硬拆——一方面，同属一个输入灰度级 $r_k$ 的像素理应遵循同一映射规则（不应按左右位置被拆成两个不同灰度）；另一方面，只要借用<strong>排位百分比</strong>的思想，一步查表就能直接算出每个灰度级 $r_k$ 的目标落点！</p>
 <p data-block-id="b-8be04dc2a12e4d0c">回想刚才的排队列子：原图中某个灰度级 $r_k$ 到底排在全体像素从暗到亮队伍的<strong>百分之多少位置</strong>？答案正是上一节介绍的<strong>累积分布函数（CDF）</strong> $F_k = \sum_{j=0}^k p(r_j)$！如果全图共有 $25\%$ 的像素灰度不超过 $r_k$（即 $F_k = 0.25$），那么在希望各个灰度均匀分布的 $[0, L-1]$ 输出标尺上，它自然应当落在总跨度的 $25\%$ 处，即 $0.25 \times (L-1)$；同理，若 $F_k = 0.80$，就落在 $0.80 \times (L-1)$ 处。对这个目标位置四舍五入取整为离散灰度级，便直接推导出了直方图均衡化的核心映射公式：</p>
 ${formula('b-bf74cc59a3534418','F_k=\\sum_{j=0}^{k}p(r_j)=\\sum_{j=0}^{k}\\frac{n_j}{MN},\\qquad s_k=\\operatorname{round}\\big[(L-1)F_k\\big]','k = 0, 1, …, L−1。像素密集的区间 F_k 陡峭攀升、分配到更宽输出跨度；稀疏区间 F_k 平缓、被自动压缩。')}
 <p data-block-id="b-ch3-eq-matlab-intro">将上述公式翻译为代码非常直观：先统计 $0\sim L-1$ 各级灰度的像素频数并除以总像素数得到经验概率 <code>pdf</code>，再用累加函数求出累积分布 <code>cdf</code>，严格按 $\operatorname{round}[\mathrm{cdf}\cdot(L-1)]$ 算出新灰度映射表，最后将原图各级旧灰度映射为对应的新灰度：</p>
 ${codeExample('b-09b29bb959f64d5c', {
  title: '直方图均衡化核心函数 histo_eq（支持任意灰度级数 L）',
  matlab: {
    filename: 'histo_eq_demo.m',
    env: '基础 MATLAB 即可直接运行（请准备 L=8 的 example-image.bmp 或任意 256 级灰度图片）。',
    key: H`function new_image = histo_eq(image, L)
    [N, ~] = histcounts(image(:), 0:L);               % 统计 0 ~ L-1 各灰度级频数
    pdf = N / (size(image, 1) * size(image, 2));      % 归一化概率分布 p(r_k)
    cdf = cumsum(pdf);                                % 累积分布函数 F_k
    mapping = uint8(round(cdf * (L - 1)));            % 严格按 (L-1)*cdf 四舍五入建立映射表
    new_image = uint8(zeros(size(image)));
    for idx = 1:L                                     % 用布尔索引逐级完成灰度映射
        new_image(image == idx - 1) = mapping(idx);
    end
end`,
    full: H`clear; clc; close all;
% 1. 读取实验课 L = 8（灰度取值 0~7）的低对比度图像并执行均衡化
L = 8;
img_l8 = imread('example-image.bmp');
eq_l8  = histo_eq(img_l8, L);

figure('Name', 'L=8 图像直方图均衡化');
subplot(2, 2, 1); imshow(img_l8 * 32); title('原图 (L=8, 乘32显示)');
subplot(2, 2, 2); imshow(eq_l8 * 32);  title('均衡化后 (L=8, 乘32显示)');
subplot(2, 2, 3); histogram(img_l8, -0.5:1:(L-0.5)); xlim([-0.5, L-0.5]); title('原图灰度直方图');
subplot(2, 2, 4); histogram(eq_l8,  -0.5:1:(L-0.5)); xlim([-0.5, L-0.5]); title('均衡化后灰度直方图');

% 2. 对常规 8-bit（L = 256，取值 0~255）灰度图像直接调用同一函数
img_256 = imread('input_256.png');
if size(img_256, 3) == 3, img_256 = rgb2gray(img_256); end
eq_256  = histo_eq(img_256, 256);

figure('Name', '256级灰度图像直方图均衡化');
subplot(2, 2, 1); imshow(img_256); title('256级原图');
subplot(2, 2, 2); imshow(eq_256);  title('256级均衡化结果');
subplot(2, 2, 3); histogram(img_256, -0.5:1:255.5); xlim([0, 255]); title('原图直方图');
subplot(2, 2, 4); histogram(eq_256,  -0.5:1:255.5); xlim([0, 255]); title('均衡化后直方图');

function new_image = histo_eq(image, L)
    [N, ~] = histcounts(image(:), 0:L);
    pdf = N / numel(image);
    cdf = cumsum(pdf);
    mapping = uint8(round(cdf * (L - 1)));
    new_image = uint8(zeros(size(image)));
    for idx = 1:L
        new_image(image == idx - 1) = mapping(idx);
    end
end`,
    note: '提示：MATLAB 内置的 histeq 采用了略微调整目标分布的变体实现；课程手算与实验核对均以本段严格的 round(cdf * (L - 1)) 为准。'
  },
  python: {
    filename: 'histo_eq_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`def histo_eq(image: np.ndarray, L: int = 256) -> np.ndarray:
    counts, _ = np.histogram(image, bins=np.arange(L + 1)) # 统计 0 ~ L-1 各级频数
    pdf = counts / image.size                              # 归一化概率 p(r_k)
    cdf = np.cumsum(pdf)                                   # 累积分布 F_k
    mapping = np.floor(cdf * (L - 1) + 0.5).astype(np.uint8) # 标准四舍五入映射表
    return mapping[image]                                  # NumPy 整数数组直接查表映射`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

def histo_eq(image: np.ndarray, L: int = 256) -> np.ndarray:
    counts, _ = np.histogram(image, bins=np.arange(L + 1))
    pdf = counts / image.size
    cdf = np.cumsum(pdf)
    # 注：np.round 对 0.5 采用银行家舍入，写成 floor(x + 0.5) 与手算及 MATLAB round 完全一致
    mapping = np.floor(cdf * (L - 1) + 0.5).astype(np.uint8)
    return mapping[image]

# 读取 8-bit 灰度图像（若测试 L=8 的 example-image.bmp，将 L 设为 8 即可）
L = 256
img = np.array(Image.open('input_256.png').convert('L'), dtype=np.uint8)
eq_img = histo_eq(img, L=L)

fig, axes = plt.subplots(2, 2, figsize=(10, 7.5))
scale = 32 if L == 8 else 1
axes[0, 0].imshow(img * scale, cmap='gray', vmin=0, vmax=255);    axes[0, 0].set_title(f'输入原图 (L={L})'); axes[0, 0].axis('off')
axes[0, 1].imshow(eq_img * scale, cmap='gray', vmin=0, vmax=255); axes[0, 1].set_title(f'均衡化结果 (L={L})'); axes[0, 1].axis('off')
axes[1, 0].hist(img.ravel(), bins=np.arange(L + 1) - 0.5, color='#267b70');    axes[1, 0].set_title('原图灰度直方图'); axes[1, 0].set_xlim(-0.5, L - 0.5)
axes[1, 1].hist(eq_img.ravel(), bins=np.arange(L + 1) - 0.5, color='#bb653e'); axes[1, 1].set_title('均衡化后灰度直方图'); axes[1, 1].set_xlim(-0.5, L - 0.5)
plt.tight_layout()
plt.show()`,
    note: '提示：Python 的 np.round(2.5) 采用向偶数取整（等于 2），使用 np.floor(cdf * (L - 1) + 0.5) 可保证与课堂手算及 MATLAB 的 round 结果逐级严格一致。'
  }
})}
 <h2 data-block-id="b-ch3-eq-l8-heading">3. $L=8$ 真实图像的分步计算与效果体验</h2>
 <p data-block-id="b-aba11d4545134adc">光看公式不如结合真实图像算一遍踏实。下面采用一幅<strong>8 灰度级（$L=8$，取值 $0\sim 7$）、$720\times 900 = 648\,000$ 像素</strong>的真实图像实例：原图绝大部分像素拥挤在 $0\sim 3$ 的暗部灰度级。在下方实验中点击“下一步”，依次走完“统计真实频数 $n_k \rightarrow$ 求累积概率 $F_k \rightarrow$ 乘 $7$ 四舍五入得映射表 $s_k \rightarrow$ 合并同级频数并生成新图像”四个步骤：</p></div>
 ${lab('equalization-table','L=8 真实图像的直方图均衡化四步推演','从第 1 步开始，点击“下一步”依次展开四步计算表、均衡化前后直方图与最终映射图像对比（也可点击“直接看完整结果”一步到位）。')}
 <div class="reading">
 ${disclosure('扩展阅读：为什么离散均衡化后的直方图并不是一根水平直线？',H`<p data-block-id="b-7332d266b3d0421b">观察上方第 4 步生成的输出直方图，初学者常会问：<em>“既然叫均衡化，为什么输出的 8 根柱子不是一样高，甚至灰度 0 和 2 还空出来了？”</em></p><p data-block-id="b-discrete-eq-reason">原因在于<strong>离散查表不能拆分同灰度像素</strong>：在连续概率论中，设连续输入灰度 $r\in[0, L-1]$ 的概率密度为 $p_r(r)\gt 0$，令变换为累积分布积分 $s=T(r)=(L-1)\int_0^r p_r(w)\,dw$，由 $\frac{ds}{dr}=(L-1)p_r(r)$ 代入随机变量变换公式可得输出密度 $p_s(s)=p_r(r)\left|\frac{dr}{ds}\right|=\frac{1}{L-1}$，确实严格变成均匀分布。但在离散数字图像中，同一个输入灰度级（例如原灰度 $r_1=1$ 的全部 $157\,824$ 个像素）只凭灰度值无法拆成两半，必须<strong>整桶搬家</strong>到同一个输出级 $s_1=3$（而 $r_0=0$ 直接映射到 $s_0=1$，使输出灰度 $0$ 和 $2$ 留空）；四舍五入还会把多个稀疏输入级合并到同一输出桶（如原灰度 $5,6,7$ 合并到新灰度 $7$，频数相加为 $74\,276$）。因此离散均衡化后的直方图是在全动态范围上近似展宽，而不必每根柱子绝对等高。</p>`,'b-57f24936ef4b404a')}
 ${quiz('equal','在上方 L=8 真实图像的均衡化计算中，输入灰度 5（52708 个像素）、6（17499 个像素）和 7（4069 个像素）经过 round(7×CDF) 后都映射到输出灰度 7（其余输入级均小于 7），那么输出直方图中灰度 7 的像素频数是多少？',['52708','4069','74276'],2,'合并到同一输出灰度的像素全部保留，频数直接相加：52708 + 17499 + 4069 = 74276，全图总像素数依然守恒为 648000。')}
 <h2 data-block-id="b-311a6000d2824492">4. 在 256 级真实图像上检验均衡化效果</h2>
 <p data-block-id="rev-20261108-eq-observe">现在把同一套查表算法应用到常规 8-bit（$L=256$，$L-1=255$）真实照片上。在下方实验中切换舞蹈图、薄雾山景图与低对比度种子图，同时观察图像细节、前后直方图以及输出 CDF 逼近对角直线的程度：</p></div>
${lab('equalization-image','256 级真实图像的直方图均衡化','切换不同测试图像，对比均衡化前后暗部衣褶、远山层次的显现效果，以及输入/输出直方图与 CDF 曲线的变化。')}
 <div class="reading">
 <h2 data-block-id="b-ch3-clahe-heading">5. 从全局失效到限制对比度自适应直方图均衡（CLAHE）*</h2>
 <p data-block-id="b-2dbedb5febd6464c">全局直方图均衡化完全听命于<strong>全图各灰度的像素数量占比</strong>，一旦遇到“大面积近单色背景 + 小面积目标”的场景就会弄巧成拙。观察下方实例：原图中近乎纯黑的背景占了全图 $88\%$ 的像素，中央小表盘刻度原本清晰自然；但执行全局直方图均衡化后，背景灰度的累积分布 CDF 在 $r \le 24$ 处就一步蹿升至 $0.88$（抢走 <code>0–224</code> 的巨大输出跨度）——不仅把暗背景里原本肉眼不可见的微弱传感器底噪暴力拉成了满屏刺眼的白麻点，还把真正关心的中央小表盘挤压在 <code>[226, 255]</code> 的窄高光带内，导致刻度严重过曝冲白：</p>
 ${cf('b-ch3-eq-failure-fig','ch3-eq-failure-bg','大片暗背景图像的全局直方图均衡化失效反例：占 88% 面积的暗背景抢走绝大部分动态范围，放大背景底噪并导致中央小目标严重过曝')}
 <p data-block-id="b-ch3-clahe-principle">为了兼顾局部细节增强与平坦区噪声抑制，工程与医学影像中广泛采用<strong>限制对比度自适应直方图均衡（CLAHE，Contrast Limited Adaptive Histogram Equalization）</strong>。它在全局均衡化的基础上引入了两项关键改进：</p>
 <ul data-block-id="b-ch3-clahe-steps">
   <li><strong>分块局部均衡与双线性插值</strong>：将整幅图像划分为互不重叠的局部网格子块（Tiles，如 $8\times 8$ 块），每个子块独立统计局部直方图建立映射曲线，使小表盘只需同自身周围像素分配动态范围；随后对每个像素按相邻四个子块中心的距离对四套映射结果做<strong>双线性插值</strong>，彻底消除块与块之间的拼接接缝。</li>
   <li><strong>“削峰平摊”限幅裁剪（Clip Limit）</strong>：若某个局部子块恰好全落在纯黑背景上，直接做局部均衡仍会把块内微弱底噪拉满 <code>0–255</code>。为此 CLAHE 在累加求 CDF 之前先对局部直方图设定一道<strong>截断上限（Clip Limit）</strong>——将超出上限的尖峰像素全部削下，并<strong>均匀平摊到所有灰度级的底部</strong>（如下图左所示）。由于 CDF 的斜率正比于直方图高度，限制柱高上限就等价于限制了映射曲线的最大斜率，从而从根源上阻止了平坦背景噪声被过度放大：</li>
 </ul>
 ${cf('b-ch3-clahe-rescue-fig','ch3-clahe-rescue','CLAHE“削峰平摊”限幅原理（左）及同一幅暗背景表盘图像在全局均衡化（中）与 CLAHE（右）下的增强结果对比')}
 ${reviewHeading('b-ch3-1-3-review')}
 ${exercise('ch3-l8-histeq', {
   badge: '典型计算与作图题',
   title: 'L = 8 离散图像的直方图均衡化手算与前后直方图绘制',
   prompt: H`<p>已知一张灰度级 $L = 8$（灰度取值 $0\sim 7$）的图像，其直方图频数统计如下表所示，现希望对该图像进行直方图均衡化：</p>
     ${table('b-ex-ch3-l8-in', ['灰度值 r_k', '0', '1', '2', '3', '4', '5', '6', '7'], [['像素数 n_k', '20', '30', '10', '50', '10', '30', '40', '10']])}
     <p>（1）请写出对其进行直方图均衡化所使用的灰度映射表 $s_k = T(r_k)$（取整使用四舍五入，半整数向上取整）；<br>（2）请统计均衡化后各灰度级的像素频数，并绘制均衡化前与均衡化后的灰度频数直方图。</p>`,
   hint: H`先累加全部像素求得总像素数 $N = 200$，再由 $s_k = \operatorname{round}\!\left(7\times \frac{\sum_{j=0}^{k} n_j}{200}\right)$ 逐级求出输出灰度；若有多个输入灰度映射到同一输出级，则将它们的像素频数合并相加（没有输入映射到的灰度级频数记为 $0$）。`,
   answer: H`<p><strong>（1）灰度映射表推演</strong>：全图共有 $N = 20+30+10+50+10+30+40+10 = 200$ 个像素，采用离散均衡化公式 $s_k = \operatorname{round}\big(7\,\mathrm{CDF}(r_k)\big)$，逐级计算如下：</p>
     ${table('b-ex-ch3-l8-out',
       ['输入灰度 r_k', '0', '1', '2', '3', '4', '5', '6', '7'],
       [
         ['原像素数 n_k', '20', '30', '10', '50', '10', '30', '40', '10'],
         ['累计像素数 Σn_j', '20', '50', '60', '110', '120', '150', '190', '200'],
         ['7 × CDF(r_k)', '0.70', '1.75', '2.10', '3.85', '4.20', '5.25', '6.65', '7.00'],
         ['输出灰度 s_k', '<strong>1</strong>', '<strong>2</strong>', '<strong>2</strong>', '<strong>4</strong>', '<strong>4</strong>', '<strong>5</strong>', '<strong>7</strong>', '<strong>7</strong>']
       ]
     )}
     <p><strong>（2）频数合并与前后直方图对比</strong>：将映射到同一输出灰度级的原像素频数相加（$s=2$ 合并 $30+10=40$，$s=4$ 合并 $50+10=60$，$s=7$ 合并 $40+10=50$；未被映射到的 $s=0, 3, 6$ 频数为 $0$），得到均衡化后灰度 $0\sim 7$ 的像素频数依次为 <code>[0, 20, 40, 0, 60, 30, 0, 50]</code>（总和仍为 $200$）。可以看到离散灰度整桶合并后，输出直方图在全动态范围上展宽，但不必完全平坦：</p>
     <figure class="reading-figure">
       <svg viewBox="0 0 620 206" style="width:100%;max-width:620px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="L=8 图像均衡化前后灰度频数直方图对比">
         <g font-family="Segoe UI, system-ui, sans-serif">
           <!-- Left: Before equalization -->
           <text x="162" y="19" font-size="11.5" font-weight="600" fill="#1c3039" text-anchor="middle">均衡化前频数直方图 h(r_k)</text>
           <rect x="42" y="26" width="240" height="132" fill="#ffffff" stroke="#d5ded8"/>
           <line x1="42" y1="118" x2="282" y2="118" stroke="#eef2ef"/>
           <line x1="42" y1="78" x2="282" y2="78" stroke="#eef2ef"/>
           <line x1="42" y1="38" x2="282" y2="38" stroke="#eef2ef"/>
           <text x="37" y="161" font-size="9.5" fill="#6c777b" text-anchor="end">0</text>
           <text x="37" y="121" font-size="9.5" fill="#6c777b" text-anchor="end">20</text>
           <text x="37" y="81" font-size="9.5" fill="#6c777b" text-anchor="end">40</text>
           <text x="37" y="41" font-size="9.5" fill="#6c777b" text-anchor="end">60</text>
           <rect x="49" y="118" width="18" height="40" fill="#176d67" opacity="0.86"/><text x="58" y="114" font-size="9" fill="#176d67" text-anchor="middle">20</text>
           <rect x="78" y="98" width="18" height="60" fill="#176d67" opacity="0.86"/><text x="87" y="94" font-size="9" fill="#176d67" text-anchor="middle">30</text>
           <rect x="107" y="138" width="18" height="20" fill="#176d67" opacity="0.86"/><text x="116" y="134" font-size="9" fill="#176d67" text-anchor="middle">10</text>
           <rect x="136" y="58" width="18" height="100" fill="#176d67" opacity="0.86"/><text x="145" y="54" font-size="9" fill="#176d67" text-anchor="middle">50</text>
           <rect x="165" y="138" width="18" height="20" fill="#176d67" opacity="0.86"/><text x="174" y="134" font-size="9" fill="#176d67" text-anchor="middle">10</text>
           <rect x="194" y="98" width="18" height="60" fill="#176d67" opacity="0.86"/><text x="203" y="94" font-size="9" fill="#176d67" text-anchor="middle">30</text>
           <rect x="223" y="78" width="18" height="80" fill="#176d67" opacity="0.86"/><text x="232" y="74" font-size="9" fill="#176d67" text-anchor="middle">40</text>
           <rect x="252" y="138" width="18" height="20" fill="#176d67" opacity="0.86"/><text x="261" y="134" font-size="9" fill="#176d67" text-anchor="middle">10</text>
           <text x="58" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">0</text><text x="87" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">1</text><text x="116" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">2</text><text x="145" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">3</text><text x="174" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">4</text><text x="203" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">5</text><text x="232" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">6</text><text x="261" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">7</text>
           <text x="162" y="191" font-size="10" fill="#4c5c60" text-anchor="middle">输入灰度级 r_k</text>

           <!-- Right: After equalization -->
           <text x="472" y="19" font-size="11.5" font-weight="600" fill="#1c3039" text-anchor="middle">均衡化后频数直方图 h(s_k)</text>
           <rect x="352" y="26" width="240" height="132" fill="#ffffff" stroke="#d5ded8"/>
           <line x1="352" y1="118" x2="592" y2="118" stroke="#eef2ef"/>
           <line x1="352" y1="78" x2="592" y2="78" stroke="#eef2ef"/>
           <line x1="352" y1="38" x2="592" y2="38" stroke="#eef2ef"/>
           <text x="347" y="161" font-size="9.5" fill="#6c777b" text-anchor="end">0</text>
           <text x="347" y="121" font-size="9.5" fill="#6c777b" text-anchor="end">20</text>
           <text x="347" y="81" font-size="9.5" fill="#6c777b" text-anchor="end">40</text>
           <text x="347" y="41" font-size="9.5" fill="#6c777b" text-anchor="end">60</text>
           <text x="368" y="153" font-size="9" fill="#9aa8a1" text-anchor="middle">0</text>
           <rect x="388" y="118" width="18" height="40" fill="#bb653e" opacity="0.88"/><text x="397" y="114" font-size="9" fill="#bb653e" text-anchor="middle">20</text>
           <rect x="417" y="78" width="18" height="80" fill="#bb653e" opacity="0.88"/><text x="426" y="74" font-size="9" fill="#bb653e" text-anchor="middle">40</text>
           <text x="455" y="153" font-size="9" fill="#9aa8a1" text-anchor="middle">0</text>
           <rect x="475" y="38" width="18" height="120" fill="#bb653e" opacity="0.88"/><text x="484" y="34" font-size="9" fill="#bb653e" text-anchor="middle">60</text>
           <rect x="504" y="98" width="18" height="60" fill="#bb653e" opacity="0.88"/><text x="513" y="94" font-size="9" fill="#bb653e" text-anchor="middle">30</text>
           <text x="542" y="153" font-size="9" fill="#9aa8a1" text-anchor="middle">0</text>
           <rect x="562" y="58" width="18" height="100" fill="#bb653e" opacity="0.88"/><text x="571" y="54" font-size="9" fill="#bb653e" text-anchor="middle">50</text>
           <text x="368" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">0</text><text x="397" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">1</text><text x="426" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">2</text><text x="455" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">3</text><text x="484" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">4</text><text x="513" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">5</text><text x="542" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">6</text><text x="571" y="172" font-size="9.5" fill="#4c5c60" text-anchor="middle">7</text>
           <text x="472" y="191" font-size="10" fill="#4c5c60" text-anchor="middle">输出灰度级 s_k</text>
         </g>
       </svg>
       <figcaption>均衡化前（左）与均衡化后（右）的灰度频数直方图（点击可放大）</figcaption>
     </figure>`
 })}
 </div>`);

cp('3-1','4','matching','直方图规定化 *','指定目标分布 · 双重 CDF 反查映射 · 跨批次色调对齐',H`
 <div class="reading"><p data-block-id="b-5effc1b8e35e4b95">直方图均衡化一视同仁地追求把直方图铺平，但在很多实际应用里，“铺平”并不是我们想要的结果。看看下方的病理组织切片案例：你在甲医院的切片图像（左图）上训练好了一个肿瘤识别模型，实际部署时乙医院送来的切片（中图）由于染色液批次或扫描仪光照差异，整体色调偏淡偏亮。此时如果把中图直接做均衡化，对比度会变得过于浓烈失真；我们真正希望的是<strong>指定左图的灰度分布为模板，把待处理图像的直方图调整得和参考图尽量一致</strong>——这就是<strong>直方图规定化（Histogram Specification）</strong>，也叫<strong>直方图匹配（Histogram Matching）</strong>。</p>
 <div class="image-triple"><figure data-block-id="b-850d7d3a297a4f77" class="figure-stage"><img data-asset="histologyA" alt="标准参考病理切片外观"><figcaption>建模时的标准参考切片</figcaption></figure><figure data-block-id="b-83094bb8eb7d4149" class="figure-stage"><img data-asset="histologyB" alt="待处理偏淡病理切片外观"><figcaption>新批次输入的偏淡切片</figcaption></figure><figure data-block-id="b-a0b0f199f30f4e3d" class="figure-stage"><img data-asset="histologyC" alt="直方图匹配后的切片结果"><figcaption>向参考分布匹配后的结果</figcaption></figure></div>
 <h2 data-block-id="b-match-bridge-heading">以“累积位置 CDF”作为中转桥梁</h2>
 <p data-block-id="b-65fa2695e3984308">两张图的尺寸和画面内容完全不同，怎么把输入灰度 $r$ 映射到参考图的灰度 $z$ 上？秘诀依然是借助均衡化这个“中间人”：既然输入图可以通过自身的 CDF 变换 $s = T(r)$ 映射到 $[0,1]$ 累积比例轴上，参考图也可以算出它自己的 CDF 函数 $G(z)$，那么<strong>只要让输入像素与映射后的输出像素处在各自分布中相同的累积排位上</strong>，即令 $G(z) \approx T(r)$，反查一步就能得到目标灰度 $z$：</p>
 ${formula('b-8d512204718f48ea','s=T(r),\\qquad G(z)=s\\quad\\Longrightarrow\\quad z=G^{-1}\\big[T(r)\\big]','T(·) 为输入图像的累积分布，G(·) 为参考图像的累积分布。')}
 <p data-block-id="rev-20261108-match-example">在离散灰度级上，查表过程极其简单直观：假设输入图中某个灰度级的累积比例是 $T(r)=0.60$，我们就去翻看参考图的 CDF 表，寻找累积比例最接近 $0.60$ 的那个灰度级 $z$（例如参考灰度 $80$ 对应 $G(80)=0.55$，灰度 $100$ 对应 $G(100)=0.65$，距离同为 $0.05$ 时按约定取较小灰度 $80$）。对 $0\sim 255$ 的每一个输入级都这样反查一次，就建成了一张完整的规定化查找表。注意这一过程只对齐两幅图的统计分布，完全不需要两张图的景物在空间位置上对齐。</p></div>
 ${lab('matching-lab','灰度直方图匹配实验','分别选择一张输入图像和一张提供目标灰度分布的参考图像，观察右侧输出图的 CDF（绿/棕曲线）是如何向参考图 CDF 靠拢的。')}
 <div class="reading">
 ${reviewHeading('b-ch3-1-4-review')}
 ${quiz('match','对离散 8 位灰度图像做直方图规定化后，输出图像的直方图是否一定与参考图像的直方图逐级完全相等？',['一定完全相等','通常只是近似贴近，无法逐级严格相等'],1,'与均衡化同理，离散灰度级只能整桶映射而不能拆分像素，参考图的离散 CDF 也存在跳变台阶，因此得到的是在累积分布意义下最接近的离散近似匹配。')}</div>`);

cp('3-1','5','arithmetic','图像算术与渐变混合','逐像素四则运算 · 正片叠底 · 空间渐变遮罩混合',H`
 <div class="reading"><p data-block-id="b-09bbbd7e8a4f4b6b">前面几节每次只处理一幅图像；当我们手头有两幅尺寸相同的图像 $A(x,y)$ 和 $B(x,y)$ 时，直接对它们<strong>同一坐标位置 $(x,y)$ 的像素值</strong>执行加、减、乘、除，就是<strong>图像算术运算（Image Arithmetic）</strong>。编写代码时要留意不同语言的运算符约定：在 MATLAB 中，图像逐像素乘除必须写成<strong>数组点乘 <code>A .* B</code>、点除 <code>A ./ B</code></strong>（<code>A * B</code> 是线性代数里的行列矩阵乘法）；而在 Python（NumPy）中恰好相反，运算符 <code>A * B</code>、<code>A / B</code> 默认就是逐元素乘除（矩阵乘法则写作 <code>A @ B</code>）。</p>
 <p data-block-id="b-d525c95eafd04269">这几种看似简单的逐像素四则运算，在科学成像与日常修图中各自对应着非常经典的应用：</p>
 <ul data-block-id="b-ch3-arith-examples-list">
   <li><strong>两幅图像相减 $|B - A|$（去除静止背景、凸显细微变化）</strong>：在监控画面运动检测或医学数字减影血管造影（DSA）中，把注入造影剂后的图像 $B$ 减去造影前的软组织背景图 $A$，静止不变的骨骼与脏器背景相互抵消，血管分支立刻清晰凸显：</li>
 </ul>
 ${cf('b-ch3-arith-sub-fig','ch3-arith-sub','图像相减应用（数字减影血管造影）：造影前背景掩膜图 A、注入造影剂后图像 B 与差值增强 |B − A|')}
 <ul data-block-id="b-ch3-arith-avg-item">
   <li><strong>多帧含噪图像相加求平均 $\frac{1}{K}\sum_{i=1}^K A_i$（抵消随机噪声）</strong>：对同一静止场景（如天文深空摄影、微光显微成像）连续拍摄 $K$ 帧（见下方左图逐帧跳动的独立随机噪点动画），零均值的随机正负噪声在累加平均中相互抵消（噪声标准差按 $1/\sqrt{K}$ 衰减），在不模糊边缘的前提下恢复清晰细节：</li>
 </ul>
 <div class="image-triple">
   ${cf('b-ch3-arith-avg-gif','ch3-arith-noisy-stream','(a) 连续采集的多帧含噪原图序列（GIF 动画：噪点逐帧随机闪烁，表盘静止）')}
   ${cf('b-ch3-arith-avg-k4','ch3-arith-avg-k4','(b) K = 4 帧相加求平均（颗粒噪点减弱一半）')}
   ${cf('b-ch3-arith-avg-k32','ch3-arith-avg-k32','(c) K = 32 帧相加求平均（随机噪点相互抵消，刻度清晰）')}
 </div>
 <ul data-block-id="b-ch3-arith-mul-item">
   <li><strong>逐像素相乘 / 正片叠底（Multiply：快速隐去白底叠加物体）</strong>：修图软件图层面板里常用的“正片叠底”，本质上就是把上下两幅 <code>0–255</code> 图像逐像素相乘再除以 $255$：</li>
 </ul>
 ${formula('b-37fb248ec74e4dbd','C(x,y)=\\frac{A(x,y)\\cdot B(x,y)}{255}','上层像素为纯白 255 时相当于乘以 1（完全透明，原样保留下层背景 B）；为纯黑 0 时输出为 0；中间色调则像彩色透明滤光片一样叠合变暗。')}
 <p data-block-id="b-ch3-multiply-apple-explain">利用“纯白 $255$ 乘任何背景都保持背景不变”这一特性，当手头有一张白底素材（如下图的白底红苹果、白底印章或手写黑字签名）想快速放到桌面背景上时，无需费力抠图，直接套用<strong>正片叠底</strong>就能一键隐去刺眼的白色方框（注意苹果自身像素小于 $255$，叠底后会像半透明胶片一样略微透出下层桌沿轮廓与暖色底调）：</p>
 ${cf('b-ch3-arith-mul-fig','ch3-arith-multiply','正片叠底（Multiply）快速去白底示例：(a) 直接贴放白框遮挡，(b) 正片叠底 A·B / 255 自动隐去白底，(c) 精确抠图效果参照')}
 ${disclosure('扩展阅读：Photoshop 等修图软件常用图层混合模式的像素公式',H`<p data-block-id="b-ch3-ps-blend-intro">修图软件图层面板中琳琅满目的“混合模式”，底层其实都是逐像素代数公式（设下层基色为 $B$、上层混合色为 $A$，取值 $0\sim 255$，记反相 $\bar{X}=255-X$，越界结果均截断至 $[0,255]$）：</p>${table('b-ch3-ps-blend-table',['混合模式','逐像素计算公式（8 位灰度 / 逐通道）','直观视觉特性'],[['变暗 / 变亮','$C = \\min(A, B)$ ／ $C = \\max(A, B)$','逐像素挑更暗或更亮的一方保留'],['正片叠底（Multiply）','$C = \\dfrac{A \\cdot B}{255}$','白底（255）变透明，整体变暗，常用于去白底叠印章/线稿'],['滤色（Screen）','$C = 255 - \\dfrac{(255-A)(255-B)}{255}$','与正片叠底严格对偶：黑底（0）变透明，整体提亮，常用于叠加烟花/光效'],['线性加深 / 线性减淡','$C = A + B - 255$ ／ $C = A + B$','直接相加减并截断，反差与明暗变化比正片叠底/滤色更强烈'],['差值（Difference）','$C = |A - B|$','相同像素相减得纯黑 0，常用于对齐校准两张近似图像'],['排除（Exclusion）','$C = A + B - \\dfrac{A \\cdot B}{128}$','柔和版“差值”，中间灰相遇呈中灰而非死黑'],['叠加（Overlay）','当 $B \\le 128$ 时 $C = \\dfrac{A \\cdot B}{128}$；当 $B \\gt 128$ 时 $C = 255 - \\dfrac{(255-A)(255-B)}{128}$','以基色 $B$ 的明暗为准：暗部走正片叠底压暗，亮部走滤色提亮，拉高对比度'],['强光（Hard Light）','当 $A \\le 128$ 时 $C = \\dfrac{A \\cdot B}{128}$；当 $A \\gt 128$ 时 $C = 255 - \\dfrac{(255-A)(255-B)}{128}$','与“叠加”把 $A,B$ 角色互换：以上层 $A$ 的明暗决定压暗还是提亮']])}`,'b-ch3-ps-blend-modes')}
 <h2 data-block-id="b-6db0178729434ec5">从常数透明度到空间渐变遮罩（Mask）</h2>
 <p data-block-id="b-5c6528656935460e">如果不想像正片叠底那样让画面变暗，而是希望像调节图层“不透明度”那样把两幅图像平滑融合在一起，最标准的做法是对同一位置的像素做<strong>加权平均（线性混合 / Alpha 混合）</strong>：$C(x,y) = m\,A(x,y) + (1-m)\,B(x,y)$，其中权重 $m \in [0, 1]$。当 $m$ 取一个全图固定的常数（比如 $m=0.4$）时，就相当于把半透明的图层 $A$ 均匀叠在图层 $B$ 上，常用作分割标签图（Labelmap）或病灶热力图（Heatmap）在原图上的半透明可视化叠加。</p>
 <p data-block-id="b-53ff7aa3eb7b47d9">更巧妙的玩法是让权重随空间位置变化，写成一张取值在 $[0,1]$ 之间的<strong>权重遮罩图 $m(x,y)$</strong>：</p>
 ${formula('b-922fadfac6c840ff','C(x,y)=m(x,y)\\,A(x,y)+\\big[1-m(x,y)\\big]\\,B(x,y)')}
 <p data-block-id="rev-20261108-blend-observe">只要让 $m(x,y)$ 从左边缘的 $1$ 平滑递减到右边缘的 $0$，左侧画面就完全取自图 $A$，右侧完全取自图 $B$，中间地带无缝交融——海报设计里的“羽化拼接”和第六章局部调色中的“软遮罩”用的全都是这同一个公式。在下方实验中先体验默认的“常数权重”全局半透明叠加，再切换到“横向渐变遮罩”观察空间权重的过渡效果：</p></div>
${lab('arithmetic-lab','双图线性混合与空间渐变遮罩','默认选中较简单的“常数权重”（调节固定透明度 m），随后可切换为“横向渐变遮罩”，观察下方权重遮罩图 m(x,y) 如何控制两幅图像的融合比例。')}
 <div class="reading">
 <p data-block-id="b-eca26508839645de"><strong>从上篇走向下篇：为什么只看单点还不够？</strong>回顾上篇学过的所有灰度变换与直方图方法，它们都有一个共同局限：只要两个像素原来的灰度相等（比如同为 220），输出就必定相同。可如果其中一个 220 是暗背景里讨厌的孤立白噪点，另一个 220 却是电路板上重要的白色导电细线呢？想区分它们，就必须去看看这个像素周围的“邻居”长什么样——这正是下篇“空间滤波”要解决的核心问题。</p>
 ${reviewHeading('b-ch3-1-5-review')}
 ${quiz('blend','在线性混合公式 C = m·A + (1 − m)·B 中，当某像素处的遮罩权重 m = 0.25 时，输出像素中图 A 与图 B 的贡献占比分别是多少？',['图 A 占 75%，图 B 占 25%','图 A 占 25%，图 B 占 75%'],1,'直接代入 m = 0.25 得 C = 0.25A + 0.75B，因此图 A 贡献四分之一，图 B 贡献四分之三。')}</div>`);
