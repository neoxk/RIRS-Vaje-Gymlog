import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import { ApiNapaka, type GymlogApi } from './gymlog-api.js'
import { PODATKOVNI_MODEL } from './viri.js'

const MISICNE_SKUPINE = ['prsa', 'hrbet', 'noge', 'ramena', 'roke', 'trebuh'] as const
const STANJA = ['osnutek', 'dodeljen', 'aktiven', 'zakljucen'] as const

const objectId = (opis: string) =>
  z.string().regex(/^[a-f\d]{24}$/i, 'Pričakovan je 24-mestni MongoDB ObjectId').describe(opis)

interface Vaja {
  _id: string
  naziv: string
  misicnaSkupina: string
  oprema: string
}

interface Nacrt {
  _id: string
  naziv: string
  stanje: string
  clanId: string | null
  dnevi: { naziv: string; postavke: { vajaId: { naziv: string } | string | null; serije: number; ponovitve: number }[] }[]
}

/** Načrt v obliki, ki je za agenta pregledna: vaje z nazivi, brez notranjih polj. */
function povzetekNacrta(n: Nacrt) {
  return {
    id: n._id,
    naziv: n.naziv,
    stanje: n.stanje,
    clanId: n.clanId,
    dnevi: n.dnevi.map((d) => ({
      naziv: d.naziv,
      // GET /api/nacrti vrne vaje z nazivi (populate), POST odgovori pa samo ID-je
      vaje: d.postavke.map((p) => ({
        ...(typeof p.vajaId === 'object' && p.vajaId ? { vaja: p.vajaId.naziv } : { vajaId: p.vajaId }),
        serije: p.serije,
        ponovitve: p.ponovitve,
      })),
    })),
  }
}

const json = (podatki: unknown): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(podatki, null, 2) }],
})

/** Klic API-ja, pri katerem napako vrnemo agentu kot rezultat orodja (isError), da jo lahko popravi. */
async function izvedi(klic: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await klic()
  } catch (err) {
    const sporocilo = err instanceof ApiNapaka ? `API ${err.status}: ${err.message}` : String(err)
    return { isError: true, content: [{ type: 'text', text: sporocilo }] }
  }
}

