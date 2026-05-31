import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { hasPermission, PERMISSIONS, canEditReport, canDeleteReport, canApproveReport } from '../utils/ranks'
import { Plus, Edit2, Trash2, Download, Check, X, Eye } from 'lucide-react'
import html2canvas from 'html2canvas'
import { useNavigate } from 'react-router-dom'
import { FORCE_TYPE_OPTIONS, parseForceTypes } from '../data/forceTypes'

const buildBarcodeBars = (text) => {
  const source = String(text || 'UOF-0000')
  const bits = source
    .split('')
    .flatMap((char) => char.charCodeAt(0).toString(2).padStart(8, '0').split(''))

  return bits.map((bit, index) => ({
    id: index,
    black: bit === '1',
    wide: (index + source.length) % 5 === 0
  }))
}

const getApprovalStatusMeta = (status) => {
  if (status === 'approved') {
    return { label: 'Onaylandı', badgeClass: 'bg-green-100 text-green-700 border-green-300' }
  }
  if (status === 'rejected') {
    return { label: 'Reddedildi', badgeClass: 'bg-red-100 text-red-700 border-red-300' }
  }
  return { label: 'Beklemede', badgeClass: 'bg-yellow-100 text-yellow-700 border-yellow-300' }
}

const formatForceSummary = (report) => {
  const types = parseForceTypes(report.force_types)
  if (!types.length) return '-'
  const labels = FORCE_TYPE_OPTIONS.filter((o) => types.includes(o.id)).map((o) => o.label)
  if (!labels.length) return '-'
  return labels.length > 2 ? `${labels.slice(0, 2).join(', ')} +${labels.length - 2}` : labels.join(', ')
}

const formatLinkSummary = (report) => {
  if (report.related_incident_id) {
    return `Olay: ${report.related_incident_report_number || `IR-${report.related_incident_id}`}`
  }
  if (report.related_arrest_id) {
    return `Tutuklama: ${report.related_arrest_report_number || `AR-${report.related_arrest_id}`}`
  }
  return '-'
}

const LAPD_LOGO_SRC = '/lapd.png'

