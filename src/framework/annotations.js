(() => {
'use strict';
const C = AnnotationCore, meta = BOOK_META, $ = id => document.getElementById(id);
const STORAGE_KEY = 'dip-ebook-annotations-v1';
const FORMAT = 'dip-annotations/v1';
const HIGHLIGHT_COLOR = '#f4d477';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuid = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
  ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
      const r = Math.random() * 16 | 0;
      return (ch === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
const now = () => new Date().toISOString();
const ARCHIVE_ICON_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 5.2h10.8v7.3a1.1 1.1 0 0 1-1.1 1.1H3.7a1.1 1.1 0 0 1-1.1-1.1V5.2Z" fill="#fde99b"/><rect x="1.5" y="2.2" width="13" height="3" rx="0.8" fill="#f5ca44"/><path d="M6.3 8.1h3.4"/></svg>';
const TRASH_ICON_SVG = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.2h11"/><path d="M5.6 4.2V2.8c0-.4.3-.7.7-.7h3.4c.4 0 .7.3.7.7v1.4"/><path d="M3.8 4.2l.6 8.6c0 .6.5 1.1 1.1 1.1h5c.6 0 1.1-.5 1.1-1.1l.6-8.6"/><path d="M6.6 6.8v4.5M9.4 6.8v4.5"/></svg>';
const CHECK_ICON_SVG = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.8"/></svg>';
const labels = {open: '待处理', review: '待复核', resolved: '已解决'};

let doc = null, backend = 'browser', storagePath = '', ready = false;
let blocks = [], page = '', selectedId = null, draftTarget = null, reanchorId = null;
let hiddenSelection = null, contextTarget = null, detached = false;
let saveJob = {dirty: false, saving: false, timer: null, error: ''};
const sourceCache = new Map(), painted = [], replyDrafts = new Map(), deletedIds = new Set();

function emptyDoc() {
  const t = now();
  return {
    format: FORMAT,
    id: uuid(),
    book_id: meta.id,
    title: '教材批注',
    revision: 1,
    created_at: t,
    updated_at: t,
    annotations: []
  };
}

function normalizeDoc(raw) {
  if (!raw || typeof raw !== 'object') throw Error('批注文件格式无效');
  // Support importing either a single notebook or legacy dip-annotations/v1 notebook
  if (raw.book_id && raw.book_id !== meta.id) throw Error('批注文件不属于本教材');
  const base = emptyDoc();
  const list = Array.isArray(raw.annotations) ? raw.annotations : [];
  return {
    format: FORMAT,
    id: typeof raw.id === 'string' && raw.id ? raw.id : base.id,
    book_id: meta.id,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '教材批注',
    revision: Number.isInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 1,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : base.created_at,
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : base.updated_at,
    annotations: list.filter(a => a && typeof a === 'object' && a.id && a.target && Array.isArray(a.target.segments)).map(a => ({
      id: String(a.id),
      created_at: a.created_at || base.created_at,
      updated_at: a.updated_at || base.updated_at,
      body: typeof a.body === 'string' ? a.body : '',
      status: ['open', 'review', 'resolved'].includes(a.status) ? a.status : 'open',
      archived_at: a.archived_at || undefined,
      target: a.target,
      replies: Array.isArray(a.replies) ? a.replies.map(r => ({
        id: r.id || uuid(),
        body: typeof r.body === 'string' ? r.body : '',
        created_at: r.created_at || now()
      })) : [],
      target_history: Array.isArray(a.target_history) ? a.target_history : []
    }))
  };
}

const top = document.createElement('button');
top.id = 'annotation-toggle';
top.textContent = '批注';
top.setAttribute('aria-expanded', 'false');
document.querySelector('.top-actions').prepend(top);

const stop = document.createElement('button');
stop.id = 'ann-stop-service';
stop.textContent = '保存并关闭服务';
stop.hidden = true;
document.querySelector('.top-actions').append(stop);

stop.onclick = async () => {
  stop.disabled = true;
  try {
    if ([...replyDrafts.values()].some(s => s.trim())) throw Error('有尚未提交的回复，请先添加回复或清空草稿。');
    if (!await flush()) throw Error('批注尚未完成保存，请先处理保存错误。');
    await api('shutdown', 'POST', {});
    ready = false;
    stop.textContent = '服务已关闭';
    $('ann-connected').hidden = true;
    $('ann-offline').hidden = false;
    $('ann-offline').textContent = '本地批注已保存至磁盘，服务已关闭。教材与实验仍可继续阅读。';
    document.body.classList.remove('annotations-enabled');
  } catch (e) {
    stop.disabled = false;
    alert(e.message);
  }
};

document.body.insertAdjacentHTML('beforeend', `
<aside id="annotation-panel" aria-label="教材批注" hidden>
 <header class="ann-header"><h2>批注与笔记</h2><button id="ann-close" aria-label="关闭批注栏">×</button></header>
 <div id="ann-offline" hidden></div>
 <div id="ann-connected" hidden>
  <div class="ann-file-tools">
   <button id="ann-export" type="button">导出批注 JSON</button>
   <button id="ann-import" type="button">导入 JSON</button>
   <input id="ann-import-file" type="file" accept=".json,application/json" hidden>
  </div>
  <p id="ann-save-state" role="status" aria-live="polite">已就绪</p>
  <div id="ann-save-error" hidden>
   <p id="ann-error-text"></p>
   <button id="ann-retry" type="button">重试保存</button>
   <p>修改仍保留在当前页面，也可先点击“导出批注 JSON”备份。</p>
  </div>
  <p class="ann-help">划选正文后点击“添加批注”（快捷键 Ctrl+Alt+M）。公式、表格、代码与实验可点击“批注此处”，正文插图支持右键添加批注。</p>
  <div id="ann-reanchor-banner" hidden>正在重新定位：请划选新的正文范围或点击对象的“批注此处”。<button id="ann-cancel-reanchor" type="button">取消</button></div>
  <aside id="ann-detached" hidden aria-label="独立批注窗口"><div class="ann-detached-head"><strong>当前批注</strong><button id="ann-detached-return" type="button">回到批注栏</button></div><div id="ann-detached-body"></div></aside>
  <section id="ann-editor" hidden aria-label="编辑批注">
   <div class="ann-editor-head"><strong id="ann-editor-title">编辑批注</strong><span class="ann-editor-actions"><button id="ann-editor-close" type="button">收起</button><button id="ann-editor-detach" type="button">独立窗口</button></span></div>
   <blockquote id="ann-quote"></blockquote><p id="ann-anchor-state"></p>
   <label for="ann-body">批注内容</label><textarea id="ann-body" placeholder="支持段落、列表、**粗体**、行内代码及 $公式$、$$独立公式$$。输入后自动保存。"></textarea>
   <div class="ann-preview" id="ann-preview" aria-label="批注预览"></div>
   <div class="ann-edit-controls"><label for="ann-status">状态</label><select id="ann-status"><option value="open">待处理</option><option value="review">待复核</option><option value="resolved">已解决</option></select><button id="ann-locate" type="button">定位原文</button><button id="ann-reanchor" type="button">重新定位</button><button id="ann-archive" type="button" title="归档批注（不再显示）" aria-label="归档批注" hidden>${ARCHIVE_ICON_SVG}</button><button id="ann-delete" type="button" title="删除批注" aria-label="删除批注">${TRASH_ICON_SVG}</button></div>
   <div id="ann-replies"></div><label for="ann-reply">备注 / 修订记录</label><textarea id="ann-reply" placeholder="记录修订说明或后续补充，支持公式。"></textarea><button id="ann-add-reply" type="button">添加记录</button>
   <details id="ann-history"><summary>原文定位历史</summary><div id="ann-history-body"></div></details>
  </section>
  <h3 id="ann-list-title" class="ann-list-title">批注列表</h3>
  <div class="ann-filters"><select id="ann-scope" aria-label="批注范围"><option value="page">当前小节</option><option value="all">全部小节</option></select><select id="ann-filter" aria-label="批注状态"><option value="all">全部状态</option><option value="open">待处理</option><option value="review">待复核</option><option value="resolved">已解决</option><option value="missing">待重新定位</option></select></div>
  <div id="ann-list" aria-live="polite"></div>
  <details class="ann-storage"><summary>存储位置说明</summary><p id="ann-folder"></p><p>批注为单机单用户离线数据，不纳入 Git 版本管理。本地工作台模式下自动写入 local-notes/annotations.json；静态网页或离线单文件模式下保存在当前浏览器本地，可随时导出 JSON。</p></details>
 </div>
</aside>
<button id="ann-add-selection" hidden>添加批注</button>
<div id="ann-context-menu" role="menu" hidden><button id="ann-context-add" type="button">为图片添加批注</button></div>
`);

const annPanel = $('annotation-panel');
annPanel.insertBefore($('ann-detached'), $('ann-connected'));

function math(root) {
  if (window.renderMathInElement) {
    renderMathInElement(root, {
      delimiters: [
        {left: '$$', right: '$$', display: true},
        {left: '\\[', right: '\\]', display: true},
        {left: '$', right: '$', display: false},
        {left: '\\(', right: '\\)', display: false}
      ],
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      maxExpand: 1000
    });
  }
}

function preview(text, root) {
  const tokens = [];
  let safe = esc(text).replace(/\$\$[\s\S]*?\$\$|\$[^\n$]+\$|`[^`\n]+`/g, s => {
    tokens.push(s.startsWith('`') ? '<code>' + s.slice(1, -1) + '</code>' : s);
    return '\u0001' + (tokens.length - 1) + '\u0002';
  });
  safe = safe.replace(/\*\*([^\n]+?)\*\*/g, '<strong>$1</strong>');
  let isList = false, html = '';
  for (const line of safe.split('\n')) {
    if (/^[-*] /.test(line)) {
      if (!isList) { html += '<ul>'; isList = true; }
      html += '<li>' + line.slice(2) + '</li>';
    } else {
      if (isList) { html += '</ul>'; isList = false; }
      html += line.trim() ? '<div>' + line + '</div>' : '<br>';
    }
  }
  if (isList) html += '</ul>';
  root.innerHTML = html.replace(/\u0001(\d+)\u0002/g, (_, i) => tokens[Number(i)]);
  math(root);
}

async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, {
    method,
    headers: body ? {'Content-Type': 'application/json'} : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const d = await r.json();
  if (!r.ok) {
    const e = Error(d.error || '请求失败');
    e.status = r.status;
    throw e;
  }
  return d;
}

function picked() {
  return doc && selectedId ? doc.annotations.find(a => a.id === selectedId) : null;
}

function updateSaveState() {
  const modeLabel = backend === 'server' ? '已自动保存至本地文件' : '已保存在当前浏览器（离线私有）';
  $('ann-save-state').textContent = saveJob.error
    ? '有修改尚未保存'
    : (saveJob.dirty || saveJob.saving) ? '保存中…' : modeLabel;
  $('ann-save-error').hidden = !saveJob.error;
  $('ann-error-text').textContent = saveJob.error;
  $('ann-save-state').classList.toggle('ann-error', !!saveJob.error);
}

function changed() {
  if (!doc) return;
  doc.updated_at = now();
  saveJob.dirty = true;
  clearTimeout(saveJob.timer);
  if (!saveJob.error) {
    saveJob.timer = setTimeout(saveNow, backend === 'server' ? 450 : 180);
  }
  updateSaveState();
}

async function saveNow() {
  if (!doc || saveJob.saving || saveJob.error || !saveJob.dirty) return;
  saveJob.dirty = false;
  saveJob.saving = true;
  updateSaveState();
  const snapshot = JSON.parse(JSON.stringify(doc));
  const pendingDeleted = [...deletedIds];
  try {
    if (backend === 'server') {
      const res = await api('annotations', 'PUT', {doc: snapshot, deleted_ids: pendingDeleted});
      for (const id of pendingDeleted) deletedIds.delete(id);
      doc.revision = res.doc.revision;
      if (res.doc && Array.isArray(res.doc.annotations)) {
        const activeEditingId = (document.activeElement === $('ann-body') && selectedId) ? selectedId : null;
        const localMap = new Map(doc.annotations.map(a => [a.id, a]));
        let mergedChange = false;
        for (const srvA of res.doc.annotations) {
          if (deletedIds.has(srvA.id) || srvA.id === activeEditingId) continue;
          const locA = localMap.get(srvA.id);
          if (!locA) {
            doc.annotations.push(srvA);
            mergedChange = true;
          } else if ((srvA.updated_at || '') > (locA.updated_at || '')) {
            Object.assign(locA, srvA);
            mergedChange = true;
          }
        }
        if (mergedChange) {
          if (selectedId && selectedId !== activeEditingId) fillEditor();
          redraw();
        }
      }
    } else {
      doc.revision = (doc.revision || 0) + 1;
      snapshot.revision = doc.revision;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      deletedIds.clear();
    }
  } catch (e) {
    saveJob.dirty = true;
    saveJob.error = '保存失败：' + e.message;
  } finally {
    saveJob.saving = false;
    updateSaveState();
    if (saveJob.dirty && !saveJob.error) saveNow();
  }
}

async function flush() {
  clearTimeout(saveJob.timer);
  await saveNow();
  while (saveJob.saving) await new Promise(r => setTimeout(r, 40));
  return !saveJob.dirty && !saveJob.error;
}

function downloadDoc() {
  if (!doc) return;
  const blob = new Blob([JSON.stringify(doc, null, 2) + '\n'], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url;
  a.download = 'annotations.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function openPanel() {
  $('annotation-panel').hidden = false;
  document.body.classList.add('annotations-open');
  if (detached) document.body.classList.add('annotation-detail-detached');
  top.setAttribute('aria-expanded', 'true');
}

function closePanel() {
  closeContext();
  $('annotation-panel').hidden = true;
  document.body.classList.remove('annotations-open', 'annotation-detail-detached');
  top.setAttribute('aria-expanded', 'false');
}

function otherBlocks(id) {
  if (id === page) return blocks;
  if (sourceCache.has(id)) return sourceCache.get(id);
  const p = BOOK_PAGES.find(p => p.id === id);
  if (!p) return [];
  const div = document.createElement('div');
  div.innerHTML = p.body();
  math(div);
  const result = C.models(div).map(m => ({id: m.id, kind: m.kind, text: m.text}));
  sourceCache.set(id, result);
  return result;
}

function locationOf(a) { return C.locate(a.target, otherBlocks(a.target.page_id)); }
function stateLabel(a) {
  const loc = locationOf(a);
  return loc.status === 'missing' ? '待重新定位' : loc.status === 'moved' ? '已按原文重新匹配位置' : '原文定位正常';
}

function activeNotes() {
  return doc ? doc.annotations.filter(a => !a.archived_at && !a.archived) : [];
}

function list() {
  const scope = $('ann-scope').value, status = $('ann-filter').value;
  const notes = activeNotes();
  const items = notes
    .filter(a => (scope === 'all' || a.target.page_id === page) &&
      (status === 'all' || (status === 'missing' ? locationOf(a).status === 'missing' : a.status === status)))
    .map(a => {
      const loc = locationOf(a), source = otherBlocks(a.target.page_id), segment = a.target.segments[0];
      const block = source.findIndex(m => m.id === segment?.block_id);
      const p = BOOK_PAGES.findIndex(p => p.id === a.target.page_id);
      return {
        a, loc,
        order: [
          loc.status === 'missing' ? 1 : 0,
          p < 0 ? Number.MAX_SAFE_INTEGER : p,
          block < 0 ? Number.MAX_SAFE_INTEGER : block,
          loc.parts?.[0]?.start || 0,
          a.created_at || ''
        ]
      };
    })
    .sort((x, y) => {
      for (let i = 0; i < 4; i++) if (x.order[i] !== y.order[i]) return x.order[i] - y.order[i];
      return x.order[4].localeCompare(y.order[4]);
    });

  $('ann-list').innerHTML = items.length ? items.map(({a, loc}) => {
    const p = BOOK_PAGES.find(p => p.id === a.target.page_id);
    const missing = loc.status === 'missing';
    const statusClass = ['open', 'review', 'resolved'].includes(a.status) ? 'ann-status-' + a.status : 'ann-status-open';
    const warning = missing ? '<span class="ann-unlocated-warning" title="正文位置未重新定位" aria-label="正文位置未重新定位">!</span>' : '';
    const canArchive = a.status === 'review' || a.status === 'resolved';
    const archive = canArchive ? '<button type="button" class="ann-card-archive-top" data-card-archive="' + a.id + '" title="归档批注（不再显示）" aria-label="归档批注">' + ARCHIVE_ICON_SVG + '</button>' : '';
    return '<article class="ann-card ' + statusClass + (canArchive ? ' ann-can-archive' : '') + ' ' + (missing ? 'ann-needs-location' : '') + '" data-open-note="' + a.id + '" tabindex="0" role="button">' +
      warning +
      archive +
      '<span class="ann-card-meta">' + (labels[a.status] || '待处理') + ' · ' + esc(p ? (p.num ? p.num + ' ' + p.title : p.title) : a.target.page_id) + '</span>' +
      '<strong>' + esc(a.body.trim().slice(0, 95) || '尚未填写批注内容') + '</strong>' +
      '<span class="ann-card-quote">' + esc(a.target.segments.map(s => s.exact).join(' ').slice(0, 100)) + '</span>' +
      (missing ? '<small>待重新定位</small>' : '') +
      '<span class="ann-card-actions">' +
      '<button type="button" data-card-resolve="' + a.id + '" title="标记为已解决" aria-label="标记为已解决"' + (a.status === 'resolved' ? ' disabled' : '') + '>' + CHECK_ICON_SVG + '</button>' +
      '<button type="button" data-card-delete="' + a.id + '" title="删除批注" aria-label="删除批注">' + TRASH_ICON_SVG + '</button>' +
      '</span></article>';
  }).join('') : '<p class="ann-empty">当前筛选范围内暂无批注。划选正文文字即可添加批注。</p>';

  const count = notes.length;
  top.textContent = '批注' + (count ? ' (' + count + ')' : '');
}

function paint() {
  painted.length = 0;
  if (typeof CSS !== 'undefined' && CSS.highlights) {
    CSS.highlights.delete('notebook-0');
  }
  document.querySelectorAll('.ann-object-highlight').forEach(e => {
    e.classList.remove('ann-object-highlight');
    e.style.removeProperty('--ann-color');
  });
  const ranges = [];
  for (const a of activeNotes()) {
    if (a.target.page_id !== page) continue;
    const loc = C.locate(a.target, blocks);
    if (loc.status === 'missing') continue;
    loc.parts.forEach((part, i) => {
      if (!part.range) return;
      ranges.push(part.range);
      painted.push({a, range: part.range});
      if (a.target.segments[i].kind !== 'text') {
        const m = blocks.find(m => m.id === a.target.segments[i].block_id);
        if (m) {
          m.el.classList.add('ann-object-highlight');
          m.el.style.setProperty('--ann-color', HIGHLIGHT_COLOR);
        }
      }
    });
  }
  if (ranges.length && typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight !== 'undefined') {
    CSS.highlights.set('notebook-0', new Highlight(...ranges));
  }
}

function redraw() { list(); paint(); }

function setDetached(open) {
  const editor = $('ann-editor'), panel = $('annotation-panel'), body = $('ann-detached-body'), connected = $('ann-connected');
  if (open) {
    body.appendChild(editor);
    $('ann-detached').hidden = false;
    panel.classList.add('ann-detached-open');
  } else {
    const title = $('ann-list-title');
    if (title) connected.insertBefore(editor, title);
    $('ann-detached').hidden = true;
    panel.classList.remove('ann-detached-open');
  }
  detached = open;
  document.body.classList.toggle('annotation-detail-detached', open);
  $('ann-editor-detach').textContent = open ? '回到批注栏' : '独立窗口';
}

function fillEditor() {
  const a = picked();
  if (!a) { $('ann-editor').hidden = true; return; }
  const p = BOOK_PAGES.find(x => x.id === a.target.page_id);
  $('ann-editor').hidden = false;
  $('ann-editor-title').textContent = (p ? p.title : a.target.page_id) + ' · ' + (labels[a.status] || '待处理');
  $('ann-quote').textContent = a.target.segments.map(s => s.exact).join('\n');
  $('ann-anchor-state').textContent = stateLabel(a);
  $('ann-body').value = a.body;
  $('ann-status').value = a.status;
  $('ann-archive').hidden = !['review', 'resolved'].includes(a.status);
  preview(a.body, $('ann-preview'));
  $('ann-reply').value = replyDrafts.get(a.id) || '';
  $('ann-replies').innerHTML = a.replies.map(r =>
    '<div class="ann-reply"><small>' + esc(new Date(r.created_at).toLocaleString()) + '</small><div data-reply-preview="' + r.id + '"></div></div>'
  ).join('');
  for (const r of a.replies) {
    const el = document.querySelector('[data-reply-preview="' + r.id + '"]');
    if (el) preview(r.body, el);
  }
  $('ann-history').hidden = !a.target_history.length;
  $('ann-history-body').textContent = a.target_history.map(t => t.page_id + ' / ' + t.revision + '\n' + t.segments.map(s => s.exact).join('\n')).join('\n\n');
}

function jump(a) {
  if (a.target.page_id !== page) { location.hash = a.target.page_id; return; }
  const loc = C.locate(a.target, blocks);
  if (loc.status === 'missing') return;
  const el = blocks.find(m => m.id === a.target.segments[0].block_id)?.el;
  if (!el) return;
  let parent = el.parentElement;
  while (parent) {
    if (parent.tagName === 'DETAILS') parent.open = true;
    parent = parent.parentElement;
  }
  el.scrollIntoView({block: 'center', behavior: 'smooth'});
  el.classList.add('ann-focus');
  setTimeout(() => el.classList.remove('ann-focus'), 1800);
}

function edit(a, locate = true) {
  selectedId = a.id;
  openPanel();
  fillEditor();
  redraw();
  if (locate) jump(a);
}

function makeTarget(segments) { return {book_id: meta.id, revision: meta.revision, page_id: page, segments}; }

function addTarget(target) {
  if (!ready || !doc) return;
  if (reanchorId) {
    const a = doc.annotations.find(x => x.id === reanchorId);
    if (!a) return;
    a.target_history.push(a.target);
    a.target = target;
    a.updated_at = now();
    changed();
    reanchorId = null;
    $('ann-reanchor-banner').hidden = true;
    edit(a);
  } else {
    const t = now();
    const a = {id: uuid(), created_at: t, updated_at: t, body: '', status: 'open', target, replies: [], target_history: []};
    doc.annotations.push(a);
    changed();
    edit(a, false);
    $('ann-body').focus();
  }
  $('ann-add-selection').hidden = true;
  window.getSelection()?.removeAllRanges();
  draftTarget = null;
}

function captureSelection() {
  draftTarget = null;
  if (!ready || page === 'course') return;
  const sel = getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) { $('ann-add-selection').hidden = true; return; }
  const range = sel.getRangeAt(0), main = $('main');
  if (!main.contains(range.startContainer) || !main.contains(range.endContainer)) { $('ann-add-selection').hidden = true; return; }
  const segments = C.capture(range, blocks);
  if (!segments.length || segments.length > 200) { $('ann-add-selection').hidden = true; return; }
  draftTarget = makeTarget(segments);
  const rect = range.getBoundingClientRect(), btn = $('ann-add-selection');
  btn.textContent = reanchorId ? '使用此范围重新定位' : '添加批注';
  btn.hidden = false;
  btn.style.left = Math.max(8, Math.min(innerWidth - 185, rect.left)) + 'px';
  btn.style.top = Math.max(8, Math.min(innerHeight - 48, rect.bottom + 8)) + 'px';
}

function preparePage() {
  page = BookApp.state.page;
  blocks = page === 'course' ? [] : C.models($('main'));
  draftTarget = null;
  $('ann-add-selection').hidden = true;
  for (const m of blocks) {
    if (m.kind === 'text') continue;
    if (m.el.querySelector('img')) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ann-object-button';
    btn.textContent = '批注此处';
    btn.disabled = !ready;
    btn.setAttribute('aria-label', '为' + m.text.slice(0, 50) + '添加批注');
    btn.onclick = e => { e.preventDefault(); e.stopPropagation(); addTarget(makeTarget([C.segment(m)])); };
    m.el.insertAdjacentElement('beforebegin', btn);
  }
  redraw();
  if (selectedId) {
    fillEditor();
    const a = picked();
    if (a && a.target.page_id === page) jump(a);
  }
}

top.onclick = () => { $('annotation-panel').hidden ? openPanel() : closePanel(); };
$('ann-close').onclick = closePanel;

function closeContext() { contextTarget = null; $('ann-context-menu').hidden = true; }
$('ann-context-add').onclick = e => {
  e.preventDefault();
  e.stopPropagation();
  if (contextTarget) addTarget(makeTarget([C.segment(contextTarget)]));
  closeContext();
};
$('ann-context-menu').oncontextmenu = e => e.preventDefault();
document.addEventListener('contextmenu', e => {
  if (!ready || $('annotation-panel').hidden || !e.target.closest('#main') || !e.target.closest('img')) return;
  const el = e.target.closest('[data-block-id]'), m = el && blocks.find(x => x.el === el);
  if (!m || m.kind === 'text') return;
  e.preventDefault();
  e.stopPropagation();
  contextTarget = m;
  const menu = $('ann-context-menu');
  menu.hidden = false;
  const w = menu.offsetWidth || 150, h = menu.offsetHeight || 42;
  menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX)) + 'px';
  menu.style.top = Math.max(8, Math.min(innerHeight - h - 8, e.clientY)) + 'px';
  $('ann-context-add').focus();
}, true);
document.addEventListener('click', e => { if (!e.target.closest('#ann-context-menu')) closeContext(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeContext(); });
window.addEventListener('scroll', closeContext, {passive: true});

$('ann-add-selection').onpointerdown = e => e.preventDefault();
$('ann-add-selection').onclick = () => { if (draftTarget) addTarget(draftTarget); };
document.addEventListener('selectionchange', () => {
  clearTimeout(hiddenSelection);
  hiddenSelection = setTimeout(captureSelection, 100);
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.altKey && e.code === 'KeyM') {
    e.preventDefault();
    captureSelection();
    if (draftTarget) addTarget(draftTarget);
  }
});
window.addEventListener('scroll', () => $('ann-add-selection').hidden = true, {passive: true});
for (const id of ['ann-scope', 'ann-filter']) $(id).onchange = list;

