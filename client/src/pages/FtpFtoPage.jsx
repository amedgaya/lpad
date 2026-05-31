import { useEffect, useState } from 'react'
import axios from 'axios'
import { Plus, Trash2, UserCheck, X } from 'lucide-react'
import { getRankName, hasPermission, PERMISSIONS } from '../utils/ranks'

function FtpFtoPage() {
  const [ftoList, setFtoList] = useState([])
  const [pickerList, setPickerList] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [selectedBadge, setSelectedBadge] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const canManage = hasPermission(PERMISSIONS.MANAGE_FTP_PERSONNEL)

  const fetchData = async () => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }
      const response = await axios.get('/api/ftp/fto', { headers })
      setFtoList(response.data || [])
    } catch (fetchError) {
      setError(fetchError.response?.data?.error || 'FTO listesi yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  const openModal = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/ftp/personnel-picker?type=fto', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPickerList(response.data || [])
      setSelectedBadge('')
      setShowModal(true)
    } catch (modalError) {
      alert(modalError.response?.data?.error || 'Personel listesi alınamadı')
    }
  }

  const handleAddFto = async () => {
    if (!selectedBadge) return
    try {
      const token = localStorage.getItem('token')
      await axios.post('/api/ftp/fto', { badge_number: selectedBadge }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setShowModal(false)
      fetchData()
    } catch (addError) {
      alert(addError.response?.data?.error || 'FTO eklenemedi')
    }
  }

  const handleRemove = async (badge) => {
    if (!confirm('Bu personeli FTO listesinden kaldırmak istiyor musunuz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/ftp/fto/${badge}`, {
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
            <h1 className="text-2xl font-bold text-white">FTO Personel Listesi</h1>
            <p className="text-sm text-gray-400 mt-1">
              Field Training Officer — FTS’lerden sorumlu eğitmen memurlar
            </p>
          </div>
          {canManage && (
            <button type="button" onClick={openModal} className="btn btn-primary flex items-center gap-2">
              <Plus className="w-5 h-5" />
              <span>FTO Ekle</span>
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
        ) : ftoList.length === 0 ? (
          <p className="text-gray-400 text-sm">Henüz FTO eklenmemiş. Personel listesinden FTO atayın.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Rozet</th>
                <th>İsim</th>
                <th>Rütbe</th>
                <th>Departman</th>
                <th>Atanan FTS</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {ftoList.map((fto) => (
                <tr key={fto.badge_number}>
                  <td>{fto.badge_number}</td>
                  <td className="font-medium">{fto.name}</td>
                  <td>
                    <span className="px-2 py-1 rounded-full text-xs bg-cyan-500/20 text-cyan-300">
                      {getRankName(fto.rank)}
                    </span>
                  </td>
                  <td>{fto.department || '—'}</td>
                  <td>
                    {fto.assigned_fts?.length ? (
                      <div className="space-y-1">
                        {fto.assigned_fts.map((fts) => (
                          <div key={fts.badge_number} className="text-xs text-gray-200">
                            <UserCheck className="w-3 h-3 inline mr-1 text-teal-400" />
                            {fts.name} ({fts.badge_number})
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-500 text-sm">—</span>
                    )}
                  </td>
                  <td>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleRemove(fto.badge_number)}
                        className="p-2 hover:bg-gray-700 rounded-lg text-red-400"
                        title="FTO kaldır"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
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
              <h2 className="text-xl font-bold">FTO Ekle</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-400 mb-3">Personel listesinden FTO olarak atanacak memuru seçin.</p>
            <select
              className="input mb-4"
              value={selectedBadge}
              onChange={(e) => setSelectedBadge(e.target.value)}
            >
              <option value="">Personel seçin</option>
              {pickerList.map((person) => (
                <option key={person.badge_number} value={person.badge_number}>
                  {person.badge_number} — {person.name} ({getRankName(person.rank)})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowModal(false)}>
                İptal
              </button>
              <button type="button" className="btn btn-primary flex-1" onClick={handleAddFto} disabled={!selectedBadge}>
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FtpFtoPage
