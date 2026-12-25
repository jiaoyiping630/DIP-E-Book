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
<p data-block-id="ch10-5-dam-analysis">计算机没有人眼，它是怎样从水淹区域的变化中自动判断“刚才发生了什么、需不需要筑坝”的？设高度不高于第 $n$ 级水位的全部淹没像素集合为 $T[n] = \{(x,y) : g(x,y) < n\}$。当水位从 $n-1$ 抬升一级到 $n$ 时，算法逐一提取 $T[n]$ 中的每一个连通区域 $q$，回头检查 $q$ 覆盖了上一层已登记的哪几个汇水盆地 $C_i$（对照下方两幅区域演化与形态学筑坝示意图），只可能出现以下<strong>三种拓扑情形</strong>：</p>
<div class="image-pair">${cf('ch10-5-dam-t123','watershed-dam-stages','水位从 T[1] 升至 T[2]、T[3] 时的连通区域演化：对照已有盆地扩张、新局部极小盆地涌现与双盆地汇合')}${cf('ch10-5-dam-points','watershed-dam-dilation','两盆地 C₁、C₂ 即将在连通域 q 内合并时，利用受限形态学膨胀定位单像素分水坝（Dam points）')}</div>
<ol data-block-id="ch10-5-dam-three-cases">
  <li><strong>$q$ 与上一层淹没区完全不相交（$q \cap T[n-1] = \varnothing$，如左图 $T[2]$ 中的 $q_2$）</strong>：说明水位刚刚漫过一个新的局部极小谷底，立即将 $q$ 登记为一个<strong>全新的汇水盆地</strong>（记为 $C_3$）。</li>
  <li><strong>$q$ 恰好只包含上一层某一个盆地（如左图 $T[2]$ 中 $q_1 \supseteq C_1$、$q_3 \supseteq C_2$）</strong>：说明只是原有盆地顺着山坡正常向外漫延扩大，没有发生盆地碰撞，直接把该盆地的版图更新为 $q$。</li>
  <li><strong>$q$ 同时吞并了上一层两个或更多不同的盆地（如左图 $T[3]$ 与右图中连通域 $q$ 同时包含两个原有盆地）</strong>：警报拉响——两股来自不同谷底的积水已经漫过山鞍即将混合！此时如右下图所示，将这两个原有盆地限制在连通域 $q$ 内部，用 $3\times 3$ 结构元一轮轮做形态学膨胀；凡是在某一步膨胀中<strong>会令两片盆地首次接触连通的临界像素（标有 <code>☒</code> 的 Dam points）</strong>，一律禁止并入任何一方，而是原地修筑成单像素宽的<strong>分水坝</strong>！</li>
</ol>

<h2 data-block-id="b-770fcb6fdf924348">梯度分水岭的过分割与标记控制（Marker-Controlled Watershed）</h2>
<p data-block-id="b-6c563aacfe1a40bf">在实际分割灰度图时，物体内部灰度平缓、边界处梯度高耸，因此自然应当把<strong>梯度幅值图</strong>当作地形送入分水岭——理想情况下物体内部是盆地，高梯度边界正好成为筑坝的分水线。然而一旦直接对真实梯度图运行分水岭，往往会看到触目惊心的<strong>过分割（Over-segmentation）</strong>：图像噪声和表面细小纹理会在梯度图里制造出成百上千个微小的局部极小坑，每一个小坑都向外冒水筑坝，结果整张图碎成了密密麻麻的马赛克网格！</p>
<div class="image-pair">${cf('b-d3e2616922914889','C10-2-043-01','电泳凝胶斑点灰度原图')}${cf('b-7f572cec340e45a6','C10-2-043-02','未加标记控制直接对梯度图执行分水岭造成的严重过分割')}</div>
<p data-block-id="b-28b7691debde45b0">根治过分割的法宝是<strong>标记控制（Marker Control）</strong>：不允许随便哪个微小低坑都自己出水，而是由我们先通过平滑、形态学重建或距离峰值指定<strong>内部标记（Internal Markers，每个待测目标内部给一块可靠种子）</strong>与<strong>外部标记（External Markers，代表背景）</strong>，再用极小值强加运算（如 MATLAB 的 <code>imimposemin</code> 或 Python <code>skimage.morphology.reconstruction</code> 形态学重建）修改地形，强制规定<strong>只有这些合法标记处才是允许涌水的区域极小值</strong>。如此一来，有多少个目标标记就只产生多少个目标盆地，杂乱的伪分界线一扫而空。</p>

