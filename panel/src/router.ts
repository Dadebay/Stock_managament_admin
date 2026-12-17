import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { session } from './session'
import { confirmation } from './ui'

const ProductDetail = () => import('./views/ProductDetail.vue')
const ProductAdd = () => import('./views/ProductAdd.vue')
const picker = (parent: string, mode: string): RouteRecordRaw => ({
  path: 'products',
  name: `${parent}-products`,
  component: () => import('./views/ProductPicker.vue'),
  props: { mode },
  children: [
    { path: 'new', name: `${parent}-products-add`, component: ProductAdd },
    { path: ':id', name: `${parent}-products-detail`, component: ProductDetail },
  ],
})

// Detail pages are children so the list below keeps its page, search and scroll.
// Child names start with the parent's name; onChildClosed relies on it.
// Hash URLs need no rewrite rule on the server.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', component: () => import('./views/Login.vue') },
    {
      path: '/',
      component: () => import('./views/Shell.vue'),
      children: [
        { path: '', name: 'home', component: () => import('./views/Home.vue') },
        {
          path: 'sales', name: 'sales', component: () => import('./views/Orders.vue'),
          children: [
            { path: 'new', name: 'sales-new', meta: { admin: true }, component: () => import('./views/OrderCreate.vue'), children: [picker('sales-new', 'order')] },
            { path: ':id', name: 'sales-detail', meta: { admin: true }, component: () => import('./views/OrderDetail.vue') },
          ],
        },
        {
          path: 'products', name: 'products', component: () => import('./views/Products.vue'),
          children: [
            { path: 'new', name: 'products-add', meta: { admin: true }, component: ProductAdd },
            { path: ':id', name: 'products-detail', component: ProductDetail },
          ],
        },
        {
          path: 'purchases', name: 'purchases', component: () => import('./views/Purchases.vue'),
          children: [
            { path: 'new', name: 'purchases-new', meta: { admin: true }, component: () => import('./views/PurchaseCreate.vue'), children: [picker('purchases-new', 'purchase')] },
            { path: ':id', name: 'purchases-detail', component: () => import('./views/PurchaseDetail.vue') },
          ],
        },
        { path: 'definitions', name: 'definitions', component: () => import('./views/Definitions.vue') },
        { path: 'expenses', name: 'expenses', component: () => import('./views/Expenses.vue') },
        { path: 'clients', name: 'clients', component: () => import('./views/Clients.vue') },
        { path: 'users', name: 'users', meta: { admin: true }, component: () => import('./views/Users.vue') },
        { path: 'logs', name: 'logs', meta: { admin: true }, component: () => import('./views/Logs.vue') },
      ],
    },
    { path: '/:rest(.*)', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (!session.token && to.path !== '/login') return '/login'
  if (session.token && to.path === '/login') return '/'
  // Hides pages only; the server has to enforce the permission.
  if (to.matched.some((r) => r.meta.admin) && !session.isAdmin) return '/'
})

// A question left open must not act on a page the user already left.
router.afterEach(() => confirmation.value?.resolve(false))

/** Back to where the user came from, or to the list when the page was opened directly. */
export const goBack = (fallback: string) => (history.state?.back ? router.back() : router.replace(fallback))
