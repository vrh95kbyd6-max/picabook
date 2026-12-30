import type { ReactNode } from 'react'

const TOKEN = /([#@][\w\u4e00-\u9fff]+)/g

type RichTextProps = {
  text: string
  onTag: (tag: string) => void
  onMention: (handle: string) => void
}

export function RichText({ text, onTag, onMention }: RichTextProps) {
  const parts = text.split(TOKEN)
  const nodes: ReactNode[] = parts.map((part, index) => {
    if (part.startsWith('#') && part.length > 1) {
      const tag = part.slice(1)
      return (
        <button
          key={`${part}-${index}`}
          type="button"
          className="token token-tag"
          onClick={() => onTag(tag)}
        >
          {part}
        </button>
      )
    }
    if (part.startsWith('@') && part.length > 1) {
      const handle = part.slice(1)
      return (
        <button
          key={`${part}-${index}`}
          type="button"
          className="token token-mention"
          onClick={() => onMention(handle)}
        >
          {part}
        </button>
      )
    }
    return <span key={`${part}-${index}`}>{part}</span>
  })
  return <p className="post-body">{nodes}</p>
}
