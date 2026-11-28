/* ============================================================
 * 《羊城漫游记》文旅地图 H5 —— 数据文件
 * 16 处广州地标：文案 / 坐标 / 多图 / 配音
 * 坐标为地图百分比 (x: 0=西, 100=东; y: 0=北, 100=南)
 * 注意：相邻地标的坐标差建议 ≥4，避免手机上互相重叠难以点选
 * 新版手绘地图的布局约定：横向差 ≥19 或纵向差 ≥7 时标签可完整显示
 * 地标建筑插画绘制于 assets/map/map.svg 中（锚点 = x*10, y*12.5）
 * ============================================================ */

/* 每个景点的图片列表：assets/img/poi/pNN/1.jpg ~ N.jpg
 * 想增删图片：往对应文件夹放图/删图，然后改这里的数字即可 */
function imgs(id, n) {
  var a = [];
  for (var i = 1; i <= n; i++) a.push('assets/img/poi/' + id + '/' + i + '.jpg');
  return a;
}

const POIS = [
  {
    id: 'p01', name: '广州塔', sub: '中国第一高塔',
    x: 56, y: 86, images: imgs('p01', 6),
    descZh: '昵称“小蛮腰”，是广州无可争议的城市名片。在433米高的星空观景台挑战透明玻璃地板，或在450米高的塔顶体验极速摩天轮，感受云端之上的刺激。',
    descEn: 'Canton Tower — China\'s tallest tower, affectionately nicknamed "Slim Waist". Challenge the transparent glass floor at 433 metres, or ride the Ferris wheel at 450 metres above the clouds.'
  },
  {
    id: 'p02', name: '黄大仙祠', sub: '心诚则灵，香火鼎盛',
    x: 11, y: 90, images: imgs('p02', 5),
    descZh: '源于广州历史的道教祠观，虽经迁建，但香火依旧旺盛。无论是祈求平安还是感受道教文化，这里都能让内心获得一份难得的宁静。',
    descEn: 'Wong Tai Sin Temple — a historic Taoist shrine of Guangzhou. The incense has never ceased; a rare place of peace for prayer and Taoist culture.'
  },
  {
    id: 'p03', name: '白云山', sub: '羊城第一秀',
    x: 35, y: 8, images: imgs('p03', 6),
    descZh: '自古便是羊城名景。登高可俯瞰全市，缭绕的云雾与城市的轮廓在此交汇，是逃离喧嚣、呼吸自然的首选之地。',
    descEn: 'Baiyun Mountain — "the First Beauty of Yangcheng". Climb high for a panoramic view, where drifting clouds meet the city skyline.'
  },
  {
    id: 'p04', name: '中山纪念堂', sub: '跨越时空的纪念',
    x: 33, y: 40, images: imgs('p04', 6),
    descZh: '为纪念孙中山先生而建，是一座宏伟的八角形宫殿式建筑。蓝色的琉璃瓦与朱红的门窗柱廊，庄严肃穆。堂前的木棉树，春日花开时如火如荼。',
    descEn: 'Sun Yat-sen Memorial Hall — a magnificent octagonal hall built in memory of Dr. Sun Yat-sen. Its striking blue-glazed tiles and red columns exemplify traditional Chinese architecture with modern engineering.'
  },
  {
    id: 'p05', name: '黄埔军校旧址', sub: '中国将帅的摇篮',
    x: 81, y: 88, images: imgs('p05', 6),
    descZh: '“世界四大军校”之一，国共两党许多高级将领都曾在此学习。走进朴素的校舍、课室，依然能感受到那段风云激荡岁月里的理想与热血。',
    descEn: 'Whampoa Military Academy — "one of the world\'s four great military academies". Many top generals of both the Nationalist and Communist parties studied within these modest halls.'
  },
  {
    id: 'p06', name: '五羊雕塑', sub: '广州的起源传说',
    x: 42, y: 24, images: imgs('p06', 6),
    descZh: '五羊衔谷，萃于楚庭。这不仅是越秀公园的镇园之宝，更是广州“羊城”“穗城”别名的起源。站在雕像下，聆听的是一段关于这座城最浪漫的创世纪。',
    descEn: 'Five Rams Sculpture — the founding legend of Guangzhou: "five rams bearing rice ears" gave the city its names, Yangcheng ("Goat City") and Suicheng ("Rice-Ear City").'
  },
  {
    id: 'p07', name: '大佛寺', sub: '闹市中的一方净土',
    x: 45, y: 70, images: imgs('p07', 6),
    descZh: '位于北京路旁，素有“小故宫”之称。夜晚华灯初上时尤为震撼，金碧辉煌的大殿在现代化都市的映衬下，仿佛《千与千寻》中的幻境。',
    descEn: 'Dafo Temple — a haven of tranquility beside Beijing Road, known as the "Little Forbidden City". At night, its golden hall glows like a scene from a fairy tale.'
  },
  {
    id: 'p08', name: '陈家祠', sub: '岭南建筑艺术明珠',
    x: 9, y: 55, images: imgs('p08', 6),
    descZh: '1888年动工、1894年落成的陈氏书院，是岭南建筑装饰工艺的集大成者——木雕、砖雕、石雕、灰塑、陶塑遍布梁枋屋脊，被誉为“岭南建筑艺术明珠”。',
    descEn: 'Chen Clan Ancestral Hall — built 1888–1894, a masterpiece gathering the finest Lingnan decorative arts: wood, brick and stone carvings, lime and ceramic sculptures on every ridge and beam.'
  },
  {
    id: 'p09', name: '光孝寺', sub: '未有羊城，先有光孝',
    x: 9, y: 38, images: imgs('p09', 6),
    descZh: '民谚说“未有羊城，先有光孝”。这里由三国虞翻讲学之地演变为岭南最古老名刹之一；六祖惠能在此剃度出家，一句“风幡论辩”名动天下。',
    descEn: 'Guangxiao Temple — "Guangxiao existed before Guangzhou City", as the saying goes. One of Lingnan\'s oldest monasteries, where the Sixth Patriarch Huineng was ordained.'
  },
  {
    id: 'p10', name: '北京路', sub: '千年古道，繁华依旧',
    x: 28, y: 57, images: imgs('p10', 5),
    descZh: '脚下的透明玻璃罩里，叠压着自唐代以来的十余层千年古道遗址——一条街，走过两千年。今日的北京路步行街仍是广州最繁华的商业街之一。',
    descEn: 'Beijing Road — beneath the glass lie a dozen layers of ancient road surfaces dating back to the Tang dynasty. A millennium-old thoroughfare, still among Guangzhou\'s busiest streets.'
  },
  {
    id: 'p11', name: '永庆坊', sub: '西关旧梦，老城新生',
    x: 9, y: 72, images: imgs('p11', 6),
    descZh: '恩宁路骑楼街诞生于1931年，是广州保存最完整的老街之一。李小龙祖居、八和会馆与粤剧艺术博物馆在此比邻；“绣花式”微改造让西关旧梦与新潮小店共生。',
    descEn: 'Yongqing Fang — on Enning Road\'s 1931 arcade streets, Bruce Lee\'s ancestral home sits beside the Cantonese Opera Art Museum; "embroidery-style" renovation lets old Xiguan and new trends coexist.'
  },
  {
    id: 'p12', name: '南越王博物院', sub: '探秘两千年前的王陵',
    x: 15, y: 21, images: imgs('p12', 5),
    descZh: '1983年6月，象岗山施工时意外揭开沉睡两千年的南越文王墓——岭南迄今规模最大、随葬最丰富的汉代彩绘石室墓。丝缕玉衣由2291块玉片编缀，全国仅此一件。',
    descEn: 'Nanyue King\'s Tomb — unearthed by chance in 1983, the largest Han-dynasty painted stone-chamber tomb in Lingnan. King Zhao Mo\'s "silk-threaded jade suit" of 2,291 jade plaques is unique in China.'
  },
  {
    id: 'p13', name: '广州大剧院', sub: '珠江畔的“圆润双砾”',
    x: 70, y: 66, images: imgs('p13', 6),
    descZh: '建筑大师扎哈·哈迪德的“圆润双砾”，宛如两块灵石静卧珠江畔。流线的造型里没有一根垂直立柱，《卫报》誉之为“二十一世纪全球十大最杰出建筑”之一。',
    descEn: 'Guangzhou Opera House — Zaha Hadid\'s "Double Pebbles" rest by the Pearl River like stones polished by the current; The Guardian named it among the ten most remarkable buildings of the 21st century.'
  },
  {
    id: 'p14', name: '圣心大教堂', sub: '远东巴黎圣母院',
    x: 29, y: 79, images: imgs('p14', 6),
    descZh: '1863年圣心瞻礼日奠基、1888年落成，历时25年。全部墙壁与石柱均以花岗岩砌筑，是全球仅存的四座全石结构哥特式教堂之一，与巴黎圣母院一脉相承。',
    descEn: 'Sacred Heart Cathedral — founded in 1863 and completed in 1888, built entirely of granite, one of only four all-stone Gothic cathedrals in the world — the "Notre-Dame of the Far East".'
  },
  {
    id: 'p15', name: '珠江夜游', sub: '一江珠水，两岸灯火',
    x: 34, y: 86, images: imgs('p15', 6),
    descZh: '暮色四合，自天字码头登船溯江：小蛮腰流光溢彩，海心桥如轻舟卧波，两岸霓虹倒映江面——广州最经典的夜色，都酿在这一段珠水之上。',
    descEn: 'Pearl River Night Cruise — board at Tianzi Wharf as dusk falls: Canton Tower glitters, Haixin Bridge rests like a boat, and neon lights shimmer across the water.'
  },
  {
    id: 'p16', name: '广东省博物馆', sub: '花城广场的“月光宝盒”',
    x: 61, y: 42, images: imgs('p16', 6),
    descZh: '形如雕镂宝盒的新馆静卧花城广场，与广州塔隔江相望。30余万件馆藏中，“广东历史文化陈列”纵览两千年岭南文明，端砚、潮州木雕与海上丝路遗珍熠熠生辉。',
    descEn: 'Guangdong Museum — a carved treasure-box by Huacheng Square, facing Canton Tower across the river; its 300,000+ relics span two millennia of Lingnan civilisation.'
  }
];

