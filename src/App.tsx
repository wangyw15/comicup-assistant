import { Routes, Route } from 'react-router'
import BoothQuery from './pages/BoothQuery'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<BoothQuery />} />
    </Routes>
  )
}
