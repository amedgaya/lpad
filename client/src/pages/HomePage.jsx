import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { Shield, Users, ClipboardCheck, GraduationCap } from 'lucide-react'

function HomePage() {
  const [personnel, setPersonnel] = useState([])

  useEffect(() => {
    const fetchPublicPersonnel = async () => {
      try {
        const response = await axios.get('/api/public/personnel')
        setPersonnel(Array.isArray(response.data) ? response.data.slice(0, 6) : [])
      } catch (error) {
        console.error('Public personnel fetch error:', error)
      }
    }

    fetchPublicPersonnel()
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/lapd.png" alt="LAPD" className="w-10 h-10 rounded-full border border-slate-700" onError={(e) => { e.currentTarget.style.display = 'none' }} />
            <div>
              <p className="text-sm font-semibold">Los Angeles Police Department</p>
              <p className="text-xs text-slate-400">Records Management Portal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/apply" className="btn btn-secondary text-xs">Başvuru Yap</Link>
            <Link to="/login" className="btn btn-primary text-xs">Personel Girişi</Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-16 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div>
          <p className="text-cyan-300 text-sm font-semibold mb-2">LAPD OFFICIAL PANEL</p>
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Los Angeles Police Department</h1>
          <p className="mt-4 text-slate-300 leading-relaxed">
            Başvuru, personel yönetimi, tutuklama/olay/trafik raporlaması ve idari onay süreçleri tek panelde yönetilir.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/login" className="btn btn-primary">Panele Giriş Yap</Link>
            <Link to="/apply" className="btn btn-secondary">Ekibe Başvur</Link>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-800 p-6">
          <h2 className="font-semibold text-lg mb-4">Ekibe Katılım Süreci</h2>
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-slate-700 p-3"><b>1. Başvuru:</b> Aday personel başvuru formunu doldurur.</div>
            <div className="rounded-lg border border-slate-700 p-3"><b>2. İnceleme:</b> Yönetici başvuruyu değerlendirir.</div>
            <div className="rounded-lg border border-slate-700 p-3"><b>3. Alım:</b> Onaylanan başvuru otomatik personel kaydına eklenir.</div>
            <div className="rounded-lg border border-slate-700 p-3"><b>4. Eğitim:</b> Personel görev prosedürlerine göre hazırlanır.</div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-12 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="card border border-slate-700/70"><Shield className="w-5 h-5 text-cyan-300 mb-2" /><p className="text-sm font-semibold">Kurumsal Kayıt</p><p className="text-xs text-slate-400 mt-1">Resmi rapor standardı</p></div>
        <div className="card border border-slate-700/70"><Users className="w-5 h-5 text-cyan-300 mb-2" /><p className="text-sm font-semibold">Personel Yönetimi</p><p className="text-xs text-slate-400 mt-1">Yetki bazlı erişim</p></div>
        <div className="card border border-slate-700/70"><ClipboardCheck className="w-5 h-5 text-cyan-300 mb-2" /><p className="text-sm font-semibold">Onay Süreçleri</p><p className="text-xs text-slate-400 mt-1">Yönetici onay / red</p></div>
        <div className="card border border-slate-700/70"><GraduationCap className="w-5 h-5 text-cyan-300 mb-2" /><p className="text-sm font-semibold">Başvuru Sistemi</p><p className="text-xs text-slate-400 mt-1">Ayarlarla özelleştirilebilir</p></div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Personellerimiz</h2>
          <p className="text-xs text-slate-400">Aktif personel listesi</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {personnel.length > 0 ? personnel.map((row) => (
            <div key={row.id} className="rounded-xl border border-slate-700 p-4 bg-slate-900/60">
              <p className="font-semibold text-white">{row.name}</p>
              <p className="text-xs text-slate-300 mt-1">{row.rank}</p>
              <p className="text-xs text-slate-500 mt-1">Rozet: {row.badge_number}</p>
            </div>
          )) : (
            <div className="rounded-xl border border-slate-700 p-4 bg-slate-900/60 text-sm text-slate-400 col-span-full">Personel listesi şu anda yüklenemedi.</div>
          )}
        </div>
      </section>
    </div>
  )
}

export default HomePage
