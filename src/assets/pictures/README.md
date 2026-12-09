此目录存放由 scripts/gen-images.mjs 生成的车辆图片。

命名约定：`<系列id>__<车型key>.jpg`，例如：
  m__M3.jpg      M 系列的 M3
  m__hero.jpg    M 系列主视觉

页面会优先使用这里的图片，没有对应图片时自动回退到 SVG 车模，
所以不生成图片也不影响站点正常运行。
