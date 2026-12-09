// DNF Great Transfer — MVU Zod schema.
// Runtime dependency: Tavern Helper supplied z, registerMvuSchema, jQuery $.
// 字段集必须与 src/state/model.json 保持一致（7 张表）。
//
// 重要：zod v4 的 .prefault(v) 在输入为 undefined 时直接返回 v，不再解析内部字段。
// 因此对象层的 prefault 必须给出**完整默认值**，否则内部字段的默认值会全部失效。

import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';

if (typeof z === 'undefined') throw new Error('DNF schema: Tavern Helper z provider is unavailable');

// 容错口径：任何输入都不让整条记录解析失败。zod v4 的 coerce.number 遇到 NaN 会直接报错，
// 这里改成先 Number() 再回退/钳位；布尔与文本同样容忍类型不符。
const requiredText = (fallback) =>
  z.unknown().transform((v) => (v == null ? fallback : (typeof v === 'string' ? v : String(v)))).prefault(fallback);
const numOr = (fallback, clamp) =>
  z.unknown().transform((v) => { const n = Number(v); return clamp(Number.isFinite(n) ? n : fallback); }).prefault(fallback);
const nonNegative = (fallback = 0) => numOr(fallback, (n) => Math.max(0, n));
const integer = (fallback, min = 0) => numOr(fallback, (n) => Math.max(min, Math.floor(n)));
const bool = (fallback = false) =>
  z.unknown().transform((v) => {
    if (typeof v === 'boolean') return v;
    if (v === 1 || v === '1' || v === 'true') return true;
    if (v === 0 || v === '0' || v === 'false' || v === null) return false;
    return fallback;
  }).prefault(fallback);
const statPositive = (fallback = 30) => numOr(fallback, (n) => Math.max(1, Math.round(n)));
const signed = (fallback = 0) => numOr(fallback, (n) => Math.min(100, Math.max(-100, Math.round(n))));
// 0–100 的相对刻度；0 表示「未记录 / 非战斗者」，不强行抬到 1
const statNonNeg = (fallback = 0) => numOr(fallback, (n) => Math.max(0, Math.round(n)));

// ---------- 完整默认值（用于对象层 prefault） ----------
const PLAYER_DEFAULT = {
  id: 'player',
  name: '未命名冒险者',
  gender: '未定',
  age: 20,
  identity: '自由冒险者',
  class_id: 'undecided',
  class_name: '未定',
  subclass_id: 'undecided',
  subclass_name: '',
  level: 1,
  experience: 0,
  hp: 300,
  max_hp: 300,
  mp: 150,
  max_mp: 150,
      gold: 50,
  stat_str: 30,
  stat_int: 30,
  stat_vit: 30,
  stat_spr: 30,
  stat_agi: 30,
  stat_luk: 30,
  location_id: 'silver-village',
  location_name: '银色村庄'
};

const WORLD_DEFAULT = {
  id: 'world',
  chapter_id: 'arad',
  main_story_stage: 'stage-01',
  year: 987,
  month: 3,
  day: 1,
  hour: 6,
  minute: 0,
  time_slot: '清晨',
  weather: '未知',
  current_event_id: 'none',
  turn: 0
};

const DNF_DEFAULT = {
  player: PLAYER_DEFAULT,
  world: WORLD_DEFAULT,
  inventory: {},
  relations: {},
  faction_reputation: {},
  quests: {},
  skills: {},
  conditions: {},
};

// ---------- 各表 ----------
const PlayerSchema = z.object({
  id: requiredText(PLAYER_DEFAULT.id),
  name: requiredText(PLAYER_DEFAULT.name),
  gender: requiredText(PLAYER_DEFAULT.gender),
  age: nonNegative(PLAYER_DEFAULT.age),
  identity: requiredText(PLAYER_DEFAULT.identity),
  class_id: requiredText(PLAYER_DEFAULT.class_id),
  class_name: requiredText(PLAYER_DEFAULT.class_name),
  subclass_id: requiredText(PLAYER_DEFAULT.subclass_id),
  subclass_name: requiredText(PLAYER_DEFAULT.subclass_name),
  level: integer(PLAYER_DEFAULT.level, 1),
  experience: nonNegative(PLAYER_DEFAULT.experience),
  hp: nonNegative(PLAYER_DEFAULT.hp),
  max_hp: nonNegative(PLAYER_DEFAULT.max_hp),
  mp: nonNegative(PLAYER_DEFAULT.mp),
  max_mp: nonNegative(PLAYER_DEFAULT.max_mp),
  gold: nonNegative(PLAYER_DEFAULT.gold),
  stat_str: statPositive(PLAYER_DEFAULT.stat_str),
  stat_int: statPositive(PLAYER_DEFAULT.stat_int),
  stat_vit: statPositive(PLAYER_DEFAULT.stat_vit),
  stat_spr: statPositive(PLAYER_DEFAULT.stat_spr),
  stat_agi: statPositive(PLAYER_DEFAULT.stat_agi),
  stat_luk: statPositive(PLAYER_DEFAULT.stat_luk),
  location_id: requiredText(PLAYER_DEFAULT.location_id),
  location_name: requiredText(PLAYER_DEFAULT.location_name)
}).prefault(PLAYER_DEFAULT);

