<template>
  <div
    ref="workbenchRootRef"
    class="opening-scroll-workbench"
    :class="{
      'is-embedded': embedded,
      'is-light-theme': themeStore.currentTheme.mode === 'light',
      'reduce-motion': themeStore.preferences.reduceMotion,
    }"
    :data-theme="themeStore.currentThemeId"
    :data-theme-style="themeRarityStyle"
  >
    <!-- 通透礼轴眉栏（无笨重外框，自然融入正文舞台） -->
    <header class="ritual-header">
      <div class="header-left">
        <span class="vermilion-brand-seal" aria-hidden="true">卷</span>
        <div class="header-title-copy">
          <h2>开局一 · 山海入世命册</h2>
          <p class="header-subtitle">五幕择定身世与故人，落印即成开篇正文</p>
        </div>
        <button
          v-if="canReturnToStory"
          type="button"
          class="btn-return-story"
          @click="emit('close-to-story')"
        >
          <i class="fa-solid fa-book-open"></i>
          <span>返回正文</span>
        </button>
      </div>

      <!-- 五幕礼轴步进器 -->
      <nav class="act-stepper" aria-label="五幕入世步进">
        <template v-for="(act, idx) in ACT_STEPS" :key="act.id">
          <button
            type="button"
            class="act-step-btn"
            :class="{ active: activeAct === act.id, visited: activeAct > act.id }"
            :aria-current="activeAct === act.id ? 'step' : undefined"
            @click="setAct(act.id)"
          >
            <span class="act-num">{{ act.num }}</span>
            <span class="act-sep" aria-hidden="true">·</span>
            <span class="act-label">{{ act.label }}</span>
          </button>
          <span v-if="idx < ACT_STEPS.length - 1" class="act-connector" aria-hidden="true">─</span>
        </template>
      </nav>

      <!-- 右侧工具：奇局十签开关 + 尺度 + 摇签 + 均衡印 -->
      <div class="header-tools">
        <button
          type="button"
          class="tool-pill btn-preset-toggle"
          :class="{ open: presetDrawerOpen }"
          :aria-expanded="presetDrawerOpen"
          @click="presetDrawerOpen = !presetDrawerOpen"
        >
          <i class="fa-solid fa-bookmark"></i>
          <span>{{ activePresetShortLabel }}</span>
          <i class="fa-solid" :class="presetDrawerOpen ? 'fa-caret-up' : 'fa-caret-down'"></i>
        </button>

        <div class="mode-toggle-capsule" role="radiogroup" aria-label="命格推演尺度">
          <button
            type="button"
            role="radio"
            :aria-checked="draft.mode === 'balanced'"
            :class="{ active: draft.mode === 'balanced' }"
            title="天命均衡：自动遵循宗门与仙凡配比"
            @click="draft.mode = 'balanced'"
          >
            均衡
          </button>
          <button
            type="button"
            role="radio"
            :aria-checked="draft.mode === 'sandbox'"
            :class="{ active: draft.mode === 'sandbox' }"
            title="无拘沙盒：解除境界与道途交叉限制"
            @click="draft.mode = 'sandbox'"
          >
            沙盒
          </button>
        </div>

        <button type="button" class="tool-pill btn-roll-fate" @click="handleRollFate">
          <i class="fa-solid fa-dice"></i>
          <span>摇签试命</span>
        </button>

        <button
          type="button"
          class="tool-pill balance-seal-btn"
          :class="balanceToneClass"
          :title="balanceTooltip"
          @click="showBalanceWarnings = !showBalanceWarnings"
        >
          <span class="seal-dot" aria-hidden="true"></span>
          <strong>{{ balanceAssessment.label }}</strong>
          <small>{{ balanceAssessment.score >= 0 ? `+${balanceAssessment.score}` : balanceAssessment.score }}</small>
          <i v-if="balanceAssessment.warnings.length" class="fa-solid fa-circle-exclamation"></i>
        </button>
      </div>
    </header>

    <!-- 天命均衡告警条 -->
    <div v-if="showBalanceWarnings && balanceAssessment.warnings.length" class="balance-warning-bar">
      <i class="fa-solid fa-scale-unbalanced" aria-hidden="true"></i>
      <div class="warning-lines">
        <span v-for="(warn, idx) in balanceAssessment.warnings" :key="idx">{{ warn }}</span>
      </div>
      <button type="button" class="btn-dismiss-warn" aria-label="收起提示" @click="showBalanceWarnings = false">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <!-- 可收展「奇局十签」书签抽屉（默认收起，零横滚，5 列 / 窄屏 2 列） -->
    <section v-if="presetDrawerOpen" class="preset-drawer" aria-label="十阙入世奇局名笺">
      <div class="preset-drawer-head">
        <span class="drawer-title">
          <i class="fa-solid fa-scroll" aria-hidden="true"></i>
          十阙入世奇局名笺 · 点选即套用整套命格
        </span>
        <button type="button" class="btn-collapse-drawer" @click="presetDrawerOpen = false">
          收起名笺 <i class="fa-solid fa-angle-up"></i>
        </button>
      </div>
      <div class="preset-bookmark-grid">
        <button
          v-for="preset in OPENING_SCENARIO_PRESETS"
          :key="preset.id"
          type="button"
          class="preset-bookmark"
          :class="{ active: draft.presetId === preset.id }"
          :title="preset.summary"
          @click="handleApplyScenario(preset.id)"
        >
          <span class="bookmark-emblem">
            <img
              v-if="preset.heroineName && heroinePortraitMap[preset.heroineName]"
              :src="heroinePortraitMap[preset.heroineName]"
              alt=""
              aria-hidden="true"
              loading="lazy"
            />
            <span v-else class="bookmark-seal">{{ getScenarioVisualMeta(preset).seal }}</span>
          </span>
          <span class="bookmark-copy">
            <strong>{{ preset.name.split('·')[0] }}</strong>
            <small>{{ getScenarioVisualMeta(preset).shortTag }}</small>
          </span>
        </button>
      </div>
    </section>

    <!-- 主舞台区：同屏只展一幕 -->
    <main class="act-stage">
      <!-- ==================== 第壹幕 · 落子山海 ==================== -->
      <section v-if="activeAct === 1" class="act-grid act-one" aria-label="第壹幕 落子山海">
        <!-- 左半幅：实景堪舆画匣 + 宋版风物题签 -->
        <div class="ornate-card diorama-panel">
          <div class="diorama-canvas-box">
            <LocalDioramaCanvas
              v-if="!atlasPickerOpen"
              :scene="dioramaScene"
              :intelligence-map="dioramaIntelMap"
              :selected-node-id="dioramaSelectedNodeId"
              mode="compact"
              @select-node="dioramaSelectedNodeId = $event"
              @open-macro-exit="atlasPickerOpen = true"
            />
            <div v-else class="diorama-suspended-placeholder">
              <i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>
              <span>四海皇舆卷已展开，选点后将重绘此间山水</span>
            </div>

            <div class="diorama-floating-top">
              <span class="diorama-domain-pill">
                <i :class="activePlaneMeta.icon" aria-hidden="true"></i>
                {{ activePlaneMeta.label }} · {{ currentBirthplaceDomain }}
              </span>
              <button type="button" class="btn-atlas-launch" @click="atlasPickerOpen = true">
                <i class="fa-solid fa-map-location-dot"></i>
                <span>展卷四海皇舆选点</span>
              </button>
            </div>
          </div>

          <div v-if="draft.customLocationName" class="custom-anchor-strip">
            <span>
              <i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i>
              皇舆亲点：<strong>{{ draft.customLocationName }}</strong>
            </span>
            <button type="button" class="btn-clear-custom" @click="clearCustomAtlasLocation">
              改回主名录
            </button>
          </div>

          <div class="diorama-caption">
            <div class="caption-headline">
              <div class="caption-name-wrap">
                <span class="square-seal" :class="`tone-${currentBirthplaceMeta.tone}`">
                  {{ currentBirthplaceMeta.seal }}
                </span>
                <h3>{{ activeLocationTitle }}</h3>
              </div>
              <span class="danger-mortal-tag" :style="{ '--danger-c': currentDangerColor }">
                险 {{ activeDanger }} · {{ currentBirthplace?.supportsMortal ? '宜凡俗入世' : '灵脉秘境' }}
              </span>
            </div>

            <p class="caption-poem">{{ currentBirthplacePoem }}</p>

            <div class="caption-neighbors">
              <span class="neighbors-kicker"><i class="fa-solid fa-compass"></i> 双邻途</span>
              <span
                v-for="(nb, idx) in activeNeighborNames"
                :key="`${nb}-${idx}`"
                class="neighbor-pill"
              >
                {{ nb }}
              </span>
            </div>

            <div class="caption-identity-footer">
              <span class="identity-brief">
                当前门庭：<strong>{{ currentIdentity?.sectName }} · {{ currentIdentity?.originTitle }}</strong>
              </span>
              <span class="age-brief">{{ activeProtagonistLabel }} · 骨龄 {{ draft.age }} 岁</span>
            </div>
          </div>
        </div>

        <!-- 右半幅：落点 / 门庭二段胶囊切换 + 42px 单行玉牌 -->
        <div class="selector-column">
          <div class="selector-topbar">
            <div class="subtab-capsule" role="tablist" aria-label="落点与门庭切换">
              <button
                type="button"
                role="tab"
                :aria-selected="act1SubTab === 'place'"
                :class="{ active: act1SubTab === 'place' }"
                @click="act1SubTab = 'place'"
              >
                ① 山海落点 ({{ OPENING_BIRTHPLACES.length }})
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="act1SubTab === 'identity'"
                :class="{ active: act1SubTab === 'identity' }"
                @click="act1SubTab = 'identity'"
              >
                ② 出身门庭与名讳 ({{ OPENING_IDENTITIES.length }})
              </button>
            </div>

            <button
              v-if="act1SubTab === 'place'"
              type="button"
              class="lock-slot-btn"
              :class="{ locked: locks.birthplace }"
              :title="locks.birthplace ? '已锁定落脚之地，摇签时保持不变' : '锁定落脚之地'"
              @click="toggleLock('birthplace')"
            >
              <i class="fa-solid" :class="locks.birthplace ? 'fa-lock' : 'fa-lock-open'"></i>
              <span>锁地</span>
            </button>
            <button
              v-else
              type="button"
              class="lock-slot-btn"
              :class="{ locked: locks.identity }"
              :title="locks.identity ? '已锁定出身门庭，摇签时保持不变' : '锁定出身门庭'"
              @click="toggleLock('identity')"
            >
              <i class="fa-solid" :class="locks.identity ? 'fa-lock' : 'fa-lock-open'"></i>
              <span>锁身</span>
            </button>
          </div>

          <!-- ① 山海落点子页 -->
          <div v-if="act1SubTab === 'place'" class="selector-pane">
            <div class="filter-controls">
              <div class="plane-tabs" role="tablist" aria-label="四界筛选">
                <button
                  v-for="planeOpt in PLANE_OPTIONS"
                  :key="planeOpt.id"
                  type="button"
                  role="tab"
                  class="filter-chip"
                  :aria-selected="activePlaneFilter === planeOpt.id"
                  :class="{ active: activePlaneFilter === planeOpt.id }"
                  @click="selectPlaneFilter(planeOpt.id)"
                >
                  <i :class="planeOpt.icon" aria-hidden="true"></i>
                  <span>{{ planeOpt.label }}</span>
                </button>
              </div>

              <div class="domain-search-row">
                <div class="domain-pills">
                  <button
                    type="button"
                    class="filter-chip is-sm"
                    :class="{ active: activeDomainFilter === 'ALL' }"
                    @click="activeDomainFilter = 'ALL'"
                  >
                    全界 ({{ planeBirthplaces.length }})
                  </button>
                  <button
                    v-for="dom in availableDomains"
                    :key="dom"
                    type="button"
                    class="filter-chip is-sm"
                    :class="{ active: activeDomainFilter === dom }"
                    @click="activeDomainFilter = dom"
                  >
                    {{ dom }}
                  </button>
                </div>

                <label class="mini-search-box">
                  <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                  <input
                    v-model.trim="birthplaceSearch"
                    type="text"
                    placeholder="筛落点、洲域或地类……"
                    aria-label="搜索山海落点"
                  />
                  <button
                    v-if="birthplaceSearch"
                    type="button"
                    class="search-clear"
                    aria-label="清空搜索"
                    @click="birthplaceSearch = ''"
                  >
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </label>
              </div>
            </div>

            <div class="plaque-list-scroll">
              <div class="plaque-grid">
                <button
                  v-for="bp in filteredBirthplaces"
                  :key="bp.id"
                  type="button"
                  class="jade-plaque"
                  :class="{ selected: draft.birthplaceId === bp.id && !draft.customLocationName }"
                  :title="`${bp.name} · ${bp.locationType} · 险度 ${bp.danger} · ${bp.summary}`"
                  @click="selectBirthplace(bp)"
                >
                  <span class="plaque-lead">
                    <span class="plaque-seal" :class="`tone-${getBirthplaceVisualMeta(bp).tone}`">
                      {{ getBirthplaceVisualMeta(bp).seal }}
                    </span>
                    <strong class="plaque-name">{{ bp.shortName }}</strong>
                  </span>
                  <span class="plaque-meta">{{ bp.domain }}</span>
                </button>
              </div>
              <p v-if="filteredBirthplaces.length === 0" class="empty-list-tip">
                本界暂无匹配落点，可清空检索词或展卷皇舆另择。
              </p>
            </div>
          </div>

          <!-- ② 出身门庭与名讳子页 -->
          <div v-else class="selector-pane">
            <!-- 置顶单张「当选门庭腰牌」详情卡 -->
            <div v-if="currentIdentity" class="selected-identity-banner">
              <div class="banner-top">
                <div class="banner-name-group">
                  <span class="camp-seal" :class="`camp-${currentIdentity.camp}`">
                    {{ currentIdentity.camp }}
                  </span>
                  <strong>{{ currentIdentity.name }}</strong>
                </div>
                <span class="camp-badge" :class="`camp-${currentIdentity.camp}`">
                  {{ getIdentityVisualMeta(currentIdentity).campLabel }}
                </span>
              </div>
              <p class="banner-desc">{{ currentIdentity.summary }} {{ currentIdentity.archiveHook }}</p>
            </div>

            <div class="filter-controls">
              <div class="domain-search-row">
                <div class="domain-pills">
                  <button
                    v-for="grp in IDENTITY_GROUP_TABS"
                    :key="grp.id"
                    type="button"
                    class="filter-chip is-sm"
                    :class="{ active: identityGroupTab === grp.id }"
                    @click="identityGroupTab = grp.id"
                  >
                    {{ grp.label }}
                  </button>
                </div>

                <label class="mini-search-box">
                  <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                  <input
                    v-model.trim="identitySearch"
                    type="text"
                    placeholder="筛宗门、身份或阵营……"
                    aria-label="搜索出身门庭"
                  />
                  <button
                    v-if="identitySearch"
                    type="button"
                    class="search-clear"
                    aria-label="清空搜索"
                    @click="identitySearch = ''"
                  >
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </label>
              </div>
            </div>

            <div class="plaque-list-scroll is-identity-scroll">
              <div class="plaque-grid">
                <button
                  v-for="item in filteredIdentities"
                  :key="item.id"
                  type="button"
                  class="jade-plaque"
                  :class="{ selected: draft.identityId === item.id }"
                  :title="`${item.name}（${item.camp}）· ${item.summary}`"
                  @click="selectIdentity(item)"
                >
                  <span class="plaque-lead">
                    <span class="plaque-seal" :class="`camp-tone-${item.camp}`">
                      {{ item.camp }}
                    </span>
                    <strong class="plaque-name">{{ item.name }}</strong>
                  </span>
                  <span class="plaque-meta">{{ item.domain }}</span>
                </button>
              </div>
              <p v-if="filteredIdentities.length === 0" class="empty-list-tip">
                该分组暂无匹配身份，请切换分组或清空检索词。
              </p>
            </div>

            <!-- 本尊名讳与入世骨龄 -->
            <div class="hero-bio-inputs">
              <label class="bio-field">
                <span>本尊名讳</span>
                <input v-model.trim="draft.protagonistName" type="text" placeholder="{{user}}" />
              </label>
              <label class="bio-field is-age">
                <span>入世骨龄</span>
                <div class="age-input-wrap">
                  <input v-model.number="draft.age" type="number" min="12" max="9999" />
                  <em>岁</em>
                </div>
              </label>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 第贰幕 · 道途心象 ==================== -->
      <section v-else-if="activeAct === 2" class="act-two" aria-label="第贰幕 道途心象">
        <!-- 三途暗纹命幡 + 槽位锁 -->
        <div class="path-banners-wrap">
          <div class="path-banners-grid" role="radiogroup" aria-label="入世道途">
            <button
              v-for="pathOpt in PATH_BANNERS"
              :key="pathOpt.id"
              type="button"
              role="radio"
              class="path-banner"
              :aria-checked="draft.pathCategory === pathOpt.id"
              :class="{ active: draft.pathCategory === pathOpt.id }"
              @click="selectPathCategory(pathOpt.id)"
            >
              <div class="path-banner-copy">
                <span class="path-seal-tag">{{ pathOpt.seal }}途</span>
                <strong>{{ pathOpt.label }}</strong>
                <small>{{ pathOpt.motto }}</small>
              </div>
              <span class="path-banner-glyph" aria-hidden="true">{{ pathOpt.glyph }}</span>
            </button>
          </div>
        </div>

        <!-- 水平圆点连线「初始阶位星轨」 -->
        <div class="realm-star-track">
          <div class="track-header">
            <span class="track-title">
              <i class="fa-solid fa-star" aria-hidden="true"></i>
              初始阶位星轨
            </span>
            <div class="track-locks">
              <button
                type="button"
                class="lock-slot-btn"
                :class="{ locked: locks.path }"
                @click="toggleLock('path')"
              >
                <i class="fa-solid" :class="locks.path ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁道途</span>
              </button>
              <button
                type="button"
                class="lock-slot-btn"
                :class="{ locked: locks.traits }"
                @click="toggleLock('traits')"
              >
                <i class="fa-solid" :class="locks.traits ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁心象</span>
              </button>
            </div>
          </div>

          <div class="star-nodes-row">
            <template v-for="(tier, idx) in visibleRealmTiers" :key="tier.id">
              <button
                type="button"
                class="star-node-btn"
                :class="{ active: draft.realmTierId === tier.id }"
                :title="`${tier.label} · ${tier.summary}`"
                @click="selectRealmTier(tier)"
              >
                <span class="star-dot" aria-hidden="true"></span>
                <span class="star-label">{{ getRealmTierVisualMeta(tier).shortLabel }}</span>
                <small class="star-level">{{ tier.level > 0 ? `${tier.level}阶` : '零阶' }}</small>
              </button>
              <span v-if="idx < visibleRealmTiers.length - 1" class="star-line" aria-hidden="true"></span>
            </template>
          </div>
        </div>

        <!-- 下半幅：左 命途根基鉴赏卡（RarityOrnament） | 右 36px 雕纹道种/道伤棋盘 + 司命命批笺 -->
        <div class="act-two-lower">
          <!-- 左下：命途根基鉴赏卡 -->
          <div
            class="rarity-showcase-host"
            :data-theme="themeStore.currentThemeId"
            :data-theme-style="themeRarityStyle"
            :class="{ 'reduce-motion': themeStore.preferences.reduceMotion }"
          >
            <div
              class="rarity-showcase-card foundation-card"
              :class="`tier-${foundationRarityTier}`"
            >
              <RarityOrnament :tier="foundationRarityTier" :theme-style="themeRarityStyle" kind="frame" />
              <RarityOrnament
                :tier="foundationRarityTier"
                :theme-style="themeRarityStyle"
                kind="corner"
                placement="top-right"
              />

              <div class="foundation-head">
                <span class="foundation-kicker">命途根基鉴赏</span>
                <span class="rarity-rank-badge">
                  <RarityOrnament :tier="foundationRarityTier" :theme-style="themeRarityStyle" kind="sigil" />
                  <span>{{ foundationBadgeLabel }}</span>
                </span>
              </div>

              <!-- 仙途灵根徽章选择器 -->
              <div v-if="draft.pathCategory === 'immortal'" class="sub-badge-grid">
                <button
                  v-for="root in OPENING_IMMORTAL_ROOTS"
                  :key="root.id"
                  type="button"
                  class="emblem-choice-btn"
                  :class="{ active: draft.immortalRootId === root.id }"
                  :title="`${root.name}（${root.grade}灵根）· ${root.summary}`"
                  @click="draft.immortalRootId = root.id; draft.presetId = null"
                >
                  <i :class="getImmortalRootVisualMeta(root).icon" aria-hidden="true"></i>
                  <span>{{ getImmortalRootVisualMeta(root).shortLabel }}</span>
                </button>
              </div>

              <!-- 凡武五路徽章选择器 -->
              <div v-else-if="draft.pathCategory === 'mortal_martial'" class="sub-badge-grid is-martial">
                <button
                  v-for="mp in OPENING_MARTIAL_PATHS"
                  :key="mp.id"
                  type="button"
                  class="emblem-choice-btn"
                  :class="{ active: draft.martialPathId === mp.id }"
                  :title="`${mp.name} · ${mp.styleLabel} · ${mp.summary}`"
                  @click="draft.martialPathId = mp.id; draft.presetId = null"
                >
                  <i :class="getMartialPathVisualMeta(mp).icon" aria-hidden="true"></i>
                  <span>{{ mp.name }}</span>
                </button>
              </div>

              <div v-else class="pure-mortal-emblem">
                <i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>
                <span>红尘凡胎 · 无灵根无内劲，以谋略仁术与市井人情立身</span>
              </div>

              <!-- 四项根基完整无截断呈现 -->
              <div class="foundation-specs-grid">
                <div class="spec-box">
                  <span class="spec-label">先天根骨</span>
                  <strong class="spec-main">{{ heroRootParts.main }}</strong>
                  <small v-if="heroRootParts.sub" class="spec-sub">{{ heroRootParts.sub }}</small>
                </div>
                <div class="spec-box">
                  <span class="spec-label">体魄道基</span>
                  <strong class="spec-main">{{ heroPhysiqueParts.main }}</strong>
                  <small v-if="heroPhysiqueParts.sub" class="spec-sub">{{ heroPhysiqueParts.sub }}</small>
                </div>
                <div class="spec-box">
                  <span class="spec-label">主修法门</span>
                  <strong class="spec-main is-gold">{{ heroTechniqueParts.main }}</strong>
                  <small v-if="heroTechniqueParts.sub" class="spec-sub">{{ heroTechniqueParts.sub }}</small>
                </div>
                <div class="spec-box">
                  <span class="spec-label">随身器物</span>
                  <strong class="spec-main">{{ heroWeaponParts.main }}</strong>
                  <small v-if="heroWeaponParts.sub" class="spec-sub">{{ heroWeaponParts.sub }}</small>
                </div>
              </div>

              <div class="foundation-detail-note">
                <p>{{ activeFoundationNarrative }}</p>
                <p v-if="activeMartialCostNote" class="cost-warning-line">
                  <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                  代价：{{ activeMartialCostNote }}
                </p>
              </div>
            </div>
          </div>

          <!-- 右下：24 项道种/道伤 36px 雕纹玉签棋盘 + 底部司命命批笺 -->
          <div class="ornate-card trait-board-panel">
            <div class="trait-section">
              <div class="trait-section-head">
                <strong class="is-jade">
                  <i class="fa-solid fa-spa" aria-hidden="true"></i>
                  翠玉道种（择 2）
                </strong>
                <span class="trait-counter">已选 {{ draft.daoSeedIds.length }} / 2</span>
              </div>
              <div class="trait-token-grid">
                <button
                  v-for="seed in OPENING_DAO_SEEDS"
                  :key="seed.id"
                  type="button"
                  class="carved-token is-seed"
                  :class="{ active: draft.daoSeedIds.includes(seed.id) }"
                  @mouseenter="inspectTrait(seed)"
                  @focus="inspectTrait(seed)"
                  @click="handleToggleTrait('dao_seed', seed)"
                >
                  <i :class="getTraitVisualMeta(seed).icon" aria-hidden="true"></i>
                  <span>{{ getTraitVisualMeta(seed).shortName }}</span>
                </button>
              </div>
            </div>

            <div class="trait-section is-scars">
              <div class="trait-section-head">
                <strong class="is-crimson">
                  <i class="fa-solid fa-fire-flame-curved" aria-hidden="true"></i>
                  朱砂道伤（0 至 2）
                </strong>
                <span class="trait-counter">已选 {{ draft.daoScarIds.length }} / 2</span>
              </div>
              <div class="trait-token-grid">
                <button
                  v-for="scar in OPENING_DAO_SCARS"
                  :key="scar.id"
                  type="button"
                  class="carved-token is-scar"
                  :class="{ active: draft.daoScarIds.includes(scar.id) }"
                  @mouseenter="inspectTrait(scar)"
                  @focus="inspectTrait(scar)"
                  @click="handleToggleTrait('dao_scar', scar)"
                >
                  <i :class="getTraitVisualMeta(scar).icon" aria-hidden="true"></i>
                  <span>{{ getTraitVisualMeta(scar).shortName }}</span>
                </button>
              </div>
            </div>

            <!-- 单栏「司命命批笺」 -->
            <div class="trait-omen-slip" aria-live="polite">
              <div class="omen-slip-head">
                <span class="omen-kicker">司命命批笺</span>
                <strong :class="inspectedTrait.kind === 'dao_seed' ? 'is-jade' : 'is-crimson'">
                  {{ inspectedTrait.name }}
                </strong>
                <small v-if="inspectedTrait.stoneDelta" class="omen-delta">
                  灵石 {{ inspectedTrait.stoneDelta > 0 ? `+${inspectedTrait.stoneDelta}` : inspectedTrait.stoneDelta }}
                </small>
              </div>
              <p class="omen-slip-body">
                {{ inspectedTrait.summary }} {{ inspectedTrait.narrativeHook }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 第叁幕 · 因果风眼 ==================== -->
      <section v-else-if="activeAct === 3" class="act-grid act-three" aria-label="第叁幕 因果风眼">
        <!-- 左半幅：3x3 博古多宝器物图标格 + RarityOrnament 器物鉴赏匣 -->
        <div class="karma-left-column">
          <div class="panel-section-head">
            <span class="section-heading">
              <i class="fa-solid fa-box-archive" aria-hidden="true"></i>
              随身因果秘物 · 博古多宝格
            </span>
            <button
              type="button"
              class="lock-slot-btn"
              :class="{ locked: locks.relic }"
              @click="toggleLock('relic')"
            >
              <i class="fa-solid" :class="locks.relic ? 'fa-lock' : 'fa-lock-open'"></i>
              <span>锁秘物</span>
            </button>
          </div>

          <!-- 精确 3x3 博古格：空袖入世 + 8 秘物 = 9 格 -->
          <div class="curio-cabinet-grid">
            <button
              type="button"
              class="curio-cell"
              :class="{ active: draft.relicId === null }"
              @click="draft.relicId = null; draft.presetId = null"
            >
              <span class="curio-icon"><i :class="EMPTY_RELIC_VISUAL_META.icon" aria-hidden="true"></i></span>
              <strong class="curio-name">空袖入世</strong>
              <small class="curio-rank">无奇物</small>
            </button>

            <button
              v-for="relic in OPENING_KARMIC_RELICS"
              :key="relic.id"
              type="button"
              class="curio-cell"
              :class="{ active: draft.relicId === relic.id }"
              :title="`${relic.name}（${relic.rank}）`"
              @click="draft.relicId = relic.id; draft.presetId = null"
            >
              <span class="curio-icon"><i :class="getRelicVisualMeta(relic).icon" aria-hidden="true"></i></span>
              <strong class="curio-name">{{ getRelicVisualMeta(relic).shortName }}</strong>
              <small class="curio-rank">{{ relic.rank }}</small>
            </button>
          </div>

          <!-- 单张 RarityOrnament 器物鉴赏匣 -->
          <div
            class="rarity-showcase-host"
            :data-theme="themeStore.currentThemeId"
            :data-theme-style="themeRarityStyle"
            :class="{ 'reduce-motion': themeStore.preferences.reduceMotion }"
          >
            <div class="rarity-showcase-card relic-showcase-card" :class="`tier-${selectedRelicMeta.tier}`">
              <RarityOrnament :tier="selectedRelicMeta.tier" :theme-style="themeRarityStyle" kind="frame" />
              <RarityOrnament
                :tier="selectedRelicMeta.tier"
                :theme-style="themeRarityStyle"
                kind="corner"
                placement="bottom-right"
              />

              <div class="relic-showcase-head">
                <div class="relic-title-group">
                  <span class="relic-emblem" aria-hidden="true">
                    <i :class="selectedRelicMeta.icon"></i>
                  </span>
                  <strong class="relic-title">
                    {{ selectedRelic ? selectedRelic.name : '空袖入世' }}
                  </strong>
                </div>
                <span class="rarity-rank-badge">
                  <RarityOrnament :tier="selectedRelicMeta.tier" :theme-style="themeRarityStyle" kind="sigil" />
                  <span>{{ selectedRelicMeta.rankLabel }}</span>
                </span>
              </div>

              <p class="relic-desc">
                {{ selectedRelic ? selectedRelic.appearance : '不携前尘旧物暗扣，两袖清风踏入山海尘世，万般机缘皆凭双手新拓。' }}
              </p>
              <p class="relic-anomaly">
                <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
                <span v-if="selectedRelic">异象触感：{{ selectedRelic.anomaly }}（暗扣待入局自探）</span>
                <span v-else>轻装简行，入世之后更易随心结缘。</span>
              </p>
            </div>
          </div>
        </div>

        <!-- 右半幅：山海风眼简签 + 卷宗详情条 + 横排宋版入世岁时历 + 心愿笔笺 -->
        <div class="karma-right-column">
          <div class="panel-section-head">
            <span class="section-heading">
              <i class="fa-solid fa-wind" aria-hidden="true"></i>
              入局山海风眼 · 天象大势
            </span>
            <button
              type="button"
              class="lock-slot-btn"
              :class="{ locked: locks.stormEye }"
              @click="toggleLock('stormEye')"
            >
              <i class="fa-solid" :class="locks.stormEye ? 'fa-lock' : 'fa-lock-open'"></i>
              <span>锁风眼</span>
            </button>
          </div>

          <div class="storm-chip-grid">
            <button
              type="button"
              class="storm-chip"
              :class="{ active: draft.stormEyeId === null }"
              @click="draft.stormEyeId = null; draft.presetId = null"
            >
              <span class="storm-chip-seal">静</span>
              <span class="storm-chip-copy">
                <strong>风平浪静</strong>
                <small>常态 · 寻常烟火</small>
              </span>
            </button>

            <button
              v-for="storm in OPENING_STORM_EYES"
              :key="storm.id"
              type="button"
              class="storm-chip"
              :class="{ active: draft.stormEyeId === storm.id }"
              @click="draft.stormEyeId = storm.id; draft.presetId = null"
            >
              <span class="storm-chip-seal">{{ getStormEyeVisualMeta(storm).seal.slice(0, 1) }}</span>
              <span class="storm-chip-copy">
                <strong>{{ storm.name }}</strong>
                <small>{{ storm.domain }} · {{ storm.stage }}</small>
              </span>
            </button>
          </div>

          <!-- 单张风眼卷宗详情条 -->
          <div class="ornate-card storm-dossier-strip">
            <div class="storm-strip-head">
              <strong>
                <i :class="selectedStormMeta.icon" aria-hidden="true"></i>
                风眼卷宗 · {{ selectedStormEye ? selectedStormEye.name : '风平浪静' }}
              </strong>
              <span class="storm-stage-badge">{{ selectedStormMeta.shortTag }}</span>
            </div>
            <p class="storm-strip-desc">
              {{
                selectedStormEye
                  ? selectedStormEye.summary
                  : '暂不预设山海大势异变，自一盏茶肆微灯与烟火巷陌徐徐启程。'
              }}
            </p>
            <p v-if="selectedStormEye" class="storm-strip-change">
              近况：{{ selectedStormEye.recentChange }}
            </p>
          </div>

          <!-- 横排宋版「入世岁时历」+ 心愿笔笺 -->
          <div class="ornate-card almanac-card">
            <div class="almanac-head">
              <span class="almanac-title">
                <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
                入世岁时历
              </span>
              <span class="almanac-preview">
                {{ draft.clock.纪元 }} · 第 {{ draft.clock.年份 }} 年 {{ draft.clock.月份 }} 月 {{ draft.clock.日期 }} 日 · {{ draft.clock.时辰 }}
              </span>
            </div>

            <div class="almanac-inputs-row">
              <label class="almanac-field is-era">
                <span>纪元</span>
                <input v-model.trim="draft.clock.纪元" type="text" />
              </label>
              <label class="almanac-field is-num">
                <span>年</span>
                <input v-model.number="draft.clock.年份" type="number" min="1" />
              </label>
              <label class="almanac-field is-num">
                <span>月</span>
                <input v-model.number="draft.clock.月份" type="number" min="1" max="12" />
              </label>
              <label class="almanac-field is-num">
                <span>日</span>
                <input v-model.number="draft.clock.日期" type="number" min="1" max="30" />
              </label>
              <label class="almanac-field is-shichen">
                <span>时辰</span>
                <select v-model="draft.clock.时辰">
                  <option v-for="shichen in SHICHEN_OPTIONS" :key="shichen" :value="shichen">
                    {{ shichen }}
                  </option>
                </select>
              </label>
            </div>

            <label class="wish-note-field">
              <span>
                <i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>
                心愿笔笺（供司命起笔参酌）
              </span>
              <input
                v-model.trim="draft.wishNote"
                type="text"
                maxlength="120"
                placeholder="例如：雨夜茶肆初逢，先查清旧案再定去留"
              />
            </label>
          </div>
        </div>
      </section>

      <!-- ==================== 第肆幕 · 红尘故人 ==================== -->
      <section v-else-if="activeAct === 4" class="act-grid act-four" aria-label="第肆幕 红尘故人">
        <!-- 左半幅：柔焦立绘背光红颜暗香大画屏 + 8 枚初逢红线切口 -->
        <div
          class="ornate-card heroine-stage-screen"
          :style="{ '--heroine-accent': selectedHeroineMeta.accentColor }"
        >
          <div
            v-if="selectedHeroinePortrait"
            class="portrait-ambient-echo"
            :style="{ backgroundImage: `url('${selectedHeroinePortrait}')` }"
            aria-hidden="true"
          ></div>

          <div class="heroine-stage-top">
            <div class="heroine-portrait-frame" :class="{ 'is-ink-solo': !selectedHeroinePortrait }">
              <img
                v-if="selectedHeroinePortrait"
                :src="selectedHeroinePortrait"
                :alt="selectedHeroineMeta.name"
              />
              <div v-else class="ink-seal-portrait">
                <span class="ink-crest">{{ selectedHeroineMeta.crest }}</span>
                <small>{{ selectedHeroineMeta.seal }}</small>
              </div>
            </div>

            <div class="heroine-stage-meta">
              <div class="heroine-name-badges">
                <h3>{{ selectedHeroine ? selectedHeroine.name : '独行入世' }}</h3>
                <span class="realm-pill">
                  {{ selectedHeroine ? selectedHeroine.realmLabel : '自在孤客' }}
                </span>
                <span
                  v-if="selectedHeroine"
                  class="affinity-pill"
                  :class="isHeroineAffinity(selectedHeroine) ? 'is-local' : 'is-cross'"
                >
                  {{ isHeroineAffinity(selectedHeroine) ? '同域亲和' : '跨界邂逅' }}
                </span>
              </div>

              <div class="heroine-subtitle-line">
                {{
                  selectedHeroine
                    ? `${selectedHeroine.title} · 主场 ${selectedHeroine.homeDomain}`
                    : '暂不携故人同行 · 万般尘缘行路自逢'
                }}
              </div>

              <p class="heroine-judgement">
                {{
                  selectedHeroine
                    ? selectedHeroine.summary
                    : '开篇不预设红颜羁绊，待你孤身步入山海五域，再于茶肆渡口或风波暗巷自然相逢。'
                }}
              </p>

              <p v-if="selectedHeroine" class="heroine-mortal-hint">
                <i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>
                {{ selectedHeroine.mortalHint }}
              </p>
            </div>
          </div>

          <!-- 8 枚「初逢红线切口」玉签 -->
          <div v-if="selectedHeroine" class="redthread-cuts-block">
            <div class="cuts-head">
              <strong>
                <i class="fa-solid fa-link" aria-hidden="true"></i>
                初逢红线切口（与 {{ selectedHeroine.name }}）
              </strong>
              <span v-if="selectedHeroineCut" class="cut-favor-preview">
                {{ selectedHeroineCut.relation }} · 好感 {{ selectedHeroineCut.favor >= 0 ? `+${selectedHeroineCut.favor}` : selectedHeroineCut.favor }}
              </span>
            </div>

            <div class="cut-token-grid">
              <button
                v-for="cut in OPENING_HEROINE_CUTS"
                :key="cut.id"
                type="button"
                class="cut-token-btn"
                :class="{ active: draft.heroineCutId === cut.id }"
                :title="`${cut.label}：${cut.attitudeTemplate}`"
                @click="draft.heroineCutId = cut.id; draft.presetId = null"
              >
                <span class="cut-token-main">
                  <i :class="getHeroineCutVisualMeta(cut).icon" aria-hidden="true"></i>
                  <strong>{{ cut.label }}</strong>
                </span>
                <small class="cut-delta">{{ cut.favor >= 0 ? `+${cut.favor}` : cut.favor }}</small>
              </button>
            </div>

            <p v-if="selectedHeroineCut" class="cut-attitude-preview">
              <span>神态：{{ selectedHeroineCut.mood }}</span>
              <b aria-hidden="true">·</b>
              <span>{{ selectedHeroineCut.attitudeTemplate }}</span>
            </p>
          </div>
          <div v-else class="solo-cuts-note">
            <i class="fa-solid fa-compass" aria-hidden="true"></i>
            <span>于右侧肖像画廊点选任一红颜，即可为其择定八种初逢红线切口与好感初值。</span>
          </div>
        </div>

        <!-- 右半幅：纯粹 3:4 竖幅人物立绘肖像画廊（零段落堆砌） -->
        <div class="heroine-gallery-column">
          <div class="panel-section-head">
            <span class="section-heading">
              <i class="fa-solid fa-users" aria-hidden="true"></i>
              红尘故人肖像画廊（14 位红颜 · 同域优先）
            </span>
            <button
              type="button"
              class="lock-slot-btn"
              :class="{ locked: locks.heroine }"
              @click="toggleLock('heroine')"
            >
              <i class="fa-solid" :class="locks.heroine ? 'fa-lock' : 'fa-lock-open'"></i>
              <span>锁故人</span>
            </button>
          </div>

          <div class="portrait-gallery-scroll">
            <div class="portrait-gallery-grid">
              <!-- 「独行入世」水墨竖幅卡 -->
              <button
                type="button"
                class="portrait-tile is-solo-tile is-ink-tile"
                :class="{ selected: draft.heroineName === null }"
                @click="draft.heroineName = null; draft.presetId = null"
              >
                <span class="tile-domain-badge is-ink-badge">四海五域</span>
                <div class="solo-tile-art" aria-hidden="true">
                  <span class="solo-tile-crest">孤</span>
                </div>
                <div class="tile-scrim is-ink-scrim">
                  <strong>独行入世</strong>
                  <small>自在孤客</small>
                </div>
              </button>

              <!-- 14 位红颜 3:4 立绘肖像卡 -->
              <button
                v-for="h in sortedHeroines"
                :key="h.name"
                type="button"
                class="portrait-tile"
                :class="{
                  selected: draft.heroineName === h.name,
                  'is-affinity': isHeroineAffinity(h),
                  'is-ink-tile': !heroinePortraitMap[h.name],
                }"
                :style="{ '--tile-accent': getHeroineVisualMeta(h).accentColor }"
                @click="selectHeroine(h)"
              >
                <img
                  v-if="heroinePortraitMap[h.name]"
                  class="tile-portrait-img"
                  :src="heroinePortraitMap[h.name]"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                />
                <div v-else class="tile-fallback-art" aria-hidden="true">
                  <span>{{ getHeroineVisualMeta(h).crest }}</span>
                </div>

                <div class="tile-top-badges">
                  <span class="tile-domain-badge" :class="{ 'is-ink-badge': !heroinePortraitMap[h.name] }">
                    {{ h.homeDomain }}
                  </span>
                  <span v-if="isHeroineAffinity(h)" class="tile-affinity-dot" title="同域亲和">同域</span>
                </div>

                <div class="tile-scrim" :class="{ 'is-ink-scrim': !heroinePortraitMap[h.name] }">
                  <strong>{{ h.name }}</strong>
                  <small>{{ h.realmLabel }}</small>
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 第伍幕 · 命牒与司命落印 ==================== -->
      <section v-else class="act-five" aria-label="第伍幕 命牒落印">
        <OpeningFateDossierPane
          :draft="draft"
          :synthesized="synthesized"
          @applied="emit('applied')"
          @jump-act="setAct"
        />
      </section>
    </main>

    <!-- 底部常驻「命格金缕栏」 -->
    <footer class="fate-ribbon-bar">
      <div class="ribbon-summary">
        <span class="ribbon-kicker">已择命格</span>
        <button type="button" class="ribbon-chip" title="返回第壹幕" @click="setAct(1)">
          <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
          <span>{{ activeLocationTitle }}</span>
        </button>
        <button type="button" class="ribbon-chip" title="返回第壹幕门庭" @click="jumpToIdentity">
          <i class="fa-solid fa-id-badge" aria-hidden="true"></i>
          <span>{{ currentIdentity?.originTitle || currentIdentity?.name || '出身待定' }}</span>
        </button>
        <button type="button" class="ribbon-chip" title="返回第贰幕" @click="setAct(2)">
          <i :class="activePathMeta.icon" aria-hidden="true"></i>
          <span>{{ activeTierShortLabel }}</span>
        </button>
        <button type="button" class="ribbon-chip is-heroine" title="返回第肆幕" @click="setAct(4)">
          <i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>
          <span>{{ draft.heroineName || '独行入世' }}</span>
        </button>
      </div>

      <div class="ribbon-actions">
        <button
          v-if="activeAct > 1"
          type="button"
          class="ribbon-nav-btn"
          @click="stepAct(-1)"
        >
          ◂ 上一幕
        </button>
        <button
          v-if="activeAct < 5"
          type="button"
          class="ribbon-nav-btn is-next"
          @click="stepAct(1)"
        >
          下一幕 ▸
        </button>
        <button
          v-if="activeAct < 5"
          type="button"
          class="ribbon-nav-btn is-seal"
          @click="setAct(5)"
        >
          直达司命落印
        </button>
      </div>
    </footer>

    <!-- 四海皇舆选点弹窗 -->
    <OpeningAtlasPickerModal
      :visible="atlasPickerOpen"
      :initial-plane="draft.plane"
      :initial-birthplace-id="draft.birthplaceId"
      :initial-poi-id="draft.customPoiId || currentBirthplace?.poiId || ''"
      :current-path-category="draft.pathCategory"
      @close="atlasPickerOpen = false"
      @confirm="handleAtlasConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { resolveCompanionPortrait } from '../character-assets';
