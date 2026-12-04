<template>
  <section class="journey-panel" data-affairs-section="journeys" :data-affairs-id="journeys.currentId" tabindex="-1">
    <header class="journey-heading">
      <div>
        <span class="eyebrow">山河未尽 · 去处由心</span>
        <h2><i class="fa-solid fa-compass"></i>寻途与行旅</h2>
      </div>
      <button
        type="button"
        class="quiet-button"
        :disabled="journeys.disabled"
        @click="journeys.panelOpen = !journeys.panelOpen"
      >
        <i class="fa-solid fa-feather-pointed"></i>{{ journeys.panelOpen ? '收起寻途' : '寻一段远途' }}
      </button>
    </header>

    <section v-if="!journeys.current && !journeys.panelOpen" class="journey-portal-banner" aria-label="山河引灯门户">
      <svg
        class="portal-astrolabe"
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="110" cy="110" r="98" stroke="currentColor" stroke-width="1" stroke-dasharray="4 6" />
        <circle cx="110" cy="110" r="76" stroke="currentColor" stroke-width="1.2" />
        <circle cx="110" cy="110" r="48" stroke="currentColor" stroke-width="0.9" stroke-dasharray="2 5" />
        <circle cx="110" cy="110" r="14" stroke="currentColor" stroke-width="1.2" />
        <path d="M110 8V212M8 110H212M38 38L182 182M182 38L38 182" stroke="currentColor" stroke-width="0.8" />
        <polygon points="110,20 121,98 200,110 121,122 110,200 99,122 20,110 99,98" stroke="currentColor" stroke-width="1" />
      </svg>

      <div class="portal-inner">
        <div class="portal-top">
          <span class="portal-eyebrow">✦ 山河未尽 · 去处由心</span>
          <button
            v-if="journeys.settledEchoes.length > 0"
            type="button"
            class="echo-drawer-toggle"
            :aria-expanded="echoesOpen"
            @click="echoesOpen = !echoesOpen"
          >
            <i class="fa-solid fa-stamp"></i>
            <span>已留 {{ journeys.settledEchoes.length }} 段山海余响</span>
            <i :class="echoesOpen ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"></i>
          </button>
        </div>

        <div v-if="echoesOpen && journeys.settledEchoes.length" class="portal-echoes-drawer">
          <article v-for="item in journeys.settledEchoes" :key="item.id" class="portal-echo-item">
            <div class="portal-echo-head">
              <strong>{{ item.title || item.name }}</strong>
              <span v-if="item.title && item.title !== item.name" class="echo-origin-name">{{ item.name }}</span>
              <span v-for="name in item.companions" :key="name" class="companion-pill">{{ name }}</span>
              <button
                type="button"
                class="quiet-button echo-open-btn"
                :disabled="journeys.disabled"
                @click="journeys.track(item.id)"
              >
                重温此卷
              </button>
            </div>
            <p v-if="item.echo" class="portal-echo-quote">{{ item.echo }}</p>
          </article>
        </div>

        <p class="portal-lead">{{ portalLeadCopy }}</p>

        <div class="portal-gates">
          <article class="gate-card gate-free">
            <button type="button" class="gate-main-trigger" :disabled="journeys.disabled" @click="openPortalTab('free')">
              <span class="gate-kicker"><i class="fa-solid fa-compass"></i>即时问路</span>
              <h3>随心寻途 · 即时问路</h3>
              <p>循当下地界、在场故人与心头念想，即刻点菜推演三折专属去路。</p>
            </button>
            <div class="portal-presets" aria-label="快捷寻途预设">
              <button
                type="button"
                class="preset-chip preset-companion"
                :disabled="journeys.disabled"
                @click="launchQuickPreset('携侣同游')"
              >
                <i class="fa-solid fa-heart"></i>携侣同游
              </button>
              <button
                type="button"
                class="preset-chip"
                :disabled="journeys.disabled"
                @click="launchQuickPreset('奇案诡事')"
              >
                <i class="fa-solid fa-magnifying-glass"></i>奇案诡事
              </button>
              <button
                type="button"
                class="preset-chip"
                :disabled="journeys.disabled"
                @click="launchQuickPreset('江湖恩仇')"
              >
                <i class="fa-solid fa-khanda"></i>江湖恩仇
              </button>
              <button
                type="button"
                class="preset-chip"
                :disabled="journeys.disabled"
                @click="launchQuickPreset('红尘立业')"
              >
                <i class="fa-solid fa-shop"></i>红尘立业
              </button>
            </div>
          </article>

          <article class="gate-card gate-cloud">
            <button type="button" class="gate-main-trigger" :disabled="journeys.disabled" @click="openPortalTab('cloud')">
              <span class="gate-kicker"><i class="fa-solid fa-book-open"></i>藏书奇谭</span>
              <h3>云端故事 · 藏书奇谭</h3>
              <p>翻阅作者编撰的五维奇谭故事库，亦可将心仪提案转入工坊精修发布。</p>
            </button>
            <div class="gate-cloud-foot">
              <button type="button" class="journey-button" :disabled="journeys.disabled" @click="openPortalTab('cloud')">
                步入藏书阁<i class="fa-solid fa-angle-right"></i>
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>

    <p v-if="journeys.error" class="journey-error" role="alert">{{ journeys.error }}</p>

    <div v-if="journeys.panelOpen" class="journey-picker">
      <nav class="picker-tabs" aria-label="寻途方式">
        <button type="button" :aria-pressed="pickerTab === 'free'" @click="pickerTab = 'free'">
          <i class="fa-solid fa-compass"></i>随心寻途
        </button>
        <button type="button" :aria-pressed="pickerTab === 'cloud'" @click="pickerTab = 'cloud'">
          <i class="fa-solid fa-book-open"></i>云端故事
        </button>
      </nav>

      <div v-if="pickerTab === 'free'" class="seeking-surface">
        <div class="seeking-compass" aria-label="寻途罗盘">
          <div class="compass-row">
            <div class="compass-label">
              <span>同行席</span>
              <small>{{ journeys.selectedCompanions.length }} / 2</small>
            </div>
            <div class="compass-pills">
              <button
                type="button"
                class="compass-pill"
                :aria-pressed="journeys.selectedCompanions.length === 0"
                :disabled="journeys.seeking"
                @click="journeys.clearCompanions()"
              >
                <i class="fa-solid fa-person-walking"></i>独行问路
              </button>
              <button
                v-for="comp in journeys.availableCompanions"
                :key="comp.name"
                type="button"
                class="compass-pill companion-seat"
                :class="{ 'is-present': comp.present }"
                :aria-pressed="journeys.selectedCompanions.includes(comp.name)"
                :disabled="
                  journeys.seeking ||
                  (!journeys.selectedCompanions.includes(comp.name) && journeys.selectedCompanions.length >= 2)
                "
                @click="journeys.toggleCompanion(comp.name)"
              >
                <span v-if="comp.present" class="present-dot" aria-hidden="true"></span>
                <span>{{ comp.name }}</span>
                <small>{{ comp.present ? '在场' : comp.relation || comp.realm }}</small>
              </button>
            </div>
          </div>

          <div class="compass-row">
            <div class="compass-label">
              <span>戏味签</span>
              <small v-if="activeToneDesc">{{ activeToneDesc }}</small>
            </div>
            <div class="compass-pills">
              <button
                v-for="tone in JOURNEY_TONES"
                :key="tone.value"
                type="button"
                class="compass-pill"
                :title="tone.desc"
                :aria-pressed="journeys.inspiration === tone.value"
                :disabled="journeys.seeking"
                @click="journeys.inspiration = tone.value"
              >
                <i class="fa-solid" :class="tone.icon"></i><span>{{ tone.label }}</span>
              </button>
            </div>
          </div>

          <div class="compass-row">
            <div class="compass-label">
              <span>篇幅尺</span>
              <small v-if="activeScopeDesc">{{ activeScopeDesc }}</small>
            </div>
            <div class="scope-switcher" role="group" aria-label="行旅篇幅">
              <button
                v-for="item in JOURNEY_SCOPES"
                :key="item.value"
                type="button"
                class="scope-pill"
                :title="item.desc"
                :aria-pressed="journeys.scope === item.value"
                :disabled="journeys.seeking"
                @click="journeys.scope = item.value"
              >
                <strong>{{ item.label }}</strong>
                <small>{{ item.span }}</small>
              </button>
            </div>
          </div>
        </div>

        <label class="field-label preference-field"
          >心头念想（想往何处、想经历什么）
          <textarea
            v-model="journeys.preference"
            rows="2"
            maxlength="600"
            :disabled="journeys.seeking"
            placeholder="例如：想去远海走走，查一桩旧年奇案，或陪身边故人了却一桩心愿……"
          ></textarea>
        </label>

        <JourneyContextPicker />

        <div class="seeking-controls">
          <span class="seeking-summary">
            {{ journeys.selectedCompanions.length ? `携 ${journeys.selectedCompanions.join('、')} 同行` : '独行问路' }}
            · {{ activeToneLabel }} · {{ journeys.scope }}
          </span>
          <button v-if="journeys.seeking" type="button" class="quiet-button" @click="journeys.cancel">停止寻途</button>
          <button
            v-else
            type="button"
            class="journey-button"
            :disabled="
              journeys.disabled || journeys.contextLoading || !journeys.contextReady || !journeys.selectedHistory.length
            "
            @click="journeys.seek"
          >
            <i class="fa-solid fa-compass"></i>{{ journeys.proposals.length ? '再寻三条去路' : '看看远方' }}
          </button>
        </div>

        <p v-if="journeys.seeking" class="seeking-note" role="status">
          <i class="fa-solid fa-circle-notch fa-spin"></i>正依山河脉络与所选意向，替你推演三折去路……
        </p>
        <p v-if="journeys.proposalsStale" class="seeking-note">这是先前寻得的去路，眼下已有变化，重新寻一回再挑吧。</p>

        <div v-if="journeys.proposals.length" class="proposal-grid">
          <article v-for="proposal in journeys.proposals" :key="proposal.name" class="proposal-slip">
            <div class="slip-meta">
              <span class="slip-tone">{{ proposal.tone || '自由构想' }} · {{ proposal.length || journeys.scope }}</span>
              <div v-if="proposal.companions?.length" class="slip-companions">
                <span v-for="name in proposal.companions" :key="name" class="companion-pill">
                  <i class="fa-solid fa-user-group"></i>{{ name }}
                </span>
              </div>
            </div>
            <h3 class="slip-title">{{ proposal.name }}</h3>
            <p class="slip-lead">{{ proposal.lead }}</p>
            <p class="proposal-goal"><span>远望所求</span>{{ proposal.goal }}</p>
            <p class="slip-step"><span class="field-caption">起手动作</span>{{ proposal.step }}</p>
            <div class="slip-actions">
              <button
                type="button"
                class="journey-button"
                :disabled="journeys.disabled || journeys.proposalsStale"
                @click="journeys.choose(proposal)"
              >
                由此启程<i class="fa-solid fa-angle-right"></i>
              </button>
              <button
                type="button"
                class="quiet-button"
                :disabled="journeys.disabled"
                @click="promoteToWorkshop(proposal)"
              >
                <i class="fa-solid fa-pen-nib"></i>存入云端工坊
              </button>
            </div>
          </article>
        </div>
      </div>

      <CloudStoriesPanel v-else />
    </div>

    <article v-if="journeys.current" class="current-journey" :class="{ 'is-settled': journeys.current.状态 === '已落幕' }">
      <header class="current-heading">
        <div>
          <span class="eyebrow">
            {{ journeys.current.篇章 }}
            <template v-if="journeys.current.调性"> · {{ journeys.current.调性 }}</template>
            <template v-if="journeys.current.篇幅"> · {{ journeys.current.篇幅 }}</template>
          </span>
          <h3>{{ journeys.current.名称 }}</h3>
        </div>
        <div class="current-badges">
          <span v-for="name in journeys.current.同行人" :key="name" class="companion-pill">
            <i class="fa-solid fa-user-group"></i>{{ name }}
          </span>
          <span class="journey-state">{{ journeys.current.状态 }}</span>
        </div>
      </header>

      <ol class="act-stepper" aria-label="行旅三幕进度">
        <li
          v-for="(act, idx) in JOURNEY_ACTS"
          :key="act"
          class="act-node"
          :class="{
            'is-active': journeys.current.状态 !== '已落幕' && currentActIndex === idx,
            'is-done': journeys.current.状态 === '已落幕' || currentActIndex > idx,
          }"
        >
          <span class="act-dot" aria-hidden="true"></span>
          <span class="act-name">{{ act }}</span>
          <span v-if="idx < JOURNEY_ACTS.length - 1" class="act-line" aria-hidden="true"></span>
        </li>
      </ol>

      <p v-if="journeys.current.局势风向" class="situation-wind">
        <span class="wind-label"><i class="fa-solid fa-wind"></i>局势风向</span>
        <span class="wind-copy">{{ journeys.current.局势风向 }}</span>
      </p>

      <section v-if="journeys.current.状态 === '已落幕'" class="finale-plaque" aria-label="卷终题跋">
        <div class="finale-seal" aria-hidden="true">
          <span>卷</span>
          <span>终</span>
        </div>
        <h4 class="finale-title">{{ journeys.current.落幕题名 || journeys.current.名称 }}</h4>
        <blockquote v-if="journeys.current.落幕余响" class="finale-echo">{{ journeys.current.落幕余响 }}</blockquote>
        <div v-if="journeys.current.落幕收获?.length" class="finale-harvest">
          <span v-for="item in journeys.current.落幕收获" :key="item" class="harvest-chip">
            <i class="fa-solid fa-star"></i>{{ item }}
          </span>
        </div>
      </section>

      <p class="longing">{{ journeys.current.所求 }}</p>
      <details class="origin">
        <summary>此行缘起</summary>
        <p>{{ journeys.current.缘起 }}</p>
      </details>
      <p v-if="journeys.current.进展" class="journey-progress">
        <span class="journey-field-label">近来所得</span
        ><span class="journey-field-copy">{{ journeys.current.进展 }}</span>
      </p>
      <p v-if="journeys.current.下一步" class="journey-next">
        <span class="journey-field-label">可循去处</span
        ><span class="journey-field-copy">{{ journeys.current.下一步 }}</span>
      </p>

      <div class="journey-links">
        <button
          v-for="id in journeys.current.关联任务.filter(id => data.任务列表[id] || data.rawData?._近期任务结果[id])"
          :key="id"
          type="button"
          @click="affairs.navigate('task', id)"
        >
          任务 · {{ data.任务列表[id]?.名称 || data.rawData?._近期任务结果[id]?.名称 }}
        </button>
        <button
          v-for="id in journeys.current.关联世闻.filter(id => data.世界图志[id])"
          :key="id"
          type="button"
          @click="affairs.navigate('event', id)"
        >
          世闻 · {{ id }}
        </button>
      </div>

      <section
        v-if="journeys.current.破局切口?.length && journeys.current.状态 !== '已落幕'"
        class="cut-section"
        aria-label="多路破局切口"
      >
        <div class="cut-section-head">
          <span><i class="fa-solid fa-chess-knight"></i>破局切口 · 择一落子</span>
        </div>
        <div class="cut-grid">
          <button
            v-for="(cut, idx) in journeys.current.破局切口"
            :key="`${cut.标题}-${idx}`"
            type="button"
            class="cut-card"
            :disabled="journeys.disabled"
            @click="performJourneyCut(cut)"
          >
            <div class="cut-card-top">
              <strong>{{ cut.标题 || `切口 ${idx + 1}` }}</strong>
              <span v-if="cut.风格" class="cut-style-badge">{{ cut.风格 }}</span>
            </div>
            <p>{{ cut.行动 }}</p>
          </button>
        </div>
      </section>

      <div class="journey-controls">
        <button
          v-if="journeys.current.状态 !== '已落幕'"
          type="button"
          class="journey-button"
          :disabled="journeys.disabled"
          @click="journeys.resume"
        >
          {{
            journeys.current.状态 === '暂歇' ? '重拾此行' : journeys.current.状态 === '待启程' ? '就此启程' : '循线前行'
          }}
        </button>
        <button
          v-if="journeys.current.状态 === '进行中' || journeys.current.状态 === '待启程'"
          type="button"
          class="quiet-button"
          :disabled="journeys.disabled"
          @click="journeys.pause"
        >
          暂歇此行
        </button>
        <button type="button" class="quiet-button" :disabled="journeys.disabled" @click="journeys.untrack">
          结束追踪
        </button>
      </div>

      <div class="journal">
        <nav class="journal-tabs" aria-label="行旅手札">
          <button
            v-for="tab in journalTabs"
            :key="tab.key"
            type="button"
            :aria-pressed="journalTab === tab.key"
            @click="journalTab = tab.key"
          >
            {{ tab.label }}<span>{{ Object.keys(journeys.current[tab.key]).length }}</span>
          </button>
        </nav>

        <div v-if="journalTab === '纪事'" class="journal-entries">
          <article
            v-for="[id, entry] in Object.entries(journeys.current.纪事)"
            :key="id"
            class="journal-entry memory-entry"
          >
            <strong>{{ id }}</strong>
            <p>{{ entry.内容 }}</p>
            <small>{{ entry.时地 }}</small>
            <p v-if="entry.依据" class="entry-source">{{ entry.依据 }}</p>
          </article>
          <p v-if="!Object.keys(journeys.current.纪事).length" class="journal-empty">
            重要的抉择、成果与重逢，留在这段行旅里。
          </p>
        </div>

        <div v-else-if="journalTab === '线索'" class="journal-entries">
          <article v-for="[id, entry] in Object.entries(journeys.current.线索)" :key="id" class="journal-entry">
            <label class="clue-selector"
              ><input v-model="selectedClues" type="checkbox" :value="id" /><strong>{{ id }}</strong></label
            >
            <p>{{ entry.内容 }}</p>
            <details v-if="entry.依据 || entry.时地">
              <summary>回看依据</summary>
              <p>{{ entry.依据 }}</p>
              <small>{{ entry.时地 }}</small>
            </details>
          </article>
          <p v-if="!Object.keys(journeys.current.线索).length" class="journal-empty">
            沿途看见、问清的风物与凭据，会记在这里。
          </p>
          <button v-if="selectedClues.length" type="button" class="quiet-button" @click="journalTab = '猜想'">
            带着 {{ selectedClues.length }} 条凭据记入{{ isMysteryTone ? '推演断案' : '此行筹谋' }}
          </button>
        </div>

        <div v-else class="journal-entries">
          <form class="guess-form" @submit.prevent="saveGuess">
            <label class="field-label"
              >{{ isMysteryTone ? '我的推演' : '此行筹谋'
              }}<textarea
                v-model="guess"
                maxlength="600"
                rows="2"
                :disabled="journeys.disabled"
                :placeholder="
                  isMysteryTone
                    ? '记下心头的猜测与疑点，待日后寻机印证……'
                    : '记下此行的盘算、布局或想替身边人办成的心愿……'
                "
              ></textarea>
            </label>
            <span v-if="selectedClues.length" class="field-caption">关联凭据：{{ selectedClues.join('、') }}</span>
            <button type="submit" class="quiet-button" :disabled="journeys.disabled || !guess.trim()">记入手札</button>
          </form>
          <article v-for="[id, entry] in Object.entries(journeys.current.猜想)" :key="id" class="journal-entry">
            <span class="guess-state">{{ entry.状态 }}</span>
            <p>{{ entry.内容 }}</p>
            <div v-if="entry.关联线索.length" class="clue-tags">
              <span v-for="clue in entry.关联线索" :key="clue">{{ clue }}</span>
            </div>
            <p v-if="entry.依据" class="entry-source">{{ entry.依据 }}</p>
            <button type="button" class="quiet-button" :disabled="journeys.disabled" @click="journeys.verifyGuess(id)">
              {{ isMysteryTone ? '循此核实' : '循此筹谋' }}
            </button>
          </article>
        </div>
      </div>
    </article>

    <details v-if="Object.keys(journeys.archive.旅程).length" class="saved-journeys" :open="!journeys.current">
      <summary>走过与未竟的行旅 · {{ Object.keys(journeys.archive.旅程).length }}</summary>
      <p class="saved-hint">结束追踪会保留记录，可在这里翻看或清理。</p>
      <div v-for="[id, entry] in Object.entries(journeys.archive.旅程).reverse()" :key="id" class="saved-journey">
        <div class="saved-journey-row">
          <span class="saved-journey-title"
            ><strong>{{ entry.名称 }}</strong
            ><small>{{ entry.状态 }}</small
            ><small v-if="entry.状态 === '已落幕' && entry.落幕题名" class="saved-seal-name">{{
              entry.落幕题名
            }}</small
            ><small v-else-if="entry.当前幕次" class="saved-act-name">{{ entry.当前幕次 }}</small></span
          >
          <div class="saved-journey-actions">
            <button
              type="button"
              class="quiet-button"
              :disabled="journeys.disabled || id === journeys.currentId"
              @click="journeys.track(id)"
            >
              {{ id === journeys.currentId ? '当前追踪' : '翻开此行' }}
            </button>
            <button
              type="button"
              class="quiet-button clear-record"
              :disabled="journeys.disabled"
              :aria-expanded="cleanupId === id"
              @click="cleanupId = cleanupId === id ? '' : id"
            >
              清理记录
            </button>
          </div>
        </div>
        <div
          v-if="cleanupId === id"
          class="cleanup-confirm"
          role="group"
          aria-label="清理行旅确认"
          @keydown.esc="cleanupId = ''"
        >
          <p>确认清理「{{ entry.名称 }}」？这段行旅、线索、纪事、猜想与剧情构思会从当前存档移除。</p>
          <p>既有正文、任务与世闻继续保留；回看旧楼层仍可见当时的行旅记录。</p>
          <div class="journey-controls">
            <button
              type="button"
              class="quiet-button clear-record"
              :disabled="journeys.disabled"
              @click="clearSavedJourney(id)"
            >
              确认清理
            </button>
            <button type="button" class="quiet-button" :disabled="journeys.saving" @click="cleanupId = ''">
              保留记录
            </button>
          </div>
        </div>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import CloudStoriesPanel from './CloudStoriesPanel.vue';
