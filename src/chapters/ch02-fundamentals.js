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
  <li><strong>像素图、数组维度与编程细节</strong>：课程主要研究规则网格采样的像素图（区别于 SVG 等矢量图）；<code>.jpg</code> 与 <code>.jpeg</code> 仅扩展名写法不同，编码方式一致；MATLAB/Python 读入常见 8 位彩色图数组维度为 $H \times W \times 3$、类型多为 <code>uint8</code>；求全图平均亮度应先展平并转浮点（如 <code>mean(double(I(:)))</code>），运算前务必转浮点以防 <code>uint8</code> 截断。<a class="qp-ref" href="#image-data">2.3 节</a></li>
</ul>
${callout('b-ch2-intro-conv','全书坐标与数组下标约定','在程序矩阵中，图像按“先行后列”索引，原点位于左上角，行号向下递增（对应几何纵轴 y），列号向右递增（对应几何横轴 x）。注意 MATLAB 数组下标从 1 起算，而 Python（NumPy）与多数数学推导公式下标从 0 起算。')}
`));

cp('2','1','sampling','图像获取、采样与量化','光电传感获取 · 空间采样与伪轮廓 · 衍射物理极限',reading(H`
<p data-block-id="b-85211d178e3f4de4">当我们按下相机快门时，连续分布的自然光究竟是如何变成计算机里的一串整数的？整个图像获取过程分为两步物理与电路转换：首先，镜头将景物反射的光聚焦到传感器平面上，成千上万个微小的感光单元（常见有 <strong>CCD 电荷耦合器件</strong> 与 <strong>CMOS 互补金属氧化物半导体</strong> 两类工艺）吸收光子能量，将其转化为成比例的电荷或电压模拟信号；随后，<strong>模数转换器（ADC）</strong>读取这些连续信号，把它们离散化为计算机能够存储的二进制数字。</p>
<h2 data-block-id="b-95b5bdd961e34847">空间采样与灰度量化</h2>
<p data-block-id="b-c272c858bde74f0b">从连续光场 $f_c(x,y)$ 到数字图像 $f[m,n]$，离散化同时发生在“位置”和“亮度”两个维度上：</p>
<p data-block-id="b-7a1bf6b40ad74722">第一步是<strong>空间采样（Sampling）</strong>——传感器阵列将连续画面按间距 $\Delta x, \Delta y$ 划分为 $M$ 行、$N$ 列的规则网格，每个感光单元只记录落在自己格子内的平均光强，从而在空间坐标上完成离散化。第二步是<strong>灰度量化（Quantization）</strong>——把每个采样点测得的连续光强划分为 $L$ 个离散等级（通常取 $L=2^b$，用 $b$ 个二进制位编码），并将测量值归入最接近的整数灰度级。例如常见的 $b=8$ 位灰度图共有 $L=2^8=256$ 个灰度级，取值范围为 $0\sim 255$。整个数字化过程可以简洁地写为：</p>
${formula('b-7194c283d63d44c6',H`f[m,n]=Q\{f_c(m\Delta x,n\Delta y)\}`,'f_c 为连续光强分布，Δx、Δy 为空间采样间隔，Q{·} 表示将连续幅值归入有限灰度级的量化算子。')}
<p data-block-id="rev-20261108-sampling-observe">如果空间采样太稀疏，或者灰度量化位数太少，画面会分别出现什么失真？在下面的花束实验中，中间图只减少采样网格密度，右侧图只减少灰度量化位数，试着分别拖动两个滑块观察两者的典型现象。</p>
`)+lab('sampling-lab','对比空间下采样与灰度级量化','先拖动“采样长边”滑块观察中间图花瓣轮廓的变化；再拖动“灰度位数”滑块（如降到 3 位或 2 位），观察右侧图平滑背景与花瓣渐变处出现的现象。')+reading(H`
<p data-block-id="b-1d993bcd99b04390">实验现象对比非常鲜明：当空间采样点数不足时，原本细腻的花蕊与弧形边缘会退化成块状锯齿（棋盘格效应）；而当空间网格足够密、但灰度量化级数过少（例如从 256 级降到 8 级或 4 级）时，原本柔和过渡的背景与花瓣表面会断裂成一圈圈像等高线一样的阶梯条带，这种现象称为<strong>伪轮廓（False Contouring）</strong>。1 位量化（$L=2$）则是极端情况，整幅图只剩下纯黑与纯白两级，即二值图像。</p>
${quiz('c2-10bit','选购显示器时，若参数标注其支持 10-bit（每通道）色彩，那么单通道 10-bit 可以表示的整数灰度级取值范围是什么？',['0 ~ 1000（共 1001 级）','0 ~ 1023（共 1024 级）','1 ~ 1024（共 1024 级）','0 ~ 1024（共 1025 级）'],1,'每通道 10 位二进制共可编码 L = 2¹⁰ = 1024 个离散灰度级；整数灰度值从 0 起算至 L − 1，因此取值范围为 0 ~ 1023。')}
<h2 data-block-id="b-a492196efd954e42">分辨率与物理极限：像素越多一定越清晰吗？</h2>
<p data-block-id="b-c6ec992723a844f9">日常交流中人们常把“$1920\times 1080$”称为分辨率，但严格来说，这只是图像的<strong>像素尺寸（Pixel Dimensions）</strong>。真正的<strong>空间分辨率</strong>衡量的是图像分辨真实世界细小结构的能力（例如每毫米能区分多少对明暗线条，或印刷排版中每英寸包含多少个点 <strong>DPI</strong>）。同样宽 1000 像素的两张照片，一张拍摄 1 厘米宽的微距芯片，另一张拍摄 100 米宽的广场，前者每个像素代表 10 微米，后者每个像素代表 10 厘米，两者的物理分辨能力显然天差地别。</p>
<p data-block-id="b-ch2-watch-dpi-intro">教材中的经典怀表实验直观展示了 DPI 的物理含义——将同一块怀表保持<strong>完全相同的物理打印尺寸</strong>（约 2 英寸见方），依次把采样与打印密度从 $930\text{ dpi}$ 降低到 $300\text{ dpi}$、$150\text{ dpi}$ 和 $72\text{ dpi}$，观察表盘细节的退化过程：</p>
<div class="image-pair" style="max-width:650px;margin:20px auto;gap:18px">${cf('b-ch2-watch-930','watch-dpi-930','(a) 930 dpi：精细印刷分辨率，外圈秒针细分刻度与微缩文字清晰锐利')}${cf('b-ch2-watch-300','watch-dpi-300','(b) 300 dpi：常规激光打印分辨率，整体依旧清晰，极细微字母边缘略软化')}${cf('b-ch2-watch-150','watch-dpi-150','(c) 150 dpi：指针斜边与表圈圆弧开始出现肉眼可见的锯齿阶梯')}${cf('b-ch2-watch-72','watch-dpi-72','(d) 72 dpi：低采样密度，细小刻度与表盘文字淹没在粗大像素方格中')}</div>
<p data-block-id="b-9971ecd70aab46ba">一个值得深思的问题是：<strong>既然采样网格越密越能捕捉细节，在一块手机传感器上把像素无限做小、做密，就能获得无限清晰的图像吗？</strong>答案是否定的。一方面，传感器总面积固定时，单个像素做得太小会导致进光面积急剧缩水，光子噪声掩盖真实信号；另一方面，任何光学镜头都受制于光的波动衍射，存在物理上的<strong>瑞利衍射极限</strong>（$r = 0.61\lambda / \mathrm{NA}$，其中 $\lambda$ 为波长，$\mathrm{NA}$ 为数值孔径）。一个理想物点经过镜头后本身就会弥散成直径有限的艾里斑，当像素尺寸已经远小于光学弥散斑时，再盲目堆砌像素数量就只是对模糊光斑做过度采样，无法提供新的物理细节。</p>
${quiz('c2-bits','保持图像的空间行列尺寸 M×N 不变，将 8 位灰度图量化为 4 位灰度图，直接减少的是什么？',['像素的总个数','可表示的离散灰度级数（由 256 级降为 16 级）','每个像素对应的实际物理视场面积'],1,'空间网格 M×N 未变，像素总数与物理视场均保持原样；4 位二进制最多编码 2⁴ = 16 个灰度级，减少的是灰度量化精度（强度分辨率）。')}
`));

cp('2','2','pixel-relations','坐标、距离与连通性','数组与平面坐标 · 三种离散距离 · 4/8/m 邻接连通性',reading(H`
<p data-block-id="b-c3ff7b3a337e48f6">开始编写图像处理代码时，初学者最容易混淆的一件事就是<strong>像素坐标的记法</strong>。在数学矩阵与程序数组（如 Python/NumPy 或 C 语言）中，我们习惯按“先行后列”写成 $I[r, c]$：原点在图像<strong>左上角</strong>，行号 $r$ 向下递增，列号 $c$ 向右递增（注意 MATLAB 下标从 $1$ 起算，Python 与本教材数组下标均从 $0$ 起算）。而在书写几何公式或绘图函数时，若采用横轴向右为 $x$、纵轴向下为 $y$ 的平面直角坐标，那么列号就是 $x$、行号就是 $y$，即 $f(x,y) = I[y, x]$。例如数组第 $2$ 行、第 $5$ 列的像素 $I[2,5]$，对应的平面几何坐标就是 $(x,y)=(5,2)$。全书统一遵守这一约定，阅读公式与代码时只需记住“<strong>行对应 $y$（向下），列对应 $x$（向右）</strong>”即可。</p>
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
<p data-block-id="b-391ea60aad4e404f">在离散像素网格上衡量两个位置 $p=(x_1,y_1)$ 与 $q=(x_2,y_2)$ 相距多远，除了大家熟悉的直线<strong>欧氏距离 $D_E$</strong>，还常根据网格移动规则定义另外两种整数距离：</p>
${formula('b-d25c00629f2b4ee1',H`\begin{aligned}D_E(p,q) &= \sqrt{(x_1-x_2)^2+(y_1-y_2)^2}\\[4pt]D_4(p,q) &= |x_1-x_2|+|y_1-y_2|\\[4pt]D_8(p,q) &= \max\big(|x_1-x_2|,\,|y_1-y_2|\big)\end{aligned}`)}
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
${disclosure('拓展阅读：消除混合通路歧义的 m-邻接',H`<p data-block-id="b-a07855ae41364800">在第二组图的 $\bigl[\begin{smallmatrix}1&1\\0&1\end{smallmatrix}\bigr]$ 阵列中，如果采用 8-邻接，从左上走到右下既可以直走两步，也可以直接斜穿一步（虚线所示），在追踪单像素宽的细线轮廓时会产生多余回路。为此教材还定义了 <strong>m-邻接（混合邻接）</strong>：两点满足 4-邻接时直接相连；而当两点处于对角位置 $q\in N_D(p)$ 时，<strong>仅当它们共同的 4-邻域中没有其他前景像素</strong>（即 $N_4(p)\cap N_4(q)\cap V=\varnothing$）才允许走对角步。这样在 $\bigl[\begin{smallmatrix}1&0\\0&1\end{smallmatrix}\bigr]$ 中允许斜连，而在 $\bigl[\begin{smallmatrix}1&1\\0&1\end{smallmatrix}\bigr]$ 中自动屏蔽斜捷径，保证通路唯一。</p>`)}
<h2 data-block-id="b-785d2f7c5c054341">区域的内外边界</h2>
<p data-block-id="b-1be1c6b1e1eb42c6">确定一个连通区域 $R$ 后，紧贴着背景的那一圈区域内部像素称为 $R$ 的<strong>内边界</strong>（也是形态学与边界追踪最常处理的轮廓），而区域外侧紧贴着 $R$ 的那一圈背景像素则称为<strong>外边界</strong>。顺便留意术语上的区分：“边界（Boundary）”是一个二值或已分割区域的几何外周，一定是闭合的；而后文常说的“边缘（Edge）”则是灰度发生剧烈跳变的局部像素点，往往因光照阴影而断断续续，需要进一步连接才能围成区域边界。</p>
${quiz('c2-neighbor','二值图像中有两个前景像素仅在对角线方向接触，且周围邻域全为背景 0。关于它们的连通性，下列说法正确的是？',['在 4 连通与 8 连通下都属于同一连通分量','仅在 8 连通（及 m 连通）下属于同一连通分量','在两种连通定义下都互不连通'],1,'4 邻域只允许水平与垂直移动，周围又没有可借道的桥接像素，因此在 4 连通下分成两个分量；8 邻域包含对角位置，因此合并为一个分量。')}
`));

cp('2','3','image-data','图像类型、存储与数值范围','图像基本类型 · 存储容量计算 · 浮点运算与显示映射',reading(H`
<p data-block-id="b-4c56115be20846c8">根据每个像素记录的信息结构，计算机处理的数字图像主要分为以下几种基本类型：</p>
<ul>
<li data-block-id="b-type-binary-gray"><strong>二值图像（Binary Image）与灰度图像（Grayscale Image）</strong>：二值图只区分背景与前景两个状态（逻辑值 $0$ 和 $1$）；灰度图是单通道二维矩阵，最常见的是 <code>uint8</code> 类型（整数 $0\sim 255$，$0$ 为纯黑，$255$ 为纯白），在科学计算与滤波中间步骤中也常转换为 <code>[0, 1]</code> 范围的浮点数（<code>double</code> / <code>float</code>）。</li>
<li data-block-id="b-92a71b3ccd5b4106"><strong>真彩色图像（RGB Image）与 RGBA 图像</strong>：在每个像素位置叠放红（R）、绿（G）、蓝（B）三个同尺寸通道矩阵；若每个通道占 8 位（共 24 位），就能组合出 $2^{24}\approx 1677$ 万种颜色，足以逼真还原自然色彩，故称“真彩色”。RGBA 则额外增加第 4 个通道 Alpha，用来控制像素的不透明度以实现图层合成。</li>
<li data-block-id="b-13005a0ee52e4455"><strong>索引图像（Indexed Image）</strong>：早年显存有限或制作 GIF 动图、伪彩色标签图时常用的格式。像素矩阵里存的整数并不是亮度本身，而是指向一张独立<strong>颜色查找表（Colormap / Palette）</strong>的行号地址——查表得到对应的 RGB 三元组后才能还原出屏幕颜色。</li>
</ul>
${cf('b-b507757d599047ba','C2-075-00','24 位 RGB 真彩色图像示例')}
<h2 data-block-id="b-e7d9903c1c604927">图像存储容量计算</h2>
<p data-block-id="b-26027d61ac5b483a">对于一幅高 $M$ 行、宽 $N$ 列、包含 $C$ 个通道且每通道量化为 $b$ 位的未压缩图像，其原始像素阵列所需的存储空间为 $M \times N \times C \times b$ 比特（除以 $8$ 即为字节数）。例如一幅 $512\times 512$ 的三通道 8 位真彩色图像，像素数据量恰为 $512\times 512\times 3 = 786\,432\text{ Bytes} = 768\text{ KiB}$。如果将它保存为标准未压缩的 <code>.bmp</code> 位图文件，磁盘文件大小会比 $786\,432$ 字节略大一点——因为文件开头还需要额外存放 14 字节的文件头与 40 字节的位图信息头（记录宽高、位深等元数据）；而保存为 <code>.png</code>（无损压缩）或 <code>.jpg</code>（有损压缩）时，文件体积则会根据画面冗余程度大幅缩小。</p>
${table('b-8bafd566880047fc',['常见图像类型','单像素典型位深','矩阵数值含义与编程留意点'],[['二值图（Binary）','1 bit（内存中常占 1 Byte 逻辑型）','0 表示背景，1 表示前景'],['8 位灰度图（uint8）','8 bits = 1 Byte','整数 0–255 直接对应由黑到白的亮度'],['24 位真彩色（RGB）','3 × 8 bits = 3 Bytes','三个通道分量组合决定颜色（注意 OpenCV 默认通道顺序为 BGR）'],['索引图（Indexed）','常见 8 bits + 独立调色板','整数是色表行号，索引值 3 未必比索引值 2 更亮'],['浮点图像（float/double）','32 或 64 bits / 通道','保留小数与负值，避免滤波或差分中途溢出截断']])}
<h2 data-block-id="b-f2fb313146574af3">数组里的真实数值 vs. 屏幕上的显示映射</h2>
<p data-block-id="rev-20261108-display-observe">做图像处理实验时有一个极易让人产生错觉的地方：<strong>你在屏幕上看到的明暗或色彩，不仅取决于矩阵里的数值，还取决于显示函数采用了哪把“标尺”或色表。</strong>下面以一幅真实灰度值集中在 <code>[82, 158]</code> 区间的胸部 X 射线矩阵 <code>X</code> 为例，同屏对比 MATLAB 中三种常见显示方式——直接显示 <code>imshow(X)</code>、自动归一化显示 <code>imshow(X, [])</code> 以及伪彩色色表显示 <code>imshow(X_norm, cmap)</code> 的效果：这里的参数 <code>cmap</code> 是<strong>颜色映射表（Colormap）</strong>的缩写，在图像处理与显示硬件中也常称为<strong>颜色查找表（Look-Up Table，简称 LUT）</strong>——它本质上是一张预存了 256 行 <code>[R, G, B]</code> 颜色配方的对照表（第 <code>0</code>～<code>255</code> 行各对应一种屏幕颜色），显示时无需改动图像矩阵的底层数值，只需把像素灰度当作行号“查表”换算为对应的 RGB 颜色即可。</p>
`)+lab('display-mapping-lab','真实灰度图的归一化显示与伪彩色映射','点击任意一幅图像上的像素（如肺野暗区或脊柱亮区），对比同一像素在原始矩阵 X、0–255 线性归一化以及伪彩色查找表（如 jet）下的数值与颜色映射。')+reading(H`
<p data-block-id="b-be55a808c84d40e4">三幅图像读取的是同一个底层矩阵 <code>X</code>，观感却截然不同：左图 <code>imshow(X)</code> 对 <code>uint8</code> 数组默认按固定的 <code>[0, 255]</code> 标尺映射，由于全图像素仅落在 <code>82~158</code> 之间，画面整体发灰平淡；中图 <code>imshow(X, [])</code>（等价于 <code>imshow(X, [min(X(:)), max(X(:))])</code>）自动将数组的最小值 <code>82</code> 映射为纯黑 <code>0</code>、最大值 <code>158</code> 映射为纯白 <code>255</code>，骨骼与肺部纹理瞬间拉开反差，而矩阵 <code>X</code> 本身的数值丝毫未改；右图进一步把归一化到 <code>0~255</code> 的灰度值当作行号去查 256 行的伪彩色表（如经典的 <code>jet</code> 色表：低值呈深蓝、中值呈青绿黄、高值呈深红），让人眼对细微的强度梯度更加敏感。</p>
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
