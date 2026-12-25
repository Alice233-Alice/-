<template>
  <div class="battle-panel">
    <header class="battle-header trib-surface">
      <div class="phase-mark"><i class="fa-solid fa-khanda"></i></div>
      <div class="phase-copy">
        <span class="eyebrow">{{ isMortal ? '交锋进行中' : '道争进行中' }}</span>
        <strong>{{ combatState.阶段 }}</strong>
        <span>{{ combatState.战局.最近转折 || (isMortal ? '兵刃相向，胜负仍悬。' : '气机交锁，胜负仍悬。') }}</span>
        <div class="battle-quick-actions">
          <button type="button" class="tactical-btn is-primary" :disabled="!canAct" @click="draftPressAdvantage">
            <i class="fa-solid fa-khanda"></i> 抢攻破绽
          </button>
          <button type="button" class="tactical-btn" :disabled="!canAct" @click="draftSteadyDefense">
            <i class="fa-solid fa-shield-halved"></i> 稳守寻机
          </button>
          <button type="button" class="tactical-btn" :disabled="!canAct" @click="draftRetreat">
            <i class="fa-solid fa-wind"></i> 借势脱身
          </button>
        </div>
      </div>
      <div class="round-seal">
        <small>交锋</small>
        <b>{{ combatState.交锋轮次 }}</b>
      </div>
    </header>

    <section class="momentum-card trib-surface">
      <div class="section-heading">
        <span><i class="fa-solid fa-scale-balanced"></i> {{ isMortal ? '战势' : '道势' }}</span>
        <b :class="`momentum-${momentumIndex}`">{{ combatState.战局.态势 }}</b>
      </div>
      <div class="momentum-track" role="img" :aria-label="`当前战局态势：${combatState.战局.态势}`">
        <div
          v-for="(step, index) in momentumSteps"
          :key="step"
          class="momentum-step"
          :class="{ active: index === momentumIndex, passed: index < momentumIndex }"
        >
          <span class="step-dot"></span>
          <small>{{ step }}</small>
        </div>
      </div>
      <div v-if="combatState.战局.态势依据.length" class="evidence-row">
        <span v-for="item in combatState.战局.态势依据" :key="item">{{ item }}</span>
      </div>
    </section>

    <div class="battle-grid">
      <section class="info-card objectives-card trib-surface">
        <div class="section-heading">
          <span><i class="fa-solid fa-bullseye"></i> 所争为何</span>
        </div>
        <div class="objective-row mine">
          <small>我方</small>
          <span>{{ combatState.战局.我方目的 || '保全自身，伺机而动' }}</span>
        </div>
        <div class="objective-row enemy">
          <small>敌方</small>
          <span>{{ combatState.战局.敌方目的 || '尚未看清其真正所图' }}</span>
        </div>
      </section>

      <section class="info-card burden-card trib-surface">
        <div class="section-heading">
          <span><i class="fa-solid fa-wave-square"></i> 身心负荷</span>
        </div>
        <div class="burden-list">
          <div v-for="item in burdenItems" :key="item.label" class="burden-item" :class="`tone-${item.tone}`">
            <i :class="item.icon"></i>
            <span>{{ item.label }}</span>
            <b>{{ item.value }}</b>
          </div>
        </div>
      </section>
    </div>

    <section v-if="combatState.战局.战场要素.length" class="scene-strip trib-surface">
      <span class="strip-title"><i class="fa-solid fa-mountain-sun"></i> 战场</span>
      <span v-for="item in combatState.战局.战场要素" :key="item" class="scene-tag">{{ item }}</span>
    </section>

    <div class="battle-grid tactical-grid">
      <section class="info-card opportunity-card trib-surface">
        <div class="section-heading">
          <span><i class="fa-solid fa-eye"></i> 可乘战机</span>
        </div>
        <ul v-if="combatState.战局.战机.length">
          <li v-for="item in combatState.战局.战机" :key="item">{{ item }}</li>
        </ul>
        <p v-else class="empty-copy">尚无可一举定势的破绽。</p>
      </section>
      <section class="info-card danger-card trib-surface">
        <div class="section-heading">
          <span><i class="fa-solid fa-triangle-exclamation"></i> 当前危机</span>
        </div>
        <ul v-if="combatState.战局.危机.length">
          <li v-for="item in combatState.战局.危机" :key="item">{{ item }}</li>
        </ul>
        <p v-else class="empty-copy">暂未显出迫在眉睫的险处。</p>
      </section>
    </div>

    <section class="enemies-section trib-surface">
      <div class="section-heading">
        <span><i class="fa-solid fa-user-ninja"></i> 对阵之敌</span>
        <small>{{ activeEnemyCount }} 名仍可出手</small>
      </div>
      <div class="enemy-grid">
        <article
          v-for="[name, enemy] in enemyEntries"
          :key="name"
          class="enemy-card"
          :class="{ inactive: !isEnemyActive(enemy) }"
        >
          <div class="enemy-topline">
            <div>
              <strong>{{ name }}</strong>
              <span>{{ enemy.境界描述 }}</span>
            </div>
            <span class="enemy-state"><i :class="getEnemyStateIcon(enemy.状态)"></i>{{ enemy.状态 }}</span>
          </div>
          <div class="standing-badge" :class="`standing-${getRealmStandingTone(getRealmStanding(playerLevel, enemy))}`">
            <i class="fa-solid fa-layer-group"></i>
            {{ getRealmStanding(playerLevel, enemy) }}
          </div>
          <p v-if="enemy.目的" class="enemy-purpose"><small>所图</small>{{ enemy.目的 }}</p>
          <div v-if="enemy.威胁手段.length" class="enemy-detail">
            <small>威胁手段</small>
            <span v-for="item in enemy.威胁手段" :key="item">{{ item }}</span>
          </div>
          <div v-if="enemy.已暴露破绽.length" class="enemy-detail openings">
            <small>已见破绽</small>
            <span v-for="item in enemy.已暴露破绽" :key="item">{{ item }}</span>
          </div>
        </article>
        <div v-if="enemyEntries.length === 0" class="empty-enemies">敌意已显，来者身份却仍藏在暗处。</div>
      </div>
    </section>

    <section v-if="revealedMethods.length" class="methods-strip trib-surface">
      <span class="strip-title"><i class="fa-solid fa-scroll"></i> 已显手段</span>
      <span v-for="item in revealedMethods" :key="item.text" :class="item.side">{{ item.text }}</span>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDataStore, usePseudoLayerStore } from '../store';
