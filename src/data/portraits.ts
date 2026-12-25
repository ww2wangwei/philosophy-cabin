// 2.5D 头像视觉设计 —— 21 位哲人共享同一支「古典油画笔」
// 每位由三部分组成:背景场景 + 斗篷样式 + 象征物

export type PortraitScene =
  | "cave" // 洞穴光束
  | "sea" // 地中海
  | "mountain" // 远山
  | "forest" // 黑森林
  | "bamboo" // 竹林
  | "starry" // 星图
  | "temple" // 神庙
  | "library" // 书房
  | "archive" // 档案室
  | "chalkboard" // 黑板
  | "flame" // 烛光
  | "pilgrim" // 苦行
  | "factory" // 工厂
  | "cafe" // 咖啡馆
  | "lonely"; // 独行

export type RobeStyle =
  | "toga" // 古希腊宽袍
  | "hanfu" // 汉服
  | "robe" // 僧袍
  | "scholar" // 儒士袍
  | "coat" // 19 世纪大衣
  | "suit" // 近代西装
  | "turtleneck"; // 毛衫

export type Symbol =
  | "scroll" // 羊皮卷
  | "scroll-light" // 卷 + 光
  | "staff" // 杖
  | "fan" // 麈尾
  | "compass" // 圆规
  | "lamp" // 油灯
  | "book" // 书本
  | "pen" // 钢笔
  | "axe" // 锤子
  | "rope" // 苦行绳
  | "butterfly" // 蝴蝶
  | "ox" // 青牛
  | "wheel" // 法轮
  | "binoculars" // 望远镜
  | "magnifier" // 放大镜
  | "star" // 星辰
  | "wall" // 洞穴墙
  | "sun" // 太阳
  | "clock" // 时钟
  | "wave"; // 海浪

export type Portrait = {
  scene: PortraitScene;
  robe: RobeStyle;
  symbol: Symbol;
  /** 比例微调,影响角色在圆内的位置与符号大小 */
  pose?: "front" | "left" | "right";
  /** 表情 */
  mood?: "calm" | "stern" | "wise" | "soft" | "fierce";
};

export const portraits: Record<string, Portrait> = {
  // 古希腊
  socrates: { scene: "temple", robe: "toga", symbol: "scroll", mood: "wise", pose: "front" },
  plato: { scene: "cave", robe: "toga", symbol: "wall", mood: "calm", pose: "left" },

  // 东方
  laozi: { scene: "mountain", robe: "hanfu", symbol: "ox", mood: "soft", pose: "right" },
  zhuangzi: { scene: "bamboo", robe: "hanfu", symbol: "butterfly", mood: "soft", pose: "left" },
  siddhartha: { scene: "pilgrim", robe: "robe", symbol: "wheel", mood: "calm", pose: "front" },

  // 中国明代
  wangyangming: { scene: "forest", robe: "scholar", symbol: "lamp", mood: "stern", pose: "front" },

  // 德国古典
  hegel: { scene: "temple", robe: "coat", symbol: "compass", mood: "stern", pose: "front" },
  feuerbach: { scene: "library", robe: "coat", symbol: "book", mood: "fierce", pose: "front" },
  marx: { scene: "library", robe: "coat", symbol: "axe", mood: "fierce", pose: "left" },
  schelling: { scene: "starry", robe: "coat", symbol: "star", mood: "wise", pose: "right" },

  // 德国现象学
  husserl: { scene: "library", robe: "coat", symbol: "magnifier", mood: "stern", pose: "front" },
  heidegger: { scene: "forest", robe: "coat", symbol: "axe", mood: "stern", pose: "left" }, // 锤子哲学

  // 法国
  merleauponty: { scene: "library", robe: "suit", symbol: "lamp", mood: "soft", pose: "right" },
  foucault: { scene: "archive", robe: "turtleneck", symbol: "magnifier", mood: "stern", pose: "left" },
  derrida: { scene: "chalkboard", robe: "turtleneck", symbol: "pen", mood: "calm", pose: "front" },

  // 启蒙
  kant: { scene: "starry", robe: "coat", symbol: "compass", mood: "stern", pose: "front" },

  // 19 世纪
  nietzsche: { scene: "mountain", robe: "coat", symbol: "axe", mood: "fierce", pose: "right" },

  // 20 世纪存在
  sartre: { scene: "cafe", robe: "turtleneck", symbol: "scroll", mood: "fierce", pose: "left" },
  camus: { scene: "sea", robe: "suit", symbol: "wave", mood: "soft", pose: "right" },

  // 英美分析
  russell: { scene: "library", robe: "suit", symbol: "star", mood: "wise", pose: "front" },
  wittgenstein: { scene: "flame", robe: "suit", symbol: "lamp", mood: "stern", pose: "front" },
};
