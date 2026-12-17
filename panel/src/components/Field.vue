<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'
import { ref, useId, useTemplateRef, type Component } from 'vue'
import { L } from '../i18n'

const props = defineProps<{
  label: string
  icon?: Component
  suffix?: Component
  type?: 'text' | 'password' | 'date' | 'datetime-local'
  /** Digits only, or digits with one dot or comma. */
  numeric?: 'int' | 'decimal'
  rows?: number
  prefix?: string
  readonly?: boolean
  error?: string
  autocomplete?: string
  /** Opens a picker instead of taking typed text. */
  picker?: boolean
}>()
const model = defineModel<string>({ required: true })
const emit = defineEmits<{ pick: [] }>()
const id = useId()
const input = useTemplateRef<HTMLInputElement>('input')
const focused = ref(false)
const shown = ref(false)
defineExpose({ focus: () => input.value?.focus() })

const ALLOWED = { int: /^\d*$/, decimal: /^\d*[.,]?\d*$/ }
function onInput(event: Event) {
  const element = event.target as HTMLInputElement
  if (props.numeric && !ALLOWED[props.numeric].test(element.value)) element.value = model.value
  else model.value = element.value
}
function open() {
  if (props.picker && !props.readonly) emit('pick')
  else if (props.type?.startsWith('date') && !props.readonly) (input.value as any)?.showPicker?.()
}
</script>

<template>
  <div class="field" :class="{ focused, bad: error, locked: readonly, picker }" @click="open">
    <label :for="id">{{ label }}</label>
    <component :is="icon" v-if="icon" class="icon" />
    <span v-if="prefix" class="prefix">{{ prefix }}</span>
    <textarea
      v-if="rows" :id="id" ref="input" :rows="rows" :value="model" :readonly="readonly"
      @input="onInput" @focus="focused = true" @blur="focused = false"
    />
    <input
      v-else :id="id" ref="input" :type="shown ? 'text' : (type ?? 'text')" :value="model" :readonly="readonly || picker"
      :inputmode="numeric === 'int' ? 'numeric' : numeric ? 'decimal' : undefined" :autocomplete="autocomplete ?? 'off'"
      :aria-invalid="Boolean(error)" @input="onInput" @focus="focused = true" @blur="focused = false" @keydown.enter="picker && open()"
    />
    <button v-if="type === 'password'" type="button" :aria-pressed="shown" :aria-label="L('Paroly görkez', 'Показать пароль')" @click="shown = !shown"><component :is="shown ? EyeOff : Eye" class="icon" /></button>
    <component :is="suffix" v-if="suffix" class="icon" />
    <small v-if="error">{{ error }}</small>
  </div>
</template>

<style scoped>
.field { position: relative; display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 14px; border: 1px solid var(--field); border-radius: 10px; background: var(--surface); }
.focused { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.bad { border-color: var(--red); margin-bottom: 14px; }
.picker:not(.locked), .picker:not(.locked) input { cursor: pointer; }
label { position: absolute; top: -8px; left: 11px; padding: 0 4px; font-size: 11.5px; color: var(--muted); background: linear-gradient(transparent 5px, var(--surface) 5px); border-radius: 4px; max-width: calc(100% - 22px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.focused label { color: var(--accent); }
input, textarea { flex: 1; min-width: 0; width: 100%; border: 0; outline: 0; background: none; padding: 13px 0; resize: vertical; }
input::-webkit-calendar-picker-indicator { opacity: .5; }
.icon { flex: none; width: 18px; height: 18px; color: var(--muted); }
button { display: grid; place-items: center; width: 32px; height: 36px; margin-right: -8px; border-radius: 8px; }
.prefix { color: var(--muted); margin-right: -4px; }
small { position: absolute; top: calc(100% + 1px); left: 12px; font-size: 11px; color: var(--red); }
</style>
