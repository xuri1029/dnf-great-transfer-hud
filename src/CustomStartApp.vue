<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import {
  ScrollText, User, Swords, Backpack, MapPin, Sun, Moon,
  Check, Plus, Trash2, Sparkles, BookOpen, Send, Copy, RefreshCw, Shield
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
const step = ref(1);
const submitting = ref(false);
const statusMsg = ref('');
const statusKind = ref('info'); // info | ok | err
const fallbackPrompt = ref('');

const form = reactive({
  // Step 1: Identity
  name: '未命名冒险者',
  gender: '男',
  age: 20,
  identity: '自由冒险者',
  subclass_id: 'undecided',
  subclass_name: '',
  appearance: '',

  // Step 2: Class & 6 Stats
  lineageIdx: 1, // default 鬼剑士
  class_id: 'slayer',
  class_name: '鬼剑士',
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

  // Step 3: Native Equipment, Supplies, Skills, Conditions
  hasWeapon: true,
  weapon: { ...NATIVE_WEAPONS[0], condition: '完好' },
  hasArmor: true,
  armor: { ...NATIVE_ARMORS[0], condition: '完好' },
  selectedSupplies: ['itm-pot-hp', 'itm-misc-ration'],
  skills: [
    { name: '上挑', mastery: '熟练', source: '基础剑术', note: '沉肩挑斩打断敌方攻势，起手快但收势留隙。' }
  ],
  newSkill: { name: '', mastery: '初窥', source: '', note: '' },
  conditions: [],
  newCond: { name: '', kind: '异常', note: '' },

  // Step 4: Location, Plot, Opening
  location_id: 'silver-village',
  location_name: '银色村庄',
  plotEnabled: true,
  chapter_id: 'arad',
  weather: '晴',
  openingNote: ''
});

const RARITIES = ['普通', '高级', '稀有', '神器', '传说', '史诗', '神话'];
const CONDITIONS_OPT = ['完好', '磨损', '受损'];
const MASTERIES = ['初窥', '熟练', '精通', '登峰'];

const currentLineage = computed(() => JOB_LINEAGES[form.lineageIdx] || JOB_LINEAGES[0]);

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

function selectLineage(idx) {
  form.lineageIdx = idx;
  const lin = JOB_LINEAGES[idx];
  if (!lin) return;
  form.bias = lin.bias || 'balanced';
  if (lin.jobs && lin.jobs[0]) {
    form.class_id = lin.jobs[0].id;
    form.class_name = lin.jobs[0].name;
  }
  recalcStats();
}

function selectJob(job) {
  form.class_id = job.id;
  form.class_name = job.name;
  if (job.bias) form.bias = job.bias;
  else form.bias = currentLineage.value.bias || 'balanced';
  recalcStats();
}

function selectSubclass(sc) {
  form.subclass_id = sc.id;
  form.subclass_name = sc.name;
}

function pickWeapon(w) {
  form.hasWeapon = true;
  form.weapon = { ...w, condition: '完好' };
}

function pickArmor(a) {
  form.hasArmor = true;
  form.armor = { ...a, condition: '完好' };
}

function toggleSupply(id) {
  const idx = form.selectedSupplies.indexOf(id);
  if (idx >= 0) form.selectedSupplies.splice(idx, 1);
  else form.selectedSupplies.push(id);
}

function addPresetSkill(sk) {
  if (form.skills.length >= 4) {
    statusKind.value = 'err';
    statusMsg.value = '开局技艺最多记录 4 项，保持轻装上阵。';
    return;
  }
  if (form.skills.some(x => x.name === sk.name)) return;
  form.skills.push({ ...sk });
}

function addCustomSkill() {
  const nm = form.newSkill.name.trim();
  if (!nm) return;
  if (form.skills.length >= 4) return;
  form.skills.push({
    name: nm,
    mastery: form.newSkill.mastery || '初窥',
    source: form.newSkill.source.trim() || '自悟与历练',
    note: form.newSkill.note.trim() || '实战中打磨出的常用招式。'
  });
  form.newSkill.name = '';
  form.newSkill.source = '';
  form.newSkill.note = '';
}

function removeSkill(i) {
  form.skills.splice(i, 1);
}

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
}

