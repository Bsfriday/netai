import { useEffect, useState, useRef } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/processing/$jobId')({
  component: ProcessingPage,
})

interface JobStatus {
  jobId: string
  status: string
  stage: string | null
  progress: number
  error?: string
}

const STAGES = [
  {
    id: 'generating_script',
    label: 'Generating Script',
    desc: 'AI is writing your story and scene breakdown',
    icon: '📝',
  },
  {
    id: 'generating_visuals',
    label: 'Creating Visuals',
    desc: 'Generating images for each scene',
    icon: '🎨',
  },
  {
    id: 'generating_voiceover',
    label: 'Synthesizing Voice',
    desc: 'Converting narration to speech',
    icon: '🎙️',
  },
  {
    id: 'rendering_video',
    label: 'Rendering Video',
    desc: 'Merging scenes, audio, and transitions',
    icon: '🎬',
  },
]

function getStageIndex(stage: string | null): number {
  if (!stage) return -1
  return STAGES.findIndex((s) => s.id === stage)
}

function ProcessingPage() {
  const { jobId } = Route.useParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<JobStatus | null>(null)
  const [dots, setDots] = useState('.')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const dotsRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    // Animate dots
    dotsRef.current = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '.' : d + '.'))
    }, 500)

    return () => {
      if (dotsRef.current) clearInterval(dotsRef.current)
    }
  }, [])

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/status/${jobId}`)
        const data: JobStatus = await res.json()
        setStatus(data)

        if (data.status === 'complete') {
          if (intervalRef.current) clearInterval(intervalRef.current)
          setTimeout(() => {
            navigate({ to: '/result/$jobId', params: { jobId } })
          }, 800)
        } else if (data.status === 'failed') {
          if (intervalRef.current) clearInterval(intervalRef.current)
        }
      } catch (err) {
        console.error('Poll error:', err)
      }
    }

    poll()
    intervalRef.current = setInterval(poll, 2500)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [jobId, navigate])

  const currentStageIndex = getStageIndex(status?.stage ?? null)
  const progress = status?.progress ?? 0

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      {/* Navbar */}
      <nav className="navbar">
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center' }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, #6366f1, #a855f7)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚡</div>
            <span style={{ fontWeight: 700, fontSize: 20, color: 'var(--text-primary)' }}>Net<span style={{ color: '#818cf8' }}>AI</span></span>
          </a>
        </div>
      </nav>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 560 }}>
          {status?.status === 'failed' ? (
            <div className="card fade-in" style={{ padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
              <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Generation Failed</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
                {status.error || 'Something went wrong during generation.'}
              </p>
              <a href="/">
                <button className="btn-primary">Try Again</button>
              </a>
            </div>
          ) : (
            <div className="card fade-in" style={{ padding: 40 }}>
              {/* Header */}
              <div style={{ textAlign: 'center', marginBottom: 36 }}>
                <div style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: 'rgba(99, 102, 241, 0.1)',
                  border: '2px solid rgba(99, 102, 241, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px',
                  fontSize: 28,
                  animation: 'pulse-ring 2s infinite',
                }}>
                  🎬
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
                  Generating Your Video{dots}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
                  This takes 30–60 seconds. Please don't close this page.
                </p>
              </div>

              {/* Progress bar */}
              <div style={{ marginBottom: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Overall Progress</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#818cf8' }}>{progress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* Stages */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {STAGES.map((stage, idx) => {
                  const isComplete = idx < currentStageIndex || status?.status === 'complete'
                  const isActive = idx === currentStageIndex

                  return (
                    <div
                      key={stage.id}
                      className={`stage-step ${isActive ? 'active' : ''} ${isComplete ? 'complete' : ''}`}
                    >
                      <div style={{ fontSize: 20, width: 28, textAlign: 'center' }}>
                        {isComplete ? '✅' : isActive ? stage.icon : '○'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: 14,
                          fontWeight: 600,
                          color: isActive ? 'var(--text-primary)' : isComplete ? 'var(--success)' : 'var(--text-muted)',
                          marginBottom: 2,
                        }}>
                          {stage.label}
                        </div>
                        {isActive && (
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{stage.desc}</div>
                        )}
                      </div>
                      {isActive && (
                        <div className="spinner" style={{ width: 16, height: 16 }} />
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Job ID */}
              <div style={{ marginTop: 24, padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 8, textAlign: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                  Job ID: {jobId}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pulse-ring {
          0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.3); }
          50% { box-shadow: 0 0 0 16px rgba(99, 102, 241, 0); }
        }
      `}</style>
    </div>
  )
}
