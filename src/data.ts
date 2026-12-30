import type { Lang } from './i18n'
import type { ChatMessage, Group, Post, TtlId, User } from './types'

export const MAX_CHAT_LENGTH = 500

export const MAX_POST_LENGTH = 60

export const TTL_OPTIONS: { id: TtlId; ms: number }[] = [
  { id: '1h', ms: 60 * 60 * 1000 },
  { id: '1d', ms: 24 * 60 * 60 * 1000 },
  { id: '7d', ms: 7 * 24 * 60 * 60 * 1000 },
]

export const USERS: User[] = []

export const GROUPS: Group[] = [
  {
    id: 'midnight',
    name: '午夜食堂',
    nameEn: 'Midnight Kitchen',
    blurb: '收工之後仲想傾兩句嘅人。',
    blurbEn: 'For people who still want two sentences after work.',
    memberHandles: [],
  },
  {
    id: 'streets',
    name: '香港街拍',
    nameEn: 'Hong Kong Streets',
    blurb: '分享一格畫面，唔使長篇大論。',
    blurbEn: 'Share one frame. No long captions needed.',
    memberHandles: [],
  },
  {
    id: 'pages',
    name: '讀書會',
    nameEn: 'Book Club',
    blurb: '一句讀後感，過期就冇。',
    blurbEn: 'One line after a book, then it is gone.',
    memberHandles: [],
  },
]

export const SEED_POSTS: Post[] = []

export const SAMPLE_HANDLES = new Set(['you', 'mina', 'kenji', 'aya'])
export const SAMPLE_POST_IDS = new Set(['p1', 'p2', 'p3', 'p4', 'p5', 'p6'])
export const SAMPLE_MESSAGE_IDS = new Set(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'])

export const SEED_MESSAGES: ChatMessage[] = []

export function userByHandle(handle: string): User | undefined {
  const seeded = USERS.find((user) => user.handle === handle)
  if (seeded) return seeded
  try {
    const raw = localStorage.getItem('picabook.accounts')
    if (!raw) return undefined
    const accounts = JSON.parse(raw) as Array<{
      handle: string
      name: string
      bio: string
      accent: string
    }>
    const account = accounts.find((item) => item.handle === handle)
    if (!account) return undefined
    return {
      handle: account.handle,
      name: account.name,
      nameEn: account.name,
      bio: account.bio,
      bioEn: account.bio,
      accent: account.accent,
    }
  } catch {
    return undefined
  }
}

export function groupById(id: string): Group | undefined {
  return GROUPS.find((group) => group.id === id)
}

export function ttlMs(id: TtlId): number {
  return TTL_OPTIONS.find((item) => item.id === id)?.ms ?? TTL_OPTIONS[1].ms
}

export function displayName(user: User, lang: Lang): string {
  return lang === 'en' ? user.nameEn : user.name
}

export function displayBio(user: User, lang: Lang): string {
  return lang === 'en' ? user.bioEn : user.bio
}

export function displayGroupName(group: Group, lang: Lang): string {
  return lang === 'en' ? group.nameEn : group.name
}

export function displayGroupBlurb(group: Group, lang: Lang): string {
  return lang === 'en' ? group.blurbEn : group.blurb
}

export function displayPostBody(post: Post, lang: Lang): string {
  if (lang !== 'en') return post.body
  if (post.bodyEn) return post.bodyEn
  return SEED_POSTS.find((seed) => seed.id === post.id)?.bodyEn ?? post.body
}

export function displayChatBody(message: ChatMessage, lang: Lang): string {
  if (lang !== 'en') return message.body
  if (message.bodyEn) return message.bodyEn
  return SEED_MESSAGES.find((seed) => seed.id === message.id)?.bodyEn ?? message.body
}
