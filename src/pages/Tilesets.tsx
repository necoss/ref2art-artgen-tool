import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { clearGallery, loadGallery } from '../gallery'
import type { GalleryItem } from '../api'
import './Tilesets.css'

export function TilesetsPage() {
  const [items, setItems] = useState<GalleryItem[]>(() => loadGallery())

  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [items],
  )

  function onClear() {
    clearGallery()
    setItems([])
  }

  function download(item: GalleryItem) {
    const a = document.createElement('a')
    a.href = item.imageDataUrl
    a.download = `artgen-${item.styleId}-${item.id.slice(0, 8)}.png`
    a.click()
  }

  return (
    <div className="tilesets-page">
      <div className="tilesets-header">
        <div>
          <h1 className="page-title">Tilesets</h1>
          <p className="page-sub">
            Recent generations saved in this browser. Open any item back in
            Studio with the same subject and style.
          </p>
        </div>
        {sorted.length > 0 && (
          <button type="button" className="clear-btn" onClick={onClear}>
            Clear gallery
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <p className="empty">
          Nothing here yet.{' '}
          <Link to="/">Generate something in Studio</Link>.
        </p>
      ) : (
        <div className="tileset-grid">
          {sorted.map((item) => (
            <article key={item.id} className="tileset-card">
              <img src={item.imageDataUrl} alt="" />
              <div className="tileset-meta">
                <strong>{item.styleName}</strong>
                <p>{item.subject}</p>
                <time dateTime={item.createdAt}>
                  {new Date(item.createdAt).toLocaleString()}
                </time>
                <div className="tileset-actions">
                  <button type="button" onClick={() => download(item)}>
                    Download
                  </button>
                  <Link
                    to="/"
                    state={{
                      subject: item.subject,
                      styleId: item.styleId,
                      source: item.source,
                      background: item.background,
                    }}
                  >
                    Open in Studio
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