import JourneyContextPicker from './JourneyContextPicker.vue';
import { JOURNEY_SCOPES, JOURNEY_TONES, type JourneyProposal } from '../journey';
import { JOURNEY_ACTS, type JourneyCut } from '../../灯火阑珊/schema/journeys';
import { useJourneyStore } from '../stores/journey-store';
import { useAffairsStore } from '../stores/affairs-store';
import { useDataStore } from '../store';

const journeys = useJourneyStore();
const pickerTab = ref<'free' | 'cloud'>('free');
const affairs = useAffairsStore();
const data = useDataStore();
const journalTab = ref<'纪事' | '线索' | '猜想'>('纪事');
const selectedClues = ref<string[]>([]);
const guess = ref('');
const cleanupId = ref('');
const echoesOpen = ref(false);

const presentCompanions = computed(() => journeys.availableCompanions.filter(item => item.present));

const portalLeadCopy = computed(() => {
  const region = data.本尊.行踪.当前区域.trim();
  const names = presentCompanions.value.map(item => item.name).slice(0, 2);
  if (region && names.length) {
    return `此刻身在「${region}」，${names.join('、')}正伴于身侧；四方烟火与未了尘缘皆在眼前，挑一盏引路灯，择一卷新程。`;
  }
  if (region) {
    return `此刻落脚「${region}」，市井风声与山河旧闻正悄然汇拢；点开寻途罗盘，让眼前步履通往更远处。`;
  }
  if (names.length) {
    return `${names.join('、')}正伴于左右，山河辽阔、万象待寻，不妨共挑一段心仪去处。`;
  }
  return '山河辽阔，既可顺着眼下风声随心问路，亦可步入藏书阁亲历云端奇谭。';
});

