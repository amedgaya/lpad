import { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { FileText, Plus, Eye, Edit2, Trash2, Filter, Check, X } from 'lucide-react'
import { hasPermission, PERMISSIONS, canApproveReport } from '../utils/ranks'

const ratingLabels = {
  outstanding: 'Üstün',
  satisfactory: 'Yeterli',
  needs_improvement: 'Geliştirilmeli',
  unsatisfactory: 'Yetersiz'
}

const approvalMeta = (status) => {
  if (status === 'approved') return { label: 'Onaylandı', className: 'bg-green-500/20 text-green-300' }
  if (status === 'rejected') return { label: 'Reddedildi', className: 'bg-red-500/20 text-red-300' }
  return { label: 'Beklemede', className: 'bg-yellow-500/20 text-yellow-300' }
}

const emptyFilters = () => ({
  fts_badge: '',
  fto_badge: '',
  overall_rating: '',
  approval_status: '',
  date_from: '',
  date_to: ''
})

const approvalStatusOptions = [
  { value: '', label: 'Tümü' },
  { value: 'pending', label: 'Beklemede' },
  { value: 'approved', label: 'Onaylandı' },
  { value: 'rejected', label: 'Reddedildi' }
]

function FtpReportsPage() {
  const navigate = useNavigate()
  const [reports, setReports] = useState([])
  const [ftsList, setFtsList] = useState([])
  const [ftoList, setFtoList] = useState([])
  const [ftpAccess, setFtpAccess] = useState({ is_fto: false, is_fto_assigned: false })
  const [filters, setFilters] = useState(emptyFilters())
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const canCreate = hasPermission(PERMISSIONS.CREATE_FTP_REPORTS) || ftpAccess.is_fto_assigned || ftpAccess.is_fto

  const buildQuery = (f) => {
    const params = new URLSearchParams()
    if (f.fts_badge) params.set('fts_badge', f.fts_badge)
    if (f.fto_badge) params.set('fto_badge', f.fto_badge)
    if (f.overall_rating) params.set('overall_rating', f.overall_rating)
    if (f.date_from) params.set('date_from', f.date_from)
    if (f.date_to) params.set('date_to', f.date_to)
    if (f.approval_status) params.set('approval_status', f.approval_status)
    const qs = params.toString()
    return qs ? `?${qs}` : ''
  }

  const fetchReports = async (filterState = appliedFilters) => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }
      const [reportsRes, ftsRes, ftoRes, meRes] = await Promise.all([
        axios.get(`/api/ftp-reports${buildQuery(filterState)}`, { headers }),
        axios.get('/api/ftp/fts', { headers }),
        axios.get('/api/ftp/fto', { headers }),
        axios.get('/api/ftp/me', { headers })
      ])
      setReports(reportsRes.data || [])
      setFtsList(ftsRes.data || [])
      setFtoList(ftoRes.data || [])
      setFtpAccess(meRes.data || {})
    } catch (fetchError) {
      setError(fetchError.response?.data?.error || 'Raporlar yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
  }, [])

  const applyFilters = () => {
    setAppliedFilters({ ...filters })
    fetchReports(filters)
  }

  const clearFilters = () => {
    const empty = emptyFilters()
    setFilters(empty)
    setAppliedFilters(empty)
    fetchReports(empty)
  }

  const canApprove = canApproveReport('ftp')

  const handleApprove = async (id, status) => {
    const label = status === 'approved' ? 'onaylamak' : 'reddetmek'
    if (!confirm(`Bu FTP raporunu ${label} istediğinizden emin misiniz?`)) return
    try {
      const token = localStorage.getItem('token')
      await axios.put(`/api/ftp-reports/${id}/approve`, { approval_status: status }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (approveError) {
      alert(approveError.response?.data?.error || 'Onay işlemi başarısız')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu FTP raporunu silmek istediğinizden emin misiniz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/ftp-reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (deleteError) {
      alert(deleteError.response?.data?.error || 'Silinemedi')
    }
  }

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <FileText className="w-6 h-6 text-purple-400" />
              FTP Raporları
            </h1>
            <p className="text-sm text-gray-400 mt-1">FTO değerlendirme raporları ve arşiv</p>
            <div className="flex flex-wrap gap-2 mt-3 text-xs">
              <span className="px-3 py-1 rounded-full bg-slate-700 text-slate-200">Tümü: {reports.length}</span>
              <span className="px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300">
                Bekleyen: {reports.filter((r) => r.approval_status === 'pending').length}
              </span>
              <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-300">
                Onaylanan: {reports.filter((r) => r.approval_status === 'approved').length}
              </span>
              <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300">
                Reddedilen: {reports.filter((r) => r.approval_status === 'rejected').length}
              </span>
            </div>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => navigate('/dashboard/ftp/reports/create', { state: {} })}
              className="btn btn-primary flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              <span>Yeni FTP Raporu</span>
            </button>
          )}
        </div>
      </div>

      <div className="card border border-slate-700/70">
        <div className="flex items-center gap-2 text-gray-300 mb-3">
          <Filter className="w-4 h-4" />
          <span className="font-medium text-sm">Filtreler</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3 text-sm">
          <div>
            <label className="text-gray-400 text-xs block mb-1">FTS (Stajyer)</label>
            <select
              className="input text-xs"
              value={filters.fts_badge}
              onChange={(e) => setFilters((f) => ({ ...f, fts_badge: e.target.value }))}
            >
              <option value="">Tümü</option>
              {ftsList.map((fts) => (
                <option key={fts.badge_number} value={fts.badge_number}>
                  {fts.name} ({fts.badge_number})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-gray-400 text-xs block mb-1">FTO</label>
            <select
              className="input text-xs"
              value={filters.fto_badge}
              onChange={(e) => setFilters((f) => ({ ...f, fto_badge: e.target.value }))}
            >
              <option value="">Tümü</option>
              {ftoList.map((fto) => (
                <option key={fto.badge_number} value={fto.badge_number}>
                  {fto.name} ({fto.badge_number})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-gray-400 text-xs block mb-1">Onay durumu</label>
            <select
              className="input text-xs"
              value={filters.approval_status}
              onChange={(e) => setFilters((f) => ({ ...f, approval_status: e.target.value }))}
            >
              {approvalStatusOptions.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-gray-400 text-xs block mb-1">Değerlendirme</label>
            <select
              className="input text-xs"
              value={filters.overall_rating}
              onChange={(e) => setFilters((f) => ({ ...f, overall_rating: e.target.value }))}
            >
              <option value="">Tümü</option>
              {Object.entries(ratingLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-gray-400 text-xs block mb-1">Başlangıç tarihi</label>
            <input
              type="date"
              className="input text-xs"
              value={filters.date_from}
              onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-gray-400 text-xs block mb-1">Bitiş tarihi</label>
            <input
              type="date"
              className="input text-xs"
              value={filters.date_to}
              onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
            />
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <button type="button" className="btn btn-primary text-xs" onClick={applyFilters}>
            Filtrele
          </button>
          <button type="button" className="btn btn-secondary text-xs" onClick={clearFilters}>
            Temizle
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded text-sm">{error}</div>
      )}

      <div className="card border border-slate-700/70 overflow-x-auto">
        {loading ? (
          <p className="text-gray-400 text-sm">Yükleniyor...</p>
        ) : reports.length === 0 ? (
          <p className="text-gray-400 text-sm">Kayıt bulunamadı.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Rapor No</th>
                <th>FTS</th>
                <th>FTO (Yazan)</th>
                <th>Tarih</th>
                <th>Not</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => {
                const approval = approvalMeta(report.approval_status)
                return (
                  <tr key={report.id}>
                    <td className="font-mono text-xs">{report.report_number}</td>
                    <td>
                      <div>{report.trainee_name}</div>
                      <div className="text-xs text-gray-400">{report.trainee_badge}</div>
                    </td>
                    <td>
                      <div>{report.fto_name}</div>
                      <div className="text-xs text-gray-400">{report.fto_badge}</div>
                    </td>
                    <td>{report.report_date || '—'}</td>
                    <td>{ratingLabels[report.overall_rating] || report.overall_rating}</td>
                    <td>
                      <span className={`px-2 py-1 rounded-full text-xs ${approval.className}`}>
                        {approval.label}
                      </span>
                    </td>
                    <td>
                      <div className="flex space-x-2">
                        <button
                          type="button"
                          className="p-2 hover:bg-gray-700 rounded-lg"
                          onClick={() => navigate(`/dashboard/ftp/reports/create/${report.id}`)}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canApprove && report.approval_status === 'pending' && (
                          <>
                            <button
                              type="button"
                              className="p-2 hover:bg-gray-700 rounded-lg text-green-400"
                              title="Onayla"
                              onClick={() => handleApprove(report.id, 'approved')}
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              className="p-2 hover:bg-gray-700 rounded-lg text-red-400"
                              title="Reddet"
                              onClick={() => handleApprove(report.id, 'rejected')}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {canCreate && report.approval_status !== 'approved' && (
                          <button
                            type="button"
                            className="p-2 hover:bg-gray-700 rounded-lg"
                            title="Düzenle"
                            onClick={() => navigate(`/dashboard/ftp/reports/create/${report.id}`)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {canCreate && (
                          <button
                            type="button"
                            className="p-2 hover:bg-gray-700 rounded-lg text-red-400"
                            title="Sil"
                            onClick={() => handleDelete(report.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default FtpReportsPage
