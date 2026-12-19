/* 第 8 章：图像压缩与数字水印 */
'use strict';

cp('8','0','ch8-intro','图像压缩与水印导读','数据冗余消减与信息隐藏 · 无损熵编码、变换量化与鲁棒水印',reading(H`
<p data-block-id="b-ch8-intro-lead">原始像素矩阵是一种极其“奢侈”的记录方式：一张大面积蓝天下的建筑照片，成千上万个相邻像素都在重复相近的数值，而每个像素无论常见还是罕见都一律占用固定的 8 比特。<strong>图像压缩（Image Compression）</strong>做的就是把这些水分挤干，用尽量少的比特传达相同（或视觉上几乎无差）的画面信息；而本章末节的<strong>数字图像水印（Digital Watermarking）</strong>恰好反其道而行之——正因为图像和人眼感知存在不敏感的余量，我们才能把版权标识悄悄藏进像素或变换系数里而不被肉眼察觉。</p>

<figure data-block-id="b-ch8-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 162" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第8章三类数据冗余对应的无损压缩、有损变换压缩与数字水印路线图">
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <!-- Top header banner: 8.1 foundation -->
    <rect x="18" y="14" width="704" height="36" rx="6" fill="#eef4f1" stroke="#bfd0c7" stroke-width="1.4"/>
    <text x="370" y="37" font-size="12.5" font-weight="700" fill="#1c3039">8.1 理论总纲：压缩率 C、香农信息熵 H̃ 与三段式编解码架构（映射器 → 量化器 → 符号编码器）</text>

    <!-- Three columns -->
    <rect x="18" y="62" width="224" height="86" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="130" y="85" font-size="13" font-weight="700" fill="#176d67">无损压缩路线（8.2–8.3）</text>
    <text x="130" y="105" font-size="11" fill="#35584f">消除编码冗余：Huffman / 算术 / LZW</text>
    <text x="130" y="123" font-size="11" fill="#35584f">消除空间冗余：格雷码 RLE · 预测残差</text>
    <text x="130" y="139" font-size="10" fill="#176d67">无量化器 · 解压后逐比特 100% 还原</text>

    <rect x="258" y="62" width="224" height="86" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="370" y="85" font-size="13" font-weight="700" fill="#9c4c27">有损变换压缩路线（8.4–8.5）</text>
    <text x="370" y="105" font-size="11" fill="#5e4537">8.4 分块 8×8 DCT + 视觉量化表 (JPEG)</text>
    <text x="370" y="123" font-size="11" fill="#5e4537">8.5 全图多级小波分解免块效应压缩</text>
    <text x="370" y="139" font-size="10" fill="#9c4c27">利用心理视觉冗余换取十倍以上高压缩率</text>

    <rect x="498" y="62" width="224" height="86" rx="7" fill="#ffffff" stroke="#8a9992" stroke-width="1.5"/>
    <text x="610" y="85" font-size="13" font-weight="700" fill="#2c3d37">信息隐藏与攻防（8.6）</text>
    <text x="610" y="105" font-size="11" fill="#4f6159">空域 LSB 最低位脆弱水印（一压即碎）</text>
    <text x="610" y="123" font-size="11" fill="#4f6159">DCT 中低频骨干系数鲁棒盲水印</text>
    <text x="610" y="139" font-size="10" fill="#5c6e66">直接检验有损压缩到底扔掉了什么信息</text>
  </g>
</svg>
<figcaption>第 8 章结构地图：从三类冗余出发，分立“严格可逆无损编码”与“高倍率有损变换编码”，并在数字水印攻防中完成互证</figcaption>
</figure>

<h2 data-block-id="b-ch8-intro-logic">全章六节的阅读线索</h2>
<p data-block-id="b-ch8-intro-p1">抓住 <a href="#compression-fundamentals">8.1 节</a>提出的<strong>三类冗余（编码冗余、空间像素间冗余、心理视觉冗余）</strong>，就能一眼看清后面每一节算法在“三段式流水线”里负责哪一环：</p>
<p data-block-id="b-ch8-intro-p2">如果应用场景要求<strong>绝对不能改掉任何一个像素值</strong>（如医学诊断原片归档、程序图标与文字扫描），我们就跳过不可逆的量化器，走<strong>无损压缩路线</strong>：<a href="#entropy-coding">8.2 节</a>专门对付编码冗余，用“高频符号配短码、低频符号配长码”的 <strong>Huffman 编码</strong>、突破整数比特限制的<strong>算术编码</strong>或动态建词表的 <strong>LZW 字典编码</strong>逼近香农熵下界；<a href="#predictive-coding">8.3 节</a>则往前加一道可逆映射器来消除相邻像素的空间冗余——要么把图像拆成格雷码位平面做<strong>游程编码（RLE）</strong>，要么只记录当前像素与左邻/上邻预测值之间的微小残差（<strong>无损预测编码</strong>）。</p>
<p data-block-id="b-ch8-intro-p3">如果面向日常照片存储与网络传输，愿意舍弃人眼察觉不到的细碎高频起伏来换取十倍以上的体积缩减，就进入承接第 7 章的<strong>有损变换压缩路线</strong>：<a href="#jpeg-coding">8.4 节</a>完整拆解通行全球的 <strong>JPEG 标准</strong>（$8\times 8$ 分块 DCT → 除以高频步长大、低频步长小的心理视觉量化表取整 → Zig-zag 蛇形扫描聚集长串零值），并揭示极低码率下“块效应”的由来；<a href="#wavelet-coding">8.5 节</a>用全图多级小波变换替代硬分块（JPEG 2000 核心思想），彻底告别块接缝并支持“先出模糊全貌、再逐步变清晰”的渐进传输。最后在 <a href="#watermarking">8.6 节</a>中，你将亲眼看到 JPEG 量化如何瞬间粉碎藏在像素最低有效位（LSB）里的空间域水印，而藏在 DCT 重要系数上的变换域水印却能顽强存活——反过来加深对有损压缩机理的理解。</p>

<h2 data-block-id="b-ch8-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch8-goal-1">区分编码冗余、空间冗余与心理视觉冗余，能计算压缩率 $C$、相对数据冗余 $R$、平均码长 $L_{\mathrm{avg}}$ 与香农一阶信息熵 $\tilde{H}$。</li>
  <li data-block-id="b-ch8-goal-2">掌握前缀码唯一可译条件，能够根据给定符号概率表独立构造 Huffman 编码树并写出各符号变长码字，理解 RLE、格雷码位平面与预测残差降熵的原理。</li>
  <li data-block-id="b-ch8-goal-3">掌握 JPEG 分块 DCT 压缩流程（零移、心理视觉量化表除法取整、Zig-zag 扫描）及块效应成因，理解小波压缩免块效应与渐进传输的优势。</li>
  <li data-block-id="b-ch8-goal-4">理解空间域 LSB 脆弱水印与变换域（DCT）鲁棒水印在不可见性与抗有损压缩攻击能力上的本质差异。</li>
</ul>

<h2 data-block-id="b-ch8-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch8-qp-list">
  <li><strong>压缩指标与三类冗余</strong>：压缩率 $C=b/b'$、相对数据冗余 $R=1-1/C$；三大冗余中，<strong>编码冗余</strong>（定长码浪费）与<strong>空间/时间冗余</strong>（相邻像素高度相关）可无损消除，而<strong>心理视觉冗余</strong>（舍弃人眼不敏感高频起伏）必须通过不可逆量化消除；任何无损编码的平均码长 $L_{\mathrm{avg}}=\sum l_k p_k$ 均受香农熵 $\tilde{H}=-\sum p_k\log_2 p_k$ 下界约束。<a class="qp-ref" href="#compression-fundamentals">8.1 节</a></li>
  <li><strong>无损熵编码与空间去相关</strong>：Huffman 编码通过自底向上合并最小概率节点构造即时前缀码（高频短码、低频长码）；算术编码把整段符号映射到 $[0,1)$ 区间突破单符号至少 $1\text{ bit}$ 限制；LZW 边扫边建词典适合重复模式；位平面（配合格雷码降低高比特跳变）行程编码（RLE）与预测残差（DPCM）先消除空间相关、再交熵编码。<a class="qp-ref" href="#entropy-coding">8.2 节</a><a class="qp-ref" href="#predictive-coding">8.3 节</a></li>
  <li><strong>JPEG 核心流程与失真来源</strong>：将图像切为 $8\times 8$ 块并平移 $-128$ $\to$ 二维 DCT $\to$ <strong>除以心理视觉量化表并四舍五入（整个 JPEG 流程中唯一引入有损信息丢弃的步骤！）</strong> $\to$ Zig-zag 蛇形扫描把高频连续零串聚拢后做行程与熵编码；极高压缩比下相邻块独立量化会产生明显的<strong>块效应（Blocking Artifacts）</strong>。<a class="qp-ref" href="#jpeg-coding">8.4 节</a></li>
  <li><strong>小波压缩（JPEG 2000 思路）优势</strong>：在整幅图像（或大瓦片）上做多级二维 DWT 再嵌入量化编码，彻底消除 $8\times 8$ 硬分块接缝，并天然支持按分辨率或码率逐层精细化的渐进传输。<a class="qp-ref" href="#wavelet-coding">8.5 节</a></li>
  <li><strong>数字水印攻防权衡</strong>：水印设计须在<strong>不可见性</strong>与<strong>鲁棒性</strong>之间权衡——空域最低有效位（LSB）嵌入虽不可见且容量大，但极度脆弱（经一次轻度 JPEG 压缩或滤波即被摧毁，常用于篡改检测）；将水印嵌入 DCT/小波的中频重要系数则可有效抵御常规有损压缩与噪声攻击。<a class="qp-ref" href="#watermarking">8.6 节</a></li>
</ul>
`));

