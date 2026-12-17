/* 全书章节编写共用辅助函数与注册表 */
'use strict';
const H = String.raw;
const COURSE_CHAPTERS = [
  ['1','绪论'],['2','数字图像基础'],['3','灰度变换与空间滤波'],['4','频率域滤波'],
  ['5','图像复原与重建'],['6','彩色图像处理'],['7','小波与其他图像变换'],['8','图像压缩与数字水印'],
  ['9','形态学运算'],['10','图像分割'],['11','特征提取'],['review','课程复习']
].map(([id, title]) => ({id, title}));

const COURSE_NEW = [];
const CH3_PAGES = [];
let COURSE_OVERVIEW_FACTORY = null;

function registerOverview(factory) {
  COURSE_OVERVIEW_FACTORY = factory;
}

function registerChapter3(pages) {
  CH3_PAGES.push(...pages);
}

function cp(ch, num, id, title, source, body) {
  COURSE_NEW.push({
    chapter: ch,
    id,
    num: ch === 'review' ? num : ch + '.' + num,
    title,
    group: ch === 'review' ? '课程复习' : '第' + ch + '章 · ' + COURSE_CHAPTERS.find(c => c.id === ch).title,
    source,
    body: () => body
  });
}

const assetFigure=(bid,key,label='')=>{const text=label||BOOK_ASSETS[key].label;const clean=text.replace(/[。．.]$/,'');return `<figure data-block-id="${bid}" class="reading-figure"><img data-asset="${key}" alt="${clean}"><figcaption>${clean}</figcaption></figure>`;};
const formula=(bid,tex,note='')=>`<div data-block-id="${bid}" data-block-kind="formula" class="formula">\\[${tex}\\]${note?`<div class="equation-note">${note}</div>`:''}</div>`;
const disclosure=(title,body)=>`<details><summary>${title}</summary><div class="detail-body">${body}</div></details>`;
const codeEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const keyCode=(bid,title,code,note='')=>`<div data-block-id="${bid}" data-block-kind="object" class="key-code"><div class="key-code-label">${title}</div><pre>${codeEsc(code)}</pre>${note?`<p class="key-code-note">${note}</p>`:''}</div>`;
const fullCode=(bid,title,code,note='')=>`<details data-code-disclosure="true" data-block-id="${bid}" class="code-disclosure"><summary>${title}</summary><div class="detail-body"><div class="code-toolbar"><span>可直接复制到 MATLAB 运行（按注释替换图片路径即可）。</span><button type="button" data-copy-code>复制代码</button></div><pre data-code-source>${codeEsc(code)}</pre>${note?`<p class="key-code-note">${note}</p>`:''}</div></details>`;
const quiz=(id,question,options,answer,explain)=>`<section data-block-id="quiz-${id}" data-block-kind="object" class="quiz" data-quiz="${id}" data-answer="${answer}"><h3>自测</h3><p>${question}</p><div class="quiz-options">${options.map((x,i)=>`<button data-choice="${i}">${String.fromCharCode(65+i)}. ${x}</button>`).join('')}</div><div class="quiz-feedback" role="status"></div><template>${explain}</template></section>`;
const lab=(id,title,question)=>`<section data-block-id="lab-${id}" data-block-kind="object" class="lab" id="${id}"><div class="lab-head"><h3><span class="lab-tag">实验</span>${title}</h3><button data-reset="${id}">重置实验</button></div><div class="lab-body"><p class="question">${question}</p><div class="lab-mount"></div></div></section>`;
const callout=(bid,title,text)=>`<aside data-block-id="${bid}" class="callout"><strong>${title}</strong>${text}</aside>`;
const extBox=(bid,title,text)=>`<aside data-block-id="${bid}" class="ext-box"><div class="ext-box-head"><span class="ext-badge">扩展知识</span><strong>${title}</strong></div><div class="ext-box-body">${text}</div></aside>`;
const cf=(bid,id,description='')=>assetFigure(bid,id,description||BOOK_ASSETS[id].label);
const reading=s=>`<div class="reading">${s}</div>`;
const table=(bid,heads,rows)=>`<div class="data-wrap"><table data-block-id="${bid}" class="data-table"><thead><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