const activeTone = computed(() => JOURNEY_TONES.find(item => item.value === journeys.inspiration));
const activeToneLabel = computed(() => activeTone.value?.label || journeys.inspiration || '自由构想');
const activeToneDesc = computed(() => activeTone.value?.desc ?? '');
const activeScopeDesc = computed(() => JOURNEY_SCOPES.find(item => item.value === journeys.scope)?.desc ?? '');

const currentActIndex = computed(() => {
  const act = journeys.current?.当前幕次 ?? '初探';
  const index = JOURNEY_ACTS.indexOf(act);
  return index >= 0 ? index : 0;
});

const isMysteryTone = computed(() => /奇案|悬疑|诡事|断案/u.test(journeys.current?.调性 ?? ''));

const journalTabs = computed(
  () =>
    [
      { key: '纪事' as const, label: '脉络纪事' },
      { key: '线索' as const, label: '风物凭据' },
      { key: '猜想' as const, label: isMysteryTone.value ? '推演断案' : '此行筹谋' },
    ] as const,
);

const openPortalTab = (tab: 'free' | 'cloud') => {
  pickerTab.value = tab;
  journeys.panelOpen = true;
};

const launchQuickPreset = (preset: '携侣同游' | '奇案诡事' | '江湖恩仇' | '红尘立业') => {
  pickerTab.value = 'free';
  if (preset === '携侣同游') {
    journeys.openPortalPreset({
      tone: '风月同游',
      companions: presentCompanions.value.slice(0, 2).map(item => item.name),
    });
    return;
  }
  journeys.openPortalPreset({ tone: preset });
};

