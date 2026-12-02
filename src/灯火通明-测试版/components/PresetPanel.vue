<template>
  <div class="preset-panel panel">
    <div class="preset-header">
      <h3><i class="fa-solid fa-sliders"></i> 开局预设</h3>
      <p class="preset-desc">自定义角色初始属性，增加游戏自由度</p>
    </div>

    <div class="preset-content">
      <!-- 仅开局一显示：手动编辑自定义开场正文 -->
      <div v-if="isCustomOpeningEditable" class="preset-section custom-opening-section">
        <div class="section-title">
          <i class="fa-solid fa-pen-fancy"></i>
          <span>自定义开局正文</span>
        </div>
        <div class="inline-hint opening-hint">只会更新开局一，其他固定开局正文不会被覆盖。</div>
        <textarea
          v-model="customOpeningText"
          class="opening-textarea"
          rows="8"
          placeholder="填写开场场景、当前事件和希望从哪里开始。无需填写性别，人物设定继续沿用世界书。"
        ></textarea>
      </div>

      <!-- 境界修为 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-circle-radiation"></i>
          <span>境界修为</span>
        </div>
        <div class="form-row">
          <label>境界等级</label>
          <div class="input-with-hint">
            <input v-model.number="formData.等级" type="number" min="1" :max="maxRealmLevel" />
            <span class="realm-hint">{{ currentRealmDescription }}</span>
          </div>
        </div>
        <div class="form-row">
          <label>当前修为</label>
          <input v-model.number="formData.修为" type="number" min="0" />
        </div>
      </div>

      <!-- 资质天赋 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-gem"></i>
          <span>资质天赋</span>
        </div>
        <div class="form-row">
          <label>灵根</label>
          <input v-model="formData.灵根" type="text" />
        </div>
        <div class="form-row">
          <label>体质</label>
          <input v-model="formData.体质" type="text" />
        </div>
      </div>

      <!-- 功法兵器 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-book-open-reader"></i>
          <span>功法兵器</span>
        </div>
        <div class="form-row">
          <label>功法</label>
          <input v-model="formData.功法" type="text" />
        </div>
        <div class="form-row">
          <label>本命兵器</label>
          <input v-model="formData.本命兵器" type="text" />
        </div>
      </div>

      <!-- 资源财富 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-coins"></i>
          <span>资源财富</span>
        </div>
        <div v-for="grade in SPIRIT_STONE_GRADES" :key="grade" class="form-row">
          <label>{{ grade }}</label>
          <input v-model.number="formData.灵石[grade]" type="number" min="0" step="1" :aria-label="grade" />
        </div>
        <div class="inline-hint">四品分别记录实际枚数，百进制折算用于汇总；兑换依剧情结算。</div>
      </div>

      <!-- 身份信息 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-user"></i>
          <span>身份信息</span>
        </div>
        <div class="form-row">
          <label>姓名</label>
          <input v-model="formData.姓名" type="text" />
        </div>
        <div class="form-row">
          <label>宗门</label>
          <input v-model="formData.宗门" type="text" />
        </div>
        <div class="form-row">
          <label>出身</label>
          <input v-model="formData.出身" type="text" />
        </div>
        <div class="form-row">
          <label>已活岁月</label>
          <input v-model.number="formData.已活岁月" type="number" min="0" />
        </div>
      </div>

      <!-- 位置信息 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-map-location-dot"></i>
          <span>位置信息</span>
        </div>
        <div class="form-row">
          <label>当前区域</label>
          <input v-model="formData.当前区域" type="text" />
        </div>
        <div class="form-row">
          <label>所属层级</label>
          <input v-model="formData.所属层级" type="text" />
        </div>
        <div class="form-row vertical">
          <label>当前处境</label>
          <textarea
            v-model="formData.当前处境"
            rows="3"
            placeholder="一句话说明人在哪里、和谁在一起、眼下要做什么"
          ></textarea>
        </div>
      </div>

      <!-- 身心与历劫状态 -->
      <div class="preset-section">
        <div class="section-title">
          <i class="fa-solid fa-bolt"></i>
          <span>身心与历劫状态</span>
        </div>
        <div v-for="burden in BURDEN_FIELDS" :key="burden.key" class="form-row">
          <label>{{ burden.key }}</label>
          <input v-model.trim="formData.战斗状态.负荷[burden.key]" type="text" :list="burden.listId" />
          <datalist :id="burden.listId">
            <option v-for="option in burden.options" :key="option" :value="option">{{ option }}</option>
          </datalist>
        </div>
        <div class="form-row">
          <label>正在渡劫</label>
          <select v-model="formData.渡劫状态.正在渡劫">
            <option :value="false">否</option>
            <option :value="true">是</option>
          </select>
        </div>
        <div class="form-row">
          <label>劫种</label>
          <select v-model="formData.渡劫状态.劫种">
            <option v-for="kind in TRIBULATION_KIND_OPTIONS" :key="kind" :value="kind">{{ kind }}</option>
          </select>
        </div>
        <div class="form-row">
          <label>劫难等级</label>
          <select v-model="formData.渡劫状态.劫难等级">
            <option v-for="level in TRIBULATION_LEVEL_OPTIONS" :key="level" :value="level">{{ level }}</option>
          </select>
        </div>
        <div class="form-row">
          <label>当前阶段</label>
          <input v-model.number="formData.渡劫状态.当前阶段" type="number" min="0" max="9" />
        </div>
        <div class="form-row">
          <label>总阶段数</label>
          <input v-model.number="formData.渡劫状态.总阶段数" type="number" min="0" max="9" />
        </div>
        <div class="form-row">
          <label>劫力承受</label>
          <input v-model.number="formData.渡劫状态.劫力承受" type="number" min="0" max="100" />
        </div>
        <div class="form-row form-row-top">
          <label>劫难描述</label>
          <textarea v-model="formData.渡劫状态.劫难描述" rows="2" placeholder="如：天雷三重，心魔并起" />
        </div>
        <div class="form-row form-row-top">
          <label>触发原因</label>
          <textarea v-model="formData.渡劫状态.触发原因" rows="2" placeholder="如：破境冲关，心境不稳" />
        </div>
        <div class="inline-hint">未处于渡劫中时，系统会自动清空活动中的劫难阶段与描述，仅保留结果类信息。</div>
      </div>

      <!-- 行踪任务 -->
      <PresetRecordSection
        v-model:records="formData.任务列表"
        title="行踪任务"
        icon="fa-solid fa-scroll"
        hint="这里维护行事页的进行中任务及关联线索；应用时会覆盖当前任务列表。"
        empty-text="暂无任务，点击右上角添加"
        name-placeholder="任务名称"
        :rows="QUEST_FIELD_ROWS"
        :create-entry="createDefaultQuest"
      />

      <!-- 红颜初始关系 -->
      <PresetCompanionSection
        :library="红颜角色库"
        :companions="formData.红颜"
        @toggle="toggleCompanion"
        @remove="removeCompanion"
      />

      <!-- 神通与三类物品容器（配置化驱动） -->
      <PresetRecordSection
        v-for="section in collectionSections"
        :key="section.key"
        v-model:records="formData[section.key]"
        :title="section.title"
        :icon="section.icon"
        :hint="section.hint"
        :empty-text="section.emptyText"
        :name-placeholder="section.namePlaceholder"
        :rows="section.rows"
        :create-entry="section.createEntry"
      />
    </div>

    <!-- 操作按钮 -->
    <div class="preset-actions">
      <button class="btn-apply" @click="applyPreset">
        <i class="fa-solid fa-check"></i>
        应用预设
      </button>
      <button class="btn-reset" @click="resetToDefault">
        <i class="fa-solid fa-rotate-left"></i>
        恢复默认
      </button>
    </div>

    <!-- 导入导出按钮 -->
    <div class="preset-actions secondary">
      <button class="btn-export" @click="exportPreset">
        <i class="fa-solid fa-file-export"></i>
        导出预设
      </button>
      <button class="btn-import" @click="triggerImport">
        <i class="fa-solid fa-file-import"></i>
        导入预设
      </button>
      <input ref="fileInput" type="file" accept=".json" style="display: none" @change="importPreset" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { copyQuestForPreset, type QuestPresetData as QuestData } from '../quest-preset';
