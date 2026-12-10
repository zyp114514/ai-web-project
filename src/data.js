/**
 * BMW 系列数据
 * ---------------------------------------------------------------
 * 每个系列自带一套主题（配色、字体、氛围、动效节奏），
 * 页面会按照 series 读取 theme 注入 CSS 变量，形成不同的视觉气质。
 */

export const SERIES = [
  {
    id: 'm',
    code: 'M',
    name: 'M Power',
    cn: 'M 系列',
    tagline: '将赛道基因引入公路',
    color: '#e22718',
    page: 'm.html',
    /* 主题：暗夜竞速 —— 碳黑 + 熔岩红，等宽字体，快节奏斜切 */
    theme: {
      mode: 'dark',
      bg: '#08080a',
      bg2: '#121216',
      surface: '#16161b',
      surface2: '#1e1e25',
      line: 'rgba(255,255,255,.09)',
      text: '#f4f4f6',
      muted: '#9a9aa5',
      accent: '#e22718',
      accent2: '#1c69d4',
      onAccent: '#ffffff',
      glow: 'rgba(226,39,24,.42)',
      uiFont: "'Bahnschrift', 'Oswald', 'Segoe UI', sans-serif",
      textFont: "'Segoe UI', 'Microsoft YaHei', sans-serif",
      display: 'bold',
      radius: '2px',
      skew: '-9deg',
      speed: '.45s',
      aura1: 'rgba(226,39,24,.22)',
      aura2: 'rgba(28,105,212,.16)',
    },
    hero: {
      caption: 'M2 · M3 · M4 · M5 —— 每一款车型均承袭赛道基因',
      kicker: 'M 部门 · 始于 1972',
    },
    intro:
      'M 并非单纯的“高性能版本”，而是一种明确的造车取向：为驾驶者保留完整的车辆控制权，并将经赛道验证的技术原样移植至公路车型。',
    design: {
      title: '自赛道至街道：以减法完成设计',
      text: 'M 部门的设计原则是去除一切冗余。外扩的轮拱、加大的进气口、四出排气与碳纤维车顶，均服务于下压力与轻量化，而非装饰性诉求。',
      points: [
        { t: '双线格栅', d: 'M 车型的双肾格栅采用竖向双线结构，两侧进气口尺寸显著大于普通车型。' },
        { t: '外扩轮拱', d: '为容纳更宽的轮胎与更大尺寸的制动系统，翼子板相对车身前后各外扩数十毫米。' },
        { t: '碳纤维车顶', d: 'M3 与 M4 标配碳纤维车顶，在降低重心的同时减重 5 kg 以上。' },
      ],
    },
    paletteNote:
      'M 的经典配色源自 Motorsport 三色：浅蓝 #0066b1、深蓝 #1c69d4 与红 #e22718。三者最初分别对应宝马所在的巴伐利亚州与赛车运动，至今仍是 M 的身份标识。',
    models: [
      { key: 'M2', name: 'BMW M2 Coupé', desc: '后轮驱动、手动变速箱与直列六缸的组合，在紧凑车身中保留了纯粹的驾驶质感。', spec: '3.0L 直六 · 480 马力', body: 'coupe', color: '#b5121b', power: 480, torque: 550, accel: '4.1', top: 250, seats: 4 },
      { key: 'M3', name: 'BMW M3 Competition', desc: 'S58 双涡轮直列六缸，匹配 8 速 M Steptronic 变速箱，长期活跃于纽博格林北环赛道。', spec: '3.0L 双涡轮 · 510 马力', body: 'sedan', color: '#1f6feb', power: 510, torque: 650, accel: '3.9', top: 290, seats: 5 },
      { key: 'M4', name: 'BMW M4 CSL', desc: '轻量化车身、大型尾翼与碳纤维车顶，以圈速为唯一目标。', spec: '3.0L 双涡轮 · 550 马力', body: 'coupe', color: '#2a2a30', power: 550, torque: 650, accel: '3.7', top: 307, seats: 2 },
      { key: 'M5', name: 'BMW M5 Touring', desc: '插电式混合动力 V8 系统，在家庭使用与高性能输出之间取得罕见的平衡。', spec: '4.4L V8 插混 · 727 马力', body: 'wagon', color: '#6b7280', power: 727, torque: 1000, accel: '3.5', top: 305, seats: 5 },
    ],
    traits: [
      { t: 'M Drift Analyser', d: '记录每次漂移的角度与持续时间，将驾驶过程转化为可复盘的数据。' },
      { t: 'M xDrive', d: '四轮驱动与后轮驱动可一键切换，4WD 与 2WD 模式按需选择，完整保留驾驶乐趣。' },
      { t: 'M Carbon 套件', d: '碳纤维车顶、桶形座椅与陶瓷制动系统，每一克减重都具有意义。' },
    ],
    legend: { year: '1972', text: 'BMW Motorsport GmbH 成立，M 字母由此诞生。其初衷是将赛车技术引入公路车型。' },
  },
  {
    id: 'i',
    code: 'i',
    name: 'Neue Klasse',
    cn: 'i 系列',
    tagline: '以电力重塑驾驶乐趣',
    color: '#00c9b7',
    page: 'i.html',
    /* 主题：湖畔未来 —— 深邃墨绿蓝 + 薄荷青，圆角玻璃拟态，柔和动效 */
    theme: {
      mode: 'dark',
      bg: '#041015',
      bg2: '#071d24',
      surface: 'rgba(255,255,255,.045)',
      surface2: 'rgba(255,255,255,.08)',
      line: 'rgba(140,255,240,.14)',
      text: '#e9fbf8',
      muted: '#8fb6b8',
      accent: '#00c9b7',
      accent2: '#7cf2e0',
      onAccent: '#00201d',
      glow: 'rgba(0,201,183,.35)',
      uiFont: "'Bahnschrift', 'Segoe UI', sans-serif",
      textFont: "'Segoe UI', 'Microsoft YaHei', sans-serif",
      display: '300',
      radius: '22px',
      skew: '0deg',
      speed: '.8s',
      aura1: 'rgba(0,201,183,.2)',
      aura2: 'rgba(86,160,255,.14)',
    },
    hero: {
      caption: 'i3 · i4 · iX · i7 —— 零排放的巴伐利亚造物',
      kicker: '电驱 · 数字 · 可持续',
    },
    intro:
      'i 系列回应一个核心问题：当发动机不再发出轰鸣，驾驶乐趣自何而来。答案在于更直接的动力响应、更低的重心，以及一整套重新构想的人机座舱。',
    design: {
      title: '先做留白，再以光线点亮',
      text: 'i 系列的设计自“减少”入手：封闭式双肾格栅、齐平式门把手与隐藏式排气。由此省去的视觉元素，全部转化为光线——环绕光带、发光格栅边缘与迎宾光毯。',
      points: [
        { t: '封闭式双肾', d: '纯电车型无需进气，双肾格栅改为封闭结构并以光带勾勒，成为夜间的识别符号。' },
        { t: '齐平式门把手', d: '门把手与车身齐平，并随钥匙感应自动弹出，兼顾风阻表现与科技感。' },
        { t: '曲面双联屏', d: '12.3 英寸仪表与 14.9 英寸中控合为一整块曲面玻璃。' },
      ],
    },
    paletteNote:
      '薄荷青象征电流与清洁，深墨绿蓝则取自慕尼黑城南的湖水。i 系列有意回避“未来感即冷白”的成见，以带有温度的青色传达可持续理念。',
    models: [
      { key: 'i3', name: 'BMW i3', desc: '面向城市的紧凑型车型，是该系列首款纯电产品。', spec: 'eDrive · 286 马力', body: 'hatch', color: '#d8e6e4', power: 286, torque: 400, accel: '6.2', top: 180, seats: 5 },
      { key: 'i4', name: 'BMW i4 eDrive40', desc: '经典四门轿跑造型与纯电动力系统，续航里程 530 km。', spec: 'eDrive40 · 340 马力', body: 'coupe', color: '#7cf2e0', power: 340, torque: 430, accel: '5.7', top: 190, seats: 5 },
      { key: 'iX', name: 'BMW iX xDrive50', desc: '曲面双联屏与隐藏式门把手，座舱布局近似起居室。', spec: 'xDrive50 · 523 马力', body: 'suv', color: '#1c3b52', power: 523, torque: 765, accel: '4.6', top: 200, seats: 5 },
      { key: 'i7', name: 'BMW i7 M70', desc: '后排配备 31 英寸剧院屏幕，是纯电旗舰的豪华解决方案。', spec: 'M70 · 660 马力', body: 'sedan', color: '#0f2a3a', power: 660, torque: 1100, accel: '3.7', top: 250, seats: 5 },
    ],
    traits: [
      { t: 'Neue Klasse 技术', d: '第六代电驱单元与 800V 高压平台，充电 10 分钟可补充约 300 km 续航。' },
      { t: 'My Modes', d: 'Personal / Sport / Efficient / Expressive 四种模式，氛围灯与声浪随模式同步变化。' },
      { t: 'BMW Digital Key Plus', d: '以手机替代车钥匙，靠近自动解锁，离开自动落锁。' },
    ],
    legend: { year: '2011', text: 'BMW i 品牌发布，Project i 以 Born Electric 理念重新定义城市出行。' },
  },
  {
    id: 'x',
    code: 'X',
    name: 'SAV',
    cn: 'X 系列',
    tagline: '山河湖海，皆可抵达',
    color: '#d98a2b',
    page: 'x.html',
    /* 主题：荒野远征 —— 沙岩暖褐 + 琥珀橙，衬线大标题，颗粒纹理 */
    theme: {
      mode: 'dark',
      bg: '#140f0b',
      bg2: '#22180f',
      surface: 'rgba(255,240,220,.05)',
      surface2: 'rgba(255,240,220,.09)',
      line: 'rgba(217,138,43,.22)',
      text: '#f7efe3',
      muted: '#b9a58c',
      accent: '#e8a13c',
      accent2: '#8fb36b',
      onAccent: '#1a1108',
      glow: 'rgba(232,161,60,.32)',
      uiFont: "'Georgia', 'Source Han Serif SC', 'Songti SC', serif",
      textFont: "'Segoe UI', 'Microsoft YaHei', sans-serif",
      display: 'normal',
      radius: '4px',
      skew: '0deg',
      speed: '.7s',
      aura1: 'rgba(232,161,60,.2)',
      aura2: 'rgba(143,179,107,.14)',
    },
    hero: {
      caption: 'X1 · X3 · X5 · X7 —— 自城市至荒野',
      kicker: 'Sport Activity Vehicle',
    },
    intro:
      'X 系列源自一个大胆的设想：一款车型既可具备轿车般的高速稳定性，又能胜任非铺装路面。二十余年后，这一设想发展为全球销量最高的豪华 SAV 系列。',
    design: {
      title: '立姿稳固，方能行远',
      text: 'X 系列的比例语言强调“四轮贴地”：更高的离地间隙、更短的前后悬与更饱满的轮拱，使车身在视觉上具备凝重的体量感。',
      points: [
        { t: '高腰线', d: '腰线随离地间隙一同抬升，侧窗相应收窄，形成具有压迫感的肩部线条。' },
        { t: '直立双肾', d: 'X7 的双肾格栅尺寸为家族之最，前脸气势由此确立。' },
        { t: '黑色下包围', d: '自 X3 起标配的黑色轮眉与下护板，暗示其真实具备的越野能力。' },
      ],
    },
    paletteNote:
      '沙岩与琥珀色取自美国西南部的峡谷光线。X5 与 X7 的研发与市场重心均在北美，这一暖色调因而成为 X 系列的默认气质。',
    models: [
      { key: 'X1', name: 'BMW X1', desc: '紧凑的车身尺寸与灵活的空间布局，适合城市通勤场景。', spec: 'sDrive18i · 156 马力', body: 'suv', color: '#e8e3d8', power: 156, torque: 230, accel: '9.2', top: 205, seats: 5 },
      { key: 'X3', name: 'BMW X3 xDrive30i', desc: '系列中坚：表现均衡扎实，各项指标均无明显短板。', spec: 'xDrive30i · 245 马力', body: 'suv', color: '#5d6b4a', power: 245, torque: 400, accel: '7.2', top: 230, seats: 5 },
      { key: 'X5', name: 'BMW X5 xDrive40i', desc: '开创 SAV 品类的车型，兼顾公路行驶与越野能力。', spec: 'xDrive40i · 381 马力', body: 'suv', color: '#7b5a3a', power: 381, torque: 520, accel: '5.3', top: 250, seats: 5 },
      { key: 'X7', name: 'BMW X7 M60i', desc: '三排七座布局，体量宏大，姿态庄重。', spec: 'M60i V8 · 530 马力', body: 'suv', color: '#2c2a27', power: 530, torque: 750, accel: '4.7', top: 250, seats: 7 },
    ],
    traits: [
      { t: 'xDrive 全轮驱动', d: '以毫秒级完成扭矩分配，在湿滑路面上仍可保持车身稳定。' },
      { t: '越野模式', d: '岩石、沙地、涉水等多种地形模式，可一键切换。' },
      { t: 'Sky Lounge 全景天幕', d: '夜间行驶时，X7 的车顶呈现为一片发光的星空。' },
    ],
    legend: { year: '1999', text: '第一代 X5（E53）问世，BMW 以 SAV 一词开创了全新品类。' },
  },
  {
    id: 'classic',
    code: '3·5·7',
    name: 'Core',
    cn: '3 / 5 / 7 系',
    tagline: '七十年的巴伐利亚秩序',
    color: '#1c69d4',
    page: 'classic.html',
    /* 主题：古典优雅 —— 米白纸面 + 海军蓝，书籍排版风格 */
    theme: {
      mode: 'light',
      bg: '#f5f1e8',
      bg2: '#ebe4d6',
      surface: '#ffffff',
      surface2: '#f0ebe0',
      line: 'rgba(28,59,110,.16)',
      text: '#1b2637',
      muted: '#6d7686',
      accent: '#1c69d4',
      accent2: '#0d2b52',
      onAccent: '#ffffff',
      glow: 'rgba(28,105,212,.2)',
      uiFont: "'Georgia', 'Times New Roman', 'Songti SC', serif",
      textFont: "'Georgia', 'Songti SC', 'Microsoft YaHei', serif",
      display: 'normal',
      radius: '0px',
      skew: '0deg',
      speed: '.6s',
      aura1: 'rgba(28,105,212,.1)',
      aura2: 'rgba(140,110,60,.08)',
    },
    hero: {
      caption: '3 系 · 5 系 · 7 系 —— 每一代均定义所处时代',
      kicker: 'Hofmeister Kink · 1961 年至今',
    },
    intro:
      '若说 M 代表取向、i 代表未来，那么 3 / 5 / 7 系便是宝马的骨架。它们不以夸张取胜，而依托比例、姿态与一套延续六十年的设计语法。',
    design: {
      title: '克制的比例感',
      text: '自 Neue Klasse 起，宝马轿车的设计便遵循同一套比例规则：短前悬、长轴距、座舱后移。这套规则使每一代车型均可被迅速辨认，并经受住了时间的检验。',
      points: [
        { t: 'Hofmeister Kink', d: 'C 柱底部向前弯折的经典拐角，自 1961 年延续至今。' },
        { t: '长轴距', d: '前置后驱布局带来短前悬与长轴距，是运动化比例的根本。' },
        { t: '经典三厢', d: '引擎盖、座舱与行李厢三段分明，构成行政轿车的秩序感。' },
      ],
    },
    paletteNote:
      '宝马蓝 #1c69d4 是品牌历史最久、使用最持久的颜色，取自巴伐利亚州旗中的蓝色。页面以米白作底，有意避开现代界面常用的冷灰，使其阅读体验近似一本装帧考究的册页。',
    models: [
      { key: '3', name: 'BMW 3 系', desc: '运动轿车的标杆，半个多世纪以来的行业参照。', spec: '330i · 245 马力', body: 'sedan', color: '#1c69d4', power: 245, torque: 400, accel: '6.2', top: 250, seats: 5 },
      { key: '5', name: 'BMW 5 系', desc: '行政级轿车，在商务属性与驾驶乐趣之间取得恰当比例。', spec: '530Li · 258 马力', body: 'sedan', color: '#2b2f36', power: 258, torque: 400, accel: '6.7', top: 250, seats: 5 },
      { key: '7', name: 'BMW 7 系', desc: '旗舰豪华车型，后排乘客亦能清楚感知路面状况。', spec: '740Li · 381 马力', body: 'sedan', color: '#cdb68a', power: 381, torque: 520, accel: '5.4', top: 250, seats: 5 },
      { key: '8', name: 'BMW 8 系 Gran Coupé', desc: '四门轿跑车型，兼具优雅造型与强劲动力输出。', spec: '840i · 333 马力', body: 'coupe', color: '#f2f2f2', power: 333, torque: 500, accel: '5.0', top: 250, seats: 4 },
    ],
    traits: [
      { t: 'Hofmeister Kink', d: 'C 柱弯折自 1961 年延续至今，是辨识度最高的家族特征。' },
      { t: '双肾格栅', d: '自 1933 年 BMW 303 起，这对“肾形”格栅便成为品牌的图腾。' },
      { t: '驾驶乐趣', d: '前置后驱、接近 50:50 的前后配重与精准转向，即 Sheer Driving Pleasure 的具体含义。' },
    ],
    legend: { year: '1962', text: 'Neue Klasse 1500 登场，复兴了宝马的运动轿车基因，并奠定 3 系雏形。' },
  },
  {
    id: 'z',
    code: 'Z4',
    name: 'Roadster',
    cn: 'Z 系列',
    tagline: '敞篷驾驶，最为直接',
    color: '#c8413f',
    page: 'z.html',
    /* 主题：日落海岸 —— 薰衣草紫、玫瑰金，流线圆润 */
    theme: {
      mode: 'dark',
      bg: '#1a1020',
      bg2: '#2b1530',
      surface: 'rgba(255,225,240,.055)',
      surface2: 'rgba(255,225,240,.1)',
      line: 'rgba(255,180,200,.18)',
      text: '#fff4f7',
      muted: '#c3a3b4',
      accent: '#f28fa8',
      accent2: '#ffc48a',
      onAccent: '#2a1020',
      glow: 'rgba(242,143,168,.32)',
      uiFont: "'Segoe UI', 'Microsoft YaHei', sans-serif",
      textFont: "'Segoe UI', 'Microsoft YaHei', sans-serif",
      display: '200',
      radius: '999px',
      skew: '0deg',
      speed: '.9s',
      aura1: 'rgba(242,143,168,.22)',
      aura2: 'rgba(255,196,138,.16)',
    },
    hero: {
      caption: 'Z4 —— 为双人乘坐而设计的敞篷车型',
      kicker: 'Open Top · 1989 至今',
    },
    intro:
      '敞篷车型的乐趣不在于速度，而在于感官的全面开启：风、光线与路面信息之间的阻隔被逐层拆除。',
    design: {
      title: '为风塑形',
      text: 'Z 系列的比例近乎跑车教科书：长引擎盖、短车尾、座舱尽量后移。所有线条都指向同一动作——切开空气。',
      points: [
        { t: '长引擎盖', d: '前置后驱布局使车头足够修长，视觉重心自然向车尾转移。' },
        { t: '软顶敞篷', d: '织物软顶较硬顶更轻，可在 10 秒内完成开合。' },
        { t: '双座短车尾', d: '车尾较四门车型更为短促，整车姿态随之更为紧凑。' },
      ],
    },
    paletteNote:
      '日落海岸的配色灵感来自气温初降的傍晚：薰衣草紫的天光与玫瑰金的地平线。这也是 Z 系列最适合出现的时段。',
    models: [
      { key: 'Z3', name: 'BMW Z3', desc: '二十世纪九十年代的小型敞篷车型，曾于电影中登场。', spec: '1.9i · 140 马力', body: 'roadster', color: '#9aa7b0', power: 140, torque: 180, accel: '8.8', top: 215, seats: 2 },
      { key: 'Z4', name: 'BMW Z4 M40i', desc: '3.0T 直列六缸敞篷车型，软顶开合时间 10 秒。', spec: 'M40i · 340 马力', body: 'roadster', color: '#b0202e', power: 340, torque: 500, accel: '4.5', top: 250, seats: 2 },
      { key: 'Z8', name: 'BMW Z8', desc: '新千年前后的收藏级车型，线条优雅。', spec: 'V8 · 400 马力', body: 'roadster', color: '#e6e1d3', power: 400, torque: 500, accel: '4.7', top: 250, seats: 2 },
      { key: 'i8', name: 'BMW i8 Roadster', desc: '蝴蝶门设计与插电式混合动力三缸系统，兼具未来感。', spec: '插混 · 374 马力', body: 'roadster', color: '#3fb8c9', power: 374, torque: 570, accel: '4.6', top: 250, seats: 2 },
    ],
    traits: [
      { t: '软顶敞篷', d: '敞篷结构可在 10 秒内完成开合。' },
      { t: '长轴距短悬', d: '前置后驱、接近 50:50 配重，转向指向明确。' },
      { t: 'Bowers & Wilkins', d: '针对敞篷场景调校的音响系统，兼顾风噪抑制与音乐表现。' },
    ],
    legend: { year: '1989', text: 'Z1 以“飞翼门”设计震动车坛，Z 系列自此成为敞篷车型的代名词。' },
  },
  {
    id: 'alpine',
    code: 'Σ',
    name: 'Alpina',
    cn: '阿尔宾娜',
    tagline: '优雅与强悍并不相悖',
    color: '#2f7d4f',
    page: 'alpine.html',
    /* 主题：森林会所 —— 深绿绒 + 金色，经典奢华 */
    theme: {
      mode: 'dark',
      bg: '#0c1410',
      bg2: '#13211a',
      surface: '#17271f',
      surface2: '#1f3329',
      line: 'rgba(214,183,119,.22)',
      text: '#f2ede1',
      muted: '#a8b3a0',
      accent: '#d6b777',
      accent2: '#8fbf8a',
      onAccent: '#101a13',
      glow: 'rgba(214,183,119,.26)',
      uiFont: "'Georgia', 'Songti SC', serif",
      textFont: "'Georgia', 'Songti SC', serif",
      display: 'normal',
      radius: '8px',
      skew: '0deg',
      speed: '.75s',
      aura1: 'rgba(214,183,119,.16)',
      aura2: 'rgba(47,125,79,.2)',
    },
    hero: {
      caption: 'Buchloe 小镇的工匠，与 BMW 的长期对话',
      kicker: 'Since 1965',
    },
    intro:
      'Alpina 并不自称为跑车品牌，它所追求的是另一种性能：长距离高速巡航的从容，以及将每一款车调校出统一性格的坚持。',
    design: {
      title: '克制的装饰，极致的细节',
      text: 'Alpina 的内饰近似老牌会所的会客厅：Lavalina 皮革、胡桃木与蓝绿双色搭配。外观仅保留必要的签名——金色细线与细密辐条轮毂。',
      points: [
        { t: '经典蓝绿内饰', d: 'Lavalina 皮革与胡桃木饰板，是上世纪的优雅范本。' },
        { t: '20 辐轮毂', d: 'Alpina 标志性的细密辐条，是写于轮毂之上的身份标识。' },
        { t: '金色描线', d: '车身外侧的细金腰线与徽标，克制而难以忽视。' },
      ],
    },
    paletteNote:
      '森林绿取自巴伐利亚南部，金色则源自传统徽章与钟表工艺。这套配色几乎不具备现代感，而这正是 Alpina 的取向：它属于上一个时代的品味。',
    models: [
      { key: 'B3', name: 'BMW Alpina B3', desc: '不以圈速为目标，而强调长距离行驶的从容。', spec: '3.0L 直六 · 495 马力', body: 'sedan', color: '#1f4a33', power: 495, torque: 730, accel: '3.6', top: 305, seats: 5 },
      { key: 'B5', name: 'BMW Alpina B5', desc: '旅行车体，静时优雅，动时强劲。', spec: '4.4L V8 · 621 马力', body: 'wagon', color: '#5b3a2e', power: 621, torque: 800, accel: '3.4', top: 330, seats: 5 },
      { key: 'B8', name: 'BMW Alpina B8', desc: '以 Gran Coupé 为基础的豪华旅行车型，采用双色轮辐。', spec: '4.4L V8 · 621 马力', body: 'coupe', color: '#2b2b30', power: 621, torque: 800, accel: '3.3', top: 324, seats: 4 },
    ],
    traits: [
      { t: '手工调校', d: '每一台均由 Buchloe 的工匠手工装配与调校，年产量不足千台。' },
      { t: '长距离哲学', d: '底盘调校以长途舒适性为先，同时保证高速行驶的稳定性。' },
      { t: '低调的标识', d: '不标注 M，不安装大型尾翼，标识仅见于轮毂与腰线的细金线。' },
    ],
    legend: { year: '1965', text: 'Burkard Bovensiepen 创立 Alpina，起步于曲轴部件的改良。' },
  },
];