const promoteToWorkshop = (proposal: JourneyProposal) => {
  journeys.promoteProposalToWorkshop(proposal);
  pickerTab.value = 'cloud';
};

const performJourneyCut = (cut: JourneyCut) => {
  journeys.performCut(cut);
};

watch([() => journeys.currentId, () => data.viewedMessageId], () => {
  selectedClues.value = [];
  guess.value = '';
  cleanupId.value = '';
});

const saveGuess = async () => {
  if (await journeys.addGuess(guess.value, selectedClues.value)) {
    guess.value = '';
    selectedClues.value = [];
  }
};

const clearSavedJourney = async (id: string) => {
  if (await journeys.removeJourney(id)) cleanupId.value = '';
};
</script>

<style scoped lang="scss">
.journey-panel {
  margin: 0 0 28px;
  padding: 4px 0 24px;
  border-bottom: 1px solid var(--line-subtle);
  color: var(--text-primary);
  overflow-wrap: anywhere;
  min-width: 0;
}
.journey-heading {
  padding-bottom: 13px;
  border-bottom: 1px solid var(--line-subtle);
}
.journey-heading,
.current-heading,
.seeking-controls,
.saved-journey-row,
.portal-top,
.portal-echo-head,
.slip-meta,
.slip-actions,
.cut-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 12px;
}
h2,
h3,
h4,
p,
blockquote {
  margin: 0;
}
h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 7px;
  font:
    600 18px 'Noto Serif SC',
    STSong,
    serif;
}
h2 i,
.eyebrow,
.field-caption,
.journey-field-label {
  color: var(--gold-soft);
}
h3 {
  font:
    600 17px 'Noto Serif SC',
    STSong,
    serif;
  line-height: 1.55;
  letter-spacing: 0.035em;
}
.eyebrow {
  font-size: 12px;
  letter-spacing: 0.12em;
}
button,
textarea {
  font: inherit;
  color: inherit;
}
button {
  cursor: pointer;
}
button:disabled {
  cursor: default;
  opacity: 0.45;
}
.quiet-button,
.journey-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 13px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  font-size: 12px;
  line-height: 1.5;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    color 0.16s ease;
}
.journey-button {
  border-color: color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
  background: color-mix(in srgb, var(--gold) 7%, transparent);
  color: var(--gold);
}
button:hover:not(:disabled) {
  background: var(--button-hover);
}
button:focus-visible,
summary:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 3px;
}

