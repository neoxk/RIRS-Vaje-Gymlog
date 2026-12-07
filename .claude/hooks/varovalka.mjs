// PreToolUse hook za Bash: zavrne nevarne ukaze, tudi kadar so del sestavljenega
// ukaza (npr. `cd x && rm -rf y`), ki ga pravila v settings.json ne ujamejo.
// Izhodna koda 2 ukaz blokira, sporočilo na stderr dobi agent.
import { readFileSync } from 'node:fs'

// rm z rekurzivnim in prisilnim brisanjem, ne glede na zapis zastavic (-rf, -r -f, --recursive --force)
function jeRmRf(ukaz) {
  for (const [, zastavice] of ukaz.matchAll(/\brm((?:\s+-[-\w]+)+)/g)) {
    const rekurzivno = /(\s-\w*[rR]|--recursive)/.test(zastavice)
    const prisilno = /(\s-\w*f|--force)/.test(zastavice)
    if (rekurzivno && prisilno) return true
  }
  return false
}

const PRAVILA = [
  [jeRmRf, 'rm -rf je prepovedan; briši posamezne datoteke ali vprašaj uporabnika'],
  [/\bgit\s+push\b.*(\s--force\b|\s--force-with-lease\b|\s-f\b|\s\+\S+)/, 'git push --force je prepovedan'],
  [/\bgit\s+reset\s+--hard\b/, 'git reset --hard je prepovedan (izguba sprememb)'],
  [/\bgit\s+clean\s+-\w*f/, 'git clean -f je prepovedan (izguba datotek)'],
  [/\bgit\s+push\b.*\bmain\b/, 'neposreden push na main ni dovoljen; odpri pull request'],
  [/\bsudo\b/, 'sudo ni dovoljen'],
  [/\brailway\b/, 'railway CLI upravlja produkcijo; namestitev gre samo prek CI'],
  [/\b(curl|wget)\b[^|]*\|\s*(ba|z)?sh\b/, 'izvajanje skript iz omrežja ni dovoljeno'],
  [/(^|[\s'"/=<])\.env(\.(local|development|production|test))?(?![\w.])/, 'dostop do .env datotek ni dovoljen (skrivnosti); uporabi .env.example'],
  [/\b(id_rsa|id_ed25519)\b|\.pem\b|\.ssh\//, 'dostop do zasebnih ključev ni dovoljen'],
]

let vhod
try {
  vhod = JSON.parse(readFileSync(0, 'utf8'))
} catch {
  process.exit(0)
}

// priprava lokalnih nastavitev iz predloge je dovoljena (vsebine .env ne razkrije)
const ukaz = (vhod?.tool_input?.command ?? '').replace(/\bcp\s+\.env\.example\s+\.env\b/g, '')
for (const [pravilo, razlog] of PRAVILA) {
  const zadetek = typeof pravilo === 'function' ? pravilo(ukaz) : pravilo.test(ukaz)
  if (zadetek) {
    process.stderr.write(`Ukaz zavrnjen (.claude/hooks/varovalka.mjs): ${razlog}.\n`)
    process.exit(2)
  }
}
process.exit(0)
