# 시험 앱 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 실제 휴대폰에서 Spotify의 곡 정보, 재생 위치, 곡 ID, 재생 조작이 되는지 확인하는 작은 안드로이드 앱을 만들어 내려받을 수 있게 한다.

**Architecture:** 알림 리스너 권한으로 `com.spotify.music`의 미디어 세션만 읽는 화면 하나짜리 Kotlin 앱. 계산과 문자열 만들기는 안드로이드에 의존하지 않는 함수로 두어 JVM에서 시험한다. APK는 여기서 한 번 빌드해 확인한 뒤 GitHub Actions가 만들어 Releases에 올린다.

**Tech Stack:** Kotlin 2.2.21, Android Gradle Plugin 8.13.2, Gradle 8.14.9 (wrapper), JDK 21 (JVM target 17), compileSdk/targetSdk 36, build-tools 36.0.0, minSdk 26, JUnit 4.13.2. AndroidX와 Compose는 쓰지 않는다.

**Spec:** `mobile/DESIGN.md` (진행 순서 1단계). 2~5단계는 휴대폰 확인 결과를 반영해 따로 계획한다.

## Global Constraints

- applicationId와 패키지: `io.github.repturret.lyrics`. 앱 이름: `가사 시험`.
- 화면 문구는 한국어.
- 읽는 대상은 패키지 `com.spotify.music`의 세션뿐이다.
- 네트워크 권한을 선언하지 않는다.
- 서명 키를 저장소에 올리지 않는다. 시험 앱은 디버그 서명이다 (새 시험 APK는 기존 것을 지우고 설치한다).
- 주석, 커밋 메시지, 문서는 코드가 무엇을 왜 하는지만 쓴다 (`CLAUDE.md`).
- Android SDK는 저장소 밖에 설치하고 `local.properties`는 커밋하지 않는다.

## Review Focus

- 알림 접근 권한이 없거나 도중에 꺼짐: 죽지 않고 켜는 방법을 보여 준다 (Task 2).
- Spotify가 꺼져 있다가 나중에 켜짐: 앱을 다시 열지 않아도 곡이 나타난다 (Task 2, 휴대폰 확인).
- 다른 재생 앱이 함께 켜져 있음: Spotify만 읽는다 (Task 2).
- 광고처럼 곡이 아닌 항목: 곡 ID를 `없음`으로 둔다 (Task 1).
- 위치를 알 수 없음(-1)이거나 갱신 시각이 없음: 음수나 튀는 값을 보이지 않는다 (Task 1).

---

### Task 1: 프로젝트와 재생 위치 계산

**Files:**
- Create: `mobile/android/{settings.gradle.kts, build.gradle.kts, gradle.properties, .gitignore}`, wrapper (`gradle wrapper --gradle-version 8.14.9`)
- Create: `mobile/android/app/build.gradle.kts`, `app/src/main/AndroidManifest.xml`
- Create: `app/src/main/java/io/github/repturret/lyrics/playback/Playback.kt`
- Test: `app/src/test/java/io/github/repturret/lyrics/playback/PlaybackTest.kt`

(이하 `app/` 경로는 모두 `mobile/android/` 아래이다.)

**Interfaces (Produces):**

```kotlin
data class Track(val title: String, val artist: String, val album: String, val durationMs: Long, val mediaId: String?, val mediaUri: String?)
data class Playback(val positionMs: Long, val updatedAtMs: Long, val speed: Float, val playing: Boolean)
fun positionAt(playback: Playback, nowMs: Long, durationMs: Long): Long  // nowMs, updatedAtMs: SystemClock.elapsedRealtime 기준
fun songUri(track: Track): String?   // mediaId, mediaUri 순서로 spotify:track:<영숫자 22자>
fun formatTime(ms: Long): String     // 65_300 -> "1:05.3"
```

- [ ] **Step 1: SDK 준비** — `$HOME/android-sdk`에 `https://dl.google.com/android/repository/commandlinetools-linux-17093898_latest.zip`을 풀고 `sdkmanager --licenses`, `platforms;android-36`, `build-tools;36.0.0`, `platform-tools` 설치. 확인: `sdkmanager --list_installed`에 셋이 보인다.
- [ ] **Step 2: Gradle 프로젝트 작성** (Tech Stack의 버전 그대로)
- [ ] **Step 3: 실패하는 시험 작성** (`PlaybackTest`)

