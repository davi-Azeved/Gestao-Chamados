import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'
import { AlertCircle, Lock, CheckCircle, Shield } from 'lucide-react'

export default function SetPasswordPage() {
  const navigate = useNavigate()
  const { checkSession } = useAuthStore()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!password || password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem. Verifique e tente novamente.')
      return
    }

    setError('')
    setLoading(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError

      setSuccess(true)
      await checkSession()

      setTimeout(() => {
        navigate('/dashboard', { replace: true })
      }, 2500)
    } catch (err) {
      setError('Erro ao definir senha: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Background orbs */}
      <div className="login-bg-orb"
        style={{ width: 500, height: 500, background: '#3B82F6', top: -150, right: -150 }}
      />
      <div className="login-bg-orb"
        style={{ width: 350, height: 350, background: '#1E40AF', bottom: -100, left: -100 }}
      />

      <div className="login-card animate-in">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">NSG</div>
          <div className="login-company">NSG ENGENHARIA</div>
          <div className="login-tagline">Bem-vindo! Configure seu acesso</div>
        </div>

        <div style={{ height: 1, background: 'var(--border)', marginBottom: 24 }} />

        {success ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'rgba(16,185,129,0.15)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px'
            }}>
              <CheckCircle size={32} color="#34D399" />
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              Senha criada com sucesso!
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Redirecionando para o sistema...
            </div>
          </div>
        ) : (
          <>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: 'rgba(59,130,246,0.08)', borderRadius: 8,
              padding: '12px 14px', marginBottom: 20
            }}>
              <Shield size={16} color="#60A5FA" style={{ flexShrink: 0 }} />
              <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                Você foi convidado para o sistema da <strong style={{ color: 'var(--text-primary)' }}>NSG Engenharia</strong>.
                Crie uma senha segura para acessar.
              </p>
            </div>

            {error && (
              <div className="error-msg" style={{ marginBottom: 16 }}>
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="new-password">
                  <Lock size={12} style={{ display: 'inline', marginRight: 5 }} />
                  Nova Senha
                </label>
                <input
                  id="new-password"
                  className="form-input"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="confirm-password">
                  <Lock size={12} style={{ display: 'inline', marginRight: 5 }} />
                  Confirmar Senha
                </label>
                <input
                  id="confirm-password"
                  className="form-input"
                  type="password"
                  placeholder="Repita a senha criada acima"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button
                className="btn-primary"
                type="submit"
                disabled={loading}
                style={{ marginTop: 8 }}
              >
                {loading ? 'Salvando...' : 'Definir Senha e Entrar no Sistema'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
