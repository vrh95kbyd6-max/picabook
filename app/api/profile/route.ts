import { normalizeHandle, validHandle } from '@/lib/http'
import { renameHandle } from '@/lib/rename'
import { assertSameOrigin, error, json, readJson, requireAccount } from '@/lib/http'
import { sql } from '@/lib/db'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const name = String(body.name ?? '').trim()
  const bio = String(body.bio ?? '').trim().slice(0, 80)
  const handle = normalizeHandle(String(body.handle ?? account.handle))
  if (!name || name.length > 24) return error('name', 400)
  if (!validHandle(handle)) return error('handle', 400)
  if (handle !== account.handle) {
    const taken = await sql('select handle from accounts where handle = $1', [handle])
    if (taken.length > 0) return error('taken', 409)
    await renameHandle(account.handle, handle)
  }
  await sql('update accounts set name = $1, bio = $2 where handle = $3', [name, bio, handle])
  return json({ handle, name, bio, accent: account.accent })
}
