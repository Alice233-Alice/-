<template>
  <div class="opening-creator-workbench">
    <!-- 顶栏：十套奇局签 + 模式与摇签 + 天命均衡印章 -->
    <header class="workbench-topbar">
      <div class="topbar-main-row">
        <div class="topbar-brand">
          <span class="brand-seal" aria-hidden="true">卷</span>
          <div class="brand-copy">
            <h2>山海入世命册</h2>
            <p>四折择定身世、道途、因果与故人，落印即写入开局一</p>
          </div>
        </div>

        <div class="topbar-controls">
          <div class="fate-mode-switch" role="radiogroup" aria-label="命格推演尺度">
            <button
              type="button"
              role="radio"
              :aria-checked="draft.mode === 'balanced'"
              :class="{ active: draft.mode === 'balanced' }"
              @click="draft.mode = 'balanced'"
            >
              天命均衡
            </button>
            <button
              type="button"
              role="radio"
              :aria-checked="draft.mode === 'sandbox'"
              :class="{ active: draft.mode === 'sandbox' }"
              @click="draft.mode = 'sandbox'"
            >
              无拘沙盒
            </button>
          </div>

          <button type="button" class="btn-roll-fate" @click="handleRollFate">
            <i class="fa-solid fa-dice"></i>
            <span>摇签试命</span>
          </button>

          <button
            type="button"
            class="balance-seal-btn"
            :class="balanceToneClass"
            :title="balanceTooltip"
            @click="showBalanceWarnings = !showBalanceWarnings"
          >
            <span class="seal-dot" aria-hidden="true"></span>
            <strong>{{ balanceAssessment.label }}</strong>
            <small>权 {{ balanceAssessment.score >= 0 ? `+${balanceAssessment.score}` : balanceAssessment.score }}</small>
            <i v-if="balanceAssessment.warnings.length" class="fa-solid fa-circle-exclamation"></i>
          </button>
        </div>
      </div>

      <div v-if="showBalanceWarnings && balanceAssessment.warnings.length" class="balance-warning-bar">
        <i class="fa-solid fa-scale-unbalanced"></i>
        <div class="warning-lines">
          <span v-for="(warn, idx) in balanceAssessment.warnings" :key="idx">{{ warn }}</span>
        </div>
      </div>

      <!-- 10 套入世奇局签横向签条 -->
      <div class="preset-ribbon" role="list" aria-label="入世奇局签">
        <button
          v-for="preset in OPENING_SCENARIO_PRESETS"
          :key="preset.id"
          type="button"
          class="scenario-chip"
          :class="{ active: draft.presetId === preset.id }"
          :title="preset.summary"
          @click="handleApplyScenario(preset.id)"
        >
          <strong>{{ preset.name }}</strong>
          <span>{{ preset.tagline }}</span>
        </button>
      </div>
    </header>

    <!-- 移动端分段切换 -->
    <div class="mobile-pane-switch" role="tablist" aria-label="命册分栏切换">
      <button
        type="button"
        role="tab"
        :aria-selected="mobilePane === 'folds'"
        :class="{ active: mobilePane === 'folds' }"
        @click="mobilePane = 'folds'"
      >
        <i class="fa-solid fa-layer-group"></i> 四折择命
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="mobilePane === 'dossier'"
        :class="{ active: mobilePane === 'dossier' }"
        @click="mobilePane = 'dossier'"
      >
        <i class="fa-solid fa-scroll"></i> 入世命牒与司命
      </button>
    </div>

    <!-- 主体双栏 -->
    <div class="workbench-columns">
      <!-- 左栏：四折画笺 -->
      <div class="folds-column" :class="{ 'is-hidden-mobile': mobilePane !== 'folds' }">
        <!-- 第一折 · 落子山海 -->
        <section class="folio-card">
          <header class="folio-head">
            <div class="folio-title">
              <span class="folio-index">第一折</span>
              <h3>落子山海</h3>
            </div>
            <div class="folio-head-actions">
              <button type="button" class="btn-atlas-open" @click="atlasPickerOpen = true">
                <i class="fa-solid fa-map-location-dot"></i>
                <span>展卷皇舆选点</span>
              </button>
              <button
                type="button"
                class="lock-slot-btn"
                :class="{ locked: locks.birthplace }"
                :title="locks.birthplace ? '已锁定落脚之地，摇签时保持不变' : '锁定落脚之地'"
                @click="toggleLock('birthplace')"
              >
                <i class="fa-solid" :class="locks.birthplace ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁地</span>
              </button>
            </div>
          </header>

          <!-- 四界与域筛 -->
          <div class="filter-strip">
            <button
              v-for="planeOpt in PLANE_OPTIONS"
              :key="planeOpt.id"
              type="button"
              class="filter-pill"
              :class="{ active: activePlaneFilter === planeOpt.id }"
              @click="selectPlaneFilter(planeOpt.id)"
            >
              {{ planeOpt.label }}
            </button>
          </div>
          <div class="filter-strip is-sub">
            <button
              type="button"
              class="filter-pill is-sm"
              :class="{ active: activeDomainFilter === 'ALL' }"
              @click="activeDomainFilter = 'ALL'"
            >
              全界（{{ planeBirthplaces.length }}）
            </button>
            <button
              v-for="dom in availableDomains"
              :key="dom"
              type="button"
              class="filter-pill is-sm"
              :class="{ active: activeDomainFilter === dom }"
              @click="activeDomainFilter = dom"
            >
              {{ dom }}
            </button>
          </div>

          <div v-if="draft.customLocationName" class="custom-atlas-banner">
            <i class="fa-solid fa-location-crosshairs"></i>
            <span>已从皇舆亲点落脚：<strong>{{ draft.customLocationName }}</strong></span>
            <button type="button" class="btn-clear-custom" @click="clearCustomAtlasLocation">改回名录</button>
          </div>

          <!-- 风物名录卡 -->
          <div class="birthplace-grid">
            <button
              v-for="bp in filteredBirthplaces"
              :key="bp.id"
              type="button"
              class="select-card"
              :class="{ selected: draft.birthplaceId === bp.id && !draft.customLocationName }"
              @click="selectBirthplace(bp)"
            >
              <div class="card-top">
                <strong>{{ bp.shortName }}</strong>
                <span class="meta-badge">{{ bp.domain }}</span>
              </div>
              <p class="card-desc">{{ bp.summary }}</p>
              <div class="card-foot">
                <span>{{ bp.locationType }} · 险{{ bp.danger }}</span>
                <span v-if="bp.supportsMortal" class="mortal-ok">宜凡俗</span>
              </div>
            </button>
          </div>

          <!-- 原生身份与门庭 -->
          <div class="sub-block">
            <div class="sub-head">
              <strong>原生身份与门庭</strong>
              <button
                type="button"
                class="lock-slot-btn"
                :class="{ locked: locks.identity }"
                :title="locks.identity ? '已锁定出身门庭' : '锁定出身门庭'"
                @click="toggleLock('identity')"
              >
                <i class="fa-solid" :class="locks.identity ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁身</span>
              </button>
            </div>
            <div class="filter-strip is-sub">
              <button
                v-for="grp in IDENTITY_GROUP_TABS"
                :key="grp.id"
                type="button"
                class="filter-pill is-sm"
                :class="{ active: identityGroupTab === grp.id }"
                @click="identityGroupTab = grp.id"
              >
                {{ grp.label }}
              </button>
            </div>
            <div class="identity-grid">
              <button
                v-for="item in filteredIdentities"
                :key="item.id"
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.identityId === item.id }"
                @click="selectIdentity(item)"
              >
                <div class="card-top">
                  <strong>{{ item.name }}</strong>
                  <span class="camp-tag" :class="`camp-${item.camp}`">{{ item.camp }}</span>
                </div>
                <p class="card-desc">{{ item.summary }}</p>
              </button>
            </div>
          </div>

          <!-- 姓名与骨龄 -->
          <div class="inline-fields-row">
            <label class="inline-field">
              <span>本尊名讳</span>
              <input v-model.trim="draft.protagonistName" type="text" placeholder="{{user}}" />
            </label>
            <label class="inline-field is-age">
              <span>入世骨龄（岁）</span>
              <input v-model.number="draft.age" type="number" min="12" max="9999" />
            </label>
          </div>
        </section>

        <!-- 第二折 · 道途心象 -->
        <section class="folio-card">
          <header class="folio-head">
            <div class="folio-title">
              <span class="folio-index">第二折</span>
              <h3>道途心象</h3>
            </div>
            <div class="folio-head-actions">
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
          </header>

          <!-- 三途切换 -->
          <div class="path-switch-row" role="radiogroup" aria-label="入世道途">
            <button
              v-for="p in PATH_OPTIONS"
              :key="p.id"
              type="button"
              role="radio"
              class="path-tab-btn"
              :aria-checked="draft.pathCategory === p.id"
              :class="{ active: draft.pathCategory === p.id }"
              @click="selectPathCategory(p.id)"
            >
              <i :class="p.icon"></i>
              <strong>{{ p.label }}</strong>
              <small>{{ p.desc }}</small>
            </button>
          </div>

          <!-- 境界或阶位卡 -->
          <div class="sub-block">
            <div class="sub-head"><strong>初始境界与阶位</strong></div>
            <div class="tier-grid">
              <button
                v-for="tier in visibleRealmTiers"
                :key="tier.id"
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.realmTierId === tier.id }"
                @click="selectRealmTier(tier)"
              >
                <div class="card-top">
                  <strong>{{ tier.label }}</strong>
                  <span class="meta-badge">{{ tier.level > 0 ? `${tier.level}阶` : '零阶凡躯' }}</span>
                </div>
                <p class="card-desc">{{ tier.summary }}</p>
              </button>
            </div>
          </div>

          <!-- 仙途灵根 / 凡武五路 / 红尘凡躯说明 -->
          <div v-if="draft.pathCategory === 'immortal'" class="sub-block">
            <div class="sub-head"><strong>先天灵根与道基</strong></div>
            <div class="root-grid">
              <button
                v-for="root in OPENING_IMMORTAL_ROOTS"
                :key="root.id"
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.immortalRootId === root.id }"
                @click="draft.immortalRootId = root.id; draft.presetId = null"
              >
                <div class="card-top">
                  <strong>{{ root.name }}</strong>
                  <span class="meta-badge">{{ root.grade }}灵根</span>
                </div>
                <p class="card-desc">{{ root.summary }}</p>
              </button>
            </div>
          </div>

          <div v-else-if="draft.pathCategory === 'mortal_martial'" class="sub-block">
            <div class="sub-head"><strong>五大凡武路数</strong></div>
            <div class="root-grid">
              <button
                v-for="mp in OPENING_MARTIAL_PATHS"
                :key="mp.id"
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.martialPathId === mp.id }"
                @click="draft.martialPathId = mp.id; draft.presetId = null"
              >
                <div class="card-top">
                  <strong>{{ mp.name }}</strong>
                  <span class="meta-badge">{{ mp.styleLabel }} · {{ mp.tier }}</span>
                </div>
                <p class="card-desc">{{ mp.summary }}</p>
                <small class="cost-note">代价：{{ mp.costNote }}</small>
              </button>
            </div>
          </div>

          <p v-else class="pure-mortal-note">
            红尘凡躯以零阶无灵根入世，不修仙诀亦不练内劲，凭书契筹谋、市井人情与临机决断立身山海。
          </p>

          <!-- 道种心象与道伤忌讳（八角印签） -->
          <div class="traits-block">
            <div class="sub-head">
              <strong>道种心象（最多择 2 项）</strong>
              <small>已选 {{ draft.daoSeedIds.length }} / 2</small>
            </div>
            <div class="octagon-chip-wrap">
              <button
                v-for="seed in OPENING_DAO_SEEDS"
                :key="seed.id"
                type="button"
                class="octagon-chip is-seed"
                :class="{ selected: draft.daoSeedIds.includes(seed.id) }"
                :title="seed.summary"
                @click="toggleTrait('dao_seed', seed.id)"
              >
                <strong>{{ seed.name }}</strong>
                <span>{{ seed.summary }}</span>
              </button>
            </div>

            <div class="sub-head">
              <strong>道伤忌讳（0 至 2 项）</strong>
              <small>已选 {{ draft.daoScarIds.length }} / 2</small>
            </div>
            <div class="octagon-chip-wrap">
              <button
                v-for="scar in OPENING_DAO_SCARS"
                :key="scar.id"
                type="button"
                class="octagon-chip is-scar"
                :class="{ selected: draft.daoScarIds.includes(scar.id) }"
                :title="scar.summary"
                @click="toggleTrait('dao_scar', scar.id)"
              >
                <strong>{{ scar.name }}</strong>
                <span>{{ scar.summary }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- 第三折 · 因果风眼 -->
        <section class="folio-card">
          <header class="folio-head">
            <div class="folio-title">
              <span class="folio-index">第三折</span>
              <h3>因果风眼</h3>
            </div>
            <div class="folio-head-actions">
              <button type="button" class="lock-slot-btn" :class="{ locked: locks.relic }" @click="toggleLock('relic')">
                <i class="fa-solid" :class="locks.relic ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁秘物</span>
              </button>
              <button type="button" class="lock-slot-btn" :class="{ locked: locks.stormEye }" @click="toggleLock('stormEye')">
                <i class="fa-solid" :class="locks.stormEye ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁风眼</span>
              </button>
            </div>
          </header>

          <!-- 半盲盒因果物 -->
          <div class="sub-block">
            <div class="sub-head">
              <strong>随身因果物（仅现表象与异感，暗扣待入局自探）</strong>
            </div>
            <div class="relic-grid">
              <button
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.relicId === null }"
                @click="draft.relicId = null; draft.presetId = null"
              >
                <div class="card-top"><strong>空袖入世</strong><span class="meta-badge">无奇物</span></div>
                <p class="card-desc">不携旧物暗扣，两袖清风踏入尘世。</p>
              </button>
              <button
                v-for="relic in OPENING_KARMIC_RELICS"
                :key="relic.id"
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.relicId === relic.id }"
                @click="draft.relicId = relic.id; draft.presetId = null"
              >
                <div class="card-top">
                  <strong>{{ relic.name }}</strong>
                  <span class="meta-badge">{{ relic.rank }}</span>
                </div>
                <p class="card-desc">{{ relic.appearance }}</p>
                <small class="anomaly-hint">触感异象：{{ relic.anomaly }}</small>
              </button>
            </div>
          </div>

          <!-- 山海风眼 -->
          <div class="sub-block">
            <div class="sub-head"><strong>入局山海风眼</strong></div>
            <div class="storm-grid">
              <button
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.stormEyeId === null }"
                @click="draft.stormEyeId = null; draft.presetId = null"
              >
                <div class="card-top"><strong>风平浪静</strong><span class="meta-badge">常态</span></div>
                <p class="card-desc">不预设天象异变，自寻常烟火中徐徐启程。</p>
              </button>
              <button
                v-for="storm in OPENING_STORM_EYES"
                :key="storm.id"
                type="button"
                class="select-card is-compact"
                :class="{ selected: draft.stormEyeId === storm.id }"
                @click="draft.stormEyeId = storm.id; draft.presetId = null"
              >
                <div class="card-top">
                  <strong>{{ storm.name }}</strong>
                  <span class="meta-badge">{{ storm.stage }} · {{ storm.locationLabel }}</span>
                </div>
                <p class="card-desc">{{ storm.summary }}</p>
              </button>
            </div>
          </div>

          <!-- 岁时时辰与入世心愿附言 -->
          <div class="clock-wish-row">
            <div class="clock-fields">
              <label class="inline-field">
                <span>纪元</span>
                <input v-model.trim="draft.clock.纪元" type="text" />
              </label>
              <label class="inline-field is-num">
                <span>年</span>
                <input v-model.number="draft.clock.年份" type="number" min="1" />
              </label>
              <label class="inline-field is-num">
                <span>月</span>
                <input v-model.number="draft.clock.月份" type="number" min="1" max="12" />
              </label>
              <label class="inline-field is-num">
                <span>日</span>
                <input v-model.number="draft.clock.日期" type="number" min="1" max="30" />
              </label>
              <label class="inline-field">
                <span>时辰</span>
                <select v-model="draft.clock.时辰">
                  <option v-for="shichen in SHICHEN_OPTIONS" :key="shichen" :value="shichen">{{ shichen }}</option>
                </select>
              </label>
            </div>
            <label class="inline-field is-wish">
              <span>入世心愿附言（供司命起笔参酌）</span>
              <input
                v-model.trim="draft.wishNote"
                type="text"
                maxlength="120"
                placeholder="例如：雨夜茶肆初逢，先查清旧案再定去留"
              />
            </label>
          </div>
        </section>

        <!-- 第四折 · 红尘故人 -->
        <section class="folio-card">
          <header class="folio-head">
            <div class="folio-title">
              <span class="folio-index">第四折</span>
              <h3>红尘故人</h3>
            </div>
            <div class="folio-head-actions">
              <button type="button" class="lock-slot-btn" :class="{ locked: locks.heroine }" @click="toggleLock('heroine')">
                <i class="fa-solid" :class="locks.heroine ? 'fa-lock' : 'fa-lock-open'"></i>
                <span>锁故人</span>
              </button>
            </div>
          </header>

          <div class="heroine-grid">
            <button
              type="button"
              class="heroine-card is-solo"
              :class="{ selected: draft.heroineName === null }"
              @click="draft.heroineName = null; draft.presetId = null"
            >
              <div class="solo-icon"><i class="fa-solid fa-person-walking"></i></div>
              <div class="heroine-card-copy">
                <strong>独行入世</strong>
                <small>暂不携红颜同行</small>
                <p>一切红尘邂逅留待行路之后自然触发。</p>
              </div>
            </button>

            <button
              v-for="h in sortedHeroines"
              :key="h.name"
              type="button"
              class="heroine-card"
              :class="{ selected: draft.heroineName === h.name, 'is-affinity': isHeroineAffinity(h) }"
              @click="selectHeroine(h)"
            >
              <img
                v-if="heroinePortraitMap[h.name]"
                class="heroine-avatar"
                :src="heroinePortraitMap[h.name]"
                :alt="h.name"
                loading="lazy"
              />
              <div class="heroine-card-copy">
                <div class="heroine-name-row">
                  <strong>{{ h.name }}</strong>
                  <span v-if="isHeroineAffinity(h)" class="affinity-badge">同域亲和</span>
                </div>
                <small>{{ h.title }} · {{ h.homeDomain }}</small>
                <p>{{ h.summary }}</p>
                <span class="mortal-hint-line">{{ h.mortalHint }}</span>
              </div>
            </button>
          </div>

          <div v-if="draft.heroineName" class="sub-block">
            <div class="sub-head"><strong>初逢因果切口（与 {{ draft.heroineName }}）</strong></div>
            <div class="cut-chip-wrap">
              <button
                v-for="cut in OPENING_HEROINE_CUTS"
                :key="cut.id"
                type="button"
                class="cut-chip"
                :class="{ selected: draft.heroineCutId === cut.id }"
                @click="draft.heroineCutId = cut.id; draft.presetId = null"
              >
                <strong>{{ cut.label }}</strong>
                <small>{{ cut.relation }} · 初始好感 {{ cut.favor >= 0 ? `+${cut.favor}` : cut.favor }}</small>
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- 右栏：常驻古籍命牒 + AI 司命开篇舱 -->
      <div class="dossier-column" :class="{ 'is-hidden-mobile': mobilePane !== 'dossier' }">
        <OpeningFateDossierPane :draft="draft" :synthesized="synthesized" @applied="emit('applied')" />
      </div>
    </div>

    <!-- 皇舆选点弹窗 -->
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
import { computed, ref } from 'vue';
import { resolveCompanionPortrait } from '../character-assets';
import {
  applyScenarioPreset,
  assessFateBalance,
  createDraftFromCurrentState,
  findBirthplaceById,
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
} from '../opening-creator';
import { useDataStore } from '../store';
import OpeningAtlasPickerModal, { type OpeningAtlasPickResult } from './OpeningAtlasPickerModal.vue';
import OpeningFateDossierPane from './OpeningFateDossierPane.vue';

