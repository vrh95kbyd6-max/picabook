import { appOrigin, appleConfigured, signInWithIdentity } from '@/lib/accounts'
import { createSession, sessionCookie } from '@/lib/http'
import { appleClientSecret, verifyJwt } from '@/lib/oauth'

function cookie(request: Request, name: string) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

export async function POST(request: Request) {
  const form = await request.formData()
  const code = String(form.get('code') ?? '')
  const state = String(form.get('state') ?? '')
  const idToken = String(form.get('id_token') ?? '')
  const userRaw = String(form.get('user') ?? '')
  if (!appleConfigured() || !state || state !== cookie(request, 'picabook_oauth')) {
    return Response.redirect(new URL('/?auth=failed', appOrigin(request)), 302)
  }
  try {
    let token = idToken
    if (!token && code) {
      const redirect = `${appOrigin(request)}/api/auth/apple/callback`
      const tokenResponse = await fetch('https://appleid.apple.com/auth/token', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.APPLE_CLIENT_ID!.trim(),
          client_secret: appleClientSecret(),
          redirect_uri: redirect,
          grant_type: 'authorization_code',
        }),
      })
      if (!tokenResponse.ok) throw new Error('apple')
      const tokens = (await tokenResponse.json()) as { id_token?: string }
      token = tokens.id_token ?? ''
    }
    const payload = await verifyJwt(
      token,
      'https://appleid.apple.com/auth/keys',
      process.env.APPLE_CLIENT_ID!.trim(),
      'https://appleid.apple.com',
    )
    let name: string | undefined
    if (userRaw) {
      const user = JSON.parse(userRaw) as { name?: { firstName?: string; lastName?: string } }
      name = [user.name?.firstName, user.name?.lastName].filter(Boolean).join(' ')
    }
    const account = await signInWithIdentity({
      email: typeof payload.email === 'string' ? payload.email : undefined,
      name,
      appleSub: typeof payload.sub === 'string' ? payload.sub : undefined,
    })
    const session = await createSession(account.handle)
    return new Response(null, {
      status: 302,
      headers: {
        location: `${appOrigin(request)}/`,
        'set-cookie': sessionCookie(session, request),
        'cache-control': 'private, no-store',
      },
    })
  } catch {
    return Response.redirect(new URL('/?auth=failed', appOrigin(request)), 302)
  }
}
