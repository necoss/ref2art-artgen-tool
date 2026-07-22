import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import './Layout.css'

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="layout">
      <header className="topbar">
        <NavLink to="/" className="brand">
          Artgen
        </NavLink>
        <nav className="nav">
          <NavLink to="/" end>
            Studio
          </NavLink>
          <NavLink to="/tilesets">Tilesets</NavLink>
          <NavLink to="/styles">Styles</NavLink>
        </nav>
      </header>
      <main className="main">{children}</main>
    </div>
  )
}
