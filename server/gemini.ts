import fs from 'node:fs/promises'
import { GoogleGenAI } from '@google/genai'
import type { StylePack } from './styles.js'
import type { ImageModel } from './models.js'
import {
  assertCanGenerate,
  buildPrompt,
  mimeFromPath,
  resolveSize,
  sizeToAspectRatio,
} from './prompt.js'

export async function generateWithGemini(opts: {
  model: ImageModel
  pack: StylePack
  subject: string
  background: string
  layoutBuffer?: Buffer
  layoutMime?: string
}): Promise<{ b64: string; revisedPrompt?: string }> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey.includes('your-key')) {
    throw new Error('Set GEMINI_API_KEY in .env')
  }

  const hasStyleRefs = opts.pack.refPaths.length > 0
  const hasLayout = Boolean(opts.layoutBuffer)
  assertCanGenerate({
    pack: opts.pack,
    subject: opts.subject,
    hasLayout,
  })

  const prompt = buildPrompt({
    pack: opts.pack,
    subject: opts.subject,
    background: opts.background,
    hasLayout,
    hasStyleRefs,
  })
  const size = resolveSize(opts.pack)
  const aspectRatio = sizeToAspectRatio(size)

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: prompt }]

  for (const refPath of opts.pack.refPaths) {
    const buf = await fs.readFile(refPath)
    parts.push({
      inlineData: {
        mimeType: mimeFromPath(refPath),
        data: buf.toString('base64'),
      },
    })
  }

  if (opts.layoutBuffer) {
    parts.push({
      inlineData: {
        mimeType: opts.layoutMime || 'image/png',
        data: opts.layoutBuffer.toString('base64'),
      },
    })
  }

  const ai = new GoogleGenAI({ apiKey })
  const response = await ai.models.generateContent({
    model: opts.model,
    contents: [{ role: 'user', parts }],
    config: {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio,
      },
    },
  })

  let b64: string | undefined
  let revisedPrompt: string | undefined

  const responseParts = response.candidates?.[0]?.content?.parts ?? []
  for (const part of responseParts) {
    if (part.text) {
      revisedPrompt = (revisedPrompt ? `${revisedPrompt}\n` : '') + part.text
    }
    if (part.inlineData?.data) {
      b64 = part.inlineData.data
    }
  }

  if (!b64) {
    const blocked = response.candidates?.[0]?.finishReason
    throw new Error(
      blocked
        ? `Gemini returned no image data (finishReason: ${blocked})`
        : 'Gemini returned no image data',
    )
  }

  return { b64, revisedPrompt }
}
