import { strFromU8, unzipSync } from 'fflate'
import { beforeAll, expect, test, vi } from 'vitest'

beforeAll(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} })
})

test('monthly profit follows the excluded series', async () => {
  const { yearRows, yearSales } = await import('../src/finance')
  const report = { sales: { '2026-3': 1000, '2025-3': 7 }, purchases: { '2026-3': '200' }, expences: { '2026-3': 50 }, sum_cost: { '2026-3': 300 } }
  expect(yearRows(report, 2026, [false, false, false, true, false])[2]).toEqual([1000, 200, 50, 300, 750])
  expect(yearRows(report, 2026, [false, false, false, false, false])[2][4]).toBe(450)
  expect(yearSales(report, 2025)).toBe(7)
  expect(yearRows(null, 2026, [])[0]).toEqual([0, 0, 0, 0, 0])
})

test('axis covers the data with round steps', async () => {
  const { niceAxis, money } = await import('../src/finance')
  expect(niceAxis([])).toMatchObject({ min: 0 })
  const { min, max, step } = niceAxis([8700, -1200])
  expect([min, max, step]).toEqual([-2000, 10000, 2000])
  expect(money(1234567)).toBe('1 234 567 $')
  expect(money(-12.5)).toBe('-12.50 $')
})

test('order request keeps the server format', async () => {
  const { orderBody, parseOrder } = await import('../src/models')
  const order = parseOrder({ id: 5, status: 2, datetime: '2026-01-02T10:00', client: 9, client_detail: { id: 9, name: 'A', phone: '+99361234567' }, discount: '1.5', totalsum: 10, totalchykdajy: 4, count: 1 })
  expect(order.clientPhone).toBe('61234567')
  expect(orderBody(order)).toMatchObject({ status: 2, client: 9, clientPhone: '+99361234567', clientAddress: null, discount: 1.5, datetime: '2026-01-02T10:00' })
})

test('product form sends dots, ids and defaults', async () => {
  const { draftOf, productFormData } = await import('../src/product-form')
  const draft = { ...draftOf(), name: ' Cup ', price: '3,50', date: '2026-01-02T10:00', brends: { id: 4, name: 'B' } as any }
  const created = Object.fromEntries(productFormData(draft, null, true))
  expect(created).toMatchObject({ name: 'Cup', price: '3.50', cost: '0', count: '0', brends: '4', category: '', created_at: '2026-01-02 10:00' })
  expect(productFormData({ ...draft, name: 'a/b c' }, new File(['x'], 'p.webp'), false).get('img')).toMatchObject({ name: 'a_b_c_image.webp' })
  expect(productFormData(draft, null, false).get('cost')).toBe('')
})

test('sorting is numeric for numbers and the selection respects stock', async () => {
  const { compare } = await import('../src/list')
  expect(['10', '9,5', '100'].sort(compare)).toEqual(['9,5', '10', '100'])
  const { selection, setCount, selectedLines, selectedSum } = await import('../src/selection')
  const cup = { id: 1, count: 3, cost: '0.1' } as any
  setCount(cup, 5, true)
  expect(selectedLines()).toEqual([{ id: 1, count: 3 }])
  setCount(cup, 30, false)
  expect(selectedSum('cost')).toBe(3)
  setCount(cup, 0, true)
  expect(selection.size).toBe(0)
})

test('server errors become one readable line', async () => {
  const { serverMessage } = await import('../src/api')
  expect(serverMessage('{"name":["required"]}')).toBe('name: required')
  expect(serverMessage('{"message":["a","b"]}')).toBe('a, b')
  expect(serverMessage('<html>secret</html>')).toBe('')
})

test('workbook holds escaped cells and one chart', async () => {
  const { workbook } = await import('../src/xlsx')
  const files = unzipSync(workbook([{ name: 'Sheet1', rows: [['M', 'Sales'], ['<Jan>\u0001', 5], ['Total', 5]], chart: { title: 'T', rows: 1, colors: ['EF4444'] } }]))
  expect(strFromU8(files['xl/worksheets/sheet1.xml'])).toContain('&lt;Jan&gt;</t>')
  expect(strFromU8(files['xl/charts/chart1.xml'])).toContain('Sheet1!$B$2:$B$2')
})

test('log entries read as sentences', async () => {
  const { dayName, sentence } = await import('../src/log')
  expect([sentence('order', 'create'), sentence('product', 'partial_edit'), sentence('purchase', 'delete'), sentence('stock', 'moved')]).toEqual(['Sargyt goşuldy', 'Haryt üýtgedildi', 'Satyn alma pozuldy', 'stock moved'])
  const now = new Date(2026, 2, 1, 0, 5)
  expect([dayName(now, now), dayName(new Date(2026, 1, 28, 23, 59), now), dayName(new Date(2026, 1, 27), now)]).toEqual(['Şu gün', 'Düýn', '27.02.2026'])
})

test('table search, years and pages cover the whole list', async () => {
  const { day, usd } = await import('../src/models')
  expect([usd(51234.5), usd('1234567'), usd('0.129'), usd('')].map((v) => v.replaceAll('\u00a0', ' '))).toEqual(['51 234.50 $', '1 234 567 $', '0.13 $', '0 $'])
  expect([day('2026-01-02T10:00'), day('')]).toEqual(['02.01.2026', '—'])
  const all = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, name: `row ${i + 1}`, date: i < 40 ? '2026-01-01' : '2025-01-01', cost: i + 1 }))
  const { session } = await import('../src/session')
  session.token = 't'
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ count: 45, results: all })))
  const { nextTick } = await import('vue')
  const { useTable } = await import('../src/list')
  const table = useTable('things/', (j: any) => j as (typeof all)[0], { value: (x, key) => x[key as 'name' | 'cost'], text: (x) => x.name, date: (x) => x.date, start: { key: '', asc: true } })
  await vi.waitFor(() => expect(table.state.whole).toBe(true))
  expect([table.pages.value, table.rows.value.length, table.years.value, table.numberOf(0)]).toEqual([2, 30, ['2026', '2025'], 45])
  table.page.value = 2
  expect(table.rows.value[0].id).toBe(31)
  table.year.value = '2025'
  await nextTick()
  expect([table.page.value, table.rows.value.length]).toEqual([1, 5])
  table.year.value = ''
  table.toggle('cost'); table.toggle('cost')
  expect(table.rows.value[0].cost).toBe(45)
  table.search.value = 'row 41'
  expect(table.rows.value.map((r) => r.id)).toEqual([41])
})
