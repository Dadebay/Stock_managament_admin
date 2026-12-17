import { ref } from 'vue'
import dictionary from './translations.json'

type Lang = 'tm' | 'ru'
export const lang = ref<Lang>(localStorage.getItem('langCode') === 'ru' ? 'ru' : 'tm')

export function toggleLang() {
  lang.value = lang.value === 'tm' ? 'ru' : 'tm'
  localStorage.setItem('langCode', lang.value)
}

const words: Record<string, [tm: string, ru: string]> = dictionary as any
export const t = (key: string) => words[key]?.[lang.value === 'ru' ? 1 : 0] ?? key
/** One-off text that has no shared key. */
export const L = (tm: string, ru: string) => (lang.value === 'ru' ? ru : tm)
