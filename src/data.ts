import type { Group, Post, TtlId, User } from './types'

export const MAX_POST_LENGTH = 60

export const TTL_OPTIONS: { id: TtlId; label: string; ms: number }[] = [
  { id: '1h', label: '1 小時', ms: 60 * 60 * 1000 },
  { id: '1d', label: '1 日', ms: 24 * 60 * 60 * 1000 },
  { id: '7d', label: '7 日', ms: 7 * 24 * 60 * 60 * 1000 },
]

export const ME_HANDLE = 'you'

export const USERS: User[] = [
  {
    handle: 'you',
    name: '你',
    bio: '今晚想講少少嘢，講完就散。',
    accent: '#ff8a6a',
  },
  {
    handle: 'mina',
    name: 'Mina',
    bio: '夜更攝影師，專收街燈同玻璃反光。',
    accent: '#7ee0c6',
  },
  {
    handle: 'kenji',
    name: 'Kenji',
    bio: '讀書會主持，筆記寫完就撕。',
    accent: '#f0c36a',
  },
  {
    handle: 'aya',
    name: 'Aya',
    bio: '週末先出沒，平日靜靜雞聽歌。',
    accent: '#9bb7ff',
  },
]

export const GROUPS: Group[] = [
  {
    id: 'midnight',
    name: '午夜食堂',
    blurb: '收工之後仲想傾兩句嘅人。',
    memberHandles: ['you', 'mina', 'aya'],
  },
  {
    id: 'streets',
    name: '香港街拍',
    blurb: '分享一格畫面，唔使長篇大論。',
    memberHandles: ['mina', 'kenji'],
  },
  {
    id: 'pages',
    name: '讀書會',
    blurb: '一句讀後感，過期就冇。',
    memberHandles: ['you', 'kenji', 'aya'],
  },
]

const now = Date.now()

function seedPost(
  id: string,
  authorHandle: string,
  body: string,
  ttl: TtlId,
  ageMs: number,
  groupId: string | null,
): Post {
  const option = TTL_OPTIONS.find((item) => item.id === ttl)
  const createdAt = now - ageMs
  return {
    id,
    authorHandle,
    body,
    createdAt,
    expiresAt: createdAt + (option?.ms ?? TTL_OPTIONS[1].ms),
    ttl,
    groupId,
  }
}

export const SEED_POSTS: Post[] = [
  seedPost('p1', 'mina', '中環天橋玻璃反光，今晚好似另一個城市。 #街拍 @kenji', '1d', 40 * 60 * 1000, 'streets'),
  seedPost('p2', 'kenji', '讀到一半先發現，真正想講嘅係孤獨。 #讀書會', '7d', 3 * 60 * 60 * 1000, 'pages'),
  seedPost('p3', 'aya', '收工先食到碗雲吞麵，熱氣都係安慰。 #午夜食堂 @mina', '1h', 12 * 60 * 1000, 'midnight'),
  seedPost('p4', 'you', '寫低一句，等佢自己消失。 #夜記', '1d', 20 * 60 * 1000, null),
  seedPost('p5', 'mina', '雨後電車軌反光，顏色比白天乾淨。 #街拍', '1d', 80 * 60 * 1000, 'streets'),
  seedPost('p6', 'aya', '有人想一齊聽舊歌嗎？ #午夜食堂', '7d', 5 * 60 * 60 * 1000, 'midnight'),
]

export function userByHandle(handle: string): User | undefined {
  return USERS.find((user) => user.handle === handle)
}

export function groupById(id: string): Group | undefined {
  return GROUPS.find((group) => group.id === id)
}

export function ttlMs(id: TtlId): number {
  return TTL_OPTIONS.find((item) => item.id === id)?.ms ?? TTL_OPTIONS[1].ms
}
