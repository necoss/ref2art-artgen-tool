export const IMAGE_MODELS = [
  'gpt-image-2',
  'gemini-2.5-flash-image',
  'gemini-3-pro-image',
] as const

export type ImageModel = (typeof IMAGE_MODELS)[number]

export const DEFAULT_IMAGE_MODEL: ImageModel = 'gpt-image-2'

export const IMAGE_MODEL_OPTIONS: { id: ImageModel; label: string }[] = [
  { id: 'gpt-image-2', label: 'OpenAI gpt-image-2' },
  { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image' },
  { id: 'gemini-3-pro-image', label: 'Gemini 3 Pro Image' },
]

export function isImageModel(value: string): value is ImageModel {
  return (IMAGE_MODELS as readonly string[]).includes(value)
}

export function isGeminiModel(model: ImageModel): boolean {
  return model.startsWith('gemini-')
}
