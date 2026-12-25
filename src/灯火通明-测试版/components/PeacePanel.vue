<template>
  <div class="peace-panel" :class="`tone-${stateTone}`">
    <div class="peace-shell">
      <header class="peace-masthead">
        <div class="masthead-eyebrow">
          <span></span>{{ mastheadEyebrow }}<span></span>
        </div>
      </header>

      <!-- 核心气机命盘与地界气数双栏卡 -->
      <section class="omen-sanctum trib-surface" :class="{ recovery: isInRecovery, critical: stateTone === 'critical' }">
        <div class="omen-hero-main">
          <div class="omen-compass" :class="stateTone" aria-hidden="true">
            <span class="compass-tick is-top"></span>
            <span class="compass-tick is-bottom"></span>
            <div class="compass-ring">
              <i :class="stateIcon"></i>
            </div>
          </div>
          <div class="omen-copy">
            <div class="omen-kicker-row">
              <span class="omen-seal-pill">
                <b class="seal-dot"></b>
                {{ stateBannerTag }}
              </span>
              <span v-if="tribulationCooldown > 0" class="cooldown-pill">
                <i class="fa-solid fa-hourglass-half"></i> 劫息尚余 {{ tribulationCooldown }} 回
              </span>
            </div>
            <h2>{{ title }}</h2>
            <p>{{ subtitle }}</p>
            <div class="omen-actions">
              <button
                type="button"
                class="omen-action-btn is-primary"
                :disabled="!canAct"
                :title="pseudo.isDetachedMode ? '将调息意图填入酒馆输入框' : '将调息意图填入底部行动栏'"
                @click="draftRecoveryOrMeditate"
              >
                <i :class="recoveryActionIcon"></i>
                <span>{{ recoveryActionLabel }}</span>
              </button>
              <button
                type="button"
                class="omen-action-btn"
                :disabled="!canAct"
                :title="pseudo.isDetachedMode ? '将探查意图填入酒馆输入框' : '将探查意图填入底部行动栏'"
                @click="draftSenseOmen"
              >
                <i class="fa-solid fa-compass"></i>
                <span>{{ senseActionLabel }}</span>
              </button>
              <button
                v-if="canSenseBreakthrough"
                type="button"
                class="omen-action-btn is-gold"
                :disabled="!canAct"
                @click="draftSenseTribulation"
              >
                <i :class="breakthroughActionIcon"></i>
                <span>{{ breakthroughActionLabel }}</span>
              </button>
            </div>
          </div>
        </div>

        <aside class="omen-telemetry" :aria-label="isMortal ? '周遭险情与武道进境' : '天地气数与险情'">
          <div class="telemetry-row">
            <span class="telemetry-label"><i class="fa-solid fa-location-dot"></i> 此刻地界</span>
            <div class="telemetry-val">
              <strong>{{ currentRegion }}</strong>
              <em class="danger-chip" :class="`danger-${dangerLevelTone}`">险 {{ dangerScore }} · {{ dangerTierText }}</em>
            </div>
          </div>
          <div class="telemetry-row">
            <span class="telemetry-label">
              <i :class="showMortalSituation ? 'fa-solid fa-wind' : 'fa-solid fa-bolt-lightning'"></i>
              {{ showMortalSituation ? '处境风声' : '劫数感应' }}
            </span>
            <div class="telemetry-val">
              <strong>{{ tribulationOmenText }}</strong>
            </div>
          </div>
          <div class="telemetry-row">
            <span class="telemetry-label">
              <i :class="isMortal ? 'fa-solid fa-fire-flame-curved' : 'fa-solid fa-circle-nodes'"></i>
              {{ progressionLabel }}
            </span>
            <div class="telemetry-val">
              <strong>{{ realmLabel }}</strong>
              <small>{{ progressLabel }}</small>
            </div>
          </div>
        </aside>
      </section>

      <!-- 三元气机印鉴 -->
      <section class="burden-section">
        <div class="section-heading">
          <span class="heading-title"><i class="fa-solid fa-wave-square"></i> {{ isMortal ? '体魄观照' : '三元观照' }}</span>
          <span class="heading-rule" aria-hidden="true"></span>
          <small class="heading-summary">{{ vitalsSummaryText }}</small>
        </div>
        <div class="burden-grid">
          <article
            v-for="item in burdenItems"
            :key="item.label"
            class="burden-card trib-surface"
            :class="`tone-${item.tone}`"
          >
            <i :class="item.icon" class="card-watermark" aria-hidden="true"></i>
            <div class="burden-topline">
              <div class="burden-title-group">
                <span class="burden-emblem"><i :class="item.icon"></i></span>
                <div>
                  <span class="burden-name">{{ item.label }}</span>
                  <small class="burden-domain">{{ item.domain }}</small>
                </div>
              </div>
              <span class="burden-status-pill">{{ item.statusLabel }}</span>
            </div>
            <strong class="burden-value">{{ item.value }}</strong>
            <div class="burden-meter" aria-hidden="true">
              <i
                v-for="seg in 4"
                :key="seg"
                class="meter-seg"
                :class="{ filled: seg <= item.segments }"
              ></i>
            </div>
          </article>
        </div>
      </section>

      <!-- 战果余波 / 敌意未消 / 渡劫记录 -->
      <div v-if="showBattleResult || activeEnemies.length || showTribulationResult" class="aftermath-grid">
        <section v-if="showBattleResult" class="result-section trib-surface" :class="`result-${battleResult.结果}`">
          <div class="section-heading">
            <span class="heading-title"><i class="fa-solid fa-scroll"></i> 最近战果</span>
            <b class="result-badge">{{ battleResult.结果 }}</b>
          </div>
          <p v-if="battleResult.对手.length" class="ledger-line">
            <small>交手</small><span>{{ battleResult.对手.join('、') }}</span>
          </p>
          <p v-if="battleResult.达成" class="ledger-line">
            <small>所成</small><span>{{ battleResult.达成 }}</span>
          </p>
          <div v-if="battleResult.代价.length" class="result-list costs">
            <small>代价</small><span v-for="item in battleResult.代价" :key="item">{{ item }}</span>
          </div>
          <div v-if="battleResult.后患.length" class="result-list aftermath">
            <small>后患</small><span v-for="item in battleResult.后患" :key="item">{{ item }}</span>
          </div>
        </section>

        <section v-if="activeEnemies.length" class="residual-section trib-surface">
          <div class="section-heading">
            <span class="heading-title"><i class="fa-solid fa-eye"></i> 敌意未消</span>
            <small class="heading-summary">{{ activeEnemies.length }} 处潜在威胁</small>
          </div>
          <div class="residual-list">
            <span v-for="[name, enemy] in activeEnemies" :key="name" class="residual-chip">
              <b>{{ name }}</b>
              <em>{{ enemy.境界描述 }} · {{ enemy.状态 }}</em>
            </span>
          </div>
        </section>

        <section v-if="showTribulationResult" class="tribulation-result trib-surface">
          <div class="section-heading">
            <span class="heading-title"><i class="fa-solid fa-bolt-lightning"></i> 渡劫余韵</span>
            <b class="result-badge">{{ tribulationState.上次渡劫结果 }}</b>
          </div>
          <strong>{{ tribulationState.上次渡劫结果 === '成功' ? '劫云已散，道途更进' : '此劫未过，尚需调养' }}</strong>
          <p v-if="tribulationState.失败惩罚记录">{{ tribulationState.失败惩罚记录 }}</p>
        </section>
      </div>

      <!-- 道途方略卷宗 -->
      <section class="advice-card trib-surface">
        <div class="advice-stamp">
          <i class="fa-solid fa-feather-pointed"></i>
          <span>{{ isInRecovery ? '调息方略' : '观身判词' }}</span>
        </div>
        <p class="advice-prose">{{ advice }}</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { resolveMortalMartialProfile } from '../mortal-profile';
