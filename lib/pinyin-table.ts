const initialTips = {
  "": "Vào thẳng phần vần, không thêm phụ âm đầu.",
  b: "Khép hai môi rồi mở nhẹ, không bật hơi mạnh như p.",
  p: "Khép hai môi rồi bật hơi mạnh, đủ làm rung một tờ giấy mỏng.",
  m: "Khép môi, để hơi thoát qua mũi như âm m tiếng Việt.",
  f: "Chạm nhẹ răng trên vào môi dưới như khi đọc ph.",
  d: "Chạm đầu lưỡi vào lợi trên rồi nhả nhẹ, không bật hơi như t.",
  t: "Chạm đầu lưỡi vào lợi trên rồi bật hơi như âm th tiếng Việt.",
  n: "Chạm đầu lưỡi vào lợi trên, cho hơi thoát qua mũi.",
  l: "Chạm đầu lưỡi vào lợi trên, cho hơi thoát hai bên lưỡi.",
  g: "Nâng phần sau lưỡi chạm ngạc mềm rồi nhả nhẹ, gần âm c trong “ca”.",
  k: "Dùng phần sau lưỡi chặn hơi như khi đọc g, rồi bật hơi mạnh.",
  h: "Nâng phần sau lưỡi để hơi cọ nhẹ, gần âm kh tiếng Việt.",
  j: "Tì đầu lưỡi sau răng dưới, nâng mặt lưỡi chặn rồi nhả nhẹ.",
  q: "Đặt lưỡi như khi đọc j, nhưng bật hơi mạnh khi nhả.",
  x: "Tì đầu lưỡi sau răng dưới, nâng mặt lưỡi để hơi xát nhẹ.",
  zh: "Hơi cong đầu lưỡi ra sau lợi trên, chặn rồi nhả nhẹ.",
  ch: "Hơi cong đầu lưỡi như khi đọc zh, nhưng bật hơi mạnh.",
  sh: "Hơi cong đầu lưỡi ra sau lợi trên, để hơi xát qua khe hẹp.",
  r: "Hơi cong đầu lưỡi về sau, rung dây thanh chứ không rung đầu lưỡi.",
  z: "Đưa đầu lưỡi sát mặt sau răng trên, chặn rồi nhả nhẹ.",
  c: "Đặt đầu lưỡi như khi đọc z, nhưng bật hơi mạnh khi nhả.",
  s: "Giữ đầu lưỡi sát răng, xì hơi như âm x tiếng Việt.",
};

export const pinyinGroups = [
  { label: "Cơ bản", finals: ["a", "o", "e", "i", "u", "ü", "ai", "ei", "ao", "ou", "er"] },
  { label: "Có âm đệm", finals: ["ia", "ie", "iao", "iu", "ua", "uo", "uai", "ui", "üe"] },
  { label: "Đuôi -n", finals: ["an", "en", "ian", "in", "uan", "un", "üan", "ün"] },
  { label: "Đuôi -ng", finals: ["ang", "eng", "ong", "iang", "ing", "iong", "uang", "ueng"] },
] as const;

export type PinyinInitial = keyof typeof initialTips;
export type PinyinFinal = (typeof pinyinGroups)[number]["finals"][number];
export const pinyinInitials = Object.keys(initialTips) as PinyinInitial[];
export const pinyinFinals = pinyinGroups.flatMap<PinyinFinal>(({ finals }) => finals);

