import { Link, Outlet, useLocation } from 'react-router-dom'
import { Shield, Users, FileText, LogOut, LayoutDashboard, CarFront, ScrollText, AlertTriangle, Search, UserRound, Settings, ClipboardList, ChevronDown, ChevronRight, Menu, X, GraduationCap, UserCheck, UserPlus, Zap } from 'lucide-react'
import { useState } from 'react'
import { hasPermission, PERMISSIONS, getRankName } from '../utils/ranks'

function Layout({ user, onLogout }) {
  const location = useLocation()
  const [reportsOpen, setReportsOpen] = useState(true)
  const [ftpOpen, setFtpOpen] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const mainNavItems = [
    { path: '/dashboard', label: 'Anasayfa', icon: LayoutDashboard, permission: null },
    { path: '/dashboard/personnel', label: 'Personel', icon: Users, permission: PERMISSIONS.VIEW_PERSONNEL },
    { path: '/dashboard/lookup', label: 'Sorgu Merkezi', icon: Search, permission: PERMISSIONS.VIEW_LOOKUP },
    { path: '/dashboard/detainee-profiles', label: 'Tutuklu Profilleri', icon: UserRound, permission: PERMISSIONS.VIEW_DETAINEE_PROFILES },
    { path: '/dashboard/applications', label: 'Başvurular', icon: ClipboardList, permission: PERMISSIONS.VIEW_APPLICATIONS },
    { path: '/dashboard/settings', label: 'Ayarlar', icon: Settings, permission: PERMISSIONS.MANAGE_SETTINGS }
  ].filter(item => !item.permission || hasPermission(item.permission))

  const reportingNavItems = [
    { path: '/dashboard/arrest-reports', label: 'Tutuklama Raporları', icon: FileText, permission: PERMISSIONS.VIEW_ARREST_REPORTS },
    { path: '/dashboard/reports/incidents', label: 'Olay Raporu', icon: AlertTriangle, permission: PERMISSIONS.VIEW_INCIDENT_REPORTS },
    { path: '/dashboard/reports/traffic', label: 'Trafik Raporlaması', icon: CarFront, permission: PERMISSIONS.VIEW_TRAFFIC_REPORTS },
    { path: '/dashboard/reports/statements', label: 'İfade Raporları', icon: ScrollText, permission: PERMISSIONS.VIEW_STATEMENT_REPORTS },
    { path: '/dashboard/reports/force', label: 'Güç Kullanım Raporları', icon: Zap, permission: PERMISSIONS.VIEW_FORCE_REPORTS }
  ].filter(item => !item.permission || hasPermission(item.permission))

  const ftpNavItems = [
    { path: '/dashboard/ftp/fto', label: 'FTO', icon: UserCheck, permission: PERMISSIONS.VIEW_FTP_PROGRAM },
    { path: '/dashboard/ftp/fts', label: 'FTS', icon: UserPlus, permission: PERMISSIONS.VIEW_FTP_PROGRAM },
    { path: '/dashboard/ftp/reports', label: 'Raporlar', icon: FileText, permission: PERMISSIONS.VIEW_FTP_PROGRAM }
  ].filter(item => !item.permission || hasPermission(item.permission))

  const isPathActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard'
    return location.pathname === path || location.pathname.startsWith(`${path}/`)
  }
  const isReportActive = reportingNavItems.some(item => isPathActive(item.path))
  const isFtpActive = ftpNavItems.some(item => isPathActive(item.path)) || location.pathname.startsWith('/dashboard/ftp')
  
  const showReportsCategory = reportingNavItems.length > 0
  const showFtpCategory = ftpNavItems.length > 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      {/* Modern Sidebar with Collapse */}
      <aside className={`fixed left-0 top-0 h-full bg-gradient-to-b from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-xl border-r border-slate-700/50 shadow-2xl z-50 transition-all duration-300 ${
        sidebarCollapsed ? 'w-20' : 'w-80'
      }`}>
        {/* Header */}
        <div className="p-6 border-b border-slate-700/50 bg-gradient-to-r from-blue-900/20 to-cyan-900/20">
          <div className="flex items-center justify-between">
            {!sidebarCollapsed ? (
              <>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-wide bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    LAPD RMS
                  </h1>
                  <p className="text-xs text-slate-400 font-medium">Records Management</p>
                </div>
                <button
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  className="p-2 rounded-lg hover:bg-slate-700/50 text-slate-300 hover:text-white transition-all duration-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </>
            ) : (
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-2 rounded-lg hover:bg-slate-700/50 text-slate-300 hover:text-white transition-all duration-300 mx-auto"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
        
        {/* Navigation */}
        <nav className={`p-4 space-y-1 overflow-y-auto custom-scrollbar ${
          sidebarCollapsed ? 'h-[calc(100vh-200px)]' : 'h-[calc(100vh-240px)]'
        }`}>
          {mainNavItems.map((item) => {
            const Icon = item.icon
            const isActive = isPathActive(item.path)
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`group flex items-center ${sidebarCollapsed ? 'justify-center' : 'space-x-3'} px-4 py-3.5 rounded-xl transition-all duration-300 ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-900/50 scale-105' 
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white hover:scale-102'
                }`}
                title={sidebarCollapsed ? item.label : ''}
              >
                <Icon className={`${sidebarCollapsed ? 'w-6 h-6' : 'w-5 h-5'} transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                {!sidebarCollapsed && (
                  <>
                    <span className="font-medium">{item.label}</span>
                    {isActive && (
                      <div className="ml-auto w-2 h-2 rounded-full bg-white animate-pulse"></div>
                    )}
                  </>
                )}
              </Link>
            )
          })}

          {showFtpCategory && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setFtpOpen(!ftpOpen)}
                className={`w-full group flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} px-4 py-3.5 rounded-xl transition-all duration-300 ${
                  isFtpActive
                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-900/50'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                title={sidebarCollapsed ? 'FTP Programı' : ''}
              >
                <div className={`flex items-center ${sidebarCollapsed ? '' : 'space-x-3'}`}>
                  <GraduationCap className={`${sidebarCollapsed ? 'w-6 h-6' : 'w-5 h-5'} transition-transform duration-300 ${isFtpActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  {!sidebarCollapsed && <span className="font-medium">FTP Programı</span>}
                </div>
                {!sidebarCollapsed && (
                  ftpOpen ? (
                    <ChevronDown className="w-4 h-4 transition-transform duration-300" />
                  ) : (
                    <ChevronRight className="w-4 h-4 transition-transform duration-300" />
                  )
                )}
              </button>

              {!sidebarCollapsed && (
                <div className={`overflow-hidden transition-all duration-300 ${ftpOpen ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                  <div className="space-y-1 ml-4 pl-4 border-l-2 border-slate-700/50">
                    {ftpNavItems.map((item) => {
                      const Icon = item.icon
                      const isActive = isPathActive(item.path)
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`group flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-all duration-300 ${
                            isActive
                              ? 'bg-gradient-to-r from-teal-500/80 to-cyan-500/80 text-white shadow-md'
                              : 'text-slate-400 hover:bg-slate-700/40 hover:text-white'
                          }`}
                        >
                          <Icon className={`w-4 h-4 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                          <span className="text-sm font-medium">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Reports Section */}
          {showReportsCategory && (
            <div className="pt-2">
              <button
                onClick={() => setReportsOpen(!reportsOpen)}
                className={`w-full group flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} px-4 py-3.5 rounded-xl transition-all duration-300 ${
                  isReportActive
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-900/50'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                title={sidebarCollapsed ? 'Raporlar' : ''}
              >
                <div className={`flex items-center ${sidebarCollapsed ? '' : 'space-x-3'}`}>
                  <FileText className={`${sidebarCollapsed ? 'w-6 h-6' : 'w-5 h-5'} transition-transform duration-300 ${isReportActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  {!sidebarCollapsed && <span className="font-medium">Raporlar</span>}
                </div>
                {!sidebarCollapsed && (
                  reportsOpen ? (
                    <ChevronDown className="w-4 h-4 transition-transform duration-300" />
                  ) : (
                    <ChevronRight className="w-4 h-4 transition-transform duration-300" />
                  )
                )}
              </button>
              
              {/* Submenu with animation */}
              {!sidebarCollapsed && (
                <div className={`overflow-hidden transition-all duration-300 ${reportsOpen ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                  <div className="space-y-1 ml-4 pl-4 border-l-2 border-slate-700/50">
                    {reportingNavItems.map((item) => {
                      const Icon = item.icon
                      const isActive = isPathActive(item.path)
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`group flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-all duration-300 ${
                            isActive
                              ? 'bg-gradient-to-r from-purple-500/80 to-pink-500/80 text-white shadow-md'
                              : 'text-slate-400 hover:bg-slate-700/40 hover:text-white'
                          }`}
                        >
                          <Icon className={`w-4 h-4 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                          <span className="text-sm font-medium">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </nav>
        
        {/* User Profile & Logout */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700/50 bg-gradient-to-t from-slate-900/95 to-transparent backdrop-blur-sm">
          {!sidebarCollapsed && (
            <div className="mb-3 px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-sm font-semibold text-white truncate">{user?.name || user?.username}</p>
              <p className="text-xs text-cyan-400 mt-0.5 font-medium">{getRankName(user?.rank)}</p>
              <p className="text-xs text-slate-400 mt-0.5">Rozet: {user?.badge_number}</p>
            </div>
          )}
          <button
            onClick={onLogout}
            className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center space-x-3'} px-4 py-3 w-full text-slate-300 hover:text-white hover:bg-red-600/20 border border-slate-700/50 hover:border-red-500/50 rounded-xl transition-all duration-300 group`}
            title={sidebarCollapsed ? 'Çıkış Yap' : ''}
          >
            <LogOut className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" />
            {!sidebarCollapsed && <span className="font-medium">Çıkış Yap</span>}
          </button>
        </div>
      </aside>
      
      {/* Main Content */}
      <main className={`min-h-screen p-8 bg-gradient-to-br from-slate-900/50 via-slate-800/30 to-slate-900/50 transition-all duration-300 ${
        sidebarCollapsed ? 'ml-20' : 'ml-80'
      }`}>
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
