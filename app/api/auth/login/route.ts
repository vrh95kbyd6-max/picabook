import {
  assertSameOrigin,
  createSession,
  error,
  hashPassword,
  json,
  normalizeHandle,
  passwordsMatch,
  readJson,
  sessionCookie,
} from '@/lib/http'
import { sql } from '@/lib/db'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('login', 400)
  const handle = normalizeHandle(String(body.handle ?? ''))
  const password = String(body.password ?? '')
  const rows = await sql<{
    handle: string
    name: string
    bio: string
    accent: string
    salt: string
    password_hash: string
  }>('select handle, name, bio, accent, salt, password_hash from accounts where handle = $1', [handle])
  const account = rows[0]
  if (!account || password.length > 72) return error('login', 401)
  const passwordHash = await hashPassword(password, account.salt)
  if (!passwordsMatch(passwordHash, account.password_hash)) return error('login', 401)
  const token = await createSession(account.handle)
  return json(
    { handle: account.handle, name: account.name, bio: account.bio, accent: account.accent },
    200,
    { 'set-cookie': sessionCookie(token, request) },
  )
}
