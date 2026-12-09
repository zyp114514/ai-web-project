# BMW 系列体验馆

一个以宝马各系列汽车为主题的多页面展示网站。**每个系列都有独立的主题**（配色、字体、圆角、动效节奏都不同），页面间跳转时主题会延续。

使用 Vite + 原生 JS 构建，产物是**纯静态文件**，不需要 Node.js 即可运行：放到任意静态服务器即可（或本地起一个静态服务打开）。

## 快速开始

```bash
npm install      # 仅开发时需要
npm run dev      # 本地开发预览（热更新）
npm run build    # 构建到 dist/
npm run preview  # 预览构建结果
```

> 构建产物是多页面站点，各页面共用 `dist/assets/` 下的 JS / CSS。
> 因为用了 ES Module 与相对路径资源，请**通过 HTTP 访问**（如 `npm run preview` 或任意静态服务器），
> 直接在 `file://` 下双击打开会因浏览器的模块跨域限制而无法加载。

## 用图生模型生成车辆图片（可选）

站点默认使用**纯 SVG 车模，零图片依赖**。如果你接入了图生模型（本项目按火山方舟 Seedream 的接口写好），可以生成真实感的车辆图片：页面会**自动优先使用图片**，某一台车没有对应图片时自动回退到 SVG，图片加载失败也会回退，不会出现破图。

**1. 设置密钥**（只通过环境变量传入，不写进仓库；`.env` 已被忽略）

```powershell
$env:ARK_API_KEY = "你的火山方舟 API Key"
```

```bash
export ARK_API_KEY="你的火山方舟 API Key"
```

**2. 先看会生成什么**（不需要密钥也能跑，用来确认提示词与数量）

```bash
npm run images:dry
```

**3. 正式生成**

```bash
npm run images                        # 全部车型 + 每系列一张主视觉
npm run images -- --series=m,x        # 只生成指定系列
npm run images -- --only-hero         # 只生成主视觉（最省额度）
npm run images -- --force             # 覆盖已有文件
```

**4. 重新构建**

```bash
npm run build
```

图片写入 `src/assets/pictures/`，命名 `<系列id>__<车型key>.jpg`（主视觉为 `<系列id>__hero.jpg`），构建时由 Vite 打包成带 hash 的资源。

**关于提示词**：`scripts/gen-images.mjs` 里有两张表——`MOOD`（每个系列的视觉基调）和 `BODY_PHRASE`（六种车身的描述），并按车漆色生成中文颜色名。提示词刻意要求**不出现真实品牌标志与文字**，因为图生模型画车标经常画歪、出现乱码。想调整风格直接改这两张表即可。

**成本提醒**：默认大约 24 张（6 系列的全部车型 + 6 张主视觉）。建议先用 `--only-hero` 或 `--series=` 试水。

**模型 ID**：以你账号实际开通的为准（控制台「模型广场 / 开通管理」可查），可用 `SEEDREAM_MODEL` 环境变量覆盖脚本里的默认值。

## 页面结构

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 首页 | `index.html` | 主视觉 + 系列切换器、六大系列入口、技术亮点、购车流程 |
| 系列总览 | `series.html` | 全部系列卡片 + 选择建议 + 全部车型参数总表 |
| 系列详情 ×6 | `series/{m,i,x,classic,z,alpine}.html` | 每个系列独立一页：设计语言、车型明细、系列签名、配色解读、前后翻页 |
| 配置器 | `configurator.html` | 系列 / 车型 / 8 种漆面 / 3 种轮毂，实时重绘并生成配置单 |
| 预约试驾 | `booking.html` | **独立页面**，手机号 + 邮箱双联系方式，含完整校验与联动 |
| 品牌历史 | `heritage.html` | 1916→2025 时间线、设计基因、代表车型 |
| 到店与 FAQ | `dealers.html` | 12 城市门店筛选、常见问题、到店流程 |

页面之间通过 URL 参数传递上下文，例如：

