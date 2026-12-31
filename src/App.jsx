import { useState } from 'react'

export default function App() {
  const [sourceLang, setSourceLang] = useState('zh')
  const [text, setText] = useState('')
  const [output, setOutput] = useState('')

  const handleTranslate = () => {
    if (!text.trim()) {
      setOutput('សូមបញ្ចូលអត្ថបទចិន ឬអង់គ្លេសជាមុន។')
      return
    }
    setOutput(`[${sourceLang.toUpperCase()} → KM] ${text}`)
  }

  return (
    <main style={{ maxWidth: 680, margin: '24px auto', padding: 16, fontFamily: 'sans-serif' }}>
      <h2>TRANSLATE-CAMBODIA-2027</h2>
      <p>AI Khmer Video Translator (Chinese &amp; English → Khmer)</p>

      <label style={{ display: 'block', marginBottom: 8 }}>
        ភាសាដើម៖{' '}
        <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}>
          <option value="zh">ចិន (Chinese)</option>
          <option value="en">អង់គ្លេស (English)</option>
        </select>
      </label>

      <textarea
        rows={5}
        style={{ width: '100%', padding: 10, boxSizing: 'border-box' }}
        placeholder="បញ្ចូលអត្ថបទ ឬ subtitle..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <button
        onClick={handleTranslate}
        style={{ marginTop: 12, padding: '10px 18px', cursor: 'pointer' }}
      >
        បកប្រែទៅជាភាសាខ្មែរ
      </button>

      {output && (
        <div style={{ marginTop: 16, padding: 12, background: '#f4f4f5', borderRadius: 8 }}>
          {output}
        </div>
      )}
    </main>
  )
}
