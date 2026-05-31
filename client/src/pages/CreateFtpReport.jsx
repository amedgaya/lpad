import { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, Save, GraduationCap, Check, X } from 'lucide-react'
import { getRankName, canApproveReport } from '../utils/ranks'

const makeReportNumber = () => {
  const now = new Date()
  return `FTP-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`
}

const todayDate = () => new Date().toISOString().split('T')[0]

const ratingOptions = [
  { value: 'outstanding', label: 'Üstün' },
  { value: 'satisfactory', label: 'Yeterli' },
  { value: 'needs_improvement', label: 'Geliştirilmeli' },
  { value: 'unsatisfactory', label: 'Yetersiz' }
]

const initialForm = () => ({
  report_number: makeReportNumber(),
  trainee_badge: '',
  trainee_name: '',
  report_date: todayDate(),
  shift_phase: 'Gündüz — Faz 1',
  patrol_district: '',
  performance_summary: '',
  strengths: '',
  areas_for_improvement: '',
  narrative: '',
  overall_rating: 'satisfactory',
  approval_status: 'pending'
})

function CreateFtpReport() {
  const { id } = useParams()
  const isEditMode = Boolean(id)
  const location = useLocation()
  const navigate = useNavigate()
  const [trainees, setTrainees] = useState([])
  const [ftpAccess, setFtpAccess] = useState({ is_fto: false, is_fto_assigned: false })
  const [formData, setFormData] = useState(initialForm)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [readOnly, setReadOnly] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem('token')
        const headers = { Authorization: `Bearer ${token}` }
        const [traineesRes, meRes] = await Promise.all([
          axios.get('/api/ftp/fts', { headers }),
          axios.get('/api/ftp/me', { headers })
        ])
        const me = meRes.data || {}
        let ftsRows = traineesRes.data || []
        if (me.is_fto_assigned && me.badge_number) {
          ftsRows = ftsRows.filter((fts) => fts.fto_badge === me.badge_number)
        }
        setTrainees(ftsRows)
        setFtpAccess(me)

        if (!me.is_fto && !me.is_fto_assigned && me.is_fts) {
          setReadOnly(true)
        }

        if (isEditMode) {
          const reportRes = await axios.get(`/api/ftp-reports/${id}`, { headers })
          const report = reportRes.data
          setFormData({
            report_number: report.report_number || makeReportNumber(),
            trainee_badge: report.trainee_badge || '',
            trainee_name: report.trainee_name || '',
            report_date: report.report_date ? String(report.report_date).slice(0, 10) : todayDate(),
            shift_phase: report.shift_phase || '',
            patrol_district: report.patrol_district || '',
            performance_summary: report.performance_summary || '',
            strengths: report.strengths || '',
            areas_for_improvement: report.areas_for_improvement || '',
            narrative: report.narrative || '',
            overall_rating: report.overall_rating || 'satisfactory',
            approval_status: report.approval_status || 'pending'
          })
          if (!me.is_fto && !me.is_fto_assigned) {
            setReadOnly(true)
          }
          if (report.approval_status === 'approved') {
            setReadOnly(true)
          }
        } else {
          const preselected = location.state?.traineeBadge
          if (preselected) {
            const trainee = (traineesRes.data || []).find((t) => t.badge_number === preselected)
            setFormData((prev) => ({
              ...prev,
              trainee_badge: preselected,
              trainee_name: trainee?.name || ''
            }))
          }
        }
      } catch (loadError) {
        console.error('FTP report load error:', loadError)
        setError(loadError.response?.data?.error || 'Veri yüklenemedi')
      }
    }
    load()
  }, [id, isEditMode, location.state])

  const updateField = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'trainee_badge') {
        const trainee = trainees.find((t) => t.badge_number === value)
        next.trainee_name = trainee?.name || ''
      }
      return next
    })
  }

  const handleApprove = async (status) => {
    if (!id) return
    const label = status === 'approved' ? 'onaylamak' : 'reddetmek'
    if (!confirm(`Bu raporu ${label} istediğinizden emin misiniz?`)) return
    try {
      const token = localStorage.getItem('token')
      await axios.put(`/api/ftp-reports/${id}/approve`, { approval_status: status }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setFormData((prev) => ({ ...prev, approval_status: status }))
      if (status === 'approved') setReadOnly(true)
    } catch (approveError) {
      alert(approveError.response?.data?.error || 'Onay işlemi başarısız')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!ftpAccess.is_fto && !ftpAccess.is_fto_assigned && !readOnly) {
      setError('FTP raporu yazmak için FTO listesine eklenmiş olmanız gerekir')
      return
    }

    if (readOnly) {
      navigate('/dashboard/ftp/reports')
      return
    }

    if (!formData.trainee_badge) {
      setError('Lütfen bir FTS (stajyer) seçin')
      return
    }

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }
      const url = isEditMode ? `/api/ftp-reports/${id}` : '/api/ftp-reports'
      const method = isEditMode ? 'put' : 'post'

      await axios({ method, url, data: formData, headers })
      navigate('/dashboard/ftp/reports')
    } catch (submitError) {
      console.error('FTP submit error:', submitError)
      setError(submitError.response?.data?.error || 'Kayıt başarısız')
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedTrainee = trainees.find((t) => t.badge_number === formData.trainee_badge)
  const ratingLabel = ratingOptions.find((o) => o.value === formData.overall_rating)?.label || formData.overall_rating
  const approvalBadge = formData.approval_status === 'approved'
    ? { label: 'Onaylandı', className: 'bg-green-100 text-green-700 border-green-300' }
    : formData.approval_status === 'rejected'
      ? { label: 'Reddedildi', className: 'bg-red-100 text-red-700 border-red-300' }
      : { label: 'Beklemede', className: 'bg-yellow-100 text-yellow-700 border-yellow-300' }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="card border border-slate-700/70">
        <button
          type="button"
          onClick={() => navigate('/dashboard/ftp/reports')}
          className="flex items-center space-x-2 text-gray-300 hover:text-white mb-4 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>FTP Programına Dön</span>
        </button>

        <div className="flex items-center gap-2 text-teal-300 mb-2">
          <GraduationCap className="w-5 h-5" />
          <span className="text-sm font-semibold">
            {readOnly ? 'FTP Raporu Görüntüle' : isEditMode ? 'FTP Raporu Düzenle' : 'Yeni FTP Raporu'}
          </span>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-300 p-2 rounded text-sm mb-4">{error}</div>
        )}

        {isEditMode && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-gray-400">Onay durumu:</span>
            <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs font-semibold ${approvalBadge.className}`}>
              {approvalBadge.label}
            </span>
            {canApproveReport('ftp') && formData.approval_status === 'pending' && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary text-xs flex items-center gap-1 text-green-400 border-green-600"
                  onClick={() => handleApprove('approved')}
                >
                  <Check className="w-3 h-3" /> Onayla
                </button>
                <button
                  type="button"
                  className="btn btn-secondary text-xs flex items-center gap-1 text-red-400 border-red-600"
                  onClick={() => handleApprove('rejected')}
                >
                  <X className="w-3 h-3" /> Reddet
                </button>
              </>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-300 mb-1">Rapor No</label>
              <input className="input" value={formData.report_number} readOnly />
            </div>
            <div>
              <label className="block text-gray-300 mb-1">Rapor Tarihi</label>
              <input
                type="date"
                className="input"
                value={formData.report_date}
                onChange={(e) => updateField('report_date', e.target.value)}
                disabled={readOnly}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 mb-1">FTS (Stajyer) *</label>
            <select
              className="input"
              value={formData.trainee_badge}
              onChange={(e) => updateField('trainee_badge', e.target.value)}
              disabled={readOnly}
              required
            >
              <option value="">FTS seçin</option>
              {trainees.map((trainee) => (
                <option key={trainee.badge_number} value={trainee.badge_number}>
                  {trainee.badge_number} — {trainee.name} (FTO: {trainee.fto_name || trainee.fto_badge})
                </option>
              ))}
            </select>
            {trainees.length === 0 && !readOnly && (
              <p className="text-xs text-amber-300 mt-1">Önce FTP → FTS menüsünden stajyer ekleyin.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-300 mb-1">Vardiya / Faz</label>
              <input
                className="input"
                value={formData.shift_phase}
                onChange={(e) => updateField('shift_phase', e.target.value)}
                disabled={readOnly}
                placeholder="Örn: Gece — Faz 2"
              />
            </div>
            <div>
              <label className="block text-gray-300 mb-1">Devriye Bölgesi</label>
              <input
                className="input"
                value={formData.patrol_district}
                onChange={(e) => updateField('patrol_district', e.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Genel Performans Özeti</label>
            <textarea
              className="input"
              rows={3}
              value={formData.performance_summary}
              onChange={(e) => updateField('performance_summary', e.target.value)}
              disabled={readOnly}
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Güçlü Yönler</label>
            <textarea
              className="input"
              rows={2}
              value={formData.strengths}
              onChange={(e) => updateField('strengths', e.target.value)}
              disabled={readOnly}
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Geliştirilmesi Gereken Alanlar</label>
            <textarea
              className="input"
              rows={2}
              value={formData.areas_for_improvement}
              onChange={(e) => updateField('areas_for_improvement', e.target.value)}
              disabled={readOnly}
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Detaylı Gözlem / Anlatım</label>
            <textarea
              className="input"
              rows={4}
              value={formData.narrative}
              onChange={(e) => updateField('narrative', e.target.value)}
              disabled={readOnly}
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Genel Değerlendirme</label>
            <select
              className="input"
              value={formData.overall_rating}
              onChange={(e) => updateField('overall_rating', e.target.value)}
              disabled={readOnly}
            >
              {ratingOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          {!readOnly && (
            <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full flex items-center justify-center gap-2">
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Kaydediliyor...' : isEditMode ? 'Güncelle' : 'Kaydet'}</span>
            </button>
          )}
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-2xl text-gray-900 p-6 text-sm min-h-[500px]">
        <div className="border border-gray-300 p-3 mb-4">
          <p className="font-bold text-base">LOS ANGELES POLICE DEPARTMENT</p>
          <p className="text-xs text-gray-600">Field Training Program — Günlük Değerlendirme Raporu</p>
          <p className="text-xs font-semibold text-teal-800 mt-1">FTP / FTO RAPORU</p>
          {isEditMode && (
            <p className="text-xs mt-1">
              <b>Onay:</b>{' '}
              <span className={`inline-flex px-1.5 py-0.5 rounded border ${approvalBadge.className}`}>
                {approvalBadge.label}
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 border border-gray-300 mb-3 text-xs">
          <div className="p-2 border-r border-gray-300"><b>Rapor No:</b> {formData.report_number}</div>
          <div className="p-2"><b>Tarih:</b> {formData.report_date || '—'}</div>
          <div className="p-2 border-r border-gray-300 border-t border-gray-300">
            <b>Stajyer:</b> {formData.trainee_name || '—'}
            <div className="text-gray-500">{formData.trainee_badge || ''} · {selectedTrainee ? getRankName(selectedTrainee.rank) : 'Officer I'}</div>
          </div>
          <div className="p-2 border-t border-gray-300">
            <b>Vardiya / Bölge:</b> {formData.shift_phase || '—'} {formData.patrol_district ? ` / ${formData.patrol_district}` : ''}
          </div>
        </div>

        <div className="border border-gray-300 mb-3">
          <div className="bg-slate-900 text-white px-2 py-1 text-xs font-bold">PERFORMANS DEĞERLENDİRMESİ</div>
          <div className="p-3 space-y-2 text-xs whitespace-pre-wrap">
            <p><b>Özet:</b> {formData.performance_summary || '—'}</p>
            <p><b>Güçlü Yönler:</b> {formData.strengths || '—'}</p>
            <p><b>Geliştirme Alanları:</b> {formData.areas_for_improvement || '—'}</p>
            <p><b>Gözlem:</b> {formData.narrative || '—'}</p>
            <p className="pt-2 border-t border-gray-200"><b>Genel Not:</b> {ratingLabel}</p>
          </div>
        </div>

        <p className="text-[10px] text-gray-500 text-center">
          Bu belge resmi FTP değerlendirme kaydıdır. Yalnızca yetkili FTO (Officer III+) tarafından düzenlenir.
        </p>
      </div>
    </div>
  )
}

export default CreateFtpReport
