import { X, AlertTriangle } from 'lucide-react'
import { createPortal } from 'react-dom'

/**
 * @param {{
 *   isOpen: boolean,
 *   title: string,
 *   message: string,
 *   confirmText?: string,
 *   cancelText?: string,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 *   variant?: 'danger' | 'warning' | 'info'
 * }} props
 */
export default function ConfirmModal({ 
  isOpen, 
  title, 
  message, 
  confirmText = 'Continuar', 
  cancelText = 'Cancelar', 
  onConfirm, 
  onCancel,
  variant = 'danger'
}) {
  if (!isOpen) return null

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger': return { icon: <AlertTriangle size={24} color="#EF4444" />, bg: 'rgba(239,68,68,0.1)' }
      case 'warning': return { icon: <AlertTriangle size={24} color="#F59E0B" />, bg: 'rgba(245,158,11,0.1)' }
      default: return { icon: <AlertTriangle size={24} color="#3B82F6" />, bg: 'rgba(59,130,246,0.1)' }
    }
  }

  const { icon, bg } = getVariantStyles()

  return createPortal(
    <div className="modal-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="animate-in" style={{ 
        width: 400, 
        background: 'var(--bg-card)', 
        borderRadius: 20, 
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
        border: '1px solid var(--border-light)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{title}</div>
          <button onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '32px 24px', textAlign: 'center' }}>
          <div style={{ 
            width: 60, 
            height: 60, 
            borderRadius: '50%', 
            background: bg, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            margin: '0 auto 20px' 
          }}>
            {icon}
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6 }}>{message}</p>
        </div>

        {/* Footer */}
        <div style={{ padding: '20px 24px', background: 'var(--bg-secondary)', display: 'flex', gap: 12 }}>
          <button onClick={onCancel} className="btn-secondary" style={{ flex: 1, margin: 0 }}>
            {cancelText}
          </button>
          <button 
            onClick={onConfirm} 
            className="btn-primary" 
            style={{ 
              flex: 1, 
              margin: 0, 
              background: variant === 'danger' ? '#EF4444' : undefined,
              borderColor: variant === 'danger' ? '#EF4444' : undefined 
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
