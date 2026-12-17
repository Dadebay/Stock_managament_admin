<script setup lang="ts">
import { CalendarDays, ChevronsUpDown, Download } from '@lucide/vue'
import { computed, onBeforeUnmount, reactive, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { request } from '../api'
import ListState from '../components/ListState.vue'
import Modal from '../components/Modal.vue'
import { MONTHS, money, NET, niceAxis, SERIES, yearRows, yearSales } from '../finance'
import { L, t } from '../i18n'
import { session } from '../session'
import { toast } from '../ui'
import type { Cell } from '../xlsx'

const now = new Date()
const year = ref(now.getFullYear())
const years = Array.from({ length: now.getFullYear() + 3 - 2024 + 1 }, (_, i) => 2024 + i)
const picking = ref(false)
const report = shallowRef<any>(null)
const loading = ref(true)
const hidden = reactive([false, false, false, false, false])
// Cost of goods starts outside the profit, as in the original panel.
const excluded = reactive([false, false, false, true, false])
const active = ref(-1)

async function load() {
  loading.value = true
  try {
    report.value = (await request('getresult/'))?.data ?? null
  } catch {
    report.value = null
  }
  loading.value = false
}
load()

const rows = computed(() => yearRows(report.value, year.value, excluded))
const totals = computed(() => SERIES.map((_, s) => rows.value.reduce((sum, row) => sum + row[s], 0)))
const order = computed(() => [0, 3, 1, 2, 4].filter((s) => !hidden[s]))

const plot = useTemplateRef('plot')
const size = reactive({ w: 900, h: 420 })
const observer = new ResizeObserver(([entry]) => Object.assign(size, { w: Math.max(640, entry.contentRect.width), h: Math.max(240, entry.contentRect.height) }))
watch(plot, (element) => {
  observer.disconnect()
  if (element) observer.observe(element)
})
onBeforeUnmount(() => observer.disconnect())

const PAD = { left: 64, right: 8, top: 12, bottom: 34 }
const axis = computed(() => niceAxis(rows.value.flatMap((row) => order.value.map((s) => row[s]))))
const ticks = computed(() => {
  const { min, max, step } = axis.value
  return Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step)
})
const y = (v: number) => PAD.top + ((axis.value.max - v) / (axis.value.max - axis.value.min)) * (size.h - PAD.top - PAD.bottom)
const group = computed(() => (size.w - PAD.left - PAD.right) / 12)
const bar = computed(() => Math.min(14, Math.max(5, (Math.min(90, Math.max(24, group.value)) - 14) / 5)))
const tone = (s: number, v: number) => (s === NET && v < 0 ? '#e11d48' : SERIES[s].color)
const bars = computed(() =>
  rows.value.flatMap((row, m) =>
    order.value.map((s, i) => {
      const v = row[s]
      return {
        id: `${m}-${s}`,
        x: PAD.left + group.value * (m + 0.5) + (i - order.value.length / 2) * (bar.value + 1.5),
        y: y(Math.max(v, 0)),
        h: v ? Math.max(1.5, Math.abs(y(v) - y(0))) : 0,
        color: tone(s, v),
      }
    }),
  ),
)
function tickText(v: number) {
  const step = axis.value.step
  return v ? `${(v / 1000).toFixed(step >= 1000 ? 0 : step >= 100 ? 1 : 2)}K` : '0'
}
const monthName = (m: number) => new Intl.DateTimeFormat(L('en', 'ru'), { month: 'short' }).format(new Date(2026, m, 1)).replace('.', '')

async function exportReport() {
  const limit = year.value < now.getFullYear() ? 12 : year.value === now.getFullYear() ? now.getMonth() + 1 : 0
  // The file always holds the standard profit, whatever is struck out on screen.
  const data = yearRows(report.value, year.value, [false, false, false, true, false])
  const included = data.map((row, m) => ({ row, name: MONTHS[m] })).filter(({ row }, m) => m < limit && row.slice(0, NET).some(Boolean))
  const names = ['Sales', 'Purchases', 'Expenses', 'Sum Cost (COGS)', 'Net Profit']
  const { downloadXlsx } = await import('../xlsx')
  downloadXlsx(`${year.value}_financial_report.xlsx`, [
    {
      name: 'Sheet1',
      rows: [
        ['Month', ...names],
        ...included.map(({ name, row }): Cell[] => [name, ...row]),
        ['Total', ...names.map((_, s) => included.reduce((sum, { row }) => sum + row[s], 0))],
      ],
      chart: included.length
        ? { title: 'Monthly Financial Summary', rows: included.length, colors: ['EF4444', 'F59E0B', '3B82F6', '8B5CF6', '22C55E'] }
        : undefined,
    },
    ...included.map(({ name, row }) => ({ name, rows: [['Item', 'Amount'], ...names.map((n, s): Cell[] => [n, row[s]])] })),
  ])
  toast(L(`${year.value} hasabaty taýýar`, `Отчёт за ${year.value} готов`))
}
</script>

