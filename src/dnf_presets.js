// DNF 原生世界书与正史器物/职业/出身预设库（全部支持用户自由改写）

export const ORIGIN_PRESETS = [
  '大转移幸存者',
  '自由冒险者',
  '赫顿玛尔旧流民',
  '暗黑城商队护卫',
  '天界流落者',
  '德洛斯前军士',
  '雷米迪亚见习神职',
  '异界穿越者'
];

export const SUBCLASS_PRESETS = [
  { id: 'undecided', name: '' },
  { id: 'alchemist', name: '炼金术师' },
  { id: 'enchanter', name: '附魔师' },
  { id: 'disassembler', name: '分解师' },
  { id: 'animator', name: '控偶师' }
];

export const JOB_LINEAGES = [
  {
    lineage: '未转职',
    bias: 'balanced',
    jobs: [{ id: 'undecided', name: '见习冒险者' }],
    skills: [
      { name: '基础格挡与步法', mastery: '初窥', source: '求生经验', note: '以最省力的姿态卸力闪避，适合乱战保命。' }
    ]
  },
  {
    lineage: '鬼剑士',
    bias: 'phys',
    jobs: [
      { id: 'slayer', name: '鬼剑士' },
      { id: 'blade-master', name: '剑魂' },
      { id: 'berserker', name: '狂战士' },
      { id: 'soul-bender', name: '鬼泣', bias: 'magic' },
      { id: 'asura', name: '阿修罗', bias: 'magic' },
      { id: 'ghostblade', name: '剑影' },
      { id: 'sword-master', name: '驭剑士' },
      { id: 'vagabond', name: '流浪武士' }
    ],
    skills: [
      { name: '上挑', mastery: '熟练', source: '鬼剑士基础', note: '沉肩挑斩打断敌方攻势，起手快但收势留隙。' },
      { name: '鬼斩', mastery: '初窥', source: '鬼手异变', note: '引动鬼神煞气附刃劈出，连用易引起鬼手躁动。' },
      { name: '拔刀斩', mastery: '初窥', source: '剑术修习', note: '蓄势横斩破开围攻，出刀前摇明显且耗臂力。' },
      { name: '基础波动感知', mastery: '初窥', source: '道场点拨', note: '借气脉回声辨识周遭动静，久用易耳鸣头疼。' }
    ]
  },
  {
    lineage: '格斗家',
    bias: 'phys',
    jobs: [
      { id: 'fighter', name: '格斗家' },
      { id: 'nen-master', name: '气功师', bias: 'magic' },
      { id: 'striker', name: '散打' },
      { id: 'brawler', name: '街霸' },
      { id: 'grappler', name: '柔道家' }
    ],
    skills: [
      { name: '前踢与下段踢', mastery: '熟练', source: '虚祖武馆', note: '近身压制下盘的基本脚法，需贴身施展。' },
      { name: '念气波', mastery: '初窥', source: '念气修习', note: '凝气成团击出，穿透力强但极耗心神。' },
      { name: '金刚碎', mastery: '初窥', source: '体术磨炼', note: '跃起砸地制造冲击，落点易被远程预判。' }
    ]
  },
  {
    lineage: '神枪手',
    bias: 'phys',
    jobs: [
      { id: 'gunner', name: '神枪手' },
      { id: 'ranger', name: '漫游枪手' },
      { id: 'launcher', name: '枪炮师' },
      { id: 'mechanic', name: '机械师', bias: 'magic' },
      { id: 'spitfire', name: '弹药专家', bias: 'magic' }
    ],
    skills: [
      { name: '浮空弹与膝撞', mastery: '熟练', source: '无法地带枪术', note: '近身解围并拉出射击距离，消耗弹药。' },
      { name: '银弹装填', mastery: '初窥', source: '天界军械', note: '将附魔银弹压入弹匣，对不死与异变体特效。' },
      { name: '小型机械追击者', mastery: '初窥', source: '天界机械术', note: '组装简易自走爆破装置，需备用零件与电池。' }
    ]
  },
  {
    lineage: '魔法师',
    bias: 'magic',
    jobs: [
      { id: 'mage', name: '魔法师' },
      { id: 'elementalist', name: '元素师' },
      { id: 'summoner', name: '召唤师' },
      { id: 'battle-mage', name: '战斗法师', bias: 'phys' },
      { id: 'witch', name: '魔道学者' },
      { id: 'glacial-master', name: '冰结师' }
    ],
    skills: [
      { name: '魔法星弹', mastery: '熟练', source: '基础法理', note: '快速凝聚魔力飞弹牵制目标，法力消耗低。' },
      { name: '杰克爆弹', mastery: '初窥', source: '火系元素', note: '投掷高热火焰球，施法需短暂蓄力。' },
      { name: '契约召唤·赫德尔', mastery: '初窥', source: '魔界契约', note: '唤出低阶哥布林协助缠斗，维持契约消耗魔力。' }
    ]
  },
  {
    lineage: '圣职者',
    bias: 'support',
    jobs: [
      { id: 'priest', name: '圣职者' },
      { id: 'crusader', name: '圣骑士' },
      { id: 'monk', name: '蓝拳圣使', bias: 'phys' },
      { id: 'exorcist', name: '驱魔师', bias: 'phys' },
      { id: 'avenger', name: '复仇者', bias: 'magic' }
    ],
    skills: [
      { name: '缓慢愈合', mastery: '熟练', source: '雷米迪亚启示', note: '以圣光温和止血疗伤，施术时需专注祷告。' },
      { name: '纯白之刃', mastery: '初窥', source: '圣职者教团', note: '凝圣光为十字斩击，对伪装者与暗影极具压制力。' },
      { name: '伪装者洞察', mastery: '初窥', source: '神启传承', note: '隐约察觉混沌气息异常，过载易引发头痛。' }
    ]
  },
  {
    lineage: '暗夜使者',
    bias: 'phys',
    jobs: [
      { id: 'thief', name: '暗夜使者' },
      { id: 'rogue', name: '刺客' },
      { id: 'necromancer', name: '死灵术士', bias: 'magic' },
      { id: 'kunoichi', name: '忍者', bias: 'magic' },
      { id: 'shadow-dancer', name: '影舞者' }
    ],
    skills: [
      { name: '翔击与弧光闪', mastery: '熟练', source: '暗精灵暗杀术', note: '贴地突进斩击切入死角，极依赖脚下空间。' },
      { name: '死灵之怨', mastery: '初窥', source: '禁忌死灵术', note: '唤出亡魂束缚敌足，在暗黑城易招来元老院忌惮。' }
    ]
  },
  {
    lineage: '守护者 / 魔枪 / 枪剑 / 弓箭',
    bias: 'phys',
    jobs: [
      { id: 'knight', name: '守护者', bias: 'support' },
      { id: 'paladin', name: '帕拉丁', bias: 'support' },
      { id: 'demonic-lancer', name: '魔枪士' },
      { id: 'vanguard', name: '征战者' },
      { id: 'agent', name: '枪剑士' },
      { id: 'muse', name: '缪斯', bias: 'support' },
      { id: 'traveler', name: '旅人' },
      { id: 'hunter', name: '猎人' }
    ],
    skills: [
      { name: '盾牌格挡', mastery: '熟练', source: '骑士训练', note: '举盾硬抗正面冲击，承受重击时会震麻虎口。' },
      { name: '枪尖突刺', mastery: '熟练', source: '角斗场枪术', note: '以中距离长枪抢占先手，狭巷内施展受限。' },
      { name: '精准速射', mastery: '熟练', source: '神界弓术', note: '移动中稳定放箭牵制，需留意箭矢余量。' }
    ]
  }
];

