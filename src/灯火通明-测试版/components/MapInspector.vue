<template>
  <aside
    v-if="hasSelection"
    class="map-inspector"
    :class="{ compact, 'is-hostile': Boolean(intelligence?.hostileAlert) }"
    aria-label="山海地志与行止决策笺"
  >
    <template v-if="compact">
      <div class="compact-top">
        <div class="compact-title-group">
          <strong class="inspector-title">{{ title }}</strong>
          <span class="rank-pill">{{ rankLabel }}</span>
          <span class="danger-pill" :style="{ '--danger-color': dangerColor }">
            {{ decision?.riskLevel ?? '低险' }} · 险{{ danger }}
          </span>
          <span v-if="intelligence?.hostileAlert" class="alert-pill is-hostile">
            <i class="fa-solid fa-triangle-exclamation"></i>缉捕预警
          </span>
        </div>
        <button type="button" class="text-link" @click="$emit('open-world')">
          <i class="fa-solid fa-scroll"></i>全卷细览
        </button>
      </div>

      <p v-if="desc" class="compact-desc">{{ desc }}</p>

      <div v-if="decision?.severeInjuryWarning || intelligence?.hostileAlert" class="warning-strip">
        <i class="fa-solid fa-shield-halved"></i>
        <span>{{ decision?.severeInjuryWarning || intelligence?.hostileReasons.join('；') }}</span>
      </div>

      <div v-if="decision && decision.actions.length" class="compact-actions">
        <button
          v-for="act in decision.actions"
          :key="act.id"
          type="button"
          class="action-btn"
          :class="[`tone-${act.emphasis}`, { recommended: act.recommended }]"
          :disabled="disabled"
          @click="triggerAction(act)"
        >
          <i :class="actionIcon(act.id)"></i>
          <span>{{ act.label }}</span>
        </button>
        <button
          v-if="decision.journeyPreset"
          type="button"
          class="action-btn tone-primary"
          :disabled="disabled"
          @click="launchJourney(decision.journeyPreset)"
        >
          <i class="fa-solid fa-compass"></i>
          <span>随心寻途</span>
        </button>
      </div>
    </template>

    <template v-else>
      <header class="inspector-head">
        <div class="head-eyebrow">
          <span class="rank-pill">{{ rankLabel }}</span>
          <span class="plane-pill">{{ planeLabel }} · {{ domainLabel }}</span>
        </div>
        <h3 class="inspector-title">{{ title }}</h3>
        <div class="head-meta">
          <span class="danger-pill" :style="{ '--danger-color': dangerColor }">
            {{ decision?.riskLevel ?? '低险' }} · 险 {{ danger }}
          </span>
          <span v-if="distanceBadge" class="distance-pill">{{ distanceBadge }}</span>
          <span v-if="intelligence?.hostileAlert" class="alert-pill is-hostile">
            <i class="fa-solid fa-triangle-exclamation"></i>敌对缉捕
          </span>
        </div>
      </header>

      <div v-if="warnings.length" class="warning-stack">
        <p v-for="(warn, idx) in warnings" :key="idx" class="warning-card">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <span>{{ warn }}</span>
        </p>
      </div>

      <section class="inspector-block">
        <h4><i class="fa-solid fa-book-open"></i>山海地志</h4>
        <p class="lore-copy">{{ desc || '此地风物尚待亲临细察。' }}</p>
        <div v-if="resources.length" class="resource-chips">
          <span v-for="res in resources" :key="res" class="resource-chip">
            <i class="fa-solid fa-gem"></i>{{ res }}
          </span>
        </div>
      </section>

      <section v-if="intelligence && (intelligence.companions.length || intelligence.factions.length)" class="inspector-block">
        <h4><i class="fa-solid fa-users"></i>人物与宗门态势</h4>
        <div v-if="intelligence.companions.length" class="presence-list">
          <button
            v-for="comp in intelligence.companions"
            :key="`${comp.kind}:${comp.name}`"
            type="button"
            class="presence-card is-companion"
            @click="$emit('open-companion', comp.name)"
          >
            <div class="presence-head">
              <strong>{{ comp.name }}</strong>
              <span class="presence-tag">{{ companionKindLabel(comp.kind) }}</span>
              <span class="presence-rel">{{ comp.relation }}</span>
            </div>
            <small>{{ comp.detail }}</small>
          </button>
        </div>
        <div v-if="intelligence.factions.length" class="presence-list">
          <div
            v-for="fac in intelligence.factions"
            :key="fac.name"
            class="presence-card is-faction"
            :class="{ hostile: fac.isHostile }"
          >
            <div class="presence-head">
              <strong>{{ fac.name }}</strong>
              <span class="align-pill" :class="`align-${fac.alignment}`">{{ fac.alignment }}</span>
              <span class="presence-rel">{{ fac.power }}</span>
            </div>
            <small v-if="fac.reputationValue !== null">
              声望 {{ fac.reputationValue }}{{ fac.reputationRelation ? ` · ${fac.reputationRelation}` : '' }}
            </small>
            <small v-else>规模：{{ fac.scale }}</small>
          </div>
        </div>
      </section>

      <section v-if="intelligence && (intelligence.tasks.length || intelligence.worldEvents.length)" class="inspector-block">
        <h4><i class="fa-solid fa-scroll"></i>关联要务与世闻</h4>
        <div class="affairs-list">
          <button
            v-for="task in intelligence.tasks"
            :key="task.id"
            type="button"
            class="affair-item is-task"
            :class="{ tracked: task.isTracked }"
            @click="$emit('open-task', task.id)"
          >
            <div class="affair-top">
              <strong>{{ task.name }}</strong>
              <span>{{ task.isTracked ? '追踪中' : task.type }}</span>
            </div>
            <small>{{ task.nextStep || task.progress || task.target }}</small>
          </button>

          <button
            v-for="ev in intelligence.worldEvents"
            :key="ev.id"
            type="button"
            class="affair-item is-event"
            @click="$emit('open-event', ev.id)"
          >
            <div class="affair-top">
              <strong>{{ ev.summary }}</strong>
              <span>{{ ev.stage }}</span>
            </div>
            <small v-if="ev.nextStep">{{ ev.nextStep }}</small>
          </button>
        </div>
      </section>

      <section v-if="decision" class="inspector-block decision-block">
        <h4><i class="fa-solid fa-compass"></i>行止与寻途</h4>

        <div v-if="decision.distanceTier === 'local_chain' && decision.shortestPath.length > 1" class="route-chain">
          <span class="chain-label">最短路径</span>
          <div class="chain-steps">
            <template v-for="(step, idx) in decision.shortestPath" :key="`${idx}:${step}`">
              <span class="chain-node">{{ step }}</span>
              <i v-if="idx < decision.shortestPath.length - 1" class="fa-solid fa-arrow-right"></i>
            </template>
          </div>
        </div>

        <div v-if="decision.distanceTier === 'cross_region'" class="travel-notes">
          <p class="travel-scale">
            <i class="fa-solid fa-hourglass-half"></i>
            <span>{{ decision.realmTravelScale }}</span>
          </p>
          <p v-if="decision.transitArrayNote" class="travel-array">
            <i class="fa-solid fa-dharmachakra"></i>
            <span>{{ decision.transitArrayNote }}</span>
          </p>
          <p v-if="decision.officialCheckWarning" class="travel-check">
            <i class="fa-solid fa-user-secret"></i>
            <span>{{ decision.officialCheckWarning }}</span>
          </p>
          <p v-if="decision.planeEntryHint" class="travel-plane-hint">
            <i class="fa-solid fa-door-open"></i>
            <span>{{ decision.planeEntryHint }}</span>
          </p>
        </div>

        <p v-if="decision.distanceTier === 'current'" class="current-here-note">
          <i class="fa-solid fa-location-crosshairs"></i>此刻正身处此地，可点选周边节点或切换山海总图筹谋去向。
        </p>

        <div v-if="decision.journeyPreset || decision.actions.length || canSwitchTargetPlane" class="action-stack">
          <button
            v-if="decision.journeyPreset"
            type="button"
            class="action-btn tone-journey"
            :disabled="disabled"
            @click="launchJourney(decision.journeyPreset)"
          >
            <i class="fa-solid fa-compass"></i>
            <span>以此地开启随心寻途</span>
          </button>

          <button
            v-for="act in decision.actions"
            :key="act.id"
            type="button"
            class="action-btn"
            :class="[`tone-${act.emphasis}`, { recommended: act.recommended }]"
            :disabled="disabled"
            @click="triggerAction(act)"
          >
            <i :class="actionIcon(act.id)"></i>
            <span>{{ act.label }}</span>
            <em v-if="act.recommended" class="rec-tag">推荐</em>
          </button>

          <button
            v-if="canSwitchTargetPlane && targetPoi?.targetPlane"
            type="button"
            class="action-btn tone-secondary"
            @click="$emit('switch-plane', targetPoi.targetPlane)"
          >
            <i class="fa-solid fa-layer-group"></i>
            <span>切入【{{ COSMOS_PLANE_LABELS[targetPoi.targetPlane] }}】堪舆卷</span>
          </button>
        </div>
      </section>
    </template>
  </aside>

  <aside v-else-if="!compact" class="map-inspector is-empty" aria-label="山海地志与行止决策笺">
    <div class="empty-copy">
      <i class="fa-solid fa-compass"></i>
      <strong>点选画卷任意地标</strong>
      <p>可察看山海地志、红颜故人态势、宗门声望预警与《九野通衢》行止推演。</p>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { COSMOS_PLANE_LABELS, type CosmosPlane } from '../../灯火阑珊/map-system';
