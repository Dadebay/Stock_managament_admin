<script setup lang="ts">
import { KeyRound, Mail } from '@lucide/vue'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import picture from '../assets/login.jpg'
import { login } from '../auth'
import Field from '../components/Field.vue'
import Logo from '../components/Logo.vue'
import { t } from '../i18n'

const router = useRouter()
const username = ref('')
const password = ref('')
const missing = ref(false)
const busy = ref(false)

async function submit() {
  missing.value = !username.value.trim() || !password.value
  if (missing.value || busy.value) return
  busy.value = true
  const ok = await login(username.value.trim(), password.value)
  busy.value = false
  if (ok) router.replace('/')
  else password.value = ''
}
</script>

<template>
  <div class="login">
    <div class="picture" :style="{ backgroundImage: `linear-gradient(to top right, #0f172aaa, #1e3a8a66), url(${picture})` }">
      <div class="brand light"><i><Logo /></i>Kümüş</div>
    </div>
    <main>
      <form novalidate @submit.prevent="submit">
        <div class="brand"><i><Logo /></i>Kümüş</div>
        <h1>{{ t('login') }}</h1>
        <p>{{ t('loginSubtitle') }}</p>
        <Field v-model="username" :label="t('userName')" :icon="Mail" autocomplete="username" />
        <Field v-model="password" :label="t('userpassword')" :icon="KeyRound" type="password" autocomplete="current-password" />
        <div v-if="missing" class="missing" role="alert">{{ t('loginErrorFillBlanks') }}</div>
        <button type="submit" class="btn" :disabled="busy"><span v-if="busy" class="spin" /><template v-else>{{ t('login') }}</template></button>
      </form>
    </main>
  </div>
</template>

<style scoped>
.login { display: flex; min-height: 100%; background: var(--surface); }
.picture { flex: 5; padding: 38px; background-size: cover; background-position: center; }
main { flex: 4; display: grid; place-items: center; padding: 28px; }
form { display: grid; gap: 18px; width: 100%; max-width: 400px; padding: 28px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); box-shadow: 0 10px 24px rgb(15 23 42 / .08); }
.brand { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 700; }
.brand i { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 11px; background: color-mix(in srgb, var(--accent) 10%, var(--card)); color: var(--accent); }
.brand svg { width: 27px; height: 27px; }
.light { color: #fff; }
.light i { background: rgb(255 255 255 / .16); color: #fff; }
h1 { margin-top: 8px; font-size: 24px; font-weight: 700; }
p { margin: -12px 0 6px; font-size: 13px; color: var(--muted); }
.missing { padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--red) 8%, var(--card)); color: var(--red); font-size: 13px; }
.spin { width: 20px; height: 20px; }
@media (max-width: 900px) { .picture { display: none; } }
</style>
