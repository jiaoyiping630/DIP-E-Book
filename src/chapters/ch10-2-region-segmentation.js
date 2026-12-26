/* 第 10-2 章：区域分割 */
'use strict';

cp('10-2','1','thresholding','全局阈值、Otsu 与局部阈值','基本全局迭代阈值 · Otsu 最大类间方差法 · 局部自适应阈值',reading(H`
<p data-block-id="ch10-4-hook">离开“先找边界再连轮廓”的导数边缘路线，从本节起我们转向直接按像素相似性划分区域的方法，其中最简洁、应用最广的当属<strong>阈值处理（Thresholding）</strong>。阈值处理尤其适用于<strong>前景目标与背景在灰度上存在明显差异</strong>的图像：选定一个合适的门限 $T$，当亮目标位于暗背景上时，凡满足 $f(x,y) > T$ 的像素直接判为前景 <code>1</code>，其余判为背景 <code>0</code>；反之，若深色目标置于明亮背景上（如下图所示的白纸上的深色铸铁开瓶器），则取 $f(x,y) < T$ 为前景目标，即可一步从背景中切分出完整的目标区域：</p>
<figure data-block-id="b-ch10-2-th-intro-fig" data-block-kind="object" class="reading-figure"><img data-asset="ch10-2-threshold-intro-triple" alt="前景与背景灰度差异明显图像的阈值分割示例：深色开瓶器灰度原图、双峰灰度直方图与固定阈值 T=165 二值化结果"><figcaption>前景与背景灰度差异明显图像的阈值分割示例：(a) 白纸上的深色开瓶器灰度原图 $f(x,y)$；(b) 图像的灰度直方图自然分离为左侧深色前景簇与右侧明亮白纸背景簇，在两簇之间的谷区取固定阈值 $T = 165$；(c) 按 $f(x,y) < 165$ 二值化后直接提取出的开瓶器区域（原图源自 <a href="https://commons.wikimedia.org/wiki/File:-_Coca-Cola_-_Old_bottle_opener_-.jpg" target="_blank" rel="noopener">Wikimedia Commons / Softeis</a>，CC BY-SA 2.5）</figcaption></figure>
<p data-block-id="b-ch10-2-th-intro-p2">观察上图不难发现，当直方图呈现出分明的前景簇与背景簇时，除了由人工看着直方图手动挑选阈值 $T$，自然会希望用算法根据图像自身的灰度分布自动算出有客观依据的门限。我们第一个想到的可能是直接取整幅图像的全局均值或中位数，但在实际图像中，前景与背景的像素数目可能较不平衡、各自的灰度分布也比较复杂——例如上图中深色开瓶器仅占画幅的一小部分，全局均值或中位数会明显偏向占多数的白纸背景而偏离谷区。因此，我们需要更能适应两簇分布形态的自动阈值方法，下面依次介绍<strong>基本全局迭代阈值</strong>与 <strong>Otsu 最大类间方差法</strong>。</p>

<h2 data-block-id="b-504f826000c54136">1. 基本全局迭代阈值</h2>
<p data-block-id="b-ec01eeadbc7843b0">既然单取一次全局均值容易偏向像素数目占优的一侧，一个直观的启发式改进是<strong>基本全局迭代阈值法</strong>：它以整幅图像的平均灰度作为初始起点，随后反复执行“按当前阈值分组 $\to$ 分别求两侧组内均值 $\to$ 以相等权重取两均值中点更新阈值”，将门限一步步推向两簇之间的谷区：</p>
<ol data-block-id="b-ch10-2-bgt-steps">
  <li>取整幅图像的平均灰度作为初始阈值 $T_0 = \overline{f}$；</li>
  <li>在第 $k$ 步，用当前阈值 $T_k$ 将全图像素划分为两组：$G_1 = \{(x,y) : f(x,y) \le T_k\}$（阈值左侧暗像素组）与 $G_2 = \{(x,y) : f(x,y) > T_k\}$（阈值右侧亮像素组）；</li>
  <li>分别计算 $G_1$ 与 $G_2$ 两组像素的平均灰度 $m_1$ 和 $m_2$；</li>
  <li>取两个组均值的正中间作为新阈值：
  ${formula('b-ch10-2-bgt-formula',H`T_{k+1} = \frac{1}{2}(m_1 + m_2)`)}</li>
  <li>重复步骤 2～4，直到相邻两步的阈值变化 $|T_{k+1} - T_k|$ 小于预设容差 $\Delta T$ 为止（对于双峰清晰的图像，通常只需迭代三五步即可收敛）。</li>
</ol>
<p data-block-id="b-ch10-2-bgt-lead">在下方实验中以课本标准指纹图（或自行上传的图像）为例，从全图平均灰度 $T_0$ 出发逐步推进迭代，观察直方图上阈值左右两侧像素的均值 $m_1, m_2$ 与新阈值 $T_{k+1}$ 如何一步步收敛到谷底：</p>
${lab('basic-global-threshold-lab','基本全局迭代阈值分步推演','以全图平均灰度 T₀ 开始（可使用课本标准指纹图或上传图片自动转为灰度图），逐步观察直方图阈值左侧（蓝色）与右侧（红色）像素组、两侧各自均值 m₁ / m₂ 以及新阈值 T_{k+1} = (m₁ + m₂)/2 的更新过程。')}
${disclosure('延伸思考：基本全局迭代阈值与 K-means 聚类的关系',H`<p>上面“按当前阈值分组 $\to$ 求两组均值 $\to$ 取中点更新分界”的反复迭代过程，看起来很容易让人想到 <strong>K-means 聚类</strong>（见 <a href="#clustering-segmentation">10-2.4 节特征空间聚类分割</a>）——事实上，它在数学上<strong>完全等价于一维灰度轴上的二类 K-means 聚类（$K=2$）</strong>：在一维数轴上给定两个簇中心 $m_1 < m_2$，将每个像素归入距离更近的簇中心（比较 $|f - m_1|$ 与 $|f - m_2|$），两簇的分界点恰好就是正中点 $T = \frac{1}{2}(m_1 + m_2)$；随后重新计算两组的算术均值 $m_1, m_2$，正是 K-means 的簇中心更新步。</p>`,'b-ch10-2-bgt-kmeans')}

<h2 data-block-id="b-ch10-2-otsu-h2">2. Otsu 最大类间方差法</h2>
<p data-block-id="b-5b8070b3544b4c72">基本全局迭代法只利用了两侧均值作启发式更新，并没有从定量指标上回答一个根本问题：<strong>如果按某个候选阈值 $T$ 把图像像素切成低亮度（暗组）与高亮度（亮组）两半，你会如何评估这种切分的合理性？</strong>1979 年，大津展之提出的 <strong>Otsu 方法（大津法，即最大类间方差法）</strong>给出了两种清晰的量化思路：</p>
<ul data-block-id="b-ch10-2-otsu-two-ideas">
  <li><strong>第一是组内相似性</strong>：我们希望高亮度部分的像素彼此灰度都差不多，低亮度部分的像素彼此灰度也都差不多。反之，如果阈值选得偏高，例如把亮部的一半像素分给了暗组，就会导致暗组的方差显著变大，表明这种切分并不合适——这就对应于<strong>组内方差（亦称类内方差，越小越好）</strong>；</li>
  <li><strong>第二是组间相异性</strong>：我们还希望亮组的平均灰度与暗组的平均灰度差异尽可能大。实际执行时，是用两组均值分别与整幅图的全局均值（一个固定的常数）作差平方后再按像素占比加权——这就对应于<strong>组间方差（亦称类间方差，越大越好）</strong>。</li>
</ul>
<p data-block-id="b-ch10-2-otsu-sym-p">记按阈值 $T$ 切分后暗组 $C_1$（$f \le T$）与亮组 $C_2$（$f > T$）的像素占比分别为 $P_1, P_2$，各自平均灰度为 $\mu_1, \mu_2$，各自组内方差为 $\sigma_1^2, \sigma_2^2$，全局平均灰度为固定的常数 $\mu_G = P_1\mu_1 + P_2\mu_2$，则组内方差与组间方差可分别写为：</p>
${formula('b-ch10-2-otsu-wb-formula',H`\sigma_W^2(T) = P_1\sigma_1^2 + P_2\sigma_2^2,\qquad \sigma_B^2(T) = P_1(\mu_1 - \mu_G)^2 + P_2(\mu_2 - \mu_G)^2`)}
<p data-block-id="b-ch10-2-otsu-local-lead">先以 <code>Lenna</code> 图像帽檐边缘的一块局部区域为例，在下方实验中切换三个候选阈值点，对照局部切分图与直方图切分线，观察计算出的组内方差与组间方差：</p>
${lab('otsu-lena-local-lab','局部图像的三种阈值切分与组内/组间方差对比','切换偏低、适中、偏高三个候选阈值标签，对照观察 Lenna 帽檐局部区域的两组切分情况、带切分线的局部直方图以及组内方差 σ²_W 与组间方差 σ²_B。')}
<p data-block-id="b-ch10-2-otsu-sweep-lead">如果把阈值 $T$ 从低到高连续扫过整幅图像，整体分割效果如何演变，组内方差 $\sigma_W^2(T)$ 与组间方差 $\sigma_B^2(T)$ 之间又存在着怎样的关系？在下方实验中拖动阈值或播放扫描过程进行探究：</p>
${lab('otsu-patch-variance-lab','全图阈值扫描与组内方差、组间方差关系观察','对整幅图像（含 Lenna 标准图像、维基百科 Otsu 示例建筑图等）拖动阈值 T 或播放扫描过程，观察整体二值分割情况，并发现组内方差 σ²_W(T) 与组间方差 σ²_B(T) 的变化关系。')}
<p data-block-id="b-ch10-2-otsu-equiv">从上方扫描曲线可以直观发现：随阈值 $T$ 移动，组内方差 $\sigma_W^2(T)$ 与组间方差 $\sigma_B^2(T)$ 始终此消彼长、镜像互补——组内方差跌至谷底的阈值，恰好就是组间方差登顶峰值的阈值。代数展开可以严格证明，对任意候选阈值 $T$，二者之和恒等于与阈值无关的全图总方差 $\sigma_G^2$：</p>
${formula('b-e368261f25a84453',H`\sigma_G^2 \equiv \sigma_W^2(T) + \sigma_B^2(T),\qquad \sigma_B^2(T) = P_1(\mu_1 - \mu_G)^2 + P_2(\mu_2 - \mu_G)^2 = P_1 P_2 (\mu_1 - \mu_2)^2`)}
<p data-block-id="b-270a6e4778b94004">由于全图总方差 $\sigma_G^2$ 不随 $T$ 改变，<strong>最小化组内方差 $\sigma_W^2(T)$ 与最大化组间方差 $\sigma_B^2(T)$ 完全等价</strong>。因此，我们可以尝试所有可能的阈值，并分别量化在对应情况下分割得到的方差指标；当组内方差达到最小（组间方差同时达到最大）时，那个阈值点就是<strong>大津阈值（Otsu 阈值）</strong>。</p>
<p data-block-id="b-ch10-2-otsu-fast-lead">明确了大津阈值的定义后，再考虑如何高效地将它求出：如果每尝试一个候选阈值都要重新遍历整幅 $M\times N$ 图像统计方差，遍历全部 $L$ 个灰度级的计算开销未免过大。好在阈值切分只看像素灰度值而与空间位置无关，<strong>一维归一化直方图 $p_i = n_i / (MN)$（$i = 0, 1, \dots, L-1$）已经包含了求解大津阈值所需的全部信息</strong>；而且在两个等价指标中，组间方差只需计算一阶均值而无需计算二阶方差，代数形式更为简洁。记候选阈值 $k$ 左侧的累积概率为 $P_1(k) = \sum_{i=0}^k p_i$、前 $k$ 级累积均值为 $m(k) = P_1(k)\mu_1(k) = \sum_{i=0}^k i\,p_i$，利用 $P_2 = 1 - P_1$ 与 $P_1\mu_1 + P_2\mu_2 = \mu_G$ 消去 $\mu_2$，组间方差便化简为仅依赖直方图前缀累加和的快速计算式：</p>
${formula('b-ch10-2-otsu-hist-eq',H`\sigma_B^2(k) = \frac{\bigl[P_1(k)\,\mu_G - m(k)\bigr]^2}{P_1(k)\bigl[1 - P_1(k)\bigr]},\qquad k^* = \arg\max_{0 \le k \le L-1} \sigma_B^2(k)`)}
<p data-block-id="b-0843dbcf94264633">对于 8 位图像，只需预先统计一次直方图并算出全图均值 $\mu_G = \sum_{i=0}^{255} i\,p_i$，随后在一维数组上令 $k$ 从 $0$ 扫到 $254$ 找出使 $\sigma_B^2(k)$ 最大的 $k^*$（若最大值对应多个 $k$ 则取其均值），即可快速求得大津阈值。</p>
<p data-block-id="b-ch10-2-separability-p">大津阈值 $k^*$ 能够使组间方差达到最大（记为 $\sigma_B^2(k^*)$）。为了定量衡量一张图像被拆成的两部分灰度差异究竟有多显著，引入无量纲的<strong>可分离性测度（Separability Measure，课本亦称可分性度量）</strong> $\eta$：</p>
${formula('b-ch10-2-separability-eq',H`\eta(k^*) = \frac{\sigma_B^2(k^*)}{\sigma_G^2} = 1 - \frac{\sigma_W^2(k^*)}{\sigma_G^2},\qquad 0 \le \eta(k^*) \le 1`)}

<h2 data-block-id="b-baf46a49e965479a">3. 全局阈值失效的情况</h2>
<p data-block-id="b-8031f9552e5a46a6">上述基本全局迭代法与 Otsu 方法对整幅图像共用同一个常数门限 $T$，统称为<strong>全局阈值（Global Thresholding）</strong>。然而在实际应用中，强噪声干扰、前景与背景像素数目严重不平衡以及光照不均这三类常见情况会让直接套用全局阈值失效，需要结合针对性的预处理或局部策略加以化解。</p>

<h3 data-block-id="b-ch10-2-fail-noise-h3">（1）噪声</h3>
<p data-block-id="b-ch10-2-fail-noise-p">强烈的随机噪声会把原本清晰的双峰直方图混叠抹平为宽缓的单峰钟形，直接套用 Otsu 方法会产生满屏误分噪点。此时只需在阈值处理前先使用平滑滤波器降低噪声，像素灰度便会重新聚拢回原有的两个灰度级附近，使直方图重新裂变为深谷分明的两个尖锐窄峰（如下图所示）。</p>
${cf('b-ch10-smooth-otsu-fig','ch10-smooth-otsu','利用空间平滑化解强噪声导致的全局阈值失效：上排含噪两色图像的直方图混叠为宽缓单峰，直接 Otsu 严重误分；下排经 5×5 均值平滑后直方图重新裂变为尖锐双峰，Otsu 准确分离目标')}

<h3 data-block-id="b-ch10-2-fail-unbal-h3">（2）前景与背景不平衡</h3>
<p data-block-id="b-ch10-2-fail-unbal-p1">当前景目标的面积占比极小时（$P_2 \ll P_1$），前景像素在全图直方图上的小峰几乎紧贴底轴、完全被庞大的背景峰淹没（见下图 b 局部放大视野）；从组间方差 $\sigma_B^2 = P_1 P_2 (\mu_1 - \mu_2)^2$ 来看，把大背景直接对半切开（使 $P_1 \approx P_2 \approx 0.5$）所获得的方差收益反而远大于切出极微小的前景，因此直接做 Otsu（甚至先做平滑滤波再做 Otsu）都会把背景一分为二而宣告失败（如下图 c 所示）。破解之道在于<strong>不拿全图像素统计直方图，而是利用边缘信息只抽取目标边界附近的代表性像素</strong>：例如先计算梯度模值 $|\nabla f|$，仅保留梯度位于前 $0.3\%$（$|\nabla f| \ge P_{99.7}$）的高梯度边缘邻域掩膜（下图 d）。由于边界两侧紧邻的背景像素与前景像素数目大致相当，仅对掩膜内像素统计直方图便能浮现出均衡清晰的双峰（下图 e），由此求得的大津阈值即可干净提取出微小目标（下图 f）：</p>
${cf('b-ch10-2-unbal-spot-fig','ch10-2-unbalanced-spot-otsu','利用高梯度边缘掩膜化解前景与背景极度不平衡（课本微小亮目标案例）：上排因前景占比不足 0.1%，全图直方图亮点小峰（见局部放大视野）被大背景淹没，全图 Otsu（及平滑后 Otsu）均把背景对半切开；下排取梯度模值前 0.3% 的边缘邻域像素统计直方图，双峰恢复均衡并准确检出微小目标')}
<p data-block-id="b-ch10-2-fail-unbal-p2">课本中的酵母细胞显微图像给出了另一个典型实例（如下图所示）：图像包含大面积暗背景、中等灰度的细胞体以及细胞内部面积占比极小的亮核斑点。若目标是提取这些微小的内部亮斑，直接对全图运行 Otsu 会被占绝对多数的暗背景与细胞体主导，求出的低阈值只能切出整颗细胞轮廓（下图 c）；若改用拉普拉斯幅值高响应掩膜（$|\nabla^2 f| > T_L$）筛出亮斑周边的急剧跳变像素（下图 d），再仅对掩膜内像素统计直方图求大津阈值，便能有效避开大片暗背景的干扰，精准分割出全部细胞内亮斑（下图 f）：</p>
${cf('b-ch10-2-unbal-yeast-fig','ch10-2-unbalanced-yeast-otsu','利用拉普拉斯边缘掩膜提取酵母细胞内部微小亮斑（课本显微图像案例）：上排全图直方图被暗背景和细胞体主导，直接 Otsu 仅切出整个细胞体；下排借拉普拉斯高响应掩膜筛出亮斑邻域像素后再做 Otsu，准确提取全部微小亮斑')}
${disclosure('延伸思考：既然大费周章设计边缘掩膜，为何不直接手动调一个全局阈值？',H`<p>读到这里很自然会产生一个疑问：上面两个案例最终作用在原图上的依然只是一个全局常数阈值 $T$；为了用 Otsu“自动”算出这一个数，我们却要先人工判断该用梯度还是拉普拉斯，还要额外设定“前 $0.3\%$”或拉普拉斯门限 $T_L$ 这些新参数——既然如此，直接手动调节阈值凸显目标区域，岂不是省事得多？</p><p><strong>在单幅或少量图像的离线处理中，直接手动调阈值确实更加合理高效</strong>：面对高度特殊的目标结构，专门设计代表性区域筛选规则并调准百分位参数，本质上是“用另一个需要人工调试的百分位门限去换取灰度阈值”，绝不能指望拿到陌生特殊问题盲目套用 Otsu，也不必为了追求形式上的“全自动”而舍近求远。</p><p>这类“筛选代表性区域 + Otsu”策略真正适用的场合，是<strong>无人值守的大批量流水线检测</strong>（例如工业产线连续拍摄上万张表面缺陷图，或高通量显微镜自动扫描数千个视野）：不同帧之间常因光源衰减或曝光波动导致整体灰度上下漂移，使第一张图手动调好的固定灰度阈值在后续批次失效；而“微小目标边界约处于梯度最强的极小比例分位”这一几何统计比例相对稳定，可让每一帧在各自的当前亮度下自动重新锚定阈值。当然，针对此类特殊微小目标，现代实践中也常直接采用形态学顶帽变换、斑点检测算子或有监督分割模型（见 10-2.6 节）。</p>`,'b-ch10-2-unbal-critique')}

<h3 data-block-id="b-ch10-2-fail-illum-h3">（3）光照不均</h3>
<p data-block-id="b-5bb954e303fb4089">日常拍摄中最常见的是不均匀照明或阴影遮挡——例如一张右侧明亮、左侧笼罩浓重阴影的印刷文稿，阴影区白纸的灰度（如 $90$）比明亮区黑字的灰度（如 $110$）还要低，<strong>整幅图的前景与背景灰度区间已经严重交叉重叠</strong>，根本不存在任何一个全局常数 $T$ 能同时分开两侧字迹。应对光照不均，除了第 9.7 节的形态学顶帽/底帽背景校正，另一条直接路线是<strong>局部自适应阈值（Local / Adaptive Thresholding）</strong>。</p>
<p data-block-id="b-ch10-2-local-intuition">对此可以做个简单的局部对比分析（如下图所示）：无论处在亮区还是暗区，字是黑的、纸是白的，笔迹像素总暗于周围背景。以每个像素 $(x,y)$ 为中心开一个略大于笔画宽度的局部窗口求平均灰度 $m_L(x,y)$（即 <code>local_mean</code>），考察两类典型位置的像素：一个处在平坦纸面背景区的像素（青色框 ①），邻域内也都是亮度相近的纸面，求平均后灰度不发生明显变化（$f(x,y) \approx m_L(x,y)$）；而一个落在字迹上的像素（橙色框 ②），因为窗口内融入了周边较亮的纸张像素，算出的局部均值 $m_L(x,y)$ 相比它自身灰度会发生明显提升。因此，可以通过以下判据直接检出暗色笔迹区域：</p>
${cf('b-ch10-2-local-mean-fig','ch10-2-local-mean-principle','局部平均前后的两类像素灰度对比：(a) 原图 f(x, y) 中平坦纸面背景像素灰度约为 226，字迹笔画像素约为 24；(b) 求局部平均后，平坦纸面处均值几乎不变（m_L ≈ 226），而字迹处因周边较亮白纸融入，局部均值显著提升至 m_L ≈ 83')}
${formula('ch10-4-local-formula',H`f(x,y) < \gamma\, m_L(x,y) \quad\text{（对应局部阈值 } T(x,y) = \gamma\, m_L(x,y)\text{，或减常数形式 } T(x,y) = m_L(x,y) - C\text{）}`)}
<p data-block-id="b-429924ce9bf74541">其中系数 $\gamma \in (0, 1)$（或正常数偏移 $C$）用于增强鲁棒性，避免平坦背景区域的微弱灰度波动产生误响应。在下方非均匀光照印刷文稿对比中，直接套用全局 Otsu 会将左侧整片阴影区涂黑淹没文字；而采用局部均值判据 $f(x,y) < 0.86\,m_L(x,y)$（$29\times 29$ 局部窗口）即可将亮区与阴影区的全文字迹清晰分离：</p>
<div class="image-triple">${cf('ch10-4-doc-raw','C10-2-028-00','① 非均匀光照印刷文稿原图（左侧浓重阴影、右侧明亮）')}${cf('ch10-4-doc-otsu','thresh-doc-otsu','② 直接全局 Otsu 阈值（失败基线）：阴影区纸面低于全局门限而整片涂黑淹没字迹')}${cf('ch10-4-doc-local','thresh-doc-local','③ 局部均值自适应阈值（f < 0.86·m_L）：逐像素对比局部纸面均值，全文字迹清晰分离')}</div>
${codeExample('b-second-threshold-core', {
  kind: 'library',
  title: 'Otsu 全局阈值与局部均值自适应阈值分割',
  matlab: {
    filename: 'otsu_and_local_threshold.m',
    key: H`T = graythresh(I);                % Otsu 自动求归一化阈值 T
BW_global = I > T;                % 亮前景全局分割
localMean = imboxfilt(I, 31);     % 31×31 窗口局部均值
BW_dark   = I < 0.85 * localMean; % 阴影文档暗前景自适应分割`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
T = graythresh(I);
BW_global = I > T;
localMean = imboxfilt(I, 31);
BW_dark   = I < 0.85 * localMean;
subplot(1, 3, 1); imshow(I);         title('原图');
subplot(1, 3, 2); imshow(BW_global); title('Otsu 亮前景全局阈值');
subplot(1, 3, 3); imshow(BW_dark);   title('局部均值暗前景阈值');`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'otsu_and_local_threshold.py',
    env: '依赖 numpy, scipy, pillow, matplotlib, scikit-image：pip install numpy scipy pillow matplotlib scikit-image',
    key: H`T = threshold_otsu(I)                                # Otsu 最大类间方差阈值
BW_global = I > T                                    # 亮前景全局阈值分割
local_mean = uniform_filter(I, size=31, mode='reflect') # 31×31 局部邻域均值
BW_dark = I < (0.85 * local_mean)                    # 阴影文档暗笔迹自适应分割`,
    full: H`import numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
from skimage.filters import threshold_otsu
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = np.array(Image.open('input.png').convert('L'), dtype=float) / 255.0
T = threshold_otsu(I)
BW_global = I > T
local_mean = uniform_filter(I, size=31, mode='reflect')
BW_dark = I < (0.85 * local_mean)

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(I, cmap='gray');         axes[0].set_title('输入灰度原图')
axes[1].imshow(BW_global, cmap='gray'); axes[1].set_title(f'Otsu 全局阈值 (T={T:.3f})')
axes[2].imshow(BW_dark, cmap='gray');   axes[2].set_title('31×31 局部均值自适应阈值')
for ax in axes: ax.axis('off')
plt.tight_layout()
plt.show()`
  }
})}
${reviewHeading('b-ch10-2-1-review')}
${quiz('ch10-2-smooth-hist-quiz',H`概念辨析：对一幅灰度图像使用空间平滑滤波器（如均值滤波或高斯低通滤波）处理后，它的灰度直方图是否也一定会随之变得更加平滑宽缓？`,['一定会变得更平滑宽缓，因为空间平滑消除了图像中的高频灰度跳变','不一定；例如含强随机噪声的两色块图像经空间平滑降低噪声后，原本混叠成宽缓单峰的灰度直方图反而会重新裂变为两个尖锐窄峰','灰度直方图只取决于全图平均灰度，空间平滑滤波不会改变直方图的形状'],1,H`图像的“空间平滑”与“直方图曲线平滑”是两回事。如本节“（1）噪声”部分所示，强随机噪声会把原本分离的两个离散灰度级展宽混叠为宽缓单峰；施加平滑滤波器抑制噪声波动后，像素灰度重新聚拢回原有的两个灰度级附近，灰度直方图非但没有变平缓，反而重新裂变为深谷分明的两个尖锐窄峰。`)}
${quiz('ch10-2-otsu-exam-quiz',H`<p>一张图片的前景与背景具有显著不同且不交叠的灰度值，但其尺寸极端悬殊，该图片的灰度直方图示意如下图所示。关于 Otsu 方法所得大津阈值 $k^*$ 与可分离性测度 $\eta = \sigma_B^2(k^*) / \sigma_G^2$（组间方差 / 总方差），以下说法正确的是：（2025-2026学年 A卷）</p><svg viewBox="0 0 260 155" style="width:100%;max-width:240px;display:block;margin:8px auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:6px" role="img" aria-label="尺寸极端悬殊且不交叠的双峰灰度直方图示意图，两峰之间的零频空白段记为区间 P"><g font-family="Segoe UI, Microsoft YaHei, sans-serif"><path d="M 16,112 C 38,111 48,96 58,48 C 63,21 67,14 70,14 C 73,14 77,21 82,48 C 92,96 106,110 138,112" fill="none" stroke="#2f5597" stroke-width="2.5" stroke-linecap="round"/><path d="M 214,112 C 219,111 222,102 224,93 C 225,89 226,89 227,93 C 229,102 231,111 236,112" fill="none" stroke="#2f5597" stroke-width="2.5" stroke-linecap="round"/><line x1="10" y1="112" x2="250" y2="112" stroke="#2f5597" stroke-width="1.5"/><line x1="138" y1="93" x2="138" y2="142" stroke="#2f5597" stroke-width="1.4"/><line x1="214" y1="93" x2="214" y2="142" stroke="#2f5597" stroke-width="1.4"/><text x="176" y="138" text-anchor="middle" font-size="20" font-style="italic" font-weight="600" fill="#0f172a">P</text></g></svg>`,[
  H`$k^*$ 一定在 $P$ 区间内；$\eta = 1$`,
  H`$k^*$ 有可能在 $P$ 区间之外；$\eta = 1$`,
  H`$k^*$ 一定在 $P$ 区间内；$\eta < 1$`,
  H`$k^*$ 有可能在 $P$ 区间之外；$\eta < 1$`
],3,H`首先，当右侧小峰足够小时，几乎可以认为是随机出现的零星像素；此时从最小化组内方差（等价于最大化组间方差）的角度来看，Otsu 可能选择把占主体的大峰一切为二（如本节“（2）前景与背景不平衡”所示），故大津阈值 $k^*$ <strong>有可能落在 $P$ 区间之外</strong>。其次，可分离性测度 $\eta = 1 - \sigma_W^2(k^*)/\sigma_G^2$：图中两峰各自具有灰度起伏宽度，切分后组内方差 $\sigma_W^2(k^*) > 0$（两类灰度范围不交叠并不等于组内方差为零），因此必然有 <strong>$\eta < 1$</strong>。`)}
`));

cp('10-2','2','watershed','分水岭与粘连目标分离','汇水盆地与筑坝直觉 · 梯度过分割抑制 · 负距离变换标记分水岭',reading(H`
<p data-block-id="ch10-5-hook">经过背景校正与阈值分割，米粒、细胞或硬币已经从背景中剥离成了干净的白色二值掩膜。但紧接着又会撞上工业与生物显微图像中最棘手的拦路虎——<strong>粘连目标（Touching Objects）</strong>：只要两粒米或两枚硬币边缘轻轻挨在一起，连通分量标记就会把它们当成同一个大连通块，导致计数少算、面积翻倍！<strong>形态学分水岭（Watershed Segmentation）</strong>借用自然界山川蓄水筑坝的直觉，为切开粘连目标提供了闭合且符合几何颈部特征的分界线。</p>

