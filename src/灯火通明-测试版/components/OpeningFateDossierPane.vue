<template>
  <div class="fate-dossier-stage">
    <!-- 左页：去盒化宋版《本尊入世命牒》 -->
    <section class="ornate-sheet dossier-book" aria-label="本尊入世命牒">
      <header class="sheet-header">
        <div class="sheet-title-group">
          <span class="vermilion-seal" aria-hidden="true">命</span>
          <div class="sheet-title-copy">
            <h3>本尊入世命牒</h3>
            <p>{{ clockLine }}</p>
          </div>
        </div>
        <div class="sheet-header-right">
          <span class="danger-pill" :style="{ '--tag-color': dangerColor }">
            险 {{ hero.行踪.危险度 }}
          </span>
          <span class="edit-hint">点分栏回改</span>
        </div>
      </header>

      <div class="dossier-flow">
        <!-- 分栏壹：落子与门庭 -->
        <button
          type="button"
          class="dossier-band"
          title="点此返回第壹幕修改落点、门庭与名讳"
          @click="emit('jump-act', 1)"
        >
          <div class="band-kicker">
            <span class="band-index">壹 · 山海落子与门庭</span>
            <span class="band-jump">回改 <i class="fa-solid fa-angle-right"></i></span>
          </div>

          <div class="identity-headline">
            <strong class="hero-name">{{ hero.身份.姓名 }}</strong>
            <span class="meta-chip">骨龄 {{ hero.已活岁月 }} 岁</span>
            <span class="path-chip" :class="`path-${draft.pathCategory}`">{{ pathLabel }}</span>
          </div>

          <div class="identity-subline">
            <span>{{ hero.身份.宗门 }}</span>
            <b aria-hidden="true">·</b>
            <span>{{ hero.身份.出身 }}</span>
            <b aria-hidden="true">·</b>
            <span class="anchor-text">{{ anchorLabel }}</span>
          </div>

          <!-- 矢量罗盘邻途线 -->
          <div class="compass-route-line" aria-label="当前落点与双邻途">
            <div class="route-origin">
              <span class="route-dot is-main" aria-hidden="true"></span>
              <div class="route-copy">
                <small>{{ hero.行踪.所属层级 }}</small>
                <strong>{{ hero.行踪.当前区域 }}</strong>
              </div>
            </div>

            <svg class="compass-connector" viewBox="0 0 42 36" fill="none" aria-hidden="true">
              <path d="M2 18 H18" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2.5" />
              <circle cx="18" cy="18" r="2.2" fill="currentColor" />
              <path d="M18 18 C26 18, 26 8, 40 8" stroke="currentColor" stroke-width="1.15" />
              <path d="M18 18 C26 18, 26 28, 40 28" stroke="currentColor" stroke-width="1.15" />
            </svg>

            <div class="route-neighbors">
              <span
                v-for="(neighbor, idx) in neighborNodes"
                :key="`${neighbor}-${idx}`"
                class="neighbor-item"
              >
                <i class="fa-solid fa-compass" aria-hidden="true"></i>
                <span>{{ neighbor }}</span>
              </span>
            </div>
          </div>
        </button>

        <!-- 分栏贰：道途根基与心象 -->
        <button
          type="button"
          class="dossier-band"
          title="点此返回第贰幕修改道途、根基与道种道伤"
          @click="emit('jump-act', 2)"
        >
          <div class="band-kicker">
            <span class="band-index">贰 · {{ realmKicker }}与根基</span>
            <strong class="realm-badge">{{ realmHeadline }}</strong>
          </div>

          <div class="foundation-ledger">
            <div class="ledger-cell">
              <em>先天根骨</em>
              <strong>{{ rootParts.main }}</strong>
              <small v-if="rootParts.sub">{{ rootParts.sub }}</small>
            </div>
            <div class="ledger-cell">
              <em>体魄道基</em>
              <strong>{{ physiqueParts.main }}</strong>
              <small v-if="physiqueParts.sub">{{ physiqueParts.sub }}</small>
            </div>
            <div class="ledger-cell">
              <em>主修法门</em>
              <strong class="is-accent">{{ techniqueParts.main }}</strong>
              <small v-if="techniqueParts.sub">{{ techniqueParts.sub }}</small>
            </div>
            <div class="ledger-cell">
              <em>随身器物</em>
              <strong>{{ weaponParts.main }}</strong>
              <small v-if="weaponParts.sub">{{ weaponParts.sub }}</small>
            </div>
          </div>

          <div v-if="selectedSeedMetas.length || selectedScarMetas.length" class="trait-inline-bar">
            <span
              v-for="seed in selectedSeedMetas"
              :key="seed.id"
              class="mini-trait is-seed"
            >
              <i :class="seed.icon" aria-hidden="true"></i>
              {{ seed.shortName }}
            </span>
            <span
              v-for="scar in selectedScarMetas"
              :key="scar.id"
              class="mini-trait is-scar"
            >
              <i :class="scar.icon" aria-hidden="true"></i>
              {{ scar.shortName }}
            </span>
          </div>
        </button>

        <!-- 分栏叁：秘物与山海风眼 -->
        <button
          type="button"
          class="dossier-band"
          title="点此返回第叁幕修改随身秘物、风眼与岁时"
          @click="emit('jump-act', 3)"
        >
          <div class="band-kicker">
            <span class="band-index">叁 · 因果秘物与风眼</span>
            <span class="band-jump">回改 <i class="fa-solid fa-angle-right"></i></span>
          </div>

          <div class="karma-rows">
            <div class="karma-row">
              <span class="karma-label">
                <i :class="relicMeta.icon" aria-hidden="true"></i>
                随身秘物
              </span>
              <span class="karma-value">
                <strong>{{ synthesized.resolvedRelic ? synthesized.resolvedRelic.name : '空袖入世' }}</strong>
                <small>{{ relicMeta.rankLabel }}</small>
              </span>
            </div>

            <div class="karma-row">
              <span class="karma-label">
                <i :class="stormMeta.icon" aria-hidden="true"></i>
                山海风眼
              </span>
              <span class="karma-value">
                <strong>{{ synthesized.resolvedStormEye ? synthesized.resolvedStormEye.name : '风平浪静' }}</strong>
                <small>{{ stormMeta.shortTag }}</small>
              </span>
            </div>
          </div>

          <p v-if="draft.wishNote.trim()" class="wish-line">
            <i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>
            <span>所愿：{{ draft.wishNote.trim() }}</span>
          </p>
        </button>

        <!-- 分栏肆：红颜缘契 -->
        <button
          type="button"
          class="dossier-band"
          title="点此返回第肆幕修改红颜故人与初逢切口"
          @click="emit('jump-act', 4)"
        >
          <div class="band-kicker">
            <span class="band-index">肆 · 红尘故人缘契</span>
            <span class="band-jump">回改 <i class="fa-solid fa-angle-right"></i></span>
          </div>

          <div v-if="synthesized.resolvedHeroine" class="heroine-summary-row">
            <div class="heroine-avatar-ring" :style="{ '--heroine-accent': heroineMeta.accentColor }">
              <img
                v-if="heroinePortraitUrl"
                :src="heroinePortraitUrl"
                :alt="synthesized.resolvedHeroine.name"
              />
              <span v-else class="heroine-crest">{{ heroineMeta.crest }}</span>
            </div>
            <div class="heroine-summary-copy">
              <div class="heroine-title-line">
                <strong>{{ synthesized.resolvedHeroine.name }}</strong>
                <small>{{ synthesized.resolvedHeroine.title }}</small>
              </div>
              <p>{{ heroineCutSummary }}</p>
            </div>
          </div>
          <div v-else class="heroine-summary-row is-solo">
            <div class="heroine-avatar-ring is-solo-ring">
              <span class="heroine-crest">孤</span>
            </div>
            <div class="heroine-summary-copy">
              <div class="heroine-title-line">
                <strong>独行入世</strong>
                <small>自在孤客</small>
              </div>
              <p>暂不预设红颜同行，万般邂逅留待踏入山海后自然相逢。</p>
            </div>
          </div>
        </button>
      </div>

      <!-- 底部折叠区：本尊._档案 + 初始机遇签 -->
      <div class="dossier-extras">
        <div class="extra-toggle-row">
          <button
            type="button"
            class="extra-toggle-btn"
            :class="{ active: archiveExpanded }"
            :aria-expanded="archiveExpanded"
            @click="archiveExpanded = !archiveExpanded"
          >
            <i class="fa-solid fa-book-open"></i>
            <span>本尊._档案</span>
            <i class="fa-solid" :class="archiveExpanded ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </button>

          <button
            type="button"
            class="extra-toggle-btn"
            :class="{ active: oppsExpanded }"
            :aria-expanded="oppsExpanded"
            @click="oppsExpanded = !oppsExpanded"
          >
            <i class="fa-solid fa-signs-post"></i>
            <span>初始机遇签（{{ previewOpportunities.length }}）</span>
            <small v-if="composedOutput" class="recomposed-tag">司命重撰</small>
            <i class="fa-solid" :class="oppsExpanded ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </button>
        </div>

        <pre v-if="archiveExpanded" class="archive-text-box">{{ synthesized.archiveText }}</pre>

        <div v-if="oppsExpanded" class="opp-chip-list">
          <div v-for="(opp, idx) in previewOpportunities" :key="`${opp.行动}-${idx}`" class="opp-chip">
            <span class="opp-type">{{ opp.类型 }}</span>
            <span class="opp-text">{{ opp.标题 ? `${opp.标题}：${opp.行动}` : opp.行动 }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 右页：《AI 司命执笔舱》 -->
    <section class="ornate-sheet director-cabin" aria-label="AI 司命执笔舱">
      <header class="sheet-header">
        <div class="sheet-title-group">
          <span class="cabin-icon-badge" aria-hidden="true">
            <i class="fa-solid fa-feather-pointed"></i>
          </span>
          <div class="sheet-title-copy">
            <h3>AI 司命执笔舱</h3>
            <p>先推三签择一，或直出千字开篇，皆可亲笔润色后落印</p>
          </div>
        </div>

        <div class="mode-switch" role="tablist" aria-label="司命执笔模式">
          <button
            type="button"
            role="tab"
            :aria-selected="directorMode === 'slow'"
            :class="{ active: directorMode === 'slow' }"
            :disabled="isGenerating"
            @click="directorMode = 'slow'"
          >
            慢推 · 三签择一
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="directorMode === 'fast'"
            :class="{ active: directorMode === 'fast' }"
            :disabled="isGenerating"
            @click="directorMode = 'fast'"
          >
            快推 · 一气呵成
          </button>
        </div>
      </header>

      <!-- 慢推：三枚竹简切口签 -->
      <div v-if="directorMode === 'slow'" class="slow-flow">
        <div class="cabin-action-row">
          <button type="button" class="btn-secondary" :disabled="isGenerating" @click="handleRollPitches">
            <i class="fa-solid" :class="rollingPitches ? 'fa-circle-notch fa-spin' : 'fa-dice'"></i>
            <span>{{ rollingPitches ? '推演三签中……' : '摇三签切口' }}</span>
          </button>
          <button
            type="button"
            class="btn-primary-soft"
            :disabled="isGenerating || !selectedPitch"
            @click="handleComposeFromPitch"
          >
            <i class="fa-solid" :class="composingNarrative ? 'fa-circle-notch fa-spin' : 'fa-feather-pointed'"></i>
            <span>依此签铺陈开篇</span>
          </button>
        </div>

        <div v-if="pitchCards.length > 0" class="bamboo-slip-grid">
          <button
            v-for="(card, index) in pitchCards"
            :key="card.id"
            type="button"
            class="bamboo-slip"
            :class="{ selected: card.id === selectedPitchId }"
            :disabled="isGenerating"
            @click="selectedPitchId = card.id"
          >
            <div class="slip-head">
              <span class="slip-num">签{{ ['壹', '贰', '叁'][index] ?? index + 1 }}</span>
              <span class="slip-omen">{{ card.omenTag }}</span>
            </div>
            <strong class="slip-title">{{ card.title }}</strong>
            <p class="slip-hook">{{ card.hook }}</p>
            <div class="slip-foot">
              <span>{{ card.tone }}</span>
              <span>{{ card.focusHint }}</span>
            </div>
          </button>
        </div>
        <div v-else class="bamboo-empty-hint">
          <i class="fa-solid fa-scroll" aria-hidden="true"></i>
          <span>点击上方摇三签切口，观照三则不同视角的开局切入点，择定后再由司命铺陈正文。</span>
        </div>
      </div>

      <!-- 快推：一气呵成 -->
      <div v-else class="fast-flow">
        <div class="cabin-action-row">
          <button type="button" class="btn-primary-soft is-full" :disabled="isGenerating" @click="handleComposeFast">
            <i class="fa-solid" :class="composingNarrative ? 'fa-circle-notch fa-spin' : 'fa-bolt'"></i>
            <span>{{ composingNarrative ? '司命挥毫中……' : '司命挥毫 · 直出开篇' }}</span>
          </button>
        </div>
        <p class="cabin-hint">跳过三签推演，直接依当前命牒流式生成完整开局正文、处境与初始机遇。</p>
      </div>

      <!-- 流式状态与止笔中止 -->
      <div v-if="isGenerating" class="stream-banner">
        <span><i class="fa-solid fa-circle-notch fa-spin"></i> {{ statusMessage }}</span>
        <button type="button" class="btn-abort" @click="handleAbort">
          <i class="fa-solid fa-hand"></i> 止笔中止
        </button>
      </div>

      <!-- 宣纸古风正文编辑区 -->
      <div class="paper-editor">
        <div class="editor-head">
          <label for="opening-narrative-input">
            <i class="fa-solid fa-pen-nib" aria-hidden="true"></i>
            开篇正文（宣纸稿笺 · 可手写润色）
          </label>
          <div class="editor-tools">
            <span class="char-count">{{ narrativeWordCount }} 字</span>
            <button type="button" class="btn-mini" :disabled="isGenerating" @click="fillLocalTemplate">
              <i class="fa-solid fa-scroll"></i> 填入古风序引
            </button>
          </div>
        </div>
        <textarea
          id="opening-narrative-input"
          v-model="narrativeText"
          rows="9"
          :readonly="isGenerating"
          placeholder="可由上方司命生成，亦可直接亲笔撰写开篇场景；留空落印时将自动套用古风序引模板。"
        ></textarea>
        <p v-if="composedOutput?.usedFallback" class="fallback-tip">
          当前运行环境未连入实时模型，已自动采用本地古风推演成篇，可继续手动润色后落印。
        </p>
      </div>

      <!-- 底部选项与朱砂金印主按钮 -->
      <footer class="cabin-footer">
        <label class="clear-later-toggle" title="若当前对话已有第 1 层及之后的后续楼层，勾选后将在落印开局一时一并清空">
          <input v-model="clearLaterMessages" type="checkbox" :disabled="isGenerating || isApplying" />
          <span>落印时清空后续楼层（重开新局）</span>
        </label>

        <button
          type="button"
          class="btn-apply-opening"
          :disabled="isGenerating || isApplying"
          @click="handleApplyOpening"
        >
          <span class="stamp-badge" aria-hidden="true">印</span>
          <i v-if="isApplying" class="fa-solid fa-circle-notch fa-spin"></i>
          <span>{{ isApplying ? '正在落印写入开局一……' : '落印入世 · 写入开局一' }}</span>
        </button>
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { resolveCompanionPortrait } from '../character-assets';
import { resolveMortalMartialProfile } from '../mortal-profile';
import {
  abortOpeningGeneration,
  applyOpeningToFloorZero,
  composeFastOpening,
  composeOpeningFromPitch,
  OPENING_HEROINE_CUTS,
  OPENING_TRAITS,
  rollOpeningPitches,
  type AiDirectorMode,
  type ComposedOpeningOutput,
  type OpeningDraft,
  type OpeningPitchCard,
  type SynthesizedOpeningResult,
} from '../opening-creator';
import {
  getHeroineVisualMeta,
  getRelicVisualMeta,
  getStormEyeVisualMeta,
  getTraitVisualMeta,
  splitParenText,
} from '../opening-creator/visual-meta';
import { getDangerColor } from '../schema';
import { useDataStore } from '../store';

const props = defineProps<{
  draft: OpeningDraft;
  synthesized: SynthesizedOpeningResult;
}>();

const emit = defineEmits<{
  (event: 'applied'): void;
  (event: 'jump-act', act: 1 | 2 | 3 | 4): void;
}>();

const store = useDataStore();

const archiveExpanded = ref(false);
const oppsExpanded = ref(true);
const directorMode = ref<AiDirectorMode>('slow');
const pitchCards = ref<OpeningPitchCard[]>([]);
const selectedPitchId = ref('');
const narrativeText = ref('');
const composedOutput = ref<ComposedOpeningOutput | null>(null);
const rollingPitches = ref(false);
const composingNarrative = ref(false);
const isApplying = ref(false);
const clearLaterMessages = ref(false);
const activeGenId = ref('');

const hero = computed(() => props.synthesized.statData.本尊);
const clockLine = computed(() => {
  const c = props.synthesized.statData.世界时钟;
  return `${c.纪元} · 第${c.年份}年${c.月份}月${c.日期}日 · ${c.时辰}`;
});
const dangerColor = computed(() => getDangerColor(hero.value.行踪.危险度));
const pathLabel = computed(() => {
  if (props.draft.pathCategory === 'immortal') return '仙途求道';
  if (props.draft.pathCategory === 'mortal_martial') return '凡武争锋';
  return '红尘凡躯';
});

const mortalProfile = computed(() =>
  resolveMortalMartialProfile({
    ...hero.value,
    根基描述: hero.value.修炼状态.根基描述,
  }),
);
const realmKicker = computed(() => (mortalProfile.value.isMortal ? mortalProfile.value.eyebrow : '修仙境界'));
const realmHeadline = computed(() =>
  mortalProfile.value.isMortal
    ? `${mortalProfile.value.discTitle}（${mortalProfile.value.tier}）`
    : hero.value.境界描述,
);

const rootParts = computed(() => splitParenText(hero.value.灵根));
const physiqueParts = computed(() => splitParenText(hero.value.体质));
const techniqueParts = computed(() => splitParenText(hero.value.功法));
const weaponParts = computed(() => splitParenText(hero.value.本命兵器));

const selectedSeedMetas = computed(() =>
  props.draft.daoSeedIds.map(id => {
    const spec = OPENING_TRAITS.find(t => t.id === id);
    const meta = getTraitVisualMeta(spec ?? id);
    return { id, ...meta };
  }),
);
const selectedScarMetas = computed(() =>
  props.draft.daoScarIds.map(id => {
    const spec = OPENING_TRAITS.find(t => t.id === id);
    const meta = getTraitVisualMeta(spec ?? id);
    return { id, ...meta };
  }),
);

const anchorLabel = computed(() => {
  const mapAnchors = props.synthesized.statData.$地图锚点 ?? {};
  return mapAnchors[hero.value.行踪.当前区域] || props.synthesized.resolvedBirthplace.domain;
});
const neighborNodes = computed(() => hero.value.行踪.可用通道.slice(0, 2));

const relicMeta = computed(() => getRelicVisualMeta(props.synthesized.resolvedRelic));
const stormMeta = computed(() => getStormEyeVisualMeta(props.synthesized.resolvedStormEye));
const heroineMeta = computed(() => getHeroineVisualMeta(props.synthesized.resolvedHeroine));

const heroineCompanion = computed(() => {
  const name = props.synthesized.resolvedHeroine?.name;
  return name ? props.synthesized.statData.红颜[name] : null;
});
const heroinePortraitUrl = computed(() => {
  const name = props.synthesized.resolvedHeroine?.name;
  return name ? resolveCompanionPortrait({ targetName: name }) : '';
});
const heroineCutSummary = computed(() => {
  const cut = OPENING_HEROINE_CUTS.find(item => item.id === props.draft.heroineCutId);
  const mood = heroineCompanion.value?.关系上下文?.当前情绪;
  const favorText = cut ? `好感 ${cut.favor >= 0 ? `+${cut.favor}` : cut.favor}` : '';
  const parts = [cut ? `${cut.label}（${cut.relation}）` : '', favorText, mood ? `神态：${mood}` : ''].filter(Boolean);
  return parts.join(' · ') || props.synthesized.resolvedHeroine?.summary || '';
});

const previewOpportunities = computed(() => {
  if (composedOutput.value?.opportunities?.length) return composedOutput.value.opportunities.slice(0, 3);
  return props.synthesized.statData.$可参与机遇.slice(0, 3);
});

const selectedPitch = computed(() => pitchCards.value.find(item => item.id === selectedPitchId.value) ?? null);
const isGenerating = computed(() => rollingPitches.value || composingNarrative.value);
const statusMessage = computed(() =>
  rollingPitches.value ? '司命正在观照山海命数，推演三签切口……' : '司命正在铺陈开篇正文，墨迹实时落卷……',
);
const narrativeWordCount = computed(() => narrativeText.value.replace(/\s+/gu, '').length);

// 命牒核心配置变动时，清空旧的司命输出引用以免错配
watch(
  () => [
    props.draft.birthplaceId,
    props.draft.customLocationName,
    props.draft.identityId,
    props.draft.pathCategory,
    props.draft.realmTierId,
    props.draft.heroineName,
    props.draft.stormEyeId,
  ],
  () => {
    composedOutput.value = null;
  },
);

const createGenId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const extractReadableStream = (raw: string): string => {
  const cleaned = String(raw ?? '')
    .replace(/<situation>[\s\S]*?<\/situation>/giu, '')
    .replace(/<opportunities>[\s\S]*?<\/opportunities>/giu, '')
    .replace(/<\/?content>/giu, '')
    .trim();
  return cleaned;
};

const buildLocalOpeningTemplate = (): string => {
  const h = hero.value;
  const c = props.synthesized.statData.世界时钟;
  const [n1, n2] = h.行踪.可用通道;
  const place = h.行踪.当前区域;
  const relic = props.synthesized.resolvedRelic;
  const storm = props.synthesized.resolvedStormEye;
  const heroine = props.synthesized.resolvedHeroine;
  const isMortal = h.等级 === 0;

  const lines = [
    `${c.纪元}${c.年份}年${c.月份}月${c.日期}日，${c.时辰}。${place}云岚低垂，${h.行踪.环境描述}`,
    `你名唤${h.身份.姓名}，骨龄${h.已活岁月}岁，身为${props.synthesized.resolvedIdentity.name}，此番落脚${place}。${
      isMortal
        ? '周身全凭气血劲力与人间机变立身，耳畔风声、更鼓与市井寒意历历在耳。'
        : `丹田内运转${h.功法}，一呼一吸间周遭灵机分明可察。`
    }`,
    relic
      ? `怀中那件${relic.name}触手微凉，${relic.appearance}，隐隐透出${relic.anomaly}的异样气息。`
      : '随身行囊收拾妥帖，几样日常物事各安其位。',
    storm
      ? `远处风声已紧，${storm.name}的动静正顺着商道与山驿传来：${storm.recentChange}`
      : `通往${n1 ?? '近邻'}与${n2 ?? '旧道'}的岔口寂然无声，平静之下自有暗流酝酿。`,
    heroine
      ? `廊影微动，${heroine.name}自檐下缓步现身，目光掠过你手边器物后低声道：“夜色将深，既在此处相逢，不妨先道明来意。”`
      : `案头残灯轻晃，前路分向${n1 ?? '外域'}与${n2 ?? '深处'}，这一局山海新篇便自此刻起笔。`,
  ];
  return lines.join('\n\n');
};

const fillLocalTemplate = () => {
  narrativeText.value = buildLocalOpeningTemplate();
  composedOutput.value = null;
};

const handleRollPitches = async () => {
  if (isGenerating.value) return;
  const genId = createGenId('pitch');
  activeGenId.value = genId;
  rollingPitches.value = true;
  try {
    const cards = await rollOpeningPitches(props.draft, {
      generationId: genId,
      currentState: store.$state as any,
    });
    pitchCards.value = cards;
    selectedPitchId.value = cards[0]?.id ?? '';
  } finally {
    rollingPitches.value = false;
    if (activeGenId.value === genId) activeGenId.value = '';
  }
};

const handleComposeFromPitch = async () => {
  if (isGenerating.value || !selectedPitch.value) return;
  const genId = createGenId('slow');
  activeGenId.value = genId;
  composingNarrative.value = true;
  narrativeText.value = '';
  try {
    const output = await composeOpeningFromPitch(props.draft, selectedPitch.value, {
      generationId: genId,
      currentState: store.$state as any,
      onStreamText: partial => {
        const readable = extractReadableStream(partial);
        if (readable) narrativeText.value = readable;
      },
    });
    composedOutput.value = output;
    narrativeText.value = output.narrative;
  } finally {
    composingNarrative.value = false;
    if (activeGenId.value === genId) activeGenId.value = '';
  }
};

const handleComposeFast = async () => {
  if (isGenerating.value) return;
  const genId = createGenId('fast');
  activeGenId.value = genId;
  composingNarrative.value = true;
  narrativeText.value = '';
  try {
    const output = await composeFastOpening(props.draft, {
      generationId: genId,
      currentState: store.$state as any,
      onStreamText: partial => {
        const readable = extractReadableStream(partial);
        if (readable) narrativeText.value = readable;
      },
    });
    composedOutput.value = output;
    narrativeText.value = output.narrative;
  } finally {
    composingNarrative.value = false;
    if (activeGenId.value === genId) activeGenId.value = '';
  }
};

const handleAbort = async () => {
  if (!activeGenId.value) return;
  await abortOpeningGeneration(activeGenId.value);
  toastr.info('已止笔中止当前司命推演');
};

const handleApplyOpening = async () => {
  if (isApplying.value || isGenerating.value) return;
  isApplying.value = true;
  try {
    const finalNarrative = narrativeText.value.trim() || buildLocalOpeningTemplate();
    narrativeText.value = finalNarrative;
    const outputPayload = composedOutput.value
      ? {
          situation: composedOutput.value.situation,
          opportunities: composedOutput.value.opportunities,
          visualCards: composedOutput.value.visualCards,
        }
      : undefined;
    const result = await applyOpeningToFloorZero({
      draft: props.draft,
      narrative: finalNarrative,
      clearLaterMessages: clearLaterMessages.value,
      ...(outputPayload ? { output: outputPayload } : { synthesized: props.synthesized }),
      refreshStore: () => store.refresh(),
    });
    if (result.warnings.length > 0) {
      toastr.warning(result.warnings[0]);
    }
    toastr.success('已落印写入开局一，山海新卷已就绪');
    emit('applied');
  } catch (error) {
    console.error('[山海入世命册] 落印写入开局一失败', error);
    toastr.error('落印写入开局一失败，请稍后重试');
  } finally {
    isApplying.value = false;
  }
};
</script>

<style lang="scss" scoped>
.fate-dossier-stage {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 16px;
  align-items: start;
}

.ornate-sheet {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  border: 1px solid var(--paper-border, var(--line-strong));
  border-radius: var(--radius-md, 12px);
  background: var(--paper-surface, var(--surface-raised));
  box-shadow:
    var(--card-shadow, 0 10px 26px rgba(0, 0, 0, 0.16)),
    inset 0 1px 0 var(--paper-highlight, transparent);
  overflow: hidden;

  &::before,
  &::after {
    content: '';
    position: absolute;
    width: 15px;
    height: 15px;
    pointer-events: none;
    opacity: 0.72;
  }

  &::before {
    top: 5px;
    left: 5px;
    border-top: 1.5px solid var(--gold);
    border-left: 1.5px solid var(--gold);
  }

  &::after {
    bottom: 5px;
    right: 5px;
    border-bottom: 1.5px solid var(--gold);
    border-right: 1.5px solid var(--gold);
  }
}

.sheet-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 11px;
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-subtle));
}

