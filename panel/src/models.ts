import { L } from './i18n'

export const text = (v: unknown) => (v === null || v === undefined ? '' : String(v))
/** Money and counts arrive as numbers or strings, with a dot or a comma. */
export const num = (v: unknown) => {
  const n = Number(text(v).trim().replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export interface Named {
  id: number
  name: string
  notes: string
  address: string
  quantity: string
}
export const parseNamed = (j: any): Named => ({
  id: num(j.id),
  name: text(j.name),
  notes: text(j.notes),
  address: text(j.address),
  quantity: text(j.quantity),
})

export interface Product {
  id: number
  name: string
  price: string
  cost: string
  gram: string
  count: number
  description: string
  gaplama: string
  createdAt: string
  img: string
  category: Named | null
  brand: Named | null
  location: Named | null
  material: Named | null
  purchases: { id: number; name: string; date: string; price: string; count: string }[]
}
const named = (j: any) => (j && typeof j === 'object' ? parseNamed(j) : null)
export const parseProduct = (j: any): Product => ({
  id: num(j.id),
  name: text(j.name),
  price: text(j.price),
  cost: text(j.cost),
  gram: text(j.gram),
  count: Math.trunc(num(j.count)),
  description: text(j.description),
  gaplama: text(j.gaplama),
  createdAt: text(j.created_at),
  img: text(j.img),
  category: named(j.category_detail),
  brand: named(j.brends_detail),
  location: named(j.location_detail),
  material: named(j.materials_detail),
  purchases: (Array.isArray(j.purch) ? j.purch : []).map((p: any) => ({
    id: num(p.id),
    name: text(p.purchase_name),
    date: text(p.date_purchase),
    price: text(p.priceofsale),
    count: text(p.count),
  })),
})

/** A line of an order or purchase; `product` is null once it left the catalogue. */
export interface Line {
  id: number
  count: number
  product: Product | null
}
export const parseLine = (j: any): Line => ({
  id: num(j.id),
  count: num(j.count),
  product: j.product && typeof j.product === 'object' ? parseProduct(j.product) : null,
})

export interface Order {
  id: number
  status: string
  gaplama: string
  date: string
  name: string
  clientId: number
  clientName: string
  clientPhone: string
  clientAddress: string
  discount: string
  coupon: string
  description: string
  count: number
  income: string
  cost: string
}
export const parseOrder = (j: any): Order => ({
  id: num(j.id),
  status: text(j.status),
  gaplama: text(j.gaplama),
  date: text(j.datetime ?? j.date),
  name: text(j.name),
  clientId: num(typeof j.client === 'object' ? j.client?.id : (j.client ?? j.client_detail?.id)),
  clientName: text(j.client_detail?.name),
  clientPhone: localPhone(j.client_detail?.phone),
  clientAddress: text(j.client_detail?.address),
  discount: text(j.discount ?? 0),
  coupon: text(j.coupon),
  description: text(j.description),
  count: num(j.count),
  income: text(j.totalsum ?? 0),
  cost: text(j.totalchykdajy ?? 0),
})

/** Phones are stored with +993 and shown without it. */
export const localPhone = (v: unknown) => text(v).trim().replace(/^\+993/, '').trim()
export const fullPhone = (v: string) => (localPhone(v) ? `+993${localPhone(v)}` : '')

export function orderBody(o: Order) {
  const optional = (v: string) => v.trim() || null
  return {
    status: num(o.status),
    gaplama: o.gaplama,
    date: o.date,
    datetime: o.date,
    name: o.name,
    client: o.clientId,
    clientName: optional(o.clientName),
    clientAddress: optional(o.clientAddress),
    clientPhone: fullPhone(o.clientPhone) || null,
    discount: num(o.discount),
    coupon: o.coupon,
    description: o.description,
    count: o.count,
    totalsum: o.income,
    totalchykdajy: o.cost,
  }
}

export const STATUSES = [
  { code: '1', key: 'preparing', color: '#6366f1' },
  { code: '5', key: 'readyToShip', color: '#9c27b0' },
  { code: '2', key: 'shipped', color: '#4caf50' },
  { code: '3', key: 'canceled', color: '#f44336' },
  { code: '4', key: 'refund', color: '#f44336' },
]
export const statusOf = (code: string) =>
  STATUSES.find((s) => s.code === (code === '0' ? '1' : code)) ?? { code, key: '—', color: '#9e9e9e' }

export interface Purchase {
  id: number
  title: string
  date: string
  source: string
  cost: string
  description: string
  count: number
  /** Sent back untouched when the purchase is edited. */
  products: any[]
}
export const parsePurchase = (j: any): Purchase => ({
  id: num(j.id),
  title: text(j.title),
  date: text(j.date),
  source: text(j.source),
  cost: text(j.cost),
  description: text(j.description),
  count: num(j.count),
  products: Array.isArray(j.product_detail) ? j.product_detail : [],
})

export interface Client {
  id: number
  name: string
  address: string
  phone: string
  orders: number
  total: string
}
export const parseClient = (j: any): Client => ({
  id: num(j.id),
  name: text(j.name),
  address: text(j.address),
  phone: localPhone(j.phone),
  orders: num(j.ordercount),
  total: text(j.sumprice ?? 0),
})

export interface Expense {
  id: number
  name: string
  date: string
  notes: string
  cost: string
}
export const parseExpense = (j: any): Expense => ({
  id: num(j.id),
  name: text(j.name),
  date: text(j.date),
  notes: text(j.notes),
  cost: text(j.cost),
})

/** The four lists products are described with. `key` doubles as the product field. */
export const DEFINITIONS = [
  { key: 'brends', path: 'brends/', title: 'brands', one: () => L('Brend', 'Бренд') },
  { key: 'category', path: 'category/', title: 'category', one: () => L('Kategoriýa', 'Категория') },
  { key: 'location', path: 'location/', title: 'places', one: () => L('Haryt salgysy', 'Адрес') },
  { key: 'materials', path: 'material/', title: 'material', one: () => L('Material', 'Материал') },
] as const
export type Definition = (typeof DEFINITIONS)[number]

export const yearOf = (date: string) => /^\d{4}/.exec(date)?.[0] ?? ''
export const yearsOf = (dates: string[]) => [...new Set(dates.map(yearOf).filter(Boolean))].sort().reverse()
export const sum = <T>(list: T[], of: (item: T) => number) => list.reduce((total, item) => total + of(item), 0)
/** 51234.5 → 51 234.50 $, and no decimals when there are none. */
export const usd = (v: unknown) => `${num(v).toFixed(2).replace(/\.00$/, '').replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, '\u00a0')} $`
/** The day of a server date as 31.12.2026. */
export const day = (v: string) => v.slice(0, 10).split('-').reverse().join('.') || '—'
/** `datetime-local` value for now or for a server date. */
export const localDateTime = (d = new Date()) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
export const orDash = (v: string) => v || '—'
