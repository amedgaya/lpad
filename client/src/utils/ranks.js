export const RANKS = {
  CADET: { id: 'cadet', name: 'Officer I', level: 1 },
  OFFICER_I: { id: 'officer_i', name: 'Officer II', level: 2 },
  OFFICER: { id: 'officer', name: 'Officer III', level: 3 },
  SENIOR_OFFICER: { id: 'senior_officer', name: 'Senior Lead Officer', level: 4 },
  CORPORAL: { id: 'corporal', name: 'Corporal', level: 5 },
  SERGEANT: { id: 'sergeant', name: 'Sergeant', level: 6 },
  LIEUTENANT: { id: 'lieutenant', name: 'Lieutenant', level: 7 },
  CAPTAIN: { id: 'captain', name: 'Captain', level: 8 },
  COMMANDER: { id: 'commander', name: 'Commander', level: 9 },
  DEPUTY_CHIEF: { id: 'deputy_chief', name: 'Deputy Chief', level: 10 },
  Developer: { id: 'developer', name: 'Developer', level: 11 }
}

export const RANK_LIST = Object.values(RANKS).sort((a, b) => a.level - b.level)

export function getUserRank() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    return user?.rank || 'officer'
  } catch {
    return 'officer'
  }
}

export function getUserRankLevel() {
  const rankId = getUserRank()
  const rank = Object.values(RANKS).find(r => r.id === rankId)
  return rank?.level || 2
}

export function getRankName(rankId) {
  const rank = Object.values(RANKS).find(r => r.id === rankId)
  return rank?.name || 'Bilinmeyen'
}

export const PERMISSIONS = {
  VIEW_PERSONNEL: 'view_personnel',
  MANAGE_PERSONNEL: 'manage_personnel',
  
  VIEW_APPLICATIONS: 'view_applications',
  MANAGE_APPLICATIONS: 'manage_applications',
  
  CREATE_ARREST_REPORTS: 'create_arrest_reports',
  VIEW_ARREST_REPORTS: 'view_arrest_reports',
  EDIT_OWN_ARREST_REPORTS: 'edit_own_arrest_reports',
  EDIT_ALL_ARREST_REPORTS: 'edit_all_arrest_reports',
  DELETE_ARREST_REPORTS: 'delete_arrest_reports',
  APPROVE_ARREST_REPORTS: 'approve_arrest_reports',
  
  CREATE_INCIDENT_REPORTS: 'create_incident_reports',
  VIEW_INCIDENT_REPORTS: 'view_incident_reports',
  EDIT_OWN_INCIDENT_REPORTS: 'edit_own_incident_reports',
  EDIT_ALL_INCIDENT_REPORTS: 'edit_all_incident_reports',
  DELETE_INCIDENT_REPORTS: 'delete_incident_reports',
  APPROVE_INCIDENT_REPORTS: 'approve_incident_reports',

  CREATE_STATEMENT_REPORTS: 'create_statement_reports',
  VIEW_STATEMENT_REPORTS: 'view_statement_reports',
  EDIT_OWN_STATEMENT_REPORTS: 'edit_own_statement_reports',
  EDIT_ALL_STATEMENT_REPORTS: 'edit_all_statement_reports',
  DELETE_STATEMENT_REPORTS: 'delete_statement_reports',
  APPROVE_STATEMENT_REPORTS: 'approve_statement_reports',

  CREATE_FORCE_REPORTS: 'create_force_reports',
  VIEW_FORCE_REPORTS: 'view_force_reports',
  EDIT_OWN_FORCE_REPORTS: 'edit_own_force_reports',
  EDIT_ALL_FORCE_REPORTS: 'edit_all_force_reports',
  DELETE_FORCE_REPORTS: 'delete_force_reports',
  APPROVE_FORCE_REPORTS: 'approve_force_reports',
  
  CREATE_TRAFFIC_REPORTS: 'create_traffic_reports',
  VIEW_TRAFFIC_REPORTS: 'view_traffic_reports',
  EDIT_OWN_TRAFFIC_REPORTS: 'edit_own_traffic_reports',
  EDIT_ALL_TRAFFIC_REPORTS: 'edit_all_traffic_reports',
  DELETE_TRAFFIC_REPORTS: 'delete_traffic_reports',
  APPROVE_TRAFFIC_REPORTS: 'approve_traffic_reports',
  
  MANAGE_SETTINGS: 'manage_settings',
  MANAGE_RANKS: 'manage_ranks',
  MANAGE_PENAL_CODES: 'manage_penal_codes',
  VIEW_LOOKUP: 'view_lookup',
  VIEW_DETAINEE_PROFILES: 'view_detainee_profiles',

  VIEW_FTP_PROGRAM: 'view_ftp_program',
  CREATE_FTP_REPORTS: 'create_ftp_reports',
  VIEW_ALL_FTP_REPORTS: 'view_all_ftp_reports',
  MANAGE_FTP_PERSONNEL: 'manage_ftp_personnel',
  APPROVE_FTP_REPORTS: 'approve_ftp_reports'
}

