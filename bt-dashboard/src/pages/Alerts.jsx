import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, XCircle, Bell, Filter, Loader2 } from 'lucide-react'
import AlertService from '../api/alerts'
import { useAuth } from '../hooks/useAuth'

const typeStyles = {
  critical: {
    bg: 'bg-red-500/5 dark:bg-red-500/10 border-red-500/30',
    icon: 'text-red-500',
    badge: 'bg-red-500/10 text-red-500 border-red-500/30',
    dot: 'bg-red-500 animate-pulse',
    label: 'CRITIQUE',
  },
  warning: {
    bg: 'bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/30',
    icon: 'text-amber-500',
    badge: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
    dot: 'bg-amber-500',
    label: 'ATTENTION',
  },
  info: {
    bg: 'bg-blue-500/5 dark:bg-blue-500/10 border-blue-500/30',
    icon: 'text-blue-500',
    badge: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
    dot: 'bg-blue-500',
    label: 'INFO',
  },
}

export default function Alerts() {
  const [alerts, setAlerts] = useState([])
  const [filter, setFilter] = useState('all')
  const [ackFilter, setAckFilter] = useState('all') // Nouveau filtre pour acquittement
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [acknowledging, setAcknowledging] = useState(false)
  
  const { user } = useAuth()
  const pageSize = 20

  // Charger les alertes
  const fetchAlerts = async () => {
    setLoading(true)
    setError(null)
    try {
      let response
      if (filter === 'all') {
        response = await AlertService.getAllAlerts(page, pageSize)
      } else {
        response = await AlertService.getAlertsByType(filter, page, pageSize)
      }
      
      // Trier les alertes : non acquittées d'abord, puis acquittées
      const sortedAlerts = sortAlertsByAcknowledged(response.data.content)
      
      setAlerts(sortedAlerts)
      setTotalPages(response.data.totalPages)
      setTotalElements(response.data.totalElements)
    } catch (err) {
      setError(err.error || 'Erreur de chargement des alertes')
      console.error('Erreur:', err)
    } finally {
      setLoading(false)
    }
  }

  // Fonction pour trier les alertes
  const sortAlertsByAcknowledged = (alertsList) => {
    return [...alertsList].sort((a, b) => {
      // Non acquittées d'abord (false avant true)
      if (a.acknowledged === b.acknowledged) {
        // Si même statut, tri par date (plus récent d'abord)
        return new Date(b.createdAt) - new Date(a.createdAt)
      }
      return a.acknowledged ? 1 : -1 // false (non acquittée) vient avant true (acquittée)
    })
  }

  // Filtrer les alertes selon les critères
  const getFilteredAlerts = () => {
    let filtered = alerts
    
    // Filtrer par type (déjà fait par l'API)
    // Appliquer le filtre d'acquittement localement
    if (ackFilter === 'acknowledged') {
      filtered = filtered.filter(alert => alert.acknowledged === true)
    } else if (ackFilter === 'unacknowledged') {
      filtered = filtered.filter(alert => alert.acknowledged === false)
    }
    
    return filtered
  }

  // Charger au changement de filtre ou de page
  useEffect(() => {
    fetchAlerts()
  }, [filter, page])

  // Acquitter une alerte
  const acknowledgeAlert = async (id) => {
    if (!user?.username) return
    
    setAcknowledging(true)
    try {
      await AlertService.acknowledgeAlert(id, user.username)
      await fetchAlerts()
    } catch (err) {
      setError(err.error || "Erreur lors de l'acquittement")
      console.error('Erreur acquittement:', err)
    } finally {
      setAcknowledging(false)
    }
  }

  // Acquitter toutes les alertes
  const acknowledgeAllAlerts = async () => {
    if (!user?.username) return
    
    setAcknowledging(true)
    try {
      const response = await AlertService.acknowledgeAllAlerts(user.username)
      await fetchAlerts()
      console.log(`${response.data} alertes acquittées`)
    } catch (err) {
      setError(err.error || "Erreur lors de l'acquittement de toutes les alertes")
      console.error('Erreur acquittement all:', err)
    } finally {
      setAcknowledging(false)
    }
  }

  // Compter les alertes par type
  const getAlertCounts = () => {
    if (!alerts.length) {
      return {
        total: totalElements,
        critical: 0,
        warning: 0,
        info: 0,
        acknowledged: 0,
        unacknowledged: 0
      }
    }

    return {
      total: totalElements,
      critical: alerts.filter(a => a.alertType === 'critical').length,
      warning: alerts.filter(a => a.alertType === 'warning').length,
      info: alerts.filter(a => a.alertType === 'info').length,
      acknowledged: alerts.filter(a => a.acknowledged).length,
      unacknowledged: alerts.filter(a => !a.acknowledged).length
    }
  }

  const counts = getAlertCounts()
  const filteredAlerts = getFilteredAlerts()

  // Formater la date
  const formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Déterminer le type d'alerte (pour le style)
  const getAlertType = (alert) => {
    if (alert.category?.toLowerCase().includes('critique') || 
        alert.alertType?.toLowerCase().includes('critical')) {
      return 'critical'
    } else if (alert.category?.toLowerCase().includes('warning') || 
               alert.alertType?.toLowerCase().includes('warning')) {
      return 'warning'
    }
    return 'info'
  }

  if (loading && page === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-slate-400">Chargement des alertes...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {[
          { label: 'Total', val: counts.total, color: 'text-slate-700 dark:text-slate-200' },
          { label: 'Critiques', val: counts.critical, color: 'text-red-500' },
          { label: 'Attentions', val: counts.warning, color: 'text-amber-500' },
          { label: 'Infos', val: counts.info, color: 'text-blue-500' },
          { label: 'Non acquittées', val: counts.unacknowledged, color: 'text-orange-500' },
          { label: 'Acquittées', val: counts.acknowledged, color: 'text-emerald-500' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-900 rounded-xl p-3 border border-slate-200 dark:border-gray-800 text-center">
            <p className={`text-2xl font-bold font-mono ${s.color}`}>{s.val}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-500 text-sm">
          {error}
        </div>
      )}

      {/* Filter + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 rounded-xl p-3 border border-slate-200 dark:border-gray-800">
        <div className="flex flex-wrap items-center gap-2">
          {/* Filtre par type */}
          <div className="flex items-center gap-2 mr-2">
            <Filter size={14} className="text-slate-400" />
            <span className="text-xs text-slate-500 dark:text-slate-400">Type:</span>
            {['all', 'critical', 'warning', 'info'].map(f => (
              <button
                key={f}
                onClick={() => {
                  setFilter(f)
                  setPage(0)
                }}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                  filter === f
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-gray-700'
                }`}
              >
                {f === 'all' ? 'Tout' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          {/* Nouveau filtre par statut d'acquittement */}
          <div className="flex items-center gap-2 border-l border-slate-200 dark:border-gray-700 pl-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Statut:</span>
            {[
              { value: 'all', label: 'Tous' },
              { value: 'unacknowledged', label: 'Non acquittées' },
              { value: 'acknowledged', label: 'Acquittées' }
            ].map(f => (
              <button
                key={f.value}
                onClick={() => setAckFilter(f.value)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                  ackFilter === f.value
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-gray-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={acknowledgeAllAlerts}
          disabled={acknowledging || counts.unacknowledged === 0}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg hover:bg-emerald-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {acknowledging ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <CheckCircle size={14} />
          )}
          Tout acquitter ({counts.unacknowledged})
        </button>
      </div>

      {/* Alert List */}
      <div className="space-y-2">
        {filteredAlerts.map(alert => {
          const alertType = getAlertType(alert)
          const style = typeStyles[alertType]
          
          return (
            <div
              key={alert.id}
              className={`flex items-start gap-3 p-4 rounded-xl border transition-all duration-200 ${style.bg} ${alert.acknowledged ? 'opacity-50' : ''}`}
            >
              <span className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${style.dot}`} />
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-mono font-medium ${style.badge}`}>
                    {alert.alertType?.toUpperCase() || style.label}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">#{alert.id.substring(0, 8)}</span>
                  {alert.zone && (
                    <>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">{alert.zone}</span>
                    </>
                  )}
                  {alert.transformerId && (
                    <>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">TR:{alert.transformerId}</span>
                    </>
                  )}
                  {alert.acknowledged && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle size={11} /> Acquittée
                    </span>
                  )}
                </div>
                
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{alert.message}</p>
                
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 font-mono">
                  <span>{formatDate(alert.createdAt)}</span>
                  {alert.acknowledged && alert.acknowledgedBy && (
                    <>
                      <span>·</span>
                      <span>Par: {alert.acknowledgedBy}</span>
                    </>
                  )}
                </div>
              </div>

              {!alert.acknowledged && (
                <button
                  onClick={() => acknowledgeAlert(alert.id)}
                  disabled={acknowledging}
                  className="flex-shrink-0 text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:border-emerald-500/50 transition-colors disabled:opacity-50"
                >
                  Acquitter
                </button>
              )}
            </div>
          )
        })}

        {filteredAlerts.length === 0 && !loading && (
          <div className="text-center py-12 text-slate-400 dark:text-slate-600">
            <Bell size={32} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">Aucune alerte dans cette catégorie</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 bg-white dark:bg-gray-900 rounded-xl p-3 border border-slate-200 dark:border-gray-800">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0 || loading}
              className="px-3 py-1 text-xs bg-slate-100 dark:bg-gray-800 rounded-lg disabled:opacity-50"
            >
              Précédent
            </button>
            <span className="text-xs text-slate-400">
              Page {page + 1} sur {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page === totalPages - 1 || loading}
              className="px-3 py-1 text-xs bg-slate-100 dark:bg-gray-800 rounded-lg disabled:opacity-50"
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  )
}