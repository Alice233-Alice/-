<template>
  <Transition name="shell-fade">
    <div
      v-if="store.visible"
      ref="rootEl"
      class="greeting-hub-scrim"
      :data-theme="store.themeId"
      :class="{
        'light-theme': store.currentTheme.mode === 'light',
        'reduce-motion': store.reduceMotion,
      }"
      :style="store.themeStyleVars"
      tabindex="-1"
      @click.self="handleScrimClick"
      @keydown="handleKeydown"
    >
      <section class="greeting-hub-shell" role="dialog" aria-modal="true" aria-labelledby="greeting-hub-title">
        <div class="hub-art-backdrop"></div>
        <div class="hub-frame-overlay"></div>

        <!-- 顶栏 -->
        <header class="hub-topbar">
          <div class="brand-cluster">
            <span class="brand-seal"><i class="fa-solid fa-book-bookmark"></i></span>
            <div class="brand-copy">
              <div class="brand-title-line">
                <h1 id="greeting-hub-title">红颜画卷 · 开场白选定</h1>
                <span
                  class="floor-state-pill"
                  :class="store.runtime.laterMessageCount > 0 ? 'is-midchat' : 'is-zero'"
                >
                  <i
                    class="fa-solid"
                    :class="store.runtime.laterMessageCount > 0 ? 'fa-code-branch' : 'fa-bolt'"
                  ></i>
                  {{
                    store.runtime.laterMessageCount > 0
                      ? `已推演 ${store.runtime.laterMessageCount} 层 · 切换需重置`
                      : '第 0 层 · 随时无损互跳'
                  }}
                </span>
              </div>
              <p class="brand-subtitle">
                <span>{{ store.catalog.heroines.length }} 位红颜 · {{ store.catalog.selectableOpenings.length }} 个开局</span>
                <template v-if="store.currentOpening">
                  <b>·</b>
                  <span class="current-indicator">当前：{{ store.currentOpening.shortTitle }}</span>
                </template>
              </p>
            </div>
          </div>

          <div class="topbar-controls">
            <div class="mode-segmented" role="tablist" aria-label="浏览视图切换">
              <button
                type="button"
                role="tab"
                :aria-selected="store.viewMode === 'heroine'"
                :class="{ active: store.viewMode === 'heroine' }"
                @click="store.viewMode = 'heroine'"
              >
                <i class="fa-solid fa-scroll"></i>
                <span>红颜画卷</span>
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="store.viewMode === 'all'"
                :class="{ active: store.viewMode === 'all' }"
                @click="store.viewMode = 'all'"
              >
                <i class="fa-solid fa-compass"></i>
                <span>全部开局</span>
                <small>{{ store.catalog.selectableOpenings.length }}</small>
              </button>
            </div>

            <button
              v-if="store.currentOpening"
              type="button"
              class="utility-btn"
              title="定位到当前所在开局"
              @click="store.locateCurrentOpening()"
            >
              <i class="fa-solid fa-location-crosshairs"></i>
              <span class="hide-compact">定位当前</span>
            </button>

            <button
              type="button"
              class="utility-btn icon-only"
              title="重新读取角色卡与世界书数据"
              aria-label="刷新索引"
              :disabled="store.loading"
              @click="store.refreshCatalog(true)"
            >
              <i class="fa-solid fa-rotate" :class="{ 'fa-spin': store.loading }"></i>
            </button>

            <button
              type="button"
              class="utility-btn close-btn icon-only"
              title="关闭（Esc）"
              aria-label="关闭"
              @click="store.close()"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </header>

        <!-- 加载态 -->
        <div v-if="store.loading && store.catalog.openings.length === 0" class="hub-loading">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>正在展卷读取红颜玉历与序章设定…</span>
        </div>

        <!-- 空态 -->
        <div v-else-if="store.catalog.openings.length === 0" class="hub-empty">
          <i class="fa-regular fa-bookmark"></i>
          <strong>当前角色没有可读取的额外开场白</strong>
          <span>请先打开包含多开局设定的角色卡聊天</span>
        </div>

        <!-- 视图一：红颜画卷模式 -->
        <div v-else-if="store.viewMode === 'heroine'" class="heroine-mode-body">
          <!-- 左侧红颜与特殊入口名册 -->
          <aside
            ref="rosterRailEl"
            class="heroine-roster-rail"
            aria-label="红颜与特殊序章名册"
            @wheel="handleRosterWheel"
          >
            <div v-if="store.catalog.customOpenings.length || store.catalog.guideOpening" class="roster-special-group">
              <button
                v-if="store.catalog.customOpenings.length"
                type="button"
                class="roster-item special-item"
                :class="{
                  active: store.selectedRoster === '__custom__',
                  current: store.currentOpening?.kind === 'custom',
                }"
                @click="store.selectRoster('__custom__')"
              >
                <span class="roster-emblem"><i class="fa-solid fa-pen-fancy"></i></span>
                <span class="roster-meta">
                  <strong>自由定制开局</strong>
                  <small>自定命格与出身</small>
                </span>
                <span v-if="store.currentOpening?.kind === 'custom'" class="current-dot" title="当前所在">当前</span>
              </button>

              <button
                v-if="store.catalog.guideOpening"
                type="button"
                class="roster-item special-item"
                :class="{
                  active: store.selectedRoster === '__guide__',
                  current: store.currentOpening?.kind === 'guide',
                }"
                @click="store.selectRoster('__guide__')"
              >
                <span class="roster-emblem"><i class="fa-solid fa-list-check"></i></span>
                <span class="roster-meta">
                  <strong>导览索引页</strong>
                  <small>序章总目与须知</small>
                </span>
                <span v-if="store.currentOpening?.kind === 'guide'" class="current-dot" title="当前所在">当前</span>
              </button>
            </div>

            <div class="roster-section-label">红颜名录 · {{ store.catalog.heroines.length }}</div>

            <div ref="rosterListEl" class="roster-heroine-list" role="listbox" aria-label="红颜列表">
              <button
                v-for="heroine in store.catalog.heroines"
                :key="heroine.name"
                type="button"
                role="option"
                :aria-selected="store.activeHeroine?.name === heroine.name"
                class="roster-item"
                :class="{
                  active: store.activeHeroine?.name === heroine.name && store.selectedRoster !== '__custom__' && store.selectedRoster !== '__guide__',
                  current: store.currentOpening?.heroineName === heroine.name,
                }"
                @click="store.selectRoster(heroine.name)"
              >
                <span class="roster-avatar">
                  <img v-if="heroine.frontImages[0]" :src="heroine.frontImages[0]" :alt="heroine.name" loading="lazy" />
                  <span v-else>{{ heroine.name.slice(0, 1) }}</span>
                </span>
                <span class="roster-meta">
                  <strong>{{ heroine.name }}</strong>
                  <small>{{ heroine.tags[0] || heroine.realm }}</small>
                </span>
                <span class="roster-badges">
                  <b v-if="store.currentOpening?.heroineName === heroine.name" class="current-dot">当前</b>
                  <em class="count-pill">{{ heroine.openings.length }}局</em>
                </span>
              </button>
            </div>
          </aside>

          <!-- 自定义开局专页 -->
          <div v-if="store.selectedRoster === '__custom__'" class="special-showcase-pane">
            <div class="special-banner-card special-custom-banner">
              <div class="special-banner-icon"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
              <div class="special-banner-copy">
                <h2>自定命格 · 山海入世命册</h2>
                <p>
                  点开下方按钮，即刻切入开局一并唤醒舞台内的山海入世命册：六域四界任选落点、三十宗门与五域凡俗列国任择出身，可摇签试命，亦可令司命直笔成篇，或手定境界灵根、凡武路数与初逢红颜。
                </p>
                <div class="custom-creator-cta-row">
                  <button
                    type="button"
                    class="custom-creator-cta-btn"
                    :disabled="store.switchingIndex !== null"
                    @click="store.enterCustomCreator(store.catalog.customOpenings[0])"
                  >
                    <i
                      class="fa-solid"
                      :class="store.switchingIndex !== null ? 'fa-circle-notch fa-spin' : 'fa-scroll'"
                    ></i>
                    <span>展卷定命 · 开启山海入世命册</span>
                  </button>
                  <span class="custom-creator-cta-hint">
                    {{
                      store.runtime.laterMessageCount > 0
                        ? `当前已推演 ${store.runtime.laterMessageCount} 层，展卷前会先请确认重置`
                        : '第 0 层无损切换，自动唤起命册浮层'
                    }}
                  </span>
                </div>
              </div>
            </div>
            <div class="openings-stack">
              <OpeningCard
                v-for="item in store.catalog.customOpenings"
                :key="item.index"
                :opening="item"
                :is-current="store.runtime.currentIndex === item.index"
                :is-busy="store.switchingIndex === item.index"
                :disabled="store.switchingIndex !== null"
                :later-count="store.runtime.laterMessageCount"
                @preview="store.previewOpening = $event"
                @select="store.enterCustomCreator($event)"
              />
            </div>
          </div>

          <!-- 索引导览页专页 -->
          <div v-else-if="store.selectedRoster === '__guide__' && store.catalog.guideOpening" class="special-showcase-pane">
            <div class="special-banner-card">
              <div class="special-banner-icon"><i class="fa-solid fa-book-open-reader"></i></div>
              <div>
                <h2>角色卡导览索引页</h2>
                <p>{{ store.catalog.guideNote || '此页为新建聊天时的默认引导页，汇总世界书文风提示与各序章梗概。你可以随时从这里跳往任意开局，也可切回此页重看须知。' }}</p>
              </div>
            </div>
            <OpeningCard
              :opening="store.catalog.guideOpening"
              :is-current="store.runtime.currentIndex === store.catalog.guideOpening.index"
              :is-busy="store.switchingIndex === store.catalog.guideOpening.index"
              :disabled="store.switchingIndex !== null"
              :later-count="store.runtime.laterMessageCount"
              @preview="store.previewOpening = $event"
              @select="store.requestSwitchOpening($event)"
            />
          </div>

          <!-- 红颜画卷双栏（中：立绘与玉历；右：专属开局列表） -->
          <div v-else-if="store.activeHeroine" class="heroine-detail-workspace">
            <PortraitStage :heroine="store.activeHeroine" />

            <section class="heroine-openings-column" :aria-label="`${store.activeHeroine.name}相关开局`">
              <header class="column-head">
                <div>
                  <h2>{{ store.activeHeroine.name }} · 专属序章</h2>
                  <small>
                    {{
                      store.activeHeroine.openings.length > 0
                        ? `共收录 ${store.activeHeroine.openings.length} 段初逢因缘，点击即可切换开局或展卷试读`
                        : '暂无独立单人序章，可从其他开局步入山海后与她结缘'
                    }}
                  </small>
                </div>
                <button type="button" class="link-all-btn" @click="store.viewMode = 'all'">
                  <span>总览全部开局</span>
                  <i class="fa-solid fa-arrow-right"></i>
                </button>
              </header>

              <div v-if="store.activeHeroine.openings.length > 0" class="openings-stack">
                <OpeningCard
                  v-for="item in store.activeHeroine.openings"
                  :key="item.index"
                  :opening="item"
                  :is-current="store.runtime.currentIndex === item.index"
                  :is-busy="store.switchingIndex === item.index"
                  :disabled="store.switchingIndex !== null"
                  :later-count="store.runtime.laterMessageCount"
                  @preview="store.previewOpening = $event"
                  @select="store.requestSwitchOpening($event)"
                />
              </div>

              <div v-else class="no-exclusive-opening">
                <i class="fa-solid fa-moon"></i>
                <p>此红颜暂未设立专属起始开局，在任意仙途开局中游历相应地域即可与她相逢。</p>
              </div>
            </section>
          </div>
        </div>

        <!-- 视图二：全部开局总览模式 -->
        <div v-else class="all-mode-body">
          <div class="all-filter-toolbar">
            <label class="search-box">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input
                v-model.trim="store.searchQuery"
                type="search"
                placeholder="搜索红颜、开局副标题、起始地域、灵根命格或 #序号…"
              />
              <button
                v-if="store.searchQuery"
                type="button"
                class="clear-search"
                title="清空搜索"
                @click="store.searchQuery = ''"
              >
                <i class="fa-solid fa-circle-xmark"></i>
              </button>
              <span class="result-count">{{ filteredAllOpenings.length }}/{{ allDisplayPool.length }}</span>
            </label>

            <div
              ref="filterStripEl"
              class="heroine-filter-chips"
              role="group"
              aria-label="按红颜筛选开局"
              @wheel="handleFilterWheel"
            >
              <button
                type="button"
                class="filter-chip"
                :class="{ active: store.allFilterHeroine === 'all' }"
                @click="store.allFilterHeroine = 'all'"
              >
                全部 <span>{{ allDisplayPool.length }}</span>
              </button>
              <button
                v-if="store.catalog.customOpenings.length"
                type="button"
                class="filter-chip"
                :class="{ active: store.allFilterHeroine === '__custom__' }"
                @click="store.allFilterHeroine = '__custom__'"
              >
                <i class="fa-solid fa-pen-fancy"></i> 自定义
              </button>
              <button
                v-for="heroine in heroinesWithOpenings"
                :key="heroine.name"
                type="button"
                class="filter-chip"
                :class="{ active: store.allFilterHeroine === heroine.name }"
                @click="store.allFilterHeroine = heroine.name"
              >
                <img v-if="heroine.frontImages[0]" :src="heroine.frontImages[0]" alt="" />
                {{ heroine.name }}
                <span>{{ heroine.openings.length }}</span>
              </button>
            </div>
          </div>

          <div v-if="filteredAllOpenings.length > 0" class="all-openings-grid">
            <article
              v-for="item in filteredAllOpenings"
              :key="item.index"
              class="compact-opening-card"
              :class="{
                'is-current': store.runtime.currentIndex === item.index,
                'is-busy': store.switchingIndex === item.index,
              }"
            >
              <div
                class="compact-thumb"
                :title="item.heroineName ? `查看 ${item.heroineName} 画卷与玉历` : item.shortTitle"
                @click="item.heroineName ? store.inspectHeroineFromAllView(item.heroineName) : (store.previewOpening = item)"
              >
                <img
                  v-if="store.getHeroineThumbnail(item.heroineName)"
                  :src="store.getHeroineThumbnail(item.heroineName)"
                  :alt="item.heroineName || item.shortTitle"
                  loading="lazy"
                />
                <div v-else class="thumb-emblem">
                  <i :class="item.kind === 'custom' ? 'fa-solid fa-pen-fancy' : 'fa-solid fa-compass'"></i>
                </div>
                <span class="thumb-index">#{{ item.index }}</span>
              </div>

              <div class="compact-content">
                <div class="compact-top-meta">
                  <span class="opening-tag">{{ item.openingLabel }}</span>
                  <button
                    v-if="item.heroineName"
                    type="button"
                    class="heroine-jump-tag"
                    title="查看该红颜立绘与人物档案"
                    @click="store.inspectHeroineFromAllView(item.heroineName)"
                  >
                    {{ item.heroineName }} <i class="fa-solid fa-angle-right"></i>
                  </button>
                  <span v-else class="heroine-jump-tag is-static">自由定制</span>
                  <span v-if="store.runtime.currentIndex === item.index" class="mini-current">当前</span>
                </div>

                <h3 class="compact-title">{{ item.subtitle || item.title }}</h3>
                <p class="compact-summary">{{ item.summary || item.preview }}</p>

                <div v-if="item.protagonist" class="compact-fate-line">
                  <span>{{ item.protagonist.realmLabel }}</span>
                  <template v-if="item.protagonist.spiritRoot && item.protagonist.spiritRoot !== '待定'">
                    <b>·</b><span :title="item.protagonist.spiritRoot">{{ item.protagonist.shortSpiritRoot }}</span>
                  </template>
                  <template v-if="item.protagonist.location">
                    <b>·</b><span>{{ item.protagonist.location }}</span>
                  </template>
                </div>

                <div class="compact-actions">
                  <button type="button" class="mini-btn" @click="store.previewOpening = item">
                    <i class="fa-solid fa-book-open"></i> 读序章
                  </button>
                  <button
                    type="button"
                    class="mini-btn primary"
                    :class="{ current: store.runtime.currentIndex === item.index && item.kind !== 'custom' }"
                    :disabled="store.switchingIndex !== null"
                    @click="item.kind === 'custom' ? store.enterCustomCreator(item) : store.requestSwitchOpening(item)"
                  >
                    <i
                      class="fa-solid"
                      :class="
                        store.switchingIndex === item.index
                          ? 'fa-circle-notch fa-spin'
                          : item.kind === 'custom'
                            ? 'fa-scroll'
                            : store.runtime.currentIndex === item.index
                              ? 'fa-check'
                              : 'fa-play'
                      "
                    ></i>
                    {{
                      item.kind === 'custom'
                        ? '展卷定命'
                        : store.runtime.currentIndex === item.index && store.runtime.laterMessageCount === 0
                          ? '当前'
                          : '选定'
                    }}
                  </button>
                </div>
              </div>
            </article>
          </div>

          <div v-else class="hub-empty">
            <i class="fa-solid fa-magnifying-glass"></i>
            <strong>没有找到匹配的开局序章</strong>
            <span>可以尝试更换关键词或清除筛选条件</span>
            <button
              type="button"
              class="utility-btn"
              @click="
                store.searchQuery = '';
                store.allFilterHeroine = 'all';
              "
            >
              重置筛选
            </button>
          </div>
        </div>

        <!-- 完整序章阅读弹窗 -->
        <OpeningReaderModal
          :opening="store.previewOpening"
          :all-openings="store.catalog.openings"
          :current-index="store.runtime.currentIndex"
          :busy="store.switchingIndex !== null"
          @close="store.previewOpening = null"
          @navigate="store.previewOpening = $event"
          @select="store.requestSwitchOpening($event)"
        />

        <!-- 全屏立绘鉴赏灯箱 -->
        <PortraitLightbox />

        <!-- 中途切换开局二次确认弹窗 -->
        <Transition name="reader-fade">
          <div
            v-if="store.pendingConfirmOpening"
            class="confirm-backdrop"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-switch-title"
            @click.self="store.cancelMidChatSwitch()"
          >
            <section class="confirm-dialog">
              <span class="confirm-icon"><i class="fa-solid fa-triangle-exclamation"></i></span>
              <div class="confirm-copy">
                <h3 id="confirm-switch-title">清空后续楼层并切换开局？</h3>
                <p>
                  当前对话已推进 <strong>{{ store.runtime.laterMessageCount }}</strong> 层后续剧情（第 1 至第
                  {{ store.runtime.lastMessageId }} 层）。切换至「<strong>{{ store.pendingConfirmOpening.shortTitle }}</strong>」将移除后续对话楼层，并将状态栏重置为新开局初始设定。
                </p>
              </div>
              <div class="confirm-actions">
                <button
                  type="button"
                  class="utility-btn"
                  :disabled="store.switchingIndex !== null"
                  @click="store.cancelMidChatSwitch()"
                >
                  取消并保留当前进度
                </button>
                <button
                  type="button"
                  class="danger-confirm-btn"
                  :disabled="store.switchingIndex !== null"
                  @click="store.confirmMidChatSwitch()"
                >
                  <i
                    class="fa-solid"
                    :class="store.switchingIndex !== null ? 'fa-circle-notch fa-spin' : 'fa-wand-magic-sparkles'"
                  ></i>
                  {{ store.switchingIndex !== null ? '正在重置并切换…' : '确认清空并切换开局' }}
                </button>
              </div>
            </section>
          </div>
        </Transition>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import OpeningCard from './components/OpeningCard.vue';
