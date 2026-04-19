import * as XLSX from 'xlsx'

// ─── The 3 canonical bases ────────────────────────────────────────────────────
export const CANONICAL_BASES = ['São Luís', 'Imperatriz', 'Santa Inês']

// ─── Base column code → canonical name ───────────────────────────────────────
export const BASE_MAP = {
  'SLZ': 'São Luís',
  'SAO LUIS': 'São Luís',
  'SÃO LUÍS': 'São Luís',
  'IMP': 'Imperatriz',
  'IMPERATRIZ': 'Imperatriz',
  'STA INES': 'Santa Inês',
  'STA. INES': 'Santa Inês',
  'SANTA INES': 'Santa Inês',
  'SANTA INÊS': 'Santa Inês',
  // Presidente Dutra belongs to the Imperatriz base
  'PRESIDENTE DUTRA': 'Imperatriz',
  'PRES DUTRA': 'Imperatriz',
}

// ─── City → Base inference table (when no base column exists) ───────────────
// ALL cities map to exactly one of the 3 canonical bases.
const CITY_TO_BASE = {
  // ── São Luís ──────────────────────────────────────────────────────────────
  'SAO LUIS': 'São Luís',
  'SÃO LUÍS': 'São Luís',
  'AG EMPRESARIAL MARANHAO': 'São Luís',
  'DIGITAL MARANHAO': 'São Luís',
  'AREINHA': 'São Luís',
  'AV KENNEDY': 'São Luís',
  'AV. KENNEDY': 'São Luís',
  'AVENIDA GUAJAJARAS': 'São Luís',
  'GUAJAJARAS': 'São Luís',
  'CHAPADINHA': 'São Luís',
  'CIDADE DOS AZULEJOS': 'São Luís',
  'COHAB': 'São Luís',
  'COHATRAC': 'São Luís',
  'CONCEICAO DOS MULATOS': 'São Luís',
  'GONCALVES DIAS': 'São Luís',
  'GONÇALVES DIAS': 'São Luís',
  'HOLANDESES': 'São Luís',
  'IFMA': 'São Luís',
  'ITAPECURU MIRIM': 'São Luís',
  'ITAQUI BACANGA': 'São Luís',
  'JARACATY': 'São Luís',
  'JUSTICA FEDERAL SAO LUIS': 'São Luís',
  'LENCOIS MARANHENSES': 'São Luís',
  'NOSSA SENHORA DO ROSA': 'São Luís',
  'NOSSA SENHORA DO ROSARIO': 'São Luís',
  'PACO DO LUMIAR': 'São Luís',
  'PINHEIRO': 'São Luís',
  'PRACA DEODORO': 'São Luís',
  'PRAÇA DEODORO': 'São Luís',
  'SANTA LUZIA DO PARUA': 'São Luís',
  'SANTA RITA DO MARANHAO': 'São Luís',
  'SAO BENTO DO MARANHAO': 'São Luís',
  'SAO JOSE DE RIBAMAR': 'São Luís',
  'SAO LUIS REI DE FRANCA': 'São Luís',
  'SHOPPING DA ILHA': 'São Luís',
  'TROPICAL': 'São Luís',
  'TURILANDIA': 'São Luís',
  'TUTOIA DO MARANHAO': 'São Luís',
  'UNIVERSIDADE FEDERAL': 'São Luís',
  'ED SEDE MARANHAO': 'São Luís',
  'ED SOLAR': 'São Luís',
  // Preservados (historico)
  'MONTE CASTELO': 'São Luís',
  'COROADINHO': 'São Luís',
  'ANIL': 'São Luís',
  'COHAMA': 'São Luís',
  'FILIPINHO': 'São Luís',
  'CALHAU': 'São Luís',
  'TIRIRICAL': 'São Luís',
  'COHAJAP': 'São Luís',

  // ── Imperatriz ────────────────────────────────────────────────────────────
  'IMPERATRIZ': 'Imperatriz',
  'ACAILANDIA': 'Imperatriz',
  'AÇAILÂNDIA': 'Imperatriz',
  'AMARANTE': 'Imperatriz',
  'BALSAS': 'Imperatriz',
  'BARRA DO CORDA': 'Imperatriz',
  'ESTREITO': 'Imperatriz',
  'MEIO NORTE': 'Imperatriz',
  'PRESIDENTE DUTRA': 'Imperatriz',
  'PRES DUTRA': 'Imperatriz',
  'RIO GRAJAU': 'Imperatriz',
  'RIO TOCANTINS': 'Imperatriz',
  'SAO JOAO DOS PATOS': 'Imperatriz',
  'SAO RAIMUNDO DAS MANG': 'Imperatriz',
  'SUL MARANHENSE': 'Imperatriz',
  'TUNTUM': 'Imperatriz',
  // Preservados (historico)
  'CAROLINA': 'Imperatriz',
  'ARAME': 'Imperatriz',
  'PORTO FRANCO': 'Imperatriz',
  'TOCANTINOPOLIS': 'Imperatriz',
  'ARAGUATINS': 'Imperatriz',
  'BURITICUPU': 'Imperatriz',
  'VALE DO ACO': 'Imperatriz',
  'VALE DO AÇO': 'Imperatriz',

  // ── Santa Inês ────────────────────────────────────────────────────────────
  'SANTA INES': 'Santa Inês',
  'SANTA INÊS': 'Santa Inês',
  'BACABAL': 'Santa Inês',
  'BALAIADA': 'Santa Inês',
  'CAXIAS': 'Santa Inês',
  'CIDADE DOS LAGOS': 'Santa Inês',
  'CODO': 'Santa Inês',
  'CODÓ': 'Santa Inês',
  'COELHO NETO': 'Santa Inês',
  'COROATA': 'Santa Inês',
  'PEDREIRAS': 'Santa Inês',
  'SANTA LUZIA DO MARANHA': 'Santa Inês',
  'VITORINO FREIRE': 'Santa Inês',
  'ZE DOCA': 'Santa Inês',
  'ZÉ DOCA': 'Santa Inês',
  // Preservados (historico)
  'LAGO DA PEDRA': 'Santa Inês',
  'BEQUIMAO': 'Santa Inês',
  'BEQUIMÃO': 'Santa Inês',
  'PINDARÉ MIRIM': 'Santa Inês',
  'PINDARÉ': 'Santa Inês',
  'PINDARE MIRIM': 'Santa Inês',
  'ALTO ALEGRE': 'Santa Inês',
  'IGARAPE DO MEIO': 'Santa Inês',
}