import { useDataStore, usePseudoLayerStore } from '../store';
import { getBurdenSegments, getBurdenStatusLabel, getBurdenTone, isEnemyActive, resolveCombatStageMode } from './combat-utils';

const store = useDataStore();
const pseudo = usePseudoLayerStore();
const mortalProfile = computed(() =>
  resolveMortalMartialProfile({
    ...store.本尊,
    根基描述: store.本尊.修炼状态.根基描述,
  }),
);
const isMortal = computed(() => mortalProfile.value.isMortal);
const combatState = computed(() => store.本尊.战斗状态);
const currentEnemies = computed(() => store.本尊.当前敌人);
const tribulationState = computed(() => store.本尊.渡劫状态);
const isInRecovery = computed(() => resolveCombatStageMode(store.本尊).isInRecovery);

const mastheadEyebrow = computed(() => {
  if (isMortal.value) {
    return isInRecovery.value ? '战后调息 · 检视伤情' : '气血观照 · 身手状态';
  }
  return isInRecovery.value ? '劫后观身 · 调理余波' : '灵台观照 · 气机命盘';
});

const canAct = computed(() => !pseudo.isGenerating && (pseudo.isDetachedMode || pseudo.isStoryHistoryLatest));
const currentRegion = computed(() => (store.本尊.行踪.当前区域 || '未知地界').trim());
const dangerScore = computed(() => Math.round(store.本尊.行踪.危险度));
const dangerLevelTone = computed(() => {
  if (dangerScore.value >= 70) return 'high';
  if (dangerScore.value >= 40) return 'mid';
  return 'low';
});
const dangerTierText = computed(() => {
  if (dangerScore.value >= 75) return '凶险绝地';
  if (dangerScore.value >= 50) return '暗藏杀机';
  if (dangerScore.value >= 28) return '偶有风波';
  return isMortal.value ? '四下安稳' : '气机安稳';
});
const progressionLabel = computed(() => {
  if (!isMortal.value) return '道基进境';
  return mortalProfile.value.isMartial ? '武道进境' : '身手状态';
});
const realmLabel = computed(() => {
  if (isMortal.value) return mortalProfile.value.discTitle || '凡人';
  return (store.本尊.境界描述 || '凡胎').trim();
});
const progressLabel = computed(() =>
  isMortal.value ? `火候 ${store.本尊.进度 || '0%'}` : `周天 ${store.本尊.进度 || '0%'}`,
);
const tribulationCooldown = computed(() => Math.max(0, tribulationState.value.渡劫冷却));
const canSenseBreakthrough = computed(() => Boolean(store.本尊.积累已足));

