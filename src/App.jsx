import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ui/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import SetPasswordPage from './pages/SetPasswordPage'
import DashboardPage from './pages/DashboardPage'
import ChamadosPage from './pages/ChamadosPage'
import GraficosPage from './pages/GraficosPage'
import UploadPage from './pages/UploadPage'
import ComparativoPage from './pages/ComparativoPage'
import TimelinePage from './pages/TimelinePage'
import RelatoriosPage from './pages/RelatoriosPage'
import UnidadePage from './pages/UnidadePage'
import TvPage from './pages/TvPage'
import AdminPage from './pages/AdminPage'
import { useAuthStore } from './store/authStore'
import { useChamadosStore } from './store/chamadosStore'
import { supabase } from './lib/supabase'

export default function App() {
  const fetchChamados = useChamadosStore(s => s.fetchChamados)
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)

  useEffect(() => {
    // Ler o hash capturado em main.jsx antes que o Supabase o apague
    const savedHash = sessionStorage.getItem('nsg_auth_hash') || ''
    const isInviteOrRecovery =
      savedHash.includes('type=invite') ||
      savedHash.includes('type=recovery') ||
      savedHash.includes('type=signup')
    sessionStorage.removeItem('nsg_auth_hash')

    // Ouvir eventos de autenticação (único listener)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Redirecionar para /set-password se vier de convite ou recovery
      if (isInviteOrRecovery && session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        await useAuthStore.getState().checkSession()
        window.location.replace('/set-password')
        return
      }

      if (event === 'PASSWORD_RECOVERY') {
        await useAuthStore.getState().checkSession()
        window.location.replace('/set-password')
        return
      }

      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        await useAuthStore.getState().checkSession()
      } else if (event === 'SIGNED_OUT') {
        // Se o Supabase deslogar (ex: sessão expirada), garantimos a limpeza local
        const { isAuthenticated, logout } = useAuthStore.getState()
        if (isAuthenticated) logout()
      }
    })

    // Verificar sessão existente (fluxo normal)
    if (!isInviteOrRecovery) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) useAuthStore.getState().checkSession()
      })
    }

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (isAuthenticated) fetchChamados()
  }, [isAuthenticated, fetchChamados])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/set-password" element={<SetPasswordPage />} />

        {/* Modo TV (semi-público) */}
        <Route path="/tv" element={
          <ProtectedRoute><TvPage /></ProtectedRoute>
        } />

        <Route path="/" element={
          <ProtectedRoute><AppLayout /></ProtectedRoute>
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"   element={<DashboardPage />} />
          <Route path="chamados"    element={<ChamadosPage />} />
          <Route path="graficos"    element={<GraficosPage />} />
          <Route path="unidade"     element={<UnidadePage />} />
          <Route path="upload"      element={<UploadPage />} />
          <Route path="comparativo" element={<ComparativoPage />} />
          <Route path="timeline"    element={<TimelinePage />} />
          <Route path="relatorios"  element={<RelatoriosPage />} />
          <Route path="admin"       element={<AdminPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
