export const CHAPTERS = {
  arad: '阿拉德',
  vanes: '暗精灵王国凡内斯',
  celestial: '天界',
  'time-gate': '时空之门',
  anton: '安图恩',
  luke: '卢克',
  pandemonium: '魔界',
  'demon-war': '魔界大战',
  'fiend-hunt': '暴戾搜捕团',
  'dark-legion': '黑暗教团',
  'new-journey': '新的旅程',
  'celestial-war': '天界战记',
  seon: '神界',
  'gravity-vortex': '重力之泉'
};

export const STAGES = {
  'stage-01': '第一幕', 'stage-02': '第二幕', 'stage-03': '第三幕', 'stage-04': '第四幕',
  'stage-05': '第五幕', 'stage-06': '第六幕', 'stage-07': '第七幕', 'stage-08': '第八幕',
  'stage-09': '第九幕', 'stage-10': '第十幕', 'stage-11': '第十一幕', 'stage-12': '第十二幕',
  'stage-13': '第十三幕', 'stage-14': '第十四幕'
};

export const CHAPTER_STAGE = {
  arad: 'stage-01', vanes: 'stage-02', celestial: 'stage-03', 'time-gate': 'stage-04',
  anton: 'stage-05', luke: 'stage-06', pandemonium: 'stage-07', 'demon-war': 'stage-08',
  'fiend-hunt': 'stage-09', 'dark-legion': 'stage-10', 'new-journey': 'stage-11',
  'celestial-war': 'stage-12', seon: 'stage-13', 'gravity-vortex': 'stage-14'
};

export const STORY_OPTIONS = Object.keys(CHAPTERS).map((ch) => ({
  chapter: ch,
  stage: CHAPTER_STAGE[ch],
  label: `${STAGES[CHAPTER_STAGE[ch]]} · ${CHAPTERS[ch]}`
}));

const PLOT_ENABLED_KEY = 'dnf-story-plot-enabled';

export function isPlotEnabled() {
  try {
    const win = hostWin() || window;
    return win.localStorage.getItem(PLOT_ENABLED_KEY) !== '0';
  } catch (_) {
    return true;
  }
}

export function setPlotEnabledStorage(enabled) {
  try {
    const win = hostWin() || window;
    win.localStorage.setItem(PLOT_ENABLED_KEY, enabled ? '1' : '0');
  } catch (_) {}
}

export function emitWorldbookSync(enabled, stage) {
  setPlotEnabledStorage(enabled);
  try {
    const w = hostWin();
    const es = w?.SillyTavern?.getContext?.()?.eventSource;
    if (es && typeof es.emit === 'function') {
      es.emit('dnf-story-sync-wb', { enabled: !!enabled, stage: stage || 'stage-01' });
    }
  } catch (_) {}
  try {
    if (typeof window.eventEmit === 'function') {
      window.eventEmit('dnf-story-sync-wb', { enabled: !!enabled, stage: stage || 'stage-01' });
    }
  } catch (_) {}
}

export async function applyStoryState(enabled, chapter) {
  const ch = CHAPTER_STAGE[chapter] ? chapter : 'arad';
  const st = CHAPTER_STAGE[ch];
  setPlotEnabledStorage(enabled);

  if (!enabled) {
    emitWorldbookSync(false, st);
    return { ok: true, msg: '已暂停主线剧情，已通知关闭全部 [剧情] 世界书条目' };
  }

  const M = mvuApi();
  if (!M || typeof M.getMvuData !== 'function' || typeof M.setMvuVariable !== 'function' || typeof M.replaceMvuData !== 'function') {
    emitWorldbookSync(true, st);
    return { ok: false, msg: 'MVU 接口未就绪，仅更新了本地开关状态' };
  }
  const floor = stateFloor();
  const targetFloor = floor >= 0 ? floor : curFloor();
  try {
    const data = M.getMvuData({ type: 'message', message_id: targetFloor });
    if (!data || !data.stat_data || !data.stat_data.dnf || !data.stat_data.dnf.world) {
      return { ok: false, msg: '当前楼层暂无可写的世界状态' };
    }
    await M.setMvuVariable(data, 'dnf.world.chapter_id', ch, { reason: '切换主线章节' });
    await M.setMvuVariable(data, 'dnf.world.main_story_stage', st, { reason: '切换主线幕次' });
    await M.replaceMvuData(data, { type: 'message', message_id: targetFloor });
    try {
      if (typeof window.eventEmit === 'function') {
        window.eventEmit('mag_variable_update_ended', data);
      }
    } catch (_) {}
    emitWorldbookSync(true, st);
    return { ok: true, msg: `已切换至 ${STAGES[st]} · ${CHAPTERS[ch]}，并开启对应世界书条目` };
  } catch (e) {
    return { ok: false, msg: '切换失败：' + (e && e.message ? e.message : e) };
  }
}

