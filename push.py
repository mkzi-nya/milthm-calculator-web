#!/usr/bin/env python3
"""
Zero-dependency static build & release script for MilthmCalc:
1. Bundles & minifies homepage core JS into `js/dist/app.min.js` (1 request instead of 9).
2. Minifies on-demand renderers into `js/dist/render-milaerno.min.js` and `js/dist/render-canvas.min.js`.
3. Minifies `new_UI.css` into `js/dist/app.min.css`.
4. Splits `lang.json` into compact per-language files `lang/<code>.json` (~5 KB each).
5. Stamps content hashes into `index.html` from `index.model.html`.

Usage:
  python3 push.py              # Interactive build + git push
  python3 push.py y            # Non-interactive build + git push
  python3 push.py --build-only # Only rebuild dist assets & index.html (no git commit/push)
"""

import hashlib
import json
import os
import re
import subprocess
import sys

CORE_JS_BUNDLE = [
    "js/rain.js",
    "js/i18n.js",
    "new_ui.js",
    "js/calc/reality.js",
    "js/calc/assets.js",
    "js/calc/sqlite-lite.js",
    "js/calc/parsers.js",
    "js/calc/render-dom.js",
    "js/calc/render-milaerno.js",
    "js/cha_newui.js",
    "js/milkloud.js",
]

LAZY_JS_FILES = {
    "milaerno": ("js/calc/render-milaerno.js", "js/dist/render-milaerno.min.js"),
    "canvas": ("js/calc/render-canvas.js", "js/dist/render-canvas.min.js"),
}

PLACEHOLDER = "oiiaiooiiiai"

# Tokens after which `/` starts a regex literal rather than division.
REGEX_PRECEDERS = set("([{:;,=!?&|+-*%^~<>")
REGEX_KEYWORDS = {"return", "case", "throw", "typeof", "in", "instanceof", "void", "delete", "new", "else", "do"}


def confirm(prompt: str) -> None:
    answer = input(prompt).strip().lower()
    if answer not in ("y", "yes"):
        print("abort.")
        sys.exit(0)


def short_hash(data: bytes) -> str:
    return hashlib.md5(data).hexdigest()[:15]


def short_hash_file(file_path: str) -> str:
    with open(file_path, "rb") as f:
        return short_hash(f.read())


def minify_css(css: str) -> str:
    # Remove /* ... */ comments
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    # Collapse whitespace
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{}:;,>~])\s*", r"\1", css)
    css = re.sub(r";\}", "}", css)
    return css.strip()


