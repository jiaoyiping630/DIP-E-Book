/* 第 8 章：图像压缩与数字水印 */
'use strict';

cp('8','0','ch8-intro','图像压缩与水印导读','挤干图像水分与巧藏版权暗记 · 无损编码、变换量化与鲁棒水印',reading(H`
<p data-block-id="b-ch8-intro-lead">不加处理直接保存像素矩阵，其实是一种非常“败家”的记账法：拍一张蓝天下的大楼照片，成千上万个挨在一起的天空像素都在反反复复记录差不多的蓝色数值；而且不管某个灰度出现了十万次还是只出现了一次，电脑都死板地给每个像素发满 8 个比特。<strong>图像压缩（Image Compression）</strong>干的活儿，就是把这些重复和富余的“水分”挤出去，用尽量少的字节装下同样清晰的画面；而本章最后一节的<strong>数字图像水印（Digital Watermarking）</strong>恰好把同一件事反过来用——正因为图像里存在人眼察觉不到的富余空间，我们才能把版权暗记悄悄藏进画面而不露痕迹。</p>

<figure data-block-id="b-ch8-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 162" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第8章三类数据冗余对应的无损压缩、有损变换压缩与数字水印路线图">
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <!-- Top header banner: 8.1 foundation -->
    <rect x="18" y="14" width="704" height="36" rx="6" fill="#eef4f1" stroke="#bfd0c7" stroke-width="1.4"/>
    <text x="370" y="37" font-size="12.5" font-weight="700" fill="#1c3039">8.1 总纲：三类水分（编码 / 空间 / 心理视觉冗余）、香农熵极限 H̃ 与“映射 → 量化 → 符号编码”三步流水线</text>

    <!-- Three columns -->
    <rect x="18" y="62" width="224" height="86" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="130" y="85" font-size="13" font-weight="700" fill="#176d67">无损压缩路线（8.2–8.3）</text>
    <text x="130" y="105" font-size="11" fill="#35584f">省编码水分：Huffman / 算术 / LZW</text>
    <text x="130" y="123" font-size="11" fill="#35584f">省邻居重复：格雷码游程 · 左邻相减</text>
    <text x="130" y="139" font-size="10" fill="#176d67">跳过四舍五入量化 · 解压 100% 原样奉还</text>

    <rect x="258" y="62" width="224" height="86" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="370" y="85" font-size="13" font-weight="700" fill="#9c4c27">有损变换压缩路线（8.4–8.5）</text>
    <text x="370" y="105" font-size="11" fill="#5e4537">8.4 切 8×8 块 DCT + 视觉量化表 (JPEG)</text>
    <text x="370" y="123" font-size="11" fill="#5e4537">8.5 全图多级小波免块效应渐进压缩</text>
    <text x="370" y="139" font-size="10" fill="#9c4c27">舍弃肉眼钝感高频毛刺 · 换十倍以上瘦身</text>

    <rect x="498" y="62" width="224" height="86" rx="7" fill="#ffffff" stroke="#8a9992" stroke-width="1.5"/>
    <text x="610" y="85" font-size="13" font-weight="700" fill="#2c3d37">信息隐藏与攻防（8.6）</text>
    <text x="610" y="105" font-size="11" fill="#4f6159">改像素最低位 LSB 水印（一压就碎）</text>
    <text x="610" y="123" font-size="11" fill="#4f6159">藏进 DCT 中低频骨干的鲁棒盲水印</text>
    <text x="610" y="139" font-size="10" fill="#5c6e66">反过来检验有损压缩到底扔掉了什么</text>
  </g>
</svg>
<figcaption>第 8 章学习地图：先认清三类水分，再分头走通“分毫不差的无损路线”与“高倍瘦身的有损路线”，最后在水印攻防中首尾印证</figcaption>
</figure>

<h2 data-block-id="b-ch8-intro-logic">全章六节的阅读线索</h2>
<p data-block-id="b-ch8-intro-p1">只要先在 <a href="#compression-fundamentals">8.1 节</a>认清照片里的<strong>三类水分（编码冗余、空间相邻冗余、心理视觉冗余）</strong>，后面五节看似花样繁多的算法立刻就能各就各位：</p>
<p data-block-id="b-ch8-intro-p2">如果使用场景要求<strong>解压后每一个像素的数字都绝对不能变</strong>（比如医院拍的 CT 原片、扫描公章文书、软件界面小图标），我们就必须绕开不可逆的四舍五入量化，走<strong>无损压缩路线</strong>：<a href="#entropy-coding">8.2 节</a>专门改进“记账符号”，用“常用字写简写”的 <strong>Huffman 编码</strong>、把整串符号缩进一把小数尺子的<strong>算术编码</strong>，或是边读边给重复像素块起编号的 <strong>LZW 字典编码</strong>，把编码水分榨干；<a href="#predictive-coding">8.3 节</a>则针对“挨着的像素长得像”动手——要么先转成格雷码拆位平面做<strong>行程编码（RLE）</strong>，要么只记“我比左边邻居亮了多少”的微小差值（<strong>DPCM 预测编码</strong>），一举把照片的信息熵砍掉近一半。</p>
<p data-block-id="b-ch8-intro-p3">如果是日常手机拍照与网页传图，大家很乐意用肉眼根本看不出的细微高频舍入来换取十几倍的体积缩减，那就接过第 7 章的正交变换武器，走<strong>有损变换压缩路线</strong>：<a href="#jpeg-coding">8.4 节</a>用一块真实照片 $8\times 8$ 像素带你亲手走完统治全球三十余年的 <strong>JPEG 标准</strong>（减 128 → 二维 DCT → 除以左小右大的视觉量化表取整 → Zig-zag 蛇形收拢长串 0），看清极高压缩比下马赛克“块效应”的病根；<a href="#wavelet-coding">8.5 节</a>改用全图多级小波分解免去硬切块（JPEG 2000 核心思路），不仅消除了方格接缝，还能在慢网速下“先1秒铺出模糊全图，再一层层变清晰”。最后来到 <a href="#watermarking">8.6 节</a>，你会亲眼看到一次普通的 JPEG 保存如何把藏在像素最低位（LSB）里的水印瞬间碾成雪花，而藏在 DCT 中低频骨干系数里的水印却能稳稳生还——彻底把“变换、量化、视觉冗余”融会贯通。</p>

<h2 data-block-id="b-ch8-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch8-goal-1">分清编码冗余、空间冗余与心理视觉冗余，能手算压缩率 $C$、相对数据冗余 $R$、平均码长 $L_{\mathrm{avg}}$ 与香农一阶信息熵 $\tilde{H}$。</li>
  <li data-block-id="b-ch8-goal-2">理解前缀码为什么能无停顿唯一译码，能根据符号概率表独立画出 Huffman 编码树并写出变长码，掌握格雷码位平面与左邻预测残差降熵的机理。</li>
  <li data-block-id="b-ch8-goal-3">掌握 JPEG 分块 DCT 压缩五步流程（尤其是量化表除法取整与 Zig-zag + EOB 收零串）及块效应成因，理解全图小波压缩免块效应与渐进传输的优势。</li>
  <li data-block-id="b-ch8-goal-4">掌握空间域 LSB 脆弱水印与变换域（DCT）鲁棒水印在隐蔽性与抗有损压缩能力上的本质差别。</li>
</ul>

<h2 data-block-id="b-ch8-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch8-qp-list">
  <li><strong>压缩指标与三类冗余</strong>：压缩率 $C=b/b'$、相对数据冗余 $R=1-1/C$；三大冗余中，<strong>编码冗余</strong>（定长码浪费）与<strong>空间/时间冗余</strong>（相邻像素高度相似）可完全无损消除，而<strong>心理视觉冗余</strong>（舍弃人眼迟钝的高频细微起伏）必须靠不可逆量化消除；单符号独立无损编码的平均码长 $L_{\mathrm{avg}}=\sum l_k p_k$ 永远跨不过香农一阶熵下界 $\tilde{H}=-\sum p_k\log_2 p_k$。<a class="qp-ref" href="#compression-fundamentals">8.1 节</a></li>
  <li><strong>无损熵编码与空间去相关</strong>：Huffman 自底向上合并最小概率对构造无前缀二叉树（高频短码、低频长码）；算术编码把整串消息缩进 $[0,1)$ 子区间，打破单符号至少 $1\text{ bit}$ 的天花板；LZW 边扫边记多像素词组且无需在文件中附带字典；格雷码位平面配合行程编码（RLE）以及空间差分预测（DPCM）先拆除相邻像素重复，再交熵编码。<a class="qp-ref" href="#entropy-coding">8.2 节</a><a class="qp-ref" href="#predictive-coding">8.3 节</a></li>
  <li><strong>JPEG 核心流程与失真根源</strong>：切成 $8\times 8$ 小块并减 $128$ $\to$ 二维 DCT $\to$ <strong>除以左小右大的心理视觉量化表并四舍五入（整个 JPEG 唯一丢弃信息产生有损的环节！）</strong> $\to$ Zig-zag 蛇形扫描把右下大片高频 0 收成一串长尾并用 <code>EOB</code> 终结，最后做差分/游程霍夫曼编码；超低码率下各小块独立丢失细节会产生<strong>块效应（Blocking Artifacts）</strong>。<a class="qp-ref" href="#jpeg-coding">8.4 节</a></li>
  <li><strong>小波压缩（JPEG 2000 思路）优势</strong>：在整幅图像上做多级二维 DWT 再做死区量化与位平面编码，彻底免除 $8\times 8$ 硬切块接缝，并天然支持从缩略概貌逐层变清晰的渐进传输。<a class="qp-ref" href="#wavelet-coding">8.5 节</a></li>
  <li><strong>数字水印攻防铁律</strong>：空域最低有效位（LSB）嵌入虽极度隐蔽、容量大，但一经 JPEG 压缩或轻微加噪即被抹毁（属脆弱水印，适合防篡改校验）；要抵御有损压缩，必须反直觉地将水印嵌在 DCT/小波的中低频视觉重要系数上，使水印与图像可用画质同生共死。<a class="qp-ref" href="#watermarking">8.6 节</a></li>
</ul>
`));

