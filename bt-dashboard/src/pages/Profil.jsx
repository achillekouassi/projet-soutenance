import { useState, useEffect } from 'react'
import { User, Mail, Phone, Calendar, Shield, Save, Loader2, Key, MapPin } from 'lucide-react'
import api from '../api/config'
import AuthService from '../api/auth'

export default function Profile({ onNavigate }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [passwordError, setPasswordError] = useState(null)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      setLoading(true)
      const currentUser = AuthService.getCurrentUser()
      
      if (currentUser?.id) {
        const response = await api.get(`/users/${currentUser.id}`)
        setUser(response.data.data)
      } else {
        setUser(currentUser)
      }
    } catch (err) {
      console.error('Erreur chargement profil:', err)
      setError('Impossible de charger les informations du profil')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    })
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setError(null)
      
      await api.put(`/users/${user.id}`, {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber
      })
      
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      console.error('Erreur sauvegarde:', err)
      setError('Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPasswordError(null)

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Les mots de passe ne correspondent pas')
      return
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('Le mot de passe doit contenir au moins 6 caractères')
      return
    }

    try {
      setSaving(true)
      await api.post('/auth/change-password', null, {
        params: {
          oldPassword: passwordData.oldPassword,
          newPassword: passwordData.newPassword
        }
      })
      
      setShowPasswordForm(false)
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      console.error('Erreur changement mot de passe:', err)
      setPasswordError(err.response?.data?.error || 'Erreur lors du changement de mot de passe')
    } finally {
      setSaving(false)
    }
  }

  const roleLabels = {
    'ROLE_ADMIN': { label: 'Administrateur', color: 'text-red-600 bg-red-50 border-red-200 dark:bg-red-500/10 dark:text-red-400' },
    'ROLE_SUPERVISEUR': { label: 'Superviseur', color: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400' },
    'ROLE_OPERATEUR': { label: 'Opérateur', color: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400' },
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Non disponible'
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 size={40} className="animate-spin text-emerald-500" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-center">
        <p className="text-red-500">Utilisateur non trouvé</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <User size={20} className="text-emerald-500" />
          Mon Profil
        </h2>
        <button
          onClick={() => onNavigate('dashboard')}
          className="px-3 py-1.5 bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-400 rounded-lg text-sm hover:bg-slate-200 dark:hover:bg-gray-700"
        >
          Retour
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <p className="text-xs text-red-500">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
          <p className="text-xs text-emerald-500">Profil mis à jour avec succès</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Colonne de gauche - Avatar et infos statiques */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-slate-200 dark:border-gray-800">
          <div className="flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-3xl shadow-lg mb-4">
              {user.firstName?.[0]}{user.lastName?.[0]}
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">
              {user.firstName} {user.lastName}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">@{user.username}</p>
            
            <span className={`text-sm px-3 py-1 rounded-full border font-medium ${roleLabels[user.role]?.color}`}>
              {roleLabels[user.role]?.label || user.role}
            </span>

            <div className="w-full mt-6 space-y-3 text-left">
              <div className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-gray-800/50 rounded-lg">
                <Calendar size={16} className="text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400">Membre depuis</p>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {formatDate(user.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-gray-800/50 rounded-lg">
                <MapPin size={16} className="text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400">Dernière connexion</p>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {formatDate(user.lastLogin)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-gray-800/50 rounded-lg">
                <Shield size={16} className="text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400">ID Utilisateur</p>
                  <p className="text-sm font-mono text-slate-700 dark:text-slate-300">#{user.id}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Colonne de droite - Formulaire d'édition */}
        <div className="lg:col-span-2 space-y-4">
          {/* Informations personnelles */}
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
              <User size={16} className="text-emerald-500" />
              Informations personnelles
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Prénom
                </label>
                <input
                  type="text"
                  name="firstName"
                  value={user.firstName || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Nom
                </label>
                <input
                  type="text"
                  name="lastName"
                  value={user.lastName || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Email
                </label>
                <div className="flex items-center gap-2">
                  <Mail size={16} className="text-slate-400" />
                  <input
                    type="email"
                    name="email"
                    value={user.email || ''}
                    onChange={handleChange}
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Téléphone
                </label>
                <div className="flex items-center gap-2">
                  <Phone size={16} className="text-slate-400" />
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={user.phoneNumber || ''}
                    onChange={handleChange}
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              {user.matricule && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Matricule
                  </label>
                  <input
                    type="text"
                    value={user.matricule}
                    disabled
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 rounded-lg text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {saving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
          </div>

          {/* Changement de mot de passe */}
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
              <Key size={16} className="text-emerald-500" />
              Sécurité
            </h3>

            {!showPasswordForm ? (
              <button
                onClick={() => setShowPasswordForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-400 text-sm font-medium rounded-lg hover:bg-slate-200 dark:hover:bg-gray-700"
              >
                <Key size={14} />
                Changer mon mot de passe
              </button>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-4">
                {passwordError && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2">
                    <p className="text-xs text-red-500">{passwordError}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Ancien mot de passe
                  </label>
                  <input
                    type="password"
                    value={passwordData.oldPassword}
                    onChange={(e) => setPasswordData({...passwordData, oldPassword: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Nouveau mot de passe
                  </label>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Confirmer le nouveau mot de passe
                  </label>
                  <input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm"
                    required
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : 'Confirmer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordForm(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-400 text-sm font-medium rounded-lg hover:bg-slate-200 dark:hover:bg-gray-700"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}