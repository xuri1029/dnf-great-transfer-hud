<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import {
  ScrollText, User, Swords, Backpack, MapPin, Sun, Moon,
  Check, Plus, Trash2, Sparkles, BookOpen, Send, Copy, RefreshCw,
  Shield, ChevronDown, ChevronRight, Compass
} from 'lucide-vue-next';
import {
  STORY_OPTIONS, CHAPTER_STAGE, STAGES, CHAPTERS,
  hostWin, mvuApi, stateFloor, emitWorldbookSync
} from './mvu.js';
import {
  ORIGIN_PRESETS, SUBCLASS_PRESETS, JOB_LINEAGES,
  NATIVE_WEAPONS, NATIVE_ARMORS, NATIVE_SUPPLIES,
  REGION_PRESETS, CONDITION_PRESETS, calcRecommendedStats
} from './dnf_presets.js';

const THEME_KEY = 'dnf-hud-theme';
const theme = ref('parchment');
const tab = ref('char'); // char | gear | launch
const showPresetsGuide = ref(false);
const showCustomSkillBox = ref(false);
const showCustomCondBox = ref(false);

const submitting = ref(false);
const statusMsg = ref('');
const statusKind = ref('info');
const fallbackPrompt = ref('');

// 后面三条预设文字开场白导览
const PRESET_OPENINGS = [
  {
    swipeIdx: 1,
    tag: '开场二 · 正统主线',
    title: '银色村庄 · 摩根工坊',
    desc: '借宿银色村庄的过客，撞见暗黑城首席炼金术师摩根焦急重金悬赏，寻找深入亚诺法森林采药三天未归的赛丽亚。'
  },
  {
    swipeIdx: 2,
    tag: '开场三 · 底层老手',
    title: '冒险者协会 · 委托板前',
    desc: '在阿拉德摸爬滚打已久的自由雇佣兵，挤在委托板前接单讨生活，最顶上一张报酬留空的神秘委托引来众人围观。'
  },
  {
    swipeIdx: 3,
    tag: '开场四 · 异界穿越',
    title: '天裂废墟 · 现代穿越者',
    desc: '揣着断网黑屏的手机骤然坠入大转移后的坍塌废墟，耳边是村民惊慌喊出的「格兰之森」「使徒」，在指引下迈向银色村庄。'
  }
];

const form = reactive({
  // Tab 1: Identity & Class & 6 Stats
  name: '未命名冒险者',
  genderPreset: '男',
  genderCustom: '',
  age: 20,
  originPreset: '自由冒险者',
  originCustom: '',
  subclassPreset: 'undecided',
  subclassCustom: '',
  appearance: '',

  lineageIdx: 1,
  jobPreset: 'slayer',
  customClassName: '',
  level: 1,
  bias: 'phys',
  stat_str: 30,
  stat_int: 30,
  stat_vit: 30,
  stat_spr: 30,
  stat_agi: 30,
  stat_luk: 30,
  max_hp: 300,
  max_mp: 150,
  gold: 80,

  // Tab 2: Armory, Supplies, Skills & Conditions
  hasWeapon: true,
  weaponPresetId: NATIVE_WEAPONS[0].id,
  weapon: { ...NATIVE_WEAPONS[0], condition: '完好' },
  hasArmor: true,
  armorPresetId: NATIVE_ARMORS[0].id,
  armor: { ...NATIVE_ARMORS[0], condition: '完好' },
  selectedSupplies: ['itm-pot-hp', 'itm-misc-ration'],
  skillPickIdx: '',
  skills: [
    { name: '上挑', mastery: '熟练', source: '基础剑术', note: '沉肩挑斩打断敌方攻势，起手快但收势留隙。' }
  ],
  newSkill: { name: '', mastery: '初窥', source: '', note: '' },
  conditions: [],
  newCond: { name: '', kind: '异常', note: '' },

  // Tab 3: Launch
  regionPresetId: 'silver-village',
  customRegionName: '',
  weather: '晴',
  plotEnabled: true,
  chapter_id: 'arad',
  openingNote: ''
});

const RARITIES = ['普通', '高级', '稀有', '神器', '传说', '史诗', '神话'];
const CONDITIONS_OPT = ['完好', '磨损', '受损'];
const MASTERIES = ['初窥', '熟练', '精通', '登峰'];

const currentLineage = computed(() => JOB_LINEAGES[form.lineageIdx] || JOB_LINEAGES[0]);

const effectiveGender = computed(() => (form.genderPreset === '__custom__' ? form.genderCustom.trim() || '未定' : form.genderPreset));
const effectiveIdentity = computed(() => (form.originPreset === '__custom__' ? form.originCustom.trim() || '自由冒险者' : form.originPreset));
const effectiveSubclass = computed(() => {
  if (form.subclassPreset === '__custom__') return { id: 'custom', name: form.subclassCustom.trim() };
  const f = SUBCLASS_PRESETS.find(x => x.id === form.subclassPreset);
  return f || { id: 'undecided', name: '' };
});
const effectiveClass = computed(() => {
  if (form.customClassName.trim()) return { id: 'custom', name: form.customClassName.trim() };
  const j = currentLineage.value.jobs.find(x => x.id === form.jobPreset);
  return j || { id: 'undecided', name: '见习冒险者' };
});
const effectiveRegion = computed(() => {
  if (form.regionPresetId === '__custom__') {
    return { id: 'custom-loc', name: form.customRegionName.trim() || '银色村庄' };
  }
  const r = REGION_PRESETS.find(x => x.id === form.regionPresetId);
  return r || { id: 'silver-village', name: '银色村庄' };
});

