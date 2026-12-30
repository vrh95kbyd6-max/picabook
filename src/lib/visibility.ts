import { sql } from './db'

export async function isGroupMember(handle: string, groupId: string) {
  const rows = await sql('select handle from group_members where group_id = $1 and handle = $2', [groupId, handle])
  return rows.length > 0
}

export async function canSeePost(handle: string, postId: string) {
  const rows = await sql<{ group_id: string | null; expires_at: string | number }>(
    'select group_id, expires_at from posts where id = $1',
    [postId],
  )
  const post = rows[0]
  if (!post || Number(post.expires_at) <= Date.now()) return false
  if (!post.group_id) return true
  return isGroupMember(handle, post.group_id)
}
