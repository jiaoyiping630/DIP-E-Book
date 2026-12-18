/* 第 11 章：特征提取 */
'use strict';

cp('11','0','ch11-intro','特征提取导读','从分割区域到紧凑数值描述 · 轮廓区域特征与局部不变量匹配',reading(H`
<p data-block-id="b-ch11-intro-lead">走完第 10 章的图像分割，计算机已经能够把目标所在的像素块或边缘轮廓从背景里圈出来；但对后续的<strong>自动测量、零件分类识别或跨视角图像拼接</strong>来说，直接抱着几千个原始像素坐标仍然寸步难行——同一个齿轮在传送带上平移几厘米、转过一个角度，或者相机稍微拉近一点，所有像素的坐标都会面目全非。<strong>特征提取（Feature Extraction）</strong>就是全书从“处理图像”走向“理解视觉内容”的最后一环：把冗长易变的像素集合，提炼成紧凑、稳定且尽量不受平移、旋转与尺度缩放干扰的数值向量（称为<strong>描述子 Descriptor</strong>）。</p>

<figure data-block-id="b-ch11-intro-svg" data-block-kind="object" class="reading-figure">
<svg viewBox="0 0 740 164" style="width:100%;max-width:730px;display:block;margin:0 auto;background:#fbfcfa;border:1px solid #dce4de;border-radius:8px" role="img" aria-label="第11章特征提取按是否依赖预先分割划分为形状特征与局部关键点匹配两大篇章">
  <g font-family="Segoe UI, system-ui, sans-serif" text-anchor="middle">
    <!-- Left Half: Post-segmentation shape features (11.1 - 11.3) -->
    <rect x="18" y="18" width="342" height="128" rx="7" fill="#edf6f3" stroke="#176d67" stroke-width="1.6"/>
    <text x="189" y="42" font-size="13" font-weight="700" fill="#176d67">上篇 · 基于已分割目标的形状特征（11.1–11.3）</text>
    <text x="189" y="61" font-size="10.8" fill="#3b6158">前提：已由第 10 章获得干净的二值目标掩膜</text>
    <line x1="36" y1="71" x2="342" y2="71" stroke="#cde0d9"/>
    <text x="189" y="91" font-size="11.2" fill="#223e37"><tspan font-weight="700">看外轮廓（11.1–11.2）</tspan>：Moore 边界追踪 → Freeman 链码</text>
    <text x="189" y="109" font-size="11" fill="#35584f">与形状数 · 多边形近似 · 极径标记 · 复数傅里叶描述子</text>
    <text x="189" y="131" font-size="11.2" fill="#223e37"><tspan font-weight="700">看实心区域（11.3）</tspan>：面积/周长/圆度 · 欧拉数 · Hu 不变矩</text>

    <!-- Right Half: Segmentation-free local features (11.4 - 11.5) -->
    <rect x="380" y="18" width="342" height="128" rx="7" fill="#f8f2ea" stroke="#bb653e" stroke-width="1.6"/>
    <text x="551" y="42" font-size="13" font-weight="700" fill="#9c4c27">下篇 · 免分割的局部关键点与匹配（11.4–11.5）</text>
    <text x="551" y="61" font-size="10.8" fill="#78533f">前提：复杂自然场景或存在局部遮挡，直接在灰度图上提取</text>
    <line x1="398" y1="71" x2="704" y2="71" stroke="#e6d5c8"/>
    <text x="551" y="91" font-size="11.2" fill="#473226"><tspan font-weight="700">找显著地标（11.4）</tspan>：克服直线孔径歧义 → FAST 极速角点</text>
    <text x="551" y="109" font-size="11" fill="#5e4537">· Harris 结构张量特征值角点 · MSER 最大稳定极值区域</text>
    <text x="551" y="131" font-size="11.2" fill="#473226"><tspan font-weight="700">建指纹配对（11.5）</tspan>：BRIEF 二值串 · SIFT 主方向梯度 · 比率匹配</text>
  </g>
</svg>
<figcaption>第 11 章上下两篇分工：目标能完整分割出来时量“整体轮廓与区域几何”（左）；场景复杂或有遮挡时抓“局部角点地标与邻域指纹”（右）</figcaption>
</figure>

<h2 data-block-id="b-ch11-intro-logic">什么时候用形状特征，什么时候用局部关键点？</h2>
<p data-block-id="b-ch11-intro-p1">初学者可以把本章的五节看作应对两类不同视觉工况的工具箱：</p>
<p data-block-id="b-ch11-intro-p2"><strong>工况一：背景可控、目标已被完整分割为独立连通块</strong>（例如工业流水线上的零件分拣、显微镜下的米粒与细胞统计）。此时既可以只沿着目标的<strong>一维闭合外边界</strong>提取特征——在 <a href="#chain-codes">11.1 节</a>用 Moore 追踪排好边界像素顺序，压成紧凑的 Freeman 方向链码，再通过一阶模差分和最小循环移位算出对起点与整步旋转不变的<strong>形状数</strong>；在 <a href="#boundary-descriptors">11.2 节</a>进一步用最小周长多边形（MPP）削去网格锯齿，或把二维边界坐标写成复数序列 $s(k)=x(k)+jy(k)$ 做一维 DFT，仅凭寥寥数个低频<strong>傅里叶描述子</strong>便能抓牢整体形状轮廓。也可以直接统计<strong>二维实心区域</strong>的所有内部像素——在 <a href="#region-features">11.3 节</a>计算面积、周长、圆度、不随橡皮膜拉伸改变的拓扑<strong>欧拉数（连通分量数减去孔洞数）</strong>，以及对平移、缩放和旋转均保持不变的归一化中心矩与 <strong>Hu 七阶不变矩</strong>。</p>
<p data-block-id="b-ch11-intro-p3"><strong>工况二：自然场景复杂多变、存在视角缩放或局部遮挡，根本无法预先把整个物体干净抠出来</strong>（例如把两张手持拍摄的风景照自动拼成全景图，或在杂乱桌面上认出被挡住一半的书封）。既然整体轮廓靠不住，我们就改走<strong>“检测局部关键点 → 生成局部邻域指纹 → 跨图配对校验”</strong>路线：<a href="#keypoints">11.4 节</a>首先解释为什么平坦区和单一直线边缘存在滑动“孔径歧义”，唯有在两个正交方向灰度都剧烈变化的<strong>角点（Corner）</strong>或斑块才能充当稳固地标，依次剖析像素环快速测试的 <strong>FAST</strong>、基于梯度结构张量双特征值的 <strong>Harris 角点</strong>以及抗仿射光照变化的 <strong>MSER</strong>；<a href="#local-descriptors">11.5 节</a>在每个关键点周围生成极具辨识度的局部描述子（轻量极速的二值点对比较串 <strong>BRIEF</strong>，与具备多尺度极值定位和梯度主方向对齐的经典 <strong>SIFT</strong>），最后用最近邻距离比检验（Lowe 比率准则）与几何变换内点筛选剔除误匹配，完成稳健的跨视角视觉关联。</p>

<h2 data-block-id="b-ch11-intro-goals">本章核心掌握目标</h2>
<ul>
  <li data-block-id="b-ch11-goal-1">理解形状“表示”与“描述子”的区别，能够按 4-方向或 8-方向约定写出闭合轮廓的 Freeman 链码、一阶模差分与唯一形状数。</li>
  <li data-block-id="b-ch11-goal-2">理解极径边界标记与复数轮廓傅里叶描述子的构造原理，明确平移、旋转、缩放在傅里叶描述子上的变换规律及低频截断平滑效应。</li>
  <li data-block-id="b-ch11-goal-3">掌握区域面积、周长、圆度、质心、中心矩以及拓扑欧拉数 $E = C - H$ 的计算方法。</li>
  <li data-block-id="b-ch11-goal-4">理解 Harris 结构张量两个特征值大小与“平坦区 / 边缘 / 角点”三类局部结构的对应关系，掌握 BRIEF 汉明距离匹配、SIFT 主方向旋转不变原理以及最近邻距离比筛选准则。</li>
</ul>

<h2 data-block-id="b-ch11-qp-heading">要点速览</h2>
<ul class="quick-points" data-block-id="b-ch11-qp-list">
  <li><strong>Moore 追踪与 Freeman 链码不变性</strong>：Moore 边界追踪需等到再次沿最初第一步有向边离开起点 $b_0$ 才停止（避免“8”字细腰提前截断）；Freeman 链码通过<strong>循环最小移位</strong>消除起点依赖、通过<strong>循环一阶模差分</strong>消除整步旋转影响，两者结合得到唯一的<strong>形状数</strong>。<a class="qp-ref" href="#chain-codes">11.1 节</a></li>
  <li><strong>复数傅里叶描述子</strong>：将有序二维边界坐标写成复数序列 $s(k)=x(k)+jy(k)$ 并求一维 DFT，仅保留低频项即可光滑近似宏观轮廓；轮廓平移只影响直流项 $a(0)$、缩放按比例缩放全体系数、旋转仅改变相位、改变起点只产生线性相移（不改变各谐波幅值）。<a class="qp-ref" href="#boundary-descriptors">11.2 节</a></li>
  <li><strong>区域几何、拓扑与不变矩</strong>：圆度 $4\pi A/P^2$ 衡量紧凑度（理想圆最大为 $1$）；拓扑<strong>欧拉数 $E = C - H$</strong>（连通分量数减孔洞数）在橡皮膜拉伸下保持不变；<strong>中心矩</strong>消除平移影响、<strong>归一化中心矩</strong>进一步消除尺度缩放影响、<strong>Hu 七阶不变矩</strong>同时具备平移、缩放与旋转不变性。<a class="qp-ref" href="#region-features">11.3 节</a></li>
  <li><strong>Harris 结构张量判别准则</strong>：单一直线边缘存在沿切向滑动的孔径歧义，角点在两个正交方向梯度均剧烈变化；考察局部梯度结构张量 $\mathbf{M}$ 的两个特征值 $\lambda_1,\lambda_2$——两者均小为<strong>平坦区</strong>、一大一小为<strong>边缘</strong>、<strong>两者均大为角点</strong>。<a class="qp-ref" href="#keypoints">11.4 节</a></li>
  <li><strong>局部描述子与稳健匹配</strong>：BRIEF 用局部点对灰度大小比较拼成二值位串，以汉明距离极速匹配但默认不抗旋转与大尺度缩放；SIFT 借 DoG 尺度空间极值获尺度不变性、借邻域梯度主方向对齐获旋转不变性，并用<strong>最近邻与次近邻距离比（Lowe 比率检验）</strong>筛除重复纹理引起的误匹配。<a class="qp-ref" href="#local-descriptors">11.5 节</a></li>
</ul>
`));