function toggleTheme() {
  theme.value = theme.value === 'parchment' ? 'dark' : 'parchment';
  try { window.localStorage.setItem(THEME_KEY, theme.value); } catch (_) {}
}

function recalcStats() {
  const s = calcRecommendedStats(form.level, form.bias);
  form.stat_str = s.stat_str;
  form.stat_int = s.stat_int;
  form.stat_vit = s.stat_vit;
  form.stat_spr = s.stat_spr;
  form.stat_agi = s.stat_agi;
  form.stat_luk = s.stat_luk;
  form.max_hp = s.max_hp;
  form.max_mp = s.max_mp;
}

function syncHpMpFromStats() {
  const lv = Math.max(1, Math.min(110, Math.floor(Number(form.level) || 1)));
  form.max_hp = Math.max(100, 300 + (lv - 1) * 140 + (Number(form.stat_vit) - 30) * 10);
  form.max_mp = Math.max(50, 150 + (lv - 1) * 75 + (Number(form.stat_spr) - 30) * 5);
}

function onLineageChange() {
  const lin = currentLineage.value;
  if (!lin) return;
  form.bias = lin.bias || 'balanced';
  if (lin.jobs && lin.jobs[0]) form.jobPreset = lin.jobs[0].id;
  form.customClassName = '';
  recalcStats();
}

function onJobChange() {
  const j = currentLineage.value.jobs.find(x => x.id === form.jobPreset);
  if (j && j.bias) form.bias = j.bias;
  else form.bias = currentLineage.value.bias || 'balanced';
  form.customClassName = '';
  recalcStats();
}

function onWeaponPresetChange() {
  if (form.weaponPresetId === '__custom__') {
    form.weapon = { id: 'custom-wpn', name: '', rarity: '普通', condition: '完好', desc: '' };
    return;
  }
  const w = NATIVE_WEAPONS.find(x => x.id === form.weaponPresetId);
  if (w) form.weapon = { ...w, condition: '完好' };
}

function onArmorPresetChange() {
  if (form.armorPresetId === '__custom__') {
    form.armor = { id: 'custom-arm', name: '', rarity: '普通', condition: '完好', desc: '' };
    return;
  }
  const a = NATIVE_ARMORS.find(x => x.id === form.armorPresetId);
  if (a) form.armor = { ...a, condition: '完好' };
}

function toggleSupply(id) {
  const idx = form.selectedSupplies.indexOf(id);
  if (idx >= 0) form.selectedSupplies.splice(idx, 1);
  else form.selectedSupplies.push(id);
}

function addPickedSkill() {
  const idx = Number(form.skillPickIdx);
  if (!Number.isInteger(idx) || idx < 0) return;
  const sk = currentLineage.value.skills[idx];
  form.skillPickIdx = '';
  if (!sk || form.skills.length >= 4) return;
  if (form.skills.some(x => x.name === sk.name)) return;
  form.skills.push({ ...sk });
}

function addCustomSkill() {
  const nm = form.newSkill.name.trim();
  if (!nm || form.skills.length >= 4) return;
  form.skills.push({
    name: nm,
    mastery: form.newSkill.mastery || '初窥',
    source: form.newSkill.source.trim() || '自悟与历练',
    note: form.newSkill.note.trim() || '实战中打磨出的常用招式。'
  });
  form.newSkill.name = '';
  form.newSkill.source = '';
  form.newSkill.note = '';
  showCustomSkillBox.value = false;
}

function removeSkill(i) { form.skills.splice(i, 1); }

function togglePresetCondition(c) {
  const idx = form.conditions.findIndex(x => x.name === c.name);
  if (idx >= 0) form.conditions.splice(idx, 1);
  else if (form.conditions.length < 3) form.conditions.push({ ...c });
}

function addCustomCondition() {
  const nm = form.newCond.name.trim();
  if (!nm || form.conditions.length >= 3) return;
  form.conditions.push({
    name: nm,
    kind: form.newCond.kind || '异常',
    note: form.newCond.note.trim() || '持续影响旅途与行动。'
  });
  form.newCond.name = '';
  form.newCond.note = '';
  showCustomCondBox.value = false;
}

async function jumpToGreeting(swipeIdx, title) {
  try {
    const ts = typeof window.triggerSlash === 'function'
      ? window.triggerSlash
      : (hostWin() && typeof hostWin().triggerSlash === 'function' ? hostWin().triggerSlash : null);
    if (ts) {
      await ts(`/swipes ${swipeIdx}`);
      return;
    }
  } catch (_) {}
  statusKind.value = 'info';
  statusMsg.value = `请点击消息右侧的切换箭头，翻至「${title}」（第 ${swipeIdx + 1} 页开场白）。`;
}

