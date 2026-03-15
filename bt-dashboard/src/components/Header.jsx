import { Sun, Moon, Bell, RefreshCw, Wifi, LogOut, ChevronDown, User, Settings } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useState, useEffect } from 'react'
import api from '../api/config'

const pageTitles = {
  dashboard: 'Tableau de Bord',
  streaming: 'Flux Temps Réel',
  transformers: 'Transformateurs',
  alerts: 'Alertes Réseau',
  analytics: 'Analytique',
  topology: 'Topologie Réseau',
  map: 'Carte Géographique — Postes Sources',
  profile: 'Mon Profil',
  users: 'Gestion des Utilisateurs',
  settings: 'Paramètres Système',
}

export default function Header({ activePage, user, onLogout, onNavigate }) {
  const { isDark, toggleTheme } = useTheme()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [alertCount, setAlertCount] = useState(0)
  const [kafkaStatus, setKafkaStatus] = useState('checking')
  const [currentTime, setCurrentTime] = useState(new Date())

  // Mettre à jour l'heure toutes les minutes
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  // Charger le nombre d'alertes non acquittées
  useEffect(() => {
    const fetchAlertCount = async () => {
      try {
        const response = await api.get('/alerts/unacknowledged')
        if (response?.data?.data) {
          setAlertCount(response.data.data.length)
        }
      } catch (err) {
        console.warn('⚠️ Erreur chargement alertes:', err)
      }
    }

    fetchAlertCount()
    const interval = setInterval(fetchAlertCount, 30000)
    return () => clearInterval(interval)
  }, [])

  // Vérifier le statut Kafka
  useEffect(() => {
    const checkKafkaStatus = async () => {
      try {
        // Version temporaire
        setKafkaStatus('connected')
      } catch {
        setKafkaStatus('disconnected')
      }
    }

    checkKafkaStatus()
    const interval = setInterval(checkKafkaStatus, 60000)
    return () => clearInterval(interval)
  }, [])

  const formatDate = (date) => {
    return date.toLocaleString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getInitials = () => {
    if (!user) return 'U'
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    }
    return user.username?.[0]?.toUpperCase() || 'U'
  }

  const getDisplayName = () => {
    if (!user) return 'Utilisateur'
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`
    }
    return user.name || user.username || 'Utilisateur'
  }

  const getRoleLabel = (role) => {
    const roleLabels = {
      'ROLE_ADMIN': 'Administrateur',
      'ROLE_SUPERVISEUR': 'Superviseur',
      'ROLE_OPERATEUR': 'Opérateur'
    }
    return roleLabels[role] || role?.replace('ROLE_', '') || 'Opérateur'
  }

  return (
    <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-slate-200 dark:border-gray-800 bg-white dark:bg-gray-900 transition-colors">
      <div className="flex items-center gap-3">
        <h1 className="text-base sm:text-lg font-semibold text-slate-800 dark:text-slate-100">
          {pageTitles[activePage] || 'Dashboard'}
        </h1>
        <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full font-mono">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          LIVE
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <span className="hidden md:block text-xs text-slate-500 dark:text-slate-400 font-mono">
          {formatDate(currentTime)}
        </span>

        <button
          onClick={() => window.location.reload()}
          title="Rafraîchir"
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
        >
          <RefreshCw size={15} />
        </button>

        <button
          onClick={() => onNavigate('alerts')}
          title="Alertes"
          className="relative w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
        >
          <Bell size={15} />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1.5 py-0.5 font-mono shadow-lg shadow-red-500/30">
              {alertCount > 99 ? '99+' : alertCount}
            </span>
          )}
        </button>

        <button
          onClick={toggleTheme}
          title={isDark ? 'Mode clair' : 'Mode sombre'}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Menu utilisateur */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-2 pr-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold font-mono shadow-sm">
              {getInitials()}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-none">
                {getDisplayName()}
              </p>
              <p className="text-xs text-slate-400 font-mono leading-none mt-0.5">
                {getRoleLabel(user?.role)}
              </p>
            </div>
            <ChevronDown size={13} className="text-slate-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-lg z-50 animate-fade-in overflow-hidden">
              <div className="px-3 py-2.5 border-b border-slate-100 dark:border-gray-800">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {getDisplayName()}
                </p>
                <p className="text-xs text-slate-400 font-mono">{getRoleLabel(user?.role)}</p>
              </div>
              
              <button
                onClick={() => {
                  setShowUserMenu(false)
                  onNavigate('profile')
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
              >
                <User size={14} />
                Mon Profil
              </button>

              {user?.role === 'ROLE_ADMIN' && (
                <button
                  onClick={() => {
                    setShowUserMenu(false)
                    onNavigate('settings')
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <Settings size={14} />
                  Paramètres
                </button>
              )}

              <button
                onClick={() => {
                  setShowUserMenu(false)
                  onLogout?.()
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors border-t border-slate-100 dark:border-gray-800 font-medium"
              >
                <LogOut size={14} />
                Déconnexion
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}