import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initGA } from './lib/analytics'

// Initialize Google Analytics 4 if VITE_GA_MEASUREMENT_ID is present
initGA()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