def strip_js_comments_and_indent(src: str) -> str:
    """
    Syntax-safe JS minifier (strips comments, blank lines, and indentation)
    while faithfully preserving string literals, regex literals, and template
    literals (including nested `${...}` expressions).
    """
    out = []
    n = len(src)
    i = 0
    # Track template literal `${...}` brace depth stack
    template_brace_stack = []
    last_sig_char = ""
    last_ident = ""

    while i < n:
        ch = src[i]

        # String literal ('...' or "...")
        if ch in ("'", '"'):
            quote = ch
            start = i
            i += 1
            while i < n:
                if src[i] == "\\":
                    i += 2
                    continue
                if src[i] == quote:
                    i += 1
                    break
                i += 1
            out.append(src[start:i])
            last_sig_char = quote
            last_ident = ""
            continue

        # Template literal (`...`)
        if ch == "`":
            start = i
            i += 1
            while i < n:
                if src[i] == "\\":
                    i += 2
                    continue
                if src[i] == "$" and i + 1 < n and src[i + 1] == "{":
                    out.append(src[start : i + 2])
                    template_brace_stack.append(0)
                    i += 2
                    last_sig_char = "{"
                    last_ident = ""
                    break
                if src[i] == "`":
                    i += 1
                    out.append(src[start:i])
                    last_sig_char = "`"
                    last_ident = ""
                    break
                i += 1
            else:
                out.append(src[start:i])
            continue

        # Closing brace of `${...}` resumes template literal body
        if ch == "}" and template_brace_stack:
            if template_brace_stack[-1] == 0:
                template_brace_stack.pop()
                start = i
                i += 1
                while i < n:
                    if src[i] == "\\":
                        i += 2
                        continue
                    if src[i] == "$" and i + 1 < n and src[i + 1] == "{":
                        out.append(src[start : i + 2])
                        template_brace_stack.append(0)
                        i += 2
                        last_sig_char = "{"
                        last_ident = ""
                        break
                    if src[i] == "`":
                        i += 1
                        out.append(src[start:i])
                        last_sig_char = "`"
                        last_ident = ""
                        break
                    i += 1
                else:
                    out.append(src[start:i])
                continue
            else:
                template_brace_stack[-1] -= 1
                out.append(ch)
                i += 1
                last_sig_char = "}"
                last_ident = ""
                continue

        if ch == "{" and template_brace_stack:
            template_brace_stack[-1] += 1
            out.append(ch)
            i += 1
            last_sig_char = "{"
            last_ident = ""
            continue

        # Single-line comment //
        if ch == "/" and i + 1 < n and src[i + 1] == "/":
            i += 2
            while i < n and src[i] != "\n":
                i += 1
            continue

        # Multi-line comment /* ... */
        if ch == "/" and i + 1 < n and src[i + 1] == "*":
            end = src.find("*/", i + 2)
            i = n if end == -1 else end + 2
            out.append(" ")
            continue

        # Regex literal (/pattern/flags)
        if ch == "/" and (last_sig_char == "" or last_sig_char in REGEX_PRECEDERS or last_ident in REGEX_KEYWORDS):
            start = i
            i += 1
            in_class = False
            while i < n:
                c = src[i]
                if c == "\\":
                    i += 2
                    continue
                if c == "[":
                    in_class = True
                elif c == "]":
                    in_class = False
                elif c == "/" and not in_class:
                    i += 1
                    while i < n and src[i].isalpha():
                        i += 1
                    break
                elif c == "\n":
                    break
                i += 1
            out.append(src[start:i])
            last_sig_char = "/"
            last_ident = ""
            continue

        # Identifier tracking (to detect regex keywords like `return /.../` )
        if ch.isalpha() or ch in ("_", "$"):
            start = i
            i += 1
            while i < n and (src[i].isalnum() or src[i] in ("_", "$")):
                i += 1
            ident = src[start:i]
            out.append(ident)
            last_sig_char = ident[-1]
            last_ident = ident
            continue

        out.append(ch)
        if not ch.isspace():
            last_sig_char = ch
            last_ident = ""
        i += 1

    # Collapse indentation and blank lines outside template literals cleanly
    cleaned = "".join(out)
    lines = []
    in_multiline_tpl = False
    for line in cleaned.splitlines():
        stripped = line.strip()
        if not stripped and not in_multiline_tpl:
            continue
        lines.append(line if in_multiline_tpl else stripped)
        # Rough odd-backtick parity check to preserve indentation inside multi-line templates
        unescaped_ticks = len(re.findall(r"(?<!\\)`", line))
        if unescaped_ticks % 2 == 1:
            in_multiline_tpl = not in_multiline_tpl
    return "\n".join(lines) + "\n"


def build_compact_constants_js(root_dir: str) -> str:
    """Packs `js/constant.js` (~55 KB) into a lossless ~20 KB tuple decoder bundled in `app.min.js`."""
    raw = open(os.path.join(root_dir, "js", "constant.js"), "r", encoding="utf-8").read()
    m = re.search(r"const\s+constants\s*=\s*(\{[\s\S]*\})\s*;?", raw)
    if not m:
        return strip_js_comments_and_indent(raw)
    obj = json.loads(m.group(1))
    names = []
    name_idx = {}
    cats = []
    cat_idx = {}
    rows = []
    for bid, v in obj.items():
        n = v["name"]
        if n not in name_idx:
            name_idx[n] = len(names)
            names.append(n)
        c = v["category"]
        if c not in cat_idx:
            cat_idx[c] = len(cats)
            cats.append(c)
        cv = v["constant"]
        cv3 = v["constantv3"]
        yct = v["yct"]
        ad, ae, af, ag = v.get("ad", 0), v.get("ae", 1), v.get("af", 1), v.get("ag", 0)
        if cv3 == cv and yct == round(cv * 20, 6) and (ad, ae, af, ag) == (0, 1, 1, 0):
            rows.append([bid, name_idx[n], cat_idx[c], cv])
        else:
            rows.append([bid, name_idx[n], cat_idx[c], cv, cv3, yct, ad, ae, af, ag])
    payload = json.dumps({"n": names, "c": cats, "r": rows}, ensure_ascii=False, separators=(",", ":"))
    return (
        "(function(g){if(g.constants)return;"
        f"var d={payload},m={{}},i=0,r,cv;"
        "for(;i<d.r.length;i++){r=d.r[i];cv=r[3];"
        "m[r[0]]={constant:cv,constantv3:r.length>4?r[4]:cv,category:d.c[r[2]],name:d.n[r[1]],"
        "yct:r.length>5?r[5]:Math.round(cv*20*1e6)/1e6,"
        "ad:r.length>6?r[6]:0,ae:r.length>7?r[7]:1,af:r.length>8?r[8]:1,ag:r.length>9?r[9]:0};}"
        "g.constants=m;})(typeof globalThis!=='undefined'?globalThis:this);"
    )