function buildDnfPayload() {
  const lv = Math.max(1, Math.min(110, Math.floor(Number(form.level) || 1)));
  const stage = CHAPTER_STAGE[form.chapter_id] || 'stage-01';
  const inventory = {};

  if (form.hasWeapon && form.weapon.name.trim()) {
    inventory['itm-start-weapon'] = {
      item_id: 'itm-start-weapon',
      name: form.weapon.name.trim(),
      category: 'weapon',
      quantity: 1,
      rarity: form.weapon.rarity || '普通',
      bound: false,
      equipped: true,
      condition: form.weapon.condition || '完好',
      description: form.weapon.desc.trim() || '启程时随身佩带的兵器。'
    };
  }
  if (form.hasArmor && form.armor.name.trim()) {
    inventory['itm-start-armor'] = {
      item_id: 'itm-start-armor',
      name: form.armor.name.trim(),
      category: 'armor',
      quantity: 1,
      rarity: form.armor.rarity || '普通',
      bound: false,
      equipped: true,
      condition: form.armor.condition || '完好',
      description: form.armor.desc.trim() || '启程时穿戴在身的护具。'
    };
  }
  for (const sid of form.selectedSupplies) {
    const sp = NATIVE_SUPPLIES.find(x => x.id === sid);
    if (!sp) continue;
    inventory[sp.id] = {
      item_id: sp.id,
      name: sp.name,
      category: sp.category,
      quantity: sp.qty,
      rarity: sp.rarity,
      bound: false,
      equipped: false,
      condition: '',
      description: sp.desc
    };
  }

  const skills = {};
  form.skills.forEach((sk, idx) => {
    const id = 'skl-init-' + (idx + 1);
    skills[id] = { skill_id: id, name: sk.name, mastery: sk.mastery || '初窥', source: sk.source || '', note: sk.note || '' };
  });

  const conditions = {};
  form.conditions.forEach((c, idx) => {
    const id = 'cnd-init-' + (idx + 1);
    conditions[id] = { cond_id: id, name: c.name, kind: c.kind || '异常', note: c.note || '' };
  });

  return {
    player: {
      id: 'player',
      name: form.name.trim() || '未命名冒险者',
      gender: effectiveGender.value,
      age: Number(form.age) || 20,
      identity: effectiveIdentity.value,
      class_id: effectiveClass.value.id,
      class_name: effectiveClass.value.name,
      subclass_id: effectiveSubclass.value.id,
      subclass_name: effectiveSubclass.value.name,
      level: lv,
      experience: 0,
      hp: form.max_hp,
      max_hp: form.max_hp,
      mp: form.max_mp,
      max_mp: form.max_mp,
      gold: Math.max(0, Math.round(Number(form.gold) || 0)),
      stat_str: Math.max(1, Math.round(Number(form.stat_str) || 30)),
      stat_int: Math.max(1, Math.round(Number(form.stat_int) || 30)),
      stat_vit: Math.max(1, Math.round(Number(form.stat_vit) || 30)),
      stat_spr: Math.max(1, Math.round(Number(form.stat_spr) || 30)),
      stat_agi: Math.max(1, Math.round(Number(form.stat_agi) || 30)),
      stat_luk: Math.max(1, Math.round(Number(form.stat_luk) || 30)),
      location_id: effectiveRegion.value.id,
      location_name: effectiveRegion.value.name
    },
    world: {
      id: 'world',
      chapter_id: form.chapter_id,
      main_story_stage: stage,
      year: 987,
      month: 3,
      day: 1,
      hour: 7,
      minute: 30,
      time_slot: '清晨',
      weather: form.weather || '晴',
      current_event_id: 'none',
      turn: 1
    },
    inventory,
    relations: {},
    faction_reputation: {},
    quests: {},
    skills,
    conditions
  };
}

function buildOpeningPrompt(dnf) {
  const p = dnf.player;
  const stageLabel = form.plotEnabled
    ? `${STAGES[dnf.world.main_story_stage]} · ${CHAPTERS[dnf.world.chapter_id]}`
    : '自由探索模式（主线剧情已暂停）';
  const eq = Object.values(dnf.inventory).filter(x => x.equipped).map(x => `${x.name}（${x.rarity}/${x.condition}）`).join('、') || '无特别佩带';
  const sk = Object.values(dnf.skills).map(x => `${x.name}〔${x.mastery}〕`).join('、') || '无';
  const cd = Object.values(dnf.conditions).map(x => `${x.name}（${x.note}）`).join('；') || '身心如常';

  return [
    `【启程登记完成 · 开启第一回合】`,
    `角色：${p.name}（${p.gender}，${p.age}岁）｜出身身份：${p.identity}`,
    `职业：${p.class_name}${p.subclass_name ? ` / 副职业：${p.subclass_name}` : ''}（Lv.${p.level}）`,
    form.appearance.trim() ? `外貌特征：${form.appearance.trim()}` : '',
    `起始地点：${p.location_name}｜天气：${dnf.world.weather}｜剧情模式：${stageLabel}`,
    `随身佩带：${eq}｜已掌握技艺：${sk}｜当前状态：${cd}`,
    form.openingNote.trim() ? `开局情境：${form.openingNote.trim()}` : `请以${p.location_name}的清晨为起点，结合以上人物身份、佩带与当前局势，自然展开第一幕沉浸式开篇。`
  ].filter(Boolean).join('\n');
}

