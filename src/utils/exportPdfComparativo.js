import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export async function exportPdfComparativo({ fileA, fileB, filtroBase = 'Todas as Bases' }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 12
  const now = new Date()
  const dateStr = now.toLocaleDateString('pt-BR')
  const baseStr = filtroBase !== 'Todas as Bases' ? ` | Base: ${filtroBase}` : ''

  const drawHeader = (title) => {
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(26, 58, 92)
    doc.text(title, pageWidth / 2, 15, { align: 'center' })
    
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(`Comparativo: ${fileA.fileName} vs ${fileB.fileName}${baseStr}`, pageWidth / 2, 20, { align: 'center' })
    doc.text(`Gerado em: ${dateStr}`, pageWidth / 2, 25, { align: 'center' })
  }

  const columns = [
    { header: 'Nº Chamado', dataKey: 'numero' },
    { header: 'Item/Tipo', dataKey: 'item' },
    { header: 'Status', dataKey: 'status' },
    { header: 'Base', dataKey: 'base' },
    { header: 'Agência', dataKey: 'agencia' },
    { header: 'Dt. Abertura', dataKey: 'data' },
    { header: 'Prazo', dataKey: 'prazo' },
    { header: 'Valor', dataKey: 'valor' },
  ]

  const getRows = (file) => {
    const list = filtroBase === 'Todas as Bases' 
      ? file.chamados 
      : file.chamados.filter(c => (c._area || c._base) === filtroBase)
    
    return list.map(c => ({
      numero: c._numero || '',
      item: c._item || '',
      status: c._status || '',
      base: c._area || '',
      agencia: c._agencia || '',
      data: c._dataStr || '',
      prazo: c._prazoStr || '',
      valor: c._valor ? c._valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'R$ 0,00'
    }))
  }

  // --- SEÇÃO A ---
  drawHeader('Relatório Comparativo - Planilha A')
  autoTable(doc, {
    columns,
    body: getRows(fileA),
    startY: 32,
    margin: { left: margin, right: margin, bottom: 20 },
    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { 
      fillColor: [26, 58, 92], 
      textColor: [255, 255, 255], 
      fontStyle: 'bold' 
    },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    didDrawPage: (data) => {
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text(`Página ${data.pageNumber}`, pageWidth - margin, doc.internal.pageSize.getHeight() - 10, { align: 'right' })
      doc.text(`NSG Engenharia - ${dateStr}`, margin, doc.internal.pageSize.getHeight() - 10)
    }
  })

  // --- SEÇÃO B ---
  doc.addPage()
  drawHeader('Relatório Comparativo - Planilha B')
  autoTable(doc, {
    columns,
    body: getRows(fileB),
    startY: 32,
    margin: { left: margin, right: margin, bottom: 20 },
    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { 
      fillColor: [26, 58, 92], 
      textColor: [255, 255, 255], 
      fontStyle: 'bold' 
    },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    didDrawPage: (data) => {
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text(`Página ${data.pageNumber}`, pageWidth - margin, doc.internal.pageSize.getHeight() - 10, { align: 'right' })
      doc.text(`NSG Engenharia - ${dateStr}`, margin, doc.internal.pageSize.getHeight() - 10)
    }
  })

  // Download com extensão correta
  const baseLabel = filtroBase === 'Todas as Bases' ? '' : `_${filtroBase.replace(/ /g, '_').normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`
  const dateTag = now.toISOString().slice(0, 10)
  const finalFileName = `Chamados_Comparativo${baseLabel}_${dateTag}.pdf`
  
  const blob = doc.output('blob')
  
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.setAttribute('download', finalFileName)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(link.href)
}