cp('8','1','compression-fundamentals','图像压缩基础：三类水分与信息熵','压缩率与冗余度 · 真图看懂三类数据水分 · 猜数字游戏读懂香农熵 · 三步编解码流水线',reading(H`
<p data-block-id="ch8-1-hook">我们先算一笔实实在在的硬盘账：一张普通的 $1024 \times 768$ 彩色照片（每个像素有红、绿、蓝三个数，各占 8 比特，共 24 比特），如果老老实实把每个像素都存进电脑，一张图就要占 $1024 \times 768 \times 3 \approx 2.26\text{ MB}$；要是录一段 1 分钟的 $1920 \times 1080$（每秒 30 帧）未压缩视频，体积更是飙到惊人的 $10.4\text{ GB}$！可平时我们用手机拍完照片发到群里，一张高清图往往只有两三百 KB，点开一眨眼就加载好了——<strong>被凭空挤掉的那 $85\% \sim 95\%$ 字节到底藏在什么地方？</strong></p>

<h2 data-block-id="ch8-1-cr-rd">1. 数据不等于信息：压缩率 $C$ 与相对数据冗余 $R$</h2>
<p data-block-id="ch8-1-cr-text">学压缩的头一件事，是分清<strong>信息（你要表达的内容）</strong>和<strong>数据（用来写下它的字数/比特数）</strong>：同一句意思，啰嗦的人写十页纸，精炼的人写半页纸——十页纸里多出来的九页半就是“水分（冗余）”。设压缩前用了 $b$ 个比特，压缩后只用了 $b'$ 个比特，两者的倍数就叫<strong>压缩率 $C$</strong>，挤掉的水分占原体积的比例就叫<strong>相对数据冗余 $R$</strong>：</p>
${formula('ch8-1-cr-eq',H`C = \frac{b}{b'},\qquad R = 1 - \frac{1}{C} = \frac{b - b'}{b}`,'比如把 10 MB 的原始像素压成了 1 MB（常记作 10:1 压缩），那么压缩率 C = 10，相对冗余 R = 1 − 1/10 = 90%，说明原文件里有九成都是可挤掉的水分。')}

<h2 data-block-id="ch8-1-three-red">2. 图像里的水分都藏在哪儿？——一张真图看懂三类冗余</h2>
<p data-block-id="ch8-1-three-lead">不管压缩格式的名字叫 PNG、GIF、JPEG 还是 HEIC，它们手里的挤水招数统共只瞄准下面<strong>三类水分</strong>。请先对照下方三幅真实图像实测：</p>

${cf('ch8-1-red-fig','ch8-1-three-redundancies-real','三类图像冗余的真实素材实证：(a) 编码冗余——白底黑字表绝大部分像素挤在白底与黑墨两头，死板给每个像素发 8 bit 浪费了逾六成空间；(b) 空间冗余——摄影师照片里任取像素与它左边邻居画散点图，几乎全贴在对角线上（相关系数 r = 0.946），说明邻居亮度高度重复；(c) 心理视觉冗余——208 KB 的莫奈油画舍弃细微高频起伏压到 8 KB（省下 96%），肉眼整体浏览几乎看不出异样')}

<ol data-block-id="ch8-1-red-list">
  <li><strong>编码冗余（记账方式太死板）</strong>：不管哪个灰度值出现得多频繁，一律发同样长度的 8 位二进制码。就像图（a）那张白底黑字扫描表，九成像素都是白底，本来用 1 个短码 <code>0</code> 代表白底就能省下大片空间，硬花 8 bit 去记就是纯粹的编码浪费。设灰度 $r_k$ 出现的概率为 $p(r_k)$、给它分配的码长为 $l(r_k)$ 比特，那么整张图平均每个像素实际花掉的<strong>平均码长</strong>就是加权平均：
  ${formula('ch8-1-lavg',H`L_{\mathrm{avg}} = \sum_{k=0}^{L-1} l(r_k)\,p(r_k)`)}
  给常见灰度发短码、罕见灰度发长码，一分一毫像素都不改，就能把 $L_{\mathrm{avg}}$ 压下来。</li>
  <li><strong>空间与时间冗余（挨着的邻居老在重复）</strong>：看图（b）的散点图——自然照片里的蓝天、衣服、桌面绝不是杂乱的电视雪花点，左边像素是 160，右边紧挨着的像素十有八九也是 159、160 或 161（视频里前一帧和下一帧的背景更是九成一模一样）。既然看一眼左边邻居就能把当前像素猜个八九不离十，挨个从头记全数自然浪费惊人。</li>
  <li><strong>心理视觉冗余（人眼根本看不出的细枝末节）</strong>：人眼不是拿放大镜逐格验数的机器——我们对大块明暗轮廓很敏感，但对油画笔触、浓密树叶里相差三五个灰阶的细碎高频抖动非常迟钝。如图（c）所示，主动通过“四舍五入并档”扔掉这些肉眼无感的细微差别，这一步就叫<strong>量化（Quantization）</strong>。</li>
</ol>
<p data-block-id="ch8-1-lossless-lossy">这里立着整章最关键的一道分水岭：只挤前两类水分（改短码 + 消邻居重复），全过程严丝合缝可逆，解压后每个像素跟原图分毫不差，叫做<strong>无损压缩</strong>（医院影像存档、公章扫描必须守住这条红线）；一旦动用量化去挤第三类心理视觉水分，扔掉的尾数就再也找不回来了，叫做<strong>有损压缩</strong>——用肉眼察觉不到的微弱误差，换来十倍乃至几十倍的畅快瘦身。</p>

<h2 data-block-id="ch8-1-entropy">3. 香农一阶信息熵 $\tilde{H}$：光靠“改短码”最低能压到几比特？</h2>
<p data-block-id="ch8-1-entropy-text">如果不看邻居关系，只根据各个灰度出现的频率 $p(r_k)$ 来设计短码和长码，平均码长 $L_{\mathrm{avg}}$ 有没有一道压不破的地板？不妨把它想成一场<strong>“是/否猜数字”</strong>游戏：如果整张画全是纯白色（$p=1$），猜都不用猜，<strong>0 个问题（0 bit）</strong>就稳拿答案；如果一张黑白各占一半的棋盘格（$p_0=p_1=0.5$），问一次“是不是白？”刚好猜中，平均要花 <strong>1 bit</strong>；如果 256 个灰度出现得一样多（每个 $1/256$），每次对半折半问 8 次才能锁定，那就非花满 <strong>8 bit</strong> 不可！信息论之父香农（Claude Shannon）把这套直觉总结成了大名鼎鼎的<strong>一阶信息熵 $\tilde{H}$</strong>：</p>
${formula('ch8-1-entropy-eq',H`\tilde{H} = -\sum_{k=0}^{L-1} p(r_k)\log_2 p(r_k)\qquad\text{（单位：bit / 像素，约定 }0\log_2 0 = 0\text{）}`,'每个灰度的“意外程度”是 −log₂ p(r_k)（越罕见值越大），按出现概率加权平均就是香农熵 H̃。只要逐像素独立无损编码，平均码长永远满足 L_avg ≥ H̃。')}
<p data-block-id="ch8-1-shannon-note">读照片的香农熵 $\tilde{H}$ 时一定要留个神：<strong>$\tilde{H}$ 只统计了直方图里每个灰度有几个点，完全没看这些点是怎么排座位的！</strong>回想第 3-1.2 节把舞者照片随机打乱成满屏雪花的实验——打乱前后直方图一模一样，算出来的 $\tilde{H}$ 都高达 $7\text{ bit}$ 以上；但真实照片相邻像素大片雷同，只要我们先按 8.3 节做一步“减去左边邻居”，残差的熵立刻就能从 $7\text{ bit}$ 暴跌到 $4\text{ bit}$ 左右，照样轻松实现无损压缩！</p>

<h2 data-block-id="ch8-1-model">4. 通用三步压缩流水线（为什么解压端没有“反量化器”？）</h2>
<p data-block-id="ch8-1-model-text">把所有主流图像压缩格式拆开外壳，里面装的全是同一条<strong>三步流水线</strong>，三道工序正好一人对付一类水分：</p>
<figure data-block-id="ch8-1-svg-codec" class="reading-figure">
<svg viewBox="0 0 760 190" role="img" aria-label="图像压缩编码器三步流水线与解码器两步还原框图" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Encoder -->
  <g transform="translate(18,16)">
    <text x="8" y="15" font-size="13" font-weight="600" fill="#176d67">(a) 压缩端（编码器三步走）</text>
    <text x="6" y="56" font-size="12" font-weight="600" fill="#1c3039">原图 f(x,y)</text>
    <line x1="72" y1="52" x2="104" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="104" y="30" width="150" height="44" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="179" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">1. 映射器 (可逆)</text>
    <text x="179" y="65" text-anchor="middle" font-size="10.5" fill="#47635a">挤空间水分（相减 / DCT / 小波）</text>

    <line x1="254" y1="52" x2="290" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="290" y="30" width="166" height="44" rx="5" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.6"/>
    <text x="373" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="#bb653e">2. 量化器 (四舍五入!)</text>
    <text x="373" y="65" text-anchor="middle" font-size="10.5" fill="#88502e">挤视觉水分〔不可逆！无损跳过〕</text>

    <line x1="456" y1="52" x2="492" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="492" y="30" width="146" height="44" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.5"/>
    <text x="565" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">3. 符号编码器 (可逆)</text>
    <text x="565" y="65" text-anchor="middle" font-size="10.5" fill="#47635a">挤编码水分（Huffman / 算术）</text>

    <line x1="638" y1="52" x2="668" y2="52" stroke="#1c3039" stroke-width="1.7"/>
    <text x="674" y="56" font-size="12" font-weight="600" fill="#1c3039">压缩文件</text>
  </g>
  <!-- Decoder -->
  <g transform="translate(18,105)">
    <text x="8" y="15" font-size="13" font-weight="600" fill="#1c3039">(b) 解压端（解码器只有两步：四舍五入抹掉的小数尾数就像泼出去的水，永远不存在真正的“逆量化器”）</text>
    <text x="6" y="54" font-size="12" font-weight="600" fill="#1c3039">压缩文件</text>
    <line x1="66" y1="50" x2="130" y2="50" stroke="#1c3039" stroke-width="1.7"/>
    <rect x="130" y="28" width="176" height="42" rx="5" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="218" y="53" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">符号解码器（查表还原整数）</text>

    <line x1="306" y1="50" x2="390" y2="50" stroke="#1c3039" stroke-width="1.7" stroke-dasharray="4 3"/>
    <text x="348" y="42" text-anchor="middle" font-size="10.5" fill="#bb653e">舍入尾数已永久丢失</text>

    <rect x="390" y="28" width="186" height="42" rx="5" fill="#fff" stroke="#176d67" stroke-width="1.5"/>
    <text x="483" y="53" text-anchor="middle" font-size="12" font-weight="600" fill="#176d67">逆映射器（乘回步长并逆变换）</text>

    <line x1="576" y1="50" x2="646" y2="50" stroke="#1c3039" stroke-width="1.7"/>
    <text x="652" y="54" font-size="12" font-weight="600" fill="#1c3039">重建图 f̂(x,y)</text>
  </g>
</svg>
<figcaption>为什么解码器里没有“反量化器”？好比把 37 除以步长 10 四舍五入记成 4，解压时就算乘回 10 也只能得到 40——被抹掉的 −3 已经永久消失</figcaption>
</figure>
<p data-block-id="ch8-1-fidelity">衡量有损重建图 $\hat{f}(x,y)$ 跟原图差了多少，工程上常用第 5.5 节学过的<strong>均方根误差 $\operatorname{RMSE}$ 与峰值信噪比 $\operatorname{PSNR}$</strong>，再配合人眼主观打分。先在下方实验里亲手算一算编码冗余和真实照片的信息熵：</p>
`)+lab('redundancy-entropy-lab','四级灰度编码冗余手算核对与真实照片一阶信息熵对比','上半部分在经典 4 灰度概率表上对比 8 位定长、2 位定长与变长短码的平均码长 L_avg、压缩率 C 及香农熵极限 H̃；下半部分切换不同真实图像，观察直方图聚拢还是铺开如何直接决定一阶信息熵的高低。')+reading(H`
${disclosure('扩展阅读：信源编码 vs. 信道编码——为什么刚千方百计挤干水分，发无线电时又要故意加回冗余？','<p>手机发一张照片其实先后经过了两道目标正好相反的编码：本章讲的压缩叫<strong>“信源编码”</strong>，负责把原图里的天然废话挤干，让文件越小越好；可挤干后的紧凑码流几乎“字字千金”，一旦在无线电传输里被干扰错掉 1 个比特，后面整片画面都可能解歪！所以在发射前，通信芯片还会套上一层<strong>“信道编码”</strong>（如校验纠错码），故意加进少量精巧设计的检验位，好让接收端一发现个别比特传错就能当场自动纠错复原。</p>','ch8-1-channel-ext')}
${reviewHeading('b-ch8-1-review')}
${quiz('ch8-1-quiz','在“映射器 → 量化器 → 符号编码器”三步图像压缩流水线中，如果要保存医院的原始 CT 诊断片（要求解压后逐像素 100% 无损），必须省掉哪一步？',['省掉映射器，直接对原像素做量化','必须省掉（跳过）多对一四舍五入的量化器，只保留可逆映射器与无损符号编码器','省掉符号编码器'],1,'映射器（如相邻像素求差或整数可逆变换）和符号编码器（如 Huffman、LZW）都是一对一完全可逆的；唯有量化器把许多相近数值四舍五入归进同一个档位，是整条流水线里唯一产生永久信息损失的环节。')}
`));

