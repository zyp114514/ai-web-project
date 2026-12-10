/**
 * 各页面共用的小工具：DOM 助手、主题注入、导航、车模挂载、toast、URL 参数。
 * 页面脚本只需 import 需要的那几个。
 */
import { SERIES, getSeries, PALETTES, WHEELS, TIMELINE } from './data.js';
import { pictureFor, bodyFor, wheelFor, geometryFor } from './pictures.js';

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
/* 图片渲染                                                             */
/* ------------------------------------------------------------------ */

/** 缺图时的占位块，避免出现空白 */
export function mountPlaceholder(host, label = '暂无图片') {
  if (!host) return null;
  const box = document.createElement('div');
  box.className = 'img-placeholder';
  box.textContent = label;
  host.replaceChildren(box);
  return box;
}

/** 把一张图片挂进容器 */
export function mountPhoto(host, url, alt = '') {
  if (!host) return null;
  if (!url) return mountPlaceholder(host);

  const img = document.createElement('img');
  img.className = 'car-photo';
  img.src = url;
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.addEventListener('error', () => mountPlaceholder(host, '图片加载失败'), { once: true });

  host.replaceChildren(img);
  return img;
}

/**
 * 用「车体图 + 轮毂图」合成车辆外观（配置器与预约预览使用）。
 * 车体图自带统一灰底，页面把舞台底色设成同一灰度即可无缝；
 * 轮毂中心的徽标已烘焙在轮毂图里，运行时不叠加任何矢量素材。
 */
export function mountComposite(host, series, model, { palette, wheel } = {}) {
  if (!host) return null;

  const bodyUrl = palette ? bodyFor(series.id, model.key, palette) : null;
  const wheelUrl = wheel ? wheelFor(wheel) : null;
  const geo = geometryFor(series.id, model.key, palette);
  if (!bodyUrl || !wheelUrl || !geo) {
    return mountPlaceholder(host, '该配置暂无图片');
  }

  const wrap = document.createElement('div');
  wrap.className = 'car-composite';

  // frame 负责裁掉上方留白；stage 与图片等比例，轮毂坐标在这里按原图百分比计算
  const frame = document.createElement('div');
  frame.className = 'cc-frame';
  const stageEl = document.createElement('div');
  stageEl.className = 'cc-stage';
  frame.appendChild(stageEl);
  wrap.appendChild(frame);

  const body = document.createElement('img');
  body.className = 'cc-body';
  body.src = bodyUrl;
  body.alt = `${series.cn} ${model.name}`;
  body.decoding = 'async';
  stageEl.appendChild(body);

  const wheelScale = wheel ? (WHEELS.find((w) => w.key === wheel)?.overlay ?? 1) : 1;

  for (const g of geo) {
    const w = document.createElement('img');
    w.className = 'cc-wheel';
    w.src = wheelUrl;
    w.alt = '';
    w.setAttribute('aria-hidden', 'true');
    w.style.left = `${g.x * 100}%`;
    w.style.top = `${g.y * 100}%`;
    w.style.width = `${g.r * 2 * wheelScale * 100}%`;
    stageEl.appendChild(w);
  }

  host.replaceChildren(wrap);

  const stage = host.closest('.cfg-stage');
  if (stage) {
    stage.classList.add('is-photo');
    // 从车体图左上角取样背景色，把舞台刷成同一颜色，消除图片与容器的色差
    const paintStage = () => {
      try {
        // 按原始分辨率截取左上角一小块，避免缩放插值混入车身颜色
        const c = document.createElement('canvas');
        c.width = 24;
        c.height = 24;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(body, 0, 0, 24, 24, 0, 0, 24, 24);
        const [r, g, b, a] = ctx.getImageData(3, 3, 1, 1).data;
        // 旧版本车体图是透明背景，取到 alpha=0 时保持 CSS 默认灰底
        if (a < 250) return;
        stage.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
      } catch {
        /* 取色失败就用 CSS 里的默认灰底 */
      }
    };
    if (body.complete && body.naturalWidth) paintStage();
    else body.addEventListener('load', paintStage, { once: true });
  }

  return wrap;
}

/**
 * 系列页 / 首页使用的车型实拍图。
 *
 * variant：
 *   'model'（默认）只认 `<系列>__<车型>` 的图；
 *   'hero'        主视觉位，优先 `<系列>__hero`，其次该车型图。
 * 缺图时显示占位块（已不再回退到 SVG 车模）。
 */
export function mountVisual(host, series, model, opts = {}, variant = 'model') {
  const own = pictureFor(series.id, model.key);
  const hero = variant === 'hero' ? pictureFor(series.id, 'hero') : null;
  const src = hero || own;
  return mountPhoto(host, src, `${series.cn} ${model.name}`);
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
