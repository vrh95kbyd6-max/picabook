import { api } from './api'
import { rememberUsers } from './data'
import type { User } from './types'

let sessionHandle: string | null = null

function toUser(account: { handle: string; name: string; bio: string; accent: string }): User {
  return {
    handle: account.handle,
    name: account.name,
    nameEn: account.name,
    bio: account.bio,
    bioEn: account.bio,
    accent: account.accent,
  }
}

export function getSessionHandle(): string | null {
  return sessionHandle
}

export function currentHandle(): string {
  return sessionHandle ?? ''
}

export async function restoreSession(): Promise<string | null> {
  try {
    const payload = await api<{ account: { handle: string; name: string; bio: string; accent: string } | null }>(
      '/api/auth/me',
    )
    const account = payload.account
    if (!account) {
      sessionHandle = null
      return null
    }
    sessionHandle = account.handle
    rememberUsers([toUser(account)])
    return sessionHandle
  } catch {
    sessionHandle = null
    return null
  }
}

export async function registerAccount(input: {
  handle: string
  name: string
  password: string
}): Promise<User> {
  const account = await api<{ handle: string; name: string; bio: string; accent: string }>(
    '/api/auth/register',
    { method: 'POST', body: JSON.stringify(input) },
  )
  sessionHandle = account.handle
  const user = toUser(account)
  rememberUsers([user])
  return user
}

export async function loginAccount(handle: string, password: string): Promise<User> {
  const account = await api<{ handle: string; name: string; bio: string; accent: string }>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify({ handle, password }) },
  )
  sessionHandle = account.handle
  const user = toUser(account)
  rememberUsers([user])
  return user
}

export async function logoutAccount() {
  await api('/api/auth/logout', { method: 'POST' })
  sessionHandle = null
}

export async function updateProfile(input: { name: string; bio: string }): Promise<User | null> {
  if (!sessionHandle) return null
  const account = await api<{ handle: string; name: string; bio: string; accent: string }>('/api/profile', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  const user = toUser(account)
  rememberUsers([user])
  return user
}