export const PERMISSION_CATEGORY_ORDER = [
  'Genel',
  'Personel',
  'Başvurular',
  'Tutuklama Raporları',
  'Olay Raporları',
  'İfade Raporları',
  'Güç Kullanım Raporları',
  'Trafik Raporları',
  'FTP Programı',
  'Sistem'
]

export const PERMISSION_CATALOG = [
  { id: PERMISSIONS.VIEW_LOOKUP, label: 'Sorgu Merkezi Erişimi', category: 'Genel' },
  { id: PERMISSIONS.VIEW_DETAINEE_PROFILES, label: 'Tutuklu Profilleri Görüntüleme', category: 'Genel' },
  { id: PERMISSIONS.VIEW_PERSONNEL, label: 'Personel Görüntüleme', category: 'Personel' },
  { id: PERMISSIONS.MANAGE_PERSONNEL, label: 'Personel Yönetimi', category: 'Personel' },
  { id: PERMISSIONS.VIEW_APPLICATIONS, label: 'Başvuru Görüntüleme', category: 'Başvurular' },
  { id: PERMISSIONS.MANAGE_APPLICATIONS, label: 'Başvuru Yönetimi', category: 'Başvurular' },
  { id: PERMISSIONS.CREATE_ARREST_REPORTS, label: 'Tutuklama Raporu Oluşturma', category: 'Tutuklama Raporları' },
  { id: PERMISSIONS.VIEW_ARREST_REPORTS, label: 'Tutuklama Raporu Görüntüleme', category: 'Tutuklama Raporları' },
  { id: PERMISSIONS.EDIT_OWN_ARREST_REPORTS, label: 'Kendi Tutuklama Raporunu Düzenleme', category: 'Tutuklama Raporları' },
  { id: PERMISSIONS.EDIT_ALL_ARREST_REPORTS, label: 'Tüm Tutuklama Raporlarını Düzenleme', category: 'Tutuklama Raporları' },
  { id: PERMISSIONS.DELETE_ARREST_REPORTS, label: 'Tutuklama Raporu Silme', category: 'Tutuklama Raporları' },
  { id: PERMISSIONS.APPROVE_ARREST_REPORTS, label: 'Tutuklama Raporu Onaylama', category: 'Tutuklama Raporları' },
  { id: PERMISSIONS.CREATE_INCIDENT_REPORTS, label: 'Olay Raporu Oluşturma', category: 'Olay Raporları' },
  { id: PERMISSIONS.VIEW_INCIDENT_REPORTS, label: 'Olay Raporu Görüntüleme', category: 'Olay Raporları' },
  { id: PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS, label: 'Kendi Olay Raporunu Düzenleme', category: 'Olay Raporları' },
  { id: PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS, label: 'Tüm Olay Raporlarını Düzenleme', category: 'Olay Raporları' },
  { id: PERMISSIONS.DELETE_INCIDENT_REPORTS, label: 'Olay Raporu Silme', category: 'Olay Raporları' },
  { id: PERMISSIONS.APPROVE_INCIDENT_REPORTS, label: 'Olay Raporu Onaylama', category: 'Olay Raporları' },
  { id: PERMISSIONS.CREATE_STATEMENT_REPORTS, label: 'İfade Raporu Oluşturma', category: 'İfade Raporları' },
  { id: PERMISSIONS.VIEW_STATEMENT_REPORTS, label: 'İfade Raporu Görüntüleme', category: 'İfade Raporları' },
  { id: PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS, label: 'Kendi İfade Raporunu Düzenleme', category: 'İfade Raporları' },
  { id: PERMISSIONS.EDIT_ALL_STATEMENT_REPORTS, label: 'Tüm İfade Raporlarını Düzenleme', category: 'İfade Raporları' },
  { id: PERMISSIONS.DELETE_STATEMENT_REPORTS, label: 'İfade Raporu Silme', category: 'İfade Raporları' },
  { id: PERMISSIONS.APPROVE_STATEMENT_REPORTS, label: 'İfade Raporu Onaylama', category: 'İfade Raporları' },
  { id: PERMISSIONS.CREATE_FORCE_REPORTS, label: 'Güç Kullanım Raporu Oluşturma', category: 'Güç Kullanım Raporları' },
  { id: PERMISSIONS.VIEW_FORCE_REPORTS, label: 'Güç Kullanım Raporu Görüntüleme', category: 'Güç Kullanım Raporları' },
  { id: PERMISSIONS.EDIT_OWN_FORCE_REPORTS, label: 'Kendi Güç Kullanım Raporunu Düzenleme', category: 'Güç Kullanım Raporları' },
  { id: PERMISSIONS.EDIT_ALL_FORCE_REPORTS, label: 'Tüm Güç Kullanım Raporlarını Düzenleme', category: 'Güç Kullanım Raporları' },
  { id: PERMISSIONS.DELETE_FORCE_REPORTS, label: 'Güç Kullanım Raporu Silme', category: 'Güç Kullanım Raporları' },
  { id: PERMISSIONS.APPROVE_FORCE_REPORTS, label: 'Güç Kullanım Raporu Onaylama', category: 'Güç Kullanım Raporları' },
  { id: PERMISSIONS.CREATE_TRAFFIC_REPORTS, label: 'Trafik Raporu Oluşturma', category: 'Trafik Raporları' },
  { id: PERMISSIONS.VIEW_TRAFFIC_REPORTS, label: 'Trafik Raporu Görüntüleme', category: 'Trafik Raporları' },
  { id: PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS, label: 'Kendi Trafik Raporunu Düzenleme', category: 'Trafik Raporları' },
  { id: PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS, label: 'Tüm Trafik Raporlarını Düzenleme', category: 'Trafik Raporları' },
  { id: PERMISSIONS.DELETE_TRAFFIC_REPORTS, label: 'Trafik Raporu Silme', category: 'Trafik Raporları' },
  { id: PERMISSIONS.APPROVE_TRAFFIC_REPORTS, label: 'Trafik Raporu Onaylama', category: 'Trafik Raporları' },
  { id: PERMISSIONS.VIEW_FTP_PROGRAM, label: 'FTP Programı Görüntüleme', category: 'FTP Programı' },
  { id: PERMISSIONS.CREATE_FTP_REPORTS, label: 'FTP Raporu Yazma (FTO)', category: 'FTP Programı' },
  { id: PERMISSIONS.VIEW_ALL_FTP_REPORTS, label: 'Tüm FTP Raporlarını Görüntüleme', category: 'FTP Programı' },
  { id: PERMISSIONS.MANAGE_FTP_PERSONNEL, label: 'FTP Personel Atama (FTO/FTS)', category: 'FTP Programı' },
  { id: PERMISSIONS.APPROVE_FTP_REPORTS, label: 'FTP Raporu Onaylama', category: 'FTP Programı' },
  { id: PERMISSIONS.MANAGE_SETTINGS, label: 'Sistem Ayarları Yönetimi', category: 'Sistem' },
  { id: PERMISSIONS.MANAGE_RANKS, label: 'Rütbe ve Yetki Yönetimi', category: 'Sistem' },
  { id: PERMISSIONS.MANAGE_PENAL_CODES, label: 'Ceza Kanunu Yönetimi', category: 'Sistem' }
]

