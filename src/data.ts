import type { Lang } from './i18n'
import type { ChatMessage, Group, Post, TtlId, User } from './types'

export const MAX_CHAT_LENGTH = 500

export const MAX_POST_LENGTH = 60

export const TTL_OPTIONS: { id: TtlId; ms: number }[] = [
  { id: '1h', ms: 60 * 60 * 1000 },
  { id: '1d', ms: 24 * 60 * 60 * 1000 },
  { id: '7d', ms: 7 * 24 * 60 * 60 * 1000 },
]

export const ME_HANDLE = 'you'

export const USERS: User[] = [
  {
    handle: 'you',
    name: '你',
    nameEn: 'You',
    bio: '今晚想講少少嘢，講完就散。',
    bioEn: 'A few words for tonight, then they fade.',
    accent: '#ff8a6a',
  },
  {
    handle: 'mina',
    name: 'Mina',
    nameEn: 'Mina',
    bio: '夜更攝影師，專收街燈同玻璃反光。',
    bioEn: 'Night photographer, collecting street lamps and glass glare.',
    accent: '#7ee0c6',
  },
  {
    handle: 'kenji',
    name: 'Kenji',
    nameEn: 'Kenji',
    bio: '讀書會主持，筆記寫完就撕。',
    bioEn: 'Book-club host. Notes get torn up when they are done.',
    accent: '#f0c36a',
  },
  {
    handle: 'aya',
    name: 'Aya',
    nameEn: 'Aya',
    bio: '週末先出沒，平日靜靜雞聽歌。',
    bioEn: 'Mostly around on weekends. Weekdays are for quiet songs.',
    accent: '#9bb7ff',
  },
]

export const GROUPS: Group[] = [
  {
    id: 'midnight',
    name: '午夜食堂',
    nameEn: 'Midnight Kitchen',
    blurb: '收工之後仲想傾兩句嘅人。',
    blurbEn: 'For people who still want two sentences after work.',
    memberHandles: ['you', 'mina', 'aya'],
  },
  {
    id: 'streets',
    name: '香港街拍',
    nameEn: 'Hong Kong Streets',
    blurb: '分享一格畫面，唔使長篇大論。',
    blurbEn: 'Share one frame. No long captions needed.',
    memberHandles: ['mina', 'kenji'],
  },
  {
    id: 'pages',
    name: '讀書會',
    nameEn: 'Book Club',
    blurb: '一句讀後感，過期就冇。',
    blurbEn: 'One line after a book, then it is gone.',
    memberHandles: ['you', 'kenji', 'aya'],
  },
]

const now = Date.now()

function seedPost(
  id: string,
  authorHandle: string,
  body: string,
  bodyEn: string,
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
    bodyEn,
    createdAt,
    expiresAt: createdAt + (option?.ms ?? TTL_OPTIONS[1].ms),
    ttl,
    groupId,
  }
}

export const SEED_POSTS: Post[] = [
  seedPost(
    'p1',
    'mina',
    '中環天橋玻璃反光，今晚好似另一個城市。 #街拍 @kenji',
    'Glass on the Central footbridge makes tonight feel like another city. #streets @kenji',
    '1d',
    40 * 60 * 1000,
    'streets',
  ),
  seedPost(
    'p2',
    'kenji',
    '讀到一半先發現，真正想講嘅係孤獨。 #讀書會',
    'Halfway through, I realised the real subject was loneliness. #books',
    '7d',
    3 * 60 * 60 * 1000,
    'pages',
  ),
  seedPost(
    'p3',
    'aya',
    '收工先食到碗雲吞麵，熱氣都係安慰。 #午夜食堂 @mina',
    'Wonton noodles after work. The steam itself is comfort. #midnight @mina',
    '1h',
    12 * 60 * 1000,
    'midnight',
  ),
  seedPost(
    'p4',
    'you',
    '寫低一句，等佢自己消失。 #夜記',
    'Write one line and let it disappear on its own. #night',
    '1d',
    20 * 60 * 1000,
    null,
  ),
  seedPost(
    'p5',
    'mina',
    '雨後電車軌反光，顏色比白天乾淨。 #街拍',
    'After rain, the tram tracks shine cleaner than daylight. #streets',
    '1d',
    80 * 60 * 1000,
    'streets',
  ),
  seedPost(
    'p6',
    'aya',
    '有人想一齊聽舊歌嗎？ #午夜食堂',
    'Anyone want to listen to old songs together? #midnight',
    '7d',
    5 * 60 * 60 * 1000,
    'midnight',
  ),
]

function seedMessage(
  id: string,
  groupId: string,
  authorHandle: string,
  body: string,
  bodyEn: string,
  ageMs: number,
): ChatMessage {
  return {
    id,
    groupId,
    authorHandle,
    body,
    bodyEn,
    createdAt: now - ageMs,
  }
}

export const SEED_MESSAGES: ChatMessage[] = [
  seedMessage('m1', 'midnight', 'mina', '收工未？我喺樓下。', 'Off work yet? I am downstairs.', 52 * 60 * 1000),
  seedMessage('m2', 'midnight', 'aya', '等我十分鐘，想食雲吞麵。', 'Give me ten minutes. I want wonton noodles.', 46 * 60 * 1000),
  seedMessage('m3', 'midnight', 'you', '好，我哋喺轉角等你。', 'Sure, we will wait at the corner.', 41 * 60 * 1000),
  seedMessage('m4', 'midnight', 'mina', '到咗記得講聲。', 'Text when you arrive.', 38 * 60 * 1000),
  seedMessage('m5', 'pages', 'kenji', '今晚讀邊一章？', 'Which chapter are we reading tonight?', 3 * 60 * 60 * 1000),
  seedMessage('m6', 'pages', 'aya', '第三章，我劃咗兩句。', 'Chapter three. I marked two lines.', 2.6 * 60 * 60 * 1000),
  seedMessage('m7', 'pages', 'you', '我遲啲到，先睇筆記。', 'I will join later. Reading the notes first.', 2.2 * 60 * 60 * 1000),
  seedMessage('m8', 'streets', 'mina', '雨停之前中環天橋好靚。', 'The Central footbridge looks good before the rain stops.', 90 * 60 * 1000),
  seedMessage('m9', 'streets', 'kenji', '我帶咗菲林機，等陣見。', 'I brought the film camera. See you soon.', 70 * 60 * 1000),
]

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
