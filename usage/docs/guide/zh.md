# MilthmCalc 使用说明

> MilthmCalc 是由玩家自行制作的 Milthm 查分器，与官方（Morizero）无关。
> 所有存档解析均在你的浏览器本地完成，存档不会被上传到任何服务器。

## 目录

- [快速开始](#快速开始)
- [支持的文件格式](#支持的文件格式)
- [存档文件路径](#存档文件路径)
- [旧版存档路径](#旧版存档路径)
- [生成查分图](#生成查分图)
- [Reality 计算方式](#reality-计算方式)
- [Reality 对照表](#reality-对照表)
- [常见问题](#常见问题)
- [隐私说明](#隐私说明)
- [游戏机制与资料（Milthm Wiki）](#游戏机制与资料milthm-wiki)
- [联系我们](#联系我们)

---



## 快速开始

主页提供三种导入成绩的方式，任选其一即可：

1. **上传存档文件（推荐）**：点击 **「上传文件」**，选择游戏数据目录下的 `saves.db`。
2. **Milkloud 令牌**：在「Milkloud 令牌」卡片中点击 **「管理令牌」**，添加令牌后点击 **「获取游玩记录」**，即可在线拉取 B20 成绩。详见 [Milkloud 令牌帮助](./milkloud.html)。
3. **粘贴数据**：将存档 JSON（包含 `SongRecordsV3` 字段）粘贴到输入框，点击 **「解析」**。

解析完成后，页面会显示玩家名称、Reality，以及按单曲 Reality 排序的成绩卡片。可以使用 **「增加列 / 减少列」** 调整卡片布局。

> 如果想在线获取 Milkloud 存档，也可以使用 [nya.mhtl.im](https://nya.mhtl.im)。

---

## 支持的文件格式

| 文件 | 来源 | 说明 |
|-|-|-|
| `saves.db` | 游戏数据目录 | **推荐**。读取 `kv` 表中的 `PlayerFileV2` / `PlayerFile` |
| `data.db` | 游戏数据目录 | 游玩历史记录。会额外生成 Reality 变化趋势图与能力雷达图 |
| `.png` | 本站生成的查分图 | 查分图末尾附带了存档数据，可直接重新上传 |
| `.json` / `.txt` | 手动导出 | 包含 `SongRecordsV3` 的存档 JSON |
| `.xml` | Android `shared_prefs`（旧版） | 读取 `<string name="PlayerFile">` |
| `prefs` | Linux（旧版） | 读取 Base64 编码的 `PlayerFile` |
| `.reg` | Windows 注册表导出（旧版） | 读取十六进制编码的 `PlayerFile_h…` |

> **注意**：`data.db` 只包含将游戏更新至 `3.2` 版本之后的游玩记录，且无法区分是否为 V3（Milthm 4.0+）成绩，结果可能不准确，建议优先上传 `saves.db`。

---

## 存档文件路径

> 以下路径中的数据文件夹在下文简称为 `MilthmDataDirectory`。更新到 3.2 及以上版本后，需要启动一次游戏才会生成该目录。

- **Android（TapTap）**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android（Google Play）**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**：使用系统自带的 [「文件」](https://support.apple.com/102570) App，打开「我的 iPhone」中的 Milthm 文件夹：
  ```text
  /data/
  ```
  > 如果看不到「我的 iPhone」，请在「文件」首页右上角的 `···` 菜单中取消隐藏本地位置。
- **Windows**：在资源管理器地址栏输入：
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

演示视频：[Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### 数据目录中的文件

| 文件 | 内容 |
|-|-|
| `saves.db` | 游戏存档：玩家进度、各谱面最佳成绩（JSON 格式存储于 `kv` 表） |
| `data.db` | 每一次成功提交的成绩记录，是本地排行榜的数据来源 |

---

## 旧版存档路径

如果新版存档无法解析，可以尝试从以下位置手动提取旧版存档并上传：

| 平台 | 路径 |
|-|-|
| Android（TapTap） | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android（Google Play） | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | 注册表 `HKEY_CURRENT_USER\Software\Morizero\Milthm\`（导出为 `.reg`） |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/`（`prefs` 文件） |

> Android 的 `/data/user/0/` 目录通常需要 Root 或 ADB 权限才能访问。

---

## 生成查分图

解析成绩后，可以生成两种风格的查分图：

- **生成图像**：MilAerno 主题（由 xzadudu179 设计）。会在新标签页中打开可交互的查分页面，支持：
  - 更换背景、调整背景暗化程度
  - 调整图片缩放与宽度，以适配不同设备截图
  - 兼容模式（修复部分浏览器中 AP / R 分数显示为渐变色块的问题）
  - 打印页面 / 复制用户数据 / 点击「保存图片」导出高清 PNG
- **生成图像（旧版）**：经典 Canvas 绘制风格，直接下载 PNG。

### 查分图设置

点击 **「查分图设置」** 可调整以下选项：

| 选项 | 说明 |
|-|-|
| 卡片数量 | 绘制的成绩数量（默认 22；前 20 张为 B20，之后显示在 OVERFLOW 区域） |
| 更换背景图 | 使用本地图片作为查分图背景 |
| 绘制不记入 Reality 的曲目 | 在 EXTRAS 区域额外绘制定数为 0 的谱面（如 SP 等） |
| 愚人节定数 | 使用愚人节活动的定数与 ×20 Reality 显示 |
| 只展示 AP 成绩 | 仅绘制达成 All Perfect 或理论值的成绩 |

### 卡片上的信息

- `CB 12.3 > 13.80`：难度、定数与单曲 Reality
- `>> Goal: 1003500`：在该谱面上需要达到的分数，才能让显示的 Reality（保留两位小数）再提升 0.01；显示 `No remaining` 表示该谱面已无法继续提升
- 生成的 PNG 末尾附带了存档数据，可重新上传到本站或 [存档解析器](../prefedit.html) 恢复成绩

---

## Reality 计算方式

玩家 Reality 为单曲 Reality 最高的 20 个谱面（B20）的平均值，不足 20 个时按 20 计算：

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

单曲 Reality（Score V3，其中 $s$ 为分数，$c$ 为定数）：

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

> - 所有 `SP` 及非常规谱面（定数为 0）不参与 Reality 计算。
> - 本站只计算 `SongRecordsV3`（Milthm 4.0 及以后的成绩），旧版 V2 成绩会被忽略。
> - 旧版 Reality V2 公式、Score V3 算法等详细说明请见 [Milthm Wiki](../wiki/index.html#/)。

---

## Reality 对照表

输入谱面定数，即可查看达到每个单曲 Reality 所需的最低分数：

<div id="reality-calculator-widget"></div>

---

## 常见问题

### 点击「生成图像」后没有反应

- 检查网络连接。生成查分图需要下载图片资源，若 GitHub 访问较慢可稍后重试。
- 浏览器可能拦截了新标签页，请允许本站弹出窗口。
- 请使用系统自带浏览器或 Chrome、Edge、Firefox 等现代浏览器（不建议使用部分国产浏览器的极速/兼容内核）。
- 系统版本过低也可能导致问题。

### 找不到存档文件或文件夹

请对照 [存档文件路径](#存档文件路径) 查找，并确认游戏版本 ≥ 3.2 且已启动过一次游戏。

### Android 提示没有访问权限

- 推荐使用 [MT 管理器](https://mt2.cn/)，在顶部地址栏直接输入存档路径跳转；多用户设备请将 `0` 改为对应用户 ID。
- 可以尝试使用系统原生的「文件」应用：在 MT 管理器中进入「安装包提取 → 系统应用」，搜索「文件」并启动，再将 `data` 文件夹复制到内部存储根目录。
- 仍无法访问时，可连接电脑或通过 ADB 访问；Android 11+ 可使用 [Shizuku](https://shizuku.rikka.app/zh-hans/download/) 进行无线调试授权。

### iOS 找不到 Milthm 文件夹

在「文件」App 中确认「我的 iPhone」未被隐藏；仍找不到时，请确认已安装并启动过支持导出存档的游戏版本。

### 如何备份 / 恢复存档

- **备份**：将整个 `data` 文件夹复制到其他位置。
- **恢复**：用备份覆盖原路径中的文件。
- **从查分图恢复**：本站生成的查分图中附带了成绩数据。将查分图上传到 [存档解析器](../prefedit.html)，点击「下载」即可生成 `saves.db`（不包含剧情等其他进度，请谨慎覆盖）。

---

## 隐私说明

- 存档文件、JSON 数据与查分图均在浏览器本地解析和生成，不会上传到本站服务器。
- Milkloud 令牌只保存在当前浏览器的 `localStorage` 中，仅用于直接请求 Milkloud 官方 API。
- 页面使用 Google Analytics 统计访问量。

---

## 游戏机制与资料（Milthm Wiki）

本站的 [Milthm Wiki](../wiki/index.html#/) 维护了更完整、更新更及时的游戏资料：

- [Reality 计算公式与 Score V3 算法](../wiki/index.html#/)
- 音符判定、结算评级、完成状态
- 绮梦、露晓卉庭、隐藏曲解锁方式
- [定数表](../wiki/index.html#/table) · [曲目信息](../wiki/index.html#/songs) · [曲师统计](../wiki/index.html#/artist) · [谱师统计](../wiki/index.html#/charter) · [画师统计](../wiki/index.html#/illustrator) · [独占曲列表](../wiki/index.html#/original)

外部资料：[官方 Wiki](https://milthm.com/wiki/hans/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics) · [萌娘百科](https://mzh.moegirl.org.cn/Milthm) · [Wikiwiki](https://wikiwiki.jp/milthm/)

支持 Milthm 开发：[GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [爱发电](https://afdian.com/a/morizero)

---

## 联系我们

- **QQ 群 Mhtlim#√-1 洨巟羣**：[375882310](https://qm.qq.com/q/Utb6sNDvki)
- **QQ 群 Milthm#Φ 交流群**：[678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**：[mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**：[mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web)（欢迎提交 Issue / PR，翻译文件位于 `usage/docs/`）
