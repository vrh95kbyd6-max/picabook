import { sql } from '@/lib/db'
import { assertSameOrigin, clearSession, expiredCookie, json, requireAccount } from '@/lib/http'

export async function DELETE(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  await clearSession(request)
  await sql('delete from accounts where handle = $1', [account.handle])
  return json({ ok: true }, 200, { 'set-cookie': expiredCookie() })
}
