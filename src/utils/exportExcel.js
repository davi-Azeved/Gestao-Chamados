import * as XLSX from 'xlsx'

export function exportToExcel(chamados, stats, fileName, filtroBase = 'Todas as Bases', applyFilter = true) {
  const wb = XLSX.utils.book_new()

  // 1. Filtrar chamados se houver filtro de base ativo e applyFilter for true
  let filteredChamados = chamados
  if (applyFilter && filtroBase !== 'Todas as Bases') {
    filteredChamados = chamados.filter(c => (c._area || c._base) === filtroBase)
  }

  // 2. Preparar dados brutos
  const data = filteredChamados.map(c => ({
    'Nº Chamado': c._numero || '',
    'Contrato': c._contrato || '',
    'Item/Tipo': c._item || '',
    'Descrição': c._descricao || '',
    'Status': c._status || '',
    'Unidade': c._unidade || c._agencia || '',
    'Base': c._area || c._base || '',
    'Agência': c._agencia || '',
    'Dt. Abertura': c._dataStr || '',
    'Prazo': c._prazoStr || '',
    'Valor': c._valor || 0
  }))

  const ws = XLSX.utils.json_to_sheet(data)

  // 3. Estilização Básica (Cabeçalho e Colunas)
  const cols = [
    { wch: 15 }, // Nº Chamado
    { wch: 15 }, // Contrato
    { wch: 25 }, // Item/Tipo
    { wch: 50 }, // Descrição
    { wch: 20 }, // Status
    { wch: 25 }, // Unidade
    { wch: 20 }, // Base
    { wch: 30 }, // Agência
    { wch: 15 }, // Dt. Abertura
    { wch: 15 }, // Prazo
    { wch: 15 }  // Valor
  ]
  ws['!cols'] = cols

  const headerStyle = {
    font: { bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "1A3A5C" } }
  }
  
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
  if (ws['!ref']) {
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_cell({ r: 0, c: C })
      if (!ws[address]) continue
      ws[address].s = headerStyle
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, 'Chamados')

  // 4. Nome do Arquivo Dinâmico
  const baseLabel = filtroBase === 'Todas as Bases' ? '' : `_${filtroBase.replace(/ /g, '_').normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`
  const dateTag = new Date().toISOString().slice(0, 10)
  const finalFileName = `Chamados${baseLabel}_${dateTag}.xlsx`

  // 5. Download com extensão correta
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.setAttribute('download', finalFileName)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(link.href)
}
