<template>
  <aside class="fate-dossier-pane">
    <!-- 上半部：宋版古籍《本尊入世命牒》 -->
    <section class="dossier-book">
      <header class="dossier-header">
        <span class="dossier-seal" aria-hidden="true">命</span>
        <div class="dossier-title-copy">
          <h3>本尊入世命牒</h3>
          <p>{{ clockLine }}</p>
        </div>
        <span class="danger-tag" :style="{ '--tag-color': dangerColor }">
          险度 {{ hero.行踪.危险度 }}
        </span>
      </header>

      <!-- 身份与境界摘要 -->
      <div class="dossier-identity-card">
        <div class="identity-top">
          <strong class="hero-name">{{ hero.身份.姓名 }}</strong>
          <span class="age-pill">骨龄 {{ hero.已活岁月 }} 岁</span>
          <span class="path-pill" :class="`path-${draft.pathCategory}`">{{ pathLabel }}</span>
        </div>
        <div class="identity-sub">
          <span>{{ hero.身份.宗门 }}</span>
          <b aria-hidden="true">·</b>
          <span>{{ hero.身份.出身 }}</span>
        </div>
        <div class="realm-strip">
          <div class="realm-primary">
            <span class="realm-kicker">{{ realmKicker }}</span>
            <strong>{{ realmHeadline }}</strong>
          </div>
          <div class="realm-meta-grid">
            <span><em>灵根</em>{{ hero.灵根 }}</span>
            <span><em>体质</em>{{ hero.体质 }}</span>
            <span><em>功法</em>{{ hero.功法 }}</span>
            <span><em>兵器</em>{{ hero.本命兵器 }}</span>
          </div>
        </div>
      </div>

      <!-- 局部舆图三节点拓扑 -->
      <div class="dossier-block">
        <div class="block-head">
          <span><i class="fa-solid fa-compass"></i> 局部舆图拓扑</span>
          <small class="anchor-chip">锚点：{{ anchorLabel }}</small>
        </div>
        <div class="atlas-topology">
          <div class="topo-node is-main">
            <span class="topo-role">主舞台</span>
            <strong>{{ hero.行踪.当前区域 }}</strong>
            <small>{{ hero.行踪.所属层级 }}</small>
          </div>
          <span class="topo-link" aria-hidden="true"><i class="fa-solid fa-arrows-left-right"></i></span>
          <div class="topo-neighbors">
            <div v-for="(neighbor, idx) in neighborNodes" :key="`${neighbor}-${idx}`" class="topo-node is-neighbor">
              <span class="topo-role">邻点{{ idx + 1 }}</span>
              <strong>{{ neighbor }}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- 山海风眼、半盲盒因果物、红颜缘契 -->
      <div class="dossier-cards-stack">
        <div class="dossier-mini-card">
          <div class="mini-head">
            <span><i class="fa-solid fa-wind"></i> 山海风眼</span>
            <small v-if="synthesized.resolvedStormEye">
              {{ synthesized.resolvedStormEye.stage }} · {{ synthesized.resolvedStormEye.impact }}
            </small>
          </div>
          <template v-if="synthesized.resolvedStormEye">
            <strong>{{ synthesized.resolvedStormEye.name }}</strong>
            <p>{{ synthesized.resolvedStormEye.summary }}</p>
          </template>
          <p v-else class="is-muted">风平浪静，暂未卷入山海大势。</p>
        </div>

        <div class="dossier-mini-card">
          <div class="mini-head">
            <span><i class="fa-solid fa-box-archive"></i> 随身因果物</span>
            <small v-if="synthesized.resolvedRelic">{{ synthesized.resolvedRelic.rank }}</small>
          </div>
          <template v-if="synthesized.resolvedRelic">
            <strong>{{ synthesized.resolvedRelic.name }}</strong>
            <p>{{ synthesized.resolvedRelic.appearance }}</p>
            <p class="anomaly-line">异象触感：{{ synthesized.resolvedRelic.anomaly }}</p>
          </template>
          <p v-else class="is-muted">空袖入世，行囊轻简无奇物牵连。</p>
        </div>

        <div class="dossier-mini-card heroine-mini">
          <div class="mini-head">
            <span><i class="fa-solid fa-feather-pointed"></i> 红颜缘契</span>
            <small v-if="heroineCompanion">{{ heroineCompanion.关系 }}</small>
          </div>
          <div v-if="synthesized.resolvedHeroine" class="heroine-row">
            <img
              v-if="heroinePortraitUrl"
              class="heroine-thumb"
              :src="heroinePortraitUrl"
              :alt="synthesized.resolvedHeroine.name"
            />
            <div class="heroine-copy">
              <strong>
                {{ synthesized.resolvedHeroine.name }}
                <small>{{ synthesized.resolvedHeroine.title }}</small>
              </strong>
              <p>{{ heroineCutSummary }}</p>
            </div>
          </div>
          <p v-else class="is-muted">独行入世，此番暂未与故人同行。</p>
        </div>
      </div>

      <!-- 命籍档案折叠预览 -->
      <div class="dossier-block archive-preview-block">
        <button
          type="button"
          class="archive-toggle-btn"
          :aria-expanded="archiveExpanded"
          @click="archiveExpanded = !archiveExpanded"
        >
          <span><i class="fa-solid fa-book-journal-whills"></i> 本尊._档案 预览</span>
          <i class="fa-solid" :class="archiveExpanded ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
        </button>
        <pre v-if="archiveExpanded" class="archive-text-box">{{ synthesized.archiveText }}</pre>
      </div>

      <!-- 初始可参与机遇签 -->
      <div class="dossier-block">
        <div class="block-head">
          <span><i class="fa-solid fa-signs-post"></i> 初始机遇签（{{ previewOpportunities.length }}）</span>
          <small v-if="composedOutput">司命已重撰</small>
        </div>
        <div class="opp-chip-list">
          <div v-for="(opp, idx) in previewOpportunities" :key="`${opp.行动}-${idx}`" class="opp-chip">
            <span class="opp-type">{{ opp.类型 }}</span>
            <span class="opp-text">{{ opp.标题 ? `${opp.标题}：${opp.行动}` : opp.行动 }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 下半部：AI 司命开篇舱 -->
    <section class="director-cabin">
      <header class="cabin-header">
        <div class="cabin-title">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
          <h4>AI 司命开篇舱</h4>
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
            司命慢推 · 三签择一
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="directorMode === 'fast'"
            :class="{ active: directorMode === 'fast' }"
            :disabled="isGenerating"
            @click="directorMode = 'fast'"
          >
            司命快推 · 一气呵成
          </button>
        </div>
      </header>

      <!-- 慢模式：三签择一 -->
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

        <div v-if="pitchCards.length > 0" class="pitch-card-list">
          <button
            v-for="card in pitchCards"
            :key="card.id"
            type="button"
            class="pitch-card"
            :class="{ selected: card.id === selectedPitchId }"
            :disabled="isGenerating"
            @click="selectedPitchId = card.id"
          >
            <div class="pitch-head">
              <strong>{{ card.title }}</strong>
              <span class="pitch-omen">{{ card.omenTag }}</span>
            </div>
            <p class="pitch-hook">{{ card.hook }}</p>
            <div class="pitch-foot">
              <span>调性：{{ card.tone }}</span>
              <span>{{ card.focusHint }}</span>
            </div>
          </button>
        </div>
        <p v-else class="cabin-hint">点击上方“摇三签切口”，先择定开篇切入视角，再由司命铺陈千字正文。</p>
      </div>

      <!-- 快模式：一气呵成 -->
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

      <!-- 手动编辑与润色正文区 -->
      <div class="narrative-editor">
        <div class="editor-head">
          <label for="opening-narrative-input">开篇正文（可手写或润色）</label>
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
          rows="8"
          :readonly="isGenerating"
          placeholder="可由上方司命生成，亦可直接亲笔撰写开篇场景；留空落印时将自动套用古风序引模板。"
        ></textarea>
        <p v-if="composedOutput?.usedFallback" class="fallback-tip">
          当前运行环境未连入实时模型，已自动采用本地古风推演成篇，可继续手动润色后落印。
        </p>
      </div>

      <!-- 主落印按钮 -->
      <footer class="cabin-footer">
        <button
          type="button"
          class="btn-apply-opening"
          :disabled="isGenerating || isApplying"
          @click="handleApplyOpening"
        >
          <i class="fa-solid" :class="isApplying ? 'fa-circle-notch fa-spin' : 'fa-stamp'"></i>
          <span>{{ isApplying ? '正在落印写入开局一……' : '落印入世 · 写入开局一' }}</span>
        </button>
      </footer>
    </section>
  </aside>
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
  rollOpeningPitches,
  type AiDirectorMode,
  type ComposedOpeningOutput,
  type OpeningDraft,
  type OpeningPitchCard,
  type SynthesizedOpeningResult,
} from '../opening-creator';
import { getDangerColor } from '../schema';
import { useDataStore } from '../store';

