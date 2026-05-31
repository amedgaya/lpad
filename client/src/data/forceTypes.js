export const FORCE_TYPE_OPTIONS = [
  { id: 'duty_weapon', label: 'Görev Silahı Kullanıldı' },
  { id: 'taser', label: 'Taser Kullanıldı' },
  { id: 'mm', label: '40MM Fırlatıcı Kullanıldı' },
  { id: 'ocsp', label: 'OC Sprey Kullanıldı' },
  { id: 'baton', label: 'Baton Kullanıldı' },
  { id: 'beanbag', label: 'Beanbag Kullanıldı' },
  { id: 'personal_weapons', label: 'Kişisel Silahsız Müdahale (El/Kol Darbesi)' }
]

export const parseForceTypes = (value) => {
  if (!value) return []
  if (Array.isArray(value)) return value.filter(Boolean)
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

export const getForceTypeLabels = (selectedIds = []) => {
  const set = new Set(selectedIds)
  return FORCE_TYPE_OPTIONS.filter((option) => set.has(option.id)).map((option) => option.label)
}
