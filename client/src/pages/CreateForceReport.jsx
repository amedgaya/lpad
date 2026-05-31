import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { canApproveReport } from '../utils/ranks'
import { ArrowLeft, Download, Save } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import html2canvas from 'html2canvas'
import { FORCE_TYPE_OPTIONS, getForceTypeLabels, parseForceTypes } from '../data/forceTypes'

const makeReportNumber = () => {
  const now = new Date()
  return `UOF-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`
}

const todayDate = () => new Date().toISOString().split('T')[0]
const nowTime = () => new Date().toTimeString().slice(0, 5)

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

const LAPD_LOGO_SRC = '/lapd.png'

const parseInvolvedPersons = (value, fallback = {}) => {
  if (value) {
    try {
      const parsed = typeof value === 'string' ? JSON.parse(value) : value
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((person) => ({
          name: person.name || person.suspect_name || '',
          citizen_id: person.citizen_id || person.suspect_citizen_id || ''
        }))
      }
    } catch {}
  }
  if (fallback.suspect_name || fallback.suspect_citizen_id) {
    return [{
      name: fallback.suspect_name || '',
      citizen_id: fallback.suspect_citizen_id || ''
    }]
  }
  return []
}

const initialFormData = () => ({
  report_number: makeReportNumber(),
  incident_date: todayDate(),
  incident_time: nowTime(),
  location: '',
  station: '[20] OLYMPIC STATION',
  officer_badge: '',
  officer_name: '',
  subject_name: '',
  subject_citizen_id: '',
  force_reason: '',
  force_types: [],
  notes: '',
  incident_linked: false,
  related_incident_id: '',
  related_incident_report_number: '',
  related_incident_subject_name: '',
  arrest_linked: false,
  related_arrest_id: '',
  related_arrest_report_number: '',
  related_arrest_suspect_name: '',
  officer_signature: '',
  supervisor_signature: '',
  approval_status: 'pending'
})

