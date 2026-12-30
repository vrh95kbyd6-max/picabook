export type TtlId = '1h' | '1d' | '7d'

export type User = {
  handle: string
  name: string
  nameEn: string
  bio: string
  bioEn: string
  accent: string
  avatarUrl?: string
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
  likedBy?: string[]
  photoUrl?: string
}

export type Note = {
  handle: string
  body: string
  expiresAt: number
}

export type ChatMessage = {
  id: string
  groupId: string
  authorHandle: string
  body: string
  bodyEn?: string
  createdAt: number
}

export type DmThread = {
  id: string
  handle: string
  createdAt: number
}

export type DmMessage = {
  id: string
  threadId: string
  authorHandle: string
  body: string
  createdAt: number
}

export type Comment = {
  id: string
  postId: string
  authorHandle: string
  body: string
  createdAt: number
}

export type NoticeKind = 'like' | 'comment' | 'follow' | 'mention' | 'message'

export type Notice = {
  id: string
  toHandle: string
  fromHandle: string
  kind: NoticeKind
  postId?: string
  createdAt: number
  read: boolean
}

export type Route =
  | { name: 'home' }
  | { name: 'search' }
  | { name: 'alerts' }
  | { name: 'groups' }
  | { name: 'group'; id: string }
  | { name: 'messages' }
  | { name: 'dm'; handle: string }
  | { name: 'me' }
  | { name: 'profile'; handle: string }
  | { name: 'tag'; tag: string }
