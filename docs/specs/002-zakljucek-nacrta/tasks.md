# 002 – Zaključek načrta – naloge

- [ ] **T1** API `POST /api/nacrti/:id/zakljuci` (pogojna posodobitev `aktiven → zakljucen`) – datoteke: `backend/src/routes/nacrti.js` – SK: 2, 3 – skill: `nova-api-tocka` – preverjanje: `cd backend && npm run lint`
- [ ] **T2** Testi API in povezanih pravil – datoteke: `backend/tests/nacrti.test.js` – SK: 2, 3, 4, 5, 6 – skill: `nova-api-tocka` – preverjanje: `cd backend && npm test`
- [ ] **T3** Gumb »Zaključi« s potrditvijo na strani načrtov – datoteke: `frontend/src/pages/Nacrti.jsx` – SK: 1, 5 – skill: `nova-stran` – preverjanje: `cd frontend && npm run lint && npm run build`
- [ ] **T4** Testi strani načrtov – datoteke: `frontend/src/test/Nacrti.test.jsx` – SK: 1, 5 – skill: `nova-stran` – preverjanje: `cd frontend && npm test`
- [ ] **T5** Ročno preverjanje v brskalniku (Playwright MCP): trener zaključi aktiven načrt, član ga vidi kot »Zaključen« in ga ne more izbrati pri novem treningu – SK: 1, 5
- [ ] **T6** Dokumentacija: README (stanje projekta, število testov) – preverjanje: celoten nabor ukazov iz AGENTS.md
