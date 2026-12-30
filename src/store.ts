import { api } from './api'
import { replaceKnownUsers } from './data'
import type { ChatMessage, Comment, DmMessage, DmThread, Note, Notice, Post, TtlId, User } from './types'

export type FollowEdge = {
  follower: string
  following: string
}

export type Snapshot = {
  users: User[]
  posts: Post[]
  comments: Comment[]
  messages: ChatMessage[]
  members: { group_id: string; handle: string }[]
  joinedGroupIds: string[]
  follows: FollowEdge[]
  notices: Notice[]
  threads: DmThread[]
  dmMessages: DmMessage[]
  notes: Note[]
}

export async function loadSnapshot(): Promise<Snapshot> {
  const snapshot = await api<Snapshot>('/api/state')
  replaceKnownUsers(snapshot.users)
  return snapshot
}

export async function createPost(input: {
  body: string
  ttl: TtlId
  groupId: string | null
  photo?: File | null
}) {
  const form = new FormData()
  form.set('body', input.body)
  form.set('ttl', input.ttl)
  form.set('groupId', input.groupId ?? '')
  if (input.photo) form.set('photo', input.photo)
  await api('/api/posts', { method: 'POST', body: form })
}

export async function uploadAvatar(photo: File) {
  const form = new FormData()
  form.set('photo', photo)
  await api('/api/profile/avatar', { method: 'POST', body: form })
}

export async function saveNote(body: string) {
  await api('/api/notes', { method: 'POST', body: JSON.stringify({ body }) })
}

export async function clearNote() {
  await api('/api/notes', { method: 'DELETE' })
}

export async function deletePost(postId: string) {
  await api(`/api/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' })
}

export async function toggleLike(postId: string) {
  await api(`/api/posts/${encodeURIComponent(postId)}/like`, { method: 'POST' })
}

export async function addComment(postId: string, body: string) {
  await api(`/api/posts/${encodeURIComponent(postId)}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
}

export async function toggleFollow(handle: string) {
  await api('/api/follows', { method: 'POST', body: JSON.stringify({ handle }) })
}

export async function markNoticesRead() {
  await api('/api/notices/read', { method: 'POST' })
}

export async function sendChatMessage(groupId: string, body: string) {
  await api('/api/messages', { method: 'POST', body: JSON.stringify({ groupId, body }) })
}

export async function toggleGroup(groupId: string) {
  await api('/api/groups', { method: 'POST', body: JSON.stringify({ groupId }) })
}

export async function startDm(handle: string) {
  return api<{ id: string; handle: string }>('/api/dms', {
    method: 'POST',
    body: JSON.stringify({ handle }),
  })
}

export async function sendDm(threadId: string, body: string) {
  await api('/api/dms/messages', { method: 'POST', body: JSON.stringify({ threadId, body }) })
}