/* ── 未展开门户态：山河引灯 · 双阙画卷门户 ── */
.journey-portal-banner {
  position: relative;
  overflow: hidden;
  margin-top: 16px;
  padding: 20px 18px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--line-subtle));
  border-radius: var(--radius-lg, 12px);
  background:
    radial-gradient(circle at 94% 10%, color-mix(in srgb, var(--gold) 22%, transparent), transparent 46%),
    linear-gradient(135deg, color-mix(in srgb, var(--gold) 8%, transparent), transparent 58%),
    var(--choice-surface, color-mix(in srgb, var(--surface-inset) 70%, transparent));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--gold) 14%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 62%, transparent);
}
.portal-astrolabe {
  position: absolute;
  top: -34px;
  right: -28px;
  width: 210px;
  height: 210px;
  color: var(--gold);
  opacity: 0.08;
  pointer-events: none;
  z-index: 0;
}
.portal-inner {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 14px;
  min-width: 0;
}
.portal-eyebrow {
  color: var(--gold);
  font-size: 12px;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  letter-spacing: 0.14em;
}
.echo-drawer-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border: 1px solid color-mix(in srgb, var(--gold) 32%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  color: var(--gold);
  font-size: 11.5px;
}
.portal-echoes-drawer {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 22%, var(--line-subtle));
  border-radius: var(--radius-md, 8px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
}
.portal-echo-item {
  display: grid;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line-subtle);
}
.portal-echo-item:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
.portal-echo-head strong {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
}
.echo-origin-name {
  color: var(--text-secondary);
  font-size: 11.5px;
}
.echo-open-btn {
  margin-left: auto;
  padding: 4px 10px;
  font-size: 11px;
}
.portal-echo-quote {
  color: var(--text-secondary);
  font-size: 12.5px;
  line-height: 1.8;
}
.portal-lead {
  color: var(--text-accent, var(--text-primary));
  font-size: 13.5px;
  line-height: 1.85;
}
.portal-gates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.gate-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 15px 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--surface) 64%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 42%, transparent);
}
.gate-main-trigger {
  display: grid;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: start;
}
.gate-main-trigger:hover:not(:disabled) {
  background: transparent;
}
.gate-main-trigger:hover:not(:disabled) h3 {
  color: var(--gold);
}
.gate-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--gold-soft);
  font-size: 11.5px;
  letter-spacing: 0.08em;
}
.gate-main-trigger h3 {
  color: var(--text-primary);
  font-size: 16px;
  transition: color 0.16s ease;
}
.gate-main-trigger p {
  color: var(--text-secondary);
  font-size: 12.5px;
  line-height: 1.75;
}
.portal-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--line-subtle);
}
.preset-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 26%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 6%, transparent);
  color: var(--text-primary);
  font-size: 11.5px;
  line-height: 1.4;
}
.preset-chip i {
  color: var(--gold-soft);
  font-size: 10.5px;
}
.preset-companion {
  border-color: color-mix(in srgb, var(--jade) 36%, var(--line-subtle));
  background: color-mix(in srgb, var(--jade) 9%, transparent);
  color: var(--jade);
}
.preset-companion i {
  color: var(--jade);
}
.gate-cloud-foot {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--line-subtle);
  display: flex;
  justify-content: flex-end;
}

