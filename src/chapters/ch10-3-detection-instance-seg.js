/* 第 10-3 章：目标检测与实例分割（5 节结构版：路线总览 · R-CNN 两阶段演进 · YOLO 单阶段演进 · ViT/DETR 集合预测 · 病理高密度实例分割） */
'use strict';

cp('10-3','1','detection-instance-basics','从语义掩膜到个体实例：问题界定、检测头基石与技术路线总览 *','四类场景解析任务对比 · 四大技术路线全景地图 · 边界框回归与 GIoU 牵引机理 · NMS 去重及其拥挤盲区',reading(H`
<p data-block-id="b-ch10-3-1-hook">在 <a href="#supervised-sam-segmentation">第 10-2.6 节</a>中，U-Net 等有监督编码—解码网络解决了“每个像素属于哪一种类别”的语义分割问题，而分割大模型 SAM 则实现了“用户在目标上点一个点或拉一个框，模型切出对应掩膜”的交互式分割。然而在自动驾驶行人避障、工业传送带零件计数以及数字病理切片细胞核定量分析中，我们面临一个更进一步的现实问题：<strong>在没有任何人工点击提示的前提下，如果五名行人并排重叠站立、或者上百颗肿瘤细胞核紧密挤压在一起，普通语义分割会把它们连成同一大片前景连通域——计算机究竟怎样才能自动数清画面里有几个独立目标、定出各自的位置与类别，并把每个个体的像素轮廓单独切分出来？</strong></p>

<h2 data-block-id="b-ch10-3-1-tasks-h2">1. 四类目标级视觉解析任务的清晰边界</h2>
<p data-block-id="b-ch10-3-1-tasks-lead">围绕“是否区分同类不同个体”以及“输出外接矩形框还是像素级掩膜”，现代计算机视觉将场景解析划分为四项递进任务（对照下图 a–d）：</p>
${cf('b-ch10-3-1-fig','ch10-3-four-tasks-compare','同一粘连多目标场景下的四类视觉解析任务输出差异：(a) 语义分割只分像素类别而不区分同类个体；(b) 目标检测为每个可数个体输出外接矩形框与类别得分；(c) 实例分割为每个独立前景个体输出专属像素掩膜；(d) 全景分割同时统合可数前景个体（Things）与不可数背景材质区域（Stuff）')}
<ul data-block-id="b-ch10-3-1-task-list">
  <li><strong>语义分割（Semantic Segmentation，图 a）</strong>：为每个像素分配类别标签，<strong>不区分同一类别的不同个体</strong>——彼此挨擦的三枚同类球体直接合并为同一连通域。</li>
  <li><strong>目标检测（Object Detection，图 b）</strong>：定位画面中所有感兴趣的可数个体，为每个个体输出一个<strong>轴对齐外接矩形框（Bounding Box，由中心与宽高 $[x_c, y_c, w, h]$ 或左上右下角点 $[x_1, y_1, x_2, y_2]$ 参数化）</strong>及类别置信度。</li>
  <li><strong>实例分割（Instance Segmentation，图 c）</strong>：目标检测与语义分割的交汇——针对可数前景对象（常称 <strong>Things</strong>，如人、车、细胞核），<strong>既要区分每一个独立个体并判别类别，又要为每个个体输出精确贴合边界的二值掩膜</strong>。</li>
  <li><strong>全景分割（Panoptic Segmentation，图 d）</strong>：将前景与背景统合在同一张无重叠图谱上——对天空、道路、托盘等不可数的背景材质区域（常称 <strong>Stuff</strong>）只赋语义类别，对可数前景对象（<strong>Things</strong>）同时赋予语义类别与唯一的个体编号。</li>
</ul>

${disclosure('扩展阅读：如何定量评价目标检测与实例/全景分割的好坏？（mAP 与全景质量 PQ）',H`
<p data-block-id="b-ch10-3-1-pq-ext">在目标检测与实例分割基准（如 COCO）中，最常用的指标是<strong>平均精度均值（mAP）</strong>：只有当预测框（或预测掩膜）与真值之间的<strong>交并比 $\mathrm{IoU}(A,B) = \frac{|A\cap B|}{|A\cup B|}$</strong> 跨过设定门限（如 $0.50$ 或更严苛的 $0.75$）且类别正确时才算一次有效检出（TP），在 $[0.50 : 0.05 : 0.95]$ 共 $10$ 个阈值上对各类的精确率—召回率曲线下面积（AP）取平均即得 $\mathrm{mAP}@[0.5:0.95]$。</p>
<p data-block-id="b-ch10-3-1-pq-ext2">而在全景分割与病理细胞核实例分割竞赛中，学术界普遍采用物理含义更透明的<strong>全景质量（Panoptic Quality, PQ，Kirillov et al. CVPR 2019）</strong>：对同一类别，凡满足掩膜 $\mathrm{IoU}(p, g) \gt 0.5$ 的预测 $p$ 与真值 $g$ 自动构成严格唯一的一对一匹配（记入 $\mathrm{TP}$，数学上可证 $\mathrm{IoU}\gt 0.5$ 不可能出现二抢一），多余误报记入 $\mathrm{FP}$，漏检真值记入 $\mathrm{FN}$。$\mathrm{PQ}$ 可干净地拆解为“抠得准不准”与“找得全不全”两项因子的乘积：</p>
${formula('b-ch10-3-1-pq-eq',H`\mathrm{PQ} = \underbrace{\frac{\displaystyle\sum_{(p,g)\in\mathrm{TP}} \mathrm{IoU}(p, g)}{|\mathrm{TP}|}}_{\mathrm{SQ}\text{（分割质量：已检出实例的平均掩膜 IoU）}} \times \underbrace{\frac{|\mathrm{TP}|}{|\mathrm{TP}| + \frac{1}{2}|\mathrm{FP}| + \frac{1}{2}|\mathrm{FN}|}}_{\mathrm{RQ}\text{（识别质量：个体级检出 } F_1 \text{ 分数）}}`)}`)}

<h2 data-block-id="b-ch10-3-1-head-core">2. 全章技术路线总览：从固定特征图通往不定长个体集合的四条大道</h2>
<p data-block-id="b-ch10-3-1-head-p1">深入任何具体模型之前，不妨先想明白一道最本质的架构难题：无论是卷积主干（ResNet、CSPNet）还是视觉 Transformer，主干网络提取出的特征张量永远是<strong>尺寸规则固定</strong>的三维网格 $\mathcal{F} \in \mathbb{R}^{C\times H'\times W'}$；可一张输入图片里可能空无一物（$0$ 个目标），也可能有 $3$ 辆汽车，或是挤着 $800$ 颗细胞核！<strong>所谓“任务头（Task Head）设计”，本质上就是设计一套巧妙的解码结构与监督机制，把固定大小的网格特征翻译成个数不定、彼此分离的个体集合。</strong></p>
<p data-block-id="b-ch10-3-1-routes-lead">纵观近十年深度学习视觉的演进，研究者一共开辟出<strong>四条逻辑迥异的技术路线</strong>，这也正是本章后续四节的展开脉络：</p>

<figure data-block-id="b-ch10-3-1-routes-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 226" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第10-3章目标检测与实例分割四大技术路线全景地图">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Route 1 -->
    <rect x="14" y="14" width="358" height="92" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="193" y="36" font-size="12.2" font-weight="700" fill="#176d67">路线一 · 两阶段“先提议候选框、再裁剪精修”（10-3.2 节）</text>
    <text x="193" y="56" font-size="10.2" fill="#223e37">代表：<tspan font-weight="700">R-CNN → Fast R-CNN → Faster R-CNN → Mask R-CNN</tspan></text>
    <text x="193" y="75" font-size="9.9" fill="#466960">第一级 RPN 先从全图筛出数百个感兴趣区域（RoI），第二级用</text>
    <text x="193" y="92" font-size="9.9" fill="#466960">RoIAlign 精确对齐局部特征，并联完成细分类、框精修与单目标抠图</text>

    <!-- Route 2 -->
    <rect x="388" y="14" width="358" height="92" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="567" y="36" font-size="12.2" font-weight="700" fill="#27477a">路线二 · 单阶段“全图多尺度网格一步直出”（10-3.3 节）</text>
    <text x="567" y="56" font-size="10.2" fill="#1f3456">代表：<tspan font-weight="700">YOLOv1 → v3 → v5 → YOLOX/v8 → v10 及 YOLO-Seg</tspan></text>
    <text x="567" y="75" font-size="9.9" fill="#3a5278">省去候选框裁剪中间层，在双向特征金字塔各网格点直接并行回归框与类；</text>
    <text x="567" y="92" font-size="9.9" fill="#3a5278">实例分割采用“全图 32 张共享原型掩膜 × 每框 32 个线性系数”极速组装</text>

    <!-- Route 3 -->
    <rect x="14" y="120" width="358" height="92" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="193" y="142" font-size="12.2" font-weight="700" fill="#9c4c27">路线三 · Transformer 查询集合一对一预测（10-3.4 节）</text>
    <text x="193" y="162" font-size="10.2" fill="#473226">代表：<tspan font-weight="700">DETR → Deformable / RT-DETR → Mask2Former</tspan></text>
    <text x="193" y="181" font-size="9.9" fill="#6f5344">派出 N 个可学习 Object Queries 经自注意力全局分工认领目标，训练期用</text>
    <text x="193" y="198" font-size="9.9" fill="#6f5344">匈牙利算法一对一排座，从源头淘汰手工锚框与 NMS 后处理，统一各类分割</text>

    <!-- Route 4 -->
    <rect x="388" y="120" width="358" height="92" rx="7" fill="#f3effa" stroke="#6b52ae" stroke-width="1.6"/>
    <text x="567" y="142" font-size="12.2" font-weight="700" fill="#523a96">路线四 · 高密度无框像素几何场与自动提示大模型（10-3.5 节）</text>
    <text x="567" y="162" font-size="10.2" fill="#322653">代表：<tspan font-weight="700">HoVer-Net / NeXt · Cerberus · CellViT · Cellpose · CellSAM</tspan></text>
    <text x="567" y="181" font-size="9.9" fill="#56477e">针对百核紧贴与强非凸细胞外接框失效，直接回归像素质心距离断崖或</text>
    <text x="567" y="198" font-size="9.9" fill="#56477e">热扩散拓扑流场切分任意数量实例，或以检测查询头自动生成框提示驱动 SAM</text>
  </g>
</svg>
<figcaption>现代目标检测与实例分割的四大技术范式全景：前两条依托卷积空间网格（两阶段求精 vs. 单阶段求快），第三条依托全局查询集合匹配淘汰 NMS，第四条专攻超高密度粘连与非凸生物医学对象</figcaption>
</figure>

<h2 data-block-id="b-ch10-3-1-losses-h2">3. 读懂检测头的三块通用基石：框参数化、GIoU 牵引损失与 NMS 去重</h2>
<p data-block-id="b-ch10-3-1-anchor-p">在进入具体网络代际之前，先用几何直觉打通几乎所有检测器都绕不开的三个基础环节：</p>
<ul data-block-id="b-ch10-3-1-bricks">
  <li><strong>（1）边界框怎么预测？从“参考锚框微调”到“网格点直测四边距”</strong>：直接让神经网络输出像素绝对坐标（如 $[312, 148, 490, 380]$）很难稳定收敛。早期检测器（如 Faster R-CNN、YOLOv3/v5）采用<strong>有锚框（Anchor-Based）</strong>策略：在特征图每个格子中心预先摆好几组常见大小和长宽比的虚线参考框（<strong>锚框 Anchors</strong>），网络只需预测真实框相对于锚框的微小平移与缩放比例。近年现代检测器（如 FCOS、YOLOX、YOLOv8）则进一步简化为<strong>无锚框（Anchor-Free）</strong>策略：省去人工预设锚框，凡落在目标内部的特征网格点，直接预测该点到目标左、上、右、下四条边界的距离 $(l, t, r, b)$。</li>
  <li><strong>（2）预测框偏了怎么惩罚？为什么必须从 $L_1$ 和普通 $\mathrm{IoU}$ 升级到 $\mathrm{GIoU}$？</strong>对照下图可以一目了然地看到早期框损失的两处几何缺陷：其一，若直接拿四个坐标算 $L_1$ 绝对差（下图 a），小目标与大目标就算承受完全相同的 $L_1=2.4$ 像素偏差，小目标早已歪出大半（$\mathrm{IoU}=0.29$），大目标却仍重合良好（$\mathrm{IoU}=0.60$）；其二，若改用天然具备尺度不变性的交并比损失 $\mathcal{L}_{\mathrm{IoU}} = 1 - \frac{|A\cap B|}{|A\cup B|}$，一旦训练初期预测框 $B$ 与真值框 $A$ <strong>完全不相交</strong>（下图 b，$|A\cap B|=0$），无论两框相隔十万八千里还是只差半毫米，$\mathcal{L}_{\mathrm{IoU}} \equiv 1$ 恒为死水一潭的常数，<strong>反向传播梯度恒等于 $0$</strong>，网络根本不知道该往哪边挪框！</li>
</ul>
${cf('b-ch10-3-1-giou-fig','ch10-3-giou-geometry','边界框回归损失的几何机理对照：(a) 坐标 L₁ 误差忽略了目标自身尺度，相同坐标偏差在小目标上造成的相对失真远大于大目标；(b) 两框不相交时标准 IoU 恒为 0 导致梯度断流，而 GIoU 借助同时包住两框的最小外接闭包矩形 C 提供把预测框拉向真值框的连续梯度')}
<p data-block-id="b-ch10-3-1-giou-p">为打破不相交时的零梯度死区，Rezatofighi 等人（CVPR 2019）提出<strong>广义交并比（GIoU）</strong>：找出同时包住真值框 $A$ 与预测框 $B$ 的<strong>最小外接闭包矩形 $C$</strong>（上图 b 橙色虚线框），在 $\mathrm{IoU}$ 基础上减去闭包框内“既不属于 $A$ 也不属于 $B$ 的空隙面积占比”：</p>
${formula('b-ch10-3-1-giou-eq',H`\mathrm{GIoU}(A, B) = \mathrm{IoU}(A, B) - \frac{|C \setminus (A\cup B)|}{|C|} \in (-1,\, 1],\qquad \mathcal{L}_{\mathrm{GIoU}} = 1 - \mathrm{GIoU}(A, B)`)}
<p data-block-id="b-ch10-3-1-nms-p">这样一来，即便两框毫不相交，两框离得越远则闭包框 $C$ 里的空隙占比越大（$\mathrm{GIoU}\to -1$）；最小化 $\mathcal{L}_{\mathrm{GIoU}}$ 就会迫使网络极力收缩外接闭包框 $C$，像栓了一根橡皮筋一样把预测框稳稳拉向真值框！</p>
<ul data-block-id="b-ch10-3-1-nms-list">
  <li><strong>（3）一个目标周围冒出一串重叠框怎么办？非极大值抑制（NMS）及其拥挤两难</strong>：在卷积网格检测器中，目标中心附近的相邻好几个网格点往往都会对同一个目标报出高分预测框。推理末尾通常运行贪心<strong>非极大值抑制（Non-Maximum Suppression, NMS）</strong>去重：将同类别预测框按置信度从高到低排队，每次挑出当前最高分框保留，并把所有与它的重叠度 $\mathrm{IoU} \gt \tau_{\mathrm{nms}}$ 的低分框当作“同一目标的重复框”统统删掉。这套规则在目标稀疏时干净利落，但面对<strong>两个真实同类个体紧挨甚至大部分互相遮挡</strong>时便会陷入死结：<strong>阈值 $\tau_{\mathrm{nms}}$ 设低了，会把旁边真实的邻居目标当成重影误杀（漏检）；设高了，又会在同一个目标身上留下好几个重框（虚警）</strong>——这也正是激励后续 DETR（10-3.4 节）、YOLOv10（10-3.3 节）与病理无框距离场（10-3.5 节）持续革新的重要推手。</li>
</ul>

${disclosure('扩展阅读：进阶框回归损失（DIoU / CIoU）与应对正负样本极度悬殊的 Focal Loss',H`
<p data-block-id="b-ch10-3-1-ciou-ext"><strong>1. 从 GIoU 到 DIoU / CIoU（更快拉近中心与对齐长宽比）</strong>：当预测框完全落入大真值框内部时，闭包框 $C$ 就是真值框本身，GIoU 会退化回普通 IoU；此外沿对角方向不相交时，GIoU 往往先缓慢扩大预测框去碰真值框、再收缩对齐。Zheng 等人（AAAI 2020）提出的 <strong>DIoU（Distance-IoU）</strong> 直接在惩罚项中最小化两框中心点欧氏距离平方与闭包框对角线长度平方之比 $\rho^2(\mathbf{b},\mathbf{b}^{gt}) / c^2$，沿直线把框中心拉向真值中心；<strong>CIoU（Complete-IoU）</strong> 在此基础上再叠加一项宽高比一致性惩罚 $\alpha v$，成为当今 YOLOv5/v8/v10 的默认框回归损失。</p>
<p data-block-id="b-ch10-3-1-focal-ext"><strong>2. 为什么单阶段检测需要 Focal Loss？（Lin et al., RetinaNet, ICCV 2017）</strong>：单阶段检测头一次在全图网格上撒下上万个候选位置，其中真正对准前景目标的正样本往往只有十几个，其余 $99.9\%$ 全是一眼就能认出的天空、路面等简单背景！若用普通交叉熵 $-\ln p_t$（$p_t$ 为模型赋予样本真实类别的概率），哪怕每个简单背景只产生 $0.05$ 的微小损失，上万个背景累加起来也会把十几个前景正样本的梯度彻底淹没。<strong>Focal Loss</strong> 在交叉熵前乘上动态调制因子 $(1 - p_t)^\gamma$（常取 $\gamma = 2$）：</p>
${formula('b-ch10-3-1-focal-eq',H`\mathcal{L}_{\mathrm{FL}}(p_t) = -\alpha_t\,(1 - p_t)^\gamma \ln(p_t)`)}
${cf('b-ch10-3-1-focal-fig','ch10-3-focal-loss-curve','Focal Loss 调制曲线：当简单背景已被模型以 p_t > 0.7 高把握判准时，(1 − p_t)^2 将其损失权重自动压缩数十至上百倍，使反向传播火力集中于低置信度难分样本')}
<p data-block-id="b-ch10-3-1-focal-ext2">如上图所示，对已有 $p_t = 0.9$ 把握判准的简单背景，$(1 - 0.9)^2 = \mathbf{0.01}$，权重瞬间衰减 $100$ 倍；而对错判或模棱两可的难分目标（$p_t = 0.1$），$(1-0.1)^2 = 0.81$ 几乎原样保留梯度，从而在不做两阶段采样筛框的前提下化解了极端正负样本失衡。</p>`)}

<p data-block-id="b-ch10-3-1-lab-lead">在下方交互实验中切换两个观察模块：模块①直接拖动红色预测框跨越不相交区域，对比 $L_1$、$\mathrm{IoU}$（留意不相交区恒为 $1.000$ 的零梯度平台）与 $\mathrm{GIoU}/\mathrm{DIoU}$ 的连续变化；模块②在两个紧邻重叠目标场景下调节 NMS 阈值 $\tau_{\mathrm{nms}}$，亲手体验“去重”与“误杀真实邻居”的两难边界：</p>
`)+lab('iou-nms-head-lab','边界框 IoU / GIoU / DIoU 损失特性与重叠目标 NMS 去重实验','模式①拖动红色预测框（从不相交到完全重合），实时对比 L₁、IoU、GIoU 与 DIoU 损失数值；模式②在紧邻双目标场景下调节 NMS 交并比阈值 τ_nms，观察“去重”与“误杀真实邻近目标”的冲突。')+reading(H`
${reviewHeading('b-ch10-3-1-review')}
${quiz('giou-focal-nms-quiz',H`关于目标检测与实例分割中的任务定义、GIoU 框回归损失与贪心非极大值抑制（NMS），下列判断<strong>正确</strong>的是：`,['当预测框与真值框在画面上完全不相交时，标准 IoU 损失 1 − IoU 依然能根据两框间距远近提供非零梯度引导预测框靠近真值框','GIoU 引入同时包住预测框与真值框的最小外接闭包矩形 C 并惩罚空隙占比，解决了两框不相交时标准 IoU 梯度为零的问题；而贪心 NMS 在两个同类真实目标高度重叠时面临低阈值误杀真实邻居、高阈值残留重复框的固有两难','语义分割与实例分割的输出完全相同，都能够把并排紧挨在一起的三名行人切分成三个编号独立的个体掩膜'],1,H`语义分割只区分像素类别、不区分同类不同个体，紧挨的三名行人会连成同一连通域，唯有<strong>实例分割 / 全景分割</strong>能将其拆为独立个体掩膜；两框不相交时 $\mathrm{IoU}\equiv 0$ 导致标准 $\mathcal{L}_{\mathrm{IoU}}\equiv 1$ 梯度断流，<strong>GIoU</strong> 借助压缩最小外接闭包框 $C$ 的空隙提供连续牵引梯度；贪心 <strong>NMS</strong> 仅凭框重叠度删框，因而在密集同类遮挡场景下难以兼顾去重与保真。`)}
`));