function ForceReports() {
  const navigate = useNavigate()
  const [reports, setReports] = useState([])
  const [showViewModal, setShowViewModal] = useState(false)
  const [viewingReport, setViewingReport] = useState(null)
  const [error, setError] = useState('')
  const reportRef = useRef(null)

  useEffect(() => {
    fetchReports()
  }, [])

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/force-reports', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setReports(response.data)
    } catch (fetchError) {
      console.error('Fetch error:', fetchError)
    }
  }

  const handleEdit = (report) => {
    navigate(`/dashboard/reports/force/create/${report.id}`)
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu raporu silmek istediğinizden emin misiniz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/force-reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (deleteError) {
      console.error('Delete error:', deleteError)
    }
  }

  const handleView = async (report) => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`/api/force-reports/${report.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setViewingReport({
        ...response.data,
        force_types_parsed: parseForceTypes(response.data.force_types)
      })
      setShowViewModal(true)
    } catch (viewError) {
      console.error('View fetch error:', viewError)
      setError('Rapor detayları yüklenemedi')
    }
  }

  const handleApprove = async (id, status) => {
    try {
      const token = localStorage.getItem('token')
      await axios.put(`/api/force-reports/${id}/approve`, { approval_status: status }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (approveError) {
      console.error('Approve error:', approveError)
    }
  }

  const handleDownloadPNG = async () => {
    if (!reportRef.current) return
    try {
      const hiddenContainer = document.createElement('div')
      hiddenContainer.style.position = 'fixed'
      hiddenContainer.style.left = '-9999px'
      hiddenContainer.style.top = '0'
      hiddenContainer.style.width = '210mm'
      hiddenContainer.style.zIndex = '-1'
      hiddenContainer.style.background = '#ffffff'
      document.body.appendChild(hiddenContainer)

      const clone = reportRef.current.cloneNode(true)
      clone.style.transform = 'none'
      clone.style.opacity = '1'
      clone.style.width = '210mm'
      clone.style.minHeight = '297mm'
      clone.style.padding = '8mm'
      clone.style.boxSizing = 'border-box'
      hiddenContainer.appendChild(clone)

      await new Promise((r) => setTimeout(r, 100))

      const canvas = await html2canvas(clone, {
        scale: 2,
        useCORS: false,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        width: clone.scrollWidth,
        height: clone.scrollHeight
      })

      document.body.removeChild(hiddenContainer)

      const link = document.createElement('a')
      link.download = `force-report-${viewingReport.id}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (downloadError) {
      console.error('Download error:', downloadError)
    }
  }

  const viewingBarcodeBars = buildBarcodeBars(viewingReport?.report_number || `UOF-${viewingReport?.id || '0000'}`)
  const viewingApprovalStatus = getApprovalStatusMeta(viewingReport?.approval_status)
  const previewIncidentLink = viewingReport?.related_incident_id
    ? `${viewingReport.related_incident_report_number || `IR-${viewingReport.related_incident_id}`}${viewingReport.related_incident_subject_name ? ` — ${viewingReport.related_incident_subject_name}` : ''}`
    : ''
  const previewArrestLink = viewingReport?.related_arrest_id
    ? `${viewingReport.related_arrest_report_number || `AR-${viewingReport.related_arrest_id}`}${viewingReport.related_arrest_suspect_name ? ` — ${viewingReport.related_arrest_suspect_name}` : ''}`
    : ''

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Güç Kullanım Raporları</h1>
            <p className="text-sm text-gray-400 mt-1">Toplam kayıt: {reports.length}</p>
          </div>
          {hasPermission(PERMISSIONS.CREATE_FORCE_REPORTS) && (
            <button onClick={() => navigate('/dashboard/reports/force/create')} className="btn btn-primary flex items-center justify-center space-x-2">
              <Plus className="w-5 h-5" />
              <span>Yeni Rapor</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mt-4 text-xs">
          <span className="px-3 py-1 rounded-full bg-slate-700 text-slate-200">Tümü: {reports.length}</span>
          <span className="px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300">Bekleyen: {reports.filter((r) => r.approval_status === 'pending').length}</span>
          <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-300">Onaylanan: {reports.filter((r) => r.approval_status === 'approved').length}</span>
          <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300">Reddedilen: {reports.filter((r) => r.approval_status === 'rejected').length}</span>
        </div>
      </div>

      {error && <div className="card bg-red-500/20 border border-red-500 text-red-300">{error}</div>}

      <div className="card overflow-x-auto border border-slate-700/70">
        <table className="table">
          <thead>
            <tr>
              <th>Rapor No</th>
              <th>Memur</th>
              <th>Güç Türleri</th>
              <th>Bağlantı</th>
              <th>Tarih</th>
              <th>Lokasyon</th>
              <th>Onay</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id}>
                <td>{report.report_number || `UOF-${report.id}`}</td>
                <td>{report.officer_badge ? `${report.officer_badge} — ` : ''}{report.officer_name || '-'}</td>
                <td className="max-w-[200px] truncate" title={formatForceSummary(report)}>{formatForceSummary(report)}</td>
                <td>{formatLinkSummary(report)}</td>
                <td>{report.incident_date ? new Date(report.incident_date).toLocaleDateString('tr-TR') : '-'}</td>
                <td>{report.location || '-'}</td>
                <td>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    report.approval_status === 'approved' ? 'bg-green-500/20 text-green-500' :
                    report.approval_status === 'rejected' ? 'bg-red-500/20 text-red-500' :
                    'bg-yellow-500/20 text-yellow-500'
                  }`}>
                    {report.approval_status === 'approved' ? 'Onaylandı' :
                     report.approval_status === 'rejected' ? 'Reddedildi' : 'Bekliyor'}
                  </span>
                </td>
                <td>
                  <div className="flex space-x-2">
                    <button onClick={() => handleView(report)} className="p-2 hover:bg-gray-700 rounded-lg" title="Görüntüle">
                      <Eye className="w-4 h-4" />
                    </button>
                    {canEditReport(report, 'force') && (
                      <button onClick={() => handleEdit(report)} className="p-2 hover:bg-gray-700 rounded-lg" title="Düzenle">
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {canApproveReport('force') && report.approval_status === 'pending' && (
                      <>
                        <button onClick={() => handleApprove(report.id, 'approved')} className="p-2 hover:bg-gray-700 rounded-lg text-green-500" title="Onayla">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleApprove(report.id, 'rejected')} className="p-2 hover:bg-gray-700 rounded-lg text-red-500" title="Reddet">
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {canDeleteReport('force') && (
                      <button onClick={() => handleDelete(report.id)} className="p-2 hover:bg-gray-700 rounded-lg text-red-500" title="Sil">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showViewModal && viewingReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white w-[210mm] min-h-[297mm] p-8 mx-4 shadow-2xl">
            <div ref={reportRef} className="text-gray-900">
              <div className="border border-gray-300 mb-3 p-2 text-[11px]">
                <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                  <img src={LAPD_LOGO_SRC} alt="LAPD" className="w-10 h-10 object-contain rounded-full border border-gray-300" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  <div>
                    <p className="font-bold text-sm leading-tight">LOS ANGELES POLICE DEPT.</p>
                    <p className="text-[10px] leading-tight">Kayıt Yönetim Sistemi | Güç Kullanım Raporu</p>
                    <p className="text-[9px] text-gray-600">RESMİ GÜÇ KULLANIM RAPORU (UOF)</p>
                  </div>
                  <div className="text-center min-w-[190px]">
                    <div className="h-3 mb-1 flex items-end justify-center overflow-hidden border border-gray-300">
                      {viewingBarcodeBars.map((bar) => (
                        <span key={bar.id} className="h-full" style={{ width: bar.wide ? '2px' : '1px', backgroundColor: bar.black ? '#111827' : 'transparent' }} />
                      ))}
                    </div>
                    <p className="text-[10px] font-semibold">UOF NO: {viewingReport.report_number || `UOF-${viewingReport.id}`}</p>
                    <p className="text-[10px] text-gray-500">{viewingReport.incident_date || '-'} {viewingReport.incident_time || ''}</p>
                  </div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. MEMUR BİLGİSİ</div>
                <div className="grid grid-cols-2 border-b border-gray-300 text-[10px]">
                  <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {viewingReport.officer_badge || '-'}</div>
                  <div className="p-2"><b>Ad Soyad:</b> {viewingReport.officer_name || '-'}</div>
                  <div className="border-r border-gray-300 p-2 border-t"><b>İstasyon:</b> {viewingReport.station || '-'}</div>
                  <div className="p-2 border-t"><b>Lokasyon:</b> {viewingReport.location || '-'}</div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. BAĞLANTILAR</div>
                {previewIncidentLink && (
                  <div className="border-b border-gray-300 p-2 bg-cyan-50 text-[10px]"><b>Bağlı Olay Raporu:</b> {previewIncidentLink}</div>
                )}
                {previewArrestLink && (
                  <div className="border-b border-gray-300 p-2 bg-amber-50 text-[10px]"><b>Bağlı Tutuklama Raporu:</b> {previewArrestLink}</div>
                )}
                <div className="grid grid-cols-2 text-[10px]">
                  <div className="border-r border-gray-300 p-2"><b>Kişi:</b> {viewingReport.subject_name || '-'}</div>
                  <div className="p-2"><b>ID:</b> {viewingReport.subject_citizen_id || '-'}</div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. KULLANILAN GÜÇ TÜRLERİ</div>
                <div className="p-2 space-y-1 text-[10px]">
                  {FORCE_TYPE_OPTIONS.map((option) => {
                    const checked = (viewingReport.force_types_parsed || []).includes(option.id)
                    return (
                      <div key={option.id} className="flex items-center gap-2">
                        <span className={`inline-block w-3 h-3 border border-gray-600 ${checked ? 'bg-slate-800' : 'bg-white'}`} />
                        <span className={checked ? 'font-semibold' : 'text-gray-400'}>{option.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="border border-gray-300 mb-3">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. GÜÇ KULLANIM GEREKÇESİ</div>
                <div className="p-2 min-h-[100px] whitespace-pre-wrap text-[10px] leading-relaxed">
                  {viewingReport.force_reason || 'Gerekçe girilmedi.'}
                  {viewingReport.notes && `\n\nEk Notlar:\n${viewingReport.notes}`}
                </div>
              </div>

              <div className="border border-gray-300 mb-3 p-2 text-[10px] flex items-center gap-2">
                <b>Onay:</b>
                <span className={`inline-flex px-2 py-0.5 rounded-full border ${viewingApprovalStatus.badgeClass}`}>{viewingApprovalStatus.label}</span>
              </div>

              <div className="grid grid-cols-2 gap-8 mt-8 pt-4 border-t border-gray-400 text-[10px]">
                <div>
                  <p className="font-semibold mb-6">MEMUR İMZASI</p>
                  <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                    <span className="signature-font text-xl">{viewingReport.officer_signature || viewingReport.officer_name}</span>
                  </div>
                </div>
                <div>
                  <p className="font-semibold mb-6">AMİR İMZASI</p>
                  <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                    <span className="signature-font text-xl">{viewingReport.supervisor_signature || ''}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex space-x-3 mt-8 pt-4 border-t border-gray-200">
              <button onClick={handleDownloadPNG} className="btn btn-primary flex items-center space-x-2">
                <Download className="w-4 h-4" />
                <span>PNG Olarak İndir</span>
              </button>
              <button onClick={() => setShowViewModal(false)} className="btn btn-secondary flex-1">Kapat</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ForceReports
