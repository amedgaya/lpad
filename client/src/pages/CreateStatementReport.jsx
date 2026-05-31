import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { canApproveReport } from '../utils/ranks'
import { ArrowLeft, Download, Plus, Save, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import html2canvas from 'html2canvas'
import { buildKnownSuspects, filterKnownSuspectMatches } from '../utils/knownSuspects'

const makeReportNumber = () => {
  const now = new Date()
  return `SR-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`
}

const todayDate = () => new Date().toISOString().split('T')[0]
const nowTime = () => new Date().toTimeString().slice(0, 5)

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

const parseSeizedItems = (value) => {
  const parsed = parseArrayField(value)
  if (parsed.length > 0) {
    return parsed.map((item) => ({
      item: item.item || '',
      serial: item.serial || 'N/A',
      quantity: item.quantity || '1',
      image_url: item.image_url || ''
    }))
  }

  if (typeof value === 'string' && value.trim()) {
    return value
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

const buildBarcodeBars = (text) => {
  const source = String(text || 'SR-0000')
  const bits = source
    .split('')
    .flatMap((char) => char.charCodeAt(0).toString(2).padStart(8, '0').split(''))

  return bits.map((bit, index) => ({
    id: index,
    black: bit === '1',
    wide: (index + source.length) % 5 === 0
  }))
}

const LA_NEIGHBORHOODS = [
  { name: 'Hollywood', zipCodes: ['90028', '90038'] },
  { name: 'Downtown', zipCodes: ['90012', '90013', '90014'] },
  { name: 'Koreatown', zipCodes: ['90005', '90010', '90020'] },
  { name: 'Echo Park', zipCodes: ['90026'] },
  { name: 'Silver Lake', zipCodes: ['90026', '90039'] },
  { name: 'Westlake', zipCodes: ['90057'] },
  { name: 'Venice', zipCodes: ['90291'] },
  { name: 'Westwood', zipCodes: ['90024'] },
  { name: 'Beverly Grove', zipCodes: ['90048'] },
  { name: 'North Hollywood', zipCodes: ['91601', '91605', '91606'] },
  { name: 'Boyle Heights', zipCodes: ['90033'] },
  { name: 'Chinatown', zipCodes: ['90012'] }
]

const LA_STREET_NAMES = [
  'Sunset Blvd',
  'Hollywood Blvd',
  'Wilshire Blvd',
  'Melrose Ave',
  'Vermont Ave',
  'Figueroa St',
  'Alvarado St',
  'Normandie Ave',
  'Pico Blvd',
  'Olympic Blvd',
  'Santa Monica Blvd',
  'La Brea Ave'
]

const pickRandom = (items) => items[Math.floor(Math.random() * items.length)]

const generateRandomLaAddress = () => {
  const neighborhood = pickRandom(LA_NEIGHBORHOODS)
  const zipCode = pickRandom(neighborhood.zipCodes)
  const streetName = pickRandom(LA_STREET_NAMES)
  const streetNumber = Math.floor(100 + Math.random() * 9800)

  return `${streetNumber} ${streetName}, ${neighborhood.name}, Los Angeles, CA ${zipCode}`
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

const initialFormData = () => ({
  report_number: makeReportNumber(),
  arrest_date: todayDate(),
  arrest_time: nowTime(),
  involved_persons: [createBlankPerson()],
  suspect_name: '',
  suspect_citizen_id: '',
  birth_date: '',
  age: '',
  phone: '',
  gender: '',
  race: '',
  height: '',
  weight: '',
  eye_color: '',
  hair_color: '',
  location: '',
  occupation: '',
  charges: [],
  notes: '',
  statement_text: '',
  officer_badge: '',
  officer_name: '',
  station: '[20] OLYMPIC STATION',
  vehicle_involved: 'no',
  vehicle_plate: '',
  vehicle_description: '',
  seized_items: [],
  statement_giver_signature: '',
  receiving_officer_signature: '',
  approving_officer_signature: '',
  approval_status: 'pending',
  statement_role: 'witness',
  matched_arrest_id: '',
  matched_arrest_report_number: '',
  incident_linked: false,
  related_incident_id: '',
  related_incident_report_number: '',
  related_incident_suspect_name: ''
})

function CreateStatementReport() {
  const { id } = useParams()
  const isEditMode = Boolean(id)
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  })()
  const navigate = useNavigate()
  const reportRef = useRef(null)
  const [personnel, setPersonnel] = useState([])
  const [knownSuspects, setKnownSuspects] = useState([])
  const [incidentReports, setIncidentReports] = useState([])
  const [formData, setFormData] = useState(initialFormData)
  const [previewData, setPreviewData] = useState(initialFormData)
  const [usePersonnelList, setUsePersonnelList] = useState(true)
  const [seizedDraft, setSeizedDraft] = useState({ item: '', serial: 'N/A', quantity: '1', image_url: '' })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showKnownSuspectMatches, setShowKnownSuspectMatches] = useState(false)

  useEffect(() => {
    const fetchPersonnel = async () => {
      try {
        const token = localStorage.getItem('token')
        const headers = { Authorization: `Bearer ${token}` }
        const [personnelResponse, arrestReportsForMatch, incidentReportsResponse] = await Promise.all([
          axios.get('/api/personnel', { headers }),
          axios.get('/api/arrest-reports', { headers }).catch(() => ({ data: [] })),
          axios.get('/api/incident-reports', { headers }).catch(() => ({ data: [] }))
        ])
        setPersonnel(personnelResponse.data)
        setKnownSuspects(buildKnownSuspects(arrestReportsForMatch.data || []))
        setIncidentReports(incidentReportsResponse.data || [])
      } catch (fetchError) {
        console.error('Fetch personnel error:', fetchError)
      }
    }

    fetchPersonnel()
  }, [])

  useEffect(() => {
    setPreviewData(formData)
  }, [formData])

  useEffect(() => {
    if (!isEditMode) return

    const fetchReport = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get(`/api/statement-reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })

        const report = response.data
        const seizedItems = parseSeizedItems(report.seized_items)
        const involvedPersons = parseInvolvedPersons(report.involved_persons, report)
        const firstPerson = involvedPersons[0] || createBlankPerson()

        const loadedData = {
          ...initialFormData(),
          report_number: report.report_number || makeReportNumber(),
          arrest_date: report.arrest_date ? String(report.arrest_date).slice(0, 10) : todayDate(),
          arrest_time: report.arrest_time || nowTime(),
          involved_persons: involvedPersons,
          suspect_name: firstPerson.name,
          suspect_citizen_id: firstPerson.citizen_id,
          birth_date: report.birth_date || '',
          age: report.age || '',
          phone: report.phone || '',
          gender: report.gender || '',
          race: report.race || '',
          height: report.height || '',
          weight: report.weight || '',
          eye_color: report.eye_color || '',
          hair_color: report.hair_color || '',
          location: firstPerson.address,
          occupation: firstPerson.occupation,
          charges: [],
          notes: report.notes || '',
          officer_badge: report.officer_badge || '',
          officer_name: report.officer_name || '',
          station: report.station || '[20] OLYMPIC STATION',
          vehicle_involved: report.vehicle_involved || 'no',
          vehicle_plate: report.vehicle_plate || '',
          vehicle_description: report.vehicle_description || '',
          seized_items: seizedItems,
          statement_giver_signature: report.statement_giver_signature || firstPerson.name || '',
          receiving_officer_signature: report.receiving_officer_signature || report.arresting_officer_signature || report.officer_name || '',
          approving_officer_signature: report.approving_officer_signature || '',
          approval_status: report.approval_status || 'pending',
          statement_role: report.statement_role || 'witness',
          statement_text: report.statement_text || report.incident_details || '',
          matched_arrest_id: report.matched_arrest_id ? String(report.matched_arrest_id) : '',
          matched_arrest_report_number: report.matched_arrest_report_number || '',
          incident_linked: Boolean(report.related_incident_id),
          related_incident_id: report.related_incident_id ? String(report.related_incident_id) : '',
          related_incident_report_number: report.related_incident_report_number || '',
          related_incident_suspect_name: report.related_incident_suspect_name || report.related_incident_title || ''
        }

        setFormData(loadedData)
        setPreviewData(loadedData)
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

      if (field === 'vehicle_involved' && value !== 'yes') {
        next.vehicle_plate = ''
        next.vehicle_description = ''
      }

      if (field === 'incident_linked' && !value) {
        next.related_incident_id = ''
        next.related_incident_report_number = ''
        next.related_incident_suspect_name = ''
      }

      if (field === 'related_incident_id') {
        const selected = incidentReports.find((entry) => String(entry.id) === String(value))
        next.related_incident_report_number = selected?.report_number || (selected ? `IR-${selected.id}` : '')
        const firstPerson = selected ? parseInvolvedPersons(selected.involved_persons, selected)[0] : null
        next.related_incident_suspect_name = selected?.suspect_name || firstPerson?.name || selected?.title || ''
      }

      return next
    })
  }

  const handleBadgeSelect = (badgeNumber) => {
    const person = personnel.find((entry) => entry.badge_number === badgeNumber)
    setFormData((prev) => ({
      ...prev,
      officer_badge: badgeNumber,
      officer_name: person ? person.name : ''
    }))
  }

  const syncPrimaryPersonFields = (persons) => {
    const firstPerson = persons[0] || createBlankPerson()
    return {
      involved_persons: persons,
      suspect_name: firstPerson.name,
      suspect_citizen_id: firstPerson.citizen_id,
      occupation: firstPerson.occupation,
      location: firstPerson.address
    }
  }

  const handlePersonChange = (index, field, value) => {
    setFormData((prev) => {
      const persons = prev.involved_persons.map((person, personIndex) => (
        personIndex === index ? { ...person, [field]: value } : person
      ))
      return { ...prev, ...syncPrimaryPersonFields(persons) }
    })
  }

  const handleAddPerson = () => {
    setFormData((prev) => {
      const persons = [...prev.involved_persons, createBlankPerson()]
      return { ...prev, ...syncPrimaryPersonFields(persons) }
    })
  }

  const handleRemovePerson = (index) => {
    setFormData((prev) => {
      const persons = prev.involved_persons.filter((_, personIndex) => personIndex !== index)
      return { ...prev, ...syncPrimaryPersonFields(persons.length ? persons : [createBlankPerson()]) }
    })
  }

  const handleSelectKnownSuspect = (suspect) => {
    const person = {
      name: suspect.suspect_name || '',
      citizen_id: suspect.suspect_citizen_id || '',
      occupation: suspect.occupation || '',
      address: suspect.location || ''
    }

    setFormData((prev) => ({
      ...prev,
      ...syncPrimaryPersonFields([person]),
      birth_date: suspect.birth_date ? String(suspect.birth_date).slice(0, 10) : prev.birth_date,
      age: suspect.age || prev.age,
      phone: suspect.phone || prev.phone,
      gender: suspect.gender || prev.gender,
      race: suspect.race || prev.race,
      height: suspect.height || prev.height,
      weight: suspect.weight || prev.weight,
      eye_color: suspect.eye_color || prev.eye_color,
      hair_color: suspect.hair_color || prev.hair_color,
      marks: suspect.marks || prev.marks,
      vehicle_involved: suspect.vehicle_involved || prev.vehicle_involved,
      vehicle_plate: suspect.vehicle_plate || prev.vehicle_plate,
      vehicle_description: suspect.vehicle_description || prev.vehicle_description,
      mugshot_url: suspect.mugshot_url || prev.mugshot_url,
      matched_arrest_id: suspect.id ? String(suspect.id) : '',
      matched_arrest_report_number: suspect.report_number || `AR-${suspect.id}`
    }))
    setShowKnownSuspectMatches(false)
  }

  const handleAddSeizedItem = () => {
    if (!seizedDraft.item.trim()) return

    setFormData((prev) => ({
      ...prev,
      seized_items: [
        ...prev.seized_items,
        {
          item: seizedDraft.item.trim(),
          serial: seizedDraft.serial.trim() || 'N/A',
          quantity: seizedDraft.quantity.trim() || '1',
          image_url: seizedDraft.image_url.trim() || ''
        }
      ]
    }))
    setSeizedDraft({ item: '', serial: 'N/A', quantity: '1', image_url: '' })
  }

  const handleRemoveSeizedItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      seized_items: prev.seized_items.filter((_, itemIndex) => itemIndex !== index)
    }))
  }

  const handleApplyPreview = () => {
    setPreviewData({ ...formData })
  }

  const handleEvidenceFileUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSeizedDraft((prev) => ({ ...prev, image_url: reader.result }))
      }
    }
    reader.readAsDataURL(file)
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
      link.download = `${previewData.report_number || 'statement-report'}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (downloadError) {
      console.error('Download error:', downloadError)
    }
  }

  const formatIncidentReportLabel = (report) => {
    const number = report.report_number || `IR-${report.id}`
    const firstPerson = parseInvolvedPersons(report.involved_persons, report)[0]
    const name = report.suspect_name || firstPerson?.name || report.title || 'İsimsiz'
    return `${number} — ${name}`
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (formData.incident_linked && !formData.related_incident_id) {
      setError('Olay raporu işaretlendi. Lütfen ilgili olay raporunu seçin.')
      return
    }

    setIsSubmitting(true)

    try {
      const token = localStorage.getItem('token')
      const firstPerson = formData.involved_persons[0] || createBlankPerson()
      const payload = {
        ...formData,
        involved_persons: JSON.stringify(formData.involved_persons || []),
        suspect_name: firstPerson.name,
        suspect_citizen_id: firstPerson.citizen_id,
        occupation: firstPerson.occupation,
        location: firstPerson.address,
        charges: JSON.stringify([]),
        seized_items: JSON.stringify(formData.seized_items || []),
        notes: formData.notes,
        statement_text: formData.statement_text,
        statement_role: formData.statement_role,
        matched_arrest_id: formData.matched_arrest_id || null,
        matched_arrest_report_number: formData.matched_arrest_report_number || null,
        related_incident_id: formData.incident_linked ? formData.related_incident_id : null,
        related_incident_report_number: formData.incident_linked ? formData.related_incident_report_number : null
      }

      const url = isEditMode ? `/api/statement-reports/${id}` : '/api/statement-reports'
      const method = isEditMode ? 'put' : 'post'

      await axios({
        method,
        url,
        data: payload,
        headers: { Authorization: `Bearer ${token}` }
      })

      navigate('/dashboard/reports/statements')
    } catch (submitError) {
      console.error('Submit error:', submitError)
      setError(submitError.response?.data?.error || submitError.message || 'Bir hata oluştu')
    } finally {
      setIsSubmitting(false)
    }
  }

  const barcodeBars = buildBarcodeBars(previewData.report_number)
  const previewPersons = previewData.involved_persons?.length ? previewData.involved_persons : [createBlankPerson()]
  const narrativeText = [previewData.statement_text, previewData.notes]
    .filter(Boolean)
    .join('\n\n')
  const previewApprovalStatus = getApprovalStatusMeta(previewData.approval_status)
  const previewMatchedProfile = previewData.matched_arrest_report_number
    ? `${previewData.matched_arrest_report_number}${previewData.suspect_name ? ` — ${previewData.suspect_name}` : ''}`
    : ''
  const previewRelatedIncidentLabel = previewData.incident_linked && previewData.related_incident_id
    ? `${previewData.related_incident_report_number || `IR-${previewData.related_incident_id}`}${previewData.related_incident_suspect_name ? ` — ${previewData.related_incident_suspect_name}` : ''}`
    : ''
  const knownSuspectMatches = showKnownSuspectMatches && (formData.involved_persons[0]?.name || '').trim().length >= 2
    ? filterKnownSuspectMatches(knownSuspects, formData.involved_persons[0]?.name)
    : []
  const statementRoleLabel = {
    witness: 'Tanık',
    victim: 'Mağdur',
    suspect: 'Şüpheli',
    other: 'Diğer'
  }[previewData.statement_role] || 'Tanık'

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-gray-700 rounded-xl overflow-hidden border border-gray-600">
      <aside className="w-[390px] bg-[#1f2933] overflow-y-auto border-r border-gray-600">
        <div className="p-4 border-b border-gray-600">
          <button
            onClick={() => navigate('/dashboard/reports/statements')}
            className="flex items-center space-x-2 text-gray-300 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Geri Dön</span>
          </button>
          <h1 className="text-teal-300 text-sm font-bold">
            {isEditMode ? 'RMS RAPOR DÜZENLEYİCİ' : 'RMS RAPOR OLUŞTURUCU'}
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
                onClick={() => {
                  const nextNumber = makeReportNumber()
                  setFormData((prev) => ({ ...prev, report_number: nextNumber }))
                }}
              >
                Yenile
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Esaslı Tarih</label>
              <input
                type="date"
                className="input text-xs"
                value={formData.arrest_date}
                onChange={(e) => updateField('arrest_date', e.target.value)}
              />
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Esaslı Saat</label>
              <input
                type="time"
                className="input text-xs"
                value={formData.arrest_time}
                onChange={(e) => updateField('arrest_time', e.target.value)}
              />
            </div>
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <label className="text-gray-300 block mb-1">İfade Türü</label>
            <select
              className="input text-xs"
              value={formData.statement_role}
              onChange={(e) => updateField('statement_role', e.target.value)}
            >
              <option value="witness">Tanık</option>
              <option value="victim">Mağdur</option>
              <option value="suspect">Şüpheli</option>
              <option value="other">Diğer</option>
            </select>
          </div>

          {formData.matched_arrest_report_number && (
            <div className="rounded border border-amber-500/50 bg-amber-500/10 p-2 text-[11px] text-amber-200">
              Tutuklu profil eşleşmesi: <b>{formData.matched_arrest_report_number}</b>
            </div>
          )}

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <label className="text-yellow-300 font-semibold">Olay Raporu</label>
            <div className="flex items-center space-x-2">
              <input
                id="incidentLinked"
                type="checkbox"
                checked={formData.incident_linked}
                onChange={(e) => updateField('incident_linked', e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="incidentLinked" className="text-gray-300">Bir olaya bağlı</label>
            </div>
            {formData.incident_linked && (
              <select
                className="input text-xs"
                value={formData.related_incident_id}
                onChange={(e) => updateField('related_incident_id', e.target.value)}
                required
              >
                <option value="">İlgili Olay Raporu seçin</option>
                {incidentReports.map((report) => (
                  <option key={report.id} value={report.id}>
                    {formatIncidentReportLabel(report)}
                  </option>
                ))}
              </select>
            )}
            {formData.incident_linked && formData.related_incident_report_number && (
              <div className="rounded border border-cyan-500/40 bg-cyan-500/10 p-2 text-[11px] text-cyan-200">
                Bağlı olay: <b>{formData.related_incident_report_number}</b>
                {formData.related_incident_suspect_name ? ` — ${formData.related_incident_suspect_name}` : ''}
              </div>
            )}
            {formData.incident_linked && incidentReports.length === 0 && (
              <p className="text-[10px] text-amber-300">Olay raporu bulunamadı. Önce olay raporu oluşturun.</p>
            )}
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-yellow-300 font-semibold">İfade Veren Kişi</label>
              <button type="button" className="btn btn-secondary text-xs" onClick={handleAddPerson}>
                <Plus className="w-3 h-3" />
                <span>Şahıs Ekle</span>
              </button>
            </div>

            {formData.involved_persons.map((person, index) => (
              <div key={`involved-person-${index}`} className="rounded border border-gray-600 bg-gray-800/40 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-gray-200 font-medium">{index === 0 ? 'İfade Veren' : `Şahıs #${index + 1}`}</span>
                  {formData.involved_persons.length > 1 && (
                    <button type="button" onClick={() => handleRemovePerson(index)} className="text-red-300 hover:text-red-200">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    className="input text-xs"
                    placeholder="İsim Soyisim"
                    value={person.name}
                    onChange={(e) => {
                      handlePersonChange(index, 'name', e.target.value)
                      if (index === 0) {
                        setShowKnownSuspectMatches(Boolean(e.target.value.trim()))
                        if (!e.target.value.trim()) {
                          updateField('matched_arrest_id', '')
                          updateField('matched_arrest_report_number', '')
                        }
                      }
                    }}
                    onFocus={() => {
                      if (index === 0 && person.name.trim().length >= 2) {
                        setShowKnownSuspectMatches(true)
                      }
                    }}
                    required={index === 0}
                  />
                  {index === 0 && knownSuspectMatches.length > 0 && (
                    <div className="absolute z-30 mt-1 w-full max-h-40 overflow-y-auto rounded border border-gray-600 bg-gray-800 shadow-xl">
                      {knownSuspectMatches.map((suspect) => (
                        <button
                          key={`known-suspect-${suspect.id}`}
                          type="button"
                          className="w-full text-left px-2 py-1.5 text-[11px] border-b border-gray-700 last:border-b-0 hover:bg-gray-700"
                          onClick={() => handleSelectKnownSuspect(suspect)}
                        >
                          <p className="text-white">{suspect.suspect_name || '-'}</p>
                          <p className="text-gray-400">
                            Tutuklu profil · ID: {suspect.suspect_citizen_id || '-'} | {suspect.report_number || `AR-${suspect.id}`}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="input text-xs"
                    placeholder="ID"
                    value={person.citizen_id}
                    onChange={(e) => handlePersonChange(index, 'citizen_id', e.target.value)}
                  />
                  <input
                    className="input text-xs"
                    placeholder="Meslek"
                    value={person.occupation}
                    onChange={(e) => handlePersonChange(index, 'occupation', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <input
                    className="input text-xs col-span-8"
                    placeholder="Adres"
                    value={person.address}
                    onChange={(e) => handlePersonChange(index, 'address', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary text-xs col-span-4"
                    onClick={() => handlePersonChange(index, 'address', generateRandomLaAddress())}
                  >
                    Rastgele LA
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <label className="text-yellow-300 font-semibold">Araç Bilgisi (Şüpheli Araç Kullanıyorsa)</label>
            <select className="input text-xs" value={formData.vehicle_involved} onChange={(e) => updateField('vehicle_involved', e.target.value)}>
              <option value="no">Araç Kullanımı Yok</option>
              <option value="yes">Araç Kullanımı Var</option>
            </select>

            {formData.vehicle_involved === 'yes' && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="input text-xs"
                  placeholder="Plaka"
                  value={formData.vehicle_plate}
                  onChange={(e) => updateField('vehicle_plate', e.target.value.toUpperCase())}
                />
                <input
                  className="input text-xs"
                  placeholder="Araç bilgisi (marka/model)"
                  value={formData.vehicle_description}
                  onChange={(e) => updateField('vehicle_description', e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-yellow-300 font-semibold">El Konulanlar / Kanıtlar</label>
              <button type="button" className="btn btn-secondary text-xs" onClick={handleAddSeizedItem}>
                <Plus className="w-3 h-3" />
                <span>Ekle</span>
              </button>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <input
                className="input text-xs col-span-6"
                placeholder="Eşya"
                value={seizedDraft.item}
                onChange={(e) => setSeizedDraft((prev) => ({ ...prev, item: e.target.value }))}
              />
              <input
                className="input text-xs col-span-4"
                placeholder="Seri"
                value={seizedDraft.serial}
                onChange={(e) => setSeizedDraft((prev) => ({ ...prev, serial: e.target.value }))}
              />
              <input
                className="input text-xs col-span-2"
                placeholder="Adet"
                value={seizedDraft.quantity}
                onChange={(e) => setSeizedDraft((prev) => ({ ...prev, quantity: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-12 gap-2">
              <input
                className="input text-xs col-span-8"
                placeholder="Kanıt görsel URL (opsiyonel)"
                value={seizedDraft.image_url}
                onChange={(e) => setSeizedDraft((prev) => ({ ...prev, image_url: e.target.value }))}
              />
              <input
                type="file"
                accept="image/*"
                className="input text-xs col-span-4 file:mr-2 file:rounded file:border-0 file:bg-gray-500 file:px-2 file:py-1"
                onChange={handleEvidenceFileUpload}
              />
            </div>

            {formData.seized_items.map((item, index) => (
              <div key={`${item.item}-${index}`} className="bg-gray-700 rounded p-2 border border-gray-600">
                <div className="flex items-center justify-between">
                  <span className="text-gray-200 text-xs">Eşya #{index + 1}</span>
                  <button type="button" onClick={() => handleRemoveSeizedItem(index)} className="text-red-300 hover:text-red-200">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-white text-xs mt-1">{item.item}</p>
                <p className="text-gray-300 text-[11px]">Seri: {item.serial} | Adet: {item.quantity}</p>
                {item.image_url && (
                  <img src={item.image_url} alt={`Evidence ${index + 1}`} className="mt-2 w-20 h-20 object-cover border border-gray-500" />
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-gray-600 pt-3 space-y-2">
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
                    {person.badge_number} - {person.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="input text-xs"
                placeholder="Memur Rozeti"
                value={formData.officer_badge}
                onChange={(e) => updateField('officer_badge', e.target.value)}
                required
              />
            )}

            <input
              className="input text-xs"
              placeholder="Memur Adı"
              value={formData.officer_name}
              readOnly={usePersonnelList}
              onChange={(e) => updateField('officer_name', e.target.value)}
            />

            <input
              className="input text-xs"
              placeholder="İstasyon"
              value={formData.station}
              onChange={(e) => updateField('station', e.target.value)}
            />
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Olay Açıklaması</label>
            <textarea className="input text-xs" rows="3" value={formData.statement_text} onChange={(e) => updateField('statement_text', e.target.value)} />
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Notlar</label>
            <textarea className="input text-xs" rows="2" value={formData.notes} onChange={(e) => updateField('notes', e.target.value)} />
          </div>

          <div className="space-y-2 border-t border-gray-600 pt-3">
            <label className="text-yellow-300 font-semibold text-xs">İmzalar</label>
            <input
              className="input text-xs"
              placeholder="İfadeyi Veren Kişi (imza / ad soyad)"
              value={formData.statement_giver_signature}
              onChange={(e) => updateField('statement_giver_signature', e.target.value)}
            />
            <input
              className="input text-xs"
              placeholder="Alan Kişi (imza / ad soyad)"
              value={formData.receiving_officer_signature}
              onChange={(e) => updateField('receiving_officer_signature', e.target.value)}
            />
            <input
              className="input text-xs"
              placeholder="Onaylayan Kişi (imza / ad soyad)"
              value={formData.approving_officer_signature}
              onChange={(e) => updateField('approving_officer_signature', e.target.value)}
            />
          </div>

          {isEditMode && canApproveReport('statement') && (
            <div>
              <label className="text-gray-300 block mb-1">Onay Durumu (Düzenleme)</label>
              <select
                className="input text-xs"
                value={formData.approval_status}
                onChange={(e) => updateField('approval_status', e.target.value)}
              >
                <option value="pending">Beklemede</option>
                <option value="approved">Onaylandı</option>
                <option value="rejected">Reddedildi</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-2">
            <button type="button" className="btn btn-secondary text-xs" onClick={handleApplyPreview}>
              Uygula
            </button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary text-xs">
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}</span>
            </button>
            <button type="button" className="btn btn-secondary text-xs" onClick={handleDownloadPNG}>
              <Download className="w-4 h-4" />
              <span>PNG</span>
            </button>
          </div>
        </form>
      </aside>

      <main className="flex-1 p-6 overflow-y-auto">
        <div className="flex justify-center">
          <div ref={reportRef} className="bg-white w-[210mm] min-h-[297mm] p-6 shadow-2xl text-gray-900 text-[11px]">
            <div className="border border-gray-300 mb-3 p-2">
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
                  <p className="text-[9px] text-gray-600">RESMİ İFADE RAPORU — {statementRoleLabel.toUpperCase()}</p>
                </div>
                <div className="text-center min-w-[190px]">
                  <div className="h-3 mb-1 flex items-end justify-center overflow-hidden border border-gray-300">
                    {barcodeBars.map((bar) => (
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
                  <p className="text-[10px] font-semibold">İFADE NO: {previewData.report_number}</p>
                  <p className="text-[10px] text-gray-500">{previewData.arrest_date} {previewData.arrest_time}</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. İFADE VEREN / ŞAHISLAR</div>
              <div className="grid grid-cols-12 border-b border-gray-300 text-[10px] font-semibold bg-gray-100">
                <div className="col-span-1 p-1 border-r border-gray-300">#</div>
                <div className="col-span-3 p-1 border-r border-gray-300">İSİM SOYİSİM</div>
                <div className="col-span-2 p-1 border-r border-gray-300">ID</div>
                <div className="col-span-2 p-1 border-r border-gray-300">MESLEK</div>
                <div className="col-span-4 p-1">ADRES</div>
              </div>
              {previewPersons.map((person, index) => (
                <div key={`preview-person-${index}`} className="grid grid-cols-12 border-b border-gray-300">
                  <div className="col-span-1 p-1 border-r border-gray-300">{index + 1}</div>
                  <div className="col-span-3 p-1 border-r border-gray-300">{person.name || '-'}</div>
                  <div className="col-span-2 p-1 border-r border-gray-300">{person.citizen_id || '-'}</div>
                  <div className="col-span-2 p-1 border-r border-gray-300">{person.occupation || '-'}</div>
                  <div className="col-span-4 p-1">{person.address || '-'}</div>
                </div>
              ))}
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. İFADE BİLGİSİ</div>
              <div className="grid grid-cols-4 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Saat:</b> {previewData.arrest_time || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>İstasyon:</b> {previewData.station || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {previewData.officer_badge || '-'}</div>
                <div className="p-2"><b>Memur:</b> {previewData.officer_name || '-'}</div>
              </div>
              {isEditMode && (
                <div className="border-b border-gray-300 p-2 flex items-center gap-2">
                  <b>Onay Durumu:</b>
                  <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${previewApprovalStatus.badgeClass}`}>
                    {previewApprovalStatus.label}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-2 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Araç Kullanımı:</b> {previewData.vehicle_involved === 'yes' ? 'Var' : 'Yok'}</div>
                <div className="p-2"><b>Plaka / Araç:</b> {previewData.vehicle_involved === 'yes' ? `${previewData.vehicle_plate || '-'} ${previewData.vehicle_description ? `(${previewData.vehicle_description})` : ''}` : '-'}</div>
              </div>
              {previewMatchedProfile && (
                <div className="border-b border-gray-300 p-2 bg-amber-50">
                  <b>Tutuklu Profil Eşleşmesi:</b> {previewMatchedProfile}
                </div>
              )}
              {previewRelatedIncidentLabel && (
                <div className="border-b border-gray-300 p-2 bg-cyan-50">
                  <b>İlgili Olay Raporu:</b> {previewRelatedIncidentLabel}
                </div>
              )}
              <div className="border-b border-gray-300 p-2">
                <b>İfade Türü:</b> {statementRoleLabel}
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. EL KONULANLAR / KANITLAR</div>
              <div className="p-2 space-y-1">
                {previewData.seized_items?.length ? (
                  previewData.seized_items.map((item, index) => (
                    <div key={`${item.item}-${index}`} className="border border-gray-300">
                      <div className="grid grid-cols-12">
                        <div className="col-span-6 p-1 border-r border-gray-300">{item.item}</div>
                        <div className="col-span-4 p-1 border-r border-gray-300">{item.serial}</div>
                        <div className="col-span-2 p-1">{item.quantity}</div>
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

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. İFADE METNİ</div>
              <div className="p-2 min-h-[120px] whitespace-pre-wrap leading-relaxed">
                {narrativeText || 'İfade metni girilmedi.'}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-8 pt-4 border-t border-gray-400">
              <div>
                <p className="text-[10px] font-semibold mb-6">İFADEYİ VEREN KİŞİ</p>
                <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                  <span className="signature-font text-xl">
                    {previewData.statement_giver_signature || previewPersons[0]?.name || ''}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-semibold mb-6">ALAN KİŞİ</p>
                <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                  <span className="signature-font text-xl">
                    {previewData.receiving_officer_signature || previewData.officer_name || ''}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-semibold mb-6">ONAYLAYAN KİŞİ</p>
                <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                  <span className="signature-font text-xl">{previewData.approving_officer_signature || ''}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-2 border-t border-gray-300 flex items-center justify-between text-[9px] text-gray-600">
              <p>{previewData.arrest_date} {previewData.arrest_time}</p>
              <img
                src={LAPD_LOGO_SRC}
                alt="LAPD Stamp"
                className="w-14 h-14 object-contain opacity-70"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
              <p>{previewData.report_number}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default CreateStatementReport


