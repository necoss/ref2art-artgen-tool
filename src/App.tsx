import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Studio } from './pages/Studio'
import { StylesPage } from './pages/Styles'
import { TilesetsPage } from './pages/Tilesets'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Studio />} />
          <Route path="/styles" element={<StylesPage />} />
          <Route path="/tilesets" element={<TilesetsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
