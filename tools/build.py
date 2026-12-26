"""《数字图像处理》交互式数字教材构建器（仅使用 Python 3.8+ 标准库，零第三方依赖）。

支持三种构建模式：
  --mode web     构建多文件快速加载静态站点 -> dist/web/
  --mode single  构建单文件完全离线自包含版 -> dist/数字图像处理-交互教材.html
  --mode pages   同时构建 GitHub Pages 站点与可供学生一键下载的单文件离线版 -> dist/web/
"""
import argparse
import base64
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOK_ID = 'digital-image-processing'
SINGLE_FILENAME = '数字图像处理-交互教材.html'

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


def find_katex_font(filename: str) -> Path:
    katex = ROOT / 'vendor' / 'katex'
    in_fonts = katex / 'fonts' / filename
    if in_fonts.is_file():
        return in_fonts
    direct = katex / filename
    if direct.is_file():
        return direct
    raise FileNotFoundError(f'缺少 KaTeX 字体文件：{filename}')


def clean_katex_css(inline_base64: bool) -> str:
    katex = ROOT / 'vendor' / 'katex'
    css = (katex / 'katex.min.css').read_text(encoding='utf-8')

    def replace_font(match):
        filename = Path(match.group(1)).name
        if not filename.endswith('.woff2'):
            return ''
        if inline_base64:
            b64 = base64.b64encode(find_katex_font(filename).read_bytes()).decode('ascii')
            return f'url(data:font/woff2;base64,{b64}) format("woff2")'
        return f'url(fonts/{filename}) format("woff2")'

    css = re.sub(r'url\((?:[\"\']?)(fonts/[^)\"\']+)(?:[\"\']?)\)\s*format\([^)]+\)', replace_font, css)
    css = css.replace(',;', ';').replace(',,', ',').replace(',}', '}')
    css = re.sub(r',+;', ';', css)
    return css


def compute_revision() -> str:
    h = hashlib.sha256()
    for rel in SCRIPT_ORDER:
        h.update((ROOT / rel).read_bytes())
        h.update(b'\n')
    return h.hexdigest()[:16]


def load_manifest() -> list:
    return json.loads((ROOT / 'assets' / 'manifest.json').read_text(encoding='utf-8'))


COPYRIGHT_BANNER = (
    '/*!\n'
    ' * 《数字图像处理》交互式数字教材 (Interactive Digital Textbook for Digital Image Processing)\n'
    ' * Copyright (c) 2026 Yiping Jiao (@jiaoyiping630) | https://github.com/jiaoyiping630/DIP-E-Book\n'
    ' * Textbook Content & Original Diagrams: Licensed under CC BY-NC-ND 4.0 (Attribution-NonCommercial-NoDerivatives 4.0).\n'
    ' * Interactive Lab Engine & Framework Source Code: All Rights Reserved. Unauthorized modification, rebranding,\n'
    ' * redistribution, or use in third-party award/grant submissions is strictly prohibited.\n'
    ' */'
)
COPYRIGHT_HTML_COMMENT = (
    '<!--\n'
    '  《数字图像处理》交互式数字教材\n'
    '  Copyright (c) 2026 Yiping Jiao (@jiaoyiping630) | https://github.com/jiaoyiping630/DIP-E-Book\n'
    '  教材图文与教学设计采用 CC BY-NC-ND 4.0（署名-非商业性使用-禁止演绎 4.0 国际）协议开放阅读；\n'
    '  交互实验与前端框架源码保留全部著作权（All Rights Reserved），未经书面许可禁止修改演绎及用于他人成果申报。\n'
    '-->\n'
)


