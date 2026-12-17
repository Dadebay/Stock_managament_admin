import { num } from './models'

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Order used everywhere: sales, purchases, expenses, cost of goods, net profit. */
export const SERIES = [
  { key: 'salesChart', api: 'sales', color: '#4f46e5' },
  { key: 'purchases', api: 'purchases', color: '#f59e0b' },
  { key: 'expences', api: 'expences', color: '#0ea5e9' },
  { key: 'sumCostChart', api: 'sum_cost', color: '#8b5cf6' },
  { key: 'netProfit', api: '', color: '#10b981' },
]
export const NET = 4

/** 12 months x 5 series. `excluded` series are left out of the profit. */
export function yearRows(report: any, year: number, excluded: boolean[]): number[][] {
  const rows = MONTHS.map(() => [0, 0, 0, 0, 0])
  SERIES.forEach(({ api }, s) => {
    for (const [key, value] of Object.entries(report?.[api] ?? {})) {
      const [y, m] = key.split('-').map(Number)
      if (y === year && rows[m - 1]) rows[m - 1][s] = num(value)
    }
  })
  for (const row of rows)
    row[NET] = row.slice(0, NET).reduce((total, v, s) => (excluded[s] ? total : s === 0 ? total + v : total - v), 0)
  return rows
}

export const yearSales = (report: any, year: number) =>
  Object.entries(report?.sales ?? {}).reduce((total, [key, v]) => (key.startsWith(`${year}-`) ? total + num(v) : total), 0)

/** Axis with a round step (1, 2, 2.5, 5 or 10 times a power of ten). */
export function niceAxis(values: number[]) {
  const max = Math.max(0, ...values)
  const min = Math.min(0, ...values)
  const raw = (max - min || 1) / 9
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((f) => f * power).find((s) => s >= raw * 0.999)!
  return { step, max: max <= 0 ? step * 4 : Math.ceil(max / step) * step, min: Math.floor(min / step) * step }
}

export function money(v: number) {
  const [whole, rest] = Math.abs(v).toFixed(Math.abs(v) < 100 ? 2 : 0).split('.')
  return `${v < 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+$)/g, ' ')}${rest ? `.${rest}` : ''} $`
}
