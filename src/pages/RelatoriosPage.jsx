import { useState, useMemo } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { exportToExcel } from '../utils/exportExcel'
import { exportToPdf } from '../utils/exportPdf'
import { CANONICAL_BASES } from '../utils/excelParser'
import { 
  FileSpreadsheet, Download, Filter, Search, 
  Calendar, Briefcase, MapPin, Building2, AlertTriangle, ArrowRight, Upload 
} from 'lucide-react'
import TicketModal from '../components/ui/TicketModal'
import { useNavigate } from 'react-router-dom'

export default function RelatoriosPage() {
  const { chamados, bases, fileName, uploadedAt } = useChamadosStore()
  const navigate = useNavigate()

  // Filtros
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [baseSelecionada, setBaseSelecionada] = useState('Todas')
  const [statusSelecionado, setStatusSelecionado] = useState('Todos')
  const [tipoServiceSelecionado, setTipoServiceSelecionado] = useState('Todos')
  const [searchText, setSearchText] = useState('')
  const [exportingPdf, setExportingPdf] = useState(false)
  const [selectedChamado, setSelectedChamado] = useState(null)

  // Extract unique items for select
  const uniqueItems = useMemo(() => {
    const items = new Set()
    chamados.forEach(c => {
      if (c._item && c._item !== '—') items.add(c._item)
    })
    return Array.from(items).sort()
  }, [chamados])

  // Filter application
  const filteredChamados = useMemo(() => {
    return chamados.filter(c => {
      // Data
      if (dataInicio && c._data) {
        if (new Date(c._data) < new Date(dataInicio + 'T00:00:00')) return false
      }
      if (dataFim && c._data) {
        if (new Date(c._data) > new Date(dataFim + 'T23:59:59')) return false
      }
      // Base
      if (baseSelecionada !== 'Todas' && c._base !== baseSelecionada) return false
      // Status
      if (statusSelecionado !== 'Todos' && c._statusClass !== statusSelecionado) return false
      // Tipo (Item)
      if (tipoServiceSelecionado !== 'Todos') {
        const cItem = c._item && c._item !== '—' ? c._item : 'Sem Tipo'
        if (tipoServiceSelecionado === 'Sem Tipo' && cItem !== 'Sem Tipo') return false
        if (tipoServiceSelecionado !== 'Sem Tipo' && c._item !== tipoServiceSelecionado) return false
      }
      // Busca Textual
      if (searchText) {
        const s = searchText.toLowerCase()
        const match = (
          (c._numero && c._numero.toString().toLowerCase().includes(s)) ||
          (c._agencia && c._agencia.toLowerCase().includes(s)) ||
          (c._item && c._item.toLowerCase().includes(s)) ||
          (c._descricao && c._descricao.toLowerCase().includes(s))
        )
        if (!match) return false
      }
      return true
    })
  }, [chamados, dataInicio, dataFim, baseSelecionada, statusSelecionado, tipoServiceSelecionado, searchText])

  // Resumo
  const totalFiltrados = filteredChamados.length
  const valorTotalFiltrado = filteredChamados
    .filter(c => c._statusClass !== 'concluido')
    .reduce((acc, c) => acc + (c._valor || 0), 0)

  const handleExportExcel = () => {
    let title = 'Relatório Customizado'
    if (baseSelecionada !== 'Todas') title += ` - ${baseSelecionada}`
    exportToExcel(filteredChamados, null, fileName, title, false)
  }

  const handleExportPdf = async () => {
    setExportingPdf(true)
    try {
      let title = 'Relatório Customizado'
      if (baseSelecionada !== 'Todas') title += ` - ${baseSelecionada}`
      await exportToPdf({
        chamados: filteredChamados,
        fileName,
        filtroBase: title,
        uploadedAt,
        applyFilter: false
      })
    } finally {
      setExportingPdf(false)
    }
  }

  if (chamados.length === 0) {
    return (
      <div className="empty-state animate-in" style={{ minHeight: '60vh' }}>
        <div style={{ width: 80, height: 80, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <FileSpreadsheet size={36} color="var(--accent)" />
        </div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Nenhum dado disponível</h3>
        <p style={{ marginBottom: 24, fontSize: 14 }}>Importe uma planilha Excel para gerar relatórios customizados.</p>
        <button
          onClick={() => navigate('/upload')}
          className="btn-primary"
          style={{ width: 'auto', padding: '12px 28px', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Upload size={16} />
          Fazer Upload de Planilha
        </button>
      </div>
    )
  }

  return (
    <div className="animate-in">


      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 340px) 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Painel de Filtros */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '20px', color: 'var(--text-primary)', fontWeight: 600 }}>
            <Filter size={18} className="text-accent" /> Filtros do Relatório
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Texto Livre */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-subtle)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Busca Textual
              </label>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-subtle)' }} />
                <input
                  type="text"
                  placeholder="ID, Agência, Local, Solicitante..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: 38, width: '100%', height: 38 }}
                />
              </div>
            </div>

            {/* Data Range */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-subtle)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Período de Abertura
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: 13 }}
                  title="Data Inicial"
                />
                <input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: 13 }}
                  title="Data Final"
                />
              </div>
            </div>

            {/* Base Regional */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-subtle)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Base Regional
              </label>
              <select value={baseSelecionada} onChange={e => setBaseSelecionada(e.target.value)} className="form-input" style={{ width: '100%', height: 38, padding: '0 12px' }}>
                <option value="Todas">Todas as Bases</option>
                {CANONICAL_BASES.filter((b) => bases.includes(b)).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
                {bases.filter((b) => !CANONICAL_BASES.includes(b)).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-subtle)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Status do Chamado
              </label>
              <select value={statusSelecionado} onChange={e => setStatusSelecionado(e.target.value)} className="form-input" style={{ width: '100%', height: 38, padding: '0 12px' }}>
                <option value="Todos">Todos os Status</option>
                <option value="aberto">Abertos / Novos</option>
                <option value="atendimento">Em Atendimento</option>
                <option value="orcamento">Em Orçamento</option>
                <option value="concluido">Concluídos</option>
                <option value="rejeitado">Rejeitados/Cancelados</option>
              </select>
            </div>

            {/* Tipo de Serviço */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-subtle)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Tipo de Serviço (Item)
              </label>
              <select value={tipoServiceSelecionado} onChange={e => setTipoServiceSelecionado(e.target.value)} className="form-input" style={{ width: '100%', height: 38, padding: '0 12px' }}>
                <option value="Todos">Todos os Tipos</option>
                {uniqueItems.map((item) => (
                  <option key={item} value={item}>{item.length > 35 ? item.substring(0, 35) + '...' : item}</option>
                ))}
                <option value="Sem Tipo">Sem Tipo Definido</option>
              </select>
            </div>

            <div style={{ marginTop: '8px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
              <button 
                className="btn-clear-form"
                onClick={() => {
                  setSearchText(''); setDataInicio(''); setDataFim('');
                  setBaseSelecionada('Todas'); setStatusSelecionado('Todos'); setTipoServiceSelecionado('Todos');
                }}
              >
                Limpar Filtros
              </button>
            </div>

          </div>
        </div>

        {/* Painel de Resultados e Exportação */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div className="stats-card">
              <div className="stats-icon" style={{ background: 'rgba(59,130,246,0.1)' }}>
                <FileSpreadsheet size={24} color="#3B82F6" />
              </div>
              <div className="stats-info">
                <div className="stats-value">{totalFiltrados}</div>
                <div className="stats-label">Chamados Filtrados</div>
              </div>
            </div>
            {statusSelecionado !== 'concluido' && (
              <div className="stats-card">
                <div className="stats-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
                  <Briefcase size={24} color="#10B981" />
                </div>
                <div className="stats-info">
                  <div className="stats-value" style={{ fontSize: 20 }}>
                    {valorTotalFiltrado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </div>
                  <div className="stats-label">Valor em Aberto Filtrado</div>
                </div>
              </div>
            )}
          </div>

          {/* Export Actions */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>Exportar Dados Filtrados</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Gere relatórios apenas com os {totalFiltrados} chamados exibidos atualmente.</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexShrink: 0, flexWrap: 'nowrap' }}>
              <button
                onClick={handleExportExcel}
                disabled={totalFiltrados === 0}
                className="btn-excel"
              >
                <FileSpreadsheet size={18} />
                Gerar Excel
              </button>
              <button
                onClick={handleExportPdf}
                disabled={exportingPdf || totalFiltrados === 0}
                className="btn-pdf"
              >
                <Download size={18} />
                {exportingPdf ? 'Gerando PDF...' : 'Gerar PDF'}
              </button>
            </div>
          </div>

          {/* Preview Table */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', flex: 1 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>Pré-visualização (Últimos 10)</h3>
            
            {totalFiltrados === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                Nenhum chamado corresponde aos filtros atuais.
              </div>
            ) : (
              <div className="chamados-table-wrapper">
                <table className="chamados-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Agência</th>
                      <th>Status</th>
                      <th>Tipo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChamados.slice(0, 10).map((c) => (
                      <tr 
                        key={c._numero}
                        onClick={() => setSelectedChamado(c)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td style={{ fontWeight: 600, color: 'var(--accent-light)' }}>{c._numero}</td>
                        <td>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180 }}>
                            {c._agencia}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c._base}</div>
                        </td>
                        <td>
                          <span className={`status-badge status-${c._statusClass}`}>
                            {c._statusLabel || c._status || 'Aberto'}
                          </span>
                        </td>
                        <td>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 160, fontSize: 12 }}>
                            {c._item && c._item !== '—' ? c._item : <span style={{ color: 'var(--text-muted)' }}>Sem Tipo</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {totalFiltrados > 10 && (
              <div style={{ textAlign: 'center', paddingTop: '16px', fontSize: 12, color: 'var(--text-muted)' }}>
                Exibindo 10 de {totalFiltrados} resultados.
              </div>
            )}
          </div>

        </div>
      </div>

      <TicketModal chamado={selectedChamado} onClose={() => setSelectedChamado(null)} />
    </div>
  )
}
