import { createPublicKey, createSign, verify } from 'node:crypto'

type Jwk = { kid?: string; kty: string; n?: string; e?: string; x?: string; y?: string; crv?: string }

function decodePart(part: string) {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>
}

async function jwkFor(url: string, kid: string | undefined) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('keys')
  const body = (await response.json()) as { keys: Jwk[] }
  const key = body.keys.find((item) => item.kid === kid) ?? body.keys[0]
  if (!key) throw new Error('keys')
  return key
}

export async function verifyJwt(token: string, keysUrl: string, audience: string, issuer: string | string[]) {
  const [headerPart, payloadPart, signature] = token.split('.')
  if (!headerPart || !payloadPart || !signature) throw new Error('token')
  const header = decodePart(headerPart) as { kid?: string; alg?: string }
  const payload = decodePart(payloadPart)
  const jwk = await jwkFor(keysUrl, header.kid)
  const key = createPublicKey({ key: jwk, format: 'jwk' })
  const data = Buffer.from(`${headerPart}.${payloadPart}`)
  const ok =
    header.alg === 'ES256'
      ? verify('sha256', data, { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))
      : verify('RSA-SHA256', data, key, Buffer.from(signature, 'base64url'))
  if (!ok) throw new Error('token')
  const aud = payload.aud
  const audOk = aud === audience || (Array.isArray(aud) && aud.includes(audience))
  const issuers = Array.isArray(issuer) ? issuer : [issuer]
  if (!audOk || typeof payload.iss !== 'string' || !issuers.includes(payload.iss)) throw new Error('token')
  if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now()) throw new Error('token')
  return payload
}

export function appleClientSecret() {
  const teamId = process.env.APPLE_TEAM_ID?.trim() ?? ''
  const clientId = process.env.APPLE_CLIENT_ID?.trim() ?? ''
  const keyId = process.env.APPLE_KEY_ID?.trim() ?? ''
  const privateKey = (process.env.APPLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n')
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'ES256', kid: keyId })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      iss: teamId,
      iat: now,
      exp: now + 60 * 10,
      aud: 'https://appleid.apple.com',
      sub: clientId,
    }),
  ).toString('base64url')
  const signer = createSign('SHA256')
  signer.update(`${header}.${payload}`)
  const signature = signer.sign({ key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url')
  return `${header}.${payload}.${signature}`
}
