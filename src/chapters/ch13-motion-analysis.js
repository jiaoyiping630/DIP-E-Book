/* 第 13 章：视频与运动分析 */
'use strict';

cp('13','0','ch13-intro','视频与运动分析导读','帧差、累积差分 ADI 与背景建模 · 稀疏 L-K 与稠密光流* · MeanShift / CamShift 与卡尔曼-粒子滤波跟踪*',reading(H`
<p data-block-id="b-ch13-intro-lead">第 1 章到第 11 章关注单幅二维静态图像，第 12 章将视野推向了三维几何空间 $(X, Y, Z)$；本章我们迈入视觉感知的另一个基本维度——<strong>时间 $t$</strong>。一段视频本质上是按固定帧率连续采样的三维时空函数 $I(x, y, t)$。面对动态变化的画面，工程上的视觉诉求由浅入深天然分为<strong>三个递进层次</strong>：第一，固定监控画面里<strong>“哪里动了”</strong>（前景运动检测）；第二，相机或场景任意运动时<strong>“每个像素往哪个方向移了多少”</strong>（光流运动场估计）；第三，跨越数百帧<strong>“某个特定目标去哪了”</strong>（连续目标跟踪）。</p>

<figure data-block-id="b-ch13-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 206" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第13章视频与运动分析三级递进体系图">
  <defs>
    <marker id="ch13-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Level 1 -->
    <rect x="14" y="18" width="222" height="170" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="125" y="42" font-size="12.4" font-weight="700" fill="#176d67">第一级：哪里动了？</text>
    <text x="125" y="61" font-size="10.6" font-weight="700" fill="#223e37">13.1 帧差、ADI 与背景建模</text>
    <line x1="28" y1="73" x2="222" y2="73" stroke="#cde0d9"/>
    <text x="125" y="96" font-size="10.3" fill="#2b4a43">两帧差分（极快但内部易空心）</text>
    <text x="125" y="118" font-size="10.3" fill="#2b4a43">累积差分 ADI（锁初位 + 留尾迹）</text>
    <text x="125" y="140" font-size="10.3" fill="#2b4a43">混合高斯 GMM 动态背景减除</text>
    <text x="125" y="168" font-size="9.8" fill="#52756c">适用：固定机位安防与交通监控</text>

    <path d="M236,103 L262,103" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch13-arr)"/>

    <!-- Level 2 -->
    <rect x="264" y="18" width="222" height="170" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="375" y="42" font-size="12.4" font-weight="700" fill="#9c4c27">第二级：像素怎么动？</text>
    <text x="375" y="61" font-size="10.6" font-weight="700" fill="#473226">13.2 稀疏 L-K  ·  13.3 稠密光流*</text>
    <line x1="278" y1="73" x2="472" y2="73" stroke="#e6d5c8"/>
    <text x="375" y="96" font-size="10.3" fill="#5e4537">光流方程 Iₓu + Iᵧv + Iₜ = 0 与孔径问题</text>
    <text x="375" y="118" font-size="10.3" fill="#5e4537">L-K 局部窗口 + 金字塔分层大位移</text>
    <text x="375" y="140" font-size="10.3" fill="#5e4537">H-S 全局扩散 / TV-L₁ / Farnebäck</text>
    <text x="375" y="168" font-size="9.8" fill="#7a5b4a">FlowNet → PWC-Net → RAFT 深度光流</text>

    <path d="M486,103 L512,103" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch13-arr)"/>

    <!-- Level 3 -->
    <rect x="514" y="18" width="222" height="170" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="625" y="42" font-size="12.4" font-weight="700" fill="#27477a">第三级：目标去哪了？</text>
    <text x="625" y="61" font-size="10.6" font-weight="700" fill="#1f3456">13.4 MeanShift  ·  13.5 状态滤波*</text>
    <line x1="528" y1="73" x2="722" y2="73" stroke="#ced9ec"/>
    <text x="625" y="96" font-size="10.3" fill="#28426b">直方图反向投影 + MeanShift 爬山</text>
    <text x="625" y="118" font-size="10.3" fill="#28426b">二阶矩自适应尺度倾角 CamShift</text>
    <text x="625" y="140" font-size="10.3" fill="#28426b">卡尔曼预测更新 + DeepSORT 闭环</text>
    <text x="625" y="168" font-size="9.8" fill="#46628f">非线性多峰蒙特卡洛粒子滤波</text>
  </g>
</svg>
<figcaption>第 13 章视频与运动分析脉络：从前景变化掩膜提取，到像素级速度矢量场（光流）求解，再到对象级跨帧连续跟踪</figcaption>
</figure>

<h2 data-block-id="b-ch13-intro-story">全章五节的逻辑衔接</h2>
<p data-block-id="b-ch13-intro-p1"><a href="#motion-detection-background">13.1 节（帧间差分、累积差分 ADI 与背景建模）</a>从最朴素的加减法起步：当摄像头架设在固定机位时，相邻帧相减能瞬间抓出运动边缘，课本经典的<strong>累积差分图像（正/负/绝对 ADI）</strong>能同时锁定目标初始尺寸与运动轨迹，而为每个像素维护多高斯分布的 <strong>GMM 背景减除法</strong>则能滤除树叶摇晃等动态背景干扰。当相机自身也在移动，或者我们需要知道每个像素具体的二维速度矢量 $(u,v)$ 时，<a href="#lucas-kanade-optical-flow">13.2 节（光流基本方程、孔径问题与 Lucas–Kanade 稀疏光流）</a>利用亮度恒定与小运动泰勒展开建立光流约束方程，揭示局部观察窗下的<strong>孔径问题</strong>，并推导出与 Harris 角点结构张量同根同源的 <strong>L-K 局部光流及金字塔由粗到细大位移算法</strong>；<a href="#dense-deep-optical-flow">13.3 节（稠密光流与深度学习光流估计 *）</a>进一步覆盖全图逐像素速度场：从依靠邻域平均向平坦内部扩散的 <strong>Horn–Schunck 全局变分光流</strong>、保边 <strong>TV-$L_1$</strong> 与 <strong>Farnebäck 多项式光流</strong>，一直延伸到将金字塔与相关性代价体融入深度网络的 <strong>FlowNet、PWC-Net 与 RAFT</strong>。</p>
<p data-block-id="b-ch13-intro-p2">最后两节上升到长时对象级追踪：<a href="#meanshift-tracking">13.4 节（外观驱动的视频目标跟踪：MeanShift 与 CamShift）</a>利用目标框颜色直方图反向投影生成似然地形图，免除全图滑窗直接沿加权质心迭代爬山，并结合区域二阶矩自动适应目标远近缩放与旋转；<a href="#motion-filtering-tracking">13.5 节（运动状态滤波与多目标跟踪：卡尔曼滤波、DeepSORT 与粒子滤波 *）</a>将物理运动惯性预测与带噪视觉观测融合，即使目标短暂钻入障碍物背后完全失去观测也能平稳滑行重捕，并与 <a href="#bipartite-matching">11-4.2 节</a>的匈牙利二分图指派合龙构成现代多目标跟踪（MOT）完整闭环。</p>

<h2 data-block-id="b-ch13-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch13-goal-1">理解两帧差分的空洞成因，掌握课本绝对、正、负累积差分图像（ADI）的定义与几何性质（正 ADI 锁定参考帧目标位置与面积、负 ADI 延伸尾迹指示方向），理解混合高斯（GMM）动态背景建模原理。</li>
  <li data-block-id="b-ch13-goal-2">掌握光流的三大基本假设（亮度恒定、小运动、空间一致性）与光流基本方程 $I_x u + I_y v + I_t = 0$，能解释孔径问题的成因、为什么 L-K 光流系数矩阵 $A^TA$ 在角点处才可逆，以及图像金字塔如何解决大尺度位移问题。</li>
  <li data-block-id="b-ch13-goal-3">了解 Horn–Schunck 稠密光流向无纹理区扩散的机理及 HSV 光流色盘判读规则；掌握直方图反向投影 MeanShift/CamShift 追踪流程，理解卡尔曼滤波与粒子滤波的核心差异及 DeepSORT 跟踪闭环。</li>
</ul>

<h2 data-block-id="b-ch13-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch13-qp-list">
  <li><strong>累积差分图像（ADI）与 GMM 背景减除</strong>：对暗背景上的亮运动目标，<strong>正 ADI</strong> 的非零面积恒等于目标大小且停留在首帧初始位置（完全移出后停止增长，可用于恢复被遮静态背景），<strong>负 ADI</strong> 的非零区域随目标移动持续增长并指示运动方向与速度（若为亮背景暗目标则正、负 ADI 角色互换）；<strong>GMM 背景建模</strong>为每个像素维护多个高斯分布以容纳树叶摇晃等多模态背景。<a class="qp-ref" href="#motion-detection-background">13.1 节</a></li>
  <li><strong>光流三大假设、孔径问题与 L-K 金字塔</strong>：由<strong>亮度恒定</strong>与<strong>小运动</strong>导出 $I_x u + I_y v + I_t = 0$（1 个方程 2 个未知数，直边缘处仅能测出法向速度即<strong>孔径问题</strong>）；<strong>L-K 光流</strong>补充局部窗口<strong>空间一致性</strong>列超定方程组，其 $2\times 2$ 矩阵 $A^TA$ 恰为 <strong>Harris 结构张量</strong>（故角点处满秩最宜稀疏追踪）；<strong>金字塔分层 L-K</strong> 从顶层低分辨率小位移算起逐层放大扭曲求残差，突破大位移限制。<a class="qp-ref" href="#lucas-kanade-optical-flow">13.2 节</a></li>
  <li><strong>稠密光流（H-S / Farnebäck）与深度光流</strong>：<strong>Horn–Schunck</strong> 附加全局速度平滑项 $\alpha^2(\|\nabla u\|^2+\|\nabla v\|^2)$，利用邻域平均将边缘速度扩散至平坦无纹理内部（<strong>TV-$L_1$</strong> 改用 $L_1$ 正则避免跨边界模糊）；稠密光流常用 <strong>HSV 色盘</strong>可视化（色相表方向、饱和度表速率）；深度光流因真实逐像素真值难测而广泛依赖合成数据集训练，<strong>PWC-Net / RAFT</strong> 融合了金字塔、图像扭曲与相关性代价体。<a class="qp-ref" href="#dense-deep-optical-flow">13.3 节</a></li>
  <li><strong>MeanShift / CamShift 与卡尔曼 / 粒子滤波跟踪</strong>：<strong>MeanShift</strong> 在反向投影似然图上反复跳向窗口加权质心（免全图滑窗），<strong>CamShift</strong> 利用零阶与二阶矩自适应调整框大小与倾角；抗遮挡追踪中，<strong>卡尔曼滤波</strong>基于线性单峰高斯假设做速度预测与方差反比增益融合（配合匈牙利指派构成 <strong>SORT/DeepSORT</strong>），<strong>粒子滤波</strong>以加权随机粒子群表达非线性多峰分布。<a class="qp-ref" href="#meanshift-tracking">13.4 节</a><a class="qp-ref" href="#motion-filtering-tracking">13.5 节</a></li>
</ul>
`));

