import { useState, useEffect } from 'react'
import { Settings as SettingsIcon, Save, RotateCcw, Loader2, Bell, Shield, Database } from 'lucide-react'
import SettingsService from '../api/settings'

export function Settings() {
  const [settings, setSettings] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await SettingsService.getSettings()
      
      if (response?.data) {
        setSettings(response.data)
      } else {
        setSettings({})
      }
      
    } catch (err) {
      console.error('Erreur chargement config:', err)
      setError('Impossible de charger la configuration')
      setSettings({})
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(false)
      
      await SettingsService.updateSettings(settings)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      console.error('Erreur sauvegarde:', err)
      setError('Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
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

  const configSections = [
    {
      title: 'Seuils d\'alerte',
      icon: Bell,
      fields: [
        { key: 'transformerOverloadThreshold', label: 'Surcharge transformateur', unit: '%', type: 'number' },
        { key: 'imbalanceThreshold', label: 'Déséquilibre phases', unit: '%', type: 'number' },
        { key: 'voltageMinThreshold', label: 'Tension minimale', unit: 'V', type: 'number' },
        { key: 'voltageMaxThreshold', label: 'Tension maximale', unit: 'V', type: 'number' },
      ]
    },
    {
      title: 'Sécurité',
      icon: Shield,
      fields: [
        { key: 'sessionTimeout', label: 'Timeout session', unit: 'min', type: 'number' },
        { key: 'maxLoginAttempts', label: 'Tentatives max', type: 'number' },
      ]
    },
    {
      title: 'Base de données',
      icon: Database,
      fields: [
        { key: 'dataRetentionDays', label: 'Rétention données', unit: 'jours', type: 'number' },
        { key: 'backupTime', label: 'Heure sauvegarde', type: 'text' },
      ]
    }
  ]

  return (
    <div className="space-y-4 animate-fade-in">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <SettingsIcon size={20} className="text-emerald-500" />
          Paramètres Système
        </h2>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <p className="text-xs text-red-500">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
          <p className="text-xs text-emerald-500">Configuration sauvegardée avec succès</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {configSections.map((section) => (
          <div key={section.title} className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
              <section.icon size={16} className="text-emerald-500" />
              {section.title}
            </h3>
            <div className="space-y-3">
              {section.fields.map((field) => (
                <div key={field.key} className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label className="text-xs text-slate-500 dark:text-slate-400 sm:w-40">
                    {field.label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type={field.type || 'text'}
                      value={settings[field.key] !== undefined && settings[field.key] !== null ? settings[field.key] : ''}
                      onChange={(e) => handleChange(field.key, field.type === 'number' ? Number(e.target.value) : e.target.value)}
                      placeholder="Non configuré"
                      className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono text-slate-700 dark:text-slate-200 w-32 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                    {field.unit && <span className="text-xs text-slate-400">{field.unit}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Boutons d'action */}
      <div className="flex gap-3 pt-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? 'Sauvegarde...' : 'Sauvegarder'}
        </button>
        <button
          onClick={fetchSettings}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-400 text-sm font-medium rounded-lg hover:bg-slate-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
        >
          <RotateCcw size={14} />
          Réinitialiser
        </button>
      </div>
    </div>
  )
}