<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import { L } from '../i18n'

const props = defineProps<{ page: number; pages: number }>()
defineEmits<{ go: [page: number] }>()

/** First page, five around the current one, last page; 0 is a gap. */
const shown = computed(() => {
  const start = Math.max(1, Math.min(props.page - 2, props.pages - 4))
  const end = Math.min(start + 4, props.pages)
  const list = Array.from({ length: end - start + 1 }, (_, i) => start + i)
  if (start > 2) list.unshift(0)
  if (start > 1) list.unshift(1)
  if (end < props.pages - 1) list.push(0)
  if (end < props.pages) list.push(props.pages)
  return list
})
</script>

<template>
  <nav v-if="pages > 1" :aria-label="L('Sahypalar', 'Страницы')">
    <button type="button" :disabled="page <= 1" :aria-label="L('Öňki', 'Назад')" @click="$emit('go', page - 1)"><ChevronLeft /></button>
    <template v-for="(p, i) in shown" :key="i">
      <span v-if="!p">...</span>
      <button v-else type="button" :class="{ on: p === page }" :aria-current="p === page ? 'page' : undefined" @click="p !== page && $emit('go', p)">{{ p }}</button>
    </template>
    <button type="button" :disabled="page >= pages" :aria-label="L('Indiki', 'Вперёд')" @click="$emit('go', page + 1)"><ChevronRight /></button>
  </nav>
</template>

<style scoped>
nav { display: flex; align-items: center; gap: 4px; }
button { min-width: 36px; height: 36px; display: grid; place-items: center; border-radius: 10px; font-size: 13px; font-weight: 600; }
button:hover:not(.on, :disabled) { background: var(--soft); }
.on { background: var(--accent-fill); color: #fff; }
span { color: var(--faint); padding: 0 4px; }
svg { width: 20px; height: 20px; }
@media (max-width: 600px) { nav { gap: 0; } button { min-width: 30px; } span { padding: 0; } }
</style>
