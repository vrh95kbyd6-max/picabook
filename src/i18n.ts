export type Lang = 'zh' | 'en'

const STORAGE_KEY = 'picabook.lang'

export const copy = {
  zh: {
    htmlLang: 'zh-Hant',
    home: '首頁',
    groups: '群組',
    me: '我',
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
    enter: '進入',
    joined: '已加入',
    join: '加入',
    members: (count: number) => `${count} 位成員`,
    emptyGroupTitle: '未有訊息',
    missingGroupTitle: '搵唔到呢個群組',
    chatPlaceholder: '訊息',
    send: '傳送',
    back: '返回',
    joinToChat: '加入群組先可以發言',
    youLabel: '你',
    latest: '最新',
    register: '註冊',
    login: '登入',
    logout: '登出',
    handleLabel: '用戶名',
    nameLabel: '名稱',
    passwordLabel: '密碼',
    handleError: '用戶名要用 3 至 16 個英文字母、數字或底線',
    takenError: '呢個用戶名已經有人用',
    nameError: '請填名稱',
    passwordError: '密碼最少 6 個字',
    loginError: '用戶名或密碼不正確',
    emptyProfileTitle: '未有仍然生效嘅短句',
    missingUserTitle: '搵唔到呢個人',
    emptyTagTitle: '呢個話題暫時冇內容',
    navAria: '主要導覽',
    langAria: '語言',
    themeAria: '外觀',
    whiteMode: '白色',
    darkMode: '深色',
    minutesLeft: (count: number) => `${count} 分鐘後消失`,
    hoursLeft: (count: number) => `${count} 小時後消失`,
    daysLeft: (count: number) => `${count} 日後消失`,
  },
  en: {
    htmlLang: 'en',
    home: 'Home',
    groups: 'Groups',
    me: 'Me',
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
    enter: 'Open',
    joined: 'Joined',
    join: 'Join',
    members: (count: number) => `${count} members`,
    emptyGroupTitle: 'No messages yet',
    missingGroupTitle: 'Group not found',
    chatPlaceholder: 'Message',
    send: 'Send',
    back: 'Back',
    joinToChat: 'Join the group to send messages',
    youLabel: 'You',
    latest: 'Latest',
    register: 'Sign up',
    login: 'Log in',
    logout: 'Log out',
    handleLabel: 'Username',
    nameLabel: 'Name',
    passwordLabel: 'Password',
    handleError: 'Use 3 to 16 letters, numbers, or underscores',
    takenError: 'That username is taken',
    nameError: 'Enter a name',
    passwordError: 'Password must be at least 6 characters',
    loginError: 'Username or password is incorrect',
    emptyProfileTitle: 'No live posts',
    missingUserTitle: 'Person not found',
    emptyTagTitle: 'Nothing here yet',
    navAria: 'Main navigation',
    langAria: 'Language',
    themeAria: 'Appearance',
    whiteMode: 'White',
    darkMode: 'Dark',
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
