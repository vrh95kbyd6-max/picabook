import { assertSameOrigin, clearSession, expiredCookie, json } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  await clearSession(request)
  return json({ ok: true }, 200, { 'set-cookie': expiredCookie() })
}
