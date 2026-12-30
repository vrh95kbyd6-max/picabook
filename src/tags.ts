import type { Lang } from './i18n'

const TAG_GROUPS = [
  ['街拍', 'streets'],
  ['讀書會', 'books'],
  ['午夜食堂', 'midnight'],
  ['夜記', 'night'],
] as const

export function extractTags(text: string): string[] {
  return [...text.matchAll(/#([\w\u4e00-\u9fff]+)/g)].map((match) => match[1])
}

function aliasGroup(tag: string): string[] {
  const found = TAG_GROUPS.find((group) =>
    group.some((item) => item.toLowerCase() === tag.toLowerCase()),
  )
  return found ? [...found] : [tag]
}

export function tagsMatch(left: string, right: string): boolean {
  const group = aliasGroup(left)
  return group.some((item) => item.toLowerCase() === right.toLowerCase())
}

export function displayTag(tag: string, lang: Lang): string {
  const group = TAG_GROUPS.find((items) =>
    items.some((item) => item.toLowerCase() === tag.toLowerCase()),
  )
  if (!group) return tag
  return lang === 'en' ? group[1] : group[0]
}
