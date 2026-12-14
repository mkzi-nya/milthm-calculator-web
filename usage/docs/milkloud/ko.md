# Milkloud 토큰 가이드

> Milkloud 토큰을 사용하면 `saves.db`를 수동으로 추출하지 않고도 MilthmCalc에서 직접 Best 20 플레이 기록을 가져올 수 있습니다.

## 1. 서버 선택 및 토큰 생성

계정 지역에 맞는 Milkloud 링크를 여세요(필요한 권한이 자동 선택됩니다):

- **글로벌 (`milkloud.milthm.com`)**:
  [milkloud.milthm.com에서 토큰 생성](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **중국 본토 (`milkloud.milthm.cn`)**:
  [milkloud.milthm.cn에서 토큰 생성](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

아래 두 권한(Scopes)이 체크되어 있는지 확인하세요:
- `profile` (기본 사용자 정보 읽기)
- `milthm:stats:best_performance` (Best 20 최고 기록 읽기)

토큰 이름을 입력하고 **「Create Token」** 을 클릭합니다.

## 2. Authorization 헤더 복사

생성 후 **「Copy Authorization Header」** 를 클릭합니다.

다음 형식 중 어떤 것이든 붙여넣을 수 있습니다:
- 전체 헤더: `Authorization: Basic <자격 증명>`
- 접두사 포함: `Basic <자격 증명>`
- 자격 증명만: `<자격 증명>`

## 3. 토큰 추가 및 검증

1. [MilthmCalc 메인 페이지](../index.html)로 돌아갑니다.
2. **「Milkloud 토큰」** 카드에서 **「토큰 관리」** 를 클릭합니다.
3. **「API 주소」** 를 토큰 생성 서버(`milkloud.milthm.com` 또는 `milkloud.milthm.cn`)와 일치하게 선택합니다.
4. 입력창에 붙여넣고 **「추가 및 검증」** 을 클릭합니다.

> **개인정보 보호**: 토큰은 현재 브라우저의 `localStorage`에만 저장되며 공식 Milkloud API 요청에만 사용됩니다.

## 4. 플레이 기록 선호 설정 및 불러오기

| 모드 | 설명 |
|-|-|
| **자동** | 터치와 키보드 Reality를 비교해 더 높은 쪽을 자동 선택 |
| **터치** | 터치(Touch) B20 기록만 사용 |
| **키보드** | 키보드(Keyboard) B20 기록만 사용 |
| **혼합** | 두 기록을 합쳐(동일 채보는 높은 점수 선택) 상위 20개 사용 |

메인 페이지에서 **「플레이 기록 가져오기」** 를 누르면 자동으로 데이터가 입력되고 분석됩니다.

## 문제 해결

- **401 / 검증 실패**: API 주소(`.com` / `.cn`)가 올바른지, 토큰이 폐기되지 않았는지 확인하세요.
- **사용 가능한 B20 기록 없음**: `milthm:stats:best_performance` 권한을 체크했는지 확인하거나 선호 모드를 변경해 보세요.
