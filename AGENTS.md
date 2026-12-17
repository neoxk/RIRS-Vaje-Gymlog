# AGENTS.md – GymLog

Spletna aplikacija za spremljanje treningov: trener sestavi in dodeli načrt, član ga sprejme, vnaša treninge, aplikacija zazna osebne rekorde. Vloge: `clan`, `trener`, `admin`. Vsa koda, sporočila, dokumentacija in commiti so v **slovenščini**.

## Ukazi

Rabiš Node 22 in MongoDB na `127.0.0.1:27017`. Če MongoDB ne teče, jo zaženi v Dockerju:

```
docker start gymlog-mongo 2>/dev/null || docker run -d --name gymlog-mongo -p 127.0.0.1:27017:27017 mongo:7
```

| Kaj | Backend (`cd backend`) | Frontend (`cd frontend`) |
|---|---|---|
| Namestitev | `npm ci` | `npm ci` |
| Zagon | `cp .env.example .env && npm run seed && npm run dev` (port 3000) | `npm run dev` (port 5173, `/api` gre prek proxyja na 3000; drug port z `API_URL=http://localhost:3011 npm run dev`) |
| Lint | `npm run lint` | `npm run lint` |
| Testi | `npm test` (testna baza `gymlog-test`, ali `MONGODB_TEST_URI`) | `npm test` |
| Pokritost | `npm run test:coverage` | `npm run test:coverage` |
| Gradnja | – | `npm run build` |

MCP strežnik (`cd mcp-server`, TypeScript): `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` (brez baze), `npm run build` (→ `dist/index.js`, ki ga zažene `.mcp.json`).

**`backend/.env` ne beri in ne zanašaj se nanj** – lahko kaže na oddaljeno bazo, `npm run seed` pa podatke izbriše. Za lokalni zagon podaj spremenljivke v ukazu (dotenv obstoječih ne prepiše):
`MONGODB_URI=mongodb://127.0.0.1:27017/gymlog SESSION_SECRET=lokalno npm run seed` (enako za `node src/server.js`).

Testni uporabniki po `npm run seed`: `clan@gymlog.si`, `trener@gymlog.si`, `admin@gymlog.si`, geslo `Geslo123!`.

## Struktura

```
backend/src/app.js          Express aplikacija, seja, registracija poti /api/*
backend/src/routes/*.js     REST poti (auth, vaje, nacrti, clani, treningi)
backend/src/models/*.js     Mongoose modeli (User, Vaja, Nacrt, Trening)
backend/src/middleware/auth.js  requireAuth, requireRole(...vloge)
backend/src/rekordi.js      zaznavanje osebnih rekordov (US-08)
backend/tests/              Vitest + supertest, pomocniki.js (prijavljen, ustvariVaje)
frontend/src/App.jsx        meni po vlogah, poti, ProtectedRoute, Placeholder strani
frontend/src/pages/         strani (KnjiznicaVaj, Nacrti, NovTrening, Zgodovina ...)
frontend/src/test/          Vitest + Testing Library, setup.js (odgovor() za mock fetch)
docs/                       zasnova, obseg, podatkovni model, arhitektura, zgodbe, ADR
docs/specs/NNN-ime/         specifikacije funkcionalnosti (spec.md, plan.md, tasks.md)
mcp-server/src/streznik.ts  MCP orodja in viri nad REST API (agent kot trener)
mcp-server/src/gymlog-api.ts  prijava agenta, piškotek seje, napake API
mcp-server/test/            Vitest z InMemoryTransport in lažnim backendom
deploy/, .github/workflows/ namestitev na Railway in CI/CD cevovod
```

## Dokumentacija – kdaj kaj prebrati

- `docs/05-uporabniške zgodbe.md` – **pred vsako novo funkcionalnostjo**. Sprejemni kriteriji (US-01 … US-15) so merilo, ali je delo končano.
- `docs/02-funkcionalnosti-in-obseg.md` – pravice vlog in življenjski cikel načrta (`osnutek → dodeljen → aktiven → zakljucen`).
- `docs/03-podatkovni-model.md` – preden spreminjaš model ali pišeš poizvedbo.
- `docs/adr/` – preden spremeniš arhitekturo, avtentikacijo, model ali način izračuna. Ne odločaj v nasprotju z ADR brez novega ADR-ja.
- `docs/07-pregled-projekta.md` – znane omejitve projekta.
- `docs/specs/` – če delaš na funkcionalnosti, ki ima specifikacijo, delaj po njenem `tasks.md` in sproti odkljukaj naloge.

## Postopek za novo funkcionalnost

1. Specifikacija v `docs/specs/NNN-ime/spec.md` (skill `specifikacija`).
2. Tehnični načrt `plan.md`. **Počakaj, da ga uporabnik pregleda**, preden začneš implementirati.
3. Naloge `tasks.md`, nato implementacija nalogo za nalogo, vsaka s testi.
4. Ponovljivi postopki so v skillih (`.claude/skills/`): `nova-api-tocka`, `nova-stran`, `pisanje-adr`, `specifikacija`, `novo-mcp-orodje`.

## Konvencije

