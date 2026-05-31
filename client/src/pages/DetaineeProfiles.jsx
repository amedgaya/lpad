import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { Search, UserRound, ShieldAlert, Eye } from 'lucide-react'
import ChargeSummarySection from '../components/ChargeSummarySection'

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
  if (status === 'approved') return { label: 'Onaylandı', badgeClass: 'bg-green-100 text-green-700 border-green-300' }
  if (status === 'rejected') return { label: 'Reddedildi', badgeClass: 'bg-red-100 text-red-700 border-red-300' }
  return { label: 'Beklemede', badgeClass: 'bg-yellow-100 text-yellow-700 border-yellow-300' }
}

const LAPD_LOGO_SRC = '/lapd.png'

const getRiskMeta = (score) => {
  if (score >= 80) return { level: 'KRİTİK', className: 'bg-red-500/20 text-red-300 border-red-500/40' }
  if (score >= 60) return { level: 'YÜKSEK', className: 'bg-orange-500/20 text-orange-300 border-orange-500/40' }
  if (score >= 35) return { level: 'ORTA', className: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' }
  return { level: 'DÜŞÜK', className: 'bg-green-500/20 text-green-300 border-green-500/40' }
}

const buildRiskScore = (reports) => {
  const arrestCount = reports.length
  const approvedCount = reports.filter((report) => report.approval_status === 'approved').length
  const totalCharges = reports.reduce((sum, report) => sum + parseChargesField(report.charges).length, 0)
  const violentHits = reports.reduce((sum, report) => {
    const text = parseChargesField(report.charges)
      .map((charge) => `${charge.code || ''} ${charge.title || ''}`.toLowerCase())
      .join(' ')
    const keywordMatches = ['assault', 'battery', 'weapon', 'murder', 'homicide', 'robbery', 'kidnap', 'silah', 'saldiri']
      .filter((keyword) => text.includes(keyword)).length
    return sum + keywordMatches
  }, 0)

  return Math.min(100, arrestCount * 18 + approvedCount * 8 + totalCharges * 4 + violentHits * 6)
}

function DetaineeProfiles() {
  const [query, setQuery] = useState('')
  const [arrestReports, setArrestReports] = useState([])
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [selectedArrestReport, setSelectedArrestReport] = useState(null)
  const [penalCodes, setPenalCodes] = useState([])

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const token = localStorage.getItem('token')
        const [arrestRes, penalRes] = await Promise.all([
          axios.get('/api/arrest-reports', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get('/api/penal-codes')
        ])
        setArrestReports(arrestRes.data)
        const codes = Array.isArray(penalRes.data?.codes) ? penalRes.data.codes : []
        setPenalCodes(codes)
      } catch (error) {
        console.error('Detainee profile fetch error:', error)
      }
    }

    fetchReports()
  }, [])

  const normalizedQuery = query.trim().toLowerCase()

  const profiles = useMemo(() => {
    const grouped = arrestReports.reduce((map, report) => {
      const key = (report.suspect_citizen_id || '').trim() || `name:${String(report.suspect_name || '').trim().toLowerCase()}`
      const list = map.get(key) || []
      list.push(report)
      map.set(key, list)
      return map
    }, new Map())

    const rows = Array.from(grouped.entries()).map(([key, reports]) => {
      const sorted = [...reports].sort((a, b) => {
        const aTs = new Date(a.arrest_date || a.created_at || 0).getTime()
        const bTs = new Date(b.arrest_date || b.created_at || 0).getTime()
        return bTs - aTs
      })
      const latest = sorted[0] || {}
      const riskScore = buildRiskScore(sorted)
      const riskMeta = getRiskMeta(riskScore)

      return {
        profile_key: key,
        suspect_name: latest.suspect_name || '-',
        suspect_citizen_id: latest.suspect_citizen_id || '-',
        phone: latest.phone || '-',
        address: latest.location || '-',
        mugshot_url: latest.mugshot_url || '',
        latest_report_number: latest.report_number || `#${latest.id || '-'}`,
        arrest_count: sorted.length,
        risk_score: riskScore,
        risk_level: riskMeta.level,
        risk_class: riskMeta.className,
        recent_reports: sorted.slice(0, 6),
        latest_report: latest
      }
    })

    if (!normalizedQuery) return rows

    return rows.filter((profile) =>
      [profile.suspect_name, profile.suspect_citizen_id, profile.phone, profile.address]
        .some((value) => String(value || '').toLowerCase().includes(normalizedQuery))
    )
  }, [arrestReports, normalizedQuery])

  const openArrestReportOutput = async (reportId) => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`/api/arrest-reports/${reportId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const report = response.data
      setSelectedArrestReport({
        ...report,
        fingerprint_urls: parseArrayField(report.fingerprint_urls),
        seized_items_parsed: parseSeizedItems(report.seized_items)
      })
    } catch (error) {
      console.error('Arrest output fetch error:', error)
    }
  }

  const selectedChargeRows = parseChargesField(selectedArrestReport?.charges)
  const selectedBarcodeBars = buildBarcodeBars(selectedArrestReport?.report_number || `AR-${selectedArrestReport?.id || '0000'}`)
  const selectedNarrative = [selectedArrestReport?.incident_details, selectedArrestReport?.notes]
    .filter(Boolean)
    .join('\n\n')
  const selectedApproval = getApprovalStatusMeta(selectedArrestReport?.approval_status)

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <h1 className="text-2xl font-bold text-white">Tutuklu Profilleri</h1>
        <p className="text-sm text-gray-400 mt-1">Tutuklama raporlarından otomatik profil ve risk değerlendirmesi</p>

        <div className="relative mt-4">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9"
            placeholder="Ad, citizen id, telefon veya adres ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {profiles.map((profile) => (
          <div key={profile.profile_key} className="rounded-xl border border-slate-600 bg-slate-800/70 p-3">
            <div className="flex gap-3">
              <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-500 bg-slate-900 flex items-center justify-center">
                {profile.mugshot_url ? (
                  <img src={profile.mugshot_url} alt={profile.suspect_name} className="w-full h-full object-cover" />
                ) : (
                  <UserRound className="w-6 h-6 text-slate-500" />
                )}
              </div>
              <div className="flex-1 text-xs">
                <p className="text-white font-semibold text-sm">{profile.suspect_name}</p>
                <p className="text-gray-300">Citizen ID: {profile.suspect_citizen_id}</p>
                <p className="text-gray-300">Telefon: {profile.phone}</p>
                <p className="text-gray-300">Adres: {profile.address}</p>
              </div>
              <div className={`h-fit px-2 py-1 rounded-full border text-[10px] font-semibold ${profile.risk_class}`}>
                {profile.risk_level} ({profile.risk_score})
              </div>
            </div>

            <div className="mt-3 text-xs">
              <p className="text-slate-300">Toplam Tutuklama: <span className="text-white font-semibold">{profile.arrest_count}</span></p>
              <p className="text-slate-300">Son Rapor: <span className="text-white">{profile.latest_report_number}</span></p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {profile.recent_reports.map((report) => (
                <button
                  key={`recent-arrest-${report.id}`}
                  type="button"
                  onClick={() => setSelectedProfile({ ...profile, latest_report: report })}
                  className="px-2 py-1 rounded border border-slate-500 text-[11px] text-cyan-300 hover:bg-slate-700 inline-flex items-center gap-1"
                >
                  <Eye className="w-3 h-3" /> #{report.report_number || report.id}
                </button>
              ))}
            </div>

            <div className="mt-3 inline-flex items-center gap-1 text-[11px] text-orange-300">
              <ShieldAlert className="w-3 h-3" />
              Risk puanı sabıka yoğunluğu ve suç içeriklerine göre hesaplanır.
            </div>
          </div>
        ))}
      </div>

      {selectedProfile && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl border border-slate-600 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Tutuklu Profil Detayı</h3>
              <button type="button" onClick={() => setSelectedProfile(null)} className="p-1 rounded hover:bg-slate-700">Kapat</button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <p><b>Ad:</b> {selectedProfile.suspect_name}</p>
              <p><b>Citizen ID:</b> {selectedProfile.suspect_citizen_id}</p>
              <p><b>Telefon:</b> {selectedProfile.phone}</p>
              <p><b>Adres:</b> {selectedProfile.address}</p>
              <p><b>Risk:</b> {selectedProfile.risk_level} ({selectedProfile.risk_score})</p>
              <p><b>Toplam Tutuklama:</b> {selectedProfile.arrest_count}</p>
            </div>

            <div className="mt-4 border border-slate-600 rounded p-3 text-sm">
              <p className="font-semibold mb-2">Seçili Rapor Özeti</p>
              <p><b>Rapor No:</b> {selectedProfile.latest_report.report_number || `#${selectedProfile.latest_report.id}`}</p>
              <p><b>Memur:</b> {selectedProfile.latest_report.officer_name || '-'}</p>
              <p><b>Tarih:</b> {selectedProfile.latest_report.arrest_date || '-'}</p>
              <p><b>Plaka:</b> {selectedProfile.latest_report.vehicle_plate || '-'}</p>
              <button
                type="button"
                onClick={() => openArrestReportOutput(selectedProfile.latest_report.id)}
                className="mt-3 btn btn-primary text-xs"
              >
                Raporu Görüntüle
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedArrestReport && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4">
          <div className="bg-white w-[210mm] min-h-[297mm] p-6 shadow-2xl max-h-[90vh] overflow-y-auto text-gray-900">
            <div className="flex justify-end mb-2">
              <button type="button" onClick={() => setSelectedArrestReport(null)} className="text-gray-500 hover:text-gray-800">Kapat</button>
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
                  <p className="text-[10px] font-semibold">OLAY NO: {selectedArrestReport.report_number || `AR-${selectedArrestReport.id}`}</p>
                  <p className="text-[10px] text-gray-500">{selectedArrestReport.arrest_date || '-'} {selectedArrestReport.arrest_time || ''}</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3 text-[11px]">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">1. KİŞİ KİMLİK TESPİTİ</div>
              <div className="grid grid-cols-2 gap-2 p-2 border-b border-gray-300">
                <div className="border border-gray-300 p-1 h-[185px] flex items-center justify-center">
                  {selectedArrestReport.mugshot_url ? <img src={selectedArrestReport.mugshot_url} alt="Mugshot" className="w-full h-[164px] object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : <span className="text-gray-400">MUGSHOT BEKLENİYOR</span>}
                </div>
                <div className="border border-gray-300 p-1 h-[185px]">
                  <p className="text-center text-[10px] font-semibold mb-1">ON PARMAK İZİ SINIFLANDIRMASI</p>
                  <div className="grid grid-cols-5 gap-1">
                    {(selectedArrestReport.fingerprint_urls || []).map((url, index) => (
                      <img key={index} src={url} alt={`Fingerprint ${index + 1}`} className="w-full h-[60px] object-contain border border-gray-200" />
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-4 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Ad Soyad:</b> {selectedArrestReport.suspect_name || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Doğum:</b> {selectedArrestReport.birth_date || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Yaş:</b> {selectedArrestReport.age || '-'}</div>
                <div className="p-2"><b>ID:</b> {selectedArrestReport.suspect_citizen_id || '-'}</div>
              </div>
              <div className="grid grid-cols-5 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Telefon:</b> {selectedArrestReport.phone || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Cinsiyet:</b> {selectedArrestReport.gender || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Irk:</b> {selectedArrestReport.race || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Boy:</b> {selectedArrestReport.height || '-'}</div>
                <div className="p-2"><b>Kilo:</b> {selectedArrestReport.weight || '-'}</div>
              </div>
              <div className="grid grid-cols-4">
                <div className="border-r border-gray-300 p-2"><b>Göz:</b> {selectedArrestReport.eye_color || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Saç:</b> {selectedArrestReport.hair_color || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Meslek:</b> {selectedArrestReport.occupation || '-'}</div>
                <div className="p-2"><b>Adres:</b> {selectedArrestReport.location || '-'}</div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3 text-[11px]">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">2. TUTUKLAMA BİLGİSİ</div>
              <div className="grid grid-cols-4 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>Saat:</b> {selectedArrestReport.arrest_time || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>İstasyon:</b> {selectedArrestReport.station || '-'}</div>
                <div className="border-r border-gray-300 p-2"><b>Rozet:</b> {selectedArrestReport.officer_badge || '-'}</div>
                <div className="p-2"><b>Memur:</b> {selectedArrestReport.officer_name || '-'}</div>
              </div>
              <div className="grid grid-cols-2 border-b border-gray-300">
                <div className="border-r border-gray-300 p-2"><b>İşaret / Dövme:</b> {selectedArrestReport.marks || '-'}</div>
                <div className="p-2 flex items-center gap-2">
                  <b>Onay Durumu:</b>
                  <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${selectedApproval.badgeClass}`}>{selectedApproval.label}</span>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 mb-3 text-[11px]">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">3. SUÇLAMALAR / MADDALAR</div>
              <ChargeSummarySection charges={selectedChargeRows} penalCodes={penalCodes} />
            </div>

            <div className="border border-gray-300 mb-3 text-[11px]">
              <div className="bg-slate-900 text-white px-2 py-1 text-[10px] font-bold">4. EL KONULANLAR / KANITLAR</div>
              <div className="p-2 space-y-1">
                {selectedArrestReport.seized_items_parsed?.length ? selectedArrestReport.seized_items_parsed.map((item, index) => (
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
        </div>
      )}
    </div>
  )
}

export default DetaineeProfiles
