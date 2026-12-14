# Architecture & Module Design

[简体中文](../architecture.md) | **English** | [日本語](../ja/architecture.md)

This document describes the frontend architecture, module responsibilities, data flow, and global compatibility layer of `milthm-calculator-web`.

---

## Design Principles

1. **Zero-Build Static Deployment**: Every calculator module uses a lightweight UMD/IIFE wrapper registered under `globalThis.MilthmCalc`, allowing direct static hosting (e.g. GitHub Pages) while still supporting `require()` in Node.js unit tests.
2. **Single-Responsibility Modules**: The legacy 3,000+ line `js/cha_newui.js` has been decomposed into six focused modules under `js/calc/` plus a thin entry facade.
3. **Backward Compatibility**: Legacy global functions (`processData`, `upl`, `loadImage_nya`, `achive_loadImage_nya`, `changeColumns`, `reality`, `curlt`, `findScore`) and `window.*` properties are preserved for `index.html` and `js/milkloud.js`.
4. **Local-First & Safe**: All parsing and rendering happen in the browser. DOM rendering relies on `textContent` / escaping, and MilAerno embeds user data inside a JSON `<script type="application/json">` tag rather than string-interpolated JS.

---

## Data Flow

```mermaid
flowchart LR
  subgraph Input["Inputs"]
    F["File Upload<br/>saves.db / data.db / png / json / xml / prefs / reg"]
    M["Milkloud Token<br/>js/milkloud.js"]
    T["Manual JSON Paste<br/>#inputData"]
  end

  subgraph Core["Core Layer (js/calc/)"]
    P["parsers.js<br/>SQLite / PNG / Text Parsers"]
    R["reality.js<br/>Score V3 Math & Stats"]
    A["assets.js<br/>CSS Cover Cache / Tips / DataURL"]
  end

  subgraph Facade["Entry Facade"]
    E["js/cha_newui.js<br/>State & Global Compatibility"]
  end

  subgraph Render["Renderers"]
    D["render-dom.js<br/>Homepage User Info & Grid"]
    MA["render-milaerno.js<br/>MilAerno Interactive Sheet"]
    CV["render-canvas.js<br/>Legacy Canvas & History/Radar"]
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

## Module Overview

### `js/calc/reality.js` (Pure Domain Logic)
Zero DOM dependencies; reusable in Node.js tests, `prefedit.html`, and `usage/viewer.js`:
- `calculateReality(score, constant)` — Piecewise Score V3 single-chart Reality.
- `calculateBest20Average(records)` — Best-20 average of positive single-chart Realities.
- `findTargetScore(constant, targetReality, fallback)` — Inverse solver returning the minimum integer score needed to reach `targetReality`.
- `computeGoalScore(item, averageReality, b20FloorReality, fallback)` — Minimum score on a chart to bump displayed 2-decimal Reality by `+0.01`.
- `extractJsonObject(rawText)` — Quote- and escape-aware JSON object extractor.
- `parseCalculatorData(rawInput, constantsMap)` — Normalizes and sorts `SongRecordsV3`.
- `calculateChartProgress`, `calculateStarCount`, `calculateArchiveStars`, `getLevelIconInfo` — Progress bars, stars, and grade icons.
- `enrichHistoryScores`, `calculateRealityHistory`, `calculateRadarMetrics`, `scoresToPlayerFile` — `data.db` analytics and Panyi 5-axis radar calculation.

### `js/calc/assets.js` (Assets & Caching)
- `loadImageStylesheet(href)` — Idempotent `images.css` stylesheet loader (injects `<link>` at most once).
- `getDataUrlFromCssClass(className)` — Cached extraction of CSS `background-image` data URLs.
- `loadCssImage` / `loadFirstCssImage` — Async image decoding with proper fallback (e.g. `'nya'`).
- `fetchAsDataUrl` / `readFileAsDataUrl` — Cached Base64 conversion with HTTP status checking.
- `loadTips` / `pickTip` — Loads `tips.txt` and `tips_html.txt` with safe `{Name}` substitution.

### `js/calc/parsers.js` (File & Save Parsers)
- `initSqlEngine(options)` — Lazy-loads and caches the `sql.js` WASM engine.
- `parseDatabaseBuffer(buffer, SQL)` — Handles `saves.db` (`kv` table) and `data.db` (`scores` table), always calling `db.close()` in `finally`.
- `parsePngUserData(buffer)` — Reverse-scans PNG trailing bytes for `userdata:` and decodes UTF-8.
- `parseXmlSave` / `parsePrefsSave` / `parseRegSave` — Parses legacy Android XML, Linux Base64 `prefs`, and Windows UTF-8 hex `.reg` exports.

### `js/calc/render-dom.js` (Homepage DOM)
- Reads settings from `#settingsModal`, renders `#userInfo` and `#output` via `DocumentFragment` and `textContent`, and updates grid column counts without re-parsing JSON.

### `js/calc/render-milaerno.js` (MilAerno Score Sheet)
- Pure HTML document builder (`buildMilAernoDocument`) + window launcher (`openMilAernoSheet`) with popup-blocker Blob fallback.
- Safe `<script type="application/json" id="milthm-userdata">` payload embedding, `rgba()` dimming slider, fixed `copyJson()`, and localized UI controls.

### `js/calc/render-canvas.js` (Legacy Canvas & History Charts)
- `downloadLegacySheet`: Classic 2-column Canvas PNG with appended `userdata:`.
- `downloadHistoryChart`: Reality progression curve, Panyi 5-axis radar chart, and recent 10 plays (with divide-by-zero guards).

### Supporting Modules
- `js/cha_newui.js`: Orchestrator, file input handler, and legacy global shims.
- `js/milkloud.js`: Milkloud token storage (`localStorage`), retry/timeout networking, and B20 conversion.
- `js/i18n.js`: 9-language homepage i18n controller (`milthmCalc.lang` persisted in `localStorage`) and settings modal.
- `js/rain.js`: Weather background and adaptive-FPS Canvas rain effect.
- `new_ui.js`: Author dialog and image generation status helpers.
- `usage/viewer.js`: Local-first 9-language Markdown documentation viewer.
