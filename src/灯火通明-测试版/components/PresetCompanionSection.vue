<template>
  <div class="preset-section">
    <div class="section-title">
      <i class="fa-solid fa-heart"></i>
      <span>红颜初始关系</span>
    </div>
    <p class="section-hint">选择开局已结识的红颜，自定境界、修为、资质与初始关系</p>

    <div class="companion-grid">
      <div
        v-for="(char, charName) in library"
        :key="charName"
        class="companion-option"
        :class="{ selected: charName in companions }"
        @click="emit('toggle', String(charName))"
      >
        <div class="companion-checkbox">
          <i v-if="charName in companions" class="fa-solid fa-check"></i>
        </div>
        <div class="companion-info">
          <div class="companion-name">{{ charName }}</div>
          <div class="companion-meta">
            <span class="companion-realm">{{ getRealmDescription(companions[charName]?.等级 ?? char.级) }}</span>
          </div>
          <div class="companion-attr">{{ char.根 }} · {{ char.质 }}</div>
        </div>
      </div>
    </div>

    <div v-if="Object.keys(companions).length > 0" class="selected-companions">
      <div class="selected-title">已选红颜设置</div>
      <datalist id="companion-relation-options">
        <option v-for="option in RELATION_OPTIONS" :key="option" :value="option" />
      </datalist>

      <div v-for="(companion, name) in companions" :key="name" class="companion-card">
        <div class="companion-card-header">
          <span class="companion-card-name">{{ name }}</span>
          <button type="button" class="btn-delete-small" @click="emit('remove', String(name))">
            <i class="fa-solid fa-times"></i>
          </button>
        </div>

        <div class="companion-card-body">
          <div class="form-row">
            <label>境界</label>
            <select v-model.number="companion.等级" :aria-label="String(name) + '境界'">
              <option v-for="level in maxRealmLevel" :key="level" :value="level">
                {{ getRealmDescription(level) }}
              </option>
            </select>
          </div>
          <div class="form-row">
            <label>当前修为</label>
            <input
              v-model.number="companion.修为"
              type="number"
              min="0"
              step="any"
              :aria-label="String(name) + '修为'"
            />
          </div>

          <details class="companion-customization">
            <summary>资质、功法与修炼详情</summary>
            <div v-for="field in COMPANION_TEXT_FIELDS" :key="field" class="form-row">
              <label>{{ field }}</label>
              <input v-model="companion[field]" type="text" :aria-label="String(name) + field" />
            </div>
            <div v-for="grade in SPIRIT_STONE_GRADES" :key="grade" class="form-row">
              <label>{{ grade }}</label>
              <input
                v-model.number="companion.灵石[grade]"
                type="number"
                min="0"
                step="1"
                :aria-label="String(name) + grade"
              />
            </div>
            <div class="form-row">
              <label>已活岁月</label>
              <input
                v-model.number="companion.已活岁月"
                type="number"
                min="0"
                step="any"
                :aria-label="String(name) + '已活岁月'"
              />
            </div>
            <div class="form-row">
              <label>修炼阶段</label>
              <select v-model="companion.修炼状态.阶段" :aria-label="String(name) + '修炼阶段'">
                <option v-for="phase in CULTIVATION_PHASES" :key="phase" :value="phase">
                  {{ phase }}
                </option>
              </select>
            </div>
            <div v-for="field in CULTIVATION_TEXT_FIELDS" :key="field.key" class="form-row">
              <label>{{ field.label }}</label>
              <input v-model="companion.修炼状态[field.key]" type="text" :aria-label="String(name) + field.key" />
            </div>
            <div v-for="field in CULTIVATION_YEAR_FIELDS" :key="field" class="form-row">
              <label>{{ field }}</label>
              <input
                v-model.number="companion.修炼状态[field]"
                type="number"
                min="0"
                step="any"
                :aria-label="String(name) + field"
              />
            </div>
          </details>

          <div class="form-row">
            <label>好感度</label>
            <div class="favor-input-group">
              <input v-model.number="companion.好感度" type="range" min="-200" max="200" class="favor-slider" />
              <span class="favor-value" :class="getFavorClass(companion.好感度)">
                {{ companion.好感度 }}
              </span>
            </div>
          </div>

          <div class="form-row">
            <label>关系称谓</label>
            <input
              v-model="companion.关系"
              type="text"
              list="companion-relation-options"
              class="relation-input"
              placeholder="可自定义，如：旧识、师友、命定之人"
            />
          </div>

          <div v-for="ctx in RELATION_CONTEXT_FIELDS" :key="ctx.key" class="form-row form-row-top">
            <label>{{ ctx.label }}</label>
            <textarea
              v-model="companion.关系上下文[ctx.key]"
              class="relation-textarea"
              rows="2"
              :placeholder="ctx.placeholder"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { REALM_NAMES, REALM_STAGES, SPIRIT_STONE_GRADES, type SchemaType, type SpiritStoneLedger } from '../schema';

