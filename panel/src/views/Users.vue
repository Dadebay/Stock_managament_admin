<script setup lang="ts">
import { Download, KeyRound, Plus, ShieldCheck, SquarePen, Trash2, User, UserPlus } from '@lucide/vue'
import { computed, reactive, ref, shallowRef } from 'vue'
import { del, post, put, request } from '../api'
import Field from '../components/Field.vue'
import ListState from '../components/ListState.vue'
import Modal from '../components/Modal.vue'
import SearchBox from '../components/SearchBox.vue'
import { L, t } from '../i18n'
import { compare } from '../list'
import { num, orDash, text } from '../models'
import { confirmDelete, toast } from '../ui'

interface Account { id: number; name: string; admin: boolean }
const items = shallowRef<Account[]>([])
const loading = ref(true)
const failed = ref(false)
const search = ref('')

async function load() {
  failed.value = false
  try {
    const data = await request('users/')
    items.value = (Array.isArray(data) ? data : (data?.results ?? [])).map((j: any) => ({ id: num(j.id), name: text(j.username), admin: j.is_superuser === true })).sort((a: Account, b: Account) => Number(b.admin) - Number(a.admin) || compare(a.name, b.name))
  } catch {
    failed.value = true
  }
  loading.value = false
}
load()
const rows = computed(() => items.value.filter((u) => u.name.toLowerCase().includes(search.value.trim().toLowerCase())))

const editing = shallowRef<{ id: number } | null>(null)
const form = reactive({ name: '', password: '', admin: false })
const tried = ref(false)
const saving = ref(false)
const roles = computed(() => [
  { admin: false, icon: User, name: L('Işgär', 'Сотрудник'), about: L('Dolandyryş bölümi ýapyk', 'Без раздела управления') },
  { admin: true, icon: ShieldCheck, name: 'Admin', about: t('superUserSubtitle') },
])
function edit(u?: Account) {
  Object.assign(form, { name: u?.name ?? '', password: '', admin: u?.admin ?? false })
  tried.value = false
  editing.value = { id: u?.id ?? 0 }
}
async function save() {
  if (saving.value) return
  const { id } = editing.value!
  tried.value = true
  if (!form.name.trim() || (!id && !form.password)) return
  saving.value = true
  // The server never returns passwords: an empty field on edit keeps the old one.
  const body = { username: form.name.trim(), is_superuser: form.admin, ...(form.password && { password: form.password }) }
  try {
    await (id ? put(`users/${id}/`, body) : post('register/', body))
    toast(id ? t('changesUpdated') : L('Ulanyjy goşuldy', 'Пользователь добавлен'))
    editing.value = null
    load()
  } catch {
    // Shown by api.ts.
  }
  saving.value = false
}
async function remove(u: Account) {
  if (!(await confirmDelete(
    L(`«${u.name}» pozulsynmy?`, `Удалить «${u.name}»?`),
    L('Bu ulanyjy ulgama girip bilmez. Onuň log ýazgylary saklanýar.', 'Пользователь больше не сможет войти. Его записи в логах сохранятся.'),
  ))) return
  try {
    await del(`users/${u.id}/`)
    toast(L('Ulanyjy pozuldy', 'Пользователь удалён'))
    load()
  } catch {
    // Shown by api.ts.
  }
}
async function exportAll() {
  const { downloadXlsx, stamp } = await import('../xlsx')
  // Passwords never leave the panel.
  downloadXlsx(`${stamp()}_users.xlsx`, [{ name: 'Clients', rows: [['Username', 'Admin'], ...items.value.map((u) => [u.name, String(u.admin)])] }])
}
</script>

