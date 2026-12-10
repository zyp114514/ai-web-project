# BMW 系列体验馆

一个以宝马各系列汽车为主题的多页面展示网站。**每个系列都有独立的主题**（配色、字体、圆角、动效节奏各不相同），页面间跳转时主题随之延续。

项目使用 Vite 与原生 JavaScript 构建，产物为纯静态文件，部署后无需 Node.js 运行环境。

---

## 快速开始

```bash
npm install      # 仅在开发与构建时需要
npm run dev      # 本地开发预览（支持热更新）
npm run build    # 构建到 dist/
npm run preview  # 预览构建结果
```

> 构建产物为多页面站点，各页面共用 `dist/assets/` 下的 JS 与 CSS。
> 由于使用 ES Module 与相对路径资源，请**通过 HTTP 访问**（`npm run preview` 或任意静态服务器）。
> 直接以 `file://` 双击打开会被浏览器的模块跨域限制拦截，页面会提示改用静态服务器。

### 使用 `npx serve` 时的注意事项

`serve` 默认开启 `cleanUrls`，会把 `/booking.html?x=1` 以 **301** 重定向到 `/booking`，
而该重定向**不携带查询串**，导致页面参数丢失。

项目已在 `public/serve.json` 中关闭该行为，构建时会被复制到 `dist/`：

```bash
npx serve dist        # 直接以 .html 路径提供，参数不丢失
```

此外，站内所有带参数的链接都采用「query + hash 双写」（`layout.js` 的 `urlWithParams()`），
接收页面在查询串缺失时回退读取 hash。因此即使换用其他会重定向的静态服务器，配置传递依然可用。

## 页面结构

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 首页 | `index.html` | 按系列切换的主视觉文案 + 车型 Coverflow（自动轮播、按钮切换）、系列切换器、六大系列入口、技术亮点、购车流程 |
| 系列总览 | `series.html` | 系列卡片、选型参考、全系车型参数总表 |
| 系列详情 ×6 | `series/{m,i,x,classic,z,alpine}.html` | 每个系列独立一页：设计语言、车型明细、核心技术、配色由来、前后翻页 |
| 配置器 | `configurator.html` | 系列 / 车型 / 8 种漆面 / 3 种轮毂，实时重绘并生成配置单 |
| 预约试驾 | `booking.html` | 独立页面，手机号与邮箱双重联系方式，含完整校验与联动 |
| 品牌历史 | `heritage.html` | 1916 → 2025 时间线、设计基因、代表车型 |
| 到店与常见问题 | `dealers.html` | 12 个城市门店筛选、常见问题、到店流程 |

页面之间通过 URL 参数传递上下文：

```
configurator.html?series=x&paint=isle&wheel=19
booking.html?series=x&model=X7&paint=isle
series/m.html                             # 系列页自带主题
```

## 六大系列与主题

| 系列 | 主题语言 | 主色 | 字体气质 |
| --- | --- | --- | --- |
| M 系列（M Power） | 暗夜竞速，斜切标题、红色三角标 | 熔岩红 `#e22718` | 等宽粗体、节奏偏快 |
| i 系列（Neue Klasse） | 湖畔未来，玻璃拟态、柔和光晕 | 薄荷青 `#00c9b7` | 细体、大圆角 22px |
| X 系列（SAV） | 荒野远征，沙岩暖褐、斜体标题 | 琥珀橙 `#e8a13c` | 衬线斜体 |
| 3 / 5 / 7 系（Core） | 古典优雅，米白纸面、书籍排版 | 宝马蓝 `#1c69d4` | 衬线与小体大写 |
| Z 系列（Roadster） | 日落海岸，薰衣草紫、全圆角 | 玫瑰粉 `#f28fa8` | 极细体、胶囊按钮 |
| Alpina | 森林会所，深绿绒面、金色细线 | 金 `#d6b777` | 经典衬线 |

