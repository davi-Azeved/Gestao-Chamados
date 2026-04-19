import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'

export default function TicketModal({ chamado, onClose }) {
  // Fechar no ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!chamado) return null

  const {
    _numero, _descricao, _unidade, _contrato, _item, 
    _dataStr, _prazoStr, _valorStr, _valor, _vencido, _vencidoTipo
  } = chamado

  const modalContent = (
    <div 
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
        zIndex: 999999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px'
      }}
      onClick={onClose}
    >
      <div 
        className="animate-in"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
          width: '100%',
          maxWidth: 750,
          maxHeight: '90vh',
          display: 'flex', flexDirection: 'column',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()} 
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'var(--bg-secondary)',
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20
        }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
            Visualização do Chamado <span style={{ color: 'var(--accent-light)' }}>#{_numero}</span>
          </h2>
          <button 
            onClick={onClose}
            style={{
              background: 'transparent', border: 'none', color: 'var(--text-subtle)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 32, height: 32, borderRadius: 8, transition: 'all 0.2s'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{
          padding: '24px', overflowY: 'auto',
          display: 'grid', gridTemplateColumns: '1fr 300px', gap: 24
        }}>
          
          {/* Col 1: Descrição */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)', marginBottom: 12, display: 'block' }}>
              Descrição do Serviço
            </label>
            <div style={{
              fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.7,
              background: 'rgba(255,255,255,0.03)', borderRadius: 12,
              padding: '20px', border: '1px solid var(--border-light)',
              whiteSpace: 'pre-wrap', wordBreak: 'break-word',
              minHeight: 120
            }}>
              {_descricao !== '—' && _descricao ? _descricao : <em style={{ color: 'var(--text-subtle)' }}>Nenhuma descrição detalhada disponível.</em>}
            </div>
          </div>

          {/* Col 2: Meta */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ padding: '4px 0 12px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
               <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-subtle)', marginBottom: 4 }}>Unidade / Local</div>
               <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{_unidade}</div>
            </div>

            {[
              { label: 'Contrato', value: _contrato },
              { label: 'Item / Tipo', value: _item },
              { label: 'Data Abertura', value: _dataStr },
              { label: 'Vencimento / Prazo', value: _prazoStr, danger: _vencido && _vencidoTipo === 'antigo', alert: _vencido && _vencidoTipo === 'risco', warning: _vencido && _vencidoTipo === 'recente' },
              { label: 'Valor Estimado', value: _valorStr, green: _valor > 0 },
            ].map(({ label, value, danger, warning, alert, green }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
                <span style={{
                  fontSize: 13, fontWeight: 700, textAlign: 'right', maxWidth: '60%',
                  color: alert ? '#F97316' : warning ? '#EAB308' : danger ? '#F87171' : green ? '#34D399' : 'var(--text-primary)',
                }}>
                  {value || '—'}
                </span>
              </div>
            ))}
          </div>

        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border)',
          display: 'flex', justifyContent: 'flex-end',
          background: 'var(--bg-secondary)',
          borderBottomLeftRadius: 20,
          borderBottomRightRadius: 20
        }}>
          <button 
            onClick={onClose}
            className="btn-primary"
            style={{ width: 'auto', padding: '10px 32px', fontWeight: 700 }}
          >
            Fechar Janela
          </button>
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}