```kotlin
@Test fun pausedStaysPut() = assertEquals(10_000L, positionAt(Playback(10_000, 1_000, 1f, false), 9_000, 60_000))
@Test fun playingAdvances() = assertEquals(12_500L, positionAt(Playback(10_000, 1_000, 1f, true), 3_500, 60_000))
@Test fun speedScales() = assertEquals(12_000L, positionAt(Playback(10_000, 1_000, 2f, true), 2_000, 60_000))
@Test fun neverPastEnd() = assertEquals(11_000L, positionAt(Playback(10_000, 1_000, 1f, true), 3_500, 11_000))
@Test fun unknownDurationIsNotClamped() = assertEquals(12_500L, positionAt(Playback(10_000, 1_000, 1f, true), 3_500, 0))
@Test fun noUpdateTimeDoesNotJump() = assertEquals(10_000L, positionAt(Playback(10_000, 0, 1f, true), 3_500, 60_000))
@Test fun unknownPositionIsZero() = assertEquals(0L, positionAt(Playback(-1, 1_000, 1f, false), 2_000, 60_000))
@Test fun uriFromEitherField() {
    val uri = "spotify:track:4uLU6hMCjMI75M1A2tKUQC"
    assertEquals(uri, songUri(Track("t", "a", "b", 1, uri, null)))
    assertEquals(uri, songUri(Track("t", "a", "b", 1, "abc", uri)))
    assertNull(songUri(Track("t", "a", "b", 1, null, null)))
    assertNull(songUri(Track("t", "a", "b", 1, "spotify:ad:4uLU6hMCjMI75M1A2tKUQC", null)))
}
@Test fun timeText() { assertEquals("1:05.3", formatTime(65_300)); assertEquals("0:00.0", formatTime(0)) }
```

- [ ] **Step 4:** `./gradlew testDebugUnitTest` → 실패(함수 없음) 확인
- [ ] **Step 5: `Playback.kt` 구현**
- [ ] **Step 6:** `./gradlew testDebugUnitTest` → `BUILD SUCCESSFUL`
- [ ] **Step 7: 커밋** `feat(mobile): playback position from a media session`

### Task 2: 시험 화면

**Files:**
- Create: `app/src/main/java/io/github/repturret/lyrics/playback/{SpotifySession.kt, ListenerService.kt, Access.kt}`
- Create: `app/src/main/java/io/github/repturret/lyrics/probe/{ProbeActivity.kt, Report.kt}`
- Modify: `app/src/main/AndroidManifest.xml` (launcher activity, `BIND_NOTIFICATION_LISTENER_SERVICE` 서비스)
- Test: `app/src/test/java/io/github/repturret/lyrics/probe/ReportTest.kt`, `.../playback/AccessTest.kt`

**Interfaces:**
- Consumes: Task 1 전부.
- Produces:

```kotlin
fun isListenerEnabled(enabledListeners: String?, packageName: String): Boolean  // "패키지/클래스:..." 목록
class SpotifySession(context: Context, onChange: () -> Unit) {
    fun start(); fun stop()                 // 여러 번 불러도 콜백이 겹치지 않는다
    fun track(): Track?; fun playback(): Playback?
    fun playPause(); fun next(); fun previous(); fun seekTo(ms: Long)
}
fun report(track: Track?, playback: Playback?, nowMs: Long, device: String): String
```

- [ ] **Step 1: 실패하는 시험 작성**

```kotlin
// AccessTest
@Test fun listenerAccess() {
    val id = "io.github.repturret.lyrics"
    assertFalse(isListenerEnabled(null, id))
    assertTrue(isListenerEnabled("a.b/c.D:$id/$id.playback.ListenerService", id))
    assertFalse(isListenerEnabled("${id}fake/x.Y", id))
}
// ReportTest
@Test fun reportsSongAndPosition() {
    val text = report(Track("曲", "歌手", "盤", 200_000, null, null), Playback(10_000, 1_000, 1f, true), 3_500, "Pixel 9, Android 16")
    listOf("곡: 曲", "가수: 歌手", "앨범: 盤", "길이: 3:20.0", "곡 ID: 없음", "계산한 위치: 0:12.5", "마지막 갱신 후: 0:02.5", "상태: 재생", "속도: 1.0", "기기: Pixel 9, Android 16")
        .forEach { assertTrue(it, text.contains(it)) }
}
@Test fun reportsNothingPlaying() = assertTrue(report(null, null, 0, "x").contains("재생 중인 곡 없음"))
```