/* ── 展开态：寻途罗盘与三折戏笺提案卡 ── */
.journey-picker {
  margin-top: 16px;
  min-width: 0;
}
.picker-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  border-bottom: 1px solid var(--line-subtle);
}
.picker-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 4px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
}
.picker-tabs button[aria-pressed='true'] {
  color: var(--gold);
  border-bottom-color: var(--gold);
}
.seeking-surface {
  margin-top: 16px;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--gold) 22%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background: var(--choice-surface, color-mix(in srgb, var(--surface-inset) 65%, transparent));
  min-width: 0;
}
.seeking-compass {
  display: grid;
  gap: 14px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--line-subtle);
}
.compass-row {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.compass-label {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
}
.compass-label > span {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.06em;
}
.compass-label > small {
  color: var(--text-secondary);
  font-size: 11.5px;
}
.compass-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.compass-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface) 56%, transparent);
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.45;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    color 0.16s ease;
}
.compass-pill small {
  font-size: 10.5px;
  opacity: 0.8;
}
.compass-pill[aria-pressed='true'] {
  border-color: color-mix(in srgb, var(--gold) 58%, transparent);
  background: color-mix(in srgb, var(--gold) 15%, transparent);
  color: var(--gold);
  box-shadow: 0 0 12px color-mix(in srgb, var(--gold) 14%, transparent);
}
.companion-seat.is-present {
  border-color: color-mix(in srgb, var(--jade) 32%, var(--line-subtle));
}
.companion-seat.is-present[aria-pressed='true'] {
  border-color: color-mix(in srgb, var(--jade) 64%, transparent);
  background: color-mix(in srgb, var(--jade) 14%, transparent);
  color: var(--jade);
  box-shadow: 0 0 12px color-mix(in srgb, var(--jade) 16%, transparent);
}
.present-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--jade);
  flex-shrink: 0;
}
.scope-switcher {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.scope-pill {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
  padding: 8px 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface) 56%, transparent);
  color: var(--text-secondary);
  text-align: start;
}
.scope-pill strong {
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 13px;
}
.scope-pill small {
  font-size: 11px;
  color: var(--text-secondary);
}
.scope-pill[aria-pressed='true'] {
  border-color: color-mix(in srgb, var(--gold) 56%, transparent);
  background: color-mix(in srgb, var(--gold) 12%, transparent);
}
.scope-pill[aria-pressed='true'] strong {
  color: var(--gold);
}
.field-label {
  display: grid;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}
textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: var(--surface);
  color: var(--text-primary);
  resize: vertical;
  line-height: 1.8;
}
.seeking-controls {
  margin-top: 14px;
  font-size: 12px;
}
.seeking-summary {
  color: var(--text-secondary);
  font-size: 12px;
}
.seeking-note,
.journey-error {
  margin-top: 12px;
  font-size: 13px;
  line-height: 1.8;
}
.seeking-note {
  color: var(--text-secondary);
}
.seeking-note i {
  margin-right: 6px;
  color: var(--gold);
}
.journey-error {
  color: var(--semantic-danger);
}
.proposal-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}
.proposal-slip {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
  padding: 17px 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 26%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    radial-gradient(circle at 96% 8%, color-mix(in srgb, var(--gold) 11%, transparent), transparent 46%),
    linear-gradient(155deg, color-mix(in srgb, var(--gold) 6%, transparent), transparent 60%),
    var(--choice-surface, color-mix(in srgb, var(--surface-inset) 65%, transparent));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
  overflow-wrap: anywhere;
}
.slip-tone {
  color: var(--gold-soft);
  font-size: 11px;
  letter-spacing: 0.08em;
}
.slip-companions,
.current-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.companion-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--jade) 36%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--jade) 9%, transparent);
  color: var(--jade);
  font-size: 11px;
  line-height: 1.45;
}
.slip-title {
  padding-bottom: 9px;
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 20%, var(--line-subtle));
  color: var(--text-primary);
}
.slip-lead,
.slip-step {
  font-size: 13px;
  line-height: 1.85;
  color: var(--text-secondary);
}
.proposal-goal {
  padding: 9px 11px;
  border-left: 2px solid color-mix(in srgb, var(--gold) 54%, transparent);
  border-radius: 0 var(--radius-sm, 6px) var(--radius-sm, 6px) 0;
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  color: var(--text-primary);
  font-size: 13px;
  line-height: 1.8;
}
.proposal-goal span,
.field-caption {
  margin-right: 8px;
  color: var(--gold-soft);
  font-size: 11.5px;
}
.slip-actions {
  margin-top: auto;
  padding-top: 8px;
  justify-content: flex-start;
}

/* ── 进行中：鎏金手卷 & 落幕：卷终朱印题跋笺 ── */
.current-journey {
  margin-top: 20px;
  padding: 22px 18px;
  background:
    radial-gradient(circle at 96% 8%, color-mix(in srgb, var(--gold) 12%, transparent), transparent 44%),
    linear-gradient(125deg, color-mix(in srgb, var(--gold) 7%, var(--choice-surface)), var(--choice-surface));
  border: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--gold) 10%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
  min-width: 0;
}
.current-journey.is-settled {
  border-color: color-mix(in srgb, var(--crimson) 34%, var(--gold) 26%);
}
.current-heading h3 {
  margin-top: 7px;
  color: var(--gold);
  font-size: 21px;
}
.journey-state,
.guess-state {
  font-size: 12px;
  color: var(--gold);
}
.journey-state {
  padding: 3px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 32%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--gold) 8%, transparent);
}

.act-stepper {
  display: flex;
  align-items: center;
  margin: 16px 0 0;
  padding: 10px 12px;
  list-style: none;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 56%, transparent);
}
.act-node {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 0;
  color: var(--text-secondary);
  font-size: 12px;
}
.act-node:last-child {
  flex: 0 0 auto;
}
.act-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 1.5px solid var(--line-strong);
  background: var(--surface);
  flex-shrink: 0;
}
.act-name {
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  white-space: nowrap;
}
.act-line {
  flex: 1;
  height: 1px;
  margin: 0 6px;
  background: var(--line-subtle);
}
.act-node.is-active {
  color: var(--gold);
  font-weight: 600;
}
.act-node.is-active .act-dot {
  border-color: var(--gold);
  background: var(--gold);
  box-shadow: 0 0 8px color-mix(in srgb, var(--gold) 55%, transparent);
}
.act-node.is-done {
  color: var(--gold-soft);
}
.act-node.is-done .act-dot {
  border-color: var(--gold-soft);
  background: var(--gold-soft);
}
.act-node.is-done .act-line {
  background: color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
}

.situation-wind {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px 10px;
  margin-top: 12px;
  padding: 9px 12px;
  border: 1px solid color-mix(in srgb, var(--semantic-warning, var(--gold)) 34%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--semantic-warning, var(--gold)) 9%, transparent);
  font-size: 12.5px;
  line-height: 1.75;
}
.wind-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--semantic-warning, var(--gold));
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}
.wind-copy {
  color: var(--text-primary);
  min-width: 0;
}

.finale-plaque {
  display: grid;
  justify-items: center;
  gap: 12px;
  margin-top: 16px;
  padding: 20px 16px;
  border: 1px solid color-mix(in srgb, var(--crimson) 38%, var(--gold) 28%);
  border-radius: var(--radius-md, 10px);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--crimson) 10%, transparent), transparent 62%),
    color-mix(in srgb, var(--surface-inset) 70%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 12%, transparent);
  text-align: center;
}
.finale-seal {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 3px;
  border: 2px solid color-mix(in srgb, var(--crimson) 82%, #c0392b);
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--crimson) 52%, transparent);
  background: color-mix(in srgb, var(--crimson) 12%, transparent);
  color: color-mix(in srgb, var(--crimson) 85%, #d9534f);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 0.08em;
}
.finale-title {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 19px;
  letter-spacing: 0.08em;
}
.finale-echo {
  max-width: 58ch;
  color: var(--text-accent, var(--text-primary));
  font-size: 13.5px;
  line-height: 1.9;
}
.finale-harvest {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.harvest-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--jade) 24%);
  border-radius: var(--radius-pill, 999px);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--gold) 10%, transparent),
    color-mix(in srgb, var(--jade) 10%, transparent)
  );
  color: var(--text-primary);
  font-size: 12px;
}
.harvest-chip i {
  color: var(--gold);
  font-size: 10.5px;
}

