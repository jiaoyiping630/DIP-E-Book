/* 第 9 章：形态学运算 */
'use strict';

cp('9','0','ch9-intro','形态学运算导读','结构元几何探测 · 二值形态修饰、连通重建与灰度地形处理',reading(H`
<p data-block-id="b-ch9-intro-lead">前面各章处理图像主要依赖数值上的加权求和或频域乘积；然而在工业零件检测、文档分析与生物细胞计数中，我们常常要直接面对<strong>几何形状与拓扑结构</strong>层面的诉求：二值掩膜边缘长了细毛刺想刮干净，目标内部破了小暗孔想补实，画面里散落着十几个连通块想逐一拎出来，或者照片背景一头亮一头暗想先把底光铲平。遇到这些任务，线性平滑只会把清晰的黑白边界抹成模糊灰带，此时就需要换上本章专门研究形状的非线性利器——<strong>数学形态学（Mathematical Morphology）</strong>。</p>
<p data-block-id="b-ch9-intro-idea">形态学的核心思想非常直观：预先定制一把已知形状和大小的小尺子——称为<strong>结构元（Structuring Element）$B$</strong>，拿着它在图像上逐点平移试探，看图像在每个位置“能不能完整装下这把尺子”或者“有没有碰到这把尺子”，由此像搭积木一样组合出功能丰富的几何算子：</p>

<figure data-block-id="b-ch9-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 148" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第9章形态学算子从基础原子到复合修饰、连通迭代与灰度地形的四层递进图">
  <defs>
    <marker id="ch9-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <rect x="14" y="24" width="160" height="100" rx="7" fill="#ffffff" stroke="#cbd6ce" stroke-width="1.5"/>
    <text x="94" y="48" font-size="12.5" font-weight="700" fill="#1c3039">9.1 两大基本原子</text>
    <text x="94" y="70" font-size="11" fill="#35584f">腐蚀 A ⊖ B（内缩除细刺）</text>
    <text x="94" y="88" font-size="11" fill="#35584f">膨胀 A ⊕ B（外扩弥裂缝）</text>
    <text x="94" y="108" font-size="10.2" fill="#6b7c74">前景与背景补集对偶性</text>

    <line x1="174" y1="74" x2="198" y2="74" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch9-arr)"/>

    <rect x="202" y="24" width="168" height="100" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="286" y="48" font-size="12.5" font-weight="700" fill="#176d67">9.2–9.3 开闭与形状匹配</text>
    <text x="286" y="70" font-size="11" fill="#35584f">9.2 开运算 A ∘ B · 闭运算 A ∙ B</text>
    <text x="286" y="88" font-size="11" fill="#35584f">9.3 击中—击不中变换</text>
    <text x="286" y="108" font-size="10.2" fill="#176d67">前景+背景+忽略元锁定图案</text>

    <line x1="370" y1="74" x2="394" y2="74" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch9-arr)"/>

    <rect x="398" y="24" width="164" height="100" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="480" y="48" font-size="12.5" font-weight="700" fill="#176d67">9.4–9.6 连通与测地重建</text>
    <text x="480" y="70" font-size="11" fill="#35584f">9.4 边界 · 连通域 · 单点填孔</text>
    <text x="480" y="88" font-size="10.4" fill="#6b7c74">9.6* 测地膨胀/腐蚀与自动填孔</text>
    <text x="480" y="108" font-size="10.2" fill="#6b7c74">9.5* 凸包、细化粗化与骨架</text>

    <line x1="562" y1="74" x2="586" y2="74" stroke="#176d67" stroke-width="1.8" marker-end="url(#ch9-arr)"/>

    <rect x="590" y="24" width="136" height="100" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="658" y="48" font-size="12.5" font-weight="700" fill="#9c4c27">9.7 灰度三维地形</text>
    <text x="658" y="70" font-size="11" fill="#5e4537">开削亮峰 · 闭填暗谷</text>
    <text x="658" y="88" font-size="11" fill="#5e4537">白顶帽 / 黑底帽匀光</text>
    <text x="658" y="108" font-size="10.2" fill="#9c4c27">无分割直接测颗粒尺度</text>
  </g>
</svg>
<figcaption>第 9 章算子体系：全部高阶几何修饰、连通重建与灰度照明校正，均由“腐蚀”和“膨胀”两个基本原子搭出</figcaption>
</figure>

<h2 data-block-id="b-ch9-intro-logic">从二值像素网格到灰度地形曲面的推演路径</h2>
<p data-block-id="b-ch9-intro-p1">学习本章时千万不要死记一长串集合公式，顺着“解决上一节留下的小遗憾”就能水到渠成地记住每一节：</p>
<p data-block-id="b-ch9-intro-p2"><a href="#morphology">9.1 节</a>先立下<strong>腐蚀</strong>（探针完全装进前景才留中心）与<strong>膨胀</strong>（反射探针擦着一点前景就点亮中心）两块基石。腐蚀虽能刮掉细毛刺和孤立白点，却会让主目标也跟着“瘦一圈”；膨胀虽能堵上窄裂缝和小孔洞，又会让主目标“胖一圈”。于是 <a href="#opening-hitmiss">9.2 节</a>很自然地把两者先后配对：先腐蚀掉毛刺、紧接着用同一结构元膨胀回原尺寸，就是<strong>开运算</strong>；先膨胀填死小暗孔、再腐蚀退回原外轮廓，就是<strong>闭运算</strong>（两者就像拿着圆形刚性抹布在前景内部或背景外部擦拭可触达区域）。<a href="#hit-or-miss">9.3 节</a>则同时约束窗口内的前景与背景邻域，引出能够精准锁定特定局部图案的<strong>击中—击不中变换</strong>。</p>
<p data-block-id="b-ch9-intro-p3">进一步，如果只让种子点每膨胀一步都拿原图（或原图补集）当“围栏”拦回来，就进入了 <a href="#reconstruction">9.4 节</a>的<strong>形态学连通迭代算法</strong>：原图减去腐蚀内核直接给出单像素宽内边界（膨胀减原图给出外边界），而约束在前景内的迭代生长能抽出单个<strong>连通分量</strong>，约束在背景围栏内的迭代生长能完成给定起点的<strong>孔洞填充</strong>（<a href="#skeleton">9.5 节</a>拓展介绍凸包、细化粗化与骨架）；<a href="#geodesic-morphology">9.6 节</a>再将这类“标记图像 + 掩膜图像”双图受限运算统一提炼为<strong>测地膨胀与测地腐蚀（形态学重建）</strong>，一举解决无需人工点种子的全自动多孔填充与贴边残缺目标清理。</p>
<p data-block-id="b-ch9-intro-p4">最后，<a href="#gray-morphology">9.7 节</a>把二值形态学里“窗口一碰到背景 $0$ 就变暗（腐蚀）”、“一碰到前景 $1$ 就点亮（膨胀）”的规则，通过邻域取 $\min$ 与取 $\max$ 自然地推广到灰度形态学：用尺寸大于目标颗粒的结构元做灰度开运算，就能单独估出起伏缓慢的不均匀背景光；从原图里减掉它（<strong>白顶帽变换</strong>；暗目标则用<strong>黑底帽变换</strong>），原本一头亮一头暗的米粒和金属垫片便回到了平坦统一的背景上，为下一章的阈值分割铺平道路。</p>

<h2 data-block-id="b-ch9-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch9-goal-1">掌握结构元平移与反射的概念，能够在二值像素方格网上准确手绘给定结构元（含非中心原点情形）对图形的腐蚀与膨胀结果。</li>
  <li data-block-id="b-ch9-goal-2">深刻理解开运算与闭运算的几何物理意义、对偶关系与幂等性（连续用同一结构元开两次等于开一次），掌握击中—击不中变换的匹配机制。</li>
  <li data-block-id="b-ch9-goal-3">掌握形态学边界提取公式 $\beta(A)=A-(A\ominus B)$，理解基于条件膨胀的连通分量抽取与孔洞填充迭代过程（及填孔采用 4-连通十字核防斜缝泄漏的原因）。</li>
  <li data-block-id="b-ch9-goal-4">理解平坦结构元下灰度腐蚀/膨胀与开/闭运算的三维地形效应，能根据“暗底亮目标”或“亮底暗目标”正确选用白顶帽或黑底帽变换消除不均匀背景照明。</li>
</ul>

<h2 data-block-id="b-ch9-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch9-qp-list">
  <li><strong>腐蚀、膨胀定义与方格手绘</strong>：腐蚀 $A\ominus B = \{z \mid (B)_z \subseteq A\}$，膨胀 $A\oplus B = \{z \mid (\widehat{B})_z \cap A \ne \varnothing\}$（<strong>应能够在二值像素网格上准确手绘给定结构元的腐蚀与膨胀结果</strong>，非对称结构元做膨胀时须先作反射 $\widehat{B}$）；通常直观上有 $A\ominus B \subseteq A \subseteq A\oplus B$，但当结构元比较特殊、原点设在自身区域外面（$0\notin B$）时该式就不成立。<a class="qp-ref" href="#morphology">9.1 节</a></li>
  <li><strong>开闭运算与幂等性</strong>：开运算 $A\circ B = (A\ominus B)\oplus B$（先腐蚀后膨胀，除孤立白噪点、断窄桥、平滑外凸角）；闭运算 $A\bullet B = (A\oplus B)\ominus B$（先膨胀后腐蚀，填小暗孔、接窄裂缝）；两者均具<strong>幂等性</strong>（如 $(A\circ B)\circ B = A\circ B$，即用同一结构元连续重复第二次结果不再改变）。<a class="qp-ref" href="#opening-hitmiss">9.2 节</a></li>
  <li><strong>击中—击不中变换（HMT）</strong>：$A\circledast(B_1,B_2)=(A\ominus B_1)\cap(A^c\ominus B_2)$，同时要求内部匹配前景 $B_1$、外圈匹配背景 $B_2$ 以精准定位特定尺寸与形状；三值模板中 <code>1</code> 为前景、<code>0</code> 为背景、<code>×</code> 为不作限制的忽略位置。<a class="qp-ref" href="#hit-or-miss">9.3 节</a></li>
  <li><strong>边界提取、连通分量与孔洞填充</strong>：形态学内边界为 $\beta(A)=A-(A\ominus B)$，外边界为 $(A\oplus B)-A$；连通分量抽取按 $X_k=(X_{k-1}\oplus B)\cap A$ 迭代至收敛；单种子孔洞填充在补集围栏 $A^c$ 内配合 4-连通十字结构元按 $X_k=(X_{k-1}\oplus B)\cap A^c$ 迭代收敛后再与原图取并集。<a class="qp-ref" href="#reconstruction">9.4 节</a></li>
  <li><strong>测地形态学与全自动填孔</strong>：1 阶测地膨胀 $D_G^{(1)}(F)=(F\oplus B)\cap G$（$F\subseteq G$），1 阶测地腐蚀 $E_G^{(1)}(F)=(F\ominus B)\cup G$（$F\supseteq G$），迭代至稳定即为形态学重建；以四周边框背景为标记 $F$、补集 $I^c$ 为掩膜做膨胀重建后取补集 $H=[R_{I^c}^D(F)]^c$，可全自动填平所有封闭孔洞。<a class="qp-ref" href="#geodesic-morphology">9.6 节</a></li>
  <li><strong>灰度形态学与顶帽背景校正</strong>：采用<strong>平坦结构元</strong>时，灰度腐蚀与膨胀分别退化为邻域<strong>最小值滤波</strong>与<strong>最大值滤波</strong>；灰度开运算削去窄亮峰、闭运算填平窄暗谷；用尺寸大于目标颗粒的结构元做<strong>白顶帽</strong> $f-(f\circ B)$（亮目标）或<strong>黑底帽</strong> $(f\bullet B)-f$（暗目标）可有效消除不均匀背景照明。<a class="qp-ref" href="#gray-morphology">9.7 节</a></li>
</ul>
${callout('b-ch9-intro-note','二值图像前景约定','全章与 MATLAB 保持一致：二值图像中白色像素（数值 1）代表前景集合 A，黑色像素（数值 0）代表背景补集 Aᶜ。')}
`));