import type { LocalDioramaNode } from '../map/local-diorama';
import type {
  MapCompanionPresence,
  MapJourneyPresetPayload,
  MapNodeIntelligence,
  TravelActionOption,
  TravelDecision,
} from '../map/map-intelligence';
import type { WorldPoi } from '../map/world-geography';
import { getDangerColor } from '../schema';

const props = withDefaults(
  defineProps<{
    localNode?: LocalDioramaNode | null;
    worldPoi?: WorldPoi | null;
    intelligence?: MapNodeIntelligence | null;
    decision?: TravelDecision | null;
    compact?: boolean;
    disabled?: boolean;
  }>(),
  {
    localNode: null,
    worldPoi: null,
    intelligence: null,
    decision: null,
    compact: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  (event: 'perform-action', payload: { title: string; prompt: string }): void;
  (event: 'open-journey-preset', preset: MapJourneyPresetPayload): void;
  (event: 'open-task', taskId: string): void;
  (event: 'open-event', eventId: string): void;
  (event: 'open-companion', companionName: string): void;
  (event: 'switch-plane', plane: CosmosPlane): void;
  (event: 'open-world'): void;
}>();

const targetPoi = computed(() => props.worldPoi ?? null);
const hasSelection = computed(() => Boolean(props.localNode || props.worldPoi));
const title = computed(() => props.localNode?.name ?? props.worldPoi?.name ?? '');
const desc = computed(() => props.localNode?.desc ?? props.worldPoi?.desc ?? '');
const domainLabel = computed(() => props.localNode?.domain ?? props.worldPoi?.domain ?? '神州');
const danger = computed(() => props.decision?.danger ?? props.localNode?.danger ?? props.worldPoi?.danger ?? 15);
const dangerColor = computed(() => getDangerColor(danger.value));
const planeLabel = computed(() => {
  const plane: CosmosPlane = props.decision?.targetPlane ?? props.worldPoi?.plane ?? 'surface';
  return COSMOS_PLANE_LABELS[plane];
});
const rankLabel = computed(() => {
  if (props.worldPoi) return props.worldPoi.rankLabel;
  if (props.localNode?.isCurrent) return '此刻所在';
  if (props.localNode?.hop === 'distant') return '同域远景';
  return props.localNode?.category || '局域落点';
});
const resources = computed(() => props.localNode?.resources ?? props.worldPoi?.resources ?? []);
const distanceBadge = computed(() => {
  const tier = props.decision?.distanceTier;
  if (tier === 'current') return '此刻所在';
  if (tier === 'hop1') return '直达通路 · 1跳';
  if (tier === 'local_chain') {
    const hops = Math.max(2, (props.decision?.shortestPath.length ?? 3) - 1);
    return `局域中转 · ${hops}跳`;
  }
  if (tier === 'cross_region') return '跨洲远途';
  return '';
});
const warnings = computed(() => props.decision?.riskWarnings ?? []);
const canSwitchTargetPlane = computed(
  () => Boolean(props.worldPoi?.targetPlane && props.worldPoi.targetPlane !== props.worldPoi.plane),
);

const companionKindLabel = (kind: MapCompanionPresence['kind']): string => {
  if (kind === 'present') return '此刻同在';
  if (kind === 'stationed') return '驻守于此';
  if (kind === 'promise') return '故人有约';
  return '常驻道场';
};

const actionIcon = (id: TravelActionOption['id']): string => {
  if (id === 'walk') return 'fa-solid fa-person-walking';
  if (id === 'stealth') return 'fa-solid fa-user-ninja';
  if (id === 'scout') return 'fa-solid fa-eye';
  if (id === 'route_chain') return 'fa-solid fa-route';
  return 'fa-solid fa-comments';
};

const triggerAction = (act: TravelActionOption) => {
  if (props.disabled) return;
  emit('perform-action', { title: act.title, prompt: act.prompt });
};

const launchJourney = (preset: MapJourneyPresetPayload) => {
  if (props.disabled) return;
  emit('open-journey-preset', preset);
};
</script>

<style scoped lang="scss">
.map-inspector {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 10px);
  background: var(--choice-surface, var(--surface-inset));
  color: var(--text-primary);
  overflow-wrap: anywhere;

  &.is-hostile {
    border-color: color-mix(in srgb, var(--semantic-danger) 48%, var(--line-subtle));
  }

  &.compact {
    padding: 10px 12px;
    gap: 8px;
    background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
  }

  &.is-empty {
    justify-content: center;
    align-items: center;
    min-height: 220px;
    text-align: center;
  }
}

