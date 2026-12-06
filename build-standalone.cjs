'use strict';
/*
 * 生成单文件版本 mmd.standalone.html
 * 用法：node build-standalone.cjs
 *
 * 直接以 mmd.html 为源做转换（不再硬编码 body），
 * 这样 mmd.html 里改任何结构都会自动同步到单文件版。
 *
 * 转换规则：
 *   <link rel="stylesheet" href="./styles.css">  → <style>…</style>
 *   <script src="./x.js"></script>                → <script>…</script>
 *   <link rel="manifest"> 与外链 icon              → 去掉（file:// 下无意义），图标改 data URI
 *   CSP 放宽为 'unsafe-inline'（内联的必然要求）
 *
 * 原文件（mmd.html / styles.css / *.js）不做任何修改。
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = 'mmd.standalone.html';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const inlineSafe = (file, code) => {
  if (/<\/script/i.test(code)) throw new Error(`${file} 含有 </script，无法内联`);
  if (/<!--/.test(code)) throw new Error(`${file} 含有 <!--，内联可能出错`);
  return code;
};

let html = read('mmd.html');

// 1) 样式表内联
html = html.replace(
  /<link rel="stylesheet" href="\.\/([^"]+)">/,
  (_, file) => `<style>\n${read(file)}\n</style>`
);

// 2) 脚本内联（每个模块独立 <script>，保住各自的 'use strict'）
let scriptCount = 0;
html = html.replace(/<script src="\.\/([^"]+)"><\/script>/g, (_, file) => {
  scriptCount++;
  return `<script>\n/* ===== ${file} ===== */\n${inlineSafe(file, read(file))}\n</script>`;
});
if (scriptCount < 7) throw new Error(`只内联了 ${scriptCount} 个脚本，预期 ≥7，请检查 mmd.html`);

// 3) 去掉 manifest；图标改用 data URI
const iconHref = 'data:image/svg+xml,' + encodeURIComponent(read('icon.svg').trim());
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '');
html = html.replace(
  /<link rel="icon" type="image\/svg\+xml" href="\.\/icon\.svg">/,
  `<link rel="icon" type="image/svg+xml" href="${iconHref}">`
);

// 4) CSP：内联必然要求 'unsafe-inline'
html = html.replace(
  /<meta http-equiv="Content-Security-Policy" content="[^"]*">/,
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`
);

// 5) 标注产物
html = html.replace(
  '<!DOCTYPE html>',
  `<!DOCTYPE html>\n<!--\n  慢慢动 · 单文件版本（由 build-standalone.cjs 自动生成，请勿手改）\n  源码在 mmd.html / styles.css / *.js，改完源码后重新运行：\n      node build-standalone.cjs\n-->`
);

if (/<script src=|<link rel="stylesheet"/.test(html)) {
  throw new Error('仍有未内联的外部引用');
}

fs.writeFileSync(path.join(ROOT, OUT), html, 'utf8');
console.log(`已生成 ${OUT}  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB（内联 ${scriptCount} 个脚本）`);
