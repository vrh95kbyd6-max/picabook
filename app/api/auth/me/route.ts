import { currentAccount, json } from '@/lib/http'

export async function GET(request: Request) {
  const account = await currentAccount(request)
  return json({ account })
}
