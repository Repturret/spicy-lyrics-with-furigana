# 후리가나 가사 (안드로이드)

휴대폰의 Spotify에서 재생 중인 곡의 가사를 전체 화면으로 따라갑니다. 일본곡에는 후리가나가 붙고, 줄마다 번역이 붙습니다. 설계는 [DESIGN.md](DESIGN.md)에 있습니다.

## 설치

1. 시험 앱(「가사 시험」)이나 버전 0.2까지의 「후리가나 가사」가 있으면 먼저 삭제합니다. 서명이 달라 덮어쓸 수 없습니다. 삭제하면 설정, API 키, 읽기 예외가 지워지므로, 먼저 「읽기 예외 목록」의 「내보내기 (복사)」로 예외를 보관합니다.
2. 휴대폰 브라우저에서 [Releases](https://github.com/Repturret/spicy-lyrics-with-furigana/releases)를 열고, 가장 최근 「후리가나 가사」의 `lyrics.apk`를 내려받아 설치합니다.
3. 앱을 열고 「알림 접근 설정 열기」를 눌러 「후리가나 가사」를 켭니다. 알림 접근은 Spotify의 재생 정보를 읽는 데 필요하며, 알림 내용은 읽지 않습니다.
4. 스위치가 눌리지 않으면 한 번 눌러 본 다음, 설정 → 애플리케이션 → 후리가나 가사 → 오른쪽 위 ⋮ → "제한된 설정 허용"을 켜고 3번을 다시 합니다.

## 쓰기

- Spotify에서 곡을 틀고 앱을 열면 가사를 찾아 현재 줄을 따라갑니다.
- Spotify가 꺼져 있을 때 재생 버튼을 누르면 마지막에 듣던 곡을 이어 재생합니다. Spotify가 반응하지 않으면 몇 초 뒤 Spotify를 엽니다.
- 앱을 켠 채 전원 버튼으로 화면을 껐다 켜면 잠금 해제 없이 가사가 보입니다(Android 8.1 이상). 잠금 상태에서는 「설정」과 읽기 수정을 쓸 수 없고, 곡이 멈춰 있으면 화면이 평소처럼 꺼집니다. 「설정」에서 끌 수 있습니다.
- 잠금 화면에서 뒤로 가기나 홈으로 닫은 뒤에도 다시 보이게 하려면, 「설정」의 「닫아도 다시 보이게 허용」을 눌러 「다른 앱 위에 표시」를 허용합니다. 다른 앱 위에 그리지는 않고, 백그라운드에서 화면을 다시 여는 데만 씁니다. 잠금을 풀었거나, 잠그기 전에 다른 앱을 쓰고 있었거나, Spotify가 완전히 꺼졌으면 다시 열지 않습니다.
- 「설정」의 「화면 테마」에서 다크 모드와 라이트 모드를 고릅니다.
- 곡 제목 왼쪽에 앨범 커버가 작게 나옵니다(버전 0.5부터). Spotify가 재생 정보에 넣어 주는 그림이며, 따로 내려받지 않습니다.
- 단어 시간이 있는 곡은 현재 줄이 부르는 위치까지 글자와 후리가나가 차례로 채워집니다. 단어 시간이 있는 줄은 그 시간을 따릅니다. 「가사 선택」 목록의 「단어」 표시가 단어 시간이 있는 가사인데, 일본곡은 그런 가사도 일부 줄에만 시간이 있는 경우가 많습니다. 나머지 줄은 줄 시작부터 다음 줄까지를 고르게 채우는 추정이라, 노래와 정확히 맞지는 않습니다. 단어 시간이 하나도 없는 곡은 줄 전체가 강조됩니다.
- 줄을 누르면 그 위치로 이동합니다. 아래 버튼으로 이전 곡, 재생/일시정지, 다음 곡을 조작하고, 양 끝의 「후리가나」와 「번역」으로 표시를 켜고 끕니다. 타임 바를 끌면 재생 위치가 옮겨 갑니다. 현재 가사가 놓이는 높이는 「설정」의 슬라이더로 정합니다.
- 「가사 선택」에서 다른 가사를 고르거나 싱크를 0.1초씩 맞춥니다. 곡별로 기억합니다.
- 번역이나 AI 읽기가 이상한 곡은 「설정」의 「지금 곡 캐시만 지우기」를 누르면 그 곡만 다시 받습니다. 지금 고른 번역 엔진과 언어로 저장한 것을 지웁니다.
- 「설정」에서 후리가나와 번역을 켜고 끄고, 번역 언어와 엔진을 고릅니다. OpenAI, Anthropic, Gemini는 직접 넣은 API 키를 쓰며 2차 교정, AI 후리가나 보정, 추가 지침을 쓸 수 있습니다. 키가 없으면 Google 번역입니다.

## 읽기 예외

- 후리가나가 붙은 단어를 길게 누르면 읽기를 고칩니다. 그 줄에서 누른 곳에 가장 가까운 단어가 잡힙니다. "이 곡 한정", "이 부분 한정"을 고를 수 있습니다.
- 「설정」의 「읽기 예외 목록」에서 켜고 끄기, 추가, 수정, 삭제와 실행 취소를 합니다. 실행 취소는 앱을 닫기 전까지만 됩니다.
- PC에서 가져오기: PC 확장의 읽기 예외에서 「내보내기 (복사)」를 누르고, 그 내용을 휴대폰으로 보내 「붙여넣어 가져오기」에 붙여넣거나 파일로 저장해 「파일에서 가져오기」로 엽니다. 휴대폰의 「내보내기 (복사)」도 같은 형식입니다.
- "이 부분 한정"은 휴대폰의 가사 줄 나눔이 PC와 다르면 적용되지 않습니다.

## 업데이트

화면 부분은 앱을 켤 때 최신 것을 받으므로, 앱을 완전히 닫았다가 다시 열면 됩니다. 앱 껍데기가 바뀌면 새 APK를 내려받아 덮어 설치합니다. 설정과 읽기 예외는 남습니다.

## 서명 키 등록 (저장소 주인, 한 번만)

덮어 설치하려면 APK가 늘 같은 키로 서명돼야 합니다. 키를 등록하기 전에는 새 APK가 Releases에 올라가지 않습니다.

1. Windows PowerShell에 아래를 붙여넣고 실행합니다. 문서 폴더에 키 파일 `lyrics-signing.p12`가 생기고, 비밀번호가 화면에 나오며, 키 내용이 클립보드에 복사됩니다.

```powershell
$password = [guid]::NewGuid().ToString("N")
$cert = New-SelfSignedCertificate -Type Custom -Subject "CN=Furigana Lyrics" -KeyUsage DigitalSignature -KeyAlgorithm RSA -KeyLength 2048 -KeyExportPolicy Exportable -CertStoreLocation Cert:\CurrentUser\My -NotAfter (Get-Date).AddYears(40)
$file = Join-Path ([Environment]::GetFolderPath("MyDocuments")) "lyrics-signing.p12"
Export-PfxCertificate -Cert $cert -FilePath $file -Password (ConvertTo-SecureString $password -AsPlainText -Force) | Out-Null
Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)"
[Convert]::ToBase64String([IO.File]::ReadAllBytes($file)) | Set-Clipboard
"SIGNING_PASSWORD: $password"
```

2. 저장소의 [Actions 비밀 값](https://github.com/Repturret/spicy-lyrics-with-furigana/settings/secrets/actions)에서 「New repository secret」을 두 번 눌러 만듭니다.
   - 이름 `SIGNING_KEY`, 값은 클립보드 내용을 붙여넣기
   - 이름 `SIGNING_PASSWORD`, 값은 화면에 나온 비밀번호
3. [Android app 작업](https://github.com/Repturret/spicy-lyrics-with-furigana/actions/workflows/android.yml)에서 「Run workflow」를 누릅니다. 몇 분 뒤 Releases에 새 APK가 올라옵니다.

키 파일과 비밀번호는 따로 보관하고 저장소에 올리지 않습니다. 잃어버리면 새 키를 등록하고 앱을 한 번 삭제한 뒤 설치해야 합니다.

## 개인 정보

- 곡 제목과 가수는 가사를 찾기 위해 LRCLIB에 보냅니다.
- 일본곡의 가사는 읽기를 확인하기 위해 Google 번역에 보냅니다.
- 번역을 켜면 가사를 Google 번역에 보내고, 다른 엔진을 고르면 그 서비스에도 보냅니다. API 키는 앱 저장소에만 두며 암호화하지 않습니다.
- 앱을 켤 때 GitHub에서 최신 화면 파일을 받습니다.

## 직접 빌드

Bun, JDK 21, Android SDK(platform 36, build-tools 36.0.0)가 필요합니다.

후리가나와 번역 코드는 [PC 확장 저장소](https://github.com/Repturret/lyrics-furigana)의 것을 서브모듈 `lyrics-furigana/`로 가져다 씁니다. 그 코드를 고칠 때는 그 저장소에 커밋한 뒤 여기서 서브모듈을 새 커밋으로 옮깁니다.

```
git submodule update --init
cd mobile/web
(cd ../../lyrics-furigana && bun install)
bun install && bun test src && bun run build
cd ../android
./gradlew testDebugUnitTest assembleDebug
```
