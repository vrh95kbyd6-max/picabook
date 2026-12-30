import { withTransaction } from './db'

export async function renameHandle(from: string, to: string) {
  await withTransaction(async (query) => {
    const rows = await query<{
      name: string
      bio: string
      accent: string
      salt: string
      password_hash: string
      email: string | null
      google_sub: string | null
      apple_sub: string | null
      avatar: Uint8Array | null
      avatar_type: string | null
      avatar_rev: string | number | null
      created_at: string
    }>(
      `select name, bio, accent, salt, password_hash, email, google_sub, apple_sub, avatar, avatar_type, avatar_rev, created_at
       from accounts where handle = $1`,
      [from],
    )
    const account = rows[0]
    if (!account) throw new Error('missing')
    await query(
      'update accounts set email = null, google_sub = null, apple_sub = null where handle = $1',
      [from],
    )
    await query(
      `insert into accounts
        (handle, name, bio, accent, salt, password_hash, email, google_sub, apple_sub, avatar, avatar_type, avatar_rev, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        to,
        account.name,
        account.bio,
        account.accent,
        account.salt,
        account.password_hash,
        account.email,
        account.google_sub,
        account.apple_sub,
        account.avatar,
        account.avatar_type,
        account.avatar_rev,
        account.created_at,
      ],
    )
    await query('update sessions set handle = $1 where handle = $2', [to, from])
    await query('update posts set author_handle = $1 where author_handle = $2', [to, from])
    await query('update likes set handle = $1 where handle = $2', [to, from])
    await query('update comments set author_handle = $1 where author_handle = $2', [to, from])
    await query('update messages set author_handle = $1 where author_handle = $2', [to, from])
    await query('update group_members set handle = $1 where handle = $2', [to, from])
    await query('update follows set follower = $1 where follower = $2', [to, from])
    await query('update follows set following = $1 where following = $2', [to, from])
    await query('update notices set to_handle = $1 where to_handle = $2', [to, from])
    await query('update notices set from_handle = $1 where from_handle = $2', [to, from])
    await query('update dm_threads set handle_a = $1 where handle_a = $2', [to, from])
    await query('update dm_threads set handle_b = $1 where handle_b = $2', [to, from])
    await query('update dm_messages set author_handle = $1 where author_handle = $2', [to, from])
    await query('update notes set handle = $1 where handle = $2', [to, from])
    await query('delete from accounts where handle = $1', [from])
  })
}