const battleResult = computed(() => combatState.value.最近战果);
const showBattleResult = computed(
  () =>
    combatState.value.阶段 === '余波' &&
    (battleResult.value.结果 !== '无' ||
      battleResult.value.代价.length > 0 ||
      battleResult.value.后患.length > 0 ||
      Boolean(battleResult.value.达成.trim())),
);
const showTribulationResult = computed(() => tribulationState.value.上次渡劫结果 !== '无');
const showMortalSituation = computed(
  () => isMortal.value && !showTribulationResult.value && tribulationCooldown.value === 0,
);
const activeEnemies = computed(() =>
  Object.entries(currentEnemies.value).filter(([, enemy]) => isEnemyActive(enemy)),
);
const tribulationOmenText = computed(() => {
  if (showMortalSituation.value) {
    if (activeEnemies.value.length > 0) return '暗敌环伺 · 宜敛迹戒备';
    if (dangerScore.value >= 50) return '风声吃紧 · 留心追索';
    if (isInRecovery.value) return '伤损未平 · 宜觅地休整';
    return '风声暂缓 · 可养精蓄锐';
  }
  if (tribulationState.value.上次渡劫结果 === '失败') return '劫伤未愈 · 宜固本培元';
  if (tribulationCooldown.value > 0) return '余威未散 · 尚需静养';
  if (canSenseBreakthrough.value) return '修为臻满 · 破境劫契将动';
  return '天机清朗 · 劫云未聚';
});

const recoveryActionLabel = computed(() => {
  if (isInRecovery.value) return '疗伤调息';
  return isMortal.value ? '调息养气' : '静坐调息';
});
const recoveryActionIcon = computed(() => {
  if (isInRecovery.value) return 'fa-solid fa-hand-holding-medical';
  return isMortal.value ? 'fa-solid fa-fire-flame-curved' : 'fa-solid fa-yin-yang';
});
const senseActionLabel = computed(() => {
  if (activeEnemies.value.length > 0) return '戒备暗敌';
  return isMortal.value ? '察看四下' : '探查气机';
});
const breakthroughActionLabel = computed(() => {
  if (!isMortal.value) return '感应劫契';
  return mortalProfile.value.hasLatentSpiritRoot ? '感应仙缘' : '揣摩武关';
});
const breakthroughActionIcon = computed(() => {
  if (!isMortal.value) return 'fa-solid fa-bolt';
  return mortalProfile.value.hasLatentSpiritRoot ? 'fa-solid fa-star' : 'fa-solid fa-fire-flame-curved';
});

