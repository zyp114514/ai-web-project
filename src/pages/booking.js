import '../style.css';
import { SERIES, getSeries, $, pad, randomCode } from '../shared.js';
import { applyTheme, mountCar, toast, initNav, initReveal, hideBoot, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml } from '../layout.js';
import { CITY_STORES, CITIES } from '../site.js';
import { PALETTES, WHEELS } from '../data.js';

const params = new URLSearchParams(location.search);

const SLOTS = ['09:30', '10:30', '11:30', '13:30', '14:30', '15:30', '16:30', '17:30'];

const state = {
  seriesId: SERIES.some((s) => s.id === params.get('series')) ? params.get('series') : SERIES[0].id,
  modelKey: params.get('model') || '',
  city: params.get('city') && CITIES.includes(params.get('city')) ? params.get('city') : CITIES[0],
  paint: PALETTES.some((p) => p.key === params.get('paint')) ? params.get('paint') : PALETTES[0].key,
  wheel: WHEELS.some((w) => w.key === params.get('wheel')) ? params.get('wheel') : WHEELS[0].key,
  plan: 'standard',
};

const cur = () => getSeries(state.seriesId);
const curModel = () => {
  const s = cur();
  return s.models.find((m) => m.key === state.modelKey) || s.models[Math.min(1, s.models.length - 1)];
};

/* ------------------------------------------------------------------ */
/* 选项联动                                                            */
/* ------------------------------------------------------------------ */

function fillSeries() {
  const sel = $('#fSeries');
  sel.replaceChildren(...SERIES.map((s) => new Option(s.cn, s.id)));
  sel.value = state.seriesId;
}

function fillModels() {
  const sel = $('#fModel');
  const s = cur();
  const chosen = curModel().key;
  sel.replaceChildren(...s.models.map((m) => new Option(m.name, m.key)));
  sel.value = chosen;
  state.modelKey = chosen;
}

function fillCities() {
  const sel = $('#fCity');
  sel.replaceChildren(...CITIES.map((c) => new Option(c, c)));
  sel.value = state.city;
  fillDealers();
}

function fillDealers() {
  const sel = $('#fDealer');
  const stores = CITY_STORES[state.city] || [];
  sel.replaceChildren(...stores.map((s) => new Option(`${s.name} · ${s.tag}`, s.name)));
}

function fillSlots() {
  const sel = $('#fSlot');
  sel.replaceChildren(...SLOTS.map((t) => new Option(t, t)));
  sel.value = '10:30';
}

function defaultDate() {
  // 默认明天；如果明天是周一（部分门店休息），顺延到周二
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 1) d.setDate(d.getDate() + 1);
  return d;
}

