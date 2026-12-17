import { ref } from 'vue'

/** index.html sets the class before the first paint, so a dark page never flashes white. */
const root = document.documentElement
export const dark = ref(root.classList.contains('dark'))

export function toggleTheme() {
  dark.value = !dark.value
  root.classList.toggle('dark', dark.value)
  localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}
