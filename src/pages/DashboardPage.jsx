import { useState, Fragment, useMemo } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList, MapPin, Upload,
  ArrowRight, FileSpreadsheet, AlertTriangle,
  DollarSign, Filter, ChevronDown, ChevronUp, Building2, Briefcase, Hash
} from 'lucide-react'
import { formatCurrency, CANONICAL_BASES } from '../utils/excelParser'

const COLORS = ['#3B82F6','#10B981','#F59E0B','#8B5CF6','#EF4444','#06B6D4','#F97316','#EC4899']

const FIXED_AGENCIAS = {
  'São Luís': 33,
  'Imperatriz': 12,
  'Santa Inês': 15
}

function BaseTableRow({ base, idx, stats, navigate }) {
  const [expanded, setExpanded] = useState(false)
  
  // Extrai apenas as agencias desta base
  const agencias = stats.byAgencia
    .filter(ag => ag.name.startsWith(base.name + ' /'))
    .map(ag => {
      const parts = ag.name.split(' / ')
      return { name: parts.length > 1 ? parts[1] : ag.name, value: ag.value }
    })
    .sort((a, b) => b.value - a.value)

  const pctBase = ((base.value / stats.total) * 100).toFixed(1)
  const baseAgenciasCount = FIXED_AGENCIAS[base.name] || 1
  const baseMedia = (base.value / baseAgenciasCount).toFixed(2)

  return (
    <Fragment>
      {/* Linha principal */}
      <tr 
        onClick={() => setExpanded(!expanded)}
        style={{ cursor: 'pointer', background: expanded ? 'rgba(59,130,246,0.04)' : 'transparent', transition: 'background 0.2s' }}
      >
        <td style={{ color: 'var(--text-subtle)', width: 40, whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--accent-light)', display: 'inline-flex', alignItems: 'center' }}>
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
            {idx + 1}
          </div>
        </td>
        <td>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[idx % COLORS.length], flexShrink: 0 }} />
            <span style={{ fontWeight: expanded ? 700 : 400 }}>{base.name}</span>
          </div>
        </td>
        <td style={{ fontWeight: 600, textAlign: 'center' }}>{base.value}</td>
        <td style={{ fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center' }}>{baseMedia}</td>
        <td>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, background: 'var(--border)', borderRadius: 4, height: 6, maxWidth: 120 }}>
              <div style={{ width: `${pctBase}%`, height: '100%', background: COLORS[idx % COLORS.length], borderRadius: 4 }} />
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', minWidth: 40 }}>{pctBase}%</span>
          </div>
        </td>
        <td>
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/chamados?area=${encodeURIComponent(base.name)}`) }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-light)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
          >
            Ver <ArrowRight size={13} />
          </button>
        </td>
      </tr>

      {/* Sub-tabela: Agências */}
      {expanded && agencias.length > 0 && (
        <tr>
          <td colSpan={5} style={{ padding: 0, border: 'none' }}>
            <div style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', padding: '12px 24px 16px 40px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={12} /> Agências de {base.name} ({agencias.length})
              </div>
              
              <div style={{ columnCount: agencias.length > 6 ? 3 : (agencias.length > 3 ? 2 : 1), columnGap: 24 }}>
                {agencias.map((ag, aIdx) => {
                  const pctAg = ((ag.value / base.value) * 100).toFixed(1)
                  const agMedia = (ag.value / baseAgenciasCount).toFixed(2)
                  return (
                    <div 
                      key={ag.name} 
                      onClick={(e) => { e.stopPropagation(); navigate(`/chamados?area=${encodeURIComponent(base.name)}&q=${encodeURIComponent(ag.name)}`) }}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        padding: '6px 12px', 
                        background: 'rgba(255,255,255,0.03)', 
                        borderRadius: 6, 
                        border: '1px solid rgba(255,255,255,0.05)', 
                        cursor: 'pointer', 
                        transition: 'background 0.2s',
                        marginBottom: 8,
                        breakInside: 'avoid',
                        pageBreakInside: 'avoid'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                      title={`Ver chamados da agência ${ag.name}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                        <span style={{ color: 'var(--text-subtle)', fontSize: 11, minWidth: 16 }}>{aIdx+1}</span>
                        <span style={{ fontSize: 13, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ag.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 12 }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }} title="Chamados">{ag.value}</span>
                        <span style={{ fontSize: 13, color: 'var(--text-primary)' }} title="Média / Agência">{agMedia}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', width: 36, textAlign: 'right' }}>{pctAg}%</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  )
}

