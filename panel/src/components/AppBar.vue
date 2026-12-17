<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'
import { L } from '../i18n'

defineProps<{ title: string }>()
defineEmits<{ back: [] }>()
</script>

<template>
  <header>
    <button type="button" class="square" :aria-label="L('Yza', 'Назад')" :title="L('Yza', 'Назад')" @click="$emit('back')"><ArrowLeft /></button>
    <h1 class="cut">{{ title }}</h1>
    <slot />
  </header>
</template>

<style scoped>
header { flex: none; min-height: 64px; display: flex; align-items: center; gap: 14px; padding: 10px 20px; background: var(--card); border-bottom: 1px solid var(--line); }
h1 { flex: 1; font-size: 19px; font-weight: 700; }
@media (max-width: 900px) { header { padding-inline: 12px; } }
</style>