.empty-copy {
  display: grid;
  gap: 6px;
  max-width: 240px;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;

  i {
    font-size: 22px;
    color: var(--gold);
    opacity: 0.72;
  }
  strong {
    color: var(--text-accent);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 14px;
  }
  p {
    margin: 0;
  }
}

.inspector-head {
  display: grid;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line-subtle);
}

.head-eyebrow,
.head-meta,
.compact-top,
.compact-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.compact-top {
  justify-content: space-between;
}

.inspector-title {
  margin: 0;
  color: var(--text-accent);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 16px;
  line-height: 1.35;
}

.compact .inspector-title {
  font-size: 14px;
}

.rank-pill,
.plane-pill,
.danger-pill,
.distance-pill,
.alert-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-pill, 999px);
  font-size: 11px;
  line-height: 1.45;
  white-space: nowrap;
}

.rank-pill {
  border: 1px solid color-mix(in srgb, var(--gold) 36%, transparent);
  background: color-mix(in srgb, var(--gold) 10%, transparent);
  color: var(--gold);
}

.plane-pill,
.distance-pill {
  border: 1px solid var(--line-subtle);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
}

.danger-pill {
  border: 1px solid color-mix(in srgb, var(--danger-color) 46%, transparent);
  background: color-mix(in srgb, var(--danger-color) 11%, transparent);
  color: var(--danger-color);
  font-weight: 600;
}

