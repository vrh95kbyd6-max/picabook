import { sql } from '@/lib/db'
import { error, requireAccount } from '@/lib/http'
import { imageResponse } from '@/lib/image'

export async function GET(request: Request, context: { params: Promise<{ handle: string }> }) {
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const { handle } = await context.params
  const rows = await sql<{ avatar: Uint8Array | null; avatar_type: string | null }>(
    'select avatar, avatar_type from accounts where handle = $1',
    [handle],
  )
  const user = rows[0]
  if (!user?.avatar || !user.avatar_type) return error('missing', 404)
  return imageResponse(user.avatar, user.avatar_type)
}
