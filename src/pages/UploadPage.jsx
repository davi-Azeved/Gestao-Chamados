import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useChamadosStore } from '../store/chamadosStore'
import { parseExcel, formatCurrency } from '../utils/excelParser'
import { addToHistory, getHistory, clearHistory, removeFromHistory } from '../utils/importHistory'
import ImportSummaryModal from '../components/ui/ImportSummaryModal'
import ConfirmModal from '../components/ui/ConfirmModal'
import {
  Upload, FileSpreadsheet, CheckCircle, AlertCircle,
  X, RefreshCw, ArrowRight, History, Trash2,
} from 'lucide-react'

// ─── helpers ──────────────────────────────────────────────────────────────────
function buildTopAgencias(chamados, filterFn, max = 3) {
  const map = {}
  chamados.filter(filterFn).forEach((c) => {
    const key = c._agencia || 'Sem Agência'
    map[key] = (map[key] || 0) + 1
  })
  return Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, max)
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function UploadPage() {
  const { saveChamados, clearData, fileName: currentFile, isLoading: isSyncing, chamados: existingChamados } = useChamadosStore()
  const navigate = useNavigate()

  const [dragOver, setDragOver]       = useState(false)
  const [status, setStatus]           = useState('idle') // idle | loading | success | error
  const [message, setMessage]         = useState('')
  const [preview, setPreview]         = useState(null)
  const [importSummary, setImportSummary] = useState(null) // triggers modal
  const [history, setHistoryState]    = useState(() => getHistory())
  const [loadingStep, setLoadingStep] = useState('') // 'parsing' | 'saving'
  const [uploadProgress, setUploadProgress] = useState(0) // 0-100 for progress bar
  const [totalChunks, setTotalChunks] = useState(0)
  
  const [confirmModal, setConfirmModal] = useState({ 
    isOpen: false, 
    title: '', 
    message: '', 
    onConfirm: () => {}, 
    variant: 'danger' 
  })

    const doProcessFile = useCallback(async (file) => {
      const ext = file.name.split('.').pop().toLowerCase()
      if (!['xlsx', 'xls'].includes(ext)) {
        setStatus('error')
        setMessage('Formato não suportado. Por favor, importe apenas planilhas Excel (.xlsx ou .xls).')
        return
      }
  
      setStatus('loading')
      setLoadingStep('parsing')
      setUploadProgress(0)
      setTotalChunks(0)
      setMessage('')
      setPreview(null)
  
      try {
        const { chamados, columnMap, headers } = await parseExcel(file)
        const areas = [...new Set(chamados.map((c) => c._area))].filter(Boolean).sort()
        
        // Calculate total expected chunks for progress bar
        const expectedChunks = Math.ceil(chamados.length / 100)
        setTotalChunks(expectedChunks)
        setLoadingStep('saving_pre')

        // ── Sync with Supabase ──────────────────────────────────────────────
        const syncResult = await saveChamados(chamados, file.name, (step) => {
          setLoadingStep(step)
          if (step.startsWith('saving_chunk')) {
            const parts = step.split('_')
            const current = parseInt(parts[2]) || 0
            const total = parseInt(parts[3]) || 1
            // Progress: cleaning=5%, pre=10%, chunks=10%-95%
            setUploadProgress(10 + Math.round((current / total) * 85))
          } else if (step === 'cleaning') {
            setUploadProgress(5)
          } else if (step === 'saving_pre') {
            setUploadProgress(10)
          }
        })
        
        if (!syncResult.success) {
          throw new Error(syncResult.message)
        }

      // ── Build summary stats ──────────────────────────────────────────────
      const vencidosRecentes = chamados.filter((c) => c._vencidoTipo === 'recente').length
      const vencidosAntigos  = chamados.filter((c) => c._vencidoTipo === 'antigo').length
      const rejeitados = chamados.filter((c) => c._statusClass === 'rejeitado').length
      const valorTotal = chamados
        .filter((c) => c._statusClass !== 'concluido')
        .reduce((acc, c) => acc + (c._valor || 0), 0)

      const topVencidosAgencias    = buildTopAgencias(chamados, (c) => c._vencidoTipo === 'recente', 3)
      const topRejeitadosAgencias  = buildTopAgencias(chamados, (c) => c._statusClass === 'rejeitado', 3)

      // ── Save to history ─────────────────────────────────────────────────
      const historyEntry = {
        fileName: file.name,
        importedAt: new Date().toISOString(),
        total: chamados.length,
        bases: areas.length,
        valorTotal,
      }
      addToHistory(historyEntry)
      setHistoryState(getHistory())

      setStatus('success')
      setPreview({
        fileName: file.name,
        total: chamados.length,
        areas,
        columns: Object.entries(columnMap).map(([field, col]) => ({ field, col })),
        headers,
      })

      // ── Trigger summary modal ────────────────────────────────────────────
      setImportSummary({
        total: chamados.length,
        vencidosRecentes,
        vencidosAntigos,
        rejeitados,
        valorTotal,
        topVencidosAgencias,
        topRejeitadosAgencias,
        fileName: file.name,
      })
    } catch (err) {
      setStatus('error')
      setMessage(err.message)
    }
  }, [saveChamados])

  const processFile = useCallback((file) => {
    if (!file) return
    doProcessFile(file)
  }, [doProcessFile])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    processFile(e.dataTransfer.files[0])
  }, [processFile])

  const handleChange = (e) => {
    processFile(e.target.files[0])
    e.target.value = ''
  }

  const reset = () => {
    setStatus('idle')
    setMessage('')
    setPreview(null)
  }

  const handleClearData = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Limpar todos os dados?',
      message: 'Esta ação apagará todos os chamados do sistema. Deseja continuar?',
      onConfirm: () => {
        clearData()
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
      },
      variant: 'danger'
    })
  }

  const handleClearHistory = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Limpar Histórico',
      message: 'Tem certeza que deseja limpar todo o histórico de importações? Esta ação não pode ser desfeita.',
      onConfirm: () => {
        clearHistory()
        setHistoryState([])
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
      },
      variant: 'danger'
    })
  }

  const handleRemoveEntry = (entry) => {
    setConfirmModal({
      isOpen: true,
      title: 'Remover Registro',
      message: `Tem certeza que deseja remover o registro da planilha "${entry.fileName}" do histórico?`,
      onConfirm: () => {
        removeFromHistory(entry.importedAt)
        setHistoryState(getHistory())
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
      },
      variant: 'danger'
    })
  }

  const FIELD_LABELS = {
    numero: 'Número', descricao: 'Descrição', area: 'Área',
    status: 'Status', data: 'Data', responsavel: 'Responsável', prioridade: 'Prioridade',
  }

  return (
    <div className="animate-in" style={{ maxWidth: 800, margin: '0 auto' }}>
      <div className="section-desc" style={{ marginBottom: 24, marginTop: 0 }}>
        Importe uma planilha .xlsx ou .xls para carregar os chamados técnicos no sistema. As colunas são detectadas automaticamente.
      </div>

      {/* Current file indicator */}
      {currentFile && status === 'idle' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)',
          borderRadius: 10, padding: '10px 16px', marginBottom: 20,
        }}>
          <FileSpreadsheet size={15} color="#34D399" />
          <span style={{ fontSize: 13, color: '#34D399', fontWeight: 600 }}>Planilha ativa: {currentFile}</span>
          <button onClick={handleClearData} title="Limpar todos os dados" style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Upload zone */}
      {status !== 'success' && (
        <div
          className={`upload-zone${dragOver ? ' drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <input
            type="file"
            id="file-input"
            accept=".xlsx,.xls"
            onChange={handleChange}
          />

          {status === 'loading' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, width: '100%' }}>
              <div className="upload-icon" style={{ animation: 'pulse 1.5s infinite' }}>
                <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite' }} />
              </div>
              <div className="upload-title">
                {loadingStep === 'parsing' ? 'Lendo planilha...' : 
                 loadingStep === 'saving_pre' ? 'Preparando banco...' :
                 loadingStep === 'cleaning' ? 'Limpando dados antigos...' :
                 loadingStep.startsWith('saving_chunk') ? `Enviando lote ${loadingStep.split('_')[2]} de ${loadingStep.split('_')[3]}...` :
                 'Salvando no banco de dados...'}
              </div>
              <div className="upload-subtitle">
                {loadingStep === 'parsing' ? 'Analisando colunas e organizando dados' : 
                 'Isso pode levar alguns segundos, por favor aguarde.'}
              </div>
              {/* Real progress bar */}
              {uploadProgress > 0 && (
                <div style={{ width: '100%', maxWidth: 320 }}>
                  <div style={{
                    width: '100%', height: 8, background: 'rgba(255,255,255,0.08)',
                    borderRadius: 8, overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${uploadProgress}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--accent), var(--accent-light))',
                      borderRadius: 8,
                      transition: 'width 0.4s cubic-bezier(0.4,0,0.2,1)',
                      boxShadow: '0 0 8px rgba(59,130,246,0.5)',
                    }} />
                  </div>
                  <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                    {uploadProgress}%
                  </div>
                </div>
              )}
            </div>
          ) : status === 'error' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <div className="upload-icon" style={{ background: 'rgba(239,68,68,0.12)', color: 'var(--danger)' }}>
                <AlertCircle size={28} />
              </div>
              <div className="upload-title" style={{ color: '#F87171' }}>Erro ao processar</div>
              <div className="upload-subtitle">{message}</div>
              <span style={{ fontSize: 13, color: 'var(--accent-light)', marginTop: 4 }}>Clique para tentar novamente</span>
            </div>
          ) : (
            <>
              <div className="upload-icon">
                <Upload size={28} />
              </div>
              <div className="upload-title">
                {dragOver ? 'Solte o arquivo aqui' : 'Arraste e solte sua planilha'}
              </div>
              <div className="upload-subtitle" style={{ marginBottom: 16 }}>
                ou clique para selecionar o arquivo
              </div>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: 8, padding: '8px 16px', fontSize: 13, color: '#10B981', fontWeight: 600
              }}>
                <FileSpreadsheet size={16} />
                Apenas arquivos Excel (.xlsx / .xls)
              </div>
            </>
          )}
        </div>
      )}

      {/* Success result */}
      {status === 'success' && preview && (
        <div className="animate-in">
          <div style={{
            background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.25)',
            borderRadius: 14, padding: 24, marginBottom: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <div style={{ width: 42, height: 42, background: 'rgba(16,185,129,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle size={22} color="#34D399" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#34D399' }}>Planilha importada com sucesso!</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{preview.fileName}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
              {[
                { label: 'Total de Chamados', value: preview.total },
                { label: 'Áreas Detectadas', value: preview.areas.length },
                { label: 'Colunas Mapeadas', value: preview.columns.length },
              ].map((item) => (
                <div key={item.label} style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>{item.value}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.label}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                Colunas detectadas
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {preview.columns.map(({ field, col }) => (
                  <div key={field} style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    borderRadius: 6, padding: '4px 10px', fontSize: 12,
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <span style={{ color: 'var(--accent-light)', fontWeight: 600 }}>{FIELD_LABELS[field] || field}</span>
                    <span style={{ color: 'var(--text-subtle)' }}>→</span>
                    <span style={{ color: 'var(--text-muted)' }}>{col}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                Áreas encontradas ({preview.areas.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {preview.areas.map((area) => (
                  <span key={area} className="badge badge-blue">{area}</span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
            <button
              onClick={() => navigate('/chamados')}
              className="btn-primary"
              style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
            >
              Ver Chamados <ArrowRight size={16} />
            </button>
            <button
              onClick={reset}
              className="btn-secondary"
              style={{ padding: '0 24px', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Importar outra planilha
            </button>
          </div>
        </div>
      )}

      {/* Instructions */}
      {status === 'idle' && (
        <div style={{ marginTop: 28, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: 24 }}>
          <div style={{ fontWeight: 600, marginBottom: 14, fontSize: 14 }}>Como funciona a detecção automática de colunas?</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              { field: 'Área/Localidade', examples: 'área, area, localidade, local, cidade, setor' },
              { field: 'Número do Chamado', examples: 'nº, numero, id, chamado, ticket, cod' },
              { field: 'Descrição', examples: 'descricao, assunto, titulo, servico, obs' },
              { field: 'Status', examples: 'status, situacao, estado, fase, etapa' },
              { field: 'Data de Abertura', examples: 'data, abertura, dt, date' },
              { field: 'Responsável', examples: 'responsavel, tecnico, executor, analista' },
            ].map((item) => (
              <div key={item.field} style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{item.field}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.examples}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Histórico de Importações ───────────────────────────────────────── */}
      <div className="history-section">
        <div className="history-section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={16} color="var(--accent-light)" />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Histórico de Importações</span>
            {history.length > 0 && (
              <span style={{
                background: 'rgba(59,130,246,0.15)', color: 'var(--accent-light)',
                borderRadius: 20, padding: '1px 8px', fontSize: 11, fontWeight: 700,
              }}>{history.length}</span>
            )}
          </div>
          {history.length > 0 && (
            <button className="btn-clear-filters" onClick={handleClearHistory} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trash2 size={12} />
              Limpar histórico
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            Nenhuma importação registrada ainda.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="history-table">
              <thead>
                <tr>
                  <th>Arquivo</th>
                  <th>Data/Hora</th>
                  <th>Chamados</th>
                  <th>Bases</th>
                  <th>Valor em Aberto</th>
                  <th style={{ width: 40, textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, i) => (
                  <tr key={entry.importedAt || i}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FileSpreadsheet size={13} color="var(--accent-light)" />
                        <span style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.fileName}
                        </span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                      {new Date(entry.importedAt).toLocaleString('pt-BR', {
                        day: '2-digit', month: '2-digit', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </td>
                    <td style={{ fontWeight: 600 }}>{entry.total}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{entry.bases}</td>
                    <td style={{ fontWeight: 600, color: '#FCD34D', fontSize: 12 }}>
                      {formatCurrency(entry.valorTotal)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                        <button
                          title="Apagar este registro"
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'var(--text-muted)', display: 'inline-flex', padding: 6, borderRadius: 8,
                            transition: 'all 0.2s'
                          }}
                          onClick={() => handleRemoveEntry(entry)}
                          onMouseOver={(e) => { e.currentTarget.style.color = '#F87171'; e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)' }}
                          onMouseOut={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent' }}
                        >
                          <Trash2 size={14} />
                        </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Import Summary Modal */}
      {importSummary && (
        <ImportSummaryModal
          summary={importSummary}
          onClose={() => setImportSummary(null)}
        />
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        {...confirmModal}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
      `}</style>
    </div>
  )
}
