import { BrowserRouter, Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { AddList } from './pages/AddList'
import { VerbTrainer } from './pages/VerbTrainer'
import { NumbersTrainer } from './pages/NumbersTrainer'
import { SheetProvider } from './components/SheetProvider'
import { GrammarPage } from './pages/GrammarPage'
import { LessonPage } from './pages/LessonPage'
import { Notebook } from './pages/Notebook'
import { Progress } from './pages/Progress'
import { Review } from './pages/Review'
import { ReviewSession } from './pages/ReviewSession'
import { SettingsPage } from './pages/Settings'
import { Today } from './pages/Today'
import { Welcome } from './pages/Welcome'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <SheetProvider>
        <Routes>
          <Route path="welcome" element={<Welcome />} />
          <Route path="review/session" element={<ReviewSession />} />
          <Route path="add/list" element={<AddList />} />
          <Route path="practice/verbs" element={<VerbTrainer />} />
          <Route path="practice/numbers" element={<NumbersTrainer />} />
          <Route element={<AppShell />}>
            <Route index element={<Today />} />
            <Route path="notebook" element={<Notebook />} />
            <Route path="review" element={<Review />} />
            <Route path="progress" element={<Progress />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="lessons/:id" element={<LessonPage />} />
            <Route path="grammar/:id" element={<GrammarPage />} />
            <Route path="*" element={<Today />} />
          </Route>
        </Routes>
      </SheetProvider>
    </BrowserRouter>
  )
}
