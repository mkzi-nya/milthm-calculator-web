# MilthmCalc 使用說明

> MilthmCalc 是由玩家自行製作的 Milthm 查分器，與官方（Morizero）無關。
> 所有存檔解析皆在您的瀏覽器本機完成，存檔不會上傳至任何伺服器。
>
> *本翻譯版本的更新進度可能略慢於[簡體中文版](./usage.html?lang=zh)。*

## 目錄

- [快速開始](#快速開始)
- [支援的檔案格式](#支援的檔案格式)
- [存檔檔案路徑](#存檔檔案路徑)
- [舊版存檔路徑](#舊版存檔路徑)
- [生成查分圖](#生成查分圖)
- [Reality 計算方式](#reality-計算方式)
- [Reality 對照表](#reality-對照表)
- [常見問題](#常見問題)
- [隱私說明](#隱私說明)
- [遊戲機制與資料（Milthm Wiki）](#遊戲機制與資料milthm-wiki)
- [聯繫我們](#聯繫我們)

---



## 快速開始

首頁提供三種匯入成績的方式，任選其一即可：

1. **上傳存檔檔案（推薦）**：點擊 **「上傳文件」**，選擇遊戲資料夾中的 `saves.db`。
2. **Milkloud 權杖**：在「Milkloud 權杖」卡片中點擊 **「管理權杖」**，新增權杖後點擊 **「取得遊玩記錄」**，即可線上抓取 B20 成績。詳見 [Milkloud 權杖幫助](./milkloud.html?lang=zh-tw)。
3. **貼上資料**：將存檔 JSON（包含 `SongRecordsV3` 欄位）貼至輸入框，點擊 **「解析」**。

解析完成後，頁面會顯示玩家名稱、Reality，以及依單曲 Reality 排序的成績卡片。可使用 **「增加列 / 減少列」** 調整卡片欄數。

> 若想線上取得 Milkloud 存檔，也可以使用 [nya.mhtl.im](https://nya.mhtl.im)。

---

## 支援的檔案格式

| 檔案 | 來源 | 說明 |
|-|-|-|
| `saves.db` | 遊戲資料夾 | **推薦**。讀取 `kv` 表中的 `PlayerFileV2` / `PlayerFile` |
| `data.db` | 遊戲資料夾 | 遊玩歷史記錄。會額外生成 Reality 變化趨勢圖與能力雷達圖 |
| `.png` | 本站生成的查分圖 | 查分圖末尾附帶存檔資料，可直接重新上傳 |
| `.json` / `.txt` | 手動匯出 | 包含 `SongRecordsV3` 的存檔 JSON |
| `.xml` | Android `shared_prefs`（舊版） | 讀取 `<string name="PlayerFile">` |
| `prefs` | Linux（舊版） | 讀取 Base64 編碼的 `PlayerFile` |
| `.reg` | Windows 登錄檔匯出（舊版） | 讀取十六進位編碼的 `PlayerFile_h…` |

> **注意**：`data.db` 僅包含遊戲更新至 `3.2` 版本後的遊玩記錄，且無法區分是否為 V3（Milthm 4.0+）成績，結果可能不準確，建議優先上傳 `saves.db`。

---

## 存檔檔案路徑

> 以下路徑中的資料夾在下文簡稱為 `MilthmDataDirectory`。更新至 3.2 以上版本後，需至少啟動一次遊戲才會產生該資料夾。

- **Android（TapTap）**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android（Google Play）**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**：使用系統內建的 [「檔案」](https://support.apple.com/102570) App，打開「我的 iPhone」中的 Milthm 資料夾：
  ```text
  /data/
  ```
  > 若看不到「我的 iPhone」，請於「檔案」首頁右上角 `···` 選單中取消隱藏本機位置。
- **Windows**：於檔案總管網址列輸入：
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

示範影片：[Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### 資料夾中的檔案

| 檔案 | 內容 |
|-|-|
| `saves.db` | 遊戲存檔：玩家進度、各譜面最佳成績（JSON 格式儲存於 `kv` 表） |
| `data.db` | 每一次成功提交的成績記錄，為本機排行榜的資料來源 |

---

## 舊版存檔路徑

若新版存檔無法解析，可嘗試從以下位置手動提取舊版存檔並上傳：

| 平台 | 路徑 |
|-|-|
| Android（TapTap） | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android（Google Play） | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | 登錄編輯程式 `HKEY_CURRENT_USER\Software\Morizero\Milthm\`（匯出為 `.reg`） |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/`（`prefs` 檔案） |

> Android 的 `/data/user/0/` 目錄通常需要 Root 或 ADB 權限才能存取。

---

## 生成查分圖

解析成績後，可生成兩種風格的查分圖：

- **生成圖像**：MilAerno 主題（由 xzadudu179 設計）。會在新分頁中開啟可互動的查分頁，支援：
  - 更換背景、調整背景暗化程度
  - 調整圖片縮放與寬度，方便不同裝置截圖
  - 相容模式（修正部分瀏覽器中 AP / R 分數顯示為漸層色塊的問題）
  - 列印頁面 / 複製使用者資料 / 點擊「保存圖片」匯出高解析度 PNG
- **產生圖像（舊版）**：經典 Canvas 繪製風格，直接下載 PNG。

### 查分圖設定

點擊 **「查分圖設置」** 可調整以下選項：

| 選項 | 說明 |
|-|-|
| 卡牌數量 | 繪製的成績數量（預設 22；前 20 張為 B20，其餘顯示於 OVERFLOW 區域） |
| 更改背景圖 | 使用本機圖片作為查分圖背景 |
| 繪製不計入 Reality 的歌曲 | 於 EXTRAS 區域額外繪製定數為 0 的譜面（如 SP 等） |
| 愚人節定數 | 使用愚人節活動的定數與 ×20 Reality 顯示 |
| 只顯示 AP 成績 | 僅繪製達成 All Perfect 或理論值的成績 |

### 卡片上的資訊

- `CB 12.3 > 13.80`：難度、定數與單曲 Reality
- `>> Goal: 1003500`：在該譜面需達到的分數，才能讓顯示的 Reality（小數點後兩位）再提升 0.01；顯示 `No remaining` 表示該譜面已無法繼續推升
- 生成的 PNG 末尾附帶了存檔資料，可重新上傳至本站或 [存檔解析器](../prefedit.html) 復原成績

---

## Reality 計算方式

玩家 Reality 為單曲 Reality 最高的 20 張譜面（B20）之平均值，不足 20 張時仍除以 20：

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

單曲 Reality（Score V3，其中 $s$ 為分數，$c$ 為定數）：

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

> - 所有 `SP` 及非常規譜面（定數為 0）不計入 Reality。
> - 本站僅計算 `SongRecordsV3`（Milthm 4.0 及之後的成績），舊版 V2 成績會被忽略。
> - 舊版 Reality V2 公式、Score V3 演算法等詳細說明請見 [Milthm Wiki](../wiki/index.html#/)。

---

## Reality 對照表

輸入譜面定數，即可查看達到各個單曲 Reality 所需的最低分數：

<div id="reality-calculator-widget"></div>

---

## 常見問題

### 點擊「生成圖像」後沒有反應

- 檢查網路連線。生成查分圖需要下載圖片資源；若 GitHub 連線較慢，請稍後重試。
- 瀏覽器可能封鎖了彈出式新分頁，請允許本站開啟彈出視窗。
- 建議使用 Chrome、Edge、Firefox 或系統內建瀏覽器。
- 作業系統版本過舊也可能導致異常。

### 找不到存檔檔案或資料夾

請參考 [存檔檔案路徑](#存檔檔案路徑)，並確認遊戲版本 ≥ 3.2 且已啟動過至少一次。

### Android 顯示沒有存取權限

- 推薦使用 [MT 管理器](https://mt2.cn/)，於頂部路徑列直接輸入存檔路徑跳轉；多使用者裝置請將 `0` 改為對應使用者 ID。
- 可嘗試開啟 Android 原生「檔案」App，將 `data` 資料夾複製至內部儲存空間根目錄後再上傳。
- 若仍無法存取，請連接電腦或透過 ADB 存取；Android 11+ 可搭配 [Shizuku](https://shizuku.rikka.app/download/) 進行無線除錯授權。

### iOS 找不到 Milthm 資料夾

請於「檔案」App 確認未隱藏「我的 iPhone」，並確認所安裝的遊戲版本支援匯出存檔。

### 如何備份 / 復原存檔

- **備份**：將整個 `data` 資料夾複製到其他位置。
- **復原**：將備份覆蓋回原路徑。
- **從查分圖復原**：將本站生成的查分圖上傳至 [存檔解析器](../prefedit.html)，點擊「下載」即可產出 `saves.db`（不含劇情等其他進度，覆蓋前請務必備份）。

---

## 隱私說明

- 存檔檔案、JSON 資料與查分圖皆在瀏覽器本機解析與生成，不會上傳至本站伺服器。
- Milkloud 權杖僅儲存於目前瀏覽器的 `localStorage` 中，並僅用於直接向 Milkloud 官方 API 發送請求。
- 本站使用 Google Analytics 統計造訪次數。

---

## 遊戲機制與資料（Milthm Wiki）

本站內建的 [Milthm Wiki](../wiki/index.html#/)（目前為簡體中文）收錄了完整的遊戲資料：

- [Reality 計算公式與 Score V3 演算法](../wiki/index.html#/)
- 音符判定、結算評級、完成狀態
- 綺夢、露曉卉庭、隱藏曲解鎖方式
- [定數表](../wiki/index.html#/table) · [曲目資訊](../wiki/index.html#/songs) · [曲師統計](../wiki/index.html#/artist) · [譜師統計](../wiki/index.html#/charter) · [畫師統計](../wiki/index.html#/illustrator) · [獨佔曲列表](../wiki/index.html#/original)

外部資源：[官方 Wiki](https://milthm.com/wiki/hans/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics) · [萌娘百科](https://mzh.moegirl.org.cn/Milthm) · [Wikiwiki](https://wikiwiki.jp/milthm/)

支持 Milthm 開發：[GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [愛發電](https://afdian.com/a/morizero)

---

## 聯繫我們

- **QQ 群 Mhtlim#√-1 洨巟羣**：[375882310](https://qm.qq.com/q/Utb6sNDvki)
- **QQ 群 Milthm#Φ 交流群**：[678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**：[mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**：[mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web)（歡迎提交 Issue / PR，翻譯檔案位於 `usage/docs/`）