<h2 data-block-id="ch10-5-topography">地形淹没与筑坝：分水岭的物理直觉</h2>
<p data-block-id="b-51526332e4964c44">把任意一幅二维标量图像想象成高低起伏的地形地貌：每个像素的数值代表<strong>海拔高度</strong>，局部最低凹处称为<strong>区域极小值（Regional Minima）</strong>。现在设想在每一个区域极小值的谷底扎一个小孔，让地下水以完全相同的速度从所有谷底缓缓往外涌出、水位逐级抬升：</p>
<ul data-block-id="ch10-5-flooding">
  <li>起初，各个谷底各自积成互不相干的浅水洼，称为各自的<strong>汇水盆地（Catchment Basins）</strong>；</li>
  <li>随着水位继续升高，当来自<strong>两个不同盆地</strong>的水面即将在某条山鞍脊线上汇合漫流时，我们在交界处修筑一道比最高山峰还要高的单像素<strong>水坝（Dam）</strong>阻止两股水混合；</li>
  <li>等水位漫过整幅地形最高点时，所有水坝连成的闭合网络就是<strong>分水岭脊线（Watershed Lines）</strong>，它不留缺口地将整张图划分成一个个独立区域。</li>
</ul>
<figure class="figure-stage" data-block-id="ch10-5-flood-anim-box">
  <span class="figure-label">动态演示：水位逐级上涨与汇合处分水坝（Dam）的自动构筑</span>
  <canvas id="watershed-flood-canvas" aria-label="分水岭水位上涨与筑坝动画" role="img"></canvas>
  <div class="controls" style="margin-top:8px"><button id="watershed-flood-play" type="button" class="primary">暂停动画</button><div class="control" style="flex:1"><label for="watershed-flood-slider">手动拖动水位进度</label><input id="watershed-flood-slider" type="range" min="0" max="100" step="1" value="58"></div></div>
  <figcaption id="watershed-flood-status">随着谷底水位上涨，不同颜色的积水在山鞍交界处相遇并筑起红色单像素分水坝。</figcaption>
</figure>
<p data-block-id="ch10-5-dam-analysis">计算机没有人眼，它是怎样从水淹区域的变化中自动判断“刚才发生了什么、需不需要筑坝”的？设高度不高于第 $n$ 级水位的全部淹没像素集合为 $T[n] = \{(x,y) : g(x,y) < n\}$。当水位从 $n-1$ 抬升一级到 $n$ 时，算法逐一提取 $T[n]$ 中的每一个连通区域 $q$，回头检查 $q$ 覆盖了上一层已登记的哪几个汇水盆地 $C_i$（对照下图的水位演化剖面），只可能出现以下<strong>三种拓扑情形</strong>：</p>
${cf('ch10-5-dam-t123','watershed-dam-stages','水位从 T[1] 升至 T[2]、T[3] 时的连通区域演化：对照已有盆地正常扩张、新局部极小盆地涌现与双盆地在连通域 q 内汇合')}
<ol data-block-id="ch10-5-dam-three-cases">
  <li><strong>$q$ 与上一层淹没区完全不相交（$q \cap T[n-1] = \varnothing$，如上图 $T[2]$ 中的 $q_2$）</strong>：说明水位刚刚漫过一个新的局部极小谷底，立即将 $q$ 登记为一个<strong>全新的汇水盆地</strong>（记为 $C_3$）。</li>
  <li><strong>$q$ 恰好只包含上一层某一个盆地（如上图 $T[2]$ 中 $q_1 \supseteq C_1$、$q_3 \supseteq C_2$）</strong>：说明只是原有盆地顺着山坡正常向外漫延扩大，没有发生盆地碰撞，直接把该盆地的版图更新为 $q$。</li>
  <li><strong>$q$ 同时吞并了上一层两个或更多不同的盆地（如上图 $T[3]$ 中连通域 $q$ 同时包含两个原有盆地 $C_1, C_2$）</strong>：两股来自不同谷底的积水已经漫过山鞍即将混合！此时算法将 $C_1$ 和 $C_2$ 严格限制在连通域 $q$ 内部，用 $3\times 3$ 方形结构元一轮轮向四周做受限形态学膨胀；凡是在某一步膨胀中<strong>同时被两侧膨胀前沿覆盖（即令两片盆地首次接触连通）的临界相交像素</strong>，一律禁止并入 $C_1$ 或 $C_2$，而是原地修筑为单像素宽的<strong>分水坝（Dam）</strong>，使两侧盆地在后续轮次中继续保持分离直至填满整个 $q$。在下方交互网格中逐步推进膨胀轮数 $k$，观察堤坝像素是如何被检测出来的：</li>
</ol>
${lab('watershed-dam-dilation-lab','在连通域 q 内通过受限膨胀逐步定位分水坝','逐步推进或播放 3×3 受限膨胀轮数 k（点击任意格子可查看其 3×3 邻域）：左图展示连通域 q 内盆地 C₁、C₂ 的逐轮扩张与筑坝结果，右图同步高亮本轮两侧膨胀前沿的重叠交集（即被判定为分水坝 ☒ 的像素）。')}