// ─── Status priority order (highest → lowest precedence for dirty values) ──────
// Index 0 = most authoritative; when two statuses are concatenated, take the
// one with the LOWEST index (most final/relevant state).
const STATUS_PRIORITY = [
  {
    keys: ['orç. rejeitado', 'orç rejeitado', 'orcamento rejeitado'],
    info: { class: 'rejeitado', label: 'Orç. Rejeitado' }
  },
  {
    keys: ['orçamento enviado', 'orcamento enviado', 'orç. enviado'],
    info: { class: 'orcamento', label: 'Orçamento Enviado' }
  },
  {
    keys: ['concluído', 'concluido', 'fechado', 'finalizado'],
    info: { class: 'concluido', label: 'Concluído' }
  },
  {
    keys: ['em atendimento', 'em andamento'],
    info: { class: 'atendimento', label: 'Em Atendimento' }
  },
  {
    keys: ['aberto'],
    info: { class: 'aberto', label: 'Aberto' }
  },
]

// ─── Utilities ────────────────────────────────────────────────────────────────
function normalize(str) {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_\s./]/g, '')
    .trim()
}

function stripHtml(str) {
  return String(str ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseCurrency(val) {
  if (val === null || val === undefined || val === '') return 0
  if (typeof val === 'number') return val
  const s = String(val)
    .replace(/R\$\s?/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
    .trim()
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

export function formatCurrency(val) {
  if (!val && val !== 0) return '—'
  return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function parseDate(val) {
  if (!val) return null
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val
  const s = String(val).trim()
  const match = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/)
  if (match) {
    const [, d, m, y, hh, mm] = match
    return new Date(+y, +m - 1, +d, +(hh || 0), +(mm || 0))
  }
  const dt = new Date(val)
  return isNaN(dt.getTime()) ? null : dt
}

export function formatDate(val) {
  if (!val) return '—'
  const d = val instanceof Date ? val : parseDate(val)
  if (!d) return String(val)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// ─── FIX 1 ─ Infer base from city inside Unidade column ──────────────────────
// Input: "1521 - PRACA DEODORO, MA"
// 1. Extract city name after the dash
// 2. Normalize and look up in CITY_TO_BASE
function inferBaseFromCity(unidade) {
  if (!unidade) return null
  const s = String(unidade).toUpperCase().trim()

  // Extract city part: "1521 - PRACA DEODORO, MA" → "PRACA DEODORO"
  const dashMatch = s.match(/^\d+\s*-\s*(.+?)(?:,\s*[A-Z]{2})?$/)
  const city = dashMatch ? dashMatch[1].trim() : s

  // Exact lookup
  if (CITY_TO_BASE[city]) return CITY_TO_BASE[city]

  // Partial lookup (city name appears inside a key)
  for (const [key, base] of Object.entries(CITY_TO_BASE)) {
    if (city.includes(key)) return base
  }

  return null  // caller uses 'Não Identificado'
}

// ─── Resolve base: from column → city inference → 'Não Identificado' (fallback) ──────
// Always returns one of the canonical bases, or 'Não Identificado'.
function resolveBase(rawBase, rawUnidade) {
  // 1. Try base column (e.g. 'SLZ', 'IMP', 'STA INES')
  if (rawBase && rawBase.trim()) {
    const up = rawBase.toUpperCase().trim()
    for (const [key, name] of Object.entries(BASE_MAP)) {
      if (up === key || up.startsWith(key)) return name
    }
    // Loose keyword match on the column value itself
    if (up.includes('SLZ') || up.includes('SAO LUIS') || up.includes('SÃO')) return 'São Luís'
    if (up.includes('IMP') || up.includes('IMPERATRIZ')) return 'Imperatriz'
    if (up.includes('STA') || up.includes('SANTA') || up.includes('INES')) return 'Santa Inês'
    if (up.includes('PRES') || up.includes('DUTRA')) return 'Imperatriz'
  }

  // 2. No/unrecognized base column — infer from city in Unidade
  if (rawUnidade) {
    const inferred = inferBaseFromCity(rawUnidade)
    if (inferred) return inferred
  }

  // 3. Truly unknown
  return 'Não Identificado'
}

// ─── Extract agency + full unidade label from "0764 - BACABAL, MA" ───────────
function extractAgency(unidade) {
  if (!unidade) return { agencia: 'Sem Agência', unidadeLabel: '—' }
  const s = String(unidade).trim()
  // "0764 - BACABAL, MA" → code="0764", city="BACABAL", state="MA"
  const match = s.match(/^(\d+)\s*-\s*(.+?)(?:,\s*([A-Z]{2}))?$/)
  if (match) {
    const [, code, city, state] = match
    const agencia = city.trim()
    const unidadeLabel = state
      ? `${code} - ${city.trim()}, ${state}`.trim()
      : `${code} - ${city.trim()}`.trim()
    return { agencia, unidadeLabel }
  }
  return { agencia: s, unidadeLabel: s }
}

// ─── FIX 2 ─ Resolve status, handling dirty concatenated values ───────────────
// e.g. "AbertoOrç. Rejeitado" → picks Orç. Rejeitado (highest priority / index 0)
function resolveStatus(val) {
  const raw = String(val ?? '').trim()
  const lower = raw.toLowerCase()
  const normed = normalize(raw)

  // Try exact key match first (most common case)
  for (const { keys, info } of STATUS_PRIORITY) {
    for (const key of keys) {
      if (lower === key || normed === normalize(key)) return info
    }
  }

  // Try to find ALL known statuses present in the concatenated string,
  // then return the one with LOWEST index (most relevant / final state)
  const found = []
  for (let i = 0; i < STATUS_PRIORITY.length; i++) {
    const { keys, info } = STATUS_PRIORITY[i]
    for (const key of keys) {
      if (lower.includes(key) || normed.includes(normalize(key))) {
        found.push({ priority: i, info })
        break
      }
    }
  }
  if (found.length > 0) {
    found.sort((a, b) => a.priority - b.priority)
    return found[0].info
  }

  // Loose keyword fallback
  if (normed.includes('rejeit')) return { class: 'rejeitado', label: 'Orç. Rejeitado' }
  if (normed.includes('orc') || normed.includes('orç')) return { class: 'orcamento', label: 'Orçamento Enviado' }
  if (normed.includes('conc') || normed.includes('fecha') || normed.includes('finaliz'))
    return { class: 'concluido', label: 'Concluído' }
  if (normed.includes('atend') || normed.includes('anda')) return { class: 'atendimento', label: 'Em Atendimento' }
  if (normed.includes('aberto') || normed.includes('aber')) return { class: 'aberto', label: 'Aberto' }

  return { class: 'aberto', label: raw || 'Aberto' }
}

// ─── Column detection ─────────────────────────────────────────────────────────
const COLUMN_ALIASES = {
  numero: ['#', 'numero', 'nº', 'n°', 'num', 'id', 'ticket'],
  contrato: ['contrato'],
  item: ['item', 'tipo', 'tipo/item', 'tipo item'],
  descricao: ['chamado', 'descricao', 'descrição', 'descr', 'assunto'],
  status: ['status', 'situacao', 'situação', 'estado'],
  unidade: ['unidade/agência', 'unidade/agencia', 'unidade', 'agencia', 'local'],
  base: ['base', 'base (area)', 'base (área)', 'area', 'área', 'regiao'],
  data: ['dt. abertura', 'dt abertura', 'data de abertura', 'data abertura', 'abertura', 'data'],
  prazo: ['prazo'],
  valor: ['valor'],
}

function detectColumn(headers, aliases) {
  // Pass 1: exact raw (case-insensitive) — critical for '#' and accented headers
  for (const alias of aliases) {
    const found = headers.find((h) => h.trim().toLowerCase() === alias.toLowerCase())
    if (found) return found
  }
  // Pass 2: exact normalized
  for (const alias of aliases) {
    const normAlias = normalize(alias)
    if (!normAlias) continue
    const found = headers.find((h) => normalize(h) === normAlias)
    if (found) return found
  }
  // Pass 3: partial normalized
  for (const alias of aliases) {
    const normAlias = normalize(alias)
    if (!normAlias || normAlias.length < 3) continue
    const found = headers.find(
      (h) => normalize(h).includes(normAlias) || normAlias.includes(normalize(h))
    )
    if (found) return found
  }
  return null
}

function buildColumnMap(headers) {
  const map = {}
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    const col = detectColumn(headers, aliases)
    if (col) map[field] = col
  }
  return map
}

// ─── FIX 3 ─ Auto-detect the real header row ─────────────────────────────────
// Some sheets have title rows at the top (e.g. "Atendimento logística").
// We scan raw rows (up to row 10) to find one whose keys contain '#' or 'Chamado'.
function findRealHeaderRowIndex(allRows) {
  const HEADER_SIGNALS = ['#', 'chamado', 'status', 'contrato', 'unidade', 'prazo', 'valor']
  for (let i = 0; i < Math.min(allRows.length, 10); i++) {
    const rowKeys = Object.keys(allRows[i]).map((k) => k.trim().toLowerCase())
    const hits = HEADER_SIGNALS.filter((s) => rowKeys.some((k) => k === s || k.includes(s)))
    if (hits.length >= 2) return i   // found enough signals → this is the header row
  }
  return 0  // fallback: trust the first row
}

// ─── Main parser ──────────────────────────────────────────────────────────────
export function parseExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true })
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]

        // Read raw with header=1 (returns arrays) first to detect header row position
        const rawArrays = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })

        // Find the row index that looks like a real header
        const headerSignals = ['#', 'chamado', 'status', 'contrato', 'unidade', 'prazo', 'valor']
        let headerRowIdx = 0
        for (let i = 0; i < Math.min(rawArrays.length, 10); i++) {
          const rowVals = rawArrays[i].map((v) => String(v ?? '').trim().toLowerCase())
          const hits = headerSignals.filter((s) => rowVals.some((v) => v === s || v.includes(s)))
          if (hits.length >= 2) { headerRowIdx = i; break }
        }

        // Re-parse from the detected header row
        const raw = XLSX.utils.sheet_to_json(sheet, {
          defval: '',
          raw: false,
          range: headerRowIdx,   // start from real header row
        })

        if (!raw.length) {
          reject(new Error('Planilha vazia ou sem dados detectáveis.'))
          return
        }

        const headers = Object.keys(raw[0])
        const columnMap = buildColumnMap(headers)
        const chamados = []

        for (let idx = 0; idx < raw.length; idx++) {
          const row = raw[idx]

          // Skip extra embedded header rows (e.g. repeated column title rows)
          const rawNumero = columnMap.numero ? String(row[columnMap.numero] ?? '').trim() : ''
          if (rawNumero && rawNumero === '#') continue
          if (rawNumero && isNaN(Number(rawNumero)) && normalize(rawNumero).includes('chamado')) continue

          // Skip completely empty rows
          const rowValues = Object.values(row).map((v) => String(v ?? '').trim()).filter(Boolean)
          if (!rowValues.length) continue

          const rawBase = columnMap.base ? String(row[columnMap.base] ?? '').trim() : ''
          const rawUnidade = columnMap.unidade ? String(row[columnMap.unidade] ?? '').trim() : ''
          const rawStatus = columnMap.status ? String(row[columnMap.status] ?? '').trim() : ''
          const rawValor = columnMap.valor ? row[columnMap.valor] : ''
          const rawData = columnMap.data ? row[columnMap.data] : ''
          const rawPrazo = columnMap.prazo ? row[columnMap.prazo] : ''
          const rawDesc = columnMap.descricao ? row[columnMap.descricao] : ''

          // FIX 1: base inference from city when no base column
          const base = resolveBase(rawBase, rawUnidade)

          // Agency + unidade label
          const { agencia, unidadeLabel } = extractAgency(rawUnidade)

          // FIX 2: clean / split concatenated status
          const status = resolveStatus(rawStatus)

          const valor = parseCurrency(rawValor)
          const dataAbertura = parseDate(rawData)
          const prazoDate = parseDate(rawPrazo)
          const descricao = stripHtml(rawDesc)

          // Overdue check
          const now = new Date()
          const vencido = prazoDate && status.class !== 'concluido' && prazoDate < now
          
          let vencidoTipo = null
          let diasVencido = 0
          if (vencido) {
            const nowTime = new Date().setHours(0,0,0,0)
            const prazoTime = new Date(prazoDate).setHours(0,0,0,0)
            diasVencido = Math.floor((nowTime - prazoTime) / (1000 * 60 * 60 * 24))
            
            if (diasVencido >= 20) vencidoTipo = 'antigo'
            else if (diasVencido >= 15) vencidoTipo = 'risco'
            else vencidoTipo = 'recente'
          }

          chamados.push({
            _id: idx,
            _numero: rawNumero || `#${idx + 1}`,
            _contrato: columnMap.contrato ? String(row[columnMap.contrato] ?? '—').trim() : '—',
            _item: columnMap.item ? String(row[columnMap.item] ?? '—').trim() : '—',
            _descricao: descricao || '—',
            _status: rawStatus || 'Aberto',
            _statusClass: status.class,
            _statusLabel: status.label,
            _unidade: unidadeLabel,       // e.g. "1521 - PRACA DEODORO, MA"
            _agencia: agencia,            // e.g. "PRACA DEODORO"
            _base: base,
            _area: base,               // compat alias
            _data: dataAbertura,
            _dataStr: formatDate(dataAbertura),
            _prazo: prazoDate,
            _prazoStr: formatDate(prazoDate),
            _valor: valor,
            _valorStr: formatCurrency(valor),
            _vencido: !!vencido,
            _vencidoTipo: vencidoTipo,
            _diasVencido: diasVencido,
            _raw: row,
          })
        }

        if (!chamados.length) {
          reject(new Error('Nenhum chamado válido encontrado na planilha.'))
          return
        }

        resolve({ chamados, columnMap, headers })
      } catch (err) {
        reject(new Error('Erro ao processar o arquivo: ' + err.message))
      }
    }

    reader.onerror = () => reject(new Error('Falha na leitura do arquivo.'))
    reader.readAsArrayBuffer(file)
  })
}

