import { MAX_CHAT_LENGTH } from '@/data'
import { sql } from '@/lib/db'
import { threadForMember } from '@/lib/dm'
import { addNotice, assertSameOrigin, error, json, newId, readJson, requireAccount } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const threadId = String(body.threadId ?? '')
  const text = String(body.body ?? '').trim()
  if (!threadId || !text || text.length > MAX_CHAT_LENGTH) return error('invalid', 400)
  const thread = await threadForMember(threadId, account.handle)
  if (!thread) return error('forbidden', 403)
  await sql(
    'insert into dm_messages (id, thread_id, author_handle, body, created_at) values ($1, $2, $3, $4, $5)',
    [newId('dm'), thread.id, account.handle, text, Date.now()],
  )
  const other = thread.handle_a === account.handle ? thread.handle_b : thread.handle_a
  await addNotice({ toHandle: other, fromHandle: account.handle, kind: 'message' })
  return json({ ok: true })
}
