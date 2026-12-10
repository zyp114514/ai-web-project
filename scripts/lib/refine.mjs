/**
 * 局部收敛：在给定圆心/半径附近搜索，使「轮胎外缘的环内外对比度」最大。
 *
 * 用于修正接地圆法系统性偏大的问题：只允许半径在 [0.78, 1.02] 倍内缩小、
 * 圆心在 ±24px 内微移，因此不会跳到轮拱或保险杠上。
 */
export function refineWheelLocal(img, guess) {
  const { width, height, data } = img;
  const lum = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  const ANGLES = 60;
  const cos = new Float32Array(ANGLES);
  const sin = new Float32Array(ANGLES);
  let n = 0;
  for (let i = 0; i < ANGLES; i++) {
    const a = (i / ANGLES) * Math.PI * 2;
    const s = Math.sin(a);
    if (s > 0.65) continue; // 跳过贴地/阴影一侧
    cos[n] = Math.cos(a);
    sin[n] = s;
    n++;
  }

  const score = (cx, cy, r) => {
    let sum = 0;
    let good = 0;
    let total = 0;
    for (let i = 0; i < n; i++) {
      let inside = 255;
      for (let t = -2; t <= 2; t++) {
        const x = Math.round(cx + cos[i] * (r + t));
        const y = Math.round(cy + sin[i] * (r + t));
        if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) continue;
        const v = lum[y * width + x];
        if (v < inside) inside = v;
      }
      const outer = [];
      for (let t = 4; t <= 7; t++) {
        const x = Math.round(cx + cos[i] * (r + t));
        const y = Math.round(cy + sin[i] * (r + t));
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        outer.push(lum[y * width + x]);
      }
      if (inside === 255 || !outer.length) continue;
      outer.sort((a, b) => a - b);
      const ref = outer[outer.length >> 1];
      const contrast = ref - inside;
      total++;
      if (contrast > 0) {
        sum += Math.min(contrast, 80);
        good++;
      }
    }
    return total ? (sum / total) * (good / total) : 0;
  };

  let best = { cx: guess.cx, cy: guess.cy, r: guess.r, score: -1 };
  const rMin = Math.round(guess.r * 0.78);
  const rMax = Math.round(guess.r * 1.02);

  for (let cx = Math.round(guess.cx) - 24; cx <= Math.round(guess.cx) + 24; cx += 2) {
    for (let cy = Math.round(guess.cy) - 24; cy <= Math.round(guess.cy) + 24; cy += 2) {
      for (let r = rMin; r <= rMax; r += 1) {
        const s = score(cx, cy, r);
        if (s > best.score) best = { cx, cy, r, score: s };
      }
    }
  }
  return best;
}
