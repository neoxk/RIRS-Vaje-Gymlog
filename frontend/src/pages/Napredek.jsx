import { useEffect, useState } from 'react'

const SKUPINE = {
  prsa: 'Prsa',
  hrbet: 'Hrbet',
  noge: 'Noge',
  ramena: 'Ramena',
  roke: 'Roke',
  trebuh: 'Trebuh',
}

// datum 'YYYY-MM-DD' kot lokalni dan, da se ne zamakne zaradi časovnega pasu
function prikaziDatum(datum) {
  const [leto, mesec, dan] = datum.split('-').map(Number)
  return new Date(leto, mesec - 1, dan).toLocaleDateString('sl-SI')
}

export default function Napredek() {
  const [vaje, setVaje] = useState([])
  const [vajaId, setVajaId] = useState('')
  const [napredek, setNapredek] = useState(null)
  const [nalaganje, setNalaganje] = useState(false)
  const [napaka, setNapaka] = useState('')

  useEffect(() => {
    fetch('/api/vaje')
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.napaka || 'Vaj ni mogoče naložiti')
        setVaje(data)
      })
      .catch((err) => setNapaka(err.message))
  }, [])

  useEffect(() => {
    if (!vajaId) return
    fetch(`/api/napredek/${vajaId}`)
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.napaka || 'Napaka pri nalaganju napredka')
        setNapredek(data)
      })
      .catch((err) => setNapaka(err.message))
      .finally(() => setNalaganje(false))
  }, [vajaId])

  // ob menjavi vaje ponastavimo prikaz, nalaganje pa sproži effect
  function izberiVajo(nova) {
    setNapaka('')
    setNapredek(null)
    setNalaganje(Boolean(nova))
    setVajaId(nova)
  }

  // vaje so iz API-ja že urejene po skupini in nazivu
  const poSkupinah = Object.keys(SKUPINE)
    .map((skupina) => [skupina, vaje.filter((v) => v.misicnaSkupina === skupina)])
    .filter(([, seznam]) => seznam.length > 0)

  return (
    <div className="siroka">
      <h1 className="naslov-strani">Napredek po vaji</h1>

      <div className="polje">
        <label htmlFor="vaja">Vaja</label>
        <select
          id="vaja"
          className="izbira"
          value={vajaId}
          onChange={(e) => izberiVajo(e.target.value)}
        >
          <option value="">Izberite vajo</option>
          {poSkupinah.map(([skupina, seznam]) => (
            <optgroup key={skupina} label={SKUPINE[skupina]}>
              {seznam.map((v) => (
                <option key={v._id} value={v._id}>{v.naziv}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {napaka && <p className="napaka">{napaka}</p>}
      {nalaganje && <p className="podnozje">Nalaganje...</p>}

      {napredek && napredek.tocke.length === 0 && (
        <p className="podnozje">Ni podatkov za to vajo</p>
      )}

      {napredek && napredek.rekord && (
        <>
          <p className="rekord-sporocilo">
            Osebni rekord: {napredek.rekord.teza} kg ({prikaziDatum(napredek.rekord.datum)})
          </p>

          <div className="tabela">
            <div className="vrstica glava napredek-vrstica">
              <span>Datum</span>
              <span>Najvišja teža</span>
              <span></span>
            </div>
            {napredek.tocke.map((t) => (
              <div className="vrstica napredek-vrstica" key={t.datum}>
                <span className="ime">{prikaziDatum(t.datum)}</span>
                <span>
                  {t.teza} kg
                  {t.datum === napredek.rekord.datum && <span className="rekord">REKORD</span>}
                </span>
                <span>
                  <span
                    className="stolpec"
                    style={{ width: `${(t.teza / napredek.rekord.teza) * 100}%` }}
                  />
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
