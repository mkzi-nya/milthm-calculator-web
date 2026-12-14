# MilthmCalc (`milthm-calculator-web`)

[简体中文](./README.md) | [繁體中文](./README.zh-TW.md) | [English](./README.en.md) | **日本語**

ビルド不要・完全クライアントサイド動作の **Milthm** Reality 計算機（スコアシート生成ツール）および Milthm Wiki の静的サイトです。セーブデータの解析・計算・画像生成はすべてブラウザ内で完結します。

- **公開サイト / ミラー**：[mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- **オリジナルリポジトリ**：[bitbucket.org/lmsdscav/milthm-calculator-web](https://bitbucket.org/lmsdscav/milthm-calculator-web/)
- **使い方ガイド（9 言語対応）**：[usage/usage.html](./usage/usage.html?lang=ja) · [Milkloud トークンガイド](./usage/milkloud.html?lang=ja)

---

## 主な機能

- **多様なデータ読み込み**：`saves.db`（SQLite）、`data.db`（プレイ履歴）、`.json` / `.txt`、旧版 `.xml` / `prefs` / `.reg`、および本サイト生成の埋め込みデータ付き `.png` スコア画像に対応。
- **Milkloud トークン連携**（`js/milkloud.js`）：`.com` / `.cn` 両対応、複数アカウント管理、`auto` / `touch` / `keyboard` / `mixed` モードでの Best 20 オンライン取得。
- **Score V3 Reality 計算**：Score V3 単曲 Reality 計算式、Best 20 平均、目標スコア逆算（`>> Goal`）を正確に実装。
- **2種類のスコアシート生成**：
  - **MilAerno テーマ**：背景切替・暗さ調整・拡大率/幅調整・互換モード・PDF 印刷・埋め込みデータ付き高解像度 PNG 書き出し。
  - **旧版 Canvas テーマ**：PNG 直接ダウンロード。`data.db` 読み込み時は Reality 推移グラフ・Panyi 5軸レーダー・直近 10 プレイも生成。
- **関連ツール & Wiki**：セーブデータ解析/編集（`prefedit.html`）、定数表画像生成（`table.html`）、[Milthm Wiki](./wiki/index.html#/)。
- **9 言語 i18n**：UI（`lang.json`）とユーザーガイド（`usage/docs/`）が `zh` / `zh-tw` / `en` / `ja` / `ko` / `ru` / `es` / `it` / `vi` に完全対応。

---

## ローカル開発・テスト

```bash
# 静的サーバー起動
python3 -m http.server 8000

# index.model.html から index.html を再生成（ハッシュ付与のみ）
python3 push.py --build-only

# コア計算機・ドキュメントのユニットテスト実行
node tests/calc.test.cjs

# Wiki 回帰テスト実行
node wiki/tests/regression.cjs
```

---

## 技術ドキュメント

| ドキュメント | 简体中文 | English | 日本語 |
|-|-|-|-|
| アーキテクチャ設計 | [docs/architecture.md](./docs/architecture.md) | [docs/en/architecture.md](./docs/en/architecture.md) | [docs/ja/architecture.md](./docs/ja/architecture.md) |
| データ形式と計算式仕様 | [docs/data-formats.md](./docs/data-formats.md) | [docs/en/data-formats.md](./docs/en/data-formats.md) | [docs/ja/data-formats.md](./docs/ja/data-formats.md) |
| コントリビュート・翻訳ガイド | [docs/contributing.md](./docs/contributing.md) | [docs/en/contributing.md](./docs/en/contributing.md) | [docs/ja/contributing.md](./docs/ja/contributing.md) |

---

## クレジット・ライセンス

コントリビューターの皆様に感謝します：**mkzi_nya**、**不是xyn喵~**、**xzadudu179**、**libchara-dev**、**Autumn**、**Panyi**、**Eric_Lian**、**xyh5033**、**纸喵柚nya**、**"火猫"**。

ライセンス：[WTFPL](./LICENSE.txt)
