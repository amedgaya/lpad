const PERMISSIONS = {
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
  VIEW_LOOKUP: 'view_lookup',
  VIEW_DETAINEE_PROFILES: 'view_detainee_profiles',
  MANAGE_SETTINGS: 'manage_settings',
  MANAGE_RANKS: 'manage_ranks',
  MANAGE_PENAL_CODES: 'manage_penal_codes',
  VIEW_FTP_PROGRAM: 'view_ftp_program',
  CREATE_FTP_REPORTS: 'create_ftp_reports',
  VIEW_ALL_FTP_REPORTS: 'view_all_ftp_reports',
  MANAGE_FTP_PERSONNEL: 'manage_ftp_personnel',
  APPROVE_FTP_REPORTS: 'approve_ftp_reports'
};

const ALL_PERMISSION_IDS = Object.values(PERMISSIONS);

const PERMISSION_CATEGORY_ORDER = [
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
];

const PERMISSION_CATALOG = [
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
];

const DEFAULT_RANK_PERMISSIONS = {
  cadet: [
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_STATEMENT_REPORTS,
    PERMISSIONS.VIEW_FORCE_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_LOOKUP
  ],
  officer_i: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.VIEW_LOOKUP
  ],
  officer: [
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
  senior_officer: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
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
  corporal: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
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
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS
  ],
  sergeant: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
    PERMISSIONS.VIEW_LOOKUP,
    PERMISSIONS.VIEW_DETAINEE_PROFILES,
    PERMISSIONS.CREATE_ARREST_REPORTS,
    PERMISSIONS.VIEW_ARREST_REPORTS,
    PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    PERMISSIONS.CREATE_INCIDENT_REPORTS,
    PERMISSIONS.VIEW_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    PERMISSIONS.CREATE_STATEMENT_REPORTS,
    PERMISSIONS.VIEW_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS,
    PERMISSIONS.EDIT_ALL_STATEMENT_REPORTS,
    PERMISSIONS.CREATE_FORCE_REPORTS,
    PERMISSIONS.VIEW_FORCE_REPORTS,
    PERMISSIONS.EDIT_OWN_FORCE_REPORTS,
    PERMISSIONS.EDIT_ALL_FORCE_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    PERMISSIONS.APPROVE_STATEMENT_REPORTS,
    PERMISSIONS.APPROVE_FORCE_REPORTS,
    PERMISSIONS.APPROVE_FTP_REPORTS
  ],
  lieutenant: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.CREATE_FTP_REPORTS,
    PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    PERMISSIONS.MANAGE_FTP_PERSONNEL,
    PERMISSIONS.VIEW_LOOKUP,
    PERMISSIONS.VIEW_DETAINEE_PROFILES,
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
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_FTP_REPORTS
  ],
  captain: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.MANAGE_APPLICATIONS,
    PERMISSIONS.VIEW_LOOKUP,
    PERMISSIONS.VIEW_DETAINEE_PROFILES,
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
    PERMISSIONS.VIEW_FTP_PROGRAM,
    PERMISSIONS.APPROVE_FTP_REPORTS,
    PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    PERMISSIONS.APPROVE_TRAFFIC_REPORTS
  ],
  commander: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.MANAGE_APPLICATIONS,
    PERMISSIONS.VIEW_LOOKUP,
    PERMISSIONS.VIEW_DETAINEE_PROFILES,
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
  deputy_chief: [
    PERMISSIONS.VIEW_PERSONNEL,
    PERMISSIONS.MANAGE_PERSONNEL,
    PERMISSIONS.VIEW_APPLICATIONS,
    PERMISSIONS.MANAGE_APPLICATIONS,
    PERMISSIONS.VIEW_LOOKUP,
    PERMISSIONS.VIEW_DETAINEE_PROFILES,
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
  developer: ALL_PERMISSION_IDS
};

const RANK_IDS = Object.keys(DEFAULT_RANK_PERMISSIONS);

const permissionCache = new Map();