const burdenTones = computed(() => ({
  真元: getBurdenTone(combatState.value.负荷.真元),
  神识: getBurdenTone(combatState.value.负荷.神识),
  肉身: getBurdenTone(combatState.value.负荷.肉身),
}));
const burdenItems = computed(() => {
  const specs = isMortal.value
    ? [
        {
          label: '内息',
          domain: '气血经脉',
          value: combatState.value.负荷.真元 || '充盈',
          icon: 'fa-solid fa-fire-flame-curved',
          tone: burdenTones.value.真元,
        },
        {
          label: '心神',
          domain: '耳目心力',
          value: combatState.value.负荷.神识 || '澄明',
          icon: 'fa-solid fa-eye',
          tone: burdenTones.value.神识,
        },
        {
          label: '体魄',
          domain: '筋骨皮肉',
          value: combatState.value.负荷.肉身 || '无恙',
          icon: 'fa-solid fa-heart-pulse',
          tone: burdenTones.value.肉身,
        },
      ]
    : [
        {
          label: '真元',
          domain: '气海周天',
          value: combatState.value.负荷.真元 || '充盈',
          icon: 'fa-solid fa-fire-flame-curved',
          tone: burdenTones.value.真元,
        },
        {
          label: '神识',
          domain: '灵台紫府',
          value: combatState.value.负荷.神识 || '澄明',
          icon: 'fa-solid fa-eye',
          tone: burdenTones.value.神识,
        },
        {
          label: '肉身',
          domain: '道躯百骸',
          value: combatState.value.负荷.肉身 || '无恙',
          icon: 'fa-solid fa-heart-pulse',
          tone: burdenTones.value.肉身,
        },
      ];
  return specs.map(item => ({
    ...item,
    segments: getBurdenSegments(item.tone),
    statusLabel: getBurdenStatusLabel(item.tone),
  }));
});

const vitalsSummaryText = computed(() => {
  const tones = Object.values(burdenTones.value);
  if (isMortal.value) {
    if (tones.includes('critical')) return '伤势沉重 · 亟需护住生机';
    if (tones.includes('strained')) return '气血震荡 · 宜静心调养筋骨';
    if (tones.includes('steady')) return '略有耗损 · 歇息调息可复';
    return '气血充沛 · 筋骨心神无碍';
  }
  if (tones.includes('critical')) return '本源受损 · 亟需护持命脉';
  if (tones.includes('strained')) return '气机震荡 · 宜静心调养';
  if (tones.includes('steady')) return '略有损耗 · 吐纳可复';
  return '三元圆满 · 气血澄澈无碍';
});

const title = computed(() => {
  const burden = combatState.value.负荷;
  if (burdenTones.value.肉身 === 'critical') return '命悬一线';
  if (burdenTones.value.肉身 === 'strained') return burden.肉身 === '重创' ? '肉身重创' : '肉身受损';
  if (burdenTones.value.神识 === 'critical') return isMortal.value ? '心神俱疲' : '识海受创';
  if (burdenTones.value.真元 === 'critical') return isMortal.value ? '内息枯竭' : '真元枯竭';
  if (showBattleResult.value) {
    const titles = {
      胜: '此战已定',
      负: '败而得生',
      脱身: '已脱杀局',
      议和: '干戈暂止',
      中止: isMortal.value ? '交锋中止' : '道争中止',
      无: '天下太平',
    } as const;
    return titles[battleResult.value.结果];
  }
  if (showTribulationResult.value) return tribulationState.value.上次渡劫结果 === '成功' ? '渡劫功成' : '劫后余波';
  return '天下太平';
});

const subtitle = computed(() => {
  if (showBattleResult.value && battleResult.value.达成) return battleResult.value.达成;
  if (burdenTones.value.肉身 !== 'clear') return '伤势未复，不宜再争一时锋芒。';
  if (burdenTones.value.神识 !== 'clear') {
    return isMortal.value ? '心神尚有余疲，宜闭目定神休养。' : '识海尚有余震，宜静守灵台。';
  }
  if (burdenTones.value.真元 !== 'clear') {
    return isMortal.value ? '内息尚有亏耗，先行吐纳调匀呼吸。' : '气海未满，先行吐纳调息。';
  }
  return isMortal.value ? '此刻风平浪静，正好调养气血、揣摩身手。' : '此刻无风无浪，正是修行良机。';
});

const stateTone = computed(() => {
  if (Object.values(burdenTones.value).includes('critical'))
    return 'critical';
  if (isInRecovery.value) return 'recovery';
  return 'peace';
});
const stateIcon = computed(() => {
  if (stateTone.value === 'critical') return 'fa-solid fa-heart-crack';
  if (stateTone.value === 'recovery') return 'fa-solid fa-hand-holding-medical';
  if (isMortal.value) {
    return mortalProfile.value.isMartial ? 'fa-solid fa-khanda' : 'fa-solid fa-fire-flame-curved';
  }
  return 'fa-solid fa-yin-yang';
});
const stateBannerTag = computed(() => {
  if (isMortal.value) {
    return stateTone.value === 'critical' ? '伤重示警' : isInRecovery.value ? '伤后调养' : '气血充沛';
  }
  return stateTone.value === 'critical' ? '命脉示警' : isInRecovery.value ? '余波调养' : '道心澄明';
});

