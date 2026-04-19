import { useState, useMemo, Fragment } from 'react'
import { createPortal } from 'react-dom'
import { parseExcel } from '../utils/excelParser'
import { Upload, FileSpreadsheet, AlertCircle, GitCompareArrows, Download, ArrowUpRight, ArrowDownRight, Minus, ArrowRight, Maximize2, X, ChevronDown, Search, HelpCircle } from 'lucide-react'
import { useChamadosStore } from '../store/chamadosStore'
import { exportExcelComparativo } from '../utils/exportExcelComparativo'
import { exportPdfComparativo } from '../utils/exportPdfComparativo'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts'

const BASE_COLORS = ['#3B82F6','#10B981','#F59E0B','#8B5CF6','#EF4444','#06B6D4','#F97316','#EC4899','#14B8A6','#84CC16']
const STATUS_COLORS = {
  aberto:      '#60A5FA',
  atendimento: '#FCD34D',
  orcamento:   '#A78BFA',
  rejeitado:   '#F87171',
  concluido:   '#34D399',
}

function statusColor(name) {
  const n = name.toLowerCase()
  if (n.includes('aberto'))     return STATUS_COLORS.aberto
  if (n.includes('atend') || n.includes('anda')) return STATUS_COLORS.atendimento
  if (n.includes('orç') || n.includes('orc'))    return STATUS_COLORS.orcamento
  if (n.includes('rejeit'))     return STATUS_COLORS.rejeitado
  if (n.includes('conc') || n.includes('fecha')) return STATUS_COLORS.concluido
  return '#94A3B8'
}

function formatCurrencyLocal(val) {
  if (!val && val !== 0) return '—'
  return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// ─── Componente de Tooltip para Recharts ──────────────────────────────────────────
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

const CustomTooltipBarGroup = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 8, maxWidth: 220 }}>{label}</div>
        {payload.map((entry, index) => (
          <div key={`item-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: entry.color }} />
            <span style={{ color: 'var(--text-subtle)', flex: 1 }}>{entry.name}:</span>
            <strong style={{ color: entry.color }}>{entry.value}</strong>
          </div>
        ))}
      </div>
    )
  }
  return null
}

// ─── Componente de Zona de Upload ──────────────────────────────────────────────
function UploadBox({ label, subtitle, badge, onParse, fileData, onClear, onUseActive, hasActiveStore }) {
  const [dragOver, setDragOver] = useState(false)
  const [status, setStatus] = useState('idle')
  const [msg, setMsg] = useState('')

  const handleFile = async (file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['xlsx', 'xls'].includes(ext)) {
      setStatus('error')
      setMsg('Formato não suportado (.xlsx, .xls)')
      return
    }
    setStatus('loading')
    try {
      const parsed = await parseExcel(file)
      onParse({ fileName: file.name, chamados: parsed.chamados })
      setStatus('success')
    } catch (err) {
      setStatus('error')
      setMsg(err.message)
    }
  }

  if (fileData) {
    return (
      <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 14, padding: 24, flex: 1, position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#34D399', marginBottom: 4 }}>{label} Carregada</div>
            <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginBottom: 8 }}>{subtitle}</div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{fileData.fileName}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: badge ? 8 : 0 }}>{fileData.chamados.length} chamados lidos</div>
            {badge && (
               <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, padding: '4px 8px', borderRadius: 6, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                  {badge.text}
               </div>
            )}
          </div>
          <button onClick={() => { onClear(); setStatus('idle'); setMsg('') }} className="btn-secondary" style={{ padding: '6px 12px' }}>
            Trocar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{ flex: 1 }}
      className={`upload-zone${dragOver ? ' drag-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]) }}
    >
      <input type="file" accept=".xlsx,.xls" onChange={(e) => { handleFile(e.target.files[0]); e.target.value='' }} style={{ opacity: 0, position: 'absolute', inset: 0, cursor: 'pointer' }} />
      {status === 'loading' ? (
        <div style={{ textAlign: 'center' }}>Carregando...</div>
      ) : status === 'error' ? (
        <div style={{ textAlign: 'center', color: '#F87171' }}>
          <AlertCircle size={24} style={{ marginBottom: 8 }} />
          <div>Erro</div>
          <div style={{ fontSize: 12 }}>{msg}</div>
        </div>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <Upload size={24} style={{ marginBottom: 8, color: 'var(--accent-light)' }} />
          <div style={{ fontWeight: 600, fontSize: 14 }}>{label}</div>
          <div style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 4, marginBottom: 8 }}>{subtitle}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: onUseActive && hasActiveStore ? 16 : 0 }}>Arraste ou clique</div>
          
          {onUseActive && hasActiveStore && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onUseActive(); }}
              className="btn-secondary"
              style={{ fontSize: 12, padding: '7px 14px', position: 'relative', zIndex: 10, display: 'inline-flex', alignItems: 'center', gap: 6, width: 'auto' }}
            >
              <FileSpreadsheet size={14} color="var(--accent-light)" />
              Usar Planilha Sistêmica Ativa
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function HelpTooltip({ text }) {
  const [show, setShow] = useState(false);
  return (
    <div 
      style={{ display: 'inline-flex', position: 'relative', cursor: 'help', verticalAlign: 'middle' }} 
      onMouseEnter={() => setShow(true)} 
      onMouseLeave={() => setShow(false)}
    >
      <HelpCircle size={17} color="var(--text-muted)" />
      {show && (
        <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: 8, background: 'var(--bg-secondary)', border: '1px solid var(--border)', padding: '12px 16px', borderRadius: 10, fontSize: 13, color: 'var(--text-primary)', width: 280, zIndex: 100, boxShadow: '0 10px 30px rgba(0,0,0,0.5)', lineHeight: 1.5, fontWeight: 400 }}>
          {text}
        </div>
      )}
    </div>
  )
}