`mediaId`, `mediaUri`의 원래 값도 `mediaId:`, `mediaUri:` 줄로 넣는다.

- [ ] **Step 2:** `./gradlew testDebugUnitTest` → 실패 확인
- [ ] **Step 3: 구현**
  - `SpotifySession`: `MediaSessionManager.getActiveSessions(ComponentName(context, ListenerService::class.java))`에서 Spotify를 고르고, `OnActiveSessionsChangedListener`와 `MediaController.Callback`으로 따라간다. `SecurityException`은 "세션 없음"으로 처리한다. 메타데이터 키: `TITLE`, `ARTIST`, `ALBUM`, `DURATION`, `MEDIA_ID`, `MEDIA_URI`.
  - `ProbeActivity`: 코드로 만든 화면. 큰 글씨의 계산 위치(0.1초마다), `report` 전문, 버튼 「⏮」「⏯」「⏭」「1:00으로 이동」「결과 복사」. 권한이 없으면 대신 안내문과 「알림 접근 설정 열기」(`Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS`), 그리고 "스위치가 눌리지 않으면: 설정 → 앱 → 가사 시험 → 오른쪽 위 ⋮ → 제한된 설정 허용". `onResume`에서 권한을 다시 확인해 시작하고 `onPause`에서 멈춘다. 화면 켜짐 유지.
- [ ] **Step 4:** `./gradlew testDebugUnitTest assembleDebug` → `BUILD SUCCESSFUL`, `app/build/outputs/apk/debug/app-debug.apk` 생성. `$HOME/android-sdk/build-tools/36.0.0/aapt2 dump badging`에 패키지 `io.github.repturret.lyrics`, `uses-permission`에 `INTERNET` 없음.
- [ ] **Step 5: 커밋** `feat(mobile): test screen for Spotify playback on a phone`

### Task 3: 배포와 설치 안내

**Files:**
- Create: `.github/workflows/android.yml`, `mobile/README.md`

- [ ] **Step 1: 워크플로** — 실행: `workflow_dispatch`, 그리고 `main`에 `mobile/android/**` 또는 이 파일이 바뀐 push. 권한 `contents: write`. `actions/checkout@v4`, `actions/setup-java@v4`(temurin 21), `mobile/android`에서 `./gradlew testDebugUnitTest assembleDebug`, APK를 `lyrics-probe.apk`로 복사해 `gh release create probe-${{ github.run_number }} --prerelease`로 올린다.
- [ ] **Step 2: `mobile/README.md`** — 내려받기(Releases의 최신 `probe-*`), 설치, 권한 켜기, 확인할 다섯 가지:
  1. 곡 제목과 가수가 맞는가
  2. Spotify 진행 막대와 앱의 위치 차이가 1초 이내인가 (재생 중, 일시정지, 막대를 끌어 옮긴 뒤, 한 곡을 끝까지 들은 뒤)
  3. 곡 ID가 `spotify:track:…`으로 나오는가
  4. ⏮ ⏯ ⏭ 「1:00으로 이동」이 Spotify를 조작하는가
  5. Spotify를 나중에 켜도, 앱을 닫았다 다시 열어도 맞는가
  그리고 「결과 복사」를 눌러 붙여 보내 달라고 적는다.
- [ ] **Step 3: 커밋** `ci(mobile): build and release the test app`, push
- [ ] **Step 4:** `gh api repos/Repturret/spicy-lyrics-with-furigana/actions/runs?per_page=1`로 실행이 `success`인지, Releases에 APK가 있는지 확인. 실행이 생기지 않으면 저장소 Actions 탭에서 워크플로를 켜 달라고 요청한다.
