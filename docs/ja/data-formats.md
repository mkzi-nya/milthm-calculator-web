# データ形式と計算式仕様

[简体中文](../data-formats.md) | [English](../en/data-formats.md) | **日本語**

MilthmCalc が扱うセーブ形式、`js/constant.js` スキーマ、PNG 埋め込み仕様、Reality V3 計算式をまとめます。

---

## 1. PlayerFile JSON（`saves.db`）

`saves.db` の `kv` テーブル内にある `PlayerFileV2`（互換フォールバック：`PlayerFile`）の値として格納される JSON 形式です：

```json
{
  "Username": "PlayerName",
  "Nickname": "DisplayNickname",
  "UserID": "123456",
  "SongRecordsV3": [
    {
      "BeatmapID": "8b329704-9ce5-4361-abd5-b89c68b61286",
      "BestScore": 1005000,
      "BestAccuracy": 0.9985,
      "BestLevel": 1,
      "AchievedStatus": [0, 3, 4, 5]
    }
  ]
}
```

- **`BestLevel`**：`0=R`, `1=M`, `2=SS`, `3=S`, `4=A`, `5=B`, `6=C`, `7=F`
- **`AchievedStatus`**：`0=Clear`, `2=Rhythm of Rain (理論値)`, `3=Played`, `4=Full Combo`, `5=All Perfect`, `6=Crash / Fail`

---

## 2. PNG 末尾埋め込みデータ

スコアシート PNG の末尾には `userdata:<PlayerFile JSON>` が UTF-8 バイト列として付加されます。再アップロード時は `parsePngUserData()` が末尾側からバイト探索して UTF-8 復号するため、日本語・中国語のユーザー名も文字化けしません。

---

## 3. `js/constant.js` スキーマ

`js/constant.py` が `resources/resources.json` から生成します：

```json
{
  "<BeatmapID>": {
    "constant": 11.4,
    "constantv3": 11.5,
    "category": "CB",
    "name": "Song Title",
    "yct": 230,
    "ad": 0,
    "ae": 1,
    "af": 1,
    "ag": 0
  }
}
```

---

## 4. Reality V3 計算式と目標スコア逆算

単曲 Reality はスコア $s$・定数 $c$ に対して 4 区間の区分線形関数（$s < 600000$ または $c < 0.001$ は 0）で定義されます。表示 Reality（小数第2位）を `+0.01` 上げるために必要な単曲 Reality は、現在の B20 平均を $\bar{R}$、次しきい値を $T = \lceil 100\bar{R} - 0.5 \rceil + 0.5$ として：

$$
r_{\text{target}} = \frac{T - 100\bar{R}}{5} + \max(r_{\text{song}},\; r_{\text{B20\_floor}})
$$

これを `findTargetScore(c, r_target)` で逆算し、カードの `>> Goal` を表示します。
