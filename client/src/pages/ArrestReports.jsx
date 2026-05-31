import { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { canEditReport, canDeleteReport, canApproveReport } from '../utils/ranks'
import { Plus, Edit2, Trash2, Download, Check, X, FileText, Eye } from 'lucide-react'
import html2canvas from 'html2canvas'
import { useNavigate } from 'react-router-dom'
import ChargeSummarySection from '../components/ChargeSummarySection'

const parseArrayField = (value) => {
  if (!value) return []
  if (Array.isArray(value)) return value
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const parseChargesField = (value) => {
  if (!value) return []
  if (Array.isArray(value)) return value
  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) return parsed
  } catch {
    return String(value)
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => ({ code: `MANUAL-${index + 1}`, title: line, notes: '' }))
  }
  return []
}

const formatChargesSummary = (value) => {
  const rows = parseChargesField(value)
  if (!rows.length) return '-'
  return rows.slice(0, 2).map((row) => row.code || row.title).join(', ')
}

const parseSeizedItems = (value) => {
  if (!value) return []
  if (Array.isArray(value)) return value

  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) return parsed
  } catch {
    return String(value)
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((item) => ({ item, serial: 'N/A', quantity: '1', image_url: '' }))
  }

  return []
}

const buildBarcodeBars = (text) => {
  const source = String(text || 'AR-0000')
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

const LAPD_LOGO_SRC = '/lapd.png'

function ArrestReports() {
  const navigate = useNavigate()
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  })()
  const [reports, setReports] = useState([])
  const [personnel, setPersonnel] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [viewingReport, setViewingReport] = useState(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    suspect_name: '',
    suspect_citizen_id: '',
    charges: '',
    officer_badge: '',
    location: '',
    notes: '',
    incident_details: '',
    arresting_officer_signature: '',
    approving_officer_signature: '',
    mugshot_url: '',
    seized_items: '',
    approval_status: 'pending'
  })
  const reportRef = useRef(null)
  const [penalCodes, setPenalCodes] = useState([])

  useEffect(() => {
    fetchReports()
    fetchPersonnel()
    axios.get('/api/penal-codes')
      .then((response) => {
        const codes = Array.isArray(response.data?.codes) ? response.data.codes : []
        setPenalCodes(codes)
      })
      .catch((fetchError) => console.error('Penal codes fetch error:', fetchError))
  }, [])

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/arrest-reports', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setReports(response.data)
    } catch (error) {
      console.error('Fetch error:', error)
    }
  }

  const fetchPersonnel = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/personnel', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPersonnel(response.data)
    } catch (error) {
      console.error('Fetch error:', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const token = localStorage.getItem('token')
      if (editingId) {
        await axios.put(`/api/arrest-reports/${editingId}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } else {
        await axios.post('/api/arrest-reports', formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
      setShowModal(false)
      setEditingId(null)
      setFormData({ suspect_name: '', suspect_citizen_id: '', charges: '', officer_badge: '', location: '', notes: '', incident_details: '', arresting_officer_signature: '', approving_officer_signature: '', mugshot_url: '', seized_items: '', approval_status: 'pending' })
      fetchReports()
    } catch (error) {
      console.error('Submit error:', error)
      setError(error.response?.data?.error || error.message || 'Bir hata oluştu')
    }
  }

  const handleEdit = (report) => {
    navigate(`/dashboard/arrest-reports/create/${report.id}`)
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu raporu silmek istediğinizden emin misiniz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/arrest-reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (error) {
      console.error('Delete error:', error)
    }
  }

  const handleView = async (report) => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`/api/arrest-reports/${report.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const fullReport = response.data

      setViewingReport({
        ...fullReport,
        fingerprint_urls: parseArrayField(fullReport.fingerprint_urls),
        seized_items_parsed: parseSeizedItems(fullReport.seized_items),
        charges_parsed: parseChargesField(fullReport.charges)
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
      await axios.put(`/api/arrest-reports/${id}/approve`, { approval_status: status }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (error) {
      console.error('Approve error:', error)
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

      const images = clone.querySelectorAll('img')
      await Promise.all(Array.from(images).map(async (img) => {
        const src = img.src
        if (!src || src.startsWith('data:')) return
        try {
          const response = await fetch(src)
          const blob = await response.blob()
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result)
            reader.onerror = reject
            reader.readAsDataURL(blob)
          })
          img.src = dataUrl
          img.crossOrigin = ''
        } catch {
          // If fetch fails (e.g. CORS), draw to an offscreen canvas as fallback
          try {
            const proxyImg = new Image()
            proxyImg.crossOrigin = 'anonymous'
            await new Promise((res, rej) => {
              proxyImg.onload = res
              proxyImg.onerror = rej
              proxyImg.src = src
            })
            const c = document.createElement('canvas')
            c.width = proxyImg.naturalWidth || 200
            c.height = proxyImg.naturalHeight || 200
            const ctx = c.getContext('2d')
            ctx.drawImage(proxyImg, 0, 0)
            img.src = c.toDataURL('image/png')
            img.crossOrigin = ''
          } catch {
            // Leave original if both fail
          }
        }
      }))

      // 3. Small delay to let browser finish layout
      await new Promise(r => setTimeout(r, 100))

      // 4. Capture the clone
      const canvas = await html2canvas(clone, {
        scale: 2,
        useCORS: false,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        width: clone.scrollWidth,
        height: clone.scrollHeight
      })

      // 5. Cleanup
      document.body.removeChild(hiddenContainer)

      const link = document.createElement('a')
      link.download = `arrest-report-${viewingReport.id}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  const handleAddNew = () => {
    navigate('/dashboard/arrest-reports/create')
  }

  const viewingChargeRows = parseChargesField(viewingReport?.charges)
  const viewingBarcodeBars = buildBarcodeBars(viewingReport?.report_number || `AR-${viewingReport?.id || '0000'}`)
  const viewingNarrative = [viewingReport?.incident_details, viewingReport?.notes]
    .filter(Boolean)
    .join('\n\n')
  const viewingApprovalStatus = getApprovalStatusMeta(viewingReport?.approval_status)

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Tutuklama Raporları</h1>
            <p className="text-sm text-gray-400 mt-1">Toplam kayıt: {reports.length}</p>
          </div>
          <button onClick={handleAddNew} className="btn btn-primary flex items-center justify-center space-x-2">
            <Plus className="w-5 h-5" />
            <span>Yeni Rapor</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-4 text-xs">
          <span className="px-3 py-1 rounded-full bg-slate-700 text-slate-200">Tümü: {reports.length}</span>
          <span className="px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300">Bekleyen: {reports.filter(r => r.approval_status === 'pending').length}</span>
          <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-300">Onaylanan: {reports.filter(r => r.approval_status === 'approved').length}</span>
          <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300">Reddedilen: {reports.filter(r => r.approval_status === 'rejected').length}</span>
        </div>
      </div>

      <div className="card overflow-x-auto border border-slate-700/70">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Şüpheli</th>
                <th>Vatandaş ID</th>
                <th>Plaka</th>
                <th>Suçlamalar</th>
                <th>Memur Rozeti</th>
                <th>Tarih</th>
                <th>Lokasyon</th>
                <th>Onay</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>#{report.id}</td>
                  <td>{report.suspect_name}</td>
                  <td>{report.suspect_citizen_id || '-'}</td>
                  <td>{report.vehicle_plate || '-'}</td>
                  <td>{formatChargesSummary(report.charges)}</td>
                  <td>{report.officer_badge}</td>
                  <td>{new Date(report.arrest_date).toLocaleDateString('tr-TR')}</td>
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
                      {canEditReport(report, 'arrest') && (
                        <button onClick={() => handleEdit(report)} className="p-2 hover:bg-gray-700 rounded-lg" title="Düzenle">
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {canApproveReport('arrest') && report.approval_status === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(report.id, 'approved')} className="p-2 hover:bg-gray-700 rounded-lg text-green-500" title="Onayla">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleApprove(report.id, 'rejected')} className="p-2 hover:bg-gray-700 rounded-lg text-red-500" title="Reddet">
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {canDeleteReport('arrest') && (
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

      {/* Rapor Ekleme/Düzenleme Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">
              {editingId ? 'Tutuklama Raporu Düzenle' : 'Yeni Tutuklama Raporu'}
            </h2>
            {error && (
              <div className="bg-red-500/20 border border-red-500 text-red-500 px-4 py-2 rounded-lg mb-4">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Şüpheli İsmi</label>
                <input
                  type="text"
                  value={formData.suspect_name}
                  onChange={(e) => setFormData({ ...formData, suspect_name: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Vatandaş ID</label>
                <input
                  type="text"
                  value={formData.suspect_citizen_id}
                  onChange={(e) => setFormData({ ...formData, suspect_citizen_id: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Suçlamalar</label>
                <textarea
                  value={formData.charges}
                  onChange={(e) => setFormData({ ...formData, charges: e.target.value })}
                  className="input"
                  rows="3"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Memur Rozet No</label>
                <select
                  value={formData.officer_badge}
                  onChange={(e) => setFormData({ ...formData, officer_badge: e.target.value })}
                  className="input"
                  required
                >
                  <option value="">Seçin</option>
                  {personnel.map((person) => (
                    <option key={person.id} value={person.badge_number}>
                      {person.badge_number} - {person.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Lokasyon</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Notlar</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input"
                  rows="3"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Olay Detayları (İlişkili Olay Raporu)</label>
                <textarea
                  value={formData.incident_details}
                  onChange={(e) => setFormData({ ...formData, incident_details: e.target.value })}
                  className="input"
                  rows="4"
                  placeholder="Tutuklamaya neden olan olayın detayları..."
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button type="submit" className="btn btn-primary flex-1">
                  {editingId ? 'Güncelle' : 'Kaydet'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  İptal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rapor Görüntüleme Modal (A4 Formatında) */}
      {showViewModal && viewingReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white w-[210mm] min-h-[297mm] p-8 mx-4 shadow-2xl">
            <div ref={reportRef} className="text-gray-900">
              <div className="border border-gray-300 mb-3 p-2 text-[11px]">
                <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                  <img
                    src={LAPD_LOGO_SRC}
                    alt="LAPD"
                    className="w-10 h-10 object-contain rounded-full border border-gray-300"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                  <div>
                    <p className="font-bold text-sm leading-tight">LOS ANGELES POLICE DEPT.</p>
                    <p className="text-[10px] leading-tight">Kayıt Yönetim Sistemi | Kayıt ve Kanıt Raporu</p>
                    <p className="text-[9px] text-gray-600">RESMİ TUTUKLAMA VE KANIT RAPORU</p>
                  </div>
                  <div className="text-center min-w-[190px]">
                    <div className="h-3 mb-1 flex items-end justify-center overflow-hidden border border-gray-300">
                      {viewingBarcodeBars.map((bar) => (
                        <span
                          key={bar.id}
                          className="h-full"
                          style={{
                            width: bar.wide ? '2px' : '1px',
                            backgroundColor: bar.black ? '#111827' : 'transparent'
                          }}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] font-semibold">OLAY NO: {viewingReport.report_number || `AR-${viewingReport.id}`}</p>
                    <p className="text-[10px] text-gray-500">{viewingReport.arrest_date || '-'} {viewingReport.arrest_time || ''}</p>
                  </div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. KİŞİ KİMLİK TESPİTİ</div>
                <div className="grid grid-cols-2 gap-2 p-2 border-b border-gray-300">
                  <div className="border border-gray-300 p-1 h-[185px] flex items-center justify-center">
                    {viewingReport.mugshot_url ? (
                      <div className="w-full h-full">
                        <img
                          src={viewingReport.mugshot_url}
                          alt="Mugshot"
                          className="w-full h-[164px] object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                        <p className="text-center text-[9px] pt-1 tracking-wide">SİSTEMSEL FOTOĞRAF</p>
                      </div>
                    ) : (
                      <span className="text-gray-400">MUGSHOT BEKLENİYOR</span>
                    )}
                  </div>
                  <div className="border border-gray-300 p-1 h-[185px]">
                    <p className="text-center text-[10px] font-semibold mb-1">ON PARMAK İZİ SINIFLANDIRMASI</p>
                    <div className="grid grid-cols-5 gap-1">
                      {(viewingReport.fingerprint_urls || []).map((url, index) => (
                        <img key={index} src={url} alt={`Fingerprint ${index + 1}`} className="w-full h-[60px] object-contain border border-gray-200" />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Ad Soyad:</b> {viewingReport.suspect_name || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Doğum:</b> {viewingReport.birth_date || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Yaş:</b> {viewingReport.age || '-'}</div>
                  <div className="p-2"><b>ID:</b> {viewingReport.suspect_citizen_id || '-'}</div>
                </div>
                <div className="grid grid-cols-5 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Telefon:</b> {viewingReport.phone || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Cinsiyet:</b> {viewingReport.gender || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Irk:</b> {viewingReport.race || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Boy:</b> {viewingReport.height || '-'}</div>
                  <div className="p-2"><b>Kilo:</b> {viewingReport.weight || '-'}</div>
                </div>
                <div className="grid grid-cols-4">
                  <div className="border-r border-gray-300 p-2"><b>Göz:</b> {viewingReport.eye_color || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Saç:</b> {viewingReport.hair_color || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Meslek:</b> {viewingReport.occupation || '-'}</div>
                  <div className="p-2"><b>Adres:</b> {viewingReport.location || '-'}</div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. TUTUKLAMA BİLGİSİ</div>
                <div className="grid grid-cols-4 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Saat:</b> {viewingReport.arrest_time || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>İstasyon:</b> {viewingReport.station || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {viewingReport.officer_badge || '-'}</div>
                  <div className="p-2"><b>Memur:</b> {viewingReport.officer_name || '-'}</div>
                </div>
                <div className="grid grid-cols-2 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>İşaret / Dövme:</b> {viewingReport.marks || '-'}</div>
                  <div className="p-2 flex items-center gap-2">
                    <b>Onay Durumu:</b>
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${viewingApprovalStatus.badgeClass}`}>
                      {viewingApprovalStatus.label}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Araç Kullanımı:</b> {viewingReport.vehicle_involved === 'yes' ? 'Var' : 'Yok'}</div>
                  <div className="p-2"><b>Plaka / Araç:</b> {viewingReport.vehicle_involved === 'yes' ? `${viewingReport.vehicle_plate || '-'} ${viewingReport.vehicle_description ? `(${viewingReport.vehicle_description})` : ''}` : '-'}</div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. SUÇLAMALAR / MADDALAR</div>
                <ChargeSummarySection charges={viewingChargeRows} penalCodes={penalCodes} />
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. EL KONULANLAR / KANITLAR</div>
                <div className="p-2 space-y-1">
                  {viewingReport.seized_items_parsed?.length ? (
                    viewingReport.seized_items_parsed.map((item, index) => (
                      <div key={`${item.item}-${index}`} className="border border-gray-300">
                        <div className="grid grid-cols-12">
                          <div className="col-span-6 p-1 border-r border-gray-300">{item.item || '-'}</div>
                          <div className="col-span-4 p-1 border-r border-gray-300">{item.serial || 'N/A'}</div>
                          <div className="col-span-2 p-1">{item.quantity || '1'}</div>
                        </div>
                        {item.image_url && (
                          <div className="p-1 border-t border-gray-300">
                            <img src={item.image_url} alt={`Evidence ${index + 1}`} className="w-20 h-20 object-cover border border-gray-300" />
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400">Kanıt eklenmedi.</p>
                  )}
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">5. MEMURUN AÇIKLAMASI</div>
                <div className="p-2 min-h-[120px] whitespace-pre-wrap leading-relaxed">
                  {viewingNarrative || 'Açıklama girilmedi.'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mt-8 pt-4 border-t border-gray-400 text-[11px]">
                <div>
                  <p className="text-[10px] font-semibold mb-6">TUTUKLAYAN MEMUR İMZASI</p>
                  <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                    <span className="signature-font text-xl">{viewingReport.arresting_officer_signature || ''}</span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold mb-6">ONAYLAYAN AMİR İMZASI</p>
                  <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                    <span className="signature-font text-xl">{viewingReport.approving_officer_signature || ''}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2 border-t border-gray-300 flex items-center justify-between text-[9px] text-gray-600">
                <p>{viewingReport.arrest_date || '-'} {viewingReport.arrest_time || ''}</p>
                <img
                  src={LAPD_LOGO_SRC}
                  alt="LAPD Stamp"
                  className="w-14 h-14 object-contain opacity-70"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
                <p>{viewingReport.report_number || `AR-${viewingReport.id}`}</p>
              </div>
            </div>
            {/* Butonlar */}
            <div className="flex space-x-3 mt-8 pt-4 border-t border-gray-200">
              <button
                onClick={handleDownloadPNG}
                className="btn btn-primary flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>PNG Olarak İndir</span>
              </button>
              <button
                onClick={() => setShowViewModal(false)}
                className="btn btn-secondary flex-1"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ArrestReports
