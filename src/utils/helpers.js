export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', locale: 'en-US' },
  NGN: { code: 'NGN', symbol: '₦', label: 'NGN (₦)', locale: 'en-NG' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', locale: 'en-GB' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', locale: 'en-IE' },
}

export function getCurrencySymbol(currencyCode = 'USD') {
  return CURRENCIES[currencyCode]?.symbol || '$'
}

// Currency formatter supporting USD, NGN, GBP, EUR
export function formatCurrency(amount, currencyCode = 'USD', options = {}) {
  const numeric = Number(amount || 0)
  const meta = CURRENCIES[currencyCode] || CURRENCIES.USD
  const { decimals = 2, compact = false } = options

  if (compact) {
    const abs = Math.abs(numeric)
    const sign = numeric < 0 ? '-' : ''
    if (abs >= 1_000_000) return `${sign}${meta.symbol}${(abs / 1_000_000).toFixed(1)}M`
    if (abs >= 1_000) return `${sign}${meta.symbol}${(abs / 1_000).toFixed(1)}k`
    return `${sign}${meta.symbol}${abs.toLocaleString(meta.locale, { maximumFractionDigits: 0 })}`
  }

  return (
    (numeric < 0 ? '-' : '') +
    meta.symbol +
    Math.abs(numeric).toLocaleString(meta.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  )
}

// Safe date formatter
export function formatDate(dateString) {
  if (!dateString) return '—'
  // Parse YYYY-MM-DD as local date to avoid timezone shift
  const parts = String(dateString).split('-')
  const date =
    parts.length === 3
      ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      : new Date(dateString)

  if (Number.isNaN(date.getTime())) return String(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function getTodayISO() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getInitials(nameOrEmail = 'User') {
  const cleaned = String(nameOrEmail).trim()
  if (!cleaned) return 'U'
  const base = cleaned.includes('@') ? cleaned.split('@')[0] : cleaned
  const words = base.split(/[\s._-]+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }
  return base.slice(0, 2).toUpperCase()
}

export function exportToCSV(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '')
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
  }
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
