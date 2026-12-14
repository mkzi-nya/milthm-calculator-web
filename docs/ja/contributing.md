# コントリビュート・翻訳ガイド

[简体中文](../contributing.md) | [English](../en/contributing.md) | **日本語**

`milthm-calculator-web` への貢献ありがとうございます。ローカル開発・データ更新・翻訳・テストの手順を以下に示します。

---

## 1. ローカル起動

リポジトリ直下で静的 HTTP サーバーを起動します：

```bash
python3 -m http.server 8000
```

---

## 2. トップページの編集

`index.html` は `index.model.html` から `push.py` によって自動生成されます。変更は必ず `index.model.html` に反映し、以下で再生成してください：

```bash
python3 push.py --build-only
```

---

## 3. 翻訳（i18n）の更新

対応言語（9言語）：`zh`, `zh-tw`, `en`, `ja`, `ko`, `ru`, `es`, `it`, `vi`

- **UI テキスト**：`lang.json` を編集（全 9 言語でキーを揃えてください）。
- **使い方ガイド / Milkloud ガイド**：`usage/docs/guide/<lang>.md` と `usage/docs/milkloud/<lang>.md` を編集してください。

---

## 4. テスト実行

PR 提出前に以下のテストがすべて通ることを確認してください：

```bash
node tests/calc.test.cjs
node wiki/tests/regression.cjs
```
