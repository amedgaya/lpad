import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'

function ApplicationPortal() {
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [loadingQuestions, setLoadingQuestions] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formData, setFormData] = useState({
    full_name: '',
    birth_date: '',
    password: '',
    password_confirm: ''
  })

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await axios.get('/api/application-settings')
        setQuestions(Array.isArray(response.data?.questions) ? response.data.questions : [])
      } catch (fetchError) {
        console.error('Application settings fetch error:', fetchError)
      } finally {
        setLoadingQuestions(false)
      }
    }

    fetchSettings()
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (formData.password !== formData.password_confirm) {
      setError('Şifre tekrarı eşleşmiyor')
      return
    }

    const missingRequired = questions.find((question) => question.required && !String(answers[question.id] || '').trim())
    if (missingRequired) {
      setError(`Lütfen zorunlu soruyu doldurun: ${missingRequired.label}`)
      return
    }

    setIsSubmitting(true)
    try {
      await axios.post('/api/personnel-applications', {
        full_name: formData.full_name,
        birth_date: formData.birth_date,
        password: formData.password,
        answers
      })

      setSuccess('Başvurunuz alındı. Durum: Beklemede')
      setFormData({
        full_name: '',
        birth_date: '',
        password: '',
        password_confirm: ''
      })
      setAnswers({})
    } catch (submitError) {
      console.error('Application submit error:', submitError)
      setError(submitError.response?.data?.error || 'Başvuru gönderilemedi')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-police-dark text-gray-100 flex items-center justify-center p-4">
      <div className="card w-full max-w-3xl border border-slate-700/70">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">LAPD Personel Başvurusu</h1>
            <p className="text-sm text-gray-400 mt-1">Başvurular yönetici onayı sonrası otomatik personel kaydına düşer.</p>
          </div>
          <Link to="/login" className="btn btn-secondary text-xs">Girişe Dön</Link>
        </div>

        {error && <div className="mt-4 bg-red-500/20 border border-red-500 text-red-300 p-2 rounded">{error}</div>}
        {success && <div className="mt-4 bg-green-500/20 border border-green-500 text-green-300 p-2 rounded">{success}</div>}

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input className="input" placeholder="Ad Soyad" value={formData.full_name} onChange={(e) => setFormData((prev) => ({ ...prev, full_name: e.target.value }))} required />
            <input type="date" className="input" placeholder="Karakter Doğum Tarihi" value={formData.birth_date} onChange={(e) => setFormData((prev) => ({ ...prev, birth_date: e.target.value }))} required />
            <input type="password" className="input" placeholder="Şifre" value={formData.password} onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))} required />
            <input type="password" className="input" placeholder="Şifre Tekrar" value={formData.password_confirm} onChange={(e) => setFormData((prev) => ({ ...prev, password_confirm: e.target.value }))} required />
          </div>

          <div className="border border-slate-700 rounded-lg p-3 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">Ek Başvuru Soruları</h2>
            {loadingQuestions && <p className="text-xs text-gray-400">Sorular yükleniyor...</p>}
            {!loadingQuestions && questions.length === 0 && <p className="text-xs text-gray-400">Ek soru tanımlanmamış.</p>}

            {!loadingQuestions && questions.map((question) => (
              <div key={question.id}>
                <label className="block text-xs text-gray-300 mb-1">
                  {question.label} {question.required ? '*' : ''}
                </label>
                {question.type === 'textarea' ? (
                  <textarea
                    rows="3"
                    className="input"
                    value={answers[question.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                  />
                ) : question.type === 'select' ? (
                  <select
                    className="input"
                    value={answers[question.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                  >
                    <option value="">Seçin</option>
                    {(question.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                ) : (
                  <input
                    className="input"
                    value={answers[question.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">
            {isSubmitting ? 'Gönderiliyor...' : 'Başvuruyu Gönder'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ApplicationPortal
