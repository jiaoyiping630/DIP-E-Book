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
# 全书术语与文风一致性门禁（单极脉冲统一称“盐噪声/椒噪声”，禁用非规范别名、口语化 AI 词汇与交互自夸话术）
FORBIDDEN_SRC_STYLE_TOKENS = [
    '胡椒', '白盐', '亮盐', '暗椒', '黑椒', '钉死', '写死', '死死', '切中要害',
    '支持按住鼠标', '纯本地浏览器计算', '单文件页面', '在浏览器内实时运行', '底部状态栏还实时',
    '公平对决台', '交互推演台', '水印攻防实验台', '精简交互实验', '高分辨率实验', '高分辨率粘连圆盘',
]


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
    if len(chapter_files) != 22:
        fail(f'期望 22 个独立章节文件，实际找到 {len(chapter_files)} 个')

    for tool_rel in ('tools/build.py', 'tools/dev_server.py'):
        tool_txt = (ROOT / tool_rel).read_text(encoding='utf-8')
        for cf_p in chapter_files:
            rel_cf = f'src/chapters/{cf_p.name}'
            if rel_cf not in tool_txt:
                fail(f'{tool_rel} 的 SCRIPT_ORDER 漏载了章节脚本：{rel_cf}')

    cp_re = re.compile(r"""^\s*cp\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]""", re.M)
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
        used_labs.update(lab_call_re.findall(text))
        referenced_assets.update(asset_ref_re.findall(text))

    if len(page_ids) != 106:
        fail(f'期望全书共 106 个页面小节，实际解析到 {len(page_ids)} 个')
    if len(set(page_ids)) != 106:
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
        if path.suffix == '.cmd':
            raw_cmd = path.read_bytes()
            if any(b > 127 for b in raw_cmd):
                fail(f'Windows 批处理脚本 {rel} 含有非 ASCII 字节（在中文 PowerShell / CP936 下易引发乱码），请将中文提示交由 Python 打印')
            if b'\r\n' not in raw_cmd or b'\n' in raw_cmd.replace(b'\r\n', b''):
                fail(f'Windows 批处理脚本 {rel} 必须使用 CRLF 换行符')
        if path.suffix in {'.js', '.html', '.md', '.json', '.py', '.yml'} and rel != 'tools/qa/verify_book.py':
            txt = path.read_text(encoding='utf-8', errors='ignore')
            for ctoken in FORBIDDEN_CONTENT_TOKENS:
                if ctoken in txt:
                    fail(f'文件 {rel} 中包含疑似题库或试卷内容（{ctoken}）')
            if rel.startswith('src/') and path.suffix == '.js':
                for stoken in FORBIDDEN_SRC_STYLE_TOKENS:
                    if stoken in txt:
                        fail(f'文件 {rel} 中包含禁用非规范术语或口语化词汇（{stoken}），请统一为规范教材表达')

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


def check_js_syntax():
    for js_path in sorted((ROOT / 'src').rglob('*.js')):
        rel = js_path.relative_to(ROOT).as_posix()
        code = js_path.read_text(encoding='utf-8')
        n, i, line, col = len(code), 0, 1, 1
        stack = []
        prev_sig = ''

        def adv(steps=1):
            nonlocal i, line, col
            for _ in range(steps):
                if i < n:
                    if code[i] == '\n':
                        line += 1
                        col = 1
                    else:
                        col += 1
                    i += 1

        while i < n:
            ch = code[i]
            top = stack[-1][0] if stack else None
            if top == '`':
                if ch == '\\':
                    adv(2)
                    continue
                if ch == '`':
                    stack.pop()
                    cl, cc = line, col
                    adv(1)
                    j = i
                    while j < n and code[j] in ' \t\r\n':
                        j += 1
                    if j < n and code[j] not in (',', ')', '+', ';', '}', ']', ':', '?'):
                        fail(f'JS 模板字符串疑似混入未转义反引号：{rel}:{cl}:{cc}（闭合后紧跟 {code[j]!r}）')
                    prev_sig = '`'
                    continue
                if ch == '$' and i + 1 < n and code[i + 1] == '{':
                    stack.append(('${', line, col))
                    adv(2)
                    prev_sig = '${'
                    continue
                adv(1)
                continue

            if ch in ' \t\r\n':
                adv(1)
                continue
            if ch == '/' and i + 1 < n and code[i + 1] == '/':
                while i < n and code[i] != '\n':
                    adv(1)
                continue
            if ch == '/' and i + 1 < n and code[i + 1] == '*':
                sl, sc = line, col
                adv(2)
                while i + 1 < n and not (code[i] == '*' and code[i + 1] == '/'):
                    adv(1)
                if i + 1 >= n:
                    fail(f'JS 多行注释未闭合：{rel}:{sl}:{sc}')
                adv(2)
                continue
            if ch in ("'", '"'):
                q, sl, sc = ch, line, col
                adv(1)
                while i < n and code[i] != q:
                    if code[i] == '\\':
                        adv(2)
                        continue
                    if code[i] == '\n':
                        fail(f'JS 字符串未闭合：{rel}:{sl}:{sc}')
                    adv(1)
                if i >= n:
                    fail(f'JS 字符串未闭合：{rel}:{sl}:{sc}')
                adv(1)
                prev_sig = 'str'
                continue
            if ch == '`':
                stack.append(('`', line, col))
                adv(1)
                continue
            if ch == '/' and prev_sig in ('', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', ';', '=>', 'return'):
                sl, sc = line, col
                adv(1)
                in_cc = False
                while i < n:
                    if code[i] == '\\':
                        adv(2)
                        continue
                    if code[i] == '[':
                        in_cc = True
                        adv(1)
                        continue
                    if code[i] == ']':
                        in_cc = False
                        adv(1)
                        continue
                    if code[i] == '/' and not in_cc:
                        adv(1)
                        while i < n and code[i].isalpha():
                            adv(1)
                        break
                    if code[i] == '\n':
                        fail(f'JS 正则字面量未闭合：{rel}:{sl}:{sc}')
                    adv(1)
                prev_sig = 're'
                continue
            if ch in '([{':
                stack.append((ch, line, col))
                adv(1)
                prev_sig = ch
                continue
            if ch in ')]}':
                if not stack:
                    fail(f'JS 多余闭合括号 {ch!r}：{rel}:{line}:{col}')
                ot, ol, oc = stack[-1]
                if ch == '}' and ot == '${':
                    stack.pop()
                    adv(1)
                    continue
                exp = {')': '(', ']': '[', '}': '{'}[ch]
                if ot != exp:
                    fail(f'JS 括号不匹配：{rel}:{line}:{col} 处遇到 {ch!r}，但 {ol}:{oc} 打开的是 {ot!r}')
                stack.pop()
                adv(1)
                prev_sig = ch
                continue
            if ch.isalpha() or ch in '_$':
                s = i
                while i < n and (code[i].isalnum() or code[i] in '_$'):
                    adv(1)
                prev_sig = 'return' if code[s:i] == 'return' else 'id'
                continue
            adv(1)
            prev_sig = ch

        if stack:
            fail(f'JS 文件末尾存在未闭合符号 {stack[-1]}：{rel}')


def main():
    check_js_syntax()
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
