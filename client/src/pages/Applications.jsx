import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { hasPermission, PERMISSIONS } from '../utils/ranks'

const parseAnswers = (value) => {
  if (!value) return {}
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

function Applications() {
  const [applications, setApplications] = useState([])
  const [questions, setQuestions] = useState([])
  const [reviewNotes, setReviewNotes] = useState({})
  const [badgeNumbers, setBadgeNumbers] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  }, [])

  const fetchApplications = async () => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')
      const [appsRes, settingsRes] = await Promise.all([
        axios.get('/api/personnel-applications', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/application-settings')
      ])
      setApplications(appsRes.data)
      setQuestions(Array.isArray(settingsRes.data?.questions) ? settingsRes.data.questions : [])
    } catch (fetchError) {
      console.error('Applications fetch error:', fetchError)
      setError(fetchError.response?.data?.error || 'Başvurular yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApplications()
  }, [])

  const handleReview = async (applicationId, status) => {
    const reviewNote = String(reviewNotes[applicationId] || '').trim()
    const badgeNumber = badgeNumbers[applicationId] || ''

    if (status === 'approved' && !badgeNumber.trim()) {
      alert('Onay için rozet numarası gereklidir')
      return
    }

    try {
      const token = localStorage.getItem('token')
      await axios.put(`/api/personnel-applications/${applicationId}/review`, {
        status,
        review_note: reviewNote || null,
        badge_number: badgeNumber
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchApplications()
      setReviewNotes(prev => ({ ...prev, [applicationId]: '' }))
      setBadgeNumbers(prev => ({ ...prev, [applicationId]: '' }))
    } catch (err) {
      console.error('Review error:', err)
      alert('İşlem başarısız: ' + (err.response?.data?.error || err.message))
    }
  }

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Başvuru Yönetimi</h1>
            <p className="text-sm text-gray-400 mt-1">Personel başvurularını onayla / reddet</p>
          </div>
          <button className="btn btn-secondary text-xs" onClick={fetchApplications}>Yenile</button>
        </div>
      </div>

      {error && <div className="card border border-red-500/40 text-red-300">{error}</div>}

      <div className="space-y-3">
        {loading && <div className="card border border-slate-700/70 text-sm text-gray-400">Yükleniyor...</div>}
        {!loading && applications.length === 0 && <div className="card border border-slate-700/70 text-sm text-gray-400">Başvuru bulunamadı.</div>}

        {!loading && applications.map((application) => {
          const answers = parseAnswers(application.answers_json)
          return (
            <div key={application.id} className="card border border-slate-700/70">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <p className="text-white font-semibold">#{application.id} - {application.full_name}</p>
                  <p className="text-xs text-slate-400">Doğum Tarihi: {application.birth_date || '-'}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  application.status === 'approved'
                    ? 'bg-green-500/20 text-green-300'
                    : application.status === 'rejected'
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-yellow-500/20 text-yellow-300'
                }`}>
                  {application.status === 'approved' ? 'Onaylandı' : application.status === 'rejected' ? 'Reddedildi' : 'Beklemede'}
                </span>
              </div>

              {Object.keys(answers).length > 0 && (
                <div className="mt-3 border border-slate-700 rounded p-2 text-xs">
                  <p className="font-semibold text-slate-200 mb-2">Ek Cevaplar</p>
                  <div className="space-y-1">
                    {Object.entries(answers).map(([key, value]) => {
                      const question = questions.find(q => q.id === key)
                      const label = question ? question.label : key
                      return (
                        <p key={key}><b>{label}:</b> {String(value || '-')}</p>
                      )
                    })}
                  </div>
                </div>
              )}

              <textarea
                className="input mt-3 text-xs"
                rows="2"
                placeholder="İnceleme notu"
                value={reviewNotes[application.id] || ''}
                onChange={(e) => setReviewNotes((prev) => ({ ...prev, [application.id]: e.target.value }))}
                disabled={application.status !== 'pending'}
              />

              {application.status === 'pending' && hasPermission(PERMISSIONS.MANAGE_APPLICATIONS) && (
                <div className="mt-3">
                  <input
                    className="input text-xs"
                    placeholder="Rozet Numarası (Onay için zorunlu)"
                    value={badgeNumbers[application.id] || ''}
                    onChange={(e) => setBadgeNumbers((prev) => ({ ...prev, [application.id]: e.target.value }))}
                  />
                  <div className="mt-3 flex gap-2">
                    <button className="btn btn-primary text-xs" onClick={() => handleReview(application.id, 'approved')}>Onayla ve Personel Oluştur</button>
                    <button className="btn bg-red-600 hover:bg-red-700 text-white text-xs" onClick={() => handleReview(application.id, 'rejected')}>Reddet</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Applications