import { synthesizeLocalDiorama } from '../map/local-diorama';
import { buildLocalIntelligenceMap } from '../map/map-intelligence';
import {
  applyScenarioPreset,
  assessFateBalance,
  createDraftFromCurrentState,
  findBirthplaceById,
  findIdentityById,
  getIdentitiesForBirthplace,
  OPENING_BIRTHPLACES,
  OPENING_DAO_SCARS,
  OPENING_DAO_SEEDS,
  OPENING_HEROINE_CUTS,
  OPENING_HEROINE_LINKS,
  OPENING_IDENTITIES,
  OPENING_IMMORTAL_ROOTS,
  OPENING_KARMIC_RELICS,
  OPENING_MARTIAL_PATHS,
  OPENING_REALM_TIERS,
  OPENING_SCENARIO_PRESETS,
  OPENING_STORM_EYES,
  OPENING_TRAITS,
  rollOpeningFate,
  synthesizeOpeningState,
  type CosmosPlane,
  type FateSlotLocks,
  type OpeningBirthplaceSpec,
  type OpeningDraft,
  type OpeningHeroineLinkSpec,
  type OpeningIdentityGroup,
  type OpeningIdentitySpec,
  type OpeningPathCategory,
  type OpeningRealmTierSpec,
  type OpeningTraitSpec,
} from '../opening-creator';
import {
  EMPTY_RELIC_VISUAL_META,
  getBirthplaceVisualMeta,
  getHeroineCutVisualMeta,
  getHeroineVisualMeta,
  getIdentityVisualMeta,
  getImmortalRootVisualMeta,
  getMartialPathVisualMeta,
  getPathVisualMeta,
  getPlaneVisualMeta,
  getRealmTierVisualMeta,
  getRelicVisualMeta,
  getScenarioVisualMeta,
  getStormEyeVisualMeta,
  getTraitVisualMeta,
  PATH_VISUAL_META,
  PLANE_VISUAL_META,
  splitParenText,
} from '../opening-creator/visual-meta';
import { resolveThemeRarityStyle, type RarityTier } from '../rarity';
import { getDangerColor } from '../schema';
import { useDataStore, useThemeStore } from '../store';
import LocalDioramaCanvas from './LocalDioramaCanvas.vue';
import OpeningAtlasPickerModal, { type OpeningAtlasPickResult } from './OpeningAtlasPickerModal.vue';
import OpeningFateDossierPane from './OpeningFateDossierPane.vue';
import RarityOrnament from './RarityOrnament.vue';