// DNF 世界书原生兵器库（直接取自本卡世界书 + 原作经典制式兵器）
export const NATIVE_WEAPONS = [
  { id: 'itm-wpn-katana', name: '旧制武士刀', rarity: '普通', desc: '赫顿玛尔铁匠铺随处可见的制式铁太刀，刃口磨过几次，胜在轻便耐操。' },
  { id: 'itm-wpn-sunan', name: '素喃工坊横刀', rarity: '稀有', desc: '虚祖素喃工坊出产的长兵，刃口带细密水波纹，分量偏前，劈砍顺手。' },
  { id: 'itm-wpn-darkelf', name: '暗黑城暗精灵短刃', rarity: '稀有', desc: '暗精灵工匠锻造的窄身短刃，极轻且不易反光，适合窄巷与夜战。' },
  { id: 'itm-wpn-revolver', name: '皇都军制式火器', rarity: '高级', desc: '天界军械制式左轮/步枪，机括可靠，在阿拉德补充火药与弹壳需费些心思。' },
  { id: 'itm-wpn-cross', name: '圣职者法器', rarity: '高级', desc: '雷米迪亚一系圣职者佩带的橡木镶铜十字架，既是信仰凭据，也能在近身时格挡砸击。' },
  { id: 'itm-wpn-staff', name: '旧学徒法杖', rarity: '普通', desc: '镶着低纯度魔力晶石的硬木短杖，能帮施法者理顺魔力回路，经不起硬磕。' },
  { id: 'itm-wpn-gauntlet', name: '缠布铁指拳套', rarity: '普通', desc: '以旧牛皮与熟铁片缝制的护手拳套，护住指节的同时增加出拳分量。' },
  { id: 'itm-wpn-terra', name: '泰拉石武器', rarity: '神器', desc: '魔界泰拉石残片嵌入锻造的兵器，威力强横却隐隐透出躁动热量，握久掌心发麻。' },
  { id: 'itm-wpn-fog', name: '雾纹长刀', rarity: '稀有', desc: '神界工匠以白海雾晶淬炼的长兵，刃面泛青灰微光，挥动时带淡淡凉雾。' }
];

