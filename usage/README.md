# Usage Documentation (`usage/`)

[简体中文](#简体中文) | [English](#english)

## 简体中文

本目录包含 MilthmCalc 的多语言用户文档与本地 Markdown 渲染器（不依赖外部 CDN）：

- `usage.html`：主使用说明入口（自动检测浏览器语言 / 读取主页保存的语言偏好，支持 9 种语言切换）
- `milkloud.html`：Milkloud 令牌获取与配置说明（同样支持 9 种语言）
- `zh.html` / `ja.html`：兼容旧链接的入口页，默认分别加载简体中文与日语文档
- `viewer.js` & `viewer.css`：统一文档渲染脚本与样式，支持 KaTeX 公式、代码高亮及交互式 Reality 对照表
- `docs/guide/<lang>.md`：9 种语言的使用说明正文（`zh` / `zh-tw` / `en` / `ja` / `ko` / `ru` / `es` / `it` / `vi`）
- `docs/milkloud/<lang>.md`：9 种语言的 Milkloud 令牌指南正文

如需更新或补充翻译，只需直接编辑 `docs/guide/<lang>.md` 或 `docs/milkloud/<lang>.md` 即可，无需手动拼接 HTML。

---

## English

This directory hosts MilthmCalc's localized user documentation and local-first Markdown viewer (no external CDN dependencies):

- `usage.html`: Main usage guide entry (auto-detects browser language or syncs with the homepage `milthmCalc.lang` preference; supports 9 languages)
- `milkloud.html`: Milkloud token setup guide (supports all 9 languages)
- `zh.html` / `ja.html`: Backward-compatible entry pages defaulting to Simplified Chinese and Japanese
- `viewer.js` & `viewer.css`: Shared Markdown, KaTeX, syntax-highlighting viewer and interactive Reality lookup widget
- `docs/guide/<lang>.md`: Usage guide content in 9 languages (`zh`, `zh-tw`, `en`, `ja`, `ko`, `ru`, `es`, `it`, `vi`)
- `docs/milkloud/<lang>.md`: Milkloud token guide content in 9 languages

To update documentation or improve translations, edit the corresponding Markdown files under `docs/guide/` or `docs/milkloud/` directly.
