/**
 * 各页面共用的小工具：DOM 助手、主题注入、导航、车模挂载、toast、URL 参数。
 * 页面脚本只需 import 需要的那几个。
 */
import { SERIES, getSeries, PALETTES, WHEELS, TIMELINE } from './data.js';
import { renderCar } from './car.js';
import { pictureFor } from './pictures.js';

export { SERIES, getSeries, PALETTES, WHEELS, TIMELINE };

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const pad = (n) => String(n).padStart(2, '0');

/** 从 URL 读取系列 id（?series=m），默认取第一个 */
export function seriesFromUrl(fallback = SERIES[0].id) {
  const id = new URLSearchParams(location.search).get('series');
  return SERIES.some((s) => s.id === id) ? id : fallback;
}

/* ------------------------------------------------------------------ */
/* 主题                                                                 */
/* ------------------------------------------------------------------ */

export function applyTheme(series, root = document.documentElement) {
  const t = series.theme;
  const map = {
    '--bg': t.bg,
    '--bg-2': t.bg2,
    '--surface': t.surface,
    '--surface-2': t.surface2,
    '--line': t.line,
    '--text': t.text,
    '--muted': t.muted,
    '--accent': t.accent,
    '--accent-2': t.accent2,
    '--on-accent': t.onAccent,
    '--glow': t.glow,
    '--font-ui': t.uiFont,
    '--font-text': t.textFont,
    '--display-weight': t.display,
    '--radius': t.radius,
    '--skew': t.skew,
    '--speed': t.speed,
    '--aura-1': t.aura1,
    '--aura-2': t.aura2,
    '--series-color': series.color,
  };
  Object.entries(map).forEach(([k, v]) => root.style.setProperty(k, v));
  root.dataset.series = series.id;
  root.dataset.mode = t.mode;
  if (document.body) document.body.dataset.series = series.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bg);
}

/* ------------------------------------------------------------------ */
/* 车模                                                                 */
/* ------------------------------------------------------------------ */

export function paintStripe(series) {
  if (series.id === 'm') return 'm';
  if (series.id === 'i') return 'i';
  return null;
}

export function makeCar(series, model, { palette, wheel } = {}) {
  const pal = PALETTES.find((p) => p.key === palette);
  const wh = WHEELS.find((w) => w.key === wheel);
  return renderCar({
    body: model.body,
    color: pal ? pal.hex : model.color,
    spokes: wh ? wh.spokes : 10,
    light: series.theme.accent,
    accent: series.theme.accent,
    stripe: paintStripe(series),
  });
}

/** 把车模 SVG 挂进容器，返回 svg */
export function mountCar(host, series, model, opts = {}) {
  if (!host) return null;
  const svg = makeCar(series, model, opts);
  svg.classList.add('car-svg');
  host.replaceChildren(svg);
  return svg;
}

/**
 * 优先使用生成的实拍图（src/assets/pictures/），没有图就回退到 SVG 车模。
 * 图片加载失败时也会自动回退，保证页面不会出现空白。
 *
 * variant：
 *   'model'（默认）只认 `<系列>__<车型>` 的图，没有就用 SVG —— 避免不同车型
 *            全都显示同一张主视觉；
 *   'hero'         主视觉位，允许退而使用 `<系列>__hero`，其次该车型图，最后 SVG。
 */
export function mountVisual(host, series, model, opts = {}, variant = 'model') {
  if (!host) return mountCar(host, series, model, opts);

  const own = pictureFor(series.id, model.key);
  const hero = variant === 'hero' ? pictureFor(series.id, 'hero') : null;
  const src = hero || own;
  if (!src) return mountCar(host, series, model, opts);

  const img = document.createElement('img');
  img.className = 'car-photo';
  img.src = src;
  img.alt = `${series.cn} ${model.name}`;
  img.loading = 'lazy';
  img.decoding = 'async';

  // 图片坏了就静默回退到 SVG，不让用户看到破图
  img.addEventListener(
    'error',
    () => {
      const svg = makeCar(series, model, opts);
      svg.classList.add('car-svg');
      host.replaceChildren(svg);
    },
    { once: true }
  );

  host.replaceChildren(img);
  return img;
}

/* ------------------------------------------------------------------ */
/* Toast                                                                */
/* ------------------------------------------------------------------ */

let toastTimer;
export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), 2800);
}

/* ------------------------------------------------------------------ */
/* 导航                                                                 */
/* ------------------------------------------------------------------ */

export function initNav() {
  const nav = document.querySelector('.nav');
  const burger = document.querySelector('#burger');
  if (!nav) return;

  const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 20);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  burger?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  });
  $$('.nav-links a', nav).forEach((a) =>
    a.addEventListener('click', () => {
      nav.classList.remove('is-open');
      burger?.setAttribute('aria-expanded', 'false');
    })
  );
}

/* ------------------------------------------------------------------ */
/* 入场动画                                                             */
/* ------------------------------------------------------------------ */

export function initReveal(extra = []) {
  const targets = $$(
    '.section-head, .reveal, .trait, .tl-item, .model-card, .faq-item, .store-card, .step, .spec-row'
  ).concat(extra);
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }
  targets.forEach((el) => el.classList.add('reveal'));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
  );
  targets.forEach((el) => io.observe(el));
}

export function hideBoot() {
  const boot = document.getElementById('boot');
  if (!boot) return;
  setTimeout(() => {
    boot.classList.add('is-done');
    setTimeout(() => boot.remove(), 700);
  }, 260);
}

/* ------------------------------------------------------------------ */
/* 其它                                                                 */
/* ------------------------------------------------------------------ */

export function randomCode(len = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

/** 页脚的年份 */
export function stampYear() {
  $$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));
}