.alert-pill.is-hostile {
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 55%, transparent);
  background: color-mix(in srgb, var(--semantic-danger) 15%, transparent);
  color: var(--semantic-danger);
  font-weight: 600;
}

.warning-stack {
  display: grid;
  gap: 6px;
}

.warning-card,
.warning-strip {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 7px 9px;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 42%, transparent);
  border-radius: var(--radius-sm, 6px);
  background: color-mix(in srgb, var(--semantic-danger) 10%, transparent);
  color: color-mix(in srgb, var(--semantic-danger) 82%, var(--text-primary));
  font-size: 11px;
  line-height: 1.55;

  i {
    margin-top: 2px;
    flex: none;
    color: var(--semantic-danger);
  }
}

.inspector-block {
  display: grid;
  gap: 8px;

  h4 {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--gold);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
  }
}

.lore-copy,
.compact-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.72;
}

.resource-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.resource-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--jade) 30%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--jade) 8%, transparent);
  color: color-mix(in srgb, var(--jade) 75%, var(--text-primary));
  font-size: 11px;

  i {
    font-size: 9px;
    color: var(--jade);
  }
}

.presence-list,
.affairs-list {
  display: grid;
  gap: 6px;
}

.presence-card,
.affair-item {
  width: 100%;
  box-sizing: border-box;
  display: grid;
  gap: 3px;
  padding: 7px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: color-mix(in srgb, var(--bg-primary) 55%, transparent);
  color: var(--text-primary);
  text-align: left;
  font-size: 12px;

  small {
    color: var(--text-secondary);
    font-size: 11px;
    line-height: 1.5;
  }
}

