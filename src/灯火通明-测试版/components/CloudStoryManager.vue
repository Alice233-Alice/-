<template>
  <section class="story-manager" aria-label="故事管理" @keydown.esc.stop="$emit('close')">
    <header class="manager-heading">
      <div>
        <h3>故事管理工坊</h3>
        <p>编辑五维剧本内核或自由文稿，预览玩家视角后发布到共享故事库。</p>
      </div>
      <button type="button" @click="$emit('close')">关闭管理</button>
    </header>
    <p class="repository-note">
      故事仓库：<a :href="STORY_REPOSITORY_URL" target="_blank" rel="noopener noreferrer">
        {{ STORY_REPOSITORY.owner }}/{{ STORY_REPOSITORY.repo }}
      </a>
    </p>
    <div class="credentials">
      <label
        >发布凭证
        <input
          v-model="editor.token"
          type="password"
          autocomplete="off"
          :spellcheck="false"
          :disabled="editor.busy"
          placeholder="专用于故事仓库的 GitHub Token"
        />
      </label>
      <button type="button" :disabled="editor.busy || !editor.token.trim()" @click="editor.load">
        {{ editor.loaded ? '重新载入云端版本' : '载入云端版本' }}
      </button>
    </div>
    <p class="manager-note">
      凭证需具有此仓库的 Contents 读写权限，仅保留在本次管理窗口内存中，关闭即清除。公开仓库中的文稿可被下载。
      <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer"
        >创建专用凭证</a
      >
    </p>
    <p v-if="editor.busy" role="status">正在与故事库同步……</p>
    <p v-if="editor.error" class="manager-error" role="alert">{{ editor.error }}</p>
    <p v-if="editor.notice" class="manager-note" role="status">{{ editor.notice }}</p>
    <a v-if="editor.commitUrl" :href="editor.commitUrl" target="_blank" rel="noopener noreferrer">查看本次提交</a>

    <div v-if="editor.loaded" class="published-stories">
      <h4>已发布故事</h4>
      <p v-if="!editor.library.stories.length" class="manager-note">故事库尚为空，可以发布第一篇文稿。</p>
      <article v-for="story in editor.library.stories" :key="story.id">
        <div class="published-row">
          <span
            >{{ story.name }}<small>第 {{ story.revision }} 版</small
            ><small v-if="story.kernel" class="kernel-tag">五维内核</small></span
          >
          <div class="manager-actions">
            <button type="button" :disabled="editor.busy" @click="editor.edit(story)">载入文稿</button>
            <button
              type="button"
              :disabled="editor.busy"
              :aria-expanded="editor.removalId === story.id"
              @click="editor.removalId = editor.removalId === story.id ? '' : story.id"
            >
              下架
            </button>
          </div>
        </div>
        <div v-if="editor.removalId === story.id" class="withdraw-confirm">
          <p>下架「{{ story.name }}」后，玩家已保存的行旅继续保留。</p>
          <button type="button" :disabled="editor.busy" @click="editor.withdraw(story.id)">确认下架</button>
          <button type="button" :disabled="editor.busy" @click="editor.removalId = ''">取消</button>
        </div>
      </article>
    </div>

    <form @submit.prevent="editor.publish">
      <div class="manager-heading">
        <h4>{{ editor.draft.revision ? '编辑故事' : '新建故事' }}</h4>
        <div class="manager-actions">
          <div class="mode-switch" role="group" aria-label="剧本编辑模式">
            <button
              type="button"
              :aria-pressed="editor.editMode === 'kernel'"
              :disabled="editor.busy"
              @click="switchMode('kernel')"
            >
              <i class="fa-solid fa-diagram-project"></i>五维内核模式
            </button>
            <button
              type="button"
              :aria-pressed="editor.editMode === 'free'"
              :disabled="editor.busy"
              @click="switchMode('free')"
            >
              <i class="fa-solid fa-file-lines"></i>自由文稿模式
            </button>
          </div>
          <button type="button" :disabled="editor.busy" @click="editor.create">另写一篇</button>
        </div>
      </div>

      <fieldset :disabled="editor.busy">
        <div class="form-grid">
          <label>故事名称<input v-model="editor.draft.name" maxlength="24" required /></label>
          <label
            >题材<input v-model="editor.draft.genresText" placeholder="例如：奇案诡事、江湖恩仇；用顿号分隔" required
          /></label>
          <label
            >篇幅<select v-model="editor.draft.length">
              <option v-for="length in STORY_LENGTHS" :key="length" :value="length">{{ length }}</option>
            </select></label
          >
        </div>
        <label
          >同行建议（可选）
          <input
            v-model="editor.draft.companionHint"
            maxlength="120"
            placeholder="例如：适合携清冷剑修或通晓医毒、幽冥因果的同行人入局"
          />
        </label>
        <label>玩家可读的简介<textarea v-model="editor.draft.lead" rows="3" maxlength="220" required></textarea></label>
        <label>此行所求<textarea v-model="editor.draft.goal" rows="2" maxlength="160" required></textarea></label>
        <label>入手方式<textarea v-model="editor.draft.step" rows="2" maxlength="220" required></textarea></label>
        <label class="manuscript-import"
          >导入幕后文稿（支持五维标题自动拆解）
          <input type="file" accept=".md,.txt,text/markdown,text/plain" @change="importFile" />
        </label>

        <div v-if="editor.editMode === 'kernel' && editor.draft.kernel" class="kernel-editor">
          <div class="kernel-section">
            <label
              >戏核（幕后核心真相与利益死结，限 320 字）
              <textarea
                v-model="editor.draft.kernel.戏核"
                rows="3"
                maxlength="320"
                required
                placeholder="写清表面传闻之下的真实隐情、核心矛盾与不可妥协的执念。"
              ></textarea>
            </label>
            <label
              >位格与同行戏位（仙凡双解路径与同行人发挥空间，限 320 字）
              <textarea
                v-model="editor.draft.kernel.位格与同行戏位"
                rows="3"
                maxlength="320"
                required
                placeholder="写明凡躯武人与修士分别如何切入破局，以及同行红颜可介入的对手戏。"
              ></textarea>
            </label>
          </div>

          <div class="kernel-group">
            <div class="kernel-group-head">
              <h5>人物算盘（{{ editor.draft.kernel.人物算盘.length }} / 4）</h5>
              <button
                type="button"
                class="sub-action"
                :disabled="editor.draft.kernel.人物算盘.length >= 4"
                @click="addNpcRow"
              >
                <i class="fa-solid fa-plus"></i>新增人物
              </button>
            </div>
            <div
              v-for="(npc, index) in editor.draft.kernel.人物算盘"
              :key="`npc-${index}`"
              class="kernel-card-row"
            >
              <div class="kernel-row-head">
                <label class="inline-field"
                  >人物名号
                  <input v-model="npc.人物" maxlength="32" required placeholder="例如：沈蘅（客栈掌柜）" />
                </label>
                <button
                  type="button"
                  class="remove-row-btn"
                  :disabled="editor.draft.kernel.人物算盘.length <= 1"
                  @click="removeNpcRow(index)"
                >
                  移除
                </button>
              </div>
              <div class="kernel-pair-grid">
                <label
                  >心中算盘（限 160 字）
                  <textarea
                    v-model="npc.算盘"
                    rows="2"
                    maxlength="160"
                    required
                    placeholder="此人图什么、打算借玩家或局势办成什么事。"
                  ></textarea>
                </label>
                <label
                  >软肋与筹码（限 160 字）
                  <textarea
                    v-model="npc.软肋与筹码"
                    rows="2"
                    maxlength="160"
                    required
                    placeholder="玩家可借力交易的筹码，或能拿捏其分寸的软肋。"
                  ></textarea>
                </label>
              </div>
            </div>
          </div>

          <div class="kernel-group">
            <div class="kernel-group-head">
              <h5>三幕脉络（初探 / 变生 / 收官自动防剧透分层）</h5>
            </div>
            <div class="acts-grid">
              <label class="act-box"
                ><span>第一幕 · 初探（限 650 字）</span>
                <textarea
                  v-model="editor.draft.kernel.三幕脉络.初探"
                  rows="4"
                  maxlength="650"
                  required
                  placeholder="玩家入局时能察觉的表层异象、可查线索与初步试探。"
                ></textarea>
              </label>
              <label class="act-box"
                ><span>第二幕 · 变生（限 750 字）</span>
                <textarea
                  v-model="editor.draft.kernel.三幕脉络.变生"
                  rows="4"
                  maxlength="750"
                  required
                  placeholder="内情露出端倪后的风波转折、利益冲突与两难抉择。"
                ></textarea>
              </label>
              <label class="act-box"
                ><span>第三幕 · 收官（限 750 字）</span>
                <textarea
                  v-model="editor.draft.kernel.三幕脉络.收官"
                  rows="4"
                  maxlength="750"
                  required
                  placeholder="矛盾摊牌的终局舞台、关键对峙与善后落点。"
                ></textarea>
              </label>
            </div>
          </div>

          <div class="kernel-group">
            <div class="kernel-group-head">
              <h5>落幕契约（{{ editor.draft.kernel.落幕契约.length }} / 4，至少 2 项）</h5>
              <button
                type="button"
                class="sub-action"
                :disabled="editor.draft.kernel.落幕契约.length >= 4"
                @click="addOutcomeRow"
              >
                <i class="fa-solid fa-plus"></i>新增落幕方向
              </button>
            </div>
            <div
              v-for="(outcome, index) in editor.draft.kernel.落幕契约"
              :key="`outcome-${index}`"
              class="kernel-card-row"
            >
              <div class="kernel-row-head">
                <label class="inline-field"
                  >落幕方向（限 40 字）
                  <input v-model="outcome.方向" maxlength="40" required placeholder="例如：断灯破妄·护客出山" />
                </label>
                <button
                  type="button"
                  class="remove-row-btn"
                  :disabled="editor.draft.kernel.落幕契约.length <= 2"
                  @click="removeOutcomeRow(index)"
                >
                  移除
                </button>
              </div>
              <div class="kernel-pair-grid">
                <label
                  >条件与代价（限 200 字）
                  <textarea
                    v-model="outcome.条件与代价"
                    rows="2"
                    maxlength="200"
                    required
                    placeholder="促成此结局需完成的关键行动，及相应取舍与代价。"
                  ></textarea>
                </label>
                <label
                  >变动结果（限 260 字）
                  <textarea
                    v-model="outcome.变动结果"
                    rows="2"
                    maxlength="260"
                    required
                    placeholder="落幕后在同行羁绊、器物银钱、世闻格局与余响中的长远改变。"
                  ></textarea>
                </label>
              </div>
            </div>
          </div>
        </div>

        <label v-else
          >幕后故事蓝图<textarea
            v-model="editor.draft.blueprint"
            rows="12"
            required
            placeholder="写清固定真相、人物动机、关键节点、可调查线索、结局条件，以及允许随玩家行动变化的部分。"
          ></textarea>
        </label>

        <p class="manager-note">
          幕后蓝图与五维内核随选篇存入行旅，仅在作者管理中展示，行旅推进时按三幕自动防剧透载入。已开始的行旅继续使用选篇时保存的版本。
        </p>
        <div class="manager-actions">
          <button type="button" :aria-expanded="editor.preview" @click="editor.preview = !editor.preview">
            玩家视角预览
          </button>
          <button type="submit" :disabled="!editor.loaded || !editor.token.trim()">发布故事</button>
        </div>
      </fieldset>

      <article v-if="editor.preview" class="story-preview" aria-label="玩家视角预览">
        <small>{{ editor.draft.genresText || '未填题材' }} · {{ editor.draft.length }}</small>
        <h3>{{ editor.draft.name || '待填写名称' }}</h3>
        <p v-if="editor.draft.companionHint" class="preview-companion">
          <i class="fa-solid fa-user-group"></i>同行相性：{{ editor.draft.companionHint }}
        </p>
        <p>{{ editor.draft.lead || '待填写简介' }}</p>
        <p><strong>远望所求：</strong>{{ editor.draft.goal }}</p>
        <p><strong>起手动作：</strong>{{ editor.draft.step }}</p>
      </article>
    </form>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, watch } from 'vue';