// DNF 世界书原生护甲库
export const NATIVE_ARMORS = [
  { id: 'itm-arm-cloth', name: '旧旅人布衣', rarity: '普通', desc: '厚实耐磨的粗麻旅装，多缝了几个暗袋放药瓶与干粮，几乎没有防斩能力。' },
  { id: 'itm-arm-scrap', name: '废墟废铁甲', rarity: '普通', desc: '大转移后最常见的拼装护胸甲，由不同旧甲铁片与皮带铆合而成，重但耐修。' },
  { id: 'itm-arm-bantu', name: '班图毛皮护具', rarity: '高级', desc: '万年雪山班图族以厚兽皮缝制的护具，极抗严寒，能缓冲爪击与钝击。' },
  { id: 'itm-arm-gbl', name: 'GBL教法袍', rarity: '高级', desc: '天帷巨兽 GBL 教团制式深色长袍，布料轻柔且略有魔抗，在教众眼中颇有辨识度。' },
  { id: 'itm-arm-empire', name: '帝国制式板甲', rarity: '稀有', desc: '德洛斯帝国军用半身板甲，防护扎实，但穿在身上容易在贝尔玛尔地界引来警惕目光。' },
  { id: 'itm-arm-fog', name: '雾行者轻甲', rarity: '稀有', desc: '神界专为浓雾行路打造的轻皮甲与过滤面罩，轻便防潮，不碍身法。' }
];