function toDateInput(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function setDateBounds() {
  const input = $('#fDate');
  const min = new Date();
  input.min = toDateInput(min);
  const max = new Date();
  max.setMonth(max.getMonth() + 3);
  input.max = toDateInput(max);
  if (!input.value) input.value = toDateInput(defaultDate());
}

/* ------------------------------------------------------------------ */
/* 预览                                                               */
/* ------------------------------------------------------------------ */

function renderPreview() {
  const series = cur();
  const model = curModel();
  applyTheme(series);
  const svg = mountCar($('#previewCar'), series, model, { palette: state.paint, wheel: state.wheel });
  if (svg) svg.classList.add('car-enter');
  $('#previewBadge').textContent = model.name;
}

/* ------------------------------------------------------------------ */
/* 校验                                                               */
/* ------------------------------------------------------------------ */

const NAME_RE = /^[\u4e00-\u9fa5A-Za-z·\s]{2,20}$/;
const PHONE_RE = /^1[3-9]\d{9}$/;
// 常见邮箱格式：本地部分 + @ + 域名主体 + . + 顶级域
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

const DISPOSABLE = ['mailinator.com', 'tempmail.com', 'guerrillamail.com', '10minutemail.com'];

const RULES = {
  fName: (v) => {
    const s = v.trim();
    if (!s) return '请填写姓名';
    if (!NAME_RE.test(s)) return '姓名需为 2–20 个中英文字符及空格';
    return '';
  },
  fPhone: (v) => {
    const s = v.replace(/[\s-]/g, '');
    if (!s) return '请填写手机号';
    if (!/^\d{11}$/.test(s)) return '手机号应为 11 位数字';
    if (!PHONE_RE.test(s)) return '请填写有效的中国大陆手机号（13–19 开头）';
    return '';
  },
  fEmail: (v) => {
    const s = v.trim();
    if (!s) return '请填写邮箱';
    if (s.length > 254) return '邮箱地址过长';
    if (!EMAIL_RE.test(s)) return '邮箱格式不正确，示例：name@example.com';
    const domain = s.split('@')[1].toLowerCase();
    if (DISPOSABLE.includes(domain)) return '请使用常用邮箱，暂不支持临时邮箱';
    return '';
  },
  fSeries: (v) => (v ? '' : '请选择系列'),
  fModel: (v) => (v ? '' : '请选择车型'),
  fCity: (v) => (v ? '' : '请选择城市'),
  fDealer: (v) => (v ? '' : '请选择门店'),
  fDate: (v) => {
    if (!v) return '请选择到店日期';
    const d = new Date(`${v}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '日期格式不正确';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d < today) return '请选择今天或之后的日期';
    if (d.getDay() === 1) return '周一为门店休息日，请选择其他日期';
    const max = new Date();
    max.setMonth(max.getMonth() + 3);
    if (d > max) return '最多可预约 3 个月内的日期';
    return '';
  },
  fSlot: (v) => (!v ? '请选择时间段' : ''),
  fAgree: (_, input) => (input.checked ? '' : '请先勾选同意'),
};

function setError(id, msg) {
  const input = $(`#${id}`);
  const err = $(`.err[data-for="${id}"]`);
  if (err) err.textContent = msg || '';
  const field = input?.closest('.field');
  field?.classList.toggle('has-error', Boolean(msg));
  field?.classList.toggle('has-ok', !msg && Boolean(input?.value));
  if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}

function validate(id) {
  const input = $(`#${id}`);
  const rule = RULES[id];
  if (!input || !rule) return true;
  return setError(id, rule(input.value, input));
}

/* ------------------------------------------------------------------ */
/* 提交                                                               */
/* ------------------------------------------------------------------ */

function maskPhone(p) {
  return p.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
}

function maskEmail(e) {
  const [name, domain] = e.split('@');
  if (name.length <= 2) return `${name[0]}***@${domain}`;
  return `${name.slice(0, 2)}***@${domain}`;
}

const PLAN_TEXT = {
  standard: '标准试驾 · 约 45 分钟',
  extended: '城市环线试驾 · 约 2 小时',
  track: '赛道体验日 · 需提前评估',
};

function submit(e) {
  e.preventDefault();
  const result = $('#formResult');
  result.textContent = '';

  let firstBad = null;
  let ok = true;
  for (const id of Object.keys(RULES)) {
    const good = validate(id);
    if (!good) {
      ok = false;
      firstBad = firstBad || $(`#${id}`);
    }
  }

  if (!ok) {
    result.innerHTML = '仍有若干项未填写完整，请检查标红的字段后重新提交。';
    firstBad?.focus();
    firstBad?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const name = $('#fName').value.trim();
  const phone = $('#fPhone').value.replace(/[\s-]/g, '');
  const email = $('#fEmail').value.trim();
  const city = $('#fCity').value;
  const dealer = $('#fDealer').value;
  const dateVal = $('#fDate').value;
  const slot = $('#fSlot').value;
  const plan = state.plan;
  const cert = $('#fCert').value;
  const note = $('#fNote').value.trim();

  const series = cur();
  const model = curModel();
  const d = new Date(`${dateVal}T00:00:00`);
  const when = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 ${slot}`;
  const code = `BMW-${randomCode(8)}`;

  // 赛道体验日需要有效驾照
  if (plan === 'track' && cert !== 'valid') {
    result.innerHTML = `<b>赛道体验日暂无法预约。</b><br />该方案需持有效驾驶证，并由门店顾问提前评估。车型与时间已为您保留，可改选“标准试驾”。`;
    return;
  }

  const store = (CITY_STORES[city] || []).find((s) => s.name === dealer);

  result.innerHTML = `
    <b>预约已提交（演示）</b><br />
    ${name}，您预约试驾的车型为 <b>${series.cn} · ${model.name}</b>。<br />
    时间：${when}<br />
    门店：${city} · ${dealer}${store ? `（${store.addr}）` : ''}<br />
    方案：${PLAN_TEXT[plan]}<br />
    联系方式：手机 ${maskPhone(phone)} · 邮箱 ${maskEmail(email)}<br />
    确认函已“发送”至 ${email}（演示环境不会实际发出邮件）。<br />
    预约编号：<b>${code}</b>
    ${note ? `<br />备注：${note.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}` : ''}
  `;
  toast(`预约已提交 · ${code}`);
  result.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // 提交后写入地址栏，便于分享（纯前端，不存储）
  history.replaceState(null, '', `booking.html?series=${series.id}&model=${encodeURIComponent(model.key)}&city=${encodeURIComponent(city)}`);

  // 演示：清空联系方式，保留车型与门店
  $('#fPhone').value = '';
  $('#fEmail').value = '';
  $('#fAgree').checked = false;
  ['fPhone', 'fEmail', 'fAgree'].forEach((id) => {
    $(`#${id}`).closest('.field')?.classList.remove('has-ok', 'has-error');
    setError(id, '');
  });
}

/* ------------------------------------------------------------------ */
/* 初始化                                                             */
/* ------------------------------------------------------------------ */

function initPlan() {
  const hints = {
    standard: '到店后由顾问讲解车辆并陪同试驾，全程约 45 分钟。',
    extended: '含城市道路与高架路段，可体验能耗表现与补能流程，需提前一天预约。',
    track: '需持有效驾驶证并通过门店评估，定期举办，名额有限。',
  };
  document.querySelectorAll('#fPlan input[name="plan"]').forEach((r) =>
    r.addEventListener('change', () => {
      state.plan = r.value;
      $('#planHint').textContent = hints[state.plan];
    })
  );

  $('#fNote').addEventListener('input', (e) => {
    $('#noteCount').textContent = String(e.target.value.length);
  });
}

function initStepsMini() {
  $('#stepsMini').innerHTML = [
    { n: '01', t: '提交信息', d: '手机号与邮箱双重校验，任一有误即行提示。' },
    { n: '02', t: '顾问确认', d: '24 小时内电话确认时间，并通过邮箱发送确认函。' },
    { n: '03', t: '到店试驾', d: '请携带驾驶证，并于约定时间前 10 分钟到店签到。' },
  ]
    .map((s) => `<div class="point"><h4>${s.n} · ${s.t}</h4><p>${s.d}</p></div>`)
    .join('');
}

function boot() {
  mountChrome('booking');
  stampYear();

  applyTheme(cur());

  $('#crumbs').outerHTML = crumbsHtml([
    { label: '首页', href: 'index.html' },
    { label: '预约试驾' },
  ]);

  fillSeries();
  fillModels();
  fillCities();
  fillSlots();
  setDateBounds();
  renderPreview();
  initPlan();
  initStepsMini();

  // 联动
  $('#fSeries').addEventListener('change', (e) => {
    state.seriesId = e.target.value;
    state.modelKey = '';
    fillModels();
    renderPreview();
    validate('fModel');
  });
  $('#fModel').addEventListener('change', (e) => {
    state.modelKey = e.target.value;
    renderPreview();
  });
  $('#fCity').addEventListener('change', (e) => {
    state.city = e.target.value;
    fillDealers();
    validate('fDealer');
  });

  // 联动校验
  Object.keys(RULES).forEach((id) => {
    const input = $(`#${id}`);
    if (!input) return;
    const evt = input.tagName === 'SELECT' || input.type === 'checkbox' ? 'change' : 'input';
    input.addEventListener('blur', () => validate(id));
    input.addEventListener(evt, () => {
      const field = input.closest('.field');
      if (field?.classList.contains('has-error')) validate(id);
    });
  });

  $('#booking').addEventListener('submit', submit);

  initNav();
  initReveal();
  hideBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
