import { reactive } from 'vue'
import { L } from './i18n'
import { num, type Product } from './models'
import { toast } from './ui'

/** Products chosen for the order or purchase being created. */
export const selection = reactive(new Map<number, { product: Product; count: number }>())

/** `limited`: an order cannot take more than the stock holds. */
export function setCount(product: Product, count: number, limited: boolean) {
  if (limited && count > product.count) {
    toast(L(`Ambarda diňe ${product.count} sany bar`, `На складе только ${product.count} шт.`), 'error')
    count = product.count
  }
  if (count > 0) selection.set(product.id, { product, count })
  else selection.delete(product.id)
}

export const selectedLines = () => [...selection.values()].map(({ product, count }) => ({ id: product.id, count }))
export const selectedSum = (by: 'cost' | 'price') => Number([...selection.values()].reduce((total, { product, count }) => total + num(product[by]) * count, 0).toFixed(2))
