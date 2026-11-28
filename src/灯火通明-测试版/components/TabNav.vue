<template>
  <div class="tab-nav-shell">
    <button
      v-show="canScrollLeft"
      type="button"
      class="tab-scroll-control is-left"
      title="向左浏览功能"
      aria-label="向左浏览功能"
      @click="scrollTabs(-1)"
    >
      <i class="fa-solid fa-chevron-left"></i>
    </button>
    <div ref="navRef" class="tab-nav" @scroll.passive="updateScrollState">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :data-tab-id="tab.id"
        :class="['tab-btn', { active: activeTab === tab.id }]"
        :title="tab.label"
        :aria-label="tab.label"
        @click="$emit('update:activeTab', tab.id)"
      >
        <i :class="tab.icon"></i>
        <span class="tab-label">{{ tab.label }}</span>
        <span
          v-if="tab.badge"
          class="tab-badge"
          :aria-label="`${tab.badge} 项待览`"
        >
          {{ tab.badge > 99 ? '99+' : tab.badge }}
        </span>
      </button>
    </div>
    <button
      v-show="canScrollRight"
      type="button"
      class="tab-scroll-control is-right"
      title="向右浏览更多功能"
      aria-label="向右浏览更多功能"
      @click="scrollTabs(1)"
    >
      <i class="fa-solid fa-chevron-right"></i>
    </button>
  </div>
</template>

<script setup lang="ts">
interface Tab {
  id: string;
  label: string;
  icon: string;
  badge?: number;
}

interface Props {
  tabs: Tab[];
  activeTab: string;
}

const props = defineProps<Props>();

defineEmits<{
  (e: 'update:activeTab', value: string): void;
}>();

const navRef = ref<HTMLElement>();
const canScrollLeft = ref(false);
const canScrollRight = ref(false);
let resizeObserver: ResizeObserver | undefined;

const updateScrollState = () => {
  const nav = navRef.value;
  if (!nav) return;
  canScrollLeft.value = nav.scrollLeft > 2;
  canScrollRight.value = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2;
};

const scrollTabs = (direction: -1 | 1) => {
  const nav = navRef.value;
  if (!nav) return;
  nav.scrollBy({ left: direction * Math.max(104, nav.clientWidth * 0.62), behavior: 'smooth' });
};

const revealActiveTab = (behavior: ScrollBehavior = 'smooth') => {
  const nav = navRef.value;
  const activeButton = [...(nav?.querySelectorAll<HTMLElement>('.tab-btn') ?? [])].find(
    button => button.dataset.tabId === props.activeTab,
  );
  if (!nav || !activeButton) return;

  const navRect = nav.getBoundingClientRect();
  const buttonRect = activeButton.getBoundingClientRect();
  const buttonCenter = buttonRect.left - navRect.left + nav.scrollLeft + buttonRect.width / 2;
  const maxScrollLeft = Math.max(0, nav.scrollWidth - nav.clientWidth);
  const targetScrollLeft = Math.min(maxScrollLeft, Math.max(0, buttonCenter - nav.clientWidth / 2));

  // Firefox 会把 scrollIntoView 传播到 iframe 外层，靠右页签会因此横向推动酒馆页面。
  nav.scrollTo({ left: targetScrollLeft, behavior });
  window.setTimeout(updateScrollState, behavior === 'smooth' ? 260 : 0);
};

watch(
  () => props.activeTab,
  () => nextTick(() => revealActiveTab()),
);
watch(() => props.tabs.length, () => nextTick(updateScrollState));

onMounted(() => {
  nextTick(() => {
    revealActiveTab('auto');
    if (navRef.value) {
      resizeObserver = new ResizeObserver(updateScrollState);
      resizeObserver.observe(navRef.value);
    }
  });
});

onUnmounted(() => resizeObserver?.disconnect());
</script>

<style lang="scss" scoped>
.tab-nav-shell {
  position: relative;
  flex-shrink: 0;
  min-width: 0;
}

.tab-badge {
  display: inline-grid;
  min-width: 16px;
  height: 16px;
  place-items: center;
  padding: 0 4px;
  border: 1px solid color-mix(in srgb, var(--gold) 42%, transparent);
  border-radius: 999px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--tab-bg));
  font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  font-weight: 650;
  line-height: 1;
}

.tab-nav {
  position: relative;
  display: flex;
  padding: 5px 10px 4px;
  gap: 4px;
  background: var(--tab-bg);
  border-top: 1px solid var(--line-subtle);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
  touch-action: pan-x pinch-zoom;

  &::-webkit-scrollbar {
    display: none;
  }

  .tab-btn {
    position: relative;
    flex: 1;
    min-width: 58px;
    min-height: 35px;
    padding: 5px 10px 6px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-sm, 8px);
    color: var(--text-secondary);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition:
      background 0.18s ease,
      color 0.18s ease,
      border-color 0.18s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;

    &:hover {
      background: var(--button-bg);
      color: var(--text-accent);
    }

    &.active {
      background: var(--tab-active);
      border-color: color-mix(in srgb, var(--gold) 24%, transparent);
      color: var(--gold);
      font-weight: 600;

      &::after {
        content: '';
        position: absolute;
        right: 26%;
        bottom: 2px;
        left: 26%;
        height: 2px;
        border-radius: 999px;
        background: linear-gradient(90deg, transparent, var(--gold) 18% 82%, transparent);
      }
    }
  }
}

.tab-scroll-control {
  display: none;
  flex: 0 0 28px;
  place-items: center;
  padding: 0;
  border: 0;
  color: var(--gold);
  background: color-mix(in srgb, var(--surface-raised) 88%, var(--tab-bg));
  cursor: pointer;

  &.is-left { border-right: 1px solid var(--line-subtle); }
  &.is-right { border-left: 1px solid var(--line-subtle); }
}

// 窄容器适配：滚动箭头作为 flex 兄弟排布在滚动口两侧，不遮挡页签图标
@container bright-stage (max-width: 520px) {
  .tab-nav-shell {
    display: flex;
    align-items: stretch;
    background: var(--tab-bg);
    border-top: 1px solid var(--line-subtle);
  }

  .tab-scroll-control { display: grid; }

  .tab-nav {
    flex: 1 1 auto;
    min-width: 0;
    padding: 4px 6px;
    gap: 3px;
    border-top: 0;
    background: transparent;
    justify-content: flex-start;
    scroll-snap-type: x proximity;

    .tab-btn {
      flex: 0 0 auto;
      min-width: 52px;
      padding: 5px 8px;
      font-size: 11px;
      gap: 4px;
      scroll-snap-align: start;

      i { font-size: 12px; }
    }
  }
}

@container bright-stage (max-width: 360px) {
  .tab-scroll-control { flex-basis: 26px; font-size: 11px; }

  .tab-nav {
    padding: 4px;
    gap: 2px;

    .tab-btn {
      min-width: 42px;
      padding: 5px 6px;
      font-size: 10px;

      .tab-label { display: none; }
      i { font-size: 14px; }
    }
  }
}
</style>
