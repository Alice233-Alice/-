<template>
  <div class="preset-panel panel">
    <header class="preset-shell-header">
      <div class="shell-tabs" role="tablist" aria-label="入世命册与玉简微调">
        <button
          type="button"
          role="tab"
          class="shell-tab-btn"
          :aria-selected="activeTab === 'creator'"
          :class="{ active: activeTab === 'creator' }"
          @click="activeTab = 'creator'"
        >
          <i class="fa-solid fa-scroll"></i>
          <span>山海入世卷</span>
        </button>
        <button
          type="button"
          role="tab"
          class="shell-tab-btn"
          :aria-selected="activeTab === 'expert'"
          :class="{ active: activeTab === 'expert' }"
          @click="activeTab = 'expert'"
        >
          <i class="fa-solid fa-sliders"></i>
          <span>细目微调 · 玉简存取</span>
        </button>
      </div>

      <span v-if="!isOpeningFloor && activeTab === 'creator'" class="floor-notice">
        <i class="fa-solid fa-circle-info"></i>
        当前已进入后续楼层，落印仍只会更新第 0 层开局一
      </span>
    </header>

    <div class="preset-shell-body">
      <OpeningCreatorWorkbench v-if="activeTab === 'creator'" @applied="emit('applied')" />
      <PresetExpertForm v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { usePseudoLayerStore } from '../store';
import OpeningCreatorWorkbench from './OpeningCreatorWorkbench.vue';
import PresetExpertForm from './PresetExpertForm.vue';

export type PresetPanelTab = 'creator' | 'expert';

const props = defineProps<{
  requestedTab?: PresetPanelTab;
  tabRequestNonce?: number;
}>();

const emit = defineEmits<{
  (event: 'applied'): void;
}>();

const pseudo = usePseudoLayerStore();

const readLastFloorId = (): number => {
  try {
    const id = getLastMessageId();
    return typeof id === 'number' && Number.isFinite(id) ? id : -1;
  } catch {
    return -1;
  }
};

const readCurrentFloorId = (): number => {
  try {
    const id = getCurrentMessageId();
    return typeof id === 'number' && Number.isFinite(id) ? id : -1;
  } catch {
    return -1;
  }
};

const isOpeningFloor = computed(() => {
  if (pseudo.isDetachedMode) {
    return readLastFloorId() === 0 && readCurrentFloorId() === 0;
  }
  if (pseudo.view.latestMessageId >= 0) {
    return pseudo.view.latestMessageId === 0;
  }
  return readLastFloorId() === 0;
});

const resolveInitialTab = (): PresetPanelTab => {
  if (props.requestedTab) return props.requestedTab;
  return isOpeningFloor.value ? 'creator' : 'expert';
};

const activeTab = ref<PresetPanelTab>(resolveInitialTab());

watch(
  () => [props.requestedTab, props.tabRequestNonce] as const,
  ([requested]) => {
    if (requested) {
      activeTab.value = requested;
    }
  },
);
</script>

<style lang="scss" scoped>
.preset-panel {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.preset-shell-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.shell-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
}

.shell-tab-btn {
  min-height: 34px;
  padding: 0 15px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: transparent;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  i {
    color: var(--gold-soft);
    font-size: 12px;
  }

  &:hover {
    color: var(--text-primary);
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 54%, var(--line-subtle));
    color: var(--gold);
    background: var(--button-active);
    box-shadow: 0 2px 10px color-mix(in srgb, var(--stage-shadow) 24%, transparent);

    i {
      color: var(--gold);
    }
  }
}

.floor-notice {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border: 1px solid color-mix(in srgb, var(--gold) 38%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  font-size: 11.5px;

  i {
    color: var(--gold);
  }
}

.preset-shell-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

@media screen and (max-width: 640px) {
  .shell-tabs {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-radius: var(--radius-sm, 8px);
  }

  .shell-tab-btn {
    justify-content: center;
    padding: 0 10px;
    border-radius: 6px;
    font-size: 12px;
  }
}
</style>
