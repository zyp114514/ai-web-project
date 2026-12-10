import '../style.css';
import { getSeries, $, toast } from '../shared.js';
import { applyTheme, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, urlWithParams } from '../layout.js';
import { CITY_STORES, CITIES, FAQ } from '../site.js';

const state = { city: CITIES[0] };

const CITY_COORD = {
  北京: '39.90°N 116.40°E',
  上海: '31.23°N 121.47°E',
  广州: '23.13°N 113.26°E',
  深圳: '22.54°N 114.06°E',
  成都: '30.67°N 104.06°E',
  杭州: '30.27°N 120.15°E',
  重庆: '29.56°N 106.55°E',
  武汉: '30.59°N 114.30°E',
  西安: '34.34°N 108.94°E',
  南京: '32.06°N 118.79°E',
  长沙: '28.23°N 112.94°E',
  青岛: '36.06°N 120.38°E',
};

const SERVICE = [
  { n: '01', t: '签到与讲解', d: '出示驾驶证完成核验，顾问介绍车辆配置与试驾路线。' },
  { n: '02', t: '静态体验', d: '围绕座舱布局、空间表现、行李厢容积与车机系统，按客户关注重点进行演示。' },
  { n: '03', t: '动态试驾', d: '顾问陪同试驾，包含城市道路及起步、变道、制动等项目。' },
  { n: '04', t: '方案沟通', d: '如需进一步了解金融方案、置换政策与交付周期，可当场沟通。' },
];

function renderChips() {
  const wrap = $('#cityChips');
  wrap.replaceChildren(
    ...CITIES.map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `city-chip${c === state.city ? ' is-on' : ''}`;
      b.textContent = c;
      b.addEventListener('click', () => {
        state.city = c;
        document.querySelectorAll('.city-chip').forEach((x) => x.classList.toggle('is-on', x === b));
        renderStores();
      });
      return b;
    })
  );
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderStores() {
  const grid = $('#storeGrid');
  const stores = CITY_STORES[state.city] || [];
  grid.replaceChildren(
    ...stores.map((s) => {
      const card = document.createElement('article');
      card.className = 'store-card';
      card.innerHTML = `
        <span class="store-tag">${escapeHtml(s.tag)}</span>
        <h4>${escapeHtml(s.name)}</h4>
        <dl class="store-meta">
          <div class="row"><dt>地址</dt><dd>${escapeHtml(state.city)} · ${escapeHtml(s.addr)}</dd></div>
          <div class="row"><dt>电话</dt><dd><a href="tel:${escapeHtml(s.tel.replace(/[^\d+]/g, ''))}" style="text-decoration:none">${escapeHtml(s.tel)}</a></dd></div>
          <div class="row"><dt>邮箱</dt><dd>${escapeHtml(s.mail)}</dd></div>
          <div class="row"><dt>营业</dt><dd>${escapeHtml(s.hours)}</dd></div>
          <div class="row"><dt>坐标</dt><dd>${CITY_COORD[state.city] || '—'}</dd></div>
        </dl>
        <div class="store-actions">
          <a class="btn btn-sm btn-primary" href="${urlWithParams('booking.html', { city: state.city })}" data-store="${escapeHtml(s.name)}">预约到店</a>
          <button class="btn btn-sm btn-ghost" type="button" data-copy="${escapeHtml(s.mail)}">复制邮箱</button>
        </div>`;
      return card;
    })
  );

  grid.querySelectorAll('[data-copy]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        toast(`已复制邮箱：${text}`);
      } catch {
        toast(`邮箱：${text}`);
      }
    })
  );
}

function renderFaq() {
  $('#faq').replaceChildren(
    ...FAQ.map(
      (f, i) => {
        const d = document.createElement('details');
        d.className = 'faq-item';
        if (i === 0) d.open = true;
        d.innerHTML = `<summary>${escapeHtml(f.q)}</summary><p class="faq-a">${escapeHtml(f.a)}</p>`;
        return d;
      }
    )
  );
}

function renderService() {
  $('#serviceSteps').innerHTML = SERVICE.map(
    (s) => `<div class="step"><div class="n">${s.n}</div><h4>${s.t}</h4><p>${s.d}</p></div>`
  ).join('');
}

function boot() {
  mountChrome('dealers');
  stampYear();

  const series = getSeries(seriesFromUrl('x'));
  applyTheme(series);

  $('#crumbs').outerHTML = crumbsHtml([{ label: '首页', href: 'index.html' }, { label: '到店与常见问题' }]);

  const total = CITIES.reduce((n, c) => n + (CITY_STORES[c]?.length || 0), 0);
  $('#cityCount').textContent = String(CITIES.length);
  $('#storeCount').textContent = String(total);

  renderChips();
  renderStores();
  renderFaq();
  renderService();

  initNav();
  initReveal();
  hideBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