const advice = computed(() => {
  if (isMortal.value) {
    if (burdenTones.value.肉身 === 'critical')
      return '先保住性命，再论得失；止血敷药、寻人照应或暂避风头皆优先于继续动武。';
    if (burdenTones.value.肉身 === 'strained')
      return '静养筋骨并细查暗伤，强行运劲发力只会令旧伤崩裂、后患更深。';
    if (burdenTones.value.肉身 === 'steady') return '辅以金疮汤药活血化瘀，待气血平复后再继续涉险。';
    if (burdenTones.value.神识 === 'critical' || burdenTones.value.神识 === 'strained')
      return '收敛心神、闭目歇息，眼下精力透支，切忌硬闯险地或与人周旋斗狠。';
    if (burdenTones.value.真元 === 'critical' || burdenTones.value.真元 === 'strained')
      return '先调匀内息、进食补气再行赶路；汤药补品只能助益回气，不能抹去强撑留下的暗损。';
    if (battleResult.value.后患.length) return `此战未尽之事：${battleResult.value.后患[0]}`;
    return mortalProfile.value.isMartial
      ? '可站桩吐纳温养气血、复盘招式得失，或为接下来的行程早作打算。'
      : '可稍作歇息养足精神、打听周遭消息，为接下来的行程早作打算。';
  }
  if (burdenTones.value.肉身 === 'critical')
    return '先保命脉，再论得失；疗伤、求援或寻找安全之地皆优先于继续斗法。';
  if (burdenTones.value.肉身 === 'strained')
    return '静养肉身并查清暗伤，强行运功可能令战后代价进一步加深。';
  if (burdenTones.value.肉身 === 'steady') return '运气温养伤处，待气血平复后再继续涉险。';
  if (burdenTones.value.神识 === 'critical' || burdenTones.value.神识 === 'strained')
    return '收束神念、稳守识海，暂避搜魂、幻术与高强度御器。';
  if (burdenTones.value.真元 === 'critical' || burdenTones.value.真元 === 'strained')
    return '先恢复真元再涉险地；丹药与灵石只能加快恢复，不能抹去已有反噬。';
  if (battleResult.value.后患.length) return `此战未尽之事：${battleResult.value.后患[0]}`;
  return '可打坐温养气机、参悟所得，或为下一段道途预作准备。';
});

