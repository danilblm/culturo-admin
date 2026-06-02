/**
 * Convert an array of objects to a CSV string and trigger download.
 *
 * @param filename Name of the file (without extension)
 * @param rows Array of objects (keys = column names)
 * @param columns Optional explicit column ordering / labels
 */
export function exportToCSV<T extends Record<string, unknown>>(
  filename: string,
  rows: T[],
  columns?: { key: keyof T; label: string }[],
): void {
  if (!rows.length) return

  const cols = columns ?? (Object.keys(rows[0]) as (keyof T)[]).map(k => ({ key: k, label: String(k) }))

  const escape = (v: unknown): string => {
    if (v === null || v === undefined) return ''
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v)
    // Quote if contains comma, quote, or newline
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  const header = cols.map(c => escape(c.label)).join(',')
  const body = rows
    .map(row => cols.map(c => escape(row[c.key])).join(','))
    .join('\n')

  // Lead with a UTF-8 BOM so Excel detects the encoding correctly
  const csv = '\uFEFF' + header + '\n' + body
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Parse a CSV file content into an array of records.
 * Simple parser — handles quoted fields and escaped quotes.
 */
export function parseCSV(text: string): Record<string, string>[] {
  // Strip a leading UTF-8 BOM if present
  const clean = text.replace(/^\uFEFF/, '').trim()
  if (!clean) return []

  const lines: string[][] = []
  let current: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (inQuotes) {
      if (c === '"' && clean[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') inQuotes = false
      else field += c
    } else {
      if (c === '"') inQuotes = true
      else if (c === ',') { current.push(field); field = '' }
      else if (c === '\n' || c === '\r') {
        if (field.length > 0 || current.length > 0) {
          current.push(field)
          lines.push(current)
          current = []
          field = ''
        }
        if (c === '\r' && clean[i + 1] === '\n') i++
      } else field += c
    }
  }
  if (field.length > 0 || current.length > 0) {
    current.push(field)
    lines.push(current)
  }

  if (lines.length < 2) return []
  const headers = lines[0].map(h => h.trim())
  return lines.slice(1).map(row => {
    const obj: Record<string, string> = {}
    headers.forEach((h, i) => { obj[h] = (row[i] ?? '').trim() })
    return obj
  })
}