.sheet-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.vermilion-seal {
  width: 28px;
  height: 28px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--crimson) 70%, var(--gold));
  border-radius: 4px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--crimson) 92%, #b52a48), color-mix(in srgb, var(--crimson) 72%, #681728));
  color: #fff8ee;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
  font-weight: 700;
}

.cabin-icon-badge {
  width: 28px;
  height: 28px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
  border-radius: 6px;
  background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  color: var(--gold);
  font-size: 13px;
}

.sheet-title-copy {
  min-width: 0;

  h3 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 15.5px;
    line-height: 1.25;
  }

  p {
    margin: 2px 0 0;
    color: var(--text-secondary);
    font-size: 11px;
    line-height: 1.35;
  }
}

.sheet-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.danger-pill {
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--tag-color) 52%, transparent);
  border-radius: var(--radius-pill, 999px);
  color: var(--tag-color);
  background: color-mix(in srgb, var(--tag-color) 11%, transparent);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.edit-hint {
  color: var(--text-secondary);
  font-size: 10.5px;
  white-space: nowrap;
}

/* 去盒化宋版细金线分栏 */
.dossier-flow {
  display: flex;
  flex-direction: column;
}

.dossier-band {
  width: 100%;
  box-sizing: border-box;
  padding: 11px 6px;
  margin: 0;
  border: 0;
  border-bottom: 1px dashed color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-sm, 6px);
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  font: inherit;
  display: flex;
  flex-direction: column;
  gap: 7px;
  cursor: pointer;
  transition: background-color 0.16s ease, padding-inline 0.16s ease;

  &:first-child {
    padding-top: 2px;
  }

  &:last-child {
    border-bottom: 0;
    padding-bottom: 4px;
  }

  &:hover {
    background: color-mix(in srgb, var(--gold) 7%, transparent);
    padding-inline: 8px;

    .band-jump {
      color: var(--gold);
    }
  }
}

