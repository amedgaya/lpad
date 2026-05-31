import { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { canEditReport, canDeleteReport, canApproveReport, hasPermission, PERMISSIONS } from '../utils/ranks'
import { Plus, Edit2, Trash2, Download, Check, X, Eye } from 'lucide-react'
import html2canvas from 'html2canvas'
import { useNavigate } from 'react-router-dom'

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

const createBlankPerson = () => ({
  name: '',
  citizen_id: '',
  occupation: '',
  address: ''
})

const parseInvolvedPersons = (value, fallback = {}) => {
  if (value) {
    try {
      const parsed = typeof value === 'string' ? JSON.parse(value) : value
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((person) => ({
          name: person.name || person.suspect_name || '',
          citizen_id: person.citizen_id || person.suspect_citizen_id || '',
          occupation: person.occupation || '',
          address: person.address || person.location || ''
        }))
      }
    } catch {}
  }

  if (fallback.suspect_name || fallback.suspect_citizen_id || fallback.occupation || fallback.location) {
    return [{
      name: fallback.suspect_name || '',
      citizen_id: fallback.suspect_citizen_id || '',
      occupation: fallback.occupation || '',
      address: fallback.location || ''
    }]
  }

  return [createBlankPerson()]
}

const formatPersonsSummary = (report) => {
  const persons = parseInvolvedPersons(report.involved_persons, report)
  const names = persons.map((person) => person.name).filter(Boolean)
  if (!names.length) return '-'
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ')
}