import {
  getBurdenTone,
  getEnemyStateIcon,
  getRealmStanding,
  getRealmStandingTone,
  isEnemyActive,
} from './combat-utils';

const store = useDataStore();
const pseudo = usePseudoLayerStore();
const combatState = computed(() => store.本尊.战斗状态);
const currentEnemies = computed(() => store.本尊.当前敌人);
const playerLevel = computed(() => store.本尊.等级);
const isMortal = computed(() => playerLevel.value <= 0);
const canAct = computed(() => !pseudo.isGenerating && (pseudo.isDetachedMode || pseudo.isStoryHistoryLatest));

const momentumSteps = ['敌方压制', '敌方占先', '相持', '我方占先', '我方压制'] as const;
const momentumIndex = computed(() => Math.max(0, momentumSteps.indexOf(combatState.value.战局.态势)));
const enemyEntries = computed(() => Object.entries(currentEnemies.value));
const activeEnemyCount = computed(() => enemyEntries.value.filter(([, enemy]) => isEnemyActive(enemy)).length);
const burdenItems = computed(() => [
  {
    label: isMortal.value ? '内息' : '真元',
    value: combatState.value.负荷.真元,
    icon: 'fa-solid fa-fire-flame-curved',
    tone: getBurdenTone(combatState.value.负荷.真元),
  },
  {
    label: isMortal.value ? '心神' : '神识',
    value: combatState.value.负荷.神识,
    icon: 'fa-solid fa-eye',
    tone: getBurdenTone(combatState.value.负荷.神识),
  },
  {
    label: isMortal.value ? '体魄' : '肉身',
    value: combatState.value.负荷.肉身,
    icon: 'fa-solid fa-heart-pulse',
    tone: getBurdenTone(combatState.value.负荷.肉身),
  },
]);
const revealedMethods = computed(() => [
  ...combatState.value.战局.已显手段.我方.map(text => ({ text, side: 'mine' })),
  ...combatState.value.战局.已显手段.敌方.map(text => ({ text, side: 'enemy' })),
]);

function draftPressAdvantage() {
  const opening = combatState.value.战局.战机[0];
  if (isMortal.value) {
    pseudo.performAction(
      '抢攻破绽',
      opening
        ? `抓住「${opening}」的契机果断抢身出招，力求一举压制敌方守势。`
        : '提聚内息劲力寻隙骤然出手，逼出对手底牌并抢占场上先机。',
    );
    return;
  }
  pseudo.performAction(
    '抢攻破绽',
    opening
      ? `抓住「${opening}」的契机果断催动杀招抢攻，力求一举撼动敌方守势。`
      : '凝练真元寻隙骤然出手，逼出对手底牌并抢占场上先机。',
  );
}

