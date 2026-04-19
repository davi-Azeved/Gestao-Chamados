import { useState, useEffect, useMemo } from 'react'
import { useChamadosStore } from '../store/chamadosStore'
import { useNavigate } from 'react-router-dom'
import { 
  Building2, AlertTriangle, ShieldCheck, Clock, FileText, 
  ArrowLeft, MonitorPlay, BarChart3, TrendingUp, DollarSign, Wifi
} from 'lucide-react'

const TV_REFRESH_INTERVAL = 5 * 60 * 1000 // 5 minutos

// TV Page Component
export default function TvPage() {
  const { chamados, getStats, fetchChamados } = useChamadosStore()
  const navigate = useNavigate()
  
  const [currentSlide, setCurrentSlide] = useState(0)
  const [progress, setProgress] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [showExitButton, setShowExitButton] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const slidesCount = 3
  let longPressTimer = null

  const stats = useMemo(() => getStats(), [chamados, getStats])

  // Custom aggregations for TV mode
  const tvData = useMemo(() => {
    if (!chamados.length) return null

    const openChamados = chamados.filter(c => c._statusClass !== 'concluido')
    const total = chamados.length
    const abertos = openChamados.length
    
    // Categorização de Vencidos (Consistente com Dashboard)
    const vencidosRecentes = openChamados.filter(c => c._vencidoTipo === 'recente').length
    const vencidosAntigos = openChamados.filter(c => c._vencidoTipo === 'antigo').length
    const totalVencidos = vencidosRecentes + vencidosAntigos

    const emRisco = openChamados.filter(c => c._vencidoTipo === 'risco').length
    const valorEmAberto = openChamados.reduce((acc, c) => acc + (c._valor || 0), 0)
    const txEficiencia = total > 0 ? ((total - totalVencidos) / total) * 100 : 100

    // Top Agencias Vencidos
    const agVenc = {}
    openChamados.filter(c => c._vencido).forEach(c => {
      agVenc[c._agencia] = (agVenc[c._agencia] || 0) + 1
    })
    const topVencidos = Object.entries(agVenc).sort((a,b) => b[1] - a[1]).slice(0, 5)

    // Top Agencias Volume
    const agVol = {}
    openChamados.forEach(c => {
      agVol[c._agencia] = (agVol[c._agencia] || 0) + 1
    })
    const topVolume = Object.entries(agVol).sort((a,b) => b[1] - a[1]).slice(0, 5)

    return { 
      total, abertos, vencidosRecentes, vencidosAntigos, totalVencidos, 
      emRisco, valorEmAberto, txEficiencia,
      topVencidos, topVolume
    }
  }, [chamados])

  useEffect(() => {
    // Hide body scrollbar and listen for ESC
    document.body.style.overflow = 'hidden'
    
    const handleKeyPress = (e) => {
      if (e.key === 'Escape') navigate('/dashboard')
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        setIsPaused(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyPress)

    return () => {
      document.body.style.overflow = 'auto'
      window.removeEventListener('keydown', handleKeyPress)
    }
  }, [navigate])

  // Auto-refresh: buscar dados frescos do banco a cada 5 minutos
  useEffect(() => {
    const refreshData = async () => {
      setIsRefreshing(true)
      await fetchChamados()
      setLastRefresh(new Date())
      setIsRefreshing(false)
    }

    const refreshTimer = setInterval(refreshData, TV_REFRESH_INTERVAL)
    return () => clearInterval(refreshTimer)
  }, [fetchChamados])

  useEffect(() => {
    if (chamados.length === 0 || isPaused) return
    const interval = 15000 // 15s
    const step = 100 // update every 100ms
    
    const cycleTimer = setInterval(() => {
      setCurrentSlide(s => (s + 1) % slidesCount)
      setProgress(0)
    }, interval)

    const progressTimer = setInterval(() => {
      setProgress(prev => Math.min(prev + (step / interval) * 100, 100))
    }, step)

    return () => {
      clearInterval(cycleTimer)
      clearInterval(progressTimer)
    }
  }, [chamados.length, slidesCount, isPaused])

  const togglePause = (e) => {
    // Evitar pausar ao clicar em botões específicos se houvesse, mas aqui a tela toda pausa
    if (showExitButton) return 
    setIsPaused(!isPaused)
  }

  const handleStartLongPress = () => {
    longPressTimer = setTimeout(() => {
      setShowExitButton(true)
      setTimeout(() => setShowExitButton(false), 3000)
    }, 2000)
  }

  const handleEndLongPress = () => {
    clearTimeout(longPressTimer)
  }

  if (!chamados.length || !tvData) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', color: 'white' }}>
        <div style={{ textAlign: 'center' }}>
          <MonitorPlay size={64} color="#3B82F6" style={{ marginBottom: 24, margin: '0 auto' }} />
          <h1 style={{ fontSize: 32, marginBottom: 16 }}>Nenhum dado para exibir no Modo TV</h1>
          <button onClick={() => navigate('/dashboard')} style={{ padding: '16px 32px', fontSize: 18, background: '#3B82F6', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer' }}>
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    )
  }

  const renderPagination = () => (
    <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 16 }}>
      {Array.from({ length: slidesCount }).map((_, i) => (
        <div 
          key={i} 
          style={{ 
            width: 64, height: 8, borderRadius: 4, 
            background: currentSlide === i ? '#3B82F6' : 'rgba(255,255,255,0.2)',
            transition: 'background 0.5s ease'
          }} 
        />
      ))}
    </div>
  )

  const dateStr = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const timeStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  // ─── SLIDES ─────────────────────────────────────────────────────────────

  // Slide 0: Visão Geral (Kpis Principais)
  const renderSlide0 = () => (
    <div className="tv-slide animate-in fade-in" style={{ padding: '24px 60px', height: '100%', overflowY: 'auto' }}>
      <h1 style={{ fontSize: 42, fontWeight: 800, marginBottom: 8, color: 'white' }}>Visão Geral da Operação</h1>
      <p style={{ fontSize: 20, color: '#94A3B8', marginBottom: 32 }}>Resumo dos indicadores de manutenção e eficiência</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 }}>
        <div style={{ background: 'rgba(59,130,246,0.1)', border: '2px solid rgba(59,130,246,0.3)', borderRadius: 24, padding: 48, textAlign: 'center' }}>
          <FileText size={64} color="#3B82F6" style={{ margin: '0 auto 24px' }} />
          <div style={{ fontSize: 72, fontWeight: 800, color: 'white', lineHeight: 1 }}>{tvData.abertos}</div>
          <div style={{ fontSize: 24, color: '#94A3B8', marginTop: 16 }}>Chamados em Aberto</div>
        </div>

        <div style={{ 
          background: tvData.txEficiencia < 50 ? 'rgba(127, 29, 29, 0.4)' : 'rgba(16,185,129,0.1)', 
          border: `2px solid ${tvData.txEficiencia < 50 ? '#ef4444' : 'rgba(16,185,129,0.3)'}`, 
          borderRadius: 24, padding: 48, textAlign: 'center' 
        }}>
          <ShieldCheck size={64} color={tvData.txEficiencia < 50 ? '#ef4444' : '#10B981'} style={{ margin: '0 auto 24px' }} />
          <div style={{ fontSize: 72, fontWeight: 800, color: tvData.txEficiencia < 50 ? '#ef4444' : '#10B981', lineHeight: 1 }}>{tvData.txEficiencia.toFixed(1)}%</div>
          <div style={{ fontSize: 24, color: '#94A3B8', marginTop: 16 }}>Eficiência Geral</div>
          <div style={{ fontSize: 16, color: '#64748B', marginTop: 8, fontWeight: 500 }}>(chamados dentro do prazo)</div>
        </div>

        <div style={{ 
          background: tvData.totalVencidos > 0 ? 'rgba(239,68,68,0.05)' : 'rgba(148,163,184,0.1)', 
          border: `2px solid ${tvData.totalVencidos > 0 ? 'rgba(239,68,68,0.2)' : 'rgba(148,163,184,0.3)'}`, 
          borderRadius: 24, padding: 48, textAlign: 'center' 
        }}>
          <AlertTriangle size={64} color={tvData.totalVencidos > 0 ? '#EF4444' : '#94A3B8'} style={{ margin: '0 auto 24px' }} />
          <div style={{ display: 'flex', justifyContent: 'center', gap: 32 }}>
             <div>
                <div style={{ fontSize: 64, fontWeight: 800, color: '#F87171', lineHeight: 1 }}>{tvData.vencidosAntigos}</div>
                <div style={{ fontSize: 14, color: '#F87171', marginTop: 12, fontWeight: 700, textTransform: 'uppercase' }}>Vencidos Antigos</div>
             </div>
             <div style={{ width: 2, background: 'rgba(255,255,255,0.1)' }}></div>
             <div>
                <div style={{ fontSize: 64, fontWeight: 800, color: '#FB923C', lineHeight: 1 }}>{tvData.vencidosRecentes}</div>
                <div style={{ fontSize: 14, color: '#FB923C', marginTop: 12, fontWeight: 700, textTransform: 'uppercase' }}>Vencidos Recentes</div>
             </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 40, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 40 }}>
        <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 24, padding: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
             <div style={{ fontSize: 24, color: '#94A3B8' }}>Valor Total em Aberto</div>
             <div style={{ fontSize: 48, fontWeight: 700, color: 'white', marginTop: 8 }}>{tvData.valorEmAberto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
          </div>
          <DollarSign size={80} color="#10B981" opacity={0.2} />
        </div>
        <div style={{ background: 'rgba(249,115,22,0.1)', border: '2px solid rgba(249,115,22,0.3)', borderRadius: 24, padding: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
             <div style={{ fontSize: 24, color: '#FDBA74' }}>Alerta: Risco de Vencimento</div>
             <div style={{ fontSize: 48, fontWeight: 700, color: '#F97316', marginTop: 8 }}>{tvData.emRisco} <span style={{fontSize:24}}>chamados (15-19 dias)</span></div>
          </div>
          <Clock size={80} color="#F97316" opacity={0.5} />
        </div>
      </div>
    </div>
  )

  // Slide 1: TOP 5 Agências
  const renderSlide1 = () => (
    <div className="tv-slide animate-in fade-in" style={{ padding: '24px 60px', height: '100%', overflowY: 'auto' }}>
      <h1 style={{ fontSize: 42, fontWeight: 800, marginBottom: 8, color: 'white' }}>Rankings de Agências</h1>
      <p style={{ fontSize: 20, color: '#94A3B8', marginBottom: 32 }}>Acompanhamento de ofensores operacionais</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
        
        {/* TOP Vencidos */}
        <div style={{ background: 'rgba(239,68,68,0.05)', border: '2px solid rgba(239,68,68,0.2)', borderRadius: 24, padding: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40 }}>
            <AlertTriangle size={40} color="#EF4444" />
            <h2 style={{ fontSize: 36, fontWeight: 700, color: '#EF4444', margin: 0 }}>Maiores Vencidos</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {tvData.topVencidos.map(([ag, count], idx) => (
              <div key={ag} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.05)', padding: '24px 32px', borderRadius: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#94A3B8', width: 32 }}>{idx + 1}</div>
                  <div style={{ fontSize: 28, fontWeight: 600, color: 'white', maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ag}</div>
                </div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#EF4444' }}>{count}</div>
              </div>
            ))}
            {tvData.topVencidos.length === 0 && (
              <div style={{ fontSize: 24, color: '#94A3B8', textAlign: 'center', padding: '60px 0' }}>Nenhuma agência com chamados vencidos! 🎉</div>
            )}
          </div>
        </div>

        {/* TOP Volume */}
        <div style={{ background: 'rgba(59,130,246,0.05)', border: '2px solid rgba(59,130,246,0.2)', borderRadius: 24, padding: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40 }}>
            <TrendingUp size={40} color="#3B82F6" />
            <h2 style={{ fontSize: 36, fontWeight: 700, color: '#3B82F6', margin: 0 }}>Maior Volume Local</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {tvData.topVolume.map(([ag, count], idx) => (
              <div key={ag} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.05)', padding: '24px 32px', borderRadius: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#94A3B8', width: 32 }}>{idx + 1}</div>
                  <div style={{ fontSize: 28, fontWeight: 600, color: 'white', maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ag}</div>
                </div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#3B82F6' }}>{count}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )

  // Slide 2: Resumo por Base
  const renderSlide2 = () => {
    // Pegar top 6 bases
    const topBases = stats.byBase.slice(0, 6)
    
    return (
      <div className="tv-slide animate-in fade-in" style={{ padding: '24px 60px', height: '100%', overflowY: 'auto' }}>
        <h1 style={{ fontSize: 42, fontWeight: 800, marginBottom: 8, color: 'white' }}>Desempenho por Base</h1>
        <p style={{ fontSize: 20, color: '#94A3B8', marginBottom: 32 }}>Acompanhamento regional da carteira de chamados</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 }}>
          {topBases.map(b => (
            <div key={b.name} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 24, padding: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
                <Building2 size={32} color="#A78BFA" />
                <h3 style={{ fontSize: 32, fontWeight: 700, color: 'white', margin: 0 }}>{b.name}</h3>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
                <div style={{ fontSize: 20, color: '#94A3B8' }}>Total de Chamados</div>
                <div style={{ fontSize: 48, fontWeight: 800, color: 'white', lineHeight: 1 }}>{b.value}</div>
              </div>

              {/* Progress bar representativa */}
              <div style={{ width: '100%', height: 12, background: 'rgba(255,255,255,0.1)', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ width: `${(b.value / tvData.total)*100}%`, height: '100%', background: '#A78BFA', borderRadius: 6 }} />
              </div>
              <div style={{ textAlign: 'right', fontSize: 18, color: '#A78BFA', marginTop: 12, fontWeight: 600 }}>
                {((b.value / tvData.total)*100).toFixed(1)}% da rede
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const slides = [renderSlide0, renderSlide1, renderSlide2]

  return (
    <div 
      onMouseDown={handleStartLongPress}
      onMouseUp={handleEndLongPress}
      onTouchStart={handleStartLongPress}
      onTouchEnd={handleEndLongPress}
      onClick={togglePause}
      style={{ 
        width: '100vw', height: '100vh', 
        background: '#0F172A', 
        position: 'fixed', top: 0, left: 0, zIndex: 9999,
        fontFamily: "'Inter', sans-serif",
        userSelect: 'none',
        cursor: isPaused ? 'pointer' : 'default'
      }}
    >
      
      {/* Top Progress Bar */}
      <div style={{ 
        position: 'absolute', top: 0, left: 0, 
        width: `${progress}%`, height: 4, 
        background: isPaused ? '#EAB308' : 'linear-gradient(to right, #3B82F6, #10B981)', 
        zIndex: 10001, transition: 'width 0.1s linear'
      }} />

      {/* Top Header */}
      <div style={{ 
        height: 80, borderBottom: '1px solid rgba(255,255,255,0.1)', 
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 60px' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ width: 48, height: 48, border: '2px solid #3B82F6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(59,130,246,0.2)' }}>
            <MonitorPlay size={24} color="#3B82F6" />
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'white', letterSpacing: 1 }}>NSG ENGENHARIA</div>
            <div style={{ fontSize: 13, color: '#3B82F6', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 2 }}>Modo Apresentação</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {/* Indicador ao vivo */}
          <div style={{ 
            display: 'flex', alignItems: 'center', gap: 8,
            background: isRefreshing ? 'rgba(59,130,246,0.15)' : 'rgba(16,185,129,0.12)', 
            color: isRefreshing ? '#60A5FA' : '#34D399', 
            padding: '5px 14px', borderRadius: 50, fontSize: 12, fontWeight: 700,
            border: `1px solid ${isRefreshing ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.25)'}`,
            transition: 'all 0.5s ease'
          }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: isRefreshing ? '#60A5FA' : '#34D399', animation: 'pulse 1.5s infinite' }} />
            {isRefreshing ? 'Atualizando...' : `Atualizado às ${lastRefresh.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
          </div>
          {isPaused && (
            <div style={{ 
              background: 'rgba(234, 179, 8, 0.15)', color: '#EAB308', 
              padding: '6px 16px', borderRadius: 50, fontSize: 13, fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 8, border: '1px solid rgba(234, 179, 8, 0.3)'
            }}>
              <div style={{ width: 8, height: 8, background: '#EAB308', borderRadius: '50%', animation: 'pulse 1.5s infinite' }}></div>
              APRESENTAÇÃO PAUSADA
            </div>
          )}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'white' }}>{timeStr}</div>
            <div style={{ fontSize: 14, color: '#94A3B8', textTransform: 'capitalize' }}>{dateStr}</div>
          </div>
        </div>
      </div>

      {/* Exit Button (shown on long press) */}
      {showExitButton && (
        <div style={{ 
          position: 'absolute', bottom: 100, left: '50%', transform: 'translateX(-50%)', 
          zIndex: 10002, animation: 'fadeIn 0.3s ease' 
        }}>
          <button 
            onClick={() => navigate('/dashboard')}
            className="btn-primary"
            style={{ padding: '16px 32px', fontSize: 18, borderRadius: 50, boxShadow: '0 10px 30px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: 12 }}
          >
            <ArrowLeft size={24} /> Sair do Modo TV
          </button>
        </div>
      )}

      {/* Slide Container */}
      <div style={{ height: 'calc(100vh - 80px)', position: 'relative' }}>
         <div 
           key={currentSlide}
           className="tv-slide-container animate-in fade-in"
           style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
         >
           {slides[currentSlide]()}
         </div>
         {renderPagination()}
      </div>

    </div>
  )
}
