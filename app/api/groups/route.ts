import { GROUPS } from '@/data'
import { sql } from '@/lib/db'
import { assertSameOrigin, error, json, readJson, requireAccount } from '@/lib/http'

const GROUP_IDS = new Set(GROUPS.map((group) => group.id))

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const groupId = String(body.groupId ?? '')
  if (!GROUP_IDS.has(groupId)) return error('invalid', 400)
  const existing = await sql('select handle from group_members where group_id = $1 and handle = $2', [
    groupId,
    account.handle,
  ])
  if (existing.length > 0) {
    await sql('delete from group_members where group_id = $1 and handle = $2', [groupId, account.handle])
  } else {
    await sql('insert into group_members (group_id, handle) values ($1, $2)', [groupId, account.handle])
  }
  return json({ ok: true })
}
