/**
 * 链接自检（无需浏览器）
 *
 * 导航与页脚是运行时注入的，静态 HTML 里看不到，所以这里直接调用 layout.js 的
 * 生成函数，按每个页面所在的目录把 href 解析成真实路径，再检查 dist 里是否存在。
 *
 * 用法：node scripts/check-links.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const ROOT = path.resolve('.');

if (!fs.existsSync(DIST)) {
  console.error('dist 不存在，先运行 npm run build');
  process.exit(1);
}

/* -------- 给 layout.js 提供一个最小的 document 桩 -------- */
globalThis.document = { documentElement: { dataset: { base: './' } } };

const layout = await import('../src/layout.js');
const { SERIES } = await import('../src/data.js');

const setBase = (b) => {
  globalThis.document.documentElement.dataset.base = b;
};

const collectHrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

/* -------- 收集所有页面 -------- */
const pages = [];
const walk = (dir, prefix = '') => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      if (['assets', 'node_modules'].includes(name)) continue;
      walk(full, `${prefix}${name}/`);
    } else if (name.endsWith('.html')) {
      pages.push(prefix + name);
    }
  }
};
walk(DIST);

let checked = 0;
const problems = [];

for (const page of pages) {
  const inSubdir = page.includes('/');
  const base = inSubdir ? '../' : './';
  setBase(base);

  // 页面自身会用到的链接来源
  const hrefs = [
    ...collectHrefs(layout.navHtml('')),
    ...collectHrefs(layout.footerHtml()),
    ...collectHrefs(
      layout.crumbsHtml([
        { label: '首页', href: 'index.html' },
        { label: '系列', href: 'series.html' },
        { label: '当前页' },
      ])
    ),
    // 页面脚本里通过 seriesHref 生成的链接
    ...SERIES.flatMap((s) => [
      layout.seriesHref(s.id, 'booking.html'),
      layout.seriesHref(s.id, 'configurator.html'),
      layout.seriesHref(s.id, `series/${s.page}`),
    ]),
  ];

  const pageUrl = new URL(`http://example.com/${page}`);
  for (const href of hrefs) {
    if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) continue;
    const resolved = new URL(href, pageUrl);
    const target = path.join(DIST, decodeURIComponent(resolved.pathname));
    checked++;
    if (!fs.existsSync(target)) {
      problems.push({ page, href, resolved: resolved.pathname });
    }
  }
}

/* -------- 页面内静态写的相对链接也检查一遍 -------- */
const staticProblems = [];
for (const page of pages) {
  const html = fs.readFileSync(path.join(DIST, page), 'utf8');
  const pageUrl = new URL(`http://example.com/${page}`);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const href = m[1];
    if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) continue;
    const resolved = new URL(href, pageUrl);
    const target = path.join(DIST, decodeURIComponent(resolved.pathname));
    if (!fs.existsSync(target)) {
      staticProblems.push({ page, href, resolved: resolved.pathname });
    }
  }
}

console.log(`页面 ${pages.length} 个，动态生成链接检查 ${checked} 处`);
console.log(`静态链接检查完成`);

const all = [...problems, ...staticProblems];
if (all.length) {
  console.log(`\n发现 ${all.length} 个失效链接：`);
  for (const p of all.slice(0, 40)) {
    console.log(`  ${p.page}  →  ${p.href}  (解析为 ${p.resolved})`);
  }
  process.exit(1);
}
console.log('\n全部链接有效 ✔');
