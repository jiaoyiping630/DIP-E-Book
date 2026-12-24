/* 第 6 章：彩色图像处理 */
'use strict';

cp('6','0','ch6-intro','彩色图像处理导读','三通道视觉机理 · 色彩空间几何、通道策略与伪彩色',reading(H`
<p data-block-id="b-ch6-intro-lead">前五章处理的灰度图像，每个像素只记录一个明暗数值；而在日常摄影、遥感地物识别与病理切片分析中，我们面对的绝大多数都是<strong>彩色图像</strong>——每个像素变成了由三个分量组成的向量。人眼能够分辨的灰度级通常只有几十种，却能轻松区分成千上万种不同的色调与深浅，色彩因此为图像分析和可视化提供了远比单通道灰度丰富的线索。</p>
<p data-block-id="b-ch6-intro-question">初学本章时最关键的认知跃迁是：<strong>彩色图像处理绝不等于“把灰度算法对红、绿、蓝三个通道简单重复三遍”</strong>。在 RGB 空间里，物体的固有颜色（色度）与光照强弱（明暗）是紧紧耦合在一起的——一旦对三个通道各自执行非线性增强，原本和谐的色彩比例就会被打破而严重偏色。只有先看懂不同颜色模型的几何分工，才能决定“该在哪个空间、动哪几个通道”。</p>

<figure data-block-id="b-ch6-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 136" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第6章彩色图像处理两大分支与颜色空间转换主线">
  <defs>
    <marker id="ch6-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#35584f"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <rect x="16" y="28" width="160" height="80" rx="7" fill="#ffffff" stroke="#cbd6ce" stroke-width="1.5"/>
    <text x="96" y="53" font-size="13" font-weight="700" fill="#1c3039">6.1 硬件原色模型</text>
    <text x="96" y="73" font-size="11" fill="#4f6159">三类视锥光谱重叠</text>
    <text x="96" y="91" font-size="11" fill="#4f6159">发光 RGB · 印刷 CMYK</text>

    <line x1="176" y1="68" x2="210" y2="68" stroke="#35584f" stroke-width="1.8" marker-end="url(#ch6-arr)"/>

    <rect x="214" y="28" width="176" height="80" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="302" y="53" font-size="13" font-weight="700" fill="#176d67">6.2 视觉与感知空间</text>
    <text x="302" y="73" font-size="11" fill="#35584f">立方体形变为双六棱锥</text>
    <text x="302" y="91" font-size="11" fill="#35584f">HSI / HSV 解耦 · CIELAB</text>

    <line x1="390" y1="68" x2="424" y2="68" stroke="#35584f" stroke-width="1.8" marker-end="url(#ch6-arr)"/>

    <rect x="428" y="28" width="146" height="80" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="501" y="53" font-size="13" font-weight="700" fill="#176d67">6.3 真彩色通道策略</text>
    <text x="501" y="73" font-size="11" fill="#35584f">RGB 逐通道 vs. 仅动 V</text>
    <text x="501" y="91" font-size="11" fill="#35584f">保色增强与偏色规避</text>

    <rect x="594" y="28" width="130" height="80" rx="7" fill="#f6f2eb" stroke="#b97443" stroke-width="1.6"/>
    <text x="659" y="53" font-size="13" font-weight="700" fill="#8f4e22">6.4 伪彩色映射</text>
    <text x="659" y="73" font-size="11" fill="#5c4b3e">单通道灰度 → 彩色表</text>
    <text x="659" y="91" font-size="11" fill="#5c4b3e">标签着色与热力图叠加</text>
  </g>
</svg>
<figcaption>第 6 章整体脉络：6.1–6.3 节处理多通道真彩色图像（Full-Color），6.4 节为单通道灰度或指标赋色可视化（Pseudocolor）</figcaption>
</figure>

<h2 data-block-id="b-ch6-intro-sections">全章五节的内容安排</h2>
<p data-block-id="b-ch6-intro-s1">前两节解决<strong>“色彩怎么用数学坐标表示”</strong>：<a href="#color-models">6.1 节</a>从可见光谱与人眼红、绿、蓝三类视锥细胞的响应重叠机理讲起，阐明显示器发光叠加的 <strong>RGB 加色模型</strong>与打印机油墨吸收白光的 <strong>CMY / CMYK 减色模型</strong>；<a href="#hsv">6.2 节</a>顺着 RGB 立方体的黑白对角灰轴做连续几何形变，把明暗高度与离轴色度拆开，导出符合人类调色直觉的<strong>色相（H）、饱和度（S）、明度（I / V）</strong>空间，以及欧氏距离与人眼主观色差相匹配的 <strong>CIELAB</strong> 感知均匀空间。</p>
<p data-block-id="b-ch6-intro-s2">后三节解决<strong>“面对具体任务该怎样处理彩色数据”</strong>：一是<strong>真彩色处理（<a href="#color-space">6.3 节</a>）</strong>，输入本身就是三通道彩色照片，通过将平滑、锐化、线性提亮与直方图均衡化四类运算放在“RGB 逐通道处理”与“仅处理 HSV 明度通道 V”下对比，划清何时两者近似等价、何时必须锁定色相与饱和度；二是<strong>伪彩色处理（<a href="#pseudocolor">6.4 节</a>）</strong>，输入只有单通道灰度值（如医学 X 光、地形高度、分割标签或误差分布图），人为按灰度切片或连续色表赋予鲜明色彩并以半透明方式叠回原图；最后在综合专题 <strong><a href="#image-dehazing">6.5 节*</a>（图像去雾）</strong>中，串联本章的米氏散射、HSV 饱和度衰减与 RGB 三通道统计规律，对比早期对比度增强、大气散射物理模型与暗通道等彩色先验，并延伸至现代深度学习去雾演进。</p>

<h2 data-block-id="b-ch6-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch6-goal-1">理解三原色视觉生理基础，掌握 RGB 加色混合与 CMY/CMYK 减色混合的互补换算及滤光片透光规律。</li>
  <li data-block-id="b-ch6-goal-2">理解从 RGB 立方体到 HSI/HSV 双锥空间的几何对应关系（对角灰轴定明暗、离轴距离定饱和度、绕轴角度定色相），了解低饱和近灰区色相 H 对噪声极度敏感的特性以及 CIELAB 的感知均匀意义。</li>
  <li data-block-id="b-ch6-goal-3">掌握彩色图像增强的通道策略（尤其是仅对 V 或 $L^*$ 通道做直方图均衡化以防止偏色），并能运用色表映射实现单通道图像的伪彩色与热力图叠加。</li>
</ul>

<h2 data-block-id="b-ch6-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch6-qp-list">
  <li><strong>可见光谱与加色/减色设备对应</strong>：自然白光（如太阳光）包含连续宽带波长，<strong>并非仅由红、绿、蓝三条单色谱线混合而成</strong>（RGB 三原色之所以够用源于人眼三类视锥细胞的同色异谱效应）；显示器发光采用 <strong>RGB 加色模型</strong>，彩色打印油墨采用 <strong>CMYK 减色模型</strong>。<a class="qp-ref" href="#color-models">6.1 节</a></li>
  <li><strong>串联滤光片的减色计算</strong>：理想彩色滤光片吸收补色、只透过自身组成原色光——青色（Cyan）透绿+蓝、品红（Magenta）透红+蓝、黄色（Yellow）透红+绿；多片滤光片串联观察白光时，最终看到的是<strong>各自透过波段的交集</strong>（如品红+黄 $\to$ 红，青+绿 $\to$ 绿）。<a class="qp-ref" href="#color-models">6.1 节</a></li>
  <li><strong>HSV 色相环换算与低饱和奇异性</strong>：归一化色相 $H\in[0,1)$ 按红 $0$、黄 $1/6$、绿 $1/3$、青 $1/2$、蓝 $2/3$、品红 $5/6$ 循环排布（平移色相按模 $1$ 换算，例如红与绿各加 $0.167$ 分别变为黄与青）；<strong>在接近黑—灰—白的低饱和区域，色相 $H$ 数值极不稳定</strong>，纯灰点色相无唯一定义。<a class="qp-ref" href="#hsv">6.2 节</a></li>
  <li><strong>彩色通道处理的核心边界</strong>：<strong>直方图均衡化绝不能拆开对 RGB 三通道分别独立做</strong>（三条不同非线性曲线会扭曲 R:G:B 比例导致严重偏色），应在明度通道（HSV 的 $V$ 或 HSI 的 $I$）上均衡；固定线性核（平滑/锐化）虽可分别作用于 RGB 三通道，但因 RGB 与 HSV 之间为非线性变换，<strong>RGB 逐通道高斯平滑与仅平滑 HSV 的 $V$ 通道视觉效果相似，但数值并不严格等同</strong>。<a class="qp-ref" href="#color-space">6.3 节</a></li>
  <li><strong>伪彩色与真彩色的本质区别</strong>：伪彩色处理面向单通道灰度或标量场（如医学断层、热像、分割标签），借连续色表或离散切片把细微灰度差放大为鲜明色差，色表编号本身仅作视觉区分或区间编码。<a class="qp-ref" href="#pseudocolor">6.4 节</a></li>
</ul>
`));

