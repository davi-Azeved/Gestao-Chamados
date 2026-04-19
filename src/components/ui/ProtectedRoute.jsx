import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

export default function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  
  if (!isAuthenticated) {
    const hash = window.location.hash
    // Se houver um token no hash (convite ou recovery), preservamos ele no redirecionamento
    if (hash && hash.includes('access_token=')) {
      return <Navigate to={`/login${hash}`} replace />
    }
    return <Navigate to="/login" replace />
  }
  
  return children
}