export const getSeries = (id) => SERIES.find((s) => s.id === id) || SERIES[0];

export const TIMELINE = [
  { year: '1916', title: '创立于慕尼黑', text: 'Bayerische Motoren Werke 注册成立，初期以航空发动机为主要业务。' },
  { year: '1929', title: '第一辆 BMW 汽车', text: 'Dixi 3/15 采用蓝白圆标，于 Eisenach 工厂下线。' },
  { year: '1933', title: 'BMW 303 与双肾', text: '303 首次采用“肾形格栅”，此后成为品牌最持久的识别符号。' },
  { year: '1961', title: 'Neue Klasse 1500', text: '战后复兴之作，确立了运动轿车的底盘布局与气质。' },
  { year: '1972', title: 'M 部门成立', text: 'BMW Motorsport GmbH 成立，赛道技术自此反哺量产车型。' },
  { year: '1975', title: '3 系登场', text: '第一代 3 系（E21）接替 02 系列，成为全球运动轿车的标杆。' },
  { year: '1999', title: 'X5 定义 SAV', text: 'BMW 将 SUV 引入公路场景，开创“运动型多功能车”这一品类。' },
  { year: '2011', title: 'BMW i 品牌发布', text: 'i3 与 i8 首次将电动化与驾驶乐趣结合于同一产品序列。' },
  { year: '2025', title: 'Neue Klasse 量产', text: '下一代车型实现量产，全景视域桥与自研电驱系统投入使用。' },
];

