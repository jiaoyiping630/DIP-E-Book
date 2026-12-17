/* 第 9 章：形态学运算 */
'use strict';

cp('9','1','morphology','集合、结构元、腐蚀与膨胀','集合与结构元 · 腐蚀与膨胀定义 · 前景背景对偶性',reading(H`
<p data-block-id="ch9-1-hook">设想我们对一张硬币图像做了阈值分割，得到了黑白二值掩膜：硬币主体是白色前景，但背景里散落着许多单像素白噪点，硬币边缘还长出了细碎的毛刺。怎样只靠局部空间规则把这些孤立白点抹掉？一个非常直观的空间想法是：逐个检查白色像素的邻域——<strong>只要周围紧邻的位置里出现哪怕一个黑色背景像素，就把当前中心像素也改成黑色</strong>。这样一来，孤立白噪点和细毛刺周围全是黑背景，立刻被清除；而硬币内部深处的白像素四周都是同伴，得以安然保留，只是硬币外圈会整齐地“瘦”一圈。这个朴素的空间探测规则，正是<strong>形态学腐蚀（Erosion）</strong>的雏形。</p>
<div class="image-pair">${cf('ch9-1-hook-before','morph-hook-before','处理前：二值分割后的硬币掩膜，背景散落孤立白噪点且边缘带有细小毛刺')}${cf('ch9-1-hook-after','morph-hook-after','处理后（3×3 邻域全包含腐蚀）：孤立噪点与边缘毛刺彻底消失，硬币外圈均匀向内缩窄一圈（暗青色标示被剥去的部分）')}</div>

<h2 data-block-id="ch9-1-sets">二值图像的集合语言与结构元</h2>
<p data-block-id="ch9-1-sets-text">数学形态学以<strong>集合论</strong>为工具，专门从几何形状与空间拓扑的角度分析图像结构。对于二值图像，我们把所有前景像素的二维坐标收集成一个集合 $A$：若坐标 $(2,3) \in A$，就代表该位置属于前景（本教材与 MATLAB 统一约定白色 <code>1</code> 为前景、黑色 <code>0</code> 为背景）。常见集合运算与二值逐像素逻辑一一对应：并集 $A \cup C$（逻辑或）合并两处前景，交集 $A \cap C$（逻辑与）保留共同前景，差集 $A - C = A \cap C^c$ 剔除重叠部分，补集 $A^c$（逻辑非）则将前景与背景互换。</p>
<p data-block-id="ch9-1-se-text">为了探测前景的局部几何结构，我们引入一把小巧的“形状探针”，称为<strong>结构元（Structuring Element, SE）</strong>，记作相对偏移集合 $B$。例如一个 $3 \times 3$ 十字形结构元可写成 $B = \{(0,0), (1,0), (-1,0), (0,1), (0,-1)\}$，其中 $(0,0)$ 是<strong>原点</strong>。在阅读结构元网格图时，先建立两项最基本的几何变换：</p>
<ul data-block-id="ch9-1-se-roles">
  <li><strong>平移 $B_z$</strong>：把结构元的原点对齐到图像坐标 $z$，探针覆盖的像素集合就是 $B_z = \{b + z : b \in B\}$。</li>
  <li><strong>反射 $\widehat{B}$</strong>：把所有相对偏移取反，即 $\widehat{B} = \{-b : b \in B\}$，几何上等价于将结构元绕原点旋转 $180^\circ$（十字、圆盘、方块等中心对称结构元反射后与自身相同，非对称结构元则会翻转朝向）。</li>
</ul>
${cf('ch9-1-se-fig','morph-se-examples','几种不同形状的结构元 B 及其绕原点旋转 180° 后的反射结构元 B̂')}
<p data-block-id="ch9-1-se-dontcare-note">读上图时留意三种网格记号：<strong>浅蓝灰涂色格</strong>表示结构元包含的前景像素（<code>1</code>），<strong>空白格</strong>表示背景（<code>0</code>），<strong>实心黑圆点 $\bullet$</strong> 标明结构元的原点位置（原点既可以在中心，也可以设在角落甚至前景之外）；至于个别格子里出现的<strong>叉号 <code>×</code></strong>，代表“被忽略 / 不关心（Don't-care）”的像素位置——这个记号<strong>仅在下一节“击中—击不中变换”中才会用到</strong>，届时我们再详细解释；目前学习腐蚀、膨胀以及开闭运算时，只需关注涂色的前景像素即可。</p>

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
<p data-block-id="ch9-1-lab1-lead">当结构元包含原点 $(0,0)$ 时，腐蚀结果一定是原前景的子集（$A \ominus B \subseteq A$），而膨胀结果一定包含原前景（$A \subseteq A \oplus B$）。下面先在像素网格上切换 $3\times 3$ 十字形与方形结构元，并排对照原图、腐蚀和膨胀中被剥去或新扩张的像素（点击任意格子即可叠上平移结构元蒙版 $B_z$ 查看判定原因），再在真实芯片掩膜图像上体验整图形态变化：</p>
${lab('morph-step-lab','像素网格上的腐蚀与膨胀逐格判定','切换 3×3 十字形或方形结构元，并排对照原图、腐蚀（红叉标出被剥去像素）与膨胀（暖金加号标出新扩张像素）；点击任意格子查看半透明结构元蒙版 B_z 的包含与相交关系。')}
`)+lab('morphology-lab','结构元的形状与尺寸','切换腐蚀与膨胀，观察细引线和主体焊盘边界如何随结构元形状与半径改变。')+reading(H`
<h2 data-block-id="b-2f2fc0f3dfc34482">前景与背景的对偶性</h2>
<p data-block-id="ch9-1-duality-text">仔细观察可以发现：前景向内收缩一圈，从背景的视角看其实就是背景向外扩张了一圈。严格写出补集与反射关系，就得到腐蚀与膨胀的<strong>对偶定理（Duality）</strong>：</p>
${formula('b-44f87f4173724d8d',H`(A \ominus B)^c = A^c \oplus \widehat{B},\qquad (A \oplus B)^c = A^c \ominus \widehat{B}`)}
${cf('b-ch9-duality-fig','morph-duality-schematic','腐蚀与膨胀对偶性图解：对白色前景 A 做腐蚀后再取补集 (A ⊖ B)ᶜ（左），与先取补集得到白色背景 Aᶜ 再以反射结构元 B̂ 做膨胀 Aᶜ ⊕ B̂（右）得到完全一致的区域')}
<p data-block-id="b-58bf2031f80848f2">需要注意，“对偶”描述的是前景与背景在补集意义下的对称性，绝不意味着腐蚀与膨胀互为逆运算——一旦某条细线或噪点在腐蚀时被彻底抹去，信息就已经不可逆地消失，后续无论怎样膨胀都无法让它凭空复原。这也恰恰启发了下一节即将登场的开运算与闭运算。</p>
${keyCode('b-second-morph-core','使用十字结构元执行腐蚀与膨胀',H`se = strel('arbitrary', [0 1 0; 1 1 1; 0 1 0]);
E = imerode(BW, se);
D = imdilate(BW, se);`)}
${fullCode('b-second-morph-full','展开完整 MATLAB 代码',H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;          % 约定亮像素为前景
se = strel('arbitrary', [0 1 0; 1 1 1; 0 1 0]);
E = imerode(BW, se);
D = imdilate(BW, se);
imshowpair(E, D, 'montage');`,'代码需要 Image Processing Toolbox。')}
`));

cp('9','2','opening-hitmiss','开闭运算与击中—击不中','开运算与闭运算 · 抹布擦窗几何直觉 · 幂等性与击中—击不中变换',reading(H`
<p data-block-id="ch9-2-hook">承接上一节的去噪难题：对含有细引线或散落白噪点的掩膜做一次腐蚀，虽然能干脆地抹掉不需要的细线与噪点，但也让需要保留的大焊盘或硬币主体明显“瘦”了一圈。怎样在不让细线复活的前提下把主体尺寸补回来？答案出奇简单：<strong>用同一个结构元紧接着再做一次膨胀</strong>——已经彻底消失的细线没有留下任何种子，膨胀时不会无中生有；而保留下来的主体核心向外扩张同样宽度后，恰好恢复原有的外轮廓尺寸。反之，若目标内部布满暗孔洞，则可<strong>先做一次膨胀填实暗孔，再用同一个结构元腐蚀把外扩的轮廓收回来</strong>：</p>
<div class="image-triple">${cf('ch9-2-open-1','open-step-raw','① 芯片引线掩膜原图 A（含细引线与中心大焊盘）')}${cf('ch9-2-open-2','open-step-erode','② 第一步先腐蚀 A ⊖ B：细引线彻底消失，但大焊盘与外引脚同步缩水')}${cf('ch9-2-open-3','open-step-dilate','③ 第二步再膨胀 (A ⊖ B) ⊕ B：细引线不再恢复，焊盘与引脚还原至原尺寸')}</div>
<div class="image-triple">${cf('ch9-2-close-1','close-step-raw','① 含大量内部暗孔洞的目标原图 A')}${cf('ch9-2-close-2','close-step-dilate','② 第一步先膨胀 A ⊕ B：内部暗孔洞被填平，但目标整体明显向外肥大')}${cf('ch9-2-close-3','close-step-erode','③ 第二步再腐蚀 (A ⊕ B) ⊖ B：孔洞保持闭合，外边界退回原有大小')}</div>

