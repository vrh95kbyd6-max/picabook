import { randomUUID } from 'node:crypto'
import {
  assertSameOrigin,
  createSession,
  error,
  hashPassword,
  json,
  normalizeHandle,
  readJson,
  sessionCookie,
  validHandle,
} from '@/lib/http'
import { sql } from '@/lib/db'

const ACCENTS = ['#ff8a6a', '#7ee0c6', '#f0c36a', '#9bb7ff', '#f5a3c7', '#c3b1ff']

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const handle = normalizeHandle(String(body.handle ?? ''))
  const name = String(body.name ?? '').trim()
  const password = String(body.password ?? '')
  if (!validHandle(handle)) return error('handle', 400)
  if (name.length < 1 || name.length > 24) return error('name', 400)
  if (password.length < 6 || password.length > 72) return error('password', 400)

  const existing = await sql('select handle from accounts where handle = $1', [handle])
  if (existing.length > 0) return error('taken', 409)

  const salt = randomUUID()
  const passwordHash = await hashPassword(password, salt)
  const accent = ACCENTS[handle.length % ACCENTS.length]
  try {
    await sql(
      'insert into accounts (handle, name, bio, accent, salt, password_hash) values ($1, $2, $3, $4, $5, $6)',
      [handle, name, '', accent, salt, passwordHash],
    )
  } catch {
    return error('taken', 409)
  }
  const token = await createSession(handle)
  return json(
    { handle, name, bio: '', accent },
    200,
    { 'set-cookie': sessionCookie(token, request) },
  )
}