function draftSteadyDefense() {
  const crisis = combatState.value.战局.危机[0];
  if (isMortal.value) {
    pseudo.performAction(
      '稳守寻机',
      crisis
        ? `针对「${crisis}」先行稳住步法架势与呼吸，步步为营观察敌方破绽。`
        : '收束攻势稳住步法架势与呼吸，暗蓄劲力细察对手招式虚实。',
    );
    return;
  }
  pseudo.performAction(
    '稳守寻机',
    crisis
      ? `针对「${crisis}」先行稳固护身阵势与气机，步步为营观察敌方破绽。`
      : '收束攻势稳守门户，暗蓄真元并细察对手招式流转中的虚实。',
  );
}

function draftRetreat() {
  pseudo.performAction(
    '借势脱身',
    isMortal.value
      ? '卖个虚招格开兵刃纠缠，借周遭地势掩护果断抽身退走，不作无谓缠斗。'
      : '卖个虚招震开气机纠缠，借周遭地势掩护果断抽身远遁，不作无谓缠斗。',
  );
}
</script>

<style lang="scss" scoped>
.battle-panel {
  width: min(100%, 1040px);
  margin: 0 auto;
  display: grid;
  gap: 14px;
  color: var(--text-primary);
}
.battle-header,
.momentum-card,
.info-card,
.enemies-section,
.scene-strip,
.methods-strip {
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-lg, 14px);
  background:
    linear-gradient(125deg, color-mix(in srgb, var(--surface-raised) 78%, transparent), transparent 68%),
    var(--choice-surface, color-mix(in srgb, var(--reading-surface) 92%, transparent));
  box-shadow:
    0 12px 30px color-mix(in srgb, var(--stage-shadow) 18%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
}
.battle-header {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 15px;
  padding: 18px 20px;
  border-color: color-mix(in srgb, var(--semantic-danger) 32%, var(--line-subtle));
}
.phase-mark {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 42%, transparent);
  color: var(--semantic-danger);
  background: color-mix(in srgb, var(--semantic-danger) 12%, var(--surface-raised));
  font-size: 18px;
}
.phase-copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.phase-copy strong {
  color: var(--gold);
  font:
    700 20px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
}
.phase-copy > span:nth-of-type(2) {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.battle-quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 4px;
}
.tactical-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
  color: var(--text-accent);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  &.is-primary {
    border-color: color-mix(in srgb, var(--semantic-danger) 46%, var(--line-strong));
    background: color-mix(in srgb, var(--semantic-danger) 12%, var(--surface-inset));
    color: var(--semantic-danger);
  }

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--button-active);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}
.eyebrow {
  color: var(--text-secondary);
  font-size: 10px;
  letter-spacing: 0.14em;
}
.round-seal {
  display: grid;
  place-items: center;
  min-width: 52px;
  padding: 7px 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 38%, transparent);
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--gold) 8%, var(--surface-inset));
}
.round-seal small {
  color: var(--text-secondary);
  font-size: 9px;
}
.round-seal b {
  color: var(--gold);
  font-size: 19px;
}
.momentum-card,
.info-card,
.enemies-section {
  padding: 14px 16px;
}
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}
.section-heading > span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 700;
}
.section-heading i {
  color: var(--gold);
}
.section-heading small {
  color: var(--text-secondary);
  font-size: 10px;
}
.section-heading > b {
  color: var(--gold);
  font-size: 12px;
}
.momentum-track {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}
.momentum-track::before {
  position: absolute;
  top: 8px;
  right: 8%;
  left: 8%;
  height: 1px;
  content: '';
  background: var(--line-subtle);
}
.momentum-step {
  z-index: 1;
  display: grid;
  justify-items: center;
  gap: 6px;
  color: var(--text-secondary);
  text-align: center;
}
.step-dot {
  width: 17px;
  height: 17px;
  border: 3px solid var(--surface-raised);
  border-radius: 50%;
  background: var(--line-subtle);
}
.momentum-step.passed .step-dot {
  background: color-mix(in srgb, var(--semantic-danger) 52%, var(--gold));
}
.momentum-step.active {
  color: var(--text-primary);
  font-weight: 700;
}
.momentum-step.active .step-dot {
  background: var(--gold);
  box-shadow: 0 0 12px color-mix(in srgb, var(--gold) 72%, transparent);
}
.momentum-step small {
  font-size: 10px;
}
.evidence-row,
.scene-strip,
.methods-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
.evidence-row {
  margin-top: 12px;
}
.evidence-row span,
.scene-tag,
.methods-strip > span:not(.strip-title) {
  padding: 4px 8px;
  border-radius: 999px;
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--reading-surface) 76%, var(--line-subtle));
  font-size: 10px;
}
.battle-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.objective-row {
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 9px;
  padding: 9px 0;
  border-top: 1px solid var(--line-subtle);
}
.objective-row:first-of-type {
  border-top: 0;
}
.objective-row small {
  color: var(--text-secondary);
}
.objective-row.mine small {
  color: var(--jade);
}
.objective-row.enemy small {
  color: var(--semantic-danger);
}
.burden-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.burden-item {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 3px 7px;
  padding: 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 10px);
  background: color-mix(in srgb, var(--surface-inset) 48%, transparent);
}
.burden-item i {
  grid-row: 1 / 3;
  align-self: center;
}
.burden-item span {
  color: var(--text-secondary);
  font-size: 10px;
}
.burden-item b {
  font-size: 12px;
}
.tone-clear i,
.tone-clear b {
  color: var(--jade);
}
.tone-steady i,
.tone-steady b {
  color: var(--tier-mystic, var(--semantic-info));
}
.tone-strained i,
.tone-strained b {
  color: var(--semantic-warning);
}
.tone-critical i,
.tone-critical b {
  color: var(--semantic-danger);
}
.scene-strip,
.methods-strip {
  padding: 10px 13px;
}
.strip-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-right: 3px;
  color: var(--text-secondary);
  font-size: 11px;
}
.strip-title i {
  color: var(--gold);
}
.info-card ul {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.info-card li {
  position: relative;
  padding-left: 14px;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.45;
}
.info-card li::before {
  position: absolute;
  top: 0.55em;
  left: 0;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  content: '';
}
.opportunity-card li::before {
  background: var(--jade);
  box-shadow: 0 0 7px color-mix(in srgb, var(--jade) 70%, transparent);
}
.danger-card li::before {
  background: var(--semantic-danger);
  box-shadow: 0 0 7px color-mix(in srgb, var(--semantic-danger) 70%, transparent);
}
.empty-copy,
.empty-enemies {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  font-style: italic;
}
.enemy-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.enemy-card {
  display: grid;
  gap: 9px;
  padding: 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 12px);
  background: color-mix(in srgb, var(--surface-raised) 74%, transparent);
}
.enemy-card.inactive {
  opacity: 0.58;
}
.enemy-topline {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.enemy-topline > div {
  display: grid;
  gap: 2px;
}
.enemy-topline strong {
  font-size: 14px;
}
.enemy-topline > div span {
  color: var(--text-secondary);
  font-size: 10px;
}
.enemy-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  font-size: 10px;
}
.standing-badge {
  width: fit-content;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 10px;
}
.standing-safe,
.standing-easy {
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 12%, transparent);
}
.standing-equal {
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, transparent);
}
.standing-hard,
.standing-deadly {
  color: var(--semantic-danger);
  background: color-mix(in srgb, var(--semantic-danger) 12%, transparent);
}
.enemy-purpose {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 7px;
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
}
.enemy-purpose small,
.enemy-detail small {
  color: var(--gold);
}
.enemy-detail {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.enemy-detail small {
  width: 100%;
  font-size: 9px;
}
.enemy-detail span {
  padding: 3px 7px;
  border-radius: 7px;
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--semantic-danger) 9%, transparent);
  font-size: 9px;
}
.enemy-detail.openings span {
  background: color-mix(in srgb, var(--jade) 9%, transparent);
}
.methods-strip .mine {
  border: 1px solid color-mix(in srgb, var(--jade) 28%, transparent);
}
.methods-strip .enemy {
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 28%, transparent);
}
@media (max-width: 760px) {
  .battle-panel {
    gap: 10px;
  }
  .battle-header,
  .momentum-card,
  .info-card,
  .enemies-section {
    padding: 11px 12px;
    border-radius: 11px;
  }
  .battle-grid,
  .enemy-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .burden-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .burden-item {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }
  .burden-item i {
    grid-row: auto;
  }
  .momentum-step small {
    max-width: 3em;
  }
}
</style>