<h2 data-block-id="ch9-2-open-close">开运算与闭运算：“拿抹布擦窗户”的几何直觉</h2>
<p data-block-id="b-fc62d562894544a1">使用同一个结构元 $B$，将上述“先腐蚀、后膨胀”称为<strong>开运算（Opening）</strong>，记作 $A \circ B$；将“先膨胀、后腐蚀”称为<strong>闭运算（Closing）</strong>，记作 $A \bullet B$：</p>
${formula('b-f51fe519c89344e5',H`A \circ B = (A \ominus B) \oplus B,\qquad A \bullet B = (A \oplus B) \ominus B`)}
<p data-block-id="b-cb0490559cb14e2f">把圆形结构元 $B$ 想象成一块<strong>圆盘形的刚性抹布</strong>，这两种组合运算可以用“擦窗户”的日常经验一眼看穿：</p>
<ul data-block-id="ch9-2-rolling-ball">
  <li><strong>开运算 $A \circ B$（在前景内部擦窗户——保留“擦得到”的区域）</strong>：规定抹布绝不能越出前景边界（必须满足 $B_z \subseteq A$），在前景 $A$ 内部到处擦拭并给擦过的地方涂上颜色，所有能被抹布擦到的像素并集就是 $A \circ B = \bigcup \{B_z : B_z \subseteq A\}$。抹布塞不进去的<strong>尖锐外凸角、细窄连接桥、窄毛刺和孤立白点</strong>都擦不到，因此全部被削平或断开。</li>
  <li><strong>闭运算 $A \bullet B$（在背景中擦窗户再取补集——填平“擦不到”的死角）</strong>：根据对偶定理，$A \bullet B = [(A^c) \circ \widehat{B}]^c$。这相当于反过来拿同一块圆盘抹布在<strong>背景 $A^c$</strong> 里到处涂抹（绝不碰到前景障碍物 $A$），最后对涂过色的背景<strong>取一次补集</strong>：宽敞的外部背景和宽凹湾都能被抹布擦到，取补后仍是黑背景；唯独前景身上的<strong>窄 V 形裂缝、两物体间的窄缝以及内部小暗孔</strong>因为抹布挤不进去而“擦不到”，取补集后便顺理成章地全部并入白色前景、被严丝合缝地填平！</li>
