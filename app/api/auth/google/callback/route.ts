import { appOrigin, googleConfigured, signInWithIdentity } from '@/lib/accounts'
import { createSession, sessionCookie } from '@/lib/http'
import { verifyJwt } from '@/lib/oauth'

function cookie(request: Request, name: string) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code') ?? ''
  const state = url.searchParams.get('state') ?? ''
  if (!googleConfigured() || !code || !state || state !== cookie(request, 'picabook_oauth')) {
    return Response.redirect(new URL('/?auth=failed', appOrigin(request)), 302)
  }
  const redirect = `${appOrigin(request)}/api/auth/google/callback`
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: redirect,
      grant_type: 'authorization_code',
    }),
  })
  if (!tokenResponse.ok) return Response.redirect(new URL('/?auth=failed', appOrigin(request)), 302)
  const tokens = (await tokenResponse.json()) as { id_token?: string }
  if (!tokens.id_token) return Response.redirect(new URL('/?auth=failed', appOrigin(request)), 302)
  try {
    const payload = await verifyJwt(
      tokens.id_token,
      'https://www.googleapis.com/oauth2/v3/certs',
      process.env.GOOGLE_CLIENT_ID!.trim(),
      ['https://accounts.google.com', 'accounts.google.com'],
    )
    const account = await signInWithIdentity({
      email: typeof payload.email === 'string' ? payload.email : undefined,
      name: typeof payload.name === 'string' ? payload.name : undefined,
      googleSub: typeof payload.sub === 'string' ? payload.sub : undefined,
    })
    const token = await createSession(account.handle)
    return new Response(null, {
      status: 302,
      headers: {
        location: `${appOrigin(request)}/`,
        'set-cookie': sessionCookie(token, request),
        'cache-control': 'private, no-store',
      },
    })
  } catch {
    return Response.redirect(new URL('/?auth=failed', appOrigin(request)), 302)
  }
}