import {
  addSpiritStoneLedgers,
  CompanionSchema,
  extractSpiritStoneFromInventory,
  isSpiritStoneCurrencyItem,
  normalizeSpiritStoneLedger,
  ProtagonistSchema,
  REALM_NAMES,
  REALM_STAGES,
  Schema,
  type SchemaType,
  SPIRIT_STONE_GRADES,
} from '../schema';
import { useDataStore } from '../store';
import PresetCompanionSection, {
  type PresetCompanionData as CompanionData,
  type PresetCompanionSkillData as SkillData,
} from './PresetCompanionSection.vue';
import PresetRecordSection, { type PresetRecordFieldSpec } from './PresetRecordSection.vue';

const store = useDataStore();

const fileInput = ref<HTMLInputElement | null>(null);
const MANUAL_TRANSIENT_OVERRIDE_PATH = 'stat_data._系统设置._临时状态手动覆盖签名';
const CUSTOM_OPENING_SWIPE_ID = 1;
const CUSTOM_OPENING_TITLE = '【开局一·自定义】';
const CUSTOM_OPENING_CONTROL_BLOCK_PATTERN =
  /<UpdateVariable>[\s\S]*?<\/UpdateVariable>|<visual_cards>[\s\S]*?<\/visual_cards>/gi;

const isCustomOpeningEditable = ref(false);
const customOpeningText = ref('');
const customOpeningControlBlocks = ref('');

const maxRealmLevel = REALM_NAMES.length * REALM_STAGES.length;
const ITEM_CONTAINERS = ['法宝', '背包', '杂物袋'] as const;
type ItemContainerKey = (typeof ITEM_CONTAINERS)[number];

const BURDEN_FIELDS = [
  { key: '真元', listId: 'essence-burden-options', options: ['充盈', '尚足', '吃紧', '枯竭'] },
  { key: '神识', listId: 'soul-burden-options', options: ['澄明', '疲乏', '动荡', '受创'] },
  { key: '肉身', listId: 'body-burden-options', options: ['无恙', '轻创', '重创', '濒危'] },
] as const;

const TRIBULATION_KIND_OPTIONS = ['无', '雷劫', '心劫', '天劫', '情劫', '因果劫', '红尘劫', '轮回劫'] as const;
const TRIBULATION_LEVEL_OPTIONS = ['无', '小劫', '中劫', '大劫', '天罚'] as const;

const QUEST_FIELD_ROWS: readonly (readonly PresetRecordFieldSpec[])[] = [
  [{ key: '类型', label: '任务类型', type: 'select', options: ['主线', '支线', '每日', '临危受命', '秘境探索'] }],
  [{ key: '目标', label: '任务目标', type: 'textarea', placeholder: '如：前往栖月洞府寻药，为疗伤做准备', full: true }],
  [{ key: '进度', label: '任务进度', type: 'textarea', placeholder: '已完成的事项或已发现的线索', full: true }],
  [{ key: '下一步', label: '下一步', type: 'textarea', placeholder: '尚待完成的事项，未明确时可留空', full: true }],
  [{ key: '关联人物', label: '关联人物', type: 'tags', placeholder: '多个名称用顿号分隔，沿用资料中的名称', full: true }],
  [{ key: '关联地点', label: '关联地点', type: 'tags', placeholder: '多个名称用顿号分隔，沿用资料中的名称', full: true }],
  [{ key: '关联物品', label: '关联物品', type: 'tags', placeholder: '多个名称用顿号分隔，沿用资料中的名称', full: true }],
  [{ key: '关联事件ID', label: '关联事件ID', type: 'text', placeholder: '对应世界图志中的现有事件名称，可留空', full: true }],
];

