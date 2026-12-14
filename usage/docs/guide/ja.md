# MilthmCalc 使い方ガイド

> MilthmCalc はファン制作の Milthm スコア計算・画像生成ツールであり、公式（Morizero）とは関係ありません。
> セーブデータの解析はすべてブラウザ上でローカル実行され、サーバーへ送信されることはありません。
>
> *この翻訳版は[簡体字中国語版](./usage.html?lang=zh)より更新が遅れる場合があります。*

## 目次

- [クイックスタート](#クイックスタート)
- [対応ファイル形式](#対応ファイル形式)
- [セーブデータの保存場所](#セーブデータの保存場所)
- [旧バージョンの保存場所](#旧バージョンの保存場所)
- [スコアシート画像の生成](#スコアシート画像の生成)
- [Reality の計算方法](#reality-の計算方法)
- [Reality 対照表](#reality-対照表)
- [よくある質問](#よくある質問)
- [プライバシー](#プライバシー)
- [ゲーム仕様・資料（Milthm Wiki）](#ゲーム仕様資料milthm-wiki)
- [お問い合わせ](#お問い合わせ)

---



## クイックスタート

トップページから次の3通りの方法でスコアを読み込めます：

1. **セーブファイルをアップロード（推奨）**：**「ファイルをアップロード」** をクリックし、ゲームデータフォルダ内の `saves.db` を選択します。
2. **Milkloud トークン**：「Milkloud トークン」カードで **「トークンを管理」** を開き、トークンを追加してから **「プレイ記録を取得」** を押すと B20 をオンライン取得できます。詳しくは [Milkloud トークンガイド](./milkloud.html?lang=ja) をご覧ください。
3. **JSON を貼り付け**：`SongRecordsV3` を含むセーブ JSON を入力欄に貼り付け、**「解析」** をクリックします。

解析が完了すると、プレイヤー名・Reality・単曲 Reality 順のスコアカードが表示されます。**「列を増やす / 列を減らす」** で列数を調整できます。

---

## 対応ファイル形式

| ファイル | 入手元 | 説明 |
|-|-|-|
| `saves.db` | ゲームデータフォルダ | **推奨**。`kv` テーブルの `PlayerFileV2` / `PlayerFile` を読み込みます |
| `data.db` | ゲームデータフォルダ | プレイ履歴。Reality 推移グラフと5軸レーダーチャートも生成します |
| `.png` | 本サイトで生成したスコア画像 | 画像末尾にセーブデータが埋め込まれており、そのまま再読み込み可能です |
| `.json` / `.txt` | 手動エクスポート | `SongRecordsV3` を含む JSON データ |
| `.xml` | Android `shared_prefs`（旧版） | `<string name="PlayerFile">` を読み込みます |
| `prefs` | Linux（旧版） | Base64 エンコードされた `PlayerFile` を読み込みます |
| `.reg` | Windows レジストリ出力（旧版） | 16進数エンコードされた `PlayerFile_h…` を読み込みます |

> **注意**：`data.db` にはバージョン `3.2` 以降のプレイ履歴のみ記録され、V3（Milthm 4.0+）スコアかどうかの判別が不正確な場合があります。基本的には `saves.db` の利用を推奨します。

---

## セーブデータの保存場所

> 以下のフォルダを `MilthmDataDirectory` と呼びます。バージョン 3.2 以上へ更新後、一度ゲームを起動すると生成されます。

- **Android（TapTap）**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android（Google Play）**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**：標準の [「ファイル」](https://support.apple.com/102570) アプリで「この iPhone 内」の Milthm フォルダを開きます：
  ```text
  /data/
  ```
  > 「この iPhone 内」が表示されない場合は、「ファイル」トップ右上の `···` メニューからローカル場所の表示を有効にしてください。
- **Windows**：エクスプローラーのアドレスバーに以下を入力します：
  ```text
  %AppData%\..\LocalLow\Morizero\Milthm\data\
  ```
- **macOS**
  ```text
  ~/Library/Application Support/Morizero/Milthm/data/
  ```
- **Linux**
  ```text
  ~/.config/unity3d/Morizero/Milthm/data/
  ```

操作デモ動画：[Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### データフォルダ内のファイル

| ファイル | 内容 |
|-|-|
| `saves.db` | ゲームセーブデータ：進行状況および各譜面の自己ベスト（`kv` テーブルに JSON で格納） |
| `data.db` | 送信成功した全プレイ記録（ローカルランキングの元データ） |

---

## 旧バージョンの保存場所

現行セーブが読み込めない場合は、以下の旧保存場所から手動で抽出してお試しください：

| プラットフォーム | パス |
|-|-|
| Android（TapTap） | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android（Google Play） | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | レジストリ `HKEY_CURRENT_USER\Software\Morizero\Milthm\`（`.reg` 出力） |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/`（`prefs` ファイル） |

> Android の `/data/user/0/` は通常 root または ADB 権限が必要です。

---

## スコアシート画像の生成

解析後、2種類のスタイルでスコアシートを生成できます：

- **画像を生成**：MilAerno テーマ（xzadudu179 氏デザイン）。新しいタブでインタラクティブ画面が開き、以下を操作できます：
  - 背景画像の切り替え・背景の暗さ調整
  - 拡大率と画像幅の調整（端末ごとのスクリーンショットにも便利）
  - 互換モード（一部ブラウザで AP / R スコアが四角く潰れる表示崩れを回避）
  - ページ印刷 / ユーザーデータコピー / 「画像を保存」による高解像度 PNG 書き出し
- **画像を生成（旧版）**：従来の Canvas 描画形式で直接 PNG をダウンロードします。

### 設定オプション

**「設定」** から以下を変更できます：

| 項目 | 説明 |
|-|-|
| カード枚数 | 描画する曲数（デフォルト 22；上位 20 曲が B20、それ以降は OVERFLOW に表示） |
| 背景画像を変更 | ローカル画像を背景に使用 |
| Reality 対象外の譜面も描画 | 定数 0 の譜面（SP など）を EXTRAS に追加表示 |
| エイプリルフール定数 | エイプリルフール企画の定数と ×20 Reality を表示 |
| AP 成績のみ表示 | All Perfect / 理論値のスコアのみ描画 |

### カードの見方

- `CB 12.3 > 13.80`：難易度・定数・単曲 Reality
- `>> Goal: 1003500`：表示 Reality（小数第2位）を +0.01 上げるために必要なスコア。`No remaining` はこれ以上伸びないことを示します
- 生成 PNG の末尾にはセーブデータが埋め込まれており、本サイトや [セーブデータ解析ツール](../prefedit.html) へ再読み込みできます

---

## Reality の計算方法

プレイヤー Reality は単曲 Reality 上位 20 譜面（B20）の平均です（20 譜面未満でも 20 で割ります）：

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

単曲 Reality（Score V3、$s$ = スコア、$c$ = 譜面定数）：

$$
\text{rlt}(s, c) =
\begin{cases}
c + 1.5, & s \ge 1000000 \\[4pt]
c + \dfrac{s - 850000}{100000}, & 850000 \le s < 1000000 \\[8pt]
\max\!\left(0,\; c\left(0.5 + \dfrac{s - 700000}{300000}\right) + \dfrac{s - 850000}{100000}\right), & 700000 \le s < 850000 \\[8pt]
\max\!\left(0,\; (c - 3)\dfrac{s - 600000}{200000}\right), & 600000 \le s < 700000 \\[6pt]
0, & s < 600000
\end{cases}
$$

```js
function reality(score, c) {
  if (c < 1e-3) return 0;
  if (score >= 1000000) return c + 1.5;
  if (score >= 850000) return c + (score - 850000) / 100000;
  if (score >= 700000) return Math.max(0, c * (0.5 + (score - 700000) / 300000) + (score - 850000) / 100000);
  if (score >= 600000) return Math.max(0, (c - 3) * (score - 600000) / 200000);
  return 0;
}
```

> - `SP` および特殊譜面（定数 0）は Reality 計算対象外です。
> - `SongRecordsV3`（Milthm 4.0 以降のスコア）のみを対象とし、旧 V2 記録は無視されます。
> - 旧 Reality V2 計算式や Score V3 の詳細は [Milthm Wiki](../wiki/index.html#/) をご覧ください。

---

## Reality 対照表

譜面定数を入力すると、各単曲 Reality に到達するための必要スコアを確認できます：

<div id="reality-calculator-widget"></div>

---

## よくある質問

### 「画像を生成」を押しても反応しない

- ネットワーク接続を確認してください。GitHub が遅い場合はしばらくしてから再試行してください。
- ブラウザのポップアップブロックにより新しいタブが遮断されている場合があります。許可してください。
- Chrome、Edge、Firefox、Safari などの最新ブラウザを推奨します。

### セーブファイルやフォルダが見つからない

[セーブデータの保存場所](#セーブデータの保存場所) を確認し、バージョン 3.2 以上で一度ゲームを起動しているか確認してください。

### Android でアクセス権限エラーが出る

- [MT Manager](https://mt2.cn/) を使用し、アドレスバーにパスを直接入力して開く方法を推奨します。
- Android 標準の「ファイル」アプリで `data` フォルダを内部ストレージ直下へコピーしてからアップロードすることも可能です。
- それでもアクセスできない場合は PC 接続または ADB をご利用ください。Android 11 以降では [Shizuku](https://shizuku.rikka.app/download/) によるワイヤレスデバッグが便利です。

### iOS で Milthm フォルダが見つからない

「ファイル」アプリで「この iPhone 内」が非表示になっていないか確認してください。

### セーブのバックアップ・復元方法

- **バックアップ**：`data` フォルダごと別の場所へコピーします。
- **復元**：バックアップを元の場所へ上書きします。
- **スコア画像から復元**：生成した PNG を [セーブデータ解析ツール](../prefedit.html) にアップロードし、「ダウンロード」から `saves.db` を生成できます（ストーリー進行などは含まれないため上書き前に必ずバックアップを取ってください）。

---

## プライバシー

- セーブファイル・JSON・スコア画像の処理はすべてブラウザ内で完結し、本サイトのサーバーへ送信されません。
- Milkloud トークンはブラウザの `localStorage` のみに保存され、Milkloud 公式 API への直接リクエスト以外には使用されません。
- アクセス解析のため Google Analytics を利用しています。

---

## ゲーム仕様・資料（Milthm Wiki）

同梱の [Milthm Wiki](../wiki/index.html#/)（現在中国語のみ）では、より詳しいゲーム仕様を確認できます：

- [Reality 計算式と Score V3 アルゴリズム](../wiki/index.html#/)
- ノーツ判定・リザルト評価・クリア状況
- 綺夢・露暁卉庭・隠し曲の解禁条件
- [定数表](../wiki/index.html#/table) · [楽曲情報](../wiki/index.html#/songs) · [コンポーザー統計](../wiki/index.html#/artist) · [譜面制作者統計](../wiki/index.html#/charter) · [イラストレーター統計](../wiki/index.html#/illustrator) · [独占曲一覧](../wiki/index.html#/original)

外部サイト：[Wikiwiki (日本語)](https://wikiwiki.jp/milthm/) · [公式 Wiki (English)](https://milthm.com/wiki/en/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)

Milthm 開発支援：[GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [Afdian](https://afdian.com/a/morizero)

---

## お問い合わせ

- **QQ グループ Mhtlim#√-1**：[375882310](https://qm.qq.com/q/Utb6sNDvki)
- **QQ グループ Milthm#Φ**：[678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**：[mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**：[mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web)（Issue・PR 歓迎、翻訳ファイルは `usage/docs/`）