cp('8','2','entropy-coding','无损变长与字典编码：Huffman、算术与 LZW','短码不撞长码开头的霍夫曼树 · 一把小数尺子算到底的算术编码 · 边读边记连词的 LZW 字典',reading(H`
<p data-block-id="ch8-2-hook">想省掉编码水分，主意谁都想得到：像写速记一样，最常出现的灰度给个 1 位短码，难得一见的生僻灰度给个 5 位长码。但真正存进电脑时马上会碰到一个棘手麻烦：二进制文件是一串头尾紧挨、没有空格也没有逗号的 <code>010110...</code>——倘若你冒冒失失给三个灰度 $A, B, C$ 发了码字 <code>0</code>、<code>1</code>、<code>01</code>，电脑读到 <code>01</code> 时当场就懵了：你到底发的是两个像素 <code>A B</code>，还是一个像素 <code>C</code>？</p>

<h2 data-block-id="ch8-2-huffman">1. 霍夫曼编码（Huffman Coding）：短码绝不撞上长码开头的二叉树</h2>
<p data-block-id="ch8-2-prefix">怎样不用空格分隔，也能让电脑从左往右读的时候永远不犯迷糊？规矩只有一条，叫做<strong>无前缀条件（Prefix-Free）</strong>：<strong>任何一个短码字，都绝不允许跟任何长码字的开头撞车！</strong>（好比城市电话区号一旦有了 <code>010</code>，就绝不能再给别的城市设 <code>0108</code>，否则拨完前三位交换机根本不知道拨完没有。）把码表画成一棵“左分叉标 <code>0</code>、右分叉标 <code>1</code>”的二叉树就一目了然：<strong>所有灰度符号只准挂在最末梢的树叶上，半路的分叉口一个也不准坐人！</strong>这样解压时只需从树根出发顺着 <code>0/1</code> 往下滑，一脚踩到树叶就立刻译出一个像素并跳回树根重来，半个比特都不用往后偷看。</p>
<p data-block-id="ch8-2-huff-steps">1952 年，当时还是研究生的霍夫曼（David Huffman）想出了一个简单到极致的“两步贪心建树法”，保证造出来的无前缀树平均码长最短（拿冈萨雷斯经典 6 符号算例走一遍：$a_2:0.4,\; a_6:0.3,\; a_1:0.1,\; a_4:0.1,\; a_3:0.06,\; a_5:0.04$）：</p>
<ol data-block-id="ch8-2-huff-ol">
  <li><strong>从最冷门开始，每次抱团最小的两个</strong>：先把符号按概率从大到小排好；挑出<strong>最末尾概率最小的两个</strong>绑成一个新树枝（如先绑 $0.06+0.04=0.10$，下一轮再把两个 $0.10$ 绑成 $0.20$……），一路两两合并，直到最后合拢为一棵总树根（概率 $1.0$）。</li>
  <li><strong>从树根往树叶贴 <code>0 / 1</code> 路牌</strong>：每次遇到分叉，两条路分别贴上 <code>0</code> 和 <code>1</code>（谁 0 谁 1 都行，不影响长度）。你看：占比高达 $40\%$ 的热门大户 $a_2$ 直到最后一轮才参与合并，离树根最近，一步就分到了 <strong>1 位超短码</strong>；而最冷门的 $a_3, a_5$ 最早被绑在最底下，顺理成章分到了 5 位长码！</li>
</ol>
${formula('ch8-2-huff-calc',H`L_{\mathrm{avg}} = 0.4\times 1 + 0.3\times 2 + 0.1\times 3 + 0.1\times 4 + 0.06\times 5 + 0.04\times 5 = \mathbf{2.20\text{ bit/符号}}\quad(\text{香农熵 }\tilde{H} \approx 2.1435\text{ bit})`,'若用普通定长码记 6 种符号，每个得花 3 bit；霍夫曼树不丢半点信息就省掉了 26.7% 体积，离香农理论地板只差 0.056 bit！')}
<p data-block-id="ch8-2-lab1-lead">在下方交互实验台里改一改各符号出现次数，看着霍夫曼二叉树自动长出来，并在底下随便敲几个 <code>0</code> 和 <code>1</code> 体验“踩到叶子就出字”的瞬时解码：</p>
`)+lab('huffman-tree-lab','霍夫曼二叉树自动生成与无前缀位串瞬时解码实验','修改各符号频数权重（或切换预设算例），实时查看长出的无前缀二叉树、平均码长 L_avg 与香农熵 H̃ 的差距，以及无空格 0/1 比特流的即时切分解码。')+reading(H`
${quiz('ch8-2-quiz','针对三个符号 {A, B, C} 设计的四套二进制变长码中，哪一套满足“无前缀唯一可译”规矩（不加分隔符就能从左到右当场译出）？',['A: 0,  B: 1,  C: 01','A: 0,  B: 10,  C: 110','A: 01,  B: 010,  C: 11','A: 1,  B: 10,  C: 0'],1,'只有选项 B 的三个码字 0、10、110 互不当对方的开头（0 挂在树根左叶，右枝再分出 10 和 110）；其余三套里都有短码撞上了长码的开头，连起来读就会发生歧义。')}

<h2 data-block-id="ch8-2-arith">2. 算术编码（Arithmetic Coding）：打破“每个像素至少花 1 比特”的天花板</h2>
<p data-block-id="ch8-2-arith-why">霍夫曼编码在“一个符号发一串码”的规矩下已经是冠军了，可这条规矩本身有个吃亏的地方：<strong>不管某个底色像素有多常见，码字最短也得是 1 个比特（总不能发半个比特吧）！</strong>要是扫描一张 95% 都是纯白底的表格，每个白像素理论信息量只有 $-\log_2 0.95 \approx 0.074\text{ bit}$，霍夫曼却非得给每个白像素发 1 个比特，足足多花了十几倍！</p>
<p data-block-id="ch8-2-arith-how"><strong>算术编码</strong>想出了一个绝妙的突围办法——<strong>不再给单个像素发码，而是拿一把 $[0, 1)$ 的小数尺子，把整串像素合起来缩成尺子上一小段独一无二的区间！</strong>以冈萨雷斯图 8.12 的四符号为例（<code>a1</code> 占 $[0,0.2)$，<code>a2</code> 占 $[0.2,0.4)$，热门 <code>a3</code> 占 $[0.4,0.8)$，结束符 <code>a4</code> 占 $[0.8,1.0)$），编码五连串 <code>a1 a2 a3 a3 a4</code> 就像步步放大游标卡尺：</p>
<ul data-block-id="ch8-2-arith-steps">
  <li>起手握着整把尺子 $[0, 1)$；第 1 个读入 <code>a1</code>（取前 $20\%$），区间缩到 $[0,\, 0.2)$；</li>
  <li>第 2 个读入 <code>a2</code>（取当前这一小段的 $20\% \sim 40\%$），区间缩到 $[0.04,\, 0.08)$；</li>
  <li>接着连读两个大热门 <code>a3</code>（每次取当前段的 $40\% \sim 80\%$，因为概率大，区间缩得很慢！），依次落在 $[0.056,\, 0.072)$ 和 $[0.0624,\, 0.0688)$；</li>
  <li>最后读入结束符 <code>a4</code>（取末尾 $80\% \sim 100\%$），锁定最终小格 $\mathbf{[0.06752,\, 0.0688)}$！</li>
</ul>
<p data-block-id="ch8-2-arith-decode">发信时，只需从 $[0.06752, 0.0688)$ 里挑一个位数最短的小数（比如 <code>0.068</code>）发过去就大功告成！收信人一看 <code>0.068</code> 落在 $[0, 0.2)$ 里，立刻知道第 1 个字必是 <code>a1</code>；把 <code>0.068</code> 在 $[0, 0.2)$ 里的相对位置放大还原成 $(0.068-0)/0.2 = 0.34 \in [0.2, 0.4)$，立刻抓出第 2 个字是 <code>a2</code>……一路顺藤摸瓜直到撞见结束符 <code>a4</code>。在下方实验里切到“超高概率连击”算例，亲眼看看它是怎样把单符号开销压到 <strong>1 比特以下</strong>的：</p>
`)+lab('arithmetic-interval-lab','算术编码 [0, 1) 小数尺子逐级缩放可视化','切换经典五符号或“超高概率连击（p = 0.85）”算例，拖动步数滑块观察每一级如何按概率切分上一级区间，并核对平均每符号比特数如何突破 1 bit 逼近香农熵。')+reading(H`

<h2 data-block-id="ch8-2-lzw">3. LZW 字典编码：不用事先算概率，边读边给“连词”起编号</h2>
<p data-block-id="ch8-2-lzw-text">霍夫曼和算术编码出发前都得先通读全图统计一张概率表；而内置在 <code>GIF</code> 动图、<code>TIFF</code> 印刷图和 <code>PDF</code> 文档里的 <strong>LZW（Lempel–Ziv–Welch）编码</strong>完全不用事前统计——它手里拿着一本<strong>边读图像边往里添新词的“活页词典”</strong>，只要某几个像素经常排在一起出现，它就把这一串像素打包登记成一个 9 位短编号，连编码水分带相邻空间水分一口气全吃掉！</p>
<p data-block-id="ch8-2-lzw-rule">做法直白得像小本子记词：给 8 位灰度图准备一本 512 格（编号 <code>0 ~ 511</code>，每格一个 9-bit 码号）的词典。开工前，第 <code>0 ~ 255</code> 号先把单个灰度填满，第 <code>256</code> 号往后全空着。然后从头逐个读像素，手里攥着“当前已认识的词串 $P$”，试着把新读进来的像素 $C$ 接在屁股后面拼成 $P\text{-}C$：</p>
<ul data-block-id="ch8-2-lzw-ul">
  <li>如果词典里<strong>已经认识</strong> $P\text{-}C$：先别急着发码，把 $P$ 更新成更长的 $P\text{-}C$，继续往下读看能不能攒得更长；</li>
  <li>如果词典里<strong>还不认识</strong> $P\text{-}C$：① 赶紧把刚才已经认识的 $P$ 的编号发出去；② 顺手把新见识到的连词 $P\text{-}C$ 写进词典下一个空位（<code>256, 257...</code>，下次再撞见就认识啦！）；③ 手里改攥单字 $P \leftarrow C$ 继续往下走。</li>
</ul>
<p data-block-id="ch8-2-lzw-table-intro">看一眼冈萨雷斯例 8.7 那块左暗（<code>39</code>）右亮（<code>126</code>）的 $4 \times 4$ 竖直边缘小图（每行都是 <code>39, 39, 126, 126</code>），词典才读到第 2 行就已经开始“一个码顶两三个像素”了：</p>
${table('ch8-2-lzw-table',['扫描位置','手里已认识的 P','新读进像素 C','发出的 9-bit 码号','顺手记入词典的新连词'],[
  ['第 1 个点','空','39','（暂不发码）','单字 39 本来就在词典，攥住 P = 39'],
  ['第 2 个点','39','39','发 39','登记 #256 : 39-39（学会“双连暗点”）'],
  ['第 3 个点','39','126','发 39','登记 #257 : 39-126（学会“暗转亮跨界”）'],
  ['第 4 个点','126','126','发 126','登记 #258 : 126-126（学会“双连亮点”）'],
  ['第 2 行开头两点','39 → 39-39','39 → 126','发 256（1 码顶 2 点！）','登记 #260 : 39-39-126（升级成 3 像素长词！）'],
  ['扫完全部 16 点','原来 16×8 = 128 bit','只发了 10 个 9-bit 码','总计 90 bit','连词典都不用存进文件，收信人边解边能同步默写出来！']
])}
<p data-block-id="ch8-2-lzw-lab-lead">在下方 $8\times 8$ 图像块实验台里，亲手拖动扫描进度条，看看 LZW 在边缘图、白底黑字图标和条纹图上是如何越学越快、一次框走一大串像素的（再切到最后一个“杂乱无重复反例”，看看完全碰不到重复词组时为什么 9-bit 码反而会让文件变胖一点点）：</p>
`)+lab('lzw-image-lab','8×8 图像块 LZW 边扫边建词典与多像素打包实验','切换竖直边缘块、白底 T 字图标块、横条纹块与无重复反例块，拖动进度滑块观察左图彩色框如何将 2 个、3 个、4 个以上连续像素打包成单个 9-bit 码字，并在右表查看刚学会的新词槽位。')+reading(H`
${disclosure('扩展阅读：为什么今天网页透明图都用 PNG 而不是 GIF？——一段改变互联网格式的专利往事','<p>早年网页小图标清一色是内置 LZW 压缩的 <code>GIF</code> 格式。不料 1994 年底，握有 LZW 底层专利的公司突然宣布向商业软件收取专利授权费，整个互联网社区一片哗然，开发者们连夜联手开发一套彻底免专利且性能更强的开源替代品——短短几个月后，结合了“下一节要讲的空间相邻像素相减预测 + 开源无专利的滑动窗口字典与霍夫曼编码（DEFLATE）”、并且支持 256 级柔和半透明通道的 <strong>PNG（Portable Network Graphics）</strong> 格式正式诞生，沿用至今成为全球无损网络图像的第一标准。</p>','ch8-2-golomb-ext')}
`));

