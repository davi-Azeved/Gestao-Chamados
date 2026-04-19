import { useMemo, useState } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { useNavigate } from 'react-router-dom'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts'
import { Upload, FileSpreadsheet, Filter, ChevronDown } from 'lucide-react'
import { CANONICAL_BASES } from '../utils/excelParser'

const COLORS  = ['#3B82F6','#10B981','#F59E0B','#8B5CF6','#EF4444','#06B6D4','#F97316','#EC4899','#14B8A6','#84CC16','#6366F1','#F43F5E']
const STATUS_COLORS = {
  aberto:      '#60A5FA',
  atendimento: '#FCD34D',
  orcamento:   '#A78BFA',
  rejeitado:   '#F87171',
  concluido:   '#34D399',
}

// ─── Tooltips ──────────────────────────────────────────────────────────────────
const CustomTooltipPie = ({ active, payload, total }) => {
  if (active && payload?.length) {
    const d = payload[0]
    return (
      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>{d.name}</div>
        <div style={{ color: 'var(--text-muted)' }}>
          {d.value} chamados · <strong style={{ color: d.payload.fill }}>{((d.value / total) * 100).toFixed(1)}%</strong>
        </div>
      </div>
    )
  }
  return null
}

const CustomTooltipBar = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 4, maxWidth: 220 }}>{label}</div>
        <div style={{ color: 'var(--accent-light)' }}>{payload[0].value} chamados</div>
      </div>
    )
  }
  return null
}

const CustomTooltipHBar = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 4, maxWidth: 220 }}>{label}</div>
        <div style={{ color: '#F59E0B' }}>{payload[0].value} chamados</div>
      </div>
    )
  }
  return null
}