function removeAnnotation(a) {
  if (!doc || !a || !confirm('删除这条批注及其备注记录？')) return false;
  deletedIds.add(a.id);
  doc.annotations = doc.annotations.filter(x => x.id !== a.id);
  replyDrafts.delete(a.id);
  if (selectedId === a.id) { selectedId = null; $('ann-editor').hidden = true; }
  changed();
  redraw();
  return true;
}

function archiveAnnotation(a) {
  if (!doc || !a || !['review', 'resolved'].includes(a.status) || a.archived_at) return false;
  if (!confirm('归档后不再显示在列表中（仍保留在 JSON 文件底层）。是否继续？')) return false;
  const t = now();
  if (a.status === 'review') a.status = 'resolved';
  a.archived_at = t;
  a.updated_at = t;
  if (selectedId === a.id) { selectedId = null; $('ann-editor').hidden = true; }
  $('ann-reanchor-banner').hidden = true;
  changed();
  redraw();
  return true;
}

function resolveAnnotation(a) {
  if (!doc || !a || a.status === 'resolved') return;
  a.status = 'resolved';
  a.updated_at = now();
  changed();
  if (selectedId === a.id) fillEditor();
  redraw();
}

$('ann-list').onclick = e => {
  const resolve = e.target.closest('[data-card-resolve]');
  if (resolve) { e.stopPropagation(); resolveAnnotation(doc.annotations.find(a => a.id === resolve.dataset.cardResolve)); return; }
  const archive = e.target.closest('[data-card-archive]');
  if (archive) { e.stopPropagation(); archiveAnnotation(doc.annotations.find(a => a.id === archive.dataset.cardArchive)); return; }
  const remove = e.target.closest('[data-card-delete]');
  if (remove) { e.stopPropagation(); removeAnnotation(doc.annotations.find(a => a.id === remove.dataset.cardDelete)); return; }
  const card = e.target.closest('[data-open-note]');
  if (!card) return;
  const a = doc.annotations.find(a => a.id === card.dataset.openNote);
  if (a) edit(a);
};