import OpeningReaderModal from './components/OpeningReaderModal.vue';
import PortraitLightbox from './components/PortraitLightbox.vue';
import PortraitStage from './components/PortraitStage.vue';
import { useGreetingIndexStore } from './store';

const store = useGreetingIndexStore();
const rootEl = ref<HTMLElement | null>(null);
const rosterRailEl = ref<HTMLElement | null>(null);
const rosterListEl = ref<HTMLElement | null>(null);
const filterStripEl = ref<HTMLElement | null>(null);

const handleRosterWheel = (event: WheelEvent) => {
  const el = rosterRailEl.value;
  if (!el || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const view = el.ownerDocument.defaultView;
  if (view?.getComputedStyle(el).flexDirection !== 'row' || el.scrollWidth <= el.clientWidth) return;
  event.preventDefault();
  el.scrollLeft += event.deltaY;
};

const handleFilterWheel = (event: WheelEvent) => {
  const el = filterStripEl.value;
  if (!el || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  event.preventDefault();
  el.scrollLeft += event.deltaY;
};

const heroinesWithOpenings = computed(() => store.catalog.heroines.filter(h => h.openings.length > 0));
const allDisplayPool = computed(() => store.catalog.selectableOpenings);

const filteredAllOpenings = computed(() => {
  let list = allDisplayPool.value;
  if (store.allFilterHeroine === '__custom__') {
    list = list.filter(item => item.kind === 'custom');
  } else if (store.allFilterHeroine !== 'all') {
    list = list.filter(item => item.heroineName === store.allFilterHeroine);
  }

  const q = store.searchQuery.toLocaleLowerCase();
  if (!q) return list;
  if (/^#?\d+$/.test(q)) {
    const targetNum = Number(q.replace('#', ''));
    return list.filter(item => item.index === targetNum);
  }
  return list.filter(item => item.searchText.toLocaleLowerCase().includes(q));
});

const handleScrimClick = () => {
  if (store.lightboxOpen || store.previewOpening || store.pendingConfirmOpening) return;
  store.close();
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    event.stopPropagation();
    if (store.lightboxOpen) {
      store.lightboxOpen = false;
      return;
    }
    if (store.pendingConfirmOpening) {
      store.cancelMidChatSwitch();
      return;
    }
    if (store.previewOpening) {
      store.previewOpening = null;
      return;
    }
    store.close();
    return;
  }
  if (store.lightboxOpen) {
    if (event.key === 'ArrowLeft') store.stepPortrait(-1);
    if (event.key === 'ArrowRight') store.stepPortrait(1);
  }
};

watch(
  () => store.visible,
  visible => {
    if (visible) {
      nextTick(() => {
        rootEl.value?.focus();
        (rosterRailEl.value ?? rosterListEl.value)
          ?.querySelector<HTMLElement>('.roster-item.active')
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
    }
  },
  { immediate: true },
);

watch(
  () => [store.selectedRoster, store.viewMode],
  () => {
    nextTick(() => {
      (rosterRailEl.value ?? rosterListEl.value)
        ?.querySelector<HTMLElement>('.roster-item.active')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  },
);
</script>

<style lang="scss" scoped>
.greeting-hub-scrim {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  padding: clamp(8px, 2vw, 22px);
  display: grid;
  place-items: center;
  outline: 0;
  background: rgba(3, 8, 14, 0.76);
  backdrop-filter: blur(8px);
  font-family: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', serif;
  box-sizing: border-box;
}

.greeting-hub-shell {
  position: relative;
  width: min(1320px, 100%);
  height: min(880px, 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-lg, 14px);
  color: var(--text-primary);
  background: var(--bg-primary);
  box-shadow:
    0 28px 90px rgba(0, 0, 0, 0.62),
    inset 0 1px 0 color-mix(in srgb, var(--text-primary) 8%, transparent);

  :deep(*::-webkit-scrollbar) {
    width: 5px;
    height: 5px;
  }
  :deep(*::-webkit-scrollbar-track) {
    background: transparent;
  }
  :deep(*::-webkit-scrollbar-thumb) {
    background: color-mix(in srgb, var(--line-strong) 72%, transparent);
    border-radius: 999px;
  }
  :deep(*::-webkit-scrollbar-thumb:hover) {
    background: color-mix(in srgb, var(--gold) 62%, var(--line-strong));
  }
}

.hub-art-backdrop {
  position: absolute;
  inset: 0;
  background-image: var(--theme-art);
  background-position: center;
  background-size: cover;
  opacity: 0.16;
  pointer-events: none;
}

.hub-frame-overlay {
  position: absolute;
  inset: 0;
  background: var(--stage-material);
  opacity: 0.5;
  pointer-events: none;
}

.hub-topbar {
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  min-height: 62px;
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 14px;
  border-bottom: 1px solid var(--line-subtle);
  background: var(--header-bg);
}

.brand-cluster {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 11px;
}

.brand-seal {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
  border-radius: 10px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--surface-inset));
  font-size: 15px;
}

.brand-copy {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.brand-title-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;

  h1 {
    margin: 0;
    color: var(--text-accent);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.04em;
  }
}

.floor-state-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;

  &.is-zero {
    border: 1px solid color-mix(in srgb, var(--jade) 42%, transparent);
    color: var(--jade);
    background: color-mix(in srgb, var(--jade) 12%, var(--surface-inset));
  }
  &.is-midchat {
    border: 1px solid color-mix(in srgb, var(--semantic-warning, #e6a23c) 45%, transparent);
    color: var(--semantic-warning, #e6a23c);
    background: color-mix(in srgb, var(--semantic-warning, #e6a23c) 12%, var(--surface-inset));
  }
}

.brand-subtitle {
  margin: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11.5px;

  .current-indicator {
    color: var(--jade);
    font-weight: 600;
  }
}

.topbar-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mode-segmented {
  display: inline-flex;
  padding: 3px;
  gap: 3px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: var(--surface-inset);

  button {
    min-height: 31px;
    padding: 0 11px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    border: 1px solid transparent;
    border-radius: 6px;
    color: var(--text-secondary);
    background: transparent;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.14s ease;

    small {
      padding: 0 5px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--gold) 15%, transparent);
      color: var(--gold);
      font-size: 10px;
    }
    &.active {
      border-color: color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
      color: var(--gold);
      background: var(--button-active);
    }
  }
}

.utility-btn {
  min-height: 34px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  color: var(--text-secondary);
  background: var(--surface-inset);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover:not(:disabled) {
    border-color: var(--line-strong);
    color: var(--gold);
    background: var(--button-hover);
  }
  &.icon-only {
    width: 34px;
    padding: 0;
  }
}

.hub-loading,
.hub-empty {
  position: relative;
  z-index: 2;
  flex: 1;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--text-secondary);
  text-align: center;

  > i {
    color: var(--gold);
    font-size: 28px;
  }
  strong {
    color: var(--text-accent);
    font-size: 15px;
  }
}

/* 红颜画卷主布局 */
.heroine-mode-body {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  overflow: hidden;
}

.heroine-roster-rail {
  flex-shrink: 0;
  min-height: 0;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-right: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  overflow-y: auto;
}

.roster-special-group {
  display: grid;
  gap: 5px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line-subtle);
}

.roster-section-label {
  padding: 2px 6px;
  color: var(--text-secondary);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.roster-heroine-list {
  display: grid;
  gap: 5px;
}

.roster-item {
  width: 100%;
  padding: 7px 9px;
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm, 9px);
  color: var(--text-primary);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover {
    border-color: var(--line-subtle);
    background: var(--button-hover);
  }
  &.active {
    border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
    background: var(--button-active);
  }
  &.current:not(.active) {
    border-color: color-mix(in srgb, var(--jade) 42%, var(--line-subtle));
    background: color-mix(in srgb, var(--jade) 7%, transparent);
  }
}

.roster-avatar,
.roster-emblem {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--surface);
  color: var(--gold);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 16%;
  }
}

.roster-meta {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 2px;

  strong {
    overflow: hidden;
    color: var(--text-accent);
    font-size: 13px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    overflow: hidden;
    color: var(--text-secondary);
    font-size: 10.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.roster-badges {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.current-dot {
  flex-shrink: 0;
  white-space: nowrap;
  padding: 1px 5px;
  border-radius: 999px;
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 15%, transparent);
  font-size: 9.5px;
  font-weight: 700;
}

.count-pill {
  font-style: normal;
  color: var(--text-secondary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.heroine-detail-workspace {
  min-height: 0;
  padding: 14px 16px;
  display: grid;
  grid-template-columns: minmax(308px, 366px) minmax(0, 1fr);
  gap: 16px;
  overflow: hidden;
}

.heroine-openings-column,
.special-showcase-pane {
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.special-showcase-pane {
  padding: 18px 22px;
}

.special-banner-card {
  flex-shrink: 0;
  padding: 16px 18px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-md, 12px);
  background: color-mix(in srgb, var(--surface) 92%, transparent);

  .special-banner-icon {
    width: 42px;
    height: 42px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 10px;
    color: var(--gold);
    background: color-mix(in srgb, var(--gold) 12%, var(--surface-inset));
    font-size: 18px;
  }
  h2 {
    margin: 0 0 6px;
    color: var(--text-accent);
    font-size: 16px;
  }
  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 12.5px;
    line-height: 1.7;
  }
}

.special-custom-banner {
  border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--gold) 11%, var(--surface)),
    color-mix(in srgb, var(--surface-inset) 86%, var(--surface))
  );
}

.special-banner-copy {
  min-width: 0;
  display: grid;
  gap: 8px;
}

.custom-creator-cta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding-top: 4px;
}