cp('8','3','predictive-coding','位平面、行程编码与预测编码（DPCM）','连续色块记个数的游程编码 · 格雷码破解 127↔128 全位翻转陷阱 · 减去左邻让熵暴跌一半',reading(H`
<p data-block-id="ch8-3-hook">很多同学学完上一节的最优霍夫曼编码，兴冲冲拿一张真实的摄影师黑白照片去压缩，结果却大失所望：原图每个像素 $8\text{ bit}$，霍夫曼拼尽全力也只能压到 $7.1\text{ bit}$ 左右（才瘦了不到一成）！难道是霍夫曼失灵了吗？一点也没失灵——因为自然照片里黑大衣、灰草地、白天空什么亮度都有，全图 256 个灰度的出场次数本来就摊得很匀，单像素香农熵 $\tilde{H}$ 天生就高达 $7.03\text{ bit}$。<strong>要想在无损前提下真正压动一张照片，就必须打破“每个像素单打独斗”的框框，先把相邻像素之间那九成重复的水分拆掉！</strong></p>

<h2 data-block-id="ch8-3-rle-gray">1. 行程编码（RLE）与“格雷码位平面”巧破 127↔128 撕裂陷阱</h2>
<p data-block-id="ch8-3-rle-text">如果是一张有大片纯白底色和纯黑线条的工程图纸或卡通贴纸，省掉相邻重复最痛快的办法就是<strong>行程编码（Run-Length Encoding, RLE，也叫游程编码）</strong>：同一行里碰到一长串一模一样的像素 <code>aaaaaabbbbbbbcc</code>，别傻乎乎挨个抄，直接记成“连着几个几”——<code>(6,a)(7,b)(2,c)</code>，大片纯色一眨眼就缩成了两个数！</p>
<p data-block-id="ch8-3-gray-trap">那普通 8 位连续灰度照片没有大片一模一样的纯色怎么办？前人想了个主意：把每个像素的 8 位二进制拆开，从管大明暗的<strong>最高位（Bit 7，权重 128）</strong>到管零头的<strong>最低位（Bit 0，权重 1）</strong>撕成 8 张非黑即白的二值位平面图，分别拿去跑行程编码。谁知刚一拆开，就掉进了一个著名的<strong>“127↔128 全位翻转大坑”</strong>！</p>
<p data-block-id="ch8-3-gray-story">设想照片天空里有一片亮度在 $127$ 和 $128$ 之间轻轻晃动 $1$ 个灰阶的平滑云层——肉眼看过去平整如镜，可写成普通自然二进制却是 $127 = \mathtt{01111111}$、$128 = \mathtt{10000000}$：<strong>亮度只差了微不足道的 1 级，全部 8 个二进制位竟然在同一瞬间集体黑白大翻盘！</strong>结果从第 7 位一直到第 0 位，每一张位平面都在这儿裂出一条麻麻赖赖的假边缘，连续黑白行程全被切成了碎渣！</p>
<p data-block-id="ch8-3-gray-code">怎么填平这个大坑？只需在拆位平面前，做一步小学生都会、且 100% 可逆的按位异或，把自然二进制 $a_7a_6\cdots a_0$ 换成<strong>格雷码（Gray Code）</strong> $g_7g_6\cdots g_0$：</p>
${formula('ch8-3-gray-eq',H`g_7 = a_7,\qquad g_i = a_i \oplus a_{i+1}\quad(0 \le i \le 6)`,'⊕ 是按位异或（上下两位一样记 0，不一样记 1）。格雷码有一条黄金绝活：任意两个相邻整数（哪怕是 127 和 128、63 和 64），转换后永远有且仅有 1 个比特位发生变化！')}

${cf('ch8-3-bp-fig','ch8-3-bitplanes-binary-vs-gray','真实摄影师照片高阶位平面（Bit 7 至 Bit 4）实测对比：上排自然二进制在天空跨过 127↔128、63↔64 等门槛处裂出大片细碎伪轮廓；下排先转成格雷码后再拆位平面，同片天空立刻恢复整块干净连片（Bit 6 平均连续黑白游程从 9.8 像素翻倍涨至 21.2 像素）')}

<h2 data-block-id="ch8-3-dpcm">2. 预测编码（DPCM）：只记“我比左边邻居亮多少”，信息熵当场腰斩</h2>
<p data-block-id="ch8-3-dpcm-text">对细节丰富的自然照片来说，比拆格雷码位平面还要干脆利落的主力武器，叫做<strong>预测编码（Predictive Coding，工程上常称差分脉冲编码调制 DPCM）</strong>。它的想法朴实得像日常聊天省话：既然按从左往右的顺序发像素，当前像素 $f(x,y)$ 左边紧挨着的邻居 $f(x,y-1)$（以及头顶上的邻居 $f(x-1,y)$）前一秒刚发给对方，对方手里已经有了！那我干嘛还要费劲报一遍自己的完整亮度呢？我直接拿左边（或左、上平均）当<strong>猜测值 $\hat{f}(x,y)$</strong>，<strong>只给对方发送“真实值减去猜测值”那一点点小零头——预测残差 $e(x,y)$</strong> 不就完了吗！</p>
${formula('ch8-3-dpcm-eq',H`\hat{f}(x,y) = \operatorname{round}\!\big[\alpha\,f(x,y-1) + (1-\alpha)\,f(x-1,y)\big],\qquad e(x,y) = f(x,y) - \hat{f}(x,y)`,'当取 α = 1 时就是最简单的“直接拿左边邻居当预测值”；解压端收到差值 e(x,y) 后，加上自己刚恢复出来的左边邻居 f = f̂ + e，一分不差 100% 还原！')}
<p data-block-id="ch8-3-dpcm-entropy">别看只是做了一次减法，放到真实照片上威力大得惊人！请看下方摄影师实拍图减去左边邻居前后的实测对比：</p>

${cf('ch8-3-dpcm-fig','ch8-3-dpcm-real-residual','真实照片左邻相减 DPCM 实测：原图（左）黑白灰俱全，直方图宽平铺开，单像素熵高达 7.03 bit；仅拿每个像素减去左边邻居得到残差图（中，中灰代表差值为 0）后，大片天空、草地与大衣内部统统归零，直方图（右）瞬间坍缩成紧贴 0 点的摩天尖塔，信息熵直接掉到 4.92 bit/像素')}

<p data-block-id="ch8-3-dpcm-note">看右图那座紧贴在 $0$ 周围的高耸橙色尖塔：整张照片八成以上的像素差值都挤在 $0, \pm 1, \pm 2$ 这几个小数字上！这时再把残差交给上一节的霍夫曼或算术编码（给 $0$ 发最短码），无损压缩率立刻大幅跃升——今天大家天天用的无损 <code>PNG</code> 格式，第一步干的就是在每一行开头挑一种相邻相减预测滤波器！</p>

<h2 data-block-id="ch8-3-closed-loop">3. 有损 DPCM 的防踩坑铁律：发信人必须“站在收信人的账本上预测”</h2>
<p data-block-id="ch8-3-closed-text">如果还想压得更小，可以把算出来的差值 $e_n$ 除以步长做四舍五入量化 $\dot{e}_n = Q[e_n]$（有损 DPCM）。但这里有一个初学者十有八九会踩的工程大坑：<strong>一旦差值做了四舍五入，收信人累加出来的左边邻居 $\dot{f}_{n-1}$ 就带了一两级的舍入偏差，不再等于发信人手里的无损原图 $f_{n-1}$ 了！</strong>要是发信人图省事，下一步还是拿自己手里的无损原图 $f_{n-1}$ 去减，收发两边的基准账本就会越差越远，头一个点的舍入误差像滚雪球一样顺着整行拖出一条长长的拉丝横纹！</p>
<p data-block-id="ch8-3-closed-fix">破解办法只有一条铁律——<strong>闭环反馈（在发信端内部装一个跟收信端一模一样的“局部小账本”）</strong>：发信端每量化完一个差值 $\dot{e}_n$，自己也立刻算出收信端即将得到的那个带偏差像素 $\dot{f}_n = \hat{f}_n + \dot{e}_n$，并严格拿它去预测下一个点！两边永远站在同一块踏板上起跳，误差就绝不会跨像素累积：</p>
<figure data-block-id="ch8-3-svg-dpcm" class="reading-figure">
<svg viewBox="0 0 760 185" role="img" aria-label="带局部重建反馈回路的闭环有损 DPCM 预测编码器与解码器结构框图" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Closed-loop Encoder -->
  <g transform="translate(16,14)">
    <text x="8" y="14" font-size="12.5" font-weight="600" fill="#176d67">(a) 闭环有损 DPCM 压缩端（内嵌局部同步账本，保证与解压端用完全相同的旧像素预测）</text>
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
    <text x="6" y="14" font-size="12.5" font-weight="600" fill="#1c3039">(b) DPCM 解压端</text>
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
<figcaption>闭环 DPCM 原理：压缩端下方的反馈环路就是嵌在编码器里的“迷你解压端”，确保每个像素的最终误差严格只等于当步舍入误差，绝不滚雪球</figcaption>
</figure>
<p data-block-id="ch8-3-lab-lead">在下方组合实验台里切换不同真实照片与位平面序号，同时验证格雷码延长连续游程、以及 DPCM 相减把宽平直方图压成零中心尖塔的实效：</p>
`)+lab('dpcm-bitplane-lab','真实照片格雷码位平面游程对比与 DPCM 预测残差降熵实验','上排对比同一位平面在自然二进制与格雷码下的碎片程度及平均连续游程长度；下排对比原图宽平直方图（绿）与预测残差尖峰直方图（橙）的信息熵降幅，并可调大 q 观察闭环有损 DPCM 表现。')+reading(H`
${disclosure('扩展阅读：从“猜左边邻居”跨向“猜上一帧去哪儿了”——现代视频压缩省百倍体积的核心','<p>看懂了“拿左边像素猜当前像素、只传微小差值”的 DPCM，其实你就已经摸到了现代视频编码（H.264 / H.265 / AV1）最核心的大门！一段每秒 30 帧的视频里，第 2 帧画面里的行人往往只是第 1 帧同一个人往右挪了 3 个像素。视频编码器只需在第 1 帧附近搜一下最像的小块，记下短短一对平移坐标（叫<strong>运动矢量</strong>，告诉解压端“去上一帧往左 3 格把那块搬过来”），再把两块相减后几乎全为 0 的微弱残差压一下——轻轻松松就能把原本 10 GB 的视频压成几十 MB！</p>','ch8-3-video-ext')}
${codeExample('ch8-3-code', {
  title: '格雷码位平面提取与左邻预测残差信息熵核验（MATLAB / Python）',
  matlab: {
    filename: 'ch8_3_gray_dpcm_demo.m',
    key: H`I = uint8(imread('cameraman.tif'));
G = bitxor(I, bitshift(I, -1));              % 自然二进制一键异或转格雷码 g = a ⊕ (a >> 1)
plane6_bin  = bitget(I, 7);                  % 自然二进制第 6 位平面 (MATLAB 位序 1~8)
plane6_gray = bitget(G, 7);                  % 格雷码第 6 位平面（伪轮廓碎纹显著减少）
err = double(I(:, 2:end)) - double(I(:, 1:end-1)); % 左邻无损预测残差`,
    full: H`clear; close all;
I = uint8(imread('cameraman.tif'));
G = bitxor(I, bitshift(I, -1));

plane6_bin  = bitget(I, 7);
plane6_gray = bitget(G, 7);

% 计算原图与左邻预测残差的一阶香农熵
p_orig = histcounts(double(I(:)), -0.5:255.5, 'Normalization', 'probability');
p_orig = p_orig(p_orig > 0);
H_orig = -sum(p_orig .* log2(p_orig));

err = double(I(:, 2:end)) - double(I(:, 1:end-1));
p_err = histcounts(err(:), -255.5:255.5, 'Normalization', 'probability');
p_err = p_err(p_err > 0);
H_err = -sum(p_err .* log2(p_err));

fprintf('原图一阶熵 = %.2f bit/像素 -> 左邻残差熵 = %.2f bit/像素\\n', H_orig, H_err);
subplot(1, 2, 1); imshow(plane6_bin);  title('自然二进制 Bit 6 位平面');
subplot(1, 2, 2); imshow(plane6_gray); title('格雷码 Bit 6 位平面（大片连贯）');`
  },
  python: {
    filename: 'ch8_3_gray_dpcm_demo.py',
    env: '依赖 numpy、pillow：pip install numpy pillow',
    key: H`G = img ^ (img >> 1)                         # 自然二进制 uint8 一键异或转格雷码
plane6_bin  = (img >> 6) & 1                 # 自然二进制 Bit 6 位平面
plane6_gray = (G >> 6) & 1                   # 格雷码 Bit 6 位平面
err = img[:, 1:].astype(np.int16) - img[:, :-1].astype(np.int16) # 左邻无损预测残差`,
    full: H`import numpy as np
from PIL import Image

def shannon_entropy(values):
    _, counts = np.unique(values, return_counts=True)
    p = counts / counts.sum()
    return float(-np.sum(p * np.log2(p)))

try:
    img = np.array(Image.open('input.png').convert('L'), dtype=np.uint8)
except FileNotFoundError:
    y, x = np.mgrid[0:256, 0:256]
    img = np.clip(40 + 0.6 * x + 45 * np.sin(y / 22.0), 0, 255).astype(np.uint8)

G = img ^ (img >> 1)
err = img[:, 1:].astype(np.int16) - img[:, :-1].astype(np.int16)
print(f"原图一阶熵 = {shannon_entropy(img):.2f} bit/像素 -> 左邻预测残差熵 = {shannon_entropy(err):.2f} bit/像素")`
  }
})}
${reviewHeading('b-ch8-3-review')}
${quiz('ch8-3-quiz','在平滑渐变的天空区域中，像素灰度从 127 缓慢爬升到 128。先转换成格雷码再拆成 8 张二值位平面，相比直接拆自然二进制位平面有什么实实在在的好处？',['把图像变成了高倍率有损压缩','跨过 127↔128 时从“8 个位平面集体黑白翻转”变成“仅最高位翻转 1 次”，消除了底下 7 张位平面的假碎纹，使连续游程成倍变长','自动拉高了整张照片的视觉对比度'],1,'自然二进制 01111111 与 10000000 之间 8 位全变；格雷码保证任意相邻整数只变 1 位，既 100% 无损可逆，又让高阶位平面保持大块平整连片，极其契合行程编码。')}
`));

cp('8','4','jpeg-coding','分块变换编码与 JPEG 压缩标准','一块真实 8×8 像素走完 JPEG 全程 · 左小右大的视觉量化筛子 · Zig-zag 蛇形收零与块效应溯源',reading(H`
<p data-block-id="ch8-4-hook">把前几节攒下的趁手兵器全摆到桌面上——第 7.2 节擅长把能量聚向左上角的<strong>二维余弦变换（DCT）</strong>、第 8.1 节专挑人眼迟钝处下手的<strong>心理视觉量化</strong>，再加上第 8.2–8.3 节的<strong>相邻差分、游程与霍夫曼短码</strong>——把这几样东西严丝合缝串成一条五步流水线，就是自 1992 年诞生以来拍出了全世界数万亿张 <code>.jpg</code> 照片的工业传奇：<strong>JPEG 基准压缩标准（Baseline JPEG）</strong>。</p>