export const FTP_TRAINEE_RANK_IDS = new Set(['officer_i'])
export const FTP_FTO_MIN_LEVEL = 3

export function getRankLevel(rankId) {
  const rank = Object.values(RANKS).find((entry) => entry.id === rankId)
  return rank?.level || 2
}

export function isFtpTraineeRank(rankId) {
  if (!rankId) return false
  if (FTP_TRAINEE_RANK_IDS.has(rankId)) return true
  const label = getRankName(rankId).toLowerCase()
  return label === 'officer i' || label.includes('officer 1')
}

export function isFtoEligibleRank(rankId) {
  if (!rankId) return false
  return getRankLevel(rankId) >= FTP_FTO_MIN_LEVEL
}

export function isFtpTraineePerson(person) {
  return person?.status === 'active' && isFtpTraineeRank(person?.rank)
}

const RANK_PERMISSIONS = {
  [RANKS.CADET.id]: [
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_STATEMENT_REPORTS,
    PERMISSIONS.VIEW_FORCE_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_LOOKUP
  ],
  
  [RANKS.OFFICER_I.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM
  ],

  [RANKS.OFFICER.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.VIEW_LOOKUP,
    PERMISSIONS.VIEW_DETAINEE_PROFILES,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.CREATE_STATEMENT_REPORTS,
    PERMISSIONS.VIEW_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS,
    PERMISSIONS.CREATE_FORCE_REPORTS,
    PERMISSIONS.VIEW_FORCE_REPORTS,
    PERMISSIONS.EDIT_OWN_FORCE_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS
  ],
  
  [RANKS.SENIOR_OFFICER.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS
  ],
  
  [RANKS.CORPORAL.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS
  ],
  
  [RANKS.SERGEANT.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    PERMISSIONS.APPROVE_STATEMENT_REPORTS,
    PERMISSIONS.APPROVE_FORCE_REPORTS,
    PERMISSIONS.APPROVE_FTP_REPORTS,
    PERMISSIONS.CREATE_STATEMENT_REPORTS,
    PERMISSIONS.VIEW_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_ALL_STATEMENT_REPORTS,
    PERMISSIONS.CREATE_FORCE_REPORTS,
    PERMISSIONS.VIEW_FORCE_REPORTS,
    PERMISSIONS.EDIT_OWN_FORCE_REPORTS,
    PERMISSIONS.EDIT_ALL_FORCE_REPORTS
  ],
  
  [RANKS.LIEUTENANT.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    PERMISSIONS.DELETE_ARREST_REPORTS,
    PERMISSIONS.APPROVE_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    PERMISSIONS.DELETE_INCIDENT_REPORTS,
    PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    PERMISSIONS.CREATE_STATEMENT_REPORTS,
    PERMISSIONS.VIEW_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_ALL_STATEMENT_REPORTS,
    PERMISSIONS.DELETE_STATEMENT_REPORTS,
    PERMISSIONS.APPROVE_STATEMENT_REPORTS,
    PERMISSIONS.CREATE_FORCE_REPORTS,
    PERMISSIONS.VIEW_FORCE_REPORTS,
    PERMISSIONS.EDIT_OWN_FORCE_REPORTS,
    PERMISSIONS.EDIT_ALL_FORCE_REPORTS,
    PERMISSIONS.DELETE_FORCE_REPORTS,
    PERMISSIONS.APPROVE_FORCE_REPORTS,
    PERMISSIONS.APPROVE_FTP_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS
  ],
  
  [RANKS.CAPTAIN.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.MANAGE_APPLICATIONS,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    PERMISSIONS.DELETE_ARREST_REPORTS,
    PERMISSIONS.APPROVE_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    PERMISSIONS.DELETE_INCIDENT_REPORTS,
    PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.APPROVE_FTP_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS
  ],
  
  [RANKS.COMMANDER.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.MANAGE_APPLICATIONS,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    PERMISSIONS.DELETE_ARREST_REPORTS,
    PERMISSIONS.APPROVE_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    PERMISSIONS.DELETE_INCIDENT_REPORTS,
    PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.APPROVE_FTP_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS,
    PERMISSIONS.MANAGE_SETTINGS,
    PERMISSIONS.MANAGE_RANKS,
    PERMISSIONS.MANAGE_PENAL_CODES
  ],
  
  [RANKS.DEPUTY_CHIEF.id]: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.MANAGE_APPLICATIONS,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    PERMISSIONS.DELETE_ARREST_REPORTS,
    PERMISSIONS.APPROVE_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    PERMISSIONS.DELETE_INCIDENT_REPORTS,
    PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.APPROVE_FTP_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS,
    PERMISSIONS.MANAGE_SETTINGS,
    PERMISSIONS.MANAGE_RANKS,
    PERMISSIONS.MANAGE_PENAL_CODES
  ],
  
  [RANKS.Developer.id]: Object.values(PERMISSIONS)
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