/* 配音语言与音色（每个语言至少 2 个可选音色）
 * 有 file 的音色优先播放预生成 mp3（离线可用）；
 * mp3 缺失或 file 为空时自动回退浏览器语音合成（跟随设备音色）。
 * speechVoice: 设备合成时优先匹配的音色名，可用 | 分隔多个候选 */
const VOICES = {
  zh: [
    { id: 'huihui',   label: '悠扬女声', file: 'assets/audio/zh/%id%-huihui.mp3', offline: true },
    { id: 'yaoyao',   label: '活泼女声', file: 'assets/audio/zh/%id%-yaoyao.mp3', speechVoice: 'Yaoyao' },
    { id: 'kangkang', label: '阳光男声', file: 'assets/audio/zh/%id%-kangkang.mp3', speechVoice: 'Kangkang' }
  ],
  yue: [
    { id: 'yue-f', label: '粤语女声', file: 'assets/audio/yue/%id%-yuef.mp3', speechLang: 'zh-HK', speechVoice: 'HiuMaan|HiuGaai|Sin-ji|Sinji|Wan' },
    { id: 'yue-a', label: '粤语·跟随设备', file: 'assets/audio/yue/%id%-yuea.mp3', speechLang: 'zh-HK' }
  ],
  en: [
    { id: 'zira', label: '美音女声', file: 'assets/audio/en/%id%-en.mp3', offline: true },
    { id: 'en-m', label: '英语男声', file: 'assets/audio/en/%id%-enm.mp3', speechLang: 'en-US', speechVoice: 'David|Mark|Guy|Daniel|Alex|Ryan|George|Eric|James' }
  ]
};
