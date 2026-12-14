# Milkloud 令牌帮助

> 通过 Milkloud 令牌，你可以无需手动导出 `saves.db`，直接在 MilthmCalc 中在线获取 Best 20 游玩记录。

## 1. 选择对应的服务器并创建令牌

根据你的 Milkloud 账号所在地区打开以下链接之一：

- **中国大陆（milkloud.milthm.cn）**：
  [点击打开创建令牌页面（自动勾选所需权限）](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **国际服（milkloud.milthm.com）**：
  [点击打开创建令牌页面（自动勾选所需权限）](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

请确保已勾选以下两项权限（Scopes）：
- `profile`（读取基本用户信息）
- `milthm:stats:best_performance`（读取 Best 20 最佳成绩）

填写令牌名称后点击 **「创建令牌」**。

## 2. 复制 Authorization 头

令牌创建完成后，点击 **「复制 Authorization 头」**。

MilthmCalc 兼容以下任意一种粘贴格式：
- 完整请求头：`Authorization: Basic <凭证>`
- 带前缀：`Basic <凭证>`
- 仅凭证内容：`<凭证>`

## 3. 添加并验证令牌

1. 返回 [MilthmCalc 主页](../index.html)。
2. 在 **「Milkloud 令牌」** 卡片中点击 **「管理令牌」**。
3. 在 **「API 地址」** 中选择与账号一致的服务器（`milkloud.milthm.cn` 或 `milkloud.milthm.com`）。
4. 将令牌粘贴到输入框，点击 **「添加并验证」**。验证通过后会自动保存并选中该账号。

> **隐私说明**：令牌仅保存在当前浏览器的 `localStorage` 中，不会上传至 MilthmCalc 服务器，仅在请求官方 Milkloud API 时使用。如需停用，可随时在 Milkloud 后台吊销令牌或在本页删除。

## 4. 选择游玩记录偏好并获取成绩

在「游玩记录偏好」中可按需切换模式：

| 模式 | 说明 |
|-|-|
| **自动** | 比较触摸端与键盘端 Reality，自动选取较高的一方（若只有一端有记录则直接选用该端） |
| **触摸端** | 仅获取触摸端（Touch）B20 记录 |
| **键盘端** | 仅获取键盘端（Keyboard）B20 记录 |
| **混合** | 合并触摸端与键盘端记录，同谱面取更高成绩后取前 20 |

设置完成后，点击主页的 **「获取游玩记录」**，成绩将自动填入数据处理框并完成解析，随后即可生成查分图。

## 常见问题

- **提示 401 / 验证失败**：请确认 API 地址（`.cn` 或 `.com`）与创建令牌的站点一致，且令牌未被吊销。
- **提示没有可用的 B20 记录**：请确认创建令牌时勾选了 `milthm:stats:best_performance`，或切换「游玩记录偏好」。
- **网络超时**：可稍后重试；脚本会自动进行最多 3 次重试。