const SKILL_FIELD_ROWS: readonly (readonly PresetRecordFieldSpec[])[] = [
  [
    { key: '类型', label: '类型', type: 'select', options: ['功法', '神通', '秘术'] },
    { key: '品阶', label: '品阶', type: 'select', options: ['凡', '黄', '玄', '地', '天', '仙', '圣', '先天'] },
    { key: '熟练度', label: '熟练度', type: 'select', options: ['入门', '熟练', '精通', '大成', '圆满', '化境'] },
  ],
  [{ key: '描述', label: '描述', type: 'textarea', placeholder: '神通描述...', full: true }],
];

const TREASURE_FIELD_ROWS: readonly (readonly PresetRecordFieldSpec[])[] = [
  [
    {
      key: '品阶',
      label: '品阶',
      type: 'select',
      options: ['凡器', '法器', '灵器', '法宝', '灵宝', '仙器', '圣器', '道器'],
    },
    { key: '数量', label: '数量', type: 'number', min: 1 },
  ],
  [{ key: '描述', label: '描述', type: 'textarea', placeholder: '法宝描述...', full: true }],
];

const createBagFieldRows = (rankPlaceholder: string): readonly (readonly PresetRecordFieldSpec[])[] => [
  [
    { key: '品阶', label: '品阶', type: 'text', placeholder: rankPlaceholder },
    { key: '数量', label: '数量', type: 'number', min: 1 },
  ],
  [{ key: '描述', label: '描述', type: 'textarea', placeholder: '物品描述...', full: true }],
];

interface ItemData {
  名称: string;
  描述: string;
  品阶: string;
  数量: number;
}

type CharacterLibraryData = SchemaType['红颜角色库'][string];

interface CombatStatusData {
  负荷: SchemaType['本尊']['战斗状态']['负荷'];
}

type TribulationStatusData = Pick<
  SchemaType['本尊']['渡劫状态'],
  '正在渡劫' | '劫种' | '劫难等级' | '当前阶段' | '总阶段数' | '劫力承受' | '劫难描述' | '触发原因'
>;

const createDefaultQuest = (): QuestData =>
  copyQuestForPreset({
    名称: '新任务',
    类型: '支线',
    目标: '',
    状态: '进行中',
    创建时间: Date.now(),
  });

const collectionSections = [
  {
    key: '神通列表' as const,
    title: '神通列表',
    icon: 'fa-solid fa-wand-magic-sparkles',
    hint: undefined,
    emptyText: '暂无神通，点击右上角添加',
    namePlaceholder: '神通名称',
    rows: SKILL_FIELD_ROWS,
    createEntry: (): SkillData => ({
      名称: '新神通',
      描述: '',
      类型: '神通',
      品阶: '凡',
      熟练度: '入门',
      领悟时间: Date.now(),
    }),
  },
  {
    key: '法宝' as const,
    title: '法宝',
    icon: 'fa-solid fa-gem',
    hint: undefined,
    emptyText: '暂无法宝，点击右上角添加',
    namePlaceholder: '法宝名称',
    rows: TREASURE_FIELD_ROWS,
    createEntry: (): ItemData => ({ 名称: '新法宝', 描述: '', 品阶: '法器', 数量: 1 }),
  },
  {
    key: '背包' as const,
    title: '储物戒',
    icon: 'fa-solid fa-box-open',
    hint: '功法玉简、丹药、材料放在储物戒；通用灵石不必重复登记成物品。',
    emptyText: '暂无物品，点击右上角添加',
    namePlaceholder: '物品名称',
    rows: createBagFieldRows('如：上品'),
    createEntry: (): ItemData => ({ 名称: '新物品', 描述: '', 品阶: '', 数量: 1 }),
  },
  {
    key: '杂物袋' as const,
    title: '杂物袋',
    icon: 'fa-solid fa-bag-shopping',
    hint: '随身杂物、凡俗用品放在杂物袋；通用灵石不必重复登记成物品。',
    emptyText: '暂无物品，点击右上角添加',
    namePlaceholder: '物品名称',
    rows: createBagFieldRows('如：凡物'),
    createEntry: (): ItemData => ({ 名称: '新杂物', 描述: '', 品阶: '', 数量: 1 }),
  },
] as const;

const getRealmDescription = (level: number): string => {
  if (level < 1 || level > maxRealmLevel) return '未知';
  const majorIdx = Math.floor((level - 1) / 4);
  const minorIdx = (level - 1) % 4;
  return `${REALM_NAMES[majorIdx]}${REALM_STAGES[minorIdx]}`;
};

const normalizeInventorySpiritStone = (items: Record<string, ItemData>) =>
  extractSpiritStoneFromInventory(_.cloneDeep(items));

const DEFAULT_STAT_DATA = Schema.parse({});
const 红颜角色库 = computed<Record<string, CharacterLibraryData>>(() => store.红颜角色库);

const copySkillsRecord = (source: Record<string, Partial<SkillData>> | undefined): Record<string, SkillData> =>
  Object.fromEntries(
    Object.entries(source ?? {}).map(([name, skill]) => [
      name,
      {
        名称: skill.名称 || name,
        描述: skill.描述 || '',
        类型: skill.类型 || '神通',
        品阶: skill.品阶 || '凡',
        熟练度: skill.熟练度 || '入门',
        领悟时间: skill.领悟时间 || Date.now(),
      },
    ]),
  );

const copyItemsRecord = (source: Record<string, Partial<ItemData>> | undefined): Record<string, ItemData> =>
  Object.fromEntries(
    Object.entries(source ?? {}).map(([name, item]) => [
      name,
      {
        名称: item.名称 || name,
        描述: item.描述 || '',
        品阶: item.品阶 || '',
        数量: item.数量 ?? 1,
      },
    ]),
  );

