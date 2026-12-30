/** The add-on's own interface text, in Korean, English and Japanese. */

export type Language = "ko" | "en" | "ja";
/** "auto" follows the language Spotify is set to. */
export type LanguageChoice = Language | "auto";

/** The add-on's name, the same in every language. */
export const APP_NAME = "Lyrics Furigana";

const KEY = "SpicyFurigana:language";

/** Each language under its own name, so it can be found from any other. */
export const LANGUAGE_NAMES: [Language, string][] = [
  ["ko", "한국어"],
  ["en", "English"],
  ["ja", "日本語"],
];

export const MESSAGES = {
  "tab.general": { ko: "일반", en: "General", ja: "一般" },
  "tab.translation": { ko: "번역", en: "Translation", ja: "翻訳" },
  "tab.exceptions": { ko: "읽기 예외", en: "Reading exceptions", ja: "読みの例外" },
  close: { ko: "닫기", en: "Close", ja: "閉じる" },
  save: { ko: "저장", en: "Save", ja: "保存" },
  cancel: { ko: "취소", en: "Cancel", ja: "キャンセル" },
  delete: { ko: "삭제", en: "Delete", ja: "削除" },

  "language.label": { ko: "언어 (Language)", en: "Language", ja: "言語 (Language)" },
  "language.auto": {
    ko: "자동 (Spotify 언어)",
    en: "Automatic (Spotify's language)",
    ja: "自動（Spotifyの言語）",
  },
  "language.restart": {
    ko: "Spicy Lyrics 화면까지 모두 바꾸려면 Spotify를 다시 켜세요.",
    en: "Restart Spotify to change Spicy Lyrics' own screens too.",
    ja: "Spicy Lyricsの画面まですべて切り替えるには、Spotifyを再起動してください。",
  },

  "furigana.label": { ko: "후리가나", en: "Furigana", ja: "ふりがな" },
  "furigana.hint": {
    ko: "일본어 가사의 한자 위에 읽기를 붙입니다.",
    en: "Puts readings above the kanji in Japanese lyrics.",
    ja: "日本語の歌詞の漢字に読みを付けます。",
  },
  "translate.label": { ko: "가사 번역", en: "Lyrics translation", ja: "歌詞の翻訳" },
  "translate.hint": {
    ko: "가사 줄 아래에 번역을 붙입니다. 언어와 엔진은 「번역」 탭에서 고릅니다.",
    en: "Adds a translation under each line. Choose the language and engine in the Translation tab.",
    ja: "各行の下に翻訳を付けます。言語とエンジンは「翻訳」タブで選びます。",
  },
  "blur.label": { ko: "가사 줄 흐림 끄기", en: "No line blur", ja: "行のぼかしをオフ" },
  "blur.hint": {
    ko: "부르지 않는 줄도 선명하게 보여 줍니다.",
    en: "Keeps the lines not being sung sharp.",
    ja: "歌っていない行もはっきり表示します。",
  },

  "target.label": { ko: "번역 언어", en: "Translate into", ja: "翻訳先の言語" },
  "target.ko": { ko: "한국어", en: "Korean", ja: "韓国語" },
  "target.en": { ko: "영어", en: "English", ja: "英語" },
  "target.ja": { ko: "일본어", en: "Japanese", ja: "日本語" },
  "target.zh-CN": { ko: "중국어(간체)", en: "Chinese (Simplified)", ja: "中国語（簡体字）" },
  "target.zh-TW": { ko: "중국어(번체)", en: "Chinese (Traditional)", ja: "中国語（繁体字）" },
  "target.es": { ko: "스페인어", en: "Spanish", ja: "スペイン語" },
  "target.fr": { ko: "프랑스어", en: "French", ja: "フランス語" },
  "target.de": { ko: "독일어", en: "German", ja: "ドイツ語" },
  "engine.label": { ko: "번역 엔진", en: "Translation engine", ja: "翻訳エンジン" },
  "engine.google": {
    ko: "Google 번역 (키 필요 없음)",
    en: "Google Translate (no key needed)",
    ja: "Google翻訳（キー不要）",
  },
  "model.label": { ko: "모델", en: "Model", ja: "モデル" },
  "model.hint": {
    ko: "비워 두면 회색으로 보이는 기본 모델을 씁니다.",
    en: "Leave empty to use the default model shown in grey.",
    ja: "空欄なら灰色で表示されている既定のモデルを使います。",
  },
  "key.label": { ko: "API 키", en: "API key", ja: "APIキー" },
  "key.hint": {
    ko: "이 PC의 Spotify 저장소에 암호화 없이 저장됩니다.",
    en: "Stored unencrypted in Spotify's storage on this computer.",
    ja: "このPCのSpotifyの保存領域に暗号化せず保存されます。",
  },
  "revision.label": { ko: "2차 교정", en: "Second pass", ja: "2回目の校正" },
  "revision.hint": {
    ko: "1차 번역을 한 번 더 손봅니다. 요청이 하나 늘어납니다.",
    en: "Goes over the first translation once more. Costs one more request.",
    ja: "最初の翻訳をもう一度見直します。リクエストが1回増えます。",
  },
  "aiReadings.label": {
    ko: "AI 후리가나 보정",
    en: "AI furigana correction",
    ja: "AIによるふりがな補正",
  },
  "aiReadings.hint": {
    ko: "일본어 곡마다 요청이 하나 늘어납니다. 노래에서 부르는 읽기로 바꿉니다. 고정 읽기 규칙이 우선합니다.",
    en: "Changes readings to the ones sung. One more request per Japanese song. Fixed reading rules still win.",
    ja: "歌で実際に歌われる読みに直します。日本語の曲ごとにリクエストが1回増えます。固定の読みの規則が優先されます。",
  },
  "prompt.label": { ko: "추가 지침", en: "Extra instructions", ja: "追加の指示" },
  "prompt.hint": {
    ko: "번역에 쓰며, 기본 규칙 뒤에 덧붙입니다.",
    en: "Used for translation, added after the built-in rules.",
    ja: "翻訳に使い、基本のルールの後ろに追加します。",
  },
  "cache.clear": { ko: "번역 캐시 지우기", en: "Clear translation cache", ja: "翻訳キャッシュを消去" },
  "cache.cleared": {
    ko: "저장해 둔 번역과 AI 읽기를 지웠습니다.",
    en: "Cleared the saved translations and AI readings.",
    ja: "保存した翻訳とAIの読みを消去しました。",
  },
  saved: { ko: "저장했습니다.", en: "Saved.", ja: "保存しました。" },

  "hint.context": {
    ko: "문맥은 선택입니다. 문맥을 被告人前, 대상을 前로 하면 被告人 뒤의 前에만 적용됩니다. 비우면 대상이 홀로 쓰인 모든 곳에 적용됩니다.",
    en: "Context is optional. With context 被告人前 and kanji 前, only the 前 after 被告人 changes. Left empty, the reading applies wherever the kanji stands alone.",
    ja: "文脈は任意です。文脈を被告人前、対象を前にすると、被告人の後の前だけに適用されます。空欄なら対象が単独で使われるすべての箇所に適用されます。",
  },
  "scope.song": { ko: "이 곡 한정 ({title})", en: "This song only ({title})", ja: "この曲だけ（{title}）" },
  "scope.noSong": {
    ko: "이 곡 한정 (재생 중인 곡 없음)",
    en: "This song only (nothing is playing)",
    ja: "この曲だけ（再生中の曲なし）",
  },
  "scope.part": {
    ko: "이 부분 한정 (이 줄의 이 자리만)",
    en: "This spot only (this place in this line)",
    ja: "この箇所だけ（この行のこの位置）",
  },
  "scope.pickPart": {
    ko: "이 부분 한정 (가사에서 오른쪽 클릭해 지정)",
    en: "This spot only (right-click it in the lyrics to pick)",
    ja: "この箇所だけ（歌詞を右クリックして指定）",
  },
  "editor.title": { ko: "읽기 수정: {word}", en: "Edit reading: {word}", ja: "読みの修正: {word}" },
  "field.reading": { ko: "읽기 (히라가나)", en: "Reading (kana)", ja: "読み（ひらがな）" },
  "field.context": { ko: "문맥 (선택)", en: "Context (optional)", ja: "文脈（任意）" },
  "field.target": { ko: "대상 한자", en: "Kanji", ja: "対象の漢字" },
  "field.search": { ko: "검색", en: "Search", ja: "検索" },
  "entry.invalid": {
    ko: "대상은 문맥에 포함되어야 하고 읽기는 비울 수 없습니다.",
    en: "The context must contain the kanji, and the reading cannot be empty.",
    ja: "対象は文脈に含まれている必要があり、読みは空にできません。",
  },
  "editor.list": { ko: "예외 목록", en: "All exceptions", ja: "例外の一覧" },
  "delete.spot": { ko: "이 부분 예외 삭제", en: "Delete this spot's exception", ja: "この箇所の例外を削除" },
  "delete.song": { ko: "이 곡 예외 삭제", en: "Delete this song's exception", ja: "この曲の例外を削除" },
  "delete.saved": { ko: "저장한 예외 삭제", en: "Delete saved exception", ja: "保存した例外を削除" },
  "list.use": { ko: "사용", en: "In use", ja: "使用する" },
  "list.edit": { ko: "눌러서 수정", en: "Click to edit", ja: "クリックして編集" },
  "list.song": { ko: "{title} 한정", en: "{title} only", ja: "{title}のみ" },
  "list.spot": { ko: "{title} · 이 부분: {text}", en: "{title} · this spot: {text}", ja: "{title} · この箇所: {text}" },
  "list.unknownSong": { ko: "곡 한정", en: "One song", ja: "曲限定" },
  "list.empty": {
    ko: "예외가 없습니다. 가사의 후리가나를 오른쪽 클릭해도 추가할 수 있습니다.",
    en: "No exceptions yet. You can also add one by right-clicking a reading in the lyrics.",
    ja: "例外はありません。歌詞のふりがなを右クリックしても追加できます。",
  },
  "list.add": { ko: "추가 / 수정", en: "Add / change", ja: "追加 / 変更" },
  "undo.button": { ko: "실행 취소", en: "Undo", ja: "元に戻す" },
  "undo.deleted": { ko: "삭제함: {word} → {reading}", en: "Deleted: {word} → {reading}", ja: "削除しました: {word} → {reading}" },
  "undo.done": { ko: "되돌렸습니다.", en: "Restored.", ja: "元に戻しました。" },
  "undo.conflict": {
    ko: "같은 항목이 새로 저장돼 있어 되돌리지 않았습니다.",
    en: "Not restored: the same entry has since been saved again.",
    ja: "同じ項目が新しく保存されているため、元に戻しませんでした。",
  },
  "import.file": { ko: "파일에서 가져오기", en: "Import from file", ja: "ファイルから読み込む" },
  "import.paste": { ko: "붙여넣어 가져오기", en: "Import by pasting", ja: "貼り付けて読み込む" },
  "import.placeholder": {
    ko: "내보낸 내용을 여기에 붙여넣으세요",
    en: "Paste exported text here",
    ja: "書き出した内容をここに貼り付けてください",
  },
  "import.invalid": {
    ko: "예외 내보내기 파일이 아닙니다.",
    en: "This is not an exceptions export.",
    ja: "例外の書き出しファイルではありません。",
  },
  "import.done": { ko: "{count}개 항목을 가져왔습니다.", en: "Imported: {count}", ja: "{count}件を読み込みました。" },
  "export.button": { ko: "내보내기 (복사)", en: "Export (copy)", ja: "書き出し（コピー）" },
  "export.copied": { ko: "클립보드에 복사했습니다.", en: "Copied to the clipboard.", ja: "クリップボードにコピーしました。" },
  "export.manual": { ko: "아래 내용을 직접 복사하세요.", en: "Copy the text below.", ja: "下の内容を手動でコピーしてください。" },

  "error.aiReadings": { ko: "AI 후리가나 실패: {reason}", en: "AI furigana failed: {reason}", ja: "AIふりがなに失敗しました: {reason}" },
  "error.llm": { ko: "LLM 번역 실패: {reason}", en: "LLM translation failed: {reason}", ja: "LLM翻訳に失敗しました: {reason}" },
} satisfies Record<string, Record<Language, string>>;

export type MessageKey = keyof typeof MESSAGES;

export function languageChoice(): LanguageChoice {
  const stored = Spicetify.LocalStorage.get(KEY);
  return stored === "ko" || stored === "en" || stored === "ja" ? stored : "auto";
}

export function setLanguageChoice(choice: LanguageChoice): void {
  Spicetify.LocalStorage.set(KEY, choice);
}

/** The language to show: the chosen one, else Spotify's, else English. */
export function language(): Language {
  const choice = languageChoice();
  if (choice !== "auto") return choice;
  const spotify = String(Spicetify.Locale?.getLocale?.() || navigator.language).toLowerCase();
  return spotify.startsWith("ko") ? "ko" : spotify.startsWith("ja") ? "ja" : "en";
}

export function t(key: MessageKey, values: Record<string, string | number> = {}): string {
  return MESSAGES[key][language()].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in values ? String(values[name]) : whole
  );
}
