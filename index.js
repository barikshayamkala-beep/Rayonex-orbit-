import { useState, useRef, useCallback } from 'react'
import Head from 'next/head'

const TABS = ['Text to Video', 'Image to Video', 'Motion Control']

export default function Home() {
  const [activeTab, setActiveTab] = useState(2) // Motion Control default
  const [prompt, setPrompt] = useState('')
  const [duration, setDuration] = useState('5')
  const [mode, setMode] = useState('std')
  const [aspectRatio, setAspectRatio] = useState('9:16')

  const [refImage, setRefImage] = useState(null)
  const [refImageB64, setRefImageB64] = useState(null)
  const [refVideo, setRefVideo] = useState(null)
  const [refVideoB64, setRefVideoB64] = useState(null)

  const [taskId, setTaskId] = useState(null)
  const [taskType, setTaskType] = useState('image2video')
  const [status, setStatus] = useState(null) // idle | generating | polling | done | error
  const [resultUrl, setResultUrl] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)
  const [progress, setProgress] = useState(0)

  const pollRef = useRef(null)
  const imgInputRef = useRef(null)
  const vidInputRef = useRef(null)

  const toBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setRefImage(url)
    const b64 = await toBase64(file)
    setRefImageB64(b64)
  }

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setRefVideo(url)
    const b64 = await toBase64(file)
    setRefVideoB64(b64)
  }

  const startPolling = useCallback((id, type) => {
    let attempts = 0
    const maxAttempts = 60
    setProgress(5)

    pollRef.current = setInterval(async () => {
      attempts++
      setProgress(Math.min(90, 5 + attempts * 1.4))

      try {
        const res = await fetch(`/api/status?taskId=${id}&type=${type}`)
        const data = await res.json()
        const taskData = data?.data

        if (!taskData) return

        const taskStatus = taskData.task_status

        if (taskStatus === 'succeed') {
          clearInterval(pollRef.current)
          setProgress(100)
          setStatus('done')
          const videoUrl = taskData.task_result?.videos?.[0]?.url
          setResultUrl(videoUrl)
        } else if (taskStatus === 'failed') {
          clearInterval(pollRef.current)
          setStatus('error')
          setErrorMsg(taskData.task_status_msg || 'Generation fail ho gayi')
        } else if (attempts >= maxAttempts) {
          clearInterval(pollRef.current)
          setStatus('error')
          setErrorMsg('Timeout - bahut zyada time lag raha hai')
        }
      } catch (err) {
        console.error('Poll error:', err)
      }
    }, 5000)
  }, [])

  const handleGenerate = async () => {
    setStatus('generating')
    setErrorMsg(null)
    setResultUrl(null)
    setProgress(0)

    try {
      let res, data, type

      if (activeTab === 0) {
        // Text to Video
        type = 'text2video'
        res = await fetch('/api/txt2video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, duration, mode, aspectRatio }),
        })
      } else if (activeTab === 1) {
        // Image to Video
        type = 'image2video'
        res = await fetch('/api/img2video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: refImageB64, prompt, duration, mode }),
        })
      } else {
        // Motion Control
        type = 'motion'
        res = await fetch('/api/motion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: refImageB64,
            videoBase64: refVideoB64,
            prompt,
            duration,
          }),
        })
      }

      data = await res.json()

      if (!res.ok) throw new Error(data.error || 'API error')

      const id = data?.data?.task_id
      if (!id) throw new Error('Task ID nahi mila')

      setTaskId(id)
      setTaskType(type)
      setStatus('polling')
      startPolling(id, type)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message)
    }
  }

  const reset = () => {
    clearInterval(pollRef.current)
    setStatus(null)
    setResultUrl(null)
    setTaskId(null)
    setProgress(0)
    setErrorMsg(null)
    setRefImage(null)
    setRefImageB64(null)
    setRefVideo(null)
    setRefVideoB64(null)
    setPrompt('')
  }

  const isGenerating = status === 'generating' || status === 'polling'

  return (
    <>
      <Head>
        <title>KlingMotion — AI Video Generator</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />
      </Head>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --bg: #080808;
          --surface: #111111;
          --card: #181818;
          --border: rgba(255,255,255,0.08);
          --accent: #b5ff4d;
          --accent-dim: rgba(181,255,77,0.12);
          --text: #f0f0ec;
          --muted: #666;
          --danger: #ff4d4d;
        }
        html, body { background: var(--bg); color: var(--text); font-family: 'DM Sans', sans-serif; min-height: 100vh; }
        h1,h2,h3 { font-family: 'Syne', sans-serif; }

        .app { max-width: 480px; margin: 0 auto; min-height: 100vh; display: flex; flex-direction: column; }

        .header {
          padding: 16px 20px 0;
          display: flex; align-items: center; justify-content: space-between;
        }
        .logo { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 700; color: var(--accent); letter-spacing: -0.5px; }
        .logo span { color: var(--text); }

        .tabs {
          display: flex; gap: 4px;
          padding: 16px 20px 0;
          overflow-x: auto; scrollbar-width: none;
        }
        .tabs::-webkit-scrollbar { display: none; }
        .tab-btn {
          padding: 8px 14px;
          border-radius: 20px;
          border: 1px solid var(--border);
          background: none;
          color: var(--muted);
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s;
        }
        .tab-btn.active {
          background: var(--accent);
          color: #000;
          border-color: var(--accent);
          font-weight: 500;
        }

        .content { flex: 1; padding: 16px 20px 100px; }

        .upload-area {
          border: 1.5px dashed var(--border);
          border-radius: 16px;
          padding: 24px 16px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
          background: var(--card);
          margin-bottom: 12px;
          position: relative;
          overflow: hidden;
        }
        .upload-area:hover { border-color: var(--accent); background: var(--accent-dim); }
        .upload-area img, .upload-area video {
          width: 100%; border-radius: 10px;
          max-height: 200px; object-fit: cover;
        }
        .upload-icon {
          width: 44px; height: 44px;
          background: var(--surface);
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 10px;
          font-size: 20px;
        }
        .upload-title { font-size: 14px; font-weight: 500; margin-bottom: 4px; }
        .upload-sub { font-size: 12px; color: var(--muted); }
        .upload-badge {
          position: absolute; top: 10px; left: 10px;
          background: var(--accent); color: #000;
          font-size: 9px; font-weight: 700;
          padding: 3px 8px; border-radius: 20px;
        }

        .section-label {
          font-size: 11px; color: var(--muted);
          text-transform: uppercase; letter-spacing: 0.8px;
          margin: 16px 0 8px;
          font-weight: 500;
        }

        .prompt-wrap {
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 12px 14px;
          margin-bottom: 12px;
        }
        .prompt-wrap textarea {
          width: 100%; background: none; border: none; outline: none;
          color: var(--text); font-family: 'DM Sans', sans-serif;
          font-size: 14px; line-height: 1.6; resize: none; height: 72px;
        }
        .prompt-wrap textarea::placeholder { color: var(--muted); }
        .prompt-hint { font-size: 11px; color: var(--muted); margin-top: 6px; }

        .opts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
        .opt-card {
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 10px 12px;
          cursor: pointer;
          transition: border-color 0.15s;
        }
        .opt-card.sel { border-color: var(--accent); background: var(--accent-dim); }
        .opt-label { font-size: 10px; color: var(--muted); margin-bottom: 4px; }
        .opt-row { display: flex; align-items: center; justify-content: space-between; }
        .opt-val { font-size: 13px; font-weight: 500; }
        .opt-arr { color: var(--muted); font-size: 11px; }

        select.native {
          background: none; border: none; outline: none;
          color: var(--text); font-size: 13px; font-weight: 500;
          font-family: 'DM Sans', sans-serif;
          width: 100%; cursor: pointer;
          -webkit-appearance: none;
        }
        select.native option { background: #1a1a1a; }

        .gen-btn {
          position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
          width: calc(100% - 40px); max-width: 440px;
          background: var(--accent); color: #000;
          border: none; border-radius: 14px;
          padding: 16px; font-size: 15px; font-weight: 700;
          font-family: 'Syne', sans-serif;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          gap: 10px; transition: opacity 0.2s;
          box-shadow: 0 8px 32px rgba(181,255,77,0.25);
        }
        .gen-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .gen-btn:hover:not(:disabled) { opacity: 0.92; }

        .progress-bar {
          height: 3px; background: var(--border);
          border-radius: 2px; overflow: hidden; margin-bottom: 16px;
        }
        .progress-fill {
          height: 100%; background: var(--accent);
          border-radius: 2px; transition: width 0.5s ease;
        }

        .status-card {
          background: var(--card); border: 1px solid var(--border);
          border-radius: 16px; padding: 20px; text-align: center;
          margin-bottom: 16px;
        }
        .status-spinner {
          width: 36px; height: 36px;
          border: 2px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto 12px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .status-title { font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 600; margin-bottom: 4px; }
        .status-sub { font-size: 12px; color: var(--muted); }

        .result-video {
          width: 100%; border-radius: 16px;
          border: 1px solid var(--border); margin-bottom: 12px;
        }
        .result-actions { display: flex; gap: 8px; }
        .btn-outline {
          flex: 1; padding: 12px;
          background: none; border: 1px solid var(--border);
          border-radius: 12px; color: var(--text);
          font-family: 'DM Sans', sans-serif; font-size: 13px;
          cursor: pointer; transition: background 0.15s;
        }
        .btn-outline:hover { background: var(--surface); }
        .btn-accent {
          flex: 1; padding: 12px;
          background: var(--accent); border: none;
          border-radius: 12px; color: #000;
          font-family: 'DM Sans', sans-serif; font-size: 13px;
          font-weight: 600; cursor: pointer;
        }

        .error-card {
          background: rgba(255,77,77,0.08);
          border: 1px solid rgba(255,77,77,0.3);
          border-radius: 14px; padding: 14px 16px;
          margin-bottom: 12px; font-size: 13px; color: var(--danger);
        }

        .motion-hint {
          background: var(--accent-dim);
          border: 1px solid rgba(181,255,77,0.2);
          border-radius: 12px; padding: 12px 14px;
          font-size: 12px; color: var(--accent);
          margin-bottom: 12px; line-height: 1.6;
        }
        .motion-hint strong { font-weight: 600; display: block; margin-bottom: 4px; }
      `}</style>

      <div className="app">
        <div className="header">
          <div className="logo">Kling<span>Motion</span></div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>v2 Master</div>
        </div>

        <div className="tabs">
          {TABS.map((t, i) => (
            <button
              key={t}
              className={`tab-btn ${activeTab === i ? 'active' : ''}`}
              onClick={() => { setActiveTab(i); reset() }}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="content">
          {status === 'done' && resultUrl ? (
            <>
              <div className="section-label">✦ Generated Video</div>
              <video className="result-video" src={resultUrl} controls autoPlay loop playsInline />
              <div className="result-actions">
                <a href={resultUrl} download className="btn-accent" style={{ textAlign: 'center', textDecoration: 'none' }}>
                  Download
                </a>
                <button className="btn-outline" onClick={reset}>Nayi banao</button>
              </div>
            </>
          ) : (
            <>
              {(status === 'generating' || status === 'polling') && (
                <div className="status-card">
                  <div className="status-spinner" />
                  <div className="status-title">
                    {status === 'generating' ? 'Request bhej raha hoon...' : 'Video ban rahi hai...'}
                  </div>
                  <div className="status-sub">Kling AI processing kar raha hai · {Math.round(progress)}%</div>
                  <div className="progress-bar" style={{ marginTop: 14, marginBottom: 0 }}>
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              {status === 'error' && (
                <div className="error-card">⚠ {errorMsg}</div>
              )}

              {/* Motion Control Tab */}
              {activeTab === 2 && (
                <>
                  <div className="motion-hint">
                    <strong>Motion Control kaise use karein:</strong>
                    1. Apna reference photo upload karo<br />
                    2. Jis video ki motion copy karni ho woh upload karo<br />
                    3. Generate dabao — AI wohi motion aapke photo pe apply karega
                  </div>
                  <div className="section-label">Reference Photo (Subject)</div>
                  <div className="upload-area" onClick={() => !isGenerating && imgInputRef.current?.click()}>
                    {refImage ? (
                      <>
                        <div className="upload-badge">Photo ✓</div>
                        <img src={refImage} alt="ref" />
                      </>
                    ) : (
                      <>
                        <div className="upload-icon">🖼</div>
                        <div className="upload-title">Subject Photo Upload karo</div>
                        <div className="upload-sub">JPG, PNG · Max 10MB</div>
                      </>
                    )}
                    <input ref={imgInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  </div>

                  <div className="section-label">Reference Video (Motion Copy)</div>
                  <div className="upload-area" onClick={() => !isGenerating && vidInputRef.current?.click()}>
                    {refVideo ? (
                      <>
                        <div className="upload-badge">Video ✓</div>
                        <video src={refVideo} muted style={{ width: '100%', borderRadius: 10, maxHeight: 180, objectFit: 'cover' }} />
                      </>
                    ) : (
                      <>
                        <div className="upload-icon">🎬</div>
                        <div className="upload-title">Motion Reference Video Upload karo</div>
                        <div className="upload-sub">MP4, MOV · Max 20MB</div>
                      </>
                    )}
                    <input ref={vidInputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={handleVideoUpload} />
                  </div>
                </>
              )}

              {/* Image to Video Tab */}
              {activeTab === 1 && (
                <>
                  <div className="section-label">Reference Image</div>
                  <div className="upload-area" onClick={() => !isGenerating && imgInputRef.current?.click()}>
                    {refImage ? (
                      <>
                        <div className="upload-badge">Uploaded ✓</div>
                        <img src={refImage} alt="ref" />
                      </>
                    ) : (
                      <>
                        <div className="upload-icon">🖼</div>
                        <div className="upload-title">Image Upload karo</div>
                        <div className="upload-sub">JPG, PNG · Max 10MB</div>
                      </>
                    )}
                    <input ref={imgInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  </div>
                </>
              )}

              {/* Prompt */}
              <div className="section-label">Prompt (Optional)</div>
              <div className="prompt-wrap">
                <textarea
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  placeholder={
                    activeTab === 2
                      ? 'e.g. Natural walking motion, smooth and realistic...'
                      : activeTab === 1
                      ? 'e.g. Slowly turn head and smile...'
                      : 'e.g. A woman walking in a neon city at night...'
                  }
                  disabled={isGenerating}
                />
                <div className="prompt-hint">Jitna descriptive hoga, utna better result</div>
              </div>

              {/* Options */}
              <div className="section-label">Settings</div>
              <div className="opts-row">
                <div className="opt-card sel">
                  <div className="opt-label">Duration</div>
                  <div className="opt-row">
                    <select className="native" value={duration} onChange={e => setDuration(e.target.value)} disabled={isGenerating}>
                      <option value="5">5 seconds</option>
                      <option value="10">10 seconds</option>
                    </select>
                  </div>
                </div>
                <div className="opt-card">
                  <div className="opt-label">Quality Mode</div>
                  <div className="opt-row">
                    <select className="native" value={mode} onChange={e => setMode(e.target.value)} disabled={isGenerating}>
                      <option value="std">Standard</option>
                      <option value="pro">Pro (slow)</option>
                    </select>
                  </div>
                </div>
              </div>

              {activeTab === 0 && (
                <div className="opts-row">
                  <div className="opt-card sel">
                    <div className="opt-label">Aspect Ratio</div>
                    <select className="native" value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} disabled={isGenerating}>
                      <option value="9:16">9:16 (Mobile)</option>
                      <option value="16:9">16:9 (Landscape)</option>
                      <option value="1:1">1:1 (Square)</option>
                    </select>
                  </div>
                  <div className="opt-card">
                    <div className="opt-label">Model</div>
                    <div className="opt-val" style={{ fontSize: 12 }}>Kling v2 Master</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {status !== 'done' && (
          <button
            className="gen-btn"
            onClick={handleGenerate}
            disabled={
              isGenerating ||
              (activeTab === 2 && (!refImageB64 || !refVideoB64)) ||
              (activeTab === 1 && !refImageB64) ||
              (activeTab === 0 && !prompt.trim())
            }
          >
            {isGenerating ? (
              <>
                <span style={{ width: 16, height: 16, border: '2px solid #000', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                Generating...
              </>
            ) : (
              <>✦ Generate Video</>
            )}
          </button>
        )}
      </div>
    </>
  )
}
