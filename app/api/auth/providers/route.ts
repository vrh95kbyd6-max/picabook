import { appleConfigured, googleConfigured, localPreview, mailConfigured } from '@/lib/accounts'
import { json } from '@/lib/http'

export async function GET() {
  return json({
    google: googleConfigured(),
    apple: appleConfigured(),
    email: true,
    localEmailPreview: localPreview() && !mailConfigured(),
  })
}
