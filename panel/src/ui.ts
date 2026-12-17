import { reactive, shallowRef } from 'vue'

export type ToastKind = 'ok' | 'warn' | 'error'
export const toasts = reactive<{ id: number; text: string; kind: ToastKind }[]>([])
let nextId = 1

export function toast(text: string, kind: ToastKind = 'ok') {
  if (toasts.some((t) => t.text === text)) return
  const id = nextId++
  toasts.push({ id, text, kind })
  setTimeout(() => toasts.splice(toasts.findIndex((t) => t.id === id), 1), kind === 'ok' ? 2200 : 4500)
}

export const confirmation = shallowRef<{ title: string; message: string; resolve: (ok: boolean) => void } | null>(null)

export const confirmDelete = (title: string, message: string) =>
  new Promise<boolean>((resolve) => {
    confirmation.value = {
      title,
      message,
      resolve: (ok) => {
        confirmation.value = null
        resolve(ok)
      },
    }
  })
