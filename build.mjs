import { build } from 'esbuild'
import { studioCatalog } from './public/exam-scripts.js'
import { mkdir, cp, readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

await mkdir('dist', { recursive: true })
const media = []
for (const dir of ['audio', 'books', 'daily', 'voices', 'exam-voices']) {
  for (const file of (await readdir('public/' + dir)).sort()) {
    if (/^[a-z0-9_-]+\.(mp3|webp)$/i.test(file)) media.push(dir + '/' + file)
  }
}
const notices = ['AUDIO.md', 'BOOKS.md', 'DAILY.md', 'CULTURE.md', 'PRONUNCIATION.md', 'VOICES.md']
for (const file of notices) await cp(file, 'dist/' + file)
const assets = [
  'index.html',
  'mandarin-demo.txt',
  'theme.js',
  'manifest.webmanifest',
  'offline.html',
  'seal.svg',
  'river.webp',
  'icon-192.png',
  'icon-512.png',
  'vendor/cedict.txt.gz',
  'vendor/cedict-NOTICE.txt',
  'vendor/cedict-worker.js',
  'vendor/dm-sans.woff2',
  'vendor/newsreader.woff2',
  'vendor/ARPHICPL.TXT',
  'vendor/dm-sans.LICENSE.txt',
  'vendor/newsreader.LICENSE.txt',
  'vendor/lucide.LICENSE.txt',
  'vendor/fsrs.LICENSE.txt',
  'vendor/hanzi-writer.LICENSE.txt',
]
for (const file of [...assets, ...media]) {
  await cp('public/' + file, 'dist/' + file)
}
execFileSync(
  process.execPath,
  [
    'node_modules/@tailwindcss/cli/dist/index.mjs',
    '-i',
    'src/utility.css',
    '-o',
    'dist/style.css',
    '--minify',
  ],
  { stdio: 'inherit' },
)
const css = await Promise.all(
  [
    'dist/style.css',
    'public/style.css',
    'src/styles.css',
    'public/dark.css',
    'public/v2.css',
    'public/library.css',
    'public/reading211.css',
    'public/translate.css',
    'public/exams.css',
    'public/grammar.css',
    'public/plan.css',
    'public/adaptive.css',
    'public/progress29.css',
    'public/flash29.css',
    'public/voices.css',
    'public/studio.css',
    'public/recorder.css',
    'public/exam-player.css',
    'public/speaking.css',
    'public/translator212.css',
    'public/classes.css',
    'public/textbook.css',
    'public/book-reader.css',
    'public/sin-exam.css',
    'public/sin-study.css',
    'public/standard.css',
    'public/standard-calendar.css',
    'public/study-dashboard.css',
    'public/syntax-grammar.css',
    'public/syntax-lab.css',
    'public/syntax-final.css',
    'public/class-import.css',
    'public/class-export.css',
    'public/global-search.css',
    'public/home.css',
    'public/learning.css',
    'public/review-calendar.css',
    'public/mastery.css',
    'public/exam-trends.css',
    'public/guided.css',
    'public/path-skills.css',
  ].map((f) => readFile(f, 'utf8')),
)
await writeFile('dist/style.css', css.join('\n'))
await build({
  entryPoints: ['src/main.tsx'],
  outfile: 'dist/app.js',
  format: 'esm',
  target: 'es2022',
  charset: 'utf8',
  bundle: true,
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
})

// The invitation page is online-only and never includes the exam bank.
await writeFile('studio-catalog.json', JSON.stringify(studioCatalog()))
await cp('public/record.html', 'dist/record.html')
await build({
  entryPoints: ['src/record.tsx'],
  outfile: 'dist/record.js',
  format: 'esm',
  target: 'es2022',
  charset: 'utf8',
  bundle: true,
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
})

// Only published assets enter the offline library. Never enumerate arbitrary
// files in dist, which could include a stale build or developer-only material.
const files = ['app.js', 'style.css', ...assets, ...notices]
const revision = createHash('sha256')
const integrity = {}
for (const path of files) {
  const bytes = await readFile('dist/' + path)
  revision.update(path).update(bytes)
  integrity['/' + path] = 'sha256-' + createHash('sha256').update(bytes).digest('base64')
}

// One authenticated download instead of hundreds of small requests. Existing
// online players still fetch an individual clip or illustration on demand.
const clips = []
const parts = []
for (const path of media) {
  const bytes = await readFile('dist/' + path)
  clips.push(['/' + path, bytes.length])
  parts.push(bytes)
  revision.update(path).update(bytes)
}
const pack = Buffer.concat(parts)
await writeFile('dist/recordings.bin', pack)
const library = {
  studio: true,
  revision: revision.digest('hex').slice(0, 20),
  integrity,
  audioHash: createHash('sha256').update(pack).digest('hex'),
  clips,
  files: files
    .filter((file) => !['index.html', 'offline.html'].includes(file))
    .map((file) => '/' + file),
}
const worker = await readFile('public/sw.js', 'utf8')
await writeFile('dist/sw.js', worker.replace('/* BUILD_LIBRARY */ null', JSON.stringify(library)))

// Keep transfer encodings out of the URL list and integrity manifest. Browsers
// verify and cache the original bytes after decoding the HTTP response.
for (const file of ['app.js', 'style.css', 'record.js', 'sw.js']) {
  const bytes = await readFile('dist/' + file)
  const brotli = brotliCompressSync(bytes, {
    params: {
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
      [constants.BROTLI_PARAM_QUALITY]: 10,
    },
  })
  await writeFile('dist/.' + file + '.br', brotli)
  await writeFile('dist/.' + file + '.gz', gzipSync(bytes, { level: 9 }))
}
