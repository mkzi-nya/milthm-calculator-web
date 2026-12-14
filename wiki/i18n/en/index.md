# Table of Contents

- Game Mechanics
  - [Official Game Features Manual](https://milthm.com/wiki/en/manual/features)
  - Algorithms
    - [Reality Formula](#reality-calculation)
    - [Score V3 Algorithm](#score-v3-algorithm)
    - [Note Judgement](#note-judgement)
    - [Result Grading](#result-grading)
    - [Completion Status](#completion-status)
  - Mechanics
    - [Lustrous Dream](#sweet-dream)
    - [Gathering Blossoms Under Rain (Garden)](#garden)
    - [Hidden Song Unlocks](#hidden-song-unlock)
    - [Recent Version Highlights](#version-highlights)
- Directories
  - [Song List](./index.html#/songs)
  - [Constant Table](./index.html#/table)
  - [Artists](./index.html#/artist)
  - [Charters](./index.html#/charter)
  - [Illustrators](./index.html#/illustrator)
  - [Milthm Originals](./index.html#/original)
  - [Reality Reference Table](./index.html#/reality)
- Resources & Community
  - [Milthm Related Sites](#milthm-related-sites)
  - [Community Groups](#milthm-community)
  - [Save Files](#save-file-info)
  - [Support Milthm Development](#support-milthm-development)
- [Contact Us](#contact-us)

---

### Game Mechanics

---

### Reality Formula <a id="reality-calculation"></a>

Total Reality is the average of your Best 20 single-chart Reality values:

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

Single-chart Reality V3 (where $s$ is score and $c$ is chart constant):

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

- **v4.0+ & v6.0+ rules**: Scores from versions prior to v4.0 no longer count toward Reality V3. Starting in **v6.0.1**, multi-finger **Mania** charts have a separate constant system and are excluded from Reality V3 (filterable via `Mania` / `ismania = true` in-game).
- **Online Reality**: When signed in to **Milkloud**, Reality is tracked separately for **TouchMode** and **KeyboardMode**.
- **AP Star Badges**: Awarded based on the highest chart constant with an All Perfect / Rhythm of Rain clear: `< 6.0` (0★), `6.0 – <9.0` (1★), `9.0 – <12.0` (2★), `≥ 12.0` (3★).

---

### Score V3 Algorithm <a id="score-v3-algorithm"></a>

[Official Documentation](https://milthm.com/wiki/en/manual/mechanics/scoring-v3/) · [Score V3 Web Calculator](https://mkzi-nya.github.io/mil/)

- Achieving all **Exact** (±35 ms) judgements without Lightning Note penalties yields the theoretical max of **1,010,000**.
- **All Perfect** (±70 ms) grants a `+5,000` AP bonus; non-AP plays cap below 1,005,000.

---

### Note Judgement <a id="note-judgement"></a>

See the official manual: [Judgment System](https://milthm.com/wiki/en/manual/mechanics/judgment/)

| Exact | Perfect (Small P) | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Exact**: 100% score, 100% ACC.
- **Perfect (Small P)**: 99% score, 100% ACC.
- **Great**: 60% score, 60% ACC.
- **Good**: 30% score, 30% ACC.
- **Bad**: Breaks combo, 15% score, 15% ACC.
- **Miss**: Breaks combo, 0% score and ACC.

#### Lightning Notes (Added in v6.0.1)
- If a finger enters or holds inside the judgement zone before/at the judgement line, it immediately registers as a **Lightning Miss**.
- If untouched past `+32 ms`, it resolves as a **Lightning Exact**.
- When simultaneous with a normal note, the normal note resolves first, and Lightning judgements do not break active Drag notes.

---

### Result Grading <a id="result-grading"></a>

Displayed in white (normal), blue (Full Combo), or purple (All Perfect):
- **R (Rhythm of Rain)**: All normal notes Exact (±35 ms); 1,010,000 if no Lightning penalties.
- **M**: ≥ 1,000,000 ｜ **SS**: ≥ 950,000 ｜ **S**: ≥ 850,000 ｜ **A**: ≥ 750,000 ｜ **B**: ≥ 650,000 ｜ **C**: ≥ 600,000 ｜ **F**: < 600,000, failed, or Overload.

---

### Completion Status <a id="completion-status"></a>

- **Crash**: ACC < 80% or failed
- **Complete**: Cleared with at least one Bad or Miss
- **Full Combo**: All normal notes hit within ±140 ms
- **All Perfect**: All normal notes hit within ±70 ms
- **Rhythm of Rain**: All normal notes hit within ±35 ms
- **AutoPlay**: Cleared with AutoPlay modifier
- **Overload**: Score > 1,010,000 using Downpour modifier

---

### Lustrous Dream <a id="sweet-dream"></a>

See official manual: [Lustrous Dream & Characters](https://milthm.com/wiki/en/manual/mechanics/lustrous-dream/)

| Difficulty | Damage Multiplier (Good or worse) | Heal Multiplier | Good Protection Threshold |
|-|-|-|-|
| Drizzle | 30% | 500% | 90 |
| Sprinkle | 60% | 300% | 80 |
| Cloudburst | 100% | 100% | 60 |
| Clear | 110% | 80% | 50 |

---

### Gathering Blossoms Under Rain (Garden) <a id="garden"></a>

See official manual: [Garden Guide](https://milthm.com/wiki/en/manual/mechanics/garden/)

- **v6.0.1** raised the Garden level cap to **26**, max Droplet capacity up to **5.5** (starts at `3.0`, `+0.5` every 5 levels from Lv.4), and added the **Mutation** mechanic with new crops **Hosta (Lv.23)** and **Gastrodia (Lv.25)**.
- Each watering reduces remaining growth time by 20% (with a 25% cooldown) and increases Good Harvest (×2, 5–8%) and Perfect Harvest (×4, 1–2.5%) odds.
- Limited-play songs share a Milkloud stamina pool of **5** (1 point regenerated every **28h 48m**).
- [Garden Planner](./garden.html)

---

### Hidden Song Unlocks <a id="hidden-song-unlock"></a>

- **Regnaissance**: Play *HYPER MEMORIES*; when monochrome Susan appears, **do not hit any notes**. Once she turns colored, play normally and finish with score > 0.
- **Contrasty Angeles**: Read Main Story Chapter 1 Section 6, then play *HYPER MEMORIES*. **Keep Full Combo** while monochrome Susan is on screen; once she turns red/colored and scores turn negative, miss the remaining notes while keeping final score > 0.
- **Dogbite (SP)**: Achieve A or higher on *Dogbite [CB]*, then play *Oiiaioooooiai* and keep Full Combo once the notes turn into cats.
- **靈 (Ling)**: Play *Sakuyahime* in **Lustrous Dream** mode using **Asagi Honoka (浅仪洸花)**.
- **Fantasia Sonata Arcadia**: Unlock *Brightened Demonios* and *Myth compiler*, read Story *Epilogue*, then select the unnamed track in Chapter 1.
- **La Fouldre**: Clear *Σquinoχ* (and advance Chapter 2 story); hidden from song select until cleared once.

---

### Recent Version Highlights <a id="version-highlights"></a>

Full official changelog: [Milthm Changelog](https://milthm.com/wiki/en/changelog/)

- **v6.0.1 – v6.0.5** (July 2026): Added Main Story Chapter 2 **An Arcadia Born of You**, Garden singles *Daisy* & *Tsukuyomi*, Garden Lv.26 & crop mutations, **Lightning Notes**, **Online Reality** (Touch/Keyboard split), and separate **Mania** constants; moved *九蓮寶燈* to *Void Reflection*; removed *逆飛雨* and *瑠璃色*.
- **v5.3.0** (April 2026): Added *九蓮寶燈*, *白色の夢で。*, *Class Memories*, and *KAEDE*; expanded Garden to Lv.22.
- **v5.2.0**: Added *Lost Civilization* and limited-time tracks *妹* and *Lots Of Spices*.
- **v4.0 – v4.3.0**: Added Side Story 1 *A Spring Waiting in Blossoms*, Lustrous Dream & Garden, Score V3 / Reality V3, Milkloud, and *Void Reflection*.

---

### Milthm Related Sites <a id="milthm-related-sites"></a>

- **[Official Wiki (EN)](https://milthm.com/wiki/en/manual/features)** · **[Official Wiki (ZH)](https://milthm.com/wiki/hans/manual/features)** · **[Changelog](https://milthm.com/wiki/en/changelog/)**
- **[Fandom Wiki](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[Moegirlpedia](https://mzh.moegirl.org.cn/Milthm)** · **[WikiWiki (JP)](https://wikiwiki.jp/milthm/)**
- **Milthm Calculator**: [mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- **[Story & Fanworks](https://mkzi-nya.github.io/story/)** · **[Score V3 Web Calculator](https://mkzi-nya.github.io/mil/)** · **[Garden Planner](./garden.html)**

---

### Save Files <a id="save-file-info"></a>

- `MilthmDataDirectory/saves.db`: Player progress and best scores stored as JSON in the `kv` table.
- `MilthmDataDirectory/data.db`: Submitted play records stored in the `scores` table.

---

### Support Milthm Development <a id="support-milthm-development"></a>

1. https://github.com/sponsors/morizerodev/
2. https://afdian.com/a/morizero

---

## Contact Us <a id="contact-us"></a>

- **[QQ Group Milthm#-1](https://qm.qq.com/q/Utb6sNDvki)**: 375882310
- **[QQ Group Milthm#Φ](https://qm.qq.com/q/fIErsKKz3a)**: 678471942
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