// ─── Tabela com scroll padronizado ──────────────────────────────────────────────
function TableWithScroll({ headers, rows, maxHeight = 400 }) {
  return (
    <div style={{ maxHeight, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 12 }}>
      <table className="chamados-table" style={{ margin: 0 }}>
        <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-secondary)', zIndex: 1 }}>
          <tr>
            {headers.map((h, i) => <th key={i}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows}
        </tbody>
      </table>
    </div>
  )
}

// ─── Componente para Linhas Expansíveis do Modal ─────────────────────────────────
function ModalTableRow({ c, type }) {
  const [expanded, setExpanded] = useState(false)
  const isOpened = type === 'novos'
  const colSpanCount = isOpened ? 7 : 6

  return (
    <Fragment>
      <tr 
        onClick={() => setExpanded(!expanded)} 
        style={{ cursor: 'pointer', background: expanded ? 'rgba(59,130,246,0.06)' : 'transparent', borderBottom: expanded ? 'none' : undefined, transition: 'background 0.2s' }}
      >
        <td style={{ fontWeight: 600, color: 'var(--accent-light)', whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 18, height: 18, borderRadius: 4,
              border: '1px solid rgba(96,165,250,0.3)',
              background: expanded ? 'rgba(59,130,246,0.15)' : 'transparent',
              color: 'var(--accent-light)',
              transition: 'all 0.2s',
              flexShrink: 0,
            }}>
              <ChevronDown size={11} style={{ transition: 'transform 0.3s ease', transform: expanded ? 'rotate(180deg)' : 'none' }} />
            </span>
            {c._numero}
          </div>
        </td>
        {isOpened && <td>{c._dataStr}</td>}
        <td>{c._area}</td>
        <td style={{ fontSize: 12 }}>{c._agencia}</td>
        <td style={{ maxWidth: 250, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={c._item}>{c._item}</td>
        <td><span className={`status-badge ${c._statusClass}`}>{c._status}</span></td>
        <td>{formatCurrencyLocal(c._valor)}</td>
      </tr>
      <tr style={{ background: 'rgba(59,130,246,0.04)' }}>
        <td colSpan={colSpanCount} style={{ padding: 0, overflow: 'hidden', borderBottom: expanded ? '1px solid rgba(59,130,246,0.2)' : 'none' }}>
          <div style={{
            maxHeight: expanded ? 400 : 0, opacity: expanded ? 1 : 0, overflow: 'hidden',
            transition: 'max-height 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.25s ease',
          }}>
            <div style={{ padding: '16px 24px 20px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 280px', gap: 24 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)', marginBottom: 8 }}>
                  Descrição Completa
                </div>
                <div style={{
                  fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.65,
                  background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '12px 14px',
                  border: '1px solid var(--border)', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>
                  {c._descricao && c._descricao !== '—' ? c._descricao : <em style={{ color: 'var(--text-subtle)' }}>Sem descrição</em>}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 280 }}>
                {[
                  { label: 'Unidade', value: c._unidade },
                  { label: 'Contrato', value: c._contrato },
                  { label: 'Prazo', value: c._prazoStr, danger: c._vencido },
                ].map(({ label, value, danger }) => (
                  <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)' }}>{label}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 500, wordBreak: 'break-word', whiteSpace: 'normal', color: danger ? '#F87171' : 'var(--text-primary)' }}>
                      {value || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </td>
      </tr>
    </Fragment>
  )
}

// ─── Componente Principal ──────────────────────────────────────────────────────
export default function ComparativoPage() {
  const { chamados, fileName } = useChamadosStore()
  const [fileA, setFileA] = useState(null)
  const [fileB, setFileB] = useState(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [filtroBase, setFiltroBase] = useState('Todas as Bases')
  const [modalList, setModalList] = useState(null)
  const [modalSearch, setModalSearch] = useState('')

  const handleUseActive = (setFileFn) => {
    if (chamados.length > 0) {
      setFileFn({ fileName: fileName || 'Planilha Ativa Atualmente', chamados })
    }
  }

  // Lógica de Comparação
  const res = useMemo(() => {
    if (!fileA || !fileB) return null
    
    // Filtro pelas bases selecionadas
    const chamsA = filtroBase === 'Todas as Bases' ? fileA.chamados : fileA.chamados.filter(c => c._area === filtroBase || c._base === filtroBase)
    const chamsB = filtroBase === 'Todas as Bases' ? fileB.chamados : fileB.chamados.filter(c => c._area === filtroBase || c._base === filtroBase)
    
    const aMap = {}, bMap = {}
    chamsA.forEach(c => { aMap[c._numero] = c })
    chamsB.forEach(c => { bMap[c._numero] = c })

    const metrics = {
      totalA: chamsA.length,
      totalB: chamsB.length,
      valorA: chamsA.filter(c => c._statusClass !== 'concluido' && c._statusClass !== 'rejeitado').reduce((sum, c) => sum + (c._valor || 0), 0),
      valorB: chamsB.filter(c => c._statusClass !== 'concluido' && c._statusClass !== 'rejeitado').reduce((sum, c) => sum + (c._valor || 0), 0),
      vencidosA: chamsA.filter(c => c._statusClass !== 'concluido' && new Date(c._prazo) < new Date()).length,
      vencidosB: chamsB.filter(c => c._statusClass !== 'concluido' && new Date(c._prazo) < new Date()).length,
    }
    
    const closed = []
    const opened = []
    const stagnant = []
    const statusChanges = []

    const basesA = {}, basesB = {}
    const statusA = {}, statusB = {}
    const servicesA = {}, servicesB = {}
    const valSvcA = {}, valSvcB = {}

    chamsA.forEach(c => {
      const base = c._area || 'Sem Base'
      basesA[base] = (basesA[base] || 0) + 1
      
      const st = c._status || 'Indefinido'
      statusA[st] = (statusA[st] || 0) + 1

      const svc = c._item || 'Sem Item'
      servicesA[svc] = (servicesA[svc] || 0) + 1
      
      if (c._statusClass !== 'concluido' && c._statusClass !== 'rejeitado') {
        valSvcA[svc] = (valSvcA[svc] || 0) + (c._valor || 0)
      }

      const inB = bMap[c._numero]
      if (!inB) {
         if (c._statusClass !== 'concluido') closed.push(c)
      } else {
         stagnant.push(c)
         
         if (c._status !== inB._status) {
            if (inB._statusClass === 'concluido' && c._statusClass !== 'concluido') closed.push(inB)
            
            const classOrder = { 'aberto': 1, 'orcamento': 2, 'atendimento': 3, 'concluido': 4, 'rejeitado': 5 }
            const aRank = classOrder[c._statusClass] || 0
            const bRank = classOrder[inB._statusClass] || 0
            let dir = 'Lateral'
            if (bRank > aRank && bRank !== 5) dir = 'Avançou'
            else if (bRank < aRank || bRank === 5) dir = 'Piorou'

            statusChanges.push({ a: c, b: inB, dir })
         }
      }
    })

    chamsB.forEach(c => {
      const base = c._area || 'Sem Base'
      basesB[base] = (basesB[base] || 0) + 1
      
      const st = c._status || 'Indefinido'
      statusB[st] = (statusB[st] || 0) + 1

      const svc = c._item || 'Sem Item'
      servicesB[svc] = (servicesB[svc] || 0) + 1
      
      if (c._statusClass !== 'concluido' && c._statusClass !== 'rejeitado') {
        valSvcB[svc] = (valSvcB[svc] || 0) + (c._valor || 0)
      }

      if (!aMap[c._numero]) {
        opened.push(c)
      }
    })
    
    const allBases = Array.from(new Set([...Object.keys(basesA), ...Object.keys(basesB)]))
    const baseStats = allBases.map(name => ({
      name, qtdA: basesA[name] || 0, qtdB: basesB[name] || 0, delta: (basesB[name] || 0) - (basesA[name] || 0)
    })).sort((a,b) => b.qtdB - a.qtdB)

    const allStatus = Array.from(new Set([...Object.keys(statusA), ...Object.keys(statusB)]))
    const statusStats = allStatus.map(name => ({
      name,
      qtdA: statusA[name] || 0,
      pctA: ((statusA[name] || 0) / (metrics.totalA || 1) * 100).toFixed(1),
      qtdB: statusB[name] || 0,
      pctB: ((statusB[name] || 0) / (metrics.totalB || 1) * 100).toFixed(1),
      delta: (statusB[name] || 0) - (statusA[name] || 0)
    })).sort((a,b) => b.qtdB - a.qtdB)
    
    // Arrays pro recharts - base
    const chartBaseData = baseStats.map(b => ({
      name: b.name,
      PlanilhaA: b.qtdA,
      PlanilhaB: b.qtdB
    }))
    
    // Arrays pro recharts - status donuts
    const donutA = allStatus.map(name => ({ name, value: statusA[name] || 0 })).filter(d => d.value > 0)
    const donutB = allStatus.map(name => ({ name, value: statusB[name] || 0 })).filter(d => d.value > 0)

    const allServices = Array.from(new Set([...Object.keys(servicesA), ...Object.keys(servicesB)]))
    const serviceStats = allServices.map(name => ({
      name, qtdA: servicesA[name] || 0, qtdB: servicesB[name] || 0, delta: (servicesB[name] || 0) - (servicesA[name] || 0)
    })).sort((a,b) => b.qtdB - a.qtdB).slice(0, 10)

    const topValA = Object.entries(valSvcA).map(([name, val]) => ({name, val})).sort((a,b) => b.val - a.val).slice(0, 5)
    const topValB = Object.entries(valSvcB).map(([name, val]) => ({name, val})).sort((a,b) => b.val - a.val).slice(0, 5)

    return {
       metrics, closed, opened, stagnant, statusChanges, baseStats, statusStats, serviceStats,
       chartBaseData, donutA, donutB, topValA, topValB
    }
  }, [fileA, fileB, filtroBase])

  const handleExportPdf = async () => {
    setExportingPdf(true)
    try {
      await exportPdfComparativo({ fileA, fileB, filtroBase })
    } finally {
      setExportingPdf(false)
    }
  }

  const handleExportExcel = () => {
    exportExcelComparativo({ fileA, fileB, filtroBase })
  }

  const renderDelta = (delta, invertColors = false) => {
    let color = 'var(--text-subtle)'
    let Icon = Minus
    if (delta > 0) {
      color = invertColors ? '#10B981' : '#F87171' // Normally more is bad (red), unless it's inverted (like value could be bad/good depending, we'll keep standard bad=more open)
      Icon = ArrowUpRight
    } else if (delta < 0) {
      color = invertColors ? '#F87171' : '#10B981' // Normally less is good (green)
      Icon = ArrowDownRight
    }
    return (
      <span style={{ color, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Icon size={14} /> {delta > 0 ? `+${delta}` : delta}
      </span>
    )
  }

  const getAvgDate = (file) => {
    if (!file) return 0;
    const dates = file.chamados.map(c => c._data).filter(d => d && d instanceof Date);
    if (!dates.length) return 0;
    return dates.reduce((acc, d) => acc + d.getTime(), 0) / dates.length;
  }
  const avgA = getAvgDate(fileA);
  const avgB = getAvgDate(fileB);
  const isInverted = avgA > 0 && avgB > 0 && avgA > avgB;

  const badgeA = fileA && fileB ? (isInverted ? { text: '❌ Verifique a ordem', bg: 'rgba(239, 68, 68, 0.1)', color: '#F87171', border: 'rgba(239, 68, 68, 0.2)' } : { text: '✅ Mais antiga — posição correta', bg: 'rgba(16, 185, 129, 0.1)', color: '#34D399', border: 'rgba(16, 185, 129, 0.2)' }) : null;
  const badgeB = fileA && fileB ? (isInverted ? { text: '❌ Verifique a ordem', bg: 'rgba(239, 68, 68, 0.1)', color: '#F87171', border: 'rgba(239, 68, 68, 0.2)' } : { text: '🔵 Mais recente — posição correta', bg: 'rgba(59, 130, 246, 0.1)', color: '#60A5FA', border: 'rgba(59, 130, 246, 0.2)' }) : null;

  const handleSwapValues = () => {
    const tempA = fileA;
    const tempB = fileB;
    setFileA(tempB);
    setFileB(tempA);
    setFiltroBase('Todas as Bases');
  }

  return (
    <div className="animate-in">
      <div className="section-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>

        {res && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleExportExcel} className="btn-excel" style={{ background: '#10B981', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileSpreadsheet size={16} /> Exportar Chamados (Excel)
            </button>
            <button onClick={handleExportPdf} className="btn-pdf" disabled={exportingPdf}>
              <Download size={14} /> {exportingPdf ? 'Gerando PDF...' : 'Exportar Chamados (PDF)'}
            </button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 20, marginBottom: isInverted ? 16 : 32, flexWrap: 'wrap' }}>
        <UploadBox 
          label="Planilha Anterior (A)" 
          subtitle="📅 Coloque aqui a planilha mais antiga (referência)" 
          badge={badgeA}
          onParse={(val) => { setFileA(val); setFiltroBase('Todas as Bases') }} 
          fileData={fileA} 
          onClear={() => setFileA(null)} 
          onUseActive={() => handleUseActive(setFileA)} 
          hasActiveStore={chamados.length > 0} 
        />
        <UploadBox 
          label="Planilha Atual    (B)" 
          subtitle="📅 Coloque aqui a planilha mais recente (atual)" 
          badge={badgeB}
          onParse={(val) => { setFileB(val); setFiltroBase('Todas as Bases') }} 
          fileData={fileB} 
          onClear={() => setFileB(null)} 
          onUseActive={() => handleUseActive(setFileB)} 
          hasActiveStore={chamados.length > 0} 
        />
      </div>

      {isInverted && (
        <div className="animate-in" style={{ background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.3)', borderRadius: 12, padding: '16px 20px', marginBottom: 32, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flexShrink: 0 }}>
              <AlertCircle size={24} color="#EAB308" />
            </div>
            <div style={{ color: 'var(--text-primary)', fontSize: 13.5, lineHeight: 1.5 }}>
              <span style={{ fontWeight: 700, color: '#EAB308', marginRight: 4 }}>⚠️ Atenção:</span> 
              A Planilha A parece ser mais recente que a Planilha B. Os resultados podem estar invertidos. Considere trocar as planilhas de posição.
            </div>
          </div>
          <button onClick={handleSwapValues} className="btn-secondary" style={{ color: '#EAB308', borderColor: 'rgba(234,179,8,0.4)', background: 'rgba(234,179,8,0.1)', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <GitCompareArrows size={16} />
            Trocar Automaticamente
          </button>
        </div>
      )}

      {res && (() => {
        const isEmptyA = filtroBase !== 'Todas as Bases' && fileA && fileA.chamados.filter(c => c._area === filtroBase || c._base === filtroBase).length === 0
        const isEmptyB = filtroBase !== 'Todas as Bases' && fileB && fileB.chamados.filter(c => c._area === filtroBase || c._base === filtroBase).length === 0
        const isEmptyStr = isEmptyA && isEmptyB 
          ? `Nenhum chamado encontrado para a base ${filtroBase} em ambas as planilhas.`
          : isEmptyA ? `Nenhum chamado encontrado para a base ${filtroBase} na Planilha A.`
                     : isEmptyB ? `Nenhum chamado encontrado para a base ${filtroBase} na Planilha B.` : null
        
        return (
          <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
            
            {/* Seletor de Base */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {['Todas as Bases', 'São Luís', 'Imperatriz', 'Santa Inês'].map(base => (
                <button 
                  key={base}
                  onClick={() => setFiltroBase(base)}
                  className={`btn-base-filter ${filtroBase === base ? 'active' : ''}`}
                >
                  {base}
                </button>
              ))}
            </div>

            {filtroBase !== 'Todas as Bases' && (
              <div style={{ padding: '10px 16px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-light)', borderRadius: 8, fontWeight: 600, fontSize: 13, border: '1px solid rgba(59, 130, 246, 0.25)', marginTop: -20 }}>
                🔍 Comparando base: {filtroBase} (Planilha A) × {filtroBase} (Planilha B)
              </div>
            )}

            {isEmptyStr ? (
              <div style={{ padding: '32px', textAlign: 'center', background: 'rgba(239, 68, 68, 0.05)', border: '1px dashed rgba(239, 68, 68, 0.3)', borderRadius: 12 }}>
                <AlertCircle size={32} color="#F87171" style={{ margin: '0 auto 12px' }} />
                <h3 style={{ fontSize: 16, fontWeight: 600, color: '#F87171', marginBottom: 4 }}>Dados insuficientes</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{isEmptyStr}</p>
              </div>
            ) : (
              <>
                {/* SEÇÃO 1: RESUMO GERAL */}
          <section>
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>📊 Resumo Geral</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
              {/* Cards A & B */}
              <div style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#60A5FA', textTransform: 'uppercase', marginBottom: 4 }}>Planilha A</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#3B82F6' }}>{res.metrics.totalA}</div>
              </div>
              <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#34D399', textTransform: 'uppercase', marginBottom: 4 }}>Planilha B</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981' }}>{res.metrics.totalB}</div>
              </div>
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 4 }}>Variação Total</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  {res.metrics.totalB - res.metrics.totalA > 0 ? `+${res.metrics.totalB - res.metrics.totalA}` : res.metrics.totalB - res.metrics.totalA} 
                  <span style={{ fontSize: 14 }}>({res.metrics.totalA > 0 ? (((res.metrics.totalB - res.metrics.totalA)/res.metrics.totalA)*100).toFixed(1) : 100}%)</span>
                </div>
              </div>
              {/* Sub-cards */}
              <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#34D399', textTransform: 'uppercase', marginBottom: 4 }}>Resolvidos</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981' }}>{res.closed.length}</div>
              </div>
              <div style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#60A5FA', textTransform: 'uppercase', marginBottom: 4 }}>Novos</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#3B82F6' }}>{res.opened.length}</div>
              </div>
              <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#FCD34D', textTransform: 'uppercase', marginBottom: 4 }}>Estagnados</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#F59E0B' }}>{res.stagnant.length}</div>
              </div>
            </div>
          </section>

          {/* SEÇÃO 2: POR BASE REGIONAL */}
          <section>
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>📈 Comparativo por Base Regional</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <TableWithScroll 
                headers={['Base', 'Qtd A', 'Qtd B', 'Variação', '%']}
                rows={res.baseStats.map(b => (
                  <tr key={b.name}>
                    <td>{b.name}</td>
                    <td>{b.qtdA}</td>
                    <td>{b.qtdB}</td>
                    <td>{renderDelta(b.delta)}</td>
                    <td>{b.qtdA > 0 ? ((b.delta / b.qtdA) * 100).toFixed(1)+'%' : '-'}</td>
                  </tr>
                ))}
              />
              <div className="chart-card" style={{ flex: 1, margin: 0 }}>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={res.chartBaseData} margin={{ top: 20, right: 30, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltipBarGroup />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                    <Bar dataKey="PlanilhaA" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="PlanilhaB" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* SEÇÃO 3: POR STATUS */}
          <section>
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>📊 Comparativo por Status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <TableWithScroll 
                headers={['Status', 'Qtd A', '% A', 'Qtd B', '% B', 'Variação']}
                rows={res.statusStats.map(s => (
                  <tr key={s.name}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: statusColor(s.name) }} />
                        {s.name}
                      </div>
                    </td>
                    <td>{s.qtdA}</td>
                    <td style={{ color: 'var(--text-subtle)' }}>{s.pctA}%</td>
                    <td>{s.qtdB}</td>
                    <td style={{ color: 'var(--text-subtle)' }}>{s.pctB}%</td>
                    <td>{renderDelta(s.delta)}</td>
                  </tr>
                ))}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="chart-card">
                  <div className="chart-title" style={{ textAlign: 'center' }}>Distribuição Planilha A</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={res.donutA} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                        {res.donutA.map((d, i) => <Cell key={i} fill={statusColor(d.name)} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltipPie total={res.metrics.totalA} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-card">
                  <div className="chart-title" style={{ textAlign: 'center' }}>Distribuição Planilha B</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={res.donutB} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                        {res.donutB.map((d, i) => <Cell key={i} fill={statusColor(d.name)} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltipPie total={res.metrics.totalB} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          {/* SEÇÃO 4: FINANCEIRO */}
          <section>
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>💰 Comparativo Financeiro</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
              <div className="chart-card">
                <div className="chart-subtitle">Valor Em Aberto</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Planilha A</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{formatCurrencyLocal(res.metrics.valorA)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Planilha B</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{formatCurrencyLocal(res.metrics.valorB)}</div>
                  </div>
                </div>
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Variação:</span>
                  <strong style={{ color: res.metrics.valorB - res.metrics.valorA > 0 ? '#F87171' : '#10B981' }}>
                    {res.metrics.valorB - res.metrics.valorA > 0 ? '+' : ''}{formatCurrencyLocal(res.metrics.valorB - res.metrics.valorA)}
                  </strong>
                </div>
              </div>
              <div className="chart-card">
                <div className="chart-subtitle">Chamados Vencidos</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Planilha A</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{res.metrics.vencidosA}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Planilha B</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{res.metrics.vencidosB}</div>
                  </div>
                </div>
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Variação:</span>
                  <strong style={{ color: res.metrics.vencidosB - res.metrics.vencidosA > 0 ? '#F87171' : '#10B981' }}>
                    {res.metrics.vencidosB - res.metrics.vencidosA > 0 ? '+' : ''}{(res.metrics.vencidosB - res.metrics.vencidosA)}
                  </strong>
                </div>
              </div>
              <div className="chart-card">
                <div className="chart-subtitle">Ticket Médio (Abertos)</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Planilha A</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{formatCurrencyLocal(res.metrics.totalA ? res.metrics.valorA / res.metrics.totalA : 0)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Planilha B</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{formatCurrencyLocal(res.metrics.totalB ? res.metrics.valorB / res.metrics.totalB : 0)}</div>
                  </div>
                </div>
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Variação:</span>
                  {(() => {
                    const diff = (res.metrics.totalB ? res.metrics.valorB / res.metrics.totalB : 0) - (res.metrics.totalA ? res.metrics.valorA / res.metrics.totalA : 0);
                    return <strong style={{ color: diff > 0 ? '#F87171' : '#10B981' }}>{diff > 0 ? '+' : ''}{formatCurrencyLocal(diff)}</strong>
                  })()}
                </div>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="chart-card" style={{ padding: 0 }}>
                <div style={{ padding: 16, borderBottom: '1px solid var(--border)', fontWeight: 600 }}>Top 5 - Maior Valor em Aberto (A)</div>
                <table className="chamados-table" style={{ margin: 0, border: 'none' }}>
                  <tbody>
                    {res.topValA.map(t => <tr key={t.name}><td>{t.name}</td><td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrencyLocal(t.val)}</td></tr>)}
                  </tbody>
                </table>
              </div>
              <div className="chart-card" style={{ padding: 0 }}>
                <div style={{ padding: 16, borderBottom: '1px solid var(--border)', fontWeight: 600 }}>Top 5 - Maior Valor em Aberto (B)</div>
                <table className="chamados-table" style={{ margin: 0, border: 'none' }}>
                  <tbody>
                    {res.topValB.map(t => <tr key={t.name}><td>{t.name}</td><td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrencyLocal(t.val)}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SEÇÕES DE LISTAS (5, 6, 7) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 16, margin: 0, color: '#10B981', display: 'flex', alignItems: 'center', gap: 8 }}>✅ Resolvidos ({res.closed.length})</h3>
                <button onClick={() => setModalList('resolvidos')} className="btn-secondary" style={{ padding: '4px 8px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Maximize2 size={12} /> Ver Todos
                </button>
              </div>
              <TableWithScroll 
                headers={['Nº', 'Base', 'Ação', 'Valor']}
                rows={res.closed.slice(0, 50).map(c => (
                  <tr key={c._numero}>
                    <td style={{ fontWeight: 600 }}>{c._numero}</td>
                    <td>{c._area}</td>
                    <td><span className={`status-badge ${c._statusClass}`}>{c._status}</span></td>
                    <td>{formatCurrencyLocal(c._valor)}</td>
                  </tr>
                ))}
              />
              {res.closed.length > 50 && <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 8 }}>Exibindo os primeiros 50 registros... Exportar Excel para ver todos.</div>}
            </section>
            
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 16, margin: 0, color: '#3B82F6', display: 'flex', alignItems: 'center', gap: 8 }}>🆕 Novos ({res.opened.length})</h3>
                <button onClick={() => setModalList('novos')} className="btn-secondary" style={{ padding: '4px 8px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Maximize2 size={12} /> Ver Todos
                </button>
              </div>
              <TableWithScroll 
                headers={['Nº', 'Abertura', 'Base', 'Status', 'Valor']}
                rows={res.opened.slice(0, 50).map(c => (
                  <tr key={c._numero}>
                    <td style={{ fontWeight: 600 }}>{c._numero}</td>
                    <td>{c._dataStr}</td>
                    <td>{c._area}</td>
                    <td><span className={`status-badge ${c._statusClass}`}>{c._status}</span></td>
                    <td>{formatCurrencyLocal(c._valor)}</td>
                  </tr>
                ))}
              />
              {res.opened.length > 50 && <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 8 }}>Exibindo os primeiros 50 registros... Exportar Excel para ver todos.</div>}
            </section>
          </div>

          <section>
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>⚠️ Chamados que Mudaram de Status ({res.statusChanges.length})</h3>
            <TableWithScroll 
              headers={['Nº', 'Base', 'Item/Tipo', 'A → B', 'Indicador']}
              rows={res.statusChanges.map((sc, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{sc.a._numero}</td>
                  <td>{sc.a._area}</td>
                  <td>{sc.a._item}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                       <span className={`status-badge ${sc.a._statusClass}`}>{sc.a._status}</span>
                       <ArrowRight size={14} color="var(--text-muted)" />
                       <span className={`status-badge ${sc.b._statusClass}`}>{sc.b._status}</span>
                    </div>
                  </td>
                  <td>
                    {sc.dir === 'Avançou' && <span style={{ color: '#10B981', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><ArrowUpRight size={14} /> Avançou</span>}
                    {sc.dir === 'Piorou' && <span style={{ color: '#F87171', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><ArrowDownRight size={14} /> Piorou</span>}
                    {sc.dir === 'Lateral' && <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}><Minus size={14} /> Lateral</span>}
                  </td>
                </tr>
              ))}
            />
          </section>

          {/* SEÇÃO 8: POR TIPO DE SERVIÇO */}
          <section>
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>📅 Comparativo por Tipo de Serviço (Top 10)</h3>
            <TableWithScroll 
              headers={['Tipo de Serviço', 'Qtd A', 'Qtd B', 'Variação', '%']}
              rows={res.serviceStats.map(svc => (
                <tr key={svc.name}>
                  <td>{svc.name}</td>
                  <td>{svc.qtdA}</td>
                  <td>{svc.qtdB}</td>
                  <td>{renderDelta(svc.delta)}</td>
                  <td>{svc.qtdA > 0 ? ((svc.delta / svc.qtdA) * 100).toFixed(1)+'%' : '-'}</td>
                </tr>
              ))}
            />
          </section>
              </>
            )}
          </div>
        )
      })()}
      {/* MODAL DE VER TODOS */}
      {/* MODAL DE VER TODOS */}
      {modalList && createPortal(
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.6)', 
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24
        }}>
          <div className="animate-in" style={{
            background: 'var(--bg-primary)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            width: '100%',
            maxWidth: 1000,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', borderRadius: '16px 16px 0 0' }}>
              <div style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: modalList === 'resolvidos' ? '#10B981' : '#3B82F6' }}>
                {modalList === 'resolvidos' ? '✅ Todos os Chamados Resolvidos' : '🆕 Todos os Chamados Novos'}
                <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 500 }}>
                  ({modalList === 'resolvidos' ? res.closed.length : res.opened.length} registros)
                </span>
              </div>
              <button 
                onClick={() => { setModalList(null); setModalSearch(''); }} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>
            
            {(() => {
              const q = modalSearch.toLowerCase()
              const baseList = modalList === 'resolvidos' ? res.closed : res.opened
              const filteredList = baseList.filter(c => {
                if (!q) return true
                return (
                  c._numero?.toLowerCase().includes(q) ||
                  c._descricao?.toLowerCase().includes(q) ||
                  c._contrato?.toLowerCase().includes(q) ||
                  c._item?.toLowerCase().includes(q) ||
                  c._unidade?.toLowerCase().includes(q) ||
                  c._agencia?.toLowerCase().includes(q) ||
                  c._area?.toLowerCase().includes(q) ||
                  c._statusLabel?.toLowerCase().includes(q)
                )
              })
              return (
                <div style={{ padding: 24, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ position: 'relative', marginBottom: 16 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
                    <input
                      className="form-input"
                      style={{ paddingLeft: 42, margin: 0, height: 44, fontSize: 13.5, width: '100%', maxWidth: 400, background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                      placeholder="Pesquisar chamado..."
                      value={modalSearch}
                      onChange={(e) => setModalSearch(e.target.value)}
                    />
                  </div>

                  {modalList === 'resolvidos' ? (
                    <TableWithScroll 
                      maxHeight="65vh"
                      headers={['Nº', 'Base', 'Agência', 'Item/Tipo', 'Ação', 'Valor']}
                      rows={filteredList.map(c => (
                        <ModalTableRow key={c._numero} c={c} type="resolvidos" />
                      ))}
                    />
                  ) : (
                    <TableWithScroll 
                      maxHeight="65vh"
                      headers={['Nº', 'Abertura', 'Base', 'Agência', 'Item/Tipo', 'Status', 'Valor']}
                      rows={filteredList.map(c => (
                        <ModalTableRow key={c._numero} c={c} type="novos" />
                      ))}
                    />
                  )}
                </div>
              )
            })()}
          </div>
        </div>,
        document.body
      )}

    </div>
  )
}
