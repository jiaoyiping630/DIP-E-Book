/* 第 12 章：相机模型与立体视觉基础 */
'use strict';

cp('12','0','ch12-intro','相机模型与立体视觉基础导读','针孔成像与透镜畸变 · 齐次投影矩阵标定 · 平面单应与图像拼接 · 双目对极几何、SfM* 与深度三维视觉*',reading(H`
<p data-block-id="b-ch12-intro-lead">前面十一章处理的始终是已经拍好的二维像素矩阵 $I(u,v)$；但在机器人导航、自动驾驶测距、增强现实（AR）与无人机航拍建模中，我们必须追问一个跨越维度的核心问题：<strong>真实三维世界里的一个空间点 $\mathbf{P}_W = (X_W, Y_W, Z_W)^T$，究竟遵循怎样的几何规律投射到二维像素平面 $(u,v)$ 上？反过来，单张二维照片把深度信息压缩丢失之后，计算机又如何凭借同一场景的两张或多张不同视角照片，乃至结合现代深度学习几何先验，重新恢复出三维空间深度与表面朝向结构？</strong>本章正是围绕“三维 $\to$ 二维正向成像建模”与“二维 $\to$ 三维逆向立体恢复及深度几何感知”展开：</p>

<figure data-block-id="b-ch12-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 750 208" style="width:100%;max-width:740px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第12章相机模型与立体视觉基础脉络图">
  <defs>
    <marker id="ch12-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="ch12-arro" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#a8592e"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Top row: Forward imaging & calibration -->
    <rect x="16" y="16" width="222" height="78" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="127" y="39" font-size="12.2" font-weight="700" fill="#176d67">12.1 针孔相机模型与透镜畸变</text>
    <text x="127" y="59" font-size="10.4" fill="#223e37">世界 → 相机 → 物理像面 → 像素</text>
    <text x="127" y="77" font-size="10.1" fill="#466960">外参 [R|t] · 内参 K · 径向/切向畸变</text>

    <path d="M238,55 L262,55" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#ch12-arr)"/>

    <rect x="264" y="16" width="222" height="78" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="375" y="39" font-size="12.2" font-weight="700" fill="#176d67">12.2 齐次坐标与相机标定</text>
    <text x="375" y="59" font-size="10.4" fill="#223e37">3×4 投影矩阵 M = K[R|t] (11 自由度)</text>
    <text x="375" y="77" font-size="10.1" fill="#466960">至少 6 点 DLT 求解 · 张正友平面标定*</text>

    <path d="M486,55 L510,55" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#ch12-arr)"/>

    <rect x="512" y="16" width="222" height="78" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="623" y="39" font-size="12.2" font-weight="700" fill="#9c4c27">12.3 平面单应矩阵与图像拼接</text>
    <text x="623" y="59" font-size="10.4" fill="#473226">共面退化 3×3 单应 H (8 自由度 / 4 点)</text>
    <text x="623" y="77" font-size="10.1" fill="#6f5344">透视矫正 · SIFT + RANSAC 全景拼接</text>

    <!-- Bottom row: Two-view, Multi-view SfM & Deep 3D Vision -->
    <rect x="16" y="114" width="236" height="78" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="134" y="137" font-size="12.0" font-weight="700" fill="#27477a">12.4 双目三角化与对极几何</text>
    <text x="134" y="157" font-size="10.2" fill="#1f3456">双目视差 Z = fB/d · 极线约束降维</text>
    <text x="134" y="175" font-size="10.0" fill="#3a5278">本质矩阵 E · 基础矩阵 F 与八点法</text>

    <path d="M252,153 L274,153" fill="none" stroke="#a8592e" stroke-width="1.7" marker-end="url(#ch12-arro)"/>

    <rect x="276" y="114" width="214" height="78" rx="7" fill="#f7f5ee" stroke="#7a6f48" stroke-width="1.6"/>
    <text x="383" y="137" font-size="12.0" font-weight="700" fill="#574d2c">12.5 运动恢复结构 (SfM) *</text>
    <text x="383" y="157" font-size="10.2" fill="#3d3722">E 分解四解正深度检验 · 尺度不确定性</text>
    <text x="383" y="175" font-size="10.0" fill="#5c5334">增量式 PnP 注册 · 光束法平差 BA</text>

    <path d="M490,153 L512,153" fill="none" stroke="#a8592e" stroke-width="1.7" marker-end="url(#ch12-arro)"/>

    <rect x="514" y="114" width="220" height="78" rx="7" fill="#f5eef8" stroke="#76448a" stroke-width="1.6"/>
    <text x="624" y="137" font-size="11.8" font-weight="700" fill="#5b2c6f">12.6 深度学习与立体视觉 *</text>
    <text x="624" y="157" font-size="10.2" fill="#3b1f47">双目代价体 / 单目深度估计大模型</text>
    <text x="624" y="175" font-size="10.0" fill="#5b3b69">表面法线估计 · 免标定三维点图进展</text>
  </g>
</svg>
<figcaption>第 12 章知识体系：上排建立三维世界到二维图像的投影、标定与平面透视变换；下排从双目对极几何与多视角 SfM 递进至现代深度学习三维几何感知</figcaption>
</figure>

<h2 data-block-id="b-ch12-intro-story">全章六节的递进脉络</h2>
<p data-block-id="b-ch12-intro-p1"><a href="#pinhole-camera-distortion">12.1 节（针孔相机模型与透镜畸变）</a>从物理光学源头出发，顺着“世界坐标系 $\to$ 相机坐标系 $\to$ 图像物理坐标系 $\to$ 图像像素坐标系”四级台阶推导出外参 $(R,\mathbf{t})$ 与内参矩阵 $K$，再解释为什么真实相机必须用透镜替代纯小孔以及如何校正随之产生的桶形、枕形与切向畸变。<a href="#camera-calibration">12.2 节（齐次坐标、投影矩阵与相机标定）</a>引入齐次坐标将平移加法与透视除法统一为 $3\times 4$ 线性投影矩阵 $M = K[R\mid\mathbf{t}]$，从 **11 个自由度**出发证明直接线性变换（DLT）标定为何**至少需要 6 对非共面测量点**，并介绍工业界通用的张正友平面棋盘格标定思想。</p>
<p data-block-id="b-ch12-intro-p2"><a href="#homography-stitching">12.3 节（平面单应矩阵与图像拼接）</a>考察空间点全部落在同一平面（$Z_W=0$）或相机纯旋转的重要特例——此时投影退化为 **8 自由度**的 $3\times 3$ **单应矩阵 $H$**（4 对点即可求解），直接串联第 11 章的 SIFT 特征匹配与 RANSAC 外点剔除完成宽幅全景图像拼接。<a href="#epipolar-geometry">12.4 节（双目三角化与对极几何）</a>正式迈入一般非共面三维场景：先讲已知相机位姿下的双目视差测距与三角化，再揭示未知对应点时左图一点如何把右图匹配范围约束在唯一一条**极线**上，严谨导出**本质矩阵 $E$** 与**基础矩阵 $F$**。<a href="#sfm-deep-3d">12.5 节（运动恢复结构 SfM *）</a>串联多视图相机位姿自标定、增量式点云重建与光束法平差；最后，<a href="#deep-stereo-vision">12.6 节（深度学习在立体视觉中的应用 *）</a>系统介绍双目/单目深度估计、表面法线估计、与跨帧光流估计的内在关联以及近期端到端三维视觉基础模型的重要进展。</p>

<h2 data-block-id="b-ch12-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch12-goal-1">掌握针孔相机四大坐标系的几何含义与转换公式，能辨识合法三维旋转矩阵（$R^TR=I,\;\det R=+1$），能给定内参 $(f_x,f_y,c_x,c_y)$ 与三维点坐标手算投影像素位置，理解透镜径向畸变与切向畸变的成因。</li>
  <li data-block-id="b-ch12-goal-2">理解齐次坐标线性化透视投影的作用，掌握 $3\times 4$ 投影矩阵 $M$（11 自由度，至少 6 对非共面点）与 $3\times 3$ 平面单应矩阵 $H$（8 自由度，至少 4 对无三点共线点）的自由度分析及全景拼接流程。</li>
  <li data-block-id="b-ch12-goal-3">掌握平行双目视差深度公式 $Z = fB/d$，深刻理解对极几何中极点、极平面与极线约束的降维物理意义，掌握本质矩阵 $E = [\mathbf{t}]_\times R$ 与基础矩阵 $F = K_2^{-T}EK_1^{-1}$ 的关系及非对称不可互换性。</li>
</ul>

<h2 data-block-id="b-ch12-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch12-qp-list">
  <li><strong>四大坐标系与内外参分工</strong>：<strong>外参 $[R\mid\mathbf{t}]$</strong>（6 自由度，其中旋转矩阵须满足 $R^TR=I$ 且 $\det R = +1$）描述世界坐标系到相机坐标系的刚体运动；相似三角形投影 $x = f X_C/Z_C$ 产生“近大远小”（$Z_C=1$ 平面称<strong>归一化平面</strong>）；<strong>内参矩阵 $K$</strong>（含等效像素焦距 $f_x,f_y$ 与主点 $c_x,c_y$）完成物理毫米到像素行列的缩放平移。<a class="qp-ref" href="#pinhole-camera-distortion">12.1 节</a></li>
  <li><strong>透镜必要性与两类畸变</strong>：纯针孔面临“孔大失焦模糊、孔小进光微弱（散粒噪声显著）且触发衍射”的矛盾，故需透镜聚光；球面透镜放大率随离轴半径变化产生<strong>径向畸变</strong>（桶形 $k_1\lt 0$、枕形 $k_1\gt 0$），镜片与传感器不平行产生<strong>切向畸变</strong>。<a class="qp-ref" href="#pinhole-camera-distortion">12.1 节</a></li>
  <li><strong>投影矩阵标定与平面单应矩阵</strong>：$3\times 4$ 投影矩阵 $M = K[R\mid\mathbf{t}]$ 因齐次尺度等价具有 <strong>$11$ 个自由度</strong>，每对三维—二维点提供 $2$ 个方程，常规 DLT 标定<strong>至少需 $6$ 对非共面测量点</strong>；当物点共面（$Z_W=0$）或相机纯旋转时退化为 $3\times 3$ <strong>单应矩阵 $H$</strong>（<strong>$8$ 自由度，至少需 $4$ 对不三点共线的匹配点</strong>，与 RANSAC 联用实现全景拼接）。<a class="qp-ref" href="#camera-calibration">12.2 节</a><a class="qp-ref" href="#homography-stitching">12.3 节</a></li>
  <li><strong>双目视差、对极几何与 $E/F$ 矩阵</strong>：平行双目深度 $Z = fB/d$ 与视差成反比；对极约束将左图一点在右图中的同名点搜索范围从二维全图压缩到一维<strong>极线</strong>（所有极线必交于<strong>极点</strong>）；归一化坐标满足 $\mathbf{p}_2^T E \mathbf{p}_1 = 0$（$E=[\mathbf{t}]_\times R$），像素齐次坐标满足 $\tilde{\mathbf{u}}_2^T F \tilde{\mathbf{u}}_1 = 0$（$F = K_2^{-T}EK_1^{-1}$，线性八点法求解；<strong>注意 $F$ 一般不对称，$\tilde{\mathbf{u}}_1$ 与 $\tilde{\mathbf{u}}_2$ 不可随意互换位置</strong>）。<a class="qp-ref" href="#epipolar-geometry">12.4 节</a></li>
  <li><strong>SfM 位姿分解、尺度不确定性与深度学习三维几何感知</strong>：由本质矩阵 $E$ 分解 $(R,\mathbf{t})$ 会得到 $4$ 组候选解，须用空间点同时位于两相机正前方的<strong>正深度检验</strong>筛出唯一真解，且纯单目多视图 SfM 存在全局尺度不确定性；现代深度学习通过双目 3D 代价体匹配、大规模单目相对/公制<strong>深度估计</strong>（如 Depth Anything）与像素级单位<strong>表面法线估计</strong>，突破了无纹理区匹配与单视图几何欠定的经典瓶颈。<a class="qp-ref" href="#sfm-deep-3d">12.5 节</a><a class="qp-ref" href="#deep-stereo-vision">12.6 节</a></li>
</ul>
`));