function pickRegion(r) {
  form.location_id = r.id;
  form.location_name = r.name;
}

function buildDnfPayload() {
  const lv = Math.max(1, Math.min(110, Math.floor(Number(form.level) || 1)));
  const stage = CHAPTER_STAGE[form.chapter_id] || 'stage-01';
  const inventory = {};

  if (form.hasWeapon && form.weapon.name.trim()) {
    const wid = 'itm-start-weapon';
    inventory[wid] = {
      item_id: wid,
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
    const aid = 'itm-start-armor';
    inventory[aid] = {
      item_id: aid,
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
    skills[id] = {
      skill_id: id,
      name: sk.name,
      mastery: sk.mastery || '初窥',
      source: sk.source || '',
      note: sk.note || ''
    };
  });

  const conditions = {};
  form.conditions.forEach((c, idx) => {
    const id = 'cnd-init-' + (idx + 1);
    conditions[id] = {
      cond_id: id,
      name: c.name,
      kind: c.kind || '异常',
      note: c.note || ''
    };
  });

  const matchedRegion = REGION_PRESETS.find(r => r.name === form.location_name.trim());
  const locId = matchedRegion ? matchedRegion.id : (form.location_id || 'custom-loc');

  return {
    player: {
      id: 'player',
      name: form.name.trim() || '未命名冒险者',
      gender: form.gender.trim() || '未定',
      age: Number(form.age) || 20,
      identity: form.identity.trim() || '自由冒险者',
      class_id: form.class_id || 'custom',
      class_name: form.class_name.trim() || '未定',
      subclass_id: form.subclass_name.trim() ? (form.subclass_id || 'custom') : 'undecided',
      subclass_name: form.subclass_name.trim(),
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
      location_id: locId,
      location_name: form.location_name.trim() || '银色村庄'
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

  const lines = [
    `【启程登记完成 · 开启第一回合】`,
    `角色：${p.name}（${p.gender}，${p.age}岁）｜出身身份：${p.identity}`,
    `职业：${p.class_name}${p.subclass_name ? ` / 副职业：${p.subclass_name}` : ''}（Lv.${p.level}）`,
    form.appearance.trim() ? `外貌特征：${form.appearance.trim()}` : '',
    `起始地点：${p.location_name}｜天气：${dnf.world.weather}｜剧情模式：${stageLabel}`,
    `随身佩带：${eq}｜已掌握技艺：${sk}｜当前状态：${cd}`,
    form.openingNote.trim() ? `开局情境：${form.openingNote.trim()}` : `请以${p.location_name}的清晨为起点，结合以上人物身份、佩带与当前局势，自然展开第一幕沉浸式开篇。`
  ].filter(Boolean);
  return lines.join('\n');
}

async function launchAdventure() {
  if (submitting.value) return;
  submitting.value = true;
  statusKind.value = 'info';
  statusMsg.value = '正在登记档案并同步 MVU 与世界书…';

  const dnf = buildDnfPayload();
  const promptText = buildOpeningPrompt(dnf);
  fallbackPrompt.value = promptText;

  // 1. Write initial MVU state into current floor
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
  } catch (e) {
    console.warn('[万途·启程] MVU 写入异常:', e);
  }

  // 2. Sync plot worldbook switch
  emitWorldbookSync(form.plotEnabled, dnf.world.main_story_stage);

  // 3. Trigger SillyTavern send via Tavern Helper triggerSlash
  let sent = false;
  try {
    const ts = typeof window.triggerSlash === 'function'
      ? window.triggerSlash
      : (hostWin() && typeof hostWin().triggerSlash === 'function' ? hostWin().triggerSlash : null);
    if (ts) {
      await ts(`/send ${promptText} |/trigger`);
      sent = true;
    }
  } catch (e) {
    console.warn('[万途·启程] triggerSlash 异常:', e);
  }

  submitting.value = false;
  if (sent) {
    statusKind.value = 'ok';
    statusMsg.value = mvuSaved
      ? '档案已落盘并同步世界书，正在唤醒首回合剧情…'
      : '已发送开局指令（MVU 将随首回合自动同步）…';
  } else {
    statusKind.value = 'ok';
    statusMsg.value = (mvuSaved ? 'MVU 档案与世界书已写入完成！' : '角色设定已生成！') + ' 请点击下方按钮复制开局档案，粘贴到输入框发送即可启程。';
  }
}

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(fallbackPrompt.value);
    statusKind.value = 'ok';
    statusMsg.value = '已复制到剪贴板，直接粘贴至酒馆输入框发送即可！';
  } catch (_) {
    statusKind.value = 'err';
    statusMsg.value = '浏览器限制自动复制，请手动全选下方文本框复制。';
  }
}