.band-kicker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.band-index {
  color: var(--gold-soft, var(--gold));
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.band-jump {
  color: var(--text-secondary);
  font-size: 10.5px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  transition: color 0.16s ease;
}

.realm-badge {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  text-align: right;
}

.identity-headline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.hero-name {
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 15.5px;
}

.meta-chip,
.path-chip {
  padding: 2px 8px;
  border-radius: var(--radius-pill, 999px);
  font-size: 10.5px;
  white-space: nowrap;
}

.meta-chip {
  border: 1px solid var(--line-subtle);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
}

.path-chip {
  border: 1px solid color-mix(in srgb, var(--jade) 48%, var(--line-subtle));
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 11%, transparent);

  &.path-mortal_martial {
    border-color: color-mix(in srgb, var(--gold) 50%, var(--line-subtle));
    color: var(--gold);
    background: color-mix(in srgb, var(--gold) 12%, transparent);
  }

  &.path-pure_mortal {
    border-color: color-mix(in srgb, var(--text-accent) 44%, var(--line-subtle));
    color: var(--text-accent);
    background: color-mix(in srgb, var(--text-accent) 10%, transparent);
  }
}

.identity-subline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  font-size: 11.5px;

  b {
    opacity: 0.55;
    font-weight: 400;
  }

  .anchor-text {
    color: var(--jade);
    font-weight: 500;
  }
}