$('ann-list').onkeydown = e => {
  if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) {
    const card = e.target.closest('[data-open-note]');
    if (card) {
      e.preventDefault();
      const a = doc.annotations.find(a => a.id === card.dataset.openNote);
      if (a) edit(a);
    }
  }
};

$('main').addEventListener('click', e => {
  if (!ready || getSelection()?.toString() || e.target.closest('button,a,input,select,textarea')) return;
  if (typeof document.caretRangeFromPoint !== 'function') return;
  const caret = document.caretRangeFromPoint(e.clientX, e.clientY);
  if (!caret) return;
  const hit = painted.find(p => {
    try { return p.range.comparePoint(caret.startContainer, caret.startOffset) === 0; }
    catch { return false; }
  });
  if (hit) edit(hit.a, false);
});

$('ann-editor-close').onclick = () => { selectedId = null; $('ann-editor').hidden = true; };
$('ann-editor-detach').onclick = () => setDetached(!detached);
$('ann-detached-return').onclick = () => setDetached(false);

$('ann-body').oninput = e => {
  const a = picked();
  if (!a) return;
  a.body = e.target.value;
  a.updated_at = now();
  changed();
  preview(a.body, $('ann-preview'));
  list();
};

$('ann-status').onchange = e => {
  const a = picked();
  if (!a) return;
  a.status = e.target.value;
  a.updated_at = now();
  $('ann-archive').hidden = !['review', 'resolved'].includes(a.status);
  changed();
  fillEditor();
  list();
};

