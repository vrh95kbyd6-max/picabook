import { ME_HANDLE, SEED_POSTS, ttlMs } from './data'
import type { Post, TtlId } from './types'

const STORAGE_KEY = 'picabook.v1'

type StoredState = {
  posts: Post[]
  joinedGroupIds: string[]
}

function defaultState(): StoredState {
  return {
    posts: SEED_POSTS,
    joinedGroupIds: ['midnight', 'pages'],
  }
}

function readState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as StoredState
    if (!Array.isArray(parsed.posts) || !Array.isArray(parsed.joinedGroupIds)) {
      return defaultState()
    }
    return parsed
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

export function createPost(input: {
  body: string
  ttl: TtlId
  groupId: string | null
}): Post {
  const now = Date.now()
  const post: Post = {
    id: `p-${now}-${Math.random().toString(36).slice(2, 8)}`,
    authorHandle: ME_HANDLE,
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

export function toggleGroup(groupId: string): string[] {
  const state = readState()
  const joined = state.joinedGroupIds.includes(groupId)
    ? state.joinedGroupIds.filter((id) => id !== groupId)
    : [...state.joinedGroupIds, groupId]
  writeState({ ...state, joinedGroupIds: joined })
  return joined
}