- **Jezik:** imena spremenljivk, funkcij, poti, polj in sporočil so slovenska brez šumnikov v identifikatorjih (`vajaId`, `misicnaSkupina`, `najvisjaTeza`). Besedilo za uporabnika s šumniki.
- **Backend:** CommonJS (`require`), 2 presledka, podpičja, enojni narekovaji. Ena datoteka v `routes/` na vir, `express.Router()`, ki ga registriraš v `app.js` pod `/api/<vir>`.
- **Pravice** vedno na backendu (ADR-0008): `requireAuth` ali `requireRole('clan')`, nato preverjanje lastništva → `403 { napaka: 'Nimate pravic za to dejanje' }`.
- **Napake API:** `400 { napaka: 'Neveljavni podatki', napake: [...] }`, `401 Niste prijavljeni`, `403`, `404 { napaka: '<Vir> ne obstaja' }`, `409` za neveljavno stanje, `500 Napaka strežnika` (v `try/catch` z `console.error`). Neveljaven ObjectId → 404.
- **Frontend:** ES moduli, brez podpičij, enojni narekovaji, funkcijske komponente in hooki, `fetch('/api/...')` brez knjižnic. Stanja `nalaganje`, `napaka`, prazno sporočilo iz sprejemnih kriterijev dobesedno. CSS razredi so v `src/index.css` (`siroka`, `naslov-strani`, `tabela`, `vrstica`, `podnozje`, `napaka`, `gumb` ...); novih knjižnic za UI ne dodajaj.
- **Testi:** backend `backend/tests/<vir>.test.js`, `describe('US-XX opis', ...)`, uporabi `prijavljen(vloga)` in `ustvariVaje()` iz `pomocniki.js`; baza se pred vsakim testom izprazni. Frontend `frontend/src/test/<Stran>.test.jsx`, `vi.spyOn(globalThis, 'fetch')` z `odgovor(status, telo)`. Vsak sprejemni kriterij naj ima vsaj en test.
- **Git:** veja `feat/…`, `fix/…`, `docs/…`, `chore/…`; commiti po Conventional Commits v slovenščini (`feat: stran Napredek po vaji`). V `main` samo prek PR, ki mora imeti zelene preverbe `lint`, `build`, `test`. Pred commitom preveri `git diff --cached --stat`, da commit res vsebuje spremenjene datoteke (neuspešno urejanje sicer odda samo kljukico v `tasks.md`).

## Preden oddaš spremembo

Vedno sam zaženi in počakaj na rezultat:

```
cd backend && npm run lint && npm test
cd frontend && npm run lint && npm test && npm run build
cd mcp-server && npm run lint && npm run typecheck && npm test && npm run build   # če si spreminjal mcp-server ali API, ki ga kliče
```

Ne trdi, da je delo končano, če kateri od ukazov pade. Po urejanju `.js`/`.jsx` datoteke hook samodejno zažene `eslint --fix` na tej datoteki; preostale napake popravi takoj.

## Ne spreminjaj brez izrecne potrditve uporabnika

- `.github/workflows/` – CI/CD cevovod, ki namešča na produkcijo.
- `deploy/` – Dockerfila in Caddyfile za Railway.
- `.env`, `.env.*`, `backend/.env.example` – okoljske nastavitve in skrivnosti.
- `backend/src/models/*.js` – shema baze (v MongoDB ni migracij; sprememba vpliva na obstoječe podatke na produkciji).
- `backend/src/seed.js` – briše in ponovno ustvari podatke.
- `backend/src/middleware/auth.js`, `backend/src/routes/auth.js` – avtentikacija in seje.
- `package.json` odvisnosti (dodajanje/odstranjevanje paketov) in `package-lock.json`.
- `.claude/settings.json`, `.mcp.json`, ta datoteka.
- Obstoječi ADR-ji (sprejete odločitve se ne prepisujejo; napiši novega, ki starega nadomesti).

## Varnostne omejitve (`.claude/settings.json`)

- **Prepovedano branje/urejanje:** `.env`, `.env.*` (razen `.env.example`), `*.pem`, `*.key`, `id_rsa*`, `~/.ssh/**`, `~/.aws/**`.
- **Prepovedani ukazi:** `rm -rf`, `git push --force`/`-f`, `git reset --hard`, `git clean -f`, `sudo`, `railway` (produkcija), `curl … | sh`. Hook `.claude/hooks/varovalka.mjs` jih zavrne tudi v sestavljenih ukazih.
- **Zahtevajo potrditev:** `git push`, `npm install`/`npm uninstall`, `gh pr merge`, urejanje datotek s seznama zgoraj.
- **Dovoljeno brez vprašanja:** lint, testi, build, `git status/diff/log`.

## MCP (`.mcp.json`)

- `github` – GitHub MCP (PR-ji, pregled kode, CI). Token iz okoljske spremenljivke `GITHUB_PERSONAL_ACCESS_TOKEN`, npr. `export GITHUB_PERSONAL_ACCESS_TOKEN=$(gh auth token)`.
- `playwright` – brskalnik za preverjanje frontenda na `http://localhost:5173` (zaženi backend in frontend). Navodila v skillu `nova-stran`.
- `gymlog` – lastni MCP strežnik (`mcp-server/`), prek katerega agent **uporablja** aplikacijo: vaje, člani, sestavljanje, dodelitev in zaključek načrtov. Rabi `npm run build` v `mcp-server/`, tekoč backend in `GYMLOG_EMAIL`/`GYMLOG_GESLO` (račun agenta z vlogo trener, ustvari ga `npm run ustvari-agenta` v backendu) ter neobvezno `GYMLOG_API_URL`. Gesla agenta nikoli ne zapiši v datoteko ali ukaz v repozitoriju. Spremembe orodij: skill `novo-mcp-orodje`.
- Projektne MCP strežnike ob prvem zagonu odobri uporabnik (`/mcp`); agent jih ne odobri sam (npr. z `enabledMcpjsonServers`).
