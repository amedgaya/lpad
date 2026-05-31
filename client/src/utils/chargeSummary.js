const toNumber = (value, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export const buildPenalCodeMap = (penalCodes = []) => {
  const map = new Map()
  penalCodes.forEach((entry) => {
    const code = String(entry?.code || '').trim().toUpperCase()
    if (code) map.set(code, entry)
  })
  return map
}

export const enrichCharge = (charge, penalCodeMap = new Map()) => {
  const code = String(charge?.code || '').trim().toUpperCase()
  const catalog = code ? penalCodeMap.get(code) : null

  const severity = toNumber(charge?.severity ?? catalog?.severity, 3)
  const fineMin = toNumber(charge?.fine_min ?? catalog?.fine_min, 0)
  const fineMax = toNumber(charge?.fine_max ?? catalog?.fine_max, fineMin)
  const jailMin = toNumber(charge?.jail_months_min ?? catalog?.jail_months_min, 0)
  const jailMax = toNumber(charge?.jail_months_max ?? catalog?.jail_months_max, jailMin)

  return {
    code: code || charge?.code || '',
    title: charge?.title || catalog?.title || '',
    notes: charge?.notes || catalog?.notes || '',
    severity,
    fine_min: Math.min(fineMin, fineMax),
    fine_max: Math.max(fineMin, fineMax),
    jail_months_min: Math.min(jailMin, jailMax),
    jail_months_max: Math.max(jailMin, jailMax)
  }
}

export const calculateChargeSummary = (charges = [], penalCodes = []) => {
  const penalCodeMap = buildPenalCodeMap(penalCodes)
  const rows = (Array.isArray(charges) ? charges : []).map((charge) => enrichCharge(charge, penalCodeMap))

  const summary = rows.reduce(
    (acc, row) => {
      acc.severityMax = Math.max(acc.severityMax, row.severity)
      acc.fineMin += row.fine_min
      acc.fineMax += row.fine_max
      acc.jailMin += row.jail_months_min
      acc.jailMax += row.jail_months_max
      return acc
    },
    { severityMax: 0, fineMin: 0, fineMax: 0, jailMin: 0, jailMax: 0 }
  )

  if (rows.length === 0) {
    summary.severityMax = 1
  }

  return { rows, summary }
}

export const formatMoneyRange = (min, max) => {
  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  const low = formatter.format(min || 0)
  const high = formatter.format(max || 0)
  if (min === max) return low
  return `${low} - ${high}`
}

export const formatJailRange = (min, max) => {
  const low = Math.round(min || 0)
  const high = Math.round(max || 0)
  if (low === 0 && high === 0) return '0 ay'
  if (low === high) return `${low} ay`
  return `${low} - ${high} ay`
}

export const formatSeverity = (severity) => `HS ${Math.max(1, Math.round(severity || 1))}`