<h2 data-block-id="ch8-4-five-steps">1. 跟着一块真实照片 <code>8×8</code> 像素，亲历 JPEG 五步瘦身奇迹</h2>
<p data-block-id="ch8-4-real-lead">与其干背流程图，不如直接从摄影师实拍图（深色头发与明亮天空的斜向交界处）抠出一块真实的 $8 \times 8$ 像素，盯着里面的 64 个真实数字一步步看它是怎么把几十个高频格当场变成 <code>0</code> 的：</p>

${cf('ch8-4-real-fig','ch8-4-jpeg-real-block-pipeline','真实摄影师照片 8×8 局部走完 JPEG 核心三步：上排从原灰度块 [15..181] 减 128 做二维 DCT 后，大数字全聚在左上角；除以左小右大的标准亮度量化表 Q 并四舍五入后，64 格里当场有 41 格变成纯 0！下排展示把量化表除数不断放大时，全图体积骤降但面部逐渐浮现 8×8 马赛克块效应的过程')}

<p data-block-id="ch8-4-step12"><strong>第一步（切 <code>8×8</code> 小块并统一减 <code>128</code>）</strong>：先把照片切成互不重叠的 $8 \times 8$ 小方块（为什么全行业都默契选 $8 \times 8$？切太碎如 $2 \times 2$ 凑不出几个邻居，省不了多少空间；切太大如 $64 \times 64$ 不仅计算费劲，一块里往往既包进了平滑天空又包进了锋利屋檐，局部规律乱成一锅粥反倒不好压，$8 \times 8$ 正好卡在性价比甜点上！）。进变换前先给每个像素减去 $128$，把 <code>[0, 255]</code> 平移成正负对称的 <code>[-128, 127]</code>。<br><strong>第二步（做二维 <code>8×8</code> DCT）</strong>：算出 64 个余弦瓷砖权重 $T(u,v)$（见上图第二格）——左上角第一格 $T(0,0)=-140$ 管全块平均明暗（直流 DC），往右往下则是越来越细碎的条纹波（交流 AC）。</p>

<p data-block-id="ch8-4-step3"><strong>第三步（除以心理视觉量化表 $Q(u,v)$ 并四舍五入——整个 JPEG 唯一丢信息的地方！）</strong>：请仔细看上图第三格那张<strong>标准亮度量化表 $Q(u,v)$</strong>——它就是根据无数次人眼实验量身定做的一把“偏心筛子”：</p>
${formula('ch8-4-quant-eq',H`\hat{T}(u,v) = \operatorname{round}\!\left[\frac{T(u,v)}{Q(u,v)}\right],\qquad \tilde{T}(u,v) = \hat{T}(u,v)\cdot Q(u,v)`,'压缩时除以步长 Q 并四舍五入成小整数 T̂（步长越大，越容易除出 0！）；解压时乘回步长 Q 恢复出近似系数 T̃。')}
<p data-block-id="ch8-4-qtable-insight">你看这张除数表有多偏心：左上角管大轮廓的低频格，除数只有温柔的 <code>16, 11, 10, 12</code>，生怕伤了人眼最敏感的明暗过渡；可越往右下角高频走，除数一路猛涨到 <code>99, 103, 120, 121</code>！本来右下角的高频系数就只有几或十几，被一百多的除数一除再四舍五入，<strong>刹那间 64 个格子里整整 41 个格直接归零（见上图右上角橙色阵）！</strong>平时我们在保存图片时拖动的“JPEG 品质滑块（1～100）”，干的事其实就是给这张表 $Q(u,v)$ 整体乘个缩放倍数——品质拉得越低，除数放得越大，抹成 <code>0</code> 的格子就越多！</p>

