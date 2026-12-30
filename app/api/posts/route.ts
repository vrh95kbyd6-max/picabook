import { GROUPS, MAX_POST_LENGTH, ttlMs } from '@/data'
import { sql } from '@/lib/db'
import { addNotice, assertSameOrigin, error, json, newId, requireAccount } from '@/lib/http'
import { readImage } from '@/lib/image'
import { isGroupMember } from '@/lib/visibility'
import type { TtlId } from '@/types'

const TTLS = new Set(['1h', '1d', '7d'])
const GROUP_IDS = new Set(GROUPS.map((group) => group.id))

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account

  const form = await request.formData()
  const text = String(form.get('body') ?? '').trim()
  const ttl = String(form.get('ttl') ?? '') as TtlId
  const groupRaw = String(form.get('groupId') ?? '')
  const groupId = groupRaw ? groupRaw : null
  const photo = await readImage(form.get('photo'))
  if (photo === 'too-large' || photo === 'bad-type') return error('photo', 400)
  if (text.length > MAX_POST_LENGTH) return error('invalid', 400)
  if (!text && !photo) return error('invalid', 400)
  if (!TTLS.has(ttl)) return error('invalid', 400)
  if (groupId && !GROUP_IDS.has(groupId)) return error('invalid', 400)
  if (groupId && !(await isGroupMember(account.handle, groupId))) return error('forbidden', 403)

  const now = Date.now()
  const id = newId('p')
  await sql(
    `insert into posts (id, author_handle, body, created_at, expires_at, ttl, group_id, photo, photo_type)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, account.handle, text, now, now + ttlMs(ttl), ttl, groupId, photo?.bytes ?? null, photo?.type ?? null],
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
