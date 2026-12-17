<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { shallowRef } from 'vue'
import { L, t } from '../i18n'
import { DEFINITIONS, type Definition, type Named } from '../models'
import type { ProductDraft } from '../product-form'
import Field from './Field.vue'
import PickDialog from './PickDialog.vue'

const draft = defineModel<ProductDraft>({ required: true })
defineProps<{ readonly?: boolean; nameError?: string }>()
const picking = shallowRef<Definition | null>(null)

/** Typed fields on the left, pickers on the right. */
const ROWS = [
  [{ key: 'name', label: 'name' }, 'date'],
  [{ key: 'price', label: 'sellPrice', numeric: 'decimal' }, DEFINITIONS[1]],
  [{ key: 'cost', label: 'costPrice', numeric: 'decimal' }, DEFINITIONS[0]],
  [{ key: 'gram', label: 'gramm', numeric: 'decimal' }, DEFINITIONS[2]],
  [{ key: 'count', label: 'count', numeric: 'int' }, DEFINITIONS[3]],
] as const

function pick(item: Named) {
  draft.value[picking.value!.key] = item
  picking.value = null
}
</script>

<template>
  <div class="fields">
    <template v-for="[typed, right] in ROWS" :key="typed.key">
      <Field v-model="draft[typed.key]" :label="t(typed.label)" :numeric="'numeric' in typed ? typed.numeric : undefined" :readonly="readonly" :error="typed.key === 'name' ? nameError : ''" />
      <Field v-if="right === 'date'" v-model="draft.date" :label="L('Sene', 'Дата')" type="datetime-local" :readonly="readonly" />
      <Field v-else :model-value="draft[right.key]?.name ?? ''" :label="right.one()" picker :suffix="ChevronDown" :readonly="readonly" @pick="picking = right" />
    </template>
    <Field v-model="draft.description" class="wide" :label="t('note')" :rows="3" :readonly="readonly" />
    <Field v-model="draft.gaplama" class="wide" :label="t('package')" :rows="3" :readonly="readonly" />
  </div>
  <PickDialog v-if="picking" :definition="picking" :current="draft[picking.key]?.id" @close="picking = null" @pick="pick" />
</template>
