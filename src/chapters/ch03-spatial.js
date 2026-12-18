/* 第 3 章：灰度变换与空间滤波 */
'use strict';

registerChapter3([
 {id:'intro',num:'00',title:'空间域增强导读',group:'导读',source:'空间域增强框架 · 单点映射、直方图统计与邻域滤波',body:()=>H`
 <div class="reading"><p data-block-id="b-c813e36509ac4f62">逆光拍暗的照片想提亮看清暗处细节，蒙了一层灰雾的风景想拉开层次，满是噪点的画面想磨皮平滑，边缘发虚的医学或月面影像又想把轮廓勾勒得更锐利——这些围绕“突出感兴趣信息、抑制干扰信息”的操作统称为<strong>图像增强（Image Enhancement）</strong>。由于本章的所有运算都直接在像素阵列 $(x,y)$ 上操纵灰度值（区别于第四章先变换到频率域再处理），因此称为<strong>空间域（Spatial Domain）处理</strong>，统一写作：</p>
 ${formula('b-141d5dbf70034e80','g(x,y)=\\mathcal{T}[f](x,y)','f(x,y) 为输入图像，g(x,y) 为输出图像，算子 𝒯 定义在 (x,y) 及其邻域之上。')}
 <h2 data-block-id="b-42dc38839a564c52">按“算子参考视野”串起全章三类方法</h2>
 <p data-block-id="b-43013ca01b3a4def">阅读本章时，抓住一条主线就能把空间域的十几类方法串成整体——<strong>计算输出像素 $g(x,y)$ 时，算子 $\mathcal{T}$ 究竟参考了多大的像素范围？</strong></p>
 <p data-block-id="b-57ce3459bfb74c7b">最简单的<strong>点运算（灰度变换，3.1 节）</strong>只看像素 $(x,y)$ 自己原来的灰度 $r$，用一条固定函数 $s=T(r)$ 直接查出新灰度，原图里所有灰度相同的像素都会变成同一个新值；进一层的<strong>直方图处理（3.2–3.4 节）</strong>会先统计整幅图的像素分布来自动定制这条映射曲线，但最终执行时仍然是逐点查表；而<strong>空间滤波（3.6–3.10 节）</strong>则把视野扩大到 $(x,y)$ 周围的一小片滑动窗口（如 $3\times 3$ 邻域），同样灰度的两个亮点，一个孤立在黑背景里会被当成噪点抹去，另一个排在亮线上则会作为真实结构保留下来。</p>
 <div class="image-pair">${cf('b-99fa20356df643dd','dance','低对比度舞者输入原图')}${cf('b-ch3-intro-dance-eq','danceResult','经直方图均衡化自动拉开暗部与中间调层次后的结果')}</div>
 <h2 data-block-id="b-7a820add02934374">本章核心掌握目标</h2><ul><li data-block-id="b-61e001015e464103">学会从映射曲线 $s=T(r)$ 相对对角线的高低与斜率大小，直接读出明暗变化和对比度拉伸效果。</li><li data-block-id="b-06cb836153a749ca">理解直方图与累积分布函数（CDF），能够独立手算离散图像的直方图均衡化映射表与输出直方图。</li><li data-block-id="b-c85eebf0ae6e4371">掌握空间相关与卷积的滑动乘加规则，理解卷积核旋转 180° 的原因以及秩 1 可分离核的加速原理。</li><li data-block-id="b-e05d6adc086d4ecc">熟悉盒式、高斯、中值平滑与一二阶差分、拉普拉斯锐化的特性，能针对不同图像问题合理选择方法。</li></ul>
 <h2 data-block-id="b-ch3-qp-heading">要点速览</h2>
 <ul class="quick-points" data-block-id="b-ch3-qp-list">
   <li><strong>映射曲线读图口诀</strong>：以恒等线 $s=r$ 为参照——曲线在上方（$s>r$）变亮、下方（$s<r$）变暗；切线斜率 $>1$ 对比度增强、斜率 $<1$ 对比度减弱。常见形式包括反色 $s=(L-1)-r$、幂律 $s=cr^\gamma$（$\gamma<1$ 提亮暗部并拉宽暗区反差，$\gamma>1$ 压暗并增强亮区反差）与对数变换 $s=c\log(1+r)$（专门压缩傅里叶频谱超大动态范围）；<strong>注意灰度变换函数未必单调</strong>（如反色递减、灰度级切片非单调）。<a class="qp-ref" href="#mapping">3.1 节</a></li>
   <li><strong>直方图性质与均衡化手算</strong>：直方图只统计灰度频数/概率，<strong>与像素空间位置无关</strong>（不同图像可拥有完全相同的直方图）；互不重叠子区域的频数直方图直接相加，归一化直方图按像素数加权平均；均衡化映射 $s_k=\operatorname{round}((L-1)\cdot\mathrm{CDF}(k))$ 单调非减，离散查表只会保持或减少实际出现的灰度级种类数，不会增加。<a class="qp-ref" href="#histogram">3.2 节</a><a class="qp-ref" href="#equalization">3.3 节</a></li>
   <li><strong>相关、卷积与边界暗边</strong>：空间卷积等价于先将核旋转 $180^\circ$（<code>rot90(w, 2)</code>）再做相关，仅当核中心对称（如标准高斯核）时两者结果一致；平滑核保持平坦区平均亮度不变的充要条件是<strong>核系数总和为 1</strong>；边界采用零填充（Zero-padding）引入额外 $0$ 值，大核平滑时会在四边产生明显暗边。<a class="qp-ref" href="#convolution">3.6 节</a></li>
   <li><strong>可分离核判定与易错辨析</strong>：非零二维核可分离 $\iff$ 矩阵秩为 $1$（可分解为列向量与行向量的外积，盒式核与轴对齐二维高斯核均属可分离线性核）；但<strong>可分离核不一定对称</strong>（旋转 $180^\circ$ 后未必相同），且<strong>两个可分离核的线性组合也不一定仍可分离</strong>。<a class="qp-ref" href="#separable">3.7 节</a></li>
   <li><strong>线性平滑 vs. 排序滤波与直方图陷阱</strong>：盒式、高斯均属线性滤波（增大 $\sigma$ 模糊增强，核宽已达 $\lceil 6\sigma\rceil$ 后继续扩窗效果几乎不变）；中值、最大值（除暗胡椒）、最小值（除白盐粒）属<strong>非线性统计排序滤波</strong>；<strong>对图像做空间平滑不一定会让灰度直方图变得更平滑</strong>（如含高斯噪声的二值图经平滑后直方图双峰反而更尖锐）。<a class="qp-ref" href="#smoothing">3.8 节</a></li>
   <li><strong>一二阶导数与拉普拉斯锐化</strong>：对上升斜坡边缘，一阶导数呈宽正单峰、二阶导数在暗侧出正峰、亮侧出负谷并在边缘中心过零；采用中心为负的四/八邻域拉普拉斯核（系数和为 $0$）时，锐化公式为 $g=f-\alpha(L*f)$（单核合成后中心为 $5/9$、系数和为 $1$），计算时必须保留带正负号的原始浮点响应。<a class="qp-ref" href="#derivatives">3.9 节</a><a class="qp-ref" href="#sharpening">3.10 节</a></li>
   <li><strong>实验编程高频避坑</strong>：算术/对比度拉伸前务必先 <code>double</code> 转型，避免 <code>uint8</code> 溢出截断；<code>imshow</code> 显示 <code>double</code> 图像默认按 <code>[0, 1]</code> 标尺映射（数值 $>1$ 会全白）；矩阵逐元素逻辑与须用单符号 <code>&amp;</code> 而非短路 <code>&amp;&amp;</code>；局部中值须先展平窗口（<code>median(win(:))</code>）。<a class="qp-ref" href="#arithmetic">3.5 节</a><a class="qp-ref" href="#smoothing">3.8 节</a></li>
 </ul>${callout('b-a806abaed93b49ac','数值约定','除特别声明归一化到 [0, 1] 的公式（如幂律变换）外，本章默认以 8 位灰度图像（取值范围 0–255）为例展开讨论。灰度运算与邻域滤波建议先在浮点精度下完成，最终显示时再映射回 8 位整数范围。')}</div>`},

 {id:'mapping',num:'01',title:'灰度映射与基本变换',group:'上篇 · 灰度变换',source:'恒等与反色 · 幂律（Gamma）校正 · 分段线性与对数变换',body:()=>H`
 <div class="reading"><p data-block-id="b-2830fc9dde014174">观察下面这张曝光不足、暗得几乎看不清羽毛细节的小鸟照片。想让画面亮起来，最直觉的办法就是对每个像素原来的灰度 $r$ 做一次数学变换，算出新灰度 $s=T(r)$。不妨先考虑三个简单的候选算式：<code>255 - r</code>、<code>2 * r</code> 和 <code>r / 2</code>。拿暗部两个像素 $r=40$ 和 $r=80$ 心算一下：除以 $2$ 变成 $20$ 和 $40$，只会更黑；<code>255 - r</code> 变成 $215$ 和 $175$，虽然亮了，却把明暗黑白彻底颠倒成了底片；而乘以 $2$ 得到 $80$ 和 $160$，不仅整体提亮，两者之间的灰度差也从 $40$ 拉宽到了 $80$！不过，如果图里原本还有一处 $r=160$ 的亮羽毛，乘 $2$ 算出 $320$ 超出 8 位上限被截断成 $255$，高光细节就会糊成一片纯白。要系统掌握这类逐像素运算，我们先建立通用的映射曲线读图法则，再从简到繁逐一认识各类常用变换。</p>
 <p data-block-id="b-03cd700095d44c38">无论灰度变换函数 $s=T(r)$ 写成什么解析式，都可以画成一张横轴为输入灰度 $r$、纵轴为输出灰度 $s$ 的二维曲线图：</p>${formula('b-58953d50a14649ce','s=T(r),\\qquad g(x,y)=T\\big[f(x,y)\\big]','对整幅图像逐像素套用同一映射函数 T(r)，相同输入灰度始终映射为相同输出灰度。')}
 <p data-block-id="b-curve-reading-rule">判读任意灰度映射曲线图，有一个非常实用的<strong>读图口诀——“高低看亮暗，斜率看对比度”</strong>：以连接 $(0,0)$ 到 $(255,255)$ 的对角虚线（恒等线 $s=r$）为基准，当某一段变换曲线位于<strong>对角线上方</strong>（$s > r$）时，说明该区间的像素输出变大了，画面对应区域<strong>变亮</strong>；位于<strong>对角线下方</strong>（$s < r$）时，对应区域<strong>变暗</strong>。与此同时，当曲线在某段区间的<strong>斜率大于 $1$</strong> 时，原本挤在很窄范围内的灰度级被拉宽到更大的输出跨度，层次细节更分明，<strong>对比度增强</strong>；反之，若<strong>斜率小于 $1$</strong>，灰度差别被压缩，<strong>对比度减弱</strong>。</p>
 <h2 data-block-id="b-bf5520ca09f74b2f">1. 恒等变换与反色变换</h2>
 <p data-block-id="b-81e2364591904a10">最基础的两条直线映射是<strong>恒等变换</strong> $s=r$（输入输出完全相同，常作为观察其他曲线的参照对角线）与<strong>反色变换（图像反转）</strong> $s=(L-1)-r$（对于 8 位图像即 $s=255-r$）。反色变换斜率为 $-1$，将纯黑翻成纯白、纯白翻成纯黑，中间各灰度级按原间距镜像翻转。这种反转在医学乳腺 X 光片或天文底片观察中很有用：当大面积暗背景里藏着微弱的细小亮结构时，反色成“白底黑纹”往往更符合人眼的阅读习惯。</p>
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
 
 <div class="reading"><h2 data-block-id="b-b5e1cb2e96724c32">2. 幂律变换（Gamma 变换）</h2>
 <p data-block-id="b-gamma-application">既然直接乘以常数 $a>1$ 容易让高光像素冲顶截断，有没有一条平滑曲线，既能大幅提亮暗部，又能温柔地收住亮部、不让高光溢出至 255 之外？<strong>幂律变换（Power-Law / Gamma 变换）</strong>正是为此而生，它不仅广泛用于暗图与过曝图的层次增强，也是显示器、摄像机和印刷设备进行伽马亮度校准的标准工具。<strong>将输入灰度先归一化到 $r\in[0,1]$</strong>，幂律变换写为：</p>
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
 <p data-block-id="b-cd88d7f5ff414eb4">用刚才的“对角线与斜率法则”一眼就能看透 $\gamma$ 的脾气：当 $\gamma < 1$（例如 $\gamma=0.5$，即开平方根）时，整条曲线向上拱起在对角线上方（例如暗部 $r=0.25$ 变成 $s=0.5$，而端点 $0$ 仍对 $0$、$1$ 仍对 $1$，绝不越界！）。更重要的是，它的形状<strong>对暗区与亮区有着截然不同的拉伸效应</strong>——曲线在暗部区间非常陡峭（斜率远大于 $1$），把原本挤在黑暗里的细节大幅拉开；到了高灰度亮区则变得平缓（斜率小于 $1$），适度压缩亮部跨度以避免过曝。反之，当 $\gamma > 1$（如 $\gamma=2$）时，曲线向下凹陷在对角线下方，整体压暗画面，同时在亮部保持大于 $1$ 的陡斜率，非常适合挽救曝光过度、一片发白的航拍或风景照片。</p>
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
 <h2 data-block-id="b-bc17943dfa314f76">3. 其他常用变换函数</h2>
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
 <div class="reading">${callout('b-a40c2e3fe45b4bad','为什么拉开一段对比度，另一段就会被压缩？','8 位图像的输出总跨度固定只有 0–255。只要映射曲线保持单调不越界，某一段区间斜率大于 1（多占了输出级数），其余区间的平均斜率就必然小于 1（少占输出级数，甚至多个输入级合并到同一输出级）。因此设计灰度映射的本质，是把宝贵的动态范围优先分配给人眼最关心的灰度区间。')}</div>`},

 {id:'histogram',num:'02',title:'灰度直方图',group:'上篇 · 灰度变换',source:'灰度频数统计 · 归一化概率分布 · 空间位置无关性',body:()=>H`
 <div class="reading"><p data-block-id="b-f7061fcb5372477b">上一节设计分段线性或 Gamma 曲线时，我们得先知道“这张图的像素主要挤在哪个灰度区间”。怎样一眼看清整幅图的明暗家底？最直接的统计工具就是<strong>灰度直方图（Histogram）</strong>——把 $0$ 到 $L-1$ 的每一个灰度级 $r_k$ 当作一个桶，清点全图共有多少个像素落入第 $k$ 个桶，记为频数 $n_k$。若再除以图像总像素数 $MN$，就得到了<strong>归一化直方图</strong>（即各灰度级出现的经验概率分布 $p(r_k)$）：</p>
 ${formula('b-41ef93528d0a4c79','h(r_k)=n_k,\\qquad p(r_k)=\\frac{n_k}{MN},\\qquad \\sum_{k=0}^{L-1}p(r_k)=1','nₖ 为灰度级 rₖ 出现的像素个数，M×N 为图像总像素数，所有灰度级的归一化概率之和恒为 1。')}
 <p data-block-id="b-2a545dbd7f9b4c2e">为什么要做归一化？举一个很直观的例子：把同一张照片缩小一半（从 $940\times 1334$ 变成 $470\times 667$），像素总数变成了原来的四分之一，频数直方图 $h(r_k)$ 的柱子高度会整体矮四分之三，但两张图的明暗观感其实一模一样。改用归一化概率 $p(r_k)$ 后，纵轴反映的是各灰度的占比，不同尺寸的图像就能放在同一标准下直接比较了：</p>
 <ul>
 <li data-block-id="b-hist-type-1"><strong>偏暗图像</strong>：直方图的柱子成群挤在横轴左侧低灰度端；</li>
 <li data-block-id="b-hist-type-2"><strong>偏亮图像</strong>：柱子集中在横轴右侧高灰度端；</li>
 <li data-block-id="b-hist-type-3"><strong>低对比度图像</strong>：柱子狭窄地聚拢在某几个相邻灰度级上，画面发灰发闷；</li>
 <li data-block-id="b-hist-type-4"><strong>高对比度图像</strong>：柱子广泛而均衡地铺满从黑到白的整个灰度范围，明暗层次丰富。</li>
 </ul>
 <h2 data-block-id="b-ee586b0b93ba41e0">直方图的三大性质：分块重排实验</h2>
 <p data-block-id="rev-20261108-hist-observe">既然直方图能如此清晰地概括图像的明暗与对比度，那么反过来问：<strong>给你一张直方图，你能猜出原图画的是什么空间结构吗？</strong>在下面的舞者图实验中点击“分块交换行列”，把画面均匀拆成若干行带与列带并进行少量的行列位置交换，对比左右两幅图像与下方各自对应的灰度频数直方图。</p></div>
${lab('histogram-lab','舞者图的行列分块重排与直方图不变性','点击“分块交换行列”打乱舞者图像的局部空间排布，对照下方左右两张打乱前后的灰度频数直方图。')}
<div class="reading"><p data-block-id="b-444fad2134bb4a7a">可以看到，右侧舞者的空间轮廓已经被切分错位，但下方打乱前后的两张灰度频数直方图依然一模一样！由此可以把直方图的核心性质总结为三句话：</p>
 <p data-block-id="b-51c47e161d4e41f8"><strong>性质 1（完全不包含空间位置信息）</strong>：直方图只管“每个灰度值有几个像素”，不管这些像素排在哪里；平移、旋转乃至随机打乱像素位置，直方图都保持不变。<br><strong>性质 2（一对多关系）</strong>：一幅确定的图像有唯一确定的直方图，但内容截然不同的多幅图像完全可以拥有一模一样的直方图。<br><strong>性质 3（区域可加性）</strong>：若把图像拆成互不重叠的若干子块，全图的频数直方图就等于各子块频数直方图直接相加；若是归一化直方图，则按各子块的像素个数加权平均：</p>
 ${formula('b-2ecef886b7ce4e50','p_{A\\cup B}(r_k)=\\frac{N_A\\,p_A(r_k)+N_B\\,p_B(r_k)}{N_A+N_B}','A、B 为互不重叠的两个区域，N_A、N_B 分别为各自的像素个数。')}
 <p data-block-id="b-6d906c7bf6cf432d">在归一化直方图的基础上，如果我们从灰度 $0$ 开始一路向右把概率累加起来，记录“灰度不超过 $r_k$ 的像素一共占了全图百分之多少”，就得到了<strong>累积分布函数（CDF）</strong> $F_k = \sum_{j=0}^k p(r_j)$。比如一个 8 像素小块在灰度 $0,1,2,3$ 上的频数为 $1,2,4,1$，概率依次为 $1/8, 2/8, 4/8, 1/8$，那么截至灰度 $2$ 的累积比例就是 $(1+2+4)/8 = 7/8$。千万别小看这个简单的累加量——下一节它就要大显身手，帮我们全自动地生成对比度增强曲线！</p>
 ${quiz('hist','将一幅图像的所有像素位置随机打乱重排后，下列哪个量一定保持不变？',['物体的轮廓边缘','每个灰度级的像素频数（即直方图）','相邻像素之间的灰度差'],1,'打乱位置没有增减任何像素，也没有修改任何像素的数值，因此各灰度级的计数完全不变，而依赖相邻位置关系的边缘与差分则彻底改变。')}
 </div>`},

 {id:'equalization',num:'03',title:'直方图均衡化',group:'上篇 · 灰度变换',source:'累积分布映射推导 · 八级图像手算推演 · 真实图像增强',body:()=>H`
 <div class="reading"><p data-block-id="b-3d01218bf5b54a51">在 3.1 节中，每换一张偏暗或发灰的照片，我们都得靠肉眼去挑 Gamma 值或分段控制点。能不能设计一种<strong>完全不需要人工调参的自适应算法</strong>：不管输入图像的灰度挤在暗处、亮处还是中间，程序只要读一遍它的直方图，就能自动造出一条变换曲线 $s=T(r)$，把拥挤的灰度均匀铺开到整个 <code>0–255</code> 范围？这就是图像处理中最著名的增强算法——<strong>直方图均衡化（Histogram Equalization）</strong>。</p>
 <h2 data-block-id="b-19b7237caa61452a">1. 为什么“累积分布 CDF”恰好就是我们要找的变换曲线？</h2>
 <p data-block-id="b-fcfef8bdbf6547c3">从目标出发来推想，一条理想的自动拉伸函数 $s=T(r)$ 必须满足两条朴素的要求：第一，<strong>单调递增</strong>，原本更亮的像素变换后不能反倒比原来暗的像素更黑，以免明暗反转产生怪异伪影；第二，<strong>像素越密集的灰度区间，分配到的输出跨度应当越宽</strong>（斜率大，拉开细节），而像素寥寥无几的区间则应该合并压缩（斜率小，腾出空间）。</p>
 <p data-block-id="b-8be04dc2a12e4d0c">什么函数天生同时具备这两点？正是上一节末尾提到的<strong>累积分布函数（CDF）</strong>！试想：在像素密集成峰的区间，每往右走一级就累加进一大批像素，CDF 曲线自然陡峭攀升；在几乎没有像素的空旷区间，累加和原地踏步，CDF 自然平缓。如果某级灰度 $r_k$ 的累积比例 $F_k = 0.25$（意味着全图有 $25\%$ 的像素不比它亮），我们就顺理成章地把它放到输出总范围 $[0, L-1]$ 的 $25\%$ 位置处；若 $F_k = 0.80$，就放到输出范围的 $80\%$ 位置处，最后四舍五入取整为离散灰度级：</p>
 ${formula('b-bf74cc59a3534418','F_k=\\sum_{j=0}^{k}p(r_j)=\\sum_{j=0}^{k}\\frac{n_j}{MN},\\qquad s_k=\\operatorname{round}\\big[(L-1)F_k\\big]','k = 0, 1, …, L−1。离散取整统一采用标准四舍五入（0.5 向上取整）。')}
 <h2 data-block-id="b-ch3-eq-matlab-heading">2. 直方图均衡化的代码实现</h2>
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
 <h2 data-block-id="b-ch3-eq-l8-heading">3. 实验课 $L=8$ 真实图像的分步计算与效果体验</h2>
 <p data-block-id="b-aba11d4545134adc">光看公式不如结合真实图像算一遍踏实。下面采用实验课中的<strong>8 灰度级（$L=8$，取值 $0\sim 7$）、$720\times 900 = 648\,000$ 像素</strong>真实图像实例：原图绝大部分像素拥挤在 $0\sim 3$ 的暗部灰度级。在下方实验中点击“下一步”，跟着“统计真实频数 $n_k \rightarrow$ 求累积概率 $F_k \rightarrow$ 乘 $7$ 四舍五入得映射表 $s_k \rightarrow$ 合并同级频数并生成新图像”走完完整过程：</p></div>
 ${lab('equalization-table','实验课 L=8 真实图像的直方图均衡化分步推演','点击“下一步”依次展开四步计算表与均衡化前后图像对比；点击表格任意行或拖动滑块，可查看该级灰度的精确代入算式与频数合并明细。')}
 <div class="reading"><h2 data-block-id="b-57f24936ef4b404a">4. 为什么离散均衡化后的直方图并不是一根水平直线？</h2>
 <p data-block-id="b-7332d266b3d0421b">仔细观察上面第 4 步生成的输出直方图，初学者常会问一个好问题：*“既然叫均衡化，为什么输出的 8 根柱子不是一样高，甚至灰度 0 和 2 还空出来了？”*</p>
 <p data-block-id="b-discrete-eq-reason">答案藏在<strong>离散查表</strong>的本质里：在连续概率论中，连续随机变量经过自身的 CDF 变换确实能严格变成均匀分布（见下方折叠补充）；但在数字图像中，同一个输入灰度级（例如上方实验图像中原灰度 $r_1=1$ 的全部 $157\,824$ 个像素）只凭灰度值根本无法拆分成两半，它们必须<strong>整桶搬家</strong>到同一个输出级 $s_1=3$（而 $r_0=0$ 直接映射到了 $s_0=1$，导致输出灰度 $0$ 和 $2$ 自然留空）。不仅拆不开，四舍五入还常常把多个相邻输入级合并进同一个输出桶——例如上面实验图像中原灰度 $5$（$52\,708$ 个）、$6$（$17\,499$ 个）和 $7$（$4\,069$ 个）乘 $7$ 四舍五入后全都映射到输出灰度 $7$，于是新灰度 $7$ 的频数就等于三桶之和：$52\,708 + 17\,499 + 4\,069 = 74\,276$。尽管柱高并不绝对相等，对比左右两幅图像与直方图可以清楚看到：原本挤在暗部的层次已经被宽阔地铺展到了整个灰度范围，怀中橘猫与人物服饰细节清晰浮现！</p>
 <h2 data-block-id="b-311a6000d2824492">5. 在 256 级真实图像上检验均衡化效果</h2>
 <p data-block-id="rev-20261108-eq-observe">现在把同一套查表算法应用到常规 8-bit（$L=256$，$L-1=255$）真实照片上。在下方实验中切换舞蹈图、薄雾山景图与低对比度种子图，同时观察图像细节、前后直方图以及输出 CDF 逼近对角直线的程度：</p></div>
${lab('equalization-image','256 级真实图像的直方图均衡化','切换不同测试图像，对比均衡化前后暗部衣褶、远山层次的显现效果，以及输入/输出直方图与 CDF 曲线的变化。')}
 <div class="reading">
 ${callout('b-2dbedb5febd6464c','什么时候全局均衡化反而“帮倒忙”？','均衡化完全听命于全图各灰度的像素数量占比。如果画面有大片纯黑或纯白背景（占了全图 80% 像素），背景灰度的 CDF 会一步跳升 0.8，把真正关心的小目标挤压到极窄范围，或者把暗背景里的微弱噪点强行拉亮成刺眼麻点。遇到这类情况，就需要改用下一节的直方图规定化或局部增强方法。')}
 ${disclosure('数学补充：连续随机变量下的严格均匀分布证明',H`<p data-block-id="b-7a5f72291305408d">设连续输入灰度 $r\in[0, L-1]$ 的概率密度函数为 $p_r(r)>0$，定义变换为累积分布积分：</p>${formula('b-ae43c44ec6994ae5','s=T(r)=(L-1)\\int_0^r p_r(w)\\,dw')}<p data-block-id="b-687dbcc4dd0a439c">由微积分基本定理，$\frac{ds}{dr}=(L-1)p_r(r)$。代入随机变量变换公式可得输出概率密度 $p_s(s)=p_r(r)\left|\frac{dr}{ds}\right|=\frac{1}{L-1}$，恰好是 $[0, L-1]$ 上的标准均匀分布。离散求和正是这一积分公式的数字近似。</p>`)}
 ${disclosure('手算易错提示：乱序频数表需先按灰度级升序排列',H`<p data-block-id="b-cda9fd8e4976478b">有些书面习题会故意按频数从大到小给出表格，例如依次列出灰度 <code>3, 4, 1, 2, 5, 0</code>（对应频数 <code>250, 225, 175, 125, 125, 100</code>）。手算第一步<strong>必须先按灰度值从小到大（0 到 5）重新排好顺序</strong>，再依次累加计算 CDF！</p>`)}
 ${quiz('equal','在上方实验课 L=8 真实图像的均衡化计算中，输入灰度 5（52708 个像素）、6（17499 个像素）和 7（4069 个像素）经过 round(7×CDF) 后都映射到输出灰度 7（其余输入级均小于 7），那么输出直方图中灰度 7 的像素频数是多少？',['52708','4069','74276'],2,'合并到同一输出灰度的像素全部保留，频数直接相加：52708 + 17499 + 4069 = 74276，全图总像素数依然守恒为 648000。')}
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
 </div>`},

 {id:'matching',num:'04',title:'直方图规定化',group:'上篇 · 灰度变换',source:'指定目标分布 · 双重 CDF 反查映射 · 跨批次色调对齐',body:()=>H`
 <div class="reading"><p data-block-id="b-5effc1b8e35e4b95">直方图均衡化一视同仁地追求把直方图铺平，但在很多实际应用里，“铺平”并不是我们想要的结果。看看下方的病理组织切片案例：你在甲医院的切片图像（左图）上训练好了一个肿瘤识别模型，实际部署时乙医院送来的切片（中图）由于染色液批次或扫描仪光照差异，整体色调偏淡偏亮。此时如果把中图直接做均衡化，对比度会变得过于浓烈失真；我们真正希望的是<strong>指定左图的灰度分布为模板，把待处理图像的直方图调整得和参考图尽量一致</strong>——这就是<strong>直方图规定化（Histogram Specification）</strong>，也叫<strong>直方图匹配（Histogram Matching）</strong>。</p>
 <div class="image-triple"><figure data-block-id="b-850d7d3a297a4f77" class="figure-stage"><img data-asset="histologyA" alt="标准参考病理切片外观"><figcaption>建模时的标准参考切片</figcaption></figure><figure data-block-id="b-83094bb8eb7d4149" class="figure-stage"><img data-asset="histologyB" alt="待处理偏淡病理切片外观"><figcaption>新批次输入的偏淡切片</figcaption></figure><figure data-block-id="b-a0b0f199f30f4e3d" class="figure-stage"><img data-asset="histologyC" alt="直方图匹配后的切片结果"><figcaption>向参考分布匹配后的结果</figcaption></figure></div>
 <h2 data-block-id="b-match-bridge-heading">以“累积位置 CDF”作为中转桥梁</h2>
 <p data-block-id="b-65fa2695e3984308">两张图的尺寸和画面内容完全不同，怎么把输入灰度 $r$ 映射到参考图的灰度 $z$ 上？秘诀依然是借助均衡化这个“中间人”：既然输入图可以通过自身的 CDF 变换 $s = T(r)$ 映射到 $[0,1]$ 累积比例轴上，参考图也可以算出它自己的 CDF 函数 $G(z)$，那么<strong>只要让输入像素与映射后的输出像素处在各自分布中相同的累积排位上</strong>，即令 $G(z) \approx T(r)$，反查一步就能得到目标灰度 $z$：</p>
 ${formula('b-8d512204718f48ea','s=T(r),\\qquad G(z)=s\\quad\\Longrightarrow\\quad z=G^{-1}\\big[T(r)\\big]','T(·) 为输入图像的累积分布，G(·) 为参考图像的累积分布。')}
 <p data-block-id="rev-20261108-match-example">在离散灰度级上，查表过程极其简单直观：假设输入图中某个灰度级的累积比例是 $T(r)=0.60$，我们就去翻看参考图的 CDF 表，寻找累积比例最接近 $0.60$ 的那个灰度级 $z$（例如参考灰度 $80$ 对应 $G(80)=0.55$，灰度 $100$ 对应 $G(100)=0.65$，距离同为 $0.05$ 时按约定取较小灰度 $80$）。对 $0\sim 255$ 的每一个输入级都这样反查一次，就建成了一张完整的规定化查找表。注意这一过程只对齐两幅图的统计分布，完全不需要两张图的景物在空间位置上对齐。</p></div>
 ${lab('matching-lab','灰度直方图匹配实验','分别选择一张输入图像和一张提供目标灰度分布的参考图像，观察右侧输出图的 CDF（绿/棕曲线）是如何向参考图 CDF 靠拢的。')}
 <div class="reading">
 ${quiz('match','对离散 8 位灰度图像做直方图规定化后，输出图像的直方图是否一定与参考图像的直方图逐级完全相等？',['一定完全相等','通常只是近似贴近，无法逐级严格相等'],1,'与均衡化同理，离散灰度级只能整桶映射而不能拆分像素，参考图的离散 CDF 也存在跳变台阶，因此得到的是在累积分布意义下最接近的离散近似匹配。')}</div>`},

 {id:'arithmetic',num:'05',title:'图像算术与渐变混合',group:'上篇 · 灰度变换',source:'逐像素四则运算 · 正片叠底 · 空间渐变遮罩混合',body:()=>H`
 <div class="reading"><p data-block-id="b-09bbbd7e8a4f4b6b">前面几节每次只处理一幅图像；当我们手头有两幅尺寸相同的图像 $A(x,y)$ 和 $B(x,y)$ 时，直接对它们<strong>同一坐标位置 $(x,y)$ 的像素值</strong>执行加、减、乘、除，就是<strong>图像算术运算（Image Arithmetic）</strong>。编写 MATLAB 代码时要特别注意：图像逐像素相乘、相除是<strong>数组点乘 <code>A .* B</code>、点除 <code>A ./ B</code></strong>，而不是线性代数里的行列矩阵乘法 <code>A * B</code>。</p>
 <p data-block-id="b-d525c95eafd04269">这几种基础算术在日常修图与科学分析中各有用处：两帧图像<strong>相减</strong> $|A-B|$ 可以迅速揪出监控画面里的移动物体或医学造影前后的血管变化；多帧含噪静态图像<strong>相加求平均</strong>可以抵消随机噪声；而修图软件图层面板里常见的<strong>正片叠底（Multiply）</strong>，则是把两幅 <code>0–255</code> 图像归一化相乘后再放回 8 位范围：</p>
 ${formula('b-37fb248ec74e4dbd','C(x,y)=\\frac{A(x,y)\\cdot B(x,y)}{255},\\qquad C(x,y)=m\\,A(x,y)+(1-m)\\,B(x,y)','左式为正片叠底（白色 255 相当于乘 1 透明保留下层，黑色 0 则变黑）；右式为权重 m ∈ [0, 1] 的线性混合。')}
 <h2 data-block-id="b-6db0178729434ec5">从常数透明度到空间渐变遮罩（Mask）</h2>
 <p data-block-id="b-5c6528656935460e">线性混合式 $C = mA + (1-m)B$ 中，如果权重 $m$ 是一个全图固定的常数（比如 $m=0.4$），就相当于把半透明的图层 $A$ 均匀叠在图层 $B$ 上，常用作分割标签图（Labelmap）或病灶热力图（Heatmap）在原图上的半透明可视化叠加。</p>
 <p data-block-id="b-53ff7aa3eb7b47d9">更巧妙的玩法是让权重随空间位置变化，写成一张取值在 $[0,1]$ 之间的<strong>权重遮罩图 $m(x,y)$</strong>：</p>
 ${formula('b-922fadfac6c840ff','C(x,y)=m(x,y)\\,A(x,y)+\\big[1-m(x,y)\\big]\\,B(x,y)')}
 <p data-block-id="rev-20261108-blend-observe">只要让 $m(x,y)$ 从左边缘的 $1$ 平滑递减到右边缘的 $0$，左侧画面就完全取自图 $A$，右侧完全取自图 $B$，中间地带无缝交融——海报设计里的“羽化拼接”和第六章局部调色中的“软遮罩”用的全都是这同一个公式。在下方实验中切换三种混合模式试一试：</p></div>
${lab('arithmetic-lab','双图算术与空间渐变遮罩混合','切换“横向渐变遮罩”“常数权重”与“正片叠底”，拖动滑块观察下方白色/灰色遮罩图 m(x,y) 是如何控制两幅图像融合比例的。')}
 <div class="reading">
 ${callout('b-eca26508839645de','从上篇走向下篇：为什么只看单点还不够？','回顾上篇学过的所有灰度变换与直方图方法，它们都有一个共同局限：只要两个像素原来的灰度相等（比如同为 220），输出就必定相同。可如果其中一个 220 是暗背景里讨厌的孤立白噪点，另一个 220 却是电路板上重要的白色导电细线呢？想区分它们，就必须去看看这个像素周围的“邻居”长什么样——这正是下篇“空间滤波”要解决的核心问题。')}
 ${quiz('blend','在线性混合公式 C = m·A + (1 − m)·B 中，当某像素处的遮罩权重 m = 0.25 时，输出像素中图 A 与图 B 的贡献占比分别是多少？',['图 A 占 75%，图 B 占 25%','图 A 占 25%，图 B 占 75%'],1,'直接代入 m = 0.25 得 C = 0.25A + 0.75B，因此图 A 贡献四分之一，图 B 贡献四分之三。')}</div>`},

 {id:'convolution',num:'06',title:'邻域、相关与卷积',group:'下篇 · 空间滤波',source:'滑动邻域窗口 · 核翻转 180° 与冲激响应 · 四种边界填充',body:()=>H`
 <div class="reading"><p data-block-id="rev-20261108-neighborhood-example">承接上一节末尾的问题：假设夜空里有一颗孤立白噪点（中心灰度 $100$，周围 8 个邻居全是 $10$），同时还有一条宽亮带上的像素（中心和周围 8 个邻居全都是 $100$）。如果我们不再只看中心点自己，而是把中心连同周围一圈共 $3\times 3=9$ 个像素加起来求平均：孤立噪点处算出 $(8\times 10 + 100)/9 = 20$，一下子暗下去融入了背景；而亮带内部算出 $(9\times 100)/9 = 100$，依然明亮如初！</p>
 <p data-block-id="b-21e42127596f411d">这种<strong>在每个像素位置放一个小窗口，用预设规则组合窗口内所有邻居来计算当前位置新像素值</strong>的方法，就叫做<strong>空间滤波（Spatial Filtering）</strong>。当组合规则是“对应位置乘上固定权重再相加”时，称为<strong>线性空间滤波</strong>，那个装满权重的 $m\times n$ 小矩阵 $w$ 就叫做<strong>滤波核（Filter Kernel，也称模板或掩膜）</strong>。</p>
 <h2 data-block-id="b-53c348b9349e4de6">1. 空间相关（Correlation）与空间卷积（Convolution）</h2>
 <p data-block-id="b-d6897ad8754d479a">把奇数尺寸 $m\times n$（设 $m=2a+1, n=2b+1$）的滤波核 $w$ 的中心原点对准输入图像的 $(x,y)$ 位置，直接将核系数 $w(s,t)$ 与下方压住的图像像素 $f(x+s,y+t)$ 逐项相乘再求和，这个直观的滑动乘加运算在数学上叫做<strong>相关（Correlation）</strong>：</p>
 ${formula('b-9aa3a2480d89446b','g_{\\mathrm{corr}}(x,y)=(w\\,\\vec{\\star}\\,f)(x,y)=\\sum_{s=-a}^{a}\\sum_{t=-b}^{b}w(s,t)\\,f(x+s,y+t)','注意：所有输出位置 g(x,y) 的计算都读取原始输入图像 f，绝不能算出一格就原地覆盖 f，否则后续邻域读到的就是已被污染的值。')}
 <p data-block-id="b-bdde856775a74a56">而信号处理中更常提及的<strong>卷积（Convolution）</strong>，定义式与相关只有一个符号之差——把 $f(x+s,y+t)$ 里的加号换成了减号：</p>
 ${formula('b-3bbf3c707c164d52','g_{\\mathrm{conv}}(x,y)=(w * f)(x,y)=\\sum_{s=-a}^{a}\\sum_{t=-b}^{b}w(s,t)\\,f(x-s,y-t)')}
 <p data-block-id="b-9383d8d40e9e491f"><strong>为什么要多此一举地把加号改成减号（等价于先把滤波核绕中心旋转 180°，再做普通相关）？</strong>一个简洁的“单位脉冲测试”可以把原因照得一清二楚：在一张全黑（全 $0$）的 $5\times 5$ 图像正中央放唯一一个值为 $1$ 的亮点，然后拿一个不对称的 <code>1~9</code> 滤波核滑过去。在下面的实验中亲手对比“相关”和“卷积”的输出矩阵：</p></div>
 ${lab('convolution-lab','用单位脉冲看懂“相关”与“卷积”的区别','输入固定为 5×5 中心单位脉冲、边界补零、滤波核固定为非对称 1–9 核；切换“相关”与“卷积（旋转核 180°）”对比输出矩阵的数字朝向，点击输出矩阵任意格子可查看该位置的九项乘加算式。')}
 <div class="reading"><p data-block-id="b-conv-flip-reason">看到了吗？如果不翻转核直接做<strong>相关</strong>，单位脉冲的输出居然变成了倒过来的 <code>9~1</code>！而先把核旋转 180° 再滑窗（即<strong>卷积</strong>），单位脉冲激发出的响应（称为系统的冲激响应）才原原本本地还原出滤波核自身的朝向 <code>1~9</code>。不仅如此，只有经过这次翻转，卷积才具备漂亮的<strong>交换律</strong>（$f*w = w*f$）与<strong>结合律</strong>（$(f*w_1)*w_2 = f*(w_1*w_2)$，可以把连续两次滤波合并成一个等效核），并与第四章的傅里叶卷积定理严丝合缝地对应起来。</p>
 ${callout('b-31af5edf384e4563','易错辨析：什么时候相关与卷积结果完全相同？',H`初学者常误以为“只要滤波核轴对称，卷积就与相关一致”——这是<strong>不对的</strong>！例如上下对称但左右不对称的核，旋转 180° 后左右仍会颠倒。只有当滤波核满足<strong>中心对称</strong>（即 $w(s,t)=w(-s,-t)$，绕中心旋转 180° 后与自身完全重合，如均值核、高斯核、标准拉普拉斯核）时，相关与卷积的结果才完全一致。`)}
 <h2 data-block-id="b-ba8c8873bcc74d34">2. 线性滤波 vs. 非线性滤波</h2>
 <p data-block-id="b-8b9c49072d05418c">固定权重的滑动乘加本质上是窗口内各像素的<strong>固定线性组合</strong>，因此称为线性空间滤波；而后面马上要学到的中值滤波、最大值滤波与最小值滤波虽然同样使用滑动窗口，但求取邻域的<strong>最大值、最小值或中位数</strong>都依赖数值排序比较，无法表示为一组像素的固定线性组合。因此这类排序统计滤波器属于<strong>非线性空间滤波</strong>，不能写成固定滤波核的卷积，也不能直接套用第四章的频域卷积定理。</p>
 <h2 data-block-id="b-000c496ae33f4368">3. 图像边缘不够放窗口怎么办？（边界填充 Padding）</h2>
 <p data-block-id="b-b6697243ffd44f29">当 $m\times n$ 窗口的中心滑到图像最外圈边缘时，窗口有一半悬在图像外面。为了让输出图像保持与原图相同的 $M\times N$ 尺寸，计算前需要先在图像四周向外扩展一圈虚拟像素（对 $3\times 3$ 核只需向外扩 $1$ 圈；一般地，纵向扩 $a=(m-1)/2$ 行，横向扩 $b=(n-1)/2$ 列）。工程上（如 MATLAB 的 <code>padarray</code>）最常用的边界填充策略有四种：</p>
 <ul>
 <li data-block-id="b-pad-zero"><strong>补零填充（Zero padding）</strong>：图像外一律填 $0$。实现最简单，但若原图边缘较亮，平滑滤波后图像四周会因为混入了黑边而出现一圈暗框；</li>
 <li data-block-id="b-pad-sym"><strong>镜像对称填充（Symmetric）</strong>：以图像边界为镜面将内部像素向外翻转映射，边缘过渡最为柔和自然；</li>
 <li data-block-id="b-pad-rep"><strong>复制填充（Replicate）</strong>：直接把最外侧边缘像素的值向外延伸复制，能自然避免黑框；</li>
 <li data-block-id="b-pad-circ"><strong>周期延拓（Circular）</strong>：把图像看作上下、左右首尾相接的周期平铺瓷砖，超出右边界就去最左边取像素——这正是第四章离散傅里叶变换默认隐含的边界方式。</li>
 </ul>
 ${assetFigure('b-ch3-padding-modes-fig','padding-four-modes','四种边界扩展方式的直观对比（白框内为原始图像，从左至右依次为：补零填充、镜像对称填充、复制填充与周期延拓）')}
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
 ${quiz('conv','下列哪一个条件能够保证任意输入图像与核 w 做“相关”和做“卷积”得到完全相同的结果？',['核 w 仅关于水平轴或垂直轴对称','核 w 关于原点中心对称（即旋转 180° 后保持不变）','核 w 的所有元素之和等于 1'],1,'卷积等价于先把核旋转 180° 再做相关，因此充要条件是核绕中心旋转 180° 后与原核逐元素相等（中心对称）。')}</div>`},

 {id:'separable',num:'07',title:'可分离滤波核',group:'下篇 · 空间滤波',source:'秩 1 矩阵判据 · 行列外积分解 · 两次一维卷积加速',body:()=>H`
 <div class="reading"><p data-block-id="b-fbcf81b103af450c">在高清图像上使用大尺寸滤波核（比如用 $43\times 43$ 的高斯核做强模糊）时，直接二维卷积的计算开销非常可观：对于 $M\times N$ 的图像和 $m\times n$ 的核，每个像素要做 $mn$ 次乘法，全图总共需要 $C_1 = M N m n$ 次乘法。有没有办法在不改变任何数学结果的前提下，大幅削减计算量？</p>
 <p data-block-id="rev-20261108-separable-example">借助卷积的结合律，如果一个二维滤波核 $w$ 恰好能拆成一个<strong>列向量 $\mathbf{v}$（$m\times 1$）与一个行向量 $\mathbf{w}^T$（$1\times n$）的外积</strong>，即 $w = \mathbf{v}\mathbf{w}^T$，我们就称它是<strong>可分离滤波核（Separable Kernel）</strong>：</p>
 ${formula('b-14fa534b5e484c69','w=\\mathbf{v}\\mathbf{w}^T,\\qquad \\begin{bmatrix}1&2&1\\\\2&4&2\\\\1&2&1\\end{bmatrix}=\\begin{bmatrix}1\\\\2\\\\1\\end{bmatrix}\\begin{bmatrix}1&2&1\\end{bmatrix}')}
 <p data-block-id="b-6e23d0457af1405a">一旦核可以这样拆分，二维卷积 $f * (\mathbf{v} * \mathbf{w}^T)$ 就能分两步走：<strong>先用一维行核对每行做横向滤波，再对所得中间图像的每列用一维列核做纵向滤波</strong>。拿三行小矩阵 $\bigl[\begin{smallmatrix}1&2&3\\4&5&6\\7&8&9\end{smallmatrix}\bigr]$ 验算一下中心点：先每行按 $[1,2,1]/4$ 加权，三行分别算出中间列 $[2, 5, 8]^T$；再沿列按 $[1,2,1]^T/4$ 加权，得出 $(2 + 2\times 5 + 8)/4 = 5$——和直接用 $3\times 3$ 二维核除以 $16$ 算出的 $80/16 = 5$ 分毫不差！而全图乘法次数却从 $MNmn$ 降到了 $C_2 = MN(m+n)$，加速比高达 $\frac{mn}{m+n}$：对于 $43\times 43$ 的大核，计算量瞬间缩减为原来的 $\frac{43+43}{43\times 43} \approx \frac{1}{21.5}$，快了二十多倍！</p>
 <h2 data-block-id="b-d87071102a2b4059">如何快速判断一个核是否可分离？</h2>
 <p data-block-id="b-4e4ddf9664854f05">在线性代数中，非零矩阵能写成“一列乘一行”当且仅当它的<strong>矩阵秩为 1（$\operatorname{rank}(w)=1$，即所有行成比例、所有列也成比例）</strong>。手算检验和分解只需按以下三步操作：</p>
 <ol>
 <li data-block-id="b-sep-step1">在核 $w$ 中任找一个非零元素，记其数值为 $E$；</li>
 <li data-block-id="b-sep-step2">直接把 $E$ 所在的整列取出记为列向量 $\mathbf{c}$，所在的整行取出记为行向量 $\mathbf{r}$；</li>
 <li data-block-id="b-sep-step3">计算外积 $\frac{1}{E}\mathbf{c}\mathbf{r}$：<strong>如果算出的矩阵与原核 $w$ 每一个位置都相等</strong>，则该核可分离，令 $\mathbf{v}=\mathbf{c}$、$\mathbf{w}^T=\mathbf{r}/E$ 即完成分解；只要有一处对不上，说明秩大于 1，不可分离。</li>
 </ol>
 <p data-block-id="b-d2f0cc9019354920">常见的盒式均值核与二维高斯核 $e^{-(s^2+t^2)/(2\sigma^2)} = e^{-s^2/(2\sigma^2)}\cdot e^{-t^2/(2\sigma^2)}$ 天生都是可分离的（这也是工程中高斯模糊极快的原因）；而标准 4-邻域拉普拉斯核 $\bigl[\begin{smallmatrix}0&1&0\\1&-4&1\\0&1&0\end{smallmatrix}\bigr]$ 秩大于 1，不可分离。在下方实验中试着改动 $3\times 4$ 示例核中的任意一个数字，看看外积恢复误差如何变化：</p></div>
 ${lab('separable-lab','秩 1 判据与可分离核分解验证','默认展示一个可精确分离的 3×4 滤波核；试着将任意一个格子改成别的数字，观察右侧由 cr/E 恢复的矩阵为何不再等于原核。')}
 <div class="reading">${quiz('sep','若一个 3×4 的滤波核满足可分离条件，拆成两次一维滤波后，每个输出像素的乘法次数从多少次降为多少次？',['从 12 次降为 7 次','从 12 次降为 3 次','从 7 次变为 12 次'],0,'直接二维计算每像素需 3 × 4 = 12 次乘法；拆成列（3 次）与行（4 次）两步一维滤波后，每像素只需 3 + 4 = 7 次乘法。')}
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
 })}</div>`},

 {id:'smoothing',num:'08',title:'平滑与排序统计滤波',group:'下篇 · 空间滤波',source:'盒式与高斯线性平滑 · 中值与极值排序滤波 · 保边去噪权衡',body:()=>H`
 <div class="reading"><p data-block-id="b-de49f22006154e80">弄懂了滑动窗口的运算机制，我们正式用它来解决第一类实际任务：<strong>平滑与去噪（Smoothing）</strong>。基本思想很简单——随机噪点往往是孤立突变的，而真实景物的灰度在局部小范围内大多平缓相近；用邻域像素互相“拉一把”，就能抚平突兀的毛刺。不过，组合邻域像素既有“加权求平均”的线性路线，也有“排队挑代表”的非线性路线，它们面对不同噪声时表现截然不同。</p>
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
 <p data-block-id="b-e7dfdb603eca4bde">既然能取队伍正中间的第 50% 分位，自然也能取队首或队尾：<strong>最小值滤波（Min Filter）</strong>专挑窗口里最暗的值，能一口吃掉纯白“盐噪声”（同时会让亮物体收缩一圈）；<strong>最大值滤波（Max Filter）</strong>专挑最亮的值，能吃掉纯黑“胡椒噪声”（同时让亮物体扩张一圈——这其实就是第九章灰度腐蚀与膨胀的雏形！）。</p>
 <p data-block-id="b-0368d27334cb4797">〔拓展〕此外，在线性高斯平滑的基础上还能演化出一种兼顾“平滑平坦区”与“拒绝跨边缘模糊”的非线性工具——<strong>双边滤波（Bilateral Filter）</strong>。普通高斯滤波只看空间距离：哪怕邻居像素跨过了明暗悬殊的物体边界，只要离得近就照样给高权重，所以边缘一定会变糊。双边滤波在此基础上多乘了一项“灰度相似度高斯权重”：</p>
 ${formula('b-e0a82833d14d4167','g(p)=\\frac{\\sum_{q\\in S_p}w_s(\\|p-q\\|)\\,w_r(|f(p)-f(q)|)\\,f(q)}{\\sum_{q\\in S_p}w_s(\\|p-q\\|)\\,w_r(|f(p)-f(q)|)}')}
 <p data-block-id="b-bda09bdd92874327">只有“位置既近（$w_s$ 大）、灰度又差不多（$w_r$ 大）”的同类像素才会互相平均；一旦跨越边缘导致灰度差 $|f(p)-f(q)|$ 很大，$w_r$ 迅速衰减趋近于 $0$，自动切断跨边界混色，从而实现经典的“磨皮保边”效果。现在到下方的含噪小猫与电路板图像上亲自比一比这几类滤波器的表现：</p></div>
${lab('smoothing-lab','平滑滤波与排序统计去噪对比','先在含椒盐噪声的电路板与小猫图像上对比“中值”与“均值/高斯”的去噪和保边差异，也可切换最小值、最大值与“双边〔拓展〕”；点击图像可查看选中像素邻域的具体排序或求和过程，并可展开底部“反复平滑与核归一化”探究实验。')}
 <div class="reading">
 ${disclosure('查看不同窗口尺寸下的盒式均值滤波模糊对照',assetFigure('b-59833f009c074b82','testReference','测试原图及 3×3、11×11、21×21 盒式均值滤波随窗口增大逐渐模糊的效果'))}
 ${quiz('median','用 3×3 中值滤波器处理含噪电路板图像时，它能否在去除孤立椒盐噪点的同时，保证绝对不损伤任何单像素宽的细导线？',['能保证','不能保证，窗口内占少数的细线像素同样可能在排序中被替换掉'],1,'3×3 窗口共 9 个像素，一条穿过中心的单像素细线只占 3 个像素（不足半数 5 个），中位数仍会落到背景灰度上，导致细线断裂或尖角变钝。')}</div>`},

 {id:'derivatives',num:'09',title:'差分与图像细节',group:'下篇 · 空间滤波',source:'一阶与二阶有限差分 · 斜坡与阶跃边缘响应 · 零交叉特性',body:()=>H`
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
 })}</div>`},

 {id:'sharpening',num:'10',title:'拉普拉斯锐化',group:'下篇 · 空间滤波',source:'拉普拉斯二阶算子 · 带符号响应可视化 · 单核合成锐化',body:()=>H`
 <div class="reading"><p data-block-id="b-b9f25c0432df4285">把上一节的一维二阶差分沿横向 $x$ 和纵向 $y$ 直接相加，就得到了二维图像中最简洁的各向同性（旋转不变）二阶微分算子——<strong>拉普拉斯算子（Laplacian）</strong>：</p>
 ${formula('b-lap-def-formula','\\nabla^2 f(x,y)=\\frac{\\partial^2 f}{\\partial x^2}+\\frac{\\partial^2 f}{\\partial y^2}=\\big[f(x+1,y)+f(x-1,y)+f(x,y+1)+f(x,y-1)\\big]-4f(x,y)')}
 <p data-block-id="b-6bff1ed5d22d417d">写成 $3\times 3$ 空间滤波核，就是上下左右为 $1$、中心为 $-4$ 的四邻域核 $L_4$（若把四个对角邻居也一并纳入，中心则改为 $-8$，得到八邻域核 $L_8$，核内所有权重之和始终等于 $0$）。</p>
 <h2 data-block-id="b-why-subtract-lap">1. 锐化公式里到底是“加”还是“减”拉普拉斯？</h2>
 <div data-block-id="b-ch3-1d-sharpen-fig" data-block-kind="object" class="reading-figure">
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
<p class="note" style="margin-top:8px">一维斜坡边缘的二阶微分锐化机理（第三行灰色虚线为原模糊剖面对照）：减去 k·Δ²f 后，暗侧正峰被减去而向下凹出更黑的下冲谷，亮侧负谷被减去（负负得正）而向上拱出更白的上冲峰，交界过渡斜率显著变陡，右侧对应的灰度条带随之呈现出清晰锐利的边缘反差。</p>
</div>
 <p data-block-id="rev-20261108-sharp-example">很多同学背公式时总记混正负号，其实根本不用死记，拿一个四点阶跃边缘 <code>[50, 50, 100, 100]</code> 算一下就永远不会错：在暗侧边缘点 <code>50</code> 处，二阶差分算出 $100 + 50 - 2\times 50 = +50$；在亮侧边缘点 <code>100</code> 处，算出 $100 + 50 - 2\times 100 = -50$。我们想要“锐化”边缘，就是希望<strong>暗侧更暗、亮侧更亮</strong>，把交界处的反差撑大！于是自然应该用<strong>原图减去二阶差分</strong>：暗侧 $50 - (+50) = 0$（更暗了），亮侧 $100 - (-50) = 150$（更亮了），原本只有 $50$ 的明暗落差一下子跃升到了 $150$！</p>
 ${formula('b-43f346539b374aef','L_4=\\begin{bmatrix}0&1&0\\\\1&-4&1\\\\0&1&0\\end{bmatrix},\\quad L_8=\\begin{bmatrix}1&1&1\\\\1&-8&1\\\\1&1&1\\end{bmatrix},\\qquad g(x,y)=f(x,y)-\\alpha\\,(L*f)(x,y)','当核中心系数为负（−4 或 −8）时，锐化公式取减号（α ≥ 0 控制锐化强度）；若教科书或软件采用中心为 +4/+8 的相反核，公式相应改为加号即可。')}
 <h2 data-block-id="b-67ac59d2f0694bc6">2. 区分“看响应图”与“算锐化图”</h2>
 <p data-block-id="b-03542bd610114f27">在把拉普拉斯滤波结果单独画到屏幕上观察时，有一个极易混淆的关键细节：拉普拉斯本身的响应既有正数也有负数，平坦月海全为 $0$。单独把响应图渲染给人眼看时，由于显示器无法显示负亮度，我们常把 $0$ 平移到中灰色 <code>128</code>（<strong>零中心显示</strong>：负值偏黑、正值偏白），或者取<strong>绝对值显示</strong>、<strong>截断负值显示</strong>；但<strong>在代入 $g = f - \alpha(L*f)$ 合成锐化图像时，必须原封不动地使用带正负号的真实浮点响应</strong>——倘若先把负响应砍成 $0$ 或取了绝对值再去减，亮侧边缘非但不会变亮，反而全被减暗了！</p>
 <p data-block-id="b-moon-lab-intro">在下方经典的月球北极环形山图像上，先切换“仅改变响应图显示”观察中间拉普拉斯响应图在三种可视化方式下的外观差异，再调节锐化强度 $\alpha$ 验证右侧合成锐化图始终基于真实带符号响应计算：</p></div>
 ${lab('sharpening-lab','月球环形山拉普拉斯锐化实验','切换 4 邻域与 8 邻域核（8 邻域对斜向边缘响应更强），拖动 α 观察锐化强度变化；尝试切换“仅改变响应图显示”下拉框，验证它只改变中间面板的观察方式而不影响右侧真实锐化结果。')}
 <div class="reading"><h2 data-block-id="b-cbfa60589ce24b29">3. 合并成一步：单核锐化滤波器</h2>
 <p data-block-id="b-83e0c201ca014a2c">最后看一个很实用的合成技巧：既然原图本身等于和中心为 $1$ 的单位脉冲核 $\delta$ 做卷积，而卷积又满足线性分配律，那么“先算拉普拉斯、再从原图里减掉”这两步能不能直接合成<strong>一次空间卷积</strong>？当然可以！</p>
 ${formula('b-1b6c957b2cd344b9','g=f-\\alpha(L_4*f)=(\\delta-\\alpha L_4)*f,\\qquad \\text{当 }\\alpha=1\\text{ 时合成核为 }\\begin{bmatrix}0&-1&0\\\\-1&5&-1\\\\0&-1&0\\end{bmatrix}')}
 <p data-block-id="b-sharp-sum-one">看一眼合成核的系数之和：$5 - 1 - 1 - 1 - 1 = 1$！这与 3.8 节讲的“核系数之和等于 $1$ 保持平坦区平均亮度不变”完美呼应——平坦区域经过该核后毫发无损，而在明暗交界处则自动完成了“中心放大、四周抑制”的边缘锐化。</p>
 ${disclosure('查看月球北极原图与 8 邻域拉普拉斯锐化对照',`<div class="image-pair"><figure data-block-id="b-d6083b6a56ab410a" class="figure-stage"><img data-asset="moon" alt="月面原图"><figcaption>月球北极原图</figcaption></figure><figure data-block-id="b-9c5a3d0867c54857" class="figure-stage"><img data-asset="moonResult" alt="8邻域拉普拉斯锐化结果"><figcaption>8 邻域拉普拉斯锐化结果</figcaption></figure></div>`)}
 ${quiz('sharp','在计算拉普拉斯锐化图像 g = f − L₄ * f 时，如果误将拉普拉斯响应取了绝对值 g = f − |L₄ * f|，会发生什么？',['结果完全相同，而且不用担心负数','算法被破坏：原本应该提亮的亮侧边缘也被减暗，边缘出现双暗线失真'],1,'锐化依靠暗侧正响应被减去（更暗）、亮侧负响应被减去（负负得正而更亮）来拉开反差；一旦取绝对值，亮侧也变成减正数，明暗对比机制就失效了。')}</div>`}
]);
