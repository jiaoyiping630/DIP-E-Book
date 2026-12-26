/* 第 14 章：图像生成基础 */
'use strict';

cp('14','0','ch14-intro','图像生成基础导读','拉普拉斯金字塔与泊松无缝融合 · 三角网格光栅化 · 超分辨率重建 · GAN / CycleGAN · 去噪扩散模型* · 3D 高斯泼溅*',reading(H`
<p data-block-id="b-ch14-intro-lead">回顾全书前十三章的知识版图：第 1 章至第 10 章探讨<strong>“输入图像 $\to$ 输出图像”</strong>的数字图像处理（增强、复原、压缩与分割）；第 11 章至第 13 章探讨<strong>“输入图像 $\to$ 结构化特征、三维几何或运动轨迹”</strong>的计算机视觉分析；而本章我们将视角翻转过来，迈入<strong>“从局部梯度约束、三维几何模型或低维潜变量分布出发，合成与渲染全新图像”</strong>的<strong>图像生成基础（Image Generation Fundamentals）</strong>。遵循“先传统物理与几何建模、后现代数据驱动生成”的认知脉络，全章五节依次串联起从经典梯度域编辑、正向三角网格渲染，到现代对抗博弈、去噪扩散可控生成与实时三维辐射场合成的核心思想：</p>

<figure data-block-id="b-ch14-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 214" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第14章图像生成基础由传统到现代的五节演进脉络图">
  <defs>
    <marker id="ch14-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch14-arro" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#9c4c27"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Top row: 14.1 -> 14.2 -->
    <rect x="18" y="16" width="344" height="78" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="190" y="38" font-size="12.0" font-weight="700" fill="#176d67">14.1 传统图像合成与三维图形渲染基础</text>
    <text x="190" y="58" font-size="10.1" fill="#223e37">拉普拉斯金字塔多尺度融合 · 梯度域泊松融合 Δf = ∇·v</text>
    <text x="190" y="76" font-size="10.0" fill="#466960">三维曲面三角形网格近似 → 透视投影 → 重心插值与 Z-Buffer</text>

    <path d="M362,55 L396,55" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch14-arr)"/>

    <rect x="398" y="16" width="344" height="78" rx="7" fill="#f7f5ee" stroke="#7a6f48" stroke-width="1.6"/>
    <text x="570" y="38" font-size="12.0" font-weight="700" fill="#574d2c">14.2 图像超分辨率重建：从插值到感知生成</text>
    <text x="570" y="58" font-size="10.1" fill="#3d3722">病态降采样逆问题 · 传统插值高频极限 · 稀疏字典与 SRCNN</text>
    <text x="570" y="76" font-size="10.0" fill="#5c5334">像素 MSE 条件均值平滑悖论 → VGG 感知损失与对抗超分 SRGAN</text>

    <!-- Bottom row: 14.3 -> 14.4 -> 14.5 -->
    <rect x="14" y="114" width="228" height="84" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="128" y="136" font-size="11.4" font-weight="700" fill="#9c4c27">14.3 生成对抗网络与图像翻译</text>
    <text x="128" y="156" font-size="9.8" fill="#473226">G 与 D 零和博弈 · 成对 pix2pix</text>
    <text x="128" y="174" font-size="9.7" fill="#6f5344">无配对循环一致性损失 CycleGAN</text>

    <path d="M242,156 L264,156" fill="none" stroke="#9c4c27" stroke-width="1.8" marker-end="url(#ch14-arro)"/>

    <rect x="266" y="114" width="228" height="84" rx="7" fill="#f3effa" stroke="#6b52ae" stroke-width="1.6"/>
    <text x="380" y="136" font-size="11.4" font-weight="700" fill="#523a96">14.4 去噪扩散与可控生成 *</text>
    <text x="380" y="156" font-size="9.8" fill="#322653">DDPM 渐进加噪与 U-Net 预测噪声</text>
    <text x="380" y="174" font-size="9.7" fill="#56477e">潜空间扩散 LDM · ControlNet 零卷积</text>

    <path d="M494,156 L516,156" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch14-arr)"/>

    <rect x="518" y="114" width="228" height="84" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="632" y="136" font-size="11.4" font-weight="700" fill="#27477a">14.5 从 NeRF 到 3D 高斯泼溅 *</text>
    <text x="632" y="156" font-size="9.8" fill="#1f3456">隐式辐射场射线查询 MLP vs.</text>
    <text x="632" y="174" font-size="9.7" fill="#3a5278">显式三维高斯椭球分块泼溅实时渲染</text>
  </g>
</svg>
<figcaption>第 14 章五节演进脉络：从传统梯度域泊松方程合成与正向三维网格光栅化起步，经超分辨率感知重建、GAN 对抗翻译与去噪扩散可控生成，最终汇合于可微三维高斯泼溅实时新视角合成</figcaption>
</figure>

<h2 data-block-id="b-ch14-intro-story">全章五节的递进脉络</h2>
<p data-block-id="b-ch14-intro-p1"><a href="#traditional-blending-rendering">14.1 节（传统图像合成与三维图形渲染基础）</a>立足以显式数学物理模型驱动的两块传统基石：一方面在二维图像无缝合成中，依次讲解<strong>拉普拉斯金字塔多尺度图像融合</strong>（“粗层宽带融底色、细层窄带保纹理”）与求解带边界约束离散拉普拉斯方程的<strong>梯度域泊松无缝融合（Poisson Blending）</strong>；另一方面在三维到二维的正向计算机图形学中，阐明为何普遍采用<strong>三角形网格（Triangle Mesh）</strong>近似复杂曲面，并串起针孔透视投影、<strong>重心坐标属性插值</strong>与 <strong>Z-Buffer 深度消隐</strong>的标准光栅化渲染管线。</p>
<p data-block-id="b-ch14-intro-p2"><a href="#super-resolution">14.2 节（图像超分辨率重建）</a>充当从传统插值通往深度学习生成的天然桥梁：从欠定逆问题出发解释为何传统插值无法恢复丢失的高频细节，进而在剖析端到端卷积网络（如 SRCNN）时点破一个极具启发性的核心矛盾——<strong>最小化像素级均方误差（MSE）虽能刷高 PSNR 指标，却会输出所有可能高频纹理的条件均值而显得模糊</strong>，由此自然引出感知损失与对抗超分（SRGAN）。<a href="#gan-cyclegan-synthesis">14.3 节（生成对抗网络与跨域图像翻译）</a>系统讲解 <strong>GAN</strong> 的生成器—判别器零和博弈原理、成对条件生成 <code>pix2pix</code> 以及无需成对训练数据即可凭借<strong>循环一致性损失</strong>实现油画与照片互转的 <strong>CycleGAN</strong>。<a href="#diffusion-models-generation">14.4 节（去噪扩散模型与可控图像生成 *）</a>进一步解析当代文生图基座如何将“一步到位造假”拆解为几百步温和稳定的<strong>渐进加噪与反向噪声预测（DDPM）</strong>，以及 <strong>Latent Diffusion（Stable Diffusion）</strong>与 <strong>ControlNet</strong> 如何实现高效潜空间生成与边缘/深度几何精准控制。最后，<a href="#gaussian-splatting-3d">14.5 节（从 NeRF 到 3D 高斯泼溅 *）</a>将第 12 章的多视图相机几何、14.1 节的光栅化渲染与现代梯度优化融为一体，解析 <strong>3D Gaussian Splatting（3DGS）</strong>如何用显式三维高斯椭球实现照片级实时新视角合成。</p>

<h2 data-block-id="b-ch14-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch14-goal-1">理解梯度域泊松图像融合“保持源区域内部梯度场、严格衔接目标背景边界像素”的离散线性方程原理；掌握三维曲面三角形网格近似的优势、屏幕光栅化重心坐标插值判据与 Z-Buffer 逐像素消隐机制。</li>
  <li data-block-id="b-ch14-goal-2">理解图像超分辨率重建的病态逆问题本质，能从条件数学期望角度解释纯像素 $L_2$/MSE 损失导致高频纹理平滑化的成因，理解感知损失与对抗损失的作用及真实性风险边界。</li>
  <li data-block-id="b-ch14-goal-3">掌握 GAN 生成器与判别器的极小极大博弈目标及 CycleGAN 循环一致性损失的空间结构守恒作用；理解去噪扩散模型（DDPM / LDM）前向一步闭式加噪与反向噪声预测均方误差的核心思想；了解 NeRF 与 3D 高斯泼溅在场景表征形式与渲染效率上的核心差异。</li>
</ul>

<h2 data-block-id="b-ch14-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch14-qp-list">
  <li><strong>金字塔多尺度融合、泊松融合与三角网格光栅化</strong>：<strong>拉普拉斯金字塔融合</strong>将底色低频与表皮高频分层采用不同过渡带宽消除拼接重影；<strong>泊松融合</strong>固定边界 $f|_{\partial\Omega}=f^*|_{\partial\Omega}$ 并令区域内部四邻域灰度差逼近源贴图拉普拉斯响应，使抠图贴片色调自动融入异色背景；三维图形渲染普遍以<strong>三角形网格</strong>逼近曲面（三点必共面且内部属性呈仿射线性），投影至屏幕栅格后用<strong>重心坐标 $(\alpha,\beta,\gamma \ge 0)$</strong> 判定内点并插值属性，配合 <strong>Z-Buffer</strong> 逐像素比较深度解决前后穿插遮挡。<a class="qp-ref" href="#traditional-blending-rendering">14.1 节</a></li>
  <li><strong>超分辨率重建与 MSE 平滑悖论</strong>：双线性/双三次插值属固定低通核，无法生成截止频率之上的高频分量；深度回归超分若仅最小化像素级 <strong>$L_2$/MSE 损失</strong>，其理论最优解为多种潜在高清纹理的<strong>条件均值 $\mathbb{E}[I_{\mathrm{HR}}\mid I_{\mathrm{LR}}]$</strong>（PSNR 高但毛发细节平滑模糊），引入预训练特征<strong>感知损失</strong>与对抗损失（如 SRGAN）方可把重建结果推回自然图像流形。<a class="qp-ref" href="#super-resolution">14.2 节</a></li>
  <li><strong>GAN 零和博弈与 CycleGAN 循环一致性</strong>：<strong>GAN</strong> 通过生成器 $G$“造假”与判别器 $D$“鉴伪”的 $\min_G\max_D$ 博弈隐式逼近真实图像分布；成对监督翻译 <code>pix2pix</code> 结合 U-Net 生成器与 PatchGAN 判别器；无成对样本翻译 <strong>CycleGAN</strong> 同时训练 $G:X\to Y$ 与 $F:Y\to X$ 并施加<strong>循环一致性损失 $\|F(G(x))-x\|_1 + \|G(F(y))-y\|_1$</strong>，防止生成图像丢失原图主体几何构图。<a class="qp-ref" href="#gan-cyclegan-synthesis">14.3 节</a></li>
  <li><strong>去噪扩散模型（DDPM）、潜空间扩散（LDM）与 ControlNet</strong>：<strong>DDPM</strong> 将生成拆解为无需学习的固定前向渐进加噪（$\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\mathbf{x}_0 + \sqrt{1-\bar{\alpha}_t}\boldsymbol{\epsilon}$）与基于 U-Net/DiT 的反向噪声预测 MSE 训练；<strong>LDM（Stable Diffusion）</strong>先经感知自编码器压缩至紧凑潜空间去噪并以交叉注意力注入文本语义；<strong>ControlNet</strong> 通过冻结主干、复制可训练编码分支与零初始化卷积实现边缘/深度等像素级空间几何精准引导。<a class="qp-ref" href="#diffusion-models-generation">14.4 节</a></li>
  <li><strong>NeRF 与 3D 高斯泼溅（3DGS）</strong>：<strong>NeRF</strong> 用隐式 MLP 编码五维连续体密度与视角颜色，每像素需沿射线密集采样上百点做网络查询故渲染较慢；<strong>3DGS</strong> 由 SfM 点云初始化显式三维各向异性高斯椭球（$\Sigma = RSS^TR^T$、不透明度 $\alpha$、球谐视角颜色），直接投影泼溅至二维屏幕分块深度排序 $\alpha$ 混合，兼顾分钟级可微重建与超百帧实时渲染。<a class="qp-ref" href="#gaussian-splatting-3d">14.5 节</a></li>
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
<p data-block-id="b-ch14-1-poisson-idea">Pérez 等人在 SIGGRAPH 2003 提出的<strong>泊松图像编辑（Poisson Image Editing）</strong>抓住了人类视觉系统的一条关键生理特性：<strong>人眼对局部急剧的梯度跳变（接缝边缘）极为敏感，而对大范围平缓过渡的基底亮度或色调偏移则非常宽容</strong>。因此，真正自然的融合根本不应该直接拷贝源贴图的绝对像素灰度 $g(x,y)$，而应当<strong>拷贝源贴图内部相邻像素之间的明暗相对起伏，同时要求待求合成区域 $\Omega$ 的外圈边界像素严格等于目标背景图像 $f^*$ 的像素值</strong>！落到离散二维像素网格上（在 R、G、B 三通道各自独立求解），对区域 $\Omega$ 内部的每一个未知像素 $p$，记其上下左右 4-邻域为 $\mathcal{N}_4(p)$，直接令 $p$ 与四邻域的灰度差之和等于源贴图对应位置的灰度差之和（即 <a href="#sharpening">第 3-2.5 节</a>的 4-邻域离散拉普拉斯响应相等），便得到极其清爽的稀疏线性方程组：</p>
${formula('b-ch14-1-poisson-disc-eq',H`4f_p - \sum_{q\in\mathcal{N}_4(p)\cap\Omega} f_q \;=\; \underbrace{\sum_{q\in\mathcal{N}_4(p)\cap\partial\Omega} f_q^*}_{\text{紧贴外边界的已知背景像素}} + \underbrace{\sum_{q\in\mathcal{N}_4(p)} (g_p - g_q)}_{\text{源贴图的 4-邻域离散拉普拉斯}}`)}
<p data-block-id="b-ch14-1-poisson-explain">这个离散方程的物理图景一目了然：如果源贴图是一片平坦常数（$g_p - g_q = 0$），方程退化为四邻域均值方程 $f_p = \frac{1}{4}\sum_{q\in\mathcal{N}_4(p)} f_q$，其解就像在高低起伏的目标边界框 $\partial\Omega$ 上绷紧一张光滑的肥皂膜，将周边背景的颜色冷暖平缓延拓进区域内部；一旦加上右端源贴图的拉普拉斯项 $\sum(g_p - g_q)$，就等于<strong>在这张自动贴合了目标背景色调的光滑基底膜上，原封不动地雕刻出源贴图内部的全部细节纹理起伏</strong>（前图 c）！</p>
${disclosure('扩展阅读：从连续梯度变分能量到泊松偏微分方程（Δf = ∇·v）及混合梯度场',H`
<p data-block-id="b-ch14-1-poisson-ext">在连续数学表述中，设希望合成区域 $\Omega$ 内的图像梯度 $\nabla f$ 尽可能逼近给定的引导向量场 $\mathbf{v}(x,y)$（标准无缝克隆取 $\mathbf{v} = \nabla g$），并施加狄利克雷（Dirichlet）边界条件：</p>
${formula('b-ch14-1-poisson-var',H`\min_{f}\;\iint_{\Omega} \bigl\|\nabla f(x,y) - \mathbf{v}(x,y)\bigr\|_2^2\,dx\,dy \qquad \text{s.t.}\quad f\big|_{\partial\Omega} = f^*\big|_{\partial\Omega}`)}
<p data-block-id="b-ch14-1-poisson-ext2">应用变分法欧拉—拉格朗日极值条件 $\frac{\partial \mathcal{L}}{\partial f} - \frac{\partial}{\partial x}\frac{\partial \mathcal{L}}{\partial f_x} - \frac{\partial}{\partial y}\frac{\partial \mathcal{L}}{\partial f_y} = 0$，立即导出经典的<strong>泊松偏微分方程</strong> $\Delta f = \nabla\cdot\mathbf{v}$（其中 $\Delta f = f_{xx} + f_{yy}$，散度 $\nabla\cdot\mathbf{v} = \frac{\partial v_x}{\partial x} + \frac{\partial v_y}{\partial y}$；当 $\mathbf{v}=\nabla g$ 时右端恰为 $\Delta g$，离散化后即得正文线性方程组）。此外，若要把一幅带透明空隙的手写字或彩虹贴到有砖墙纹理的背景上而不抹平背景砖缝，可采用<strong>混合梯度（Mixed Gradients）</strong>：在每对相邻像素 $(p,q)$ 上比较背景梯度 $|f_p^* - f_q^*|$ 与源图梯度 $|g_p - g_q|$，择幅值更大者作为右端引导差值，即可让背景强纹理与前景强笔画同时显现。</p>`)}
<p data-block-id="b-ch14-1-poisson-lab-lead">在下方实验中拖动圆形源贴片跨越不同冷暖明暗的天空与湖面背景，切换三种合成模式直观对比边界消除过程：</p>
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
<p data-block-id="b-ch14-2-hook">在卫星遥感、老旧历史影像修复、医学显微成像与手机长焦数码变焦中，我们经常面对一张受传感器分辨率或拍摄距离限制的低分辨率图像 $I_{\mathrm{LR}}$，希望由它恢复出细节清晰的高分辨率图像 $I_{\mathrm{HR}}$——这就是<strong>单幅图像超分辨率重建（Single-Image Super-Resolution, SISR）</strong>。从第 2 章的多项式插值一路演进到现代生成式深度学习，超分辨率的发展史恰恰浓缩了整个图像生成领域<strong>“如何利用自然图像先验填补丢失高频信息”</strong>的四代方法论跃迁：</p>

<figure data-block-id="b-ch14-2-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 138" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="单幅图像超分辨率重建四代技术路线演进图">
  <defs>
    <marker id="sr-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="12" y="14" width="172" height="110" rx="7" fill="#f7f5ee" stroke="#7a6f48" stroke-width="1.5"/>
    <text x="98" y="36" font-size="11.1" font-weight="700" fill="#574d2c">① 无学习固定核插值</text>
    <text x="98" y="55" font-size="9.6" fill="#3d3722">最近邻 / 双线性 / 双三次</text>
    <text x="98" y="73" font-size="9.5" fill="#5c5334">本质为固定低通平滑包络；</text>
    <text x="98" y="91" font-size="9.3" fill="#9c4c27">痛点：零高频创造力，边缘发虚</text>
    <text x="98" y="110" font-size="9.2" font-weight="700" fill="#574d2c">第 2.1 节插值基线</text>

    <path d="M184,69 L202,70" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#sr-arr)"/>

    <rect x="204" y="14" width="172" height="110" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.5"/>
    <text x="290" y="36" font-size="11.1" font-weight="700" fill="#176d67">② 耦合高低清稀疏字典</text>
    <text x="290" y="55" font-size="9.6" fill="#223e37">成对字典共享稀疏表达系数</text>
    <text x="290" y="73" font-size="9.5" fill="#466960">首次从外部图库“借高频经验”；</text>
    <text x="290" y="91" font-size="9.3" fill="#9c4c27">痛点：逐块迭代稀疏求解极慢</text>
    <text x="290" y="110" font-size="9.2" font-weight="700" fill="#176d67">Yang et al. (TIP 2010)</text>

    <path d="M376,69 L394,70" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#sr-arr)"/>

    <rect x="396" y="14" width="172" height="110" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.5"/>
    <text x="482" y="36" font-size="11.1" font-weight="700" fill="#27477a">③ 像素 MSE 端到端回归</text>
    <text x="482" y="55" font-size="9.6" fill="#1f3456">把字典映射展开为深层卷积/ViT</text>
    <text x="482" y="73" font-size="9.5" fill="#3a5278">客观 PSNR 刷至极限；</text>
    <text x="482" y="91" font-size="9.3" fill="#9c4c27">痛点：输出条件均值使毛发涂蜡</text>
    <text x="482" y="110" font-size="9.2" font-weight="700" fill="#27477a">SRCNN → EDSR → SwinIR</text>

    <path d="M568,69 L586,70" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#sr-arr)"/>

    <rect x="588" y="14" width="160" height="110" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.5"/>
    <text x="668" y="36" font-size="11.1" font-weight="700" fill="#9c4c27">④ 感知与对抗/扩散生成</text>
    <text x="668" y="55" font-size="9.6" fill="#473226">VGG 特征感知损失 + 对抗判别</text>
    <text x="668" y="73" font-size="9.5" fill="#6f5344">跳出模糊均值、踏回真实纹理流形</text>
    <text x="668" y="91" font-size="9.3" fill="#7a5b4a">(需警惕医疗/刑侦幻觉边界)</text>
    <text x="668" y="110" font-size="9.2" font-weight="700" fill="#9c4c27">SRGAN → Real-ESRGAN / StableSR</text>
  </g>
</svg>
<figcaption>单幅图像超分辨率重建四代演进：从无学习低通插值，经稀疏字典高频迁移与端到端 MSE 回归，走向打破条件均值平滑悖论的感知生成超分</figcaption>
</figure>
${cf('b-ch14-2-fig','ch14-2-super-resolution','4 倍单图超分辨率重建方法对比（右下角黄框为胡须与眼角高频区局部放大）：(a) 低分辨率输入最近邻放大呈现严重方块马赛克；(b) 双三次插值边缘与胡须均模糊发虚；(c) 仅最小化像素级 L₂/MSE 损失的回归重建虽提升了 PSNR 与主轮廓锐度，但细密毛发仍趋向平滑均值；(d) 富含真实高频细节的高清目标图像')}

<h2 data-block-id="b-ch14-2-illposed-h2">1. 为什么超分辨率是一个病态欠定逆问题？传统插值与字典先验</h2>
<p data-block-id="b-ch14-2-illposed-p1">从物理退化过程看，一幅低分辨率图像 $I_{\mathrm{LR}}$ 通常由高分辨率原图 $I_{\mathrm{HR}}$ 先经光学点扩散模糊核 $k$ 低通卷积、再按倍率 $s$（如 $s=4$）空间降采样并叠加强度为 $\mathbf{n}$ 的传感器噪声生成：</p>
${formula('b-ch14-2-deg-eq',H`I_{\mathrm{LR}} = \bigl(I_{\mathrm{HR}} * k\bigr)\!\downarrow_s + \;\mathbf{n}`)}
<p data-block-id="b-ch14-2-illposed-p2">当放大倍率 $s = 4$ 时，已知低清图里的 $1$ 个像素要反推出高清图里 $4 \times 4 = 16$ 个未知像素！存在无穷多种不同的高频细节组合在模糊降采样后都会坍缩成完全相同的低清像素块，因此超分辨率是典型的<strong>病态欠定逆问题（Ill-posed Inverse Problem）</strong>。沿着如何引入附加约束（先验）来缩小解空间，早期传统方法经历了两代演进：</p>
<ul data-block-id="b-ch14-2-trad-list">
  <li><strong>无学习固定核多项式插值（最近邻、双线性、双三次插值）</strong>：回顾 <a href="#sampling">第 2.1 节</a>与第 4 章奈奎斯特采样定理，固定多项式插值仅对周围相邻已知像素做局部平滑加权平均，在频率域等价于乘以一个固定的低通滤波包络——它既不会、也不可能凭空创造出降采样截止频率之上已经彻底丢失的高频频谱分量，因此放大后必然出现锯齿阶梯或边缘发虚（上图 a、b）。</li>
  <li><strong>基于样本块与耦合稀疏字典的传统学习型超分</strong>：既然局部插值公式无中生有不了高频，研究者想到<strong>向海量真实高清照片“借高频经验”</strong>。典型代表是 Yang 等人（TIP 2010）提出的<strong>稀疏编码超分辨率</strong>：离线在成对的“低清块—高清块”样本库上联合训练一套低清字典 $D_l$ 与对应的高清字典 $D_h$，测试时把输入低清块拆解为少数几个低清字典原子的组合，再直接换上同编号的高清字典原子拼回去，即可把字典里记住的锐利边缘迁移回来。</li>
</ul>
${disclosure('扩展阅读：耦合稀疏字典的 L₁ 正则求解与现代网络末端亚像素卷积（PixelShuffle）上采样机制',H`
<ul data-block-id="b-ch14-2-dict-ext">
  <li><strong>稀疏字典超分形式化求解</strong>：对输入低清图像块向量 $\mathbf{y}$，先通过带 $L_1$ 稀疏惩罚的 Lasso 优化求出稀疏激活系数 $\boldsymbol{\alpha}^* = \arg\min_{\boldsymbol{\alpha}} \|\mathbf{y} - D_l\boldsymbol{\alpha}\|_2^2 + \lambda\|\boldsymbol{\alpha}\|_1$，再直接与耦合高清字典相乘重构高清块 $\hat{\mathbf{x}} = D_h\boldsymbol{\alpha}^*$。由于测试阶段每个重叠小块都要单独跑几十步迭代优化，处理一张大图往往耗时数秒至数十秒。</li>
  <li><strong>从预插值输入到末端亚像素卷积重排（PixelShuffle）</strong>：早期 SRCNN 先把低清图用双三次插值放大 $r$ 倍再喂进卷积层，意味着所有卷积都在庞大的高分辨率网格上空耗算力（放大 $4$ 倍则计算量暴涨 $16$ 倍！）。Shi 等人（ESPCN, CVPR 2016）提出的<strong>亚像素卷积层（PixelShuffle）</strong>让主体残差网络全程在紧凑的低清尺寸 $H\times W$ 上飞速提取 $C\cdot r^2$ 个通道特征，仅在最后一层将每个像素位置上的 $r^2$ 个通道数值像铺瓷砖一样无参数周期重排为 $r\times r$ 空间小块（$H\times W\times Cr^2 \to rH\times rW\times C$），既提速十余倍又消除了转置卷积常见的棋盘格伪影，成为 SRGAN、EDSR 与 SwinIR 的通用标配。</li>
</ul>`)}

<h2 data-block-id="b-ch14-2-deep-h2">2. 端到端深度回归与“均方误差（MSE / PSNR）平滑悖论”</h2>
<p data-block-id="b-ch14-2-blackbox-lead">迈入深度学习时代后，有监督超分辨率的核心工程范式变得格外简洁直观（见下图 a）：<strong>甚至不需要耗费任何人力去手工标注训练数据</strong>——只需在互联网或专业图库中收集大批清晰的高分辨率真实图像 $I_{\mathrm{HR}}$ 作为标准答案，在程序中按退化公式对它们施加模糊与降采样即可自动构造出成千上万对严格对齐的 $(I_{\mathrm{LR}},\, I_{\mathrm{HR}})$ 训练样本。随后完全可以把中间的超分辨率神经网络视作一个参数为 $\theta$ 的可训练<strong>“黑盒” $f_\theta$</strong>：输入一张低分辨率图像 $I_{\mathrm{LR}}$，输出一张高分辨率重建图像 $\hat{I}_{\mathrm{HR}} = f_\theta(I_{\mathrm{LR}})$，拿输出与真值 $I_{\mathrm{HR}}$ 计算损失并反向传播更新参数即可完成训练！</p>
${cf('b-ch14-2-fw-fig','ch14-2-sr-framework','有监督深度学习图像超分辨率的样本构建与训练框架：(a) 收集高清图像经降采样退化自动生成成对 (I_LR, I_HR) 样本，将超分网络作为“输入低清图 → 输出高清图”的可训练黑盒端到端优化；(b) 最早的端到端卷积超分网络 SRCNN 原论文三层结构（Dong et al., ECCV 2014）')}
<p data-block-id="b-ch14-2-srcnn-p1">打开这个黑盒看内部演进：2014 年，Dong 等人在 ECCV 提出首个端到端深度学习超分网络 <strong>SRCNN</strong>（上图 b），一举点破了传统稀疏字典编码与卷积神经网络的内在等价性——<strong>传统稀疏超分的“局部块特征提取 $\to$ 低清到高清字典非线性映射 $\to$ 重叠高清块加权聚合重建”三个步骤，在数学形式上恰好对应一个仅含三层卷积的神经网络</strong>！在此启发下，后续引入深层残差跳跃连接与末端亚像素卷积重排上采样层（PixelShuffle，直接在低分辨率特征空间运算以大幅提速）的 <strong>EDSR / RCAN</strong> 以及引入窗口自注意力的 <strong>SwinIR</strong>，在大规模降采样配对数据集上以像素级 $L_2$ 均方误差（MSE）或 $L_1$ 误差为损失函数端到端训练，将客观峰值信噪比（PSNR）推向了前所未有的高度。</p>
<p data-block-id="b-ch14-2-mse-paradox">然而人们很快发现了一个极其反直觉的工程现象（前图 c）：<strong>当放大倍率高达 $4\times$ 乃至 $8\times$ 时，纯粹靠最小化像素 MSE 训练出的超分网络，虽然算出来的 PSNR 数值全场最高，人眼看上去猫咪的毛发、草坪与砖石表面却总是像涂了一层蜡一样平滑发糊！</strong>为什么会出现“客观 PSNR 越高、主观纹理反而越糊”的悖论？根源就藏在均方误差的统计学性质里：</p>
${formula('b-ch14-2-mse-exp',H`f_{\mathrm{MSE}}^*\bigl(I_{\mathrm{LR}}\bigr) = \arg\min_{\hat{I}}\;\mathbb{E}_{I_{\mathrm{HR}}\mid I_{\mathrm{LR}}}\!\Bigl[\bigl\|I_{\mathrm{HR}} - \hat{I}\bigr\|_2^2\Bigr] \;=\; \mathbb{E}\bigl[I_{\mathrm{HR}} \;\big|\; I_{\mathrm{LR}}\bigr]`)}
<p data-block-id="b-ch14-2-mse-explain">上式表明：当同一个模糊的低清毛发块 $I_{\mathrm{LR}}$ 可能对应成百上千种相位略微错开的真实高清毛发纹理 $\{I_{\mathrm{HR}}^{(1)}, I_{\mathrm{HR}}^{(2)}, \dots\}$ 时，<strong>能够让逐像素平方误差期望值达到最小的唯一数学最优解，恰恰是把这成百上千种可能的清晰毛发纹理全部叠加起来取算术平均（条件数学期望）</strong>！试想把向左偏半个像素的亮毛和向右偏半个像素的暗缝平均在一起，高频振荡相互抵消，剩下的自然就是一片安全保守、绝不会错位受重罚的灰色平滑均值。</p>

<h2 data-block-id="b-ch14-2-percep-h2">3. 感知损失与生成式超分：踏入自然图像流形（及真实性边界）</h2>
<p data-block-id="b-ch14-2-percep-p1">要想打破条件均值平滑魔咒、真正生成如前图 (d) 般根根分明的高频纹理，损失函数就必须从“严苛惩罚单像素微小错位”转向“衡量高层纹理统计结构是否逼真”。以里程碑工作 <strong>SRGAN</strong>（Ledig et al., CVPR 2017，原论文流形直觉与网络架构见下图）、<strong>ESRGAN / Real-ESRGAN</strong>（Wang et al., 2018/2021）及近年<strong>扩散超分模型（如 SR3、StableSR）</strong>为代表的生成式超分，为此引入了两项关键监督机制：</p>
${cf('b-ch14-2-srgan-fig','ch14-2-srgan-perceptual-arch','生成对抗超分辨率代表作 SRGAN 的自然图像流形直觉与原论文网络架构（Ledig et al., CVPR 2017）：(a) 同一低清块对应流形（红框）上多种合理高清纹理，最小化像素 MSE 会输出位于流形之外的模糊算术平均解（蓝框），而对抗与感知损失则驱使重建结果跳回真实高清纹理流形（橙框）；(b) SRGAN 由含 B 个残差块及末端 PixelShuffler 亚像素上采样层的生成器与 VGG 式判别器对抗训练而成')}
<ul data-block-id="b-ch14-2-percep-list">
  <li><strong>深度特征感知损失（Perceptual Loss）</strong>：不再只比较重建图 $\hat{I}$ 与真值图 $I_{\mathrm{HR}}$ 的原始 RGB 像素差，而是将两者同步送入 <a href="#deep-global-features">第 11-3.3 节</a>介绍的冻结预训练视觉主干（如 VGG-19），提取中间卷积特征图 $\phi_l(\cdot)$ 计算特征空间距离 $\|\phi_l(\hat{I}) - \phi_l(I_{\mathrm{HR}})\|_2^2$，促使输出图像具备与真实照片一致的边缘锐度与局部纹理统计。</li>
  <li><strong>生成对抗损失与退化建模（GAN / Diffusion Prior）</strong>：如 14.3 节即将展开的那样，引入判别器网络（或预训练扩散模型的自然图像分布先验），迫使网络不要停留在多解之间的模糊折中均值点上，而是勇敢挑选图像流形上一个具体、清晰的高频纹理解；<strong>Real-ESRGAN</strong> 更进一步用随机组合的多阶模糊、振铃、噪声与 JPEG 压缩模拟真实世界复杂退化（盲超分），成为老照片与低清视频画质增强的工业主流工具。</li>
  <li><strong>必须铭记的科学底线（幻觉风险与失真—感知权衡）</strong>：Blau 与 Michaeli（CVPR 2018）从数学上证明了<strong>失真度（如 RMSE / PSNR）与感知自然度之间存在固有的不可兼得权衡（Distortion–Perception Tradeoff）</strong>——生成式超分之所以清晰，是因为它根据统计先验“脑补（幻觉，Hallucination）”出了高频细节。这在影视修复、游戏贴图放大与日常摄影中赏心悦目；但在<strong>医学肿瘤筛查、刑侦监控车牌/人脸取证以及精密卫星定量遥感</strong>中，盲目套用强生成式超分极可能伪造出原本不存在的病变血管或错误字符，此时必须严守物理可信度优先的原则！</li>
</ul>

${reviewHeading('b-ch14-2-review')}
${quiz('sr-mse-paradox-quiz',H`在 4 倍以上的单幅图像超分辨率重建任务中，为什么纯粹以像素级均方误差（MSE / $L_2$ 损失）训练的深度回归网络往往取得很高的 PSNR 指标，但生成的毛发、草地等精细纹理在人眼看来却偏平滑模糊？`,['因为卷积神经网络只包含低通平滑卷积核，在数学上无法表达任何高频边缘信号','因为高倍率超分辨率是一对多的病态逆问题（同一低清块对应多种相位略异的合理高清纹理），最小化像素均方误差的理论最优解恰为所有潜在高清解的条件数学期望 E[I_HR | I_LR]，将多种高频纹理平均叠加后自然抵消了锐利细节','因为 PSNR 数值越大代表重建图像与真实高清原图之间的像素平方误差越大'],1,H`PSNR 与 MSE 严格负相关（MSE 越小则 PSNR 越高）；深层非线性网络完全具备表达高频的能力，问题出在<strong>一对多歧义下的 MSE 目标函数本身</strong>：当存在多种可能的细节相位时，猜测任何一个具体相位一旦错开半个像素就会招致巨大的平方惩罚，唯有输出所有可能高清解的<strong>条件均值 $\mathbb{E}[I_{\mathrm{HR}}\mid I_{\mathrm{LR}}]$</strong> 才能使期望平方误差最小，从而导致高频纹理被平均抹平。`)}
`));