cp('9','1','morphology','集合、结构元、腐蚀与膨胀','集合与结构元 · 腐蚀与膨胀定义 · 前景背景对偶性',reading(H`
<p data-block-id="ch9-1-hook">设想我们对一张硬币图像做了阈值分割，得到了黑白二值掩膜：硬币主体是白色前景，但背景里散落着许多单像素白噪点，硬币边缘还长出了细碎的毛刺。怎样只靠局部空间规则把这些孤立白点抹掉？一个非常直观的空间想法是：逐个检查白色像素的邻域——<strong>只要周围紧邻的位置里出现哪怕一个黑色背景像素，就把当前中心像素也改成黑色</strong>。这样一来，孤立白噪点和细毛刺周围全是黑背景，立刻被清除；而硬币内部深处的白像素四周都是同伴，得以安然保留，只是硬币外圈会整齐地“瘦”一圈。这个朴素的空间探测规则，正是<strong>形态学腐蚀（Erosion）</strong>的雏形。</p>
<div class="image-pair">${cf('ch9-1-hook-before','morph-hook-before','处理前：二值分割后的硬币掩膜，背景散落孤立白噪点且边缘带有细小毛刺')}${cf('ch9-1-hook-after','morph-hook-after','处理后（3×3 邻域全包含腐蚀）：孤立噪点与边缘毛刺彻底消失，硬币外圈均匀向内缩窄一圈（亮粉红色标示被剥去的部分）')}</div>

<h2 data-block-id="ch9-1-sets">二值图像的集合语言与结构元</h2>
<p data-block-id="ch9-1-sets-text">数学形态学以<strong>集合论</strong>为工具，专门从几何形状与空间拓扑的角度分析图像结构。对于二值图像，我们把所有前景像素的二维坐标收集成一个集合 $A$：若坐标 $(2,3) \in A$，就代表该位置属于前景（本教材与 MATLAB 统一约定白色 <code>1</code> 为前景、黑色 <code>0</code> 为背景）。常见集合运算与二值逐像素逻辑一一对应：并集 $A \cup C$（逻辑或）合并两处前景，交集 $A \cap C$（逻辑与）保留共同前景，差集 $A - C = A \cap C^c$ 剔除重叠部分，补集 $A^c$（逻辑非）则将前景与背景互换。</p>
<p data-block-id="ch9-1-se-text">为了探测前景的局部几何结构，我们引入一把小巧的“形状探针”，称为<strong>结构元（Structuring Element, SE）</strong>，记作相对偏移集合 $B$。例如一个 $3 \times 3$ 十字形结构元可写成 $B = \{(0,0), (1,0), (-1,0), (0,1), (0,-1)\}$，其中 $(0,0)$ 是<strong>原点</strong>。在阅读结构元网格图时，先建立两项最基本的几何变换：</p>
<ul data-block-id="ch9-1-se-roles">
  <li><strong>平移 $B_z$</strong>：把结构元的原点对齐到图像坐标 $z$，探针覆盖的像素集合就是 $B_z = \{b + z : b \in B\}$。</li>
  <li><strong>反射 $\widehat{B}$</strong>：把所有相对偏移取反，即 $\widehat{B} = \{-b : b \in B\}$，几何上等价于将结构元绕原点旋转 $180^\circ$（十字、圆盘、方块等中心对称结构元反射后与自身相同，非对称结构元则会翻转朝向）。</li>
</ul>
${cf('ch9-1-se-fig','morph-se-examples','几种不同形状的结构元 B 及其绕原点旋转 180° 后的反射结构元 B̂')}
<p data-block-id="ch9-1-se-dontcare-note">读上图时留意三种网格记号：<strong>浅蓝灰涂色格</strong>表示结构元包含的前景像素（<code>1</code>），<strong>空白格</strong>表示背景（<code>0</code>），<strong>实心黑圆点 $\bullet$</strong> 标明结构元的原点位置（原点既可以在中心，也可以设在角落甚至前景之外）；至于个别格子里出现的<strong>叉号 <code>×</code></strong>，代表“被忽略 / 不关心（Don't-care）”的像素位置——这个记号<strong>仅在第 9.3 节“击中—击不中变换”中才会用到</strong>，届时我们再详细解释；目前学习腐蚀、膨胀以及开闭运算时，只需关注涂色的前景像素即可。</p>

<h2 data-block-id="ch9-1-erode-dilate">腐蚀与膨胀的几何定义</h2>
<p data-block-id="ch9-1-def-text">有了平移 $B_z$ 与反射 $\widehat{B}$，形态学最核心的一对基本运算——<strong>腐蚀（Erosion）</strong>与<strong>膨胀（Dilation）</strong>——便可以用极其简洁的集合关系定义：</p>
${formula('b-5e469487dd2c484f',H`A \ominus B = \{z : B_z \subseteq A\},\qquad A \oplus B = \{z : (\widehat{B})_z \cap A \neq \varnothing\} = \{a + b : a \in A,\, b \in B\}`)}
<p data-block-id="ch9-1-def-explain">可以用两种互补的物理画面来记住它们：</p>
<ul data-block-id="ch9-1-def-list">
  <li><strong>腐蚀 $A \ominus B$（“完全装得下才留中心”）</strong>：将结构元原点移到候选位置 $z$，只有当 $B_z$ 的<strong>每一个</strong>前景格子都落在 $A$ 内部时，输出图像才在 $z$ 处保留前景。因此，比结构元更窄的细桥、毛刺和孤立噪点都会因为装不下 $B$ 而消失。</li>
  <li><strong>膨胀 $A \oplus B$（“擦着一点边就点亮中心” / “盖印章取并集”）</strong>：既可以看作将反射后的 $\widehat{B}$ 平移到 $z$、只要与 $A$ 有交集就点亮 $z$；也可以看作把结构元 $B$ 当作印章，在 $A$ 的每一个前景像素上盖一次章再取并集。因此，膨胀会让前景向外扩张，把比结构元更窄的裂缝和小暗孔弥合起来。</li>
</ul>
${cf('b-46a6f9b4c476409b','C9-026-00','哑铃形二值网格经 3×3 方形结构元 B 腐蚀的经典示意图（注：英文原版教材右图存在一处绘制疏漏，详见下方勘误说明）')}
<div class="callout" data-block-id="ch9-1-erratum-note"><strong>教材原图勘误提示：</strong>上方示意图引自英文原版教材，但最右侧的腐蚀结果图实际上画错了宽度——不妨亲自数一数左图 <code>Image I</code> 的格子：哑铃两端矩形宽为 <strong>4 列</strong>、高为 <strong>5 行</strong>，中间细桥高为 3 行；用中心原点的 $3\times 3$ 方形结构元 $B$ 腐蚀时，上下左右各向内剥去 1 列/1 行，两端保留下来的前景应当只有 $4 - 2 = \mathbf{2}$ <strong>个像素宽</strong>（即 $2\times 3$ 矩形，而中间细桥上下各缩 1 行后仍剩 1 行相连，除非细桥本身不足 3 行才断开；原图误把两端画成了 3 列宽并漏掉了 3 行细桥中心行）。动手数格子核对定义，比盲信插图更可靠。</div>
<p data-block-id="ch9-1-lab1-lead">当结构元包含原点 $(0,0)$ 时，腐蚀结果一定是原前景的子集（$A \ominus B \subseteq A$），而膨胀结果一定包含原前景（$A \subseteq A \oplus B$）。先在下方像素网格上逐格核对 $3\times 3$ 十字形与方形结构元的腐蚀和膨胀判定过程：</p>
${lab('morph-step-lab','像素网格上的腐蚀与膨胀逐格判定','切换 3×3 十字形或方形结构元，并排对照原图、腐蚀（红叉标出被剥去像素）与膨胀（暖金加号标出新扩张像素）；点击任意格子查看半透明结构元蒙版 B_z 的包含与相交关系。')}
<p data-block-id="b-ch9-1-morph-lab-lead">掌握局部像素网格的判定规则后，回到完整二值掩膜图像上，切换不同形状与尺寸的结构元，进一步观察腐蚀与膨胀对细引线及主体焊盘边界的影响：</p>
`)+lab('morphology-lab','结构元的形状与尺寸','切换腐蚀与膨胀，观察细引线和主体焊盘边界如何随结构元形状与半径改变。')+reading(H`
<h2 data-block-id="b-2f2fc0f3dfc34482">前景与背景的对偶性</h2>
<p data-block-id="ch9-1-duality-text">仔细观察可以发现：前景向内收缩一圈，从背景的视角看其实就是背景向外扩张了一圈。严格写出补集与反射关系，就得到腐蚀与膨胀的<strong>对偶定理（Duality）</strong>：</p>
${formula('b-44f87f4173724d8d',H`(A \ominus B)^c = A^c \oplus \widehat{B},\qquad (A \oplus B)^c = A^c \ominus \widehat{B}`)}
${cf('b-ch9-duality-fig','morph-duality-schematic','腐蚀与膨胀对偶性图解：对白色前景 A 做腐蚀后再取补集 (A ⊖ B)ᶜ（左），与先取补集得到白色背景 Aᶜ 再以反射结构元 B̂ 做膨胀 Aᶜ ⊕ B̂（右）得到完全一致的区域')}
<p data-block-id="b-58bf2031f80848f2">需要注意，“对偶”描述的是前景与背景在补集意义下的对称性，绝不意味着腐蚀与膨胀互为逆运算——一旦某条细线或噪点在腐蚀时被彻底抹去，信息就已经不可逆地消失，后续无论怎样膨胀都无法让它凭空复原。这也恰恰启发了下一节即将登场的开运算与闭运算。</p>
${codeExample('b-second-morph-core', {
  kind: 'library',
  title: '使用 3×3 十字结构元执行二值腐蚀与膨胀',
  matlab: {
    filename: 'morph_erode_dilate.m',
    key: H`se = strel('arbitrary', [0 1 0; 1 1 1; 0 1 0]);
E = imerode(BW, se);
D = imdilate(BW, se);`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;          % 约定亮像素为前景
se = strel('arbitrary', [0 1 0; 1 1 1; 0 1 0]);
E = imerode(BW, se);
D = imdilate(BW, se);
subplot(1, 3, 1); imshow(BW); title('输入二值掩膜 BW');
subplot(1, 3, 2); imshow(E);  title('腐蚀 BW ⊖ B');
subplot(1, 3, 3); imshow(D);  title('膨胀 BW ⊕ B');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'morph_erode_dilate.py',
    env: '依赖 numpy, scipy, pillow, matplotlib：pip install numpy scipy pillow matplotlib',
    key: H`se = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)
E = binary_erosion(BW, structure=se)
D = binary_dilation(BW, structure=se)`,
    full: H`import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, binary_dilation
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
BW = I > 0.5
se = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)

E = binary_erosion(BW, structure=se)
D = binary_dilation(BW, structure=se)

fig, axes = plt.subplots(1, 3, figsize=(10.5, 3.6))
for ax, img, t in zip(axes, [BW, E, D], ['输入二值掩膜 BW', '腐蚀 BW ⊖ B', '膨胀 BW ⊕ B']):
    ax.imshow(img, cmap='gray')
    ax.set_title(t)
    ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
${reviewHeading('b-ch9-1-review')}
${exercise('ch9-grid-sketch', {
  badge: '网格涂色作图题',
  title: '绘制腐蚀、膨胀的效果',
  prompt: H`
    <p>在下图所示的 $7 \times 7$ 二值像素网格（列坐标 $x=0\dots 6$，行坐标 $y=0\dots 6$）中，前景集合 $A$ 由左侧一个 $3\times 3$ 实心块（$x\in[1,3],\, y\in[2,4]$）与右侧伸出的一条 $2$ 像素宽单行细尾巴（$(4,3), (5,3)$）组成，共 $11$ 个前景格；结构元 $B$ 为以中心 $\bullet$ 为原点的 $3\times 3$ 十字形（上下左右及中心共 $5$ 格）。</p>
    <figure class="reading-figure">
      <svg viewBox="0 0 430 198" style="width:100%;max-width:430px;display:block;margin:8px auto 6px;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="题干给定的7x7前景集合A与3x3十字结构元B">
        <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11">
          <!-- Left: Target foreground set A on 7x7 grid -->
          <text x="112" y="20" text-anchor="middle" font-weight="600" fill="#1c3039">目标前景集合 A（7×7 网格，共 11 格）</text>
          <g transform="translate(42,38)">
            <rect width="140" height="140" fill="#ffffff" stroke="#8c9c94"/>
            <rect x="20" y="40" width="60" height="60" fill="#267b70"/>
            <rect x="80" y="60" width="40" height="20" fill="#267b70"/>
            <g stroke="#b8c4bc" stroke-width="0.8">
              <line x1="20" y1="0" x2="20" y2="140"/><line x1="40" y1="0" x2="40" y2="140"/><line x1="60" y1="0" x2="60" y2="140"/><line x1="80" y1="0" x2="80" y2="140"/><line x1="100" y1="0" x2="100" y2="140"/><line x1="120" y1="0" x2="120" y2="140"/>
              <line x1="0" y1="20" x2="140" y2="20"/><line x1="0" y1="40" x2="140" y2="40"/><line x1="0" y1="60" x2="140" y2="60"/><line x1="0" y1="80" x2="140" y2="80"/><line x1="0" y1="100" x2="140" y2="100"/><line x1="0" y1="120" x2="140" y2="120"/>
            </g>
            <!-- x coordinates 0..6 -->
            <g fill="#586961" font-size="9.5" text-anchor="middle">
              <text x="10" y="-4">0</text><text x="30" y="-4">1</text><text x="50" y="-4">2</text><text x="70" y="-4">3</text><text x="90" y="-4">4</text><text x="110" y="-4">5</text><text x="130" y="-4">6</text>
            </g>
            <!-- y coordinates 0..6 -->
            <g fill="#586961" font-size="9.5" text-anchor="end">
              <text x="-5" y="14">0</text><text x="-5" y="34">1</text><text x="-5" y="54">2</text><text x="-5" y="74">3</text><text x="-5" y="94">4</text><text x="-5" y="114">5</text><text x="-5" y="134">6</text>
            </g>
          </g>
          <!-- Right: 3x3 Cross Structuring Element B -->
          <text x="322" y="20" text-anchor="middle" font-weight="600" fill="#176d67">结构元 B（3×3 十字）</text>
          <g transform="translate(280,62)">
            <rect width="84" height="84" fill="#ffffff" stroke="#8c9c94"/>
            <rect x="28" y="0" width="28" height="84" fill="#bed6d0"/>
            <rect x="0" y="28" width="84" height="28" fill="#bed6d0"/>
            <g stroke="#8c9c94" stroke-width="0.9">
              <line x1="28" y1="0" x2="28" y2="84"/><line x1="56" y1="0" x2="56" y2="84"/>
              <line x1="0" y1="28" x2="84" y2="28"/><line x1="0" y1="56" x2="84" y2="56"/>
            </g>
            <circle cx="42" cy="42" r="4.2" fill="#182825"/>
          </g>
          <text x="322" y="166" text-anchor="middle" fill="#586961" font-size="10">涂色格为 B（共 5 格），• 为原点 (0,0)</text>
        </g>
      </svg>
    </figure>
    <p>试在网格纸上画出<strong>腐蚀结果 $A \ominus B$</strong> 与<strong>膨胀结果 $A \oplus B$</strong>（特别留意连接处的像素 $(3,3)$ 在腐蚀后是否保留！）。</p>
  `,
  answer: H`
    <p><strong>解：</strong>用十字结构元 $B$ 逐格检验包含与相交条件：</p>
    <ul>
      <li><strong>腐蚀 $A \ominus B$（共保留 $2$ 格，剥去 $9$ 格）</strong>：$3\times 3$ 方块中心 $(2,3)$ 的四邻域全部在块内，予以保留；<strong>极易漏算的是右侧衔接点 $(3,3)$</strong>——它的上下左三邻在方块内，右邻 $(4,3)$ 恰好被伸出的细尾巴顶住，因此十字探针在 $(3,3)$ 处 $5$ 格全中，同样保留！其余边界格与细尾巴均因上下或外侧撞上背景而被剥除。</li>
      <li><strong>膨胀 $A \oplus B$（共 $25$ 格，新扩张 $14$ 格）</strong>：在原集合 $11$ 格基础上，方块上、下、左外缘各外扩 $3$ 格，细尾巴上、下各外扩 $2$ 格、右端外扩 $1$ 格 $(6,3)$，合计新增 $3+3+3+2+2+1=14$ 格。</li>
    </ul>
    <figure class="reading-figure">
      <svg viewBox="0 0 580 198" style="width:100%;max-width:580px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="7x7二值网格十字腐蚀与膨胀标准作图解答">
        <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11">
          <!-- Panel 1: A (offset x=22, y=30, cell=20) -->
          <text x="92" y="20" text-anchor="middle" font-weight="600" fill="#1c3039">① 输入前景集合 A（11 格）</text>
          <g transform="translate(22,30)">
            <rect width="140" height="140" fill="#fff" stroke="#9aa8a0"/>
            <rect x="20" y="40" width="60" height="60" fill="#267b70"/>
            <rect x="80" y="60" width="40" height="20" fill="#267b70"/>
            <g stroke="#b8c4bc" stroke-width="0.8">
              <line x1="20" y1="0" x2="20" y2="140"/><line x1="40" y1="0" x2="40" y2="140"/><line x1="60" y1="0" x2="60" y2="140"/><line x1="80" y1="0" x2="80" y2="140"/><line x1="100" y1="0" x2="100" y2="140"/><line x1="120" y1="0" x2="120" y2="140"/>
              <line x1="0" y1="20" x2="140" y2="20"/><line x1="0" y1="40" x2="140" y2="40"/><line x1="0" y1="60" x2="140" y2="60"/><line x1="0" y1="80" x2="140" y2="80"/><line x1="0" y1="100" x2="140" y2="100"/><line x1="0" y1="120" x2="140" y2="120"/>
            </g>
          </g>
          <!-- Panel 2: Erosion A ⊖ B (offset x=220, y=30) -->
          <text x="290" y="20" text-anchor="middle" font-weight="600" fill="#176d67">② 腐蚀 A ⊖ B（留 2 格：含 (3,3)）</text>
          <g transform="translate(220,30)">
            <rect width="140" height="140" fill="#fff" stroke="#9aa8a0"/>
            <!-- stripped cells in pale coral -->
            <rect x="20" y="40" width="60" height="60" fill="#fde6df"/>
            <rect x="80" y="60" width="40" height="20" fill="#fde6df"/>
            <!-- surviving 2 cells: (2,3)->x=40,y=60 and (3,3)->x=60,y=60 -->
            <rect x="40" y="60" width="40" height="20" fill="#267b70"/>
            <g stroke="#b8c4bc" stroke-width="0.8">
              <line x1="20" y1="0" x2="20" y2="140"/><line x1="40" y1="0" x2="40" y2="140"/><line x1="60" y1="0" x2="60" y2="140"/><line x1="80" y1="0" x2="80" y2="140"/><line x1="100" y1="0" x2="100" y2="140"/><line x1="120" y1="0" x2="120" y2="140"/>
              <line x1="0" y1="20" x2="140" y2="20"/><line x1="0" y1="40" x2="140" y2="40"/><line x1="0" y1="60" x2="140" y2="60"/><line x1="0" y1="80" x2="140" y2="80"/><line x1="0" y1="100" x2="140" y2="100"/><line x1="0" y1="120" x2="140" y2="120"/>
            </g>
            <g fill="#d95338" font-size="11" text-anchor="middle">
              <text x="30" y="54">×</text><text x="50" y="54">×</text><text x="70" y="54">×</text>
              <text x="30" y="74">×</text><text x="90" y="74">×</text><text x="110" y="74">×</text>
              <text x="30" y="94">×</text><text x="50" y="94">×</text><text x="70" y="94">×</text>
            </g>
          </g>
          <!-- Panel 3: Dilation A ⊕ B (offset x=418, y=30) -->
          <text x="488" y="20" text-anchor="middle" font-weight="600" fill="#8c5419">③ 膨胀 A ⊕ B（共 25 格，外扩 14 格）</text>
          <g transform="translate(418,30)">
            <rect width="140" height="140" fill="#fff" stroke="#9aa8a0"/>
            <!-- newly dilated 14 cells in warm gold -->
            <rect x="20" y="20" width="60" height="20" fill="#fce8a6"/>
            <rect x="20" y="100" width="60" height="20" fill="#fce8a6"/>
            <rect x="0" y="40" width="20" height="60" fill="#fce8a6"/>
            <rect x="80" y="40" width="40" height="20" fill="#fce8a6"/>
            <rect x="80" y="80" width="40" height="20" fill="#fce8a6"/>
            <rect x="120" y="60" width="20" height="20" fill="#fce8a6"/>
            <!-- original 11 cells in deep teal -->
            <rect x="20" y="40" width="60" height="60" fill="#267b70"/>
            <rect x="80" y="60" width="40" height="20" fill="#267b70"/>
            <g stroke="#b8c4bc" stroke-width="0.8">
              <line x1="20" y1="0" x2="20" y2="140"/><line x1="40" y1="0" x2="40" y2="140"/><line x1="60" y1="0" x2="60" y2="140"/><line x1="80" y1="0" x2="80" y2="140"/><line x1="100" y1="0" x2="100" y2="140"/><line x1="120" y1="0" x2="120" y2="140"/>
              <line x1="0" y1="20" x2="140" y2="20"/><line x1="0" y1="40" x2="140" y2="40"/><line x1="0" y1="60" x2="140" y2="60"/><line x1="0" y1="80" x2="140" y2="80"/><line x1="0" y1="100" x2="140" y2="100"/><line x1="0" y1="120" x2="140" y2="120"/>
            </g>
          </g>
          <text x="290" y="188" text-anchor="middle" fill="#5f7068" font-size="10.5">深青格：保留的原前景；粉红 ×：腐蚀剥去格；暖金格：膨胀新增格（点击矢量图可放大查看）</text>
        </g>
      </svg>
      <figcaption>7×7 像素网格在 3×3 十字形结构元下的腐蚀与膨胀标准作图结果</figcaption>
    </figure>
  `
})}
`));

cp('9','2','opening-hitmiss','开运算与闭运算','先腐蚀后膨胀与先膨胀后腐蚀 · 抹布擦窗几何直觉 · 对偶性与幂等性',reading(H`
<p data-block-id="ch9-2-hook">单独使用腐蚀或膨胀清理二值掩膜时，往往会顾此失彼：腐蚀在抹去噪点与细毛刺的同时会让主目标向内缩窄一圈，膨胀在填平暗孔与窄缝的同时又会让主目标向外肥大一圈。使用<strong>同一个结构元 $B$</strong> 将腐蚀与膨胀先后串联，便构成了既能修饰局部形态、又能保持主体原有尺度的两项核心复合运算——<strong>开运算</strong>与<strong>闭运算</strong>。</p>

