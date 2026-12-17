<script setup lang="ts">
import { Check, ChevronRight, Pencil } from '@lucide/vue'
import { ref, shallowRef } from 'vue'
import { L, t } from '../i18n'
import { day, STATUSES, statusOf, usd } from '../models'
import Field from './Field.vue'
import Modal from './Modal.vue'

export interface Info {
  key: string
  label: string
  value: string
  kind?: 'int' | 'decimal' | 'date' | 'datetime' | 'notes' | 'status' | 'phone'
  suffix?: string
  locked?: boolean
}
const props = defineProps<{ cards: Info[]; editable: boolean; save: (key: string, value: string) => Promise<boolean> }>()
const editing = shallowRef<Info | null>(null)
const value = ref('')
const saving = ref(false)

const shown = (c: Info) =>
  c.kind === 'status' ? t(statusOf(c.value).key)
  : c.kind === 'datetime' ? `${day(c.value)} ${c.value.slice(11, 16)}`
  : c.kind === 'date' ? day(c.value)
  : c.suffix === ' $' ? usd(c.value)
  : c.kind === 'phone' ? (c.value ? `+993 ${c.value}` : '—')
  : c.value ? c.value + (c.suffix ?? '') : '—'

function open(card: Info) {
  value.value = card.kind === 'datetime' ? card.value.replace(' ', 'T').slice(0, 16) : card.value
  editing.value = card
}
async function submit(next = value.value) {
  if (!editing.value || saving.value) return
  if (next === editing.value.value) return void (editing.value = null)
  saving.value = true
  if (await props.save(editing.value.key, next)) editing.value = null
  saving.value = false
}
</script>

<template>
  <div class="cards">
    <component :is="editable && !c.locked ? 'button' : 'div'" v-for="c in cards" :key="c.key" class="card" :type="editable && !c.locked ? 'button' : undefined" @click="editable && !c.locked && open(c)">
      <span class="cut"><small>{{ c.label }}</small><b class="cut" :style="c.kind === 'status' ? { color: `color-mix(in srgb, ${statusOf(c.value).color} var(--lift), white)` } : undefined">{{ shown(c) }}</b></span>
      <Pencil v-if="editable && !c.locked" />
    </component>
  </div>

  <Modal v-if="editing" :title="`${editing.label}: ${L('üýtget', 'изменить')}`" :subtitle="L('Maglumaty täze baha bilen çalşyryň.', 'Введите новое значение.')" :icon="Pencil" :width="470" @close="editing = null">
    <div v-if="editing.kind === 'status'" class="options">
      <button v-for="s in STATUSES" :key="s.code" type="button" class="option" :class="{ on: statusOf(editing.value).code === s.code }" :aria-pressed="statusOf(editing.value).code === s.code" :disabled="saving" @click="submit(s.code)"><i class="dot" :style="{ background: s.color }" /><span>{{ t(s.key) }}</span><Check v-if="statusOf(editing.value).code === s.code" /><ChevronRight v-else /></button>
    </div>
    <form v-else novalidate @submit.prevent="submit()">
      <div class="stack">
        <Field
          v-model="value" :label="editing.label" :rows="editing.kind === 'notes' ? 4 : undefined" :type="editing.kind === 'datetime' ? 'datetime-local' : editing.kind === 'date' ? 'date' : undefined"
          :numeric="editing.kind === 'int' || editing.kind === 'phone' ? 'int' : editing.kind === 'decimal' ? 'decimal' : undefined" :prefix="editing.kind === 'phone' ? '+993' : undefined"
        />
      </div>
      <div class="form-end">
        <button type="button" class="btn plain" @click="editing = null">{{ t('cancel') }}</button>
        <button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : 'save') }}</button>
      </div>
    </form>
  </Modal>
</template>

<style scoped>
.cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.card { display: flex; align-items: center; gap: 12px; min-height: 82px; padding: 14px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); text-align: left; min-width: 0; }
.card > span { flex: 1; }
button.card:hover { border-color: color-mix(in srgb, var(--accent) 35%, var(--card)); background: color-mix(in srgb, var(--accent) 3%, var(--card)); }
small { display: block; font-size: 11px; color: var(--muted); }
b { display: block; margin-top: 4px; font-size: 14px; font-weight: 600; }
svg { flex: none; width: 16px; height: 16px; color: var(--faint); }
@media (max-width: 1040px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 660px) { .cards { grid-template-columns: minmax(0, 1fr); } }
</style>
