import { useState, useEffect, useRef } from 'react'
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Activity, MessageSquare, Database, Cpu, Loader2, AlertCircle } from 'lucide-react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import NetworkService from '../api/network'
import { useTheme } from '../context/ThemeContext'

// Définition du CustomTooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-2.5 shadow-xl text-xs font-mono">
        <p className="text-slate-400 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: {Number(p.value).toFixed(1)}</p>
        ))}
      </div>
    )
  }
  return null
}

const KafkaMessage = ({ msg, index }) => {
  const topicColors = {
    'meter-readings': 'text-emerald-400 bg-emerald-500/10',
    'transformer-load': 'text-blue-400 bg-blue-500/10',
    'alerts': 'text-red-400 bg-red-500/10',
    'network-stream': 'text-amber-400 bg-amber-500/10',
  }
  const topicName = msg.topic?.replace('/topic/', '') || 'unknown'
  const cls = topicColors[topicName] || 'text-slate-400 bg-slate-500/10'
  
  return (
    <div className={`flex items-start gap-2 px-3 py-2 border-b border-slate-800/50 font-mono text-xs animate-fade-in`}
      style={{ animationDelay: `${index * 20}ms` }}>
      <span className="text-slate-600 w-20 flex-shrink-0">{msg.time}</span>
      <span className={`px-1.5 py-0.5 rounded text-xs font-medium flex-shrink-0 ${cls}`}>{topicName}</span>
      <span className="text-slate-400 truncate">{msg.payload}</span>
    </div>
  )
}