const createPresetFormData = (source: Pick<SchemaType, '本尊' | '红颜' | '任务列表' | '当前处境'>) => {
  const normalizedTreasures = normalizeInventorySpiritStone(copyItemsRecord(source.本尊.法宝));
  const normalizedBackpack = normalizeInventorySpiritStone(copyItemsRecord(source.本尊.背包));
  const normalizedMiscBag = normalizeInventorySpiritStone(copyItemsRecord(source.本尊.杂物袋));
  const 任务列表: Record<string, QuestData> = Object.fromEntries(
    Object.entries(source.任务列表).map(([taskId, task]) => [taskId, copyQuestForPreset(task)]),
  );
  const 红颜: Record<string, CompanionData> = Object.fromEntries(
    Object.entries(source.红颜).map(([name, companion]) => [
      name,
      {
        好感度: companion.好感度,
        关系: companion.关系,
        关系上下文: _.cloneDeep(companion.关系上下文),
        等级: companion.等级,
        修为: companion.修为,
        灵根: companion.灵根,
        体质: companion.体质,
        功法: companion.功法,
        本命兵器: companion.本命兵器,
        神通列表: copySkillsRecord(companion.神通列表),
        灵石: normalizeSpiritStoneLedger(companion.灵石),
        已活岁月: companion.已活岁月,
        尝试突破: companion.尝试突破,
        修炼状态: _.cloneDeep(companion.修炼状态),
        羁绊纪事: _.cloneDeep(companion.羁绊纪事),
      },
    ]),
  );
  const tribulation = source.本尊.渡劫状态;
  return {
    等级: source.本尊.等级,
    修为: source.本尊.修为,
    修炼状态: _.cloneDeep(source.本尊.修炼状态),
    灵根: source.本尊.灵根,
    体质: source.本尊.体质,
    功法: source.本尊.功法,
    本命兵器: source.本尊.本命兵器,
    灵石: addSpiritStoneLedgers(
      source.本尊.灵石,
      normalizedTreasures.spiritStone,
      normalizedBackpack.spiritStone,
      normalizedMiscBag.spiritStone,
    ),
    姓名: source.本尊.身份.姓名,
    宗门: source.本尊.身份.宗门,
    出身: source.本尊.身份.出身,
    已活岁月: source.本尊.已活岁月,
    当前区域: source.本尊.行踪.当前区域,
    所属层级: source.本尊.行踪.所属层级,
    当前处境: source.当前处境,
    战斗状态: {
      负荷: _.cloneDeep(source.本尊.战斗状态.负荷),
    } as CombatStatusData,
    渡劫状态: {
      正在渡劫: tribulation.正在渡劫,
      劫种: tribulation.劫种,
      劫难等级: tribulation.劫难等级,
      当前阶段: tribulation.当前阶段,
      总阶段数: tribulation.总阶段数,
      劫力承受: tribulation.劫力承受,
      劫难描述: tribulation.劫难描述,
      触发原因: tribulation.触发原因,
    } as TribulationStatusData,
    任务列表,
    神通列表: copySkillsRecord(source.本尊.神通列表),
    法宝: normalizedTreasures.inventory,
    背包: normalizedBackpack.inventory,
    杂物袋: normalizedMiscBag.inventory,
    红颜,
  };
};

const formData = ref(createPresetFormData(DEFAULT_STAT_DATA));
const currentRealmDescription = computed(() => getRealmDescription(formData.value.等级));

const createCompanionDataFromLibraryEntry = (charData: CharacterLibraryData): CompanionData => {
  const 神通列表: Record<string, SkillData> = {};
  if (Array.isArray(charData.通)) {
    charData.通.forEach((skillName: string) => {
      神通列表[skillName] = {
        名称: skillName,
        描述: '',
        类型: '神通',
        品阶: '天',
        熟练度: '精通',
        领悟时间: Date.now(),
      };
    });
  }

  return {
    好感度: 0,
    关系: '陌生人',
    关系上下文: {
      当前情绪: '',
      态度缘由: '',
      关系诉求: '',
      相处禁忌: '',
      未了约定: '',
    },
    等级: charData.级,
    修为: 0,
    灵根: charData.根,
    体质: charData.质,
    功法: charData.法,
    本命兵器: charData.器,
    神通列表,
    灵石: normalizeSpiritStoneLedger(),
    已活岁月: Number(charData.龄.match(/实(?:历)?\s*(\d+)/u)?.[1] ?? 0),
    尝试突破: false,
    修炼状态: CompanionSchema.parse({ 等级: charData.级 }).修炼状态,
    羁绊纪事: {},
  };
};

const toggleCompanion = (name: string) => {
  if (name in formData.value.红颜) {
    delete formData.value.红颜[name];
    return;
  }
  const charData = 红颜角色库.value[name];
  if (charData) {
    formData.value.红颜[name] = createCompanionDataFromLibraryEntry(charData);
  }
};

const removeCompanion = (name: string) => {
  delete formData.value.红颜[name];
};

const loadCurrentData = () => {
  formData.value = createPresetFormData(store);
};

const loadCustomOpeningContent = () => {
  isCustomOpeningEditable.value = false;
  customOpeningText.value = '';
  customOpeningControlBlocks.value = '';

  if (getCurrentMessageId() !== 0) return;

  const greetingMessage = getChatMessages(0, { include_swipes: true })[0];
  if (greetingMessage?.swipe_id !== CUSTOM_OPENING_SWIPE_ID || !greetingMessage.swipes?.[CUSTOM_OPENING_SWIPE_ID]) {
    return;
  }

  isCustomOpeningEditable.value = true;
  const rawContent = String(greetingMessage.swipes[CUSTOM_OPENING_SWIPE_ID]);
  customOpeningControlBlocks.value = (rawContent.match(CUSTOM_OPENING_CONTROL_BLOCK_PATTERN) ?? []).join('\n');
  customOpeningText.value = rawContent
    .replace(CUSTOM_OPENING_CONTROL_BLOCK_PATTERN, '')
    .replace(CUSTOM_OPENING_TITLE, '')
    .trim();
};