function draftRecoveryOrMeditate() {
  const rawArt = store.本尊.功法
    .split(/[（(]/)[0]
    ?.replace(/^[《「\s]+|[》」\s]+$/gu, '')
    ?.trim();
  const validArt = rawArt && rawArt !== '无' && rawArt !== '未知' ? rawArt : '';

  if (isMortal.value) {
    if (isInRecovery.value) {
      const recoveryMethod = validArt ? `依《${validArt}》调匀呼吸、活血化瘀` : '缓缓吐纳调息、活血化瘀';
      pseudo.performAction(
        '疗伤调息',
        `在${currentRegion.value}寻一处僻静稳妥之地收敛心神，${recoveryMethod}，缓缓平复内息与伤势损耗。`,
      );
      return;
    }
    pseudo.performAction(
      '调息养气',
      `趁眼下风平浪静，于${currentRegion.value}扎稳架势调匀呼吸，温养气血与筋骨精力。`,
    );
    return;
  }

  const art = validArt || '本门心法';
  if (isInRecovery.value) {
    pseudo.performAction(
      '疗伤调息',
      `在${currentRegion.value}寻一处僻静稳妥之地收敛心神，徐徐运转《${art}》抚平气血与识海余震，调理自身损耗。`,
    );
    return;
  }
  pseudo.performAction(
    '静坐调息',
    `趁眼下风平浪静，于${currentRegion.value}盘膝定息，默运《${art}》温养真元、澄澈灵台，使三元维持巅峰之态。`,
  );
}

function draftSenseOmen() {
  if (activeEnemies.value.length > 0) {
    const names = activeEnemies.value.map(([n]) => n).join('、');
    pseudo.performAction(
      '戒备暗敌',
      isMortal.value
        ? `屏息敛声隐住身形，借耳目听风辨位，留心提防${names}的动向与周遭可能潜藏的暗袭。`
        : `暗自收敛自身气息，将神识悄然铺开，留心提防${names}的动向与周遭可能潜藏的杀机。`,
    );
    return;
  }
  if (isMortal.value) {
    pseudo.performAction(
      '察看四下',
      `放缓脚步凝神观察，借目力耳力细察${currentRegion.value}周遭的地形退路、行人踪迹与暗藏动静。`,
    );
    return;
  }
  pseudo.performAction(
    '探查气机',
    `凝神静气放出神识，细细感应${currentRegion.value}周遭的灵机流转、阵禁痕迹与潜在机缘或异动。`,
  );
}

function draftSenseTribulation() {
  if (isMortal.value) {
    if (mortalProfile.value.hasLatentSpiritRoot) {
      pseudo.performAction(
        '感应仙缘',
        '体内气机已近饱满，静心体察先天灵根与周遭天地微息，留心推演踏入仙途的契机与所需准备。',
      );
      return;
    }
    const gate = mortalProfile.value.nextMartialGate || '下一武道关隘';
    pseudo.performAction(
      '揣摩武关',
      `气血火候已近圆满，静心体察筋骨经脉与呼吸节奏，细细推演冲击「${gate}」的发力关窍与稳妥准备。`,
    );
    return;
  }
  const target = store.本尊.修炼状态.突破目标 || '下一境界';
  pseudo.performAction(
    '感应劫契',
    `体内修为已臻圆满，静心内视三元道基，细细推演冲击「${target}」可能引动的劫数与所需的护道准备。`,
  );
}
</script>

<style lang="scss" scoped>
.peace-panel {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--text-primary);

  &::before {
    content: '';
    position: absolute;
    width: min(64vw, 680px);
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid color-mix(in srgb, var(--jade) 12%, transparent);
    box-shadow:
      0 0 0 64px color-mix(in srgb, var(--line-subtle) 14%, transparent),
      0 0 0 132px color-mix(in srgb, var(--gold) 4%, transparent);
    opacity: 0.45;
    pointer-events: none;
  }
}

.peace-shell {
  position: relative;
  z-index: 1;
  width: min(100%, 1020px);
  display: grid;
  gap: 18px;
}

.peace-masthead {
  text-align: center;
}

.masthead-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text-secondary);
  font-size: 11px;
  letter-spacing: 0.14em;

  span {
    width: 44px;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--gold-soft));

    &:last-child {
      transform: scaleX(-1);
    }
  }
}

.trib-surface {
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-lg, 14px);
  background:
    linear-gradient(125deg, color-mix(in srgb, var(--surface-raised) 78%, transparent), transparent 68%),
    var(--choice-surface, color-mix(in srgb, var(--reading-surface) 92%, transparent));
  box-shadow:
    0 12px 30px color-mix(in srgb, var(--stage-shadow) 18%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 54%, transparent);
}

.omen-sanctum {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(240px, 0.85fr);
  align-items: stretch;
  gap: 22px;
  padding: 22px 24px;
  border-color: color-mix(in srgb, var(--jade) 28%, var(--line-subtle));
  background:
    radial-gradient(circle at 12% 50%, color-mix(in srgb, var(--jade) 10%, transparent), transparent 46%),
    linear-gradient(125deg, color-mix(in srgb, var(--surface-raised) 82%, transparent), transparent 70%),
    var(--choice-surface);

  &.recovery {
    border-color: color-mix(in srgb, var(--semantic-warning) 34%, var(--line-subtle));
    background:
      radial-gradient(circle at 12% 50%, color-mix(in srgb, var(--semantic-warning) 11%, transparent), transparent 46%),
      var(--choice-surface);
  }

  &.critical {
    border-color: color-mix(in srgb, var(--semantic-danger) 42%, var(--line-subtle));
    background:
      radial-gradient(circle at 12% 50%, color-mix(in srgb, var(--semantic-danger) 12%, transparent), transparent 46%),
      var(--choice-surface);
  }
}

.omen-hero-main {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 20px;
}

