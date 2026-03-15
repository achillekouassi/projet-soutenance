import { useState, useEffect } from 'react'
import { 
  Users as UsersIcon, 
  UserPlus, 
  UserCog, 
  Mail, 
  Phone, 
  Loader2, 
  RefreshCw, 
  X,
  Calendar,
  Clock,
  Shield,
  Eye
} from 'lucide-react'
import api from '../api/config'

export function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await api.get('/users')
      
      if (response?.data?.data) {
        setUsers(response.data.data)
      } else if (response?.data) {
        setUsers(response.data)
      } else {
        setUsers([])
      }
      
    } catch (err) {
      console.error('Erreur chargement utilisateurs:', err)
      setError(err.response?.data?.error || 'Impossible de charger la liste des utilisateurs')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (userId, currentStatus) => {
    try {
      setProcessingId(userId)
      await api.put(`/users/${userId}/status?active=${!currentStatus}`)
      await fetchUsers()
    } catch (err) {
      console.error('Erreur mise à jour statut:', err)
      alert('Erreur lors de la mise à jour du statut')
    } finally {
      setProcessingId(null)
    }
  }

  const handleUpdateRole = async (userId, newRole) => {
    try {
      setProcessingId(userId)
      await api.put(`/users/${userId}/role?role=${newRole}`)
      await fetchUsers()
    } catch (err) {
      console.error('Erreur mise à jour rôle:', err)
      alert('Erreur lors de la mise à jour du rôle')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      try {
        setProcessingId(userId)
        await api.delete(`/users/${userId}`)
        await fetchUsers()
      } catch (err) {
        console.error('Erreur suppression:', err)
        alert('Erreur lors de la suppression')
      } finally {
        setProcessingId(null)
      }
    }
  }

  const handleViewDetails = (user) => {
    setSelectedUser(user)
    setShowDetailModal(true)
  }

  const roleLabels = {
    'ROLE_ADMIN': { 
      label: 'Administrateur', 
      color: 'text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-500/10 dark:border-red-500/30',
      badge: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30',
      icon: '🔴'
    },
    'ROLE_SUPERVISEUR': { 
      label: 'Superviseur', 
      color: 'text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/30',
      badge: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30',
      icon: '🟠'
    },
    'ROLE_OPERATEUR': { 
      label: 'Opérateur', 
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/30',
      badge: 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30',
      icon: '🟢'
    },
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Jamais'
    const date = new Date(dateString)
    return date.toLocaleDateString('fr-FR', {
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
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Chargement des utilisateurs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <UsersIcon size={24} className="text-emerald-500" />
            Gestion des Utilisateurs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gérez les comptes et les permissions des utilisateurs
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchUsers}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-600 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
            title="Rafraîchir"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Rafraîchir</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors shadow-sm shadow-emerald-500/25"
          >
            <UserPlus size={16} />
            <span className="hidden sm:inline">Nouvel utilisateur</span>
            <span className="sm:hidden">Ajouter</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-4">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Statistiques */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-slate-200 dark:border-gray-800 shadow-sm">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
          <p className="text-3xl font-bold font-mono text-slate-800 dark:text-white mt-1">{users.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-slate-200 dark:border-gray-800 shadow-sm">
          <p className="text-sm text-slate-500 dark:text-slate-400">Administrateurs</p>
          <p className="text-3xl font-bold font-mono text-red-600 dark:text-red-400 mt-1">
            {users.filter(u => u.role === 'ROLE_ADMIN').length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-slate-200 dark:border-gray-800 shadow-sm">
          <p className="text-sm text-slate-500 dark:text-slate-400">Superviseurs</p>
          <p className="text-3xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
            {users.filter(u => u.role === 'ROLE_SUPERVISEUR').length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-slate-200 dark:border-gray-800 shadow-sm">
          <p className="text-sm text-slate-500 dark:text-slate-400">Opérateurs</p>
          <p className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {users.filter(u => u.role === 'ROLE_OPERATEUR').length}
          </p>
        </div>
      </div>

      {/* Tableau des utilisateurs */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 overflow-hidden shadow-sm">
        {users.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-slate-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <UsersIcon size={32} className="text-slate-400 dark:text-slate-500" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Aucun utilisateur</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Commencez par ajouter votre premier utilisateur
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors"
            >
              <UserPlus size={16} />
              Ajouter un utilisateur
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-gray-800/50 border-b border-slate-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Utilisateur</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Rôle</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Dernière connexion</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                          {user.firstName?.[0]}{user.lastName?.[0]}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 dark:text-white">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                        disabled={processingId === user.id}
                        className={`text-sm px-3 py-1.5 rounded-lg border font-medium ${roleLabels[user.role]?.color} focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <option value="ROLE_ADMIN">Administrateur</option>
                        <option value="ROLE_SUPERVISEUR">Superviseur</option>
                        <option value="ROLE_OPERATEUR">Opérateur</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                          <Mail size={14} className="text-slate-400" />
                          {user.email}
                        </p>
                        {user.phoneNumber && (
                          <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                            <Phone size={14} className="text-slate-400" />
                            {user.phoneNumber}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleUpdateStatus(user.id, user.active)}
                        disabled={processingId === user.id}
                        className={`text-sm px-3 py-1.5 rounded-lg font-medium border transition-colors ${
                          user.active 
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30 dark:hover:bg-emerald-500/20' 
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 dark:bg-gray-800 dark:text-slate-400 dark:border-gray-700 dark:hover:bg-gray-700'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {processingId === user.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          user.active ? 'Actif' : 'Inactif'
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">
                      {formatDate(user.lastLogin)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewDetails(user)}
                          className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                          title="Voir détails"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedUser(user)
                            setShowEditModal(true)
                          }}
                          disabled={processingId === user.id}
                          className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors disabled:opacity-50 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                          title="Modifier"
                        >
                          <UserCog size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          disabled={processingId === user.id}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10"
                          title="Supprimer"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal d'ajout/modification */}
      {(showAddModal || showEditModal) && (
        <UserModal
          user={selectedUser}
          onClose={() => {
            setShowAddModal(false)
            setShowEditModal(false)
            setSelectedUser(null)
          }}
          onSuccess={fetchUsers}
        />
      )}

      {/* Modal de détail */}
      {showDetailModal && selectedUser && (
        <UserDetailModal
          user={selectedUser}
          onClose={() => {
            setShowDetailModal(false)
            setSelectedUser(null)
          }}
          onEdit={() => {
            setShowDetailModal(false)
            setShowEditModal(true)
          }}
        />
      )}
    </div>
  )
}

// Modal pour ajouter/modifier un utilisateur
function UserModal({ user, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    password: '',
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phoneNumber: user?.phoneNumber || '',
    matricule: user?.matricule || '',
    role: user?.role || 'ROLE_OPERATEUR'
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (user) {
        // Mode édition
        await api.put(`/users/${user.id}`, formData)
      } else {
        // Mode création
        await api.post('/auth/register', formData)
      }
      onSuccess()
      onClose()
    } catch (err) {
      console.error('Erreur:', err)
      setError(err.response?.data?.error || 'Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* En-tête du modal */}
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
            {user ? 'Modifier' : 'Ajouter'} un utilisateur
          </h3>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <div className="space-y-5">
            {/* Identifiants */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 pb-1 border-b border-slate-200 dark:border-gray-700">
                Informations de connexion
              </h4>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nom d'utilisateur <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:bg-slate-50 dark:disabled:bg-gray-900"
                  required
                  disabled={!!user}
                  placeholder="ex: jean.dupont"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  required
                  placeholder="ex: jean.dupont@cie.ci"
                />
              </div>

              {!user && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Mot de passe <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    required
                    minLength={6}
                    placeholder="••••••••"
                  />
                  <p className="mt-1 text-xs text-slate-500">Minimum 6 caractères</p>
                </div>
              )}
            </div>

            {/* Informations personnelles */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 pb-1 border-b border-slate-200 dark:border-gray-700">
                Informations personnelles
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Prénom</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    placeholder="Jean"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nom</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                    className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    placeholder="Dupont"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Téléphone</label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  placeholder="+225 07 08 09 10 11"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Matricule</label>
                <input
                  type="text"
                  value={formData.matricule}
                  onChange={(e) => setFormData({...formData, matricule: e.target.value})}
                  className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  placeholder="EMP001"
                />
              </div>
            </div>

            {/* Rôle */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Rôle <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                required
              >
                <option value="ROLE_ADMIN">Administrateur</option>
                <option value="ROLE_SUPERVISEUR">Superviseur</option>
                <option value="ROLE_OPERATEUR">Opérateur</option>
              </select>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-200 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors"
              disabled={loading}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 min-w-[100px] justify-center"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>En cours...</span>
                </>
              ) : (
                user ? 'Modifier' : 'Créer'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Modal de détail utilisateur
function UserDetailModal({ user, onClose, onEdit }) {
  const roleLabels = {
    'ROLE_ADMIN': { label: 'Administrateur', icon: '🔴', color: 'text-red-600 dark:text-red-400' },
    'ROLE_SUPERVISEUR': { label: 'Superviseur', icon: '🟠', color: 'text-amber-600 dark:text-amber-400' },
    'ROLE_OPERATEUR': { label: 'Opérateur', icon: '🟢', color: 'text-emerald-600 dark:text-emerald-400' },
  }

  const formatDateTime = (dateString) => {
    if (!dateString) return 'Non disponible'
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* En-tête */}
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-lg shadow-md">
              {user.firstName?.[0]}{user.lastName?.[0]}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
                {user.firstName} {user.lastName}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">@{user.username}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Corps du modal */}
        <div className="p-6 space-y-6">
          {/* Rôle et statut */}
          <div className="flex gap-4">
            <div className="flex-1 bg-slate-50 dark:bg-gray-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Rôle</p>
              <p className={`text-lg font-semibold ${roleLabels[user.role]?.color}`}>
                {roleLabels[user.role]?.icon} {roleLabels[user.role]?.label}
              </p>
            </div>
            <div className="flex-1 bg-slate-50 dark:bg-gray-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Statut</p>
              <p className={`text-lg font-semibold ${user.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                {user.active ? '✓ Actif' : '○ Inactif'}
              </p>
            </div>
          </div>

          {/* Informations personnelles */}
          <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Shield size={16} className="text-emerald-500" />
              Informations personnelles
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Prénom</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.firstName || 'Non renseigné'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Nom</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.lastName || 'Non renseigné'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Téléphone</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.phoneNumber || 'Non renseigné'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Matricule</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.matricule || 'Non renseigné'}</p>
              </div>
            </div>
          </div>

          {/* Informations système */}
          <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Clock size={16} className="text-emerald-500" />
              Informations système
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">ID Utilisateur</p>
                <p className="text-sm font-mono text-slate-800 dark:text-white">{user.id}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Créé par</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.createdBy || 'Système'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Date de création</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{formatDateTime(user.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Dernière connexion</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{formatDateTime(user.lastLogin)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Pied du modal */}
        <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-slate-200 dark:border-gray-800 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
          <button
            onClick={() => {
              onEdit()
              onClose()
            }}
            className="px-5 py-2.5 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors flex items-center gap-2"
          >
            <UserCog size={16} />
            Modifier
          </button>
        </div>
      </div>
    </div>
  )
}