const normalizeCustomOpeningContent = (): string => {
  const narrative = customOpeningText.value.trim();
  const controlBlocks = customOpeningControlBlocks.value.trim();
  return [CUSTOM_OPENING_TITLE, narrative, controlBlocks].filter(Boolean).join('\n\n');
};

const applyCustomOpeningContent = async (content: string): Promise<boolean> => {
  if (!isCustomOpeningEditable.value) return true;

  try {
    const greetingMessage = getChatMessages(0, { include_swipes: true })[0];
    if (greetingMessage?.swipe_id !== CUSTOM_OPENING_SWIPE_ID || !greetingMessage.swipes?.[CUSTOM_OPENING_SWIPE_ID]) {
      toastr.error('当前已不是开局一，正文未修改');
      return false;
    }

    const swipes = _.cloneDeep(greetingMessage.swipes);
    swipes[CUSTOM_OPENING_SWIPE_ID] = content;
    await setChatMessages([{ message_id: greetingMessage.message_id, swipes, swipe_id: CUSTOM_OPENING_SWIPE_ID }], {
      refresh: 'affected',
    });
    customOpeningText.value = content;
    return true;
  } catch (error) {
    console.error('[踏月寻仙] 更新自定义开局正文失败', error);
    toastr.error('变量已应用，但自定义开局正文更新失败');
    return false;
  }
};

const keyByName = <T extends { 名称: string }>(entries: Record<string, T>): Record<string, T> => {
  const result: Record<string, T> = {};
  for (const entry of Object.values(entries)) {
    if (entry.名称) result[entry.名称] = entry;
  }
  return result;
};

const convertQuestsToMvu = () => {
  const result: Record<string, QuestData> = {};
  for (const [taskId, task] of Object.entries(formData.value.任务列表)) {
    if (!String(task.名称 || '').trim() && !String(task.目标 || '').trim()) {
      continue;
    }
    result[taskId] = copyQuestForPreset(task);
  }
  return result;
};

const convertCompanionsToMvu = () => {
  const result: Record<string, any> = {};
  for (const [name, companion] of Object.entries(formData.value.红颜)) {
    result[name] = {
      ...companion,
      神通列表: keyByName(companion.神通列表),
    };
  }
  return result;
};

const normalizeAllContainersForExportOrApply = () => {
  const normalizedTreasures = normalizeInventorySpiritStone(keyByName(formData.value.法宝));
  const normalizedBackpack = normalizeInventorySpiritStone(keyByName(formData.value.背包));
  const normalizedMiscBag = normalizeInventorySpiritStone(keyByName(formData.value.杂物袋));
  const normalizedSpiritStone = addSpiritStoneLedgers(
    formData.value.灵石,
    normalizedTreasures.spiritStone,
    normalizedBackpack.spiritStone,
    normalizedMiscBag.spiritStone,
  );
  return {
    法宝: normalizedTreasures.inventory,
    背包: normalizedBackpack.inventory,
    杂物袋: normalizedMiscBag.inventory,
    灵石: normalizedSpiritStone,
  };
};

const getCurrentFloorMessageContent = (): string => {
  try {
    const messages = getChatMessages(getCurrentMessageId());
    return String(messages?.[0]?.message || '');
  } catch {
    return '';
  }
};

const buildManualTransientOverride = (targetMessageId: number | 'latest', content: string) => ({
  narrativeSignature: `${String(targetMessageId)}::${content.length}::${content.slice(0, 120)}`,
  updatedAt: Date.now(),
});

const createPeaceCombatState = (status: CombatStatusData) => ({
  ..._.cloneDeep(DEFAULT_STAT_DATA.本尊.战斗状态),
  负荷: _.cloneDeep(status.负荷),
});

