---
name: nova-stran
description: Dodajanje nove strani ali komponente v React frontend GymLog (pot, meni po vlogah, ProtectedRoute, fetch na /api) skupaj s testom Testing Library. Uporabi, ko je treba nadomestiti stran »Ta stran še ni na voljo« ali dodati nov pogled za člana, trenerja ali skrbnika.
---

# Nova stran v frontendu

## 1. Pred začetkom

- Preberi sprejemne kriterije zgodbe v `docs/05-uporabniške zgodbe.md`. Besedila za prazna stanja in napake (npr. »Ni podatkov za to vajo«) prepiši **dobesedno**.
- Preveri, katera API pot vrača podatke (`backend/src/routes/`). Če je ni, najprej uporabi skill `nova-api-tocka`.
- Wireframe je v `docs/06-wireframes.md` in `docs/images/`.

## 2. Komponenta `frontend/src/pages/<ImeStrani>.jsx`

Vzorec (glej `KnjiznicaVaj.jsx`, `Zgodovina.jsx`):

```jsx
import { useEffect, useState } from 'react'

export default function ImeStrani() {
  const [podatki, setPodatki] = useState([])
  const [nalaganje, setNalaganje] = useState(true)
  const [napaka, setNapaka] = useState('')

  useEffect(() => {
    fetch('/api/...')
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.napaka || 'Napaka pri nalaganju')
        setPodatki(data)
      })
      .catch((err) => setNapaka(err.message))
      .finally(() => setNalaganje(false))
  }, [])

  return (
    <div className="siroka">
      <h1 className="naslov-strani">Naslov</h1>
      {napaka && <p className="napaka">{napaka}</p>}
      {nalaganje && <p className="podnozje">Nalaganje...</p>}
      ...
    </div>
  )
}
```

Pravila:
- Brez podpičij, enojni narekovaji, funkcijske komponente, brez novih knjižnic (ni axios, ni knjižnic za grafe ali UI).
- `setState` ne kliči sinhrono v telesu `useEffect` (ESLint `react-hooks/set-state-in-effect`). Ponastavitev stanja ob spremembi filtra naredi v obravnavi dogodka (vzorec `izberiSkupino` v `KnjiznicaVaj.jsx`).
- Uporabi obstoječe CSS razrede iz `src/index.css`: `siroka`, `naslov-strani`, `filtri`/`filter`, `tabela`, `vrstica glava`, `vrstica klik`, `ime`, `oznaka`, `opis`, `podnozje`, `napaka`, `uspeh`, `rekord`, `izbira`, `polje`. Nov razred dodaj na konec `index.css` samo, če obstoječi ne zadošča.
- Datume prikazuj z `new Date(d).toLocaleDateString('sl-SI')`.

## 3. Registracija v `frontend/src/App.jsx`

- Uvozi stran in dodaj `<Route>`, ovit v `<ProtectedRoute vloge={[...]}>` z vlogami, ki jih navaja zgodba.
- Če je pot v seznamu `STRANI` (placeholderji), jo **odstrani** iz `STRANI`.
- Če je ni v meniju, dodaj `[pot, 'Ime']` v `MENIJI[vloga]`.
- Pravice so vseeno preverjene na backendu; frontend samo skrije stran.

## 4. Test `frontend/src/test/<ImeStrani>.test.jsx`

```jsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ImeStrani from '../pages/ImeStrani.jsx'
import { odgovor } from './setup.js'

describe('ImeStrani', () => {
  it('prikaže podatke', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) =>
      url.startsWith('/api/vaje') ? odgovor(200, VAJE) : odgovor(200, PODATKI),
    )
    render(<ImeStrani />)
    expect(await screen.findByText('...')).toBeInTheDocument()
  })
})
```

Pokrij: uspešen prikaz, prazno stanje (dobesedno besedilo iz kriterijev), napako strežnika (`odgovor(500, { napaka: '...' })`), interakcijo (klik/izbira) in pravi URL klica (`expect(fetch).toHaveBeenLastCalledWith(...)`). Če komponenta uporablja `Link`/`useNavigate`, jo ovij v `<MemoryRouter>`.

## 5. Preverjanje

```
cd frontend && npm run lint && npm test && npm run build
```

Nato stran preveri še v pravi aplikaciji prek MCP `playwright`:

1. Zaženi backend z lokalno bazo (glej AGENTS.md, ne uporabljaj `backend/.env`) in frontend (`npm run dev`).
2. Testne podatke ustvari prek API-ja (npr. `POST /api/treningi` s piškotkom prijave), ne neposredno v bazi.
3. `browser_navigate` na `http://localhost:5173/prijava`, prijava `clan@gymlog.si` / `Geslo123!` (oz. trener/admin).
4. Elemente nasloviš s parametrom **`target`** (ref iz snapshota, npr. `e16`), ne `ref`. Snapshot je v `@playwright/mcp@0.0.86` shranjen v datoteko `page-*.yml` v izhodni mapi, odgovor vsebuje samo povezavo.
5. Preveri sprejemne kriterije (`browser_wait_for` z besedilom), naredi `browser_take_screenshot` in preglej `browser_console_messages` z `level: 'error'`. Dve napaki 401 na `/api/auth/me` **pred** prijavo sta pričakovani.
   Potrditveno okno (`window.confirm`) po kliku sprejmeš z `browser_handle_dialog` in `accept: true`.
6. Na koncu ustavi oba strežnika.