.omen-compass {
  --compass-tone: var(--jade);

  position: relative;
  width: 86px;
  height: 86px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px dashed color-mix(in srgb, var(--compass-tone) 42%, var(--line-subtle));
  background: radial-gradient(circle, color-mix(in srgb, var(--compass-tone) 14%, transparent), transparent 72%);

  &.recovery {
    --compass-tone: var(--semantic-warning);
  }
  &.critical {
    --compass-tone: var(--semantic-danger);
  }

  .compass-ring {
    width: 64px;
    height: 64px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 1px solid color-mix(in srgb, var(--compass-tone) 54%, var(--line-strong));
    background:
      radial-gradient(circle at 38% 32%, color-mix(in srgb, var(--compass-tone) 22%, transparent), transparent 68%),
      color-mix(in srgb, var(--surface-inset) 88%, transparent);
    color: var(--compass-tone);
    font-size: 24px;
    box-shadow:
      0 0 22px color-mix(in srgb, var(--compass-tone) 18%, transparent),
      inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 50%, transparent);
  }

  .compass-tick {
    position: absolute;
    left: 50%;
    width: 6px;
    height: 6px;
    border: 1px solid var(--gold);
    background: var(--surface-raised);
    transform: translateX(-50%) rotate(45deg);

    &.is-top {
      top: -4px;
    }
    &.is-bottom {
      bottom: -4px;
    }
  }
}

.omen-copy {
  min-width: 0;
  display: grid;
  gap: 6px;

  h2 {
    margin: 0;
    color: var(--text-primary);
    font:
      700 24px 'Noto Serif SC',
      'Songti SC',
      STSong,
      serif;
    letter-spacing: 0.05em;
    line-height: 1.25;
  }

  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 12.8px;
    line-height: 1.65;
  }
}

.omen-kicker-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.omen-seal-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border: 1px solid color-mix(in srgb, var(--jade) 36%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--jade) 10%, transparent);
  color: var(--jade);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.06em;

  .seal-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
    box-shadow: 0 0 7px currentColor;
  }
}

.omen-sanctum.recovery .omen-seal-pill {
  border-color: color-mix(in srgb, var(--semantic-warning) 42%, var(--line-subtle));
  background: color-mix(in srgb, var(--semantic-warning) 12%, transparent);
  color: var(--semantic-warning);
}

.omen-sanctum.critical .omen-seal-pill {
  border-color: color-mix(in srgb, var(--semantic-danger) 46%, var(--line-subtle));
  background: color-mix(in srgb, var(--semantic-danger) 12%, transparent);
  color: var(--semantic-danger);
}

.cooldown-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  font-size: 10.5px;
}

.omen-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}

.omen-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
  color: var(--text-accent);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;

  &.is-primary {
    border-color: color-mix(in srgb, var(--jade) 46%, var(--line-strong));
    background: color-mix(in srgb, var(--jade) 12%, var(--surface-inset));
    color: var(--jade);
  }

  &.is-gold {
    border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
    color: var(--gold);
  }

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--button-active);
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.omen-telemetry {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  padding-left: 20px;
  border-left: 1px solid color-mix(in srgb, var(--line-subtle) 82%, transparent);
}

.telemetry-row {
  display: grid;
  gap: 3px;
}

.telemetry-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 10.5px;

  i {
    color: var(--gold);
    font-size: 10px;
  }
}

.telemetry-val {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;

  strong {
    color: var(--text-primary);
    font-size: 13px;
    font-weight: 600;
  }

  small {
    color: var(--gold-soft);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
}

.danger-chip {
  padding: 1px 8px;
  border-radius: var(--radius-pill, 999px);
  font-style: normal;
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;

  &.danger-low {
    color: var(--jade);
    background: color-mix(in srgb, var(--jade) 12%, transparent);
  }
  &.danger-mid {
    color: var(--semantic-warning);
    background: color-mix(in srgb, var(--semantic-warning) 14%, transparent);
  }
  &.danger-high {
    color: var(--semantic-danger);
    background: color-mix(in srgb, var(--semantic-danger) 14%, transparent);
  }
}

.burden-section {
  display: grid;
  gap: 11px;
}

.section-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

.heading-title {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-accent);
  font:
    600 15px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
  letter-spacing: 0.04em;

  i {
    color: var(--gold);
    font-size: 13px;
  }
}

.heading-rule {
  flex: 1;
  min-width: 20px;
  height: 1px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--gold) 28%, var(--line-subtle)), transparent);
}

.heading-summary {
  color: var(--text-secondary);
  font-size: 11.5px;
}