// ─── Parse para Base de Finalizados ───────────────────────────────────────────
export function parseFinalizadosExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true })
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]

        // Identifica linha de cabeçalho
        const rawArrays = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
        const headerSignals = ['#', 'status', 'contrato', 'unidade', 'dt. execução', 'base']
        let headerRowIdx = 0
        for (let i = 0; i < Math.min(rawArrays.length, 10); i++) {
          const rowVals = rawArrays[i].map((v) => String(v ?? '').trim().toLowerCase())
          const hits = headerSignals.filter((s) => rowVals.some((v) => v === s || v.includes(s)))
          if (hits.length >= 2) { headerRowIdx = i; break }
        }

        const raw = XLSX.utils.sheet_to_json(sheet, {
          defval: '',
          raw: false,
          range: headerRowIdx,
        })

        if (!raw.length) {
          reject(new Error('Planilha de finalizados vazia.'))
          return
        }

        const headers = Object.keys(raw[0]).map(h => h.trim().toLowerCase())
        // Encontrar a coluna correta de Dt. Execução
        const execucaoKey = Object.keys(raw[0]).find(k => k.trim().toLowerCase().includes('execuç')) || 'Dt. Execução'

        const finalizados = []

        for (let idx = 0; idx < raw.length; idx++) {
          const row = raw[idx]
          
          const rawNumero = row['#'] ? String(row['#']).trim() : ''
          if (rawNumero === '#') continue
          
          const rawValues = Object.values(row).map((v) => String(v ?? '').trim()).filter(Boolean)
          if (!rawValues.length) continue

          const rawDataExecucao = row[execucaoKey]
          const dataExecucao = parseDate(rawDataExecucao)
          
          if (dataExecucao) {
            finalizados.push({
              _id: idx,
              _numero: rawNumero || `#${idx + 1}`,
              dtExecucao: dataExecucao
            })
          }
        }

        if (!finalizados.length) {
          reject(new Error('Nenhum dado com Data de Execução encontrado.'))
          return
        }

        resolve(finalizados)
      } catch (err) {
        reject(new Error('Erro ao processar o arquivo de finalizados: ' + err.message))
      }
    }

    reader.onerror = () => reject(new Error('Falha na leitura do arquivo de finalizados.'))
    reader.readAsArrayBuffer(file)
  })
}
