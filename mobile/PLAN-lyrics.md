# 가사 화면 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Spotify에서 재생 중인 곡의 가사를 후리가나와 함께 전체 화면으로 따라가는 앱.

**Architecture:** 화면은 `mobile/web`의 TypeScript를 `app.html` 하나로 빌드한다. 안드로이드 껍데기는 WebView에 그 파일을 띄우고 `window.Android` 다리로 Spotify 세션을 잇는다. 껍데기는 켤 때 `main`의 `app.html`을 받아 쓰므로, 이후 화면 변경은 APK 재설치 없이 적용된다 (설계 5단계의 자동 업데이트를 앞당긴다).

**Tech Stack:** Bun, TypeScript, kuromoji 0.1.2, Kotlin (AndroidX 없음), 1단계와 같은 Android 도구.

**Spec:** `mobile/DESIGN.md`

## Global Constraints

- 화면 문구는 한국어. 로마자 표기는 화면에 넣지 않는다.
- 읽기 코드는 `src/utils/Lyrics/Furigana/`를 그대로 가져다 쓰고 PC 확장의 파일은 바꾸지 않는다.
- WebView는 `https://appassets.androidplatform.net/` 밖의 페이지로 이동하지 않는다.
- 다리 버전은 `1`. `app.html`은 `<meta name="bridge" content="1">`을 갖는다.
- 커밋되는 빌드 결과는 `mobile/web/app.html` (`dist/`는 저장소가 무시한다).

## Review Focus

- 다른 곡의 가사가 나오는 것: 길이가 3초 넘게 다른 결과는 뒤로, 제목만으로 찾은 결과는 3초 이내만 쓰고 가수·제목을 화면에 적는다.
- 곡을 빠르게 넘김: 늦게 도착한 이전 곡의 가사가 덮어쓰지 않는다.
- 업데이트로 받은 파일이 깨졌거나 404 안내 페이지: 쓰지 않고 이전 것을 쓴다.
- 네트워크 없음: 죽지 않고 다시 시도 버튼을 보인다.
- 가나가 없는 곡(중국어 등): 후리가나를 붙이지 않는다.

---

### Task 1: 가사 찾기와 따라가기 (화면 없는 부분)

**Files:** Create `mobile/web/{package.json, src/lrc.ts, src/find.ts, src/follow.ts, src/choice.ts}` and `*.test.ts` beside each.

**Interfaces (Produces):**

```ts
type Line = { start: number | undefined; text: string };          // ms
parseSynced(lrc: string): Line[];  parsePlain(text: string): Line[];
type Candidate = { id: number; trackName: string; artistName: string; duration: number;
                   instrumental: boolean; syncedLyrics: string | null; plainLyrics: string | null; hasWordSync?: boolean };
type Song = { title: string; artist: string; durationMs: number };
rank(candidates: Candidate[], durationMs: number): Candidate[];
cleanTitle(title: string): string;
findLyrics(song: Song, get?: typeof fetch): Promise<{ candidates: Candidate[]; byTitleOnly: boolean }>;
linesOf(candidate: Candidate): Line[];
currentIndex(lines: Line[], positionMs: number): number;          // -1 before the first
loadChoice(key: string, storage: Storage): { id?: number; offsetMs: number };
saveChoice(key: string, choice: { id?: number; offsetMs: number }, storage: Storage): void;
```

`rank`: 가사 없는 것과 instrumental 제외 → 싱크 있음 → 길이 차 3초 이내 → 가나 있음 → 단어 시간 있음 → 길이가 가까움.

- [ ] 시험 작성 → 실패 확인 → 구현 → `bun test src` 통과 → 커밋

### Task 2: 화면

**Files:** Create `mobile/web/{build.ts, src/bridge.ts, src/reading.ts, src/tokenizer.ts, src/view.ts, src/app.ts, src/style.css, src/reading.test.ts}`; output `mobile/web/app.html`.

**Interfaces:**
- Consumes: Task 1; `lineReadings`, `normalizeDigitsForTokenizer`, `romanizeLines`, `applyExceptions`, `renderReadings`, `readLine`.
- Produces:

```ts
interface Bridge { state(): string; playPause(): void; next(): void; previous(): void;
                   seekTo(ms: number): void; openAccessSettings(): void; copy(text: string): void }
type State = { access: boolean; track: null | { title: string; artist: string; album: string; durationMs: number; uri: string | null };
               positionMs: number; playing: boolean };
runsFor(text: string, tokenizer: Tokenizer, romaji: string | undefined, store: ExceptionStore, songId: string | undefined, line: number): KanjiRun[];
```

- [ ] `runsFor` 시험(실제 사전) → 실패 → 구현 → 통과
- [ ] 화면 구현: 안내(권한 없음, 재생 없음, 찾는 중, 없음, 오류+다시 시도), 현재 줄 강조와 가운데 스크롤, 손 스크롤 뒤 4초 멈춤, 줄을 눌러 이동, ⏮⏯⏭, 「가사 선택」(후보 목록, 싱크 ±0.1초, 곡 ID)
- [ ] `bun run build`; 가짜 다리를 넣은 Chromium에서 휴대폰 크기로 확인하고 스크린샷을 본다. 실제 LRCLIB으로 한 곡 확인. 커밋

### Task 3: 앱 껍데기와 배포

**Files:** Create `.../lyrics/{LyricsActivity.kt, web/Bridge.kt, web/AppPage.kt}`, tests `web/{AppPageTest.kt, BridgeTest.kt}`; Delete `.../probe/`; Modify `AndroidManifest.xml`(INTERNET, 앱 이름 `후리가나 가사`), `app/build.gradle.kts`(사전과 `app.html`을 assets로, versionCode 2), `.github/workflows/android.yml`(Bun 설치·시험·빌드 뒤 Gradle, 태그 `app-N`, 파일 `lyrics.apk`), `mobile/README.md`.

**Interfaces (Produces):**

```kotlin
const val BRIDGE_VERSION = 1
fun usable(html: String): Boolean        // bridge meta가 있고 BRIDGE_VERSION 이하
fun stateJson(access: Boolean, track: Track?, playback: Playback?, nowMs: Long): String
```

- [ ] 시험 작성 → 실패 → 구현 → `./gradlew testDebugUnitTest assembleDebug` 통과
- [ ] 가짜 Android에서 실행 확인(커밋하지 않음), APK의 assets와 권한 확인
- [ ] 커밋, push, Actions 성공과 Release 확인
