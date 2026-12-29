/** Interface text the shared table does not cover, keyed by the English wording. */
export const KO_EXTRA: Record<string, string> = {
  // Tooltips
  "Hide Lyrics": "가사 숨기기",
  "Show Lyrics": "가사 보기",
  "Expand Lyrics": "가사 펼치기",
  "Exit Expanded": "펼치기 끝내기",
  "Open Spicy Lyrics": "Spicy Lyrics 열기",
  "Scroll to the current line": "현재 줄로 이동",

  // Tabs and groups
  "TTML Reviewer": "TTML 검수",
  "Got a Bug?": "버그가 있나요?",
  "Album Artwork": "앨범 아트워크",
  Player: "플레이어",
  "TTML Reviewer is on": "TTML 검수 모드 켜짐",
  "No results for “": "검색 결과 없음: “",

  // Lyrics
  "Lyrics Size": "가사 크기",
  "Makes the lyrics bigger or smaller in every view, including romanization and background vocals. 100% is each view's usual size.":
    "로마자 표기와 백그라운드 보컬을 포함해 모든 화면의 가사를 키우거나 줄입니다. 100%가 각 화면의 기본 크기입니다.",
  "Renderer Visual Style": "가사 표시 스타일",
  'Visual design of rendered lyrics. "Spring" is the default Spicy Lyrics renderer you know.':
    "가사를 그리는 디자인입니다. 「Spring」이 익숙한 기본 Spicy Lyrics 스타일입니다.",
  "Spring (Default)": "Spring (기본)",
  "Fade Away Previous Lines": "지난 줄 흐리게 사라지기",
  "Show a word sung in syllables as one word. Steadily Sung keeps only words with no gap and an even pace between parts; Held Words only those long enough to light up letter by letter.":
    "음절로 나뉘어 불리는 단어를 한 단어로 보여 줍니다. 「고르게 부른 단어」는 끊김 없이 고른 속도인 단어만, 「길게 끄는 단어」는 글자별로 빛날 만큼 긴 단어만 합칩니다.",
  Off: "끔",
  "All Words": "모든 단어",
  "Steadily Sung": "고르게 부른 단어",
  "Held Words": "길게 끄는 단어",
  "Keep Syllable Pace": "음절 속도 유지",
  "A joined word that lights up letter by letter follows each syllable's timing, slow on a long syllable and quick on a short one.":
    "합쳐진 단어가 글자별로 빛날 때 각 음절의 타이밍을 따릅니다. 긴 음절은 느리게, 짧은 음절은 빠르게 빛납니다.",
  "Pick a Join Split Words mode to change this.": "바꾸려면 「나뉜 단어 합치기」 방식을 고르세요.",
  Romanization: "로마자 표기",
  "With romanization on, show it in place of the original lyrics, or as a smaller row under each line.":
    "로마자 표기를 켰을 때 원문 자리에 보여 줄지, 각 줄 아래에 작게 보여 줄지 정합니다.",
  "Replace the line": "원문 대신 표시",
  "Under each line": "줄 아래에 표시",
  "Pinned Credits": "크레디트 고정",
  "Keep the credits at the bottom of the lyrics while they scroll. No Writers pins the lyrics source and community line, Full pins the songwriters too.":
    "가사가 스크롤되는 동안 크레디트를 아래에 고정합니다. 「작곡가 제외」는 가사 출처와 커뮤니티 줄만, 「전체」는 작곡가까지 고정합니다.",
  "No Writers": "작곡가 제외",
  Full: "전체",

  // Playback
  "Shift the lyrics in time. Negative shows them earlier, positive later. A song's own offset adds to the one for all songs.":
    "가사를 시간상으로 옮깁니다. 음수는 더 일찍, 양수는 더 늦게 보여 줍니다. 곡별 오프셋은 전체 곡 오프셋에 더해집니다.",
  "Offset applies to": "오프셋 적용 대상",
  "All songs": "모든 곡",
  "This song": "이 곡",
  "{label}, this song": "{label}, 이 곡",
  "“{title}” also has {offset} ms of its own.": "“{title}”에는 곡별 오프셋 {offset}ms도 적용됩니다.",
  "Bloom scrolls the lyrics its own way.": "Bloom 스타일은 자체 방식으로 가사를 스크롤합니다.",
  "With Bloom, Popup Lyrics and the Now Playing card always start the scroll early, by as long as the scroll takes.":
    "Bloom 스타일에서는 팝업 가사와 지금 재생 중 카드가 스크롤에 걸리는 시간만큼 항상 미리 스크롤합니다.",
  "Auto-scroll Unsynced Lyrics": "싱크 없는 가사 자동 스크롤",
  "Scroll lyrics without timing through the song. Basic skips quiet parts. Advanced follows the singing, falling back to Basic for songs Spotify has no voice data for. Either can drift on some songs.":
    "타이밍 정보가 없는 가사를 곡에 맞춰 스크롤합니다. 「기본」은 조용한 구간을 건너뛰고, 「고급」은 노래를 따라가되 Spotify에 음성 데이터가 없는 곡은 「기본」으로 동작합니다. 곡에 따라 어긋날 수 있습니다.",
  Basic: "기본",
  Advanced: "고급",
  "Scroll to active button": "현재 줄로 가는 버튼",
  "Show an arrow when the line being sung is scrolled out of view. In Cinema View and fullscreen it joins the Lyrics / Queue switch.":
    "부르는 줄이 화면 밖으로 스크롤되면 화살표를 보여 줍니다. 시네마 뷰와 전체 화면에서는 가사/대기열 전환 버튼에 합쳐집니다.",

  // Interface
  "Release Year": "발매 연도",
  "Show the song's release year in the NowBar, before or after the artists.":
    "NowBar에서 아티스트 앞이나 뒤에 곡의 발매 연도를 보여 줍니다.",
  Left: "왼쪽",
  Right: "오른쪽",
  "Show Queue When a Song Has No Lyrics": "가사 없는 곡에서는 대기열 보기",
  "In Fullscreen and Cinema View, open the queue in place of the lyrics. It closes again on the next song with lyrics.":
    "전체 화면과 시네마 뷰에서 가사 자리에 대기열을 엽니다. 가사가 있는 다음 곡에서 다시 닫힙니다.",
  "Motion Artwork": "모션 아트워크",
  "Play the album's animated cover over the still one in the NowBar, for albums that have one.":
    "움직이는 커버가 있는 앨범은 NowBar의 정지 커버 위에 재생합니다.",
  "Motion Artwork Background": "모션 아트워크 배경",
  "While the motion artwork plays on the cover, draw the background from it. Off keeps the still cover in the background.":
    "커버에서 모션 아트워크가 재생되는 동안 배경도 그것으로 그립니다. 끄면 배경에는 정지 커버를 씁니다.",
  "Motion Artwork or Canvas": "모션 아트워크와 캔버스 중 선택",
  "Which one plays when a song has both. Motion Artwork plays on the cover, or on the stage if it's allowed there below.":
    "곡에 둘 다 있을 때 무엇을 재생할지 정합니다. 모션 아트워크는 커버에서 재생되고, 아래에서 허용하면 스테이지에서 재생됩니다.",
  Motion: "모션",
  Canvas: "캔버스",
  "Motion Artwork on Canvas Stage": "캔버스 스테이지에 모션 아트워크",
  "Let motion artwork fill the Canvas Stage, cropped to fit since it's square. Off keeps it on the cover in the NowBar.":
    "모션 아트워크가 캔버스 스테이지를 채우게 합니다. 정사각형이라 잘려서 맞춰집니다. 끄면 NowBar의 커버에만 둡니다.",

  // TTML reviewer
  "TTML Reviewer Mode": "TTML 검수 모드",
  "Saves your settings and strips Spicy Lyrics back to basics. Turn it off to get them back exactly as they were.":
    "설정을 저장해 두고 Spicy Lyrics를 기본 상태로 되돌립니다. 끄면 원래 설정이 그대로 돌아옵니다.",
  "Review a sync as it really is, without your setup getting in the way. Everyone in this mode gets the same timing and lyric effects.":
    "내 설정의 영향 없이 싱크를 있는 그대로 검수합니다. 이 모드에서는 모두 같은 타이밍과 가사 효과를 봅니다.",
  "What it sets": "적용되는 설정",
  "Per-song Offsets": "곡별 오프셋",
  Ignored: "무시",
  "Other experiments": "다른 실험 기능",
  Default: "기본값",

  // Bug report
  "Copy your setup and post it in #extension-bugs on our Discord, with what went wrong. It tells us what we'd otherwise have to ask.":
    "설정 정보를 복사해 Discord의 #extension-bugs에 문제 설명과 함께 올려 주세요. 다시 물어볼 일이 줄어듭니다.",
  "You're on": "현재 버전:",
  ", and": ", 최신 버전:",
  "is out. Update first: it may already be fixed.": "— 먼저 업데이트하세요. 이미 고쳐졌을 수 있습니다.",
  "Copy & open Discord": "복사하고 Discord 열기",
  "Copy only": "복사만",
  Copy: "복사",
  Copied: "복사됨",
  "Couldn't copy": "복사 실패",
  "No account details, user IDs or tokens are included.": "계정 정보, 사용자 ID, 토큰은 포함되지 않습니다.",
  "Not in the server yet?": "아직 서버에 없나요?",
  "Join here": "참가하기",
  "What gets copied": "복사되는 내용",
  "Copy Bug Report": "버그 리포트 복사",
  "Copies your setup to paste in #extension-bugs on our Discord.":
    "Discord의 #extension-bugs에 붙여넣을 설정 정보를 복사합니다.",

  // About
  Legal: "법적 고지",
  "Couldn't load the documents.": "문서를 불러오지 못했습니다.",
  "Try again": "다시 시도",

  // Experiments
  "Music-Reactive Background": "음악에 반응하는 배경",
  "The Dynamic (Kawarp) background follows the song as it plays: it flows faster and swells slightly through loud parts, and slows through quiet ones. On the lyrics page, in Cinema View and in fullscreen it's also less blurred, so the movement shows. Disable to bring back the steadier, more blurred flow that only loosely follows the tempo.":
    "다이나믹 (Kawarp) 배경이 곡을 따라 움직입니다. 소리가 큰 구간에서는 더 빨리 흐르며 살짝 부풀고, 조용한 구간에서는 느려집니다. 가사 페이지, 시네마 뷰, 전체 화면에서는 움직임이 보이도록 흐림도 줄입니다. 끄면 템포만 대략 따르는 더 흐리고 차분한 흐름으로 돌아갑니다.",
  "Larger Cinema View Lyrics (Bloom style only)": "시네마 뷰 가사 크게 (Bloom 전용)",
  "In Cinema View and fullscreen, Bloom lyrics grow with the screen instead of stopping at their usual size, so they read well from a distance on a big display. Small windows, the popup and compact mode keep the usual size. Disable to keep the usual size everywhere.":
    "시네마 뷰와 전체 화면에서 Bloom 가사가 기본 크기에서 멈추지 않고 화면에 맞춰 커져서, 큰 화면에서 멀리서도 잘 읽힙니다. 작은 창, 팝업, 컴팩트 모드는 기본 크기를 유지합니다. 끄면 어디서나 기본 크기를 씁니다.",
  "Increased Line Spacing (Spring style only)": "줄 간격 넓히기 (Spring 전용)",
  "With the Spring renderer style, lyrics lines sit further apart, spaced by the text size like Bloom (a little tighter) instead of by a sliver of the window width. Disable to bring back Spring's tighter spacing.":
    "Spring 스타일에서 가사 줄 사이를 창 너비의 일부가 아니라 글자 크기에 맞춰 Bloom처럼(조금 더 좁게) 벌립니다. 끄면 Spring의 좁은 간격으로 돌아갑니다.",
  "Background vocal lines stay tucked away under their line until it's sung, then slide out from beneath it while the lines below make room, and tuck back in once both are done. Only applies with the Bloom renderer style. Disable to keep every background vocal line on screen at all times.":
    "백그라운드 보컬 줄은 본 줄이 불릴 때까지 그 아래에 숨어 있다가, 불리면 아래 줄들이 자리를 내주는 동안 밑에서 미끄러져 나오고, 둘 다 끝나면 다시 들어갑니다. Bloom 스타일에서만 적용됩니다. 끄면 모든 백그라운드 보컬 줄이 항상 화면에 보입니다.",
  "With Fade Away Previous Lines on, a line that ends while one above it is still being sung (overlapping lines, background vocals) stays on screen, dimmed, instead of fading out early. Disable to fade every sung line out as soon as it ends.":
    "「지난 줄 흐리게 사라지기」가 켜져 있을 때, 위 줄이 아직 불리는 동안 끝난 줄(겹치는 줄, 백그라운드 보컬)을 일찍 사라지게 하지 않고 흐리게 남깁니다. 끄면 모든 부른 줄이 끝나는 즉시 사라집니다.",
  "Portrait Fullscreen Layout": "세로 화면 전체 화면 배치",
  "In compact fullscreen on a window taller than it is wide, the lyrics use nearly the full width, the cover header sits as far from the top as the lyrics are from the sides, the song title and artist sit beside the cover, level with its bottom edge, and are sized to the lyrics, and the cover grows on hover without covering them. Disable to bring back the regular compact layout.":
    "세로로 긴 창의 컴팩트 전체 화면에서 가사가 거의 전체 너비를 씁니다. 커버 헤더는 가사와 옆 가장자리 사이만큼 위에서 떨어지고, 곡 제목과 아티스트는 커버 옆 아래쪽에 가사 크기에 맞춰 놓이며, 마우스를 올려 커버가 커져도 가리지 않습니다. 끄면 일반 컴팩트 배치로 돌아갑니다.",
  "Romaji as Written": "표기 그대로의 로마자",
  "Japanese romaji is spelled the way romanized lyrics usually are: long vowels as written (kyou, toukyou, koohii), particles as said (wa, e, wo), endings kept on their word (yonde ita), gaps between words even where the syllables are joined, and a capital at the start of the line. Disable to bring back the previous spelling (kyō, tōkyō, o, one word per token).":
    "일본어 로마자를 보통의 가사 표기처럼 씁니다. 장음은 쓰인 대로(kyou, toukyou, koohii), 조사는 발음대로(wa, e, wo), 어미는 단어에 붙이고(yonde ita), 음절이 이어져 있어도 단어 사이를 띄우며, 줄 첫 글자는 대문자로 씁니다. 끄면 이전 표기(kyō, tōkyō, o)로 돌아갑니다.",
  "Up Next": "다음 곡 안내",
  "In fullscreen and Cinema View, the last 30 seconds of a song show the next one in the queue (cover, title and artist) at the bottom of the lyrics. Disable to never show it.":
    "전체 화면과 시네마 뷰에서 곡의 마지막 30초 동안 가사 아래에 대기열의 다음 곡(커버, 제목, 아티스트)을 보여 줍니다. 끄면 표시하지 않습니다.",
  "Player Below the Cover": "커버 아래에 플레이어",
  "In Cinema View, when no Canvas is showing, the cover moves out toward the screen edge and the player sits under it, always on screen: the title and artist with the like button beside them, then the progress bar with its times, the playback controls and the volume bar. The view buttons line up in a column beside the cover instead of over it. Disable to keep the centered cover and title, with the controls that appear over the cover.":
    "시네마 뷰에서 캔버스가 없을 때 커버가 화면 가장자리 쪽으로 이동하고 그 아래에 플레이어가 항상 표시됩니다. 제목·아티스트와 좋아요 버튼, 진행 바와 시간, 재생 컨트롤, 볼륨 바 순입니다. 화면 버튼은 커버 위가 아니라 옆에 세로로 놓입니다. 끄면 가운데 커버와 제목, 커버 위에 나타나는 컨트롤을 유지합니다.",
  "Grouped View Controls": "화면 버튼 묶기",
  "The view buttons share one frosted capsule instead of each having its own. Buttons that switch something on, like romanization, compact mode or the NowBar, fill in white with their icon cut out while it is on. The button back to the current line becomes a matching frosted circle in the bottom corner. Disable to bring back the separate frosted buttons that change their icon instead, and the round button at the lyrics' edge.":
    "화면 버튼들을 각각이 아닌 하나의 반투명 캡슐에 묶습니다. 로마자 표기, 컴팩트 모드, NowBar처럼 켜고 끄는 버튼은 켜져 있으면 흰색으로 채워집니다. 현재 줄로 가는 버튼은 아래 모서리의 반투명 원이 됩니다. 끄면 아이콘이 바뀌는 개별 버튼과 가사 가장자리의 둥근 버튼으로 돌아갑니다.",
  "Load Stats": "로딩 통계",
  "A small line under the credits says how fast the lyrics loaded and which server answered. Clicking it opens the details: each step of the request, the server, the size and where the lyrics came from. Disable to hide the line.":
    "크레디트 아래에 가사를 얼마나 빨리 불러왔고 어느 서버가 응답했는지 한 줄로 보여 줍니다. 누르면 요청 단계, 서버, 크기, 가사 출처가 열립니다. 끄면 이 줄을 숨깁니다.",
};
