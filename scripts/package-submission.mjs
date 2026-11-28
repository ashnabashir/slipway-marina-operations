import archiver from 'archiver'
import { createWriteStream } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')
const outputDirectory = join(root, 'artifacts')
const outputPath = join(outputDirectory, 'slipway-submission.zip')
await mkdir(outputDirectory, { recursive: true })

const output = createWriteStream(outputPath)
const archive = archiver('zip', { zlib: { level: 9 } })
const completed = new Promise((resolve, reject) => {
  output.on('close', resolve)
  archive.on('warning', (error) => error.code === 'ENOENT' ? console.warn(error.message) : reject(error))
  archive.on('error', reject)
})

archive.pipe(output)
archive.glob('**/*', {
  cwd: root,
  dot: true,
  ignore: [
    'node_modules/**',
    'dist/**',
    'coverage/**',
    'artifacts/**',
    '.git/objects/pack/*.keep',
  ],
}, { prefix: 'slipway' })
await archive.finalize()
await completed
console.log(`Created ${outputPath} (${archive.pointer().toLocaleString()} bytes), including .git and excluding dependencies/build output.`)