/* 矢量罗盘邻途线 */
.compass-route-line {
  margin-top: 2px;
  padding: 8px 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 42px minmax(0, 1.05fr);
  align-items: center;
  gap: 6px;
  border-top: 1px solid color-mix(in srgb, var(--line-subtle) 85%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--line-subtle) 85%, transparent);
  background: color-mix(in srgb, var(--surface-inset) 46%, transparent);
  border-radius: 6px;
}

.route-origin {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.route-dot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 22%, transparent);
}

.route-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;

  small {
    color: var(--text-secondary);
    font-size: 10px;
  }

  strong {
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
    line-height: 1.3;
    word-break: break-word;
  }
}

.compass-connector {
  width: 42px;
  height: 36px;
  color: color-mix(in srgb, var(--gold) 70%, var(--line-strong));
}

.route-neighbors {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.neighbor-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-primary);
  font-size: 11px;
  line-height: 1.3;

  i {
    color: var(--jade);
    font-size: 10px;
    flex: none;
  }

  span {
    min-width: 0;
    word-break: break-word;
  }
}

/* 根基四项无截断细线栏 */
.foundation-ledger {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
}

.ledger-cell {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-left: 8px;
  border-left: 1.5px solid color-mix(in srgb, var(--gold) 32%, var(--line-subtle));

  em {
    color: var(--text-secondary);
    font-style: normal;
    font-size: 10px;
  }

  strong {
    color: var(--text-primary);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
    line-height: 1.35;
    word-break: break-word;

    &.is-accent {
      color: var(--gold);
    }
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
    line-height: 1.3;
    word-break: break-word;
  }
}