const applyPreset = async () => {
  const messageId = getCurrentMessageId();
  const customOpeningContent = isCustomOpeningEditable.value ? normalizeCustomOpeningContent() : '';
  const currentMessageContent = customOpeningContent || getCurrentFloorMessageContent();
  const containers = normalizeAllContainersForExportOrApply();
  const patchData = {
    本尊: {
      等级: formData.value.等级,
      修为: formData.value.修为,
      修炼状态: _.cloneDeep(formData.value.修炼状态),
      灵根: formData.value.灵根,
      体质: formData.value.体质,
      功法: formData.value.功法,
      本命兵器: formData.value.本命兵器,
      灵石: containers.灵石,
      已活岁月: formData.value.已活岁月,
      身份: {
        姓名: formData.value.姓名,
        宗门: formData.value.宗门,
        出身: formData.value.出身,
      },
      行踪: {
        当前区域: formData.value.当前区域,
        所属层级: formData.value.所属层级,
      },
      战斗状态: createPeaceCombatState(formData.value.战斗状态),
      当前敌人: {},
      渡劫状态: { ...formData.value.渡劫状态 },
      神通列表: keyByName(formData.value.神通列表),
      法宝: containers.法宝,
      背包: containers.背包,
      杂物袋: containers.杂物袋,
    },
    红颜: convertCompanionsToMvu(),
    任务列表: convertQuestsToMvu(),
    当前处境: formData.value.当前处境,
  };
  const favorSnapshot = Object.fromEntries(
    Object.entries(patchData.红颜).map(([name, companion]) => [name, Number(companion.好感度 ?? 0)]),
  ) as Record<string, number>;

  const applyToMessage = async (message_id: number | 'latest') => {
    const currentData = Mvu.getMvuData({ type: 'message', message_id });
    const nextData = _.cloneDeep(currentData ?? {});
    const currentStatData = _.get(nextData, 'stat_data', {}) as Record<string, unknown>;
    const mergedStatData = _.merge({}, currentStatData, patchData) as Record<string, unknown>;
    // 预设中的列表类数据应当“所填即最终结果”，不能和旧数据深度合并，否则会残留被删除项。
    _.set(mergedStatData, '本尊.神通列表', _.cloneDeep(patchData.本尊.神通列表));
    _.set(mergedStatData, '本尊.法宝', _.cloneDeep(patchData.本尊.法宝));
    _.set(mergedStatData, '本尊.背包', _.cloneDeep(patchData.本尊.背包));
    _.set(mergedStatData, '本尊.杂物袋', _.cloneDeep(patchData.本尊.杂物袋));
    _.set(mergedStatData, '本尊.战斗状态', _.cloneDeep(patchData.本尊.战斗状态));
    _.set(mergedStatData, '本尊.当前敌人', {});
    _.set(mergedStatData, '红颜', _.cloneDeep(patchData.红颜));
    _.set(mergedStatData, '任务列表', _.cloneDeep(patchData.任务列表));
    _.set(mergedStatData, '_好感度快照', _.cloneDeep(favorSnapshot));
    _.set(
      mergedStatData,
      '_系统设置._临时状态手动覆盖签名',
      buildManualTransientOverride(message_id, currentMessageContent).narrativeSignature,
    );
    _.set(nextData, 'stat_data', Schema.parse(mergedStatData));
    await Mvu.replaceMvuData(nextData, { type: 'message', message_id });
  };

  try {
    await waitGlobalInitialized('Mvu');

    const targetMessageIds: Array<number | 'latest'> = [messageId, 'latest'];
    for (const targetMessageId of targetMessageIds) {
      await applyToMessage(targetMessageId);
    }

    const openingUpdated = await applyCustomOpeningContent(customOpeningContent);
    store.refresh();
    if (openingUpdated) {
      toastr.success(isCustomOpeningEditable.value ? '预设与自定义开局已应用' : '预设已应用并同步到MVU变量');
    }
  } catch (e) {
    console.error('[踏月寻仙] 应用预设失败，回退到直接写入变量', e);

    updateVariablesWith(
      vars => {
        _.set(vars, 'stat_data.本尊.等级', formData.value.等级);
        _.set(vars, 'stat_data.本尊.修为', formData.value.修为);
        _.set(vars, 'stat_data.本尊.修炼状态', _.cloneDeep(formData.value.修炼状态));
        _.set(vars, 'stat_data.本尊.灵根', formData.value.灵根);
        _.set(vars, 'stat_data.本尊.体质', formData.value.体质);
        _.set(vars, 'stat_data.本尊.功法', formData.value.功法);
        _.set(vars, 'stat_data.本尊.本命兵器', formData.value.本命兵器);
        _.set(vars, 'stat_data.本尊.灵石', containers.灵石);
        _.set(vars, 'stat_data.本尊.已活岁月', formData.value.已活岁月);
        _.set(vars, 'stat_data.本尊.身份.姓名', formData.value.姓名);
        _.set(vars, 'stat_data.本尊.身份.宗门', formData.value.宗门);
        _.set(vars, 'stat_data.本尊.身份.出身', formData.value.出身);
        _.set(vars, 'stat_data.本尊.行踪.当前区域', formData.value.当前区域);
        _.set(vars, 'stat_data.本尊.行踪.所属层级', formData.value.所属层级);
        _.set(vars, 'stat_data.本尊.战斗状态', createPeaceCombatState(formData.value.战斗状态));
        _.set(vars, 'stat_data.本尊.当前敌人', {});
        _.set(vars, 'stat_data.本尊.渡劫状态', _.cloneDeep(formData.value.渡劫状态));
        _.set(vars, 'stat_data.本尊.神通列表', patchData.本尊.神通列表);
        _.set(vars, 'stat_data.本尊.法宝', containers.法宝);
        _.set(vars, 'stat_data.本尊.背包', containers.背包);
        _.set(vars, 'stat_data.本尊.杂物袋', containers.杂物袋);
        _.set(vars, 'stat_data.红颜', patchData.红颜);
        _.set(vars, 'stat_data.任务列表', patchData.任务列表);
        _.set(vars, 'stat_data.当前处境', formData.value.当前处境);
        _.set(vars, 'stat_data._好感度快照', favorSnapshot);
        _.set(
          vars,
          MANUAL_TRANSIENT_OVERRIDE_PATH,
          buildManualTransientOverride(messageId, currentMessageContent).narrativeSignature,
        );
        return vars;
      },
      { type: 'message', message_id: messageId },
    );

    await applyCustomOpeningContent(customOpeningContent);
    store.refresh();
    toastr.warning('预设已写入当前楼层，但MVU同步失败');
  }
};

const resetToDefault = () => {
  formData.value = createPresetFormData(DEFAULT_STAT_DATA);
  toastr.info('已恢复为默认值');
};

