import { BrowserRouter, Route, Routes } from 'react-router'
import { AddSheetProvider } from './components/AddSheet'
import { AppShell } from './components/AppShell'
import { Notebook } from './pages/Notebook'
import { Progress } from './pages/Progress'
import { Review } from './pages/Review'
import { SettingsPage } from './pages/Settings'
import { Today } from './pages/Today'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AddSheetProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Today />} />
            <Route path="notebook" element={<Notebook />} />
            <Route path="review" element={<Review />} />
            <Route path="progress" element={<Progress />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Today />} />
          </Route>
        </Routes>
      </AddSheetProvider>
    </BrowserRouter>
  )
}
