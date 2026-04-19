import { create } from 'zustand'
import { CANONICAL_BASES } from '../utils/excelParser'
import { supabase } from '../lib/supabase'

export const useChamadosStore = create((set, get) => ({
  chamados: [],
  fileName: null,
  uploadedAt: null,
  columnMap: {},
  isLoading: false,
  error: null,
  
  // Derived
  bases: [],       // unique base names (e.g. "São Luís")
  areas: [],       // alias for bases (compat)
  agencias: [],    // unique agencies

  globalBaseFilter: 'Todas as Bases',
  setGlobalBaseFilter: (base) => set({ globalBaseFilter: base }),

  // Carregar dados iniciais do Supabase
  fetchChamados: async () => {
    set({ isLoading: true, error: null })
    try {
      const { data, error } = await supabase
        .from('chamados')
        .select('*')
        .order('importado_em', { ascending: false })

      if (error) throw error

      if (data && data.length > 0) {
        // Mapear campos do banco (snake_case) para o formato do app (_camelCase)
        const mapped = data.map(c => ({
          _id: c.id,
          _numero: c.numero,
          _contrato: c.contrato,
          _item: c.item,
          _descricao: c.descricao,
          _status: c.status,
          _statusClass: c.status_class,
          _statusLabel: c.status_label,
          _unidade: c.unidade,
          _agencia: c.agencia,
          _base: c.base,
          _area: c.base,
          _data: c.data_abertura ? new Date(c.data_abertura) : null,
          _prazo: c.prazo ? new Date(c.prazo) : null,
          _valor: c.valor,
          _vencido: c.vencido,
          _vencidoTipo: c.vencido_tipo,
          _diasVencido: c.dias_vencido,
        }))

        // Pegar nome do arquivo da última importação se tivéssemos essa info, 
        // ou deixar genérico
        const lastFileName = "Banco de Dados" 

        const allBases = [...new Set(mapped.map((c) => c._base).filter(Boolean))]
        const bases = [
          ...CANONICAL_BASES.filter((b) => allBases.includes(b)),
          ...allBases.filter((b) => !CANONICAL_BASES.includes(b)).sort(),
        ]
        const agencias = [...new Set(mapped.map((c) => c._agencia).filter(Boolean))].sort()

        set({
          chamados: mapped,
          fileName: lastFileName,
          uploadedAt: data[0]?.importado_em,
          bases,
          areas: bases,
          agencias,
          isLoading: false
        })
      } else {
        set({ isLoading: false })
      }
    } catch (err) {
      set({ error: err.message, isLoading: false })
      console.error('Erro ao buscar chamados:', err)
    }
  },

  // Salvar novos chamados no Supabase (substituindo os anteriores para manter o padrão do app)
  saveChamados: async (newChamados, fileName, onProgress) => {
    set({ isLoading: true, error: null })
    try {
      if (onProgress) onProgress('cleaning')
      
      // Tentar renovar a sessão antes de uma operação pesada para evitar travamentos de token expirado
      await supabase.auth.getSession();

      // Função auxiliar para evitar travamento infinito (timeout de 15 segundos)
      const withTimeout = (promise, ms) => {
        return Promise.race([
          promise,
          new Promise((_, reject) => setTimeout(() => reject(new Error('A operação demorou muito para responder. A sua sessão pode ter expirado. Por favor, recarregue a página (F5) e tente novamente.')), ms))
        ]);
      };

      // 1. Limpar dados anteriores (com timeout de 15s)
      const { error: deleteError } = await withTimeout(
        supabase.from('chamados').delete().not('id', 'is', null),
        15000
      )

      if (deleteError) {
        throw new Error(`Erro ao limpar banco de dados: ${deleteError.message}`)
      }

      // 2. Preparar dados para o formato do banco
      const toInsert = newChamados.map(c => ({
        numero: c._numero,
        contrato: c._contrato,
        item: c._item,
        descricao: c._descricao,
        status: c._status,
        status_class: c._statusClass,
        status_label: c._statusLabel,
        unidade: c._unidade,
        agencia: c._agencia,
        base: c._base,
        data_abertura: c._data ? c._data.toISOString() : null,
        prazo: c._prazo ? c._prazo.toISOString() : null,
        valor: c._valor,
        vencido: c._vencido,
        vencido_tipo: c._vencidoTipo, // Correção de _vencidoType para _vencidoTipo
        dias_vencido: c._diasVencido
      }))

      // 3. Chunked insert (batches of 100 to prevent timeouts/payload limits)
      const CHUNK_SIZE = 100;
      const totalChunks = Math.ceil(toInsert.length / CHUNK_SIZE);
      
      for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
        const currentChunkIdx = Math.floor(i / CHUNK_SIZE) + 1;
        if (onProgress) onProgress(`saving_chunk_${currentChunkIdx}_${totalChunks}`);
        
        const chunk = toInsert.slice(i, i + CHUNK_SIZE);
        const { error: insertError } = await withTimeout(
          supabase.from('chamados').insert(chunk),
          15000
        );
        
        if (insertError) {
          throw new Error(`Erro ao inserir lote ${currentChunkIdx} de ${totalChunks}: ${insertError.message}`);
        }
      }

      // 4. Update local state
      get().setData({ chamados: newChamados, columnMap: {}, fileName })
      set({ isLoading: false })
      return { success: true }
    } catch (err) {
      set({ error: err.message, isLoading: false })
      return { success: false, message: err.message }
    }
  },

  setData: ({ chamados, columnMap, fileName }) => {
    const allBases = [...new Set(chamados.map((c) => c._base).filter(Boolean))]
    const bases = [
      ...CANONICAL_BASES.filter((b) => allBases.includes(b)),
      ...allBases.filter((b) => !CANONICAL_BASES.includes(b)).sort(),
    ]
    const agencias = [...new Set(chamados.map((c) => c._agencia).filter(Boolean))].sort()

    set({
      chamados,
      columnMap,
      fileName,
      uploadedAt: new Date().toISOString(),
      bases,
      areas: bases,
      agencias,
    })
  },

  clearData: async () => {
    await supabase.from('chamados').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    set({
      chamados: [], fileName: null, uploadedAt: null, columnMap: {},
      bases: [], areas: [], agencias: [],
    })
  },

  getChamadosByBaseAgencia: () => {
    const { chamados, bases } = get()
    const map = {}
    bases.forEach((base) => {
      const bsChamados = chamados.filter((c) => c._base === base)
      const agencias = [...new Set(bsChamados.map((c) => c._agencia))].sort()
      map[base] = {}
      agencias.forEach((ag) => {
        map[base][ag] = bsChamados.filter((c) => c._agencia === ag)
      })
    })
    return map
  },

  getChamadosByArea: () => {
    const { chamados, bases } = get()
    const map = {}
    bases.forEach((base) => { map[base] = chamados.filter((c) => c._base === base) })
    return map
  },

  getStats: () => {
    const { chamados, globalBaseFilter } = get()
    const filteredChamados = globalBaseFilter === 'Todas as Bases' 
      ? chamados 
      : chamados.filter(c => c._base === globalBaseFilter)

    const total    = filteredChamados.length
    const vencidos = filteredChamados.filter((c) => c._vencido).length
    const vencidosRecentes = filteredChamados.filter((c) => c._vencidoTipo === 'recente').length
    const vencidosAntigos = filteredChamados.filter((c) => c._vencidoTipo === 'antigo').length
    const emRisco = filteredChamados.filter((c) => c._vencidoTipo === 'risco').length
    const valorTotal = filteredChamados
      .filter((c) => c._statusClass !== 'concluido')
      .reduce((acc, c) => acc + (c._valor || 0), 0)

    const byBase = CANONICAL_BASES
      .map((b) => ({ name: b, value: filteredChamados.filter((c) => c._base === b).length }))
      .filter((b) => b.value > 0)

    const byArea = byBase

    const agMap = {}
    filteredChamados
      .filter((c) => CANONICAL_BASES.includes(c._base))
      .forEach((c) => {
        const key = `${c._base} / ${c._agencia}`
        agMap[key] = (agMap[key] || 0) + 1
      })
    const byAgencia = Object.entries(agMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    const itemMap = {}
    const itemValorMap = {}
    filteredChamados.forEach((c) => {
      const key = c._item && c._item !== '—' ? c._item : 'Sem Tipo'
      itemMap[key] = (itemMap[key] || 0) + 1
      if (c._statusClass !== 'concluido') {
        itemValorMap[key] = (itemValorMap[key] || 0) + (c._valor || 0)
      }
    })
    const byItem = Object.entries(itemMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      
    const byItemValor = Object.entries(itemValorMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    const statusMap = {}
    filteredChamados.forEach((c) => {
      const key = c._statusLabel || c._status || 'Aberto'
      statusMap[key] = (statusMap[key] || 0) + 1
    })
    const byStatus = Object.entries(statusMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    return { total, vencidos, vencidosRecentes, vencidosAntigos, emRisco, valorTotal, byArea, byBase, byAgencia, byItem, byItemValor, byStatus }
  },
}))
