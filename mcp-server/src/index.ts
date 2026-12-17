#!/usr/bin/env node
// Vstopna točka: prebere poverilnice iz okolja in zažene MCP strežnik prek stdio.
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { GymlogApi } from './gymlog-api.js'
import { ustvariStreznik } from './streznik.js'

const okolje = z
  .object({
    GYMLOG_API_URL: z.url('GYMLOG_API_URL mora biti URL').default('http://localhost:3000'),
    GYMLOG_EMAIL: z.email('Manjka GYMLOG_EMAIL (e-pošta računa agenta)'),
    GYMLOG_GESLO: z.string().min(1, 'Manjka GYMLOG_GESLO (geslo računa agenta)'),
  })
  .safeParse(process.env)

if (!okolje.success) {
  // stdout je rezerviran za protokol MCP, zato napake samo na stderr
  console.error(`gymlog-mcp: neveljavne okoljske spremenljivke\n${z.prettifyError(okolje.error)}`)
  process.exit(1)
}

const { GYMLOG_API_URL, GYMLOG_EMAIL, GYMLOG_GESLO } = okolje.data
const api = new GymlogApi(GYMLOG_API_URL, { email: GYMLOG_EMAIL, geslo: GYMLOG_GESLO })

await ustvariStreznik(api).connect(new StdioServerTransport())
console.error(`gymlog-mcp: povezan z ${GYMLOG_API_URL} kot ${GYMLOG_EMAIL}`)
