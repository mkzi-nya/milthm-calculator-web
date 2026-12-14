# MilthmCalc 사용 설명서

> MilthmCalc은 팬이 제작한 Milthm 점수 계산기이며, 공식(Morizero)과 무관합니다.
> 모든 세이브 파일 분석은 브라우저 로컬에서 처리되며, 서버로 전송되지 않습니다.
>
> *이 번역본은 [중국어 간체 버전](./usage.html?lang=zh)보다 업데이트가 다소 늦을 수 있습니다.*

## 목차

- [빠른 시작](#빠른-시작)
- [지원 파일 형식](#지원-파일-형식)
- [세이브 파일 경로](#세이브-파일-경로)
- [구버전 세이브 경로](#구버전-세이브-경로)
- [성과표 이미지 생성](#성과표-이미지-생성)
- [Reality 계산 방식](#reality-계산-방식)
- [Reality 대조표](#reality-대조표)
- [자주 묻는 질문](#자주-묻는-질문)
- [개인정보 보호](#개인정보-보호)
- [게임 메커니즘 및 자료 (Milthm Wiki)](#게임-메커니즘-및-자료-milthm-wiki)
- [문의하기](#문의하기)

---



## 빠른 시작

메인 페이지에서 세 가지 방법 중 하나로 기록을 불러올 수 있습니다:

1. **세이브 파일 업로드 (권장)**: **「파일 업로드」** 를 클릭해 게임 데이터 폴더의 `saves.db`를 선택합니다.
2. **Milkloud 토큰**: 「Milkloud 토큰」 카드에서 **「토큰 관리」** 를 열어 토큰을 추가한 뒤 **「플레이 기록 가져오기」** 를 누르면 온라인으로 B20 기록을 불러옵니다. 자세한 내용은 [Milkloud 토큰 가이드](./milkloud.html?lang=ko)를 참고하세요.
3. **데이터 붙여넣기**: `SongRecordsV3`가 포함된 세이브 JSON을 입력창에 붙여넣고 **「분석」** 을 클릭합니다.

분석이 완료되면 플레이어 이름, Reality, 단일 곡 Reality 순으로 정렬된 카드가 표시됩니다. **「열 늘리기 / 열 줄이기」** 로 카드 배치를 조절할 수 있습니다.

---

## 지원 파일 형식

| 파일 | 출처 | 설명 |
|-|-|-|
| `saves.db` | 게임 데이터 폴더 | **권장**. `kv` 테이블의 `PlayerFileV2` / `PlayerFile`을 읽습니다 |
| `data.db` | 게임 데이터 폴더 | 플레이 히스토리. Reality 변화 그래프 및 5축 레이더 차트도 생성합니다 |
| `.png` | 본 사이트에서 생성한 성과표 | 이미지 끝에 세이브 데이터가 포함되어 있어 다시 업로드할 수 있습니다 |
| `.json` / `.txt` | 수동 내보내기 | `SongRecordsV3`가 포함된 세이브 JSON |
| `.xml` | Android `shared_prefs` (구버전) | `<string name="PlayerFile">` 읽기 |
| `prefs` | Linux (구버전) | Base64 인코딩된 `PlayerFile` 읽기 |
| `.reg` | Windows 레지스트리 내보내기 (구버전) | 16진수 인코딩된 `PlayerFile_h…` 읽기 |

> **참고**: `data.db`에는 게임 버전 `3.2` 업데이트 이후의 기록만 저장되며, V3(Milthm 4.0+) 점수 구분이 정확하지 않을 수 있으므로 가급적 `saves.db` 업로드를 권장합니다.

---

## 세이브 파일 경로

> 아래 폴더를 `MilthmDataDirectory`라고 합니다. 버전 3.2 이상으로 업데이트한 뒤 게임을 최소 1회 실행해야 폴더가 생성됩니다.

- **Android (TapTap)**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android (Google Play)**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**: 기본 [「파일」](https://support.apple.com/102570) 앱의 「나의 iPhone」에서 Milthm 폴더를 엽니다:
  ```text
  /data/
  ```
  > 「나의 iPhone」이 보이지 않으면 파일 앱 홈 화면 우측 상단 `···` 메뉴에서 숨김을 해제하세요.
- **Windows**: 파일 탐색기 주소창에 입력:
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

시연 영상: [Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### 데이터 폴더 내 파일

| 파일 | 내용 |
|-|-|
| `saves.db` | 게임 세이브: 진행도 및 채보별 최고 기록 (`kv` 테이블에 JSON으로 저장) |
| `data.db` | 정상 제출된 모든 플레이 기록 (로컬 순위표 데이터 출처) |

---

## 구버전 세이브 경로

최신 세이브가 분석되지 않을 경우, 아래 경로에서 구버전 세이브를 수동 추출할 수 있습니다:

| 플랫폼 | 경로 |
|-|-|
| Android (TapTap) | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android (Google Play) | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | 레지스트리 `HKEY_CURRENT_USER\Software\Morizero\Milthm\` (`.reg` 내보내기) |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/` (`prefs` 파일) |

> Android의 `/data/user/0/` 경로는 보통 Root 또는 ADB 권한이 필요합니다.

---

## 성과표 이미지 생성

분석 후 두 가지 스타일의 성과표를 생성할 수 있습니다:

- **이미지 생성**: MilAerno 테마(xzadudu179 디자인). 새 탭에서 대화형 페이지가 열리며 다음 기능을 지원합니다:
  - 배경 전환 및 배경 어둡기 조절
  - 이미지 배율 및 너비 조절
  - 호환 모드 (일부 브라우저에서 AP / R 점수가 그라데이션 박스로 깨지는 현상 해결)
  - 페이지 인쇄 / 사용자 데이터 복사 / 고해상도 PNG 저장
- **이미지 생성 (구버전)**: 클래식 Canvas 스타일로 PNG를 바로 다운로드합니다.

### 성과표 설정

**「설정」** 버튼에서 아래 항목을 조정할 수 있습니다:

| 항목 | 설명 |
|-|-|
| 카드 개수 | 표시할 기록 수 (기본 22; 상위 20개는 B20, 이후는 OVERFLOW 영역에 표시) |
| 배경 이미지 변경 | 로컬 이미지를 배경으로 사용 |
| Reality 미포함 곡 그리기 | 상수 0 채보(SP 등)를 EXTRAS 영역에 추가 표시 |
| 만우절 상수 | 만우절 이벤트 상수 및 ×20 Reality 표시 |
| AP 기록만 표시 | All Perfect / 이론치 기록만 표시 |

### 카드 정보 읽는 법

- `CB 12.3 > 13.80`: 난이도, 채보 상수, 단일 곡 Reality
- `>> Goal: 1003500`: 표시 Reality(소수 둘째 자리)를 +0.01 올리기 위해 해당 채보에서 필요한 점수 (`No remaining`은 더 이상 상승 불가)
- 생성된 PNG 끝에는 세이브 데이터가 내장되어 있어 본 사이트나 [세이브 분석기](../prefedit.html)에 다시 업로드할 수 있습니다

---

## Reality 계산 방식

플레이어 Reality는 단일 곡 Reality 상위 20개 채보(B20)의 평균입니다(20개 미만이어도 20으로 나눔):

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

단일 곡 Reality (Score V3, $s$ = 점수, $c$ = 채보 상수):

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

> - `SP` 및 특수 채보(상수 0)는 Reality 계산에서 제외됩니다.
> - `SongRecordsV3`(Milthm 4.0 이상 점수)만 계산하며 구버전 V2 기록은 무시됩니다.
> - 구버전 Reality V2 공식과 Score V3 알고리즘은 [Milthm Wiki](../wiki/index.html#/)를 참고하세요.

---

## Reality 대조표

채보 상수를 입력하면 각 단일 곡 Reality에 도달하기 위한 최소 점수를 확인할 수 있습니다:

<div id="reality-calculator-widget"></div>

---

## 자주 묻는 질문

### 「이미지 생성」을 눌러도 반응이 없어요

- 네트워크 연결을 확인하세요. GitHub 접속이 느린 경우 잠시 후 다시 시도해 주세요.
- 브라우저가 새 탭 팝업을 차단했을 수 있으므로 팝업을 허용해 주세요.
- Chrome, Edge, Firefox, Safari 등 최신 브라우저 사용을 권장합니다.

### 세이브 파일이나 폴더를 찾을 수 없어요

[세이브 파일 경로](#세이브-파일-경로)를 확인하고 게임 버전이 3.2 이상이며 최소 1회 실행했는지 확인해 주세요.

### Android에서 접근 권한이 없다고 나와요

- [MT Manager](https://mt2.cn/) 상단 주소창에 경로를 직접 입력해 이동하는 방법을 권장합니다.
- 시스템 기본 「파일」 앱으로 `data` 폴더를 내부 저장소 최상단으로 복사한 뒤 업로드할 수도 있습니다.
- 여전히 접근할 수 없다면 PC 연결 또는 ADB를 사용하세요. Android 11 이상에서는 [Shizuku](https://shizuku.rikka.app/download/)로 무선 ADB를 사용할 수 있습니다.

### iOS에서 Milthm 폴더가 보이지 않아요

「파일」 앱에서 「나의 iPhone」 항목이 숨겨져 있지 않은지 확인하세요.

### 세이브 백업 및 복구 방법

- **백업**: `data` 폴더 전체를 다른 위치에 복사합니다.
- **복구**: 백업 파일로 원래 경로를 덮어씁니다.
- **성과표 이미지로 복구**: 생성된 PNG를 [세이브 분석기](../prefedit.html)에 업로드하고 「다운로드」를 눌러 `saves.db`를 생성할 수 있습니다(스토리 진행도 등은 포함되지 않으므로 주의하세요).

---

## 개인정보 보호

- 세이브 파일, JSON 및 성과표 생성은 모두 브라우저 로컬에서 처리되며 서버로 업로드되지 않습니다.
- Milkloud 토큰은 현재 브라우저의 `localStorage`에만 저장되며 Milkloud 공식 API 호출에만 사용됩니다.
- 방문 통계 수집을 위해 Google Analytics를 사용합니다.

---

## 게임 메커니즘 및 자료 (Milthm Wiki)

내장된 [Milthm Wiki](../wiki/index.html#/)(현재 중국어 제공)에서 더 상세한 게임 정보를 확인할 수 있습니다:

- [Reality 계산 공식 및 Score V3 알고리즘](../wiki/index.html#/)
- 노트 판정, 결과 등급, 클리어 상태
- Sweet Dream, Garden, 히든 곡 해금 조건
- [상수표](../wiki/index.html#/table) · [악곡 정보](../wiki/index.html#/songs) · [작곡가 통계](../wiki/index.html#/artist) · [채보 제작자 통계](../wiki/index.html#/charter) · [일러스트레이터 통계](../wiki/index.html#/illustrator) · [독점곡 목록](../wiki/index.html#/original)

외부 자료: [공식 Wiki (English)](https://milthm.com/wiki/en/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics) · [Wikiwiki (JP)](https://wikiwiki.jp/milthm/)

Milthm 개발 후원: [GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [Afdian](https://afdian.com/a/morizero)

---

## 문의하기

- **QQ 그룹 Mhtlim#√-1**: [375882310](https://qm.qq.com/q/Utb6sNDvki)
- **QQ 그룹 Milthm#Φ**: [678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**: [mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web) (Issue/PR 환영, 번역 파일 위치: `usage/docs/`)