type ActNumber = 1 | 2 | 3 | 4 | 5;
type IdentityGroupTab = 'recommended' | OpeningIdentityGroup;

withDefaults(
  defineProps<{
    canReturnToStory?: boolean;
    embedded?: boolean;
  }>(),
  {
    canReturnToStory: false,
    embedded: false,
  },
);

const emit = defineEmits<{
  (event: 'applied'): void;
  (event: 'close-to-story'): void;
  (event: 'open-expert'): void;
}>();

const store = useDataStore();
const themeStore = useThemeStore();

const ACT_STEPS: ReadonlyArray<{ id: ActNumber; num: string; label: string }> = [
  { id: 1, num: '壹', label: '落子山海' },
  { id: 2, num: '贰', label: '道途心象' },
  { id: 3, num: '叁', label: '因果风眼' },
  { id: 4, num: '肆', label: '红尘故人' },
  { id: 5, num: '伍', label: '命牒落印' },
];

const PLANE_OPTIONS = [
  PLANE_VISUAL_META.surface,
  PLANE_VISUAL_META.sky,
  PLANE_VISUAL_META.subterranean,
  PLANE_VISUAL_META.underworld,
] as const;

const IDENTITY_GROUP_TABS: ReadonlyArray<{ id: IdentityGroupTab; label: string }> = [
  { id: 'recommended', label: '此地适配' },
  { id: 'sect_thirty', label: '三十宗门' },
  { id: 'mortal_polity', label: '五域凡俗' },
  { id: 'martial_order', label: '武林门庭' },
  { id: 'cross_plane_native', label: '跨界奇身' },
];