$('ann-archive').onclick = () => { const a = picked(); if (a) archiveAnnotation(a); };
$('ann-locate').onclick = () => { const a = picked(); if (a) jump(a); };
$('ann-reanchor').onclick = () => { reanchorId = selectedId; $('ann-reanchor-banner').hidden = false; };
$('ann-cancel-reanchor').onclick = () => { reanchorId = null; $('ann-reanchor-banner').hidden = true; };
$('ann-delete').onclick = () => {
  const a = picked();
  if (a && removeAnnotation(a)) {
    reanchorId = null;
    $('ann-reanchor-banner').hidden = true;
    fillEditor();
  }
};

$('ann-reply').oninput = e => { if (selectedId) replyDrafts.set(selectedId, e.target.value); };
$('ann-add-reply').onclick = () => {
  const a = picked(), body = $('ann-reply').value.trim();
  if (!a || !body) return;
  a.replies.push({id: uuid(), body, created_at: now()});
  a.updated_at = now();
  changed();
  replyDrafts.delete(a.id);
  $('ann-reply').value = '';
  fillEditor();
};

$('ann-export').onclick = downloadDoc;
$('ann-import').onclick = () => $('ann-import-file').click();
$('ann-import-file').onchange = async e => {
  const input = e.target, file = input.files[0];
  if (!file) return;
  try {
    if (!await flush()) throw Error('请先处理当前保存错误，再导入文件。');
    const incoming = normalizeDoc(JSON.parse(await file.text()));
    const existing = new Map(doc.annotations.map(a => [a.id, a]));
    let added = 0, updated = 0;
    for (const a of incoming.annotations) {
      if (!existing.has(a.id)) {
        doc.annotations.push(a);
        existing.set(a.id, a);
        added++;
      } else if (JSON.stringify(existing.get(a.id)) !== JSON.stringify(a)) {
        // Keep newer updated_at record
        if ((a.updated_at || '') > (existing.get(a.id).updated_at || '')) {
          const idx = doc.annotations.findIndex(x => x.id === a.id);
          doc.annotations[idx] = a;
          updated++;
        }
      }
    }
    if (added || updated) {
      changed();
      await flush();
    }
    selectedId = null;
    fillEditor();
    redraw();
    $('ann-save-state').textContent = `导入完成：新增 ${added} 条，更新 ${updated} 条批注。`;
  } catch (err) {
    alert('导入失败：' + err.message);
  } finally {
    input.value = '';
  }
};