.burden-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.burden-card {
  --vital-color: var(--jade);

  position: relative;
  overflow: hidden;
  display: grid;
  gap: 10px;
  padding: 15px 16px;
  border-radius: var(--radius-md, 12px);
  border-color: color-mix(in srgb, var(--vital-color) 28%, var(--line-subtle));
  background:
    radial-gradient(circle at 96% 8%, color-mix(in srgb, var(--vital-color) 10%, transparent), transparent 44%),
    var(--choice-surface);

  &.tone-steady {
    --vital-color: var(--tier-mystic, var(--semantic-info));
  }
  &.tone-strained {
    --vital-color: var(--semantic-warning);
  }
  &.tone-critical {
    --vital-color: var(--semantic-danger);
  }

  .card-watermark {
    position: absolute;
    right: -6px;
    bottom: -8px;
    font-size: 56px;
    color: var(--vital-color);
    opacity: 0.06;
    pointer-events: none;
  }
}

.burden-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.burden-title-group {
  display: flex;
  align-items: center;
  gap: 9px;

  > div {
    display: grid;
    gap: 1px;
  }
}

.burden-emblem {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--vital-color) 38%, transparent);
  background: color-mix(in srgb, var(--vital-color) 11%, var(--surface-raised));
  color: var(--vital-color);
  font-size: 14px;
}

.burden-name {
  color: var(--text-primary);
  font-size: 13.5px;
  font-weight: 600;
}

.burden-domain {
  color: var(--text-secondary);
  font-size: 10px;
}

.burden-status-pill {
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--vital-color) 34%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--vital-color) 11%, transparent);
  color: var(--vital-color);
  font-size: 10.5px;
  font-weight: 600;
}

.burden-value {
  color: var(--vital-color);
  font:
    700 18px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
  letter-spacing: 0.04em;
}

.burden-meter {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;

  .meter-seg {
    height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--line-subtle) 80%, transparent);

    &.filled {
      background: var(--vital-color);
      box-shadow: 0 0 8px color-mix(in srgb, var(--vital-color) 36%, transparent);
    }
  }
}

.aftermath-grid {
  display: grid;
  gap: 12px;
}

.result-section,
.residual-section,
.tribulation-result {
  padding: 15px 18px;
  border-radius: var(--radius-md, 12px);
  display: grid;
  gap: 8px;
}

.result-section {
  border-left: 3px solid var(--gold);
}

.result-badge {
  margin-left: auto;
  padding: 2px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 36%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 11%, transparent);
  color: var(--gold);
  font-size: 11px;
}

.ledger-line {
  display: grid;
  grid-template-columns: 40px 1fr;
  gap: 8px;
  margin: 0;
  color: var(--text-secondary);
  font-size: 12.5px;

  small {
    color: var(--gold);
  }
}

.result-list > small {
  color: var(--gold);
}

.result-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.result-list span {
  padding: 3px 9px;
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--semantic-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 24%, transparent);
  font-size: 11px;
}

.result-list.aftermath span {
  background: color-mix(in srgb, var(--gold) 10%, transparent);
  border-color: color-mix(in srgb, var(--gold) 26%, transparent);
}

.residual-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.residual-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: var(--radius-pill, 999px);
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 28%, var(--line-subtle));
  background: color-mix(in srgb, var(--semantic-danger) 10%, transparent);
  font-size: 11.5px;

  b {
    color: var(--text-primary);
  }
  em {
    font-style: normal;
    color: var(--text-secondary);
  }
}

.tribulation-result strong {
  color: var(--text-primary);
  font-size: 14px;
}

.tribulation-result p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 12.5px;
  line-height: 1.65;
}

.advice-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  padding: 13px 18px;
  border-radius: var(--radius-md, 12px);
  border-left: 3px solid color-mix(in srgb, var(--gold) 68%, var(--line-strong));
}

.advice-stamp {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 32%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 10%, transparent);
  color: var(--gold);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

.advice-prose {
  margin: 0;
  color: var(--text-secondary);
  font-size: 12.8px;
  line-height: 1.68;
}

@media (max-width: 820px) {
  .omen-sanctum {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 16px;
  }

  .omen-telemetry {
    padding-left: 0;
    padding-top: 14px;
    border-left: 0;
    border-top: 1px solid color-mix(in srgb, var(--line-subtle) 82%, transparent);
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
}

@media (max-width: 640px) {
  .peace-shell {
    gap: 14px;
  }

  .omen-hero-main {
    grid-template-columns: 1fr;
    justify-items: start;
    gap: 12px;
  }

  .omen-compass {
    width: 68px;
    height: 68px;

    .compass-ring {
      width: 50px;
      height: 50px;
      font-size: 19px;
    }
  }

  .omen-telemetry,
  .burden-grid {
    grid-template-columns: 1fr;
  }

  .advice-card {
    grid-template-columns: 1fr;
    justify-items: start;
    gap: 8px;
    padding: 12px 14px;
  }
}
</style>