cp('6','1','color-models','颜色形成与 RGB、CMY','可见光谱与视锥响应曲线 · RGB 加色与 CMY/CMYK 减色混合',reading(H`
<p data-block-id="b-ch6-hook">进入彩色图像处理之前，不妨先想一个有趣的问题：<strong>“既然一张彩色图像就是红、绿、蓝三个通道叠在一起，把前三章学过的平滑、锐化、直方图均衡化对三个通道分别跑一遍不就完了吗？彩色处理还有什么需要专门学的？”</strong>——先别急着点头！等走到 6.3 节亲眼看到三通道分别均衡化如何把油画里的蓝天与草地染成怪异色调时，你就会明白为什么彩色图像处理远不止“把灰度算法乘以 3”这么简单。让我们先从光与色彩的本质认识最基础的颜色模型。</p>

<h2 data-block-id="b-color-physics-heading">1. 光谱、视锥细胞响应范围与“为什么三种原色就够了？”</h2>
<p data-block-id="b-a6141024af57482a">牛顿的三棱镜实验揭示了白光是由连续波长的电磁波混合而成的，人类可见光波长大约分布在 $380\text{ nm}$（紫光）到 $750\text{ nm}$（红光）之间。不发光物体呈现什么颜色，取决于它吸收了哪些波长、把剩余哪些波长的光反射进了我们的眼睛。</p>
<figure data-block-id="b-ch6-em-spectrum-fig" class="reading-figure"><img data-asset="ch6-em-spectrum" alt="电磁波各频段（γ射线至无线电波）及可见光波谱（380~750 nm）频率与波长分布图"><figcaption>电磁波谱各频段划分与可见光波段（$380\sim 750\text{ nm}$）放大示意：可见光仅占整个电磁波谱中极窄的一段窗口（图像源自 Wikimedia Commons <a href="https://commons.wikimedia.org/wiki/File:EM_spectrum_zh-hans.svg" target="_blank" rel="noopener">File:EM_spectrum_zh-hans.svg</a>，CC BY-SA 4.0）</figcaption></figure>
${disclosure('扩展阅读：波长、瑞利散射与“月全食红月亮”',H`<p data-block-id="b-rayleigh-def"><strong>瑞利散射（Rayleigh Scattering）</strong>是指当光波遇到直径<strong>远小于光波长</strong>的微粒（如大气中的氮气、氧气分子，微粒尺度 $d \ll \lambda$，通常 $d \lt \lambda/10$）时发生的弹性散射现象。散射光强 $I_s$ 与入射光波长 $\lambda$ 的<strong>四次方成反比</strong>：</p>
${formula('b-rayleigh-eq',H`I_s \propto \frac{1}{\lambda^4}\qquad\left(I = I_0\,\frac{8\pi^4 N\alpha^2}{\lambda^4 R^2}\bigl(1+\cos^2\theta\bigr)\right)`,'λ 为光波长，N 为微粒数密度，α 为分子极化率，θ 为散射角。短波蓝紫光（约 440 nm）的散射强度约为长波红光（约 660 nm）的 (660/440)⁴ ≈ 5 倍。')}
<p data-block-id="b-rayleigh-list-lead">这一强烈的波长选择性直接解释了日常生活中的多种光学现象：</p>
<ul data-block-id="b-rayleigh-list">
  <li><strong>晴朗天空为什么呈蔚蓝色</strong>：太阳白光穿过大气层时，波长较短的蓝、紫光被空气分子向四面八方强烈散射，而红橙黄光几乎直穿而过；同时太阳光谱中蓝光能量远高于紫光，且人眼对蓝光更为敏感，因此天空呈现蔚蓝色（而云雾中的大水滴直径 $d \gtrsim \lambda$，发生对各波长散射近似均等的米氏散射，故白云与浓雾呈白色）。</li>
  <li><strong>日出与日落时的朝霞、晚霞为什么呈橙红色</strong>：早晚太阳贴近地平线，阳光斜穿大气层的路径比正午长数倍，沿途绝大部分短波蓝绿光已被散射损耗殆尽，能够直达观察者眼睛的主要是散射最弱的长波红光与橙光。</li>
  <li><strong>月全食为什么会出现“红月亮”</strong>：月球进入地球本影后收不到直射阳光，但擦过地球边缘的阳光穿过厚厚的大气层时，短波蓝紫光被瑞利散射滤除，波长较长的红光得以穿透大气并经折射弯入地球本影，投射到月面上映出暗铜红色。</li>
  <li><strong>雾灯与交通停止信号灯为什么选用红/黄光</strong>：红光与黄光波长较长，在空气分子与细微霾粒中的瑞利散射损耗更小，在远距离或薄雾环境下具备更醒目的穿透可见度。</li>
</ul>`,'b-color-rayleigh-ext')}
<p data-block-id="b-3c767974aea44a98">奇妙的是，自然界的光谱明明有无穷多个连续波长，为什么手机屏幕和相机只需要<strong>红（R）、绿（G）、蓝（B）三个通道</strong>就能重现万紫千红的世界？秘密在于人眼视网膜的生理构造：除了负责暗光黑白视觉的<strong>视杆细胞（Rods）</strong>外，负责彩色视觉的<strong>视锥细胞（Cones）只有对短波（Blue，峰值约 $445\text{ nm}$）、中波（Green，峰值约 $535\text{ nm}$）、长波（Red，峰值约 $575\text{ nm}$）敏感的三种类型</strong>。尤其关键的是，<strong>每种视锥细胞并不是只对某一个单一波长有反应，而是各自覆盖一段宽阔且彼此大幅重叠的波长范围</strong>（如下图所示）：例如一束 $580\text{ nm}$ 的物理单色黄光射入眼睛时，会同时强烈激活绿敏和红敏两类视锥细胞；而显示器根本无需发出 $580\text{ nm}$ 的光，只需同时点亮红、绿两颗像素灯珠，只要叠加后在三类视锥细胞上激发出的响应总量与物理黄光一致，大脑就会感知到一模一样的黄色（这种“不同物理光谱产生相同色彩感知”的现象称为<strong>同色异谱</strong>）：</p>
${cf('b-cone-absorption-fig','cone-absorption','人眼蓝（445 nm）、绿（535 nm）、红（575 nm）三类视锥细胞的相对光吸收率随波长的分布曲线：三者响应范围宽阔且彼此大幅重叠')}
${lab('cone-response-lab','视锥细胞的颜色感知','对比“580 nm 单一波长物理黄光”与“屏幕红光 + 绿光叠加”在三条视锥曲线上的采样及 [蓝, 绿, 红] 细胞总激活量；也可切换为单色光模式调节波长 λ（400–700 nm）观察连续响应变化。')}
${disclosure('扩展阅读：色觉异常与“超色觉者”',H`
<p data-block-id="b-ch6-cvd-p1">上方视锥吸收曲线解释了拥有蓝（S）、绿（M）、红（L）三类视锥细胞的<strong>常规三色视（Trichromacy）</strong>。如果个体的视锥细胞种类<strong>少于三种（或响应峰值波长发生偏移重叠）</strong>，或者<strong>多于三种</strong>，色彩感知也会随之改变：</p>
<ul data-block-id="b-ch6-cvd-list">
  <li><strong>色觉异常（Color Vision Deficiency, CVD）</strong>：编码长波（L）与中波（M）视蛋白的基因紧挨着位于 X 染色体上，在减数分裂重组时容易发生缺失或杂合（男性发生率约 $8\%$，女性约 $0.5\%$）。若 L 与 M 两条响应曲线的峰值大幅靠拢，称为<strong>异常三色视</strong>（对红绿波段差异的分辨力下降）；若完全缺失其中一类视锥，三维色彩空间便退化为二维平面，称为<strong>二色视</strong>，原本依赖 L 与 M 差值区分的红色与绿色会激发几乎相同的神经响应。这也给图像处理与科学可视化带来一条重要准则：<strong>制作伪彩色图与分类标注时应避免仅靠“红–绿对比”区分关键信息</strong>，宜优先选用兼顾蓝–黄对比与单调明度梯度的色表（如 <code>viridis</code>、<code>cividis</code>）。</li>
  <li><strong>四色视与“超色觉者（Tetrachromacy）”</strong>：自然界中的许多鸟类、蜜蜂与浅水鱼类天生拥有四种视锥细胞（可延伸至紫外波段）。而在人类女性中，因为拥有两条 X 染色体，若一条携带标准视蛋白基因、另一条恰好携带峰值波长偏移的变异视蛋白基因，视网膜上就可能同时表达出<strong>四种不同响应峰的视锥细胞</strong>（在绿敏 $535\text{ nm}$ 与红敏 $575\text{ nm}$ 之间多出第 4 类微调视锥）。剑桥大学 Jordan 与 Mollon 团队通过严格的三光束同色异谱测试证实，极少数<strong>功能性四色视者（俗称“超色觉者”）</strong>在神经层面真正激活了第四个色彩维度：在普通人和常规 RGB 三原色屏幕上看起来毫无二致的混合黄橙色，在她们眼中却能清晰分辨出细微色差——换言之，针对三色视者设计的 RGB 显示器无法完整覆盖她们的第四维色觉。（参考：Jordan, G., Deeb, S. S., Bosten, J. M., &amp; Mollon, J. D. (2010). The dimensionality of color vision in carriers of anomalous trichromacy. <em>Journal of Vision</em>, 10(8):12, 1–19.）</li>
</ul>
`,'b-ch6-cvd-tetrachromat-disc')}

<h2 data-block-id="b-d6d8282a8d834f7b">2. 发光屏幕的 RGB 加色混合 vs. 滤光片与印刷油墨的 CMY/CMYK 减色混合</h2>
<p data-block-id="b-rgb-explain">对于显示器、投影仪等<strong>自发光设备</strong>，屏幕底色是漆黑无光的 $(0,0,0)$，往上点亮红（R）、绿（G）、蓝（B）三原色灯珠是在做<strong>加色混合（Additive Color Mixing）</strong>，越加越亮：<strong>红光 + 绿光 = 黄光，绿光 + 蓝光 = 青光（Cyan），蓝光 + 红光 = 品红光（Magenta）</strong>，三光等量满额叠加 $(1,1,1)$ 就合成纯白。</p>
<p data-block-id="b-ch6-filter-bridge">然而现实中的玻璃滤光片、水彩颜料与印刷油墨<strong>自己并不会发光</strong>——它们呈现颜色靠的是<strong>从照射光里吸收（减掉）一部分波段，只让剩余波段穿过或反射进人眼</strong>。如果把青、品红、黄滤光片在白光下两两或三片叠在一起，能透过什么颜色的光？如果隔着不同滤光片去观察白光下的绿叶，或是观察一条白金相间的连衣裙（当滤光片对非主透波段保留少量透过率时），看到的色彩又会发生怎样的变化？先在下方实验中沿着轴线推拉滤光片试一试：</p>
${lab('color-filter-lab','彩色滤光片的透光与减色组合','先在“环境白光”下沿轴线推入青、品红、黄三片滤光片观察两两与三片交集；再切换至“白光下的绿叶”与“白金相间的连衣裙”（非透波段保留 20% 透过率），对比全部六种滤光片的透光效果。')}
<p data-block-id="b-cmy-explain">刚才的滤光片实验把<strong>减色混合（Subtractive Color Mixing）</strong>的秘密揭示得一清二楚：红滤光片只放行红光、绿滤光片只放行绿光，两片一叠就把所有光都堵死了（全黑），因此红、绿、蓝没法拿来当调色油墨！相反，<strong>青色（Cyan）、品红（Magenta）、黄色（Yellow）</strong>每一片都<strong>只专门吸收一种原色光、放行另外两种原色光</strong>——<strong>青色专门吸收红光（透绿+蓝），品红专门吸收绿光（透红+蓝），黄色专门吸收蓝光（透红+绿）</strong>。把它们涂在反射全部白光的白纸上两两叠印，交集恰好留下单一原色（<strong>品红+黄 $\to$ 红，青+黄 $\to$ 绿，青+品红 $\to$ 蓝</strong>），三者全叠则吸尽红绿蓝而呈黑色。理想归一化下，CMY 与 RGB 互为简单的补数：$C = 1 - R,\; M = 1 - G,\; Y = 1 - B$。</p>
${cf('b-rgb-cmy-circles-fig','rgb-cmy-circles','RGB 加色混合（左：红、绿、蓝三光两两叠加得黄、青、品红，三光汇聚为白）与 CMY 减色混合（右：青、品红、黄油墨两两叠印得蓝、绿、红，三墨汇聚为黑）圆圈对照')}
<p data-block-id="b-4415fdf21c394357">为什么彩色打印机墨盒除了 C、M、Y 三色，总还要单独配第 4 个<strong>黑色墨盒 K（CMYK）</strong>？背后有两个很现实的工程原因：第一，化学油墨并非理想纯色，把青、品红、黄三种彩色墨水等量混在一起印在纸上，得到的往往是一团浑浊的深褐色而不是纯粹的浓黑；第二，书刊文字大量使用纯黑，用便宜的单黑碳粉直接印，比拿三份昂贵的彩色墨水叠印既省墨又不容易浸湿纸张！从 RGB 提取公共暗分量 $K$ 转换为 CMYK 的理想公式为：</p>
${formula('b-e881c4b7380445f5',H`K=1-\max(R,G,B),\qquad C=\frac{1-R-K}{1-K},\quad M=\frac{1-G-K}{1-K},\quad Y=\frac{1-B-K}{1-K}`,'当 R = G = B = 0（纯黑）时 K = 1，此时直接规定 C = M = Y = 0，完全使用黑墨印刷。')}
${disclosure('为什么标准印刷 CMYK 的青、品、黄与叠印出的红、绿、蓝，看起来和屏幕 RGB 明显不同？',H`
<p data-block-id="b-cmyk-diff-lead">细心观察彩色杂志或打印机墨盒样张会发现一个有趣的现象：标准四色印刷的青（C）、品红（M）、黄（Y）油墨，看起来并不像屏幕上 <code>(0,255,255)</code>、<code>(255,0,255)</code> 那样鲜亮耀眼；而拿标准青墨与品红墨叠印出来的“蓝色”，实际看去也不是屏幕上的纯正亮蓝 <code>(0,0,255)</code>，而是明显偏暗的<strong>紫蓝色（靛蓝色）</strong>！主要源于以下三层物理原因：</p>
<ul data-block-id="b-cmyk-diff-list">
  <li><strong>主动发光与纸面漫反射的能量差距</strong>：显示器像素在暗底上主动发射窄带高纯度色光直入人眼；印刷品则完全依赖环境白光穿过半透明墨层、经纸张纤维散射后再穿出墨层反射入眼，纸基吸收与表面杂散白光天然限制了最大亮度与饱和度。</li>
  <li><strong>真实化学颜料的“寄生吸收（Unwanted Absorption）”</strong>：理想公式假设油墨的光谱透射曲线是完美方波（如理想品红墨 100% 吸收绿光、100% 放行蓝光和红光），但现实有机颜料分子的吸收带却是平滑宽缓的曲线——<strong>标准青墨在吸收红光的同时会顺带误吸一部分绿光和蓝光</strong>（色貌偏天蓝青）；<strong>标准品红墨在吸收绿光的同时对短波蓝光也有显著吸收，唯独对长波红光透射率很高</strong>。因此当<strong>青墨 + 品红墨叠印</strong>调配蓝色时，不仅蓝光在穿过两层油墨时被双重削弱变暗，品红墨放过的一部分长波深红光还会残留混入，最终在视觉上呈现出<strong>偏暗的紫蓝色</strong>（同理，品红+黄叠印偏暖朱红，青+黄叠印偏深翠绿）。</li>
  <li><strong>色域（Color Gamut）范围的不对称包含关系</strong>：如下图 (b) 的 CIE 1931 色度图所示，常规印刷 CMYK 的六边形可再现色域整体明显小于屏幕 sRGB 三角形色域——尤其是屏幕高饱和亮蓝、荧光绿与荧光青/品红均落在四色油墨的物理极限之外（跨媒介排版时若直接把鲜艳 RGB 海报转为 CMYK 印刷，超出边界的亮蓝与亮绿就会因色域裁剪而变暗发闷）。</li>
</ul>
${cf('b-cmyk-vs-rgb-fig','ch6-rgb-vs-cmyk-gamut','屏幕 sRGB 理想加色与标准四色印刷（Process CMYK）油墨实测色貌对比（a，注意青+品红叠印呈暗紫蓝色）及 CIE 1931 色度图上的色域范围差异（b）')}
`,'b-cmyk-rgb-discrepancy-disc')}
${quiz('color-filter','将一片理想“品红色（Magenta）”滤光片与一片理想“青色（Cyan）”滤光片叠在一起，让一束白光穿过它们，最终透出来的光是什么颜色？',['红光','绿光','蓝光'],2,'品红滤光片吸收绿光（放行红+蓝），青色滤光片吸收红光（放行绿+蓝）；两片叠在一起先后滤掉了绿光和红光，唯有蓝光能顺利穿过两道关卡！')}
${codeExample('b-batch-rgb-code', {
  title: 'MATLAB 拆解并查看 RGB 图像的三个通道',
  matlab: {
    filename: 'batch_rgb_code_demo.m',
    key: H`pixel = squeeze(I(row, col, :));  % 读取单个像素的 [R; G; B] 三元组
CMY   = 1 - pixel;                % 归一化 [0, 1] 下的理想 CMY 转换`,
    full: H`I = im2double(imread('color_input.png'));
assert(size(I,3) == 3, '请提供三通道 RGB 彩色图像');
titles = {'R 通道（红）', 'G 通道（绿）', 'B 通道（蓝）'};
for c = 1:3
    subplot(1, 3, c);
    imshow(I(:, :, c), [0 1]);
    title(titles{c});
end`
  }
})}
`));

