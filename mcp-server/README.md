# GymLog MCP strežnik

MCP strežnik, prek katerega kodirni agent **uporablja** aplikacijo GymLog: bere knjižnico vaj in člane ter sestavlja, dodeljuje in zaključuje načrte vadbe. Napisan je v TypeScriptu z uradnim SDK [`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk), teče lokalno prek stdio in kliče **obstoječi REST API** backenda (`/api/...`). Do baze ne dostopa neposredno, zato veljajo vsa pravila in pravice backenda.

```
agent (Claude Code) ──stdio/MCP──▶ mcp-server ──HTTP + piškotek seje──▶ backend /api ──▶ MongoDB
```

## Poverilnice

Strežnik se prijavi z **ločenim računom agenta** z vlogo `trener` prek obstoječe prijave `POST /api/auth/login`. Poverilnice prebere iz okoljskih spremenljivk; v repozitoriju jih ni.

| Spremenljivka | Obvezna | Opis |
|---|---|---|
| `GYMLOG_EMAIL` | da | e-pošta računa agenta |
| `GYMLOG_GESLO` | da | geslo računa agenta |
| `GYMLOG_API_URL` | ne | naslov backenda, privzeto `http://localhost:3000` |

Račun ustvariš (ali mu zamenjaš geslo) s skriptom v backendu. Geslo naj bo naključno in dolgo vsaj 12 znakov:

```bash
cd backend
export AGENT_GESLO="$(openssl rand -base64 18)"     # shrani ga v upravitelja gesel
MONGODB_URI=mongodb://127.0.0.1:27017/gymlog AGENT_EMAIL=agent@gymlog.si npm run ustvari-agenta
```

Skript zavrne e-pošto, ki že pripada članu ali skrbniku, zato agent nikoli ne dobi drugih pravic kot trener.

## Zagon

```bash
cd mcp-server
npm ci
npm run build                      # dist/index.js

# ročni zagon (strežnik čaka na sporočila MCP na stdin)
GYMLOG_EMAIL=agent@gymlog.si GYMLOG_GESLO=... node dist/index.js
```

Z agentom: strežnik je že v [`.mcp.json`](../.mcp.json) kot `gymlog`. Backend mora teči (glej korenski README), nato v korenu repozitorija:

```bash
export GYMLOG_EMAIL=agent@gymlog.si
export GYMLOG_GESLO=...                    # geslo računa agenta
export GYMLOG_API_URL=http://localhost:3000   # neobvezno
claude                                     # ob prvem zagonu odobri strežnik gymlog; /mcp → connected
```

Ukazi za razvoj:

```bash
npm run lint        # ESLint (typescript-eslint)
npm run typecheck   # tsc --noEmit
npm test            # Vitest: odjemalec MCP v pomnilniku + lažen backend (ne rabi baze)
npm run build
```

## Orodja

Vhod vsakega orodja opisuje zod shema. SDK vhod preveri **pred** klicem API-ja; neveljaven vhod vrne napako MCP `-32602` z razlogom. Napake backenda (400, 403, 404, 409) vrne agentu kot rezultat z `isError` in slovenskim sporočilom backenda, npr. `API 409: Zaključiti je mogoče samo aktiven načrt`. Tako jih agent lahko prebere in popravi klic.

| Orodje | Vrsta | Argumenti | API |
|---|---|---|---|
| `seznam_vaj` | branje | `misicnaSkupina?`: `prsa` \| `hrbet` \| `noge` \| `ramena` \| `roke` \| `trebuh` | `GET /api/vaje` |
| `seznam_clanov` | branje | – | `GET /api/clani` |
| `seznam_nacrtov` | branje | `stanje?`: `osnutek` \| `dodeljen` \| `aktiven` \| `zakljucen` | `GET /api/nacrti` |
| `ustvari_nacrt` | pisanje | `naziv` (1–100), `dnevi` (1–7) × `postavke` (1–15) × `{ vajaId: ObjectId, serije: 1–10, ponovitve: 1–50 }` | `POST /api/nacrti` |
| `dodeli_nacrt` | pisanje | `nacrtId`, `clanId` (ObjectId) | `POST /api/nacrti/:id/dodeli` |
| `zakljuci_nacrt` | pisanje, nepovratno | `nacrtId` (ObjectId) | `POST /api/nacrti/:id/zakljuci` (US-12) |

Bralna orodja imajo anotacijo `readOnlyHint`, `zakljuci_nacrt` pa `destructiveHint`. Odjemalec lahko zato pred nepovratnim dejanjem vpraša uporabnika.

## Viri

| URI | Vsebina |
|---|---|
| `gymlog://podatkovni-model` | Zbirke in polja, življenjski cikel načrta (`osnutek → dodeljen → aktiven → zakljucen`), pravila, ki jih API uveljavlja za trenerja, in navodilo za sestavljanje načrta (`text/markdown`). |
| `gymlog://knjiznica-vaj` | Trenutna knjižnica vaj iz backenda, združena po mišičnih skupinah, z ID-ji (`application/json`). |

## Primer uporabe z agentom

Naloga zahteva več klicev orodij: agent mora poiskati člana in ID-je vaj, šele nato lahko sestavi in dodeli načrt.

```bash
claude -p "Kot trener v aplikaciji GymLog sestavi za člana Član Test (clan@gymlog.si) nov načrt
»Začetni program – noge in hrbet« z enim dnevom »Dan A«: počep 4 serije po 8 ponovitev in mrtvi dvig
3 serije po 5 ponovitev. Nato načrt dodeli temu članu. Uporabi orodja MCP strežnika gymlog.
Na koncu na kratko povzemi ID načrta in njegovo stanje." \
  --mcp-config .mcp.json --strict-mcp-config --allowedTools "mcp__gymlog__*"
```

Zapis dejanske seje (Claude Code, model Claude Opus 5.5, 17. 12. 2026, lokalni backend). Dolgi odgovori so skrajšani:

```text
→ mcp__gymlog__seznam_clanov {}
← [{ "id": "6b23957674663c02d2a1e018", "ime": "Član Test", "email": "clan@gymlog.si" }]

→ mcp__gymlog__seznam_vaj { "misicnaSkupina": "noge" }
← [{ "id": "…e00a", "naziv": "Izpadni korak" }, { "id": "…e00b", "naziv": "Potisk nog" },
   { "id": "6b23957574663c02d2a1e009", "naziv": "Počep" }, { "naziv": "Romunski mrtvi dvig" }, …]

→ mcp__gymlog__seznam_vaj { "misicnaSkupina": "hrbet" }
← [{ "id": "6b23957574663c02d2a1e005", "naziv": "Mrtvi dvig" }, { "naziv": "Veslanje s ploščo" }, …]

→ mcp__gymlog__ustvari_nacrt {
    "naziv": "Začetni program – noge in hrbet",
    "dnevi": [{ "naziv": "Dan A", "postavke": [
      { "vajaId": "6b23957574663c02d2a1e009", "serije": 4, "ponovitve": 8 },
      { "vajaId": "6b23957574663c02d2a1e005", "serije": 3, "ponovitve": 5 } ] }] }
← { "sporocilo": "Načrt je shranjen kot osnutek", "nacrt": { "id": "6b2396f4e202437b87d6ab73", "stanje": "osnutek", … } }

→ mcp__gymlog__dodeli_nacrt { "nacrtId": "6b2396f4e202437b87d6ab73", "clanId": "6b23957674663c02d2a1e018" }
← { "sporocilo": "Načrt je dodeljen", "nacrt": { "id": "6b2396f4e202437b87d6ab73", "stanje": "dodeljen", … } }
```

Končni odgovor agenta:

> Načrt »Začetni program – noge in hrbet« sem sestavil in ga dodelil članu Član Test (clan@gymlog.si).
>
> - **ID načrta:** `6b2396f4e202437b87d6ab73`
> - **Stanje:** `dodeljen`. Ko ga član sprejme, preide v `aktiven`.
> - **Dan A:**
>   - počep: 4 serije po 8 ponovitev
>   - mrtvi dvig: 3 serije po 5 ponovitev
>
> Za mrtvi dvig sem izbral vajo »Mrtvi dvig« iz skupine hrbet, ne »Romunskega mrtvega dviga«, ki je v skupini noge.

Agent je uporabil 5 klicev orodij (3 za branje, 2 za pisanje). Prijavljen član je nato v aplikaciji videl načrt v stanju »Dodeljen« z vajama Počep 4×8 in Mrtvi dvig 3×5.

## Struktura

```
src/index.ts        vstopna točka: preveri okolje (zod), zažene stdio transport
src/streznik.ts     registracija orodij in virov (McpServer.registerTool / registerResource)
src/gymlog-api.ts   odjemalec REST API: prijava, piškotek seje, ponovna prijava ob 401, ApiNapaka
src/viri.ts         besedilo vira gymlog://podatkovni-model
test/               Vitest z InMemoryTransport in lažnim fetch
```
