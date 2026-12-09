<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  Clock, MapPin, RefreshCw, Sun, Moon, ChevronDown, ChevronUp,
  User, Swords, Backpack, Users, ScrollText, Shield,
  Heart, Droplets, Star, Zap, Sparkles, Compass, Gem, FlaskConical,
  CircleDot, ArrowLeft, Activity, Coins, Flame, Crosshair, BookOpen
} from 'lucide-vue-next';
import {
  CHAPTERS, STAGES, CHAPTER_STAGE, STORY_OPTIONS, CATEGORIES, QSTAT, SETTLED_SET, TIER_LV, MASTERY_CODE,
  num, txt, pad2, pct, expNeed, rarityClass, stageOf, stageClass, regionName,
  isDead, timeInfo, dictEntries, hostWin, readDnfState, deleteMvuRecord,
  isPlotEnabled, applyStoryState
} from './mvu.js';

const OPEN_KEY = 'dnf-hud-open';
const THEME_KEY = 'dnf-hud-theme';

const state = ref(null);
const isDemo = ref(false);
const isOpen = ref(true);
const theme = ref('parchment');
const activeTab = ref('status');

const openItemId = ref(null);
const openNpcId = ref(null);
const openQuestId = ref(null);

const armed = ref(null);
let armedTimer = null;
const toast = ref('');
let toastTimer = null;
const busy = ref(false);

// Integrated story progress control state
const storyDrawerOpen = ref(false);
const plotEnabled = ref(true);
const selectedChapter = ref('arad');
const storySaving = ref(false);

function toggleStoryDrawer() {
  storyDrawerOpen.value = !storyDrawerOpen.value;
  if (storyDrawerOpen.value) {
    plotEnabled.value = isPlotEnabled();
    const ch = world.value.chapter_id;
    selectedChapter.value = CHAPTER_STAGE[ch] ? ch : 'arad';
  }
}

async function saveStorySettings() {
  if (storySaving.value) return;
  storySaving.value = true;
  const res = await applyStoryState(plotEnabled.value, selectedChapter.value);
  storySaving.value = false;
  showToast(res.msg);
  if (res.ok) {
    refresh();
    storyDrawerOpen.value = false;
  }
}

function showToast(msg) {
  toast.value = msg;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.value = ''; }, 3000);
}

function refresh() {
  const res = readDnfState();
  state.value = res.data;
  isDemo.value = res.isDemo;
  plotEnabled.value = isPlotEnabled();
  const ch = state.value?.world?.chapter_id;
  if (ch && CHAPTER_STAGE[ch] && !storyDrawerOpen.value) {
    selectedChapter.value = ch;
  }
  if (openItemId.value && !state.value?.inventory?.[openItemId.value]) openItemId.value = null;
  if (openNpcId.value && !state.value?.relations?.[openNpcId.value]) openNpcId.value = null;
  if (openQuestId.value && !state.value?.quests?.[openQuestId.value]) openQuestId.value = null;
}

function toggleOpen() {
  isOpen.value = !isOpen.value;
  try { window.localStorage.setItem(OPEN_KEY, isOpen.value ? '1' : '0'); } catch (_) {}
}

function toggleTheme() {
  theme.value = theme.value === 'parchment' ? 'dark' : 'parchment';
  try { window.localStorage.setItem(THEME_KEY, theme.value); } catch (_) {}
}

function switchTab(k) {
  activeTab.value = k;
  openItemId.value = null;
  openNpcId.value = null;
  openQuestId.value = null;
  armed.value = null;
}

async function handleDelete(table, id, label) {
  if (busy.value) return;
  if (!(armed.value && armed.value.table === table && armed.value.id === id)) {
    armed.value = { table, id };
    if (armedTimer) clearTimeout(armedTimer);
    armedTimer = setTimeout(() => { armed.value = null; }, 3500);
    return;
  }
  armed.value = null;
  busy.value = true;
  showToast('正在移除…');
  const res = await deleteMvuRecord(table, id);
  busy.value = false;
  showToast(res.ok ? `已移除：${label}` : res.msg);
  if (res.ok) {
    if (table === 'inventory') openItemId.value = null;
    if (table === 'relations') openNpcId.value = null;
    if (table === 'quests') openQuestId.value = null;
    refresh();
  }
}

