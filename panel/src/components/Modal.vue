<script setup lang="ts">
import { X } from '@lucide/vue'
import { onMounted, useTemplateRef, type Component } from 'vue'
import { L } from '../i18n'

defineProps<{ title: string; subtitle?: string; icon?: Component; color?: string; width?: number }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
// The native dialog gives the focus trap, Escape and the backdrop.
onMounted(() => {
  dialog.value!.showModal()
  // A form opens ready to type in; on a phone that would only push the keyboard up.
  if (matchMedia('(pointer: fine)').matches) dialog.value!.querySelector<HTMLElement>('section :is(input:not([type=radio], [readonly], [type^=date]), textarea)')?.focus()
})
</script>

<template>
  <dialog ref="dialog" :style="{ width: `${width ?? 460}px`, '--tone': color ?? '#4f46e5' }" :aria-label="title" @cancel.prevent="emit('close')">
    <header>
      <i v-if="icon"><component :is="icon" /></i>
      <div>
        <h2>{{ title }}</h2>
        <p v-if="subtitle">{{ subtitle }}</p>
      </div>
      <button type="button" :aria-label="L('Ýap', 'Закрыть')" @click="emit('close')"><X /></button>
    </header>
    <section><slot /></section>
  </dialog>
</template>

<style scoped>
dialog { max-width: calc(100vw - 32px); max-height: min(680px, calc(100vh - 48px)); padding: 0; border: 0; border-radius: 18px; overflow: hidden; color: var(--ink); background: var(--card); box-shadow: 0 24px 60px rgb(15 23 42 / .3); }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgb(8 12 20 / .55); }
header { display: flex; align-items: flex-start; gap: 14px; padding: 22px 18px 4px 24px; }
header i { flex: none; width: 42px; height: 42px; display: grid; place-items: center; border-radius: 12px; color: color-mix(in srgb, var(--tone) var(--lift), white); background: color-mix(in srgb, var(--tone) 10%, var(--card)); }
header i svg { width: 19px; height: 19px; }
header div { flex: 1; align-self: center; min-width: 0; }
h2 { font-size: 18px; font-weight: 700; overflow-wrap: anywhere; }
p { margin-top: 3px; font-size: 13px; color: var(--muted); }
header button { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 9px; color: var(--muted); }
header button:hover { background: var(--soft); color: var(--ink); }
header button svg { width: 20px; height: 20px; }
section { overflow: auto; padding: 18px 24px 24px; }
</style>
