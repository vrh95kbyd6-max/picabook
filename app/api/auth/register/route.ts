import {
  normalizeEmail,
  setAccountPassword,
  signInWithIdentity,
  validEmail,
  validPassword,
} from '@/lib/accounts'
import { sql } from '@/lib/db'
import { assertSameOrigin, createSession, error, json, readJson, sessionCookie, wantsRemember } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const email = normalizeEmail(String(body.email ?? ''))
  const password = String(body.password ?? '')
  if (!validEmail(email)) return error('email', 400)
  if (!validPassword(password)) return error('password', 400)
  const existing = await sql('select handle from accounts where email = $1', [email])
  if (existing.length > 0) return error('taken', 409)
  const account = await signInWithIdentity({ email, name: email.split('@')[0] })
  await setAccountPassword(account.handle, password)
  const token = await createSession(account.handle)
  return json(account, 200, { 'set-cookie': sessionCookie(token, request, wantsRemember(body)) })
}
