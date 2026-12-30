import { consumeEmailCode, normalizeEmail, signInWithIdentity, validEmail } from '@/lib/accounts'
import { assertSameOrigin, createSession, error, json, readJson, sessionCookie, wantsRemember } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const email = normalizeEmail(String(body.email ?? ''))
  const code = String(body.code ?? '')
  if (!validEmail(email) || !/^\d{6}$/.test(code)) return error('code', 400)
  if (!(await consumeEmailCode(email, code))) return error('code', 401)
  const account = await signInWithIdentity({ email, name: email.split('@')[0] })
  const token = await createSession(account.handle)
  return json(account, 200, { 'set-cookie': sessionCookie(token, request, wantsRemember(body)) })
}
