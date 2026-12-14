import { build } from 'esbuild'
import { mkdir, cp, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

await mkdir('dist', { recursive: true })
for (const file of [
  'audio',
  'index.html',
  'manifest.webmanifest',
  'offline.html',
  'sw.js',
  'seal.svg',
  'river.webp',
  'icon-192.png',
  'icon-512.png',
  'vendor/dm-sans.woff2',
  'vendor/newsreader.woff2',
  'vendor/ARPHICPL.TXT',
  'vendor/dm-sans.LICENSE.txt',
  'vendor/newsreader.LICENSE.txt',
  'vendor/lucide.LICENSE.txt',
  'vendor/hanzi-writer.LICENSE.txt',
]) {
  await cp('public/' + file, 'dist/' + file, { recursive: true })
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
  ['dist/style.css', 'public/style.css', 'src/styles.css', 'public/dark.css'].map((f) =>
    readFile(f, 'utf8'),
  ),
)
await writeFile('dist/style.css', css.join('\n'))
await build({
  entryPoints: ['src/main.tsx'],
  outfile: 'dist/app.js',
  format: 'esm',
  target: 'es2022',
  bundle: true,
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
})
