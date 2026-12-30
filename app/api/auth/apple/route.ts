import { randomBytes } from 'node:crypto'
import { appOrigin, appleConfigured } from '@/lib/accounts'
import { error } from '@/lib/http'

export async function GET(request: Request) {
  if (!appleConfigured()) return error('apple', 503)
  const state = randomBytes(16).toString('hex')
  const redirect = `${appOrigin(request)}/api/auth/apple/callback`
  const url = new URL('https://appleid.apple.com/auth/authorize')
  url.searchParams.set('client_id', process.env.APPLE_CLIENT_ID!.trim())
  url.searchParams.set('redirect_uri', redirect)
  url.searchParams.set('response_type', 'code id_token')
  url.searchParams.set('response_mode', 'form_post')
  url.searchParams.set('scope', 'name email')
  url.searchParams.set('state', state)
  return new Response(null, {
    status: 302,
    headers: {
      location: url.toString(),
      'set-cookie': `picabook_oauth=${state}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=600`,
      'cache-control': 'private, no-store',
    },
  })
}
