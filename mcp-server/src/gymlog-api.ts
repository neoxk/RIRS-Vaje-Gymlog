// Odjemalec za REST API backenda GymLog. Prijavi se z računom agenta prek /api/auth/login,
// hrani piškotek seje in ob poteku seje (401) prijavo enkrat ponovi.

export interface Poverilnice {
  email: string
  geslo: string
}

/** Napaka, ki jo vrne API; sporočilo je slovensko besedilo iz polja `napaka` (in `napake`). */
export class ApiNapaka extends Error {
  constructor(
    public readonly status: number,
    sporocilo: string,
    public readonly napake: string[] = [],
  ) {
    super(napake.length > 0 ? `${sporocilo}: ${napake.join('; ')}` : sporocilo)
  }
}

type Metoda = 'GET' | 'POST'

export class GymlogApi {
  private piskotek: string | null = null

  constructor(
    private readonly osnovniUrl: string,
    private readonly poverilnice: Poverilnice,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  get<T>(pot: string): Promise<T> {
    return this.zahteva<T>('GET', pot)
  }

  post<T>(pot: string, telo?: unknown): Promise<T> {
    return this.zahteva<T>('POST', pot, telo)
  }

  private async prijava(): Promise<void> {
    const res = await this.fetchFn(this.url('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(this.poverilnice),
    })
    if (!res.ok) {
      const telo = await preberiJson(res)
      throw new ApiNapaka(res.status, `Prijava agenta ni uspela: ${telo?.napaka ?? res.status}`)
    }
    const piskotek = res.headers.getSetCookie().find((c) => c.startsWith('connect.sid='))
    if (!piskotek) throw new ApiNapaka(res.status, 'Prijava agenta ni vrnila piškotka seje')
    this.piskotek = piskotek.split(';')[0]
  }

  private async zahteva<T>(metoda: Metoda, pot: string, telo?: unknown, ponovno = true): Promise<T> {
    if (!this.piskotek) await this.prijava()

    const res = await this.fetchFn(this.url(pot), {
      method: metoda,
      headers: {
        Cookie: this.piskotek ?? '',
        ...(telo === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: telo === undefined ? undefined : JSON.stringify(telo),
    })

    // seja je potekla ali je bil strežnik ponovno zagnan: prijava in en ponovni poskus
    if (res.status === 401 && ponovno) {
      this.piskotek = null
      return this.zahteva<T>(metoda, pot, telo, false)
    }

    const podatki = await preberiJson(res)
    if (!res.ok) {
      throw new ApiNapaka(res.status, podatki?.napaka ?? `Napaka ${res.status}`, podatki?.napake ?? [])
    }
    return podatki as T
  }

  private url(pot: string): string {
    return new URL(pot, this.osnovniUrl).toString()
  }
}

async function preberiJson(res: Response): Promise<{ napaka?: string; napake?: string[] } | null> {
  try {
    return await res.json()
  } catch {
    return null
  }
}
