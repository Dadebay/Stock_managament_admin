<script setup lang="ts">
import { CircleX, Search } from '@lucide/vue'
import { L, t } from '../i18n'

const model = defineModel<string>({ required: true })
</script>

<template>
  <div class="search">
    <Search />
    <input v-model="model" type="text" :placeholder="t('search')" :aria-label="t('search')" @keydown.esc="model = ''" />
    <button v-if="model" type="button" :aria-label="L('Arassala', 'Очистить')" @click="model = ''"><CircleX /></button>
  </div>
</template>

<style scoped>
.search { display: flex; align-items: center; gap: 8px; width: 240px; max-width: 100%; height: 42px; padding: 0 8px 0 12px; border: 1px solid var(--field); border-radius: 12px; color: var(--muted); background: var(--card); }
.search:focus-within { border-color: var(--accent); }
input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; color: var(--ink); font-size: 13.5px; font-weight: 600; }
input::placeholder { color: var(--muted); }
svg { flex: none; width: 17px; height: 17px; }
button { padding: 6px; }
</style>
