/* 第 10-3 章：目标检测与实例分割 */
'use strict';

cp('10-3','1','detection-instance-basics','从语义掩膜到个体实例：问题界定、检测头损失与 NMS *','语义/实例/全景分割与 PQ 指标 · 锚框与无锚框参数化 · IoU→GIoU→CIoU 损失 · Focal Loss 与 NMS 边界',reading(H`
<p data-block-id="b-ch10-3-1-hook">在 <a href="#supervised-sam-segmentation">第 10-2.6 节</a>中，U-Net 等有监督编码—解码网络漂亮地解决了“每个像素属于哪一种类别”的语义分割问题，而分割大模型 SAM 则实现了“用户在目标上点一个点或拉一个框，模型切出对应二值掩膜”的交互式分割。然而在自动驾驶行人计数、工业零件逐个质检以及数字病理切片细胞核定量统计中，我们面临一个更进一步的挑战：<strong>在没有任何人工点击提示的前提下，如果五名行人肩并肩站在一起、或者上百颗肿瘤细胞核紧密挤压粘连，普通语义分割会把它们连成同一大片前景连通域——网络究竟该如何自动数清画面里有几个独立目标、定出各自的位置与类别，并把每个个体的像素轮廓单独切分出来？</strong></p>

<h2 data-block-id="b-ch10-3-1-tasks-h2">1. 四类视觉定位与分割任务的严格区分及全景质量（PQ）指标</h2>
<p data-block-id="b-ch10-3-1-tasks-lead">围绕“是否区分同类不同个体”与“输出矩形框还是像素级掩膜”，现代计算机视觉将目标级场景解析划分为四项递进任务（对照下图 a–d）：</p>
${cf('b-ch10-3-1-fig','ch10-3-tasks-and-losses','四类场景解析任务对比及检测头核心损失函数机理：(a)–(d) 同一多目标粘连场景下的语义分割、目标检测、实例分割与全景分割输出差异；(e) 坐标 L₁ 误差与真实重叠度脱节，以及两框不相交时 GIoU 借助最小闭包框 C 维持优化拉力；(f) Focal Loss 通过调制因子 (1 − p_t)^γ 压制海量易分背景梯度的定量曲线')}
<ul data-block-id="b-ch10-3-1-task-list">
  <li><strong>语义分割（Semantic Segmentation，图 a）</strong>：为全图每个像素分配一个语义类别标签，<strong>不区分同一类别的不同个体</strong>（彼此接触的三枚圆盘合并成同一连通区域）。</li>
  <li><strong>目标检测（Object Detection，图 b）</strong>：在图像中找出所有感兴趣的可数个体，为每个个体输出一个<strong>轴对齐外接矩形框（Bounding Box，$b = [x_c, y_c, w, h]$ 或 $[x_1, y_1, x_2, y_2]$）</strong>以及对应的类别标签与置信度得分。</li>
  <li><strong>实例分割（Instance Segmentation，图 c）</strong>：目标检测与语义分割的结合——仅针对可数前景目标（常称 <strong>Things</strong>，如人、车、细胞核），<strong>既要区分每一个独立个体并识别其类别，又要为每个个体输出精确到像素级的二值分割掩膜</strong>。</li>
  <li><strong>全景分割（Panoptic Segmentation，图 d）</strong>：Kirillov 等人（CVPR 2019）提出的统一任务，要求为图像中每一个像素同时赋予 $(c_p, z_p)$ 二元组：对于不可数的背景材质区域（常称 <strong>Stuff</strong>，如天空、道路、托盘、病理间质基质）只赋语义类别，而对于可数前景对象（<strong>Things</strong>）同时赋予语义类别与唯一的个体实例编号 $z_p$，且不同实例掩膜严格互不重叠。</li>
</ul>

<p data-block-id="b-ch10-3-1-pq-p"><strong>如何用单一指标公平衡量实例/全景分割的好坏？</strong>在检测与细胞实例分割竞赛（如 COCO 与病理 CoNiC / PanNuke）中，除多阈值平均精度（mAP）外，最通用的黄金指标是<strong>全景质量（Panoptic Quality, PQ）</strong>。对某一类别，若预测实例掩膜 $p$ 与真值实例掩膜 $g$ 的交并比 $\mathrm{IoU}(p, g) \gt 0.5$，则构成唯一严格的一对一真阳性匹配（记入集合 $\mathrm{TP}$；数学上可证 $\mathrm{IoU} \gt 0.5$ 时任何真值最多只会匹配到一个预测掩膜），未匹配上的预测记为假阳性 $\mathrm{FP}$，漏检真值记为假阴性 $\mathrm{FN}$。$\mathrm{PQ}$ 的定义及其直白拆解为：</p>
${formula('b-ch10-3-1-pq-eq',H`\mathrm{PQ} = \frac{\displaystyle\sum_{(p,g)\in\mathrm{TP}} \mathrm{IoU}(p, g)}{|\mathrm{TP}| + \frac{1}{2}|\mathrm{FP}| + \frac{1}{2}|\mathrm{FN}|} = \underbrace{\frac{\displaystyle\sum_{(p,g)\in\mathrm{TP}} \mathrm{IoU}(p, g)}{|\mathrm{TP}|}}_{\mathrm{SQ}\text{（分割质量：配对实例的平均 IoU）}} \times \underbrace{\frac{|\mathrm{TP}|}{|\mathrm{TP}| + \frac{1}{2}|\mathrm{FP}| + \frac{1}{2}|\mathrm{FN}|}}_{\mathrm{RQ}\text{（识别质量：个体级检出 } F_1 \text{ 分数）}}`)}

<h2 data-block-id="b-ch10-3-1-head-core">2. 任务头的核心命题：如何从固定特征图输出不定长个体集合？</h2>
<p data-block-id="b-ch10-3-1-head-p1">无论是 ResNet、ConvNeXt 还是 ViT，视觉主干网络（Backbone）与特征金字塔（FPN）提取出的始终是形状规则固定的三维特征张量 $\mathcal{F} \in \mathbb{R}^{C\times H'\times W'}$；但输入照片里可能空无一物（$0$ 个实例），也可能有 $3$ 辆汽车或 $800$ 颗细胞核。<strong>所谓“任务头（Task Head）设计”，本质上就是设计一套可微的解码映射与配套损失函数，把固定网格上的特征张量翻译成数量可变、彼此分离的个体框或个体掩膜</strong>。纵观近十年演进，所有主流框架都归结为以下四条核心设计思想（将在后续三节逐一展开）：</p>
<ol data-block-id="b-ch10-3-1-four-routes">
  <li><strong>两阶段“先提议候选框、再对齐裁剪精修”路线（10-3.2 节 R-CNN 系列）</strong>：第一级轻量提议头先筛出数百个可能含目标的感兴趣区域（RoI），第二级用 <code>RoIAlign</code> 抠出等尺寸局部特征逐一精分类、修边框并预测局部单实例二值掩膜；</li>
  <li><strong>单阶段“稠密网格直出 + 线性原型组装”路线（10-3.2 节 YOLO 系列）</strong>：直接在特征金字塔每个空间网格点上并行回归边框与类别得分（后经 NMS 滤除重复框），若需实例分割则将该框预测的一组线性系数与全图共享原型掩膜相乘组装；</li>
  <li><strong>Transformer“可学习查询槽位 + 二分图一对一集合预测”路线（10-3.3 节 DETR / Mask2Former 系列）</strong>：预设 $N$ 个全局对象查询向量（Object Queries）通过注意力直接认领目标，训练期用匈牙利算法做一对一最优指派，从源头淘汰手工锚框与 NMS 后处理；</li>
  <li><strong>全分辨率“像素级几何距离场 / 拓扑向量流场 + 确定性凝聚”路线（10-3.4 节病理与细胞分割系列）</strong>：针对成百上千个超高密度紧贴细胞，放弃外接矩形框，让像素解码器直接预测“每个像素指向所属个体中心的位移场、热扩散梯度流或三分类边界—中心图”，再由分水岭或常微分方程积分一次性聚合成任意数量的精确实例。</li>
</ol>

<h2 data-block-id="b-ch10-3-1-losses-h2">3. 现代检测头的三大通用基石：框参数化、IoU 族损失、Focal Loss 与 NMS</h2>
<p data-block-id="b-ch10-3-1-anchor-p">在深入具体网络之前，先厘清几乎所有检测头都会用到的三块基础积木：</p>
<ul data-block-id="b-ch10-3-1-bricks">
  <li><strong>从锚框偏移（Anchor-Based）到无锚框直归（Anchor-Free）</strong>：早期检测头（Faster R-CNN、YOLOv3/v5）在特征图每个格子中心预先铺设多组不同宽高比的参考<strong>锚框（Anchors）</strong>，网络回归真实框相对于锚框的中心偏移与宽高对数缩放比 $(\Delta x, \Delta y, \ln(w/w_a), \ln(h/h_a))$；这需要针对特定数据集做 K-means 聚类调锚框超参数。现代检测头（FCOS、YOLOX、YOLOv8）普遍转向更清爽的<strong>无锚框（Anchor-Free）设计</strong>：直接把落入目标内部的特征网格点 $(x_g, y_g)$ 当作正样本中心，令回归分支直接预测该网格点到目标左、上、右、下四条边界的非负距离 $(l, t, r, b)$！</li>
  <li><strong>边界框回归损失演进（$L_1/\text{Smooth-}L_1 \to \mathrm{IoU} \to \mathrm{GIoU} \to \mathrm{CIoU}$）</strong>：早年直接对框的四个坐标分量独立算 Smooth-$L_1$ 损失存在两大缺陷：一是忽略了四条边的几何耦合与尺度归一化（如前图 e 左侧，大框与小框承受完全相同的 $L_1 = 2.4$ 坐标偏差，真实 $\mathrm{IoU}$ 却分别是 $0.60$ 与 $0.29$）；二来若改用尺度不变的 $\mathcal{L}_{\mathrm{IoU}} = 1 - \frac{|A\cap B|}{|A\cup B|}$，一旦预测框 $B$ 与真值框 $A$ <strong>完全不相交</strong>（$|A\cap B|=0$），无论相隔十万八千里还是仅差一线，$\mathcal{L}_{\mathrm{IoU}} \equiv 1$ 恒为常数，<strong>梯度彻底归零</strong>，网络不知该往哪个方向挪框！<br>
  Rezatofighi 等人（CVPR 2019）提出的<strong>广义交并比（GIoU）</strong>引入同时包住 $A, B$ 两框的<strong>最小外接闭包矩形 $C$</strong>（前图 e 右侧橙色虚线框），减去闭包框内既不属于 $A$ 也不属于 $B$ 的空隙占比：
  ${formula('b-ch10-3-1-giou-eq',H`\mathrm{GIoU}(A, B) = \mathrm{IoU}(A, B) - \frac{|C \setminus (A\cup B)|}{|C|} \in (-1,\, 1],\qquad \mathcal{L}_{\mathrm{GIoU}} = 1 - \mathrm{GIoU}(A, B)`)}
  当两框不相交时，两框离得越远，闭包框 $C$ 里的空隙占比越接近 $1$，$\mathrm{GIoU}$ 越趋近 $-1$，最小化 $\mathcal{L}_{\mathrm{GIoU}}$ 会强力压缩闭包框 $C$ 的面积从而把预测框一路拉向真值框！后续 Zheng 等人（AAAI 2020）提出的 <strong>DIoU / CIoU 损失</strong>进一步将惩罚项升级为“两框中心点欧氏距离平方除以闭包框对角线长度平方 $\rho^2(\mathbf{b},\mathbf{b}^{gt})/c^2$ + 宽高比一致性惩罚 $\alpha v$”，使沿对角方向的框回归收敛速度再上新台阶，成为当今 YOLO 与 DETR 系列的标配框损失。</li>
  <li><strong>类别极度不平衡与 Focal Loss（Lin et al., ICCV 2017）</strong>：稠密检测头一次在全图撒下上万个候选位置，其中真正对准前景目标的正样本往往只有寥寥十几个，其余 $99.9\%$ 全是简单背景！若用普通交叉熵 $-\ln p_t$（$p_t$ 为模型赋予真实类别的概率），尽管每个简单背景格子的损失只有 $0.05$，上万个背景加起来的总梯度也会把十几个前景正样本彻底淹没。<strong>Focal Loss</strong> 在交叉熵前乘上一个随置信度动态衰减的调制因子 $(1 - p_t)^\gamma$（常取聚焦参数 $\gamma = 2$，类别平衡权重 $\alpha_t$）：
  ${formula('b-ch10-3-1-focal-eq',H`\mathcal{L}_{\mathrm{FL}}(p_t) = -\alpha_t\,(1 - p_t)^\gamma \ln(p_t)`)}
  如前图 (f) 所示：对于模型已有 $p_t = 0.9$ 把握判准的简单背景样本，$(1 - 0.9)^2 = \mathbf{0.01}$，其损失权重瞬间被削减 $100$ 倍；而对于错判或难分样本（$p_t = 0.1$），$(1-0.1)^2 = 0.81$ 几乎原样保留梯度，迫使网络集中全部火力攻克难分前景与罕见长尾类别。</li>
  <li><strong>非极大值抑制（NMS）去重及其高密度拥挤盲区</strong>：由于目标中心附近的相邻几个网格点都会对同一个目标输出高置信度预测框，卷积检测器在推理末尾通常运行贪心 <strong>NMS</strong>：按分类得分从高到低排序，每次取出当前最高分框 $\hat{b}_{\max}$ 保留，并将所有与它同类别且 $\mathrm{IoU}(\hat{b}_{\max}, \hat{b}_j) \gt \tau_{\mathrm{nms}}$ 的其余候选框视作“重复冗余框”直接删除。这一启发式规则在稀疏场景干净利落，但面对<strong>两个真实同类个体紧挨甚至大部分重叠</strong>（如拥挤人群或重叠细胞）时就会陷入死结：$\tau_{\mathrm{nms}}$ 设低了会误杀紧挨的真实邻居（漏检），设高了又会在同一目标身上留下双框（虚警）！</li>
</ul>

<p data-block-id="b-ch10-3-1-lab-lead">在下方交互实验中切换“两框回归损失探究”与“高密度重叠目标 NMS 阈值两难”两种模式：亲手拖动预测框跨越不相交区间验证 $\mathrm{IoU}$ 梯度死区与 $\mathrm{GIoU}/\mathrm{DIoU}$ 的连续拉力，并观察贪心 NMS 在紧邻目标上的保留与误删边界：</p>
`)+lab('iou-nms-head-lab','边界框 IoU / GIoU / DIoU 损失特性与重叠目标 NMS 去重实验','模式①拖动红色预测框（从不相交到完全重合），实时对比 L₁、IoU、GIoU 与 DIoU 损失数值；模式②在紧邻双目标场景下调节 NMS 交并比阈值 τ_nms，观察“去重”与“误杀真实邻近目标”的冲突。')+reading(H`
${reviewHeading('b-ch10-3-1-review')}
${quiz('giou-focal-nms-quiz',H`关于现代目标检测与实例分割任务头中的 GIoU 损失、Focal Loss 与贪心非极大值抑制（NMS），下列判断<strong>正确</strong>的是：`,['当预测框与真值框在画面上完全不相交时，标准 IoU 损失 1 − IoU 依然能根据两框间距远近提供非零梯度引导预测框靠近真值框','Focal Loss 通过乘上调制因子 (1 − p_t)^γ（γ > 0），将模型已高置信度判准的海量简单负样本损失大幅衰减，使梯度集中于难分样本；而贪心 NMS 在两个同类真实目标高度重叠时面临低阈值误杀真实邻居、高阈值残留重框的固有局限','全景质量指标 PQ 只统计前景可数目标的分类准确率，与分割掩膜的像素级边界贴合精度 IoU 无关'],1,H`两框不相交时 $|A\cap B|=0 \Rightarrow \mathrm{IoU}\equiv 0$，标准 $\mathcal{L}_{\mathrm{IoU}} \equiv 1$ 陷入零梯度平台，必须依靠 <strong>GIoU / DIoU / CIoU</strong> 引入闭包框空隙或中心点距离提供拉力；<strong>Focal Loss</strong> 利用 $(1-p_t)^\gamma$ 指数级压制高置信度简单样本（$p_t\to 1$）的损失贡献；全景质量 $\mathrm{PQ} = \mathrm{SQ} \times \mathrm{RQ}$ 同时耦合了配对实例的平均掩膜 $\mathrm{IoU}$（$\mathrm{SQ}$）与检出 $F_1$（$\mathrm{RQ}$）。`)}
`));