cp('10-3','2','rcnn-two-stage-evolution','两阶段检测与实例分割：R-CNN 系列的代际演进 *','R-CNN 逐框卷积瓶颈 · Fast R-CNN 全图特征共享 · Faster R-CNN 可训练 RPN 锚框提议 · Mask R-CNN 的 RoIAlign 与类解耦掩膜头',reading(H`
<p data-block-id="b-ch10-3-2-hook">面对一张可能包含任意大小、任意位置目标的自然图像，人类视觉有一种非常稳健的观察策略：<strong>先快速扫视全图，圈出几十处“看起来像是有东西”的可疑局部区域；再把视线逐一对准这些候选区域，仔细辨认它到底是什么类别、修准它的外框、乃至沿着边缘把它精细抠出来。</strong>这种“先粗筛候选区域（Region Proposals）、再逐区对齐精修”的分步思想，正是以 <strong>R-CNN 家族</strong>为代表的<strong>两阶段（Two-Stage）</strong>范式。从 2014 年到 2017 年短短四年间，R-CNN 系列沿着一条极其清晰的“消除算力瓶颈与消除像素错位”主线完成了四代蜕变：</p>

${table('b-ch10-3-2-roadmap-tbl', ['代际模型', '上一代遗留的核心瓶颈', '本代破局的单一核心架构改进', '性能与能力跃迁'], [
  ['<strong>第一代：R-CNN</strong><br>(CVPR 2014)', '传统 HOG + SVM 手工特征表达力见顶，检测精度长期停滞', '用传统 Selective Search 提 $\\sim 2000$ 个候选框，<strong>逐框裁剪缩放后送入深度 CNN</strong> 提特征分类', '精度跨越式提升，但 $2000$ 次重复卷积导致测单张图耗时长达 <strong>$\\sim 47$ 秒</strong>'],
  ['<strong>第二代：Fast R-CNN</strong><br>(ICCV 2015)', '$2000$ 个重叠候选框重复做卷积，算力与硬盘缓存开销极其庞大', '<strong>整幅图只进一次 CNN 算出共享特征图</strong>，用 <code>RoIPool</code> 抠出各框定长特征，后接<strong>分类 + 框回归并联双头</strong>', 'CNN 推理提速上百倍，但前端 CPU 上的 Selective Search 提框仍需 $2$ 秒，卡住实时瓶颈'],
  ['<strong>第三代：Faster R-CNN</strong><br>(NeurIPS 2015)', '前端候选框提取仍依赖不可学习的慢速传统算法，无法全网 GPU 端到端闭环', '在共享卷积特征图上架设轻量的<strong>区域提议网络（RPN）</strong>，凭多尺度锚框直接回归候选框', '<strong>首次实现全 GPU 端到端两阶段检测</strong>（提速至约 $5\\sim 17\\text{ fps}$），奠定现代两阶段标准骨架'],
  ['<strong>第四代：Mask R-CNN</strong><br>(ICCV 2017)', '只会画粗矩形框而不会切像素掩膜；且 <code>RoIPool</code> 两次取整造成严重像素错位', '以双线性插值 <strong><code>RoIAlign</code></strong> 消除坐标量化误差，并在分类/框回归旁并联第 3 条<strong>类解耦二值掩膜全卷积头</strong>', '掩膜精度跃升逾 $10\\%$，成为高精度<strong>目标检测与像素级实例分割</strong>的通用黄金基线']
])}

<h2 data-block-id="b-ch10-3-2-three-h2">1. 从 R-CNN、Fast R-CNN 到 Faster R-CNN：打通全神经网络提议闭环</h2>
<p data-block-id="b-ch10-3-2-three-lead">对照下方三代原论文架构图，初学者可以非常直观地看清两阶段检测器是如何一步步把外部拼凑模块全部融进单一神经网络的：</p>
${cf('b-ch10-3-2-three-fig','ch10-3-rcnn-three-gens','R-CNN 系列前三代目标检测架构演进：(a) R-CNN 对约 2000 个候选框逐一裁剪缩放、独立运行 CNN；(b) Fast R-CNN 对整图仅做一次卷积提取共享特征图，经 RoIPool 池化后并行驱动分类与边框回归双头；(c) Faster R-CNN 在共享特征图上直接挂载滑动窗口区域提议网络（RPN），借助 k 个多尺度锚框端到端生成高质量候选框')}
<ol data-block-id="b-ch10-3-2-three-steps">
  <li><strong>第一代 R-CNN（上图 a）——“暴力裁剪跑两千遍 CNN”的破冰尝试</strong>：Girshick 等人先调用传统自底向上颜色纹理合并算法（Selective Search）在图像上盲提约 $2000$ 个大小不一的候选矩形框，把每个框强行拉伸成 $227\times 227$ 固定正方形单独送进 AlexNet 提取特征，再外接每个类别独立的线性 SVM 分类器与线性框回归器。训练分多步拼凑、推理一张图要算两千遍 CNN，虽证明了深度特征的威力，却完全无法用于实际工程。</li>
  <li><strong>第二代 Fast R-CNN（上图 b）——“全图只算一次卷积 + 多任务并联双头”</strong>：既然两千个候选框都画在同一张照片上、彼此大片重叠，为什么要算两千遍卷积？Fast R-CNN 改为先把<strong>整幅原图送进主干 CNN 前向计算一次</strong>得到整张共享特征图；随后把每个候选框按比例投射到特征图对应区域，经<strong>感兴趣区域池化层（<code>RoIPool</code>）</strong>划分为固定网格（如 $7\times 7$）取最大值，变成统一长度的特征向量。在末端，网络干净利落地分叉出<strong>两个并联任务头</strong>：一条全连接支路输出 $K+1$ 类（含背景）Softmax 概率，另一条支路输出精细修正四边位置的回归偏移量，首次实现了分类与定位的多任务联合反向传播。</li>
  <li><strong>第三代 Faster R-CNN（上图 c）——用可学习的区域提议网络（RPN）取代传统提框</strong>：Fast R-CNN 把后端识别加速到了几十毫秒，前端 CPU 上的 Selective Search 提框却还要耗费整整 $2$ 秒！Ren、He 等人敏锐地指出：<strong>共享卷积特征图里本来就已经包含了丰富的物体边缘与语义信息，完全可以用几层极轻量的卷积自己提候选框！</strong><br>
  这就是上图 (c) 右侧的<strong>区域提议网络（Region Proposal Network, RPN）</strong>：在共享特征图的每个空间滑窗中心，预先铺设 $k$ 个（默认 $3$ 种面积尺度 $\times 3$ 种宽高比 $= 9$ 个）参考<strong>锚框（Anchors）</strong>，仅用一个 $3\times 3$ 卷积接两条 $1\times 1$ 卷积支路，并行预测每个锚框<strong>“里面到底有没有前景物体”的二分类得分（$2k$ 维，不管具体是什么类）</strong>以及<strong>粗略框位置修正量（$4k$ 维）</strong>。经 NMS 筛出得分最高的前 $300$ 个高质量候选框后，直接在同一张共享特征图上交由第二阶段 Fast R-CNN 头做细粒度分类与精修——整套两阶段系统至此浑然一体！</li>
</ol>

<h2 data-block-id="b-ch10-3-2-mrcnn-h2">2. 第四代 Mask R-CNN：<code>RoIAlign</code> 亚像素对齐与类解耦二值掩膜头</h2>
<p data-block-id="b-ch10-3-2-mrcnn-lead">既然 Faster R-CNN 的第二阶段已经能准确定位出每个目标的候选框并判别其类别，2017 年 He 等人顺势发问：<strong>能不能在第二阶段的“分类支路”和“框回归支路”旁边，再并联第三条小型全卷积（FCN）支路，直接把该候选框内部的前景物体像素掩膜抠出来？</strong>这就是奠定现代实例分割基石的 <strong>Mask R-CNN</strong>（下图 a）。它之所以能取得远超前人的锐利边缘，关键在于解决了两道直指本质的几何与损失难题：</p>
${cf('b-ch10-3-2-mrcnn-fig','ch10-3-maskrcnn-roialign','Mask R-CNN 实例分割架构与特征对齐革新：(a) 在分类与框回归旁并联全卷积掩膜分支；(b) 旧版 RoIPool 的两次坐标整数取整导致特征子格与原图像素发生显著空间错位；(c) RoIAlign 取消一切取整，在浮点子格内布置规则采样点并以双线性插值精确提取亚像素特征')}
<ul data-block-id="b-ch10-3-2-mrcnn-keys">
  <li><strong>（1）从粗糙的 <code>RoIPool</code> 升级为零量化误差的 <code>RoIAlign</code></strong>：为什么以前拿 Fast R-CNN 的特征去预测像素掩膜总是歪歪扭扭？病根就出在旧版 <code>RoIPool</code> 粗暴的<strong>两次整数取整</strong>上（上图 b）！设主干网络下采样了 $16$ 倍，原图上一个宽 $200$ 像素的连续浮点候选框投到特征图上宽为 $200/16 = 12.5$ 格：<code>RoIPool</code> 先把它强行取整成 $12$ 格（第一次丢掉 $0.5$ 格，相当于原图偏了整整 $8$ 个像素！），再切成 $7\times 7$ 子格时 $12/7 \approx 1.71$ 又强行按整数网格线切成宽窄不一的格子（第二次取整）。做整框分类时偏几像素无伤大雅，做像素级抠图时偏 $8$ 个像素就会把人物手臂切到背景里！<br>
  如上图 (c) 所示，<strong><code>RoIAlign</code> 的解法极其优雅：彻底废除一切坐标四舍五入取整！</strong>全程保留候选框与 $m\times m$ 子格的精确浮点数边界，在每个浮点子格内均匀放置 $4$ 个浮点采样点，直接利用第 2 章学过的<strong>双线性插值</strong>从周围 $4$ 个相邻特征格点算出精确特征值再汇总——仅这一处“不取整”的几何修正，就让实例分割掩膜精度飙升逾 $10\%$。</li>
  <li><strong>（2）避免跨类恶性竞争的“类解耦二值掩膜头”</strong>：在 10-2.6 节的语义分割中，网络末端通常对每个像素做 $K$ 类 Softmax 多分类竞争。如果把这一套照搬到 Mask R-CNN 的掩膜支路上，不同类别会在同一个像素上互相压制导致掩膜破洞。Mask R-CNN 改用了<strong>“分类与抠图彻底解耦”</strong>的设计：掩膜头直接为全部 $K$ 个类别各自独立输出一张 $28\times 28$ 的单通道二值掩膜；<strong>在训练时，如果当前候选框的真实类别是第 $c^*$ 类（比如“行人”），那么只取出第 $c^*$ 号通道那一张图计算逐像素 Sigmoid 二元交叉熵损失，其余 $K-1$ 个类别通道根本不参与误差反传</strong>：
  ${formula('b-ch10-3-2-mrcnn-loss',H`\mathcal{L}_{\mathrm{mask}}\bigl(\text{真实类别 } c^*\bigr) = -\frac{1}{m^2}\sum_{u=1}^{m}\sum_{v=1}^{m}\Bigl[y_{u,v}\ln \sigma\!\bigl(\hat{M}_{u,v}^{(c^*)}\bigr) + (1 - y_{u,v})\ln\!\bigl(1 - \sigma(\hat{M}_{u,v}^{(c^*)})\bigr)\Bigr]`)}
  推理时先听分类头判定该框属于哪一类 $\hat{c}$，再去取第 $\hat{c}$ 号通道掩膜双线性放大填回框内即可——分类头专心管“是谁”，掩膜头心无旁骛管“轮廓在哪”。</li>
</ul>

${disclosure('扩展阅读：Smooth L₁ 回归损失与追求极致定位精度的级联检测器 Cascade R-CNN',H`
<p data-block-id="b-ch10-3-2-cascade-ext"><strong>1. Smooth $L_1$ 损失</strong>：在 Fast / Faster R-CNN 的边框偏移回归中，若用平方损失 $L_2$，训练初期偏差较大的候选框会产生爆炸梯度；若用绝对值损失 $L_1$，在误差趋近 $0$ 时导数在 $\pm 1$ 间跳变不易精细收敛。Girshick 为此采用在 $|x|\lt 1$ 内取二次平滑 $0.5x^2$、在 $|x|\ge 1$ 外取线性 $|x|-0.5$ 的 <strong>Smooth $L_1$ 损失</strong>，兼顾了抗大偏差稳定性与零点附近的平滑收敛。</p>
<p data-block-id="b-ch10-3-2-cascade-ext2"><strong>2. Cascade R-CNN（Cai &amp; Vasconcelos, CVPR 2018）</strong>：在 Faster R-CNN 第二阶段训练中，通常把与真值 $\mathrm{IoU} \ge 0.5$ 的提议框都算作正样本——门槛设在 $0.5$ 太宽松，训出的检测器容易放过贴合粗糙的“擦边噪框”；可若直接把门槛拔高到 $0.7$，RPN 提出来的初始框里满足 $\mathrm{IoU}\ge 0.7$ 的正样本又寥寥无几，导致严重过拟合。<strong>Cascade R-CNN</strong> 用“多级接力精修”化解了这一矛盾：串联三个第二阶段检测头 $H_1 \to H_2 \to H_3$，正样本 IoU 门槛逐级递增设为 <strong>$0.5 \to 0.6 \to 0.7$</strong>——前一级头修准一点后的输出框恰好为后一级高门槛头源源不断提供高质量正样本，至今仍是高精度检测竞赛的经典涨点利器。</p>`)}

${codeExample('b-ch10-3-2-inst-code', {
  kind: 'library',
  title: '调用预训练 Mask R-CNN 进行端到端目标检测与像素级实例分割推理',
  matlab: {
    filename: 'maskrcnn_instance_seg_demo.m',
    env: '需要 MATLAB Computer Vision Toolbox 与 Deep Learning Toolbox（及 pretrainedMaskRCNN 支持包）。',
    key: H`detector = maskrcnn("resnet50-coco");
% 单次前向输出个体二值掩膜张量 masks、类别 labels、置信度 scores 与外接框 boxes
[masks, labels, scores, boxes] = segmentObjects(detector, I_rgb, Threshold=0.6);
I_vis = insertObjectMask(I_rgb, masks);
I_vis = insertObjectAnnotation(I_vis, "rectangle", boxes, string(labels) + ": " + round(scores,2));`,
    full: H`clear; clc; close all;
I_rgb = imread('visionteam.jpg');                    % 多人并排站立实拍测试图

% 加载 COCO 预训练 Mask R-CNN 实例分割网络
detector = maskrcnn("resnet50-coco");
[masks, labels, scores, boxes] = segmentObjects(detector, I_rgb, Threshold=0.65);
fprintf('共检出独立目标实例个数: %d\\n', numel(labels));

% 叠加每个独立个体实例的彩色半透明像素掩膜与外接检测框
I_vis = insertObjectMask(I_rgb, masks, Opacity=0.45);
ann = string(labels) + " (" + compose("%.2f", scores) + ")";
I_vis = insertObjectAnnotation(I_vis, "rectangle", boxes, ann, LineWidth=2);

figure; imshow(I_vis);
title(sprintf('Mask R-CNN 实例分割结果（共分离出 %d 个独立个体）', numel(labels)));`
  },
  python: {
    filename: 'maskrcnn_instance_seg_demo.py',
    env: '依赖 torch, torchvision, scikit-image, matplotlib：pip install torch torchvision scikit-image matplotlib',
    key: H`from torchvision.models.detection import maskrcnn_resnet50_fpn_v2, MaskRCNN_ResNet50_FPN_V2_Weights
weights = MaskRCNN_ResNet50_FPN_V2_Weights.DEFAULT
model = maskrcnn_resnet50_fpn_v2(weights=weights).eval()
# 输出字典含 boxes (N,4)、labels (N,)、scores (N,) 及类解耦单通道浮点掩膜 masks (N,1,H,W)
out = model([weights.transforms()(img_tensor)])[0]
keep = out['scores'] >= 0.65
inst_masks = (out['masks'][keep, 0] >= 0.5).cpu().numpy()   # (K, H, W) 独立个体二值掩膜`,
    full: H`import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from skimage import data
import torch
from torchvision.models.detection import maskrcnn_resnet50_fpn_v2, MaskRCNN_ResNet50_FPN_V2_Weights

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img_np = data.astronaut()
img_t = torch.from_numpy(img_np).permute(2, 0, 1)

weights = MaskRCNN_ResNet50_FPN_V2_Weights.DEFAULT
model = maskrcnn_resnet50_fpn_v2(weights=weights).eval()
categories = weights.meta['categories']

with torch.no_grad():
    pred = model([weights.transforms()(img_t)])[0]

keep = pred['scores'] >= 0.65
boxes = pred['boxes'][keep].cpu().numpy()
labels = pred['labels'][keep].cpu().numpy()
scores = pred['scores'][keep].cpu().numpy()
masks = (pred['masks'][keep, 0] >= 0.5).cpu().numpy()

vis = img_np.astype(np.float64) / 255.0
palette = np.array([[0.15, 0.72, 0.58], [0.92, 0.36, 0.28], [0.25, 0.52, 0.94]])
for i, m in enumerate(masks):
    c = palette[i % len(palette)]
    vis[m] = 0.52 * vis[m] + 0.48 * c

fig, ax = plt.subplots(figsize=(6.2, 5.6))
ax.imshow(vis)
for i, (x1, y1, x2, y2) in enumerate(boxes):
    c = palette[i % len(palette)]
    ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, ec=c, lw=2.2))
    ax.text(x1, max(14, y1 - 5), f"{categories[labels[i]]}: {scores[i]:.2f}",
            color='white', fontsize=9, fontweight='bold',
            bbox=dict(boxstyle='round,pad=0.2', facecolor=c, edgecolor='none'))
ax.set_title(f'Mask R-CNN 实例分割（检出 {len(boxes)} 个实例）')
ax.axis('off'); plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch10-3-2-review')}
${quiz('rcnn-family-evolution-quiz',H`梳理两阶段 R-CNN 系列从 R-CNN → Fast R-CNN → Faster R-CNN → Mask R-CNN 的四代演进脉络，下列叙述<strong>正确</strong>的是：`,['Fast R-CNN 已经利用卷积神经网络自动提取候选框，而 Faster R-CNN 的主要改进是把全图共享一次卷积改回对 2000 个候选框分别单独计算 CNN','Faster R-CNN 引入与检测主干共享卷积特征的区域提议网络（RPN）取代慢速传统候选框算法实现了全网端到端训练；Mask R-CNN 则以取消坐标取整的双线性插值 RoIAlign 消除像素级空间错位，并采用按真实类别通道独立计算二元交叉熵的类解耦掩膜头避免跨类竞争','Mask R-CNN 的掩膜分支必须在每个像素上对全部 K 个类别执行 Softmax 多分类交叉熵，且依然沿用两次坐标取整的 RoIPool 层'],1,H`Fast R-CNN 实现了全图共享一次卷积，但仍依赖传统 Selective Search 提框；<strong>Faster R-CNN</strong> 用共享特征图上的全卷积 <strong>RPN 锚框提议头</strong>打通了端到端闭环；<strong>Mask R-CNN</strong> 进一步用保留浮点坐标加双线性插值的 <code>RoIAlign</code> 消除了量化错位，并以仅在真实类别 $c^*$ 通道计算 Sigmoid BCE 的类解耦二值掩膜头实现了高质量像素级实例分割。`)}
`));

