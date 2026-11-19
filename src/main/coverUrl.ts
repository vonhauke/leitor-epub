export function coverDataUrl(cover: Buffer | null): string | null {
  if (!cover) return null
  let mime = 'image/jpeg'
  if (cover.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) mime = 'image/png'
  else if (cover.subarray(0, 3).toString('latin1') === 'GIF') mime = 'image/gif'
  else if (cover.subarray(8, 12).toString('latin1') === 'WEBP') mime = 'image/webp'
  return `data:${mime};base64,${cover.toString('base64')}`
}