cp('8','1','compression-fundamentals','图像压缩基础：三类冗余与信息熵','压缩率与相对冗余 · 编码/空间/心理视觉三类冗余 · 香农一阶熵与三段式通用框图',reading(H`
<p data-block-id="ch8-1-hook">先来算一笔日常存储账：一幅普通的 $1024 \times 768$ 真彩色图像（每像素红、绿、蓝各占 8 bit，共 24 bit），如果不加压缩直接把像素阵列存进硬盘，需要 $1024 \times 768 \times 3 \approx 2.26\text{ MB}$；如果拍摄一段 $1920 \times 1080$、每秒 30 帧的未压缩全彩视频，短短 1 分钟的数据量就高达 $10.4\text{ GB}$！然而平时手机拍一张几百万像素的风景照，文件往往只有几百 KB，网页加载更是眨眼即成——被挤掉的那 $80\% \sim 95\%$ 字节究竟去了哪里？这就是本章要揭开的<strong>图像数据压缩（Image Compression）</strong>艺术。</p>

<h2 data-block-id="ch8-1-cr-rd">1. 数据不等于信息：压缩率 $C$ 与相对数据冗余 $R$</h2>
<p data-block-id="ch8-1-cr-text">理解压缩的第一步，是严格区分<strong>数据（Data）</strong>和<strong>信息（Information）</strong>：信息是画面真正要传达的内容含义，数据则是用来记录它的二进制比特载体。如果同一份信息原来用了 $b$ 个比特表示，换一种紧凑编码后只用了 $b'$ 个比特，两者的比值就定义为<strong>压缩率（Compression Ratio）$C$</strong>，省下的比特占比就称为原表示中的<strong>相对数据冗余（Relative Data Redundancy）$R$</strong>：</p>
${formula('ch8-1-cr-eq',H`C = \frac{b}{b'},\qquad R = 1 - \frac{1}{C} = \frac{b - b'}{b}`,'例如将 10 MB 的原始像素数据压缩为 1 MB（记作 10:1 压缩），则 C = 10，R = 1 − 1/10 = 0.9，说明原数据中 90% 都是冗余。')}

<h2 data-block-id="ch8-1-three-red">2. 数字图像里的钱都浪费在哪儿？——三类基本冗余</h2>
<p data-block-id="ch8-1-three-lead">面对一张原始像素矩阵，所有的压缩算法万变不离其宗，瞄准的全是以下三座“冗余金矿”中的一处或多处：</p>
<ol data-block-id="ch8-1-red-list">
  <li><strong>编码冗余（Coding Redundancy）</strong>：不管各个灰度值出现得有多频繁，一律死板地分配相同长度的二进制位（如每个像素固定用 8 bit）。举个极端例子，一张只有黑白两级灰度的扫描文档如果存成 8 位灰度图，1 bit 就能说清的事硬花了 8 bit，其中 $87.5\%$ 全是编码冗余！一般地，若灰度级 $r_k$ 出现的概率为 $p(r_k)$、分配给它的码字长度为 $l(r_k)$ 比特，则每像素所需的<strong>平均码长</strong>为：
  ${formula('ch8-1-lavg',H`L_{\mathrm{avg}} = \sum_{k=0}^{L-1} l(r_k)\,p(r_k)`)}
  给常见灰度配短码、罕见灰度配长码（变长编码），就能在不丢一分一毫像素的前提下把 $L_{\mathrm{avg}}$ 压下来。</li>
  <li><strong>空间与时间冗余（Spatial and Temporal Redundancy，像素间冗余）</strong>：自然图像绝不是杂乱无章的雪花噪点——晴朗天空、光滑桌面和人物皮肤内部，相邻像素的灰度值几乎一模一样；监控或电影相邻两帧之间更是有九成背景静止不动。既然一个像素的数值很大程度上可以由它身旁的邻居猜出来，挨个像素独立重复存储就造成了巨大的空间/时间冗余。</li>
  <li><strong>心理视觉冗余（Psychovisual Redundancy，不相关视觉信息）</strong>：人眼视觉系统并不是一台冷冰冰的精密光度计——我们对大面积亮暗跃迁非常敏感，却对浓密树叶或织物里极细碎的高频灰度起伏相当迟钝。主动舍弃这部分人眼根本察觉不到的细微数值差异，这一操作称为<strong>量化（Quantization）</strong>。</li>
</ol>
<p data-block-id="ch8-1-lossless-lossy">留意一条至关重要的分水岭：消除前两类冗余（编码冗余与空间冗余）的过程是<strong>完全可逆的无损压缩（Lossless Compression）</strong>，解压后每个像素与原图逐比特分毫不差（医学影像归档、卫星原始遥感数据、法律文书扫描必须守住这条底线）；而消除心理视觉冗余必然伴随不可逆的信息丢弃，属于<strong>有损压缩（Lossy Compression）</strong>，以人眼可接受的轻微失真换取十倍乃至数十倍的惊人压缩率。</p>

<h2 data-block-id="ch8-1-entropy">3. 香农一阶信息熵 $\tilde{H}$：单像素无损编码的理论极限</h2>
<p data-block-id="ch8-1-entropy-text">如果只单独统计每个像素灰度的出现概率 $p(r_k)$ 来设计变长码，平均码长 $L_{\mathrm{avg}}$ 到底最低能压到多少比特？信息论创始人克劳德·香农（Claude Shannon）给出了著名的<strong>一阶信息熵（First-Order Entropy）</strong>公式：</p>
${formula('ch8-1-entropy-eq',H`\tilde{H} = -\sum_{k=0}^{L-1} p(r_k)\log_2 p(r_k)\qquad\text{（单位：bit / 像素，约定 }0\log_2 0 = 0\text{）}`,'当所有 L 个灰度等概率出现（p_k = 1/L）时熵达到最大 log₂ L；当全图只有唯一一种纯色（p₀ = 1）时，毫无悬念，熵为 0 bit！')}
<p data-block-id="ch8-1-shannon-note"><strong>香农无噪编码定理（第一定理）</strong>指出：对于独立同分布的无记忆信源，任何无损编码的平均每符号比特数都满足 $L_{\mathrm{avg}} \ge \tilde{H}$。不过阅读图像熵时千万要留个心眼：$\tilde{H}$ 只看了直方图频数，完全没看像素之间的空间位置关系（回忆第 3-1.2 节像素随机洗牌实验：把舞者照片洗成满屏雪花后直方图不变，$\tilde{H}$ 分毫不差；但原照片相邻像素大片雷同，先做第 8.3 节的空间去相关后再编码，实际无损码率完全可以远低于原图直方图算出的 $\tilde{H}$！）。</p>

<h2 data-block-id="ch8-1-model">4. 通用图像编解码三段式框图（为什么解码器里没有“反量化器”？）</h2>
<p data-block-id="ch8-1-model-text">几乎所有现代图像压缩标准（从 PNG 到 JPEG、JPEG 2000），都可以装进下面这座简洁的<strong>三段式信源编解码架构</strong>中，三个模块恰好各司其职对付一类冗余：</p>
<figure data-block-id="ch8-1-svg-codec" class="reading-figure">
<svg viewBox="0 0 760 190" role="img" aria-label="图像信源编码器与解码器三段式通用架构框图" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Encoder -->
  <g transform="translate(18,16)">
    <text x="8" y="15" font-size="13" font-weight="600" fill="#176d67">(a) 信源编码器（压缩端）</text>
    <text x="6" y="56" font-size="12" font-weight="600" fill="#1c3039">输入 f(x,y)</text>
    <line x1="72" y1="52" x2="104" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="104" y="30" width="150" height="44" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="179" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">1. 映射器 (Mapper)</text>
    <text x="179" y="65" text-anchor="middle" font-size="10.5" fill="#47635a">减空间冗余（预测 / DCT / 小波）</text>

    <line x1="254" y1="52" x2="290" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="290" y="30" width="166" height="44" rx="5" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.6"/>
    <text x="373" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="#bb653e">2. 量化器 (Quantizer)</text>
    <text x="373" y="65" text-anchor="middle" font-size="10.5" fill="#88502e">减心理视觉冗余〔不可逆！无损省去〕</text>

    <line x1="456" y1="52" x2="492" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="492" y="30" width="146" height="44" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="565" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">3. 符号编码器</text>
    <text x="565" y="65" text-anchor="middle" font-size="10.5" fill="#47635a">减编码冗余（Huffman / 算术）</text>

    <line x1="638" y1="52" x2="668" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <text x="674" y="56" font-size="12" font-weight="600" fill="#1c3039">压缩码流</text>
  </g>
  <!-- Decoder -->
  <g transform="translate(18,105)">
    <text x="8" y="15" font-size="13" font-weight="600" fill="#1c3039">(b) 信源解码器（解压端：仅包含两步可逆逆运算，不存在真正恢复原精度的“逆量化器”）</text>
    <text x="6" y="54" font-size="12" font-weight="600" fill="#1c3039">压缩码流</text>
    <line x1="66" y1="50" x2="130" y2="50" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="130" y="28" width="176" height="42" rx="5" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="218" y="53" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">符号解码器（精确查表还原）</text>

    <line x1="306" y1="50" x2="390" y2="50" stroke="#1c3039" stroke-width="1.7" stroke-dasharray="4 3"/>
    <text x="348" y="42" text-anchor="middle" font-size="10.5" fill="#bb653e">量化损失已固定</text>

    <rect x="390" y="28" width="186" height="42" rx="5" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="483" y="53" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">逆映射器（IDCT / 逆小波 / 累加）</text>

    <line x1="576" y1="50" x2="646" y2="50" stroke="#1c3039" stroke-width="1.7"/>
    <text x="652" y="54" font-size="12" font-weight="600" fill="#1c3039">重建 f̂(x,y)</text>
  </g>
</svg>
<figcaption>信源压缩与解压缩标准模型：映射与符号编码均可严格逆转，唯有中间的量化舍入是多对一不可逆操作</figcaption>
</figure>
<p data-block-id="ch8-1-fidelity">对于经历过量化的有损重建图像 $\hat{f}(x,y)$，评价其质量好坏通常双管齐下：一是第 5.5 节已经熟悉的<strong>客观保真度指标</strong>（均方根误差 $\operatorname{RMSE} = \sqrt{\operatorname{MSE}}$ 与峰值信噪比 $\operatorname{PSNR}$）；二是组织观察者按视觉舒适度打分的<strong>主观保真度评价</strong>。先在下方实验中核算编码冗余与图像信息熵：</p>
`)+lab('redundancy-entropy-lab','四级灰度编码冗余手算核对与真实图像一阶熵对比','上半部分在经典 4 灰度概率表上对比 8 位定长、2 位定长与最优变长码的平均码长 L_avg、压缩率 C 及香农熵 H̃；下半部分切换不同真实图像观察灰度分布宽窄如何决定一阶信息熵。')+reading(H`
${disclosure('扩展阅读：信源编码 vs. 信道编码——为什么刚费劲删掉冗余，发送时又要人为加回冗余？','<p>通信系统里其实串联着两套目标截然相反的编码器：本章学习的压缩属于“信源编码”，目标是抽干原始数据里的自然冗余，让比特流越短越好；而当压缩后的紧凑码流要穿过充满电磁干扰的无线信道时，错 1 个比特就可能导致整片画面解码崩溃！为此工程师会在信源编码之后再套一层“信道编码”（如汉明纠错码、LDPC 码），有目的地附加少量精密设计的校验比特，使接收端一旦发现个别比特翻转就能自动纠错复原。</p>','ch8-1-channel-ext')}
${quiz('ch8-1-quiz','在“映射器 → 量化器 → 符号编码器”三段式图像压缩模型中，如果要设计一套医学 X 光片的严格无损压缩系统，应当对哪一个模块动手术？',['去掉映射器，直接量化原像素','必须去掉（旁路）不可逆的量化器，只保留可逆映射器与无损符号编码器','去掉符号编码器'],1,'映射器（如差分预测或整数可逆小波）与符号编码器（如 Huffman 或算术编码）都是严格一对一可逆的；唯有量化器执行多对一舍入合并，是整个流水线中唯一造成不可逆信息损失的环节。')}
`));