const emit = defineEmits<{
  (event: 'applied'): void;
}>();

const store = useDataStore();

const PLANE_OPTIONS: ReadonlyArray<{ id: CosmosPlane; label: string }> = [
  { id: 'surface', label: '山海表界' },
  { id: 'sky', label: '苍穹九霄' },
  { id: 'subterranean', label: '九渊地脉' },
  { id: 'underworld', label: '九泉幽界' },
];

type IdentityGroupTab = 'recommended' | OpeningIdentityGroup;
const IDENTITY_GROUP_TABS: ReadonlyArray<{ id: IdentityGroupTab; label: string }> = [
  { id: 'recommended', label: '此地适配' },
  { id: 'sect_thirty', label: '三十宗门' },
  { id: 'mortal_polity', label: '五域凡俗' },
  { id: 'martial_order', label: '武林门庭' },
  { id: 'cross_plane_native', label: '跨界奇身' },
];

const PATH_OPTIONS: ReadonlyArray<{
  id: OpeningPathCategory;
  label: string;
  desc: string;
  icon: string;
}> = [
  { id: 'immortal', label: '仙途求道', desc: '灵根吐纳，步入长生', icon: 'fa-solid fa-yin-yang' },
  { id: 'mortal_martial', label: '凡武争锋', desc: '零阶武骨，以武叩关', icon: 'fa-solid fa-khanda' },
  { id: 'pure_mortal', label: '红尘凡躯', desc: '凡胎俗身，烟火立命', icon: 'fa-solid fa-feather-pointed' },
];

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
const locks = ref<FateSlotLocks>({});
const mobilePane = ref<'folds' | 'dossier'>('folds');
const atlasPickerOpen = ref(false);
const showBalanceWarnings = ref(false);
const activePlaneFilter = ref<CosmosPlane>(draft.value.plane);
const activeDomainFilter = ref<string>('ALL');
const identityGroupTab = ref<IdentityGroupTab>('recommended');

