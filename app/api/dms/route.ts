import { sql } from '@/lib/db'
import { findOrCreateThread } from '@/lib/dm'
import { assertSameOrigin, error, json, normalizeHandle, readJson, requireAccount } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const handle = normalizeHandle(String(body.handle ?? ''))
  if (!handle || handle === account.handle) return error('invalid', 400)
  const target = await sql('select handle from accounts where handle = $1', [handle])
  if (target.length === 0) return error('missing', 404)
  const id = await findOrCreateThread(account.handle, handle)
  return json({ id, handle })
}