</ul>
${lab('opening-wipe-lab','开运算几何直觉：在前景内部“擦窗户”','移动或拖动圆形抹布涂抹前景 A 内部，观察尖角、细连接桥、窄毛刺与孤立白点为何无法被擦到。')}
${lab('closing-wipe-lab','闭运算几何直觉：在背景中涂抹并实时取补集','在左图背景 Aᶜ 中拖动抹布涂抹，同步观察右图取补集后窄 V 形凹槽、窄缝与内部小孔如何被保留填平。')}
<p data-block-id="b-373dbc21694e42c7">在数学性质上，开运算收缩边界（$A \circ B \subseteq A$），闭运算填补凹陷（$A \subseteq A \bullet B$）；而且两者都满足<strong>幂等性（Idempotency）</strong>：$(A \circ B) \circ B = A \circ B$，$(A \bullet B) \bullet B = A \bullet B$——窗户已经被这块半径为 $r$ 的抹布彻底擦过一遍后，拿同一块抹布再擦第二遍不会有任何新变化。在实际二值掩膜清理中，常将“先开运算去除背景孤立白噪点、再闭运算填补目标内部小暗孔”串联使用：</p>
${cf('b-6a769fb286754ccb','C9-047-00','二值硬币掩膜的形态学组合清理对照：左图含散落噪点与内部小孔洞，右图经先开后闭串联滤波后恢复干净完整圆盘')}

