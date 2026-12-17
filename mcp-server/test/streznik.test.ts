import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { describe, expect, it } from 'vitest'
import { GymlogApi } from '../src/gymlog-api.js'
import { ustvariStreznik } from '../src/streznik.js'

const VAJA_ID = '64b7f0c2a1b2c3d4e5f60718'
const CLAN_ID = '64b7f0c2a1b2c3d4e5f60719'
const NACRT_ID = '64b7f0c2a1b2c3d4e5f6071a'

const VAJE = [
  { _id: VAJA_ID, naziv: 'Počep', misicnaSkupina: 'noge', oprema: 'palica', opis: '' },
  { _id: '64b7f0c2a1b2c3d4e5f60720', naziv: 'Bench press', misicnaSkupina: 'prsa', oprema: 'palica', opis: '' },
]

const NACRT = {
  _id: NACRT_ID,
  naziv: 'Moč',
  stanje: 'osnutek',
  clanId: null,
  dnevi: [{ naziv: 'Dan A', postavke: [{ vajaId: VAJA_ID, serije: 4, ponovitve: 6 }] }],
}

interface Klic {
  metoda: string
  pot: string
  telo: unknown
  piskotek: string | null
}

type Odgovori = Record<string, (klic: Klic) => Response>

const odgovor = (status: number, telo: unknown, glave: Record<string, string> = {}) =>
  new Response(JSON.stringify(telo), { status, headers: { 'Content-Type': 'application/json', ...glave } })

/** Lažen backend: prijava vrne piškotek, ostale poti po ključu "METODA /pot". */
function lazenBackend(odgovori: Odgovori) {
  const klici: Klic[] = []
  const fetchFn = (async (url: string | URL, init: RequestInit = {}) => {
    const { pathname, search } = new URL(url)
    const glave = new Headers(init.headers)
    const klic: Klic = {
      metoda: init.method ?? 'GET',
      pot: pathname + search,
      telo: init.body ? JSON.parse(String(init.body)) : undefined,
      piskotek: glave.get('Cookie'),
    }
    klici.push(klic)
    if (klic.pot === '/api/auth/login') {
      return odgovor(200, { id: 'agent' }, { 'set-cookie': 'connect.sid=seja-1; Path=/; HttpOnly' })
    }
    const obdelaj = odgovori[`${klic.metoda} ${klic.pot}`]
    return obdelaj ? obdelaj(klic) : odgovor(404, { napaka: 'Ni najdeno' })
  }) as typeof fetch
  return { fetchFn, klici }
}

async function povezi(odgovori: Odgovori = {}) {
  const backend = lazenBackend(odgovori)
  const api = new GymlogApi('http://gymlog.test', { email: 'agent@gymlog.si', geslo: 'skrivnost' }, backend.fetchFn)
  const [odjemalecTransport, streznikTransport] = InMemoryTransport.createLinkedPair()
  await ustvariStreznik(api).connect(streznikTransport)
  const odjemalec = new Client({ name: 'test', version: '1.0.0' })
  await odjemalec.connect(odjemalecTransport)
  return { odjemalec, klici: backend.klici }
}

const vsebina = (c: { text: string } | { blob: string }) => ('text' in c ? c.text : '')
const besedilo = (r: unknown) => (r as CallToolResult).content.map((c) => (c.type === 'text' ? c.text : '')).join('')

describe('seznam orodij in virov', () => {
  it('ponudi 6 orodij z opisi in shemami; bralna so označena kot readOnly', async () => {
    const { odjemalec } = await povezi()

    const { tools } = await odjemalec.listTools()

    expect(tools.map((t) => t.name).sort()).toEqual([
      'dodeli_nacrt',
      'seznam_clanov',
      'seznam_nacrtov',
      'seznam_vaj',
      'ustvari_nacrt',
      'zakljuci_nacrt',
    ])
    for (const t of tools) {
      expect(t.description?.length).toBeGreaterThan(30)
      expect(t.inputSchema.type).toBe('object')
    }
    const bralna = tools.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name).sort()
    expect(bralna).toEqual(['seznam_clanov', 'seznam_nacrtov', 'seznam_vaj'])
    expect(tools.find((t) => t.name === 'zakljuci_nacrt')?.annotations?.destructiveHint).toBe(true)
    expect(tools.find((t) => t.name === 'ustvari_nacrt')?.inputSchema.required).toEqual(['naziv', 'dnevi'])
  })

  it('ponudi vira podatkovni-model in knjiznica-vaj', async () => {
    const { odjemalec } = await povezi()

    const { resources } = await odjemalec.listResources()

    expect(resources.map((r) => r.uri).sort()).toEqual(['gymlog://knjiznica-vaj', 'gymlog://podatkovni-model'])
  })
})