<h2 data-block-id="b-770fcb6fdf924348">使用梯度做分水岭地形图</h2>
<p data-block-id="b-6c563aacfe1a40bf">把分水岭用于灰度图像分割时，由于目标内部灰度平缓（梯度低）、目标边缘灰度剧烈跳变（梯度高），一个非常自然的思路是直接把<strong>图像的梯度幅值 $|\nabla f|$</strong> 当作地形图送入分水岭——理论上，每个均匀目标内部都对应一座低洼盆地，而环绕目标的高梯度边缘恰好充当拦水筑坝的山脊。先看从电泳凝胶图像中截取的一小块局部斑点区域（已做适度平滑与浅坑过滤，使其地形清晰易读）：在下方实验中拖动水位或播放淹水过程，对照灰度图、环形梯度响应图与三维梯度地形的动态漫水筑坝过程：</p>
${lab('gradient-watershed-simple-lab','局部凝胶斑点的梯度地形淹水与分水岭构建','对照局部斑点灰度图、预处理后的梯度响应图与三维梯度地形图（可拖拽旋转视角），播放淹水动态过程观察积水如何在环形梯度山脊交汇处筑起分水线，并在灰度图上同步围出斑点边界。')}
<p data-block-id="b-ch10-2-grad-overseg-p">上面的局部简化示例之所以干净利落，是因为预先滤除了细碎起伏；一旦回到<strong>完整的原始电泳凝胶图像</strong>上直接对原始梯度图运行分水岭，立刻就会撞上严重的<strong>过分割（Over-segmentation）</strong>：传感器噪声与背景细微纹理会在梯度地形里制造出成百上千个微小的局部极小坑，每一个小坑都向外涌水筑坝，把整幅图切成了密密麻麻的碎块（见下方实验 $\sigma = 0$ 时的原始结果）。面对噪声引起的过分割，<strong>我们第一个想到的改进办法自然是先做高斯平滑滤波</strong>——在下方实验中逐步增大平滑尺度 $\sigma$ 可以看到，高斯平滑确实能够抹平一部分高频浅坑、<strong>部分地缓解过分割问题</strong>；但单纯调大 $\sigma$ 很难两全其美：平滑不足时背景里仍残留大量伪盆地，平滑过度又会把相邻斑点的梯度山脊揉成一团导致边界移位或合并：</p>
${lab('gradient-watershed-smooth-lab','完整电泳凝胶图的梯度过分割与高斯平滑缓解效果','从 σ = 0（未平滑原始结果）逐步调大前置高斯平滑尺度 σ，同步对照平滑后图像、梯度幅值地形与分水岭分割区域数，体会平滑对过分割的部分改善及其局限。')}
<p data-block-id="b-28b7691debde45b0">要想在保留锐利梯度边缘的同时彻底根治过分割，经典方案是引入<strong>标记控制（Marker-Controlled Watershed）</strong>——不再允许梯度地形里随便哪个微小低坑都自己出水，而是先利用先验知识提取两类合法出水标记：</p>
<ul data-block-id="b-ch10-2-markers-ul">
  <li><strong>内部标记（Internal Markers）</strong>：位于每个待分割目标内部的连通点集（例如对平滑后的凝胶图像提取显著低灰度极小区域，见下图 a 绿色斑块），满足被较高灰度包围、内部连通且灰度均一，确保“每一个真实目标内部有且仅有一处出水种子”；</li>
  <li><strong>外部标记（External Markers）</strong>：明确属于背景的分界网络（例如先以所有内部标记为种子求一次粗分水岭脊线，把整幅图划分成每个格子只包住唯一一个内部标记的背景网格，见下图 a 青色线条）。</li>
</ul>
${cf('b-ch10-2-gel-marker-fig','ch10-2-gel-marker-watershed','电泳凝胶图像的标记控制分水岭分割：(a) 提取出的斑点中心内部标记（绿）与背景分界外部标记（青）；(b) 强加内、外部标记修改梯度地形后的分水岭分割轮廓')}
<p data-block-id="b-ch10-2-markers-impl">初看上图 (a)，读者很容易产生两个疑问：<strong>青色外部标记明明是一整张连通的细线网，如果青色线上原本并没有梯度的局部极小值怎么办？退一步讲，外部标记究竟是如何影响分水岭筑坝位置的？</strong>关键在于我们并不是直接在原始梯度图上放水，而是先对梯度幅值图 $|\nabla f|$ 施加一步形态学<strong>极小值强加运算</strong>（如 MATLAB 的 <code>imimposemin(grad, internal | external)</code>），在物理地形上完成了两件事（对照下方一维剖面图）：</p>
<ol data-block-id="b-ch10-2-imposemin-steps">
  <li><strong>先填平一切野生旧坑，再人工把整片标记直接“下挖”成全图最低深槽</strong>：极小值强加并不是去青色线里碰运气找天然极小值，而是先用 <a href="#geodesic-morphology">9.6 节</a>的测地腐蚀重建把非标记处的所有细碎低坑全部填平（下图 c 灰色虚线旧坑被抹平），<strong>同时强行将所有内部标记像素（绿色斑块）与整张外部标记网上的每一个像素（青色线条）的海拔统统改写为全图最低值（如 $0$）</strong>——相当于把每个绿色斑块人工挖成一口独立的“目标深水井”，而把整条青色网格线人工挖成一条环绕在各目标外围、海拔同样最低的“背景护城河”！</li>
  <li><strong>内外两股水向中间夹击，迫使水坝精准筑在真实边缘的梯度山脊顶上</strong>：试想假如<strong>只挖绿色内部水井、不设外部标记</strong>（下图 b），画面里就只有各个目标中心往外涌水；相邻两目标的水翻过各自的边缘山脊后还会继续向平坦背景漫流，直到在两目标正中间的背景半途才相遇筑坝——得到的只是类似青色网格那样的领地划分线，根本抠不出目标自身的外轮廓！而<strong>一旦同时拥有了青色“背景护城河”</strong>（下图 c），放水时绿色水井由目标中心<strong>向外涨水</strong>，青色护城河代表背景盆地<strong>向内涨水</strong>；夹在一内一外两股水之间的，恰恰就是环绕目标的那一圈高耸梯度山脊，两股水顺着山脊内外两侧往上爬，<strong>必然精准地在这圈真实边缘的最高梯度峰顶迎头相遇并筑起水坝</strong>（上图 b 红线）！</li>
</ol>
<figure data-block-id="b-ch10-2-imposemin-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 222" style="width:100%;max-width:748px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="极小值强加与内外部标记夹击锁定梯度山脊的一维地形剖面对比">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <!-- Panel (a): Raw noisy gradient -->
    <rect x="10" y="10" width="236" height="198" rx="6" fill="#ffffff" stroke="#dce4de"/>
    <text x="128" y="29" font-size="11" font-weight="700" fill="#1e293b">(a) 原始梯度地形剖面 |∇f|</text>
    <text x="128" y="45" font-size="9.6" fill="#991b1b">遍布野生噪点小坑 → 处处涌水过分割</text>
    <path d="M 22,162 L 34,174 L 46,158 L 58,172 L 72,82 L 86,154 L 98,171 L 110,157 L 122,173 L 136,80 L 150,170 L 164,155 L 178,175 L 192,84 L 208,171 L 222,158 L 234,170" fill="none" stroke="#475569" stroke-width="2.1"/>
    <circle cx="34" cy="174" r="3" fill="#dc2626"/><circle cx="58" cy="172" r="3" fill="#dc2626"/>
    <circle cx="98" cy="171" r="3" fill="#dc2626"/><circle cx="122" cy="173" r="3" fill="#dc2626"/>
    <circle cx="150" cy="170" r="3" fill="#dc2626"/><circle cx="178" cy="175" r="3" fill="#dc2626"/>
    <circle cx="208" cy="171" r="3" fill="#dc2626"/>
    <text x="110" y="196" font-size="9.5" fill="#64748b">目标内部与背景中的大量伪极小值(红点)</text>

    <!-- Panel (b): Internal markers only (NO external marker) -->
    <rect x="262" y="10" width="236" height="198" rx="6" fill="#ffffff" stroke="#dce4de"/>
    <text x="380" y="29" font-size="11" font-weight="700" fill="#1e293b">(b) 若只挖内部水井（无外部标记）</text>
    <text x="380" y="45" font-size="9.6" fill="#b45309">水漫过边缘在背景半途才相遇，丢轮廓!</text>
    <rect x="296" y="72" width="84" height="110" fill="#bbf7d0" opacity="0.38"/>
    <rect x="380" y="72" width="88" height="110" fill="#fde68a" opacity="0.42"/>
    <path d="M 274,150 L 310,150 L 324,82 L 336,182 L 348,182 L 360,82 L 380,152 L 402,84 L 414,182 L 426,182 L 438,84 L 456,150 L 486,150" fill="none" stroke="#334155" stroke-width="2.1"/>
    <line x1="336" y1="182" x2="348" y2="182" stroke="#16a34a" stroke-width="4.5"/>
    <line x1="414" y1="182" x2="426" y2="182" stroke="#16a34a" stroke-width="4.5"/>
    <line x1="380" y1="54" x2="380" y2="152" stroke="#dc2626" stroke-width="2.6" stroke-dasharray="4,2"/>
    <text x="380" y="64" font-size="9.3" font-weight="700" fill="#dc2626">水坝建在背景正中!</text>
    <text x="380" y="196" font-size="9.5" fill="#64748b">仅把两目标分开，未能剥离目标与背景</text>

    <!-- Panel (c): Both internal wells + external cyan moat (imimposemin) -->
    <rect x="514" y="10" width="236" height="198" rx="6" fill="#ffffff" stroke="#176d67" stroke-width="1.4"/>
    <text x="632" y="29" font-size="11" font-weight="700" fill="#176d67">(c) 强加内部井(绿) + 外部护城河(青)</text>
    <text x="632" y="45" font-size="9.6" fill="#15803d">内外夹击，水坝精准锁在边缘山脊顶!</text>
    <!-- Water fills: cyan outside moats, green inside object -->
    <polygon points="528,86 588,86 574,152 544,182 528,182" fill="#a5f3fc" opacity="0.45"/>
    <polygon points="588,86 676,86 660,152 644,182 620,182 604,152" fill="#86efac" opacity="0.45"/>
    <polygon points="676,86 736,86 736,182 720,182 690,152" fill="#a5f3fc" opacity="0.45"/>
    <!-- Filled old wild pits shown faintly -->
    <path d="M 556,162 L 565,174 L 574,152 M 620,156 L 632,169 L 644,156" fill="none" stroke="#94a3b8" stroke-width="1.1" stroke-dasharray="2,2"/>
    <!-- Modified gradient terrain after imimposemin -->
    <path d="M 528,182 L 544,182 L 574,152 L 588,82 L 604,152 L 620,182 L 644,182 L 660,152 L 676,82 L 690,152 L 720,182 L 736,182" fill="none" stroke="#1e293b" stroke-width="2.2"/>
    <!-- Carved elevation-0 trenches -->
    <line x1="528" y1="182" x2="546" y2="182" stroke="#06b6d4" stroke-width="5"/>
    <line x1="620" y1="182" x2="644" y2="182" stroke="#16a34a" stroke-width="5"/>
    <line x1="718" y1="182" x2="736" y2="182" stroke="#06b6d4" stroke-width="5"/>
    <!-- Two precise dams right at the left & right gradient peaks! -->
    <line x1="588" y1="56" x2="588" y2="84" stroke="#dc2626" stroke-width="3"/>
    <line x1="676" y1="56" x2="676" y2="84" stroke="#dc2626" stroke-width="3"/>
    <text x="588" y="53" font-size="9" font-weight="700" fill="#dc2626">左边缘坝</text>
    <text x="676" y="53" font-size="9" font-weight="700" fill="#dc2626">右边缘坝</text>
    <text x="538" y="197" font-size="9.2" font-weight="700" fill="#0891b2">青沟(0)</text>
    <text x="632" y="197" font-size="9.2" font-weight="700" fill="#15803d">内部绿井(0)</text>
    <text x="724" y="197" font-size="9.2" font-weight="700" fill="#0891b2">青沟(0)</text>
  </g>
</svg>
<figcaption>极小值强加（<code>imimposemin</code>）的作用机理：(a) 原始梯度图布满野生低坑；(b) 若只设内部标记，两目标积水在背景中央相遇，无法贴合目标轮廓；(c) 将内部标记与外部青色分界线同时人工下挖为全图最低槽（并填平其余旧坑），内部目标水与外部背景水沿梯度山脊两侧对爬，精准在目标真实左、右边缘峰顶筑坝</figcaption>
</figure>
${disclosure('工程拓展：密集堆叠果蔬图像的标记控制分水岭完整流程复现',H`
<p data-block-id="b-ch10-2-pears-lead">当待分割目标表面带有密集斑点纹理且彼此层叠紧挨时（如下图 a 的堆叠梨果图像），直接对 Sobel 梯度（图 b）做分水岭会因表皮麻点产生上千块碎片。完整的工程标记控制流程分四步干净解决这一难题：① 先做<strong>基于形态学重建的开—闭运算</strong>抹平果皮表面细小麻点而保留果体球面亮顶（图 c）；② 提取重建图的区域极大值并略作腐蚀清理，得到每颗果体中央互不粘连的<strong>黄色内部标记</strong>；③ 对二值化后的背景距离变换求一次粗分水岭脊线，得到穿行在果体缝隙间、将各内部标记逐一隔开的<strong>青色外部标记护城河</strong>（图 d）；④ 将黄色内部标记与青色外部标记一并强加为 Sobel 梯度地形的最低出水槽运行分水岭，内、外部水流在每颗果体高梯度边缘处迎头相遇筑起<strong>橙色分水坝</strong>（图 e、f）：</p>
${cf('b-ch10-2-pears-fig','ch10-2-pears-marker-watershed','密集堆叠目标的标记控制分水岭六步完整复现：(a) 原始灰度图；(b) Sobel 梯度幅值图；(c) 开—闭形态学重建平滑内部麻点纹理；(d) 提取出的黄色内部标记井与青色外部背景护城河；(e) 内外水流在果体梯度山脊筑坝所得橙色目标轮廓；(f) 分离出的独立目标伪彩色叠加结果')}
`,'b-ch10-2-pears-disc')}

<h2 data-block-id="b-b2a4dfa660f2486d">使用分水岭切开粘连二值目标</h2>
<p data-block-id="b-b14b8ff2787944ae">客观而言，像上一小节那样直接依赖灰度梯度做分水岭分割，属于早期较为传统且脆弱的手段——面对光照起伏、复杂纹理或低对比度边界时往往需要繁琐地定制标记规则；在现代图像分析中，我们早已拥有颜色空间分割、有监督机器学习乃至深度学习语义分割网络（如 <a href="#supervised-sam-segmentation">10-2.6 节</a>的 U-Net 与 SAM），它们能够比纯梯度分水岭可靠得多地把前景目标与背景区分开，直接输出高质量的<strong>二值前景掩膜 <code>BW</code></strong>。然而，无论前端分割模型多么精准，只要画面里两枚细胞、两粒米或两颗药片在物理上彼此挨擦接触，二值掩膜里它们依然会连成同一个白色连通块（此时在二值图上求梯度也无济于事，因为两颗同为 <code>1</code> 的目标接触处内部根本没有梯度跳变！）。<strong>因此在实际工程与科研中，分水岭算法最核心、最不可替代的应用场景，正是作为已有二值掩膜的后处理工具，用来切分彼此粘连的目标个体</strong>（如下图所示的粘连圆盘原始二值图）。</p>
${cf('b-dd52add92ed44f63','C10-2-049-01','待切分的粘连圆盘原始二值掩膜 BW（对应下文交互实验的输入原图：多枚白色圆盘在边缘处彼此挨擦粘连，直接做连通分量标记会将整簇粘连圆盘误判为同一物体）')}
<p data-block-id="b-9b471c530d304336">既然输入已经是只有前景 <code>1</code> 和背景 <code>0</code>、内部一片平坦的二值图 <code>BW</code>，去哪里构造能让分水岭淹水筑坝的高低地形呢？关键桥梁是<strong>欧氏距离变换（Euclidean Distance Transform）</strong>。由于初学者极易混淆前景与背景的取反关系，不妨对照下图一步步看清标准库函数（以 MATLAB 的 <code>bwdist</code> 为例）的数值规则与地形构造过程：</p>
${cf('b-ch10-2-dt-detail-fig','ch10-2-distance-transform-detail','欧氏距离变换 bwdist 与负距离分水岭地形 −bwdist(~BW) 完整图解：(a)(b) 7×7 示例二值矩阵及 bwdist(BW) 数值结果（计算每个 0 像素到最近 1 像素的欧氏距离，所有 1 像素自身全为 0）；(c) 对粘连白圆盘直接求 bwdist(BW) 时圆盘内部全为 0 无法切分；(d)(e) 先将二值图取反 ~BW 再求距离 D = bwdist(~BW)，圆心处最亮、粘连窄颈处变暗；(f) 取负号 −D = −bwdist(~BW) 后的三维分水岭地形')}
<ol data-block-id="b-ch10-2-dt-steps">
  <li><strong>理解 <code>bwdist(BW)</code> 的基本定义（上图 a–b）</strong>：标准距离变换函数 <code>bwdist(BW)</code> 计算的是<strong>每一个背景像素（<code>0</code>）到离它最近的前景非零像素（<code>1</code>）的最小欧氏距离</strong>——凡是本身就为 <code>1</code> 的像素，距离直接记为红字 <code>0</code>；紧挨着 <code>1</code> 的上下左右 <code>0</code> 像素距离为 $1$，斜对角一步为 $\sqrt{1^2+1^2}=\sqrt{2}\approx 1.41$，往上两格为 $2$，马步一格为 $\sqrt{1^2+2^2}=\sqrt{5}\approx 2.24$。</li>
  <li><strong>为什么不能直接对白色粘连圆盘调 <code>bwdist(BW)</code>？（上图 c）</strong>：在我们的二值掩膜 <code>BW</code> 中，粘连圆盘是白色前景 <code>1</code>。若直接执行 <code>bwdist(BW)</code>，所有圆盘内部的距离值统统等于最低值 <code>0</code>（上图 c 一片漆黑），一放水所有粘连圆盘在 $0$ 水位瞬间连成一片，根本无法分开！</li>
  <li><strong>先取补集 <code>~BW</code>、再求距离、最后添负号 <code>-bwdist(~BW)</code>（上图 d–f）</strong>：先把二值图翻转取反得到补集 <code>~BW</code>（即 <code>1 - BW</code>，让圆盘变成 <code>0</code>、外部背景变成 <code>1</code>，见图 d），再调用 $D = \text{bwdist}(\sim\!\text{BW})$（Python SciPy 的 <code>distance_transform_edt(BW)</code> 已直接封装为求 <code>1</code> 到最近 <code>0</code> 的距离，结果与 $D$ 等价）。如此一来，圆盘内部每个像素算出的恰好是<strong>它到最近外部背景边界的距离</strong>（图 e）：越靠近每枚圆盘最厚实的几何中心数值越大（越亮），而在两盘轻轻接触的狭窄“颈部”处，由于离上下两侧凹进来的背景很近，距离明显回落。最后给距离图<strong>添上负号取反得到 $-D = -\text{bwdist}(\sim\!\text{BW})$</strong>（图 f）：外部背景停留在海拔 $0$ 的平坦高台，每枚圆盘中心凹陷为深邃的<strong>锥形谷底盆地</strong>，而两盘之间的狭窄粘连颈部则隆起为隔开两座深坑的<strong>鞍部山脊</strong>——粘连目标切分就此完美转化成了最标准的分水岭漫水筑坝问题！</li>