<h2 data-block-id="b-b2a4dfa660f2486d">粘连二值目标怎样切开？负距离变换地形 <code>-bwdist(~BW)</code></h2>
<p data-block-id="b-b14b8ff2787944ae">回到本节开头的两枚粘连硬币或两粒接触米粒：输入既然已经是只有 <code>0</code> 和 <code>1</code> 的二值掩膜 <code>BW</code>，内部平坦一片，去哪里找高低起伏的地形？这里最经典的技巧是<strong>欧氏距离变换（Distance Transform）</strong>：对每个前景像素 $p \in A$，计算它到<strong>最近背景像素</strong>的欧氏距离：</p>
${formula('b-16a16f9ed3834592',H`D(p) = \min_{q \notin A} \|p - q\|_2,\qquad p \in A`)}
<p data-block-id="b-9b471c530d304336">不妨顺着穿过两枚粘连圆盘中心的一条直线看距离变化：贴近外边界处距离为 $1$，越往第一枚圆盘中心走越厚（如 $1 \to 2 \to 4$），到了两盘轻轻接触的狭窄“颈部”处，因为离上下两侧凹进来的背景很近，距离重新跌落（如降回 $2$），随后进入第二枚圆盘中心又升高到 $4$！此时只需给距离图<strong>添上一个负号取反（$-D$，对应 MATLAB 的 <code>-bwdist(~BW)</code> 或 Python SciPy 的 <code>-distance_transform_edt(BW)</code>）</strong>：两枚圆盘各自最厚实的中心瞬间变成两座深邃的<strong>谷底盆地</strong>（$-4$），而粘连颈部恰好变成横亘在两盆地之间的<strong>鞍部山脊</strong>（$-2$）！水从两个中心谷底涌起，自然而然就在最窄的粘连颈部筑起一道干净利落的分水坝。</p>
<div class="image-pair">${cf('b-dd52add92ed44f63','C10-2-049-01','彼此接触粘连的二值圆盘掩膜')}${cf('b-2de69f9337b24f24','C10-2-054-01','基于负距离变换地形的分水岭自动切分结果')}</div>
<p data-block-id="b-2231f53c773449de">然而在真实的“彼此接触粘连的二值圆盘掩膜”上，如果直接对原始负距离地形 $-D$ 寻找局部极小值打洞出水，仍然会出现局部过切分：由于离散圆盘边缘存在像素级锯齿，或是圆盘略微拉长偏扁，单枚圆盘的谷底往往不是唯一一个平滑最低点，而是分裂出两三个深度相近的微小浅坑（全图多达 153 处局部极小值！），结果同一枚圆盘内部多处同时冒水筑坝，把完整圆盘硬生生横腰切碎。解决之道正是结合第 9.7 节学过的<strong>“填谷”预处理</strong>（先对负距离地形 $-D$ 做一次小半径<strong>灰度闭运算 $( -D ) \bullet B_r$</strong>，或第 9.6 节测地形态学的灰度推广——<strong>H-minima 测地腐蚀重建</strong> <code>imextendedmin</code>），把谷底微小的锯齿浅坑抹平合并，再去寻找局部极小值打洞！在下方实验中对比不同填谷深度下的负距离三维地形与分水岭分割结果，观察谷底多余的局部极小值如何合并消除、过切分伪线如何消退：</p>
${lab('watershed-process-lab','粘连圆盘的负距离地形填谷与分水岭分割','对比 0 档（未填谷）与闭运算/H-minima 填谷后的局部极小值打洞数量，可拖拽旋转右侧三维盆地地形观察过分割是如何消除的。')}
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
<p data-block-id="b-2a7ec4cad8eb4c10"><strong>区域生长</strong>从人工指定或自动检出（例如焊缝 X 射线缺陷检测中选取最高亮度的前 $1\%$ 像素）的一组<strong>种子点（Seeds）</strong>出发，每一轮检查当前区域四周紧邻的 4-邻域或 8-邻域候选像素：只要候选邻居满足预设的<strong>相似性谓词 $Q$</strong>，就将其吸纳进当前区域，如此向外扩张直到四周再无符合条件的邻居为止。</p>
<p data-block-id="b-9e2dbe654e124b28">设计区域生长时，相似性谓词 $Q$ 的写法直接决定了生长边界会不会“泄漏”：</p>
<ul data-block-id="ch10-6-predicates">
  <li><strong>与固定种子灰度比较 $|f(p) - f(p_0)| \le T$</strong>：所有允许进入的候选像素集合 $M$ 在生长前就已经固定，区域生长在数学上完全等价于第 9.4 节“以种子 $p_0$ 为标记、在允许掩膜 $M$ 内做连通分量形态学重建”：
  ${formula('b-796064d224284b62',H`M = \{p : |f(p) - f(p_0)| \le T\},\qquad R = \operatorname{Recon}_M(\{p_0\})`)}
  哪怕远处另一块区域灰度与 $p_0$ 完全相同，只要中间隔着一条灰度超出容差的隔离带，生长就绝不会跳过去。</li>
  <li><strong>与当前已生长区域的动态均值 $\bar{f}_R$ 比较 $|f(p) - \bar{f}_R| \le T$</strong>：每吸纳一批新像素就更新区域均值，能适应轻微的照明渐变，但生长结果与像素访问次序有关。</li>
  <li><strong>仅比较相邻两像素之差 $|f(p) - f(q)| \le T$（需警惕渐变泄漏！）</strong>：设想一条平缓过渡的灰度链 <code>[10, 12, 14, 16, ..., 200]</code>，相邻两像素每一步只差 $2$，若容差设为 $T = 2$，只看相邻差的生长就会像温水煮青蛙一样顺着缓坡一路泄漏到亮区！</li>