cp('6','2','hsv','色相、饱和度、明度与感知均匀空间','RGB 立方体几何性质 · 双六棱锥形变与截面 · HSV 调色与灰度陷阱 · CIELAB 感知均匀空间',reading(H`
<p data-block-id="b-6204203f8f7e4eab">RGB 非常适合控制显示器灯珠发光，却非常不符合人类日常描述和修改颜色的直觉。试想这样一个需求：<em>“请调出一个偏红一点的暗色，或者只把照片里的主体换一种色调、高光阴影立体感丝毫别动——在 RGB 里你该加多少 R、减多少 G、补多少 B？”</em>因为在 RGB 立方体里，颜色种类与明暗强弱耦合在三个坐标上，动一个通道就会牵一发而动全身。人类描述颜色习惯拆成三个直观维度：<strong>是什么颜色（色相 Hue）？颜色有多纯多艳（饱和度 Saturation）？整体有多亮（强度/明度 Intensity / Value）？</strong></p>

<h2 data-block-id="rev-20261119-rgb-section">1. 从 RGB 立方体的几何性质理解“双六棱锥”形变</h2>
<p data-block-id="rev-20261119-rgb-section-text">把每个像素的三个归一化分量 $(R,G,B)\in[0,1]^3$ 作为三维直角坐标，所有可能的颜色就填满了一个<strong>归一化 RGB 单位立方体</strong>（八个顶点恰好对应黑、白以及红、绿、蓝、黄、青、品红，十二条棱沿各自端点呈连续色彩渐变）：</p>
${cf('b-b014e1b663be4b6a','ch6-rgb-color-cube','归一化 RGB 颜色立方体：八个彩色顶点、十二条线性渐变彩色棱及连接黑 (0,0,0) 与白 (1,1,1) 的灰度体对角线')}
<p data-block-id="b-hsi-props-lead">怎样把方方正正的 RGB 立方体改造成符合人眼直觉的色相环与明暗轴？先看清把立方体沿黑白体对角线竖立起来后的三条核心几何性质：</p>
<ol>
<li data-block-id="b-hsi-step1"><strong>对角线即“黑白灰度轴”</strong>：在归一化 RGB 单位立方体中，连接纯黑顶点 $\mathbf{K}=(0,0,0)$ 到纯白顶点 $\mathbf{W}=(1,1,1)$ 的<strong>体对角线</strong>上，所有点均满足 $R=G=B$，从黑连续无偏色地过渡到白。</li>
</ol>
${cf('b-hsi-fig-gray','hsi-prop-gray','性质 ①：RGB 立方体连接 Black 与 White 的体对角线表示灰度轴（轴上任意点满足 R = G = B）')}
<ol start="2">
<li data-block-id="b-hsi-step2"><strong>轴上位置定“明暗强度”，离轴距离定“饱和度”</strong>：将立方体沿黑白体对角线竖立起来，某颜色点向这根中心灰度轴作投影，<strong>落在轴上的高度位置就表征该颜色的明暗强度（Intensity）</strong>；而<strong>该点到中心灰度轴的垂直距离越远，掺入的灰白成分越少，色彩饱和度（Saturation）就越高</strong>（落在灰度轴上的点饱和度为 $0$）。</li>
</ol>
<div class="image-pair">${cf('b-hsi-fig-intensity','hsi-prop-intensity','性质 ②：颜色点在黑白对角灰度轴上的位置表征明暗强度')}${cf('b-hsi-fig-saturation','hsi-prop-saturation','性质 ③：颜色点到黑白对角灰度轴的距离表征饱和度')}</div>
<ol start="3">
<li data-block-id="b-hsi-step3"><strong>三角形内任意颜色由三顶点线性组合而成</strong>：给定空间中三个已知颜色顶点 $\mathbf{x}, \mathbf{y}, \mathbf{z}$，它们围成的平面三角形内任意一点的颜色，均可表示为三顶点的凸线性插值：</li>
</ol>
${formula('b-hexcone-barycentric-formula',H`\mathbf{c}=\alpha\mathbf{x}+\beta\mathbf{y}+\gamma\mathbf{z},\qquad \alpha+\beta+\gamma=1\quad(\alpha,\beta,\gamma\ge 0)`,'靠近哪个顶点，对应权重就趋近于 1；落在某条边上（如 γ = 0）时退化为两端点颜色的线性渐变。')}
${cf('b-hsi-fig-triangle','hsi-prop-triangle','性质 ④：三角形内任意颜色均可表示为三个顶点颜色的线性组合 αx + βy + γz')}
<p data-block-id="b-hue-sweep-bridge">现在观察连接六个纯色顶点的<strong>六条彩色棱</strong>（$\text{Red}\to\text{Yellow}\to\text{Green}\to\text{Cyan}\to\text{Blue}\to\text{Magenta}\to\text{Red}$）：让一个动点沿这圈彩色棱连续游走，并实时用三点插值将它与顶端 $\text{White}$、底端 $\text{Black}$ 围成的<strong>同色相三角形</strong>填满颜色——动点绕轴走完一圈，这片半平面三角形便扫遍了全部色相。</p>
<p data-block-id="b-hexcone-flatten-explain">进一步顺着黑白主轴俯视 RGB 立方体，红、黄、绿、青、蓝、品红六个纯色顶点在圆周方向上原本就每隔 $60^\circ$ 均匀排成一圈，只不过在原始立方体中高低交错、不在同一水平面上。保持底端纯黑 $\mathbf{K}$ 与顶端纯白 $\mathbf{W}$ 不动，<strong>将六个纯色顶点沿平行于灰度轴的方向拉平到同一个水平赤道平面上</strong>，六个纯色顶点便围成水平正六边形，整体结构连续形变为上下对称的<strong>双六棱锥（Double Hex-Cone）</strong>：</p>
`)+lab('rgb-section-lab','同色相三角形扫描与双六棱锥连续形变','观察动点沿六条彩色边连续游走并渲染同色相三角形；拖动“形变进度 t”（或点击“播放形变动画”）将高低交错的六个纯色顶点逐步拉平为正六边形（按住画面可旋转视角）。')+reading(H`
<p data-block-id="b-hexcone-slice-intro">形变为双六棱锥后，任取垂直于黑白主轴的平面横截锥体，切出的截面都是由中心灰点与外周六顶点围成的正六边形：绕中心旋转的角度即<strong>色相 $H\in[0^\circ,360^\circ)$</strong>，离中心灰点的径向比例即<strong>饱和度 $S$</strong>，截面所在的轴向高度则决定明暗：</p>
`)+lab('hexcone-slice-lab','HSI锥体','拖动“轴向截面位置 s/h”上下移动水平切面，对照左侧三维截锥与右侧截面正视图随高度变化的明暗及饱和度范围。')+reading(H`
<p data-block-id="b-hsi-to-hsv-note">需要提示读者的是：<strong>我们上面从灰度对角轴与双六棱锥推导出的几何模型对应的是 HSI，而在实际图像处理软件与工程编程中更常用的是 HSV</strong>。虽然强度 $I$ 与明度 $V$ 的定义公式有所差异，但它们<strong>都可以直观理解为图像的明暗程度</strong>；在 MATLAB 中有现成的 <code>rgb2hsv</code> 与 <code>hsv2rgb</code> 函数，在 Python 中也可直接调用 <code>skimage.color.rgb2hsv</code>（或 OpenCV 的 <code>cv2.cvtColor</code>）。</p>
${disclosure('扩展阅读：HSI、HSV（HSB）与 HSL（HLS）的区别辨析',H`<p data-block-id="b-1af1dfd955d243b9">日常软件与文献中常见的 <strong>HSV 与 HSB 完全是同一模型</strong>（Value = Brightness），<strong>HSL 与 HLS 也只是字母顺序不同</strong>。设归一化像素三通道的最大值为 $M=\max(R,G,B)$、最小值为 $m=\min(R,G,B)$，三者的色相 $H$ 角度一致，核心差别仅在于“明暗分量”的选取：$I_{\mathrm{HSI}}=(R+G+B)/3$（三通道均值，纯红 $(1,0,0)$ 的强度为 $1/3$），$L_{\mathrm{HSL}}=(M+m)/2$（双六棱锥高度，纯红位于赤道中截面 $L=0.5$，顶端 $L=1$ 退化为唯一纯白点），而工程最常用的 $V_{\mathrm{HSV}}=M$（把纯白压回顶面中心构成单六棱锥，纯红 $(1,0,0)$ 与纯白 $(1,1,1)$ 同处顶面 $V=1$，饱和度简洁定义为 $S=(M-m)/M$）。</p>`,'b-hsi-hsv-hsl-diff')}

<h2 data-block-id="b-3a167b801a5f4884">2. 图像调色实战与“灰色附近的色相陷阱”</h2>
<p data-block-id="rev-20261108-hsv-start">把彩色图像用 <code>rgb2hsv</code> 转入 HSV 空间后，原本在 RGB 里棘手的调色需求就变成了独立调节单通道的小事：只改 $H$ 整体变换色调，只拉 $S$ 控制浓淡鲜艳度，只调 $V$ 改变明暗！</p>
${lab('hsv-lab','HSV 三分量独立调色','切换金鱼图、双鹦鹉标准测试图与彩虹热气球图，分别拖动色相偏移、饱和度与明度滑块观察色彩变化（点击左图可读取像素 RGB 与 HSV 值）。')}
<p data-block-id="b-a1abe3d88bae42b1">不过在做局部调色（例如“只把风景照里的蓝天调得更浓”）时，必须警惕<strong>灰色附近的色相失稳现象</strong>。先观察下方同一张蓝天建筑照片拆解出的 H、S、V 三个通道灰度图：右下角的 <strong>V（明度）通道层次平滑干净</strong>，而右上角的 <strong>H（色相）通道在灰白云层、建筑阴影与水面等低饱和度区域（左下图 S 接近全黑处）却布满了剧烈跳变的刺眼杂斑！</strong>原因就在于当像素接近黑、白、灰（$R\approx G\approx B$，紧贴截面中心灰点，$S\to 0$）时，色相公式分母 $M-m\to 0$；哪怕传感器只有一两个灰阶的微弱噪声抖动，算出的色相角也会大幅乱跳。因此做按色相选色时，<strong>必须同时要求饱和度 $S$ 高于一定门限</strong>以屏蔽近灰区域：</p>
<div class="image-pair">${cf('b-hsv-sky-raw','iq-sky','蓝天建筑彩色原图')}${cf('b-hsv-sky-h','hsv-sky-h','H（色相）通道：灰白云层、建筑与水面等近灰区域出现大片杂乱跳变块')}</div>
<div class="image-pair">${cf('b-hsv-sky-s','hsv-sky-s','S（饱和度）通道：蓝天与草地较亮，灰云与白墙处饱和度趋近于 0')}${cf('b-hsv-sky-v','hsv-sky-v','V（明度）通道：全图明暗层次平滑自然，无杂斑伪影')}</div>
${lab('hsv-selective-lab','按色相局部选色与近灰区饱和度门限','在蓝天建筑图上点击天空选取目标色相；对比正常门限与把“最低饱和度门限”拉回 0 时灰白云层和墙面上冒出的误选杂斑。')}
${quiz('hsv-gray','对于一个纯灰色像素（R = G = B = 128，即饱和度 S = 0），如果在 HSV 空间只改变它的色相 H 而不改变 S 和 V，再转回 RGB 后它的颜色会怎样？',['变成对应色相的鲜艳彩色','依然保持原来的纯灰色 (128, 128, 128) 不变','变成纯黑色'],1,'饱和度 S = 0 意味着该点正好落在中心灰度轴上（到轴距离为 0），绕轴旋转任意角度仍在原地，转回 RGB 三个通道依然全等于 V。')}
${codeExample('b-batch-hsv-code', {
  kind: 'library',
  title: 'MATLAB 在 HSV 空间单独调整图像饱和度',
  matlab: {
    filename: 'batch_hsv_code_demo.m',
    key: H`HSV = rgb2hsv(I);
HSV(:, :, 2) = min(1, 1.4 * HSV(:, :, 2)); % 仅将第2通道（饱和度 S）提升 1.4 倍并限幅
J = hsv2rgb(HSV);`,
    full: H`I = im2double(imread('color_input.png'));
assert(size(I,3) == 3, '请提供三通道 RGB 图像');
HSV = rgb2hsv(I);
HSV(:, :, 2) = 0.5 * HSV(:, :, 2);         % 降低一半饱和度
J = hsv2rgb(HSV);
imshowpair(I, J, 'montage'); title('原图 vs. 饱和度减半结果');`
  }
})}

<h2 data-block-id="b-batch-lab-distance-heading">3. 设备无关与感知均匀的颜色标尺：CIE 1931 XYZ 与 CIELAB（$L^*a^*b^*$）</h2>
<p data-block-id="b-cd1ffe10581748ce">无论是 RGB、CMYK 还是由 RGB 直接换算出的 HSV，在严谨的色彩度量中都有两处局限：第一，它们都是<strong>设备相关的（Device-Dependent）</strong>——同样写着 <code>RGB = (255, 0, 0)</code>，在普通办公显示器和广色域专业屏上发出的红光物理纯度并不相同；第二，它们在<strong>人眼感知上是不均匀的</strong>——在深蓝或高亮绿区域移动 $50$ 个 RGB 欧氏距离单位，人眼觉得两块颜色几乎一样；而在青灰或蓝绿交界处移动完全相同的 $50$ 个 RGB 单位，人眼却觉得判若两色！</p>
${cf('b-108a4c1ea766488b','C6-059-00','CIELAB（L*a*b*）三维色彩空间示意：垂直轴为感知明度 L*，水平面为绿–红轴 a* 与蓝–黄轴 b*')}
<p data-block-id="b-batch-lab-distance">为此，国际照明委员会（CIE）先后建立了覆盖人类全部可见色域的<strong>CIE 1931 XYZ 标准色度系统</strong>，并在此基础上经非线性立方根变换设计出了<strong>CIELAB（简称 $L^*a^*b^*$）色彩空间</strong>：</p>
<ul>
<li data-block-id="b-lab-axes"><strong>三个正交坐标的视觉意义</strong>：$L^*\in[0, 100]$ 表示符合人眼非线性亮暗响应的<strong>感知明度（Lightness）</strong>；$a^*$ 表示从<strong>绿（负）到红（正）</strong>的对立色轴；$b^*$ 表示从<strong>蓝（负）到黄（正）</strong>的对立色轴。</li>
<li data-block-id="b-lab-uniform"><strong>核心优势（感知均匀性与色差公式 $\Delta E^*_{ab}$）</strong>：CIELAB 的设计目标是让<strong>空间中任意位置、任意方向上相等的几何欧氏距离 $\Delta E^*_{ab}=\sqrt{(\Delta L^*)^2+(\Delta a^*)^2+(\Delta b^*)^2}$，对应人眼近似相等的颜色差异感受</strong>。在下方测试中对比两组颜色对的 RGB 欧氏距离与 CIELAB 欧氏距离，即可直观体会什么是“感知均匀性”：</li>
</ul>
${lab('cielab-uniformity-lab','感知均匀性测试：对比颜色对在 RGB 与 CIELAB 空间中的欧氏距离','默认展示两组 RGB 欧氏距离完全相同（ΔRGB = 50.0）的颜色对：观察哪一组人眼看几乎没变、哪一组色差显著，并对照它们各自的 CIELAB 距离 ΔE*ab；也可切换其他预设案例对比。')}
${codeExample('b-batch-lab-code', {
  kind: 'library',
  title: 'MATLAB 在 CIELAB 空间计算色差或单独提升感知明度 L*',
  matlab: {
    filename: 'batch_lab_code_demo.m',
    key: H`Lab = rgb2lab(I);                          % 默认按 sRGB 标准转入 CIELAB
Lab(:, :, 1) = min(100, Lab(:, :, 1) + 10); % 仅将明度 L*（范围 0~100）增加 10
J = min(1, max(0, lab2rgb(Lab)));`,
    full: H`I = im2double(imread('color_input.png'));
assert(size(I,3) == 3, '请提供三通道 RGB 图像');
Lab = rgb2lab(I);
Lab(:, :, 1) = min(100, Lab(:, :, 1) + 10);
J = min(1, max(0, lab2rgb(Lab)));
imshowpair(I, J, 'montage'); title('原图 vs. CIELAB 明度提升结果');`
  }
})}
${disclosure('为什么CIELAB采用“红-绿”、“黄-蓝”轴？',H`
<p data-block-id="b-ch6-opponent-p1">细心的读者可能会好奇：6.1 节明明讲过人眼视网膜只有红敏（L）、绿敏（M）、蓝敏（S）三种视锥细胞（Young–Helmholtz 三原色理论），为什么到了 CIELAB 空间，色度平面却变成了<strong>“红–绿（$a^*$）”与“黄–蓝（$b^*$）”两条正交对立轴</strong>？这并非人为拼凑的数学巧合，而是直接根植于人类视觉通路的<strong>拮抗过程理论（Opponent-Process Theory）</strong>。早在 1878 年，德国生理学家 Ewald Hering 就从视觉体验中发现了一个耐人寻味的现象：人类可以轻易感知到“偏黄的红（橙）”“偏蓝的绿（青）”，却<strong>从来没有人见过所谓“偏绿的红”或“偏蓝的黄”</strong>；而且长时间注视红色后移开视线会看到绿色的负后像，注视黄色则会看到蓝色负后像——这表明红与绿、黄与蓝在神经层面是成对互斥的。</p>
<p data-block-id="b-ch6-opponent-p2">20 世纪中叶的定量心理物理学与灵长类单细胞电生理实验最终将“三原色”与“四色拮抗”统一为精巧的<strong>视觉两阶段编码模型</strong>：第一阶段由视网膜视锥细胞按 $(L, M, S)$ 三通道吸收光子；紧接着在视网膜双极细胞、神经节细胞通往丘脑<strong>外侧膝状体（LGN）</strong>的第二阶段，神经元立刻对三类视锥信号做线性加减重组，转化为三条近乎正交的信号通路：</p>
<ul data-block-id="b-ch6-opponent-list">
  <li><strong>明暗无彩色通道（$L + M$）</strong>：汇总长波与中波视锥的总响应，编码整体明暗细节（对应 CIELAB 的 <strong>$L^*$ 轴</strong>）；</li>
  <li><strong>红–绿拮抗通道（$L - M$）</strong>：对长波与中波视锥做差分——红光使该类神经元兴奋（放电频率升高）、绿光使其抑制（放电频率低于基线），同一神经元不可能既兴奋又抑制，因而不存在“红绿共存色”（对应 CIELAB 的 <strong>$a^*$ 轴</strong>）；</li>
  <li><strong>黄–蓝拮抗通道（$(L + M) - S$）</strong>：将长、中波视锥之和（黄光激活）与短波蓝敏视锥做差分，形成黄与蓝的正负拮抗（对应 CIELAB 的 <strong>$b^*$ 轴</strong>）。</li>
</ul>
<p data-block-id="b-ch6-opponent-refs">从信息论角度看，6.1 节展示过 $L$ 与 $M$ 视锥的光谱吸收曲线大幅重叠（原始通道相关系数高达 $0.85$ 以上）；通过 $(L+M)$ 与 $(L-M)$ 的正交加减变换，视觉神经系统在把图像送入大脑皮层之前就完成了<strong>统计去相关（近似主成分变换）</strong>，用有限的视神经带宽高效传输色彩信息。延伸参考文献：<br>
1. Hurvich, L. M., &amp; Jameson, D. (1957). An opponent-process theory of color vision. <em>Psychological Review</em>, 64(6), 384–404.（以定量色相抵消实验奠定现代拮抗色视觉模型）<br>
2. De Valois, R. L., Abramov, I., &amp; Jacobs, G. H. (1966). Analysis of response patterns of LGN cells. <em>Journal of the Optical Society of America</em>, 56(7), 966–977.（首次在灵长类外侧膝状体 LGN 记录到红–绿、黄–蓝光谱拮抗神经元电信号）<br>
3. Wandell, B. A. (1995). <em>Foundations of Vision</em>. Sinauer Associates.（视觉科学经典专著，第 4、9 章系统论述视锥采样至拮抗通道的神经编码与去相关原理）</p>
`,'b-ch6-opponent-vision-disc')}
`));

