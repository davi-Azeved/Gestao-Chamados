import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export async function exportToPdf({ chamados, fileName, filtroBase = 'Todas as Bases', uploadedAt, applyFilter = true }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 12
  
  // 1. Filtrar chamados
  let filteredChamados = chamados
  if (applyFilter && filtroBase !== 'Todas as Bases') {
    filteredChamados = chamados.filter(c => (c._area || c._base) === filtroBase)
  }

  // 2. Cabeçalho Padronizado
  const sysName = "NSG Engenharia"
  const now = new Date()
  const dateStr = now.toLocaleDateString('pt-BR')
  const baseStr = filtroBase !== 'Todas as Bases' ? ` | Base: ${filtroBase}` : ''
  
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(26, 58, 92)
  doc.text(sysName, pageWidth / 2, 15, { align: 'center' })
  
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 116, 139)
  doc.text(`Arquivo: ${fileName || 'Planilha'} ${baseStr}`, pageWidth / 2, 20, { align: 'center' })
  doc.text(`Gerado em: ${dateStr} - ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, pageWidth / 2, 25, { align: 'center' })
  
  // 3. Tabela de Chamados com AutoTable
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

  const rows = filteredChamados.map(c => ({
    numero: c._numero || '',
    item: c._item || '',
    status: c._status || '',
    base: c._area || '',
    agencia: c._agencia || '',
    data: c._dataStr || '',
    prazo: c._prazoStr || '',
    valor: c._valor ? c._valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'R$ 0,00'
  }))

  autoTable(doc, {
    columns,
    body: rows,
    startY: 32,
    margin: { left: margin, right: margin, bottom: 20 },
    styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { 
      fillColor: [26, 58, 92],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left'
    },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: {
      valor: { halign: 'right' },
      numero: { fontStyle: 'bold' }
    },
    didDrawPage: (data) => {
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      const pageText = `Página ${data.pageNumber}`
      doc.text(pageText, pageWidth - margin, doc.internal.pageSize.getHeight() - 10, { align: 'right' })
      doc.text(`NSG Engenharia - ${dateStr}`, margin, doc.internal.pageSize.getHeight() - 10)
    }
  })

  // 4. Download com extensão correta
  const baseLabel = filtroBase === 'Todas as Bases' ? '' : `_${filtroBase.replace(/ /g, '_').normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`
  const dateTag = now.toISOString().slice(0, 10)
  const finalFileName = `Chamados${baseLabel}_${dateTag}.pdf`
  
  const blob = doc.output('blob')
  
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.setAttribute('download', finalFileName)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(link.href)
}
