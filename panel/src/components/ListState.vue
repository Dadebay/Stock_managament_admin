<script setup lang="ts">
import { Inbox, SearchX } from '@lucide/vue'
import { L, t } from '../i18n'

defineProps<{ loading: boolean; failed?: boolean; search?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="state" role="status">
    <div v-if="loading" class="spin" :aria-label="t('waitMyMan')" />
    <template v-else-if="failed">
      {{ t('noData') }}
      <button type="button" class="btn" @click="$emit('retry')">{{ t('noConnection3') }}</button>
    </template>
    <template v-else-if="search"><SearchX />{{ L(`«${search}» boýunça hiç zat tapylmady`, `По запросу «${search}» ничего не найдено`) }}</template>
    <template v-else><Inbox />{{ L('Maglumat ýok', 'Нет данных') }}</template>
  </div>
</template>

<style scoped>
svg { width: 40px; height: 40px; stroke-width: 1.4; }
</style>
