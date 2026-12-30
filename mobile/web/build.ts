/// <reference types="bun" />
// Builds the screen into the single page the app loads.
const here = import.meta.dir;

const result = await Bun.build({
  entrypoints: [`${here}/src/app.ts`],
  target: "browser",
  format: "iife",
  minify: true,
  plugins: [
    {
      name: "browser-shims",
      setup(build) {
        build.onResolve({ filter: /^path$/ }, () => ({ path: `${here}/src/shims/path.ts` }));
        build.onResolve({ filter: /^zlibjs\/bin\/gunzip\.min\.js$/ }, () => ({
          path: `${here}/src/shims/gunzip.js`,
        }));
      },
    },
  ],
});

if (!result.success) {
  console.error(...result.logs);
  process.exit(1);
}
const script = (await result.outputs[0].text()).replaceAll("</script", "<\\/script");
const style = await Bun.file(`${here}/src/style.css`).text();

const icon = (name: string, path: string) =>
  `<svg class="${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

// `bridge` names what the page needs of the app around it; an older app keeps its own page.
const page = `<!doctype html>
<!-- Bundles kuromoji and doublearray (Apache-2.0 / MIT), async, zlibjs and @anthropic-ai/sdk (MIT). See their packages for the notices. -->
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="bridge" content="1">
<title>후리가나 가사</title>
<style>
${style}</style>
</head>
<body>
<header>
<img id="cover" alt="" hidden>
<div><p id="title"></p><p id="artist"></p><p id="source"></p></div>
<button id="choose" type="button" hidden>가사 선택</button>
<button id="settings" type="button">설정</button>
</header>
<main>
<div id="lyrics" hidden></div>
<div id="message"></div>
</main>
<div id="timebar" hidden>
<span>0:00</span><input type="range" min="0" step="1000" aria-label="재생 위치"><span>0:00</span>
</div>
<footer>
<button id="furigana" class="switch" type="button" aria-pressed="true">후리가나</button>
<button id="previous" type="button" aria-label="이전 곡">${icon("", "M6 5h2v14H6zM20 5v14L9 12z")}</button>
<button id="play" type="button" aria-label="재생 또는 일시정지">${icon("start", "M7 4l13 8-13 8z")}${icon("pause", "M6 5h4v14H6zM14 5h4v14h-4z")}</button>
<button id="next" type="button" aria-label="다음 곡">${icon("", "M16 5h2v14h-2zM4 5l11 7-11 7z")}</button>
<button id="translation" class="switch" type="button" aria-pressed="true">번역</button>
</footer>
<div id="toast" role="status" hidden></div>
<script>
${script}</script>
</body>
</html>
`;

await Bun.write(`${here}/app.html`, page);
console.log(`app.html ${(page.length / 1024).toFixed(0)} kB`);
