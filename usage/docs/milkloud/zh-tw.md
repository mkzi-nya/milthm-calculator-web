# Milkloud 權杖幫助

> 透過 Milkloud 權杖，您無須手動匯出 `saves.db`，即可直接在 MilthmCalc 線上取得 Best 20 遊玩記錄。

## 1. 選擇伺服器並建立權杖

請依您的 Milkloud 帳號地區開啟對應連結：

- **國際站（milkloud.milthm.com）**：
  [前往建立權杖頁面（自動勾選所需權限）](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **中國大陸站（milkloud.milthm.cn）**：
  [前往建立權杖頁面（自動勾選所需權限）](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

請確認已勾選以下兩項權限（Scopes）：
- `profile`（讀取基本使用者資訊）
- `milthm:stats:best_performance`（讀取 Best 20 最佳成績）

輸入權杖名稱後點擊 **「建立權杖」**。

## 2. 複製 Authorization 標頭

權杖建立完成後，點擊 **「複製 Authorization 標頭」**。

MilthmCalc 支援以下任一貼上格式：
- 完整標頭：`Authorization: Basic <憑證>`
- 含前綴：`Basic <憑證>`
- 僅憑證內容：`<憑證>`

## 3. 新增並驗證權杖

1. 返回 [MilthmCalc 首頁](../index.html)。
2. 在 **「Milkloud 權杖」** 卡片中點擊 **「管理權杖」**。
3. 在 **「API 位址」** 選擇與帳號一致的伺服器（`milkloud.milthm.com` 或 `milkloud.milthm.cn`）。
4. 將權杖貼入輸入框並點擊 **「新增並驗證」**，通過後即自動儲存並選取。

> **隱私說明**：權杖僅儲存於目前瀏覽器的 `localStorage` 中，不會上傳至 MilthmCalc 伺服器，僅在直接請求官方 Milkloud API 時使用。

## 4. 選擇遊玩記錄偏好並取得成績

| 模式 | 說明 |
|-|-|
| **自動** | 比較觸控端與鍵盤端 Reality，自動選用較高者 |
| **觸控端** | 僅取得觸控端（Touch）B20 記錄 |
| **鍵盤端** | 僅取得鍵盤端（Keyboard）B20 記錄 |
| **混合** | 合併兩端記錄，同譜面取最高分後取前 20 |

完成後點擊首頁的 **「取得遊玩記錄」**，資料會自動填入並解析，即可生成查分圖。

## 常見問題

- **驗證失敗 / 401**：請確認選擇的 API 位址（`.com` / `.cn`）與建立權杖的站點相同，且權杖仍有效。
- **沒有可用的 B20 記錄**：請確認已勾選 `milthm:stats:best_performance`，或嘗試切換遊玩記錄偏好。
