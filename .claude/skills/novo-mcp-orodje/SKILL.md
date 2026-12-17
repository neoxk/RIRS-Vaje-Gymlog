---
name: novo-mcp-orodje
description: Dodajanje ali spreminjanje orodja (tool) ali vira (resource) v MCP strežniku GymLog v mcp-server/ (TypeScript, @modelcontextprotocol/sdk, zod). Uporabi, ko mora agent prek MCP dobiti nov dostop do aplikacije, ko se spremeni API, ki ga orodje kliče, ali ko orodje vrača napačne podatke.
---

# Novo orodje ali vir v MCP strežniku

Strežnik je v `mcp-server/`, orodja in viri so registrirani v `src/streznik.ts`, HTTP klici gredo prek `GymlogApi` v `src/gymlog-api.ts`. Strežnik **vedno kliče REST API** backenda in nikoli ne dostopa do baze neposredno. Če potrebna API pot ne obstaja, jo najprej dodaj s skillom `nova-api-tocka`.

## 1. Orodje

```ts
streznik.registerTool(
  'ime_orodja',                       // snake_case, slovensko, glagol ali seznam_*
  {
    title: 'Kratek naslov',
    description: 'Kaj vrne ali spremeni, kdaj ga uporabiti in od kod vzeti ID-je (npr. iz seznam_vaj).',
    inputSchema: {
      nacrtId: objectId('ID aktivnega načrta'),            // pomožna funkcija v streznik.ts
      stevilo: z.number().int().min(1).max(10).describe('…'),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },  // pisanje: readOnlyHint false; nepovratno: destructiveHint true
  },
  ({ nacrtId, stevilo }) =>
    izvedi(async () => {
      const podatki = await api.post<Tip>(`/api/...`, { stevilo })
      return json(povzetek(podatki))
    }),
)
```

Pravila:
- **Opis** pove, kdaj orodje uporabiti in kje agent dobi argumente. Agent izbira orodja samo po opisih.
- **Validacija:** meje v zod shemi naj bodo enake kot v backendu (npr. serije 1–10). Vsako polje ima `.describe(...)`. ID-ji gredo prek `objectId(...)`.
- Klic vedno ovij v `izvedi(...)`: napake API-ja (`ApiNapaka`) postanejo `isError` s sporočilom backenda, ne izjeme.
- Vrni pregleden povzetek (`json(...)`), ne surovega dokumenta: brez `__v`, `createdAt` in podobnih polj, z nazivi namesto ID-jev, kjer jih API vrne.
- Agent je prijavljen kot **trener**. Orodja za druge vloge (član, skrbnik) bi potrebovala drug račun – vprašaj uporabnika.

## 2. Vir

`streznik.registerResource('ime', 'gymlog://ime', { title, description, mimeType }, (uri) => ({ contents: [...] }))`. Statična besedila hrani v `src/viri.ts`, dinamične vire beri iz API-ja.

## 3. Testi (obvezni) – `mcp-server/test/streznik.test.ts`

Uporabi `povezi({ 'METODA /pot': () => odgovor(status, telo) })` (lažen backend + `InMemoryTransport`). Pokrij vsaj:
- seznam orodij: novo orodje je tam in ima pravilne anotacije,
- uspešen klic: pravilna pot, metoda in telo zahteve (`klici.at(-1)`) ter oblika rezultata,
- neveljaven vhod: `isError` in **nobenega** klica API-ja (`klici` ostane prazen),
- napaka backenda (409/400): `isError` z besedilom `API <status>: <napaka>`.

## 4. Dokumentacija in preverjanje

- Dodaj vrstico v tabelo orodij ali virov v `mcp-server/README.md`.
- `cd mcp-server && npm run lint && npm run typecheck && npm test && npm run build`.
- Preizkus z agentom proti lokalnemu backendu: `claude -p "…" --mcp-config .mcp.json --strict-mcp-config --allowedTools "mcp__gymlog__*"` z nastavljenimi `GYMLOG_EMAIL`, `GYMLOG_GESLO` in `GYMLOG_API_URL`. Gesla nikoli ne zapiši v datoteko v repozitoriju ali v ukaz, ki ostane v zgodovini – preberi ga iz okolja.
