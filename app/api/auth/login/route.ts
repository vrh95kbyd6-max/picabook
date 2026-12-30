import { hashPassword, normalizeEmail, passwordsMatch, validEmail } from '@/lib/accounts'
import { sql } from '@/lib/db'
import { assertSameOrigin, createSession, error, json, readJson, sessionCookie, wantsRemember } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('login', 400)
  const email = normalizeEmail(String(body.email ?? ''))
  const password = String(body.password ?? '')
  if (!validEmail(email) || password.length > 72) return error('login', 401)
  const rows = await sql<{
    handle: string
    name: string
    bio: string
    accent: string
    salt: string
    password_hash: string
  }>('select handle, name, bio, accent, salt, password_hash from accounts where email = $1', [email])
  const account = rows[0]
  if (!account?.password_hash || !account.salt) return error('login', 401)
  const passwordHash = await hashPassword(password, account.salt)
  if (!passwordsMatch(passwordHash, account.password_hash)) return error('login', 401)
  const token = await createSession(account.handle)
  return json(
    { handle: account.handle, name: account.name, bio: account.bio, accent: account.accent },
    200,
    { 'set-cookie': sessionCookie(token, request, wantsRemember(body)) },
  )
}