const PATH_BANNERS = [
  PATH_VISUAL_META.immortal,
  PATH_VISUAL_META.mortal_martial,
  PATH_VISUAL_META.pure_mortal,
] as const;

const SHICHEN_OPTIONS = [
  '子时',
  '丑时',
  '寅时',
  '卯时',
  '辰时',
  '巳时',
  '午时',
  '未时',
  '申时',
  '酉时',
  '戌时',
  '亥时',
] as const;

const draft = ref<OpeningDraft>(createDraftFromCurrentState(store.$state as any));
const workbenchRootRef = ref<HTMLElement | null>(null);
const locks = ref<FateSlotLocks>({});
const activeAct = ref<ActNumber>(1);
const act1SubTab = ref<'place' | 'identity'>('place');
const presetDrawerOpen = ref(false);
const atlasPickerOpen = ref(false);
const showBalanceWarnings = ref(false);
const activePlaneFilter = ref<CosmosPlane>(draft.value.plane);
const activeDomainFilter = ref<string>('ALL');
const birthplaceSearch = ref('');
const identityGroupTab = ref<IdentityGroupTab>('recommended');
const identitySearch = ref('');
const inspectedTraitId = ref<string>(draft.value.daoSeedIds[0] ?? OPENING_DAO_SEEDS[0]?.id ?? '');

