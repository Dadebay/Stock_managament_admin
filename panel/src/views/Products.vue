<script setup lang="ts">
import { ChevronDown, ChevronRight, Grid3x3, List, Plus, X } from '@lucide/vue'
import { computed, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ListState from '../components/ListState.vue'
import Pager from '../components/Pager.vue'
import Photo from '../components/Photo.vue'
import PickDialog from '../components/PickDialog.vue'
import ProductCells from '../components/ProductCells.vue'
import SearchBox from '../components/SearchBox.vue'
import SortHead from '../components/SortHead.vue'
import Sums from '../components/Sums.vue'
import { L, t } from '../i18n'
import { onChildClosed, useTable } from '../list'
import { DEFINITIONS, num, parseProduct, sum, usd, type Definition, type Named, type Product } from '../models'
import { productColumns, productText, productValue } from '../product-columns'
import { opened } from '../record'
import { session } from '../session'

const route = useRoute()
const router = useRouter()
const grid = ref(false)
const picking = shallowRef<Definition | null>(null)
const chosen = ref<Partial<Record<Definition['key'], Named>>>({})
const FIELD = { brends: 'brand', category: 'category', location: 'location', materials: 'material' } as const

const { state, search, list, total, rows, page, pages, sort, toggle, numberOf, load } = useTable('product/', parseProduct, {
  value: productValue,
  text: productText,
  filter: computed(() => {
    const picked = DEFINITIONS.filter((d) => chosen.value[d.key]).map((d) => [FIELD[d.key], chosen.value[d.key]!.id] as const)
    return (p: Product) => picked.every(([field, id]) => p[field]?.id === id)
  }),
  start: { key: '', asc: true },
  quick: true,
})
onChildClosed('products', load)

const totals = computed(() => [
  [t('products'), String(total.value)],
  [L('Ammardaky sany', 'Штук на складе'), state.whole ? String(sum(list.value, (p) => p.count)) : '…'],
  [t('costPrice'), state.whole ? usd(sum(list.value, (p) => num(p.cost) * p.count)) : '…'],
  [t('sellPrice'), state.whole ? usd(sum(list.value, (p) => num(p.price) * p.count)) : '…'],
])
function open(p: Product) {
  opened.value = p
  router.push(`/products/${p.id}`)
}
function choose(key: Definition['key'], item?: Named) {
  chosen.value = { ...chosen.value, [key]: item }
  picking.value = null
}
</script>

<template>
  <div class="page" :inert="route.name !== 'products'" style="--cols: 44px 54px minmax(0, 2.4fr) repeat(5, minmax(0, 1fr)) 18px">
    <div class="bar">
      <h1>{{ t('products') }}</h1>
      <SearchBox v-model="search" />
      <button type="button" class="square" :aria-pressed="grid" :aria-label="L('Surat görnüşi', 'Вид с фото')" :title="grid ? L('Sanaw görnüşi', 'Списком') : L('Surat görnüşi', 'Вид с фото')" @click="grid = !grid"><component :is="grid ? List : Grid3x3" /></button>
      <button v-if="session.isAdmin" type="button" class="btn" :aria-label="L('Haryt goş', 'Добавить товар')" @click="router.push('/products/new')"><Plus /><span>{{ L('Haryt goş', 'Добавить товар') }}</span></button>
    </div>
    <div class="filters">
      <template v-for="d in DEFINITIONS" :key="d.key">
        <button v-if="chosen[d.key]" type="button" class="chip on" :aria-label="`${d.one()}: ${chosen[d.key]!.name}. ${L('Aýyr', 'Убрать')}`" @click="choose(d.key)">{{ d.one() }}: {{ chosen[d.key]!.name }}<X /></button>
        <button v-else type="button" class="chip" @click="picking = d">{{ d.one() }}<ChevronDown /></button>
      </template>
    </div>
    <SortHead v-if="!grid" :columns="productColumns()" :sort="sort" :lead="2" :trail="1" @sort="toggle" />
    <div :key="page" class="scroll cards" :aria-busy="state.loading">
      <ListState v-if="state.failed || !rows.length" :loading="state.loading" :failed="state.failed" :search="search" @retry="load" />
      <div v-else-if="grid" class="grid">
        <button v-for="p in rows" :key="p.id" type="button" :aria-label="p.name" @click="open(p)">
          <Photo :src="p.img" /><b class="cut" :title="p.name">{{ p.name }}</b><span class="money">{{ usd(p.price) }}<i class="pill" :class="{ out: p.count < 1 }">{{ p.count }}</i></span>
        </button>
      </div>
      <template v-else>
        <div v-for="(p, i) in rows" :key="p.id" class="row link" role="link" tabindex="0" @click="open(p)" @keydown.enter="open(p)">
          <span class="no">{{ numberOf(i) }}</span>
          <ProductCells :product="p" />
          <ChevronRight class="go" />
        </div>
      </template>
    </div>
    <div class="foot"><Pager :page="page" :pages="pages" @go="page = $event" /><Sums :items="totals" /></div>
    <PickDialog v-if="picking" :definition="picking" @close="picking = null" @pick="choose(picking.key, $event)" />
  </div>
  <RouterView />
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.grid button { display: grid; gap: 4px; min-width: 0; padding: 8px 8px 10px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); text-align: left; }
.grid button:hover { background: var(--hover); }
.grid .thumb { width: 100%; height: auto; aspect-ratio: 1; }
.grid b { margin: 4px 2px 0; font-size: 13.5px; font-weight: 600; }
.grid button > span:last-child { display: flex; justify-content: space-between; align-items: center; margin: 0 2px; font-size: 13px; color: var(--soft-ink); }
.grid i { font-style: normal; }
</style>