cp('8','2','entropy-coding','无损变长与字典编码：Huffman、算术与 LZW','无前缀唯一可译条件 · 霍夫曼建树法 · 算术区间细分 · LZW 自生长字典编码',reading(H`
<p data-block-id="ch8-2-hook">想消除编码冗余，直觉非常简单：效仿摩尔斯电码（英文里最高频的字母 <code>E</code> 只发一个短点 <code>·</code>，罕见的 <code>Q</code> 才发四拍 <code>--·-</code>），给高频灰度分配短二进制码，给低频灰度分配长码。然而电报员靠停顿间隔区分字母，计算机里的二进制文件却是头尾紧挨、毫无空格的一长串 <code>010110...</code>——如果冒失地给符号 $a_1, a_2, a_3$ 分配码字 <code>0</code>、<code>1</code>、<code>01</code>，解码器读到 <code>01</code> 时立刻抓瞎：这究竟是两个符号 $a_1a_2$，还是单个符号 $a_3$？</p>

<h2 data-block-id="ch8-2-huffman">1. 霍夫曼编码（Huffman Coding）：挂在二叉树叶子上的最优前缀码</h2>
<p data-block-id="ch8-2-prefix">为了彻底杜绝解码歧义，码表必须满足一条铁律——<strong>无前缀条件（Prefix-Free Condition）</strong>：<strong>任何一个合法码字，都绝不能成为另一个合法码字的开头前缀！</strong>把它画成一棵左枝标 <code>0</code>、右枝标 <code>1</code> 的二叉树就极其直观：所有待编码符号只允许安放在<strong>最末端的叶子节点</strong>上，绝不允许占据中途的树枝分叉口。这样解码器只需从根节点出发，顺着比特流逐位往左/往右走，一脚踩到叶子就立刻唯一确定一个符号并跳回树根，无需任何分隔符，也无需向后偷看哪怕半个比特（因此称为<strong>瞬时唯一可译码</strong>）。</p>
<p data-block-id="ch8-2-huff-steps">1952 年，大卫·霍夫曼证明了一个极其简洁的贪心两步法，总能造出“单符号逐个编码”前提下平均码长最短的二叉树（对照冈萨雷斯经典 6 符号算例：$a_2:0.4,\; a_6:0.3,\; a_1:0.1,\; a_4:0.1,\; a_3:0.06,\; a_5:0.04$）：</p>
<ol data-block-id="ch8-2-huff-ol">
  <li><strong>自底向上合并最小概率对（化简信源）</strong>：把所有符号按概率从大到小排好；每次挑出<strong>概率最小的两个节点</strong>合并成一个新父节点（概率相加，如先合并 $0.06+0.04=0.10$，下一轮再与原有的 $0.10$ 合并为 $0.20$……），不断重复直到最后只剩两个总分支（$0.6$ 与 $0.4$）。</li>
  <li><strong>自顶向下回溯分配 <code>0 / 1</code></strong>：从最终树根往回走，每次分叉给两条支路分别贴上 <code>0</code> 和 <code>1</code>（左右互换不影响码长）。概率高达 $0.4$ 的 $a_2$ 一步到位分得 1 位短码 <code>1</code>（或 <code>0</code>），而罕见的 $a_3, a_5$ 经历四次合并自然沉在树底，分得 5 位长码！</li>
</ol>
${formula('ch8-2-huff-calc',H`L_{\mathrm{avg}} = 0.4(1) + 0.3(2) + 0.1(3) + 0.1(4) + 0.06(5) + 0.04(5) = \mathbf{2.20\text{ bit/符号}}\quad(\text{香农熵 }\tilde{H} \approx 2.1435\text{ bit})`,'若用等长二进制编码 6 个符号，每个符号需 ⌈log₂ 6⌉ = 3 bit；霍夫曼编码一步省去 26.7% 比特，与理论熵下界仅差 0.056 bit！')}
<p data-block-id="ch8-2-lab1-lead">在下方交互实验里修改各符号权重或点击切换典型算例，亲眼观察霍夫曼二叉树的生长形态，并输入 <code>0/1</code> 位串验证瞬时无前缀解码：</p>
`)+lab('huffman-tree-lab','霍夫曼二叉树自动构造与无前缀位串瞬时解码','修改各符号频数权重（或选择预设算例），实时查看生成的无前缀二叉树、平均码长 L_avg 与香农熵 H̃ 的差距，以及下方示例消息的无歧义切分解码过程。')+reading(H`
${quiz('ch8-2-quiz','下列四组针对三符号信源 {A, B, C} 设计的二进制变长码中，哪一组满足“瞬时无前缀码”条件（无需分隔符即可从左到右唯一解码）？',['A: 0,  B: 1,  C: 01','A: 0,  B: 10,  C: 110','A: 01,  B: 010,  C: 11','A: 1,  B: 10,  C: 0'],1,'选项 B 中 0、10、110 没有任何一个是另一个的开头前缀（在二叉树上 0 为左叶，右子树分出左叶 10 与右枝 110）；其余三个选项中均存在某短码字恰好是另一长码字前缀的冲突。')}

<h2 data-block-id="ch8-2-arith">2. 算术编码（Arithmetic Coding）：突破“每符号至少 1 比特”的实数区间接力</h2>
<p data-block-id="ch8-2-arith-why">霍夫曼编码在“每个符号单独配一串整数位码字”的规则下已经做到极致，但这条规则本身藏着一块天花板：<strong>哪怕某个背景灰度出现的概率高达 $0.95$（理论信息量仅 $-\log_2 0.95 \approx 0.074\text{ bit}$），霍夫曼最短也得给它发 1 个完整比特！</strong>十几个连续背景像素排在一起，白白多花十倍比特。</p>
<p data-block-id="ch8-2-arith-how"><strong>算术编码</strong>彻底打破了“一符号一码字”的框框：它把<strong>整串消息序列联合起来，映射成半开实数区间 $[0, 1)$ 内一段独一无二的子区间</strong>！规则就像一把不断放大刻度的游标卡尺——以冈萨雷斯图 8.12 的四符号信源（$a_1:0.2,\; a_2:0.2,\; a_3:0.4,\; a_4:0.2$，累计分段依次占 $[0,0.2), [0.2,0.4), [0.4,0.8), [0.8,1.0)$）编码五元消息 <code>a1 a2 a3 a3 a4</code> 为例：</p>
<ul data-block-id="ch8-2-arith-steps">
  <li>初始握有完整区间 $[0, 1)$；第 1 个符号读入 <code>a1</code>（占前 $20\%$），当前区间收缩为 $[0,\, 0.2)$；</li>
  <li>第 2 个符号读入 <code>a2</code>（占当前区间的 $20\% \sim 40\%$），区间进一步缩窄为 $[0.04,\, 0.08)$（宽度 $0.04$）；</li>
  <li>连续读入两个高频符号 <code>a3</code>（每次占 $40\% \sim 80\%$），区间依次收束为 $[0.056,\, 0.072)$ 与 $[0.0624,\, 0.0688)$；</li>
  <li>最后读入兼作序列结束标志的 <code>a4</code>（占末尾 $80\% \sim 100\%$），锁定最终目标区间 $\mathbf{[0.06752,\, 0.0688)}$！</li>
</ul>
<p data-block-id="ch8-2-arith-decode">编码结束时，只需在最终区间 $[0.06752, 0.0688)$ 里挑一个位数最短的数字（例如十进制小数 <code>0.068</code>）发给接收方！接收方看到 <code>0.068</code> 落在 $[0, 0.2)$ 内，立刻断定首符号必为 <code>a1</code>；减掉下界 $0$ 再除以宽度 $0.2$ 还原出 $(0.068-0)/0.2 = 0.34 \in [0.2, 0.4)$，断定第二符号必为 <code>a2</code>……如此抽丝剥茧直至撞见结束符 <code>a4</code>。序列越长，单符号平均比特数就能<strong>任意逼近香农信息熵 $\tilde{H}$</strong>！在下方区间缩放器中亲手体验这一过程：</p>
`)+lab('arithmetic-interval-lab','算术编码 [0, 1) 实数区间逐级细分可视化','选择或修改待编码符号串（默认复现原书 a1 a2 a3 a3 a4），观察每一级如何按概率比例切取上一级区间，以及最终最短代表小数与理论熵的对比。')+reading(H`

<h2 data-block-id="ch8-2-lzw">3. LZW 字典编码：无需先验概率、边扫描边学词组的通用利器</h2>
<p data-block-id="ch8-2-lzw-text">霍夫曼与算术编码都要事先知道各灰度的概率分布；而 <strong>LZW（Lempel–Ziv–Welch）编码</strong>（广泛内置于 <code>GIF</code>、<code>TIFF</code> 与 <code>PDF</code> 格式）走了一条截然不同的<strong>动态字典路线</strong>——它不仅不需要预先统计直方图，还能把反复相邻出现的<strong>多像素组合</strong>整块打包成一个定长索引号，顺带吃掉一大块空间冗余！</p>
<p data-block-id="ch8-2-lzw-rule">以 8 位灰度图配一个容量 512 项（9 bit 索引）的字典为例：出发前先把单个灰度 <code>0 ~ 255</code> 预先填入字典第 <code>0 ~ 255</code> 号位置，第 <code>256</code> 号起留空待用。随后按行扫描像素，维护“当前已识别前缀串 $P$”并拼上下一个读入像素 $C$：</p>
<ul data-block-id="ch8-2-lzw-ul">
  <li>若拼接串 $P\text{-}C$ <strong>已经在字典里</strong>：暂不输出任何编码，令 $P \leftarrow P\text{-}C$ 继续往长里攒；</li>
  <li>若拼接串 $P\text{-}C$ <strong>不在字典里</strong>：① 立即输出已识别前缀 $P$ 的字典编号；② 把新见到的词组 $P\text{-}C$ 登记进字典下一个空槽位（256、257……）；③ 令 $P \leftarrow C$ 重新起步！</li>
</ul>
<p data-block-id="ch8-2-lzw-table-intro">对照冈萨雷斯例 8.7 那幅左暗右亮的 $4 \times 4$ 竖直边缘小图（每行均为 <code>39, 39, 126, 126</code>，共 16 个像素 = 128 bit），看看字典是怎样越滚越聪明的：</p>
${table('ch8-2-lzw-table',['扫描步次（节选）','当前已识别串 P','新读入像素 C','输出字典码字','新登记字典项（槽位 : 词组）'],[
  ['第 1 步','空 ∅','39','（无输出）','39 已在初始字典，令 P = 39'],
  ['第 2 步','39','39','39','256 : 39-39（首次学会双连暗点！）'],
  ['第 3 步','39','126','39','257 : 39-126（学会暗到亮边缘！）'],
  ['第 4 步','126','126','126','258 : 126-126（学会双连亮点！）'],
  ['第 5–6 步（进入第 2 行）','39 → 39-39','39 → 126','256（一码顶俩像素！）','260 : 39-39-126（进一步扩展为三像素串！）'],
  ['……（扫完全部 16 像素）','共输出 10 个 9-bit 码字','总计 90 bit（原 128 bit）','码流：39, 39, 126, 126, 256, 258, 260, 259, 257, 126','无需在文件中附带字典！']
])}
<p data-block-id="ch8-2-lzw-magic">LZW 最令人拍案叫绝的设计在于：<strong>动态生成的扩展字典根本不需要存进压缩文件里！</strong>解码端同样只揣着初始 <code>0~255</code> 单字表出发，每读进一个码字，就能利用“上一轮刚译出的字符串 + 本轮译出字符串的首像素”同步把编码端当年登记的 <code>256, 257...</code> 一模一样地重建出来。</p>
${disclosure('扩展阅读：免建树的哥伦布编码（Golomb Coding）与 PNG 诞生轶事','<p>在下一节将要学到的预测残差编码中，非负整数往往服从单调递减的几何分布（0 最多，越大越稀少）。针对这种规律明确的分布，无需费力构造霍夫曼树，直接把整数 n 除以参数 m 拆成“商 q（用 q 个 1 加一个 0 的一元码表示）”和“余数 r（用短二进制表示）”拼起来，就是高效的哥伦布编码（JPEG-LS 无损标准核心）。另有一桩著名历史插曲：由于早年 GIF 使用的 LZW 算法受专利保护并在 1994 年宣布收费，开源社区连夜联手采用“空间行预测滤波 + 无专利的 LZ77/霍夫曼（DEFLATE）”设计出了今天统治互联网透明图像的 PNG 格式！</p>','ch8-2-golomb-ext')}
`));

