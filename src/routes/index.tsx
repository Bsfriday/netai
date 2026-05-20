import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage,
})

const STYLES = [
  { value: 'cinematic', label: '🎬 Cinematic', desc: 'Epic, movie-quality' },
  { value: 'anime', label: '✨ Anime', desc: 'Vibrant & dynamic' },
  { value: 'documentary', label: '🎙️ Documentary', desc: 'Factual & authoritative' },
  { value: 'ads', label: '⚡ Ad/Promo', desc: 'Punchy & persuasive' },
]

const DURATIONS = [
  { value: '30', label: '30 sec' },
  { value: '60', label: '1 min' },
  { value: '180', label: '3 min' },
  { value: '600', label: '10 min' },
]

const EXAMPLES = [
  'A boy from Lagos becomes a football superstar',
  'The rise and fall of an ancient civilization',
  'A scientist discovers alien life on Mars',
  'A chef creates the world\'s most expensive dish',
  'The last forest on Earth fights for survival',
]

function HomePage() {
  const navigate = useNavigate()
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('cinematic')
  const [duration, setDuration] = useState('60')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    if (!prompt.trim() || prompt.trim().length < 5) {
      setError('Please enter a more detailed prompt (at least 5 characters)')
      return
    }
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), style, duration }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to start generation')
      navigate({ to: '/processing/$jobId', params: { jobId: data.jobId } })
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="bg-grid" style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Navbar */}
      <nav className="navbar">
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, #6366f1, #a855f7)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚡</div>
            <span style={{ fontWeight: 700, fontSize: 20, color: 'var(--text-primary)' }}>Net<span style={{ color: '#818cf8' }}>AI</span></span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <span className="tag">Beta</span>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '80px 24px 40px' }}>
        <div className="fade-in" style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 100, background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)', marginBottom: 24 }}>
            <span style={{ fontSize: 12, color: '#818cf8', fontWeight: 500 }}>✦ AI-Powered Video Generation</span>
          </div>
          <h1 style={{ fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 800, lineHeight: 1.1, marginBottom: 20, letterSpacing: '-0.02em' }}>
            Turn Words Into{' '}
            <span className="gradient-text">Cinematic Videos</span>
          </h1>
          <p style={{ fontSize: 18, color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: 560, margin: '0 auto' }}>
            Describe your story and our AI generates a complete video with script, scenes, voiceover, and visuals — all in minutes.
          </p>
        </div>

        {/* Main Input Card */}
        <div className="card fade-in-1" style={{ padding: 32, marginBottom: 24 }}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Your Story Prompt
            </label>
            <textarea
              className="prompt-textarea"
              rows={4}
              placeholder="Describe your video idea... e.g. 'A boy from Lagos becomes a football superstar'"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate()
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Press Ctrl+Enter to generate</span>
              <span style={{ fontSize: 12, color: prompt.length > 500 ? 'var(--warning)' : 'var(--text-muted)' }}>{prompt.length}/500</span>
            </div>
          </div>

          {/* Settings row */}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <div style={{ flex: 1, minWidth: 180 }}>
              <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 500 }}>Video Style</label>
              <select className="select-input" style={{ width: '100%' }} value={style} onChange={(e) => setStyle(e.target.value)}>
                {STYLES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label} — {s.desc}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 500 }}>Duration</label>
              <select className="select-input" style={{ width: '100%' }} value={duration} onChange={(e) => setDuration(e.target.value)}>
                {DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#f87171', fontSize: 14, marginBottom: 16 }}>
              ⚠ {error}
            </div>
          )}

          <button
            className="btn-primary"
            style={{ width: '100%', fontSize: 17, padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner" />
                Starting Generation...
              </>
            ) : (
              <>
                <span style={{ fontSize: 20 }}>⚡</span>
                Generate Video
              </>
            )}
          </button>
        </div>

        {/* Example prompts */}
        <div className="fade-in-2">
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12, textAlign: 'center' }}>Try an example prompt</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setPrompt(ex)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 100,
                  padding: '8px 16px',
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)'
                  e.currentTarget.style.color = 'var(--text-primary)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)'
                  e.currentTarget.style.color = 'var(--text-secondary)'
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        {/* Features row */}
        <div className="fade-in-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginTop: 64 }}>
          {[
            { icon: '📝', title: 'AI Script', desc: 'Full story with scene breakdown' },
            { icon: '🎨', title: 'Visual Scenes', desc: 'AI-generated per-scene visuals' },
            { icon: '🎙️', title: 'Voiceover', desc: 'Natural narration synthesis' },
            { icon: '🎬', title: 'Video Render', desc: 'FFmpeg final MP4 output' },
          ].map((f) => (
            <div key={f.title} className="card" style={{ padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>{f.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{f.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
