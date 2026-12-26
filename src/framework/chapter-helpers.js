/* 全书章节编写共用标准组件宏与注册表 */
'use strict';
const H = String.raw;
const COURSE_TREE = [
  { id: '1', title: '绪论' },
  { id: '2', title: '数字图像基础' },
  {
    id: '3',
    title: '灰度变换与空间滤波',
    subchapters: [
      { id: '3-1', title: '灰度变换' },
      { id: '3-2', title: '空间滤波' }
    ]
  },
  {
    id: '4',
    title: '频率域滤波',
    subchapters: [
      { id: '4-1', title: '频率域理论基础' },
      { id: '4-2', title: '图像的频率域滤波' }
    ]
  },
  { id: '5', title: '图像复原与重建' },
  { id: '6', title: '彩色图像处理' },
  { id: '7', title: '小波与其他图像变换' },
  { id: '8', title: '图像压缩与数字水印' },
  { id: '9', title: '形态学运算' },
  {
    id: '10',
    title: '图像分割',
    subchapters: [
      { id: '10-1', title: '点、线与边缘' },
      { id: '10-2', title: '区域分割' },
      { id: '10-3', title: '目标检测与实例分割' }
    ]
  },
  {
    id: '11',
    title: '特征提取与匹配',
    subchapters: [
      { id: '11-1', title: '边界、轮廓与形状' },
      { id: '11-2', title: '关键点检测与描述' },
      { id: '11-3', title: '图像全局特征' },
      { id: '11-4', title: '特征匹配' }
    ]
  },
  { id: '12', title: '相机模型与立体视觉基础' },
  { id: '13', title: '视频与运动分析' },
  { id: '14', title: '图像生成基础' }
];

const COURSE_CHAPTERS = [];
for (const c of COURSE_TREE) {
  COURSE_CHAPTERS.push({ id: c.id, title: c.title, rootId: c.id, rootTitle: c.title, isSub: false });
  if (c.subchapters) {
    for (const sc of c.subchapters) {
      COURSE_CHAPTERS.push({ id: sc.id, title: sc.title, rootId: c.id, rootTitle: c.title, isSub: true });
    }
  }
}

const COURSE_NEW = [];
let COURSE_OVERVIEW_FACTORY = null;
window.BOOK_CODE_EXAMPLES = window.BOOK_CODE_EXAMPLES || new Map();

function registerOverview(factory) {
  COURSE_OVERVIEW_FACTORY = factory;
}

function cp(ch, num, id, title, source, body) {
  const meta = COURSE_CHAPTERS.find(c => c.id === ch);
  const isIntro = String(num) === '0';
  COURSE_NEW.push({
    chapter: ch,
    rootChapter: meta ? meta.rootId : ch,
    id,
    num: ch + '.' + num,
    title,
    navTitle: isIntro ? '章节导读' : title,
    group: meta && meta.isSub
      ? `第${meta.rootId}章 ${meta.rootTitle} · 第${meta.id}章 ${meta.title}`
      : `第${ch}章 · ${meta ? meta.title : ''}`,
    source,
    body: () => body
  });
}

const codeEsc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