export const PALETTES = [
  { key: 'alpine', name: '雪山白', hex: '#e8e8e6', type: '纯色', note: '宝马最经典的漆色之一，适用于各车型。' },
  { key: 'sapphire', name: '蓝宝石黑', hex: '#14161c', type: '金属', note: '弱光环境下接近纯黑，强光下呈现深蓝色调。' },
  { key: 'portimao', name: '波尔蒂芒蓝', hex: '#1c60b4', type: '金属', note: 'M 车型的常见选择，色彩饱和度高。' },
  { key: 'isle', name: '马恩岛绿', hex: '#1d5c43', type: '金属', note: '取意马恩岛 TT 赛道的经典绿色。' },
  { key: 'toronto', name: '多伦多红', hex: '#a3141f', type: '纯色', note: '非金属纯色红，具有复古气质与力度。' },
  { key: 'brooklyn', name: '布鲁克林灰', hex: '#7d8084', type: '金属', note: '中性灰调，是现代配色中较为耐看的一种。' },
  { key: 'frozen', name: '冰霜银', hex: '#b9bcc0', type: '哑光', note: '哑光质感，几乎不产生镜面反射。' },
  { key: 'dravit', name: '德拉维特灰', hex: '#4b4c4a', type: '金属', note: '带绿色底调的深灰，辨识度较高。' },
];

/**
 * 三种轮毂。
 * `overlay` 是叠放到车体时的尺寸系数：车身图里已经画了轮胎，
 * 轮毂叠图必须不小于原轮胎，否则会露出一圈黑边，因此只放大不缩小。
 */
export const WHEELS = [
  { key: '18', name: '18 英寸', spokes: 10, d: '舒适取向', overlay: 1, style: '十辐涡轮式 · 亮银' },
  { key: '19', name: '19 英寸', spokes: 5, d: '运动取向', overlay: 1.015, style: '五组双辐 · 枪灰' },
  { key: '20', name: '20 英寸', spokes: 20, d: 'M 轻量化', overlay: 1.03, style: '二十辐锻造 · 双色抛光' },
];