def build_dist_assets(root_dir: str) -> dict:
    dist_dir = os.path.join(root_dir, "js", "dist")
    lang_dir = os.path.join(root_dir, "lang")
    os.makedirs(dist_dir, exist_ok=True)
    os.makedirs(lang_dir, exist_ok=True)

    # 1. Minify CSS
    with open(os.path.join(root_dir, "new_UI.css"), "r", encoding="utf-8") as f:
        min_css = minify_css(f.read())
    css_out = os.path.join(dist_dir, "app.min.css")
    with open(css_out, "w", encoding="utf-8", newline="\n") as f:
        f.write(min_css + "\n")

    # 2. Bundle & minify core homepage JS (including compact constants & MilAerno renderer
    #    so upload/parse and score-sheet generation require ZERO extra JS network requests!)
    core_parts = [build_compact_constants_js(root_dir)]
    for rel in CORE_JS_BUNDLE:
        with open(os.path.join(root_dir, rel), "r", encoding="utf-8") as f:
            core_parts.append(strip_js_comments_and_indent(f.read()))
    app_js_out = os.path.join(dist_dir, "app.min.js")
    with open(app_js_out, "w", encoding="utf-8", newline="\n") as f:
        f.write(";\n".join(core_parts))

    # 3. Minify lazy-loaded renderers (use clean `?v=<hash>` without `#` fragments!)
    lazy_urls = {}
    for key, (src_rel, dst_rel) in LAZY_JS_FILES.items():
        with open(os.path.join(root_dir, src_rel), "r", encoding="utf-8") as f:
            minified = strip_js_comments_and_indent(f.read())
        dst_abs = os.path.join(root_dir, dst_rel)
        with open(dst_abs, "w", encoding="utf-8", newline="\n") as f:
            f.write(minified)
        lazy_urls[key] = f"./{dst_rel}?v={short_hash_file(dst_abs)}"

    lazy_urls["constant"] = f"./js/constant.js?v={short_hash_file(os.path.join(root_dir, 'js/constant.js'))}"
    lazy_urls["tips"] = f"./tips.txt?v={short_hash_file(os.path.join(root_dir, 'tips.txt'))}"
    lazy_urls["tipsHtml"] = f"./tips_html.txt?v={short_hash_file(os.path.join(root_dir, 'tips_html.txt'))}"
    lazy_urls["authors"] = f"./authors.txt?v={short_hash_file(os.path.join(root_dir, 'authors.txt'))}"

    # 4. Split lang.json into compact per-language files with per-file cache hashes
    lang_json_path = os.path.join(root_dir, "lang.json")
    with open(lang_json_path, "r", encoding="utf-8") as f:
        lang_catalog = json.load(f)
    lang_urls = {}
    for code, table in lang_catalog.items():
        out_path = os.path.join(lang_dir, f"{code}.json")
        with open(out_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(table, f, ensure_ascii=False, separators=(",", ":"))
        lang_urls[code] = f"./lang/{code}.json?v={short_hash_file(out_path)}"
    lazy_urls["lang"] = lang_urls
    lazy_urls["langAll"] = f"./lang.json?v={short_hash_file(lang_json_path)}"

    # 5. Compute deterministic build version across all mutable homepage assets
    version_hasher = hashlib.md5()
    for part in [
        short_hash_file(os.path.join(root_dir, "index.model.html")),
        short_hash_file(css_out),
        short_hash_file(app_js_out),
        json.dumps(lazy_urls, sort_keys=True, separators=(",", ":")),
    ]:
        version_hasher.update(part.encode("utf-8"))
    build_version = version_hasher.hexdigest()[:12]

    version_json_path = os.path.join(root_dir, "version.json")
    with open(version_json_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump({"v": build_version}, f, separators=(",", ":"))
        f.write("\n")

    # 6. Stamp cache-busting hashes onto usage/*.html docs viewers
    stamp_usage_pages(root_dir)

    return {
        "appCssHash": short_hash_file(css_out),
        "appJsHash": short_hash_file(app_js_out),
        "inlineCss": min_css.replace("../../assets/", "./assets/"),
        "inlineLangZh": json.dumps({"zh": lang_catalog.get("zh", {})}, ensure_ascii=False, separators=(",", ":")),
        "buildVersion": build_version,
        "lazyUrls": lazy_urls,
        "localeCount": len(lang_catalog),
    }


def stamp_usage_pages(root_dir: str) -> None:
    usage_dir = os.path.join(root_dir, "usage")
    viewer_css = os.path.join(usage_dir, "viewer.css")
    viewer_js = os.path.join(usage_dir, "viewer.js")
    if not (os.path.isfile(viewer_css) and os.path.isfile(viewer_js)):
        return

    css_hash = short_hash_file(viewer_css)
    js_hash = short_hash_file(viewer_js)

    docs_hasher = hashlib.md5()
    docs_root = os.path.join(usage_dir, "docs")
    if os.path.isdir(docs_root):
        for dirpath, _, filenames in sorted(os.walk(docs_root)):
            for fname in sorted(filenames):
                if fname.endswith(".md"):
                    fpath = os.path.join(dirpath, fname)
                    docs_hasher.update(os.path.relpath(fpath, docs_root).encode("utf-8"))
                    docs_hasher.update(short_hash_file(fpath).encode("utf-8"))
    docs_hash = docs_hasher.hexdigest()[:12]

    for html_name in ("usage.html", "milkloud.html", "zh.html", "ja.html"):
        html_path = os.path.join(usage_dir, html_name)
        if not os.path.isfile(html_path):
            continue
        with open(html_path, "r", encoding="utf-8") as f:
            html = f.read()
        html = re.sub(r'href="\./viewer\.css(?:\?[^"]*)?"', f'href="./viewer.css?v={css_hash}"', html)
        html = re.sub(r'src="\./viewer\.js(?:\?[^"]*)?"', f'src="./viewer.js?v={js_hash}"', html)
        if 'data-docs-ver="' in html:
            html = re.sub(r'data-docs-ver="[^"]*"', f'data-docs-ver="{docs_hash}"', html)
        else:
            html = re.sub(r"(<body\b[^>]*)(>)", rf'\1 data-docs-ver="{docs_hash}"\2', html, count=1)
        with open(html_path, "w", encoding="utf-8", newline="\n") as f:
            f.write(html)


def build_index_html(root_dir: str) -> None:
    meta = build_dist_assets(root_dir)
    model_path = os.path.join(root_dir, "index.model.html")
    output_path = os.path.join(root_dir, "index.html")

    with open(model_path, "r", encoding="utf-8") as f:
        content = f.read()

    manifest_json = json.dumps(meta["lazyUrls"], ensure_ascii=False, separators=(",", ":"))
    updated = content.replace("__MC_ASSETS_MANIFEST__", manifest_json)
    updated = updated.replace("__MC_INLINE_CSS__", meta["inlineCss"])
    updated = updated.replace("__MC_INLINE_LANG_DATA__", meta["inlineLangZh"])
    updated = updated.replace("__MC_BUILD_VERSION__", meta["buildVersion"])
    updated = updated.replace("__MC_APP_CSS_HASH__", meta["appCssHash"])
    updated = updated.replace("__MC_APP_JS_HASH__", meta["appJsHash"])
    # Backwards-compatible placeholder replacement if present
    updated = updated.replace(
        f'./js/dist/app.min.css?ver=!##{PLACEHOLDER}##!',
        f'./js/dist/app.min.css?v={meta["appCssHash"]}',
    )
    updated = updated.replace(
        f'./js/dist/app.min.js?ver=!##{PLACEHOLDER}##!',
        f'./js/dist/app.min.js?v={meta["appJsHash"]}',
    )

    with open(output_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(updated)

    css_kb = os.path.getsize(os.path.join(root_dir, "js/dist/app.min.css")) / 1024
    js_kb = os.path.getsize(os.path.join(root_dir, "js/dist/app.min.js")) / 1024
    print(
        f"Built dist assets: app.min.css ({css_kb:.1f} KB), app.min.js ({js_kb:.1f} KB), "
        f"version {meta['buildVersion']}, {meta['localeCount']} split locale files -> {output_path}"
    )


def main() -> None:
    script_dir = os.path.abspath(os.path.dirname(__file__))
    args = [a.lower() for a in sys.argv[1:]]
    build_only = "--build-only" in args
    auto_yes = "y" in args

    if not build_only and not auto_yes:
        confirm("真的要继续吗？确保你的修改已应用于 index.model.html，所有 index.html 的修改将丢失！(y/[n])：")

    build_index_html(script_dir)

    if build_only:
        return

    if not auto_yes:
        confirm('要执行 git add . && git commit -m "meow" && git push origin main 吗？(y/[n])：')

    subprocess.run(["git", "add", "."], cwd=script_dir, check=True)
    subprocess.run(["git", "commit", "-m", "meow"], cwd=script_dir, check=True)
    subprocess.run(["git", "push", "origin", "main"], cwd=script_dir, check=True)


if __name__ == "__main__":
    main()
