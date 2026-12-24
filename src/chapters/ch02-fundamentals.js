/* 第 2 章：数字图像基础 */
'use strict';

cp('2','0','ch2-intro','数字图像基础导读','离散网格建模 · 采样量化、像素邻接与数据类型',reading(H`
<p data-block-id="b-ch2-intro-lead">第 1 章指出，计算机里的数字图像本质上是一张有限尺寸的二维数值表格。但在动手编写任何滤波、分割或测量程序之前，我们必须先把这张“数字棋盘”的三条底层规则立稳：<strong>连续的自然光是如何离散成有限整数的？棋盘格上的像素怎样才算彼此相连？程序里的不同数组类型与屏幕看到的明暗之间又有什么换算关系？</strong>本章的三个小节正是围绕这三个基础问题依次展开。</p>

<figure data-block-id="b-ch2-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 132" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第2章从连续光场到数字图像矩阵与屏幕显示的逻辑主线">
  <defs>
    <marker id="ch2-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#35584f"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <rect x="18" y="26" width="144" height="78" rx="7" fill="#ffffff" stroke="#cbd6ce" stroke-width="1.5"/>
    <text x="90" y="54" font-size="13" font-weight="600" fill="#1c3039">连续物理光场</text>
    <text x="90" y="75" font-size="11" fill="#5d6f67">镜头聚焦与光电传感</text>
    <text x="90" y="92" font-size="10.5" fill="#7a8b83">f_c(x, y)</text>

    <line x1="162" y1="65" x2="196" y2="65" stroke="#35584f" stroke-width="1.8" marker-end="url(#ch2-arr)"/>

    <rect x="200" y="26" width="160" height="78" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="280" y="51" font-size="13" font-weight="700" fill="#176d67">2.1 采样与量化</text>
    <text x="280" y="72" font-size="11" fill="#35584f">位置离散化 (M×N 网格)</text>
    <text x="280" y="90" font-size="11" fill="#35584f">亮度离散化 (L = 2^b 级)</text>

    <line x1="360" y1="65" x2="394" y2="65" stroke="#35584f" stroke-width="1.8" marker-end="url(#ch2-arr)"/>

    <rect x="398" y="26" width="154" height="78" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="475" y="51" font-size="13" font-weight="700" fill="#176d67">2.2 坐标与连通性</text>
    <text x="475" y="72" font-size="11" fill="#35584f">行列索引 vs. 平面坐标</text>
    <text x="475" y="90" font-size="11" fill="#35584f">三种距离 · 4 / 8 / m 邻接</text>

    <line x1="552" y1="65" x2="586" y2="65" stroke="#35584f" stroke-width="1.8" marker-end="url(#ch2-arr)"/>

    <rect x="590" y="26" width="132" height="78" rx="7" fill="#f6f2eb" stroke="#b97443" stroke-width="1.6"/>
    <text x="656" y="51" font-size="13" font-weight="700" fill="#8f4e22">2.3 存储与显示</text>
    <text x="656" y="72" font-size="11" fill="#5c4b3e">四类图像与容量计算</text>
    <text x="656" y="90" font-size="11" fill="#5c4b3e">浮点精度与显示标尺</text>
  </g>
</svg>
<figcaption>第 2 章知识串联：从光学成像数字化，到离散网格上的几何关系，再到数组存储、数值运算与屏幕映射</figcaption>
</figure>

<h2 data-block-id="b-ch2-intro-logic">全章三节的递进关系</h2>
<p data-block-id="b-ch2-intro-s1">首先，<a href="#sampling">2.1 节（图像获取、采样与量化）</a>交代数字矩阵的源头：连续光强变成整数数组要经历<strong>空间采样</strong>（决定有多少行多少列像素）与<strong>灰度量化</strong>（决定每个像素分多少级明暗）两道离散化手续。采样过稀会让边缘退化为锯齿块，量化位数过少则会在平滑渐变区造成阶梯状“伪轮廓”；同时光学镜头自身的波动衍射决定了物理分辨极限，并非单靠把像素切小就能无限提升清晰度。</p>
<p data-block-id="b-ch2-intro-s2">拿到离散像素网格后，<a href="#pixel-relations">2.2 节（坐标、距离与连通性）</a>建立网格内部的几何秩序：在连续平面上一条斜线天然连通，但在方格网上两个斜对角接触的前景像素算不算连在一起、会不会同时把两侧的背景也意外连成一片？本节梳理矩阵行列下标与直角坐标的对应关系，定义欧氏距离、城市街区距离（$D_4$）与棋盘距离（$D_8$），并引入 $4$-邻接、$8$-邻接与消除对角通路歧义的 $m$-邻接——这些定义是后续形态学连通分量、孔洞填充、区域生长与边界追踪的共同语言。</p>
<p data-block-id="b-ch2-intro-s3">最后，<a href="#image-data">2.3 节（图像类型、存储与数值范围）</a>落到编程实践：辨析二值、灰度、RGB 真彩色与索引色表四类图像的数据组织及存储字节计算，并重点提醒两个初学者写代码极易踩中的隐患——一是直接在 8 位无符号整数（<code>uint8</code>）上做加减乘除引发的上下限截断，二是同一矩阵因显示函数标尺不同（固定 <code>[0, 255]</code> vs. 自动线性拉伸 vs. 伪彩色表）呈现出截然不同的视觉明暗。</p>

<h2 data-block-id="b-ch2-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch2-goal-1">区分空间采样与灰度量化的物理含义，能判断下采样锯齿与低比特量化伪轮廓的成因，并计算未压缩图像的存储容量。</li>
  <li data-block-id="b-ch2-goal-2">熟练计算像素间的欧氏距离、$D_4$ 距离与 $D_8$ 距离，能在小网格上准确判定 $4$-连通、$8$-连通与 $m$-连通路径及最短路长。</li>
  <li data-block-id="b-ch2-goal-3">养成“读入图像先转浮点型计算、输出前再按明确标尺映射或限幅”的编程习惯，能解释固定标尺与自动归一化显示的差异。</li>
</ul>

<h2 data-block-id="b-ch2-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch2-qp-list">
  <li><strong>成像传感器与 A/D 转换分工</strong>：光传感器（CCD/CMOS）将光信号转为模拟电信号，单个常规感光单元只能感测光强、获取彩色需配合滤光片（如 Bayer 阵列）或分光器件；模数转换器（ADC）负责把模拟电信号量化为数字量；典型并行读出的 CMOS 响应速度通常快于串行读出的 CCD。<a class="qp-ref" href="#sampling">2.1 节</a></li>
  <li><strong>灰度级范围与内存容量公式</strong>：$b$ 位无符号整型可表示 $L=2^b$ 种灰度级（取值 $0\sim 2^b-1$，如 8-bit 为 $0\sim 255$，12-bit 为 $0\sim 4095$）；未压缩像素数据占用内存为 $H \times W \times C \times (b/8)$ 字节（例：$100\times 200$ 三通道 <code>uint8</code> 图占 $60000\text{ B}$）。<a class="qp-ref" href="#sampling">2.1 节</a><a class="qp-ref" href="#image-data">2.3 节</a></li>
  <li><strong>清晰度与空间尺度的常见误区</strong>：像素数增多并不必然更清晰（成像清晰度还受光学衍射极限、像差、对焦与运动模糊制约，插值放大无法凭空恢复细节）；透视小孔成像中放大率随景深 $Z$ 变化，同一幅图中像素距离并不恒正比于真实物理距离。<a class="qp-ref" href="#sampling">2.1 节</a><a class="qp-ref" href="#pixel-relations">2.2 节</a></li>
  <li><strong>三种像素距离与度量公理</strong>：欧氏 $D_e=\sqrt{\Delta x^2+\Delta y^2}$、街区 $D_4=|\Delta x|+|\Delta y|$、棋盘 $D_8=\max(|\Delta x|,|\Delta y|)$ 恒满足 $D_8 \le D_e \le D_4$；三者均为合法度量，严格满足非负性、对称性 $D(p,q)=D(q,p)$ 与<strong>三角不等式</strong> $D(p,s) \le D(p,q)+D(q,s)$（切勿把不等号写反）。<a class="qp-ref" href="#pixel-relations">2.2 节</a></li>
  <li><strong>图像表示类型与整数运算截断</strong>：课程主要研究规则网格采样的<strong>像素图</strong>（区别于以几何参数描述路径与色块的 SVG 等矢量图）；常见 8 位彩色图在程序中表示为 $H \times W \times 3$ 的 <code>uint8</code> 数组，执行算术或滤波运算前须先转为浮点型，避免 <code>uint8</code> 越界截断与整除舍入。<a class="qp-ref" href="#image-data">2.3 节</a></li>
</ul>
${callout('b-ch2-intro-conv','全书坐标与数组下标约定','在程序矩阵中，图像按“先行后列”索引，原点位于左上角，行号向下递增（对应几何纵轴 y），列号向右递增（对应几何横轴 x）。注意 MATLAB 数组下标从 1 起算，而 Python（NumPy）与多数数学推导公式下标从 0 起算。')}
`));

