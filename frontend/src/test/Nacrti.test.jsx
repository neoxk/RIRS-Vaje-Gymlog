import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../useAuth.js'
import Nacrti from '../pages/Nacrti.jsx'
import { odgovor } from './setup.js'

const DNEVI = [{ naziv: 'Dan A', postavke: [{ vajaId: { naziv: 'Počep' }, serije: 3, ponovitve: 10 }] }]

const NACRTI = [
  { _id: 'a1', naziv: 'Moč', stanje: 'aktiven', dnevi: DNEVI },
  { _id: 'o1', naziv: 'Osnutek', stanje: 'osnutek', dnevi: DNEVI },
  { _id: 'd1', naziv: 'Dodeljen', stanje: 'dodeljen', dnevi: DNEVI },
  { _id: 'z1', naziv: 'Lanski', stanje: 'zakljucen', dnevi: DNEVI },
]

function izrisi(user, nacrti = NACRTI, zakljuci = odgovor(200, { ...NACRTI[0], stanje: 'zakljucen' })) {
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    if (url === '/api/nacrti') return odgovor(200, nacrti)
    if (url === '/api/clani') return odgovor(200, [])
    return zakljuci
  })
  render(
    <AuthContext.Provider value={{ user, nalaganje: false }}>
      <MemoryRouter>
        <Nacrti />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return fetch
}

// kartica načrta je najbližji element z razredom "nacrt" okoli naslova
function kartica(naziv) {
  return screen.getByRole('heading', { name: naziv }).closest('.nacrt')
}

describe('Nacrti – zaključek načrta (US-12)', () => {
  it('trener vidi Zaključi samo pri aktivnem načrtu', async () => {
    izrisi({ ime: 'Tine', vloga: 'trener' })
    await screen.findByRole('heading', { name: 'Moč' })

    expect(screen.getAllByRole('button', { name: 'Zaključi' })).toHaveLength(1)
    expect(within(kartica('Moč')).getByRole('button', { name: 'Zaključi' })).toBeInTheDocument()
    expect(within(kartica('Lanski')).getByText('Zaključen')).toBeInTheDocument()
  })

  it('po potrditvi je načrt zaključen in gumb izgine', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fetch = izrisi({ ime: 'Tine', vloga: 'trener' })
    await screen.findByRole('heading', { name: 'Moč' })

    await userEvent.click(screen.getByRole('button', { name: 'Zaključi' }))

    expect(fetch).toHaveBeenLastCalledWith('/api/nacrti/a1/zakljuci', { method: 'POST' })
    expect(await screen.findByText('Načrt »Moč« je zaključen.')).toBeInTheDocument()
    expect(within(kartica('Moč')).getByText('Zaključen')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Zaključi' })).not.toBeInTheDocument()
  })

  it('brez potrditve se ne zgodi nič', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const fetch = izrisi({ ime: 'Tine', vloga: 'trener' })
    await screen.findByRole('heading', { name: 'Moč' })

    await userEvent.click(screen.getByRole('button', { name: 'Zaključi' }))

    expect(fetch).not.toHaveBeenCalledWith('/api/nacrti/a1/zakljuci', expect.anything())
    expect(within(kartica('Moč')).getByText('Aktiven')).toBeInTheDocument()
  })

  it('napako strežnika pokaže pri načrtu', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    izrisi(
      { ime: 'Tine', vloga: 'trener' },
      NACRTI,
      odgovor(409, { napaka: 'Zaključiti je mogoče samo aktiven načrt' }),
    )
    await screen.findByRole('heading', { name: 'Moč' })

    await userEvent.click(screen.getByRole('button', { name: 'Zaključi' }))

    expect(
      await within(kartica('Moč')).findByText('Zaključiti je mogoče samo aktiven načrt'),
    ).toBeInTheDocument()
    expect(within(kartica('Moč')).getByText('Aktiven')).toBeInTheDocument()
  })

  it('član zaključen načrt vidi z oznako, gumba Zaključi nima', async () => {
    izrisi({ ime: 'Ana', vloga: 'clan' }, [NACRTI[0], NACRTI[3]])
    await screen.findByRole('heading', { name: 'Lanski' })

    expect(within(kartica('Lanski')).getByText('Zaključen')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Zaključi' })).not.toBeInTheDocument()
  })
})