export const REGIONS = {
  'hendermyer-ruins': '赫顿玛尔废墟',
  'silver-village': '银色村庄',
  'yanofa-forest': '亚诺法森林',
  loran: '洛兰',
  'grand-forest': '格兰之森',
  'west-coast': '西海岸',
  'sky-garden': '天空之城',
  underfoot: '暗黑城',
  noipela: '诺伊佩拉',
  behemoth: '天帷巨兽',
  gent: '根特',
  'lawless-zone': '无法地带',
  'central-park': '中央公园',
  harlem: '哈林',
  'black-market': '黑市'
};

export const CATEGORIES = {
  weapon: '兵器',
  armor: '护甲',
  accessory: '饰物',
  consumable: '消耗品',
  material: '材料',
  quest: '任务物品',
  misc: '杂项'
};

export const QSTAT = {
  available: '可接取',
  active: '进行中',
  completed: '已完成',
  failed: '失败',
  abandoned: '已放弃'
};

export const SETTLED_SET = new Set(['completed', 'failed', 'abandoned']);

export const TIER_LV = {
  F: '1–14', E: '15–24', D: '25–34', C: '35–48', B: '49–60',
  A: '61–75', S: '76–90', SS: '91–100', SSS: '101–110', EX: '使徒级'
};

export const RARITY_CODE = {
  普通: 'r0', 高级: 'r1', 稀有: 'r2', 神器: 'r3', 传说: 'r4', 史诗: 'r5', 神话: 'r6'
};

export const MASTERY_CODE = {
  初窥: 'm0', 熟练: 'm1', 精通: 'm2', 登峰: 'm3'
};

const SLOT_RANGE = {
  清晨: [5, 8], 上午: [8, 11], 正午: [11, 13], 午后: [13, 17],
  黄昏: [17, 19], 夜晚: [19, 23], 深夜: [23, 5]
};
const SLOT_ORDER = ['清晨', '上午', '正午', '午后', '黄昏', '夜晚', '深夜'];
const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六'];
const CALENDAR = { eraYear: 987, startMonth: 3, startDay: 14 };
const REL_STAGES = [['亲近', 91], ['信任', 61], ['熟识', 31], ['认识', 0]];

export function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function txt(v, fallback = '—') {
  return v == null || v === '' ? fallback : String(v);
}

export function pad2(n) {
  const i = Math.floor(num(n, 0));
  return i >= 0 && i < 10 ? '0' + i : String(i);
}

export function pct(cur, max) {
  const c = num(cur, 0), m = num(max, 0);
  return m > 0 ? Math.max(0, Math.min(100, (c / m) * 100)) : 0;
}

export function expNeed(lv) {
  const l = Math.max(1, num(lv, 1));
  return l >= 110 ? 0 : l * l * 100;
}

export function rarityClass(r) {
  const code = RARITY_CODE[String(r || '').trim()];
  return code ? `dnf-${code}` : '';
}

export function stageOf(affinity) {
  const a = num(affinity, 0);
  for (const [label, min] of REL_STAGES) {
    if (a >= min) return label;
  }
  return '陌生';
}

export function stageClass(stage, affinity) {
  if (stage === '亲近') return 'dnf-r5';
  if (stage === '信任') return 'dnf-r4';
  if (stage === '熟识') return 'dnf-r2';
  if (stage === '认识') return 'dnf-r1';
  return num(affinity, 0) <= -31 ? 'dnf-r6' : '';
}

export function regionName(id) {
  const k = String(id || '').trim();
  return k ? (REGIONS[k] || k) : '未知';
}

export function isDead(v) {
  if (!v || typeof v !== 'object') return false;
  if (v.alive === false) return true;
  if (v.alive === true) return false;
  const note = `${v.notes || ''} ${v.status || ''}`;
  return /已?(死亡|死去|身亡|逝世|离世|被杀|战死|殒命|没了|过世)/.test(note) && !/未死|假死|复活/.test(note);
}

function slotOfHour(h) {
  const hr = ((num(h, 6) % 24) + 24) % 24;
  for (const name of SLOT_ORDER) {
    const r = SLOT_RANGE[name];
    if (r[0] <= r[1]) {
      if (hr >= r[0] && hr < r[1]) return name;
    } else if (hr >= r[0] || hr < r[1]) {
      return name;
    }
  }
  return '清晨';
}