const finalTips: Record<PinyinFinal, string> = {
  a: "Há miệng rộng như khi đọc a tiếng Việt.",
  o: "Tròn môi và mở miệng vừa phải, gần âm o tiếng Việt.",
  e: "Lùi lưỡi, không tròn môi, âm gần ơ hơn e tiếng Việt.",
  i: "Dàn môi, nâng phần trước lưỡi như khi đọc i.",
  u: "Tròn môi và nâng phần sau lưỡi như khi đọc u.",
  ü: "Giữ lưỡi như khi đọc i nhưng tròn môi như khi đọc u.",
  ai: "Mở rộng ở a rồi khép dần về i.",
  ei: "Bắt đầu gần âm ê rồi lướt về i.",
  ao: "Từ a, thu môi dần về u, gần vần ao tiếng Việt.",
  ou: "Bắt đầu gần ô rồi thu môi về u.",
  er: "Đọc gần âm ơ, cong nhẹ đầu lưỡi về sau, không rung lưỡi.",
  ia: "Lướt nhanh từ i sang a trong một tiếng.",
  ie: "Từ i, mở miệng sang âm gần e tiếng Việt.",
  iao: "Lướt từ i qua a rồi thu môi về u.",
  iu: "Lướt từ i qua âm ô ngắn rồi thu môi về u.",
  ua: "Tròn môi ở u rồi mở nhanh sang a.",
  uo: "Lướt từ u sang o, giữ môi tròn.",
  uai: "Từ u, mở sang a rồi khép về i.",
  ui: "Lướt từ u qua âm ê ngắn rồi khép về i.",
  üe: "Đọc i với môi tròn rồi mở sang âm gần e tiếng Việt.",
  an: "Mở ở a, chạm đầu lưỡi vào lợi trên để kết bằng n.",
  en: "Đọc gần vần ân, kết bằng n chứ không phải ng.",
  ian: "Lướt từ i sang âm gần e tiếng Việt rồi kết bằng n.",
  in: "Đọc i rồi chạm đầu lưỡi vào lợi trên để kết bằng n.",
  uan: "Lướt từ u sang a rồi kết bằng n.",
  un: "Từ u, lướt qua âm ơ ngắn rồi kết bằng n.",
  üan: "Đọc i với môi tròn, mở sang âm gần e rồi kết bằng n.",
  ün: "Đọc i với môi tròn rồi chạm đầu lưỡi vào lợi trên để kết bằng n.",
  ang: "Mở rộng ở a, nâng phần sau lưỡi để kết bằng ng.",
  eng: "Đọc gần âm ơ rồi kết bằng ng, không phải n.",
  ong: "Tròn môi ở âm gần u, nâng phần sau lưỡi để kết bằng ng.",
  iang: "Từ i, mở rộng sang a rồi kết bằng ng.",
  ing: "Đọc i rồi nâng phần sau lưỡi để kết bằng ng.",
  iong: "Lướt từ i sang âm gần u, tròn môi rồi kết bằng ng.",
  uang: "Tròn môi ở u, mở sang a rồi kết bằng ng.",
  ueng: "Lướt từ u sang âm gần ơ rồi kết bằng ng.",
};

