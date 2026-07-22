import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  DEFAULT_IMAGE_MODEL,
  fetchStyles,
  generateImage,
  IMAGE_MODEL_OPTIONS,
  type ImageModel,
  type StyleSource,
  type StyleSummary,
} from '../api'
import { saveGalleryItem } from '../gallery'
import './Studio.css'

const BACKGROUNDS = [
  { value: 'plain-neutral', label: 'Plain neutral' },
  { value: 'white', label: 'White' },
  { value: 'parchment', label: 'Parchment' },
  { value: 'dark', label: 'Dark' },
] as const

type StudioPrefill = {
  subject?: string
  styleId?: string
  source?: StyleSource
  background?: string
}

export function Studio() {
  const location = useLocation()
  const prefill = (location.state || {}) as StudioPrefill

  const [tab, setTab] = useState<StyleSource>(prefill.source || 'builtin')
  const [styles, setStyles] = useState<StyleSummary[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(
    prefill.styleId || null,
  )
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [subject, setSubject] = useState(prefill.subject || '')
  const [background, setBackground] = useState(
    prefill.background || 'plain-neutral',
  )
  const [layoutFile, setLayoutFile] = useState<File | null>(null)
  const [layoutPreview, setLayoutPreview] = useState<string | null>(null)
  const [model, setModel] = useState<ImageModel>(DEFAULT_IMAGE_MODEL)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [stylesError, setStylesError] = useState<string | null>(null)
  const [subjectTouched, setSubjectTouched] = useState(Boolean(prefill.subject))

  const loadStyles = useCallback(async (source: StyleSource) => {
    setStylesError(null)
    try {
      const list = await fetchStyles(source)
      setStyles(list)
      setSelectedId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev
        return list[0]?.id ?? null
      })
    } catch (err) {
      setStyles([])
      setSelectedId(null)
      setStylesError(err instanceof Error ? err.message : 'Failed to load styles')
    }
  }, [])

  useEffect(() => {
    void loadStyles(tab)
  }, [tab, loadStyles])

  const selected = useMemo(
    () => styles.find((s) => s.id === selectedId) ?? null,
    [styles, selectedId],
  )

  useEffect(() => {
    if (!selected || subjectTouched) return
    if (selected.defaultSubject) setSubject(selected.defaultSubject)
  }, [selected, subjectTouched])

  useEffect(() => {
    if (!layoutFile) {
      setLayoutPreview(null)
      return
    }
    const url = URL.createObjectURL(layoutFile)
    setLayoutPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [layoutFile])

  function selectStyle(id: string) {
    setSelectedId(id)
    setSubjectTouched(false)
    const next = styles.find((s) => s.id === id)
    if (next?.defaultSubject != null) setSubject(next.defaultSubject)
  }

  async function onGenerate() {
    if (!selected) {
      setError('Select a style pack first')
      return
    }
    const sceneOk = selected.lockScene || subject.trim()
    if (!sceneOk) {
      setError('Subject is required')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const form = new FormData()
      form.append('styleId', selected.id)
      form.append('source', selected.source)
      form.append('subject', subject.trim())
      form.append('background', background)
      form.append('model', model)
      if (layoutFile) form.append('layout', layoutFile)

      const result = await generateImage(form)
      const dataUrl = `data:${result.mimeType};base64,${result.imageBase64}`
      setResultUrl(dataUrl)
      saveGalleryItem({
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        imageDataUrl: dataUrl,
        styleId: result.styleId,
        styleName: result.styleName,
        source: selected.source,
        subject: result.subject,
        background: result.background,
        model: result.model,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  function downloadResult() {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = `artgen-${selected?.id || 'image'}-${Date.now()}.png`
    a.click()
  }

  return (
    <div className="studio">
      <h1 className="page-title">Studio</h1>
      <p className="page-sub">
        Generate a high-quality illustration locked to your chosen style
        reference.
      </p>

      <div className="studio-grid">
        <aside className="studio-panel">
          <div className="seg">
            <button
              type="button"
              className={tab === 'builtin' ? 'active' : ''}
              onClick={() => setTab('builtin')}
            >
              Built-in
            </button>
            <button
              type="button"
              className={tab === 'mine' ? 'active' : ''}
              onClick={() => setTab('mine')}
            >
              My styles
            </button>
          </div>

          {stylesError && <p className="field-error">{stylesError}</p>}

          {styles.length === 0 && !stylesError ? (
            <p className="empty-hint">
              {tab === 'mine'
                ? 'No custom styles yet. Create one on the Styles page.'
                : 'No built-in styles found.'}
            </p>
          ) : (
            <div className="style-picker">
              {styles.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`style-card ${selectedId === s.id ? 'selected' : ''}`}
                  onClick={() => selectStyle(s.id)}
                >
                  <div className="style-thumb">
                    {s.thumbUrl ? (
                      <img src={s.thumbUrl} alt="" />
                    ) : (
                      <span className="thumb-fallback">{s.name[0]}</span>
                    )}
                  </div>
                  <span className="style-name">{s.name}</span>
                </button>
              ))}
            </div>
          )}

          {selected && (
            <div className="details">
              <button
                type="button"
                className="details-toggle"
                onClick={() => setDetailsOpen((v) => !v)}
                aria-expanded={detailsOpen}
              >
                Style details
                <span className={`chev ${detailsOpen ? 'open' : ''}`}>▾</span>
              </button>
              {detailsOpen && (
                <div className="details-body">
                  <p>{selected.description}</p>
                  <p className="meta">{selected.refCount} reference image(s)</p>
                </div>
              )}
            </div>
          )}

          <label className="field">
            <span className="label">Subject</span>
            <textarea
              rows={5}
              value={subject}
              onChange={(e) => {
                setSubjectTouched(true)
                setSubject(e.target.value)
              }}
              placeholder={
                selected?.lockScene
                  ? 'Optional tweaks — scene is already in the style pack…'
                  : 'Describe what to generate…'
              }
            />
            <span className="hint">
              {selected?.lockScene
                ? 'Scene and mood come from the pack. Add details if you want.'
                : 'Be specific about subject, pose, and scene. Style comes from your pack.'}
            </span>
          </label>

          <div className="field">
            <span className="label">Layout reference (optional)</span>
            <label className="upload">
              {layoutPreview ? (
                <img src={layoutPreview} alt="Layout preview" />
              ) : (
                <>
                  <UploadIcon />
                  <span>Upload composition sketch</span>
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setLayoutFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {layoutFile && (
              <button
                type="button"
                className="linkish"
                onClick={() => setLayoutFile(null)}
              >
                Remove layout
              </button>
            )}
            <span className="hint">Composition only — not for style.</span>
          </div>

          {!selected?.lockScene && (
            <label className="field">
              <span className="label">Background</span>
              <select
                value={background}
                onChange={(e) => setBackground(e.target.value)}
              >
                {BACKGROUNDS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="field">
            <span className="label">Model</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as ImageModel)}
            >
              {IMAGE_MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <span className="hint">
              Gemini needs GEMINI_API_KEY; OpenAI needs OPENAI_API_KEY.
            </span>
          </label>

          {error && <p className="field-error">{error}</p>}

          <button
            type="button"
            className="generate"
            disabled={loading || !selected}
            onClick={() => void onGenerate()}
          >
            {loading ? 'Generating…' : 'Generate'}
          </button>
          <p className="footer-note">
            1 image at quality high. Generation may take a minute.
          </p>
        </aside>

        <section className="result-panel">
          <div className={`result-canvas ${loading ? 'loading' : ''}`}>
            {resultUrl ? (
              <img src={resultUrl} alt="Generated illustration" />
            ) : (
              <p className="placeholder">
                {loading
                  ? 'Generating your illustration…'
                  : 'Your result will appear here'}
              </p>
            )}
          </div>
          {resultUrl && (
            <div className="result-actions">
              <button type="button" className="secondary" onClick={downloadResult}>
                Download PNG
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