const currentBirthplace = computed<OpeningBirthplaceSpec | undefined>(
  () => findBirthplaceById(draft.value.birthplaceId) ?? OPENING_BIRTHPLACES[0],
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
  if (activeDomainFilter.value === 'ALL') return planeBirthplaces.value;
  return planeBirthplaces.value.filter(item => item.domain === activeDomainFilter.value);
});

const filteredIdentities = computed<readonly OpeningIdentitySpec[]>(() => {
  if (identityGroupTab.value === 'recommended') {
    const poiId = draft.value.customPoiId || currentBirthplace.value?.poiId;
    const matched = getIdentitiesForBirthplace(draft.value.birthplaceId, poiId);
    if (matched.length > 0) return matched;
    return OPENING_IDENTITIES.filter(item => item.plane === draft.value.plane).slice(0, 12);
  }
  return OPENING_IDENTITIES.filter(item => item.group === identityGroupTab.value);
});

const visibleRealmTiers = computed<readonly OpeningRealmTierSpec[]>(() => {
  if (draft.value.mode === 'sandbox') return OPENING_REALM_TIERS;
  return OPENING_REALM_TIERS.filter(item => item.pathCategory === draft.value.pathCategory);
});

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

const synthesized = computed(() => synthesizeOpeningState(draft.value));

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