</ul>
<p data-block-id="ch10-6-lab1-lead">在下方摄影师图实验中点击不同位置播下种子并调节灰度容差 $T$，左右对比“全图满足灰度条件的像素掩膜 $M$”与“真正从种子连通生长出的区域 $R$”：</p>
${lab('region-lab','摄影师图像的种子区域生长','点击选取种子并调节灰度容差，对比“全图满足灰度条件的像素”与“从种子连通可达的区域”。')}

<h2 data-block-id="b-cde7cdf0a52044a2">自顶向下再聚合：四叉树区域分裂与合并</h2>
<p data-block-id="b-3be600ced8d14d20">当我们事先并不知道该把种子点在哪里时，可以反过来从整幅图像 $R$ 出发，采用<strong>区域分裂与合并（Split and Merge）</strong>。先选定一个衡量区域内部是否均匀的逻辑谓词 $Q(R_i)$（例如“块内像素标准差 $\sigma(R_i) \le \sigma_{\max}$ 且均值处于目标范围”），整个算法分两步配合完成：</p>
<ol data-block-id="ch10-6-split-merge-steps">
  <li><strong>四叉树递归分裂（Splitting）</strong>：若当前方形区域 $R_i$ 不满足均匀性谓词（$Q(R_i) = \text{false}$），就将其一分为四切成四个象限子块，并对不均匀的子块继续递归四等分，形成一棵<strong>四叉树（Quadtree）</strong>，直到每个叶节点要么已经均匀，要么达到最小允许块尺寸。</li>
  <li><strong>相邻同质块合并（Merging）</strong>：纯靠方形网格切分，同一个大背景或大目标必然被四叉树硬生生切碎成许多大小不一的相邻方块。因此必须补充合并步骤：对任意两个空间相邻的叶区域 $R_j$ 与 $R_k$，<strong>检查它们合并后的并集是否仍满足均匀性谓词 $Q(R_j \cup R_k) = \text{true}$</strong>——若满足则合为一体，反复执行直到没有任何相邻对还能合并。</li>