</ol>
${cf('b-2de69f9337b24f24','C10-2-054-01','在负距离变换地形 −bwdist(~BW) 上经极小值抑制与分水岭漫水筑坝后得到的粘连圆盘自动切分结果')}
<p data-block-id="b-2231f53c773449de">不过在真实的粘连圆盘二值图上，若直接拿原始负距离地形 $-D$ 去找局部极小值打洞出水，仍会遇到最后一处细节波折：由于离散圆盘边界存在像素级锯齿，或者目标形状略微偏扁，单枚圆盘底部往往会分裂出两三个邻近波动的局部极小浅坑（全图多达 153 处局部极小值！），导致同一枚圆盘被内部多股水流横腰切碎。工程上常用以下两种形态学方案来抹平谷底多余的波动极小值（对照下方一维剖面对比图）：</p>
<ul data-block-id="b-ch10-2-valley-two-ways">
  <li><strong>方案一：基于测地腐蚀重建的 H-minima 极小值抑制（按“纵向深度差 $h$”水平灌平浅坑）</strong>：利用第 9.6 节测地形态学的灰度推广（MATLAB 中对应 <code>imhmin(-D, h)</code> 或提取极小区域的 <code>imextendedmin(-D, h)</code>），将标记图像设为整体抬高 $h$ 的 $-D + h$、掩膜设为原始地形 $-D$ 执行测地腐蚀重建——好比在谷底注入一层高度门槛为 $h$ 的平顶水泥，<strong>即可把深度差不足 $h$ 的锯齿浅坑自动合并为单一谷底</strong>（无论两个相邻浅坑横向隔开多宽，只要中间小凸脊比谷底高出不足 $h$，就会被水平削平连成同一个平底极小区域）。</li>
  <li><strong>方案二：小半径灰度闭运算填谷（按“横向结构元宽度”从下方托底桥接窄坑）</strong>：利用第 9.7 节的灰度闭运算 $(-D) \bullet B_r$，相当于拿一个半径为 $r$ 的刚性圆球（一维剖面下为宽度 $w = 2r+1$ 的水平刚性托板）贴着地形曲线下表面滚过——凡是水平开口比结构元更窄的细碎锯齿坑，刚性球卡在两侧探不进去，窄坑便被直接托底填平；但若单枚扁圆盘底部两个波动浅坑的横向间距超过了结构元宽度，小半径闭运算就无法将其合并（若盲目加大半径 $r$，又会把两枚真实粘连圆盘之间的鞍部山脊一并垫高削弱）。</li>
</ul>
<figure data-block-id="b-ch10-2-hmin-vs-close-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 218" style="width:100%;max-width:728px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="H-minima 测地腐蚀与小半径灰度闭运算处理谷底邻近波动极小值的一维剖面对比图">
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif">
    <!-- Left: H-minima (depth threshold h) -->
    <rect x="12" y="10" width="350" height="196" rx="6" fill="#ffffff" stroke="#dce4de"/>
    <text x="187" y="29" text-anchor="middle" font-size="11.3" font-weight="700" fill="#176d67">(a) H-minima 测地腐蚀重建：按纵向深度差 h 水平灌平</text>
    <!-- Shaded filled shallow basin -->
    <polygon points="94,142 280,142 268,155 248,176 226,158 205,172 184,152 162,174 144,160 124,178 106,156" fill="#99f6e4" opacity="0.65"/>
    <!-- Original jagged valley -D(x) dashed -->
    <path d="M 34,56 L 94,142 L 106,156 L 124,178 L 144,160 L 162,174 L 184,152 L 205,172 L 226,158 L 248,176 L 268,155 L 280,142 L 340,56" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4,3"/>
    <!-- Reconstructed flat-bottom curve solid teal -->
    <path d="M 34,56 L 94,142 L 280,142 L 340,56" fill="none" stroke="#0f766e" stroke-width="2.7"/>
    <!-- Original 4 local minima red x marks -->
    <circle cx="124" cy="178" r="3.2" fill="#ef4444"/><circle cx="162" cy="174" r="3.2" fill="#ef4444"/>
    <circle cx="205" cy="172" r="3.2" fill="#ef4444"/><circle cx="248" cy="176" r="3.2" fill="#ef4444"/>
    <!-- Depth h double arrow -->
    <line x1="124" y1="142" x2="124" y2="178" stroke="#dc2626" stroke-width="1.6"/>
    <line x1="118" y1="142" x2="130" y2="142" stroke="#dc2626" stroke-width="1.5"/>
    <line x1="118" y1="178" x2="130" y2="178" stroke="#dc2626" stroke-width="1.5"/>
    <text x="86" y="165" text-anchor="end" font-size="10.2" font-weight="700" fill="#dc2626">深度门槛 h</text>
    <text x="187" y="135" text-anchor="middle" font-size="10" font-weight="700" fill="#0f766e">合并为唯一连通平底谷底（1 个出水口）</text>
    <text x="187" y="196" text-anchor="middle" font-size="9.6" fill="#475569">原谷底 4 个起伏不足 h 的极小坑（红点）不分宽窄全部抹平</text>

    <!-- Right: Grayscale Closing (-D) • B_r (spatial width w) -->
    <rect x="378" y="10" width="350" height="196" rx="6" fill="#ffffff" stroke="#dce4de"/>
    <text x="553" y="29" text-anchor="middle" font-size="11.3" font-weight="700" fill="#9c4c27">(b) 小半径灰度闭运算 (−D) ∙ Bᵣ：按横向结构元宽度托底</text>
    <!-- Narrow pits bridged on left & right, but wide middle hump remains split if wider than B_r! -->
    <polygon points="478,162 544,162 528,174 510,160 490,178" fill="#fed7aa" opacity="0.72"/>
    <polygon points="558,160 626,160 614,176 592,158 571,172" fill="#fed7aa" opacity="0.72"/>
    <!-- Original jagged valley -D(x) dashed -->
    <path d="M 400,56 L 460,142 L 472,156 L 490,178 L 510,160 L 528,174 L 550,146 L 571,172 L 592,158 L 614,176 L 634,155 L 646,142 L 706,56" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4,3"/>
    <!-- Closed curve solid orange-brown -->
    <path d="M 400,56 L 460,142 L 478,162 L 536,162 L 550,146 L 564,160 L 624,160 L 646,142 L 706,56" fill="none" stroke="#c2410c" stroke-width="2.6"/>
    <!-- Draw flat structuring element bar B_r probing from below -->
    <rect x="483" y="163" width="48" height="6" rx="2" fill="#ea580c" opacity="0.85"/>
    <text x="507" y="182" text-anchor="middle" font-size="9.3" font-weight="700" fill="#9a3412">结构元宽度 2r+1</text>
    <text x="550" y="137" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b91c1c">跨度超宽的中凸脊仍留两坑</text>
    <text x="553" y="196" text-anchor="middle" font-size="9.6" fill="#475569">窄于结构元的细齿被托平，但宽距离双浅坑仍取决于结构元尺寸</text>
  </g>