const player = computed(() => state.value?.player || {});
const world = computed(() => state.value?.world || {});
const tInfo = computed(() => timeInfo(world.value));

const hpPct = computed(() => pct(player.value.hp, player.value.max_hp));
const mpPct = computed(() => pct(player.value.mp, player.value.max_mp));
const lv = computed(() => Math.max(1, num(player.value.level, 1)));
const exp = computed(() => num(player.value.experience, 0));
const expReq = computed(() => expNeed(lv.value));
const expPct = computed(() => (expReq.value > 0 ? Math.min(100, (exp.value / expReq.value) * 100) : 100));

const allItems = computed(() => dictEntries(state.value?.inventory));
const equippedItems = computed(() => allItems.value.filter(x => x.data.equipped));
const bagItems = computed(() => allItems.value.filter(x => !x.data.equipped));
const skillsList = computed(() => dictEntries(state.value?.skills));
const conditionsList = computed(() => dictEntries(state.value?.conditions));
const relationsList = computed(() => dictEntries(state.value?.relations));
const allQuests = computed(() => dictEntries(state.value?.quests));
const activeQuests = computed(() => allQuests.value.filter(x => !SETTLED_SET.has(String(x.data.status || ''))));
const repList = computed(() => dictEntries(state.value?.faction_reputation));

const tabDefs = computed(() => [
  { id: 'status', label: '状态', icon: User, count: 0 },
  { id: 'skills', label: '技艺', icon: Flame, count: skillsList.value.length },
  { id: 'bag', label: '行囊', icon: Backpack, count: allItems.value.length },
  { id: 'rel', label: '人物', icon: Users, count: relationsList.value.length },
  { id: 'quest', label: '委托', icon: ScrollText, count: activeQuests.value.length },
  { id: 'rep', label: '声望', icon: Shield, count: repList.value.length }
]);

const sixStats = computed(() => [
  { key: '力量', val: txt(player.value.stat_str, '30'), icon: Swords, tip: '物理攻击与负重上限' },
  { key: '智力', val: txt(player.value.stat_int, '30'), icon: Sparkles, tip: '魔法攻击与法理领悟' },
  { key: '体力', val: txt(player.value.stat_vit, '30'), icon: Shield, tip: 'HP 上限与物理抗性' },
  { key: '精神', val: txt(player.value.stat_spr, '30'), icon: Star, tip: 'MP 上限、魔防与辅助' },
  { key: '敏捷', val: txt(player.value.stat_agi, '30'), icon: Zap, tip: '攻速、闪避与行动先手' },
  { key: '幸运', val: txt(player.value.stat_luk, '30'), icon: Compass, tip: '暴击率、掉落与机缘' }
]);

function classIcon(cn) {
  const s = String(cn || '');
  if (/鬼剑|剑魂|狂战|鬼泣|阿修罗|剑影|驭剑|契魔|流浪|暗殿|刃影/.test(s)) return Swords;
  if (/枪手|漫游|枪炮|机械|弹药|合金|枪剑/.test(s)) return Crosshair;
  if (/魔法|元素|召唤|魔道|小魔女|冰结|爆破|血法/.test(s)) return Sparkles;
  if (/圣职|圣骑士|蓝拳|驱魔|复仇|守护|帕拉丁/.test(s)) return Shield;
  return Compass;
}

function catIcon(cat) {
  if (cat === 'weapon') return Swords;
  if (cat === 'armor') return Shield;
  if (cat === 'accessory') return CircleDot;
  if (cat === 'consumable') return FlaskConical;
  if (cat === 'material') return Gem;
  if (cat === 'quest') return ScrollText;
  return Backpack;
}

function condClass(cond) {
  if (cond === '磨损') return 'worn';
  if (cond === '受损') return 'broken';
  return '';
}

const currentItem = computed(() => (openItemId.value ? state.value?.inventory?.[openItemId.value] : null));
const currentNpc = computed(() => (openNpcId.value ? state.value?.relations?.[openNpcId.value] : null));
const currentQuest = computed(() => (openQuestId.value ? state.value?.quests?.[openQuestId.value] : null));

