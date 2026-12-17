import { L } from './i18n'
import { endSession, session } from './session'
import { toast } from './ui'

export const ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://216.250.11.255:9000').replace(/\/$/, '')
const BASE = `${ORIGIN}/api/`
const CACHE_MS = 5 * 60_000
const TIMEOUT_MS = 30_000

const cache = new Map<string, { at: number; data: any }>()
let cacheVersion = 0
export const clearCache = () => {
  cache.clear()
  cacheVersion++
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  auth?: boolean
  fresh?: boolean
  /** Failure stays silent; the caller shows its own message. */
  quiet?: boolean
}

/** Turns Django's error shapes into one line; never shows an HTML error page. */
export function serverMessage(text: string): string {
  try {
    const data = JSON.parse(text)
    const flat = (v: unknown): string =>
      Array.isArray(v)
        ? v.map(flat).join(', ')
        : v && typeof v === 'object'
          ? Object.entries(v)
              .map(([k, x]) => (k === 'message' || k === 'detail' ? flat(x) : `${k}: ${flat(x)}`))
              .join(', ')
          : String(v ?? '')
    return flat(data?.message ?? data?.detail ?? data).slice(0, 300)
  } catch {
    return ''
  }
}

function describe(status: number, detail: string) {
  const head: Record<number, string> = {
    400: L('Maglumat ýalňyş', 'Неверные данные'),
    401: L('Täzeden ulgama giriň', 'Войдите в систему снова'),
    403: L('Rugsat ýok', 'Нет доступа'),
    404: L('Tapylmady', 'Не найдено'),
    413: L('Surat gaty uly (server kabul etmeýär)', 'Изображение слишком большое'),
    429: L('Gaty köp synanyşyk, biraz garaşyň', 'Слишком много запросов, подождите'),
  }
  const title = head[status] ?? L(`Serwer ýalňyşlygy (${status})`, `Ошибка сервера (${status})`)
  return detail ? `${title}: ${detail}` : title
}

async function send(path: string, { method = 'GET', body, auth = true }: Options): Promise<{ status: number; text: string }> {
  const headers: Record<string, string> = {}
  if (auth && session.token) headers.Authorization = `Bearer ${session.token}`
  const form = body instanceof FormData
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json; charset=UTF-8'
  // Reads are repeated because this server's network path sometimes cuts a response short.
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(BASE + path, {
        method,
        headers,
        body: body === undefined ? undefined : form ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(form ? 120_000 : TIMEOUT_MS),
      })
      return { status: response.status, text: await response.text() }
    } catch (error) {
      const timedOut = (error as Error).name === 'TimeoutError'
      if (method === 'GET' && !timedOut && attempt < 3) continue
      throw new ApiError(
        0,
        timedOut
          ? L('Serwer jogap bermedi', 'Сервер не ответил')
          : L('Aragatnaşyk ýok', 'Нет соединения'),
      )
    }
  }
}

export async function request<T = any>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const token = session.token
  const key = `${token}|${path}`
  if (method === 'GET' && !options.fresh) {
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.data
  }
  const version = cacheVersion
  try {
    if (options.auth !== false && !token) throw new ApiError(401, describe(401, ''))
    const { status, text } = await send(path, options)
    if (status < 200 || status > 299) throw new ApiError(status, describe(status, serverMessage(text)))
    if (method !== 'GET') clearCache()
    let data: any = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        // A write that succeeded stays a success even if its reply is unreadable.
        if (method === 'GET') throw new ApiError(status, L('Serweriň jogaby nädogry', 'Неверный ответ сервера'))
      }
    }
    // A write that finished meanwhile makes this answer stale.
    if (method === 'GET' && version === cacheVersion) cache.set(key, { at: Date.now(), data })
    return data
  } catch (error) {
    const failure = error as ApiError
    if (failure.status === 401 && options.auth !== false && session.token === token) endSession()
    if (!options.quiet) toast(failure.message, failure.status === 409 ? 'warn' : 'error')
    throw failure
  }
}

export const post = (path: string, body: unknown, o: Options = {}) => request(path, { ...o, method: 'POST', body })
export const put = (path: string, body: unknown, o: Options = {}) => request(path, { ...o, method: 'PUT', body })
export const del = (path: string, o: Options = {}) => request(path, { ...o, method: 'DELETE' })

export const PAGE_SIZE = 30
export interface Page<T> {
  items: T[]
  count: number
  pages: number
  raw: any
}

export async function getPage<T>(
  path: string,
  parse: (json: any) => T,
  query: { page?: number; size?: number; quiet?: boolean } = {},
): Promise<Page<T>> {
  const { page = 1, size = PAGE_SIZE, quiet } = query
  const params = new URLSearchParams({ page: String(page), page_size: String(size) })
  const raw = await request(`${path}?${params}`, { quiet })
  const rows: any[] = Array.isArray(raw) ? raw : (raw?.results ?? raw?.data ?? [])
  const paged = Array.isArray(raw?.results)
  const count = paged ? Number(raw.count ?? rows.length) : rows.length
  return { items: rows.map(parse), count, pages: paged ? Math.max(1, Math.ceil(count / size)) : 1, raw }
}

/** Every record of a paged endpoint. */
export async function getAll<T>(path: string, parse: (json: any) => T): Promise<T[]> {
  const size = 1000
  const all: T[] = []
  for (let page = 1; ; page++) {
    const result = await getPage(path, parse, { page, size })
    all.push(...result.items)
    // Counting rows, not pages: the server may cap page_size below what we ask.
    if (all.length >= result.count || !result.items.length) return all
  }
}

export const imageUrl = (img: string) => (!img ? '' : /^https?:\/\//.test(img) ? img : ORIGIN + (img.startsWith('/') ? '' : '/') + img)