<template>
  <div class="page">
    <div class="bar">
      <h1>{{ t('users') }}</h1>
      <SearchBox v-model="search" />
      <button type="button" class="square" aria-label="Export Excel" title="Export Excel" @click="exportAll"><Download /></button>
      <button type="button" class="btn" :aria-label="L('Ulanyjy goş', 'Добавить пользователя')" @click="edit()"><Plus /><span>{{ L('Ulanyjy goş', 'Добавить пользователя') }}</span></button>
    </div>
    <div class="scroll">
      <ListState v-if="loading || failed || !rows.length" :loading="loading" :failed="failed" :search="search" @retry="load" />
      <ul v-else>
        <li v-for="u in rows" :key="u.id">
          <i class="avatar" :class="{ boss: u.admin }">{{ u.name.slice(0, 1) || '?' }}</i>
          <div class="who"><b class="cut" :title="u.name">{{ orDash(u.name) }}</b><span>{{ u.admin ? 'Admin' : L('Işgär', 'Сотрудник') }}</span></div>
          <button type="button" class="act" :aria-label="`${L('Üýtget', 'Изменить')}: ${u.name}`" :title="L('Üýtget', 'Изменить')" @click="edit(u)"><SquarePen /></button>
          <button type="button" class="act danger" :aria-label="`${L('Poz', 'Удалить')}: ${u.name}`" :title="L('Poz', 'Удалить')" @click="remove(u)"><Trash2 /></button>
        </li>
      </ul>
    </div>

    <Modal
      v-if="editing" :title="editing.id ? L('Ulanyjyny üýtget', 'Изменить пользователя') : L('Ulanyjy goş', 'Добавить пользователя')"
      :subtitle="t(editing.id ? 'editClientSubtitle' : 'addClientSubtitle')" :icon="editing.id ? SquarePen : UserPlus" :width="480" @close="editing = null"
    >
      <form novalidate @submit.prevent="save">
        <div class="stack">
          <Field v-model="form.name" :label="t('userName')" :icon="User" :error="tried && !form.name.trim() ? L('Ulanyjy adyny ýazyň', 'Введите имя пользователя') : ''" />
          <div>
            <Field v-model="form.password" :label="editing.id ? L('Täze parol', 'Новый пароль') : t('password')" :icon="KeyRound" type="password" autocomplete="new-password" :error="tried && !editing.id && !form.password ? L('Parol ýazyň', 'Введите пароль') : ''" />
            <p v-if="editing.id" class="hint">{{ L('Boş goýsaňyz, köne parol galýar.', 'Оставьте пустым, чтобы не менять пароль.') }}</p>
          </div>
          <fieldset>
            <legend>{{ L('Rugsady', 'Доступ') }}</legend>
            <label v-for="r in roles" :key="r.name" :class="{ on: form.admin === r.admin }">
              <input v-model="form.admin" type="radio" name="role" :value="r.admin" />
              <component :is="r.icon" /><b>{{ r.name }}</b><small>{{ r.about }}</small>
            </label>
          </fieldset>
        </div>
        <div class="form-end">
          <button type="button" class="btn plain" @click="editing = null">{{ t('cancel') }}</button>
          <button type="submit" class="btn" :disabled="saving">{{ saving ? L('Ýatda saklanýar...', 'Сохраняется...') : editing.id ? L('Ýatda sakla', 'Сохранить') : t('add') }}</button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<style scoped>
.scroll { padding: 20px; background: var(--surface); }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 12px; max-width: 1160px; margin: 0 auto; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 8px; padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); }
.who { flex: 1; display: grid; gap: 2px; min-width: 0; margin-left: 6px; }
.who b { font-size: 15px; font-weight: 600; }
.who span { font-size: 12.5px; color: var(--muted); }
.hint { margin: 6px 12px 0; font-size: 12px; color: var(--muted); }
fieldset { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; min-width: 0; margin: 0; padding: 0; border: 0; }
legend { margin-bottom: 8px; padding: 0; font-size: 12.5px; font-weight: 600; color: var(--muted); }
label { position: relative; display: grid; grid-template-columns: 20px 1fr; align-items: center; gap: 4px 10px; padding: 13px 14px; border: 1px solid var(--field); border-radius: 10px; cursor: pointer; }
label.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); background: color-mix(in srgb, var(--accent) 6%, var(--card)); }
label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 3px; }
label input { position: absolute; opacity: 0; }
label svg { width: 19px; height: 19px; color: var(--muted); }
label.on svg { color: var(--accent); }
label b { font-weight: 600; }
label small { grid-column: 1 / -1; font-size: 12px; color: var(--muted); }
</style>
