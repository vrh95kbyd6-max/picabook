import { sql } from './db'

type UserRow = { handle: string; name: string; bio: string; accent: string }
type PostRow = {
  id: string
  author_handle: string
  body: string
  created_at: string | number
  expires_at: string | number
  ttl: string
  group_id: string | null
}
type MessageRow = {
  id: string
  group_id: string
  author_handle: string
  body: string
  created_at: string | number
}
type CommentRow = {
  id: string
  post_id: string
  author_handle: string
  body: string
  created_at: string | number
}
type FollowRow = { follower: string; following: string }
type NoticeRow = {
  id: string
  to_handle: string
  from_handle: string
  kind: string
  post_id: string | null
  created_at: string | number
  read: boolean
}
type MemberRow = { group_id: string; handle: string }
type LikeRow = { post_id: string; handle: string }

function stamp(value: string | number) {
  return Number(value)
}

export async function loadSnapshot(handle: string) {
  const now = Date.now()
  const [users, posts, likes, comments, messages, members, follows, notices, joined] = await Promise.all([
    sql<UserRow>('select handle, name, bio, accent from accounts order by created_at asc'),
    sql<PostRow>(
      'select id, author_handle, body, created_at, expires_at, ttl, group_id from posts where expires_at > $1 order by created_at desc',
      [now],
    ),
    sql<LikeRow>('select post_id, handle from likes'),
    sql<CommentRow>('select id, post_id, author_handle, body, created_at from comments order by created_at asc'),
    sql<MessageRow>(
      'select id, group_id, author_handle, body, created_at from messages order by created_at asc',
    ),
    sql<MemberRow>('select group_id, handle from group_members'),
    sql<FollowRow>('select follower, following from follows'),
    sql<NoticeRow>(
      'select id, to_handle, from_handle, kind, post_id, created_at, read from notices where to_handle = $1 order by created_at desc',
      [handle],
    ),
    sql<{ group_id: string }>('select group_id from group_members where handle = $1', [handle]),
  ])

  const likedBy = new Map<string, string[]>()
  for (const like of likes) {
    const list = likedBy.get(like.post_id) ?? []
    list.push(like.handle)
    likedBy.set(like.post_id, list)
  }
  const liveIds = new Set(posts.map((post) => post.id))

  return {
    users: users.map((user) => ({
      handle: user.handle,
      name: user.name,
      nameEn: user.name,
      bio: user.bio,
      bioEn: user.bio,
      accent: user.accent,
    })),
    posts: posts.map((post) => ({
      id: post.id,
      authorHandle: post.author_handle,
      body: post.body,
      createdAt: stamp(post.created_at),
      expiresAt: stamp(post.expires_at),
      ttl: post.ttl,
      groupId: post.group_id,
      likedBy: likedBy.get(post.id) ?? [],
    })),
    comments: comments
      .filter((comment) => liveIds.has(comment.post_id))
      .map((comment) => ({
        id: comment.id,
        postId: comment.post_id,
        authorHandle: comment.author_handle,
        body: comment.body,
        createdAt: stamp(comment.created_at),
      })),
    messages: messages.map((message) => ({
      id: message.id,
      groupId: message.group_id,
      authorHandle: message.author_handle,
      body: message.body,
      createdAt: stamp(message.created_at),
    })),
    members: members,
    joinedGroupIds: joined.map((row) => row.group_id),
    follows,
    notices: notices.map((notice) => ({
      id: notice.id,
      toHandle: notice.to_handle,
      fromHandle: notice.from_handle,
      kind: notice.kind,
      postId: notice.post_id ?? undefined,
      createdAt: stamp(notice.created_at),
      read: notice.read,
    })),
  }
}