<h2 data-block-id="b-87827e869f9a4f56">击中—击不中变换：前景与背景共同锁定特定形状</h2>
<p data-block-id="b-dbf7ca4addfa45e9">腐蚀只检查“哪些位置必须是前景”，但在形状匹配定位中这远远不够。来看一个经典的具体例子：设想图像 $I$ 的前景 $A = C \cup D \cup E$ 由三个实心矩形组成——大长方形 $C$、边长恰为 $d\times d$ 的目标正方形 $D$，以及更小的正方形 $E$。我们的任务是<strong>只找出尺寸恰好等于 $D$ 的目标中心位置</strong>。如果只拿一个与 $D$ 等大的实心前景结构元 $B_1$ 去腐蚀原图（计算 $A \ominus B_1$），会发生什么？比 $B_1$ 小的 $E$ 固然因为装不下 $B_1$ 而被淘汰，$D$ 也如愿在中心留下一个点；但<strong>比 $B_1$ 更大的长方形 $C$ 内部同样装得下 $B_1$</strong>，于是在 $C$ 中间也留下了一整块误检区域！</p>
<p data-block-id="b-c9d80830065848fa">怎样把“尺寸过大的 $C$”也一并筛掉？关键在于同时检查目标紧邻的<strong>外围一圈必须是背景</strong>！<strong>击中—击不中变换（Hit-or-Miss Transform, HMT）</strong>准备一对互不相交的结构元 $(B_1, B_2)$：令 $B_1$ 为 $d\times d$ 实心前景块（规定内部必须“击中”前景 $A$），令 $B_2$ 为紧贴在 $d\times d$ 外围的一圈单像素空心边框（规定外缘一圈必须落入背景 $A^c$，等价于在补集上做腐蚀 $A^c \ominus B_2$），最后对两步结果取交集：</p>
${formula('b-0effee4207634091',H`I \circledast B_{1,2} = (A \ominus B_1) \cap (A^c \ominus B_2),\qquad B_1 \cap B_2 = \varnothing`)}
${cf('ch9-2-hitmiss-fig','hitmiss-example','利用击中—击不中变换在 A = C ∪ D ∪ E 中唯一锁定目标正方形 D 中心的全过程图解')}
<p data-block-id="b-d5661b183f784976">对照上图六个子框可以一目了然地看懂“双保险”筛选机制：在右上补集图 $I^c$ 中做外框腐蚀 $A^c \ominus B_2$ 时，大长方形 $C$ 面积太大、外框 $B_2$ 在 $C$ 内部处处撞上 $C$ 自身，因而 $C$ 内部没有任何位置能通过第二关；小正方形 $E$ 虽然能通过外框背景检查，却早已在第一关 $A \ominus B_1$ 被淘汰；<strong>唯独尺寸不大不小恰好等于 $d\times d$ 的正方形 $D$，其中心点同时通过前景核检验与外圈背景框检验</strong>，在右下角交集图中被单像素精准锁定！若把 $B_1$ 与 $B_2$ 合并画在同一个局部网格里，既不要求为前景也不要求为背景的位置就是第 9.1 节提到的<strong>忽略位置（Don't-care，记作 <code>×</code>）</strong>。凭借“前景 <code>1</code>、背景 <code>0</code>、忽略 <code>×</code>”三种状态，击中—击不中变换还能灵活检测孤立点、细线端点与拐角：</p>
${disclosure('补充小例：如何用 (B₁, B₂) 检测孤立单像素亮点？',H`<p data-block-id="b-ff5aabff45c24163">要寻找 8-邻域全黑的孤立单像素亮点，只需令 $3\times 3$ 窗口中心 $(0,0)$ 属于 $B_1$（要求中心为前景），周围一圈 8 个邻居全部属于 $B_2$（要求四周全为背景）。第一项 $A \ominus B_1 = A$ 保留所有亮像素；第二项 $A^c \ominus B_2$ 挑出周围 8 邻域全黑的位置；两者取交集后，大亮块内部与边缘像素因邻居含亮像素被淘汰，唯独孤立单像素亮点被精准保留。</p>`)}
${quiz('morph-idempotent','开运算的幂等性 (A∘B)∘B = A∘B 表示什么含义？',['一次开运算不会改变原图像','用同一个结构元连续做两次开运算，第二次结果与第一次完全相同','先做开运算再做闭运算一定能恢复原图'],1,'幂等性说明第一次开运算得到的形状已经处处能容纳结构元 B，因此用同一个 B 再做开运算不会产生新的变化；但这既不代表 A∘B = A，也不代表开闭互为逆运算。')}
${lab('hitmiss-lab','前景、背景与忽略位置（×）局部核对','在二值图像上点击不同位置，对照前景要求、背景要求与忽略位置核对击中—击不中输出。')}
${keyCode('b-second-open-core','开运算与击中—击不中孤立点检测',H`se = strel('disk', 3, 0);
O = imopen(BW, se);               % 等价于 imdilate(imerode(BW, se), se)
B1 = false(3); B1(2, 2) = true;   % 中心要求为前景
B2 = ~B1;                         % 周围8邻域要求为背景
H = bwhitmiss(BW, B1, B2);`)}
${fullCode('b-second-open-full','展开完整 MATLAB 代码',H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
se = strel('disk', 3, 0);
E = imerode(BW, se);
O = imdilate(E, se);
B1 = false(3); B1(2, 2) = true;
B2 = ~B1;
H = bwhitmiss(BW, B1, B2);
subplot(1, 3, 1); imshow(E); title('腐蚀');
subplot(1, 3, 2); imshow(O); title('开运算');
subplot(1, 3, 3); imshow(H); title('孤立亮点匹配');`,'代码需要 Image Processing Toolbox。')}
`));

