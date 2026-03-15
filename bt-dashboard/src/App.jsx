import { useState, useEffect } from 'react'
import { ThemeProvider } from './context/ThemeContext'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Streaming from './pages/Streaming'
import Transformers from './pages/Transformers'
import Postes from './pages/Postes'  // ← NOUVEL IMPORT
import Alerts from './pages/Alerts'
import Analytics from './pages/Analytics'
import Topology from './pages/Topology'
import MapPage from './pages/MapPage'
import Meters from './pages/Meters'
import Profile from './pages/Profil'
import { Settings } from './pages/Settings'
import { Users } from './pages/Users'
import AuthService from './api/auth'

const pages = {
  dashboard: Dashboard,
  streaming: Streaming,
  transformers: Transformers,
  postes: Postes,  // ← AJOUT DE LA PAGE POSTES
  alerts: Alerts,
  analytics: Analytics,
  topology: Topology,
  map: MapPage,
  meters: Meters,
  profile: Profile,
  settings: Settings,
  users: Users,
}

function AppInner() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem('activePage') || 'dashboard'
  })

  useEffect(() => {
    localStorage.setItem('activePage', activePage)
  }, [activePage])

  useEffect(() => {
    const checkAuth = () => {
      const currentUser = AuthService.getCurrentUser()
      const isAuthenticated = AuthService.isAuthenticated()
      
      if (currentUser && isAuthenticated) {
        setUser(currentUser)
      }
      setLoading(false)
    }
    
    checkAuth()
  }, [])

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleLogout = () => {
    AuthService.logout()
    setUser(null)
    localStorage.setItem('activePage', 'dashboard')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50 dark:bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Chargement de l'application...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  const PageComponent = pages[activePage] || Dashboard

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-gray-950 text-slate-900 dark:text-slate-100 overflow-hidden transition-colors duration-300">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header 
          activePage={activePage} 
          user={user} 
          onLogout={handleLogout}
          onNavigate={setActivePage}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-5">
          <PageComponent key={activePage} onNavigate={setActivePage} />
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  )
}