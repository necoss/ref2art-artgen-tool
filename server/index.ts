import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import {
  createMyStylePack,
  getStylePack,
  listStylePacks,
  resolveStyleAsset,
  type StyleSource,
} from './styles.js'
import {
  DEFAULT_IMAGE_MODEL,
  IMAGE_MODEL_OPTIONS,
  isImageModel,
} from './models.js'
import { generateWithStyle } from './generate.js'

const app = express()
const port = Number(process.env.PORT) || 3001
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 16 },
})

app.use(cors())
app.use(express.json({ limit: '2mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/models', (_req, res) => {
  res.json({ models: IMAGE_MODEL_OPTIONS, defaultModel: DEFAULT_IMAGE_MODEL })
})

app.get('/api/styles', async (req, res) => {
  try {
    const source = req.query.source as StyleSource | undefined
    if (source && source !== 'builtin' && source !== 'mine') {
      res.status(400).json({ error: 'Invalid source' })
      return
    }
    const styles = await listStylePacks(source)
    res.json({ styles })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: errorMessage(err) })
  }
})

app.post('/api/styles', upload.array('refs', 16), async (req, res) => {
  try {
    const name = String(req.body.name || '').trim()
    if (!name) {
      res.status(400).json({ error: 'Name is required' })
      return
    }
    const files = (req.files as Express.Multer.File[] | undefined) ?? []
    if (files.length === 0) {
      res.status(400).json({ error: 'At least one reference image is required' })
      return
    }
    const style = await createMyStylePack({
      name,
      description: req.body.description,
      stylePrompt: req.body.stylePrompt,
      files,
    })
    res.status(201).json({ style })
  } catch (err) {
    console.error(err)
    res.status(400).json({ error: errorMessage(err) })
  }
})

app.post(
  '/api/generate',
  upload.single('layout'),
  async (req, res) => {
    try {
      const styleId = String(req.body.styleId || '').trim()
      const source = (req.body.source || 'builtin') as StyleSource
      const subject = String(req.body.subject || '').trim()
      const background = String(req.body.background || 'plain-neutral')
      const modelRaw = String(req.body.model || DEFAULT_IMAGE_MODEL).trim()

      if (!styleId) {
        res.status(400).json({ error: 'styleId is required' })
        return
      }
      if (source !== 'builtin' && source !== 'mine') {
        res.status(400).json({ error: 'Invalid source' })
        return
      }
      if (!isImageModel(modelRaw)) {
        res.status(400).json({ error: `Unsupported model: ${modelRaw}` })
        return
      }
      const model = modelRaw

      const pack = await getStylePack(styleId, source)
      if (!pack) {
        res.status(404).json({ error: `Style "${styleId}" not found` })
        return
      }

      if (!subject && !pack.lockScene) {
        res.status(400).json({ error: 'subject is required' })
        return
      }

      const layout = req.file
      const result = await generateWithStyle({
        model,
        pack,
        subject,
        background,
        layoutBuffer: layout?.buffer,
        layoutFilename: layout?.originalname,
        layoutMime: layout?.mimetype,
      })

      res.json({
        imageBase64: result.b64,
        mimeType: 'image/png',
        styleId: pack.id,
        styleName: pack.name,
        subject,
        background,
        model,
      })
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: errorMessage(err) })
    }
  },
)

app.get('/style-assets/:source/*assetPath', async (req, res) => {
  try {
    const source = req.params.source as StyleSource
    if (source !== 'builtin' && source !== 'mine') {
      res.status(400).end()
      return
    }
    const assetPath = req.params.assetPath
    const relative = Array.isArray(assetPath)
      ? assetPath.join('/')
      : String(assetPath)
    const full = resolveStyleAsset(source, relative)
    if (!full) {
      res.status(404).end()
      return
    }
    res.sendFile(full)
  } catch {
    res.status(404).end()
  }
})

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'Unknown error'
}

app.listen(port, () => {
  console.log(`Artgen API listening on http://localhost:${port}`)
})
