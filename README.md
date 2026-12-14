# MilthmCalc (`milthm-calculator-web`)

**简体中文** | [繁體中文](./README.zh-TW.md) | [English](./README.en.md) | [日本語](./README.ja.md)

纯前端、零构建部署的 **Milthm** 查分器（Reality 计算器）与 Milthm Wiki 静态站点。所有存档解析、Reality 计算与查分图生成均在浏览器本地完成，无需后端服务器。

- **在线服务 / 镜像**：[mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- **原存储库**：[bitbucket.org/lmsdscav/milthm-calculator-web](https://bitbucket.org/lmsdscav/milthm-calculator-web/)（本分支专注于纯前端核心查分功能与 Wiki）
- **使用说明（9 种语言）**：[usage/usage.html](./usage/usage.html) · [Milkloud 令牌帮助](./usage/milkloud.html)

---

## 核心功能

- **多渠道导入成绩**：
  - 支持直接上传 `saves.db`（SQLite）、`data.db`（游玩历史）、`.json` / `.txt`、旧版 `.xml` / `prefs` / `.reg`，以及本站生成的带内嵌存档数据的 `.png` 查分图。
  - 内置 **Milkloud 令牌管理**（`js/milkloud.js`），支持 `.cn` / `.com` 双服务器、多账号切换及 `auto` / `touch` / `keyboard` / `mixed` 偏好模式在线获取 Best 20。
- **Score V3 Reality 计算**：
  - 完整实现 Milthm 4.0+ Score V3 单曲 Reality 分段函数、Best 20 平均值计算及反推目标分数（`>> Goal`）。
- **双主题查分图导出**：
  - **MilAerno 主题**：可交互 HTML 查分图，支持切换背景、调节背景暗化、缩放与宽度、兼容模式、打印 PDF 与高清 PNG 导出（自动附加 `userdata:` 以便恢复成绩）。
  - **经典 Canvas 主题**：一键导出经典排版 PNG；导入 `data.db` 时可自动生成 Reality 趋势折线图 + Panyi 五维能力雷达图 + 最近 10 次游玩记录。
- **配套工具与 Wiki**：
  - **存档解析器 / 编辑器**（`prefedit.html`）：查看、排序、编辑成绩并重新打包为 `saves.db`。
  - **定数表生成器**（`table.html` + `pic.js`）：按难度与定数范围导出定数图。
  - **Milthm Wiki**（`wiki/`）：曲目详情、定数表、曲师/谱师/画师统计、独占曲列表与 Reality 对照表。
- **全站 9 语言国际化（i18n）**：
  - 查分器界面（`lang.json` + `js/i18n.js`）与用户文档（`usage/docs/`）均支持 `zh`、`zh-tw`、`en`、`ja`、`ko`、`ru`、`es`、`it`、`vi`，并自动同步语言偏好。

---

## 目录结构

```text
milthm-calculator-web/
├── index.html              # 主页（由 push.py 从 index.model.html 生成并注入哈希）
├── index.model.html        # 主页模板
├── push.py                 # 静态资源哈希注入与发布脚本（支持 --build-only）
├── lang.json               # 9 语言 UI 翻译表
├── new_UI.css / new_ui.js  # 主页样式与弹窗辅助工具
├── prefedit.html           # 存档解析 / 编辑工具
├── table.html / pic.js     # 定数表图片生成工具
├── js/
│   ├── constant.js         # 谱面定数与雷达参数映射（由 constant.py 生成）
│   ├── constant.py         # resources/resources.json -> js/constant.js 转换脚本
│   ├── cha_newui.js        # 查分器入口与全局兼容层
│   ├── milkloud.js         # Milkloud API 令牌管理与 B20 拉取
│   ├── i18n.js             # 主页国际化控制器与设置弹窗
│   ├── rain.js             # 动态雨滴天气 Canvas 背景
│   ├── sql-wasm.js/.wasm   # SQLite WASM 运行时
│   └── calc/               # 模块化核心引擎
│       ├── reality.js      # Score V3 Reality 计算、反推与记录处理（纯逻辑）
│       ├── assets.js       # 按需封面/图标加载、缓存、动态脚本与 Tips 加载
│       ├── sqlite-lite.js  # 零依赖纯 JS SQLite 3 只读解析器（免下载 686 KB WASM）
│       ├── parsers.js      # saves.db / data.db / PNG / XML / prefs / reg 解析器
│       ├── render-dom.js   # 主页卡片网格与设置读取
│       ├── render-milaerno.js # MilAerno 交互查分图生成器
│       └── render-canvas.js   # 经典 Canvas 查分图与历史趋势/雷达图
├── usage/                  # 9 语言本地化用户文档与本地 Markdown 渲染器
│   ├── usage.html / milkloud.html / zh.html / ja.html
│   ├── viewer.js / viewer.css
│   └── docs/{guide,milkloud}/<lang>.md
├── docs/                   # 开发者与技术文档（中文 / English / 日本語）
├── wiki/                   # Milthm Wiki 静态应用与回归测试
├── resources/              # 曲目元数据与构建脚本
└── tests/                  # Node.js 零依赖单元测试
```

---

## 本地开发与测试

本项目为纯静态站点，无需安装 npm 依赖，只需任意静态 HTTP 服务器与 Node.js（用于运行测试）：

```bash
# 1. 启动本地静态服务器
python3 -m http.server 8000
# 然后在浏览器访问 http://localhost:8000/

# 2. 修改 index.model.html 或 js/ 后重新生成 index.html（不触发 git push）
python3 push.py --build-only

# 3. 运行核心计算器与文档测试
node tests/calc.test.cjs

# 4. 运行 Wiki 回归测试
node wiki/tests/regression.cjs
```

---

## 详细技术文档

| 文档 | 简体中文 | English | 日本語 |
|-|-|-|-|
| 架构与模块设计 | [docs/architecture.md](./docs/architecture.md) | [docs/en/architecture.md](./docs/en/architecture.md) | [docs/ja/architecture.md](./docs/ja/architecture.md) |
| 数据格式与算法规范 | [docs/data-formats.md](./docs/data-formats.md) | [docs/en/data-formats.md](./docs/en/data-formats.md) | [docs/ja/data-formats.md](./docs/ja/data-formats.md) |
| 贡献与本地化指南 | [docs/contributing.md](./docs/contributing.md) | [docs/en/contributing.md](./docs/en/contributing.md) | [docs/ja/contributing.md](./docs/ja/contributing.md) |

---

## 贡献者与致谢

感谢所有的贡献者！

- **主要负责人**：mkzi_nya、不是xyn喵~
- **脚本**：mkzi_nya、不是xyn喵~
- **前端 & 后端 & 托管**：不是xyn喵~
- **UI / 查分图**：不是xyn喵~、xzadudu179
- **文档**：mkzi_nya、xyh5033、不是xyn喵~、纸喵柚nya、"火猫"
- **其他**：Autumn、libchara-dev、Panyi
- **特别鸣谢**：mkzi_nya(归梦)、不是xyn喵~、libchara-dev、Autumn、Panyi、Eric_Lian、xzadudu179、xyh5033、纸喵柚nya、"火猫"

## 许可证

本项目基于 [WTFPL](./LICENSE.txt) 发布。