<h2 data-block-id="ch9-2-open-close">1. 开运算：先腐蚀、后膨胀</h2>
<p data-block-id="b-fc62d562894544a1">对含有细引线或背景散落白噪点的掩膜先做一次腐蚀 $A \ominus B$，装不下结构元 $B$ 的细线与孤立噪点会彻底消失，但大焊盘或硬币主体也随之“瘦”了一圈；紧接着<strong>用同一个结构元 $B$ 再做一次膨胀</strong>，已经彻底抹除的细线没有留下任何种子，膨胀时不会无中生有，而保留下来的主体核心向外扩张相同宽度后，恰好恢复原有的外轮廓尺寸。这种“先腐蚀、后膨胀”的运算称为<strong>开运算（Opening）</strong>，记作 $A \circ B$：</p>
${formula('b-f51fe519c89344e5',H`A \circ B = (A \ominus B) \oplus B = \bigcup \{B_z : B_z \subseteq A\}`)}
<div class="image-triple">${cf('ch9-2-open-1','open-step-raw','① 芯片引线掩膜原图 A（含细引线与中心大焊盘）')}${cf('ch9-2-open-2','open-step-erode','② 第一步先腐蚀 A ⊖ B：细引线彻底消失，但大焊盘与外引脚同步缩水')}${cf('ch9-2-open-3','open-step-dilate','③ 第二步再膨胀 (A ⊖ B) ⊕ B：细引线不再恢复，焊盘与引脚还原至原尺寸')}</div>
<p data-block-id="b-cb0490559cb14e2f">把圆形结构元 $B$ 想象成一块<strong>圆盘形的刚性抹布</strong>，开运算的几何含义就像<strong>在前景 $A$ 内部“擦窗户”</strong>：规定抹布绝不能越出前景边界（必须满足 $B_z \subseteq A$），在前景内部到处涂抹，所有能被抹布擦到的像素并集就是 $A \circ B$。抹布塞不进去的<strong>尖锐外凸角、细窄连接桥、窄毛刺和孤立白噪点</strong>都擦不到，因此全部被削平、断开或抹除（恒满足收缩性 $A \circ B \subseteq A$）：</p>
${lab('opening-wipe-lab','开运算几何直觉：在前景内部“擦窗户”','移动或拖动圆形抹布涂抹前景 A 内部，观察尖角、细连接桥、窄毛刺与孤立白点为何无法被擦到。')}

<h2 data-block-id="ch9-2-closing-sub">2. 闭运算：先膨胀、后腐蚀</h2>
<p data-block-id="b-ch9-2-close-lead">反过来，当目标内部布满细小暗孔洞、或者边界存在狭窄断裂缝隙时，可以先做一次膨胀 $A \oplus B$ 将内部暗孔与窄缝弥合填实，再用<strong>同一个结构元 $B$ 做一次腐蚀</strong>把向外肥大的外轮廓收回到原有大小。这种“先膨胀、后腐蚀”的运算称为<strong>闭运算（Closing）</strong>，记作 $A \bullet B$（由前景与背景的对偶定理，它等价于对背景补集 $A^c$ 做开运算后再取补集）：</p>
${formula('b-ch9-2-close-formula',H`A \bullet B = (A \oplus B) \ominus B = \bigl[(A^c) \circ \widehat{B}\bigr]^c`)}
<div class="image-triple">${cf('ch9-2-close-1','close-step-raw','① 含大量内部暗孔洞的目标原图 A')}${cf('ch9-2-close-2','close-step-dilate','② 第一步先膨胀 A ⊕ B：内部暗孔洞被填平，但目标整体明显向外肥大')}${cf('ch9-2-close-3','close-step-erode','③ 第二步再腐蚀 (A ⊕ B) ⊖ B：孔洞保持闭合，外边界退回原有大小')}</div>
<p data-block-id="b-ch9-2-close-wipe">同样借用刚性圆盘抹布的直觉，闭运算相当于拿同一块抹布在<strong>背景 $A^c$</strong> 里到处涂抹（绝不碰到前景障碍物 $A$），最后对涂过色的背景<strong>取一次补集</strong>：宽敞的外部背景和宽凹湾都能被抹布擦到，取补后仍是黑背景；唯独前景身上的<strong>窄 V 形凹槽、两物体间的窄缝以及内部小暗孔</strong>因为抹布挤不进去而“擦不到”，取补集后便全部并入白色前景、被严丝合缝地填平（恒满足扩张性 $A \subseteq A \bullet B$）：</p>
${lab('closing-wipe-lab','闭运算几何直觉：在背景中涂抹并实时取补集','在左图背景 Aᶜ 中拖动抹布涂抹，同步观察右图取补集后窄 V 形凹槽、窄缝与内部小孔如何被保留填平。')}

<h2 data-block-id="ch9-2-idemp-sub">3. 幂等性与开闭串联清理</h2>
<p data-block-id="b-373dbc21694e42c7">开运算与闭运算都满足<strong>幂等性（Idempotency）</strong>：$(A \circ B) \circ B = A \circ B$，$(A \bullet B) \bullet B = A \bullet B$——窗户已经被这块半径为 $r$ 的抹布彻底擦过一遍后，拿同一块抹布再擦第二遍不会产生任何新变化。在实际二值掩膜清理中，常将“先开运算去除背景孤立白噪点、再闭运算填补目标内部小暗孔”串联使用：</p>
${cf('b-6a769fb286754ccb','C9-047-00','二值硬币掩膜的形态学组合清理对照：左图含散落噪点与内部小孔洞，右图经先开后闭串联滤波后恢复干净完整圆盘')}
${quiz('morph-idempotent','开运算的幂等性 (A∘B)∘B = A∘B 表示什么含义？',['一次开运算不会改变原图像','用同一个结构元连续做两次开运算，第二次结果与第一次完全相同','先做开运算再做闭运算一定能恢复原图'],1,'幂等性说明第一次开运算得到的形状已经处处能容纳结构元 B，因此用同一个 B 再做开运算不会产生新的变化；但这既不代表 A∘B = A，也不代表开闭互为逆运算。')}
`));

cp('9','3','hit-or-miss','击中—击不中变换','腐蚀形状匹配直觉 · 前景与背景双层约束 · 忽略元（×）容差优化',reading(H`
<p data-block-id="b-dbf7ca4addfa45e9">在一幅包含多种几何图形或大量印刷文字的二值图像中，怎样自动找出某个特定形状（例如找出画面中的圆盘、方块，或是文档中所有的字母 <code>o</code>）？<strong>击中—击不中变换（Hit-or-Miss Transform, HMT）</strong>正是形态学用做形状检测的基础工具。</p>

<h2 data-block-id="b-ch9-3-erode-shape">用腐蚀检测形状</h2>
<p data-block-id="b-ch9-3-erode-shape-p1">先换一个角度审视 9.1 节学过的<strong>腐蚀运算 $A \ominus B = \{z : B_z \subseteq A\}$</strong>：腐蚀要求结构元 $B$ 平移到位置 $z$ 后必须<strong>完整落入前景集合 $A$ 内部</strong>，输出图像才会在原点 $z$ 处保留亮点 <code>1</code>。这意味着——如果我们直接<strong>把待寻找的目标图案本身制作为结构元模板 $B$</strong>（原点设在图案中心），拿着它滑过整幅图像 $A$，那么腐蚀天然就充当了一台<strong>“前景形状匹配器”</strong>！</p>
<p data-block-id="b-ch9-3-erode-shape-p2">观察下方两组直观算例：左例图像 $A$ 中有一根细竖条和一枚实心白圆盘，用同尺寸的实心圆盘结构元 $B$ 对 $A$ 做腐蚀时，细竖条太窄、无论如何装不下圆盘 $B$ 而被彻底抹空，唯独当圆盘 $B$ 的中心精准对齐图中圆盘中心时满足 $B_z \subseteq A$，腐蚀结果 $A \ominus B$ 恰好在该圆盘正中心留下一颗命中亮点；右例将模板 $B$ 换成实心方块（或更复杂的实心图案），腐蚀结果同样在目标方块中心精准给出命中点：</p>
<figure data-block-id="b-ch9-3-erode-detect-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 680 154" style="width:100%;max-width:670px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="利用腐蚀检测实心圆盘与实心方块的形状匹配示意图">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11.5" text-anchor="middle">
      <!-- Left Group: Detecting a Solid Disk -->
      <text x="166" y="21" font-weight="700" fill="#1c3039">(a) 用实心圆盘模板 B 腐蚀检测圆盘位置</text>
      <rect x="24" y="34" width="92" height="92" rx="4" fill="#121918" stroke="#64756d"/>
      <rect x="42" y="54" width="7" height="54" fill="#f4f7f5"/>
      <circle cx="84" cy="64" r="14" fill="#f4f7f5"/>
      <text x="70" y="143" font-weight="600" fill="#2c3e38">输入图像 A</text>
      <text x="133" y="84" font-size="15" font-weight="700" fill="#35584f">⊖</text>
      <rect x="150" y="56" width="48" height="48" rx="4" fill="#121918" stroke="#64756d"/>
      <circle cx="174" cy="80" r="14" fill="#f4f7f5"/>
      <circle cx="174" cy="80" r="2.6" fill="#e5532d"/>
      <text x="174" y="143" font-weight="600" fill="#176d67">圆盘模板 B</text>
      <text x="213" y="84" font-size="15" font-weight="700" fill="#35584f">=</text>
      <rect x="228" y="34" width="92" height="92" rx="4" fill="#121918" stroke="#64756d"/>
      <circle cx="288" cy="64" r="14" fill="none" stroke="rgba(255,255,255,0.22)" stroke-dasharray="2.5,2.5"/>
      <circle cx="288" cy="64" r="3.2" fill="#facc15"/>
      <text x="274" y="143" font-weight="600" fill="#8c5419">A ⊖ B（中心命中）</text>

      <line x1="340" y1="18" x2="340" y2="142" stroke="#dce4de" stroke-width="1.3"/>

      <!-- Right Group: Detecting a Solid Square -->
      <text x="512" y="21" font-weight="700" fill="#1c3039">(b) 用实心方块模板 B 腐蚀检测方块位置</text>
      <rect x="360" y="34" width="92" height="92" rx="4" fill="#121918" stroke="#64756d"/>
      <rect x="378" y="54" width="7" height="54" fill="#f4f7f5"/>
      <rect x="407" y="49" width="28" height="28" fill="#f4f7f5"/>
      <text x="406" y="143" font-weight="600" fill="#2c3e38">输入图像 A</text>
      <text x="469" y="84" font-size="15" font-weight="700" fill="#35584f">⊖</text>
      <rect x="486" y="56" width="48" height="48" rx="4" fill="#121918" stroke="#64756d"/>
      <rect x="496" y="66" width="28" height="28" fill="#f4f7f5"/>
      <circle cx="510" cy="80" r="2.6" fill="#e5532d"/>
      <text x="510" y="143" font-weight="600" fill="#176d67">方块模板 B</text>
      <text x="549" y="84" font-size="15" font-weight="700" fill="#35584f">=</text>
      <rect x="564" y="34" width="92" height="92" rx="4" fill="#121918" stroke="#64756d"/>
      <rect x="611" y="49" width="28" height="28" fill="none" stroke="rgba(255,255,255,0.22)" stroke-dasharray="2.5,2.5"/>
      <circle cx="625" cy="63" r="3.2" fill="#facc15"/>
      <text x="610" y="143" font-weight="600" fill="#8c5419">A ⊖ B（中心命中）</text>
    </g>
  </svg>
  <figcaption>腐蚀作为前景形状匹配器：比模板窄的细竖条无法容纳模板 B 而被滤除，恰能容纳模板 B 的目标中心输出单像素命中点（橙点为结构元原点）</figcaption>
</figure>

<h2 data-block-id="b-87827e869f9a4f56">背景与前景同样重要</h2>
<p data-block-id="b-c9d80830065848fa">既然腐蚀可以检测图案，那么面对更一般的形状识别任务——例如在下方含两行英文单词 <code>moon  crop</code>、<code>code  tool</code>（不同位置的字母 <code>o</code> 带有 1 个像素的细微边角差异）以及右侧<strong>大片实心五角星</strong>的二值图像中<strong>找出所有的字母 <code>o</code></strong>——直接拿字母 <code>o</code> 的白色圆环作为前景结构元 $B_1$ 去腐蚀图像，会发生什么？不妨先将前景模板 $B_1$ 与图像中几个典型干扰字符及五角星局部的 $9\times 9$ 像素窗口摆在一起逐格对照：</p>
<figure data-block-id="b-ch9-3-fp-windows-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 730 176" style="width:100%;max-width:720px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="前景模板B1与字母p、d、e及实心五角星区域的9x9像素窗口对比示意图">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
      ${(() => {
        const b1Rows = [
          '.........',
          '..#####..',
          '.##...##.',
          '.##...##.',
          '.##...##.',
          '.##...##.',
          '.##...##.',
          '..#####..',
          '.........'
        ];
        const panels = [
          {
            title: '(a) 前景模板 B₁（目标 o）',
            verdict: '22 格白色圆环探针',
            vCol: '#176d67',
            isTpl: true,
            rows: b1Rows
          },
          {
            title: '(b) 字母 p 像素窗口',
            verdict: 'B₁ 全落入白格 → 误检 ✗',
            vCol: '#c83e2b',
            rows: [
              '.........',
              '.######..',
              '.##...##.',
              '.##...##.',
              '.##...##.',
              '.##...##.',
              '.##...##.',
              '.######..',
              '.##......'
            ]
          },
          {
            title: '(c) 字母 d 像素窗口',
            verdict: 'B₁ 全落入白格 → 误检 ✗',
            vCol: '#c83e2b',
            rows: [
              '......##.',
              '..######.',
              '.##...##.',
              '.##...##.',
              '.##...##.',
              '.##...##.',
              '.##...##.',
              '..######.',
              '.........'
            ]
          },
          {
            title: '(d) 字母 e 像素窗口',
            verdict: '右下缺 2 白格 → 未命中',
            vCol: '#54665e',
            rows: [
              '.........',
              '..#####..',
              '.##...##.',
              '.##...##.',
              '.#######.',
              '.##......',
              '.##...##.',
              '..#####..',
              '.........'
            ]
          },
          {
            title: '(e) 实心五角星局部窗口',
            verdict: '中心无孔仍全包 B₁ → 误检 ✗',
            vCol: '#c83e2b',
            rows: [
              '..#####..',
              '.#######.',
              '#########',
              '#########',
              '#########',
              '#########',
              '#########',
              '.#######.',
              '..##.##..'
            ]
          }
        ];
        const cs = 12, gw = 9 * cs;
        return panels.map((p, idx) => {
          const ox = 18 + idx * 142, oy = 30;
          let s = `<text x="${ox + gw / 2}" y="19" font-size="11" font-weight="700" fill="#1c3039">${p.title}</text>`;
          s += `<rect x="${ox}" y="${oy}" width="${gw}" height="${gw}" fill="#141c1a" stroke="#5c6e66" stroke-width="1"/>`;
          for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
              const x = ox + c * cs, y = oy + r * cs;
              const inB1 = b1Rows[r][c] === '#';
              const isFg = p.rows[r][c] === '#';
              let fill = '#182220';
              if (p.isTpl) {
                fill = inB1 ? '#f5f8f6' : '#263330';
              } else if (isFg && inB1) {
                fill = '#f5f8f6';
              } else if (isFg && !inB1) {
                fill = '#ffd4c9'; // extra foreground pixels not constrained by B1
              } else if (!isFg && inB1) {
                fill = '#3b1d22'; // missing required B1 foreground
              }
              s += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${fill}" stroke="#3e4f48" stroke-width="0.6"/>`;
              if (!p.isTpl && inB1 && isFg) {
                s += `<rect x="${x + 1.2}" y="${y + 1.2}" width="${cs - 2.4}" height="${cs - 2.4}" fill="none" stroke="#1f9d73" stroke-width="0.9"/>`;
              }
              if (!p.isTpl && inB1 && !isFg) {
                s += `<text x="${x + cs / 2}" y="${y + cs / 2 + 3.3}" font-size="9.5" font-weight="700" fill="#ff7a85">×</text>`;
              }
            }
          }
          s += `<circle cx="${ox + 4.5 * cs}" cy="${oy + 4.5 * cs}" r="2.2" fill="#e5532d"/>`;
          s += `<text x="${ox + gw / 2}" y="${oy + gw + 17}" font-size="10.5" font-weight="700" fill="${p.vCol}">${p.verdict}</text>`;
          return s;
        }).join('') +
        `<text x="365" y="169" font-size="10.2" fill="#5b6d65">白格（绿框）：与模板 B₁ 重合的前景像素 ｜ 浅粉格：窗口内多出的额外前景像素（仅靠 B₁ 腐蚀无法察觉！） ｜ 红 ×：缺失的 B₁ 前景格</text>`;
      })()}
    </g>
  </svg>
  <figcaption>前景模板 B₁ 与典型错误字符（p、d、e）及实心五角星局部 9×9 像素窗口的逐格对照</figcaption>
