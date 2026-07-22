import type { StylePack } from './styles.js'
import { isGeminiModel, type ImageModel } from './models.js'
import { generateWithOpenAI } from './openai.js'
import { generateWithGemini } from './gemini.js'

export async function generateWithStyle(opts: {
  model: ImageModel
  pack: StylePack
  subject: string
  background: string
  layoutBuffer?: Buffer
  layoutFilename?: string
  layoutMime?: string
}): Promise<{ b64: string; revisedPrompt?: string }> {
  if (isGeminiModel(opts.model)) {
    return generateWithGemini(opts)
  }
  return generateWithOpenAI(opts)
}
