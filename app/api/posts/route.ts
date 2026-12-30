import { GROUPS, MAX_POST_LENGTH, ttlMs } from '@/data'
import { sql } from '@/lib/db'
import { addNotice, assertSameOrigin, error, json, newId, readJson, requireAccount } from '@/lib/http'
import type { TtlId } from '@/types'

const TTLS = new Set(['1h', '1d', '7d'])
const GROUP_IDS = new Set(GROUPS.map((group) => group.id))

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const text = String(body.body ?? '').trim()
  const ttl = String(body.ttl ?? '') as TtlId
  const groupId = body.groupId == null || body.groupId === '' ? null : String(body.groupId)
  if (!text || text.length > MAX_POST_LENGTH) return error('invalid', 400)
  if (!TTLS.has(ttl)) return error('invalid', 400)
  if (groupId && !GROUP_IDS.has(groupId)) return error('invalid', 400)

  const now = Date.now()
  const id = newId('p')
  await sql(
    `insert into posts (id, author_handle, body, created_at, expires_at, ttl, group_id)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [id, account.handle, text, now, now + ttlMs(ttl), ttl, groupId],
  )
  const mentions = [...text.matchAll(/@([\w]+)/g)].map((match) => match[1])
  for (const handle of new Set(mentions)) {
    const found = await sql('select handle from accounts where handle = $1', [handle])
    if (found.length > 0) {
      await addNotice({ toHandle: handle, fromHandle: account.handle, kind: 'mention', postId: id })
    }
  }
  return json({ id })
}
