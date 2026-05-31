import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { Search, Fingerprint, Phone, CarFront, Eye, X, UserRound, FileText } from 'lucide-react'
import ChargeSummarySection from '../components/ChargeSummarySection'
import { hasPermission, PERMISSIONS } from '../utils/ranks'

const REPORT_TYPE_LABELS = {
  arrest: 'Tutuklama',
  incident: 'Olay',
  traffic: 'Trafik',
  statement: 'İfade',
  force: 'Güç Kullanım'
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

const parseChargesField = (value) => {
  if (!value) return []
  if (Array.isArray(value)) return value
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return String(value)
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => ({ code: `MANUAL-${index + 1}`, title: line, notes: '' }))
  }
}

const matchesQuery = (values, query) =>
  values
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(query))

const truncateText = (text, max = 140) => {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim()
  if (!normalized) return ''
  if (normalized.length <= max) return normalized
  return `${normalized.slice(0, max)}...`
}

const buildRiskScore = (reports) => {
  const arrestCount = reports.length
  const approvedCount = reports.filter((report) => report.approval_status === 'approved').length
  const totalCharges = reports.reduce((sum, report) => sum + parseChargesField(report.charges).length, 0)
  return Math.min(100, arrestCount * 18 + approvedCount * 8 + totalCharges * 4)
}

const getReportRef = (reportType, report) => {
  if (reportType === 'arrest') return report.report_number || `AR-${report.id}`
  if (reportType === 'statement') return report.report_number || `IF-${report.id}`
  if (reportType === 'force') return report.report_number || `UOF-${report.id}`
  if (reportType === 'traffic') return report.citation_number || `TR-${report.id}`
  if (reportType === 'incident') return report.report_number || `OL-${report.id}`
  return `#${report.id}`
}

