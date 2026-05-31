export const buildKnownSuspects = (reports) => {
  if (!Array.isArray(reports)) return []

  const map = new Map()
  reports.forEach((report) => {
    const name = String(report?.suspect_name || '').trim()
    if (!name) return

    const citizen = String(report?.suspect_citizen_id || '').trim().toLowerCase()
    const key = `${name.toLowerCase()}::${citizen || 'unknown'}`
    const existing = map.get(key)
    const existingTs = existing ? new Date(existing.arrest_date || existing.created_at || 0).getTime() : -Infinity
    const currentTs = new Date(report.arrest_date || report.created_at || 0).getTime()

    if (!existing || currentTs >= existingTs) {
      map.set(key, report)
    }
  })

  return Array.from(map.values())
}

export const filterKnownSuspectMatches = (knownSuspects, name, limit = 6) => {
  const query = String(name || '').trim().toLowerCase()
  if (query.length < 2) return []

  return knownSuspects
    .filter((suspect) => String(suspect.suspect_name || '').toLowerCase().includes(query))
    .slice(0, limit)
}