const props = defineProps<{
  draft: OpeningDraft;
  synthesized: SynthesizedOpeningResult;
}>();

const emit = defineEmits<{
  (event: 'applied'): void;
}>();

const store = useDataStore();

const archiveExpanded = ref(false);
const directorMode = ref<AiDirectorMode>('slow');
const pitchCards = ref<OpeningPitchCard[]>([]);
const selectedPitchId = ref('');
const narrativeText = ref('');
const composedOutput = ref<ComposedOpeningOutput | null>(null);
const rollingPitches = ref(false);
const composingNarrative = ref(false);
const isApplying = ref(false);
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

const anchorLabel = computed(() => {
  const mapAnchors = props.synthesized.statData.$地图锚点 ?? {};
  return mapAnchors[hero.value.行踪.当前区域] || props.synthesized.resolvedBirthplace.domain;
});
const neighborNodes = computed(() => hero.value.行踪.可用通道.slice(0, 2));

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
  const parts = [cut ? `${cut.label}（${cut.relation}）` : '', mood ? `神态：${mood}` : ''].filter(Boolean);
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
.fate-dossier-pane {
  box-sizing: border-box;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dossier-book,
.director-cabin {
  box-sizing: border-box;
  min-width: 0;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--paper-border, var(--line-strong));
  border-radius: var(--radius-md, 12px);
  background: var(--paper-surface, var(--surface-raised));
  box-shadow:
    var(--card-shadow, 0 10px 26px rgba(0, 0, 0, 0.18)),
    inset 0 1px 0 var(--paper-highlight, transparent);
}

