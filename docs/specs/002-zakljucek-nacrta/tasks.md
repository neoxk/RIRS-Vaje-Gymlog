# 002 – Zaključek načrta – naloge

- [x] **T1** API `POST /api/nacrti/:id/zakljuci` (pogojna posodobitev `aktiven → zakljucen`) – datoteke: `backend/src/routes/nacrti.js` – SK: 2, 3 – skill: `nova-api-tocka` – preverjanje: `cd backend && npm run lint`
- [x] **T2** Testi API in povezanih pravil – datoteke: `backend/tests/nacrti.test.js` – SK: 2, 3, 4, 5, 6 – skill: `nova-api-tocka` – preverjanje: `cd backend && npm test`
- [x] **T3** Gumb »Zaključi« s potrditvijo na strani načrtov – datoteke: `frontend/src/pages/Nacrti.jsx` – SK: 1, 5 – skill: `nova-stran` – preverjanje: `cd frontend && npm run lint && npm run build`
- [x] **T4** Testi strani načrtov – datoteke: `frontend/src/test/Nacrti.test.jsx` – SK: 1, 5 – skill: `nova-stran` – preverjanje: `cd frontend && npm test`
- [x] **T5** Ročno preverjanje v brskalniku (Playwright MCP): trener zaključi aktiven načrt, član ga vidi kot »Zaključen« in ga ne more izbrati pri novem treningu – SK: 1, 5
- [x] **T6** Dokumentacija: README (stanje projekta, število testov) – preverjanje: celoten nabor ukazov iz AGENTS.md

## Rezultat ročnega preverjanja (T5, Playwright MCP `@playwright/mcp@0.0.86`, 2026-12-17)

Lokalna baza po `npm run seed`; aktiven načrt »Jesenski program moči« ustvarjen prek API-ja (trener sestavi in dodeli, član sprejme).

| Korak | Pričakovano | Rezultat |
|---|---|---|
| Trener odpre »Moji načrti« | pri aktivnem načrtu oznaka »Aktiven« in gumb »Zaključi« (SK-1) | ✔ |
| Klik »Zaključi« → potrditveno okno → potrdi | sporočilo »Načrt »Jesenski program moči« je zaključen.«, oznaka »Zaključen«, gumba ni več (SK-1) | ✔ ([posnetek](zakljucek.png)) |
| Član odpre »Načrti« | načrt z oznako »Zaključen« (SK-5) | ✔ |
| Član odpre »Nov trening« | izbira načrta ponuja samo »Brez načrta« (SK-5) | ✔ |
| Konzola brskalnika | brez napak | ✔ |
