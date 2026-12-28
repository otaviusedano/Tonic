import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'

import AppHeader from '@/components/AppHeader/AppHeader'
import FreePractice from '@/pages/FreePractice/FreePractice'
import SavedPhrases from '@/pages/SavedPhrases/SavedPhrases'

/** Remounts the practice page when a saved phrase is opened, so it starts from that phrase. */
const PracticeRoute = () => {
  const { search } = useLocation()
  return <FreePractice key={search} />
}

const App = () => (
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <AppHeader />
    <Routes>
      <Route path="/" element={<PracticeRoute />} />
      <Route path="/salvos" element={<SavedPhrases />} />
    </Routes>
  </BrowserRouter>
)

export default App