const toggleTrait = (kind: 'dao_seed' | 'dao_scar', id: string) => {
  const list = kind === 'dao_seed' ? draft.value.daoSeedIds : draft.value.daoScarIds;
  const idx = list.indexOf(id);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    if (list.length >= 2) list.shift();
    list.push(id);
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
};

const handleRollFate = () => {
  const next = rollOpeningFate(draft.value, { mode: draft.value.mode, locks: locks.value });
  draft.value = next;
  activePlaneFilter.value = next.plane;
  activeDomainFilter.value = 'ALL';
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
.opening-creator-workbench {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.workbench-topbar {
  box-sizing: border-box;
  min-width: 0;
  padding: 14px 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 1px solid var(--paper-border, var(--line-strong));
  border-radius: var(--radius-md, 12px);
  background: var(--paper-surface, var(--surface-raised));
  box-shadow: var(--card-shadow, 0 8px 22px rgba(0, 0, 0, 0.16));
}

.topbar-main-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.topbar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-seal {
  width: 32px;
  height: 32px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--crimson) 72%, var(--gold));
  border-radius: 4px;
  background: color-mix(in srgb, var(--crimson) 84%, #6f1a1a);
  color: #fff8ee;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 16px;
  font-weight: 700;
}

.brand-copy {
  min-width: 0;

  h2 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 17px;
    line-height: 1.2;
  }

  p {
    margin: 2px 0 0;
    color: var(--text-secondary);
    font-size: 11.5px;
  }
}

