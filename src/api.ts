export type StyleSource = 'builtin' | 'mine'

export type ImageModel =
  | 'gpt-image-2'
  | 'gemini-2.5-flash-image'
  | 'gemini-3-pro-image'

export const IMAGE_MODEL_OPTIONS: { id: ImageModel; label: string }[] = [
  { id: 'gpt-image-2', label: 'OpenAI gpt-image-2' },
  { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image' },
  { id: 'gemini-3-pro-image', label: 'Gemini 3 Pro Image' },
]

export const DEFAULT_IMAGE_MODEL: ImageModel = 'gpt-image-2'

export interface StyleSummary {
  id: string
  name: string
  description: string
  stylePrompt: string
  source: StyleSource
  thumbUrl: string | null
  refCount: number
  size?: '1024x1024' | '1536x1024' | '1024x1536'
  defaultSubject?: string
  lockScene?: boolean
}

export interface GenerateResult {
  imageBase64: string
  mimeType: string
  styleId: string
  styleName: string
  subject: string
  background: string
  model: ImageModel
}

export interface GalleryItem {
  id: string
  createdAt: string
  imageDataUrl: string
  styleId: string
  styleName: string
  source: StyleSource
  subject: string
  background: string
  model?: ImageModel
}

export async function fetchStyles(source?: StyleSource): Promise<StyleSummary[]> {
  const qs = source ? `?source=${source}` : ''
  const res = await fetch(`/api/styles${qs}`)
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed to load styles')
  return data.styles as StyleSummary[]
}

export async function createStyle(form: FormData): Promise<StyleSummary> {
  const res = await fetch('/api/styles', {
    method: 'POST',
    body: form,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed to create style')
  return data.style as StyleSummary
}

export async function generateImage(form: FormData): Promise<GenerateResult> {
  const res = await fetch('/api/generate', {
    method: 'POST',
    body: form,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Generation failed')
  return data as GenerateResult
}