品牌主色与 M 三色条参考宝马官方规范（[M 配色来源](https://www.bmwblog.com/2020/03/09/the-true-story-behind-the-meaning-of-the-bmw-m-colors/)）：`#0066b1` / `#1c69d4` / `#e22718`。

## 主要功能

- **主题切换**：整站 CSS 变量一次性替换；首页可按 `1`–`6` 快速切换系列
- **首屏 Coverflow**：左侧文案随系列切换（系列名、英文名、标语、车型概览），右侧为同系列车型的 3D 卡片流
  - 当前卡片边框与光晕跟随系列主题色
  - 每 4.2 秒自动切换，悬停 / 聚焦时暂停
  - 左右按钮、指示点与点击侧边卡片均可切换，点击当前卡片进入车型详情
  - 切换系列时文案与卡片流一起重建
- **实拍车辆图**：全部由 ComfyUI 生成，覆盖 23 款车与 8 种漆面
- **车身配置器**：8 种漆面与 3 种轮毂自由组合，实时重绘，可将配置带入预约
- **预约表单**
  - 手机号：11 位长度与号段校验
  - 邮箱：格式校验、长度限制与临时邮箱拦截
  - 系列 → 车型、城市 → 门店联动
  - 日期范围与周一休息日限制，时间段可选
  - 三种试驾方案，赛道方案需持有效驾驶证
  - 提交后回显脱敏联系方式与预约编号
- **门店页面**：按城市筛选、一键复制邮箱、电话号码可直接拨号
- **响应式布局**：桌面 / 平板 / 手机三档，支持 `prefers-reduced-motion`

## 目录结构

```
├── index.html              页面入口（根目录 6 个）
├── series.html
├── configurator.html
├── booking.html
├── heritage.html
├── dealers.html
├── series/                 6 个系列详情页（子目录，<html data-base="../">）
├── templates/              生成系列页的模板（不参与构建）
├── docs/                   出图记录等文档
├── scripts/
│   ├── gen-series.mjs      从模板批量生成系列页
│   ├── check-links.mjs     链接自检
│   ├── comfy-gen.ps1       本机 ComfyUI 出图
│   ├── preview-draft.mjs   车模草稿预览（开发用）
│   └── compare-drafts.mjs  多方案对比图（开发用）
├── vite.config.js          多入口配置与 HTML 自动扫描
└── src/
    ├── pages/              各页面入口脚本
    ├── shared.js           共用：主题、车模、导航、toast
    ├── layout.js           共用：导航与页脚、面包屑、站点根前缀 url()
    ├── pictures.js         图片索引（车体 / 轮毂 / 车型图 / 轮位坐标）
    ├── data.js             六大系列数据与主题定义
    ├── site.js             门店、常见问题、技术点、购车流程
    ├── style.css           主题化样式（共用）
    └── assets/pictures/    可选：车辆实拍图
```

### 相对路径约定

站点采用相对路径，以便部署到任意子目录，因此**页面所在层级决定链接前缀**：

- 根目录页面：`<html data-base="./">`（默认值，可省略）
- `series/` 下页面：`<html lang="zh-CN" data-base="../">`

`layout.js` 中的 `url()` 会读取 `data-base` 后再拼接链接。新增子目录页面时须补上该属性，否则导航将返回 404。修改后可运行 `npm run check:links` 自检。

## 车辆图片（必须）

站点的车辆图像**全部来自 ComfyUI 生成的图片**，项目中已不再包含任何 SVG 车模；
缺图时页面显示占位块而不是绘制替代图形。生成脚本见 `scripts/comfy-batch.mjs`。

**前置条件**：ComfyUI 已启动，且已安装 Qwen-Image 2.1 扩散模型、Qwen3-VL 文本编码器与对应 VAE。

### 配置器：车体与轮毂分开生成

配置器要覆盖「车型 × 漆面 × 轮毂」的全部组合，逐一生成代价过高，因此拆成两类素材：

| 素材 | 数量 | 说明 |
| --- | --- | --- |
| 车体 `body__<系列>__<车型>__<漆面>.png` | 23 × 8 = 184 | 正侧视图，统一灰底，**不做任何后期改图** |
| 轮毂 `wheel__<尺寸>.png` | 3 | 正侧视图，透明背景，含刹车盘与卡钳细节 |

车体图直接使用生成结果，提示词里要求纯灰背景与完整的车窗玻璃；
页面读取图片左上角像素，把舞台刷成同一灰色，两者无接缝。

轮毂叠放位置在 `src/assets/pictures/`，由 `scripts/geometry-per-image.mjs` 生成：

| 文件 | 粒度 | 用途 |
| --- | --- | --- |
| `wheels.json` | **每张车体图**（184 条） | 前端主用 |
| `geometry.json` | 每个车型 | 兜底 |

**每张图的车辆位置都不一样**（平移、缩放都有差异），所以不能整车型共用一组坐标。
但同一车型各漆面的结构一致，于是按「相对车身包围盒的比例」来换算：

1. 对每张图求车身包围盒（只依赖与纯色背景的色差，与车漆明暗无关）；
2. 每个车型取检测置信度最高的 3 张，把绝对轮位换算成相对包围盒的比例后取中位数；
3. 用这组比例配合每张图各自的包围盒，反算出该图的绝对坐标。

车轮本身由 `scripts/lib/ground.mjs` 定位：车轮是唯一贴着地面的圆形结构，
圆心高度 = 地面线 − 半径，横向在半径窄带内扫描，用「圆周梯度 + 内外明暗对比 +
内部暗度」评分排除保险杠、车灯等伪圆。

接地法给出的半径会系统性偏大，因此再用 `scripts/lib/refine.mjs` 做局部收敛：
只允许半径缩小、圆心微移，以「轮胎外缘环内比环外暗」的对比度收敛到真实边缘。

最后做一致性校验：某张图的直接测量结果若与「同车型基准按包围盒换算」的位置
相差超过 30px，判定该张测错（常见于深色漆把左轮量到车尾），改用基准换算值。
当前 184 张中约 29 张走这条回退路径。

```bash
node scripts/geometry-per-image.mjs   # 重新生成两个 json
node scripts/check-wheels.mjs         # 检查坐标是否落在合理区间
```

轮毂中心的徽标**不由模型绘制**（生成的字标几乎必然出错），而是用
`scripts/bake-wheel-logo.mjs` 直接绘制进轮毂 PNG 的中心。
运行时不再叠加任何矢量素材，放大也不失真。

三种轮毂的区分不止辐条数量：叠放系数按 `overlay` 分别为 1.0 / 1.015 / 1.03，
只放大不缩小（车体图本身画有轮胎，缩小会露出一圈黑边）。

```bash
node scripts/comfy-batch.mjs --kind=wheel          # 先出 3 张轮毂
node scripts/comfy-batch.mjs --kind=body           # 车体（可断点续跑）
node scripts/comfy-batch.mjs --kind=body --limit=8 # 试跑若干张
```

### 其他页面

```bash
node scripts/comfy-batch.mjs --kind=model   # 系列页车型卡片（3/4 视图），23 张
node scripts/comfy-batch.mjs --kind=hero    # 系列主视觉，6 张，44 步 / 1280×720
```

主视觉与车型图保留影棚/环境氛围背景（不做纯色处理），提示词里明确要求
双肾格栅、细长 LED 大灯与霍氏弯角，并排除任何品牌标识与文字。

图片写入 `src/assets/pictures/`，重新 `npm run build` 后生效。
配置器与预约预览在有车体、轮毂、坐标三者时才走合成，否则显示占位块。

> 在沙箱环境中须以 `& <脚本路径>` 于当前会话执行；`pwsh -File xxx.ps1` 会因无法创建子进程而被拒绝。

提示词、采样参数与迭代记录见 [`docs/comfyui-notes.md`](docs/comfyui-notes.md)。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建到 `dist/` |
| `npm run preview` | 预览构建结果 |
| `npm run gen:series` | 由模板重新生成 6 个系列页 |
| `npm run check:links` | 检查全部页面链接是否有效 |

## 技术说明

- Vite 多入口打包，`vite.config.js` 自动扫描根目录与 `series/` 下的 HTML 文件
- 各页面共用同一份 CSS 与公共 JS chunk，页面切换时不重复下载
- **车辆图像全部为 ComfyUI 生成的位图**，项目中不含任何 SVG 车模
- 配置器用车体图与轮毂图按 `geometry.json` 的坐标合成，徽标已烘焙进轮毂 PNG
- 表单为纯前端演示，不发送、不存储任何数据

## 免责声明

本站为个人学习作品，与 BMW AG 无隶属关系。BMW、M、Alpina 等名称与商标归其各自所有者所有。
