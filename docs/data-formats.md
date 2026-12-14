# 数据格式与算法规范

**简体中文** | [English](./en/data-formats.md) | [日本語](./ja/data-formats.md)

本文档定义 MilthmCalc 支持的各类存档数据结构、`js/constant.js` 谱面定数结构、Milkloud API 映射规则及 Reality V3 数学公式。

---

## 1. PlayerFile JSON 结构（`saves.db` / 粘贴输入）

`saves.db` 为 SQLite 数据库，核心数据位于 `kv` 表中 `key = 'PlayerFileV2'`（兼容旧键 `PlayerFile`）对应的 `value` JSON 字符串：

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

### 字段说明

| 字段 | 类型 | 说明 |
|-|-|-|
| `Username` / `UserName` | `string` | 玩家用户名 |
| `Nickname` | `string` | 昵称（MilAerno 查分图优先显示昵称，缺省回退至 `Username`） |
| `UserID` | `string` | 玩家 ID |
| `SongRecordsV3` | `Array<object>` | Milthm 4.0+ Score V3 成绩数组（旧版 `SongRecords` 在当前计算器中不参与 Reality 计算） |

### `BestLevel` 评级枚举

| 值 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|-|-|-|-|-|-|-|-|-|
| 评级 | `R` | `M` | `SS` | `S` | `A` | `B` | `C` | `F` |

### `AchievedStatus` 状态标记

| 值 | 含义 |
|-|-|
| `0` | Clear（通关） |
| `2` | Rhythm of Rain（理论值 1,010,000） |
| `3` | Played（已游玩） |
| `4` | Full Combo（全连，无 Bad / Miss） |
| `5` | All Perfect（全完美，无 Great / Good / Bad / Miss） |
| `6` | Crash / Fail（未通关） |

---

## 2. `data.db` 游玩历史表（`scores`）

`data.db` 包含 `scores` 表，每行记录单次游玩结果，常用字段包括：

- `chart_id`：谱面 UUID（对应 `js/constant.js` 的键）
- `username`：玩家名称
- `score`：本次分数（整数）
- `score_accuracy`：精准度小数（`0.0 ~ 1.0`）
- `grade`：评级字符串（如 `R`、`M`、`SS`、`S`、`A`、`B`、`C`、`F`）
- `score_exact_count` / `score_perfect_count` / `score_great_count` / `score_good_count` / `score_bad_count` / `score_miss_count`
- `played_at`：游玩时间戳

导入时，`js/calc/reality.js` 会按时间顺序维护每个 `chart_id` 的最高分，重建 B20 Reality 历史曲线、计算 Panyi 五维能力值，并转换为标准 `SongRecordsV3` JSON。

---

## 3. 查分图 PNG 内嵌数据

MilAerno 与旧版 Canvas 导出的 PNG 末尾会直接附加 UTF-8 字节序列：

```text
<标准 PNG 二进制内容 (至 IEND 结束)>userdata:<PlayerFile JSON 字符串>
```

重新上传该 PNG 时，`js/calc/parsers.js` 中的 `parsePngUserData()` 从字节流末尾反向查找 ASCII 标记 `userdata:`，并用 `TextDecoder('utf-8')` 解码提取 JSON，确保包含中文/日文用户名时不会出现乱码。

---

## 4. `js/constant.js` 谱面定数结构

由 `js/constant.py` 读取 `resources/resources.json` 生成，定义全局常量 `const constants = { ... };`：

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

| 字段 | 说明 |
|-|-|
| `constant` | 兼容用定数（若无 V2 定数则等同于 `constantv3`） |
| `constantv3` | 当前 Score V3 定数（为 `0` 或 `< 0.001` 表示不计入 Reality） |
| `category` | 难度缩写：`DZ` / `SK` / `CB` / `CL` / `SP` / `DZ_S` / `SK_S` / `CB_S` |
| `name` | 曲目展示名称（亦用于映射到 `images.css` 封面类名） |
| `yct` | 愚人节定数（缺省为 `Math.ceil(constantv3 * 20)`） |
| `ad` / `ae` / `af` / `ag` | 能力雷达权重（底力、手法、读谱、多指） |

---

## 5. Reality V3 与目标分数反推公式

### 正向公式（`calculateReality(s, c)`）

当 $c < 0.001$ 或 $s < 600000$ 时结果为 $0$；否则：

$$
\text{rlt}(s, c) =
\begin{cases}
c + 1.5, & s \ge 1000000 \\
c + \dfrac{s - 850000}{100000}, & 850000 \le s < 1000000 \\
\max\!\left(0,\; c\left(0.5 + \dfrac{s - 700000}{300000}\right) + \dfrac{s - 850000}{100000}\right), & 700000 \le s < 850000 \\
\max\!\left(0,\; (c - 3)\dfrac{s - 600000}{200000}\right), & 600000 \le s < 700000
\end{cases}
$$

### 反向推分公式（`findTargetScore(c, target)`）

给定定数 $c$ 与目标单曲 Reality $r$：

- 若 $r \le 0$，返回 `600000`；若 $c < 0.001$ 或 $r > c + 1.5$，返回不可推分提示。
- 若 $r \ge c$：返回 $\min(1000000, \lceil 850000 + (r - c) \times 100000 \rceil)$。
- 若 $r \ge \max(0, 0.5c - 1.5)$：返回 $\min\left(849999,\; \left\lceil \dfrac{r + \frac{11}{6}c + 8.5}{\frac{c}{300000} + \frac{1}{100000}} \right\rceil\right)$。
- 否则（且 $c > 3$）：返回 $\min\left(699999,\; \left\lceil 600000 + \dfrac{200000\,r}{c - 3} \right\rceil\right)$。

### 整体 Reality 提升 `+0.01` 所需目标分（`computeGoalScore`）

因为展示的 Reality 精确到两位小数（四舍五入阈值为 `.xx5`），令当前未截断 B20 均值为 $\bar{R}$，下一进位阈值对应的百倍值为 $T = \lceil 100\bar{R} - 0.5 \rceil + 0.5$。单张谱面需要达到的目标单曲 Reality 为：

$$
r_{\text{target}} = \frac{T - 100\bar{R}}{5} + \max(r_{\text{song}},\; r_{\text{B20\_floor}})
$$

随后代入 `findTargetScore(c, r_target)` 即可得到卡片上的 `>> Goal`。