cp('9','3','reconstruction','边界、连通分量与孔洞填充','形态学边界提取 · 像素网格连通分量抽取 · 洞内种子孔洞填充',reading(H`
<p data-block-id="ch9-3-hook">把基本的腐蚀、膨胀与集合差、集合交组合起来，就能搭建出一系列简洁而严密的二值形态学算法。本节先通过具体网格与人像实例看一步到位的<strong>形态学边界提取</strong>，再回到像素方格图上，循序渐进地拆解<strong>“膨胀 + 取交集”条件迭代公式</strong>如何先提取目标连通分量、再自然迁移到封闭孔洞填充。</p>

<h2 data-block-id="ch9-3-boundary">形态学边界提取</h2>
<p data-block-id="b-25e92af5cf384e8c">第 9.1 节提到，用含原点的结构元 $B$ 腐蚀前景 $A$ 时，深藏在目标内部的像素全部保留，唯独最外圈紧挨着背景的那一层像素被剥除。因此，直接用原集合 $A$ 减去腐蚀后的内核 $A \ominus B$，留下的恰好就是目标的<strong>内部边界</strong>：</p>
${formula('b-02b88d5648944c42',H`\beta(A) = A - (A \ominus B)`)}
<p data-block-id="b-23d470c0cdec496a">下图左半部分在像素网格上展示了这一过程：用 $3 \times 3$ 全 1 方形结构元 $B$ 腐蚀集合 $A$ 后，四周贴边像素及凹口边缘像素被消去得到 $A \ominus B$，再做差集 $A - (A \ominus B)$ 即获得连续的单像素宽闭合内边界（由于采用 8-邻域方形 $B$ 腐蚀，所得边界满足 8-连通单像素厚度；若换用 $5\times 5$ 结构元，则会剥出宽度为 2 像素的粗边界带）。右半部分给出了二值人像剪影提取单像素轮廓的实际效果：</p>
<div class="image-pair">${cf('ch9-3-bound-grid','boundary-grid-example','像素网格上的边界提取过程：原前景 A、3×3 结构元 B、腐蚀结果 A ⊖ B 与差集边界 β(A)')}${cf('ch9-3-bound-portrait','boundary-portrait-example','二值人像剪影原图（左）与经 β(A) = A − (A ⊖ B) 提取出的单像素宽内轮廓（右）')}</div>

<h2 data-block-id="b-d9d75d171bf84dde">像素网格上的连通分量抽取：每一步“先膨胀、再与原图取交”</h2>
<p data-block-id="b-514b4a46b62449ad">现在来看像素网格上的一个核心问题：假设二值图像 $I$ 中包含若干个互不相连的前景连通分量，我们已经知道其中一个连通分量 $A$ 内部的某一个起始像素坐标，记作单点集合 $X_0$。怎样从 $X_0$ 出发，只靠形态学运算把<strong>整个连通分量 $A$</strong> 一格不落地找出来，同时绝不蔓延到背景或其他连通分量上去？</p>
<p data-block-id="b-8c230d19eb124a01">如果只反复做普通膨胀 $X_{k-1} \oplus B$，涂色区域会一圈圈无休止地向四周背景扩散，最终吞没整张网格。解决之道是在<strong>每一次膨胀之后，立刻与原图像 $I$ 做一次交集运算</strong>，把越出前景边界的像素全部拦回来：</p>
${formula('b-956c7868cb554d6a',H`X_k = (X_{k-1} \oplus B) \cap I,\qquad k = 1, 2, 3, \dots`)}
${cf('ch9-3-cc-fig','cc-grid-schematic','从已知前景点 X₀ 出发提取 8-连通分量 A 的像素网格迭代过程（结构元 B 取 3×3 方形，至 k = 6 收敛）')}
<p data-block-id="ch9-3-cc-explain">对照上方像素网格示意图追踪迭代轨迹：第 1 步以 $3\times 3$ 方形结构元 $B$（对应 8-连通；若要求提取 4-连通分量则改用十字形 $B$）对单点 $X_0$ 膨胀得到一个 $3\times 3$ 方块，随即执行 $\cap I$ 删去落在白色背景格上的越界点，只留下属于前景的 4 个格子构成 $X_1$；接着由 $X_1$ 继续膨胀并取交集得到 $X_2, X_3, \dots$，涂色区域就像水流顺着前景管道蔓延一样填满整个连通体；到第 6 步后，再做 $(X_6 \oplus B) \cap I$ 已不再增加任何新像素（即 $X_7 = X_6$），算法自动停机，此时 $X_6$ 就是完整提取出的连通分量 $A$！在下方交互网格中，你可以点击任意前景格指定起始点 $X_0$，一步步对照“上一步 $X_{k-1}$ → 膨胀 $X_{k-1} \oplus B$（红叉标出越界格）→ 与 $I$ 取交集得到 $X_k$”的完整细节：</p>
${lab('cc-grid-lab','像素网格演示：从起始点逐步抽取连通分量','点击左图任意灰蓝前景格选定起点 X₀，逐步观察每一次膨胀如何越界、交集 ∩ I 又如何将其精准拦回。')}

<h2 data-block-id="b-3974856f858f4764">举一反三：给定洞内起始点的孔洞填充</h2>
<p data-block-id="b-70ff33cfb424416e">彻底弄懂了连通分量抽取之后，不妨思考一个高度对称的问题：如果二值图像 $I$ 里有一个由 8-连通前景墙壁围成的封闭<strong>孔洞（Hole）</strong>，并且已经给定了<strong>位于该孔洞内部的一个背景起始点 $X_0$</strong>，怎样把这个孔洞填满前景像素？</p>
<p data-block-id="b-91c140035f5d49bb">仔细一想，孔洞本身不就是<strong>前景补集 $I^c$ 中的一个背景连通区域</strong>吗！只要把刚才公式里的约束围栏从原图 $I$ 换成<strong>补集 $I^c$</strong>，同时把结构元 $B$ 选为 <strong>4-连通十字形</strong>（防止生长时沿着前景墙壁的斜对角缝隙漏到墙外去！），就能用完全相同的迭代结构让种子在洞内膨胀蔓延：</p>
${formula('ch9-3-hole-formula',H`X_k = (X_{k-1} \oplus B) \cap I^c,\qquad k = 1, 2, 3, \dots`)}
${cf('ch9-3-hole-fig','hole-grid-schematic','给定洞内一点 X₀ 的迭代孔洞填充网格图解：以补集 Iᶜ 为约束围栏迭代至 X₈ 收敛，最后取并集 X₈ ∪ I 完成填孔')}
<p data-block-id="b-8c2f14b351cf49d3">每一次十字膨胀 $X_{k-1} \oplus B$ 试图向外扩张时，凡是撞上前景墙壁 $I$ 的格子都不属于补集 $I^c$，因此被 $\cap I^c$ 牢牢挡在墙内；当迭代至 $X_k = X_{k-1}$ 收敛停机时，$X_k$ 就恰好装满了这整个封闭孔洞，最后只需将它与原图取并集 $X_k \cup I$，孔洞便填充完毕！在下方交互网格中点击不同孔洞内部的白格设置起点 $X_0$，亲手逐步验证十字膨胀撞墙拦截与并集合成的全过程：</p>
${lab('hole-grid-lab','像素网格演示：给定洞内一点的迭代孔洞填充','点击左侧“8”字环或右侧小环内部的白色洞格设定 X₀，逐步核对十字膨胀、补集拦截 ∩ Iᶜ 与最终并集 Xₖ ∪ I。')}
${extBox('ch9-3-auto-fill-ext','工程拓展：未知孔洞位置时如何全自动填平所有孔洞？',H`<p data-block-id="ch9-3-auto-fill-text">如果一幅图像里有成百上千个孔洞，总不能人工去每个洞里点一下种子。工程函数（如 MATLAB 的 <code>imfill(BW, 'holes')</code>）采用了一个极巧的<strong>逆向灌水思路</strong>：与其找内部孔洞，不如把起始点 $X_0$ 设在<strong>整幅图像的四条外边框背景</strong>上，仍在补集 $I^c$ 约束下用 4-连通十字 $B$ 迭代 $(X_{k-1} \oplus B) \cap I^c$ 直至收敛——这就找出了所有与外界连通的外部背景；最后对这张“外部可达背景”整体<strong>取一次补集</strong>，原前景连同所有滴水不进的内部封闭孔洞便一次性全部填平！这种“以标记为起点、在掩膜约束下反复膨胀取交直至收敛”的通用算子统称为<strong>形态学重建（Morphological Reconstruction）</strong>。</p>${cf('ch9-3-auto-fill-gif','auto-hole-fill-anim','全自动孔洞填充动态演示：从四周边框背景 F 出发沿补集 Iᶜ 逐步条件膨胀漫满外部可达背景，收敛后取补集 H 一次性填平全部内部封闭孔洞')}`)}
${keyCode('b-second-fill-core','MATLAB 中的单种子条件膨胀填孔与全自动填孔',H`% 1. 给定洞内起点 (r0, c0) 的条件膨胀迭代填孔
B = [0 1 0; 1 1 1; 0 1 0];        % 4-连通十字结构元
X = false(size(BW)); X(r0, c0) = true;
while true
    X_next = imdilate(X, B) & ~BW; % X_k = (X_{k-1} ⊕ B) ∩ I^c
    if isequal(X_next, X), break; end
    X = X_next;
end
BW_single_filled = X | BW;        % 收敛后取并集 X_k ∪ I

% 2. 工程内置全自动填平全部封闭孔洞
BW_all_filled = imfill(BW, 'holes');`)}
${fullCode('b-second-fill-full','展开完整 MATLAB 代码',H`clear; close all;
BW = false(11, 11);
BW(2, 3:4) = true; BW(3:4, [2 5]) = true; BW(5:6, [3 5]) = true;
BW(7:8, [2 6]) = true; BW(9, 2:5) = true; % 构造闭合孔洞网格 I
B = [0 1 0; 1 1 1; 0 1 0];
X = false(size(BW)); X(3, 3) = true;      % 洞内已知起始点 X_0
while true
    X_next = imdilate(X, B) & ~BW;
    if isequal(X_next, X), break; end
    X = X_next;
end
filled = X | BW;
subplot(1, 3, 1); imshow(BW, 'InitialMagnification', 'fit');     title('原图 I');
subplot(1, 3, 2); imshow(X, 'InitialMagnification', 'fit');      title('收敛洞内集 X_k');
subplot(1, 3, 3); imshow(filled, 'InitialMagnification', 'fit'); title('填孔结果 X_k ∪ I');`,'代码需要 Image Processing Toolbox。')}
`));

