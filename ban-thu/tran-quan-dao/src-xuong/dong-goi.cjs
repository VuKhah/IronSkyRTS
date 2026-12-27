// Đóng gói main.js + three thành một file HTML mở thẳng được: node dong-goi.cjs
const esbuild = require('esbuild'), fs = require('fs'), path = require('path');
const here = __dirname;
const r = esbuild.buildSync({ entryPoints: [path.join(here, 'main.js')], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync(path.join(here, 'khung.html'), 'utf8').replace('/*MA*/', () => js);
const out = path.join(here, '..', 'xuong-mo-hinh.html');
fs.writeFileSync(out, html, 'utf8');
console.log('xong', out, Math.round(html.length / 1024) + ' KB');
