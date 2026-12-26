/* 第 14 章：图像生成基础 */
'use strict';

cp('14','0','ch14-intro','图像生成基础导读','拉普拉斯金字塔与泊松无缝融合 · 三角网格光栅化 · 超分辨率重建 · GAN / CycleGAN 与 3D 高斯泼溅*',reading(H`
<p data-block-id="b-ch14-intro-lead">回顾全书前十三章的知识版图：第 1 章至第 10 章探讨<strong>“输入图像 $\to$ 输出图像”</strong>的数字图像处理（增强、复原、压缩与分割）；第 11 章至第 13 章探讨<strong>“输入图像 $\to$ 结构化特征、三维几何或运动轨迹”</strong>的计算机视觉分析；而本章我们将视角翻转过来，迈入<strong>“从局部梯度约束、三维几何模型或低维潜变量分布出发，合成与渲染全新图像”</strong>的<strong>图像生成基础（Image Generation Fundamentals）</strong>。遵循“先传统物理与几何建模、后现代数据驱动生成”的认知脉络，全章四节依次串联起从经典梯度域编辑、正向三角网格渲染到现代对抗生成与实时三维辐射场合成的核心思想：</p>

<figure data-block-id="b-ch14-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 208" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第14章图像生成基础由传统到现代的演进脉络图">
  <defs>
    <marker id="ch14-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch14-arro" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#9c4c27"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- 14.1 -->
    <rect x="18" y="16" width="342" height="78" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="189" y="39" font-size="12.2" font-weight="700" fill="#176d67">14.1 传统图像合成与三维图形渲染基础</text>
    <text x="189" y="59" font-size="10.2" fill="#223e37">拉普拉斯金字塔多尺度融合 · 梯度域泊松融合 Δf = ∇·v</text>
    <text x="189" y="77" font-size="10.1" fill="#466960">三维曲面三角形网格近似 → 透视投影 → 重心坐标插值与 Z-Buffer</text>

    <path d="M360,55 L388,55" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch14-arr)"/>

    <!-- 14.2 -->
    <rect x="390" y="16" width="342" height="78" rx="7" fill="#f7f5ee" stroke="#7a6f48" stroke-width="1.6"/>
    <text x="561" y="39" font-size="12.2" font-weight="700" fill="#574d2c">14.2 图像超分辨率重建：从多项式插值到感知生成</text>
    <text x="561" y="59" font-size="10.4" fill="#3d3722">病态降采样逆问题 · 传统插值高频极限 · 稀疏字典与 SRCNN</text>
    <text x="561" y="77" font-size="10.1" fill="#5c5334">像素均方误差（MSE）条件期望平滑效应 → 感知损失与对抗超分</text>

    <!-- 14.3 -->
    <rect x="18" y="114" width="342" height="78" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="189" y="137" font-size="12.2" font-weight="700" fill="#9c4c27">14.3 生成对抗网络与跨域图像翻译：GAN 与 CycleGAN</text>
    <text x="189" y="157" font-size="10.4" fill="#473226">生成器 G 与判别器 D 极小极大博弈 · 成对条件翻译 pix2pix</text>
    <text x="189" y="175" font-size="10.1" fill="#6f5344">无配对双向循环一致性损失 F(G(x)) ≈ x · 去噪扩散模型演进简述</text>

    <path d="M360,153 L388,153" fill="none" stroke="#9c4c27" stroke-width="1.8" marker-end="url(#ch14-arro)"/>

    <!-- 14.4 -->
    <rect x="390" y="114" width="342" height="78" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="561" y="137" font-size="12.2" font-weight="700" fill="#27477a">14.4 三维场景表征与新视角合成：从 NeRF 到 3D 高斯泼溅 *</text>
    <text x="561" y="157" font-size="10.4" fill="#1f3456">显式三角网格 vs. 隐式神经辐射场（NeRF 体渲染射线采样）</text>
    <text x="561" y="175" font-size="10.1" fill="#3a5278">3D 各向异性高斯椭球 Σ = RSSᵀRᵀ · 雅可比平面泼溅与实时分块 α 混合</text>
  </g>
</svg>
<figcaption>第 14 章知识脉络：从传统梯度域泊松方程合成与正向三维网格光栅化起步，过渡到单图超分辨率先验重建、GAN / CycleGAN 对抗图像生成，最终汇合于可微三维高斯泼溅新视角渲染</figcaption>
</figure>

<h2 data-block-id="b-ch14-intro-story">全章四节的递进脉络</h2>
<p data-block-id="b-ch14-intro-p1"><a href="#traditional-blending-rendering">14.1 节（传统图像合成与三维图形渲染基础）</a>立足以显式数学物理模型驱动的两块传统基石：一方面在二维图像无缝合成中，依次讲解<strong>拉普拉斯金字塔多尺度图像融合</strong>（“粗层宽带融底色、细层窄带保纹理”）与求解带边界约束离散拉普拉斯方程的<strong>梯度域泊松无缝融合（Poisson Blending）</strong>；另一方面在三维到二维的正向计算机图形学中，阐明为何普遍采用<strong>三角形网格（Triangle Mesh）</strong>近似复杂曲面，并串起针孔透视投影、<strong>重心坐标属性插值</strong>与 <strong>Z-Buffer 深度消隐</strong>的标准光栅化渲染管线。</p>
<p data-block-id="b-ch14-intro-p2"><a href="#super-resolution">14.2 节（图像超分辨率重建）</a>充当从传统插值通往深度学习生成的天然桥梁：从欠定逆问题出发解释为何传统插值无法恢复丢失的高频细节，进而在剖析端到端卷积网络（如 SRCNN）时点破一个极具启发性的核心矛盾——<strong>最小化像素级均方误差（MSE）虽能刷高 PSNR 指标，却会输出所有可能高频纹理的条件均值而显得模糊</strong>，由此自然引出感知损失与生成对抗机制。<a href="#gan-cyclegan-synthesis">14.3 节（生成对抗网络与跨域图像翻译）</a>系统讲解 <strong>GAN</strong> 的生成器—判别器零和博弈原理、成对条件生成 <code>pix2pix</code> 以及无需成对训练数据即可凭借<strong>循环一致性损失</strong>实现油画与照片互转的 <strong>CycleGAN</strong>（并简述去噪扩散模型的发展脉络）。最后，<a href="#gaussian-splatting-3d">14.4 节（从 NeRF 到 3D 高斯泼溅 *）</a>将第 12 章的多视图相机几何、14.1 节的光栅化渲染与现代梯度优化融为一体，解析 <strong>3D Gaussian Splatting（3DGS）</strong>如何用显式三维高斯椭球实现照片级实时新视角合成。</p>

<h2 data-block-id="b-ch14-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch14-goal-1">理解梯度域泊松图像融合“保持源区域内部梯度场、严格衔接目标背景边界像素”的变分与离散线性方程原理；掌握三维曲面三角形网格近似的优势、屏幕光栅化重心坐标插值判据与 Z-Buffer 逐像素消隐机制。</li>
  <li data-block-id="b-ch14-goal-2">理解图像超分辨率重建的病态逆问题本质，能从条件数学期望角度解释纯像素 $L_2$/MSE 损失导致高频纹理平滑化的成因，理解感知损失与对抗损失的作用及真实性风险边界。</li>
  <li data-block-id="b-ch14-goal-3">掌握 GAN 生成器与判别器的极小极大博弈目标及模式崩溃概念；深刻理解 CycleGAN 在缺乏成对训练图像时如何通过正向与反向翻译器的循环一致性损失保留输入图像的空间结构；了解 NeRF 与 3D 高斯泼溅在场景表征形式与渲染效率上的核心差异。</li>
</ul>

<h2 data-block-id="b-ch14-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch14-qp-list">
  <li><strong>金字塔多尺度融合、泊松融合与三角网格光栅化</strong>：<strong>拉普拉斯金字塔融合</strong>将底色低频与表皮高频分层采用不同过渡带宽消除拼接重影；<strong>泊松融合</strong>在区域 $\Omega$ 内最小化 $\|\nabla f - \mathbf{v}\|_2^2$ 并固定边界 $f|_{\partial\Omega}=f^*|_{\partial\Omega}$（等价于求解离散泊松方程 $\Delta f = \nabla\cdot\mathbf{v}$）使抠图贴片色调自动融入异色背景；三维图形渲染普遍以<strong>三角形网格</strong>逼近曲面（三点必共面且内部属性呈仿射线性），投影至屏幕栅格后用<strong>重心坐标 $(\alpha,\beta,\gamma \ge 0)$</strong> 判定内点并插值属性，配合 <strong>Z-Buffer</strong> 逐像素比较深度解决前后穿插遮挡。<a class="qp-ref" href="#traditional-blending-rendering">14.1 节</a></li>
  <li><strong>超分辨率重建与 MSE 平滑悖论</strong>：双线性/双三次插值属固定低通核，无法生成截止频率之上的高频分量；深度回归超分若仅最小化像素级 <strong>$L_2$/MSE 损失</strong>，其理论最优解为多种潜在高清纹理的<strong>条件均值 $\mathbb{E}[I_{\mathrm{HR}}\mid I_{\mathrm{LR}}]$</strong>（PSNR 高但毛发细节平滑模糊），引入预训练特征<strong>感知损失</strong>与对抗损失方可生成锐利纹理。<a class="qp-ref" href="#super-resolution">14.2 节</a></li>
  <li><strong>GAN 零和博弈与 CycleGAN 循环一致性</strong>：<strong>GAN</strong> 通过生成器 $G$“造假”与判别器 $D$“鉴伪”的 $\min_G\max_D$ 博弈隐式逼近真实图像分布；面对无成对对齐样本的跨域图像翻译，<strong>CycleGAN</strong> 同时训练 $G:X\to Y$ 与 $F:Y\to X$ 并施加<strong>循环一致性损失 $\|F(G(x))-x\|_1 + \|G(F(y))-y\|_1$</strong>，防止生成图像丢失原图主体几何构图。<a class="qp-ref" href="#gan-cyclegan-synthesis">14.3 节</a></li>
  <li><strong>NeRF 与 3D 高斯泼溅（3DGS）</strong>：<strong>NeRF</strong> 用隐式 MLP 编码连续体密度与视角颜色，每像素需沿射线采样上百点做网络推理故渲染较慢；<strong>3DGS</strong> 由 SfM 点云初始化显式三维各向异性高斯椭球（$\Sigma = RSS^TR^T$、不透明度 $\alpha$、球谐颜色系数），经雅可比投影“泼溅”至二维平面并做分块深度排序 $\alpha$ 混合，兼顾可微重建画质与超百帧实时渲染。<a class="qp-ref" href="#gaussian-splatting-3d">14.4 节</a></li>
</ul>
`));

