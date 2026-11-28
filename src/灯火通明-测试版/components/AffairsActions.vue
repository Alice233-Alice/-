<template>
  <section v-if="!inline || shouldShowInline" class="affairs-actions" :class="{ inline }" aria-label="此刻可为">
    <header v-if="inline" class="inline-heading">
      <span class="heading-rule" aria-hidden="true"></span>
      <span class="heading-title"><i class="fa-solid fa-compass" aria-hidden="true"></i>接下来</span>
      <div class="inline-controls">
        <button
          type="button"
          class="inline-pill mode-pill"
          :class="{ 'is-direct': submitMode === 'direct' }"
          :aria-pressed="submitMode === 'direct'"
          title="点击切换点选行动后的触发方式"
          @click="setSubmitMode(submitMode === 'direct' ? 'confirm' : 'direct')"
        >
          <i
            class="fa-solid"
            :class="submitMode === 'direct' ? 'fa-paper-plane' : 'fa-pen-nib'"
            aria-hidden="true"
          ></i>
          <span>{{ submitMode === 'direct' ? '直接推演' : '填入行动栏' }}</span>
        </button>
        <button
          type="button"
          class="inline-pill hide-pill"
          title="不在正文末尾显示此栏；可随时在底部「行事」页重新开启"
          @click="setInlineActionsEnabled(false)"
        >
          <i class="fa-solid fa-eye-slash" aria-hidden="true"></i>
          <span>仅行事页显示</span>
        </button>
      </div>
      <span class="heading-rule" aria-hidden="true"></span>
    </header>
    <header v-else class="section-heading">
      <h2><i class="fa-solid fa-compass" aria-hidden="true"></i>此刻可为</h2>
      <span class="count">{{ data.启用行动提示 ? `${affairs.actions.length} 项起念` : '自由起念' }}</span>
    </header>
    <div v-if="!inline" class="action-settings-card" role="group" aria-label="行动显示与触发设置">
      <div class="settings-card-header">
        <span class="settings-card-label">
          <i class="fa-solid fa-sliders" aria-hidden="true"></i>
          行动显示与触发
        </span>
        <span class="settings-card-summary">
          {{ submitMode === 'direct' ? '点选即推演' : '点选先填入' }}
          <template v-if="!pseudo.isDetachedMode">
            · {{ data.启用行动提示 && inlineActionsEnabled ? '正文同步展示' : '仅行事页展示' }}
          </template>
        </span>
      </div>
      <div class="settings-rows">
        <div
          v-if="!pseudo.isDetachedMode"
          class="setting-row"
          :class="{ 'is-active': data.启用行动提示 && inlineActionsEnabled, 'is-disabled': !data.启用行动提示 }"
        >
          <div class="setting-info">
            <span class="setting-icon" aria-hidden="true">
              <i class="fa-solid fa-book-open"></i>
            </span>
            <div class="setting-copy">
              <strong class="setting-title">正文末尾附带「接下来」建议</strong>
              <span class="setting-desc">
                {{
                  data.启用行动提示
                    ? '在每回正文下方直接展示可选行动卡片；关闭后仅在此「行事」页查看'
                    : '需先开启行动建议，方可在每回正文下方同步展示'
                }}
              </span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            class="setting-switch"
            :class="{ 'is-on': inlineActionsEnabled && data.启用行动提示 }"
            :aria-checked="inlineActionsEnabled"
            :disabled="!data.启用行动提示"
            aria-label="正文末尾附带「接下来」建议"
            @click="toggleInlineActions()"
          >
            <span class="switch-state">{{ inlineActionsEnabled ? '已加入正文' : '仅行事页' }}</span>
            <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
          </button>
        </div>

        <div class="setting-row" :class="{ 'is-active': data.启用行动提示 }">
          <div class="setting-info">
            <span class="setting-icon" aria-hidden="true">
              <i class="fa-solid fa-compass"></i>
            </span>
            <div class="setting-copy">
              <strong class="setting-title">显示行动建议卡片</strong>
              <span class="setting-desc">结合当前处境与任务推演 3 项可行起念；关闭则仅保留自由输入</span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            class="setting-switch"
            :class="{ 'is-on': data.启用行动提示 }"
            :aria-checked="data.启用行动提示"
            :disabled="affairs.interactionDisabled"
            aria-label="显示行动建议卡片"
            @click="data.toggleActionPrompt()"
          >
            <span class="switch-state">{{ data.启用行动提示 ? '已开启' : '已关闭' }}</span>
            <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
          </button>
        </div>

        <div class="setting-row setting-row-segmented">
          <div class="setting-info">
            <span class="setting-icon" aria-hidden="true">
              <i class="fa-solid fa-feather-pointed"></i>
            </span>
            <div class="setting-copy">
              <strong class="setting-title">点选行动卡片后</strong>
              <span class="setting-desc">同时作用于此处、正文「接下来」与「抉择时刻」选项</span>
            </div>
          </div>
          <div class="segmented-pills" role="group" aria-label="点选行动卡片后的触发方式">
            <button
              type="button"
              class="segmented-pill"
              :class="{ active: submitMode === 'confirm' }"
              :aria-pressed="submitMode === 'confirm'"
              @click="setSubmitMode('confirm')"
            >
              <i class="fa-solid fa-pen-nib" aria-hidden="true"></i>
              <span>先填入行动栏</span>
            </button>
            <button
              type="button"
              class="segmented-pill"
              :class="{ active: submitMode === 'direct' }"
              :aria-pressed="submitMode === 'direct'"
              @click="setSubmitMode('direct')"
            >
              <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
              <span>直接发起推演</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <p v-if="!inline && data.当前处境" class="situation">{{ data.当前处境 }}</p>
    <button
      v-if="!inline && affairs.trackedTask"
      type="button"
      class="tracked-label"
      @click="affairs.navigate('task', affairs.trackedTaskId)"
    >
      <i class="fa-solid fa-bookmark"></i>正在追踪 · {{ affairs.trackedTask.名称
      }}<i class="fa-solid fa-angle-right"></i>
    </button>
    <details v-if="affairs.changes.length" class="turn-changes">
      <summary>
        本回回响 <span>{{ affairs.changes.length }}</span>
      </summary>
      <button
        v-for="change in affairs.changes"
        :key="`${change.kind}:${change.id}`"
        type="button"
        @click="affairs.navigate(change.kind === 'event' ? 'event' : 'task', change.id)"
      >
        <strong>{{ change.title }}</strong
        ><span>{{ change.detail }}</span>
      </button>
    </details>
    <div v-if="data.启用行动提示" class="action-list">
      <article
        v-for="{ action, key, copy } in actionCards"
        :key="key"
        class="action-card"
        :class="`type-${action.类型}`"
      >
        <button
          type="button"
          class="action-choice"
          :disabled="affairs.interactionDisabled"
          @click="affairs.selectAction(action)"
        >
          <span v-if="inline" class="action-icon" aria-hidden="true"
            ><i :class="getActionIcon(action.类型)"></i
          ></span>
          <span class="action-copy"
            ><strong>{{ copy.title }}</strong
            ><span v-if="copy.description">{{ copy.description }}</span
            ><span v-if="copy.event" class="action-event">{{ copy.event }}</span
            ><small v-if="copy.hint">{{ copy.hint }}</small></span
          >
          <span class="action-type">{{ action.类型 }}</span
          ><i
            v-if="inline"
            class="fa-solid"
            :class="submitMode === 'direct' ? 'fa-paper-plane' : 'fa-angle-right'"
            aria-hidden="true"
          ></i>
        </button>
        <div v-if="action.关联任务ID || action.关联事件ID" class="action-sources">
          <button
            v-if="action.关联任务ID && data.任务列表[action.关联任务ID]"
            type="button"
            class="source-chip"
            @click="affairs.navigate('task', action.关联任务ID)"
          >
            <i class="fa-solid fa-bookmark" aria-hidden="true"></i>
            <span>任务 · {{ data.任务列表[action.关联任务ID].名称 }}</span>
          </button>
          <button
            v-if="action.关联事件ID && data.世界图志[action.关联事件ID]"
            type="button"
            class="source-chip"
            @click="affairs.navigate('event', action.关联事件ID)"
          >
            <i class="fa-solid fa-compass" aria-hidden="true"></i>
            <span>世闻 · {{ action.关联事件ID }}</span>
          </button>
        </div>
      </article>
      <p v-if="!affairs.actions.length" class="quiet">眼下暂无紧要动静，不妨四下走走，或自己定个去处。</p>
    </div>
    <div v-if="!inline" class="quick-actions">
      <button
        type="button"
        :disabled="affairs.interactionDisabled"
        @click="affairs.perform('继续', '顺着眼下的话头与局势继续往下走。')"
      >
        <i class="fa-solid fa-forward-step"></i>继续
      </button>
      <button
        type="button"
        :disabled="affairs.interactionDisabled"
        @click="affairs.perform('随机', '顺着眼下境遇，随心走一步看看。')"
      >
        <i class="fa-solid fa-dice"></i>随机
      </button>
      <button type="button" :disabled="affairs.interactionDisabled" @click="pseudo.performAction('自定', '', false)">
        <i class="fa-solid fa-pen-nib"></i>自定起念
      </button>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { getActionCopy, getActionIcon, getActionKey } from '../action-feed';
