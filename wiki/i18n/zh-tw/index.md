# 目錄

- 遊戲機制
  - [遊戲基礎功能介紹（官方 Wiki）](https://milthm.com/wiki/hans/manual/features)
  - 演算法
    - [Reality 計算公式](#reality-calculation)
    - [Score V3 演算法](#score-v3-algorithm)
    - [音符判定](#note-judgement)
    - [結算評級](#result-grading)
    - [完成狀態](#completion-status)
  - 機制
    - [綺夢](#sweet-dream)
    - [露曉卉庭（花園）](#garden)
    - [隱藏曲解鎖方式](#hidden-song-unlock)
    - [主要版本更新亮點](#version-highlights)
- 列表條目
  - [曲目資訊](./index.html#/songs)
  - [定數表](./index.html#/table)
  - [曲師統計](./index.html#/artist)
  - [譜師統計](./index.html#/charter)
  - [畫師統計](./index.html#/illustrator)
  - [Milthm 獨佔曲列表](./index.html#/original)
  - [Reality 對照表](./index.html#/reality)
- 其他內容
  - [Milthm 相關網站](#milthm-related-sites)
  - [Milthm 玩家交流群](#milthm-community)
  - [關於存檔檔案](#save-file-info)
  - [點擊加速 Milthm 開發進程](#support-milthm-development)
- [聯絡我們](#contact-us)

---

### 遊戲機制

---

### Reality 計算公式 <a id="reality-calculation"></a>

Reality 的計算基於遊玩分數和譜面定數：

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

單曲 Reality 計算公式如下（其中 $s$ 為分數，$c$ 為定數）：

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

在目前版本（v4.0 及以上，含 v6.0+）下，4.0 以前的舊版成績將不再計算單曲 Reality；v6.0.1 起還新增了獨立的**多指（Mania）定數體系**，多指譜面不參與 Reality 計算（可在遊戲內使用 `Mania` / `ismania = true` 篩選）。  
登入 **Milkloud** 後，線上 Reality 依輸入裝置拆分為 **觸控（TouchMode）** 與 **鍵盤（KeyboardMode）** 兩套獨立榜單；AP 星級徽章依據已達成 All Perfect / Rhythm of Rain 的最高定數點亮：`< 6.0` 無星、`6.0 ~ <9.0` 1 星、`9.0 ~ <12.0` 2 星、`≥ 12.0` 3 星。

---

### Score V3 演算法 <a id="score-v3-algorithm"></a>

[官方文件](https://milthm.com/wiki/hans/manual/mechanics/scoring-v3/) · [Score V3 網頁計算器](https://mkzi-nya.github.io/mil/)

- 全 Exact（±35ms）且未因閃電音符失分時達成理論值 **1,010,000**。
- All Perfect（±70ms）可獲得 5,000 AP 獎勵分，且未達成 AP 時最高分低於 1,005,000。

---

### 音符判定 <a id="note-judgement"></a>

關於判定系統，可查看官方 Wiki 介紹：[判定系統](https://milthm.com/wiki/hans/manual/mechanics/judgment/)

| Exact | Perfect（小 P） | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Exact**：100% 分數、100% ACC。
- **Perfect（小 P）**：99% 分數、100% ACC。
- **Great**：60% 分數、60% ACC。
- **Good**：30% 分數、30% ACC。
- **Bad**：Combo 中斷，15% 分數、15% ACC。
- **Miss**：Combo 中斷，0% 分數與 ACC。

#### 閃電音符（v6.0.1 新增）
- 判定線到達前或到達時，若手指持續按壓或落入其判定區域內，立即記為 **閃電 Miss**；
- 超過 `+32 ms` 仍未被觸碰，則結算為 **閃電 Exact**；
- 與普通音符同刻判定時先結算普通音符，且不會導致激活中的雨絲（Drag）斷尾。

---

### 結算評級 <a id="result-grading"></a>

未達成 FC 時為白色，FC 為藍色，AP 為紫色：
- **R（Rhythm of Rain）**：全部普通音符為 Exact（±35ms），無閃電失分即為 1,010,000。
- **M**：≥ 1,000,000 ｜ **SS**：≥ 950,000 ｜ **S**：≥ 850,000 ｜ **A**：≥ 750,000 ｜ **B**：≥ 650,000 ｜ **C**：≥ 600,000 ｜ **F**：< 600,000 或失敗 / Overload。

---

### 完成狀態 <a id="completion-status"></a>

- **Crash**：ACC < 80% 或未通關
- **Complete**：通關且存在 Bad / Miss
- **Full Combo**：全部普通音符在 ±140ms 內擊中
- **All Perfect**：全部普通音符在 ±70ms 內擊中
- **Rhythm of Rain**：全部普通音符在 ±35ms 內擊中
- **AutoPlay**：使用自動播放通關
- **Overload**：開啟傾盆大雨且分數 > 1,010,000

---

### 綺夢 <a id="sweet-dream"></a>

詳見官方 Wiki：[綺夢與角色機制](https://milthm.com/wiki/hans/manual/mechanics/lustrous-dream/)。

| 難度 | Good 及以下扣血倍率 | 回血倍率 | Good 保護閾值 |
|-|-|-|-|
| Drizzle | 30% | 500% | 90 |
| Sprinkle | 60% | 300% | 80 |
| Cloudburst | 100% | 100% | 60 |
| Clear | 110% | 80% | 50 |

---

### 露曉卉庭（花園） <a id="garden"></a>

詳見官方 Wiki：[露曉卉庭介紹](https://milthm.com/wiki/hans/manual/mechanics/garden/)

- **v6.0.1** 已將花園等級上限提升至 **26 級**，露凝儲存上限最高達 **5.5**（初始 `3.0`，自 4 級起每升 5 級 `+0.5`），並新增作物特性**「突變（Mutation）」**與新作物**「玉簪（23 級）」**、**「天麻（25 級）」**。
- 每次澆水可縮短 20% 總時長（冷卻 25% 總時長），豐收（×2）基礎機率 5%~8%，大豐收（×4）基礎機率 1%~2.5%。
- 限定遊玩次數曲目使用獨立體力池：上限 **5 點**，每 **28 小時 48 分鐘** 恢復 1 點。
- [花園規劃器](./garden.html)

---

### 隱藏曲解鎖方式 <a id="hidden-song-unlock"></a>

- **Regnaissance**：遊玩《HYPER MEMORIES》，出現黑白蘇珊時**不擊打任何音符**；變為彩色後繼續遊玩並使結算分數 > 0。
- **Contrasty Angeles**：閱讀主線第一章第 6 話後遊玩《HYPER MEMORIES》，出現黑白蘇珊時**保持全連**；分數變負並轉為彩色後漏掉後續音符，確保結算分數 > 0。
- **Dogbite**：先在 Dogbite CB 取得 A 以上，再遊玩《Oiiaioooooiai》於音符變為貓咪時保持全連即可觸發 SP 異象。
- **靈**：在「綺夢」玩法下使用**淺儀洸花**遊玩《Sakuyahime》。
- **Fantasia Sonata Arcadia**：解鎖《Brightened Demonios》與《Myth compiler》後閱讀故事「尾聲」，返回選曲列表點擊無名曲目即可解鎖。
- **La Fouldre**：通關前置曲《Σquinoχ》（並推進主線第二章對應劇情）後解鎖。

---

### 主要版本更新亮點 <a id="version-highlights"></a>

完整官方更新日誌：[Milthm 官方更新日誌](https://milthm.com/wiki/hans/changelog/)

- **v6.0.1 – v6.0.5**（2026 年 7 月）：新增主線第二章**《因你而存在的理想國》**、花園新曲《Daisy》《Tsukuyomi》、花園 26 級與突變機制、**閃電音符**、**線上 Reality** 與獨立**多指（Mania）**定數體系；《九蓮寶燈》移入「解空明鏡」，下架《逆飛雨》《瑠璃色》。
- **v5.3.0**（2026 年 4 月）：新增《九蓮寶燈》《白色の夢で。》《Class Memories》《KAEDE》，花園擴充至 22 級。
- **v5.2.0**：追加《Lost Civilization》及限時曲目《妹》《Lots Of Spices》。
- **v4.0 – v4.3.0**：推出支線一《花裳隨雨得春遲》、綺夢與露曉卉庭、Score V3 / Reality V3、Milkloud 雲端服務與聯動章節《解空明鏡》。

---

### Milthm 相關網站 <a id="milthm-related-sites"></a>

- **[官方 Wiki（簡中）](https://milthm.com/wiki/hans/manual/features)** · **[Official Wiki (EN)](https://milthm.com/wiki/en/manual/features)** · **[官方更新日誌](https://milthm.com/wiki/hans/changelog/)**
- **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[萌娘百科](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Milthm 查分器**：[mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- **[遊戲劇情及二創文章](https://mkzi-nya.github.io/story/)** · **[Score V3 網頁計算器](https://mkzi-nya.github.io/mil/)** · **[花園計算器](./garden.html)**

---

### Milthm 玩家交流群 <a id="milthm-community"></a>

主要社群：QQ `Milthm#15 交流群`（569460611）、`Mhtlim#√-1 洨巟羣`（375882310）、`Milthm#Φ 交流群`（678471942）。

---

### 關於存檔檔案 <a id="save-file-info"></a>

- `MilthmDataDirectory/saves.db`：儲存在 `kv` 表中的遊戲進度與個人最佳成績（JSON 格式）。
- `MilthmDataDirectory/data.db`：儲存在 `scores` 表中的每次提交紀錄（本地排行榜資料來源）。

---

### 點擊加速 Milthm 開發進程 <a id="support-milthm-development"></a>

1. https://github.com/sponsors/morizerodev/
2. https://afdian.com/a/morizero

---

## 聯絡我們 <a id="contact-us"></a>

- **[QQ Milthm#-1 洨巟羣](https://qm.qq.com/q/Utb6sNDvki)**：375882310
- **[QQ Milthm#Φ 交流群](https://qm.qq.com/q/fIErsKKz3a)**：678471942
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