export interface PresetCompanionSkillData {
  名称: string;
  描述: string;
  类型: '功法' | '神通' | '秘术';
  品阶: string;
  熟练度: string;
  领悟时间: number;
}

export interface PresetCompanionData {
  好感度: number;
  关系: string;
  关系上下文: {
    当前情绪: string;
    态度缘由: string;
    关系诉求: string;
    相处禁忌: string;
    未了约定: string;
  };
  等级: number;
  修为: number;
  灵根: string;
  体质: string;
  功法: string;
  本命兵器: string;
  神通列表: Record<string, PresetCompanionSkillData>;
  灵石: SpiritStoneLedger;
  已活岁月: number;
  尝试突破: boolean;
  修炼状态: SchemaType['本尊']['修炼状态'];
  羁绊纪事: SchemaType['红颜'][string]['羁绊纪事'];
}

defineProps<{
  library: SchemaType['红颜角色库'];
  companions: Record<string, PresetCompanionData>;
}>();

const emit = defineEmits<{
  (event: 'toggle', name: string): void;
  (event: 'remove', name: string): void;
}>();

const maxRealmLevel = REALM_NAMES.length * REALM_STAGES.length;
const RELATION_OPTIONS = ['陌生人', '点头之交', '熟人', '好友', '知己', '心动', '暧昧', '恋人', '道侣'] as const;
const COMPANION_TEXT_FIELDS = ['灵根', '体质', '功法', '本命兵器'] as const;
const CULTIVATION_PHASES = ['修炼中', '瓶颈中', '突破中', '稳固中', '压境中'] as const;
const CULTIVATION_TEXT_FIELDS = [
  { key: '方式', label: '修炼方式' },
  { key: '地点', label: '修炼地点' },
  { key: '根基描述', label: '根基描述' },
  { key: '瓶颈原因', label: '瓶颈原因' },
] as const;
const CULTIVATION_YEAR_FIELDS = ['计划年数', '已修炼年数'] as const;
const RELATION_CONTEXT_FIELDS = [
  { key: '当前情绪', label: '当前情绪', placeholder: '如：面上清冷，实则挂心' },
  { key: '态度缘由', label: '态度缘由', placeholder: '如：曾受你相助，因此愿暗中照拂' },
  { key: '关系诉求', label: '关系诉求', placeholder: '如：希望你先稳住根基，再谈情意' },
  { key: '相处禁忌', label: '相处禁忌', placeholder: '如：忌提旧伤，忌擅探识海' },
  { key: '未了约定', label: '未了约定', placeholder: '如：待你结丹后，再同赴北冥' },
] as const;

const getRealmDescription = (level: number): string => {
  if (level < 1 || level > maxRealmLevel) return '未知';
  const majorIdx = Math.floor((level - 1) / 4);
  const minorIdx = (level - 1) % 4;
  return `${REALM_NAMES[majorIdx]}${REALM_STAGES[minorIdx]}`;
};

const getFavorClass = (favor: number): string => {
  if (favor >= 60) return 'favor-high';
  if (favor >= 30) return 'favor-good';
  if (favor >= 0) return 'favor-neutral';
  if (favor >= -30) return 'favor-low';
  return 'favor-hostile';
};
</script>

