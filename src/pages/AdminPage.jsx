import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'
import { 
  Users, Shield, UserCheck, Search, Filter, 
  MoreVertical, Edit2, Trash2, Mail, ExternalLink,
  ShieldCheck, ShieldAlert
} from 'lucide-react'

export default function AdminPage() {
  const { profile: myProfile } = useAuthStore()
  const [profiles, setProfiles] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRole, setFilterRole] = useState('all')
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchProfiles()
  }, [])

  async function fetchProfiles() {
    setIsLoading(true)
    setError(null)
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name', { ascending: true })
      
      if (fetchError) {
        console.error('Erro ao buscar perfis:', fetchError)
        setError(fetchError.message)
      } else {
        setProfiles(data || [])
      }
    } catch (err) {
      setError('Erro inesperado ao carregar dados.')
    } finally {
      setIsLoading(false)
    }
  }

  async function updateRole(userId, newRole) {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId)
    
    if (!updateError) {
      setProfiles(prev => prev.map(p => p.id === userId ? { ...p, role: newRole } : p))
    }
  }

  async function toggleActive(userId, currentValue) {
    const newValue = !currentValue
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_active: newValue })
      .eq('id', userId)
    
    if (!updateError) {
      setProfiles(prev => prev.map(p => p.id === userId ? { ...p, is_active: newValue } : p))
    } else {
      console.warn('Erro ao atualizar is_active (campo pode não existir ainda):', updateError.message)
    }
  }

  function formatLastSeen(ts) {
    if (!ts) return 'Nunca'
    const d = new Date(ts)
    const now = new Date()
    const diffMs = now - d
    const diffDays = Math.floor(diffMs / 86400000)
    if (diffDays === 0) return 'Hoje às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    if (diffDays === 1) return 'Ontem'
    if (diffDays < 7) return `${diffDays} dias atrás`
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
  }

  const filteredProfiles = profiles.filter(p => {
    const matchesSearch = (p.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.id.includes(searchTerm)
    const matchesRole = filterRole === 'all' || p.role === filterRole
    return matchesSearch && matchesRole
  })

  const user = useAuthStore(s => s.user)
  const isSuperAdmin = user?.email === 'davviazz@gmail.com'
  const isAdmin = isSuperAdmin || myProfile?.role === 'admin'

  if (!isAdmin) {
    return (
      <div className="empty-state" style={{ height: '70vh' }}>
        <ShieldAlert size={48} color="var(--danger)" />
        <h2>Acesso Negado</h2>
        <p>Você não tem permissão para acessar esta área.</p>
      </div>
    )
  }

  return (
    <div className="animate-in">
      {/* ... (rest of the header logic) ... */}
      <div className="section-header" style={{ 
        marginBottom: 32, 
        display: 'flex', 
        alignItems: 'flex-start', 
        justifyContent: 'space-between',
        gap: 20,
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="icon-box-primary" style={{ width: 48, height: 48, borderRadius: 12 }}>
            <Shield size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>Administração</h1>
            <p className="subtitle" style={{ margin: '2px 0 0', opacity: 0.7 }}>Gestão de usuários e permissões do sistema</p>
          </div>
        </div>
        
        <button 
          className="btn-primary" 
          onClick={() => window.open('https://supabase.com/dashboard/project/kcjqqrhaddriygulsrwv/auth/users', '_blank')}
          style={{ 
            padding: '0 20px', 
            height: 44,
            display: 'flex', 
            alignItems: 'center', 
            gap: 10,
            whiteSpace: 'nowrap',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
          }}
        >
          <Users size={18} />
          <span>Convidar Novo Membro</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stats-card">
          <div className="stats-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent)' }}>
            <Users size={24} />
          </div>
          <div className="stats-info">
            <div className="stats-value">{profiles.length}</div>
            <div className="stats-label">Total de Usuários</div>
          </div>
        </div>
        
        <div className="stats-card">
          <div className="stats-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>
            <ShieldCheck size={24} />
          </div>
          <div className="stats-info">
            <div className="stats-value">{profiles.filter(p => p.role === 'admin').length}</div>
            <div className="stats-label">Administradores</div>
          </div>
        </div>

        <div className="stats-card">
          <div className="stats-icon" style={{ background: 'rgba(96, 165, 250, 0.1)', color: '#60A5FA' }}>
            <UserCheck size={24} />
          </div>
          <div className="stats-info">
            <div className="stats-value">{profiles.filter(p => p.role === 'engineer').length}</div>
            <div className="stats-label">Engenheiros</div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card" style={{ 
        display: 'flex', gap: 16, marginBottom: 20, 
        padding: '16px 20px', alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <div style={{ flex: 1, position: 'relative', minWidth: 280 }}>
          <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
          <input 
            type="text" 
            placeholder="Buscar por nome, e-mail ou identificação..." 
            className="form-input"
            style={{ paddingLeft: 44, width: '100%', height: 44 }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Filter size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)', pointerEvents: 'none' }} />
            <select 
              className="form-input" 
              style={{ width: 180, height: 44, paddingLeft: 36 }}
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
            >
              <option value="all">Todos os Cargos</option>
              <option value="admin">Administrador</option>
              <option value="engineer">Engenheiro</option>
            </select>
          </div>
          
          <button className="btn-secondary" onClick={fetchProfiles} style={{ height: 44, padding: '0 16px' }} title="Atualizar Lista">
            <Users size={18} />
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', borderBottom: 'none' }}>
        {isLoading ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
            <div className="spinner" style={{ margin: '0 auto 16px' }}></div>
            Carregando base de usuários...
          </div>
        ) : error ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <ShieldAlert size={32} color="var(--danger)" style={{ marginBottom: 16 }} />
            <div style={{ color: 'var(--danger)', fontWeight: 600, marginBottom: 8 }}>Erro de Acesso ao Banco</div>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, maxWidth: 400, margin: '0 auto 20px' }}>
              {error === 'new_row_violates_row_level_security_policy' || error.includes('policy') 
                ? 'As permissões de segurança (RLS) estão bloqueando a visualização dos perfis. Execute o script SQL no painel do Supabase.' 
                : error}
            </p>
            <button className="btn-secondary" onClick={fetchProfiles} style={{ height: 36 }}>Tentar Novamente</button>
          </div>
        ) : (
          <div className="chamados-table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table className="chamados-table">
              <thead>
                <tr>
                  <th>Usuário / Nome</th>
                  <th>Cargo Operacional</th>
                  <th>Último Acesso</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 60, textAlign: 'center' }}>Painel</th>
                </tr>
              </thead>
              <tbody>
                {filteredProfiles.map(p => (
                  <tr key={p.id} style={{ opacity: p.is_active === false ? 0.5 : 1, transition: 'opacity 0.3s' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ 
                          width: 36, height: 36, borderRadius: '10px', 
                          background: p.role === 'admin' ? 'linear-gradient(135deg, var(--success), #059669)' : 'linear-gradient(135deg, var(--accent), var(--accent-dark))',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'white', fontWeight: 'bold', fontSize: 13
                        }}>
                          {p.role === 'admin' ? <Shield size={18} /> : <Users size={18} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.full_name || 'Usuário NSG'}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{p.id.slice(0, 16)}…</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className={`status-badge ${p.role === 'admin' ? 'status-concluido' : 'status-aberto'}`} style={{ padding: '4px 12px' }}>
                        <select 
                          value={p.role} 
                          onChange={(e) => updateRole(p.id, e.target.value)}
                          style={{ 
                            background: 'transparent', border: 'none', color: 'inherit', 
                            cursor: 'pointer', fontSize: 11, fontWeight: 700,
                            textTransform: 'uppercase', outline: 'none'
                          }}
                        >
                          <option value="engineer" style={{ background: '#1c253d' }}>ENGENHEIRO</option>
                          <option value="admin" style={{ background: '#1c253d' }}>ADMINISTRADOR</option>
                        </select>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatLastSeen(p.last_seen_at)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        title={p.is_active === false ? 'Ativar acesso' : 'Desativar acesso'}
                        onClick={() => toggleActive(p.id, p.is_active !== false)}
                        style={{
                          padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 700,
                          border: '1px solid', cursor: 'pointer', transition: 'all 0.2s',
                          borderColor: p.is_active === false ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)',
                          background: p.is_active === false ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                          color: p.is_active === false ? '#F87171' : '#34D399',
                        }}
                      >
                        {p.is_active === false ? 'INATIVO' : 'ATIVO'}
                      </button>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button className="icon-btn" title="Configurações Externas" onClick={() => window.open(`https://supabase.com/dashboard/project/kcjqqrhaddriygulsrwv/auth/users`, '_blank')}>
                        <ExternalLink size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredProfiles.length === 0 && (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      <Users size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                      <p>Nenhum usuário localizado com estes filtros.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ 
        marginTop: 32, 
        padding: '16px 20px', 
        background: 'rgba(59, 130, 246, 0.03)', 
        borderRadius: 14, 
        border: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: 16
      }}>
        <div className="icon-box-primary" style={{ width: 32, height: 32, minWidth: 32, background: 'rgba(59, 130, 246, 0.1)' }}>
          <ShieldCheck size={16} />
        </div>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          <b>Gestão de Acessos:</b> Para convidar novos membros, utilize o botão azul acima. Após o primeiro login do convidado, 
          ele aparecerá nesta lista automaticamente para você definir as permissões finais.
        </p>
      </div>
    </div>
  )
}