cp('12','1','pinhole-camera-distortion','针孔相机模型与透镜畸变','四大坐标系变换链 · 外参旋转平移与内参矩阵 K · 薄透镜聚光与径向/切向畸变',reading(H`
<p data-block-id="b-ch12-1-hook">假如把一块感光传感器直接暴露在阳光明媚的桌面上，不加任何外壳和挡板，能拍出桌上的苹果吗？显然不能——传感器上的每一个像素都会同时接收到苹果、墙壁、窗户等所有方向射来的光线，整张图只会混成一片均匀亮雾。要想成清晰的像，最古老也最深刻的办法是在暗箱前壁扎一个极小的针孔：苹果顶端射出的光束只有唯一一条直线能穿过针孔打在后壁特定位置，物点与像点由此建立起严格的几何映射。<strong>针孔相机模型（Pinhole Camera Model）</strong>正是整个计算机视觉三维几何的基石。</p>

<h2 data-block-id="b-ch12-1-coords-h2">1. 从三维世界到二维像素：四大坐标系接力变换</h2>
<p data-block-id="b-ch12-1-coords-lead">如真实暗箱那样把像平面放在针孔（光心 $O_C$）后方距离 $f$（焦距）处时，相似三角形会给出带负号的倒立实像 $(x' = -f X_C / Z_C)$。为了在数学推导中省去繁琐的翻转负号，计算机视觉统一将<strong>等效虚拟像平面</strong>画在光心正前方 $Z_C = f$ 处（与传感器读出时自动扶正后的正立画面完全一致，见下图 a）。对照下图的几何关系，一个三维空间点从真实世界落入二维像素数组 $(u,v)$，依次经历<strong>四个坐标系、三级几何变换</strong>：</p>
${cf('b-ch12-1-coords-fig','ch12-1-pinhole-four-coords','针孔相机成像几何与四大坐标系接力映射：(a) 三维空间物点由①世界坐标系经外参刚体变换 [R | t] 进入以光心 O_C 为原点的②相机坐标系，再沿视线按相似三角形投射至 Z_C = f 的③图像物理平面 (x, y)；(b) 以主点 (c_x, c_y) 为偏移并除以像素物理尺寸换算为左上角起点的④离散像素网格坐标 (u, v)')}

<ol data-block-id="b-ch12-1-coord-steps">
  <li><strong>世界坐标系 $(X_W, Y_W, Z_W) \longrightarrow$ 相机坐标系 $(X_C, Y_C, Z_C)$（刚体变换 / 外参）</strong>：世界坐标系是我们为场景设定的全局基准（如房间墙角），相机坐标系则以<strong>相机光心 $O_C$ 为原点、光轴朝前为 $+Z_C$ 轴</strong>（向右为 $+X_C$，向下为 $+Y_C$）。随着相机在空间中移动和转动，两坐标系之间满足三维刚体变换：
  ${formula('b-ch12-1-extrinsic-eq',H`\begin{bmatrix} X_C \\ Y_C \\ Z_C \end{bmatrix} = R \begin{bmatrix} X_W \\ Y_W \\ Z_W \end{bmatrix} + \mathbf{t}`)}
  其中 $3\times 1$ 平移向量 $\mathbf{t}$ 与 $3\times 3$ 旋转矩阵 $R$（各含 3 个独立角度/位移，合计 6 个自由度）描述了相机相对于世界的位姿，统称为<strong>相机外参（Extrinsics）</strong>。注意并非任意 $3\times 3$ 矩阵都能充当旋转矩阵：合法的三维旋转必须保持向量长度与夹角不变（正交性 $R^T R = I$），且保持右手坐标系手性不翻转（行列式 $\det(R) = +1$；若 $\det(R) = -1$ 则混入了镜面反射）。</li>

  <li><strong>相机坐标系 $(X_C, Y_C, Z_C) \longrightarrow$ 图像物理坐标系 $(x, y)$（相似三角形透视投影）</strong>：空间点 $(X_C, Y_C, Z_C)$ 与光心连线穿过前方 $Z_C = f$ 的虚拟像平面（单位：毫米 mm），由直角相似三角形直接写出：
  ${formula('b-ch12-1-persp-eq',H`x = f\,\frac{X_C}{Z_C},\qquad y = f\,\frac{Y_C}{Z_C}`)}
  这一步除以深度 $Z_C$ 的非线性运算正是<strong>“近大远小”透视现象</strong>的数学本质（同一把 $1\text{ m}$ 长的尺子，放在 $Z_C = 2\text{ m}$ 处成像宽度是放在 $Z_C = 4\text{ m}$ 处的两倍！）。工程推导中还常令 $f = 1$，把点先投到 $Z_C = 1$ 的平面 $(X_C/Z_C,\; Y_C/Z_C, 1)^T$ 上，称为<strong>归一化成像平面（Normalized Image Plane）</strong>。</li>

  <li><strong>图像物理坐标系 $(x, y) \longrightarrow$ 图像像素坐标系 $(u, v)$（离散网格缩放与主点偏移 / 内参）</strong>：物理像面原点在光轴与像面交点（称为<strong>主点 Principal Point</strong>），单位是毫米；而数字图像的像素坐标 $(u,v)$ 原点在<strong>左上角</strong>，单位是“格”。设单个感光像素在水平与垂直方向上的物理宽度和高度分别为 $d_x, d_y$（mm/pixel），主点在像素网格中的坐标为 $(c_x, c_y)$，则 $u = \frac{x}{d_x} + c_x,\; v = \frac{y}{d_y} + c_y$。记等效像素焦距 $f_x = f / d_x,\; f_y = f / d_y$，用矩阵形式一并写出：
  ${formula('b-ch12-1-intrinsic-eq',H`Z_C \begin{bmatrix} u \\ v \\ 1 \end{bmatrix} = \underbrace{\begin{bmatrix} f_x & 0 & c_x \\ 0 & f_y & c_y \\ 0 & 0 & 1 \end{bmatrix}}_{K\text{（内参矩阵）}} \begin{bmatrix} X_C \\ Y_C \\ Z_C \end{bmatrix},\qquad \text{即}\quad \begin{cases} u = f_x \dfrac{X_C}{Z_C} + c_x \\[6pt] v = f_y \dfrac{Y_C}{Z_C} + c_y \end{cases}`)}
  矩阵 $K$ 中的 $(f_x, f_y, c_x, c_y)$ 在相机出厂装配固定后便不再随拍摄位置改变，统称为<strong>相机内参（Intrinsics）</strong>。</li>
</ol>

<p data-block-id="b-ch12-1-hand-calc"><strong>一分钟手算检验</strong>：设某相机内参为 $f_x = 518,\; f_y = 519,\; c_x = 325.5,\; c_y = 253.5$，相机坐标系下有一物点 $\mathbf{P}_C = (-1.2,\; -1.0,\; 2.5)^T$（单位：m），它会落在哪个像素？直接代入上式：$u = 518 \times (-1.2 / 2.5) + 325.5 = -248.64 + 325.5 = \mathbf{76.86}$，$v = 519 \times (-1.0 / 2.5) + 253.5 = -207.60 + 253.5 = \mathbf{45.90}$，四舍五入即落在图像左上方第 $(77, 46)$ 号像素处。在下方实验中调节像素焦距、相机物距与偏航旋转角，直观观察三维视锥体与右侧二维像素画面的联动规律：</p>
${lab('pinhole-projection-lab','三维针孔相机内外参联动投影实验','调节等效焦距 f（内参变焦）、主点偏移 cₓ 以及相机距离 t_z、偏航角 yaw（外参位姿），对照观察左侧三维相机视锥与右侧二维像素成像平面的变化。')}

<h2 data-block-id="b-ch12-1-lens-h2">2. 为什么真实相机必须用透镜？径向畸变与切向畸变</h2>
<p data-block-id="b-ch12-1-lens-why">既然纯针孔没有镜片畸变且景深无限，为什么手机和单反相机还要装上厚厚一摞光学透镜？原因在于纯针孔存在着一道无法调和的物理死结：</p>
<ul data-block-id="b-ch12-1-pinhole-dilemma">
  <li><strong>若把针孔开大</strong>：同一个物点发出的粗光束穿过圆孔后在像面上散成一片圆斑（弥散圆），整幅画面严重失焦模糊；</li>
  <li><strong>若把针孔缩到极小</strong>：一方面如 <a href="#sampling">第 2.1 节</a>所述会触发光的波动<strong>衍射极限</strong>（艾里斑反而变大）；另一方面单位时间穿孔而过的光子寥寥无几，传感器信噪比急剧恶化（受随机到达的<strong>光子散粒噪声</strong>与热暗电流淹没），拍一张清晰照片需要长达数秒乃至数分钟的曝光！</li>
</ul>
<p data-block-id="b-ch12-1-distortion-p1"><strong>凸透镜</strong>通过折射将物点发出的整束宽锥面光线重新汇聚到焦平面同一点上（下图 a），在短曝光下即可获得充足光通量。然而天下没有免费的午餐——球面透镜边缘与中心的折射放大率难以做到绝对一致，且多片镜组安装难免存在微小倾斜，由此引入两类经典的几何<strong>镜头畸变（Lens Distortion）</strong>（设归一化平面上的理想无畸变坐标为 $(x,y)$，离光轴中心的径向距离平方为 $r^2 = x^2 + y^2$）：</p>
${cf('b-ch12-1-dist-fig','ch12-1-lens-distortion-quad','薄透镜聚光原理与镜头几何畸变网格对照：(a) 薄透镜汇聚宽光束克服针孔进光量瓶颈；(b) 无畸变理想网格；(c) 桶形径向畸变 (k₁ < 0，广角镜头常见)；(d) 枕形径向畸变 (k₁ > 0) 叠加切向偏心畸变')}
<ol data-block-id="b-ch12-1-dist-types">
  <li><strong>径向畸变（Radial Distortion）</strong>：由透镜球面形状引起，畸变量关于主点中心旋转对称，仅取决于半径 $r$。当离中心越远放大率越小时，外围直线向外鼓出呈木桶状，称为<strong>桶形畸变（Barrel Distortion，$k_1 \lt 0$，常见于广角与运动相机）</strong>；反之离中心越远放大率越大时，四角向外拉扯向内收腰，称为<strong>枕形畸变（Pincushion Distortion，$k_1 \gt 0$，常见于长焦镜头）</strong>。由于径向对称，泰勒展开只含 $r$ 的偶次幂：
  ${formula('b-ch12-1-radial-eq',H`x_{\mathrm{radial}} = x\bigl(1 + k_1 r^2 + k_2 r^4 + k_3 r^6\bigr),\qquad y_{\mathrm{radial}} = y\bigl(1 + k_1 r^2 + k_2 r^4 + k_3 r^6\bigr)`)}</li>
  <li><strong>切向畸变（Tangential Distortion）</strong>：源于透镜平面与 CMOS 传感器平面在装配时未严格平行（存在微小偏心倾角），常用双参数 $(p_1, p_2)$ 建模。将径向与切向两项合并，即得 OpenCV 与 MATLAB 相机标定通用的五参数（$(k_1, k_2, p_1, p_2, k_3)$）Brown–Conrady 畸变模型：
  ${formula('b-ch12-1-brown-eq',H`\begin{cases} x_{\mathrm{dist}} = x(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + 2p_1 xy + p_2(r^2 + 2x^2) \\[4pt] y_{\mathrm{dist}} = y(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + p_1(r^2 + 2y^2) + 2p_2 xy \end{cases}`)}</li>
</ol>
<p data-block-id="b-ch12-1-undistort-note">标定出内参 $K$ 与畸变系数后，<strong>图像去畸变（Undistortion）</strong>采用反向插值法：遍历目标无畸变新图的每个理想像素 $(u,v)$，先乘 $K^{-1}$ 换算到归一化坐标 $(x,y)$，代入上式算出它在原始畸变老图中的真实落点 $(u_{\mathrm{dist}}, v_{\mathrm{dist}})$，再用双线性插值取回像素灰度，即可将弯曲的门框与地平线恢复笔直。</p>

${disclosure('延伸：单目、双目、RGB-D 深度相机与超广角鱼眼相机',H`
<ul data-block-id="b-ch12-1-camtypes">
  <li><strong>单目相机（Monocular）</strong>：结构最紧凑、成本最低，但单张图像把射线 $\overrightarrow{O_C P}$ 上不同深度的点全部投向同一像素，天然丢失绝对物理深度；</li>
  <li><strong>双目立体相机（Binocular Stereo）</strong>：模仿人类双眼并排固定两台标定好的相机，通过左右视图同名点的像素视差三角化测算深度（详见 <a href="#epipolar-geometry">12.4 节</a>），室外强光下稳定，但在纯白墙面等弱纹理区匹配困难；</li>
  <li><strong>主动式深度相机（RGB-D Camera）</strong>：自带红外光源直接测量深度图——<strong>结构光（Structured Light）</strong>向物体投射已知编码散斑图案并根据图案形变反推深度（近距精度高，易受室外烈日红外干扰）；<strong>飞行时间（ToF, Time-of-Flight）</strong>发射调制红外光脉冲并测量反射往返相位差换算距离 $d = c\Delta t / 2$（响应快，不受表面弱纹理限制）；</li>
  <li><strong>鱼眼相机（Fisheye Camera）与环视展开</strong>：主动利用极端桶形折射规律（如等距投影 $r = f\theta$）将接近 $180^\circ$ 半球视野压缩进圆盘图像；车载 $360^\circ$ 全景泊车影像正是将车身四周 4 颗鱼眼相机的画面先去畸变，再投影贴合到三维虚拟“碗状模型（Bowl Model）”上俯视渲染而成。</li>
</ul>
`,'b-ch12-1-camtypes-disc')}

${reviewHeading('b-ch12-1-review')}
${quiz('rotation-matrix-valid-quiz',H`在针孔相机外参变换 $\mathbf{P}_C = R\mathbf{P}_W + \mathbf{t}$ 中，下列四个 $3\times 3$ 矩阵中哪一个是合法的三维刚体旋转矩阵 $R$？`,[
  H`$\begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & 0 & -1 \end{bmatrix}$`,
  H`$\begin{bmatrix} 0.6 & -0.8 & 0 \\ 0.8 & 0.6 & 0 \\ 0 & 0 & 1 \end{bmatrix}$`,
  H`$\begin{bmatrix} 2 & 0 & 0 \\ 0 & 2 & 0 \\ 0 & 0 & 2 \end{bmatrix}$`,
  H`$\begin{bmatrix} 1 & 1 & 0 \\ 0 & 1 & 0 \\ 0 & 0 & 1 \end{bmatrix}$`
],1,H`合法的三维旋转矩阵必须同时满足<strong>正交性 $R^T R = I$</strong>（各列为单位向量且两两正交）与<strong>行列式 $\det(R) = +1$</strong>（保持右手系不翻转）。选项 A 虽然正交但 $\det = -1$（属于镜面反射而非刚体旋转）；选项 C 为缩放矩阵（$\det = 8$）；选项 D 为剪切矩阵（列不垂直）；唯有选项 B 绕 $Z$ 轴旋转（$0.6^2+0.8^2=1,\;\det = 0.36 - (-0.64) = +1$）完全合法。`)}
`));

cp('12','2','camera-calibration','齐次坐标、投影矩阵与相机标定','齐次坐标线性化 · 3×4 投影矩阵 M 的 11 自由度 · 6 点直接线性变换（DLT）与张正友平面标定*',reading(H`
<p data-block-id="b-ch12-2-hook">上一节我们已经写出了从世界坐标到像素坐标的正向成像公式，但在实际工程中拿到一台新相机时，它的精确焦距 $f_x, f_y$、主点 $(c_x, c_y)$ 以及拍摄时的外参 $(R, \mathbf{t})$ 全都是未知数。<strong>相机标定（Camera Calibration）</strong>的任务正好反过来：在场景中摆放一个已知三维尺寸的参照物（标定靶），根据测量到的若干组“三维空间坐标 $\leftrightarrow$ 二维图像像素坐标”对应点对，反向解算出相机的内外参数。</p>

<h2 data-block-id="b-ch12-2-homo-h2">1. 齐次坐标与 $3\times 4$ 相机投影矩阵 $M$</h2>
<p data-block-id="b-ch12-2-homo-p1">直接联立上一节的欧氏坐标公式会遇到一个代数障碍：外参平移 $\mathbf{P}_C = R\mathbf{P}_W + \mathbf{t}$ 是向量<strong>加法</strong>，透视投影 $x = f X_C / Z_C$ 又是非线性<strong>除法</strong>，无法写成一个清爽的矩阵连乘式。解决这一难题的经典工具是射影几何中的<strong>齐次坐标（Homogeneous Coordinates）</strong>——在普通二维或三维坐标末尾添上一个非零尺度分量：</p>
<ul data-block-id="b-ch12-2-homo-rules">
  <li>二维像素点 $(u, v)^T$ 表示为三维齐次向量 $\tilde{\mathbf{u}} = (u, v, 1)^T$，且约定<strong>乘上任意非零常数 $s \neq 0$ 所得的 $(su,\; sv,\; s)^T$ 代表同一个二维点</strong>（把前两维除以第三维即可还原欧氏坐标）；</li>
  <li>三维空间点 $(X_W, Y_W, Z_W)^T$ 表示为四维齐次向量 $\tilde{\mathbf{P}}_W = (X_W, Y_W, Z_W, 1)^T$。</li>
</ul>
<p data-block-id="b-ch12-2-projmat-p1">如此一来，外参旋转平移与内参透视映射瞬间合二为一，化为一个简洁的 $3\times 4$ 线性矩阵乘法（若考虑极少数传感器加工导致的像素横纵轴夹角 $\theta \neq 90^\circ$，还可在 $K$ 的右上交叉项记入倾斜参数 $s_k = -f_x\cot\theta$，构成 5 参数内参矩阵；现代数码传感器通常 $s_k = 0$）：</p>
${formula('b-ch12-2-projmat-eq',H`s \begin{bmatrix} u \\ v \\ 1 \end{bmatrix} = \underbrace{\begin{bmatrix} f_x & s_k & c_x \\ 0 & f_y & c_y \\ 0 & 0 & 1 \end{bmatrix}}_{K_{3\times 3}\text{（内参）}} \underbrace{\begin{bmatrix} r_{11} & r_{12} & r_{13} & t_x \\ r_{21} & r_{22} & r_{23} & t_y \\ r_{31} & r_{32} & r_{33} & t_z \end{bmatrix}}_{[R \mid \mathbf{t}]_{3\times 4}\text{（外参）}} \begin{bmatrix} X_W \\ Y_W \\ Z_W \\ 1 \end{bmatrix} = M_{3\times 4}\,\tilde{\mathbf{P}}_W`)}
<p data-block-id="b-ch12-2-dof">式中 $M = K[R\mid\mathbf{t}]$ 称为 $3\times 4$ <strong>相机投影矩阵（Projection Matrix）</strong>（左边比例因子 $s = Z_C$ 恰为该点在相机系下的深度）。请特别留意 $M$ 的<strong>自由度（Degrees of Freedom, DoF）</strong>：$M$ 表面上有 $3 \times 4 = 12$ 个矩阵元素，但由于左边带有一个待消去的任意非零尺度因子 $s$（把整个矩阵 $M$ 同乘 $2$，还原出的像素坐标 $u, v$ 分毫不变），<strong>$M$ 实际只有 $12 - 1 = 11$ 个独立自由度</strong>（恰好对应 5 个内参 + 3 个旋转角 + 3 个平移分量 = 11）！</p>

<h2 data-block-id="b-ch12-2-dlt-h2">2. 直接线性变换（DLT）求解：为什么至少需要 6 对测量点？</h2>
<p data-block-id="b-ch12-2-dlt-p1">将投影矩阵 $M$ 按行记为 $\mathbf{m}_1^T, \mathbf{m}_2^T, \mathbf{m}_3^T$（每行是一个 $1\times 4$ 向量），对第 $i$ 个已知三维标定点 $\tilde{\mathbf{P}}_i = (X_i, Y_i, Z_i, 1)^T$ 及其图像测量坐标 $(u_i, v_i)$，式 $s_i [u_i, v_i, 1]^T = M\tilde{\mathbf{P}}_i$ 给出第三行 $s_i = \mathbf{m}_3^T \tilde{\mathbf{P}}_i$。将其代回前两行消去未知深度 $s_i$，每一对测量点恰好提供<strong>两个关于 $M$ 元素的齐次线性方程</strong>：</p>
${formula('b-ch12-2-dlt-eq',H`\begin{cases} u_i = \dfrac{\mathbf{m}_1^T \tilde{\mathbf{P}}_i}{\mathbf{m}_3^T \tilde{\mathbf{P}}_i} \\[8pt] v_i = \dfrac{\mathbf{m}_2^T \tilde{\mathbf{P}}_i}{\mathbf{m}_3^T \tilde{\mathbf{P}}_i} \end{cases} \quad\Longrightarrow\quad \begin{bmatrix} \tilde{\mathbf{P}}_i^T & \mathbf{0}^T & -u_i \tilde{\mathbf{P}}_i^T \\ \mathbf{0}^T & \tilde{\mathbf{P}}_i^T & -v_i \tilde{\mathbf{P}}_i^T \end{bmatrix} \begin{bmatrix} \mathbf{m}_1 \\ \mathbf{m}_2 \\ \mathbf{m}_3 \end{bmatrix} = \begin{bmatrix} 0 \\ 0 \end{bmatrix}`)}
<p data-block-id="b-ch12-2-dlt-count">现在算一道至关重要的方程个数账：未知向量 $\mathbf{m} = [\mathbf{m}_1^T, \mathbf{m}_2^T, \mathbf{m}_3^T]^T$（共 12 维，约束 $\|\mathbf{m}\|_2 = 1$ 固定尺度）拥有 <strong>$11$ 个自由度</strong>，而每一对三维—二维测量点贡献 <strong>$2$ 个独立线性方程</strong>。要使齐次线性方程组 $A_{2N \times 12}\mathbf{m} = \mathbf{0}$ 有唯一非零解（相差符号），必须满足 $2N \ge 11$，即<strong>至少需要测量 $N \ge 6$ 对不退化的三维—二维对应点</strong>！在实际标定中，为了压制像素提取噪声并避免病态退化，需要注意两点：</p>
<ul data-block-id="b-ch12-2-dlt-notes">
  <li><strong>测量点绝不可全部共面</strong>：若全部標定点都躺在同一个平面（如 $Z_W = 0$）上，$A$ 的秩最多只有 $8$，无法唯一解出完整的 $3\times 4$ 投影矩阵 $M$（因此传统 DLT 标定必须使用带有两个或三个正交平面的高精度<strong>三维立体标定块</strong>，见下图 a）；</li>
  <li><strong>超定最小二乘与内外参分解</strong>：采集 $N \gg 6$（如数十个）三维标定点叠成超定矩阵 $A$，对 $A$ 做奇异值分解（SVD），最小奇异值对应的右奇异向量即为最优解 $\mathbf{m}^*$；重排回 $3\times 4$ 矩阵 $M = [M_{1:3} \mid \mathbf{m}_4]$ 后，由于 $K$ 是上三角矩阵、$R$ 是正交矩阵，对左侧 $3\times 3$ 子块 $M_{1:3} = KR$ 执行一次 <strong>RQ 分解</strong>即可同时剥离出内参矩阵 $K$、旋转矩阵 $R$ 以及平移 $\mathbf{t} = K^{-1}\mathbf{m}_4$。</li>
</ul>
${cf('b-ch12-2-calib-fig','ch12-2-zhang-calibration','两种经典相机标定范式对比：(a) 传统三维立体标定靶直接线性变换（至少 6 对非共面点直接解 3×4 投影矩阵 M）；(b) 张正友平面棋盘格标定法（改变视角拍摄多张 Z_W=0 平面棋盘格，联立多个单应矩阵解出内参 K 与镜头畸变）')}

${disclosure('工程主流方案：张正友平面棋盘格标定法（Zhang’s Method）*',H`
<p data-block-id="b-ch12-2-zhang-p1">精密加工一个毫米级误差的三维立体标定块既昂贵又笨重。1999 年张正友提出了一种彻底改变行业实践的优雅标定法（上图 b）：<strong>只需用普通打印机把黑白棋盘格贴在一块平整硬板上充当标定靶！</strong>将每一张棋盘格所在平面自身设为世界坐标系 $Z_W = 0$，虽然单张平面图只能算出一个 8 自由度的 $3\times 3$ 单应矩阵 $H_k$（详见下一节），但相机自身的内参 $K$ 在不同照片之间是恒定不变的；利用旋转矩阵前两列单位正交（$\mathbf{r}_1^T\mathbf{r}_2 = 0,\;\|\mathbf{r}_1\| = \|\mathbf{r}_2\|$），<strong>每拍一张不同倾角的棋盘格照片就能给内参矩阵 $K^{-T}K^{-1}$ 提供 $2$ 个线性约束</strong>。因此只需手持棋盘格变换不同倾斜姿态拍摄 <strong>$3$ 张以上</strong>（工程常用 $10 \sim 20$ 张）照片，即可先求得内参 $K$ 与各帧外参初值，再连同径向/切向畸变系数 $(k_1, k_2, p_1, p_2)$ 一起通过最小化<strong>全局角点重投影误差</strong>完成高精度非线性优化——如今 MATLAB <code>Camera Calibrator</code> 与 OpenCV <code>cv2.calibrateCamera</code> 均以此为标准内核。</p>
`,'b-ch12-2-zhang-disc')}

${codeExample('b-ch12-2-dlt-code', {
  title: '基于 SVD 直接线性变换（DLT）求解 3×4 相机投影矩阵 M 并做 RQ 分解',
  matlab: {
    filename: 'camera_dlt_calibration.m',
    env: '纯基础 MATLAB 即可直接运行（Computer Vision Toolbox 另内置 estimateCameraParameters 支持张正友棋盘格标定）。',
    key: H`% 每对 3D-2D 点 [X,Y,Z,1] <-> (u,v) 构造两行方程，SVD 最小奇异值右奇异向量即为 M
A(2*i-1, :) = [P_h, 0 0 0 0, -u(i) * P_h];
A(2*i,   :) = [0 0 0 0, P_h, -v(i) * P_h];
[~, ~, V] = svd(A);
M = reshape(V(:, end), 4, 3)';               % 还原 3×4 投影矩阵 M = K[R | t]`,
    full: H`clear; clc;
% 真实相机内参 K 与外参 [R | t]（用于生成带微弱测量噪声的 8 个非共面三维标定点）
K_true = [520, 0, 320; 0, 520, 240; 0, 0, 1];
ang = deg2rad(15);
R_true = [cos(ang), -sin(ang), 0; sin(ang), cos(ang), 0; 0, 0, 1];
t_true = [0.2; -0.1; 3.5];
M_true = K_true * [R_true, t_true];

% 8 个非共面三维空间标定点 (至少需 N >= 6 个非共面点)
Pw = [0 0 0; 1 0 0; 0 1 0; 1 1 0; 0 0 1; 1 0 1; 0 1 1; 0.5 0.5 1.5]';
Pw_h = [Pw; ones(1, size(Pw, 2))];
proj = M_true * Pw_h;
uv = proj(1:2, :) ./ proj(3, :);             % 精确投影像素坐标

% 构建 2N × 12 的 DLT 齐次矩阵 A 并用 SVD 求解 M
N = size(Pw, 2);
A = zeros(2 * N, 12);
for i = 1:N
    P = Pw_h(:, i)';
    A(2*i-1, :) = [P, 0 0 0 0, -uv(1,i) * P];
    A(2*i,   :) = [0 0 0 0, P, -uv(2,i) * P];
end
[~, ~, V] = svd(A);
M_est = reshape(V(:, end), 4, 3)';
M_est = M_est / M_est(3, 4) * M_true(3, 4);  % 消除齐次全局尺度因子以便与真值比对

reproj = M_est * Pw_h;
uv_est = reproj(1:2, :) ./ reproj(3, :);
fprintf('DLT 标定平均重投影误差: %.4e 像素\\n', mean(vecnorm(uv - uv_est)));`
  },
  python: {
    filename: 'camera_dlt_calibration.py',
    env: '依赖 numpy, scipy：pip install numpy scipy',
    key: H`# 构建 2N×12 齐次线性方程组 A @ m = 0 (N >= 6 对非共面 3D-2D 点)
for (X, Y, Z), (u, v) in zip(pts_3d, pts_2d):
    P = [X, Y, Z, 1.0]
    A.append([*P, 0, 0, 0, 0, *(-u * np.array(P))])
    A.append([0, 0, 0, 0, *P, *(-v * np.array(P))])
_, _, Vt = np.linalg.svd(np.asarray(A))
M = Vt[-1].reshape(3, 4)                     # 最小奇异值对应向量重排为 3×4 投影矩阵`,
    full: H`import numpy as np
from scipy.linalg import rq

K_true = np.array([[520.0, 0.0, 320.0], [0.0, 520.0, 240.0], [0.0, 0.0, 1.0]])
ang = np.deg2rad(15.0)
R_true = np.array([[np.cos(ang), -np.sin(ang), 0.0],
                   [np.sin(ang),  np.cos(ang), 0.0],
                   [0.0,          0.0,         1.0]])
t_true = np.array([[0.2], [-0.1], [3.5]])
M_true = K_true @ np.hstack([R_true, t_true])

# 8 个非共面三维标定点 (N = 8 >= 6)
pts_3d = np.array([
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [0.5, 0.5, 1.5],
], dtype=float)
Pw_h = np.hstack([pts_3d, np.ones((len(pts_3d), 1))])
proj = (M_true @ Pw_h.T).T
pts_2d = proj[:, :2] / proj[:, 2:3]

# 1. DLT 线性求解 3×4 投影矩阵 M
A = []
for P, (u, v) in zip(Pw_h, pts_2d):
    z4 = np.zeros(4)
    A.append(np.concatenate([P, z4, -u * P]))
    A.append(np.concatenate([z4, P, -v * P]))
_, _, Vt = np.linalg.svd(np.asarray(A))
M_est = Vt[-1].reshape(3, 4)

# 2. RQ 分解从 M[:, :3] = K @ R 中分离内参 K 与旋转矩阵 R
K_est, R_est = rq(M_est[:, :3])
# 修正对角线符号使 K 对角元全正且 K[2,2] = 1
D = np.diag(np.sign(np.diag(K_est)))
K_est = K_est @ D
R_est = D @ R_est
if np.linalg.det(R_est) < 0:
    M_est = -M_est
    R_est = -R_est
scale = K_est[2, 2]
K_est /= scale
t_est = np.linalg.solve(K_est, M_est[:, 3] / scale)

print('恢复出的内参矩阵 K:\\n', np.round(K_est, 2))
print('恢复出的平移向量 t:', np.round(t_est, 3))`
  }
})}
${reviewHeading('b-ch12-2-review')}
${quiz('camera-calib-6pt-quiz',H`关于基于 $3\times 4$ 投影矩阵 $M = K[R\mid\mathbf{t}]$ 的常规三维直接线性变换（DLT）相机标定，下列说法正确的是：`,['投影矩阵 M 共有 12 个元素即 12 个自由度，每对三维—二维点提供 3 个方程，因此至少需要 4 对测量点','投影矩阵 M 因齐次尺度等价具有 11 个独立自由度，每对三维—二维测量点消去深度因子后提供 2 个线性方程，因此至少需要 6 对非共面的三维—二维测量点','只要在同一个平面（Z_W = 0）上测量 6 个以上角点，仅凭单张图像就能唯一解出完整的 3×4 投影矩阵 M'],1,H`$M_{3\times 4}$ 相差非零比例常数等价，故自由度为 $12 - 1 = 11$；每对 $(X_i,Y_i,Z_i)\leftrightarrow(u_i,v_i)$ 给出 $u_i, v_i$ 两个方程，由 $2N \ge 11$ 知<strong>至少需要 $N = 6$ 对非共面测量点</strong>（若全部共面则 $M$ 第三列退化丢失，单张平面图最多只能提供 8 个自由度的单应约束）。`)}
`));

cp('12','3','homography-stitching','平面单应矩阵与图像拼接','共面投影退化与 3×3 单应矩阵 H · 四级平面几何变换 · SIFT + RANSAC 全景拼接',reading(H`
<p data-block-id="b-ch12-3-hook">当我们斜着拍下桌上的书页、墙上的海报，或是站在山顶原地转动手机连拍两张风景照准备拼成宽幅全景图时，两幅二维图像上的对应像素 $(u, v)$ 与 $(u', v')$ 之间究竟遵循什么变换关系？很多初学者以为做个平移加旋转（或三点仿射变换）就够了，结果拼出来的建筑檐角却怎么也对不齐——原因在于透视相机下“平行线会向远处灭点收拢”，描述这种平面间透视映射的精确数学工具正是 <strong>$3\times 3$ 单应矩阵（Homography Matrix）</strong>。</p>

