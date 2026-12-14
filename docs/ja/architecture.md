# アーキテクチャ設計

[简体中文](../architecture.md) | [English](../en/architecture.md) | **日本語**

`milthm-calculator-web` のフロントエンド構造、各モジュールの責務、データフロー、後方互換レイヤーを解説します。

---

## 設計方針

1. **ビルド不要の静的構成**：各モジュールは `globalThis.MilthmCalc` 名前空間に登録される軽量 UMD/IIFE 形式で実装し、静的ホスティング（GitHub Pages 等）と Node.js ユニットテスト（`require()`）を両立しています。
2. **単一責任への分割**：3,000 行超だった旧 `js/cha_newui.js` を `js/calc/` 配下の 6 モジュールと薄いエントリファサードへ分割しました。
3. **後方互換性の維持**：`processData`・`upl`・`loadImage_nya`・`achive_loadImage_nya`・`changeColumns`・`reality` などのグローバル関数と `window.*` プロパティを維持しています。
4. **ローカル完結と安全性**：セーブ解析・SQLite 読み込み・画像生成はすべてクライアント側で実行。DOM 描画は `textContent` / HTML エスケープを徹底し、MilAerno の埋め込み JSON も `<script type="application/json">` で安全に格納します。

---

## モジュール構成

| ファイル | 役割 |
|-|-|
| `js/calc/reality.js` | Score V3 Reality 計算、逆算（Goal スコア）、JSON 抽出、統計・レーダー計算（DOM 非依存） |
| `js/calc/assets.js` | `images.css` の冪等読み込み、カバー・アイコン DataURL キャッシュ、Tips 取得 |
| `js/calc/parsers.js` | SQLite（`saves.db` / `data.db`、確実に `db.close()`）、PNG 末尾 `userdata:`、XML / prefs / reg 解析 |
| `js/calc/render-dom.js` | トップページのプレイヤー情報・カードグリッド描画・設定値読み取り |
| `js/calc/render-milaerno.js` | MilAerno インタラクティブスコアシート生成・PNG エクスポート（ポップアップブロック対策済み） |
| `js/calc/render-canvas.js` | 旧版 Canvas スコアシート、`data.db` Reality 推移グラフ＆Panyi 5軸レーダー描画 |
| `js/cha_newui.js` | 全体のオーケストレーション、ファイル入力ハンドラ、旧グローバル互換層 |
| `js/milkloud.js` | Milkloud トークン管理（`localStorage`）とオンライン B20 取得 |
| `js/i18n.js` | 9 言語 UI 切り替えと `milthmCalc.lang` 永続化 |
| `js/rain.js` | 雨天 Canvas 背景エフェクト |
| `usage/viewer.js` | 9 言語対応のローカル Markdown ドキュメントビューア |