def build_single_html(output_path: Path) -> Path:
    manifest = load_manifest()
    assets_data = {}
    for item in manifest:
        raw = (ROOT / 'assets' / 'images' / item['file']).read_bytes()
        b64 = base64.b64encode(raw).decode('ascii')
        entry = {
            'src': f"data:{item['mime']};base64,{b64}",
            'label': item['label'],
        }
        if item.get('source_url'):
            entry['sourceUrl'] = item['source_url']
        if item.get('source_name'):
            entry['sourceName'] = item['source_name']
        assets_data[item['id']] = entry

    katex = ROOT / 'vendor' / 'katex'
    katex_css = clean_katex_css(inline_base64=True)
    book_css = '\n'.join((ROOT / rel).read_text(encoding='utf-8') for rel in STYLE_ORDER)
    revision = compute_revision()
    meta = {
        'id': BOOK_ID,
        'title': '数字图像处理',
        'revision': revision,
        'mode': 'single',
    }

    scripts = [
        COPYRIGHT_BANNER,
        (katex / 'katex.min.js').read_text(encoding='utf-8'),
        (katex / 'auto-render.min.js').read_text(encoding='utf-8'),
        'window.BOOK_ASSETS=' + json.dumps(assets_data, ensure_ascii=False)
        + ';window.BOOK_META=' + json.dumps(meta, ensure_ascii=False) + ';',
        *((ROOT / rel).read_text(encoding='utf-8') for rel in SCRIPT_ORDER),
    ]

    license_comment = '<!-- KaTeX 0.19.0 license:\n' + (katex / 'LICENSE').read_text(encoding='utf-8') + '\n-->'
    styles_block = f'{license_comment}\n<style>{katex_css}</style>\n<style>{book_css}</style>'
    scripts_block = '\n'.join('<script>' + s.replace('</script', '<\\/script') + '</script>' for s in scripts)

    shell = (ROOT / 'src' / 'shell.html').read_text(encoding='utf-8')
    rendered = (
        shell.replace('<!-- BOOK_STYLES -->', styles_block)
        .replace('<!-- EDITION_BADGE -->', '单文件离线交互版')
        .replace('<!-- FOOTER_EDITION -->', '离线自包含版')
        .replace('<!-- BOOK_SCRIPTS -->', scripts_block)
    )
    html = re.sub(r'^<!doctype html>\r?\n', '<!doctype html>\n' + COPYRIGHT_HTML_COMMENT, rendered, count=1, flags=re.I)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(html, encoding='utf-8')
    return output_path


