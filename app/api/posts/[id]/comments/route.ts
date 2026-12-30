import { sql } from '@/lib/db'
import { addNotice, assertSameOrigin, error, json, newId, readJson, requireAccount } from '@/lib/http'
import { canSeePost } from '@/lib/visibility'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const text = String(body.body ?? '').trim().slice(0, 120)
  if (!text) return error('invalid', 400)
  const { id } = await context.params
  const posts = await sql<{ author_handle: string; expires_at: string | number }>(
    'select author_handle, expires_at from posts where id = $1',
    [id],
  )
  const post = posts[0]
  if (!post || Number(post.expires_at) <= Date.now()) return error('missing', 404)
  if (!(await canSeePost(account.handle, id))) return error('missing', 404)
  await sql(
    'insert into comments (id, post_id, author_handle, body, created_at) values ($1, $2, $3, $4, $5)',
    [newId('c'), id, account.handle, text, Date.now()],
  )
  await addNotice({ toHandle: post.author_handle, fromHandle: account.handle, kind: 'comment', postId: id })
  return json({ ok: true })
}