const themeRarityStyle = computed(() => resolveThemeRarityStyle(themeStore.currentThemeId));

const synthesized = computed(() => synthesizeOpeningState(draft.value));
const heroState = computed(() => synthesized.value.statData.本尊);

// 第壹幕：实景堪舆画匣状态
const currentBirthplace = computed<OpeningBirthplaceSpec | undefined>(
  () => findBirthplaceById(draft.value.birthplaceId) ?? OPENING_BIRTHPLACES[0],
);
const currentBirthplaceMeta = computed(() => getBirthplaceVisualMeta(currentBirthplace.value));
const activePlaneMeta = computed(() => getPlaneVisualMeta(draft.value.plane));
const currentBirthplaceDomain = computed(() => currentBirthplace.value?.domain ?? '神州');
const activeLocationTitle = computed(
  () => draft.value.customLocationName || currentBirthplace.value?.name || '春明京',
);
const activeDanger = computed(() => heroState.value.行踪.危险度 ?? currentBirthplace.value?.danger ?? 15);
const currentDangerColor = computed(() => getDangerColor(activeDanger.value));
const currentBirthplacePoem = computed(
  () => currentBirthplace.value?.environmentDesc || currentBirthplace.value?.summary || '',
);
const activeProtagonistLabel = computed(() => draft.value.protagonistName || '{{user}}');
const activeNeighborNames = computed(() => heroState.value.行踪.可用通道.slice(0, 2));

const dioramaScene = computed(() => synthesizeLocalDiorama(synthesized.value.statData));
const dioramaIntelMap = computed(() =>
  buildLocalIntelligenceMap(dioramaScene.value, synthesized.value.statData, null),
);
const dioramaSelectedNodeId = ref<string>(dioramaScene.value.currentRegion);
watch(
  () => dioramaScene.value.currentRegion,
  region => {
    dioramaSelectedNodeId.value = region;
  },
);

const currentIdentity = computed<OpeningIdentitySpec | undefined>(
  () => findIdentityById(draft.value.identityId) ?? OPENING_IDENTITIES[0],
);

const planeBirthplaces = computed(() =>
  OPENING_BIRTHPLACES.filter(item => item.plane === activePlaneFilter.value),
);

const availableDomains = computed<string[]>(() => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of planeBirthplaces.value) {
    if (!seen.has(item.domain)) {
      seen.add(item.domain);
      result.push(item.domain);
    }
  }
  return result;
});

const filteredBirthplaces = computed(() => {
  const q = birthplaceSearch.value.trim().toLowerCase();
  return planeBirthplaces.value.filter(item => {
    if (activeDomainFilter.value !== 'ALL' && item.domain !== activeDomainFilter.value) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.shortName.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q) ||
      item.locationType.toLowerCase().includes(q)
    );
  });
});

const filteredIdentities = computed<readonly OpeningIdentitySpec[]>(() => {
  const q = identitySearch.value.trim().toLowerCase();
  let base: readonly OpeningIdentitySpec[];
  if (identityGroupTab.value === 'recommended') {
    const poiId = draft.value.customPoiId || currentBirthplace.value?.poiId;
    const matched = getIdentitiesForBirthplace(draft.value.birthplaceId, poiId);
    base = matched.length > 0 ? matched : OPENING_IDENTITIES.filter(item => item.plane === draft.value.plane).slice(0, 16);
  } else {
    base = OPENING_IDENTITIES.filter(item => item.group === identityGroupTab.value);
  }
  if (!q) return base;
  return base.filter(
    item =>
      item.name.toLowerCase().includes(q) ||
      item.sectName.toLowerCase().includes(q) ||
      item.originTitle.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q) ||
      item.camp.toLowerCase().includes(q),
  );
});

// 奇局十签摘要
const activePresetShortLabel = computed(() => {
  if (!draft.value.presetId) return '奇局十签';
  const preset = OPENING_SCENARIO_PRESETS.find(item => item.id === draft.value.presetId);
  return preset ? `奇局 · ${preset.name.split('·')[0]}` : '奇局十签';
});

// 第贰幕：道途与根基
const activePathMeta = computed(() => getPathVisualMeta(draft.value.pathCategory));
const visibleRealmTiers = computed<readonly OpeningRealmTierSpec[]>(() => {
  if (draft.value.mode === 'sandbox') return OPENING_REALM_TIERS;
  return OPENING_REALM_TIERS.filter(item => item.pathCategory === draft.value.pathCategory);
});
const activeRealmTier = computed(
  () => OPENING_REALM_TIERS.find(item => item.id === draft.value.realmTierId) ?? visibleRealmTiers.value[0],
);
const activeTierShortLabel = computed(() =>
  activeRealmTier.value ? getRealmTierVisualMeta(activeRealmTier.value).shortLabel : activePathMeta.value.label,
);

const activeImmortalRoot = computed(
  () => OPENING_IMMORTAL_ROOTS.find(item => item.id === draft.value.immortalRootId) ?? OPENING_IMMORTAL_ROOTS[0],
);
const activeMartialPath = computed(
  () => OPENING_MARTIAL_PATHS.find(item => item.id === draft.value.martialPathId) ?? OPENING_MARTIAL_PATHS[0],
);

const foundationRarityTier = computed<RarityTier>(() => {
  if (draft.value.pathCategory === 'immortal') {
    return getImmortalRootVisualMeta(activeImmortalRoot.value).tier;
  }
  if (draft.value.pathCategory === 'mortal_martial') {
    return getMartialPathVisualMeta(activeMartialPath.value).tier;
  }
  return 'mystic';
});

const foundationBadgeLabel = computed(() => {
  if (draft.value.pathCategory === 'immortal') {
    return activeImmortalRoot.value ? `${activeImmortalRoot.value.grade}灵根` : '仙途根基';
  }
  if (draft.value.pathCategory === 'mortal_martial') {
    return activeMartialPath.value ? activeMartialPath.value.tier : '凡武路数';
  }
  return '红尘凡躯';
});

const heroRootParts = computed(() => splitParenText(heroState.value.灵根));
const heroPhysiqueParts = computed(() => splitParenText(heroState.value.体质));
const heroTechniqueParts = computed(() => splitParenText(heroState.value.功法));
const heroWeaponParts = computed(() => splitParenText(heroState.value.本命兵器));

const activeFoundationNarrative = computed(() => {
  if (draft.value.pathCategory === 'immortal') {
    return activeImmortalRoot.value?.summary ?? '';
  }
  if (draft.value.pathCategory === 'mortal_martial') {
    return activeMartialPath.value?.foundationDesc || activeMartialPath.value?.summary || '';
  }
  return '以零阶无灵根凡胎步入山海，不修仙诀亦不练内劲，凭书契筹谋、市井人情与临机决断立身尘世。';
});

const activeMartialCostNote = computed(() =>
  draft.value.pathCategory === 'mortal_martial' ? activeMartialPath.value?.costNote ?? '' : '',
);

const inspectedTrait = computed<OpeningTraitSpec>(() => {
  const found = OPENING_TRAITS.find(t => t.id === inspectedTraitId.value);
  return found ?? OPENING_DAO_SEEDS[0];
});

// 第叁幕：因果秘物与风眼
const selectedRelic = computed(
  () => OPENING_KARMIC_RELICS.find(item => item.id === draft.value.relicId) ?? null,
);
const selectedRelicMeta = computed(() => getRelicVisualMeta(selectedRelic.value));

const selectedStormEye = computed(
  () => OPENING_STORM_EYES.find(item => item.id === draft.value.stormEyeId) ?? null,
);
const selectedStormMeta = computed(() => getStormEyeVisualMeta(selectedStormEye.value));

// 第肆幕：红尘故人
const isHeroineAffinity = (heroine: OpeningHeroineLinkSpec): boolean => {
  const bp = currentBirthplace.value;
  if (!bp) return false;
  return (
    bp.recommendedHeroines.includes(heroine.name) ||
    heroine.homeDomain === bp.domain ||
    heroine.homePoiId === (draft.value.customPoiId || bp.poiId)
  );
};

const sortedHeroines = computed(() =>
  [...OPENING_HEROINE_LINKS].sort((a, b) => Number(isHeroineAffinity(b)) - Number(isHeroineAffinity(a))),
);

const heroinePortraitMap = computed<Record<string, string>>(() =>
  Object.fromEntries(
    OPENING_HEROINE_LINKS.map(h => [h.name, resolveCompanionPortrait({ targetName: h.name })]),
  ),
);

const selectedHeroine = computed<OpeningHeroineLinkSpec | null>(
  () => OPENING_HEROINE_LINKS.find(item => item.name === draft.value.heroineName) ?? null,
);
const selectedHeroineMeta = computed(() => getHeroineVisualMeta(selectedHeroine.value));
const selectedHeroinePortrait = computed(() =>
  selectedHeroine.value ? heroinePortraitMap.value[selectedHeroine.value.name] ?? '' : '',
);
const selectedHeroineCut = computed(
  () => OPENING_HEROINE_CUTS.find(item => item.id === draft.value.heroineCutId) ?? OPENING_HEROINE_CUTS[0],
);

// 天命均衡校验
const balanceAssessment = computed(() => assessFateBalance(draft.value));
const balanceToneClass = computed(() => {
  if (balanceAssessment.value.warnings.length > 0) return 'tone-warn';
  if (balanceAssessment.value.score >= 5) return 'tone-high';
  if (balanceAssessment.value.score <= -4) return 'tone-low';
  return 'tone-even';
});
const balanceTooltip = computed(() => {
  if (!balanceAssessment.value.warnings.length) {
    return `天命评鉴：${balanceAssessment.value.label}（权重 ${balanceAssessment.value.score}），当前搭配严丝合缝`;
  }
  return `天命评鉴：${balanceAssessment.value.label}（点按查看 ${balanceAssessment.value.warnings.length} 条均衡提示）`;
});

// 交互操作
const scrollWorkbenchToTop = () => {
  void nextTick(() => {
    const root = workbenchRootRef.value;
    if (!root) return;
    const scroller = root.closest('.timeline-scroll, .stage-viewport, .story-scroll') as HTMLElement | null;
    if (scroller) {
      scroller.scrollTop = 0;
    }
  });
};

const setAct = (act: ActNumber) => {
  activeAct.value = act;
  scrollWorkbenchToTop();
};

const stepAct = (delta: number) => {
  const next = Math.max(1, Math.min(5, activeAct.value + delta)) as ActNumber;
  activeAct.value = next;
  scrollWorkbenchToTop();
};

const jumpToIdentity = () => {
  activeAct.value = 1;
  act1SubTab.value = 'identity';
  scrollWorkbenchToTop();
};

const toggleLock = (key: keyof FateSlotLocks) => {
  locks.value = {
    ...locks.value,
    [key]: !locks.value[key],
  };
};

const selectPlaneFilter = (plane: CosmosPlane) => {
  activePlaneFilter.value = plane;
  activeDomainFilter.value = 'ALL';
};

const selectBirthplace = (bp: OpeningBirthplaceSpec) => {
  draft.value.birthplaceId = bp.id;
  draft.value.plane = bp.plane;
  delete draft.value.customPoiId;
  delete draft.value.customLocationName;
  draft.value.presetId = null;
  if (draft.value.mode === 'balanced') {
    const matchedIds = getIdentitiesForBirthplace(bp.id, bp.poiId);
    if (matchedIds.length && !matchedIds.some(item => item.id === draft.value.identityId)) {
      draft.value.identityId = matchedIds[0].id;
    }
  }
};

const clearCustomAtlasLocation = () => {
  delete draft.value.customPoiId;
  delete draft.value.customLocationName;
  draft.value.presetId = null;
};

