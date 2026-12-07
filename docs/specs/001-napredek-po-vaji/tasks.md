# 001 – Napredek po vaji – naloge

Vrstni red: backend → testi backenda → frontend → testi frontenda → dokumentacija. Po vsaki nalogi lint + testi spremenjenega dela.

- [x] **T1** ADR-0011 »Napredek po vaji se izračuna ob branju« – datoteke: `docs/adr/0011-*.md` – skill: `pisanje-adr` – preverjanje: pregled besedila, številka iz `naslednji-adr.sh`
- [x] **T2** API `GET /api/napredek/:vajaId` z agregacijo po dnevih in rekordom – datoteke: `backend/src/routes/napredek.js`, `backend/src/app.js` – SK: 2, 3, 4, 5, 6 – skill: `nova-api-tocka` – preverjanje: `cd backend && npm run lint`
- [x] **T3** Testi API – datoteke: `backend/tests/napredek.test.js` – SK: 2, 3, 4, 5, 6 – skill: `nova-api-tocka` – preverjanje: `cd backend && npm test`
- [x] **T4** Stran Napredek (izbira vaje, rekord, tabela s stolpci, prazno stanje, napaka) in pot v `App.jsx` namesto placeholderja – datoteke: `frontend/src/pages/Napredek.jsx`, `frontend/src/App.jsx`, `frontend/src/index.css` – SK: 1, 3, 4 – skill: `nova-stran` – preverjanje: `cd frontend && npm run lint && npm run build`
- [x] **T5** Testi strani – datoteke: `frontend/src/test/Napredek.test.jsx` – SK: 1, 2, 3, 4 – skill: `nova-stran` – preverjanje: `cd frontend && npm test`
- [x] **T6** Ročno preverjanje v brskalniku (seed, trening, stran Napredek) – MCP `playwright` ali brskalnik – SK: 1–4
- [x] **T7** Dokumentacija: README (stanje projekta, število testov), `docs/07-pregled-projekta.md` ne spreminjamo (posnetek ob prevzemu) – preverjanje: celoten nabor ukazov iz AGENTS.md
