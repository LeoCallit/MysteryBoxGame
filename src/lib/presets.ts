import type { PlayerInput, StarTier } from "@/types/game";

/**
 * 预设 20 位篮球示例球员（严格符合 4 个 5 星、4 个 4 星、8 个 3 星、4 个 2 星）
 */
export const PRESET_PLAYERS: PlayerInput[] = [
  // 4 个 5 星（传奇巨星）
  {
    name: "斯蒂芬·库里",
    stars: 5,
    position: "PG",
    jerseyNumber: "30",
    avatarUrl: "",
    bio: "过半场就在射程内，晚安安终结者",
  },
  {
    name: "勒布朗·詹姆斯",
    stars: 5,
    position: "SF",
    jerseyNumber: "23",
    avatarUrl: "",
    bio: "全能球场大脑，坦克突破无解推土机",
  },
  {
    name: "尼古拉·约基奇",
    stars: 5,
    position: "C",
    jerseyNumber: "15",
    avatarUrl: "",
    bio: "人类五花肉精华，内线魔术师发牌机",
  },
  {
    name: "凯文·杜兰特",
    stars: 5,
    position: "PF",
    jerseyNumber: "35",
    avatarUrl: "",
    bio: "死神镰刀无差别单打，关键球绝对冷血",
  },

  // 4 个 4 星（全明星主力）
  {
    name: "卢卡·东契奇",
    stars: 4,
    position: "PG",
    jerseyNumber: "77",
    avatarUrl: "",
    bio: "节奏大师后撤步三分，慢三步戏耍防线",
  },
  {
    name: "扬尼斯·阿德托昆博",
    stars: 4,
    position: "PF",
    jerseyNumber: "34",
    avatarUrl: "",
    bio: "希腊怪兽欧洲步起飞，禁区统治力拉满",
  },
  {
    name: "谢伊·亚历山大",
    stars: 4,
    position: "SG",
    jerseyNumber: "2",
    avatarUrl: "",
    bio: "中距离丝滑艺术，防守抢断反击一条龙",
  },
  {
    name: "安东尼·爱德华兹",
    stars: 4,
    position: "SG",
    jerseyNumber: "5",
    avatarUrl: "",
    bio: "华子暴力美学隔扣，球场气氛点燃器",
  },

  // 8 个 3 星（实力轮换）
  {
    name: "杰伦·布伦森",
    stars: 3,
    position: "PG",
    jerseyNumber: "11",
    avatarUrl: "",
    bio: "大头低位脚步大师，关键回合稳如老狗",
  },
  {
    name: "德文·布克",
    stars: 3,
    position: "SG",
    jerseyNumber: "1",
    avatarUrl: "",
    bio: "古典得分后卫教科书，干拔跳投如画",
  },
  {
    name: "吉米·巴特勒",
    stars: 3,
    position: "SF",
    jerseyNumber: "22",
    avatarUrl: "",
    bio: "硬汉精神领袖，越到焦灼时刻越强硬",
  },
  {
    name: "巴姆·阿德巴约",
    stars: 3,
    position: "C",
    jerseyNumber: "13",
    avatarUrl: "",
    bio: "从一防到五的换防怪兽，高质量手递手掩护",
  },
  {
    name: "泰瑞斯·哈利伯顿",
    stars: 3,
    position: "PG",
    jerseyNumber: "0",
    avatarUrl: "",
    bio: "魔法师不看人秒传，快攻推进节奏起飞",
  },
  {
    name: "杰伦·布朗",
    stars: 3,
    position: "SG",
    jerseyNumber: "7",
    avatarUrl: "",
    bio: "攻防一体锋卫摇摆人，转换扣篮极具爆发",
  },
  {
    name: "维克托·文班亚马",
    stars: 3,
    position: "C",
    jerseyNumber: "1",
    avatarUrl: "",
    bio: "外星人级遮天蔽日封盖，禁区禁飞区守护神",
  },
  {
    name: "帕斯卡尔·西亚卡姆",
    stars: 3,
    position: "PF",
    jerseyNumber: "43",
    avatarUrl: "",
    bio: "陀螺旋转上篮绝技，快攻跟进全能前锋",
  },

  // 4 个 2 星（潜力奇兵）
  {
    name: "亚历克斯·卡鲁索",
    stars: 2,
    position: "SG",
    jerseyNumber: "9",
    avatarUrl: "",
    bio: "秃曼巴疯狗式撕咬防守，每球必争拼命三郎",
  },
  {
    name: "奥斯汀·里夫斯",
    stars: 2,
    position: "SG",
    jerseyNumber: "15",
    avatarUrl: "",
    bio: "乡村曼巴球商在线，造犯规与冷箭三分兼备",
  },
  {
    name: "纳兹·里德",
    stars: 2,
    position: "C",
    jerseyNumber: "11",
    avatarUrl: "",
    bio: "最佳第六人高炮台，能里能外瞬间微波炉",
  },
  {
    name: "约什·哈特",
    stars: 2,
    position: "SF",
    jerseyNumber: "3",
    avatarUrl: "",
    bio: "永动机篮板痴汉，打满48分钟大气不喘",
  },
];