.custom-creator-cta-btn {
  min-height: 40px;
  padding: 0 18px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 68%, var(--line-strong));
  border-radius: 999px;
  color: var(--text-accent);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--gold) 26%, var(--button-active)),
    color-mix(in srgb, var(--jade) 14%, var(--button-active))
  );
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
  box-shadow: 0 8px 22px color-mix(in srgb, var(--stage-shadow) 42%, transparent);
  transition: transform 0.15s ease, filter 0.15s ease, border-color 0.15s ease;

  i {
    color: var(--gold);
  }

  &:hover:not(:disabled) {
    border-color: var(--gold);
    filter: brightness(1.07);
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.58;
    cursor: wait;
  }
}

.custom-creator-cta-hint {
  color: var(--text-secondary);
  font-size: 11.5px;
}

.column-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line-subtle);

  > div {
    min-width: 0;
  }
  h2 {
    margin: 0;
    color: var(--text-accent);
    font-size: 16px;
  }
  small {
    color: var(--text-secondary);
    font-size: 11.5px;
  }
}

.link-all-btn {
  flex-shrink: 0;
  white-space: nowrap;
  padding: 6px 11px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line-subtle);
  border-radius: 999px;
  color: var(--gold);
  background: var(--surface-inset);
  font-size: 11.5px;
  cursor: pointer;

  &:hover {
    border-color: var(--line-strong);
    background: var(--button-hover);
  }
}

