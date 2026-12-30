import { randomBytes } from 'node:crypto'
import { appOrigin, googleConfigured } from '@/lib/accounts'
import { error } from '@/lib/http'

export async function GET(request: Request) {
  if (!googleConfigured()) return error('google', 503)
  const state = randomBytes(16).toString('hex')
  const redirect = `${appOrigin(request)}/api/auth/google/callback`
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!.trim())
  url.searchParams.set('redirect_uri', redirect)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)
  url.searchParams.set('prompt', 'select_account')
  return new Response(null, {
    status: 302,
    headers: {
      location: url.toString(),
      'set-cookie': `picabook_oauth=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
      'cache-control': 'private, no-store',
    },
  })
}
