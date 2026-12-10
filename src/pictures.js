/**
 * 生成图片的自动索引。
 *
 * 素材约定（均由 scripts/comfy-batch.mjs 生成，也可手工放置）：
 *   body__<系列id>__<车型key>__<漆面key>.png   配置器车体（侧视、透明背景）
 *   wheel__<轮毂key>.png                       配置器轮毂（侧视、透明背景）
 *   <系列id>__<车型key>.png                    系列页车型照片
 *   <系列id>__hero.png                         系列主视觉
 *
 * geometry.json 记录每款车的两个车轮位置（按图像宽高归一化），
 * wheels.json   记录**每张车体图**自己的车轮位置（键为 "系列:车型:漆面"）。
 * 前端优先用逐图坐标，缺失时回退到按车型共享的 geometry.json，
 * 这样不同漆面之间的构图差异也能对齐。
 *
 * 构建时 Vite 会把这些图片打包成带 hash 的资源；
 * 缺少某类素材时对应查询返回 null，页面显示占位块。
 */
import geometryData from './assets/pictures/geometry.json';
import wheelData from './assets/pictures/wheels.json';

const files = import.meta.glob('./assets/pictures/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** 系列页车型照片：{ [seriesId]: { [modelKey]: url } }，主视觉的 key 为 'hero' */
const models = {};
/** 配置器车体：{ [seriesId]: { [modelKey]: { [paintKey]: url } } } */
const bodies = {};
/** 配置器轮毂：{ [wheelKey]: url } */
const wheels = {};

for (const [filePath, url] of Object.entries(files)) {
  const base = filePath.split('/').pop().replace(/\.(jpe?g|png|webp)$/i, '');

  if (base.startsWith('body__')) {
    const [, seriesId, modelKey, paintKey] = base.split('__');
    if (!seriesId || !modelKey || !paintKey) continue;
    ((bodies[seriesId] ||= {})[modelKey] ||= {})[paintKey] = url;
    continue;
  }

  if (base.startsWith('wheel__')) {
    const key = base.slice('wheel__'.length);
    if (key) wheels[key] = url;
    continue;
  }

  const sep = base.indexOf('__');
  if (sep < 1) continue;
  const seriesId = base.slice(0, sep);
  const modelKey = base.slice(sep + 2);
  if (!modelKey) continue;
  (models[seriesId] ||= {})[modelKey] = url;
}

/** 系列页车型照片；没有就返回 null */
export function pictureFor(seriesId, modelKey) {
  const group = models[seriesId];
  return group ? group[modelKey] || null : null;
}

/** 配置器车体图；没有就返回 null */
export function bodyFor(seriesId, modelKey, paintKey) {
  const byModel = bodies[seriesId];
  if (!byModel) return null;
  const byPaint = byModel[modelKey];
  return byPaint ? byPaint[paintKey] || null : null;
}

/** 配置器轮毂图；没有就返回 null */
export function wheelFor(wheelKey) {
  return wheels[wheelKey] || null;
}

/**
 * 车轮位置（归一化坐标），形如 [{x,y,r},{x,y,r}]
 * 优先返回该漆面对应的逐图坐标，没有则回退到车型级坐标。
 */
export function geometryFor(seriesId, modelKey, paintKey) {
  if (paintKey) {
    const exact = wheelData[`${seriesId}:${modelKey}:${paintKey}`];
    if (exact) return exact;
  }
  return geometryData[`${seriesId}:${modelKey}`] || null;
}

/** 是否具备合成条件 */
export function canCompose(seriesId, modelKey, paintKey, wheelKey) {
  return Boolean(
    bodyFor(seriesId, modelKey, paintKey) && wheelFor(wheelKey) && geometryFor(seriesId, modelKey, paintKey)
  );
}

/** 该系列是否有任何照片（用于决定是否整体启用照片模式） */
export function hasPictures(seriesId) {
  return Boolean(models[seriesId] && Object.keys(models[seriesId]).length);
}

/** 调试用：当前识别到的全部素材 */
export function allPictures() {
  return { models, bodies, wheels, geometry: geometryData, perImage: wheelData };
}
