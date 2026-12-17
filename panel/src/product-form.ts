import { localDateTime, type Named, type Product } from './models'

/** What the product form edits; everything typed stays text until it is sent. */
export interface ProductDraft {
  name: string
  price: string
  cost: string
  gram: string
  count: string
  description: string
  gaplama: string
  date: string
  category: Named | null
  brends: Named | null
  location: Named | null
  materials: Named | null
}

export const draftOf = (p?: Product): ProductDraft => ({
  name: p?.name ?? '',
  price: p?.price ?? '',
  cost: p?.cost ?? '',
  gram: p?.gram ?? '',
  count: p ? String(p.count) : '',
  description: p?.description ?? '',
  gaplama: p?.gaplama ?? '',
  date: p ? p.createdAt.replace(' ', 'T').slice(0, 16) : localDateTime(),
  category: p?.category ?? null,
  brends: p?.brand ?? null,
  location: p?.location ?? null,
  materials: p?.material ?? null,
})

export function productFormData(d: ProductDraft, image: File | null, isNew: boolean) {
  const form = new FormData()
  // Django accepts only a dot; a new product needs a number even when left empty.
  const decimal = (v: string) => v.replace(',', '.') || (isNew ? '0' : '')
  form.set('name', d.name.trim())
  form.set('price', decimal(d.price))
  form.set('cost', decimal(d.cost))
  form.set('gram', decimal(d.gram))
  form.set('count', d.count || (isNew ? '0' : ''))
  form.set('description', d.description)
  form.set('gaplama', d.gaplama)
  form.set('created_at', d.date.replace('T', ' '))
  for (const key of ['category', 'brends', 'location', 'materials'] as const) form.set(key, d[key]?.id ? String(d[key].id) : '')
  if (image) form.set('img', image, `${d.name.trim().replace(/[\s/\\]+/g, '_')}_image.${image.name.split('.').pop()}`)
  return form
}
