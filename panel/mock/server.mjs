// Local fake of the API with made-up data, so the panel can be tried without the real server.
// Sign in as admin / admin (all pages) or worker / worker (no admin pages).
import { createServer } from 'node:http'

const pick = (list, i) => list[i % list.length]
const names = (list) => list.map((name, i) => ({ id: i + 1, name, notes: i % 2 ? 'Bellik' : '', quantity: 3 + i }))
const db = {
  brends: names(['Akar', 'Bereket', 'Çeper']),
  category: names(['Çaýnek', 'Tabak', 'Käse', 'Pyçak']),
  location: names(['Ammar 1', 'Ammar 2']).map((l) => ({ ...l, address: 'Aşgabat' })),
  material: names(['Kümüş', 'Polat']),
  users: [
    { id: 1, username: 'admin', password: 'admin', is_superuser: true },
    { id: 2, username: 'worker', password: 'worker', is_superuser: false },
  ],
}
const day = (i) => `${2026 - (i % 3)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}T10:30:00`
db.product = Array.from({ length: 1250 }, (_, i) => ({
  id: i + 1, name: `${pick(['Kümüş çaýnek', 'Gümüş tabak', 'Uly käse'], i)} ${i + 1}`, price: String(20 + (i % 90)), cost: String(12 + (i % 60)), gram: '120', count: i % 17,
  description: '', gaplama: 'Guty', created_at: i % 50 ? day(i) : null, img: i % 4 ? '' : `/media/${i % 12}.svg`,
  category: 1 + (i % 4), brends: 1 + (i % 3), location: 1 + (i % 2), materials: i % 5 ? 1 + (i % 2) : null,
  purch: i % 2 ? [{ id: 1, purchase_name: 'Baharky', date_purchase: day(i), priceofsale: '12.5', count: 4 }, { id: 2, purchase_name: 'Güýzki', date_purchase: day(i + 1), priceofsale: 13, count: '6' }] : [],
}))
db.client = Array.from({ length: 70 }, (_, i) => ({ id: i + 1, name: `Müşderi ${i + 1}`, address: 'Aşgabat, Bitarap 12', phone: `+9936${String(1000000 + i)}`, ordercount: i % 9, sumprice: i * 12.5 }))
db.order = Array.from({ length: 400 }, (_, i) => ({
  id: 400 - i, status: String(i % 6), gaplama: 'Guty', datetime: day(i), name: `Sargyt ${400 - i}`, client: 1 + (i % 70), discount: i % 10, coupon: '', description: '',
  totalsum: String(100 + i), totalchykdajy: String(60 + i), count: 2, lines: [{ id: 1, count: 2, product: 1 + i }, { id: 2, count: 1, product: 99999 }],
}))
db.purshaces = Array.from({ length: 45 }, (_, i) => ({ id: 45 - i, title: `Satyn alma ${45 - i}`, date: day(i), source: 'Stambul', cost: String(900 + i), description: '', count: 2, lines: [{ id: 1, count: 5, product: 1 + i }, { id: 2, count: 7, product: 2 + i }] }))
db.expences = Array.from({ length: 260 }, (_, i) => ({ id: i + 1, name: pick(['Kireýna', 'Ýol', 'Iýmit'], i), date: day(i).slice(0, 10), cost: String(10 + (i % 40)), notes: i % 3 ? '' : 'Nagt' }))
const logs = Array.from({ length: 95 }, (_, i) => ({ operation: pick(['product', 'order', 'purchase', 'expenses'], i), method: pick(['create', 'edit', 'delete'], i), name: pick(['Kümüş çaýnek', 'Müşderi 12 - 61000012', 'Stambul', 'Kireyna'], i), datetime: new Date(Date.now() - i * 5 * 36e5).toISOString(), user: pick([{ username: 'admin', is_superuser: true }, { username: 'worker', is_superuser: false }], i >> 1) }))