cp('6','3','color-space','彩色图像处理的通道策略','分通道处理与 V 通道处理的异同 · 模糊、锐化、线性提亮与直方图均衡化对比',reading(H`
<h2 data-block-id="b-7347475d7a7844e9">揭晓本章开篇悬念：RGB 三通道分别处理 vs. 仅对亮度 V 通道处理</h2>
<p data-block-id="rev-20261108-color-space-start">现在我们正式回答 6.1 节开篇留下的挑战问题：<strong>把前三章学过的灰度图像处理操作搬到彩色图像上，“对 R、G、B 三个通道分别独立做三次”与“转到 HSV 空间只对明度 V 通道做一次（保持 H、S 不变）”，结果究竟差多少？</strong></p>
<p data-block-id="b-5518c8469f7c479c">不妨拿四类最典型的操作——<strong>均值模糊（平滑）、拉普拉斯锐化、线性提亮（数值 $\times 1.3$）与直方图均衡化</strong>——放在同一幅彩色油画上逐一检验。先在下方实验中依次切换这四项实验，观察中间“RGB 三通道分别处理”与右侧“仅对 HSV 的 V 通道处理”在哪些实验里几乎一模一样，又在哪一项实验里分道扬镳：</p>
${lab('color-processing-lab','RGB逐通道处理 vs. 仅对HSV的V通道处理','依次尝试不同的处理算法，比较两套方案的差异。')}
<p data-block-id="b-eefd2be230aa4155">实验结果揭示了一条极其清晰的规律——<strong>在绝大多数常规线性增强中，逐通道处理与 V 通道处理的视觉差异微乎其微，唯独“直方图均衡化”是个巨大的例外！</strong>我们可以逐一拆解背后的数学原因：</p>
<ul>
<li data-block-id="b-color-proc-linear"><strong>均值模糊、拉普拉斯锐化与数值 $\times 1.3$ 为何高度接近？</strong>在 HSV 模型中，$[R,G,B]$ 与明度 $V$ 满足正齐次比例关系：只要未触及 $255$ 溢出截断，将三通道同时乘以 $1.3$ 与仅将 $V$ 乘以 $1.3$ <strong>在数学上完全等价</strong>（$R:G:B$ 比值丝毫未变）；同样，对 R、G、B 套用<strong>完全相同的线性空间平滑核或拉普拉斯锐化核</strong>时，邻域加权规则一致，除极少数高对比度色块交界或超界截断像素外，局部通道比例大体得以保持，肉眼几乎看不出区别。</li>
<li data-block-id="b-color-proc-histeq"><strong>直方图均衡化为何在逐通道下严重偏色？</strong>因为一张彩色照片的 R、G、B 三个通道拥有<strong>截然不同的灰度直方图</strong>（例如蓝天白云多的画面里 B 通道偏亮，草地阴影多的画面里 R、B 分布迥异）！对三个通道分别做均衡化，等于根据三条完全不同的累计分布函数（CDF）生成<strong>三条各自为政的非线性拉伸曲线</strong>，强行把像素原有的 $R:G:B$ 比例拧歪，导致云层泛黄、草地阴影变成刺眼的紫蓝色。相反，<strong>先用 <code>rgb2hsv</code> 转入 HSV 空间，只对明度 $V$ 通道做一次直方图均衡化，原封不动保留色相 $H$ 与饱和度 $S$，再转回 RGB</strong>，就能在大幅拉开暗部与层次对比度的同时稳稳守住自然色彩！</li>
</ul>
${codeExample('b-batch-coloreq-code', {
  kind: 'library',
  title: 'MATLAB 彩色图像直方图均衡化的正确姿势（仅处理 V 通道）',
  matlab: {
    filename: 'batch_coloreq_code_demo.m',
    key: H`HSV = rgb2hsv(I);                        % I 为 uint8 或 [0,1] 彩色图像
HSV(:, :, 3) = histeq(HSV(:, :, 3));     % 仅对第 3 通道（明度 V）做直方图均衡化
J = hsv2rgb(HSV);`,
    full: H`I = imread('example_color.jpg');

% 1. 错误示范：对 R, G, B 三通道分别独立做直方图均衡化（易产生明显偏色）
J_rgb = zeros(size(I), 'uint8');
for c = 1:3
    J_rgb(:, :, c) = histeq(I(:, :, c));
end

% 2. 推荐做法：转到 HSV 空间，仅对明度通道 V 做直方图均衡化
HSV = rgb2hsv(I);
HSV(:, :, 3) = histeq(HSV(:, :, 3));
J_hsv = im2uint8(hsv2rgb(HSV));

subplot(1, 3, 1); imshow(I);     title('原始彩色图像');
subplot(1, 3, 2); imshow(J_rgb); title('RGB 逐通道均衡化（偏色）');
subplot(1, 3, 3); imshow(J_hsv); title('仅 V 通道均衡化（色调自然）');`
  }
})}
${disclosure('扩展阅读：色彩恒常性与相机自动白平衡',H`
<p data-block-id="b-ch6-awb-p1">本节刚看到“对 R、G、B 施加不同比例缩放会改变画面色调”——但在相机成像流水线（ISP）中，我们却要<strong>主动利用三通道独立增益缩放来纠正光源色偏</strong>！回忆 6.1 节的颜色物理成因：传感器收到的光等于光源光谱乘以物体反射率。同样一张白纸，在傍晚暖黄钨丝灯下红光充沛、蓝光稀少，相机忠实记录下的像素明显偏橘黄；而人眼大脑凭借<strong>色彩恒常性（Color Constancy，也是 Land 提出 Retinex 理论的出发点）</strong>会自动滤除环境光色温，依然认出它是白纸。</p>
<p data-block-id="b-ch6-awb-p2">为了让照片还原人眼所见的纯正色彩，相机<strong>自动白平衡（Auto White Balance, AWB）</strong>最经典的两类无监督估计算法只需几行通道缩放即可实现：① <strong>灰度世界假设（Gray World）</strong>：假设色彩丰富的自然场景在全图平均后应接近中性灰（$\bar{R}=\bar{G}=\bar{B}=m$），直接给三通道分别乘以增益 $k_c = m / \bar{I}_c$ 拉齐均值；② <strong>完美反射体假设（White Patch）</strong>：假设画面中最亮的前 $1\%$ 高光点（如云朵、白衣或镜面高光）代表光源本身的真实白点 $(R_{\max}, G_{\max}, B_{\max})$，按 $k_c = 1 / I_{c,\max}$ 将高光拉回纯白：</p>
${cf('b-ch6-awb-fig','ch6-white-balance','暖色温光源下的偏色油画图像与灰度世界假设（Gray World）、完美反射体假设（White Patch）自动白平衡校正效果对比')}
${codeExample('b-ch6-awb-code', {
  title: '灰度世界法与完美反射体法自动白平衡校正示意',
  matlab: {
    filename: 'auto_white_balance_demo.m',
    key: H`I = im2double(imread('warm_cast.jpg'));
% 方法 1：灰度世界假设（Gray World，拉齐三通道全图均值）
mu = squeeze(mean(mean(I, 1), 2));           % 3×1 各通道均值 [R̄; Ḡ; B̄]
I_gw = min(max(I .* reshape(mean(mu) ./ mu, 1, 1, 3), 0), 1);

% 方法 2：完美反射体假设（White Patch，以各通道 99% 分位高光作为参考白点）
wp = [prctile(reshape(I(:,:,1),[],1),99); prctile(reshape(I(:,:,2),[],1),99); prctile(reshape(I(:,:,3),[],1),99)];
I_wp = min(max(I ./ reshape(wp, 1, 1, 3), 0), 1);`,
    full: H`clear; close all;
I = im2double(imread('input.png'));

% 1. 灰度世界法 (Gray World)
mu = squeeze(mean(mean(I, 1), 2));
gains_gw = mean(mu) ./ max(mu, 1e-6);
I_gw = min(max(I .* reshape(gains_gw, 1, 1, 3), 0), 1);

% 2. 完美反射体法 (White Patch, 取 99% 高光分位数防过曝坏点)
wp = zeros(3, 1);
for c = 1:3
    ch = I(:, :, c);
    wp(c) = prctile(ch(:), 99);
end
I_wp = min(max(I ./ reshape(max(wp, 1e-6), 1, 1, 3), 0), 1);

subplot(1,3,1); imshow(I);    title('偏色输入图像');
subplot(1,3,2); imshow(I_gw); title('灰度世界白平衡');
subplot(1,3,3); imshow(I_wp); title('完美反射体白平衡');`
  },
  python: {
    filename: 'auto_white_balance_demo.py',
    env: '依赖 numpy、pillow：pip install numpy pillow',
    key: H`# 方法 1：灰度世界假设（Gray World）
mu = I.mean(axis=(0, 1), keepdims=True)      # (1, 1, 3) 三通道均值
I_gw = np.clip(I * (mu.mean() / np.maximum(mu, 1e-6)), 0.0, 1.0)

# 方法 2：完美反射体假设（White Patch，取 99% 分位高光）
wp = np.percentile(I, 99, axis=(0, 1), keepdims=True)
I_wp = np.clip(I / np.maximum(wp, 1e-6), 0.0, 1.0)`,
    full: H`import numpy as np
from PIL import Image

I = np.asarray(Image.open('input.png').convert('RGB'), dtype=np.float64) / 255.0

mu = I.mean(axis=(0, 1), keepdims=True)
I_gw = np.clip(I * (mu.mean() / np.maximum(mu, 1e-6)), 0.0, 1.0)

wp = np.percentile(I, 99, axis=(0, 1), keepdims=True)
I_wp = np.clip(I / np.maximum(wp, 1e-6), 0.0, 1.0)
print("Gray-World RGB gains:", np.round((mu.mean() / mu).ravel(), 3))
print("White-Patch RGB gains:", np.round((1.0 / wp).ravel(), 3))`
  }
})}
<p data-block-id="b-ch6-awb-presets">顺便一提：大家在单反或手机专业模式里常见的<strong>“晴天 / 日光（约 5200K）”、“阴天 / 阴影（6000K～7000K）”、“白炽灯 / 钨丝灯（约 3200K）”</strong>等手动白平衡预设，本质原理与上面的自动白平衡完全同源——<strong>底层执行的都是对 R、G、B 三通道乘上一组补偿增益 $[k_R,\, k_G,\, k_B]$！</strong>区别仅在于“增益怎么来”：手动预设是直接查表调用出厂针对该已知色温光源标定好的<strong>固定通道增益</strong>（例如白炽灯模式固定大幅拉高蓝通道增益、压低红通道；阴天模式光线偏冷蓝，则固定适度提高红通道增益），优点是在拍摄满山红叶或蔚蓝大海等单色大场景时不会被画面内容“带偏”；而自动白平衡（AWB）则是在未知当前环境光色温时，由算法从像素统计中实时反推出这组通道增益。</p>
`,'b-ch6-awb-disclosure')}
`));

