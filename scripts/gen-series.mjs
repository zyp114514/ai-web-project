// 从 templates/series-detail.html 生成 6 个系列详情页
import fs from 'node:fs';
import path from 'node:path';

const tpl = fs.readFileSync(path.resolve('templates/series-detail.html'), 'utf8');
const dir = path.resolve('series');

const pages = [
  { id: 'm', cn: 'M 系列', desc: '宝马 M 系列：M2、M3、M4、M5，赛道基因与后驱乐趣。', theme: '#08080a' },
  { id: 'i', cn: 'i 系列', desc: '宝马 i 系列：i3、i4、iX、i7，纯电与数字座舱。', theme: '#041015' },
  { id: 'x', cn: 'X 系列', desc: '宝马 X 系列：X1、X3、X5、X7，SAV 全地形能力。', theme: '#140f0b' },
  { id: 'classic', cn: '3 / 5 / 7 系', desc: '宝马 3 系、5 系、7 系与 8 系：运动轿车与行政豪华的标杆。', theme: '#f5f1e8' },
  { id: 'z', cn: 'Z 系列', desc: '宝马 Z 系列：Z4、Z8、i8，双座敞篷与自由驾驶。', theme: '#1a1020' },
  { id: 'alpine', cn: '阿尔宾娜', desc: 'BMW Alpina：手工调校、限量生产、长距离优雅。', theme: '#0c1410' },
];

for (const p of pages) {
  let html = tpl
    // 系列页在 series/ 子目录里，链接需要用 ../ 指回站点根
    .replace('<html lang="zh-CN" data-base="../">', `<html lang="zh-CN" data-base="../" data-series="${p.id}">`)
    .replace('<meta name="theme-color" content="#08080a" />', `<meta name="theme-color" content="${p.theme}" />`)
    .replace('<title>系列详情 · BMW 系列体验馆</title>', `<title>${p.cn} · BMW 系列体验馆</title>`)
    .replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta name="description" content="${p.desc}" />`)
    .replace('<body>', `<body data-series-page="${p.id}">`);
  fs.writeFileSync(path.join(dir, `${p.id}.html`), html, 'utf8');
  console.log(`generated series/${p.id}.html`);
}