.topbar-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.fate-mode-switch {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);

  button {
    padding: 4px 10px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill, 999px);
    color: var(--text-secondary);
    background: transparent;
    font: inherit;
    font-size: 11.5px;
    cursor: pointer;
    transition: all 0.16s ease;

    &.active {
      border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
      color: var(--gold);
      background: var(--button-active);
      font-weight: 600;
    }
  }
}

.btn-roll-fate,
.balance-seal-btn,
.btn-atlas-open,
.lock-slot-btn,
.filter-pill,
.btn-clear-custom {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font: inherit;
  cursor: pointer;
  transition: all 0.16s ease;
}

.btn-roll-fate {
  height: 30px;
  padding: 0 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 58%, var(--line-strong));
  border-radius: var(--radius-pill, 999px);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  font-size: 12px;
  font-weight: 600;

  &:hover {
    background: var(--button-hover);
    border-color: var(--gold);
  }
}

.balance-seal-btn {
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  font-size: 11.5px;

  .seal-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--jade);
  }

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
  }

  &.tone-high .seal-dot {
    background: var(--gold);
  }
  &.tone-low .seal-dot,
  &.tone-warn .seal-dot {
    background: var(--semantic-warning);
  }
  &.tone-warn {
    border-color: color-mix(in srgb, var(--semantic-warning) 52%, var(--line-subtle));
    color: var(--semantic-warning);
  }
}

