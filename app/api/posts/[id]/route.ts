import { sql } from '@/lib/db'
import { assertSameOrigin, error, json, requireAccount } from '@/lib/http'

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const { id } = await context.params
  const rows = await sql<{ author_handle: string }>('select author_handle from posts where id = $1', [id])
  const post = rows[0]
  if (!post) return error('missing', 404)
  if (post.author_handle !== account.handle) return error('forbidden', 403)
  await sql('delete from posts where id = $1 and author_handle = $2', [id, account.handle])
  return json({ ok: true })
}
