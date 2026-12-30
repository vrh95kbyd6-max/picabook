import {
  createEmailCode,
  localPreview,
  mailConfigured,
  normalizeEmail,
  sendAuthEmail,
  validEmail,
} from '@/lib/accounts'
import { sql } from '@/lib/db'
import { assertSameOrigin, error, json, readJson } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const email = normalizeEmail(String(body.email ?? ''))
  if (!validEmail(email)) return error('email', 400)
  const existing = await sql('select handle from accounts where email = $1', [email])
  if (existing.length === 0) return json({ ok: true })
  const code = await createEmailCode(email)
  if (mailConfigured()) {
    const sent = await sendAuthEmail(
      email,
      'Picabook password reset',
      `Your Picabook reset code is ${code}. It expires in 10 minutes.`,
    )
    if (!sent) return error('mail', 502)
    return json({ ok: true })
  }
  if (!localPreview()) return error('mail', 503)
  return json({ ok: true, previewCode: code })
}