.trait-inline-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding-top: 2px;
}

.mini-trait {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 10.5px;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;

  &.is-seed {
    border: 1px solid color-mix(in srgb, var(--jade) 48%, transparent);
    background: color-mix(in srgb, var(--jade) 11%, transparent);
    color: var(--jade);
  }

  &.is-scar {
    border: 1px solid color-mix(in srgb, var(--crimson) 48%, transparent);
    background: color-mix(in srgb, var(--crimson) 11%, transparent);
    color: var(--semantic-danger, var(--crimson));
  }
}

/* 因果双行 */
.karma-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.karma-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 11.5px;
}

.karma-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  flex: none;

  i {
    color: var(--gold);
    font-size: 11px;
  }
}

.karma-value {
  min-width: 0;
  text-align: right;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: flex-end;
  gap: 6px;

  strong {
    color: var(--text-primary);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
  }
}

.wish-line {
  margin: 0;
  padding-top: 4px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.45;

  i {
    color: var(--gold);
    margin-top: 3px;
    flex: none;
  }
}

/* 红颜缘契摘要 */
.heroine-summary-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.heroine-avatar-ring {
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 50%;
  overflow: hidden;
  border: 1.5px solid color-mix(in srgb, var(--heroine-accent, var(--gold)) 72%, var(--line-strong));
  background: color-mix(in srgb, var(--heroine-accent, var(--gold)) 18%, var(--surface-inset));
  display: grid;
  place-items: center;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center top;
    display: block;
  }

  &.is-solo-ring {
    border-color: var(--line-strong);
    background: var(--surface-inset);
  }
}

