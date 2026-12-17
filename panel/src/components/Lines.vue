<script setup lang="ts">
import { PackageX } from '@lucide/vue'
import { computed, ref, shallowRef } from 'vue'
import { request } from '../api'
import { L, t } from '../i18n'
import { useSort } from '../list'
import { parseLine, type Line } from '../models'
import { productColumns, productValue } from '../product-columns'
import ListState from './ListState.vue'
import ProductCells from './ProductCells.vue'
import SortHead from './SortHead.vue'

/** The products inside one order or purchase. */
const props = defineProps<{ path: string }>()
const lines = shallowRef<Line[]>([])
const loading = ref(true)
const failed = ref(false)
const { sort, toggle, apply } = useSort<Line>((l, key) => (l.product ? productValue(l.product, key) : ''), { key: '', asc: true })
const rows = computed(() => apply(lines.value))

async function load() {
  loading.value = true
  failed.value = false
  try {
    const data = await request(props.path)
    lines.value = (Array.isArray(data) ? data : (data?.results ?? [])).map(parseLine)
  } catch {
    failed.value = true
  }
  loading.value = false
}
load()
</script>

<template>
  <section class="panel lines cards" style="--cols: 36px 54px minmax(0, 2.2fr) repeat(5, minmax(0, 1fr))">
    <h2>{{ t('products') }} <small class="muted">({{ lines.length }})</small></h2>
    <ListState v-if="loading || failed || !lines.length" :loading="loading" :failed="failed" @retry="load" />
    <template v-else>
      <SortHead :columns="productColumns()" :sort="sort" :lead="2" @sort="toggle" />
      <div v-for="(line, i) in rows" :key="line.id" class="row">
        <span class="no">{{ i + 1 }}</span>
        <ProductCells v-if="line.product" :product="line.product" :quantity="line.count" />
        <template v-else>
          <span class="thumb"><PackageX /></span>
          <div class="gone"><div class="strong">{{ L('Haryt pozulan', 'Товар удалён') }}</div><span class="muted">{{ L('Bu haryt kataloglardan pozulypdyr', 'Этот товар был удалён из каталога') }} · x{{ line.count }}</span></div>
        </template>
      </div>
    </template>
  </section>
</template>

<style scoped>
.lines { margin-top: 18px; }
h2 { margin-bottom: 10px; }
.head { padding: 0 16px; }
.gone { grid-column: 3 / -1; }
</style>