cp('14','3','gan-cyclegan-synthesis','生成对抗网络与跨域图像翻译：GAN、pix2pix 与 CycleGAN','生成器与判别器极小极大零和博弈 · 成对条件生成 pix2pix（U-Net + PatchGAN） · 无配对循环一致性损失 CycleGAN',reading(H`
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
<p data-block-id="b-ch14-3-gan-issues">当然，交替对抗训练是一把双刃剑，原始 GAN 在工程训练中面临两大经典难点：① <strong>判别器过强导致梯度消失</strong>（当训练初期假图破绽百出、$D(G(\mathbf{z}))\approx 0$ 时，生成器损失曲面趋于平坦）；② <strong>模式崩溃（Mode Collapse）</strong>——生成器发现只要反复画某两三张特别逼真的特定人脸就能稳稳骗过当前判别器，于是放弃覆盖整个数据分布的多样性，退化为“千篇一律”。</p>
${disclosure('扩展阅读：为什么判别器太聪明反而教不会生成器？从非饱和损失到 Wasserstein 距离（WGAN-GP）',H`
<p data-block-id="b-ch14-3-wgan-ext">在原始极小极大目标中，当判别器 $D$ 被训练到最优时，最小化生成器目标在数学上等价于最小化真实分布 $p_{\mathrm{data}}$ 与生成分布 $p_G$ 之间的 <strong>Jensen–Shannon（JS）散度</strong>。问题在于高维像素空间中真实自然图像与初期随机假图各自支撑在极薄的低维流形上，几乎处处无重叠——此时两个分布的 JS 散度恒等于常数 $\ln 2$，导数处处为 $0$，导致生成器完全收不到改进方向！工程上首先用<strong>非饱和启发式目标</strong>（将 $\min_G \ln(1 - D(G(\mathbf{z})))$ 改为 $\max_G \ln D(G(\mathbf{z}))$）缓解初期零梯度；随后 Arjovsky 等人（2017）提出 <strong>Wasserstein GAN（WGAN / WGAN-GP）</strong>，将判别器最后一层的 Sigmoid 去掉改为连续打分的“评论家（Critic）”，并施加梯度范数趋近 $1$ 的 Lipschitz 惩罚项，改去度量<strong>推土机距离（Earth-Mover / Wasserstein-1 距离）</strong>——哪怕真假两个分布相隔十万八千里毫无重叠，推土机距离依然随它们靠近而平滑线性下降，从而持续向生成器提供稳定可靠的训练梯度。</p>`)}

<h2 data-block-id="b-ch14-3-cycle-h2">2. 跨域图像到图像翻译：从成对监督 pix2pix 到无配对 CycleGAN</h2>
<p data-block-id="b-ch14-3-pix2pix">无条件 GAN 的输入只是随机噪声 $\mathbf{z}$，我们无法精细控制它画什么构图；而在实际工程中，更常见的需求是<strong>图像到图像翻译（Image-to-Image Translation）</strong>——给定一幅源域图像 $x \in X$（如建筑线稿、语义分割掩膜、黑夜街景或普通骏马照片），将其转换为保持相同空间构图的目标域图像 $y \in Y$（如逼真建筑立面、白昼街景或斑马照片）。</p>
<p data-block-id="b-ch14-3-p2p-detail">当手头拥有<strong>严格逐像素对齐的成对训练集 $\{(x_i, y_i)\}_{i=1}^N$</strong>（例如由同一张真实照片自动提取出的鞋子线稿 $x_i$ 与原图 $y_i$，或灰度图与彩色原图）时，Isola 等人（CVPR 2017）提出的里程碑框架 <strong><code>pix2pix</code></strong>（见下图）确立了成对条件图像翻译的标准范式：</p>
${cf('b-ch14-3-p2p-fig','ch14-3-pix2pix-architecture','成对条件对抗图像翻译框架 pix2pix 原论文机制与多任务通用效果（Isola et al., CVPR 2017）：(a) 上：条件判别器 D(x, y) 必须同时查看输入线稿 x 与待检图像（防止生成器画出一只与输入轮廓无关的真鞋蒙混过关），下：生成器采用带跨层跳跃连接的 U-Net 将底层边缘位置精准直传至输出端；(b) 同一套网络与损失函数无需手工调参即可通用于语义标签转街景/建筑、黑白照片上色、航拍转地图、昼夜转换及手绘线稿转实物')}
<ul data-block-id="b-ch14-3-i2i-list">
  <li><strong><code>pix2pix</code> 的三大组件协同</strong>：① 生成器 $G(x)$ 弃用纯瓶颈编码—解码器而采用 <a href="#supervised-sam-segmentation">10-2.6 节</a>学过的 <strong>U-Net 跳跃连接</strong>（上图 a 下），使输入线稿的像素级边缘坐标无需挤过狭窄瓶颈即可直达输出端；② 条件判别器 $D(x, y)$ 采用<strong>局部感受野判别器（PatchGAN）</strong>——不对整张大图只打一个总分，而是在每个 $N\times N$（如 $70\times 70$）局部感受野窗口上逐块鉴定高频纹理真伪，参数极少且可处理任意尺寸图像；③ 损失函数联合优化条件对抗损失与像素级 $L_1$ 重建损失 $\|y - G(x)\|_1$（用 $L_1$ 负责锁定低频整体颜色与布局，用 PatchGAN 负责补齐锐利高频质感）。</li>
  <li><strong>现实瓶颈与无配对跨域翻译（<code>CycleGAN</code>，Zhu et al., ICCV 2017）</strong>：然而在绝大多数极具魅力的跨风格、跨物种或跨季节任务中，<strong>成对对齐的训练数据在物理世界上根本不存在</strong>——你不可能请 19 世纪的莫奈穿越到今天，站在你拍下的塞纳河照片同一机位画一幅逐像素对齐的油画，也不可能命令一匹奔跑的棕马保持四蹄姿势分毫不差地瞬间变成斑马！手头往往只有两堆<strong>毫无一一对应关系的独立图集</strong>：一堆任意拍的马照片集合 $X$，和另一堆任意拍的斑马照片集合 $Y$。<br>
  如果此时只训练单个生成器 $G: X \to Y$ 去欺骗斑马判别器 $D_Y$，会发生什么灾难？由于没有任何成对像素约束，<strong>$G$ 完全可以无视输入棕马的朝向与背景，把所有输入的棕马照片统统映射成训练集里最逼真的同一张静态斑马图</strong>——$D_Y$ 觉得每张输出都是真斑马，但输入图像的主体几何构图已经荡然无存！</li>
</ul>
<p data-block-id="b-ch14-3-cycle-principle">为了在<strong>完全没有成对数据</strong>的前提下锁住输入图像的空间内容构图，Zhu 等人提出了优雅的 <strong>CycleGAN</strong>（本章首图 b）：借用自然语言翻译里“把一句中文译成英文、再把这句英文译回中文，应当还原出原意”的直觉，<strong>同时训练正向翻译器 $G: X \to Y$（马 $\to$ 斑马）与反向翻译器 $F: Y \to X$（斑马 $\to$ 马）</strong>，除各自目标域的对抗判别损失 $\mathcal{L}_{\mathrm{GAN}}(G, D_Y, X, Y)$ 与 $\mathcal{L}_{\mathrm{GAN}}(F, D_X, Y, X)$ 外，额外施加双向<strong>循环一致性损失（Cycle-Consistency Loss）</strong>：</p>
${formula('b-ch14-3-cycle-eq',H`\mathcal{L}_{\mathrm{cyc}}(G, F) \;=\; \mathbb{E}_{x\sim p_{\mathrm{data}}(x)}\Bigl[\bigl\|F\bigl(G(x)\bigr) - x\bigr\|_1\Bigr] \;+\; \mathbb{E}_{y\sim p_{\mathrm{data}}(y)}\Bigl[\bigl\|G\bigl(F(y)\bigr) - y\bigr\|_1\Bigr]`)}
<p data-block-id="b-ch14-3-cycle-total">总训练目标为 $\mathcal{L}(G,F,D_X,D_Y) = \mathcal{L}_{\mathrm{GAN}}(G,D_Y,X,Y) + \mathcal{L}_{\mathrm{GAN}}(F,D_X,Y,X) + \lambda\,\mathcal{L}_{\mathrm{cyc}}(G,F)$。这一闭环约束瞬间堵死了生成器“张冠李戴”的退路：假如 $G(x)$ 敢丢掉原图棕马奔跑的姿态或背景草地，反向网络 $F$ 就绝无可能仅凭 $G(x)$ 把最初那张独一无二的 $x$ 还原出来！在对抗损失（迫使外观纹理变成斑马条纹或莫奈笔触）与循环一致性损失（迫使几何结构与空间布局可逆守恒）的共同夹击下，CycleGAN 无需任何成对标注便实现了栩栩如生的跨域视觉转换。</p>

${reviewHeading('b-ch14-3-review')}
${quiz('cyclegan-loss-quiz',H`在缺乏逐像素对齐成对训练样本的跨域图像转换任务（例如将普通风景照片集合 X 转换为梵高油画风格集合 Y）中，CycleGAN 引入双向映射 $G: X\to Y$、$F: Y\to X$ 及循环一致性损失 $\|F(G(x)) - x\|_1 + \|G(F(y)) - y\|_1$ 的核心作用是什么？`,['完全取代判别器 D_X 与 D_Y，使整个网络无需任何对抗损失即可仅靠 L₁ 损失学会梵高油画笔触','约束单步前向翻译 G(x) 在改变目标域色彩与笔触风格的同时必须保留输入图像 x 的主体几何结构与空间构图信息，防止无配对对抗训练将不同输入图像坍缩映射为少数与原图内容无关的目标域样本','强制要求正向生成器 G 与反向生成器 F 共享完全相同的卷积核权重矩阵（即令 F = G）'],1,H`CycleGAN 仍需目标域判别器 $D_Y, D_X$ 提供对抗损失以驱动输出分布匹配梵高笔触风格；但由于缺乏成对 $(x_i, y_i)$ 监督，单靠对抗损失无法保证输出油画画的还是输入照片里的那座山与那棵树（易发生模式坍缩或内容丢失）。<strong>循环一致性损失</strong>要求 $G(x)$ 必须完整编码原图 $x$ 的空间构图信息以便反向翻译器 $F$ 能够准确重构回 $x$，从而实现了“外观风格迁移、几何内容守恒”。`)}
`));