function CreateForceReport() {
  const { id } = useParams()
  const isEditMode = Boolean(id)
  const navigate = useNavigate()
  const reportRef = useRef(null)
  const [personnel, setPersonnel] = useState([])
  const [incidentReports, setIncidentReports] = useState([])
  const [arrestReports, setArrestReports] = useState([])
  const [formData, setFormData] = useState(initialFormData)
  const [previewData, setPreviewData] = useState(initialFormData)
  const [usePersonnelList, setUsePersonnelList] = useState(true)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const token = localStorage.getItem('token')
        const headers = { Authorization: `Bearer ${token}` }
        const [personnelRes, incidentRes, arrestRes] = await Promise.all([
          axios.get('/api/personnel', { headers }),
          axios.get('/api/incident-reports', { headers }).catch(() => ({ data: [] })),
          axios.get('/api/arrest-reports', { headers }).catch(() => ({ data: [] }))
        ])
        setPersonnel(personnelRes.data || [])
        setIncidentReports(incidentRes.data || [])
        setArrestReports(arrestRes.data || [])
      } catch (fetchError) {
        console.error('Fetch initial data error:', fetchError)
      }
    }
    fetchInitial()
  }, [])

  useEffect(() => {
    setPreviewData(formData)
  }, [formData])

  useEffect(() => {
    if (!isEditMode) return
    const fetchReport = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get(`/api/force-reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const report = response.data
        const loaded = {
          ...initialFormData(),
          report_number: report.report_number || makeReportNumber(),
          incident_date: report.incident_date ? String(report.incident_date).slice(0, 10) : todayDate(),
          incident_time: report.incident_time || nowTime(),
          location: report.location || '',
          station: report.station || '[20] OLYMPIC STATION',
          officer_badge: report.officer_badge || '',
          officer_name: report.officer_name || '',
          subject_name: report.subject_name || '',
          subject_citizen_id: report.subject_citizen_id || '',
          force_reason: report.force_reason || '',
          force_types: parseForceTypes(report.force_types),
          notes: report.notes || '',
          incident_linked: Boolean(report.related_incident_id),
          related_incident_id: report.related_incident_id ? String(report.related_incident_id) : '',
          related_incident_report_number: report.related_incident_report_number || '',
          related_incident_subject_name: report.related_incident_subject_name || '',
          arrest_linked: Boolean(report.related_arrest_id),
          related_arrest_id: report.related_arrest_id ? String(report.related_arrest_id) : '',
          related_arrest_report_number: report.related_arrest_report_number || '',
          related_arrest_suspect_name: report.related_arrest_suspect_name || '',
          officer_signature: report.officer_signature || '',
          supervisor_signature: report.supervisor_signature || '',
          approval_status: report.approval_status || 'pending'
        }
        setFormData(loaded)
        setPreviewData(loaded)
      } catch (fetchError) {
        console.error('Fetch report error:', fetchError)
        setError('Rapor yüklenemedi')
      }
    }
    fetchReport()
  }, [id, isEditMode])

  const updateField = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }

      if (field === 'incident_linked') {
        if (value) {
          next.arrest_linked = false
          next.related_arrest_id = ''
          next.related_arrest_report_number = ''
          next.related_arrest_suspect_name = ''
        } else {
          next.related_incident_id = ''
          next.related_incident_report_number = ''
          next.related_incident_subject_name = ''
        }
      }

      if (field === 'arrest_linked') {
        if (value) {
          next.incident_linked = false
          next.related_incident_id = ''
          next.related_incident_report_number = ''
          next.related_incident_subject_name = ''
        } else {
          next.related_arrest_id = ''
          next.related_arrest_report_number = ''
          next.related_arrest_suspect_name = ''
        }
      }

      if (field === 'related_incident_id') {
        const selected = incidentReports.find((entry) => String(entry.id) === String(value))
        const firstPerson = selected ? parseInvolvedPersons(selected.involved_persons, selected)[0] : null
        next.related_incident_report_number = selected?.report_number || (selected ? `IR-${selected.id}` : '')
        next.related_incident_subject_name = selected?.suspect_name || firstPerson?.name || selected?.title || ''
      }

      if (field === 'related_arrest_id') {
        const selected = arrestReports.find((entry) => String(entry.id) === String(value))
        next.related_arrest_report_number = selected?.report_number || (selected ? `AR-${selected.id}` : '')
        next.related_arrest_suspect_name = selected?.suspect_name || ''
      }

      return next
    })
  }

  const handleBadgeSelect = (badgeNumber) => {
    const person = personnel.find((entry) => entry.badge_number === badgeNumber)
    setFormData((prev) => ({
      ...prev,
      officer_badge: badgeNumber,
      officer_name: person ? person.name : prev.officer_name
    }))
  }

  const toggleForceType = (typeId) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.force_types) ? prev.force_types : []
      const exists = current.includes(typeId)
      return {
        ...prev,
        force_types: exists ? current.filter((id) => id !== typeId) : [...current, typeId]
      }
    })
  }

  const formatIncidentLabel = (report) => {
    const number = report.report_number || `IR-${report.id}`
    const firstPerson = parseInvolvedPersons(report.involved_persons, report)[0]
    const name = report.suspect_name || firstPerson?.name || report.title || 'İsimsiz'
    return `${number} — ${name}`
  }

  const handleApplyPreview = () => setPreviewData({ ...formData })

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
      link.download = `${previewData.report_number || 'force-report'}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (downloadError) {
      console.error('Download error:', downloadError)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!formData.officer_name.trim()) {
      setError('Memur adı zorunludur')
      return
    }
    if (!formData.force_reason.trim()) {
      setError('Güç kullanım gerekçesi zorunludur')
      return
    }
    if (!formData.force_types?.length) {
      setError('En az bir güç kullanım türü seçin')
      return
    }
    if (formData.incident_linked && !formData.related_incident_id) {
      setError('Olay raporu işaretlendi. Lütfen ilgili olay raporunu seçin.')
      return
    }
    if (formData.arrest_linked && !formData.related_arrest_id) {
      setError('Tutuklama raporu işaretlendi. Lütfen ilgili tutuklama raporunu seçin.')
      return
    }

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('token')
      const payload = {
        ...formData,
        force_types: JSON.stringify(formData.force_types || []),
        related_incident_id: formData.incident_linked ? formData.related_incident_id : null,
        related_arrest_id: formData.arrest_linked ? formData.related_arrest_id : null
      }

      await axios({
        method: isEditMode ? 'put' : 'post',
        url: isEditMode ? `/api/force-reports/${id}` : '/api/force-reports',
        data: payload,
        headers: { Authorization: `Bearer ${token}` }
      })

      navigate('/dashboard/reports/force')
    } catch (submitError) {
      console.error('Submit error:', submitError)
      setError(submitError.response?.data?.error || submitError.message || 'Bir hata oluştu')
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedForceLabels = getForceTypeLabels(previewData.force_types)
  const barcodeBars = buildBarcodeBars(previewData.report_number)
  const previewApprovalStatus = getApprovalStatusMeta(previewData.approval_status)
  const previewIncidentLink = previewData.incident_linked && previewData.related_incident_id
    ? `${previewData.related_incident_report_number || `IR-${previewData.related_incident_id}`}${previewData.related_incident_subject_name ? ` — ${previewData.related_incident_subject_name}` : ''}`
    : ''
  const previewArrestLink = previewData.arrest_linked && previewData.related_arrest_id
    ? `${previewData.related_arrest_report_number || `AR-${previewData.related_arrest_id}`}${previewData.related_arrest_suspect_name ? ` — ${previewData.related_arrest_suspect_name}` : ''}`
    : ''

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-gray-700 rounded-xl overflow-hidden border border-gray-600">
      <aside className="w-[390px] bg-[#1f2933] overflow-y-auto border-r border-gray-600">
        <div className="p-4 border-b border-gray-600">
          <button
            onClick={() => navigate('/dashboard/reports/force')}
            className="flex items-center space-x-2 text-gray-300 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Geri Dön</span>
          </button>
          <h1 className="text-teal-300 text-sm font-bold">
            {isEditMode ? 'GÜÇ KULLANIM RAPOR DÜZENLEYİCİ' : 'GÜÇ KULLANIM RAPOR OLUŞTURUCU'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          {error && <div className="bg-red-500/20 border border-red-500 text-red-300 p-2 rounded">{error}</div>}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Rapor No</label>
              <input className="input text-xs" value={formData.report_number} readOnly />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                className="btn btn-secondary w-full text-xs"
                onClick={() => setFormData((prev) => ({ ...prev, report_number: makeReportNumber() }))}
              >
                Yenile
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Tarih</label>
              <input type="date" className="input text-xs" value={formData.incident_date} onChange={(e) => updateField('incident_date', e.target.value)} />
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Saat</label>
              <input type="time" className="input text-xs" value={formData.incident_time} onChange={(e) => updateField('incident_time', e.target.value)} />
            </div>
          </div>

          <input className="input text-xs" placeholder="Olay yeri / Lokasyon" value={formData.location} onChange={(e) => updateField('location', e.target.value)} />

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <label className="text-yellow-300 font-semibold">Memur Bilgisi</label>
            <div className="flex items-center space-x-2">
              <input
                id="usePersonnelList"
                type="checkbox"
                checked={usePersonnelList}
                onChange={(e) => setUsePersonnelList(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="usePersonnelList" className="text-gray-300">Personel listesinden seç</label>
            </div>

            {usePersonnelList ? (
              <select
                className="input text-xs"
                value={formData.officer_badge}
                onChange={(e) => handleBadgeSelect(e.target.value)}
                required
              >
                <option value="">Memur Rozeti Seç</option>
                {personnel.map((person) => (
                  <option key={person.id} value={person.badge_number}>
                    {person.badge_number} — {person.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="input text-xs"
                placeholder="Rozet No"
                value={formData.officer_badge}
                onChange={(e) => updateField('officer_badge', e.target.value)}
                required
              />
            )}

            <input
              className="input text-xs"
              placeholder="Memur Adı Soyadı"
              value={formData.officer_name}
              readOnly={usePersonnelList}
              onChange={(e) => updateField('officer_name', e.target.value)}
              required
            />
            <input className="input text-xs" placeholder="İstasyon" value={formData.station} onChange={(e) => updateField('station', e.target.value)} />
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <label className="text-yellow-300 font-semibold">Bağlantılar</label>

            <div className="space-y-2 rounded border border-gray-600 p-2 bg-gray-800/40">
              <div className="flex items-center space-x-2">
                <input
                  id="incidentLinked"
                  type="checkbox"
                  checked={formData.incident_linked}
                  onChange={(e) => updateField('incident_linked', e.target.checked)}
                  className="w-4 h-4"
                  disabled={formData.arrest_linked}
                />
                <label htmlFor="incidentLinked" className="text-gray-300">Olay Raporuna bağlı</label>
              </div>
              {formData.incident_linked && (
                <select
                  className="input text-xs"
                  value={formData.related_incident_id}
                  onChange={(e) => updateField('related_incident_id', e.target.value)}
                  required
                >
                  <option value="">Olay raporu seçin</option>
                  {incidentReports.map((report) => (
                    <option key={report.id} value={report.id}>{formatIncidentLabel(report)}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2 rounded border border-gray-600 p-2 bg-gray-800/40">
              <div className="flex items-center space-x-2">
                <input
                  id="arrestLinked"
                  type="checkbox"
                  checked={formData.arrest_linked}
                  onChange={(e) => updateField('arrest_linked', e.target.checked)}
                  className="w-4 h-4"
                  disabled={formData.incident_linked}
                />
                <label htmlFor="arrestLinked" className="text-gray-300">Tutuklama Raporuna bağlı</label>
              </div>
              {formData.arrest_linked && (
                <select
                  className="input text-xs"
                  value={formData.related_arrest_id}
                  onChange={(e) => updateField('related_arrest_id', e.target.value)}
                  required
                >
                  <option value="">Tutuklama raporu seçin</option>
                  {arrestReports.map((report) => (
                    <option key={report.id} value={report.id}>
                      {(report.report_number || `AR-${report.id}`)} — {report.suspect_name || 'İsimsiz'}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input className="input text-xs" placeholder="Müdahale edilen kişi (opsiyonel)" value={formData.subject_name} onChange={(e) => updateField('subject_name', e.target.value)} />
            <input className="input text-xs" placeholder="Kişi ID (opsiyonel)" value={formData.subject_citizen_id} onChange={(e) => updateField('subject_citizen_id', e.target.value)} />
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <label className="text-yellow-300 font-semibold">Kullanılan Güç Türleri</label>
            <div className="space-y-2">
              {FORCE_TYPE_OPTIONS.map((option) => (
                <label key={option.id} className="flex items-start gap-2 text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 mt-0.5"
                    checked={(formData.force_types || []).includes(option.id)}
                    onChange={() => toggleForceType(option.id)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Güç Kullanım Gerekçesi</label>
            <textarea
              className="input text-xs"
              rows="4"
              placeholder="Neden güç kullanıldı, olayın gelişimi..."
              value={formData.force_reason}
              onChange={(e) => updateField('force_reason', e.target.value)}
              required
            />
          </div>

          <textarea className="input text-xs" rows="2" placeholder="Ek notlar" value={formData.notes} onChange={(e) => updateField('notes', e.target.value)} />

          <input className="input text-xs" placeholder="Memur imzası" value={formData.officer_signature} onChange={(e) => updateField('officer_signature', e.target.value)} />
          <input className="input text-xs" placeholder="Amir imzası" value={formData.supervisor_signature} onChange={(e) => updateField('supervisor_signature', e.target.value)} />

          <div className="grid grid-cols-3 gap-2 pt-2">
            <button type="button" className="btn btn-secondary text-xs" onClick={handleApplyPreview}>Uygula</button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary text-xs flex items-center justify-center gap-1">
              <Save className="w-3 h-3" />
              <span>{isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}</span>
            </button>
            <button type="button" className="btn btn-secondary text-xs flex items-center justify-center gap-1" onClick={handleDownloadPNG}>
              <Download className="w-3 h-3" />
              PNG
            </button>
          </div>

          {isEditMode && canApproveReport('force') && (
            <select className="input text-xs" value={formData.approval_status} onChange={(e) => updateField('approval_status', e.target.value)}>
              <option value="pending">Beklemede</option>
              <option value="approved">Onaylandı</option>
              <option value="rejected">Reddedildi</option>
            </select>
          )}
        </form>
      </aside>

      <main className="flex-1 p-6 overflow-y-auto">
        <div className="flex justify-center">
          <div ref={reportRef} className="bg-white w-[210mm] min-h-[297mm] p-6 shadow-2xl text-gray-900">
            <div className="border border-gray-300 mb-3 p-2">
              <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                <img src={LAPD_LOGO_SRC} alt="LAPD" className="w-10 h-10 object-contain rounded-full border border-gray-300" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                <div>
                  <p className="font-bold text-sm leading-tight">LOS ANGELES POLICE DEPT.</p>
                  <p className="text-[10px] leading-tight">Kayıt Yönetim Sistemi | Güç Kullanım Raporu</p>
                  <p className="text-[9px] text-gray-600">RESMİ GÜÇ KULLANIM RAPORU (UOF)</p>
                </div>
                <div className="text-center min-w-[190px]">
                  <div className="h-3 mb-1 flex items-end justify-center overflow-hidden border border-gray-300">
                    {barcodeBars.map((bar) => (
                      <span key={bar.id} className="h-full" style={{ width: bar.wide ? '2px' : '1px', backgroundColor: bar.black ? '#111827' : 'transparent' }} />
                    ))}
                  </div>
                  <p className="text-[10px] font-semibold">UOF NO: {previewData.report_number}</p>
                  <p className="text-[10px] text-gray-500">{previewData.incident_date} {previewData.incident_time}</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. MEMUR BİLGİSİ</div>
              <div className="grid grid-cols-2 border-b border-gray-300 text-[10px]">
                <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {previewData.officer_badge || '-'}</div>
                <div className="p-2"><b>Ad Soyad:</b> {previewData.officer_name || '-'}</div>
                <div className="border-r border-gray-300 p-2 border-t"><b>İstasyon:</b> {previewData.station || '-'}</div>
                <div className="p-2 border-t"><b>Lokasyon:</b> {previewData.location || '-'}</div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. BAĞLANTILAR & MÜDAHALE EDİLEN KİŞİ</div>
              {previewIncidentLink && (
                <div className="border-b border-gray-300 p-2 bg-cyan-50 text-[10px]"><b>Bağlı Olay Raporu:</b> {previewIncidentLink}</div>
              )}
              {previewArrestLink && (
                <div className="border-b border-gray-300 p-2 bg-amber-50 text-[10px]"><b>Bağlı Tutuklama Raporu:</b> {previewArrestLink}</div>
              )}
              <div className="grid grid-cols-2 border-b border-gray-300 text-[10px]">
                <div className="border-r border-gray-300 p-2"><b>Kişi:</b> {previewData.subject_name || '-'}</div>
                <div className="p-2"><b>ID:</b> {previewData.subject_citizen_id || '-'}</div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. KULLANILAN GÜÇ TÜRLERİ</div>
              <div className="p-2 space-y-1 text-[10px]">
                {FORCE_TYPE_OPTIONS.map((option) => {
                  const checked = (previewData.force_types || []).includes(option.id)
                  return (
                    <div key={option.id} className="flex items-center gap-2">
                      <span className={`inline-block w-3 h-3 border border-gray-600 ${checked ? 'bg-slate-800' : 'bg-white'}`} />
                      <span className={checked ? 'font-semibold text-slate-900' : 'text-gray-400'}>{option.label}</span>
                    </div>
                  )
                })}
                {selectedForceLabels.length === 0 && <p className="text-gray-400">Seçim yapılmadı.</p>}
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. GÜÇ KULLANIM GEREKÇESİ</div>
              <div className="p-2 min-h-[100px] whitespace-pre-wrap text-[10px] leading-relaxed">
                {previewData.force_reason || 'Gerekçe girilmedi.'}
                {previewData.notes && `\n\nEk Notlar:\n${previewData.notes}`}
              </div>
            </div>

            {isEditMode && (
              <div className="border border-gray-300 mb-3 p-2 text-[10px]">
                <b>Onay:</b>{' '}
                <span className={`inline-flex px-2 py-0.5 rounded-full border ${previewApprovalStatus.badgeClass}`}>{previewApprovalStatus.label}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-8 mt-8 pt-4 border-t border-gray-400 text-[10px]">
              <div>
                <p className="font-semibold mb-6">MEMUR İMZASI</p>
                <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                  <span className="signature-font text-xl">{previewData.officer_signature || previewData.officer_name}</span>
                </div>
              </div>
              <div>
                <p className="font-semibold mb-6">AMİR İMZASI</p>
                <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                  <span className="signature-font text-xl">{previewData.supervisor_signature || ''}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default CreateForceReport
