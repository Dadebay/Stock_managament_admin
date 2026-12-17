import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import './styles.css'

createApp(App).use(router).mount('#app')

// A page's file failed to load (cut connection or a new release): reload, but never in a loop.
addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('reloadedAt'))
  if (Date.now() - last < 15_000) return
  sessionStorage.setItem('reloadedAt', String(Date.now()))
  location.reload()
})