</svg>
<figcaption>抑制负距离谷底邻近波动极小值的两种形态学方案一维对比：(a) H-minima 测地腐蚀按纵向深度差门限 $h$ 将浅起伏统一削成单一水平谷底；(b) 小半径灰度闭运算相当于用宽度固定的结构元从曲线下方托底滚过，主要桥接横向窄缝</figcaption>
</figure>
<p data-block-id="b-ch10-2-ws-lab-lead">在下方实验中切换对比上述两种谷底预处理方案并调节抑制档位，观察全图多余极小值如何被合并消除：</p>
${lab('watershed-process-lab','使用测地腐蚀合并多余极小值','对比 0 档（未抑制浅坑，全图 153 处极小值导致圆盘被切碎）与 H-minima 测地腐蚀（或灰度闭运算）合并多余极小值后的切分效果，右侧同步展示选中金框子区的三维负距离盆地与出水口。')}
${codeExample('b-second-watershed-core', {
  kind: 'library',
  title: '负距离变换 + 标记控制切分粘连二值目标',
  matlab: {
    filename: 'watershed_demo.m',
    key: H`D = bwdist(~BW);                       % 前景像素到最近背景的欧氏距离
markers = imextendedmin(-D, 1) & BW;   % 抑制浅极小值，提取稳健中心标记
terrain = imimposemin(-D, markers | ~BW);
L = watershed(terrain);
separated = BW; separated(L == 0) = false; % 沿分水岭脊线 L==0 切开粘连块`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
D = bwdist(~BW);
markers = imextendedmin(-D, 1) & BW;
terrain = imimposemin(-D, markers | ~BW);
L = watershed(terrain);
separated = BW; separated(L == 0) = false;
subplot(1, 3, 1); imshow(D, []);        title('欧氏距离变换 D');
subplot(1, 3, 2); imshow(markers);      title('内部中心标记');
subplot(1, 3, 3); imshow(separated);    title('分水岭切分结果');`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}
`));

cp('10-2','3','region-growing','区域生长与分裂合并','种子区域生长 · 相似性谓词与渐变泄漏 · 四叉树分裂与相邻合并',reading(H`
<p data-block-id="ch10-6-hook">第 10-2.1 节的阈值分割只管每个像素自己的灰度，完全不问空间上连不连通——假如照片里摄影师大衣的深灰色与远处阴影墙根的灰色一模一样，全局阈值会把它们统统归为一类；但如果我们只想提取<strong>摄影师身上这件大衣</strong>呢？这就需要把<strong>灰度相似性</strong>与<strong>空间邻接性</strong>直接绑定进区域构造过程，由此引出本节一“自底向上”、一“自顶向下”的两种经典区域分割算法：<strong>区域生长（Region Growing）</strong>与<strong>区域分裂合并（Region Splitting and Merging）</strong>。</p>

<h2 data-block-id="ch10-6-growing">自底向上：种子区域生长与三种相似性准则</h2>
<p data-block-id="b-2a7ec4cad8eb4c10"><strong>区域生长</strong>从人工指定或自动检出的一组<strong>种子点（Seeds）</strong>出发，每一轮检查当前区域四周紧邻的 4-邻域或 8-邻域候选像素：只要候选邻居满足预设的<strong>相似性谓词 $Q$</strong>，就将其吸纳进当前区域，如此向外扩张直到四周再无符合条件的邻居为止。</p>
<p data-block-id="b-9e2dbe654e124b28">设计区域生长时，相似性谓词 $Q$ 的写法直接决定了生长边界会不会“泄漏”：</p>
<ul data-block-id="ch10-6-predicates">
  <li><strong>与固定种子灰度比较 $|f(p) - f(p_0)| \le T$</strong>：所有允许进入的候选像素集合 $M$ 在生长前就已经固定，区域生长在数学上完全等价于第 9.4 节“以种子 $p_0$ 为标记、在允许掩膜 $M$ 内做连通分量形态学重建”：
  ${formula('b-796064d224284b62',H`M = \{p : |f(p) - f(p_0)| \le T\},\qquad R = \operatorname{Recon}_M(\{p_0\})`)}
  哪怕远处另一块区域灰度与 $p_0$ 完全相同，只要中间隔着一条灰度超出容差的隔离带，生长就绝不会跳过去。</li>
  <li><strong>与当前已生长区域的动态均值 $\bar{f}_R$ 比较 $|f(p) - \bar{f}_R| \le T$</strong>：每吸纳一批新像素就更新区域均值，能适应轻微的照明渐变，但生长结果与像素访问次序有关。</li>
  <li><strong>仅比较相邻两像素之差 $|f(p) - f(q)| \le T$（需警惕渐变泄漏！）</strong>：设想一条平缓过渡的灰度链 <code>[10, 12, 14, 16, ..., 200]</code>，相邻两像素每一步只差 $2$，若容差设为 $T = 2$，只看相邻差的生长就会像温水煮青蛙一样顺着缓坡一路泄漏到亮区！</li>
</ul>
<p data-block-id="ch10-6-lab1-lead">在下方摄影师图像的 4-邻接生长实验中点击原图任意位置选定起始种子（如天空渐变区或大衣边缘），点击运行按钮同屏动态对比上述三种相似性准则的生长扩张过程：</p>
${lab('region-lab','三种相似性准则下的区域生长法','在原图上点击选取起始种子点并点击“▶ 运行动态生长”（或调节灰度差阈值 T），同屏观察相对固定种子、相对当前区域均值与相对相邻像素三种准则的动态生长差异及渐变泄漏现象。')}
${disclosure('日常修图与绘画软件中的区域生长：魔棒选区与油漆桶填充',H`<p data-block-id="b-ch10-2-magicwand-p1">区域生长并不是停留在课本里的抽象算法，几乎每一款日常修图与数字绘画软件（如 <strong>Adobe Photoshop、GIMP、Windows 画图、Procreate</strong> 等）都有两个家喻户晓的高频工具直接建立在它的原理之上：</p><ul data-block-id="b-ch10-2-magicwand-list"><li><strong>魔棒工具（Magic Wand Tool）与“连续”开关</strong>：用魔棒在照片某处点一下，点击位置就是起始种子 $p_0$，工具栏上的<strong>“容差（Tolerance）”</strong>滑块就是颜色/灰度差阈值 $T$。当<strong>勾选“连续（Contiguous）”</strong>时，魔棒执行的正是从种子点出发的连通区域生长——例如点一下人物身后的蓝天，只会选中与点击处连通的这片天空，而不会误选人物衣服上同为蓝色的图案；一旦<strong>取消勾选“连续”</strong>，空间连通约束被撤除，魔棒便退化为在全图范围内筛选满足 $|f(p)-f(p_0)|\le T$ 像素的全局颜色区间阈值分割。</li><li><strong>油漆桶工具（Paint Bucket / Flood Fill 漫水填充）</strong>：在给线稿上色或为截图换底色时，点击封闭区域内部即可一键填满颜料，底层同样是基于队列广度优先搜索的 4-邻接或 8-邻接区域生长。画过线稿的读者一定遇到过这样的苦恼：只要黑色轮廓线留有一两像素的微小未闭合缺口，或者容差设得偏大漫过了边缘抗锯齿灰边，颜料就会像本节准则三的“边界泄漏”一样瞬间漫灌到整张画布！</li></ul>`,'b-ch10-2-magicwand-disc')}

<h2 data-block-id="b-cde7cdf0a52044a2">自顶向下再聚合：四叉树区域分裂与合并</h2>
<p data-block-id="b-3be600ced8d14d20">当我们事先并不知道该把种子点在哪里时，可以反过来从整幅图像 $R$ 出发，采用<strong>区域分裂与合并（Split and Merge）</strong>。先选定一个衡量区域内部是否均匀的逻辑谓词 $Q(R_i)$（例如“块内像素标准差 $\sigma(R_i) \le \sigma_{\max}$ 且均值处于目标范围”），整个算法分两步配合完成：</p>
<ol data-block-id="ch10-6-split-merge-steps">
  <li><strong>四叉树递归分裂（Splitting）</strong>：若当前方形区域 $R_i$ 不满足均匀性谓词（$Q(R_i) = \text{false}$），就将其一分为四切成四个象限子块，并对不均匀的子块继续递归四等分，形成一棵<strong>四叉树（Quadtree）</strong>，直到每个叶节点要么已经均匀，要么达到最小允许块尺寸。</li>
  <li><strong>相邻同质块合并（Merging）</strong>：纯靠方形网格切分，同一个大背景或大目标必然被四叉树硬生生切碎成许多大小不一的相邻方块。因此必须补充合并步骤：对任意两个空间相邻的叶区域 $R_j$ 与 $R_k$，<strong>检查它们合并后的并集是否仍满足均匀性谓词 $Q(R_j \cup R_k) = \text{true}$</strong>——若满足则合为一体，反复执行直到没有任何相邻对还能合并。</li>
</ol>
${cf('b-f076ae8fc75340ee','C10-2-068-07','图像象限递归划分及其对应的四叉树（Quadtree）节点结构')}
<p data-block-id="b-00db89ec62ac43ed">注意合并检验必须针对<strong>并集 $R_j \cup R_k$</strong> 计算统计量，绝不能写成“$Q(R_j)$ 为真且 $Q(R_k)$ 为真就合并”——一块纯黑区域（灰度全 $0$，方差为 $0$）和一块纯白区域（灰度全 $255$，方差也为 $0$）各自都均匀到了极致，但把它们拼在一起后并集方差巨大，显然属于两个截然不同的物体！在下方实验中调节最大分裂层数与允许标准差，在原图叠加的红色区域边框上对比四叉树方块切分与同质块合并后的边界变化：</p>
${lab('split-merge-lab','四叉树分裂与相邻区域合并','调节最大分裂层数与允许区域标准差，在灰度原图叠加的红色区域边框上直观对比纯四叉树方形叶区域与联合方差检验合并后的连通区域。')}
${codeExample('b-second-grow-core', {
  kind: 'library',
  title: '基于形态学重建实现固定种子区域生长',
  matlab: {
    filename: 'grow_demo.m',
    key: H`row = round(size(I, 1) / 2); col = round(size(I, 2) / 2);
mask = abs(I - I(row, col)) <= 0.10;   % 满足灰度容差的候选掩膜 M
marker = false(size(I));
marker(row, col) = true;               % 单点种子标记
region = imreconstruct(marker, mask, 8); % 8-邻接连通生长`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
row = round(size(I, 1) / 2); col = round(size(I, 2) / 2);
mask = abs(I - I(row, col)) <= 0.10;
marker = false(size(I)); marker(row, col) = true;
region = imreconstruct(marker, mask, 8);
imshowpair(mask, region, 'montage'); % 左：全图灰度相似像素；右：种子连通生长区域`,
    env: '代码需要 Image Processing Toolbox。'
  },
  python: {
    filename: 'grow_demo.py',
    env: '依赖 numpy, pillow, scikit-image, matplotlib：pip install numpy pillow scikit-image matplotlib',
    key: H`from skimage.morphology import reconstruction
mask = np.abs(I - I[row, col]) <= 0.10              # 满足灰度容差的候选掩膜 M
seed = np.zeros_like(I, dtype=float); seed[row, col] = 1.0
region = reconstruction(seed, mask.astype(float), method='dilation') > 0.5`,
    full: H`import numpy as np
from skimage import data
from skimage.morphology import reconstruction
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

I = data.camera().astype(float) / 255.0
row, col = 160, 110                                 # 选取摄影师大衣内部一点作为种子
mask = np.abs(I - I[row, col]) <= 0.10
seed = np.zeros_like(I); seed[row, col] = 1.0
region = reconstruction(seed, mask.astype(float), method='dilation') > 0.5

fig, axes = plt.subplots(1, 3, figsize=(10.5, 3.6))
axes[0].imshow(I, cmap='gray'); axes[0].plot(col, row, 'r+', ms=10); axes[0].set_title('原图与种子点')
axes[1].imshow(mask, cmap='gray');   axes[1].set_title('全图满足灰度容差掩膜 M')
axes[2].imshow(region, cmap='gray'); axes[2].set_title('种子 8-连通生长区域 R')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}
`));

cp('10-2','4','clustering-segmentation','基于聚类的分割 *','颜色空间 K-means 聚类 · 五维局部聚类 SLIC 超像素 · 无参数密度峰值聚类 MeanShift',reading(H`
<p data-block-id="b-ch10-8-hook">第 10-2.1 节的阈值分割在一维灰度轴上切一刀，适合明暗反差鲜明的单通道图像；而面对色彩缤纷、纹理丰富的自然彩色照片，单个像素往往拥有三个颜色分量 $(R, G, B)$ 或 $(L^*, a^*, b^*)$，甚至还可以连同它的二维空间坐标 $(x, y)$ 一起组成多维特征向量 $\mathbf{z}_i \in \mathbb{R}^d$。<strong>基于聚类的分割（Clustering-Based Segmentation）</strong>正是把整幅图像看作 $d$ 维特征空间里的一团散点云，用无监督机器学习中的“物以类聚”准则自动把相似像素归为同一区域。下面我们沿着<strong>“全局颜色 K-means $\to$ 融合空间局部约束的 SLIC 超像素 $\to$ 免预设类别数的 MeanShift 均值漂移”</strong>三步递进，看清每一代算法解决的核心痛点。</p>

<h2 data-block-id="b-ch10-8-kmeans-h2">1. 颜色空间的 K-means 聚类分割：迭代最近质心与空间碎片瓶颈</h2>
<p data-block-id="b-ch10-8-kmeans-p1">最基础的聚类分割方法是 <strong>K 均值聚类（K-means Clustering）</strong>：预先给定希望划分的区域类别数 $K$，在三维颜色空间（如 RGB 或感知均匀的 CIELAB）中初始化 $K$ 个聚类中心 $\boldsymbol{\mu}_1, \boldsymbol{\mu}_2, \ldots, \boldsymbol{\mu}_K$，随后反复交替执行极简的“两步迭代”直至簇中心不再变化：</p>
<ol data-block-id="b-ch10-8-kmeans-steps">
  <li><strong>最近质心归属（Assignment）</strong>：对图像中每一个像素的特征向量 $\mathbf{z}_i$，计算它到 $K$ 个中心的欧氏距离，将其归入距离最近的那一簇 $C_k$；</li>
  <li><strong>簇内均值更新（Update）</strong>：对每一簇 $C_k$，重新计算该簇名下所有像素特征的算术平均值，作为下一轮的新聚类中心 $\boldsymbol{\mu}_k = \frac{1}{|C_k|}\sum_{\mathbf{z}_i \in C_k}\mathbf{z}_i$。</li>
</ol>
${formula('b-ch10-8-kmeans-obj',H`\min_{\{C_k,\boldsymbol{\mu}_k\}_{k=1}^K}\; J = \sum_{k=1}^{K}\sum_{\mathbf{z}_i \in C_k} \bigl\|\mathbf{z}_i - \boldsymbol{\mu}_k\bigr\|_2^2`)}
<p data-block-id="b-ch10-8-kmeans-lab-lead">把彩色图像中抽样出的像素点按其 $(R, G, B)$ 取值标在三维颜色立方体中，固定聚类数 $K = 5$ 与初始中心位置，在下方交互图中播放或逐步推进迭代过程，观察 5 个聚类中心如何在三维颜色空间中一步步滑向各自颜色团块的重心，并同步刷新右侧的二维聚类分割图像：</p>
${lab('kmeans-rgb-3d-lab','三维 RGB 空间的动态 K-means 聚类迭代（K = 5）','左侧三维 RGB 颜色立方体展示抽样像素点云与 K = 5 个聚类中心从固定初始位置逐步迁移的轨迹（可拖拽旋转视角），右侧同步展示当前迭代步下的图像颜色聚类分割结果。')}
<p data-block-id="b-ch10-8-kmeans-flaw">然而，直接把纯颜色空间的全局 K-means 用于自然照片（见下图 a 左上角，$K=6$）会暴露出两处明显短板：第一，由于<strong>完全忽略了像素的空间位置 $(x, y)$</strong>，画面不同角落里颜色碰巧接近的像素（如右侧树影与下方暗部花叶）会被统统划进同一簇，散落成大量互不连通的细碎孤岛；第二，每轮迭代都要让全图所有像素与全部 $K$ 个中心比距离，当想要划分几百个局部小区域时计算开销急剧膨胀。</p>
${cf('b-ch10-slic-fig','ch10-2-slic-split-compare','圣托里尼教堂实拍图像上纯颜色 K-means 与不同参数 SLIC 超像素的对角拼接对比：(a) 左上纯颜色全局 K-means (K=6) 散落不连通碎块 vs. 右下 SLIC 超像素均值；(b) 左上粗粒度（约 70 块）vs. 右下细粒度（约 420 块）；(c) 左上小空间权重 λ（紧贴花叶边缘灵活变形）vs. 右下大空间权重 λ（规整蜂窝方格）')}

<h2 data-block-id="b-ch10-superpixel-heading">2. 引入空间位置约束的局部聚类：SLIC 超像素</h2>
<p data-block-id="b-ch10-slic-explain">怎样既延续 K-means 简洁直观的迭代框架，又克服纯颜色聚类“空间碎裂不连通”的缺陷？Achanta 等人（2012）提出的 <strong>SLIC（Simple Linear Iterative Clustering，简单线性迭代聚类）超像素算法</strong>给出了非常优雅的回答——从本质上讲，<strong>SLIC 就等价于改用感知均匀的 CIELAB 颜色空间，并在 K-means 距离度量中一并加上像素的二维空间位置距离</strong>。</p>
<p data-block-id="b-ch10-8-slic-points">具体而言，SLIC 将图像中的每个像素表示为“三维感知颜色 + 二维空间位置”组成的五维特征向量 $\mathbf{z}_i = [L_i^*,\,a_i^*,\,b_i^*,\,x_i,\,y_i]^T$（其中 $(L^*, a^*, b^*)$ 为第 <a href="#hsv">6.2 节</a>介绍的 CIELAB 颜色坐标，其欧氏距离与人眼主观色差高度一致），并在颜色差异 $d_{\mathrm{lab}}$ 与像素空间距离 $d_{xy}$ 之间引入空间权重 $\lambda \ge 0$ 构造联合距离：</p>
${formula('b-ch10-slic-eq',H`D = \sqrt{d_{\mathrm{lab}}^2 + \lambda\, d_{xy}^2},\qquad d_{\mathrm{lab}} = \sqrt{(L_i^*-L_k^*)^2 + (a_i^*-a_k^*)^2 + (b_i^*-b_k^*)^2},\quad d_{xy} = \sqrt{(x_i-x_k)^2 + (y_i-y_k)^2}`)}
<p data-block-id="b-ch10-8-slic-m-role">式中权重 $\lambda$ 直接控制着“颜色边缘贴合度”与“空间形状规整度”的平衡（对照上图 c）：<strong>$\lambda$ 越大，空间距离惩罚越重，生成的超像素形状越方正规整；$\lambda$ 越小，则越灵活地变形以贴合复杂的花瓣与穹顶颜色边缘</strong>。在下方交互实验中拖动两个离散滑块切换不同的超像素数量档位与空间权重 $\lambda$，直观观察超像素网格边界与区域均值着色的变化：</p>
${lab('slic-params-lab','不同超像素粒度与空间权重 λ 下的 SLIC 超像素分割','拖动离散档位滑块调节目标超像素数量（4 档）与空间位置权重 λ（4 档），同步对照左图超像素边界网格与右图超像素区域均值图像在细节保留和网格规整度上的权衡。')}
${disclosure('SLIC 的效率优化：规则网格初始化与局部 2S×2S 搜索',H`<p data-block-id="b-ch10-8-slic-opt-p1">如果要生成 $K = 500$ 个超像素，照搬普通全局 K-means 每轮需要计算 $500 \times N$ 次五维距离，速度会非常缓慢。SLIC 针对图像空间分布的特殊性设计了两项精巧的效率优化：</p><ul data-block-id="b-ch10-8-slic-opt-ul"><li><strong>规则网格初始化 + $3\times 3$ 最低梯度微调</strong>：不再随机撒点，而是按步长 $S = \sqrt{N/K}$ 在图像平面上均匀布设 $K$ 个初始聚类中心，避免了随机初始化造成的种子扎堆或大片留白；紧接着将每个初始种子移动到其周围 $3\times 3$ 邻域内梯度幅值最小的像素处，防止种子恰好落在物体边缘或孤立噪点上。</li><li><strong>局部 $2S \times 2S$ 窗口搜索将复杂度从 $O(KN)$ 降至 $O(N)$</strong>：既然单个超像素的平均宽高只有 $S \times S$，归属于某个种子的像素在空间上绝不可能跑到远离它几倍 $S$ 的地方。因此 SLIC 规定<strong>每个聚类中心每轮只在自身周围 $2S \times 2S$ 的局部方形邻域内搜索候选像素</strong>——这意味着全图每个像素每轮最多只需与周围约 $4$ 个种子计算五维距离，使单轮总计算复杂度从 $O(KN)$ 直接降为<strong>与超像素数目 $K$ 无关的 $O(N)$ 严格线性复杂度</strong>，通常迭代 $10$ 轮以内即可快速收敛。</li></ul>`,'b-ch10-8-slic-opt-disc')}
${codeExample('b-ch10-slic-code', {
  kind: 'library',
  title: '调用标准库生成 K-means 颜色分割与 SLIC 超像素网格',
  matlab: {
    filename: 'kmeans_and_slic_demo.m',
    env: '需要 Image Processing Toolbox（提供 imsegkmeans、superpixels 与 boundarymask）。',
    key: H`L_km = imsegkmeans(I, 5);                    % 颜色空间 K-means 聚类分割 (K=5)
[L_slic, N] = superpixels(I, 200, 'Compactness', 15); % 生成约 200 个 SLIC 超像素
BW = boundarymask(L_slic);
imshow(imoverlay(I, BW, 'yellow'));`,
    full: H`clear; close all;
I = imread('peppers.png');

% 1. 颜色空间 K-means 分割 (K = 5)
L_km = imsegkmeans(I, 5);
rgb_km = label2rgb(L_km, 'jet', 'k', 'shuffle');

% 2. 五维局部聚类 SLIC 超像素 (K ≈ 200)
[L_slic, N] = superpixels(I, 200, 'Compactness', 15);
BW = boundarymask(L_slic);
J = zeros(size(I), 'like', I);
idx = label2idx(L_slic);
for k = 1:N
    for c = 1:3
        ch = I(:,:,c); out = J(:,:,c);
        out(idx{k}) = mean(ch(idx{k}));
        J(:,:,c) = out;
    end
end

subplot(1, 3, 1); imshow(rgb_km);                   title('颜色 K-means (K=5)');
subplot(1, 3, 2); imshow(imoverlay(I, BW, 'yellow')); title('SLIC 超像素网格边界');
subplot(1, 3, 3); imshow(J);                        title('SLIC 超像素均值着色');`
  },
  python: {
    filename: 'kmeans_and_slic_demo.py',
    env: '依赖 numpy, pillow, scipy, scikit-image, matplotlib：pip install numpy pillow scipy scikit-image matplotlib',
    key: H`from scipy.cluster.vq import kmeans2
from skimage.segmentation import slic, mark_boundaries
centers, km_lbl = kmeans2(img.reshape(-1, 3), 5, minit='++')         # 颜色 K-means (K=5)
slic_lbl = slic(img, n_segments=200, compactness=15.0, start_label=1) # 五维 SLIC 超像素`,
    full: H`import numpy as np
from scipy.cluster.vq import kmeans2
from skimage import data
from skimage.segmentation import slic, mark_boundaries
from skimage.color import label2rgb
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = data.coffee().astype(float) / 255.0
H_im, W_im, _ = img.shape

# 1. 三维颜色空间 K-means (K = 5)
centers, km_lbl = kmeans2(img.reshape(-1, 3), 5, minit='++', seed=0)
km_img = centers[km_lbl].reshape(H_im, W_im, 3)

# 2. 五维局部聚类 SLIC 超像素
slic_lbl = slic(img, n_segments=200, compactness=15.0, start_label=1)
mesh = mark_boundaries(img, slic_lbl, color=(1, 0.95, 0.3))
mean_img = label2rgb(slic_lbl, img, kind='avg')

fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.8))
axes[0].imshow(km_img);   axes[0].set_title('颜色空间 K-means (K=5)')
axes[1].imshow(mesh);     axes[1].set_title('SLIC 超像素网格边界')
axes[2].imshow(mean_img); axes[2].set_title('SLIC 超像素区域均值')
for ax in axes: ax.axis('off')
plt.tight_layout(); plt.show()`
  }
})}

