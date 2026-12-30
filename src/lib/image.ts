export const MAX_IMAGE_BYTES = 1_500_000

export function sniffImage(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

export async function readImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null
  if (file.size > MAX_IMAGE_BYTES) return 'too-large' as const
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniffImage(bytes)
  if (!type) return 'bad-type' as const
  return { bytes, type }
}

export function imageResponse(bytes: Uint8Array, type: string) {
  return new Response(Buffer.from(bytes), {
    headers: {
      'content-type': type,
      'cache-control': 'private, no-store',
    },
  })
}