def build_web_site(web_dir: Path, include_offline_download: bool = False) -> Path:
    if web_dir.exists():
        shutil.rmtree(web_dir)
    (web_dir / 'assets' / 'images').mkdir(parents=True, exist_ok=True)
    (web_dir / 'vendor' / 'katex' / 'fonts').mkdir(parents=True, exist_ok=True)

    manifest = load_manifest()
    assets_data = {}
    for item in manifest:
        src_img = ROOT / 'assets' / 'images' / item['file']
        shutil.copy2(src_img, web_dir / 'assets' / 'images' / item['file'])
        entry = {
            'src': f"./assets/images/{item['file']}",
            'label': item['label'],
        }
        if item.get('source_url'):
            entry['sourceUrl'] = item['source_url']
        if item.get('source_name'):
            entry['sourceName'] = item['source_name']
        assets_data[item['id']] = entry

    katex = ROOT / 'vendor' / 'katex'
    (web_dir / 'vendor' / 'katex' / 'katex.min.css').write_text(clean_katex_css(inline_base64=False), encoding='utf-8')
    for fname in ['katex.min.js', 'auto-render.min.js', 'LICENSE']:
        shutil.copy2(katex / fname, web_dir / 'vendor' / 'katex' / fname)
    for woff2 in list(katex.glob('*.woff2')) + list((katex / 'fonts').glob('*.woff2') if (katex / 'fonts').exists() else []):
        shutil.copy2(woff2, web_dir / 'vendor' / 'katex' / 'fonts' / woff2.name)

    revision = compute_revision()
    meta = {
        'id': BOOK_ID,
        'title': '数字图像处理',
        'revision': revision,
        'mode': 'web',
    }
    if include_offline_download:
        meta['offlineDownloadUrl'] = f'./{SINGLE_FILENAME}'

    book_css = '\n'.join((ROOT / rel).read_text(encoding='utf-8') for rel in STYLE_ORDER)
    (web_dir / 'assets' / 'book.css').write_text(book_css, encoding='utf-8')

    js_chunks = [
        COPYRIGHT_BANNER,
        "'use strict';",
        'window.BOOK_ASSETS=' + json.dumps(assets_data, ensure_ascii=False)
        + ';window.BOOK_META=' + json.dumps(meta, ensure_ascii=False) + ';',
        *((ROOT / rel).read_text(encoding='utf-8') for rel in SCRIPT_ORDER),
    ]
    (web_dir / 'assets' / 'book.js').write_text('\n;\n'.join(js_chunks), encoding='utf-8')

    license_file = ROOT / 'LICENSE'
    if license_file.is_file():
        shutil.copy2(license_file, web_dir / 'LICENSE')

    styles_block = (
        f'<link rel="stylesheet" href="./vendor/katex/katex.min.css">\n'
        f'<link rel="stylesheet" href="./assets/book.css?v={revision[:8]}">'
    )
    scripts_block = (
        f'<script src="./vendor/katex/katex.min.js"></script>\n'
        f'<script src="./vendor/katex/auto-render.min.js"></script>\n'
        f'<script src="./assets/book.js?v={revision[:8]}"></script>'
    )

    shell = (ROOT / 'src' / 'shell.html').read_text(encoding='utf-8')
    rendered = (
        shell.replace('<!-- BOOK_STYLES -->', styles_block)
        .replace('<!-- EDITION_BADGE -->', '在线交互版')
        .replace('<!-- FOOTER_EDITION -->', '在线交互版 · 支持离线单文件下载')
        .replace('<!-- BOOK_SCRIPTS -->', scripts_block)
    )
    html = re.sub(r'^<!doctype html>\r?\n', '<!doctype html>\n' + COPYRIGHT_HTML_COMMENT, rendered, count=1, flags=re.I)
    (web_dir / 'index.html').write_text(html, encoding='utf-8')
    (web_dir / '.nojekyll').write_text('', encoding='utf-8')

    if include_offline_download:
        build_single_html(web_dir / SINGLE_FILENAME)

    return web_dir


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(errors='replace')
    parser = argparse.ArgumentParser(description='构建《数字图像处理》数字教材')
    parser.add_argument('--mode', choices=['web', 'single', 'pages'], default='single', help='构建模式')
    parser.add_argument('--out-dir', type=Path, default=ROOT / 'dist', help='输出根目录（默认 dist/）')
    parser.add_argument('--banner', action='store_true', help='打印打包引导提示（供一键打包脚本调用）')
    args = parser.parse_args()

    if args.banner and args.mode == 'single':
        print('正在打包《数字图像处理》单文件完全离线版 HTML...', flush=True)

    if args.mode == 'single':
        out = build_single_html(args.out_dir / SINGLE_FILENAME)
        print(f'[single] 已生成离线单文件版：{out} ({out.stat().st_size / (1024 * 1024):.2f} MiB)')
    elif args.mode == 'web':
        out = build_web_site(args.out_dir / 'web', include_offline_download=False)
        idx_kb = (out / 'index.html').stat().st_size / 1024
        js_kb = (out / 'assets' / 'book.js').stat().st_size / 1024
        print(f'[web] 已生成静态网页站点：{out} (index.html={idx_kb:.1f} KiB, book.js={js_kb:.1f} KiB)')
    elif args.mode == 'pages':
        out = build_web_site(args.out_dir / 'web', include_offline_download=True)
        offline_mb = (out / SINGLE_FILENAME).stat().st_size / (1024 * 1024)
        print(f'[pages] 已生成 GitHub Pages 完整发布目录：{out}（含在线秒开版与 {offline_mb:.2f} MiB 离线下载版）')


if __name__ == '__main__':
    main()