.dossier-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--line-subtle);
}

.dossier-seal {
  width: 30px;
  height: 30px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--crimson) 72%, var(--gold));
  border-radius: 4px;
  background: color-mix(in srgb, var(--crimson) 84%, #6f1a1a);
  color: #fff8ee;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 15px;
  font-weight: 700;
}

.dossier-title-copy {
  flex: 1;
  min-width: 0;

  h3 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 16px;
    line-height: 1.25;
  }

  p {
    margin: 2px 0 0;
    color: var(--text-secondary);
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.danger-tag {
  flex: none;
  padding: 3px 8px;
  border: 1px solid color-mix(in srgb, var(--tag-color) 52%, transparent);
  border-radius: var(--radius-pill, 999px);
  color: var(--tag-color);
  background: color-mix(in srgb, var(--tag-color) 11%, transparent);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.dossier-identity-card {
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
}

.identity-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.hero-name {
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 15px;
}

.age-pill,
.path-pill {
  padding: 2px 7px;
  border-radius: var(--radius-pill, 999px);
  font-size: 10.5px;
  white-space: nowrap;
}

.age-pill {
  border: 1px solid var(--line-subtle);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-raised) 70%, transparent);
}

.path-pill {
  border: 1px solid color-mix(in srgb, var(--jade) 45%, var(--line-subtle));
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 12%, transparent);

  &.path-mortal_martial {
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-subtle));
    color: var(--gold);
    background: color-mix(in srgb, var(--gold) 12%, transparent);
  }
  &.path-pure_mortal {
    border-color: color-mix(in srgb, var(--text-accent) 42%, var(--line-subtle));
    color: var(--text-accent);
    background: color-mix(in srgb, var(--text-accent) 10%, transparent);
  }
}