<p data-block-id="ch8-4-step45"><strong>第四步（DC 跟左邻块求差 + AC 走 Zig-zag 蛇形路线收拢零尾巴）与第五步（游程霍夫曼打包）</strong>：现在 $8 \times 8$ 格子里躺着四十多个 <code>0</code>，怎么读才能把这些 <code>0</code> 串成最长的一条尾巴？要是傻乎乎一行接一行横着读，每行左边那几个非零低频数都会把 <code>0</code> 串切碎；对照下方右图的<strong>对角线之字形（Zig-zag）蛇形路径</strong>，从左上角 <code>(0,0)</code> 贴着反对角线一路扭向右下角 <code>(7,7)</code>，就刚好按频率从低到高排成一列——前面十几格把非零数读完，<strong>后面连着几十个 0 只需发一个 4 比特的专用暗号 <code>EOB</code>（End of Block，“本块后面全是 0，收工！”）就一笔勾销了！</strong></p>
<figure data-block-id="ch8-4-svg-zigzag" class="reading-figure">
<svg viewBox="0 0 760 215" role="img" aria-label="JPEG 分块变换编码五步流水线与 8×8 子块 Zig-zag 蛇形扫描路径示意" style="width:100%;height:auto;background:#fbfcfa;border:1px solid #dce3dd;border-radius:6px">
  <!-- Left: Pipeline summary -->
  <g transform="translate(20,18)">
    <text x="0" y="14" font-size="13" font-weight="600" fill="#176d67">JPEG 单块（8×8 = 64 像素 = 原 512 bit）五步瘦身流水线</text>
    <rect x="0" y="32" width="112" height="50" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.4"/>
    <text x="56" y="53" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">1. 切块减 128</text>
    <text x="56" y="70" text-anchor="middle" font-size="10" fill="#47635a">范围移至 −128..127</text>
    <line x1="112" y1="57" x2="134" y2="57" stroke="#1c3039" stroke-width="1.6"/>

    <rect x="134" y="32" width="108" height="50" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.4"/>
    <text x="188" y="53" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">2. 二维 8×8 DCT</text>
    <text x="188" y="70" text-anchor="middle" font-size="10" fill="#47635a">能量挤向左上角</text>
    <line x1="242" y1="57" x2="264" y2="57" stroke="#1c3039" stroke-width="1.6"/>

    <rect x="264" y="32" width="132" height="50" rx="5" fill="#fbf0e5" stroke="#bb653e" stroke-width="1.6"/>
    <text x="330" y="53" text-anchor="middle" font-size="11.5" font-weight="600" fill="#bb653e">3. round( T / Q )</text>
    <text x="330" y="70" text-anchor="middle" font-size="10" fill="#88502e">右下高频成片变 0〔有损〕</text>

    <path d="M330 82 V108 H84 V124" fill="none" stroke="#1c3039" stroke-width="1.5"/>
    <rect x="12" y="124" width="176" height="48" rx="5" fill="#fff" stroke="#176d67" stroke-width="1.4"/>
    <text x="100" y="144" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">4. Zig-zag 蛇形 + EOB</text>
    <text x="100" y="160" text-anchor="middle" font-size="10" fill="#47635a">末尾长串 0 一个记号收尾</text>
    <line x1="188" y1="148" x2="216" y2="148" stroke="#1c3039" stroke-width="1.6"/>

    <rect x="216" y="124" width="180" height="48" rx="5" fill="#e9f3ef" stroke="#176d67" stroke-width="1.4"/>
    <text x="306" y="144" text-anchor="middle" font-size="11.5" font-weight="600" fill="#176d67">5. DC 差分 + 游程霍夫曼</text>
    <text x="306" y="160" text-anchor="middle" font-size="10" fill="#47635a">512 bit 轻松压至几十 bit</text>
  </g>
  <!-- Right: 8x8 Zig-zag grid -->
  <g transform="translate(495,16)">
    <text x="84" y="14" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1c3039">8×8 Zig-zag 蛇形扫描路径</text>
    <rect x="4" y="24" width="160" height="160" fill="#fff" stroke="#8aa098" stroke-width="1.3"/>
    <rect x="4" y="24" width="60" height="60" fill="#e9f3ef" opacity="0.85"/>
    <path d="M24 24V184 M44 24V184 M64 24V184 M84 24V184 M104 24V184 M124 24V184 M144 24V184 M4 44H164 M4 64H164 M4 84H164 M4 104H164 M4 124H164 M4 144H164 M4 164H164" stroke="#e2e8e4" stroke-width="1"/>
    <polyline points="14,34 34,34 14,54 14,74 34,54 54,34 74,34 54,54 34,74 14,94 14,114 34,94 54,74 74,54 94,34 114,34 94,54 74,74 54,94 34,114 14,134 14,154 34,134 54,114 74,94 94,74 114,54 134,34 154,34 134,54 114,74 94,94 74,114 54,134 34,154 14,174 34,174 54,154 74,134 94,114 114,94 134,74 154,54 154,74 134,94 114,114 94,134 74,154 54,174 74,174 94,154 114,134 134,114 154,94 154,114 134,134 114,154 94,174 114,174 134,154 154,134 154,154 134,174 154,174" fill="none" stroke="#176d67" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="14" cy="34" r="5" fill="#bb653e"/>
    <circle cx="154" cy="174" r="4" fill="#176d67"/>
    <text x="84" y="198" text-anchor="middle" font-size="10.5" fill="#5e7069">从橙点 DC 出发，按频率由低到高扫向右下角</text>
  </g>
</svg>
<figcaption>JPEG 流水线精要：相邻 8×8 小块的左上角平均亮度 DC 也很接近，因此 DC 单独做 8.3 节的块间差分编码，其余 63 个 AC 走 Zig-zag 游程霍夫曼编码</figcaption>
</figure>

<h2 data-block-id="ch8-4-hand-block">2. 高压缩比下“马赛克块效应”是怎么冒出来的？</h2>
<p data-block-id="ch8-4-ex817">再回头看本节第一张大图右下角那张满脸方格的放大照片：当有人把图片反复高倍压缩（相当于把量化除数表放大了十来倍）时，许多平缓过渡的 $8 \times 8$ 小块里，63 个交流系数被除得全军覆没成了 <code>0</code>，<strong>整块 64 个像素只剩左上角一个常数平均亮度！</strong>由于每个 $8 \times 8$ 小块各自关起门来算平均、跟隔壁小块互不通气，原本柔滑的脸颊就被生生切成了横平竖直的 $8 \times 8$ 豆腐块台阶——这就是大家在劣质网图上经常见到的<strong>块效应（Blocking Artifacts）</strong>。马上在下方显微镜实验里点选真实照片任意部位、拉动量化倍率亲手检验：</p>
`)+lab('jpeg-block-lab','JPEG 8×8 子块显微镜与真实照片块效应实验室','可查看冈萨雷斯例 8.17 标准算例块，或切换到月球、舞者、建筑真实照片并点击画面任意位置取 8×8 块；拖动“量化步长倍率”滑块，实时联动查看原像素阵、量化后成片归零的整数阵（含末尾连续 0 个数）与全图重建效果。')+reading(H`
${disclosure('扩展阅读：彩色 JPEG 还没进 DCT 前，是怎么先神不知鬼不觉砍掉一半数据的？（4:2:0 色度下采样）','<p>联系第 6 章的色彩知识：人眼视网膜对<strong>明暗轮廓（亮度 Y）</strong>极其敏锐，但对<strong>色彩浓淡边界（蓝色差 Cb、红色差 Cr）</strong>其实相当糊涂。所以存彩色 <code>.jpg</code> 照片时，编码器绝不会傻乎乎直接拿 R、G、B 三个通道去做 DCT，而是先转成亮度—色差空间 <code>YCbCr</code>：亮度 <code>Y</code> 原尺寸完整保留，而两个颜色通道 <code>Cb</code> 和 <code>Cr</code> 直接长宽各缩一半（每 $2\\times 2$ 四个像素共用同一对颜色值，行话叫 <strong>4:2:0 色度下采样</strong>）。单靠这一招，数据量还没进 DCT 就已经从 $3MN$ 砍到了 $1.5MN$，立省一半而肉眼几乎毫无察觉！</p>','ch8-4-chroma-ext')}
${codeExample('ch8-4-code', {
  title: '单块 8×8 JPEG 标准亮度量化与反量化重建（MATLAB / Python）',
  matlab: {
    filename: 'ch8_4_jpeg_block_demo.m',
    key: H`Q = [16 11 10 16 24 40 51 61; 12 12 14 19 26 58 60 55; ...
     14 13 16 24 40 57 69 56; 14 17 22 29 51 87 80 62; ...
     18 22 37 56 68 109 103 77; 24 35 55 64 81 104 113 92; ...
     49 64 78 87 103 121 120 101; 72 92 95 98 112 100 103 99];
T = dct2(double(block8x8) - 128);            % 减 128 零移并做二维 8×8 DCT
T_hat = round(T ./ Q);                       % 除以视觉量化表四舍五入（右下大片变 0）
block_rec = uint8(min(max(round(idct2(T_hat .* Q) + 128), 0), 255));`,
    full: H`clear; clc;
I = imread('cameraman.tif');
block8x8 = I(65:72, 105:112);                % 抓取人物头部与天空交界的真实 8×8 块

Q = [16 11 10 16 24 40 51 61; 12 12 14 19 26 58 60 55; ...
     14 13 16 24 40 57 69 56; 14 17 22 29 51 87 80 62; ...
     18 22 37 56 68 109 103 77; 24 35 55 64 81 104 113 92; ...
     49 64 78 87 103 121 120 101; 72 92 95 98 112 100 103 99];

T = dct2(double(block8x8) - 128);
T_hat = round(T ./ Q);
block_rec = uint8(min(max(round(idct2(T_hat .* Q) + 128), 0), 255));

fprintf('64 个系数中非零个数 = %d（归零 %d 个）\\n', nnz(T_hat), 64 - nnz(T_hat));
fprintf('重建块均方根误差 RMSE = %.2f 灰阶\\n', ...
    sqrt(mean((double(block8x8(:)) - double(block_rec(:))).^2)));`
  },
  python: {
    filename: 'ch8_4_jpeg_block_demo.py',
    env: '依赖 numpy、scipy：pip install numpy scipy',
    key: H`from scipy.fft import dctn, idctn
T = dctn(block8x8.astype(np.float64) - 128.0, norm='ortho')
T_hat = np.round(T / Q)                      # 除以 8×8 标准量化表并取整（产生大量 0）
block_rec = np.clip(np.round(idctn(T_hat * Q, norm='ortho') + 128.0), 0, 255).astype(np.uint8)`,
    full: H`import numpy as np
from scipy.fft import dctn, idctn

Q = np.array([
    [16, 11, 10, 16, 24,  40,  51,  61],
    [12, 12, 14, 19, 26,  58,  60,  55],
    [14, 13, 16, 24, 40,  57,  69,  56],
    [14, 17, 22, 29, 51,  87,  80,  62],
    [18, 22, 37, 56, 68, 109, 103,  77],
    [24, 35, 55, 64, 81, 104, 113,  92],
    [49, 64, 78, 87,103, 121, 120, 101],
    [72, 92, 95, 98,112, 100, 103,  99],
], dtype=np.float64)

# 冈萨雷斯例 8.17 标准真实 8×8 灰度子块
block8x8 = np.array([
    [52, 55, 61, 66,  70,  61,  64, 73],
    [63, 59, 55, 90, 109,  85,  69, 72],
    [62, 59, 68,113, 144, 104,  66, 73],
    [63, 58, 71,122, 154, 106,  70, 69],
    [67, 61, 68,104, 126,  88,  68, 70],
    [79, 65, 60, 70,  77,  68,  58, 75],
    [85, 71, 64, 59,  55,  61,  65, 83],
    [87, 79, 69, 68,  65,  76,  78, 94],
], dtype=np.uint8)

T = dctn(block8x8.astype(np.float64) - 128.0, norm='ortho')
T_hat = np.round(T / Q)
block_rec = np.clip(np.round(idctn(T_hat * Q, norm='ortho') + 128.0), 0, 255).astype(np.uint8)

nz = int(np.count_nonzero(T_hat))
rmse = np.sqrt(np.mean((block8x8.astype(float) - block_rec.astype(float)) ** 2))
print(f"量化后 64 格中仅剩 {nz} 个非零整数（{64 - nz} 格归零） | 重建 RMSE = {rmse:.2f} 灰阶")`
  }
})}
${reviewHeading('b-ch8-4-review')}
${quiz('ch8-4-quiz','在 JPEG 压缩流程中，对量化取整后的 8×8 整数阵不按常规逐行读取，而要沿着反对角线走 Zig-zag 蛇形路线排成一列，这样做的目的是什么？',['进一步缩小各个 DCT 系数的数值','按频率由低到高排列，把右下角成片的高频 0 聚拢到队列末尾，好让单个块结束符 EOB 一次性省掉整条零尾巴','消除极低码率下的 8×8 方格块边界'],1,'Zig-zag 扫描只改变读取顺序（本身完全无损），它顺着二维频率从低到高的方向走，使非零低频排在开头、右下大片高频 0 连成末尾长串，配合游程编码与 EOB 大幅节省比特。')}
`));

cp('8','5','wavelet-coding','小波图像编码：告别块效应的多尺度压缩','为什么全图压缩选小波不选大号 DCT · 放宽零门槛的死区量化 · 先出全貌再变清晰的渐进传输',reading(H`
<p data-block-id="ch8-5-hook">上一节留下的遗憾让人印象深刻：当网速极慢或存档空间极紧、非得把照片压到 $40:1$ 以上（平均每个像素只给不到 $0.2\text{ bit}$）时，JPEG 硬切出来的 $8 \times 8$ 小方块各自丢光细节，整张人脸裂成了横平竖直的马赛克方格。<strong>既然病根出在“拿刀把整张画切成了 $8 \times 8$ 豆腐块”，我们能不能干脆不切块，直接对整幅照片做一次变换就完成压缩？</strong></p>