function LookupCenter() {
  const [query, setQuery] = useState('')
  const [arrestReports, setArrestReports] = useState([])
  const [incidentReports, setIncidentReports] = useState([])
  const [trafficReports, setTrafficReports] = useState([])
  const [statementReports, setStatementReports] = useState([])
  const [forceReports, setForceReports] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)
  const [selectedReportType, setSelectedReportType] = useState('')
  const [penalCodes, setPenalCodes] = useState([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token')
        const headers = { Authorization: `Bearer ${token}` }

        const requests = [
          hasPermission(PERMISSIONS.VIEW_ARREST_REPORTS)
            ? axios.get('/api/arrest-reports', { headers })
            : Promise.resolve({ data: [] }),
          hasPermission(PERMISSIONS.VIEW_INCIDENT_REPORTS)
            ? axios.get('/api/incident-reports', { headers })
            : Promise.resolve({ data: [] }),
          hasPermission(PERMISSIONS.VIEW_TRAFFIC_REPORTS)
            ? axios.get('/api/traffic-reports', { headers })
            : Promise.resolve({ data: [] }),
          hasPermission(PERMISSIONS.VIEW_STATEMENT_REPORTS)
            ? axios.get('/api/statement-reports', { headers })
            : Promise.resolve({ data: [] }),
          hasPermission(PERMISSIONS.VIEW_FORCE_REPORTS)
            ? axios.get('/api/force-reports', { headers })
            : Promise.resolve({ data: [] }),
          axios.get('/api/penal-codes')
        ]

        const [arrestRes, incidentRes, trafficRes, statementRes, forceRes, penalRes] = await Promise.all(requests)

        setArrestReports(Array.isArray(arrestRes.data) ? arrestRes.data : [])
        setIncidentReports(Array.isArray(incidentRes.data) ? incidentRes.data : [])
        setTrafficReports(Array.isArray(trafficRes.data) ? trafficRes.data : [])
        setStatementReports(Array.isArray(statementRes.data) ? statementRes.data : [])
        setForceReports(Array.isArray(forceRes.data) ? forceRes.data : [])
        const codes = Array.isArray(penalRes.data?.codes) ? penalRes.data.codes : []
        setPenalCodes(codes)
      } catch (error) {
        console.error('Lookup fetch error:', error)
      }
    }

    fetchData()
  }, [])

  const normalizedQuery = query.trim().toLowerCase()

  const openReportDetail = async (reportType, id) => {
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }

      const endpointMap = {
        arrest: `/api/arrest-reports/${id}`,
        incident: `/api/incident-reports/${id}`,
        traffic: `/api/traffic-reports/${id}`,
        statement: `/api/statement-reports/${id}`,
        force: `/api/force-reports/${id}`
      }

      const endpoint = endpointMap[reportType]
      if (!endpoint) return

      const response = await axios.get(endpoint, { headers })
      const payload = response.data

      if (reportType === 'arrest') {
        setSelectedReport({
          ...payload,
          fingerprint_urls: parseArrayField(payload.fingerprint_urls),
          seized_items_parsed: parseSeizedItems(payload.seized_items),
          charges_parsed: parseChargesField(payload.charges)
        })
      } else if (reportType === 'statement') {
        setSelectedReport({
          ...payload,
          involved_persons_parsed: parseInvolvedPersons(payload.involved_persons, payload)
        })
      } else {
        setSelectedReport(payload)
      }
      setSelectedReportType(reportType)
    } catch (error) {
      console.error('Lookup detail error:', error)
    }
  }

  const personResults = useMemo(() => {
    if (!normalizedQuery) return []

    const hits = []
    const pushHit = (reportType, report, name, citizenId) => {
      if (!matchesQuery([name, citizenId, getReportRef(reportType, report)], normalizedQuery)) return
      hits.push({
        key: `${reportType}-${report.id}-${name || 'unknown'}`,
        reportType,
        id: report.id,
        typeLabel: REPORT_TYPE_LABELS[reportType],
        name: name || '-',
        citizenId: citizenId || '-',
        reportRef: getReportRef(reportType, report)
      })
    }

    arrestReports.forEach((report) => {
      pushHit('arrest', report, report.suspect_name, report.suspect_citizen_id)
    })

    incidentReports.forEach((report) => {
      pushHit('incident', report, report.suspect_name, report.suspect_citizen_id)
      pushHit('incident', report, report.title, report.report_number)
    })

    statementReports.forEach((report) => {
      const persons = parseInvolvedPersons(report.involved_persons, report)
      persons.forEach((person) => pushHit('statement', report, person.name, person.citizen_id))
      pushHit('statement', report, report.suspect_name, report.suspect_citizen_id)
      pushHit('statement', report, report.officer_name, report.officer_badge)
    })

    forceReports.forEach((report) => {
      pushHit('force', report, report.subject_name, report.subject_citizen_id)
      pushHit('force', report, report.officer_name, report.officer_badge)
      pushHit('force', report, report.related_incident_subject_name, report.related_incident_report_number)
    })

    trafficReports.forEach((report) => {
      pushHit('traffic', report, report.driver_name, report.driver_license)
    })

    const seen = new Set()
    return hits.filter((hit) => {
      if (seen.has(hit.key)) return false
      seen.add(hit.key)
      return true
    })
  }, [arrestReports, incidentReports, statementReports, forceReports, trafficReports, normalizedQuery])

  const textResults = useMemo(() => {
    if (!normalizedQuery) return []

    const hits = []
    const pushTextHit = (reportType, report, fields, label) => {
      const matchedField = fields.find((field) => String(field.value || '').toLowerCase().includes(normalizedQuery))
      if (!matchedField) return

      hits.push({
        key: `${reportType}-text-${report.id}-${matchedField.key}`,
        reportType,
        id: report.id,
        typeLabel: REPORT_TYPE_LABELS[reportType],
        label,
        snippet: truncateText(matchedField.value),
        reportRef: getReportRef(reportType, report)
      })
    }

    arrestReports.forEach((report) => {
      pushTextHit('arrest', report, [
        { key: 'incident', value: report.incident_details },
        { key: 'notes', value: report.notes }
      ], 'Tutuklama açıklaması')
    })

    incidentReports.forEach((report) => {
      pushTextHit('incident', report, [
        { key: 'description', value: report.description },
        { key: 'details', value: report.incident_details },
        { key: 'title', value: report.title }
      ], 'Olay açıklaması')
    })

    statementReports.forEach((report) => {
      pushTextHit('statement', report, [
        { key: 'statement', value: report.statement_text },
        { key: 'notes', value: report.notes },
        { key: 'incident', value: report.incident_details }
      ], 'İfade metni')
    })

    forceReports.forEach((report) => {
      pushTextHit('force', report, [
        { key: 'reason', value: report.force_reason },
        { key: 'notes', value: report.notes },
        { key: 'narrative', value: report.narrative }
      ], 'Güç kullanım açıklaması')
    })

    trafficReports.forEach((report) => {
      pushTextHit('traffic', report, [
        { key: 'reason', value: report.primary_reason },
        { key: 'notes', value: report.officer_notes },
        { key: 'location', value: report.stop_location }
      ], 'Trafik notu')
    })

    const seen = new Set()
    return hits.filter((hit) => {
      if (seen.has(hit.key)) return false
      seen.add(hit.key)
      return true
    })
  }, [arrestReports, incidentReports, statementReports, forceReports, trafficReports, normalizedQuery])

  const selectedChargeRows = selectedReportType === 'arrest' ? parseChargesField(selectedReport?.charges) : []
  const selectedBarcodeBars = selectedReportType === 'arrest' ? buildBarcodeBars(selectedReport?.report_number || `AR-${selectedReport?.id || '0000'}`) : []
  const selectedNarrative = selectedReportType === 'arrest'
    ? [selectedReport?.incident_details, selectedReport?.notes].filter(Boolean).join('\n\n')
    : ''
  const selectedApproval = selectedReportType === 'arrest' ? getApprovalStatusMeta(selectedReport?.approval_status) : null

  const numberResults = useMemo(() => {
    if (!normalizedQuery) return []

    const hits = []
    const pushNumberHit = (reportType, report, name, numberLabel, numberValue) => {
      if (!matchesQuery([numberValue], normalizedQuery)) return
      hits.push({
        key: `${reportType}-number-${report.id}-${numberLabel}`,
        reportType,
        id: report.id,
        typeLabel: REPORT_TYPE_LABELS[reportType],
        name: name || '-',
        numberLabel,
        numberValue: numberValue || '-',
        reportRef: getReportRef(reportType, report)
      })
    }

    arrestReports.forEach((report) => {
      pushNumberHit('arrest', report, report.suspect_name, 'Telefon', report.phone)
      pushNumberHit('arrest', report, report.suspect_name, 'Kimlik', report.suspect_citizen_id)
    })

    statementReports.forEach((report) => {
      pushNumberHit('statement', report, report.suspect_name, 'Telefon', report.phone)
      const persons = parseInvolvedPersons(report.involved_persons, report)
      persons.forEach((person, index) => {
        pushNumberHit('statement', report, person.name, `Kimlik ${index + 1}`, person.citizen_id)
      })
    })

    trafficReports.forEach((report) => {
      pushNumberHit('traffic', report, report.driver_name, 'Ehliyet', report.driver_license)
    })

    forceReports.forEach((report) => {
      pushNumberHit('force', report, report.subject_name, 'Kimlik', report.subject_citizen_id)
      pushNumberHit('force', report, report.officer_name, 'Rozet', report.officer_badge)
    })

    const seen = new Set()
    return hits.filter((hit) => {
      if (seen.has(hit.key)) return false
      seen.add(hit.key)
      return true
    })
  }, [arrestReports, statementReports, trafficReports, forceReports, normalizedQuery])

  const plateResults = useMemo(() => {
    if (!normalizedQuery) return []

    const arrestMatches = arrestReports
      .filter((report) => String(report.vehicle_plate || '').toLowerCase().includes(normalizedQuery))
      .map((report) => ({ type: 'Tutuklama', reportType: 'arrest', id: report.id, plate: report.vehicle_plate, detail: report.suspect_name }))

    const incidentMatches = incidentReports
      .filter((report) => String(report.vehicle_plate || '').toLowerCase().includes(normalizedQuery))
      .map((report) => ({ type: 'Olay', reportType: 'incident', id: report.id, plate: report.vehicle_plate, detail: report.title }))

    const trafficMatches = trafficReports
      .filter((report) => String(report.vehicle_plate || '').toLowerCase().includes(normalizedQuery))
      .map((report) => ({ type: 'Trafik', reportType: 'traffic', id: report.id, plate: report.vehicle_plate, detail: report.primary_reason || report.stop_location }))

    return [...arrestMatches, ...incidentMatches, ...trafficMatches]
  }, [arrestReports, incidentReports, trafficReports, normalizedQuery])

  const matchedProfiles = useMemo(() => {
    if (!normalizedQuery) return []

    const grouped = arrestReports.reduce((map, report) => {
      const key = (report.suspect_citizen_id || '').trim() || `name:${String(report.suspect_name || '').trim().toLowerCase()}`
      const list = map.get(key) || []
      list.push(report)
      map.set(key, list)
      return map
    }, new Map())

    const profiles = Array.from(grouped.entries()).map(([key, reports]) => {
      const sorted = [...reports].sort((a, b) => {
        const aTs = new Date(a.arrest_date || a.created_at || 0).getTime()
        const bTs = new Date(b.arrest_date || b.created_at || 0).getTime()
        return bTs - aTs
      })
      const latest = sorted[0] || {}

      return {
        key,
        suspect_name: latest.suspect_name || '-',
        suspect_citizen_id: latest.suspect_citizen_id || '-',
        phone: latest.phone || '-',
        address: latest.location || '-',
        mugshot_url: latest.mugshot_url || '',
        vehicle_plate: latest.vehicle_plate || '-',
        arrest_count: sorted.length,
        risk_score: buildRiskScore(sorted),
        latest_report_number: latest.report_number || `#${latest.id || '-'}`,
        latest_report_id: latest.id
      }
    })

    return profiles.filter((profile) =>
      [profile.suspect_name, profile.suspect_citizen_id, profile.phone, profile.address]
        .some((value) => String(value || '').toLowerCase().includes(normalizedQuery))
    )
  }, [arrestReports, normalizedQuery])

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <h1 className="text-2xl font-bold text-white">Sorgu Merkezi</h1>
        <p className="text-sm text-gray-400 mt-1">
          Tutuklama, olay, ifade, güç kullanım ve trafik raporlarında kişi, plaka, numara ve metin araması
        </p>

        <div className="relative mt-4">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9"
            placeholder="Ad, ID, telefon, plaka, rapor no veya ifade metni..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-4 gap-4">
        <div className="card border border-slate-700/70">
          <div className="flex items-center gap-2 mb-3">
            <Fingerprint className="w-4 h-4 text-red-300" />
            <h2 className="font-semibold">Kişi & Kimlik</h2>
          </div>
          <p className="text-xs text-gray-400 mb-3">Eşleşme: {personResults.length}</p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {personResults.map((row) => (
              <div key={row.key} className="rounded border border-slate-600 p-2 text-xs bg-slate-800/70">
                <p className="text-cyan-200 font-medium">{row.typeLabel}</p>
                <p className="text-white font-medium">{row.name}</p>
                <p className="text-gray-300">Kimlik: {row.citizenId}</p>
                <p className="text-gray-300">Rapor: {row.reportRef}</p>
                <button type="button" onClick={() => openReportDetail(row.reportType, row.id)} className="mt-2 text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Raporu Görüntüle
                </button>
              </div>
            ))}
            {!personResults.length && <p className="text-xs text-gray-500">Sonuç yok</p>}
          </div>
        </div>

        <div className="card border border-slate-700/70">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-violet-300" />
            <h2 className="font-semibold">Metin & İfade</h2>
          </div>
          <p className="text-xs text-gray-400 mb-3">Eşleşme: {textResults.length}</p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {textResults.map((row) => (
              <div key={row.key} className="rounded border border-slate-600 p-2 text-xs bg-slate-800/70">
                <p className="text-violet-200 font-medium">{row.typeLabel} · {row.label}</p>
                <p className="text-gray-300">Rapor: {row.reportRef}</p>
                <p className="text-gray-200 mt-1 leading-relaxed">{row.snippet}</p>
                <button type="button" onClick={() => openReportDetail(row.reportType, row.id)} className="mt-2 text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Raporu Görüntüle
                </button>
              </div>
            ))}
            {!textResults.length && <p className="text-xs text-gray-500">Sonuç yok</p>}
          </div>
        </div>

        <div className="card border border-slate-700/70">
          <div className="flex items-center gap-2 mb-3">
            <Phone className="w-4 h-4 text-cyan-300" />
            <h2 className="font-semibold">Numara Sorgulama</h2>
          </div>
          <p className="text-xs text-gray-400 mb-3">Eşleşme: {numberResults.length}</p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {numberResults.map((row) => (
              <div key={row.key} className="rounded border border-slate-600 p-2 text-xs bg-slate-800/70">
                <p className="text-cyan-200 font-medium">{row.typeLabel}</p>
                <p className="text-white font-medium">{row.name}</p>
                <p className="text-gray-300">{row.numberLabel}: {row.numberValue}</p>
                <p className="text-gray-300">Rapor: {row.reportRef}</p>
                <button type="button" onClick={() => openReportDetail(row.reportType, row.id)} className="mt-2 text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Raporu Görüntüle
                </button>
              </div>
            ))}
            {!numberResults.length && <p className="text-xs text-gray-500">Sonuç yok</p>}
          </div>
        </div>

        <div className="card border border-slate-700/70">
          <div className="flex items-center gap-2 mb-3">
            <CarFront className="w-4 h-4 text-amber-300" />
            <h2 className="font-semibold">Plaka Sorgulama</h2>
          </div>
          <p className="text-xs text-gray-400 mb-3">Eşleşme: {plateResults.length}</p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {plateResults.map((row) => (
              <div key={`plate-${row.type}-${row.id}`} className="rounded border border-slate-600 p-2 text-xs bg-slate-800/70">
                <p className="text-white font-medium">{row.plate || '-'}</p>
                <p className="text-gray-300">Tür: {row.type}</p>
                <p className="text-gray-300">Detay: {row.detail || '-'}</p>
                <button type="button" onClick={() => openReportDetail(row.reportType, row.id)} className="mt-2 text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Raporu Görüntüle
                </button>
              </div>
            ))}
            {!plateResults.length && <p className="text-xs text-gray-500">Sonuç yok</p>}
          </div>
        </div>
      </div>

      {normalizedQuery && matchedProfiles.length > 0 && (
        <div className="card border border-slate-700/70">
          <div className="flex items-center gap-2 mb-3">
            <UserRound className="w-4 h-4 text-indigo-300" />
            <h2 className="font-semibold">Eşleşen Tutuklu Profilleri</h2>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {matchedProfiles.map((profile) => (
              <div key={profile.key} className="rounded border border-slate-600 p-2 text-xs bg-slate-800/70">
                <div className="flex gap-2">
                  <div className="w-12 h-12 rounded overflow-hidden border border-slate-500 bg-slate-900 flex items-center justify-center">
                    {profile.mugshot_url ? (
                      <img src={profile.mugshot_url} alt={profile.suspect_name} className="w-full h-full object-cover" />
                    ) : (
                      <UserRound className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">{profile.suspect_name}</p>
                    <p className="text-gray-300">ID: {profile.suspect_citizen_id}</p>
                    <p className="text-gray-300">Tel: {profile.phone}</p>
                    <p className="text-gray-300">Adres: {profile.address}</p>
                    {profile.vehicle_plate && profile.vehicle_plate !== '-' && <p className="text-gray-300">Plaka: {profile.vehicle_plate}</p>}
                    <p className="text-gray-300">Risk: {profile.risk_score} | Sabıka: {profile.arrest_count}</p>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-gray-300">Son Rapor: {profile.latest_report_number}</span>
                  <button type="button" onClick={() => openReportDetail('arrest', profile.latest_report_id)} className="text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
                    <Eye className="w-3 h-3" /> Gör
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedReport && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          {selectedReportType === 'arrest' ? (
            <div className="bg-white w-[210mm] min-h-[297mm] p-6 shadow-2xl max-h-[90vh] overflow-y-auto text-gray-900">
              <div className="flex justify-end mb-2">
                <button type="button" onClick={() => { setSelectedReport(null); setSelectedReportType('') }} className="text-gray-500 hover:text-gray-800">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="border border-gray-300 mb-3 p-2 text-[11px]">
                <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                  <img src={LAPD_LOGO_SRC} alt="LAPD" className="w-10 h-10 object-contain rounded-full border border-gray-300" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  <div>
                    <p className="font-bold text-sm leading-tight">LOS ANGELES POLICE DEPT.</p>
                    <p className="text-[10px] leading-tight">Kayıt Yönetim Sistemi | Kayıt ve Kanıt Raporu</p>
                    <p className="text-[9px] text-gray-600">RESMİ TUTUKLAMA VE KANIT RAPORU</p>
                  </div>
                  <div className="text-center min-w-[190px]">
                    <div className="h-3 mb-1 flex items-end justify-center overflow-hidden border border-gray-300">
                      {selectedBarcodeBars.map((bar) => (
                        <span key={bar.id} className="h-full" style={{ width: bar.wide ? '2px' : '1px', backgroundColor: bar.black ? '#111827' : 'transparent' }} />
                      ))}
                    </div>
                    <p className="text-[10px] font-semibold">OLAY NO: {selectedReport.report_number || `AR-${selectedReport.id}`}</p>
                    <p className="text-[10px] text-gray-500">{selectedReport.arrest_date || '-'} {selectedReport.arrest_time || ''}</p>
                  </div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. KİŞİ KİMLİK TESPİTİ</div>
                <div className="grid grid-cols-2 gap-2 p-2 border-b border-gray-300">
                  <div className="border border-gray-300 p-1 h-[185px] flex items-center justify-center">
                    {selectedReport.mugshot_url ? <img src={selectedReport.mugshot_url} alt="Mugshot" className="w-full h-[164px] object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : <span className="text-gray-400">MUGSHOT BEKLENİYOR</span>}
                  </div>
                  <div className="border border-gray-300 p-1 h-[185px]">
                    <p className="text-center text-[10px] font-semibold mb-1">ON PARMAK İZİ SINIFLANDIRMASI</p>
                    <div className="grid grid-cols-5 gap-1">
                      {(selectedReport.fingerprint_urls || []).map((url, index) => (
                        <img key={index} src={url} alt={`Fingerprint ${index + 1}`} className="w-full h-[60px] object-contain border border-gray-200" />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-4 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Ad Soyad:</b> {selectedReport.suspect_name || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Doğum:</b> {selectedReport.birth_date || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Yaş:</b> {selectedReport.age || '-'}</div>
                  <div className="p-2"><b>ID:</b> {selectedReport.suspect_citizen_id || '-'}</div>
                </div>
                <div className="grid grid-cols-5 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Telefon:</b> {selectedReport.phone || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Cinsiyet:</b> {selectedReport.gender || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Irk:</b> {selectedReport.race || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Boy:</b> {selectedReport.height || '-'}</div>
                  <div className="p-2"><b>Kilo:</b> {selectedReport.weight || '-'}</div>
                </div>
                <div className="grid grid-cols-4">
                  <div className="border-r border-gray-300 p-2"><b>Göz:</b> {selectedReport.eye_color || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Saç:</b> {selectedReport.hair_color || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Meslek:</b> {selectedReport.occupation || '-'}</div>
                  <div className="p-2"><b>Adres:</b> {selectedReport.location || '-'}</div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. TUTUKLAMA BİLGİSİ</div>
                <div className="grid grid-cols-4 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>Saat:</b> {selectedReport.arrest_time || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>İstasyon:</b> {selectedReport.station || '-'}</div>
                  <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {selectedReport.officer_badge || '-'}</div>
                  <div className="p-2"><b>Memur:</b> {selectedReport.officer_name || '-'}</div>
                </div>
                <div className="grid grid-cols-2 border-b border-gray-300">
                  <div className="border-r border-gray-300 p-2"><b>İşaret / Dövme:</b> {selectedReport.marks || '-'}</div>
                  <div className="p-2 flex items-center gap-2">
                    <b>Onay Durumu:</b>
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${selectedApproval?.badgeClass || ''}`}>{selectedApproval?.label || 'Beklemede'}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2">
                  <div className="border-r border-gray-300 p-2"><b>Araç Kullanımı:</b> {selectedReport.vehicle_involved ? (selectedReport.vehicle_involved === 'yes' ? 'Var' : selectedReport.vehicle_involved) : '-'}</div>
                  <div className="p-2"><b>Plaka / Araç:</b> {selectedReport.vehicle_plate || '-'}</div>
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. SUÇLAMALAR / MADDALAR</div>
                <ChargeSummarySection charges={selectedChargeRows} penalCodes={penalCodes} />
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. EL KONULANLAR / KANITLAR</div>
                <div className="p-2 space-y-1">
                  {selectedReport.seized_items_parsed?.length ? selectedReport.seized_items_parsed.map((item, index) => (
                    <div key={`${item.item}-${index}`} className="border border-gray-300">
                      <div className="grid grid-cols-12">
                        <div className="col-span-6 p-1 border-r border-gray-300">{item.item || '-'}</div>
                        <div className="col-span-4 p-1 border-r border-gray-300">{item.serial || 'N/A'}</div>
                        <div className="col-span-2 p-1">{item.quantity || '1'}</div>
                      </div>
                      {item.image_url && <div className="p-1 border-t border-gray-300"><img src={item.image_url} alt={`Evidence ${index + 1}`} className="w-20 h-20 object-cover border border-gray-300" /></div>}
                    </div>
                  )) : <p className="text-gray-400">Kanıt eklenmedi.</p>}
                </div>
              </div>

              <div className="border border-gray-300 mb-3 text-[11px]">
                <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">5. MEMURUN AÇIKLAMASI</div>
                <div className="p-2 min-h-[120px] whitespace-pre-wrap leading-relaxed">{selectedNarrative || 'Açıklama girilmedi.'}</div>
              </div>
            </div>
          ) : (
            <div className="card w-full max-w-2xl border border-slate-600 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">
                  {REPORT_TYPE_LABELS[selectedReportType] || 'Rapor'} · {getReportRef(selectedReportType, selectedReport)}
                </h3>
                <button type="button" onClick={() => { setSelectedReport(null); setSelectedReportType('') }} className="p-1 rounded hover:bg-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedReportType === 'incident' && (
                <div className="space-y-2 text-sm">
                  <p><b>Rapor ID:</b> #{selectedReport.id}</p>
                  <p><b>Başlık:</b> {selectedReport.title || '-'}</p>
                  <p><b>Tip:</b> {selectedReport.incident_type || '-'}</p>
                  <p><b>Lokasyon:</b> {selectedReport.location || '-'}</p>
                  <p><b>Plaka:</b> {selectedReport.vehicle_plate || '-'}</p>
                  <p><b>Şüpheli:</b> {selectedReport.suspect_name || '-'}</p>
                  {(selectedReport.description || selectedReport.incident_details) && (
                    <div className="rounded border border-slate-600 p-2 text-xs whitespace-pre-wrap text-gray-200">
                      {selectedReport.description || selectedReport.incident_details}
                    </div>
                  )}
                </div>
              )}

              {selectedReportType === 'traffic' && (
                <div className="space-y-2 text-sm">
                  <p><b>Tutanak:</b> {selectedReport.citation_number || `#${selectedReport.id}`}</p>
                  <p><b>Plaka:</b> {selectedReport.vehicle_plate || '-'}</p>
                  <p><b>Sürücü:</b> {selectedReport.driver_name || '-'}</p>
                  <p><b>Ehliyet:</b> {selectedReport.driver_license || '-'}</p>
                  <p><b>Sebep:</b> {selectedReport.primary_reason || '-'}</p>
                  <p><b>Toplam Ceza:</b> ${Number(selectedReport.total_fine || 0)}</p>
                  {selectedReport.officer_notes && (
                    <div className="rounded border border-slate-600 p-2 text-xs whitespace-pre-wrap text-gray-200">
                      {selectedReport.officer_notes}
                    </div>
                  )}
                </div>
              )}

              {selectedReportType === 'statement' && (
                <div className="space-y-2 text-sm">
                  <p><b>Rapor No:</b> {selectedReport.report_number || `IF-${selectedReport.id}`}</p>
                  <p><b>Memur:</b> {selectedReport.officer_name || '-'} ({selectedReport.officer_badge || '-'})</p>
                  <p><b>Onay:</b> {getApprovalStatusMeta(selectedReport.approval_status).label}</p>
                  <div>
                    <p className="font-semibold mb-1">İfade Veren Kişiler</p>
                    <div className="space-y-1 text-xs">
                      {(selectedReport.involved_persons_parsed || []).map((person, index) => (
                        <div key={index} className="rounded border border-slate-600 p-2">
                          <p><b>Ad:</b> {person.name || '-'}</p>
                          <p><b>ID:</b> {person.citizen_id || '-'}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold mb-1">İfade Metni</p>
                    <div className="rounded border border-slate-600 p-2 text-xs whitespace-pre-wrap text-gray-200 min-h-[100px]">
                      {selectedReport.statement_text || selectedReport.incident_details || 'İfade metni yok.'}
                    </div>
                  </div>
                </div>
              )}

              {selectedReportType === 'force' && (
                <div className="space-y-2 text-sm">
                  <p><b>Rapor No:</b> {selectedReport.report_number || `UOF-${selectedReport.id}`}</p>
                  <p><b>Konu Kişi:</b> {selectedReport.subject_name || '-'}</p>
                  <p><b>Kimlik:</b> {selectedReport.subject_citizen_id || '-'}</p>
                  <p><b>Memur:</b> {selectedReport.officer_name || '-'} ({selectedReport.officer_badge || '-'})</p>
                  <p><b>Onay:</b> {getApprovalStatusMeta(selectedReport.approval_status).label}</p>
                  {(selectedReport.related_incident_report_number || selectedReport.related_arrest_report_number) && (
                    <p><b>Bağlı Rapor:</b> {selectedReport.related_incident_report_number || selectedReport.related_arrest_report_number}</p>
                  )}
                  <div>
                    <p className="font-semibold mb-1">Güç Kullanım Gerekçesi</p>
                    <div className="rounded border border-slate-600 p-2 text-xs whitespace-pre-wrap text-gray-200 min-h-[80px]">
                      {selectedReport.force_reason || selectedReport.narrative || 'Açıklama yok.'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default LookupCenter
