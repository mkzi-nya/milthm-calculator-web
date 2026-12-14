# 목차

- 게임 메커니즘
  - [공식 기능 안내](https://milthm.com/wiki/en/manual/features)
  - [Reality 계산 공식](#reality-calculation)
  - [Score V3 & 노트 판정](#note-judgement)
  - [기몽 & 노효화원 (Garden)](#garden)
  - [숨겨진 곡 해금 방법](#hidden-song-unlock)
  - [주요 업데이트 내역](#version-highlights)
- 목록 페이지
  - [곡 목록](./index.html#/songs) · [상수표](./index.html#/table) · [상수순](./index.html#/table-c) · [Reality 대조표](./index.html#/reality)
  - [Milthm 오리지널](./index.html#/original) · [작곡가](./index.html#/artist) · [채보](./index.html#/charter) · [일러스트](./index.html#/illustrator)
- [관련 사이트](#milthm-related-sites) · [세이브 파일](#save-file-info) · [문의하기](#contact-us)

---

### Reality 계산 공식 <a id="reality-calculation"></a>

총 Reality는 유효 채보 중 상위 20개(B20)의 단곡 Reality 평균으로 계산됩니다:

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

- **v4.0+ / v6.0+ 규칙**: v4.0 이전 기록은 Reality V3에 포함되지 않습니다. **v6.0.1**부터 다지 **Mania** 채보 상수 체계가 분리되어 Reality V3에서 제외됩니다(`Mania` / `ismania = true` 검색 가능).
- **온라인 Reality**: **Milkloud** 로그인 시 터치(`TouchMode`)와 키보드(`KeyboardMode`)가 분리 집계됩니다.
- **AP 별 배지**: All Perfect / Rhythm of Rain 달성 최고 상수 기준 `< 6.0`(0★), `6.0–<9.0`(1★), `9.0–<12.0`(2★), `≥ 12.0`(3★).

---

### Score V3 & 노트 판정 <a id="note-judgement"></a>

| Exact | Perfect | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **라이트닝 노트 (v6.0.1 추가)**: 판정선 도달 전/도달 시 판정 구역에 손가락이 닿아 있으면 즉시 **Lightning Miss**, `+32 ms` 이후까지 닿지 않으면 **Lightning Exact**로 처리됩니다.

---

### 기몽 & 노효화원 (Garden) <a id="garden"></a>

- **v6.0.1**에서 정원 최대 레벨이 **26**, 물방울 상한이 최대 **5.5**로 확장되었으며 **돌연변이(Mutation)** 기믹과 신규 작물 **옥잠화(Lv.23)**, **천마(Lv.25)**가 추가되었습니다.
- [가든 플래너](./garden.html)

---

### 숨겨진 곡 해금 방법 <a id="hidden-song-unlock"></a>

- **Regnaissance**: *HYPER MEMORIES* 플레이 중 흑백 Susan 구간에서 **노트를 치지 않고** 컬러로 돌아온 뒤 0점 초과로 클리어.
- **Contrasty Angeles**: 메인 1장 6화 열람 후 *HYPER MEMORIES* 흑백 구간에서 **풀콤보 유지**, 붉은/컬러 전환 후 남은 노트를 놓쳐 양수 점수로 클리어.
- **Dogbite (SP)**: *Dogbite [CB]* A 이상 달성 후 *Oiiaioooooiai* 고양이 노트 구간 풀콤보.
- **靈**: 기몽 모드에서 **아사기 호노카(浅仪洸花)**로 *Sakuyahime* 플레이.
- **Fantasia Sonata Arcadia**: *Brightened Demonios*, *Myth compiler* 해금 후 에필로그 스토리 열람.
- **La Fouldre**: *Σquinoχ* 클리어 및 메인 2장 스토리 진행 후 해금.

---

### 주요 업데이트 내역 <a id="version-highlights"></a>

- **v6.0.1 – v6.0.5** (2026년 7월): 메인 2장 **《너로 인해 존재하는 이상향》**, *Daisy*, *Tsukuyomi*, 정원 Lv.26 & 돌연변이, **라이트닝 노트**, **온라인 Reality**, **Mania** 상수 분리, *九蓮寶燈*의 *Void Reflection* 이동, *逆飛雨*·*瑠璃色* 삭제.
- **v5.3.0**: *九蓮寶燈*, *白色の夢で。*, *Class Memories*, *KAEDE* 추가, 정원 Lv.22 확장.
- **v4.0 – v4.3.0**: 사이드 1장, 기몽 & 노효화원, Score V3 / Reality V3, Milkloud, *Void Reflection*.

---

### 관련 사이트 & 세이브 파일 <a id="milthm-related-sites"></a> <a id="save-file-info"></a> <a id="contact-us"></a>

- **[공식 Wiki](https://milthm.com/wiki/en/manual/features)** · **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[모에걸백과](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Milthm 계산기**: [mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- `saves.db` (`kv` 테이블) / `data.db` (`scores` 테이블)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