cp('14','1','traditional-blending-rendering','传统图像合成与三维图形渲染基础','拉普拉斯金字塔多尺度融合 · 梯度域泊松无缝图像融合 · 三角形网格近似、重心插值与 Z-Buffer 光栅化',reading(H`
<p data-block-id="b-ch14-1-hook">在深度学习生成模型诞生之前，计算机合成逼真图像主要依托两条严密的数学路线：一条在<strong>二维图像域</strong>利用多尺度频带分解或局部梯度约束对已有照片素材做无缝合成，另一条在<strong>三维几何域</strong>建立虚拟物体的表面网格模型、模拟针孔相机与光照将其绘制（渲染）成二维画面。理解这两类经典技术，不仅能看到第 3 章拉普拉斯算子、第 6 章三角形插值、第 7 章多尺度分解与第 12 章相机投影在图像合成中的交汇应用，更是读懂现代可微渲染与三维高斯泼溅的必经阶梯。</p>

<h2 data-block-id="b-ch7-pyramid-heading">1. 多尺度图像合成：高斯与拉普拉斯金字塔无缝融合</h2>
<p data-block-id="b-ch7-pyr-lead">把两张不同照片拼成一张新图时，Burt 与 Adelson（1983）提出的<strong>高斯金字塔（Gaussian Pyramid）</strong>与<strong>拉普拉斯金字塔（Laplacian Pyramid）</strong>将第 7 章“先缩出粗概貌、再逐层存下细节差”的多尺度分解思想用于图像合成，造就了计算机视觉史上经典的<strong>“半个红苹果 + 半个黄橘子”无缝拼接</strong>实验。</p>
<p data-block-id="b-ch7-pyr-explain">回顾 <a href="#arithmetic">第 3-1.5 节</a>的渐变遮罩混合，为什么在原图上直接拿一条单一宽度的渐变带融合苹果和橘子总是顾此失彼？因为<strong>过渡带太窄时，红橙两大色块的底色落差太生硬，中间一眼看出接缝；可一旦把过渡带拉得很宽，两边果皮细小的毛孔和斑点又会在宽重叠区叠出模糊的双影</strong>。拉普拉斯金字塔的破局思路是把低频底色大轮廓与高频表皮细纹理拆到不同尺度层，各用各的过渡宽度：</p>
<figure data-block-id="b-ch7-pyr-fig" class="reading-figure"><img data-asset="ch7-laplacian-pyramid-blend" alt="拉普拉斯金字塔各尺度带通层与苹果橘子多频段无缝融合对比"><figcaption>拉普拉斯金字塔多尺度融合（上排：各尺度融合细节差值层 $L_0\sim L_2$ 与顶层低频底色层 $G_3$；下排：直接硬拼接、单尺度窄带羽化与金字塔多尺度无缝融合对比；素材源自 Wikimedia Commons <a href="https://commons.wikimedia.org/wiki/File:Honeycrisp-Apple.jpg" target="_blank" rel="noopener">File:Honeycrisp-Apple.jpg (CC0)</a> 与 <a href="https://commons.wikimedia.org/wiki/File:Orange-fruit-2.jpg" target="_blank" rel="noopener">File:Orange-fruit-2.jpg (Public Domain)</a>）</figcaption></figure>
<ol data-block-id="b-ch7-pyr-steps">
  <li><strong>搭起高斯与拉普拉斯两座塔</strong>：对原图 $G_0$ 反复做“高斯平滑 + 隔行隔列缩小一半”，得到一串越来越小的缩略图 $G_0, G_1, \ldots, G_N$（高斯金字塔）；再把小一号的 $G_{k+1}$ 放大回本层尺寸，记下缩小前被抹掉的那层带通细节差值 $L_k = G_k - \operatorname{Expand}(G_{k+1})$（连同最小顶层底色图 $G_N$ 组成拉普拉斯金字塔，自顶向下逐层把 $L_k$ 加回去即可精确还原原图）；</li>
  <li><strong>粗层慢过渡融底色，细层快切换保纹理</strong>：把左右二值拼接掩膜 $M$ 也同步缩成一座高斯金字塔 $\{M_k\}$——在最顶层的小底色图 $G_N$ 上，多次模糊缩小后的掩膜相当于在全图拉开了<strong>极宽的柔和渐变带</strong>，红橙底色平缓融为一体；而在最底层的精细毛孔层 $L_0$ 上，掩膜保持<strong>极窄的利落交界</strong>，两边果皮纹理干脆衔接、绝不重影；</li>
  <li><strong>自顶向下叠回成图</strong>：把各层按 $L_k^{\mathrm{blend}} = M_k L_k^{(A)} + (1-M_k) L_k^{(B)}$ 混合后逐级放大相加，便合成为浑然一体的“苹橘”（手机全景拼接与多曝光夜景融合至今广泛沿用这一多频段融合机制）。</li>
</ol>

<h2 data-block-id="b-ch14-1-poisson-h2">2. 梯度域图像合成：泊松无缝融合（Poisson Image Editing）</h2>
<p data-block-id="b-ch14-1-poisson-lead">拉普拉斯金字塔非常适合将两幅构图对齐的图像沿交界线自然过渡；但如果任务换成<strong>从一张冷蓝底色的照片中抠出一块月球环形山局部贴片 $g$，贴进另一张暖橙色调的黄昏天空中 $f^*$</strong>（下图 b），无论是边界线性羽化还是多频段金字塔混合，贴片中心依然会残留一团格格不入的冷蓝色调光晕。</p>
${cf('b-ch14-1-fig','ch14-1-poisson-and-mesh-raster','梯度域泊松无缝融合与三维正向光栅化渲染：(a)–(c) 源贴图直接像素硬粘贴产生刺眼色差接缝，而求解带边界约束的泊松方程（Δf = ∇·v）在保留内部环形山起伏纹理的同时自动融入暖色天空背景；(d)–(f) 三维曲面的三角形网格由粗到精逼近、屏幕像素栅格重心坐标 (α,β,γ) 颜色插值以及 Z-Buffer 逐像素深度消隐')}
<p data-block-id="b-ch14-1-poisson-idea">Pérez 等人在 SIGGRAPH 2003 提出的<strong>泊松图像编辑（Poisson Image Editing）</strong>抓住了人类视觉系统的一条关键生理特性：<strong>人眼对局部急剧的梯度跳变（接缝边缘）极为敏感，而对大范围平缓过渡的基底亮度或色调偏移则非常宽容</strong>。因此，真正自然的融合根本不应该直接拷贝源贴图的绝对像素灰度 $g(x,y)$，而应当<strong>拷贝源贴图内部的梯度场 $\mathbf{v}(x,y) = \nabla g(x,y)$（即相邻像素之间的明暗相对起伏），同时要求待求合成区域 $\Omega$ 的外圈边界像素严格等于目标背景图像 $f^*$ 的像素值</strong>！将这一诉求写成连续变分最小化问题：</p>
${formula('b-ch14-1-poisson-var',H`\min_{f}\;\iint_{\Omega} \bigl\|\nabla f(x,y) - \mathbf{v}(x,y)\bigr\|_2^2\,dx\,dy \qquad \text{s.t.}\quad f\big|_{\partial\Omega} = f^*\big|_{\partial\Omega}`)}
<p data-block-id="b-ch14-1-poisson-pde">由变分法欧拉—拉格朗日方程可知，令上述梯度逼近能量取极小值的函数 $f$ 恰满足经典的<strong>带狄利克雷（Dirichlet）边界条件的泊松偏微分方程</strong>（在 R、G、B 三个颜色通道上各自独立求解）：</p>
${formula('b-ch14-1-poisson-pde-eq',H`\Delta f = \nabla\cdot\mathbf{v} \quad (\text{在 }\Omega\text{ 内部}),\qquad f\big|_{\partial\Omega} = f^*\big|_{\partial\Omega}`)}
<p data-block-id="b-ch14-1-poisson-disc">其中 $\Delta f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}$ 正是我们在 <a href="#laplacian">第 3-2.5 节</a>学过的<strong>拉普拉斯算子</strong>，当引导场直接取源贴图梯度 $\mathbf{v} = \nabla g$ 时，右端散度 $\nabla\cdot\mathbf{v} = \Delta g$ 就是源贴图的拉普拉斯响应！落到离散二维像素网格上，对区域 $\Omega$ 内部的每一个未知像素 $p$，记其上下左右 4-邻域为 $\mathcal{N}_4(p)$，令 $p$ 与四邻域的灰度差之和等于源贴图对应位置的灰度差之和，即得清爽的稀疏线性方程组：</p>
${formula('b-ch14-1-poisson-disc-eq',H`4f_p - \sum_{q\in\mathcal{N}_4(p)\cap\Omega} f_q \;=\; \underbrace{\sum_{q\in\mathcal{N}_4(p)\cap\partial\Omega} f_q^*}_{\text{紧贴外边界的已知背景像素}} + \underbrace{\sum_{q\in\mathcal{N}_4(p)} (g_p - g_q)}_{\text{源贴图的 4-邻域离散拉普拉斯}}`)}
<p data-block-id="b-ch14-1-poisson-explain">这个离散方程的物理图景一目了然：如果源贴图是一片平坦常数（$g_p - g_q = 0$），方程退化为拉普拉斯调和方程 $f_p = \frac{1}{4}\sum_{q\in\mathcal{N}_4(p)} f_q$，其解就像在高低起伏的目标边界框 $\partial\Omega$ 上绷紧一张光滑的肥皂膜，将周边背景的颜色冷暖平缓延拓进区域内部；一旦加上右端源贴图的拉普拉斯项 $\sum(g_p - g_q)$，就等于<strong>在这张自动贴合了目标背景色调的光滑基底膜上，原封不动地雕刻出源贴图内部的全部细节纹理起伏</strong>（前图 c）！（工程上若希望保留背景中穿透半透明物体的强纹理，还可进一步采用“混合梯度场”：在每个邻接对上比较 $|f_p^* - f_q^*|$ 与 $|g_p - g_q|$，取幅值较大者作为引导梯度。）在下方交互实验中拖动圆形源贴片跨越不同冷暖明暗的天空与湖面背景，切换三种合成模式直观对比边界消除过程：</p>
`)+lab('poisson-cloning-lab','通过梯度域泊松方程消除贴图色差接缝','在右侧目标画布上直接拖动贴片跨越冷暖明暗不同的背景区域，切换对比“直接像素硬粘贴”“边界线性羽化”与“泊松梯度域无缝融合”的合成效果。')+reading(H`
<h2 data-block-id="b-ch14-1-render-h2">3. 传统三维图形渲染基础：三角网格近似、重心插值与光栅化</h2>
<p data-block-id="b-ch14-1-render-lead">泊松融合依然需要现成的二维照片作素材；如果要像三维动画电影、工业 CAD 或电子游戏那样<strong>直接从虚拟三维几何世界生成二维图像</strong>，就进入了<strong>计算机图形学渲染（Rendering）</strong>的范畴——它恰好是第 12 章立体视觉的<strong>正向逆过程</strong>。</p>
<p data-block-id="b-ch14-1-why-triangle"><strong>为什么三维图形学普遍用“三角形网格（Triangle Mesh）”来近似任意复杂曲面？</strong>现实世界中的茶壶、人脸或山峦都是连续弯曲的光滑曲面，但在实时图形硬件（GPU）中，几乎所有三维实体表面都会先被离散化为成千上万个彼此拼接的小平面三角形（前图 d，随着三角面片加密，多面体折角迅速收敛至光滑曲面）。三角形之所以成为图形渲染不可替代的原子基元，源于三条几何与计算铁律：</p>
<ul data-block-id="b-ch14-1-tri-reasons">
  <li><strong>三点必共面，永不翘曲</strong>：三维空间中任意三个不共线顶点唯一确定一个严格平坦的平面与唯一法向量；而四边形或更高边多边形只要有一个顶点在建模变形中微移，四个顶点就不再共面（发生鞍形翘曲），导致平面方程与正反面朝向出现歧义。</li>
  <li><strong>投影保持凸性与剖分普适性</strong>：任何复杂多边形（含带洞多边形）都能无歧义地三角剖分；且空间三角形经第 12.1 节针孔透视投影落到二维屏幕上（只要位于相机正前方），<strong>必定依然是一个凸二维三角形</strong>，绝不会退化为凹多边形或自交领结形。</li>
  <li><strong>内部属性唯一仿射线性，高度契合硬件并行</strong>：给定三角形三个顶点的颜色、纹理坐标或深度，三角形内部任意一点的属性均可由唯一的<strong>重心坐标</strong>线性插值得到，使 GPU 能够同时对成千上万个三角形与像素独立并行计算。</li>
</ul>

<p data-block-id="b-ch14-1-pipeline-lead">把三维空间中的三角形网格转化为屏幕上的一帧二维数字图像，现代实时图形引擎主要执行经典的<strong>正向光栅化渲染管线（Rasterization Pipeline）</strong>，其核心由首尾相接的三步组成：</p>
<ol data-block-id="b-ch14-1-pipeline-steps">
  <li><strong>几何变换与针孔透视投影（三维顶点 $\to$ 屏幕二维三角形）</strong>：与 <a href="#pinhole-camera-distortion">第 12.1 节</a>完全一致，将三维网格的每个顶点先经模型与视图外参矩阵 $[R\mid\mathbf{t}]$ 变换至相机坐标系 $(X_C, Y_C, Z_C)$，再经内参透视投影（$u = f_x X_C/Z_C + c_x,\; v = f_y Y_C/Z_C + c_y$，图形学中常统一封装为 $4\times 4$ 模型—视图—投影 MVP 齐次矩阵加视口变换），得到屏幕平面上的三个二维顶点坐标 $\mathbf{v}_0, \mathbf{v}_1, \mathbf{v}_2$，同时保留各顶点的相机深度 $Z_0, Z_1, Z_2$。</li>
  <li><strong>屏幕栅格采样与重心坐标（Barycentric Coordinates）插值</strong>：二维三角形是连续几何图形，而屏幕是由离散像素方格组成的阵列——将连续三角形拆解覆盖到离散像素格上的过程就称为<strong>光栅化（Rasterization，前图 e）</strong>。对三角形二维包围盒内的每个像素中心 $\mathbf{p} = (u + 0.5,\; v + 0.5)^T$，将其唯一写成三个顶点的线性组合：
  ${formula('b-ch14-1-bary-eq',H`\mathbf{p} = \alpha\,\mathbf{v}_0 + \beta\,\mathbf{v}_1 + \gamma\,\mathbf{v}_2,\qquad \alpha + \beta + \gamma = 1`)}
  其中系数 $(\alpha, \beta, \gamma)$ 即为点 $\mathbf{p}$ 的<strong>重心坐标</strong>（几何上分别等于 $\mathbf{p}$ 与对边所夹子三角形的有向面积占总面积之比）。重心坐标一举完成两项核心任务：① <strong>内外点判定</strong>——<strong>当且仅当 $\alpha \ge 0,\; \beta \ge 0,\; \gamma \ge 0$ 同时成立时，该像素中心落在三角形内部（或边上）</strong>；② <strong>顶点属性平滑插值</strong>——正如我们在 <a href="#color-models">第 6.2 节</a>彩色同色相三角形中见过的线性插值那样，利用 $(\alpha,\beta,\gamma)$ 可直接将三个顶点的颜色 $(C_0, C_1, C_2)$、法向量（结合冯氏光照模型计算明暗高光）或纹理贴图坐标 $(s,t)$ 平滑过渡至内部每一个像素（注：由于透视投影包含除以深度 $Z$ 的非线性收缩，三维空间平面上的均匀纹理在屏幕二维坐标下并非严格仿射线性，工程 GPU 会先用重心坐标线性插值<strong>逆深度</strong> $\frac{1}{Z} = \frac{\alpha}{Z_0} + \frac{\beta}{Z_1} + \frac{\gamma}{Z_2}$ 与 $\frac{C}{Z}$，再乘回 $Z$ 完成<strong>透视校正插值</strong>）。</li>
  <li><strong>深度缓冲（Z-Buffer）逐像素遮挡消隐</strong>：真实场景中成百上千个三角面片前后交错遮挡。若想把三角形按“从远到近”排好序再依次往上画（画家算法），一旦遇到两个彼此斜向穿插的三角面（前图 f），根本不存在谁整体在前、谁整体在后的全局次序！Catmull（1974）提出的 <strong>Z-Buffer（深度缓冲）算法</strong>用极简的像素级状态彻底化解了这一难题：开辟一张与颜色帧缓冲同尺寸的二维浮点数数组 <code>Z_buf(u, v)</code>，渲染前全部初始化为 $+\infty$；此后无论按什么顺序光栅化三角形，每算出一个内部片元 $(u,v)$ 的插值深度 $Z$，只需做一次比较——<strong>若 $Z \lt \mathrm{Z\_buf}(u,v)$（说明当前片元比之前画在该像素上的物体更靠近相机），就将该像素颜色覆盖写入帧缓冲，并令 $\mathrm{Z\_buf}(u,v) \leftarrow Z$；否则说明它被前方物体挡住，直接丢弃</strong>。</li>
</ol>
<p data-block-id="b-ch14-1-lab2-lead">在下方交互实验中调节左侧三维曲面的三角形网格细分密度观察多面体逼近误差的变化，并在右侧调节青色三角面右端深度、移动鼠标读取栅格像素的重心坐标 $(\alpha,\beta,\gamma)$ 与 Z-Buffer 穿插消隐结果：</p>
`)+lab('triangle-raster-lab','三维曲面三角网格近似、重心插值与 Z-Buffer 消隐实验','调节网格细分密度 N 观察左图三维曲面如何由平面三角形逼近（可拖动旋转视角）；调节青色三角面右端深度并在右图栅格上移动鼠标，实时查看像素重心坐标 (α,β,γ) 与 Z-Buffer 前后穿插消隐。')+reading(H`
${disclosure('扩展阅读：光栅化（Rasterization）与光线追踪（Ray Tracing）有何区别？',H`
<p data-block-id="b-ch14-1-rt-ext">本节介绍的<strong>光栅化管线</strong>以“场景中的三角形”为外层循环（逐个把三角形投到屏幕上涂像素），速度极快（轻松达到每秒上百帧），是电子游戏与实时三维交互的主力；但因为每个像素着色时只看当前这一个三角形，难以天然模拟光线在镜面、水面与玻璃之间多次弹跳产生的全局反射、折射与软阴影。<strong>光线追踪（Ray Tracing）</strong>则反过来以“屏幕像素”为外层循环：从相机光心穿过每个像素向三维场景逆向发射视线射线，用层次包围盒（BVH）求光线与最近三角形的交点，再从交点继续向光源、反射方向和折射方向递归追踪次级光线。它能物理精确地模拟逼真全局光照，代价是计算量大得多（现代显卡通过专用 RT Core 硬件加速与深度学习降噪，已逐步实现混合实时光线追踪）。</p>`)}

${codeExample('b-ch14-1-poisson-code', {
  title: '构建稀疏拉普拉斯线性方程组实现梯度域泊松无缝图像融合',
  matlab: {
    filename: 'poisson_seamless_cloning.m',
    env: '纯基础 MATLAB 稀疏矩阵求解（无需额外工具箱，采用 mldivide \\ 直接求解稀疏泊松方程）。',
    key: H`% 对掩膜 mask 内第 k 个像素 (y,x)：4*f_p - sum(内部邻居 f_q) = sum(边界背景 f*_q) + sum(g_p - g_q)
% A 为 N×N 五对角稀疏拉普拉斯矩阵，b 为引导散度加边界狄利克雷条件
A = sparse(rows, cols, vals, N, N);
sol = A \\ rhs;                                    % 稀疏直接求解器一步解出三通道无缝像素
out_channel(mask_shifted) = min(max(sol, 0), 1);`,
    full: H`clear; clc; close all;
dst = im2double(imread('peppers.png'));            % 目标暖色背景图像
moon = im2double(imread('moon.tif'));
moon = imresize(moon, [90, 90]);
src = cat(3, moon*0.8+0.15, moon*0.88+0.2, min(moon+0.3, 1)); % 冷蓝色调源贴片

[Hs, Ws, ~] = size(src);
[XX, YY] = meshgrid(1:Ws, 1:Hs);
mask = ((XX - 45).^2 + (YY - 45).^2) <= 34^2;
oy = 30; ox = 40;

idxMap = zeros(Hs, Ws);
[ys, xs] = find(mask);
N = numel(ys);
for k = 1:N, idxMap(ys(k), xs(k)) = k; end

rows = []; cols = []; vals = [];
rhs = zeros(N, 3);
dirs = [-1 0; 1 0; 0 -1; 0 1];
for k = 1:N
    y = ys(k); x = xs(k);
    rows(end+1) = k; cols(end+1) = k; vals(end+1) = 4; %#ok<SAGROW>
    for d = 1:4
        ny = y + dirs(d,1); nx = x + dirs(d,2);
        rhs(k,:) = rhs(k,:) + squeeze(src(y,x,:) - src(ny,nx,:))';
        if idxMap(ny, nx) > 0
            rows(end+1) = k; cols(end+1) = idxMap(ny, nx); vals(end+1) = -1; %#ok<SAGROW>
        else
            rhs(k,:) = rhs(k,:) + squeeze(dst(oy+ny, ox+nx, :))';
        end
    end
end
A = sparse(rows, cols, vals, N, N);
sol = A \\ rhs;

direct = dst; poisson_img = dst;
for c = 1:3
    ch_d = direct(oy+1:oy+Hs, ox+1:ox+Ws, c);
    ch_s = src(:,:,c); ch_d(mask) = ch_s(mask);
    direct(oy+1:oy+Hs, ox+1:ox+Ws, c) = ch_d;

    ch_p = poisson_img(oy+1:oy+Hs, ox+1:ox+Ws, c);
    ch_p(mask) = min(max(sol(:,c), 0), 1);
    poisson_img(oy+1:oy+Hs, ox+1:ox+Ws, c) = ch_p;
end
figure; subplot(1,2,1); imshow(direct); title('直接像素硬粘贴');
subplot(1,2,2); imshow(poisson_img); title('泊松梯度域无缝融合');`
  },
  python: {
    filename: 'poisson_seamless_cloning.py',
    env: '依赖 numpy, scipy, scikit-image, matplotlib：pip install numpy scipy scikit-image matplotlib',
    key: H`# 对区域 Ω 内每个像素 k 组装稀疏泊松矩阵 A (对角元为 4，内部 4-邻域为 -1) 与右端项 b
# b[k] 累加源贴图梯度差 (g_p - g_q)，若邻居 q 落在边界外则加上目标背景已知像素 dst[ty+dy, tx+dx]
A_csr = A.tocsr()
for c in range(3):
    out[ys + oy, xs + ox, c] = np.clip(spsolve(A_csr, b[:, c]), 0.0, 1.0)`,
    full: H`import numpy as np
from scipy.sparse import lil_matrix
from scipy.sparse.linalg import spsolve
from skimage import data, transform
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

cam = transform.resize(data.camera(), (200, 280), anti_aliasing=True)
sky = np.clip(1.0 - np.mgrid[0:200, 0:280][0] / 200.0, 0, 1)
dst = np.stack([np.clip(cam*(0.82+0.35*sky)+0.12*sky, 0, 1),
                np.clip(cam*(0.64+0.18*sky)+0.04*sky, 0, 1),
                np.clip(cam*(0.48+0.05*sky), 0, 1)], axis=-1)

moon = transform.resize(data.moon(), (76, 76), anti_aliasing=True)
src = np.stack([np.clip(moon*0.78+0.14, 0, 1), np.clip(moon*0.86+0.22, 0, 1), np.clip(moon*0.98+0.32, 0, 1)], axis=-1)
yy, xx = np.mgrid[0:76, 0:76]
mask = ((yy - 38)**2 + (xx - 38)**2) <= 30**2
oy, ox = 14, 182

ys, xs = np.where(mask)
N = len(ys)
idx_map = -np.ones(mask.shape, dtype=np.int32)
idx_map[ys, xs] = np.arange(N)

A = lil_matrix((N, N), dtype=np.float64)
b = np.zeros((N, 3), dtype=np.float64)
for k in range(N):
    y, x = ys[k], xs[k]
    A[k, k] = 4.0
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        ny, nx = y + dy, x + dx
        b[k] += src[y, x] - src[ny, nx]
        if idx_map[ny, nx] >= 0:
            A[k, idx_map[ny, nx]] = -1.0
        else:
            b[k] += dst[oy + ny, ox + nx]

direct = dst.copy()
direct[oy:oy+76, ox:ox+76][mask] = src[mask]
poisson_out = dst.copy()
A_csr = A.tocsr()
for c in range(3):
    poisson_out[ys + oy, xs + ox, c] = np.clip(spsolve(A_csr, b[:, c]), 0.0, 1.0)

fig, axes = plt.subplots(1, 2, figsize=(8.2, 3.4))
axes[0].imshow(direct); axes[0].set_title('直接像素硬粘贴'); axes[0].axis('off')
axes[1].imshow(poisson_out); axes[1].set_title('泊松梯度域无缝融合'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch14-1-review')}
${quiz('poisson-zbuffer-quiz',H`关于梯度域泊松图像融合与传统三维三角网格光栅化渲染，下列说法<strong>正确</strong>的是：`,['泊松无缝融合要求合成区域 Ω 内部的每个像素严格保持源贴图的绝对 RGB 数值不变，同时把目标背景边界像素修改成源贴图的平均颜色','在屏幕二维光栅化阶段，设某像素中心相对于投影三角形三顶点的重心坐标为 (α, β, γ)（满足 α+β+γ=1），只要其中最大的一个分量大于 0，该像素就一定位于三角形内部','泊松融合通过固定区域边界等于目标背景像素并令内部拉普拉斯逼近源贴图引导散度来实现色调无缝衔接；光栅化中唯有 α ≥ 0, β ≥ 0, γ ≥ 0 同时成立才判定为三角形内点，并借助 Z-Buffer 逐像素比较深度实现相互穿插面片的精确消隐'],2,H`泊松融合锁定边界 $f|_{\partial\Omega} = f^*|_{\partial\Omega}$ 为目标背景值，而在内部令梯度 $\nabla f$ 逼近源贴图梯度 $\mathbf{v}=\nabla g$，因此合成像素的绝对基底色调会自动顺应目标背景而非保持源图绝对 RGB 值；重心坐标判定点在三角形内部（含边界）的充要条件是三个分量<strong>同时非负</strong>（$\alpha\ge 0,\;\beta\ge 0,\;\gamma\ge 0$）；Z-Buffer 在像素粒度而非整面片粒度做深度测试，因而能自然处理彼此穿插的三角面。`)}
`));

cp('14','2','super-resolution','图像超分辨率重建：从多项式插值到感知生成','欠定降采样逆问题 · 传统插值与稀疏字典先验 · 深度回归的 MSE 条件均值平滑效应 · 感知损失与对抗超分',reading(H`
<p data-block-id="b-ch14-2-hook">在卫星遥感、老旧历史影像修复、医学显微成像与手机长焦数码变焦中，我们经常面对一张受传感器分辨率或拍摄距离限制的低分辨率图像 $I_{\mathrm{LR}}$，希望由它恢复出细节清晰的高分辨率图像 $I_{\mathrm{HR}}$——这就是<strong>单幅图像超分辨率重建（Single-Image Super-Resolution, SISR）</strong>。从第 2 章的多项式插值一路演进到现代生成式深度学习，超分辨率的发展史恰恰浓缩了整个图像生成领域<strong>“如何利用自然图像先验填补丢失高频信息”</strong>的方法论跃迁。</p>
${cf('b-ch14-2-fig','ch14-2-super-resolution','4 倍单图超分辨率重建方法对比（右下角黄框为胡须与眼角高频区局部放大）：(a) 低分辨率输入最近邻放大呈现严重方块马赛克；(b) 双三次插值边缘与胡须均模糊发虚；(c) 仅最小化像素级 L₂/MSE 损失的回归重建虽提升了 PSNR 与主轮廓锐度，但细密毛发仍趋向平滑均值；(d) 富含真实高频细节的高清目标图像')}

<h2 data-block-id="b-ch14-2-illposed-h2">1. 为什么超分辨率是一个病态欠定逆问题？传统插值与字典先验</h2>
<p data-block-id="b-ch14-2-illposed-p1">从物理退化过程看，一幅低分辨率图像 $I_{\mathrm{LR}}$ 通常由高分辨率原图 $I_{\mathrm{HR}}$ 先经光学点扩散模糊核 $k$ 低通卷积、再按倍率 $s$（如 $s=4$）空间降采样并叠加强度为 $\mathbf{n}$ 的传感器噪声生成：</p>
${formula('b-ch14-2-deg-eq',H`I_{\mathrm{LR}} = \bigl(I_{\mathrm{HR}} * k\bigr)\!\downarrow_s + \;\mathbf{n}`)}
<p data-block-id="b-ch14-2-illposed-p2">当放大倍率 $s = 4$ 时，已知低清图里的 $1$ 个像素要反推出高清图里 $4 \times 4 = 16$ 个未知像素！存在无穷多种不同的高频细节组合在模糊降采样后都会坍缩成完全相同的低清像素块，因此超分辨率是典型的<strong>病态欠定逆问题（Ill-posed Inverse Problem）</strong>。沿着如何引入附加约束（先验）来缩小解空间，早期传统方法经历了两代演进：</p>
<ul data-block-id="b-ch14-2-trad-list">
  <li><strong>无学习固定核多项式插值（最近邻、双线性、双三次插值）</strong>：回顾 <a href="#zoom-shrink">第 2.4 节</a>与第 4 章奈奎斯特采样定理，固定多项式插值仅对周围相邻已知像素做局部平滑加权平均，在频率域等价于乘以一个固定的低通滤波包络——它既不会、也不可能凭空创造出降采样截止频率之上已经彻底丢失的高频频谱分量，因此放大后必然出现锯齿阶梯或边缘发虚（上图 a、b）。</li>
  <li><strong>基于样本块与耦合稀疏字典的传统学习型超分</strong>：既然局部插值公式无中生有不了高频，研究者想到<strong>向海量真实高清照片“借高频经验”</strong>。典型代表是 Yang 等人（TIP 2010）提出的<strong>稀疏编码超分辨率</strong>：离线在成对的“低清块—高清块”样本库上联合训练一套低清字典 $D_l$ 与对应的高清字典 $D_h$，强制两套字典对同一图像块共享相同的稀疏表达系数 $\boldsymbol{\alpha}$；测试时对输入低清块 $\mathbf{y}$ 求解稀疏编码 $\min_{\boldsymbol{\alpha}} \|\mathbf{y} - D_l\boldsymbol{\alpha}\|_2^2 + \lambda\|\boldsymbol{\alpha}\|_1$，再直接与高清字典相乘 $\hat{\mathbf{x}} = D_h\boldsymbol{\alpha}$，即可把字典里记住的锐利边缘与纹理迁移回来。</li>
</ul>

<h2 data-block-id="b-ch14-2-deep-h2">2. 端到端深度回归与“均方误差（MSE / PSNR）平滑悖论”</h2>
<p data-block-id="b-ch14-2-blackbox-lead">迈入深度学习时代后，有监督超分辨率的核心工程范式变得格外简洁直观（见下图 a）：<strong>甚至不需要耗费任何人力去手工标注训练数据</strong>——只需在互联网或专业图库中收集大批清晰的高分辨率真实图像 $I_{\mathrm{HR}}$ 作为标准答案，在程序中按退化公式对它们施加模糊与降采样即可自动构造出成千上万对严格对齐的 $(I_{\mathrm{LR}},\, I_{\mathrm{HR}})$ 训练样本。随后完全可以把中间的超分辨率神经网络视作一个参数为 $\theta$ 的可训练<strong>“黑盒” $f_\theta$</strong>：输入一张低分辨率图像 $I_{\mathrm{LR}}$，输出一张高分辨率重建图像 $\hat{I}_{\mathrm{HR}} = f_\theta(I_{\mathrm{LR}})$，拿输出与真值 $I_{\mathrm{HR}}$ 计算损失并反向传播更新参数即可完成训练！</p>
${cf('b-ch14-2-fw-fig','ch14-2-sr-framework','有监督深度学习图像超分辨率的样本构建与训练框架：(a) 收集高清图像经降采样退化自动生成成对 (I_LR, I_HR) 样本，将超分网络作为“输入低清图 → 输出高清图”的可训练黑盒端到端优化；(b) 最早的端到端卷积超分网络 SRCNN 原论文三层结构（Dong et al., ECCV 2014）')}
<p data-block-id="b-ch14-2-srcnn-p1">打开这个黑盒看内部演进：2014 年，Dong 等人在 ECCV 提出首个端到端深度学习超分网络 <strong>SRCNN</strong>（上图 b），一举点破了传统稀疏字典编码与卷积神经网络的内在等价性——<strong>传统稀疏超分的“局部块特征提取 $\to$ 低清到高清字典非线性映射 $\to$ 重叠高清块加权聚合重建”三个步骤，在数学形式上恰好对应一个仅含三层卷积的神经网络</strong>！在此启发下，后续引入深层残差跳跃连接与末端亚像素卷积重排上采样层（PixelShuffle，直接在低分辨率特征空间运算以大幅提速）的 <strong>EDSR / RCAN</strong> 以及引入窗口自注意力的 <strong>SwinIR</strong>，在大规模降采样配对数据集上以像素级 $L_2$ 均方误差（MSE）或 $L_1$ 误差为损失函数端到端训练，将客观峰值信噪比（PSNR）推向了前所未有的高度。</p>
<p data-block-id="b-ch14-2-mse-paradox">然而人们很快发现了一个极其反直觉的工程现象（前图 c）：<strong>当放大倍率高达 $4\times$ 乃至 $8\times$ 时，纯粹靠最小化像素 MSE 训练出的超分网络，虽然算出来的 PSNR 数值全场最高，人眼看上去猫咪的毛发、草坪与砖石表面却总是像涂了一层蜡一样平滑发糊！</strong>为什么会出现“客观 PSNR 越高、主观纹理反而越糊”的悖论？根源就藏在均方误差的统计学性质里：</p>
${formula('b-ch14-2-mse-exp',H`f_{\mathrm{MSE}}^*\bigl(I_{\mathrm{LR}}\bigr) = \arg\min_{\hat{I}}\;\mathbb{E}_{I_{\mathrm{HR}}\mid I_{\mathrm{LR}}}\!\Bigl[\bigl\|I_{\mathrm{HR}} - \hat{I}\bigr\|_2^2\Bigr] \;=\; \mathbb{E}\bigl[I_{\mathrm{HR}} \;\big|\; I_{\mathrm{LR}}\bigr]`)}
<p data-block-id="b-ch14-2-mse-explain">上式表明：当同一个模糊的低清毛发块 $I_{\mathrm{LR}}$ 可能对应成百上千种相位略微错开的真实高清毛发纹理 $\{I_{\mathrm{HR}}^{(1)}, I_{\mathrm{HR}}^{(2)}, \dots\}$ 时，<strong>能够让逐像素平方误差期望值达到最小的唯一数学最优解，恰恰是把这成百上千种可能的清晰毛发纹理全部叠加起来取算术平均（条件数学期望）</strong>！试想把向左偏半个像素的亮毛和向右偏半个像素的暗缝平均在一起，高频振荡相互抵消，剩下的自然就是一片安全保守、绝不会错位受重罚的灰色平滑均值。</p>

<h2 data-block-id="b-ch14-2-percep-h2">3. 感知损失与生成式超分：踏入自然图像流形（及真实性边界）</h2>
<p data-block-id="b-ch14-2-percep-p1">要想打破条件均值平滑魔咒、真正生成如前图 (d) 般根根分明的高频纹理，损失函数就必须从“严苛惩罚单像素微小错位”转向“衡量高层纹理统计结构是否逼真”。以 <strong>SRGAN</strong>（Ledig et al., CVPR 2017）、<strong>ESRGAN / Real-ESRGAN</strong>（Wang et al., 2018/2021）及近年<strong>扩散超分模型（如 SR3、StableSR）</strong>为代表的生成式超分，为此引入了两项关键监督机制：</p>
<ul data-block-id="b-ch14-2-percep-list">
  <li><strong>深度特征感知损失（Perceptual Loss）</strong>：不再只比较重建图 $\hat{I}$ 与真值图 $I_{\mathrm{HR}}$ 的原始 RGB 像素差，而是将两者同步送入 <a href="#deep-global-features">第 11-3.3 节</a>介绍的冻结预训练视觉主干（如 VGG-19），提取中间卷积特征图 $\phi_l(\cdot)$ 计算特征空间距离 $\|\phi_l(\hat{I}) - \phi_l(I_{\mathrm{HR}})\|_2^2$，促使输出图像具备与真实照片一致的边缘锐度与局部纹理统计。</li>
  <li><strong>生成对抗损失与退化建模（GAN / Diffusion Prior）</strong>：如 14.3 节即将展开的那样，引入判别器网络（或预训练扩散模型的自然图像分布先验），迫使网络不要停留在多解之间的模糊折中均值点上，而是勇敢挑选图像流形上一个具体、清晰的高频纹理解；<strong>Real-ESRGAN</strong> 更进一步用随机组合的多阶模糊、振铃、噪声与 JPEG 压缩模拟真实世界复杂退化（盲超分），成为老照片与低清视频画质增强的工业主流工具。</li>
  <li><strong>必须铭记的科学底线（幻觉风险与失真—感知权衡）</strong>：Blau 与 Michaeli（CVPR 2018）从数学上证明了<strong>失真度（如 RMSE / PSNR）与感知自然度之间存在固有的不可兼得权衡（Distortion–Perception Tradeoff）</strong>——生成式超分之所以清晰，是因为它根据统计先验“脑补（幻觉，Hallucination）”出了高频细节。这在影视修复、游戏贴图放大与日常摄影中赏心悦目；但在<strong>医学肿瘤筛查、刑侦监控车牌/人脸取证以及精密卫星定量遥感</strong>中，盲目套用强生成式超分极可能伪造出原本不存在的病变血管或错误字符，此时必须严守物理可信度优先的原则！</li>
</ul>

${reviewHeading('b-ch14-2-review')}
${quiz('sr-mse-paradox-quiz',H`在 4 倍以上的单幅图像超分辨率重建任务中，为什么纯粹以像素级均方误差（MSE / $L_2$ 损失）训练的深度回归网络往往取得很高的 PSNR 指标，但生成的毛发、草地等精细纹理在人眼看来却偏平滑模糊？`,['因为卷积神经网络只包含低通平滑卷积核，在数学上无法表达任何高频边缘信号','因为高倍率超分辨率是一对多的病态逆问题（同一低清块对应多种相位略异的合理高清纹理），最小化像素均方误差的理论最优解恰为所有潜在高清解的条件数学期望 E[I_HR | I_LR]，将多种高频纹理平均叠加后自然抵消了锐利细节','因为 PSNR 数值越大代表重建图像与真实高清原图之间的像素平方误差越大'],1,H`PSNR 与 MSE 严格负相关（MSE 越小则 PSNR 越高）；深层非线性网络完全具备表达高频的能力，问题出在<strong>一对多歧义下的 MSE 目标函数本身</strong>：当存在多种可能的细节相位时，猜测任何一个具体相位一旦错开半个像素就会招致巨大的平方惩罚，唯有输出所有可能高清解的<strong>条件均值 $\mathbb{E}[I_{\mathrm{HR}}\mid I_{\mathrm{LR}}]$</strong> 才能使期望平方误差最小，从而导致高频纹理被平均抹平。`)}
`));

cp('14','3','gan-cyclegan-synthesis','生成对抗网络与跨域图像翻译：GAN、pix2pix 与 CycleGAN','生成器与判别器极小极大零和博弈 · 成对条件生成 pix2pix · 无配对循环一致性损失 CycleGAN · 去噪扩散模型演进简述',reading(H`
<p data-block-id="b-ch14-3-hook">上一节留下的思考直指现代图像生成的核心：如果我们想让计算机凭空画出一张世界上从未存在过的逼真人脸，或者把一张盛夏优胜美地山谷的实拍风景照片改画成莫奈印象派油画，此时<strong>连唯一对应的“标准答案真值图”都不存在</strong>，更没法逐像素算均方误差！Goodfellow 等人在 2014 年提出的<strong>生成对抗网络（Generative Adversarial Networks, GAN）</strong>用一场“造假者与鉴伪专家同台博弈”的思想实验，开启了现代深度图像生成的黄金时代。</p>
${cf('b-ch14-3-fig','ch14-3-gan-cyclegan','生成对抗网络（GAN）与无配对跨域图像翻译 CycleGAN：(a) 生成器 G(z) 与判别器 D(·) 的双人零和博弈框图；(b) CycleGAN 同时训练正向映射 G: X→Y 与反向映射 F: Y→X 并施加循环一致性损失 x → G(x) → F(G(x)) ≈ x（Zhu et al., ICCV 2017）；(c) 无需任何成对训练样本实现的莫奈油画与照片互转、斑马与马互转、冬夏季节转换及多流派画风迁移')}

<h2 data-block-id="b-ch14-3-gan-h2">1. 生成对抗网络（GAN）：在“造假”与“鉴伪”博弈中逼近真实分布</h2>
<p data-block-id="b-ch14-3-gan-p1">如上图 (a) 所示，标准 GAN 由两个相互对抗、同步训练的神经网络组成：</p>
<ul data-block-id="b-ch14-3-gan-roles">
  <li><strong>生成器 $G(\mathbf{z};\,\theta_G)$（“造假者”）</strong>：从一个简单的已知先验分布（如标准多元高斯分布 $\mathbf{z} \sim \mathcal{N}(\mathbf{0}, I)$）中随机采样一条低维潜向量 $\mathbf{z}$，通过多层转置卷积/上采样网络将其解码为一幅合成伪图像 $\hat{\mathbf{x}} = G(\mathbf{z})$，目标是让生成的假图尽可能逼真，从而骗过判别器（希望 $D(G(\mathbf{z}))$ 接近 $1$）。</li>
  <li><strong>判别器 $D(\mathbf{x};\,\theta_D)$（“鉴伪专家”）</strong>：输入一幅图像（可能是来自真实数据集的真图 $\mathbf{x} \sim p_{\mathrm{data}}$，也可能是生成器刚造出的伪图 $G(\mathbf{z})$），输出一个标量概率 $D(\cdot) \in [0, 1]$ 代表“该图是真实样本而非伪造品”的置信度，目标是尽可能火眼金睛地给真图打 $1$、给假图打 $0$。</li>
</ul>
<p data-block-id="b-ch14-3-gan-eq-lead">两个网络在同一套二元交叉熵目标函数 $V(D, G)$ 上展开<strong>极小极大双人零和博弈（Minimax Game）</strong>——判别器 $D$ 竭力最大化判别准确率，生成器 $G$ 则竭力最小化判别器识破假图的胜算：</p>
${formula('b-ch14-3-gan-eq',H`\min_{G}\;\max_{D}\; V(D, G) \;=\; \mathbb{E}_{\mathbf{x}\sim p_{\mathrm{data}}(\mathbf{x})}\bigl[\ln D(\mathbf{x})\bigr] \;+\; \mathbb{E}_{\mathbf{z}\sim p_{\mathbf{z}}(\mathbf{z})}\bigl[\ln\bigl(1 - D(G(\mathbf{z}))\bigr)\bigr]`)}
<p data-block-id="b-ch14-3-gan-insight">从图像处理视角看，<strong>判别器 $D$ 本质上充当了一个“随生成器水平同步升级、专为当前任务量身定制的动态高层感知损失函数”</strong>：一旦生成器像 MSE 回归那样偷懒输出一张糊成一片的平均脸，判别器一眼就能凭“缺乏真实皮肤毛孔高频统计特征”将其判为假图（$D \to 0$），并通过反向传播梯度指引生成器把高频纹理补齐！Goodfellow 等人从理论上证明，在网络容量充足的理想均衡点（纳什均衡），生成器隐式学到的分布 $p_G$ 将严格收敛于真实图像分布 $p_{\mathrm{data}}$（此时真假难辨，判别器对任意样本输出恒为 $D^*(\mathbf{x}) = 0.5$）。</p>
<p data-block-id="b-ch14-3-gan-issues">当然，交替对抗训练是一把双刃剑，原始 GAN 在工程训练中面临两大经典难点：① <strong>判别器过强导致梯度消失</strong>（当训练初期假图破绽百出、$D(G(\mathbf{z}))\approx 0$ 时，$\ln(1-D(G(\mathbf{z})))$ 梯度趋近平坦，后续常改用最大化 $\ln D(G(\mathbf{z}))$ 或采用平滑地球移动距离的 <strong>Wasserstein GAN [WGAN-GP]</strong> 稳定梯度）；② <strong>模式崩溃（Mode Collapse）</strong>——生成器发现只要反复画某两三张特别逼真的特定人脸就能稳稳骗过当前判别器，于是放弃覆盖整个数据分布的多样性，退化为“千篇一律”。</p>

<h2 data-block-id="b-ch14-3-cycle-h2">2. 跨域图像到图像翻译：从成对监督 pix2pix 到无配对 CycleGAN</h2>
<p data-block-id="b-ch14-3-pix2pix">无条件 GAN 的输入只是随机噪声 $\mathbf{z}$，我们无法精细控制它画什么构图；而在实际工程中，更常见的需求是<strong>图像到图像翻译（Image-to-Image Translation）</strong>——给定一幅源域图像 $x \in X$（如建筑线稿、语义分割掩膜、黑夜街景或普通骏马照片），将其转换为保持相同空间构图的目标域图像 $y \in Y$（如逼真建筑立面、白昼街景或斑马照片）。</p>
<ul data-block-id="b-ch14-3-i2i-list">
  <li><strong>成对有监督图像翻译（<code>pix2pix</code>，Isola et al., CVPR 2017）</strong>：当手头拥有<strong>严格逐像素对齐的成对训练集 $\{(x_i, y_i)\}_{i=1}^N$</strong>（例如由同一张真实街景自动提取出的边缘图 $x_i$ 与原图 $y_i$）时，<code>pix2pix</code> 采用 U-Net 架构作为条件生成器 $G(x)$、采用专门检查局部图像块真伪的 <strong>PatchGAN</strong> 作为条件判别器 $D(x, y)$，联合优化条件对抗损失与像素级 $L_1$ 重建损失 $\|y - G(x)\|_1$（用 $L_1$ 而非 $L_2$ 以减少边缘模糊），取得了极为出色的成对转换效果。</li>
  <li><strong>现实瓶颈与无配对跨域翻译（<code>CycleGAN</code>，Zhu et al., ICCV 2017）</strong>：然而在绝大多数极具魅力的跨风格、跨物种或跨季节任务中，<strong>成对对齐的训练数据在物理世界上根本不存在</strong>——你不可能请 19 世纪的莫奈穿越到今天，站在你拍下的塞纳河照片同一机位画一幅逐像素对齐的油画，也不可能命令一匹奔跑的棕马保持四蹄姿势分毫不差地瞬间变成斑马！手头往往只有两堆<strong>毫无一一对应关系的独立图集</strong>：一堆任意拍的马照片集合 $X$，和另一堆任意拍的斑马照片集合 $Y$。<br>
  如果此时只训练单个生成器 $G: X \to Y$ 去欺骗斑马判别器 $D_Y$，会发生什么灾难？由于没有任何成对像素约束，<strong>$G$ 完全可以无视输入棕马的朝向与背景，把所有输入的棕马照片统统映射成训练集里最逼真的同一张静态斑马图</strong>——$D_Y$ 觉得每张输出都是真斑马，但输入图像的主体几何构图已经荡然无存！</li>
</ul>
<p data-block-id="b-ch14-3-cycle-principle">为了在<strong>完全没有成对数据</strong>的前提下锁住输入图像的空间内容构图，Zhu 等人提出了优雅的 <strong>CycleGAN</strong>（前图 b）：借用自然语言翻译里“把一句中文译成英文、再把这句英文译回中文，应当还原出原意”的直觉，<strong>同时训练正向翻译器 $G: X \to Y$（马 $\to$ 斑马）与反向翻译器 $F: Y \to X$（斑马 $\to$ 马）</strong>，除各自目标域的对抗判别损失 $\mathcal{L}_{\mathrm{GAN}}(G, D_Y, X, Y)$ 与 $\mathcal{L}_{\mathrm{GAN}}(F, D_X, Y, X)$ 外，额外施加双向<strong>循环一致性损失（Cycle-Consistency Loss）</strong>：</p>
${formula('b-ch14-3-cycle-eq',H`\mathcal{L}_{\mathrm{cyc}}(G, F) \;=\; \mathbb{E}_{x\sim p_{\mathrm{data}}(x)}\Bigl[\bigl\|F\bigl(G(x)\bigr) - x\bigr\|_1\Bigr] \;+\; \mathbb{E}_{y\sim p_{\mathrm{data}}(y)}\Bigl[\bigl\|G\bigl(F(y)\bigr) - y\bigr\|_1\Bigr]`)}
<p data-block-id="b-ch14-3-cycle-total">总训练目标为 $\mathcal{L}(G,F,D_X,D_Y) = \mathcal{L}_{\mathrm{GAN}}(G,D_Y,X,Y) + \mathcal{L}_{\mathrm{GAN}}(F,D_X,Y,X) + \lambda\,\mathcal{L}_{\mathrm{cyc}}(G,F)$。这一闭环约束瞬间堵死了生成器“张冠李戴”的退路：假如 $G(x)$ 敢丢掉原图棕马奔跑的姿态或背景草地，反向网络 $F$ 就绝无可能仅凭 $G(x)$ 把最初那张独一无二的 $x$ 还原出来！在对抗损失（迫使外观纹理变成斑马条纹或莫奈笔触）与循环一致性损失（迫使几何结构与空间布局可逆守恒）的共同夹击下，CycleGAN 无需任何成对标注便实现了前图 (c) 中栩栩如生的跨域视觉转换。</p>

<h2 data-block-id="b-ch14-3-diff-h2">3. 现代生成范式延伸：去噪扩散概率模型（Diffusion Models）简述</h2>
<p data-block-id="b-ch14-3-diff-p1">自 2020 年以来，以 <strong>DDPM</strong>（Ho et al., NeurIPS 2020）、潜空间扩散模型 <strong>Latent Diffusion / Stable Diffusion</strong>（Rombach et al., CVPR 2022）及扩散 Transformer（<strong>DiT</strong>）为代表的<strong>去噪扩散模型</strong>逐步取代 GAN 成为通用文生图与图像编辑的主流基座。用最朴实的话概括其与 GAN 的思路差异：GAN 试图让生成器<strong>一步到位</strong>把纯随机噪声直接映射成复杂的高清图像，对抗博弈稍有失衡便易模式崩溃；而扩散模型将其拆解为几百步温和可逆的渐进过程——</p>
<ul data-block-id="b-ch14-3-diff-list">
  <li><strong>前向扩散（逐步加噪破坏）</strong>：无需任何学习参数，对真实清晰图像 $\mathbf{x}_0$ 连续 $T$ 步每次混入一丁点独立高斯噪声，直至 $\mathbf{x}_T$ 彻底退化为毫无结构的标准高斯白噪声 $\mathcal{N}(\mathbf{0}, I)$（任意时刻 $\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\mathbf{x}_0 + \sqrt{1-\bar{\alpha}_t}\boldsymbol{\epsilon}$，其中 $\boldsymbol{\epsilon}\sim\mathcal{N}(\mathbf{0},I)$ 可一步闭式写出）；</li>
  <li><strong>反向生成（逐步预测并剥离噪声）</strong>：训练一个以含噪图 $\mathbf{x}_t$ 和时间步 $t$ 为输入的去噪神经网络 $\boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)$（常采用带注意力机制的 U-Net 或 DiT），每一步只负责<strong>预测刚才混进去的那层噪声 $\boldsymbol{\epsilon}$</strong>，损失函数简化为极其稳定的普通均方误差 $\mathbb{E}_{\mathbf{x}_0,\boldsymbol{\epsilon},t}\bigl[\|\boldsymbol{\epsilon} - \boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)\|_2^2\bigr]$！训练完成后，从纯随机高斯白噪声 $\mathbf{x}_T$ 出发，调用去噪网络一步步剥离噪声（常在自编码器压缩后的紧凑潜空间执行以大幅加速，并通过交叉注意力注入自然语言文本、Canny 边缘或深度图条件如 ControlNet），最终便能稳定雕琢出多样性极佳、细节丰富的合成图像。</li>
</ul>

${reviewHeading('b-ch14-3-review')}
${quiz('cyclegan-loss-quiz',H`在缺乏逐像素对齐成对训练样本的跨域图像转换任务（例如将普通风景照片集合 X 转换为梵高油画风格集合 Y）中，CycleGAN 引入双向映射 $G: X\to Y$、$F: Y\to X$ 及循环一致性损失 $\|F(G(x)) - x\|_1 + \|G(F(y)) - y\|_1$ 的核心作用是什么？`,['完全取代判别器 D_X 与 D_Y，使整个网络无需任何对抗损失即可仅靠 L₁ 损失学会梵高油画笔触','约束单步前向翻译 G(x) 在改变目标域色彩与笔触风格的同时必须保留输入图像 x 的主体几何结构与空间构图信息，防止无配对对抗训练将不同输入图像坍缩映射为少数与原图内容无关的目标域样本','强制要求正向生成器 G 与反向生成器 F 共享完全相同的卷积核权重矩阵（即令 F = G）'],1,H`CycleGAN 仍需目标域判别器 $D_Y, D_X$ 提供对抗损失以驱动输出分布匹配梵高笔触风格；但由于缺乏成对 $(x_i, y_i)$ 监督，单靠对抗损失无法保证输出油画画的还是输入照片里的那座山与那棵树（易发生模式坍缩或内容丢失）。<strong>循环一致性损失</strong>要求 $G(x)$ 必须完整编码原图 $x$ 的空间构图信息以便反向翻译器 $F$ 能够准确重构回 $x$，从而实现了“外观风格迁移、几何内容守恒”。`)}
`));

cp('14','4','gaussian-splatting-3d','三维场景表征与新视角合成：从 NeRF 到 3D 高斯泼溅 *','三维表征三代演进 · 隐式神经辐射场（NeRF） · 显式各向异性三维高斯椭球 · 雅可比平面泼溅与实时可微分块渲染',reading(H`
<p data-block-id="b-ch14-4-hook">站在全书收官之处，让我们将 <a href="#sfm-deep-3d">第 12.5 节</a>的多视角运动恢复结构（SfM）、<a href="#traditional-blending-rendering">第 14.1 节</a>的正向光栅化渲染与现代梯度下降图像生成汇聚到同一个终极三维视觉问题上：<strong>用手机围绕一座花园、一辆自行车或一间实验室拍下几十张照片后，计算机能否建立该真实场景的数字孪生，让我们在虚拟相机移到从未拍摄过的任意新机位时，实时渲染出连车轮辐条、玻璃反光与草叶虚化都分毫不差的照片级画面？</strong>这项技术称为<strong>新视角合成（Novel View Synthesis, NVS）</strong>，而近年引发三维图形与视觉双重革命的 <strong>3D 高斯泼溅（3D Gaussian Splatting, 3DGS）</strong>正是其集大成之作。</p>
${cf('b-ch14-4-fig','ch14-4-3dgs-pipeline','3D 高斯泼溅（3D Gaussian Splatting）原论文核心管线与实测效果（Kerbl et al., SIGGRAPH 2023）：(a) 由 SfM 稀疏点云初始化三维高斯基元，经相机投影、可微分块光栅化渲染出图像并反向传播梯度指导参数更新与自适应密度控制；(b) 集装箱门渲染图及将各三维高斯椭球缩放 60% 后显露出的紧凑各向异性几何排列；(c) 实景自行车新视角合成对比——3DGS 在仅训练数分钟的条件下达到 135 fps 实时 1080p 照片级帧率')}

<h2 data-block-id="b-ch14-4-evol-h2">1. 从显式三角网格、隐式神经辐射场（NeRF）到显式三维高斯</h2>
<p data-block-id="b-ch14-4-evol-lead">为什么传统 14.1 节的三角形网格没能直接解决真实照片的新视角合成？对比三代三维场景表征的优劣，就能立刻看清技术演进的必然逻辑：</p>
<ul data-block-id="b-ch14-4-evol-list">
  <li><strong>第一代：传统显式三角形网格 + 纹理贴图（Triangle Mesh）</strong>：几何表面存在明确的离散顶点与边连接，GPU 光栅化速度极快（每秒数百帧）；但离散网格的拓扑增删<strong>难以全程平滑求导</strong>——当面对实拍照片中纤细杂乱的自行车辐条、动物绒毛、树叶空隙、薄雾或随观察角度流动的金属高光时，逆向拟合出的三角网格极易出现破洞、粘连与塑料假质感。</li>
  <li><strong>第二代：隐式神经辐射场（Neural Radiance Fields, NeRF，Mildenhall et al., ECCV 2020）</strong>：彻底抛弃离散网格，把整个三维场景装进一个多层感知机神经网络的参数权重 $\Theta$ 里——定义一个五维连续隐式函数 $F_\Theta(x, y, z, \theta, \phi) \to (\mathbf{c}, \sigma)$，输入任意三维空间坐标 $(x,y,z)$ 与视线观察方向角 $(\theta,\phi)$，网络直接输出该点的<strong>体积密度 $\sigma$（不透明阻挡率）与视角相关辐射颜色 $\mathbf{c}$</strong>。渲染某个像素时，沿相机光心穿过该像素的射线在三维空间中密集采样上百个点，逐点调用 MLP 查询 $(\mathbf{c}_i, \sigma_i)$ 并按经典体渲染（Volume Rendering）积分累加颜色。由于全程连续可微，NeRF 仅凭多视角照片重投影光度误差就能自动拟合出惊艳的半透明细节与镜面高光；但致命代价是<strong>连空无一物的空气区域也要沿每条射线采样查询庞大的神经网络</strong>——渲染一张 $1920\times 1080$ 画面需执行数亿次 MLP 前向计算，原始 NeRF 渲染一帧往往耗时数十秒（前图 c 中顶配画质的 Mip-NeRF360 帧率仅 $0.071\text{ fps}$，训练耗时长达 $48$ 小时）。</li>
  <li><strong>第三代：显式三维高斯泼溅（3D Gaussian Splatting, 3DGS，Kerbl et al., SIGGRAPH 2023）</strong>：既然 NeRF 的“连续可微半透明体积积分”善于逆向优化，而传统图形学的“显式空间基元直接投影光栅化”善于实时渲染，能否把两者完美结合？3DGS 给出了漂亮答案——<strong>彻底去掉耗时的神经网络 MLP 查询，改在三维空间中直接摆放数十万至数百万个半透明的“显式三维各向异性高斯椭球”</strong>（前图 a、b）！空旷空气处不放任何椭球（零无效采样），渲染时直接将三维椭球批量投影（“泼溅”）到二维屏幕图像块上按深度排序混合，一举在 $1080\text{p}$ 分辨率下突破 $100\text{ fps}$ 实时照片级漫游。</li>
</ul>

<h2 data-block-id="b-ch14-4-math-h2">2. 3D 高斯泼溅的数学基元、雅可比平面泼溅与自适应密度控制</h2>
<p data-block-id="b-ch14-4-prim-lead">以第 12.5 节 SfM（如 COLMAP）标定出的相机内外参及顺带生成的<strong>稀疏三维点云</strong>作为起点，3DGS 在每个初始点处放置一个三维高斯椭球基元。第 $i$ 个三维高斯椭球完全由以下<strong>四组显式可学习物理参数</strong>定义：</p>
<ol data-block-id="b-ch14-4-prim-params">
  <li><strong>三维中心位置（均值向量）$\boldsymbol{\mu}_i \in \mathbb{R}^3$</strong>：椭球在世界坐标系中的空间中心 $(X_i, Y_i, Z_i)^T$。</li>
  <li><strong>各向异性三维协方差矩阵 $\Sigma_i \in \mathbb{R}^{3\times 3}$</strong>：控制该三维高斯云团在空间中的形状——既可以缩成一颗圆球，也可以拉长成一根细丝（拟合自行车辐条或电线），还可以压扁成一片薄圆盘（紧贴集装箱平整铁皮，见前图 b 右侧将椭球缩小 $60\%$ 后显露出的扁平各向异性排列）：
  ${formula('b-ch14-4-gauss3d-eq',H`G_i(\mathbf{x}) = \exp\!\left(-\frac{1}{2}(\mathbf{x} - \boldsymbol{\mu}_i)^T \Sigma_i^{-1} (\mathbf{x} - \boldsymbol{\mu}_i)\right),\qquad \Sigma_i = R_i S_i S_i^T R_i^T`)}
  注意后半式的精妙工程参数化：直接对 $3\times 3$ 矩阵 $\Sigma_i$ 做无约束梯度下降极易破坏协方差矩阵必须满足的<strong>对称半正定性</strong>（出现负方差导致公式崩溃）；将其分解为三维旋转矩阵 $R_i$（用归一化四元数 $\mathbf{q}_i \in \mathbb{R}^4$ 存储）与三轴缩放对角阵 $S_i = \operatorname{diag}(s_x, s_y, s_z)$ 的乘积 $\Sigma_i = R_i S_i S_i^T R_i^T$ 后，无论梯度如何更新 $\mathbf{q}_i$ 与 $\mathbf{s}_i$，重构出的 $\Sigma_i$ 永远天然对称半正定！</li>
  <li><strong>不透明度标量 $\alpha_i \in (0, 1)$</strong>（经 Sigmoid 激活约束在 $(0,1)$ 区间，控制该椭球对后方光线的遮挡权重）。</li>
  <li><strong>球谐函数（Spherical Harmonics, SH）颜色系数</strong>：若只给每个椭球存一组固定 $(R,G,B)$，从不同角度看过去金属和玻璃就不会有流动的高光反射；使用低阶（如 $3$ 阶，每通道 $16$ 个系数）球谐正交基函数表达随视线方向 $(\theta,\phi)$ 连续变化的颜色 $\mathbf{c}_i(\theta,\phi)$，无需神经网络即可精确重现视角相关光泽。</li>
</ol>

<p data-block-id="b-ch14-4-splat-lead"><strong>为什么叫做“泼溅（Splatting）”？实时分块可微光栅化是如何工作的？</strong>想象手里攥着许多沾了不同颜料的半透明软雪球，隔着相机取景框朝玻璃窗扔过去——每个三维椭球打在二维像平面上都会摊开成一团边缘柔和衰减的<strong>二维半透明椭圆斑印（Splat）</strong>！给定新视角相机的世界到相机视图变换旋转矩阵 $W$，由于针孔透视投影 $(u,v) = \pi(\mathbf{X}_C)$ 是非线性的，Zwicker 等人（EWA Splatting）指出可在椭球中心处对透视投影做一阶泰勒展开（取 $2\times 3$ 局部仿射<strong>雅可比矩阵 $J$</strong>），从而直接闭式算出投影到二维像素平面上的 $2\times 2$ 二维高斯协方差矩阵 $\Sigma'_i$（省去矩阵第三行与第三列）：</p>
${formula('b-ch14-4-splat-eq',H`\Sigma'_i = J\,W\,\Sigma_i\,W^T J^T,\qquad \mathbf{C}(u,v) = \sum_{k=1}^{M} \mathbf{c}_k\,\tilde{\alpha}_k(u,v)\prod_{j=1}^{k-1}\bigl(1 - \tilde{\alpha}_j(u,v)\bigr)`)}
<p data-block-id="b-ch14-4-tile-blend">其中 $\tilde{\alpha}_k(u,v) = \alpha_k \exp\!\bigl(-\frac{1}{2}(\mathbf{u}-\boldsymbol{\mu}'_k)^T (\Sigma'_k)^{-1}(\mathbf{u}-\boldsymbol{\mu}'_k)\bigr)$ 是第 $k$ 个二维椭圆在像素 $(u,v)$ 处的有效不透明度。为了榨干 GPU 并行算力，3DGS 没有逐像素单独排序，而是将整幅屏幕划分为 $16\times 16$ 像素的<strong>图块（Tiles）</strong>，对覆盖各图块的高斯椭球按相机深度 $Z_C$ 执行一次极速全局基数排序，随后每个图块线程组在共享内存里按由近及远顺序依上式执行 $\alpha$ 混合（一旦累积透射率 $\prod(1-\tilde{\alpha}_j)$ 趋近于 $0$ 即被完全遮挡，立即提前终止后续混合）。</p>
<p data-block-id="b-ch14-4-densify">在训练阶段（前图 a 蓝线反向梯度流），将渲染出的图像与实拍照片计算 $\mathcal{L} = (1-\lambda)\mathcal{L}_1 + \lambda\,\mathcal{L}_{\mathrm{D\text{-}SSIM}}$ 复合光度损失并显式反向求导：一方面连续微调每个椭球的位置 $\boldsymbol{\mu}$、形状 $(R,S)$、不透明度 $\alpha$ 与球谐颜色；另一方面每隔固定迭代步执行<strong>自适应密度控制（Adaptive Density Control）</strong>——在几何细节缺失导致位置梯度剧烈的区域，若当前椭球很小（欠重建）则直接<strong>克隆（Clone）</strong>复制一颗填补空缺，若当前椭球过大（过重建，一颗大球笼统盖住了精细结构）则将其<strong>分裂（Split）</strong>为两颗缩小 $1.6$ 倍的小椭球精细雕刻；同时定期<strong>剪枝剔除（Prune）</strong>不透明度 $\alpha \lt \epsilon_\alpha$ 的近透明幽灵球。正是在这套“几何投影 + 可微混合 + 自适应生长修剪”的协同机制下，离散稀疏的 SfM 点云在几分钟内便生长为逼真灵动的实时三维视觉世界。</p>

${table('b-ch14-4-3d-compare-tbl', ['对比维度', '传统显式三角网格（Triangle Mesh）', '隐式神经辐射场（NeRF）', '3D 高斯泼溅（3D Gaussian Splatting）'], [
  ['<strong>场景几何与外观表征</strong>', '离散三维顶点、三角形面片连接与二维 UV 纹理贴图', '连续隐式多层感知机 $F_\\Theta(x,y,z,\\theta,\\phi) \\to (\\mathbf{c}, \\sigma)$', '数百万个显式三维各向异性高斯椭球（$\\boldsymbol{\\mu}, \\Sigma=RSS^TR^T, \\alpha, \\text{SH}$）'],
  ['<strong>正向渲染成像方式</strong>', '透视投影 + 重心插值 + Z-Buffer 硬表面光栅化', '沿每像素视线发射射线密集采样三维点查询 MLP 体渲染积分', '雅可比局部仿射投影至二维椭圆 + $16\\times 16$ 图块深度排序 $\\alpha$ 混合'],
  ['<strong>多视角照片逆向重建</strong>', '拓扑连接离散，难直接拟合毛发、薄雾与复杂视角高光', '全程连续可微，高光与半透明细节优异，但空域无效采样多、训练慢', '全程显式可微 + 自适应克隆/分裂/剪枝，训练快（数分钟级）且细节锐利'],
  ['<strong>实时新视角渲染帧率</strong>', '<strong>极高（数百 fps）</strong>，与现有游戏/CAD 管线完全兼容', '较慢（原始 NeRF 约 $0.05\\text{ fps}$，加速变体约 $10\\text{ fps}$）', '<strong>高（$1080\\text{p}$ 下常达 $100\\text{+} \\text{ fps}$）</strong>，显存占用高于隐式 MLP']
])}

${reviewHeading('b-ch14-4-review')}
${quiz('nerf-3dgs-compare-quiz',H`对比隐式神经辐射场（NeRF）与显式 3D 高斯泼溅（3D Gaussian Splatting, 3DGS）在新视角合成中的核心机制，下列叙述<strong>正确</strong>的是：`,['3DGS 在渲染每一帧新视角画面时，仍然需要沿着每个像素的视线采样上百个空间点并逐点输入多层感知机（MLP）查询体密度','为了保证优化过程中每个三维高斯椭球的 3×3 协方差矩阵 Σ 始终合法（对称半正定），3DGS 将其参数化分解为旋转矩阵 R 与缩放对角矩阵 S 的乘积 Σ = R S Sᵀ Rᵀ，并通过雅可比局部仿射投影直接泼溅至二维屏幕分块排序 α 混合，从而无需神经网络推理即可实现超百帧实时渲染','3DGS 中所有的三维高斯基元从 SfM 初始化后个数与半径永远固定不变，且只能表达各向同性的正球体'],1,H`3DGS 实现实时高帧率的关键正是<strong>彻底省去了渲染时的射线采样与 MLP 神经网络推理</strong>，改用显式各向异性三维高斯椭球经局部仿射投影直接进行分块深度排序与 $\alpha$ 光栅化混合；通过四元数旋转 $R$ 与三轴缩放 $S$ 分解 $\Sigma = R S S^T R^T$ 严格保障了梯度更新下协方差矩阵的对称半正定性；同时训练中还会通过自适应密度控制动态克隆、分裂与剪枝椭球。`)}
`));