const buildBarcodeBars = (text) => {
  const source = String(text || 'IR-0000')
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

function StatementReports() {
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
      const response = await axios.get('/api/statement-reports', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setReports(response.data)
    } catch (error) {
      console.error('Fetch error:', error)
    }
  }

  const handleEdit = (report) => {
    navigate(`/dashboard/reports/statements/create/${report.id}`)
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu raporu silmek istediğinizden emin misiniz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/statement-reports/${id}`, {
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
      const response = await axios.get(`/api/statement-reports/${report.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const fullReport = response.data

      setViewingReport({
        ...fullReport,
        seized_items_parsed: parseSeizedItems(fullReport.seized_items),
        involved_persons_parsed: parseInvolvedPersons(fullReport.involved_persons, fullReport)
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
      await axios.put(`/api/statement-reports/${id}/approve`, { approval_status: status }, {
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
      // 1. Create a hidden clone outside the modal to avoid transform/position issues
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

      // 2. Convert all images to data URLs so html2canvas can render them reliably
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
      link.download = `statement-report-${viewingReport.id}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  const handleAddNew = () => {
    navigate('/dashboard/reports/statements/create')
  }

  const viewingBarcodeBars = buildBarcodeBars(viewingReport?.report_number || `SR-${viewingReport?.id || '0000'}`)
  const viewingNarrative = [viewingReport?.statement_text, viewingReport?.notes]
    .filter(Boolean)
    .join('\n\n')
  const viewingApprovalStatus = getApprovalStatusMeta(viewingReport?.approval_status)

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">İfade Raporları</h1>
            <p className="text-sm text-gray-400 mt-1">Toplam kayıt: {reports.length}</p>
          </div>
          {hasPermission(PERMISSIONS.CREATE_STATEMENT_REPORTS) && (
            <button onClick={handleAddNew} className="btn btn-primary flex items-center justify-center space-x-2">
              <Plus className="w-5 h-5" />
              <span>Yeni Rapor</span>
            </button>
          )}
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
                <th>İlgili Şahıslar</th>
                <th>İlk ID</th>
                <th>Plaka</th>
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
                  <td>{formatPersonsSummary(report)}</td>
                  <td>{parseInvolvedPersons(report.involved_persons, report)[0]?.citizen_id || '-'}</td>
                  <td>{report.vehicle_plate || '-'}</td>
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
                      {canEditReport(report, 'statement') && (
                        <button onClick={() => handleEdit(report)} className="p-2 hover:bg-gray-700 rounded-lg" title="Düzenle">
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {canApproveReport('statement') && report.approval_status === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(report.id, 'approved')} className="p-2 hover:bg-gray-700 rounded-lg text-green-500" title="Onayla">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleApprove(report.id, 'rejected')} className="p-2 hover:bg-gray-700 rounded-lg text-red-500" title="Reddet">
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {canDeleteReport('statement') && (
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
                    <p className="text-[9px] text-gray-600">RESMİ İFADE RAPORU</p>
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
                    <p className="text-[10px] font-semibold">İFADE NO: {viewingReport.report_number || `SR-${viewingReport.id}`}</p>
                    <p className="text-[10px] text-gray-500">{viewingReport.arrest_date || '-'} {viewingReport.arrest_time || ''}</p>
                  </div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. İFADE VEREN / ŞAHISLAR</div>
                <div className="grid grid-cols-12 border-b border-gray-300 text-[10px] font-semibold bg-gray-100">
                  <div className="col-span-1 p-1 border-r border-gray-300">#</div>
                  <div className="col-span-3 p-1 border-r border-gray-300">İSİM SOYİSİM</div>
                  <div className="col-span-2 p-1 border-r border-gray-300">ID</div>
                  <div className="col-span-2 p-1 border-r border-gray-300">MESLEK</div>
                  <div className="col-span-4 p-1">ADRES</div>
                </div>
                {(viewingReport.involved_persons_parsed || [createBlankPerson()]).map((person, index) => (
                  <div key={`view-person-${index}`} className="grid grid-cols-12 border-b border-gray-300">
                    <div className="col-span-1 p-1 border-r border-gray-300">{index + 1}</div>
                    <div className="col-span-3 p-1 border-r border-gray-300">{person.name || '-'}</div>
                    <div className="col-span-2 p-1 border-r border-gray-300">{person.citizen_id || '-'}</div>
                    <div className="col-span-2 p-1 border-r border-gray-300">{person.occupation || '-'}</div>
                    <div className="col-span-4 p-1">{person.address || '-'}</div>
                  </div>
                ))}
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. İFADE BİLGİSİ</div>
                <div className="grid grid-cols-4 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Saat:</b> {viewingReport.arrest_time || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>İstasyon:</b> {viewingReport.station || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {viewingReport.officer_badge || '-'}</div>
                  <div className="p-2"><b>Memur:</b> {viewingReport.officer_name || '-'}</div>
                </div>
                <div className="border-b border-gray-300 p-2 flex items-center gap-2">
                  <b>Onay Durumu:</b>
                  <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${viewingApprovalStatus.badgeClass}`}>
                    {viewingApprovalStatus.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Araç Kullanımı:</b> {viewingReport.vehicle_involved === 'yes' ? 'Var' : 'Yok'}</div>
                  <div className="p-2"><b>Plaka / Araç:</b> {viewingReport.vehicle_involved === 'yes' ? `${viewingReport.vehicle_plate || '-'} ${viewingReport.vehicle_description ? `(${viewingReport.vehicle_description})` : ''}` : '-'}</div>
                </div>
                {viewingReport.matched_arrest_id && (
                  <div className="border-b border-gray-300 p-2 bg-amber-50">
                    <b>Tutuklu Profil Eşleşmesi:</b>{' '}
                    {viewingReport.matched_arrest_report_number || `AR-${viewingReport.matched_arrest_id}`}
                    {viewingReport.matched_arrest_suspect_name ? ` — ${viewingReport.matched_arrest_suspect_name}` : ''}
                  </div>
                )}
                {viewingReport.related_incident_id && (
                  <div className="border-b border-gray-300 p-2 bg-cyan-50">
                    <b>İlgili Olay Raporu:</b>{' '}
                    {viewingReport.related_incident_report_number || `IR-${viewingReport.related_incident_id}`}
                    {viewingReport.related_incident_suspect_name ? ` — ${viewingReport.related_incident_suspect_name}` : ''}
                  </div>
                )}
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. EL KONULANLAR / KANITLAR</div>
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
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. İFADE METNİ</div>
                <div className="p-2 min-h-[120px] whitespace-pre-wrap leading-relaxed">
                  {viewingNarrative || 'İfade metni girilmedi.'}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-8 pt-4 border-t border-gray-400 text-[11px]">
                <div>
                  <p className="text-[10px] font-semibold mb-6">İFADEYİ VEREN KİŞİ</p>
                  <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                    <span className="signature-font text-xl">
                      {viewingReport.statement_giver_signature || viewingReport.involved_persons_parsed?.[0]?.name || ''}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold mb-6">ALAN KİŞİ</p>
                  <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                    <span className="signature-font text-xl">
                      {viewingReport.receiving_officer_signature || viewingReport.arresting_officer_signature || viewingReport.officer_name || ''}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold mb-6">ONAYLAYAN KİŞİ</p>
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
                <p>{viewingReport.report_number || `IR-${viewingReport.id}`}</p>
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

export default StatementReports


