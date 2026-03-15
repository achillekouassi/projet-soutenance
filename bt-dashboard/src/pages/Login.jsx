import { useState, useEffect, useRef } from 'react'
import { Eye, EyeOff, Zap, Shield, AlertCircle, Radio, Lock, User, Loader2 } from 'lucide-react'
import AuthService from '../api/auth' // Importer le service d'authentification
import logo from '../assets/image.png' // Import du logo

// ─── Electric Grid Canvas Animation ────────────────────────────────────────
function ElectricCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId

    const resize = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Grid nodes - moins de points
    const COLS = 8, ROWS = 6
    let nodes = []
    const buildNodes = () => {
      nodes = []
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          nodes.push({
            x: (c / (COLS - 1)) * canvas.width,
            y: (r / (ROWS - 1)) * canvas.height,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            baseX: (c / (COLS - 1)) * canvas.width,
            baseY: (r / (ROWS - 1)) * canvas.height,
            charge: Math.random(),
            pulseOffset: Math.random() * Math.PI * 2,
          })
        }
      }
    }
    buildNodes()

    // Electricity bolts - moins fréquents
    const bolts = []
    const createBolt = () => {
      const from = nodes[Math.floor(Math.random() * nodes.length)]
      const candidates = nodes.filter(n => {
        const dx = n.x - from.x, dy = n.y - from.y
        const d = Math.sqrt(dx * dx + dy * dy)
        return d > 100 && d < 250
      })
      if (!candidates.length) return
      const to = candidates[Math.floor(Math.random() * candidates.length)]
      const segments = []
      const steps = 5 + Math.floor(Math.random() * 4)
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const nx = from.x + (to.x - from.x) * t + (i > 0 && i < steps ? (Math.random() - 0.5) * 25 : 0)
        const ny = from.y + (to.y - from.y) * t + (i > 0 && i < steps ? (Math.random() - 0.5) * 25 : 0)
        segments.push({ x: nx, y: ny })
      }
      bolts.push({
        segments,
        life: 1,
        decay: 0.03 + Math.random() * 0.04,
        color: '#22c55e', // Uniforme en vert
        width: 0.8 + Math.random() * 1.2,
      })
    }

    // Flowing particles - réduites
    const particles = Array.from({ length: 15 }, () => ({
      nodeIdx: Math.floor(Math.random() * nodes.length),
      targetIdx: Math.floor(Math.random() * nodes.length),
      t: Math.random(),
      speed: 0.002 + Math.random() * 0.004,
      size: 1.5 + Math.random() * 1.5,
      color: '#22c55e', // Uniforme en vert
      opacity: 0.4 + Math.random() * 0.3,
    }))

    let frame = 0
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      frame++
      if (frame % 20 === 0 && bolts.length < 4) createBolt()

      // Animate nodes
      nodes.forEach(n => {
        n.x += n.vx
        n.y += n.vy
        const dx = n.baseX - n.x, dy = n.baseY - n.y
        n.vx += dx * 0.001
        n.vy += dy * 0.001
        n.vx *= 0.98
        n.vy *= 0.98
        n.pulseOffset += 0.01
      })

      // Draw grid edges
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const i = r * COLS + c
          const n = nodes[i]
          if (c < COLS - 1) {
            const right = nodes[i + 1]
            ctx.beginPath()
            ctx.moveTo(n.x, n.y)
            ctx.lineTo(right.x, right.y)
            ctx.strokeStyle = `rgba(34,197,94,${0.03 + Math.sin(n.pulseOffset) * 0.02})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
          if (r < ROWS - 1) {
            const below = nodes[i + COLS]
            ctx.beginPath()
            ctx.moveTo(n.x, n.y)
            ctx.lineTo(below.x, below.y)
            ctx.strokeStyle = `rgba(34,197,94,${0.02 + Math.sin(n.pulseOffset + 1) * 0.01})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        }
      }

      // Draw nodes
      nodes.forEach(n => {
        const pulse = 0.5 + Math.sin(n.pulseOffset) * 0.3
        const r = 1.5 + pulse * 1.5
        // Glow
        const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 3)
        glow.addColorStop(0, `rgba(34,197,94,${0.2 * pulse})`)
        glow.addColorStop(1, 'rgba(34,197,94,0)')
        ctx.beginPath()
        ctx.arc(n.x, n.y, r * 3, 0, Math.PI * 2)
        ctx.fillStyle = glow
        ctx.fill()
        // Core
        ctx.beginPath()
        ctx.arc(n.x, n.y, r * 0.6, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(34,197,94,${0.4 + pulse * 0.3})`
        ctx.fill()
      })

      // Draw flowing particles
      particles.forEach(p => {
        p.t += p.speed
        if (p.t >= 1) {
          p.t = 0
          p.nodeIdx = p.targetIdx
          const candidates = nodes.filter((_, i) => i !== p.nodeIdx)
          if (candidates.length > 0) {
            p.targetIdx = Math.floor(Math.random() * candidates.length)
          }
        }
        const from = nodes[p.nodeIdx]
        const to = nodes[p.targetIdx] || nodes[0]
        if (!from || !to) return
        const x = from.x + (to.x - from.x) * p.t
        const y = from.y + (to.y - from.y) * p.t
        
        ctx.save()
        ctx.globalAlpha = 0.3
        const glow = ctx.createRadialGradient(x, y, 0, x, y, p.size * 3)
        glow.addColorStop(0, 'rgba(34,197,94,0.4)')
        glow.addColorStop(1, 'transparent')
        ctx.beginPath()
        ctx.arc(x, y, p.size * 2, 0, Math.PI * 2)
        ctx.fillStyle = glow
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x, y, p.size * 0.8, 0, Math.PI * 2)
        ctx.fillStyle = '#22c55e'
        ctx.fill()
        ctx.restore()
      })

      // Draw lightning bolts
      for (let b = bolts.length - 1; b >= 0; b--) {
        const bolt = bolts[b]
        bolt.life -= bolt.decay
        if (bolt.life <= 0) { bolts.splice(b, 1); continue }
        ctx.save()
        ctx.globalAlpha = bolt.life * 0.6
        ctx.strokeStyle = bolt.color
        ctx.lineWidth = bolt.width
        ctx.shadowColor = bolt.color
        ctx.shadowBlur = 5
        ctx.beginPath()
        ctx.moveTo(bolt.segments[0].x, bolt.segments[0].y)
        bolt.segments.slice(1).forEach(s => ctx.lineTo(s.x, s.y))
        ctx.stroke()
        ctx.restore()
      }

      animId = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
}

// ─── Sine Wave on form border ───────────────────────────────────────────────
function FormBorderWave() {
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none rounded-2xl" style={{ zIndex: 0 }}>
      <defs>
        <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22c55e" stopOpacity="0.6">
            <animate attributeName="stopOpacity" values="0.6;0.2;0.6" dur="4s" repeatCount="indefinite" />
          </stop>
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0.4">
            <animate attributeName="stopOpacity" values="0.4;0.7;0.4" dur="5s" repeatCount="indefinite" />
          </stop>
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="calc(100%-2)" height="calc(100%-2)" rx="16"
        fill="none" stroke="url(#borderGrad)" strokeWidth="2"
        style={{ width: 'calc(100% - 2px)', height: 'calc(100% - 2px)' }}>
        <animate attributeName="stroke-dasharray" values="0 2000;2000 0" dur="5s" repeatCount="indefinite" />
      </rect>
    </svg>
  )
}

// ─── Main Login Component ───────────────────────────────────────────────────
export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [shake, setShake] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await AuthService.login({ username, password })
      
      const { user, roles } = response.data
      
      onLogin({
        username: user.username,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username,
        role: user.role.replace('ROLE_', ''),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        matricule: user.matricule,
        lastLogin: user.lastLogin,
        roles: roles
      })
    } catch (err) {
      console.error('Erreur de connexion:', err)
      setLoading(false)
      
      if (err.error) {
        setError(err.error)
      } else if (err.message) {
        setError(err.message)
      } else {
        setError('Identifiants incorrects. Vérifiez votre login et mot de passe.')
      }
      
      setShake(true)
      setTimeout(() => setShake(false), 600)
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-gray-50 via-white to-green-50/30 flex items-center justify-center overflow-hidden">
      {/* Full-screen electric canvas */}
      <ElectricCanvas />

      {/* Atmospheric overlays */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-500/3 via-transparent to-green-500/3 pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top bar - supprimé */}
      
      {/* Login Card */}
      <div
        className={`relative z-10 w-full max-w-sm mx-4 transition-all duration-300 ${shake ? 'animate-[shake_0.5s_ease]' : ''}`}
        style={{ filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.08))' }}
      >
        <div className="relative bg-white rounded-2xl p-8 border border-gray-100 shadow-xl">
          <FormBorderWave />

          {/* Header avec logo */}
          <div className="relative z-10 text-center mb-6">
            <div className="flex justify-center mb-4">
              <img src={logo} alt="Logo" className="h-16 w-auto" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 font-sans tracking-tight">
              GRIDWATCH
            </h1>
            <p className="text-green-600 text-sm mt-1 font-mono">
              Plateforme de Surveillance Réseau BT
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-medium text-green-700 font-mono uppercase tracking-wide mb-1.5">
                Identifiant
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={e => { setUsername(e.target.value); setError('') }}
                  placeholder="Nom d'utilisateur"
                  className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-gray-700 text-sm font-mono placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium text-green-700 font-mono uppercase tracking-wide mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500">
                  <Lock size={18} />
                </div>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="••••••••"
                  className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-12 py-3 text-gray-700 text-sm font-mono placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 hover:text-green-600 transition-colors"
                  disabled={loading}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-xl animate-fade-in">
                <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-xs font-mono">{error}</p>
              </div>
            )}

            {/* Submit - Vert par défaut, orange au survol, sans icône */}
            <button
              type="submit"
              disabled={loading}
              className={`
                w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-300 relative overflow-hidden
                ${loading
                  ? 'bg-green-300 text-white cursor-not-allowed'
                  : 'bg-green-500 text-white hover:bg-orange-500 shadow-lg shadow-green-500/30 hover:shadow-orange-500/40 active:scale-[0.98]'
                }
              `}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2.5">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="font-mono text-xs">Authentification...</span>
                </span>
              ) : (
                "Se connecter" // Texte seul, sans icône
              )}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.33%); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          15% { transform: translateX(-8px); }
          30% { transform: translateX(8px); }
          45% { transform: translateX(-6px); }
          60% { transform: translateX(6px); }
          75% { transform: translateX(-4px); }
          90% { transform: translateX(4px); }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}