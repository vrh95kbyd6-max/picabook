import { currentHandle } from './auth'
import {
  SAMPLE_HANDLES,
  SAMPLE_MESSAGE_IDS,
  SAMPLE_POST_IDS,
  SEED_MESSAGES,
  SEED_POSTS,
  ttlMs,
} from './data'
import type { ChatMessage, Comment, Notice, NoticeKind, Post, TtlId } from './types'

const STORAGE_KEY = 'picabook.v4'
const LEGACY_KEYS = ['picabook.v3', 'picabook.v2']

type FollowEdge = {
  follower: string
  following: string
}

type StoredState = {
  posts: Post[]
  joinedGroupIds: string[]
  messages: ChatMessage[]
  comments: Comment[]
  follows: FollowEdge[]
  notices: Notice[]
}

function defaultState(): StoredState {
  return {
    posts: SEED_POSTS,
    joinedGroupIds: [],
    messages: SEED_MESSAGES,
    comments: [],
    follows: [],
    notices: [],
  }
}

function readState(): StoredState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      LEGACY_KEYS.map((key) => localStorage.getItem(key)).find(Boolean) ??
      null
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<StoredState>
    if (!Array.isArray(parsed.posts) || !Array.isArray(parsed.joinedGroupIds)) {
      return defaultState()
    }
    const cleaned: StoredState = {
      posts: parsed.posts.filter(
        (post) => !SAMPLE_POST_IDS.has(post.id) && !SAMPLE_HANDLES.has(post.authorHandle),
      ),
      joinedGroupIds: parsed.joinedGroupIds,
      messages: (Array.isArray(parsed.messages) ? parsed.messages : SEED_MESSAGES).filter(
        (message) =>
          !SAMPLE_MESSAGE_IDS.has(message.id) && !SAMPLE_HANDLES.has(message.authorHandle),
      ),
      comments: (Array.isArray(parsed.comments) ? parsed.comments : []).filter(
        (comment) =>
          !SAMPLE_POST_IDS.has(comment.postId) && !SAMPLE_HANDLES.has(comment.authorHandle),
      ),
      follows: (Array.isArray(parsed.follows) ? parsed.follows : []).filter(
        (edge) => !SAMPLE_HANDLES.has(edge.follower) && !SAMPLE_HANDLES.has(edge.following),
      ),
      notices: (Array.isArray(parsed.notices) ? parsed.notices : []).filter(
        (notice) =>
          !SAMPLE_HANDLES.has(notice.fromHandle) &&
          !SAMPLE_HANDLES.has(notice.toHandle) &&
          (!notice.postId || !SAMPLE_POST_IDS.has(notice.postId)),
      ),
    }
    if (!localStorage.getItem(STORAGE_KEY)) writeState(cleaned)
    return cleaned
  } catch {
    return defaultState()
  }
}

function writeState(state: StoredState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function addNotice(
  state: StoredState,
  input: { toHandle: string; fromHandle: string; kind: NoticeKind; postId?: string },
) {
  if (!input.toHandle || input.toHandle === input.fromHandle) return
  state.notices.unshift({
    id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    toHandle: input.toHandle,
    fromHandle: input.fromHandle,
    kind: input.kind,
    postId: input.postId,
    createdAt: Date.now(),
    read: false,
  })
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

export function loadComments(): Comment[] {
  return readState().comments.sort((a, b) => a.createdAt - b.createdAt)
}

export function loadFollows(): FollowEdge[] {
  return readState().follows
}

export function loadNotices(): Notice[] {
  const handle = currentHandle()
  return readState()
    .notices.filter((notice) => notice.toHandle === handle)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export function createPost(input: {
  body: string
  ttl: TtlId
  groupId: string | null
}): Post {
  const now = Date.now()
  const authorHandle = currentHandle()
  const post: Post = {
    id: `p-${now}-${Math.random().toString(36).slice(2, 8)}`,
    authorHandle,
    body: input.body.trim(),
    createdAt: now,
    expiresAt: now + ttlMs(input.ttl),
    ttl: input.ttl,
    groupId: input.groupId,
    likedBy: [],
  }
  const state = readState()
  const mentions = [...post.body.matchAll(/@([\w]+)/g)].map((match) => match[1])
  for (const handle of mentions) {
    addNotice(state, { toHandle: handle, fromHandle: authorHandle, kind: 'mention', postId: post.id })
  }
  writeState({ ...state, posts: [post, ...state.posts] })
  return post
}

export function deletePost(postId: string) {
  const state = readState()
  const post = state.posts.find((item) => item.id === postId)
  if (!post || post.authorHandle !== currentHandle()) return
  writeState({
    ...state,
    posts: state.posts.filter((item) => item.id !== postId),
    comments: state.comments.filter((comment) => comment.postId !== postId),
  })
}

export function toggleLike(postId: string): Post[] {
  const handle = currentHandle()
  const state = readState()
  const posts = state.posts.map((post) => {
    if (post.id !== postId) return post
    const likedBy = post.likedBy ?? []
    const liked = likedBy.includes(handle)
    if (!liked) {
      addNotice(state, {
        toHandle: post.authorHandle,
        fromHandle: handle,
        kind: 'like',
        postId,
      })
    }
    return {
      ...post,
      likedBy: liked ? likedBy.filter((item) => item !== handle) : [...likedBy, handle],
    }
  })
  writeState({ ...state, posts })
  return posts.filter((post) => post.expiresAt > Date.now()).sort((a, b) => b.createdAt - a.createdAt)
}

export function addComment(postId: string, body: string): Comment[] {
  const text = body.trim()
  if (!text) return loadComments()
  const state = readState()
  const post = state.posts.find((item) => item.id === postId)
  const comment: Comment = {
    id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    postId,
    authorHandle: currentHandle(),
    body: text.slice(0, 120),
    createdAt: Date.now(),
  }
  if (post) {
    addNotice(state, {
      toHandle: post.authorHandle,
      fromHandle: comment.authorHandle,
      kind: 'comment',
      postId,
    })
  }
  writeState({ ...state, comments: [...state.comments, comment] })
  return loadComments()
}

export function toggleFollow(handle: string): FollowEdge[] {
  const follower = currentHandle()
  if (!follower || follower === handle) return loadFollows()
  const state = readState()
  const exists = state.follows.some(
    (edge) => edge.follower === follower && edge.following === handle,
  )
  const follows = exists
    ? state.follows.filter((edge) => !(edge.follower === follower && edge.following === handle))
    : [...state.follows, { follower, following: handle }]
  if (!exists) {
    addNotice(state, { toHandle: handle, fromHandle: follower, kind: 'follow' })
  }
  writeState({ ...state, follows })
  return follows
}

export function markNoticesRead() {
  const handle = currentHandle()
  const state = readState()
  writeState({
    ...state,
    notices: state.notices.map((notice) =>
      notice.toHandle === handle ? { ...notice, read: true } : notice,
    ),
  })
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
