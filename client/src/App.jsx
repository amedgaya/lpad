import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { hasPermission, PERMISSIONS, refreshUserPermissions } from './utils/ranks'
import Login from './pages/Login'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Personnel from './pages/Personnel'
import ArrestReports from './pages/ArrestReports'
import CreateArrestReport from './pages/CreateArrestReport'
import IncidentReports from './pages/IncidentReports'
import CreateIncidentReport from './pages/CreateIncidentReport'
import TrafficReports from './pages/TrafficReports'
import StatementReports from './pages/StatementReports'
import CreateStatementReport from './pages/CreateStatementReport'
import ForceReports from './pages/ForceReports'
import CreateForceReport from './pages/CreateForceReport'
import LookupCenter from './pages/LookupCenter'
import DetaineeProfiles from './pages/DetaineeProfiles'
import ApplicationPortal from './pages/ApplicationPortal'
import Applications from './pages/Applications'
import Settings from './pages/Settings'
import HomePage from './pages/HomePage'
import FtpFtoPage from './pages/FtpFtoPage'
import FtpFtsPage from './pages/FtpFtsPage'
import FtpReportsPage from './pages/FtpReportsPage'
import CreateFtpReport from './pages/CreateFtpReport'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      setIsAuthenticated(true)
      setUser(JSON.parse(userData))
      refreshUserPermissions().then((permissions) => {
        const parsed = JSON.parse(localStorage.getItem('user') || 'null')
        if (parsed) {
          setUser({ ...parsed, permissions })
        }
      })
    }
  }, [])

  const handleLogin = async (token, userData) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setIsAuthenticated(true)
    setUser(userData)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setIsAuthenticated(false)
    setUser(null)
  }

  const ProtectedRoute = ({ children, permission }) => {
    if (!permission || hasPermission(permission)) {
      return children
    }
    return <Navigate to="/dashboard" />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route 
          path="/login" 
          element={!isAuthenticated ? <Login onLogin={handleLogin} /> : <Navigate to="/dashboard" />} 
        />
        <Route path="/apply" element={<ApplicationPortal />} />
        <Route
          path="/dashboard"
          element={
            isAuthenticated ? (
              <Layout user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="personnel" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_PERSONNEL}>
              <Personnel />
            </ProtectedRoute>
          } />
          <Route path="applications" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_APPLICATIONS}>
              <Applications />
            </ProtectedRoute>
          } />
          <Route path="settings" element={
            <ProtectedRoute permission={PERMISSIONS.MANAGE_SETTINGS}>
              <Settings />
            </ProtectedRoute>
          } />
          <Route path="arrest-reports" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_ARREST_REPORTS}>
              <ArrestReports />
            </ProtectedRoute>
          } />
          <Route path="arrest-reports/create" element={
            <ProtectedRoute permission={PERMISSIONS.CREATE_ARREST_REPORTS}>
              <CreateArrestReport />
            </ProtectedRoute>
          } />
          <Route path="arrest-reports/create/:id" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_ARREST_REPORTS}>
              <CreateArrestReport />
            </ProtectedRoute>
          } />
          <Route path="lookup" element={<LookupCenter />} />
          <Route path="detainee-profiles" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_ARREST_REPORTS}>
              <DetaineeProfiles />
            </ProtectedRoute>
          } />
          <Route path="reports/incidents" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_INCIDENT_REPORTS}>
              <IncidentReports />
            </ProtectedRoute>
          } />
          <Route path="reports/incidents/create" element={
            <ProtectedRoute permission={PERMISSIONS.CREATE_INCIDENT_REPORTS}>
              <CreateIncidentReport />
            </ProtectedRoute>
          } />
          <Route path="reports/incidents/create/:id" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_INCIDENT_REPORTS}>
              <CreateIncidentReport />
            </ProtectedRoute>
          } />
          <Route path="reports/traffic" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_TRAFFIC_REPORTS}>
              <TrafficReports />
            </ProtectedRoute>
          } />
          <Route path="reports/statements" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_STATEMENT_REPORTS}>
              <StatementReports />
            </ProtectedRoute>
          } />
          <Route path="reports/statements/create" element={
            <ProtectedRoute permission={PERMISSIONS.CREATE_STATEMENT_REPORTS}>
              <CreateStatementReport />
            </ProtectedRoute>
          } />
          <Route path="reports/statements/create/:id" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_STATEMENT_REPORTS}>
              <CreateStatementReport />
            </ProtectedRoute>
          } />
          <Route path="reports/force" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_FORCE_REPORTS}>
              <ForceReports />
            </ProtectedRoute>
          } />
          <Route path="reports/force/create" element={
            <ProtectedRoute permission={PERMISSIONS.CREATE_FORCE_REPORTS}>
              <CreateForceReport />
            </ProtectedRoute>
          } />
          <Route path="reports/force/create/:id" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_FORCE_REPORTS}>
              <CreateForceReport />
            </ProtectedRoute>
          } />
          <Route path="ftp" element={<Navigate to="/dashboard/ftp/fto" replace />} />
          <Route path="ftp/fto" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_FTP_PROGRAM}>
              <FtpFtoPage />
            </ProtectedRoute>
          } />
          <Route path="ftp/fts" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_FTP_PROGRAM}>
              <FtpFtsPage />
            </ProtectedRoute>
          } />
          <Route path="ftp/reports" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_FTP_PROGRAM}>
              <FtpReportsPage />
            </ProtectedRoute>
          } />
          <Route path="ftp/reports/create" element={
            <ProtectedRoute permission={PERMISSIONS.CREATE_FTP_REPORTS}>
              <CreateFtpReport />
            </ProtectedRoute>
          } />
          <Route path="ftp/reports/create/:id" element={
            <ProtectedRoute permission={PERMISSIONS.VIEW_FTP_PROGRAM}>
              <CreateFtpReport />
            </ProtectedRoute>
          } />
        </Route>
        <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/'} />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
