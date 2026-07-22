import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createStyle, fetchStyles, type StyleSummary } from '../api'
import './Styles.css'

export function StylesPage() {
  const [builtin, setBuiltin] = useState<StyleSummary[]>([])
  const [mine, setMine] = useState<StyleSummary[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [stylePrompt, setStylePrompt] = useState('')
  const [files, setFiles] = useState<FileList | null>(null)

  async function refresh() {
    const [b, m] = await Promise.all([
      fetchStyles('builtin'),
      fetchStyles('mine'),
    ])
    setBuiltin(b)
    setMine(m)
  }

  useEffect(() => {
    void refresh().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load styles'),
    )
  }, [])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Name is required')
      return
    }
    if (!files || files.length === 0) {
      setError('Add at least one reference image')
      return
    }

    setSaving(true)
    try {
      const form = new FormData()
      form.append('name', name.trim())
      if (description.trim()) form.append('description', description.trim())
      if (stylePrompt.trim()) form.append('stylePrompt', stylePrompt.trim())
      Array.from(files).forEach((f) => form.append('refs', f))
      await createStyle(form)
      setName('')
      setDescription('')
      setStylePrompt('')
      setFiles(null)
      ;(e.target as HTMLFormElement).reset()
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create style')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="styles-page">
      <h1 className="page-title">Styles</h1>
      <p className="page-sub">
        Built-in packs ship with the app. My styles are saved locally on disk for
        your personal use.
      </p>

      {error && <p className="banner-error">{error}</p>}

      <section className="styles-section">
        <h2>Built-in</h2>
        <StyleGrid styles={builtin} />
      </section>

      <section className="styles-section">
        <h2>My styles</h2>
        {mine.length === 0 ? (
          <p className="empty">No custom styles yet.</p>
        ) : (
          <StyleGrid styles={mine} />
        )}
      </section>

      <section className="create-card">
        <h2>Add a style</h2>
        <form className="create-form" onSubmit={(e) => void onCreate(e)}>
          <label>
            <span>Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Watercolor maps"
              required
            />
          </label>
          <label>
            <span>Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What this pack is best for"
            />
          </label>
          <label>
            <span>Style lock prompt (optional)</span>
            <textarea
              rows={3}
              value={stylePrompt}
              onChange={(e) => setStylePrompt(e.target.value)}
              placeholder="Extra instructions that always apply with this pack"
            />
          </label>
          <label>
            <span>Reference images</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={(e) => setFiles(e.target.files)}
              required
            />
          </label>
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save style'}
          </button>
        </form>
      </section>
    </div>
  )
}

function StyleGrid({ styles }: { styles: StyleSummary[] }) {
  return (
    <div className="style-grid">
      {styles.map((s) => (
        <article key={`${s.source}-${s.id}`} className="style-tile">
          <div className="tile-thumb">
            {s.thumbUrl ? (
              <img src={s.thumbUrl} alt="" />
            ) : (
              <span>{s.name[0]}</span>
            )}
          </div>
          <div className="tile-body">
            <h3>{s.name}</h3>
            <p>{s.description}</p>
            <p className="tile-meta">{s.refCount} refs</p>
            <Link
              className="use-link"
              to="/"
              state={{ styleId: s.id, source: s.source }}
            >
              Use in Studio
            </Link>
          </div>
        </article>
      ))}
    </div>
  )
}
