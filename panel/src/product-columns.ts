import { t } from './i18n'
import type { SortValue } from './list'
import type { Product } from './models'

export const productColumns = () => [
  { key: 'name', label: t('productName') },
  { key: 'cost', label: t('costPrice') },
  { key: 'price', label: t('sellPrice') },
  { key: 'brand', label: t('brand') },
  { key: 'category', label: t('category') },
  { key: 'location', label: t('location') },
]
export function productValue(p: Product, key: string): SortValue {
  if (key === 'brand' || key === 'category' || key === 'location') return p[key]?.name ?? ''
  return p[key as 'name' | 'cost' | 'price']
}
export const productText = (p: Product) => `${p.name} ${p.price} ${p.cost}`