const exportPreset = () => {
  const containers = normalizeAllContainersForExportOrApply();
  const exportData = {
    version: '1.7',
    exportTime: new Date().toISOString(),
    preset: {
      基础属性: {
        等级: formData.value.等级,
        修为: formData.value.修为,
        修炼状态: _.cloneDeep(formData.value.修炼状态),
        灵根: formData.value.灵根,
        体质: formData.value.体质,
        功法: formData.value.功法,
        本命兵器: formData.value.本命兵器,
        灵石: containers.灵石,
        已活岁月: formData.value.已活岁月,
      },
      身份信息: {
        姓名: formData.value.姓名,
        宗门: formData.value.宗门,
        出身: formData.value.出身,
      },
      位置信息: {
        当前区域: formData.value.当前区域,
        所属层级: formData.value.所属层级,
        当前处境: formData.value.当前处境,
      },
      ...(isCustomOpeningEditable.value ? { 自定义开局正文: customOpeningText.value.trim() } : {}),
      历劫状态: {
        战斗状态: { 负荷: _.cloneDeep(formData.value.战斗状态.负荷) },
        渡劫状态: _.cloneDeep(formData.value.渡劫状态),
      },
      任务列表: convertQuestsToMvu(),
      神通列表: keyByName(formData.value.神通列表),
      法宝: containers.法宝,
      背包: containers.背包,
      杂物袋: containers.杂物袋,
      红颜: convertCompanionsToMvu(),
    },
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `踏月寻仙_预设_${formData.value.姓名 || '未命名'}_${new Date().toLocaleDateString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toastr.success('预设已导出');
};

const triggerImport = () => {
  fileInput.value?.click();
};

const importPreset = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target?.result as string);
      if (!data.preset) {
        toastr.error('无效的预设文件格式');
        return;
      }

      const preset = data.preset;
      const importsSpiritStone =
        Object.hasOwn(preset.基础属性 ?? {}, '灵石') ||
        ITEM_CONTAINERS.some(container =>
          Object.entries(preset[container] ?? {}).some(([key, item]) =>
            isSpiritStoneCurrencyItem(key, item as ItemData),
          ),
        );
      if (importsSpiritStone) {
        formData.value.灵石 = normalizeSpiritStoneLedger(preset.基础属性?.灵石);
      }

      if (preset.基础属性) {
        formData.value.等级 = preset.基础属性.等级 ?? formData.value.等级;
        formData.value.修为 = preset.基础属性.修为 ?? formData.value.修为;
        if (preset.基础属性.修炼状态 != null) {
          formData.value.修炼状态 = ProtagonistSchema.parse(preset.基础属性).修炼状态;
        }
        formData.value.灵根 = preset.基础属性.灵根 ?? formData.value.灵根;
        formData.value.体质 = preset.基础属性.体质 ?? formData.value.体质;
        formData.value.功法 = preset.基础属性.功法 ?? formData.value.功法;
        formData.value.本命兵器 = preset.基础属性.本命兵器 ?? formData.value.本命兵器;
        formData.value.灵石 = normalizeSpiritStoneLedger(preset.基础属性.灵石 ?? formData.value.灵石);
        formData.value.已活岁月 = preset.基础属性.已活岁月 ?? formData.value.已活岁月;
      }

      if (preset.身份信息) {
        formData.value.姓名 = preset.身份信息.姓名 ?? formData.value.姓名;
        formData.value.宗门 = preset.身份信息.宗门 ?? formData.value.宗门;
        formData.value.出身 = preset.身份信息.出身 ?? formData.value.出身;
      }

      if (preset.位置信息) {
        formData.value.当前区域 = preset.位置信息.当前区域 ?? formData.value.当前区域;
        formData.value.所属层级 = preset.位置信息.所属层级 ?? formData.value.所属层级;
        formData.value.当前处境 = preset.位置信息.当前处境 ?? formData.value.当前处境;
      }

      if (isCustomOpeningEditable.value && typeof preset.自定义开局正文 === 'string') {
        customOpeningText.value = preset.自定义开局正文;
      }

      if (preset.历劫状态?.战斗状态) {
        const migratedCombatState = Schema.parse({
          本尊: { 战斗状态: preset.历劫状态.战斗状态 },
        }).本尊.战斗状态;
        formData.value.战斗状态 = {
          负荷: _.cloneDeep(migratedCombatState.负荷),
        };
      }
      if (preset.历劫状态?.渡劫状态) {
        formData.value.渡劫状态 = {
          正在渡劫: preset.历劫状态.渡劫状态.正在渡劫 ?? formData.value.渡劫状态.正在渡劫,
          劫种: preset.历劫状态.渡劫状态.劫种 ?? formData.value.渡劫状态.劫种,
          劫难等级: preset.历劫状态.渡劫状态.劫难等级 ?? formData.value.渡劫状态.劫难等级,
          当前阶段: preset.历劫状态.渡劫状态.当前阶段 ?? formData.value.渡劫状态.当前阶段,
          总阶段数: preset.历劫状态.渡劫状态.总阶段数 ?? formData.value.渡劫状态.总阶段数,
          劫力承受: preset.历劫状态.渡劫状态.劫力承受 ?? formData.value.渡劫状态.劫力承受,
          劫难描述: preset.历劫状态.渡劫状态.劫难描述 ?? formData.value.渡劫状态.劫难描述,
          触发原因: preset.历劫状态.渡劫状态.触发原因 ?? formData.value.渡劫状态.触发原因,
        };
      }

      if (preset.任务列表) {
        formData.value.任务列表 = Object.fromEntries(
          Object.entries(preset.任务列表 as Record<string, QuestData>).map(([taskId, task]) => [
            taskId,
            copyQuestForPreset(task),
          ]),
        );
      }

      if (preset.神通列表) {
        formData.value.神通列表 = copySkillsRecord(preset.神通列表 as Record<string, SkillData>);
      }

      for (const container of ITEM_CONTAINERS as readonly ItemContainerKey[]) {
        if (!preset[container]) continue;
        const normalized = normalizeInventorySpiritStone(copyItemsRecord(preset[container] as Record<string, ItemData>));
        formData.value[container] = normalized.inventory;
        formData.value.灵石 = addSpiritStoneLedgers(formData.value.灵石, normalized.spiritStone);
      }

      if (preset.红颜) {
        formData.value.红颜 = {};
        for (const [name, companion] of Object.entries(preset.红颜 as Record<string, CompanionData>)) {
          formData.value.红颜[name] = {
            好感度: companion.好感度 ?? 0,
            关系: companion.关系 ?? '陌生人',
            关系上下文: {
              当前情绪: companion.关系上下文?.当前情绪 ?? '',
              态度缘由: companion.关系上下文?.态度缘由 ?? '',
              关系诉求: companion.关系上下文?.关系诉求 ?? '',
              相处禁忌: companion.关系上下文?.相处禁忌 ?? '',
              未了约定: companion.关系上下文?.未了约定 ?? '',
            },
            等级: companion.等级 ?? 1,
            修为: companion.修为 ?? 0,
            灵根: companion.灵根 ?? '',
            体质: companion.体质 ?? '',
            功法: companion.功法 ?? '',
            本命兵器: companion.本命兵器 ?? '',
            神通列表: copySkillsRecord(companion.神通列表),
            灵石: normalizeSpiritStoneLedger(companion.灵石),
            已活岁月: companion.已活岁月 ?? 0,
            尝试突破: companion.尝试突破 ?? false,
            修炼状态: CompanionSchema.parse(companion).修炼状态,
            羁绊纪事: _.cloneDeep(companion.羁绊纪事 ?? {}),
          };
        }
      }

      toastr.success('预设已导入');
    } catch {
      toastr.error('解析预设文件失败');
    }
  };
  reader.readAsText(file);
  input.value = '';
};

onMounted(() => {
  loadCurrentData();
  loadCustomOpeningContent();
});
</script>

<style lang="scss" scoped>
.preset-panel {
  padding: 20px;
  overflow-y: auto;
  max-height: 100%;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: var(--bg-secondary);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--button-bg);
    border-radius: 3px;

    &:hover {
      background: var(--button-hover);
    }
  }

  .preset-header {
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 2px solid var(--border-color);

    h3 {
      font-size: 20px;
      font-weight: 600;
      color: var(--text-accent);
      margin: 0 0 8px 0;
      display: flex;
      align-items: center;
      gap: 10px;

      i {
        color: var(--accent-color);
      }
    }

    .preset-desc {
      margin: 0;
      font-size: 13px;
      color: var(--text-secondary);
      opacity: 0.8;
    }
  }

  .preset-content {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-bottom: 24px;
  }

  .preset-section {
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 16px;

    .section-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      font-weight: 600;
      color: var(--text-accent);
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border-color);

      i {
        color: var(--accent-color);
        font-size: 14px;
      }
    }

    .form-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;

      &:last-child {
        margin-bottom: 0;
      }

      label {
        flex: 0 0 100px;
        font-size: 13px;
        color: var(--text-secondary);
        text-align: right;
      }

      &.form-row-top,
      &.vertical {
        align-items: flex-start;
      }

      .input-with-hint {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 12px;

        .realm-hint {
          flex: 0 0 auto;
          font-size: 13px;
          color: var(--accent-color);
          font-weight: 600;
          white-space: nowrap;
        }
      }

      input,
      select,
      textarea {
        flex: 1;
        padding: 8px 12px;
        background: var(--bg-primary);
        border: 1px solid var(--border-color);
        border-radius: 6px;
        color: var(--text-primary);
        font-size: 13px;
        transition: all 0.2s;

        &:focus {
          outline: none;
          border-color: var(--accent-color);
          box-shadow: 0 0 0 2px rgba(255, 215, 0, 0.1);
        }

        &::placeholder {
          color: var(--text-secondary);
          opacity: 0.5;
        }
      }

      select {
        cursor: pointer;
      }

      textarea {
        resize: vertical;
        min-height: 56px;
        font-family: inherit;
      }
    }
  }

  .custom-opening-section {
    border-color: var(--accent-color);

    .opening-hint {
      margin: -4px 0 10px;
    }

    .opening-textarea {
      width: 100%;
      box-sizing: border-box;
      resize: vertical;
      min-height: 140px;
      padding: 8px 12px;
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      color: var(--text-primary);
      font-size: 13px;
      font-family: inherit;

      &:focus {
        outline: none;
        border-color: var(--accent-color);
      }
    }
  }

  .preset-actions {
    display: flex;
    gap: 12px;
    padding-top: 16px;
    border-top: 2px solid var(--border-color);

    &.secondary {
      padding-top: 12px;
      border-top: 1px solid var(--border-color);
      margin-top: 8px;
    }

    button {
      flex: 1;
      padding: 12px 20px;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;

      i {
        font-size: 14px;
      }
    }

    .btn-apply {
      background: linear-gradient(135deg, #d4af37 0%, #f4d03f 100%);
      color: #2c1810;
      box-shadow: 0 2px 8px rgba(212, 175, 55, 0.3);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(212, 175, 55, 0.4);
      }

      &:active {
        transform: translateY(0);
      }
    }

    .btn-reset {
      background: var(--button-bg);
      color: var(--text-primary);
      border: 1px solid var(--border-color);

      &:hover {
        background: var(--button-hover);
        border-color: var(--accent-color);
      }

      &:active {
        background: var(--button-active);
      }
    }

    .btn-export {
      background: linear-gradient(135deg, #28a745 0%, #34ce57 100%);
      color: white;
      box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(40, 167, 69, 0.4);
      }

      &:active {
        transform: translateY(0);
      }
    }

    .btn-import {
      background: linear-gradient(135deg, #17a2b8 0%, #20c997 100%);
      color: white;
      box-shadow: 0 2px 8px rgba(23, 162, 184, 0.3);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(23, 162, 184, 0.4);
      }

      &:active {
        transform: translateY(0);
      }
    }
  }
}

.inline-hint {
  font-size: 12px;
  color: var(--text-secondary);
  opacity: 0.82;
  line-height: 1.6;
  margin-top: 8px;
}

@media screen and (max-width: 480px) {
  .preset-panel {
    padding: 16px;

    .preset-header h3 {
      font-size: 18px;
    }

    .preset-section {
      padding: 12px;

      .form-row {
        label {
          flex: 0 0 80px;
          font-size: 12px;
        }

        input {
          font-size: 12px;
          padding: 6px 10px;
        }
      }
    }

    .preset-actions {
      flex-direction: column;

      button {
        padding: 10px 16px;
        font-size: 13px;
      }
    }
  }
}
</style>
