"""《数字图像处理》数字教材：单机单用户本地免编译阅读与批注落盘服务（仅依赖 Python 3.8+ 标准库）。"""
import argparse
import hashlib
import json
import mimetypes
import os
import socket
import sys
import tempfile
import threading
import uuid
import webbrowser
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
BOOK_ID = 'digital-image-processing'
FORMAT = 'dip-annotations/v1'

STYLE_ORDER = [
    'src/styles/style.css',
    'src/styles/course.css',
    'src/styles/spectrum.css',
    'src/styles/inquiry.css',
    'src/styles/annotations.css',
    'src/styles/code.css',
]

SCRIPT_ORDER = [
    'src/framework/core.js',
    'src/framework/course-core.js',
    'src/framework/chapter-helpers.js',
    'src/chapters/ch00-overview.js',
    'src/chapters/ch01-intro.js',
    'src/chapters/ch02-fundamentals.js',
    'src/chapters/ch03-1-intensity.js',
    'src/chapters/ch03-2-spatial-filtering.js',
    'src/chapters/ch04-1-frequency-theory.js',
    'src/chapters/ch04-2-frequency-filtering.js',
    'src/chapters/ch05-restoration.js',
    'src/chapters/ch06-color.js',
    'src/chapters/ch07-wavelets.js',
    'src/chapters/ch08-compression.js',
    'src/chapters/ch09-morphology.js',
    'src/chapters/ch10-1-point-line-edge.js',
    'src/chapters/ch10-2-region-segmentation.js',
    'src/chapters/ch10-3-detection-instance-seg.js',
    'src/chapters/ch11-1-boundary-shape.js',
    'src/chapters/ch11-2-keypoints.js',
    'src/chapters/ch11-3-global-features.js',
    'src/chapters/ch11-4-feature-matching.js',
    'src/chapters/ch12-camera-stereo.js',
    'src/chapters/ch13-motion-analysis.js',
    'src/chapters/ch14-image-generation.js',
    'src/framework/assemble-book.js',
    'src/framework/textbook-references.js',
    'src/labs/spatial-labs.js',
    'src/labs/course-labs.js',
    'src/labs/foundations-labs.js',
    'src/labs/projection-core.js',
    'src/labs/projection-lab.js',
    'src/labs/spectrum-core.js',
    'src/labs/spectrum-example.js',
    'src/labs/spectrum-templates.js',
    'src/labs/spectrum-labs.js',
    'src/labs/inquiry-core.js',
    'src/labs/inquiry-labs.js',
    'src/labs/revision-labs.js',
    'src/labs/transforms-compression-core.js',
    'src/labs/transforms-compression-labs.js',
    'src/labs/structure-revision-labs.js',
    'src/labs/features-cv-labs.js',
    'src/labs/stereo-motion-labs.js',
    'src/labs/detection-pathology-labs.js',
    'src/framework/annotation-core.js',
    'src/framework/annotations.js',
    'src/framework/app.js',
]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def compute_revision() -> str:
    h = hashlib.sha256()
    for rel in SCRIPT_ORDER:
        p = ROOT / rel
        if p.is_file():
            h.update(p.read_bytes())
            h.update(b'\n')
    return h.hexdigest()[:16]


