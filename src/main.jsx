import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { useThemeStore } from './store/themeStore.js'

// Apply saved theme before first render to prevent flash
useThemeStore.getState().initTheme()

// ⚡ Capturar o hash de autenticação ANTES do Supabase limpar a URL
// Crucial para detectar convites e recuperação de senha
const initialHash = window.location.hash
const initialSearch = window.location.search

if (initialHash && initialHash.includes('access_token=')) {
  sessionStorage.setItem('nsg_auth_hash', initialHash)
} else if (initialSearch && initialSearch.includes('access_token=')) {
  sessionStorage.setItem('nsg_auth_hash', initialSearch)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