const by = (table, id) => db[table].find((x) => x.id === Number(id)) ?? null
const product = (p) => p && { ...p, category_detail: by('category', p.category), brends_detail: by('brends', p.brends), location_detail: by('location', p.location), materials_detail: by('material', p.materials) }
const order = (o) => ({ ...o, client_detail: by('client', o.client) })
const lines = (record) => record.lines.map((l) => ({ ...l, product: product(by('product', l.product)) }))
const SHOW = { product, order, purshaces: (p) => ({ ...p, product_detail: lines(p) }) }
const months = (base) => Object.fromEntries([2024, 2025, 2026].flatMap((y) => Array.from({ length: 12 }, (_, m) => [`${y}-${m + 1}`, Math.round(base * (1 + Math.sin(m + y)) * 10) / 10])))

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks)
  const type = req.headers['content-type'] ?? ''
  if (type.startsWith('multipart/')) {
    const form = await new Response(raw, { headers: { 'content-type': type } }).formData()
    return Object.fromEntries([...form].map(([k, v]) => [k, typeof v === 'string' ? v : `/media/${v.name}`]))
  }
  return raw.length ? JSON.parse(raw) : {}
}

async function answer(req) {
  const url = new URL(req.url, 'http://localhost')
  const [, , resource, id] = url.pathname.split('/')
  const token = req.headers.authorization?.slice(7)
  if (resource === 'login') {
    const { username, password } = await readBody(req)
    return db.users.some((u) => u.username === username && u.password === password) ? [200, { access: `t-${username}`, refresh: 'r' }] : [401, { detail: 'No active account' }]
  }
  if (!token) return [401, { detail: 'Authentication required' }]
  if (resource === 'logout') return [200, {}]
  if (resource === 'getresult') return [200, { data: { sales: months(9000), purchases: months(4000), expences: months(900), sum_cost: months(2500) } }]
  if (resource === 'getOrder') return [200, lines(by('order', id))]
  if (resource === 'getPurchase') return [200, lines(by('purshaces', id))]
  const table = resource === 'register' ? 'users' : resource
  const rows = table === 'getlog' ? logs : db[table]
  if (!rows) return [404, { detail: 'Not found.' }]
  const show = SHOW[table] ?? ((x) => x)
  if (req.method === 'POST') {
    const body = await readBody(req)
    console.log('POST', table, JSON.stringify(body))
    const row = { id: Math.max(...rows.map((r) => r.id)) + 1, ...body }
    if (table === 'product') Object.assign(row, { created_at: body.created_at, purch: [], count: Number(body.count) })
    if (table === 'order' || table === 'purshaces') row.lines = body.products.map((p, i) => ({ id: i + 1, count: p.count, product: p.id }))
    if (table === 'order') Object.assign(row, { client: 1, totalsum: '0', totalchykdajy: '0' })
    rows.unshift(row)
    return [201, show(row)]
  }
  if (id) {
    const row = by(table, id)
    if (!row) return [404, { detail: 'Not found.' }]
    if (req.method === 'PUT') {
      const body = await readBody(req)
      console.log('PUT', table, id, JSON.stringify(body).slice(0, 400))
      delete body.products
      Object.assign(row, body)
    }
    if (req.method === 'DELETE') {
      rows.splice(rows.indexOf(row), 1)
      return [204, null]
    }
    return [200, show(row)]
  }
  if (['users', 'brends', 'category', 'location', 'material'].includes(table)) return [200, rows]
  if (table === 'expences') return [200, { data: rows }]
  const search = (url.searchParams.get('search') ?? '').toLowerCase()
  const status = url.searchParams.get('status')
  const found = rows.filter((r) => (!search || JSON.stringify(show(r)).toLowerCase().includes(search)) && (!status || r.status === status))
  const size = Number(url.searchParams.get('page_size') ?? 30)
  const page = Number(url.searchParams.get('page') ?? 1)
  return [200, {
    count: found.length, results: found.slice((page - 1) * size, page * size).map(show),
    stats: { totalsum: 51234.5, totalchykdajy: 30111, count: 67 }, summ: 41390.25, total_product_count: 540,
  }]
}

createServer(async (req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization', 'Access-Control-Allow-Methods': '*' }
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end()
  if (req.url.startsWith('/media/')) return res.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><path fill="#c7d2fe" d="M0 0h4v3H0z"/><circle cx="2" cy="1.5" r="1" fill="#4f46e5"/></svg>')
  const [status, body] = await answer(req).catch((error) => [500, { detail: String(error) }])
  res.writeHead(status, { ...cors, 'Content-Type': 'application/json' }).end(body === null ? undefined : JSON.stringify(body))
}).listen(5960, '127.0.0.1', () => console.log('Mock API on http://localhost:5960'))