```
configurator.html?series=x&paint=isle&wheel=19
booking.html?series=x&model=X7&paint=isle
series/m.html        （系列页自带主题）
```

## 六大系列与主题

| 系列 | 主题语言 | 主色 | 字体气质 |
| --- | --- | --- | --- |
| M 系列（M Power） | 暗夜竞速，斜切标题、红色三角标 | 熔岩红 `#e22718` | 等宽粗体、快节奏 |
| i 系列（Neue Klasse） | 湖畔未来，玻璃拟态、柔和光晕 | 薄荷青 `#00c9b7` | 细体、大圆角 22px |
| X 系列（SAV） | 荒野远征，沙岩暖褐、斜体标题 | 琥珀橙 `#e8a13c` | 衬线斜体 |
| 3 / 5 / 7 系（Core） | 古典优雅，米白纸面、书籍排版 | 宝马蓝 `#1c69d4` | 衬线 + 小体大写 |
| Z 系列（Roadster） | 日落海岸，薰衣草紫、全圆角 | 玫瑰粉 `#f28fa8` | 极细体、胶囊按钮 |
| Alpina | 森林会所，深绿绒面、金色细线 | 金 `#d6b777` | 经典衬线 |

品牌主色与 M 三色条参考宝马官方规范（[M 配色来源](https://www.bmwblog.com/2020/03/09/the-true-story-behind-the-meaning-of-the-bmw-m-colors/)）：`#0066b1` / `#1c69d4` / `#e22718`。

## 主要功能

- **主题切换**：整站 CSS 变量一次替换；首页可按 `1`–`6` 快速切换系列
- **纯 SVG 车模**：6 种车身轮廓（轿车 / 跑车 / 旅行车 / SUV / 掀背 / 敞篷），零图片依赖
- **车身配置器**：8 漆面 × 3 轮毂，实时重绘，可带着配置跳转预约
- **预约表单**（`booking.html`）
  - 手机号：11 位 + 号段校验
  - 邮箱：格式校验 + 长度限制 + 临时邮箱拦截
  - 系列 → 车型、城市 → 门店联动
  - 日期范围 / 周一休息 / 三个月内限制，时间段可选
  - 三种试驾方案，赛道方案需有效驾照
  - 提交后回显脱敏联系方式与预约编号
- **门店页**：按城市筛选、一键复制邮箱、门店电话可拨号
- **响应式**：桌面 / 平板 / 手机三档布局，支持 `prefers-reduced-motion`

## 目录结构

```
├── index.html              页面入口（根目录 7 个）
├── series.html
├── configurator.html
├── booking.html
├── heritage.html
├── dealers.html
├── series/                 6 个系列详情页
├── templates/              生成系列页的模板（不参与构建）
├── scripts/gen-series.mjs  从模板批量生成系列页
├── vite.config.js          多入口配置 + 自动扫描 html
└── src/
    ├── pages/              各页面入口脚本
    │   ├── home.js
    │   ├── series.js
    │   ├── series-detail.js
    │   ├── configurator.js
    │   ├── booking.js
    │   ├── heritage.js
    │   └── dealers.js
    ├── shared.js           共用：主题、车模、导航、toast
    ├── layout.js           共用：导航与页脚 HTML、面包屑
    ├── data.js             六大系列数据与主题定义
    ├── site.js             门店、FAQ、技术点、购车流程
    ├── car.js              SVG 车身渲染引擎
    └── style.css           主题化样式（共用）
```

## 技术说明

- Vite 多入口打包，`vite.config.js` 自动扫描根目录与 `series/` 下的 HTML
- 各页面共用同一份 CSS 与公共 JS chunk，页面切换不重复下载
- 车模是纯 SVG 路径 + 渐变，换色只改渐变 `stop`，不请求任何资源
- 表单为**纯前端演示**，不发送、不存储任何数据

## 免责声明

本站为个人学习作品，与 BMW AG 无隶属关系。BMW、M、Alpina 等名称与商标归其各自所有者所有。
