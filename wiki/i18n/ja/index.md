# 目次

- ゲームシステム
  - [ゲーム基本機能紹介（公式 Wiki）](https://milthm.com/wiki/en/manual/features)
  - 計算式
    - [Reality 計算式](#reality-calculation)
    - [Score V3 アルゴリズム](#score-v3-algorithm)
    - [ノーツ判定](#note-judgement)
    - [リザルトランク](#result-grading)
    - [クリア状況](#completion-status)
  - 各種システム
    - [光沢のある夢（綺夢）](#sweet-dream)
    - [Garden（露暁卉庭）](#garden)
    - [隠し曲の解禁条件](#hidden-song-unlock)
    - [主なアップデート履歴](#version-highlights)
- 一覧ページ
  - [楽曲一覧](./index.html#/songs)
  - [譜面定数表](./index.html#/table)
  - [作曲者統計](./index.html#/artist)
  - [譜面制作者統計](./index.html#/charter)
  - [イラストレーター統計](./index.html#/illustrator)
  - [Milthm オリジナル曲一覧](./index.html#/original)
  - [Reality 対照表](./index.html#/reality)
- その他
  - [関連サイト](#milthm-related-sites)
  - [セーブデータについて](#save-file-info)
  - [Milthm 開発支援](#support-milthm-development)
- [お問い合わせ](#contact-us)

---

### ゲームシステム

---

### Reality 計算式 <a id="reality-calculation"></a>

総 Reality は対象譜面のうち単曲 Reality 上位 20 曲の平均値で算出されます：

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

単曲 Reality V3（s：スコア、c：譜面定数）：

$$
\text{Realityv3}(s, c) =
\begin{cases}
c + 1.5, & s \in [1000000, \infty), \\[6pt]
c + \dfrac{s - 850000}{100000}, & s \in [850000, 1000000), \\[10pt]
\max\!\Biggl(0,\; c \Bigl(0.5 + \dfrac{s - 700000}{300000}\Bigr) + \dfrac{s - 850000}{100000}\Biggr), & s \in [700000, 850000), \\[12pt]
\max\!\Biggl(0,\; (c - 3)\dfrac{s - 600000}{200000}\Biggr), & s \in [600000, 700000), \\[10pt]
0, & s \in [0, 600000).
\end{cases}
$$

- **v4.0+ / v6.0+ 仕様**：v4.0 以前の旧スコアは Reality V3 の集計対象外です。**v6.0.1** より多指譜面向けの独立定数体系（**Mania**）が導入され、Mania 譜面は Reality 計算対象から除外されます（ゲーム内検索で `Mania` / `ismania = true` を使用可能）。
- **オンライン Reality**：**Milkloud** ログイン時はタッチ操作（TouchMode）とキーボード操作（KeyboardMode）で独立して集計されます。
- **AP 星バッジ**：All Perfect / Rhythm of Rain 達成済みの最高譜面定数に応じて点灯：`< 6.0`（星なし）、`6.0 ~ <9.0`（1つ星）、`9.0 ~ <12.0`（2つ星）、`≥ 12.0`（3つ星）。

---

### Score V3 アルゴリズム <a id="score-v3-algorithm"></a>

[公式マニュアル](https://milthm.com/wiki/en/manual/mechanics/scoring-v3/) · [Score V3 計算機](https://mkzi-nya.github.io/mil/)

- 全ノーツを **Exact**（±35ms）かつライトノーツのミスなしで達成すると理論値 **1,010,000** 点となります。
- **All Perfect**（±70ms）で +5,000 点のボーナスが加算されます（未達成時の上限は 1,005,000 未満）。

---

### ノーツ判定 <a id="note-judgement"></a>

| Exact | Perfect (小P) | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Exact**：スコア 100% / 精度 100%
- **Perfect（小P）**：スコア 99% / 精度 100%
- **Great**：スコア 60% / 精度 60%
- **Good**：スコア 30% / 精度 30%
- **Bad**：コンボ途切れ、スコア 15% / 精度 15%
- **Miss**：コンボ途切れ、スコア 0% / 精度 0%

#### ライトノーツ（Lightning Notes / v6.0.1 追加）
- 判定線到達前または到達時に判定エリアへ指が触れている・押し続けている場合、即座に **Lightning Miss** となります。
- `+32 ms` 経過しても触れなければ **Lightning Exact** として処理されます。
- 通常ノーツと同タイミングでも通常ノーツが先に判定され、処理中のドラッグ（雨糸）は途切れません。

---

### リザルトランク & クリア状況 <a id="result-grading"></a> <a id="completion-status"></a>

- **R（Rhythm of Rain）**：全通常ノーツ Exact（±35ms）
- **M**：≥ 1,000,000 ｜ **SS**：≥ 950,000 ｜ **S**：≥ 850,000 ｜ **A**：≥ 750,000 ｜ **B**：≥ 650,000 ｜ **C**：≥ 600,000 ｜ **F**：< 600,000・失敗・Overload

---

### 光沢のある夢（綺夢） <a id="sweet-dream"></a>

| 難易度 | Good 以下ダメージ倍率 | 回復倍率 | Good 保護閾値 |
|-|-|-|-|
| Drizzle | 30% | 500% | 90 |
| Sprinkle | 60% | 300% | 80 |
| Cloudburst | 100% | 100% | 60 |
| Clear | 110% | 80% | 50 |

---

### Garden（露暁卉庭） <a id="garden"></a>

- **v6.0.1** でレベル上限が **26**、雨粒保存上限が最大 **5.5** に引き上げられ、新作物「**ギボウシ**（Lv.23・突然変異あり）」「**オニノヤガラ**（Lv.25）」が追加されました。
- 水やり 1 回につき残り育成時間 -20%（クールダウン 25%）、豊作（×2）5%–8%、大豊作（×4）1%–2.5%。
- [ガーデン計算機](./garden.html)

---

### 隠し曲の解禁条件 <a id="hidden-song-unlock"></a>

- **Regnaissance**：『HYPER MEMORIES』でモノクロの Susan 出現中に**ノーツを一切叩かず**、カラーに戻ってからスコア > 0 でクリア。
- **Contrasty Angeles**：第1章第6話読了後、『HYPER MEMORIES』のモノクロ演出中に**フルコンボを維持**し、赤・カラー変化後は残りをミスしてスコア > 0 でクリア。
- **Dogbite (SP)**：『Dogbite [CB]』で A 以上を取得後、『Oiiaioooooiai』でノーツが猫に変化してからフルコンボ。
- **靈**：『光沢のある夢』モードで**浅儀洸花**を使用して『Sakuyahime』をプレイ。
- **Fantasia Sonata Arcadia**：『Brightened Demonios』『Myth compiler』解禁後、ストーリー「エピローグ」を読み、選曲画面の無名楽曲を選択。
- **La Fouldre**：『Σquinoχ』をクリア（および第2章ストーリー進行）で出現・解禁。

---

### 主なアップデート履歴 <a id="version-highlights"></a>

公式更新履歴：[Milthm Changelog](https://milthm.com/wiki/en/changelog/)

- **v6.0.1 – v6.0.5**（2026年7月）：メインストーリー第2章 **君と歩む理想郷（An Arcadia Born of You）** 追加、『Daisy』『Tsukuyomi』収録、Garden 上限 Lv.26・突然変異追加、**ライトノーツ**実装、**オンライン Reality**・**Mania** 定数体系導入、*九蓮寶燈* を *Void Reflection* へ移動、*逆飛雨*・*瑠璃色* を削除。
- **v5.3.0**（2026年4月）：『九蓮寶燈』『白色の夢で。』『Class Memories』『KAEDE』追加、Garden 上限 Lv.22 拡張。
- **v5.2.0**：『Lost Civilization』および期間限定楽曲『妹』『Lots Of Spices』追加。
- **v4.0 – v4.3.0**：サイドストーリー第1章『満開の花が待つ春』、光沢のある夢・Garden、Score V3 / Reality V3、Milkloud、*Void Reflection* 実装。

---

### 関連サイト <a id="milthm-related-sites"></a>

- **[公式 Wiki (EN)](https://milthm.com/wiki/en/manual/features)** · **[公式 Wiki (簡中)](https://milthm.com/wiki/hans/manual/features)** · **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[萌娘百科](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Milthm スコア計算機**：[mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- **[ガーデン計算機](./garden.html)**

---

### セーブデータについて <a id="save-file-info"></a>

- `MilthmDataDirectory/saves.db`：`kv` テーブルに JSON 形式で保存された進行度・自己ベストデータ。
- `MilthmDataDirectory/data.db`：`scores` テーブルに保存されたプレイ履歴。

---

### Milthm 開発支援 <a id="support-milthm-development"></a>

1. https://github.com/sponsors/morizerodev/
2. https://afdian.com/a/morizero

---

## お問い合わせ <a id="contact-us"></a>

- **[QQ Milthm#-1](https://qm.qq.com/q/Utb6sNDvki)**：375882310
- **[QQ Milthm#Φ](https://qm.qq.com/q/fIErsKKz3a)**：678471942
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