cp('10-3','2','rcnn-yolo-task-heads','两阶段与单阶段卷积框架的任务头设计：R-CNN 系列与 YOLO 系列 *','Faster R-CNN 区域提议头 · Mask R-CNN 的 RoIAlign 与类解耦二值掩膜头 · YOLO 耦合头到解耦无锚框头 · YOLACT / YOLO-Seg 原型线性组合头',reading(H`
<p data-block-id="b-ch10-3-2-hook">在卷积神经网络主导的十年间，围绕“怎样在速度与像素级定位精度之间取得平衡”，目标检测与实例分割演化出泾渭分明又相互借鉴的两大流派：以 <strong>R-CNN 家族</strong>为代表的<strong>两阶段（Two-Stage，“粗筛提议 $\to$ 局部对齐精修”）</strong>路线，以及以 <strong>YOLO 家族</strong>为代表的<strong>单阶段（One-Stage，“全图网格一步直出”）</strong>路线。剥开各代模型不断更替的主干网络外壳，它们最核心的技术飞跃几乎全部发生在<strong>末端任务头与多任务损失的解耦设计</strong>上。</p>
${cf('b-ch10-3-2-fig','ch10-3-rcnn-yolo-heads','两阶段 R-CNN 系列与单阶段 YOLO 系列的核心任务头架构对比（均摘自各原论文）：(a1)–(a2) Mask R-CNN 在 Faster R-CNN 基础上并行挂载全卷积掩膜头，并以取消坐标取整的 RoIAlign 双线性采样消除像素错位；(b) YOLO 检测头从单支路耦合输出（上）向分类/回归双支路解耦（下）的演进；(c) YOLACT / YOLO-Seg 单阶段实例分割通过“全图共享原型掩膜 × 每框 32 维线性系数”免除局部特征重采样')}

<h2 data-block-id="b-ch10-3-2-rcnn-h2">1. 两阶段（Two-Stage）任务头演进：从 Faster R-CNN 到 Mask R-CNN</h2>
<p data-block-id="b-ch10-3-2-rcnn-hist">早期 <strong>R-CNN</strong>（Girshick et al., 2014）先用传统低层颜色纹理合并算法（Selective Search）在原图上盲提约 $2000$ 个候选框，把每个框缩放到固定大小单独跑一遍 CNN，检测一张图耗时数十秒；<strong>Fast R-CNN</strong>（2015）改为对整幅图像只跑一次主干卷积得到共享特征图，再在特征图上抠出各个候选框区域池化为固定尺寸；而真正奠定现代两阶段标准架构的 <strong>Faster R-CNN</strong>（Ren et al., NeurIPS 2015）把候选框提议也一并做成了可端到端训练的卷积任务头，形成了<strong>前后接力的两级任务头闭环</strong>：</p>
<ul data-block-id="b-ch10-3-2-faster-list">
  <li><strong>第一阶段任务头——区域提议网络（Region Proposal Network, RPN）</strong>：在主干/FPN 特征图上滑动一个 $3\times 3$ 卷积核，后接两个并行的 $1\times 1$ 卷积输出支路：① <strong>二分类前景得分头（Objectness Head）</strong>——不管具体是猫、是车还是人，只判断每个锚框里“有前景物体还是纯背景”（二元交叉熵损失）；② <strong>粗框偏移回归头</strong>——粗调前景锚框的四维位置偏移（Smooth-$L_1$ 损失）。经 NMS 筛出得分最高的前 $300\sim 1000$ 个高质量候选框（RoIs）送入第二阶段。</li>
  <li><strong>第二阶段任务头——RoI 精细分类与特定类别框精修头</strong>：从共享特征图上把每个候选框对应的局部矩形特征块裁剪对齐成固定网格（如 $7\times 7$），送入全连接/卷积头，同时输出 <strong>$K+1$ 类（含背景类）Softmax 细粒度概率</strong>与<strong>针对各类别的精细框坐标修正量</strong>。</li>
</ul>

<p data-block-id="b-ch10-3-2-mrcnn-lead">2017 年，He 等人提出里程碑式的 <strong>Mask R-CNN</strong>（上图 a1），仅在 Faster R-CNN 第二阶段旁<strong>再并联一条小型全卷积（FCN）掩膜预测支路</strong>（将 $14\times 14$ 的 RoI 特征经多层卷积与一次 $2\times 2$ 转置卷积上采样输出 $28\times 28$ 掩膜），便一举统治了实例分割基准。其成功绝非简单的“多加一个分支”，而是依靠两项直击本质的任务头与损失创新：</p>
<ol data-block-id="b-ch10-3-2-mrcnn-keys">
  <li><strong>用零量化的 <code>RoIAlign</code> 取代粗糙的 <code>RoIPool</code>（消除像素级空间错位）</strong>：假设主干网络下采样步幅为 $16$，原图上一个连续坐标浮点候选框宽为 $200\text{ px}$，映射到特征图上宽度为 $200/16 = 12.5$ 格。旧版 <code>RoIPool</code> 先强行四舍五入取整为 $12$ 格（第一次量化），再切成 $7\times 7$ 子桶时 $12/7 \approx 1.71$ 又强行按整数格边界切分（第二次量化）——在特征图上偏了 $0.5$ 格，投回原图就是整整 $8$ 个像素的轮廓错位！如上图 (a2) 所示，<strong><code>RoIAlign</code> 彻底废除了所有坐标取整操作</strong>：保持浮点 RoI 边界与浮点 $m\times m$ 子格划分不动，在每个子格内部均匀布置 $4$ 个浮点采样点，直接用周围 $4$ 个特征图整数格点做<strong>双线性插值</strong>取值再池化，使局部 RoI 特征与原图像素严格一一对齐（仅此一项改进就使掩膜精度跃升逾 $10\%$）。</li>
  <li><strong>“类间解耦”的 $K\times m\times m$ 二值掩膜头与单通道 Sigmoid BCE 损失</strong>：回顾语义分割 FCN / U-Net，网络末端通常输出 $K$ 通道并在每个像素上做 $K$ 类 Softmax 多分类交叉熵，这意味着所有类别在每个像素上激烈竞争。Mask R-CNN 反其道而行之：令掩膜分支直接输出 $K$ 张分辨率为 $m\times m$（如 $28\times 28$）的<strong>独立二值掩膜</strong>（每类一张）。在计算多任务总损失 $\mathcal{L} = \mathcal{L}_{\mathrm{cls}} + \mathcal{L}_{\mathrm{box}} + \mathcal{L}_{\mathrm{mask}}$ 时，<strong>若当前 RoI 的真实类别为第 $c^*$ 类，则 $\mathcal{L}_{\mathrm{mask}}$ 仅抽取第 $c^*$ 号通道的 $m^2$ 个像素执行逐像素 Sigmoid 二元交叉熵（其余 $K-1$ 个通道的输出完全不参与损失反传！）</strong>：
  ${formula('b-ch10-3-2-mrcnn-loss',H`\mathcal{L}_{\mathrm{mask}}\bigl(\text{RoI of class } c^*\bigr) = -\frac{1}{m^2}\sum_{u=1}^{m}\sum_{v=1}^{m}\Bigl[y_{u,v}\ln \sigma\!\bigl(\hat{M}_{u,v}^{(c^*)}\bigr) + (1 - y_{u,v})\ln\!\bigl(1 - \sigma(\hat{M}_{u,v}^{(c^*)})\bigr)\Bigr]`)}
  推理时先由分类头判定该框是哪一类 $\hat{c}$，再去取第 $\hat{c}$ 号通道掩膜双线性放大填回预测框位置并按 $0.5$ 二值化。这种<strong>“让分类头专心管是什么类、让掩膜头在无跨类竞争下专心抠前景轮廓”</strong>的解耦哲学，显著消除了掩膜内部的类别空洞。</li>
</ol>

<h2 data-block-id="b-ch10-3-2-yolo-h2">2. 单阶段（One-Stage）任务头演进：YOLO 解耦头与原型线性组合实例分割</h2>
<p data-block-id="b-ch10-3-2-yolo-p1">两阶段网络由于要对数百个 RoI 逐个裁剪跑第二级子网，实时帧率受限。Redmon 等人（CVPR 2016）开创的 <strong>YOLO（You Only Look Once）</strong> 系列将检测彻底重塑为单次前向回归问题。从早期的 YOLOv1～v5 到现代的 YOLOX、YOLOv8～v11，其任务头经历了两次决定性能上限的架构蜕变：</p>
<ul data-block-id="b-ch10-3-2-yolo-evol">
  <li><strong>检测头从“单支路耦合（Coupled）”走向“分类/回归双支路解耦（Decoupled）”</strong>：在 YOLOv3～v5 中（前图 b 上半），多尺度特征金字塔（FPN + PANet，$P_3/8,\, P_4/16,\, P_5/32$ 分别负责小、中、大目标）的每一层末端仅用<strong>同一个卷积层</strong>一次性吐出全部通道 $[t_x, t_y, t_w, t_h, \mathrm{obj}, c_1,\dots,c_K]$。然而深入可视化注意力热区（Song et al., CVPR 2020; Ge et al., YOLOX 2021）发现，<strong>“分类”和“框回归”在空间上需要的特征天然互相冲突</strong>：分类任务关注目标中心最富判别力的语义纹理（希望平移不变），而框回归关注目标上下左右四条极值边缘的高频位置跳变（希望位置高度敏感）！<br>
  因此自 <strong>YOLOX 与 YOLOv6/v8</strong> 起（前图 b 下半），现代单阶段检测器全面标配<strong>解耦无锚框检测头（Decoupled Anchor-Free Head）</strong>：先用 $1\times 1$ 卷积降维，随后分叉为两条完全独立的双 $3\times 3$ 卷积支路——一条专司 $K$ 类分类（采用 BCE 或把预测框 IoU 质量融入软标签的 Varifocal / Task-Aligned 分类损失），另一条专司无锚框四边距 $(l,t,r,b)$ 回归（联合优化 <strong>CIoU 损失 + 分布焦点损失 DFL</strong>，将连续边界位置建模为离散网格附近的概率分布以应对遮挡模糊边界）。到 <strong>YOLOv10</strong>（2024）更进一步在训练期并列设置“一对多辅助头（提供丰富监督信号）”与“一对一主头（推理时单独启用）”，使卷积单阶段检测器也首次实现了免 NMS 端到端部署。</li>
  <li><strong>单阶段如何不做 RoIAlign 实现超高速实例分割？（<code>YOLACT</code> 与 <code>YOLOv5/v8-Seg</code> 的原型—系数头）</strong>：既然单阶段检测头不逐框裁剪特征，怎样为每个检出框生成精细且形状各异的像素掩膜？Bolya 等人（ICCV 2019）在 <strong>YOLACT</strong> 中提出并被 <strong>YOLOv5-Seg / YOLOv8-Seg</strong> 直接采纳为工业标准的<strong>“全图原型掩膜 + 实例线性组合系数”任务头</strong>（前图 c），用一次极简的矩阵乘法化解了难题：
    <ol>
      <li><strong>全图共享原型分支（ProtoNet）</strong>：在高分辨率底层金字塔特征 $P_3$ 上接一个轻量全卷积上采样分支，对<strong>整幅图像仅输出 $M = 32$ 张分辨率为 $(H/4)\times(W/4)$ 的基底“原型掩膜（Prototype Masks）”</strong> $\{P_1, P_2, \dots, P_{32}\}$（不绑定任何具体类别，网络自动学会让不同原型分别响应“画面左半区”“右下半区”“人物轮廓边缘”“球拍局部响应”等空间方位与边缘基函数）；</li>
      <li><strong>检测框附加掩膜系数分支（Mask Coefficients）</strong>：在解耦检测头的每个网格输出旁，再并行预测一条仅含 <strong>$M = 32$ 个实数权重（经 $\tanh$ 约束在 $[-1, 1]$）的掩膜系数向量 $\mathbf{c}_i = [c_{i,1},\dots,c_{i,32}]^T$</strong>；</li>
      <li><strong>线性组装与框裁剪</strong>：对通过检测筛选的第 $i$ 个目标实例，直接拿它的 $32$ 个系数对 $32$ 张全图原型做一次<strong>带符号线性加权求和（把属于自己的方位原型加进来、把相邻干扰物的原型减出去！）</strong>，过 Sigmoid 后并用该实例的预测外接框 $\hat{b}_i$ 将框外区域清零，损失函数直接在组装后的掩膜上计算逐像素二元交叉熵（常按框面积归一化）：
      ${formula('b-ch10-3-2-yolact-eq',H`\hat{M}_i(u,v) = \operatorname{Crop}_{\hat{b}_i}\!\left[\sigma\!\left(\sum_{m=1}^{32} c_{i,m}\, P_m(u,v)\right)\right]`)}</li>
    </ol>
    这一设计完全省去了逐 RoI 特征重采样，无论画面里有 $2$ 个目标还是 $80$ 个目标，高分辨率原型图 $P$ 都只需算一次，掩膜组装仅是一次毫秒级矩阵相乘，成为嵌入式与实时视频实例分割的首选架构。</li>
</ul>

${codeExample('b-ch10-3-2-inst-code', {
  kind: 'library',
  title: '调用预训练 Mask R-CNN 进行端到端目标检测与像素级实例分割推理',
  matlab: {
    filename: 'maskrcnn_instance_seg_demo.m',
    env: '需要 MATLAB Computer Vision Toolbox 与 Deep Learning Toolbox（及 pretrainedMaskRCNN 支持包）。',
    key: H`detector = maskrcnn("resnet50-coco");
% 单次前向输出 N×M×K 个体二值掩膜张量 masks、类别 labels、置信度 scores 与外接框 boxes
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
${quiz('rcnn-yolo-head-quiz',H`对比 Mask R-CNN、现代 YOLO（如 YOLOX / YOLOv8）与 YOLACT / YOLO-Seg 的任务头及损失设计，下列叙述<strong>正确</strong>的是：`,['Mask R-CNN 的掩膜头对每个像素在 K 个类别上做多分类 Softmax 交叉熵损失，并继续沿用两次整数取整的 RoIPool 层提取特征','现代 YOLO 将分类与边框回归拆成两条独立的解耦卷积支路，是因为分类偏好目标内部平移不变的语义特征而回归偏好目标边界处位置敏感的跳变特征；YOLO-Seg 则通过“全图共享的 32 张原型掩膜 × 每个检测框预测的 32 个线性系数”组装实例掩膜，免除了逐框 RoIAlign 重采样','YOLACT / YOLO-Seg 在训练时必须人工手绘 32 张固定的空间方位模板来逐一监督 ProtoNet 的每一个原型通道'],1,H`Mask R-CNN 用双线性插值的 <code>RoIAlign</code> 消除了整数取整错位，并采用<strong>仅在真实类别 $c^*$ 通道计算逐像素 Sigmoid 二元交叉熵</strong>的类解耦设计避免跨类竞争；现代 YOLO 采用<strong>分类/回归解耦头</strong>化解两项子任务的空间特征偏好冲突；而 YOLACT / YOLO-Seg 的 32 张原型掩膜无需任何人工模板监督，完全依靠线性组合出最终实例掩膜后的二元交叉熵损失端到端自动习得。`)}
`));

cp('10-3','3','vit-detr-query-heads','ViT 与查询集合预测范式：DETR 系列与 Mask2Former 统一分割头 *','可学习 Object Queries · 二分图匈牙利一对一集合损失 · Deformable / RT-DETR 演进 · Mask2Former 掩膜内积统一头',reading(H`
<p data-block-id="b-ch10-3-3-hook">回顾上一节的两阶段与单阶段卷积框架，无论是 RPN 的锚框还是无锚框网格点，本质上走的都是<strong>“先以极大冗余撒下成千上万个空间候选点（允许十几个相邻网格同时争抢同一个目标），最后再靠不可微的手工 NMS 阈值硬删重复框”</strong>的间接路线。2020 年，Carion 等人将 Transformer 引入目标检测提出 <strong>DETR（DEtection TRansformer）</strong>，紧接着 Cheng 等人将其推向像素级分割提出 <strong>MaskFormer / Mask2Former</strong>——彻底砍掉了锚框与 NMS 后处理，将目标检测与实例/全景分割统一重塑为纯粹的<strong>直接集合预测（Direct Set Prediction）</strong>问题。</p>
${cf('b-ch10-3-3-fig','ch10-3-detr-mask2former','Transformer 查询集合预测与统一掩膜分类头原论文架构：(a1)–(a2) DETR 利用固定 N 个可学习 Object Queries 经 Transformer 解码器并行输出框与类别集合，训练期通过二分图匈牙利一对一最优匹配分配真值或“空对象 ∅”（Carion et al., ECCV 2020）；(b) Mask2Former 引入掩膜约束交叉注意力，并将每个 Query 嵌入向量与高分辨率像素解码特征逐点做内积，以单一任务头大一统语义、实例与全景分割（Cheng et al., CVPR 2022）')}

<h2 data-block-id="b-ch10-3-3-detr-h2">1. DETR：对象查询（Object Queries）与二分图匈牙利一对一匹配损失</h2>
<p data-block-id="b-ch10-3-3-detr-arch">为什么传统卷积检测器非要 NMS 不可？因为卷积核只有局部感受野，相邻两个网格点在各自输出预测框时“并不知道隔壁格子已经报出过同一个目标了”。如上图 (a2) 所示，DETR 用两项极其简洁的组件打通了全局协同：</p>
<ul data-block-id="b-ch10-3-3-detr-comp">
  <li><strong>固定槽位的可学习对象查询（Object Queries）与解码器全局自注意力</strong>：主干提取二维图像特征并叠加上空间位置编码后，经 Transformer 编码器建立全图上下文关联。随后，向 Transformer 解码器输入固定数量（如 $N = 100$ 个，远大于单张自然图像中的常见目标数）可学习的向量——称为 <strong>Object Queries</strong>（好比派出 $100$ 名分工协作的侦探去画面里认领目标）。在解码器每一层内部，<strong>$100$ 个 Query 首先通过多头自注意力（Self-Attention）彼此交换信息</strong>（一旦 3 号 Query 锁定了左侧海鸥，其他 Query 收到信号便主动转向右侧海鸥或退居空槽），再通过<strong>交叉注意力（Cross-Attention）</strong>向图像特征图提取目标边界与语义信息，最终由共享三层前馈网络（FFN）并行输出 $N$ 个预测二元组 $\{\hat{y}_i = (\hat{p}_i, \hat{b}_i)\}_{i=1}^{N}$（其中类别包含一个专门代表“未认领任何目标”的<strong>空对象类别 $\varnothing$</strong>）。</li>
  <li><strong>两步式二分图匈牙利集合损失（Bipartite Matching Set Loss）</strong>：模型吐出的 $N = 100$ 个预测槽位是无序的，而图里真实目标可能只有 $M = 2$ 只海鸥（将其余 $N - M = 98$ 个真值补齐为空对象 $\varnothing$，构成等长真值集 $\{y_i\}_{i=1}^N$）。究竟该拿哪一个预测槽位去和哪一只真值海鸥算误差？DETR 在训练每次前向传播后分两步精确指派：
    <ol>
      <li><strong>第一步（无梯度最优一对一指派）</strong>：在 $N$ 个真值与 $N$ 个预测的全部排列 $\sigma \in \mathfrak{S}_N$ 中，利用运筹学经典的<strong>匈牙利算法（Hungarian Algorithm）</strong>在多项式时间内求出使总配对代价最小的<strong>唯一一对一双射排列 $\hat{\sigma}$</strong>（对非空真值 $c_i \neq \varnothing$，配对代价综合考量该槽位预测出正确类别的概率 $-\hat{p}_{\sigma(i)}(c_i)$ 以及框重叠与距离误差 $\mathcal{L}_{\mathrm{box}}(b_i, \hat{b}_{\sigma(i)})$）：
      ${formula('b-ch10-3-3-hung-match',H`\hat{\sigma} = \arg\min_{\sigma \in \mathfrak{S}_N}\;\sum_{i=1}^{N} \mathbb{I}_{\{c_i \neq \varnothing\}}\Bigl[-\hat{p}_{\sigma(i)}(c_i) + \lambda_{L1}\bigl\|b_i - \hat{b}_{\sigma(i)}\bigr\|_1 + \lambda_{\mathrm{iou}}\mathcal{L}_{\mathrm{GIoU}}\bigl(b_i, \hat{b}_{\sigma(i)}\bigr)\Bigr]`)}</li>
      <li><strong>第二步（一对一匈牙利损失反向传播）</strong>：配对锁死后，<strong>唯有那 $M$ 个成功认领了真实目标的优胜槽位</strong>同时回传类别交叉熵与边界框 $L_1 + \mathrm{GIoU}$ 回归梯度；而其余 $N-M$ 个落选槽位（哪怕某个槽位框得也很接近同一只海鸥！）一律被强制监督去预测<strong>“空对象 $\varnothing$”</strong>：
      ${formula('b-ch10-3-3-hung-loss',H`\mathcal{L}_{\mathrm{Hungarian}}(y, \hat{y}) = \sum_{i=1}^{N}\Bigl[-\ln \hat{p}_{\hat{\sigma}(i)}(c_i) + \mathbb{I}_{\{c_i \neq \varnothing\}}\Bigl(\lambda_{L1}\bigl\|b_i - \hat{b}_{\hat{\sigma}(i)}\bigr\|_1 + \lambda_{\mathrm{iou}}\mathcal{L}_{\mathrm{GIoU}}\bigl(b_i, \hat{b}_{\hat{\sigma}(i)}\bigr)\Bigr)\Bigr]`)}</li>
    </ol>
    正是“<strong>每个真值严格只许一个预测槽位得分，多报同一个目标的第二名直接按误报罚回空类 $\varnothing$</strong>”的一对一集合损失，使网络在训练中自动学会了内部互斥去重，推理期只需保留非 $\varnothing$ 槽位即可一步输出最终结果，彻底告别了 NMS！</li>
</ul>

<p data-block-id="b-ch10-3-3-detr-evol"><strong>DETR 家族的关键工程演进</strong>：初代 DETR 虽架构极简，但因交叉注意力一开始在整张特征图上均匀漫散，需要训练长达 $500$ 轮才能收敛，且受限于单尺度特征难以检测密集小目标。后续三项代表性改进彻底扫清了实用障碍：① <strong>Deformable DETR</strong>（Zhu et al., ICLR 2021）将每个 Query 绑定一个二维参考点，交叉注意力不再遍历全图所有像素，而是<strong>只在多尺度特征金字塔的参考点周围自适应采样 $K=4$ 个稀疏关键点</strong>，训练收敛提速 $10$ 倍并大幅提升小目标精度；② <strong>DN-DETR / DINO</strong>（2022）针对训练早期匈牙利匹配频繁跳变导致梯度震荡的问题，额外向解码器注入加了微小坐标与类别噪声的真值框做“去噪重建捷径训练（Denoising Training）”；③ <strong>RT-DETR</strong>（Zhao et al., CVPR 2024）设计高效混合编码器与 IoU 感知查询初始化，在实时帧率与精度上全面比肩乃至超越同级 YOLO，且免除了 NMS 阈值调参延迟。</p>

<h2 data-block-id="b-ch10-3-3-m2f-h2">2. 从框查询到掩膜查询：MaskFormer 与 Mask2Former 统一分割任务头</h2>
<p data-block-id="b-ch10-3-3-m2f-lead">既然 DETR 的每个 Query 能认领一个检测框，能不能干脆连“外接矩形框”这道中间拐棍也扔掉，<strong>让每个 Query 直接认领图像里的任意一个像素区域（无论它是一辆汽车的实例掩膜，还是一整片天空的语义掩膜）</strong>？Cheng 等人在 <strong>MaskFormer（NeurIPS 2021）与 Mask2Former（CVPR 2022）</strong>（前图 b）中提出的<strong>掩膜分类（Mask Classification）统一头</strong>，一举终结了以往“语义分割用一套网络（如 U-Net/DeepLab）、实例分割另用一套带框网络（如 Mask R-CNN）”的割裂局面：</p>
<ol data-block-id="b-ch10-3-3-m2f-points">
  <li><strong>“像素解码特征 $\otimes$ Query 掩膜嵌入”逐点内积头</strong>：主干特征先经多尺度<strong>像素解码器（Pixel Decoder）</strong>逐级上采样，恢复出高分辨率逐像素嵌入张量 $\mathcal{F}_{\mathrm{pixel}} \in \mathbb{R}^{D\times H\times W}$。与此同时，$N$ 个可学习 Query 经 Transformer 解码器交互后，一方面通过线性层预测每个 Query 的类别概率（含空类 $\varnothing$），另一方面经 MLP 映射为一条 $D$ 维<strong>掩膜嵌入向量 $\mathbf{e}_i \in \mathbb{R}^D$</strong>。无需任何框裁剪或 RoIAlign，直接将向量 $\mathbf{e}_i$ 作为动态 $1\times 1$ 卷积核与高分辨率特征图 $\mathcal{F}_{\mathrm{pixel}}$ 在每个像素 $(u,v)$ 上做<strong>向量点积加 Sigmoid</strong>，一步生成第 $i$ 个实例（或语义区域）的二值掩膜预测：
  ${formula('b-ch10-3-3-m2f-eq',H`\hat{M}_i(u,v) = \sigma\!\Bigl(\mathbf{e}_i^T \,\mathcal{F}_{\mathrm{pixel}}(:, u, v)\Bigr),\qquad i = 1, 2, \dots, N`)}</li>
  <li><strong>掩膜约束交叉注意力（Masked Attention）与采样点匹配损失</strong>：为解决全局交叉注意力对细小目标聚焦慢的问题，Mask2Former 在解码器第 $l$ 层将上一层刚预测出的粗二值掩膜 $\hat{M}_i^{(l-1)}$ 作为注意力遮罩，<strong>强制每个 Query 只在自身当前预测的前景掩膜内部提取图像特征</strong>（局部精细提取 + Query 间自注意力全局沟通），使收敛速度与小目标边界锐度同步飞跃。训练时同样采用<strong>二分图匈牙利一对一匹配</strong>，只是将配对与监督中的“框 $L_1 + \mathrm{GIoU}$ 损失”直接替换为<strong>二值掩膜二元交叉熵 + Dice 复合损失</strong> $\lambda_{\mathrm{cls}}\mathcal{L}_{\mathrm{cls}} + \lambda_{\mathrm{bce}}\mathcal{L}_{\mathrm{BCE}} + \lambda_{\mathrm{dice}}\mathcal{L}_{\mathrm{Dice}}$（并在计算掩膜损失时仅按不确定度重要性采样 $K=12544$ 个像素点代替全图逐点计算，显存开销直降 $3$ 倍）。无论下游是纯语义分割、实例分割还是全景分割，都无需改动一行网络结构或损失公式！</li>
</ol>

${reviewHeading('b-ch10-3-3-review')}
${quiz('detr-mask2former-quiz',H`在 DETR 与 Mask2Former 这类基于 Transformer 查询集合预测的框架中，模型之所以能够在推理阶段<strong>完全省去手工非极大值抑制（NMS）后处理</strong>，其根本机制是什么？`,['因为 Transformer 主干网络在物理上只能为每幅图像固定检测出最多 1 个前景目标','因为解码器内可学习 Object Queries 之间通过自注意力全局交互，且训练期采用二分图匈牙利一对一最优匹配损失（每个真值严格只分配给唯一一个预测槽位，其余抢占同一目标的冗余槽位均被监督推向“空对象 ∅”）','因为 Mask2Former 在推理末尾内置了固定阈值为 0.5 的贪心边界框 NMS 模块'],1,H`消除冗余重框需要“全局沟通”与“排他激励”两项条件齐备：解码器中的 Query 自注意力让各槽位感知彼此认领的目标，而训练期<strong>二分图匈牙利一对一匹配损失</strong>严格规定每个真值只奖励唯一最优槽位、其余重复预测槽位一律按误报罚向空类 $\varnothing$，从而在端到端训练中内生习得了无重复集合输出。`)}
`));

cp('10-3','4','pathology-instance-segmentation','病理图像中的实例分割 *','高密度粘连与非凸形态挑战 · HoVer-Net 与 HoVer-NeXt · Cerberus 与 CellViT · Cellpose 拓扑流与 CellSAM 基础模型',reading(H`
<p data-block-id="b-ch10-3-4-hook">将前两节在自然街景（COCO）上大放异彩的 Mask R-CNN、YOLO-Seg 或标准 DETR 直接搬到<strong>数字化组织病理全切片（Whole-Slide Images, WSIs，如苏木精—伊红 H&amp;E 染色切片）与多模态细胞显微图像</strong>中时，研究者很快遭遇了严峻的“水土不服”。理解计算病理学（Computational Pathology）在过去六年里如何针对生物组织特性彻底重构任务头与损失函数，是掌握任务头底层设计逻辑最生动的绝佳范本。</p>

<h2 data-block-id="b-ch10-3-4-why-h2">1. 为什么通用“先框后抠”任务头在病理与细胞显微图像中频频受挫？</h2>
<ul data-block-id="b-ch10-3-4-challenges">
  <li><strong>超高密度簇拥与外接框严重交叠</strong>：一张仅 $256\times 256$ 像素的高倍（$40\times$）肿瘤病理图像块内，往往密密麻麻挤着上百颗相互紧贴、挤压变形的细胞核（而整张十亿像素级全切片 WSI 更是包含数十万至上百万颗细胞核！）。一方面，这远远超出了标准 DETR / Mask2Former 预设的 $100$ 个全局 Query 槽位上限；另一方面，两颗紧贴或斜向靠拢的细胞核，其<strong>轴对齐外接矩形框具有极高的交并比 IoU</strong>——贪心 NMS 极易将真实相邻细胞核当作冗余框误删，即便侥幸保留，<code>RoIAlign</code> 抠出的矩形窗口里也会同时混入三四颗邻居细胞核，导致局部二值掩膜头发生边界粘连串扰。</li>
  <li><strong>跨尺度异质结构与强非凸/中空几何形态</strong>：病理切片中既需要分割直径仅十几个像素的微圆细胞核，又需要同时分割跨度数百像素、形态高度弯曲折叠的上皮<strong>腺体（Glands）</strong>及其内部中空的<strong>腺腔（Lumina）</strong>；在荧光与相差培养细胞图像中，神经元突起或新月形细胞更是呈现强烈的非凸形态（其几何质心甚至落在细胞外部的背景凹槽中）。</li>
  <li><strong>细粒度诊断表型的极端长尾不平衡</strong>：在肿瘤微环境定量分析中，上皮细胞与淋巴细胞可能占去九成以上，而对癌症恶性分级至关重要的<strong>核分裂象（Mitotic Figures）</strong>或嗜酸性粒细胞占比往往不足 $0.1\%$（见下图 c 原论文统计），常规交叉熵损失极易将稀有表型彻底忽略。</li>
</ul>
<p data-block-id="b-ch10-3-4-paradigm">为突破外接框瓶颈，现代病理与细胞实例分割确立了一条截然不同的主线哲学：<strong>不在中间引入粗糙的轴对齐矩形框，而是让全分辨率像素解码器直接预测能够编码“个体中心归属、交界断崖或拓扑流向”的连续几何场 / 多类拓扑图，再借确定性分水岭或动力系统积分一次性切分任意数量的密集实例</strong>——直至最新一代研究再将自动检测查询头与分割基础大模型（SAM）有机融合。下面按演进脉络系统梳理六项极具代表性的里程碑工作。</p>

<h2 data-block-id="b-ch10-3-4-hover-h2">2. 质心距离场梯度断崖与高通量三分类革新：HoVer-Net 与 HoVer-NeXt</h2>
${cf('b-ch10-3-4-hover-fig','ch10-3-hover-family','病理细胞核实例分割与分类标杆 HoVer-Net 与 HoVer-NeXt 原论文架构：(a) HoVer-Net 三分支并行上采样任务头（NP 核像素、HoVer 水平/垂直质心归一化距离场、NC 核类别）及 Sobel 能量山脊标记控制分水岭后处理（Graham et al., MedIA 2019）；(b) 真实 H&E 粘连细胞核交界处的水平/垂直距离 −1↔+1 剧烈跳变；(c) HoVer-NeXt 换装 ConvNeXt-v2 主干并精简为双轻量解码器（直接输出三分类 BCB 边界—中心—背景图），配合块预拼接流水线实现全切片 17 倍推理加速（Baumann et al., MIDL 2024）')}

<h3 data-block-id="b-ch10-3-4-hovernet-sub">（1）HoVer-Net（Graham et al., <em>Medical Image Analysis</em> 2019）：水平—垂直质心距离头与梯度均方误差损失</h3>
<p data-block-id="b-ch10-3-4-hovernet-p1">回顾 <a href="#watershed">第 10-2.2 节</a>用负欧氏距离变换 <code>-bwdist(~BW)</code> 切分粘连圆盘的思路：传统距离变换必须<strong>先有一张前景早已彼此分开或仅轻微缩颈的干净二值图</strong>才能算出双谷底；但在真实 H&amp;E 切片中，两颗深染肿瘤细胞核严丝合缝挤成一整团椭圆，二值前景掩膜完全没有凹颈，直接算欧氏距离只会得到单一中心峰值！</p>
<p data-block-id="b-ch10-3-4-hovernet-head"><strong>HoVer-Net</strong> 的破局之举，是让神经网络凭细胞核染色质纹理与核膜微弱暗边，<strong>直接在特征解码端把每一颗细胞核内部的“专属局部坐标系”回归出来</strong>！如上图 (a) 所示，网络在缩小了总下采样步幅（保住微核空间分辨率）的 PreAct-ResNet50 编码器后，分叉出<strong>三条结构对称、任务互补的密集连接上采样解码头</strong>：</p>
<ul data-block-id="b-ch10-3-4-hovernet-branches">
  <li><strong>核像素二值分支（Nuclear Pixel, <code>NP</code> Branch）</strong>：预测每个像素属于细胞核前景还是组织背景的概率 $q_i$；</li>
  <li><strong>水平与垂直距离回归分支（<code>HoVer</code> Branch，核心实例分离头）</strong>：对每一颗真值细胞核实例，以该核自身的几何质心为原点，将其内部像素的水平相对坐标归一化到 $[-1, +1]$（最左端为 $-1$、过质心竖线为 $0$、最右端为 $+1$），垂直相对坐标同理归一化到 $[-1, +1]$（最上端 $-1$、最下端 $+1$，背景区全置 $0$）。试想两颗左右紧贴的细胞核（上图 b 箭头处）：<strong>左核最右边缘像素的水平预测值是 $+1$，而紧挨着它的右核最左边缘像素瞬间跳变为 $-1$！</strong></li>
  <li><strong>细胞核细粒度分类分支（Nuclear Classification, <code>NC</code> Branch）</strong>：逐像素预测肿瘤上皮、炎性淋巴细胞、间质结缔组织、坏死核等类别概率 $r_i$（待分水岭切出独立核实例后，在每个核掩膜内部做像素多数投票赋予该核唯一类别，彻底杜绝同一颗细胞核半边判肿瘤、半边判淋巴的碎片伪影）。</li>
</ul>
<p data-block-id="b-ch10-3-4-hovernet-loss"><strong>点睛之笔的复合损失函数设计</strong>：若对 <code>HoVer</code> 分支仅使用普通像素均方误差 $\mathcal{L}_{\mathrm{MSE}}$，回归网络在两核粘连缝隙处极易图省事输出一条从 $+1$ 缓慢滑向 $-1$ 的圆钝斜坡，导致分水岭堤坝溃决。为此，HoVer-Net 专门引入了<strong>水平与垂直梯度均方误差损失（Mean Squared Gradient Error, $\mathcal{L}_{\mathrm{MSGE}}$）</strong>，用水平与垂直 $5\times 5$ Sobel 差分算子 $(\nabla_x, \nabla_y)$ 显式惩罚预测距离场的空间导数偏差，连同 <code>NP</code>、<code>NC</code> 分支的<strong>交叉熵 + Dice 损失</strong>构成六项联合目标：</p>
${formula('b-ch10-3-4-hover-loss-eq',H`\mathcal{L}_{\mathrm{HoVer\text{-}Net}} = \underbrace{\lambda_a \mathcal{L}_{\mathrm{MSE}} + \lambda_b \mathcal{L}_{\mathrm{MSGE}}}_{\text{HoVer 距离与交界陡峭梯度回归}} + \underbrace{\lambda_c \mathcal{L}_{\mathrm{CE}}^{\mathrm{NP}} + \lambda_d \mathcal{L}_{\mathrm{Dice}}^{\mathrm{NP}}}_{\text{NP 前景分割}} + \underbrace{\lambda_e \mathcal{L}_{\mathrm{CE}}^{\mathrm{NC}} + \lambda_f \mathcal{L}_{\mathrm{Dice}}^{\mathrm{NC}}}_{\text{NC 细胞核分类}}`)}
${formula('b-ch10-3-4-msge-eq',H`\mathcal{L}_{\mathrm{MSGE}} = \frac{1}{|M|}\sum_{i\in M}\Bigl(\nabla_x \hat{H}_i - \nabla_x H_i\Bigr)^2 + \frac{1}{|M|}\sum_{i\in M}\Bigl(\nabla_y \hat{V}_i - \nabla_y V_i\Bigr)^2`)}
<p data-block-id="b-ch10-3-4-hover-post">推理后处理与第 10-2.2 节严丝合缝：对预测的 $(\hat{H}, \hat{V})$ 求 Sobel 导数取最大幅值 $S_m = \max(|\nabla_x \hat{H}|, |\nabla_y \hat{V}|)$——凡两核紧贴交界处，$+1 \to -1$ 的断崖立即激发出高耸入云的 $S_m$ 能量山脊；再用核前景概率减去边界脊 $M = \tau(\hat{q} - S_m)$ 自动获得每颗细胞核中心互不相连的<strong>内部种子标记</strong>，以 $S_m$ 为地形执行<strong>标记控制分水岭</strong>即可干净切开成百上千颗粘连核。</p>

<h3 data-block-id="b-ch10-3-4-hovernext-sub">（2）HoVer-NeXt（Baumann et al., <em>MIDL</em> 2024）：三分类 BCB 拓扑头与全切片 17 倍加速</h3>
<p data-block-id="b-ch10-3-4-hovernext-p">原始 HoVer-Net 并行维护三条重型密集解码器，在单张 $100\,000 \times 100\,000$ 临床全切片（WSI）上推理动辄耗时近一小时。<strong>HoVer-NeXt</strong>（前图 c）从主干、任务头与损失函数三端实施了大刀阔斧的现代化精简：① 编码器升级为自监督预训练 <strong>ConvNeXt-v2</strong>；② <strong>将空间实例解码器合并精简为单条轻量分支，把核心空间输出改为直接预测“三分类边界—核中心—背景图（3-Class Boundary-Center-Background, BCB-map）”</strong>（仅将连续质心向量退居为轻量训练辅助项）——推理时预测出的“核中心类”直接充当分水岭种子、“核边界类”直接充当分水岭势垒，免去了繁重的 HV 梯度滤波与凸包修补，配合滑窗缓存拼接器（Stitcher）实现<strong>比 HoVer-Net 快 $17$ 倍、比 CellViT 快 $5$ 倍</strong>的秒级每平方毫米吞吐率；③ <strong>独立解耦细胞分类解码器（Class Decoder），用标准 Focal Loss（$\gamma=2$）配合标签平滑（Label Smoothing $=0.1$）取代繁琐的手工类别采样权重</strong>，在保持空间边界不受稀有类梯度干扰的同时大幅提升了核分裂象与嗜酸性粒细胞等长尾表型的检出率。</p>

<h2 data-block-id="b-ch10-3-4-cerb-vit-h2">3. 全组织多任务联合解码与视觉 Transformer 融合：Cerberus 与 CellViT</h2>
${cf('b-ch10-3-4-cerb-fig','ch10-3-cerberus-cellvit','多尺度全组织多任务模型 Cerberus 与视觉 Transformer 细胞分割模型 CellViT 原论文架构：(a) Cerberus 以单一共享编码器同时驱动细胞核、腺体（Gland）、腺腔（Lumen）分割与组织块分类解码头，通过任务采样与掩码损失融合异构数据集（Graham et al., MedIA 2023）；(b) CellViT 将亿级病理块预训练 ViT / SAM 编码器通过多尺度反卷积跳跃连接桥接至 HoVer 三分支解码头（Hörst et al., MedIA 2024）')}
<ul data-block-id="b-ch10-3-4-cerb-vit-list">
  <li><strong>Cerberus（Graham et al., <em>Medical Image Analysis</em> 2023，“One Model is All You Need”）——单编码器多任务头与部分标注掩码损失</strong>：真实病理阅片绝不止看孤立细胞核，病理医生还必须观察细胞核围成的宏观<strong>腺体（Glands）</strong>是否结构破坏、腺体中央白色的<strong>腺腔（Lumen）</strong>是否消失以及周围属于肿瘤区还是正常黏膜间质。以往做法是为腺体、细胞核、组织分类分别训练三四个独立网络串行推理，既慢又无法共享跨尺度解剖先验（如“上皮细胞核本就排列在腺体管壁上”）。<br>
  以希腊神话“多头犬”命名的 <strong>Cerberus</strong>（上图 a）构建了<strong>单一共享 ResNet 编码器 $\Phi$ + $6$ 个任务专属解码器头 $\{\Psi_t\}$</strong>（涵盖腺体实例/语义、腺腔实例、细胞核实例/分类以及组织块分类）。针对形态硕大且高度弯曲折叠的腺体与腺腔，其任务头不再回归质心距离，而是直接并行输出<strong>前景二值概率图 + 实例外边界轮廓（Contour）概率图</strong>（推理时从前景掩膜中减去预测轮廓带即可剥离紧贴的相邻腺体）。更具工程启发性的是其<strong>任务掩码多任务损失（Task-Masked Multi-Task Loss）</strong>：由于公开病理数据集往往“数据集 A 只标了腺体、数据集 B 只标了细胞核”，Cerberus 为每个样本 $n$ 引入任务有效指示符 $\mathbb{I}_{n,t} \in \{0, 1\}$，仅在当前样本确实拥有第 $t$ 项真值标注时才激活对应解码头的交叉熵与 Dice 梯度：
  ${formula('b-ch10-3-4-cerb-loss',H`\mathcal{L}_{\mathrm{Cerberus}} = \sum_{n=1}^{B}\sum_{t \in \mathcal{T}} \mathbb{I}_{n,t}\,\lambda_t\,\mathcal{L}_t\bigl(\Psi_t(\Phi(\mathbf{x}_n)),\; \mathbf{y}_{n,t}\bigr)`)}
  从而成功在逾 $60$ 万个异构生物结构标注上训出单次前向即可同时解析微观细胞与宏观组织构筑的统一模型。</li>
  <li><strong>CellViT（Hörst et al., <em>Medical Image Analysis</em> 2024）——病理自监督 ViT 全局视野与 HoVer 局部头的强强联合</strong>：纯卷积主干受限于局部感受野，在判定一颗形态模棱两可的细胞核究竟是“良性反应性上皮”还是“肿瘤细胞”时，往往因看不见几百像素外的整体组织排列而误判。<strong>CellViT</strong>（上图 b）率先将<strong>在 $1.04$ 亿张病理图像块上自监督预训练的视觉 Transformer（$\mathrm{ViT}_{256}$）或分割大模型 SAM 的 ViT-H 编码器</strong>引入细胞核实例分割：由于标准柱状 ViT 各层输出特征图分辨率恒为 $H/16 \times W/16$，CellViT 从编码器浅、中、深四个不同 Transformer 层抽取特征张量 $\mathbf{z}_{j_1},\dots,\mathbf{z}_L$，分别经过不同级联次数的 <strong>$2\times 2$ 转置卷积（Deconv）上采样桥接模块</strong>重构出多尺度金字塔跳跃连接，汇入末端保留的 <strong>HoVer-Net 三分支任务头（<code>NP + HV + NT</code>）</strong>（在分割与分类分支上联合优化 $\mathcal{L}_{\mathrm{BCE}} + \mathcal{L}_{\mathrm{Dice}} + \mathcal{L}_{\mathrm{FocalTversky}}$ 以强化小核与少类召回，在 <code>HV</code> 分支上保持 $\mathcal{L}_{\mathrm{MSE}} + \mathcal{L}_{\mathrm{MSGE}}$），并支持 $1024\times 1024$ 大视野滑窗推理，兼收了全局组织语境与亚像素粘连切分之长。</li>
</ul>

<h2 data-block-id="b-ch10-3-4-pose-sam-h2">4. 攻克非凸形态的拓扑热扩散流场与基础大模型自动提示：Cellpose 与 CellSAM</h2>
${cf('b-ch10-3-4-pose-fig','ch10-3-cellpose-cellsam','非凸弯曲细胞的拓扑向量流分割 Cellpose 与通用细胞基础大模型 CellSAM 原理与架构：(a1)–(a4) 弯曲新月形细胞的几何质心落入凹腔背景导致直线距离向量穿墙越界，Cellpose 通过在真值掩膜内模拟绝热边界稳态热扩散生成处处顺腔道弯曲的二维拓扑梯度流场，推理期以欧拉积分追踪像素收敛至各自内部汇点（Stringer et al., Nat. Methods 2021）；(b) CellSAM 共享微调 ViT 图像编码器，上支路以 CellFinder（Anchor-DETR）自动生成全图细胞外接框作为无歧义框提示输入下支路 SAM 掩膜解码器（Israel et al., Nat. Methods 2025）')}

<ul data-block-id="b-ch10-3-4-pose-sam-list">
  <li><strong>Cellpose（Stringer et al., <em>Nature Methods</em> 2021；及 <em>Cellpose 2.0 / 3 / Cellpose-SAM</em>）——拓扑热扩散梯度流头与免分水岭欧拉积分</strong>：仔细审视 HoVer-Net 的“指向几何质心直线位移 $(H, V)$”，会发现它暗含了一个几何前提——目标必须是近似星形或凸椭圆形！一旦面对多模态生物显微图像中带长伪足的巨噬细胞、树突神经元或如上图 (a1) 所示的弯曲新月形/马蹄形细胞，<strong>其几何质心直接掉进了细胞外侧的凹口背景里，从两端指向质心的直线向量会穿墙越界，导致单个细胞被拦腰斩断</strong>！<br>
  Stringer 与 Pachitariu 在 <strong>Cellpose</strong> 中设计出极具物理美感的<strong>辅助拓扑向量流任务头（Topological Vector Flow Head）</strong>：
    <ol>
      <li><strong>训练真值构造（掩膜内模拟热扩散）</strong>：在每个真值细胞掩膜内部选定空间中位像素作为持续加热的<strong>热源（Sink，上图 a2 亮青点）</strong>，将细胞外边界设为绝热墙壁（背景恒为 $0$），在掩膜内部迭代求解离散拉普拉斯热扩散方程 $u^{(k+1)}(p) = \frac{1}{4}\sum_{q\in\mathcal{N}_4(p)} u^{(k)}(q)$ 直至稳态；由于热量只能顺着细胞内部腔道传导，对所得稳态温度场求空间梯度并做单位长度归一化 $\mathbf{F} = \nabla u / \|\nabla u\|_2$，就得到了一幅<strong>无论细胞如何九曲十八弯、箭头永远严格贴着腔道内部顺流指向唯一热源汇点的二维拓扑单位向量流场 $(\mathbf{F}_x, \mathbf{F}_y)$</strong>（上图 a3）！</li>
      <li><strong>网络任务头与损失函数</strong>：带全局风格向量（Style Vector，由瓶颈层全局平均池化得到以自适应不同显微镜模态）的残差 U-Net 仅需输出 $3$ 个通道——水平流 $\hat{\mathbf{F}}_x$、垂直流 $\hat{\mathbf{F}}_y$ 与细胞前景概率 $\hat{P}$，损失函数简洁直白地取<strong>二维向量流场 $L_2$ 均方误差 + 前景二元交叉熵</strong>：
      ${formula('b-ch10-3-4-cellpose-loss',H`\mathcal{L}_{\mathrm{Cellpose}} = \frac{1}{N}\sum_{i=1}^{N}\Bigl[\lambda_{\mathrm{flow}}\Bigl(\bigl(\hat{F}_{x,i} - F_{x,i}\bigr)^2 + \bigl(\hat{F}_{y,i} - F_{y,i}\bigr)^2\Bigr) + \mathcal{L}_{\mathrm{BCE}}\bigl(\hat{P}_i, P_i\bigr)\Bigr]`)}</li>
      <li><strong>推理期动力系统欧拉积分聚类（免分水岭）</strong>：测试时在所有前景概率 $\hat{P} \gt 0.5$ 的像素位置各放一颗虚拟粒子，沿着网络预测的流场做 $T$ 步显式<strong>欧拉常微分方程数值积分（Euler Integration）</strong>：
      ${formula('b-ch10-3-4-euler-eq',H`\mathbf{p}_i^{(t+1)} = \mathbf{p}_i^{(t)} + \Delta t\,\hat{\mathbf{F}}\!\bigl(\mathbf{p}_i^{(t)}\bigr),\qquad t = 0, 1, \dots, T-1`)}
      如上图 (a4) 所示，属于同一个弯曲细胞的所有像素粒子都会顺着流场轨迹百川归海般停靠在同一个内部不动点吸引子（Fixed-Point Sink）上，直接将收敛终点相近的像素归为同一实例即可无损还原任意复杂非凸细胞！</li>
    </ol>
  </li>
  <li><strong>CellSAM（Israel et al., Caltech Van Valen Lab, <em>Nature Methods</em> 2025）——DETR 自动框提示器赋能 SAM 零样本通用细胞分割</strong>：最后让我们与 <a href="#supervised-sam-segmentation">第 10-2.6 节</a>的分割大模型 SAM 和 <a href="#vit-detr-query-heads">第 10-3.3 节</a>的 DETR 完成一场跨越全章的完美会师！如前所述，直接拿原始 SAM 处理密集显微细胞有两大软肋：一是 SAM 缺乏人工提示就只能靠在全图盲撒 $32\times 32$ 均匀网格点去试探，面对成百上千大小悬殊的细胞既极度缓慢，又因单点提示存在“局部核仁 vs. 整颗细胞 vs. 细胞团”的多粒度歧义而产生大量重影与漏检；二是自然图像预训练权重存在显微成像域偏差。<br>
  如前图 (b) 所示，<strong>CellSAM</strong> 用“<strong>共享图像编码器 + 自动检测框提示器 + 掩膜解码器</strong>”的三位一体架构精准破解了这一难题：输入任意模态显微图像，微调后的 <strong>ViT 图像编码器</strong>只做一次重算力前向特征提取，输出特征图同步喂给上下两条轻量支路——上支路 <strong><code>CellFinder</code></strong> 是一个基于 <strong>Anchor-DETR</strong> 的 Transformer 目标检测头（由匈牙利一对一匹配下的 Focal + $L_1$ + GIoU 损失监督），端到端自动检出画面中每一颗细胞的外接边界框；由于<strong>外接矩形框提示（Box Prompt）紧贴单个细胞四边，比单点提示消除了绝大部分尺度与部件歧义</strong>，CellSAM 直接将 <code>CellFinder</code> 预测出的细胞框批量送入下支路 <strong>SAM 提示编码器与掩膜解码器</strong>（以 Focal + Dice 掩膜损失联合微调），从而无需任何人工交互或针对特定染色重新训练，便在组织病理切片、荧光显微、相差显微、酵母与细菌等跨物种多模态数据上实现了高精度的零样本全自动实例分割。</li>
</ul>

<p data-block-id="b-ch10-3-4-lab-lead">在下方交互实验中同时考察“三颗紧密挤压的椭圆细胞核”与“一颗强烈弯曲的马蹄形非凸细胞”：切换对比 <strong>HoVer 质心距离场（配 Sobel 交界能量山脊分水岭）</strong>、<strong>HoVer-NeXt 边界—中心—背景三分类图</strong>与 <strong>Cellpose 热扩散拓扑向量流场</strong>，并点击运行动态观察欧拉粒子积分如何沿弯曲腔道收敛还原非凸实例：</p>
`)+lab('cell-instance-fields-lab','致密粘连核与非凸弯曲细胞的三种实例表征场对比实验','切换查看同一组“粘连三核 + 弯曲非凸细胞”在 HoVer 水平/垂直质心距离场、HoVer-NeXt 三分类 BCB 图与 Cellpose 热扩散拓扑流场下的任务头输出；点击“▶ 动态演示流场粒子收敛”观察像素粒子如何沿向量场轨迹聚合成独立实例。')+reading(H`
${table('b-ch10-3-4-summary-tbl', ['代表框架', '主干编码器', '核心实例分离任务头（Task Head）输出', '关键损失函数（Loss）组合', '实例还原机制与适用强项'], [
  ['<strong>HoVer-Net</strong><br>(MedIA 2019)', '低步幅 PreAct-ResNet50', '三独立解码器：核二值 <code>NP</code> + <strong>质心水平/垂直距离 <code>HoVer</code> $(H,V)$</strong> + 核分类 <code>NC</code>', '$\\mathcal{L}_{\\mathrm{CE}}+\\mathcal{L}_{\\mathrm{Dice}}$（NP/NC） + <strong>$\\mathcal{L}_{\\mathrm{MSE}} + \\mathcal{L}_{\\mathrm{MSGE}}$（Sobel 梯度均方误差）</strong>', 'Sobel 距离梯度脊 + 标记控制分水岭；致密近似凸形细胞核粘连切分经典基准'],
  ['<strong>HoVer-NeXt</strong><br>(MIDL 2024)', '自监督 ConvNeXt-v2', '双轻量解耦解码器：<strong>三分类拓扑图（背景/核中心/核边界 BCB）</strong> + 独立细胞分类头', '空间交叉熵/Dice + <strong>分类头 Focal Loss ($\\gamma=2$) 与标签平滑</strong>', '中心作种子、边界作堤坝直接分水岭 + 块预拼接；十亿像素全切片提速约 $17\\times$，善抓核分裂象等稀有表型'],
  ['<strong>Cerberus</strong><br>(MedIA 2023)', '单一共享 ResNet 主干', '<strong>6 个多尺度专属解码头</strong>：同步预测细胞核、腺体、腺腔（前景 + 轮廓 Contour 头）与组织块类别', '<strong>部分标注任务掩码损失</strong> $\\sum_t \\mathbb{I}_t (\\mathcal{L}_{\\mathrm{BCE}}^{(t)} + \\mathcal{L}_{\\mathrm{Dice}}^{(t)})$', '单次前向同时解析微观细胞核与宏观腺体/腺腔构筑，充分利用异构单任务数据集'],
  ['<strong>CellViT</strong><br>(MedIA 2024)', '病理预训练 $\\mathrm{ViT}_{256}$ / SAM-ViT', '多尺度反卷积跳跃桥接 + <strong>HoVer 三分支任务头（<code>NP + HV + NT</code>）</strong>', '$\\mathcal{L}_{\\mathrm{BCE}}+\\mathcal{L}_{\\mathrm{Dice}}+\\mathcal{L}_{\\mathrm{FocalTversky}}$ + $\\mathcal{L}_{\\mathrm{MSE}}+\\mathcal{L}_{\\mathrm{MSGE}}$', '将 ViT 大视野组织微环境上下文注入局部距离场解码，显著降低相似核表型错分'],
  ['<strong>Cellpose</strong><br>(Nat. Methods 2021)', '带全局风格向量的残差 U-Net', '细胞前景概率 $P$ + <strong>掩膜内热扩散导出的二维单位拓扑向量流场 $(\\mathbf{F}_x, \\mathbf{F}_y)$</strong>', '向量流场 <strong>$L_2$ 均方误差</strong> + 前景概率 $\\mathcal{L}_{\\mathrm{BCE}}$', '<strong>免分水岭</strong>：推理期沿流场做<strong>欧拉 ODE 积分追踪</strong>至内部汇点，完美攻克弯曲新月形与长突起非凸细胞'],
  ['<strong>CellSAM</strong><br>(Nat. Methods 2025)', '微调共享 SAM ViT 编码器', '<strong><code>CellFinder</code>（Anchor-DETR 自动框检测头）</strong> $\\to$ 自动框提示驱动 <strong><code>SAM 掩膜解码器</code></strong>', '检测头：匈牙利 Focal + $L_1$ + GIoU；掩膜头：Focal + Dice', '消除原始 SAM 盲撒点慢与单点多粒度歧义，实现跨组织病理、荧光、相差与微生物的零样本全自动分割']
])}

${reviewHeading('b-ch10-3-4-review')}
${quiz('pathology-heads-quiz',H`对比计算病理与显微细胞实例分割中的 HoVer-Net、Cellpose 与 CellSAM 三种任务头设计，下列说法<strong>正确</strong>的是：`,['HoVer-Net 的 HoVer 分支仅使用普通像素均方误差 MSE 训练即可；面对质心落在细胞外部凹槽中的强烈弯曲马蹄形细胞，指向几何质心的直线位移场比 Cellpose 的热扩散流场更能保持细胞完整性','HoVer-Net 在水平/垂直质心距离回归中引入 Sobel 梯度损失 MSGE 以强化粘连核交界处的陡峭跳变并配合标记分水岭切分；Cellpose 通过掩膜内热扩散构造顺腔道弯曲的拓扑梯度流场并以欧拉积分追踪攻克非凸细胞；CellSAM 则以基于 DETR 的 CellFinder 自动预测细胞框作为提示驱动 SAM 掩膜解码器','CellSAM 在推理时完全不需要目标检测模块，直接对整幅显微图像运行一次无提示全局 Softmax 即可区分上千个同类粘连细胞实例'],1,H`HoVer-Net 依赖 $\mathcal{L}_{\mathrm{MSGE}}$ 梯度均方误差迫使粘连交界处形成 $+1\to -1$ 陡峭梯度墙供分水岭筑坝，但直线质心向量不适用于质心出界的强非凸细胞；<strong>Cellpose</strong> 利用绝热边界热扩散生成绕弯指向内部热源的拓扑流场，经欧拉积分汇聚攻克任意非凸形态；<strong>CellSAM</strong> 则用 Anchor-DETR 架构的 <code>CellFinder</code> 自动生成每颗细胞的外接框作为无歧义空间提示，打通了 SAM 在高密度显微图像上的全自动零样本实例分割。`)}
`));
