import type { ImageSize, StylePack } from './styles.js'

const BACKGROUND_PROMPTS: Record<string, string> = {
  'plain-neutral':
    'Place the subject on a plain neutral light-gray background with no scene or environment.',
  white:
    'Place the subject on a clean plain white background with no scene or environment.',
  parchment:
    'Place the subject on a soft warm parchment / paper-toned background.',
  dark:
    'Place the subject on a plain dark charcoal background with no scene or environment.',
}

export function buildPrompt(opts: {
  pack: StylePack
  subject: string
  background: string
  hasLayout: boolean
  hasStyleRefs: boolean
}): string {
  const parts = [opts.pack.stylePrompt, '']

  if (opts.subject.trim()) {
    parts.push(`Subject / scene details: ${opts.subject.trim()}`, '')
  }

  if (!opts.pack.lockScene) {
    const bg =
      BACKGROUND_PROMPTS[opts.background] ?? BACKGROUND_PROMPTS['plain-neutral']
    parts.push(bg, '')
  }

  if (opts.hasStyleRefs) {
    parts.push(
      'Use the provided reference images to lock the art style (linework, shading, palette, proportions).',
      '',
    )
  }

  if (opts.hasLayout) {
    parts.push(
      opts.hasStyleRefs
        ? 'The last attached image is a layout / composition sketch only — follow its composition and arrangement, but do NOT copy its line quality or style; style must come from the style reference images.'
        : 'The attached image is a layout / composition sketch — follow its composition and arrangement while applying the style described above.',
      '',
    )
  }

  parts.push(
    'Output a single polished illustration. Do not include watermarks, UI chrome, or captions unless the subject asks for text in the image.',
  )

  return parts.join('\n')
}

export function mimeFromPath(p: string): string {
  const lower = p.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  return 'application/octet-stream'
}

export function resolveSize(pack: StylePack): ImageSize {
  return pack.size ?? '1024x1024'
}

export function sizeToAspectRatio(size: ImageSize): string {
  if (size === '1536x1024') return '16:9'
  if (size === '1024x1536') return '9:16'
  return '1:1'
}

export function assertCanGenerate(opts: {
  pack: StylePack
  subject: string
  hasLayout: boolean
}): void {
  const hasStyleRefs = opts.pack.refPaths.length > 0
  if (
    !hasStyleRefs &&
    !opts.hasLayout &&
    !opts.subject.trim() &&
    !opts.pack.lockScene
  ) {
    throw new Error('Subject is required when the style pack has no references')
  }
}
