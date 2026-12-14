# 架构与模块设计

**简体中文** | [English](./en/architecture.md) | [日本語](./ja/architecture.md)

本文档说明 `milthm-calculator-web` 的前端架构、核心模块职责、数据流以及对外兼容接口。

---

## 设计原则

1. **零构建、纯静态部署**：所有脚本使用原生 UMD/IIFE 模式，直接挂在 `globalThis.MilthmCalc` 命名空间下；既可直接托管于 GitHub Pages 等静态服务器，也可通过 CommonJS `require()` 在 Node.js 中直接做单元测试。
2. **单一职责拆分**：将原 3,000+ 行的 `js/cha_newui.js` 拆分为 6 个独立子模块（`js/calc/*`）与 1 个入口门面，逻辑与渲染彻底解耦。
3. **向后兼容**：保留所有历史全局函数（如 `processData`、`upl`、`loadImage_nya`、`achive_loadImage_nya`、`changeColumns`、`reality`、`curlt`、`findScore`）与 `window.*` 状态字段，确保 `index.html`、`js/milkloud.js` 等调用方无缝衔接。
4. **本地优先与安全**：所有存档解析、SQLite 查询和图片生成都在本地完成；DOM 渲染全程使用 `textContent` / 安全转义；MilAerno 内嵌用户数据使用 `<script type="application/json">` 安全封装，避免字符串注入。

---

## 数据流总览

```mermaid
flowchart LR
  subgraph Input["输入源"]
    F["文件上传<br/>saves.db / data.db / png / json / xml / prefs / reg"]
    M["Milkloud 令牌<br/>js/milkloud.js"]
    T["手动粘贴 JSON<br/>#inputData"]
  end

  subgraph Core["核心层 (js/calc/)"]
    P["parsers.js<br/>SQLite / PNG / 文本解析"]
    R["reality.js<br/>V3 Reality 算法与统计"]
    A["assets.js<br/>CSS 封面缓存 / Tips / DataURL"]
  end

  subgraph Facade["入口门面"]
    E["js/cha_newui.js<br/>状态管理 & 全局兼容层"]
  end

  subgraph Render["渲染层"]
    D["render-dom.js<br/>主页用户信息 & 卡片网格"]
    MA["render-milaerno.js<br/>MilAerno 交互查分图"]
    CV["render-canvas.js<br/>旧版 Canvas & 历史雷达图"]
  end

  F --> P --> E
  M --> T --> E
  E --> R --> E
  E --> D
  E --> MA
  E --> CV
  A --> MA
  A --> CV
```

---

## 模块职责说明

### 1. `js/calc/reality.js`（纯计算与数据结构）
无任何 DOM 依赖，可直接在 Node.js 测试或被 `prefedit.html`、`usage/viewer.js` 复用：
- `calculateReality(score, constant)`：Score V3 分段 Reality 公式。
- `calculateBest20Average(records)`：计算正值单曲 Reality 的 B20 平均值。
- `findTargetScore(constant, targetReality, fallback)`：反推达到指定单曲 Reality 所需的最低整数分数。
- `computeGoalScore(item, averageReality, b20FloorReality, fallback)`：计算使展示 Reality（保留两位小数）提升 `+0.01` 所需的目标分数。
- `extractJsonObject(rawText)`：带引号/转义感知的 JSON 对象提取器。
- `parseCalculatorData(rawInput, constantsMap)`：提取头字段、按 `SongRecordsV3` 标准化并按 Reality 降序排列。
- `calculateChartProgress(items, constantsMap)`：统计 `DZ` / `SK` / `CB` / `CL` 的 AP / FC / CL / 总数。
- `calculateStarCount(items, aprilFools)` & `calculateArchiveStars(items)`：计算头像星标与旧版文本星级。
- `getLevelIconInfo(item)`：统一计算评级图标文件名、CSS 类名（`.icon-N`）与分数样式类（`R` / `AP` / `FC`）。
- `enrichHistoryScores` / `calculateRealityHistory` / `calculateRadarMetrics` / `scoresToPlayerFile`：`data.db` 历史游玩记录分析与五维雷达计算。

### 2. `js/calc/assets.js`（资源与按需加载）
- `songNameToCoverUrls(name)` / `preloadSongCoverDataUrls(names)`：直接从 `./jpgs/` 按需并发拉取当前展示曲目的封面（去重 + 并发上限 8），彻底取代原 11 MB `images.css` 的全量下载。
- `iconNameToUrls(iconName)`：优先加载 `./jpgs/icons-opt/*.webp` 轻量化评级/星标图标，失败时自动回退 `./jpgs/*.png`。
- `loadScriptOnce(src)`：幂等动态脚本加载器，用于按需懒加载 `js/constant.js`、`js/sql-wasm.js`、`js/dist/render-milaerno.min.js` 与 `js/dist/render-canvas.min.js`。
- `fetchAsDataUrl(url, onProgress)` / `readFileAsDataUrl(file)`：带缓存的图片转 Base64。
- `loadTips()` & `pickTip(...)`：仅在生成查分图时按需加载 `tips.txt` / `tips_html.txt`。