cp('13','1','motion-detection-background','帧间差分、累积差分（ADI）与背景建模','相邻帧间差分与内部空洞 · 绝对/正/负累积差分图像（ADI） · 混合高斯（GMM）动态背景减除',reading(H`
<p data-block-id="b-ch13-1-hook">在十字路口电子警察抓拍、园区安防监控或野生动物红外相机监测中，摄像头本身固定不动，场景背景绝大部分时间保持静止，只有驶过的汽车或走过的行人发生变化。在这种固定机位场景下，根本不需要复杂的特征提取或微分方程——最直接的加减法就能把“动了的地方”从静止背景中剥离出来。围绕如何克服“内部空洞、停车隐身与树叶摇晃误报”三大工程痛点，固定机位前景检测形成了三代清晰的递进路线：</p>

<figure data-block-id="b-ch13-1-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 132" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="固定机位运动前景检测三代演进路线图">
  <defs>
    <marker id="m13-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="14" y="16" width="222" height="100" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.5"/>
    <text x="125" y="39" font-size="11.6" font-weight="700" fill="#9c4c27">① 相邻两帧差分 |Iₖ − Iₖ₋₁|</text>
    <text x="125" y="61" font-size="10.0" fill="#473226">极快、不怕缓变光照；</text>
    <text x="125" y="80" font-size="9.8" fill="#7a5b4a">痛点：均匀目标内部空心，红灯停车即消失</text>
    <text x="125" y="100" font-size="9.5" font-weight="700" fill="#9c4c27">仅捕获瞬时运动前后边界</text>

    <path d="M236,66 L262,66" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#m13-arr)"/>

    <rect x="264" y="16" width="222" height="100" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.5"/>
    <text x="375" y="39" font-size="11.6" font-weight="700" fill="#176d67">② 累积差分 ADI（以首帧 R 为参）</text>
    <text x="375" y="61" font-size="10.0" fill="#223e37">正 ADI 锁定首帧初位与真实面积，</text>
    <text x="375" y="80" font-size="9.8" fill="#466960">负 ADI 延伸运动尾迹，可抠除运动物恢复背景</text>
    <text x="375" y="100" font-size="9.5" font-weight="700" fill="#176d67">痛点：仍要求参考背景本身静止单一</text>

    <path d="M486,66 L512,66" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#m13-arr)"/>

    <rect x="514" y="16" width="222" height="100" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.5"/>
    <text x="625" y="39" font-size="11.6" font-weight="700" fill="#27477a">③ 混合高斯背景建模（GMM / MOG2）</text>
    <text x="625" y="61" font-size="10.0" fill="#1f3456">每像素独立维护 K 个高斯模态，</text>
    <text x="625" y="80" font-size="9.8" fill="#3a5278">同时包容“摇晃树叶 + 叶隙天空”双峰背景</text>
    <text x="625" y="100" font-size="9.5" font-weight="700" fill="#27477a">全天候室外实时实心前景分割</text>
  </g>
</svg>
<figcaption>固定摄像头运动前景提取的技术演进：从相邻两帧瞬时差分，到参考帧累积差分（ADI），再到容纳多模态动态背景的混合高斯模型</figcaption>
</figure>

<h2 data-block-id="b-ch13-1-framediff-h2">1. 相邻帧间差分及其“内部空洞”现象</h2>
<p data-block-id="b-ch13-1-framediff-p1">最简单的运动检测器是<strong>相邻两帧差分（Frame Differencing）</strong>：将当前第 $k$ 帧图像与上一帧逐像素相减并取绝对值门限 $|I(x,y,k) - I(x,y,k-1)| \gt T$。它的计算开销极低，且因为相邻两帧仅相隔几十毫秒，对昼夜云层缓慢明暗变化几乎完全免疫。但对照下图 (a)，两帧差分有两个明显的固有短板：</p>
<ul data-block-id="b-ch13-1-framediff-flaws">
  <li><strong>均匀目标内部空洞与重影</strong>：假如一辆纯白色厢式货车向右移动了半个车身，前后两帧车厢重叠部分的像素都是白色，相减得 $0$！结果差分图只在车头新进入处和车尾刚离开处亮起两条边框，车身内部变成一片黑洞（所谓“双影空心框”）；</li>
  <li><strong>静止即隐身</strong>：一旦汽车遇到红灯停在斑马线前，$I_k$ 与 $I_{k-1}$ 完全一致，目标便瞬间从差分掩膜中消失。</li>
</ul>
${cf('b-ch13-1-adi-fig','ch13-1-frame-diff-adi','暗背景上向右匀速平移的亮矩形目标在四种差分机制下的响应对比：(a) 相邻两帧差分在前后帧重叠区相消为零，呈现典型的“首尾双影、内部空心”；(b) 正 ADI 严格锁定首帧初始占据位置，目标完全移出后非零面积恒等于目标面积；(c) 负 ADI 随目标移动持续向右拉长尾迹；(d) 绝对 ADI 为正、负 ADI 的完整并集')}

<h2 data-block-id="b-ch13-1-adi-h2">2. 累积差分图像（ADI）：同时锁定初始形态与运动轨迹</h2>
<p data-block-id="b-ch13-1-adi-p1">为了从连续多帧中完整提取运动目标的尺寸、初始位置以及运动方向与速度，课本引入了一套非常精巧的计数工具——<strong>累积差分图像（Accumulative Difference Image, ADI）</strong>。取序列第 $1$ 帧作为参考图像 $R(x,y) = I(x,y,1)$，并假设<strong>运动目标的灰度显著高于静止背景</strong>（暗背景上的亮目标；若为亮背景上的暗目标，只需将下面正、负判据对调）。随着后续第 $k = 2, 3, \dots$ 帧依次到来，令三张初始全零的计数器矩阵逐帧按以下规则累加 $1$（门限 $T \gt 0$ 用于滤除传感器随机底噪）：</p>
${formula('b-ch13-1-adi-eq',H`\begin{aligned}
\text{绝对 ADI：}\quad A_k(x,y) &= \begin{cases} A_{k-1}(x,y) + 1, & |R(x,y) - I(x,y,k)| \gt T \\ A_{k-1}(x,y), & \text{其他} \end{cases} \\[6pt]
\text{正 ADI：}\quad P_k(x,y) &= \begin{cases} P_{k-1}(x,y) + 1, & R(x,y) - I(x,y,k) \gt T \\ P_{k-1}(x,y), & \text{其他} \end{cases} \\[6pt]
\text{负 ADI：}\quad N_k(x,y) &= \begin{cases} N_{k-1}(x,y) + 1, & R(x,y) - I(x,y,k) \lt -T \\ N_{k-1}(x,y), & \text{其他} \end{cases}
\end{aligned}`)}
<p data-block-id="b-ch13-1-adi-rules">仔细推敲 $R(x,y) - I(x,y,k)$ 的正负号，立刻能得出三条在考题与工程背景恢复中屡试不爽的几何性质：</p>
<ol data-block-id="b-ch13-1-adi-list">
  <li><strong>正 ADI $P_k(x,y)$ 精准锁定目标初始位置与真实面积，且移出后停止增长</strong>：在哪里会出现“首帧参考图 $R$ 很亮，而后来的第 $k$ 帧 $I_k$ 变暗了（$R - I_k \gt T$）”？<strong>有且仅有首帧被亮目标盖住的那块初始区域！</strong>随着目标慢慢移走露出底下的暗背景，初始区域的 $P_k$ 逐帧加 $1$；一旦目标<strong>完全移出首帧初始占据范围</strong>，此后无论目标走到天涯海角，这块初始区域在每一帧都稳定满足 $R - I_k \gt T$，其<strong>非零像素总面积永远严格等于运动目标自身的面积，不再扩大分毫</strong>！（更妙的是，一旦检测到正 ADI 非零区域面积停止扩张，直接拿此刻的当前帧像素去替换参考帧 $R$ 中正 ADI 非零的区域，就能把首帧原本挡在画面里的运动汽车无痕抹除，自动拼出一张<strong>纯净无车的静态参考背景图</strong>！）</li>
  <li><strong>负 ADI $N_k(x,y)$ 拖出连续运动尾迹，指示运动方向与速度</strong>：在哪里会出现“首帧 $R$ 是暗背景，后来第 $k$ 帧突然变亮了（$R - I_k \lt -T$）”？恰恰是<strong>目标离开初位后一路扫过的新路径</strong>！因此只要目标还在运动，负 ADI 的非零区域就会顺着运动方向不断向外拉长延伸。</li>
  <li><strong>绝对 ADI $A_k(x,y)$ 恒为正、负 ADI 的并集</strong>（$A_k = P_k + N_k$），同时包含初始位置与整条运动扫掠带。</li>
</ol>
<p data-block-id="b-ch13-1-lab-lead">在下方实验中逐帧推进目标运动（可切换“暗底亮目标”与“亮底暗目标”），同步对照相邻两帧差分、正 ADI、负 ADI 与绝对 ADI 的演化差异：</p>
${lab('adi-motion-lab','相邻帧间差分与绝对 / 正 / 负累积差分图像（ADI）分步对比','拖动帧序号 k 或点击自动播放（支持切换“暗背景亮目标”与“亮背景暗目标”），对照观察两帧差分的空心边缘、正 ADI 在目标完全移出初位后面积固定不变的特性，以及负 ADI 随位移不断拉长的方向尾迹。')}

<h2 data-block-id="b-ch13-1-gmm-h2">3. 动态背景减除：从滑动平均到混合高斯背景建模（GMM / MOG2）</h2>
<p data-block-id="b-ch13-1-gmm-p1">有了上面通过正 ADI 恢复出的纯净静态背景 $B(x,y)$，后续每来一帧只需做一次<strong>背景减除（Background Subtraction）</strong> $|I_t(x,y) - B(x,y)| \gt T$，哪怕汽车停在路口等红灯也不会像两帧差分那样消失，且检出的是实心完整车身！但室外全天候监控还会面临两个现实挑战：一是太阳角度与云层导致的背景整体缓变（可通过指数滑动平均 $B_t = (1-\alpha)B_{t-1} + \alpha I_t$ 缓慢吸收，其中学习率 $\alpha \approx 0.01 \sim 0.05$）；二是更棘手的<strong>非静止动态背景</strong>——风中来回摇晃的树枝、闪烁的水面波纹或自动扶梯条纹！</p>
<p data-block-id="b-ch13-1-gmm-p2">试想画面左上角某颗像素 $(x_0, y_0)$：一阵微风吹过，这半秒被深绿色树叶挡住（灰度约 $62$），下半秒树叶摆开露出背后明亮的天空（灰度约 $152$）。如果只给该像素存一个单均值背景（算出来约 $\mu = 103$），那无论是树叶（$62$）还是天空（$152$）跟 $103$ 相减都差了四十多，风一吹整片树冠就满屏误报警（下图 b）！Stauffer 与 Grimson（1999）提出的<strong>自适应混合高斯背景模型（GMM，OpenCV 中改进版为 <code>MOG2</code>）</strong>给出了治本之策（下图 a、c）：</p>
${cf('b-ch13-1-gmm-fig','ch13-1-gmm-bg-sub','应对摇晃树叶等动态背景的混合高斯（GMM）背景建模：(a) 某树冠边缘像素的历史灰度呈双峰背景分布，K=3 高斯分量分别记住“树叶”与“叶隙天空”，仅将低权重的突现峰值判为驶过车辆；(b) 单一均值背景减除产生满屏树叶误报；(c) GMM 背景减除干净提取运动车辆')}
<ul data-block-id="b-ch13-1-gmm-rules">
  <li><strong>每像素独立维护 $K$（通常 $3 \sim 5$）个高斯分布</strong> $p(I_t) = \sum_{i=1}^{K} w_{i,t}\,\mathcal{N}(I_t;\,\mu_{i,t}, \sigma_{i,t}^2)$：长期反复交替出现的“深色树叶”与“明亮叶隙天空”都会积累起较高的权重 $w_i$ 与较窄的方差 $\sigma_i^2$，按 $w_i / \sigma_i$ 排序后双双被纳入<strong>合法背景分布集合</strong>；</li>
  <li><strong>在线匹配与前景判定</strong>：新来一帧像素值 $I_t$ 时，只要它落在任一个背景高斯分量的 $2.5\,\sigma_i$ 区间内，就判定为正常背景并微调该分量的均值与方差；反之若与所有背景高斯都不匹配（例如一辆亮白色汽车首次驶过该点），则立刻判定为<strong>运动前景</strong>，同时用它替换掉权重最小的一个末位高斯分量（若这辆车随后长期违停不动，该新分量的权重 $w_i$ 逐帧增大，数分钟后也会自动融入背景）。</li>
</ul>
${disclosure('扩展阅读：GMM / MOG2 在线高斯参数递推公式与运动阴影分离机制',H`
<p data-block-id="b-ch13-1-gmm-ext">在新帧观测值 $I_t$ 到来时，设指示变量 $M_{i,t} = 1$ 表示第 $i$ 个高斯分量率先在 $|I_t - \mu_{i,t-1}| \lt 2.5\sigma_{i,t-1}$ 内命中匹配（其余未命中分量 $M_{i,t} = 0$）。在全局学习率 $\alpha$ 下，各分量的权重按指数衰减在线更新：$w_{i,t} = (1 - \alpha)w_{i,t-1} + \alpha M_{i,t}$，并将所有分量按“高权重、窄方差”优先级指标 $w_i / \sigma_i$ 降序排列，取前 $B = \arg\min_b\bigl(\sum_{i=1}^b w_i \gt T_{\mathrm{bg}}\bigr)$ 个分量构成当前时刻的动态背景集。对于命中的第 $i$ 个分量，进一步以局部学习率 $\rho = \alpha\,\mathcal{N}(I_t\mid\mu_{i,t-1},\sigma_{i,t-1}^2)$ 更新其均值与方差：$\mu_{i,t} = (1-\rho)\mu_{i,t-1} + \rho I_t,\;\sigma_{i,t}^2 = (1-\rho)\sigma_{i,t-1}^2 + \rho(I_t - \mu_{i,t})^2$。此外，OpenCV 的 <code>MOG2</code>（Zivkovic, 2004）不仅能按像素数据复杂度动态增减高斯个数 $K$，还会检查前景像素在彩色空间是否满足“<strong>色度方向与背景几乎一致、唯独亮度按比例变暗</strong>（如为背景亮度的 $0.5\sim 0.9$ 倍）”，从而将随行人移动的地面灰影单独标记为 <code>127</code> 并从纯净前景（<code>255</code>）中剥离。</p>`)}

${codeExample('b-ch13-1-bg-code', {
  kind: 'library',
  title: '累积差分图像（ADI）计算与 MOG2 混合高斯动态背景减除实现',
  matlab: {
    filename: 'adi_and_gmm_foreground.m',
    env: 'ADI 部分仅需基础 MATLAB；vision.ForegroundDetector 需要 Computer Vision Toolbox。',
    key: H`% 1. 累积差分图像 (ADI)：R 为首帧参考图，逐帧累加正、负与绝对变化次数
posADI = posADI + double((R - Ik) >  T);             % 正 ADI：锁定暗底亮目标初始位置与面积
negADI = negADI + double((R - Ik) < -T);             % 负 ADI：延伸运动轨迹指示方向
% 2. 混合高斯 (GMM) 动态背景减除器（每个像素维护 K=3 个高斯模态）
detector = vision.ForegroundDetector('NumGaussians', 3, 'NumTrainingFrames', 40);
fgMask = detector(frame);`,
    full: H`clear; clc; close all;
% 合成 16 帧 120×160 序列：暗背景 (40) 上一个 20×26 亮矩形 (210) 向右下匀速移动
H = 120; W = 160; T = 30;
R = 40 * ones(H, W);
R(20:39, 22:47) = 210;                               % 首帧参考图 (初始位置)

absADI = zeros(H, W); posADI = zeros(H, W); negADI = zeros(H, W);
for k = 2:16
    Ik = 40 * ones(H, W);
    r0 = 20 + 4*(k-1); c0 = 22 + 6*(k-1);
    Ik(r0:min(H,r0+19), c0:min(W,c0+25)) = 210;
    diff = R - Ik;
    absADI = absADI + double(abs(diff) > T);
    posADI = posADI + double(diff >  T);
    negADI = negADI + double(diff < -T);
end

subplot(1, 3, 1); imagesc(posADI); axis image off; colormap hot;
title(sprintf('正 ADI (非零像素=%d, 恒等于 20×26=520)', nnz(posADI)));
subplot(1, 3, 2); imagesc(negADI); axis image off;
title('负 ADI (向右下延伸的运动尾迹)');
subplot(1, 3, 3); imagesc(absADI); axis image off;
title('绝对 ADI (初位与尾迹并集)');`
  },
  python: {
    filename: 'adi_and_gmm_foreground.py',
    env: '依赖 numpy, opencv-python, matplotlib：pip install numpy opencv-python matplotlib',
    key: H`# 1. 冈萨雷斯正/负/绝对 ADI 逐帧计数更新 (R 为首帧 float 参考图)
pos_adi += ((R - frame_k) >  T).astype(np.int32)
neg_adi += ((R - frame_k) < -T).astype(np.int32)
# 2. OpenCV 内置 MOG2 自适应混合高斯背景减除 (自动滤除摇晃树叶并检测阴影)
mog2 = cv2.createBackgroundSubtractorMOG2(history=300, varThreshold=16, detectShadows=True)
fg_mask = (mog2.apply(frame_bgr) == 255)             # 255 为纯净运动前景，127 为运动阴影`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

H, W, T = 120, 160, 30.0
frames = []
for k in range(16):
    im = np.full((H, W), 40.0)
    r0, c0 = 18 + 4 * k, 20 + 6 * k
    im[r0:r0 + 20, c0:c0 + 26] = 210.0
    frames.append(im)

R = frames[0]
pos_adi = np.zeros((H, W), dtype=int)
neg_adi = np.zeros((H, W), dtype=int)
abs_adi = np.zeros((H, W), dtype=int)

for fk in frames[1:]:
    d = R - fk
    pos_adi += (d >  T)
    neg_adi += (d < -T)
    abs_adi += (np.abs(d) > T)

print(f'目标真实像素面积: {20*26} | 16 帧后正 ADI 非零像素面积: {np.count_nonzero(pos_adi)}')
fig, axes = plt.subplots(1, 3, figsize=(11, 3.3))
for ax, arr, ttl in zip(axes, [pos_adi, neg_adi, abs_adi],
                        ['正 ADI (锁定初位，面积恒定)', '负 ADI (随运动延伸尾迹)', '绝对 ADI (正+负并集)']):
    ax.imshow(arr, cmap='inferno'); ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch13-1-review')}
${quiz('adi-property-quiz',H`设视频序列第一帧为参考图像 $R(x,y)$，一个灰度为 $220$ 的矩形亮目标在灰度为 $40$ 的均匀暗背景上持续向东南方向匀速移动（未出画面）。随着帧数 $k$ 不断增加，关于正累积差分图像 $P_k$（判据 $R - I_k > T$）与负累积差分图像 $N_k$（判据 $R - I_k < -T$）的非零区域变化规律，下列说法正确的是：`,['正 ADI 和负 ADI 的非零区域面积都会随着目标继续移动而无限扩大','一旦目标完全移出首帧所在的初始矩形区域，正 ADI 的非零区域就恒定保持在首帧初始位置、面积始终等于目标大小不再扩大；而负 ADI 的非零区域会沿着东南运动方向持续拉长','负 ADI 始终停留在首帧初始位置不动，而正 ADI 沿着运动方向持续拉长'],1,H`首帧参考图 $R$ 仅在目标初始矩形处为亮值 $220$、其余全图均为暗背景 $40$，因此<strong>只有初始矩形内的像素才可能满足 $R(x,y) - I_k(x,y) \gt T$</strong>——正 ADI 的非零区域永远被限制在目标首帧位置且面积等于目标面积；而目标后续经过的暗背景像素处 $R=40, I_k=220$，满足 $R - I_k \lt -T$，使<strong>负 ADI</strong> 顺着运动轨迹不断延伸增长。`)}
`));

cp('13','2','lucas-kanade-optical-flow','光流基本方程、孔径问题与 Lucas–Kanade 稀疏光流','运动场与光流场 · 亮度恒定与光流约束方程 · 孔径问题与 L-K 局部最小二乘 · 金字塔分层大位移',reading(H`
<p data-block-id="b-ch13-2-hook">上一节的帧差和背景减除只能用在固定摄像头场景——如果摄像头装在飞驰的汽车或无人机上，整幅画面的背景和前景每一帧都在移动，背景减除便完全失效；而且仅仅知道“某块像素变了”还不够，我们还想知道<strong>画面上的点具体往哪个方向移动了多少像素 $(\Delta x, \Delta y)$</strong>。1940 年代心理学家 James Gibson 提出<strong>光流（Optical Flow）</strong>概念，用以描述观察者与场景相对运动时，图像平面上亮度模式（Brightness Pattern）的表观运动速度场 $(u(x,y),\, v(x,y))$。</p>

<h2 data-block-id="b-ch13-2-concept-h2">1. 运动场 vs. 光流场，以及局部块匹配基线</h2>
<p data-block-id="b-ch13-2-motion-vs-flow">初学光流时首先要厘清一个细微却深刻的物理辨析：三维真实物体的空间速度向量投影到二维像平面上称为<strong>运动场（Motion Field）</strong>，而我们从像素明暗变化中观测推算出的则是<strong>光流场（Optical Flow Field）</strong>。绝大多数纹理丰富的场景中二者高度一致，但有两个经典的极端反例揭示了它们的区别：</p>
<ul data-block-id="b-ch13-2-barberpole">
  <li><strong>有物理运动却无光流</strong>：一个表面涂漆完全均匀、毫无花纹的光滑白球在原地高速自转——球面上每一点都有非零的三维运动场，但拍出来的视频每一帧每个像素灰度分毫未变，表观光流场恒为 $(0, 0)$；</li>
  <li><strong>无物理运动却有光流</strong>：石膏球静止不动，拿一盏手电筒绕着它转动——球面高光与阴影在画面上不断滑动，产生显著的光流场，尽管球体本身的真实运动场恒为 $(0, 0)$。</li>
</ul>
<p data-block-id="b-ch13-2-blockmatch">在引入偏导数之前，估计像素位移最朴素的零阶思路是<strong>局部块匹配（Block Matching）</strong>：以第 $t$ 帧特征点 $(x,y)$ 为中心取一个 $w\times w$ 小块，到第 $t+1$ 帧的搜索范围 $[-R, R]^2$ 内逐格平移比对误差平方和 $\mathrm{SSD}(u,v) = \sum [I_t(x+i,y+j) - I_{t+1}(x+i+u,y+j+v)]^2$ 取最小值（第 8 章之后视频编码标准 MPEG / H.264 的宏块运动估计正是基于此法）。然而穷举滑窗不仅计算量与搜索面积 $O(R^2 w^2)$ 成正比，而且默认只能给出<strong>整像素网格步长</strong>的粗糙位移。怎样不靠暴力枚举、直接用微分解析算出<strong>亚像素级精度</strong>的速度矢量 $(u,v)$？</p>

<h2 data-block-id="b-ch13-2-eq-h2">2. 三大假设前两条：光流基本方程与孔径问题（Aperture Problem）</h2>
<p data-block-id="b-ch13-2-derive-p1">设某像素点在时刻 $t$ 位于 $(x, y)$、灰度为 $I(x, y, t)$，经过极短时间 $\delta t$ 后移动到 $(x + \delta x,\; y + \delta y)$。经典微分光流建立在两条基础物理假设之上：</p>
<ol data-block-id="b-ch13-2-assump12">
  <li><strong>亮度恒定假设（Brightness Constancy）</strong>：同一个表面点在相邻两帧的极短时间内表观亮度保持不变，即 $I(x + \delta x,\; y + \delta y,\; t + \delta t) = I(x, y, t)$；</li>
  <li><strong>小运动假设（Small Motion）</strong>：帧间位移 $(\delta x, \delta y)$ 足够小（如 $1$ 像素以内），使得 $I$ 在 $(x,y,t)$ 附近可做<strong>一阶泰勒线性展开</strong>并略去二阶及以上高阶小量：
  $$I(x + \delta x,\, y + \delta y,\, t + \delta t) \approx I(x,y,t) + \frac{\partial I}{\partial x}\delta x + \frac{\partial I}{\partial y}\delta y + \frac{\partial I}{\partial t}\delta t$$</li>
</ol>
<p data-block-id="b-ch13-2-bcef">将亮度恒定代入消去两边的 $I(x,y,t)$，同除以 $\delta t$ 并记水平与垂直光流速度为 $u = \frac{\delta x}{\delta t},\; v = \frac{\delta y}{\delta t}$（离散帧间取 $\delta t = 1$ 帧，则 $(u,v)$ 直接表示<strong>每帧移动的像素位移</strong>），即得<strong>光流基本方程（Optical Flow Constraint Equation）</strong>：</p>
${formula('b-ch13-2-of-eq',H`I_x u + I_y v + I_t = 0 \quad\Longleftrightarrow\quad \nabla I \cdot \begin{bmatrix} u \\ v \end{bmatrix} = -I_t`)}
<p data-block-id="b-ch13-2-aperture">式中空间偏导 $(I_x, I_y)$ 可直接用 Sobel 或中心差分算出，时间偏导 $I_t \approx I_{t+1}(x,y) - I_t(x,y)$ 直接由前后两帧同位置相减算出。但请看这个方程：<strong>在单个像素处，我们手里只有 $1$ 个线性方程，却要求 $(u, v)$ 两个未知数！</strong>在二维速度平面 $(u,v)$ 上，$I_x u + I_y v + I_t = 0$ 是一条<strong>垂直于图像梯度 $\nabla I = [I_x, I_y]^T$ 的无限长直线</strong>——这就是我们在 <a href="#keypoints">11-2.1 节</a>初识的<strong>孔径问题（Aperture Problem，见下图 a）</strong>：透过一个小圆孔观察一条移动的直边缘，我们<strong>永远只能唯一确定垂直于边缘走向的法向速度分量 $v_\perp = -I_t / \sqrt{I_x^2 + I_y^2}$</strong>，至于边缘有没有同时顺着自身切线方向悄悄滑移（$\mathbf{v}_\parallel$），局部窗口里根本看不出来（理发店门口斜条纹灯柱只是原地水平旋转，人眼透过局部视野却感觉条纹在源源不断向上爬升，正是孔径问题造成的经典视觉错觉）！</p>
${cf('b-ch13-2-ap-fig','ch13-2-aperture-velocity-space','孔径问题与 Lucas–Kanade 局部窗口消歧的几何本质：(a) 圆形局部观察孔内直边缘发生平移时，平行于边缘的切向滑移分量完全不引起孔内像素变化，单靠边缘仅能测出法向速度 v_⊥；(b) 映射到 (u, v) 二维速度空间后，单一朝向边缘像素产生的约束直线全部互相平行（秩为 1），唯有包含两种不同梯度朝向的角点窗口才能令两束直线交叉锁定唯一真实速度 (u*, v*)')}

<h2 data-block-id="b-ch13-2-lk-h2">3. 第三条假设（空间一致性）与 Lucas–Kanade（L-K）局部光流</h2>
<p data-block-id="b-ch13-2-lk-p1">单个像素方程不够，去哪里再借方程？1981 年 Bruce Lucas 与 Takeo Kanade 补充了第三条关键假设——<strong>空间一致性假设（Spatial Coherence）</strong>：同一个刚体表面上紧挨着的像素往往一起运动，因此在以考察点为中心的 $w \times w$ 局部小窗口（如 $5\times 5$ 共 $n = 25$ 个像素 $p_1, \dots, p_n$）内，可以认为<strong>所有像素共享同一个光流速度 $(u, v)$</strong>！于是 $n$ 个像素联立列出 $n$ 个约束方程，构成关于 $(u,v)$ 的超定线性方程组 $A\mathbf{v} = \mathbf{b}$：</p>
${formula('b-ch13-2-lk-system',H`\underbrace{\begin{bmatrix} I_x(p_1) & I_y(p_1) \\ I_x(p_2) & I_y(p_2) \\ \vdots & \vdots \\ I_x(p_n) & I_y(p_n) \end{bmatrix}}_{A_{n\times 2}} \underbrace{\begin{bmatrix} u \\ v \end{bmatrix}}_{\mathbf{v}} = \underbrace{\begin{bmatrix} -I_t(p_1) \\ -I_t(p_2) \\ \vdots \\ -I_t(p_n) \end{bmatrix}}_{\mathbf{b}_{n\times 1}} \quad\Longrightarrow\quad \begin{bmatrix} u \\ v \end{bmatrix} = (A^T A)^{-1} A^T \mathbf{b}`)}
<p data-block-id="b-ch13-2-lk-harris">不妨把最小二乘正规方程左边的 $2\times 2$ 矩阵 $A^T A$ 乘开写出来（工程上常给窗口中心附近像素赋予更高的高斯权重 $w_i$）：</p>
${formula('b-ch13-2-lk-ata',H`A^T A = \begin{bmatrix} \sum I_x^2 & \sum I_x I_y \\[4pt] \sum I_x I_y & \sum I_y^2 \end{bmatrix} = M_{\mathrm{Harris}},\qquad A^T \mathbf{b} = -\begin{bmatrix} \sum I_x I_t \\[4pt] \sum I_y I_t \end{bmatrix}`)}
<p data-block-id="b-ch13-2-lk-aha"><strong>惊喜的一幕出现了：$A^T A$ 一字不差，恰恰就是我们在 <a href="#keypoints">11-2.1 节</a>学过的 Harris 角点结构张量 $M$！</strong>这一恒等关系瞬间把“角点检测”与“稀疏光流追踪”从数学根基上彻底打通——要想用 $(A^TA)^{-1}$ 稳健算出 $(u,v)$，$A^TA$ 必须满秩且条件数良态（即它的两个特征值 $\lambda_1, \lambda_2$ 都必须足够大）：</p>
<ul data-block-id="b-ch13-2-lk-3cases">
  <li><strong>平坦无纹理区</strong>：$I_x \approx I_y \approx 0$，$\lambda_1 \approx \lambda_2 \approx 0$，$(u,v)$ 平面上连约束直线都画不出，$A^TA$ 奇异不可逆；</li>
  <li><strong>单一朝向直边缘区</strong>：窗内所有像素梯度方向相同，$(u,v)$ 平面上的 $n$ 条约束直线<strong>全部互相平行重合</strong>！$\lambda_1 \gg 0, \lambda_2 \approx 0$，秩为 $1$，依然无法消除孔径问题；</li>
  <li><strong>双向纹理角点区</strong>：窗内同时包含两个不同走向的强边缘，$(u,v)$ 平面上两组不同斜率的约束直线束<strong>交叉汇聚于唯一交点 $(u^*, v^*)$</strong>，$\lambda_1, \lambda_2$ 双双较大，$A^TA$ 完美可逆！（正因如此，Shi 与 Tomasi 直接以 $\min(\lambda_1, \lambda_2) \gt \tau$ 作为筛选“最适合做 L-K 光流追踪的好特征点 Good Features to Track”的金标准！）</li>
</ul>
<p data-block-id="b-ch13-2-lab-lead">在下方实验中拖动 $7\times 7$ 局部观察窗依次移过平坦区、斜向直边缘与角点，直接观察右侧 $(u,v)$ 速度空间中 $49$ 条光流约束直线如何从“平行无唯一解”转变为“交叉锁定唯一真实速度”：</p>
${lab('aperture-lk-lab','局部窗口孔径问题与 (u, v) 速度空间 L-K 约束线交汇实验','在左侧运动图像上拖动青色 7×7 局部观察窗（或点击快捷按钮跳至“平坦区 / 斜直边缘 / 角点”），同步观察右侧 (u, v) 速度空间中窗内各像素约束直线 Iₓu + Iᵧv + Iₜ = 0 的排布以及结构张量 AᵀA 两特征值 λ₁, λ₂ 的变化。')}

<h2 data-block-id="b-ch13-2-pyr-h2">4. 如何应对大尺度快速运动？金字塔分层 L-K 光流（Pyramidal L-K）</h2>
<p data-block-id="b-ch13-2-pyr-p1">基础 L-K 光流还有一个致命软肋：当物体运动较快（或帧间隔较大），相邻两帧位移达到 $10 \sim 20$ 个像素时，<strong>小运动一阶泰勒近似彻底失效</strong>，单层 L-K 算出的速度箭头会严重偏短甚至乱飞（见下图 b）。既然“步子太大扯破了泰勒展开”，那就<strong>把图像缩小，让大步子重新变成小步子</strong>！Bouguet（2000）完善的<strong>金字塔分层 L-K 算法（Pyramidal Lucas–Kanade）</strong>为前后两帧各建一座 $L$ 层高斯图像金字塔（每往上一层宽高减半）：</p>
<ol data-block-id="b-ch13-2-pyr-steps">
  <li><strong>顶层粗图像初估</strong>：在缩小了 $2^{L-1}$ 倍的最高层（例如 $L=4$ 时缩小为 $1/8$），原图上 $16$ 像素的大跨度位移在顶层只剩 $16 / 8 = 2$ 像素，重新满足一阶泰勒小运动条件，直接跑 L-K 算出粗略位移 $\mathbf{g}$；</li>
  <li><strong>逐层放大两倍 + 图像扭曲（Warping）求微残差</strong>：下到下一层分辨率时，先把上一层的估计位移乘 $2$（$\mathbf{g} \leftarrow 2\mathbf{g}$），将第二帧局部窗口预先平移回拉 $-\mathbf{g}$ 与第一帧对齐——对齐后剩下的<strong>未对齐残差位移 $\delta\mathbf{v}$ 通常不足 $1$ 像素</strong>，在此基础上再运行 L-K 精修累加 $\mathbf{g} \leftarrow \mathbf{g} + \delta\mathbf{v}$，一路递推到底层原图（$L=0$），从而同时兼顾<strong>数十像素的大运动捕捉范围</strong>与<strong>亚像素级的精细定位精度</strong>（下图 c）！</li>
</ol>
${cf('b-ch13-2-pyrlk-fig','ch13-2-pyramidal-lk-real','应对大跨度位移的金字塔分层 L-K 光流原理与真实连续帧实测：(a) 由顶层低分辨率小位移初估逐层放大扭曲精化的由粗到细机制；(b) 大帧距下直接运行单层 L-K 因违背泰勒近似而失锁；(c) 4 层金字塔 L-K 稳健恢复全部角点的大位移运动矢量')}
${disclosure('扩展阅读：金字塔 L-K 内部的亚像素双线性插值扭曲与高斯—牛顿迭代步',H`
<p data-block-id="b-ch13-2-lk-ext">在金字塔第 $\ell$ 层已知粗略累积位移 $\mathbf{g} = (g_x, g_y)^T$（通常为非整数浮点坐标）时，算法需要通过<strong>双线性插值</strong>从第二帧图像中采样扭曲对齐后的像素灰度 $\tilde{I}_2(\mathbf{x}) = I_2(\mathbf{x} + \mathbf{g})$，计算当前残差时间差 $\delta I_t(\mathbf{x}) = \tilde{I}_2(\mathbf{x}) - I_1(\mathbf{x})$。为了进一步压榨亚像素定位精度，OpenCV 的 <code>calcOpticalFlowPyrLK</code> 不会在每一层只算一次 $(A^TA)^{-1}A^T\mathbf{b}$ 就收工，而是将第一帧窗口固定的结构张量 $M = \sum w(\mathbf{x})\nabla I_1(\mathbf{x})\nabla I_1(\mathbf{x})^T$ 预计算好，在<strong>同一金字塔层内连续执行 $5 \sim 10$ 步高斯—牛顿微调迭代</strong>：每步由 $\delta\mathbf{v} = -M^{-1}\sum w(\mathbf{x})\nabla I_1(\mathbf{x})\bigl[I_2(\mathbf{x}+\mathbf{g}) - I_1(\mathbf{x})\bigr]$ 更新 $\mathbf{g} \leftarrow \mathbf{g} + \delta\mathbf{v}$，直至 $\|\delta\mathbf{v}\| \lt 0.01\text{ px}$ 收敛后再放大两倍传入下一层精细分辨率。</p>`)}

${codeExample('b-ch13-2-lk-code', {
  kind: 'library',
  title: 'Shi-Tomasi 角点提取与金字塔分层 Lucas–Kanade（Pyramidal L-K）稀疏光流追踪',
  matlab: {
    filename: 'pyramidal_lk_flow.m',
    env: '需要 MATLAB Computer Vision Toolbox（提供 detectMinEigenFeatures 与 vision.PointTracker 金字塔 L-K 追踪器）。',
    key: H`corners = detectMinEigenFeatures(I1);                % 按 min(λ₁, λ₂) 准则挑选 AᵀA 最稳健的角点
tracker = vision.PointTracker('NumPyramidLevels', 4, 'BlockSize', [15 15]);
initialize(tracker, corners.Location, I1);
[pts2, valid] = tracker(I2);                         % 4 层金字塔由粗到细追踪下一帧角点新位置`,
    full: H`clear; clc; close all;
% 构造含丰富角点结构且向右下发生 (+11, +7) 像素大位移的前后两帧
I1 = im2double(imread('cameraman.tif'));
I2 = imtranslate(I1, [11, 7], 'OutputView', 'same');

% 1. 提取 min(λ₁, λ₂) 最大的前 60 个良态角点
pts = detectMinEigenFeatures(I1, 'MinQuality', 0.05);
p1 = pts.selectStrongest(60).Location;

% 2. 4 层金字塔 L-K 稀疏光流追踪
tracker = vision.PointTracker('NumPyramidLevels', 4, 'BlockSize', [15 15]);
initialize(tracker, p1, I1);
[p2, valid] = tracker(I2);
uv = p2(valid, :) - p1(valid, :);
fprintf('金字塔 L-K 测得平均位移: (Δx=%.2f, Δy=%.2f) [真值 (11.00, 7.00)]\\n', mean(uv, 1));

imshow(0.5*I1 + 0.5*I2); hold on;
quiver(p1(valid,1), p1(valid,2), uv(:,1), uv(:,2), 0, 'g', 'LineWidth', 1.5);
title('4 层金字塔 L-K 稀疏角点大位移光流追踪');`
  },
  python: {
    filename: 'pyramidal_lk_flow.py',
    env: '依赖 numpy, opencv-python, matplotlib：pip install numpy opencv-python matplotlib',
    key: H`# 1. 提取 min(λ₁, λ₂) 最大的 Shi-Tomasi 良态角点；2. 调用 4 层金字塔 L-K 稀疏光流
p0 = cv2.goodFeaturesToTrack(gray1, maxCorners=80, qualityLevel=0.05, minDistance=12)
p1, status, _ = cv2.calcOpticalFlowPyrLK(gray1, gray2, p0, None, winSize=(15, 15), maxLevel=3)`,
    full: H`import numpy as np
import cv2
from skimage import data
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

gray1 = data.camera()
# 模拟帧间 (+12, +7) 像素的大幅度平移运动 (远超 1 像素泰勒近似范围)
M_shift = np.float32([[1, 0, 12], [0, 1, 7]])
gray2 = cv2.warpAffine(gray1, M_shift, (gray1.shape[1], gray1.shape[0]), borderMode=cv2.BORDER_REFLECT)

p0 = cv2.goodFeaturesToTrack(gray1, maxCorners=65, qualityLevel=0.05, minDistance=14)
# 对比 maxLevel=0 (单层 L-K) 与 maxLevel=3 (4 层金字塔 L-K)
p1_single, st0, _ = cv2.calcOpticalFlowPyrLK(gray1, gray2, p0, None, winSize=(9, 9), maxLevel=0)
p1_pyr,    st1, _ = cv2.calcOpticalFlowPyrLK(gray1, gray2, p0, None, winSize=(15, 15), maxLevel=3)

uv_s = (p1_single - p0)[st0.ravel() == 1].reshape(-1, 2)
uv_p = (p1_pyr    - p0)[st1.ravel() == 1].reshape(-1, 2)
print('单层 L-K 中位估计位移:', np.round(np.median(uv_s, axis=0), 2))
print('4层金字塔 L-K 中位估计位移:', np.round(np.median(uv_p, axis=0), 2), '[真值 (12, 7)]')

fig, axes = plt.subplots(1, 2, figsize=(9.6, 4.4))
for ax, p_end, st, ttl, col in [
    (axes[0], p1_single, st0, '单层 L-K (maxLevel=0，大位移失准)', '#ef4444'),
    (axes[1], p1_pyr,    st1, '4 层金字塔 L-K (maxLevel=3，精准追踪)', '#22c55e'),
]:
    ax.imshow(gray1, cmap='gray')
    ok = st.ravel() == 1
    s_pts, e_pts = p0[ok].reshape(-1, 2), p_end[ok].reshape(-1, 2)
    ax.quiver(s_pts[:, 0], s_pts[:, 1], e_pts[:, 0] - s_pts[:, 0], e_pts[:, 1] - s_pts[:, 1],
              angles='xy', scale_units='xy', scale=1, color=col, width=0.005)
    ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch13-2-review')}
${quiz('lk-optical-flow-quiz',H`关于 Lucas–Kanade（L-K）局部光流算法及其金字塔分层扩展，下列说法错误的是：`,['在平坦无纹理区或单一方向直线边缘上，局部窗口结构张量 AᵀA 的秩不足 2（存在接近 0 的特征值），无法单靠该局部窗口唯一解出二维光流向量','由于 AᵀA 与 Harris 角点结构张量形式完全一致，双向梯度均显著的角点处 AᵀA 满秩良态，因此稀疏 L-K 光流最适合在角点上进行追踪','单层基础 L-K 算法不需要小运动假设，即使相邻两帧目标移动了 50 个像素，也能仅凭一次一阶泰勒偏导直接算出精确位移'],2,H`微分光流方程 $I_x u + I_y v + I_t = 0$ 严格依赖<strong>小运动假设下的一阶泰勒线性近似</strong>；当帧间位移远大于 1～2 个像素时，单层 L-K 的局部线性近似彻底失效，必须借助<strong>图像金字塔由粗到细（Pyramidal L-K）</strong>在顶层低分辨率图先捕获大位移、再逐层放大扭曲求微残差。`)}
`));

cp('13','3','dense-deep-optical-flow','稠密光流与深度学习光流估计 *','Horn–Schunck 全局变分扩散与 TV-L₁ 保边 · Farnebäck 多项式稠密光流与 HSV 色盘 · FlowNet / PWC-Net / RAFT',reading(H`
<p data-block-id="b-ch13-3-hook">上一节的 L-K 算法通常只在几十、几百个角点上计算<strong>稀疏光流（Sparse Optical Flow）</strong>，速度快、精度高；但在视频慢动作插帧、精细动作分割、流体/气象云图测速等任务中，我们必须为画面上的<strong>每一个像素（哪怕是毫无纹理的纯色门板与白墙内部）</strong>都赋予一个二维运动向量 $(u, v)$，这就是<strong>稠密光流（Dense Optical Flow）</strong>。围绕“无纹理平坦区如何填洞、运动边界如何防糊、快速小目标如何免漏检”三大核心矛盾，稠密光流经历了四代清晰的技术路线跃迁：</p>

<figure data-block-id="b-ch13-3-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 144" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="稠密光流从传统变分到现代深度学习的四代技术演进路线图">
  <defs>
    <marker id="df-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="12" y="16" width="172" height="112" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.5"/>
    <text x="98" y="38" font-size="11.2" font-weight="700" fill="#176d67">① H-S 全局二次变分光流</text>
    <text x="98" y="57" font-size="9.7" fill="#223e37">加 L₂ 平滑正则 ‖∇u‖²+‖∇v‖²</text>
    <text x="98" y="74" font-size="9.6" fill="#466960">邻域均值迭代向纯色内部填洞；</text>
    <text x="98" y="92" font-size="9.4" fill="#9c4c27">痛点：平方惩罚使物体边界模糊</text>
    <text x="98" y="112" font-size="9.4" font-weight="700" fill="#176d67">Horn &amp; Schunck (1981)</text>

    <path d="M184,72 L202,72" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#df-arr)"/>

    <rect x="204" y="16" width="172" height="112" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.5"/>
    <text x="290" y="38" font-size="11.2" font-weight="700" fill="#9c4c27">② TV-L₁ 保边与多项式展开</text>
    <text x="290" y="57" font-size="9.7" fill="#473226">改用全变分 L₁ 允许边界阶跃；</text>
    <text x="290" y="74" font-size="9.6" fill="#6f5344">Farnebäck 用局部二次曲面位移</text>
    <text x="290" y="92" font-size="9.4" fill="#7a5b4a">实现快速经典多尺度稠密追踪</text>
    <text x="290" y="112" font-size="9.4" font-weight="700" fill="#9c4c27">Farnebäck (2003) · TV-L₁ (2007)</text>

    <path d="M376,72 L394,72" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#df-arr)"/>

    <rect x="396" y="16" width="172" height="112" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.5"/>
    <text x="482" y="38" font-size="11.2" font-weight="700" fill="#27477a">③ 金字塔代价体深度光流</text>
    <text x="482" y="57" font-size="9.7" fill="#1f3456">FlyingChairs 合成真值端到端训练；</text>
    <text x="482" y="74" font-size="9.6" fill="#3a5278">将特征金字塔 + 扭曲 + 代价体</text>
    <text x="482" y="92" font-size="9.4" fill="#9c4c27">痛点：粗金字塔易漏极小快目标</text>
    <text x="482" y="112" font-size="9.4" font-weight="700" fill="#27477a">FlowNet (2015) → PWC-Net (2018)</text>

    <path d="M568,72 L586,72" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#df-arr)"/>

    <rect x="588" y="16" width="160" height="112" rx="7" fill="#f3effa" stroke="#6b52ae" stroke-width="1.5"/>
    <text x="668" y="38" font-size="11.2" font-weight="700" fill="#523a96">④ 全对相关性循环微调</text>
    <text x="668" y="57" font-size="9.7" fill="#322653">单一高分辨率构建 4D 全像素</text>
    <text x="668" y="74" font-size="9.6" fill="#56477e">相关性查找表，由轻量 GRU</text>
    <text x="668" y="92" font-size="9.4" fill="#56477e">循环迭代 10+ 步收敛锐利光流</text>
    <text x="668" y="112" font-size="9.4" font-weight="700" fill="#523a96">RAFT (ECCV 2020)</text>
  </g>
</svg>
<figcaption>稠密光流四代技术路线：从全局平滑扩散填洞、保边变分与多项式展开，走向融合传统金字塔扭曲机理的 PWC-Net 与全对相关性迭代基石 RAFT</figcaption>
</figure>

<h2 data-block-id="b-ch13-3-hs-h2">1. 全局变分路线：Horn–Schunck 邻域平均扩散与 TV-$L_1$ 保边改进</h2>
<p data-block-id="b-ch13-3-hs-p1">问题来了：纯色墙面或纯色车门内部 $I_x = I_y = I_t = 0$，局部窗口里一点梯度信息都没有，计算机怎么可能知道里面也在跟着边缘一起平移？与 Lucas–Kanade 同在 1981 年发表的另一篇奠基之作——<strong>Horn–Schunck（H-S）全局光流算法</strong>用变分正则化给出了答案：<strong>既然相邻像素大多属于同一个刚体，全图的速度场 $(u(x,y), v(x,y))$ 在空间上应当尽可能平滑变化！</strong>于是 H-S 定义了同时惩罚“光流方程违背程度（数据项）”与“速度场空间梯度平方（平滑正则项，$\alpha \gt 0$ 为平滑权重）”的全局能量泛函：</p>
${formula('b-ch13-3-hs-energy',H`E(u, v) = \iint \Bigl[\underbrace{(I_x u + I_y v + I_t)^2}_{\text{光流亮度恒定数据项}} + \alpha^2 \underbrace{\bigl(\|\nabla u\|_2^2 + \|\nabla v\|_2^2\bigr)}_{\text{全局速度平滑正则项}}\Bigr]\,\mathrm{d}x\,\mathrm{d}y`)}
<p data-block-id="b-ch13-3-hs-iter">应用变分法欧拉—拉格朗日方程并将拉普拉斯算子 $\nabla^2 u \approx \bar{u} - u$（回扣 <a href="#sharpening">3-2.5 节</a>，其中 $\bar{u}, \bar{v}$ 为当前像素四邻域或八邻域速度的局部加权平均值）代入离散化，便导出极其简洁优雅的<strong>雅可比迭代更新公式</strong>：</p>
${formula('b-ch13-3-hs-update',H`u^{(k+1)} = \bar{u}^{(k)} - \frac{I_x\bigl(I_x \bar{u}^{(k)} + I_y \bar{v}^{(k)} + I_t\bigr)}{\alpha^2 + I_x^2 + I_y^2},\qquad v^{(k+1)} = \bar{v}^{(k)} - \frac{I_y\bigl(I_x \bar{u}^{(k)} + I_y \bar{v}^{(k)} + I_t\bigr)}{\alpha^2 + I_x^2 + I_y^2}`)}
<p data-block-id="b-ch13-3-hs-insight">凝视上面这个递推式，稠密光流“无中生有”填满平坦区的秘密立刻水落石出：</p>
<ul data-block-id="b-ch13-3-hs-bullets">
  <li><strong>边缘激发、向内扩散填洞</strong>：在第 $1$ 轮迭代（初值 $u^{(0)}=v^{(0)}=0$）时，只有梯度不为零的物体外轮廓率先算出非零速度；到了纯色物体内部，$I_x = I_y = 0$ 使上式右边分式直接归零，更新式退化为 <strong>$u^{(k+1)} = \bar{u}^{(k)},\; v^{(k+1)} = \bar{v}^{(k)}$</strong>——也就是说，<strong>纯色内部每一轮都在对周围邻居的速度求平均，外圈边缘测出的真实速度就像热传导一样一圈圈向内部漫延，直至把整块纯色目标稳稳填满</strong>！</li>
  <li><strong>二次平滑的边界模糊代价与 TV-$L_1$ 保边光流</strong>：成也平方平滑，败也平方平滑——在运动汽车与静止路面的交界边缘处，真实的 $(u,v)$ 本应发生刀切般的阶跃跳变，但 $\|\nabla u\|_2^2$ 平方惩罚厌恶剧烈跳变，会把前景速度与背景零速度“和稀泥”平均成一圈渐变模糊晕（$\alpha$ 越大越模糊）。正如空间滤波从高斯平滑升级为保边滤波一样，Zach 等人（2007）提出的经典 <strong>TV-$L_1$ 变分光流</strong>将能量式中的平方项全部替换为一次绝对值（$|I_x u + I_y v + I_t| + \lambda(|\nabla u|_1 + |\nabla v|_1)$，即<strong>全变分 Total Variation</strong>），既允许光流在物体轮廓处发生不连续锐利跳变，又大幅增强了对局部阴影与曝光突变的鲁棒性。</li>
</ul>
<p data-block-id="b-ch13-3-lab-lead">在下方实验中点击推进迭代步数并调节平滑系数 $\alpha$，亲眼观察 Horn–Schunck 光流如何从高梯度轮廓向平坦无梯度内部扩散填充，并对照右侧标准的 <strong>HSV 光流色轮编码图</strong>观察 $\alpha$ 过大时的跨边界外溢现象：</p>
${lab('horn-schunck-diffusion-lab','Horn–Schunck 全局光流边缘向内扩散迭代与 HSV 色轮编码实验','调节迭代轮数 k（或点击自动播放扩散）与平滑系数 α，观察平移目标的速度矢量场如何从第 1 步仅存在于边缘一圈圈扩散填满纯色内部，并在右侧学习用 HSV 色相（方向）与饱和度（速率）判读稠密光流场。')}

<h2 data-block-id="b-ch13-3-farneback-h2">2. Farnebäck 多项式展开稠密光流与 HSV 色盘规范</h2>
<p data-block-id="b-ch13-3-farneback-p1">除了全局变分迭代，工程界（如 OpenCV <code>cv2.calcOpticalFlowFarneback</code>）使用最广泛的快速经典稠密光流是 Gunnar Farnebäck（2003）提出的<strong>二次多项式展开法</strong>：不再只看一阶线性平面梯度，而是在每个像素小邻域内拟合一张<strong>平滑弯曲的二次灰度曲面（抛物面）</strong>——当这块起伏曲面在下一帧整体平移了 $(u,v)$ 后，曲面抛物线顶点的偏移量直接体现在一次线性系数的变化中，结合多尺度金字塔即可快速反解出全图逐像素稠密位移。</p>
${disclosure('扩展阅读：Horn–Schunck 欧拉—拉格朗日变分方程推导与 Farnebäck 二次多项式代数细节',H`
<ul data-block-id="b-ch13-3-math-ext">
  <li><strong>Horn–Schunck 变分极值条件</strong>：记能量泛函被积拉格朗日密度为 $\mathcal{L}(u,v,u_x,u_y,v_x,v_y) = (I_x u + I_y v + I_t)^2 + \alpha^2(u_x^2 + u_y^2 + v_x^2 + v_y^2)$。由二维变分法欧拉—拉格朗日方程 $\frac{\partial\mathcal{L}}{\partial u} - \frac{\partial}{\partial x}\frac{\partial\mathcal{L}}{\partial u_x} - \frac{\partial}{\partial y}\frac{\partial\mathcal{L}}{\partial u_y} = 0$，立即导出耦合椭圆型偏微分方程组：$I_x(I_x u + I_y v + I_t) - \alpha^2\nabla^2 u = 0$ 与 $I_y(I_x u + I_y v + I_t) - \alpha^2\nabla^2 v = 0$。在离散网格上取局部邻域平均近似拉普拉斯算子 $\nabla^2 u \approx \bar{u} - u$，联立消元（或应用谢尔曼—莫里森求逆恒等式）即得正文中的雅可比迭代式。</li>
  <li><strong>Farnebäck 二次曲面平移系数匹配</strong>：在第一帧像素邻域拟合二次型 $f_1(\mathbf{x}) = \mathbf{x}^T A_1 \mathbf{x} + \mathbf{b}_1^T \mathbf{x} + c_1$（其中 $A_1$ 为 $2\times 2$ 对称海森近似阵）。设刚体平移 $\mathbf{d} = (u,v)^T$ 后第二帧局部曲面为 $f_2(\mathbf{x}) = f_1(\mathbf{x} - \mathbf{d}) = \mathbf{x}^T A_1 \mathbf{x} + (\mathbf{b}_1 - 2A_1\mathbf{d})^T\mathbf{x} + (\mathbf{d}^T A_1\mathbf{d} - \mathbf{b}_1^T\mathbf{d} + c_1)$。令其与第二帧实测二次展开系数 $\mathbf{b}_2$ 对齐，即有 $2A_1\mathbf{d} = -(\mathbf{b}_2 - \mathbf{b}_1)$；实际实现取前后两帧对称平均矩阵 $A = \frac{1}{2}(A_1 + A_2)$ 并在局部窗口内加权最小二乘求解 $(\sum w_i A_i^T A_i)\mathbf{d} = \sum w_i A_i^T \Delta\mathbf{b}_i$。</li>
</ul>`)}
<p data-block-id="b-ch13-3-hsv-wheel"><strong>怎样在一张图上清晰画出几十万个像素的二维矢量 $(u,v)$？</strong>画满屏小箭头会糊成一团黑影，因此学术界统一采用结合 <a href="#hsv">第 6.2 节 HSV 色彩空间</a>的<strong>光流色盘编码（下图 a）</strong>：计算每个像素的运动方向角 $\theta = \operatorname{atan2}(v, u)$ 映射为<strong>色相（Hue）</strong>（如向右为红/橙、向左为青、向上为紫/蓝、向下为黄绿），将运动速率幅值 $\sqrt{u^2+v^2}$ 归一化映射为<strong>饱和度（Saturation）</strong>（令明度 $V=1$，于是<strong>静止背景饱和度为 $0$ 呈现干净纯白</strong>，运动越快色彩越浓郁鲜艳；也有部分文献令明度编码速率、静止处呈纯黑，如下图 b 右下角）。</p>
${cf('b-ch13-3-dense-fig','ch13-3-dense-deep-flow','稠密光流 HSV 可视化规范与真实视频连续帧实测对比：(a) 标准 HSV 方向—速率编码色盘（中心纯白表示静止，外圈不同色相对应不同运动方向，越鲜艳代表运动速率越快）；(b) 真实连续帧上的金字塔 L-K 稀疏角点光流箭头（左下）与 Farnebäck 稠密光流场（右下）实测对比')}

<h2 data-block-id="b-ch13-3-deep-h2">3. 深度学习光流演进（FlowNet → PWC-Net → RAFT）与工程应用</h2>
<p data-block-id="b-ch13-3-deep-p1">从机器学习视角看，稠密光流就是输入拼在一起的前后两帧 RGB 图像（$H \times W \times 6$）、输出逐像素双通道位移场（$H \times W \times 2$）的<strong>端到端像素级回归任务</strong>。对照下方三代代表性原论文架构图，深度学习光流十年间的演进逻辑堪称“传统几何机理与深度表征深度融合”的教科书范本：</p>
${cf('b-ch13-3-deep-arch-fig','ch13-3-deep-optical-flow-arch','深度学习光流三代里程碑原论文架构演进：(a) FlowNet（Dosovitskiy et al., ICCV 2015）开创双帧端到端卷积回归与局部特征块显式相关性层 FlowNetCorr；(b) PWC-Net（Sun et al., CVPR 2018）将传统由粗到细金字塔（左）改造为可学习特征金字塔 + 无参数扭曲层（Warping）+ 局部相关性代价体层（右）；(c) RAFT（Teed & Deng, ECCV 2020）在单一高分辨率特征上构建多尺度 4D 全像素对相关性体积，并由轻量循环单元 GRU 迭代查表 10 余步逼近亚像素锐利光流')}
<ol data-block-id="b-ch13-3-deep-steps">
  <li><strong>真值从哪来？合成数据集破局（FlyingChairs 与 Sintel）</strong>：分类和分割可以雇人手动画框标注，但没有任何人眼能看着两帧照片标出几十万个像素精确到 $0.1$ 像素的真实位移！2015 年 Dosovitskiy 等人提出首个端到端光流网络 <strong>FlowNet</strong> 时，创造性地用计算机图形学渲染了数万对在随机背景上飞舞的三维椅子图像（<strong>FlyingChairs 数据集</strong>）及开源三维动画电影《Sintel》——因为渲染器精确知道每个三维顶点每一帧的运动与投影，天然拥有 $100\%$ 零误差的稠密光流真值！惊人的是，仅在这些“飞舞的卡通椅子”上学会匹配特征相关性的深度网络，直接迁移到真实街景视频上便展现出了强大的泛化能力。</li>
  <li><strong>传统经典机理在神经网络中重生（PWC-Net, 2018）</strong>：第一代 FlowNet 硬靠庞大的全卷积网络暴力回归大位移，参数繁重且小物体边缘粗糙。孙德庆等人提出的 <strong>PWC-Net</strong> 直接将传统光流历经四十年检验的三件法宝——<strong>特征金字塔（Pyramid）、由粗到细特征图反向扭曲（Warping）以及局部邻域特征点积相关性代价体（Cost Volume）</strong>——做成了无参数的轻量可微层嵌入神经网络，使网络无需死记硬背大位移变换，参数量骤减 $17$ 倍的同时精度大幅反超！</li>
  <li><strong>全像素对相关性查找与循环迭代微调（RAFT, 2020）</strong>：Teed 与 Deng 提出的 <strong>RAFT</strong> 进一步突破金字塔粗层容易漏掉极小高速物体的瓶颈，在 $1/8$ 分辨率特征图上一次性算出左帧所有像素与右帧所有像素之间的 <strong>4D 全对相关性查找表</strong>，再由一个轻量循环网络（GRU）模仿数值优化算法迭代查表十余步，逐步收敛到亚像素级锐利光流场，成为当代光流估计的标准基石。</li>
</ol>
<p data-block-id="b-ch13-3-apps">如今，高精度稠密光流不仅支撑着手机与运动相机的<strong>电子视频稳像</strong>、电视与剪辑软件的<strong>高帧率慢动作运动补偿插帧</strong>、工业燃气火焰与气象卫星云团风场反演，还在最新的生成式 AI 视频编辑中充当时序一致性桥梁（沿着真实视频的光流轨迹传递风格化像素，彻底消除逐帧独立生成造成的画面闪烁），甚至能取代稀疏特征点匹配直接为弱纹理场景提供稠密跨视图对应以驱动第 12.5 节的 SfM 三维重建。</p>

${codeExample('b-ch13-3-dense-code', {
  kind: 'library',
  title: 'Farnebäck 多尺度多项式稠密光流计算与 HSV 色盘彩色可视化',
  matlab: {
    filename: 'farneback_dense_flow.m',
    env: '需要 MATLAB Computer Vision Toolbox（内置 opticalFlowFarneback 与 opticalFlowHS）。',
    key: H`opticFlow = opticalFlowFarneback('NumPyramidLevels', 3, 'NeighborhoodSize', 5);
flow = estimateFlow(opticFlow, I1);
flow = estimateFlow(opticFlow, I2);                  % 输出全图逐像素稠密光流 flow.Vx, flow.Vy
% 转 HSV 彩色盘可视化：方向角 flow.Orientation 映射 Hue，幅值 flow.Magnitude 映射 Saturation`,
    full: H`clear; clc; close all;
I1 = imread('cameraman.tif');
% 构造中心局部圆盘向右移动 +8 像素、背景静止的运动帧对
I2 = I1;
[X, Y] = meshgrid(1:size(I1,2), 1:size(I1,1));
mask = hypot(X - 120, Y - 110) <= 45;
shifted = imtranslate(I1, [8, -3]);
I2(mask) = shifted(mask);

fg = opticalFlowFarneback('NumPyramidLevels', 3, 'NeighborhoodSize', 7);
estimateFlow(fg, I1);
flow = estimateFlow(fg, I2);

% 标准 HSV 色盘编码 (Hue=运动方向, Sat=归一化速率, Val=1 -> 静止背景呈纯白)
ang = mod(atan2(flow.Vy, flow.Vx), 2*pi) / (2*pi);
mag = min(1, flow.Magnitude / (max(flow.Magnitude(:)) + eps));
rgbFlow = hsv2rgb(cat(3, ang, mag, ones(size(ang))));

subplot(1, 2, 1); imshow(0.5*I1 + 0.5*I2); title('叠加运动帧对');
subplot(1, 2, 2); imshow(rgbFlow);         title('Farnebäck 稠密光流 HSV 编码图');`
  },
  python: {
    filename: 'farneback_dense_flow.py',
    env: '依赖 numpy, opencv-python, scikit-image, matplotlib：pip install numpy opencv-python scikit-image matplotlib',
    key: H`# 调用 3 层金字塔 Farnebäck 多项式展开算法求 H×W×2 稠密光流 (u, v)
flow = cv2.calcOpticalFlowFarneback(gray1, gray2, None, pyr_scale=0.5, levels=3,
                                    winsize=15, iterations=3, poly_n=5, poly_sigma=1.2, flags=0)
mag, ang = cv2.cartToPolar(flow[..., 0], flow[..., 1])  # 极坐标转换映射至 HSV 色相与饱和度`,
    full: H`import numpy as np
import cv2
from skimage import data
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

gray1 = data.camera()
H, W = gray1.shape
yy, xx = np.mgrid[0:H, 0:W]
# 模拟画面中央人物区域向右平移 (+9, -4) 像素，远处背景保持静止
gray2 = gray1.copy()
shifted = np.roll(np.roll(gray1, 9, axis=1), -4, axis=0)
disk = np.hypot(xx - 118, yy - 130) <= 58
gray2[disk] = shifted[disk]

flow = cv2.calcOpticalFlowFarneback(
    gray1, gray2, None, pyr_scale=0.5, levels=3,
    winsize=15, iterations=3, poly_n=5, poly_sigma=1.2, flags=0
)
u, v = flow[..., 0], flow[..., 1]
mag, ang = cv2.cartToPolar(u, v)

# 构建白底 HSV 色盘光流图 (Hue: 0~179 in OpenCV, Sat: 0~255, Val: 255)
hsv = np.zeros((H, W, 3), dtype=np.uint8)
hsv[..., 0] = (ang * 90.0 / np.pi).astype(np.uint8)
hsv[..., 1] = np.clip(mag / (mag.max() + 1e-6) * 255, 0, 255).astype(np.uint8)
hsv[..., 2] = 255
rgb_flow = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)

fig, axes = plt.subplots(1, 2, figsize=(9.2, 4.2))
axes[0].imshow(0.5 * gray1 + 0.5 * gray2, cmap='gray'); axes[0].set_title('前后两帧叠加 (中间圆区右移)'); axes[0].axis('off')
axes[1].imshow(rgb_flow);                               axes[1].set_title('Farnebäck 稠密光流 (HSV 色轮编码)'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch13-3-review')}
${quiz('horn-schunck-dense-quiz',H`在 Horn–Schunck（H-S）全局变分稠密光流算法中，对于一个内部灰度完全均匀（空间梯度 $I_x = I_y = 0$）的刚体平移方块，算法是依靠什么机制让方块内部的像素也获得非零光流速度的？`,['在纯色内部直接对 $I_x = 0$ 求倒数得到无穷大速度后再截断','依靠全局能量函数中的空间平滑正则项：边缘处有梯度的像素率先算出速度，随后每次迭代通过邻域速度均值 ū, v̄ 像扩散一样将边界运动信息逐层传播填满平坦内部','Horn–Schunck 无法在纯色区域输出非零光流，方块内部输出恒为零向量'],1,H`当 $I_x = I_y = 0$ 时，H-S 更新式化简为 $u^{(k+1)} = \bar{u}^{(k)},\; v^{(k+1)} = \bar{v}^{(k)}$：正是依靠全局平滑项导出的<strong>邻域均值迭代传播</strong>，边缘处由灰度变化测出的运动矢量得以逐轮向无纹理内部扩散填充。`)}
`));

cp('13','4','meanshift-tracking','外观驱动的视频目标跟踪：MeanShift 与 CamShift','HSV 颜色直方图模板 · 直方图反向投影似然图 · MeanShift 加权质心爬山 · 二阶矩自适应 CamShift',reading(H`
<p data-block-id="b-ch13-4-hook">前两节的光流法关注的是相邻两帧间像素或角点的瞬时微位移——如果我们试图把某个角点的光流一帧接一帧累加几百帧来追踪球场上奔跑的运动员，微小的亚像素误差很快就会越积越大发生漂移，更不用说运动员转身挥臂时衣褶角点随时会变形消失。要在长视频里稳稳咬住一个不断发生<strong>非刚体形变或运动模糊的特定目标</strong>，最经典的轻量化思路是跳出孤立像素点，转而利用目标整体独特的<strong>区域颜色外观分布</strong>：结合我们在 <a href="#clustering-segmentation">第 10-2.4 节</a>学过的 <strong>MeanShift（均值漂移）</strong>，无需在每一帧全图暴力滑窗检测，只需让搜索框顺着目标颜色相似度地形图的山坡自动滑向新中心！</p>

<h2 data-block-id="b-ch11-4-ms-steps">1. 直方图反向投影与 MeanShift 加权质心迭代追踪</h2>
<p data-block-id="b-ch11-4-ms-steps-lead">第 10-2.4 节已经讲清了 MeanShift“向局部窗口样本重心迭代爬山直至登顶密度峰值”的数学机理；将其用于跨帧视频目标追踪时，核心巧思在于<strong>如何把下一帧彩色图像实时转化为一张“越像目标颜色越亮”的二维概率密度地形图</strong>（对照下图 a $\to$ b $\to$ c 仅需三步）：</p>

<figure data-block-id="b-ch11-4-ms-fig" class="reading-figure"><img data-asset="ch11-4-meanshift-tracking" alt="基于颜色直方图反向投影的 MeanShift 均值漂移跨帧目标匹配与跟踪"><figcaption>基于区域颜色直方图反向投影的 MeanShift 目标匹配与追踪：(a) 第 t 帧框选目标统计色调-饱和度特征分布；(b) 第 t+1 帧直方图反向投影似然图与从旧中心出发 7 步爬上密度峰值的轨迹；(c) 收敛锁定新位置（底图源自 <a href="https://commons.wikimedia.org/wiki/File:Eileen_Collins_-_GPN-2000-001177.jpg" target="_blank" rel="noopener">Wikimedia Commons / NASA 公有领域宇航员 Eileen Collins 实拍影像</a>）</figcaption></figure>

<ol data-block-id="b-ch11-4-ms-ol">
  <li><strong>建立目标框颜色特征模板</strong>：在初始第 $t$ 帧框选目标窗口（上图 a 青框），转到对阴影明暗波动不敏感的 <strong>HSV 颜色空间</strong>，统计目标框在色调（Hue，或 Hue–Saturation 二维）上的归一化直方图 $\{q_u\}_{u=1..B}$（工程中常除以周围背景同颜色频率比值，以抑制大面积背景色干扰）。</li>
  <li><strong>下一帧直方图反向投影（Histogram Backprojection）——生成相似度密度地图</strong>：进入第 $t+1$ 帧，对画面每个像素坐标 $\mathbf{x}_i = (x_i, y_i)$，查出它当前颜色落在第几个直方图柱 $u(\mathbf{x}_i)$，直接将该像素赋值为目标模板中这一柱的似然权重 $w_i = q_{u(\mathbf{x}_i)}$。这张亮斑汇聚在目标新位置上的权重图即为<strong>反向投影图</strong>（上图 b 热力图）。</li>
  <li><strong>从上一帧旧框中心出发迭代加权质心直至收敛</strong>：只要帧率正常，第 $t$ 帧的旧窗口 $N(\mathbf{x})$ 仍能盖住第 $t+1$ 帧目标亮斑的一侧山坡。直接以反向投影权重 $w_i$ 计算窗口内亮斑的<strong>加权质心 $\mathbf{m}(\mathbf{x})$</strong> 与均值漂移向量 $\Delta\mathbf{x}$：
  ${formula('b-ch11-4-meanshift-eq',H`\mathbf{m}(\mathbf{x}) = \frac{\sum_{\mathbf{x}_i \in N(\mathbf{x})} K(\mathbf{x}_i - \mathbf{x})\,w_i\,\mathbf{x}_i}{\sum_{\mathbf{x}_i \in N(\mathbf{x})} K(\mathbf{x}_i - \mathbf{x})\,w_i},\qquad \Delta\mathbf{x} = \mathbf{m}(\mathbf{x}) - \mathbf{x}`)}
  令搜索框中心跳向加权质心 $\mathbf{x} \leftarrow \mathbf{m}(\mathbf{x})$，通常仅需迭代 $4 \sim 8$ 步满足 $\|\Delta\mathbf{x}\| \lt \varepsilon$ 即可稳稳爬上目标新中心（上图 c 橙框），完全免除了全图穷举滑窗！</li>
</ol>
${disclosure('扩展阅读：为什么用比值权重做反向投影？巴氏（Bhattacharyya）相似度最大化推导',H`
<p data-block-id="b-ch13-4-bhatt-ext">在经典核目标跟踪论文（Comaniciu et al., TPAMI 2003）中，若候选框中心 $\mathbf{x}$ 处的实时颜色直方图为 $\{p_u(\mathbf{x})\}_{u=1..B}$、目标模板直方图为 $\{q_u\}_{u=1..B}$，衡量两个离散概率分布相似程度的标准指标是<strong>巴氏系数（Bhattacharyya Coefficient）</strong> $\rho(\mathbf{x}) = \sum_{u=1}^{B}\sqrt{p_u(\mathbf{x})\,q_u} \in [0, 1]$。将 $\rho(\mathbf{x})$ 在上一帧旧中心 $\mathbf{x}_0$ 附近做一阶泰勒展开：$\rho(\mathbf{x}) \approx \frac{1}{2}\sum_u \sqrt{p_u(\mathbf{x}_0)q_u} + \frac{1}{2}\sum_u p_u(\mathbf{x})\sqrt{\frac{q_u}{p_u(\mathbf{x}_0)}}$。把候选核直方图定义代入第二项，最大化巴氏相似度恰好等价于在一张<strong>像素反向投影权重为 $w_i = \sqrt{q_{u(\mathbf{x}_i)} / p_{u(\mathbf{x}_0)}(\mathbf{x}_i)}$</strong> 的似然图上执行标准 MeanShift 核密度爬山！这一比值权重天然具备“突出目标独有颜色、自动压低候选窗内大面积常见背景色权重”的优良抗干扰性质（而当采用 Epanechnikov 抛物线核 $k(r)=1-r^2$ 时，其影子核导数 $g(r)=-k'(r)=1$ 恰为均匀常数，使质心公式进一步退化为最简洁的框内算术加权质心）。</p>`)}
<p data-block-id="b-ch13-4-lab-lead">在下方实验中拖动蓝色初始搜索框摆放在下一帧反向投影图的不同起点位置，逐次点击“下一步迭代”观察窗口如何向内部亮斑加权质心爬山收敛（同时试试把初始框拖到与目标完全不重叠的远处会发生什么）：</p>
${lab('meanshift-track-lab','直方图反向投影似然图上的 MeanShift 加权质心爬山实验','在画布上点击或拖动摆放上一帧遗留的蓝色初始搜索框，点击“下一步迭代”或“一键收敛”，观察框内加权质心 ● 的牵引轨迹以及初始框与目标失去重叠时的跟丢边界。')}

<h2 data-block-id="b-ch13-4-camshift-h2">2. 尺度与旋转自适应升级：CamShift（结合图像二阶矩）</h2>
<p data-block-id="b-ch11-4-camshift-note">基础 MeanShift 的搜索框宽高始终固定不变——假如追踪的目标正由远及近迎面走来，画面中的目标面积扩大了三四倍并发生了倾斜（下图 a），固定小框很快只够框住目标中间一小块；反之目标远去时，大框又会吃进过多背景杂色导致漂移。1998 年 Gary Bradski 提出 <strong>CamShift（Continuously Adaptive MeanShift，连续自适应均值漂移）</strong>，巧妙调用了我们在 <a href="#region-features">第 11-1.3 节</a>学过的<strong>灰度图像矩</strong>来实时伸缩并旋转跟踪框（下图 b）：</p>
${cf('b-ch13-4-camshift-fig','ch13-4-camshift-moments','固定搜索框 MeanShift 与尺度旋转自适应 CamShift 机理对比：(a) 当目标迎面走近放大并发生倾斜时，固定尺寸的 MeanShift 窗口仅能框住目标局部中心；(b) CamShift 在收敛窗口内计算反向投影亮斑的零阶矩 M₀₀ 与二阶中心矩 (μ₂₀, μ₀₂, μ₁₁)，实时解析拟合等效旋转椭圆并自动更新下一帧搜索窗的大小与主轴倾角')}
<ol data-block-id="b-ch13-4-camshift-steps">
  <li>在当前帧先运行常规 MeanShift 直至搜索框中心收敛到 $(x_c, y_c)$；</li>
  <li>对收敛窗口内的反向投影似然权重 $w(x,y)$ 计算<strong>零阶矩 $M_{00} = \sum w(x,y)$</strong>（反映目标亮斑总能量/面积）以及<strong>二阶中心矩</strong> $\mu_{20} = \sum (x-x_c)^2 w,\; \mu_{02} = \sum (y-y_c)^2 w,\; \mu_{11} = \sum (x-x_c)(y-y_c)w$；</li>
  <li>由二阶中心矩直接解析算出亮斑分布<strong>等效椭圆的主轴倾角 $\theta$、长轴 $l$ 与短轴 $s$</strong>，并据此按比例自动更新下一帧初始搜索窗的宽高与朝向：
  ${formula('b-ch13-4-camshift-eq',H`\theta = \frac{1}{2}\operatorname{atan2}\!\bigl(2\mu_{11},\; \mu_{20} - \mu_{02}\bigr),\qquad s_{\mathrm{win}} \approx 2\sqrt{\frac{M_{00}}{w_{\max}}}`)}</li>
</ol>
<p data-block-id="b-ch13-4-bridge">不过刚才在实验里你也亲手试出了外观局部爬山的软肋：一旦遇到<strong>目标高速运动使相邻帧跨度超过窗口半径（旧框完全没盖住新位置）</strong>，或是<strong>目标钻进树干/广告牌背后完全被遮挡了几帧</strong>，缺乏速度记忆的 MeanShift/CamShift 就会原地迷失——这正是下一节引入<strong>运动状态滤波（卡尔曼滤波与粒子滤波）</strong>的直接动力。</p>

${codeExample('b-ch11-4-meanshift-code', {
  title: '颜色直方图反向投影与 MeanShift / CamShift 加权质心追踪核心实现',
  matlab: {
    filename: 'meanshift_backproj_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（Computer Vision Toolbox 另提供基于 CamShift 的 vision.HistogramBasedTracker）。',
    key: H`% 1. 统计第 t 帧目标框 Hue 色调归一化直方图 q (16 柱)，反向投影到第 t+1 帧得权重图 W
q = histcounts(H1_roi, linspace(0, 1, 17), 'Normalization', 'probability');
bin2 = min(16, floor(H2 * 16) + 1);
W = q(bin2) .* (S2 > 0.2);                        % 反向投影似然权重图
% 2. 在搜索窗内反复计算加权质心 (sum(x.*w)/sum(w), sum(y.*w)/sum(w)) 并移动窗口中心`,
    full: H`clear; clc; close all;
[X, Y] = meshgrid(1:200, 1:160);
bg = uint8(60 + 25 * sin(X/9) .* cos(Y/9));
F1 = cat(3, bg, bg, bg); F2 = F1;
m1 = hypot(X - 75, Y - 70) <= 18;
m2 = hypot(X - 102, Y - 88) <= 18;
F1 = imoverlay_rgb(F1, m1, [230, 85, 45]);
F2 = imoverlay_rgb(F2, m2, [230, 85, 45]);

hsv1 = rgb2hsv(F1); hsv2 = rgb2hsv(F2);
H1 = hsv1(:,:,1); S1 = hsv1(:,:,2);
H2 = hsv2(:,:,1); S2 = hsv2(:,:,2);

roiH = H1(47:93, 52:98); roiS = S1(47:93, 52:98);
edges = linspace(0, 1, 17);
q = histcounts(roiH(roiS > 0.25), edges, 'Normalization', 'probability');
bin2 = min(16, floor(H2 * 16) + 1);
W = q(bin2) .* (S2 > 0.25);

cx = 75; cy = 70; r = 32;
traj = [cx, cy];
for it = 1:15
    x0 = max(1, round(cx-r)); x1 = min(200, round(cx+r));
    y0 = max(1, round(cy-r)); y1 = min(160, round(cy+r));
    [xw, yw] = meshgrid(x0:x1, y0:y1);
    w = W(y0:y1, x0:x1);
    nx = sum(xw(:) .* w(:)) / (sum(w(:)) + eps);
    ny = sum(yw(:) .* w(:)) / (sum(w(:)) + eps);
    traj(end+1, :) = [nx, ny]; %#ok<SAGROW>
    if hypot(nx - cx, ny - cy) < 0.2, break; end
    cx = nx; cy = ny;
end
fprintf('MeanShift 经 %d 步收敛至 (%.1f, %.1f) [真值 (102, 88)]\\n', size(traj,1)-1, cx, cy);

function out = imoverlay_rgb(im, mask, col)
    out = im;
    for c = 1:3
        ch = out(:,:,c); ch(mask) = col(c); out(:,:,c) = ch;
    end
end`
  },
  python: {
    filename: 'meanshift_backproj_demo.py',
    env: '依赖 numpy, scikit-image, matplotlib（OpenCV 亦直接内置 cv2.calcBackProject、cv2.meanShift 与 cv2.CamShift）：pip install numpy scikit-image matplotlib',
    key: H`# 1. 直方图反向投影：按目标框颜色直方图 q_hist 查表生成下一帧似然权重图 backproj
backproj = q_hist[hue_bin_next] * (sat_next > 0.2)
# 2. MeanShift 局部窗口加权质心迭代更新（免全图穷举滑窗；OpenCV 中 cv2.CamShift 进一步自适应尺度倾角）
for _ in range(10):
    in_win = (np.abs(xx - cx) <= R) & (np.abs(yy - cy) <= R)
    w = backproj[in_win]
    cx, cy = np.sum(xx[in_win] * w) / w.sum(), np.sum(yy[in_win] * w) / w.sum()`,
    full: H`import numpy as np
from skimage import data, color
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

astro = data.astronaut()
F1 = astro[302:467, 248:443]
F2 = astro[278:443, 218:413]

hsv1, hsv2 = color.rgb2hsv(F1), color.rgb2hsv(F2)
cx, cy, hw, hh = 68.0, 64.0, 24, 24

hb1 = np.clip((hsv1[:, :, 0] * 16).astype(int), 0, 15)
sb1 = np.clip((hsv1[:, :, 1] * 16).astype(int), 0, 15)
bg_h = np.ones((16, 16)) * 2.0
np.add.at(bg_h, (hb1, sb1), 1.0)

fg_h = np.zeros((16, 16))
y0, y1, x0, x1 = int(cy - hh), int(cy + hh), int(cx - hw), int(cx + hw)
np.add.at(fg_h, (hb1[y0:y1, x0:x1], sb1[y0:y1, x0:x1]), 1.0)
lut = fg_h / bg_h
lut /= lut.max() + 1e-8

hb2 = np.clip((hsv2[:, :, 0] * 16).astype(int), 0, 15)
sb2 = np.clip((hsv2[:, :, 1] * 16).astype(int), 0, 15)
backproj = lut[hb2, sb2] * (hsv2[:, :, 1] > 0.18)

yy, xx = np.mgrid[0:F2.shape[0], 0:F2.shape[1]]
R = 40
traj = [(cx, cy)]
for _ in range(12):
    m = (np.abs(xx - cx) <= R) & (np.abs(yy - cy) <= R)
    w = backproj[m]
    nx, ny = float((xx[m] * w).sum() / w.sum()), float((yy[m] * w).sum() / w.sum())
    traj.append((nx, ny))
    if np.hypot(nx - cx, ny - cy) < 0.4:
        cx, cy = nx, ny
        break
    cx, cy = nx, ny

print(f'迭代 {len(traj)-1} 步收敛: {traj[0]} -> ({cx:.1f}, ({cy:.1f}))')
fig, axes = plt.subplots(1, 2, figsize=(8.2, 3.6))
axes[0].imshow(backproj, cmap='hot')
axes[0].plot([p[0] for p in traj], [p[1] for p in traj], 'c-o', ms=4)
axes[0].set_title('反向投影图与质心爬山轨迹'); axes[0].axis('off')
axes[1].imshow(F2)
axes[1].add_patch(Rectangle((cx - hw, cy - hh), 2*hw, 2*hh, fill=False, ec='#ff7b47', lw=2.3))
axes[1].set_title('MeanShift 收敛新目标框'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch13-4-review')}
${quiz('meanshift-principle-quiz',H`在基于颜色直方图反向投影的 MeanShift 与 CamShift 视频目标跟踪中，下列说法正确的是：`,['进入下一帧图像后，MeanShift 仅在当前局部搜索框内以反向投影似然值为权重计算加权质心并迭代移动框中心，CamShift 则进一步结合框内亮斑的零阶矩与二阶中心矩自适应更新搜索框尺寸与倾角','MeanShift 必须在整幅新图像的所有像素坐标上逐一滑动窗口，穷举比较直方图欧氏距离最小值','即使目标发生极高速跳跃使得下一帧真实位置完全落在了当前搜索窗口之外（窗口内反向投影全为 0），MeanShift 依然能跨越空白区自动找回目标'],0,H`MeanShift 跟踪的核心效率来自<strong>局部窗口加权质心迭代爬山</strong>（免全图暴力滑窗），CamShift 利用反向投影分布的零阶矩与二阶中心矩自适应伸缩和旋转跟踪框；但局部梯度爬山要求前后帧目标窗口存在一定重叠，大幅度跳跃或完全遮挡则需借助下一节的运动状态预测模型。`)}
`));

cp('13','5','motion-filtering-tracking','运动状态滤波与多目标跟踪：卡尔曼滤波、DeepSORT 与粒子滤波 *','线性高斯状态预测与方差融合 · 遮挡惯性滑行 · SORT / DeepSORT 多目标跟踪闭环 · 非线性多峰粒子滤波',reading(H`
<p data-block-id="b-ch11-4-3-hook">无论是基于帧差/检测器逐帧找中心，还是用 MeanShift 在局部窗口爬山，它们都只盯着“当前这一帧看到了什么”，完全没有利用物体运动的<strong>物理惯性（速度与方向）</strong>。试想：画面里一辆汽车匀速向右行驶，途中被路边的广告牌或迎面错车的卡车完全挡住了 $4$ 帧——人眼绝不会跟丢，因为我们脑海里会自动推算“按刚才的车速，过 $4$ 帧它应该从广告牌右边露头了”！把<strong>“物理运动规律的先验预测”</strong>与<strong>“带有噪声甚至偶尔缺失的视觉观测”</strong>在概率框架下动态融合起来，正是本节两座里程碑算法——<strong>卡尔曼滤波（Kalman Filter）</strong>与<strong>粒子滤波（Particle Filter）</strong>的拿手好戏。</p>

<h2 data-block-id="b-ch11-4-kf-h2">1. 卡尔曼滤波（Kalman Filter）：从一维高斯融合看懂“预测—更新”闭环</h2>
<p data-block-id="b-ch11-4-kf-p1">1960 年鲁道夫·卡尔曼（Rudolf Kálmán）提出的<strong>卡尔曼滤波</strong>曾护送阿波罗飞船精准登月，如今更是每一套自动驾驶与多目标跟踪系统的标配。先不要被多维矩阵符号吓住——我们先退回到最简单的<strong>一维笔直走廊小车定位</strong>，只用一个小学生都懂的加权平均公式，就能把卡尔曼滤波的灵魂彻底看穿！</p>
<p data-block-id="b-ch13-5-kf-story">试想第 $t$ 帧到来时，你手里同时握着关于小车位置 $x$ 的<strong>两份独立但都不完美的情报</strong>（见下图 a）：</p>
<ul data-block-id="b-ch13-5-kf-twoinfo">
  <li><strong>情报 ①（物理惯性预测步）</strong>：上一帧小车在 $x_{t-1}$、速度为 $v$，按匀速惯性往前推一步猜它现在应该在 $\hat{x}_{\mathrm{pred}} = x_{t-1} + v\Delta t$；但途中可能刮风或踩了油门，这份猜测带有不确定度方差 $\sigma_{\mathrm{pred}}^2$（下图 a 蓝虚线高斯钟形曲线）；</li>
  <li><strong>情报 ②（视觉检测观测步）</strong>：当前帧目标检测器在画面上框出了小车位置 $z_t$；但检测框边界难免受光照和量化噪点抖动，这份测量也带有观测噪声方差 $\sigma_{\mathrm{obs}}^2$（下图 a 橙点划线高斯曲线）。</li>
</ul>
${cf('b-ch13-5-kf1d-fig','ch13-5-kalman-1d-gaussian','从一维高斯分布相乘直观理解卡尔曼滤波：(a) 将物理惯性预测的高斯分布与视觉检测观测的高斯分布相乘归一化，所得最优后验依然是高斯分布——其均值按方差反比（卡尔曼增益 K_t）向更有把握的一方倾斜，且融合后方差 σ_t² 比单独任一方都更窄更确定；(b) 卡尔曼增益在检测抖动、完全遮挡盲滑与驶出遮挡重捕三种工程场景下的自动权重切换')}
<p data-block-id="b-ch11-4-kf-1d"><strong>两份各有误差的高斯情报怎样合并才最准？</strong>概率论中的贝叶斯法则告诉我们：把两条独立的高斯概率密度曲线逐点相乘再归一化，<strong>乘出来的新曲线奇迹般地依然是一条高斯分布（上图 a 青绿色实线峰）</strong>！而且它的新中心 $x_t$ 和新方差 $\sigma_t^2$ 恰好由一个极其清爽的权重系数——<strong>卡尔曼增益（Kalman Gain）$K_t$</strong> 唯一决定：</p>
${formula('b-ch11-4-kf-scalar',H`K_t = \frac{\sigma_{\mathrm{pred}}^2}{\sigma_{\mathrm{pred}}^2 + \sigma_{\mathrm{obs}}^2} \in (0, 1),\qquad x_t = (1 - K_t)\,\hat{x}_{\mathrm{pred}} + K_t\,z_t = \hat{x}_{\mathrm{pred}} + K_t\bigl(z_t - \hat{x}_{\mathrm{pred}}\bigr),\qquad \sigma_t^2 = (1 - K_t)\,\sigma_{\mathrm{pred}}^2`)}
<p data-block-id="b-ch11-4-kf-deepsort">凝视这三个标量短式，卡尔曼滤波的全部智慧跃然纸上（对照上图 b）：① 若视觉检测器抖动剧烈（$\sigma_{\mathrm{obs}}^2 \gg \sigma_{\mathrm{pred}}^2$），则 $K_t \to 0$，滤波器<strong>高度相信物理惯性预测</strong>，自动抹平检测毛刺；② 若目标被广告牌完全遮挡（当前帧缺失观测 $z_t$），只需<strong>跳过更新步直接令 $x_t = \hat{x}_{\mathrm{pred}}$</strong>，靠速度记忆匀速穿障滑行；③ 待目标刚从遮挡物另一侧露头时，盲滑多帧积攒的预测方差已很大（$\sigma_{\mathrm{pred}}^2 \gg \sigma_{\mathrm{obs}}^2$），使 $K_t \to 1$，滤波器便<strong>一帧之内果断采信新测到的视觉位置</strong>！更妙的是，每次融合后的新方差 $\sigma_t^2 = \frac{\sigma_{\mathrm{pred}}^2\sigma_{\mathrm{obs}}^2}{\sigma_{\mathrm{pred}}^2 + \sigma_{\mathrm{obs}}^2}$ 永远严格小于单独预测或单独观测中的任何一个（青峰比蓝峰和橙峰都更窄、更有把握）。</p>
<p data-block-id="b-ch13-5-2d-lift">理解了一维标量融合，推广到二维视频画面目标跟踪只需把标量升级为向量与小矩阵：给每个目标维护一个同时包含二维位置与二维速度的四维状态向量 $\mathbf{x}_t = [x_t,\, y_t,\, v_x,\, v_y]^T$，并把标量方差 $\sigma^2$ 升级为刻画不确定度椭圆大小的 $4\times 4$ 协方差矩阵 $P_t$，在每一帧循环执行同样的<strong>“惯性预测 $\to$ 卡尔曼增益加权纠偏”</strong>两步闭环即可。</p>
${disclosure('扩展阅读：多维线性状态空间下的卡尔曼滤波完整矩阵递推方程组',H`
<p data-block-id="b-ch13-5-kf-mat-ext">在二维匀速运动模型（Constant Velocity Model，帧时间步长 $\Delta t = 1$）下，设四维状态为 $\mathbf{x}_t = [x_t, y_t, v_x, v_y]^T$，目标检测器仅观测二维位置 $\mathbf{z}_t = [x_{\mathrm{obs}}, y_{\mathrm{obs}}]^T$，状态转移矩阵 $F$ 与观测投影矩阵 $H$ 分别为：</p>
${formula('b-ch13-5-fh-mat',H`F = \begin{bmatrix} 1 & 0 & \Delta t & 0 \\ 0 & 1 & 0 & \Delta t \\ 0 & 0 & 1 & 0 \\ 0 & 0 & 0 & 1 \end{bmatrix},\qquad H = \begin{bmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \end{bmatrix}`)}
<p data-block-id="b-ch13-5-kf-mat-steps">记过程随机加减速噪声协方差为 $Q$，检测器观测噪声协方差为 $R$，每帧两步矩阵递推与一维标量式一一对应（矩阵求逆 $(H P_{t|t-1} H^T + R)^{-1}$ 正对应标量分母 $\frac{1}{\sigma_{\mathrm{pred}}^2 + \sigma_{\mathrm{obs}}^2}$）：</p>
${formula('b-ch11-4-kf-upd',H`\begin{aligned}
\text{① 预测步：}\quad &\hat{\mathbf{x}}_{t|t-1} = F\,\mathbf{x}_{t-1},\qquad P_{t|t-1} = F\,P_{t-1}\,F^T + Q \\[4pt]
\text{② 更新步：}\quad &K_t = P_{t|t-1}H^T\bigl(H P_{t|t-1} H^T + R\bigr)^{-1},\quad \mathbf{x}_t = \hat{\mathbf{x}}_{t|t-1} + K_t\bigl(\mathbf{z}_t - H\hat{\mathbf{x}}_{t|t-1}\bigr),\quad P_t = (I - K_t H)P_{t|t-1}
\end{aligned}`)}
<p data-block-id="b-ch13-5-kf-sort-note">在实际多目标跟踪器（如 SORT / DeepSORT）中，常进一步将状态扩展至 8 维 $[x, y, a, h, \dot{x}, \dot{y}, \dot{a}, \dot{h}]^T$，连同目标包围框的宽高比 $a$ 与高度 $h$ 的变化率一并纳入平滑追踪。</p>`)}
<p data-block-id="b-ch13-5-kf-lab-lead">在下方实验中调节检测器观测噪声与过程不确定度，观察卡尔曼增益的动态折中以及无观测遮挡区的速度惯性穿障能力：</p>
${lab('kalman-occlusion-lab','带噪观测与遮挡区间下的卡尔曼滤波预测—更新实验','调节检测器观测噪声 σ_obs 与运动过程噪声 σ_proc（可重新随机生成测量噪点或点击逐帧查看），观察卡尔曼增益 K_t 如何在惯性预测与带噪红叉观测之间权衡平滑，以及目标在灰色遮挡无观测区如何凭速度状态平稳滑行重捕。')}

<h2 data-block-id="b-ch13-5-deepsort-h2">2. 全书知识合龙：现代多目标跟踪框架（SORT 与 DeepSORT）</h2>
<p data-block-id="b-ch13-5-deepsort-p1">现在，我们可以把第 11-3 章的深度特征、第 11-4.2 节的二分图匈牙利算法与本节的卡尔曼滤波拼在一起，看懂工业界最主流的实时多目标跟踪（Multi-Object Tracking, MOT）架构 <strong>SORT 与 DeepSORT</strong>（Wojke 等，2017）是如何运转的：</p>
<figure data-block-id="b-ch13-5-deepsort-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 132" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="DeepSORT多目标跟踪预测、关联与更新闭环流程图">
  <defs>
    <marker id="ds-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#27477a"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="14" y="24" width="152" height="82" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.5"/>
    <text x="90" y="47" font-size="11.5" font-weight="700" fill="#176d67">① 卡尔曼预测步</text>
    <text x="90" y="67" font-size="10.0" fill="#223e37">将全部已有轨迹按速度</text>
    <text x="90" y="84" font-size="10.0" fill="#223e37">推算至第 t 帧预测框</text>

    <path d="M166,65 L190,65" fill="none" stroke="#27477a" stroke-width="1.7" marker-end="url(#ds-arr)"/>

    <rect x="192" y="24" width="176" height="82" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.5"/>
    <text x="280" y="47" font-size="11.5" font-weight="700" fill="#9c4c27">② 融合代价矩阵 Cᵢⱼ</text>
    <text x="280" y="67" font-size="10.0" fill="#473226">预测位置马氏距离 / IoU</text>
    <text x="280" y="84" font-size="10.0" fill="#473226">+ Re-ID 深度外观余弦距离</text>

    <path d="M368,65 L392,65" fill="none" stroke="#27477a" stroke-width="1.7" marker-end="url(#ds-arr)"/>

    <rect x="394" y="24" width="160" height="82" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.5"/>
    <text x="474" y="47" font-size="11.5" font-weight="700" fill="#27477a">③ 匈牙利二分图指派</text>
    <text x="474" y="67" font-size="10.0" fill="#1f3456">求解全局最优一对一匹配</text>
    <text x="474" y="84" font-size="10.0" fill="#1f3456">(参照第 11-4.2 节)</text>

    <path d="M554,65 L578,65" fill="none" stroke="#27477a" stroke-width="1.7" marker-end="url(#ds-arr)"/>

    <rect x="580" y="24" width="146" height="82" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.5"/>
    <text x="653" y="47" font-size="11.5" font-weight="700" fill="#176d67">④ 卡尔曼更新与管理</text>
    <text x="653" y="67" font-size="10.0" fill="#223e37">配对轨迹融合新观测；</text>
    <text x="653" y="84" font-size="10.0" fill="#223e37">失配轨迹惯性滑行保活</text>
  </g>
</svg>
<figcaption>DeepSORT 多目标跟踪闭环：卡尔曼运动预测、深度外观特征距离矩阵与匈牙利二分图全局指派的有机协同</figcaption>
</figure>

<h2 data-block-id="b-ch11-4-pf-h2">3. 粒子滤波（Particle Filter）：用蒙特卡洛“粒子群”化解非线性与多峰歧义</h2>
<p data-block-id="b-ch11-4-pf-p1">卡尔曼滤波虽然又快又准，却建立在两条硬性前提之上：<strong>运动与观测模型必须是线性的</strong>，且所有不确定度都服从<strong>单峰高斯分布</strong>（只能画出一个中心椭圆）。然而在真实视觉追踪中，飞舞的蝴蝶或急转弯的球员随时发生剧烈非线性机动；更棘手的是，当目标经过一个颜色外观极其相似的干扰物附近时，“目标此刻究竟在左边这一团还是右边那一团”的真实概率分布会裂变成<strong>两个山峰（双峰非高斯分布）</strong>——如果强行用一个单峰高斯均值去代表它，均值恰恰会落在两个山峰中间空无一物的空地上导致跟丢！</p>
${cf('b-ch11-4-kf-pf-fig','ch11-4-kalman-particle','卡尔曼滤波与粒子滤波运动追踪对比：(a) 卡尔曼滤波融合速度惯性预测与带噪检测，在连续遮挡期平稳预测滑行并重新捕获目标；(b) 粒子滤波通过“随机传播 → 观测似然赋权（可同时保留两个候选峰）→ 优胜劣汰重采样”应对非线性机动与相似物干扰')}
<p data-block-id="b-ch11-4-pf-p2">Isard 与 Blake（1998）引入计算机视觉的<strong>粒子滤波（Particle Filter，又称序贯蒙特卡洛方法 / Condensation 算法）</strong>给出了极具想象力的解法：<strong>既然单峰高斯公式写不出奇形怪状的概率分布，干脆直接在画面上撒出几百个带权重的随机候选框（称为“粒子” $\{(\mathbf{x}_t^{(i)}, w_t^{(i)})\}_{i=1}^{N_p}$），用粒子密集的地方代表高概率、稀疏的地方代表低概率！</strong>每一帧循环三步（对照上图 b）：</p>
<ol data-block-id="b-ch11-4-pf-steps">
  <li><strong>状态传播（Predict，惯性漂移 + 随机扩散）</strong>：把上一帧的每一个粒子 $\mathbf{x}_{t-1}^{(i)}$ 代入运动模型（支持任意非线性动力学）往前推一步，并叠加随机高斯扰动撒开搜索网；</li>
  <li><strong>观测似然赋权（Weighting，谁长得像目标谁分高）</strong>：在当前帧图像上评估每个粒子候选框与目标模板的相似度（如 HSV 颜色直方图 Bhattacharyya 相似度），更新权重 $w_t^{(i)} \propto p(\mathbf{z}_t \mid \mathbf{x}_t^{(i)})$ 并归一化使 $\sum w_t^{(i)} = 1$——遇到相似干扰物时粒子云可以<strong>同时在真目标和干扰物上维持两团高权重粒子</strong>；</li>
  <li><strong>重采样（Resampling，“优胜劣汰”防退化）</strong>：按权重概率 $w_t^{(i)}$ 有放回地重抽 $N_p$ 个等权新粒子，高分优质粒子被复制繁殖，低分背景粒子被淘汰出局；待下一帧真目标按自身运动规律与静止干扰物分开后，粒子群便重新稳稳收拢到真目标身上。</li>
</ol>

${table('b-ch11-4-kf-pf-tbl', ['对比维度', '卡尔曼滤波（Kalman Filter）', '粒子滤波（Particle Filter）'], [
  ['<strong>状态分布表示</strong>', '参数化<strong>单峰高斯分布</strong>（仅维护均值向量 $\\mathbf{x}_t$ 与协方差矩阵 $P_t$）', '非参数化<strong>蒙特卡洛加权粒子群</strong> $\\{(\\mathbf{x}_t^{(i)}, w_t^{(i)})\\}_{i=1}^{N_p}$，可表达<strong>任意多峰非高斯分布</strong>'],
  ['<strong>运动与观测模型</strong>', '标准版要求<strong>线性模型 + 高斯白噪声</strong>（温和非线性可用扩展 EKF / 无迹 UKF）', '支持<strong>任意高度非线性动力学与非高斯似然函数</strong>（如直方图相似度）'],
  ['<strong>单帧计算开销</strong>', '极低（仅 $4\\times 4$ 或 $6\\times 6$ 小矩阵乘法，单帧微秒级，可同时追上百个目标）', '较高（与粒子数 $N_p = 200 \\sim 1000$ 成正比，每个粒子均需评估候选框特征）'],
  ['<strong>典型视觉场景</strong>', '多目标框实时平滑与遮挡预测（如自动驾驶车辆/行人追踪 SORT、DeepSORT）', '复杂杂波背景、相似物交错遮挡或剧烈机动下的鲁棒单目标追踪']
])}

${codeExample('b-ch11-4-kf-pf-code', {
  title: '二维匀速卡尔曼滤波（含遮挡滑行）与蒙特卡洛粒子滤波追踪演示',
  matlab: {
    filename: 'kalman_and_particle_demo.m',
    env: '纯基础 MATLAB 即可直接运行（Computer Vision Toolbox 另提供封装类 vision.KalmanFilter 与 trackingPF）。',
    key: H`% 卡尔曼滤波每帧两步闭环：1. 惯性预测 x = F*x, P = F*P*F' + Q；2. 若未遮挡则算增益 K 融合观测 z
x_pred = F * x;  P_pred = F * P * F' + Q;
if ~isnan(z(1))                              % 若当前帧有检测观测（未被遮挡）
    K = P_pred * H' / (H * P_pred * H' + R); % 卡尔曼增益
    x = x_pred + K * (z - H * x_pred);       % 状态纠偏更新
    P = (eye(4) - K * H) * P_pred;
end`,
    full: H`clear; clc; close all;
rng(7);
T = 22; dt = 1.0;
F = [1 0 dt 0; 0 1 0 dt; 0 0 1 0; 0 0 0 1];
H = [1 0 0 0; 0 1 0 0];
Q = diag([0.05, 0.05, 0.04, 0.04]);
R = 1.2^2 * eye(2);

t_vec = 1:T;
gt = [2 + 1.5 * t_vec; 2 + 3.2 * sin(0.16 * t_vec) + 0.35 * t_vec];
obs = gt + 1.2 * randn(2, T);
obs(:, 11:13) = NaN;

x = [obs(:,1); 1.5; 0.8]; P = eye(4) * 2;
est = zeros(2, T);
for k = 1:T
    xp = F * x; Pp = F * P * F' + Q;
    if ~isnan(obs(1, k))
        K = Pp * H' / (H * Pp * H' + R);
        x = xp + K * (obs(:, k) - H * xp);
        P = (eye(4) - K * H) * Pp;
    else
        x = xp; P = Pp;
    end
    est(:, k) = x(1:2);
end

figure('Color', 'w'); hold on; grid on;
plot(gt(1,:),  gt(2,:),  'k--', 'LineWidth', 1.8, 'DisplayName', '真实轨迹');
plot(obs(1,:), obs(2,:), 'rx',  'MarkerSize', 8, 'LineWidth', 1.5, 'DisplayName', '带噪检测 (11~13帧遮挡缺失)');
plot(est(1,:), est(2,:), 'b-o', 'LineWidth', 2.0, 'MarkerSize', 4.5, 'DisplayName', '卡尔曼滤波估计轨迹');
legend('Location', 'northwest'); xlabel('x'); ylabel('y');
title('二维匀速卡尔曼滤波轨迹平滑与遮挡抗丢演示');`
  },
  python: {
    filename: 'kalman_and_particle_demo.py',
    env: '依赖 numpy, matplotlib：pip install numpy matplotlib',
    key: H`# --- 卡尔曼滤波：预测 + 遮挡判断更新 ---
xp, Pp = F @ x, F @ P @ F.T + Q
if obs is not None:                                  # 有观测时按卡尔曼增益融合，遮挡时直接取 xp
    K = Pp @ H.T @ np.linalg.inv(H @ Pp @ H.T + R)
    x, P = xp + K @ (obs - H @ xp), (np.eye(4) - K @ H) @ Pp
# --- 粒子滤波：传播 -> 似然赋权 -> 按权重概率重采样 ---
particles += velocity + rng.normal(0, sigma_mot, particles.shape)
weights = np.exp(-0.5 * np.sum((particles - obs)**2, axis=1) / sigma_obs**2); weights /= weights.sum()
particles = particles[rng.choice(Np, size=Np, p=weights)]`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

rng = np.random.default_rng(7)
T, dt = 24, 1.0
t_arr = np.arange(T)
gt = np.column_stack([2.0 + 1.5 * t_arr, 2.0 + 3.2 * np.sin(0.16 * t_arr) + 0.35 * t_arr])
obs = gt + rng.normal(0, 1.15, gt.shape)
occluded = {11, 12, 13}

F = np.array([[1, 0, dt, 0], [0, 1, 0, dt], [0, 0, 1, 0], [0, 0, 0, 1]], float)
H = np.array([[1, 0, 0, 0], [0, 1, 0, 0]], float)
Q = np.diag([0.05, 0.05, 0.05, 0.05])
R = (1.15 ** 2) * np.eye(2)
x = np.array([obs[0, 0], obs[0, 1], 1.5, 0.8])
P = np.eye(4) * 2.0
kf_est = []
for k in range(T):
    xp, Pp = F @ x, F @ P @ F.T + Q
    if k not in occluded:
        K = Pp @ H.T @ np.linalg.inv(H @ Pp @ H.T + R)
        x = xp + K @ (obs[k] - H @ xp)
        P = (np.eye(4) - K @ H) @ Pp
    else:
        x, P = xp, Pp
    kf_est.append(x[:2].copy())
kf_est = np.array(kf_est)

Np = 300
particles = np.column_stack([
    obs[0, 0] + rng.normal(0, 1.0, Np), obs[0, 1] + rng.normal(0, 1.0, Np),
    1.5 + rng.normal(0, 0.4, Np),       0.8 + rng.normal(0, 0.4, Np),
])
pf_est = []
for k in range(T):
    if k > 0:
        particles[:, :2] += particles[:, 2:] * dt + rng.normal(0, 0.35, (Np, 2))
        particles[:, 2:] += rng.normal(0, 0.18, (Np, 2))
    if k not in occluded:
        d2 = np.sum((particles[:, :2] - obs[k]) ** 2, axis=1)
        w = np.exp(-0.5 * d2 / (1.3 ** 2)) + 1e-12
        w /= w.sum()
        pf_est.append(np.average(particles[:, :2], axis=0, weights=w))
        idx = rng.choice(Np, size=Np, p=w)
        particles = particles[idx]
    else:
        pf_est.append(particles[:, :2].mean(axis=0))
pf_est = np.array(pf_est)

vis_idx = [k for k in range(T) if k not in occluded]
plt.figure(figsize=(8.6, 4.2))
plt.plot(gt[:, 0], gt[:, 1], 'k--', lw=1.8, label='真实运动轨迹')
plt.scatter(obs[vis_idx, 0], obs[vis_idx, 1], c='#d84b37', marker='x', s=55, label='带噪观测 (11~13帧遮挡)')
plt.plot(kf_est[:, 0], kf_est[:, 1], 'o-', color='#176d67', lw=2.0, ms=4, label='卡尔曼滤波轨迹')
plt.plot(pf_est[:, 0], pf_est[:, 1], 's-', color='#365c96', lw=1.6, ms=3.5, alpha=0.85, label='粒子滤波期望轨迹')
plt.axvspan(gt[10, 0] + 0.6, gt[13, 0] + 0.6, color='gray', alpha=0.15, label='遮挡无观测区间')
plt.legend(); plt.title('卡尔曼滤波与粒子滤波在带噪与遮挡场景下的运动追踪'); plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch11-4-3-review')}
${quiz('kalman-vs-particle-quiz',H`对比视觉追踪中的卡尔曼滤波（Kalman Filter）与粒子滤波（Particle Filter），下列说法错误的是：`,['当目标被障碍物短暂完全遮挡导致当前帧缺失检测观测时，卡尔曼滤波仍可利用状态向量中的速度分量执行预测步，维持轨迹惯性滑行','在一维高斯情形下，若检测器观测噪声方差远大于运动预测方差，卡尔曼增益 K_t 会趋近于 0，滤波器更信任运动惯性预测','标准卡尔曼滤波能够同时维护多个互不相连的高概率峰值，因此比粒子滤波更擅长处理两个外观相同的目标交错遮挡时的多峰非高斯分布'],2,H`标准卡尔曼滤波假设后验状态始终服从<strong>单峰高斯分布</strong>（仅由单个均值和协方差椭圆刻画），无法同时表达“既可能在位置 A 又可能在位置 B”的双峰/多峰分布；而粒子滤波用大量离散加权粒子采样近似后验密度，天然能够维持多峰非高斯分布直至歧义消除。`)}
`));
