<script setup lang="ts">
import { MapPin, NotebookText, Plus, SquarePen, Tag } from '@lucide/vue'
import { reactive, ref } from 'vue'
import { del, post, put, request } from '../api'
import Field from '../components/Field.vue'
import ListState from '../components/ListState.vue'
import Modal from '../components/Modal.vue'
import RowActions from '../components/RowActions.vue'
import { L, t } from '../i18n'
import { DEFINITIONS, parseNamed, type Definition, type Named } from '../models'
import { session } from '../session'
import { confirmDelete, toast } from '../ui'

const lists = reactive(DEFINITIONS.map(() => ({ items: [] as Named[], loading: true, failed: false })))
const tried = ref(false)
const form = ref<{ index: number; id: number; name: string; notes: string; address: string } | null>(null)
const saving = ref(false)

async function load(index: number) {
  const list = lists[index]
  list.failed = false
  try {
    const data = await request(DEFINITIONS[index].path)
    list.items = (Array.isArray(data) ? data : (data?.results ?? [])).map(parseNamed)
  } catch {
    list.failed = true
  }
  list.loading = false
}
DEFINITIONS.forEach((_, i) => load(i))

function edit(index: number, item?: Named) {
  tried.value = false
  form.value = { index, id: item?.id ?? 0, name: item?.name ?? '', notes: item?.notes ?? '', address: item?.address ?? '' }
}

async function save() {
  if (!form.value || saving.value) return
  const { index, id, name, notes, address } = form.value
  tried.value = true
  if (!name.trim()) return
  const definition: Definition = DEFINITIONS[index]
  const body = { name: name.trim(), notes, ...(definition.key === 'location' ? { address } : {}) }
  saving.value = true
  try {
    await (id ? put(`${definition.path}${id}/`, body) : post(definition.path, body))
    toast(t(id ? 'changesUpdated' : 'added'))
    form.value = null
    load(index)
  } catch {
    // Shown by api.ts.
  }
  saving.value = false
}

async function remove(index: number, item: Named) {
  if (!(await confirmDelete(L(`«${item.name}» pozulsynmy?`, `Удалить «${item.name}»?`), L('Harytlar galýar, diňe bu bellik olardan aýrylýar.', 'Товары останутся, у них только исчезнет эта пометка.')))) return
  try {
    await del(`${DEFINITIONS[index].path}${item.id}/`)
    toast(t('deleted'))
    load(index)
  } catch {
    // Shown by api.ts.
  }
}
</script>

<template>
  <div class="page">
    <div class="bar"><h1>{{ t('category') }}</h1></div>
    <div class="scroll">
      <div class="lists">
        <section v-for="(d, index) in DEFINITIONS" :key="d.key">
          <header>
            <h2>{{ t(d.title) }}<small>{{ lists[index].items.length }}</small></h2>
            <button v-if="session.isAdmin" type="button" class="chip" :aria-label="`${t(d.title)}: ${t('add')}`" @click="edit(index)"><Plus />{{ t('add') }}</button>
          </header>
          <ListState v-if="lists[index].loading || lists[index].failed || !lists[index].items.length" :loading="lists[index].loading" :failed="lists[index].failed" @retry="load(index)" />
          <ul v-else>
            <li v-for="item in lists[index].items" :key="item.id">
              <div>
                <b>{{ item.name }}<span v-if="item.quantity" class="pill">{{ item.quantity }}</span></b>
                <p v-if="item.notes || item.address">{{ [item.address, item.notes].filter(Boolean).join(' · ') }}</p>
              </div>
              <RowActions v-if="session.isAdmin" @edit="edit(index, item)" @remove="remove(index, item)" />
            </li>
          </ul>
        </section>
      </div>
    </div>

    <Modal v-if="form" :title="`${DEFINITIONS[form.index].one()}: ${form.id ? L('üýtget', 'изменить') : L('goş', 'добавить')}`" :subtitle="L('Maglumatlary dolduryň.', 'Заполните данные.')" :icon="form.id ? SquarePen : Plus" :width="480" @close="form = null">
      <form novalidate @submit.prevent="save">
        <div class="stack">
          <Field v-model="form.name" :label="t('name')" :icon="Tag" :error="tried && !form.name.trim() ? L('Adyny ýazyň', 'Введите название') : ''" />
          <Field v-if="DEFINITIONS[form.index].key === 'location'" v-model="form.address" :label="t('address')" :icon="MapPin" />
          <Field v-model="form.notes" :label="t('note')" :icon="NotebookText" :rows="3" />
        </div>
        <div class="form-end">
          <button type="button" class="btn plain" @click="form = null">{{ t('cancel') }}</button>
          <button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : form.id ? 'save' : 'add') }}</button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<style scoped>
.scroll { padding: 20px; background: var(--surface); }
.lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 16px; align-items: start; max-width: 1160px; margin: 0 auto; }
section { border: 1px solid var(--line); border-radius: 14px; background: var(--card); overflow: hidden; }
header { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px 12px 18px; border-bottom: 1px solid var(--line); }
h2 { font-size: 15.5px; font-weight: 700; }
h2 small { margin-left: 8px; font-size: 13px; font-weight: 600; color: var(--muted); }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 14px 8px 18px; }
li + li { border-top: 1px solid var(--line); }
li > div:first-child { flex: 1; min-width: 0; overflow-wrap: anywhere; }
li b { font-weight: 600; }
li .pill { margin-left: 8px; }
li p { margin-top: 2px; font-size: 12.5px; color: var(--muted); }
.state { min-height: 130px; font-size: 15px; }
@media (max-width: 900px) { .scroll { padding: 12px; } }
</style>
