<script setup lang="ts">
import { Check, Plus } from '@lucide/vue'
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAll } from '../api'
import AppBar from '../components/AppBar.vue'
import ListState from '../components/ListState.vue'
import ProductCells from '../components/ProductCells.vue'
import SearchBox from '../components/SearchBox.vue'
import SortHead from '../components/SortHead.vue'
import Sums from '../components/Sums.vue'
import Stepper from '../components/Stepper.vue'
import { L, t } from '../i18n'
import { matches, onChildClosed, useChunks, useSort } from '../list'
import { parseProduct, usd, type Product } from '../models'
import { productColumns, productText, productValue } from '../product-columns'
import { goBack } from '../router'
import { selectedSum, selection } from '../selection'
import { session } from '../session'

const props = defineProps<{ mode: 'order' | 'purchase' }>()
const route = useRoute()
const router = useRouter()
const parent = props.mode === 'order' ? '/sales/new' : '/purchases/new'
const self = props.mode === 'order' ? 'sales-new-products' : 'purchases-new-products'

const catalog = shallowRef<Product[]>([])
const loading = ref(true)
const failed = ref(false)
const search = ref('')
const category = ref(0)
const { sort, toggle, apply } = useSort(productValue, { key: '', asc: true })

async function load() {
  loading.value = !catalog.value.length
  failed.value = false
  try {
    // Newest first; products without a date go last.
    catalog.value = (await getAll('product/', parseProduct)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  } catch {
    failed.value = true
  }
  loading.value = false
}
load()
onChildClosed(self, load)

const categories = computed(() => {
  const seen = new Map<number, string>()
  for (const p of catalog.value) if (p.category) seen.set(p.category.id, p.category.name)
  return [...seen].sort((a, b) => a[1].localeCompare(b[1]))
})
const rows = computed(() => {
  const query = search.value.trim()
  return apply(catalog.value.filter((p) => (!category.value || p.category?.id === category.value) && (!query || matches(productText(p), query))))
})
const visible = useChunks(rows, useTemplateRef<HTMLElement>('end'))
</script>

<template>
  <div class="sheet" :inert="route.name !== self" style="--cols: 36px 54px minmax(0, 2.2fr) repeat(5, minmax(0, 1fr)) 120px; background: var(--page)">
    <AppBar :title="t('selectProducts')" @back="goBack(parent)" />
    <div class="bar">
      <SearchBox v-model="search" />
      <button v-if="session.isAdmin" type="button" class="btn outline" :aria-label="L('Haryt goş', 'Добавить товар')" @click="router.push(`${parent}/products/new`)"><Plus /><span>{{ L('Täze haryt', 'Новый товар') }}</span></button>
    </div>
    <div v-if="categories.length" class="filters">
      <button v-for="[id, name] in [[0, t('allYears')] as const, ...categories]" :key="id" type="button" class="chip" :class="{ on: category === id }" :aria-pressed="category === id" @click="category = id">{{ name }}</button>
    </div>
    <SortHead :columns="productColumns()" :sort="sort" :lead="2" :trail="1" @sort="toggle" />
    <div class="scroll cards">
      <ListState v-if="loading || failed || !rows.length" :loading="loading" :failed="failed" :search="search" @retry="load" />
      <div v-for="(p, i) in visible" v-else :key="p.id" class="row">
        <span class="no">{{ rows.length - i }}</span>
        <ProductCells :product="p" />
        <Stepper :product="p" :limited="mode === 'order'" />
      </div>
      <div ref="end" />
    </div>
    <div class="foot">
      <Sums :items="[[L('Saýlanan haryt', 'Выбрано товаров'), String(selection.size)], [t(mode === 'order' ? 'sellPrice' : 'costPrice'), usd(selectedSum(mode === 'order' ? 'price' : 'cost'))]]" />
      <div class="acts-end"><button type="button" class="btn" @click="goBack(parent)"><Check />{{ t('done') }}</button></div>
    </div>
  </div>
  <RouterView />
</template>

<style scoped>
.search { flex: 1; max-width: 520px; margin-right: auto; }
</style>
