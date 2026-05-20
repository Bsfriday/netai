import { useEffect, useState, useRef } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/result/$jobId')({
  component: ResultPage,
})

interface Scene {
  id: number
  title: string
  description: string
  imagePrompt: string
  narration: string
  duration: number
  mood: string
}

interface VideoScript {
  title: string
  synopsis: string
  totalDuration: number
  narration: string
  scenes: Scene[]
}

interface JobResult {
  jobId: string
  prompt: string
  style: string
  duration: string
  script: VideoScript | null
  imageUrls: Array<{ sceneId: number; gradient: string; placeholder: boolean }> | null
  videoUrl: string | null
}

const MOOD_GRADIENTS: Record<string, string> = {
  tense: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
  uplifting: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
  dramatic: 'linear-gradient(135deg, #2c3e50 0%, #e74c3c 100%)',
  peaceful: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
  exciting: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  default: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
}

const MOOD_EMOJIS: Record<string, string> = {
  tense: '😤',
  uplifting: '🌟',
  dramatic: '🔥',
  peaceful: '🌸',
  exciting: '⚡',
  default: '🎬',
}

function formatDuration(secs: number): string {
  if (secs < 60) return `${secs}s`
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

function VideoPlayer({ scenes, imageUrls }: { scenes: Scene[]; imageUrls: JobResult['imageUrls'] }) {
  const [currentScene, setCurrentScene] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const scene = scenes[currentScene]
  const gradientMap = Object.fromEntries(
    (imageUrls || []).map((img) => [img.sceneId, img.gradient])
  )
  const gradient = gradientMap[scene?.id] || MOOD_GRADIENTS[scene?.mood] || MOOD_GRADIENTS.default

  useEffect(() => {
    if (playing) {
      timerRef.current = setInterval(() => {
        setCurrentScene((prev) => {
          if (prev >= scenes.length - 1) {
            setPlaying(false)
            return 0
          }
          return prev + 1
        })
      }, (scene?.duration || 5) * 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [playing, currentScene, scene?.duration, scenes.length])

  const togglePlay = () => setPlaying((p) => !p)

  return (
    <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', background: '#000' }}>
      {/* Scene display */}
      <div
        key={currentScene}
        style={{
          aspectRatio: '16/9',
          background: gradient,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
          position: 'relative',
          animation: 'slideIn 0.8s ease',
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 16 }}>
          {MOOD_EMOJIS[scene?.mood] || MOOD_EMOJIS.default}
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, textAlign: 'center', color: 'white', textShadow: '0 2px 8px rgba(0,0,0,0.5)', marginBottom: 12 }}>
          Scene {scene?.id}: {scene?.title}
        </div>
        <div style={{ fontSize: 14, textAlign: 'center', color: 'rgba(255,255,255,0.8)', maxWidth: 480, lineHeight: 1.6, textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
          {scene?.narration}
        </div>

        {/* Scene indicator */}
        <div style={{ position: 'absolute', bottom: 16, right: 16, background: 'rgba(0,0,0,0.5)', borderRadius: 6, padding: '4px 10px', fontSize: 12, color: 'white' }}>
          {currentScene + 1} / {scenes.length}
        </div>
      </div>

      {/* Controls */}
      <div style={{ background: '#0a0a0f', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <button
          onClick={togglePlay}
          style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #a855f7)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}
        >
          {playing ? '⏸' : '▶️'}
        </button>

        {/* Scene dots */}
        <div style={{ display: 'flex', gap: 4, flex: 1 }}>
          {scenes.map((_, idx) => (
            <button
              key={idx}
              onClick={() => { setCurrentScene(idx); setPlaying(false) }}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                border: 'none',
                cursor: 'pointer',
                background: idx === currentScene ? '#818cf8' : idx < currentScene ? '#4ade80' : 'var(--border)',
                transition: 'background 0.3s',
              }}
            />
          ))}
        </div>

        <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {formatDuration(scene?.duration || 0)} / {formatDuration(scenes.reduce((a, s) => a + s.duration, 0))}
        </span>
      </div>
    </div>
  )
}

function ResultPage() {
  const { jobId } = Route.useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState<JobResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'preview' | 'script' | 'scenes'>('preview')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/result/${jobId}`)
        if (res.status === 202) {
          navigate({ to: '/processing/$jobId', params: { jobId } })
          return
        }
        if (!res.ok) {
          const err = await res.json()
          setError(err.error || 'Failed to load result')
          setLoading(false)
          return
        }
        const data = await res.json()
        setResult(data)
        setLoading(false)
      } catch (err: any) {
        setError(err.message || 'Failed to load result')
        setLoading(false)
      }
    }
    load()
  }, [jobId, navigate])

  const handleDownloadScript = () => {
    if (!result?.script) return
    const content = [
      `NETAI VIDEO SCRIPT`,
      `Title: ${result.script.title}`,
      `Style: ${result.style}`,
      `Duration: ${formatDuration(result.script.totalDuration)}`,
      ``,
      `SYNOPSIS`,
      result.script.synopsis,
      ``,
      `FULL NARRATION`,
      result.script.narration,
      ``,
      `SCENES`,
      ...result.script.scenes.map(
        (s) => `\nSCENE ${s.id}: ${s.title}\nDuration: ${s.duration}s\nMood: ${s.mood}\nDescription: ${s.description}\nNarration: ${s.narration}\nVisual Prompt: ${s.imagePrompt}`
      ),
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.script.title.replace(/\s+/g, '_')}_script.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyScript = () => {
    if (!result?.script) return
    navigator.clipboard.writeText(result.script.narration)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading your video...</p>
        </div>
      </div>
    )
  }

  if (error || !result) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ padding: 40, textAlign: 'center', maxWidth: 400 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ marginBottom: 8 }}>Something went wrong</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{error}</p>
          <a href="/"><button className="btn-primary">Start Over</button></a>
        </div>
      </div>
    )
  }

  const { script, imageUrls } = result
  const scenes = script?.scenes || []

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <nav className="navbar">
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, #6366f1, #a855f7)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚡</div>
            <span style={{ fontWeight: 700, fontSize: 20, color: 'var(--text-primary)' }}>Net<span style={{ color: '#818cf8' }}>AI</span></span>
          </a>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-secondary" onClick={handleCopyScript}>
              {copied ? '✅ Copied!' : '📋 Copy Narration'}
            </button>
            <button className="btn-primary" onClick={handleDownloadScript} style={{ padding: '10px 20px', fontSize: 14 }}>
              ⬇️ Download Script
            </button>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px' }}>
        {/* Title */}
        <div className="fade-in" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <span className="tag">✅ Complete</span>
            <span className="tag">🎬 {result.style}</span>
            <span className="tag">⏱ {formatDuration(script?.totalDuration || parseInt(result.duration))}</span>
            <span className="tag">🎞 {scenes.length} scenes</span>
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{script?.title || 'Your AI Video'}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15, maxWidth: 700 }}>{script?.synopsis}</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
          {/* Left column */}
          <div>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--bg-card)', borderRadius: 12, padding: 4, border: '1px solid var(--border)' }}>
              {(['preview', 'script', 'scenes'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    flex: 1,
                    padding: '8px 16px',
                    borderRadius: 8,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 14,
                    fontWeight: 500,
                    background: activeTab === tab ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'transparent',
                    color: activeTab === tab ? 'white' : 'var(--text-secondary)',
                    transition: 'all 0.2s',
                  }}
                >
                  {tab === 'preview' ? '▶ Preview' : tab === 'script' ? '📝 Script' : '🎞 Scenes'}
                </button>
              ))}
            </div>

            {activeTab === 'preview' && scenes.length > 0 && (
              <div className="fade-in">
                <VideoPlayer scenes={scenes} imageUrls={imageUrls} />
                <p style={{ textAlign: 'center', marginTop: 12, fontSize: 13, color: 'var(--text-muted)' }}>
                  Interactive scene preview — click ▶️ to play through all scenes
                </p>
              </div>
            )}

            {activeTab === 'script' && (
              <div className="card fade-in" style={{ padding: 28 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)' }}>Full Narration</h3>
                <div style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                  {script?.narration}
                </div>
              </div>
            )}

            {activeTab === 'scenes' && (
              <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {scenes.map((scene) => {
                  const imgData = imageUrls?.find((i) => i.sceneId === scene.id)
                  const gradient = imgData?.gradient || MOOD_GRADIENTS[scene.mood] || MOOD_GRADIENTS.default
                  return (
                    <div key={scene.id} className="card" style={{ overflow: 'hidden' }}>
                      <div style={{ height: 120, background: gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                        {MOOD_EMOJIS[scene.mood] || '🎬'}
                      </div>
                      <div style={{ padding: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: '#818cf8' }}>SCENE {scene.id}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: 100 }}>{scene.duration}s</span>
                        </div>
                        <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>{scene.title}</h4>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 10 }}>{scene.description}</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', lineHeight: 1.5 }}>"{scene.narration}"</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Actions */}
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button className="btn-primary" onClick={handleDownloadScript} style={{ width: '100%', fontSize: 14, padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  ⬇️ Download Script
                </button>
                <button className="btn-secondary" onClick={handleCopyScript} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {copied ? '✅ Copied!' : '📋 Copy Narration'}
                </button>
                <a href="/" style={{ textDecoration: 'none' }}>
                  <button className="btn-secondary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    ⚡ Generate New Video
                  </button>
                </a>
              </div>
            </div>

            {/* Stats */}
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Video Info</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Style', value: result.style },
                  { label: 'Duration', value: formatDuration(script?.totalDuration || parseInt(result.duration)) },
                  { label: 'Scenes', value: `${scenes.length} scenes` },
                  { label: 'Words', value: `~${(script?.narration?.split(' ').length || 0).toLocaleString()} words` },
                ].map(({ label, value }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, textTransform: 'capitalize' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prompt */}
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Original Prompt</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, fontStyle: 'italic' }}>
                "{result.prompt}"
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: scale(1.05); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  )
}