.balance-warning-bar {
  padding: 8px 11px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border: 1px solid color-mix(in srgb, var(--semantic-warning) 44%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--semantic-warning) 10%, var(--surface-inset));
  color: var(--text-primary);
  font-size: 11.5px;
  line-height: 1.5;

  i {
    margin-top: 2px;
    color: var(--semantic-warning);
  }

  .warning-lines {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
}

.preset-ribbon {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
}

.scenario-chip {
  flex: 0 0 auto;
  max-width: 210px;
  padding: 6px 11px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  text-align: left;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 74%, transparent);
  color: var(--text-primary);
  font: inherit;
  cursor: pointer;
  transition: all 0.16s ease;

  strong {
    color: var(--text-accent);
    font-size: 12px;
    white-space: nowrap;
  }

  span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-secondary);
    font-size: 10.5px;
  }

  &:hover {
    border-color: var(--line-strong);
    background: var(--button-hover);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));

    strong {
      color: var(--gold);
    }
  }
}

.mobile-pane-switch {
  display: none;
}

.workbench-columns {
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(320px, 0.96fr);
  align-items: start;
  gap: 16px;
}

.folds-column,
.dossier-column {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dossier-column {
  position: sticky;
  top: 8px;
}

.folio-card {
  box-sizing: border-box;
  min-width: 0;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--paper-border, var(--line-subtle));
  border-radius: var(--radius-md, 12px);
  background: var(--paper-surface, var(--surface-raised));
  box-shadow: var(--card-shadow, 0 8px 20px rgba(0, 0, 0, 0.14));
}