import { STORY_LENGTHS, STORY_REPOSITORY, STORY_REPOSITORY_URL, type StoryLibrary } from '../cloud-stories';
import { useCloudStoryEditor } from '../cloud-story-editor';
import { useJourneyStore } from '../stores/journey-store';

const emit = defineEmits<{ close: []; published: [library: StoryLibrary] }>();
const journeys = useJourneyStore();
const editor = reactive(useCloudStoryEditor(library => emit('published', library)));

const consumePendingDraft = () => {
  if (!journeys.pendingWorkshopDraft) return;
  const incoming = journeys.consumeWorkshopDraft();
  if (incoming) editor.applyExternalDraft(incoming);
};

onMounted(consumePendingDraft);
watch(() => journeys.pendingWorkshopDraft, consumePendingDraft, { immediate: true });

const switchMode = (mode: 'kernel' | 'free') => {
  if (mode === 'kernel') editor.ensureDraftKernel();
  editor.editMode = mode;
};

const addNpcRow = () => {
  editor.ensureDraftKernel();
  const list = editor.draft.kernel?.人物算盘;
  if (list && list.length < 4) list.push({ 人物: '', 算盘: '', 软肋与筹码: '' });
};

const removeNpcRow = (index: number) => {
  const list = editor.draft.kernel?.人物算盘;
  if (list && list.length > 1) list.splice(index, 1);
};

