import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Zap, AlertTriangle, BarChart2, Map,
  ChevronLeft, ChevronRight, Activity, User,
  Settings as SettingsIcon, Users, Gauge, Grid
} from 'lucide-react'
import AuthService from '../api/auth'

// IMPORTER LE LOGO ICI
import logo from '../assets/image.png'

const navItems = [
  { id: 'dashboard', label: 'Tableau de Bord', icon: LayoutDashboard },
  { id: 'streaming', label: 'Flux Temps Réel', icon: Activity },
  { id: 'analytics', label: 'Analytique', icon: BarChart2 },
  { id: 'transformers', label: 'Transformateurs', icon: Zap },
  { id: 'postes', label: 'Postes', icon: Grid },
  { id: 'alerts', label: 'Alertes', icon: AlertTriangle },
  { id: 'topology', label: 'Topologie Réseau', icon: Activity },
  { id: 'map', label: 'Carte Géographique', icon: Map },
  // Items en bas déplacés dans le même tableau
  { id: 'users', label: 'Utilisateurs', icon: Users },
  { id: 'settings', label: 'Paramètres', icon: SettingsIcon },
]

// Mapping des rôles pour l'affichage
const roleLabels = {
  'ROLE_ADMIN': 'Administrateur',
  'ROLE_SUPERVISEUR': 'Superviseur',
  'ROLE_OPERATEUR': 'Opérateur'
}

export default function Sidebar({ activePage, setActivePage }) {
  const [collapsed, setCollapsed] = useState(false)
  const [user, setUser] = useState(null)
  const [logoError, setLogoError] = useState(false)

  // Charger l'utilisateur connecté
  useEffect(() => {
    const currentUser = AuthService.getCurrentUser()
    setUser(currentUser)
  }, [])

  // Formater le nom d'affichage
  const getDisplayName = () => {
    if (!user) return 'Invité'
    
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`
    }
    if (user.name) return user.name
    return user.username || 'Utilisateur'
  }

  // Obtenir le libellé du rôle
  const getRoleLabel = (role) => {
    if (!role) return 'Opérateur'
    return roleLabels[role] || role.replace('ROLE_', '')
  }

  // Obtenir les initiales pour l'avatar
  const getInitials = () => {
    if (!user) return '??'
    
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    }
    if (user.name) {
      const parts = user.name.split(' ')
      return parts.length > 1 
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : parts[0][0].toUpperCase()
    }
    return user.username?.[0].toUpperCase() || 'U'
  }

  return (
    <aside
      className={`
        relative flex flex-col h-full transition-all duration-300 ease-in-out
        bg-white dark:bg-gray-950
        border-r border-slate-200 dark:border-gray-800
        ${collapsed ? 'w-16' : 'w-64'}
      `}
    >
      {/* Logo en haut */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-200 dark:border-gray-800 overflow-hidden">
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-white dark:bg-gray-900 flex items-center justify-center shadow-sm border border-slate-200 dark:border-gray-700 overflow-hidden">
          {!logoError ? (
            <img 
              src={logo} 
              alt="GridWatch Logo" 
              className="w-8 h-8 object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">GW</span>
            </div>
          )}
        </div>
        {!collapsed && (
          <div className="animate-fade-in overflow-hidden">
            <p className="text-slate-800 dark:text-white font-bold text-sm leading-tight font-sans">GridWatch</p>
            <p className="text-emerald-600 dark:text-emerald-400 text-xs font-mono">Réseau BT · v1.0</p>
          </div>
        )}
      </div>

      {/* Navigation unique - SANS TRAIT DE SÉPARATION */}
      <nav className="flex-1 py-4 overflow-y-auto overflow-x-hidden">
        <ul className="space-y-1 px-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            
            return (
              <li key={item.id}>
                <button
                  onClick={() => setActivePage(item.id)}
                  title={collapsed ? item.label : ''}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                    transition-all duration-200 relative group
                    ${isActive
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 hover:text-slate-700 dark:hover:text-slate-200'
                    }
                    ${collapsed ? 'justify-center' : ''}
                  `}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-500 rounded-r-full" />
                  )}
                  <Icon size={18} className={`flex-shrink-0 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
                  {!collapsed && (
                    <span className="truncate animate-fade-in">{item.label}</span>
                  )}
                  {collapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg">
                      {item.label}
                    </div>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Profil utilisateur en bas */}
      {!collapsed && user && (
        <div className="px-4 py-4 border-t border-slate-200 dark:border-gray-800 bg-gradient-to-r from-emerald-50/50 to-transparent dark:from-emerald-500/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-emerald-500/30">
              {getInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                {getDisplayName()}
              </p>
              <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 truncate">
                {getRoleLabel(user.role)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Version réduite avec juste les initiales en bas */}
      {collapsed && user && (
        <div className="px-4 py-4 flex justify-center border-t border-slate-200 dark:border-gray-800">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-emerald-500/30">
            {getInitials()}
          </div>
        </div>
      )}

      {/* Collapse Button */}
      <button
        onClick={() => setCollapsed(p => !p)}
        className="absolute -right-3 top-20 w-6 h-6 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-emerald-500 hover:text-white hover:border-emerald-500 transition-all duration-200 z-10 shadow-md"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  )
}