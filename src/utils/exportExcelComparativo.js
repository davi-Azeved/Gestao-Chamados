import * as XLSX from 'xlsx'

export function exportExcelComparativo({ fileA, fileB, filtroBase = 'Todas as Bases' }) {
  const wb = XLSX.utils.book_new()

  const processFile = (file, sheetName) => {
    const list = filtroBase === 'Todas as Bases' 
      ? file.chamados 
      : file.chamados.filter(c => (c._area || c._base) === filtroBase)

    const data = list.map(c => ({
      'Nº Chamado': c._numero || '',
      'Contrato': c._contrato || '',
      'Item/Tipo': c._item || '',
      'Descrição': c._descricao || '',
      'Status': c._status || '',
      'Unidade': c._unidade || c._agencia || '',
      'Base': c._area || '',
      'Agência': c._agencia || '',
      'Dt. Abertura': c._dataStr || '',
      'Prazo': c._prazoStr || '',
      'Valor': c._valor || 0
    }))

    const ws = XLSX.utils.json_to_sheet(data)
    ws['!cols'] = [
      { wch: 15 }, { wch: 15 }, { wch: 25 }, { wch: 50 }, { wch: 18 },
      { wch: 22 }, { wch: 18 }, { wch: 30 }, { wch: 14 }, { wch: 14 }, { wch: 14 }
    ]

    const headerStyle = {
      font: { bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: "1A3A5C" } }
    }
    
    const range = XLSX.utils.decode_range(ws['!ref'] || "A1")
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_cell({ r: 0, c: C })
      if (ws[address]) ws[address].s = headerStyle
    }

    XLSX.utils.book_append_sheet(wb, ws, sheetName)
  }

  processFile(fileA, 'Planilha A')
  processFile(fileB, 'Planilha B')

  const baseLabel = filtroBase === 'Todas as Bases' ? '' : `_${filtroBase.replace(/ /g, '_').normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`
  const dateTag = new Date().toISOString().slice(0, 10)
  const finalFileName = `Chamados_Comparativo${baseLabel}_${dateTag}.xlsx`
  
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
