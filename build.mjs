// Składa całą grę w jeden plik index.html, który działa po dwukliku i bez internetu.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const font = (family, weight, file, range) => `@font-face{font-family:'${family}';font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${file}.woff2`).toString('base64')}) format('woff2');unicode-range:${range}}`;
const LATIN = 'U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215', EXT = 'U+0100-02AF,U+1E00-1EFF';
const fonts = [
  ...[500, 600, 700].flatMap(w => [font('Barlow Condensed', w, `barlow-condensed/files/barlow-condensed-latin-${w}-normal`, LATIN), font('Barlow Condensed', w, `barlow-condensed/files/barlow-condensed-latin-ext-${w}-normal`, EXT)]),
  ...[400, 600].flatMap(w => [font('Barlow', w, `barlow/files/barlow-latin-${w}-normal`, LATIN), font('Barlow', w, `barlow/files/barlow-latin-ext-${w}-normal`, EXT)]),
  font('B612 Mono', 400, 'b612-mono/files/b612-mono-latin-400-normal', LATIN),
].join('\n');

const js = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none' });
const css = await build({ entryPoints: ['src/style.css'], minify: true, write: false });
const code = js.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => css.outputFiles[0].text).replace('/*JS*/', () => code);
writeFileSync('index.html', html);
const hash = createHash('sha256').update(html).digest('hex').slice(0, 10);
writeFileSync('sw.js', readFileSync('src/sw.js', 'utf8').replace('__HASH__', hash));
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB, wersja ${hash}`);