let scheduleTimer = null;
function scheduleRefresh() {
  clearTimeout(scheduleTimer);
  scheduleTimer = setTimeout(refresh, 130);
}

onMounted(() => {
  try {
    const savedOpen = window.localStorage.getItem(OPEN_KEY);
    if (savedOpen === '0') isOpen.value = false;
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'parchment') theme.value = savedTheme;
  } catch (_) {}
  refresh();

  try {
    if (typeof window.eventOn === 'function') {
      ['mag_variable_initialized', 'mag_variable_update_ended', 'message_updated'].forEach(n => {
        window.eventOn(n, scheduleRefresh);
      });
    }
  } catch (_) {}

  try {
    const w = hostWin();
    const es = w?.SillyTavern?.getContext?.()?.eventSource;
    if (es && typeof es.on === 'function') {
      es.on('dnf-mvu-refresh', scheduleRefresh);
      es.on('character_message_rendered', scheduleRefresh);
    }
  } catch (_) {}
});

onUnmounted(() => {
  clearTimeout(scheduleTimer);
  clearTimeout(armedTimer);
  clearTimeout(toastTimer);
});
</script>

<template>
  <div class="dnf-shell" :data-theme="theme">
    <div class="dnf-frame">
      <!-- Top Utility Bar -->
      <div class="dnf-topbar">
        <div class="dnf-top-left">
          <div class="dnf-top-meta">
            <span class="dnf-top-meta-item">
              <Clock />
              <span>阿拉德历 {{ tInfo.y }}年-{{ pad2(tInfo.m) }}月-{{ pad2(tInfo.d) }}日 · 周{{ tInfo.wd }} · {{ pad2(tInfo.h) }}:{{ pad2(tInfo.mi) }}</span>
            </span>
            <span class="dnf-top-meta-item">
              <MapPin />
              <span>{{ txt(player.location_name, '银色村庄') }} · 天气：{{ txt(world.weather, '晴') }}</span>
            </span>
          </div>

          <!-- Collapsed Quick Summary (Always shows HP/MP!) -->
          <div v-if="!isOpen" class="dnf-mini-bar">
            <span class="dnf-mini-id">
              {{ txt(player.name, '未命名冒险者') }}
              <small>Lv.{{ lv }} · {{ txt(player.class_name, '未定') }}</small>
            </span>
            <div class="dnf-mini-gauges">
              <div class="dnf-gauge hp">
                <div class="dnf-gauge-fill" :style="{ width: hpPct.toFixed(1) + '%' }"></div>
                <span class="dnf-gauge-txt">HP {{ num(player.hp) }} / {{ num(player.max_hp) }}</span>
              </div>
              <div class="dnf-gauge mp">
                <div class="dnf-gauge-fill" :style="{ width: mpPct.toFixed(1) + '%' }"></div>
                <span class="dnf-gauge-txt">MP {{ num(player.mp) }} / {{ num(player.max_mp) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="dnf-top-actions">
          <button type="button" class="dnf-icon-btn" :class="{ 'dnf-story-btn-active': storyDrawerOpen }" title="主线剧情控制（开启/暂停与章节切换）" @click="toggleStoryDrawer">
            <BookOpen />
          </button>
          <button type="button" class="dnf-icon-btn" :title="theme === 'parchment' ? '切换暗钢金主题' : '切换暖羊皮纸主题'" @click="toggleTheme">
            <Moon v-if="theme === 'parchment'" />
            <Sun v-else />
          </button>
          <button type="button" class="dnf-icon-btn" title="刷新状态" @click="refresh">
            <RefreshCw />
          </button>
          <button type="button" class="dnf-toggle-btn" @click="toggleOpen">
            <ChevronUp v-if="isOpen" style="width:13px;height:13px" />
            <ChevronDown v-else style="width:13px;height:13px" />
            <span>{{ isOpen ? '收起' : '展开详情' }}</span>
          </button>
        </div>
      </div>

      <!-- Integrated Story Control Drawer -->
      <div v-if="storyDrawerOpen" class="dnf-story-drawer">
        <div class="dnf-story-ctrl-group">
          <label class="dnf-switch-wrap">
            <input type="checkbox" v-model="plotEnabled" />
            <span class="dnf-switch-track"></span>
            <span>{{ plotEnabled ? '主线：开启' : '主线：暂停（自由探索）' }}</span>
          </label>
          <select class="dnf-story-select" v-model="selectedChapter" :disabled="!plotEnabled">
            <option v-for="opt in STORY_OPTIONS" :key="opt.chapter" :value="opt.chapter">{{ opt.label }}</option>
          </select>
        </div>
        <button type="button" class="dnf-story-apply" :disabled="storySaving" @click="saveStorySettings">
          {{ storySaving ? '应用中…' : '应用并同步世界书' }}
        </button>
      </div>

      <!-- Expanded Tabs & Content -->
      <template v-if="isOpen">
        <div class="dnf-tabs" role="tablist">
          <button
            v-for="t in tabDefs"
            :key="t.id"
            type="button"
            class="dnf-tab"
            :class="{ active: activeTab === t.id }"
            @click="switchTab(t.id)"
          >
            <component :is="t.icon" />
            <span>{{ t.label }}</span>
            <span v-if="t.count > 0" class="dnf-tab-badge">{{ t.count }}</span>
          </button>
        </div>

        <div class="dnf-body">
          <!-- TAB 1: STATUS (2-Column Dashboard) -->
          <template v-if="activeTab === 'status'">
            <div class="dnf-dash">
              <!-- Left Column -->
              <div class="dnf-col">
                <div class="dnf-card">
                  <div class="dnf-hero">
                    <div class="dnf-avatar">
                      <component :is="classIcon(player.class_name)" />
                    </div>
                    <div class="dnf-hero-text">
                      <div class="dnf-hero-lv">Lv.{{ lv }}</div>
                      <div class="dnf-hero-name">{{ txt(player.name, '未命名冒险者') }}</div>
                      <div class="dnf-hero-sub">{{ txt(player.class_name, '未定') }} · {{ txt(player.gender, '—') }} {{ txt(player.age, '—') }}</div>
                    </div>
                  </div>
                  <div class="dnf-hero-foot">
                    <button type="button" class="dnf-hero-story-btn" title="点击切换主线剧情或暂停" @click="toggleStoryDrawer">
                      <BookOpen style="width:12px;height:12px;color:var(--accent)" />
                      <span v-if="plotEnabled">主线 <b>{{ CHAPTERS[world.chapter_id] || '阿拉德' }} · {{ STAGES[world.main_story_stage] || '第一幕' }}</b></span>
                      <span v-else>主线 <b style="color:var(--dim)">已暂停（自由探索）</b></span>
                    </button>
                    <span style="display:inline-flex;align-items:center;gap:4px">
                      <Coins style="width:13px;height:13px;color:var(--accent)" />
                      <b>{{ num(player.gold) }} Z</b>
                    </span>
                  </div>
                </div>

                <div class="dnf-card dnf-bars">
                  <div class="dnf-bar-row">
                    <span class="dnf-bar-lbl hp"><Heart />HP</span>
                    <div class="dnf-gauge hp">
                      <div class="dnf-gauge-fill" :style="{ width: hpPct.toFixed(1) + '%' }"></div>
                      <span class="dnf-gauge-txt">{{ num(player.hp) }} / {{ num(player.max_hp) }}</span>
                    </div>
                  </div>
                  <div class="dnf-bar-row">
                    <span class="dnf-bar-lbl mp"><Droplets />MP</span>
                    <div class="dnf-gauge mp">
                      <div class="dnf-gauge-fill" :style="{ width: mpPct.toFixed(1) + '%' }"></div>
                      <span class="dnf-gauge-txt">{{ num(player.mp) }} / {{ num(player.max_mp) }}</span>
                    </div>
                  </div>
                  <div class="dnf-bar-row">
                    <span class="dnf-bar-lbl exp"><Star />EXP</span>
                    <div class="dnf-gauge exp">
                      <div class="dnf-gauge-fill" :style="{ width: expPct.toFixed(1) + '%' }"></div>
                      <span class="dnf-gauge-txt">{{ lv >= 110 ? 'MAX' : `${exp} / ${expReq}` }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Right Column -->
              <div class="dnf-col">
                <div class="dnf-card">
                  <div class="dnf-card-hd">
                    <span class="dnf-card-hd-title"><User />角色档案</span>
                    <span class="dnf-pill-tag">第 {{ tInfo.relDay }} 天 · {{ tInfo.slot }}</span>
                  </div>
                  <div class="dnf-kv-list">
                    <div class="dnf-kv"><span>职业</span><b>{{ txt(player.class_name, '未定') }}<template v-if="player.subclass_name">（{{ player.subclass_name }}）</template></b></div>
                    <div class="dnf-kv"><span>身份</span><b>{{ txt(player.identity, '自由冒险者') }}</b></div>
                    <div class="dnf-kv">
                      <span>随身佩带</span>
                      <b v-if="equippedItems.length">
                        {{ equippedItems.map(x => x.data.name + (x.data.condition ? `（${x.data.condition}）` : '')).join('、') }}
                      </b>
                      <b v-else style="color:var(--dim);font-weight:400">暂无佩带装备</b>
                    </div>
                  </div>
                </div>

                <div class="dnf-card">
                  <div class="dnf-card-hd">
                    <span class="dnf-card-hd-title"><Swords />核心六维</span>
                    <span class="dnf-pill-tag">按职业与等级成长</span>
                  </div>
                  <div class="dnf-stats-grid">
                    <div v-for="st in sixStats" :key="st.key" class="dnf-stat-box" :title="st.tip">
                      <span class="dnf-stat-lbl"><component :is="st.icon" />{{ st.key }}</span>
                      <b class="dnf-stat-val">{{ st.val }}</b>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Bottom Full-Width Conditions Card (Matching Reference Image 2) -->
            <div class="dnf-card dnf-cond-card">
              <div class="dnf-card-hd" style="margin-bottom:7px">
                <span class="dnf-card-hd-title"><Activity />身心状态</span>
                <span class="dnf-pill-tag">{{ conditionsList.length }} 项</span>
              </div>
              <div v-if="conditionsList.length" class="dnf-cond-list">
                <div v-for="c in conditionsList" :key="c.id" class="dnf-cond-item">
                  <span class="dnf-cond-tag" :class="c.data.kind || '异常'">{{ c.data.kind || '异常' }}</span>
                  <b>{{ txt(c.data.name, c.id) }}</b>
                  <span v-if="c.data.note" style="color:var(--dim)">· {{ c.data.note }}</span>
                </div>
              </div>
              <div v-else style="font-size:12px;color:var(--dim)">身心如常，暂无持续伤势或异常状态。</div>
            </div>
          </template>

          <!-- TAB 2: SKILLS -->
          <template v-else-if="activeTab === 'skills'">
            <div v-if="skillsList.length" class="dnf-list">
              <div v-for="sk in skillsList" :key="sk.id" class="dnf-row">
                <div class="dnf-row-btn" style="cursor:default">
                  <div class="dnf-slot-ic" style="color:var(--accent)"><Flame /></div>
                  <div class="dnf-row-main">
                    <div class="dnf-row-name">{{ txt(sk.data.name, sk.id) }}</div>
                    <div class="dnf-row-sub" style="white-space:normal">{{ txt(sk.data.note, '已掌握的专精招式') }}</div>
                    <div v-if="sk.data.source" style="font-size:10.5px;color:var(--faint)">由来：{{ sk.data.source }}</div>
                  </div>
                  <span class="dnf-tag" :class="'mastery-' + (MASTERY_CODE[sk.data.mastery] || 'm0')">{{ txt(sk.data.mastery, '初窥') }}</span>
                </div>
              </div>
            </div>
            <div v-else class="dnf-empty">尚未系统习得专精招式。拜师修行或经历实战领悟后将记入此处。</div>
          </template>

          <!-- TAB 3: BAG & EQUIPPED -->
          <template v-else-if="activeTab === 'bag'">
            <div v-if="openItemId && currentItem" class="dnf-detail">
              <div class="dnf-detail-head">
                <button type="button" class="dnf-back-btn" @click="openItemId = null"><ArrowLeft style="width:13px;height:13px" />返回</button>
                <b class="dnf-row-name" :class="rarityClass(currentItem.rarity)" style="font-size:15px">{{ txt(currentItem.name, openItemId) }}</b>
                <span v-if="currentItem.rarity" class="dnf-tag" :class="rarityClass(currentItem.rarity)">{{ currentItem.rarity }}</span>
                <span v-if="currentItem.equipped" class="dnf-tag" style="color:var(--accent);border-color:var(--accent)">佩带中</span>
                <span v-if="currentItem.condition" class="dnf-tag" :class="condClass(currentItem.condition)">{{ currentItem.condition }}</span>
                <span class="dnf-tag">×{{ num(currentItem.quantity, 1) }}</span>
              </div>
              <div class="dnf-note-box">{{ txt(currentItem.description, '尚未在剧情中仔细查验这件物品的来历与手感。') }}</div>
            </div>

            <template v-else>
              <template v-if="equippedItems.length">
                <div class="dnf-sec-title"><span>当前佩带</span><span>{{ equippedItems.length }} 件</span></div>
                <div class="dnf-grid-2" style="margin-bottom:12px">
                  <div v-for="it in equippedItems" :key="it.id" class="dnf-row" :class="rarityClass(it.data.rarity)">
                    <button type="button" class="dnf-row-btn" @click="openItemId = it.id">
                      <div class="dnf-slot-ic"><component :is="catIcon(it.data.category)" /></div>
                      <div class="dnf-row-main">
                        <div class="dnf-row-name" :class="rarityClass(it.data.rarity)">{{ txt(it.data.name, it.id) }}</div>
                        <div class="dnf-row-sub">{{ CATEGORIES[it.data.category] || it.data.category || '装备' }}<template v-if="it.data.condition"> · {{ it.data.condition }}</template></div>
                      </div>
                      <span class="dnf-tag" style="color:var(--accent)">佩带</span>
                    </button>
                  </div>
                </div>
              </template>

              <div class="dnf-sec-title"><span>随身行囊</span><span>{{ bagItems.length }} 项</span></div>
              <div v-if="bagItems.length" class="dnf-grid-2">
                <div v-for="it in bagItems" :key="it.id" class="dnf-row" :class="rarityClass(it.data.rarity)">
                  <button type="button" class="dnf-row-btn" @click="openItemId = it.id">
                    <div class="dnf-slot-ic"><component :is="catIcon(it.data.category)" /></div>
                    <div class="dnf-row-main">
                      <div class="dnf-row-name" :class="rarityClass(it.data.rarity)">{{ txt(it.data.name, it.id) }}</div>
                      <div class="dnf-row-sub">{{ CATEGORIES[it.data.category] || it.data.category || '杂项' }}<template v-if="it.data.bound"> · 绑定</template></div>
                    </div>
                    <span style="font:700 12px/1 Georgia,serif;color:var(--accent)">×{{ num(it.data.quantity, 1) }}</span>
                  </button>
                  <button
                    type="button"
                    class="dnf-del-btn"
                    :class="{ armed: armed && armed.table === 'inventory' && armed.id === it.id }"
                    @click="handleDelete('inventory', it.id, txt(it.data.name, it.id))"
                  >{{ armed && armed.table === 'inventory' && armed.id === it.id ? '确认' : '✕' }}</button>
                </div>
              </div>
              <div v-else-if="!equippedItems.length" class="dnf-empty">行囊空空如也。</div>
            </template>
          </template>

          <!-- TAB 4: RELATIONS -->
          <template v-else-if="activeTab === 'rel'">
            <div v-if="openNpcId && currentNpc" class="dnf-detail">
              <div class="dnf-detail-head">
                <button type="button" class="dnf-back-btn" @click="openNpcId = null"><ArrowLeft style="width:13px;height:13px" />返回</button>
                <b style="font-size:15px" :class="stageClass(txt(currentNpc.stage, stageOf(currentNpc.affinity)), currentNpc.affinity)">{{ txt(currentNpc.name, openNpcId) }}</b>
                <span v-if="isDead(currentNpc)" class="dnf-tag broken">已故</span>
                <span class="dnf-tag">{{ txt(currentNpc.stage, stageOf(currentNpc.affinity)) }}</span>
              </div>
              <div class="dnf-card">
                <div class="dnf-kv-list">
                  <div class="dnf-kv"><span>身份与势力</span><b>{{ txt(currentNpc.identity, '—') }} · {{ txt(currentNpc.faction, '无') }}</b></div>
                  <div class="dnf-kv"><span>职业与等级</span><b>{{ txt(currentNpc.class_name, '—') }} · {{ num(currentNpc.level) > 0 ? 'Lv.' + currentNpc.level : '非战斗者' }}</b></div>
                  <div class="dnf-kv"><span>最后见面</span><b>{{ regionName(currentNpc.last_location_id) }}</b></div>
                </div>
              </div>
              <div class="dnf-card" style="display:flex;flex-direction:column;gap:8px">
                <div class="dnf-xrow">
                  <span>好感</span>
                  <div class="dnf-xbar">
                    <div class="dnf-xbar-fill" :class="{ neg: num(currentNpc.affinity) < 0 }" :style="{ [num(currentNpc.affinity) >= 0 ? 'left' : 'right']: '50%', width: (Math.min(100, Math.abs(num(currentNpc.affinity))) / 2).toFixed(1) + '%' }"></div>
                    <span class="dnf-xbar-val">{{ num(currentNpc.affinity) }}</span>
                  </div>
                </div>
                <div class="dnf-xrow">
                  <span>信任</span>
                  <div class="dnf-xbar">
                    <div class="dnf-xbar-fill" :class="{ neg: num(currentNpc.trust) < 0 }" :style="{ [num(currentNpc.trust) >= 0 ? 'left' : 'right']: '50%', width: (Math.min(100, Math.abs(num(currentNpc.trust))) / 2).toFixed(1) + '%' }"></div>
                    <span class="dnf-xbar-val">{{ num(currentNpc.trust) }}</span>
                  </div>
                </div>
              </div>
              <div v-if="currentNpc.impression" class="dnf-note-box"><b>对方印象：</b>{{ currentNpc.impression }}</div>
              <div v-if="currentNpc.notes" class="dnf-note-box"><b>往事备注：</b>{{ currentNpc.notes }}</div>
            </div>

            <div v-else-if="relationsList.length" class="dnf-list">
              <div v-for="r in relationsList" :key="r.id" class="dnf-row" :class="{ dead: isDead(r.data) }">
                <button type="button" class="dnf-row-btn" @click="openNpcId = r.id">
                  <div class="dnf-row-main">
                    <div class="dnf-row-name" :class="stageClass(txt(r.data.stage, stageOf(r.data.affinity)), r.data.affinity)">{{ txt(r.data.name, r.id) }}</div>
                    <div class="dnf-row-sub">{{ txt(r.data.identity, '相识者') }}<template v-if="r.data.class_name"> · {{ r.data.class_name }}</template></div>
                  </div>
                  <span v-if="isDead(r.data)" class="dnf-tag broken">已故</span>
                  <span class="dnf-tag">{{ txt(r.data.stage, stageOf(r.data.affinity)) }}</span>
                  <span style="font:700 11.5px/1 Georgia,serif;color:var(--accent);white-space:nowrap">好感 {{ num(r.data.affinity) }} / 信任 {{ num(r.data.trust) }}</span>
                </button>
                <button
                  type="button"
                  class="dnf-del-btn"
                  :class="{ armed: armed && armed.table === 'relations' && armed.id === r.id }"
                  @click="handleDelete('relations', r.id, txt(r.data.name, r.id))"
                >{{ armed && armed.table === 'relations' && armed.id === r.id ? '确认' : '✕' }}</button>
              </div>
            </div>
            <div v-else class="dnf-empty">尚未结识记入名单的关键人物。</div>
          </template>

          <!-- TAB 5: QUESTS -->
          <template v-else-if="activeTab === 'quest'">
            <div v-if="openQuestId && currentQuest" class="dnf-detail">
              <div class="dnf-detail-head">
                <button type="button" class="dnf-back-btn" @click="openQuestId = null"><ArrowLeft style="width:13px;height:13px" />返回</button>
                <b style="font-size:15px">{{ txt(currentQuest.name, openQuestId) }}</b>
                <span v-if="currentQuest.tier" class="dnf-tag">{{ currentQuest.tier }} 级</span>
                <span class="dnf-tag">{{ QSTAT[currentQuest.status] || currentQuest.status }}</span>
              </div>
              <div class="dnf-card">
                <div class="dnf-kv-list">
                  <div class="dnf-kv"><span>目标地区</span><b>{{ regionName(currentQuest.target_region_id) }}</b></div>
                  <div class="dnf-kv"><span>危险分级</span><b>{{ currentQuest.tier || '—' }}（推荐 {{ TIER_LV[currentQuest.tier] || '—' }} 级）</b></div>
                  <div class="dnf-kv"><span>约定报酬</span><b>{{ [currentQuest.reward_gold ? currentQuest.reward_gold + ' Z' : '', currentQuest.reward_exp ? '经验 ' + currentQuest.reward_exp : '', currentQuest.reward_items || '', currentQuest.reward_other || ''].filter(Boolean).join(' · ') || '面议' }}</b></div>
                </div>
                <div class="dnf-gauge mp" style="margin-top:10px">
                  <div class="dnf-gauge-fill" :style="{ width: Math.min(100, Math.max(0, num(currentQuest.progress))) + '%' }"></div>
                  <span class="dnf-gauge-txt">进度 {{ num(currentQuest.progress) }}%</span>
                </div>
              </div>
              <div class="dnf-note-box">{{ txt(currentQuest.summary, '暂无补充要点。') }}</div>
            </div>

            <div v-else-if="activeQuests.length" class="dnf-list">
              <div v-for="q in activeQuests" :key="q.id" class="dnf-row">
                <button type="button" class="dnf-row-btn" @click="openQuestId = q.id">
                  <div class="dnf-row-main">
                    <div class="dnf-row-name">{{ txt(q.data.name, q.id) }}</div>
                    <div class="dnf-row-sub">{{ txt(q.data.summary, regionName(q.data.target_region_id)) }}</div>
                  </div>
                  <span v-if="q.data.tier" class="dnf-tag">{{ q.data.tier }} 级</span>
                  <span class="dnf-tag">{{ QSTAT[q.data.status] || q.data.status }} {{ num(q.data.progress) }}%</span>
                </button>
                <button
                  type="button"
                  class="dnf-del-btn"
                  :class="{ armed: armed && armed.table === 'quests' && armed.id === q.id }"
                  @click="handleDelete('quests', q.id, txt(q.data.name, q.id))"
                >{{ armed && armed.table === 'quests' && armed.id === q.id ? '确认' : '✕' }}</button>
              </div>
            </div>
            <div v-else class="dnf-empty">当前没有在手的委托。</div>
          </template>

          <!-- TAB 6: REPUTATION -->
          <template v-else-if="activeTab === 'rep'">
            <div v-if="repList.length" class="dnf-list">
              <div v-for="f in repList" :key="f.id" class="dnf-card" style="padding:10px 13px">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
                  <b>{{ txt(f.data.name, f.id) }}</b>
                  <span class="dnf-tag">{{ txt(f.data.standing, '中立') }}（{{ num(f.data.reputation) }}）</span>
                </div>
                <div class="dnf-xbar">
                  <div class="dnf-xbar-fill" :class="{ neg: num(f.data.reputation) < 0 }" :style="{ [num(f.data.reputation) >= 0 ? 'left' : 'right']: '50%', width: (Math.min(100, Math.abs(num(f.data.reputation))) / 2).toFixed(1) + '%' }"></div>
                  <span class="dnf-xbar-val">{{ num(f.data.reputation) }}</span>
                </div>
              </div>
            </div>
            <div v-else class="dnf-empty">尚未在各大势力中留下公开声望。</div>
          </template>

          <div v-if="toast" class="dnf-toast">{{ toast }}</div>
        </div>
      </template>
    </div>
  </div>
</template>