<h2 data-block-id="ch8-5-why-wavelet">1. 为什么不切块压缩要选“小波”，而不选“全图大号 DCT”？</h2>
<p data-block-id="ch8-5-global-diff">有同学马上会问：“不切块的话，直接对整张 $512 \times 512$ 照片做一次超大号二维 DCT 行不行？”回忆第 7.3 节那个“避雷针搬家”的教训就明白了——DCT 的每一条余弦波都从照片最左边一直铺到最右边，照片角落里一根锋利的电线杆或文字边缘激发出的高频波，平时是靠全图各处微妙的正负抵消才没在天空中显形；一旦你在全图 DCT 里把高频系数砍掉，<strong>边缘周围的波纹就会顺着余弦波一路蔓延，把远处干干净净的蓝天也染上一圈圈水波纹（振铃伪影）！</strong></p>
<p data-block-id="ch8-5-jp2-idea">而第 7.4–7.5 节学过的<strong>二维离散小波变换（2D DWT）天生是“只管一小片局部”的伸缩探针</strong>：完全不用切 $8 \times 8$ 方块，直接把整幅照片放进去做 3 到 5 级田字格分解——平缓天空处的细节系数在原地自动躺平为 $0$，而电线杆和衣领激发的大系数也被小波探针牢牢锁在边缘原地，绝不往外乱跑！这就是 2000 年问世的下一代国际标准 <strong>JPEG 2000</strong>（广泛用于数字电影院线 DCP 母版、卫星遥感与医院 PACS 医学影像库）的核心底气。</p>

${cf('ch8-5-prog-fig','ch8-5-progressive-and-blocking','全图小波图像编码的两大看家本领：上排对比弱网加载体验——传统按行传输收到 12% 数据时只看得到顶上一窄条天空，而小波先传左上角顶层缩略图（仅传 1.5% 数据就能看清整张建筑照片构图，随后细节一层层变清晰）；下排对比约 45:1 极限压缩下的摄影师面部放大——8×8 分块 DCT 裂成生硬方格，全图小波则柔和自然且 PSNR 高出逾 2.2 dB')}

<h2 data-block-id="ch8-5-deadzone">2. 零点门口放宽一倍的“死区量化”与渐进传输</h2>
<p data-block-id="ch8-5-deadzone-text">整张图做完多级小波分解后，左上角那张迷你缩略图 <code>LL</code> 只占全图像素数的几十分之一，剩下九成多全是围绕 $0$ 微微晃动的各级细节子带（<code>LH, HL, HH</code>）。小波编码器给不同层级的子带 $b$ 定一个量化步长 $\Delta_b$，做一步向零取整的<strong>中心死区量化（Dead-Zone Quantization）</strong>：</p>
${formula('ch8-5-deadzone-eq',H`q_b(u,v) = \operatorname{sgn}\!\big[c_b(u,v)\big]\cdot\left\lfloor\frac{|c_b(u,v)|}{\Delta_b}\right\rfloor`,'向下取整 ⌊·⌋ 让 (−Δ_b, +Δ_b) 整个区间统统归零——零点门口的静音区宽度达到 2Δ_b（是普通档位宽度的两倍），能把背景里不痛不痒的微弱毛刺剃得干干净净！')}
<p data-block-id="ch8-5-progressive">接着编码器不再一格格发完拉倒，而是把量化后的整数小波系数<strong>从最高位平面（先发最大的主干轮廓）往最低位平面（后补细枝末节）一层层送进算术编码器</strong>。对照上方实测图，这套设计一下子解决了传统分块 JPEG 的三大痛点：</p>
<ul data-block-id="ch8-5-advantages">
  <li><strong>彻底告别马赛克方格</strong>：全程没切过一刀 $8 \times 8$ 网格，就算压到只剩 $2.3\%$ 非零系数的极限低码率（上图下排右），画面也只是像没戴眼镜一样柔和变模糊，绝不会裂出方格接缝；</li>
  <li><strong>按屏幕大小只解前几层</strong>：在手机小屏幕上预览一张一亿像素的巨幅卫星地图或病理切片时，根本不用解压全图，只读出前两层小波缩略子带就能秒开高清小图；</li>
  <li><strong>先出全貌、再变清晰的渐进加载</strong>：如上图上排所示，哪怕只传了 $1.5\%$ 的头几包数据，收信端拿顶层缩略图一还原就已经看清整栋大楼长什么样了；继续往下收数据，窗框和砖缝便一层层浮现出来，随时按暂停都能拿到当前流量下最清晰的一张整图！</li>
</ul>
<p data-block-id="ch8-5-lab-lead">马上在下方公平对决台里眼见为实——我们强制让 <strong><code>8×8</code> 分块 DCT 与全图 3 级 <code>db2</code> 小波保留完全相同比例的非零系数</strong>，把滑块拉到 $2\% \sim 5\%$ 的极限瘦身区一决高下：</p>
`)+lab('jpeg-vs-wavelet-lab','公平同稀疏度对决：8×8 分块 DCT 压缩 vs. 全图多级小波压缩','拖动“全图保留非零变换系数占比”滑块（推荐重点观察 2%–6% 的高倍率压缩区），直观对比左图 8×8 分块 DCT 浮现的棋盘马赛克块效应，与右图全图 3 级小波平滑自然的边缘过渡及 PSNR 领先优势。')+reading(H`
${disclosure('扩展阅读：同一套架构既能有损又能 100% 无损——JPEG 2000 的整数提升小波妙招','<p>传统 JPEG 标准要想存无损图，只能扔掉 DCT 另起炉灶写一套完全不同的预测编码器，因为余弦乘法满是带小数点的无理数，四舍五入必然丢精度。而 JPEG 2000 用了一招极巧的<strong>“提升方案（Lifting Scheme）”</strong>，把小波滤波拆成奇偶像素交替做加减预测与更新：需要高倍有损压缩时用光滑的 <code>9/7</code> 浮点小波；需要医院 CT 片 <strong>100% 逐比特无损归档</strong>时，只需切换成只含整数加减和移位取整的 <code>5/3</code> 整数可逆小波，同一套代码从无损到有损无缝通吃！</p>','ch8-5-lifting-ext')}
${reviewHeading('b-ch8-5-review')}
${quiz('ch8-5-quiz','当压缩比高达 45:1（每像素不足 0.2 bit）时，基于全图离散小波变换的压缩（如 JPEG 2000）相比传统 8×8 分块 DCT 压缩（JPEG）最突出的视觉优势是什么？',['在 45:1 压缩下小波依然能 100% 无损保留每一根发丝','免除了人工 8×8 硬切块造成的马赛克方格接缝，高倍压缩下退化柔和自然，并天生支持由粗到细的渐进预览','小波压缩省去了后续的算术或霍夫曼熵编码环节'],1,'全图小波不在空间网格上切互不重叠的小方块，平滑小波基局部自然衰减，因此极低码率下不会裂出 8×8 方块台阶，同时多级田字格结构天生提供多分辨率渐进加载体验。')}
`));

cp('8','6','watermarking','数字图像水印：空间域与变换域攻防','一眼看见的半透明角标 · 藏在像素最低位的脆弱封条 · 藏进 DCT 中低频骨架的不死水印',reading(H`
<p data-block-id="ch8-6-hook">在本章前五节里，我们变着法子把人眼看不出来的多余数据往外挤；来到全章收官一节，我们把脑筋倒过来转——<strong>既然照片里藏着那么多肉眼察觉不到的细微余量，我们能不能趁机往里面悄悄塞进一枚版权徽标或防伪暗记（数字图像水印 Digital Watermarking），并且提前算准它在被人另存为 JPG、加噪转发之后还能不能活着取出来？</strong></p>

<h2 data-block-id="ch8-6-visible-lsb">1. 明面上的半透明角标 vs. 像素最低位（LSB）里的“一碰就碎”水印</h2>
<p data-block-id="ch8-6-visible-text">最直白的一种水印大家天天在视频网站和图库样张上见到——<strong>可见水印</strong>：直接用第 3-1.5 节学过的线性混合公式，把台标或版权字样 $w(x,y)$ 按半透明度 $\alpha$（常取 $0.15 \sim 0.3$）淡淡地印在原图 $f(x,y)$ 一角：</p>
${formula('ch8-6-visible-eq',H`f_w(x,y) = (1 - \alpha)\,f(x,y) + \alpha\,w(x,y)`,'优点是一眼就能震慑随手盗图，缺点是毕竟遮挡并改变了原画面的局部观感。')}
<p data-block-id="ch8-6-lsb-text">如果摄影师希望发表出来的作品干干净净、肉眼凑再近也看不出半点异样，就得做<strong>不可见水印</strong>。在空间像素上最容易想到的入门招数，叫<strong>最低有效位替换（Least Significant Bit, LSB）</strong>：回想 8.3 节拆出来的 8 张位平面，管个位奇偶的第 0 位（LSB）权重只有区区 $1$ 个灰阶！哪怕我们把整张照片每个像素原本的个位数奇偶全擦掉，换成我们自己的二值防伪徽标（<code>0</code> 或 <code>1</code>），每个像素的亮度最多也就变了 $\pm 1$（$\operatorname{PSNR}$ 高达 $48 \sim 51\text{ dB}$），神仙肉眼也瞧不出半点破绽！</p>
<p data-block-id="ch8-6-lsb-fragile">可只要拿刚刚学过的 8.4 节 JPEG 压缩眼光一照，LSB 水印的死穴一秒钟就露了底：<strong>像素个位那 $\pm 1$ 的小零头，恰恰处在心理视觉冗余的最底层——正是所有有损压缩器和轻微噪声第一个动手扫荡的“零钱尾数”！</strong>别人只要把这张带 LSB 水印的照片顺手用微信原图转发或另存为质量 75 的普通 <code>.jpg</code>，画质看起来依然高清漂亮，可重算回来的整数像素个位奇偶早就翻了个底朝天，取出来的水印当场碎成一摊麻点！这种娇气的脾气叫<strong>脆弱水印（Fragile Watermarking）</strong>——它虽然防不住盗版压缩，却特别适合当行车记录仪或电子票据的<strong>“防涂改封条”</strong>（谁要是拿修图笔偷偷抹改了车牌，那一块的水印封条立刻碎裂报警！）。</p>

