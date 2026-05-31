import { useEffect, useState } from 'react'
import axios from 'axios'
import { Plus, Edit2, Trash2 } from 'lucide-react'
import { RANK_LIST, getRankName, hasPermission, PERMISSIONS } from '../utils/ranks'

function Personnel() {
  const [personnel, setPersonnel] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    badge_number: '',
    name: '',
    department: '',
    status: 'active',
    join_date: '',
    password: '',
    role: 'officer',
    rank: 'officer'
  })

  const canManage = hasPermission(PERMISSIONS.MANAGE_PERSONNEL)

  useEffect(() => {
    fetchPersonnel()
  }, [])

  const fetchPersonnel = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/personnel', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPersonnel(response.data)
    } catch (error) {
      console.error('Fetch error:', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const token = localStorage.getItem('token')
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
      if (editingId) {
        const response = await axios.put(`/api/personnel/${editingId}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (formData.badge_number === currentUser.badge_number) {
          currentUser.role = formData.role
          currentUser.rank = formData.rank
          localStorage.setItem('user', JSON.stringify(currentUser))
          if (response.data.roleChanged || response.data.rankChanged) {
            alert('Rol veya rütbe değişti. Sayfa yenilenecek.')
            window.location.reload()
          }
        }
      } else {
        await axios.post('/api/personnel', formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
      setShowModal(false)
      setEditingId(null)
      setFormData({ badge_number: '', name: '', department: '', status: 'active', join_date: '', password: '', role: 'officer', rank: 'officer' })
      fetchPersonnel()
    } catch (err) {
      console.error('Submit error:', err)
      let msg = 'Personel eklenirken bir hata oluştu'
      if (err.response?.data?.error) {
        msg = err.response.data.error
      } else if (err.response?.status) {
        msg = `Sunucu yanıtı ${err.response.status}: ${err.message}`
      } else if (err.request) {
        msg = 'Sunucuya ulaşılamıyor. Lütfen bağlantınızı ve sunucunun çalıştığını kontrol edin.'
      } else {
        msg = err.message || msg
      }
      setError(msg)
    }
  }

  const handleEdit = (person) => {
    setError('')
    setEditingId(person.id)
    let formattedJoinDate = ''
    if (person.join_date) {
      const date = new Date(person.join_date)
      if (!isNaN(date.getTime())) {
        formattedJoinDate = date.toISOString().split('T')[0]
      }
    }
    setFormData({
      badge_number: person.badge_number,
      name: person.name,
      department: person.department,
      status: person.status,
      join_date: formattedJoinDate,
      password: '',
      role: person.role || 'officer',
      rank: person.rank || 'officer'
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu personeli silmek istediğinizden emin misiniz?')) return
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`/api/personnel/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchPersonnel()
    } catch (error) {
      console.error('Delete error:', error)
    }
  }

  const handleAddNew = () => {
    setError('')
    setEditingId(null)
    setFormData({ badge_number: '', name: '', department: '', status: 'active', join_date: '', password: '', role: 'officer' })
    setShowModal(true)
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Personel Yönetimi</h1>
        <button onClick={handleAddNew} className="btn btn-primary flex items-center space-x-2">
          <Plus className="w-5 h-5" />
          <span>Personel Ekle</span>
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Rozet No</th>
              <th>İsim</th>
              <th>Rütbe</th>
              <th>Departman</th>
              <th>Durum</th>
              <th>Giriş Tarihi</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {personnel.map((person) => (
              <tr key={person.id}>
                <td>{person.badge_number}</td>
                <td>{person.name}</td>
                <td>
                  <span className="px-2 py-1 rounded-full text-xs bg-cyan-500/20 text-cyan-400 font-medium">
                    {getRankName(person.rank)}
                  </span>
                </td>
                <td>{person.department}</td>
                <td>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    person.status === 'active' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                  }`}>
                    {person.status === 'active' ? 'Aktif' : 'Pasif'}
                  </span>
                </td>
                <td>{person.join_date}</td>
                <td>
                  <div className="flex space-x-2">
                    {canManage && (
                      <>
                        <button onClick={() => handleEdit(person)} className="p-2 hover:bg-gray-700 rounded-lg">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(person.id)} className="p-2 hover:bg-gray-700 rounded-lg text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card w-full max-w-md">
            <h2 className="text-xl font-bold mb-6">
              {editingId ? 'Personel Düzenle' : 'Yeni Personel Ekle'}
            </h2>
            {error && <div className="mb-4 bg-red-500/20 border border-red-500 text-red-300 p-2 rounded text-sm">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Rozet Numarası</label>
                <input
                  type="text"
                  value={formData.badge_number}
                  onChange={(e) => setFormData({ ...formData, badge_number: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Ad Soyad</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Departman</label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="input"
                  required
                >
                  <option value="">Seçin</option>
                  <option value="Patrol">Patrol</option>
                  <option value="SWAT">SWAT</option>
                  <option value="Traffic">Traffic</option>
                  <option value="Investigation">Investigation</option>
                  <option value="K-9">K-9</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Durum</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="input"
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Pasif</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Rütbe</label>
                <select
                  value={formData.rank}
                  onChange={(e) => setFormData({ ...formData, rank: e.target.value })}
                  className="input"
                  required
                >
                  {RANK_LIST.map((rank) => (
                    <option key={rank.id} value={rank.id}>{rank.name} (Seviye {rank.level})</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  FTP stajyerleri için <b>Officer I</b>; FTO için <b>Officer III</b> ve üzeri rütbe seçin.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Giriş Tarihi</label>
                <input
                  type="date"
                  value={formData.join_date}
                  onChange={(e) => setFormData({ ...formData, join_date: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Şifre</label>
                <input
                  type="password"
                  placeholder={editingId ? 'Yeni şifre girin (boş bırakırsanız değişmez)' : 'Şifre girin'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input"
                  required={!editingId}
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button type="submit" className="btn btn-primary flex-1">
                  {editingId ? 'Güncelle' : 'Ekle'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  İptal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Personnel