export function timeInfo(w = {}) {
  const relDay = num(w.day, 1);
  const slot = txt(w.time_slot, '清晨');
  const hasAbs = w.year != null || w.month != null || w.hour != null;
  let y, m, d, h, mi;
  if (hasAbs) {
    y = num(w.year, CALENDAR.eraYear);
    m = num(w.month, CALENDAR.startMonth);
    d = num(w.day, CALENDAR.startDay);
    h = num(w.hour, SLOT_RANGE[slot] ? SLOT_RANGE[slot][0] : 6);
    mi = num(w.minute, 0);
  } else {
    const off = Math.max(0, relDay - 1);
    const totalD = CALENDAR.startDay - 1 + off;
    const totalM = CALENDAR.startMonth - 1 + Math.floor(totalD / 30);
    y = CALENDAR.eraYear + Math.floor(totalM / 12);
    m = (totalM % 12) + 1;
    d = (totalD % 30) + 1;
    h = SLOT_RANGE[slot] ? SLOT_RANGE[slot][0] : 6;
    mi = 0;
  }
  const effSlot = hasAbs ? slotOfHour(h) : slot;
  const wdIdx = (((relDay - 1 + 3) % 7) + 7) % 7;
  return { y, m, d, h, mi, slot: effSlot, relDay, wd: WEEKDAY[wdIdx], approx: !hasAbs };
}

export function dictEntries(o) {
  if (!o || typeof o !== 'object') return [];
  return Object.keys(o).map((k) => {
    const v = o[k];
    return { id: k, data: v && typeof v === 'object' ? v : { value: v } };
  });
}

// ---------- Host SillyTavern & MVU Bridge ----------
export function hostWin() {
  try {
    if (window.parent && window.parent.SillyTavern) return window.parent;
  } catch (_) {}
  return null;
}

function curFloor() {
  const w = hostWin();
  if (!w) return 0;
  try {
    const c = w.SillyTavern.getContext();
    if (c && Array.isArray(c.chat) && c.chat.length) return c.chat.length - 1;
  } catch (_) {}
  return 0;
}

export function mvuApi() {
  try {
    if (window.Mvu && typeof window.Mvu.getMvuData === 'function') return window.Mvu;
  } catch (_) {}
  const w = hostWin();
  if (w && w.Mvu && typeof w.Mvu.getMvuData === 'function') return w.Mvu;
  return null;
}

function readAt(floor) {
  const M = mvuApi();
  if (M) {
    try {
      const d = M.getMvuData({ type: 'message', message_id: floor });
      if (d && d.stat_data) return d.stat_data.dnf || null;
    } catch (_) {}
  }
  try {
    if (typeof window.getVariables === 'function') {
      const v = window.getVariables({ type: 'message', message_id: floor });
      return v && v.stat_data ? v.stat_data.dnf : null;
    }
  } catch (_) {}
  return null;
}

export function stateFloor() {
  const f = curFloor();
  for (let i = f; i >= 0; i--) {
    const d = readAt(i);
    if (d && d.player) return i;
  }
  return -1;
}