.identity-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  font-size: 11.5px;

  b {
    font-weight: 400;
    opacity: 0.6;
  }
}

.realm-strip {
  padding-top: 7px;
  border-top: 1px solid var(--line-subtle);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.realm-primary {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;

  .realm-kicker {
    color: var(--text-secondary);
    font-size: 10.5px;
  }

  strong {
    color: var(--gold);
    font-size: 13px;
    text-align: right;
  }
}

.realm-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px 8px;
  font-size: 11px;
  color: var(--text-primary);

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  em {
    margin-right: 4px;
    color: var(--text-secondary);
    font-style: normal;
  }
}

.dossier-block {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--text-accent);

  i {
    margin-right: 4px;
    color: var(--gold);
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
  }
}

.anchor-chip {
  padding: 1px 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
}

.atlas-topology {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.topo-link {
  color: var(--gold-soft);
  font-size: 12px;
}

.topo-neighbors {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.topo-node {
  min-width: 0;
  padding: 7px 9px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);

  &.is-main {
    border-color: color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
    background: color-mix(in srgb, var(--gold) 10%, var(--surface-inset));
  }

  .topo-role {
    color: var(--text-secondary);
    font-size: 9.5px;
  }

  strong {
    color: var(--text-primary);
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: var(--jade);
    font-size: 10px;
  }
}

.dossier-cards-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dossier-mini-card {
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 66%, transparent);

  .mini-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    color: var(--text-accent);

    i {
      margin-right: 4px;
      color: var(--gold);
    }

    small {
      color: var(--jade);
      font-size: 10px;
    }
  }

  strong {
    color: var(--text-primary);
    font-size: 12.5px;

    small {
      margin-left: 5px;
      color: var(--text-secondary);
      font-weight: 400;
      font-size: 10.5px;
    }
  }

  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 11.5px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .anomaly-line {
    color: var(--gold-soft);
  }

  .is-muted {
    font-style: italic;
    opacity: 0.85;
  }
}

.heroine-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.heroine-thumb {
  width: 44px;
  height: 54px;
  flex: none;
  object-fit: cover;
  object-position: top center;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
}

.heroine-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.archive-toggle-btn {
  width: 100%;
  padding: 7px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;

  i:first-child {
    margin-right: 5px;
    color: var(--gold);
  }

  &:hover {
    border-color: var(--line-strong);
    background: var(--button-hover);
  }
}

.archive-text-box {
  margin: 0;
  padding: 10px 11px;
  max-height: 190px;
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 84%, transparent);
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11.5px;
  line-height: 1.65;
}

.opp-chip-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.opp-chip {
  padding: 6px 9px;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--choice-surface) 78%, transparent);
  font-size: 11.5px;
  line-height: 1.45;
}

.opp-type {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--radius-pill, 999px);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 14%, transparent);
  font-size: 10px;
  font-weight: 600;
}

.opp-text {
  min-width: 0;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.cabin-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cabin-title {
  display: flex;
  align-items: center;
  gap: 7px;

  i {
    color: var(--gold);
  }

  h4 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 15px;
  }
}

.mode-switch {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);

  button {
    padding: 6px 8px;
    border: 1px solid transparent;
    border-radius: 6px;
    color: var(--text-secondary);
    background: transparent;
    font: inherit;
    font-size: 11.5px;
    cursor: pointer;
    transition: all 0.16s ease;

    &.active {
      border-color: color-mix(in srgb, var(--gold) 48%, var(--line-subtle));
      color: var(--gold);
      background: var(--button-active);
      font-weight: 600;
    }

    &:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
  }
}