### 性能优化与打包产物（`push.py`）
- **单包最小化**：`push.py` 将核心首页 JS 合并压缩为 `js/dist/app.min.js`、CSS 压缩为 `js/dist/app.min.css`，移除了 536 KB Layui 依赖与被遮挡的 `bg_night.avif`。
- **按语种拆分**：将 `lang.json` 拆分为 `lang/<code>.json`（单语言约 5–8 KB），`js/i18n.js` 仅下载当前语言文件。
- **字体子集化**：`fonts/dist/reality-digits.woff2`（5.9 KB，原 7.1 MB）与 `fonts/dist/chill-round-subset.woff2`（217 KB，原 5.9 MB）大幅削减 MilAerno 查分图下载体积。
- **文档按需增强**：`usage/viewer.js` 仅在文档包含数学公式或代码块时动态加载 KaTeX 与 highlight.js。

### 3. `js/calc/sqlite-lite.js` & `js/calc/parsers.js`（零 WASM 多格式存档解析）
- `sqlite-lite.js`：纯 JS SQLite 3 只读 B-tree 解析器（约 4 KB），完整支持页内/多页 B-tree、溢出页链、全部 SQLite 序列类型与 `INTEGER PRIMARY KEY` rowid 别名。上传 `saves.db` 或 `data.db` 时**无需下载 686 KB `sql-wasm` 引擎（0 KB 额外下载）**；仅在遇到极端非标准库时自动回退至懒加载 `sql.js`。
- `initSqlEngine(options)`：仅在回退或 `prefedit.html` 导出 `.db` 时懒加载并缓存 `sql.js` WASM 实例。
- `parseDatabaseBufferLite(buffer)` / `parseDatabaseBuffer(buffer, SQL)`：解析 `saves.db`（`kv` 表 `PlayerFileV2` / `PlayerFile`）和 `data.db`（`scores` 表）。
- `parsePngUserData(buffer)`：按二进制字节从末尾反向定位 `userdata:` 并以 UTF-8 解码。
- `parseXmlSave` / `parsePrefsSave` / `parseRegSave`：分别解析 Android XML、Linux Base64 `prefs` 与 Windows UTF-8 hex `.reg`。
- `parseUploadedFile(file, options)`：统一异步上传解析入口。

### 4. `js/calc/render-dom.js`（主页 DOM 渲染）
- `readExportSettings()`：读取 `#settingsModal` 中的卡片数量、自定义背景、非 Reality 曲目、愚人节定数与仅 AP 过滤。
- `renderUserInfo(username, averageTruncated)` & `renderCardGrid(items, columns)`：使用 `DocumentFragment` 和 `textContent` 高效、安全地渲染主页卡片网格。
- `updateColumns(delta, items)`：调整列数时直接重排现有卡片，无需重复解析 JSON。

### 5. `js/calc/render-milaerno.js`（MilAerno 交互查分图）
- `buildMilAernoDocument(params)`：纯函数拼装完整自包含 HTML 文档，便于单元测试与安全审计。
- `openMilAernoSheet(options)`：并行拉取背景/图标资源，在新标签页打开查分图；若浏览器拦截弹窗，自动降级为 Blob URL 打开。
- 修复点：使用 `<script type="application/json" id="milthm-userdata">` 安全存储数据、`copyJson()` 复制纯文本而非正则数组、背景暗化使用 `rgba(0,0,0,alpha)`、导出后及时 `URL.revokeObjectURL`。

### 6. `js/calc/render-canvas.js`（旧版 Canvas 与历史图表）
- `downloadLegacySheet(options)`：绘制并下载旧版双列 Canvas 查分图，末尾附着 `userdata:`。
- `downloadHistoryChart(history, scores, bestItems)`：绘制 `data.db` Reality 变化折线图、Panyi 五维雷达图和最近 10 次成绩卡，避免时间跨度或极差为 0 时的除零异常。

### 7. 其他辅助脚本
- `js/cha_newui.js`：编排层与全局兼容门面，绑定 `#fileupLoad`（上传完毕后重置 `input.value` 支持重复上传同名文件）。
- `js/milkloud.js`：Milkloud 令牌管理（`localStorage` 持久化）、API 重试与超时控制、自动调用 `processData()`。
- `js/i18n.js`：9 语言界面翻译与 `localStorage`（`milthmCalc.lang`）持久化，同时管理设置弹窗。
- `js/rain.js`：主页天气背景与自适应帧率雨滴 Canvas。
- `new_ui.js`：作者信息弹窗与状态更新辅助函数。
- `usage/viewer.js`：用户文档多语言本地渲染器，复用 `milthmCalc.lang` 与 `js/calc/reality.js`。