</figure>
<p data-block-id="b-ch9-3-bg-matters-p2">观察上面这些局部窗口，最值得注意的是<strong>误检（False Positive）</strong>：在字母 <code>p</code>、字母 <code>d</code> 以及实心五角星区域内部，仅按前景模板 $B_1$ 做腐蚀（$A \ominus B_1$），都会得到命中（<code>True</code>）的结果——也就是说，<strong>只要一个形状能够把 $B_1$ 完全嵌进去（哪怕它比 $B_1$ 大得多、多长出竖笔，甚至中心根本没有暗孔），都会得到 <code>True</code> 的响应</strong>。</p>
<p data-block-id="b-ch9-3-bg-matters-p3">问题出在哪里呢？其实当我们画出一个字母 <code>o</code> 作为模板时，不仅规定了<strong>“笔画经过的地方必须是前景（<code>True</code>）”</strong>，同时还隐含着规定了<strong>“笔画内外紧挨着的地方都必须是背景（<code>False</code>）”</strong>。这说明，<strong>一个特定形状不仅由它的前景像素所定义，同样由紧挨着它的背景像素所界定</strong>。因此，为了正确地检测到目标形状，必须要求<strong>前景和背景同时匹配</strong>：窗口内的前景模板 $B_1$ 必须完整落入前景 $A$（即 $A \ominus B_1$），<strong>同时</strong>紧邻的背景模板 $B_2$（如字母 <code>o</code> 的中心内孔与外围边框）必须完整落入背景补集 $A^c$（即 $A^c \ominus B_2$）。对两步腐蚀结果取交集，就直接引出了<strong>击中—击不中变换（Hit-or-Miss Transform, HMT）</strong>：</p>
${formula('b-0effee4207634091',H`I \circledast B_{1,2} = (A \ominus B_1) \cap (A^c \ominus B_2),\qquad B_1 \cap B_2 = \varnothing`)}
<p data-block-id="b-ch9-book-cde-note">课本中也用三个大小不同的实心图形 $A = C \cup D \cup E$ 直观展示了这一双层筛选机理：若只用目标正方形尺寸的前景核 $B_1$ 腐蚀，更大的实心长方形 $C$ 内部也会整片误检；只有再配合紧贴外围的一圈背景框 $B_2$ 对补集做腐蚀并取交集 $(A\ominus B_1)\cap(A^c\ominus B_2)$，才能唯一锁定尺寸恰好等于 $D$ 的正方形中心：</p>
${cf('ch9-2-hitmiss-fig','hitmiss-example','利用击中—击不中变换在 A = C ∪ D ∪ E 中唯一锁定目标正方形 D 中心的全过程图解')}
<p data-block-id="b-ch9-3-slide-lead">回到字母 <code>o</code> 的检测任务，在下方交互实验中切换匹配策略，既可点击像素或单步推进查看每个滑动位置上半透明前景与背景结构元的覆盖关系，也可自动扫完全图统计命中点：</p>
${lab('hmt-sliding-lab','击中—击不中变换滑动窗口匹配实验','切换“仅前景 B₁”、“仅背景 B₂”、“前景+背景严格匹配”或“带忽略元 × 优化模板”；点击画面任意位置、单步移动或自动扫描全图，观察半透明前景（绿色）与背景（蓝色）结构元在滑动中的匹配与冲突。')}
<h2 data-block-id="b-ch9-3-dontcare-heading">引入忽略元（<code>×</code>）容忍局部字形差异</h2>
<p data-block-id="b-d5661b183f784976">观察上方实验中“前景+背景严格匹配（无忽略元）”的全图扫描结果可以发现一个新问题：加上背景约束后，实心五角星（内部没有黑孔）以及字母 <code>p</code>、<code>d</code>（上或下伸出的竖笔撞上了外框背景 $B_2$）确实被干脆地筛除了；<strong>但两行英文里明明有 6 个字母 <code>o</code>，严丝合缝的互补模板 $(B_1, B_2)$ 却只检出了 2 个与模板像素一模一样的标准 <code>o</code>，其余 4 个边角仅相差 1 个像素的 <code>o</code> 全部被漏检（假阴性）！</strong></p>
<p data-block-id="b-ch9-hmt-dontcare-explain">怎样在保持零误检的同时容忍字形的细微差异？关键就是灵活运用 9.1 节提到过的<strong>忽略元（Don't-care，记作 <code>×</code>）</strong>：在结构元窗口中，并非每个像素都必须非 <code>1</code> 即 <code>0</code>——我们只把圆环最核心的骨架笔画设为前景 $B_1$（白色 <code>1</code>），把中心暗孔以及阻挡 <code>p</code>、<code>d</code> 上下竖笔的外框设为背景 $B_2$（黑色 <code>0</code>），而<strong>把容易出现 1 像素粗细或圆角波动的内外过渡边缘设为忽略元 <code>×</code>（既不放入 $B_1$，也不放入 $B_2$）</strong>。如下方对比图所示（也可在上方实验中切到第 4 项“带忽略元 × 优化模板”亲自扫描验证），优化后的三值结构元将两行共 6 个字母 <code>o</code> 悉数精准检出，同时对其他字母与实心五角星依然保持零误检：</p>
${cf('b-ch9-hmt-dontcare-fig','ch9-2-hmt-dontcare-o','引入忽略元（×）优化结构元前后对比：(a–c) 无忽略元的严格互补模板因 1 像素冲突漏检了 4 个微差字母 o；(d–f) 将内外过渡边缘设为灰色忽略元 × 后，全部 6 个字母 o 均被准确检出且无一误检')}
`));

cp('9','4','reconstruction','边界、连通分量与孔洞填充','形态学边界提取 · 像素网格连通分量抽取 · 洞内种子孔洞填充',reading(H`
<p data-block-id="ch9-3-hook">把基本的腐蚀、膨胀与集合差、集合交组合起来，就能搭建出一系列简洁而严密的二值形态学算法。本节先通过具体网格与人像实例看一步到位的<strong>形态学边界提取</strong>，再回到像素方格图上，循序渐进地拆解<strong>“膨胀 + 取交集”条件迭代公式</strong>如何先提取目标连通分量、再自然迁移到封闭孔洞填充。</p>

<h2 data-block-id="ch9-3-boundary">形态学边界提取</h2>
<p data-block-id="b-25e92af5cf384e8c">第 9.1 节提到，用含原点的结构元 $B$ 腐蚀前景 $A$ 时，深藏在目标内部的像素全部保留，唯独最外圈紧挨着背景的那一层像素被剥除。因此，直接用原集合 $A$ 减去腐蚀后的内核 $A \ominus B$，留下的恰好就是目标的<strong>内部边界</strong>：</p>
${formula('b-02b88d5648944c42',H`\beta(A) = A - (A \ominus B)`)}
<p data-block-id="b-23d470c0cdec496a">下图左半部分在像素网格上展示了这一过程：用 $3 \times 3$ 全 1 方形结构元 $B$ 腐蚀集合 $A$ 后，四周贴边像素及凹口边缘像素被消去得到 $A \ominus B$，再做差集 $A - (A \ominus B)$ 即获得连续的单像素宽闭合内边界（由于采用 8-邻域方形 $B$ 腐蚀，所得边界满足 8-连通单像素厚度；若换用 $5\times 5$ 结构元，则会剥出宽度为 2 像素的粗边界带）。右半部分给出了二值人像剪影提取单像素轮廓的实际效果：</p>
<div class="image-pair">${cf('ch9-3-bound-grid','boundary-grid-example','像素网格上的边界提取过程：原前景 A、3×3 结构元 B、腐蚀结果 A ⊖ B 与差集边界 β(A)')}${cf('ch9-3-bound-portrait','boundary-portrait-example','二值人像剪影原图（左）与经 β(A) = A − (A ⊖ B) 提取出的单像素宽内轮廓（右）')}</div>
<p data-block-id="b-ch9-4-outer-bound">值得注意的是，上式 $A - (A \ominus B)$ 从前景自身剥下最外圈像素，得到的是落在前景一侧的<strong>内边界</strong>；反过来，如果先对目标做一次膨胀使其向外扩张一圈，再减去原前景集合，即 $(A \oplus B) - A$，得到的就是紧贴在目标外围背景中的<strong>外边界（外边缘）</strong>——这正好呼应了 <a href="#pixel-relations">第 2.5 节</a>区分的区域内边界与外边界。</p>

<h2 data-block-id="b-d9d75d171bf84dde">像素网格上的连通分量抽取：每一步“先膨胀、再与原图取交”</h2>
<p data-block-id="b-514b4a46b62449ad">现在来看像素网格上的一个核心问题：假设二值图像 $I$ 中包含若干个互不相连的前景连通分量，我们已经知道其中一个连通分量 $A$ 内部的某一个起始像素坐标，记作单点集合 $X_0$。怎样从 $X_0$ 出发，只靠形态学运算把<strong>整个连通分量 $A$</strong> 一格不落地找出来，同时绝不蔓延到背景或其他连通分量上去？</p>
<p data-block-id="b-8c230d19eb124a01">如果只反复做普通膨胀 $X_{k-1} \oplus B$，涂色区域会一圈圈无休止地向四周背景扩散，最终吞没整张网格。解决之道是在<strong>每一次膨胀之后，立刻与原图像 $I$ 做一次交集运算</strong>，把越出前景边界的像素全部拦回来：</p>
${formula('b-956c7868cb554d6a',H`X_k = (X_{k-1} \oplus B) \cap I,\qquad k = 1, 2, 3, \dots`)}
<p data-block-id="ch9-3-cc-explain">以提取 8-连通分量为例（取 $3\times 3$ 方形结构元 $B$；若提取 4-连通分量则改用十字形 $B$）：第 1 步对单点 $X_0$ 膨胀得到 $3\times 3$ 方块，随即执行 $\cap I$ 删去所有探入背景的越界格，只留下属于前景的像素构成 $X_1$；接着由 $X_1$ 继续“膨胀 $\to$ 与 $I$ 取交集”得到 $X_2, X_3, \dots$，区域便像水流顺着前景管道蔓延一样逐步填满整个连通体；一旦某一步满足 $X_k = X_{k-1}$（不再新增任何像素），迭代自动收敛停机，此时的 $X_k$ 就是完整提取出的连通分量 $A$。在下方交互网格中点击任意前景格指定起始点 $X_0$，逐步对照“上一步 $X_{k-1}$ → 膨胀 $X_{k-1} \oplus B$（红叉标出越界格）→ 与 $I$ 取交集得到 $X_k$”的推进过程：</p>
${lab('cc-grid-lab','像素网格演示：从起始点逐步抽取连通分量','点击左图任意灰蓝前景格选定起点 X₀，逐步观察每一次膨胀如何越界、交集 ∩ I 又如何将其精准拦回。')}
${disclosure('如何自动抽取所有连通分量',H`
<p data-block-id="b-ch9-4-auto-cc-p1">上方的迭代公式 $X_k = (X_{k-1} \oplus B) \cap I$ 需要事先给定连通分量内部的一个起始点 $X_0$。如果一幅二值图像 $I$ 中含有<strong>未知数量个连通分量</strong>，怎样全自动地把所有连通分量逐一抽取并编号？这正是课本第 9 章的一道经典综合题（习题 9.37*），只需在单分量抽取外围套一层“找种子 → 抽出整块并编号 → 从原图抹除”的循环即可实现：</p>
<ol data-block-id="b-ch9-4-auto-cc-steps">
  <li>创建与 $I$ 同尺寸的全零整数标签矩阵 $C$，初始化连通分量计数器 $N_C = 0$；</li>
  <li>在当前图像 $I$ 中扫描寻找<strong>任意一个值为 <code>1</code> 的前景像素 $p$</strong>——若 $I$ 中已不存在值为 <code>1</code> 的像素，说明所有连通分量均已提取完毕，算法终止；</li>
  <li>构造仅在位置 $p$ 处为 <code>1</code> 的单点种子图 $X_0$，按 $X_k = (X_{k-1} \oplus B) \cap I$（8-连通取 $3\times 3$ 全 <code>1</code> 核，4-连通取十字核）迭代至稳定，得到包含 $p$ 的完整连通分量二值掩膜 $R$；</li>
  <li>令计数器加一（$N_C \leftarrow N_C + 1$），将 $N_C \cdot R$ 累加写入标签矩阵 $C$（使该连通分量的全部像素标上序号 $N_C$），再<strong>从当前图像中减去该连通分量</strong>（$I \leftarrow I - R$），跳回第 2 步继续提取下一个连通分量。</li>
</ol>
<p data-block-id="b-ch9-4-auto-cc-lib">在实际工程编程中，上述全自动连通域标注功能已由高效的标准库函数直接提供（底层多采用两遍扫描并查集算法，输出与上述形态学循环完全一致的标签矩阵 <code>L</code>，背景为 <code>0</code>，各连通分量依次编号为 <code>1, 2, ..., n</code>）：</p>
<ul data-block-id="b-ch9-4-auto-cc-funcs">
  <li><strong>MATLAB</strong>：<code>[L, n] = bwlabel(BW, conn)</code>（<code>conn</code> 默认为 <code>8</code>，也可指定为 <code>4</code>；常配合 <code>label2rgb(L)</code> 做随机伪彩色可视化，或结合 <code>bwconncomp</code> 与 <code>regionprops</code> 统计各目标的面积、质心与外接框）；</li>
  <li><strong>Python</strong>：<code>L, n = scipy.ndimage.label(BW, structure=se)</code> 或 <code>L, n = skimage.measure.label(BW, connectivity=2, return_num=True)</code>（OpenCV 中对应 <code>n, L = cv2.connectedComponents(BW)</code>）。</li>
</ul>
`,'b-ch9-4-auto-cc-disc')}

