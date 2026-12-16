import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Napredek from '../pages/Napredek.jsx'
import { odgovor } from './setup.js'

const VAJE = [
  { _id: 'p1', naziv: 'Potisk s prsi', misicnaSkupina: 'prsa', oprema: 'drog' },
  { _id: 'n1', naziv: 'Počep', misicnaSkupina: 'noge', oprema: 'drog' },
]

const NAPREDEK = {
  vaja: { _id: 'p1', naziv: 'Potisk s prsi', misicnaSkupina: 'prsa' },
  rekord: { datum: '2026-11-10', teza: 75 },
  tocke: [
    { datum: '2026-11-01', teza: 60 },
    { datum: '2026-11-05', teza: 67.5 },
    { datum: '2026-11-10', teza: 75 },
  ],
}

function api(napredek) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation((url) => (url === '/api/vaje' ? odgovor(200, VAJE) : napredek))
}

describe('Napredek', () => {
  it('prikaže vaje za izbiro, združene po mišični skupini', async () => {
    api(odgovor(200, NAPREDEK))
    render(<Napredek />)

    expect(await screen.findByRole('option', { name: 'Potisk s prsi' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Noge' })).toBeInTheDocument()
  })

  it('ob izbiri vaje naloži napredek in pokaže rekord ter teže po dnevih', async () => {
    const fetch = api(odgovor(200, NAPREDEK))
    render(<Napredek />)
    await screen.findByRole('option', { name: 'Potisk s prsi' })

    await userEvent.selectOptions(screen.getByLabelText('Vaja'), 'p1')

    expect(fetch).toHaveBeenLastCalledWith('/api/napredek/p1')
    expect(await screen.findByText('Osebni rekord: 75 kg (10. 11. 2026)')).toBeInTheDocument()
    const datumi = screen.getAllByText(/^\d+\. \d+\. 2026$/).map((el) => el.textContent)
    expect(datumi).toEqual(['1. 11. 2026', '5. 11. 2026', '10. 11. 2026'])
    expect(screen.getByText('67.5 kg')).toBeInTheDocument()
    expect(screen.getAllByText('REKORD')).toHaveLength(1)
  })

  it('za vajo brez vnosov pokaže »Ni podatkov za to vajo«', async () => {
    api(odgovor(200, { ...NAPREDEK, rekord: null, tocke: [] }))
    render(<Napredek />)
    await screen.findByRole('option', { name: 'Počep' })

    await userEvent.selectOptions(screen.getByLabelText('Vaja'), 'n1')

    expect(await screen.findByText('Ni podatkov za to vajo')).toBeInTheDocument()
    expect(screen.queryByText(/Osebni rekord/)).not.toBeInTheDocument()
  })

  it('prikaže napako strežnika', async () => {
    api(odgovor(500, { napaka: 'Napaka strežnika' }))
    render(<Napredek />)
    await screen.findByRole('option', { name: 'Počep' })

    await userEvent.selectOptions(screen.getByLabelText('Vaja'), 'n1')

    expect(await screen.findByText('Napaka strežnika')).toBeInTheDocument()
  })
})
