import { currentHandle } from './auth'
import { SEED_MESSAGES, SEED_POSTS, ttlMs } from './data'
import type { ChatMessage, Post, TtlId } from './types'

const STORAGE_KEY = 'picabook.v2'

type StoredState = {
  posts: Post[]
  joinedGroupIds: string[]
  messages: ChatMessage[]
}

function defaultState(): StoredState {
  return {
    posts: SEED_POSTS,
    joinedGroupIds: ['midnight', 'pages'],
    messages: SEED_MESSAGES,
  }
}

function readState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<StoredState>
    if (!Array.isArray(parsed.posts) || !Array.isArray(parsed.joinedGroupIds)) {
      return defaultState()
    }
    return {
      posts: parsed.posts,
      joinedGroupIds: parsed.joinedGroupIds,
      messages: Array.isArray(parsed.messages) ? parsed.messages : SEED_MESSAGES,
    }
  } catch {
    return defaultState()
  }
}

function writeState(state: StoredState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function loadLivePosts(now = Date.now()): Post[] {
  const state = readState()
  const live = state.posts.filter((post) => post.expiresAt > now)
  if (live.length !== state.posts.length) {
    writeState({ ...state, posts: live })
  }
  return live.sort((a, b) => b.createdAt - a.createdAt)
}

export function loadJoinedGroupIds(): string[] {
  return readState().joinedGroupIds
}

export function loadMessages(): ChatMessage[] {
  return readState().messages.sort((a, b) => a.createdAt - b.createdAt)
}

export function createPost(input: {
  body: string
  ttl: TtlId
  groupId: string | null
}): Post {
  const now = Date.now()
  const post: Post = {
    id: `p-${now}-${Math.random().toString(36).slice(2, 8)}`,
    authorHandle: currentHandle(),
    body: input.body.trim(),
    createdAt: now,
    expiresAt: now + ttlMs(input.ttl),
    ttl: input.ttl,
    groupId: input.groupId,
  }
  const state = readState()
  writeState({ ...state, posts: [post, ...state.posts] })
  return post
}

export function sendChatMessage(groupId: string, body: string): ChatMessage {
  const message: ChatMessage = {
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    groupId,
    authorHandle: currentHandle(),
    body: body.trim(),
    createdAt: Date.now(),
  }
  const state = readState()
  writeState({ ...state, messages: [...state.messages, message] })
  return message
}

export function toggleGroup(groupId: string): string[] {
  const state = readState()
  const joined = state.joinedGroupIds.includes(groupId)
    ? state.joinedGroupIds.filter((id) => id !== groupId)
    : [...state.joinedGroupIds, groupId]
  writeState({ ...state, joinedGroupIds: joined })
  return joined
}
