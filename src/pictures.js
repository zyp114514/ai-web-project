/**
 * 生成图片的自动索引。
 *
 * 约定：把图片放在 src/assets/pictures/，文件名 `<系列id>__<车型key>.jpg`
 * （每个系列还可以有一张 `<系列id>__hero.jpg` 作为主视觉）。
 *
 *   m__M3.jpg        → M 系列的 M3
 *   m__hero.jpg      → M 系列主视觉
 *
 * 由 scripts/comfy-gen.ps1 生成，或手工放置。构建时 Vite 会把这些图打包成带 hash 的资源；
 * 如果目录为空或还没有生成任何图，这里就是空表，页面会自动回退到 SVG 车模。
 */

const files = import.meta.glob('./assets/pictures/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** { [seriesId]: { [modelKey]: url } }，主视觉的 key 为 'hero' */
const index = {};

for (const [filePath, url] of Object.entries(files)) {
  const base = filePath.split('/').pop().replace(/\.(jpe?g|png|webp)$/i, '');
  const sep = base.indexOf('__');
  if (sep < 1) continue;
  const seriesId = base.slice(0, sep);
  const modelKey = base.slice(sep + 2);
  if (!modelKey) continue;
  (index[seriesId] ||= {})[modelKey] = url;
}

/** 取某系列某车型的图片；没有就返回 null */
export function pictureFor(seriesId, modelKey) {
  const group = index[seriesId];
  if (!group) return null;
  return group[modelKey] || null;
}

/** 该系列是否有任何图片（用于决定是否整体启用照片模式） */
export function hasPictures(seriesId) {
  return Boolean(index[seriesId] && Object.keys(index[seriesId]).length);
}

/** 调试用：当前识别到的全部图片 */
export function allPictures() {
  return index;
}