.folio-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 9px;
  border-bottom: 1px solid var(--line-subtle);
}

.folio-title {
  display: flex;
  align-items: center;
  gap: 8px;

  h3 {
    margin: 0;
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 15.5px;
  }
}

.folio-index {
  padding: 2px 7px;
  border: 1px solid color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
  border-radius: 4px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, transparent);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 10.5px;
  font-weight: 700;
}

.folio-head-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.btn-atlas-open {
  height: 28px;
  padding: 0 11px;
  border: 1px solid color-mix(in srgb, var(--jade) 58%, var(--line-strong));
  border-radius: var(--radius-pill, 999px);
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, var(--surface-inset));
  font-size: 11.5px;
  font-weight: 600;

  &:hover {
    background: color-mix(in srgb, var(--jade) 24%, var(--surface-inset));
  }
}

.lock-slot-btn {
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  font-size: 10.5px;

  &:hover {
    border-color: var(--line-strong);
    color: var(--text-primary);
  }

  &.locked {
    border-color: color-mix(in srgb, var(--gold) 55%, var(--line-subtle));
    color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  }
}

.filter-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-pill {
  padding: 4px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  font-size: 11.5px;

  &.is-sm {
    padding: 3px 9px;
    font-size: 11px;
  }

  &:hover {
    border-color: var(--line-strong);
    color: var(--text-primary);
  }

  &.active {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--button-active);
    font-weight: 600;
  }
}

.custom-atlas-banner {
  padding: 8px 11px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border: 1px solid color-mix(in srgb, var(--jade) 48%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--jade) 10%, var(--surface-inset));
  color: var(--text-primary);
  font-size: 12px;

  i {
    color: var(--jade);
  }

  strong {
    color: var(--gold);
  }
}

.btn-clear-custom {
  margin-left: auto;
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: 6px;
  color: var(--text-secondary);
  background: var(--surface-raised);
  font-size: 11px;
}

.birthplace-grid,
.identity-grid,
.tier-grid,
.root-grid,
.relic-grid,
.storm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 8px;
}

.birthplace-grid,
.identity-grid {
  max-height: 268px;
  overflow-y: auto;
  padding-right: 3px;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
}

.select-card {
  box-sizing: border-box;
  min-width: 0;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: left;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  color: var(--text-primary);
  font: inherit;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--line-strong);
    background: var(--button-hover);
  }

  &.selected {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 13%, var(--surface-inset));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 36%, transparent);
  }
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;

  strong {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-accent);
    font-size: 12.5px;
  }
}

.meta-badge,
.camp-tag,
.mortal-ok,
.affinity-badge {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--radius-pill, 999px);
  font-size: 10px;
  white-space: nowrap;
}

.meta-badge {
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-raised) 76%, transparent);
}

.camp-tag {
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, transparent);

  &.camp-魔 {
    color: var(--semantic-danger);
    background: color-mix(in srgb, var(--semantic-danger) 14%, transparent);
  }
  &.camp-俗 {
    color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, transparent);
  }
}

.card-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 10px;
}

.mortal-ok,
.affinity-badge {
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, transparent);
}

.anomaly-hint,
.cost-note {
  color: var(--gold-soft);
  font-size: 10.5px;
  line-height: 1.35;
}