<h2 data-block-id="b-3974856f858f4764">给定洞内起始点的孔洞填充</h2>
<p data-block-id="b-70ff33cfb424416e">掌握了连通分量抽取后，再来看二值图像中的<strong>孔洞填充（Hole Filling）</strong>问题：假设二值图像 $I$ 里有一个由 8-连通前景墙壁围成的封闭<strong>孔洞</strong>，并且已经给定了<strong>位于该孔洞内部的一个起始点 $X_0$</strong>，怎样把这个孔洞填满？</p>
<p data-block-id="b-91c140035f5d49bb">分析这一问题的物理角色：<strong>在这里，起始点 $X_0$ 是一个黑色背景点，我们仍然需要通过膨胀 $X_{k-1} \oplus B$ 让区域一步步向外扩张，但此时阻挡扩张的“围栏”由周围的白色前景墙壁构成</strong>——也就是说，每一次膨胀之后，凡是撞上前景 $I$ 的像素都必须被拦停剔除，只有<strong>没有碰到前景、仍然落在背景区域中</strong>的像素才允许保留。在集合表示中，“不属于前景 $I$ 的背景像素集合”正是原图的<strong>补集 $I^c$</strong>；因此把约束交集写成 $\cap I^c$，并选用 <strong>4-连通十字形结构元 $B$</strong>（防止种子顺着 8-连通前景墙壁的斜对角缝隙漏到墙外），就得到洞内扩张的迭代公式：</p>
${formula('ch9-3-hole-formula',H`X_k = (X_{k-1} \oplus B) \cap I^c,\qquad k = 1, 2, 3, \dots`)}
<p data-block-id="b-8c2f14b351cf49d3">当迭代至 $X_k = X_{k-1}$ 收敛停机时，集合 $X_k$ 就严丝合缝地装满了这个封闭孔洞；最后只需将它与原图前景取并集 $X_k \cup I$，该孔洞便填充完毕。在下方交互网格中点击不同孔洞内部的白格设置起点 $X_0$，逐步验证十字膨胀、撞墙拦截 $\cap I^c$ 与最终并集合成的全过程：</p>
${lab('hole-grid-lab','像素网格演示：给定洞内一点的迭代孔洞填充','点击左侧“8”字环或右侧小环内部的白色洞格设定 X₀，逐步核对十字膨胀、补集拦截 ∩ Iᶜ 与最终并集 Xₖ ∪ I。')}
${codeExample('b-second-fill-core', {
  title: '给定洞内起点的条件膨胀迭代填孔',
  matlab: {
    filename: 'single_hole_fill_demo.m',
    key: H`B = [0 1 0; 1 1 1; 0 1 0];        % 4-连通十字结构元（防斜角泄漏）
X = false(size(BW)); X(r0, c0) = true;
while true
    X_next = imdilate(X, B) & ~BW; % X_k = (X_{k-1} ⊕ B) ∩ I^c
    if isequal(X_next, X), break; end
    X = X_next;
end
BW_filled = X | BW;               % 收敛后与原图取并集 X_k ∪ I`,
    full: H`clear; close all;
BW = false(11, 11);
BW(2, 3:4) = true; BW(3:4, [2 5]) = true; BW(5:6, [3 5]) = true;
BW(7:8, [2 6]) = true; BW(9, 2:5) = true; % 构造含上下双孔的二值网格 I
B = [0 1 0; 1 1 1; 0 1 0];
X = false(size(BW)); X(3, 3) = true;      % 仅给定上孔内部起始点 X_0
while true
    X_next = imdilate(X, B) & ~BW;
    if isequal(X_next, X), break; end
    X = X_next;
end
filled = X | BW;
subplot(1, 3, 1); imshow(BW, 'InitialMagnification', 'fit');     title('原图 I');
subplot(1, 3, 2); imshow(X, 'InitialMagnification', 'fit');      title('收敛洞内集 X_k');
subplot(1, 3, 3); imshow(filled, 'InitialMagnification', 'fit'); title('填孔结果 X_k ∪ I');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'single_hole_fill_demo.py',
    env: '依赖 numpy, scipy, matplotlib：pip install numpy scipy matplotlib',
    key: H`from scipy.ndimage import binary_dilation
B = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)
X = np.zeros_like(BW, dtype=bool); X[r0, c0] = True
while True:
    X_next = binary_dilation(X, structure=B) & (~BW)  # (X_{k-1} ⊕ B) ∩ I^c
    if np.array_equal(X_next, X): break
    X = X_next
BW_filled = X | BW`,
    full: H`import numpy as np
from scipy.ndimage import binary_dilation
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

BW = np.zeros((11, 11), dtype=bool)
BW[1, 2:4] = True; BW[2:4, [1, 4]] = True; BW[4:6, [2, 4]] = True
BW[6:8, [1, 5]] = True; BW[8, 1:5] = True

B = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)
X = np.zeros_like(BW); X[2, 2] = True
while True:
    X_next = binary_dilation(X, structure=B) & (~BW)
    if np.array_equal(X_next, X):
        break
    X = X_next
filled = X | BW

fig, axes = plt.subplots(1, 3, figsize=(9.5, 3.2))
for ax, im, ttl in zip(axes, [BW, X, filled], ['原图 I', '收敛洞内集 X_k', '填孔结果 X_k ∪ I']):
    ax.imshow(im, cmap='gray'); ax.set_title(ttl); ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch9-4-review')}
${quiz('ch9-multi-hole-seed',H`
<p>在下图所示的二值图像 $I$（白色为前景 <code>1</code>，黑色为背景 <code>0</code>）中：左侧连通前景对象内部包含上下两个互不相通的封闭黑孔 $H_1$ 与 $H_2$，右侧还有一个含封闭黑孔 $H_3$ 的独立圆环对象。现以<strong>左侧对象上孔 $H_1$ 内部的红点作为唯一起始集合 $X_0$</strong>，采用 4-连通十字形结构元 $B$ 反复迭代 $X_k = (X_{k-1} \oplus B) \cap I^c$ 直至收敛为 $X_\infty$，最后输出 $X_\infty \cup I$。最终哪些孔洞会被填满为白色前景？</p>
<figure class="reading-figure">
  <svg viewBox="0 0 460 156" style="width:100%;max-width:440px;display:block;margin:8px auto 4px;background:#141c1b;border:1px solid #485b54;border-radius:7px" role="img" aria-label="双孔对象与单孔对象的单点起始孔洞填充测试图">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11.5">
      <ellipse cx="145" cy="78" rx="64" ry="56" fill="#f3f7f5"/>
      <ellipse cx="145" cy="50" rx="26" ry="16" fill="#141c1b"/>
      <ellipse cx="145" cy="106" rx="26" ry="16" fill="#141c1b"/>
      <circle cx="138" cy="50" r="4.2" fill="#ff4d4f" stroke="#ffffff" stroke-width="1.1"/>
      <text x="155" y="54" fill="#ff9c9e" font-weight="700" font-size="11">X₀ (H₁)</text>
      <text x="145" y="110" fill="#a8bab3" text-anchor="middle" font-size="11">H₂</text>
      <circle cx="332" cy="78" r="48" fill="#f3f7f5"/>
      <circle cx="332" cy="78" r="22" fill="#141c1b"/>
      <text x="332" y="82" fill="#a8bab3" text-anchor="middle" font-size="11">H₃</text>
    </g>
  </svg>
</figure>
`,[
  '仅上孔 H₁ 被填满，同一对象内的下孔 H₂ 与右侧对象内的 H₃ 均不会被填上',
  '左侧对象内的 H₁ 与 H₂ 都会被填满，右侧对象内的 H₃ 不会被填上',
  '图中全部三个封闭孔洞 H₁、H₂、H₃ 都会被填满'
],0,H`迭代式 $X_k = (X_{k-1} \oplus B) \cap I^c$ 每次一碰到白色前景墙壁（不属于补集 $I^c$）就会被截断；虽然 $H_1$ 与 $H_2$ 处在同一个白色前景对象内部，但它们之间被白色前景横梁完全隔开，在背景补集 $I^c$ 中属于互不连通的两个独立区域，因此从 $X_0$ 出发的生长只能填满 $H_1$。这也说明单种子填孔无法自动应对未知数量与位置的孔洞——这一局限将在 <a href="#geodesic-morphology">9.6 节</a>通过外边框测地重建彻底解决。`)}
`));

cp('9','5','skeleton','凸包、细化粗化与骨架 *','四向形态学凸包与边界框裁剪 · 细化与对偶粗化 · 草原火骨架与多尺度重建',reading(H`
<p data-block-id="ch9-4-hook">借助前几节建立的腐蚀、开运算与击中—击不中变换，形态学进一步发展出一组经典的二值形状抽象算子：用<strong>凸包（Convex Hull）</strong>填平局部凹湾提取外包络，用互为对偶的<strong>细化（Thinning）与粗化（Thickening）</strong>在不破坏连通拓扑的前提下缩减笔画或扩张影响域，再用<strong>形态学骨架（Skeleton）</strong>提取保留局部厚度信息的中轴表示。</p>

<h2 data-block-id="ch9-4-hull-thin">1. 凸包（Convex Hull）</h2>
<p data-block-id="b-308b77ec2f5a44dd">在欧氏平面中，如果集合 $S$ 内任意两点连成的直线段都完全落在 $S$ 内部，就称 $S$ 为<strong>凸集</strong>（否则称为<strong>非凸集</strong>或<strong>凹集</strong>；两个凸集 $S_1, S_2$ 的交集 $S_1 \cap S_2$ 仍为凸集）。包含任意目标集合 $A$ 的最小凸集称为 $A$ 的<strong>凸包</strong>，直观上就像在目标外围套上一根绷紧的橡皮筋，把所有向内凹陷的海湾拉平（凸包减去原目标 $C(A) - A$ 称为凸缺，常用于识别手势指缝或零件凹槽）：</p>
<figure data-block-id="b-ch9-5-convex-vs-concave-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 640 176" style="width:100%;max-width:630px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="凸集与凹集内两点连线段对比及凸包包络示意图">
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif">
      <!-- Left: Convex Set P1 -->
      <text x="155" y="23" text-anchor="middle" font-size="12" font-weight="700" fill="#176d67">(a) 凸集 P₁：任意两点连线段完全在集合内</text>
      <polygon points="56,94 72,140 156,154 248,118 222,50 132,40" fill="#dcebe6" stroke="#1c3039" stroke-width="1.8"/>
      <line x1="102" y1="102" x2="196" y2="92" stroke="#176d67" stroke-width="2.6"/>
      <circle cx="102" cy="102" r="3.4" fill="#176d67"/>
      <circle cx="196" cy="92" r="3.4" fill="#176d67"/>
      <text x="92" y="120" font-size="12" font-style="italic" font-weight="700" fill="#1c3039">A₁</text>
      <text x="203" y="96" font-size="12" font-style="italic" font-weight="700" fill="#1c3039">B₁</text>

      <line x1="316" y1="20" x2="316" y2="160" stroke="#dce4de" stroke-width="1.2"/>

      <!-- Right: Concave Set P2 + Convex Hull dashed envelope -->
      <text x="480" y="23" text-anchor="middle" font-size="12" font-weight="700" fill="#b45309">(b) 凹集 P₂：存在两点连线段穿出集合外部</text>
      <!-- Convex deficiency bay shaded lightly + dashed convex hull line -->
      <polygon points="454,48 556,78 462,114" fill="#fef3c7" stroke="none"/>
      <line x1="454" y1="48" x2="556" y2="78" stroke="#0369a1" stroke-width="1.7" stroke-dasharray="5,4"/>
      <polygon points="374,88 396,150 546,144 556,78 462,114 454,48" fill="#dcebe6" stroke="#1c3039" stroke-width="1.8"/>
      <!-- Segment A2-B2 crossing outside the notch (intersection at (458,79) and (509,96)) -->
      <line x1="432" y1="70" x2="457" y2="78.6" stroke="#1c3039" stroke-width="2.4"/>
      <line x1="457" y1="78.6" x2="509" y2="96.5" stroke="#dc2626" stroke-width="3.0"/>
      <line x1="509" y1="96.5" x2="534" y2="105" stroke="#1c3039" stroke-width="2.4"/>
      <circle cx="432" cy="70" r="3.4" fill="#1c3039"/>
      <circle cx="534" cy="105" r="3.4" fill="#1c3039"/>
      <text x="418" y="86" font-size="12" font-style="italic" font-weight="700" fill="#1c3039">A₂</text>
      <text x="526" y="123" font-size="12" font-style="italic" font-weight="700" fill="#1c3039">B₂</text>
      <text x="488" y="76" font-size="10.5" font-weight="700" fill="#dc2626">穿出外部段</text>
      <text x="522" y="57" font-size="10.5" font-weight="600" fill="#0369a1">凸包边界</text>
    </g>
  </svg>
  <figcaption>凸集与凹集的几何判定对比：凹集 P₂ 中连接凹口两侧点 A₂、B₂ 的线段有一段落在集合外部（红线段），蓝色虚线补齐凹湾即构成其最小外包凸包</figcaption>
</figure>
<p data-block-id="b-ch9-5-hull-algo">在离散像素网格上，课本给出了一种基于 <a href="#hit-or-miss">9.3 节</a>击中—击不中变换的简单形态学凸包算法：准备如下图所示的左、上、右、下四个朝向的 $3\times 3$ 三值结构元 $B^1, B^2, B^3, B^4$（每个模板仅要求一侧连续 3 格为前景 <code>1</code>、中心原点为背景 <code>0</code>，其余 5 格均为忽略元 <code>×</code>）。对每个方向 $i = 1, 2, 3, 4$ 独立令初值 $X_0^i = A$，反复把命中位置并入集合直至收敛为 $D^i$，再将四个方向的收敛结果取并集：</p>
${formula('b-ch9-5-hull-eq',H`X_k^i = \bigl(X_{k-1}^i \circledast B^i\bigr) \cup X_{k-1}^i\quad (i=1,2,3,4;\; k=1,2,\dots),\qquad C_{\mathrm{raw}}(A) = \bigcup_{i=1}^{4} D^i`)}
<figure data-block-id="b-ch9-5-hull-4se-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 560 198" style="width:100%;max-width:544px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="形态学凸包四个方向结构元B1至B4及其原点填充后的双行对照图">
    <defs>
      <marker id="hull-se-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
        <path d="M1 1L9 5L1 9Z" fill="#267b70"/>
      </marker>
    </defs>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11.5" text-anchor="middle">
      <text x="27" y="44" font-size="11" font-weight="700" fill="#486159">匹配前</text>
      <text x="27" y="59" font-size="10" fill="#647a72">(模板 Bⁱ)</text>
      <text x="27" y="136" font-size="11" font-weight="700" fill="#1b6b4a">填充后</text>
      <text x="27" y="151" font-size="10" fill="#2d7a59">(原点填绿)</text>
      ${[
        ['B¹（左列为 1）', [1,-1,-1, 1,0,-1, 1,-1,-1]],
        ['B²（上行为 1）', [1,1,1, -1,0,-1, -1,-1,-1]],
        ['B³（右列为 1）', [-1,-1,1, -1,0,1, -1,-1,1]],
        ['B⁴（下行为 1）', [-1,-1,-1, -1,0,-1, 1,1,1]]
      ].map(([lbl, g], idx) => {
        const ox = 62 + idx * 124, oy1 = 14, oy2 = 106, cs = 21;
        let cells = '';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const v = g[r * 3 + c], x = ox + c * cs;
            // Row 1: before filling
            const y1 = oy1 + r * cs;
            const fill1 = v === 1 ? '#a7d7c5' : '#ffffff';
            cells += `<rect x="${x}" y="${y1}" width="${cs}" height="${cs}" fill="${fill1}" stroke="#7f9189" stroke-width="0.95"/>`;
            if (v === -1) cells += `<text x="${x + cs/2}" y="${y1 + cs/2 + 4}" fill="#5b6d65" font-size="11.5">×</text>`;
            // Row 2: after filling (origin cell turns bright green!)
            const y2 = oy2 + r * cs;
            const isOrig = (r === 1 && c === 1);
            const fill2 = isOrig ? '#40b883' : (v === 1 ? '#a7d7c5' : '#ffffff');
            const stroke2 = isOrig ? '#166534' : '#7f9189';
            const sw2 = isOrig ? '1.35' : '0.95';
            cells += `<rect x="${x}" y="${y2}" width="${cs}" height="${cs}" fill="${fill2}" stroke="${stroke2}" stroke-width="${sw2}"/>`;
            if (v === -1) cells += `<text x="${x + cs/2}" y="${y2 + cs/2 + 4}" fill="#5b6d65" font-size="11.5">×</text>`;
          }
        }
        const cx = ox + 1.5 * cs;
        cells += `<circle cx="${cx}" cy="${oy1 + 1.5*cs}" r="2.6" fill="#182825"/>`;
        cells += `<line x1="${cx}" y1="${oy1 + 3*cs + 5}" x2="${cx}" y2="${oy2 - 6}" stroke="#267b70" stroke-width="1.6" marker-end="url(#hull-se-arr)"/>`;
        cells += `<circle cx="${cx}" cy="${oy2 + 1.5*cs}" r="2.6" fill="#ffffff"/>`;
        cells += `<text x="${cx}" y="${oy2 + 3*cs + 18}" font-weight="700" fill="#1c3039">${lbl}</text>`;
        return cells;
      }).join('')}
    </g>
  </svg>
  <figcaption>形态学凸包的四个方向结构元 B¹～B⁴（上排）及其命中后将中心原点填为前景的结果（下排深绿圆点格）：每当看到三格连成一排的前景，就在正中空白原点处向外长出一格尖顶</figcaption>