<h2 data-block-id="b-ch12-3-derive-h2">1. 从 $3\times 4$ 投影矩阵自然导出 $3\times 3$ 单应矩阵 $H$</h2>
<p data-block-id="b-ch12-3-derive-p1">设空间中所有待观测点全部落在<strong>同一个物理平面</strong>上——我们完全可以把世界坐标系的 $X_W O_W Y_W$ 平面直接贴在这个平面上，于是所有物点的 $Z_W$ 坐标恒等于 $0$！将其代入上一节的 $3\times 4$ 投影公式，$[R\mid\mathbf{t}]$ 的第三列 $\mathbf{r}_3$ 乘上 $0$ 直接消失，三维到二维的投影瞬间简化为一个 $3\times 3$ 可逆矩阵乘法：</p>
${formula('b-ch12-3-homog-derive',H`s \begin{bmatrix} u \\ v \\ 1 \end{bmatrix} = K \begin{bmatrix} \mathbf{r}_1 & \mathbf{r}_2 & \mathbf{r}_3 & \mathbf{t} \end{bmatrix} \begin{bmatrix} X_W \\ Y_W \\ 0 \\ 1 \end{bmatrix} = \underbrace{K \begin{bmatrix} \mathbf{r}_1 & \mathbf{r}_2 & \mathbf{t} \end{bmatrix}}_{H_{3\times 3}} \begin{bmatrix} X_W \\ Y_W \\ 1 \end{bmatrix}`)}
<p data-block-id="b-ch12-3-two-cases">如果用两台相机（或同一相机在两个不同视角）拍摄同一张平面海报，平面坐标 $\tilde{\mathbf{P}}_{\pi} = [X_W, Y_W, 1]^T$ 到两幅图像的映射分别为 $\tilde{\mathbf{u}}_1 \sim H_1 \tilde{\mathbf{P}}_{\pi}$ 和 $\tilde{\mathbf{u}}_2 \sim H_2 \tilde{\mathbf{P}}_{\pi}$，消去中间平面坐标即得两幅图像像素之间的直接映射 $\tilde{\mathbf{u}}_2 \sim (H_2 H_1^{-1})\tilde{\mathbf{u}}_1 = H\tilde{\mathbf{u}}_1$！除此之外，还有第二种极其重要的情形也严格满足单应变换——<strong>相机光心位置不动、仅绕光心发生纯旋转（平移 $\mathbf{t} = \mathbf{0}$）</strong>：此时无论远山近树是不是共面，$\mathbf{P}_{C2} = R\mathbf{P}_{C1}$ 直接导出 $\tilde{\mathbf{u}}_2 \sim (K_2 R K_1^{-1})\tilde{\mathbf{u}}_1 = H\tilde{\mathbf{u}}_1$，这正是站在原地转动相机拍摄<strong>全景照片（Panorama）</strong>不受景深远近影响的几何依据！</p>