.openings-stack {
  display: grid;
  gap: 12px;
}

.no-exclusive-opening {
  padding: 36px 20px;
  display: grid;
  place-items: center;
  gap: 8px;
  border: 1px dashed var(--line-subtle);
  border-radius: var(--radius-md, 12px);
  color: var(--text-secondary);
  text-align: center;

  i {
    color: var(--gold);
    font-size: 22px;
  }
}

/* 全部开局总览模式 */
.all-mode-body {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.all-filter-toolbar {
  flex-shrink: 0;
  padding: 12px 16px 10px;
  display: grid;
  gap: 9px;
  border-bottom: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--surface) 84%, transparent);
}

.search-box {
  min-height: 38px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: var(--surface-inset);
  color: var(--text-secondary);

  &:focus-within {
    border-color: color-mix(in srgb, var(--gold) 55%, var(--line-strong));
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
    font-size: 13px;
  }
  .clear-search {
    border: 0;
    background: transparent;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .result-count {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
}

.heroine-filter-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 2px;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
}

.filter-chip {
  flex-shrink: 0;
  height: 30px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line-subtle);
  border-radius: 999px;
  color: var(--text-secondary);
  background: var(--surface-inset);
  font-size: 11.5px;
  cursor: pointer;

  img {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    object-fit: cover;
    object-position: center 15%;
  }
  span {
    opacity: 0.72;
    font-size: 10px;
  }
  &.active {
    border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
    color: var(--gold);
    background: var(--button-active);
  }
}

