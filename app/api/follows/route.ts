import { sql } from '@/lib/db'
import { addNotice, assertSameOrigin, error, json, readJson, requireAccount } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const handle = String(body.handle ?? '').trim().toLowerCase()
  if (!handle || handle === account.handle) return error('invalid', 400)
  const target = await sql('select handle from accounts where handle = $1', [handle])
  if (target.length === 0) return error('missing', 404)
  const existing = await sql('select follower from follows where follower = $1 and following = $2', [
    account.handle,
    handle,
  ])
  if (existing.length > 0) {
    await sql('delete from follows where follower = $1 and following = $2', [account.handle, handle])
  } else {
    await sql('insert into follows (follower, following) values ($1, $2)', [account.handle, handle])
    await addNotice({ toHandle: handle, fromHandle: account.handle, kind: 'follow' })
  }
  return json({ ok: true })
}