def build_live_index_html() -> bytes:
    manifest = json.loads((ROOT / 'assets' / 'manifest.json').read_text(encoding='utf-8'))
    assets_map = {}
    for item in manifest:
        entry = {
            'src': f"/assets/images/{item['file']}",
            'label': item['label'],
        }
        if item.get('source_url'):
            entry['sourceUrl'] = item['source_url']
        if item.get('source_name'):
            entry['sourceName'] = item['source_name']
        assets_map[item['id']] = entry
    meta = {
        'id': BOOK_ID,
        'title': '数字图像处理',
        'revision': compute_revision(),
        'mode': 'dev',
    }
    styles_html = '\n'.join(
        [
            '<link rel="stylesheet" href="/vendor/katex/katex.min.css">',
            *[f'<link rel="stylesheet" href="/{rel}">' for rel in STYLE_ORDER],
        ]
    )
    scripts_html = '\n'.join(
        [
            '<script src="/vendor/katex/katex.min.js"></script>',
            '<script src="/vendor/katex/auto-render.min.js"></script>',
            '<script>window.BOOK_ASSETS='
            + json.dumps(assets_map, ensure_ascii=False)
            + ';window.BOOK_META='
            + json.dumps(meta, ensure_ascii=False)
            + ';</script>',
            *[f'<script src="/{rel}"></script>' for rel in SCRIPT_ORDER],
        ]
    )
    shell = (ROOT / 'src' / 'shell.html').read_text(encoding='utf-8')
    shell = (
        shell.replace('<!-- BOOK_STYLES -->', styles_html)
        .replace('<!-- EDITION_BADGE -->', '本地源码直读与批注模式')
        .replace('<!-- FOOTER_EDITION -->', '本地维护工作台（修改章节后按 F5 即可预览）')
        .replace('<!-- BOOK_SCRIPTS -->', scripts_html)
    )
    return shell.encode('utf-8')


class Problem(Exception):
    def __init__(self, status: int, message: str):
        self.status = status
        self.message = message


class SingleNoteStore:
    def __init__(self, file_path: Path):
        self.file = file_path.resolve()
        self.file.parent.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        if not self.file.exists():
            self._write(self._empty_doc())

    def _empty_doc(self) -> dict:
        t = now_iso()
        return {
            'format': FORMAT,
            'id': str(uuid.uuid4()),
            'book_id': BOOK_ID,
            'title': '教材批注',
            'revision': 1,
            'created_at': t,
            'updated_at': t,
            'annotations': [],
        }

    def _validate(self, doc: dict) -> dict:
        if not isinstance(doc, dict) or doc.get('book_id') != BOOK_ID:
            raise Problem(400, '批注数据不属于本教材')
        if not isinstance(doc.get('annotations'), list):
            raise Problem(400, '批注列表格式不正确')
        return doc

    def _write(self, doc: dict):
        fd, temp = tempfile.mkstemp(prefix='.writing-', dir=str(self.file.parent))
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as out:
                json.dump(doc, out, ensure_ascii=False, indent=2)
                out.write('\n')
                out.flush()
                os.fsync(out.fileno())
            os.replace(temp, self.file)
        finally:
            if os.path.exists(temp):
                os.unlink(temp)

    def read(self) -> dict:
        with self.lock:
            if not self.file.exists():
                doc = self._empty_doc()
                self._write(doc)
                return doc
            try:
                return self._validate(json.loads(self.file.read_text(encoding='utf-8')))
            except (ValueError, UnicodeError):
                raise Problem(400, f'批注文件损坏，请检查：{self.file}')

    def save(self, incoming: dict, deleted_ids=None) -> dict:
        with self.lock:
            self._validate(incoming)
            old = self.read()
            old_map = {a['id']: a for a in old.get('annotations', []) if isinstance(a, dict) and a.get('id')}
            deleted = set(deleted_ids) if isinstance(deleted_ids, list) else None

            merged = []
            seen = set()
            for inc_a in incoming.get('annotations', []):
                if not isinstance(inc_a, dict) or not inc_a.get('id'):
                    continue
                aid = inc_a['id']
                if deleted is not None and aid in deleted:
                    continue
                seen.add(aid)
                old_a = old_map.get(aid)
                if old_a is None:
                    merged.append(inc_a)
                else:
                    old_ts = str(old_a.get('updated_at') or '')
                    inc_ts = str(inc_a.get('updated_at') or '')
                    if old_ts > inc_ts:
                        merged.append(old_a)
                    else:
                        # Keep client's newer edit while preserving any server-recorded replies
                        combined = dict(inc_a)
                        old_replies = old_a.get('replies') or []
                        inc_replies = list(inc_a.get('replies') or [])
                        inc_reply_ids = {r.get('id') for r in inc_replies if isinstance(r, dict)}
                        for r in old_replies:
                            if isinstance(r, dict) and r.get('id') not in inc_reply_ids:
                                inc_replies.append(r)
                        if inc_replies:
                            combined['replies'] = inc_replies
                        merged.append(combined)

            if deleted is not None:
                for aid, old_a in old_map.items():
                    if aid not in seen and aid not in deleted:
                        merged.append(old_a)

            doc = dict(incoming)
            doc['format'] = FORMAT
            doc['book_id'] = BOOK_ID
            doc['annotations'] = merged
            doc['revision'] = int(old.get('revision', 0)) + 1
            doc['updated_at'] = now_iso()
            self._write(doc)
            return doc

    def patch(self, patches: dict) -> tuple:
        if not isinstance(patches, dict):
            raise Problem(400, 'patches 格式不正确')
        with self.lock:
            doc = self.read()
            ts = now_iso()
            updated = 0
            for a in doc.get('annotations', []):
                aid = a.get('id')
                if not aid or aid not in patches:
                    continue
                p = patches[aid]
                if not isinstance(p, dict):
                    continue
                changed_this = False
                if 'reanchor_segment' in p or 'new_page_id' in p:
                    old_target = a.get('target') or {}
                    new_target = dict(old_target)
                    if 'new_page_id' in p and p['new_page_id']:
                        new_target['page_id'] = p['new_page_id']
                    if 'reanchor_segment' in p and p['reanchor_segment']:
                        new_target['segments'] = [p['reanchor_segment']]
                    if new_target != old_target:
                        a.setdefault('target_history', []).append(old_target)
                        a['target'] = new_target
                        changed_this = True
                if 'status' in p and p['status'] in ('open', 'review', 'resolved'):
                    if a.get('status') != p['status']:
                        a['status'] = p['status']
                        changed_this = True
                reply_body = (p.get('reply') or '').strip()
                if reply_body:
                    replies = a.setdefault('replies', [])
                    if not any(isinstance(r, dict) and r.get('body', '').strip() == reply_body for r in replies):
                        replies.append({
                            'id': str(uuid.uuid4()),
                            'body': reply_body,
                            'created_at': ts,
                        })
                        changed_this = True
                if changed_this:
                    a['updated_at'] = ts
                    updated += 1
            if updated:
                doc['revision'] = int(doc.get('revision', 0)) + 1
                doc['updated_at'] = ts
                self._write(doc)
            return doc, updated


