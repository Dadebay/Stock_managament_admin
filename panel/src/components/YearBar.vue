<script setup lang="ts">
import { t } from '../i18n'
import { usd } from '../models'

defineProps<{ years: string[]; total: (year: string) => number }>()
/** Empty means every year. */
const model = defineModel<string>({ required: true })
</script>

<template>
  <template v-if="years.length > 1">
    <button v-for="year in ['', ...years]" :key="year" type="button" class="chip" :class="{ on: model === year }" :aria-pressed="model === year" @click="model = year">
      {{ year || t('allYears') }}<small class="money">{{ usd(total(year)) }}</small>
    </button>
  </template>
</template>
