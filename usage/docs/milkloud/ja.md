# Milkloud トークンガイド

> Milkloud トークンを使うと、`saves.db` を手動で取り出さずに MilthmCalc 上から直接 Best 20 プレイ記録を取得できます。

## 1. サーバーを選択してトークンを作成

ご利用の Milkloud リージョンに合わせて以下を開いてください（必要な権限が自動選択されます）：

- **グローバル（`milkloud.milthm.com`）**：
  [milkloud.milthm.com でトークンを作成](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **中国本土（`milkloud.milthm.cn`）**：
  [milkloud.milthm.cn でトークンを作成](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

次の2つの権限（Scopes）にチェックが入っていることを確認してください：
- `profile`（基本ユーザー情報の読み取り）
- `milthm:stats:best_performance`（Best 20 記録の読み取り）

トークン名を入力し、**「トークンを作成 (Create Token)」** をクリックします。

## 2. Authorization ヘッダーをコピー

作成後、**「Authorization ヘッダーをコピー (Copy Authorization Header)」** をクリックします。

以下のいずれの形式でも貼り付け可能です：
- 完全なヘッダー：`Authorization: Basic <認証情報>`
- プレフィックス付き：`Basic <認証情報>`
- 認証情報のみ：`<認証情報>`

## 3. トークンを追加して検証

1. [MilthmCalc トップページ](../index.html) に戻ります。
2. **「Milkloud トークン」** カードの **「トークンを管理」** を開きます。
3. **「API アドレス」** でトークンを作成したサーバー（`milkloud.milthm.com` / `milkloud.milthm.cn`）を選択します。
4. コピーした内容を貼り付け、**「追加して検証」** をクリックします。

> **プライバシー**：トークンは現在お使いのブラウザの `localStorage` のみに保存され、公式 Milkloud API への直接通信にのみ利用されます。

## 4. プレイ記録の優先設定と取得

| モード | 動作 |
|-|-|
| **自動** | タッチ端末とキーボード端末の Reality を比較し、高い方を自動選択 |
| **タッチ** | タッチ端末（Touch）の B20 のみ取得 |
| **キーボード** | キーボード端末（Keyboard）の B20 のみ取得 |
| **混合** | 両方の記録を統合（同譜面は高い方を採用）して上位 20 曲を取得 |

トップページの **「プレイ記録を取得」** を押すと、データが自動的に読み込まれ解析されます。

## トラブルシューティング

- **401 / 検証失敗**：API アドレス（`.com` / `.cn`）がトークン作成元と一致しているか、トークンが失効していないか確認してください。
- **利用可能な B20 記録がない**：`milthm:stats:best_performance` 権限が有効か確認するか、優先設定を切り替えてお試しください。