.all-openings-grid {
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  align-content: start;
  gap: 11px;
  overflow-y: auto;
}

.compact-opening-card {
  padding: 11px;
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  gap: 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 11px);
  background: color-mix(in srgb, var(--surface) 94%, transparent);
  transition: border-color 0.15s ease, transform 0.15s ease;

  &:hover {
    border-color: var(--line-strong);
    transform: translateY(-1px);
  }
  &.is-current {
    border-color: color-mix(in srgb, var(--jade) 56%, var(--line-strong));
    background: color-mix(in srgb, var(--jade) 8%, var(--surface));
  }
}

.compact-thumb {
  position: relative;
  width: 78px;
  height: 114px;
  border: 1px solid var(--line-subtle);
  border-radius: 8px;
  overflow: hidden;
  background: var(--surface-inset);
  cursor: pointer;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 16%;
  }
  .thumb-emblem {
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    color: var(--gold);
    font-size: 22px;
  }
  .thumb-index {
    position: absolute;
    left: 5px;
    bottom: 5px;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(5, 10, 16, 0.78);
    color: #f8e5be;
    font-size: 10px;
    font-weight: 700;
  }
}

.compact-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.compact-top-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.opening-tag {
  color: var(--text-secondary);
  font-size: 11px;
}

.heroine-jump-tag {
  padding: 1px 7px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
  border-radius: 999px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 9%, transparent);
  font-size: 10.5px;
  cursor: pointer;

  &.is-static {
    cursor: default;
  }
}