$('ann-retry').onclick = () => { saveJob.error = ''; saveNow(); };

window.addEventListener('beforeunload', e => {
  if (saveJob.dirty || saveJob.saving || [...replyDrafts.values()].some(s => s.trim())) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.addEventListener('book:rendered', preparePage);

async function load() {
  // 1. Try connecting to local single-user dev_server if served over localhost/127.0.0.1 HTTP
  let connectedLocalServer = false;
  if (location.protocol === 'http:' && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    try {
      const data = await api('annotations');
      doc = normalizeDoc(data.doc);
      backend = 'server';
      storagePath = data.file || 'local-notes/annotations.json';
      connectedLocalServer = true;
    } catch {
      connectedLocalServer = false;
    }
  }
  // 2. Automatic offline browser-local fallback (GitHub Pages https://, offline file://, or plain static server)
  if (!connectedLocalServer) {
    backend = 'browser';
    storagePath = '当前浏览器本地存储（localStorage，完全离线私有）';
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      doc = raw ? normalizeDoc(JSON.parse(raw)) : emptyDoc();
    } catch {
      doc = emptyDoc();
    }
  }

  ready = true;
  $('ann-connected').hidden = false;
  $('ann-offline').hidden = true;
  $('ann-folder').textContent = storagePath;
  stop.hidden = backend !== 'server';
  document.body.classList.add('annotations-enabled');
  updateSaveState();
  if (window.BookApp?.state.ready) {
    document.querySelectorAll('.ann-object-button').forEach(e => e.remove());
    preparePage();
  } else {
    redraw();
  }
}

window.BookAnnotations = {
  flush,
  get doc() { return doc; },
  get backend() { return backend; },
  get blocks() { return blocks; },
  get page() { return page; },
  captureSelection,
  addTarget,
  makeTarget,
  locationOf,
  preview
};
load();
})();
