import { useState, useMemo, useRef, Fragment } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  MapPin, ChevronDown, ChevronUp, Search, Upload, Filter,
  FileSpreadsheet, Building2, AlertTriangle, X, Download,
  ArrowUpDown, ArrowUp, ArrowDown,
} from 'lucide-react'
import { formatCurrency, CANONICAL_BASES } from '../utils/excelParser'
import { exportToExcel } from '../utils/exportExcel'
import { exportToPdf } from '../utils/exportPdf'
import TicketModal from '../components/ui/TicketModal'

// ─── Status config ─────────────────────────────────────────────────────────────
const STATUS_STYLE = {
  aberto:      { bg: 'rgba(59,130,246,0.15)',   color: '#60A5FA' },
  atendimento: { bg: 'rgba(245,158,11,0.15)',   color: '#FCD34D' },
  orcamento:   { bg: 'rgba(139,92,246,0.15)',   color: '#A78BFA' },
  rejeitado:   { bg: 'rgba(239,68,68,0.15)',    color: '#F87171' },
  concluido:   { bg: 'rgba(16,185,129,0.15)',   color: '#34D399' },
}

// MELHORIA 2 — Quick filter definitions
const QUICK_FILTERS = [
  { key: 'all',         label: 'Todos',             color: '#94A3B8' },
  { key: 'aberto',      label: 'Aberto',            color: '#60A5FA' },
  { key: 'atendimento', label: 'Em Atendimento',    color: '#FCD34D' },
  { key: 'orcamento',   label: 'Orçamento Enviado', color: '#A78BFA' },
  { key: 'rejeitado',   label: 'Orç. Rejeitado',    color: '#F87171' },
  { key: 'risco',       label: 'Em Risco',          color: '#F97316' },
  { key: 'vencidos_recentes', label: 'Chamados no Prazo', color: '#EAB308' },
  { key: 'vencidos_antigos',  label: 'Chamados Vencidos',    color: '#EF4444' },
  { key: 'vencidos',          label: 'Vencidos (Todos)',  color: '#94A3B8' },
]

function StatusBadge({ statusClass, statusLabel }) {
  const style = STATUS_STYLE[statusClass] || STATUS_STYLE.aberto
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      fontSize: 11.5, fontWeight: 600, whiteSpace: 'nowrap',
      background: style.bg, color: style.color,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: style.color, flexShrink: 0 }} />
      {statusLabel}
    </span>
  )
}

// ─── MELHORIA 4 — Sort icon helper ───────────────────────────────────────────
function SortIcon({ colKey, sortConfig }) {
  if (sortConfig.key !== colKey) return <ArrowUpDown size={12} className="sort-icon" style={{ display: 'inline-flex', marginLeft: 4, opacity: 0.4 }} />
  return sortConfig.dir === 'asc'
    ? <ArrowUp size={12} style={{ display: 'inline-flex', marginLeft: 4, color: 'var(--accent-light)' }} />
    : <ArrowDown size={12} style={{ display: 'inline-flex', marginLeft: 4, color: 'var(--accent-light)' }} />
}

// ─── Agencia sub-section ───────────────────────────────────────────────────────
const PAGE_SIZE = 50