cp('10-3','3','yolo-one-stage-evolution','单阶段实时检测与分割：YOLO 系列的代际演进 *','YOLOv1 网格一步回归 · FPN 与 PANet 双向多尺度金字塔 · 分类/回归解耦无锚框头 · YOLOv10 双分配免 NMS · YOLACT / YOLO-Seg 原型实例分割',reading(H`
<p data-block-id="b-ch10-3-3-hook">两阶段 Faster / Mask R-CNN 虽然精度优异，但“先用 RPN 提几百个候选框、再挨个框裁剪特征送入第二级子网络精修”的串行流程，在无人机避障、自动驾驶高速跟车与工业流水线毫秒级分拣中依然显得沉重。2016 年，Redmon 等人提出了一个大胆到极致的设想：<strong>能不能彻底省掉“提候选框 + 二次裁剪”这道中间环节，让神经网络只看整张图像一眼（You Only Look Once, YOLO），在一次前向传播中直接报出全图所有目标的位置与类别？</strong></p>
<p data-block-id="b-ch10-3-3-roadmap-lead">初学者面对从 <code>YOLOv1</code> 一路排到 <code>YOLOv10/v11</code> 的众多版本号，极易陷入碎片化的细节迷雾。事实上，剥去各版本工程调优的外衣，整个 YOLO 家族近十年的演进完全由<strong>五次针对前代硬伤的结构性破局</strong>（外加一次向实时实例分割的优雅扩展）串联而成：</p>

${table('b-ch10-3-3-yolo-tbl', ['演进代次与代表版本', '前代暴露的核心短板', '本代引入的核心架构破局', '实质认知收获'], [
  ['<strong>第一代（开创期）</strong><br><code>YOLOv1</code> (2016)', '两阶段方法需先提数千候选框再逐一分类，难以突破实时帧率', '将图像划为 $S\\times S$ 网格，<strong>目标中心落入哪格即由哪格一步直接回归</strong>框坐标与类别概率', '开创单阶段回归检测（$45\\text{ fps}$），但每格仅限单一类别与 $2$ 个框，<strong>扎堆小目标严重漏检</strong>'],
  ['<strong>第二代（多尺度期）</strong><br><code>YOLOv2 / YOLOv3</code> (2017–18)', '从零硬猜宽高的跨度太大；单一粗网格特征图看不清细小目标', '引入聚类 <strong>Anchor 宽高先验</strong>，并结合特征金字塔在 <strong>$P_3/P_4/P_5$ 三种分辨率尺度</strong>分别预测小、中、大目标', '确立“高分辨率细网格抓小目标、低分辨率大视野抓大目标”的<strong>多尺度分治</strong>铁律'],
  ['<strong>第三代（工程定型期）</strong><br><code>YOLOv4 / YOLOv5</code> (2020)', '单向自顶向下 FPN 只把高层语义传给浅层，深层大目标头却缺浅层的精确边缘定位', '构建 <strong>CSP 高效主干 + FPN（自顶向下）与 PANet（自底向上）双向特征融合颈部（Neck）</strong>', '正式定型现代实时检测器通行至今的 <strong><code>Backbone + Neck + Head</code> 三段式标准骨架</strong>'],
  ['<strong>第四代（解耦无锚期）</strong><br><code>YOLOX / v6 / v8</code> (2021–23)', '分类与定位挤在同一卷积层（耦合头）特征需求互相打架；手工 Anchor 跨场景泛化烦琐', '拆分为独立的<strong>分类支路 + 回归支路解耦头（Decoupled Head）</strong>，并全面转向<strong>无锚框（Anchor-Free）</strong>四边距回归', '化解“分类求平移不变 vs. 回归求边界敏感”的内在冲突，大幅加快收敛并省去锚框超参'],
  ['<strong>第五代（端到端期）</strong><br><code>YOLOv10</code> (2024)', '推理末尾仍必须挂不可微的贪心 NMS 删重，目标密集时延迟抖动且易误杀紧邻目标', '设计<strong>一致双标签分配</strong>：训练期“一对多头”提供充沛梯度，推理期只留“一对一头”直出单框', '在纯卷积单阶段框架内首次实现<strong>零额外开销的免 NMS 端到端实时部署</strong>'],
  ['<strong>实例分割扩展</strong><br><code>YOLACT / YOLO-Seg</code>', '单阶段没有候选框二次裁剪，没法照搬 Mask R-CNN 逐框做 <code>RoIAlign</code> 抠掩膜', '<strong>全图共享 $32$ 张原型掩膜（Prototypes）$\\times$ 每个检测框预测 $32$ 个线性系数</strong>，一次矩阵乘加组装掩膜', '把像素分割巧妙拆为“共享空间基函数 + 实例权重组合”，轻松保持超高速实时实例分割']
])}

<h2 data-block-id="b-ch10-3-3-gen1-h2">1. 第一代开创：YOLOv1 的 $S\times S$ 网格一步回归与早期瓶颈</h2>
<p data-block-id="b-ch10-3-3-gen1-p"><code>YOLOv1</code> 的思想朴实得几句话就能讲透（下图 a）：把输入图像均匀打上 $S\times S$（原论文取 $7\times 7 = 49$ 个格子）的棋盘网格，立下一条“<strong>包干责任制</strong>”——<strong>如果某个真实物体的几何中心落在了第 $(i,j)$ 号网格里，那就由这一个网格全权负责把该物体检出来！</strong>如架构图 (b) 所示，$448\times 448$ 图像经 $24$ 层卷积与 $2$ 层全连接后，直接一步输出一个 $7\times 7\times 30$ 的三维结果张量：每个网格预测 $B=2$ 个候选框的 $(x, y, w, h, \text{置信度})$（占 $2\times 5 = 10$ 维）外加 $C=20$ 类条件概率（占 $20$ 维）。</p>
${cf('b-ch10-3-3-yv1-fig','ch10-3-yolov1-grid-arch','第一代 YOLOv1 单阶段检测原理与网络结构（Redmon et al., CVPR 2016）：(a) 将输入划分为 S×S 网格，每个格子同时预测边界框置信度（上）与类别概率图（下），相乘后一次输出检测结果；(b) 单次前向直出 7×7×30 预测张量的卷积—全连接架构')}
<p data-block-id="b-ch10-3-3-gen1-limit">这种一步到位的全图视野不仅让速度飙升至 $45\text{ fps}$，还大幅减少了把纯背景误认成物体的虚警；但它的两处先天软肋也暴露无遗：<strong>第一，一个粗大的 $1/64$ 面积网格只输出唯一一组类别概率</strong>——如果一群飞鸟或并排的远方行人恰好有两个中心落进同一个格子里，该格无论如何只能报出一个目标；<strong>第二，在整图已经缩小 $32$ 倍的最深层粗糙特征上同时去抓芝麻大的远处路标和占满半屏的近处卡车，必然顾此失彼。</strong></p>

<h2 data-block-id="b-ch10-3-3-gen23-h2">2. 第二代与第三代定型：双向多尺度特征金字塔与三段式标准骨架</h2>
<p data-block-id="b-ch10-3-3-gen23-p">为了攻克小目标漏检与跨尺度难题，<code>YOLOv2 / YOLOv3</code> 先是废除了末端死板的全连接层、引入锚框宽高先验，并借鉴特征金字塔（FPN）确立了<strong>三尺度分治预测</strong>；紧接着 <code>YOLOv4 / YOLOv5</code> 将单向特征传递升级为<strong>双向特征金字塔（FPN + PANet）</strong>，配以减少重复梯度计算的跨阶段局部主干（CSPNet），正式定型了现代 YOLO 通行至今的<strong>“主干（Backbone）$\to$ 颈部（Neck）$\to$ 多尺度检测头（Head）”三段式架构</strong>（见下图）：</p>
${cf('b-ch10-3-3-neck-fig','ch10-3-yolo-neck-multiscale','现代 YOLO 的双向特征融合颈部与多尺度分治骨架：(a) PANet（Liu et al., CVPR 2018）在自顶向下 FPN 之后增设自底向上路径增强（绿虚线快捷通路），使浅层精确边缘位置直达顶层；(b) 以 640×640 输入为例的 Backbone → FPN+PAN 双向 Neck → P3/P4/P5 三尺度预测头分工')}
<ul data-block-id="b-ch10-3-3-gen23-list">
  <li><strong>为什么要设 $P_3 / P_4 / P_5$ 三个尺度的预测头？</strong>观察上图 (b) 右列：输入 $640\times 640$ 图像时，步幅为 $8$ 的浅层特征 <strong>$N_3$ 保留着 $80\times 80$ 的细密网格</strong>（共 $6400$ 个格点），再小的密集目标也能分到专属网格；步幅为 $16$ 的 <strong>$N_4$（$40\times 40$）</strong>负责中等目标；而步幅为 $32$ 的深层 <strong>$N_5$（$20\times 20$）</strong>每个格点拥有覆盖整幅画面的宏大感受野，正好统筹完整的大尺寸目标。</li>
  <li><strong>为什么 FPN 之后还要加一条反向的 PAN 自底向上通路？</strong>深层 $C_5$ 懂高层语义（认得出“这是卡车”），但空间边缘已模糊；浅层 $C_3$ 边缘锐利，但语义单薄。<strong>FPN 自顶向下上采样</strong>先把深层强语义注入浅层，帮 $80\times 80$ 小目标头认准类别；紧接着 <strong>PAN 自底向上下采样</strong>（上图 a 绿色虚线，仅需跨两三层而非绕过上百层主干）又把浅层锐利的像素边缘坐标反哺回深层 $N_5$，帮 $20\times 20$ 大目标头把外框卡得严丝合缝！</li>
</ul>

<h2 data-block-id="b-ch10-3-3-gen45-h2">3. 第四代与第五代革新：任务头解耦、无锚框化与免 NMS 端到端推理</h2>
<p data-block-id="b-ch10-3-3-gen45-p">三段式骨架成熟之后，近四年（<code>YOLOX / YOLOv6 / YOLOv8 → YOLOv10</code>）的性能突破全部集中在最右侧的<strong>检测任务头（Head）与标签分配机制</strong>上（对照下图 a、b）：</p>
${cf('b-ch10-3-3-dec-fig','ch10-3-yolo-decoupled-dual','现代 YOLO 检测头的两次关键进化：(a) 第四代（YOLOX / YOLOv6 / YOLOv8）将分类与回归共用的单支路耦合头拆解为独立双支路解耦头，并转向无锚框设计；(b) 第五代（YOLOv10）在训练期并联一对多头与一对一头共享匹配度量，推理期剪除一对多头实现免 NMS 端到端输出')}
<ol data-block-id="b-ch10-3-3-gen45-steps">
  <li><strong>从“单支路耦合头”走向“双支路解耦无锚框头”（上图 a）</strong>：在 <code>YOLOv3～v5</code> 中，特征金字塔送来的特征只经过同一层卷积就同时吐出类别概率与边框坐标（称为<strong>耦合头 Coupled Head</strong>）。研究者可视化内部注意力后发现了一处尖锐冲突：<strong>“判别类别”最需要盯住目标中心最具辨识度的局部纹理（希望平移不变），而“回归四边位置”却必须紧盯目标上下左右四条极值外轮廓（要求对位移高度敏感）</strong>！因此自 <code>YOLOX</code> 与 <code>YOLOv8</code> 起，全面改用<strong>解耦头（Decoupled Head）</strong>——先经 $1\times 1$ 卷积统一通道，随即分叉为两条完全独立的双 $3\times 3$ 卷积支路，一条专心做分类，另一条专心做<strong>无锚框（Anchor-Free）四边距回归</strong>，不仅训练收敛显著加快，精度也稳步提升 $1\sim 2$ 个百分点。</li>
  <li><strong>从“依赖 NMS 后处理”走向“一致双分配免 NMS 端到端”（上图 b）</strong>：传统单阶段训练为了给主干提供足够丰富的正样本梯度，普遍采用“<strong>一对多（One-to-Many）分配</strong>”（允许目标中心附近的十几个网格同时算作正样本），这就注定推理时每个目标都会冒出一串重叠框，非得靠 NMS 后处理删重不可。2024 年提出的 <strong><code>YOLOv10</code></strong> 想出了一个“鱼与熊掌兼得”的巧招：<strong>训练时在颈部后面并排挂两个结构相同的解耦头</strong>——上面的<strong>一对多辅助头</strong>照常一个目标配多个正样本，负责用充沛的监督信号把主干和颈部特征训得滚瓜烂熟；下面的<strong>一对一主头</strong>则严格限制每个真实目标只挑唯一最匹配的 1 个网格点做正样本（其余全压向背景，学会内部自己去重）。<strong>一到推理部署时，直接把一对多辅助头整条剪掉，只留下一对一主头前向算一次</strong>——无需 NMS、零额外计算开销，直接吐出干净利落的最终检测框！</li>
</ol>

${disclosure('扩展阅读：现代 YOLO（如 YOLOv8）内部还有哪些工程巧思？（边界分布积分 DFL 与动态正样本对齐 TAL）',H`
<p data-block-id="b-ch10-3-3-dfl-ext"><strong>1. 分布焦点损失（Distribution Focal Loss, DFL）</strong>：真实场景中，树叶半遮挡的车尾或运动模糊的行人边界并非刀切般绝对确定，强迫网络回归单一确定浮点数容易摇摆。<code>YOLOv8</code> 借鉴 Generalized Focal Loss，不再让回归支路对每条边距直接输出 $1$ 个实数，而是输出离散刻度 $\{0, 1, \dots, 15\}$ 上的 $16$ 维 Softmax 概率分布，通过积分期望 $\hat{d} = \sum_{k=0}^{15} k \cdot P(k)$ 得到连续边距（总回归通道数为 $4\times 16 = 64$），并用 DFL 引导概率质量紧贴真实浮点值左右相邻的两个整数刻度，大幅提升了模糊遮挡边界的定位稳健性。</p>
<p data-block-id="b-ch10-3-3-tal-ext"><strong>2. 任务对齐动态分配（Task-Aligned Assigner, TAL）与 Mosaic 增强</strong>：由于解耦头的分类支路和回归支路各自独立运算，偶尔会出现“分类分很高但框歪了”或“框很准但分类分偏低”的错位。现代 YOLO 在训练每一步动态计算综合对齐分 $m = s^\alpha \cdot \mathrm{IoU}(\hat{b}, b)^\beta$（分类得分 $s$ 与框重叠度 $\mathrm{IoU}$ 同时高才得高分，见上图 b 右侧公式），动态挑选得分最高的前 $k$ 个网格作为正样本并以此软标签监督分类支路，促使高分框与高准框严格对齐；配合训练早期将 $4$ 张不同训练图随机缩放拼成一张图的 <strong>Mosaic 数据增强</strong>，极大丰富了单批次内的多尺度小目标上下文。</p>`)}

<h2 data-block-id="b-ch10-3-3-seg-h2">4. 单阶段如何实现超高速实例分割？<code>YOLACT</code> 与 <code>YOLO-Seg</code> 的原型线性组合头</h2>
<p data-block-id="b-ch10-3-3-seg-lead">理解了单阶段检测追求极致速度的哲学后，一个自然的问题浮出水面：<strong>单阶段网络没有候选框二次裁剪流程，没法像 Mask R-CNN 那样对每个框做 <code>RoIAlign</code> 局部卷积抠图，它怎样才能为画面中几十个形状各异的目标同时生成精细的像素级实例掩膜？</strong></p>
<p data-block-id="b-ch10-3-3-seg-p1">Bolya 等人（ICCV 2019）在 <strong>YOLACT</strong> 中提出、并被当今工业界主力 <strong><code>YOLOv5-Seg / YOLOv8-Seg</code></strong> 原样采纳的<strong>“全图共享原型掩膜 $\times$ 实例线性组合系数”架构</strong>（见下图），用我们在 <a href="#image-transforms">第 7.1 节</a>学过的<strong>“标准基底图案加权拼图”</strong>思想漂亮地解开了这道题：</p>
${cf('b-ch10-3-3-yseg-fig','ch10-3-yolact-seg-head','单阶段实时实例分割标准架构（YOLACT / YOLO-Seg，Bolya et al. ICCV 2019）：下支路 Protonet 对整图仅生成 k 张共享高分辨率原型掩膜，上支路检测头为每个目标多预测 k 个带正负号的标量掩膜系数，经单次线性加权相加与预测框裁剪即合成各自独立的精细实例掩膜')}
<ol data-block-id="b-ch10-3-3-seg-steps">
  <li><strong>下支路（全图只算一次的共享基底库 <code>Protonet</code>）</strong>：从高分辨率浅层金字塔特征 $P_3$ 引出一个轻量全卷积上采样分支，<strong>不管图里有几个物体、也不绑定任何具体类别，对整幅图像固定输出 $M = 32$ 张高分辨率（$(H/4)\times(W/4)$）的“原型掩膜（Prototypes）”</strong> $\{P_1, P_2, \dots, P_{32}\}$。在端到端训练下，这 $32$ 张原型会自动分化成一套分工默契的空间基底——有的专门点亮画面左半侧、有的点亮右下半侧、有的响应人体轮廓、有的响应球拍等细长物件（见上图底部 <code>Prototypes</code> 可视化）。</li>
  <li><strong>上支路（每个检测框顺带预测 $32$ 个拼图权重 <code>Mask Coefficients</code>）</strong>：在常规分类与框回归支路旁，每个网格点只需极轻量地多输出 <strong>$32$ 个可正可负的实数系数 $\mathbf{c}_i = [c_{i,1},\dots,c_{i,32}]^T$</strong>（经 $\tanh$ 约束在 $[-1, 1]$，见上图中部柱状图）。</li>
  <li><strong>毫秒级矩阵相乘组装与框裁剪</strong>：对最终检出的第 $i$ 个目标（例如上图右侧的网球运动员 <code>Detection 1</code> 或她手里的球拍 <code>Detection 2</code>），直接拿它专属的 $32$ 个系数去对那 $32$ 张全图原型做一次<strong>带正负号的线性加权求和——把属于自己所在方位的原型加进来（$+$），把紧挨在旁边的球拍或他人的原型减出去（$-$）！</strong>再经过 Sigmoid 激活并用该实例的预测外接框 $\hat{b}_i$ 将框外区域清零：
  ${formula('b-ch10-3-3-yolact-eq',H`\hat{M}_i(u,v) = \operatorname{Crop}_{\hat{b}_i}\!\left[\sigma\!\left(\sum_{m=1}^{32} c_{i,m}\, P_m(u,v)\right)\right]`)}
  整套组装过程完全免除了逐框特征重采样，在 GPU 上仅仅是一次矩阵乘法，哪怕同屏出现几十个实例也能保持数十至上百帧的实时分割速度！</li>
</ol>

${codeExample('b-ch10-3-3-yolo-code', {
  title: '单阶段原型—系数线性组装实例分割头的核心张量运算演示',
  matlab: {
    filename: 'yolo_seg_prototype_assembly.m',
    env: '纯基础 MATLAB 矩阵与张量运算即可直接运行，直观验证“共享空间原型 × 实例正负系数 + 框裁剪”组装独立掩膜的机理。',
    key: H`% protos: [Hp, Wp, 32] 全图共享原型；coeffs: [N, 32] N 个检出目标的掩膜系数
P_flat = reshape(protos, [], 32);                 % [Hp*Wp, 32]
logits = reshape(P_flat * coeffs', Hp, Wp, N);    % 一次矩阵乘法并行合成全部 N 张掩膜!
masks  = (1 ./ (1 + exp(-logits))) .* box_masks;  % Sigmoid 激活并按各自预测框裁剪`,
    full: H`clear; clc; close all;
Hp = 120; Wp = 160;
[X, Y] = meshgrid(linspace(-1, 1, Wp), linspace(-1, 1, Hp));

% 模拟 Protonet 自动习得的 4 张空间方位与前景基底原型 P_1..P_4
fg_left  = exp(-((X + 0.32).^2 + (Y + 0.05).^2) / 0.08);
fg_right = exp(-((X - 0.28).^2 + (Y - 0.08).^2) / 0.07);
P1 = fg_left + fg_right;          % 原型1：点亮全部前景响应
P2 = -X;                          % 原型2：左正右负水平空间划分基
P3 = Y;                           % 原型3：下正上负垂直空间划分基
P4 = fg_left - fg_right;          % 原型4：左右差分对比基
protos = cat(3, P1, P2, P3, P4);  % [Hp, Wp, 4]

% 两个紧邻目标各自的 4 维带符号掩膜系数：目标1加左减右，目标2加右减左
coeffs = [ 2.2,  1.5, -0.3,  2.4;
           2.2, -1.5,  0.3, -2.4];

P_flat = reshape(protos, [], 4);
M_all = 1 ./ (1 + exp(-reshape(P_flat * coeffs', Hp, Wp, 2)));

figure('Position', [100, 100, 900, 280]);
subplot(1, 3, 1); imshow(P1, []); title('共享原型 P_1 (全图前景响应)');
subplot(1, 3, 2); imshow(M_all(:,:,1) > 0.65); title('系数 c_1 线性组装：独立分离左实例');
subplot(1, 3, 3); imshow(M_all(:,:,2) > 0.65); title('系数 c_2 线性组装：独立分离右实例');`
  },
  python: {
    filename: 'yolo_seg_prototype_assembly.py',
    env: '仅依赖 numpy, matplotlib：pip install numpy matplotlib（实际工程调用预训练 YOLOv8-Seg 仅需 ultralytics 库两行代码）。',
    key: H`# protos: (32, Hp, Wp) 全图共享原型张量；coeffs: (N, 32) N 个实例各自的线性组合系数
# 单次爱因斯坦求和 / 矩阵乘法并行组装 N 个目标掩膜，再经 Sigmoid 与预测外接框裁剪
raw_masks = 1.0 / (1.0 + np.exp(-np.einsum('nm,mhw->nhw', coeffs, protos)))
inst_masks = (raw_masks * crop_box_masks) >= 0.5`,
    full: H`import numpy as np
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

Hp, Wp = 120, 160
Y, X = np.mgrid[-1:1:complex(0, Hp), -1:1:complex(0, Wp)]

# 模拟 Protonet 学到的 4 张共享空间与前景基底原型 (4, Hp, Wp)
fg_a = np.exp(-((X + 0.30)**2 + (Y + 0.05)**2) / 0.075)
fg_b = np.exp(-((X - 0.26)**2 + (Y - 0.08)**2) / 0.070)
protos = np.stack([fg_a + fg_b, -X, Y, fg_a - fg_b], axis=0)

# 两个紧邻个体预测出的带正负号线性组合系数 (2, 4)：一加一减精准抵消邻居干扰
coeffs = np.array([
    [2.3,  1.5, -0.3,  2.5],
    [2.3, -1.5,  0.3, -2.5],
])

logits = np.einsum('nm,mhw->nhw', coeffs, protos)
masks = 1.0 / (1.0 + np.exp(-logits))

fig, axes = plt.subplots(1, 3, figsize=(9.6, 3.1))
axes[0].imshow(protos[0], cmap='viridis'); axes[0].set_title('共享原型 P₁（全图双目标同时激活）')
axes[1].imshow(masks[0] >= 0.65, cmap='gray'); axes[1].set_title('系数 c₁ 组装：仅保留左侧个体 #1')
axes[2].imshow(masks[1] >= 0.65, cmap='gray'); axes[2].set_title('系数 c₂ 组装：仅保留右侧个体 #2')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch10-3-3-review')}
${quiz('yolo-evolution-quiz',H`关于单阶段 YOLO 系列的代际架构演进与 YOLO-Seg（YOLACT）实时实例分割头，下列说法<strong>正确</strong>的是：`,['在现代 YOLO（如 YOLOX / YOLOv8）中，将分类与边框回归合并在同一个 1×1 卷积层耦合输出比拆分为两条独立解耦支路精度更高，因为两项任务偏好的空间特征完全一致','PANet 在自顶向下 FPN 基础上增设了自底向上路径以将浅层精确边缘定位信息反哺深层；YOLOv10 通过训练期一对多辅助头与一对一主头协同实现了免 NMS 推理；YOLO-Seg 则利用全图共享的 32 张原型掩膜与每个检测框预测的 32 个线性系数组装实例掩膜','YOLO-Seg 的 Protonet 必须在训练前由人工手绘 32 张固定的方位掩膜模板逐通道监督，且每检测出一个目标都要重新运行一遍 Protonet'],1,H`分类偏好目标内部平移不变的语义特征，框回归偏好四条外边界处位置敏感的边缘特征，拆为<strong>双支路解耦头</strong>（YOLOX/v8）能消除特征冲突；<strong>FPN + PANet</strong> 实现了高层语义与底层定位的双向互补；<strong>YOLOv10</strong> 利用一致双标签分配摆脱了推理期 NMS；而 <strong>YOLACT / YOLO-Seg</strong> 的 32 张全图原型仅需前向计算一次，无需任何人工模板，完全由线性组装出实例掩膜后的二元交叉熵端到端自动习得。`)}
`));

cp('10-3','4','vit-detr-query-heads','基于 Transformer 的集合预测范式：DETR 系列与 Mask2Former *','为什么卷积检测器离不开候选框与 NMS · DETR 对象查询与匈牙利一对一匹配 · Deformable / RT-DETR 加速演进 · Mask2Former 掩膜内积统一头',reading(H`
<p data-block-id="b-ch10-3-4-hook">站在前两节肩膀上回望，你会发现无论是两阶段 Faster R-CNN 的锚框，还是传统单阶段 YOLO 的数千个多尺度网格点，它们背后其实藏着同一套无奈的卷积妥协：<strong>因为卷积核只能看见局部小邻域，左边网格点在报出一只海鸥的检测框时，根本不知道紧挨着的右边网格点也报了同一只海鸥！</strong>于是所有卷积检测器只能“先以极大冗余撒下成千上万个候选席位、允许十几个相邻格子一拥而上争抢同一目标，最后再靠手工设阈值的 NMS 硬删重框”。</p>
<p data-block-id="b-ch10-3-4-intro2">2020 年，Carion 等人将全局注意力机制引入目标检测，提出 <strong>DETR（DEtection TRansformer）</strong>，紧接着 Cheng 等人将其推向像素级分割提出 <strong>Mask2Former</strong>——彻底抛弃了手工锚框、网格正负样本启发式指派与 NMS 后处理，将目标检测与各类图像分割统一重塑为干净利落的<strong>端到端直接集合预测（Direct Set Prediction）</strong>。</p>

<h2 data-block-id="b-ch10-3-4-detr-h2">1. DETR 系列：派 $100$ 个“全局查询侦探”一对一认领目标，及向实时多尺度的演进</h2>
<p data-block-id="b-ch10-3-4-detr-lead">怎样让网络从源头做到“一个萝卜一个坑、绝不重复报框”？对照下图 (a) 的原论文架构，DETR 只用了两件核心法宝就打通了闭环：</p>
${cf('b-ch10-3-4-detr-fig','ch10-3-detr-evolution','Transformer 端到端目标检测架构及代际加速演进：(a) 初代 DETR（Carion et al., ECCV 2020）通过固定 N 个可学习 Object Queries 经解码器并行输出预测集合，并以二分图匈牙利一对一最优匹配将多余槽位推向“空对象 no object”；(b) Deformable DETR（Zhu et al., ICLR 2021）令每个查询仅围绕参考点在多尺度特征图上自适应采样少量稀疏关键点，收敛提速 10 倍并攻克小目标瓶颈')}
<ul data-block-id="b-ch10-3-4-detr-comp">
  <li><strong>可学习对象查询（Object Queries）与解码器内部全局沟通</strong>：主干网络提取图像特征并加上位置编码后，先由 Transformer 编码器建立全图上下文关联。随后，向解码器输入固定数量（如 $N = 100$ 个，远多于单张日常照片里的物体数）可学习的槽位向量——称为 <strong>Object Queries</strong>（好比派出 $100$ 名佩戴对讲机的侦探进入画面认领目标）。在解码器每一层中，<strong>这 $100$ 个查询首先通过自注意力（Self-Attention）互相通气分工</strong>（一旦 3 号查询锁定了左边那只海鸥，其余查询立刻知晓并主动转向右边海鸥或保持待命），再通过<strong>交叉注意力（Cross-Attention）</strong>从图像特征中提取各自目标的精确边界与类别，最后并行输出 $100$ 个预测结果（类别中专门设有一个代表“本槽位未认领任何目标”的<strong>空对象类 $\varnothing$</strong>）。</li>
  <li><strong>二分图匈牙利一对一匹配损失（每个真值严格只奖第一名！）</strong>：假设照片里只有 $M = 2$ 只真实海鸥，模型却吐出了 $100$ 个无序预测框，该拿谁和谁算误差？DETR 直接调用我们将在 <a href="#bipartite-matching">第 11-4.2 节</a>专门学习的<strong>二分图匈牙利算法（Hungarian Algorithm）</strong>，综合考量“类别猜得对不对”与“框贴得准不准（$L_1 + \mathrm{GIoU}$）”，在 $100$ 个预测槽位里为这 $2$ 只真值海鸥挑出<strong>全局最优、绝不撞车的唯一一对一配对</strong>（上图 a①）！配对一旦锁定，<strong>只有成功配上的那 $2$ 个优胜槽位获得前景类别与框回归奖励；其余 $98$ 个落选槽位（哪怕某个槽位其实也框在了同一只海鸥附近！）统统被强制监督去输出“空对象 $\varnothing$”</strong>。正是在这种严苛的“一目标仅容一框”激励下，网络内生学会了互斥去重，推理时直接取非空槽位即可，彻底告别了 NMS！</li>
</ul>

<p data-block-id="b-ch10-3-4-detr-evol-lead"><strong>痛点驱动的代际突破（<code>DETR → Deformable DETR → RT-DETR</code>）</strong>：初代 DETR 架构虽美如教科书，真正落地时却撞上了两大硬伤——① <strong>训练极慢</strong>（交叉注意力起初均匀洒在整张特征图所有像素上漫无目的地摸索，需要训练长达 $500$ 轮、耗时数天才能聚焦到物体上）；② <strong>小目标精度差</strong>（全图像素两两算自注意力的计算量随像素数呈平方爆炸 $O(H^2W^2)$，导致初代 DETR 不敢接入高分辨率浅层特征图）。围绕这两大瓶颈，后续两代演进给出了精准解法：</p>
<ol data-block-id="b-ch10-3-4-detr-evol-list">
  <li><strong>Deformable DETR（Zhu et al., ICLR 2021，上图 b）——“只看参考点周围寥寥几个关键采样点”</strong>：不再让每个查询去和全图成千上万个特征格点盲目算内积，而是给每个查询绑定一个二维参考坐标点，让网络自主预测参考点周围仅 <strong>$K = 4$ 个带偏移的关键采样位置</strong>去提取特征！计算复杂度瞬间从平方级降为线性级，从而轻松接入多尺度特征金字塔，<strong>训练轮数缩短 $10$ 倍（$50$ 轮即收敛），小目标检测精度一举反超 Faster R-CNN</strong>。</li>
  <li><strong>RT-DETR（Real-Time DETR，Zhao et al., CVPR 2024）——打赢实时战场的端到端检测器</strong>：进一步将编码器精简为“仅在最深层做尺度内自注意力 + 跨尺度卷积融合”的高效混合编码器，并优先挑选分类与 IoU 质量最高的主干特征直接初始化解码器 Object Queries，首次让免 NMS 的 DETR 体系在同等实时帧率下全面比肩乃至超越同级别 YOLO 系列。</li>
</ol>

${disclosure('扩展阅读：DETR 二分图匈牙利集合损失的严格数学表达式与 DINO 去噪辅助训练',H`
<p data-block-id="b-ch10-3-4-math-ext">设单图预测集合为 $\hat{y} = \{\hat{y}_i = (\hat{p}_i, \hat{b}_i)\}_{i=1}^{N}$，真值集合补足 $N-M$ 个空对象 $\varnothing$ 后记为 $y = \{y_i = (c_i, b_i)\}_{i=1}^{N}$。每次前向传播后，先在不回传梯度的条件下遍历全体 $N!$ 种双射排列 $\sigma \in \mathfrak{S}_N$，用匈牙利算法在 $O(N^3)$ 时间内求总配对代价最小的唯一排列 $\hat{\sigma}$：</p>
${formula('b-ch10-3-4-hung-match',H`\hat{\sigma} = \arg\min_{\sigma \in \mathfrak{S}_N}\;\sum_{i=1}^{N} \mathbb{I}_{\{c_i \neq \varnothing\}}\Bigl[-\hat{p}_{\sigma(i)}(c_i) + \lambda_{L1}\bigl\|b_i - \hat{b}_{\sigma(i)}\bigr\|_1 + \lambda_{\mathrm{iou}}\mathcal{L}_{\mathrm{GIoU}}\bigl(b_i, \hat{b}_{\sigma(i)}\bigr)\Bigr]`)}
<p data-block-id="b-ch10-3-4-math-ext2">随后固定最优配对 $\hat{\sigma}$，对全部 $N$ 个槽位计算一对一匈牙利损失并反向传播（工程上对 $c_i = \varnothing$ 的空类对数似然项通常乘以 $0.1$ 降权以平衡正负槽位数量）：</p>
${formula('b-ch10-3-4-hung-loss',H`\mathcal{L}_{\mathrm{Hungarian}}(y, \hat{y}) = \sum_{i=1}^{N}\Bigl[-\ln \hat{p}_{\hat{\sigma}(i)}(c_i) + \mathbb{I}_{\{c_i \neq \varnothing\}}\Bigl(\lambda_{L1}\bigl\|b_i - \hat{b}_{\hat{\sigma}(i)}\bigr\|_1 + \lambda_{\mathrm{iou}}\mathcal{L}_{\mathrm{GIoU}}\bigl(b_i, \hat{b}_{\hat{\sigma}(i)}\bigr)\Bigr)\Bigr]`)}
<p data-block-id="b-ch10-3-4-dino-ext"><strong>为什么后来又提出 DN-DETR 与 DINO 去噪训练？</strong>在训练早期，预测框还很不准，同一只真值海鸥在第 1 轮可能配给 7 号 Query、第 2 轮微移一点又跳去配给 42 号 Query——匈牙利指派频繁跳变会导致解码器无所适从。<strong>DN-DETR / DINO</strong>（2022）在训练期额外开了一条“直送捷径”：人为往真值框上叠加轻微坐标抖动与错误类别噪声送入解码器，跳过匈牙利匹配直接监督它还原出对应真值（推理期关闭该辅助分支），从而进一步将收敛压短至 $12\sim 24$ 轮并刷新检测榜单。</p>`)}

<h2 data-block-id="b-ch10-3-4-m2f-h2">2. Mask2Former：把“预测框”升级为“掩膜内积”，一统三大分割任务</h2>
<p data-block-id="b-ch10-3-4-m2f-lead">学到这里，不妨再往前迈出极具想象力的一步：在 10-2.6 节我们学语义分割时用一套编码—解码网络（U-Net / DeepLab），在 10-3.2 节做实例分割时又换成了另一套带矩形框的网络（Mask R-CNN）。<strong>既然 DETR 的每个 Query 能代表画面里的一个目标，能不能干脆连“外接矩形框”这根拐棍也扔掉，让每个 Query 直接在全图上点亮一块任意形状的像素区域——不管这块区域是一辆汽车（实例），还是一整片蓝天或马路（语义背景）？</strong></p>
<p data-block-id="b-ch10-3-4-m2f-p1">这正是 Cheng 等人在 <strong>MaskFormer（2021）与 Mask2Former（CVPR 2022）</strong> 中实现的<strong>掩膜分类（Mask Classification）大一统架构</strong>（见下图）：</p>
${cf('b-ch10-3-4-m2f-fig','ch10-3-mask2former-arch','Mask2Former 统一分割架构（Cheng et al., CVPR 2022）：左侧由主干与多尺度像素解码器恢复高分辨率逐像素特征，上方 Transformer 解码器令每个 Query 同时输出一个类别标签与一条掩膜嵌入向量（与像素特征做逐点内积 ⊗ 即生成二值掩膜）；右侧将交叉注意力约束在上一层预测的前景掩膜内部以加速聚焦小目标')}
<ol data-block-id="b-ch10-3-4-m2f-points">
  <li><strong>“高分辨率像素特征 $\otimes$ Query 掩膜向量”逐点内积直接生掩膜</strong>：如上图左侧所示，多尺度<strong>像素解码器（Pixel Decoder）</strong>逐级上采样输出高分辨率逐像素特征图 $\mathcal{F}_{\mathrm{pixel}} \in \mathbb{R}^{D\times H\times W}$；与此同时，Transformer 解码器输出的每个 Query 一方面预测自己属于什么类别（<code>class</code>，含空类 $\varnothing$），另一方面映射为一条 $D$ 维向量 $\mathbf{e}_i \in \mathbb{R}^D$。无需任何框裁剪或 <code>RoIAlign</code>，直接在每个像素位置 $(u,v)$ 上做一次<strong>向量点积加 Sigmoid</strong>，一步就投影出第 $i$ 个区域的二值分割掩膜：
  ${formula('b-ch10-3-4-m2f-eq',H`\hat{M}_i(u,v) = \sigma\!\Bigl(\mathbf{e}_i^T \,\mathcal{F}_{\mathrm{pixel}}(:, u, v)\Bigr),\qquad i = 1, 2, \dots, N`)}</li>
  <li><strong>掩膜约束交叉注意力（Masked Attention）与架构大一统</strong>：如上图右侧放大框所示，为了让每个 Query 快速看清细小物体而不被满屏无关背景分散注意力，解码器每一层直接把上一层刚预测出的粗二值掩膜作为遮罩，<strong>强制每个 Query 只在自己当前认领的前景掩膜区域内部提取图像特征</strong>。训练时依然沿用<strong>匈牙利一对一匹配</strong>（仅把框损失换成掩膜二元交叉熵 + Dice 损失）。无论面对纯语义分割、实例分割还是全景分割，都无需改动一行网络结构或损失函数，真正实现了现代图像分割范式的合流。</li>
</ol>

${reviewHeading('b-ch10-3-4-review')}
${quiz('detr-mask2former-quiz',H`在 DETR 与 Mask2Former 这类基于 Transformer 查询集合预测的框架中，模型之所以能够在推理阶段<strong>完全省去手工非极大值抑制（NMS）后处理</strong>，同时 Deformable DETR 能比初代 DETR 快 10 倍收敛，其核心机理分别是：`,['因为 Transformer 主干在物理上每张图最多只能输出 1 个目标；Deformable DETR 则是通过把输入图片缩小到 32×32 像素来加速训练','因为解码器内 Object Queries 通过自注意力全局分工且训练期采用二分图匈牙利一对一最优匹配（每个真值只奖励唯一槽位、多余重复槽位被推向空类 ∅）；Deformable DETR 则让每个查询仅围绕参考点在多尺度特征上自适应采样少量稀疏关键点，克服了全局注意力漫散慢收敛与高分辨率平方复杂度瓶颈','因为 Mask2Former 在推理末尾内置了固定阈值为 0.5 的贪心边界框 NMS 模块'],1,H`消除冗余重框依赖“Query 间自注意力全局沟通”与“<strong>匈牙利一对一匹配损失</strong>将次优重复槽位罚向空类 $\varnothing$”的协同；而 <strong>Deformable DETR</strong> 用围绕参考点的稀疏自适应多尺度采样取代全图密集像素注意力，将空间复杂度由平方级降为线性级，一举攻克了慢收敛与小目标检测难题。`)}
`));

cp('10-3','5','pathology-instance-segmentation','病理与显微图像中的高密度实例分割 *','自然图像框路线为何在显微图像失灵 · 三大破局技术路线总图 · HoVer-Net / NeXt / Cerberus / CellViT · Cellpose 拓扑热扩散流 · CellSAM 自动框提示大模型',reading(H`
<p data-block-id="b-ch10-3-5-hook">前面三节介绍的 Mask R-CNN、YOLO-Seg 与 DETR / Mask2Former 在日常街景和生活照片上表现得游刃有余；然而当我们把它们直接搬到医院病理科的<strong>数字化组织病理全切片（Whole-Slide Images, WSIs，如苏木精—伊红 H&amp;E 染色切片）或活细胞荧光显微图像</strong>上时，这些通用自然图像模型却频频“折戟沉沙”。剖析计算病理学与生物显微成像如何针对细胞世界彻底重塑任务头，不仅贴近生物医学前沿，更是检验自己是否真正悟透“任务头设计本质”的最佳试金石。</p>

<h2 data-block-id="b-ch10-3-5-why-h2">1. 为什么通用“先画矩形框、再抠掩膜”路线在显微世界失灵？三大破局路线总览</h2>
<p data-block-id="b-ch10-3-5-why-lead">与一张照片只有十几个分散物体的自然街景相比，病理与细胞显微图像同时竖起三道严苛的几何与统计高墙：</p>
<ul data-block-id="b-ch10-3-5-challenges">
  <li><strong>第一道墙：百核簇拥粘连，水平外接框高度重叠触发 NMS 误杀</strong>——一块仅 $256\times 256$ 像素的高倍肿瘤切片局部就可能紧挨着挤满上百颗细胞核（整张十亿像素临床全切片更包含数十万至上百万颗细胞核！），远超常规 DETR 预设的 $100$ 个全局查询槽位；更致命的是，两颗斜向紧贴或相互挤压的细胞核，它们的<strong>水平轴对齐外接矩形框大半面积互相重合（IoU 极高）</strong>，贪心 NMS 极易把真实的相邻细胞核当成重影一刀误删，即便留存，<code>RoIAlign</code> 裁剪出的方框里也会同时塞进三四颗邻居细胞核引发边缘粘连。</li>
  <li><strong>第二道墙：强非凸弯曲与中空跨尺度形态</strong>——培养皿中的神经元突起、巨噬细胞伪足或弯曲如新月的细胞呈强烈非凸形态，<strong>其几何质心甚至直接掉在细胞外侧的凹口背景里</strong>；而组织切片中既有直径仅十几个像素的微圆细胞核，又有跨度数百像素、弯曲折叠的上皮<strong>腺体（Glands）</strong>与内部中空的<strong>腺腔（Lumina）</strong>。</li>
  <li><strong>第三道墙：关键诊断表型的极端长尾稀缺</strong>——在肿瘤微环境中，普通上皮与淋巴细胞占去九成以上，而决定癌症恶性分级的<strong>核分裂象（Mitotic Figures）</strong>占比往往不足 $0.1\%$，极易在常规训练中被大类梯度淹没。</li>
</ul>

<p data-block-id="b-ch10-3-5-roadmap-lead">既然粗糙的中间矩形框在密集粘连与弯曲细胞面前成了累赘，研究者围绕<strong>“怎样不靠传统手工 NMS 框就能精准拆开成百上千个紧贴个体”</strong>，探索出<strong>三条脉络极其清晰的技术路线</strong>（见下方总览图）：</p>

<figure data-block-id="b-ch10-3-5-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 202" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="病理与显微高密度细胞实例分割三大破局技术路线演进图">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Route 1 -->
    <rect x="14" y="14" width="236" height="174" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="132" y="37" font-size="11.8" font-weight="700" fill="#176d67">路线一 · 无框质心距离断崖与多任务</text>
    <text x="132" y="55" font-size="9.8" fill="#466960">（主攻致密近椭圆形病理细胞核与组织）</text>
    <line x1="28" y1="66" x2="236" y2="66" stroke="#cde0d9"/>
    <text x="132" y="85" font-size="10.2" fill="#223e37"><tspan font-weight="700">HoVer-Net</tspan>：回归核内水平/垂直质心</text>
    <text x="132" y="101" font-size="10.0" fill="#223e37">距离 (−1↔+1 交界断崖) + 分水岭</text>
    <text x="132" y="121" font-size="10.0" fill="#176d67">↓ <tspan font-weight="700">HoVer-NeXt</tspan>：三分类 BCB 提速 17 倍</text>
    <text x="132" y="141" font-size="10.0" fill="#176d67">↓ <tspan font-weight="700">Cerberus</tspan>：核 + 腺体 + 腺腔六头联训</text>
    <text x="132" y="161" font-size="10.0" fill="#176d67">↓ <tspan font-weight="700">CellViT</tspan>：亿级病理 ViT 编码器桥接</text>

    <!-- Route 2 -->
    <rect x="262" y="14" width="236" height="174" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="380" y="37" font-size="11.8" font-weight="700" fill="#9c4c27">路线二 · 掩膜内拓扑热扩散向量流</text>
    <text x="380" y="55" font-size="9.8" fill="#6f5344">（专攻质心出界的弯曲/长突起非凸细胞）</text>
    <line x1="276" y1="66" x2="484" y2="66" stroke="#e6d5c8"/>
    <text x="380" y="87" font-size="10.2" fill="#473226">代表：<tspan font-weight="700">Cellpose 系列</tspan></text>
    <text x="380" y="108" font-size="10.0" fill="#473226">在细胞真值掩膜内设点热源做绝热</text>
    <text x="380" y="125" font-size="10.0" fill="#473226">稳态热扩散，网络直接回归处处顺着</text>
    <text x="380" y="142" font-size="10.0" fill="#473226">弯曲腔道流向汇点的单位梯度向量场；</text>
    <text x="380" y="161" font-size="10.0" fill="#9c4c27" font-weight="700">推理期免分水岭，欧拉粒子追踪自然聚类</text>

    <!-- Route 3 -->
    <rect x="510" y="14" width="236" height="174" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="628" y="37" font-size="11.8" font-weight="700" fill="#27477a">路线三 · 免 NMS 查询自动框提示 SAM</text>
    <text x="628" y="55" font-size="9.8" fill="#3a5278">（跨染色/荧光/相差/微生物零样本基础模型）</text>
    <line x1="524" y1="66" x2="732" y2="66" stroke="#ced9ec"/>
    <text x="628" y="87" font-size="10.2" fill="#1f3456">代表：<tspan font-weight="700">CellSAM</tspan></text>
    <text x="628" y="108" font-size="10.0" fill="#1f3456">融合 10-2.6 节 SAM 与 10-3.4 节 DETR：</text>
    <text x="628" y="125" font-size="10.0" fill="#1f3456">用免 NMS 的 CellFinder（数千查询槽位）</text>
    <text x="628" y="142" font-size="10.0" fill="#1f3456">自动检出全图每颗细胞外接框，作为无歧义</text>
    <text x="628" y="161" font-size="10.0" fill="#27477a" font-weight="700">框提示批量驱动微调 SAM 掩膜解码器</text>
  </g>
</svg>
<figcaption>病理与显微高密度细胞实例分割的三大技术路线全景：从无框质心距离场（路线一）到攻克任意非凸形态的热扩散拓扑流场（路线二），再到免 NMS 查询检测器与分割基础大模型的合流（路线三）</figcaption>
</figure>

<h2 data-block-id="b-ch10-3-5-route1-h2">2. 路线一：无框质心距离断崖与全组织/ViT 演进（HoVer-Net → HoVer-NeXt → Cerberus → CellViT）</h2>
<p data-block-id="b-ch10-3-5-hover-lead">先回顾 <a href="#watershed">第 10-2.2 节</a>用负欧氏距离变换 <code>-bwdist(~BW)</code> 切分粘连圆盘的思路：传统距离变换必须先有一张“两目标交界处至少有明显凹颈”的干净二值图才能算出两个独立谷底；可真实 H&amp;E 切片里两颗深染肿瘤细胞核严丝合缝挤成一团光滑椭圆，直接算二值距离变换只会得到单一中心峰值！</p>
${cf('b-ch10-3-4-hover-fig','ch10-3-hover-family','质心距离断崖路线代表架构：(a) HoVer-Net 并联三条上采样解码头（NP 核前景、HoVer 水平/垂直质心归一化距离场、NC 核细粒度分类）并以 Sobel 梯度山脊驱动标记分水岭（Graham et al., MedIA 2019）；(b) 真实粘连细胞核交界处的 −1↔+1 剧烈跳变；(c) HoVer-NeXt 换装 ConvNeXt-v2 主干并精简为双轻量解码头（直接预测边界—中心—背景 BCB 三分类图），实现十亿像素全切片 17 倍推理提速（Baumann et al., MIDL 2024）')}
<ul data-block-id="b-ch10-3-5-hover-pair">
  <li><strong>开山基准 HoVer-Net（Graham et al., 2019，上图 a、b）——人造交界“$+1 \leftrightarrow -1$”悬崖断层</strong>：既然二值掩膜算不出双中心，HoVer-Net 直接让卷积网络凭染色质微纹理把<strong>每颗细胞核内部的“专属归一化坐标”回归出来</strong>！网络后端分叉出三条互补解码支路：① <code>NP</code> 分支预测细胞核前景概率；② 核心 <strong><code>HoVer</code> 分支</strong>以每颗细胞核自身质心为原点，将该核内部像素的水平坐标归一化为 $[-1, +1]$（最左端 $-1$、最右端 $+1$），垂直坐标同理归一化为 $[-1, +1]$。想象左右紧贴的两颗细胞核（上图 b 白箭头处）：<strong>左核右边缘像素刚达到 $+1$，紧挨着它的右核左边缘像素瞬间跌落到 $-1$！</strong>推理时只需对预测的水平/垂直距离场求一次第 10-1 章的 <strong>Sobel 空间导数</strong>，两核粘连缝隙处立刻耸起一道高不可攀的梯度能量山脊，直接充当<strong>标记控制分水岭</strong>的筑坝势垒，干净利落地切开上百颗粘连核；③ <code>NC</code> 分支预测肿瘤、淋巴、间质等像素类别，并在切出的每颗核实例内部做多数投票定出唯一类别。</li>
  <li><strong>高通量革新 HoVer-NeXt（Baumann et al., 2024，上图 c）——三分类拓扑头实现全切片 $17$ 倍提速</strong>：原始 HoVer-Net 并行跑三条重型密集解码器，处理一张临床全切片动辄近一小时。HoVer-NeXt 换上现代自监督 <strong>ConvNeXt-v2</strong> 主干，并大刀阔斧地将空间实例头精简为单条轻量分支——直接预测<strong>“核边界—核中心—背景”三分类拓扑图（BCB-map）</strong>（核中心直接作分水岭种子、核边界直接作堤坝，省去繁重的 HV 梯度后处理），同时将细胞分类头彻底独立解耦并改用 Focal Loss，使全切片吞吐速度飙升 $17$ 倍且大幅提高了罕见核分裂象的检出率。</li>
</ul>

<p data-block-id="b-ch10-3-5-cerb-lead">沿着同一条病理脉络，研究者进一步从“跨尺度多解剖结构协同”与“全局组织视野”两个方向把模型推向新高度（见下图 a、b）：</p>
${cf('b-ch10-3-4-cerb-fig','ch10-3-cerberus-cellvit','全组织多任务联合解码与病理视觉基础模型融合：(a) Cerberus 以单一共享编码器并联驱动细胞核、上皮腺体（Gland）、中空腺腔（Lumen）与组织分型共 6 个任务头，跨数据集协同学习解剖层级上下文（Graham et al., MedIA 2023）；(b) CellViT 将在 1.04 亿张病理图块上预训练的 ViT / SAM 编码器通过多级反卷积跳跃连接桥接至 HoVer 三分支解码头（Hörst et al., MedIA 2024）')}
<ul data-block-id="b-ch10-3-5-cerb-list">
  <li><strong>Cerberus（Graham et al., 2023，上图 a）——“一个共享编码器同时看懂细胞核、腺体与腺腔”</strong>：病理医生诊断结直肠癌或前列腺癌时，绝不只看孤立细胞核，还要看细胞核围成的宏观<strong>腺体（Glands）</strong>管壁是否瓦解、中央白色的<strong>腺腔（Lumen）</strong>是否闭塞。Cerberus 在单一共享主干后并联 $6$ 个任务专属解码头（腺体与腺腔采用“前景概率 + 外轮廓带概率”相减剥离粘连），通过“哪个训练样本有哪项标注就只打开对应分支梯度”的掩码多任务训练，单次前向即可输出从微米级细胞核到毫米级腺体组织的全景病理图谱。</li>
  <li><strong>CellViT（Hörst et al., 2024，上图 b）——用亿级病理预训练 ViT 全局视野赋能 HoVer 解码头</strong>：纯卷积主干受限于局部视野，有时单看一颗细胞核很难分清它是“良性反应性增生上皮”还是“恶性肿瘤核”。CellViT 将在逾 <strong>$1$ 亿张病理图块上自监督预训练的视觉 Transformer（ViT）编码器</strong>引入编码端，从浅、中、深四层抽取全局上下文特征经转置卷积重构出类 U-Net 多尺度跳跃连接，末端继续保留擅长亚像素切分的 HoVer 三分支头，实现了“大视野辨组织语境、细距离场切紧贴微核”的优势互补。</li>
</ul>

<h2 data-block-id="b-ch10-3-5-route2-h2">3. 路线二：攻克任意强非凸细胞的拓扑热扩散流场（Cellpose）</h2>
<p data-block-id="b-ch10-3-5-pose-lead">回头审视路线一的 HoVer 质心距离场，会发现它暗含了一个几何前提：目标得大致是凸的或星形的。一旦面对培养细胞显微图像中带细长分叉伪足的细胞，或如下图 (a1) 所示弯曲如新月的非凸细胞，<strong>它的几何质心直接掉进了细胞外面的背景凹口里——从首尾两端指向质心的直线箭头会穿墙越界，把好好的一颗细胞拦腰斩成两截！</strong></p>
${cf('b-ch10-3-5-pose-fig','ch10-3-cellpose-flow','Cellpose 攻克强非凸弯曲细胞的拓扑热扩散流场机理（Stringer et al., Nature Methods 2021）：(a1) 弯曲细胞的几何质心落入外部凹腔导致直线质心向量穿墙失效；(a2) 在真值掩膜内放置点热源模拟绝热边界稳态热扩散；(a3) 网络学习预测处处顺着弯曲腔道指向内部汇点的二维单位拓扑梯度向量流场；(a4) 推理期免分水岭，令前景像素沿流场迭代追踪自动收敛至各自细胞内部唯一不动点')}
<p data-block-id="b-ch10-3-5-pose-p">Stringer 与 Pachitariu 在 <strong>Cellpose</strong>（<em>Nature Methods</em> 2021）中设计出极具物理巧思的<strong>拓扑热扩散向量流任务头</strong>（上图 a2–a4）：</p>
<ol data-block-id="b-ch10-3-5-pose-steps">
  <li><strong>训练阶段构造“永不穿墙”的顺腔道向量场</strong>：在每颗真值细胞内部选定中心像素放一颗持续加热的<strong>点热源</strong>（图 a2 青色亮点），把细胞外边界设为绝热墙壁，在掩膜内部迭代求解离散拉普拉斯热传导直至稳态。因为热量只能顺着细胞内部腔道拐弯流淌，对稳态温度场求空间梯度并归一化为单位向量 $(\mathbf{F}_x, \mathbf{F}_y)$，就得到了一幅<strong>哪怕细胞九曲十八弯、箭头也处处顺着管腔内部指向唯一热源汇点</strong>的拓扑向量流场（图 a3）！网络只需极其清爽地输出 <strong>$3$ 个通道（水平流 $\hat{\mathbf{F}}_x$、垂直流 $\hat{\mathbf{F}}_y$ 与前景概率 $\hat{P}$）</strong>。</li>
  <li><strong>推理阶段免分水岭的“顺流漂移聚类”</strong>：测试时根本不需要分水岭——直接在每个前景像素上放一颗虚拟水滴，顺着网络预测的箭头方向一步步往前漂移迭代 $\mathbf{p}^{(t+1)} = \mathbf{p}^{(t)} + \Delta t\,\hat{\mathbf{F}}(\mathbf{p}^{(t)})$（欧拉积分，图 a4）：属于同一个弯曲细胞的所有像素都会像百川归海一样停靠在同一个内部汇点上，把终点聚在一起的像素归为同一实例即可无损还原任意复杂形态！</li>
</ol>

<p data-block-id="b-ch10-3-5-lab-lead">在下方交互实验中同时观察“三颗紧密挤压的椭圆细胞核”与“一颗强烈弯曲的马蹄形非凸细胞”：切换对比 <strong>HoVer 质心距离场（配 Sobel 交界山脊）</strong>、<strong>HoVer-NeXt 三分类 BCB 图</strong>与 <strong>Cellpose 热扩散拓扑流场</strong>，并点击动态演示按钮亲眼观察像素粒子如何顺着弯曲流场汇聚成独立实例：</p>
`)+lab('cell-instance-fields-lab','致密粘连核与非凸弯曲细胞的三种实例表征场对比实验','切换查看同一组“粘连三核 + 弯曲非凸细胞”在 HoVer 水平/垂直质心距离场、HoVer-NeXt 三分类 BCB 图与 Cellpose 热扩散拓扑流场下的任务头输出；点击“▶ 动态演示流场粒子收敛”观察像素粒子如何沿向量场轨迹聚合成独立实例。')+reading(H`

<h2 data-block-id="b-ch10-3-5-route3-h2">4. 路线三：免 NMS 查询检测器自动框提示分割大模型（CellSAM）</h2>
<p data-block-id="b-ch10-3-5-sam-lead">在本章收官之处，让我们把 <a href="#supervised-sam-segmentation">第 10-2.6 节</a>的分割大模型 <strong>SAM</strong> 与 <a href="#vit-detr-query-heads">第 10-3.4 节</a>免 NMS 的 <strong>DETR 查询检测器</strong>连接起来，见证一场水到渠成的知识会师！如果直接拿原版 SAM 去全自动分割密集细胞切片，由于没有人工提示，SAM 只能在全图盲撒均匀网格点试探——面对上千颗大小不一的细胞不仅极慢，而且<strong>单点提示存在严重的“只抠核仁 vs. 抠整颗细胞 vs. 抠一整团细胞簇”多粒度歧义</strong>；反过来，原论文实验发现，<strong>只要给 SAM 提供紧贴每颗细胞四边的“外接矩形框提示（Box Prompt）”，语义歧义就会瞬间消失，分割精度极高！</strong></p>
${cf('b-ch10-3-5-cellsam-fig','ch10-3-cellsam-arch','通用细胞分割基础模型 CellSAM 原论文架构与跨模态零样本实测（Israel et al., Nature Methods 2025）：(a) 图像经共享 ViT 编码器提取特征后，上支路 CellFinder（基于免 NMS 的 Anchor-DETR，扩容至数千查询槽位）自动检出全图每颗细胞外接框，直接作为无歧义框提示驱动下支路微调 SAM 掩膜解码器；(b) 无需人工提示在荧光组织切片、相差培养细胞、酵母与细菌显微图像上的零样本实例分割效果')}
<p data-block-id="b-ch10-3-5-sam-p">问题只剩下最后一步：谁来替人类自动画出全图上千颗细胞的外接框，还不能被高密度重叠的 NMS 误杀？<strong>CellSAM</strong>（Israel et al., <em>Nature Methods</em> 2025，上图 a）给出了严丝合缝的闭环设计：在同一个微调后的 <strong>SAM-ViT 图像编码器</strong>后面并联上下两条支路——上支路 <strong><code>CellFinder</code></strong> 正是一个<strong>将查询槽位数扩容至 $3500$ 个的免 NMS Anchor-DETR 检测头</strong>（靠匈牙利一对一匹配从容检出密集紧挨的每一颗细胞框而绝无 NMS 误删）；检出的全部细胞框随即自动送入下支路 <strong>SAM 提示编码器与掩膜解码器</strong>并行抠出每颗细胞的精细掩膜，从而在不需任何人工点击的条件下，一举实现了横跨组织切片、荧光、相差、酵母与细菌（上图 b）的零样本全自动通用细胞实例分割。</p>

${disclosure('扩展阅读：病理实例分割的关键复合损失函数设计（HoVer-Net 的 MSGE 梯度损失与 Cerberus 任务掩码损失）',H`
<p data-block-id="b-ch10-3-5-loss-ext"><strong>1. 为什么 HoVer-Net 单靠均方误差 MSE 不够，还必须加一项梯度均方误差 $\mathcal{L}_{\mathrm{MSGE}}$？</strong>：如果对水平/垂直质心距离场 $(\hat{H}, \hat{V})$ 只算普通像素均方误差 $\mathcal{L}_{\mathrm{MSE}}$，神经网络在两颗粘连细胞核的交界缝隙处很容易“和稀泥”，输出一条从 $+1$ 缓慢滑向 $-1$ 的平缓斜坡，导致分水岭大坝决口粘连。为此 HoVer-Net 显式用 $5\times 5$ Sobel 算子 $(\nabla_x, \nabla_y)$ 惩罚预测距离场的<strong>空间一阶导数误差</strong>：</p>
${formula('b-ch10-3-4-msge-eq',H`\mathcal{L}_{\mathrm{MSGE}} = \frac{1}{|M|}\sum_{i\in M}\Bigl(\nabla_x \hat{H}_i - \nabla_x H_i\Bigr)^2 + \frac{1}{|M|}\sum_{i\in M}\Bigl(\nabla_y \hat{V}_i - \nabla_y V_i\Bigr)^2`)}
<p data-block-id="b-ch10-3-5-loss-ext2">迫使交界处在单个像素跨度内呈现刀切般的 $+1 \to -1$ 垂直断崖（再配合 <code>NP</code> 与 <code>NC</code> 分支的交叉熵 + Dice 损失联合训练）。</p>
<p data-block-id="b-ch10-3-5-loss-ext3"><strong>2. Cerberus 怎样拼合“各标各的”残缺公开数据集？</strong>：公开医学数据集往往“数据集 A 医生只标了腺体没标细胞核，数据集 B 只标了细胞核没标腺体”。Cerberus 为每个训练样本 $n$ 和第 $t$ 项任务引入二值有效掩码 $\mathbb{I}_{n,t} \in \{0, 1\}$，总损失写作 $\mathcal{L}_{\mathrm{Cerberus}} = \sum_{n}\sum_{t} \mathbb{I}_{n,t}\lambda_t \mathcal{L}_t(\Psi_t(\Phi(\mathbf{x}_n)), \mathbf{y}_{n,t})$——当前图块缺哪项标注就自动屏蔽该解码头的反向梯度，从而将十余个异构单任务数据集无缝汇聚到同一个共享编码器上。</p>`)}

${table('b-ch10-3-4-summary-tbl', ['代表模型', '所属技术路线', '核心任务头（Task Head）输出', '实例还原机制与核心场景优势'], [
  ['<strong>HoVer-Net</strong><br>(MedIA 2019)', '路线一：质心距离断崖', '核前景 <code>NP</code> + <strong>水平/垂直质心归一化距离 $(H,V)$</strong> + 核分类 <code>NC</code>', 'Sobel 距离梯度脊 + 标记分水岭（配 MSGE 梯度损失）；致密近椭圆病理细胞核分割经典基线'],
  ['<strong>HoVer-NeXt</strong><br>(MIDL 2024)', '路线一：高通量拓扑简化', '<strong>边界—中心—背景三分类图（BCB）</strong> + 独立 Focal Loss 细胞分类头', '中心作种子、边界作势垒直接分水岭 + 块预拼接；十亿像素全切片提速 $17\\times$，善抓罕见核分裂象'],
  ['<strong>Cerberus</strong><br>(MedIA 2023)', '路线一：全组织多任务协同', '共享主干并联 <strong>$6$ 个专属解码头</strong>（细胞核、腺体、腺腔前景+轮廓与组织类）', '部分标注任务掩码损失融合异构数据集；单次前向同步解析微观细胞核与宏观腺体构筑'],
  ['<strong>CellViT</strong><br>(MedIA 2024)', '路线一：病理基础编码器融合', '亿级病理图块预训练 <strong>ViT 编码器多级反卷积跳连 + HoVer 三分支头</strong>', '将大视野全局组织微环境语境注入局部质心距离解码，显著降低相似核表型错分'],
  ['<strong>Cellpose</strong><br>(Nat. Methods 2021)', '路线二：掩膜内拓扑热扩散流', '细胞前景概率 + <strong>绝热边界稳态热扩散导出的二维单位梯度向量流场</strong>', '<strong>免分水岭</strong>：推理期沿流场做欧拉粒子追踪收敛至内部汇点，攻克质心出界的弯曲与长突起非凸细胞'],
  ['<strong>CellSAM</strong><br>(Nat. Methods 2025)', '路线三：免 NMS 查询提示大模型', '共享 ViT + <strong><code>CellFinder</code>（扩容 Anchor-DETR）自动框提示 $\\to$ <code>SAM 解码器</code></strong>', '兼具免 NMS 密集框检出与框提示消歧能力，实现跨病理、荧光、相差与微生物的零样本全自动分割']
])}

${reviewHeading('b-ch10-3-4-review')}
${quiz('pathology-heads-quiz',H`对比计算病理与显微细胞实例分割三大技术路线中的代表模型 HoVer-Net、Cellpose 与 CellSAM，下列说法<strong>正确</strong>的是：`,['面对几何质心落在细胞外部凹槽中的强烈弯曲马蹄形细胞，指向几何质心的直线位移场比 Cellpose 的掩膜内热扩散流场更能保持细胞完整性','HoVer-Net 回归核内水平/垂直归一化质心距离制造交界梯度断崖驱动分水岭切分粘连核；Cellpose 通过掩膜内绝热稳态热扩散生成顺腔道拐弯的拓扑梯度流场并以粒子追踪攻克非凸细胞；CellSAM 则以免 NMS 的 DETR 式 CellFinder 自动检出全图细胞框作为无歧义提示驱动 SAM 掩膜解码器','CellSAM 在推理时先用均匀网格单点提示调用原版 SAM，再在末尾依靠低阈值贪心边界框 NMS 删除重叠细胞'],1,H`直线质心距离场适用于近似凸形细胞核（<strong>HoVer-Net</strong> 借 $+1\to -1$ 交界断崖与分水岭切开粘连），但在质心落于胞外的强非凸细胞上会穿墙截断；<strong>Cellpose</strong> 用绝热边界热扩散构造顺腔道流向内部热源的拓扑流场与欧拉粒子聚类完美化解非凸形态；<strong>CellSAM</strong> 则利用免 NMS 的 Anchor-DETR（<code>CellFinder</code>）自动生成紧贴每颗细胞的外接框提示驱动微调 SAM，消除了盲撒点缓慢与单点多粒度歧义。`)}
`));