<style lang="scss" scoped>
.preset-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 16px;
}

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

.section-hint {
  font-size: 12px;
  color: var(--text-secondary);
  margin: 0 0 12px;
  opacity: 0.8;
}

.companion-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.companion-option {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--accent-color);
    background: rgba(255, 215, 0, 0.05);
  }

  &.selected {
    border-color: var(--accent-color);
    background: rgba(255, 215, 0, 0.1);

    .companion-checkbox {
      background: var(--accent-color);
      border-color: var(--accent-color);
      color: #2c1810;
    }
  }
}

.companion-checkbox {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  border: 2px solid var(--border-color);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  transition: all 0.2s;
}

.companion-info {
  flex: 1;
  min-width: 0;

  .companion-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-accent);
    margin-bottom: 4px;
  }

  .companion-meta {
    display: flex;
    gap: 8px;
    margin-bottom: 2px;

    .companion-realm {
      font-size: 11px;
      color: var(--text-secondary);
    }
  }

  .companion-attr {
    font-size: 11px;
    color: var(--text-secondary);
    opacity: 0.8;
  }
}

.selected-companions {
  border-top: 1px solid var(--border-color);
  padding-top: 16px;

  .selected-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-accent);
    margin-bottom: 12px;
  }
}

.companion-customization {
  margin: 0 0 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-color);

  summary {
    margin-bottom: 12px;
    color: var(--text-accent);
    font-size: 13px;
    cursor: pointer;
  }
}

.companion-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;

  &:last-child {
    margin-bottom: 0;
  }
}

.companion-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: rgba(255, 215, 0, 0.05);
  border-bottom: 1px solid var(--border-color);

  .companion-card-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-accent);
  }
}

.btn-delete-small {
  padding: 4px 8px;
  background: rgba(220, 53, 69, 0.2);
  color: #dc3545;
  border: 1px solid rgba(220, 53, 69, 0.3);
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;

  &:hover {
    background: rgba(220, 53, 69, 0.4);
    border-color: #dc3545;
  }
}

.companion-card-body {
  padding: 12px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;

  &:last-child {
    margin-bottom: 0;
  }

  &.form-row-top {
    align-items: flex-start;
  }

  label {
    flex: 0 0 80px;
    font-size: 13px;
    color: var(--text-secondary);
    text-align: right;
  }

  input:not([type='range']),
  select,
  textarea {
    flex: 1;
    padding: 8px 12px;
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: 6px;
    color: var(--text-primary);
    font-size: 13px;
    transition: all 0.2s;

    &:focus {
      outline: none;
      border-color: var(--accent-color);
    }
  }

  select {
    cursor: pointer;
  }

  .relation-textarea {
    resize: vertical;
    min-height: 52px;
    font-family: inherit;
  }
}

.favor-input-group {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;

  .favor-slider {
    flex: 1;
    height: 6px;
    appearance: none;
    background: linear-gradient(to right, #dc3545 0%, #ffc107 50%, #28a745 100%);
    border-radius: 3px;
    cursor: pointer;

    &::-webkit-slider-thumb {
      appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--accent-color);
      border: 2px solid #2c1810;
      cursor: pointer;
    }
  }

  .favor-value {
    flex: 0 0 40px;
    text-align: center;
    font-weight: 600;
    font-size: 14px;

    &.favor-high {
      color: #28a745;
    }

    &.favor-good {
      color: #6bcb77;
    }

    &.favor-neutral {
      color: var(--text-secondary);
    }

    &.favor-low {
      color: #ffc107;
    }

    &.favor-hostile {
      color: #dc3545;
    }
  }
}

@media screen and (max-width: 480px) {
  .preset-section {
    padding: 12px;
  }

  .companion-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    label {
      flex: 0 0 80px;
      font-size: 12px;
    }

    input:not([type='range']) {
      font-size: 12px;
      padding: 6px 10px;
    }
  }
}
</style>