function AgenciaSection({ agenciaName, chamados, color, sortConfig, onSort, onChamadoClick, fileName, uploadedAt }) {
  const [collapsed, setCollapsed] = useState(false)
  const [expandedId, setExpandedId] = useState(null)
  const [page, setPage] = useState(0)

  // MELHORIA 4 — Apply sort
  const sortedChamados = useMemo(() => {
    if (!sortConfig.key) return chamados
    return [...chamados].sort((a, b) => {
      let av, bv
      switch (sortConfig.key) {
        case 'numero':  av = a._numero;      bv = b._numero;      break
        case 'data':    av = a._data;        bv = b._data;        break
        case 'prazo':   av = a._prazo;       bv = b._prazo;       break
        case 'valor':   av = a._valor || 0;  bv = b._valor || 0;  break
        case 'status':  av = a._statusLabel; bv = b._statusLabel; break
        default: return 0
      }
      // Handle nulls (push null dates to end)
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      let cmp
      if (av instanceof Date || typeof av === 'number') {
        cmp = av < bv ? -1 : av > bv ? 1 : 0
      } else {
        cmp = String(av).localeCompare(String(bv), 'pt-BR')
      }
      return sortConfig.dir === 'asc' ? cmp : -cmp
    })
  }, [chamados, sortConfig])

  // Reset page on sort/filter changes
  const totalPages = Math.ceil(sortedChamados.length / PAGE_SIZE)
  // pagedChamados equals the full list when total <= PAGE_SIZE
  const pagedChamados = sortedChamados.length > PAGE_SIZE
    ? sortedChamados.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
    : sortedChamados

  const handleSort = (key) => { onSort(key); setPage(0) }

  const thProps = (key) => ({
    className: `sortable-th${sortConfig.key === key ? ' sorted' : ''}`,
    onClick: () => handleSort(key),
  })

  return (
    <div style={{ marginBottom: 16 }}>
      {/* Agência header */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 14px', marginBottom: 10,
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid var(--border)',
          borderRadius: 10, cursor: 'pointer',
          transition: 'background 0.2s',
        }}
        onClick={() => setCollapsed((c) => !c)}
      >
        <Building2 size={13} color={color} />
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>
          {agenciaName}
        </span>
        <span style={{
          background: color + '22', color, borderRadius: 20,
          padding: '2px 9px', fontSize: 11, fontWeight: 700,
        }}>
          {chamados.length}
        </span>
        <div style={{ color: 'var(--text-subtle)', display: 'flex', transition: 'transform 0.3s', transform: collapsed ? 'rotate(180deg)' : 'none' }}>
          <ChevronUp size={14} />
        </div>
      </div>

      {/* Table */}
      <div style={{
        maxHeight: collapsed ? 0 : 9999, overflow: 'hidden',
        opacity: collapsed ? 0 : 1,
        transition: 'max-height 0.4s ease, opacity 0.3s ease',
        paddingLeft: 16,
      }}>
        <div className="chamados-table-wrapper">
          <table className="chamados-table">
            <thead>
              <tr>
                <th {...thProps('numero')}>
                  Nº Chamado <SortIcon colKey="numero" sortConfig={sortConfig} />
                </th>
                <th>Contrato</th>
                <th>Item / Tipo</th>
                <th>Descrição</th>
                <th {...thProps('status')}>
                  Status <SortIcon colKey="status" sortConfig={sortConfig} />
                </th>
                <th {...thProps('data')}>
                  Dt. Abertura <SortIcon colKey="data" sortConfig={sortConfig} />
                </th>
                <th {...thProps('prazo')}>
                  Prazo <SortIcon colKey="prazo" sortConfig={sortConfig} />
                </th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {pagedChamados.map((c) => {
                const isExpanded = expandedId === c._id
                const rowBg = c._vencido 
                  ? (c._vencidoTipo === 'risco' ? 'rgba(249,115,22,0.06)' : c._vencidoTipo === 'recente' ? 'rgba(234,179,8,0.06)' : 'rgba(239,68,68,0.04)') 
                  : 'transparent'
                
                return (
                  <Fragment key={c._id}>
                    <tr
                      onClick={() => setExpandedId(isExpanded ? null : c._id)}
                      style={{
                        background: isExpanded ? 'rgba(59,130,246,0.08)' : rowBg,
                        borderLeft: isExpanded ? '3px solid var(--accent)' : 'none',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      className="hover-card"
                    >
                      <td style={{ fontWeight: 600, color: 'var(--accent-light)', whiteSpace: 'nowrap' }}>
                        {c._numero}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {c._contrato}
                      </td>
                      <td style={{ maxWidth: 160 }}>
                        {c._item !== '—' ? (
                          <span style={{
                            display: 'inline-block', maxWidth: 155,
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            background: 'rgba(99,102,241,0.1)', color: '#818CF8',
                            borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 600,
                          }} title={c._item}>{c._item}</span>
                        ) : <span style={{ color: 'var(--text-subtle)' }}>—</span>}
                      </td>
                      <td style={{ maxWidth: 280 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c._descricao}>
                          {c._descricao}
                        </div>
                      </td>
                      <td>
                        <StatusBadge statusClass={c._statusClass} statusLabel={c._statusLabel} />
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                        {c._dataStr}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {c._prazoStr !== '—' ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            fontSize: 12, fontWeight: c._vencido ? 700 : 400,
                            color: c._vencido ? (c._vencidoTipo === 'risco' ? '#F97316' : c._vencidoTipo === 'recente' ? '#EAB308' : '#F87171') : 'var(--text-muted)',
                          }}>
                            {c._vencido && <AlertTriangle size={11} />}
                            {c._prazoStr}
                          </span>
                        ) : <span style={{ color: 'var(--text-subtle)' }}>—</span>}
                      </td>
                      <td style={{ textAlign: 'center', padding: '0 8px' }}>
                        <ChevronDown 
                          size={16} 
                          style={{ 
                            color: 'var(--text-subtle)', 
                            transition: 'transform 0.3s ease',
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          }} 
                        />
                      </td>
                    </tr>
                    
                    {isExpanded && (
                      <tr style={{ background: 'rgba(59,130,246,0.04)' }} onClick={(e) => e.stopPropagation()}>
                        <td colSpan={8} style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', gap: '32px' }}>
                            <div style={{ flex: 1 }}>
                              <h4 style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-subtle)', marginBottom: 8, letterSpacing: '0.8px', fontWeight: 700 }}>Descrição Completa</h4>
                              <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.6, margin: 0, fontWeight: 400 }}>{c._descricao}</p>
                              
                              <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                                <button 
                                  onClick={() => {
                                    try { 
                                      console.log('[NSG] Exportando Excel do chamado:', c._numero)
                                      exportToExcel([c], null, fileName || 'Chamado', `Chamado_${c._numero}`, false)
                                    } catch(err) { 
                                      console.error('Erro ao exportar Excel:', err)
                                      alert('Erro ao exportar Excel: ' + err.message)
                                    }
                                  }}
                                  className="btn-excel"
                                  style={{ padding: '6px 12px', fontSize: 11.5, gap: 6 }}
                                >
                                  <FileSpreadsheet size={14} /> Exportar Excel
                                </button>
                                <button 
                                  onClick={async () => {
                                    try { 
                                      await exportToPdf({ chamados: [c], fileName: fileName || 'Chamado', filtroBase: `Chamado_${c._numero}`, uploadedAt, applyFilter: false })
                                    } catch(err) { 
                                      console.error('Erro ao exportar PDF:', err)
                                      alert('Erro ao exportar PDF: ' + err.message)
                                    }
                                  }}
                                  className="btn-pdf"
                                  style={{ padding: '6px 12px', fontSize: 11.5, gap: 6 }}
                                >
                                  <Download size={14} /> Exportar PDF
                                </button>
                              </div>
                            </div>
                            
                            <div style={{ width: '240px', display: 'flex', flexDirection: 'column', gap: '16px', paddingLeft: '24px', borderLeft: '1px solid var(--border)' }}>
                              <div>
                                <h4 style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-subtle)', marginBottom: 6, letterSpacing: '0.5px' }}>Unidade / Agência</h4>
                                <div style={{ fontSize: 13, color: 'var(--text-primary)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                                  <Building2 size={13} style={{ marginTop: 2 }} /> 
                                  <span>{c._unidade}</span>
                                </div>
                              </div>
                              <div>
                                <h4 style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-subtle)', marginBottom: 6, letterSpacing: '0.5px' }}>Valor de Providência</h4>
                                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent-light)' }}>
                                  {c._valorStr}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {sortedChamados.length > PAGE_SIZE && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Página {page + 1} de {totalPages} &nbsp;·&nbsp; {sortedChamados.length} chamados no total
            </span>
            <button
              disabled={page === 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
              style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.4 : 1, fontSize: 12, fontWeight: 600 }}
            >
              ← Anterior
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid', borderColor: page === i ? 'var(--accent)' : 'var(--border)', background: page === i ? 'var(--accent)' : 'var(--bg-card)', color: page === i ? 'white' : 'var(--text-muted)', cursor: 'pointer', fontSize: 12, fontWeight: 600, display: totalPages > 8 && Math.abs(i - page) > 2 && i !== 0 && i !== totalPages - 1 ? 'none' : undefined }}
              >
                {i + 1}
              </button>
            ))}
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.4 : 1, fontSize: 12, fontWeight: 600 }}
            >
              Próxima →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Base section ──────────────────────────────────────────────────────────────
