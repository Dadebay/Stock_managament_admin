<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'
import { computed } from 'vue'
import { L, t } from '../i18n'
import type { Product } from '../models'
import { selection, setCount } from '../selection'

const props = defineProps<{ product: Product; limited: boolean }>()
const count = computed(() => selection.get(props.product.id)?.count ?? 0)

function typed(event: Event) {
  const input = event.target as HTMLInputElement
  setCount(props.product, Math.max(0, Math.trunc(Number(input.value)) || 0), props.limited)
  input.value = String(count.value)
}
</script>

<template>
  <div class="stepper" :class="{ on: count }" @click.stop>
    <button type="button" :disabled="!count" :aria-label="L('Azalt', 'Уменьшить')" @click="setCount(product, count - 1, limited)"><Minus /></button>
    <input type="text" inputmode="numeric" :value="count" :aria-label="`${product.name}: ${t('quantity')}`" @change="typed" @focus="($event.target as HTMLInputElement).select()" />
    <button type="button" :aria-label="L('Köpelt', 'Увеличить')" @click="setCount(product, count + 1, limited)"><Plus /></button>
  </div>
</template>

<style scoped>
.stepper { display: flex; align-items: center; width: fit-content; border: 1px solid var(--line); border-radius: 10px; background: var(--card); }
.on { border-color: var(--blue); }
button { width: 34px; height: 36px; display: grid; place-items: center; color: var(--blue); }
svg { width: 17px; height: 17px; }
input { width: 46px; height: 36px; border: 0; text-align: center; font-weight: 700; background: none; }
</style>
