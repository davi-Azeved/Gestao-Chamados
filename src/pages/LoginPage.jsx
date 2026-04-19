import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { AlertCircle, Eye, EyeOff, Lock, User, Mail, CheckCircle } from 'lucide-react'

export default function LoginPage() {
  const { login, isAuthenticated, checkSession } = useAuthStore()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [isUpdatePassword, setIsUpdatePassword] = useState(false)

  useEffect(() => {
    // Detectar se é um link de convite ou recuperação de senha válido
    const hash = window.location.hash
    if (hash && (hash.includes('type=invite') || hash.includes('type=recovery') || hash.includes('access_token='))) {
      setIsUpdatePassword(true)
    }

    // Detectar se o link expirou ou é inválido
    if (hash && hash.includes('error=access_denied')) {
      if (hash.includes('otp_expired')) {
        setError('⏰ Este link de convite expirou. Peça ao administrador para enviar um novo convite.')
      } else {
        setError('❌ Link de acesso inválido. Peça ao administrador para enviar um novo convite.')
      }
    }

    if (isAuthenticated && !isUpdatePassword) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, isUpdatePassword, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      setError('Preencha o e-mail e a senha.')
      return
    }
    setError('')
    setLoading(true)
    
    try {
      const result = await login(email.trim(), password)
      if (result.success) {
        navigate('/dashboard')
      } else {
        setError(result.message)
      }
    } catch (err) {
      setError('Erro inesperado: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    if (!password || password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.')
      return
    }

    setError('')
    setLoading(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError

      setSuccess('Senha definida com sucesso! Redirecionando...')
      
      // Sincroniza o perfil e redireciona
      await checkSession()
      
      setTimeout(() => {
        navigate('/dashboard')
      }, 2000)
    } catch (err) {
      setError('Erro ao definir senha: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleClearMemory = () => {
    localStorage.clear()
    sessionStorage.clear()
    window.location.reload()
  }

  return (
    <div className="login-page">
      {/* Background orbs */}
      <div
        className="login-bg-orb"
        style={{ width: 500, height: 500, background: '#3B82F6', top: -150, right: -150 }}
      />
      <div
        className="login-bg-orb"
        style={{ width: 350, height: 350, background: '#1E40AF', bottom: -100, left: -100 }}
      />

      <div className="login-card animate-in">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">NSG</div>
          <div className="login-company">NSG ENGENHARIA</div>
          <div className="login-tagline">
            {isUpdatePassword ? 'Definição de Nova Senha' : 'Sistema de Gestão de Chamados Técnicos'}
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'var(--border)', marginBottom: 28 }} />

        {isUpdatePassword ? (
          <form onSubmit={handleUpdatePassword}>
            <div style={{ marginBottom: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              Olá! Defina uma senha segura para acessar o sistema da NSG Engenharia.
            </div>

            {error && (
              <div className="error-msg">
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            {success && (
              <div className="success-msg" style={{ background: 'rgba(16,185,129,0.1)', color: '#34D399', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={15} />
                {success}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="new-password">
                <Lock size={12} style={{ display: 'inline', marginRight: 5 }} />
                Nova Senha
              </label>
              <input
                id="new-password"
                className="form-input"
                type="password"
                placeholder="No mínimo 6 caracteres"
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
                placeholder="Repita a senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button className="btn-primary" type="submit" disabled={loading || !!success}>
              {loading ? 'Salvando...' : 'Definir Senha e Entrar'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="error-msg">
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="email">
                <Mail size={12} style={{ display: 'inline', marginRight: 5 }} />
                E-mail de Acesso
              </label>
              <input
                id="email"
                className="form-input"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label" htmlFor="password">
                <Lock size={12} style={{ display: 'inline', marginRight: 5 }} />
                Senha
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  className="form-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-subtle)',
                    display: 'flex',
                    padding: 2,
                  }}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? 'Autenticando...' : 'Entrar no Sistema'}
            </button>
          </form>
        )}

        <button 
          onClick={handleClearMemory}
          style={{ 
            marginTop: 10, 
            width: '100%', 
            background: 'none', 
            border: '1px dashed var(--border)', 
            color: 'var(--text-subtle)', 
            fontSize: 10, 
            padding: '8px',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          LIMPAR MEMÓRIA DO NAVEGADOR (USE SE TRAVAR)
        </button>

        <div style={{ marginTop: 24, textAlign: 'center', fontSize: 10, color: 'var(--text-subtle)' }}>
          Versão do Sistema: 1.1 | Acesso restrito
        </div>
      </div>
    </div>
  )
}
