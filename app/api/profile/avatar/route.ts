import { sql } from '@/lib/db'
import { assertSameOrigin, error, json, requireAccount } from '@/lib/http'
import { readImage } from '@/lib/image'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  const form = await request.formData()
  const photo = await readImage(form.get('photo'))
  if (!photo || photo === 'too-large' || photo === 'bad-type') return error('photo', 400)
  await sql('update accounts set avatar = $1, avatar_type = $2, avatar_rev = $3 where handle = $4', [
    photo.bytes,
    photo.type,
    Date.now(),
    account.handle,
  ])
  return json({ ok: true })
}