.heroine-crest {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 16px;
  font-weight: 700;
}

.heroine-summary-copy {
  min-width: 0;
  flex: 1;

  p {
    margin: 2px 0 0;
    color: var(--text-secondary);
    font-size: 11px;
    line-height: 1.45;
  }
}

.heroine-title-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;

  strong {
    color: var(--jade);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 13px;
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
  }
}

/* 折叠档案与机遇签 */
.dossier-extras {
  padding-top: 10px;
  border-top: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.extra-toggle-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.extra-toggle-btn {
  flex: 1 1 130px;
  padding: 6px 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--surface-inset) 64%, transparent);
  color: var(--text-secondary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover,
  &.active {
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-subtle));
    color: var(--gold);
  }
}

.recomposed-tag {
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--jade) 18%, transparent);
  color: var(--jade);
  font-size: 10px;
}

.archive-text-box {
  margin: 0;
  padding: 10px 12px;
  max-height: 210px;
  overflow-y: auto;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--surface-inset) 82%, transparent);
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11.5px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
}

.opp-chip-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.opp-chip {
  padding: 7px 10px;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--surface-inset) 58%, transparent);
  font-size: 11.5px;
  line-height: 1.45;
}

.opp-type {
  flex: none;
  padding: 1px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--gold) 16%, transparent);
  color: var(--gold);
  font-size: 10.5px;
  font-weight: 600;
}

