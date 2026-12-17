import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { getAll, getPage, PAGE_SIZE } from './api'
import { yearOf, yearsOf } from './models'

export type SortValue = string | number
const asNumber = (v: SortValue) =>
  typeof v === 'number' ? v : /^\s*-?\d+([.,]\d+)?\s*$/.test(v) ? Number(v.replace(',', '.')) : null

export function compare(a: SortValue, b: SortValue) {
  const x = asNumber(a)
  const y = asNumber(b)
  if (x !== null && y !== null) return x - y
  return String(a).toLowerCase().localeCompare(String(b).toLowerCase())
}

/** Every typed word has to appear somewhere in the name or the prices. */
export function matches(text: string, search: string) {
  const haystack = text.toLowerCase()
  return search.toLowerCase().split(/\s+/).every((word) => haystack.includes(word))
}

export interface Sort {
  key: string
  asc: boolean
}

/** Click-to-sort state for a table. An empty key keeps the server's order. */
export function useSort<T>(value: (item: T, key: string) => SortValue, start: Sort, firstAsc = (_: string) => true) {
  const sort = reactive({ ...start })
  return {
    sort,
    toggle(key: string) {
      sort.asc = sort.key === key ? !sort.asc : firstAsc(key)
      sort.key = key
    },
    apply(list: T[]) {
      if (!sort.key) return list
      const sign = sort.asc ? 1 : -1
      return [...list].sort((a, b) => sign * compare(value(a, sort.key), value(b, sort.key)))
    },
  }
}

/** One server-paged table, for lists too long to load whole. */
export function usePaged<T>(path: string, parse: (json: any) => T) {
  const items = shallowRef<T[]>([])
  const state = reactive({ page: 1, pages: 1, count: 0, loading: false, failed: false })
  let latest = 0

  async function load(page = state.page) {
    const ticket = ++latest
    state.loading = true
    try {
      const result = await getPage(path, parse, { page })
      // A slower, older answer must not replace a newer one.
      if (ticket !== latest) return
      items.value = result.items
      Object.assign(state, { page, pages: result.pages, count: result.count, failed: false })
    } catch {
      if (ticket === latest) state.failed = true
    } finally {
      if (ticket === latest) state.loading = false
    }
  }
  load(1)
  return { items, state, load }
}

interface TableOptions<T> {
  value: (item: T, key: string) => SortValue
  /** What the search box looks through. */
  text: (item: T) => string
  start: Sort
  firstAsc?: (key: string) => boolean
  date?: (item: T) => string
  filter?: Ref<(item: T) => boolean>
  /** Shows the server's first page while the whole list is still on its way. */
  quick?: boolean
}

/**
 * One table held whole in the browser, so search, sorting, years and totals cover every record and not only the page shown.
 * shortcut: the whole list is downloaded (about 1 MB for 1200 orders), filter on the server once a list passes 10 000 rows.
 */
export function useTable<T>(path: string, parse: (json: any) => T, o: TableOptions<T>) {
  const items = shallowRef<T[]>([])
  const count = ref(0)
  const state = reactive({ whole: false, loading: true, failed: false })
  const search = ref('')
  const year = ref('')
  const wanted = ref(1)
  const { sort, toggle, apply } = useSort(o.value, o.start, o.firstAsc)
  let latest = 0

  async function load() {
    const ticket = ++latest
    state.loading = true
    if (!state.whole) state.failed = false
    if (o.quick && !state.whole)
      getPage(path, parse, { quiet: true }).then((page) => {
        if (state.whole || ticket !== latest) return
        items.value = page.items
        count.value = page.count
      }, () => {})
    try {
      const all = await getAll(path, parse)
      if (ticket !== latest) return
      items.value = all
      state.whole = true
    } catch {
      // A failed refresh keeps the list that is already there.
      if (ticket === latest) state.failed = !state.whole
    }
    if (ticket === latest) state.loading = false
  }
  load()

  const found = computed(() => {
    const query = search.value.trim()
    return items.value.filter((item) => (!o.filter || o.filter.value(item)) && (!query || matches(o.text(item), query)))
  })
  const years = computed(() => (o.date && state.whole ? yearsOf(items.value.map(o.date)) : []))
  const ofYear = (y: string) => (y && o.date ? found.value.filter((item) => yearOf(o.date!(item)) === y) : found.value)
  const list = computed(() => apply(ofYear(years.value.includes(year.value) ? year.value : '')))
  const total = computed(() => (state.whole ? list.value.length : count.value))
  const pages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
  const page = computed({ get: () => Math.min(wanted.value, pages.value), set: (p) => (wanted.value = p) })
  watch([search, year, () => sort.key, () => sort.asc, () => o.filter?.value], () => (wanted.value = 1))
  const offset = computed(() => (page.value - 1) * PAGE_SIZE)
  const rows = computed(() => list.value.slice(offset.value, offset.value + PAGE_SIZE))
  /** Row number: newest gets the highest, unless the table is sorted upwards. */
  const numberOf = (index: number) => (sort.key && sort.asc ? offset.value + index + 1 : total.value - offset.value - index)
  return { items, state, search, year, years, ofYear, list, total, rows, page, pages, sort, toggle, numberOf, load }
}

/** Runs when a detail or create page opened above this list closes. */
export function onChildClosed(listRoute: string, reload: () => void) {
  const route = useRoute()
  watch(
    () => route.name,
    (now, before) => {
      if (now === listRoute && before && String(before).startsWith(listRoute)) reload()
    },
  )
}

/** Draws long in-memory lists in steps of 100 as the end scrolls into view. */
export function useChunks<T>(list: Ref<T[]>, end: Readonly<Ref<HTMLElement | null>>) {
  const limit = ref(100)
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting) && limit.value < list.value.length) limit.value += 100
  })
  watch(end, (now, before) => {
    if (before) observer.unobserve(before)
    if (now) observer.observe(now)
  })
  // Re-observing makes the browser report again when the end is still visible.
  watch(limit, () => {
    if (end.value) {
      observer.unobserve(end.value)
      observer.observe(end.value)
    }
  }, { flush: 'post' })
  watch(list, () => (limit.value = 100))
  onBeforeUnmount(() => observer.disconnect())
  return computed(() => list.value.slice(0, limit.value))
}
