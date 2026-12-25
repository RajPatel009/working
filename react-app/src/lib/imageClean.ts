const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_INPUT_BYTES = 8 * 1024 * 1024 // 8 MB raw camera limit before resize
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024 // 2 MB strict upload cap
const MAX_DIMENSION = 1280

export interface CleanedImage {
  blob: Blob
  dataUrl: string
  width: number
  height: number
  mimeType: 'image/jpeg'
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME.has(file.type)) {
    return 'Please choose a JPG, PNG, or WebP photo.'
  }
  if (file.size <= 0) {
    return 'The selected file is empty.'
  }
  if (file.size > MAX_INPUT_BYTES) {
    return 'Photo is too large (max 8 MB before compression).'
  }
  return null
}

/**
 * Re-encodes an image via HTML canvas to strip all EXIF/GPS metadata
 * and cap dimensions to 1280px for slow mobile data.
 */
export async function stripExifAndResize(file: File): Promise<CleanedImage> {
  const err = validateImageFile(file)
  if (err) {
    throw new Error(err)
  }

  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not read image file.'))
      el.src = bitmapUrl
    })

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.')
    }

    ctx.drawImage(img, 0, 0, width, height)

    let quality = 0.82
    let blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    )

    while (blob && blob.size > MAX_OUTPUT_BYTES && quality > 0.4) {
      quality -= 0.12
      blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      )
    }

    if (!blob || blob.size > MAX_OUTPUT_BYTES) {
      throw new Error('Compressed photo still exceeds 2 MB limit.')
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('Failed to encode cleaned image.'))
      reader.readAsDataURL(blob)
    })

    return {
      blob,
      dataUrl,
      width,
      height,
      mimeType: 'image/jpeg',
    }
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}
