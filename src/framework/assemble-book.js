/* 按章节顺序组装全书 BOOK_PAGES，保持与历史 #hash 路由及块 ID 100% 兼容 */
'use strict';
(() => {
  const third = CH3_PAGES.map(p => ({
    ...p,
    chapter: '3',
    num: '3.' + String(Number(p.num)),
    group: '第3章 · 灰度变换与空间滤波'
  }));
  window.BOOK_PAGES = [];
  for (const c of COURSE_CHAPTERS) {
    window.BOOK_PAGES.push(...(c.id === '3' ? third : COURSE_NEW.filter(p => p.chapter === c.id)));
  }
  if (typeof COURSE_OVERVIEW_FACTORY === 'function') {
    window.BOOK_PAGES.unshift(COURSE_OVERVIEW_FACTORY(window.BOOK_PAGES, COURSE_CHAPTERS));
  }
  window.COURSE_CHAPTERS = COURSE_CHAPTERS;
})();