</figure>
<p data-block-id="b-ch9-5-clay-pinch-p">可以把下排每个结构元的动作，联想到捏<strong>软橡皮泥</strong>时的手感：用两根手指贴在橡皮泥表面<strong>相对着向中间挤捏（“撮拢”）、同时顺势往上提</strong>，平缓或凹陷的泥面中央就会鼓起一个尖尖的“小帽子”。这里每个结构元的运算正是同样的效果——只要看到<strong>三个连成一排的前景像素</strong>（且正中间前方的原点还是空白），就在中间向外“撮”出一个尖尖的像素；一轮接一轮反复下去，凹陷的区域便被一层层逐步填平了：</p>
<figure data-block-id="b-ch9-5-clay-pinch-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 656 184" style="width:100%;max-width:642px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="双指挤捏橡皮泥鼓起小尖帽与凸包结构元在凹口逐层填补的类比示意图">
    <defs>
      <marker id="pinch-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
        <path d="M1 1L9 5L1 9Z" fill="#b45309"/>
      </marker>
      <marker id="pinch-garr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M1 1L9 5L1 9Z" fill="#166534"/>
      </marker>
    </defs>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif">
      <!-- Left Panel: Clay pinching -->
      <text x="162" y="23" text-anchor="middle" font-size="12" font-weight="700" fill="#1c3039">(a) 双指相对着“撮”橡皮泥：靠拢上抬鼓起小尖帽</text>
      <!-- Original flat/concave clay dashed surface -->
      <path d="M 42,126 Q 162,134 282,126" fill="none" stroke="#7f9189" stroke-width="1.4" stroke-dasharray="4,3"/>
      <text x="68" y="119" font-size="10" fill="#647a72">挤捏前泥面</text>
      <!-- Pinched clay body with pointed cap -->
      <path d="M 42,126 L 114,126 Q 138,124 148,96 L 162,64 L 176,96 Q 186,124 210,126 L 282,126 L 282,154 Q 162,158 42,154 Z" fill="#a7d7c5" stroke="#1f6f54" stroke-width="1.8" stroke-linejoin="round"/>
      <!-- Highlighted little cap peak -->
      <path d="M 139,112 Q 150,96 162,64 Q 174,96 185,112 Z" fill="#40b883" opacity="0.88"/>
      <!-- Left & right stylized fingertips pressing inward & upward -->
      <g transform="translate(106,104) rotate(-26)">
        <rect x="-32" y="-11" width="44" height="22" rx="11" fill="#fde2c8" stroke="#c2783c" stroke-width="1.5"/>
        <path d="M 2,-7 A 8,8 0 0 1 2,7" fill="none" stroke="#d99b66" stroke-width="1.1"/>
      </g>
      <g transform="translate(218,104) rotate(26)">
        <rect x="-12" y="-11" width="44" height="22" rx="11" fill="#fde2c8" stroke="#c2783c" stroke-width="1.5"/>
        <path d="M -2,-7 A 8,8 0 0 0 -2,7" fill="none" stroke="#d99b66" stroke-width="1.1"/>
      </g>
      <!-- Force arrows: inward + upward -->
      <path d="M 94,124 Q 118,116 138,94" fill="none" stroke="#b45309" stroke-width="2.1" marker-end="url(#pinch-arr)"/>
      <path d="M 230,124 Q 206,116 186,94" fill="none" stroke="#b45309" stroke-width="2.1" marker-end="url(#pinch-arr)"/>
      <text x="162" y="53" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">鼓出“小尖帽”</text>
      <text x="162" y="171" text-anchor="middle" font-size="10.5" fill="#7c4a15">两指一边向中间靠拢、一边向上抬</text>

      <line x1="326" y1="18" x2="326" y2="168" stroke="#dce4de" stroke-width="1.2"/>

      <!-- Right Panel: Pixel grid concave valley filling by pinching 3-in-a-row -->
      <text x="490" y="23" text-anchor="middle" font-size="12" font-weight="700" fill="#1c3039">(b) 像素凹湾：见三连排前景即撮出一格尖尖，逐轮填平</text>
      ${(() => {
        const ox = 413, oy = 38, cs = 22;
        // 7 cols x 5 rows U-shaped concave bay:
        // Original foreground (1): cols 0,1 rows 1..4; cols 5,6 rows 1..4; bottom row 4 cols 2,3,4
        // Round 1 pinched tips (2): (3,3) from bottom 3-in-a-row [4,2..4], (2,2) from left col [1..3,1], (2,4) from right col [1..3,5]
        // Round 2+ subsequent fills (3): (3,2), (3,4), (2,3), (1,2), (1,3), (1,4)
        const grid = [
          [0, 0, 0, 0, 0, 0, 0],
          [1, 1, 3, 3, 3, 1, 1],
          [1, 1, 3, 3, 3, 1, 1],
          [1, 1, 3, 2, 3, 1, 1],
          [1, 1, 4, 4, 4, 1, 1]
        ];
        let s = '';
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 7; c++) {
            const v = grid[r][c], x = ox + c * cs, y = oy + r * cs;
            let fill = '#ffffff', stroke = '#9aaea5', sw = '0.9', dash = '';
            if (v === 1) { fill = '#c3ddd4'; }
            else if (v === 4) { fill = '#8bcbb7'; stroke = '#1f6f54'; sw = '1.35'; }
            else if (v === 2) { fill = '#40b883'; stroke = '#166534'; sw = '1.5'; }
            else if (v === 3) { fill = '#e6f7ef'; stroke = '#52b788'; sw = '1.0'; dash = ' stroke-dasharray="2.5,2"'; }
            s += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`;
            if (v === 2) {
              s += `<text x="${x + cs/2}" y="${y + cs/2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">+1</text>`;
            }
          }
        }
        // Pinch arrows from bottom 3-in-a-row (row 4, cols 2,3,4) into (row 3, col 3)
        const yBase = oy + 4.5 * cs, xL = ox + 2.5 * cs, xM = ox + 3.5 * cs, xR = ox + 4.5 * cs, yTip = oy + 3.72 * cs;
        s += `<path d="M ${xL},${yBase - 4} Q ${xL + 8},${yTip + 4} ${xM - 6},${yTip}" fill="none" stroke="#166534" stroke-width="1.6" marker-end="url(#pinch-garr)"/>`;
        s += `<path d="M ${xR},${yBase - 4} Q ${xR - 8},${yTip + 4} ${xM + 6},${yTip}" fill="none" stroke="#166534" stroke-width="1.6" marker-end="url(#pinch-garr)"/>`;
        // Callout annotations on right
        s += `<text x="${ox - 8}" y="${oy + 4.5 * cs + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1f6f54">三格连排 →</text>`;
        s += `<text x="${ox + 7 * cs + 8}" y="${oy + 3.5 * cs + 3}" text-anchor="start" font-size="10.5" font-weight="700" fill="#166534">← 撮出尖尖 (+1)</text>`;
        s += `<text x="${ox + 7 * cs + 8}" y="${oy + 2.0 * cs + 3}" text-anchor="start" font-size="10" fill="#2d7a59">← 后续轮次填平</text>`;
        return s;
      })()}
      <text x="490" y="171" text-anchor="middle" font-size="10.5" fill="#35584c">由 B⁴ 撮出首格尖顶 (+1)，配合左、右模板逐轮将整个凹口填满</text>
    </g>
  </svg>
  <figcaption>结构元填凹的物理直觉：就像双指相对挤捏软橡皮泥会鼓起“小尖帽”一样，每看到三个连成一排的前景格，结构元就在正中向外撮出一格新前景，层层推进直至填平凹湾</figcaption>
</figure>
<p data-block-id="b-ch9-5-hull-lab-lead">先在下方交互实验中切换 $B^1 \sim B^4$ 四个方向模板，动手观察各个方向如何逐步填补凹湾以及四方向合并后的结果：</p>
${lab('convex-hull-lab','形态学四向迭代凸包与边界框限制实验','切换 B¹～B⁴ 四个方向模板逐步观察击中—击不中填凹过程，对照未裁剪并集 ⋃ Dⁱ 与附加外接框限制后的形态学凸包及欧氏凸包多边形（点击左图格子也可自由增删前景像素测试）。')}
<p data-block-id="b-ch9-5-hull-bbox">观察上方实验的中图 ② 可以发现一个有趣的现象：由于四个模板只沿水平、竖直及 $45^\circ$ 对角线方向补齐凹陷，直接将四个方向合并出的 $C_{\mathrm{raw}}(A) = \bigcup_{i=1}^4 D^i$ 往往会沿 $45^\circ$ 斜角向外多长出一截（图中红色虚线框外侧的浅红格），超出了原图形在横、纵坐标上的最大范围！为了消除这部分过度生长，工程上只需附加一步<strong>外接边界框裁剪限制</strong>（右图 ③）：规定生长出的像素不得越出原集合 $A$ 的最小外接矩形 $[x_{\min}, x_{\max}] \times [y_{\min}, y_{\max}]$，即可获得紧贴蓝色欧氏凸包多边形的离散凸包近似。</p>

<h2 data-block-id="b-ch9-5-thin-thick-h2">2. 细化（Thinning）</h2>
<p data-block-id="b-88e57e6d231e44ac">在手写字符识别、指纹脊线分析与印制电路板走线检测中，常需要像剥洋葱一样从粗笔画四周逐层削去边界像素，将其浓缩为单像素宽的连通细线，这一运算称为<strong>细化（Thinning）</strong>。集合 $A$ 被三值结构元 $B$ 细化记作 $A \otimes B$，直接借助击中—击不中变换定义为“从 $A$ 中减去被模板 $B$ 命中的边界像素”：</p>
${formula('b-ch9-5-thin-eq',H`A \otimes B = A - (A \circledast B) = A \cap (A \circledast B)^c`)}
<p data-block-id="b-ch9-5-thin-seq">实用细化算法使用一组共 8 个依次旋转 $45^\circ$ 的边界判定模板 $\{B\} = \{B^1, B^2, \dots, B^8\}$（如下图所示：分别检查北、西北、西、西南、南、东南、东、东北侧紧邻背景而反侧紧靠前景的边缘点，中心原点必为前景），按顺序循环扫描 $A \otimes \{B\} = \bigl((\dots((A \otimes B^1)\otimes B^2)\dots)\otimes B^8\bigr)$——只要某个边界像素被剥除后<strong>既不切断局部连通性、也不缩短已有单像素细线的端点</strong>，就将其安全删去，一轮轮重复 8 个模板直至整幅图像不再变化（收敛后通常再消去多余对角桥接点转为 m-连通单像素线）：</p>
<figure data-block-id="b-ch9-5-thin-se-svg" data-block-kind="object" class="reading-figure">
  <svg viewBox="0 0 734 188" style="width:100%;max-width:724px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="形态学顺序细化使用的8个旋转3x3三值结构元B1至B8及剥除原点后的双行对照图">
    <defs>
      <marker id="thin-se-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M1 1L9 5L1 9Z" fill="#be185d"/>
      </marker>
    </defs>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11" text-anchor="middle">
      <text x="27" y="42" font-size="10.5" font-weight="700" fill="#486159">匹配前</text>
      <text x="27" y="56" font-size="9.5" fill="#647a72">(模板 Bⁱ)</text>
      <text x="27" y="128" font-size="10.5" font-weight="700" fill="#be185d">细化后</text>
      <text x="27" y="142" font-size="9.5" fill="#9f1239">(原点变白)</text>
      ${[
        ['B¹', [0,0,0, -1,1,-1, 1,1,1]],
        ['B²', [-1,0,0, 1,1,0, 1,1,-1]],
        ['B³', [1,-1,0, 1,1,0, 1,-1,0]],
        ['B⁴', [1,1,-1, 1,1,0, -1,0,0]],
        ['B⁵', [1,1,1, -1,1,-1, 0,0,0]],
        ['B⁶', [-1,1,1, 0,1,1, 0,0,-1]],
        ['B⁷', [0,-1,1, 0,1,1, 0,-1,1]],
        ['B⁸', [0,0,-1, 0,1,1, -1,1,1]]
      ].map(([lbl, g], idx) => {
        const ox = 56 + idx * 84, oy1 = 14, oy2 = 100, cs = 20;
        let cells = '';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const v = g[r * 3 + c], x = ox + c * cs;
            const y1 = oy1 + r * cs;
            const fill1 = v === 1 ? '#a7d7c5' : '#ffffff';
            cells += `<rect x="${x}" y="${y1}" width="${cs}" height="${cs}" fill="${fill1}" stroke="#7f9189" stroke-width="0.9"/>`;
            if (v === -1) cells += `<text x="${x + cs/2}" y="${y1 + cs/2 + 3.8}" fill="#5b6d65" font-size="11">×</text>`;
            const y2 = oy2 + r * cs;
            const isOrig = (r === 1 && c === 1);
            const fill2 = isOrig ? '#ffffff' : (v === 1 ? '#a7d7c5' : '#ffffff');
            cells += `<rect x="${x}" y="${y2}" width="${cs}" height="${cs}" fill="${fill2}" stroke="#7f9189" stroke-width="0.9"/>`;
            if (isOrig) {
              cells += `<rect x="${x + 2}" y="${y2 + 2}" width="${cs - 4}" height="${cs - 4}" fill="none" stroke="#e11d48" stroke-width="1.1" stroke-dasharray="2.2,1.6"/>`;
            } else if (v === -1) {
              cells += `<text x="${x + cs/2}" y="${y2 + cs/2 + 3.8}" fill="#5b6d65" font-size="11">×</text>`;
            }
          }
        }
        const cx = ox + 1.5 * cs;
        cells += `<circle cx="${cx}" cy="${oy1 + 1.5*cs}" r="2.5" fill="#182825"/>`;
        cells += `<line x1="${cx}" y1="${oy1 + 3*cs + 4}" x2="${cx}" y2="${oy2 - 5}" stroke="#be185d" stroke-width="1.4" marker-end="url(#thin-se-arr)"/>`;
        cells += `<circle cx="${cx}" cy="${oy2 + 1.5*cs}" r="2.3" fill="#ffffff" stroke="#be185d" stroke-width="1.1"/>`;
        cells += `<text x="${cx}" y="${oy2 + 3*cs + 16}" font-weight="700" fill="#1c3039">${lbl}</text>`;
        return cells;
      }).join('')}
    </g>
  </svg>
  <figcaption>顺序拓扑保持细化的 8 个旋转结构元 B¹～B⁸（上排）及运算后的局部效果（下排：命中的中心前景绿格被剥除变白，其余邻域像素保持不变）</figcaption>
</figure>
<p data-block-id="b-ch9-5-thin-lab-lead">在下方实验中逐步推进或连续播放细化轮数 $k$，观察“数字图像处理”粗笔画文字如何由外向内逐层剥除边界像素，最终收敛为处处连通的单像素字骨：</p>
${lab('text-thinning-lab','“数字图像处理”二值文字的顺序细化演化','逐步推进或连续播放轮数 k，对照原文字图像与每轮循环扫描 B¹～B⁸ 剥除边界后的细化过程（亮粉红标出本轮刚剥去的边缘像素）。')}

<h2 data-block-id="b-ch9-5-thick-h2">3. 粗化（Thickening）</h2>
<p data-block-id="b-ch9-5-thickening-p1">与细化互为<strong>形态学对偶</strong>的算子是<strong>粗化（Thickening）</strong>，记作 $A \odot B$：细化是把命中的前景边界点剥掉，粗化则是把命中的紧邻背景点并入前景：</p>
${formula('b-ch9-5-thick-eq',H`A \odot B = A \cup (A \circledast B),\qquad A \odot \{B\} = \bigl((\dots((A \odot B^1)\odot B^2)\dots)\odot B^8\bigr)`)}
<p data-block-id="b-ch9-5-thickening-dual">粗化所用的结构元序列与上方 $B^1 \sim B^8$ 形式一致，只需把模板中的前景 <code>1</code> 与背景 <code>0</code> 对调。不过在实际编程中，单独编写一套粗化循环既繁琐又容易产生孤立毛刺；利用前景与背景的对偶性，<strong>标准做法是先取原图的背景补集 $C = A^c$，直接调用现成的细化算法对背景 $C$ 进行细化，最后再取一次补集得到 $C^c$</strong>（必要时剔除因背景细化断线留下的孤立单点）。这样一来，各个前景目标会均匀向外扩张粗化，直到撞上背景细化留下的单像素等距分界网为止，既填满了各自领地又绝不会粘连合并成一团。在下方实验中观察同一幅文字在对偶粗化下的逐轮扩张过程：</p>
${lab('text-thickening-lab','“数字图像处理”二值文字的对偶粗化演化','逐步推进或连续播放轮数 k，观察对背景补集做细化再取反的对偶粗化效果：各笔画均匀向外扩张，并在撞上相邻笔画间的单像素黑色等距分界网时自动止步。')}

<h2 data-block-id="b-cbebb4d9fe4243da">4. 形态学骨架（Skeleton）及其与细化的区别</h2>
<p data-block-id="ch9-4-grassfire"><strong>骨架（Skeleton / Medial Axis）</strong>从几何内切圆与波前传播的角度刻画形状中轴：可以用<strong>草原火模型（Grassfire Model）</strong>来比喻——假设在目标的全部外边界同时点火，火线以恒定速度向内部均匀蔓延，两条或多条火线迎面相遇并熄灭的轨迹就是骨架（相比之下，细化更像是边界着火燃烧一段时间后“尚未烧完的中心细余烬”，而骨架则是“多股火线迎头相撞的脊线”）；几何上，骨架也等价于目标内部所有<strong>最大内切圆（Maximal Inscribed Disks）</strong>圆心的集合，每个圆心同时记录着内切圆半径：</p>
${cf('b-a6dee514a54140b5','C9-105-02','用最大内切圆圆心轨迹解释目标骨架（中轴）的几何含义')}
<p data-block-id="b-8ebf058563fb409a">在离散网格上，Lantuéjoul 给出了用逐层腐蚀与开运算构造<strong>形态学骨架子集 $S_k(A)$</strong> 的公式（其中 $A \ominus kB$ 表示用结构元 $B$ 连续腐蚀 $k$ 次，$K$ 是目标被彻底腐蚀为空集前的最后一层深度）：</p>
${formula('b-e1bbf4b119e64a3a',H`S_k(A) = (A \ominus kB) - \bigl[(A \ominus kB) \circ B\bigr],\qquad S(A) = \bigcup_{k=0}^{K} S_k(A)`)}
<p data-block-id="b-425f95dc65f04ad6">式中的减法非常精妙：$A \ominus kB$ 是剥去 $k$ 层后的剩余核，而对它做一次开运算 $(A \ominus kB) \circ B$ 会抹掉这一层上“再窄一点就会消失”的脊线尖端；两者相减，恰好提取出<strong>尺度（厚度等级）为 $k$ 的骨架层 $S_k(A)$</strong>。更妙的是，只要分开保存每一层 $S_k(A)$ 及其尺度标签 $k$，把每一层各自用 $B$ 膨胀 $k$ 次再取并集，就能<strong>一像素不差地完全重建原形状 $A$</strong>：</p>
${formula('ch9-4-recon-formula',H`A = \bigcup_{k=0}^{K} (S_k(A) \oplus kB)`)}
<p data-block-id="ch9-4-lab-lead">这也点明了<strong>形态学骨架与细化的核心区别</strong>：细化专注保证拓扑连通地削出单像素中心线，但完全丢掉了原目标“哪里粗、哪里细”的尺寸信息，无法还原原形状；而形态学骨架的分层表示 $\{S_k(A)\}$ 完整保留了局部厚度信息、支持无损逆向重建（但若丢掉层号直接合并为单张二值图 $S(A)$，在离散网格上未必处处保证连通）。在下方实验中观察“数字图像处理”残余腐蚀核逐层收缩并析出骨架 $S_k(A)$ 的动态过程，可与上方第 2 小节的细化结果直接对照：</p>
${lab('text-skeleton-lab','“数字图像处理”二值文字的形态学骨架化演化','逐步推进或连续播放层数 k，左图展示逐层向内腐蚀缩小的残余核 A ⊖ kB，右图同步展示已累积提取的骨架 ⋃ Sⱼ(A)（暖黄高亮本层刚析出的脊线）。')}
<p data-block-id="b-ch9-5-skel-recon-lead">看清文字骨架逐层析出的过程后，还可以在下方单目标分层实验中检视各层 $S_k(A)$，验证按对应尺度膨胀并取并集的无损形状重建：</p>
${lab('skeleton-layer-lab','骨架层与原形状重建','逐层查看 Sₖ，再把每层按对应尺度膨胀并取并集，验证多尺度骨架的无损形状重建。')}
${codeExample('b-second-thin-core', {
  kind: 'library',
  title: '凸包、拓扑保持细化与对偶粗化实现',
  matlab: {
    filename: 'hull_thin_thicken_demo.m',
    key: H`hull   = bwconvhull(BW);                % 计算目标凸包
T_thin = bwmorph(BW, 'thin', Inf);      % 迭代细化至收敛
T_thck = bwmorph(BW, 'thicken', 5);     % 对偶粗化 5 轮（Inf 则粗化至背景骨架分界网）`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
hull   = bwconvhull(BW);
T_thin = bwmorph(BW, 'thin', Inf);
% 粗化等价于对背景 ~BW 做细化后再取补集（bwmorph 内置 'thicken' 已封装该对偶过程）
T_thck = bwmorph(BW, 'thicken', 6);
T_skel = bwmorph(BW, 'skel', Inf);
subplot(2, 2, 1); imshow(hull);   title('凸包');
subplot(2, 2, 2); imshow(T_thin); title('细化至稳定');
subplot(2, 2, 3); imshow(T_thck); title('粗化 6 轮');
subplot(2, 2, 4); imshow(T_skel); title('形态学骨架');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'hull_thin_thicken_demo.py',
    env: '依赖 numpy, pillow, scikit-image, matplotlib：pip install numpy pillow scikit-image matplotlib',
    key: H`from skimage.morphology import convex_hull_image, thin, medial_axis
hull   = convex_hull_image(BW)
T_thin = thin(BW, max_num_iter=None)    # 细化至收敛
T_thck = ~thin(~BW, max_num_iter=6)     # 利用对偶性：细化背景补集再取反实现粗化`,
    full: H`import os
import numpy as np
from PIL import Image
from skimage.morphology import convex_hull_image, thin, medial_axis
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

if os.path.exists('input.png'):
    I = np.asarray(Image.open('input.png').convert('L'), dtype=float) / 255.0
    BW = I > 0.5
else:
    Y, X = np.ogrid[:120, :120]
    BW = ((X - 45)**2 + (Y - 60)**2 <= 24**2) | ((np.abs(X - 75) <= 22) & (np.abs(Y - 60) <= 9))

hull   = convex_hull_image(BW)
T_thin = thin(BW, max_num_iter=None)
T_thck = ~thin(~BW, max_num_iter=6)     # 对偶法：对背景 ~BW 细化 6 轮后取补集
T_skel = medial_axis(BW)

fig, axes = plt.subplots(2, 2, figsize=(7.2, 7.2))
for ax, im, ttl in zip(axes.ravel(), [hull, T_thin, T_thck, T_skel], ['凸包', '细化至收敛', '对偶粗化 6 轮', '中轴骨架']):
    ax.imshow(im, cmap='gray')
    ax.set_title(ttl)
    ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
`));

cp('9','6','geodesic-morphology','测地膨胀与测地腐蚀 *','标记与掩膜双图像约束 · 测地膨胀与测地腐蚀 · 形态学重建与全自动孔洞填充',reading(H`
<p data-block-id="b-ch9-6-hook">前面各节介绍的基本腐蚀、膨胀、开运算与闭运算，每次都只接收<strong>一幅输入图像</strong>和<strong>一个结构元 $B$</strong>。然而回顾 <a href="#reconstruction">9.4 节</a>的连通分量抽取与单点孔洞填充，可以发现它们其实共享着同一种更强大的双图像协作机制：一幅图像提供生长或收缩的起始区域，称为<strong>标记图像（Marker）$F$</strong>；另一幅图像充当限制范围的边界护栏，称为<strong>掩膜图像（Mask）$G$</strong>。将这类受掩膜约束的形态学运算系统提炼出来，便是<strong>测地膨胀（Geodesic Dilation）</strong>、<strong>测地腐蚀（Geodesic Erosion）</strong>与<strong>形态学重建（Morphological Reconstruction）</strong>。</p>
${disclosure('为什么叫“测地”与“形态学重建”？',H`
<ul data-block-id="b-ch9-6-name-origin-list">
  <li><strong>“测地（Geodesic）”的由来</strong>：测地线原指地球曲面上无法穿地而过、只能贴着地表行走的最短路径。借用到带有障碍护栏的图像中，两点之间的<strong>测地距离</strong>指严格限制在掩膜区域 $G$ 内部绕行（绝不允许跨出 $G$ 穿墙抄近道）的最短路程——就像曲折河道里水流的实际绕行距离。每向前推进 $n$ 步受限膨胀，覆盖的恰好是掩膜 $G$ 内与起点测地距离不超过 $n$ 的像素区域（测地圆盘），“测地膨胀 / 测地腐蚀”由此得名。</li>
  <li><strong>“形态学重建（Morphological Reconstruction）”的由来</strong>：在用腐蚀滤除细小噪点与碎屑时，保留下来的大目标往往也被削得残缺变形，只剩下一小块幸存内核（标记 $F$）。如果随后以原图 $G$ 为掩膜护栏反复执行测地膨胀直至不再变化，这块残存种子就能顺着原图轮廓，把目标<strong>一像素不差地重新恢复（Reconstruct）回原本的完整几何形状</strong>，而已被彻底抹空的小碎屑则不会再生——这正是“形态学重建”一词的来历。</li>
</ul>
`,'b-ch9-6-name-origin-disc')}

<h2 data-block-id="b-ch9-6-geo-dilate">1. 测地膨胀与膨胀形态学重建</h2>
<p data-block-id="b-ch9-6-geo-dilate-review">先回顾 <a href="#reconstruction">9.4 节</a>抽取连通分量的迭代过程：给定前景内部的起始点 $X_0$，每一步先用最基本的单位结构元 $B$（考虑 8-连通时取 $3\times 3$ 全 <code>1</code> 方形核，考虑 4-连通时取 $3\times 3$ 十字核）向外膨胀一圈，紧接着立刻与原图 $I$ 取交集，把越出前景边界的像素拦回来：</p>
${formula('b-ch9-6-cc-recap-eq',H`X_1 = (X_0 \oplus B) \cap I,\qquad X_2 = (X_1 \oplus B) \cap I,\qquad \dots`)}
<p data-block-id="b-ch9-6-geo-dilate-p1">对照上面的连通分量抽取过程，就能非常直观地读懂<strong>测地膨胀</strong>的公式：把提供生长起点的集合统一记作<strong>标记图像 $F$</strong>（对应 $X_0$，但不必局限于单个像素，也可以包含多个点或任意子区域），把充当约束护栏的集合记作<strong>掩膜图像 $G$</strong>（对应原图 $I$）。那么从 $F$ 迈出的<strong>第 1 步</strong>“先膨胀一圈、再与 $G$ 取交集”（即从 $X_0$ 到 $X_1$ 的单步操作），就称为标记 $F$ 相对于掩膜 $G$ 的 <strong>1 阶（单步）测地膨胀</strong>，记作 $D_G^{(1)}(F)$；像 $X_1 \to X_2 \to \dots \to X_n$ 那样将单步测地膨胀连续递归执行 $n$ 次，就得到 <strong>$n$ 阶测地膨胀 $D_G^{(n)}(F)$</strong>：</p>
${formula('b-ch9-6-geo-dilate-eq',H`D_G^{(1)}(F) = (F \oplus B) \cap G,\qquad D_G^{(n)}(F) = D_G^{(1)}\!\bigl[D_G^{(n-1)}(F)\bigr]`)}
<p data-block-id="b-ch9-6-recon-dilate-p2">普通膨胀 $F \oplus nB$ 会随着轮数 $n$ 的增加无休止地向四周发散；而测地膨胀每一步都被掩膜 $G$ 拦在围栏之内，和连通分量抽取完全一样，在有限尺寸的数字图像上不断推进步数，必定会在某一步 $k$ 后不再增加任何新像素（$D_G^{(k+1)}(F) = D_G^{(k)}(F)$）。这一收敛终态就称为标记 $F$ 对掩膜 $G$ 的<strong>膨胀形态学重建（Morphological Reconstruction by Dilation）</strong>：</p>
${formula('b-ch9-6-recon-dilate-eq',H`R_G^D(F) = D_G^{(k)}(F),\qquad \text{其中 } k \text{ 满足 } D_G^{(k+1)}(F) = D_G^{(k)}(F)`)}
<p data-block-id="b-ch9-6-recon-meaning">它的几何作用与连通分量抽取一脉相承：<strong>掩膜 $G$ 中凡是接触到标记 $F$ 的连通区域都会被原封不动地完整保留下来，而未接触标记的其余连通区域则全部被筛除</strong>（9.4 节的单点连通分量抽取正是 $F = X_0,\; G = I$ 时的特例 $R_I^D(X_0)$）。最后还需留意一个自然的前提条件：就像抽连通分量时起点 $X_0$ 必须点在目标前景里一样，测地膨胀要求满足 <strong>$F \subseteq G$</strong>——也就是说，<strong>起始区域 $F$ 总要落在约束范围 $G$ 以内</strong>。在下方交互网格中逐步推进 $k$，观察每一步“先普通膨胀、再与掩膜 $G$ 取交集”的分解动作以及收敛后的重建状态：</p>
${lab('geodesic-dilation-lab','测地膨胀与膨胀形态学重建逐步推演','逐步推进阶数 k（点击左图掩膜护栏 G 内的格子也可自定义起始标记 F），对照每一步的“上一轮集合 → 普通膨胀 ⊕ B（红 × 为越出护栏格）→ 与掩膜取交集 ∩ G”，直至收敛为膨胀形态学重建 R_G^D(F)。')}

<h2 data-block-id="b-ch9-6-geo-erode">2. 测地腐蚀与腐蚀形态学重建</h2>
<p data-block-id="b-ch9-6-geo-erode-p1">与“在围栏 $G$ 内部向外扩张”相反，测地腐蚀是在向内收缩的过程中设置一块<strong>“绝不允许被腐蚀削掉的保底内核 $G$”</strong>：每对起始图像 $F$ 做一次普通腐蚀 $F \ominus B$，立刻与掩膜 $G$ <strong>取并集 $\cup G$</strong>，强制补回所有属于保底范围 $G$ 的像素，由此定义 <strong>1 阶与 $n$ 阶测地腐蚀</strong>以及迭代至收敛的<strong>腐蚀形态学重建 $R_G^E(F)$</strong>（这里起始区域 $F$ 必须先把保底约束范围 $G$ 包在里面，即满足 $F \supseteq G$）：</p>
${formula('b-ch9-6-geo-erode-eq',H`E_G^{(1)}(F) = (F \ominus B) \cup G,\qquad E_G^{(n)}(F) = E_G^{(1)}\!\bigl[E_G^{(n-1)}(F)\bigr],\qquad R_G^E(F) = E_G^{(k)}(F)`)}
<p data-block-id="b-ch9-6-duality-p2">测地膨胀与测地腐蚀关于集合补集互为对偶（设结构元 $B$ 中心对称）：$E_G^{(n)}(F) = \bigl[D_{G^c}^{(n)}(F^c)\bigr]^c$，因此实际计算测地腐蚀重建时，只需对补集执行测地膨胀重建后再取一次补集即可。在下方交互网格中逐步推进 $k$，观察不含保底核的孤立噪块如何被彻底腐蚀抹除，而包含保底掩膜 $G$ 的外扩区域如何逐层收缩并最终定格在保底核边界上：</p>
${lab('geodesic-erosion-lab','测地腐蚀与腐蚀形态学重建逐步推演','逐步推进阶数 k，对照每一步的“上一轮集合（橙框标出保底掩膜 G）→ 普通腐蚀 ⊖ B（亮粉格为误伤的保底格）→ 与掩膜取并集 ∪ G 强制补回”，直至收敛为腐蚀形态学重建 R_G^E(F)。')}

<h2 data-block-id="b-ch9-6-auto-hole">3. 无需人工种子的全自动孔洞填充</h2>
<p data-block-id="b-ch9-6-auto-hole-p1">回到 9.4 节末尾测试题留下的问题：如果事先不知道画面里有多少个孔洞、各自藏在哪里，怎样不点任何洞内种子就一次性全自动填平所有孔洞？在设计算法之前，不妨先观察下方两组二值图形，思考一个最基础的问题：<strong>究竟什么才算“孔洞”？</strong></p>
${cf('b-ch9-6-hole-ambiguity-fig','ch9-ppt-hole-ambiguity','究竟什么才算孔洞？(a) 全部位于画幅内部的无歧义孔洞；(b) 当黑色区域与图像外边界接壤时（中间贯通上、下边界的斜缝与右下角贴边开口环），单凭视野内的画面便会产生孔洞歧义')}
<p data-block-id="b-ch9-6-hole-def">对比上图 (a) 与 (b) 可以发现：(a) 中的单孔、双孔、孔内含岛与嵌套孔全部悬在画幅内部，四周被白墙严密合拢，毫无疑问都是孔洞；而在 (b) 中，<strong>中间那道贯通上、下边界的斜向黑缝，以及右下角与底边和右边接壤的黑色暗腔</strong>，立刻让人陷入犹豫——人眼或许会猜它们在画框外原本是两个巨大的闭合斜椭圆环，但仅凭当前视野内的像素，谁也无法断定它们在画框外究竟是封口的圆环，还是本来就敞口的两道平行斜线与半圆弯钩！也就是说，<strong>只要某个“看起来像孔洞”的黑色区域与图像边界接壤了，就会存在孔洞的歧义。</strong>为此，形态学给出严格无歧义的定义：<strong>孔洞（Hole）是被前景连通边界完全包围、且与图像四条外边界均不连通的背景区域</strong>（凡与边界接壤或相通的黑色区域，一律归入外部背景而不予填充）。</p>
<p data-block-id="b-ch9-6-auto-hole-p2">既然孔洞不能与四条外边界相连，不妨顺着这个定义直接想一步：<strong>如果我们从图像的四条外边界开始，在黑色区域内向里蔓延，不就可以把所有“不是孔洞的黑色”全部找出来吗？</strong>凡是能从外边界一路蔓延到的黑色区域都属于外部背景，而那些被白色墙壁严密围住、怎么也蔓延不到的黑色区域，自然就是真正的孔洞了！先在下方实验中直观观察这一从四条外边界向内蔓延的过程：</p>
${lab('geodesic-hole-fill-lab','全自动孔洞填充：四周边框测地漫灌与取补集演示','播放或拖动测地膨胀传播过程，观察红色外部水流如何从四周边框漫满全部可达外部背景（包括中间上下开口的斜通道与右下贴边半环）、绕开所有封闭内孔，并在取补集后一次性填平单孔、双孔与嵌套孔。')}
<p data-block-id="b-ch9-6-auto-hole-p3">理解了上面的直觉，把它写成测地膨胀算法就顺理成章了：</p>
<ul>
  <li data-block-id="b-ch9-6-flood-1"><strong>构造边框标记图像 $F$ 与背景掩膜 $I^c$</strong>：生成一幅与原图 $I$ 同尺寸的标记图像 $F$，仅在<strong>上、下、左、右四条外边框</strong>上保留黑色背景像素（边框处令 $F = 1 - I$），其余内部位置全部置 <code>0</code>；再取原图的补集 $I^c$ 作为允许蔓延的掩膜区域（原图中的白色前景墙壁在 $I^c$ 中变为 <code>0</code>，天然充当阻挡蔓延的围栏）。</li>
  <li data-block-id="b-ch9-6-flood-2"><strong>执行膨胀形态学重建 $R_{I^c}^D(F)$ 找出全部“非孔洞黑色背景”</strong>：选用 4-连通十字结构元 $B$ 从四条外边框同时向内做测地膨胀直至收敛（即上方实验中的红色漫灌区）——即便画面中央有贯通上、下边界的斜壁把背景隔成左右两半，两侧背景连同上下敞口的斜缝、右下角贴边开口半环都能从边框进水漫满，唯独所有封闭内孔滴水不进、保持为 <code>0</code>。</li>
  <li data-block-id="b-ch9-6-flood-3"><strong>整体取补集一步完成填孔</strong>：对重建结果取补集 $H = \bigl[R_{I^c}^D(F)\bigr]^c$，所有被漫灌到的外部背景翻转为黑色 <code>0</code>，而所有未被触及的位置（原白色前景墙壁 + 全部封闭孔洞）一次性变为白色前景 <code>1</code>：</li>
</ul>
${formula('b-ch9-6-auto-hole-eq',H`F(x,y) = \begin{cases} 1 - I(x,y), & (x,y)\text{ 位于图像四条外边框上}\\ 0, & \text{其他内部位置} \end{cases},\qquad H = \bigl[R_{I^c}^D(F)\bigr]^c`)}
${reviewHeading('b-ch9-6-review')}
${exercise('ch9-hole-border-init-exam', {
  badge: '原理辨析题',
  title: '全自动孔洞填充的外边框初始化辨析',
  prompt: H`<p>利用测地膨胀可以实现对二值图像 $I$（前景为 <code>1</code>、背景为 <code>0</code>）中所有封闭孔洞的全自动填充：记背景补集掩膜为 $I^c = 1 - I$，标准步骤先将起始标记初始化为四条外边框上的背景像素：</p>
    ${formula('b-ex-ch9-hole-f0',H`F^{(0)}(x,y) = \begin{cases} 1 - I(x,y), & (x,y)\text{ 位于图像四条外边框上}\\ 0, & \text{其他内部位置} \end{cases}`)}
    <p>随后使用中心原点的连通结构元 $B$（如 $3\times 3$ 十字核）反复执行测地膨胀 $F^{(k)} = \bigl(F^{(k-1)} \oplus B\bigr) \cap I^c$ 直至收敛为 $F^{(\infty)}$，最终取补集 $\bigl[F^{(\infty)}\bigr]^c$（等价于 $I \cup \bigl(I^c - F^{(\infty)}\bigr)$）完成填孔。</p>
    <p>若在初始化时直接将图像四条外边框上的<strong>所有像素</strong>一律置为 <code>1</code>（即外边框处 $F^{(0)}(x,y) = 1$，其余内部位置为 <code>0</code>），该算法是否仍能正常运行？请给出你的分析或构造反例说明。（2023-2024学年 B卷）</p>`,
  hint: H`不要被每一步末尾的“$\cap\, I^c$”迷惑——仔细核对第一步 $F^{(1)} = (F^{(0)} \oplus B) \cap I^c$ 中“先膨胀 $\oplus B$”与“后同 $I^c$ 求交”的运算先后顺序，设想某个紧贴图像外边框的前景目标内部有一个距外边框仅 $1$ 像素的孔洞。`,
  answer: H`<p><strong>不能保证正常运行</strong>：当某个白色前景对象紧贴图像外边框、且内部存在<strong>距离图像外边框仅 $1$ 个像素的封闭孔洞</strong>时，该孔洞将无法被填充。</p>
    <p><strong>易错点剖析</strong>：直觉上很容易误以为“既然每一步都要与背景补集 $I^c$ 取交集，外边框上误设为 <code>1</code> 的前景点在第一步求交时就会被抹掉，后续并无差别”。然而测地膨胀的第 $1$ 步 $F^{(1)} = (F^{(0)} \oplus B) \cap I^c$ 是<strong>先做普通膨胀 $F^{(0)} \oplus B$，再与 $I^c$ 取交集</strong>！在求交集拦截之前，外边框上被误置为 <code>1</code> 的前景像素已经向内膨胀了 $1$ 格，一步跨过厚度仅 $1$ 像素的前景外壁直接渗入了内部孔洞；而孔洞本身属于背景 $I^c$，随后的 $\cap\, I^c$ 会把渗入孔洞的 <code>1</code> 原样保留下来，导致该孔洞被误认作与外边框连通的外部背景而漏填。</p>
    <p><strong>极简反例</strong>：考察下图所示的 $3\times 3$ 二值图像 $I$（外围一圈全为前景 <code>1</code>，仅中心格 $(1,1)$ 为背景 <code>0</code>，构成一个标准的单像素封闭孔洞），取 4-连通十字结构元 $B$：</p>
    <figure class="reading-figure">
      <svg viewBox="0 0 600 156" style="width:100%;max-width:590px;display:block;margin:8px auto 4px;background:#fbfcfa;border:1px solid #dce4de;border-radius:7px" role="img" aria-label="3x3贴边单像素孔洞在外边框全置1初始化下的第1步穿墙漏填反例">
        <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11" text-anchor="middle">
          ${[
            ['① 原图 I（中心为孔洞）', [[1,1,1],[1,0,1],[1,1,1]], 'I'],
            ['② 错误初始化 F⁽⁰⁾（边框全 1）', [[1,1,1],[1,0,1],[1,1,1]], 'F0'],
            ['③ 先膨胀 F⁽⁰⁾ ⊕ B（穿入中心）', [[1,1,1],[1,1,1],[1,1,1]], 'DIL'],
            ['④ 再求交 ∩ Iᶜ（孔洞被标 1）', [[0,0,0],[0,1,0],[0,0,0]], 'CAP']
          ].map(([ttl, mat, mode], idx) => {
            const ox = 38 + idx * 144, oy = 42, cs = 26;
            let g = `<text x="${ox + 1.5*cs}" y="24" font-weight="700" fill="#1c3039" font-size="10.5">${ttl}</text>`;
            for (let r = 0; r < 3; r++) {
              for (let c = 0; c < 3; c++) {
                const v = mat[r][c], x = ox + c * cs, y = oy + r * cs;
                let fill = '#1e293b', txt = '0', tfill = '#cbd5e1', stroke = '#64748b';
                if (mode === 'I') {
                  if (v === 1) { fill = '#f8fafc'; txt = '1'; tfill = '#0f172a'; }
                  else { fill = '#1e293b'; txt = '0'; tfill = '#fbbf24'; }
                } else if (mode === 'F0') {
                  if (v === 1) { fill = '#fee2e2'; txt = '1'; tfill = '#b91c1c'; stroke = '#ef4444'; }
                } else if (mode === 'DIL') {
                  fill = (r===1 && c===1) ? '#fca5a5' : '#fee2e2';
                  txt = '1'; tfill = '#991b1b'; stroke = '#dc2626';
                } else if (mode === 'CAP') {
                  if (v === 1) { fill = '#ef4444'; txt = '1'; tfill = '#ffffff'; stroke = '#b91c1c'; }
                }
                g += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
                g += `<text x="${x + cs/2}" y="${y + cs/2 + 4}" font-weight="700" fill="${tfill}">${txt}</text>`;
              }
            }
            if (idx < 3) {
              g += `<text x="${ox + 3*cs + 33}" y="${oy + 1.5*cs + 4}" font-size="15" font-weight="700" fill="#64748b">→</text>`;
            }
            return g;
          }).join('')}
          <text x="300" y="141" font-size="10.5" fill="#475569">最终取补集 [F⁽¹⁾]ᶜ 后中心格仍为 0，紧贴边界的内部孔洞未能被填充</text>
        </g>
      </svg>
    </figure>`
})}
`));

cp('9','7','gray-morphology','灰度形态学与背景校正','三维灰度地形削峰填谷 · 白顶帽与黑底帽背景校正 · 形态学粒度测定',reading(H`
<p data-block-id="ch9-5-hook">前面六节处理的都是非黑即白的二值掩膜。但回到第 1.2 节留下的真实难题——那张<strong>上方偏亮、下方偏暗的米粒灰度图</strong>：如果我们还没分割出二值图，正困在“照明不均导致单一阈值顾此失彼”的第一步，形态学能不能直接在灰度图上帮我们把倾斜的背景照明剥离出来？答案是肯定的：把二值的集合包含关系推广成局部极值，我们就进入了<strong>灰度形态学（Grayscale Morphology）</strong>。</p>

<h2 data-block-id="ch9-5-flat-se">平坦结构元与三维灰度地形：腐蚀、膨胀、开削峰与闭填谷</h2>
<p data-block-id="b-e40529f2ae8748fe">把灰度图像 $f(x,y)$ 想象成一座高低起伏的<strong>三维地形曲面</strong>：高灰度亮像素是高耸的山峰，低灰度暗像素是幽深的沟谷。对于最常用的<strong>平坦结构元（Flat SE，仅指定邻域支撑形状 $B$、不额外增减高度）</strong>，二值腐蚀“要求全部为 1（取逻辑与）”自然推广为在邻域内<strong>取最小值</strong>，二值膨胀“只要有一个为 1（取逻辑或）”自然推广为在反射邻域内<strong>取最大值</strong>：</p>
${formula('ch9-5-flat-formula',H`(f \ominus B)(x,y) = \min_{(s,t) \in B} f(x+s,\, y+t),\qquad (f \oplus B)(x,y) = \max_{(s,t) \in B} f(x-s,\, y-t)`)}
<p data-block-id="b-697b2f55feab4068">例如窗口内三个像素灰度为 $40, 80, 120$，平坦腐蚀输出 $40$（削弱亮峰、扩大暗谷，画面整体变暗），平坦膨胀输出 $120$（扩张亮峰、挤窄暗谷，画面整体变亮）。在此基础上，灰度开运算 $f \circ B = (f \ominus B) \oplus B$ 与灰度闭运算 $f \bullet B = (f \oplus B) \ominus B$ 在三维地形曲面上呈现出极为直观的“削峰填谷”几何画面：</p>
<ul data-block-id="ch9-5-surface-ball">
  <li><strong>灰度开运算 $f \circ B$（自下托举——削去窄亮尖峰）</strong>：相当于拿一个直径与 $B$ 相同的平顶圆柱，从灰度地形曲面的<strong>下方往上顶</strong>——圆柱顶不进去的窄亮尖峰（例如比结构元小的亮米粒、高光碎笔触）会被整整齐齐地削去，只留下宽阔缓慢起伏的大尺度底座！</li>
  <li><strong>灰度闭运算 $f \bullet B$（自上压下——填平窄暗深谷）</strong>：相当于拿同一个平底圆柱从地形曲面的<strong>上方往下压</strong>——圆柱压不下去的窄暗沟槽、深色细笔触或暗孔会被填平！</li>
</ul>
${cf('ch9-5-1d-fig','gray-1d-open-close','一维灰度剖面上的平坦结构元示意：开运算自下往上托举削平窄峰，闭运算自上往下紧压填平窄谷')}
<p data-block-id="ch9-5-3d-lead">在下方实验中对比灰度三维地形在腐蚀、膨胀、开运算与闭运算下的变化，观察窄亮峰在何处被削平、窄暗沟在何处被填满；随后在莫奈名作《撑阳伞的女人》的两个尺度递增实验中，观察不断加大结构元尺寸时开运算如何逐级抹去亮笔触、闭运算又如何逐级抹去暗阴影乃至整把阳伞：</p>
${lab('gray-surface-3d-lab','斜视角三维灰度地形图：腐蚀、膨胀、开削峰与闭填谷','切换四种灰度形态学运算并拖动鼠标旋转三维地形曲面，对照橙色原地形参考网格观察削峰与填谷效果。')}
${lab('monet-opening-lab','《撑阳伞的女人》尺度递增灰度开运算实验','从小到大拖动平坦结构元尺度（或点击自动播放），观察高光云朵与亮笔触如何逐级被削平为暗调色块。')}
${lab('monet-closing-lab','《撑阳伞的女人》尺度递增灰度闭运算实验','从小到大拖动平坦结构元尺度（或点击自动播放），观察深色草影与暗阳伞如何逐级被填平为亮调色块。')}

<h2 data-block-id="b-c71b640879224783">形态学梯度、白顶帽与黑底帽照明校正</h2>
<p data-block-id="b-bc0248b642b64f4b">利用“开运算削亮峰、闭运算填暗谷”的尺度筛选特性，将形态学结果与原图作差，可以得到三组经典的边缘与背景校正算子：</p>
${formula('b-c9545f89732f45b9',H`g = (f \oplus B) - (f \ominus B),\qquad T_{\mathrm{hat}}(f) = f - (f \circ B),\qquad B_{\mathrm{hat}}(f) = (f \bullet B) - f`)}
<ul data-block-id="ch9-5-operators">
  <li><strong>形态学梯度 $g$</strong>：邻域最大值减最小值。在平坦区域内极值接近、输出趋近 $0$；跨越明暗边缘台阶时极值差显著增大，无需求导就能勾勒出对称的边缘轮廓。</li>
  <li><strong>白顶帽变换（White Top-Hat）$T_{\mathrm{hat}}$——暗背景提亮目标（如米粒图像）</strong>：原图减去开运算结果。选用半径略大于单粒米宽度的圆盘 $B$，开运算 $f \circ B$ 会把所有亮米粒彻底削去、只保留缓慢变化的倾斜照明背景曲面；再用原图减去这张估计背景，亮处米粒（如 $150 - 90 = 60$）与暗处米粒（如 $110 - 50 = 60$）便同时落回平坦的零基线上！</li>
  <li><strong>黑底帽变换（Black Bottom-Hat）$B_{\mathrm{hat}}$——亮背景提暗目标（如浅色台面上的暗色金属垫片）</strong>：闭运算减去原图。当背景明亮但不均匀、待检零件（如螺丝垫片）偏暗时，选用半径大于垫片环壁宽度的圆盘 $B$ 做闭运算 $f \bullet B$，所有暗色垫片作为“暗谷”被彻底填平，从而估计出纯净的不均匀亮背景；再用这张亮背景减去原图 $(f \bullet B) - f$，暗色垫片立即翻转为均匀背景上的清晰亮目标！</li>
</ul>
<p data-block-id="ch9-5-lab-lead">注意两类实验必须针对各自的物理场景专门选用匹配的算子与结构元尺度：若圆盘半径过小，探针钻进米粒或掉进垫片环壁内部，背景估计就会残留目标痕迹，相减后导致目标中心被掏空。下面分别在<strong>米粒图像（专用于白顶帽）</strong>和<strong>暗色金属垫片图像（专用于黑底帽）</strong>上拖动圆盘半径验证背景剥离过程：</p>
${lab('gray-morphology-lab','白顶帽背景校正实验：不均匀暗背景上的亮米粒提取','从小到大拖动圆盘半径 r，观察开运算何时干净抹去全部亮米粒、白顶帽结果何时拉平照明。')}
${lab('bottom-hat-lab','黑底帽暗目标提取实验：不均匀亮背景上的暗垫片提取','从小到大拖动圆盘半径 r，观察闭运算何时填平 6 枚暗色垫片环壁、黑底帽相减后如何提取均匀垫片。')}

<h2 data-block-id="ch9-5-gran-heading">形态学粒度测定（Granulometry）：无需分割的尺寸分布统计</h2>
<p data-block-id="b-c0ef168c9ef04688">设想画面里混杂着一大一小两批圆形木塞颗粒，部分木塞还彼此紧挨，我们不想费力去做单个目标分割，却想快速知道这两批颗粒的主导半径各是多少像素。只需拿半径递增 $r = 1, 2, 3, \dots$ 的圆盘结构元依次对图像做灰度开运算 $f \circ B_r$（先做轻微平滑滤除木纹细节），每次统计整幅图剩余的表面总灰度 $S(r) = \sum_{x,y} (f \circ B_r)(x,y)$：当圆盘半径 $r$ 刚刚超过小木塞半径的那一刻，整批小木塞同时装不下圆盘而被集体削平，$S(r)$ 随之发生第一次陡降；当 $r$ 继续增大到刚刚超过大木塞半径时，整批大木塞又被集体削平，$S(r)$ 发生第二次陡降！绘出相邻半径的表面灰度减少量 $\Delta S(r) = S(r-1) - S(r)$，两个显著峰值横坐标就直接读出了大小两批木塞的主导半径——这就是<strong>形态学粒度测定</strong>：</p>
${lab('granulometry-lab','木塞颗粒图像的形态学粒度测定实验','逐步增大开运算圆盘半径 r，对照右图被削平的木塞批次与下方粒度谱曲线的两处显著峰值。')}
${codeExample('b-second-background-core', {
  kind: 'library',
  title: '白顶帽、黑底帽照明校正与粒度测定核心代码',
  matlab: {
    filename: 'background_demo.m',
    key: H`% 1. 暗背景亮目标（米粒）：白顶帽校正
J_top = imtophat(I_rice, strel('disk', 12, 0));    % 等价于 I - imopen(I, se)

% 2. 亮背景暗目标（金属垫片）：黑底帽提取
J_bot = imbothat(I_washer, strel('disk', 18, 0));  % 等价于 imclose(I, se) - I

% 3. 粒度测定：统计不同半径开运算的表面灰度差
s = zeros(1, 21);
for r = 0:20
    opened = imopen(I_dowels, strel('disk', r, 0));
    s(r + 1) = sum(opened(:));
end
gran_spectrum = -diff(s);`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
se = strel('disk', 12, 0);
bg_open  = imopen(I, se);
top_res  = I - bg_open;           % 白顶帽：提取亮小目标
bg_close = imclose(I, se);
bot_res  = bg_close - I;          % 黑底帽：提取暗小目标
subplot(2, 2, 1); imshow(bg_open, [0 1]);  title('开运算背景估计');
subplot(2, 2, 2); imshow(top_res, [0 1]);  title('白顶帽结果');
subplot(2, 2, 3); imshow(bg_close, [0 1]); title('闭运算背景估计');
subplot(2, 2, 4); imshow(bot_res, [0 1]);  title('黑底帽结果');`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}
${disclosure('拓展阅读：非平坦结构元（Non-flat SE）',H`<p data-block-id="b-366a9dd150bb488b">一般化的非平坦结构元不仅指定邻域支撑集合 $B$，还为每个偏移赋予一个高度函数 $b(z)$（例如半球形探针）。此时腐蚀与膨胀分别定义为：</p>
${formula('b-b57b984a2d8549f5',H`(f \ominus b)(x) = \min_{z \in B}\bigl[f(x + z) - b(z)\bigr],\qquad (f \oplus b)(x) = \max_{z \in B}\bigl[f(x - z) + b(z)\bigr]`)}
<p data-block-id="b-7a39838169a04ccf">当支撑域内高度恒为 $b(z) = 0$ 时，就退化为本节正文介绍的平坦结构元。注意区分二值支撑矩阵中的逻辑 <code>1</code>（代表该偏移属于 $B$）与高度值 $b(z) = 0$，避免把支撑掩膜误加成灰度偏移。</p>
`)}
`));