export function ustvariStreznik(api: GymlogApi): McpServer {
  const streznik = new McpServer({ name: 'gymlog', version: '1.0.0' })

  // ---- orodja za branje ----

  streznik.registerTool(
    'seznam_vaj',
    {
      title: 'Seznam vaj',
      description:
        'Vrne vaje iz knjižnice GymLog (id, naziv, mišična skupina, oprema). ' +
        'Uporabi, ko potrebuješ ID-je vaj za nov načrt. Neobvezno filtriraj po mišični skupini.',
      inputSchema: {
        misicnaSkupina: z.enum(MISICNE_SKUPINE).optional().describe('Mišična skupina za filter'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ misicnaSkupina }) =>
      izvedi(async () => {
        const poizvedba = misicnaSkupina ? `?misicnaSkupina=${misicnaSkupina}` : ''
        const vaje = await api.get<Vaja[]>(`/api/vaje${poizvedba}`)
        return json(vaje.map((v) => ({ id: v._id, naziv: v.naziv, misicnaSkupina: v.misicnaSkupina, oprema: v.oprema })))
      }),
  )

  streznik.registerTool(
    'seznam_clanov',
    {
      title: 'Seznam članov',
      description: 'Vrne člane, ki niso blokirani (id, ime, e-pošta). Uporabi za izbiro člana pri dodelitvi načrta.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () =>
      izvedi(async () => {
        const clani = await api.get<{ _id: string; ime: string; email: string }[]>('/api/clani')
        return json(clani.map((c) => ({ id: c._id, ime: c.ime, email: c.email })))
      }),
  )

  streznik.registerTool(
    'seznam_nacrtov',
    {
      title: 'Seznam načrtov',
      description:
        'Vrne načrte, ki jih je sestavil prijavljeni trener (agent), z dnevi in vajami. ' +
        'Neobvezno filtriraj po stanju (osnutek, dodeljen, aktiven, zakljucen).',
      inputSchema: {
        stanje: z.enum(STANJA).optional().describe('Vrni samo načrte v tem stanju'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ stanje }) =>
      izvedi(async () => {
        const nacrti = await api.get<Nacrt[]>('/api/nacrti')
        return json(nacrti.filter((n) => !stanje || n.stanje === stanje).map(povzetekNacrta))
      }),
  )

  // ---- orodja za pisanje ----

  streznik.registerTool(
    'ustvari_nacrt',
    {
      title: 'Ustvari načrt',
      description:
        'Sestavi nov načrt vadbe kot osnutek. Vsak dan mora imeti vsaj eno vajo; ID-je vaj vzemi iz seznam_vaj. ' +
        'Vrne ustvarjeni načrt z ID-jem, ki ga potrebuješ za dodeli_nacrt.',
      inputSchema: {
        naziv: z.string().trim().min(1, 'Naziv je obvezen').max(100).describe('Naziv načrta, npr. "Začetni program moči"'),
        dnevi: z
          .array(
            z.object({
              naziv: z.string().trim().max(50).optional().describe('Naziv dneva, npr. "Dan A – noge"'),
              postavke: z
                .array(
                  z.object({
                    vajaId: objectId('ID vaje iz seznam_vaj'),
                    serije: z.number().int().min(1).max(10).describe('Število serij (1–10)'),
                    ponovitve: z.number().int().min(1).max(50).describe('Ponovitve v seriji (1–50)'),
                  }),
                )
                .min(1, 'Dan mora imeti vsaj eno vajo')
                .max(15),
            }),
          )
          .min(1, 'Načrt mora imeti vsaj en dan')
          .max(7)
          .describe('Dnevi načrta (1–7)'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    ({ naziv, dnevi }) =>
      izvedi(async () => {
        const nacrt = await api.post<Nacrt>('/api/nacrti', { naziv, dnevi })
        return json({ sporocilo: 'Načrt je shranjen kot osnutek', nacrt: povzetekNacrta(nacrt) })
      }),
  )

  streznik.registerTool(
    'dodeli_nacrt',
    {
      title: 'Dodeli načrt članu',
      description:
        'Dodeli osnutek načrta članu (stanje preide v "dodeljen"; član ga mora nato sprejeti). ' +
        'Dodeliti je mogoče samo osnutek, ki ga je sestavil agent.',
      inputSchema: {
        nacrtId: objectId('ID načrta v stanju osnutek'),
        clanId: objectId('ID člana iz seznam_clanov'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    ({ nacrtId, clanId }) =>
      izvedi(async () => {
        const nacrt = await api.post<Nacrt>(`/api/nacrti/${nacrtId}/dodeli`, { clanId })
        return json({ sporocilo: 'Načrt je dodeljen', nacrt: povzetekNacrta(nacrt) })
      }),
  )

  streznik.registerTool(
    'zakljuci_nacrt',
    {
      title: 'Zaključi načrt',
      description:
        'Zaključi aktiven načrt (stanje "zakljucen"). Nepovratno: član na zaključen načrt ne more več vezati treningov. ' +
        'Uporabi samo, ko uporabnik izrecno zahteva zaključek.',
      inputSchema: {
        nacrtId: objectId('ID aktivnega načrta'),
      },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    },
    ({ nacrtId }) =>
      izvedi(async () => {
        const nacrt = await api.post<Nacrt>(`/api/nacrti/${nacrtId}/zakljuci`)
        return json({ sporocilo: 'Načrt je zaključen', nacrt: povzetekNacrta(nacrt) })
      }),
  )

  // ---- viri ----

  streznik.registerResource(
    'podatkovni-model',
    'gymlog://podatkovni-model',
    {
      title: 'Podatkovni model GymLog',
      description: 'Zbirke, polja, življenjski cikel načrta in pravila, ki jih API uveljavlja za trenerja.',
      mimeType: 'text/markdown',
    },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: PODATKOVNI_MODEL }] }),
  )

  streznik.registerResource(
    'knjiznica-vaj',
    'gymlog://knjiznica-vaj',
    {
      title: 'Knjižnica vaj',
      description: 'Trenutna knjižnica vaj iz backenda, združena po mišičnih skupinah (ID in naziv vaje).',
      mimeType: 'application/json',
    },
    async (uri) => {
      const vaje = await api.get<Vaja[]>('/api/vaje')
      const poSkupinah: Record<string, { id: string; naziv: string; oprema: string }[]> = {}
      for (const v of vaje) {
        ;(poSkupinah[v.misicnaSkupina] ??= []).push({ id: v._id, naziv: v.naziv, oprema: v.oprema })
      }
      return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(poSkupinah, null, 2) }] }
    },
  )

  return streznik
}
