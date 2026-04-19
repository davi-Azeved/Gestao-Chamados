import { useState, useMemo } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { 
  Search, Building2, AlertTriangle, ShieldCheck, Clock, 
  FileText, Upload, TrendingUp, TrendingDown, Package, Activity
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import TicketModal from '../components/ui/TicketModal'
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts'

const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#F472B6']

export default function UnidadePage() {
  const { chamados } = useChamadosStore()
  const navigate = useNavigate()

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAgencia, setSelectedAgencia] = useState(null)
  const [selectedChamado, setSelectedChamado] = useState(null)
  
  // Extract all unique agencies for autocomplete
  const agencies = useMemo(() => {
    const ags = new Set()
    chamados.forEach(c => {
      if (c._agencia) ags.add(c._agencia)
    })
    return Array.from(ags).sort()
  }, [chamados])

  // Simple search for autocomplete
  const filteredAgencies = useMemo(() => {
    if (!searchTerm || selectedAgencia) return []
    const s = searchTerm.toLowerCase()
    return agencies.filter(ag => ag.toLowerCase().includes(s)).slice(0, 8)
  }, [searchTerm, agencies, selectedAgencia])

  // Select Agency
  const handleSelect = (ag) => {
    setSelectedAgencia(ag)
    setSearchTerm(ag)
  }

  const handleClear = () => {
    setSelectedAgencia(null)
    setSearchTerm('')
  }

  // Calculate Advanced Stats for selected agency
  const agStats = useMemo(() => {
    if (!selectedAgencia) return null

    const agChamados = chamados.filter(c => c._agencia === selectedAgencia)
    const openChamados = agChamados.filter(c => c._statusClass !== 'concluido')
    const selectedBase = agChamados[0]?._base
    
    const total = agChamados.length
    const abertos = openChamados.length
    const concluidos = agChamados.filter(c => c._statusClass === 'concluido').length
    
    const vencidos = openChamados.filter(c => c._vencidoTipo === 'antigo' || c._vencidoTipo === 'recente' || c._vencido).length
    const emRisco = openChamados.filter(c => c._vencidoTipo === 'risco').length
    
    const valorEmAberto = openChamados.reduce((acc, c) => acc + (c._valor || 0), 0)
    
    // Efficiency: (Total - Vencidos em Aberto) / Total
    const txEficiencia = total > 0 ? ((total - vencidos) / total) * 100 : 100

    // Average Aging (Days since opening)
    const now = new Date()
    let totalDays = 0
    openChamados.forEach(c => {
      if (c._data) {
        const diff = Math.floor((now - new Date(c._data)) / (1000 * 60 * 60 * 24))
        totalDays += Math.max(0, diff)
      }
    })
    const avgAging = abertos > 0 ? Math.round(totalDays / abertos) : 0

    // Benchmark base
    const baseUnits = [...new Set(chamados.filter(c => c._base === selectedBase).map(c => c._agencia))]
    let baseTotalEff = 0
    baseUnits.forEach(bu => {
      const buChamados = chamados.filter(c => c._agencia === bu)
      const buVencidos = buChamados.filter(c => c._statusClass !== 'concluido' && c._vencido).length
      baseTotalEff += ((buChamados.length - buVencidos) / buChamados.length) * 100
    })
    const baseAvgEff = baseTotalEff / baseUnits.length
    const performanceGap = txEficiencia - baseAvgEff

    // Chart Data: Status
    const statusMap = {}
    agChamados.forEach(c => {
      const s = c._statusLabel || 'Outros'
      statusMap[s] = (statusMap[s] || 0) + 1
    })
    const statusData = Object.entries(statusMap).map(([name, value]) => ({ name, value }))

    // Chart Data: Items (Top 5)
    const itemMap = {}
    agChamados.forEach(c => {
      const it = c._item && c._item !== '—' ? c._item : 'Diversos'
      itemMap[it] = (itemMap[it] || 0) + 1
    })
    const itemData = Object.entries(itemMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a,b) => b.value - a.value)
      .slice(0, 5)

    // Top 3 Expensive
    const topCost = [...openChamados].sort((a,b) => (b._valor || 0) - (a._valor || 0)).slice(0, 3)

    return { 
      total, abertos, concluidos, vencidos, emRisco, valorEmAberto, 
      txEficiencia, avgAging, performanceGap, baseAvgEff,
      statusData, itemData, topCost, openChamados, baseName: selectedBase 
    }
  }, [selectedAgencia, chamados])

  if (chamados.length === 0) {
    return (
      <div className="empty-state animate-in" style={{ minHeight: '60vh' }}>
        <div style={{ width: 80, height: 80, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Building2 size={36} color="var(--accent)" />
        </div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Nenhum dado disponível</h3>
        <p style={{ marginBottom: 24, fontSize: 14 }}>Importe uma planilha Excel para consultar o dossiê de unidades.</p>
        <button onClick={() => navigate('/upload')} className="btn-primary" style={{ width: 'auto', padding: '12px 28px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Upload size={16} /> Fazer Upload de Planilha
        </button>
      </div>
    )
  }

  return (
    <div className="animate-in">


      <div style={{ position: 'relative', maxWidth: 640, marginBottom: 32 }}>
        <div style={{ position: 'relative' }}>
          <Search size={22} style={{ position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
          <input
            type="text"
            className="form-input"
            style={{ width: '100%', padding: '18px 54px', fontSize: 16, borderRadius: 14, border: '2px solid var(--border-light)', background: 'var(--bg-card)', boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}
            placeholder="Digite o nome da agência para análise..."
            value={searchTerm}
            onChange={(e) => {
              if (selectedAgencia) setSelectedAgencia(null)
              setSearchTerm(e.target.value)
            }}
          />
          {searchTerm && (
            <button onClick={handleClear} style={{ position: 'absolute', right: 18, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 22 }}>&times;</button>
          )}
        </div>

        {filteredAgencies.length > 0 && (
          <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, marginTop: 10, boxShadow: '0 12px 40px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden' }}>
            {filteredAgencies.map((ag, idx) => (
              <div 
                key={idx}
                onClick={() => handleSelect(ag)}
                style={{ padding: '14px 20px', cursor: 'pointer', borderBottom: idx < filteredAgencies.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 10 }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(59,130,246,0.08)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <Building2 size={16} color="var(--text-subtle)" />
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{ag}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {!selectedAgencia ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Activity size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
          <p>Selecione uma unidade acima para visualizar o dossiê completo.</p>
        </div>
      ) : (
        <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          {/* Top KPIs Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
            {/* Efficiency Card */}
            <div className="hover-card" style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 20, padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldCheck size={22} color="#10B981" />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 20, background: agStats.performanceGap >= 0 ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: agStats.performanceGap >= 0 ? '#10B981' : '#EF4444', fontSize: 11, fontWeight: 700 }}>
                  {agStats.performanceGap >= 0 ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                  {Math.abs(agStats.performanceGap).toFixed(1)}% vs Base
                </div>
              </div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#10B981' }}>{agStats.txEficiencia.toFixed(1)}%</div>
              <div style={{ fontSize: 13, color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Eficiência Geral</div>
            </div>

            {/* Aging Card */}
            <div className="hover-card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Clock size={22} color="#8B5CF6" />
              </div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)' }}>{agStats.avgAging} <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 500 }}>dias</span></div>
              <div style={{ fontSize: 13, color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Aging Médio (Abertos)</div>
            </div>

            {/* Vencidos Card */}
            <div className="hover-card" style={{ background: agStats.vencidos > 0 ? 'rgba(239,68,68,0.04)' : 'var(--bg-card)', border: `1px solid ${agStats.vencidos > 0 ? 'rgba(239,68,68,0.15)' : 'var(--border)'}`, borderRadius: 20, padding: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: agStats.vencidos > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(148,163,184,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <AlertTriangle size={22} color={agStats.vencidos > 0 ? '#EF4444' : '#94A3B8'} />
              </div>
              <div style={{ fontSize: 32, fontWeight: 800, color: agStats.vencidos > 0 ? '#EF4444' : 'var(--text-primary)' }}>{agStats.vencidos}</div>
              <div style={{ fontSize: 13, color: agStats.vencidos > 0 ? '#EF4444' : 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Chamados Vencidos</div>
            </div>

            {/* Financial Card */}
            <div className="hover-card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <TrendingUp size={22} color="#3B82F6" />
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-light)', margin: '6px 0' }}>
                {agStats.valorEmAberto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Total Onerado</div>
            </div>
          </div>

          {/* Visual Analytics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))', gap: 24 }}>
            
            {/* Pie: Status Distribution */}
            <div className="stats-card" style={{ borderRadius: 24, padding: 28, height: 380 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <Activity size={18} color="var(--accent)" />
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Fluxo de Status</h3>
              </div>
              <ResponsiveContainer width="100%" height="80%">
                <PieChart>
                  <Pie data={agStats.statusData} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={5} dataKey="value">
                    {agStats.statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#fff' }} />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Bar: Top Reasons */}
            <div className="stats-card" style={{ borderRadius: 24, padding: 28, height: 380 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <Package size={18} color="var(--accent)" />
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Recorrência por Item (Top 5)</h3>
              </div>
              <ResponsiveContainer width="100%" height="80%">
                <BarChart data={agStats.itemData} layout="vertical" margin={{ left: 10, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={100} style={{ fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <RechartsTooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#fff' }} />
                  <Bar dataKey="value" fill="var(--accent)" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bottom Insights */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 340px)', gap: 24, alignItems: 'start' }}>
            
            {/* Table: Pendências */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 24, padding: 28, minWidth: 0, overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <FileText size={20} color="var(--accent)" />
                <h3 style={{ fontSize: 17, fontWeight: 700 }}>Lista de Pendências em Aberto</h3>
              </div>

              {agStats.openChamados.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                  Excelente! Esta agência não possui chamados abertos no momento.
                </div>
              ) : (
                <div className="chamados-table-wrapper">
                  <table className="chamados-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Situação</th>
                        <th>Descrição</th>
                        <th>Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {agStats.openChamados.map(c => (
                        <tr key={c._numero} onClick={() => setSelectedChamado(c)} style={{ cursor: 'pointer' }}>
                          <td style={{ fontWeight: 700, color: 'var(--accent-light)' }}>{c._numero}</td>
                          <td>
                            <span className={`status-badge status-${c._statusClass}`} style={{ fontSize: 10 }}>
                              {c._statusLabel || c._status}
                            </span>
                          </td>
                          <td>
                            <div style={{ maxWidth: 300, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 13 }} title={c._descricao}>
                              {c._descricao}
                            </div>
                          </td>
                          <td style={{ fontWeight: 700 }}>{c._valorStr}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Sidebar: High Impact */}
            <div style={{ background: 'rgba(59,130,246,0.03)', border: '1px solid rgba(59,130,246,0.1)', borderRadius: 24, padding: 20, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TrendingUp size={18} color="#EF4444" />
                </div>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Chamados de Alto Impacto</h3>
                  <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>Top 3 por valor financeiro</span>
                </div>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {agStats.topCost.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--text-subtle)', textAlign: 'center', padding: '20px 0' }}>Nenhum chamado de valor expressivo em aberto.</p>
                ) : agStats.topCost.map((c, idx) => {
                  const rankColors = ['#EF4444', '#F59E0B', '#3B82F6']
                  const rankLabels = ['1º', '2º', '3º']
                  return (
                    <div 
                      key={c._numero} 
                      onClick={() => setSelectedChamado(c)} 
                      className="hover-card" 
                      style={{ 
                        background: 'var(--bg-card)', 
                        padding: '18px 20px', 
                        borderRadius: 16, 
                        border: '1px solid var(--border)', 
                        cursor: 'pointer',
                        borderLeft: `3px solid ${rankColors[idx]}`,
                        position: 'relative',
                      }}
                    >
                      {/* Header: Rank + ID + Value */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'nowrap', overflow: 'hidden' }}>
                        <span style={{ 
                          fontSize: 10, fontWeight: 800, color: rankColors[idx], 
                          background: `${rankColors[idx]}15`, 
                          padding: '2px 6px', borderRadius: 6, letterSpacing: 0.3, flexShrink: 0,
                        }}>
                          {rankLabels[idx]}
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-light)', flexShrink: 0 }}>#{c._numero}</span>
                        <span style={{ marginLeft: 'auto', fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', flexShrink: 0 }}>{c._valorStr}</span>
                      </div>
                      
                      {/* Status Badge */}
                      <div style={{ marginBottom: 8 }}>
                        <span className={`status-badge status-${c._statusClass}`} style={{ fontSize: 10 }}>
                          {c._statusLabel || c._status}
                        </span>
                      </div>

                      {/* Description */}
                      <p style={{ 
                        fontSize: 12, color: 'var(--text-muted)', margin: 0, 
                        overflow: 'hidden', textOverflow: 'ellipsis', 
                        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', 
                        lineHeight: 1.5,
                      }}>
                        {c._descricao}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Benchmark */}
              <div style={{ marginTop: 24, padding: 18, background: 'rgba(59,130,246,0.08)', borderRadius: 16, border: '1px solid rgba(59,130,246,0.15)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <Activity size={14} color="var(--accent-light)" />
                  <h4 style={{ fontSize: 12, fontWeight: 700, margin: 0, color: 'var(--accent-light)' }}>Benchmark Base {agStats.baseName}</h4>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                  A média de eficiência desta região é de <strong style={{ color: 'var(--text-primary)' }}>{agStats.baseAvgEff.toFixed(1)}%</strong>. 
                  {agStats.performanceGap >= 0 
                    ? <span style={{ color: '#10B981' }}> Esta unidade está {agStats.performanceGap.toFixed(1)}pp acima.</span>
                    : <span style={{ color: '#EF4444' }}> Esta unidade está {Math.abs(agStats.performanceGap).toFixed(1)}pp abaixo.</span>
                  }
                </p>
              </div>
            </div>

          </div>
        </div>
      )}

      <TicketModal chamado={selectedChamado} onClose={() => setSelectedChamado(null)} />
    </div>
  )
}
