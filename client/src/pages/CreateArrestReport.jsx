import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { canApproveReport } from '../utils/ranks'
import { ArrowLeft, Download, Plus, Save, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import html2canvas from 'html2canvas'
import { PENAL_CODES as FALLBACK_PENAL_CODES } from '../data/penalCodes'
import ChargeSummarySection from '../components/ChargeSummarySection'
import { formatJailRange, formatMoneyRange, formatSeverity } from '../utils/chargeSummary'

const makeReportNumber = () => {
  const now = new Date()
  return `AR-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`
}

const todayDate = () => new Date().toISOString().split('T')[0]
const nowTime = () => new Date().toTimeString().slice(0, 5)

const calculateAge = (birthDate) => {
  if (!birthDate) return ''
  const today = new Date()
  const birth = new Date(birthDate)
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }
  return age > 0 ? String(age) : ''
}

const buildFingerprintSvg = (index, seedText) => {
  const seed = [...seedText].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + index * 67
  const lines = Array.from({ length: 6 }, (_, i) => {
    const offset = (seed + i * 9) % 20
    return `<path d="M10 ${15 + i * 7} C 24 ${5 + offset}, 54 ${35 - offset}, 70 ${15 + i * 7}" stroke="#4b5563" stroke-width="1" fill="none"/>`
  }).join('')

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="90" height="110" viewBox="0 0 90 110">
      <rect x="0" y="0" width="90" height="110" fill="#f8fafc"/>
      <rect x="4" y="4" width="82" height="102" fill="none" stroke="#d1d5db"/>
      ${lines}
      <text x="45" y="102" font-size="10" text-anchor="middle" fill="#374151">#${index + 1}</text>
    </svg>
  `

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const buildFingerprints = (seedText) => {
  return Array.from({ length: 10 }, (_, index) => buildFingerprintSvg(index, seedText || 'ARREST'))
}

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
  marks: '',
  charges: [],
  notes: '',
  incident_details: '',
  officer_badge: '',
  officer_name: '',
  station: '[20] OLYMPIC STATION',
  vehicle_involved: 'no',
  vehicle_plate: '',
  vehicle_description: '',
  mugshot_url: '',
  fingerprint_urls: [],
  seized_items: [],
  arresting_officer_signature: '',
  approving_officer_signature: '',
  approval_status: 'pending'
})

function CreateArrestReport() {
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
  const [showKnownSuspectMatches, setShowKnownSuspectMatches] = useState(false)
  const [formData, setFormData] = useState(initialFormData)
  const [previewData, setPreviewData] = useState(initialFormData)
  const [usePersonnelList, setUsePersonnelList] = useState(true)
  const [seizedDraft, setSeizedDraft] = useState({ item: '', serial: 'N/A', quantity: '1', image_url: '' })
  const [chargeSearch, setChargeSearch] = useState('')
  const [chargeDraft, setChargeDraft] = useState({
    code: '',
    title: '',
    notes: '',
    severity: 3,
    fine_min: 0,
    fine_max: 0,
    jail_months_min: 0,
    jail_months_max: 0
  })
  const [penalCodes, setPenalCodes] = useState(FALLBACK_PENAL_CODES)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const token = localStorage.getItem('token')
        const headers = { Authorization: `Bearer ${token}` }
        const [personnelResponse, suspectResponse, penalCodesResponse] = await Promise.all([
          axios.get('/api/personnel', { headers }),
          axios.get('/api/arrest-reports', { headers }),
          axios.get('/api/penal-codes')
        ])

        setPersonnel(personnelResponse.data)
        setKnownSuspects(buildKnownSuspects(suspectResponse.data))
        const codes = Array.isArray(penalCodesResponse.data?.codes) ? penalCodesResponse.data.codes : []
        if (codes.length > 0) {
          setPenalCodes(codes)
        }
      } catch (fetchError) {
        console.error('Fetch initial data error:', fetchError)
      }
    }

    fetchInitialData()
  }, [])

  useEffect(() => {
    setPreviewData(formData)
  }, [formData])

  useEffect(() => {
    if (!isEditMode) return

    const fetchReport = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get(`/api/arrest-reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })

        const report = response.data
        const fingerprints = parseArrayField(report.fingerprint_urls)
        const seizedItems = parseSeizedItems(report.seized_items)

        const loadedData = {
          ...initialFormData(),
          report_number: report.report_number || makeReportNumber(),
          arrest_date: report.arrest_date ? String(report.arrest_date).slice(0, 10) : todayDate(),
          arrest_time: report.arrest_time || nowTime(),
          suspect_name: report.suspect_name || '',
          suspect_citizen_id: report.suspect_citizen_id || '',
          birth_date: report.birth_date || '',
          age: report.age || '',
          phone: report.phone || '',
          gender: report.gender || '',
          race: report.race || '',
          height: report.height || '',
          weight: report.weight || '',
          eye_color: report.eye_color || '',
          hair_color: report.hair_color || '',
          location: report.location || '',
          occupation: report.occupation || '',
          marks: report.marks || '',
          charges: parseChargesField(report.charges),
          notes: report.notes || '',
          incident_details: report.incident_details || '',
          officer_badge: report.officer_badge || '',
          officer_name: report.officer_name || '',
          station: report.station || '[20] OLYMPIC STATION',
          vehicle_involved: report.vehicle_involved || 'no',
          vehicle_plate: report.vehicle_plate || '',
          vehicle_description: report.vehicle_description || '',
          mugshot_url: report.mugshot_url || '',
          fingerprint_urls: fingerprints.length > 0 ? fingerprints : buildFingerprints(report.report_number || 'ARREST'),
          seized_items: seizedItems,
          arresting_officer_signature: report.arresting_officer_signature || '',
          approving_officer_signature: report.approving_officer_signature || '',
          approval_status: report.approval_status || 'pending'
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

      if (field === 'birth_date') {
        next.age = calculateAge(value)
      }

      if (field === 'mugshot_url') {
        const seed = `${next.suspect_name}-${next.suspect_citizen_id}-${next.report_number}`
        next.fingerprint_urls = value ? buildFingerprints(seed) : []
      }

      if (field === 'vehicle_involved' && value !== 'yes') {
        next.vehicle_plate = ''
        next.vehicle_description = ''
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

  const handleSelectKnownSuspect = (suspect) => {
    setFormData((prev) => {
      const nextName = suspect.suspect_name || prev.suspect_name
      const nextCitizenId = suspect.suspect_citizen_id || prev.suspect_citizen_id
      const nextBirthDate = suspect.birth_date ? String(suspect.birth_date).slice(0, 10) : prev.birth_date
      const nextMugshot = suspect.mugshot_url || prev.mugshot_url

      return {
        ...prev,
        suspect_name: nextName,
        suspect_citizen_id: nextCitizenId,
        birth_date: nextBirthDate,
        age: suspect.age || (nextBirthDate ? calculateAge(nextBirthDate) : prev.age),
        phone: suspect.phone || prev.phone,
        gender: suspect.gender || prev.gender,
        race: suspect.race || prev.race,
        height: suspect.height || prev.height,
        weight: suspect.weight || prev.weight,
        eye_color: suspect.eye_color || prev.eye_color,
        hair_color: suspect.hair_color || prev.hair_color,
        location: suspect.location || prev.location,
        occupation: suspect.occupation || prev.occupation,
        marks: suspect.marks || prev.marks,
        vehicle_involved: suspect.vehicle_involved || prev.vehicle_involved,
        vehicle_plate: suspect.vehicle_plate || prev.vehicle_plate,
        vehicle_description: suspect.vehicle_description || prev.vehicle_description,
        mugshot_url: nextMugshot,
        fingerprint_urls: nextMugshot ? buildFingerprints(`${nextName}-${nextCitizenId}-${prev.report_number}`) : prev.fingerprint_urls
      }
    })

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

  const handleSelectPenalCode = (law) => {
    setChargeDraft({
      code: law.code,
      title: law.title,
      notes: law.notes || '',
      severity: law.severity ?? 3,
      fine_min: law.fine_min ?? 0,
      fine_max: law.fine_max ?? 0,
      jail_months_min: law.jail_months_min ?? 0,
      jail_months_max: law.jail_months_max ?? 0
    })
    setChargeSearch(`${law.code} - ${law.title}`)
  }

  const handleAddCharge = () => {
    const title = chargeDraft.title.trim()
    if (!title) return

    setFormData((prev) => ({
      ...prev,
      charges: [
        ...(Array.isArray(prev.charges) ? prev.charges : []),
        {
          code: chargeDraft.code.trim() || `MANUAL-${(prev.charges?.length || 0) + 1}`,
          title,
          notes: chargeDraft.notes.trim() || '',
          severity: Number(chargeDraft.severity) || 3,
          fine_min: Number(chargeDraft.fine_min) || 0,
          fine_max: Number(chargeDraft.fine_max) || 0,
          jail_months_min: Number(chargeDraft.jail_months_min) || 0,
          jail_months_max: Number(chargeDraft.jail_months_max) || 0
        }
      ]
    }))

    setChargeDraft({
      code: '',
      title: '',
      notes: '',
      severity: 3,
      fine_min: 0,
      fine_max: 0,
      jail_months_min: 0,
      jail_months_max: 0
    })
    setChargeSearch('')
  }

  const handleRemoveCharge = (index) => {
    setFormData((prev) => ({
      ...prev,
      charges: (Array.isArray(prev.charges) ? prev.charges : []).filter((_, i) => i !== index)
    }))
  }

  const handleApplyPreview = () => {
    setPreviewData({ ...formData })
  }

  const handleAutoFingerprint = () => {
    const seed = `${formData.suspect_name}-${formData.suspect_citizen_id}-${formData.report_number}`
    setFormData((prev) => ({ ...prev, fingerprint_urls: buildFingerprints(seed) }))
  }

  const handleRandomAddress = () => {
    updateField('location', generateRandomLaAddress())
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
      link.download = `${previewData.report_number || 'arrest-report'}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (downloadError) {
      console.error('Download error:', downloadError)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const token = localStorage.getItem('token')
      const payload = {
        ...formData,
        charges: JSON.stringify(formData.charges || []),
        seized_items: JSON.stringify(formData.seized_items || []),
        location: formData.location,
        notes: formData.notes,
        incident_details: formData.incident_details
      }

      const url = isEditMode ? `/api/arrest-reports/${id}` : '/api/arrest-reports'
      const method = isEditMode ? 'put' : 'post'

      await axios({
        method,
        url,
        data: payload,
        headers: { Authorization: `Bearer ${token}` }
      })

      navigate('/arrest-reports')
    } catch (submitError) {
      console.error('Submit error:', submitError)
      setError(submitError.response?.data?.error || submitError.message || 'Bir hata oluştu')
    } finally {
      setIsSubmitting(false)
    }
  }

  const chargeRows = parseChargesField(previewData.charges)
  const barcodeBars = buildBarcodeBars(previewData.report_number)
  const filteredPenalCodes = penalCodes
    .filter((law) => {
      if (!chargeSearch.trim()) return false
      const q = chargeSearch.toLowerCase()
      return law.code.toLowerCase().includes(q) || law.title.toLowerCase().includes(q)
    })
    .slice(0, 8)

  const knownSuspectMatches = showKnownSuspectMatches && formData.suspect_name.trim().length >= 2
    ? knownSuspects
      .filter((suspect) => String(suspect.suspect_name || '').toLowerCase().includes(formData.suspect_name.trim().toLowerCase()))
      .slice(0, 6)
    : []

  const narrativeText = [previewData.incident_details, previewData.notes]
    .filter(Boolean)
    .join('\n\n')
  const previewApprovalStatus = getApprovalStatusMeta(previewData.approval_status)

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-gray-700 rounded-xl overflow-hidden border border-gray-600">
      <aside className="w-[390px] bg-[#1f2933] overflow-y-auto border-r border-gray-600">
        <div className="p-4 border-b border-gray-600">
          <button
            onClick={() => navigate('/dashboard/arrest-reports')}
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

          <div>
            <label className="text-gray-300 block mb-1">Fotoğraf URL (Mugshot)</label>
            <input
              className="input text-xs"
              value={formData.mugshot_url}
              onChange={(e) => updateField('mugshot_url', e.target.value)}
              placeholder="https://..."
            />
          </div>

          <button type="button" className="btn btn-secondary w-full text-xs" onClick={handleAutoFingerprint}>
            Parmak İzini Otomatik Oluştur (10)
          </button>

          <div>
            <label className="text-gray-300 block mb-1">Soyad - Ad</label>
            <div className="relative">
              <input
                className="input text-xs"
                value={formData.suspect_name}
                onChange={(e) => {
                  const nextName = e.target.value
                  updateField('suspect_name', nextName)
                  setShowKnownSuspectMatches(Boolean(nextName.trim()))
                }}
                onFocus={() => {
                  if (formData.suspect_name.trim().length >= 2) {
                    setShowKnownSuspectMatches(true)
                  }
                }}
                required
              />

              {knownSuspectMatches.length > 0 && (
                <div className="absolute z-30 mt-1 w-full max-h-40 overflow-y-auto rounded border border-gray-600 bg-gray-800 shadow-xl">
                  {knownSuspectMatches.map((suspect) => (
                    <button
                      key={`known-suspect-${suspect.id}`}
                      type="button"
                      className="w-full text-left px-2 py-1.5 text-[11px] border-b border-gray-700 last:border-b-0 hover:bg-gray-700"
                      onClick={() => handleSelectKnownSuspect(suspect)}
                    >
                      <p className="text-white">{suspect.suspect_name || '-'}</p>
                      <p className="text-gray-400">ID: {suspect.suspect_citizen_id || '-'} | Tel: {suspect.phone || '-'}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Doğum Tarihi</label>
              <input
                type="date"
                className="input text-xs"
                value={formData.birth_date}
                onChange={(e) => updateField('birth_date', e.target.value)}
              />
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Yaş</label>
              <input
                className="input text-xs"
                value={formData.age}
                onChange={(e) => updateField('age', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Kimlik / ID</label>
              <input
                className="input text-xs"
                value={formData.suspect_citizen_id}
                onChange={(e) => updateField('suspect_citizen_id', e.target.value)}
              />
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Telefon</label>
              <input className="input text-xs" value={formData.phone} onChange={(e) => updateField('phone', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Cinsiyet</label>
              <select className="input text-xs" value={formData.gender} onChange={(e) => updateField('gender', e.target.value)}>
                <option value="">Seç</option>
                <option value="Erkek">Erkek</option>
                <option value="Kadın">Kadın</option>
              </select>
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Irk</label>
              <select className="input text-xs" value={formData.race} onChange={(e) => updateField('race', e.target.value)}>
                <option value="">Seçiniz</option>
                <option value="Beyaz">Beyaz</option>
                <option value="Siyahi">Siyahi</option>
                <option value="Asyalı">Asyalı</option>
                <option value="Hispanik">Hispanik</option>
                <option value="Kızılderili">Kızılderili</option>
                <option value="Pasifik Adalı">Pasifik Adalı</option>
                <option value="Diğer">Diğer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Boy</label>
              <input className="input text-xs" value={formData.height} onChange={(e) => updateField('height', e.target.value)} />
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Kilo</label>
              <input className="input text-xs" value={formData.weight} onChange={(e) => updateField('weight', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-300 block mb-1">Göz</label>
              <input className="input text-xs" value={formData.eye_color} onChange={(e) => updateField('eye_color', e.target.value)} />
            </div>
            <div>
              <label className="text-gray-300 block mb-1">Saç</label>
              <input className="input text-xs" value={formData.hair_color} onChange={(e) => updateField('hair_color', e.target.value)} />
            </div>
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Ev Adresi</label>
            <div className="grid grid-cols-12 gap-2">
              <input
                className="input text-xs col-span-8"
                value={formData.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="Örn: 1500 Sunset Blvd, Hollywood, Los Angeles, CA 90028"
              />
              <button type="button" className="btn btn-secondary text-xs col-span-4" onClick={handleRandomAddress}>
                Rastgele LA
              </button>
            </div>
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Meslek</label>
            <input className="input text-xs" value={formData.occupation} onChange={(e) => updateField('occupation', e.target.value)} />
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Yara / Dövme / İz</label>
            <input className="input text-xs" value={formData.marks} onChange={(e) => updateField('marks', e.target.value)} />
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

          <div className="border-t border-gray-600 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-gray-300 block mb-1">Suçlamalar / Ceza Maddeleri</label>
              <button type="button" className="btn btn-secondary text-xs" onClick={handleAddCharge}>
                <Plus className="w-3 h-3" />
                <span>Suç Ekle</span>
              </button>
            </div>

            <input
              className="input text-xs"
              placeholder="Kod veya suç adı ara (örn: PC-240 / Saldırı)"
              value={chargeSearch}
              onChange={(e) => setChargeSearch(e.target.value)}
            />

            {filteredPenalCodes.length > 0 && (
              <div className="max-h-32 overflow-y-auto border border-gray-600 rounded bg-gray-800">
                {filteredPenalCodes.map((law) => (
                  <button
                    key={law.code}
                    type="button"
                    className="w-full text-left px-2 py-1 hover:bg-gray-700 border-b border-gray-700 last:border-b-0"
                    onClick={() => handleSelectPenalCode(law)}
                  >
                    <span className="text-teal-300 mr-2">{law.code}</span>
                    <span className="text-gray-200">{law.title}</span>
                    <span className="block text-[10px] text-gray-400 mt-0.5">
                      {formatSeverity(law.severity)} · {formatMoneyRange(law.fine_min, law.fine_max)} · {formatJailRange(law.jail_months_min, law.jail_months_max)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-12 gap-2">
              <input
                className="input text-xs col-span-3"
                placeholder="Kod"
                value={chargeDraft.code}
                onChange={(e) => setChargeDraft((prev) => ({ ...prev, code: e.target.value }))}
              />
              <input
                className="input text-xs col-span-5"
                placeholder="Suç adı"
                value={chargeDraft.title}
                onChange={(e) => setChargeDraft((prev) => ({ ...prev, title: e.target.value }))}
              />
              <input
                className="input text-xs col-span-4"
                placeholder="Not"
                value={chargeDraft.notes}
                onChange={(e) => setChargeDraft((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </div>

            {(Array.isArray(formData.charges) ? formData.charges : []).map((charge, index) => (
              <div key={`${charge.code}-${index}`} className="bg-gray-700 rounded p-2 border border-gray-600">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-100">
                    <span className="text-teal-300 mr-2">{charge.code}</span>
                    {charge.title}
                  </p>
                  <button type="button" onClick={() => handleRemoveCharge(index)} className="text-red-300 hover:text-red-200">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">
                  {formatSeverity(charge.severity)} · {formatMoneyRange(charge.fine_min, charge.fine_max)} · {formatJailRange(charge.jail_months_min, charge.jail_months_max)}
                </p>
                {charge.notes && <p className="text-[11px] text-gray-300 mt-1">{charge.notes}</p>}
              </div>
            ))}
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Olay Detayları</label>
            <textarea className="input text-xs" rows="3" value={formData.incident_details} onChange={(e) => updateField('incident_details', e.target.value)} />
          </div>

          <div>
            <label className="text-gray-300 block mb-1">Notlar</label>
            <textarea className="input text-xs" rows="2" value={formData.notes} onChange={(e) => updateField('notes', e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              className="input text-xs"
              placeholder="Tutuklayan imza"
              value={formData.arresting_officer_signature}
              onChange={(e) => updateField('arresting_officer_signature', e.target.value)}
            />
            <input
              className="input text-xs"
              placeholder="Onaylayan imza"
              value={formData.approving_officer_signature}
              onChange={(e) => updateField('approving_officer_signature', e.target.value)}
            />
          </div>

          {isEditMode && canApproveReport('arrest') && (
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
                  <p className="text-[9px] text-gray-600">RESMİ TUTUKLAMA VE KANIT RAPORU</p>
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
                  <p className="text-[10px] font-semibold">OLAY NO: {previewData.report_number}</p>
                  <p className="text-[10px] text-gray-500">{previewData.arrest_date} {previewData.arrest_time}</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. KİŞİ KİMLİK TESPİTİ</div>
              <div className="grid grid-cols-2 gap-2 p-2 border-b border-gray-300">
                <div className="border border-gray-300 p-1 h-[185px] flex items-center justify-center">
                  {previewData.mugshot_url ? (
                    <div className="w-full h-full">
                      <img
                        src={previewData.mugshot_url}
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
                    {(previewData.fingerprint_urls || []).map((url, index) => (
                      <img key={index} src={url} alt={`Fingerprint ${index + 1}`} className="w-full h-[60px] object-contain border border-gray-200" />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Ad Soyad:</b> {previewData.suspect_name || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Doğum:</b> {previewData.birth_date || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Yaş:</b> {previewData.age || '-'}</div>
                <div className="p-2"><b>ID:</b> {previewData.suspect_citizen_id || '-'}</div>
              </div>
              <div className="grid grid-cols-5 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Telefon:</b> {previewData.phone || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Cinsiyet:</b> {previewData.gender || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Irk:</b> {previewData.race || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Boy:</b> {previewData.height || '-'}</div>
                <div className="p-2"><b>Kilo:</b> {previewData.weight || '-'}</div>
              </div>
              <div className="grid grid-cols-4">
                <div className="border-r border-gray-300 p-2"><b>Göz:</b> {previewData.eye_color || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Saç:</b> {previewData.hair_color || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Meslek:</b> {previewData.occupation || '-'}</div>
                <div className="p-2"><b>Adres:</b> {previewData.location || '-'}</div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. TUTUKLAMA BİLGİSİ</div>
              <div className="grid grid-cols-4 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Saat:</b> {previewData.arrest_time || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>İstasyon:</b> {previewData.station || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {previewData.officer_badge || '-'}</div>
                <div className="p-2"><b>Memur:</b> {previewData.officer_name || '-'}</div>
              </div>
              {isEditMode ? (
                <div className="grid grid-cols-2 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>İşaret / Dövme:</b> {previewData.marks || '-'}</div>
                  <div className="p-2 flex items-center gap-2">
                    <b>Onay Durumu:</b>
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${previewApprovalStatus.badgeClass}`}>
                      {previewApprovalStatus.label}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="border-b border-gray-300 p-2"><b>İşaret / Dövme:</b> {previewData.marks || '-'}</div>
              )}
              <div className="grid grid-cols-2 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Araç Kullanımı:</b> {previewData.vehicle_involved === 'yes' ? 'Var' : 'Yok'}</div>
                <div className="p-2"><b>Plaka / Araç:</b> {previewData.vehicle_involved === 'yes' ? `${previewData.vehicle_plate || '-'} ${previewData.vehicle_description ? `(${previewData.vehicle_description})` : ''}` : '-'}</div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. SUÇLAMALAR / MADDALAR</div>
              <ChargeSummarySection charges={chargeRows} penalCodes={penalCodes} />
            </div>

            <div className="border border-gray-300 mb-3">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. EL KONULANLAR / KANITLAR</div>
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
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">5. MEMURUN AÇIKLAMASI</div>
              <div className="p-2 min-h-[120px] whitespace-pre-wrap leading-relaxed">
                {narrativeText || 'Açıklama girilmedi.'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mt-8 pt-4 border-t border-gray-400">
              <div>
                <p className="text-[10px] font-semibold mb-6">TUTUKLAYAN MEMUR İMZASI</p>
                <div className="border-b border-gray-500 h-10 flex items-center justify-center">
                  <span className="signature-font text-xl">{previewData.arresting_officer_signature || ''}</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-semibold mb-6">ONAYLAYAN AMİR İMZASI</p>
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

export default CreateArrestReport
