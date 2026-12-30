export type Lang = 'zh' | 'en'

const STORAGE_KEY = 'picabook.lang'

export const copy = {
  zh: {
    htmlLang: 'zh-Hant',
    tagline: '短句，過期就散',
    home: '首頁',
    groups: '群組',
    me: '我',
    tonightWall: '今晚牆',
    profile: '個人主頁',
    sampleNote: '樣本資料只存在呢部瀏覽器。',
    composerTitle: '講一句就好',
    composerHint: '最多 60 字，時間到就消失。',
    composerLabel: '貼文內容',
    composerPlaceholder: '例如：今晚月色好靚 #夜記 @mina',
    composerAria: '發佈短句',
    ttlAria: '消失時間',
    ttl1h: '1 小時',
    ttl1d: '1 日',
    ttl7d: '7 日',
    publish: '發佈',
    trending: '熱門話題',
    noTags: '暫時未有話題。',
    people: '而家喺度',
    emptyWallTitle: '牆暫時係空嘅',
    emptyWallBody: '寫低第一句，等佢慢慢消失。',
    enter: '進入',
    joined: '已加入',
    join: '加入',
    members: (count: number) => `${count} 位成員`,
    groupEyebrow: '群組',
    emptyGroupTitle: '呢個群組仲未有短句',
    emptyGroupBody: '成為第一個開口嘅人。',
    missingGroupTitle: '搵唔到呢個群組',
    missingGroupBody: '返回群組列表再試。',
    postsLeft: (count: number) => `${count} 則仍在牆上`,
    emptyProfileTitle: '未有仍然生效嘅短句',
    emptyProfileBody: '過期嘅內容已經離開呢頁。',
    missingUserTitle: '搵唔到呢個人',
    missingUserBody: '可能用戶名寫錯咗。',
    tagEyebrow: '話題',
    tagCount: (count: number) => `${count} 則仍然生效嘅短句`,
    emptyTagTitle: '呢個話題暫時冇內容',
    emptyTagBody: '試吓其他 # 標籤。',
    navAria: '主要導覽',
    langAria: '語言',
    minutesLeft: (count: number) => `${count} 分鐘後消失`,
    hoursLeft: (count: number) => `${count} 小時後消失`,
    daysLeft: (count: number) => `${count} 日後消失`,
  },
  en: {
    htmlLang: 'en',
    tagline: 'Short notes that fade',
    home: 'Home',
    groups: 'Groups',
    me: 'Me',
    tonightWall: 'Tonight',
    profile: 'Profile',
    sampleNote: 'Sample data stays in this browser only.',
    composerTitle: 'Say one line',
    composerHint: 'Up to 60 characters. Then it disappears.',
    composerLabel: 'Post text',
    composerPlaceholder: 'e.g. Moonlight looks good tonight #night @mina',
    composerAria: 'Publish a short post',
    ttlAria: 'Disappear after',
    ttl1h: '1 hour',
    ttl1d: '1 day',
    ttl7d: '7 days',
    publish: 'Post',
    trending: 'Trending',
    noTags: 'No topics yet.',
    people: 'Here now',
    emptyWallTitle: 'The wall is empty',
    emptyWallBody: 'Write the first line and let it fade.',
    enter: 'Open',
    joined: 'Joined',
    join: 'Join',
    members: (count: number) => `${count} members`,
    groupEyebrow: 'Group',
    emptyGroupTitle: 'This group is quiet',
    emptyGroupBody: 'Be the first to leave a line.',
    missingGroupTitle: 'Group not found',
    missingGroupBody: 'Go back to the group list and try again.',
    postsLeft: (count: number) => `${count} still on the wall`,
    emptyProfileTitle: 'No live posts',
    emptyProfileBody: 'Expired notes have already left this page.',
    missingUserTitle: 'Person not found',
    missingUserBody: 'The handle may be mistyped.',
    tagEyebrow: 'Topic',
    tagCount: (count: number) => `${count} live posts`,
    emptyTagTitle: 'Nothing here yet',
    emptyTagBody: 'Try another # tag.',
    navAria: 'Main navigation',
    langAria: 'Language',
    minutesLeft: (count: number) => `Gone in ${count} min`,
    hoursLeft: (count: number) => `Gone in ${count} hr`,
    daysLeft: (count: number) => `Gone in ${count} day${count === 1 ? '' : 's'}`,
  },
} as const

export type Copy = (typeof copy)[Lang]

export function loadLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'zh') return stored
  } catch {
    // Ignore storage errors and fall back to Chinese.
  }
  return 'zh'
}

export function saveLang(lang: Lang) {
  localStorage.setItem(STORAGE_KEY, lang)
}

export function remainingLabel(expiresAt: number, now: number, lang: Lang): string {
  const text = copy[lang]
  const ms = Math.max(0, expiresAt - now)
  const minutes = Math.ceil(ms / 60000)
  if (minutes < 60) return text.minutesLeft(minutes)
  const hours = Math.ceil(minutes / 60)
  if (hours < 24) return text.hoursLeft(hours)
  const days = Math.ceil(hours / 24)
  return text.daysLeft(days)
}