cp('9','4','skeleton','凸包、细化与骨架 *','选学拓展（非考试范围） · 凸包与迭代细化 · 草原火模型与多尺度骨架重建',reading(H`
<p data-block-id="ch9-4-hook"><em>（注：本节标题带 <code>*</code> 号，属于形状分析选学拓展内容，不在课程考试范围内。）</em>在指纹识别、手写字符分析或血管网络测量中，粗细不均的区域掩膜往往包含大量冗余像素：我们有时关心目标的整体外包络（忽略局部凹陷），有时则希望把宽窄不一的笔画浓缩成单像素宽的中心轴线。围绕这一需求，形态学提供了三种保留不同几何信息的形状抽象工具：<strong>凸包（Convex Hull）</strong>、<strong>细化（Thinning）</strong>与<strong>形态学骨架（Skeleton）</strong>。</p>

<h2 data-block-id="ch9-4-hull-thin">凸包与迭代细化</h2>
<p data-block-id="b-308b77ec2f5a44dd">如果平面集合内任意两点连成的线段都完全落在该集合内部，就称它是<strong>凸集</strong>；包含目标 $A$ 的最小凸集称为 $A$ 的<strong>凸包</strong>。直观地说，凸包就像在目标外围套上一根绷紧的橡皮筋，把所有向内凹陷的海湾全部拉平。用凸包减去原目标（凸缺，Convex Deficiency），就能定量刻画物体边缘凹陷的位置与大小。</p>
<p data-block-id="b-88e57e6d231e44ac">与向外填平凹陷相反，<strong>细化（Thinning）</strong>旨在像剥洋葱一样从外向内逐层削去边界像素，把粗条纹压缩成单像素连通细线。它借助第 9.2 节的击中—击不中变换定义单步剥离 $A \otimes B = A - (A \circledast B)$：算法准备北、东北、东、东南……共 8 个方向的边界判定模板 $B^{(1)}, \dots, B^{(8)}$，每一轮按顺序检查——只要某个边界像素被删掉后<strong>既不会切断局部连通性、也不会缩短已有细线的端点</strong>，就将它安全剥除，如此循环迭代直到整幅图不再变化。</p>

<h2 data-block-id="b-cbebb4d9fe4243da">形态学骨架：草原火燃烧与多尺度精确重建</h2>
<p data-block-id="ch9-4-grassfire">细化得到的中心线虽然紧凑，却丢掉了目标原本“哪里粗、哪里细”的厚度信息。<strong>骨架（Skeleton / Medial Axis）</strong>则从几何内切圆与传播时间的角度定义中轴：可以用著名的<strong>草原火模型（Grassfire Model）</strong>来比喻——假设在目标的全部外边界同时点火，火线以恒定速度向内部均匀蔓延，两条或多条火线迎面相遇并熄灭的轨迹就是骨架；也可以等价看作目标内部所有<strong>最大内切圆（Maximal Inscribed Disks）</strong>圆心的集合，每个圆心同时记录着内切圆半径（即到边界的最短距离）。</p>
${cf('b-a6dee514a54140b5','C9-105-02','用最大内切圆圆心轨迹解释目标骨架（中轴）的几何含义')}
<p data-block-id="b-8ebf058563fb409a">在离散网格上，Lantuéjoul 给出了用逐层腐蚀与开运算构造<strong>形态学骨架子集 $S_k(A)$</strong> 的公式（其中 $A \ominus kB$ 表示用结构元 $B$ 连续腐蚀 $k$ 次，$K$ 是目标被彻底腐蚀为空集前的最后一层深度）：</p>
${formula('b-e1bbf4b119e64a3a',H`S_k(A) = (A \ominus kB) - \bigl[(A \ominus kB) \circ B\bigr],\qquad S(A) = \bigcup_{k=0}^{K} S_k(A)`)}
<p data-block-id="b-425f95dc65f04ad6">式中的减法非常精妙：$A \ominus kB$ 是剥去 $k$ 层后的剩余核，而对它做一次开运算 $(A \ominus kB) \circ B$ 会抹掉这一层上“再窄一点就会消失”的脊线尖端；两者相减，恰好提取出<strong>尺度（厚度等级）为 $k$ 的骨架层 $S_k(A)$</strong>。更妙的是，只要我们分开保存每一层 $S_k(A)$ 及其尺度标签 $k$，把每一层各自用 $B$ 膨胀 $k$ 次再取并集，就能<strong>一像素不差地完全重建原形状 $A$</strong>：</p>
${formula('ch9-4-recon-formula',H`A = \bigcup_{k=0}^{K} (S_k(A) \oplus kB)`)}
<p data-block-id="ch9-4-lab-lead">如果把各层直接合并成单张二值图 $S(A)$ 而丢掉层号 $k$，粗细信息就会丢失。下面在分层实验中逐层查看 $S_k(A)$，再观察按对应尺度膨胀合并后如何完整复原原始目标：</p>
${lab('skeleton-layer-lab','骨架层与原形状重建','逐层查看 Sₖ，再把每层按对应尺度膨胀并取并集，验证多尺度骨架的无损形状重建。')}
${keyCode('b-second-thin-core','MATLAB 中的凸包与拓扑保持细化',H`hull = bwconvhull(BW);
T1 = bwmorph(BW, 'thin', 1);     % 细化 1 轮
T5 = bwmorph(BW, 'thin', 5);     % 细化 5 轮
T  = bwmorph(BW, 'thin', Inf);   % 迭代细化至收敛`)}
${fullCode('b-second-thin-full','展开完整 MATLAB 代码',H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
hull = bwconvhull(BW);
T1 = bwmorph(BW, 'thin', 1);
T5 = bwmorph(BW, 'thin', 5);
T  = bwmorph(BW, 'thin', Inf);
subplot(2, 2, 1); imshow(hull); title('凸包');
subplot(2, 2, 2); imshow(T1);   title('细化 1 轮');
subplot(2, 2, 3); imshow(T5);   title('细化 5 轮');
subplot(2, 2, 4); imshow(T);    title('细化至稳定');`,'代码需要 Image Processing Toolbox。')}
`));

cp('9','5','gray-morphology','灰度形态学与背景校正','三维灰度地形削峰填谷 · 白顶帽与黑底帽背景校正 · 形态学粒度测定',reading(H`
<p data-block-id="ch9-5-hook">前面四节处理的都是非黑即白的二值掩膜。但回到第 1.2 节留下的真实难题——那张<strong>上方偏亮、下方偏暗的米粒灰度图</strong>：如果我们还没分割出二值图，正困在“照明不均导致单一阈值顾此失彼”的第一步，形态学能不能直接在灰度图上帮我们把倾斜的背景照明剥离出来？答案是肯定的：把二值的集合包含关系推广成局部极值，我们就进入了<strong>灰度形态学（Grayscale Morphology）</strong>。</p>

