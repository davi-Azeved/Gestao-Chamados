import { useMemo, useState, useRef } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Upload, FileSpreadsheet, TrendingUp, CheckCircle } from 'lucide-react'
import { parseFinalizadosExcel } from '../utils/excelParser'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

export default function TimelinePage() {
  const { chamados, globalBaseFilter } = useChamadosStore()
  const navigate = useNavigate()

  const [finalizados, setFinalizados] = useState([])
  const [uploadStatus, setUploadStatus] = useState('idle')
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef(null)

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    setUploadStatus('loading')
    setUploadError('')
    
    try {
      const data = await parseFinalizadosExcel(file)
      setFinalizados(data)
      setUploadStatus('success')
    } catch (err) {
      setUploadStatus('error')
      setUploadError(err.message)
    }
    
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // Filtro por base acompanhando o global
  const filteredChamados = useMemo(() => {
    if (globalBaseFilter === 'Todas as Bases') return chamados
    return chamados.filter(c => c._base === globalBaseFilter)
  }, [chamados, globalBaseFilter])

  const { chartData, groupedByDate } = useMemo(() => {
    if (!filteredChamados.length && !finalizados.length) return { chartData: [], groupedByDate: {} }

    const groups = {}
    filteredChamados.forEach(c => {
      if (!c._data) return
      
      const y = c._data.getFullYear()
      const m = String(c._data.getMonth() + 1).padStart(2, '0')
      const d = String(c._data.getDate()).padStart(2, '0')
      const iso = `${y}-${m}-${d}`
      if (!groups[iso]) groups[iso] = { abertos: [], finalizados: [] }
      groups[iso].abertos.push(c)
    })

    finalizados.forEach(f => {
      if (!f.dtExecucao) return
      const y = f.dtExecucao.getFullYear()
      const m = String(f.dtExecucao.getMonth() + 1).padStart(2, '0')
      const d = String(f.dtExecucao.getDate()).padStart(2, '0')
      const iso = `${y}-${m}-${d}`
      if (!groups[iso]) groups[iso] = { abertos: [], finalizados: [] }
      groups[iso].finalizados.push(f)
    })

    const sortedDates = Object.keys(groups).sort()
    
    // Dados para o Gráfico
    const cData = sortedDates.map(date => {
      const parts = date.split('-') // YYYY, MM, DD
      return {
        dateRef: date,
        label: `${parts[2]}/${parts[1]}`,
        total: groups[date].abertos.length,
        finalizados: groups[date].finalizados.length,
        vencidos: groups[date].abertos.filter(x => x._vencido).length
      }
    })

    return { chartData: cData, groupedByDate: groups }
  }, [filteredChamados, finalizados])

  if (!chamados.length) {
    return (
      <div className="empty-state animate-in" style={{ minHeight: '60vh' }}>
        <div style={{ width: 80, height: 80, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <FileSpreadsheet size={36} color="var(--accent)" />
        </div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Nenhum dado disponível</h3>
        <p style={{ marginBottom: 24, fontSize: 14 }}>Importe uma planilha Excel para visualizar a linha do tempo.</p>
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

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input 
            type="file" 
            accept=".xlsx,.xls" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            onChange={handleFileUpload} 
          />
          <button 
            onClick={() => fileInputRef.current?.click()} 
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            disabled={uploadStatus === 'loading'}
          >
            <Upload size={16} />
            {uploadStatus === 'loading' ? 'Processando...' : 'Upload opcional — Planilha de Finalizados (.xlsx)'}
          </button>
          {uploadStatus === 'success' && <div style={{display: 'flex', alignItems: 'center', gap: 6, color: '#10B981', fontSize: 13, fontWeight: 600}}><CheckCircle size={16} /> {finalizados.length} carregados</div>}
          {uploadStatus === 'error' && <span style={{ color: 'var(--danger)', fontSize: 12 }}>{uploadError}</span>}
        </div>
      </div>

      {chartData.length > 0 ? (
        <>
          {/* Gráfico */}
          <div className="chart-card" style={{ marginBottom: 32 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <TrendingUp size={18} color="#3B82F6" />
              <span style={{ fontWeight: 600, fontSize: 15 }}>Evolução de Aberturas</span>
            </div>
            
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorFinalizados" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13 }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 13 }} />
                <Area type="monotone" dataKey="total" name="Chamados Abertos" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                <Area type="monotone" dataKey="finalizados" name="Chamados Finalizados" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorFinalizados)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Lista de Calendário */}
          <div style={{ padding: '0 8px' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Histórico Diário</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {chartData.map((d, index) => {
                const isToday = new Date().toISOString().split('T')[0] === d.dateRef
                const chamadosList = groupedByDate[d.dateRef]?.abertos || []
                const finalizadosCount = groupedByDate[d.dateRef]?.finalizados?.length || 0

                return (
                  <div key={d.dateRef} style={{ display: 'flex', gap: 24 }}>
                    {/* Linha / Ponto temporal */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 40, flexShrink: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: isToday ? '#3B82F6' : 'var(--text-subtle)', marginBottom: 8, textAlign: 'center' }}>
                        {d.label}
                      </div>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: isToday ? '#3B82F6' : 'var(--border)', border: '2px solid var(--bg-primary)' }} />
                      {index !== chartData.length - 1 && (
                        <div style={{ width: 2, flex: 1, background: 'var(--border)', marginTop: 4, minHeight: 40 }} />
                      )}
                    </div>

                    {/* Meta do Dia */}
                    <div style={{ flex: 1, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8, color: 'var(--text-primary)', display: 'flex', gap: 16 }}>
                        <span>{d.total} chamado{d.total !== 1 ? 's' : ''} aberto{d.total !== 1 ? 's' : ''}</span>
                        {finalizadosCount > 0 && <span style={{ color: '#10B981' }}>{finalizadosCount} chamado{finalizadosCount !== 1 ? 's' : ''} finalizado{finalizadosCount !== 1 ? 's' : ''}</span>}
                      </div>
                      {d.vencidos > 0 && (
                        <div style={{ fontSize: 12, color: '#F87171', fontWeight: 600 }}>
                          ⚠️ {d.vencidos} deste lote {d.vencidos === 1 ? 'está vencido' : 'estão vencidos'}.
                        </div>
                      )}
                      
                      <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {chamadosList.slice(0, 5).map(c => (
                          <div 
                            key={c._numero} 
                            onClick={() => navigate(`/chamados?q=${encodeURIComponent(c._numero)}`)}
                            style={{ background: 'var(--bg-card)', padding: '6px 12px', borderRadius: 8, fontSize: 12, border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer', transition: 'all 0.2s' }}
                            onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--accent-light)'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
                            onMouseOut={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; e.currentTarget.style.background = 'var(--bg-card)' }}
                            title={`Ver detalhes do chamado ${c._numero}`}
                          >
                            <span style={{ color: 'var(--accent-light)', fontWeight: 600, marginRight: 6 }}>{c._numero}</span>
                            <span style={{ color: 'var(--text-subtle)' }}>
                              {c._descricao.length > 25 ? c._descricao.substring(0, 25) + '...' : c._descricao}
                            </span>
                          </div>
                        ))}
                        {chamadosList.length > 5 && (
                          <div style={{ padding: '6px 12px', fontSize: 12, color: 'var(--text-muted)' }}>
                            + {chamadosList.length - 5} outros
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          Não há datas cadastradas nos chamados importados.
        </div>
      )}
    </div>
  )
}
