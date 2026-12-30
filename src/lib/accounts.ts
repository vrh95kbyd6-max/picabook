import { createHash, randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { sql } from './db'

const scrypt = promisify(scryptCallback)

const ACCENTS = ['#ff8a6a', '#7ee0c6', '#f0c36a', '#9bb7ff', '#f5a3c7', '#c3b1ff']

export type SignedInAccount = {
  handle: string
  name: string
  bio: string
  accent: string
}

function hashCode(email: string, code: string) {
  return createHash('sha256').update(`${email}:${code}`).digest('hex')
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120
}

async function uniqueHandle(seed: string) {
  const base = seed.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 12) || 'user'
  const padded = base.length >= 3 ? base : `${base}user`.slice(0, 8)
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const handle = attempt === 0 ? padded.slice(0, 16) : `${padded.slice(0, 10)}${attempt + 1}`
    const rows = await sql('select handle from accounts where handle = $1', [handle])
    if (rows.length === 0) return handle
  }
  return `u${randomBytes(4).toString('hex')}`
}

export async function signInWithIdentity(input: {
  email?: string
  name?: string
  googleSub?: string
  appleSub?: string
}): Promise<SignedInAccount> {
  const email = input.email ? normalizeEmail(input.email) : ''
  const existing = await sql<SignedInAccount>(
    `select handle, name, bio, accent from accounts
     where ($1 <> '' and email = $1)
        or ($2 <> '' and google_sub = $2)
        or ($3 <> '' and apple_sub = $3)
     limit 1`,
    [email, input.googleSub ?? '', input.appleSub ?? ''],
  )
  if (existing[0]) {
    await sql(
      `update accounts
       set email = coalesce(email, nullif($1, '')),
           google_sub = coalesce(google_sub, nullif($2, '')),
           apple_sub = coalesce(apple_sub, nullif($3, ''))
       where handle = $4`,
      [email, input.googleSub ?? '', input.appleSub ?? '', existing[0].handle],
    )
    return existing[0]
  }

  const name = (input.name ?? '').trim().slice(0, 24) || email.split('@')[0] || 'Picabook'
  const handle = await uniqueHandle(name || email)
  const accent = ACCENTS[handle.length % ACCENTS.length]
  await sql(
    `insert into accounts (handle, name, bio, accent, salt, password_hash, email, google_sub, apple_sub)
     values ($1, $2, '', $3, '', '', nullif($4, ''), nullif($5, ''), nullif($6, ''))`,
    [handle, name, accent, email, input.googleSub ?? '', input.appleSub ?? ''],
  )
  return { handle, name, bio: '', accent }
}

export async function createEmailCode(email: string) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString()
  await sql(
    `insert into email_codes (email, code_hash, expires_at, attempts)
     values ($1, $2, $3, 0)
     on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
    [email, hashCode(email, code), expires],
  )
  return code
}

export async function consumeEmailCode(email: string, code: string) {
  const rows = await sql<{ code_hash: string; expires_at: string | Date; attempts: number }>(
    'select code_hash, expires_at, attempts from email_codes where email = $1',
    [email],
  )
  const row = rows[0]
  if (!row || row.attempts >= 5 || new Date(row.expires_at).getTime() < Date.now()) return false
  if (row.code_hash !== hashCode(email, code.trim())) {
    await sql('update email_codes set attempts = attempts + 1 where email = $1', [email])
    return false
  }
  await sql('delete from email_codes where email = $1', [email])
  return true
}

export function validPassword(password: string) {
  return password.length >= 6 && password.length <= 72
}

export async function hashPassword(password: string, salt: string) {
  const derived = (await scrypt(password, salt, 32)) as Buffer
  return derived.toString('hex')
}

export function passwordsMatch(left: string, right: string) {
  const a = Buffer.from(left, 'hex')
  const b = Buffer.from(right, 'hex')
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
}

export async function setAccountPassword(handle: string, password: string) {
  const salt = randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  await sql('update accounts set salt = $1, password_hash = $2 where handle = $3', [salt, passwordHash, handle])
}

export async function sendAuthEmail(email: string, subject: string, text: string) {
  if (!mailConfigured()) return false
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM?.trim() || 'Picabook <beth.t@example.com>',
      to: [email],
      subject,
      text,
    }),
  })
  return response.ok
}

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim())
}

export function appleConfigured() {
  return Boolean(
    process.env.APPLE_CLIENT_ID?.trim() &&
      process.env.APPLE_TEAM_ID?.trim() &&
      process.env.APPLE_KEY_ID?.trim() &&
      process.env.APPLE_PRIVATE_KEY?.trim(),
  )
}

export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim())
}

export function localPreview() {
  return (process.env.CURSOR_APP_ID?.trim() ?? '') === ''
}

export function appOrigin(request: Request) {
  const configured = process.env.APP_ORIGIN?.trim()
  if (configured) return configured.replace(/\/$/, '')
  const url = new URL(request.url)
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host
  return `${proto}://${host}`
}