.mini-current {
  margin-left: auto;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, transparent);
  font-size: 10px;
  font-weight: 600;
}

.compact-title {
  margin: 0;
  overflow: hidden;
  color: var(--text-accent);
  font-size: 14px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.compact-summary {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.55;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.compact-fate-line {
  margin-top: auto;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  color: var(--text-secondary);
  font-size: 10.5px;
}

.compact-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  padding-top: 3px;
}

.mini-btn {
  height: 28px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line-subtle);
  border-radius: 6px;
  color: var(--text-secondary);
  background: var(--surface-inset);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;

  &.primary {
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-strong));
    color: var(--text-accent);
    background: var(--button-active);
    i {
      color: var(--gold);
    }
  }
  &.current {
    border-color: color-mix(in srgb, var(--jade) 48%, var(--line-strong));
    color: var(--jade);
    i {
      color: var(--jade);
    }
  }
}

/* 确认弹窗 */
.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 55;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(4, 8, 14, 0.75);
  backdrop-filter: blur(6px);
}

.confirm-dialog {
  width: min(460px, 100%);
  padding: 20px;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 14px;
  border: 1px solid color-mix(in srgb, var(--semantic-warning, #e6a23c) 48%, var(--line-strong));
  border-radius: var(--radius-md, 12px);
  background: var(--surface-raised);
  box-shadow: 0 24px 68px rgba(0, 0, 0, 0.6);
}

.confirm-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--semantic-warning, #e6a23c);
  background: color-mix(in srgb, var(--semantic-warning, #e6a23c) 14%, var(--surface-inset));
  font-size: 17px;
}

.confirm-copy {
  h3 {
    margin: 0 0 6px;
    color: var(--text-accent);
    font-size: 15px;
  }
  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 12.5px;
    line-height: 1.7;
  }
  strong {
    color: var(--gold);
  }
}

.confirm-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

.danger-confirm-btn {
  min-height: 34px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid color-mix(in srgb, var(--gold) 55%, var(--line-strong));
  border-radius: var(--radius-sm, 8px);
  color: var(--text-accent);
  background: var(--button-active);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;

  i {
    color: var(--gold);
  }
}

.shell-fade-enter-active,
.shell-fade-leave-active {
  transition: opacity 0.18s ease;
}
.shell-fade-enter-from,
.shell-fade-leave-to {
  opacity: 0;
}

.reduce-motion,
.reduce-motion * {
  animation: none !important;
  transition-duration: 0.01ms !important;
}

/* 响应式适配：平板与移动端 */
@media screen and (max-width: 980px) {
  .heroine-detail-workspace {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    padding-bottom: max(16px, env(safe-area-inset-bottom));
  }
  .heroine-detail-workspace > :deep(.heroine-showcase-column),
  .heroine-detail-workspace > .heroine-openings-column {
    flex: 0 0 auto;
    min-height: auto;
    overflow: visible;
    padding-right: 0;
  }
}

@media screen and (max-width: 760px) {
  .greeting-hub-scrim {
    padding: 0;
  }
  .greeting-hub-shell {
    width: 100%;
    height: 100%;
    max-height: none;
    border-radius: 0;
    border-width: 0;
  }
  .hub-topbar {
    padding: max(8px, env(safe-area-inset-top)) 10px 8px;
    gap: 7px;
  }
  .brand-cluster {
    width: 100%;
  }
  .brand-title-line {
    gap: 6px;

    h1 {
      font-size: 15px;
    }
  }
  .floor-state-pill {
    font-size: 10px;
    padding: 1px 7px;
    white-space: nowrap;
  }
  .brand-subtitle {
    font-size: 11px;
    gap: 4px;
  }
  .brand-seal,
  .hide-compact {
    display: none;
  }
  .topbar-controls {
    width: 100%;
    justify-content: space-between;
    gap: 6px;

    .utility-btn {
      flex-shrink: 0;
      width: 32px;
      min-height: 32px;
      padding: 0;
    }
  }
  .mode-segmented {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;

    button {
      flex: 1 1 0;
      min-width: 0;
      justify-content: center;
      padding: 0 8px;
      min-height: 32px;
    }
  }
  .heroine-mode-body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }
  .heroine-roster-rail {
    flex-direction: row;
    align-items: center;
    padding: 8px 10px;
    border-right: 0;
    border-bottom: 1px solid var(--line-subtle);
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
  .roster-special-group {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
    padding-bottom: 0;
    padding-right: 8px;
    border-bottom: 0;
    border-right: 1px solid var(--line-subtle);
  }
  .roster-section-label {
    display: none;
  }
  .roster-heroine-list {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
  }
  .roster-item {
    width: auto;
    flex-shrink: 0;
    padding: 5px 9px;
    gap: 7px;
  }
  .roster-avatar,
  .roster-emblem {
    width: 30px;
    height: 30px;
  }
  .roster-meta small {
    display: none;
  }
  .heroine-detail-workspace {
    padding: 10px 10px max(16px, env(safe-area-inset-bottom));
    gap: 12px;
  }
  .special-showcase-pane {
    padding: 12px 12px max(16px, env(safe-area-inset-bottom));
    -webkit-overflow-scrolling: touch;
  }
  .special-banner-card {
    padding: 12px 14px;
    gap: 10px;
  }
  .all-filter-toolbar {
    padding: 9px 10px 8px;
    gap: 7px;
  }
  .all-openings-grid {
    grid-template-columns: minmax(0, 1fr);
    padding: 10px 10px max(16px, env(safe-area-inset-bottom));
    gap: 9px;
    -webkit-overflow-scrolling: touch;
  }
  .compact-opening-card {
    grid-template-columns: 70px minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
  }
  .compact-thumb {
    width: 70px;
    height: 102px;
  }
  .compact-title {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .mini-btn {
    height: auto;
    min-height: 32px;
    padding: 0 11px;
    white-space: nowrap;
  }
}

@media screen and (max-width: 520px) {
  .confirm-actions {
    flex-direction: column-reverse;
    align-items: stretch;

    .utility-btn,
    .danger-confirm-btn {
      width: 100%;
      justify-content: center;
      min-height: 38px;
    }
  }
}

@media screen and (max-width: 360px) {
  .mode-segmented button {
    flex: 1 1 auto;
    font-size: 11.5px;
    gap: 4px;
    padding: 0 6px;
  }
}
</style>
