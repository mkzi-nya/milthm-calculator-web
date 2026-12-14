# MilthmCalc (`milthm-calculator-web`)

[简体中文](./README.md) | **繁體中文** | [English](./README.en.md) | [日本語](./README.ja.md)

純前端、免建置部署的 **Milthm** 查分器（Reality 計算器）與 Milthm Wiki 靜態網站。所有存檔解析、Reality 計算與查分圖生成皆於瀏覽器本機完成，無須後端伺服器。

- **線上服務 / 鏡像**：[mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- **原始儲存庫**：[bitbucket.org/lmsdscav/milthm-calculator-web](https://bitbucket.org/lmsdscav/milthm-calculator-web/)
- **使用說明（9 種語言）**：[usage/usage.html](./usage/usage.html?lang=zh-tw) · [Milkloud 權杖幫助](./usage/milkloud.html?lang=zh-tw)

---

## 核心功能

- **多來源匯入成績**：支援 `saves.db`（SQLite）、`data.db`（遊玩歷史）、`.json` / `.txt`、舊版 `.xml` / `prefs` / `.reg`，以及本站生成且內嵌存檔資料的 `.png` 查分圖。
- **Milkloud 權杖整合**：支援 `.cn` / `.com` 伺服器、多帳號管理與 `auto` / `touch` / `keyboard` / `mixed` 偏好模式線上抓取 Best 20。
- **Score V3 Reality 引擎**：完整實作 Score V3 單曲 Reality 分段公式、Best 20 平均值與推分目標反算（`>> Goal`）。
- **雙風格查分圖**：互動式 **MilAerno** 主題（支援換背景、暗化滑桿、縮放寬度、相容模式、PNG 匯出與 PDF 列印）及經典 Canvas 查分圖、`data.db` 趨勢折線與五維雷達圖。
- **附加工具與 Wiki**：內建存檔解析器（`prefedit.html`）、定數表生成器（`table.html`）與 [Milthm Wiki](./wiki/index.html#/)。
- **9 語言國際化**：首頁介面與 `usage/` 文件同步支援 9 種語言。

---

## 本機開發與測試

```bash
# 啟動靜態伺服器
python3 -m http.server 8000

# 由 index.model.html 重新生成 index.html（套用檔案雜湊）
python3 push.py --build-only

# 執行核心單元測試與 Wiki 回歸測試
node tests/calc.test.cjs
node wiki/tests/regression.cjs
```

---

## 技術文件

| 文件 | 中文 | English | 日本語 |
|-|-|-|-|
| 架構與模組設計 | [docs/architecture.md](./docs/architecture.md) | [docs/en/architecture.md](./docs/en/architecture.md) | [docs/ja/architecture.md](./docs/ja/architecture.md) |
| 資料格式與演算法規範 | [docs/data-formats.md](./docs/data-formats.md) | [docs/en/data-formats.md](./docs/en/data-formats.md) | [docs/ja/data-formats.md](./docs/ja/data-formats.md) |
| 貢獻與在地化指南 | [docs/contributing.md](./docs/contributing.md) | [docs/en/contributing.md](./docs/en/contributing.md) | [docs/ja/contributing.md](./docs/ja/contributing.md) |

---

## 貢獻者與授權

感謝 mkzi_nya、不是xyn喵~、xzadudu179、libchara-dev、Autumn、Panyi、Eric_Lian、xyh5033、紙喵柚nya、"火貓" 等所有貢獻者。

本專案採用 [WTFPL](./LICENSE.txt) 授權條款。
