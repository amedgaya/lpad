import { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, X, FileText } from 'lucide-react'
import { hasPermission, PERMISSIONS } from '../utils/ranks'
import { getRankName } from '../utils/ranks'

function FtpFtsPage() {
  const navigate = useNavigate()
  const [ftsList, setFtsList] = useState([])
  const [ftoList, setFtoList] = useState([])
  const [pickerList, setPickerList] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [selectedBadge, setSelectedBadge] = useState('')
  const [selectedFto, setSelectedFto] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const canManage = hasPermission(PERMISSIONS.MANAGE_FTP_PERSONNEL)
  const canCreateReport = hasPermission(PERMISSIONS.CREATE_FTP_REPORTS)

  const fetchData = async () => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }
      const [ftsRes, ftoRes] = await Promise.all([
        axios.get('/api/ftp/fts', { headers }),
        axios.get('/api/ftp/fto', { headers })
      ])
      setFtsList(ftsRes.data || [])
      setFtoList(ftoRes.data || [])
    } catch (fetchError) {
      setError(fetchError.response?.data?.error || 'FTS listesi yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  const openModal = async () => {
    if (ftoList.length === 0) {
      alert('Önce en az bir FTO eklemelisiniz (FTP → FTO menüsü).')
      return
    }
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/ftp/personnel-picker?type=fts', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPickerList(response.data || [])
      setSelectedBadge('')
      setSelectedFto(ftoList[0]?.badge_number || '')
      setShowModal(true)
    } catch (modalError) {
      alert(modalError.response?.data?.error || 'Personel listesi alınamadı')
    }
  }

  const handleAddFts = async () => {
    if (!selectedBadge || !selectedFto) return
    try {
      const token = localStorage.getItem('token')
      await axios.post('/api/ftp/fts', {
        badge_number: selectedBadge,
        fto_badge: selectedFto
      }, { headers: { Authorization: `Bearer ${token}` } })
      setShowModal(false)
      fetchData()
    } catch (addError) {
      alert(addError.response?.data?.error || 'FTS eklenemedi')
    }
  }

  const handleRemove = async (badge) => {
    if (!confirm('Bu personeli FTS listesinden kaldırmak istiyor musunuz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/ftp/fts/${badge}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchData()
    } catch (removeError) {
      alert(removeError.response?.data?.error || 'Kaldırılamadı')
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">FTS Personel Listesi</h1>
            <p className="text-sm text-gray-400 mt-1">
              Field Training Student — programdaki stajyerler ve sorumlu FTO’ları
            </p>
          </div>
          {canManage && (
            <button type="button" onClick={openModal} className="btn btn-primary flex items-center gap-2">
              <Plus className="w-5 h-5" />
              <span>FTS Ekle</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded text-sm">{error}</div>
      )}

      <div className="card border border-slate-700/70 overflow-x-auto">
        {loading ? (
          <p className="text-gray-400 text-sm">Yükleniyor...</p>
        ) : ftsList.length === 0 ? (
          <p className="text-gray-400 text-sm">Henüz FTS eklenmemiş.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Rozet</th>
                <th>İsim</th>
                <th>Rütbe</th>
                <th>Departman</th>
                <th>Sorumlu FTO</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {ftsList.map((fts) => (
                <tr key={fts.badge_number}>
                  <td>{fts.badge_number}</td>
                  <td className="font-medium">{fts.name}</td>
                  <td>
                    <span className="px-2 py-1 rounded-full text-xs bg-amber-500/20 text-amber-300">
                      {getRankName(fts.rank) || 'Officer I'}
                    </span>
                  </td>
                  <td>{fts.department || '—'}</td>
                  <td>
                    <span className="text-teal-300">{fts.fto_name || '—'}</span>
                    <div className="text-xs text-gray-500">{fts.fto_badge}</div>
                  </td>
                  <td>
                    <div className="flex space-x-2">
                      {canCreateReport && (
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard/ftp/reports/create', { state: { traineeBadge: fts.badge_number } })}
                          className="p-2 hover:bg-gray-700 rounded-lg text-teal-400"
                          title="Rapor yaz"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleRemove(fts.badge_number)}
                          className="p-2 hover:bg-gray-700 rounded-lg text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">FTS Ekle</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-400 mb-3">
              Personel listesinden stajyer seçin ve sorumlu FTO atayın.
            </p>
            <label className="block text-sm text-gray-300 mb-1">Stajyer (Personel)</label>
            <select
              className="input mb-3"
              value={selectedBadge}
              onChange={(e) => setSelectedBadge(e.target.value)}
            >
              <option value="">Personel seçin</option>
              {pickerList.map((person) => (
                <option key={person.badge_number} value={person.badge_number}>
                  {person.badge_number} — {person.name}
                </option>
              ))}
            </select>
            <label className="block text-sm text-gray-300 mb-1">Sorumlu FTO *</label>
            <select
              className="input mb-4"
              value={selectedFto}
              onChange={(e) => setSelectedFto(e.target.value)}
              required
            >
              <option value="">FTO seçin</option>
              {ftoList.map((fto) => (
                <option key={fto.badge_number} value={fto.badge_number}>
                  {fto.badge_number} — {fto.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowModal(false)}>
                İptal
              </button>
              <button
                type="button"
                className="btn btn-primary flex-1"
                onClick={handleAddFts}
                disabled={!selectedBadge || !selectedFto}
              >
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FtpFtsPage