<h2 data-block-id="ch9-5-flat-se">平坦结构元与三维灰度地形：腐蚀、膨胀、开削峰与闭填谷</h2>
<p data-block-id="b-e40529f2ae8748fe">把灰度图像 $f(x,y)$ 想象成一座高低起伏的<strong>三维地形曲面</strong>：高灰度亮像素是高耸的山峰，低灰度暗像素是幽深的沟谷。对于最常用的<strong>平坦结构元（Flat SE，仅指定邻域支撑形状 $B$、不额外增减高度）</strong>，二值腐蚀“要求全部为 1（取逻辑与）”自然推广为在邻域内<strong>取最小值</strong>，二值膨胀“只要有一个为 1（取逻辑或）”自然推广为在反射邻域内<strong>取最大值</strong>：</p>
${formula('ch9-5-flat-formula',H`(f \ominus B)(x,y) = \min_{(s,t) \in B} f(x+s,\, y+t),\qquad (f \oplus B)(x,y) = \max_{(s,t) \in B} f(x-s,\, y-t)`)}
<p data-block-id="b-697b2f55feab4068">例如窗口内三个像素灰度为 $40, 80, 120$，平坦腐蚀输出 $40$（削弱亮峰、扩大暗谷，画面整体变暗），平坦膨胀输出 $120$（扩张亮峰、挤窄暗谷，画面整体变亮）。在此基础上，灰度开运算 $f \circ B = (f \ominus B) \oplus B$ 与灰度闭运算 $f \bullet B = (f \oplus B) \ominus B$ 在三维地形曲面上呈现出极为直观的“削峰填谷”几何画面：</p>
<ul data-block-id="ch9-5-surface-ball">
  <li><strong>灰度开运算 $f \circ B$（自下托举——削去窄亮尖峰）</strong>：相当于拿一个直径与 $B$ 相同的平顶圆柱，从灰度地形曲面的<strong>下方往上顶</strong>——圆柱顶不进去的窄亮尖峰（例如比结构元小的亮米粒、高光碎笔触）会被整整齐齐地削去，只留下宽阔缓慢起伏的大尺度底座！</li>
  <li><strong>灰度闭运算 $f \bullet B$（自上压下——填平窄暗深谷）</strong>：相当于拿同一个平底圆柱从地形曲面的<strong>上方往下压</strong>——圆柱压不下去的窄暗沟槽、深色细笔触或暗孔会被填平！</li>
