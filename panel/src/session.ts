import { reactive } from 'vue'

export const session = reactive({
  token: localStorage.getItem('AccessToken') ?? '',
  isAdmin: localStorage.getItem('isAdmin') === 'true',
})

export function startSession(access: string, refresh: string) {
  localStorage.setItem('AccessToken', access)
  localStorage.setItem('RefreshToken', refresh)
  session.token = access
  setAdmin(false)
}

export function setAdmin(isAdmin: boolean) {
  localStorage.setItem('isAdmin', String(isAdmin))
  session.isAdmin = isAdmin
}

/** Clears this browser only; App.vue watches the token and shows the login page. */
export function endSession() {
  for (const key of ['AccessToken', 'RefreshToken', 'isAdmin']) localStorage.removeItem(key)
  session.token = ''
  session.isAdmin = false
}
