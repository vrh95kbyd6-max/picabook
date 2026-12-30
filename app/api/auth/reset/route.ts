import {
  consumeEmailCode,
  normalizeEmail,
  setAccountPassword,
  validEmail,
  validPassword,
} from '@/lib/accounts'
import { sql } from '@/lib/db'
import { assertSameOrigin, createSession, error, json, readJson, sessionCookie } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const email = normalizeEmail(String(body.email ?? ''))
  const code = String(body.code ?? '')
  const password = String(body.password ?? '')
  if (!validEmail(email) || !/^\d{6}$/.test(code)) return error('code', 400)
  if (!validPassword(password)) return error('password', 400)
  if (!(await consumeEmailCode(email, code))) return error('code', 401)
  const rows = await sql<{ handle: string; name: string; bio: string; accent: string }>(
    'select handle, name, bio, accent from accounts where email = $1',
    [email],
  )
  const account = rows[0]
  if (!account) return error('login', 401)
  await setAccountPassword(account.handle, password)
  await sql('delete from sessions where handle = $1', [account.handle])
  const token = await createSession(account.handle)
  return json(account, 200, { 'set-cookie': sessionCookie(token, request, true) })
}