// 1. 标准图件（静态位图 / GIF / 矢量 SVG）
const assetFigure = (bid, key, label = '') => {
  const text = label || BOOK_ASSETS[key].label;
  const clean = text.replace(/[。．.]$/, '');
  return `<figure data-block-id="${bid}" class="reading-figure"><img data-asset="${key}" alt="${clean}"><figcaption>${clean}</figcaption></figure>`;
};
const cf = (bid, id, description = '') => assetFigure(bid, id, description || BOOK_ASSETS[id].label);
const svgFigure = (bid, svgHtml, caption = '') =>
  `<figure data-block-id="${bid}" data-block-kind="object" class="reading-figure">${svgHtml}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;

// 2. 标准独立公式
const formula = (bid, tex, note = '') =>
  `<div data-block-id="${bid}" data-block-kind="formula" class="formula">\\[${tex}\\]${note ? `<div class="equation-note">${note}</div>` : ''}</div>`;

// 3. 两类标准提示/扩展框（callout 主线要点提示常显 / disclosure 补充扩展阅读默认折叠；extBox 兼容别名亦映射为折叠框）
const callout = (bid, title, text) =>
  `<aside data-block-id="${bid}" class="callout"><strong>${title}</strong>${text}</aside>`;
const disclosure = (title, body, bid = '') =>
  `<details${bid ? ` data-block-id="${bid}"` : ''}><summary>${title}</summary><div class="detail-body">${body}</div></details>`;
const extBox = (bid, title, text) =>
  disclosure(title, /^\s*</.test(text) ? text : `<p>${text}</p>`, bid);

// 4. 标准数据与对比表格
const table = (bid, heads, rows) =>
  `<div class="data-wrap"><table data-block-id="${bid}" class="data-table"><thead><tr>${heads.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// 5. 标准交互式实验容器
const lab = (id, title, question) =>
  `<section data-block-id="lab-${id}" data-block-kind="object" class="lab" id="${id}"><div class="lab-head"><h3><span class="lab-tag">实验</span>${title}</h3><button data-reset="${id}">重置实验</button></div><div class="lab-body"><p class="question">${question}</p><div class="lab-mount"></div></div></section>`;

// 6. 标准客观自测题（单选/判断，点击选项即时反馈，支持题干内嵌图表）
const quiz = (id, question, options, answer, explain) => {
  const qHtml = /<(?:div|figure|pre|table|ul|ol|p)\b/i.test(question) ? `<div class="quiz-question">${question}</div>` : `<p>${question}</p>`;
  return `<section data-block-id="quiz-${id}" data-block-kind="object" class="quiz" data-quiz="${id}" data-answer="${answer}"><h3>自测</h3>${qHtml}<div class="quiz-options">${options.map((x, i) => `<button data-choice="${i}">${String.fromCharCode(65 + i)}. ${x}</button>`).join('')}</div><div class="quiz-feedback" role="status"></div><template>${explain}</template></section>`;
};

// 7. 标准富媒体显隐解答题（支持手算、表格、SVG/图片作图、双语代码解析）
const exercise = (id, { badge = '思考与练习', title = '动手推演与思考', prompt = '', hint = '', answer = '' } = {}) =>
  `<section data-block-id="exercise-${id}" data-block-kind="object" class="exercise" id="exercise-${id}" data-exercise="${id}">` +
  `<div class="exercise-head"><h3><span class="exercise-badge">${badge}</span>${title}</h3></div>` +
  `<div class="exercise-prompt">${prompt}</div>` +
  `<div class="exercise-actions">` +
  (hint ? `<button type="button" class="exercise-hint-btn" data-toggle-hint aria-expanded="false">查看提示</button>` : '') +
  `<button type="button" class="primary exercise-ans-btn" data-toggle-answer aria-expanded="false">显示参考答案</button>` +
  `</div>` +
  (hint ? `<div class="exercise-hint" hidden>${hint}</div>` : '') +
  `<div class="exercise-answer" hidden><div class="exercise-answer-label">参考解答</div><div class="exercise-answer-body">${answer}</div></div>` +
  `</section>`;

// 8. 标准双语“关键代码 → 完整实验脚本弹窗”组件（支持 MATLAB / Python 全局切换）
function normalizeLangSpec(raw, lang, fallbackNote = '') {
  if (!raw) return null;
  if (typeof raw === 'string') return { key: raw.trim(), full: '', env: '', note: fallbackNote, filename: lang === 'python' ? 'demo_script.py' : 'demo_script.m' };
  return {
    key: String(raw.key || '').trim(),
    full: String(raw.full || '').trim(),
    env: String(raw.env || '').trim(),
    note: String(raw.note ?? fallbackNote ?? '').trim(),
    filename: String(raw.filename || (lang === 'python' ? 'demo_script.py' : 'demo_script.m')).trim()
  };
}

function codeExample(bid, spec = {}) {
  const kind = spec.kind === 'library' ? 'library' : 'core';
  const badge = spec.badge || (kind === 'library' ? '库函数使用' : '核心代码');
  const title = spec.title || (kind === 'library' ? '内置库函数调用示例' : '核心算法实现');
  const matlab = normalizeLangSpec(spec.matlab, 'matlab', spec.note || '');
  const python = normalizeLangSpec(spec.python, 'python', spec.pythonNote || '');
  const normalized = { id: bid, kind, badge, title, matlab, python };
  window.BOOK_CODE_EXAMPLES.set(bid, normalized);

  const hasBoth = !!(matlab && python);
  const defaultLang = matlab ? 'matlab' : 'python';
  const cur = normalized[defaultLang] || { key: '', full: '', note: '' };
  const langControl = hasBoth
    ? `<div class="code-lang-switch" role="group" aria-label="代码语言切换"><button type="button" data-code-lang="matlab" class="active">MATLAB</button><button type="button" data-code-lang="python">Python</button></div>`
    : `<span class="code-lang-single">${defaultLang === 'matlab' ? 'MATLAB' : 'Python'}</span>`;
  const hasAnyFull = !!((matlab && matlab.full) || (python && python.full));
  const fullBtn = hasAnyFull
    ? `<button type="button" class="code-tool-btn code-open-full" data-open-full="${bid}"${cur.full ? '' : ' hidden'}>完整脚本 ↗</button>`
    : '';

  return `<section data-block-id="${bid}" data-block-kind="object" class="code-card${kind === 'library' ? ' is-library' : ''}" data-code-example="${bid}" data-code-kind="${kind}">` +
    `<div class="code-card-head">` +
    `<div class="code-card-title"><span class="code-badge">${badge}</span><strong>${title}</strong></div>` +
    `<div class="code-card-tools">${langControl}<button type="button" class="code-tool-btn" data-copy-key="${bid}">复制</button>${fullBtn}</div>` +
    `</div>` +
    `<pre class="code-key-pre" data-key-pre="${bid}">${codeEsc(cur.key)}</pre>` +
    `<p class="key-code-note" data-key-note="${bid}"${cur.note ? '' : ' hidden'}>${cur.note}</p>` +
    `</section>`;
}

// 库函数调用专用快捷宏、课后复习栏目标题与兼容别名
const libraryCode = (bid, spec = {}) => codeExample(bid, { ...spec, kind: 'library' });
const keyCode = (bid, title, code, note = '') => codeExample(bid, { title, matlab: { key: code, note } });
const reviewHeading = (bid = 'b-section-review') => `<h2 data-block-id="${bid}" class="review-heading">课后复习</h2>`;
const reading = s => `<div class="reading">${s}</div>`;
