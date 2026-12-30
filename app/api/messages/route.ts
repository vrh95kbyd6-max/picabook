import { GROUPS, MAX_CHAT_LENGTH } from '@/data'
import { sql } from '@/lib/db'
import { assertSameOrigin, error, json, newId, readJson, requireAccount } from '@/lib/http'

const GROUP_IDS = new Set(GROUPS.map((group) => group.id))

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const groupId = String(body.groupId ?? '')
  const text = String(body.body ?? '').trim()
  if (!GROUP_IDS.has(groupId) || !text || text.length > MAX_CHAT_LENGTH) return error('invalid', 400)
  const member = await sql('select handle from group_members where group_id = $1 and handle = $2', [
    groupId,
    account.handle,
  ])
  if (member.length === 0) return error('forbidden', 403)
  await sql(
    'insert into messages (id, group_id, author_handle, body, created_at) values ($1, $2, $3, $4, $5)',
    [newId('m'), groupId, account.handle, text, Date.now()],
  )
  return json({ ok: true })
}
