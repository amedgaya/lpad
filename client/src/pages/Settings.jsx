import { useEffect, useState } from 'react'
import axios from 'axios'
import { Plus, Trash2, Save, Edit2, Shield, Scale } from 'lucide-react'
import {
  PERMISSION_CATALOG,
  PERMISSION_CATEGORY_ORDER,
  PERMISSIONS,
  hasPermission,
  canManageRanks,
  getUserRank,
  refreshUserPermissions
} from '../utils/ranks'

const EMPTY_QUESTION = {
  id: '',
  label: '',
  type: 'text',
  required: false,
  options: ''
}

const EMPTY_PENAL_CODE = {
  code: '',
  title: '',
  notes: '',
  severity: 3,
  fine_min: 1000,
  fine_max: 5000,
  jail_months_min: 3,
  jail_months_max: 12
}

function Settings() {
  const [questions, setQuestions] = useState([])
  const [draft, setDraft] = useState(EMPTY_QUESTION)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const [ranks, setRanks] = useState([])
  const [selectedRank, setSelectedRank] = useState(null)
  const [rankPermissions, setRankPermissions] = useState({})
  const [editingRankName, setEditingRankName] = useState(null)
  const [rankNameDraft, setRankNameDraft] = useState('')
  const [penalCodes, setPenalCodes] = useState([])
  const [penalDraft, setPenalDraft] = useState(EMPTY_PENAL_CODE)
  const [editingPenalCodeKey, setEditingPenalCodeKey] = useState(null)
  const [activeTab, setActiveTab] = useState('questions')
  const [permissionCatalog, setPermissionCatalog] = useState(PERMISSION_CATALOG)
  const [categoryOrder, setCategoryOrder] = useState(PERMISSION_CATEGORY_ORDER)

  const canEditRanks = canManageRanks()
  const canEditSettings = hasPermission(PERMISSIONS.MANAGE_SETTINGS)
  const canEditPenalCodes = hasPermission(PERMISSIONS.MANAGE_PENAL_CODES) || canEditSettings

  const fetchSettings = async () => {
    setError('')
    setSuccess('')
    try {
      const response = await axios.get('/api/application-settings')
      setQuestions(Array.isArray(response.data?.questions) ? response.data.questions : [])
    } catch (fetchError) {
      console.error('Settings fetch error:', fetchError)
      setError(fetchError.response?.data?.error || 'Ayarlar yüklenemedi')
    }
  }

  const fetchPenalCodes = async () => {
    try {
      const response = await axios.get('/api/penal-codes')
      setPenalCodes(Array.isArray(response.data?.codes) ? response.data.codes : [])
    } catch (fetchError) {
      console.error('Penal codes fetch error:', fetchError)
      setError(fetchError.response?.data?.error || 'Ceza kanunu yüklenemedi')
    }
  }

  const fetchRanks = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/ranks', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setRanks(response.data)
    } catch (fetchError) {
      console.error('Ranks fetch error:', fetchError)
    }
  }

  const fetchPermissionCatalog = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/permissions/catalog', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (Array.isArray(response.data?.catalog) && response.data.catalog.length > 0) {
        setPermissionCatalog(response.data.catalog)
      }
      if (Array.isArray(response.data?.categoryOrder) && response.data.categoryOrder.length > 0) {
        setCategoryOrder(response.data.categoryOrder)
      }
      if (selectedRank) {
        await fetchRankPermissions(selectedRank)
      }
    } catch (catalogError) {
      console.error('Permission catalog fetch error:', catalogError)
    }
  }

  const fetchRankPermissions = async (rankId) => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`/api/ranks/${rankId}/permissions`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const catalog = permissionCatalog.length > 0 ? permissionCatalog : PERMISSION_CATALOG
      const perms = {}
      catalog.forEach((entry) => {
        perms[entry.id] = false
      })
      response.data.forEach((permissionId) => {
        perms[permissionId] = true
      })
      setRankPermissions(perms)
      setSelectedRank(rankId)
    } catch (fetchError) {
      console.error('Rank permissions fetch error:', fetchError)
    }
  }

  useEffect(() => {
    if (canEditSettings) {
      fetchSettings()
    }
    if (canEditRanks) {
      fetchPermissionCatalog()
      fetchRanks()
    }
    if (canEditPenalCodes) {
      fetchPenalCodes()
    }
  }, [canEditSettings, canEditRanks, canEditPenalCodes])

  const addQuestion = () => {
    if (!draft.label.trim()) {
      setError('Soru metni boş olamaz')
      return
    }

    const id = (draft.id || draft.label)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')

    const options = draft.type === 'select'
      ? String(draft.options || '')
        .split('\n')
        .map((row) => row.trim())
        .filter(Boolean)
      : []

    setQuestions((prev) => [
      ...prev,
      {
        id,
        label: draft.label.trim(),
        type: draft.type,
        required: Boolean(draft.required),
        options
      }
    ])
    setDraft(EMPTY_QUESTION)
  }

  const removeQuestion = (questionId) => {
    setQuestions((prev) => prev.filter((question) => question.id !== questionId))
  }

  const buildPenalEntryFromDraft = () => {
    const code = penalDraft.code.trim().toUpperCase()
    const title = penalDraft.title.trim()
    if (!code || !title) return null

    return {
      code,
      title,
      notes: penalDraft.notes.trim(),
      severity: Number(penalDraft.severity) || 3,
      fine_min: Number(penalDraft.fine_min) || 0,
      fine_max: Number(penalDraft.fine_max) || 0,
      jail_months_min: Number(penalDraft.jail_months_min) || 0,
      jail_months_max: Number(penalDraft.jail_months_max) || 0
    }
  }

  const cancelPenalEdit = () => {
    setEditingPenalCodeKey(null)
    setPenalDraft(EMPTY_PENAL_CODE)
    setError('')
  }

  const startEditPenalCode = (entry) => {
    setEditingPenalCodeKey(entry.code)
    setPenalDraft({
      code: entry.code || '',
      title: entry.title || '',
      notes: entry.notes || '',
      severity: entry.severity ?? 3,
      fine_min: entry.fine_min ?? 0,
      fine_max: entry.fine_max ?? 0,
      jail_months_min: entry.jail_months_min ?? 0,
      jail_months_max: entry.jail_months_max ?? 0
    })
    setError('')
    setSuccess('')
  }

  const savePenalCode = () => {
    const entry = buildPenalEntryFromDraft()
    if (!entry) {
      setError('Ceza kodu ve suç adı zorunludur')
      return
    }

    const duplicate = penalCodes.some(
      (row) => row.code === entry.code && row.code !== editingPenalCodeKey
    )
    if (duplicate) {
      setError('Bu ceza kodu zaten kayıtlı')
      return
    }

    if (editingPenalCodeKey) {
      setPenalCodes((prev) =>
        prev.map((row) => (row.code === editingPenalCodeKey ? entry : row))
      )
      setEditingPenalCodeKey(null)
      setSuccess('Madde güncellendi (kaydetmeyi unutmayın)')
    } else {
      setPenalCodes((prev) => [...prev, entry])
      setSuccess('Madde eklendi (kaydetmeyi unutmayın)')
    }

    setPenalDraft(EMPTY_PENAL_CODE)
    setError('')
  }

  const removePenalCode = (codeValue) => {
    setPenalCodes((prev) => prev.filter((entry) => entry.code !== codeValue))
    if (editingPenalCodeKey === codeValue) {
      cancelPenalEdit()
    }
  }

  const handleSavePenalCodes = async () => {
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')
      await axios.put(
        '/api/penal-codes',
        { codes: penalCodes },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSuccess('Ceza kanunu kaydedildi')
      await fetchPenalCodes()
    } catch (saveError) {
      console.error('Penal codes save error:', saveError)
      setError(saveError.response?.data?.error || 'Ceza kanunu kaydedilemedi')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReloadPenalCodesFromDocs = async () => {
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')
      const response = await axios.post(
        '/api/penal-codes/reload-from-docs',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setPenalCodes(Array.isArray(response.data?.codes) ? response.data.codes : [])
      cancelPenalEdit()
      setSuccess('Ceza kanunu docs/ceza-kanunu.json dosyasından yüklendi')
    } catch (reloadError) {
      console.error('Penal codes reload error:', reloadError)
      setError(reloadError.response?.data?.error || 'Docs dosyasından yüklenemedi')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')
      await axios.put(
        '/api/application-settings',
        { questions },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSuccess('Ayarlar kaydedildi')
      await fetchSettings()
    } catch (saveError) {
      console.error('Settings save error:', saveError)
      setError(saveError.response?.data?.error || 'Ayarlar kaydedilemedi')
    } finally {
      setIsSaving(false)
    }
  }

  const handlePermissionToggle = (permission) => {
    setRankPermissions(prev => ({
      ...prev,
      [permission]: !prev[permission]
    }))
  }

  const handleSaveRankPermissions = async () => {
    if (!selectedRank) return
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')
      const permissions = Object.keys(rankPermissions).filter(p => rankPermissions[p])
      await axios.put(
        `/api/ranks/${selectedRank}/permissions`,
        { permissions },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSuccess('Rütbe yetkileri güncellendi. Değişikliklerin tam uygulanması için ilgili personelin yeniden giriş yapması gerekebilir.')
      if (selectedRank === getUserRank()) {
        await refreshUserPermissions()
      }
      await fetchRanks()
    } catch (saveError) {
      console.error('Permissions save error:', saveError)
      setError(saveError.response?.data?.error || 'Yetkiler güncellenemedi')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveRankName = async (rankId) => {
    if (!rankNameDraft.trim()) {
      setError('Rütbe adı boş olamaz')
      return
    }

    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')
      await axios.put(
        `/api/ranks/${rankId}/name`,
        { name: rankNameDraft },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSuccess('Rütbe adı güncellendi')
      setEditingRankName(null)
      setRankNameDraft('')
      await fetchRanks()
    } catch (saveError) {
      console.error('Rank name save error:', saveError)
      setError(saveError.response?.data?.error || 'Rütbe adı güncellenemedi')
    } finally {
      setIsSaving(false)
    }
  }

  if (!canEditSettings && !canEditRanks && !canEditPenalCodes) {
    return (
      <div className="card border border-slate-700/70">
        <h1 className="text-xl font-bold">Ayarlar</h1>
        <p className="text-sm text-gray-400 mt-2">Bu alana erişim yetkiniz bulunmuyor.</p>
      </div>
    )
  }

  const permissionsByCategory = {}
  permissionCatalog.forEach((perm) => {
    if (!perm?.id) return
    if (!permissionsByCategory[perm.category]) {
      permissionsByCategory[perm.category] = []
    }
    permissionsByCategory[perm.category].push(perm)
  })

  const sortedCategories = [
    ...categoryOrder.filter((category) => permissionsByCategory[category]?.length),
    ...Object.keys(permissionsByCategory).filter((category) => !categoryOrder.includes(category))
  ]

  const totalPermissionCount = permissionCatalog.length
  const activePermissionCount = Object.values(rankPermissions).filter(Boolean).length

  return (
    <div className="space-y-6">
      <div className="card border border-slate-700/70">
        <h1 className="text-2xl font-bold text-white">Sistem Ayarları</h1>
        <p className="text-sm text-gray-400 mt-1">Sistem ayarlarını ve rütbe yetkilerini buradan yönetin.</p>
      </div>

      {error && <div className="card border border-red-500/40 text-red-300">{error}</div>}
      {success && <div className="card border border-green-500/40 text-green-300">{success}</div>}

      {/* Tab Navigation */}
      <div className="flex space-x-2 border-b border-slate-700/50">
        {canEditSettings && (
          <button
            onClick={() => setActiveTab('questions')}
            className={`px-6 py-3 font-medium transition-all duration-300 ${
              activeTab === 'questions'
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Başvuru Soruları
          </button>
        )}
        {canEditRanks && (
        <button
          onClick={() => setActiveTab('ranks')}
          className={`px-6 py-3 font-medium transition-all duration-300 flex items-center gap-2 ${
            activeTab === 'ranks'
              ? 'text-cyan-400 border-b-2 border-cyan-400'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Shield className="w-4 h-4" />
          Rütbe Yönetimi
        </button>
        )}
        {canEditPenalCodes && (
        <button
          onClick={() => setActiveTab('penal')}
          className={`px-6 py-3 font-medium transition-all duration-300 flex items-center gap-2 ${
            activeTab === 'penal'
              ? 'text-cyan-400 border-b-2 border-cyan-400'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Scale className="w-4 h-4" />
          Ceza Kanunu
        </button>
        )}
      </div>

      {/* Başvuru Soruları Tab */}
      {activeTab === 'questions' && canEditSettings && (
        <div className="card border border-slate-700/70">
          <h2 className="text-xl font-bold mb-4">Başvuru Soruları</h2>
          <p className="text-sm text-gray-400 mb-4">Personel başvuru formunda görünecek soruları buradan yönetin.</p>

          <div className="space-y-3">
            <h3 className="font-semibold">Yeni Soru Ekle</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input className="input" placeholder="Soru ID (opsiyonel)" value={draft.id} onChange={(e) => setDraft((prev) => ({ ...prev, id: e.target.value }))} />
              <input className="input" placeholder="Soru Metni" value={draft.label} onChange={(e) => setDraft((prev) => ({ ...prev, label: e.target.value }))} />
              <select className="input" value={draft.type} onChange={(e) => setDraft((prev) => ({ ...prev, type: e.target.value }))}>
                <option value="text">Text</option>
                <option value="textarea">Textarea</option>
                <option value="select">Select</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" checked={draft.required} onChange={(e) => setDraft((prev) => ({ ...prev, required: e.target.checked }))} />
                Zorunlu
              </label>
            </div>
            {draft.type === 'select' && (
              <textarea
                className="input"
                rows="3"
                placeholder="Select seçenekleri (her satıra bir seçenek)"
                value={draft.options}
                onChange={(e) => setDraft((prev) => ({ ...prev, options: e.target.value }))}
              />
            )}
            <button className="btn btn-secondary text-xs inline-flex items-center gap-1" onClick={addQuestion}>
              <Plus className="w-3 h-3" /> Ekle
            </button>
          </div>

          <div className="mt-6 space-y-2">
            <h3 className="font-semibold">Mevcut Sorular ({questions.length})</h3>
            {questions.map((question) => (
              <div key={question.id} className="rounded border border-slate-700 p-2 text-sm flex items-start justify-between gap-3">
                <div>
                  <p className="text-white font-medium">{question.label}</p>
                  <p className="text-xs text-slate-400">ID: {question.id} | Tip: {question.type} | {question.required ? 'Zorunlu' : 'Opsiyonel'}</p>
                  {question.type === 'select' && (
                    <p className="text-xs text-slate-400 mt-1">Seçenekler: {(question.options || []).join(', ') || '-'}</p>
                  )}
                </div>
                <button className="p-2 rounded hover:bg-slate-700 text-red-300" onClick={() => removeQuestion(question.id)}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <button className="btn btn-primary text-xs w-full inline-flex items-center justify-center gap-2" disabled={isSaving} onClick={handleSave}>
              <Save className="w-4 h-4" />
              {isSaving ? 'Kaydediliyor...' : 'Soruları Kaydet'}
            </button>
          </div>
        </div>
      )}

      {/* Ceza Kanunu Tab */}
      {activeTab === 'penal' && canEditPenalCodes && (
        <div className="card border border-slate-700/70">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold">Ceza Kanunu</h2>
              <p className="text-sm text-gray-400 mt-1">
                Tutuklama raporlarındaki suçlamalar bu listeden seçilir. Varsayılan kaynak: docs/ceza-kanunu.json
              </p>
            </div>
            <button
              className="btn btn-secondary text-xs"
              disabled={isSaving}
              onClick={handleReloadPenalCodesFromDocs}
            >
              Docs&apos;tan Yeniden Yükle
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">{editingPenalCodeKey ? 'Madde Düzenle' : 'Yeni Madde Ekle'}</h3>
            {editingPenalCodeKey && (
              <p className="text-xs text-cyan-300">Düzenleniyor: {editingPenalCodeKey}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                className="input"
                placeholder="Kod (örn: PC-240)"
                value={penalDraft.code}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, code: e.target.value }))}
              />
              <input
                className="input md:col-span-2"
                placeholder="Suç adı"
                value={penalDraft.title}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, title: e.target.value }))}
              />
              <input
                className="input md:col-span-3"
                placeholder="Not (opsiyonel)"
                value={penalDraft.notes}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, notes: e.target.value }))}
              />
              <input
                className="input"
                type="number"
                min="1"
                max="10"
                placeholder="Tehlike (HS 1-10)"
                value={penalDraft.severity}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, severity: e.target.value }))}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Min para cezası ($)"
                value={penalDraft.fine_min}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, fine_min: e.target.value }))}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Max para cezası ($)"
                value={penalDraft.fine_max}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, fine_max: e.target.value }))}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Min hapis (ay)"
                value={penalDraft.jail_months_min}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, jail_months_min: e.target.value }))}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Max hapis (ay)"
                value={penalDraft.jail_months_max}
                onChange={(e) => setPenalDraft((prev) => ({ ...prev, jail_months_max: e.target.value }))}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-secondary text-xs inline-flex items-center gap-1" onClick={savePenalCode}>
                {editingPenalCodeKey ? (
                  <>
                    <Save className="w-3 h-3" /> Güncelle
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3" /> Ekle
                  </>
                )}
              </button>
              {editingPenalCodeKey && (
                <button type="button" className="btn btn-secondary text-xs" onClick={cancelPenalEdit}>
                  İptal
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 space-y-2 max-h-[480px] overflow-y-auto custom-scrollbar">
            <h3 className="font-semibold">Mevcut Maddeler ({penalCodes.length})</h3>
            {penalCodes.map((entry) => (
              <div
                key={entry.code}
                className={`rounded border p-2 text-sm flex items-start justify-between gap-3 ${
                  editingPenalCodeKey === entry.code
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-slate-700'
                }`}
              >
                <div>
                  <p className="text-teal-300 font-medium">{entry.code}</p>
                  <p className="text-white">{entry.title}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    HS {entry.severity ?? 3} | ${entry.fine_min ?? 0}-${entry.fine_max ?? 0} | {entry.jail_months_min ?? 0}-{entry.jail_months_max ?? 0} ay
                  </p>
                  {entry.notes && <p className="text-xs text-slate-500 mt-1">{entry.notes}</p>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    className="p-2 rounded hover:bg-slate-700 text-blue-400"
                    title="Düzenle"
                    onClick={() => startEditPenalCode(entry)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    className="p-2 rounded hover:bg-slate-700 text-red-300"
                    title="Sil"
                    onClick={() => removePenalCode(entry.code)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            className="btn btn-primary text-xs w-full mt-4 inline-flex items-center justify-center gap-2"
            disabled={isSaving}
            onClick={handleSavePenalCodes}
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Kaydediliyor...' : 'Ceza Kanununu Kaydet'}
          </button>
        </div>
      )}

      {/* Rütbe Yönetimi Tab */}
      {activeTab === 'ranks' && canEditRanks && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Rütbe Listesi */}
          <div className="card border border-slate-700/70">
            <h2 className="text-xl font-bold mb-4">Rütbeler</h2>
            <div className="space-y-2">
              {ranks.map((rank) => (
                <div
                  key={rank.id}
                  className={`p-3 rounded-xl border transition-all duration-300 cursor-pointer ${
                    selectedRank === rank.id
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-slate-700 hover:border-slate-600'
                  }`}
                  onClick={() => fetchRankPermissions(rank.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      {editingRankName === rank.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={rankNameDraft}
                            onChange={(e) => setRankNameDraft(e.target.value)}
                            className="input text-sm py-1"
                            autoFocus
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') handleSaveRankName(rank.id)
                            }}
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleSaveRankName(rank.id)
                            }}
                            className="p-1 rounded hover:bg-slate-700 text-green-400"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-white">{rank.name}</p>
                            <p className="text-xs text-slate-400">Seviye {rank.level}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingRankName(rank.id)
                              setRankNameDraft(rank.name)
                            }}
                            className="p-1 rounded hover:bg-slate-700 text-blue-400"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Yetki Yönetimi */}
          <div className="lg:col-span-2 card border border-slate-700/70">
            {selectedRank ? (
              <>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h2 className="text-xl font-bold">
                      {ranks.find(r => r.id === selectedRank)?.name} - Yetkiler
                    </h2>
                    <p className="text-xs text-gray-400 mt-1">
                      {activePermissionCount} / {totalPermissionCount} yetki seçili
                    </p>
                  </div>
                  <button
                    className="btn btn-primary text-xs inline-flex items-center gap-1"
                    disabled={isSaving}
                    onClick={handleSaveRankPermissions}
                  >
                    <Save className="w-3 h-3" />
                    {isSaving ? 'Kaydediliyor...' : 'Yetkileri Kaydet'}
                  </button>
                </div>

                <div className="space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar pr-1">
                  {sortedCategories.map((category) => (
                    <div key={category} className="border border-slate-700/50 rounded-xl p-4">
                      <h3 className="font-semibold text-cyan-400 mb-3">
                        {category}
                        <span className="text-gray-500 font-normal ml-2">
                          ({permissionsByCategory[category].length})
                        </span>
                      </h3>
                      <div className="grid grid-cols-1 gap-2">
                        {permissionsByCategory[category].map((perm) => (
                          <label
                            key={perm.id}
                            className="flex items-center gap-3 text-sm text-gray-300 p-2 rounded-lg hover:bg-slate-700/50 cursor-pointer transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={rankPermissions[perm.id] || false}
                              onChange={() => handlePermissionToggle(perm.id)}
                              className="rounded w-4 h-4"
                            />
                            <span>{perm.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-slate-400">
                <Shield className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Yetkileri düzenlemek için bir rütbe seçin</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Settings