.opp-text {
  color: var(--text-primary);
  min-width: 0;
  word-break: break-word;
}

/* 右页：司命执笔舱 */
.mode-switch {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);

  button {
    padding: 4px 10px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill, 999px);
    background: transparent;
    color: var(--text-secondary);
    font: inherit;
    font-size: 11px;
    cursor: pointer;
    transition: all 0.16s ease;

    &.active {
      border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
      background: var(--button-active);
      color: var(--gold);
      font-weight: 600;
    }

    &:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
  }
}

.slow-flow,
.fast-flow {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cabin-action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn-secondary,
.btn-primary-soft,
.btn-mini,
.btn-abort {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font: inherit;
  cursor: pointer;
  transition: all 0.16s ease;

  &:disabled {
    opacity: 0.52;
    cursor: not-allowed;
  }
}

.btn-secondary,
.btn-primary-soft {
  flex: 1 1 140px;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--radius-sm, 8px);
  font-size: 12px;
  font-weight: 600;

  &.is-full {
    flex: 1 1 100%;
  }
}

.btn-secondary {
  border: 1px solid var(--line-strong);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
  color: var(--text-primary);

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
  }
}

.btn-primary-soft {
  border: 1px solid color-mix(in srgb, var(--gold) 62%, var(--line-strong));
  background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
  color: var(--gold);

  &:hover:not(:disabled) {
    border-color: var(--gold);
    background: var(--button-hover);
  }
}

