<script setup lang="ts">
import { t } from '../i18n'
import { orDash, usd, type Product } from '../models'
import Photo from './Photo.vue'

/** The shared cells of a product row: photo, name, prices and definitions. */
defineProps<{ product: Product; quantity?: number }>()
</script>

<template>
  <Photo :src="product.img" />
  <div class="cut name"><div class="cut strong">{{ product.name }}</div><span class="pill" :class="{ out: (quantity ?? product.count) < 1 }">{{ t('quantity') }}: {{ quantity ?? product.count }}</span></div>
  <div class="money" :data-l="t('costPrice')">{{ usd(product.cost) }}</div>
  <div class="money strong" :data-l="t('sellPrice')">{{ usd(product.price) }}</div>
  <div class="cut" :data-l="t('brand')">{{ orDash(product.brand?.name ?? '') }}</div>
  <div class="cut" :data-l="t('category')">{{ orDash(product.category?.name ?? '') }}</div>
  <div class="cut" :data-l="t('location')">{{ orDash(product.location?.name ?? '') }}</div>
</template>
