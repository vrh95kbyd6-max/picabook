export type TtlId = '1h' | '1d' | '7d'

export type User = {
  handle: string
  name: string
  nameEn: string
  bio: string
  bioEn: string
  accent: string
}

export type Group = {
  id: string
  name: string
  nameEn: string
  blurb: string
  blurbEn: string
  memberHandles: string[]
}

export type Post = {
  id: string
  authorHandle: string
  body: string
  bodyEn?: string
  createdAt: number
  expiresAt: number
  ttl: TtlId
  groupId: string | null
}

export type ChatMessage = {
  id: string
  groupId: string
  authorHandle: string
  body: string
  bodyEn?: string
  createdAt: number
}

export type Route =
  | { name: 'home' }
  | { name: 'groups' }
  | { name: 'group'; id: string }
  | { name: 'me' }
  | { name: 'profile'; handle: string }
  | { name: 'tag'; tag: string }