cp('6','4','pseudocolor','伪彩色与结果叠加','灰度切片与离散标签着色 · 连续色表查表映射 · 半透明热力图叠加',reading(H`
<p data-block-id="b-41f0a4e9a673420b">本章前面讨论的都是生来就有三个通道的真彩色照片；可在医学 CT/X 光、红外热成像、气象雷达反射率、行李安检以及深度学习病灶预测中，传感器或模型输出的原本只是一张<strong>单通道标量灰度图</strong>。为什么要特意把一张黑白灰度图涂成五颜六色？从人眼视觉特性来看：<strong>面对黑白灰阶时，人眼同时只能分辨出约二十几种灰度层次；而一旦换成不同色相与亮度的组合，人眼却能轻松辨别成千上万种细微差异！</strong>不妨先在下方方格中测测自己的眼力：</p>
${lab('gray-vs-lut-grid-lab','眼力小测试：你能从左图数出几种不同的灰？','切换 4×4、6×6 或 8×8 网格（各格填有相同或细微不同的灰度值），先凭肉眼分辨左图有几种灰、哪些格子灰度相同，再对照右侧经随机但固定的 256 色查找表（LUT）着色后的结果（点击任一格可高亮所有同灰度格子）。')}
<p data-block-id="b-eda6e3896aea4d0f">这种按照预设规则把单通道标量值映射为彩色 RGB 显示以便人类观察解释的技术，就叫做<strong>伪彩色（Pseudocolor，或假彩色）图像处理</strong>。注意它并没有凭空增加新的物理测量通道，只是给原有的标量数据换上了一件更醒目的“彩色外衣”。根据任务不同，主要有两类着色方式：</p>
<ul>
<li data-block-id="b-pseudo-slice"><strong>灰度切片 / 离散标签着色（Intensity Slicing & Label Coloring）</strong>：把灰度范围切成有限几档，每档涂一种醒目纯色（例如把降雨量分成蓝、黄、橙、红四级预警区）；或者在二值连通分量标记（如 <code>bwlabel</code> + <code>label2rgb</code>）后给第 1、2、3 号独立细胞涂上互不相同的区分色——此时颜色只用来区分不同区域或档位，3 号物体的颜色并不比 2 号物体“数值更大”。</li>
<li data-block-id="b-pseudo-cont"><strong>连续色表映射（Colormap Lookup）</strong>：用一张 $256\times 3$ 的平滑渐变颜色查找表（如 MATLAB 默认的 <code>parula</code>、科学可视化推崇的感知均匀色表 <code>viridis</code>，或自定义冷暖色表），让灰度 <code>0~255</code> 逐级查表变成连续过渡的色彩，最适合展示平滑变化的温度场或肿瘤概率场（下图汇总了 MATLAB 与 Python 中常用的代表性色表）。</li>
</ul>
${cf('b-ch6-cmaps-fig','ch6-common-colormaps','MATLAB 与 Python（Matplotlib）常用伪彩色查找表（Colormap）色标对比：左列为亮度单调递增的感知均匀顺序色表，右列为热力、彩虹、正负发散与循环色相色表')}
${cf('b-91123d593ce94e8d','C6-084-01','单通道灰度图与伪彩色可视化效果对照：原本暗淡难辨的层次差异在彩色映射下清晰显现')}
<h2 data-block-id="b-batch-pseudo-lookup">阅读色标与热力图半透明叠加（Overlay）</h2>
<p data-block-id="rev-20261108-pseudocolor-start">阅读和制作科学伪彩色图有一条基本规范：<strong>伪彩色图旁边必须附上明确标出数值上下限的色标条（Colorbar）</strong>。假如两幅温度场一幅按 <code>0~50℃</code> 拉伸套用色表，另一幅按 <code>0~100℃</code> 套用同一张色表，那么色标正中间同一种绿色在前者代表 <code>25℃</code>，在后者却代表 <code>50℃</code>；要横向对比多幅实验结果，务必锁定统一的数值映射范围！</p>
<p data-block-id="b-ba36d42259b744fa">在病理分析或目标检测（例如将像素级病灶预测概率 $p\in[0,1]$ 可视化在组织切片底图上）中，如果只看纯伪彩色热图，医生就看不清底下对应的细胞组织结构了。此时只需调用 3-1.5 节学过的<strong>线性加权混合公式</strong>，将伪彩色图 $P(x,y)$ 按透明度权重 $\alpha$ 叠回灰度（或原彩色）底图 $I(x,y)$ 上，就能一眼兼顾“病灶概率有多高”与“长在哪个解剖结构上”：</p>
${formula('b-d3782d6d392046db',H`C(x,y)=(1-\alpha)\,I(x,y)+\alpha\,P(x,y),\qquad 0\le\alpha\le 1`,'α = 0 时显示原始底图，α = 1 时显示纯伪彩色图，α = 0.4 ~ 0.6 时兼顾解剖底图纹理与彩色高亮。')}
${lab('pseudocolor-lab','伪彩色编码切换与半透明热图叠加实验','切换头部医学影像与米粒原图，对比“连续色表”与“四档离散切片”的视觉效果；拖动叠加权重 α 观察彩色热图与解剖底图的融合，点击左图任意位置可读取原灰度与映射后的 RGB 值。')}
${codeExample('b-batch-pseudo-code', {
  kind: 'library',
  title: 'MATLAB 查表生成伪彩色并以权重 α 叠加回原图',
  matlab: {
    filename: 'batch_pseudo_code_demo.m',
    key: H`map = parula(256);                                  % 生成 256×3 连续色表
P   = ind2rgb(uint8(round(255 * I)), map);          % 按灰度级查表转为 RGB 伪彩色图
alpha = 0.6;
J   = (1 - alpha) * repmat(I, 1, 1, 3) + alpha * P; % 与三通道化的原灰度底图线性叠加`,
    full: H`clear; close all;
file = 'gray_input.png';
I = im2double(imread(file));
if size(I,3) == 3, I = rgb2gray(I); end

map = parula(256);
P   = ind2rgb(uint8(round(255 * I)), map);
alpha = 0.6;
J   = (1 - alpha) * repmat(I, 1, 1, 3) + alpha * P;

subplot(1,3,1); imshow(I, [0 1]); title('原始单通道灰度图');
subplot(1,3,2); imshow(P);        title('纯伪彩色映射 (α = 1)');
subplot(1,3,3); imshow(J);        title('半透明叠加结果 (α = 0.6)');`
  }
})}
`));