const BASE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4']

function BaseSection({ baseName, agencias, agenciaMap, color, sortConfig, onSort, filterStatus, onChamadoClick, fileName, uploadedAt }) {
  const isStatusFiltered = filterStatus !== 'all'
  const [collapsed, setCollapsed] = useState(isStatusFiltered)
  const allChamados = agencias.flatMap(ag => agenciaMap[ag] || [])
  const totalChamados = allChamados.length

  const statusCounts = {}
  allChamados.forEach(c => {
    const s = c._statusLabel || c._status || 'Aberto'
    statusCounts[s] = { count: (statusCounts[s]?.count || 0) + 1, class: c._statusClass }
  })
  const dist = Object.entries(statusCounts).map(([label, {count, class: cl}]) => ({ label, count, class: cl }))

  return (
    <div className="area-section animate-in">
      <div className="area-header" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }} onClick={() => setCollapsed((c) => !c)}>
        <div className="area-badge" style={{ background: color + '1A', borderColor: color + '44', color, flexShrink: 0 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
          <MapPin size={14} />
          {baseName}
          <span className="area-count" style={{ background: color }}>
            {totalChamados}
          </span>
          <span style={{ fontSize: 11, opacity: 0.7, fontWeight: 400 }}>
            · {agencias.length} agência{agencias.length !== 1 ? 's' : ''}
          </span>
        </div>
        {collapsed && isStatusFiltered && (
          <div style={{ display: 'flex', gap: 6, flex: 1, marginLeft: 12, overflowX: 'auto', paddingBottom: 2 }}>
            {dist.map(d => (
              <StatusBadge key={d.label} statusClass={d.class} statusLabel={`${d.count} ${d.label}`} />
            ))}
          </div>
        )}
        <div className={`area-chevron${collapsed ? ' collapsed' : ''}`} style={{ marginLeft: 'auto' }}>
          <ChevronUp size={16} />
        </div>
      </div>

      <div className={`area-content${collapsed ? ' collapsed' : ''}`}>
        {agencias.map((ag, i) => (
          <AgenciaSection
            key={ag}
            agenciaName={ag}
            chamados={agenciaMap[ag] || []}
            color={BASE_COLORS[(BASE_COLORS.indexOf(color) + i + 1) % BASE_COLORS.length]}
            sortConfig={sortConfig}
            onSort={onSort}
            onChamadoClick={onChamadoClick}
            fileName={fileName}
            uploadedAt={uploadedAt}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function ChamadosPage() {
  const { getChamadosByBaseAgencia, bases, chamados, fileName, uploadedAt } = useChamadosStore()
  const navigate     = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  // ── Filter states ──────────────────────────────────────────────────────────
  const [search, setSearch]           = useState(searchParams.get('q') || '')
  const [filterBase, setFilterBase]   = useState(searchParams.get('area') || 'all')
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || 'all')
  const [dateFrom, setDateFrom]       = useState('')
  const [dateTo, setDateTo]           = useState('')
  const [selectedChamado, setSelectedChamado] = useState(null)

  // MELHORIA 4 — Sort state (global, applied before grouping per agência)
  const [sortConfig, setSortConfig]   = useState({ key: null, dir: 'asc' })

  const handleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    )
  }

  // MELHORIA 3 — Clear all filters
  const clearFilters = () => {
    setSearch('')
    setFilterBase('all')
    setFilterStatus('all')
    setDateFrom('')
    setDateTo('')
    setSortConfig({ key: null, dir: 'asc' })
  }

  const isFiltered = search || filterBase !== 'all' || filterStatus !== 'all' || dateFrom || dateTo

  const byBaseAgencia = useMemo(() => getChamadosByBaseAgencia(), [chamados])

  // ── Combined filter function for a chamado ────────────────────────────────
  const chamadoPassesFilters = (c) => {
    // Text filter
    if (search.trim()) {
      const q = search.toLowerCase()
      const inText =
        c._numero.toLowerCase().includes(q) ||
        c._descricao.toLowerCase().includes(q) ||
        c._contrato.toLowerCase().includes(q) ||
        c._item.toLowerCase().includes(q) ||
        c._unidade.toLowerCase().includes(q) ||
        c._agencia.toLowerCase().includes(q) ||
        c._base.toLowerCase().includes(q) ||
        c._statusLabel.toLowerCase().includes(q)
      if (!inText) return false
    }

    // Status filter (MELHORIA 2)
    if (filterStatus !== 'all') {
      if (filterStatus === 'vencidos') {
        if (!c._vencido) return false
      } else if (filterStatus === 'risco') {
        if (!c._vencido || c._vencidoTipo !== 'risco') return false
      } else if (filterStatus === 'vencidos_recentes') {
        if (!c._vencido || c._vencidoTipo !== 'recente') return false
      } else if (filterStatus === 'vencidos_antigos') {
        if (!c._vencido || c._vencidoTipo !== 'antigo') return false
      } else {
        if (c._statusClass !== filterStatus) return false
      }
    }

    // Date filter (MELHORIA 3)
    if (dateFrom && c._data) {
      const from = new Date(dateFrom)
      from.setHours(0, 0, 0, 0)
      if (c._data < from) return false
    }
    if (dateTo && c._data) {
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      if (c._data > to) return false
    }

    return true
  }

  // ── Base/agency filtering ─────────────────────────────────────────────────
  const filteredBases = useMemo(() => {
    let list = filterBase === 'all' ? bases : bases.filter((b) => b === filterBase)
    return list.filter((base) => {
      const agMap = byBaseAgencia[base] || {}
      return Object.values(agMap).some((chamadosList) =>
        chamadosList.some(chamadoPassesFilters)
      )
    })
  }, [bases, search, filterBase, filterStatus, dateFrom, dateTo, byBaseAgencia])

  const getFilteredAgencias = (base) => {
    const agMap = byBaseAgencia[base] || {}
    return Object.keys(agMap).sort().filter((ag) =>
      agMap[ag]?.some(chamadoPassesFilters)
    )
  }

  const getFilteredChamadosForAg = (base, ag) => {
    return (byBaseAgencia[base]?.[ag] || []).filter(chamadoPassesFilters)
  }

  if (!chamados.length) {
    return (
      <div className="empty-state animate-in" style={{ minHeight: '60vh' }}>
        <div style={{ width: 80, height: 80, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <FileSpreadsheet size={36} color="var(--accent)" />
        </div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Nenhum chamado disponível</h3>
        <p style={{ marginBottom: 24, fontSize: 14 }}>Faça o upload de uma planilha Excel para visualizar os chamados por área.</p>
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

  const totalVisible = filteredBases.reduce((acc, base) => {
    const ags = getFilteredAgencias(base)
    return acc + ags.reduce((a, ag) => a + getFilteredChamadosForAg(base, ag).length, 0)
  }, 0)

  return (
    <div className="animate-in">
      {/* ── Toolbar ──────────────────────────────────────────────────────────── */}
      <div style={{ 
        marginBottom: 24, 
        background: 'var(--bg-card)', 
        borderRadius: 16, 
        padding: 20,
        border: '1px solid var(--border)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
      }}>
        {/* Row 1: Search & Base Filter */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 2, minWidth: 300 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: 42, margin: 0, height: 44, fontSize: 13.5 }}
              placeholder="Buscar por nº chamado, contrato, item, agência ou base..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Filter size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: filterBase !== 'all' ? 'var(--accent-light)' : 'var(--text-subtle)', pointerEvents: 'none' }} />
            <select
              className="form-input filter-select"
              style={{ 
                paddingLeft: 42, 
                margin: 0, 
                height: 44, 
                cursor: 'pointer', 
                appearance: 'none',
                background: filterBase !== 'all' ? 'rgba(59,130,246,0.08)' : undefined,
                borderColor: filterBase !== 'all' ? 'rgba(59,130,246,0.3)' : undefined
              }}
              value={filterBase}
              onChange={(e) => setFilterBase(e.target.value)}
            >
              <option value="all">Todas as Bases</option>
              {CANONICAL_BASES.filter((b) => bases.includes(b)).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
              {bases.filter((b) => !CANONICAL_BASES.includes(b)).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <ChevronDown size={14} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', opacity: 0.5 }} />
          </div>
        </div>

        {/* Row 2: Status Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {QUICK_FILTERS.map(({ key, label, color }) => (
            <button
              key={key}
              className={`status-filter-btn${filterStatus === key ? ' active' : ''}`}
              style={{ 
                color: filterStatus === key ? color : undefined,
                borderColor: filterStatus === key ? color + '88' : undefined,
                background: filterStatus === key ? color + '11' : undefined,
                padding: '6px 14px',
                fontSize: 11.5
              }}
              onClick={() => setFilterStatus(key)}
            >
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: key === 'all' ? 'var(--text-muted)' : color,
                flexShrink: 0,
              }} />
              {label}
            </button>
          ))}
        </div>

        {/* Row 3: Date Filters + Clear + Stats */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div className="date-filter-group" style={{ 
            background: 'rgba(255,255,255,0.03)', 
            padding: '6px 14px', 
            borderRadius: 12,
            border: '1px solid var(--border)'
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-subtle)', marginRight: 8 }}>
              Período Abertura:
            </span>
            <input
              type="date"
              className="form-input"
              style={{ margin: 0, width: 135, padding: '4px 10px', fontSize: 12, border: 'none', background: 'transparent' }}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>—</span>
            <input
              type="date"
              className="form-input"
              style={{ margin: 0, width: 135, padding: '4px 10px', fontSize: 12, border: 'none', background: 'transparent' }}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {isFiltered && (
              <button className="btn-clear-filters" onClick={clearFilters} style={{ 
                height: 36, 
                padding: '0 16px',
                borderRadius: 10,
                border: '1px solid rgba(239,68,68,0.3)',
                color: '#F87171'
              }}>
                <X size={14} />
                Limpar Filtros
              </button>
            )}
            
            <div style={{ 
              fontSize: 12, 
              fontWeight: 600, 
              color: 'var(--text-muted)',
              background: 'rgba(255,255,255,0.05)',
              padding: '8px 16px',
              borderRadius: 10,
              border: '1px solid var(--border)'
            }}>
              {totalVisible} <span style={{ fontWeight: 400, opacity: 0.7 }}>chamados encontrados</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sections ─────────────────────────────────────────────────────────── */}
      <div key={filterBase + search + filterStatus + dateFrom + dateTo} className="animate-in">
        {filteredBases.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 0' }}>
            <div style={{ width: 60, height: 60, background: 'rgba(255,255,255,0.03)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Search size={28} color="var(--text-muted)" />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Nenhum resultado encontrado</h3>
            <p style={{ fontSize: 14 }}>Tente outro termo de busca ou ajuste os filtros.</p>
            <button className="btn-clear-filters" onClick={clearFilters} style={{ marginTop: 16 }}>
              <X size={12} />
              Limpar filtros
            </button>
          </div>
        ) : (
          filteredBases.map((base, idx) => {
            const agencias = getFilteredAgencias(base)
            const agMap = {}
            agencias.forEach((ag) => {
              agMap[ag] = getFilteredChamadosForAg(base, ag)
            })
            return (
              <BaseSection
                key={base}
                baseName={base}
                agencias={agencias.filter((ag) => agMap[ag].length > 0)}
                agenciaMap={agMap}
                color={BASE_COLORS[idx % BASE_COLORS.length]}
                sortConfig={sortConfig}
                onSort={handleSort}
                filterStatus={filterStatus}
                onChamadoClick={setSelectedChamado}
                fileName={fileName}
                uploadedAt={uploadedAt}
              />
            )
          })
        )}
      </div>

      <TicketModal chamado={selectedChamado} onClose={() => setSelectedChamado(null)} />
    </div>
  )
}
