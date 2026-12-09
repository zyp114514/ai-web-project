/**
 * 公共页面骨架：导航栏与页脚的 HTML 生成，保证多页面之间完全一致。
 * 页面里放置 <div data-nav></div> 与 <div data-footer></div> 占位即可。
 */
import { SERIES } from './data.js';

export const NAV_ITEMS = [
  { href: 'index.html', label: '首页', key: 'home' },
  { href: 'series.html', label: '系列', key: 'series' },
  { href: 'configurator.html', label: '配置器', key: 'configurator' },
  { href: 'heritage.html', label: '历史', key: 'heritage' },
  { href: 'dealers.html', label: '到店', key: 'dealers' },
];

export const LOGO_SVG = `<svg class="brand-mark" viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
  <circle cx="32" cy="32" r="30" fill="#111" />
  <circle cx="32" cy="32" r="25" fill="#f2f2f0" />
  <circle cx="32" cy="32" r="21" fill="none" stroke="#111" stroke-width="3" />
  <path d="M32 11a21 21 0 0 1 21 21H32z" fill="#1c69d4" />
  <path d="M32 53a21 21 0 0 1-21-21h21z" fill="#1c69d4" />
</svg>`;

/** 导航 HTML。current 是当前页面的 key，用于高亮 */
export function navHtml(current = '') {
  const links = NAV_ITEMS.map(
    (it) =>
      `<a href="${it.href}"${it.key === current ? ' class="is-active" aria-current="page"' : ''}>${it.label}</a>`
  ).join('');
  return `
  <header class="nav" id="nav">
    <a class="brand" href="index.html" aria-label="BMW 系列体验馆 首页">
      ${LOGO_SVG}
      <span class="brand-text">BMW<span class="brand-sub">系列体验馆</span></span>
    </a>
    <nav class="nav-links" aria-label="主导航">
      ${links}
      <a class="nav-cta" href="booking.html">预约试驾</a>
    </nav>
    <button class="burger" id="burger" type="button" aria-label="打开菜单" aria-expanded="false">
      <span></span><span></span>
    </button>
  </header>`;
}

/** 页脚 HTML */
export function footerHtml() {
  const seriesLinks = SERIES.map(
    (s) => `<a href="series/${s.page}">${s.cn}</a>`
  ).join('');
  return `
  <footer class="footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="brand" href="index.html">${LOGO_SVG}<span class="brand-text">BMW<span class="brand-sub">系列体验馆</span></span></a>
        <p>六大系列，六套主题。一个关于巴伐利亚机械与驾驶乐趣的静态网站作品。</p>
      </div>
      <div>
        <h4>探索</h4>
        <div class="footer-links">
          <a href="series.html">全部系列</a>
          <a href="configurator.html">车身配置器</a>
          <a href="heritage.html">品牌历史</a>
          <a href="booking.html">预约试驾</a>
          <a href="dealers.html">门店与常见问题</a>
        </div>
      </div>
      <div>
        <h4>系列</h4>
        <div class="footer-links">${seriesLinks}</div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>个人学习作品，与 BMW AG 无隶属关系。名称与商标归其各自所有者所有。</span>
      <span>© <span data-year></span> BMW 系列体验馆</span>
    </div>
  </footer>`;
}

/** 注入导航与页脚 */
export function mountChrome(current = '') {
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.outerHTML = navHtml(current);
  });
  document.querySelectorAll('[data-footer]').forEach((el) => {
    el.outerHTML = footerHtml();
  });
}

/** 面包屑 */
export function crumbsHtml(items) {
  return `<nav class="crumbs" aria-label="面包屑">${items
    .map((it, i) => {
      const node = it.href ? `<a href="${it.href}">${it.label}</a>` : `<span>${it.label}</span>`;
      return i === 0 ? node : `<span class="sep">/</span>${node}`;
    })
    .join('')}</nav>`;
}

/** 系列页链接（自动带 ?series= 参数保持主题） */
export function seriesHref(seriesId, page) {
  return `${page}?series=${seriesId}`;
}