onMounted(() => {
  try {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'parchment') theme.value = savedTheme;
  } catch (_) {}
  // Read Persona username from host SillyTavern if available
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
      <!-- Header: DNF Guild Registry Masthead -->
      <div class="dnf-topbar">
        <div class="dnf-top-left">
          <div style="display:flex;align-items:center;gap:8px">
            <ScrollText style="width:18px;height:18px;color:var(--accent)" />
            <b style="font-size:15px;letter-spacing:.05em">创新世纪 · 冒险者行会启程名录</b>
          </div>
          <div style="font-size:11.5px;color:var(--dim)">所有预设均支持自由改写——确认盖章后自动写入 MVU 档案并开启首回合</div>
        </div>
        <div class="dnf-top-actions">
          <button type="button" class="dnf-icon-btn" :title="theme === 'parchment' ? '切换暗钢金' : '切换暖羊皮纸'" @click="toggleTheme">
            <Moon v-if="theme === 'parchment'" />
            <Sun v-else />
          </button>
        </div>
      </div>

      <!-- 4-Step Guild Ribbon -->
      <div class="dnf-tabs">
        <button type="button" class="dnf-tab" :class="{ active: step === 1 }" @click="step = 1"><User /><span>① 身份立契</span></button>
        <button type="button" class="dnf-tab" :class="{ active: step === 2 }" @click="step = 2"><Swords /><span>② 职业与六维</span></button>
        <button type="button" class="dnf-tab" :class="{ active: step === 3 }" @click="step = 3"><Backpack /><span>③ 器物与技艺</span></button>
        <button type="button" class="dnf-tab" :class="{ active: step === 4 }" @click="step = 4"><MapPin /><span>④ 启程落脚</span></button>
      </div>

      <div class="dnf-body">
        <!-- STEP 1: Identity -->
        <div v-if="step === 1" class="cs-stack">
          <div class="dnf-card cs-grid-3">
            <label class="cs-field">
              <span>姓名 / 称呼</span>
              <input v-model="form.name" class="cs-input" placeholder="输入角色名" />
            </label>
            <label class="cs-field">
              <span>性别（可手填）</span>
              <div class="cs-inline">
                <button type="button" class="cs-chip" :class="{ on: form.gender === '男' }" @click="form.gender = '男'">男</button>
                <button type="button" class="cs-chip" :class="{ on: form.gender === '女' }" @click="form.gender = '女'">女</button>
                <input v-model="form.gender" class="cs-input" style="flex:1;min-width:60px" placeholder="自定" />
              </div>
            </label>
            <label class="cs-field">
              <span>年龄</span>
              <input v-model.number="form.age" type="number" min="1" max="999" class="cs-input" />
            </label>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><User />出身与身份（点选或自由改写）</span></div>
            <div class="cs-chips" style="margin-bottom:8px">
              <button v-for="o in ORIGIN_PRESETS" :key="o" type="button" class="cs-chip" :class="{ on: form.identity === o }" @click="form.identity = o">{{ o }}</button>
            </div>
            <input v-model="form.identity" class="cs-input" placeholder="自由输入任意身份，如：没落贝尔玛尔贵族、G.S.D 记名弟子…" />
          </div>

          <div class="dnf-card cs-grid-2">
            <div class="cs-field">
              <span>副职业（选填，可自填）</span>
              <div class="cs-chips" style="margin-bottom:6px">
                <button v-for="sc in SUBCLASS_PRESETS" :key="sc.id" type="button" class="cs-chip" :class="{ on: form.subclass_name === sc.name }" @click="selectSubclass(sc)">{{ sc.name || '无' }}</button>
              </div>
              <input v-model="form.subclass_name" class="cs-input" placeholder="或输入自定义副职业，如：草药师、铸剑学徒" />
            </div>
            <label class="cs-field">
              <span>外貌与衣着特征（选填）</span>
              <textarea v-model="form.appearance" rows="3" class="cs-input cs-textarea" placeholder="例：黑色短发，左臂缠着暗红布带，常穿一件洗旧的深灰风衣…"></textarea>
            </label>
          </div>
        </div>

        <!-- STEP 2: Class & 6 Stats -->
        <div v-else-if="step === 2" class="cs-stack">
          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><Swords />职业谱系与转职（支持自由自创）</span></div>
            <div class="cs-chips" style="margin-bottom:8px">
              <button v-for="(lin, i) in JOB_LINEAGES" :key="lin.lineage" type="button" class="cs-chip" :class="{ on: form.lineageIdx === i }" @click="selectLineage(i)">{{ lin.lineage }}</button>
            </div>
            <div class="cs-chips" style="margin-bottom:10px">
              <button v-for="j in currentLineage.jobs" :key="j.id" type="button" class="cs-chip sub" :class="{ on: form.class_name === j.name }" @click="selectJob(j)">{{ j.name }}</button>
            </div>
            <label class="cs-field">
              <span>自定义职业 / 流派名（直接改写即可覆盖预设）</span>
              <input v-model="form.class_name" class="cs-input" placeholder="可自由填写任意职业或自创流派名" />
            </label>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd">
              <span class="dnf-card-hd-title"><Sparkles />起始等级与六维（无上限，全可手动微调）</span>
              <button type="button" class="dnf-back-btn" @click="recalcStats"><RefreshCw style="width:12px;height:12px" />按公式重算</button>
            </div>
            <div class="cs-grid-3" style="margin-bottom:10px">
              <div class="cs-field">
                <span>起始等级（1–110）</span>
                <div class="cs-inline">
                  <button v-for="lvOpt in [1, 15, 50, 75]" :key="lvOpt" type="button" class="cs-chip" :class="{ on: form.level === lvOpt }" @click="form.level = lvOpt; recalcStats()">Lv.{{ lvOpt }}</button>
                  <input v-model.number="form.level" type="number" min="1" max="110" class="cs-input" style="width:68px" @change="recalcStats" />
                </div>
              </div>
              <div class="cs-field">
                <span>属性成长偏向</span>
                <div class="cs-inline">
                  <button v-for="[bk, bl] in [['phys','物理'],['magic','魔法'],['support','辅助'],['balanced','均衡']]" :key="bk" type="button" class="cs-chip" :class="{ on: form.bias === bk }" @click="form.bias = bk; recalcStats()">{{ bl }}</button>
                </div>
              </div>
              <label class="cs-field">
                <span>初始金币（Z）</span>
                <input v-model.number="form.gold" type="number" min="0" class="cs-input" />
              </label>
            </div>

            <div class="dnf-stats-grid" style="margin-bottom:10px">
              <label class="cs-stat-edit"><span>力量</span><input v-model.number="form.stat_str" type="number" min="1" /></label>
              <label class="cs-stat-edit"><span>智力</span><input v-model.number="form.stat_int" type="number" min="1" /></label>
              <label class="cs-stat-edit"><span>体力</span><input v-model.number="form.stat_vit" type="number" min="1" @change="syncHpMpFromStats" /></label>
              <label class="cs-stat-edit"><span>精神</span><input v-model.number="form.stat_spr" type="number" min="1" @change="syncHpMpFromStats" /></label>
              <label class="cs-stat-edit"><span>敏捷</span><input v-model.number="form.stat_agi" type="number" min="1" /></label>
              <label class="cs-stat-edit"><span>幸运</span><input v-model.number="form.stat_luk" type="number" min="1" /></label>
            </div>

            <div class="cs-grid-2">
              <label class="cs-stat-edit"><span>HP 上限</span><input v-model.number="form.max_hp" type="number" min="50" /></label>
              <label class="cs-stat-edit"><span>MP 上限</span><input v-model.number="form.max_mp" type="number" min="20" /></label>
            </div>
          </div>
        </div>

        <!-- STEP 3: Native Armory, Supplies, Skills & Conditions -->
        <div v-else-if="step === 3" class="cs-stack">
          <div class="dnf-card">
            <div class="dnf-card-hd">
              <span class="dnf-card-hd-title"><Swords />随身主兵（DNF 原生库点选，下方可自由改写）</span>
              <label class="cs-chk"><input type="checkbox" v-model="form.hasWeapon" />佩带主兵</label>
            </div>
            <template v-if="form.hasWeapon">
              <div class="cs-chips" style="margin-bottom:8px">
                <button v-for="w in NATIVE_WEAPONS" :key="w.id" type="button" class="cs-chip" :class="{ on: form.weapon.name === w.name }" @click="pickWeapon(w)">{{ w.name }}</button>
              </div>
              <div class="cs-grid-3" style="margin-bottom:6px">
                <input v-model="form.weapon.name" class="cs-input" placeholder="自定义兵器名" />
                <select v-model="form.weapon.rarity" class="cs-input"><option v-for="r in RARITIES" :key="r" :value="r">品质：{{ r }}</option></select>
                <select v-model="form.weapon.condition" class="cs-input"><option v-for="c in CONDITIONS_OPT" :key="c" :value="c">状况：{{ c }}</option></select>
              </div>
              <input v-model="form.weapon.desc" class="cs-input" placeholder="自定义兵器来历与手感简介" />
            </template>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd">
              <span class="dnf-card-hd-title"><Shield />随身护甲（DNF 原生库点选，可自由改写）</span>
              <label class="cs-chk"><input type="checkbox" v-model="form.hasArmor" />穿戴护甲</label>
            </div>
            <template v-if="form.hasArmor">
              <div class="cs-chips" style="margin-bottom:8px">
                <button v-for="a in NATIVE_ARMORS" :key="a.id" type="button" class="cs-chip" :class="{ on: form.armor.name === a.name }" @click="pickArmor(a)">{{ a.name }}</button>
              </div>
              <div class="cs-grid-3" style="margin-bottom:6px">
                <input v-model="form.armor.name" class="cs-input" placeholder="自定义护甲名" />
                <select v-model="form.armor.rarity" class="cs-input"><option v-for="r in RARITIES" :key="r" :value="r">品质：{{ r }}</option></select>
                <select v-model="form.armor.condition" class="cs-input"><option v-for="c in CONDITIONS_OPT" :key="c" :value="c">状况：{{ c }}</option></select>
              </div>
              <input v-model="form.armor.desc" class="cs-input" placeholder="自定义护甲简介" />
            </template>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><Backpack />随身原生药剂与补给（多选）</span></div>
            <div class="cs-chips">
              <button v-for="sp in NATIVE_SUPPLIES" :key="sp.id" type="button" class="cs-chip" :class="{ on: form.selectedSupplies.includes(sp.id) }" @click="toggleSupply(sp.id)">
                {{ sp.name }} ×{{ sp.qty }}
              </button>
            </div>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><Sparkles />初始掌握技艺（最多 4 项，支持自创）</span></div>
            <div class="cs-chips" style="margin-bottom:8px">
              <button v-for="sk in currentLineage.skills" :key="sk.name" type="button" class="cs-chip sub" @click="addPresetSkill(sk)">+ {{ sk.name }}</button>
            </div>
            <div v-if="form.skills.length" class="cs-mini-list" style="margin-bottom:8px">
              <div v-for="(sk, i) in form.skills" :key="i" class="cs-mini-row">
                <div><b>{{ sk.name }}</b> <span class="dnf-tag">{{ sk.mastery }}</span> <small style="color:var(--dim)">{{ sk.note }}</small></div>
                <button type="button" class="cs-rm-btn" @click="removeSkill(i)"><Trash2 style="width:13px;height:13px" /></button>
              </div>
            </div>
            <div class="cs-grid-3">
              <input v-model="form.newSkill.name" class="cs-input" placeholder="自定义招式名" />
              <select v-model="form.newSkill.mastery" class="cs-input"><option v-for="m in MASTERIES" :key="m" :value="m">境界：{{ m }}</option></select>
              <div class="cs-inline">
                <input v-model="form.newSkill.note" class="cs-input" style="flex:1" placeholder="效果与代价" />
                <button type="button" class="dnf-back-btn" @click="addCustomSkill"><Plus style="width:13px;height:13px" /></button>
              </div>
            </div>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><BookOpen />初始身心状态（选填，不选则身心如常）</span></div>
            <div class="cs-chips" style="margin-bottom:8px">
              <button v-for="c in CONDITION_PRESETS" :key="c.name" type="button" class="cs-chip" :class="{ on: form.conditions.some(x => x.name === c.name) }" @click="togglePresetCondition(c)">{{ c.kind }} · {{ c.name }}</button>
            </div>
            <div class="cs-grid-3">
              <input v-model="form.newCond.name" class="cs-input" placeholder="自定义状态名" />
              <select v-model="form.newCond.kind" class="cs-input"><option value="伤势">伤势</option><option value="异常">异常</option><option value="增益">增益</option></select>
              <div class="cs-inline">
                <input v-model="form.newCond.note" class="cs-input" style="flex:1" placeholder="具体体感与限制" />
                <button type="button" class="dnf-back-btn" @click="addCustomCondition"><Plus style="width:13px;height:13px" /></button>
              </div>
            </div>
          </div>
        </div>

        <!-- STEP 4: Destination, Plot & Launch -->
        <div v-else class="cs-stack">
          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><MapPin />启程落脚点（点选或自由填写）</span></div>
            <div class="cs-chips" style="margin-bottom:8px">
              <button v-for="r in REGION_PRESETS" :key="r.id" type="button" class="cs-chip" :class="{ on: form.location_name === r.name }" @click="pickRegion(r)">{{ r.name }}</button>
            </div>
            <div class="cs-grid-2">
              <label class="cs-field"><span>落脚地点</span><input v-model="form.location_name" class="cs-input" placeholder="可输入任意阿拉德/天界/魔界地点" /></label>
              <label class="cs-field"><span>初始天气</span><input v-model="form.weather" class="cs-input" placeholder="晴 / 薄雾 / 阴雨 / 飘雪" /></label>
            </div>
          </div>

          <div class="dnf-card">
            <div class="dnf-card-hd"><span class="dnf-card-hd-title"><BookOpen />主线剧情模式（自动同步世界书）</span></div>
            <div class="dnf-story-ctrl-group">
              <label class="dnf-switch-wrap">
                <input type="checkbox" v-model="form.plotEnabled" />
                <span class="dnf-switch-track"></span>
                <span>{{ form.plotEnabled ? '开启主线剧情' : '暂停主线（纯自由探索，关闭剧情世界书）' }}</span>
              </label>
              <select v-model="form.chapter_id" class="dnf-story-select" :disabled="!form.plotEnabled">
                <option v-for="opt in STORY_OPTIONS" :key="opt.chapter" :value="opt.chapter">{{ opt.label }}</option>
              </select>
            </div>
          </div>

          <div class="dnf-card">
            <label class="cs-field">
              <span>开局情境 / 个人背景补充（自由撰写，选填）</span>
              <textarea v-model="form.openingNote" rows="3" class="cs-input cs-textarea" placeholder="例：昨晚刚从坍塌的赫顿玛尔西街逃出，怀里揣着半封未寄出的家书，准备去银色村庄打听线索…"></textarea>
            </label>
          </div>

          <!-- Summary Card -->
          <div class="dnf-card" style="background:var(--bg-slot)">
            <div class="dnf-card-hd" style="margin-bottom:6px"><span class="dnf-card-hd-title"><Check />启程登记核对</span></div>
            <div style="font-size:12px;color:var(--ink);line-height:1.7">
              <b>{{ form.name }}</b>（{{ form.gender }} · {{ form.age }}岁 · {{ form.identity }}）｜
              <b>{{ form.class_name }}</b><template v-if="form.subclass_name">（{{ form.subclass_name }}）</template> Lv.{{ form.level }}｜
              HP {{ form.max_hp }} / MP {{ form.max_mp }}｜金币 {{ form.gold }} Z<br />
              佩带：{{ [form.hasWeapon ? form.weapon.name : '', form.hasArmor ? form.armor.name : ''].filter(Boolean).join('、') || '无' }}｜
              落脚：<b>{{ form.location_name }}</b>｜
              主线：{{ form.plotEnabled ? (STAGES[CHAPTER_STAGE[form.chapter_id]] + ' · ' + CHAPTERS[form.chapter_id]) : '自由探索（已暂停）' }}
            </div>
          </div>

          <div v-if="statusMsg" class="dnf-toast" :style="statusKind === 'err' ? 'border-color:#b5342c' : ''">{{ statusMsg }}</div>

          <div v-if="fallbackPrompt && statusMsg.includes('复制')" class="dnf-card">
            <textarea readonly rows="4" class="cs-input cs-textarea" :value="fallbackPrompt" style="margin-bottom:6px"></textarea>
            <button type="button" class="dnf-back-btn" @click="copyPrompt"><Copy style="width:13px;height:13px" />复制开局档案</button>
          </div>
        </div>

        <!-- Step Footer Controls -->
        <div class="cs-footer">
          <button v-if="step > 1" type="button" class="dnf-toggle-btn" @click="step--">上一步</button>
          <span v-else></span>
          <div style="display:flex;gap:8px">
            <button v-if="step < 4" type="button" class="dnf-story-apply" @click="step++">下一步 →</button>
            <button v-else type="button" class="dnf-story-apply" :disabled="submitting" @click="launchAdventure">
              <Send style="width:13px;height:13px;vertical-align:-2px;margin-right:5px" />
              {{ submitting ? '正在登记启程…' : '盖章启程 · 踏入阿拉德' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cs-stack { display: flex; flex-direction: column; gap: 11px; }
.cs-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.cs-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.cs-field { display: flex; flex-direction: column; gap: 5px; font-size: 11.5px; color: var(--dim); min-width: 0; }
.cs-input {
  width: 100%; min-width: 0; height: 32px; padding: 0 9px; border-radius: 5px;
  border: 1px solid var(--border-hi); background: var(--bg-slot); color: var(--ink);
  font-family: inherit; font-size: 12px;
}
.cs-textarea { height: auto; padding: 7px 9px; resize: vertical; line-height: 1.5; }
.cs-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.cs-inline { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.cs-chip {
  padding: 4px 10px; border-radius: 5px; border: 1px solid var(--border);
  background: var(--bg-slot); color: var(--dim); font-size: 11.5px; cursor: pointer;
  transition: all 0.14s;
}
.cs-chip:hover { border-color: var(--accent); color: var(--ink); }
.cs-chip.on { border-color: var(--accent); background: var(--accent); color: #fff; font-weight: 600; }
.cs-chip.sub.on { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }
.cs-chk { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--dim); cursor: pointer; }
.cs-stat-edit {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  padding: 6px 9px; border-radius: 5px; background: var(--bg-slot); border: 1px solid var(--border);
  font-size: 12px; color: var(--dim);
}
.cs-stat-edit input {
  width: 68px; text-align: right; border: 1px solid var(--border-hi); border-radius: 4px;
  background: var(--bg-card); color: var(--ink); padding: 2px 6px; font: 700 13px/1.2 Georgia, serif;
}
.cs-mini-list { display: flex; flex-direction: column; gap: 5px; }
.cs-mini-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 6px 9px; border-radius: 5px; background: var(--bg-slot); border: 1px solid var(--border); font-size: 12px;
}
.cs-rm-btn { border: 0; background: transparent; color: var(--faint); cursor: pointer; padding: 2px 4px; }
.cs-rm-btn:hover { color: #b5342c; }
.cs-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--border); }
@media (max-width: 680px) {
  .cs-grid-2, .cs-grid-3 { grid-template-columns: 1fr; }
}
</style>
