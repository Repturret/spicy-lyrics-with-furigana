/// <reference types="bun" />
// Builds the single extension file Spicetify loads.
const here = import.meta.dir;

const result = await Bun.build({
  entrypoints: [`${here}/src/main.ts`],
  outdir: here,
  naming: "spicy-furigana.js",
  target: "browser",
  format: "iife",
  minify: true,
  loader: { ".css": "text" },
  banner:
    "/*! Bundles kuromoji and doublearray (Apache-2.0 / MIT), async, zlibjs and @anthropic-ai/sdk (MIT). See their packages for the notices. */",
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
console.log(`spicy-furigana.js ${(result.outputs[0].size / 1024).toFixed(0)} kB`);