cp('2','1','sampling','图像获取、采样与量化','光学成像获取 · CCD/CMOS 与拜耳阵列 · 空间采样与灰度量化 · 衍射极限',reading(H`
<p data-block-id="b-85211d178e3f4de4">当我们按下相机快门时，连续分布的自然光究竟是如何变成计算机里的一串整数的？如下图所示，场景物体反射或发射的光能经过光学成像系统（镜头）汇聚到内部像平面上，再由二维感光传感器阵列与模数转换电路将连续光场转变为有限行列的离散数字图像。<strong>如果你好奇三维物体上的一个点最终会落在图像的哪一个像素，我们将在<a href="#pinhole-camera-distortion">第 12.1 节</a>从经典的针孔相机模型与透镜畸变开始系统讨论；在本章中，我们先聚焦于光强落在像平面之后的数字化表示基础。</strong></p>
${cf('b-ch2-image-acquisition','ch2-image-acquisition','光学成像与数字图像获取过程示意图：光源照明场景，经光学系统投影至内部像平面并采样量化为二维数字矩阵')}

<h2 data-block-id="b-ch2-photosensor-heading">光传感器：CCD、CMOS 与拜耳滤光片阵列</h2>
<p data-block-id="b-ch2-sensor-intro">把汇聚到像平面上的连续光强变成计算机可读的数字，依靠两级核心器件接力完成：首先是<strong>光传感器（Photosensor）</strong>——成千上万个微小的光电二极管吸收光子能量，将其转化为成比例的电荷或电压模拟信号；随后由<strong>模数转换器（ADC）</strong>读取模拟电信号，将其量化并编码为二进制数字。现代数字成像系统最常用的固态光传感器主要有两类工艺：</p>
<ul data-block-id="b-ch2-ccd-cmos-list">
  <li><strong>CCD（电荷耦合器件，Charge-Coupled Device）</strong>：各像素光电二极管积累的电荷沿着垂直与水平移位寄存器依次“接力串行”传递到芯片角落的公共放大器统一读出，像素一致性好、噪声低，但串行转移耗电较大、读出速度较慢；</li>
  <li><strong>CMOS（互补金属氧化物半导体，Complementary Metal-Oxide Semiconductor）</strong>：每个像素单元旁直接集成微型放大器与选通开关，可通过金属总线<strong>并行直接读出</strong>电压信号，具备响应速度快、功耗低、易于与 ADC 集成在同一芯片上的优势，已成为如今手机、单反与工业相机的主流传感器。</li>
</ul>
<figure data-block-id="b-ch2-ccd-cmos-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 660 226" style="width:100%;max-width:650px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="CCD 串行电荷转移与 CMOS 像素级并行读出结构原理对比">
  <defs>
    <marker id="ccd-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
    <marker id="cmos-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#b35326"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif">
    <!-- Left panel: CCD -->
    <text x="165" y="24" font-size="13" font-weight="700" fill="#176d67" text-anchor="middle">CCD：串行电荷逐级转移读出</text>
    <g transform="translate(26,38)">
      <!-- 3x3 pixel wells -->
      <rect x="0" y="0" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="21" y="20" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>
      <rect x="52" y="0" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="73" y="20" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>
      <rect x="104" y="0" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="125" y="20" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>

      <rect x="0" y="46" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="21" y="66" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>
      <rect x="52" y="46" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="73" y="66" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>
      <rect x="104" y="46" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="125" y="66" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>

      <rect x="0" y="92" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="21" y="112" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>
      <rect x="52" y="92" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="73" y="112" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>
      <rect x="104" y="92" width="42" height="32" rx="4" fill="#e6f2ef" stroke="#176d67" stroke-width="1.3"/><text x="125" y="112" font-size="10.5" fill="#174c47" text-anchor="middle">PD</text>

      <!-- Vertical shift arrows -->
      <line x1="21" y1="33" x2="21" y2="44" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="73" y1="33" x2="73" y2="44" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="125" y1="33" x2="125" y2="44" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="21" y1="79" x2="21" y2="90" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="73" y1="79" x2="73" y2="90" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="125" y1="79" x2="125" y2="90" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="21" y1="125" x2="21" y2="138" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="73" y1="125" x2="73" y2="138" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>
      <line x1="125" y1="125" x2="125" y2="138" stroke="#176d67" stroke-width="1.5" marker-end="url(#ccd-arr)"/>

      <!-- Horizontal shift register -->
      <rect x="0" y="140" width="146" height="26" rx="4" fill="#cfe8e2" stroke="#176d67" stroke-width="1.4"/>
      <text x="73" y="157" font-size="10.5" font-weight="600" fill="#124a44" text-anchor="middle">水平移位寄存器 →</text>

      <!-- Common output amplifier & external ADC -->
      <line x1="146" y1="153" x2="168" y2="153" stroke="#176d67" stroke-width="1.6" marker-end="url(#ccd-arr)"/>
      <polygon points="170,138 202,153 170,168" fill="#176d67"/>
      <text x="181" y="157" font-size="9.5" font-weight="700" fill="#ffffff" text-anchor="middle">A</text>
      <text x="186" y="128" font-size="10" fill="#174c47" text-anchor="middle">公共放大器</text>

      <line x1="202" y1="153" x2="222" y2="153" stroke="#176d67" stroke-width="1.6" marker-end="url(#ccd-arr)"/>
      <rect x="224" y="138" width="54" height="30" rx="4" fill="#ffffff" stroke="#176d67" stroke-width="1.4"/>
      <text x="251" y="157" font-size="10.5" font-weight="600" fill="#1c3039" text-anchor="middle">ADC</text>
      <text x="251" y="128" font-size="10" fill="#546861" text-anchor="middle">片外模数</text>

      <text x="215" y="42" font-size="10.5" fill="#4f635c" text-anchor="middle">• 电荷像水桶接力</text>
      <text x="215" y="59" font-size="10.5" fill="#4f635c" text-anchor="middle">  逐行逐列移出</text>
      <text x="215" y="79" font-size="10.5" fill="#4f635c" text-anchor="middle">• 仅 1 个公共放大器</text>
      <text x="215" y="96" font-size="10.5" fill="#4f635c" text-anchor="middle">  一致性高、速度较慢</text>
    </g>

    <!-- Divider -->
    <line x1="330" y1="16" x2="330" y2="210" stroke="#dce4de" stroke-dasharray="4 4"/>

    <!-- Right panel: CMOS -->
    <text x="495" y="24" font-size="13" font-weight="700" fill="#b35326" text-anchor="middle">CMOS：像素内独立放大 + 并行读出</text>
    <g transform="translate(356,38)">
      <!-- 3x3 pixel + in-pixel amp -->
      <rect x="0" y="0" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="15" y="20" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="27" y="6" width="13" height="20" rx="2" fill="#d97a4a"/><text x="33.5" y="19" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>
      <rect x="54" y="0" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="69" y="20" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="81" y="6" width="13" height="20" rx="2" fill="#d97a4a"/><text x="87.5" y="19" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>
      <rect x="108" y="0" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="123" y="20" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="135" y="6" width="13" height="20" rx="2" fill="#d97a4a"/><text x="141.5" y="19" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>

      <rect x="0" y="46" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="15" y="66" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="27" y="52" width="13" height="20" rx="2" fill="#d97a4a"/><text x="33.5" y="65" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>
      <rect x="54" y="46" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="69" y="66" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="81" y="52" width="13" height="20" rx="2" fill="#d97a4a"/><text x="87.5" y="65" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>
      <rect x="108" y="46" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="123" y="66" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="135" y="52" width="13" height="20" rx="2" fill="#d97a4a"/><text x="141.5" y="65" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>

      <rect x="0" y="92" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="15" y="112" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="27" y="98" width="13" height="20" rx="2" fill="#d97a4a"/><text x="33.5" y="111" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>
      <rect x="54" y="92" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="69" y="112" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="81" y="98" width="13" height="20" rx="2" fill="#d97a4a"/><text x="87.5" y="111" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>
      <rect x="108" y="92" width="44" height="32" rx="4" fill="#fbefe6" stroke="#b35326" stroke-width="1.3"/><text x="123" y="112" font-size="10" fill="#6f3216" text-anchor="middle">PD</text><rect x="135" y="98" width="13" height="20" rx="2" fill="#d97a4a"/><text x="141.5" y="111" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">A</text>

      <!-- Column parallel buses connecting each row's A to column ADCs -->
      <line x1="33.5" y1="26" x2="33.5" y2="52" stroke="#b35326" stroke-width="1.3" stroke-dasharray="2 2"/>
      <line x1="33.5" y1="72" x2="33.5" y2="98" stroke="#b35326" stroke-width="1.3" stroke-dasharray="2 2"/>
      <line x1="33.5" y1="118" x2="33.5" y2="138" stroke="#b35326" stroke-width="1.4" marker-end="url(#cmos-arr)"/>
      <line x1="87.5" y1="26" x2="87.5" y2="52" stroke="#b35326" stroke-width="1.3" stroke-dasharray="2 2"/>
      <line x1="87.5" y1="72" x2="87.5" y2="98" stroke="#b35326" stroke-width="1.3" stroke-dasharray="2 2"/>
      <line x1="87.5" y1="118" x2="87.5" y2="138" stroke="#b35326" stroke-width="1.4" marker-end="url(#cmos-arr)"/>
      <line x1="141.5" y1="26" x2="141.5" y2="52" stroke="#b35326" stroke-width="1.3" stroke-dasharray="2 2"/>
      <line x1="141.5" y1="72" x2="141.5" y2="98" stroke="#b35326" stroke-width="1.3" stroke-dasharray="2 2"/>
      <line x1="141.5" y1="118" x2="141.5" y2="138" stroke="#b35326" stroke-width="1.4" marker-end="url(#cmos-arr)"/>

      <!-- Parallel Column ADCs -->
      <rect x="12" y="140" width="42" height="26" rx="4" fill="#f6d8c3" stroke="#b35326" stroke-width="1.3"/><text x="33" y="157" font-size="9.5" font-weight="600" fill="#6f3216" text-anchor="middle">ADC</text>
      <rect x="66" y="140" width="42" height="26" rx="4" fill="#f6d8c3" stroke="#b35326" stroke-width="1.3"/><text x="87" y="157" font-size="9.5" font-weight="600" fill="#6f3216" text-anchor="middle">ADC</text>
      <rect x="120" y="140" width="42" height="26" rx="4" fill="#f6d8c3" stroke="#b35326" stroke-width="1.3"/><text x="141" y="157" font-size="9.5" font-weight="600" fill="#6f3216" text-anchor="middle">ADC</text>

      <!-- Digital bus out -->
      <line x1="162" y1="153" x2="188" y2="153" stroke="#b35326" stroke-width="1.6" marker-end="url(#cmos-arr)"/>
      <rect x="190" y="138" width="88" height="30" rx="4" fill="#ffffff" stroke="#b35326" stroke-width="1.4"/>
      <text x="234" y="157" font-size="10.5" font-weight="600" fill="#1c3039" text-anchor="middle">片上数字输出</text>

      <text x="220" y="42" font-size="10.5" fill="#5e4b3f" text-anchor="middle">• 每像素内置微型放大器 A</text>
      <text x="220" y="59" font-size="10.5" fill="#5e4b3f" text-anchor="middle">  金属总线按列并行直读</text>
      <text x="220" y="79" font-size="10.5" fill="#5e4b3f" text-anchor="middle">• 列级并行 ADC 集成片上</text>
      <text x="220" y="96" font-size="10.5" fill="#5e4b3f" text-anchor="middle">  高速、低功耗、易集成</text>
    </g>
  </g>
</svg>
<figcaption>CCD（左：电荷逐级串行转移至公共放大器与片外 ADC）与 CMOS（右：像素级独立放大并经金属总线并行接入片上 ADC）读出结构对比（PD 为光电二极管，A 为放大器）</figcaption>
</figure>
<div class="image-pair">${cf('b-ch2-ccd-cmos-diag','ch2-ccd-chip','CCD 图像传感器芯片实物：陶瓷封装与引脚外露，中央暗区为二维感光像素阵列')}${cf('b-ch2-sensor-chip-fig','ch2-cmos-chip','CMOS 图像传感器芯片封装显微图：右侧为二维感光像素阵列，左侧同一硅片上直接集成片上读出与控制电路')}</div>
<p data-block-id="b-ch2-bayer-explain">需要特别牢记一条重要的物理事实：<strong>单个常规的 CCD 或 CMOS 感光单元只能感受入射光的强弱（光强），无法直接感受光的颜色！</strong>它输出的是入射光在传感器光谱响应范围内积分后的单一灰度电信号。为了让单片传感器拍出彩色照片，工程上通常在感光阵列正上方严丝合缝地覆盖一层按 $2\times 2$ 周期排列的彩色滤光片——最经典的便是<strong>拜耳滤光片阵列（Bayer Filter Array）</strong>：</p>
<figure data-block-id="b-ch2-bayer-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 640 212" style="width:100%;max-width:620px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="拜耳滤光片阵列（Bayer Filter Array）RGGB 排布与光电传感分层示意图">
  <g font-family="Segoe UI, system-ui, sans-serif">
    <!-- Left: 4x4 Bayer RGGB Mosaic -->
    <text x="122" y="24" font-size="12.5" font-weight="700" fill="#1c3039" text-anchor="middle">拜耳滤光片阵列（RGGB 排布）</text>
    <g transform="translate(42,36)" stroke="#ffffff" stroke-width="2">
      <!-- Row 0: R G R G -->
      <rect x="0" y="0" width="40" height="36" rx="3" fill="#d94e4e"/><text x="20" y="23" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">R</text>
      <rect x="40" y="0" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="60" y="23" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <rect x="80" y="0" width="40" height="36" rx="3" fill="#d94e4e"/><text x="100" y="23" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">R</text>
      <rect x="120" y="0" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="140" y="23" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <!-- Row 1: G B G B -->
      <rect x="0" y="36" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="20" y="59" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <rect x="40" y="36" width="40" height="36" rx="3" fill="#3877c6"/><text x="60" y="59" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">B</text>
      <rect x="80" y="36" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="100" y="59" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <rect x="120" y="36" width="40" height="36" rx="3" fill="#3877c6"/><text x="140" y="59" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">B</text>
      <!-- Row 2: R G R G -->
      <rect x="0" y="72" width="40" height="36" rx="3" fill="#d94e4e"/><text x="20" y="95" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">R</text>
      <rect x="40" y="72" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="60" y="95" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <rect x="80" y="72" width="40" height="36" rx="3" fill="#d94e4e"/><text x="100" y="95" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">R</text>
      <rect x="120" y="72" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="140" y="95" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <!-- Row 3: G B G B -->
      <rect x="0" y="108" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="20" y="131" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <rect x="40" y="108" width="40" height="36" rx="3" fill="#3877c6"/><text x="60" y="131" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">B</text>
      <rect x="80" y="108" width="40" height="36" rx="3" fill="#3a9d5d"/><text x="100" y="131" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">G</text>
      <rect x="120" y="108" width="40" height="36" rx="3" fill="#3877c6"/><text x="140" y="131" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" stroke="none">B</text>
      <!-- 2x2 unit highlight -->
      <rect x="0" y="0" width="80" height="72" rx="3" fill="none" stroke="#1c3039" stroke-width="2.4" stroke-dasharray="4 3"/>
    </g>
    <text x="122" y="198" font-size="10.8" fill="#546861" text-anchor="middle">2×2 重复单元：50% G、25% R、25% B</text>

    <!-- Arrow -->
    <line x1="226" y1="108" x2="274" y2="108" stroke="#176d67" stroke-width="2"/>
    <polygon points="274,108 265,103 265,113" fill="#176d67"/>
    <text x="250" y="96" font-size="10.5" font-weight="600" fill="#176d67" text-anchor="middle">分光 +</text>
    <text x="250" y="126" font-size="10.5" font-weight="600" fill="#176d67" text-anchor="middle">去马赛克</text>

    <!-- Right: Side-view physical stack -->
    <text x="454" y="24" font-size="12.5" font-weight="700" fill="#1c3039" text-anchor="middle">单像素分光成像流程</text>
    <g transform="translate(294,40)">
      <rect x="0" y="0" width="320" height="34" rx="5" fill="#fff8e8" stroke="#dfbe78"/>
      <text x="160" y="21" font-size="11.5" fill="#705118" text-anchor="middle">① 彩色入射自然光（混合红、绿、蓝等连续波段）</text>

      <rect x="0" y="44" width="320" height="34" rx="5" fill="#eef6f3" stroke="#7fb3a7"/>
      <text x="160" y="65" font-size="11.5" fill="#19524c" text-anchor="middle">② 拜耳滤光片：每格只放行 R / G / B 其中一个波段</text>

      <rect x="0" y="88" width="320" height="34" rx="5" fill="#f1f3f5" stroke="#9aa8b0"/>
      <text x="160" y="109" font-size="11.5" fill="#2c3c44" text-anchor="middle">③ 光电二极管 + ADC：记录单波段光强 → RAW 马赛克图</text>

      <rect x="0" y="132" width="320" height="32" rx="5" fill="#f8f1eb" stroke="#cf9877"/>
      <text x="160" y="152" font-size="11.5" font-weight="600" fill="#8b4623" text-anchor="middle">④ 去马赛克（Demosaicing）：邻域插值补全全彩 RGB</text>
    </g>
  </g>
</svg>
<figcaption>拜耳滤光片阵列（Bayer Filter Array）通过 2×2 RGGB 周期滤色使“只认光强”的光传感器能够分波段采集彩色信息</figcaption>
</figure>
<p data-block-id="b-ch2-bayer-why-green">在每个 $2\times 2$ 拜耳单元中，绿色（G）滤光片占了 $2$ 格（$50\%$），红色（R）和蓝色（B）各占 $1$ 格（各 $25\%$）——这是因为人眼视网膜对中波段绿光的亮度细节最为敏感。每个像素先只测出对应颜色的单通道光强（相机原始 RAW 图像本质上就是一张单通道马赛克矩阵），随后由图像信号处理器（ISP）结合周围邻居的红、绿、蓝读数执行<strong>去马赛克（Demosaicing）</strong>插值，最终合成每个像素都拥有完整 $(R, G, B)$ 三分量的彩色图像。</p>
${disclosure('扩展阅读：拜耳阵列“去马赛克（Demosaicing）”与彩虹伪彩摩尔纹',H`
<p data-block-id="b-ch2-demosaic-p1">由于拜耳阵列每个像素只实测了 R、G、B 中的一种波段，其余三分之二的色彩分量全部缺失：最基础的<strong>双线性去马赛克</strong>在缺失处直接取周围同色邻居的平均值（例如在红光像素位置取上下左右 4 个绿邻居的平均作为 $G$、取四个对角蓝邻居的平均作为 $B$）。</p>
<p data-block-id="b-ch2-demosaic-p2">但这也埋下了一个经典的采样隐患：当拍摄斑马细纹、细密织物、纱窗或建筑百叶窗等<strong>空间变化快于红/蓝隔行子网格采样极限的纯黑白高频条纹</strong>时，如下方真实斑马照片所示，红、绿、蓝三组错位像素恰好踩在黑白条纹的不同明暗相位上，独立插值后原本纯黑白的斑马细纹就会凭空冒出红蓝黄交替的<strong>伪彩拉链与彩色摩尔纹（Color Moiré）</strong>！现代相机一方面在传感器前加装微弱双折射光学低通滤镜，另一方面在 ISP 中采用沿边缘方向插值（先判别梯度走向、避免跨边缘混色）的高阶自适应去马赛克算法来抑制伪彩：</p>
${cf('b-ch2-bayer-demosaic-fig','ch2-bayer-demosaic','真实斑马照片上的拜耳 RGGB 采样与去马赛克伪彩实证：(a) 真实彩色照片原图（暖黄草地背景与纯黑白斑马条纹）；(b) 橙框处拜耳 RGGB 单通道测量矩阵；(c) 双线性去马赛克重建图像；(d) 细密条纹像素级放大对比（左为原图纯黑白条纹，右为插值越界冒出的彩虹伪彩摩尔纹）')}
`,'b-ch2-demosaic-disclosure')}

<h2 data-block-id="b-95b5bdd961e34847">空间采样与灰度量化</h2>
<p data-block-id="b-c272c858bde74f0b">从连续光场 $f_c(x,y)$ 到数字图像 $f[m,n]$，离散化同时发生在“位置”和“亮度”两个维度上：</p>
<p data-block-id="b-7a1bf6b40ad74722">第一步是<strong>空间采样（Sampling）</strong>——传感器阵列将连续画面按间距 $\Delta x, \Delta y$ 划分为 $M$ 行、$N$ 列的规则网格，每个感光单元只记录落在自己格子内的平均光强，从而在空间坐标上完成离散化。第二步是<strong>灰度量化（Quantization）</strong>——把每个采样点测得的连续光强划分为 $L$ 个离散等级（通常取 $L=2^b$，用 $b$ 个二进制位编码），并将测量值归入最接近的整数灰度级。例如常见的 $b=8$ 位灰度图共有 $L=2^8=256$ 个灰度级，取值范围为 $0\sim 255$。整个数字化过程可以简洁地写为：</p>
${formula('b-7194c283d63d44c6',H`f[m,n]=Q\{f_c(m\Delta x,n\Delta y)\}`,'f_c 为连续光强分布，Δx、Δy 为空间采样间隔，Q{·} 表示将连续幅值归入有限灰度级的量化算子。')}
<p data-block-id="b-ch2-quant-ramp-lead">量化比特位数 $b$ 直接决定了画面能细腻区分多少层明暗过渡。对比下方 $3\text{ bit}$（$L=8$）、$4\text{ bit}$（$L=16$）、$6\text{ bit}$（$L=64$）与 $8\text{ bit}$（$L=256$，即 $1\text{ Byte}$）四条灰度阶梯可以直观看到：位数越低，色带断裂越明显；达到 $8\text{ bit}$ 时，相邻灰度级之差已低于常规光照下人眼的分辨阈值，呈现出平滑连续的视觉渐变：</p>
${cf('b-ch2-quant-levels-fig','ch2-quant-levels','不同量化比特位数（3/4/6/8 bit）对应的灰度级数 L = 2ᵇ、整数取值范围与明暗过渡效果对比')}
<p data-block-id="rev-20261108-sampling-observe">如果空间采样太稀疏，或者灰度量化位数太少，画面会分别出现什么失真？在下面的花束实验中，中间图只减少采样网格密度，右侧图只减少灰度量化位数，试着分别拖动两个滑块观察两者的典型现象。</p>
`)+lab('sampling-lab','对比空间下采样与灰度级量化','先拖动“采样长边”滑块观察中间图花瓣轮廓的变化；再拖动“灰度位数”滑块（如降到 3 位或 2 位），观察右侧图平滑背景与花瓣渐变处出现的现象。')+reading(H`
<p data-block-id="b-1d993bcd99b04390">实验现象对比非常鲜明：当空间采样点数不足时，原本细腻的花蕊与弧形边缘会退化成块状锯齿（棋盘格效应）；而当空间网格足够密、但灰度量化级数过少（例如从 256 级降到 8 级或 4 级）时，原本柔和过渡的背景与花瓣表面会断裂成一圈圈像等高线一样的阶梯条带，这种现象称为<strong>伪轮廓（False Contouring）</strong>。1 位量化（$L=2$）则是极端情况，整幅图只剩下纯黑与纯白两级，即二值图像。</p>
${disclosure('扩展阅读：报纸如何用黑白两色印出不同灰度',H`
<p data-block-id="b-ch2-dither-p1">黑白报纸印刷、激光打印机以及电子墨水屏阅读器（如早期 1-bit 墨水屏）的每个墨点往往只能呈现“纯黑（$0$）”或“纯白（$255$）”两种状态。如果直接按阈值 $128$ 一刀切二值化，大片中灰色衣服和天空瞬间塌成死黑或死白，层次荡然无存。</p>
<p data-block-id="b-ch2-dither-p2">1976 年提出的 <strong>Floyd-Steinberg 误差扩散抖动（Error-Diffusion Dithering）</strong>用四行算术巧妙化解了这一难题：按从左到右、从上到下的顺序扫描像素，若某像素原灰度为 $100$，被就近量化为 $0$ 后多扣掉了 $e = 100 - 0 = +100$ 的亮度误差——<strong>不要丢弃这笔误差，而是按 $\frac{7}{16}、\frac{3}{16}、\frac{5}{16}、\frac{1}{16}$ 的权重（总和恰为 $1$）分摊加到右方和下一行尚未扫描的 4 个邻居头上！</strong>这样右侧邻居账面灰度涨到 $100 + 43.75 = 143.75 \ge 128$，下一步就会被判为白点 $255$（并产生负误差继续向后平衡）。局部平均墨点密度因此精确守恒，人眼隔开正常阅读距离观看时，视网膜的空间低通效应会自动把密集的黑白微点融合成细腻连续的灰阶：</p>
${cf('b-ch2-dither-fig','ch2-floyd-steinberg','Floyd-Steinberg 误差扩散抖动原理与 1-bit 二值视觉效果对比：(a) 量化误差向未扫描四邻域的分摊比例；(b) 8-bit 灰度原图；(c) 1-bit 固定阈值二值化；(d) 1-bit 误差扩散抖动（全图同样仅含 0 与 255 两种像素值）')}
`,'b-ch2-dithering-disclosure')}
${quiz('c2-10bit','选购显示器时，若参数标注其支持 10-bit（每通道）色彩，那么单通道 10-bit 可以表示的整数灰度级取值范围是什么？',['0 ~ 1000（共 1001 级）','0 ~ 1023（共 1024 级）','1 ~ 1024（共 1024 级）','0 ~ 1024（共 1025 级）'],1,'每通道 10 位二进制共可编码 L = 2¹⁰ = 1024 个离散灰度级；整数灰度值从 0 起算至 L − 1，因此取值范围为 0 ~ 1023。')}
<h2 data-block-id="b-a492196efd954e42">分辨率与物理极限：像素越多一定越清晰吗？</h2>
<p data-block-id="b-c6ec992723a844f9">日常交流中人们常把“$1920\times 1080$”称为分辨率，但严格来说，这只是图像的<strong>像素尺寸（Pixel Dimensions）</strong>。真正的<strong>空间分辨率</strong>衡量的是图像分辨真实世界细小结构的能力（例如每毫米能区分多少对明暗线条，或印刷排版中每英寸包含多少个点 <strong>DPI</strong>）。同样宽 1000 像素的两张照片，一张拍摄 1 厘米宽的微距芯片，另一张拍摄 100 米宽的广场，前者每个像素代表 10 微米，后者每个像素代表 10 厘米，两者的物理分辨能力显然天差地别。</p>
<p data-block-id="b-ch2-watch-dpi-intro">教材中的经典怀表实验直观展示了 DPI 的物理含义——将同一块怀表保持<strong>完全相同的物理打印尺寸</strong>（约 2 英寸见方），依次把采样与打印密度从 $930\text{ dpi}$ 降低到 $300\text{ dpi}$、$150\text{ dpi}$ 和 $72\text{ dpi}$，观察表盘细节的退化过程：</p>
<div class="image-pair" style="max-width:650px;margin:20px auto;gap:18px">${cf('b-ch2-watch-930','watch-dpi-930','(a) 930 dpi：精细印刷分辨率，外圈秒针细分刻度与微缩文字清晰锐利')}${cf('b-ch2-watch-300','watch-dpi-300','(b) 300 dpi：常规激光打印分辨率，整体依旧清晰，极细微字母边缘略软化')}${cf('b-ch2-watch-150','watch-dpi-150','(c) 150 dpi：指针斜边与表圈圆弧开始出现肉眼可见的锯齿阶梯')}${cf('b-ch2-watch-72','watch-dpi-72','(d) 72 dpi：低采样密度，细小刻度与表盘文字淹没在粗大像素方格中')}</div>
<p data-block-id="b-9971ecd70aab46ba">一个值得深思的问题是：<strong>既然采样网格越密越能捕捉细节，在一块手机传感器上把像素无限做小、做密，就能获得无限清晰的图像吗？</strong>答案是否定的。一方面，传感器总面积固定时，单个像素做得太小会导致进光面积急剧缩水，光子噪声掩盖真实信号；另一方面，任何光学镜头都受制于光的波动衍射，存在物理上的<strong>瑞利衍射极限</strong>（$r = 0.61\lambda / \mathrm{NA}$，其中 $\lambda$ 为波长，$\mathrm{NA}$ 为数值孔径）。一个理想物点经过镜头后本身就会弥散成直径有限的艾里斑，当像素尺寸已经远小于光学弥散斑时，再盲目堆砌像素数量就只是对模糊光斑做过度采样，无法提供新的物理细节。</p>
${quiz('c2-bits','保持图像的空间行列尺寸 M×N 不变，将 8 位灰度图量化为 4 位灰度图，直接减少的是什么？',['像素的总个数','可表示的离散灰度级数（由 256 级降为 16 级）','每个像素对应的实际物理视场面积'],1,'空间网格 M×N 未变，像素总数与物理视场均保持原样；4 位二进制最多编码 2⁴ = 16 个灰度级，减少的是灰度量化精度（强度分辨率）。')}

<h2 data-block-id="b-ch2-interp-heading">图像重采样插值：最近邻、双线性与双三次插值 *</h2>
<p data-block-id="b-ch2-interp-lead">当我们把一张小图放大（Zooming）、缩小或旋转一定角度时，输出画布上的新像素反算回原图坐标系，往往会落在四个整数网格像素之间的<strong>小数位置 $(i+v,\; j+u)$</strong>（其中 $i,j$ 为左上邻点整数行列号，$u,v \in [0,1)$ 为横向与纵向小数偏移）。原图在小数缝隙处并没有现成读数，用已知整数邻点估算该处灰度的过程就称为<strong>图像插值（Image Interpolation）</strong>：</p>
${cf('b-ch2-interp-fig','ch2-interpolation-compare','双线性插值分步线性加权几何示意及花束图像局部放大 8 倍下的三种经典插值算法效果对比')}
<ul data-block-id="b-ch2-interp-list">
  <li><strong>最近邻插值（Nearest-Neighbor）</strong>：最简单省力，直接把距离小数点最近的那个整数网格像素值原样抄过来（四舍五入取整）。计算最快且绝不捏造新灰度值（非常适合放大离散类别标签图或二值掩膜），但在普通照片大幅放大时会把每个原像素撑成显眼的方形色块，斜边呈严重<strong>马赛克锯齿</strong>。</li>
  <li><strong>双线性插值（Bilinear Interpolation）</strong>：利用周围最近的 <strong>$2\times 2 = 4$ 个邻点</strong>，如上图 (a) 所示拆成“两次横向一维线性插值 + 一次纵向一维线性插值”——先在顶边和底边按横向比例 $u$ 算出过渡点 $R_1 = (1-u)f(i,j)+u\,f(i,j+1)$ 与 $R_2 = (1-u)f(i+1,j)+u\,f(i+1,j+1)$，再沿竖直方向按比例 $v$ 插值合成为最终灰度：
  ${formula('b-ch2-bilinear-eq',H`\hat{f}(i+v,\,j+u)=(1-v)(1-u)f(i,j)+(1-v)u\,f(i,j+1)+v(1-u)f(i+1,j)+uv\,f(i+1,j+1)`)}
  画面彻底消除了方块马赛克，过渡柔和连续，计算开销也很小，只是四点加权平均会让锐利边缘略微变柔。</li>
  <li><strong>双三次插值（Bicubic Interpolation）</strong>：进一步把考察范围扩大到周围 <strong>$4\times 4 = 16$ 个邻点</strong>，用带轻微负旁瓣的分段三次多项式拟合局部灰度曲面（不仅保证灰度连续，还保证一阶导数斜率光滑连续）。如上图 (d) 所示，双三次插值比双线性保留了更紧致的边缘锐度，是目前摄影修图软件与标准图像缩放函数（如 MATLAB <code>imresize</code>、Python Pillow <code>Image.resize</code>）最常用的高质量默认选项（记住：任何数学插值都只是在已知采样点间光滑拟合，无法突破前文所述的光学衍射与原始采样极限凭空恢复已丢失的高频物理细节）。</li>
</ul>
${codeExample('b-ch2-interp-code', {
  kind: 'library',
  title: '图像缩放重采样中的插值方式选择',
  matlab: {
    filename: 'image_interpolation_demo.m',
    key: H`I_zoom = imresize(I, 4.0, 'bilinear');  % 放大 4 倍；插值可选：'nearest' | 'bilinear' | 'bicubic'（默认）`,
    full: H`clear; close all;
I = imread('input.png');
crop = I(40:100, 60:120, :);                 % 截取一小块细节区域观察放大差异

J_near = imresize(crop, 6.0, 'nearest');
J_bil  = imresize(crop, 6.0, 'bilinear');
J_bic  = imresize(crop, 6.0, 'bicubic');

subplot(1,3,1); imshow(J_near); title('最近邻 nearest（方块锯齿）');
subplot(1,3,2); imshow(J_bil);  title('双线性 bilinear（平滑过渡）');
subplot(1,3,3); imshow(J_bic);  title('双三次 bicubic（边缘更紧致）');`
  },
  python: {
    filename: 'image_interpolation_demo.py',
    env: '依赖 pillow, matplotlib：pip install pillow matplotlib',
    key: H`H, W = img.height * 4, img.width * 4
# 重采样可选：Image.Resampling.NEAREST | BILINEAR | BICUBIC
img_zoom = img.resize((W, H), resample=Image.Resampling.BILINEAR)`,
    full: H`from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = Image.open('input.png')
crop = img.crop((60, 40, 120, 100))
sz = (crop.width * 6, crop.height * 6)

modes = [
    (Image.Resampling.NEAREST,  '最近邻 NEAREST（方块锯齿）'),
    (Image.Resampling.BILINEAR, '双线性 BILINEAR（平滑过渡）'),
    (Image.Resampling.BICUBIC,  '双三次 BICUBIC（边缘更紧致）'),
]
fig, axes = plt.subplots(1, 3, figsize=(10.5, 3.6))
for ax, (m, ttl) in zip(axes, modes):
    ax.imshow(crop.resize(sz, resample=m))
    ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
`));

cp('2','2','pixel-relations','坐标、距离与连通性','数组与平面坐标 · 三种离散距离 · 4/8/m 邻接连通性',reading(H`
<p data-block-id="b-c3ff7b3a337e48f6">开始编写图像处理代码时，初学者最容易混淆的一件事就是<strong>像素坐标的记法</strong>。实际上，不同教材与工程库对坐标轴字母 $x, y$ 谁指行、谁指列并没有形成完全统一的约定（例如数学矩阵习惯第 $1$ 维向下、第 $2$ 维向右，而平面绘图函数又常以横轴为 $x$、纵轴为 $y$）。但落实到程序实现上，我们完全不必被字母绕晕，只需牢记两条放之四海而皆准的铁律：<strong>第一，数组访问永远是“行索引在前、列索引在后”</strong>（如 MATLAB 写作 <code>I(row, col)</code> 从 $1$ 起算，Python/NumPy 写作 <code>I[row, col]</code> 从 $0$ 起算）；<strong>第二，你在屏幕上看到的图像的上下左右方位，与把二维数据矩阵铺在画布上的上下左右方位完全一致</strong>——第 1 行就在图像最顶边，第 1 列就在图像最左边。在下方四角特征鲜明的示例图像上点击不同区域，核对点击位置与局部 $5\times 5$ 灰度矩阵的精确对应关系：</p>
`)+lab('coord-matrix-lab','点击图像不同方位，核对行列索引与局部灰度矩阵','依次点击左上圆环、右上斜纹、左下三角、右下棋盘格或中央十字，验证“行索引在前、列索引在后”以及图像视觉方位与二维数据矩阵上下左右完全一致。')+reading(H`
<h2 data-block-id="b-6c8bafdd282448ef">像素的邻域与三种距离</h2>
<p data-block-id="b-a374769244f74cba">以像素 $p=(x,y)$ 为中心，它上下左右紧挨着的 4 个像素构成<strong>4-邻域</strong> $N_4(p)$；四个斜对角位置的像素构成<strong>对角邻域</strong> $N_D(p)$；两者合在一起周围一圈共 8 个像素，就是<strong>8-邻域</strong> $N_8(p)$。</p>
<figure data-block-id="b-ch2-neighborhood-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 660 215" style="width:100%;max-width:640px;display:block;margin:0 auto" role="img" aria-label="像素的 4-邻域、对角邻域与 8-邻域示意图">
  <g font-family="Segoe UI, system-ui, sans-serif" font-size="11.5" text-anchor="middle">
    <!-- Panel 1: N4(p) -->
    <g transform="translate(18,14)">
      <text x="93" y="14" font-size="13.5" font-weight="600" fill="#1f2a24">4-邻域 N₄(p)</text>
      <rect x="3" y="26" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="63" y="26" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="123" y="26" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="3" y="76" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="63" y="76" width="60" height="50" rx="4" fill="#244a4f" stroke="#244a4f"/>
      <rect x="123" y="76" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="3" y="126" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="63" y="126" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="123" y="126" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <text x="93" y="55" fill="#184e47">(x, y−1)</text>
      <text x="33" y="105" fill="#184e47">(x−1, y)</text>
      <text x="93" y="105" fill="#ffffff" font-weight="600">p(x, y)</text>
      <text x="153" y="105" fill="#184e47">(x+1, y)</text>
      <text x="93" y="155" fill="#184e47">(x, y+1)</text>
    </g>
    <!-- Panel 2: ND(p) -->
    <g transform="translate(237,14)">
      <text x="93" y="14" font-size="13.5" font-weight="600" fill="#1f2a24">对角邻域 N_D(p)</text>
      <rect x="3" y="26" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <rect x="63" y="26" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="123" y="26" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <rect x="3" y="76" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="63" y="76" width="60" height="50" rx="4" fill="#244a4f" stroke="#244a4f"/>
      <rect x="123" y="76" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="3" y="126" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <rect x="63" y="126" width="60" height="50" rx="4" fill="#f3f6f4" stroke="#cbd6ce"/>
      <rect x="123" y="126" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <text x="33" y="55" fill="#6e3d1e" font-size="10.5">(x−1,y−1)</text>
      <text x="153" y="55" fill="#6e3d1e" font-size="10.5">(x+1,y−1)</text>
      <text x="93" y="105" fill="#ffffff" font-weight="600">p(x, y)</text>
      <text x="33" y="155" fill="#6e3d1e" font-size="10.5">(x−1,y+1)</text>
      <text x="153" y="155" fill="#6e3d1e" font-size="10.5">(x+1,y+1)</text>
    </g>
    <!-- Panel 3: N8(p) -->
    <g transform="translate(456,14)">
      <text x="93" y="14" font-size="13.5" font-weight="600" fill="#1f2a24">8-邻域 N₈(p) = N₄ ∪ N_D</text>
      <rect x="3" y="26" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <rect x="63" y="26" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="123" y="26" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <rect x="3" y="76" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="63" y="76" width="60" height="50" rx="4" fill="#244a4f" stroke="#244a4f"/>
      <rect x="123" y="76" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="3" y="126" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <rect x="63" y="126" width="60" height="50" rx="4" fill="#cfe8e2" stroke="#267b70" stroke-width="1.5"/>
      <rect x="123" y="126" width="60" height="50" rx="4" fill="#f5decb" stroke="#bb754c" stroke-width="1.5"/>
      <text x="33" y="55" fill="#6e3d1e" font-size="10.5">(x−1,y−1)</text>
      <text x="93" y="55" fill="#184e47">(x, y−1)</text>
      <text x="153" y="55" fill="#6e3d1e" font-size="10.5">(x+1,y−1)</text>
      <text x="33" y="105" fill="#184e47">(x−1, y)</text>
      <text x="93" y="105" fill="#ffffff" font-weight="600">p(x, y)</text>
      <text x="153" y="105" fill="#184e47">(x+1, y)</text>
      <text x="33" y="155" fill="#6e3d1e" font-size="10.5">(x−1,y+1)</text>
      <text x="93" y="155" fill="#184e47">(x, y+1)</text>
      <text x="153" y="155" fill="#6e3d1e" font-size="10.5">(x+1,y+1)</text>
    </g>
  </g>
</svg>
<figcaption>中心像素 p(x,y) 的三种邻域定义：上下左右 4 个正交邻居构成 N₄(p)（青色），4 个斜向邻居构成 N_D(p)（橙色），合起来周围一圈共 8 个邻居构成 N₈(p)</figcaption>
</figure>
<p data-block-id="b-391ea60aad4e404f">在离散像素网格上衡量两个位置 $p=(x_1,y_1)$ 与 $q=(x_2,y_2)$ 相距多远，最熟悉的是连接两点的直线<strong>欧氏距离（Euclidean Distance）</strong> $D_E(p,q)=\sqrt{(x_1-x_2)^2+(y_1-y_2)^2}$。由于开平方涉及浮点运算，在规则像素方格网上还常按“走格子步数”定义另外两种只需加减与比较的整数距离——<strong>城市街区距离 $D_4$</strong> 与<strong>棋盘距离 $D_8$</strong>：</p>
${formula('b-d25c00629f2b4ee1',H`\begin{aligned}D_4(p,q) &= |x_1-x_2|+|y_1-y_2|\\[4pt]D_8(p,q) &= \max\big(|x_1-x_2|,\,|y_1-y_2|\big)\end{aligned}`,'对任意两点 p、q，三种距离恒满足大小关系 D₈(p,q) ≤ D_E(p,q) ≤ D₄(p,q)。')}
<p data-block-id="b-f934fb56e7d54826">其中 $D_4$ 叫做<strong>城市街区距离（曼哈顿距离）</strong>，好比在横平竖直的棋盘格街道上行走，每步只能上下左右走一格（到原点的等距线围成菱形）；$D_8$ 叫做<strong>棋盘距离</strong>，好比国际象棋里的国王，斜走对角线也算一步（等距线围成正方形）。举个例子，若两点横向差 $3$ 格、纵向差 $4$ 格，它们的欧氏距离 $D_E=5$，街区距离 $D_4=3+4=7$，而棋盘距离 $D_8=\max(3,4)=4$（先斜走 3 步，再直走 1 步）。值得注意的是，这三种像素距离都纯粹由坐标位置决定，与像素本身的明暗灰度无关。</p>
<p data-block-id="b-ch2-metric-axioms">事实上，“距离”在数学上是一种更广义的概念。对于任意三个像素 $p$、$q$ 和 $s$，只要一个函数 $D$ 同时满足以下三条基本性质，它就是一个合法的<strong>距离函数（度量，Metric）</strong>：</p>
${formula('b-ch2-metric-formula',H`\begin{aligned}&1.\;\text{非负性与同一性：} && D(p,q) \ge 0\quad\big(D(p,q)=0 \iff p=q\big)\\&2.\;\text{对称性：} && D(p,q) = D(q,p)\\&3.\;\text{三角不等式：} && D(p,s) \le D(p,q) + D(q,s)\end{aligned}`,'上述欧氏距离 D_E、城市街区距离 D_4 与棋盘距离 D_8 均严格满足这三条性质。')}
<h2 data-block-id="b-945ac25f50264bbf">邻接、通路与连通分量</h2>
<p data-block-id="rev-20261108-grid-observe">有了位置上的“邻居”，我们就能回答图像分析中的一个核心问题：<strong>画面里两个前景像素怎样才算“连成一片”？</strong>比如两个白色前景像素（取值为 $1$）只在斜对角处碰了一个角，它们究竟算同一个物体，还是两个分开的物体？观察下方上下两组像素网格示意图即可一目了然：</p>
<div data-block-id="b-ch2-adjacency-pair" data-block-kind="object">
  <figure class="reading-figure" style="max-width:580px;margin:18px auto 22px">
    <svg viewBox="0 0 560 166" style="width:100%;display:block;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="对角接触像素在 4-邻接与 8-邻接下的差异">
      <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
        <text x="142" y="25" font-size="13" font-weight="600" fill="#1f2a24">4-邻接：互不相连（2 个分量）</text>
        <g transform="translate(85,40)">
          <rect x="0" y="0" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/><text x="19" y="24" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <rect x="38" y="0" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="57" y="24" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="76" y="0" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="24" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="38" width="38" height="38" fill="#bb754c" stroke="#fff" stroke-width="1.5"/><text x="57" y="62" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <rect x="76" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="57" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="76" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="100" fill="#7a8b84" font-size="12.5">0</text>
        </g>
        <line x1="280" y1="18" x2="280" y2="152" stroke="#dce4de" stroke-dasharray="4 4"/>
        <text x="418" y="25" font-size="13" font-weight="600" fill="#1f2a24">8-邻接：对角直连（1 个分量）</text>
        <g transform="translate(361,40)">
          <rect x="0" y="0" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="38" y="0" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="57" y="24" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="76" y="0" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="24" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="38" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="76" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="57" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="76" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <line x1="19" y1="19" x2="57" y2="57" stroke="#ffd27d" stroke-width="3" stroke-linecap="round"/>
          <text x="19" y="24" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <text x="57" y="62" fill="#fff" font-size="13.5" font-weight="600">1</text>
        </g>
      </g>
    </svg>
    <figcaption style="text-align:center">第一组：仅在对角接触的两个前景像素——4-邻接不允许斜走（分属两色、2 个分量），8-邻接一步斜连（归为 1 个分量）</figcaption>
  </figure>
  <figure class="reading-figure" style="max-width:580px;margin:0 auto 24px">
    <svg viewBox="0 0 560 166" style="width:100%;display:block;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="补入桥接像素后的多步 4-通路与 8-通路">
      <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
        <text x="142" y="25" font-size="13" font-weight="600" fill="#1f2a24">4-连通：借桥两步连通（1 个分量）</text>
        <g transform="translate(85,40)">
          <rect x="0" y="0" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="38" y="0" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="76" y="0" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="24" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="38" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="76" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="57" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="76" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <polyline points="19,19 57,19 57,57" fill="none" stroke="#ffd27d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="19" y="24" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <text x="57" y="24" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <text x="57" y="62" fill="#fff" font-size="13.5" font-weight="600">1</text>
        </g>
        <line x1="280" y1="18" x2="280" y2="152" stroke="#dce4de" stroke-dasharray="4 4"/>
        <text x="418" y="25" font-size="13" font-weight="600" fill="#1f2a24">8-连通：出现两条冗余通路</text>
        <g transform="translate(361,40)">
          <rect x="0" y="0" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="38" y="0" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="76" y="0" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="24" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="38" width="38" height="38" fill="#245d63" stroke="#fff" stroke-width="1.5"/>
          <rect x="76" y="38" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="62" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="0" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="19" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="38" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="57" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <rect x="76" y="76" width="38" height="38" fill="#edf2ef" stroke="#fff" stroke-width="1.5"/><text x="95" y="100" fill="#7a8b84" font-size="12.5">0</text>
          <polyline points="19,19 57,19 57,57" fill="none" stroke="#ffd27d" stroke-width="2.5"/>
          <line x1="19" y1="19" x2="57" y2="57" stroke="#f29f67" stroke-width="2.5" stroke-dasharray="4 3"/>
          <text x="19" y="24" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <text x="57" y="24" fill="#fff" font-size="13.5" font-weight="600">1</text>
          <text x="57" y="62" fill="#fff" font-size="13.5" font-weight="600">1</text>
        </g>
      </g>
    </svg>
    <figcaption style="text-align:center">第二组：补入右上角桥接前景像素后——4-连通经两步正交折线合并为 1 个分量；8-连通则同时存在折线与斜捷径</figcaption>
  </figure>
</div>
<p data-block-id="b-36030400e0f445e5">这里要分清三个层层递进的概念：</p>
<p data-block-id="b-87c4747254b24aae">第一是<strong>邻接（Adjacency）</strong>，它比“邻域”多了一个取值条件——先指定允许的前景像素值集合 $V$（例如二值图中取 $V=\{1\}$，灰度图中也可取某个灰度区间如 $V=\{120,\ldots,150\}$），只有当 $p$ 和 $q$ 的像素值都属于 $V$，且位置满足 $q\in N_4(p)$（或 $N_8(p)$）时，才称它们 4-邻接（或 8-邻接）。第二是<strong>通路（Path）</strong>，即一串首尾依次邻接的像素序列 $p_0, p_1, \ldots, p_n$。第三是<strong>连通（Connectivity）与连通分量（Connected Component）</strong>：只要在前景集合 $S$ 中能找到一条从 $p$ 走到 $q$ 的通路，就称 $p$ 与 $q$ 在 $S$ 中连通；把相互连通的所有前景像素归成一大片，这片极大连通子集就是一个<strong>连通分量</strong>——也就是程序自动“数物体个数”时的一个独立目标。</p>
<p data-block-id="b-a73e73f38e854f73">对比上方上下两组示意图可以清楚区分“一步邻接”与“多步连通”：在第一组图的局部阵列 $\bigl[\begin{smallmatrix}1&0\\0&1\end{smallmatrix}\bigr]$ 中，左上和右下两个前景点在 4-邻接下互不相连（2 个连通分量），在 8-邻接下直接斜连（1 个连通分量）；而在第二组图把右上角也变成 $1$ 得到 $\bigl[\begin{smallmatrix}1&1\\0&1\end{smallmatrix}\bigr]$ 后，虽然左上与右下依然不是直接的 4-邻接，却可以通过右上角这座“桥”走出一条两步的 4-通路，从而在 4-连通意义下也合并成了同一个连通分量。</p>
${disclosure('拓展阅读：消除混合通路歧义的 m-邻接及其工程用途',H`<p data-block-id="b-a07855ae41364800">在第二组图的 $\bigl[\begin{smallmatrix}1&1\\0&1\end{smallmatrix}\bigr]$ 阵列中，如果采用 8-邻接，从左上走到右下既可以直走两步，也可以直接斜穿一步（虚线所示），在追踪单像素宽的细线轮廓时会产生多余回路。为此教材定义了 <strong>m-邻接（混合邻接）</strong>：两点满足 4-邻接时直接相连；而当两点处于对角位置 $q\in N_D(p)$ 时，<strong>仅当它们共同的 4-邻域中没有其他前景像素</strong>（即 $N_4(p)\cap N_4(q)\cap V=\varnothing$）才允许走对角步。这样在 $\bigl[\begin{smallmatrix}1&0\\0&1\end{smallmatrix}\bigr]$ 中允许斜连，而在 $\bigl[\begin{smallmatrix}1&1\\0&1\end{smallmatrix}\bigr]$ 中自动屏蔽斜捷径，保证通路唯一。</p><p data-block-id="b-ch2-m-adj-use"><strong>m-邻接有什么实际用途？</strong>它最典型的应用场景正是<strong>单像素宽边界追踪与细化骨架编码</strong>（详见第 11.1 节链码提取与第 9.5 节骨架）：在 8-邻接下，细拐角处同时存在“正交折线”与“对角捷径”两条并存通路，不仅会让边界追踪器在拐角分叉处产生路径歧义、漏掉角点像素，还会导致同一轮廓的步数与周长统计不一致；引入 m-邻接后，斜对角步仅在确无正交桥接像素时才启用，从而确保提取出的单像素边界和骨架通路严格唯一、无冗余短环。</p>`)}
<h2 data-block-id="b-785d2f7c5c054341">区域的内外边界</h2>
<p data-block-id="b-1be1c6b1e1eb42c6">按照冈萨雷斯《数字图像处理》第 2.5 节的严格定义，确定一个连通前景区域 $R$ 后，属于 $R$ 且至少有一个邻居落在背景补集 $R^c$ 中的像素集合称为 $R$ 的<strong>内边界（Inner Border）</strong>；而落在背景 $R^c$ 中、紧贴着 $R$ 的那一圈对应像素则称为<strong>外边界（Outer Border）</strong>。教材特意区分二者，是因为在边界追踪算法中，当区域包含单像素宽的细线或突刺时，前景侧的<strong>内边界未必能构成简单闭合环路</strong>，而落在背景侧的<strong>外边界总能保证形成一条闭合通路</strong>。在后续<a href="#reconstruction">第 9.4 节</a>的形态学边界抽取算法中，也正可以通过将集合与<strong>腐蚀</strong>结果求差（$A - (A \ominus B)$）或与<strong>膨胀</strong>结果求差（$(A \oplus B) - A$）的改变，分别定义并提取出前景侧的内边界或背景侧的外边界。顺便留意术语上的区分：“边界（Boundary）”属于已分割区域的整体轮廓；而后文常说的“边缘（Edge）”则是灰度发生剧烈跳变的局部像素点，往往因光照阴影而断断续续，需要进一步连接才能围成区域边界。</p>
<figure data-block-id="b-ch2-inner-outer-boundary-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 660 246" style="width:100%;max-width:640px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="二值区域的内边界与外边界网格示意图">
  <g font-family="Segoe UI, system-ui, sans-serif">
    <!-- Left panel: Inner vs Outer boundary on a 10x7 binary grid (foreground R with a 1px tail) -->
    <text x="195" y="24" font-size="12.5" font-weight="700" fill="#1c3039" text-anchor="middle">二值区域 R 的内边界（前景）与外边界（背景）</text>
    <g transform="translate(45,38)">
      <!-- Grid background: 10 cols x 7 rows, cell = 30x26 -->
      <!-- Row 0 (all bg, outer border at cols 2..5) -->
      <rect x="0" y="0" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="0" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="60" y="0" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="75" cy="13" r="4.5" fill="#d95f30"/>
      <rect x="90" y="0" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="105" cy="13" r="4.5" fill="#d95f30"/>
      <rect x="120" y="0" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="135" cy="13" r="4.5" fill="#d95f30"/>
      <rect x="150" y="0" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="165" cy="13" r="4.5" fill="#d95f30"/>
      <rect x="180" y="0" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="210" y="0" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="240" y="0" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="270" y="0" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <!-- Row 1 (outer: col 1,6; inner fg: cols 2..5) -->
      <rect x="0" y="26" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="26" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="45" cy="39" r="4.5" fill="#d95f30"/>
      <rect x="60" y="26" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="90" y="26" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="120" y="26" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="150" y="26" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="180" y="26" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="195" cy="39" r="4.5" fill="#d95f30"/>
      <rect x="210" y="26" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="240" y="26" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="270" y="26" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <!-- Row 2 (outer: col 1, 6,7,8; inner fg: col 2,5; interior fg: col 3,4) -->
      <rect x="0" y="52" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="52" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="45" cy="65" r="4.5" fill="#d95f30"/>
      <rect x="60" y="52" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="90" y="52" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="120" y="52" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="150" y="52" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="180" y="52" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="195" cy="65" r="4.5" fill="#d95f30"/>
      <rect x="210" y="52" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="225" cy="65" r="4.5" fill="#d95f30"/>
      <rect x="240" y="52" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="255" cy="65" r="4.5" fill="#d95f30"/>
      <rect x="270" y="52" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <!-- Row 3 (outer: col 1, 9; inner fg: col 2, 6,7,8; interior fg: col 3,4,5) -->
      <rect x="0" y="78" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="78" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="45" cy="91" r="4.5" fill="#d95f30"/>
      <rect x="60" y="78" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="90" y="78" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="120" y="78" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="150" y="78" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="180" y="78" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="210" y="78" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="240" y="78" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="270" y="78" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="285" cy="91" r="4.5" fill="#d95f30"/>
      <!-- Row 4 (outer: col 1, 6,7,8; inner fg: col 2,5; interior fg: col 3,4) -->
      <rect x="0" y="104" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="104" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="45" cy="117" r="4.5" fill="#d95f30"/>
      <rect x="60" y="104" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="90" y="104" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="120" y="104" width="30" height="26" fill="#8bbdb4" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="150" y="104" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="180" y="104" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="195" cy="117" r="4.5" fill="#d95f30"/>
      <rect x="210" y="104" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="225" cy="117" r="4.5" fill="#d95f30"/>
      <rect x="240" y="104" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="255" cy="117" r="4.5" fill="#d95f30"/>
      <rect x="270" y="104" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <!-- Row 5 (outer: col 1, 6; inner fg: cols 2..5) -->
      <rect x="0" y="130" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="130" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="45" cy="143" r="4.5" fill="#d95f30"/>
      <rect x="60" y="130" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="90" y="130" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="120" y="130" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="150" y="130" width="30" height="26" fill="#176d67" stroke="#ffffff" stroke-width="1.4"/>
      <rect x="180" y="130" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="195" cy="143" r="4.5" fill="#d95f30"/>
      <rect x="210" y="130" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="240" y="130" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="270" y="130" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <!-- Row 6 (outer: cols 2..5) -->
      <rect x="0" y="156" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="30" y="156" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="60" y="156" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="75" cy="169" r="4.5" fill="#d95f30"/>
      <rect x="90" y="156" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="105" cy="169" r="4.5" fill="#d95f30"/>
      <rect x="120" y="156" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="135" cy="169" r="4.5" fill="#d95f30"/>
      <rect x="150" y="156" width="30" height="26" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="165" cy="169" r="4.5" fill="#d95f30"/>
      <rect x="180" y="156" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="210" y="156" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="240" y="156" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
      <rect x="270" y="156" width="30" height="26" fill="#f3f6f4" stroke="#d4ddd8"/>
    </g>

    <!-- Right panel: Legend & Definition Summary -->
    <g transform="translate(378,44)">
      <text x="0" y="14" font-size="12" font-weight="700" fill="#1c3039">像素角色图例（按 4-邻域判定）</text>

      <rect x="0" y="28" width="22" height="18" rx="3" fill="#176d67"/>
      <text x="30" y="41" font-size="11.5" font-weight="600" fill="#176d67">内边界（Inner Boundary）</text>
      <text x="30" y="57" font-size="10.5" fill="#4f635c">属于前景 R，且 4-邻域含背景 0</text>

      <rect x="0" y="72" width="22" height="18" rx="3" fill="#8bbdb4"/>
      <text x="30" y="85" font-size="11.5" font-weight="600" fill="#2e5953">区域内部前景（Interior）</text>
      <text x="30" y="101" font-size="10.5" fill="#4f635c">属于前景 R，且四周邻居全为前景 1</text>

      <rect x="0" y="116" width="22" height="18" rx="3" fill="#f6e3d3" stroke="#d4ddd8"/><circle cx="11" cy="125" r="4" fill="#d95f30"/>
      <text x="30" y="129" font-size="11.5" font-weight="600" fill="#b34a20">外边界（Outer Boundary）</text>
      <text x="30" y="145" font-size="10.5" fill="#4f635c">属于背景 Rᶜ，且紧邻前景 R（含突刺外侧）</text>

      <rect x="0" y="160" width="22" height="18" rx="3" fill="#f3f6f4" stroke="#d4ddd8"/>
      <text x="30" y="173" font-size="11.5" fill="#5d7069">外部纯背景（Background = 0）</text>
    </g>
    <text x="330" y="236" font-size="10.5" fill="#5b6e67" text-anchor="middle">注意单像素突刺（右侧三格）：每个像素都紧挨背景，因此全部属于内边界，外边界则在其上下右三侧包成一圈</text>
  </g>
</svg>
<figcaption>二值连通区域的内边界（深青色，前景像素）与外边界（橙点，背景像素）直观对照</figcaption>
</figure>
${reviewHeading('b-ch2-2-review')}
${quiz('c2-neighbor','二值图像中有两个前景像素仅在对角线方向接触，且周围邻域全为背景 0。关于它们的连通性，下列说法正确的是？',['在 4 连通与 8 连通下都属于同一连通分量','仅在 8 连通（及 m 连通）下属于同一连通分量','在两种连通定义下都互不连通'],1,'4 邻域只允许水平与垂直移动，周围又没有可借道的桥接像素，因此在 4 连通下分成两个分量；8 邻域包含对角位置，因此合并为一个分量。')}
`));

cp('2','3','image-data','图像类型、存储与数值范围','图像基本类型 · 存储容量计算 · 浮点运算与显示映射',reading(H`
<p data-block-id="b-4c56115be20846c8">根据每个像素记录的信息结构，计算机处理的数字图像主要分为以下几种基本类型：</p>
<ul>
<li data-block-id="b-type-binary-gray"><strong>二值图像（Binary Image）与灰度图像（Grayscale Image）</strong>：二值图只区分背景与前景两个状态（逻辑值 $0$ 和 $1$）；灰度图是单通道二维矩阵，最常见的是 <code>uint8</code> 类型（整数 $0\sim 255$，$0$ 为纯黑，$255$ 为纯白），在科学计算与滤波中间步骤中也常转换为 <code>[0, 1]</code> 范围的浮点数（<code>double</code> / <code>float</code>）。</li>
<li data-block-id="b-92a71b3ccd5b4106"><strong>真彩色图像（RGB Image）与 RGBA 图像</strong>：在每个像素位置叠放红（R）、绿（G）、蓝（B）三个同尺寸通道矩阵；若每个通道占 8 位（共 24 位），就能组合出 $2^{24}\approx 1677$ 万种颜色，足以逼真还原自然色彩，故称“真彩色”。RGBA 则额外增加第 4 个通道 Alpha，用来控制像素的不透明度以实现图层合成。</li>
<li data-block-id="b-13005a0ee52e4455"><strong>索引图像（Indexed Image）</strong>：早年显存有限或制作 GIF 动图、伪彩色标签图时常用的格式。像素矩阵里存的整数并不是亮度本身，而是指向一张独立<strong>颜色查找表（Colormap / Palette）</strong>的行号地址——查表得到对应的 RGB 三元组后才能还原出屏幕颜色。</li>
</ul>
${cf('b-b507757d599047ba','ch2-image-types','同一画面的四种常见数字图像表示：真彩色图（RGB）、带透明通道的 RGBA 图、8 位灰度图与二值图对比')}
<h2 data-block-id="b-e7d9903c1c604927">图像存储容量计算</h2>
<p data-block-id="b-26027d61ac5b483a">未压缩图像的原始像素数据量直接等于“像素总数 × 每个像素占用的字节数”。例如一幅 $512\times 512$ 的 8 位灰度图像（每像素占 $1$ 字节），像素数据量为 $512\times 512 = 262\,144\text{ Bytes} = 256\text{ KiB}$；同样尺寸的 24 位 RGB 真彩色图像（三通道共占 $3$ 字节/像素），像素数据量恰为 $512\times 512\times 3 = 786\,432\text{ Bytes} = 768\text{ KiB}$。如果将它保存为标准未压缩的 <code>.bmp</code> 位图文件，磁盘文件大小会比 $786\,432$ 字节略大一点——因为文件开头还需要额外存放 14 字节的文件头与 40 字节的位图信息头（记录宽高、位深等元数据）；而保存为 <code>.png</code>（无损压缩）或 <code>.jpg</code>（有损压缩）时，文件体积则会根据画面冗余程度大幅缩小。</p>
${table('b-8bafd566880047fc',['常见图像类型','单像素典型位深与含义'],[['二值图（Binary）','1 bit（仅 0 / 1 两态）'],['8 位灰度图（uint8）','8 bits = 1 Byte（0–255 亮度）'],['真彩色图（RGB / RGBA）','24 / 32 bits（三色通道 + 可选透明通道）'],['索引图（Indexed）','常见 8 bits 索引 + 独立颜色查找表']])}
<h2 data-block-id="b-f2fb313146574af3">把数值显示出来</h2>
<p data-block-id="rev-20261108-display-observe">做图像处理实验时有一个极易让人产生错觉的地方：<strong>你在屏幕上看到的明暗或色彩，不仅取决于矩阵里的数值，还取决于显示函数采用了哪把“标尺”或色表。</strong>下面以一幅真实灰度值集中在 <code>[82, 158]</code> 区间的胸部 X 射线矩阵 <code>X</code> 为例，对比 MATLAB 中三种常见显示方式——直接显示 <code>imshow(X)</code>、自动归一化显示 <code>imshow(X, [])</code> 以及伪彩色色表显示 <code>imshow(X_norm, cmap)</code> 的效果：</p>
`)+lab('display-mapping-lab','真实灰度图的归一化显示与伪彩色映射','点击任意一幅图像上的像素（如肺野暗区或脊柱亮区），对比同一像素在原始矩阵 X、0–255 线性归一化以及伪彩色查找表（如 jet）下的数值与颜色映射。')+reading(H`
<p data-block-id="b-be55a808c84d40e4">三幅图像读取的是同一个底层矩阵 <code>X</code>，观感却截然不同：</p>
<ul data-block-id="b-ch2-display-modes-list">
  <li><strong>左图 <code>imshow(X)</code></strong>：对 <code>uint8</code> 数组默认按固定的 <code>[0, 255]</code> 标尺映射，由于全图像素仅落在 <code>82~158</code> 之间，画面整体发灰平淡；</li>
  <li><strong>中图 <code>imshow(X, [])</code></strong>（等价于 <code>imshow(X, [min(X(:)), max(X(:))])</code>）：自动将数组的最小值 <code>82</code> 映射为纯黑 <code>0</code>、最大值 <code>158</code> 映射为纯白 <code>255</code>，骨骼与肺部纹理瞬间拉开反差，而矩阵 <code>X</code> 本身的数值丝毫未改；</li>
  <li><strong>右图 <code>imshow(X_norm, jet(256))</code></strong>：进一步把归一化到 <code>0~255</code> 的灰度值当作行号去查 256 行的伪彩色表（如经典的 <code>jet</code> 色表：低值呈深蓝、中值呈青绿黄、高值呈深红），让人眼对细微的强度梯度更加敏感——这实质上就是<a href="#pseudocolor">彩色图像处理章节</a>的<strong>伪彩色</strong>。</li>
</ul>
<p data-block-id="b-ch2-cmap-lut-explain">在第三种显示语法 <code>imshow(X_norm, cmap)</code> 中，上面提到的 <code>jet(256)</code> 正是传给参数 <code>cmap</code> 的具体色表矩阵。<code>cmap</code> 是<strong>颜色映射表（Colormap）</strong>的缩写，在图像处理与显示硬件中也常称为<strong>颜色查找表（Look-Up Table，简称 LUT）</strong>——例如调用 <code>jet(256)</code> 会生成一张 $256\times 3$ 的 <code>[R, G, B]</code> 颜色配方表（第 <code>0</code>～<code>255</code> 行各对应一种屏幕颜色），显示时无需改动图像矩阵的底层数值，只需把像素灰度当作行号“查表”换算为对应的 RGB 颜色即可。</p>
${codeExample('b-ch2-imshow-code', {
  kind: 'library',
  title: '灰度图像的固定标尺显示、自动归一化显示与伪彩色映射',
  matlab: {
    filename: 'display_mapping_demo.m',
    env: '基础 MATLAB 即可直接运行（替换第 2 行本地图片路径）。',
    key: H`X = imread('chest_xray.png');              % uint8 灰度图，像素分布在 [82, 158]
subplot(1,3,1); imshow(X);                 % 1. 按 uint8 默认 [0, 255] 固定标尺显示
subplot(1,3,2); imshow(X, []);             % 2. 自动将 [min, max] 线性拉伸至 [0, 255]
X_norm = uint8(255 * mat2gray(X));         % 线性归一化到 0~255 整数
subplot(1,3,3); imshow(X_norm, jet(256));  % 3. 套用 jet 色表作伪彩色显示`,
    full: H`clear; clc; close all;
X = imread('chest_xray.png');              % 替换为本地窄动态范围灰度图
if size(X, 3) == 3, X = rgb2gray(X); end

X_double = double(X);
xmin = min(X_double(:)); xmax = max(X_double(:));
X_norm = uint8(round(255 * (X_double - xmin) / max(xmax - xmin, eps)));

figure('Name', '真实数值与三种屏幕显示映射');
subplot(1, 3, 1); imshow(X);                title(sprintf('直接显示 [%g, %g]', xmin, xmax));
subplot(1, 3, 2); imshow(X, []);            title('imshow(X, []) 归一化');
subplot(1, 3, 3); imshow(X_norm, jet(256)); title('jet(256) 伪彩色映射'); colorbar;`,
    note: '提示：在 MATLAB 中也可在 imshow(X, []) 之后调用 colormap(gca, jet) 附加当前坐标轴色表。'
  },
  python: {
    filename: 'display_mapping_demo.py',
    env: '依赖 numpy, pillow, matplotlib：pip install numpy pillow matplotlib',
    key: H`X = np.array(Image.open('chest_xray.png').convert('L'))
axes[0].imshow(X, cmap='gray', vmin=0, vmax=255)  # 1. 固定 [0, 255] 标尺（等效 imshow(X)）
axes[1].imshow(X, cmap='gray')                    # 2. 默认自动拉伸 [min, max]（等效 imshow(X,[])）
X_norm = (255.0 * (X - X.min()) / (np.ptp(X) + 1e-12)).astype(np.uint8)
axes[2].imshow(X_norm, cmap='jet', vmin=0, vmax=255) # 3. 套用 jet 伪彩色映射`,
    full: H`import numpy as np
from PIL import Image
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

X = np.array(Image.open('chest_xray.png').convert('L'))
Xf = X.astype(float)
X_norm = np.round(255.0 * (Xf - Xf.min()) / max(np.ptp(Xf), 1e-12)).astype(np.uint8)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(X, cmap='gray', vmin=0, vmax=255)
axes[0].set_title(f'固定 [0,255] 显示 (实际 [{X.min()}, {X.max()}])')

axes[1].imshow(X, cmap='gray')
axes[1].set_title('自动 [min,max] 归一化显示')

im = axes[2].imshow(X_norm, cmap='jet', vmin=0, vmax=255)
axes[2].set_title('jet 伪彩色映射')
fig.colorbar(im, ax=axes[2], fraction=0.046, pad=0.04)

for ax in axes:
    ax.axis('off')
plt.tight_layout()
plt.show()`,
    note: '注意：Matplotlib 的 plt.imshow(X, cmap="gray") 默认会自动按 [min, max] 拉伸（反倒对应 MATLAB 的 imshow(X, [])）；要固定 0~255 标尺需显式传入 vmin=0, vmax=255。'
  }
})}
<p data-block-id="b-01cf3b6bf05e4fc4">这也引出了编写图像处理代码的一条基本习惯：在执行加减乘除、图像锐化或频谱计算时，中间结果经常会出现<strong>负数、小数或超过 255 的大数</strong>（例如像素值 <code>200</code> 乘以 <code>2</code> 在数学上等于 <code>400</code>，若直接用 <code>uint8</code> 整数运算就会被硬生生截断在上限 <code>255</code>，导致高光细节全部糊成死白）。因此，<strong>务必先将图像转为浮点类型完成全部数学计算，仅在最终显示或保存文件时再明确选择截断或线性拉伸回 <code>0–255</code></strong>。掌握了像素阵列的这一基本脾性，下一章我们就正式开始动手改造图像的明暗与细节。</p>
${disclosure('小练习：uint8 算术溢出的后果',H`<p data-block-id="b-127c5a0d95cd45d0">假设暗部像素为 40，亮部两处像素分别为 150 和 200。在浮点下整体乘以 2，三者变为 80、300、400，亮部两处依然保留 100 的差值（若按比例缩放仍可区分）；但如果直接在 8 位无符号整数（<code>uint8</code>）下计算并截断到 255，三者会变成 80、255、255——原本 150 与 200 之间的亮部纹理层次就永久丢失了。</p>`)}
`));