// Mỗi ô có một cách đọc và một chữ mẫu cho giọng đọc tiếng Trung.
// Khóa là vận mẫu trước khi đổi cách viết (ví dụ j + ü → ju, ∅ + ia → ya).
type Example = [pinyin: string, hanzi: string];
const examples: Record<PinyinInitial, Partial<Record<PinyinFinal, Example>>> = {
  "": {
    a: ["ā", "锕"], o: ["ō", "噢"], e: ["é", "鹅"], i: ["yī", "医"], u: ["wū", "屋"], ü: ["yú", "鱼"],
    ai: ["ài", "爱"], ao: ["ào", "奥"], ou: ["ōu", "欧"], er: ["ěr", "耳"],
    ia: ["yá", "牙"], ie: ["yè", "夜"], iao: ["yào", "药"], iu: ["yóu", "油"], ua: ["wā", "蛙"],
    uo: ["wǒ", "我"], uai: ["wài", "外"], ui: ["wěi", "伟"], üe: ["yuè", "月"],
    an: ["ān", "安"], en: ["ēn", "恩"], ian: ["yān", "烟"], in: ["yīn", "音"],
    uan: ["wǎn", "晚"], un: ["wén", "文"], üan: ["yuán", "圆"], ün: ["yún", "云"],
    ang: ["áng", "昂"], iang: ["yáng", "羊"], ing: ["yīng", "英"], iong: ["yǒng", "泳"], uang: ["wǎng", "网"], ueng: ["wēng", "翁"],
  },
  b: {
    a: ["bā", "八"], o: ["bō", "波"], i: ["bǐ", "笔"], u: ["bù", "布"], ai: ["bái", "白"], ei: ["bēi", "杯"], ao: ["bāo", "包"],
    ie: ["biē", "鳖"], iao: ["biǎo", "表"], an: ["bān", "班"], en: ["běn", "本"], ian: ["biān", "边"], in: ["bīn", "宾"],
    ang: ["bāng", "帮"], eng: ["bēng", "崩"], ing: ["bīng", "冰"],
  },
  p: {
    a: ["pá", "爬"], o: ["pō", "坡"], i: ["pí", "皮"], u: ["pǔ", "普"], ai: ["pāi", "拍"], ei: ["péi", "陪"], ao: ["pǎo", "跑"], ou: ["pōu", "剖"],
    ie: ["piē", "瞥"], iao: ["piào", "票"], an: ["pán", "盘"], en: ["pén", "盆"], ian: ["piān", "篇"], in: ["pǐn", "品"],
    ang: ["páng", "旁"], eng: ["péng", "朋"], ing: ["píng", "瓶"],
  },
  m: {
    a: ["mā", "妈"], o: ["mō", "摸"], i: ["mǐ", "米"], u: ["mù", "木"], ai: ["mǎi", "买"], ei: ["měi", "美"], ao: ["māo", "猫"], ou: ["móu", "谋"],
    ie: ["miè", "灭"], iao: ["miǎo", "秒"], iu: ["miù", "谬"], an: ["màn", "慢"], en: ["mén", "门"], ian: ["miàn", "面"], in: ["mín", "民"],
    ang: ["máng", "忙"], eng: ["mèng", "梦"], ing: ["míng", "明"],
  },
  f: {
    a: ["fá", "罚"], o: ["fó", "佛"], u: ["fú", "福"], ei: ["fēi", "飞"], ou: ["fǒu", "缶"],
    an: ["fàn", "饭"], en: ["fěn", "粉"], ang: ["fāng", "方"], eng: ["fēng", "风"],
  },
  d: {
    a: ["dā", "搭"], e: ["dé", "德"], i: ["dī", "低"], u: ["dú", "独"], ai: ["dài", "代"], ao: ["dāo", "刀"], ou: ["dòu", "豆"],
    ia: ["diǎ", "嗲"], ie: ["diē", "爹"], iao: ["diào", "钓"], iu: ["diū", "丢"], uo: ["duō", "多"], ui: ["duì", "对"],
    an: ["dān", "丹"], ian: ["diàn", "电"], uan: ["duǎn", "短"], un: ["dùn", "盾"],
    ang: ["dǎng", "党"], eng: ["dēng", "灯"], ong: ["dōng", "东"], ing: ["dǐng", "顶"],
  },
  t: {
    a: ["tā", "他"], e: ["tè", "特"], i: ["tī", "梯"], u: ["tǔ", "土"], ai: ["tài", "太"], ao: ["táo", "桃"], ou: ["tōu", "偷"],
    ie: ["tiē", "贴"], iao: ["tiào", "跳"], uo: ["tuō", "拖"], ui: ["tuǐ", "腿"],
    an: ["tǎn", "毯"], ian: ["tiān", "天"], uan: ["tuán", "团"], un: ["tūn", "吞"],
    ang: ["táng", "糖"], eng: ["téng", "疼"], ong: ["tóng", "铜"], ing: ["tīng", "听"],
  },
  n: {
    a: ["ná", "拿"], e: ["nè", "讷"], i: ["nǐ", "你"], u: ["nù", "怒"], ü: ["nǚ", "女"], ai: ["nǎi", "奶"], ei: ["nèi", "内"], ao: ["nǎo", "脑"], ou: ["nòu", "耨"],
    ie: ["niē", "捏"], iao: ["niǎo", "鸟"], iu: ["niú", "牛"], uo: ["nuó", "挪"], üe: ["nüè", "虐"],
    an: ["nán", "男"], en: ["nèn", "嫩"], ian: ["nián", "年"], in: ["nín", "您"], uan: ["nuǎn", "暖"],
    ang: ["náng", "囊"], eng: ["néng", "能"], ong: ["nóng", "农"], iang: ["niáng", "娘"], ing: ["níng", "凝"],
  },
  l: {
    a: ["là", "辣"], e: ["lè", "仂"], i: ["lí", "梨"], u: ["lù", "路"], ü: ["lǚ", "旅"], ai: ["lái", "来"], ei: ["lèi", "泪"], ao: ["lǎo", "老"], ou: ["lóu", "楼"],
    ia: ["liǎ", "俩"], ie: ["liè", "列"], iao: ["liào", "料"], iu: ["liú", "流"], uo: ["luò", "洛"], üe: ["lüè", "略"],
    an: ["lán", "蓝"], ian: ["liǎn", "脸"], in: ["lín", "林"], uan: ["luàn", "乱"], un: ["lún", "轮"],
    ang: ["láng", "狼"], eng: ["lěng", "冷"], ong: ["lóng", "龙"], iang: ["liǎng", "两"], ing: ["líng", "零"],
  },
  g: {
    a: ["gà", "尬"], e: ["gē", "哥"], u: ["gǔ", "鼓"], ai: ["gāi", "该"], ei: ["gěi", "给"], ao: ["gāo", "高"], ou: ["gǒu", "狗"],
    ua: ["guā", "瓜"], uo: ["guǒ", "果"], uai: ["guài", "怪"], ui: ["guì", "贵"],
    an: ["gān", "甘"], en: ["gēn", "根"], uan: ["guān", "关"], un: ["gǔn", "滚"],
    ang: ["gāng", "刚"], eng: ["gēng", "耕"], ong: ["gōng", "工"], uang: ["guāng", "光"],
  },
  k: {
    a: ["kǎ", "卡"], e: ["kè", "客"], u: ["kǔ", "苦"], ai: ["kāi", "开"], ao: ["kǎo", "考"], ou: ["kǒu", "口"],
    ua: ["kuā", "夸"], uo: ["kuò", "阔"], uai: ["kuài", "快"], ui: ["kuī", "亏"],
    an: ["kān", "刊"], en: ["kěn", "肯"], uan: ["kuān", "宽"], un: ["kùn", "困"],
    ang: ["kāng", "康"], eng: ["kēng", "坑"], ong: ["kǒng", "孔"], uang: ["kuáng", "狂"],
  },
  h: {
    a: ["hā", "哈"], e: ["hé", "河"], u: ["hú", "湖"], ai: ["hǎi", "海"], ei: ["hēi", "黑"], ao: ["háo", "豪"], ou: ["hóu", "猴"],
    ua: ["huā", "花"], uo: ["huǒ", "火"], uai: ["huài", "坏"], ui: ["huī", "灰"],
    an: ["hàn", "汉"], en: ["hěn", "很"], uan: ["huān", "欢"], un: ["hūn", "婚"],
    ang: ["háng", "航"], eng: ["héng", "恒"], ong: ["hóng", "洪"], uang: ["huáng", "黄"],
  },
  j: {
    i: ["jī", "鸡"], ü: ["jū", "居"], ia: ["jiā", "家"], ie: ["jiē", "街"], iao: ["jiāo", "交"], iu: ["jiǔ", "九"], üe: ["jué", "决"],
    ian: ["jiàn", "件"], in: ["jīn", "金"], üan: ["juān", "捐"], ün: ["jūn", "军"], iang: ["jiāng", "江"], ing: ["jīng", "京"], iong: ["jiǒng", "窘"],
  },
  q: {
    i: ["qī", "七"], ü: ["qù", "去"], ia: ["qià", "恰"], ie: ["qiè", "怯"], iao: ["qiáo", "桥"], iu: ["qiú", "球"], üe: ["què", "确"],
    ian: ["qiān", "千"], in: ["qín", "琴"], üan: ["quán", "全"], ün: ["qún", "群"], iang: ["qiáng", "墙"], ing: ["qīng", "青"], iong: ["qióng", "穷"],
  },
  x: {
    i: ["xī", "西"], ü: ["xū", "需"], ia: ["xià", "夏"], ie: ["xiè", "谢"], iao: ["xiǎo", "小"], iu: ["xiū", "休"], üe: ["xué", "学"],
    ian: ["xiān", "先"], in: ["xīn", "心"], üan: ["xuǎn", "选"], ün: ["xún", "寻"], iang: ["xiāng", "香"], ing: ["xīng", "星"], iong: ["xióng", "熊"],
  },
  zh: {
    a: ["zhǎ", "眨"], e: ["zhé", "哲"], i: ["zhǐ", "纸"], u: ["zhū", "猪"], ai: ["zhài", "债"], ao: ["zhǎo", "找"], ou: ["zhōu", "周"],
    ua: ["zhuā", "抓"], uo: ["zhuō", "桌"], uai: ["zhuài", "拽"], ui: ["zhuī", "追"],
    an: ["zhàn", "站"], en: ["zhēn", "真"], uan: ["zhuān", "专"], un: ["zhǔn", "准"],
    ang: ["zhāng", "张"], eng: ["zhēng", "争"], ong: ["zhōng", "钟"], uang: ["zhuāng", "装"],
  },
  ch: {
    a: ["chá", "茶"], e: ["chě", "扯"], i: ["chī", "吃"], u: ["chū", "出"], ai: ["chái", "柴"], ao: ["chāo", "超"], ou: ["chǒu", "丑"],
    uo: ["chuō", "戳"], uai: ["chuài", "踹"], ui: ["chuī", "吹"],
    an: ["chǎn", "产"], en: ["chén", "晨"], uan: ["chuán", "船"], un: ["chūn", "春"],
    ang: ["cháng", "常"], eng: ["chéng", "城"], ong: ["chóng", "虫"], uang: ["chuāng", "窗"],
  },
  sh: {
    a: ["shā", "杀"], e: ["shè", "社"], i: ["shí", "十"], u: ["shū", "书"], ai: ["shài", "晒"], ao: ["shāo", "烧"], ou: ["shǒu", "手"],
    ua: ["shuǎ", "耍"], uo: ["shuò", "朔"], uai: ["shuài", "帅"], ui: ["shuǐ", "水"],
    an: ["shān", "山"], en: ["shēn", "身"], uan: ["shuān", "栓"], un: ["shùn", "顺"],
    ang: ["shāng", "商"], eng: ["shēng", "声"], uang: ["shuāng", "双"],
  },
  r: {
    e: ["rè", "热"], i: ["rì", "日"], u: ["rù", "入"], ao: ["rào", "绕"], ou: ["ròu", "肉"], uo: ["ruò", "弱"], ui: ["ruì", "瑞"],
    an: ["rán", "然"], en: ["rén", "人"], uan: ["ruǎn", "软"], un: ["rùn", "润"], ang: ["ràng", "让"], eng: ["réng", "仍"], ong: ["róng", "荣"],
  },
  z: {
    a: ["zá", "杂"], e: ["zé", "则"], i: ["zì", "字"], u: ["zú", "足"], ai: ["zài", "在"], ei: ["zéi", "贼"], ao: ["zǎo", "早"], ou: ["zǒu", "走"],
    uo: ["zuò", "坐"], ui: ["zuǐ", "嘴"], an: ["zàn", "赞"], en: ["zěn", "怎"], uan: ["zuǎn", "纂"], un: ["zūn", "尊"],
    ang: ["zàng", "葬"], eng: ["zēng", "增"], ong: ["zǒng", "总"],
  },
  c: {
    a: ["cā", "擦"], e: ["cè", "册"], i: ["cí", "词"], u: ["cū", "粗"], ai: ["cài", "菜"], ao: ["cǎo", "草"], ou: ["còu", "凑"],
    uo: ["cuò", "错"], ui: ["cuì", "翠"], an: ["cān", "餐"], en: ["cén", "岑"], uan: ["cuàn", "窜"], un: ["cūn", "村"],
    ang: ["cāng", "仓"], eng: ["céng", "层"], ong: ["cōng", "聪"],
  },
  s: {
    a: ["sǎ", "洒"], e: ["sè", "涩"], i: ["sì", "四"], u: ["sù", "速"], ai: ["sài", "赛"], ao: ["sǎo", "嫂"], ou: ["sōu", "搜"],
    uo: ["suǒ", "锁"], ui: ["suì", "岁"], an: ["sān", "三"], en: ["sēn", "森"], uan: ["suàn", "算"], un: ["sǔn", "笋"],
    ang: ["sāng", "桑"], eng: ["sēng", "僧"], ong: ["sōng", "松"],
  },
};