def make_server(note_file: Path, port: int) -> ThreadingHTTPServer:
    store = SingleNoteStore(note_file)
    allowed_roots = [
        (ROOT / 'src').resolve(),
        (ROOT / 'assets').resolve(),
        (ROOT / 'vendor').resolve(),
    ]

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def send(self, status: int, data, mime='application/json; charset=utf-8', cache='no-store'):
            raw = json.dumps(data, ensure_ascii=False).encode('utf-8') if mime.startswith('application/json') else data
            self.send_response(status)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(raw)))
            self.send_header('Cache-Control', cache)
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.end_headers()
            self.wfile.write(raw)

        def check_local_host(self):
            host = self.headers.get('Host', '')
            valid = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
            if host not in valid:
                raise Problem(403, '仅允许通过本地地址访问')

        def read_json(self):
            self.check_local_host()
            size = int(self.headers.get('Content-Length', '0'))
            if size <= 0 or size > 20 * 1024 * 1024:
                raise Problem(400, '请求体积异常')
            return json.loads(self.rfile.read(size).decode('utf-8'))

        def handle_safe(self, fn):
            try:
                fn()
            except Problem as e:
                self.send(e.status, {'error': e.message})
            except ConnectionError:
                pass
            except Exception as e:
                self.send(500, {'error': f'服务器内部错误：{e}'})

        def do_GET(self):
            def run():
                self.check_local_host()
                route = unquote(urlsplit(self.path).path)
                if route in ('/', '/index.html'):
                    self.send(200, build_live_index_html(), 'text/html; charset=utf-8')
                    return
                if route == '/api/health':
                    self.send(200, {'service': 'dip-annotations-single', 'book_id': BOOK_ID})
                    return
                if route == '/api/annotations':
                    self.send(200, {'doc': store.read(), 'file': str(store.file)})
                    return
                if route == '/favicon.ico':
                    self.send(204, b'', 'image/x-icon')
                    return

                # Serve static files from /src, /assets, /vendor
                rel = route.lstrip('/')
                candidate = (ROOT / rel).resolve()
                # Fallback for KaTeX fonts if requested under /vendor/katex/fonts/*.woff2
                if not candidate.is_file() and rel.startswith('vendor/katex/fonts/'):
                    alt = (ROOT / 'vendor' / 'katex' / Path(rel).name).resolve()
                    if alt.is_file():
                        candidate = alt
                if not any(str(candidate).startswith(str(r)) for r in allowed_roots) or not candidate.is_file():
                    raise Problem(404, f'未找到文件：{route}')
                mime = mimetypes.guess_type(candidate.name)[0] or 'application/octet-stream'
                if mime.startswith(('text/', 'application/javascript', 'application/json')):
                    mime += '; charset=utf-8'
                cache = 'public, max-age=3600' if rel.startswith(('assets/', 'vendor/')) else 'no-store'
                self.send(200, candidate.read_bytes(), mime, cache=cache)

            self.handle_safe(run)

        def do_PUT(self):
            def run():
                route = urlsplit(self.path).path
                if route != '/api/annotations':
                    raise Problem(404, '接口不存在')
                body = self.read_json()
                saved = store.save(body.get('doc'), body.get('deleted_ids'))
                self.send(200, {'doc': saved, 'file': str(store.file)})

            self.handle_safe(run)

        def do_POST(self):
            def run():
                route = urlsplit(self.path).path
                if route == '/api/annotations/patch':
                    body = self.read_json()
                    saved, updated = store.patch(body.get('patches'))
                    self.send(200, {'doc': saved, 'updated': updated, 'file': str(store.file)})
                    return
                if route == '/api/shutdown':
                    self.check_local_host()
                    self.send(200, {'stopped': True})
                    threading.Thread(target=self.server.shutdown, daemon=True).start()
                    return
                raise Problem(404, '接口不存在')

            self.handle_safe(run)

    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    server.store = store
    return server