/**
 * 另一套 ZBA 业余联赛风格示例池（方便快速替换为真实球友名单）
 */
export const ZBA_CLUB_PRESET: PlayerInput[] = [
  { name: "阿峰", stars: 5, position: "PG", jerseyNumber: "3", avatarUrl: "", bio: "ZBA 控场核心，超远 logo 三分" },
  { name: "大壮", stars: 5, position: "C", jerseyNumber: "34", avatarUrl: "", bio: "篮下推土机，二次进攻无解" },
  { name: "小凯", stars: 5, position: "SG", jerseyNumber: "8", avatarUrl: "", bio: "野球场曼巴，急停干拔稳准狠" },
  { name: "老陈", stars: 5, position: "SF", jerseyNumber: "23", avatarUrl: "", bio: "全能锋线大哥，攻防一把抓" },
  { name: "阿哲", stars: 4, position: "PG", jerseyNumber: "1", avatarUrl: "", bio: "变向脚踝终结者，突破分球一流" },
  { name: "浩子", stars: 4, position: "PF", jerseyNumber: "21", avatarUrl: "", bio: "铁血篮板怪，补篮嗅觉顶级" },
  { name: "Leo", stars: 4, position: "SG", jerseyNumber: "11", avatarUrl: "", bio: "冷血底角射手，关键球从不手软" },
  { name: "大飞", stars: 4, position: "SF", jerseyNumber: "15", avatarUrl: "", bio: "快攻箭头，反击一条龙扣篮" },
  { name: "小宇", stars: 3, position: "PG", jerseyNumber: "0", avatarUrl: "", bio: "球风稳健，梳理进攻不粘球" },
  { name: "阿杰", stars: 3, position: "SG", jerseyNumber: "7", avatarUrl: "", bio: "3D 铁闸，外线贴防滴水不漏" },
  { name: "老周", stars: 3, position: "PF", jerseyNumber: "14", avatarUrl: "", bio: "中投靓仔，罚球线策应稳如山" },
  { name: "胖虎", stars: 3, position: "C", jerseyNumber: "99", avatarUrl: "", bio: "高质量墙式挡拆，卡位大师" },
  { name: "阿明", stars: 3, position: "SF", jerseyNumber: "22", avatarUrl: "", bio: "空切鬼才，无球跑位永远有空位" },
  { name: "小马", stars: 3, position: "PG", jerseyNumber: "6", avatarUrl: "", bio: "速度型后卫，转换进攻闪电侠" },
  { name: "大林", stars: 3, position: "PF", jerseyNumber: "4", avatarUrl: "", bio: "协防扫荡机，经常送出追身大帽" },
  { name: "子豪", stars: 3, position: "SG", jerseyNumber: "13", avatarUrl: "", bio: "左手将抛投小王子，节奏诡异" },
  { name: "阿乐", stars: 2, position: "全能", jerseyNumber: "18", avatarUrl: "", bio: "球场气氛组组长，拼抢地板球积极" },
  { name: "小王", stars: 2, position: "SG", jerseyNumber: "24", avatarUrl: "", bio: "神一场鬼一场，手感来了拦不住" },
  { name: "老杨", stars: 2, position: "C", jerseyNumber: "55", avatarUrl: "", bio: "养生勾手大师，内线顶防不吃亏" },
  { name: "阿东", stars: 2, position: "SF", jerseyNumber: "10", avatarUrl: "", bio: "体能充沛，全场紧逼体力怪" },
];

/**
 * 解析批量粘贴文本：每行格式「姓名,星级,位置,球衣号,简介」
 * 支持中文逗号、英文逗号、Tab 或竖线分隔
 */
export function parseBatchPlayersText(rawText: string): PlayerInput[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));

  const parsed: PlayerInput[] = [];
  for (const line of lines) {
    const parts = line.split(/[,，\t|]+/).map((p) => p.trim());
    const name = parts[0] || "";
    if (!name) continue;

    const starNum = Number.parseInt(parts[1] || "3", 10);
    const stars: StarTier =
      starNum === 5 || starNum === 4 || starNum === 3 || starNum === 2 ? starNum : 3;
    const position = parts[2] || "全能";
    const jerseyNumber = (parts[3] || "").replace(/^#/, "");
    const bio = parts.slice(4).join("，") || "";

    parsed.push({
      name,
      stars,
      position,
      jerseyNumber,
      avatarUrl: "",
      bio,
    });
  }

  return parsed;
}

export function serializePlayersToBatchText(players: PlayerInput[]): string {
  return players
    .map((p) =>
      [p.name, p.stars, p.position || "全能", p.jerseyNumber || "", p.bio || ""].join(",")
    )
    .join("\n");
}
