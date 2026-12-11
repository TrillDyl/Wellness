/** Diary photos: shrinking a picked image, and showing stored bytes. */
import { useEffect, useState } from 'preact/hooks'
import { db } from './db'
import { useLive } from './useLive'

/** Longest edge kept when a photo is picked; plenty for a phone screen, small enough for backups. */
export const MAX_PHOTO_PIXELS = 1600

/** Downscales a picked image and re-encodes it as JPEG, like DiaryPhoto.prepare. */
export async function preparePhoto(file: Blob): Promise<Uint8Array | undefined> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return undefined
  }
  const scale = Math.min(1, MAX_PHOTO_PIXELS / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8))
  return blob ? new Uint8Array(await blob.arrayBuffer()) : undefined
}

/** An object URL for a diary entry's photo, or undefined when it has none. */
export function usePhotoURL(entryId: string | undefined): string | undefined {
  const row = useLive(async () => (entryId ? ((await db().photos.get(entryId)) ?? null) : null), [entryId])
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!row) {
      setUrl(undefined)
      return
    }
    const next = URL.createObjectURL(new Blob([row.bytes as BlobPart], { type: 'image/jpeg' }))
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [row])
  return url
}
