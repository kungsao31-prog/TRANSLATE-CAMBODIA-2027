import './style.css'

const app = document.querySelector('#app')

app.innerHTML = `
  <main class="app">
    <header class="top">
      <div class="logo">🇰🇭</div>
      <div>
        <h1>TRANSLATE CAMBODIA 2027</h1>
        <p>AI បកប្រែវីដេអូជាភាសាខ្មែរ</p>
      </div>
    </header>

    <section class="panel">
      <h2>🎬 វីដេអូរបស់អ្នក</h2>
      <video id="preview" controls playsinline></video>
      <input id="videoFile" type="file" accept="video/*">
      <div class="buttons">
        <button id="choose">ជ្រើសរើសវីដេអូ</button>
        <button id="save" class="secondary">រក្សាទុកវីដេអូ</button>
      </div>
    </section>

    <section class="panel">
      <h2>⚙️ ការកំណត់បកប្រែ</h2>
      <label>ភាសាដើម</label>
      <select id="source">
        <option value="Chinese">ចិន</option>
        <option value="English">អង់គ្លេស</option>
      </select>

      <label>ភាសាបកប្រែ</label>
      <select disabled><option>ខ្មែរ</option></select>

      <label>ទម្រង់វីដេអូ</label>
      <select id="ratio">
        <option value="9:16">បញ្ឈរ 9:16</option>
        <option value="16:9">ផ្តេក 16:9</option>
      </select>

      <label>សំឡេង AI</label>
      <select id="voice">
        <option value="female">សំឡេងស្រីខ្មែរ</option>
        <option value="male">សំឡេងប្រុសខ្មែរ</option>
      </select>

      <label class="check"><input id="blur" type="checkbox" checked> ព្រិលបិទអក្សរដើម</label>
      <label class="check"><input id="subtitle" type="checkbox" checked> ដាក់អក្សរសន្ទនាខ្មែរខាងក្រោម</label>
    </section>

    <section class="panel">
      <h2>📝 អត្ថបទបកប្រែ</h2>
      <textarea id="transcript" placeholder="អត្ថបទដើម ឬអត្ថបទដែល AI ចាប់បាន..."></textarea>
      <textarea id="translation" placeholder="លទ្ធផលបកប្រែជាភាសាខ្មែរ..."></textarea>
      <button id="translate">ចាប់ផ្តើមបកប្រែ</button>
      <p id="status">រង់ចាំវីដេអូ...</p>
    </section>

    <section class="panel">
      <h2>🔗 Backend ថ្មី</h2>
      <input id="backend" placeholder="បញ្ចូល URL Backend ថ្មី">
      <button id="connect" class="secondary">រក្សាទុក Backend</button>
      <p id="connection">មិនទាន់ភ្ជាប់</p>
    </section>
  </main>
`

const $ = (id) => document.getElementById(id)

$('choose').onclick = () => $('videoFile').click()

$('videoFile').onchange = () => {
  const file = $('videoFile').files[0]
  if (!file) return
  $('preview').src = URL.createObjectURL(file)
  $('status').textContent = `បានជ្រើសរើស៖ ${file.name}`
}

$('save').onclick = () => {
  const video = $('videoFile').files[0]
  if (!video) return alert('សូមជ្រើសរើសវីដេអូជាមុន')
  const url = URL.createObjectURL(video)
  const a = document.createElement('a')
  a.href = url
  a.download = video.name
  a.click()
  URL.revokeObjectURL(url)
}

$('connect').onclick = async () => {
  const url = $('backend').value.trim().replace(/\/+$/, '')
  if (!url) return alert('សូមបញ្ចូល Backend URL')
  localStorage.setItem('tc2027_backend', url)
  try {
    const response = await fetch(`${url}/health`)
    if (!response.ok) throw new Error('Backend មិនទាន់ដំណើរការ')
    $('connection').textContent = 'បានភ្ជាប់ Backend ថ្មី'
  } catch {
    $('connection').textContent = 'មិនអាចភ្ជាប់បាន សូមពិនិត្យ URL'
  }
}

$('backend').value = localStorage.getItem('tc2027_backend') || ''

$('translate').onclick = async () => {
  const url = localStorage.getItem('tc2027_backend')
  if (!url) {
    $('status').textContent = 'សូមភ្ជាប់ Backend ជាមុន'
    return
  }

  const text = $('transcript').value.trim()
  if (!text) {
    $('status').textContent = 'សូមបញ្ចូលអត្ថបទសិន'
    return
  }

  $('status').textContent = 'កំពុងបកប្រែ...'
  try {
    const response = await fetch(`${url}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        source: $('source').value,
        target: 'Khmer'
      })
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'បកប្រែមិនបាន')
    $('translation').value = data.translation || ''
    $('status').textContent = 'បកប្រែរួចរាល់'
  } catch (error) {
    $('status').textContent = `មានបញ្ហា៖ ${error.message}`
  }
}
