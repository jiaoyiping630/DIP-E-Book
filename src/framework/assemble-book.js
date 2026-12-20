/* 按章节顺序组装全书 BOOK_PAGES，保持与历史 #hash 路由及块 ID 100% 兼容 */
'use strict';
(() => {
  window.BOOK_PAGES = [];
  for (const c of COURSE_CHAPTERS) {
    window.BOOK_PAGES.push(...COURSE_NEW.filter(p => p.chapter === c.id));
  }
  if (typeof COURSE_OVERVIEW_FACTORY === 'function') {
    window.BOOK_PAGES.unshift(COURSE_OVERVIEW_FACTORY(window.BOOK_PAGES, COURSE_TREE));
  }
  window.COURSE_CHAPTERS = COURSE_CHAPTERS;
  window.COURSE_TREE = COURSE_TREE;
})();
