import { useNavigate } from 'react-router-dom'
import { X, CheckCircle, AlertTriangle, XCircle, DollarSign, ArrowRight } from 'lucide-react'
import { formatCurrency } from '../../utils/excelParser'

/**
 * @param {{
 *   summary: {
 *     total: number,
 *     vencidos: number,
 *     rejeitados: number,
 *     valorTotal: number,
 *     topVencidosAgencias: Array<{name: string, count: number}>,
 *     topRejeitadosAgencias: Array<{name: string, count: number}>,
 *     fileName: string,
 *   },
 *   onClose: () => void,
 * }} props
 */
export default function ImportSummaryModal({ summary, onClose }) {
  const navigate = useNavigate()

  const {
    total, vencidosRecentes, vencidosAntigos, rejeitados, valorTotal,
    topVencidosAgencias = [], topRejeitadosAgencias = [], fileName,
  } = summary

  const handleVerVencidos = () => {
    onClose()
    navigate('/chamados?status=vencidos')
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="import-summary-panel">

        {/* Header */}
        <div className="summary-panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: 'rgba(16,185,129,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <CheckCircle size={18} color="#34D399" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                Importação Concluída
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{fileName}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, borderRadius: 6 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto' }}>

          {/* Total importado */}
          <div className="summary-stat-row">
            <div className="summary-stat-icon" style={{ background: 'rgba(16,185,129,0.12)' }}>
              <CheckCircle size={20} color="#34D399" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 22, color: '#34D399', lineHeight: 1 }}>{total}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                Chamados importados
              </div>
            </div>
          </div>

          {/* Valor total em aberto */}
          <div className="summary-stat-row">
            <div className="summary-stat-icon" style={{ background: 'rgba(245,158,11,0.12)' }}>
              <DollarSign size={20} color="#FCD34D" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 18, color: '#FCD34D', lineHeight: 1 }}>
                {formatCurrency(valorTotal)}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                Valor total em aberto
              </div>
            </div>
          </div>

          {/* Vencidos */}
          <div className="summary-stat-row">
            <div className="summary-stat-icon" style={{ background: 'rgba(234,179,8,0.12)' }}>
              <AlertTriangle size={20} color="#EAB308" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 22, color: vencidosRecentes > 0 ? '#EAB308' : 'var(--text-muted)', lineHeight: 1 }}>
                  {vencidosRecentes}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  chamados no prazo (até 20 dias)
                </span>
              </div>
              {vencidosRecentes > 0 && topVencidosAgencias.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)', marginBottom: 6 }}>
                    Top agências (até 20 dias)
                  </div>
                  {topVencidosAgencias.map((ag, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '5px 10px', borderRadius: 8,
                      background: 'rgba(234,179,8,0.08)',
                      marginBottom: 4,
                    }}>
                      <span style={{ fontSize: 12, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                        {ag.name}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#EAB308', marginLeft: 8, flexShrink: 0 }}>
                        {ag.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Rejeitados */}
          <div className="summary-stat-row">
            <div className="summary-stat-icon" style={{ background: 'rgba(139,92,246,0.12)' }}>
              <XCircle size={20} color="#A78BFA" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 22, color: rejeitados > 0 ? '#A78BFA' : 'var(--text-muted)', lineHeight: 1 }}>
                  {rejeitados}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  Orç. Rejeitado{rejeitados !== 1 ? 's' : ''}
                </span>
              </div>
              {rejeitados > 0 && topRejeitadosAgencias.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)', marginBottom: 6 }}>
                    Agências com orç. rejeitado
                  </div>
                  {topRejeitadosAgencias.map((ag, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '5px 10px', borderRadius: 8,
                      background: 'rgba(139,92,246,0.08)',
                      marginBottom: 4,
                    }}>
                      <span style={{ fontSize: 12, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                        {ag.name}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#A78BFA', marginLeft: 8, flexShrink: 0 }}>
                        {ag.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="summary-panel-footer">
          {(vencidosRecentes > 0 || vencidosAntigos > 0) && (
            <button
              onClick={handleVerVencidos}
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              Ver Chamados Vencidos <ArrowRight size={15} />
            </button>
          )}
          <button
            onClick={onClose}
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  )
}
