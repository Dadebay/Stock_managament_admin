<script setup lang="ts">
import { PackagePlus, X } from '@lucide/vue'
import { L, t } from '../i18n'
import { usd } from '../models'
import { selection } from '../selection'
import Photo from './Photo.vue'
import Stepper from './Stepper.vue'

/** Products picked for the order or purchase being created. */
defineProps<{ to: string; limited: boolean }>()
</script>

<template>
  <div v-for="[id, { product, count }] in selection" :key="id" class="row">
    <Photo :src="product.img" />
    <div class="cut"><div class="cut strong">{{ product.name }}</div><span class="muted">{{ usd(limited ? product.price : product.cost) }} × {{ count }}</span></div>
    <Stepper :product="product" :limited="limited" />
    <button type="button" class="act danger" :aria-label="L('Aýyr', 'Убрать')" @click="selection.delete(id)"><X /></button>
  </div>
  <RouterLink class="btn outline" :to="to"><PackagePlus />{{ t('selectProducts') }}</RouterLink>
</template>

<style scoped>
.row { --cols: 54px minmax(0, 1fr) auto 34px; }
@media (max-width: 600px) { .row { --cols: minmax(0, 1fr) auto 34px; } .thumb { display: none; } }
.btn { text-decoration: none; margin-top: 8px; }
</style>
