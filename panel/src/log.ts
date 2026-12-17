import { L } from './i18n'

type Action = 'create' | 'edit' | 'delete' | ''
const THINGS: Record<string, [tm: string, ru: string, feminine?: boolean]> = {
  product: ['Haryt', 'Товар'],
  order: ['Sargyt', 'Заказ'],
  purchase: ['Satyn alma', 'Закупка', true],
  expenses: ['Çykdaýjy', 'Расход'],
}
const DONE = { create: ['goşuldy', 'добавлен'], edit: ['üýtgedildi', 'изменён'], delete: ['pozuldy', 'удалён'] } as const

/** The server writes create, edit, partial_edit or delete. */
export const actionOf = (method: string): Action =>
  method.includes('delet') ? 'delete' : /edit|updat/.test(method) ? 'edit' : method.includes('creat') ? 'create' : ''

/** "order" + "edit" as a sentence; words this panel does not know stay as they came. */
export function sentence(operation: string, method: string) {
  const thing = THINGS[operation]
  const action = actionOf(method)
  if (!thing || !action) return `${operation} ${method}`.trim()
  const [tm, ru] = DONE[action]
  const feminine = thing[2] ? { добавлен: 'добавлена', изменён: 'изменена', удалён: 'удалена' }[ru] : ru
  return L(`${thing[0]} ${tm}`, `${thing[1]} ${feminine}`)
}

const two = (n: number) => String(n).padStart(2, '0')
export const clock = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`
export function dayName(d: Date, now = new Date()) {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const ago = Math.round((start(now) - start(d)) / 86_400_000)
  return ago === 0 ? L('Şu gün', 'Сегодня') : ago === 1 ? L('Düýn', 'Вчера') : `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`
}
