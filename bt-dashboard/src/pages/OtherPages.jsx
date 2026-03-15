import { useState, useEffect } from 'react'
import { Shield, Lock, Key, AlertOctagon, Eye, Users, Loader2 } from 'lucide-react'
import api from '../api/config' // Pour les appels API
import { useAuth } from '../hooks/useAuth'

export function Security() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { user } = useAuth()

  useEffect(() => {
    const fetchSecurityLogs = async () => {
      try {
        setLoading(true)
        // À adapter selon votre endpoint réel
        const response = await api.get('/security/logs?limit=10')
        setLogs(response.data)
      } catch (err) {
        console.error('Erreur chargement logs:', err)
        setError('Impossible de charger les logs de sécurité')
      } finally {
        setLoading(false)
      }
    }

    fetchSecurityLogs()
    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(fetchSecurityLogs, 30000)
    return () => clearInterval(interval)
  }, [])

  // Vérifier les statuts de sécurité auprès du backend
  const securityStatus = {
    jwt: true, // À remplacer par appel API
    tls: true,
    kafka: true
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 size={40} className="animate-spin text-emerald-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icon: Shield, label: 'Authentification JWT', status: securityStatus.jwt ? 'Actif' : 'Inactif', color: securityStatus.jwt ? 'emerald' : 'red' },
          { icon: Lock, label: 'Chiffrement TLS 1.3', status: securityStatus.tls ? 'Actif' : 'Inactif', color: securityStatus.tls ? 'emerald' : 'red' },
          { icon: AlertOctagon, label: 'Topics Kafka Isolés', status: securityStatus.kafka ? 'Configuré' : 'Non configuré', color: securityStatus.kafka ? 'blue' : 'red' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-${s.color}-500/10 flex items-center justify-center`}>
              <s.icon size={20} className={`text-${s.color}-500`} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{s.label}</p>
              <p className={`text-xs font-mono text-${s.color}-500`}>{s.status}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-slate-200 dark:border-gray-800">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
          <Eye size={16} className="text-emerald-500" /> Journal d'Accès — Dernières Activités
        </h3>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4">
            <p className="text-xs text-red-500">{error}</p>
          </div>
        )}

        <div className="space-y-2 font-mono text-xs">
          {logs.length > 0 ? logs.map((log, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-gray-800 last:border-0">
              <span className="text-slate-400 w-20 flex-shrink-0">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              <span className={`px-1.5 py-0.5 rounded text-xs ${log.success ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                {log.success ? 'OK' : 'FAIL'}
              </span>
              <span className="text-blue-400 w-32 truncate flex-shrink-0">{log.username}</span>
              <span className="text-slate-500 flex-1 truncate">{log.action}</span>
              <span className="text-slate-600 w-28 text-right flex-shrink-0">{log.ipAddress}</span>
            </div>
          )) : (
            <p className="text-center text-slate-400 py-4">Aucun log d'activité</p>
          )}
        </div>
      </div>
    </div>
  )
}

export function Settings() {
  const [settings, setSettings] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true)
        // À adapter selon votre endpoint
        const response = await api.get('/config/settings')
        setSettings(response.data)
      } catch (err) {
        console.error('Erreur chargement config:', err)
        setError('Impossible de charger la configuration')
      } finally {
        setLoading(false)
      }
    }

    fetchSettings()
  }, [])

  const handleSave = async () => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(false)
      
      // À adapter selon votre endpoint
      await api.post('/config/settings', settings)
      setSuccess(true)
      
      // Cache le message de succès après 3 secondes
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      console.error('Erreur sauvegarde:', err)
      setError('Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    // Recharger les paramètres depuis l'API
    window.location.reload()
  }

  const handleChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 size={40} className="animate-spin text-emerald-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-slate-200 dark:border-gray-800">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-6">Configuration Système</h3>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4">
            <p className="text-xs text-red-500">{error}</p>
          </div>
        )}
        
        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 mb-4">
            <p className="text-xs text-emerald-500">Configuration sauvegardée avec succès</p>
          </div>
        )}

        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="text-sm text-slate-600 dark:text-slate-400 sm:w-64 flex-shrink-0">
              Seuil surcharge transformateur
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={settings.transformerOverloadThreshold || 90}
                onChange={(e) => handleChange('transformerOverloadThreshold', e.target.value)}
                className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono text-slate-700 dark:text-slate-200 w-48 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <span className="text-xs text-slate-400">%</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="text-sm text-slate-600 dark:text-slate-400 sm:w-64 flex-shrink-0">
              Seuil déséquilibre phases
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={settings.imbalanceThreshold || 20}
                onChange={(e) => handleChange('imbalanceThreshold', e.target.value)}
                className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono text-slate-700 dark:text-slate-200 w-48 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <span className="text-xs text-slate-400">%</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="text-sm text-slate-600 dark:text-slate-400 sm:w-64 flex-shrink-0">
              Intervalle rafraîchissement
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={settings.refreshInterval || 2}
                onChange={(e) => handleChange('refreshInterval', e.target.value)}
                className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono text-slate-700 dark:text-slate-200 w-48 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <span className="text-xs text-slate-400">s</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="text-sm text-slate-600 dark:text-slate-400 sm:w-64 flex-shrink-0">
              Broker Kafka
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={settings.kafkaBroker || 'kafka.cie.ci:9092'}
                onChange={(e) => handleChange('kafkaBroker', e.target.value)}
                className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono text-slate-700 dark:text-slate-200 w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="text-sm text-slate-600 dark:text-slate-400 sm:w-64 flex-shrink-0">
              Broker MQTT
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={settings.mqttBroker || 'mqtt.cie.ci:1883'}
                onChange={(e) => handleChange('mqttBroker', e.target.value)}
                className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono text-slate-700 dark:text-slate-200 w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-gray-800">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
          <button
            onClick={handleReset}
            disabled={saving}
            className="px-4 py-2 bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-400 text-sm font-medium rounded-lg hover:bg-slate-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    </div>
  )
}