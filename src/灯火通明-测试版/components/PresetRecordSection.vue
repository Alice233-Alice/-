<template>
  <div class="preset-section">
    <div class="section-title">
      <i :class="icon"></i>
      <span>{{ title }}</span>
      <button type="button" class="btn-add-small" @click="addEntry">
        <i class="fa-solid fa-plus"></i>
      </button>
    </div>

    <div v-if="hint" class="inline-hint section-top-hint">{{ hint }}</div>

    <div v-if="Object.keys(records).length === 0" class="empty-hint">{{ emptyText }}</div>

    <div v-for="(entry, entryKey) in records" :key="entryKey" class="item-card">
      <div class="item-header">
        <input v-model="entry.名称" type="text" :placeholder="namePlaceholder" class="item-name-input" />
        <button type="button" class="btn-delete-small" @click="removeEntry(String(entryKey))">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>

      <div
        v-for="(row, rowIndex) in rows"
        :key="rowIndex"
        class="item-row"
        :class="{ full: row.length === 1 && row[0]?.full }"
      >
        <div
          v-for="field in row"
          :key="field.key"
          class="item-field"
          :class="{ full: field.full }"
        >
          <label>{{ field.label }}</label>

          <select v-if="field.type === 'select'" v-model="entry[field.key]">
            <option v-for="option in field.options" :key="option" :value="option">
              {{ option }}
            </option>
          </select>

          <input
            v-else-if="field.type === 'number'"
            v-model.number="entry[field.key]"
            type="number"
            :min="field.min ?? 0"
            :placeholder="field.placeholder"
          />

          <textarea
            v-else-if="field.type === 'textarea'"
            v-model="entry[field.key]"
            :rows="field.rows ?? 2"
            :placeholder="field.placeholder"
          ></textarea>

          <input
            v-else-if="field.type === 'tags'"
            type="text"
            :value="formatTags(entry[field.key])"
            :placeholder="field.placeholder"
            @change="entry[field.key] = parseTags(($event.target as HTMLInputElement).value)"
          />

          <input
            v-else
            v-model="entry[field.key]"
            type="text"
            :placeholder="field.placeholder"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface PresetRecordFieldSpec {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'tags';
  options?: readonly string[];
  placeholder?: string;
  min?: number;
  rows?: number;
  full?: boolean;
}

const records = defineModel<Record<string, Record<string, any>>>('records', { required: true });

const props = defineProps<{
  title: string;
  icon: string;
  hint?: string;
  emptyText: string;
  namePlaceholder: string;
  rows: readonly (readonly PresetRecordFieldSpec[])[];
  createEntry: () => Record<string, any>;
}>();

const generateId = () => `item_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

const addEntry = () => {
  records.value = {
    ...records.value,
    [generateId()]: props.createEntry(),
  };
};

const removeEntry = (key: string) => {
  const next = { ...records.value };
  delete next[key];
  records.value = next;
};

const formatTags = (value: unknown): string => (Array.isArray(value) ? value.join('、') : '');
const parseTags = (raw: string): string[] =>
  raw
    .split(/[、，,\n]/u)
    .map(item => item.trim())
    .filter(Boolean);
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

  .btn-add-small {
    margin-left: auto;
    padding: 4px 10px;
    background: var(--accent-color);
    color: #2c1810;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    transition: all 0.2s;

    i {
      color: inherit;
      font-size: 12px;
    }

    &:hover {
      background: #f4d03f;
      transform: scale(1.05);
    }
  }
}

.section-top-hint {
  font-size: 12px;
  color: var(--text-secondary);
  opacity: 0.82;
  line-height: 1.6;
  margin: -4px 0 12px;
}

.empty-hint {
  text-align: center;
  color: var(--text-secondary);
  font-size: 13px;
  padding: 20px;
  opacity: 0.7;
}

.item-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 12px;

  &:last-child {
    margin-bottom: 0;
  }
}

.item-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;

  .item-name-input {
    flex: 1;
    padding: 6px 10px;
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    color: var(--text-accent);
    font-size: 14px;
    font-weight: 600;

    &:focus {
      outline: none;
      border-color: var(--accent-color);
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
}

.item-row {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }

  &.full {
    flex-direction: column;
  }
}

.item-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;

  &.full {
    width: 100%;
  }

  label {
    font-size: 11px;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  input,
  select,
  textarea {
    padding: 6px 10px;
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    color: var(--text-primary);
    font-size: 13px;

    &:focus {
      outline: none;
      border-color: var(--accent-color);
    }
  }

  select {
    cursor: pointer;
  }

  textarea {
    resize: vertical;
    min-height: 40px;
    font-family: inherit;
  }
}

@media screen and (max-width: 480px) {
  .preset-section {
    padding: 12px;
  }

  .item-card {
    padding: 10px;
  }

  .item-row {
    flex-direction: column;
    gap: 8px;
  }
}
</style>
