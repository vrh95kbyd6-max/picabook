import { sql } from './db'
import { newId } from './http'

export function orderedPair(left: string, right: string): [string, string] {
  return left < right ? [left, right] : [right, left]
}

export async function findOrCreateThread(me: string, other: string) {
  const [handleA, handleB] = orderedPair(me, other)
  const existing = await sql<{ id: string }>(
    'select id from dm_threads where handle_a = $1 and handle_b = $2',
    [handleA, handleB],
  )
  if (existing[0]) return existing[0].id
  const id = newId('d')
  try {
    await sql(
      'insert into dm_threads (id, handle_a, handle_b, created_at) values ($1, $2, $3, $4)',
      [id, handleA, handleB, Date.now()],
    )
    return id
  } catch {
    const again = await sql<{ id: string }>(
      'select id from dm_threads where handle_a = $1 and handle_b = $2',
      [handleA, handleB],
    )
    if (!again[0]) throw new Error('dm')
    return again[0].id
  }
}

export async function threadForMember(threadId: string, handle: string) {
  const rows = await sql<{ id: string; handle_a: string; handle_b: string }>(
    'select id, handle_a, handle_b from dm_threads where id = $1 and (handle_a = $2 or handle_b = $2)',
    [threadId, handle],
  )
  return rows[0] ?? null
}
