
import React, { useState } from 'react'

export default function App() {
  const [video, setVideo] = useState(null)
  const [preview, setPreview] = useState('')
  const [backend, setBackend] = useState('')
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const selectVideo = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (preview) URL.revokeObjectURL(preview)

    setVideo(file)
    setPreview(URL.createObjectURL(file))
    setResult(null)
    setError('')
    setProgress(0)
  }

  const translateVideo = () => {
    if (!video) {
      setError('សូមជ្រើសរើសវីដេអូជាមុន')
      return
    }

    if (!backend.trim()) {
      setError('សូមបញ្ចូល Render Backend URL ជាមុន')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    setProgress(0)

    const form = new FormData()
    form.append('video', video)

    const xhr = new XMLHttpRequest()

    xhr.open(
      'POST',
      backend.trim().replace(/\/+$/, '') + '/api/video/translate'
    )

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        setProgress(Math.round(e.loaded / e.total * 100))
      }
    }

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText)

        if (xhr.status < 200 || xhr.status >= 300 || !data.ok) {
          throw new Error(data.error || 'ការបកប្រែបរាជ័យ')
        }

        setResult(data)
        setProgress(100)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    xhr.onerror = () => {
      setError('មិនអាចភ្ជាប់ Backend បានទេ')
      setLoading(false)
    }

    xhr.ontimeout = () => {
      setError('ការភ្ជាប់អស់ពេល សូមសាកល្បងម្ដងទៀត')
      setLoading(false)
    }

    xhr.timeout = 900000
    xhr.send(form)
  }

  return (
    <main style={{
      maxWidth: 680,
      margin: 'auto',
      padding: 16,
      fontFamily: 'sans-serif',
      color: '#f8fafc',
      background: '#0b1424',
      minHeight: '100vh'
    }}>
      <h2 style={{textAlign:'center',color:'#38bdf8'}}>
        🇰🇭 TRANSLATE CAMBODIA 2027
      </h2>

      <p style={{textAlign:'center'}}>
        AI បកប្រែវីដេអូគ្រប់ភាសាទៅជាភាសាខ្មែរ
      </p>

      <section style={{
        background:'#17243a',
        padding:16,
        borderRadius:14,
        marginBottom:16
      }}>
        <h3>🎬 វីដេអូដើមរបស់អ្នក</h3>

        <input
          type="file"
          accept="video/*"
          onChange={selectVideo}
          disabled={loading}
          style={{width:'100%'}}
        />

        {video && (
          <>
            <p>📁 {video.name}</p>
            <p>ទំហំ៖ {(video.size / 1024 / 1024).toFixed(1)} MB</p>
          </>
        )}

        {preview && (
          <video
            src={preview}
            controls
            playsInline
            style={{
              width:'100%',
              maxHeight:360,
              borderRadius:12,
              background:'#000'
            }}
          />
        )}
      </section>

      <section style={{
        background:'#17243a',
        padding:16,
        borderRadius:14,
        marginBottom:16
      }}>
        <h3>⚙️ ការកំណត់បកប្រែ</h3>

        <p>ភាសាដើម៖ ស្គាល់ដោយ AI ស្វ័យប្រវត្តិ</p>
        <p>ភាសាបកប្រែ៖ ខ្មែរ 🇰🇭</p>

        <label>Backend URL</label>

        <input
          value={backend}
          onChange={e => setBackend(e.target.value)}
          placeholder="https://your-backend.onrender.com"
          disabled={loading}
          style={{
            width:'100%',
            padding:12,
            boxSizing:'border-box',
            borderRadius:8,
            marginTop:8
          }}
        />

        <button
          onClick={translateVideo}
          disabled={loading}
          style={{
            width:'100%',
            padding:16,
            marginTop:18,
            background:loading ? '#475569':'#0891b2',
            color:'white',
            border:0,
            borderRadius:10,
            fontSize:17,
            fontWeight:'bold'
          }}
        >
          {loading ? 'កំពុងបកប្រែ...' : '🚀 ចាប់ផ្ដើមបកប្រែស្វ័យប្រវត្តិ'}
        </button>

        {loading && (
          <div style={{marginTop:16}}>
            <p>វឌ្ឍនភាព Upload: {progress}%</p>
            <progress value={progress} max="100" style={{width:'100%'}} />
            <p>សូមរង់ចាំ AI វិភាគវីដេអូ។</p>
          </div>
        )}

        {error && (
          <p style={{color:'#f87171'}}>{error}</p>
        )}
      </section>

      {result && (
        <section style={{
          background:'#17243a',
          padding:16,
          borderRadius:14
        }}>
          <h3>📝 លទ្ធផលបកប្រែខ្មែរ</h3>

          <p>ភាសាដើម៖ {result.sourceLanguage}</p>
          <p>ចំនួនបន្ទាត់៖ {result.totalLines}</p>

          {result.segments?.map((item,index) => (
            <div key={index} style={{
              padding:12,
              marginBottom:10,
              background:'#263750',
              borderRadius:8
            }}>
              <small>
                {item.start}s – {item.end}s
              </small>
              <p>{item.khmer}</p>
            </div>
          ))}
        </section>
      )}

      <p style={{
        textAlign:'center',
        color:'#94a3b8',
        fontSize:12,
        marginTop:24
      }}>
        TRANSLATE CAMBODIA 2027 · Android AI Video Translator
      </p>
    </main>
  )
}
