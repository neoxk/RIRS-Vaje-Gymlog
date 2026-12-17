// PostToolUse hook za Edit/Write: na spremenjeni .js/.jsx/.mjs/.ts datoteki v backend/, frontend/
// ali mcp-server/ zažene `eslint --fix` z nastavitvami tistega dela projekta.
// Če ostanejo napake, jih vrne agentu (izhodna koda 2), da jih takoj popravi.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

let vhod
try {
  vhod = JSON.parse(readFileSync(0, 'utf8'))
} catch {
  process.exit(0)
}

const koren = process.env.CLAUDE_PROJECT_DIR || vhod.cwd || process.cwd()
const datoteka = vhod?.tool_input?.file_path
if (!datoteka || !/\.(js|jsx|mjs|cjs|ts)$/.test(datoteka)) process.exit(0)

const relativna = path.relative(koren, path.resolve(koren, datoteka))
const del = relativna.split(path.sep)[0]
if (!['backend', 'frontend', 'mcp-server'].includes(del)) process.exit(0)

const mapa = path.join(koren, del)
const eslint = path.join(mapa, 'node_modules', '.bin', 'eslint')
const rezultat = spawnSync(eslint, ['--fix', path.relative(mapa, path.join(koren, relativna))], {
  cwd: mapa,
  encoding: 'utf8',
})

if (rezultat.error) {
  // odvisnosti niso nameščene; agenta opozorimo, a ga ne ustavimo
  process.stderr.write(`ESLint ni na voljo v ${del}/ (zaženi npm ci).\n`)
  process.exit(0)
}
if (rezultat.status !== 0) {
  process.stderr.write(`ESLint je v ${relativna} našel napake, ki jih --fix ne popravi:\n${rezultat.stdout}${rezultat.stderr}`)
  process.exit(2)
}
process.exit(0)