cp('8','3','predictive-coding','位平面、行程编码与预测编码（DPCM）','行程编码 RLE · 格雷码消除位平面翻转 · 空间线性预测残差降熵与闭环有损 DPCM',reading(H`
<p data-block-id="ch8-3-hook">把上一节的最优霍夫曼编码直接套在一幅 $512 \times 512$ 的普通 8 位人物照片上，结果往往会给初学者浇一盆冷水：原图每像素 $8\text{ bit}$，霍夫曼拼尽全力也只能压到 $7.4\text{ bit}$ 左右（压缩率才 $1.08:1$）！并不是霍夫曼不够好，而是因为自然照片从黑发、灰衣到亮背景应有尽有，全图灰度直方图本身就铺得很平很宽，单像素一阶熵 $\tilde{H}$ 高达 $7.38\text{ bit}$。<strong>要想真正压动自然图像，就必须跳出“单像素各自为战”的思维，动手拆除相邻像素之间强烈的空间相关性！</strong></p>

<h2 data-block-id="ch8-3-rle-gray">1. 行程编码（RLE）与“格雷码位平面”巧破二进制翻转陷阱</h2>
<p data-block-id="ch8-3-rle-text">对于大面积纯色块的工程制图、动漫图标或二值掩膜，消除相邻重复最直观的办法就是<strong>行程编码（Run-Length Encoding, RLE，又称游程编码）</strong>：遇到同一行连续重复出现的像素值（称为一个“行程”），不再逐个罗列 <code>aaabbbbcccceeddaa</code>，而是直接记成“重复次数 + 数值”的二元对 <code>(3,a)(4,b)(4,c)(2,e)(2,d)(2,a)</code>。色块越宽阔平整，压缩比越惊人（反之若拿去压相邻像素全不相同的噪点图，处处游程长度为 $1$，加上计数开销反而会让文件变大）。</p>
<p data-block-id="ch8-3-gray-trap">如果想把 RLE 推广到 8 位连续灰度图，可以把每个像素的 8 位二进制拆成<strong>从最高有效位（MSB，第 7 位，权重 128）到最低有效位（LSB，第 0 位，权重 1）共 8 张二值位平面图</strong>分别做游程编码。然而直接按普通自然二进制拆解时，会撞上一个著名的<strong>“127–128 全位翻转陷阱”</strong>：想象人物脸颊上一段灰度在 $127$ 与 $128$ 之间轻微起伏 $1$ 级的平滑区域——在自然二进制下，$127 = \mathtt{01111111}$，而 $128 = \mathtt{10000000}$，<strong>仅仅相差 1 个灰阶，全部 8 个比特位竟然同时彻底反转！</strong>原本平坦的肌肤在所有位平面上都被撕裂成细碎交错的伪轮廓噪点，游程瞬间碎成渣。</p>
<p data-block-id="ch8-3-gray-code">破解之道优雅至极：拆位平面之前，先对 8 位二进制 $a_7a_6\cdots a_0$ 做一步完全可逆的异或运算，转换成<strong>格雷码（Gray Code）</strong> $g_7g_6\cdots g_0$：</p>
${formula('ch8-3-gray-eq',H`g_7 = a_7,\qquad g_i = a_i \oplus a_{i+1}\quad(0 \le i \le 6)`,'⊕ 表示按位异或（相同得 0，相异得 1）。格雷码的核心性质是：任意两个相邻整数之间，永远有且仅有 1 个比特位发生改变！')}
<p data-block-id="ch8-3-gray-verify">拿刚才的 $127$ 与 $128$ 代入一算：$127 \to \mathtt{01000000}$，$128 \to \mathtt{11000000}$——除了最高位正常跨界外，底下 7 个位平面全部稳如泰山保持纯 <code>0</code>！高阶位平面的连续黑白游程长度大幅增加，无损压缩率显著提升。</p>

<h2 data-block-id="ch8-3-dpcm">2. 预测编码（DPCM）：一减定乾坤，把宽直方图压成零中心尖塔</h2>
<p data-block-id="ch8-3-dpcm-text">对于色彩细腻的自然照片，比拆位平面更直接强大的空间去相关武器是<strong>预测编码（Predictive Coding / 差分脉冲编码调制 DPCM）</strong>。道理再朴素不过：按从左到右、从上到下的顺序扫描图像时，当前像素 $f(x,y)$ 左边的邻居 $f(x, y-1)$ 和上边的邻居 $f(x-1, y)$ 刚刚已经被编码（在接收端也刚刚被解码出来！）。既然相邻像素十有八九亮度相近，我们直接用左边或左上邻居组合成一个<strong>预测值 $\hat{f}(x,y)$</strong>（例如最简洁的左邻一阶预测 $\hat{f}(x,y) = f(x, y-1)$），然后<strong>只编码真实值与预测值之间的微小差值——预测误差 $e(x,y)$</strong>：</p>
${formula('ch8-3-dpcm-eq',H`\hat{f}(x,y) = \operatorname{round}\!\big[\alpha\,f(x,y-1) + (1-\alpha)\,f(x-1,y)\big],\qquad e(x,y) = f(x,y) - \hat{f}(x,y)`,'无损解码端拿到残差 e(x,y) 后，用自己手里完全相同的已恢复邻居算出 f̂(x,y)，相加 f = f̂ + e 即 100% 精确还原！')}
<p data-block-id="ch8-3-dpcm-entropy">这一减看似只用了一次小学减法，对统计直方图的改造却是翻天覆地的：整张照片大片天空、墙面与衣物内部的相邻像素差全都是 $0$ 或 $\pm 1, \pm 2$，只有轮廓边缘处才会冒出少量较大差值！<strong>原本铺满 <code>0~255</code> 的宽平直方图，瞬间坍缩成一座紧贴在 <code>0</code> 周围高耸入云的拉普拉斯尖峰，一阶信息熵当场从 $7\text{ bit}$ 以上暴跌到 $3.5 \sim 4.5\text{ bit}$！</strong>再接上一节的霍夫曼或算术编码，无损压缩率立刻翻倍。</p>

<h2 data-block-id="ch8-3-closed-loop">3. 有损 DPCM 的关键工程铁律：为什么编码器里必须内嵌“局部解码环”？</h2>
<p data-block-id="ch8-3-closed-text">如果还想进一步提高压缩率，可以在预测误差 $e_n$ 后面串入一个量化器，把微小误差合并成粗档位 $\dot{e}_n = Q[e_n]$（有损 DPCM）。但此时千万不能犯一个致命的开环错误：<strong>解码端手里并没有无损原像素 $f_{n-1}$，它只能累加量化后的残差得到近似像素 $\dot{f}_{n-1}$！</strong>如果编码端图省事继续拿自己手里的真实原值 $f_{n-1}$ 去预测下一步，收发两端的预测基准就会越差越远，历史量化误差一路滚雪球累积成横贯画面的拉丝条纹。因此如下方框图所示，<strong>有损 DPCM 编码器内部必须自带一套与解码端完全同构的局部反馈重建环</strong>，严格用含同样量化误差的重建值 $\dot{f}_{n-1}$ 来预测下一像素：</p>
<figure data-block-id="ch8-3-svg-dpcm" class="reading-figure">
<svg viewBox="0 0 760 185" role="img" aria-label="带局部重建反馈回路的闭环有损 DPCM 预测编码器与解码器结构框图" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Closed-loop Encoder -->
  <g transform="translate(16,14)">
    <text x="8" y="14" font-size="12.5" font-weight="600" fill="#176d67">(a) 闭环有损 DPCM 编码器（内嵌局部重建回路，确保收发两端预测基准严格一致）</text>
    <text x="6" y="56" font-size="12" font-weight="600" fill="#1c3039">f_n</text>
    <line x1="28" y1="52" x2="64" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <circle cx="78" cy="52" r="14" fill="#fff" stroke="#1c3039" stroke-width="1.6"/>
    <text x="73" y="56" font-size="13" font-weight="700" fill="#176d67">+</text><text x="81" y="63" font-size="13" font-weight="700" fill="#c84b31">−</text>
    <line x1="92" y1="52" x2="138" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <text x="114" y="44" text-anchor="middle" font-size="11" fill="#1c3039">e_n</text>
    <rect x="138" y="34" width="82" height="36" rx="4" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.6"/>
    <text x="179" y="56" text-anchor="middle" font-size="12" font-weight="600" fill="#bb653e">量化器 Q</text>
    <line x1="220" y1="52" x2="322" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <text x="255" y="44" text-anchor="middle" font-size="11" font-weight="600" fill="#bb653e">ė_n</text>
    <circle cx="272" cy="52" r="3" fill="#1c3039"/>
    <rect x="322" y="34" width="90" height="36" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="367" y="56" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">符号编码器</text>
    <line x1="412" y1="52" x2="444" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <text x="448" y="56" font-size="11.5" font-weight="600" fill="#1c3039">码流</text>

    <!-- Local decoder feedback loop -->
    <line x1="272" y1="52" x2="272" y2="112" stroke="#1c3039" stroke-width="1.6"/>
    <circle cx="272" cy="126" r="14" fill="#fff" stroke="#176d67" stroke-width="1.6"/>
    <text x="272" y="131" text-anchor="middle" font-size="14" font-weight="700" fill="#176d67">+</text>
    <line x1="258" y1="126" x2="220" y2="126" stroke="#176d67" stroke-width="1.6"/>
    <text x="239" y="118" text-anchor="middle" font-size="11" font-weight="600" fill="#176d67">ḟ_n</text>
    <rect x="118" y="108" width="102" height="36" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="169" y="130" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">预测器 P</text>
    <path d="M118 126 H78 V66" fill="none" stroke="#176d67" stroke-width="1.6"/>
    <path d="M169 144 V156 H272 V140" fill="none" stroke="#176d67" stroke-width="1.3" stroke-dasharray="3 2"/>
    <text x="95" y="118" font-size="11" font-weight="600" fill="#176d67">f̂_n</text>
  </g>
  <line x1="498" y1="18" x2="498" y2="168" stroke="#dce3dd" stroke-width="1.2" stroke-dasharray="4 4"/>
  <!-- Decoder -->
  <g transform="translate(514,14)">
    <text x="6" y="14" font-size="12.5" font-weight="600" fill="#1c3039">(b) DPCM 解码器</text>
    <text x="2" y="56" font-size="11.5" font-weight="600" fill="#1c3039">码流 →</text>
    <rect x="44" y="34" width="76" height="36" rx="4" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="82" y="56" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">符号解码</text>
    <line x1="120" y1="52" x2="152" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <text x="136" y="44" text-anchor="middle" font-size="11" fill="#bb653e">ė_n</text>
    <circle cx="166" cy="52" r="14" fill="#fff" stroke="#1c3039" stroke-width="1.6"/>
    <text x="166" y="57" text-anchor="middle" font-size="14" font-weight="700" fill="#176d67">+</text>
    <line x1="180" y1="52" x2="212" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <circle cx="196" cy="52" r="3" fill="#1c3039"/>
    <text x="215" y="56" font-size="12" font-weight="600" fill="#176d67">ḟ_n</text>
    <path d="M196 52 V126 H162" fill="none" stroke="#176d67" stroke-width="1.6"/>
    <rect x="74" y="108" width="88" height="36" rx="4" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="118" y="130" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">预测器 P</text>
    <path d="M74 126 H54 V84 H166 V66" fill="none" stroke="#176d67" stroke-width="1.5"/>
    <text x="64" y="100" font-size="11" fill="#176d67">f̂_n</text>
  </g>
</svg>
<figcaption>闭环 DPCM 原理：编码端与解码端的预测器接收完全相同的重建样本流 ḟ，使单点最终误差 f_n − ḟ_n 严格等于当前步量化误差 e_n − ė_n，绝不跨像素累积</figcaption>
</figure>
<p data-block-id="ch8-3-lab-lead">在下方组合实验里，先切换自然二进制码与格雷码观察位平面游程的显著改善，再查看 DPCM 空间预测是如何将照片的一阶熵砍掉近一半的：</p>
`)+lab('dpcm-bitplane-lab','格雷码位平面游程对比与 DPCM 空间预测残差降熵实验','左侧对比同一位平面在自然二进制与格雷码下的碎片程度及平均游程长度；右侧对比原图灰度直方图与线性预测残差直方图的形态差异、熵值降幅及有损量化步长影响。')+reading(H`
${disclosure('扩展阅读：从“空间预测”跨向“时间运动补偿预测”（现代视频编码的核心）','<p>理解了拿左边像素预测当前像素的 DPCM，你就已经摸到了现代视频压缩（MPEG、H.264/AVC、H.265/HEVC）的一半大门！视频一秒几十帧，第 t 帧里的汽车往往只是第 t−1 帧同一辆汽车往右平移了几个像素。编码器只需在前一帧附近搜索最匹配的图像块，记录下短短两个位移坐标（称为“运动矢量”），再对两块相减后的微弱残差做变换量化，就能轻松实现上百倍的视频压缩比。</p>','ch8-3-video-ext')}
${codeExample('ch8-3-code', {
  title: 'MATLAB 检验格雷码位平面与一阶左邻预测残差熵',
  matlab: {
    filename: 'ch8_3_code_demo.m',
    key: H`I = uint8(imread('input.png'));
G = bitxor(I, bitshift(I, -1));              % 自然二进制一键转格雷码 g = a ⊕ (a >> 1)
plane6_bin  = bitget(I, 7);                  % 提取自然二进制第 6 位平面 (MATLAB 位序 1~8)
plane6_gray = bitget(G, 7);                  % 提取格雷码第 6 位平面（伪轮廓碎纹显著减少）
err = double(I(:, 2:end)) - double(I(:, 1:end-1)); % 左邻无损预测残差`
  }
})}
${quiz('ch8-3-quiz','在平滑渐变区域中，像素灰度从 127 缓慢过渡到 128。改用格雷码表示后再提取 8 个二值位平面，相比自然二进制位平面会带来什么直接好处？',['把图像变成有损压缩','跨过 127↔128 边界时从“8 个位平面同时翻转”变为“仅最高位翻转”，消除低位伪断裂并大幅延长连续游程','使原图对比度自动增强'],1,'自然二进制中 01111111 与 10000000 汉明距离为 8，所有位平面同时跳变；格雷码相邻整数汉明距离恒为 1，保持了位平面与原图空间平滑区域的一致性，无损可逆且显著利于游程编码。')}
`));