<template>
  <div class="page home">
    <header>
      <div class="legend">
        <span v-for="(item, s) in SERIES" :key="item.key" :style="{ '--c': item.color }" :class="{ off: hidden[s] }">
          <button type="button" class="box" :aria-pressed="!hidden[s]" :aria-label="`${t(item.key)}: ${L('görkez / gizle', 'показать / скрыть')}`" @click="hidden[s] = !hidden[s]" />
          <button
            type="button" :class="{ struck: excluded[s] }" :disabled="s === NET" :aria-pressed="!excluded[s]"
            :title="s === NET ? '' : L('Jemi gazanja goş / aýyr', 'Учитывать в прибыли')" @click="excluded[s] = !excluded[s]"
          >{{ t(item.key) }}</button>
        </span>
      </div>
      <div class="tools">
        <button type="button" class="year" @click="picking = true"><CalendarDays />{{ year }}<ChevronsUpDown /></button>
        <button v-if="session.isAdmin" type="button" class="btn" :disabled="!report" @click="exportReport"><Download />Export Excel</button>
      </div>
    </header>

    <ListState v-if="loading || !report" :loading="loading" failed @retry="load" />
    <section v-else class="card">
      <dl>
        <div v-for="(item, s) in SERIES" :key="item.key" :class="{ off: hidden[s] }">
          <dt><i class="dot" :style="{ background: item.color }" />{{ t(item.key) }}</dt>
          <dd :style="{ color: s === NET ? `color-mix(in srgb, ${tone(s, totals[s])} var(--lift), white)` : undefined }">{{ money(totals[s]) }}</dd>
        </div>
      </dl>
      <div class="plot" ref="plot">
        <svg :width="size.w" :height="size.h" role="img" :aria-label="`${year}: ${SERIES.map((x, s) => `${t(x.key)} ${money(totals[s])}`).join(', ')}`" @mouseleave="active = -1">
          <g v-for="v in ticks" :key="v">
            <line :x1="PAD.left" :x2="size.w - PAD.right" :y1="y(v)" :y2="y(v)" :style="{ stroke: v ? 'var(--line)' : 'var(--faint)' }" :stroke-dasharray="v ? '4 4' : undefined" />
            <text :x="PAD.left - 8" :y="y(v) + 4" text-anchor="end">{{ tickText(v) }}</text>
          </g>
          <rect v-for="b in bars" :key="b.id" :x="b.x" :y="b.y" :width="bar" :height="b.h" :fill="b.color" rx="2" />
          <g v-for="(_, m) in 12" :key="m" @mouseenter="active = m" @click="active = m">
            <rect :x="PAD.left + group * m" y="0" :width="group" :height="size.h" :class="['month', { now: active === m }]" />
            <rect v-if="active === m" :x="PAD.left + group * (m + .5) - 20" :y="size.h - 26" width="40" height="20" rx="10" class="badge" />
            <text :x="PAD.left + group * (m + .5)" :y="size.h - 12" text-anchor="middle" :class="{ now: active === m }">{{ monthName(m) }}</text>
          </g>
        </svg>
        <div v-if="active >= 0" class="tip" :style="active < 6 ? { left: `${PAD.left + group * (active + 1)}px` } : { right: `${size.w - PAD.left - group * active}px` }">
          <b>{{ monthName(active) }} {{ year }}</b>
          <p v-for="s in order" :key="s"><i class="dot" :style="{ background: tone(s, rows[active][s]) }" />{{ t(SERIES[s].key) }}<strong>{{ money(rows[active][s]) }}</strong></p>
        </div>
      </div>
    </section>

    <Modal v-if="picking" :title="L('Ýyl saýlaň', 'Выберите год')" :icon="CalendarDays" :width="380" @close="picking = false">
      <div class="years">
        <button v-for="v in years" :key="v" type="button" :class="{ on: v === year }" @click="year = v; picking = false">
          {{ v }}<small v-if="yearSales(report, v)">{{ money(yearSales(report, v)) }}</small>
        </button>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.home { background: var(--surface); padding: 16px 20px 20px; gap: 14px; overflow: auto; }
header { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.legend, .tools { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.legend span { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 600; background: color-mix(in srgb, var(--c) 10%, var(--card)); border: 1px solid color-mix(in srgb, var(--c) 35%, var(--card)); }
.legend .off { background: var(--surface); border-color: var(--line); color: var(--muted); }
.legend button:disabled { opacity: 1; }
.box { width: 12px; height: 12px; border-radius: 3px; background: var(--c); border: 1.4px solid var(--c); }
.off .box { background: none; border-color: var(--muted); }
.struck { text-decoration: line-through; }
.year { display: flex; align-items: center; gap: 8px; height: 43px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); font-weight: 600; }
.year svg { width: 16px; height: 16px; color: var(--muted); }
.card { flex: 1; min-height: 420px; display: flex; flex-direction: column; padding: 18px; border: 1px solid var(--line); border-radius: 18px; background: var(--card); box-shadow: 0 6px 18px rgb(15 23 42 / .04); }
dl { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin: 0 0 16px; }
dl div { padding: 11px 13px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
dl .off { opacity: .45; }
dt { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted); }
dd { margin: 4px 0 0; font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
.plot { position: relative; flex: 1; min-height: 240px; overflow-x: auto; overflow-y: hidden; }
svg { display: block; }
text { font: 600 11px Gilroy, sans-serif; fill: var(--muted); }
text.now { fill: #fff; }
.month { fill: transparent; }
.month.now { fill: color-mix(in srgb, var(--accent) 7%, transparent); }
.badge { fill: var(--solid); }
.tip { position: absolute; top: 10px; min-width: 210px; padding: 12px 14px; border-radius: 12px; background: var(--solid); color: #fff; font-size: 12px; pointer-events: none; }
.tip p { display: flex; align-items: center; gap: 7px; margin-top: 7px; color: #cbd5e1; }
.tip strong { margin-left: auto; padding-left: 14px; color: #fff; }
.years { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.years button { padding: 12px 6px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); font-weight: 700; }
.years small { display: block; font-size: 10px; color: color-mix(in srgb, #e11d48 var(--lift), white); }
.years .on { background: var(--accent-fill); border-color: var(--accent-fill); color: #fff; }
.years .on small { color: #fff; }
@media (max-width: 1180px) { dl { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 700px) { dl { grid-template-columns: repeat(2, minmax(0, 1fr)); } .home { padding: 12px; } }
</style>