export function getUserPermissions() {
  const user = getStoredUser()
  if (Array.isArray(user?.permissions) && user.permissions.length > 0) {
    return user.permissions
  }
  const rankId = getUserRank()
  return RANK_PERMISSIONS[rankId] || []
}

export function setUserPermissions(permissions = []) {
  const user = getStoredUser()
  if (!user) return
  user.permissions = permissions
  localStorage.setItem('user', JSON.stringify(user))
}

export async function refreshUserPermissions() {
  const token = localStorage.getItem('token')
  if (!token) return getUserPermissions()

  try {
    const response = await fetch('/api/me/permissions', {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!response.ok) {
      return getUserPermissions()
    }
    const data = await response.json()
    if (Array.isArray(data.permissions)) {
      setUserPermissions(data.permissions)
      return data.permissions
    }
  } catch {
  }

  return getUserPermissions()
}

export function isAdminUser() {
  const user = getStoredUser()
  return user?.role === 'admin'
}

export function hasPermission(permission) {
  if (isAdminUser()) return true
  const permissions = getUserPermissions()
  return permissions.includes(permission)
}

export function canManageRanks() {
  return hasPermission(PERMISSIONS.MANAGE_RANKS) || hasPermission(PERMISSIONS.MANAGE_SETTINGS)
}

export function isOwnReport(report) {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    return report?.officer_badge === user?.badge_number || 
           report?.reporting_officer_badge === user?.badge_number
  } catch {
    return false
  }
}

