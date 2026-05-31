import { useEffect, useState } from 'react'
import axios from 'axios'
import { Users, FileText, AlertTriangle, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'

function Dashboard() {
  const [stats, setStats] = useState({
    personnelCount: 0,
    arrestCount: 0,
    incidentCount: 0,
    activePersonnel: 0
  })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get('/api/stats', {
          headers: { Authorization: `Bearer ${token}` }
        })
        setStats(response.data)
      } catch (error) {
        console.error('Stats fetch error:', error)
      }
    }
    fetchStats()
  }, [])

  const statCards = [
    {
      title: 'Toplam Personel',
      value: stats.personnelCount,
      icon: Users,
      color: 'bg-blue-500'
    },
    {
      title: 'Aktif Personel',
      value: stats.activePersonnel,
      icon: Shield,
      color: 'bg-green-500'
    },
    {
      title: 'Tutuklama Raporları',
      value: stats.arrestCount,
      icon: FileText,
      color: 'bg-purple-500'
    },
    {
      title: 'Olay Raporları',
      value: stats.incidentCount,
      icon: AlertTriangle,
      color: 'bg-orange-500'
    }
  ]

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70 bg-gradient-to-r from-slate-800 to-slate-700/70">
        <h1 className="text-3xl font-bold mb-2">Komuta Dashboard</h1>
        <p className="text-gray-400">Raporlama modüllerine tek noktadan erişim ve canlı istatistikler</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.title} className="card border border-slate-700/70">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{card.title}</p>
                  <p className="text-3xl font-bold mt-2">{card.value}</p>
                </div>
                <div className={`p-4 rounded-lg ${card.color}`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card border border-slate-700/70">
          <h2 className="text-xl font-bold mb-4">Hoşgeldiniz</h2>
          <p className="text-gray-400">
            LAPD Yönetim Paneline hoş geldiniz. Bu panel üzerinden personel yönetimi,
            tutuklama raporları ve diğer raporlama süreçlerini yönetebilirsiniz.
          </p>
        </div>

        <div className="card border border-slate-700/70">
          <h2 className="text-xl font-bold mb-4">Hızlı Erişim</h2>
          <div className="space-y-3">
            <Link to="/dashboard/personnel" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">Personel Yönetimi</span>
              <p className="text-sm text-gray-400">Personel ekleme, düzenleme ve silme</p>
            </Link>
            <Link to="/dashboard/ftp/fto" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">FTP Programı</span>
              <p className="text-sm text-gray-400">FTO / FTS personel ve değerlendirme raporları</p>
            </Link>
            <Link to="/dashboard/arrest-reports" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">Tutuklama Raporları</span>
              <p className="text-sm text-gray-400">Tutuklama kayıtlarını yönetin</p>
            </Link>
            <Link to="/dashboard/reports/incidents" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">Olay Raporları</span>
              <p className="text-sm text-gray-400">Olay kayıtlarını yönetin</p>
            </Link>
            <Link to="/dashboard/reports/traffic" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">Trafik Raporlaması</span>
              <p className="text-sm text-gray-400">Trafik olay modülüne geçiş</p>
            </Link>
            <Link to="/dashboard/lookup" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">Sorgu Merkezi</span>
              <p className="text-sm text-gray-400">Sabıka, telefon ve plaka sorgulama ekranı</p>
            </Link>
            <Link to="/dashboard/reports/statements" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">İfade Raporları</span>
              <p className="text-sm text-gray-400">İfade süreç ekranına geçiş</p>
            </Link>
            <Link to="/dashboard/reports/force" className="block p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
              <span className="font-medium">Güç Kullanım Raporları</span>
              <p className="text-sm text-gray-400">Güç kullanım kayıtlarını yönetin</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
