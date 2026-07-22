import path from 'node:path'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, '..')
export const BUILTIN_STYLES_DIR = path.join(ROOT, 'styles')
export const MY_STYLES_DIR = path.join(ROOT, 'data', 'my-styles')

export type StyleSource = 'builtin' | 'mine'

export type ImageSize = '1024x1024' | '1536x1024' | '1024x1536'

export interface StyleManifest {
  id: string
  name: string
  description: string
  stylePrompt: string
  thumb?: string
  /** OpenAI image size; default square */
  size?: ImageSize
  /** Suggested subject text for Studio */
  defaultSubject?: string
  /** When true, skip Studio background suffix (scene is baked into stylePrompt) */
  lockScene?: boolean
}

export interface StylePack extends StyleManifest {
  source: StyleSource
  thumbUrl: string | null
  refCount: number
  refPaths: string[]
}

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true })
}

async function listImageFiles(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir)
    return entries
      .filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f))
      .sort()
      .map((f) => path.join(dir, f))
  } catch {
    return []
  }
}

async function loadPackFromDir(
  dir: string,
  source: StyleSource,
): Promise<StylePack | null> {
  const manifestPath = path.join(dir, 'manifest.json')
  try {
    const raw = await fs.readFile(manifestPath, 'utf8')
    const manifest = JSON.parse(raw) as StyleManifest
    const refsDir = path.join(dir, 'refs')
    const refPaths = await listImageFiles(refsDir)
    const thumbFile = manifest.thumb
      ? path.join(dir, manifest.thumb)
      : refPaths[0] ?? null

    let thumbUrl: string | null = null
    if (thumbFile) {
      try {
        await fs.access(thumbFile)
        const rel = path.relative(
          source === 'builtin' ? BUILTIN_STYLES_DIR : MY_STYLES_DIR,
          thumbFile,
        )
        thumbUrl = `/style-assets/${source}/${rel.split(path.sep).join('/')}`
      } catch {
        thumbUrl = null
      }
    }

    return {
      ...manifest,
      source,
      thumbUrl,
      refCount: refPaths.length,
      refPaths,
    }
  } catch {
    return null
  }
}

export async function listStylePacks(
  source?: StyleSource,
): Promise<Omit<StylePack, 'refPaths'>[]> {
  await ensureDir(MY_STYLES_DIR)
  const packs: StylePack[] = []

  if (!source || source === 'builtin') {
    await ensureDir(BUILTIN_STYLES_DIR)
    const dirs = await fs.readdir(BUILTIN_STYLES_DIR).catch(() => [])
    for (const name of dirs) {
      const full = path.join(BUILTIN_STYLES_DIR, name)
      const stat = await fs.stat(full).catch(() => null)
      if (!stat?.isDirectory()) continue
      const pack = await loadPackFromDir(full, 'builtin')
      if (pack) packs.push(pack)
    }
  }

  if (!source || source === 'mine') {
    const dirs = await fs.readdir(MY_STYLES_DIR).catch(() => [])
    for (const name of dirs) {
      const full = path.join(MY_STYLES_DIR, name)
      const stat = await fs.stat(full).catch(() => null)
      if (!stat?.isDirectory()) continue
      const pack = await loadPackFromDir(full, 'mine')
      if (pack) packs.push(pack)
    }
  }

  return packs.map(({ refPaths: _, ...rest }) => rest)
}

export async function getStylePack(
  id: string,
  source?: StyleSource,
): Promise<StylePack | null> {
  const candidates: Array<{ dir: string; source: StyleSource }> = []
  if (!source || source === 'builtin') {
    candidates.push({
      dir: path.join(BUILTIN_STYLES_DIR, id),
      source: 'builtin',
    })
  }
  if (!source || source === 'mine') {
    candidates.push({ dir: path.join(MY_STYLES_DIR, id), source: 'mine' })
  }

  for (const c of candidates) {
    const pack = await loadPackFromDir(c.dir, c.source)
    if (pack && pack.id === id) return pack
  }
  return null
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || `style-${Date.now()}`
}

export async function createMyStylePack(input: {
  name: string
  description?: string
  stylePrompt?: string
  files: Express.Multer.File[]
}): Promise<Omit<StylePack, 'refPaths'>> {
  await ensureDir(MY_STYLES_DIR)
  const id = slugify(input.name)
  const dir = path.join(MY_STYLES_DIR, id)

  try {
    await fs.access(dir)
    throw new Error(`Style "${id}" already exists`)
  } catch (err) {
    if (err instanceof Error && err.message.includes('already exists')) throw err
  }

  const refsDir = path.join(dir, 'refs')
  await ensureDir(refsDir)

  for (const file of input.files) {
    const dest = path.join(refsDir, file.originalname)
    await fs.writeFile(dest, file.buffer)
  }

  const manifest: StyleManifest = {
    id,
    name: input.name.trim(),
    description:
      input.description?.trim() ||
      'Custom style pack. Reference images define the look.',
    stylePrompt:
      input.stylePrompt?.trim() ||
      `Match the visual style of the reference images exactly: line weight, shading, palette, proportions, and rendering technique. Do not invent a different art style.`,
    thumb: input.files[0] ? `refs/${input.files[0].originalname}` : undefined,
  }

  await fs.writeFile(
    path.join(dir, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  )

  const pack = await loadPackFromDir(dir, 'mine')
  if (!pack) throw new Error('Failed to create style pack')
  const { refPaths: _, ...rest } = pack
  return rest
}

export function resolveStyleAsset(
  source: StyleSource,
  relativePath: string,
): string | null {
  const base = source === 'builtin' ? BUILTIN_STYLES_DIR : MY_STYLES_DIR
  const full = path.normalize(path.join(base, relativePath))
  if (!full.startsWith(base)) return null
  return full
}