button.presence-card,
button.affair-item {
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;

  &:hover {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 7%, transparent);
  }
}

.presence-card.is-faction.hostile {
  border-color: color-mix(in srgb, var(--semantic-danger) 50%, var(--line-subtle));
  background: color-mix(in srgb, var(--semantic-danger) 8%, transparent);
}

.affair-item.tracked {
  border-left: 2px solid var(--gold);
}

.presence-head,
.affair-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  strong {
    color: var(--text-accent);
    font-size: 12px;
  }
}

.affair-top span,
.presence-rel {
  margin-left: auto;
  color: var(--text-secondary);
  font-size: 11px;
}

.presence-tag {
  padding: 1px 6px;
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--semantic-relation) 14%, transparent);
  color: var(--semantic-relation);
  font-size: 10px;
}

.align-pill {
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 600;

  &.align-正 {
    background: color-mix(in srgb, var(--jade) 16%, transparent);
    color: var(--jade);
  }
  &.align-魔 {
    background: color-mix(in srgb, var(--semantic-danger) 16%, transparent);
    color: var(--semantic-danger);
  }
  &.align-中 {
    background: color-mix(in srgb, var(--gold) 15%, transparent);
    color: var(--gold);
  }
}

.route-chain {
  display: grid;
  gap: 5px;
  padding: 7px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
}

.chain-label {
  color: var(--gold);
  font-size: 11px;
}

.chain-steps {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--text-primary);

  i {
    font-size: 9px;
    color: var(--gold);
  }
}

.chain-node {
  padding: 1px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--gold) 10%, transparent);
}

.travel-notes {
  display: grid;
  gap: 6px;

  p {
    margin: 0;
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 6px 8px;
    border-radius: var(--radius-sm, 6px);
    background: color-mix(in srgb, var(--bg-primary) 50%, transparent);
    color: var(--text-secondary);
    font-size: 11px;
    line-height: 1.6;

    i {
      margin-top: 2px;
      flex: none;
      color: var(--gold);
    }
  }

  .travel-check {
    border: 1px solid color-mix(in srgb, var(--semantic-warning) 38%, transparent);
    color: color-mix(in srgb, var(--semantic-warning) 78%, var(--text-primary));
  }

  .travel-plane-hint {
    border: 1px solid color-mix(in srgb, var(--jade) 34%, transparent);
    color: color-mix(in srgb, var(--jade) 74%, var(--text-primary));
  }
}

.current-here-note {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--jade);
  font-size: 11px;
  line-height: 1.6;
}

.action-stack {
  display: grid;
  gap: 7px;
}

.compact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: var(--button-bg, var(--bg-primary));
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;

  &:hover:not(:disabled) {
    border-color: var(--gold);
    background: var(--button-hover, color-mix(in srgb, var(--gold) 10%, transparent));
  }

  &:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }

  &.tone-primary,
  &.tone-journey {
    border-color: color-mix(in srgb, var(--gold) 52%, transparent);
    background: color-mix(in srgb, var(--gold) 15%, var(--button-bg, transparent));
    color: var(--text-accent);
    font-weight: 600;
  }

  &.tone-journey {
    border-color: color-mix(in srgb, var(--jade) 56%, transparent);
    background: color-mix(in srgb, var(--jade) 16%, var(--button-bg, transparent));
    color: var(--jade);
  }

  &.tone-stealth.recommended {
    border-color: color-mix(in srgb, var(--semantic-warning) 54%, transparent);
    background: color-mix(in srgb, var(--semantic-warning) 14%, var(--button-bg, transparent));
    color: var(--text-accent);
    font-weight: 600;
  }
}

.rec-tag {
  font-style: normal;
  padding: 0 5px;
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 20%, transparent);
  color: var(--gold);
  font-size: 10px;
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 6px;
  border: 0;
  background: transparent;
  color: var(--gold);
  font-size: 11px;
  cursor: pointer;

  &:hover {
    color: var(--text-accent);
  }
}
</style>