const REPORT_RULES = {
  arrest: {
    view: PERMISSIONS.VIEW_ARREST_REPORTS,
    create: PERMISSIONS.CREATE_ARREST_REPORTS,
    editOwn: PERMISSIONS.EDIT_OWN_ARREST_REPORTS,
    editAll: PERMISSIONS.EDIT_ALL_ARREST_REPORTS,
    delete: PERMISSIONS.DELETE_ARREST_REPORTS,
    approve: PERMISSIONS.APPROVE_ARREST_REPORTS,
    table: 'arrest_reports'
  },
  incident: {
    view: PERMISSIONS.VIEW_INCIDENT_REPORTS,
    create: PERMISSIONS.CREATE_INCIDENT_REPORTS,
    editOwn: PERMISSIONS.EDIT_OWN_INCIDENT_REPORTS,
    editAll: PERMISSIONS.EDIT_ALL_INCIDENT_REPORTS,
    delete: PERMISSIONS.DELETE_INCIDENT_REPORTS,
    approve: PERMISSIONS.APPROVE_INCIDENT_REPORTS,
    table: 'incident_reports'
  },
  statement: {
    view: PERMISSIONS.VIEW_STATEMENT_REPORTS,
    create: PERMISSIONS.CREATE_STATEMENT_REPORTS,
    editOwn: PERMISSIONS.EDIT_OWN_STATEMENT_REPORTS,
    editAll: PERMISSIONS.EDIT_ALL_STATEMENT_REPORTS,
    delete: PERMISSIONS.DELETE_STATEMENT_REPORTS,
    approve: PERMISSIONS.APPROVE_STATEMENT_REPORTS,
    table: 'statement_reports'
  },
  force: {
    view: PERMISSIONS.VIEW_FORCE_REPORTS,
    create: PERMISSIONS.CREATE_FORCE_REPORTS,
    editOwn: PERMISSIONS.EDIT_OWN_FORCE_REPORTS,
    editAll: PERMISSIONS.EDIT_ALL_FORCE_REPORTS,
    delete: PERMISSIONS.DELETE_FORCE_REPORTS,
    approve: PERMISSIONS.APPROVE_FORCE_REPORTS,
    table: 'use_of_force_reports'
  },
  traffic: {
    view: PERMISSIONS.VIEW_TRAFFIC_REPORTS,
    create: PERMISSIONS.CREATE_TRAFFIC_REPORTS,
    editOwn: PERMISSIONS.EDIT_OWN_TRAFFIC_REPORTS,
    editAll: PERMISSIONS.EDIT_ALL_TRAFFIC_REPORTS,
    delete: PERMISSIONS.DELETE_TRAFFIC_REPORTS,
    approve: PERMISSIONS.APPROVE_TRAFFIC_REPORTS,
    table: 'traffic_reports'
  },
  ftp: {
    view: PERMISSIONS.VIEW_FTP_PROGRAM,
    create: PERMISSIONS.CREATE_FTP_REPORTS,
    editOwn: PERMISSIONS.CREATE_FTP_REPORTS,
    editAll: PERMISSIONS.VIEW_ALL_FTP_REPORTS,
    delete: PERMISSIONS.MANAGE_FTP_PERSONNEL,
    approve: PERMISSIONS.APPROVE_FTP_REPORTS,
    table: 'ftp_reports'
  }
};

function isAdminUser(user) {
  return user?.role === 'admin';
}

function hasPermissionInList(permissions, permission) {
  return Array.isArray(permissions) && permissions.includes(permission);
}

function userHasPermission(user, permissions, permission) {
  if (isAdminUser(user)) return true;
  return hasPermissionInList(permissions, permission);
}

function userCanManageRanks(user, permissions) {
  return userHasPermission(user, permissions, PERMISSIONS.MANAGE_RANKS)
    || userHasPermission(user, permissions, PERMISSIONS.MANAGE_SETTINGS);
}

function isOwnReport(user, report) {
  if (!user || !report) return false;
  const badge = String(user.badge_number || '');
  return badge && (
    String(report.officer_badge || '') === badge
    || String(report.reporting_officer_badge || '') === badge
    || String(report.fto_badge || '') === badge
  );
}

function canEditReport(user, report, reportType, permissions) {
  if (isAdminUser(user)) return true;
  if (report?.approval_status === 'approved') return false;

  const rules = REPORT_RULES[reportType];
  if (!rules) return false;

  if (isOwnReport(user, report) && userHasPermission(user, permissions, rules.editOwn)) {
    return true;
  }
  return userHasPermission(user, permissions, rules.editAll);
}

function canDeleteReport(user, reportType, permissions) {
  if (isAdminUser(user)) return true;
  const rules = REPORT_RULES[reportType];
  return rules ? userHasPermission(user, permissions, rules.delete) : false;
}

function canApproveReport(user, reportType, permissions) {
  if (isAdminUser(user)) return true;
  const rules = REPORT_RULES[reportType];
  return rules ? userHasPermission(user, permissions, rules.approve) : false;
}

function canCreateReport(user, reportType, permissions) {
  if (isAdminUser(user)) return true;
  const rules = REPORT_RULES[reportType];
  return rules ? userHasPermission(user, permissions, rules.create) : false;
}

