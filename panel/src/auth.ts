import { clearCache, ORIGIN, post, request } from './api'
import { L } from './i18n'
import { endSession, session, setAdmin, startSession } from './session'
import { toast } from './ui'

export async function login(username: string, password: string): Promise<boolean> {
  clearCache()
  let tokens: any
  try {
    tokens = await post('login/', { username, password }, { auth: false, quiet: true })
  } catch (error: any) {
    toast(
      [400, 401].includes(error.status)
        ? L('Ulanyjy ady ýa-da parol ýalňyş', 'Неверное имя пользователя или пароль')
        : error.message,
      'error',
    )
    return false
  }
  if (!tokens?.access) {
    toast(L('Serweriň jogaby nädogry', 'Неверный ответ сервера'), 'error')
    return false
  }
  startSession(tokens.access, tokens.refresh ?? '')
  try {
    const data = await request('users/', { fresh: true, quiet: true })
    const users: any[] = Array.isArray(data) ? data : (data?.results ?? [])
    setAdmin(users.some((u) => u.username === username && u.is_superuser === true))
  } catch {
    // Staff without access to the user list simply stay non-admin.
  }
  return Boolean(session.token)
}

export function logout() {
  const token = session.token
  endSession()
  clearCache()
  // Best effort: leaving must never wait for the server.
  fetch(`${ORIGIN}/api/logout/`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  }).catch(() => {})
}