.sub-block,
.traits-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sub-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  strong {
    color: var(--text-accent);
    font-size: 12px;
  }

  small {
    color: var(--text-secondary);
    font-size: 11px;
  }
}

.inline-fields-row,
.clock-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
}

.clock-wish-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.inline-field {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;

  span {
    color: var(--text-secondary);
    font-size: 11px;
  }

  input,
  select {
    box-sizing: border-box;
    width: 100%;
    height: 32px;
    padding: 0 9px;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 8px);
    background: color-mix(in srgb, var(--surface-inset) 86%, transparent);
    color: var(--text-primary);
    font: inherit;
    font-size: 12px;

    &:focus {
      outline: none;
      border-color: var(--gold);
    }
  }
}

.path-switch-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.path-tab-btn {
  padding: 10px 9px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  color: var(--text-secondary);
  font: inherit;
  cursor: pointer;
  transition: all 0.16s ease;

  i {
    color: var(--gold-soft);
    font-size: 14px;
  }
  strong {
    color: var(--text-primary);
    font-size: 12.5px;
  }
  small {
    font-size: 10.5px;
    text-align: center;
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));

    i,
    strong {
      color: var(--gold);
    }
  }
}

.pure-mortal-note {
  margin: 0;
  padding: 9px 11px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm, 8px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
  font-size: 11.5px;
  line-height: 1.55;
}

.octagon-chip-wrap {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
  gap: 7px;
}

.octagon-chip {
  padding: 8px 11px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
  border: 1px solid var(--line-subtle);
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
  color: var(--text-primary);
  font: inherit;
  cursor: pointer;
  transition: all 0.15s ease;

  strong {
    font-size: 12px;
    color: var(--text-accent);
  }
  span {
    color: var(--text-secondary);
    font-size: 10.5px;
    line-height: 1.35;
  }

  &.is-seed.selected {
    background: color-mix(in srgb, var(--jade) 22%, var(--surface-inset));
    border-color: var(--jade);
    strong {
      color: var(--jade);
    }
  }

  &.is-scar.selected {
    background: color-mix(in srgb, var(--semantic-danger) 18%, var(--surface-inset));
    border-color: var(--semantic-danger);
    strong {
      color: var(--semantic-danger);
    }
  }
}

.heroine-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
  max-height: 310px;
  overflow-y: auto;
  padding-right: 3px;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
}

.heroine-card {
  box-sizing: border-box;
  min-width: 0;
  padding: 8px 9px;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  text-align: left;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  color: var(--text-primary);
  font: inherit;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--line-strong);
    background: var(--button-hover);
  }

  &.selected {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 13%, var(--surface-inset));
  }
}

.heroine-avatar,
.solo-icon {
  width: 44px;
  height: 56px;
  flex: none;
  border-radius: 6px;
  border: 1px solid var(--line-subtle);
}

.heroine-avatar {
  object-fit: cover;
  object-position: top center;
}

.solo-icon {
  display: grid;
  place-items: center;
  color: var(--gold-soft);
  background: color-mix(in srgb, var(--surface-raised) 76%, transparent);
  font-size: 16px;
}

.heroine-card-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  small {
    color: var(--text-secondary);
    font-size: 10.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 10.5px;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.heroine-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;

  strong {
    color: var(--text-accent);
    font-size: 12.5px;
  }
}

.mortal-hint-line {
  color: var(--gold-soft);
  font-size: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cut-chip-wrap {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 7px;
}

.cut-chip {
  padding: 7px 9px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  color: var(--text-primary);
  font: inherit;
  cursor: pointer;

  strong {
    color: var(--text-accent);
    font-size: 11.5px;
  }
  small {
    color: var(--text-secondary);
    font-size: 10px;
  }

  &.selected {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
    strong {
      color: var(--gold);
    }
  }
}

@media screen and (max-width: 900px) {
  .mobile-pane-switch {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
    padding: 3px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm, 8px);
    background: var(--paper-surface, var(--surface-raised));

    button {
      min-height: 34px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border: 1px solid transparent;
      border-radius: 6px;
      color: var(--text-secondary);
      background: transparent;
      font: inherit;
      font-size: 12px;
      cursor: pointer;

      &.active {
        border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
        color: var(--gold);
        background: var(--button-active);
        font-weight: 600;
      }
    }
  }

  .workbench-columns {
    grid-template-columns: minmax(0, 1fr);
  }

  .dossier-column {
    position: static;
  }

  .is-hidden-mobile {
    display: none;
  }

  .path-switch-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