cp('11','1','chain-codes','边界追踪与链码','Moore 顺时针边界追踪 · Freeman 方向链码 · 一阶模差分与形状数',reading(H`
<p data-block-id="ch11-1-hook">经过第 10 章的分割，我们已经把感兴趣的目标从背景中分离出来，得到了它的像素集合或边缘点。但计算机要进一步完成<strong>测量、分类识别或跨视角匹配</strong>（例如判断传送带上的零件是六角螺母还是圆垫片，或者把两张照片拼接成全景图），不能直接拿成千上万个原始像素坐标去硬比，而必须把分割结果提炼成紧凑、稳定且富有判别力的数值属性——这就是第 11 章<strong>特征提取（Feature Extraction）</strong>的任务。本章分为上下两篇：第 11.1–11.3 节围绕已分割目标讨论<strong>边界与区域形状特征</strong>，第 11.4–11.5 节则面向无需预先分割图像的场景讨论<strong>局部关键点与特征匹配</strong>。</p>
<p data-block-id="b-d9b911463fb4417d">在研究形状时，我们常区分一对紧密衔接的概念：<strong>表示（Representation）</strong>关注怎样用更规整的数据结构组织目标（例如把无序边界像素排成有序闭合链码或多边形顶点），而<strong>描述子（Descriptor）</strong>则从表示中算出少量可量化比较的特征向量（例如周长、圆度、不变矩或形状数），并且希望这些特征对平移、缩放和旋转尽可能不敏感。</p>

<h2 data-block-id="ch11-1-moore">Moore 边界追踪：把无序掩膜排成有序轮廓</h2>
<p data-block-id="iq-20261108-moore-link">二值掩膜只告诉我们哪些像素是 <code>1</code>，并没有说明沿着轮廓走一圈的先后顺序。<strong>Moore 边界追踪算法</strong>用一套类似“左手扶着背景墙顺时针摸索”的局部规则，自动把单连通前景的外轮廓排成有序点列：先按从上到下、从左到右扫描找到最左上角的第一个前景点 $b_0$（它左侧的背景邻居记为回溯起点 $c_0$）；每到当前边界点 $b_k$，从它上一步进入之前的背景邻居 $c_k$ 开始，按顺时针次序逐一检查 $b_k$ 的 8-邻域——遇到的<strong>第一个前景像素</strong>就是下一个边界点 $b_{k+1}$，而紧挨在 $b_{k+1}$ 前面刚查过的那个背景像素就更新为新的回溯点 $c_{k+1}$。注意停止条件的一个关键细节：算法不能一碰到 $b_0$ 就立刻停下（否则在“8”字形单像素细腰处只走半圈就会提前截断），而必须等到<strong>再次在 $b_0$ 处沿着最初第一步的方向迈向 $b_1$</strong> 时才宣告整圈闭合。</p>

<h2 data-block-id="b-d6982e77fa184d89">Freeman 链码与起点、旋转归一化（形状数）</h2>
<p data-block-id="b-e68a80ed9b894f1e">一旦边界排成了有序点列，相邻两点只差一个网格步长，根本无需重复存储每个点的完整二维坐标 $(x,y)$——只需记录起点坐标，随后每一步用一个小整数标明迈步方向即可重建整条数字边界，这就是 1961 年提出的 <strong>Freeman 链码（Chain Code）</strong>。标准的 8-方向逆时针编码约定为：<code>0</code> 向右、<code>1</code> 右上、<code>2</code> 向上、<code>3</code> 左上、<code>4</code> 向左、<code>5</code> 左下、<code>6</code> 向下、<code>7</code> 右下（若采用 4-方向编码则用 <code>0, 1, 2, 3</code>）。实际图像往往先重采样到略粗的辅助网格上再编码，以免边界上单像素微小的锯齿抖动污染链码。</p>
${cf('b-2a4844716e984e9d','C11-1-019-02','轮廓重采样后的有序边界点与 8-方向 Freeman 链码示例')}
<p data-block-id="ch11-1-lab1-lead">下面先沿着示例轮廓的链码序列 <code>00056664442131</code> 逐点走完一圈，还可以展开 Moore 边界追踪探究面板，亲手修改二值像素观察有序链码是如何一步步生成的：</p>
${lab('chain-walk-lab','链码序列逐步追踪','移动点序号核对坐标与方向码；展开 Moore 探究可编辑二值形状并自动追踪生成链码。')}
<p data-block-id="b-fa9f64ab989d4330">原始链码虽然极其紧凑，但它直接受<strong>追踪起点</strong>和<strong>目标旋转角度</strong>的影响：换一个起点，同一条闭合轮廓的链码就会发生循环移位；把目标逆时针旋转 $45^\circ$（或 $90^\circ$），每个方向码又会整体加上一个常数偏移！我们分两步把这两个干扰统统消除：</p>
<ol data-block-id="ch11-1-norm-steps">
  <li><strong>一阶模差分消除整步旋转</strong>：不去记录绝对方向 $c_i$，改记相邻两步之间逆时针转过了几个方向单位（循环下标，首项与末项作差）：
  ${formula('b-4925f1535ca64e7b',H`d_i = (c_i - c_{i-1}) \bmod 8`)}
  例如正方形 4-方向链码 <code>1032</code> 旋转 $90^\circ$ 后变成 <code>2103</code>，两者的模 4 差分同样只记录四个 $90^\circ$ 拐角，整步方向偏移被彻底抵消。</li>
  <li><strong>最小循环整数消除起点依赖（形状数，Shape Number）</strong>：把闭合的一阶差分序列看作一个环，列出它所有可能的循环移位写法，挑出<strong>按十进制字典序最小</strong>的那一串，称为该边界的<strong>形状数（Shape Number，其位数称为阶）</strong>。这样无论从轮廓哪个顶点出发、也无论按网格对齐旋转多少个离散步，同一个形状都会收敛到唯一的形状数！（当然，若图像发生任意非整倍角度的连续旋转，重栅格化会改变阶梯像素个数，此时更适合采用下一节的傅里叶描述子。）</li>
</ol>
`)+lab('chain-lab','链码的起点与旋转归一化','沿用闭合链码序列 00056664442131，改变起点与整步方向偏移，比较原始链码、一阶差分与唯一形状数。')+reading(H`
${codeExample('b-second-chain-core', {
  title: '提取闭合边界并换算 8-方向 Freeman 链码',
  matlab: {
    filename: 'chain_demo.m',
    key: H`B = bwboundaries(BW, 8, 'noholes');
p = B{1}; delta = diff(p, 1, 1); % 相邻边界点的行列位移 [dy, dx]
dirs = [0 1; -1 1; -1 0; -1 -1; 0 -1; 1 -1; 1 0; 1 1]; % 0~7 方向表
[valid, idx] = ismember(delta, dirs, 'rows');
chain = idx(valid) - 1;`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
B = bwboundaries(BW, 8, 'noholes');
assert(~isempty(B), '图像中没有前景边界');
p = B{1}; delta = diff(p, 1, 1);
dirs = [0 1; -1 1; -1 0; -1 -1; 0 -1; 1 -1; 1 0; 1 1];
[valid, idx] = ismember(delta, dirs, 'rows');
chain = idx(valid) - 1;
disp(chain');
plot(p(:, 2), p(:, 1), '.-'); axis equal ij; title('有序追踪边界');`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}
`));

cp('11','2','boundary-descriptors','多边形、边界标记与傅里叶描述子','最小周长多边形（MPP） · 极径边界标记函数 · 复数轮廓傅里叶描述子',reading(H`
<p data-block-id="ch11-2-hook">拿到第 11.1 节追踪出的有序闭合边界点列 $(x_0, y_0), (x_1, y_1), \dots, (x_{K-1}, y_{K-1})$ 后，像素级的数字轮廓往往带着细碎的栅格阶梯，点数也动辄成百上千。怎样用更精炼的几何骨架或少量全局系数抓住轮廓的本质特征？下面沿着“几何折线近似 $\to$ 一维角度函数转换 $\to$ 复数频域截断”介绍三种经典的边界表示与描述方法。</p>

<h2 data-block-id="ch11-2-mpp">最小周长多边形（MPP）与一维边界标记函数 $r(\theta)$</h2>
<p data-block-id="b-f24e9e97a7ce4f99">最直观的简化是用折线代替曲折的像素阶梯，即<strong>多边形近似</strong>。为了在抹平栅格锯齿的同时不丢失真正的几何转角，一种经典的方法是<strong>最小周长多边形（Minimum-Perimeter Polygon, MPP）</strong>：沿着数字边界内外两侧砌出一圈宽度为一个网格单元的“空心走廊围墙”，再想象把一根闭合橡皮筋放进走廊通道里任其自然收缩绷紧——橡皮筋最终紧贴着内凸角（白墙拐点）和外凹角（黑墙拐点）折成的最短闭合多边形就是 MPP。网格单元越大，过滤掉的局部细节越多，留下的顶点越精简。</p>
<p data-block-id="b-3a3d7c5dd2424b45">第二条思路是降维：把二维平面上的闭合边界映射成一条一维波形曲线，称为<strong>边界标记函数（Signature）</strong>。最直观的做法是以目标质心为极坐标原点，记录从质心出发沿角度 $\theta \in [0, 2\pi)$ 到边界的距离 $r(\theta)$：</p>
<ul data-block-id="ch11-2-signature-props">
  <li><strong>几何辨识极其直观</strong>：圆心到圆周处处等距，因此圆的 $r(\theta)$ 是一条平坦的水平常数线；而正方形有四个向外突出的对角顶点，其 $r(\theta)$ 呈现整齐的四峰周期波！</li>
  <li><strong>变换归一化简单</strong>：因为参考点选在质心本身，目标平移完全不改变 $r(\theta)$；目标旋转只相当于把一维曲线沿横轴 $\theta$ 循环平移（取曲线最大值处对齐即可消除旋转）；目标缩放只改变纵轴幅值（将曲线归一化到 $[0, 1]$ 即可消除尺度差异）。</li>
</ul>
${cf('b-f1d39492eff446b7','C11-1-045-00','圆形与正方形的质心极径边界标记函数 r(θ) 对比')}

<h2 data-block-id="b-2c75e7eb081341db">复数轮廓的傅里叶描述子（Fourier Descriptors）</h2>
<p data-block-id="b-f6a129aa09c040b5">当物体轮廓存在较深凹湾甚至非星形结构时，从质心射出的一条射线可能会穿过边界好几次，使 $r(\theta)$ 变成多值函数。有没有一种无论轮廓多么复杂曲折都能单值无损编码、还能自由调节精细度的一维表示？答案是把平面当作<strong>复平面</strong>：将有序边界上的第 $k$ 个点 $(x[k], y[k])$ 直接写成一个复数 $s[k] = x[k] + j\,y[k]$（横坐标存实部、纵坐标存虚部，$k = 0, 1, \dots, K-1$），再对这串长度为 $K$ 的一维复数序列做第 4 章熟悉的<strong>一维离散傅里叶变换（DFT）</strong>：</p>
${formula('b-bd9bf04e99f14446',H`a[u] = \sum_{k=0}^{K-1} s[k]\,e^{-j2\pi uk/K},\qquad s[k] = \frac{1}{K}\sum_{u=0}^{K-1} a[u]\,e^{j2\pi uk/K}`)}
<p data-block-id="b-47527108a44a4a39">得到的频域复系数 $a[u]$ 就称为该边界的<strong>傅里叶描述子</strong>。注意这里的“频率 $u$”描述的是<strong>沿着轮廓走一圈时坐标随步号变化的快慢</strong>，每一项都有鲜明的几何分工：</p>
<ul data-block-id="ch11-2-fd-meaning">
  <li><strong>直流项 $a[0]$</strong>：等于所有边界点横、纵坐标之和，只决定轮廓<strong>整体摆在画布哪个位置</strong>（将 $a[0]$ 置零就等价于把轮廓移回原点，自动获得平移不变性）；</li>
  <li><strong>最低频对（$u = \pm 1$ 等两侧少量低频项）</strong>：像一对匀速旋转的圆周相量，勾勒出目标的<strong>圆/椭圆基本大轮廓与主朝向</strong>；</li>
  <li><strong>中高频项</strong>：逐步叠加出尖锐的转角、局部凹凸与细微锯齿。</li>
</ul>
${cf('b-18dcd543d6c340a0','C11-1-056-01','将二维闭合轮廓表示为复平面有序序列 s(k) = x(k) + jy(k)')}
<p data-block-id="b-50f11833567d407d">更令人惊喜的是，哪怕一条染色体或叶片轮廓有近三千个边界点，往往只需保留正负最低频的十几项系数（其余高频统统置零再做 IDFT），就能以不到 $1\%$ 的数据量平滑重建出几乎不失真的整体形状！同时，整体缩放只给所有 $|a[u]|$ 乘上常数因子（除以 $|a[1]|$ 即可归一化尺度），整体旋转和更换追踪起点只改变复系数的相位角而不改变幅值 $|a[u]|$。下面在交互实验中从仅留直流项开始，逐对增加保留的低频傅里叶描述子，亲眼看着一个静止质心如何“长”成圆滑椭圆、再一步步还原出目标轮廓的全部棱角：</p>
${lab('contour-process-lab','复数边界的 DFT 与重建','沿用闭合轮廓序列，从直流项开始逐步增加保留的低频系数对，观察轮廓如何由粗到细重建。')}
${codeExample('b-second-contour-core', {
  title: '复数轮廓构建与低频傅里叶描述子重建',
  matlab: {
    filename: 'contour_demo.m',
    key: H`B = bwboundaries(BW, 8, 'noholes'); p = B{1}(1:end-1, :); % 去掉重复闭合末点
z = p(:, 2) + 1i * p(:, 1);       % 构造复数轮廓序列 s = x + j*y
F = fft(z); N = numel(z);
k = (0:N-1)';
keep = min(k, N - k) <= 5;        % 仅保留直流与正负前 5 阶低频项
z_rec = ifft(F .* keep);          % 逆变换得到平滑近似轮廓`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
B = bwboundaries(BW, 8, 'noholes');
p = B{1}(1:end-1, :);
z = p(:, 2) + 1i * p(:, 1);
F = fft(z); N = numel(z);
k = (0:N-1)'; keep = min(k, N - k) <= 5;
z_rec = ifft(F .* keep);
plot(real(z), imag(z), 'k-', real(z_rec), imag(z_rec), 'r-', 'LineWidth', 1.5);
axis equal ij; legend('原始数字边界', '低频傅里叶重建');`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}
`));

cp('11','3','region-features','区域形状、矩与拓扑特征','面积、周长与圆度 · 质心与中心矩/不变矩 · 拓扑欧拉数',reading(H`
<p data-block-id="ch11-3-hook">前两节聚焦在目标的外圈轮廓线上；而在工业零件分拣、细胞形态学统计以及我们贯穿全书的<strong>米粒计数与品质筛查</strong>中，直接利用整个前景区域内部像素计算<strong>几何形状量、统计矩（Moments）与拓扑不变量</strong>往往更加稳健。它们能直观回答：这粒米有多大？长宽朝向如何？目标搬到画面另一角或放大一倍后，哪些描述数字能保持纹丝不动？目标内部有没有破损穿孔？</p>

<h2 data-block-id="ch11-3-geom">基础区域几何描述子：面积、周长与圆度</h2>
<p data-block-id="b-5b0c6c954ecc4dec">对已分割出的单个连通前景区域，最直接的两个基础测量是<strong>面积 $A$</strong>（区域内前景像素总数；若已知每个像素对应物理尺寸 $\Delta x \times \Delta y$，相乘即得真实毫米面积）和<strong>周长 $P$</strong>（沿外边界走一圈的长度，按 8-方向链码估算时水平/垂直步记 $1$、对角步记 $\sqrt{2}$）。把面积与周长按无量纲比例组合起来，就消除了目标整体放大缩小的影响，纯粹刻画形状的紧凑程度：</p>
${formula('b-a640ee7e65e6497c',H`C = \frac{P^2}{A},\qquad R = \frac{4\pi A}{P^2},\qquad d_{\mathrm{eq}} = 2\sqrt{\frac{A}{\pi}}`,'C 为紧致度（Compactness），R 为圆度（Circularity），d_eq 为等面积圆的等效直径。')}
<p data-block-id="b-5f615a465efe4559">在连续几何中，周长相同的闭合图形以正圆围出的面积最大，因此正圆的圆度达到理论上限 $R = 1$（紧致度取最小值 $4\pi$）；形状越狭长（如细长米粒）或边缘越曲折如星形，周长 $P$ 剧增而圆度 $R$ 显著趋向 $0$。此外，还常拟合一个与该区域具有相同二阶中心矩的等效椭圆，用椭圆焦距与长轴之比定义<strong>偏心率（Eccentricity，圆为 $0$，线段趋近 $1$）</strong>。</p>
${cf('b-fd1832802f4c430c','C11-1-071-00','结直肠病理组织切片及其腺体分割掩膜：可对每个独立连通区域提取面积、圆度与中心矩以定量筛查形态异常')}

<h2 data-block-id="b-a953724f611d4587">从原点矩、质心到平移与尺度不变矩</h2>
<p data-block-id="b-130202163800492d">借用力学中质量分布与转动惯量的概念，把像素值 $f(x,y)$（二值区域内取 $1$、外部取 $0$）看作点质量，$(p+q)$ 阶<strong>二维原点矩 $m_{pq}$</strong> 与区域的<strong>质心（Centroid）$(\bar{x}, \bar{y})$</strong> 定义为：</p>
${formula('b-641f53a034984439',H`m_{pq} = \sum_{x}\sum_{y} x^p y^q f(x,y),\qquad \bar{x} = \frac{m_{10}}{m_{00}},\qquad \bar{y} = \frac{m_{01}}{m_{00}}`)}
<p data-block-id="b-668d92e0fef24348">对二值区域，零阶矩 $m_{00}$ 就是像素面积 $A$，一阶矩除以面积就给出几何重心。不妨用三个前景像素 $(1,1), (2,1), (1,2)$ 口算检验：$m_{00} = 3$，$m_{10} = 1+2+1 = 4$，$m_{01} = 1+1+2 = 4$，故质心位于 $(\bar{x}, \bar{y}) = (4/3, 4/3)$（注意质心是连续实数坐标，不必落在整数网格点上）。如果我们把这三个点整体向右平移 $5$ 个像素，质心横坐标也随之变成 $19/3$，原点矩明显随位置改变；但只要把坐标原点<strong>挪到目标自己的质心 $(\bar{x}, \bar{y})$ 上</strong>，改算<strong>中心矩 $\mu_{pq}$</strong>，再除以面积的相应幂次得到<strong>归一化中心矩 $\eta_{pq}$</strong>：</p>
${formula('b-c5dfdb328f9045e6',H`\mu_{pq} = \sum_{x}\sum_{y} (x - \bar{x})^p (y - \bar{y})^q f(x,y),\qquad \eta_{pq} = \frac{\mu_{pq}}{\mu_{00}^{\,1 + (p+q)/2}}\;\;(p+q \ge 2)`)}
<p data-block-id="b-029392cf21764610">其中每个点相对于质心的偏移 $(x - \bar{x})$ 在平移时完全抵消，因此<strong>中心矩 $\mu_{pq}$ 天然具有平移不变性</strong>（二阶中心矩 $\mu_{20}, \mu_{02}, \mu_{11}$ 直接刻画目标沿横、纵方向的伸展方差与主轴倾角）；归一化中心矩 $\eta_{pq}$ 进一步抵消了均匀缩放带来的面积膨胀，获得<strong>尺度不变性</strong>。在此基础上，胡明奎（M.-K. Hu, 1962）利用二阶和三阶归一化中心矩构造出著名的 <strong>7 个 Hu 不变矩 $\phi_1 \sim \phi_7$</strong>，同时对<strong>平移、缩放、旋转（前 6 个还对镜像翻转）保持不变</strong>，成为刚体平面形状识别的经典基准。点击下方米粒区域并横向平移坐标，亲自验证原点矩如何改变而中心矩如何纹丝不动：</p>
${lab('region-moments-lab','像素怎样贡献面积和矩','点击米粒掩膜中的一个区域查看面积、质心与二阶矩；拖动平移滑块验证中心矩的平移不变性。')}

<h2 data-block-id="b-f1a64bb1c44643bf">拓扑特征：橡皮膜拉伸也不变的欧拉数</h2>
<p data-block-id="b-3f95282d9f8a4ce3">几何尺寸和角度在弹性形变下都会改变，而<strong>拓扑学（Topology）</strong>研究的是把图案画在橡皮膜上任意拉伸扭曲（只要不撕裂、不粘合）依然严格守恒的性质。对于二维二值区域，最核心的拓扑描述子是连通分量数 $C$ 与内部孔洞数 $H$ 之差，称为<strong>欧拉数（Euler Number）</strong>：</p>
${formula('ch11-3-euler',H`E = C - H`)}
<p data-block-id="b-2cb4815adab54b72">举个一目了然的字符识别例子：大写字母 <code>I</code> 或 <code>C</code> 是一个实心连通块、没有孔洞（$C=1, H=0 \Rightarrow E = 1$）；字母 <code>O</code> 或 <code>D</code> 围出了一个孔洞（$C=1, H=1 \Rightarrow E = 0$）；数字 <code>8</code> 或字母 <code>B</code> 含有上下两个孔洞（$C=1, H=2 \Rightarrow E = -1$）。即便手写字体歪斜变形，欧拉数也能瞬间把它们分进不同的拓扑大类；而在第 9.3 节形态学填孔前后核对欧拉数，还能立即确认有多少个内部孔洞被成功填平。</p>
<figure data-block-id="b-euler-svg-diagram" class="reading-figure">
<svg viewBox="0 0 680 172" role="img" aria-label="二维连通区域的欧拉数拓扑示例" style="width:100%;max-width:660px;height:auto;display:block;margin:0 auto;background:#fffdf8;border:1px solid #d8dfd8;border-radius:10px;padding:8px 6px">
  <g transform="translate(36,16)">
    <rect x="0" y="0" width="180" height="106" rx="10" fill="#f7f4ec" stroke="#d8dfd8"/>
    <rect x="52" y="21" width="76" height="64" rx="14" fill="#267b70"/>
    <text x="90" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2421">实心连通块（如 I、C）</text>
    <text x="90" y="147" text-anchor="middle" font-size="12.5" fill="#1d5e55">C = 1，H = 0  ⇒  E = 1</text>
  </g>
  <g transform="translate(250,16)">
    <rect x="0" y="0" width="180" height="106" rx="10" fill="#f7f4ec" stroke="#d8dfd8"/>
    <path d="M90 15 A38 38 0 1 1 89.9 15 Z M90 35 A18 18 0 1 0 90.1 35 Z" fill="#267b70" fill-rule="evenodd"/>
    <text x="90" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2421">单孔圆环（如 O、D）</text>
    <text x="90" y="147" text-anchor="middle" font-size="12.5" fill="#8b4d27">C = 1，H = 1  ⇒  E = 0</text>
  </g>
  <g transform="translate(464,16)">
    <rect x="0" y="0" width="180" height="106" rx="10" fill="#f7f4ec" stroke="#d8dfd8"/>
    <path d="M56 14 H124 A18 18 0 0 1 142 32 V74 A18 18 0 0 1 124 92 H56 A18 18 0 0 1 38 74 V32 A18 18 0 0 1 56 14 Z M70 53 A15 15 0 1 0 70.1 53 Z M110 53 A15 15 0 1 0 110.1 53 Z" fill="#267b70" fill-rule="evenodd"/>
    <text x="90" y="128" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2421">双孔区域（如 8、B）</text>
    <text x="90" y="147" text-anchor="middle" font-size="12.5" fill="#9c3f2d">C = 1，H = 2  ⇒  E = −1</text>
  </g>
</svg>
<figcaption>三种典型二维拓扑构型的连通分量数 C、孔洞数 H 与欧拉数 E = C − H 对照</figcaption>
</figure>
${codeExample('b-second-moments-core', {
  kind: 'library',
  title: '使用 regionprops 统计连通区域面积、质心、周长与欧拉数',
  matlab: {
    filename: 'moments_demo.m',
    key: H`CC = bwconncomp(BW, 8);
S = regionprops(CC, 'Area', 'Centroid', 'Perimeter', 'Circularity', 'EulerNumber');
[y, x] = find(BW);
cx = mean(x); cy = mean(y);
mu20 = sum((x - cx).^2); % 手算二阶水平中心矩`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
BW = I > 0.5;
CC = bwconncomp(BW, 8);
S = regionprops(CC, 'Area', 'Centroid', 'Perimeter', 'EulerNumber');
disp(struct2table(S));`,
    env: '代码需要 Image Processing Toolbox。'
  }
})}
`));

cp('11','4','keypoints','FAST、Harris 与稳定区域','局部孔径问题 · FAST 圆周连续弧检测 · Harris 结构张量与 MSER',reading(H`
<p data-block-id="ch11-4-hook">如果我们要把手机连拍的两张风景照自动拼接成一张宽幅全景图，或者让移动机器人在连续两帧视频里认出同一个路标，还能不能先做全图分割再算区域矩？往往行不通——不同视角下同一栋建筑一部分被树遮住、光照深浅不一，根本无法保证两张图分割出完全一致的闭合轮廓。解决跨视角对应的现代思路是<strong>局部特征（Local Features）</strong>：不强求分割整件物体，而是直接在灰度图上寻找一批<strong>局部结构鲜明、换个视角或亮度依然能被重复准确定位的锚点或小块</strong>，称为<strong>关键点（Keypoints / 兴趣点）</strong>。</p>
<p data-block-id="b-7ef76364dbee411e">什么样的局部窗口最适合当锚点？透过一个小窥视孔观察图像会有三种截然不同的体验：①落在<strong>平坦天空或白墙</strong>上，窗口往哪个方向移动看起来都一样，完全无法定位；②落在<strong>笔直屋檐边缘</strong>上，垂直跨过边缘变化剧烈，但<strong>顺着边缘方向滑动</strong>窗口内容依然不变（视觉上著名的“孔径问题”）；③唯有落在<strong>角点（Corner）或孤立斑点</strong>上，窗口无论朝哪个方向轻轻挪动都会引发显著灰度变化，从而在二维平面上把位置死死锁住！围绕这一直觉，下面依次介绍高速圆周测试法 <strong>FAST</strong>、经典自相关矩阵法 <strong>Harris</strong> 以及区域稳定性检测器 <strong>MSER</strong>。</p>

<h2 data-block-id="b-4a98f5a258e54348">FAST 角点检测：16 点离散圆周上的连续亮暗弧</h2>
<p data-block-id="b-30ce61dad90b4366">在实时视觉里程计（SLAM）等要求每秒处理几十帧视频的场景中，连求梯度卷积都嫌耗时。Rosten 与 Drummond（2006）提出的 <strong>FAST（Features from Accelerated Segment Test）</strong>完全不做导数卷积，只以候选像素 $p$（灰度 $I_p$）为圆心，检查半径为 $3$ 的 Bresenham 离散圆周上顺时针排列的 <strong>16 个像素</strong>：</p>
<ul data-block-id="ch11-4-fast-rule">
  <li>设定灰度差门限 $t$，在圆周 16 个点中寻找是否存在<strong>连续 $N$ 个点</strong>（工程上最常用 $N = 9$，即 <strong>FAST-9</strong>），它们的灰度<strong>全部显著亮于中心</strong>（$I_q > I_p + t$），或者<strong>全部显著暗于中心</strong>（$I_q < I_p - t$）。</li>
  <li>为什么这能揪出角点？想象一个直角亮屋角伸进暗背景里：以角点尖端为圆心画圆，圆周上大概有四分之三圈（约 12 个连续像素）落在外侧暗背景里，轻松跨过“连续 9 点全暗”的门槛；而直边两侧各占半圈（约 8 个点），平坦区更是没有点能越过阈值 $t$！（而且算法只需先抽查圆周上北、东、南、西即 $1, 5, 9, 13$ 号四个正交点：若连其中三个同时偏亮或偏暗都凑不齐，立刻就能提前淘汰 $90\%$ 以上的背景像素。）</li>
  <li>最后对通过测试的相邻候选点计算角点强度得分并执行<strong>非极大值抑制（NMS）</strong>，避免在同一个物理拐角周围扎堆检出一簇角点。</li>
</ul>
${cf('b-86bcf93b17ae48ac','C11-2-009-00','FAST 角点检测原理：在半径为 3 的 16 像素离散圆周上检验连续亮弧或暗弧')}
<p data-block-id="ch11-4-lab1-lead">在下方建筑图实验中点击天空平坦区、直窗框与屋角，调节阈值 $t$，逐一查看圆周 16 个位置的最长连续亮段/暗段长度：</p>
${lab('fast-ring-lab','检查 FAST 圆周上的连续段','点击建筑的平坦区、直边和角点，调节阈值 t，核对 16 像素圆周上的最长连续亮/暗弧是否达到 9。')}

<h2 data-block-id="b-0212e3c87bac4a6a">从 Moravec 到 Harris 角点：结构张量与特征值判据</h2>
<p data-block-id="b-7de1fe4de0b3497c">如果把“小窗口向任意方向挪动灰度都剧变”直接写成数学能量，Moravec（1980）最早检查窗口沿 8 个离散方向平移 1 像素的灰度平方差最小值；而 <strong>Harris 与 Stephens（1988）</strong>引入高斯加权窗 $w(x,y)$ 与一阶泰勒展开 $I(x+u, y+v) \approx I(x,y) + I_x u + I_y v$，将任意微小连续位移 $(u,v)$ 引起的<strong>窗口灰度平方差之和（SSD）</strong>化简为一个漂亮的二维二次型：</p>
${formula('b-0418c22453f54160',H`E(u,v) = \sum_{x,y} w(x,y)\bigl[I(x+u, y+v) - I(x,y)\bigr]^2 \approx \begin{bmatrix} u & v \end{bmatrix} M \begin{bmatrix} u \\ v \end{bmatrix},\qquad M = \sum_{x,y} w(x,y)\begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}`)}
<p data-block-id="b-b7583652b6fb4603">$2 \times 2$ 实对称矩阵 $M$ 称为局部<strong>结构张量（Structure Tensor / 自相关矩阵）</strong>——注意求和号 $\sum w(x,y)$ 绝不可省，因为单个像素点的梯度外积秩至多为 $1$，只有汇总整个局部窗口内不同方向的梯度，矩阵 $M$ 才能反映两条正交边缘的交汇！令 $\lambda_1, \lambda_2$ 为 $M$ 的两个非负特征值，它们恰好度量了局部灰度变化最快和最慢两个正交主方向上的曲率强度：</p>
<ul data-block-id="ch11-4-eigen-cases">
  <li><strong>$\lambda_1 \approx 0,\; \lambda_2 \approx 0$（平坦区域）</strong>：$E(u,v)$ 朝任何方向都很平坦，没有明显梯度；</li>
  <li><strong>$\lambda_1 \gg \lambda_2 \approx 0$（直线边缘）</strong>：跨过边缘方向剧变（$\lambda_1$ 大），顺着边缘方向几乎不变（$\lambda_2$ 小）；</li>
  <li><strong>$\lambda_1, \lambda_2$ 同时很大且量级相当（角点！）</strong>：等误差椭圆短小紧凑，窗口无论往哪个方向偏离都会引起 $E(u,v)$ 陡增。</li>
</ul>
<p data-block-id="b-a8e41e7f115a47fd">为了免去逐像素开方求特征值的开销，Harris 利用线性代数恒等式 $\det M = \lambda_1\lambda_2$ 与 $\operatorname{tr} M = \lambda_1 + \lambda_2$，直接定义<strong>角点响应函数</strong>：</p>
${formula('ch11-4-harris-r',H`R = \det M - k\,(\operatorname{tr} M)^2 = \lambda_1\lambda_2 - k(\lambda_1 + \lambda_2)^2,\qquad k \in [0.04,\, 0.06]`)}
<p data-block-id="ch11-4-harris-lead">当两特征值都大时 $\det M$ 占优，$R$ 呈现很大的正峰（角点）；当只有一个特征值大时第二项占优，$R < 0$（边缘）；当两者都小时 $|R|$ 接近 $0$（平坦区）。而且由于特征值与坐标系旋转无关，Harris 角点天然具有<strong>旋转不变性</strong>与对整体灰度加常数的光照不变性（但固定窗口尺寸使它不具备尺度不变性——放大图像后原本尖锐的角在同尺寸小窗里可能退化成平缓圆弧边缘）。在下方实验中点击建筑图不同部位读取 $(\lambda_1, \lambda_2)$，并可展开窗口平移误差曲面探究：</p>
`)+lab('harris-lab','建筑图像的 Harris 角点响应','调节统计窗口与响应阈值，点击图像读取局部结构张量特征值 (λ₁, λ₂)，并对照窗口平移灰度差探究。')+reading(H`
<h2 data-block-id="b-833800c7c81f4551">最大稳定极值区域（MSER）：跨阈值扫掠中的稳态斑块</h2>
<p data-block-id="b-c49250e24abe4431">除了点状角点，车牌字符、招牌标志等对比鲜明的闭合斑块也是极佳的跨视角锚点。<strong>MSER（Maximally Stable Extremal Regions）</strong>像第 10.6 节分水岭漫水一样，让二值化阈值 $T$ 从 $0$ 一级级扫到 $255$，持续跟踪每个连通暗区域（及反相亮区域）的面积 $A(T)$ 随阈值升高的扩张速度 $|A(T+\Delta) - A(T-\Delta)| / A(T)$：对于边界对比度陡峭的稳定区域（例如白底上的黑字），阈值在很大一段区间内连续升高时，水流被陡峭边缘挡住，区域面积几乎不变（如连续三个阈值下面积为 $100 \to 102 \to 105$，相对变化率仅约 $5\%$）；直到阈值漫过边缘才突然并入大背景（如 $50 \to 100 \to 220$）。MSER 挑选面积相对变化率取局部极小值的连通区域输出，对透视仿射形变和光照单调变化都具有出色的稳定性。</p>
${codeExample('b-second-corners-core', {
  kind: 'library',
  title: 'MATLAB 中的 FAST、Harris 与 MSER 特征检测',
  matlab: {
    filename: 'corners_demo.m',
    key: H`ptsFAST   = detectFASTFeatures(I);
ptsHarris = detectHarrisFeatures(I);
regMSER   = detectMSERFeatures(I);`,
    full: H`clear; close all;
file = '输入图片.png'; % 修改为自己的图片路径
I = im2double(imread(file));
if size(I, 3) == 3, I = rgb2gray(I); end
ptsFAST   = detectFASTFeatures(I);
ptsHarris = detectHarrisFeatures(I);
regMSER   = detectMSERFeatures(I);
subplot(1, 3, 1); imshow(I); hold on; plot(ptsFAST.selectStrongest(100));   title('FAST 角点');
subplot(1, 3, 2); imshow(I); hold on; plot(ptsHarris.selectStrongest(100)); title('Harris 角点');
subplot(1, 3, 3); imshow(I); hold on; plot(regMSER);                        title('MSER 稳定区域');`,
    env: '代码需要 Image Processing Toolbox 与 Computer Vision Toolbox。'
  }
})}
`));

cp('11','5','local-descriptors','局部描述与特征匹配','BRIEF 二值描述与汉明距离 · SIFT 尺度旋转不变描述 · 比率检验与几何验证',reading(H`
<p data-block-id="ch11-5-hook">第 11.4 节的关键点检测器帮我们在左图找到了 200 个角点，在右图也找到了 200 个角点——接下来的问题是：<strong>左图第 17 号角点究竟对应右图里的哪一个角点？</strong>只比单个像素灰度毫无意义；直接拿周围 $16 \times 16$ 原始像素块相减，只要相机稍微歪一点头、转个角度或变暗一点就会全盘错位。为此，我们必须为每个关键点的局部邻域提炼一张既富有辨识度、又能抵御光照与几何变化的“数字身份证”，即<strong>局部描述子（Local Descriptor）</strong>，再结合特征距离与全局几何约束完成可靠匹配。</p>

<h2 data-block-id="b-9f74ec1bfdc14a2a">轻量二值描述子（BRIEF）与汉明距离</h2>
<p data-block-id="b-a40f0fd6f914409c">一类追求极致速度的现代描述子（如 BRIEF、ORB）观察到一个简单事实：哪怕照片整体变亮或变暗，邻域内“像素 $p_i$ 比像素 $q_i$ 更亮还是更暗”的<strong>相对大小关系</strong>通常保持不变。因此，先对邻域做轻微平滑降噪，再按固定采样图案挑出 $n$ 对像素（如 128 对或 256 对；教学实验简化展示 8 对）：若第 $i$ 对满足 $I(p_i) < I(q_i)$ 就记比特 <code>1</code>，否则记比特 <code>0</code>，串起来便得到一串紧凑的二进制位串！</p>
<p data-block-id="b-second-descriptor-example">比较两串等长二进制位串有多像，无需做浮点乘法，只需按位异或（XOR）后数一数有几位不同——这就是<strong>汉明距离（Hamming Distance）</strong>（例如 <code>10110010</code> 与 <code>10100011</code> 仅有第 4、第 8 位不同，汉明距离为 $2$，一条 CPU 硬件指令即可算完）。但局部外观相似就一定代表同一个三维物理位置吗？在下方实验中点击左图建筑立面上的窗户角点，对比右图真实平移对应点与旁边另一扇相似窗户的 8 位描述子与汉明距离，亲自体验<strong>重复纹理造成的匹配歧义</strong>：</p>
${lab('descriptor-compare-lab','同源双图的描述与对应','在左图选择参考位置，对比右图真实平移对应与邻近重复窗户候选点的八位二值描述、汉明距离及位置误差。')}

<h2 data-block-id="b-e475774cee9e434b">梯度统计描述子标杆：SIFT 的尺度与旋转不变设计</h2>
<p data-block-id="b-edc3637be4ce4da2">当两幅图像不仅有平移，还存在大幅度的<strong>拉远拉近（尺度缩放）与相机旋转</strong>时，固定尺寸的 FAST/Harris 和无主方向的原始 BRIEF 就会失效。David Lowe（2004）提出的 <strong>SIFT（尺度不变特征变换，Scale-Invariant Feature Transform）</strong>完整打通了多尺度检测与稳健梯度描述的经典闭环：</p>
<ol data-block-id="ch11-5-sift-steps">
  <li><strong>尺度空间极值检测</strong>：构建多组八度（Octaves）高斯金字塔并相邻相减得到 <strong>DoG（高斯差分）尺度空间</strong>；将每个点与同层周围 8 邻域及上下相邻两尺度的 $9 \times 2$ 个点共 <strong>26 个时空邻居</strong>比大小，寻找同时在空间位置与特征尺度 $\sigma^*$ 上取极值的斑点，再剔除低对比度噪点和不稳定边缘点。</li>
  <li><strong>局部主方向对齐（赋予旋转不变性）</strong>：在关键点特征尺度 $\sigma^*$ 对应的邻域内统计梯度方向直方图（36 柱覆盖 $360^\circ$），将最高峰方向定为该关键点的<strong>主方向 $\theta^*$</strong>；后续提取描述子时先把局部坐标轴旋转到与 $\theta^*$ 对齐——相机不管转多少度，相对主方向的局部结构始终朝向一致！</li>
  <li><strong>$4 \times 4 \times 8 = 128$ 维梯度方向直方图描述子</strong>：将关键点周围对齐后的邻域划分为 $4 \times 4 = 16$ 个子块，在每个子块内按 8 个方向柱累加高斯加权的梯度幅值，拼成一个 $16 \times 8 = 128$ 维特征向量；最后将向量做单位长度归一化（抵消线性对比度变化）并截断过大分量（减轻局部高光饱和干扰）。</li>
</ol>

<h2 data-block-id="b-60e8196d966f401b">比率检验与全局几何一致性验证</h2>
<p data-block-id="b-320f8534679b4801">拿到两幅图的描述子集合后，怎样滤除像刚才“整排相同窗户”那样的张冠李戴？工程上采用两道防线层层把关：</p>
<ul data-block-id="ch11-5-matching-guards">
  <li><strong>最近邻距离比检验（Lowe's Ratio Test）</strong>：为左图特征在右图寻找距离最近的冠军候选 $d_1$ 和亚军候选 $d_2$。如果这是一个独一无二的特征，$d_1$ 会远小于 $d_2$；如果它是一扇与十几个邻居长得一模一样的窗户，$d_1$ 和 $d_2$ 就会非常接近（$d_1 / d_2 \approx 1$）。因此只保留满足 $d_1 / d_2 < \tau$（如 $\tau = 0.7 \sim 0.8$）的无歧义匹配对！</li>
  <li><strong>全局几何模型验证（如仿射/单应变换 + RANSAC）</strong>：即便偶有漏网的错配点对，同一刚体平面或场景的正确匹配点对必定共同服从同一个二维几何变换（如平移、仿射或透视单应矩阵 $H$），而错配外点（Outliers）则东一榔头西一棒槌。通过随机抽样一致算法（RANSAC）拟合几何变换并剔除外点，最终留下的内点（Inliers）就能稳健支撑图像拼接、目标定位与三维重建。</li>
</ul>
${table('b-9041ded953174a06',['流水线阶段','核心任务与代表方法','输出形式','解决的关键问题'],[['1. 关键点检测','FAST / Harris / DoG / MSER','二维坐标（及特征尺度）','避开平坦区与直边孔径歧义，跨图可重复定位'],['2. 局部描述','BRIEF 二值串 / SIFT 128维向量 / SURF','紧凑位串或归一化浮点向量','对亮度变化、旋转、尺度及轻微视角形变保持稳定'],['3. 初步匹配','汉明距离 / 欧氏距离 + 最近邻比率检验','高区分度候选匹配点对','以 d₁/d₂ < τ 淘汰重复纹理造成的模糊多解'],['4. 几何验证','RANSAC 拟合仿射或透视变换','满足全局几何一致的内点集','彻底剔除局部外观酷似但物理位置错误的离群误配']])}
${quiz('feature-matching','在满是相同规格窗户的建筑立面上，两处局部窗口算出的描述子距离非常小，能否仅凭这一点断言它们是同一个物理窗户？',['完全足够','不够，重复纹理会导致多处外观高度相似，还需结合最近邻距离比筛选与全局几何变换验证'],1,'局部描述子只衡量邻域外观像不像；面对规则重复结构时必须借助比率检验（排除次近邻过近的歧义点）以及跨图几何一致性模型（如仿射或单应变换）共同确认对应关系。')}
${codeExample('b-second-matching-core', {
  kind: 'library',
  title: '局部特征提取、比率匹配与几何内点筛选（以 SURF 为例）',
  matlab: {
    filename: 'matching_demo.m',
    key: H`p1 = detectSURFFeatures(I1); p2 = detectSURFFeatures(I2);
[f1, v1] = extractFeatures(I1, p1);
[f2, v2] = extractFeatures(I2, p2);
pairs = matchFeatures(f1, f2, 'Unique', true, 'MaxRatio', 0.7); % 距离比检验
a = v1(pairs(:, 1)); b = v2(pairs(:, 2));`,
    full: H`clear; close all;
I1 = imread('第一幅图片.png'); I2 = imread('第二幅图片.png');
if size(I1, 3) == 3, I1 = rgb2gray(I1); end
if size(I2, 3) == 3, I2 = rgb2gray(I2); end
p1 = detectSURFFeatures(I1); p2 = detectSURFFeatures(I2);
[f1, v1] = extractFeatures(I1, p1);
[f2, v2] = extractFeatures(I2, p2);
pairs = matchFeatures(f1, f2, 'Unique', true, 'MaxRatio', 0.7);
a = v1(pairs(:, 1)); b = v2(pairs(:, 2));
showMatchedFeatures(I1, I2, a, b, 'montage'); title('比率检验后的初步匹配');
if size(pairs, 1) >= 3
    [tform, inliers, status] = estimateGeometricTransform2D(a, b, 'affine');
    if status == 0
        figure; showMatchedFeatures(I1, I2, a(inliers), b(inliers), 'montage');
        title('RANSAC 仿射几何验证后的内点');
    end
end`,
    env: '代码需要 Image Processing Toolbox 与 Computer Vision Toolbox。'
  }
})}
`));
