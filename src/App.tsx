import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { FullScreen } from './components/FullScreen'
import { SheetProvider } from './components/SheetProvider'
import { Notebook } from './pages/Notebook'
import { Review } from './pages/Review'
import { Today } from './pages/Today'

// The main tabs load with the app; everything else loads when first opened (all of it is cached for offline use).
const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))
const Welcome = named(() => import('./pages/Welcome'), 'Welcome')
const ReviewSession = named(() => import('./pages/ReviewSession'), 'ReviewSession')
const AddList = named(() => import('./pages/AddList'), 'AddList')
const VerbTrainer = named(() => import('./pages/VerbTrainer'), 'VerbTrainer')
const NumbersTrainer = named(() => import('./pages/NumbersTrainer'), 'NumbersTrainer')
const Exercises = named(() => import('./pages/Exercises'), 'Exercises')
const Progress = named(() => import('./pages/Progress'), 'Progress')
const SettingsPage = named(() => import('./pages/Settings'), 'SettingsPage')
const LessonPage = named(() => import('./pages/LessonPage'), 'LessonPage')
const Lessons = named(() => import('./pages/Lessons'), 'Lessons')
const FilePage = named(() => import('./pages/FilePage'), 'FilePage')
const GrammarPage = named(() => import('./pages/GrammarPage'), 'GrammarPage')
const SyncPage = named(() => import('./pages/Sync'), 'SyncPage')
const Grammar = named(() => import('./pages/Grammar'), 'Grammar')
const More = named(() => import('./pages/More'), 'More')
const Phrases = named(() => import('./pages/Phrases'), 'Phrases')

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <SheetProvider>
        <Suspense fallback={<div className="min-h-dvh" />}>
          <Routes>
            <Route element={<FullScreen />}>
              <Route path="welcome" element={<Welcome />} />
              <Route path="review/session" element={<ReviewSession />} />
              <Route path="add/list" element={<AddList />} />
              <Route path="practice/verbs" element={<VerbTrainer />} />
              <Route path="practice/numbers" element={<NumbersTrainer />} />
              <Route path="practice/exercises" element={<Exercises />} />
            </Route>
            <Route element={<AppShell />}>
              <Route index element={<Today />} />
              <Route path="notebook" element={<Notebook />} />
              <Route path="review" element={<Review />} />
              <Route path="progress" element={<Progress />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="sync" element={<SyncPage />} />
              <Route path="lessons" element={<Lessons />} />
              <Route path="lessons/:id" element={<LessonPage />} />
              <Route path="files/:id" element={<FilePage />} />
              <Route path="grammar" element={<Grammar />} />
              <Route path="grammar/:id" element={<GrammarPage />} />
              <Route path="more" element={<More />} />
              <Route path="phrases" element={<Phrases />} />
              <Route path="*" element={<Today />} />
            </Route>
          </Routes>
        </Suspense>
      </SheetProvider>
    </BrowserRouter>
  )
}
