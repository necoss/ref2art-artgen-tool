import type { GalleryItem } from './api'

const KEY = 'artgen.gallery.v1'

export function loadGallery(): GalleryItem[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    return JSON.parse(raw) as GalleryItem[]
  } catch {
    return []
  }
}

export function saveGalleryItem(item: GalleryItem): GalleryItem[] {
  const next = [item, ...loadGallery()].slice(0, 48)
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function clearGallery(): void {
  localStorage.removeItem(KEY)
}