<p data-block-id="b-ch12-3-4pt-p1">按照与上一节完全相同的齐次自由度账本：$3\times 3$ 单应矩阵 $H$ 共 $9$ 个元素，扣除整体非零尺度因子（通常归一化令右下角 $h_{33} = 1$）后拥有 <strong>$9 - 1 = 8$ 个自由度</strong>：</p>
${formula('b-ch12-3-homog-8dof',H`s \begin{bmatrix} u' \\ v' \\ 1 \end{bmatrix} = \begin{bmatrix} h_{11} & h_{12} & h_{13} \\ h_{21} & h_{22} & h_{23} \\ h_{31} & h_{32} & h_{33} \end{bmatrix} \begin{bmatrix} u \\ v \\ 1 \end{bmatrix} \quad\Longrightarrow\quad \begin{cases} u' = \dfrac{h_{11}u + h_{12}v + h_{13}}{h_{31}u + h_{32}v + h_{33}} \\[8pt] v' = \dfrac{h_{21}u + h_{22}v + h_{23}}{h_{31}u + h_{32}v + h_{33}} \end{cases}`)}
<p data-block-id="b-ch12-3-4pt-p2">每对二维匹配点 $(u_i, v_i) \leftrightarrow (u'_i, v'_i)$ 交叉相乘消去分母后贡献 <strong>$2$ 个线性方程</strong>，因此求解单应矩阵 $H$ <strong>至少需要 $4$ 对对应点（且任意 $3$ 点不共线）</strong>。</p>

<h2 data-block-id="b-ch12-3-hierarchy-h2">2. 二维平面几何变换的四级层次对比</h2>
<p data-block-id="b-ch12-3-hierarchy-p1">观察上面 $u', v'$ 分母里的<strong>底行透视项 $h_{31}u + h_{32}v + h_{33}$</strong>：一旦令 $h_{31} = h_{32} = 0,\; h_{33} = 1$，分母恒为 $1$，单应变换就退化为我们熟悉的线性<strong>仿射变换（Affine Transformation）</strong>。下表将二维图像平面上从严格到一般的四级变换统一收进 $3\times 3$ 齐次矩阵框架，一眼看清各自保留的不变量：</p>
${table('b-ch12-3-transform-tbl', ['变换层级', '3×3 齐次矩阵形式', '自由度 / 最少点对', '保持不变的几何性质与直观特征'], [
  ['<strong>刚体变换（欧氏）</strong>', H`$\begin{bmatrix} \cos\theta & -\sin\theta & t_x \\ \sin\theta & \cos\theta & t_y \\ 0 & 0 & 1 \end{bmatrix}$`, '$3$ 自由度（$2$ 对点含冗余）', '平移 + 旋转：<strong>线段长度、夹角与面积完全不变</strong>'],
  ['<strong>相似变换</strong>', H`$\begin{bmatrix} s\cos\theta & -s\sin\theta & t_x \\ s\sin\theta & s\cos\theta & t_y \\ 0 & 0 & 1 \end{bmatrix}$`, '$4$ 自由度（$2$ 对点）', '刚体 + 等比例缩放：<strong>夹角与长度比不变</strong>（圆仍变圆）'],
  ['<strong>仿射变换</strong>', H`$\begin{bmatrix} a_{11} & a_{12} & t_x \\ a_{21} & a_{22} & t_y \\ 0 & 0 & 1 \end{bmatrix}$`, '$6$ 自由度（$3$ 对不共线点）', '含剪切与非等比拉伸：<strong>平行线变换后仍然严格平行</strong>（矩形只能变成平行四边形）'],
  ['<strong>单应变换（射影/透视）</strong>', H`$\begin{bmatrix} h_{11} & h_{12} & h_{13} \\ h_{21} & h_{22} & h_{23} \\ h_{31} & h_{32} & 1 \end{bmatrix}$`, '$8$ 自由度（$4$ 对无三共线点）', '最一般平面透视：<strong>仅保证直线仍映射为直线</strong>，平行线可交汇于灭点（梯形可扶正为矩形）']
])}
<p data-block-id="b-ch12-3-lab-lead">在下方实验中拖动四边形的四个角点，对比锁定平行对边的仿射变换（底行恒为 <code>[0, 0, 1]</code>）与自由四点单应透视变换（底行 $h_{31}, h_{32}$ 非零产生近大远小梯形收拢，或将斜拍书页一键透视扶正）：</p>
${lab('homography-quad-lab','四点平面单应透视变换与斜拍文档矫正实验','拖动左侧四边形的 4 个控制角点（或切换“斜拍文档四点透视扶正”与“仿射 vs. 单应网格对比”），实时查看解算出的 3×3 单应矩阵 H 数值（留意第三行透视分量 h₃₁, h₃₂）及右侧变换图像。')}

<h2 data-block-id="b-ch12-3-stitch-h2">3. 贯通实战：SIFT + RANSAC + 单应变换全景图像拼接</h2>
<p data-block-id="b-ch12-3-stitch-p1">将第 11 章的局部特征匹配、RANSAC 鲁棒拟合与本节的单应矩阵串联起来，便构成了计算机视觉最经典的综合工程流水线——<strong>自动全景图像拼接（Image Stitching）</strong>（如下图所示）：</p>
<ol data-block-id="b-ch12-3-stitch-steps">
  <li><strong>局部特征提取与初匹配</strong>：在左图 $I_1$ 与右图 $I_2$ 上分别提取 SIFT（或 ORB）关键点及描述子（<a href="#sift-features">11-2.3 节</a>），用双向匹配或 Lowe 比率检验 $d_1/d_2 \lt 0.75$ 筛出候选匹配点对集合（<a href="#descriptor-matching">11-4.1 节</a>）；</li>
  <li><strong>RANSAC 鲁棒估计单应矩阵 $H$</strong>：每轮随机抽取 <strong>$k = 4$ 对候选点</strong>通过 DLT 算出一个候选单应矩阵 $H_{\text{cand}}$，将全体右图点投影到左图坐标系检验重投影误差 $\|\mathbf{u}_1 - \pi(H_{\text{cand}}\tilde{\mathbf{u}}_2)\|_2 \lt \delta$ 统计一致内点票数（<a href="#ransac-fitting">11-4.3 节</a>），最后在得票最多的全体纯净内点对上用最小二乘精修出最终单应矩阵 $H$；</li>
  <li><strong>反向透视映射与接缝羽化融合</strong>：先将右图四个角点乘 $H$ 算出拼接大画布的联合包围盒，再对画布上每个像素乘逆矩阵 $H^{-1}$ 反向双线性插值采样右图像素；在两图重叠区域若直接硬切拼贴，相机自动曝光的微小亮度差会留下一道刺眼的接缝线，结合 <a href="#arithmetic">3-1.5 节</a>的距离加权线性渐变混合（或 <a href="#traditional-blending-rendering">第 14.1 节</a>的拉普拉斯金字塔多频段融合）即可无缝过渡为一体。</li>
</ol>
${cf('b-ch12-3-pano-fig','ch12-3-panorama-pipeline','基于 SIFT + RANSAC + 3×3 单应矩阵 H 的双视角实拍全景图像拼接全流程：(a)(b) 左右两个不同朝向拍摄的重叠校园实景图；(c) SIFT 比率检验与 RANSAC 4 点抽样锁定的内点连线；(d) 将右图经单应矩阵透视映射对齐至左图坐标系后的宽幅拼接结果')}