cp('14','4','diffusion-models-generation','去噪扩散模型与可控图像生成：从 DDPM 到潜空间扩散 *','从一步对抗博弈到渐进可逆去噪 · DDPM 前向闭式加噪与反向噪声预测 · 潜空间扩散（Stable Diffusion）与交叉注意力 · ControlNet 零卷积空间控制',reading(H`
<p data-block-id="b-ch14-4d-hook">上一节的 GAN 虽然渲染速度极快，但它试图强迫生成器<strong>一步跨越鸿沟</strong>——把一串毫无空间结构的纯随机白噪声直接变成一张千万细节俱全的高清照片；就像逼一位雕塑新手蒙着眼一锤子把方石块砸成栩栩如生的人像，两个网络对抗博弈稍有失衡就会发生震荡甚至<strong>模式崩溃</strong>（来回只画同几张脸）。自 2020 年起彻底重塑视觉生成版图的<strong>去噪扩散模型（Denoising Diffusion Models）</strong>换了一条截然不同、受非平衡热力学启发的平缓路线：<strong>既然“无中生有”太难，不如先把一张清晰好图一丁点、一丁点地撒进高斯雪花噪点直至完全淹没（就像一滴浓墨在清水里慢慢散开），然后训练一个神经网络像“倒放录像带”一样，每次只负责把最表层的一薄层噪点剥掉！</strong></p>

<h2 data-block-id="b-ch14-4d-ddpm-h2">1. DDPM 核心机理：固定前向渐进加噪与极简反向噪声预测</h2>
<p data-block-id="b-ch14-4d-ddpm-lead">Ho 等人（NeurIPS 2020）提出的奠基之作 <strong>DDPM（去噪扩散概率模型）</strong>将图像生成拆解为两个方向相反的马尔可夫链过程（见下图 a、b）：</p>
${cf('b-ch14-4d-ddpm-fig','ch14-4-ddpm-forward-reverse','去噪扩散概率模型（DDPM）核心原理：(a) 原论文有向图模型（Ho et al., NeurIPS 2020）——虚线从右向左为固定前向逐步加噪扩散 q(x_t | x_{t-1})，实线从左向右为神经网络参数化的反向逐步去噪生成 p_θ(x_{t-1} | x_t)；(b) 左：真实图像从 t=0 到 t=T 的渐进高斯加噪退化实测（先淹没胡须细高频，再淹没五官大低频轮廓），右：单步训练只需随机抽一个步号 t 一步合成含噪图 x_t，由时间条件 U-Net 预测所混入的标准高斯噪声 ε')}
<ol data-block-id="b-ch14-4d-ddpm-steps">
  <li><strong>前向扩散过程（Forward Diffusion，零可学习参数，一步闭式直达任意步 $t$）</strong>：从真实清晰图像 $\mathbf{x}_0$（像素归一化至 $[-1, 1]$）出发，预先设定一串极小的递增噪声比例 $\beta_1 \lt \beta_2 \lt \dots \lt \beta_T$（如 $T=1000$，$\beta_t$ 从 $10^{-4}$ 缓增至 $0.02$）。每往前走一步，就把图像信号略微衰减一点并混入独立高斯白噪声。最美妙的是，由于<strong>多个独立高斯噪声累加依然是高斯噪声</strong>，在训练时根本不需要真的一步步循环加噪 $t$ 次——记信号累积保留系数为 $\bar{\alpha}_t = \prod_{s=1}^{t}(1 - \beta_s)$，任意第 $t$ 步的含噪图像 $\mathbf{x}_t$ 可以<strong>一步闭式算出</strong>：
  ${formula('b-ch14-4d-forward-eq',H`\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\,\mathbf{x}_0 + \sqrt{1 - \bar{\alpha}_t}\,\boldsymbol{\epsilon},\qquad \boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, I)`)}
  对照上图 (b) 左侧猫咪序列：当 $t$ 较小时 $\bar{\alpha}_t \approx 1$，只有胡须等高频细节被微噪掩盖；当 $t \to T$ 时 $\bar{\alpha}_T \to 0$，原图信号彻底消散，$\mathbf{x}_T$ 变成纯粹的标准正态白噪声 $\mathcal{N}(\mathbf{0}, I)$。</li>
  <li><strong>反向去噪训练（Reverse Denoising，彻底告别对抗博弈的普通均方误差）</strong>：现在我们要教神经网络学会逆转上述过程 $p_\theta(\mathbf{x}_{t-1} \mid \mathbf{x}_t)$。回想我们在 <a href="#ch5-intro">第 5 章图像复原</a>与 <a href="#supervised-sam-segmentation">10-2.6 节 U-Net</a> 里的经验：与其让网络重新把整张图从头画一遍，不如直接让一个接收<strong>当前含噪图 $\mathbf{x}_t$ 与当前步号编码 $t$</strong> 的 U-Net（或扩散 Transformer <code>DiT</code>）<strong>专门预测刚才混进去的那张噪声图 $\boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)$</strong>！Ho 等人证明，最大化生成数据对数似然变分下界可以惊人地化简为一个<strong>没有任何判别器对抗、稳如磐石的普通噪声均方误差损失</strong>：
  ${formula('b-ch14-4d-loss-eq',H`\mathcal{L}_{\mathrm{simple}}(\theta) \;=\; \mathbb{E}_{\mathbf{x}_0,\;\boldsymbol{\epsilon}\sim\mathcal{N}(\mathbf{0},I),\;t\sim\mathcal{U}\{1..T\}}\Bigl[\bigl\|\boldsymbol{\epsilon} - \boldsymbol{\epsilon}_\theta\bigl(\sqrt{\bar{\alpha}_t}\mathbf{x}_0 + \sqrt{1-\bar{\alpha}_t}\boldsymbol{\epsilon},\; t\bigr)\bigr\|_2^2\Bigr]`)}</li>
  <li><strong>从纯白噪声迭代采样生成新图像</strong>：网络训练好后，凭空生成图像只需从标准高斯分布随机抽一张纯雪花噪点图 $\mathbf{x}_T \sim \mathcal{N}(\mathbf{0}, I)$，令步号 $t = T, T-1, \dots, 1$ 倒着循环：每一步把 $\mathbf{x}_t$ 喂给 $\boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)$ 估出噪声并剥掉一小部分，在大时间步先渐渐浮现出构图大轮廓（低频），到小时间步再精细雕琢出毛发与光影（高频），最终水落石出得到崭新的高清图像 $\mathbf{x}_0$！</li>
</ol>
<p data-block-id="b-ch14-4d-why-mse-ok"><strong>初学者最爱追问的直觉之谜：为什么 14.2 节超分辨率直接用 MSE 会糊成一片，这里 DDPM 同样用 MSE 训练却能画出根根分明的毛发？</strong>答案就在于<strong>“一步猜全貌”与“千步微剥离”的本质区别</strong>！在单步回归中，网络被迫一次性在差别巨大的成百上千种宏观构图/相位之间取全局平均，自然糊成一团；而在扩散模型中，反向每一步只退回极微小的时间间隔 $t \to t-1$——给定已经初具雏形的 $\mathbf{x}_t$，上一步 $\mathbf{x}_{t-1}$ 的局部条件分布本身就近似一个极窄的单峰高斯，分步采样在早期随机落入某个具体构图分支后便一路顺着该分支精细收敛，永远不会把两张不同的脸平均叠在一起！</p>
${disclosure('扩展阅读：一步加噪公式的高斯可加性推导、反向采样步公式与 DDIM 20 步跳步加速',H`
<ul data-block-id="b-ch14-4d-math-ext">
  <li><strong>前向重参数化递推</strong>：单步加噪定义为 $\mathbf{x}_t = \sqrt{\alpha_t}\mathbf{x}_{t-1} + \sqrt{1-\alpha_t}\boldsymbol{\epsilon}_t$（其中 $\alpha_t = 1 - \beta_t$）。将 $\mathbf{x}_{t-1}$ 代入得 $\mathbf{x}_t = \sqrt{\alpha_t\alpha_{t-1}}\mathbf{x}_{t-2} + \sqrt{\alpha_t(1-\alpha_{t-1})}\boldsymbol{\epsilon}_{t-1} + \sqrt{1-\alpha_t}\boldsymbol{\epsilon}_t$。利用独立零均值高斯随机变量之和的方差可加律 $\mathcal{N}(0, \sigma_1^2 I) + \mathcal{N}(0, \sigma_2^2 I) = \mathcal{N}(0, (\sigma_1^2 + \sigma_2^2)I)$，后两项噪声方差相加恰为 $\alpha_t - \alpha_t\alpha_{t-1} + 1 - \alpha_t = 1 - \alpha_t\alpha_{t-1}$，归纳至 $t=0$ 即严格导出 $\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\mathbf{x}_0 + \sqrt{1-\bar{\alpha}_t}\boldsymbol{\epsilon}$。</li>
  <li><strong>DDPM 反向单步更新与 DDIM 确定性加速</strong>：训练好噪声预测器 $\boldsymbol{\epsilon}_\theta$ 后，DDPM 的单步反向采样公式为 $\mathbf{x}_{t-1} = \frac{1}{\sqrt{\alpha_t}}\bigl(\mathbf{x}_t - \frac{1-\alpha_t}{\sqrt{1-\bar{\alpha}_t}}\boldsymbol{\epsilon}_\theta(\mathbf{x}_t,t)\bigr) + \sigma_t\mathbf{z}$（$\mathbf{z}\sim\mathcal{N}(\mathbf{0},I)$）。原始 DDPM 必须老老实实走完 $T=1000$ 步网络推理，画一张图耗时十余秒；Song 等人（ICLR 2021）提出的 <strong>DDIM（去噪扩散隐式模型）</strong>揭示同一训练好的 $\boldsymbol{\epsilon}_\theta$ 完全对应一条<strong>非马尔可夫确定性常微分方程（概率流 ODE）轨迹</strong>，无需重新训练任何权重，即可在采样时直接按子序列（如每隔 $50$ 步跳一次，仅需 $20$ 步；后续高阶 ODE 求解器 DPM-Solver 甚至仅需 $10\sim 15$ 步）生成同等画质的清晰图像！</li>
</ul>`)}

<h2 data-block-id="b-ch14-4d-ldm-h2">2. 潜空间扩散（Stable Diffusion）与像素级空间几何控制（ControlNet）</h2>
<p data-block-id="b-ch14-4d-ldm-lead">尽管 DDPM 与 DDIM 解决了生成稳定性与步数问题，但如果直接在 $1024\times 1024\times 3$ 的高分辨率 RGB 像素空间里反复运行庞大的带注意力 U-Net，显存与算力开销依然惊人，而且网络把大量容量白白浪费在了人眼根本察觉不到的高频底噪比特上（回扣 <a href="#compression-fundamentals">第 8.1 节</a>的心理视觉冗余！）。Rombach 等人（CVPR 2022）提出的<strong>潜空间扩散模型（Latent Diffusion Models, LDM，即开源文生图基座 Stable Diffusion 的核心架构，见下图 a）</strong>与 Zhang 等人（ICCV 2023）提出的 <strong>ControlNet（下图 b）</strong>共同完成了现代可控图像生成的最后两块拼图：</p>
${cf('b-ch14-4d-ldm-fig','ch14-4-latent-diffusion-arch','现代高分辨率可控文生图基座的核心架构：(a) 潜空间扩散模型 LDM / Stable Diffusion 原论文框图（Rombach et al., CVPR 2022）——先用预训练编码器 E 将高维像素图 x 感知压缩至紧凑潜变量 z，在低维潜空间内执行扩散去噪并通过交叉注意力（Q, K, V）注入文本或语义条件 τ_θ，最后经解码器 D 一步还原高清图像；(b) ControlNet 空间结构精准控制机制（Zhang et al., ICCV 2023）——冻结预训练扩散主干，用可训练编码副本提取 Canny 边缘/深度图约束并经零初始化 1×1 卷积无损注入解码器')}
<ul data-block-id="b-ch14-4d-ldm-points">
  <li><strong>两阶段解耦：感知压缩潜空间（VAE）+ 潜空间扩散去噪</strong>：如上图 (a) 左侧粉框与中间绿框所示，LDM 先用结合感知损失与 PatchGAN 训练的变分自编码器编码器 $\mathcal{E}$ 将 $512\times 512\times 3$ 原图在空间长宽上各压缩 $8$ 倍，变成 $64\times 64\times 4$ 的紧凑潜张量 $\mathbf{z} = \mathcal{E}(\mathbf{x})$（<strong>空间网格面积骤减 $64$ 倍</strong>，滤除无意义高频冗余、完整保留全部语义与纹理骨架）；随后的前向加噪与反向 U-Net / DiT 去噪<strong>全程在轻量潜空间 $\mathbf{z}_t$ 中高速完成</strong>，采样结束后仅需调用一次解码器 $\tilde{\mathbf{x}} = \mathcal{D}(\mathbf{z}_0)$ 即可还原高清大图！</li>
  <li><strong>文本怎么指挥画画？交叉注意力（Cross-Attention）与无分类器引导（CFG）</strong>：当用户输入提示词“宇航员在火星骑马”时，预训练语言编码器 $\tau_\theta$（如 CLIP / T5）先将文本编码为词向量序列，随后在去噪 U-Net 的每一层通过<strong>交叉注意力机制</strong>（上图 a 黄框：图像潜特征充当查询 $Q$，文本特征充当键 $K$ 与值 $V$，计算 $\operatorname{ softmax }(QK^T/\sqrt{d})V$）让画面每个空间区块动态吸收对应词汇的语义指导；推理时再配合<strong>无分类器引导（Classifier-Free Guidance）</strong>将有文本预测噪声与空文本无条件预测噪声做外推放大 $\tilde{\boldsymbol{\epsilon}} = \boldsymbol{\epsilon}_\theta(\mathbf{z}_t,\varnothing) + w\bigl[\boldsymbol{\epsilon}_\theta(\mathbf{z}_t,\mathbf{c}) - \boldsymbol{\epsilon}_\theta(\mathbf{z}_t,\varnothing)\bigr]$（引导强度 $w \approx 5\sim 8$），显著提升画面对复杂文字描述的遵从度。</li>
  <li><strong>传统图像处理在 AIGC 时代的华丽返场（ControlNet 零卷积空间控制）</strong>：纯靠文字很难精确规定“人物左手抬高 $35^\circ$、走廊透视灭点落在画面右三分之一处”。如上图 (b) 所示，<strong>ControlNet</strong> 锁死预训练大模型原有的编码与解码权重（防止小样本微调毁掉十亿张图学来的生成能力），单独克隆一份可训练编码副本专门读取我们在前面章节亲手算出的<strong>结构条件图</strong>——第 10-1 章的 <strong>Canny 边缘图 / 霍夫直线图</strong>、第 10-2 章的<strong>语义分割色块图</strong>或第 12.6 章的<strong>单目深度图 / 表面法线图</strong>，再通过权重与偏置全部初始化为 $0$ 的 <strong>$1\times 1$ 零卷积（Zero Convolution）</strong>相加汇入主干解码器（使训练第 $0$ 步输出与原模型分毫不差，随后平滑长出空间几何约束），实现了像素级构图与照片级生成质感的完美合流！</li>
</ul>

${codeExample('b-ch14-4d-diff-code', {
  title: '去噪扩散模型（DDPM）一步闭式前向加噪与基于时间条件 MLP 的反向去噪采样完整复现',
  matlab: {
    filename: 'ddpm_2d_spiral_demo.m',
    env: '纯基础 MATLAB 即可运行（直观演示从二维瑞士卷结构分布前向扩散至高斯白噪、再由反向噪声预测器逐步去噪还原结构）。',
    key: H`% 1. 前向一步闭式加噪：x_t = sqrt(alpha_bar(t)) * x0 + sqrt(1 - alpha_bar(t)) * eps
xt = sqrt(a_bar(t)) .* x0 + sqrt(1 - a_bar(t)) .* eps_noise;
% 2. 反向从白噪声 x_T ~ N(0,I) 逐步剥离预测噪声 eps_pred 还原清晰分布 x_0
x = (1 / sqrt(alpha(t))) * (x - ((1 - alpha(t)) / sqrt(1 - a_bar(t))) * eps_pred) + sigma_t * z;`,
    full: H`clear; clc; close all;
rng(42);
% 1. 构造线性噪声调度表 beta_1..beta_T 及累积保留系数 alpha_bar
T = 40;
beta = linspace(1e-3, 0.08, T)';
alpha = 1 - beta;
a_bar = cumprod(alpha);

% 2. 对 cameraman 图像演示 t = 0, 10, 25, 40 一步闭式前向扩散加噪
x0 = im2double(imread('cameraman.tif')) * 2 - 1;       % 归一化至 [-1, 1]
eps_fixed = randn(size(x0));
t_list = [1, 10, 25, 40];
figure('Color', 'w');
for k = 1:4
    tk = t_list(k);
    if k == 1, xt = x0; else, xt = sqrt(a_bar(tk))*x0 + sqrt(1 - a_bar(tk))*eps_fixed; end
    subplot(1, 4, k); imshow((xt + 1)/2);
    title(sprintf('t = %d (\\alpha_{bar}=%.2f)', tk*(k>1), a_bar(tk)^(k>1)));
end`
  },
  python: {
    filename: 'ddpm_denoise_toy.py',
    env: '依赖 numpy, torch（或仅用 numpy 观察闭式加噪与解析分数函数反向去噪采样）, matplotlib：pip install numpy matplotlib',
    key: H`# 1. 前向一步闭式采样任意时刻 t 的含噪样本 (免循环!)
x_t = np.sqrt(alpha_bar[t]) * x_0 + np.sqrt(1.0 - alpha_bar[t]) * eps
# 2. 反向采样循环 (t = T-1 ... 0)：调用噪声预测器 eps_theta(x_t, t) 逐层剥离高斯噪声
for t in reversed(range(T)):
    z = rng.normal(size=x.shape) if t > 0 else 0.0
    x = (x - ((1 - alpha[t]) / np.sqrt(1 - alpha_bar[t])) * eps_theta(x, t)) / np.sqrt(alpha[t]) + np.sqrt(beta[t]) * z`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

rng = np.random.default_rng(42)
# 构造二维环形多模态真实数据分布 p_data (模拟自然图像低维流形)
N, T = 600, 50
angles = rng.uniform(0, 2 * np.pi, N)
centers = np.column_stack([2.0 * np.cos(angles), 2.0 * np.sin(angles)])
x0 = centers + rng.normal(0, 0.08, (N, 2))

beta = np.linspace(1e-3, 0.06, T)
alpha = 1.0 - beta
alpha_bar = np.cumprod(alpha)

# 利用经验高斯混合核精确计算任意步理想最优噪声预测器 E[eps | x_t] (模拟训练收敛后的 U-Net)
def ideal_eps_predictor(xt, t):
    ab = alpha_bar[t]
    # p(x_t | x0_i) = N(sqrt(ab)*x0_i, (1-ab)I) -> 后验加权期望 E[x0 | x_t]
    diff = xt[:, None, :] - np.sqrt(ab) * centers[None, :, :]     # (M, N, 2)
    log_w = -0.5 * np.sum(diff ** 2, axis=-1) / (1.0 - ab + 1e-6)
    log_w -= log_w.max(axis=1, keepdims=True)
    w = np.exp(log_w); w /= w.sum(axis=1, keepdims=True)
    x0_hat = w @ centers
    return (xt - np.sqrt(ab) * x0_hat) / np.sqrt(1.0 - ab)

# 从纯随机高斯白噪声 x_T ~ N(0, I) 出发，执行 50 步 DDPM 反向去噪生成!
x = rng.normal(0, 1.0, (400, 2))
snapshots = {49: x.copy()}
for t in reversed(range(T)):
    eps_hat = ideal_eps_predictor(x, t)
    z = rng.normal(0, 1.0, x.shape) if t > 0 else 0.0
    x = (x - ((1 - alpha[t]) / np.sqrt(1 - alpha_bar[t])) * eps_hat) / np.sqrt(alpha[t]) + np.sqrt(beta[t]) * z
    if t in (30, 12, 0):
        snapshots[t] = x.copy()

fig, axes = plt.subplots(1, 4, figsize=(11.2, 2.9))
for ax, (tk, pts), ttl in zip(axes,
    [(49, snapshots[49]), (30, snapshots[30]), (12, snapshots[12]), (0, snapshots[0])],
    ['t=50 纯高斯白噪声起点', 't=30 反向去噪初现轮廓', 't=12 流形结构迅速收拢', 't=0 生成清晰圆环流形样本']):
    ax.scatter(pts[:, 0], pts[:, 1], s=10, c='#176d67', alpha=0.75)
    ax.set_xlim(-3.2, 3.2); ax.set_ylim(-3.2, 3.2); ax.set_aspect('equal'); ax.grid(True, alpha=0.25)
    ax.set_title(ttl, fontsize=9.5)
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch14-4d-review')}
${quiz('diffusion-ldm-principle-quiz',H`关于去噪扩散概率模型（DDPM）、潜空间扩散模型（LDM / Stable Diffusion）以及 ControlNet 空间控制机制，下列叙述<strong>正确</strong>的是：`,['在 DDPM 训练阶段，为了获得第 t=800 步的含噪图像 x₈₀₀，必须从清晰原图 x₀ 出发串行执行 800 次神经网络前向传播，且必须同时训练一个对抗判别器 D 才能收敛','DDPM 利用高斯噪声可加性一步闭式合成任意时刻含噪图 x_t = √(ᾱ_t)x₀ + √(1−ᾱ_t)ε，并用时间条件去噪网络以稳定均方误差预测噪声 ε；LDM 先将图像压缩至低维潜空间执行去噪并经交叉注意力注入文本语义，ControlNet 则通过可训练副本与零初始化卷积引入边缘/深度等像素级空间约束','Latent Diffusion（Stable Diffusion）彻底取消了自编码器，直接在原始 1024×1024×3 像素网格上每一步运行全连接多层感知机逐像素采样'],1,H`DDPM 前向过程无任何可学习参数，凭借高斯分布叠加性质可一步闭式算出任意第 $t$ 步的含噪图 $\mathbf{x}_t$，训练目标简化为预测所混入噪声 $\boldsymbol{\epsilon}$ 的普通均方误差（无需对抗判别器）；<strong>LDM（Stable Diffusion）</strong>高效率的关键正在于先经感知自编码器将高维像素图像压缩至低维潜空间再做扩散去噪并通过交叉注意力融合文本；<strong>ControlNet</strong> 则依靠冻结主干、可训练编码副本与零初始化 $1\times 1$ 卷积无损注入 Canny 边缘或深度图等空间几何控制。`)}
`));

