import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Αλλάζει το όνομα του bundle όταν κάποιος κόμβος έχει κρατήσει χαλασμένο αντίγραφο.
window.__BV_BUILD = "2026-12-22b";
