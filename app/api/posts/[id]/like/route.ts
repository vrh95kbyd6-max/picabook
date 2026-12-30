import { sql } from '@/lib/db'
import { addNotice, assertSameOrigin, error, json, requireAccount } from '@/lib/http'
import { canSeePost } from '@/lib/visibility'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const { id } = await context.params
  const posts = await sql<{ author_handle: string; expires_at: string | number }>(
    'select author_handle, expires_at from posts where id = $1',
    [id],
  )
  const post = posts[0]
  if (!post || Number(post.expires_at) <= Date.now()) return error('missing', 404)
  if (!(await canSeePost(account.handle, id))) return error('missing', 404)
  const existing = await sql('select handle from likes where post_id = $1 and handle = $2', [id, account.handle])
  if (existing.length > 0) {
    await sql('delete from likes where post_id = $1 and handle = $2', [id, account.handle])
  } else {
    await sql('insert into likes (post_id, handle) values ($1, $2)', [id, account.handle])
    await addNotice({ toHandle: post.author_handle, fromHandle: account.handle, kind: 'like', postId: id })
  }
  return json({ ok: true })
}