def pick_port(preferred: int) -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(('127.0.0.1', preferred)) != 0:
            return preferred
    for candidate in range(preferred + 1, preferred + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(('127.0.0.1', candidate)) != 0:
                return candidate
    return 0


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(errors='replace')
    parser = argparse.ArgumentParser(description='启动《数字图像处理》本地免编译阅读与单用户批注服务')
    parser.add_argument('--notes', type=Path, default=ROOT / 'local-notes' / 'annotations.json', help='本地批注 JSON 文件路径')
    parser.add_argument('--port', type=int, default=8767, help='首选本地端口（若被占用自动顺延）')
    parser.add_argument('--strict-port', action='store_true', help='严格使用指定端口，不自动顺延')
    parser.add_argument('--open', action='store_true', help='启动后自动打开默认浏览器')
    parser.add_argument('--banner', action='store_true', help='打印启动引导横幅（供一键启动脚本调用）')
    args = parser.parse_args()

    if args.banner:
        print('正在启动《数字图像处理》本地免编译阅读与批注服务...', flush=True)
        print('批注将自动保存至 local-notes\\annotations.json（已被 Git 忽略，不会上传 GitHub）。\n', flush=True)

    port = args.port if args.strict_port else pick_port(args.port)
    server = make_server(args.notes, port)
    url = f'http://127.0.0.1:{server.server_port}/'
    print(f'数字教材本地工作台：{url}', flush=True)
    print(f'本地私有批注文件：{server.store.file}', flush=True)
    print('提示：直接修改 src/chapters/*.js 后在浏览器按 F5 即可刷新查看，无需重新打包 HTML。', flush=True)
    if args.open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