${codeExample('b-ch12-3-stitch-code', {
  kind: 'library',
  title: 'SIFT 特征匹配 + RANSAC 估计单应矩阵 H 实现双图全景拼接',
  matlab: {
    filename: 'homography_panorama_stitch.m',
    env: '需要 MATLAB Image Processing Toolbox 与 Computer Vision Toolbox。',
    key: H`pairs = matchFeatures(f1, f2, 'MaxRatio', 0.75, 'Unique', true);
% RANSAC 每次随机抽 4 对点拟合 8 自由度单应变换 ('projective') 并返回内点掩膜
[tform, inlierIdx] = estgeotform2d(pts2(pairs(:,2)), pts1(pairs(:,1)), 'projective', ...
                                   'MaxDistance', 4.0, 'Confidence', 99.5);
warped2 = imwarp(I2, tform, 'OutputView', panoramaView);`,
    full: H`clear; clc; close all;
I1 = imread('left.jpg');   % 替换为重叠拍摄的左、右两张实拍图路径
I2 = imread('right.jpg');
G1 = im2gray(I1); G2 = im2gray(I2);

% 1. SIFT 特征提取与 Lowe 比率双向匹配
p1 = detectSIFTFeatures(G1); p2 = detectSIFTFeatures(G2);
[f1, v1] = extractFeatures(G1, p1);
[f2, v2] = extractFeatures(G2, p2);
pairs = matchFeatures(f1, v2_f_placeholder(f2), 'MaxRatio', 0.75, 'Unique', true);
m1 = v1(pairs(:, 1)); m2 = v2(pairs(:, 2));

% 2. RANSAC 鲁棒求解将右图变换到左图平面的 3×3 单应矩阵 (projective)
[tform, inlierIdx] = estgeotform2d(m2, m1, 'projective', 'MaxDistance', 4.0);

% 3. 计算联合全景画布范围并执行透视映射与线性权重融合
[h1, w1, ~] = size(I1); [h2, w2, ~] = size(I2);
[xlim2, ylim2] = outputLimits(tform, [1 w2], [1 h2]);
xMin = floor(min(1, xlim2(1))); xMax = ceil(max(w1, xlim2(2)));
yMin = floor(min(1, ylim2(1))); yMax = ceil(max(h1, ylim2(2)));
panoView = imref2d([yMax - yMin + 1, xMax - xMin + 1], [xMin xMax], [yMin yMax]);

W1 = imwarp(im2double(I1), projtform2d(eye(3)), 'OutputView', panoView);
W2 = imwarp(im2double(I2), tform,               'OutputView', panoView);
mask1 = imwarp(true(h1, w1), projtform2d(eye(3)), 'OutputView', panoView);
mask2 = imwarp(true(h2, w2), tform,               'OutputView', panoView);

pano = W1;
only2 = mask2 & ~mask1;
both  = mask1 & mask2;
for c = 1:3
    ch1 = W1(:,:,c); ch2 = W2(:,:,c); out = ch1;
    out(only2) = ch2(only2);
    out(both)  = 0.5 * (ch1(both) + ch2(both));
    pano(:,:,c) = out;
end
imshow(pano); title(sprintf('全景拼接完成 (RANSAC 内点 %d 对)', sum(inlierIdx)));
function out = v2_f_placeholder(x), out = x; end`
  },
  python: {
    filename: 'homography_panorama_stitch.py',
    env: '依赖 numpy, opencv-python, matplotlib：pip install numpy opencv-python matplotlib',
    key: H`# Lowe 比率检验筛选候选点后，调用 RANSAC (每次抽 4 对点) 鲁棒估计 3×3 单应矩阵 H
H, inlier_mask = cv2.findHomography(pts_right, pts_left, cv2.RANSAC, ransacReprojThreshold=4.0)
# 平移补偿画布负坐标偏移 T_shift @ H，反向双线性插值映射右图并与左图渐变融合
warped_right = cv2.warpPerspective(img_right, T_shift @ H, (pano_w, pano_h))`,
    full: H`import numpy as np
import cv2
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

imgL = cv2.cvtColor(cv2.imread('left.jpg'),  cv2.COLOR_BGR2RGB)
imgR = cv2.cvtColor(cv2.imread('right.jpg'), cv2.COLOR_BGR2RGB)

# 1. SIFT 提取关键点与 Lowe 比率检验 (d1 / d2 < 0.75)
sift = cv2.SIFT_create()
kpL, desL = sift.detectAndCompute(imgL, None)
kpR, desR = sift.detectAndCompute(imgR, None)

bf = cv2.BFMatcher()
raw_matches = bf.knnMatch(desL, desR, k=2)
good = [m for m, n in raw_matches if m.distance < 0.75 * n.distance]

ptsL = np.float32([kpL[m.queryIdx].pt for m in good])
ptsR = np.float32([kpR[m.trainIdx].pt for m in good])

# 2. RANSAC 4 点抽样估计将右图变换至左图坐标系的 3×3 单应矩阵 H
H, mask = cv2.findHomography(ptsR, ptsL, cv2.RANSAC, 4.0)
print(f'初筛匹配 {len(good)} 对 -> RANSAC 单应内点 {int(mask.sum())} 对')

# 3. 计算联合画布包围盒并执行透视变换与重叠区渐变融合
hL, wL = imgL.shape[:2]
hR, wR = imgR.shape[:2]
cornersR = np.float32([[0, 0], [wR, 0], [wR, hR], [0, hR]]).reshape(-1, 1, 2)
warped_cornersR = cv2.perspectiveTransform(cornersR, H).reshape(-1, 2)
all_pts = np.vstack([[[0, 0], [wL, 0], [wL, hL], [0, hL]], warped_cornersR])

xmin, ymin = np.floor(all_pts.min(axis=0)).astype(int)
xmax, ymax = np.ceil(all_pts.max(axis=0)).astype(int)
T_shift = np.array([[1.0, 0.0, -xmin], [0.0, 1.0, -ymin], [0.0, 0.0, 1.0]])
pano_w, pano_h = xmax - xmin, ymax - ymin

warpR = cv2.warpPerspective(imgR, T_shift @ H, (pano_w, pano_h))
canvasL = np.zeros_like(warpR)
canvasL[-ymin:-ymin + hL, -xmin:-xmin + wL] = imgL

mL = (canvasL.sum(axis=2) > 0)
mR = (warpR.sum(axis=2) > 0)
pano = canvasL.copy()
pano[mR & ~mL] = warpR[mR & ~mL]
both = mL & mR
pano[both] = (0.5 * canvasL[both].astype(float) + 0.5 * warpR[both].astype(float)).astype(np.uint8)

plt.figure(figsize=(11, 5))
plt.imshow(pano); plt.axis('off'); plt.title('基于 SIFT + RANSAC 单应变换的全景拼接结果')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch12-3-review')}
${quiz('homography-condition-quiz',H`在双视角图像配准与全景图像拼接中，用一个 $3\times 3$ 单应矩阵 $H$ 精确刻画两幅图像全部对应像素坐标映射关系的前提条件是：`,['场景中存在远近景深差异巨大的多层三维物体，且手持相机发生了大幅度横向平移','场景中的被摄目标点近似位于同一物理平面上（Z_W = 0），或者相机光心位置固定、仅绕光心发生纯旋转','两台相机的焦距与主点等内参矩阵 K 必须完全相同，否则单应关系不成立'],1,H`只有当<strong>空间物点共面</strong>（消去投影矩阵第三列）或<strong>相机绕光心纯旋转无平移</strong>（$\mathbf{t}=\mathbf{0}$，此时 $H = K_2 R K_1^{-1}$ 对不同内参 $K_1 \neq K_2$ 同样严格成立）时，映射才与各点深度 $Z$ 无关并退化为全局单一的 $3\times 3$ 单应矩阵 $H$；若相机发生明显平移且场景远近落差很大，近景与远景将产生不同的视差运动，这正是下一节双目立体测距的源泉。`)}
`));

cp('12','4','epipolar-geometry','双目三角化与对极几何','平行双目视差测距与一般三角化 · 极点、极平面与极线降维搜索 · 本质矩阵 E 与基础矩阵 F',reading(H`
<p data-block-id="b-ch12-4-hook">伸出一根手指放在鼻尖前，轮流闭上左眼和右眼——你会发现手指相对于远处墙面左右跳动了一大截；把手臂伸直到最远再轮流闭眼，手指跳动的幅度就变小了许多。<strong>上一节做全景拼接时唯恐避之不及的“相机平移引发远近视差”，在立体视觉里恰恰成了测量三维深度的无价之宝！</strong>本节分两步揭开双视图三维恢复的核心机理：第一，若已知两张图上的同名匹配点与相机参数，怎样算出三维坐标（<strong>三角化</strong>）；第二，在还不知道谁和谁是一对同名点时，两视图之间藏着怎样的几何铁律帮我们把二维盲搜降维成一维（<strong>对极几何</strong>）。</p>

<h2 data-block-id="b-ch12-4-triang-h2">1. 双目视差测距与一般射线三角化（Triangulation）</h2>
<p data-block-id="b-ch12-4-stereo-p1">先看结构最规整的<strong>平行双目立体相机</strong>（下图 a 俯视图）：左右两台相机内参相同（等效像素焦距均为 $f_x$、主点横坐标均为 $c_x$），光轴严格平行，两光心 $O_L, O_R$ 仅沿水平 $X$ 轴相隔一段固定<strong>基线距离 $B$（Baseline）</strong>。空间点 $\mathbf{P} = (X, Y, Z)^T$ 在左、右相机图像上的水平像素坐标分别为 $u_L = f_x \frac{X}{Z} + c_x$ 与 $u_R = f_x \frac{X - B}{Z} + c_x$。两式相减消去 $X$ 和 $c_x$，定义同一空间点在左右图上的水平像素坐标差为<strong>视差（Disparity）$d = u_L - u_R$</strong>，一行即得双目测距黄金公式：</p>
${cf('b-ch12-4-stereo-fig','ch12-4-parallel-stereo-triang','双目视差测距与三角化几何机理：(a) 平行双目相机俯视相似三角形直接导出深度 Z 与视差 d = u_L − u_R 成反比；(b) 一般位姿相机在像素离散量化与匹配微扰下，两条三维反向射线呈擦肩不相交的异面直线，需在最小二乘意义下求最优空间交点')}
${formula('b-ch12-4-disparity-eq',H`d = u_L - u_R = \frac{f_x B}{Z} \quad\Longleftrightarrow\quad Z = \frac{f_x B}{d}`)}
<p data-block-id="b-ch12-4-triang-general">可见<strong>深度 $Z$ 与视差 $d$ 严格成反比</strong>：离相机越近视差越大、深度分辨力越精细；当目标远在百米开外时视差 $d \to 0$，半个像素的微小匹配误差也会引起明显的测距波动（远距测距需加宽基线 $B$ 或换用长焦大 $f_x$）。若两台已标定相机处于任意相对位姿（上图 b），已知同名像素点 $(u_1, v_1)$ 与 $(u_2, v_2)$ 反推空间点 $\mathbf{P}$ 的过程统称<strong>三角化（Triangulation）</strong>：在离散像素网格与测量噪声下，两条反向视线 $\overrightarrow{O_1 p_1}$ 与 $\overrightarrow{O_2 p_2}$ 在三维空间中几乎总是差之毫厘的<strong>异面直线（擦肩而过并不严格相交）</strong>，工程上取两条异面射线的最短公垂线段中点或通过线性最小二乘即可求得最优交点 $\hat{\mathbf{P}}$。</p>

${disclosure('扩展阅读：任意相对位姿下的线性三角化公式（4×4 超定齐次方程组 SVD 求解）',H`
<p data-block-id="b-ch12-4-triang-svd">设两台已标定相机的 $3\times 4$ 投影矩阵分别为 $M_1, M_2$（第 $k$ 台相机的三行记为 $\mathbf{m}_{k,1}^T, \mathbf{m}_{k,2}^T, \mathbf{m}_{k,3}^T$）。仿照 <a href="#camera-calibration">12.2 节</a>消去未知深度尺度因子 $s_1, s_2$，每台相机的 $(u_k, v_k)$ 各给出 $2$ 个关于待求空间点齐次坐标 $\tilde{\mathbf{P}} = (X, Y, Z, 1)^T$ 的线性方程，联立两台相机即得 $4\times 4$ 超定齐次线性系统：</p>
${formula('b-ch12-4-triang-dlt',H`\begin{bmatrix} u_1 \mathbf{m}_{1,3}^T - \mathbf{m}_{1,1}^T \\[3pt] v_1 \mathbf{m}_{1,3}^T - \mathbf{m}_{1,2}^T \\[3pt] u_2 \mathbf{m}_{2,3}^T - \mathbf{m}_{2,1}^T \\[3pt] v_2 \mathbf{m}_{2,3}^T - \mathbf{m}_{2,2}^T \end{bmatrix}_{4\times 4} \begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix} = \mathbf{0}`)}
<p data-block-id="b-ch12-4-triang-svd2">直接对该 $4\times 4$ 矩阵做奇异值分解（SVD），取最小奇异值对应的右奇异向量并将第 4 分量归一化为 $1$，即得代数最小二乘意义下的空间点三维坐标 $(X, Y, Z)^T$。</p>`)}

<h2 data-block-id="b-ch12-4-epi-h2">2. 对极几何（Epipolar Geometry）：把二维全图盲搜降维成一维极线</h2>
<p data-block-id="b-ch12-4-epi-p1">三角化的前提是我们已经在左图和右图找准了同名点对 $(p_1, p_2)$。可假如在左图选定了一个像素 $p_1$，在算出深度 $Z$ 之前，它在右图里的对应点 $p_2$ 会落到哪里？难道要在右图几十万个像素里漫无目的地全图盲搜吗？对照下图的三维几何结构，<strong>对极几何（Epipolar Geometry）</strong>给出了直截了当的一维降维铁律：</p>
${cf('b-ch12-4-epi-fig','ch12-4-epipolar-geometry','双视图对极几何核心要素：无论未知深度的真实物点 P 在左视线 O₁p₁ 上如何远近移动（P_near → P → P_far），它与基线 O₁O₂ 始终共处同一个对极平面 Π，从而将右图中的同名点 p₂ 严格锁定在对极平面与右像平面的交线——一维极线 l₂ 上')}
<ul data-block-id="b-ch12-4-epi-terms">
  <li><strong>对极平面（Epipolar Plane）</strong>：左相机光心 $O_1$、右相机光心 $O_2$（两光心连线 $O_1O_2$ 称为<strong>基线 Baseline</strong>）与空间物点 $\mathbf{P}$ 三点唯一张成的平面 $\Pi = O_1 O_2 \mathbf{P}$；</li>
  <li><strong>极点（Epipoles $e_1, e_2$）</strong>：基线 $O_1O_2$ 与左、右两像平面的交点——物理意义正是<strong>“在左相机里拍到的右相机镜头中心”与“在右相机里拍到的左相机镜头中心”</strong>（若两像平面平行，极点退至无穷远处）；</li>
  <li><strong>极线（Epipolar Lines $l_1, l_2$）与一维降维定律</strong>：当左图像素 $p_1$ 固定但空间深度 $Z$ 未知时，真实物点 $\mathbf{P}$ 可能位于射线 $\overrightarrow{O_1 p_1}$ 上的任意深度处；然而无论 $\mathbf{P}$ 在这条射线上怎么前后移动，射线 $\overrightarrow{O_1 p_1}$ 与基线 $O_1O_2$ 张成的<strong>对极平面始终是同一个平面</strong>！该平面与右像平面的交线就是唯一确定的一条直线——<strong>极线 $l_2$</strong>。这意味着<strong>右图中的同名点 $p_2$ 必定严格落在极线 $l_2$ 上</strong>（且当左图换不同特征点时，所有对极平面都绕着基线 $O_1O_2$ 像书页一样旋转，故右图所有极线必定交汇于同一个极点 $e_2$）！</li>
</ul>
<p data-block-id="b-ch12-4-lab-lead">正是靠着这一条极线约束，双目立体匹配的计算量从 $O(WH)$ 全图二维搜索瞬间暴降为沿极线 $l_2$ 的 $O(W)$ <strong>一维线段搜索</strong>！在下方实验中点击左图不同位置并拖动空间点深度 $Z$，直观观察三维对极平面、极线交汇极点以及同名点沿极线滑动的完整几何图景：</p>
${lab('epipolar-geometry-lab','双视图对极几何、极点交汇与极线一维约束联动实验','在左视图点击任意位置添加特征点，同步观察中间三维双光心对极平面以及右视图对应极线全部交汇于极点 e₂ 的现象；拖动“空间点深度 Z”或“右相机偏航角”，观察右图同名点严格沿极线滑行。')}

<h2 data-block-id="b-ch12-4-ef-h2">3. 本质矩阵 $E$ 与基础矩阵 $F$ 推导及八点法</h2>
<p data-block-id="b-ch12-4-ef-p1">怎样把上面的“三点共面”翻译成简洁的代数方程？以左相机系为基准（$\mathbf{P}_1$），设右相机系的变换为 $\mathbf{P}_2 = R\mathbf{P}_1 + \mathbf{t}$。在右相机坐标系中考察位于同一个对极平面上的三个向量：右光心指向左光心的基线向量 $\mathbf{t}$、左射线旋转过来后的方向向量 $R\mathbf{P}_1$，以及右射线向量 $\mathbf{P}_2$。既然三向量共面，$\mathbf{t} \times (R\mathbf{P}_1)$ 垂直于极平面，与面内的 $\mathbf{P}_2$ 点积必恒等于 $0$！记反对称叉乘矩阵 $[\mathbf{t}]_\times = \begin{bmatrix} 0 & -t_z & t_y \\ t_z & 0 & -t_x \\ -t_y & t_x & 0 \end{bmatrix}$（满足 $[\mathbf{t}]_\times \mathbf{a} = \mathbf{t}\times\mathbf{a}$），两边再除以正深度 $Z_1, Z_2$ 换为归一化平面齐次坐标 $\mathbf{p}_1, \mathbf{p}_2$，三行即得<strong>对极约束方程</strong>：</p>
${formula('b-ch12-4-essential-eq',H`\mathbf{P}_2^T \bigl(\mathbf{t} \times (R\mathbf{P}_1)\bigr) = 0 \quad\Longrightarrow\quad \mathbf{p}_2^T \underbrace{\bigl([\mathbf{t}]_\times R\bigr)}_{E\text{（本质矩阵）}} \mathbf{p}_1 = 0`)}
<p data-block-id="b-ch12-4-fundamental-p1">这里的 $3\times 3$ 矩阵 $E = [\mathbf{t}]_\times R$ 称为<strong>本质矩阵（Essential Matrix）</strong>：它完全与具体的空间点 $\mathbf{P}$ 无关，只浓缩了两相机之间的纯几何相对位姿（3 个旋转 + 2 个平移方向 = 5 个自由度）。如果两相机内参 $K_1, K_2$ 尚未标定，我们手里只有原始像素齐次坐标 $\tilde{\mathbf{u}}_1 = K_1\mathbf{p}_1$ 与 $\tilde{\mathbf{u}}_2 = K_2\mathbf{p}_2$，只需将 $\mathbf{p}_1 = K_1^{-1}\tilde{\mathbf{u}}_1,\; \mathbf{p}_2 = K_2^{-1}\tilde{\mathbf{u}}_2$ 代入上式，立刻得到直接在像素域成立的<strong>基础矩阵（Fundamental Matrix）$F$</strong>：</p>
${formula('b-ch12-4-fundamental-eq',H`\tilde{\mathbf{u}}_2^T \underbrace{\bigl(K_2^{-T} [\mathbf{t}]_\times R K_1^{-1}\bigr)}_{F\text{（基础矩阵）}} \tilde{\mathbf{u}}_1 = 0,\qquad \mathbf{l}_2 = F\tilde{\mathbf{u}}_1,\quad \mathbf{l}_1 = F^T\tilde{\mathbf{u}}_2`)}
<p data-block-id="b-ch12-4-8pt-p1">看清这个式子就抓住了双视图几何的命脉：① 给定左图像素点 $\tilde{\mathbf{u}}_1$，右图对应的极线方程系数就是 $\mathbf{l}_2 = [a, b, c]^T = F\tilde{\mathbf{u}}_1$（直线 $a u_2 + b v_2 + c = 0$）；反之右图点 $\tilde{\mathbf{u}}_2$ 对应左图的极线则是 $F^T\tilde{\mathbf{u}}_2$——<strong>注意 $F$ 一般不是对称矩阵（$F^T \neq F$），因此 $\tilde{\mathbf{u}}_2^T F \tilde{\mathbf{u}}_1 = 0$ 中的左右点位置绝不可随意对调</strong>！② 基础矩阵 $F$ 共 $9$ 个元素，扣除齐次尺度因子以及 $[\mathbf{t}]_\times$ 秩为 $2$ 带来的行列式约束 $\det(F) = 0$ 后具有 <strong>$7$ 个自由度</strong>；在经典的<strong>归一化八点法（Normalized Eight-Point Algorithm）</strong>中，每对匹配像素 $(u_1, v_1)\leftrightarrow(u_2, v_2)$ 展开给出一个关于 $F$ 九个元素的线性方程，收集 <strong>$8$ 对以上匹配点</strong>（配合 RANSAC 剔除外点，并将初解最小奇异值置零强制秩为 $2$）即可线性解出 $F$，哪怕事先不知道相机焦距也能建立精确的极线约束！</p>
${disclosure('扩展阅读：为什么八点法前面一定要加“归一化”二字？（Hartley 坐标归一化与秩 2 投影）',H`
<p data-block-id="b-ch12-4-hartley-ext">在一张 $1920\times 1080$ 的照片里，像素坐标 $u, v \sim 10^3$：直接拼出的系数行向量 $[u_2 u_1,\; u_2 v_1,\; u_2,\; \dots,\; 1]$ 中，第一项 $u_2 u_1 \sim 10^6$，最后一项常数却恒为 $1$，数量级相差整整一百万倍！直接做 SVD 会因浮点病态条件数产生巨大数值误差。Richard Hartley（1997）证明只需在求解前对左右图点集各自做一次简单的平移与缩放变换 $\tilde{\mathbf{u}}'_k = T_k \tilde{\mathbf{u}}_k$（将质心移到原点，并缩放到点集距原点的平均距离等于 $\sqrt{2}$），在良态空间解出 $\hat{F}'$、将第 3 个奇异值置零强制 $\operatorname{rank}(\hat{F}')=2$ 后，再按 $F = T_2^T \hat{F}' T_1$ 反变换回来，估计精度便可获得数量级跃升。</p>`)}

${codeExample('b-ch12-4-eightpt-code', {
  title: '归一化八点法（Normalized 8-Point Algorithm）估计基础矩阵 F 与极线绘制',
  matlab: {
    filename: 'eight_point_fundamental.m',
    env: '纯基础 MATLAB 即可直接运行（Computer Vision Toolbox 另内置 estimateFundamentalMatrix 集成 RANSAC 八点法）。',
    key: H`% 1. 坐标零均值缩放归一化 T1, T2；2. 每对点构造 kron(p1', p2') 行向量并用 SVD 求解
A(i, :) = kron(p1_norm(:, i)', p2_norm(:, i)');     % 对应 p2' * F * p1 = 0
[~, ~, V] = svd(A);  F_hat = reshape(V(:, end), 3, 3);
[Uf, Sf, Vf] = svd(F_hat);  Sf(3, 3) = 0;           % 强制秩为 2 约束 det(F) = 0
F = T2' * (Uf * Sf * Vf') * T1;                     % 反归一化还原像素域基础矩阵 F`,
    full: H`clear; clc;
% 构造两台不同位姿相机的真实投影并验证归一化八点法
K = [500, 0, 320; 0, 500, 240; 0, 0, 1];
ang = deg2rad(12);
R = [cos(ang), 0, sin(ang); 0, 1, 0; -sin(ang), 0, cos(ang)];
t = [-0.6; 0.05; 0.15];

rng(7);
Pw = [2*rand(2, 16) - 1; 3 + 2*rand(1, 16)];        % 16 个非共面三维空间点
P2 = R * Pw + t;
u1 = K * (Pw ./ Pw(3, :));
u2 = K * (P2 ./ P2(3, :));

% 归一化八点法求解 F
[u1n, T1] = norm_pts(u1);
[u2n, T2] = norm_pts(u2);
N = size(u1, 2);
A = zeros(N, 9);
for i = 1:N
    A(i, :) = kron(u1n(:, i)', u2n(:, i)');
end
[~, ~, V] = svd(A);
F0 = reshape(V(:, end), 3, 3);
[Uf, Sf, Vf] = svd(F0);
Sf(3, 3) = 0;                                       % 强制 rank(F) = 2
F = T2' * (Uf * Sf * Vf') * T1;
F = F / norm(F, 'fro');

% 检验对极代数残差 |u2' * F * u1| 与 det(F)
res = arrayfun(@(i) abs(u2(:,i)' * F * u1(:,i)), 1:N);
fprintf('rank(F) = %d, 最大对极残差 = %.3e\\n', rank(F), max(res));

function [un, T] = norm_pts(u)
    c = mean(u(1:2, :), 2);
    d = mean(vecnorm(u(1:2, :) - c));
    s = sqrt(2) / d;
    T = [s, 0, -s*c(1); 0, s, -s*c(2); 0, 0, 1];
    un = T * u;
end`
  },
  python: {
    filename: 'eight_point_fundamental.py',
    env: '依赖 numpy（OpenCV 亦内置 cv2.findFundamentalMat(pts1, pts2, cv2.FM_RANSAC)）：pip install numpy',
    key: H`# 归一化齐次坐标 u1n, u2n 后构建 N×9 矩阵 A (每行对应 u2n^T @ F @ u1n = 0)
A = np.column_stack([u2n[:,0]*u1n[:,0], u2n[:,0]*u1n[:,1], u2n[:,0],
                     u2n[:,1]*u1n[:,0], u2n[:,1]*u1n[:,1], u2n[:,1], u1n[:,0], u1n[:,1], np.ones(N)])
_, _, Vt = np.linalg.svd(A);  U, S, Vh = np.linalg.svd(Vt[-1].reshape(3, 3))
S[2] = 0.0                                      # 强制最小奇异值置零以满足 rank(F) = 2
F = T2.T @ (U @ np.diag(S) @ Vh) @ T1           # 反归一化得到基础矩阵 F`,
    full: H`import numpy as np

def normalize_points(pts):
    mean = pts[:, :2].mean(axis=0)
    dist = np.linalg.norm(pts[:, :2] - mean, axis=1).mean()
    s = np.sqrt(2.0) / dist
    T = np.array([[s, 0, -s * mean[0]], [0, s, -s * mean[1]], [0, 0, 1.0]])
    return (T @ pts.T).T, T

rng = np.random.default_rng(7)
K = np.array([[500.0, 0, 320.0], [0, 500.0, 240.0], [0, 0, 1.0]])
ang = np.deg2rad(12.0)
R = np.array([[np.cos(ang), 0, np.sin(ang)], [0, 1, 0], [-np.sin(ang), 0, np.cos(ang)]])
t = np.array([-0.6, 0.05, 0.15])

Pw = np.column_stack([rng.uniform(-1, 1, (16, 2)), rng.uniform(3, 5, 16)])
P2 = (R @ Pw.T).T + t
u1 = (K @ (Pw / Pw[:, 2:3]).T).T
u2 = (K @ (P2 / P2[:, 2:3]).T).T

u1n, T1 = normalize_points(u1)
u2n, T2 = normalize_points(u2)
N = len(u1)
A = np.column_stack([
    u2n[:, 0] * u1n[:, 0], u2n[:, 0] * u1n[:, 1], u2n[:, 0],
    u2n[:, 1] * u1n[:, 0], u2n[:, 1] * u1n[:, 1], u2n[:, 1],
    u1n[:, 0],             u1n[:, 1],             np.ones(N),
])
_, _, Vt = np.linalg.svd(A)
U, S, Vh = np.linalg.svd(Vt[-1].reshape(3, 3))
S[2] = 0.0                                      # 强制 det(F) = 0 (秩 2 约束)
F = T2.T @ (U @ np.diag(S) @ Vh) @ T1
F /= np.linalg.norm(F)

residuals = [abs(u2[i] @ F @ u1[i]) for i in range(N)]
print(f'rank(F) = {np.linalg.matrix_rank(F)}, 最大对极残差 = {max(residuals):.3e}')
print('第一点在右图对应的极线系数 l2 = F @ u1[0]:', np.round(F @ u1[0], 4))`
  }
})}
${reviewHeading('b-ch12-4-review')}
${quiz('fundamental-matrix-sym-quiz',H`在双视图对极几何的基础矩阵约束 $\tilde{\mathbf{u}}_2^T F \tilde{\mathbf{u}}_1 = 0$ 中（其中 $\tilde{\mathbf{u}}_1, \tilde{\mathbf{u}}_2$ 分别为同一空间点在左、右视图中的齐次像素坐标），下列说法正确的是：`,['基础矩阵 F 恒为对称矩阵，因此将左右点直接对调写成 u₁ᵀ F u₂ = 0 始终等价成立','基础矩阵 F 一般不是对称矩阵：F u₁ 给出左图点 u₁ 在右图中的对应极线，而右图点 u₂ 在左图中的对应极线须用转置 Fᵀ u₂ 计算，左右点位置不可随意互换','只要在两幅图像上找到 4 对匹配像素点，就可以通过线性方程组唯一解出基础矩阵 F'],1,H`由 $F = K_2^{-T} [\mathbf{t}]_\times R K_1^{-1}$ 可知，即便在最简单的纯平移平行双目情形（$R=I, K_1=K_2$）下，$[\mathbf{t}]_\times$ 也是<strong>反对称矩阵</strong>（$F^T = -F$），一般旋转下 $F$ 更不对称！将 $\tilde{\mathbf{u}}_2^T F \tilde{\mathbf{u}}_1 = 0$ 两边转置得 $\tilde{\mathbf{u}}_1^T F^T \tilde{\mathbf{u}}_2 = 0$，可见互换左右点时中间必须取转置 $F^T$。此外 $F$ 具有 7 个自由度，线性八点法至少需要 8 对非退化匹配点（非线性最小解亦需 7 对点），4 对点只够解共面单应矩阵 $H$。`)}
`));

cp('12','5','sfm-deep-3d','运动恢复结构（SfM） *','本质矩阵位姿分解与正深度筛选 · 单目尺度不确定性 · 增量式 PnP 注册与光束法平差',reading(H`
<p data-block-id="b-ch12-5-hook">想象你拿着一部普通手机绕着校园里的雕塑走了一圈，随手拍下三十张不同角度的照片——既没有摆棋盘格标定外参，也没有带激光测距仪，计算机能不能仅凭这三十张二维照片，同时猜出你拍每一张照片时所站的三维位置与朝向，并把整座雕塑的三维点云恢复出来？这项听起来如同魔术的技术，就是现代三维视觉的集大成者——<strong>运动恢复结构（Structure from Motion, SfM）</strong>。</p>

<h2 data-block-id="b-ch12-5-decomp-h2">1. 从本质矩阵 $E$ 分解相机位姿：四解筛选与单目尺度不确定性</h2>
<p data-block-id="b-ch12-5-decomp-p1">当手机内参 $K$ 已知（可由图像 EXIF 焦距信息估算或在自标定中联合优化）时，先由两幅初始视图的特征匹配对通过 RANSAC 八点法求出基础矩阵 $F$，左乘右乘内参即得本质矩阵 $E = K_2^T F K_1$。接下来通过对 $E$ 做奇异值分解（SVD）反解相对旋转 $R$ 与平移 $\mathbf{t}$，这里有两条极具物理启发性的基本定律：</p>
<ul data-block-id="b-ch12-5-cheirality">
  <li><strong>四组候选几何解与正深度手性检验（Cheirality Check）</strong>：由于对极方程 $\mathbf{p}_2^T E \mathbf{p}_1 = 0$ 是齐次式，$+E$ 与 $-E$ 完全等价（对应平移向量取 $+\mathbf{t}$ 或 $-\mathbf{t}$ 两个相反方向），加之旋转分解存在绕基线翻转 $180^\circ$ 的两种正交组合 $(R_1, R_2)$，代数分解总会同时吐出 <strong>$4$ 组候选位姿</strong>：$(R_1, +\mathbf{t}),\; (R_1, -\mathbf{t}),\; (R_2, +\mathbf{t}),\; (R_2, -\mathbf{t})$（见下图 a）。如何挑出唯一真实的那一组？只需拿一对匹配内点做一次三角化——在另外三组错误位姿下，交出的三维点要么落在左相机背后（$Z_1 \lt 0$），要么落在右相机背后（$Z_2 \lt 0$）；<strong>唯有使三维空间点同时位于两台相机正前方（$Z_1 \gt 0$ 且 $Z_2 \gt 0$）的那一组才是物理真解</strong>！</li>
  <li><strong>单目三维重建的全局尺度不确定性（Scale Ambiguity）</strong>：在 $\mathbf{p}_2^T ([\mathbf{t}]_\times R)\mathbf{p}_1 = 0$ 中，把平移基线 $\mathbf{t}$ 乘上 $10$ 倍、同时把整个三维场景放大 $10$ 倍，拍出来的两张照片每个像素都分毫不差（模型玩具汽车在 $0.3\text{ m}$ 外拍，与真汽车在 $3\text{ m}$ 外拍几何等价）！因此单靠纯单目图像只能恢复出平移的<strong>单位方向向量</strong> $\hat{\mathbf{t}} = \mathbf{t}/\|\mathbf{t}\|$，重建出的三维点云与真实物理世界相差一个全局比例常数 $\lambda$（工程中只需在场景里已知一段真实长度——如地面两块地砖间距，或融合手机 IMU 惯导加速度，即可瞬间锁定物理米制尺度）。</li>
</ul>
${cf('b-ch12-5-sfm-fig','ch12-5-sfm-depth-overview','本质矩阵位姿恢复与增量式运动恢复结构（SfM）全流程：(a) 本质矩阵 E 分解产生的 4 种相机相对位姿中，仅有一组满足三维点同时处于两相机正前方（正深度手性检验）；(b) 从双视图初始化到逐帧 PnP 位姿注册与光束法平差（Bundle Adjustment）的增量式三维重建闭环')}

<h2 data-block-id="b-ch12-5-inc-h2">2. 多视角增量式 SfM 与光束法平差（Bundle Adjustment）</h2>
<p data-block-id="b-ch12-5-inc-p1">有了前两张种子照片恢复出的相机位姿与第一批稀疏三维点云，扩展到几十、几百张照片便沿着上图 (b) 的<strong>增量式 SfM（Incremental SfM，如开源标杆 COLMAP）</strong>循环推进：</p>
<ol data-block-id="b-ch12-5-inc-steps">
  <li><strong>新视角注册（PnP 问题）</strong>：引入第 $3$ 张与前两张有重叠的照片，其中的许多二维特征点已经在前两张图里算出了对应的三维空间坐标！“已知一组三维空间点及其在新图像上的二维投影像素，求解这台新相机外参 $(R_3, \mathbf{t}_3)$”在计算机视觉中称为 <strong>PnP（Perspective-n-Point）问题</strong>（已知内参时最少仅需 3 对点即 P3P，配合 RANSAC 即可稳健定位新相机）；</li>
  <li><strong>三角化扩充点云</strong>：新相机站稳位置后，将它与老相机之间新出现的二维匹配点继续做三角化，让三维点云像滚雪球一样不断向外生长；</li>
  <li><strong>光束法平差（Bundle Adjustment, BA）</strong>：一帧接一帧递推累加难免产生误差漂移（绕雕塑走一圈回来首尾接不上）。因此每并入若干新图像，就要把<strong>所有已注册相机的位姿 $\{R_j, \mathbf{t}_j\}$ 与所有三维点坐标 $\{\mathbf{P}_i\}$ 当作联合优化变量</strong>，调整它们使每个三维点投回各张照片的预测像素 $\pi(K_j, R_j, \mathbf{t}_j, \mathbf{P}_i)$ 与实际观测像素 $\mathbf{u}_{ij}$ 之间的<strong>全局重投影误差平方和最小</strong>：
  ${formula('b-ch12-5-ba-eq',H`\min_{\{R_j,\mathbf{t}_j\},\,\{\mathbf{P}_i\}} \; \sum_{j}\sum_{i \in \mathcal{V}_j} \rho\!\left(\bigl\|\mathbf{u}_{ij} - \pi(K_j, R_j, \mathbf{t}_j, \mathbf{P}_i)\bigr\|_2^2\right)`)}
  因为连接空间点与各相机光心的成千上万条视线就像一束束光线（Bundles of Light Rays），同时微调所有光束使其严丝合缝交汇的过程便得名“光束法平差”。而由 SfM 恢复出的相机位姿与稀疏点云，也将直接作为第 14 章三维高斯泼溅（3DGS）新视角渲染的几何起点。</li>
</ol>
${disclosure('扩展阅读：同时优化几百台相机与几十万个三维点，光束法平差（BA）为什么不会算崩？（稀疏舒尔补消元）',H`
<p data-block-id="b-ch12-5-schur-ext">设场景有 $m$ 台相机（每台 $6$ 维位姿）和 $n$ 个三维空间点（每点 $3$ 维坐标，通常 $n \gg m$ 达数十万维），直接对 $(6m + 3n)$ 维海森近似矩阵 $J^TJ$ 求逆需要不可思议的 $O(n^3)$ 算力！好在<strong>第 $i$ 个空间点的重投影误差只跟拍到它的那几台相机以及它自己的坐标有关，与其余几十万个空间点毫无交叉偏导</strong>——这使得高斯—牛顿正规方程右下角的“点对点”子块是一个极易求逆的<strong>$3\times 3$ 分块对角稀疏矩阵</strong>。利用线性代数中的<strong>舒尔补（Schur Complement）消元技巧</strong>，可先在 $O(n)$ 线性时间内把全部三维点变量解析消去，只解一个规模极小的 $6m \times 6m$ 相机位姿方程组再回代求点，从而让普通笔记本电脑也能在数秒至数分钟内完成大规模光束法平差。</p>`)}
${reviewHeading('b-ch12-5-review')}
${quiz('sfm-scale-cheirality-quiz',H`在仅使用一台已标定内参 K 的单目相机拍摄多张不同视角照片进行运动恢复结构（SfM）三维重建时，下列判断正确的是：`,['通过对本质矩阵 E 做奇异值分解可以直接唯一得到 1 组相机旋转与平移 (R, t)，并且能直接测出雕塑以毫米为单位的绝对真实高度','本质矩阵 E 分解会产生 4 组候选 (R, t)，需利用三维点同时位于两相机正前方的正深度条件筛出唯一真解；且纯单目 SfM 重建出的三维模型与真实物理尺寸之间存在一个未知的全局尺度因子','光束法平差（Bundle Adjustment）只优化相机内参矩阵 K，不改变三维空间点的坐标与相机外参位姿'],1,H`本质矩阵分解固有产生 4 组代数解，必须借助<strong>正深度手性检验（$Z_1\gt 0, Z_2\gt 0$）</strong>锁定唯一物理有效位姿；同时由于平移基线 $\mathbf{t}$ 与空间深度 $Z$ 同乘任意正数 $\lambda$ 不改变任何像素投影，纯单目 SfM 天然具有<strong>全局尺度不确定性</strong>。而光束法平差正是联合优化所有相机位姿与三维点坐标以最小化全局重投影误差的核心后端步骤。`)}
`));

cp('12','6','deep-stereo-vision','深度学习在立体视觉中的应用 *','立体视觉的四大技术路线演进 · 双目 4D 代价体匹配（PSMNet） · 单目深度基础模型（Depth Anything） · 表面法线几何耦合 · 免标定三维点图（DUSt3R）',reading(H`
<p data-block-id="b-ch12-6-hook">前面五节建立的经典多视图几何严谨而优美，但在真实工程落地中始终面临三道绕不开的物理高墙：第一，遇到<strong>纯白墙面、玻璃反光或细密镂空栏杆</strong>时，局部灰度窗口缺乏纹理差异，传统双目匹配立刻出现大片空洞；第二，如果手头<strong>只有一张单目照片</strong>，没有第二条视线做三角化，纯几何方程便彻底无解；第三，传统 SfM 需要串行走完“特征点匹配 $\to$ 对极几何 $\to$ 位姿分解 $\to$ 光束法平差”长链条，一旦相机未标定或视角重叠极少便极易中断。</p>
<p data-block-id="b-ch12-6-roadmap-lead">现代深度学习并不是抛弃三维几何，而是<strong>沿着“对输入相机与视角条件由严到宽层层松绑”的主线，开辟出四条相辅相成的技术路线</strong>：</p>

<figure data-block-id="b-ch12-6-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 156" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="深度学习在立体与三维视觉中的四大技术路线演进图">
  <defs>
    <marker id="st-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="12" y="16" width="172" height="124" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="98" y="38" font-size="11.4" font-weight="700" fill="#176d67">① 已标定双目深度匹配</text>
    <text x="98" y="56" font-size="9.7" fill="#466960">输入：行对齐左右双目图</text>
    <line x1="24" y1="67" x2="172" y2="67" stroke="#cde0d9"/>
    <text x="98" y="86" font-size="9.8" fill="#223e37">平移拼接建 4D 特征代价体</text>
    <text x="98" y="103" font-size="9.8" fill="#223e37">+ 3D CNN 上下文填平白墙</text>
    <text x="98" y="124" font-size="9.7" font-weight="700" fill="#176d67">代表：PSMNet / RAFT-Stereo</text>

    <path d="M184,78 L202,78" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#st-arr)"/>

    <rect x="204" y="16" width="172" height="124" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="290" y="38" font-size="11.4" font-weight="700" fill="#27477a">② 单目深度估计大模型</text>
    <text x="290" y="56" font-size="9.7" fill="#3a5278">输入：任意单张无标定照片</text>
    <line x1="216" y1="67" x2="364" y2="67" stroke="#ced9ec"/>
    <text x="290" y="86" font-size="9.8" fill="#1f3456">仿射不变逆深度损失混训</text>
    <text x="290" y="103" font-size="9.8" fill="#1f3456">+ 千万无标签图师生自训练</text>
    <text x="290" y="124" font-size="9.7" font-weight="700" fill="#27477a">代表：MiDaS → Depth Anything</text>

    <path d="M376,78 L394,78" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#st-arr)"/>

    <rect x="396" y="16" width="166" height="124" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="479" y="38" font-size="11.4" font-weight="700" fill="#9c4c27">③ 单目表面法线几何感知</text>
    <text x="479" y="56" font-size="9.7" fill="#6f5344">输入：单张图像 → 单位法向量</text>
    <line x1="408" y1="67" x2="550" y2="67" stroke="#e6d5c8"/>
    <text x="479" y="86" font-size="9.8" fill="#473226">摆脱绝对距离尺度依赖，</text>
    <text x="479" y="103" font-size="9.8" fill="#473226">敏锐捕捉局部曲率与平面折角</text>
    <text x="479" y="124" font-size="9.7" font-weight="700" fill="#9c4c27">深度—法线正交一致性耦合</text>

    <path d="M562,78 L580,78" fill="none" stroke="#176d67" stroke-width="1.7" marker-end="url(#st-arr)"/>

    <rect x="582" y="16" width="166" height="124" rx="7" fill="#f3effa" stroke="#6b52ae" stroke-width="1.6"/>
    <text x="665" y="38" font-size="11.4" font-weight="700" fill="#523a96">④ 免标定端到端三维点图</text>
    <text x="665" y="56" font-size="9.7" fill="#56477e">输入：未知内外参的多张照片</text>
    <line x1="594" y1="67" x2="736" y2="67" stroke="#d5cce9"/>
    <text x="665" y="86" font-size="9.8" fill="#322653">跳过分步标定与对极三角化</text>
    <text x="665" y="103" font-size="9.8" fill="#322653">交叉注意力直出统一系 3D 点图</text>
    <text x="665" y="124" font-size="9.7" font-weight="700" fill="#523a96">代表：DUSt3R 新范式</text>
  </g>
</svg>
<figcaption>深度学习重塑立体与三维视觉的四大技术路线：从已标定双目代价体正则化，逐步走向单目相对深度/表面法线基础模型，直至免标定直接回归三维点图</figcaption>
</figure>

<h2 data-block-id="b-ch12-6-depth-h2">1. 路线一：深度双目立体匹配——用四维特征代价体与上下文填平弱纹理区</h2>
<p data-block-id="b-ch12-6-stereo-p1">在已完成极线行对齐的双目相机中，为左图每个像素 $(u,v)$ 寻找右图同名点 $(u - d, v)$ 就是在一维水平线上搜索最佳视差 $d$。传统局部算法直接拿 $5\times 5$ 原始像素灰度块去算差值，一碰到纯白墙面（处处灰度都是 $240$）就彻底迷失。以经典里程碑 <strong>PSMNet（金字塔立体匹配网络，Chang &amp; Chen, CVPR 2018）</strong> 为代表的深度双目架构（见下图），用三步结构化设计攻克了弱纹理难题：</p>
${cf('b-ch12-6-psm-fig','ch12-6-psmnet-stereo-arch','深度双目立体匹配代表模型 PSMNet 原论文架构（Chang & Chen, CVPR 2018）：左右视图先经共享权重的 CNN 与多尺度空间金字塔池化（SPP）提取富含上下文的特征图，再按候选视差逐格平移拼接为四维代价体（Cost Volume），由沙漏型三维卷积（Stacked Hourglass 3D CNN）做空间—视差联合正则化并软加权回归连续视差')}
<ol data-block-id="b-ch12-6-psm-steps">
  <li><strong>孪生多尺度上下文特征提取</strong>：左右两幅图共享同一个 CNN 与空间金字塔池化（SPP，左下红框，$8\times 8$ 至 $64\times 64$ 多级池化并拼接），使哪怕位于白墙正中央的像素特征也编码了四周门框和踢脚线的宏观上下文；</li>
  <li><strong>平移拼接构建四维特征代价体（4D Cost Volume）</strong>：不再急着拿点积压扁成一个匹配分数，而是把右图特征沿水平视差维度 $d \in [0, D_{\max}]$ 逐格平移，与左图特征直接拼接成形状为“<strong>高度 $\times$ 宽度 $\times$ 候选视差数 $\times$ 双倍通道数</strong>”的四维立方体；</li>
  <li><strong>沙漏型 3D CNN 正则化与可微软期望回归</strong>：调用多级编码—解码 <strong>3D CNN</strong>（右下黄框）在 $(x, y, d)$ 三个维度上同步聚合邻域一致性，最后对各候选视差概率做加权期望 $\hat{d} = \sum_{d=0}^{D_{\max}} d \cdot \sigma(-c_d)$ 直接输出平滑亚像素视差图（近年 <code>RAFT-Stereo</code> 更进一步改用 13.3 节将详述的轻量 GRU 循环查表替代耗显存的 3D CNN，实现高分辨率边缘锐利匹配）。</li>
</ol>

<h2 data-block-id="b-ch12-6-mono-h2">2. 路线二：单目深度估计基础模型——仿射不变损失与千万级无标注自训练</h2>
<p data-block-id="b-ch12-6-mono-lead"><strong>闭上一只眼没了双目视差，人类为什么照样不会撞墙？</strong>因为单张照片里其实藏满了透视平行线汇聚、近物遮挡远物、熟知物体常见大小（汽车约 $4.5$ 米、人高约 $1.7$ 米）以及光影空气透视等丰富的单目线索！然而早期单目深度网络只要换一个新场景就会失效，卡脖子难题在于<strong>跨数据集焦距与尺度的不可调和</strong>（室内外照片混自几千种不同焦距手机和立体电影，绝对米制根本无法直接拼在一起训练）。</p>
<p data-block-id="b-ch12-6-da-p1">这一僵局先后被两步关键创新彻底打破：首先，<strong>MiDaS</strong>（Ranftl et al., 2020）提出<strong>仿射（尺度与平移）不变逆深度损失</strong>——先将每张图的预测视差与真值视差各自减去中位数并除以平均绝对偏差归一化到统一无量纲区间再算误差，一举打通了十余个异构三维数据集联合训练；紧接着，<strong>Depth Anything（V1 / V2，Yang et al., CVPR / NeurIPS 2024）</strong>用下图所示的<strong>大规模无标注师生自训练架构</strong>将其推向了零样本视觉基础模型：</p>
${cf('b-ch12-6-da-arch-fig','ch12-6-depth-anything-arch','单目深度估计基础模型 Depth Anything 师生自监督训练框架（Yang et al., CVPR 2024）：上排先在有深度真值数据集（及精细三维合成渲染图）上训出教师模型；下排用教师模型为 6200 万张互联网无标注图像生成伪深度标签，向学生模型输入施加了强色彩与空间拼接扰动 S 的图像并约束其保持 DINOv2 高层语义特征')}
<p data-block-id="b-ch12-6-da-p2">注意上图中让“学生超越老师”的两处点睛设计：如果只是拿老师给 $6200$ 万张无标签图打的伪标签原样喂给学生，学生顶多学到和老师一样好。Depth Anything 一方面在学生输入端施加<strong>强色彩失真与随机区域拼接扰动 $\mathbf{S}$</strong>（迫使学生不能死记局部颜色捷径，必须结合全局几何上下文推理深度），另一方面用虚线弧箭头施加<strong>语义特征对齐约束（Semantic Preservation）</strong>，继承自监督大模型 DINOv2 对物体整体的理解力。正因如此，最终模型不仅能看穿镂空铁桥与玻璃桌面反光，甚至面对下图第 4 列纯黑白二维手绘房间线稿，也能准确推理出床铺与墙面的三维远近层次：</p>
${cf('b-ch12-6-fig','ch12-6-monocular-depth','单目深度估计基础模型 Depth Anything V2 在镂空铁桥、室内反射桌面、复杂人群、纯二维线稿及微距蝴蝶上的稠密相对深度预测效果（Yang et al., NeurIPS 2024）')}

<h2 data-block-id="b-ch12-6-normal-h2">3. 路线三：单目表面法线估计与深度—法线几何一致性</h2>
<p data-block-id="b-ch12-6-normal-p1">深度图 $Z(u,v)$ 告诉你“每个像素离镜头有多远”，但在三维曲面重建与机器人吸盘抓取规划中，深度图上哪怕几毫米的微弱高频噪点，一求导换算成表面倾角就会变成坑坑洼洼的假折痕！为此，第三条路线直接从图像逐像素回归三维表面局部切平面的<strong>单位外法向量</strong> $\mathbf{n}(u,v) = (n_x, n_y, n_z)^T$（满足 $\|\mathbf{n}\|_2 = 1$），并按标准线性映射编码为彩色图（通过最小化预测法线与真值法线的夹角余弦损失训练）：</p>
${formula('b-ch12-6-normal-eq',H`(R,\, G,\, B) = \left(\frac{n_x + 1}{2},\; \frac{n_y + 1}{2},\; \frac{n_z + 1}{2}\right) \in [0, 1]^3,\qquad \mathcal{L}_{\mathrm{normal}} = \arccos\!\bigl(\hat{\mathbf{n}}^T \mathbf{n}_{\mathrm{gt}}\bigr)`)}
${cf('b-ch12-6-normal-fig','ch12-6-surface-normals','逆深度图与表面法线图的几何互补对照：(a) 单目着色曲面输入；(b) 像素级逆深度图 1/Z(u,v) 反映远近距离；(c) 表面单位法向量伪彩色图对平面朝向恒定、对曲率反转与棱角折痕高度敏锐；(d) 单位法向量球面方向色盘')}
<p data-block-id="b-ch12-6-normal-props">对照上图 (b) 与 (c) 立刻就能领悟为什么深度与法线天生是一对黄金搭档：<strong>一整面从 $2\text{ m}$ 延伸到 $8\text{ m}$ 的倾斜平墙，深度值由近到远剧烈变化，但它的单位法向量在整面墙上处处恒为同一颜色；一旦遇到两面墙交界的直角折痕，深度连续但法线颜色瞬间跳变！</strong>在数学上，表面法线必须严格垂直于三维曲面 $\mathbf{P}(u,v)=Z(u,v)K^{-1}\tilde{\mathbf{u}}$ 的两条偏导切向量（$\mathbf{n} \propto \frac{\partial \mathbf{P}}{\partial u}\times\frac{\partial \mathbf{P}}{\partial v}$），利用预测法线场去反向积分约束深度图，已成为消除单目/双目深度表面波纹的标准几何精修手段。</p>

<h2 data-block-id="b-ch12-6-flow-frontier-h2">4. 路线四：免标定端到端三维点图新范式（DUSt3R）及与光流的内在统一</h2>
<p data-block-id="b-ch12-6-dust3r-p">回顾 <a href="#epipolar-geometry">12.4</a>～<a href="#sfm-deep-3d">12.5 节</a>，传统多视图三维重建必须一步接一步串行闯关：“SIFT 提点 $\to$ 匹配 + RANSAC 求 $F$ $\to$ 乘内参 $K$ 分解位姿 $\to$ 三角化 $\to$ 光束法平差 $\to$ 稠密匹配”。只要事先不知道相机焦距内参 $K$，或者两张照片拍摄夹角太大、重叠区全是白墙找不出 $8$ 对好点，整条流水线在第一步就会直接卡壳！</p>
<p data-block-id="b-ch12-6-dust3r-p2">2024 年 Wang 等人提出的里程碑模型 <strong>DUSt3R（Dense Unconstrained Stereo 3D Reconstruction，CVPR 2024）</strong>彻底打破了这一分步桎梏，开创了<strong>免标定端到端三维点图（Pointmap）直接回归范式</strong>（见下图）：</p>
${cf('b-ch12-6-dust3r-fig','ch12-6-dust3r-pointmap-arch','免标定端到端三维重建代表架构 DUSt3R（Wang et al., CVPR 2024）：输入两张完全未知内外参的图像 I₁, I₂，先经共享权重 ViT 编码器提取特征，再送入全程通过交叉注意力双向交换几何信息的双分支 Transformer 解码器，直接预测统一表达在相机 1 坐标系下的两幅稠密三维点图 X^(1,1), X^(2,1) 及逐像素置信度')}
<p data-block-id="b-ch12-6-dust3r-explain">看懂上图右侧的红蓝点云，就能体会这一架构设计的精妙之处：给定任意两张未知相机焦距与位姿的照片 $I_1, I_2$，共享 ViT 编码后进入两条时刻通过<strong>交叉注意力（Information Sharing）互相比对视野</strong>的 Transformer 解码支路，网络根本不猜中间的 $K, E, F$ 矩阵，而是直接为两张图的每一个像素 $(u,v)$ 输出一个三维坐标 $(X,Y,Z)$——称为<strong>三维点图（Pointmap）</strong>，且<strong>关键在于强制两张图的点图全部统一表达在第 1 台相机的同一个三维坐标系下（$X^{1,1}$ 与 $X^{2,1}$）</strong>！这样一来，两张照片的三维点云一出炉就已经天然在同一个空间里对齐拼好了；相机焦距内参、第 2 台相机的相对旋转平移位姿乃至两图之间的稠密像素匹配，反而全都变成了从这张三维点图上一秒钟就能顺手反解出来的几何副产品！</p>
<p data-block-id="b-ch12-6-flow-link">最后留下一座通往下一章的桥梁：如果把双目相机“同一时刻、左右两个位置”拍的两张静态图，换成单台相机“相邻两个时刻 $t$ 与 $t+\Delta t$”拍的动态视频帧，寻找同名像素的一维水平视差 $d(u,v)$ 就自然推广成了二维平面上的<strong>瞬时像素运动位移场 $(u, v)$——即光流（Optical Flow）</strong>，我们将在<strong>第 13 章</strong>继续揭开运动分析的奥秘。</p>

${disclosure('扩展阅读：立体与三维视觉前沿扩展谱系（公制单目深度、扩散先验深度与多视图几何基础模型）',H`
<ul data-block-id="b-ch12-6-frontier-ext">
  <li><strong>从相对深度迈向零样本真实物理米制深度（Metric3D / Depth Pro）</strong>：仿射不变模型（如 MiDaS / Depth Anything 基础版）输出的是无量纲相对远近，因为“用长焦拍 $10$ 米外的人”与“用广角拍 $3$ 米外的人”画面大小几乎一样。<code>Metric3D</code> 通过把不同相机照片重采样变换到虚拟统一焦距的<strong>规范相机空间（Canonical Camera Space）</strong>消除焦距歧义，<code>Depth Pro</code> 则结合多尺度 ViT 从单图同时预测焦距与具有锐利毛发边界的绝对米制深度。</li>
  <li><strong>借用文生图扩散先验与几何归纳偏置（Marigold 与 DSINE）</strong>：<code>Marigold</code>（CVPR 2024）直接微调预训练文生图扩散模型（Stable Diffusion）潜空间去噪器生成高精细度单目深度；而在表面法线估计中，<code>DSINE</code>（CVPR 2024）显式向网络注入每像素相机射线方向编码与分段平面法线旋转约束，以极高数据效率在尖锐折角上超越了纯暴力堆参数的通用网络。</li>
  <li><strong>从双视图 DUSt3R 到任意多视图前馈三维大模型（MASt3R / VGGT）</strong>：<code>MASt3R</code> 在 DUSt3R 点图头旁增设了局部特征匹配头以强化亚像素度量精度；而最新的 <strong><code>VGGT</code>（Visual Geometry Grounded Transformer, CVPR 2025）</strong>更将双视图交叉注意力扩展至一次性输入数十张无标定照片，单次前馈即可在数秒内同步吐出全部相机的内外参、稠密深度图与全局一致三维点云。</li>
</ul>`)}

${reviewHeading('b-ch12-6-review')}
${quiz('deep-stereo-normal-quiz',H`关于深度学习在双目立体匹配（如 PSMNet）、单目深度估计（如 MiDaS / Depth Anything）、表面法线估计以及免标定三维点图（DUSt3R）中的核心机理，下列叙述<strong>正确</strong>的是：`,['在标准表面法线 RGB 伪彩色编码 (R,G,B) = (n+1)/2 下，一面距离相机从 2 米平滑延伸到 8 米的平坦侧墙，其表面法线颜色会随着深度 Z 的增大由亮变暗剧烈渐变','PSMNet 通过构建四维特征代价体并用 3D CNN 聚合空间上下文填平弱纹理区；Depth Anything 借助仿射不变逆深度损失与千万级无标注图强扰动师生自训练实现跨场景泛化；DUSt3R 则通过双分支交叉注意力直接在第一台相机的统一坐标系下回归两视图的稠密三维点图，无需预先标定相机内参','DUSt3R 在推理前必须先用张正友棋盘格离线标定出精确的相机内参矩阵 K 并用八点法算出基础矩阵 F，否则无法运行网络前向传播'],1,H`平坦墙面各处的局部切平面朝向处处相同，因此尽管深度 $Z$ 从 $2\text{ m}$ 变到 $8\text{ m}$，其<strong>单位表面法向量 $\mathbf{n}$ 恒定不变</strong>，法线颜色均匀一致；<strong>PSMNet</strong> 依托四维特征代价体与沙漏 3D CNN 化解无纹理白墙歧义；<strong>Depth Anything</strong> 依托仿射不变损失与强扰动师生自训练突破单目跨场景泛化；而 <strong>DUSt3R</strong> 的核心革新正在于<strong>免除预标定相机内外参</strong>，直接端到端预测统一在相机 1 坐标系下的三维点图。`)}
`));
