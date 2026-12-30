import {
  createEmailCode,
  localPreview,
  mailConfigured,
  normalizeEmail,
  validEmail,
} from '@/lib/accounts'
import { assertSameOrigin, error, json, readJson } from '@/lib/http'

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request)
  if (blocked) return blocked
  const body = await readJson(request)
  if (!body) return error('invalid', 400)
  const email = normalizeEmail(String(body.email ?? ''))
  if (!validEmail(email)) return error('email', 400)
  const code = await createEmailCode(email)

  if (mailConfigured()) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM?.trim() || 'Picabook <beth.t@example.com>',
        to: [email],
        subject: 'Picabook sign-in code',
        text: `Your Picabook code is ${code}. It expires in 10 minutes.`,
      }),
    })
    if (!response.ok) return error('mail', 502)
    return json({ ok: true })
  }

  if (!localPreview()) return error('mail', 503)
  return json({ ok: true, previewCode: code })
}
