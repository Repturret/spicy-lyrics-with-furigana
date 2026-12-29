/** Korean interface text, keyed by the English wording. */
export const KO: Record<string, string> = {
  // Panel chrome
  Settings: "설정",
  Results: "검색 결과",
  "Search results": "검색 결과",
  "Search settings": "설정 검색",
  "Search all settings": "모든 설정 검색",
  "Clear search": "검색어 지우기",
  "Settings sections": "설정 분류",
  "Close settings": "설정 닫기",
  "Peek at the lyrics": "가사 미리 보기",
  "Hold to see the lyrics behind the settings": "누르고 있으면 설정 뒤의 가사가 보입니다",
  "Update available": "업데이트 있음",
  "1 setting": "설정 1개",
  "{count} settings": "설정 {count}개",
  "No results for “{query}”": "“{query}” 검색 결과가 없습니다",
  "Check the spelling, or try a shorter word.": "철자를 확인하거나 더 짧은 단어로 검색해 보세요.",
  "Nothing here yet.": "아직 아무것도 없습니다.",
  Reset: "초기화",
  Clear: "지우기",

  // View controls
  "Close Page": "페이지 닫기",
  "Enable Compact Mode": "컴팩트 모드 켜기",
  "Disable Compact Mode": "컴팩트 모드 끄기",
  "Enable Romanization": "로마자 표기 켜기",
  "Disable Romanization": "로마자 표기 끄기",
  NowBar: "NowBar 표시/숨기기",
  Fullscreen: "전체 화면",
  "Cinema View": "시네마 뷰",
  "Swap NowBar Side": "NowBar 좌우 바꾸기",
  "Spicy Lyrics Settings": "Spicy Lyrics 설정",
  "Lyrics Manager": "가사 관리자",

  // Sections
  Lyrics: "가사",
  Background: "배경",
  Playback: "재생",
  Interface: "인터페이스",
  Appearance: "모양",
  Experiments: "실험 기능",
  Advanced: "고급",
  About: "정보",

  // Groups
  Style: "스타일",
  Lines: "줄",
  "Lyrics View": "가사 화면",
  "Now Playing Sidebar": "지금 재생 중 사이드바",
  Timing: "타이밍",
  Scrolling: "스크롤",
  Text: "글자",
  Performance: "성능",
  "Lyrics Cache": "가사 캐시",
  Developer: "개발자",
  "Windows and Buttons": "창과 버튼",

  // Lyrics
  "Simple Lyrics Mode": "간단 가사 모드",
  "Drop the extra visual effects from the lyrics.": "가사의 추가 시각 효과를 없앱니다.",
  "Minimal Lyrics Mode": "최소 가사 모드",
  "Hide lines that have already been sung in Fullscreen and Cinema View.":
    "전체 화면과 시네마 뷰에서 이미 부른 줄을 숨깁니다.",
  "Join Split Words": "나뉜 단어 합치기",
  "Show a word that's sung in syllables as one word, when its parts line up evenly.":
    "음절로 나뉘어 불리는 단어를 각 부분이 고르게 이어질 때 한 단어로 보여 줍니다.",
  "Highlight on Hover": "마우스를 올리면 강조",
  "Show a soft box behind a line when you point at it.":
    "줄에 마우스를 올리면 뒤에 부드러운 상자를 보여 줍니다.",
  "Duet Line Padding": "듀엣 줄 들여쓰기",
  "Indent each singer's lines toward their side, so duets read as two columns.":
    "가수별 줄을 각자의 쪽으로 들여써서 듀엣이 두 열로 보이게 합니다.",
  "Credits Follow the Last Singer": "크레디트를 마지막 가수 쪽에 맞추기",
  "When a song ends on a duet line on the right, show the songwriter and provider lines on the right too.":
    "곡이 오른쪽 듀엣 줄로 끝나면 작곡가와 제공처 줄도 오른쪽에 보여 줍니다.",

  // Background
  "Dynamic (Kawarp)": "다이나믹 (Kawarp)",
  "Artist Image": "아티스트 이미지",
  "Cover Art": "커버 아트",
  "Cover Colors": "커버 색상",
  "None (Transparent)": "없음 (투명)",
  "this background": "이 배경",
  "Dynamic (Kawarp) swirls the cover art in time with the music. Artist Image uses the artist's header photo, or the cover when there isn't one. None (Transparent) leaves the page see-through, so whatever is behind it shows.":
    "다이나믹 (Kawarp)은 음악에 맞춰 커버 아트를 소용돌이치듯 움직입니다. 아티스트 이미지는 아티스트의 헤더 사진을 쓰고, 없으면 커버를 씁니다. 없음 (투명)은 페이지를 투명하게 두어 뒤에 있는 화면이 보입니다.",
  "{label} only plays over Dynamic (Kawarp), so it won't show with {style}.":
    "{label}: 다이나믹 (Kawarp)에서만 재생되어 {style}에서는 표시되지 않습니다.",
  "Image Blur": "이미지 흐림",
  "Softens the Artist Image and Cover Art backgrounds.":
    "아티스트 이미지와 커버 아트 배경을 부드럽게 흐립니다.",
  "Only applies to Artist Image and Cover Art.": "아티스트 이미지와 커버 아트에만 적용됩니다.",
  "Animated Background": "움직이는 배경",
  "Show the Dynamic (Kawarp) background behind the Now Playing sidebar.":
    "지금 재생 중 사이드바 뒤에 다이나믹 (Kawarp) 배경을 보여 줍니다.",

  // Playback
  "Playback Offset": "재생 오프셋",
  "Shift the lyrics in time. Negative shows them earlier, positive later.":
    "가사를 시간상으로 옮깁니다. 음수는 더 일찍, 양수는 더 늦게 보여 줍니다.",
  "Seek Fade-in Compensation": "탐색 페이드인 보정",
  "Clicking a line starts 300 ms before it, so Spotify's fade-in doesn't clip the first word. Best for rap and fast songs.":
    "줄을 클릭하면 그 줄보다 300ms 앞에서 재생을 시작해서, Spotify의 페이드인이 첫 단어를 자르지 않게 합니다. 랩이나 빠른 곡에 좋습니다.",
  "Smooth Scrolling": "부드러운 스크롤",
  "Glide from line to line instead of jumping.": "줄 사이를 건너뛰지 않고 미끄러지듯 이동합니다.",
  "{label} scrolls the lyrics its own way while Simple Lyrics Mode is on.":
    "간단 가사 모드가 켜져 있는 동안은 {label}의 자체 스크롤이 사용됩니다.",
  "Early Scroll": "미리 스크롤",
  "Start scrolling to the next line just before it's sung.":
    "다음 줄이 불리기 직전에 미리 스크롤을 시작합니다.",
  "Early Scroll Time": "미리 스크롤 시간",
  "How far ahead of the line the scroll starts.": "줄보다 얼마나 앞서 스크롤을 시작할지 정합니다.",
  "Turn on Early Scroll to change this.": "바꾸려면 미리 스크롤을 켜세요.",

  // Interface
  "View Controls Position": "화면 컨트롤 위치",
  "Where the view controls (play, scroll and so on) sit.":
    "화면 컨트롤(재생, 스크롤 등)이 놓이는 위치입니다.",
  "Only available with Spotify's new navigation layout.":
    "Spotify의 새 내비게이션 레이아웃에서만 사용할 수 있습니다.",
  Top: "위",
  Bottom: "아래",
  "Timeline Outside Media Box": "타임라인을 미디어 상자 밖에 표시",
  "Show the playback timeline in the NowBar header instead of inside the media box. Compact Mode and PiP keep it inside.":
    "재생 타임라인을 미디어 상자 안이 아니라 NowBar 헤더에 보여 줍니다. 컴팩트 모드와 PiP에서는 안에 둡니다.",
  "Lock Media Box in Compact Mode": "컴팩트 모드에서 미디어 상자 고정",
  "Keep the media box from resizing while Forced Compact Mode is on.":
    "강제 컴팩트 모드가 켜져 있는 동안 미디어 상자의 크기가 바뀌지 않게 합니다.",
  "No Lyrics Notice": "가사 없음 안내",
  "Explain why a song has no lyrics. Off hides it in the lyrics page, Fullscreen and Popup Lyrics, leaving just the song info. Errors still show their notice.":
    "곡에 가사가 없는 이유를 설명합니다. 끄면 가사 페이지, 전체 화면, 팝업 가사에서 안내를 숨기고 곡 정보만 남깁니다. 오류 안내는 계속 표시됩니다.",
  "Volume Slider": "볼륨 슬라이더",
  "Show a volume control on the artwork in Fullscreen, Cinema View and Popup Lyrics.":
    "전체 화면, 시네마 뷰, 팝업 가사의 아트워크 위에 볼륨 조절을 보여 줍니다.",
  "Lyrics Card": "가사 카드",
  "Show lyrics in the Now Playing sidebar.": "지금 재생 중 사이드바에 가사를 보여 줍니다.",
  "Hide When a Song Has No Lyrics": "가사가 없는 곡에서는 숨기기",
  "Remove the card instead of showing a notice. It comes back on the next song with lyrics.":
    "안내를 보여 주는 대신 카드를 없앱니다. 가사가 있는 다음 곡에서 다시 나타납니다.",
  "Turn on Lyrics Card to change this.": "바꾸려면 가사 카드를 켜세요.",
  "Popup Lyrics": "팝업 가사",
  "Let lyrics open in a floating window.": "가사를 떠 있는 창으로 열 수 있게 합니다.",
  "Hide Spotify's Lyrics Button": "Spotify 가사 버튼 숨기기",
  "Remove Spotify's own lyrics button from the playback bar. The Spicy Lyrics button stays.":
    "재생 바에서 Spotify 자체 가사 버튼을 없앱니다. Spicy Lyrics 버튼은 그대로 남습니다.",

  // Appearance
  "Use System Font": "시스템 글꼴 사용",
  "Use your system font instead of the Spicy Lyrics font.":
    "Spicy Lyrics 글꼴 대신 시스템 글꼴을 사용합니다.",
  "Limit Frame Rate": "프레임 속도 제한",
  "Redraw the lyrics, background and scroll less often to save CPU, especially on high refresh rate displays.":
    "CPU를 아끼기 위해 가사, 배경, 스크롤을 덜 자주 다시 그립니다. 주사율이 높은 디스플레이에서 특히 효과적입니다.",
  "Frame Rate": "프레임 속도",
  "Frames per second while the limit is on.": "제한이 켜져 있을 때의 초당 프레임 수입니다.",
  "Turn on Limit Frame Rate to change this.": "바꾸려면 프레임 속도 제한을 켜세요.",

  // Advanced
  "Clear This Song's Cache": "이 곡의 캐시 지우기",
  "Remove everything cached for the song that's playing now.":
    "지금 재생 중인 곡에 대해 저장된 모든 캐시를 지웁니다.",
  "Clear Stored Lyrics": "저장된 가사 지우기",
  "Delete all saved lyrics. They are normally kept for up to 3 days.":
    "저장된 가사를 모두 삭제합니다. 보통 최대 3일 동안 보관됩니다.",
  "Reset This Song's Lyrics": "이 곡의 가사 초기화",
  "Drop the playing song's lyrics from memory only, so they load again.":
    "재생 중인 곡의 가사를 메모리에서만 비워 다시 불러오게 합니다.",
  "Developer Mode": "개발자 모드",
  "Extra logging and debug tools.": "추가 로그와 디버그 도구를 켭니다.",

  // Experiments panel
  "Features still being shaped. Turn one off if you prefer how things worked before.":
    "아직 다듬는 중인 기능입니다. 이전 방식이 더 좋으면 꺼 두세요.",
  "No experiments right now.": "지금은 실험 기능이 없습니다.",
  "Checking for changes": "변경 사항 확인 중",
  "Forced on": "강제로 켜짐",
  "Forced off": "강제로 꺼짐",
  "Set by Spicy Lyrics, so it can't be changed here.":
    "Spicy Lyrics에서 정한 값이라 여기서는 바꿀 수 없습니다.",
  "Not showing: Background is set to {style}. Switch it to Dynamic (Kawarp) to use this.":
    "표시되지 않음: 현재 배경 설정은 {style}입니다. 사용하려면 다이나믹 (Kawarp)으로 바꾸세요.",

  // About
  Version: "버전",
  "Up to date": "최신 버전",
  Update: "업데이트",
  Build: "빌드",
  Website: "웹사이트",

  // Experiments
  "New SliderBar Styling": "새 슬라이더 바 스타일",
  "New glass-like style for the SliderBar. Disable to revert back to the original one.":
    "슬라이더 바의 새로운 유리 같은 스타일입니다. 끄면 원래 스타일로 돌아갑니다.",
  "Lyrics Loading Skeleton": "가사 로딩 스켈레톤",
  'Shows placeholder lines and a small "Loading Lyrics" label while lyrics fetch and render, instead of the blurred spinner. Disable to bring the spinner back.':
    "가사를 불러와 그리는 동안 흐릿한 스피너 대신 자리 표시 줄과 작은 「가사 불러오는 중」 라벨을 보여 줍니다. 끄면 스피너가 돌아옵니다.",
  "Canvas Stage": "캔버스 스테이지",
  "When a song has a Spotify Canvas, it fills the Now Bar side of the screen in place of the album cover, and its colors drive the page background. Only applies with the dynamic background. Disable to keep the cover and the animated cover background.":
    "곡에 Spotify 캔버스가 있으면 앨범 커버 대신 화면의 Now Bar 쪽을 채우고, 그 색이 페이지 배경을 결정합니다. 다이나믹 배경에서만 적용됩니다. 끄면 커버와 움직이는 커버 배경을 유지합니다.",
  "Canvas NPV Background": "캔버스 NPV 배경",
  "When a song has a Spotify Canvas, the Now Playing View's dynamic background is drawn from the Canvas video playing there, frame for frame, instead of the album cover. Disable to keep the cover.":
    "곡에 Spotify 캔버스가 있으면 지금 재생 중 화면의 다이나믹 배경을 앨범 커버 대신 그곳에서 재생되는 캔버스 영상으로 프레임마다 그립니다. 끄면 커버를 유지합니다.",
  "Popup Player Dock": "팝업 플레이어 독",
  "Popup lyrics fill the whole window, with the player docked along the bottom like the Canvas Stage: title and artist at rest, the timeline and controls rising in when you move the mouse. Disable to bring back the cover header and the controls over the enlarged cover.":
    "팝업 가사가 창 전체를 채우고, 플레이어는 캔버스 스테이지처럼 아래쪽에 붙습니다. 평소에는 제목과 아티스트만 보이고, 마우스를 움직이면 타임라인과 컨트롤이 올라옵니다. 끄면 커버 헤더와 확대된 커버 위의 컨트롤로 돌아갑니다.",
  "Refined Background": "다듬은 배경",
  "Background changes crossfade in place, including switching styles in Settings, and Cover Colors use the cover's deeper tones, changing with the song instead of a second later. Image backgrounds keep their edges instead of being cropped. Disable to bring back the sliding image transition and the brighter Cover Colors.":
    "배경이 바뀔 때 제자리에서 크로스페이드되며, 설정에서 스타일을 바꿀 때도 같습니다. 커버 색상은 커버의 더 깊은 색조를 쓰고, 1초 뒤가 아니라 곡과 함께 바뀝니다. 이미지 배경은 잘리지 않고 가장자리를 유지합니다. 끄면 미끄러지는 이미지 전환과 더 밝은 커버 색상으로 돌아갑니다.",
  "Refreshed Simple Lyrics Mode": "새로워진 간단 가사 모드",
  "In Simple Lyrics Mode, the sung part of a line fades in behind one soft edge that runs on from word to word without stopping, words float up as they're sung with the next already rising before the last has settled, the part still to come stays a little brighter, and the letters of a short held word swell, spread apart, lift and glow one after another, then ease back, stronger the longer the word is held. Lines sit further apart and follow the song in a ripple, each catching up a moment after the one above it. Interlude dots fill in one by one while the group slowly breathes. Its scrolling takes over from Smooth Scrolling while it's on. Disable to bring back the previous Simple Lyrics look.":
    "간단 가사 모드에서, 줄의 이미 부른 부분은 단어에서 단어로 멈추지 않고 이어지는 부드러운 경계 뒤에서 서서히 나타납니다. 단어는 불리는 대로 떠오르고, 앞 단어가 자리 잡기 전에 다음 단어가 벌써 올라옵니다. 아직 부르지 않은 부분은 조금 더 밝게 유지되고, 짧게 길게 끄는 단어의 글자들은 차례로 부풀고, 벌어지고, 떠오르고, 빛난 뒤 가라앉으며 오래 끌수록 더 강해집니다. 줄 사이 간격이 더 넓어지고 곡을 따라 물결처럼 움직이며, 각 줄은 바로 위 줄보다 잠시 뒤에 따라옵니다. 간주 점은 하나씩 채워지고 그룹은 천천히 숨 쉬듯 움직입니다. 켜져 있는 동안은 이 모드의 스크롤이 부드러운 스크롤을 대신합니다. 끄면 이전 간단 가사 모양으로 돌아갑니다.",
  "Refined Credits": "다듬은 크레디트",
  "The credits under the lyrics become quiet type close under the last line, with no box: the songwriters, then the lyrics source beneath. Community lyrics say so on that second line, with the people who made and uploaded them linked by name. In synced lyrics the credits stay dim until the last line has been sung. Disable to bring back the previous credit lines.":
    "가사 아래의 크레디트가 상자 없이 마지막 줄 바로 아래에 조용한 글씨로 표시됩니다. 작곡가가 먼저, 그 아래에 가사 출처가 나옵니다. 커뮤니티 가사는 두 번째 줄에 그렇게 표시하고, 만들고 올린 사람을 이름으로 링크합니다. 싱크된 가사에서는 마지막 줄을 다 부를 때까지 크레디트가 흐리게 유지됩니다. 끄면 이전 크레디트 줄로 돌아갑니다.",
  "Scrub Preview": "탐색 미리 보기",
  "Hovering or dragging the progress bar shows the time a click would seek to, and the volume bar shows the level it would set. Disable to hide these previews.":
    "진행 바에 마우스를 올리거나 드래그하면 클릭 시 이동할 시간을, 볼륨 바에서는 설정될 크기를 보여 줍니다. 끄면 이 미리 보기를 숨깁니다.",
  "Background Vocal Pop-Out": "백그라운드 보컬 튀어나오기",
  "Background vocal lines stay tucked away under their line until it's sung, then slide out from beneath it while the lines below make room, and tuck back in once both are done. Only applies in Simple Lyrics Mode with Refreshed Simple Lyrics Mode on. Disable to keep every background vocal line on screen at all times.":
    "백그라운드 보컬 줄은 본 줄이 불릴 때까지 그 아래에 숨어 있다가, 불리면 아래 줄들이 자리를 내주는 동안 밑에서 미끄러져 나오고, 둘 다 끝나면 다시 들어갑니다. 간단 가사 모드에서 새로워진 간단 가사 모드가 켜져 있을 때만 적용됩니다. 끄면 모든 백그라운드 보컬 줄이 항상 화면에 보입니다.",
  Furigana: "후리가나",
  "Shows the kana reading above the kanji in Japanese lyrics. The lines are sent to Google Translate to check how they are read. Disable to show the lyrics as written.":
    "일본어 가사의 한자 위에 가나 읽기를 보여 줍니다. 읽기를 확인하기 위해 가사 줄을 Google 번역에 보냅니다. 끄면 가사를 원문 그대로 보여 줍니다.",
  "Keep Overlapping Lines": "겹치는 줄 유지",
  "In Minimal Lyrics Mode, a line that ends while one above it is still being sung (overlapping lines, background vocals) stays on screen, dimmed, instead of fading out early. Disable to fade every sung line out as soon as it ends.":
    "최소 가사 모드에서, 위 줄이 아직 불리는 동안 끝난 줄(겹치는 줄, 백그라운드 보컬)을 일찍 사라지게 하지 않고 흐리게 화면에 남깁니다. 끄면 모든 부른 줄이 끝나는 즉시 사라집니다.",
};
