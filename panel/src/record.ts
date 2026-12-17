import { ref, shallowRef, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { request } from './api'
import { goBack } from './router'

/** The row a list just opened, so its detail page needs no second request. */
export const opened = shallowRef<any>(null)

/** The opened row, or the same record from the server after a page reload. */
export function useRecord<T extends { id: number }>(path: string, parse: (json: any) => T, list: string) {
  const id = Number(useRoute().params.id)
  const record = ref(opened.value?.id === id ? opened.value : null) as Ref<T | null>
  if (!record.value)
    request(`${path}${id}/`)
      .then((data) => (record.value = parse(data?.results ?? data)))
      .catch(() => goBack(list))
  return record
}
