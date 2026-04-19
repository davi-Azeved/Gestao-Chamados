import { useLocation } from 'react-router-dom'
import { useChamadosStore } from '../../store/chamadosStore'
import { useThemeStore } from '../../store/themeStore'
import { FileSpreadsheet, Sun, Moon, MonitorPlay } from 'lucide-react'
import { Link } from 'react-router-dom'

const PAGE_TITLES = {
  '/dashboard': { title: 'Dashboard', desc: 'Visão geral dos chamados técnicos' },
  '/chamados':  { title: 'Chamados por Área', desc: 'Listagem de chamados organizados por localidade' },
  '/unidade':   { title: 'Dossiê de Unidade', desc: 'Inteligência e performance analítica por agência' },
  '/graficos':  { title: 'Gráficos & Estatísticas', desc: 'Análise visual da distribuição de chamados' },
  '/timeline':  { title: 'Linha do Tempo', desc: 'Histórico cronológico das movimentações de chamados' },
  '/comparativo': { title: 'Comparativo', desc: 'Análise comparativa entre planilhas de períodos diferentes' },
  '/relatorios': { title: 'Relatórios', desc: 'Geração de relatórios consolidados em PDF e Excel' },
  '/upload':    { title: 'Upload de Planilha', desc: 'Importe uma planilha Excel para atualizar os dados' },
}

export default function Topbar() {
  const location = useLocation()
  const { fileName, uploadedAt } = useChamadosStore()
  const { theme, toggleTheme } = useThemeStore()
  const info = PAGE_TITLES[location.pathname] || { title: 'NSG Engenharia', desc: '' }

  const formattedDate = uploadedAt
    ? new Date(uploadedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{info.title}</div>
        <div className="topbar-subtitle">{info.desc}</div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {fileName && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 8, padding: '6px 12px' }}>
            <FileSpreadsheet size={14} color="var(--accent-light)" />
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-light)' }}>{fileName}</div>
              {formattedDate && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Importado em {formattedDate}</div>}
            </div>
          </div>
        )}

        {/* TV Mode */}
        {fileName && (
          <Link
            to="/tv"
            title="Modo Apresentação (TV)"
            className="tv-mode-btn"
            style={{ 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 32, height: 32, borderRadius: 8,
              background: 'rgba(16,185,129,0.1)', color: '#10B981',
              textDecoration: 'none',
              transition: 'all 0.2s'
            }}
          >
            <MonitorPlay size={16} />
          </Link>
        )}

        {/* Theme toggle */}
        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          aria-label="Alternar tema"
        >
          {theme === 'dark'
            ? <Sun size={16} />
            : <Moon size={16} />
          }
        </button>
      </div>
    </header>
  )
}