async function launchAdventure() {
  if (submitting.value) return;
  submitting.value = true;
  statusKind.value = 'info';
  statusMsg.value = '正在登记档案并同步 MVU 与世界书…';

  const dnf = buildDnfPayload();
  const promptText = buildOpeningPrompt(dnf);
  fallbackPrompt.value = promptText;

  let mvuSaved = false;
  try {
    const M = mvuApi();
    const w = hostWin();
    const ctx = w?.SillyTavern?.getContext?.();
    const floor = stateFloor() >= 0 ? stateFloor() : (ctx?.chat?.length ? ctx.chat.length - 1 : 0);
    if (M && typeof M.getMvuData === 'function' && typeof M.replaceMvuData === 'function') {
      const existing = M.getMvuData({ type: 'message', message_id: floor }) || { stat_data: {} };
      if (!existing.stat_data || typeof existing.stat_data !== 'object') existing.stat_data = {};
      existing.stat_data.dnf = dnf;
      await M.replaceMvuData(existing, { type: 'message', message_id: floor });
      try { if (typeof window.eventEmit === 'function') window.eventEmit('mag_variable_update_ended', existing); } catch (_) {}
      mvuSaved = true;
    }
  } catch (_) {}

  emitWorldbookSync(form.plotEnabled, dnf.world.main_story_stage);

  let sent = false;
  try {
    const ts = typeof window.triggerSlash === 'function'
      ? window.triggerSlash
      : (hostWin() && typeof hostWin().triggerSlash === 'function' ? hostWin().triggerSlash : null);
    if (ts) {
      await ts(`/send ${promptText} |/trigger`);
      sent = true;
    }
  } catch (_) {}

  submitting.value = false;
  if (sent) {
    statusKind.value = 'ok';
    statusMsg.value = mvuSaved ? '档案已落盘并同步世界书，正在唤醒首回合剧情…' : '已发送开局指令…';
  } else {
    statusKind.value = 'ok';
    statusMsg.value = (mvuSaved ? 'MVU 档案与世界书已写入！' : '角色设定已生成！') + ' 请点下方按钮复制后发送。';
  }
}

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(fallbackPrompt.value);
    statusKind.value = 'ok';
    statusMsg.value = '已复制到剪贴板，粘贴至输入框发送即可！';
  } catch (_) {
    statusKind.value = 'err';
    statusMsg.value = '请手动全选下方文本框复制。';
  }
}

onMounted(() => {
  try {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'parchment') theme.value = savedTheme;
  } catch (_) {}
  try {
    const ctx = hostWin()?.SillyTavern?.getContext?.();
    if (ctx) {
      const u = typeof ctx.substituteParams === 'function' ? ctx.substituteParams('{{user}}') : ctx.name1;
      if (u && u !== '{{user}}') form.name = u;
    }
  } catch (_) {}
});
</script>

