import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import html2canvas from 'html2canvas'
import { canEditReport, canDeleteReport, canApproveReport } from '../utils/ranks'
import { ArrowLeft, Check, Download, Edit2, Eye, Plus, Save, Trash2, X } from 'lucide-react'
import { PENAL_CODES as FALLBACK_PENAL_CODES } from '../data/penalCodes'
import { formatMoneyRange } from '../utils/chargeSummary'
import { VEHICLE_TYPE_OPTIONS, filterMarksForVehicleType, getVehicleTypeLabel } from '../data/vehicleDiagrams'
import VehicleInspectionDiagram from '../components/VehicleInspectionDiagram'

const parseJsonField = (value, fallback) => {
  if (!value) return fallback
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

const formatMoney = (value) => `$${Number(value || 0)}`

const makeCitationNumber = () => {
  const now = new Date()
  return `K${now.getFullYear()}${String(Math.floor(100000 + Math.random() * 900000)).slice(0, 6)}`
}

const initialFormData = () => ({
  citation_number: makeCitationNumber(),
  stop_location: '',
  stop_date: new Date().toISOString().slice(0, 10),
  stop_time: new Date().toTimeString().slice(0, 5),
  officer_name: '',
  officer_badge: '',
  officer_shift: '',
  division: '',
  vehicle_type: 'car',
  vehicle_plate: '',
  vehicle_year: '',
  vehicle_make: '',
  vehicle_model: '',
  vehicle_color: '',
  registration_status: 'VALID',
  driver_name: '',
  driver_license: '',
  license_status: 'VALID',
  primary_reason: '',
  diagram_marks: {},
  officer_notes: '',
  vehicle_condition: 'SERBEST',
  detention_outcome: 'YOK',
  fines: [],
  total_fine: 0,
  approval_status: 'pending'
})

const normalizeTrafficReport = (report) => {
  const vehicleType = report?.vehicle_type === 'motorcycle' ? 'motorcycle' : 'car'
  const rawMarks = parseJsonField(report.diagram_marks, {})
  return {
    ...report,
    vehicle_type: vehicleType,
    diagram_marks: filterMarksForVehicleType(rawMarks, vehicleType),
    fines: parseJsonField(report.fines, []),
    total_fine: Number(report.total_fine || 0)
  }
}

const buildKnownSuspects = (reports) => {
  if (!Array.isArray(reports)) return []

  const map = new Map()
  reports.forEach((report) => {
    const name = String(report?.suspect_name || '').trim()
    if (!name) return

    const citizen = String(report?.suspect_citizen_id || '').trim().toLowerCase()
    const key = `${name.toLowerCase()}::${citizen || 'unknown'}`
    const existing = map.get(key)
    const existingTs = existing ? new Date(existing.arrest_date || existing.created_at || 0).getTime() : -Infinity
    const currentTs = new Date(report.arrest_date || report.created_at || 0).getTime()

    if (!existing || currentTs >= existingTs) {
      map.set(key, report)
    }
  })

  return Array.from(map.values())
}

function TrafficReportSheet({ report }) {
  return (
    <div className="text-gray-900 text-[11px]">
      <div className="border border-gray-300 mb-3 p-2">
        <div className="grid grid-cols-[1fr_auto] gap-2 items-center">
          <div>
            <p className="font-bold text-sm leading-tight">LOS ANGELES POLICE DEPARTMENT</p>
            <p className="text-[10px] leading-tight">TRAFFIC ENFORCEMENT DIVISION | OFFICIAL TRAFFIC STOP & CITATION RECORD</p>
          </div>
          <div className="text-right">
            <p className="bg-black text-white px-2 py-1 text-[10px] font-semibold">TRAFFIC CITATION</p>
            <p className="font-bold text-sm mt-1">{report.citation_number || '-'}</p>
          </div>
        </div>
      </div>

      <div className="border border-gray-300 mb-2">
        <div className="bg-black text-white px-2 py-1 text-[10px] font-bold">1 - DURDURMA BİLGİSİ</div>
        <div className="grid grid-cols-2 border-b border-gray-300">
          <div className="border-r border-gray-300 p-2"><b>Konum:</b> {report.stop_location || '-'}</div>
          <div className="p-2"><b>Tarih/Saat:</b> {report.stop_date || '-'} {report.stop_time || ''}</div>
        </div>
        <div className="grid grid-cols-3">
          <div className="border-r border-gray-300 p-2"><b>Memur:</b> {report.officer_name || '-'}</div>
          <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {report.officer_badge || '-'}</div>
          <div className="p-2"><b>Birim:</b> {report.division || '-'}</div>
        </div>
      </div>

      <div className="border border-gray-300 mb-2">
        <div className="bg-black text-white px-2 py-1 text-[10px] font-bold">2 - ARAÇ / SÜRÜCÜ</div>
        <div className="grid grid-cols-6 border-b border-gray-300">
          <div className="border-r border-gray-300 p-2"><b>Araç Tipi:</b> {getVehicleTypeLabel(report.vehicle_type)}</div>
          <div className="border-r border-gray-300 p-2"><b>Plaka:</b> {report.vehicle_plate || '-'}</div>
          <div className="border-r border-gray-300 p-2"><b>Yıl:</b> {report.vehicle_year || '-'}</div>
          <div className="border-r border-gray-300 p-2"><b>Marka:</b> {report.vehicle_make || '-'}</div>
          <div className="border-r border-gray-300 p-2"><b>Model:</b> {report.vehicle_model || '-'}</div>
          <div className="p-2"><b>Renk:</b> {report.vehicle_color || '-'}</div>
        </div>
        <div className="grid grid-cols-3">
          <div className="border-r border-gray-300 p-2"><b>Sürücü:</b> {report.driver_name || '-'}</div>
          <div className="border-r border-gray-300 p-2"><b>Ehliyet:</b> {report.driver_license || '-'}</div>
          <div className="p-2"><b>Durum:</b> {report.license_status || '-'}</div>
        </div>
      </div>

      <div className="border border-gray-300 mb-2">
        <div className="bg-black text-white px-2 py-1 text-[10px] font-bold">3 - DURDURMA NEDENİ</div>
        <div className="p-2">{report.primary_reason || '-'}</div>
      </div>

      <div className="border border-gray-300 mb-2">
        <div className="bg-black text-white px-2 py-1 text-[10px] font-bold">
          4.1 - ARAÇ İNCELEME DİYAGRAMI ({getVehicleTypeLabel(report.vehicle_type)})
        </div>
        <div className="p-2">
          <VehicleInspectionDiagram
            vehicleType={report.vehicle_type || 'car'}
            marks={report.diagram_marks}
            readOnly
          />
        </div>
      </div>

      <div className="border border-gray-300 mb-2">
        <div className="bg-black text-white px-2 py-1 text-[10px] font-bold">5 - MEMUR SAHA NOTLARI</div>
        <div className="p-2 min-h-[70px] whitespace-pre-wrap">{report.officer_notes || '-'}</div>
      </div>

      <div className="border border-gray-300 mb-2">
        <div className="bg-black text-white px-2 py-1 text-[10px] font-bold">6 - KESİLEN CEZALAR</div>
        <div className="grid grid-cols-12 border-b border-gray-300 text-[10px] font-semibold bg-gray-100">
          <div className="col-span-3 p-1 border-r border-gray-300">KANUN / MADDE</div>
          <div className="col-span-7 p-1 border-r border-gray-300">SUÇ TANIMI</div>
          <div className="col-span-2 p-1">CEZA</div>
        </div>
        {(report.fines || []).length > 0 ? (
          report.fines.map((fine, index) => (
            <div key={`${fine.code}-${index}`} className="grid grid-cols-12 border-b border-gray-300">
              <div className="col-span-3 p-1 border-r border-gray-300">{fine.code || '-'}</div>
              <div className="col-span-7 p-1 border-r border-gray-300">{fine.title || '-'}</div>
              <div className="col-span-2 p-1">
                {fine.fine_min != null && fine.fine_max != null && fine.fine_min !== fine.fine_max
                  ? formatMoneyRange(fine.fine_min, fine.fine_max)
                  : formatMoney(fine.fine)}
              </div>
            </div>
          ))
        ) : (
          <div className="p-2 border-b border-gray-300">-</div>
        )}
        <div className="p-2 text-right font-semibold">TOPLAM CEZA: {formatMoney(report.total_fine)}</div>
      </div>
    </div>
  )
}

function TrafficReports() {
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  })()
  const [reports, setReports] = useState([])
  const [knownSuspects, setKnownSuspects] = useState([])
  const [showKnownDriverMatches, setShowKnownDriverMatches] = useState(false)
  const [formData, setFormData] = useState(initialFormData)
  const [previewData, setPreviewData] = useState(initialFormData)
  const [editingId, setEditingId] = useState(null)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [viewingReport, setViewingReport] = useState(null)
  const [activeBrush, setActiveBrush] = useState('damage')
  const [codeSearch, setCodeSearch] = useState('')
  const [penalCodes, setPenalCodes] = useState(FALLBACK_PENAL_CODES)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const editorRef = useRef(null)
  const modalRef = useRef(null)

  const totalFine = useMemo(() => (formData.fines || []).reduce((sum, row) => sum + Number(row.fine || 0), 0), [formData.fines])

  useEffect(() => {
    fetchReports()
    fetchKnownSuspects()
    fetchPenalCodes()
  }, [])

  const fetchPenalCodes = async () => {
    try {
      const response = await axios.get('/api/penal-codes')
      const codes = Array.isArray(response.data?.codes) ? response.data.codes : []
      if (codes.length > 0) {
        setPenalCodes(codes)
      }
    } catch (fetchError) {
      console.error('Traffic penal codes fetch error:', fetchError)
    }
  }

  useEffect(() => {
    setPreviewData({ ...formData, total_fine: totalFine })
  }, [formData, totalFine])

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/traffic-reports', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setReports(response.data.map(normalizeTrafficReport))
    } catch (fetchError) {
      console.error('Traffic fetch error:', fetchError)
    }
  }

  const fetchKnownSuspects = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/arrest-reports', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setKnownSuspects(buildKnownSuspects(response.data))
    } catch (fetchError) {
      console.error('Traffic suspect fetch error:', fetchError)
    }
  }

  const openCreateEditor = () => {
    const fresh = initialFormData()
    setEditingId(null)
    setFormData(fresh)
    setPreviewData(fresh)
    setShowKnownDriverMatches(false)
    setError('')
    setIsEditorOpen(true)
  }

  const openEditEditor = (report) => {
    const next = {
      ...initialFormData(),
      ...normalizeTrafficReport(report)
    }
    setEditingId(report.id)
    setFormData(next)
    setPreviewData(next)
    setShowKnownDriverMatches(false)
    setError('')
    setIsEditorOpen(true)
  }

  const openViewModal = (report) => {
    setViewingReport(normalizeTrafficReport(report))
    setShowViewModal(true)
  }

  const handleAddFine = (law) => {
    const fineMin = Number(law.fine_min) || 0
    const fineMax = Number(law.fine_max) || fineMin
    setFormData((prev) => ({
      ...prev,
      fines: [
        ...(prev.fines || []),
        {
          code: law.code,
          title: law.title,
          notes: law.notes || '',
          severity: Number(law.severity) || 3,
          fine_min: fineMin,
          fine_max: fineMax,
          fine: fineMin,
          points: Number(law.severity) || 0
        }
      ]
    }))
    setCodeSearch('')
  }

  const handleRemoveFine = (index) => {
    setFormData((prev) => ({
      ...prev,
      fines: (prev.fines || []).filter((_, i) => i !== index)
    }))
  }

  const handleSelectKnownDriver = (suspect) => {
    setFormData((prev) => ({
      ...prev,
      driver_name: suspect.suspect_name || prev.driver_name,
      driver_license: suspect.suspect_citizen_id || prev.driver_license,
      vehicle_plate: suspect.vehicle_plate || prev.vehicle_plate,
      vehicle_model: suspect.vehicle_description || prev.vehicle_model,
      stop_location: suspect.location || prev.stop_location
    }))

    setShowKnownDriverMatches(false)
  }

  const handleVehicleTypeChange = (nextType) => {
    setFormData((prev) => ({
      ...prev,
      vehicle_type: nextType,
      diagram_marks: filterMarksForVehicleType(prev.diagram_marks, nextType)
    }))
  }

  const handlePaintZone = (zoneId, mode) => {
    setFormData((prev) => {
      const currentMarks = parseJsonField(prev.diagram_marks, {})
      const nextMarks = { ...currentMarks }
      if (mode === 'erase') {
        delete nextMarks[zoneId]
      } else {
        nextMarks[zoneId] = activeBrush
      }
      return { ...prev, diagram_marks: nextMarks }
    })
  }

  const handleApprove = async (id, status) => {
    try {
      const token = localStorage.getItem('token')
      await axios.put(`/api/traffic-reports/${id}/approve`, { approval_status: status }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (approveError) {
      console.error('Traffic approve error:', approveError)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu trafik raporunu silmek istediğinizden emin misiniz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/traffic-reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchReports()
    } catch (deleteError) {
      console.error('Traffic delete error:', deleteError)
    }
  }

  const downloadRefAsPng = async (ref, fileName) => {
    if (!ref.current) return
    try {
      const hiddenContainer = document.createElement('div')
      hiddenContainer.style.position = 'fixed'
      hiddenContainer.style.left = '-9999px'
      hiddenContainer.style.top = '0'
      hiddenContainer.style.width = '210mm'
      hiddenContainer.style.zIndex = '-1'
      hiddenContainer.style.background = '#ffffff'
      document.body.appendChild(hiddenContainer)

      const clone = ref.current.cloneNode(true)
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
          } catch {}
        }
      }))

      await new Promise(r => setTimeout(r, 100))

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
      link.download = fileName
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  const handleApplyPreview = () => {
    setPreviewData({ ...formData, total_fine: totalFine })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      const token = localStorage.getItem('token')
      const payload = {
        ...formData,
        total_fine: totalFine,
        diagram_marks: JSON.stringify(formData.diagram_marks || {}),
        fines: JSON.stringify(formData.fines || [])
      }

      if (editingId) {
        await axios.put(`/api/traffic-reports/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } else {
        await axios.post('/api/traffic-reports', payload, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }

      setIsEditorOpen(false)
      setEditingId(null)
      fetchReports()
    } catch (submitError) {
      console.error('Traffic submit error:', submitError)
      setError(submitError.response?.data?.error || submitError.message || 'Bir hata oluştu')
    } finally {
      setIsSubmitting(false)
    }
  }

  const filteredCodes = penalCodes
    .filter((law) => {
      if (!codeSearch.trim()) return false
      const q = codeSearch.toLowerCase()
      return (
        law.code.toLowerCase().includes(q)
        || law.title.toLowerCase().includes(q)
        || String(law.notes || '').toLowerCase().includes(q)
      )
    })
    .slice(0, 8)

  const knownDriverMatches = showKnownDriverMatches && formData.driver_name.trim().length >= 2
    ? knownSuspects
      .filter((suspect) => String(suspect.suspect_name || '').toLowerCase().includes(formData.driver_name.trim().toLowerCase()))
      .slice(0, 6)
    : []

  if (isEditorOpen) {
    return (
      <div className="flex h-screen bg-gray-700">
        <aside className="w-[390px] bg-[#1f2933] h-screen overflow-y-auto border-r border-gray-600">
          <div className="p-4 border-b border-gray-600">
            <button onClick={() => setIsEditorOpen(false)} className="flex items-center space-x-2 text-gray-300 hover:text-white mb-3">
              <ArrowLeft className="w-4 h-4" />
              <span>Geri Dön</span>
            </button>
            <h1 className="text-teal-300 text-sm font-bold">{editingId ? 'TRAFFIC RAPOR DÜZENLEYİCİ' : 'TRAFFIC RAPOR OLUŞTURUCU'}</h1>
          </div>

          <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
            {error && <div className="bg-red-500/20 border border-red-500 text-red-300 p-2 rounded">{error}</div>}

            <div className="grid grid-cols-2 gap-2">
              <input className="input text-xs" placeholder="Tutanak No" value={formData.citation_number} onChange={(e) => setFormData((prev) => ({ ...prev, citation_number: e.target.value }))} />
              <button
                type="button"
                className="btn btn-secondary text-xs"
                onClick={() => setFormData((prev) => ({ ...prev, citation_number: makeCitationNumber() }))}
              >
                Tutanak Yenile
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input type="date" className="input text-xs" value={formData.stop_date} onChange={(e) => setFormData((prev) => ({ ...prev, stop_date: e.target.value }))} />
              <input type="time" className="input text-xs" value={formData.stop_time} onChange={(e) => setFormData((prev) => ({ ...prev, stop_time: e.target.value }))} />
            </div>

            <input className="input text-xs" placeholder="Durdurma lokasyonu" value={formData.stop_location} onChange={(e) => setFormData((prev) => ({ ...prev, stop_location: e.target.value }))} />

            <div className="border border-gray-600 rounded p-2 space-y-2 bg-gray-800/50">
              <label className="text-gray-300 font-semibold block">Araç Tipi (İnceleme Diyagramı)</label>
              <div className="grid grid-cols-2 gap-2">
                {VEHICLE_TYPE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`px-2 py-2 rounded text-[11px] border transition-colors ${
                      formData.vehicle_type === option.id
                        ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                        : 'border-gray-600 text-gray-300 hover:bg-gray-700'
                    }`}
                    onClick={() => handleVehicleTypeChange(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-gray-400">Tip değişince diyagram bölgesi yenilenir; işaretler sıfırlanır.</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input className="input text-xs" placeholder="Plaka" value={formData.vehicle_plate} onChange={(e) => setFormData((prev) => ({ ...prev, vehicle_plate: e.target.value.toUpperCase() }))} />
              <input className="input text-xs" placeholder="Yıl" value={formData.vehicle_year} onChange={(e) => setFormData((prev) => ({ ...prev, vehicle_year: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input className="input text-xs" placeholder="Marka" value={formData.vehicle_make} onChange={(e) => setFormData((prev) => ({ ...prev, vehicle_make: e.target.value }))} />
              <input className="input text-xs" placeholder="Model" value={formData.vehicle_model} onChange={(e) => setFormData((prev) => ({ ...prev, vehicle_model: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input className="input text-xs" placeholder="Renk" value={formData.vehicle_color} onChange={(e) => setFormData((prev) => ({ ...prev, vehicle_color: e.target.value }))} />
              <div className="relative">
                <input
                  className="input text-xs"
                  placeholder="Sürücü"
                  value={formData.driver_name}
                  onChange={(e) => {
                    const nextName = e.target.value
                    setFormData((prev) => ({ ...prev, driver_name: nextName }))
                    setShowKnownDriverMatches(Boolean(nextName.trim()))
                  }}
                  onFocus={() => {
                    if (formData.driver_name.trim().length >= 2) {
                      setShowKnownDriverMatches(true)
                    }
                  }}
                />

                {knownDriverMatches.length > 0 && (
                  <div className="absolute z-30 mt-1 w-full max-h-36 overflow-y-auto rounded border border-gray-600 bg-gray-800 shadow-xl">
                    {knownDriverMatches.map((suspect) => (
                      <button
                        key={`known-driver-${suspect.id}`}
                        type="button"
                        className="w-full text-left px-2 py-1.5 text-[11px] border-b border-gray-700 last:border-b-0 hover:bg-gray-700"
                        onClick={() => handleSelectKnownDriver(suspect)}
                      >
                        <p className="text-white">{suspect.suspect_name || '-'}</p>
                        <p className="text-gray-400">ID: {suspect.suspect_citizen_id || '-'} | Plaka: {suspect.vehicle_plate || '-'}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input className="input text-xs" placeholder="Ehliyet No" value={formData.driver_license} onChange={(e) => setFormData((prev) => ({ ...prev, driver_license: e.target.value }))} />
              <input className="input text-xs" placeholder="Durdurma Nedeni" value={formData.primary_reason} onChange={(e) => setFormData((prev) => ({ ...prev, primary_reason: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input className="input text-xs" placeholder="Memur Adı" value={formData.officer_name} onChange={(e) => setFormData((prev) => ({ ...prev, officer_name: e.target.value }))} />
              <input className="input text-xs" placeholder="Rozet" value={formData.officer_badge} onChange={(e) => setFormData((prev) => ({ ...prev, officer_badge: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-1">
              <input className="input text-xs" placeholder="Birim" value={formData.division} onChange={(e) => setFormData((prev) => ({ ...prev, division: e.target.value }))} />
            </div>

            <textarea className="input text-xs" rows="3" placeholder="Saha notları" value={formData.officer_notes} onChange={(e) => setFormData((prev) => ({ ...prev, officer_notes: e.target.value }))} />

            <div className="border border-gray-600 rounded p-2 space-y-2 bg-gray-800/60">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveBrush('damage')}
                  className={`px-2 py-1 rounded text-[11px] border ${activeBrush === 'damage' ? 'border-white text-white' : 'border-gray-500 text-gray-300'}`}
                  style={{ backgroundColor: '#dc262633' }}
                >
                  Hasar
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBrush('illegal_mod')}
                  className={`px-2 py-1 rounded text-[11px] border ${activeBrush === 'illegal_mod' ? 'border-white text-white' : 'border-gray-500 text-gray-300'}`}
                  style={{ backgroundColor: '#f59e0b33' }}
                >
                  Illegal Modifiye
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBrush('inspect')}
                  className={`px-2 py-1 rounded text-[11px] border ${activeBrush === 'inspect' ? 'border-white text-white' : 'border-gray-500 text-gray-300'}`}
                  style={{ backgroundColor: '#3b82f633' }}
                >
                  İnceleme
                </button>
              </div>
              <p className="text-[10px] text-gray-300">Sol tık: boya, sağ tık: sil.</p>
              <VehicleInspectionDiagram
                vehicleType={formData.vehicle_type || 'car'}
                marks={formData.diagram_marks}
                onPaint={handlePaintZone}
              />
            </div>

            <div className="space-y-2 border-t border-gray-600 pt-3">
              <input className="input text-xs" placeholder="Ceza kanunu ara" value={codeSearch} onChange={(e) => setCodeSearch(e.target.value)} />
              {filteredCodes.map((law) => (
                <button
                  key={law.code}
                  type="button"
                  className="w-full text-left px-2 py-1 text-[11px] rounded bg-gray-700 hover:bg-gray-600"
                  onClick={() => handleAddFine(law)}
                >
                  {law.code} - {law.title} ({formatMoneyRange(law.fine_min, law.fine_max)})
                </button>
              ))}

              {(formData.fines || []).map((fine, index) => (
                <div key={`${fine.code}-${index}`} className="flex items-center justify-between bg-gray-700 rounded px-2 py-1 text-[11px]">
                  <span>
                    {fine.code} - {fine.title} (
                    {fine.fine_min != null && fine.fine_max != null && fine.fine_min !== fine.fine_max
                      ? formatMoneyRange(fine.fine_min, fine.fine_max)
                      : formatMoney(fine.fine)}
                    )
                  </span>
                  <button type="button" className="text-red-300 hover:text-red-200" onClick={() => handleRemoveFine(index)}>
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <p className="text-right font-semibold text-gray-200">Toplam Ceza: {formatMoney(totalFine)}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs" onClick={handleApplyPreview}>Uygula</button>
              <button type="submit" disabled={isSubmitting} className="btn btn-primary text-xs flex items-center justify-center gap-1">
                <Save className="w-3 h-3" />
                <span>{isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary text-xs"
                onClick={() => downloadRefAsPng(editorRef, `${previewData.citation_number || 'traffic-citation'}.png`)}
              >
                PNG
              </button>
            </div>
          </form>
        </aside>

        <main className="flex-1 p-6 overflow-y-auto">
          <div className="flex justify-center">
            <div ref={editorRef} className="bg-white w-[210mm] min-h-[297mm] p-6 shadow-2xl">
              <TrafficReportSheet report={{ ...previewData, total_fine: totalFine }} />
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Trafik Raporlaması</h1>
          <p className="text-sm text-gray-400 mt-1">Tutuklama raporu ile aynı editör yapısında trafik tutanağı sistemi</p>
        </div>
        <button onClick={openCreateEditor} className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          <span>Yeni Trafik Raporu</span>
        </button>
      </div>

      <div className="card overflow-x-auto border border-slate-700/70">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Tutanak No</th>
              <th>Plaka</th>
              <th>Sürücü</th>
              <th>Tarih</th>
              <th>Toplam Ceza</th>
              <th>Onay</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id}>
                <td>#{report.id}</td>
                <td>{report.citation_number || '-'}</td>
                <td>{report.vehicle_plate || '-'}</td>
                <td>{report.driver_name || '-'}</td>
                <td>{report.stop_date || '-'}</td>
                <td>{formatMoney(report.total_fine)}</td>
                <td>{report.approval_status === 'approved' ? 'Onaylandı' : report.approval_status === 'rejected' ? 'Reddedildi' : 'Bekliyor'}</td>
                <td>
                  <div className="flex gap-2">
                    <button onClick={() => openViewModal(report)} className="p-2 hover:bg-gray-700 rounded-lg" title="Görüntüle">
                      <Eye className="w-4 h-4" />
                    </button>
                    {canEditReport(report, 'traffic') && (
                      <button onClick={() => openEditEditor(report)} className="p-2 hover:bg-gray-700 rounded-lg" title="Düzenle">
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {canApproveReport('traffic') && report.approval_status === 'pending' && (
                      <>
                        <button onClick={() => handleApprove(report.id, 'approved')} className="p-2 hover:bg-gray-700 rounded-lg text-green-500" title="Onayla">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleApprove(report.id, 'rejected')} className="p-2 hover:bg-gray-700 rounded-lg text-red-500" title="Reddet">
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {canDeleteReport('traffic') && (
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
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-[210mm] min-h-[297mm] p-6 text-gray-900">
            <div ref={modalRef}>
              <TrafficReportSheet report={viewingReport} />
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={() => downloadRefAsPng(modalRef, `${viewingReport.citation_number || 'traffic-citation'}.png`)}
                className="btn btn-primary flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>PNG İndir</span>
              </button>
              <button onClick={() => setShowViewModal(false)} className="btn btn-secondary">Kapat</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TrafficReports