export function canEditReport(report, reportType = 'arrest') {
  if (report?.approval_status === 'approved') {
    return false
  }
  
  const isOwn = isOwnReport(report)
  
  if (reportType === 'arrest') {
    if (isOwn && hasPermission(PERMISSIONS.EDIT_OWN_ARREST_REPORTS)) return true
    if (hasPermission(PERMISSIONS.EDIT_ALL_ARREST_REPORTS)) return true
  } else if (reportType === 'incident') {
    if (isOwn && hasPermission(PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS)) return true
    if (hasPermission(PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS)) return true
  } else if (reportType === 'statement') {
    if (isOwn && hasPermission(PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS)) return true
    if (hasPermission(PERMISSIONS.EDIT_ALL_STATEMENT_REPORTS)) return true
  } else if (reportType === 'force') {
    if (isOwn && hasPermission(PERMISSIONS.EDIT_OWN_FORCE_REPORTS)) return true
    if (hasPermission(PERMISSIONS.EDIT_ALL_FORCE_REPORTS)) return true
  } else if (reportType === 'traffic') {
    if (isOwn && hasPermission(PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS)) return true
    if (hasPermission(PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS)) return true
  }
  
  return false
}

export function canDeleteReport(reportType = 'arrest') {
  if (reportType === 'arrest') {
    return hasPermission(PERMISSIONS.DELETE_ARREST_REPORTS)
  } else if (reportType === 'incident') {
    return hasPermission(PERMISSIONS.DELETE_INCIDENT_REPORTS)
  } else if (reportType === 'statement') {
    return hasPermission(PERMISSIONS.DELETE_STATEMENT_REPORTS)
  } else if (reportType === 'force') {
    return hasPermission(PERMISSIONS.DELETE_FORCE_REPORTS)
  } else if (reportType === 'traffic') {
    return hasPermission(PERMISSIONS.DELETE_TRAFFIC_REPORTS)
  }
  return false
}

export function canApproveReport(reportType = 'arrest') {
  if (reportType === 'arrest') {
    return hasPermission(PERMISSIONS.APPROVE_ARREST_REPORTS)
  } else if (reportType === 'incident') {
    return hasPermission(PERMISSIONS.APPROVE_INCIDENT_REPORTS)
  } else if (reportType === 'statement') {
    return hasPermission(PERMISSIONS.APPROVE_STATEMENT_REPORTS)
  } else if (reportType === 'force') {
    return hasPermission(PERMISSIONS.APPROVE_FORCE_REPORTS)
  } else if (reportType === 'traffic') {
    return hasPermission(PERMISSIONS.APPROVE_TRAFFIC_REPORTS)
  } else if (reportType === 'ftp') {
    return hasPermission(PERMISSIONS.APPROVE_FTP_REPORTS)
  }
  return false
}
