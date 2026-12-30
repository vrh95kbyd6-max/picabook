import { sql } from '@/lib/db'
import { assertSameOrigin, json, requireAccount } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  await sql('update notices set read = true where to_handle = $1', [account.handle])
  return json({ ok: true })
}
