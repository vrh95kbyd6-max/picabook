import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { sql } from './db'

const scrypt = promisify(scryptCallback)
const COOKIE = 'picabook_session'
const SESSION_MS = 30 * 24 * 60 * 60 * 1000

export type AccountRow = {
  handle: string
  name: string
  bio: string
  accent: string
}

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, {
    status,
    headers: {
      'cache-control': 'private, no-store',
      ...headers,
    },
  })
}

export function error(code: string, status: number) {
  return json({ error: code }, status)
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get('content-length') ?? '0')
  if (length > 8_000) return null
  try {
    const body = (await request.json()) as unknown
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null
    return body as Record<string, unknown>
  } catch {
    return null
  }
}

export function assertSameOrigin(request: Request): Response | null {
  const site = request.headers.get('sec-fetch-site')
  if (site === 'same-origin' || site === 'none') return null
  if (site) return error('forbidden', 403)
  const origin = request.headers.get('origin')
  if (!origin || origin === 'null') return error('forbidden', 403)
  return null
}

export function normalizeHandle(handle: string) {
  return handle.trim().toLowerCase()
}

export function validHandle(handle: string) {
  return /^[a-z0-9_]{3,16}$/.test(handle)
}

export async function hashPassword(password: string, salt: string) {
  const derived = (await scrypt(password, salt, 32)) as Buffer
  return derived.toString('hex')
}

export function passwordsMatch(left: string, right: string) {
  const a = Buffer.from(left, 'hex')
  const b = Buffer.from(right, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function cookieValue(request: Request) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === COOKIE) return decodeURIComponent(rest.join('='))
  }
  return ''
}

export async function currentAccount(request: Request): Promise<AccountRow | null> {
  const token = cookieValue(request)
  if (!token) return null
  const rows = await sql<AccountRow>(
    `select a.handle, a.name, a.bio, a.accent
     from sessions s
     join accounts a on a.handle = s.handle
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  )
  return rows[0] ?? null
}

export async function requireAccount(request: Request): Promise<AccountRow | Response> {
  const account = await currentAccount(request)
  if (!account) return error('auth', 401)
  return account
}

export async function createSession(handle: string) {
  const token = randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + SESSION_MS)
  await sql('insert into sessions (token_hash, handle, expires_at) values ($1, $2, $3)', [
    hashToken(token),
    handle,
    expires.toISOString(),
  ])
  return token
}

export async function clearSession(request: Request) {
  const token = cookieValue(request)
  if (token) await sql('delete from sessions where token_hash = $1', [hashToken(token)])
}

export function sessionCookie(token: string, request: Request) {
  const secure = new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https'
  const parts = [
    `${COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_MS / 1000)}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function expiredCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${randomBytes(4).toString('hex')}`
}

export async function addNotice(input: {
  toHandle: string
  fromHandle: string
  kind: 'like' | 'comment' | 'follow' | 'mention' | 'message'
  postId?: string
}) {
  if (!input.toHandle || input.toHandle === input.fromHandle) return
  await sql(
    `insert into notices (id, to_handle, from_handle, kind, post_id, created_at, read)
     values ($1, $2, $3, $4, $5, $6, false)`,
    [newId('n'), input.toHandle, input.fromHandle, input.kind, input.postId ?? null, Date.now()],
  )
}
