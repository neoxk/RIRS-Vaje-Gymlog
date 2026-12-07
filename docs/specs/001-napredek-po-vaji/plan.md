# 001 – Napredek po vaji – tehnični načrt

## Povzetek
Nova API točka `GET /api/napredek/:vajaId` z MongoDB agregacijo vrne najvišjo težo po dnevih in osebni rekord za prijavljenega člana. Nova stran `Napredek.jsx` nadomesti placeholder na `/napredek`. Model se ne spreminja.

## Backend
- Nova datoteka `backend/src/routes/napredek.js`, registrirana v `app.js` pod `/api/napredek`.
- Pot: `GET /api/napredek/:vajaId`, `requireRole('clan')`.
- Odgovor `200`:
  ```json
  {
    "vaja": { "_id": "...", "naziv": "Počep", "misicnaSkupina": "noge" },
    "rekord": { "teza": 100, "datum": "2026-11-05" },
    "tocke": [
      { "datum": "2026-11-01", "teza": 80 },
      { "datum": "2026-11-05", "teza": 100 }
    ]
  }
  ```
  Če ni podatkov: `rekord: null`, `tocke: []` (ne 404, ker vaja obstaja – SK-4 je prazno stanje).
- Napake: neveljaven ObjectId ali neobstoječa vaja → `404 { napaka: 'Vaja ne obstaja' }`; 401/403 iz `requireRole`; `500` ob izjemi.
- Poizvedba (agregacija na zbirki `treningi`):
  1. `$match { clanId: req.user._id, 'zapisi.vajaId': vajaId }` (indeks ni potreben pri tej količini podatkov),
  2. `$unwind '$zapisi'`, `$match { 'zapisi.vajaId': vajaId }`,
  3. `$unwind '$zapisi.serije'`,
  4. `$group { _id: { $dateToString: { format: '%Y-%m-%d', date: '$datum' } }, teza: { $max: '$zapisi.serije.teza' } }`,
  5. `$sort { _id: 1 }`.
  Rekord = točka z največjo težo; pri enakih težah najzgodnejši datum (prvi dosežek).
- Spremembe modela: ni.

## Frontend
- Nova stran `frontend/src/pages/Napredek.jsx`:
  - ob nalaganju `GET /api/vaje`, izbirni seznam (`select.izbira`) z možnostjo »Izberite vajo«, vaje združene po mišični skupini (`optgroup`),
  - ob izbiri `GET /api/napredek/:vajaId`,
  - nad seznamom kartica »Osebni rekord: 100 kg (5. 11. 2026)«,
  - tabela `Datum | Najvišja teža` od najstarejšega do najnovejšega, z vodoravnim stolpcem, katerega širina je sorazmerna z rekordom (čisti CSS),
  - prazno stanje »Ni podatkov za to vajo«, napaka v `p.napaka`.
- `App.jsx`: odstrani `/napredek` iz `STRANI`, dodaj `<Route path="/napredek">` z `ProtectedRoute vloge={['clan']}`. Meni že vsebuje »Napredek«.
- CSS: nova razreda `.napredek-vrstica` (3 stolpci) in `.stolpec` na koncu `index.css`.

## Testi
| SK | Test |
|---|---|
| SK-1 | `frontend/src/test/Napredek.test.jsx` – »prikaže vaje za izbiro in ob izbiri naloži napredek« |
| SK-2 | `backend/tests/napredek.test.js` – »vrne najvišjo težo po dnevih od najstarejšega do najnovejšega« (dva treninga isti dan, vaja dvakrat v enem treningu, vnosi v nekronološkem vrstnem redu) |
| SK-3 | backend – isti test preveri `rekord`; »pri enaki teži je rekord prvi dosežek«; frontend – prikaz rekorda |
| SK-4 | backend – »vaja brez treningov vrne prazen seznam in rekord null«; frontend – »Ni podatkov za to vajo« |
| SK-5 | backend – »treningi drugih članov se ne upoštevajo« |
| SK-6 | backend – »neprijavljen 401, trener in skrbnik 403«, »neobstoječa ali neveljavna vaja 404« |

## Arhitekturne odločitve
- ADR-0011 »Napredek po vaji se izračuna ob branju« (skill `pisanje-adr`): v nasprotju z rekordi (ADR-0006) se napredek ne shranjuje, ampak izračuna z agregacijo ob vsaki zahtevi. Razlog: izpeljanih podatkov ni treba vzdrževati in napredek je pravilen tudi pri naknadno vnesenih starejših treningih.

## Tveganja
- `$dateToString` uporablja UTC. Ker backend datum shrani kot 12:00 UTC, je dan pravilen v vseh časovnih pasovih Evrope.
- Agregacija brez indeksa preišče vse treninge člana; pri MVP količinah zanemarljivo. Če bi raslo, indeks `{ clanId: 1, 'zapisi.vajaId': 1 }` (sprememba modela → potrditev).

## Pregled načrta
- 2026-12-07: uporabnik je načrt pregledal in ga potrdil brez sprememb (obe odprti odločitvi – rekord čez vse treninge in ločena pot `/api/napredek` – ostaneta, kot sta predlagani).

## Odstopanja
- Brez odstopanj v funkcionalnosti. Rekord je dodatno označen z oznako REKORD v vrstici dneva, ko je bil dosežen.
- Ročno preverjanje (T6) je bilo izvedeno prek MCP `playwright` na lokalni bazi `gymlog-agent` s 7 treningi; posnetek zaslona je v [`napredek.png`](napredek.png).