// ─── Chart card wrapper ────────────────────────────────────────────────────────
function ChartCard({ title, subtitle, children, fullWidth }) {
  return (
    <div className="chart-card" style={fullWidth ? { gridColumn: '1 / -1' } : {}}>
      <div className="chart-title">{title}</div>
      <div className="chart-subtitle">{subtitle}</div>
      {children}
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function GraficosPage() {
  const { chamados, getStats, bases, globalBaseFilter, setGlobalBaseFilter } = useChamadosStore()
  const navigate   = useNavigate()
  const stats      = useMemo(() => getStats(), [chamados, globalBaseFilter])

  if (!chamados.length) {
    return (
      <div className="empty-state animate-in" style={{ minHeight: '60vh' }}>
        <div style={{ width: 80, height: 80, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <FileSpreadsheet size={36} color="var(--accent)" />
        </div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Nenhum dado disponível</h3>
        <p style={{ marginBottom: 24, fontSize: 14 }}>Importe uma planilha Excel para visualizar os gráficos de distribuição de chamados.</p>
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

  const baseData   = stats.byBase.sort((a, b) => b.value - a.value)
  const top10Ag    = stats.byAgencia.slice(0, 10)
  const itemData   = stats.byItem.slice(0, 12)
  const statusData = stats.byStatus
  const total      = stats.total

  const statusColor = (name) => {
    const n = name.toLowerCase()
    if (n.includes('aberto'))     return STATUS_COLORS.aberto
    if (n.includes('atend') || n.includes('anda')) return STATUS_COLORS.atendimento
    if (n.includes('orç') || n.includes('orc'))    return STATUS_COLORS.orcamento
    if (n.includes('rejeit'))     return STATUS_COLORS.rejeitado
    if (n.includes('conc') || n.includes('fecha')) return STATUS_COLORS.concluido
    return '#94A3B8'
  }

  return (
    <div className="animate-in">
      {/* Header row with summary */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="section-desc" style={{ margin: 0 }}>
            {total} chamados em {baseData.length} base{baseData.length !== 1 ? 's' : ''} regionais
          </div>

          <div style={{ position: 'relative', minWidth: 200 }}>
            <Filter size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: globalBaseFilter !== 'Todas as Bases' ? 'var(--accent)' : 'var(--text-subtle)', pointerEvents: 'none' }} />
            <select
              className="form-input filter-select"
              style={{
                paddingLeft: 36, margin: 0, cursor: 'pointer', appearance: 'none',
                background: globalBaseFilter !== 'Todas as Bases' ? 'rgba(59,130,246,0.1)' : undefined,
                borderColor: globalBaseFilter !== 'Todas as Bases' ? 'rgba(59,130,246,0.4)' : undefined,
                color: globalBaseFilter !== 'Todas as Bases' ? 'var(--accent-light)' : undefined,
                fontWeight: globalBaseFilter !== 'Todas as Bases' ? 600 : 400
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
        </div>
      </div>

      {/* Charts grid */}
      <div className="charts-grid">

        {/* ── Pie: por Base ─────────────────────────────────────────────── */}
        <ChartCard title="Distribuição por Base" subtitle="Percentual de chamados por base regional">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={baseData} cx="50%" cy="50%"
                innerRadius={65} outerRadius={105}
                paddingAngle={baseData.length <= 1 ? 0 : 3} dataKey="value"
              >
                {baseData.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltipPie total={total} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="chart-legend">
            {baseData.map((item, idx) => (
              <div key={item.name} className="legend-item">
                <div className="legend-dot" style={{ background: COLORS[idx % COLORS.length] }} />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                <span className="legend-value">{((item.value / total) * 100).toFixed(1)}%</span>
                <span style={{ color: 'var(--text-subtle)', fontSize: 12, marginLeft: 8 }}>{item.value}</span>
              </div>
            ))}
          </div>
        </ChartCard>

        {/* ── Pie: por Status ───────────────────────────────────────────── */}
        <ChartCard title="Distribuição por Status" subtitle="Percentual de chamados por status atual">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={statusData} cx="50%" cy="50%"
                innerRadius={65} outerRadius={105}
                paddingAngle={statusData.length <= 1 ? 0 : 3} dataKey="value"
              >
                {statusData.map((item, idx) => (
                  <Cell key={idx} fill={statusColor(item.name)} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltipPie total={total} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="chart-legend">
            {statusData.map((item) => (
              <div key={item.name} className="legend-item">
                <div className="legend-dot" style={{ background: statusColor(item.name) }} />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                <span className="legend-value">{((item.value / total) * 100).toFixed(1)}%</span>
                <span style={{ color: 'var(--text-subtle)', fontSize: 12, marginLeft: 8 }}>{item.value}</span>
              </div>
            ))}
          </div>
        </ChartCard>

        {/* ── Bar: Volume por Base ──────────────────────────────────────── */}
        <ChartCard title="Volume por Base Regional" subtitle="Quantidade absoluta de chamados por base">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={baseData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltipBar />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={60}>
                {baseData.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* ── Bar: Top 10 Agências ──────────────────────────────────────── */}
        <ChartCard title="Top 10 Agências" subtitle="Agências com maior volume de chamados">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={top10Ag} layout="vertical" margin={{ top: 0, right: 20, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis
                type="category" dataKey="name"
                width={160}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                tickLine={false} axisLine={false}
                tickFormatter={(v) => v.length > 22 ? v.slice(0, 20) + '…' : v}
              />
              <Tooltip content={<CustomTooltipBar />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {top10Ag.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* ── Horizontal Bar: por Tipo de Serviço ──────────────────────── */}
        <ChartCard
          title="Chamados por Tipo de Serviço"
          subtitle="Distribuição por item/tipo — horizontal"
          fullWidth={itemData.length > 6}
        >
          <ResponsiveContainer width="100%" height={Math.max(220, itemData.length * 32)}>
            <BarChart data={itemData} layout="vertical" margin={{ top: 0, right: 20, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis
                type="category" dataKey="name"
                width={180}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                tickLine={false} axisLine={false}
                tickFormatter={(v) => v.length > 26 ? v.slice(0, 24) + '…' : v}
              />
              <Tooltip content={<CustomTooltipHBar />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={20} fill="#F59E0B">
                {itemData.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[(idx + 4) % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* ── Summary table ─────────────────────────────────────────────── */}
        <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
          <div className="chart-title">Tabela de Resumo por Base</div>
          <div className="chart-subtitle" style={{ marginBottom: 16 }}>Visão consolidada por base regional</div>
          <div className="chamados-table-wrapper">
            <table className="chamados-table">
              <thead>
                <tr>
                  <th>Base Regional</th>
                  <th>Chamados</th>
                  <th>% do Total</th>
                  <th>Distribuição</th>
                </tr>
              </thead>
              <tbody>
                {baseData.map((item, idx) => (
                  <tr key={item.name}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[idx % COLORS.length] }} />
                        {item.name}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.value}</td>
                    <td>{((item.value / total) * 100).toFixed(1)}%</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, background: 'var(--border)', borderRadius: 4, height: 6, maxWidth: 200 }}>
                          <div style={{ width: `${(item.value / total) * 100}%`, height: '100%', background: COLORS[idx % COLORS.length], borderRadius: 4 }} />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td style={{ fontWeight: 700 }}>Total</td>
                  <td style={{ fontWeight: 700 }}>{total}</td>
                  <td style={{ fontWeight: 700 }}>100%</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  )
}
