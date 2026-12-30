import { sql } from './db'

type UserRow = {
  handle: string
  name: string
  bio: string
  accent: string
  has_avatar: boolean
  avatar_rev: string | number | null
}
type PostRow = {
  id: string
  author_handle: string
  body: string
  created_at: string | number
  expires_at: string | number
  ttl: string
  group_id: string | null
  has_photo: boolean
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
  const [users, posts, likes, comments, messages, members, follows, notices, joined, threads, dmMessages, notes] =
    await Promise.all([
    sql<UserRow>(
      'select handle, name, bio, accent, (avatar is not null) as has_avatar, avatar_rev from accounts order by created_at asc',
    ),
    sql<PostRow>(
      `select id, author_handle, body, created_at, expires_at, ttl, group_id, (photo is not null) as has_photo
       from posts
       where expires_at > $1
         and (
           group_id is null
           or group_id in (select group_id from group_members where handle = $2)
         )
       order by created_at desc`,
      [now, handle],
    ),
    sql<LikeRow>(
      `select l.post_id, l.handle
       from likes l
       join posts p on p.id = l.post_id
       where p.expires_at > $1
         and (
           p.group_id is null
           or p.group_id in (select group_id from group_members where handle = $2)
         )`,
      [now, handle],
    ),
    sql<CommentRow>(
      `select c.id, c.post_id, c.author_handle, c.body, c.created_at
       from comments c
       join posts p on p.id = c.post_id
       where p.expires_at > $1
         and (
           p.group_id is null
           or p.group_id in (select group_id from group_members where handle = $2)
         )
       order by c.created_at asc`,
      [now, handle],
    ),
    sql<MessageRow>(
      `select id, group_id, author_handle, body, created_at
       from messages
       where group_id in (select group_id from group_members where handle = $1)
       order by created_at asc`,
      [handle],
    ),
    sql<MemberRow>('select group_id, handle from group_members'),
    sql<FollowRow>('select follower, following from follows'),
    sql<NoticeRow>(
      'select id, to_handle, from_handle, kind, post_id, created_at, read from notices where to_handle = $1 order by created_at desc',
      [handle],
    ),
    sql<{ group_id: string }>('select group_id from group_members where handle = $1', [handle]),
    sql<{ id: string; handle_a: string; handle_b: string; created_at: string | number }>(
      'select id, handle_a, handle_b, created_at from dm_threads where handle_a = $1 or handle_b = $1',
      [handle],
    ),
    sql<{
      id: string
      thread_id: string
      author_handle: string
      body: string
      created_at: string | number
    }>(
      `select m.id, m.thread_id, m.author_handle, m.body, m.created_at
       from dm_messages m
       join dm_threads t on t.id = m.thread_id
       where t.handle_a = $1 or t.handle_b = $1
       order by m.created_at asc`,
      [handle],
    ),
    sql<{ handle: string; body: string; expires_at: string | number }>(
      `select n.handle, n.body, n.expires_at
       from notes n
       where n.expires_at > $1
         and (
           n.handle = $2
           or exists (select 1 from follows f where f.follower = $2 and f.following = n.handle)
         )`,
      [now, handle],
    ),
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
      avatarUrl: user.has_avatar
        ? `/api/avatars/${encodeURIComponent(user.handle)}?v=${user.avatar_rev ?? 0}`
        : undefined,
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
      photoUrl: post.has_photo ? `/api/posts/${encodeURIComponent(post.id)}/photo` : undefined,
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
    notes: notes.map((note) => ({
      handle: note.handle,
      body: note.body,
      expiresAt: stamp(note.expires_at),
    })),
    threads: threads.map((thread) => ({
      id: thread.id,
      handle: thread.handle_a === handle ? thread.handle_b : thread.handle_a,
      createdAt: stamp(thread.created_at),
    })),
    dmMessages: dmMessages.map((message) => ({
      id: message.id,
      threadId: message.thread_id,
      authorHandle: message.author_handle,
      body: message.body,
      createdAt: stamp(message.created_at),
    })),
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
