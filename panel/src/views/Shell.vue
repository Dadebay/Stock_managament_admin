<script setup lang="ts">
import { ChartNoAxesColumn, History, LayoutGrid, LogOut, Moon, Package, ReceiptText, ShoppingCart, Sun, UserCog, Users, Wallet } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { logout } from '../auth'
import Logo from '../components/Logo.vue'
import { L, lang, t, toggleLang } from '../i18n'
import { session } from '../session'
import { dark, toggleTheme } from '../theme'

const route = useRoute()
const groups = computed(() => [
  { title: '', items: [{ to: '/', key: 'home', icon: ChartNoAxesColumn }] },
  {
    title: L('Söwda', 'Торговля'),
    items: [
      { to: '/sales', key: 'sales', icon: ReceiptText },
      { to: '/clients', key: 'clients', icon: Users },
      { to: '/expenses', key: 'expences', icon: Wallet },
    ],
  },
  {
    title: L('Ammar', 'Склад'),
    items: [
      { to: '/products', key: 'products', icon: Package },
      { to: '/purchases', key: 'purchases', icon: ShoppingCart },
      { to: '/definitions', key: 'category', icon: LayoutGrid },
    ],
  },
  ...(session.isAdmin
    ? [{ title: t('navAdmin'), items: [{ to: '/users', key: 'users', icon: UserCog }, { to: '/logs', key: 'logs', icon: History }] }]
    : []),
])
const isOn = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to))
const themeName = computed(() => (dark.value ? L('Ýagty tema', 'Светлая тема') : L('Garaňky tema', 'Тёмная тема')))
</script>

<template>
  <div class="shell">
    <aside :inert="route.matched.length > 2">
      <div class="brand"><i><Logo /></i><div class="long"><b>Kümüş</b><small>Stock Admin</small></div></div>
      <nav>
        <section v-for="group in groups" :key="group.items[0].to">
          <h2 v-if="group.title"><span class="long">{{ group.title }}</span></h2>
          <RouterLink v-for="item in group.items" :key="item.to" :to="item.to" :class="{ on: isOn(item.to) }" :title="t(item.key)">
            <component :is="item.icon" /><span class="long cut">{{ t(item.key) }}</span>
          </RouterLink>
        </section>
      </nav>
      <footer>
        <button type="button" class="lang" :aria-label="L('Dil: türkmen. Rus diline geç', 'Язык: русский. Переключить на туркменский')" @click="toggleLang">
          <span :class="{ now: lang === 'tm' }">TM</span><span :class="{ now: lang === 'ru' }">RU</span>
        </button>
        <button type="button" class="tool" :title="themeName" :aria-label="themeName" @click="toggleTheme"><Sun v-if="dark" /><Moon v-else /></button>
        <button type="button" class="tool leave" :title="t('log_out')" :aria-label="t('log_out')" @click="logout"><LogOut /></button>
      </footer>
    </aside>
    <main><RouterView /></main>
  </div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: 244px minmax(0, 1fr); height: 100%; }
aside { display: flex; flex-direction: column; min-height: 0; background: var(--surface); border-right: 1px solid var(--line); }
main { min-width: 0; min-height: 0; }
.brand { flex: none; height: 76px; display: flex; align-items: center; gap: 12px; padding: 0 20px; }
.brand i { flex: none; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 11px; background: var(--accent-fill); color: #fff; }
.brand svg { width: 25px; height: 25px; }
.brand b { display: block; font-size: 18px; line-height: 1.15; }
.brand small { color: var(--muted); font-size: 12px; }
nav { flex: 1; overflow-y: auto; padding: 4px 12px 12px; scrollbar-width: thin; }
h2 { padding: 18px 12px 6px; font-size: 12px; font-weight: 600; color: var(--muted); }
a { display: flex; align-items: center; gap: 12px; height: 42px; margin-bottom: 2px; padding: 0 12px; border-radius: 10px; color: var(--soft-ink); text-decoration: none; }
a svg { flex: none; width: 19px; height: 19px; color: var(--muted); }
a:hover { background: var(--soft); color: var(--ink); }
a.on { background: color-mix(in srgb, var(--accent) 12%, var(--surface)); color: var(--accent); font-weight: 600; }
a.on svg { color: inherit; }
footer { flex: none; display: flex; gap: 8px; padding: 12px; border-top: 1px solid var(--line); }
.lang { flex: 1; display: flex; height: 40px; padding: 3px; border-radius: 10px; background: var(--soft); font-size: 12.5px; font-weight: 600; color: var(--soft-ink); }
.lang span { flex: 1; display: grid; place-items: center; border-radius: 8px; }
.lang .now { background: var(--raised); color: var(--ink); box-shadow: 0 1px 3px rgb(15 23 42 / .14); }
.tool { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; color: var(--soft-ink); }
.tool svg { width: 19px; height: 19px; }
.tool:hover { background: var(--soft); }
.leave:hover { background: color-mix(in srgb, var(--red) 10%, var(--surface)); color: var(--red); }
@media (max-width: 1100px) {
  .shell { grid-template-columns: 72px minmax(0, 1fr); }
  .long { display: none; }
  .brand { justify-content: center; padding: 0; }
  h2 { height: 1px; padding: 0; margin: 10px 8px; background: var(--line); }
  a { justify-content: center; padding: 0; }
  footer { flex-direction: column; align-items: center; }
  .lang { flex: none; flex-direction: column; width: 40px; height: 64px; }
}
@media (max-width: 600px) {
  .shell { grid-template-columns: 56px minmax(0, 1fr); }
  nav, footer { padding-inline: 6px; }
}
</style>