.longing {
  margin-top: 16px;
  line-height: 1.9;
  font-size: 14px;
}
.origin {
  margin-top: 12px;
  padding-left: 12px;
  border-left: 1px solid color-mix(in srgb, var(--gold) 35%, transparent);
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.9;
}
summary {
  cursor: pointer;
}
.origin p {
  margin-top: 7px;
}
.journey-progress,
.journey-next {
  display: grid;
  grid-template-columns: 4em minmax(0, 1fr);
  gap: 12px;
  margin-top: 14px;
  font-size: 13px;
  line-height: 1.9;
}
.journey-field-label {
  font-size: 12px;
  white-space: nowrap;
}
.journey-field-copy {
  min-width: 0;
}
.journey-next {
  padding-left: 12px;
  border-left: 2px solid color-mix(in srgb, var(--gold) 35%, transparent);
}
.journey-progress {
  color: var(--text-secondary);
}

.cut-section {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, var(--line-subtle) 75%, transparent);
}
.cut-section-head {
  margin-bottom: 10px;
  color: var(--gold-soft);
  font-size: 12px;
  letter-spacing: 0.08em;
}
.cut-section-head i {
  margin-right: 7px;
}
.cut-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px;
}
.cut-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 26%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface) 64%, transparent);
  text-align: start;
  transition:
    border-color 0.16s ease,
    background 0.16s ease;
}
.cut-card:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--gold) 52%, transparent);
  background: color-mix(in srgb, var(--gold) 8%, var(--surface));
}
.cut-card-top strong {
  color: var(--gold);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 13.5px;
}
.cut-style-badge {
  padding: 1px 7px;
  border: 1px solid color-mix(in srgb, var(--jade) 34%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--jade) 8%, transparent);
  color: var(--jade);
  font-size: 10.5px;
}
.cut-card p {
  color: var(--text-secondary);
  font-size: 12.5px;
  line-height: 1.7;
}

.journey-controls,
.journey-links,
.clue-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.journey-controls {
  padding-top: 12px;
  border-top: 1px solid color-mix(in srgb, var(--line-subtle) 60%, transparent);
}
.journey-links button {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  padding: 3px 0;
  font-size: 12px;
}
.journal {
  margin-top: 22px;
  border-top: 1px solid var(--line-subtle);
}
.journal-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 18px 22px;
  padding-top: 10px;
}
.journal-tabs button {
  padding: 8px 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
}
.journal-tabs button[aria-pressed='true'] {
  color: var(--gold);
  border-bottom-color: var(--gold);
}
.journal-tabs button > span {
  margin-left: 7px;
  font-size: 11px;
}
.journal-entry {
  padding: 16px 0;
  border-bottom: 1px solid var(--line-subtle);
  font-size: 13px;
  line-height: 1.9;
  overflow-wrap: anywhere;
}
.journal-entry p {
  margin-top: 6px;
}
.journal-entry details,
.journal-entry small,
.entry-source,
.journal-empty {
  color: var(--text-secondary);
  font-size: 12px;
}
.journal-empty {
  margin-top: 14px;
  line-height: 1.9;
}
.clue-selector {
  display: flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
}
input[type='checkbox'] {
  accent-color: var(--gold);
}
.guess-form {
  display: grid;
  gap: 10px;
  margin-top: 14px;
}
.guess-form > button {
  justify-self: start;
}
.clue-tags {
  margin-top: 8px;
  color: var(--text-secondary);
  font-size: 12px;
}
.clue-tags > span {
  border-bottom: 1px dotted var(--line-strong);
}
.journal-entry > button {
  margin-top: 10px;
}
.saved-journeys {
  margin-top: 18px;
  font-size: 12px;
  color: var(--text-secondary);
}
.saved-journeys > summary {
  padding: 8px 0;
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
}
.saved-journey {
  margin-top: 12px;
  padding: 12px;
  border-left: 1px solid var(--line-subtle);
  background: linear-gradient(90deg, color-mix(in srgb, var(--surface-inset) 40%, transparent), transparent);
}
.saved-journey-title {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
}
.saved-journey strong {
  color: var(--text-primary);
  font-weight: 500;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 14px;
}
.saved-seal-name {
  color: color-mix(in srgb, var(--crimson) 75%, var(--gold));
}
.saved-act-name {
  color: var(--gold-soft);
}
.saved-hint {
  margin-top: 12px;
  line-height: 1.8;
}
.saved-journey-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.clear-record {
  color: var(--semantic-danger);
}
.cleanup-confirm {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 35%, var(--line-subtle));
  border-radius: 5px;
  background: var(--surface-inset);
  line-height: 1.9;
}
.cleanup-confirm p + p {
  margin-top: 6px;
}

@media (max-width: 850px) {
  .proposal-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 680px) {
  .portal-gates,
  .scope-switcher {
    grid-template-columns: 1fr;
  }
}
@media (pointer: coarse) {
  textarea {
    font-size: 16px;
  }
  button,
  .clue-selector {
    min-height: 44px;
  }
}
@media (max-width: 440px) {
  .journey-portal-banner,
  .current-journey,
  .seeking-surface {
    padding: 16px 12px;
  }
  .journey-heading {
    align-items: flex-start;
  }
}
</style>