const addOutcomeRow = () => {
  editor.ensureDraftKernel();
  const list = editor.draft.kernel?.落幕契约;
  if (list && list.length < 4) list.push({ 方向: '', 条件与代价: '', 变动结果: '' });
};

const removeOutcomeRow = (index: number) => {
  const list = editor.draft.kernel?.落幕契约;
  if (list && list.length > 2) list.splice(index, 1);
};

const importFile = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (file) await editor.importManuscript(file);
};
</script>

<style scoped lang="scss">
.story-manager {
  margin-top: 16px;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-strong));
  border-radius: var(--radius-md, 10px);
  background: var(--surface-inset);
  color: var(--text-primary);
  overflow-wrap: anywhere;
  min-width: 0;
}
.manager-heading,
.published-row,
.manager-actions,
.credentials,
.kernel-group-head,
.kernel-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
h3,
h4,
h5,
p {
  margin: 0;
}
h3,
h4,
h5 {
  font-weight: 600;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
}
h5 {
  color: var(--gold);
  font-size: 13.5px;
  letter-spacing: 0.04em;
}
.manager-heading p,
.repository-note,
.manager-note,
small {
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.9;
}
.manager-note,
.repository-note,
[role='status'],
[role='alert'] {
  margin-top: 10px;
}
a {
  color: var(--gold);
}
button,
input,
textarea,
select {
  font: inherit;
  color: inherit;
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: var(--button-bg);
  color: var(--gold);
  font-size: 12px;
  cursor: pointer;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
button:hover:not(:disabled) {
  background: var(--button-hover);
}
button:focus-visible,
input:focus-visible,
textarea:focus-visible,
select:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.mode-switch {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 3px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface) 72%, transparent);
}
.mode-switch button {
  padding: 6px 11px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
}
.mode-switch button[aria-pressed='true'] {
  border-color: color-mix(in srgb, var(--gold) 44%, transparent);
  background: color-mix(in srgb, var(--gold) 14%, transparent);
  color: var(--gold);
}
.credentials {
  margin-top: 14px;
  align-items: flex-end;
}
.credentials label {
  flex: 1;
  min-width: 0;
}
label {
  display: grid;
  gap: 6px;
  font-size: 13px;
  min-width: 0;
}
input,
textarea,
select {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: var(--surface);
}
textarea {
  resize: vertical;
  line-height: 1.8;
}
.manager-error {
  color: var(--semantic-danger);
  line-height: 1.8;
}
.published-stories,
form {
  margin-top: 20px;
  border-top: 1px solid var(--line-subtle);
  padding-top: 16px;
}
.published-stories article {
  padding-block: 10px;
  border-bottom: 1px solid var(--line-subtle);
}
small {
  margin-left: 8px;
}
.kernel-tag {
  padding: 1px 7px;
  border: 1px solid color-mix(in srgb, var(--jade) 36%, transparent);
  border-radius: var(--radius-pill, 999px);
  color: var(--jade);
  font-size: 11px;
}
.manager-actions {
  justify-content: flex-start;
}
.withdraw-confirm {
  margin-top: 10px;
  line-height: 1.9;
}
.withdraw-confirm button {
  margin: 8px 8px 0 0;
}
fieldset {
  display: grid;
  min-width: 0;
  gap: 14px;
  margin: 14px 0 0;
  padding: 0;
  border: 0;
}
.form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 110px;
  gap: 12px;
}
.kernel-editor {
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-md, 8px);
  background: color-mix(in srgb, var(--surface) 42%, transparent);
}
.kernel-section,
.kernel-group {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.kernel-group {
  padding-top: 12px;
  border-top: 1px solid var(--line-subtle);
}
.kernel-card-row {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
}
.kernel-row-head {
  align-items: flex-end;
}
.inline-field {
  flex: 1;
  min-width: 0;
}
.remove-row-btn {
  color: var(--semantic-danger);
  border-color: color-mix(in srgb, var(--semantic-danger) 30%, var(--line-subtle));
}
.sub-action {
  padding: 6px 10px;
  font-size: 11.5px;
}
.kernel-pair-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.acts-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.act-box {
  padding: 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: color-mix(in srgb, var(--surface-inset) 60%, transparent);
}
.act-box > span {
  color: var(--gold-soft);
  font-size: 12px;
  font-weight: 500;
}
.story-preview {
  display: grid;
  gap: 10px;
  margin-top: 16px;
  padding: 16px;
  border: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-subtle));
  border-radius: var(--radius-md, 8px);
  background: color-mix(in srgb, var(--gold) 4%, var(--surface));
  line-height: 1.9;
}
.story-preview small {
  margin: 0;
  color: var(--gold);
}
.preview-companion {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--jade);
  font-size: 12px;
}
@media (max-width: 780px) {
  .acts-grid,
  .kernel-pair-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 650px) {
  .story-manager {
    padding: 14px 10px;
  }
  .form-grid {
    grid-template-columns: 1fr;
  }
  .credentials {
    display: grid;
    grid-template-columns: 1fr;
  }
  .kernel-editor {
    padding: 10px;
  }
}
@media (pointer: coarse) {
  input,
  textarea,
  select {
    font-size: 16px;
  }
  button {
    min-height: 44px;
  }
}
</style>