.cabin-action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn-secondary,
.btn-primary-soft,
.btn-mini,
.btn-abort,
.btn-apply-opening {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: var(--radius-sm, 8px);
  font: inherit;
  cursor: pointer;
  transition: all 0.16s ease;

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.btn-secondary,
.btn-primary-soft {
  flex: 1 1 130px;
  min-height: 34px;
  padding: 0 11px;
  font-size: 12px;
  font-weight: 600;
}

.btn-secondary {
  border: 1px solid var(--line-strong);
  color: var(--text-accent);
  background: var(--button-bg);

  &:hover:not(:disabled) {
    color: var(--gold);
    background: var(--button-hover);
  }
}

.btn-primary-soft {
  border: 1px solid color-mix(in srgb, var(--jade) 52%, var(--line-strong));
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, var(--surface-inset));

  &.is-full {
    flex: 1 1 100%;
  }

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--jade) 22%, var(--surface-inset));
  }
}

.pitch-card-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 8px;
}

.pitch-card {
  width: 100%;
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  text-align: left;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  color: var(--text-primary);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  font: inherit;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover:not(:disabled) {
    border-color: var(--line-strong);
    background: var(--button-hover);
  }

  &.selected {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 12%, var(--surface-inset));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 36%, transparent);
  }
}

.pitch-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  strong {
    color: var(--gold);
    font-size: 12.5px;
  }
}

.pitch-omen {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--radius-pill, 999px);
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, transparent);
  font-size: 10px;
}

.pitch-hook {
  margin: 0;
  color: var(--text-primary);
  font-size: 11.5px;
  line-height: 1.55;
}

.pitch-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 10.5px;
}

.cabin-hint {
  margin: 7px 0 0;
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.5;
}

.stream-banner {
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border: 1px solid color-mix(in srgb, var(--jade) 48%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--jade) 10%, var(--surface-inset));
  color: var(--jade);
  font-size: 11.5px;
}

.btn-abort {
  flex: none;
  padding: 4px 9px;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 54%, var(--line-subtle));
  color: var(--semantic-danger);
  background: color-mix(in srgb, var(--semantic-danger) 12%, transparent);
  font-size: 11px;

  &:hover {
    background: color-mix(in srgb, var(--semantic-danger) 22%, transparent);
  }
}

.narrative-editor {
  display: flex;
  flex-direction: column;
  gap: 6px;

  textarea {
    box-sizing: border-box;
    width: 100%;
    min-height: 168px;
    padding: 10px 11px;
    resize: vertical;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 8px);
    background: color-mix(in srgb, var(--surface-inset) 86%, transparent);
    color: var(--text-primary);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 12.5px;
    line-height: 1.75;

    &:focus {
      outline: none;
      border-color: var(--gold);
    }
  }
}

.editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;

  label {
    color: var(--text-accent);
    font-size: 11.5px;
    font-weight: 600;
  }
}

.editor-tools {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.char-count {
  color: var(--text-secondary);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}

.btn-mini {
  padding: 3px 8px;
  border: 1px solid var(--line-subtle);
  color: var(--text-accent);
  background: var(--surface-inset);
  font-size: 10.5px;

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
  }
}

.fallback-tip {
  margin: 0;
  color: var(--semantic-warning);
  font-size: 11px;
  line-height: 1.45;
}

.cabin-footer {
  padding-top: 2px;
}

.btn-apply-opening {
  width: 100%;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 70%, var(--crimson));
  color: #fff8ee;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--crimson) 78%, var(--gold)),
    color-mix(in srgb, var(--gold) 58%, var(--crimson))
  );
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
  box-shadow: 0 6px 18px color-mix(in srgb, var(--stage-shadow) 42%, transparent);

  &:hover:not(:disabled) {
    filter: brightness(1.07);
    transform: translateY(-1px);
  }
}
</style>