export default function Streaming() {
  const { isDark } = useTheme()
  const gridColor = isDark ? '#1f2937' : '#f1f5f9'
  const textColor = isDark ? '#6b7280' : '#94a3b8'
  
  const [data, setData] = useState([])
  const [messages, setMessages] = useState([])
  const [msgRate, setMsgRate] = useState(0)
  const [totalMsg, setTotalMsg] = useState(0)
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [topicStats, setTopicStats] = useState({
    'meter-readings': 0,
    'transformer-load': 0,
    'alerts': 0,
    'network-stream': 0
  })
  
  const msgRef = useRef(0)
  const lastSecondRef = useRef(Date.now())
  const stompClientRef = useRef(null)
  const messagesEndRef = useRef(null)

  // Auto-scroll vers le bas quand de nouveaux messages arrivent
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  useEffect(() => {
    // 1. Charger les données historiques depuis l'API
    const loadHistoricalData = async () => {
      try {
        const now = new Date()
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)
        
        const response = await NetworkService.getStreamHistory(twoHoursAgo, now)
        
        if (response?.data && response.data.length > 0) {
          const formattedData = response.data.map(item => ({
            time: new Date(item.recordedAt).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            }),
            injection: item.injectionKw || 0,
            consommation: item.consumptionKw || 0,
            tension: item.avgVoltageV || 0
          }))
          setData(formattedData)
        }
      } catch (err) {
        console.error('Erreur chargement données historiques:', err)
        setData([])
      }
    }

    loadHistoricalData()

    // 2. Connexion WebSocket
    const socket = new SockJS('http://localhost:8085/ws')
    const stompClient = new Client({
      webSocketFactory: () => socket,
      debug: (str) => {
        // console.log('STOMP: ' + str)
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    })

    stompClient.onConnect = () => {
      console.log('✅ Connecté au WebSocket Kafka')
      setConnected(true)
      setLoading(false)
      setError(null)
      
      const topics = [
        '/topic/meter-readings',
        '/topic/transformer-load', 
        '/topic/alerts',
        '/topic/network-stream'
      ]
      
      topics.forEach(topic => {
        stompClient.subscribe(topic, (message) => {
          handleKafkaMessage(topic, JSON.parse(message.body))
        })
      })
    }

    stompClient.onStompError = (frame) => {
      console.error('❌ Erreur STOMP:', frame)
      setConnected(false)
      setLoading(false)
      setError('Erreur de connexion au serveur Kafka')
    }

    stompClient.onDisconnect = () => {
      console.log('🔌 Déconnecté du WebSocket')
      setConnected(false)
    }

    stompClient.activate()
    stompClientRef.current = stompClient

    return () => {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate()
      }
    }
  }, [])

  useEffect(() => {
    const rateInterval = setInterval(() => {
      const now = Date.now()
      const elapsed = now - lastSecondRef.current
      if (elapsed > 0) {
        const rate = Math.round(msgRef.current * 1000 / elapsed)
        setMsgRate(rate)
      }
      msgRef.current = 0
      lastSecondRef.current = now
    }, 1000)

    return () => clearInterval(rateInterval)
  }, [])

  const handleKafkaMessage = (topic, messageData) => {
    msgRef.current += 1
    setTotalMsg(prev => prev + 1)
    
    const topicName = topic.replace('/topic/', '')
    setTopicStats(prev => ({
      ...prev,
      [topicName]: (prev[topicName] || 0) + 1
    }))
    
    // Filtrer les champs null du message
    const cleanMessageData = Object.fromEntries(
      Object.entries(messageData).filter(([_, value]) => value !== null)
    )
    
    const formattedMsg = {
      time: new Date().toLocaleTimeString('fr-FR'),
      topic: topic,
      payload: JSON.stringify(cleanMessageData).substring(0, 80) + (JSON.stringify(cleanMessageData).length > 80 ? '...' : '')
    }
    
    setMessages(prev => [formattedMsg, ...prev].slice(0, 50))
    
    if (topicName === 'network-stream') {
      setData(prev => {
        const newPoint = {
          time: new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          injection: messageData.injectionKw || 0,
          consommation: messageData.consumptionKw || 0,
          tension: messageData.avgVoltageV || 0
        }
        
        if (prev.length === 0) {
          return [newPoint]
        }
        
        return [...prev.slice(-29), newPoint]
      })
    }
  }

  const topics = [
    { name: 'meter-readings', display: 'meter_readings', color: '#10b981', desc: 'Lectures compteurs' },
    { name: 'transformer-load', display: 'transformer_load', color: '#3b82f6', desc: 'Charge transformateurs' },
    { name: 'alerts', color: '#ef4444', desc: 'Alertes réseau' },
    { name: 'network-stream', display: 'network_stream', color: '#f59e0b', desc: 'Flux réseau' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Connexion au serveur...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Statut de connexion */}
      <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-gray-900 rounded-lg border border-slate-200 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
            {connected ? 'Connecté au serveur Kafka' : 'Déconnecté'}
          </span>
        </div>
        {error && (
          <span className="text-xs text-red-500">{error}</span>
        )}
      </div>

      {/* Kafka Topic Status */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {topics.map(t => (
          <div key={t.name} className="bg-white dark:bg-gray-900 rounded-xl p-3 border border-slate-200 dark:border-gray-800">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: t.color }} />
              <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-300 truncate">
                {t.display || t.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500">{t.desc}</p>
            <p className="text-lg font-bold font-mono mt-1" style={{ color: t.color }}>
              {topicStats[t.name] || 0}
            </p>
          </div>
        ))}
      </div>

      {/* Stats bar */}
      <div className="flex flex-wrap gap-4 bg-white dark:bg-gray-900 rounded-xl px-4 py-3 border border-slate-200 dark:border-gray-800">
        {[
          { label: 'Messages/s', value: msgRate, icon: Activity, color: 'text-emerald-500' },
          { label: 'Total traités', value: totalMsg.toLocaleString(), icon: MessageSquare, color: 'text-blue-500' },
          { label: 'Topics actifs', value: 4, icon: Database, color: 'text-violet-500' },
          { label: 'Consumers', value: 1, icon: Cpu, color: 'text-amber-500' },
        ].map(s => (
          <div key={s.label} className="flex items-center gap-2.5">
            <s.icon size={16} className={s.color} />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
              <p className={`text-sm font-bold font-mono ${s.color}`}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Streaming Charts */}
        <div className="space-y-3">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Injection vs Consommation (kW)</h3>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="gI" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="time" tick={{ fontSize: 9, fill: textColor }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: textColor }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="injection" name="Injection" stroke="#10b981" fill="url(#gI)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="consommation" name="Consommation" stroke="#3b82f6" fill="url(#gC)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Tension Réseau (V)</h3>
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="time" tick={{ fontSize: 9, fill: textColor }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: textColor }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="tension" name="Tension V" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Kafka Message Log - Taille fixe avec défilement */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 flex flex-col h-full">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Messages Live</h3>
            <span className="flex items-center gap-1.5 text-xs font-mono">
              <span className={`blink w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {connected ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
          
          {/* Conteneur avec hauteur fixe et défilement */}
          <div 
            className="overflow-y-auto bg-gray-950 dark:bg-black rounded-b-xl"
            style={{ height: '400px' }}
          >
            <div className="min-h-full">
              {messages.length > 0 ? (
                <>
                  {messages.map((msg, i) => (
                    <KafkaMessage key={i} msg={msg} index={i} />
                  ))}
                  <div ref={messagesEndRef} />
                </>
              ) : (
                <div className="text-center text-slate-600 font-mono text-xs py-8">
                  {connected ? 'En attente des données...' : 'Déconnecté du broker'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}