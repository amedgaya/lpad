import { useState } from 'react'
import { Shield } from 'lucide-react'
import axios from 'axios'
import { Link } from 'react-router-dom'

function Login({ onLogin }) {
  const [badge_number, setBadgeNumber] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    try {
      const response = await axios.post('/api/login', {
        badge_number,
        password
      })
      onLogin(response.data.token, response.data.user)
    } catch (err) {
      setError('Rozet numarası veya şifre hatalı')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-police-dark">
      <div className="card w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <Shield className="w-16 h-16 text-police-gold mb-4" />
          <h1 className="text-3xl font-bold text-white">LAPD Personel Girişi</h1>
          <p className="text-gray-400 mt-2">Giriş Yap</p>
        </div>
        
        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-500 px-4 py-2 rounded-lg mb-4">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Rozet Numarası</label>
            <input
              type="text"
              value={badge_number}
              onChange={(e) => setBadgeNumber(e.target.value)}
              className="input"
              placeholder="Rozet Numaranız"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="••••••••"
              required
            />
          </div>
          
          <button type="submit" className="btn btn-primary w-full">
            Giriş Yap
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm text-gray-400">
          <Link to="/apply" className="text-cyan-300 hover:text-cyan-200 inline-block mt-2">
            Personel Başvurusu Gönder
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Login