import { useActionPreferences } from '../action-preferences';
import { useDataStore, usePseudoLayerStore } from '../store';
import { useAffairsStore } from '../stores/affairs-store';
defineProps<{ inline?: boolean }>();
const data = useDataStore();
const pseudo = usePseudoLayerStore();
const affairs = useAffairsStore();
const actionCards = computed(() =>
  affairs.actions.map((action, index) => ({
    action,
    key: getActionKey(action, index),
    copy: getActionCopy(action),
  })),
);
const { submitMode, inlineActionsEnabled, setSubmitMode, setInlineActionsEnabled, toggleInlineActions } =
  useActionPreferences();
const shouldShowInline = computed(
  () =>
    inlineActionsEnabled.value &&
    !pseudo.isDetachedMode &&
    pseudo.isStoryHistoryLatest &&
    !pseudo.isGenerating &&
    ((data.启用行动提示 && affairs.actions.length > 0) || affairs.changes.length > 0),
);
</script>
<style scoped lang="scss">
.affairs-actions {
  color: var(--text-primary);
  margin-bottom: 28px;
}
.section-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-subtle);
}
h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  color: var(--text-accent);
  font:
    600 18px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
  letter-spacing: 0.06em;
}
h2 i {
  color: var(--gold);
  font-size: 15px;
}
.count {
  margin-left: auto;
  color: var(--text-secondary);
  font-size: 12px;
}
.action-settings-card {
  box-sizing: border-box;
  margin-bottom: 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--gold) 7%, transparent), transparent 58%),
    var(--choice-surface, var(--surface-inset));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
  overflow: hidden;
}
.settings-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--line-subtle) 85%, transparent);
  background: color-mix(in srgb, var(--surface-raised) 56%, transparent);
}
.settings-card-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--text-accent);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;

  i {
    color: var(--gold);
    font-size: 11px;
  }
}
.settings-card-summary {
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.4;
}
.settings-rows {
  display: grid;
}
.setting-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 11px 14px;
  transition: background 0.16s ease;

  & + .setting-row {
    border-top: 1px solid color-mix(in srgb, var(--line-subtle) 76%, transparent);
  }

  &.is-disabled {
    .setting-icon,
    .setting-copy {
      opacity: 0.56;
    }
  }
}
.setting-info {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}
.setting-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  margin-top: 1px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-raised) 76%, transparent);
  color: var(--text-secondary);
  font-size: 12px;
  transition:
    color 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;
}
.setting-row.is-active .setting-icon,
.setting-row-segmented .setting-icon {
  border-color: color-mix(in srgb, var(--gold) 38%, var(--line-subtle));
  background: color-mix(in srgb, var(--gold) 12%, var(--surface-raised));
  color: var(--gold);
}
.setting-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.setting-title {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
}
.setting-desc {
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.setting-switch {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
  padding: 4px 5px 4px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
  color: var(--text-secondary);
  font: inherit;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    color 0.18s ease;

  &:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
    background: var(--button-hover);
  }

  &.is-on {
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-strong));
    background: color-mix(in srgb, var(--gold) 12%, var(--surface-raised));
    color: var(--gold);
  }
}
.switch-state {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}
.switch-track {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 34px;
  height: 20px;
  padding: 2px;
  box-sizing: border-box;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 92%, var(--line-subtle));
  transition:
    background 0.18s ease,
    border-color 0.18s ease;
}
.setting-switch.is-on .switch-track {
  border-color: color-mix(in srgb, var(--gold) 74%, var(--line-strong));
  background: color-mix(in srgb, var(--gold) 28%, var(--surface-raised));
}
.switch-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--text-secondary);
  transition:
    transform 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease;
}
.setting-switch.is-on .switch-thumb {
  transform: translateX(14px);
  background: var(--gold);
  box-shadow: 0 0 8px color-mix(in srgb, var(--gold) 46%, transparent);
}
.segmented-pills {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  padding: 3px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: var(--surface-inset);
}
.segmented-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 5px 11px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.16s ease,
    background 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;

  i {
    font-size: 10.5px;
  }

  &:hover:not(.active) {
    color: var(--text-primary);
    background: var(--button-hover);
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
    background: var(--button-active);
    color: var(--text-accent);
    font-weight: 600;
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);

    i {
      color: var(--gold);
    }
  }
}
summary {
  cursor: pointer;
  color: var(--text-secondary);
}
.situation {
  margin: 0 0 12px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.85;
}
.tracked-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 13px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: var(--gold);
  font-size: 12px;
  line-height: 1.6;
  text-align: left;
  cursor: pointer;
}
.turn-changes {
  margin: 0 0 12px;
  padding: 0;
  background: transparent;
}
.turn-changes summary {
  font-size: 12px;
}
.turn-changes button {
  display: grid;
  gap: 3px;
  width: 100%;
  padding: 8px 0 0;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
  text-align: left;
  cursor: pointer;
}
.turn-changes strong {
  color: var(--text-primary);
  font-weight: 500;
}
.action-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}
.action-card {
  --choice-color: var(--gold);
  min-width: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--choice-color) 26%, var(--line-subtle));
  border-left: 3px solid color-mix(in srgb, var(--choice-color) 74%, var(--line-strong));
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(115deg, color-mix(in srgb, var(--choice-color) 8%, transparent), transparent 62%),
    var(--choice-surface, var(--surface-inset));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 50%, transparent);
  transition:
    border-color 170ms ease,
    background 170ms ease,
    transform 170ms ease,
    box-shadow 170ms ease;
}
.action-card:hover:has(.action-choice:not(:disabled)) {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--choice-color) 54%, var(--line-strong));
  background:
    linear-gradient(115deg, color-mix(in srgb, var(--choice-color) 14%, transparent), transparent 68%),
    color-mix(in srgb, var(--choice-color) 6%, var(--choice-surface, var(--surface-inset)));
  box-shadow: 0 8px 22px color-mix(in srgb, var(--stage-shadow) 20%, transparent);
}
.type-探索 {
  --choice-color: var(--jade);
}
.type-交涉 {
  --choice-color: var(--gold);
}
.type-战斗 {
  --choice-color: var(--semantic-danger);
}
.type-修炼 {
  --choice-color: var(--semantic-info);
}
.type-整备 {
  --choice-color: var(--gold);
}
.type-亲密 {
  --choice-color: var(--semantic-relation);
}
.action-choice {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 12px 16px;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
}
.action-choice:focus-visible {
  outline: 2px solid var(--choice-color);
  outline-offset: -2px;
}
.action-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid color-mix(in srgb, var(--choice-color) 32%, transparent);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--choice-color) 12%, var(--surface-raised));
  color: var(--choice-color);
  font-size: 12px;
}
.action-copy {
  display: grid;
  gap: 3px;
  min-width: 0;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.action-copy strong {
  color: var(--text-primary);
  font:
    600 14px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
  line-height: 1.5;
  letter-spacing: 0.03em;
}
.action-copy > span {
  color: var(--text-secondary);
  font-size: 12.5px;
}
.action-copy > .action-event {
  color: color-mix(in srgb, var(--choice-color) 65%, var(--text-primary));
}
.action-copy small {
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.6;
}
.action-type {
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--choice-color) 30%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--choice-color) 10%, transparent);
  color: var(--choice-color);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
}
.action-choice > i {
  color: var(--choice-color);
  font-size: 11px;
  opacity: 0.72;
  transition: transform 0.16s ease, opacity 0.16s ease;
}
.action-card:hover .action-choice > i {
  opacity: 1;
  transform: translateX(2px);
}
.action-sources {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 14px 9px 54px;
}
.source-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 68%, transparent);
  color: var(--text-secondary);
  font-size: 10.5px;
  line-height: 1.45;
  text-align: left;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;

  i {
    color: var(--choice-color);
    font-size: 9px;
  }
  &:hover {
    color: var(--gold);
    border-color: var(--line-strong);
  }
}
.quick-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
  margin-top: 14px;
}
.quick-actions button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--choice-surface) 74%, transparent);
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.5;
  cursor: pointer;
  transition: all 0.16s ease;
}
.quick-actions button:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line-subtle));
  color: var(--gold);
  background: var(--button-hover);
}
button:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 3px;
}
button:disabled {
  cursor: default;
  opacity: 0.5;
}
.quiet {
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.9;
}
.inline {
  width: 100%;
  max-width: var(--reading-measure);
  margin: 24px auto 8px;
}
.inline-heading {
  display: grid;
  grid-template-columns: minmax(18px, 1fr) auto auto minmax(18px, 1fr);
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.heading-rule {
  height: 1px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--gold) 42%, var(--line-subtle)));
}
.heading-rule:last-child {
  transform: rotate(180deg);
}
.heading-title {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--gold);
  font:
    600 13px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
  letter-spacing: 0.12em;
  white-space: nowrap;
}
.inline-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.inline-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 62%, transparent);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.45;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;

  i {
    font-size: 10px;
  }

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
    background: var(--button-hover);
    color: var(--text-primary);
  }
}
.mode-pill.is-direct {
  border-color: color-mix(in srgb, var(--gold) 48%, var(--line-strong));
  background: color-mix(in srgb, var(--gold) 14%, var(--surface-raised));
  color: var(--gold);

  &:hover {
    color: var(--gold);
  }
}
.hide-pill {
  background: transparent;
  color: var(--text-secondary);
  opacity: 0.86;

  &:hover {
    opacity: 1;
    color: var(--gold);
  }
}
.inline .action-list {
  gap: 9px;
}
.inline .action-choice {
  grid-template-columns: 30px minmax(0, 1fr) auto 12px;
  gap: 11px;
  padding: 11px 13px;
}
.inline .action-copy {
  gap: 3px;
  line-height: 1.65;
}
.inline .action-copy strong {
  font-size: 13.5px;
}
.inline .action-copy > span,
.inline .action-copy small {
  font-size: 12px;
}
.inline .action-type {
  font-size: 10px;
}
.inline .action-sources {
  padding: 0 13px 9px 54px;
}
@media (max-width: 760px) {
  .setting-row {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 11px 12px;
  }
  .setting-switch {
    align-self: flex-end;
  }
  .segmented-pills {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
    box-sizing: border-box;
  }
  .segmented-pill {
    padding: 6px 8px;
  }
  .action-choice {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px 10px;
    padding: 12px 14px;
  }
  .action-type {
    justify-self: end;
  }
  .action-sources {
    padding-left: 14px;
  }
  .inline .action-choice {
    grid-template-columns: 28px minmax(0, 1fr) 12px;
    padding: 10px 11px;
  }
  .inline .action-choice > i {
    grid-column: 3;
    grid-row: 1 / span 2;
  }
  .inline .action-sources {
    padding-left: 48px;
  }
  .inline-heading {
    grid-template-columns: minmax(16px, 1fr) auto minmax(16px, 1fr);
    gap: 8px;
  }
  .heading-rule:first-child {
    grid-column: 1;
    grid-row: 1;
  }
  .heading-title {
    grid-column: 2;
    grid-row: 1;
  }
  .heading-rule:last-child {
    grid-column: 3;
    grid-row: 1;
  }
  .inline-controls {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-content: center;
  }
}
@media (prefers-reduced-motion: reduce) {
  .action-card,
  .action-choice > i,
  .source-chip,
  .quick-actions button,
  .setting-row,
  .setting-icon,
  .setting-switch,
  .switch-track,
  .switch-thumb,
  .segmented-pill,
  .inline-pill {
    transition: none;
  }
  .action-card:hover:has(.action-choice:not(:disabled)),
  .action-card:hover .action-choice > i {
    transform: none;
  }
}
</style>