cp('8','4','jpeg-coding','分块变换编码与 JPEG 压缩标准','8×8 子块划分与零移 · 心理视觉量化表 Q(u,v) · Zig-zag 蛇形扫描与块效应溯源',reading(H`
<p data-block-id="ch8-4-hook">把前几节所有的积木摆到桌面上——第 7.2 节擅长聚拢能量的<strong>二维离散余弦变换（DCT）</strong>、第 8.1 节针对人眼弱点的<strong>心理视觉量化</strong>，以及第 8.2–8.3 节的<strong>差分/游程/霍夫曼编码</strong>——将它们严丝合缝地组装成一条工业流水线，就是自 1992 年问世以来累计生成了数万亿张照片的国际标准：<strong>JPEG 基准分块变换编码（Baseline JPEG）</strong>。</p>

<h2 data-block-id="ch8-4-five-steps">1. 一气呵成看懂 JPEG 压缩五步流水线</h2>
<p data-block-id="ch8-4-step12"><strong>第一步（<code>8×8</code> 分块与 <code>-128</code> 零中心平移）</strong>：把 $M \times N$ 的 8 位灰度图像切分成互不重叠的 <strong>$8 \times 8$ 小方块</strong>（为什么偏偏选 $8 \times 8$？块太小如 $2 \times 2$ 框不住几个像素，相关性去不干净；块太大如 $64 \times 64$ 不仅运算量剧增，同一个大块还会同时跨过平滑天空与锐利屋檐，局部统计特性混杂反而拖累压缩效率，$8 \times 8$ 正好处在收益与开销的最佳甜点！）。进变换前先给每个像素统一减去 $128$，把取值范围从 <code>[0, 255]</code> 对称移到 <code>[-128, 127]</code>，降低直流项的绝对数值。<br><strong>第二步（二维 <code>8×8</code> DCT 正变换）</strong>：对每个 $8 \times 8$ 块独立计算二维 DCT 系数矩阵 $T(u,v)$（$u,v = 0,\dots,7$）。左上角一格 $T(0,0)$ 汇总全块平均明暗（直流系数 DC），其余 63 格按横纵频率由低到高排列（交流系数 AC）。</p>

<p data-block-id="ch8-4-step3"><strong>第三步（除以心理视觉量化矩阵 $Q(u,v)$ 并取整——有损压缩的核心心脏！）</strong>：怎样在 64 个 DCT 系数里精准“瘦身”？早期研究试过按固定区域留前几项（区域编码），也试过全块卡同一个阈值（全局门限编码）；JPEG 则集两者之长，经过大量人眼视觉阈值实验，定制了一张<strong>位置自适应的 $8 \times 8$ 亮度量化步长表 $Q(u,v)$</strong>，逐元素相除并四舍五入为整数：</p>
${formula('ch8-4-quant-eq',H`\hat{T}(u,v) = \operatorname{round}\!\left[\frac{T(u,v)}{Q(u,v)}\right],\qquad \tilde{T}(u,v) = \hat{T}(u,v)\cdot Q(u,v)`,'左式为编码端量化取整（步长 Q 越大，越容易除出 0！）；右式为解码端乘回步长恢复近似 DCT 系数。')}
<p data-block-id="ch8-4-qtable-insight">扫一眼标准亮度量化表 $Q(u,v)$：左上角低频区的除数只有 <code>16, 11, 10, 12</code>，小心翼翼地保护人眼极度敏感的明暗大轮廓；越往右下角高频走，除数一路飙升到 <code>99, 103, 120, 121</code>！原本幅值就不大的高频交流系数被上百的步长一除再四舍五入，<strong>右下大片区域瞬间成片归零！</strong>平时我们在修图软件里拖动的“JPEG 保存质量（1–100）”，干的事情其实就是给这张标准表 $Q(u,v)$ 整体乘上一个缩放系数——质量调得越低，除数放得越大，归零就越狠。</p>

<p data-block-id="ch8-4-step45"><strong>第四步（DC 块间差分 + AC 系数 Zig-zag 蛇形扫描）与第五步（游程霍夫曼编码）</strong>：量化完的 $8 \times 8$ 整数阵里满地是 <code>0</code>，怎样把这些 <code>0</code> 串成最长的一条尾巴？如果傻乎乎按行横着读，每行开头的低频非零数都会把零串切碎；对照下方示意图，改按<strong>沿着反对角线从左上 <code>(0,0)</code> 一路之字形扭向右下 <code>(7,7)</code> 的 Zig-zag 蛇形路径</strong>读取 64 个元素，就严格实现了从最低频向最高频的升序排列！</p>
<figure data-block-id="ch8-4-svg-zigzag" class="reading-figure">
<svg viewBox="0 0 760 215" role="img" aria-label="JPEG 分块变换编码流程与 8×8 子块 Zig-zag 蛇形扫描路径示意" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Left: Pipeline summary -->
  <g transform="translate(20,18)">
    <text x="0" y="14" font-size="13" font-weight="600" fill="#176d67">JPEG 单块（8×8 = 64 像素 = 512 bit）压缩数据流</text>
    <rect x="0" y="32" width="112" height="50" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.4"/>
    <text x="56" y="53" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">8×8 块 − 128</text>
    <text x="56" y="70" text-anchor="middle" font-size="10" fill="#47635a">零均值对称化</text>
    <line x1="112" y1="57" x2="134" y2="57" stroke="#1c3039" stroke-width="1.6"/>

    <rect x="134" y="32" width="108" height="50" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.4"/>
    <text x="188" y="53" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">二维 8×8 DCT</text>
    <text x="188" y="70" text-anchor="middle" font-size="10" fill="#47635a">能量聚向左上角</text>
    <line x1="242" y1="57" x2="264" y2="57" stroke="#1c3039" stroke-width="1.6"/>

    <rect x="264" y="32" width="132" height="50" rx="5" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.6"/>
    <text x="330" y="53" text-anchor="middle" font-size="11.5" font-weight="600" fill="#bb653e">round( T / Q )</text>
    <text x="330" y="70" text-anchor="middle" font-size="10" fill="#88502e">高频成片归零〔有损〕</text>

    <path d="M330 82 V108 H84 V124" fill="none" stroke="#1c3039" stroke-width="1.5"/>
    <rect x="12" y="124" width="176" height="48" rx="5" fill="#fff" stroke="#176d67" stroke-width="1.4"/>
    <text x="100" y="144" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">Zig-zag 扫描 + EOB</text>
    <text x="100" y="160" text-anchor="middle" font-size="10" fill="#47635a">二维零片 → 一维长零尾</text>
    <line x1="188" y1="148" x2="216" y2="148" stroke="#1c3039" stroke-width="1.6"/>

    <rect x="216" y="124" width="180" height="48" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.4"/>
    <text x="306" y="144" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">DC 差分 + AC 游程霍夫曼</text>
    <text x="306" y="160" text-anchor="middle" font-size="10" fill="#47635a">原书算例：512 bit → 92 bit</text>
  </g>
  <!-- Right: 8x8 Zig-zag grid -->
  <g transform="translate(495,16)">
    <text x="84" y="14" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1c3039">8×8 Zig-zag 蛇形扫描路径</text>
    <rect x="4" y="24" width="160" height="160" fill="#fff" stroke="#8aa098" stroke-width="1.3"/>
    <rect x="4" y="24" width="60" height="60" fill="#e9f3ef" opacity="0.85"/>
    <!-- Grid lines -->
    <path d="M24 24V184 M44 24V184 M64 24V184 M84 24V184 M104 24V184 M124 24V184 M144 24V184 M4 44H164 M4 64H164 M4 84H164 M4 104H164 M4 124H164 M4 144H164 M4 164H164" stroke="#e2e8e4" stroke-width="1"/>
    <!-- Zigzag polyline connecting cell centers (14 + 20*x, 34 + 20*y) -->
    <polyline points="14,34 34,34 14,54 14,74 34,54 54,34 74,34 54,54 34,74 14,94 14,114 34,94 54,74 74,54 94,34 114,34 94,54 74,74 54,94 34,114 14,134 14,154 34,134 54,114 74,94 94,74 114,54 134,34 154,34 134,54 114,74 94,94 74,114 54,134 34,154 14,174 34,174 54,154 74,134 94,114 114,94 134,74 154,54 154,74 134,94 114,114 94,134 74,154 54,174 74,174 94,154 114,134 134,114 154,94 154,114 134,134 114,154 94,174 114,174 134,154 154,134 154,154 134,174 154,174" fill="none" stroke="#176d67" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="14" cy="34" r="5" fill="#bb653e"/>
    <circle cx="154" cy="174" r="4" fill="#176d67"/>
    <text x="84" y="198" text-anchor="middle" font-size="10.5" fill="#5e7069">橙点 (0,0) 为 DC，沿对角线扫向右下高频</text>
  </g>
</svg>
<figcaption>JPEG 基准流水线与 Zig-zag 扫描：最后一个非零交流系数之后紧跟块结束符 EOB，末尾几十个零无需逐一编码</figcaption>
</figure>

<h2 data-block-id="ch8-4-hand-block">2. 原书经典 <code>8×8</code> 子块透视与高倍率“块效应”溯源</h2>
<p data-block-id="ch8-4-ex817">在冈萨雷斯例 8.17 的 $8 \times 8$ 真实子块中，原始像素从左上 <code>52</code> 平缓过渡到中间偏亮 <code>154</code>。减去 <code>128</code> 做二维 DCT 后，左上直流项 $T(0,0) \approx -415.4$，除以步长 $Q(0,0)=16$ 四舍五入为 $\hat{T}(0,0) = -26$；而全块 64 个位置在量化后<strong>只剩下左上角 18 个非零整数，Zig-zag 序列从第 26 号位置往后的整整 38 个末尾高频零被一个 4 比特的 <code>EOB</code> 符号一笔勾销</strong>！整块 512 bit 被压缩为 92 bit（压缩率 $5.6:1$），乘回 $Q$ 逆变换还原后的均方根误差仅有 $5.8$ 个灰阶，肉眼几乎看不出区别。不过这也同时揭示了 JPEG 在极高压缩比下的软肋：当量化倍率放得过大时，很多 $8 \times 8$ 子块的 63 个交流系数被全军覆没清零，每个小块只剩下一个常数平均值，拼回全图便浮现出阶梯状的<strong>块效应（Blocking Artifacts）</strong>。在下方显微镜实验中点击照片任意部位或查看原书标准块，亲手拖动量化倍率验证全过程：</p>
`)+lab('jpeg-block-lab','JPEG 8×8 子块显微镜与全图量化块效应实验室','默认展示冈萨雷斯例 8.17 标准 8×8 块（也可切换到真实照片并点击任意位置取块）；拖动唯一的“量化步长倍率”滑块，实时联动查看 DCT 矩阵、量化后稀疏整数阵（高亮非零个数与 EOB 截断点）以及全图重建效果。')+reading(H`
${disclosure('扩展阅读：彩色 JPEG 如何利用色彩空间先砍一半数据？（YCbCr 与 4:2:0 色度下采样）','<p>结合第 6 章的色彩解耦思想，人眼对明暗细节（亮度）的分辨力远高于对颜色浓淡边界（色度）的分辨力。因此彩色 JPEG 编码前绝不直接在 RGB 三通道上做 DCT，而是先线性变换到亮度—色差空间 YCbCr，完整保留亮度通道 Y 的全尺寸像素，直接把两个色差通道 Cb 和 Cr 的宽、高各缩小一半（每 2×2 四个像素共享一组 Cb, Cr，称为 4:2:0 采样）。仅这一步预处理，像素总量就从 3MN 降到了 1.5MN，在进入 DCT 量化前便近乎无感地省掉了一半数据！</p>','ch8-4-chroma-ext')}
${codeExample('ch8-4-code', {
  title: 'MATLAB 复现单块 8×8 JPEG 基准量化与反量化重建',
  matlab: {
    filename: 'ch8_4_code_demo.m',
    key: H`Q = [16 11 10 16 24 40 51 61; 12 12 14 19 26 58 60 55; ...
     14 13 16 24 40 57 69 56; 14 17 22 29 51 87 80 62; ...
     18 22 37 56 68 109 103 77; 24 35 55 64 81 104 113 92; ...
     49 64 78 87 103 121 120 101; 72 92 95 98 112 100 103 99];
T = dct2(double(block8x8) - 128);            % 零移并做二维 8×8 DCT
T_hat = round(T ./ Q);                       % 心理视觉量化取整（产生大量 0）
block_rec = uint8(min(max(round(idct2(T_hat .* Q) + 128), 0), 255));`
  }
})}
${quiz('ch8-4-quiz','在 JPEG 基准编码中，对量化后的 8×8 系数矩阵不按普通逐行扫描，而改按对角线 Zig-zag 蛇形顺序重排为一维序列，其核心目的是什么？',['进一步改变 DCT 系数的数值大小','按空间频率由低到高排列，将右下角大片高频零系数归拢到一维数组末尾，以便用短游程和单个块结束符 EOB 高效压缩','彻底消除高压缩比下的 8×8 块边界伪影'],1,'Zig-zag 扫描本身是纯粹的坐标重排（无损），它顺应二维频率递增次序，使非零低频集中在序列前端、零值高频连成超长尾串，从而极大提升后续游程+霍夫曼编码效率。')}
`));