cp('14','5','gaussian-splatting-3d','三维场景表征与新视角合成：从 NeRF 到 3D 高斯泼溅 *','三维表征三代演进路线 · 隐式神经辐射场（NeRF）射线体渲染 · 显式各向异性三维高斯椭球泼溅与自适应生长',reading(H`
<p data-block-id="b-ch14-4-hook">站在全书收官之处，让我们将 <a href="#sfm-deep-3d">第 12.5 节</a>的多视角运动恢复结构（SfM）、<a href="#traditional-blending-rendering">第 14.1 节</a>的正向光栅化渲染与现代梯度下降图像生成汇聚到同一个终极三维视觉问题上：<strong>用手机围绕一座花园、一辆自行车或一间实验室拍下几十张照片后，计算机能否建立该真实场景的数字孪生，让我们在虚拟相机移到从未拍摄过的任意新机位时，实时渲染出连车轮辐条、玻璃反光与草叶虚化都分毫不差的照片级画面？</strong>这项技术称为<strong>新视角合成（Novel View Synthesis, NVS）</strong>。围绕“如何同时兼顾复杂半透明细节的可微逆向重建与每秒上百帧的实时正向渲染”，三维场景表征经历了三代里程碑演进：</p>

<figure data-block-id="b-ch14-5-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 138" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="三维场景表征与新视角合成从三角网格到NeRF再到3D高斯泼溅的三代演进路线图">
  <defs>
    <marker id="gs-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="14" y="14" width="222" height="110" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.5"/>
    <text x="125" y="36" font-size="11.4" font-weight="700" fill="#176d67">① 显式三角网格 + 纹理贴图</text>
    <text x="125" y="56" font-size="9.8" fill="#223e37">GPU 硬件光栅化极快（数百 fps）</text>
    <text x="125" y="75" font-size="9.6" fill="#9c4c27">痛点：离散面片拓扑难全程平滑求导，</text>
    <text x="125" y="93" font-size="9.6" fill="#9c4c27">逆向拟合毛发、薄雾与流动高光易破洞</text>
    <text x="125" y="112" font-size="9.3" font-weight="700" fill="#176d67">14.1 节传统图形学基石</text>

    <path d="M236,69 L262,69" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#gs-arr)"/>

    <rect x="264" y="14" width="222" height="110" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.5"/>
    <text x="375" y="36" font-size="11.4" font-weight="700" fill="#9c4c27">② 隐式神经辐射场（NeRF）</text>
    <text x="375" y="56" font-size="9.8" fill="#473226">连续 5D MLP 编码体密度与视角颜色</text>
    <text x="375" y="75" font-size="9.6" fill="#6f5344">体渲染全程可微，半透明与高光惊艳；</text>
    <text x="375" y="93" font-size="9.6" fill="#9c4c27">痛点：空气中亦需密集射线查网络，极慢</text>
    <text x="375" y="112" font-size="9.3" font-weight="700" fill="#9c4c27">Mildenhall et al. (ECCV 2020)</text>

    <path d="M486,69 L512,69" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#gs-arr)"/>

    <rect x="514" y="14" width="222" height="110" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.5"/>
    <text x="625" y="36" font-size="11.4" font-weight="700" fill="#27477a">③ 显式 3D 高斯泼溅（3DGS）</text>
    <text x="625" y="56" font-size="9.8" fill="#1f3456">彻底去掉 MLP，空间直接摆放数百万</text>
    <text x="625" y="75" font-size="9.6" fill="#3a5278">半透明各向异性椭球 → 分块投影混合</text>
    <text x="625" y="93" font-size="9.6" fill="#176d67">兼顾分钟级可微生长与 100+ fps 实时漫游!</text>
    <text x="625" y="112" font-size="9.3" font-weight="700" fill="#27477a">Kerbl et al. (SIGGRAPH 2023)</text>
  </g>
</svg>
<figcaption>新视角合成三代三维表征演进：吸收 NeRF“连续可微半透明体混合”的逆向优化优势与传统图形学“显式基元直接光栅化”的实时渲染速度，最终汇聚于 3D 高斯泼溅</figcaption>
</figure>

<h2 data-block-id="b-ch14-4-evol-h2">1. 为什么需要超越三角网格？隐式神经辐射场（NeRF）的突破与算力瓶颈</h2>
<p data-block-id="b-ch14-4-evol-lead">传统 14.1 节的三角形网格擅长绘制人工精心建模的硬表面物体，但当我们试图从几十张实拍照片<strong>逆向反推</strong>真实世界时，细如发丝的自行车辐条、树叶空隙、半透明薄雾以及随视角流动的玻璃金属反光，会让离散网格的顶点拓扑修补陷入泥潭。2020 年 Mildenhall 等人提出的<strong>神经辐射场（Neural Radiance Fields, NeRF）</strong>（原论文机制见下图）带来了一次思维破壁：</p>
${cf('b-ch14-5-nerf-fig','ch14-5-nerf-architecture','隐式神经辐射场 NeRF 原论文任务设定与可微体渲染架构（Mildenhall et al., ECCV 2020）：(a) 输入环绕物体拍摄的多张已知位姿二维照片，优化连续五维辐射场以渲染任意新机位画面；(b) 渲染每个像素时沿相机视线在三维空间密集采样点坐标与观察方向 (x,y,z,θ,φ)，逐点送入多层感知机 F_Θ 查询颜色与体密度 (RGB, σ)，经射线体渲染积分与真值像素计算光度误差反向传播')}
<p data-block-id="b-ch14-5-nerf-explain">看懂上图 (b) 的四步流水线，就能同时看清 NeRF 的<strong>惊艳之处与致命软肋</strong>：</p>
<ul data-block-id="b-ch14-4-evol-list">
  <li><strong>全程可微的五维连续隐式场</strong>：NeRF 不存一个顶点、也不存一张网格，而是把整个三维世界记忆在一个多层感知机（MLP）权重 $F_\Theta(x, y, z, \theta, \phi) \to (\mathbf{c}, \sigma)$ 里——输入空间任意一点 $(x,y,z)$ 与视线方向 $(\theta,\phi)$，直接吐出该点的<strong>不透明阻挡密度 $\sigma$ 与发光颜色 $\mathbf{c}$</strong>。沿每条像素视线采样积分出的像素颜色对网络权重完全连续可导，仅靠多视角照片重投影误差就能自动“无中生有”雕刻出纤毫毕现的三维几何与镜面高光！</li>
  <li><strong>致命代价——“在空无一物的空气里跑几亿次神经网络”</strong>：正因为场景是隐式藏在 MLP 权重里的，渲染新视角画面时，计算机事先根本不知道物体表面在哪里，只能<strong>沿着屏幕两百万个像素的每一条视线，在整条射线上傻傻采样上百个点（其中九成以上都是空空气），逐点跑一遍神经网络</strong>！渲染一张 $1080\text{p}$ 图片往往需要数亿次 MLP 推理，原始 NeRF 渲染一帧耗时数十秒，极难用于实时交互漫游。</li>
</ul>

<h2 data-block-id="b-ch14-4-math-h2">2. 3D 高斯泼溅（3DGS）：半透明各向异性椭球、平面泼溅与自适应生长</h2>
<p data-block-id="b-ch14-5-3dgs-intro">既然 NeRF 的成功源于“连续可微的半透明体积混合”，而它的缓慢源于“每条射线都要去查隐式 MLP 网络”，Kerbl 等人（SIGGRAPH 2023）提出的 <strong>3D 高斯泼溅（3D Gaussian Splatting, 3DGS）</strong>给出了四两拨千斤的解法（见下图）：<strong>干脆把神经网络彻底扔掉，直接在有物体的三维空间位置上摆放几十万到几百万颗显式的“半透明彩色三维高斯椭球”</strong>——空旷的空气里一颗椭球都不放（零无效计算），渲染时像往取景玻璃窗上扔沾了颜料的半透明软雪球一样，直接把所有椭球批量投影（“泼溅”）到二维屏幕上混合成像！</p>
${cf('b-ch14-4-fig','ch14-4-3dgs-pipeline','3D 高斯泼溅（3D Gaussian Splatting）原论文核心管线与实测效果（Kerbl et al., SIGGRAPH 2023）：(a) 由 SfM 稀疏点云初始化三维高斯基元，经相机投影、可微分块光栅化渲染出图像并反向传播梯度指导参数更新与自适应密度控制；(b) 集装箱门渲染图及将各三维高斯椭球缩放 60% 后显露出的紧凑各向异性几何排列；(c) 实景自行车新视角合成对比——3DGS 在仅训练数分钟的条件下达到 135 fps 实时 1080p 照片级帧率')}
<p data-block-id="b-ch14-4-prim-lead">以 <a href="#sfm-deep-3d">第 12.5 节</a> SfM 恢复出的相机位姿与稀疏三维点云作为种子起点，3DGS 为每颗三维高斯椭球赋予四项极其直观的可学习物理属性：</p>
<ol data-block-id="b-ch14-4-prim-params">
  <li><strong>它在哪儿——三维空间中心 $\boldsymbol{\mu}_i = (X_i, Y_i, Z_i)^T$</strong>；</li>
  <li><strong>它长什么形状——各向异性三维协方差 $\Sigma_i = R_i S_i S_i^T R_i^T$</strong>：通过三维旋转矩阵 $R_i$ 与三轴独立缩放矩阵 $S_i$ 的乘积参数化（天然保证协方差矩阵在任意梯度更新下始终对称半正定），使每颗高斯基元不仅能缩成小圆珠，还能<strong>拉长成一根细丝（精准贴合自行车辐条与草茎）或压扁成一片薄圆盘（紧密铺满平整铁门，如上图 b 右侧）</strong>；</li>
  <li><strong>它有多遮光——不透明度 $\alpha_i \in (0, 1)$</strong>，以及<strong>随观察视角自然流转的球谐函数（SH）颜色系数</strong>（无需 MLP 即可表达金属与玻璃在不同视线角度下的镜面高光）。</li>
</ol>
<p data-block-id="b-ch14-4-splat-lead">有了这群三维半透明椭球，<strong>每秒超百帧的实时渲染与短短几分钟的自动生长重建</strong>是如何协同完成的？核心只有两步（对照上图 a）：</p>
<ul data-block-id="b-ch14-5-two-pillars">
  <li><strong>正向极速渲染——局部仿射平面泼溅 + $16\times 16$ 图块深度排序 $\alpha$ 混合</strong>：利用相机投影在椭球中心处的雅可比局部线性近似，一步将空间三维椭球闭式投影成屏幕上的<strong>二维半透明高斯椭圆斑印（Splat）</strong>；随后将屏幕划分为 $16\times 16$ 像素的小图块（Tiles），对落入各图块的椭球按深度由近及远排好序，像叠放多层半透明彩色胶片一样依次累加颜色（一旦前方椭球已将光线完全挡死便提前终止）。整套正向渲染完全无需运行任何神经网络，在 $1080\text{p}$ 下轻松跑出 $100\text{+}\text{ fps}$！</li>
  <li><strong>反向可微雕塑——梯度回传 + 自适应克隆、分裂与剪枝</strong>：将渲染画面与实拍照片比对误差（$L_1$ 与结构相似性 $\mathrm{D\text{-}SSIM}$ 组合）并反向求导，不仅微调每颗椭球的位置、胖瘦朝向与颜色，还会像园丁修剪枝叶一样自动调整椭球数量：在细节还没长全的高梯度欠重建区<strong>克隆（Clone）</strong>复制小椭球填补空白；在一颗大球笼统糊住精细纹理的过重建区将其<strong>分裂（Split）</strong>成两颗小椭球精细雕刻；同时定期<strong>剪枝（Prune）</strong>删掉近乎全透明的废球。</li>
</ul>
${disclosure('扩展阅读：3DGS 的三维高斯半正定分解、雅可比平面泼溅公式与球谐视角颜色细节',H`
<ul data-block-id="b-ch14-5-math-ext">
  <li><strong>三维高斯密度与四元数—缩放分解</strong>：第 $i$ 个高斯基元在空间点 $\mathbf{x}$ 处的密度权重为 $G_i(\mathbf{x}) = \exp\!\bigl(-\frac{1}{2}(\mathbf{x} - \boldsymbol{\mu}_i)^T \Sigma_i^{-1} (\mathbf{x} - \boldsymbol{\mu}_i)\bigr)$。若直接优化 $3\times 3$ 矩阵 $\Sigma_i$ 的元素，梯度步极易产生负特征值而失去椭球几何意义；存储归一化单位四元数 $\mathbf{q}_i \in \mathbb{R}^4$（解析映射为正交旋转阵 $R_i$）与三轴尺度向量 $\mathbf{s}_i \in \mathbb{R}_+^3$（构成对角阵 $S_i = \operatorname{diag}(s_x,s_y,s_z)$）并重构 $\Sigma_i = (R_i S_i)(R_i S_i)^T = R_i S_i S_i^T R_i^T$，则对任意实向量 $\mathbf{v}$ 恒有 $\mathbf{v}^T\Sigma_i\mathbf{v} = \|S_i^T R_i^T \mathbf{v}\|_2^2 \ge 0$。</li>
  <li><strong>EWA 雅可比平面泼溅与前向 $\alpha$ 混合方程</strong>：设世界到相机的视图旋转矩阵为 $W$，针孔透视映射 $\pi(X_C,Y_C,Z_C) = (f_x X_C/Z_C + c_x,\; f_y Y_C/Z_C + c_y)^T$ 在椭球中心处的 $2\times 3$ 雅可比偏导矩阵为 $J = \frac{\partial\pi}{\partial\mathbf{X}_C}$。由一阶泰勒误差传播律（Zwicker et al., EWA Splatting），投影到二维像平面上的 $2\times 2$ 椭圆协方差矩阵闭式为：
  ${formula('b-ch14-4-splat-eq',H`\Sigma'_i = J\,W\,\Sigma_i\,W^T J^T,\qquad \mathbf{C}(u,v) = \sum_{k=1}^{M} \mathbf{c}_k\,\tilde{\alpha}_k(u,v)\prod_{j=1}^{k-1}\bigl(1 - \tilde{\alpha}_j(u,v)\bigr)`)}
  其中像素 $(u,v)$ 处的二维高斯有效不透明度为 $\tilde{\alpha}_k(u,v) = \alpha_k \exp\!\bigl(-\frac{1}{2}(\mathbf{u}-\boldsymbol{\mu}'_k)^T (\Sigma'_k)^{-1}(\mathbf{u}-\boldsymbol{\mu}'_k)\bigr)$；视角相关辐射色则由球面正交谐波基函数展开 $\mathbf{c}_k(\mathbf{d}) = \sum_{\ell=0}^{3}\sum_{m=-\ell}^{\ell}\mathbf{k}_{\ell m}Y_\ell^m(\mathbf{d})$（3 阶共 $(3+1)^2=16$ 组 RGB 系数，其中 $\ell=0$ 常数项对应视角无关漫反射底色，$\ell\ge 1$ 高阶项刻画镜面高光变化）。</li>
</ul>`)}

${table('b-ch14-4-3d-compare-tbl', ['对比维度', '传统显式三角网格（Triangle Mesh）', '隐式神经辐射场（NeRF）', '3D 高斯泼溅（3D Gaussian Splatting）'], [
  ['<strong>场景几何与外观表征</strong>', '离散三维顶点、三角形面片连接与二维 UV 纹理贴图', '连续隐式多层感知机 $F_\\Theta(x,y,z,\\theta,\\phi) \\to (\\mathbf{c}, \\sigma)$', '数百万个显式三维各向异性高斯椭球（$\\boldsymbol{\\mu}, \\Sigma=RSS^TR^T, \\alpha, \\text{SH}$）'],
  ['<strong>正向渲染成像方式</strong>', '透视投影 + 重心插值 + Z-Buffer 硬表面光栅化', '沿每像素视线发射射线密集采样三维点查询 MLP 体渲染积分', '雅可比局部仿射投影至二维椭圆 + $16\\times 16$ 图块深度排序 $\\alpha$ 混合'],
  ['<strong>多视角照片逆向重建</strong>', '拓扑连接离散，难直接拟合毛发、薄雾与复杂视角高光', '全程连续可微，高光与半透明细节优异，但空域无效采样多、训练慢', '全程显式可微 + 自适应克隆/分裂/剪枝，训练快（数分钟级）且细节锐利'],
  ['<strong>实时新视角渲染帧率</strong>', '<strong>极高（数百 fps）</strong>，与现有游戏/CAD 管线完全兼容', '较慢（原始 NeRF 约 $0.05\\text{ fps}$，加速变体约 $10\\text{ fps}$）', '<strong>高（$1080\\text{p}$ 下常达 $100\\text{+} \\text{ fps}$）</strong>，显存占用高于隐式 MLP']
])}

${reviewHeading('b-ch14-4-review')}
${quiz('nerf-3dgs-compare-quiz',H`对比隐式神经辐射场（NeRF）与显式 3D 高斯泼溅（3D Gaussian Splatting, 3DGS）在新视角合成中的核心机制，下列叙述<strong>正确</strong>的是：`,['3DGS 在渲染每一帧新视角画面时，仍然需要沿着每个像素的视线采样上百个空间点并逐点输入多层感知机（MLP）查询体密度','为了保证优化过程中每个三维高斯椭球的 3×3 协方差矩阵 Σ 始终合法（对称半正定），3DGS 将其参数化分解为旋转矩阵 R 与缩放对角矩阵 S 的乘积 Σ = R S Sᵀ Rᵀ，并通过雅可比局部仿射投影直接泼溅至二维屏幕分块排序 α 混合，从而无需神经网络推理即可实现超百帧实时渲染','3DGS 中所有的三维高斯基元从 SfM 初始化后个数与半径永远固定不变，且只能表达各向同性的正球体'],1,H`3DGS 实现实时高帧率的关键正是<strong>彻底省去了渲染时的射线采样与 MLP 神经网络推理</strong>，改用显式各向异性三维高斯椭球经局部仿射投影直接进行分块深度排序与 $\alpha$ 光栅化混合；通过四元数旋转 $R$ 与三轴缩放 $S$ 分解 $\Sigma = R S S^T R^T$ 严格保障了梯度更新下协方差矩阵的对称半正定性；同时训练中还会通过自适应密度控制动态克隆、分裂与剪枝椭球。`)}
`));