const WorldSchema = z.object({
  id: requiredText(WORLD_DEFAULT.id),
  chapter_id: requiredText(WORLD_DEFAULT.chapter_id),
  main_story_stage: requiredText(WORLD_DEFAULT.main_story_stage),
  // 绝对时间：旧存档没有这些字段时用 day/time_slot 推一个合理默认，不让解析失败
  year: numOr(WORLD_DEFAULT.year, (n) => Math.max(1, Math.floor(n))),
  month: numOr(WORLD_DEFAULT.month, (n) => Math.min(12, Math.max(1, Math.floor(n)))),
  day: integer(WORLD_DEFAULT.day, 1),
  hour: numOr(WORLD_DEFAULT.hour, (n) => Math.min(23, Math.max(0, Math.floor(n)))),
  minute: numOr(WORLD_DEFAULT.minute, (n) => Math.min(59, Math.max(0, Math.floor(n)))),
  time_slot: requiredText(WORLD_DEFAULT.time_slot),
  weather: requiredText(WORLD_DEFAULT.weather),
  current_event_id: requiredText(WORLD_DEFAULT.current_event_id),
  turn: nonNegative(WORLD_DEFAULT.turn)
}).prefault(WORLD_DEFAULT);

const ItemSchema = z.object({
  item_id: requiredText('unknown-item'),
  name: requiredText('未命名物品'),
  category: requiredText('misc'),
  quantity: nonNegative(1),
  rarity: requiredText('普通'),
  bound: bool(false),
  description: requiredText(''),
  equipped: bool(false),
  condition: requiredText('')
});

const RelationSchema = z.object({
  npc_id: requiredText('unknown-npc'),
  name: requiredText('未命名角色'),
  met: bool(false),
  affinity: signed(0),
  trust: signed(0),
  stage: requiredText('陌生'),
  last_location_id: requiredText('unknown'),
  // 以下为抄录的 NPC 属性面板（面板关系页点开显示）；0 / 空串表示未记录
  identity: requiredText(''),
  faction: requiredText(''),
  class_name: requiredText(''),
  gender: requiredText(''),
  age: requiredText(''),
  level: integer(0, 0),
  stat_str: statNonNeg(0),
  stat_int: statNonNeg(0),
  stat_vit: statNonNeg(0),
  stat_spr: statNonNeg(0),
  stat_agi: statNonNeg(0),
  stat_luk: statNonNeg(0),
  hp: nonNegative(0),
  mp: nonNegative(0),
  impression: requiredText(''),
  // 死亡：alive 省略视为在世；确认死亡写 false 并配 death_note
  alive: bool(true),
  death_note: requiredText(''),
  notes: requiredText('')
});

const FactionSchema = z.object({
  faction_id: requiredText('unknown-faction'),
  name: requiredText('未命名势力'),
  reputation: signed(0),
  standing: requiredText('中立')
});

const QuestSchema = z.object({
  quest_id: requiredText('unknown-quest'),
  name: requiredText('未命名委托'),
  tier: requiredText('F'),
  status: requiredText('available'),
  progress: nonNegative(0),
  giver_npc_id: requiredText('unknown'),
  target_region_id: requiredText('unknown'),
  summary: requiredText(''),
  // 报酬与结算（接取时写报酬，结算回合写 result_note）
  reward_gold: nonNegative(0),
  reward_exp: nonNegative(0),
  reward_items: requiredText(''),
  reward_other: requiredText(''),
  result_note: requiredText('')
});

const SkillSchema = z.object({
  skill_id: requiredText('unknown-skill'),
  name: requiredText('未命名技艺'),
  mastery: requiredText('初窥'),
  source: requiredText(''),
  note: requiredText('')
});

const ConditionSchema = z.object({
  cond_id: requiredText('unknown-cond'),
  name: requiredText('未命名状态'),
  kind: requiredText('异常'),
  note: requiredText('')
});

function normalizeRoot(raw) {
  if (raw === undefined || raw === null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) return {};
  const root = JSON.parse(JSON.stringify(raw));
  if (!root.dnf || typeof root.dnf !== 'object' || Array.isArray(root.dnf)) root.dnf = {};
  return root;
}

const DnfSchema = z.object({
  player: PlayerSchema,
  world: WorldSchema,
  inventory: z.record(z.string(), ItemSchema).prefault({}),
  relations: z.record(z.string(), RelationSchema).prefault({}),
  faction_reputation: z.record(z.string(), FactionSchema).prefault({}),
  quests: z.record(z.string(), QuestSchema).prefault({}),
  skills: z.record(z.string(), SkillSchema).prefault({}),
  conditions: z.record(z.string(), ConditionSchema).prefault({}),
}).catchall(z.unknown()).prefault(DNF_DEFAULT);

const Schema = z.preprocess(normalizeRoot, z.object({
  dnf: DnfSchema
}));

$(() => { registerMvuSchema(Schema); });