cp('8','5','wavelet-coding','小波图像编码：告别块效应的多尺度压缩','全图多级小波分解免分块 · 中心死区量化 · 渐进多分辨率传输与同稀疏度对比',reading(H`
<p data-block-id="ch8-5-hook">上一节末尾留下的痛点非常鲜明：当需要把图像压到极低码率（例如 $40:1$ 以上，平均每像素不足 $0.2\text{ bit}$）时，JPEG 人为切开的 $8 \times 8$ 小方块各自丢失细节、互不通气，整张脸被横平竖直的马赛克方格切得惨不忍睹。<strong>既然祸根出在“人工切块”上，能不能干脆取消分块，直接对整幅图像做一次全局变换来完成压缩？</strong></p>

<h2 data-block-id="ch8-5-why-wavelet">1. 为什么全图压缩选“小波”而不选“全图 DCT”？</h2>
<p data-block-id="ch8-5-global-diff">也许你会问：直接对整幅 $512 \times 512$ 图像做一次超大号二维 DCT 不就行了吗？回忆第 7.3 节——DCT 的余弦基铺满全图，画面角落里一根锋利的电线杆所激发的高频系数，是由平滑背景与边缘共同平衡抵消的结果；一旦在全图 DCT 里砍掉高频系数，电线杆周围的振铃波纹会顺着余弦波弥漫污染到大片干净天空中！</p>
<p data-block-id="ch8-5-jp2-idea">而第 7.4–7.5 节学过的<strong>二维离散小波变换（2D DWT）天然具备紧支集空间局部化与多尺度对数分频能力</strong>：完全不需要把图像切碎成 $8 \times 8$ 豆腐块，直接对整幅图像做 3 至 5 级小波分解，平坦区域的细节系数自动在原地归零，边缘能量则被紧支集小波牢牢锁死在边缘像素原地！这正是 2000 年发布的下一代国际标准 <strong>JPEG 2000</strong> 的核心设计思想。</p>

<h2 data-block-id="ch8-5-deadzone">2. 死区量化（Dead-Zone Quantization）与渐进多分辨率传输</h2>
<p data-block-id="ch8-5-deadzone-text">完成全图多级小波分解后，顶层缩略概貌 <code>LL_J</code> 体积已经极小（例如 3 级分解后仅占原图像素数的 $1/64$），而占总数 $63/64$ 的各级方向细节子带（<code>LH, HL, HH</code>）中充满了围绕 $0$ 微幅抖动的弱系数。小波编码器对不同子带 $b$ 设定量化步长 $\Delta_b$，采用向零取整的<strong>中心死区标量量化器</strong>：</p>
${formula('ch8-5-deadzone-eq',H`q_b(u,v) = \operatorname{sgn}\!\big[c_b(u,v)\big]\cdot\left\lfloor\frac{|c_b(u,v)|}{\Delta_b}\right\rfloor`,'注意向下取整 ⌊·⌋ 使零点两侧 (−Δ_b, +Δ_b) 形成宽度为 2Δ_b 的“中心死区”（为普通均匀档位宽度的两倍），能更干净地将微弱背景噪点与琐碎纹理整片清零！')}
<p data-block-id="ch8-5-progressive">量化后的整数小波系数再按子带码块从最高有效位平面（MSB）到最低位平面（LSB）逐层执行自适应算术编码。相比传统分块 JPEG，这套多尺度架构带来了三项立竿见影的优势：</p>
<ul data-block-id="ch8-5-advantages">
  <li><strong>彻底根除方格块效应</strong>：因为从头到尾没有切过一刀 $8 \times 8$ 网格，即便压到只剩 $2\%$ 非零系数的极限低码率，画面也只是像摘掉眼镜一样柔和模糊，绝不出现生硬的方格接缝；</li>
  <li><strong>天然支持多分辨率按需解码</strong>：手机小屏浏览云端巨幅卫星图或数字病理切片时，无需解码全图，只读取前两级低频子带就能直接渲染出小尺寸高清预览；</li>
  <li><strong>质量渐进传输（Progressive Transmission）</strong>：慢速网络下先传到顶层 <code>LL</code> 和大系数的最高位平面，一瞬间就能铺出全图轮廓，随后每多收一截码流，细节就自动一层层变清晰，随时截断码流都能得到该比特预算下的近似最优图像！</li>
</ul>
<p data-block-id="ch8-5-lab-lead">在下方正面对决实验中，我们用最公平的标尺——<strong>强制让 <code>8×8</code> 分块 DCT 与全图 3 级 <code>db2</code> 小波保留完全相同百分比的非零系数</strong>。把滑块一路往左拉到 $2\% \sim 5\%$ 的严苛高压缩区，仔细对比两幅重建图像的边缘平滑度、块接缝伪影与 PSNR 高下：</p>
`)+lab('jpeg-vs-wavelet-lab','同稀疏度下 8×8 分块 DCT 压缩 vs. 全图多级小波压缩正面对决','拖动唯一的“全图保留非零系数占比”滑块（推荐重点观察 2%–8% 低码率区间），对比中间 8×8 分块 DCT 浮现的方格块效应与右侧全图 3 级小波平滑自然的退化表现及 PSNR 领先幅度。')+reading(H`
${disclosure('扩展阅读：一套代码同时实现无损与有损——5/3 整数提升小波与 9/7 双正交小波','<p>传统卷积滤波算出带根号或无理数的浮点数，哪怕不做量化也会因舍入误差无法做到严格逐比特无损。JPEG 2000 引入了巧妙的“提升方案（Lifting Scheme）”，把小波分解拆成奇偶样本交替的预测与更新加减步骤：选用有理系数的 LeGall 5/3 小波并配合取整提升，输入整数就能输出精确可逆的整数小波系数，实现严格无损医学影像归档；而需要更高有损压缩比时，则切换至平滑度极佳的 CDF 9/7 浮点双正交小波。</p>','ch8-5-lifting-ext')}
${quiz('ch8-5-quiz','在高达 40:1 以上的极低码率有损压缩场景下，基于全图离散小波变换的编码（如 JPEG 2000）相比 8×8 分块 DCT 编码（如传统 JPEG）最显著的视觉优势是什么？',['小波压缩在 40:1 时完全不损失任何高频细节','消除了人工切块造成的 8×8 棋盘块效应，失真表现为更柔和自然的局部边缘平滑，且天然支持渐进多分辨率解码','小波压缩完全不需要熵编码器'],1,'全图小波变换不在空间网格上做硬性互不重叠切块，基函数自身光滑局部衰减，因此高倍截断时不会产生块间台阶断裂，同时塔式子带天然提供多尺度预览能力。')}
`));

