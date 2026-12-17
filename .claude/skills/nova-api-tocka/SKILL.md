---
name: nova-api-tocka
description: Dodajanje ali spreminjanje REST končne točke v backendu GymLog (Express + Mongoose) skupaj s testi. Uporabi, ko naloga zahteva novo pot /api/..., novo poizvedbo za frontend ali spremembo pravic/validacije obstoječe poti.
---

# Nova API končna točka

## 1. Pred začetkom

- Poišči uporabniško zgodbo v `docs/05-uporabniške zgodbe.md` in izpiši sprejemne kriterije, ki jih točka pokriva.
- Preveri `docs/03-podatkovni-model.md` in model v `backend/src/models/`. Če rabiš novo polje v modelu, **se ustavi in vprašaj uporabnika** (AGENTS.md).
- Odloči, v katero datoteko spada: obstoječi vir → `backend/src/routes/<vir>.js`; nov vir → nova datoteka in registracija v `backend/src/app.js`:
  ```js
  const napredekRoutes = require('./routes/napredek');
  app.use('/api/napredek', napredekRoutes);
  ```
- Statične poti (`/napredek`) morajo biti v routerju **pred** dinamičnimi (`/:id`).

## 2. Oblika poti

```js
// Kratek opis: kdo sme in kaj vrne. /api/<vir>?param=... vrne { ... }.
router.get('/:id', requireRole('clan'), async (req, res) => {
  if (!OBJECT_ID.test(req.params.id)) {
    return res.status(404).json({ napaka: 'Vaja ne obstaja' });
  }

  try {
    const vir = await Model.findById(req.params.id);
    if (!vir) {
      return res.status(404).json({ napaka: 'Vaja ne obstaja' });
    }
    // lastništvo: vedno primerjaj z req.user._id (ADR-0008)
    if (!vir.clanId.equals(req.user._id)) {
      return res.status(403).json({ napaka: 'Nimate pravic za to dejanje' });
    }
    return res.json(vir);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ napaka: 'Napaka strežnika' });
  }
});
```

Pravila:
- Avtentikacija: `requireAuth` (vsi prijavljeni) ali `requireRole('clan', ...)` iz `../middleware/auth`. `req.user` je naložen uporabnik.
- `const OBJECT_ID = /^[a-f\d]{24}$/i;` za ID-je v poti/telesu; neveljaven ID → 404.
- Validacija vnosa: zberi **vse** napake v `napake` in vrni `400 { napaka: 'Neveljavni podatki', napake }`. Sporočila po vzoru `Vaja 1, serija 2: ...`.
- Neveljavno stanje (npr. načrt ni aktiven) → `409`.
- Poizvedbe vedno filtriraj po lastniku (`clanId: req.user._id` ali `trenerId`), ne zaupaj ID-jem iz zahteve.
- Za izračune čez več dokumentov raje uporabi agregacijo (`Model.aggregate([...])`) kot nalaganje vseh dokumentov v JS. ObjectId v `$match` pretvori z `new mongoose.Types.ObjectId(id)`.
- Odgovor je JSON s slovenskimi imeni polj (`treningi`, `skupaj`, `rekord`).

## 3. Testi (obvezni)

Datoteka `backend/tests/<vir>.test.js`. Baza se pred vsakim testom izprazni (`tests/setup.js`).

```js
const request = require('supertest');
const { createApp, prijavljen, ustvariVaje } = require('./pomocniki');

describe('US-10 napredek po vaji', () => {
  it('neprijavljen uporabnik dobi 401', async () => {
    await request(createApp()).get('/api/...').expect(401);
  });

  it('trener nima dostopa (403)', async () => {
    const { agent } = await prijavljen('trener');
    await agent.get('/api/...').expect(403);
  });
});
```

Pokrij vsaj: 401, napačna vloga 403, tuji podatki (drug član) niso vidni ali dajo 403, neveljaven/neobstoječ ID 404, validacija 400, glavni uspešni scenarij z natančnim `toEqual` na telesu odgovora, robni primeri iz sprejemnih kriterijev (prazno, enake vrednosti, vrstni red).

Podatke ustvarjaj prek API-ja (`agent.post('/api/treningi')`), če obstaja, sicer neposredno z modelom (`Nacrt.create(...)`).

Pri `toEqual` na odgovoru preveri, katera polja pot napolni s `populate` – npr. `GET /api/treningi/:id` vrne `nacrtId` kot `{ _id, naziv }`, ne kot niz.

## 4. Preverjanje

```
cd backend && npm run lint && npm test
```

Oboje mora uspeti. Na koncu v odgovoru navedi: pot, metodo, vloge, obliko odgovora in seznam testov.