export default function DashboardPage() {
  const { chamados, getStats, uploadedAt, bases, globalBaseFilter, setGlobalBaseFilter } = useChamadosStore()
  const navigate = useNavigate()
  const stats = useMemo(() => getStats(), [chamados, globalBaseFilter])
  const hasData = chamados.length > 0

  const formattedDate = uploadedAt
    ? new Date(uploadedAt).toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : null

  if (!hasData) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 20 }}>
        <div style={{ width: 80, height: 80, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FileSpreadsheet size={36} color="var(--accent)" />
        </div>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Nenhuma planilha carregada</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, maxWidth: 360 }}>
            Faça o upload de uma planilha Excel para visualizar os chamados técnicos da NSG Engenharia.
          </p>
        </div>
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

  const isFiltered = globalBaseFilter !== 'Todas as Bases'
  
  // Calc extra cards
  const topTipos = stats.byItem.slice(0, 3)
  const topTiposValor = stats.byItemValor.slice(0, 3)
  
  let topAgenciaChamados = null
  let topAgenciaVencidos = null
  
  const filterSet = isFiltered ? chamados.filter(c => c._base === globalBaseFilter) : chamados
  
  const agCt = {}
  const agVenc = {}
  filterSet.forEach(c => {
    agCt[c._agencia] = (agCt[c._agencia] || 0) + 1
    if (c._vencido) {
      agVenc[c._agencia] = (agVenc[c._agencia] || 0) + 1
    }
  })
  
  const sortedAg = Object.entries(agCt).sort((a, b) => b[1] - a[1])
  if (sortedAg.length > 0) topAgenciaChamados = { name: sortedAg[0][0], count: sortedAg[0][1] }
  
  const sortedVenc = Object.entries(agVenc).sort((a, b) => b[1] - a[1])
  if (sortedVenc.length > 0) topAgenciaVencidos = { name: sortedVenc[0][0], count: sortedVenc[0][1] }

  return (
    <div className="animate-in">
      {/* Menu / Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        
        {/* Filtro Global por Base */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'relative', minWidth: 220 }}>
            <Filter size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: isFiltered ? 'var(--accent)' : 'var(--text-subtle)', pointerEvents: 'none' }} />
            <select
              className="form-input filter-select"
              style={{ 
                paddingLeft: 36, margin: 0, cursor: 'pointer', appearance: 'none',
                background: isFiltered ? 'rgba(59,130,246,0.1)' : undefined,
                borderColor: isFiltered ? 'rgba(59,130,246,0.4)' : undefined,
                color: isFiltered ? 'var(--accent-light)' : undefined,
                fontWeight: isFiltered ? 600 : 400
              }}
              value={globalBaseFilter}
              onChange={(e) => setGlobalBaseFilter(e.target.value)}
            >
              <option value="Todas as Bases">Todas as Bases</option>
              {CANONICAL_BASES.filter((b) => bases.includes(b)).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
              {bases.filter((b) => !CANONICAL_BASES.includes(b)).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <ChevronDown size={14} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', opacity: 0.5 }} />
          </div>
          
          {isFiltered && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Mostrando dados apenas da base <strong style={{color: 'var(--accent-light)'}}>{globalBaseFilter}</strong>
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        {/* Total */}
        <div className="stats-card">
          <div className="stats-icon" style={{ background: 'rgba(59,130,246,0.12)' }}>
            <ClipboardList size={22} color="var(--accent-light)" />
          </div>
          <div className="stats-info">
            <div className="stats-value">{stats.total}</div>
            <div className="stats-label">Total de Chamados</div>
          </div>
        </div>

        {/* Bases */}
        {!isFiltered && (
          <div className="stats-card">
            <div className="stats-icon" style={{ background: 'rgba(16,185,129,0.12)' }}>
              <MapPin size={22} color="#34D399" />
            </div>
            <div className="stats-info">
              <div className="stats-value">{bases.length}</div>
              <div className="stats-label">Bases Regionais</div>
            </div>
          </div>
        )}

        {/* Valor total em aberto */}
        <div className="stats-card">
          <div className="stats-icon" style={{ background: 'rgba(245,158,11,0.12)' }}>
            <DollarSign size={22} color="#FCD34D" />
          </div>
          <div className="stats-info">
            <div 
              className="stats-value" 
              style={{ fontSize: 20 }}
              title={formatCurrency(stats.valorTotal)}
            >
              {formatCurrency(stats.valorTotal)}
            </div>
            <div className="stats-label">Valor Total em Aberto</div>
          </div>
        </div>

        {/* Risco */}
        <div
          className="stats-card clickable"
          style={stats.emRisco > 0 ? { borderColor: 'rgba(249,115,22,0.4)', background: 'rgba(249,115,22,0.02)' } : {}}
          onClick={() => navigate('/chamados?status=risco')}
          title="Clique para ver chamados em risco de vencer (15 a 19 dias)"
        >
          <div className="stats-icon" style={{ background: 'rgba(249,115,22,0.12)' }}>
            <AlertTriangle size={22} color="#F97316" />
          </div>
          <div className="stats-info">
            <div className="stats-value" style={{ color: stats.emRisco > 0 ? '#F97316' : undefined }}>
              {stats.emRisco}
            </div>
            <div className="stats-label">Risco (15-19d)</div>
          </div>
          {stats.emRisco > 0 && (
            <ArrowRight size={14} color="#F97316" style={{ opacity: 0.6, flexShrink: 0 }} />
          )}
        </div>

        {/* Vencidos Recentes */}
        <div
          className="stats-card clickable"
          style={stats.vencidosRecentes > 0 ? { borderColor: 'rgba(234,179,8,0.4)', background: 'rgba(234,179,8,0.02)' } : {}}
          onClick={() => navigate('/chamados?status=vencidos_recentes')}
          title="Clique para ver chamados no prazo (até 20 dias)"
        >
          <div className="stats-icon" style={{ background: 'rgba(234,179,8,0.12)' }}>
            <AlertTriangle size={22} color="#EAB308" />
          </div>
          <div className="stats-info">
            <div className="stats-value" style={{ color: stats.vencidosRecentes > 0 ? '#EAB308' : undefined }}>
              {stats.vencidosRecentes}
            </div>
            <div className="stats-label">Chamados no Prazo</div>
          </div>
          {stats.vencidosRecentes > 0 && (
            <ArrowRight size={14} color="#EAB308" style={{ opacity: 0.6, flexShrink: 0 }} />
          )}
        </div>

        {/* Vencidos Antigos */}
        <div
          className="stats-card clickable"
          style={stats.vencidosAntigos > 0 ? { borderColor: 'rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.02)' } : {}}
          onClick={() => navigate('/chamados?status=vencidos_antigos')}
          title="Clique para ver chamados vencidos (mais de 20 dias)"
        >
          <div className="stats-icon" style={{ background: 'rgba(239,68,68,0.12)' }}>
            <AlertTriangle size={22} color="#F87171" />
          </div>
          <div className="stats-info">
            <div className="stats-value" style={{ color: stats.vencidosAntigos > 0 ? '#F87171' : undefined }}>
              {stats.vencidosAntigos}
            </div>
            <div className="stats-label">Chamados Vencidos</div>
          </div>
          {stats.vencidosAntigos > 0 && (
            <ArrowRight size={14} color="#F87171" style={{ opacity: 0.6, flexShrink: 0 }} />
          )}
        </div>
      </div>
      
      {/* Analytics Insight Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '28px' }}>
        
        <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: 12, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Briefcase size={16} color="#A78BFA" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#A78BFA' }}>Top 3 Serviços (Qtd)</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topTipos.map((t, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
                <span style={{ fontWeight: 600, color: 'var(--text-subtle)', marginLeft: 8 }}>{t.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 12, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <DollarSign size={16} color="#10B981" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#10B981' }}>Maiores Custos Financeiros</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topTiposValor.map((t, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
                <span style={{ fontWeight: 600, color: 'var(--text-subtle)', marginLeft: 8 }}>
                  {t.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {topAgenciaChamados && (
          <div style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Building2 size={16} color="#60A5FA" />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#60A5FA' }}>Pior Agência (Geral)</span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
              {topAgenciaChamados.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {topAgenciaChamados.count} chamados abertos
            </div>
          </div>
        )}

        {topAgenciaVencidos && (
          <div style={{ background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.15)', borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <AlertTriangle size={16} color="#F87171" />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#F87171' }}>Pior Agência (Vencidos)</span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
              {topAgenciaVencidos.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {topAgenciaVencidos.count} chamados vencidos
            </div>
          </div>
        )}
      </div>

      {/* Base table */}
      <div style={{ marginBottom: 28 }}>
        <div className="section-header">
          <div className="section-title">Resumo por Base Regional</div>
          <div className="section-desc">Clique na base para expandir as agências</div>
        </div>

        <div className="chamados-table-wrapper">
          <table className="chamados-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Base Regional</th>
                <th style={{ textAlign: 'center' }}>Chamados</th>
                <th title="Total de chamados dividido pelo número de agências da base" style={{ cursor: 'help', textAlign: 'center' }}>Média / Agência</th>
                <th>Participação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {stats.byBase
                .sort((a, b) => b.value - a.value)
                .map((base, idx) => (
                  <BaseTableRow 
                    key={base.name} 
                    base={base} 
                    idx={idx} 
                    stats={stats} 
                    navigate={navigate} 
                  />
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