</ol>
${cf('b-f076ae8fc75340ee','C10-2-068-07','图像象限递归划分及其对应的四叉树（Quadtree）节点结构')}
<p data-block-id="b-00db89ec62ac43ed">注意合并检验必须针对<strong>并集 $R_j \cup R_k$</strong> 计算统计量，绝不能写成“$Q(R_j)$ 为真且 $Q(R_k)$ 为真就合并”——一块纯黑区域（灰度全 $0$，方差为 $0$）和一块纯白区域（灰度全 $255$，方差也为 $0$）各自都均匀到了极致，但把它们拼在一起后并集方差巨大，显然属于两个截然不同的物体！在下方实验中逐层增加最大分裂深度，观察四叉树方块网格如何一步步贴近物体轮廓、合并步骤又如何消除人工网格缝隙：</p>
${lab('split-merge-lab','四叉树分裂与相邻区域合并','逐步增加允许分裂层数，对比纯四叉树叶节点方块与联合方差检验合并后的区域。')}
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

cp('10-2','4','clustering-segmentation','基于聚类的分割','颜色空间 K-means 聚类 · 五维局部聚类 SLIC 超像素 · 无参数密度峰值聚类 MeanShift',reading(H`
<p data-block-id="b-ch10-8-hook">第 10-2.1 节的阈值分割在一维灰度轴上切一刀，适合明暗反差鲜明的单通道图像；而面对色彩缤纷、纹理丰富的自然彩色照片，单个像素往往拥有三个颜色分量 $(R, G, B)$ 或 $(L^*, a^*, b^*)$，甚至还可以连同它的二维空间坐标 $(x, y)$ 一起组成多维特征向量 $\mathbf{z}_i \in \mathbb{R}^d$。<strong>基于聚类的分割（Clustering-Based Segmentation）</strong>正是把整幅图像看作 $d$ 维特征空间里的一团散点云，用无监督机器学习中的“物以类聚”准则自动把相似像素归为同一区域。下面我们沿着<strong>“全局颜色 K-means $\to$ 融合空间局部约束的 SLIC 超像素 $\to$ 免预设类别数的 MeanShift 均值漂移”</strong>三步递进，看清每一代算法解决的核心痛点。</p>

<h2 data-block-id="b-ch10-8-kmeans-h2">1. 颜色空间的 K-means 聚类分割：迭代最近质心与空间碎片瓶颈</h2>
<p data-block-id="b-ch10-8-kmeans-p1">最基础的聚类分割方法是 <strong>K 均值聚类（K-means Clustering）</strong>：预先给定希望划分的区域类别数 $K$，在三维颜色空间（如 RGB 或感知均匀的 CIELAB）中初始化 $K$ 个聚类中心 $\boldsymbol{\mu}_1, \boldsymbol{\mu}_2, \ldots, \boldsymbol{\mu}_K$，随后反复交替执行极简的“两步迭代”直至簇中心不再变化：</p>
<ol data-block-id="b-ch10-8-kmeans-steps">
  <li><strong>最近质心归属（Assignment）</strong>：对图像中每一个像素的特征向量 $\mathbf{z}_i$，计算它到 $K$ 个中心的欧氏距离，将其归入距离最近的那一簇 $C_k$；</li>
  <li><strong>簇内均值更新（Update）</strong>：对每一簇 $C_k$，重新计算该簇名下所有像素特征的算术平均值，作为下一轮的新聚类中心 $\boldsymbol{\mu}_k = \frac{1}{|C_k|}\sum_{\mathbf{z}_i \in C_k}\mathbf{z}_i$。</li>
</ol>
${formula('b-ch10-8-kmeans-obj',H`\min_{\{C_k,\boldsymbol{\mu}_k\}_{k=1}^K}\; J = \sum_{k=1}^{K}\sum_{\mathbf{z}_i \in C_k} \bigl\|\mathbf{z}_i - \boldsymbol{\mu}_k\bigr\|_2^2`)}
<p data-block-id="b-ch10-8-kmeans-flaw">然而，直接把纯颜色空间的全局 K-means 用于自然照片（见下图 b，$K=5$）会暴露出两处明显短板：第一，由于<strong>完全忽略了像素的空间位置 $(x, y)$</strong>，远处水草与近处砂砾里颜色碰巧接近的像素会被统统划进同一簇，在画面各处散落成大量互不连通的细碎孤岛；第二，每轮迭代都要让全图 $N$ 个像素与全部 $K$ 个中心比距离（单轮耗时 $O(KN)$），当 $K$ 取几百个局部区域时计算开销急剧膨胀。</p>
${cf('b-ch10-slic-fig','ch10-kmeans-slic','纯颜色空间全局 K-means 聚类分割（K=5）与结合第 6 章 CIELAB 感知均匀色差和空间坐标的五维 SLIC 超像素分割对比')}

<h2 data-block-id="b-ch10-superpixel-heading">2. 引入空间位置约束的局部聚类：SLIC 超像素</h2>
<p data-block-id="b-ch10-slic-explain">怎样既保住 K-means 简单利落的迭代框架，又让聚出的区域在空间上紧凑成片、边缘严丝合缝贴紧物体轮廓？Achanta 等人（2012）提出的 <strong>SLIC（Simple Linear Iterative Clustering，简单线性迭代聚类）超像素算法</strong>（课本第 10 章收录）结合了第 6.2 节学过的 <strong>CIELAB 感知均匀颜色空间</strong>：</p>
<ul data-block-id="b-ch10-8-slic-points">
  <li><strong>“感知颜色 + 空间坐标”五维联合特征</strong>：把每个像素表示为五维向量 $\mathbf{z}_i = [L_i^*,\,a_i^*,\,b_i^*,\,x_i,\,y_i]^T$，按网格步长 $S = \sqrt{N / K}$ 在全图均匀撒下 $K$ 个初始种子（并微调至 $3\times 3$ 邻域内梯度最低处，避开边缘与噪点）。由于颜色差与像素坐标差的量纲不同，引入紧致度权重 $m$ 构造归一化五维距离：
  ${formula('b-ch10-slic-eq',H`D = \sqrt{d_{\mathrm{lab}}^2 + \left(\frac{m}{S}\right)^2 d_{xy}^2},\qquad d_{\mathrm{lab}} = \sqrt{(L_i^*-L_k^*)^2 + (a_i^*-a_k^*)^2 + (b_i^*-b_k^*)^2},\quad d_{xy} = \sqrt{(x_i-x_k)^2 + (y_i-y_k)^2}`)}
  其中 $m$ 越大，空间距离惩罚越重，生成的超像素形状越方正紧致；$m$ 越小，则越贴合复杂的颜色边界。</li>
  <li><strong>局部 $2S \times 2S$ 搜索将复杂度降至 $O(N)$</strong>：既然单个超像素的平均宽高只有 $S\times S$，它的归属像素绝不可能跑到天边去！因此 SLIC 规定<strong>每个聚类中心只在自身周围 $2S \times 2S$ 的局部方形窗口内搜索候选像素</strong>——每个像素每轮最多只被周围 $4$ 个种子检查，使单轮总复杂度从 $O(KN)$ 一举降为<strong>与超像素个数 $K$ 无关的 $O(N)$ 严格线性时间</strong>！如上图 (c)(d) 所示，SLIC 将几十万个离散像素浓缩成几百个贴合鱼鳍与鳞片边界的<strong>超像素（Superpixels）</strong>，大幅加速后续高层识别与图模型分割。</li>
</ul>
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

<h2 data-block-id="b-ch10-8-ms-h2">3. 无需预设类别数 $K$ 的密度峰值聚类：MeanShift（均值漂移）分割</h2>
<p data-block-id="b-ch10-8-ms-p1">尽管 SLIC 解决了空间紧致性和速度问题，但 K-means 家族始终留着两个先天假设：<strong>必须由人工预先指定聚成几类（$K$ 值）</strong>，而且倾向于把特征空间切成球形或等尺寸团块——面对一张陌生的自然场景照片，我们事先怎么知道画面里究竟有 $3$ 种物体还是 $9$ 种物体呢？</p>
<p data-block-id="b-ch10-8-ms-p2">Fukunaga 与 Hostetler（1975）提出、Comaniciu 与 Meer（2002）成功引入图像分割的 <strong>MeanShift（均值漂移）算法</strong>，用一种极其符合直觉的<strong>“无参数核密度爬山（Mode-Seeking）”</strong>机制彻底摆脱了对预设 $K$ 的依赖。不妨想象自己蒙着眼睛站在特征空间的山坡上想找山顶（样本分布最密集的峰值中心）：</p>
<ol data-block-id="b-ch10-8-ms-steps">
  <li><strong>画邻域球算重心</strong>：以当前特征点 $\mathbf{z}$ 为中心，画一个带宽半径为 $h$ 的超球窗口（图像分割中常对空间坐标 $(x,y)$ 设空间带宽 $h_s$、对颜色 $(L^*,a^*,b^*)$ 设颜色带宽 $h_r$），算出窗口内所有样本点的<strong>加权平均质心 $\mathbf{m}(\mathbf{z})$</strong>；</li>
  <li><strong>顺着均值漂移向量爬坡</strong>：窗口内哪一侧的样本点更稠密，平均质心 $\mathbf{m}(\mathbf{z})$ 就自然偏向哪一侧！从当前位置指向平均质心的位移向量 $\Delta\mathbf{z} = \mathbf{m}(\mathbf{z}) - \mathbf{z}$ 称为<strong>均值漂移向量（Mean Shift Vector）</strong>——数学上可以证明，它严格指向局部核密度估计（KDE）的<strong>梯度上升方向</strong>：
  ${formula('b-ch10-8-ms-eq',H`\mathbf{m}(\mathbf{z}) = \frac{\sum_{i \in \mathcal{N}_h(\mathbf{z})} K\!\left(\frac{\|\mathbf{z}_i - \mathbf{z}\|^2}{h^2}\right)\mathbf{z}_i}{\sum_{i \in \mathcal{N}_h(\mathbf{z})} K\!\left(\frac{\|\mathbf{z}_i - \mathbf{z}\|^2}{h^2}\right)},\qquad \Delta\mathbf{z} = \mathbf{m}(\mathbf{z}) - \mathbf{z}`)}</li>
  <li><strong>汇入同一峰顶即归为一类</strong>：令当前点跳到新重心 $\mathbf{z} \leftarrow \mathbf{m}(\mathbf{z})$，反复迭代直至步长 $\|\Delta\mathbf{z}\| \lt \varepsilon$ 登顶局部密度最高峰（见下图 a）。对图像中所有像素分别在 $(L^*, a^*, b^*, x, y)$ 五维空间执行这一爬山过程，<strong>凡是最终爬到同一个密度峰顶（或距离极近的峰顶）的像素，就自动归并成同一个分割区域</strong>！</li>
</ol>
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
<p data-block-id="b-ch10-9-graph-p2">式中 $\mathbb{I}[L_p \neq L_q]$ 在相邻像素 $p, q$ 被分进不同类别时取 $1$（产生割裂惩罚 $B_{p,q}$），分进同一类时取 $0$；系数 $\lambda \ge 0$ 控制边界平滑项的比重。绝妙的是，Boykov 与 Jolly 证明了只需把整幅图像构造成一张<strong>带权无向（或双向有向）网络图 $G = (V, E)$</strong>，上式就能与图上的“割（Cut）”一一对应：</p>
<ul data-block-id="b-ch10-9-links-list">
  <li><strong>顶点集合 $V = \mathcal{P} \cup \{S, T\}$</strong>：除了把每个像素当作一个普通节点外，额外设立两个超级终端节点——<strong>前景源点 $S$（Source）</strong>与<strong>背景汇点 $T$（Sink）</strong>。</li>
  <li><strong>终端边（T-links，连接每个像素 $p$ 与 $S$、$T$，编码区域项 $R_p$）</strong>：每个像素都有两条终端边 $(S, p)$ 和 $(p, T)$。注意这里极易弄反但一想就通的物理直觉：<strong>边越粗代表“越难被剪断”</strong>！如果某个像素被用户涂成了确定的前景种子（或颜色极像前景），我们就把连向源点 $S$ 的边 $(S, p)$ 设得极粗（硬种子直接赋无穷大 $\infty$），而把连向汇点 $T$ 的边 $(p, T)$ 设得极细（甚至为 $0$）——这样一来，最小割自然会优先切断细边 $(p, T)$，让像素 $p$ 稳稳留在前景源点 $S$ 这一侧！写成负对数似然惩罚 $R_p(L_p) = -\ln P(I_p \mid \theta_{L_p})$ 时，恰好令 $w(S, p) = R_p(\text{bg})$、$w(p, T) = R_p(\text{fg})$。</li>
  <li><strong>邻域边（N-links，连接 4-邻域或 8-邻域相邻像素 $p, q$，编码边界项 $\lambda B_{p,q}$）</strong>：相邻像素之间的亲和度边权随它们颜色差 $\|I_p - I_q\|_2$ 的增大呈指数衰减：
  ${formula('b-ch10-9-nlink-eq',H`B_{p,q} = \frac{1}{\|p - q\|_2}\exp\!\left(-\frac{\|I_p - I_q\|_2^2}{2\sigma^2}\right)`)}
  在颜色均匀的物体内部，$\|I_p - I_q\| \approx 0$，N-links <strong>又粗又结实</strong>（极难割断，自动消灭内部碎洞）；而在前景与背景交界的高反差边缘处，$\|I_p - I_q\|$ 很大，N-links 骤降得<strong>细如游丝</strong>，天然成为最省力的下刀位置！</li>
</ul>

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

cp('10-2','6','supervised-sam-segmentation','有监督语义分割与分割大模型 *','像素特征有监督分类 · U-Net 编码-解码与跳跃连接 · 提示式分割基础模型 SAM',reading(H`
<p data-block-id="b-ch10-2-6-hook">前面介绍的阈值、分水岭、聚类和图割都属于<strong>无监督或弱交互的低层分割算法</strong>——它们只依据当前这一张图里的明暗、颜色或梯度连续性来划界，并不具备关于“什么是细胞核、什么是道路、什么是行人”的高层语义先验。当目标内部花纹繁杂、阴影交错，或者需要按真实物理类别对像素自动归类（即<strong>语义分割，Semantic Segmentation</strong>，或区分同类不同个体的<strong>实例分割，Instance Segmentation</strong>）时，就需要借助带标注样本训练的<strong>有监督分割模型</strong>。</p>

<h2 data-block-id="b-ch10-2-6-trad-h2">1. 从传统像素级分类器到端到端卷积编码—解码</h2>
<p data-block-id="b-ch10-2-6-trad-p1">早期的有监督分割通常分两步走：先为每个像素（或每个 SLIC 超像素块）提取颜色、局部梯度、多方向滤波响应等手工特征拼成特征向量，再送入支持向量机（SVM）或随机森林逐点判断类别。这种做法受限于局部小窗口的视野——单看几个像素大小的灰色纹理块，分类器很难分辨它究竟是柏油路面还是大象背部。唯有把感受野扩大到全图尺度、同时又不丢失像素级精细边界，才能真正胜任复杂场景的语义分割。</p>

<h2 data-block-id="b-ch10-2-6-unet-h2">2. U-Net：用同尺度“跳跃连接”兼顾高层语义与精细边缘</h2>
<p data-block-id="b-ch10-2-6-unet-p1">2015 年 Ronneberger 等人针对生物医学显微图像提出的 <strong>U-Net</strong>（见下图 a），奠定了现代深度学习图像分割最经典的网络范式。整个网络呈对称的 U 字形，由左右两支协同组成：</p>
<ul data-block-id="b-ch10-2-6-unet-list">
  <li><strong>左侧编码器（收缩路径）</strong>：反复执行卷积与下采样池化，空间分辨率逐级减半（$H\times W \to H/2 \to H/4 \to \cdots$）、特征通道数逐级倍增，使深层瓶颈神经元拥有覆盖大片场景的上下文感受野，从而准确判断<strong>“画面里有什么类别”</strong>；</li>
  <li><strong>右侧解码器（扩张路径）与同尺度跳跃连接（Skip Connections）</strong>：经过多次下采样后，瓶颈特征图的空间分辨率已经很粗糙，若直接上采样放大，分割出的物体轮廓就会像低通滤波后一样圆钝模糊。U-Net 的点睛之笔是在每一层编码器与同分辨率解码器之间架起一条<strong>水平跳跃连接</strong>，将浅层尚未下采样、保留着锐利像素边界的特征图直接拼接（Concatenate）到解码器对应层，使网络既懂高层语义、又能贴着像素级真实边缘精确下刀。</li>
</ul>
${cf('b-ch10-2-6-fig','ch10-2-unet-sam-overview','有监督深度学习分割与视觉分割基础模型：(a) U-Net 对称编码器–解码器结构及补回浅层精细边缘的同尺度跳跃连接；(b) SAM 提示式分割基础模型架构与单点提示下的多粒度消歧掩膜输出')}

<h2 data-block-id="b-ch10-2-6-sam-h2">3. 分割一切大模型（SAM）：从封闭类别表到开放世界交互提示</h2>
<p data-block-id="b-ch10-2-6-sam-p1">U-Net、Mask R-CNN 等传统有监督模型在特定领域（如医学病理细胞核分割、自动驾驶街景）表现优异，但它们仍受限于<strong>封闭类别集合</strong>——训练时只标过 20 类物体，测试时遇到第 21 类新物体便无从下手。2023 年 Kirillov 等人提出的 <strong>SAM（Segment Anything Model）</strong>将自然语言大模型的“提示（Prompt）”范式引入图像分割，在逾 1100 万张图像、11 亿个掩膜（SA-1B 数据集）上预训练出一套通用的<strong>提示式分割基础模型</strong>（见上图 b）：</p>
<ol data-block-id="b-ch10-2-6-sam-list">
  <li><strong>重编码一次、轻解码多次的解耦架构</strong>：计算开销最大的视觉 Transformer（ViT）<strong>图像编码器</strong>对每幅输入图像只需运行一次生成特征嵌入；随后用户给出的前景/背景点击点、外围矩形框（类似 GrabCut 交互，但无需迭代图割）或粗掩膜由轻量的<strong>提示编码器</strong>转为提示向量，与图像特征一同送入<strong>轻量掩膜解码器</strong>，在数十毫秒内即可实时输出高质量分割掩膜。</li>
  <li><strong>多掩膜输出化解单点语义歧义</strong>：当用户在画面中的鸟喙（或行人的背包）上只点一个绿色前景点时，意图既可能是“只抠鸟喙”，也可能是“抠整只左鹦鹉”或“抠成对的两只鹦鹉”。SAM 并不会武断地只猜一个，而是<strong>同时输出局部部件、单个个体与整体组合共 3 个不同层级粒度的有效候选掩膜及置信度评分</strong>，交由下游任务或补点第二下提示瞬间锁定目标。</li>
</ol>
${reviewHeading('b-ch10-2-6-review')}
${quiz('unet-sam-quiz',H`关于深度学习语义分割网络 U-Net 与提示式分割基础模型 SAM，下列说法正确的是：`,['U-Net 中的水平跳跃连接（Skip Connections）主要是为了跳过所有卷积层以减少参数量，对分割边界精细度没有影响','U-Net 编码器在多次下采样提取高层语义时会损失空间位置精度，同尺度跳跃连接将编码器浅层的精细边缘特征直接拼接至解码器，从而恢复出紧贴真实轮廓的分割边界','SAM 在面对仅有一个前景点击点的提示时无法处理“局部部件 vs. 完整物体”的语义歧义，必须事先指定固定类别编号才能输出掩膜'],1,H`多次下采样虽然扩大了感受野，却牺牲了空间分辨率；U-Net 的<strong>同尺度跳跃连接</strong>把浅层高分辨率边缘细节直通输送给解码器与上采样语义特征融合，是消除边界模糊的核心设计。而 SAM 面向开放世界零样本分割，无需预定义类别编号，并通过同时预测多粒度候选掩膜优雅化解单点提示歧义。`)}
`));