/* 竹简三签切口 */
.bamboo-slip-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}

.bamboo-slip {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid var(--line-subtle);
  border-left: 3px solid color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-primary);
  text-align: left;
  font: inherit;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--gold) 60%, var(--line-subtle));
    transform: translateY(-1px);
  }

  &.selected {
    border-color: var(--gold);
    border-left-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
    box-shadow: 0 4px 14px color-mix(in srgb, var(--stage-shadow) 24%, transparent);
  }
}

.slip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.slip-num {
  padding: 1px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--gold) 16%, transparent);
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 10px;
  font-weight: 700;
}

.slip-omen {
  color: var(--jade);
  font-size: 10px;
  white-space: nowrap;
}

.slip-title {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  line-height: 1.35;
}

.slip-hook {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.5;
  flex: 1;
}

.slip-foot {
  padding-top: 5px;
  border-top: 1px dashed var(--line-subtle);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px;
  color: var(--text-secondary);
  font-size: 10px;
}

.bamboo-empty-hint {
  padding: 11px 13px;
  border: 1px dashed color-mix(in srgb, var(--gold) 32%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 52%, transparent);
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.55;
  display: flex;
  align-items: center;
  gap: 8px;

  i {
    color: var(--gold);
    flex: none;
  }
}

.cabin-hint {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.5;
}

.stream-banner {
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--gold) 11%, var(--surface-inset));
  color: var(--gold);
  font-size: 11.5px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.btn-abort {
  padding: 4px 10px;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 58%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--semantic-danger) 14%, transparent);
  color: var(--semantic-danger);
  font-size: 11px;
  font-weight: 600;

  &:hover {
    background: color-mix(in srgb, var(--semantic-danger) 24%, transparent);
  }
}

/* 宣纸正文编辑区 */
.paper-editor {
  display: flex;
  flex-direction: column;
  gap: 7px;

  textarea {
    box-sizing: border-box;
    width: 100%;
    min-height: 204px;
    padding: 12px 14px;
    border: 1px solid color-mix(in srgb, var(--gold) 30%, var(--line-subtle));
    border-radius: var(--radius-sm, 8px);
    background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
    color: var(--text-primary);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 13px;
    line-height: 1.8;
    resize: vertical;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;

    &:focus {
      outline: none;
      border-color: var(--gold);
      box-shadow: 0 0 0 2px var(--focus-ring);
    }
  }
}

.editor-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  label {
    color: var(--text-accent);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;

    i {
      color: var(--gold);
    }
  }
}

.editor-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.char-count {
  color: var(--text-secondary);
  font-size: 11px;
}

.btn-mini {
  padding: 3px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  color: var(--text-secondary);
  font-size: 11px;

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
  }
}

.fallback-tip {
  margin: 0;
  color: var(--semantic-warning, var(--gold));
  font-size: 11px;
  line-height: 1.45;
}

/* 底部落印区 */
.cabin-footer {
  padding-top: 6px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
}

.clear-later-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
  user-select: none;

  input {
    accent-color: var(--gold);
    cursor: pointer;
  }
}

.btn-apply-opening {
  margin-left: auto;
  min-height: 40px;
  padding: 8px 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 1px solid color-mix(in srgb, var(--gold) 76%, var(--crimson));
  border-radius: var(--radius-sm, 9px);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--crimson) 92%, #b8294b),
    color-mix(in srgb, var(--crimson) 74%, #6a1628)
  );
  color: #fff8ee;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.05em;
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--crimson) 32%, transparent),
    inset 0 1px 0 rgba(255, 236, 200, 0.32);
  cursor: pointer;
  transition: transform 0.16s ease, filter 0.16s ease, box-shadow 0.16s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.08);
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.58;
    cursor: not-allowed;
    transform: none;
  }
}

.stamp-badge {
  width: 20px;
  height: 20px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 234, 186, 0.72);
  border-radius: 3px;
  background: rgba(255, 240, 210, 0.15);
  font-size: 11px;
  line-height: 1;
}

@media (max-width: 920px) {
  .fate-dossier-stage {
    grid-template-columns: minmax(0, 1fr);
  }

  .bamboo-slip-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .ornate-sheet {
    padding: 13px 12px;
  }

  .foundation-ledger {
    grid-template-columns: minmax(0, 1fr);
  }

  .compass-route-line {
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
  }

  .compass-connector {
    display: none;
  }

  .btn-apply-opening {
    width: 100%;
    margin-left: 0;
  }
}
</style>