<h2 data-block-id="b-ch10-8-ms-h2">3. 基于均值漂移的聚类</h2>
<p data-block-id="b-ch10-8-ms-p1">尽管 SLIC 解决了空间紧致性和速度问题，但 K-means 家族始终留着两个先天假设：<strong>必须由人工预先指定聚成几类（$K$ 值）</strong>，而且倾向于把特征空间切成球形或等尺寸团块——面对一张陌生的自然场景照片，我们事先怎么知道画面里究竟有 $3$ 种物体还是 $9$ 种物体呢？</p>
<p data-block-id="b-ch10-8-ms-p2">Fukunaga 与 Hostetler（1975）提出、Comaniciu 与 Meer（2002）成功引入图像分割的 <strong>MeanShift（均值漂移）算法</strong>，用一种极其符合直觉的<strong>“无参数核密度爬山（Mode-Seeking）”</strong>机制彻底摆脱了对预设 $K$ 的依赖。不妨想象自己蒙着眼睛站在特征空间的山坡上想找山顶（样本分布最密集的峰值中心）：</p>
<ol data-block-id="b-ch10-8-ms-steps">
  <li><strong>画邻域球算重心</strong>：以当前特征点 $\mathbf{z}$ 为中心，画一个带宽半径为 $h$ 的超球窗口（图像分割中常对空间坐标 $(x,y)$ 设空间带宽 $h_s$、对颜色 $(L^*,a^*,b^*)$ 设颜色带宽 $h_r$），算出窗口内所有样本点的<strong>加权平均质心 $\mathbf{m}(\mathbf{z})$</strong>；</li>
  <li><strong>顺着均值漂移向量爬坡</strong>：窗口内哪一侧的样本点更稠密，平均质心 $\mathbf{m}(\mathbf{z})$ 就自然偏向哪一侧！从当前位置指向平均质心的位移向量 $\Delta\mathbf{z} = \mathbf{m}(\mathbf{z}) - \mathbf{z}$ 称为<strong>均值漂移向量（Mean Shift Vector）</strong>——数学上可以证明，它严格指向局部核密度估计（KDE）的<strong>梯度上升方向</strong>：
  ${formula('b-ch10-8-ms-eq',H`\mathbf{m}(\mathbf{z}) = \frac{\sum_{i \in \mathcal{N}_h(\mathbf{z})} K\!\left(\frac{\|\mathbf{z}_i - \mathbf{z}\|^2}{h^2}\right)\mathbf{z}_i}{\sum_{i \in \mathcal{N}_h(\mathbf{z})} K\!\left(\frac{\|\mathbf{z}_i - \mathbf{z}\|^2}{h^2}\right)},\qquad \Delta\mathbf{z} = \mathbf{m}(\mathbf{z}) - \mathbf{z}`)}</li>
  <li><strong>汇入同一峰顶即归为一类</strong>：令当前点跳到新重心 $\mathbf{z} \leftarrow \mathbf{m}(\mathbf{z})$，反复迭代直至步长 $\|\Delta\mathbf{z}\| \lt \varepsilon$ 登顶局部密度最高峰。在下方动态实验中点击播放均值漂移过程，同步对照左侧二维特征平面的窗口质心漂移轨迹与右侧三维核密度地形图上各样本点的梯度上升方向；再观察更下方将这一过程用于真实彩色照片 $(L^*, a^*, b^*, x, y)$ 五维空间所得的分割效果：</li>
