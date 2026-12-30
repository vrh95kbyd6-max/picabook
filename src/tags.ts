export function extractTags(text: string): string[] {
  return [...text.matchAll(/#([\w\u4e00-\u9fff]+)/g)].map((match) => match[1])
}
