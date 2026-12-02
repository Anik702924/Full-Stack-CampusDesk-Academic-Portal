function cellValue(value) {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map(cellValue).join(', ')
  if (typeof value === 'object') {
    return value.name || value.code || value.email || value._id || JSON.stringify(value)
  }
  return String(value)
}

function exportableKeys(rows) {
  return [...new Set(rows.flatMap((row) => Object.keys(row || {})))]
    .filter((key) => !['_id', '__v', 'passwordHash', 'user', 'updatedAt'].includes(key))
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function exportCsv(rows, filename) {
  if (!rows.length) return
  const keys = exportableKeys(rows)
  const escape = (value) => {
    let text = cellValue(value)
    if (/^[=+\-@]/.test(text)) text = `'${text}`
    return `"${text.replaceAll('"', '""')}"`
  }
  const csv = [
    keys.map(escape).join(','),
    ...rows.map((row) => keys.map((key) => escape(row[key])).join(',')),
  ].join('\r\n')
  downloadBlob(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }), `${filename}.csv`)
}

export async function exportPdf(rows, filename, title) {
  if (!rows.length) return
  const { default: jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'landscape' })
  const keys = exportableKeys(rows)
  const left = 14
  let y = 18
  pdf.setFontSize(16)
  pdf.text(title, left, y)
  y += 10
  pdf.setFontSize(8)
  pdf.setTextColor(65, 75, 95)

  for (const row of rows) {
    const line = keys.map((key) => `${key}: ${cellValue(row[key])}`).join('  |  ')
    const lines = pdf.splitTextToSize(line, 265)
    if (y + lines.length * 4 > 195) {
      pdf.addPage()
      y = 15
    }
    pdf.text(lines, left, y)
    y += lines.length * 4 + 3
  }

  pdf.save(`${filename}.pdf`)
}