</ol>
${lab('meanshift-3d-kde-lab','MeanShift 动态均值漂移爬山与三维核密度地形梯度','播放或逐步推进漂移步数 t（亦可调节核带宽 h 或点击样本点查看其邻域窗口）：左图动态展示各样本点沿局部质心漂移向量汇聚至密度峰顶的过程，右图同步展示三维核密度地形曲面及每个样本点沿山坡爬升的梯度方向箭头。')}
${cf('b-ch10-8-ms-fig','ch10-8-meanshift-seg','MeanShift 均值漂移无参数密度峰值聚类分割：(a) 二维特征空间中各样本点沿局部窗口质心向量迭代爬上各自的密度峰顶（自动涌现 3 个自然簇，无需预设 K）；(b)(c) 在真实咖啡杯照片的 (L*, a*, b*, x, y) 联合空间执行均值漂移聚类分割的结果')}
<p data-block-id="b-ch10-8-ms-summary">对比上图 (c) 与前面的 K-means / SLIC 可以一目了然地看出三者的定位差异：<strong>MeanShift 不需要预设类别数 $K$</strong>（仅由物理意义明确的平滑尺度带宽 $(h_s, h_r)$ 控制分割粗细），能贴合任意不规则形状的大片背景桌面与高光瓷杯，但由于每个像素都要独立迭代寻找密度峰顶，在大图上计算开销高于 $O(N)$ 的 SLIC。此外，“向局部加权质心迭代漂移爬山”这一核心机制，还将在第 <a href="#meanshift-tracking">11-4.2 节</a>直接用于连续视频帧中的快速目标匹配与跟踪。</p>
${codeExample('b-ch10-8-ms-code', {
  kind: 'library',
  title: '在五维（颜色 + 空间坐标）特征空间执行 MeanShift 聚类图像分割',
  matlab: {
    filename: 'meanshift_seg_demo.m',
    env: '纯基础 MATLAB + Image Processing Toolbox 即可直接运行（演示五维特征空间 MeanShift 峰值爬山聚类）。',
    key: H`% 将彩色图像缩放并转为 [L*/hr, a*/hr, b*/hr, x/hs, y/hs] 归一化五维特征 Z (N×5)
% 对每个点迭代更新窗口均值 m = mean(Z(dist2 < 1, :), 1) 直至收敛，再合并相近峰顶
inWin = sum((Z - z).^2, 2) <= 1.0;           % 带宽归一化后的单位超球邻域
z_new = mean(Z(inWin, :), 1);                % 均值漂移一步更新至窗口质心`,
    full: H`clear; close all;
I = imresize(imread('peppers.png'), [90, 120]);
lab = rgb2lab(I);
[H_im, W_im, ~] = size(I);
[X, Y] = meshgrid(1:W_im, 1:H_im);

hs = 18; hr = 14;                            % 空间带宽 hs 与 CIELAB 颜色带宽 hr
Z = [reshape(lab(:,:,1)/hr, [], 1), reshape(lab(:,:,2)/hr, [], 1), ...
     reshape(lab(:,:,3)/hr, [], 1), X(:)/hs, Y(:)/hs];

N = size(Z, 1);
modes = Z;
for i = 1:N
    z = Z(i, :);
    for it = 1:15
        d2 = sum((Z - z).^2, 2);
        zn = mean(Z(d2 <= 1.0, :), 1);
        if norm(zn - z) < 1e-2, z = zn; break; end
        z = zn;
    end
    modes(i, :) = z;
end

% 合并距离小于 0.5 的收敛峰顶并赋予簇均值颜色
labels = zeros(N, 1); centers = [];
for i = 1:N
    if isempty(centers)
        centers = modes(i, :); labels(i) = 1;
    else
        [dmin, idx] = min(vecnorm(centers - modes(i, :), 2, 2));
        if dmin < 0.5, labels(i) = idx;
        else, centers(end+1, :) = modes(i, :); labels(i) = size(centers, 1); end %#ok<SAGROW>
    end
end
seg = zeros(size(I), 'like', I);
for k = 1:size(centers, 1)
    m = (labels == k);
    for c = 1:3
        ch = I(:,:,c); out = seg(:,:,c); out(m) = mean(ch(m)); seg(:,:,c) = out;
    end
end
subplot(1, 2, 1); imshow(I);   title('输入彩色原图');
subplot(1, 2, 2); imshow(seg); title(sprintf('MeanShift 分割 (自动聚为 %d 区)', size(centers, 1)));`
  },
  python: {
    filename: 'meanshift_seg_demo.py',
    env: '依赖 numpy, scikit-image, scikit-learn, matplotlib（OpenCV 亦提供 cv2.pyrMeanShiftFiltering）：pip install numpy scikit-image scikit-learn matplotlib',
    key: H`from sklearn.cluster import MeanShift
# 拼接归一化五维特征 [L*/hr, a*/hr, b*/hr, x/hs, y/hs]，以单位带宽执行 MeanShift 密度峰值聚类
Z = np.column_stack([lab.reshape(-1, 3) / hr, xx.ravel() / hs, yy.ravel() / hs])
labels = MeanShift(bandwidth=1.0, bin_seeding=True).fit_predict(Z)`,
    full: H`import numpy as np
from skimage import data, color, transform
from skimage.segmentation import mark_boundaries
from skimage.color import label2rgb
from sklearn.cluster import MeanShift
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img = transform.resize(data.coffee(), (120, 160), anti_aliasing=True)
lab = color.rgb2lab(img)
H_im, W_im, _ = img.shape
yy, xx = np.mgrid[0:H_im, 0:W_im]

hs, hr = 22.0, 15.0  # 空间带宽 hs 与颜色带宽 hr
Z = np.column_stack([lab.reshape(-1, 3) / hr, xx.ravel() / hs, yy.ravel() / hs])

ms = MeanShift(bandwidth=1.0, bin_seeding=True)
labels = ms.fit_predict(Z).reshape(H_im, W_im)
seg_mean = label2rgb(labels, img, kind='avg')
seg_vis = mark_boundaries(seg_mean, labels, color=(0.15, 0.15, 0.15))

fig, axes = plt.subplots(1, 2, figsize=(8.8, 3.6))
axes[0].imshow(img);     axes[0].set_title('输入彩色原图'); axes[0].axis('off')
axes[1].imshow(seg_vis); axes[1].set_title(f'MeanShift 自动聚为 {labels.max()+1} 个区域'); axes[1].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch10-8-review')}
${quiz('ch10-8-cluster-quiz','对比 K-means、SLIC 超像素与 MeanShift 三种基于聚类的图像分割方法，下列说法正确的是：',['SLIC 超像素在每一轮迭代中都需要计算每个像素与全部 K 个种子中心的距离，时间复杂度为 O(KN)','MeanShift 属于无参数核密度峰值爬山聚类，只需设定空间/颜色核带宽 h，无需像 K-means 那样预先指定聚类类别数 K','纯颜色空间的全局 K-means 能够自动保证每个聚类簇在二维图像平面上都是单一连通区域'],1,'SLIC 将每个种子的搜索范围限制在 2S×2S 局部窗口内，使复杂度降为 O(N)；纯颜色 K-means 忽略了 (x,y) 空间坐标，容易产生散落孤岛；MeanShift 沿着局部样本加权质心向量爬上密度峰顶，由数据密度自然涌现簇数而无需预设 K。')}
`));

cp('10-2','5','graph-segmentation','基于图（Graph）的分割 *','像素带权 s-t 图构造 · 区域项与边界平滑项能量 · 最大流—最小割定理 · 交互 Graph Cut 与单框 GrabCut',reading(H`
<p data-block-id="b-ch10-9-hook">回顾前面的区域生长和局部边缘检测，它们都有一个共同局限：每一步只看局部邻居，缺乏“纵观全局”的统筹能力——阈值或容差稍紧就漏掉前景暗部，稍松又会从一处弱边界缺口成片泄漏到背景里。试想，在 Office 文档或修图软件里点击“删除背景”，用户往往只需涂几笔前景/背景提示线、甚至只在目标外围随手拉一个矩形框，算法就能顺着毛发和复杂轮廓一次性抠出干净闭合的前景！支撑这一惊艳体验的经典理论，正是把图像分割转化为<strong>图论全局能量最小化问题</strong>的 <strong>Graph Cut（图割，Boykov &amp; Jolly，2001）与 GrabCut（Rother 等，2004）</strong>。</p>

<h2 data-block-id="b-ch10-9-graph-h2">1. 把图像构造成带权 $s$-$t$ 图：顶点、两类边与分割能量</h2>
<p data-block-id="b-ch10-9-graph-p1">什么是理想的二值前景/背景分割（给每个像素 $p \in \mathcal{P}$ 指派标签 $L_p \in \{\text{fg}, \text{bg}\}$）？直觉上它应当同时满足两条要求：① <strong>区域颜色要对路（数据项）</strong>——分给前景的像素颜色要像前景模型，分给背景的像素要像背景模型；② <strong>边界要顺滑且贴紧强边缘（平滑项）</strong>——相邻两个像素如果颜色差不多，最好分进同一类（避免满屏椒盐状碎块），只有在颜色剧烈跳变的真实物体边缘处才鼓励切开！把这两条要求加权相加，就得到全局分割能量函数：</p>
${formula('b-ch10-9-energy-eq',H`E(L) = \underbrace{\sum_{p \in \mathcal{P}} R_p(L_p)}_{\text{区域数据项 } R(L)} \;+\; \lambda \underbrace{\sum_{\{p,q\} \in \mathcal{N}} B_{p,q}\cdot \mathbb{I}[L_p \neq L_q]}_{\text{边界平滑惩罚项 } B(L)}`)}
<p data-block-id="b-ch10-9-graph-p2">式中 $\mathbb{I}[L_p \neq L_q]$ 在相邻像素 $p, q$ 被分进不同类别时取 $1$（产生割裂惩罚 $B_{p,q}$），分进同一类时取 $0$；系数 $\lambda \ge 0$ 控制边界平滑项的比重。单看代数式容易觉得抽象，不妨结合下图建立最直观的画面感：在日常交互抠图中（下图 a），用户往往只需在目标主体上随手涂两笔绿色前景标记、在背景上涂两笔红色背景标记，就希望算法自动贴着物体真实边缘把前景完整切出来。为此，我们先把图像里的像素看作一个个网格节点，在相邻像素之间连上边（下图 b），并遵循一条极简原则——<strong>相邻两像素颜色越相似，它们之间的连边就画得越粗越结实，代表越不应该把它们切开；而在物体与背景交界处颜色跳变剧烈，连边就细如游丝，最适合在这里下刀切开！</strong></p>
${cf('b-ch10-9-scribble-edges-fig','ch10-2-graphcut-scribble-edges','交互式前景提取涂抹标记与像素邻域亲和度带权图：(a) 用户仅在咖啡杯与桌面上涂抹少量前景（绿）与背景（红）笔触；(b) 将图像映射为像素邻域带权图（N-links），相似像素间边粗难切，杯沿高反差边缘处边细易切')}
<p data-block-id="b-ch10-9-graph-p2b">沿着这一直觉，Boykov 与 Jolly（2001）把整幅带标记图像建模为一张包含两类连边的<strong>带权 $s$-$t$ 网络图 $G = (V, E)$</strong>：</p>
<ul data-block-id="b-ch10-9-links-list">
  <li><strong>邻域边（N-links，连接相邻像素 $p$ 与 $q$，编码边界平滑项 $\lambda B_{p,q}$）</strong>：正是上图 (b) 画在像素平面网格内部的那一层水平与垂直连边——在颜色相近的物体内部或平坦桌面内部，相邻像素色差极小，N-links <strong>又粗又结实</strong>，极难被剪断（从而天然抑制了区域内部的细碎破洞）；而在杯沿与桌面交界的高反差边缘处，相邻色差剧烈，N-links 变得<strong>细如游丝</strong>，天然成为最省力的下刀位置。</li>
  <li><strong>终端节点 $S, T$ 与终端边（T-links，连接每个像素 $p$ 与源点 $S$、汇点 $T$，编码区域数据项 $R_p$）</strong>：仅有像素间的 N-links 还无法区分“哪一边是前景、哪一边是背景”。为此在像素网格的上方和下方额外添置两个超级终端节点——<strong>前景源点 $S$（Source）</strong>与<strong>背景汇点 $T$（Sink）</strong>，并从每一个像素节点同时拉出两条终端边 $(S, p)$ 和 $(p, T)$。同样遵循<strong>“边越粗代表越难被剪断”</strong>的准则（结合上方咖啡杯的绿/红涂抹笔触，单独画出 T-links 如下图）：被用户绿色前景笔触涂过的种子像素，连向源点 $S$ 的绿边设得极粗（不可剪断）、连向汇点 $T$ 的红边极细（为 $0$）；其余未涂抹像素若颜色越接近前景杯体，连向 $S$ 的绿边也越粗；反之，被红色背景笔触涂过的种子像素及颜色接近木纹桌面的像素，则连向背景汇点 $T$ 的红边更为粗壮。</li>
</ul>
${cf('b-ch10-9-tlinks-only-fig','ch10-2-graphcut-tlinks-only','结合上方咖啡杯绿/红交互笔触单独绘制的终端边（T-links）示意：(a) 涂有绿色前景笔触与红色背景笔触的像素节点；(b) 隐去水平邻域边后单独观察连接每个像素与源点 S、汇点 T 的 T-links 粗细分布')}
<p data-block-id="b-ch10-9-combine-graph">将前面连接相邻像素的<strong>邻域边（N-links）</strong>与上面连接源汇节点的<strong>终端边（T-links）</strong>组合在一起，就构成了如下图所示的完整带权 $s$-$t$ 网络图（Graph）：</p>
${cf('b-ch10-9-st-diagram-fig','ch10-2-graphcut-st-diagram','组合像素间邻域边（N-links）与源汇终端边（T-links）构成的完整带权 s-t 网络图（Graph）')}
${disclosure('扩展阅读：N-links 与 T-links 边权函数的常用数学形式',H`
<p data-block-id="b-ch10-9-func-lead">在实际算法实现（如 Boykov &amp; Jolly, ICCV 2001）中，上述“相似则边粗、相异则边细”的物理直觉通常用以下初等函数定量赋值：</p>
<ul data-block-id="b-ch10-9-func-list">
  <li><strong>邻域边 N-links 的高斯色差亲和度函数</strong>：令相邻像素 $p, q$ 之间的边权随颜色欧氏距离 $\|I_p - I_q\|_2$ 呈高斯指数衰减（并除以像素网格空间步长 $\|p - q\|_2$，如水平/垂直相邻为 $1$、对角相邻为 $\sqrt{2}$）：
  ${formula('b-ch10-9-nlink-eq',H`w_{\text{N}}(p, q) = \lambda\, B_{p,q} = \frac{\lambda}{\|p - q\|_2}\exp\!\left(-\frac{\|I_p - I_q\|_2^2}{2\sigma^2}\right)`)}
  其中尺度参数 $\sigma^2$ 常取全图相邻像素颜色差平方的均值，使指数项自适应图像的整体对比度。</li>
  <li><strong>终端边 T-links 的负对数似然代价函数</strong>：利用用户涂抹的前景/背景种子统计前景颜色概率分布 $P(I \mid \theta_{\text{fg}})$ 与背景颜色概率分布 $P(I \mid \theta_{\text{bg}})$（灰度图可用归一化直方图，彩色图常用高斯混合模型 GMM），定义像素 $p$ 归入类别 $L_p$ 的不匹配惩罚为负对数似然 $R_p(L_p) = -\ln P(I_p \mid \theta_{L_p})$：
    <ul>
      <li>对于<strong>前景硬种子像素 $p \in \mathcal{O}$</strong>：直接令 $w(S, p) = \infty$（或大于所有邻域边总和的常数 $K_{\max}$），$w(p, T) = 0$，确保割集绝不会切断 $(S, p)$；</li>
      <li>对于<strong>背景硬种子像素 $p \in \mathcal{B}$</strong>：反过来令 $w(S, p) = 0$，$w(p, T) = \infty$；</li>
      <li>对于<strong>普通未标记像素</strong>：令 $w(S, p) = R_p(\text{bg}) = -\ln P(I_p \mid \theta_{\text{bg}})$，$w(p, T) = R_p(\text{fg}) = -\ln P(I_p \mid \theta_{\text{fg}})$——注意这里交叉配对的巧妙之处：当像素 $p$ 颜色很像前景时，$P(I_p \mid \theta_{\text{bg}})$ 极小，故 $w(S, p) = -\ln P(I_p \mid \theta_{\text{bg}})$ 极大（绿边很粗难断），若强行将它划归背景就不得不剪断这条粗绿边而付出高昂代价 $R_p(\text{bg})$，从而使总割容量与全局分割能量 $E(L)$ 严格相等！</li>
    </ul>
  </li>
</ul>
`,'b-ch10-9-func-disc')}
<p data-block-id="b-ch10-9-maxflow-transition">现在，我们已经能够用一张图（Graph）完整表示一幅标记了部分前景和背景的像素图像了。但这只是一个建模的过程，我们依然需要一种方法，找到一种合理的切割方案，把这张图拆成两部分。下面我们将会介绍这一类问题的解法与背后的理论——<strong>最大流—最小割定理</strong>。</p>

<h2 data-block-id="b-ch10-9-maxflow-h2">2. 最大流—最小割定理与 Ford–Fulkerson 增广路径求解</h2>
<p data-block-id="b-ch10-9-maxflow-p1">在这张图上，用一把剪刀剪断一部分边，使前景源点 $S$ 与背景汇点 $T$ 彻底不再连通，把所有顶点一分为二成 $(V_S, V_T)$ 两半（连着 $S$ 的像素即判为前景，连着 $T$ 的像素即判为背景），这套被剪断的边集就称为一个 <strong>$s$-$t$ 割（$s$-$t$ Cut）</strong>。核对一下刚才的边权设置就会惊喜地发现：<strong>任何一个合法 $s$-$t$ 割所剪断的边权总和（割的容量），在数值上分毫不差地严格等于式 $E(L)$ 的分割总能量！</strong>因此，寻找全局最优分割等价于求解图的<strong>最小割（Minimum Cut）</strong>。</p>
<p data-block-id="b-ch10-9-maxflow-p2">一幅 $N$ 像素图像的二值标签组合有 $2^N$ 种天文数字，为什么最小割却能在多项式时间内算出<strong>精确全局最优解</strong>？这要归功于 Ford 与 Fulkerson（1956）的<strong>最大流—最小割定理（Max-Flow / Min-Cut Theorem）</strong>：把整张图想象成自来水管道网，源点 $S$ 是高压水厂，汇点 $T$ 是排水总口，每条边的权重就是水管的<strong>最大允许流量（容量 $c$）</strong>；<strong>从 $S$ 能输送到 $T$ 的最大总水流量，严格等于卡住水流的那些“100% 满载瓶颈水管”的容量总和（即全局最小割容量）</strong>（见下图 a 的 4 节点水网：最大总流量 $2 + 2 = 4$，满载瓶颈边恰好给出容量为 $4$ 的最小割）！</p>
${cf('b-ch10-9-maxflow-fig','ch10-9-maxflow-grabcut','最大流—最小割求解与 GrabCut 迭代闭环：(a) 带权 s-t 管网推送最大流（总流量 4），满载饱和瓶颈边直接定位全局最小割；(b) GrabCut 从单矩形框出发交替更新 GMM 颜色模型与 s-t 最小割')}
<p data-block-id="b-ch10-9-ff-intro">具体怎样在管网中一步步把流量推到真正的最大值？经典的 <strong>Ford–Fulkerson 算法</strong>（采用广度优先最短路选路时即 Edmonds–Karp 算法）维护一张<strong>残差网络（Residual Network）</strong>，反复执行以下三步：</p>
<ol data-block-id="b-ch10-9-ff-steps">
  <li><strong>初始化残差网络</strong>：令所有管道初始流量 $f = 0$，每条正向边 $(u \to v)$ 的剩余可用容量（残差）等于原始容量 $r_f(u,v) = c(u,v)$；</li>
  <li><strong>寻找增广路径并按瓶颈灌流</strong>：在当前残差网络中寻找一条从源点 $s$ 到汇点 $t$ 且沿途残差均大于 $0$ 的<strong>增广路径（Augmenting Path）</strong>，取路径上最小的剩余容量作为瓶颈增量 $\Delta = \min_{(u,v)\in P} r_f(u,v)$，将整条路径的流量统一增加 $\Delta$；</li>
  <li><strong>更新正向残差并登记“反向退流边”</strong>：将路径上每条正向边的残差扣减 $\Delta$；<strong>与此同时，必须在相反方向 $(v \dashrightarrow u)$ 上增加 $\Delta$ 的反向残差容量！</strong>重复步骤 2–3 直至残差网络中再也找不到从 $s$ 通往 $t$ 的路径为止——此时从 $s$ 出发沿残差大于 $0$ 的边仍能到达的顶点集记为 $V_S$，其余不可达顶点记为 $V_T$，横跨 $(V_S, V_T)$ 的满载原图边即为<strong>全局最小割</strong>。</li>
</ol>
<p data-block-id="b-ch10-9-ff-why-rev">初学者最容易疑惑：<strong>水管明明是单向往汇点流的，为什么要多此一举登记“反向边”？</strong>试想：如果做完前两步后，某条早期随便挑的路径占满了下游咽喉管道，而不考虑反向边的<strong>朴素贪心基线</strong>只懂“扣减正向残差、满载就删边”，后续水流走到半路就会撞进死胡同提前卡死在次优流量！<strong>反向边 $(v \dashrightarrow u)$ 的物理本质是一剂“退流改道后悔药”</strong>——允许后续新路径从 $v$ 倒推回 $u$ 抵消一部分早期流向，把腾出来的咽喉容量让给新分支，而把原本来自 $u$ 的水量改道送往另一条未满支路。点击下方分步对比实验的<strong>“下一步”</strong>（特别留意<strong>步骤 3</strong>），亲眼见证标准 Ford–Fulkerson 如何借助橙色虚线反向边突破无反向边基线的死胡同、精准锁定容量为 $5$ 的全局最小割：</p>
${lab('ford-fulkerson-lab','Ford–Fulkerson 增广路径分步推演：标准反向残差网络 vs. 无反向边朴素基线','从初始管网（步骤 0）开始逐次点击“下一步”，同步对比左图标准 Ford–Fulkerson（保留橙色虚线反向残差边）与右图不考虑反向边的朴素基线在相同前两步选路后的分水岭表现。')}
<p data-block-id="b-ch10-9-lab-lead">将上述管网最大流—最小割模型应用到真实图像分割中：在下方实验中标记前景（$S$）与背景（$T$）种子并调节边界平滑权重 $\lambda$（当 $\lambda=0$ 时退化为逐像素独立颜色分类，增大 $\lambda$ 后相邻像素平滑约束生效），观察 N-links、T-links 与全局最小割线的协同变化：</p>
${lab('graphcut-grid-lab','图像 s-t 网格图割（Graph Cut）','为看清边权粗细将猫咪图像降采样为 16×16 网格；涂抹绿色前景种子或红色背景种子并调节平滑权重 λ，对照查看 (1) 交互种子、(2) N-links 邻域亲和度网、(3) T-links 源汇倾向与 (4) 全局最小割闭合轮廓。')}

<h2 data-block-id="b-ch10-9-grabcut-h2">3. 从双色涂鸦到只画一个框：GrabCut 迭代图割</h2>
<p data-block-id="b-ch10-grabcut-p1">基础 Graph Cut 需要用户分别在前景和背景上涂画种子笔触，并用简单的灰度直方图建模区域颜色。2004 年，Rother、Kolmogorov 与 Blake 提出 <strong>GrabCut</strong>，从三个方面大幅升级了彩色自然图像交互抠图的实用性（如上图 b 与下图所示）：</p>
<ol data-block-id="b-ch10-9-grabcut-steps">
  <li><strong>交互极简化——只需随手框一个矩形</strong>：用户只需在目标外围拉一个矩形框！框外所有像素直接锁定为确定背景（硬约束连向 $T$），框内像素暂定为“可能前景”初始化模型，免去了繁琐的双色涂鸦。</li>
  <li><strong>用 RGB 高斯混合模型（GMM）替代灰度直方图</strong>：自然照片里的前景（如色彩斑斓的热带鱼）和背景（水草、砂砾、阴影）各自包含多种颜色团块。GrabCut 为前景和背景各建立一个含 $K=5$ 个分量的三维 RGB <strong>高斯混合模型（Gaussian Mixture Model）</strong>，精准刻画复杂多色外观以计算 T-links 负对数似然代价。</li>
  <li><strong>“GMM 参数估计 $\leftrightarrow$ 图割求解”交替迭代收敛</strong>：像 EM 算法一样循环两步——① 按当前前景/背景标签重新拟合前景与背景的 GMM 参数；② 用更新后的 GMM 刷新框内所有像素的 T-links 边权（N-links 只依赖原图相邻色差，全程只需算一次），调用一次最大流/最小割更新前景划分。通常仅需迭代 $3 \sim 5$ 轮，分割能量便迅速收敛，割线顺着高反差鱼尾边缘利落闭合！若局部细节仍有粘连，用户只需补点一两笔前景/背景细化笔触即可瞬间修正。</li>
</ol>
${cf('b-ch10-grabcut-fig','ch10-graphcut-demo','s-t 网络图割（Graph Cut）能量建模示意与 GrabCut 单矩形框交互前景自动提取效果')}
${codeExample('b-ch10-9-graphcut-code', {
  kind: 'library',
  title: '基于矩形框初始化的 GrabCut 前景抠图实现',
  matlab: {
    filename: 'grabcut_demo.m',
    env: '需要 MATLAB Image Processing Toolbox（R2018b+ 内置 grabcut 与 lazysnapping 图割函数）。',
    key: H`roi = false(size(I, 1), size(I, 2));
roi(y0:y1, x0:x1) = true;                    % 用户单矩形框内设为候选前景区 (框外自动作确定背景)
L = superpixels(I, 500);                     % 先提 SLIC 超像素构建区域图节点以大幅加速图割
BW = grabcut(I, L, roi);                     % 迭代 GMM + 最大流/最小割输出前景掩膜`,
    full: H`clear; close all;
I = imread('peppers.png');
[H_im, W_im, ~] = size(I);

% 1. 设定包含中心彩椒的矩形框 ROI（框外像素自动作为确定背景训练背景 GMM）
roi = false(H_im, W_im);
roi(round(0.15*H_im):round(0.88*H_im), round(0.18*W_im):round(0.82*W_im)) = true;

% 2. 结合 10-2.4 节的 SLIC 超像素作为图节点执行 GrabCut 迭代图割
L = superpixels(I, 500);
BW = grabcut(I, L, roi);

masked = I;
masked(repmat(~BW, [1 1 3])) = 0;

subplot(1, 3, 1); imshow(I); hold on;
rectangle('Position', [0.18*W_im, 0.15*H_im, 0.64*W_im, 0.73*H_im], 'EdgeColor', 'y', 'LineWidth', 2);
title('输入图像与单矩形框 ROI');
subplot(1, 3, 2); imshow(BW);     title('GrabCut 最小割二值掩膜');
subplot(1, 3, 3); imshow(masked); title('提取出的前景目标');`
  },
  python: {
    filename: 'grabcut_demo.py',
    env: '依赖 numpy, opencv-python, scikit-image, matplotlib：pip install numpy opencv-python scikit-image matplotlib',
    key: H`import cv2
mask = np.zeros(img_bgr.shape[:2], np.uint8)
bgdModel, fgdModel = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
# 仅传入单个外围矩形框 rect=(x, y, w, h)，迭代 5 轮 GMM + s-t 最小割
cv2.grabCut(img_bgr, mask, rect, bgdModel, fgdModel, iterCount=5, mode=cv2.GC_INIT_WITH_RECT)
fg_mask = (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)`,
    full: H`import numpy as np
import cv2
from skimage import data
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei']
plt.rcParams['axes.unicode_minus'] = False

img_rgb = data.coffee()
img_bgr = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2BGR)
H_im, W_im = img_rgb.shape[:2]

# 仅指定包围咖啡杯的矩形框 (x, y, w, h)
rect = (int(0.18 * W_im), int(0.12 * H_im), int(0.64 * W_im), int(0.80 * H_im))
mask = np.zeros((H_im, W_im), np.uint8)
bgd_gmm = np.zeros((1, 65), np.float64)
fgd_gmm = np.zeros((1, 65), np.float64)

cv2.grabCut(img_bgr, mask, rect, bgd_gmm, fgd_gmm, iterCount=5, mode=cv2.GC_INIT_WITH_RECT)
fg_mask = (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)
cutout = img_rgb * fg_mask[:, :, None]

fig, axes = plt.subplots(1, 3, figsize=(11.2, 3.6))
axes[0].imshow(img_rgb)
axes[0].add_patch(Rectangle((rect[0], rect[1]), rect[2], rect[3], fill=False, ec='yellow', lw=2))
axes[0].set_title('单矩形框初始化'); axes[0].axis('off')
axes[1].imshow(fg_mask, cmap='gray'); axes[1].set_title('GrabCut 5 轮迭代前景掩膜'); axes[1].axis('off')
axes[2].imshow(cutout);               axes[2].set_title('自动抠出的咖啡杯前景'); axes[2].axis('off')
plt.tight_layout(); plt.show()`
  }
})}
${reviewHeading('b-ch10-9-review')}
${quiz('ch10-9-graphcut-quiz','在基于 s-t 网络图的 Graph Cut 图像分割模型中，连接相邻两个像素节点 p 与 q 的邻域边（N-links）应当怎样设置边权，才能让最小割自动沿着真实物体轮廓切开？',['相邻两像素的颜色越相近，N-link 边权越大（难被割断）；颜色反差越剧烈的边缘处，N-link 边权越小（易被割断）','相邻两像素的颜色反差越剧烈，N-link 边权越大；平坦区域内部 N-link 边权设为 0','所有相邻像素的 N-link 边权一律设为相同常数，完全依靠终端边 T-links 决定边界形状'],0,'最小割追求“被切断边的权重总和最小”：平坦区域内部相邻像素色差极小，赋予粗大的 N-link 边权可防止在物体内部胡乱下刀产生碎块；而在前景与背景交界的高梯度边缘处，N-link 边权按指数衰减至极小值，最小割便会顺着这条代价最低的薄弱带精准切开。')}
`));

cp('10-2','6','supervised-sam-segmentation','有监督语义分割与分割大模型 *','从滑窗分类困境到全卷积网络 FCN · U-Net 同尺度跳跃连接与 DeepLab 空洞多尺度 · 提示式分割基础大模型 SAM',reading(H`
<p data-block-id="b-ch10-2-6-hook">前面介绍的阈值、分水岭、聚类和图割都属于<strong>无监督或弱交互的低层分割算法</strong>——它们只依据当前这一张图内部的明暗、颜色或梯度连续性来划界，并不具备关于“什么是细胞核、什么是道路、什么是行人”的高层类别知识。当目标内部花纹繁杂、光影交错，或者需要按预定义的真实物理类别对全图每个像素自动归类（即<strong>语义分割，Semantic Segmentation</strong>）时，就必须引入由大量像素级标注样本训练的<strong>有监督深度分割模型</strong>。</p>

<h2 data-block-id="b-ch10-2-6-trad-h2">1. 技术路线演进：怎样既看懂全局语义，又切准单像素边缘？</h2>
<p data-block-id="b-ch10-2-6-trad-p1">初学者刚从图像分类迈入图像分割时，最自然的想法往往是“滑窗分类”：既然卷积分类网络能判断一张小图块属于什么类别，那么以每个像素为中心截取一块 $32\times 32$ 邻域送进分类网络，不就能给全图贴满类别标签了吗？然而动手算一笔账就会发现两条死胡同：一是<strong>速度灾难</strong>——一幅 $512\times 512$ 图像包含逾 $26$ 万个像素，逐点独立跑分类网络会造成海量重叠区域的重复卷积；二是<strong>视野与精度的根本矛盾</strong>——滑窗取太小，只看见几块灰色像素，根本分不清那是柏油路面还是大象背部；滑窗取太大、在网络里反复池化下采样扩大感受野，深层特征图的空间分辨率又缩水了几十倍，根本定位不准精细边界。</p>
<p data-block-id="b-ch10-2-6-roadmap-lead">现代有监督语义分割的十年发展史，正是围绕<strong>“如何在单次前向传播中同时兼顾大感受野高层语义与高分辨率锐利边界，乃至最终摆脱固定类别表限制”</strong>这一核心主线步步破局的：</p>

<figure data-block-id="b-ch10-2-6-roadmap-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 760 154" style="width:100%;max-width:750px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="有监督语义分割从FCN到U-Net、DeepLab再到SAM的技术演进路线图">
  <defs>
    <marker id="seg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M1 1L9 5L1 9Z" fill="#176d67"/>
    </marker>
  </defs>
  <g font-family="Segoe UI, Microsoft YaHei, sans-serif" text-anchor="middle">
    <rect x="14" y="18" width="164" height="118" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="96" y="40" font-size="11.8" font-weight="700" fill="#176d67">① 全卷积化破局：FCN</text>
    <text x="96" y="60" font-size="10.0" fill="#223e37">废除末端全连接层改为卷积</text>
    <text x="96" y="77" font-size="10.0" fill="#223e37">一次前向输出空间类别热力图</text>
    <line x1="26" y1="90" x2="166" y2="90" stroke="#cde0d9"/>
    <text x="96" y="108" font-size="9.6" fill="#9c4c27" font-weight="700">痛点：32倍下采样直放</text>
    <text x="96" y="124" font-size="9.6" fill="#9c4c27">导致轮廓圆钝模糊</text>

    <path d="M178,77 L198,77" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#seg-arr)"/>

    <rect x="200" y="18" width="176" height="118" rx="7" fill="#eff3fb" stroke="#365c96" stroke-width="1.6"/>
    <text x="288" y="40" font-size="11.8" font-weight="700" fill="#27477a">② 跳跃连接路线：U-Net</text>
    <text x="288" y="60" font-size="10.0" fill="#1f3456">对称编码器–解码器逐级上采样</text>
    <text x="288" y="77" font-size="10.0" fill="#1f3456">同尺度水平拼接浅层边缘特征</text>
    <line x1="212" y1="90" x2="364" y2="90" stroke="#ced9ec"/>
    <text x="288" y="108" font-size="9.6" fill="#176d67" font-weight="700">突破：小样本亦能贴合</text>
    <text x="288" y="124" font-size="9.6" fill="#176d67">像素级精细轮廓（医学标配）</text>

    <path d="M376,77 L396,77" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#seg-arr)"/>

    <rect x="398" y="18" width="168" height="118" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="482" y="40" font-size="11.8" font-weight="700" fill="#9c4c27">③ 免降采样扩野：DeepLab</text>
    <text x="482" y="60" font-size="10.0" fill="#473226">用空洞卷积维持高特征分辨率</text>
    <text x="482" y="77" font-size="10.0" fill="#473226">ASPP 并联多膨胀率捕获多尺度</text>
    <line x1="410" y1="90" x2="554" y2="90" stroke="#e6d5c8"/>
    <text x="482" y="108" font-size="9.6" fill="#9c4c27" font-weight="700">瓶颈：仍绑定封闭类别表</text>
    <text x="482" y="124" font-size="9.6" fill="#9c4c27">遇未训练新类别即失效</text>

    <path d="M566,77 L586,77" fill="none" stroke="#176d67" stroke-width="1.8" marker-end="url(#seg-arr)"/>

    <rect x="588" y="18" width="158" height="118" rx="7" fill="#f3effa" stroke="#6b52ae" stroke-width="1.6"/>
    <text x="667" y="40" font-size="11.8" font-weight="700" fill="#523a96">④ 提示式大模型：SAM</text>
    <text x="667" y="60" font-size="10.0" fill="#322653">11 亿掩膜预训练通用物体感</text>
    <text x="667" y="77" font-size="10.0" fill="#322653">重图像编码 + 轻提示解码</text>
    <line x1="600" y1="90" x2="734" y2="90" stroke="#d5cce9"/>
    <text x="667" y="108" font-size="9.6" fill="#523a96" font-weight="700">跨越：开放世界零样本</text>
    <text x="667" y="124" font-size="9.6" fill="#523a96">交互点/框分割任意目标</text>
  </g>
</svg>
<figcaption>有监督语义分割与分割基础模型的四代演进主线：从全卷积化一次输出全图，到跳跃连接与空洞多尺度化解“大视野 vs. 细边界”矛盾，最终迈向开放世界提示式分割</figcaption>
</figure>

<h2 data-block-id="b-ch10-2-6-unet-h2">2. 经典卷积分割三大基石：FCN、U-Net 与 DeepLab</h2>
<p data-block-id="b-ch10-2-6-unet-p1">对照下方三篇奠基论文的原始架构图，可以一眼看清卷积语义分割网络内部的数据流设计：</p>
${cf('b-ch10-2-6-fig','ch10-2-semantic-seg-evolution','有监督卷积语义分割三代经典架构演进：(a) FCN 将分类网末端全连接层全卷积化直出空间热力图，并融合浅层池化层（FCN-32s → 16s → 8s）恢复细节；(b) U-Net 对称编码器–解码器与同尺度水平跳跃拼接；(c) DeepLab 空洞卷积与多尺度空洞空间金字塔池化（ASPP）')}
<ul data-block-id="b-ch10-2-6-unet-list">
  <li><strong>FCN（全卷积网络，Long et al., CVPR 2015，上图 a）——把“分类器”改造成“像素级热力图生成器”</strong>：传统分类网络之所以丢掉了空间坐标，罪魁祸首是最末端把三维特征图强行拍扁成一维向量的全连接层。FCN 将所有全连接层全部等价替换为 $1\times 1$ 卷积层，使网络能够接收任意尺寸输入并一次性输出二维类别得分热力图；再通过转置卷积（反卷积）上采样还原至原图尺寸。正如图 (a) 下排所示，若直接把深层缩小 $32$ 倍的特征图一步放大回原图（<code>FCN-32s</code>），自行车与骑手轮廓糊作一团；只有逐级加回中浅层池化特征（<code>FCN-16s → FCN-8s</code>），细节轮廓才逐渐显现。</li>
  <li><strong>U-Net（Ronneberger et al., MICCAI 2015，上图 b）——对称编码—解码与同尺度跳跃拼接</strong>：针对医学显微图像对像素级边界极度严苛的要求，U-Net 将 FCN 零星的跨层相加彻底升级为对称的 U 字形结构。<strong>左侧收缩编码路径</strong>逐级下采样池化、倍增通道数，使瓶颈层拥有覆盖全局的感受野以认清<strong>“是什么类别”</strong>；<strong>右侧扩张解码路径</strong>每做一次 $2\times 2$ 上采样，都通过灰色水平箭头所示的<strong>同尺度跳跃连接（Skip Connections）</strong>，把编码器同一分辨率层尚未丢失的高频边缘特征直接按通道拼接（Concatenate）过来再做卷积融合，从而贴着像素级真实边缘精确下刀。</li>
  <li><strong>DeepLab 系列（Chen et al., 2015–2018，上图 c）——用空洞卷积在不缩小特征图的前提下撑大感受野</strong>：U-Net 走的是“先下采样缩小、再靠跳连补救”的路线；DeepLab 则反问：能不能在深层干脆<strong>停止继续池化缩小特征图</strong>（例如把总下采样步幅停在 $8$ 或 $16$），而在 $3\times 3$ 卷积核相邻权重之间插入空格（即<strong>空洞卷积 Atrous / Dilated Convolution</strong>，膨胀率 $\mathrm{rate}=r$）来无损扩大感受野？在此基础上，<strong>空洞空间金字塔池化（ASPP）</strong>在同一特征图上并联多个不同膨胀率（如 $\mathrm{rate}=6, 12, 18$）的空洞卷积支路与全局池化支路，无需额外参数便能同时捕获小零件与大背景的多尺度上下文（进入 Transformer 时代后，<code>SegFormer</code> 等模型进一步用分层多尺度自注意力编码器取代卷积主干，延续了同样的高低层多尺度融合范式）。</li>
</ul>

${disclosure('扩展阅读：语义分割网络靠什么损失函数训练？（像素交叉熵与应对小目标失衡的 Dice 损失）',H`
<p data-block-id="b-ch10-2-6-loss-ext">给定网络对每个像素 $i$ 预测的 $C$ 类 Softmax 概率 $\hat{p}_{i,c}$ 与独热真值标签 $y_{i,c} \in \{0,1\}$，最基础的监督信号是全图像素平均<strong>多分类交叉熵损失</strong> $\mathcal{L}_{\mathrm{CE}} = -\frac{1}{N}\sum_{i=1}^N \sum_{c=1}^C y_{i,c}\ln \hat{p}_{i,c}$。但在医学病灶、细小血管或裂缝分割中，前景像素往往不足全图面积的 $2\%$——哪怕网络偷懒把整张图全猜成“背景”，像素准确率也能高达 $98\%$，普通交叉熵梯度会被铺天盖地的背景像素淹没。为此工程上常联合优化直接衡量前景集合重叠度的<strong>软 Dice 损失（Soft Dice Loss）</strong>：</p>
${formula('b-ch10-2-6-dice-eq',H`\mathcal{L}_{\mathrm{Dice}} = 1 - \frac{2\sum_{i=1}^{N} y_i \hat{p}_i + \epsilon}{\sum_{i=1}^{N} y_i + \sum_{i=1}^{N} \hat{p}_i + \epsilon}`)}
<p data-block-id="b-ch10-2-6-loss-ext2">由于分子与分母只围绕前景区域与预测前景求和，大片真阴性背景（$y_i=0, \hat{p}_i\approx 0$）不会稀释分值，因而对极小前景目标同样能提供强劲且尺度无关的边界贴合梯度（通常取 $\mathcal{L} = \mathcal{L}_{\mathrm{CE}} + \mathcal{L}_{\mathrm{Dice}}$ 兼顾逐像素梯度平滑性与区域重叠度）。此外，对于膨胀率为 $r$ 的 $k\times k$ 空洞卷积核，其等效感受野边长为 $k_{\mathrm{eff}} = k + (k - 1)(r - 1)$：例如 $3\times 3$ 核仅含 $9$ 个参数，当取 $r=6$ 时即可覆盖 $13\times 13$ 的宽广视野。</p>`)}

<h2 data-block-id="b-ch10-2-6-sam-h2">3. 分割一切大模型（SAM）：从封闭类别表走向开放世界交互提示</h2>
<p data-block-id="b-ch10-2-6-sam-p1">无论是 FCN、U-Net 还是 DeepLab，它们都受制于一道共同的天花板——<strong>封闭类别集合（Closed-Set Vocabulary）</strong>：训练时标注了 $20$ 类街景物体，测试时遇到第 $21$ 类陌生机械零件或新型显微镜细胞便无从下手。2023 年 Meta AI（Kirillov 等人）提出的 <strong>SAM（Segment Anything Model，分割一切模型）</strong>彻底改写了这一范式，实现了在开放世界中对任意陌生对象的零样本提示分割：</p>
<figure data-block-id="b-ch10-2-6-sam-gif-fig" data-block-kind="object" class="reading-figure"><img data-asset="ch10-2-sam-meta-demo" alt="Meta AI 分割一切大模型 SAM 官方演示动图：交互式点与框提示分割、全图自动分割及歧义提示多掩膜生成"><figcaption>Meta AI 分割一切大模型（SAM）官方能力演示：支持交互式点/框提示实时分割（左）、全图密集撒点自动分割一切目标（中），以及针对有歧义的交互提示同时输出多个合理候选掩膜（右；动图源自 <a href="https://github.com/facebookresearch/segment-anything" target="_blank" rel="noopener">Meta AI Research — Segment Anything</a>，Kirillov et al., ICCV 2023）</figcaption></figure>
<p data-block-id="b-ch10-2-6-sam-blackbox">初学者理解 SAM，可以先抓住它最朴素的<strong>“可提示黑盒 + 超大规模数据引擎”</strong>思想：把整个 SAM 看作一个不再输出固定类别名字、只回答“你指的这块东西边界在哪”的通用黑盒——<strong>输入</strong>是“<strong>一幅图像 + 一个交互提示（Prompt，如鼠标点一个点、拉一个矩形框或给一张粗掩膜）</strong>”，<strong>输出</strong>就是对应的<strong>目标二值掩膜</strong>。为了让它在从未见过的新领域也深谙“什么才算一个完整的物体”，研究团队通过“人工辅助标注 $\to$ 半自动提示补标 $\to$ 全自动网格扫描”三级数据飞轮，构建了涵盖 <strong>$1100$ 万张图像、逾 $11$ 亿个高质量分割掩膜</strong>的数据集（SA-1B），在亿万次点选与框选训练中习得了跨越物种与材质的通用视觉边界先验。</p>
<figure data-block-id="b-ch10-2-6-sam-arch-fig" data-block-kind="object" class="reading-figure"><img data-asset="ch10-2-sam-architecture" alt="SAM 网络结构图：图像编码器、提示编码器与轻量掩膜解码器输出多粒度有效掩膜及置信度评分"><figcaption>SAM 的三模块网络结构图：高算力图像编码器（Image Encoder）预先提取图像特征嵌入，与接收点、框、文本或粗掩膜的提示编码器（Prompt Encoder）一同汇入轻量级掩膜解码器（Mask Decoder），输出多个不同粒度的有效掩膜（Valid Masks）及置信度评分（原图引自 Kirillov et al., <em>Segment Anything</em>, ICCV 2023, <a href="https://arxiv.org/abs/2304.02643" target="_blank" rel="noopener">arXiv:2304.02643</a>）</figcaption></figure>
<p data-block-id="b-ch10-2-6-sam-arch-lead">拆开上图所示的三模块结构，SAM 在工程架构上有两处极具代表性的设计：</p>
<ol data-block-id="b-ch10-2-6-sam-list">
  <li><strong>“重图像编码一次、轻提示解码多次”的前后端解耦</strong>：算力开销最大的视觉 Transformer（ViT）<strong>图像编码器</strong>对每幅输入图像只需运行一次提取特征嵌入；此后用户每次点击鼠标或拖动矩形框，只需运行极轻量的<strong>提示编码器</strong>与双向注意力<strong>掩膜解码器</strong>，在浏览器端数十毫秒内即可实时返回二值掩膜。</li>
  <li><strong>三粒度多掩膜输出化解单点语义歧义</strong>：如上图最右侧剪刀示例所示，当用户只在剪刀手柄上点一个前景点时，意图既可能是“只抠塑料手柄”，也可能是“抠整把剪刀”。SAM 不会武断地只猜一个，而是<strong>同时输出局部部件、完整单件与组合整体共 $3$ 个不同层级粒度的候选二值掩膜及预测 IoU 置信度</strong>，既消除了训练阶段一对多真值的梯度冲突，也方便用户或下游自动化检测头（如下一章 <a href="#pathology-instance-segmentation">10-3.5 节</a>的 CellSAM）按需调用。</li>
</ol>
${reviewHeading('b-ch10-2-6-review')}
${quiz('unet-sam-quiz',H`关于有监督语义分割网络（FCN、U-Net、DeepLab）与提示式分割基础模型 SAM，下列说法<strong>正确</strong>的是：`,['U-Net 中的水平跳跃连接主要是为了跳过所有卷积层以减少参数量，对恢复下采样丢失的分割边界精细度没有影响','U-Net 通过同尺度跳跃连接将编码器浅层高分辨率边缘特征拼接至解码器以消除上采样模糊；DeepLab 则利用空洞卷积在不继续缩小特征图的前提下扩大多尺度感受野；SAM 采用重图像编码与轻提示解码解耦，并通过同时输出多粒度候选掩膜化解单点提示歧义','SAM 在面对仅有一个前景点击点的提示时无法处理“局部部件 vs. 完整物体”的歧义，必须事先在封闭类别表中指定固定类别编号才能输出掩膜'],1,H`编码器多次下采样虽扩大了语义感受野却损失了空间坐标精度：<strong>U-Net</strong> 借同尺度跳跃连接补回浅层锐利边缘，<strong>DeepLab</strong> 借不同膨胀率的空洞卷积（ASPP）免降采样捕获多尺度上下文；而 <strong>SAM</strong> 面向开放世界零样本提示分割，无需预定义类别表，并以多粒度三掩膜并行输出优雅化解单点提示歧义。`)}
`));
