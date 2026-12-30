# Lyrics Furigana for Spicy Lyrics

Spotify 데스크톱의 Spicy Lyrics 가사 화면에 **일본어 후리가나**와 **가사 번역**을 더하는 Spicetify 확장입니다. Spicy Lyrics는 그대로 두고 그 위에서 따로 동작하므로, Spicy Lyrics는 Marketplace에서 평소처럼 업데이트하면 됩니다.

## 기능

**후리가나**
- 한자 위에 읽기를 붙이고, 가사가 채워지는 효과를 그대로 따라갑니다.
- 사전(kuromoji) 읽기를 Google 로마자와 대조해 바로잡습니다.
- 선택하면 LLM이 노래에서 부르는 읽기로 한 번 더 보정합니다.
- 틀린 읽기는 가사에서 **오른쪽 클릭**해 고칩니다. 전체 곡, **이 곡 한정**, **이 부분 한정**(그 줄의 그 자리만) 중에서 고를 수 있습니다.

**번역**
- Google 번역(키 필요 없음), OpenAI, Anthropic(Claude), Google Gemini를 지원합니다.
- LLM을 고르면 Google 번역을 먼저 보여 준 뒤 곡 전체를 문맥으로 다시 번역하고, 원하면 2차 교정까지 합니다.
- 이미 번역 언어로 된 줄(한국어 곡 등)은 번역하지 않습니다.
- 번역 줄은 그 줄이 시작하기 직전부터 밝아지고, 지나가면 어두워집니다.

**화면**
- 모든 가사 줄을 굵게 표시하고, 배경 보컬을 더 밝게 보여 줍니다.
- 원하면 다른 줄의 흐림 효과를 끌 수 있습니다.
- 확장의 화면은 **한국어, English, 日本語**를 지원합니다. 처음에는 Spotify 언어를 따라가고(그 밖의 언어는 영어), 「일반」 탭에서 바꿀 수 있습니다. 번역 언어를 저장한 적이 없으면 번역 언어도 화면 언어를 따라갑니다.
- 화면 언어가 한국어면 Spicy Lyrics의 설정 화면과 툴팁도 한국어로 보여 줍니다.

## 설치

Spotify **데스크톱** 앱, [Spicetify](https://spicetify.app), 그리고 Spicetify Marketplace에서 설치한 **Spicy Lyrics**가 필요합니다.

### Windows (PowerShell)

```powershell
Invoke-WebRequest "https://raw.githubusercontent.com/Repturret/spicy-lyrics-with-furigana/main/addon/spicy-furigana-loader.js" -OutFile "$env:APPDATA\spicetify\Extensions\spicy-furigana-loader.js"
spicetify config extensions spicy-furigana-loader.js
spicetify apply
```

한 번만 설치하면 됩니다. 이후에는 **Spotify를 완전히 종료했다가 다시 켜면** 최신 버전이 적용됩니다.

`spicy-furigana.js`를 직접 설치한 적이 있다면 두 개가 함께 돌아가지 않도록 먼저 끄세요.

```powershell
spicetify config extensions spicy-furigana.js-
```

### 자동 업데이트 없이 설치

[`addon/spicy-furigana.js`](./addon/spicy-furigana.js)를 Spicetify의 `Extensions` 폴더에 넣고 실행합니다.

```powershell
spicetify config extensions spicy-furigana.js
spicetify apply
```

### 제거

```powershell
spicetify config extensions spicy-furigana-loader.js-
spicetify apply
```

## 사용법

Spotify 오른쪽 위의 프로필 메뉴에서 **Lyrics Furigana**를 누릅니다.

| 탭 | 내용 |
| --- | --- |
| 일반 | 후리가나, 가사 번역, 가사 줄 흐림 끄기, 언어 |
| 번역 | 번역 언어, 엔진, 모델, API 키, 2차 교정, AI 후리가나 보정, 추가 지침, 캐시 지우기 |
| 읽기 예외 | 저장한 읽기 검색·추가·수정·삭제, 가져오기·내보내기 |

LLM을 쓰려면 「번역」 탭에서 엔진을 고르고 API 키를 넣은 뒤 「저장」을 누릅니다. 모델 칸을 비워 두면 기본 모델(`gpt-4o-mini`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`)을 씁니다.

## 알아 둘 것

- **가사가 외부로 전송됩니다.** 후리가나를 켜면 일본어 가사를 로마자 대조를 위해 Google에 보냅니다. 번역을 켜면 가사를 Google에, LLM을 골랐다면 해당 서비스에도 보냅니다. 사전 파일(약 18MB)은 jsDelivr에서 받습니다.
- **API 키는 이 PC의 Spotify 저장소에 암호화 없이 저장됩니다.** LLM 사용 요금은 키를 만든 계정에 청구됩니다.
- **자동 업데이트는 이 저장소 `main`의 코드를 확인 없이 실행합니다.** 원하지 않으면 자동 업데이트 없이 설치하세요.
- 번역과 AI 후리가나는 최근 곡(약 60곡)을 저장해 두고 다시 씁니다.

## 문제 해결

- **Spotify를 업데이트한 뒤 확장이 사라짐:** `spicetify apply`를 실행합니다. 안 되면 `spicetify backup apply`.
- **메뉴에 「Lyrics Furigana」가 없음:** 인터넷 연결을 확인하고 Spotify를 완전히 종료했다가 다시 켭니다.
- **번역이 이상한 채로 남아 있음:** 「번역」 탭의 「번역 캐시 지우기」를 누릅니다.

## 개발

[Bun](https://bun.sh)이 필요합니다.

```bash
bun install
cd addon
bun install
bun run build                              # addon/spicy-furigana.js 생성
bun test src                               # 확장 시험
bun test ../src/utils/Lyrics/Furigana      # 후리가나 시험
```

| 경로 | 내용 |
| --- | --- |
| `addon/src/` | 확장 소스 |
| `src/utils/Lyrics/Furigana/` | 읽기 생성과 표시 |
| `addon/spicy-furigana.js` | 빌드 결과 |
| `addon/spicy-furigana-loader.js` | 자동 업데이트 로더 |

빌드 결과를 커밋해 `main`에 올리면 로더를 쓰는 사용자에게 바로 배포됩니다. 저장소의 나머지 부분은 Spicy Lyrics의 소스 코드입니다.

## 라이선스

[AGPL-3.0](./LICENSE). Spicy Lyrics의 저작권은 원저작자(Spikerko)에게 있습니다. 확장에 함께 묶인 라이브러리는 각자의 라이선스를 따릅니다: kuromoji(Apache-2.0), doublearray(MIT), async, zlibjs, @anthropic-ai/sdk(MIT).