const selectIdentity = (item: OpeningIdentitySpec) => {
  draft.value.identityId = item.id;
  draft.value.presetId = null;
  if (draft.value.mode === 'balanced' && !item.allowedPaths.includes(draft.value.pathCategory)) {
    const nextPath = item.allowedPaths[0];
    if (nextPath) selectPathCategory(nextPath);
  }
};

const selectPathCategory = (path: OpeningPathCategory) => {
  draft.value.pathCategory = path;
  draft.value.presetId = null;
  const currentTier = OPENING_REALM_TIERS.find(item => item.id === draft.value.realmTierId);
  if (!currentTier || currentTier.pathCategory !== path) {
    const nextTier = OPENING_REALM_TIERS.find(item => item.pathCategory === path);
    if (nextTier) {
      draft.value.realmTierId = nextTier.id;
      draft.value.age = nextTier.age;
    }
  }
};

const selectRealmTier = (tier: OpeningRealmTierSpec) => {
  draft.value.realmTierId = tier.id;
  draft.value.age = tier.age;
  draft.value.presetId = null;
  if (draft.value.pathCategory === 'mortal_martial' && tier.martialTier) {
    const matchedPath = OPENING_MARTIAL_PATHS.find(item => item.tier === tier.martialTier);
    if (matchedPath) draft.value.martialPathId = matchedPath.id;
  }
};

const inspectTrait = (trait: OpeningTraitSpec) => {
  inspectedTraitId.value = trait.id;
};

const handleToggleTrait = (kind: 'dao_seed' | 'dao_scar', trait: OpeningTraitSpec) => {
  inspectedTraitId.value = trait.id;
  const list = kind === 'dao_seed' ? draft.value.daoSeedIds : draft.value.daoScarIds;
  const idx = list.indexOf(trait.id);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    if (list.length >= 2) list.shift();
    list.push(trait.id);
  }
  draft.value.presetId = null;
};

const selectHeroine = (heroine: OpeningHeroineLinkSpec) => {
  draft.value.heroineName = heroine.name;
  draft.value.heroineCutId = heroine.defaultCutId;
  draft.value.presetId = null;
};

const handleApplyScenario = (presetId: string) => {
  const next = applyScenarioPreset(presetId, draft.value);
  draft.value = next;
  activePlaneFilter.value = next.plane;
  activeDomainFilter.value = 'ALL';
  identityGroupTab.value = 'recommended';
  if (next.daoSeedIds[0]) inspectedTraitId.value = next.daoSeedIds[0];
  presetDrawerOpen.value = false;
};

const handleRollFate = () => {
  const next = rollOpeningFate(draft.value, { mode: draft.value.mode, locks: locks.value });
  draft.value = next;
  activePlaneFilter.value = next.plane;
  activeDomainFilter.value = 'ALL';
  if (next.daoSeedIds[0]) inspectedTraitId.value = next.daoSeedIds[0];
};

const handleAtlasConfirm = (payload: OpeningAtlasPickResult) => {
  draft.value.plane = payload.plane;
  draft.value.birthplaceId = payload.birthplaceId;
  if (payload.customPoiId) draft.value.customPoiId = payload.customPoiId;
  else delete draft.value.customPoiId;
  if (payload.customLocationName) draft.value.customLocationName = payload.customLocationName;
  else delete draft.value.customLocationName;
  if (payload.identityId) draft.value.identityId = payload.identityId;
  draft.value.presetId = null;
  activePlaneFilter.value = payload.plane;
  activeDomainFilter.value = 'ALL';
  atlasPickerOpen.value = false;
};
</script>

<style lang="scss" scoped>
@use '../rarity-card' as rarity;

.opening-scroll-workbench {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: var(--text-primary);

  &.is-embedded {
    background: transparent;
  }
}

/* 通透礼轴眉栏（无外框，融入正文舞台） */
.ritual-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  padding: 6px 2px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-subtle));
}

.header-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.vermilion-brand-seal {
  width: 28px;
  height: 28px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--crimson) 72%, var(--gold));
  border-radius: 4px;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--crimson) 92%, #b8294b),
    color-mix(in srgb, var(--crimson) 74%, #6a1628)
  );
  color: #fff8ee;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
  font-weight: 700;
}

.header-title-copy {
  min-width: 0;

  h2 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 15.5px;
    line-height: 1.2;
  }

  .header-subtitle {
    margin: 2px 0 0;
    color: var(--text-secondary);
    font-size: 11px;
  }
}

.btn-return-story {
  height: 28px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 12%, var(--surface-inset));
  color: var(--gold);
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: var(--gold);
    background: var(--button-hover);
  }
}

/* 五幕礼轴步进器 */
.act-stepper {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px;
}

.act-step-btn {
  padding: 4px 10px;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    color: var(--text-primary);
    background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
  }

  &.visited {
    color: var(--text-accent);
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 58%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
    color: var(--gold);
  }
}

.act-connector {
  color: var(--line-strong);
  font-size: 11px;
  opacity: 0.55;
  user-select: none;
}

/* 右侧工具区 */
.header-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.tool-pill {
  height: 28px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  color: var(--text-primary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 58%, var(--line-strong));
    color: var(--gold);
  }
}

.btn-preset-toggle.open {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
  color: var(--gold);
}

.mode-toggle-capsule {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);

  button {
    height: 22px;
    padding: 0 8px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill, 999px);
    background: transparent;
    color: var(--text-secondary);
    font: inherit;
    font-size: 11px;
    cursor: pointer;

    &.active {
      border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
      background: var(--button-active);
      color: var(--gold);
      font-weight: 600;
    }
  }
}

.btn-roll-fate {
  border-color: color-mix(in srgb, var(--gold) 58%, var(--line-strong));
  background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  color: var(--gold);
  font-weight: 600;
}

.balance-seal-btn {
  font-size: 11px;

  .seal-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--jade);
  }

  &.tone-warn {
    border-color: color-mix(in srgb, var(--semantic-warning) 56%, var(--line-subtle));
    color: var(--semantic-warning);
    .seal-dot {
      background: var(--semantic-warning);
    }
  }

  &.tone-high .seal-dot {
    background: var(--gold);
  }

  &.tone-low .seal-dot {
    background: var(--semantic-info);
  }
}

.balance-warning-bar {
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--semantic-warning) 48%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--semantic-warning) 10%, var(--surface-inset));
  color: var(--text-primary);
  font-size: 11.5px;
  display: flex;
  align-items: flex-start;
  gap: 8px;

  > i {
    color: var(--semantic-warning);
    margin-top: 2px;
  }
}

.warning-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.btn-dismiss-warn {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 2px;
}

/* 可收展奇局十签抽屉 */
.preset-drawer {
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 30%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--surface-inset) 82%, transparent);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preset-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.drawer-title {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-collapse-drawer {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;

  &:hover {
    color: var(--gold);
  }
}

.preset-bookmark-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.preset-bookmark {
  box-sizing: border-box;
  min-width: 0;
  padding: 8px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 9px);
  background: var(--paper-surface, var(--surface-raised));
  color: var(--text-primary);
  text-align: left;
  font: inherit;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 58%, var(--line-strong));
    transform: translateY(-1px);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-raised));
  }
}

.bookmark-emblem {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
  background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  display: grid;
  place-items: center;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center top;
    display: block;
  }
}

.bookmark-seal {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  font-weight: 700;
}

.bookmark-copy {
  min-width: 0;
  flex: 1;

  strong,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: var(--text-primary);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
    margin-top: 1px;
  }
}

/* 通用四角金线花窗画匣 */
.ornate-card {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  border: 1px solid var(--paper-border, var(--line-subtle));
  border-radius: var(--radius-md, 12px);
  background: var(--paper-surface, var(--surface-raised));
  box-shadow: inset 0 1px 0 var(--paper-highlight, transparent);
  overflow: hidden;

  &::before,
  &::after {
    content: '';
    position: absolute;
    width: 14px;
    height: 14px;
    pointer-events: none;
    z-index: 3;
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

.act-stage {
  min-width: 0;
}

.act-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

/* ==================== 第壹幕 · 落子山海 ==================== */
.diorama-panel {
  grid-column: span 6;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.diorama-canvas-box {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  min-height: 220px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  overflow: hidden;
  background: var(--surface-inset);
}

.diorama-suspended-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 12px;

  i {
    font-size: 22px;
    color: var(--gold);
    opacity: 0.75;
  }
}

.diorama-floating-top {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  z-index: 42;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
}

.diorama-domain-pill {
  padding: 3px 9px;
  border: 1px solid rgba(237, 208, 157, 0.36);
  border-radius: var(--radius-pill, 999px);
  background: rgba(10, 16, 22, 0.72);
  color: #f6ead4;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  backdrop-filter: blur(4px);
}

.btn-atlas-launch {
  padding: 4px 11px;
  border: 1px solid rgba(110, 214, 192, 0.54);
  border-radius: var(--radius-pill, 999px);
  background: rgba(9, 34, 34, 0.84);
  color: #b7f5e8;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: all 0.16s ease;

  &:hover {
    border-color: #8cebd8;
    background: rgba(14, 48, 46, 0.94);
    color: #e6fff9;
  }
}

.custom-anchor-strip {
  padding: 6px 10px;
  border: 1px solid color-mix(in srgb, var(--jade) 45%, var(--line-subtle));
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--jade) 10%, var(--surface-inset));
  color: var(--text-primary);
  font-size: 11.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  i {
    color: var(--jade);
    margin-right: 4px;
  }
}

.btn-clear-custom {
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: var(--surface-raised);
  color: var(--text-secondary);
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;

  &:hover {
    border-color: var(--gold);
    color: var(--gold);
  }
}

.diorama-caption {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.caption-headline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.caption-name-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  h3 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 16px;
    line-height: 1.25;
  }
}

.square-seal {
  width: 24px;
  height: 24px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 55%, var(--line-subtle));
  border-radius: 5px;
  background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 700;

  &.tone-jade {
    border-color: color-mix(in srgb, var(--jade) 55%, transparent);
    color: var(--jade);
  }

  &.tone-crimson {
    border-color: color-mix(in srgb, var(--semantic-danger) 55%, transparent);
    color: var(--semantic-danger);
  }
}

.danger-mortal-tag {
  padding: 2px 9px;
  border: 1px solid color-mix(in srgb, var(--danger-c) 45%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--danger-c) 10%, transparent);
  color: var(--danger-c);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.caption-poem {
  margin: 0;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  line-height: 1.65;
}

.caption-neighbors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}

.neighbors-kicker {
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  gap: 4px;

  i {
    color: var(--gold);
  }
}

.neighbor-pill {
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  color: var(--text-primary);
  font-size: 11px;
}

.caption-identity-footer {
  padding-top: 8px;
  border-top: 1px dashed var(--line-subtle);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  color: var(--text-secondary);

  strong {
    color: var(--text-primary);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  }
}

/* 第壹幕右栏：二段切换与 42px 单行玉牌 */
.selector-column {
  grid-column: span 6;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.selector-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.subtab-capsule {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);

  button {
    padding: 5px 12px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill, 999px);
    background: transparent;
    color: var(--text-secondary);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s ease;

    &.active {
      border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
      background: var(--button-active);
      color: var(--gold);
    }
  }
}

.lock-slot-btn {
  height: 27px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  color: var(--text-secondary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: var(--gold);
    color: var(--gold);
  }

  &.locked {
    border-color: color-mix(in srgb, var(--gold) 62%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
    color: var(--gold);
    font-weight: 600;
  }
}

.selector-pane {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.filter-controls {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.plane-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.domain-search-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
}

.domain-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.filter-chip {
  padding: 4px 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
  color: var(--text-secondary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.15s ease;

  &.is-sm {
    padding: 3px 9px;
    font-size: 11px;
  }

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-subtle));
    color: var(--text-primary);
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 60%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
    color: var(--gold);
    font-weight: 600;
  }
}

.mini-search-box {
  min-width: 150px;
  flex: 1 1 160px;
  max-width: 220px;
  height: 28px;
  padding: 0 9px;
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);

  i {
    color: var(--text-secondary);
    font-size: 11px;
  }

  input {
    min-width: 0;
    flex: 1;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
    font-size: 11.5px;

    &:focus {
      outline: none;
    }
  }
}

