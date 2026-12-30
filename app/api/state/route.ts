import { json, requireAccount } from '@/lib/http'
import { loadSnapshot } from '@/lib/snapshot'

export async function GET(request: Request) {
  const account = await requireAccount(request)
  if (account instanceof Response) return account
  return json(await loadSnapshot(account.handle))
}
