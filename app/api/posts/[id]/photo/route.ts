import { sql } from '@/lib/db'
import { error, requireAccount } from '@/lib/http'
import { imageResponse } from '@/lib/image'
import { isGroupMember } from '@/lib/visibility'

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const { id } = await context.params
  const rows = await sql<{
    photo: Uint8Array | null
    photo_type: string | null
    expires_at: string | number
    group_id: string | null
  }>('select photo, photo_type, expires_at, group_id from posts where id = $1', [id])
  const post = rows[0]
  if (!post?.photo || !post.photo_type || Number(post.expires_at) <= Date.now()) return error('missing', 404)
  if (post.group_id && !(await isGroupMember(account.handle, post.group_id))) return error('missing', 404)
  return imageResponse(post.photo, post.photo_type)
}