describe('orodja za branje', () => {
  it('seznam_vaj se najprej prijavi, nato pošlje piškotek seje in filter', async () => {
    const { odjemalec, klici } = await povezi({ 'GET /api/vaje?misicnaSkupina=noge': () => odgovor(200, [VAJE[0]]) })

    const r = await odjemalec.callTool({ name: 'seznam_vaj', arguments: { misicnaSkupina: 'noge' } })

    expect(r.isError).toBeFalsy()
    expect(JSON.parse(besedilo(r))).toEqual([{ id: VAJA_ID, naziv: 'Počep', misicnaSkupina: 'noge', oprema: 'palica' }])
    expect(klici[0]).toMatchObject({ metoda: 'POST', pot: '/api/auth/login', telo: { email: 'agent@gymlog.si', geslo: 'skrivnost' } })
    expect(klici[1]).toMatchObject({ pot: '/api/vaje?misicnaSkupina=noge', piskotek: 'connect.sid=seja-1' })
  })

  it('seznam_vaj zavrne neznano mišično skupino brez klica API-ja', async () => {
    const { odjemalec, klici } = await povezi()

    const r = await odjemalec.callTool({ name: 'seznam_vaj', arguments: { misicnaSkupina: 'vrat' } })

    expect(r.isError).toBe(true)
    expect(besedilo(r)).toMatch(/misicnaSkupina/)
    expect(klici).toHaveLength(0)
  })

  it('seznam_nacrtov filtrira po stanju in vrne nazive vaj', async () => {
    const aktiven = {
      ...NACRT,
      _id: '64b7f0c2a1b2c3d4e5f6071b',
      stanje: 'aktiven',
      dnevi: [{ naziv: 'Dan A', postavke: [{ vajaId: { _id: VAJA_ID, naziv: 'Počep' }, serije: 4, ponovitve: 6 }] }],
    }
    const { odjemalec } = await povezi({ 'GET /api/nacrti': () => odgovor(200, [NACRT, aktiven]) })

    const r = await odjemalec.callTool({ name: 'seznam_nacrtov', arguments: { stanje: 'aktiven' } })

    expect(JSON.parse(besedilo(r))).toEqual([
      {
        id: aktiven._id,
        naziv: 'Moč',
        stanje: 'aktiven',
        clanId: null,
        dnevi: [{ naziv: 'Dan A', vaje: [{ vaja: 'Počep', serije: 4, ponovitve: 6 }] }],
      },
    ])
  })
})