.search-clear {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0;
}

.plaque-list-scroll {
  max-height: 368px;
  overflow-y: auto;
  padding-right: 3px;

  &.is-identity-scroll {
    max-height: 232px;
  }
}

.plaque-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

/* 42px 单行篆印玉牌 */
.jade-plaque {
  box-sizing: border-box;
  height: 42px;
  min-width: 0;
  padding: 0 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 9px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-primary);
  font: inherit;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 54%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 8%, var(--surface-inset));
  }

  &.selected {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 32%, transparent);

    .plaque-name {
      color: var(--gold);
    }
  }
}

.plaque-lead {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  gap: 7px;
}

.plaque-seal {
  width: 22px;
  height: 22px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 48%, var(--line-subtle));
  border-radius: 5px;
  background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  font-weight: 700;

  &.tone-jade,
  &.camp-tone-正 {
    color: var(--jade);
    border-color: color-mix(in srgb, var(--jade) 48%, transparent);
  }

  &.tone-crimson,
  &.camp-tone-魔 {
    color: var(--semantic-danger);
    border-color: color-mix(in srgb, var(--semantic-danger) 48%, transparent);
  }

  &.camp-tone-中 {
    color: var(--semantic-info);
    border-color: color-mix(in srgb, var(--semantic-info) 48%, transparent);
  }
}

.plaque-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 600;
}

.plaque-meta {
  flex: none;
  padding: 2px 6px;
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 76%, transparent);
  color: var(--text-secondary);
  font-size: 10px;
}

.empty-list-tip {
  margin: 14px 0;
  text-align: center;
  color: var(--text-secondary);
  font-size: 12px;
}

/* 置顶当选门庭腰牌 */
.selected-identity-banner {
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
  border-radius: var(--radius-sm, 9px);
  background: var(--paper-surface, var(--surface-raised));
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.banner-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.banner-name-group {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;

  strong {
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 13px;
  }
}

.camp-seal {
  width: 20px;
  height: 20px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  background: color-mix(in srgb, var(--gold) 18%, transparent);
  color: var(--gold);

  &.camp-正 {
    background: color-mix(in srgb, var(--jade) 18%, transparent);
    color: var(--jade);
  }
  &.camp-魔 {
    background: color-mix(in srgb, var(--semantic-danger) 18%, transparent);
    color: var(--semantic-danger);
  }
  &.camp-中 {
    background: color-mix(in srgb, var(--semantic-info) 18%, transparent);
    color: var(--semantic-info);
  }
}

.camp-badge {
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  font-size: 10.5px;
  color: var(--gold);
  white-space: nowrap;

  &.camp-正 {
    color: var(--jade);
  }
  &.camp-魔 {
    color: var(--semantic-danger);
  }
}

.banner-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.55;
}

.hero-bio-inputs {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 8px;
}

.bio-field {
  padding: 6px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  span {
    color: var(--text-secondary);
    font-size: 11.5px;
    white-space: nowrap;
  }

  input {
    min-width: 0;
    flex: 1;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    text-align: right;

    &:focus {
      outline: none;
    }
  }
}

.age-input-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  input {
    width: 64px;
  }

  em {
    font-style: normal;
    color: var(--text-secondary);
    font-size: 11px;
  }
}

/* ==================== 第贰幕 · 道途心象 ==================== */
.act-two {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.path-banners-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.path-banner {
  position: relative;
  padding: 12px 15px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 11px);
  background: var(--paper-surface, var(--surface-raised));
  color: var(--text-primary);
  text-align: left;
  font: inherit;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 56%, var(--line-strong));
    transform: translateY(-1px);
  }

  &.active {
    border-color: var(--gold);
    background:
      linear-gradient(120deg, color-mix(in srgb, var(--gold) 15%, transparent), transparent 65%),
      var(--paper-surface, var(--surface-raised));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 30%, transparent);

    strong {
      color: var(--gold);
    }

    .path-banner-glyph {
      opacity: 0.72;
      color: var(--gold);
    }
  }
}

.path-banner-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 14.5px;
  }

  small {
    color: var(--text-secondary);
    font-size: 11px;
  }
}

.path-seal-tag {
  font-size: 10px;
  color: var(--jade);
  font-weight: 600;
}

.path-banner-glyph {
  font-size: 26px;
  line-height: 1;
  color: var(--gold-soft, var(--gold));
  opacity: 0.34;
  transition: opacity 0.16s ease;
}

/* 阶位星轨连线 */
.realm-star-track {
  padding: 10px 14px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.track-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.track-title {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.track-locks {
  display: flex;
  align-items: center;
  gap: 6px;
}

.star-nodes-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 4px;
}

.star-node-btn {
  padding: 5px 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11.5px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
    color: var(--text-primary);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-raised));
    color: var(--gold);
    font-weight: 600;

    .star-dot {
      background: var(--gold);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 24%, transparent);
    }
  }
}

.star-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--gold);
  background: transparent;
}

.star-level {
  font-size: 10px;
  opacity: 0.72;
}

.star-line {
  width: 14px;
  height: 1px;
  background: color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
}

/* 第贰幕下半幅 */
.act-two-lower {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 15px;
  align-items: stretch;
}

.rarity-showcase-host {
  display: contents;

  @include rarity.rarity-card-system(
    '.rarity-showcase-card',
    '.relic-emblem',
    '.rarity-rank-badge',
    '.relic-title'
  );
}

.rarity-showcase-card {
  box-sizing: border-box;
  min-width: 0;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.foundation-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.foundation-kicker {
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  letter-spacing: 0.06em;
}

.rarity-rank-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid color-mix(in srgb, var(--tier-color, var(--gold)) 48%, transparent);
  border-radius: var(--radius-pill, 999px);
}

.sub-badge-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;

  &.is-martial {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.emblem-choice-btn {
  height: 32px;
  padding: 0 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11.5px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.15s ease;

  i {
    color: var(--gold);
    font-size: 11px;
    flex: none;
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 54%, var(--line-subtle));
    color: var(--text-primary);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 16%, var(--surface-inset));
    color: var(--gold);
    font-weight: 600;
  }
}

.pure-mortal-emblem {
  padding: 9px 11px;
  border: 1px dashed color-mix(in srgb, var(--gold) 38%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 60%, transparent);
  color: var(--text-secondary);
  font-size: 11.5px;
  display: flex;
  align-items: center;
  gap: 8px;

  i {
    color: var(--gold);
  }
}

.foundation-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.spec-box {
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.spec-label {
  color: var(--text-secondary);
  font-size: 10px;
}

.spec-main {
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  line-height: 1.4;
  word-break: break-word;

  &.is-gold {
    color: var(--gold);
  }
}

.spec-sub {
  color: var(--text-secondary);
  font-size: 10.5px;
  line-height: 1.35;
  word-break: break-word;
}

.foundation-detail-note {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px dashed var(--line-subtle);
  display: flex;
  flex-direction: column;
  gap: 5px;

  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 11.5px;
    line-height: 1.6;
  }

  .cost-warning-line {
    color: var(--semantic-warning, var(--gold));
    font-size: 11px;
  }
}

/* 右下：36px 雕纹道种/道伤玉签棋盘 */
.trait-board-panel {
  padding: 14px 15px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
}

.trait-section {
  display: flex;
  flex-direction: column;
  gap: 8px;

  &.is-scars {
    padding-top: 10px;
    border-top: 1px dashed var(--line-subtle);
  }
}

.trait-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;

  strong {
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    display: inline-flex;
    align-items: center;
    gap: 5px;

    &.is-jade {
      color: var(--jade);
    }
    &.is-crimson {
      color: var(--semantic-danger, var(--crimson));
    }
  }

  .trait-counter {
    color: var(--text-secondary);
    font-size: 11px;
  }
}

.trait-token-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.carved-token {
  box-sizing: border-box;
  height: 36px;
  min-width: 0;
  padding: 0 9px;
  border: 1px solid var(--line-subtle);
  border-radius: 7px;
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.15s ease;

  i {
    font-size: 11.5px;
    opacity: 0.78;
    flex: none;
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    border-color: var(--line-strong);
    transform: translateY(-1px);
  }

  &.is-seed {
    i {
      color: var(--jade);
    }

    &.active {
      border-color: var(--jade);
      background: color-mix(in srgb, var(--jade) 16%, var(--surface-inset));
      color: var(--jade);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--jade) 36%, transparent);
    }
  }

  &.is-scar {
    i {
      color: var(--semantic-danger, var(--crimson));
    }

    &.active {
      border-color: var(--semantic-danger, var(--crimson));
      background: color-mix(in srgb, var(--crimson) 18%, var(--surface-inset));
      color: var(--semantic-danger, var(--crimson));
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--crimson) 38%, transparent);
    }
  }
}

.trait-omen-slip {
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--line-subtle));
  border-left: 3px solid var(--gold);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 82%, transparent);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.omen-slip-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  font-size: 11.5px;

  .omen-kicker {
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-weight: 700;
  }

  strong {
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;

    &.is-jade {
      color: var(--jade);
    }
    &.is-crimson {
      color: var(--semantic-danger, var(--crimson));
    }
  }

  .omen-delta {
    margin-left: auto;
    color: var(--gold);
    font-size: 10.5px;
  }
}

.omen-slip-body {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.55;
}

/* ==================== 第叁幕 · 因果风眼 ==================== */
.karma-left-column,
.karma-right-column {
  grid-column: span 6;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.panel-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.section-heading {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* 3x3 博古多宝格 */
.curio-cabinet-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.curio-cell {
  box-sizing: border-box;
  min-width: 0;
  padding: 10px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 9px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-primary);
  font: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 56%, var(--line-strong));
    transform: translateY(-1px);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 32%, transparent);

    .curio-name {
      color: var(--gold);
    }
  }
}

.curio-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--line-subtle));
  background: color-mix(in srgb, var(--gold) 10%, var(--surface-raised));
  color: var(--gold);
  display: grid;
  place-items: center;
  font-size: 13px;
}

.curio-name {
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
}

.curio-rank {
  color: var(--text-secondary);
  font-size: 10px;
}

.relic-showcase-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.relic-title-group {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.relic-emblem {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--tier-color, var(--gold)) 42%, transparent);
  color: var(--tier-color, var(--gold));
  display: grid;
  place-items: center;
  font-size: 14px;
}

.relic-title {
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 14.5px;
}

.relic-desc {
  margin: 0;
  color: var(--text-primary);
  font-size: 12px;
  line-height: 1.6;
}

.relic-anomaly {
  margin: 0;
  color: var(--gold);
  font-size: 11.5px;
  line-height: 1.55;
  display: flex;
  align-items: flex-start;
  gap: 6px;

  i {
    margin-top: 3px;
    flex: none;
  }
}

/* 风眼简签与卷宗 */
.storm-chip-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.storm-chip {
  box-sizing: border-box;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 9px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-primary);
  text-align: left;
  font: inherit;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 54%, var(--line-strong));
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));

    strong {
      color: var(--gold);
    }
  }
}

.storm-chip-seal {
  width: 24px;
  height: 24px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
  border-radius: 5px;
  background: color-mix(in srgb, var(--surface-raised) 80%, transparent);
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  font-weight: 700;
}

.storm-chip-copy {
  min-width: 0;
  flex: 1;

  strong,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
  }
}

.storm-dossier-strip {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.storm-strip-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;

  strong {
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}

.storm-stage-badge {
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--jade);
  font-size: 10.5px;
}

.storm-strip-desc {
  margin: 0;
  color: var(--text-primary);
  font-size: 12px;
  line-height: 1.6;
}