function canViewReportType(user, reportType, permissions) {
  if (isAdminUser(user)) return true;
  const rules = REPORT_RULES[reportType];
  return rules ? userHasPermission(user, permissions, rules.view) : false;
}

function getDefaultPermissionsForRank(rankId) {
  return DEFAULT_RANK_PERMISSIONS[rankId] || DEFAULT_RANK_PERMISSIONS.officer || [];
}

function getRankPermissions(db, rankId) {
  return new Promise((resolve, reject) => {
    const cached = permissionCache.get(rankId);
    if (cached) {
      resolve(cached);
      return;
    }

    db.all('SELECT permission FROM rank_permissions WHERE rank_id = ?', [rankId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      let permissions = (rows || []).map((row) => row.permission).filter(Boolean);
      if (permissions.length === 0) {
        permissions = getDefaultPermissionsForRank(rankId);
      }

      permissionCache.set(rankId, permissions);
      resolve(permissions);
    });
  });
}

function clearPermissionCache(rankId) {
  if (rankId) {
    permissionCache.delete(rankId);
    return;
  }
  permissionCache.clear();
}

function attachUserPermissions(db) {
  return async (req, res, next) => {
    try {
      const permissions = await getRankPermissions(db, req.user?.rank || 'officer');
      req.permissions = permissions;
      next();
    } catch (error) {
      res.status(500).json({ error: error.message || 'Yetkiler yüklenemedi' });
    }
  };
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (userHasPermission(req.user, req.permissions, permission)) {
      return next();
    }
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  };
}

function requireReportAction(reportType, action) {
  return async (req, res, next) => {
    const rules = REPORT_RULES[reportType];
    if (!rules) {
      return res.status(400).json({ error: 'Geçersiz rapor türü' });
    }

    if (action === 'view' && canViewReportType(req.user, reportType, req.permissions)) {
      return next();
    }
    if (action === 'create' && canCreateReport(req.user, reportType, req.permissions)) {
      return next();
    }
    if (action === 'approve' && canApproveReport(req.user, reportType, req.permissions)) {
      return next();
    }
    if (action === 'delete' && canDeleteReport(req.user, reportType, req.permissions)) {
      return next();
    }

    if (action === 'edit') {
      const reportId = req.params.id;
      if (!reportId) {
        return res.status(400).json({ error: 'Rapor ID gerekli' });
      }

      return db.get(`SELECT * FROM ${rules.table} WHERE id = ?`, [reportId], (err, report) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        if (!report) {
          return res.status(404).json({ error: 'Rapor bulunamadı' });
        }
        if (!canEditReport(req.user, report, reportType, req.permissions)) {
          return res.status(403).json({ error: 'Bu raporu düzenleme yetkiniz yok' });
        }
        req.report = report;
        return next();
      });
    }

    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  };
}

function seedRankPermissionsIfEmpty(db, done) {
  let index = 0;

  const seedNext = () => {
    if (index >= RANK_IDS.length) {
      if (done) done(null);
      return;
    }

    const rankId = RANK_IDS[index];
    index += 1;

    db.get('SELECT COUNT(*) AS count FROM rank_permissions WHERE rank_id = ?', [rankId], (countErr, row) => {
      if (countErr) {
        if (done) done(countErr);
        return;
      }

      if ((row?.count || 0) > 0) {
        seedNext();
        return;
      }

      const defaults = getDefaultPermissionsForRank(rankId);
      if (!defaults.length) {
        seedNext();
        return;
      }

      let remaining = defaults.length;
      let firstError = null;

      defaults.forEach((permission) => {
        db.run(
          'INSERT IGNORE INTO rank_permissions (rank_id, permission) VALUES (?, ?)',
          [rankId, permission],
          (insertErr) => {
            if (insertErr && !firstError) {
              firstError = insertErr;
            }
            remaining -= 1;
            if (remaining === 0) {
              if (firstError) {
                if (done) done(firstError);
                return;
              }
              clearPermissionCache(rankId);
              seedNext();
            }
          }
        );
      });
    });
  };

  seedNext();
}

module.exports = {
  PERMISSIONS,
  PERMISSION_CATALOG,
  PERMISSION_CATEGORY_ORDER,
  ALL_PERMISSION_IDS,
  DEFAULT_RANK_PERMISSIONS,
  RANK_IDS,
  REPORT_RULES,
  getRankPermissions,
  clearPermissionCache,
  seedRankPermissionsIfEmpty,
  attachUserPermissions,
  requirePermission,
  requireReportAction,
  userHasPermission,
  userCanManageRanks,
  isOwnReport,
  canEditReport,
  canDeleteReport,
  canApproveReport,
  canCreateReport,
  canViewReportType,
  isAdminUser
};