describe('orodja za pisanje', () => {
  it('ustvari_nacrt pošlje načrt na API in vrne ID osnutka', async () => {
    const { odjemalec, klici } = await povezi({ 'POST /api/nacrti': () => odgovor(201, NACRT) })
    const dnevi = [{ naziv: 'Dan A', postavke: [{ vajaId: VAJA_ID, serije: 4, ponovitve: 6 }] }]

    const r = await odjemalec.callTool({ name: 'ustvari_nacrt', arguments: { naziv: '  Moč ', dnevi } })

    expect(r.isError).toBeFalsy()
    expect(klici.at(-1)).toMatchObject({ metoda: 'POST', pot: '/api/nacrti', telo: { naziv: 'Moč', dnevi } })
    expect(JSON.parse(besedilo(r)).nacrt).toMatchObject({
      id: NACRT_ID,
      stanje: 'osnutek',
      dnevi: [{ naziv: 'Dan A', vaje: [{ vajaId: VAJA_ID, serije: 4, ponovitve: 6 }] }],
    })
  })

  it.each([
    ['serije izven razpona', { vajaId: VAJA_ID, serije: 11, ponovitve: 6 }],
    ['ponovitve niso celo število', { vajaId: VAJA_ID, serije: 3, ponovitve: 6.5 }],
    ['neveljaven ID vaje', { vajaId: 'pocep', serije: 3, ponovitve: 6 }],
  ])('ustvari_nacrt zavrne vnos: %s', async (_opis, postavka) => {
    const { odjemalec, klici } = await povezi()

    const r = await odjemalec.callTool({
      name: 'ustvari_nacrt',
      arguments: { naziv: 'Moč', dnevi: [{ postavke: [postavka] }] },
    })

    expect(r.isError).toBe(true)
    expect(klici).toHaveLength(0)
  })

  it('ustvari_nacrt zavrne načrt brez dni', async () => {
    const { odjemalec } = await povezi()

    const r = await odjemalec.callTool({ name: 'ustvari_nacrt', arguments: { naziv: 'Moč', dnevi: [] } })

    expect(r.isError).toBe(true)
    expect(besedilo(r)).toMatch(/vsaj en dan/)
  })

  it('dodeli_nacrt pošlje ID člana', async () => {
    const { odjemalec, klici } = await povezi({
      [`POST /api/nacrti/${NACRT_ID}/dodeli`]: () => odgovor(200, { ...NACRT, stanje: 'dodeljen', clanId: CLAN_ID }),
    })

    const r = await odjemalec.callTool({ name: 'dodeli_nacrt', arguments: { nacrtId: NACRT_ID, clanId: CLAN_ID } })

    expect(klici.at(-1)?.telo).toEqual({ clanId: CLAN_ID })
    expect(JSON.parse(besedilo(r)).nacrt).toMatchObject({ stanje: 'dodeljen', clanId: CLAN_ID })
  })

  it('napako API-ja (409) vrne agentu kot isError s sporočilom backenda', async () => {
    const { odjemalec } = await povezi({
      [`POST /api/nacrti/${NACRT_ID}/zakljuci`]: () => odgovor(409, { napaka: 'Zaključiti je mogoče samo aktiven načrt' }),
    })

    const r = await odjemalec.callTool({ name: 'zakljuci_nacrt', arguments: { nacrtId: NACRT_ID } })

    expect(r.isError).toBe(true)
    expect(besedilo(r)).toBe('API 409: Zaključiti je mogoče samo aktiven načrt')
  })

  it('validacijske napake backenda (400) vrne s seznamom napak', async () => {
    const { odjemalec } = await povezi({
      'POST /api/nacrti': () => odgovor(400, { napaka: 'Neveljavni podatki', napake: ['Izbrana vaja ne obstaja v knjižnici'] }),
    })

    const r = await odjemalec.callTool({
      name: 'ustvari_nacrt',
      arguments: { naziv: 'Moč', dnevi: [{ postavke: [{ vajaId: VAJA_ID, serije: 3, ponovitve: 8 }] }] },
    })

    expect(besedilo(r)).toBe('API 400: Neveljavni podatki: Izbrana vaja ne obstaja v knjižnici')
  })
})

describe('seja', () => {
  it('ob 401 se znova prijavi in zahtevo ponovi enkrat', async () => {
    let poskus = 0
    const { odjemalec, klici } = await povezi({
      'GET /api/clani': () => (++poskus === 1 ? odgovor(401, { napaka: 'Niste prijavljeni' }) : odgovor(200, [])),
    })

    const r = await odjemalec.callTool({ name: 'seznam_clanov', arguments: {} })

    expect(r.isError).toBeFalsy()
    expect(klici.map((k) => `${k.metoda} ${k.pot}`)).toEqual([
      'POST /api/auth/login',
      'GET /api/clani',
      'POST /api/auth/login',
      'GET /api/clani',
    ])
  })
})

describe('viri', () => {
  it('podatkovni-model opiše življenjski cikel načrta', async () => {
    const { odjemalec } = await povezi()

    const { contents } = await odjemalec.readResource({ uri: 'gymlog://podatkovni-model' })

    expect(contents[0].mimeType).toBe('text/markdown')
    expect(vsebina(contents[0])).toContain('`osnutek` → (trener dodeli članu) → `dodeljen`')
  })

  it('knjiznica-vaj združi vaje po mišičnih skupinah', async () => {
    const { odjemalec } = await povezi({ 'GET /api/vaje': () => odgovor(200, VAJE) })

    const { contents } = await odjemalec.readResource({ uri: 'gymlog://knjiznica-vaj' })

    expect(JSON.parse(vsebina(contents[0]))).toEqual({
      noge: [{ id: VAJA_ID, naziv: 'Počep', oprema: 'palica' }],
      prsa: [{ id: VAJE[1]._id, naziv: 'Bench press', oprema: 'palica' }],
    })
  })
})
