"""《数字图像处理》数字教材完整性与仓库规范校验脚本（Python 3.8+ 标准库）。

检查项：
1. 13 个章节文件、全部 61 个页面路由、交互实验声明与初始化器、全部图像素材就位且无断链；
2. 全部核心脚本与图像素材均未被 .gitignore 误忽略；
3. 仓库整洁防线：确保不存在本地私有批注、内部设计文档或超大构建产物混入源码区。
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

FORBIDDEN_NAME_TOKENS = ['题库', '试卷', '真题', 'paper-20', 'annotations.json', '写作约定', 'provenance.json']
FORBIDDEN_CONTENT_TOKENS = ['dip-original']


def fail(msg: str):
    print(f'[FAIL] {msg}', file=sys.stderr)
    sys.exit(1)


def check_assets():
    manifest_path = ROOT / 'assets' / 'manifest.json'
    if not manifest_path.is_file():
        fail('缺少 assets/manifest.json')
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    if len(manifest) < 120:
        fail(f'图像清单数量异常：{len(manifest)}')
    known_ids = set()
    for item in manifest:
        img = ROOT / 'assets' / 'images' / item['file']
        if not img.is_file():
            fail(f"缺少图像文件：{img}")
        sha = hashlib.sha256(img.read_bytes()).hexdigest()
        if sha != item['sha256']:
            fail(f"图像 SHA-256 校验不一致：{item['file']}")
        known_ids.add(item['id'])
    return known_ids


def check_chapters_and_labs(known_assets: set):
    chapters_dir = ROOT / 'src' / 'chapters'
    chapter_files = sorted(chapters_dir.glob('ch*.js'))
    if len(chapter_files) != 13:
        fail(f'期望 13 个独立章节文件，实际找到 {len(chapter_files)} 个')

    cp_re = re.compile(r"""^\s*cp\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]""", re.M)
    ch3_re = re.compile(r"""^\s*\{id:\s*['"]([^'"]+)['"]\s*,\s*num:\s*['"]([^'"]+)['"]""", re.M)
    lab_call_re = re.compile(r"""\blab\(\s*['"]([a-zA-Z0-9_-]+)['"]""")
    asset_ref_re = re.compile(r"""(?:data-asset=["']|assetFigure\([^,]+,\s*['"]|cf\([^,]+,\s*['"])([a-zA-Z0-9_-]+)['"]""")

    page_ids = []
    used_labs = set()
    referenced_assets = set()

    for cf_path in chapter_files:
        text = cf_path.read_text(encoding='utf-8')
        if cf_path.name == 'ch00-overview.js' and "id:'course'" in text.replace(' ', ''):
            page_ids.append('course')
        for _, _, pid in cp_re.findall(text):
            page_ids.append(pid)
        if cf_path.name == 'ch03-spatial.js':
            for pid, _ in ch3_re.findall(text):
                page_ids.append(pid)
        used_labs.update(lab_call_re.findall(text))
        referenced_assets.update(asset_ref_re.findall(text))

    if len(page_ids) != 61:
        fail(f'期望全书共 61 个页面小节，实际解析到 {len(page_ids)} 个')
    if len(set(page_ids)) != 61:
        fail('存在重复的页面 ID')

    missing_assets = referenced_assets - known_assets
    if missing_assets:
        fail(f'章节中引用了不存在的图像 key：{sorted(missing_assets)}')

    # Check lab initializers across src/labs/*.js
    init_re = re.compile(r"""initializers\[['"]([a-zA-Z0-9_-]+)['"]\]\s*=""")
    registered_labs = set()
    for lab_file in (ROOT / 'src' / 'labs').glob('*.js'):
        registered_labs.update(init_re.findall(lab_file.read_text(encoding='utf-8')))

    missing_labs = used_labs - registered_labs
    if missing_labs:
        fail(f'以下章节实验未在 src/labs/ 中注册：{sorted(missing_labs)}')

    return len(chapter_files), len(page_ids), len(used_labs)


def check_repo_safety():
    # Check all non-ignored files (or filesystem excluding dist/ and local-notes/ and .git/)
    skip_dirs = {'.git', 'dist', 'local-notes', '__pycache__'}
    checked_files = 0
    for path in ROOT.rglob('*'):
        if any(part in skip_dirs for part in path.parts):
            continue
        if not path.is_file():
            continue
        checked_files += 1
        rel = path.relative_to(ROOT).as_posix()
        lower_name = path.name.lower()
        for token in FORBIDDEN_NAME_TOKENS:
            if token.lower() in lower_name and rel != '.gitignore' and not rel.startswith('tools/qa/'):
                fail(f'发现禁止入库的文件名：{rel}（命中规则：{token}）')
        size_mb = path.stat().st_size / (1024 * 1024)
        max_mb = 45.0 if rel.startswith('assets/images/') else 5.0
        if size_mb > max_mb:
            fail(f'发现超大单文件（{size_mb:.1f} MiB > {max_mb:.0f} MiB），请勿将打包后的 HTML 或超限大文件放入源码库：{rel}')
        if path.suffix in {'.js', '.html', '.md', '.json', '.py', '.yml'} and rel != 'tools/qa/verify_book.py':
            txt = path.read_text(encoding='utf-8', errors='ignore')
            for ctoken in FORBIDDEN_CONTENT_TOKENS:
                if ctoken in txt:
                    fail(f'文件 {rel} 中包含疑似题库或试卷内容（{ctoken}）')

    # Also verify via git status & check-ignore if git is available
    git_dir = ROOT / '.git'
    if git_dir.exists():
        proc = subprocess.run(
            ['git', '-C', str(ROOT), 'status', '--porcelain', '--ignored'],
            capture_output=True, text=True, encoding='utf-8', errors='replace'
        )
        if proc.returncode == 0:
            for line in proc.stdout.splitlines():
                if not line.startswith('!! '):
                    if any(seg in line for seg in ('local-notes/', 'docs/', 'dist/', '.annotations.json', 'provenance.json')):
                        fail(f'本地私有目录或构建产物未被 .gitignore 忽略：{line}')
                else:
                    ignored_rel = line[3:].strip().strip('"')
                    if ignored_rel.startswith(('src/', 'assets/images/', 'vendor/')) or ignored_rel == 'assets/manifest.json':
                        fail(f'教材必需源码或素材被 .gitignore 误忽略：{ignored_rel}')
    return checked_files


def main():
    known_assets = check_assets()
    n_chapters, n_pages, n_labs = check_chapters_and_labs(known_assets)
    n_files = check_repo_safety()
    print(
        f'[PASS] 校验通过：{n_chapters} 个章节文件、{n_pages} 个页面小节、'
        f'{n_labs} 个交互实验、{len(known_assets)} 张图像素材（SHA-256 全部匹配），'
        f'共检查 {n_files} 个公开仓库文件。'
    )


if __name__ == '__main__':
    main()