<h2 data-block-id="ch8-6-robust-dct">2. 变换域鲁棒水印：反直觉的保命法则——“大大方方藏进最重要的系数里！”</h2>
<p data-block-id="ch8-6-cox-idea">那要是我们想做一枚真正抓盗版的<strong>鲁棒水印（Robust Watermarking）</strong>——就算盗图者把图片压成了 JPG、加了轻微噪点到处转发，我们照样能铁证如山把版权徽标完好无损地掏出来，究竟该把水印藏在哪儿？</p>
<p data-block-id="ch8-6-cox-rule">初学者十有八九会猜：“藏进 DCT 右下角最高频的格子里呗，改高频人眼看不出来！”——<strong>这恰恰掉进了同一个陷阱：右下角高频正是 JPEG 量化表除数上百、一刀砍成 0 的重灾区，藏那儿等于自投罗网！</strong>Cox 等学者提出的扩频水印理论给出了那条看似反直觉、实则一针见血的黄金铁律：<strong>要想让水印在有损压缩下活下来，必须把水印嵌进 DCT 或小波域能量较强的中低频“视觉骨干系数”里！</strong></p>

${cf('ch8-6-wm-fig','ch8-6-watermark-lsb-vs-dct','真实摄影师照片上的水印攻防实测：把同一枚“DIP”二值徽标分别藏进像素最低位 LSB 与每个 8×8 块的 DCT 中低频系数对里（嵌入后两张图肉眼均完美无瑕）；仅经历一次最普通的 JPEG 质量 75 保存后，LSB 提取徽标当场碎成雪花（位准确率跌到 52.1%，跟瞎猜抛硬币一样），而 DCT 中低频水印以 99.6% 的准确率清晰生还')}

<p data-block-id="ch8-6-cox-why">对照上图想想这一招有多高明：第一，在每个 $8 \times 8$ 小块里挑一对量化除数很小（比如 $Q$ 只有 12 和 13）的对称中低频系数 $T(1,2)$ 与 $T(2,1)$，轻轻把它们拨出一丁点正负大小差（想存比特 <code>1</code> 就让前者比后者大 $\delta$，想存比特 <code>0</code> 就反过来）：</p>
${formula('ch8-6-cox-eq',H`c'_i = c_i\,(1 + \alpha\,\omega_i)\qquad\text{或盲调制块内中低频对}\quad T'(1,2) - T'(2,1) \gtrless \pm\delta`,'左式为经典的全局前 K 大骨干系数扩频调制；右式为无需原图即可盲提取的块内对称中低频系数对大小关系调制。')}
<p data-block-id="ch8-6-cox-why2">这一丁点变换域改动经过逆变换平摊到全块 64 个像素上，每点亮度只起伏两三级，肉眼照样看不出；第二，中低频是撑起整张照片眉眼轮廓的脊梁骨，JPEG 量化表对它们百般呵护，常规压缩根本伤不到它们的大小关系——<strong>盗图者要是发狠想用暴力模糊或超低画质把这批中低频系数里的水印彻底抹平，整张照片自己也就糊成一团废片，彻底没了盗用价值！</strong>检测时把取出的徽标向量 $\hat{\mathbf{w}}$（取 $+1/-1$）跟原徽标 $\mathbf{w}$ 算一个<strong>归一化相关度 $\mathrm{NC}$</strong> 即可客观验明正身：</p>
${formula('ch8-6-nc-eq',H`\mathrm{NC}(\mathbf{w},\hat{\mathbf{w}}) = \frac{\sum_i w_i\,\hat{w}_i}{\sqrt{\sum_i w_i^2}\sqrt{\sum_i \hat{w}_i^2}} \in [-1,\, 1]`,'完美无损取出时 NC = 1；彻底碎成随机雪花时正负抵消 NC ≈ 0（二值位准确率跌回 50%）。')}
<p data-block-id="ch8-6-lab-lead">现在就到下方水印攻防实验台亲手做一次裁判：攻击强度在 <code>0</code> 时两枚 <code>DIP</code> 徽标都能 100% 取出；轻轻把 JPEG 压缩或高斯噪声滑块往右推一格，亲眼见证 LSB 瞬间粉身碎骨、而 DCT 中低频水印岿然不动：</p>
`)+lab('watermark-robustness-lab','空间域 LSB 脆弱水印 vs. DCT 中低频鲁棒水印的抗压缩/抗噪攻防台','先在攻击强度 = 0 时确认两幅含水印照片肉眼无损且均能 100% 取出 DIP 徽标；随后向右推动攻击滑块施加 JPEG 量化压缩或高斯噪声，对比下方两枚提取徽标的清晰度、位准确率与相关系数 NC。')+reading(H`
${disclosure('扩展阅读：提取水印时手头需不需要原图对照？——非盲水印与盲水印','<p>按抓盗版验真时手头需不需要翻出“没加过水印的原始底图”，水印系统分两大派：如果检测时必须拿原始底图做相减才能把微弱扩频序列抠出来，叫<strong>非盲（私有）水印</strong>，抗攻击力极强但摄影师得把每张底片锁进保险柜留底；如果像上方实验那样利用块内两个对称系数的相对大小关系藏信息，检测时<strong>根本不用原图、光凭网上抓来的一张待测图片和密钥就能直接掏出徽标</strong>，则叫<strong>盲（公开）水印</strong>，在全网自动化版权巡检中用得最广。</p>','ch8-6-blind-ext')}
${codeExample('ch8-6-code', {
  title: '实测空间最低位 LSB 隐形水印嵌入与一次 JPEG 保存后的损毁（MATLAB / Python）',
  matlab: {
    filename: 'ch8_6_lsb_fragile_demo.m',
    key: H`I = imread('cameraman.tif');                 % 256×256 uint8 宿主照片
I_lsb = bitset(I, 1, W_bw);                  % 把二值水印写入最低位 LSB (PSNR ≈ 51 dB)
W_ok  = bitget(I_lsb, 1);                    % 未压缩传输时 100% 原样取出
imwrite(I_lsb, 'temp_q75.jpg', 'Quality', 75);
W_broken = bitget(imread('temp_q75.jpg'), 1); % 仅经一次 JPEG 75 保存，LSB 水印即碎成乱麻`,
    full: H`clear; close all;
I = imread('cameraman.tif');
[H, W] = size(I);

% 构造一枚简单的棋盘方块二值水印掩膜 W_bw (0 或 1)
[X, Y] = meshgrid(1:W, 1:H);
W_bw = uint8(( abs(X - W/2) < 55 & abs(Y - H/2) < 28 ));

I_lsb = bitset(I, 1, W_bw);
psnr_embed = 10 * log10(255^2 / mean((double(I(:)) - double(I_lsb(:))).^2));

W_ok = bitget(I_lsb, 1);
tmp = [tempname, '.jpg'];
imwrite(I_lsb, tmp, 'Quality', 75);
I_jpg = imread(tmp);
delete(tmp);
W_broken = bitget(I_jpg, 1);

fprintf('LSB 嵌入后 PSNR = %.1f dB | 无损提取准确率 = %.1f%% | JPEG Q=75 后准确率 = %.1f%%\\n', ...
    psnr_embed, mean(W_ok(:) == W_bw(:)) * 100, mean(W_broken(:) == W_bw(:)) * 100);`
  },
  python: {
    filename: 'ch8_6_lsb_fragile_demo.py',
    env: '依赖 numpy、pillow：pip install numpy pillow',
    key: H`import io
img_lsb = (img & 0xFE) | watermark_bits      # 清空像素最低位并塞入 0/1 水印 (PSNR ≈ 51 dB)
w_ok = img_lsb & 1                           # 无损保存时 100% 精确取出
buf = io.BytesIO(); Image.fromarray(img_lsb).save(buf, format='JPEG', quality=75)
w_broken = np.array(Image.open(io.BytesIO(buf.getvalue()))) & 1 # JPEG Q=75 后碎成雪花`,
    full: H`import io
import numpy as np
from PIL import Image

try:
    img = np.array(Image.open('input.png').convert('L').resize((256, 256)), dtype=np.uint8)
except FileNotFoundError:
    y, x = np.mgrid[0:256, 0:256]
    img = np.clip(60 + 0.5 * x + 40 * np.cos(y / 18.0), 0, 255).astype(np.uint8)

# 构造中央矩形二值水印比特图案 (0 或 1)
yy, xx = np.mgrid[0:256, 0:256]
w_bits = ((np.abs(xx - 128) < 55) & (np.abs(yy - 128) < 30)).astype(np.uint8)

img_lsb = (img & 0xFE) | w_bits
mse = np.mean((img.astype(float) - img_lsb.astype(float)) ** 2)
psnr = 10.0 * np.log10(255.0**2 / max(mse, 1e-12))

w_ok = img_lsb & 1
buf = io.BytesIO()
Image.fromarray(img_lsb).save(buf, format='JPEG', quality=75)
img_jpg = np.array(Image.open(io.BytesIO(buf.getvalue())), dtype=np.uint8)
w_broken = img_jpg & 1

print(f"LSB 嵌入隐蔽性 PSNR = {psnr:.1f} dB")
print(f"无损传输提取准确率 = {np.mean(w_ok == w_bits)*100:.1f}%")
print(f"经历 JPEG Quality=75 保存后提取准确率 = {np.mean(w_broken == w_bits)*100:.1f}%（跌回抛硬币水平！）")`
  }
})}
${reviewHeading('b-ch8-6-review')}
${quiz('ch8-6-quiz','想在摄影作品里嵌入一枚肉眼看不见、但在图片被人另存为常规 JPEG 压缩转发后依然能可靠提取的版权水印，应当把水印藏在什么地方？',['专门藏在 DCT 最高频的右下角系数里，因为人眼对最高频最迟钝','藏在 DCT 或小波域能量显著的中低频视觉重要系数上——普通压缩会保留它们，而暴力抹毁它们也会让照片本身报废','直接替换每个空间像素的最低有效位 LSB'],1,'空间最低位 LSB 与变换域最高频系数都属于心理视觉冗余区，一次常规 JPEG 量化就会将它们优先抹除或打乱；只有把微弱水印绑定在支撑图像骨架的中低频骨干系数上，水印才能与图像的可用画质同生共死。')}
`));
