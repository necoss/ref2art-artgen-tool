import fs from 'node:fs/promises'
import path from 'node:path'
import OpenAI, { toFile } from 'openai'
import type { StylePack } from './styles.js'
import type { ImageModel } from './models.js'
import {
  assertCanGenerate,
  buildPrompt,
  mimeFromPath,
  resolveSize,
} from './prompt.js'

export async function generateWithOpenAI(opts: {
  model: ImageModel
  pack: StylePack
  subject: string
  background: string
  layoutBuffer?: Buffer
  layoutFilename?: string
  layoutMime?: string
}): Promise<{ b64: string; revisedPrompt?: string }> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey || apiKey.includes('your-key')) {
    throw new Error('Set OPENAI_API_KEY in .env')
  }

  const hasStyleRefs = opts.pack.refPaths.length > 0
  const hasLayout = Boolean(opts.layoutBuffer)
  assertCanGenerate({
    pack: opts.pack,
    subject: opts.subject,
    hasLayout,
  })

  const client = new OpenAI({ apiKey })
  const prompt = buildPrompt({
    pack: opts.pack,
    subject: opts.subject,
    background: opts.background,
    hasLayout,
    hasStyleRefs,
  })
  const size = resolveSize(opts.pack)

  if (!hasStyleRefs && !hasLayout) {
    const result = await client.images.generate({
      model: opts.model,
      prompt,
      quality: 'high',
      size,
      n: 1,
    })
    const b64 = result.data?.[0]?.b64_json
    if (!b64) throw new Error('OpenAI returned no image data')
    return { b64, revisedPrompt: result.data?.[0]?.revised_prompt }
  }

  const images = []
  for (const refPath of opts.pack.refPaths) {
    const buf = await fs.readFile(refPath)
    images.push(
      await toFile(buf, path.basename(refPath), {
        type: mimeFromPath(refPath),
      }),
    )
  }

  if (opts.layoutBuffer) {
    images.push(
      await toFile(opts.layoutBuffer, opts.layoutFilename || 'layout.png', {
        type: opts.layoutMime || 'image/png',
      }),
    )
  }

  const result = await client.images.edit({
    model: opts.model,
    image: images,
    prompt,
    quality: 'high',
    size,
    n: 1,
  })

  const b64 = result.data?.[0]?.b64_json
  if (!b64) {
    throw new Error('OpenAI returned no image data')
  }

  return {
    b64,
    revisedPrompt: result.data?.[0]?.revised_prompt,
  }
}