cp('6','5','image-dehazing','图像去雾 *','早期对比度增强与 Retinex · 大气散射与偏振探索 · 暗通道等彩色先验与深度学习去雾',reading(H`
<p data-block-id="b-ch6-5-hook">在户外风光摄影、卫星遥感与智能驾驶视觉感知中，<strong>雾与霾（Haze / Fog）</strong>是最常遇到的画质杀手之一。正如 <a href="#color-models">6.1 节</a>在讨论波长散射时提到的，空气中直径接近或大于可见光波长的水滴与气溶胶微粒会发生对红、绿、蓝各波段近似均等的<strong>米氏散射（Mie Scattering）</strong>，相当于在景物与相机之间拉起了一道灰白色的光幕：放在 RGB 空间看，红、绿、蓝三通道的底色被白雾同步垫高；放在 <a href="#hsv">6.2 节</a>的 HSV 空间看，则是<strong>明度 $V$ 虚高、饱和度 $S$ 急剧跌落</strong>，原本翠绿的山林与鲜艳的建筑全都变得灰蒙寡淡。既然雾天图像的核心表征是反差变小、色彩变淡，我们能不能直接拿 <a href="#color-space">6.3 节</a>刚学过的彩色增强手段把雾去掉？本节就沿着“早期色彩增强 $\to$ 大气物理建模 $\to$ 单幅彩色统计先验 $\to$ 深度学习去雾”的四代技术演进，完整剖析这一经典的彩色图像综合课题。</p>

<h2 data-block-id="b-ch6-5-early-h2">1. 早期非物理模型路线：局部对比度增强与 Retinex 色彩恒常性</h2>
<p data-block-id="b-ch6-5-early-p1">在明确引入大气散射方程之前，早期工程界主要从<strong>“改善人眼主观对比度与色彩鲜艳度”</strong>的角度出发处理雾天图像，最具代表性的是以下两条路线：</p>
<ul>
  <li data-block-id="b-ch6-5-early-clahe"><strong>空间对比度增强（明度通道直方图均衡化 / CLAHE）</strong>：遵循 <a href="#color-space">6.3 节</a>“锁定色相防偏色”的原则，将有雾图像转换到 HSV 或 CIELAB 空间，对明度通道 $V$（或 $L^*$）执行局部限制对比度直方图均衡化（<a href="#histogram">3-1.3 节</a> CLAHE）。这种方法计算极快，面对<strong>厚度处处接近的均匀薄雾</strong>能迅速拉开局部反差；但它的根本缺陷是<strong>完全无视“雾浓度随景物距离递增”的空间规律</strong>——在同一幅远近交错的风景照里，近景本就清晰，拉伸后容易局部对比过强，而远景浓雾笼罩的灰白底色并未被真正剥除，饱和度依然低下（下图 b）。</li>
  <li data-block-id="b-ch6-5-early-retinex"><strong>Retinex 理论与多尺度色彩恢复（MSR / MSRCR）</strong>：Land 与 McCann（1971）提出的 Retinex（视网膜 Retina + 大脑皮层 Cortex）理论借鉴了 <a href="#color-space">6.3 节</a>提到的<strong>人类视觉色彩恒常性</strong>，将观测图像建模为“低频缓变的环境照明 $L(x,y)$”与“承载物体固有细节的高频反射率 $R(x,y)$”的逐点乘积 $I^c(x,y)=L^c(x,y)\cdot R^c(x,y)$。Jobson 等人（1997）在此基础上发展出<strong>带色彩恢复的多尺度 Retinex（MSRCR）</strong>：在对数域用多个尺度的高斯平滑图估出低频环境光并相减 $\sum_k w_k[\ln I^c - \ln(G_{\sigma_k}*I^c)]$，再乘上三通道比例色彩恢复因子。然而，<strong>雾霾并不是单纯套在物体表面的乘性照明，而是“景物光随距离衰减”与“加性灰白环境光”的混合</strong>——强行按对数乘性模型剥离低频，往往会把远方大片白雾压成发闷的灰暗色调，并在山脊与天空的跳变交界处泛出明显的大尺度光晕与偏色（下图 c）。</li>
</ul>
<figure data-block-id="b-ch6-5-early-fig" class="reading-figure"><img data-asset="ch6-dehaze-early-vs-phys" alt="实拍层叠山林浓雾图像在 HSV 明度 CLAHE、多尺度 Retinex (MSRCR) 与大气散射物理模型（DCP）下的去雾对比"><figcaption>非物理增强路线与大气散射物理路线在含景深梯度浓雾实拍图上的对比：(a) 原始雾天山林照片（源自 Wikimedia Commons <a href="https://commons.wikimedia.org/wiki/File:Blue_haze_over_wooded_slopes_(Unsplash).jpg" target="_blank" rel="noopener">File:Blue_haze_over_wooded_slopes_(Unsplash).jpg</a>，CC0 公有领域）；(b) 仅增强 HSV 明度通道的 CLAHE；(c) 多尺度色彩恢复 MSRCR；(d) 基于大气散射物理模型的暗通道去雾</figcaption></figure>

<h2 data-block-id="b-ch6-5-model-h2">2. 大气散射物理模型与早期偏振 / 多图去雾探索</h2>
<p data-block-id="b-ch6-5-scatter-p1">要像上图 (d) 那样让近处不过曝、远处深锁在雾里的层叠山林自然重现翠绿本色，就必须回到光线穿过雾霾介质的真实物理规律。大气光学与计算机视觉（McCartney, 1976；Narasimhan &amp; Nayar, 2002）普遍采用 <strong>Koschmieder 大气散射模型</strong>，将相机在像素 $x$ 处接收到的含雾彩色向量 $\mathbf{I}(x) = [I^R(x), I^G(x), I^B(x)]^T$ 分解为两项之和：</p>
${formula('b-ch6-5-scatter-eq',H`\mathbf{I}(x) = \mathbf{J}(x)\,t(x) + \mathbf{A}\bigl(1 - t(x)\bigr),\qquad t(x) = e^{-\beta d(x)}`,'J(x) 为待恢复的清晰无雾景物辐射，A = [Aᴿ, Aᴳ, Aᴮ]ᵀ 为无穷远处全局环境大气光，t(x) ∈ (0, 1] 为介质透射率，β 为大气散射系数，d(x) 为该像素处的景物距离（景深）。')}
<figure data-block-id="b-ch6-5-scatter-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 720 162" style="width:100%;max-width:710px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="雾天大气散射成像物理模型示意图">
    <defs>
      <marker id="dh-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M1 1L9 5L1 9Z" fill="#2c4c45"/>
      </marker>
    </defs>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif">
      <rect x="24" y="54" width="118" height="72" rx="7" fill="#eaf4f0" stroke="#176d67" stroke-width="1.6"/>
      <text x="83" y="82" text-anchor="middle" font-size="13" font-weight="700" fill="#176d67">真实景物辐射 J(x)</text>
      <text x="83" y="103" text-anchor="middle" font-size="11" fill="#3a524b">距离相机景深 d(x)</text>

      <rect x="192" y="24" width="310" height="114" rx="14" fill="#eef2f5" stroke="#94a3b8" stroke-dasharray="5,4" stroke-width="1.4"/>
      <text x="347" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">悬浮雾霾散射介质（散射系数 β，透射率 t(x) = e^(−βd(x))）</text>

      <line x1="142" y1="92" x2="546" y2="92" stroke="#176d67" stroke-width="2.2" marker-end="url(#dh-arr)"/>
      <text x="347" y="82" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">① 直接衰减项：J(x) · t(x)（景物越远残留越弱）</text>

      <text x="347" y="16" text-anchor="middle" font-size="11.5" font-weight="700" fill="#b45309">天空环境光源 A（Airlight）</text>
      <path d="M 275 20 Q 305 118 480 112" fill="none" stroke="#d97706" stroke-width="1.9" marker-end="url(#dh-arr)"/>
      <text x="368" y="128" text-anchor="middle" font-size="11.5" font-weight="600" fill="#b45309">② 大气光混入项：A · (1 − t(x))（白雾幕抬高亮度、冲淡饱和度）</text>

      <rect x="552" y="54" width="144" height="72" rx="7" fill="#fdf6ed" stroke="#b45309" stroke-width="1.6"/>
      <text x="624" y="82" text-anchor="middle" font-size="13" font-weight="700" fill="#8c4a19">相机彩色观测 I(x)</text>
      <text x="624" y="103" text-anchor="middle" font-size="11" fill="#5c4534">J(x)t(x) + A(1 − t(x))</text>
    </g>
  </svg>
  <figcaption>大气散射模型的双重效应：景物固有色光随距离指数衰减，同时视线路径上的悬浮微粒将环境白光散射叠入镜头</figcaption>
</figure>
<p data-block-id="b-ch6-5-underdet">这行方程清晰揭示了雾天退化的几何本质：在 RGB 三维颜色立方体中，每个像素的观测颜色 $\mathbf{I}(x)$ 都是<strong>景物真实颜色 $\mathbf{J}(x)$ 与灰白大气光 $\mathbf{A}$ 按权重 $t(x)$ 和 $1-t(x)$ 做出的凸组合</strong>——距离 $d(x)$ 越远，$t(x)=e^{-\beta d(x)}$ 越趋近于 $0$，像素颜色就被拉得越靠近灰白点 $\mathbf{A}$！从代数上看，<strong>去雾的最终目标是由 $\mathbf{I}(x)$ 解出 $\mathbf{J}(x)$</strong>；可是在每个像素上我们只有 R、G、B 三个观测值，却要同时面对 $\mathbf{J}(x)$（3 个未知分量）、$t(x)$（1 个未知标量）以及全局 $\mathbf{A}$，属于典型的<strong>欠定逆问题</strong>。</p>
<p data-block-id="b-ch6-5-early-phys">在 2008 年以前，研究者普遍认为仅靠单张照片不可能解开这个欠定方程，因此早期物理去雾方法致力于<strong>通过额外光学器材或多次拍摄来补充观测方程</strong>：</p>
<ul>
  <li data-block-id="b-ch6-5-polar"><strong>偏振差分成像去雾</strong>（Schechner, Narasimhan &amp; Nayar, CVPR 2001）：利用大气光学中的一个精妙差异——景物表面反射后再直透进镜头的光 $\mathbf{J}(x)t(x)$ 几乎没有偏振性，而空气微粒散射进镜头的<strong>环境大气光 $\mathbf{A}(1-t(x))$ 具有显著的部分偏振性</strong>。只需在相机镜头前装一片线性偏振滤镜，旋转到散射光最强与最弱的两个正交角度各拍一张照片 $I_\parallel$ 与 $I_\perp$，两图相减就能直接剥离出大气光分布并反推出透射率 $t(x)$！</li>
  <li data-block-id="b-ch6-5-multishot"><strong>同场景多天气条件对比与已知三维地形辅助</strong>（Narasimhan &amp; Nayar, IEEE TPAMI 2003；Kopf et al., <em>Deep Photo</em>, 2008）：或者固定机位在同一场景不同雾浓度的两天拍摄两幅照片，利用两幅图中景物固有反照率 $\mathbf{J}(x)$ 不变、仅散射系数 $\beta_1 \ne \beta_2$ 改变来联立消元；或者将照片与卫星数字高程三维地形模型精确配准，直接读取景深 $d(x)$。</li>
</ul>
<p data-block-id="b-ch6-5-prior-bridge">上述物理方法严密可靠，但在绝大多数日常拍摄与车载实时感知中，我们既没有偏振双图，也不可能让相机原地等两天不同天气——<strong>面对随手拍下的单张普通 RGB 彩色照片，唯一的突破口就是向自然彩色图像自身的统计规律要约束条件！</strong></p>

<h2 data-block-id="b-ch6-5-dcp-h2">3. 单幅彩色统计先验：暗通道先验（DCP）与导向滤波去光晕</h2>
<p data-block-id="b-ch6-5-dcp-p1">在正式引入先验之前，先对任意一幅 RGB 彩色图像 $\mathbf{F}$ 定义它的<strong>暗通道（Dark Channel）算子</strong>：取以像素 $x$ 为中心的局部方形窗口 $\Omega(x)$（例如 $15\times 15$ 邻域），先在每个像素内部取 R、G、B 三个颜色分量的最小值，再在窗口 $\Omega(x)$ 内做一次 <a href="#order-smoothing">3-2.4 节</a>学过的<strong>空间局部最小值滤波</strong>，即 $F^{\mathrm{dark}}(x) = \min_{y\in\Omega(x)}\!\bigl(\min_{c\in\{R,G,B\}} F^c(y)\bigr)$。阅读下文推导时，请特别区分<strong>分别对应两幅不同图像的两个暗通道变量</strong>：</p>
<ul>
  <li data-block-id="b-ch6-5-jdark-def"><strong>无雾原图的暗通道 $J^{\mathrm{dark}}(x)$</strong>：对<strong>待求的清晰无雾原图 $\mathbf{J}(x)$</strong> 取暗通道（去雾前 $\mathbf{J}$ 本身未知，但它满足下方统计先验）；</li>
  <li data-block-id="b-ch6-5-idark-def"><strong>含雾输入图的暗通道 $I^{\mathrm{dark}}(x)$</strong>：对<strong>相机实际拍到的含雾观测图 $\mathbf{I}(x)$</strong> 取暗通道（可直接由输入照片算出）。</li>
</ul>
<p data-block-id="b-ch6-5-dcp-stat">何恺明、孙剑与唐晓鸥（CVPR 2009 最佳论文；IEEE TPAMI 2011）对数千幅晴朗户外的<strong>清晰无雾彩色照片 $\mathbf{J}$</strong> 进行统计后，发现了著名的<strong>暗通道先验（Dark Channel Prior, DCP）</strong>——在绝大多数非天空的户外无雾局部区域中，<strong>无雾原图的暗通道 $J^{\mathrm{dark}}(x)$ 总是极度接近于 $0$</strong>（约 $75\%$ 的像素严格为 $0$，$90\%$ 以上的像素低于 $25$ 个灰阶）：</p>
${formula('b-ch6-dehaze-dcp',H`J^{\mathrm{dark}}(x) = \min_{y\in\Omega(x)}\!\left(\min_{c\in\{R,G,B\}} J^c(y)\right) \;\approx\; 0`)}
<p data-block-id="b-ch6-5-dcp-why">注意<strong>这一规律高度依赖彩色图像的三通道结构</strong>（单通道灰度图缺少跨颜色通道的吸收差异，先验会大幅退化），其物理根源来自自然无雾景物中普遍存在的三类元素：</p>
<ul>
  <li data-block-id="b-ch6-5-cause1"><strong>丰富的自然阴影</strong>：建筑屋檐、树冠枝叶与岩石褶皱在局部窗口内留下的阴影像素，R、G、B 三个通道都很暗；</li>
  <li data-block-id="b-ch6-5-cause2"><strong>鲜艳的高饱和彩色物体</strong>：翠绿林木的红/蓝通道极低，红花黄叶的蓝通道极低，蔚蓝水面的红通道极低——只要三个通道里有一个接近 $0$，$\min_c J^c(y)$ 就立刻变暗；</li>
  <li data-block-id="b-ch6-5-cause3"><strong>深色固有表面</strong>：黑色柏油路面、车窗、树干与深色土壤本身反射率就很低。</li>
</ul>
<p data-block-id="b-ch6-5-dcp-haze-rise">与之形成鲜明对比的是<strong>含雾观测图 $\mathbf{I}(x)$ 的暗通道 $I^{\mathrm{dark}}(x)$</strong>：由于散射方程在 $\mathbf{J}(x)t(x)$ 之上同步垫高了一项正的大气光 $\mathbf{A}(1-t(x))$，含雾图的三个通道在雾区整体变亮，使得我们直接算出的 <strong>$I^{\mathrm{dark}}(x)$ 不再趋近于 $0$</strong>——雾越浓的地方 $I^{\mathrm{dark}}(x)$ 越亮，因此 $I^{\mathrm{dark}}(x)$ 天然充当了一张“雾浓度指示图”！正是利用“已知含雾图的 $I^{\mathrm{dark}}(x) \gt 0$”与“未知无雾图的先验 $J^{\mathrm{dark}}(x) \approx 0$”这一明一暗的落差，便可按以下三步各个击破求出 $\mathbf{A}$、$t(x)$ 与无雾原图 $\mathbf{J}(x)$：</p>
<ol data-block-id="b-ch6-dehaze-ol">
  <li><strong>第一步：借暗通道锁定最浓雾区，估计全局大气光 $\mathbf{A}$</strong>。在极远处浓雾最厚的位置，$t(x)\to 0$，$\mathbf{I}(x)\approx \mathbf{A}$。注意<strong>绝不能直接取整张原图最亮的那颗像素</strong>作为 $\mathbf{A}$（否则近处晴光下的白色汽车或路牌反光会被误判为大气光）！稳健做法是：先在含雾暗通道图 $I^{\mathrm{dark}}(x)$ 中选出数值最大的前 $0.1\%$ 像素（它们必定位于浓雾最厚处），再在这些候选像素里挑出原图 $\mathbf{I}$ 亮度最高的像素值作为全局大气光向量 $\mathbf{A} = [A^R, A^G, A^B]^T$。</li>
  <li><strong>第二步：在求透射率时借先验临时消去未知项 $\mathbf{J}$，并用导向滤波消除窗口光晕</strong>。假定局部小窗口 $\Omega(x)$ 内景深近似恒定（透射率为局部常数 $\tilde{t}(x)$）。先将大气散射方程第 $c$ 通道两边同除以已知正数 $A^c$，再对两边同时取窗口 $y\in\Omega(x)$ 与通道 $c\in\{R,G,B\}$ 的双重最小值（因 $\tilde{t}(x)\gt 0$ 且 $1-\tilde{t}(x)$ 在窗内为常数，可直接提到 $\min$ 外面）：
  ${formula('b-ch6-dehaze-min',H`\min_{y\in\Omega(x)}\min_{c}\frac{I^c(y)}{A^c} = \tilde{t}(x)\cdot\underbrace{\min_{y\in\Omega(x)}\min_{c}\frac{J^c(y)}{A^c}}_{\text{由暗通道先验 }\approx\,0} + \bigl(1 - \tilde{t}(x)\bigr)`)}
  右端含未知无雾图 $J$ 的第一项直接归零消去，移项即解出粗略透射率（工程上引入保留系数 $\omega = 0.95$，为远景留存约 $5\%$ 的微弱薄雾以维持自然空间纵深感）：
  ${formula('b-ch6-5-trans-eq',H`\tilde{t}(x) = 1 - \omega\,\min_{y\in\Omega(x)}\!\left(\min_{c\in\{R,G,B\}}\frac{I^c(y)}{A^c}\right)`)}
  <strong>为什么要对粗估透射率 $\tilde{t}(x)$ 做保边细化？</strong>因为 $\tilde{t}(x)$ 是在方形窗口 $\Omega(x)$ 内取最小值算出的，而在“近景物体与远方浓雾交界处”景深发生了跳变，方形最小值滤波会让近处暗像素向外扩张半个窗口宽度，使粗透射率呈现马赛克方块状，直接用于复原会在物体轮廓外侧留下一圈刺眼的<strong>白边光晕（Halo Artifact）</strong>。调用与 <a href="#smoothing">3-2.3 节</a>双边滤波同属保边平滑思想、但具有严格 $O(N)$ 线性复杂度的<strong>导向滤波（Guided Filter，He et al., ECCV 2010）</strong>，以含雾原图灰度作为引导图对 $\tilde{t}(x)$ 做局部线性保边拟合得到精细透射率 $t(x)$，即可让透射率跳变边界严丝合缝地贴合景物真实轮廓！</li>
  <li><strong>第三步：代回大气散射方程恢复无雾彩色图像 $\mathbf{J}(x)$</strong>。将求得的 $\mathbf{A}$ 与精细透射率 $t(x)$ 代回原方程移项反解 $\mathbf{J}(x)$（为防止极浓雾区 $t(x)\to 0$ 时除法大幅放大传感器噪声，设保底门限 $t_0 = 0.1$）：
  ${formula('b-ch6-5-recover-eq',H`\mathbf{J}(x) = \frac{\mathbf{I}(x) - \mathbf{A}}{\max\bigl(t(x),\, t_0\bigr)} + \mathbf{A}`)}</li>
</ol>
<p data-block-id="b-ch6-5-lab-lead">在下方实验中切换层叠山林浓雾、遥感薄雾与晨雾建筑天空场景，直接对比“粗估透射率”在景物边缘产生的块状白边光晕与“导向滤波保边细化”的消除效果，并调节窗口尺寸、去雾强度 $\omega$ 与保底门限 $t_0$：</p>
${lab('dehaze-dcp-lab','暗通道先验单幅图像去雾与导向滤波去光晕对比','切换层叠山林浓雾、遥感薄雾与建筑明亮天空场景，并排对比粗估透射率（可见窗口块效应与景物边缘白边光晕）与导向滤波细化透射率的去雾复原效果，调节局部窗口大小、去雾强度 ω 与透射率下限 t₀。')}
${disclosure('为什么第三幅图的明亮天空去雾后会出现紫红色块？',H`
<p data-block-id="b-ch6-5-sky-limit-p">暗通道先验依赖“无雾局部窗口内至少有一个颜色通道很暗”这一前提。当画面中存在<strong>大片明亮灰白天空、雪地或纯白墙面</strong>时，无雾景物自身的三通道值原本就很高（$J^{\mathrm{dark}}(x) \gg 0$），算法会误把明亮天空当成极浓的雾，使透射率跌至保底门限 $t_0$。将复原公式改写为 $J^c(x) = A^c - \dfrac{A^c - I^c(x)}{\max(t(x),\, t_0)}$ 即可看清偏色根源：以第三幅晨雾建筑图为例，估出的大气光接近纯白 $\mathbf{A} \approx [253, 255, 254]$，而天空处像素肉眼看似灰白（如 $\mathbf{I} \approx [248, 244, 250]$），绿通道仅比红、蓝通道略低四五个灰阶；一旦除以 $t_0 = 0.10$，<strong>各通道与大气光的微小差值 $(A^c - I^c)$ 被整体放大 $10$ 倍</strong>——红、蓝通道仅扣减四五十个灰阶仍保持高位，绿通道却被扣减上百个灰阶而大幅跌落。回顾 <a href="#color-models">6.1 节</a>的三原色叠加规律，<strong>红、蓝高而绿通道低，呈现出的恰好就是品红/紫红色</strong>（增大上方实验中的 $t_0$ 削弱除法放大倍数，天空的紫红色偏便会明显减轻）。</p>
`,'b-ch6-5-sky-limit')}
${disclosure('彩色空间中的其他经典单幅去雾先验',H`
<p data-block-id="b-ch6-5-other-priors-p1">除暗通道先验外，研究者还围绕本章介绍的 <strong>HSV 空间</strong>与 <strong>RGB 颜色立方体</strong>发掘出多条各具巧思的统计先验，可与 DCP 互为印证：</p>
<ul data-block-id="b-ch6-5-other-priors-list">
  <li><strong>局部最大对比度与颜色反照率独立性先验（2008 年单幅物理去雾破冰之作）</strong>：Tan（CVPR 2008）观察到无雾晴天图像的局部颜色梯度显著高于有雾图像，首次通过马尔可夫随机场最大化局部对比度实现单幅去雾（但易导致色彩过饱和）；同年 Fattal（SIGGRAPH 2008）假设局部窗口内物体表面着色（Chromaticity）与介质透射率 $t(x)$ 在统计上互不相关，借独立成分分析分离雾幕（但在浓雾低信噪比或灰白无色区域易失效）。</li>
  <li><strong>HSV 空间的颜色衰减先验（Color Attenuation Prior, CAP；Zhu et al., IEEE TIP 2015）</strong>：直接运用 <a href="#hsv">6.2 节</a>的 HSV 色彩解耦——随着雾层厚度与景深 $d(x)$ 增大，灰白大气光的掺入使像素<strong>明度 $V(x)$ 持续上升、饱和度 $S(x)$ 持续下降</strong>。大量户外样本统计表明，景深 $d(x)$ 与差值 $V(x) - S(x)$ 呈极强的正线性相关！据此只需训练一个极简三参数线性模型 $d(x) = \theta_0 + \theta_1 V(x) + \theta_2 S(x)$（其中 $\theta_1 \gt 0, \theta_2 \lt 0$），就能由 $t(x)=e^{-\beta d(x)}$ 以毫秒级速度反解去雾。</li>
  <li><strong>RGB 立方体中的非局部雾线先验（Non-Local Haze-Lines；Berman et al., CVPR 2016）</strong>：回到 <a href="#color-models">6.1</a>–<a href="#hsv">6.2 节</a>的 RGB 三维颜色立方体——一幅无雾自然照片虽然有上百万个像素，但全图真实表面颜色通常可以聚类为几百个紧凑的色彩簇。当画面中不同距离处的同一种固有颜色 $\mathbf{J}$ 按 $\mathbf{I}(x) = t(x)\mathbf{J} + (1-t(x))\mathbf{A}$ 混入不同比例的大气光后，这些散落在全图各处的像素在 RGB 三维立方体里会精准排列成一条<strong>指向大气光顶点 $\mathbf{A}$ 的三维射线（称为“雾线 Haze-Line”）</strong>！在以 $\mathbf{A}$ 为原点的球面坐标下聚类找出每条雾线，根据像素距 $\mathbf{A}$ 的半径比例即可直接推算逐点透射率，突破了局部窗口造成的边缘块效应。</li>
</ul>
`,'b-ch6-5-other-priors-disc')}
${codeExample('b-ch6-5-dehaze-code', {
  title: '暗通道先验 + 导向滤波单幅彩色图像去雾核心实现',
  matlab: {
    filename: 'dark_channel_dehaze.m',
    env: '需要 MATLAB Image Processing Toolbox（内置 imerode 与 imguidedfilter）。',
    key: H`dark = imerode(min(I, [], 3), strel('square', 15));         % 15×15 局部三通道最小值暗通道
[~, idx] = maxk(dark(:), max(1, round(0.001 * numel(dark))));
[~, best] = max(mean(reshape(I, [], 3), 2) .* ismember((1:numel(dark))', idx));
A = reshape(I( ceil(best/size(I,1)) * 0 + 1 ), 1, 1, 3);    % 锁定前 0.1% 浓雾区中最亮像素 A（详见完整脚本）
t_raw = 1 - 0.95 * imerode(min(I ./ A, [], 3), strel('square', 15));
t_ref = imguidedfilter(t_raw, rgb2gray(I), 'NeighborhoodSize', 41, 'DegreeOfSmoothing', 1e-3);
J = (I - A) ./ max(t_ref, 0.10) + A;`,
    full: H`clear; clc; close all;
I = im2double(imread('hazy_input.jpg'));        % 读入 [0,1] 彩色含雾图像
assert(size(I, 3) == 3, '请提供 RGB 彩色含雾图像');
[H, W, ~] = size(I);
win = 15; omega = 0.95; t0 = 0.10;

% 1. 计算含雾图暗通道并由前 0.1% 最亮像素估计全局大气光 A
se = strel('square', win);
dark = imerode(min(I, [], 3), se);
num_top = max(1, round(0.001 * H * W));
[~, top_idx] = sort(dark(:), 'descend');
cand = top_idx(1:num_top);
pixels = reshape(I, H * W, 3);
[~, brightest] = max(sum(pixels(cand, :), 2));
A = reshape(pixels(cand(brightest), :), 1, 1, 3);

% 2. 估计粗透射率并用导向滤波贴合原图边缘消除块状 Halo 光晕
t_raw = 1 - omega * imerode(min(I ./ A, [], 3), se);
t_ref = imguidedfilter(t_raw, rgb2gray(I), ...
    'NeighborhoodSize', [41 41], 'DegreeOfSmoothing', 1e-3);

% 3. 代回大气散射方程恢复无雾辐射 J(x)
J = min(1, max(0, (I - A) ./ max(t_ref, t0) + A));

subplot(2, 2, 1); imshow(I);            title('含雾输入图像 I(x)');
subplot(2, 2, 2); imshow(dark);         title('暗通道图 I^{dark}(x)');
subplot(2, 2, 3); imshow(t_ref, [0 1]); title('导向滤波细化透射率 t(x)');
subplot(2, 2, 4); imshow(J);            title('去雾复原结果 J(x)');`
  },
  python: {
    filename: 'dark_channel_dehaze.py',
    env: '依赖 numpy, scipy, pillow, matplotlib：pip install numpy scipy pillow matplotlib',
    key: H`from scipy.ndimage import minimum_filter, uniform_filter
dark = minimum_filter(I.min(axis=2), size=15)                       # 1. 15×15 局部暗通道
cand = np.argsort(dark.ravel())[-max(1, dark.size // 1000):]
A = I.reshape(-1, 3)[cand[np.argmax(I.reshape(-1, 3)[cand].sum(axis=1))]]
t_raw = 1.0 - 0.95 * minimum_filter((I / A).min(axis=2), size=15)   # 2. 粗估透射率
t_ref = guided_filter(I.mean(axis=2), t_raw, r=20, eps=1e-3)        # 3. 导向滤波去块状光晕
J = np.clip((I - A) / np.maximum(t_ref[..., None], 0.10) + A, 0, 1) # 4. 反解无雾图像`,
    full: H`import numpy as np
from PIL import Image
from scipy.ndimage import minimum_filter, uniform_filter
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

def guided_filter(guide, src, r=20, eps=1e-3):
    k = 2 * r + 1
    m_I  = uniform_filter(guide, size=k, mode='reflect')
    m_p  = uniform_filter(src, size=k, mode='reflect')
    m_Ip = uniform_filter(guide * src, size=k, mode='reflect')
    cov_Ip = m_Ip - m_I * m_p
    var_I  = uniform_filter(guide * guide, size=k, mode='reflect') - m_I * m_I
    a = cov_Ip / (var_I + eps)
    b = m_p - a * m_I
    return uniform_filter(a, size=k, mode='reflect') * guide + uniform_filter(b, size=k, mode='reflect')

I = np.asarray(Image.open('hazy_input.jpg').convert('RGB'), dtype=np.float64) / 255.0
win, omega, t0 = 15, 0.95, 0.10

dark = minimum_filter(I.min(axis=2), size=win)
flat_I = I.reshape(-1, 3)
cand = np.argsort(dark.ravel())[-max(1, dark.size // 1000):]
A = flat_I[cand[np.argmax(flat_I[cand].sum(axis=1))]]

t_raw = 1.0 - omega * minimum_filter((I / A).min(axis=2), size=win)
t_ref = np.clip(guided_filter(I.mean(axis=2), t_raw, r=20, eps=1e-3), 0.0, 1.0)
J = np.clip((I - A) / np.maximum(t_ref[..., None], t0) + A, 0.0, 1.0)

fig, axes = plt.subplots(2, 2, figsize=(10, 7.5))
axes[0,0].imshow(I);                  axes[0,0].set_title('含雾输入图像 I(x)')
axes[0,1].imshow(dark, cmap='gray');  axes[0,1].set_title('暗通道图 I_dark(x)')
axes[1,0].imshow(t_ref, cmap='magma', vmin=0, vmax=1); axes[1,0].set_title('细化透射率 t(x)')
axes[1,1].imshow(J);                  axes[1,1].set_title('暗通道去雾结果 J(x)')
for ax in axes.ravel(): ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}

<h2 data-block-id="b-ch6-5-dl-h2">4. 从学习物理参数到端到端注意力与 Transformer：深度学习图像去雾</h2>
<p data-block-id="b-ch6-5-dl-p1">无论是暗通道、颜色衰减还是非局部雾线，手工设计的色彩先验总有统计假设被打破的特殊场景（如大片灰白天空、白色建筑群、夜间彩色灯光雾霾或空间浓度剧烈起伏的团雾）。随着 <a href="#restoration-evaluation">5.5 节*</a> 介绍的数据驱动范式兴起，深度学习在图像去雾领域经历了极为清晰的<strong>三代架构演进</strong>，其核心线索正是“神经网络究竟如何与大气散射物理方程配合”：</p>
<ul>
  <li data-block-id="b-ch6-5-dl-gen1"><strong>第一代：用卷积网络代替手工先验，回归物理透射率 $t(x)$</strong>。以开山之作 <strong>DehazeNet</strong>（Cai et al., IEEE TIP 2016）与多尺度网络 <strong>MSCNN</strong>（Ren et al., ECCV 2016）为代表，网络输入含雾图像 $\mathbf{I}(x)$，输出预测的透射率图 $\hat{t}(x)$，最后仍代回散射方程解出 $\mathbf{J}(x)$。尤其巧妙的是，DehazeNet 在首层引入了跨特征通道取最大值的 <strong>Maxout 激活单元</strong>——理论上它能够由数据自动拟合出暗通道 $\min$、局部最大对比度或 $V-S$ 颜色衰减等任意分段线性颜色特征！</li>
  <li data-block-id="b-ch6-5-dl-gen2"><strong>第二代：大气散射方程代数重参数化，消除 $t$ 与 $\mathbf{A}$ 的分步误差放大</strong>。第一代方法由网络估 $\hat{t}(x)$、再用启发式规则单独估 $\mathbf{A}$，两步误差在相除时容易互相放大。<strong>AOD-Net</strong>（All-in-One Dehazing Network，Li et al., ICCV 2017）将散射反解公式做了一次优雅的恒等变形：
  ${formula('b-ch6-5-aod-eq',H`\mathbf{J}(x) = \mathbf{K}(x)\,\mathbf{I}(x) - \mathbf{K}(x) + b,\qquad \text{其中 }\mathbf{K}(x) = \frac{\frac{1}{t(x)}\bigl(\mathbf{I}(x)-\mathbf{A}\bigr) + (\mathbf{A}-b)}{\mathbf{I}(x) - 1}`)}
  把原本分离的 $t(x)$ 与 $\mathbf{A}$ 打包融合进单一像素级联合变量 $\mathbf{K}(x)$ 中，仅用约 $1800$ 个参数的超轻量五层卷积预测 $\mathbf{K}(x)$，首次实现了直接以无雾真值 $\mathbf{J}$ 的重建误差做端到端联合训练。</li>
  <li data-block-id="b-ch6-5-dl-gen3"><strong>第三代：空间非均匀特征注意力与针对去雾定制的视觉 Transformer</strong>。针对真实照片中薄雾与浓雾交错的难题，<strong>FFA-Net</strong>（Qin et al., AAAI 2020）结合通道注意力与<strong>像素注意力（Pixel Attention）</strong>，让网络把计算权重自动聚焦在远方浓雾区与高频边缘上（结合残差多尺度融合的 <strong>MSBDN</strong> 等模型大幅提升了复原细节）。近年来，宋宇达等人提出的 <strong>DehazeFormer</strong>（Song et al., IEEE TIP 2023）进一步揭示了直接照搬通用视觉 Transformer 的隐患——标准 <code>LayerNorm</code> 会逐样本归一化抹去对判断雾幕厚度至关重要的通道全局均值与方差！为此，DehazeFormer（下图 a）设计了把归一化前均值与标准差重新线性注入的 <strong><code>RescaleNorm</code></strong>、结合局部卷积的并行窗口多头自注意力（<code>W-MHSA-PC</code>），并在网络末端嵌入广义化 AOD-Net 物理方程的<strong>软重构层（<code>Soft Recon.</code>，$\hat{\mathbf{J}}(x) = \mathbf{I}(x) + \mathbf{K}(x)\mathbf{I}(x) + \mathbf{B}(x)$）</strong>，使现代 Transformer 架构与大气散射物理结构再度合流：</li>
</ul>
<figure data-block-id="b-ch6-5-dl-fig" class="reading-figure"><img data-asset="ch6-dehazeformer-dl" alt="开源深度学习去雾模型 DehazeFormer 网络架构、真实非均匀浓雾场景历代网络去雾对比与 PSNR-计算量对比图"><figcaption>深度学习图像去雾架构与历代模型对比：(a) DehazeFormer 的 U-Net 多尺度骨架、内部改进模块（<code>RescaleNorm</code> 与 <code>W-MHSA-PC</code>）及末端物理软重构层 <code>Soft Recon.</code>；(b) 真实非均匀浓雾场景下从早期 <code>DehazeNet</code>、<code>AOD-Net</code> 到 <code>MSBDN</code>、<code>FFA-Net</code> 与 <code>DehazeFormer-S</code> 的去雾效果演进；(c) 基准集上各代表模型的 PSNR、计算量（MACs）与参数规模气泡图（图像源自开源仓库 <a href="https://github.com/IDKiro/DehazeFormer" target="_blank" rel="noopener">IDKiro/DehazeFormer</a>，MIT 许可；Song et al., IEEE TIP 2023）</figcaption></figure>
<p data-block-id="b-ch6-5-dl-dataset">最后值得点明深度学习去雾特有的<strong>配对数据挑战</strong>：与在清晰图上直接叠加以高斯随机数即可模拟传感器噪声不同，户外自然场景几乎不可能在同一瞬间、完全相同的云层光照与树叶姿态下同时拍到“真实有雾照片”与“无雾真值照片”。因此主流模型通常先在借助深度图 $d(x)$ 按 $t(x)=e^{-\beta d(x)}$ 物理合成的大规模基准集（如 <strong>RESIDE</strong>）以及专业造雾机实拍的小规模配对基准集（如 <strong>O-HAZE</strong>、<strong>NH-HAZE</strong>）上训练；而如何结合物理散射约束或无配对自监督学习克服“合成雾到真实复杂浓雾的域迁移（Domain Shift）”，至今仍是计算机视觉领域活跃的研究前沿。</p>

${reviewHeading('b-ch6-5-review')}
${quiz('dcp-dehaze-quiz',H`在暗通道先验去雾算法中，为什么要先在含雾暗通道图 $I^{\mathrm{dark}}(x)$ 最亮的前 $0.1\%$ 像素中寻找原图最亮像素来估计全局大气光 $\mathbf{A}$，而不是直接取整幅含雾原图 $\mathbf{I}(x)$ 中亮度最高的单个像素？`,[
  '因为直接遍历整幅原图求最大值的计算复杂度太高',
  '为了避开近处无雾的白色物体或高光反光点（它们虽在原图中极亮，但所处局部窗口往往含有暗像素使暗通道较低），确保锁定真正的远方浓雾区域',
  '因为大气光 A 的三个颜色通道数值必须严格相等'
],1,H`近景中的白色汽车、白色标牌或金属高光在原图中可能比远方灰白浓雾还要亮，但它们附近通常紧邻车轮阴影或深色背景，局部暗通道值很低；相反，远方浓雾区三个通道被环境散射光整体抬高，暗通道值最高，先用暗通道前 $0.1\%$ 筛选即可精准定位真正的浓雾像素。`)}
`));