.storm-strip-change {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

/* 横排宋版入世岁时历 */
.almanac-card {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.almanac-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.almanac-title {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.almanac-preview {
  color: var(--text-secondary);
  font-size: 11px;
}

.almanac-inputs-row {
  display: grid;
  grid-template-columns: minmax(90px, 1.5fr) repeat(3, minmax(54px, 0.8fr)) minmax(74px, 1fr);
  gap: 6px;
}

.almanac-field {
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;

  span {
    color: var(--text-secondary);
    font-size: 10px;
  }

  input,
  select {
    width: 100%;
    min-width: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
    font-size: 12px;
    font-weight: 600;

    &:focus {
      outline: none;
    }
  }

  select option {
    background: var(--surface-raised);
    color: var(--text-primary);
  }
}

.wish-note-field {
  padding-top: 8px;
  border-top: 1px dashed var(--line-subtle);
  display: flex;
  flex-direction: column;
  gap: 5px;

  span {
    color: var(--text-secondary);
    font-size: 11px;
    display: inline-flex;
    align-items: center;
    gap: 5px;

    i {
      color: var(--gold);
    }
  }

  input {
    box-sizing: border-box;
    width: 100%;
    padding: 7px 10px;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 7px);
    background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
    color: var(--text-primary);
    font: inherit;
    font-size: 12px;

    &:focus {
      outline: none;
      border-color: var(--gold);
    }
  }
}

/* ==================== 第肆幕 · 红尘故人 ==================== */
.heroine-stage-screen {
  grid-column: span 5;
  padding: 15px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 13px;
  background:
    radial-gradient(circle at 22% 20%, color-mix(in srgb, var(--heroine-accent, var(--gold)) 20%, transparent), transparent 58%),
    var(--paper-surface, var(--surface-raised));
}

.portrait-ambient-echo {
  position: absolute;
  inset: -12px;
  z-index: 0;
  background-position: center 20%;
  background-size: cover;
  filter: blur(26px) saturate(1.18);
  opacity: 0.16;
  pointer-events: none;
}

.heroine-stage-top,
.redthread-cuts-block,
.solo-cuts-note {
  position: relative;
  z-index: 2;
}

.heroine-stage-top {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.heroine-portrait-frame {
  width: 118px;
  aspect-ratio: 3 / 4;
  flex: none;
  border-radius: var(--radius-sm, 10px);
  overflow: hidden;
  border: 1.5px solid color-mix(in srgb, var(--heroine-accent, var(--gold)) 68%, var(--line-strong));
  background: linear-gradient(
    165deg,
    color-mix(in srgb, var(--heroine-accent, var(--gold)) 28%, var(--surface-inset)),
    var(--surface-inset)
  );
  box-shadow: 0 10px 24px color-mix(in srgb, var(--stage-shadow) 38%, transparent);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center top;
    display: block;
  }
}

.ink-seal-portrait {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--gold);

  .ink-crest {
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 38px;
    font-weight: 700;
    line-height: 1;
  }

  small {
    padding: 2px 7px;
    border: 1px solid color-mix(in srgb, var(--gold) 45%, transparent);
    border-radius: 4px;
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 11px;
  }
}

.heroine-stage-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.heroine-name-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  h3 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 17px;
  }
}

.realm-pill,
.affinity-pill {
  padding: 2px 8px;
  border-radius: var(--radius-pill, 999px);
  font-size: 10.5px;
  white-space: nowrap;
}

.realm-pill {
  border: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--jade);
}

.affinity-pill {
  &.is-local {
    border: 1px solid color-mix(in srgb, var(--gold) 58%, transparent);
    background: color-mix(in srgb, var(--gold) 15%, transparent);
    color: var(--gold);
    font-weight: 600;
  }

  &.is-cross {
    border: 1px solid var(--line-subtle);
    color: var(--text-secondary);
  }
}

.heroine-subtitle-line {
  color: var(--text-secondary);
  font-size: 11.5px;
}

.heroine-judgement {
  margin: 0;
  color: var(--text-primary);
  font-size: 12px;
  line-height: 1.6;
}

.heroine-mortal-hint {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.5;

  i {
    color: var(--gold);
    margin-right: 4px;
  }
}

/* 初逢红线切口 8 枚玉签 */
.redthread-cuts-block {
  padding-top: 10px;
  border-top: 1px dashed var(--line-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cuts-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;

  strong {
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .cut-favor-preview {
    color: var(--jade);
    font-size: 11px;
  }
}

.cut-token-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.cut-token-btn {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  color: var(--text-primary);
  font: inherit;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 56%, var(--line-subtle));
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 16%, var(--surface-inset));

    strong {
      color: var(--gold);
    }
  }
}

.cut-token-main {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;

  i {
    color: var(--gold);
    font-size: 11px;
  }

  strong {
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12px;
    font-weight: 600;
  }
}

.cut-delta {
  color: var(--jade);
  font-size: 10.5px;
  font-weight: 600;
}

.cut-attitude-preview {
  margin: 0;
  padding: 7px 10px;
  border-radius: var(--radius-sm, 7px);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.5;

  b {
    margin: 0 5px;
    font-weight: 400;
    opacity: 0.6;
  }
}

.solo-cuts-note {
  padding: 10px 12px;
  border: 1px dashed var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 58%, transparent);
  color: var(--text-secondary);
  font-size: 11.5px;
  display: flex;
  align-items: center;
  gap: 7px;

  i {
    color: var(--gold);
  }
}

/* 右半幅：3:4 竖幅立绘肖像画廊 */
.heroine-gallery-column {
  grid-column: span 7;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.portrait-gallery-scroll {
  max-height: 492px;
  overflow-y: auto;
  padding-right: 3px;
}

.portrait-gallery-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.portrait-tile {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 3 / 4;
  padding: 0;
  border: 1.5px solid var(--line-subtle);
  border-radius: var(--radius-sm, 10px);
  overflow: hidden;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--tile-accent, var(--gold)) 18%, var(--surface-raised)),
    color-mix(in srgb, var(--surface-inset) 92%, var(--surface-raised))
  );
  color: var(--text-primary);
  text-align: left;
  font: inherit;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--gold) 68%, var(--line-strong));
  }

  &.selected {
    border-color: var(--gold);
    box-shadow:
      0 0 0 2px color-mix(in srgb, var(--gold) 45%, transparent),
      0 10px 22px color-mix(in srgb, var(--stage-shadow) 34%, transparent);
  }

  &.is-ink-tile {
    background:
      radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--tile-accent, var(--gold)) 14%, transparent), transparent 62%),
      linear-gradient(
        168deg,
        color-mix(in srgb, var(--surface-raised) 92%, var(--gold) 8%) 0%,
        color-mix(in srgb, var(--surface-inset) 94%, var(--surface-raised)) 100%
      );
  }

  &.is-solo-tile {
    background:
      radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--gold) 12%, transparent), transparent 64%),
      linear-gradient(
        165deg,
        color-mix(in srgb, var(--surface-raised) 92%, var(--line-subtle)) 0%,
        color-mix(in srgb, var(--surface-inset) 94%, var(--surface-raised)) 100%
      );
  }
}

.tile-portrait-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  display: block;
}

.tile-fallback-art,
.solo-tile-art {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding-bottom: 24px;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 34px;
  font-weight: 700;
  color: color-mix(in srgb, var(--gold) 78%, var(--text-primary));
  text-shadow: 0 2px 10px color-mix(in srgb, var(--gold) 18%, transparent);
}

.tile-top-badges {
  position: absolute;
  top: 6px;
  left: 6px;
  right: 6px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.tile-domain-badge {
  position: relative;
  z-index: 2;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(10, 8, 14, 0.68);
  color: #f6ead4;
  font-size: 10px;
  line-height: 1.25;
  backdrop-filter: blur(3px);

  &.is-ink-badge {
    border: 1px solid color-mix(in srgb, var(--gold) 32%, var(--line-subtle));
    background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
    color: var(--text-secondary);
  }
}

.portrait-tile.is-solo-tile > .tile-domain-badge {
  position: absolute;
  top: 6px;
  left: 6px;
}

.tile-affinity-dot {
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(212, 160, 72, 0.88);
  color: #1c1208;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1.25;
}

/* 底缘柔黑渐变压字（仅用于真实立绘照片）；水墨无立绘卡使用主题宣纸渐变与清晰主题文字 */
.tile-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  padding: 24px 8px 7px;
  background: linear-gradient(
    to top,
    rgba(8, 6, 12, 0.94) 0%,
    rgba(8, 6, 12, 0.64) 55%,
    transparent 100%
  );

  strong,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: #fff6e6;
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 12.5px;
    font-weight: 700;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.72);
  }

  small {
    color: rgba(242, 232, 218, 0.84);
    font-size: 10px;
    margin-top: 1px;
  }

  &.is-ink-scrim {
    padding-top: 18px;
    border-top: 1px dashed color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
    background: linear-gradient(
      to top,
      color-mix(in srgb, var(--surface-raised) 96%, transparent) 0%,
      color-mix(in srgb, var(--surface-raised) 82%, transparent) 68%,
      transparent 100%
    );

    strong {
      color: var(--text-primary);
      text-shadow: none;
    }

    small {
      color: var(--text-secondary);
    }
  }
}

.portrait-tile.selected .tile-scrim strong {
  color: #ffe09e;
}

.portrait-tile.selected .tile-scrim.is-ink-scrim strong {
  color: var(--gold);
}

.opening-scroll-workbench.is-light-theme {
  .portrait-tile.is-ink-tile,
  .portrait-tile.is-solo-tile {
    border-color: color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
    background:
      radial-gradient(circle at 50% 32%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 64%),
      linear-gradient(
        170deg,
        color-mix(in srgb, var(--paper-surface, var(--surface-raised)) 96%, #ffffff) 0%,
        color-mix(in srgb, var(--surface-inset) 78%, var(--surface-raised)) 100%
      );
  }

  .portrait-tile.is-ink-tile .solo-tile-art,
  .portrait-tile.is-ink-tile .tile-fallback-art {
    color: color-mix(in srgb, var(--gold) 86%, var(--text-primary));
  }
}

/* ==================== 底部常驻「命格金缕栏」 ==================== */
.fate-ribbon-bar {
  padding-top: 12px;
  border-top: 1px solid color-mix(in srgb, var(--gold) 26%, var(--line-subtle));
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ribbon-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.ribbon-kicker {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 700;
}

.ribbon-chip {
  padding: 3px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-primary);
  font: inherit;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;

  i {
    color: var(--gold);
    font-size: 10px;
  }

  &.is-heroine {
    color: var(--jade);
    i {
      color: var(--jade);
    }
  }

  &:hover {
    border-color: var(--gold);
  }
}

.ribbon-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-left: auto;
}

.ribbon-nav-btn {
  height: 33px;
  padding: 0 13px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: var(--gold);
    color: var(--gold);
  }

  &.is-next {
    border-color: color-mix(in srgb, var(--gold) 62%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 15%, var(--surface-inset));
    color: var(--gold);
  }

  &.is-seal {
    border-color: color-mix(in srgb, var(--gold) 68%, var(--crimson));
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--crimson) 90%, #b8294b),
      color-mix(in srgb, var(--crimson) 72%, #6a1628)
    );
    color: #fff8ee;

    &:hover {
      filter: brightness(1.08);
      color: #fff8ee;
    }
  }
}

/* ==================== 响应式断点（兼容 390px 窄屏，零 vh） ==================== */
@media (max-width: 1024px) {
  .diorama-panel,
  .selector-column,
  .karma-left-column,
  .karma-right-column,
  .heroine-stage-screen,
  .heroine-gallery-column {
    grid-column: span 12;
  }

  .act-two-lower {
    grid-template-columns: minmax(0, 1fr);
  }

  .portrait-gallery-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .preset-bookmark-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .path-banners-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .trait-token-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .almanac-inputs-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .almanac-field.is-era {
    grid-column: span 2;
  }
}

@media (max-width: 520px) {
  .ritual-header {
    gap: 8px;
  }

  .header-subtitle,
  .act-connector {
    display: none;
  }

  .act-stepper {
    width: 100%;
    justify-content: space-between;
  }

  .act-step-btn {
    padding: 4px 7px;
    font-size: 11px;
  }

  .plaque-grid,
  .storm-chip-grid,
  .hero-bio-inputs,
  .foundation-specs-grid,
  .sub-badge-grid,
  .sub-badge-grid.is-martial {
    grid-template-columns: minmax(0, 1fr);
  }

  .curio-cabinet-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }

  .heroine-stage-top {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .heroine-name-badges {
    justify-content: center;
  }

  .cut-token-grid,
  .portrait-gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ribbon-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
