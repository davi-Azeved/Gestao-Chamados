import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  Upload,
  LogOut,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  CalendarDays,
  FileSpreadsheet,
  Building2,
  Shield,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useChamadosStore } from '../../store/chamadosStore'
import { useState, useMemo } from 'react'

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/chamados',  icon: ClipboardList,  label: 'Chamados por Área' },
  { to: '/unidade',   icon: Building2,      label: 'Dossiê de Unidade' },
  { to: '/graficos',  icon: BarChart3,      label: 'Gráficos' },
  { to: '/timeline',  icon: CalendarDays,   label: 'Linha do Tempo' },
  { to: '/comparativo', icon: GitCompareArrows, label: 'Comparativo' },
  { to: '/relatorios', icon: FileSpreadsheet, label: 'Relatórios' },
  { to: '/upload',    icon: Upload,         label: 'Upload de Planilha' },
]

export default function Sidebar() {
  const { profile, logout } = useAuthStore()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = () => {
    logout()
  }

  const user = useAuthStore(s => s.user)
  const isSuperAdmin = user?.email?.toLowerCase() === 'davviazz@gmail.com'
  const isAdmin = profile?.role === 'admin' || isSuperAdmin

  const displayName = isSuperAdmin ? 'Davi Azevedo' : (profile?.full_name || 'Usuário')
  const displayRole = isSuperAdmin || profile?.role === 'admin' ? 'Administrador' : 'Engenheiro'
  const initials = isSuperAdmin ? 'DA' : (profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'NS')

  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">NSG</div>
        <div className="sidebar-logo-text">
          <span>NSG ENGENHARIA</span>
          <span>Gestão de Chamados</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <span className="nav-section-label">Menu Principal</span>
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} />
            <span className="nav-label">{label}</span>
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <div style={{ height: 1, background: 'var(--border)', margin: '16px 12px' }} />
            <span className="nav-section-label">Administração</span>
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-item${isActive ? ' active-admin' : ''}`}
              title={collapsed ? 'Administração' : undefined}
            >
              <Shield size={18} />
              <span className="nav-label">Gestão de Perfis</span>
            </NavLink>
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar" style={{ background: isAdmin ? 'var(--accent)' : 'var(--bg-card)' }}>
            {initials}
          </div>
          {!collapsed && (
            <div className="user-info">
              <span style={{ fontWeight: 600 }}>{displayName}</span>
              <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {displayRole}
              </span>
            </div>
          )}
          <button className="logout-btn" onClick={handleLogout} title="Sair">
            <LogOut size={16} />
          </button>
        </div>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className="collapse-btn"
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  )
}