function tip(initial: PinyinInitial, final: PinyinFinal, syllable: string) {
  let start = initialTips[initial];
  if (final === "i" && ["zh", "ch", "sh", "r", "z", "c", "s"].includes(initial)) {
    return `${start} Giữ vị trí đầu lưỡi để ngân âm, không đọc i như trong mi.`;
  }
  if (!initial && final.startsWith("ü")) {
    start = "Khi không có thanh mẫu, thêm y và bỏ hai chấm của ü.";
  } else if (!initial && /^[yw]/.test(syllable)) {
    start = `Không có thanh mẫu, vần ${final} viết thành ${syllable} với ${syllable[0]} ở đầu.`;
  } else if (final.startsWith("ü")) {
    start += ["j", "q", "x"].includes(initial)
      ? " Sau j, q, x, viết ü thành u nhưng vẫn đọc là ü."
      : " Sau n, l, giữ hai chấm để phân biệt ü với u.";
  }
  return `${start} ${finalTips[final]}`;
}

export interface PinyinSample {
  initial: PinyinInitial;
  final: PinyinFinal;
  syllable: string;
  pinyin: string;
  hanzi: string;
  tone: number;
  tipVi: string;
}

const toneMarks = ["\u0304", "\u0301", "\u030c", "\u0300"];
export const pinyinSamples: PinyinSample[] = pinyinInitials.flatMap((initial) =>
  pinyinFinals.flatMap((final) => {
    const example = examples[initial][final];
    if (!example) return [];
    const [pinyin, hanzi] = example;
    const letters = pinyin.normalize("NFD");
    const tone = toneMarks.findIndex((mark) => letters.includes(mark)) + 1;
    // Chỉ bỏ dấu thanh, giữ nguyên hai chấm của ü.
    const syllable = letters.replace(/[\u0300\u0301\u0304\u030c]/gu, "").normalize("NFC");
    return [{ initial, final, syllable, pinyin, hanzi, tone, tipVi: tip(initial, final, syllable) }];
  }),
);