cp('8','6','watermarking','数字图像水印：空间域与变换域攻防','可见半透明水印 · LSB 最低有效位脆弱水印 · DCT 视觉骨干系数鲁棒水印与攻击测试',reading(H`
<p data-block-id="ch8-6-hook">在本章前五节里，我们想尽办法把人眼不敏感的冗余数据从图像中“挤出去”；最后一节我们把问题翻转过来——<strong>怎样在一幅数字图像里悄悄嵌进一枚代表版权归属或防伪校验的标志（数字图像水印 Digital Image Watermarking），并且清楚掌控它在经历修图、加噪或 JPEG 有损压缩后的生死命运？</strong>这一主题也将第 3-1.5 节的线性遮罩混合、第 4-2.1 节的频域画笔初探与本章的心理视觉冗余完美串联成环。</p>

<h2 data-block-id="ch8-6-visible-lsb">1. 可见水印与空间域 LSB 不可见“脆弱水印”</h2>
<p data-block-id="ch8-6-visible-text">最直观的一类版权声明是电视台角标或图库样张上的<strong>可见水印（Visible Watermark）</strong>：直接套用第 3-1.5 节的空间线性混合公式，把水印图案 $w(x,y)$ 按不透明度 $\alpha \in (0, 1]$ 叠加在原图 $f(x,y)$ 指定区域上：</p>
${formula('ch8-6-visible-eq',H`f_w(x,y) = (1 - \alpha)\,f(x,y) + \alpha\,w(x,y)`,'通常取 α ≈ 0.15 ~ 0.35，既能让观察者一眼识别版权标识，又不彻底遮死底图内容。')}
<p data-block-id="ch8-6-lsb-text">而在更多严肃场景下，我们不希望水印破坏摄影作品或医学影像的原始观感，这就要求设计肉眼完全无法察觉的<strong>不可见水印（Invisible Watermark）</strong>。空间域里最著名的入门做法是<strong>最低有效位替换（Least Significant Bit, LSB）</strong>：回顾第 8.3 节的 8 个位平面，第 0 位（LSB）的灰度权重只有 $1$！哪怕把整幅图像像素原来的最低比特清空，强行塞入我们的二值防伪徽标比特 $b \in \{0, 1\}$，每个像素的灰度至多只变动 $\pm 1$（峰值信噪比高达 $\operatorname{PSNR} \ge 48.1\text{ dB}$），肉眼凑得再近也看不出丝毫破绽。</p>
<p data-block-id="ch8-6-lsb-fragile">然而用本章压缩的眼光一审视，LSB 水印的致命软肋立刻暴露无遗：<strong>最低有效位恰恰处在心理视觉冗余的最底层，正是所有有损压缩器和噪声第一个动手清理或淹没的地方！</strong>只要别人把这张带 LSB 水印的照片顺手另存为一张高质量 JPEG，哪怕图像看起来依然高清亮丽，重算回来的整数像素最低位早已天翻地覆，提取出的水印瞬间碎成一团乱麻。这种“一碰即碎”的脾气称为<strong>脆弱水印（Fragile Watermarking）</strong>——它虽然扛不住盗版压缩，却是司法取证与票据防篡改鉴定的绝佳封条（画面哪一块被涂改过，哪一块的水印就局部碎裂报警！）。</p>

<h2 data-block-id="ch8-6-robust-dct">2. 变换域鲁棒水印：反直觉的黄金法则——“藏在最重要的系数里！”</h2>
<p data-block-id="ch8-6-cox-idea">如果要设计一枚专门对抗盗版传播——即使图片被人拿去做了 JPEG 压缩、轻微高斯加噪甚至重存转发，依然能铁证如山提取出来的<strong>鲁棒水印（Robust Watermarking）</strong>，到底该把水印藏在哪里？</p>
<p data-block-id="ch8-6-cox-rule">初学者第一反应往往是：“藏在最边角的高频系数里，这样人眼看不出来！”——<strong>恰恰相反，藏在高频末梢会适得其反</strong>，因为第 8.4 节的 JPEG 量化表 $Q(u,v)$ 一刀下去就会把高频统统清零！Ingemar Cox 等人在经典扩频水印理论中揭示了一条深刻的设计铁律：<strong>要想让水印在有损压缩下幸存，水印必须嵌入在全图（或分块）DCT / 小波域能量较强的中低频“视觉骨干系数”之中！</strong></p>
${formula('ch8-6-cox-eq',H`c'_i = c_i\,(1 + \alpha\,\omega_i)\qquad\text{或调制子块相邻中低频对}\quad T'(1,2) - T'(2,1) \gtrless \pm\delta`,'左式在幅值最大的前 K 个非直流 DCT 系数 c_i 上按微弱比例 α 嵌入伪随机序列 ω_i；右式在每个 8×8 块量化步长较小（Q 仅为 12 和 13）的一对对称中低频系数间建立正负大小差以盲提取二值徽标。')}
<p data-block-id="ch8-6-cox-why">这一招可谓一箭双雕：一方面，变换域单个中低频系数的适度改动，经过逆变换会温柔地分摊到整个 $8 \times 8$ 块乃至全图空间像素上，每点灰度起伏只有一两级，视觉依然高度隐蔽；另一方面，中低频是支撑整幅照片画面结构的脊梁骨，JPEG 标准量化器对它们倍加呵护（除数极小），因此常规压缩根本伤不到水印分毫——<strong>倘若盗图者想用极端滤波或暴力压缩强行抹去这批中低频系数里的水印，整幅照片本身也会被毁得面目全非、彻底失去盗用价值！</strong>检测端提取出待测水印向量 $\hat{\mathbf{w}}$ 后，只需与原始水印 $\mathbf{w}$（元素取 $+1 / -1$）计算<strong>归一化相关系数 $\mathrm{NC}$</strong>：</p>
${formula('ch8-6-nc-eq',H`\mathrm{NC}(\mathbf{w},\hat{\mathbf{w}}) = \frac{\sum_i w_i\,\hat{w}_i}{\sqrt{\sum_i w_i^2}\sqrt{\sum_i \hat{w}_i^2}} \in [-1,\, 1]`,'无失真恢复时 NC = 1；完全破坏沦为随机猜测时 NC 趋近于 0（二值位准确率跌回 50% 硬币水平）。')}
<p data-block-id="ch8-6-lab-lead">在下方攻防实验台中，我们把同一枚 $32 \times 32$ 的二值 <code>DIP</code> 徽标分别嵌进<strong>空间域最低位（LSB 脆弱水印）</strong>和<strong><code>8×8</code> DCT 中低频系数对（变换域鲁棒水印）</strong>。未受攻击时两张含水印图肉眼均完美无瑕且徽标 100% 提取；现在试着轻轻拉动“攻击强度”滑块施加一次标准 JPEG 压缩或微弱高斯噪声，见证两者的生死判若云泥：</p>
`)+lab('watermark-robustness-lab','空间域 LSB 脆弱水印 vs. DCT 变换域鲁棒水印的抗压缩/抗噪攻防测试','先在攻击强度为 0 时确认两种含水印图均具高 PSNR 且均能 100% 还原 DIP 徽标；随后拖动滑块施加 JPEG 量化压缩或高斯噪声攻击，对比下方提取出的两枚徽标图案与归一化相关度 NC。')+reading(H`
${disclosure('扩展阅读：私有水印（非盲检测）与公开水印（盲检测）','<p>根据解码检测时手头需要的辅助信息不同，数字水印系统分为两类：如果提取水印时必须拿“未加水印的原始底图 f”做相减参照（例如早期的全图最高幅值扩频水印），称为私有（非盲）水印系统，安全性极高但版权方必须妥善保管每张原图；如果解码端完全不需要原始底图、仅凭待测图片和密钥就能直接判读水印（例如上方实验演示的块内对称中频系数大小关系调制），则称为公开（盲）水印系统，在互联网大规模自动巡检中更为实用。</p>','ch8-6-blind-ext')}
${codeExample('ch8-6-code', {
  title: 'MATLAB 对比最低有效位 LSB 嵌入提取与 JPEG 压缩破坏',
  matlab: {
    filename: 'ch8_6_code_demo.m',
    key: H`I = imread('host_256.png');                  % 256×256 uint8 宿主图像
W = uint8(imresize(logo_bw, [256 256]) > 0); % 二值水印掩膜 (0 或 1)
I_lsb = bitset(I, 1, W);                     % 将水印写入第 1 位平面 (LSB)，PSNR ≈ 51 dB
W_ok  = bitget(I_lsb, 1);                    % 无攻击时 100% 精确提取
imwrite(I_lsb, 'temp_attacked.jpg', 'Quality', 75);
W_broken = bitget(imread('temp_attacked.jpg'), 1); % 经 JPEG 75% 压缩后 LSB 水印彻底损毁`
  }
})}
${quiz('ch8-6-quiz','为了使不可见版权水印能够稳健抵御常规有损 JPEG 压缩，在变换域（如 DCT 或小波域）选择嵌入位置时应当遵循什么原则？',['专门嵌入最高频系数，因为改动最高频人眼最不容易察觉','嵌入能量显著的中低频视觉重要系数——常规压缩会保留它们，而强行抹除它们的攻击也会同时毁掉图像自身的可用视觉内容','只替换空间像素的最低有效位 LSB'],1,'高频系数与空间 LSB 均处于心理视觉冗余区，在有损 JPEG 量化中会被优先丢弃或打乱；只有将微弱扩频或差分调制绑定在图像不可或缺的中低频骨干分量上，水印才能与图像的视觉质量同生共死。')}
`));
