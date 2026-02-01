import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import WebsitePage from './pages/WebsitePage'
import CRMPage from './pages/CRMPage'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WebsitePage />} />
        <Route path="/crm" element={<CRMPage />} />
      </Routes>
    </Router>
  )
}

export default App

