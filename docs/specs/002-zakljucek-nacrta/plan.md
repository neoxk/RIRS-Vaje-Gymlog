# 002 – Zaključek načrta – tehnični načrt

## Povzetek
Nova API točka `POST /api/nacrti/:id/zakljuci` prestavi aktiven načrt prijavljenega trenerja v stanje `zakljucen`. Na strani `Nacrti.jsx` trener pri aktivnem načrtu dobi gumb »Zaključi« s potrditvijo. Model se ne spreminja – stanje `zakljucen` že obstaja v `Nacrt.stanje`, vnos treninga pa že dovoli samo aktiven načrt.

## Backend
- Datoteka `backend/src/routes/nacrti.js`, za obstoječima `dodeli` in `sprejmi`.
- Pot: `POST /api/nacrti/:id/zakljuci`, `requireRole('trener')`.
- Odgovor `200`: posodobljen načrt (enaka oblika kot pri `dodeli`/`sprejmi`), `stanje: 'zakljucen'`.
- Napake (enak vrstni red preverjanj kot pri `dodeli`):
  - neveljaven ObjectId ali neobstoječ načrt → `404 { napaka: 'Načrt ne obstaja' }`,
  - načrt drugega trenerja → `403 { napaka: 'Nimate pravic za to dejanje' }`,
  - stanje ni `aktiven` → `409 { napaka: 'Zaključiti je mogoče samo aktiven načrt' }`,
  - 401/403 za neprijavljene, člana in skrbnika iz `requireRole`, `500` ob izjemi.
- Sprememba stanja s pogojno posodobitvijo `findOneAndUpdate({ _id, stanje: 'aktiven' }, { stanje: 'zakljucen' })`, da dve hkratni zahtevi ne povzročita dvojnega prehoda; če vrne `null`, odgovor `409`.
- Spremembe modela: **ni**.
- SK-4 (trening na zaključen načrt) in SK-6 (ni ponovne aktivacije) že pokriva obstoječa koda: `POST /api/treningi` zahteva `aktiven` načrt (409), `sprejmi` zahteva `dodeljen` (409). Dodamo samo teste.

## Frontend
- `frontend/src/pages/Nacrti.jsx`: gumb »Zaključi« (`gumb-sek`) v `nacrt-akcije`, ko `jeTrener && n.stanje === 'aktiven'`.
- `onZakljuci(nacrt)`: `window.confirm('Zaključim načrt »…«? Zaključenega načrta ni mogoče znova aktivirati.')`, nato `POST /api/nacrti/:id/zakljuci`; ob uspehu lokalno nastavi `stanje: 'zakljucen'` in sporočilo »Načrt »…« je zaključen.«; ob napaki sporočilo pri načrtu (obstoječi vzorec `napake[n._id]`).
- Oznaka »Zaključen« že obstaja v `STANJA`. Nova stran ali pot v `App.jsx` ni potrebna.

## Testi
| SK | Test |
|---|---|
| SK-1 | `frontend/src/test/Nacrti.test.jsx` – »trener vidi Zaključi samo pri aktivnem načrtu«, »po potrditvi je načrt zaključen in gumb izgine«, »brez potrditve se ne zgodi nič« |
| SK-2 | `backend/tests/nacrti.test.js` – »aktiven → zakljucen«, »osnutka, dodeljenega in zaključenega načrta ni mogoče zaključiti (409)« |
| SK-3 | `backend/tests/nacrti.test.js` – »trener ne more zaključiti načrta drugega trenerja (403)«, »član in skrbnik dobita 403, neprijavljen 401«, »neobstoječ in neveljaven id → 404« |
| SK-4 | `backend/tests/nacrti.test.js` – »treninga ni mogoče vezati na zaključen načrt (409)« |
| SK-5 | `backend/tests/nacrti.test.js` – »zaključen načrt ostane na seznamu trenerja in člana«, »že vnesen trening ostane nespremenjen«; frontend: oznaka »Zaključen« |
| SK-6 | `backend/tests/nacrti.test.js` – »zaključenega načrta ni mogoče sprejeti ali znova zaključiti« |

## Arhitekturne odločitve
- Ni novih. Življenjski cikel `osnutek → dodeljen → aktiven → zakljucen` je opisan v `docs/02-funkcionalnosti-in-obseg.md` in `docs/03-podatkovni-model.md`.

## Tveganja
- `window.confirm` v testih – v Testing Library ga nadomestimo z `vi.spyOn(window, 'confirm')`.
- Nepovratnost: napačen klik zaključi načrt za vedno – zato potrditveno okno.

## Pregled načrta
- 2026-12-17: uporabnik je načrt pregledal in potrdil brez sprememb. Potrdil je tudi, da se v CI doda job za `mcp-server` (ločen PR).

## Odstopanja
- (med implementacijo)