const DEMO_FALLBACK = {
  player: {
    name: '未命名冒险者', gender: '男', age: 20, identity: '自由冒险者',
    class_id: 'blade-master', class_name: '剑魂', subclass_name: '',
    level: 18, experience: 18500, hp: 2140, max_hp: 2680, mp: 1120, max_mp: 1425,
    gold: 1280,
    stat_str: 76, stat_int: 36, stat_vit: 58, stat_spr: 34, stat_agi: 72, stat_luk: 42,
    location_id: 'hendermyer-ruins', location_name: '赫顿玛尔废墟'
  },
  world: {
    chapter_id: 'arad', main_story_stage: 'stage-01',
    year: 987, month: 3, day: 7, hour: 14, minute: 20,
    time_slot: '午后', weather: '薄雾', current_event_id: 'none', turn: 12
  },
  inventory: {
    'itm-1': { item_id: 'itm-1', name: '素喃工坊横刀', category: 'weapon', rarity: '神器', quantity: 1, equipped: true, condition: '完好', description: '虚祖素喃工坊制式长刀，刃口留有水波纹，分量偏前，劈砍顺手。' },
    'itm-2': { item_id: 'itm-2', name: '旧皮护胸甲', category: 'armor', rarity: '高级', quantity: 1, equipped: true, condition: '磨损', description: '缝补过两次的牛皮轻甲，挡过几记哥布林短斧，肩带已有毛边。' },
    'itm-3': { item_id: 'itm-3', name: '生命之源', category: 'consumable', rarity: '普通', quantity: 4, equipped: false, condition: '', description: '常见的暗红色恢复药水，可快速止血止痛。' },
    'itm-4': { item_id: 'itm-4', name: '水晶丛林碎晶', category: 'material', rarity: '稀有', quantity: 3, equipped: false, condition: '', description: '亚诺法森林异变树干剥落的微光结晶，摩根工坊常年收购。' }
  },
  skills: {
    'skl-1': { skill_id: 'skl-1', name: '拔刀斩', mastery: '熟练', source: 'G.S.D 点拨', note: '蓄势抽刀大范围横斩，破围利器，起手空隙明显且耗臂力。' },
    'skl-2': { skill_id: 'skl-2', name: '里·鬼剑术', mastery: '初窥', source: '道场基础修习', note: '以连贯步法衔接劈挑刺，压制近身敌人，久战易引动鬼手发麻。' }
  },
  conditions: {
    'cnd-1': { cond_id: 'cnd-1', name: '左肩浅伤', kind: '伤势', note: '已敷药包扎，大幅挥砍重兵时偶有牵扯感。' },
    'cnd-2': { cond_id: 'cnd-2', name: '鬼手隐躁', kind: '异常', note: '连战之后鬼手温热隐痛，需保持心神平稳以免失控。' }
  },
  relations: {
    'npc-seria': { npc_id: 'npc-seria', name: '赛丽亚·克鲁敏', met: true, affinity: 42, trust: 35, stage: '熟识', identity: '冒险者旅馆经营者', faction: '无', class_name: '引导者', gender: '女', age: '约 20', level: 20, stat_str: 12, stat_int: 62, stat_vit: 18, stat_spr: 55, stat_agi: 20, stat_luk: 70, hp: 1000, mp: 500, last_location_id: 'silver-village', impression: '值得托付的可靠旅伴，总是温和关切你的伤势。', notes: '于亚诺法森林获救，现照料往来冒险者。' }
  },
  quests: {
    'q-yanofa': { quest_id: 'q-yanofa', name: '查探水晶丛林异变源头', tier: 'E', status: 'active', progress: 50, giver_npc_id: 'npc-seria', target_region_id: 'yanofa-forest', summary: '深入亚诺法森林东缘，采集未受暴晒的异变碎晶并带回摩根工坊。', reward_gold: 350, reward_exp: 150, reward_items: '中瓶恢复药水×2' }
  },
  faction_reputation: {
    'adventurer-guild': { faction_id: 'adventurer-guild', name: '冒险者协会', reputation: 28, standing: '友好' }
  }
};

export function readDnfState() {
  const f = curFloor();
  for (let i = f; i >= 0; i--) {
    const d = readAt(i);
    if (d && d.player) return { data: d, isDemo: false };
  }
  const latest = readAt(f);
  if (latest) return { data: latest, isDemo: false };
  // Standalone browser preview fallback when outside SillyTavern
  if (!hostWin() && !mvuApi()) return { data: DEMO_FALLBACK, isDemo: true };
  return { data: null, isDemo: false };
}

export async function deleteMvuRecord(table, id) {
  const M = mvuApi();
  if (!M || typeof M.replaceMvuData !== 'function') {
    return { ok: false, msg: 'MVU 接口未就绪，未执行删除' };
  }
  const floor = stateFloor();
  if (floor < 0) return { ok: false, msg: '当前楼层没有可写的状态' };
  let data = null;
  try {
    data = M.getMvuData({ type: 'message', message_id: floor });
  } catch (_) {}
  if (!data || !data.stat_data || !data.stat_data.dnf) {
    return { ok: false, msg: '当前楼层没有可写的状态' };
  }
  const bag = data.stat_data.dnf[table];
  if (!bag || !(id in bag)) return { ok: true, msg: '该记录已不存在' };
  delete bag[id];
  try {
    await M.replaceMvuData(data, { type: 'message', message_id: floor });
  } catch (e) {
    return { ok: false, msg: '删除失败：' + (e && e.message ? e.message : e) };
  }
  try {
    if (typeof window.eventEmit === 'function') {
      window.eventEmit('mag_variable_update_ended', data);
    }
  } catch (_) {}
  return { ok: true, msg: '已删除' };
}