// DNF 世界书原生药剂与随身补给
export const NATIVE_SUPPLIES = [
  { id: 'itm-pot-hp', name: '生命之源', category: 'consumable', rarity: '普通', qty: 3, desc: '暗红色小玻璃瓶恢复药剂，快速止血止痛，压不住深层内伤与诅咒。' },
  { id: 'itm-pot-mp', name: '魔力之源', category: 'consumable', rarity: '普通', qty: 2, desc: '淡蓝色清冽魔力药剂，缓解施法后的魔力枯竭与眩晕感。' },
  { id: 'itm-pot-cleanse', name: '净化药水', category: 'consumable', rarity: '高级', qty: 1, desc: '处理毒素、瘴气与轻微诅咒侵蚀的应急药剂，味苦难咽。' },
  { id: 'itm-pot-stim', name: '精神刺激灵药', category: 'consumable', rarity: '稀有', qty: 1, desc: '危急时刻强行提神续战的炼金药剂，药效退去后会格外疲惫。' },
  { id: 'itm-misc-ration', name: '干粮与火折子', category: 'misc', rarity: '', qty: 2, desc: '油纸包着的硬麦饼、风干肉条与防潮火折，野外过夜保命之物。' }
];

export const REGION_PRESETS = [
  { id: 'silver-village', name: '银色村庄', chapter: 'arad' },
  { id: 'hendermyer-ruins', name: '赫顿玛尔废墟', chapter: 'arad' },
  { id: 'yanofa-forest', name: '亚诺法森林', chapter: 'arad' },
  { id: 'loran', name: '洛兰', chapter: 'arad' },
  { id: 'underfoot', name: '暗黑城', chapter: 'vanes' },
  { id: 'behemoth', name: '天帷巨兽', chapter: 'arad' },
  { id: 'gent', name: '皇都根特', chapter: 'celestial' },
  { id: 'lawless-zone', name: '无法地带', chapter: 'celestial' },
  { id: 'central-park', name: '魔界·中央公园', chapter: 'pandemonium' },
  { id: 'harlem', name: '魔界·哈林黑市', chapter: 'pandemonium' }
];

export const CONDITION_PRESETS = [
  { name: '鬼手初现', kind: '异常', note: '左臂暗红隐痛，情绪剧烈波动时需稳住心神压制。' },
  { name: '旧伤未愈', kind: '伤势', note: '肩背留有灾变旧伤，连番剧烈搏杀后会隐隐抽痛。' },
  { name: '旅途疲惫', kind: '异常', note: '长途跋涉风尘仆仆，急需一顿热食与安稳睡眠。' },
  { name: '心境澄明', kind: '增益', note: '启程前心念通达，临阵判断更为沉着。' }
];

// 按世界书公式计算推荐六维与 HP/MP（1级各30，每升1级+12按偏向分配）
export function calcRecommendedStats(level, bias) {
  const lv = Math.max(1, Math.min(110, Math.floor(Number(level) || 1)));
  const gains = lv - 1;
  const weights = {
    phys:    { str: 3.5, agi: 3.0, vit: 2.5, int: 1.0, spr: 1.0, luk: 1.0 },
    magic:   { int: 3.5, spr: 3.0, agi: 2.0, vit: 1.5, str: 1.0, luk: 1.0 },
    support: { vit: 3.5, spr: 3.5, int: 2.0, agi: 1.0, str: 1.0, luk: 1.0 },
    balanced:{ str: 2.0, int: 2.0, vit: 2.0, spr: 2.0, agi: 2.0, luk: 2.0 }
  }[bias] || { str: 2, int: 2, vit: 2, spr: 2, agi: 2, luk: 2 };

  const stat_str = Math.round(30 + gains * weights.str);
  const stat_int = Math.round(30 + gains * weights.int);
  const stat_vit = Math.round(30 + gains * weights.vit);
  const stat_spr = Math.round(30 + gains * weights.spr);
  const stat_agi = Math.round(30 + gains * weights.agi);
  const stat_luk = Math.round(30 + gains * weights.luk);

  const max_hp = Math.max(100, 300 + gains * 140 + (stat_vit - 30) * 10);
  const max_mp = Math.max(50, 150 + gains * 75 + (stat_spr - 30) * 5);

  return { stat_str, stat_int, stat_vit, stat_spr, stat_agi, stat_luk, max_hp, max_mp };
}
