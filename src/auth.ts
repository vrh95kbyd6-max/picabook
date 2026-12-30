import { USERS } from './data'
import type { User } from './types'

const ACCOUNTS_KEY = 'picabook.accounts'
const SESSION_KEY = 'picabook.session'

export type AccountRecord = {
  handle: string
  name: string
  bio: string
  accent: string
  salt: string
  passwordHash: string
}

const RESERVED = new Set(USERS.map((user) => user.handle))
const ACCENTS = ['#ff8a6a', '#7ee0c6', '#f0c36a', '#9bb7ff', '#f5a3c7', '#c3b1ff']

function readAccounts(): AccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AccountRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAccounts(accounts: AccountRecord[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

function toUser(account: AccountRecord): User {
  return {
    handle: account.handle,
    name: account.name,
    nameEn: account.name,
    bio: account.bio,
    bioEn: account.bio,
    accent: account.accent,
  }
}

export function accountUser(handle: string): User | undefined {
  const account = readAccounts().find((item) => item.handle === handle)
  return account ? toUser(account) : undefined
}

export function listAccountUsers(): User[] {
  return readAccounts().map(toUser)
}

export function getSessionHandle(): string | null {
  const handle = localStorage.getItem(SESSION_KEY)
  if (!handle) return null
  return accountUser(handle) ? handle : null
}

export function currentHandle(): string {
  return getSessionHandle() ?? ''
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function normalizeHandle(handle: string): string {
  return handle.trim().toLowerCase()
}

export function validateHandle(handle: string): string | null {
  const value = normalizeHandle(handle)
  if (!/^[a-z0-9_]{3,16}$/.test(value)) return 'handle'
  if (RESERVED.has(value)) return 'taken'
  if (readAccounts().some((account) => account.handle === value)) return 'taken'
  return null
}

export async function registerAccount(input: {
  handle: string
  name: string
  password: string
}): Promise<User> {
  const handle = normalizeHandle(input.handle)
  const name = input.name.trim()
  if (validateHandle(handle)) throw new Error('handle')
  if (name.length < 1 || name.length > 24) throw new Error('name')
  if (input.password.length < 6) throw new Error('password')

  const salt = crypto.randomUUID()
  const account: AccountRecord = {
    handle,
    name,
    bio: '',
    accent: ACCENTS[handle.length % ACCENTS.length],
    salt,
    passwordHash: await hashPassword(input.password, salt),
  }
  writeAccounts([...readAccounts(), account])
  localStorage.setItem(SESSION_KEY, handle)
  return toUser(account)
}

export async function loginAccount(handle: string, password: string): Promise<User> {
  const account = readAccounts().find((item) => item.handle === normalizeHandle(handle))
  if (!account) throw new Error('login')
  const passwordHash = await hashPassword(password, account.salt)
  if (passwordHash !== account.passwordHash) throw new Error('login')
  localStorage.setItem(SESSION_KEY, account.handle)
  return toUser(account)
}

export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY)
}

export function updateProfile(input: { name: string; bio: string }): User | null {
  const handle = getSessionHandle()
  if (!handle) return null
  const name = input.name.trim()
  if (!name || name.length > 24) return null
  const accounts = readAccounts().map((account) =>
    account.handle === handle
      ? { ...account, name, bio: input.bio.trim().slice(0, 80) }
      : account,
  )
  writeAccounts(accounts)
  return accountUser(handle) ?? null
}
