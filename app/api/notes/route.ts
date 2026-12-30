import { MAX_POST_LENGTH } from '@/data'
import { sql } from '@/lib/db'
import { assertSameOrigin, error, json, readJson, requireAccount } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const text = String(body.body ?? '').trim()
  if (!text || text.length > MAX_POST_LENGTH) return error('invalid', 400)
  const now = Date.now()
  await sql(
    `insert into notes (handle, body, created_at, expires_at)
     values ($1, $2, $3, $4)
     on conflict (handle) do update set body = excluded.body, created_at = excluded.created_at, expires_at = excluded.expires_at`,
    [account.handle, text, now, now + 24 * 60 * 60 * 1000],
  )
  return json({ ok: true })
}

export async function DELETE(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  await sql('delete from notes where handle = $1', [account.handle])
  return json({ ok: true })
}