</ul>
${cf('ch9-5-1d-fig','gray-1d-open-close','一维灰度剖面上的平坦结构元示意：开运算自下往上托举削平窄峰，闭运算自上往下紧压填平窄谷')}
<p data-block-id="ch9-5-3d-lead">在下方三维地形实验中切换腐蚀、膨胀、开运算与闭运算，并按住鼠标自由旋转斜视角三维网格（橙色细网格标示原地形轮廓），直观对比窄亮峰在哪一步被齐根削平、窄暗沟又在哪一步被填满；随后在莫奈名作《撑阳伞的女人》的两个尺度递增实验中，观察不断加大结构元尺寸时开运算如何逐级抹去亮笔触、闭运算又如何逐级抹去暗阴影乃至整把阳伞：</p>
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
${keyCode('b-second-background-core','白顶帽、黑底帽照明校正与粒度测定核心代码',H`% 1. 暗背景亮目标（米粒）：白顶帽校正
J_top = imtophat(I_rice, strel('disk', 12, 0));    % 等价于 I - imopen(I, se)

% 2. 亮背景暗目标（金属垫片）：黑底帽提取
J_bot = imbothat(I_washer, strel('disk', 18, 0));  % 等价于 imclose(I, se) - I

% 3. 粒度测定：统计不同半径开运算的表面灰度差
s = zeros(1, 21);
for r = 0:20
    opened = imopen(I_dowels, strel('disk', r, 0));
    s(r + 1) = sum(opened(:));
end
gran_spectrum = -diff(s);`)}
${fullCode('b-second-background-full','展开完整 MATLAB 代码',H`clear; close all;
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
subplot(2, 2, 4); imshow(bot_res, [0 1]);  title('黑底帽结果');`,'代码需要 Image Processing Toolbox。')}
${disclosure('拓展阅读：非平坦结构元（Non-flat SE）',H`<p data-block-id="b-366a9dd150bb488b">一般化的非平坦结构元不仅指定邻域支撑集合 $B$，还为每个偏移赋予一个高度函数 $b(z)$（例如半球形探针）。此时腐蚀与膨胀分别定义为：</p>
${formula('b-b57b984a2d8549f5',H`(f \ominus b)(x) = \min_{z \in B}\bigl[f(x + z) - b(z)\bigr],\qquad (f \oplus b)(x) = \max_{z \in B}\bigl[f(x - z) + b(z)\bigr]`)}
<p data-block-id="b-7a39838169a04ccf">当支撑域内高度恒为 $b(z) = 0$ 时，就退化为本节正文介绍的平坦结构元。注意区分二值支撑矩阵中的逻辑 <code>1</code>（代表该偏移属于 $B$）与高度值 $b(z) = 0$，避免把支撑掩膜误加成灰度偏移。</p>
`)}
`));