<template>
  <div class="dnf-shell" :data-theme="theme">
    <div class="dnf-frame">
      <!-- Compact Header -->
      <div class="dnf-topbar">
        <div class="dnf-top-left">
          <div style="display:flex;align-items:center;gap:8px">
            <ScrollText style="width:17px;height:17px;color:var(--accent)" />
            <b style="font-size:14.5px;letter-spacing:.04em">DNF《大转移后：万途》· 启程登记簿</b>
          </div>
          <div style="font-size:11px;color:var(--dim)">可自由捏人直入阿拉德，或展开下方导览切换至 3 套预设剧情开场</div>
        </div>
        <div class="dnf-top-actions">
          <button type="button" class="dnf-toggle-btn" @click="showPresetsGuide = !showPresetsGuide">
            <Compass style="width:13px;height:13px;color:var(--accent)" />
            <span>预设开场 (3)</span>
            <ChevronDown v-if="!showPresetsGuide" style="width:13px;height:13px" />
            <ChevronRight v-else style="width:13px;height:13px;transform:rotate(90deg)" />
          </button>
          <button type="button" class="dnf-icon-btn" :title="theme === 'parchment' ? '切换暗钢金' : '切换暖羊皮纸'" @click="toggleTheme">
            <Moon v-if="theme === 'parchment'" />
            <Sun v-else />
          </button>
        </div>
      </div>

      <!-- Accordion: Guide to the 3 Classic Preset Openings -->
      <div v-if="showPresetsGuide" class="cs-guide-drawer">
        <div class="cs-guide-grid">
          <div v-for="op in PRESET_OPENINGS" :key="op.swipeIdx" class="cs-guide-card">
            <div class="cs-guide-head">
              <span class="dnf-pill-tag">{{ op.tag }}</span>
              <button type="button" class="cs-jump-btn" @click="jumpToGreeting(op.swipeIdx, op.title)">切换此开场 →</button>
            </div>
            <b class="cs-guide-title">{{ op.title }}</b>
            <p class="cs-guide-desc">{{ op.desc }}</p>
          </div>
        </div>
      </div>

      <!-- Clean 3-Tab Switcher (Compact, Non-Rigid) -->
      <div class="dnf-tabs">
        <button type="button" class="dnf-tab" :class="{ active: tab === 'char' }" @click="tab = 'char'"><User /><span>角色与职业</span></button>
        <button type="button" class="dnf-tab" :class="{ active: tab === 'gear' }" @click="tab = 'gear'"><Backpack /><span>原生器物与技艺</span></button>
        <button type="button" class="dnf-tab" :class="{ active: tab === 'launch' }" @click="tab = 'launch'"><MapPin /><span>落脚点与启程</span></button>
      </div>

      <div class="dnf-body">
        <!-- TAB 1: Character + Class + 6 Stats (Balanced 2-Column Dashboard, NO Long Empty Bars) -->
        <div v-if="tab === 'char'" class="cs-2col">
          <!-- Left: Identity Card -->
          <div class="dnf-card cs-col-stack">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><User />身份档案</span></div>

            <div class="cs-pair">
              <label class="cs-f">
                <span>姓名</span>
                <input v-model="form.name" class="cs-in" placeholder="角色名" />
              </label>
              <label class="cs-f" style="max-width:92px">
                <span>年龄</span>
                <input v-model.number="form.age" type="number" min="1" max="999" class="cs-in" />
              </label>
            </div>

            <div class="cs-pair">
              <label class="cs-f">
                <span>性别</span>
                <select v-model="form.genderPreset" class="cs-in">
                  <option value="男">男</option>
                  <option value="女">女</option>
                  <option value="__custom__">自定义…</option>
                </select>
              </label>
              <label v-if="form.genderPreset === '__custom__'" class="cs-f">
                <span>输入性别</span>
                <input v-model="form.genderCustom" class="cs-in" placeholder="如：中性/不详" />
              </label>
              <label v-else class="cs-f">
                <span>副职业</span>
                <select v-model="form.subclassPreset" class="cs-in">
                  <option v-for="sc in SUBCLASS_PRESETS" :key="sc.id" :value="sc.id">{{ sc.name || '无副职业' }}</option>
                  <option value="__custom__">自定义副职业…</option>
                </select>
              </label>
            </div>

            <div v-if="form.genderPreset === '__custom__' || form.subclassPreset === '__custom__'" class="cs-pair">
              <label v-if="form.genderPreset === '__custom__'" class="cs-f">
                <span>副职业</span>
                <select v-model="form.subclassPreset" class="cs-in">
                  <option v-for="sc in SUBCLASS_PRESETS" :key="sc.id" :value="sc.id">{{ sc.name || '无副职业' }}</option>
                  <option value="__custom__">自定义副职业…</option>
                </select>
              </label>
              <label v-if="form.subclassPreset === '__custom__'" class="cs-f">
                <span>自定副职业名</span>
                <input v-model="form.subclassCustom" class="cs-in" placeholder="如：草药师、铸剑学徒" />
              </label>
            </div>

            <div class="cs-pair">
              <label class="cs-f">
                <span>出身身份（下拉选择）</span>
                <select v-model="form.originPreset" class="cs-in">
                  <option v-for="o in ORIGIN_PRESETS" :key="o" :value="o">{{ o }}</option>
                  <option value="__custom__">自定义出身身份…</option>
                </select>
              </label>
              <label v-if="form.originPreset === '__custom__'" class="cs-f">
                <span>填写自定义身份</span>
                <input v-model="form.originCustom" class="cs-in" placeholder="如：没落公国贵族" />
              </label>
            </div>

            <label class="cs-f">
              <span>外貌与衣着特征（选填）</span>
              <textarea v-model="form.appearance" rows="2" class="cs-in cs-ta" placeholder="例：黑色短发，左臂缠暗红布带，旧灰风衣…"></textarea>
            </label>
          </div>

          <!-- Right: Class & 6 Stats Card -->
          <div class="dnf-card cs-col-stack">
            <div class="dnf-card-hd">
              <span class="dnf-card-hd-title"><Swords />职业与六维</span>
              <button type="button" class="cs-mini-btn" @click="recalcStats"><RefreshCw style="width:11px;height:11px" />重算公式</button>
            </div>

            <div class="cs-pair">
              <label class="cs-f">
                <span>职业谱系</span>
                <select v-model.number="form.lineageIdx" class="cs-in" @change="onLineageChange">
                  <option v-for="(lin, i) in JOB_LINEAGES" :key="lin.lineage" :value="i">{{ lin.lineage }}</option>
                </select>
              </label>
              <label class="cs-f">
                <span>转职 / 预设</span>
                <select v-model="form.jobPreset" class="cs-in" @change="onJobChange">
                  <option v-for="j in currentLineage.jobs" :key="j.id" :value="j.id">{{ j.name }}</option>
                </select>
              </label>
            </div>

            <div class="cs-pair">
              <label class="cs-f">
                <span>自创职业名（留空用上方预设）</span>
                <input v-model="form.customClassName" class="cs-in" placeholder="例：流浪太刀客" />
              </label>
              <label class="cs-f" style="max-width:110px">
                <span>成长偏向</span>
                <select v-model="form.bias" class="cs-in" @change="recalcStats">
                  <option value="phys">物理近战</option>
                  <option value="magic">魔法输出</option>
                  <option value="support">辅助防御</option>
                  <option value="balanced">均衡成长</option>
                </select>
              </label>
            </div>

            <div class="cs-triple">
              <label class="cs-f">
                <span>起始等级</span>
                <input v-model.number="form.level" type="number" min="1" max="110" class="cs-in" @change="recalcStats" />
              </label>
              <label class="cs-f">
                <span>初始金币 (Z)</span>
                <input v-model.number="form.gold" type="number" min="0" class="cs-in" />
              </label>
              <div class="cs-f">
                <span>快速档位</span>
                <div class="cs-lv-pills">
                  <button type="button" class="cs-pill" :class="{ on: form.level === 1 }" @click="form.level = 1; recalcStats()">1</button>
                  <button type="button" class="cs-pill" :class="{ on: form.level === 15 }" @click="form.level = 15; recalcStats()">15</button>
                  <button type="button" class="cs-pill" :class="{ on: form.level === 50 }" @click="form.level = 50; recalcStats()">50</button>
                </div>
              </div>
            </div>

            <div class="cs-stat-grid">
              <label class="cs-st"><span>力量</span><input v-model.number="form.stat_str" type="number" min="1" /></label>
              <label class="cs-st"><span>智力</span><input v-model.number="form.stat_int" type="number" min="1" /></label>
              <label class="cs-st"><span>体力</span><input v-model.number="form.stat_vit" type="number" min="1" @change="syncHpMpFromStats" /></label>
              <label class="cs-st"><span>精神</span><input v-model.number="form.stat_spr" type="number" min="1" @change="syncHpMpFromStats" /></label>
              <label class="cs-st"><span>敏捷</span><input v-model.number="form.stat_agi" type="number" min="1" /></label>
              <label class="cs-st"><span>幸运</span><input v-model.number="form.stat_luk" type="number" min="1" /></label>
            </div>

            <div class="cs-pair">
              <label class="cs-st"><span>HP 上限</span><input v-model.number="form.max_hp" type="number" min="50" style="width:74px" /></label>
              <label class="cs-st"><span>MP 上限</span><input v-model.number="form.max_mp" type="number" min="20" style="width:74px" /></label>
            </div>
          </div>
        </div>

        <!-- TAB 2: Native Armory, Supplies, Skills & Conditions (Balanced 2-Column) -->
        <div v-else-if="tab === 'gear'" class="cs-2col">
          <!-- Left: Native Equipment & Supplies -->
          <div class="dnf-card cs-col-stack">
            <div class="dnf-card-hd">
              <span class="dnf-card-hd-title"><Swords />原生兵器与护甲</span>
              <div style="display:flex;gap:10px">
                <label class="cs-chk"><input type="checkbox" v-model="form.hasWeapon" />佩兵</label>
                <label class="cs-chk"><input type="checkbox" v-model="form.hasArmor" />穿甲</label>
              </div>
            </div>

            <div v-if="form.hasWeapon" class="cs-subbox">
              <div class="cs-pair">
                <label class="cs-f">
                  <span>主兵（DNF 原生库）</span>
                  <select v-model="form.weaponPresetId" class="cs-in" @change="onWeaponPresetChange">
                    <option v-for="w in NATIVE_WEAPONS" :key="w.id" :value="w.id">{{ w.name }}（{{ w.rarity }}）</option>
                    <option value="__custom__">自定义兵器…</option>
                  </select>
                </label>
                <label class="cs-f">
                  <span>兵器名（可改写）</span>
                  <input v-model="form.weapon.name" class="cs-in" placeholder="输入兵器名" />
                </label>
              </div>
              <div class="cs-pair">
                <label class="cs-f">
                  <span>品质</span>
                  <select v-model="form.weapon.rarity" class="cs-in"><option v-for="r in RARITIES" :key="r" :value="r">{{ r }}</option></select>
                </label>
                <label class="cs-f">
                  <span>损耗</span>
                  <select v-model="form.weapon.condition" class="cs-in"><option v-for="c in CONDITIONS_OPT" :key="c" :value="c">{{ c }}</option></select>
                </label>
              </div>
              <input v-model="form.weapon.desc" class="cs-in" placeholder="兵器手感与来历简介" />
            </div>

            <div v-if="form.hasArmor" class="cs-subbox">
              <div class="cs-pair">
                <label class="cs-f">
                  <span>护甲（DNF 原生库）</span>
                  <select v-model="form.armorPresetId" class="cs-in" @change="onArmorPresetChange">
                    <option v-for="a in NATIVE_ARMORS" :key="a.id" :value="a.id">{{ a.name }}（{{ a.rarity }}）</option>
                    <option value="__custom__">自定义护甲…</option>
                  </select>
                </label>
                <label class="cs-f">
                  <span>护甲名（可改写）</span>
                  <input v-model="form.armor.name" class="cs-in" placeholder="输入护甲名" />
                </label>
              </div>
              <div class="cs-pair">
                <label class="cs-f">
                  <span>品质</span>
                  <select v-model="form.armor.rarity" class="cs-in"><option v-for="r in RARITIES" :key="r" :value="r">{{ r }}</option></select>
                </label>
                <label class="cs-f">
                  <span>损耗</span>
                  <select v-model="form.armor.condition" class="cs-in"><option v-for="c in CONDITIONS_OPT" :key="c" :value="c">{{ c }}</option></select>
                </label>
              </div>
            </div>

            <div>
              <div style="font-size:11px;color:var(--dim);margin-bottom:6px">随身药剂与补给（点击勾选）</div>
              <div class="cs-chips">
                <button v-for="sp in NATIVE_SUPPLIES" :key="sp.id" type="button" class="cs-chip" :class="{ on: form.selectedSupplies.includes(sp.id) }" @click="toggleSupply(sp.id)">
                  {{ sp.name }} ×{{ sp.qty }}
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Skills & Conditions with Collapsible Custom Accordions -->
          <div class="dnf-card cs-col-stack">
            <div class="dnf-card-hd">
              <span class="dnf-card-hd-title"><Sparkles />初始技艺（{{ form.skills.length }}/4）</span>
              <button type="button" class="cs-mini-btn" @click="showCustomSkillBox = !showCustomSkillBox">
                <ChevronDown v-if="showCustomSkillBox" style="width:12px;height:12px" />
                <ChevronRight v-else style="width:12px;height:12px" />自创招式
              </button>
            </div>

            <div class="cs-pair">
              <select v-model="form.skillPickIdx" class="cs-in" @change="addPickedSkill">
                <option value="">＋ 从当前谱系原生招式中添加…</option>
                <option v-for="(sk, idx) in currentLineage.skills" :key="sk.name" :value="idx">{{ sk.name }}〔{{ sk.mastery }}〕</option>
              </select>
            </div>

            <div v-if="showCustomSkillBox" class="cs-subbox">
              <div class="cs-pair">
                <input v-model="form.newSkill.name" class="cs-in" placeholder="自创招式名" />
                <select v-model="form.newSkill.mastery" class="cs-in" style="max-width:100px">
                  <option v-for="m in MASTERIES" :key="m" :value="m">{{ m }}</option>
                </select>
              </div>
              <div class="cs-pair">
                <input v-model="form.newSkill.note" class="cs-in" placeholder="效果与真实代价" />
                <button type="button" class="dnf-story-apply" style="height:30px;padding:0 10px" @click="addCustomSkill"><Plus style="width:13px;height:13px" /></button>
              </div>
            </div>

            <div v-if="form.skills.length" class="cs-mini-list">
              <div v-for="(sk, i) in form.skills" :key="i" class="cs-mini-row">
                <div style="min-width:0"><b>{{ sk.name }}</b> <span class="dnf-tag">{{ sk.mastery }}</span> <span style="color:var(--dim);font-size:11px">{{ sk.note }}</span></div>
                <button type="button" class="cs-rm-btn" @click="removeSkill(i)"><Trash2 style="width:13px;height:13px" /></button>
              </div>
            </div>

            <div class="dnf-card-hd" style="margin-top:6px;padding-top:8px;border-top:1px dashed var(--border)">
              <span class="dnf-card-hd-title"><Shield />初始身心状态（选填）</span>
              <button type="button" class="cs-mini-btn" @click="showCustomCondBox = !showCustomCondBox">
                <ChevronDown v-if="showCustomCondBox" style="width:12px;height:12px" />
                <ChevronRight v-else style="width:12px;height:12px" />自定状态
              </button>
            </div>

            <div class="cs-chips">
              <button v-for="c in CONDITION_PRESETS" :key="c.name" type="button" class="cs-chip" :class="{ on: form.conditions.some(x => x.name === c.name) }" @click="togglePresetCondition(c)">{{ c.kind }}·{{ c.name }}</button>
            </div>

            <div v-if="showCustomCondBox" class="cs-subbox">
              <div class="cs-pair">
                <input v-model="form.newCond.name" class="cs-in" placeholder="状态名" />
                <select v-model="form.newCond.kind" class="cs-in" style="max-width:86px"><option value="伤势">伤势</option><option value="异常">异常</option><option value="增益">增益</option></select>
              </div>
              <div class="cs-pair">
                <input v-model="form.newCond.note" class="cs-in" placeholder="具体体感与行动限制" />
                <button type="button" class="dnf-story-apply" style="height:30px;padding:0 10px" @click="addCustomCondition"><Plus style="width:13px;height:13px" /></button>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 3: Destination, Plot & Final Contract -->
        <div v-else class="cs-2col">
          <div class="dnf-card cs-col-stack">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><MapPin />落脚点与主线设置</span></div>

            <div class="cs-pair">
              <label class="cs-f">
                <span>启程地点</span>
                <select v-model="form.regionPresetId" class="cs-in">
                  <option v-for="r in REGION_PRESETS" :key="r.id" :value="r.id">{{ r.name }}</option>
                  <option value="__custom__">自定义地点…</option>
                </select>
              </label>
              <label v-if="form.regionPresetId === '__custom__'" class="cs-f">
                <span>输入地点名</span>
                <input v-model="form.customRegionName" class="cs-in" placeholder="如：艾尔文防线旧址" />
              </label>
              <label v-else class="cs-f" style="max-width:110px">
                <span>初始天气</span>
                <input v-model="form.weather" class="cs-in" placeholder="晴 / 薄雾" />
              </label>
            </div>

            <div class="cs-subbox">
              <label class="dnf-switch-wrap" style="margin-bottom:8px">
                <input type="checkbox" v-model="form.plotEnabled" />
                <span class="dnf-switch-track"></span>
                <span>{{ form.plotEnabled ? '主线剧情：开启（自动激活对应幕次）' : '主线剧情：暂停（纯自由探索）' }}</span>
              </label>
              <select v-model="form.chapter_id" class="cs-in" :disabled="!form.plotEnabled">
                <option v-for="opt in STORY_OPTIONS" :key="opt.chapter" :value="opt.chapter">{{ opt.label }}</option>
              </select>
            </div>

            <label class="cs-f">
              <span>开局情境补充（自由撰写，选填）</span>
              <textarea v-model="form.openingNote" rows="3" class="cs-in cs-ta" placeholder="写几句你希望首回合怎么开场，留空则由 AI 按地点与人设自然展开…"></textarea>
            </label>
          </div>

          <div class="dnf-card cs-col-stack" style="background:var(--bg-slot)">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><Check />行会启程核对单</span></div>
            <div class="dnf-kv-list">
              <div class="dnf-kv"><span>冒险者</span><b>{{ form.name }}（{{ effectiveGender }} · {{ form.age }}岁）</b></div>
              <div class="dnf-kv"><span>身份传承</span><b>{{ effectiveIdentity }} · {{ effectiveClass.name }}<template v-if="effectiveSubclass.name"> / {{ effectiveSubclass.name }}</template></b></div>
              <div class="dnf-kv"><span>等级资产</span><b>Lv.{{ form.level }} · HP {{ form.max_hp }} / MP {{ form.max_mp }} · {{ form.gold }} Z</b></div>
              <div class="dnf-kv"><span>随身佩带</span><b>{{ [form.hasWeapon ? form.weapon.name : '', form.hasArmor ? form.armor.name : ''].filter(Boolean).join('、') || '无' }}</b></div>
              <div class="dnf-kv"><span>落脚主线</span><b>{{ effectiveRegion.name }} · {{ form.plotEnabled ? STAGES[CHAPTER_STAGE[form.chapter_id]] : '自由探索' }}</b></div>
            </div>

            <button type="button" class="dnf-story-apply" style="height:36px;width:100%;margin-top:6px" :disabled="submitting" @click="launchAdventure">
              <Send style="width:14px;height:14px;vertical-align:-2px;margin-right:6px" />
              {{ submitting ? '正在登记启程…' : '盖章启程 · 踏入阿拉德' }}
            </button>

            <div v-if="statusMsg" class="dnf-toast" style="margin-top:4px" :style="statusKind === 'err' ? 'border-color:#b5342c' : ''">{{ statusMsg }}</div>
            <div v-if="fallbackPrompt && statusMsg.includes('复制')" style="display:flex;flex-direction:column;gap:6px">
              <textarea readonly rows="3" class="cs-in cs-ta" :value="fallbackPrompt"></textarea>
              <button type="button" class="dnf-back-btn" @click="copyPrompt"><Copy style="width:13px;height:13px" />复制开局档案</button>
            </div>
          </div>
        </div>

        <!-- Compact Navigation Footer -->
        <div class="cs-footer">
          <button v-if="tab !== 'char'" type="button" class="dnf-toggle-btn" @click="tab = tab === 'launch' ? 'gear' : 'char'">← 上一页</button>
          <span v-else style="font-size:11px;color:var(--faint)">也可直接点顶部页签自由跳转</span>
          <button v-if="tab !== 'launch'" type="button" class="dnf-story-apply" @click="tab = tab === 'char' ? 'gear' : 'launch'">下一页 →</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cs-2col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.cs-col-stack { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
.cs-pair { display: flex; gap: 8px; align-items: flex-end; min-width: 0; }
.cs-pair > * { flex: 1 1 0; min-width: 0; }
.cs-triple { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.cs-f { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: var(--dim); min-width: 0; }
.cs-in {
  width: 100%; min-width: 0; height: 30px; padding: 0 8px; border-radius: 5px;
  border: 1px solid var(--border-hi); background: var(--bg-slot); color: var(--ink);
  font-family: inherit; font-size: 12px;
}
.cs-ta { height: auto; padding: 6px 8px; resize: vertical; line-height: 1.48; }
.cs-subbox {
  display: flex; flex-direction: column; gap: 7px; padding: 9px 10px;
  border-radius: 6px; background: var(--bg-slot); border: 1px solid var(--border);
}
.cs-mini-btn {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 4px;
  border: 1px solid var(--border); background: var(--bg-slot); color: var(--dim); font-size: 11px; cursor: pointer;
}
.cs-mini-btn:hover { border-color: var(--accent); color: var(--ink); }
.cs-lv-pills { display: flex; gap: 4px; height: 30px; align-items: center; }
.cs-pill {
  flex: 1; height: 28px; border-radius: 4px; border: 1px solid var(--border);
  background: var(--bg-slot); color: var(--dim); font: 700 11px/1 Georgia, serif; cursor: pointer;
}
.cs-pill.on { border-color: var(--accent); background: var(--accent); color: #fff; }
.cs-stat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.cs-st {
  display: flex; align-items: center; justify-content: space-between; gap: 4px;
  padding: 5px 8px; border-radius: 5px; background: var(--bg-slot); border: 1px solid var(--border);
  font-size: 11.5px; color: var(--dim);
}
.cs-st input {
  width: 52px; text-align: right; border: 1px solid var(--border-hi); border-radius: 4px;
  background: var(--bg-card); color: var(--ink); padding: 2px 5px; font: 700 12.5px/1.2 Georgia, serif;
}
.cs-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.cs-chip {
  padding: 3px 9px; border-radius: 5px; border: 1px solid var(--border);
  background: var(--bg-slot); color: var(--dim); font-size: 11px; cursor: pointer; transition: all 0.14s;
}
.cs-chip:hover { border-color: var(--accent); color: var(--ink); }
.cs-chip.on { border-color: var(--accent); background: var(--accent); color: #fff; font-weight: 600; }
.cs-chk { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: var(--dim); cursor: pointer; }
.cs-mini-list { display: flex; flex-direction: column; gap: 5px; }
.cs-mini-row {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  padding: 5px 8px; border-radius: 5px; background: var(--bg-slot); border: 1px solid var(--border); font-size: 11.5px;
}
.cs-rm-btn { border: 0; background: transparent; color: var(--faint); cursor: pointer; }
.cs-rm-btn:hover { color: #b5342c; }
.cs-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border); }

/* Preset Openings Guide Accordion */
.cs-guide-drawer { padding: 11px 16px; background: var(--bg-bar); border-bottom: 1px solid var(--border); }
.cs-guide-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.cs-guide-card {
  display: flex; flex-direction: column; gap: 5px; padding: 9px 11px;
  border-radius: 6px; background: var(--bg-card); border: 1px solid var(--border);
}
.cs-guide-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.cs-jump-btn {
  border: 0; background: transparent; color: var(--accent); font-size: 11px; font-weight: 700; cursor: pointer;
}
.cs-jump-btn:hover { text-decoration: underline; }
.cs-guide-title { font-size: 12.5px; color: var(--ink); }
.cs-guide-desc { margin: 0; font-size: 11px; color: var(--dim); line-height: 1.48; }

@media (max-width: 720px) {
  .cs-2col, .cs-guide-grid { grid-template-columns: 1fr; }
  .cs-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
