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
  if (!name || name.length > 24) return error('name', 400)
  await sql('update accounts set name = $1, bio = $2 where handle = $3', [name, bio, account.handle])
  return json({ handle: account.handle, name, bio, accent: account.accent })
}
