import { SLUGS } from './categories'

// Gebruikstellers (A20, 27-12-2026): per dag tellen hoe vaak de server wordt gebruikt, zonder persoonsgegevens.
// Opgeslagen wordt alleen: de datum, de soort verzoek, de tool, de categorie en een soort client uit een vaste lijst hieronder.
// Nooit een IP-adres, een user-agent als tekst, een vrije clientnaam, vraagtekst of een sessie-id.
// Opslag: de bestaande Upstash-database van de klikteller, sleutel mcp:<datum> (Amsterdamse dag), ruim 13 maanden bewaard.
// Zonder de twee omgevingsvariabelen hieronder telt de server niets.
// Remmen: hooguit 800 ms per schrijfactie en elke fout wordt genegeerd, zodat een telling een antwoord nooit vertraagt of
// breekt; de telling loopt pas na het antwoord. Een daglimiet voor alle serverinstanties samen (8.000 schrijfopdrachten,
// bijgehouden in mcp-schrijf:<datum>) en een plafond per instantie beschermen de gratis maandruimte van de klikteller
// (500.000 opdrachten; de klikteller zelf gebruikt er rond 61.000, gemeten 27-12), ook als iemand de server bestookt.
// Een gewone dag telt rond 2.000 berichten en haalt geen van beide grenzen.

const URL_ENV = 'KLIKS_KV_REST_API_URL'
const TOKEN_ENV = 'KLIKS_KV_REST_API_TOKEN'
const BEWAAR_SECONDEN = 400 * 24 * 3600
const MAX_SCHRIJF_PER_DAG = 8000
const CONTROLE_ELKE = 50
const MAX_PER_INSTANTIE_PER_DAG = 4000
const MAX_VELDEN_PER_VERZOEK = 10
const TIJDSLIMIET_MS = 800

const TOOLS = new Set(['list_categories', 'get_price_index', 'get_true_3yr_cost', 'get_cheapest'])
const CATEGORIEEN = new Set<string>(SLUGS)
const PROTOCOLLEN = new Set(['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25', '2026-07-28'])

// Eigen toetsen tellen apart, zodat ze nooit als gebruik meetellen.
const EIGEN = /a3-e2e|release-nameting|eigen-nameting|orai-?(toets|test|e2e)/i

// Volgorde telt: de eerste regel die past, bepaalt de soort. Alleen die soort wordt opgeslagen.
const CLIENTSOORTEN: [RegExp, string][] = [
  [EIGEN, 'eigen-toets'],
  [/glama/i, 'glama'],
  [/claude|anthropic/i, 'claude'],
  [/codex/i, 'codex'],
  [/chatgpt|openai/i, 'chatgpt'],
  [/cursor/i, 'cursor'],
  [/visual studio code|vscode|vs code|copilot/i, 'vscode'],
  [/windsurf|codeium/i, 'windsurf'],
  [/cline|roo-?code|kilo/i, 'cline'],
  [/continue/i, 'continue'],
  [/\bzed\b/i, 'zed'],
  [/goose/i, 'goose'],
  [/gemini/i, 'gemini'],
  [/inspector/i, 'mcp-inspector'],
  [/mcp-remote/i, 'mcp-remote'],
  [/smithery|pulsemcp|metorial|mcp\.so|mcpservers|registry|directory|catalog/i, 'register'],
  [/langchain|langgraph|llama-?index|n8n|zapier|make\.com|dify|flowise|crewai|autogen/i, 'platform'],
  [/bot|crawl|spider|scan|monitor|uptime|health|check|probe/i, 'bot'],
]

const UA_KLASSEN: [RegExp, string][] = [
  [EIGEN, 'eigen-toets'],
  [/glama/i, 'glama'],
  [/claude|anthropic/i, 'claude'],
  [/chatgpt|openai/i, 'openai'],
  [/cursor/i, 'cursor'],
  [/vscode|visual studio code|copilot/i, 'vscode'],
  [/smithery|pulsemcp|metorial|mcp\.so|registry/i, 'register'],
  [/bot|crawl|spider|scan|monitor|uptime|health|check|probe/i, 'bot'],
  [/python|httpx|aiohttp|requests\//i, 'python'],
  [/^node|undici|axios|node-fetch|deno|bun\//i, 'node'],
  [/go-http-client|okhttp|java\/|ruby|reqwest|rust|dotnet|\.net|php|guzzle/i, 'andere-taal'],
  [/curl|wget|httpie|postman|insomnia|powershell/i, 'handmatig'],
  [/mozilla|chrome|safari|firefox|edg\//i, 'browser'],
]

function kies(lijst: [RegExp, string][], tekst: unknown, leeg: string): string {
  if (typeof tekst !== 'string' || !tekst.trim()) return leeg
  const t = tekst.slice(0, 300)
  for (const [patroon, soort] of lijst) if (patroon.test(t)) return soort
  return 'overig'
}

export const clientSoort = (naam: unknown) => kies(CLIENTSOORTEN, naam, 'geen')
export const uaKlasse = (ua: unknown) => kies(UA_KLASSEN, ua, 'geen')

const veldWaarde = (waarde: unknown, toegestaan: Set<string>) =>
  waarde === undefined || waarde === null ? 'geen' : typeof waarde === 'string' && toegestaan.has(waarde) ? waarde : 'overig'

function alsObject(x: unknown): Record<string, unknown> | null {
  return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null
}

// De velden voor een JSON-RPC-bericht of een batch. Alleen initialize, tools/list en tools/call tellen.
export function veldenVoor(bericht: unknown, ua: string | null): string[] {
  const klasse = uaKlasse(ua)
  const lijst = Array.isArray(bericht) ? bericht.slice(0, MAX_VELDEN_PER_VERZOEK) : [bericht]
  const velden: string[] = []
  for (const b of lijst) {
    const o = alsObject(b)
    if (!o) continue
    const params = alsObject(o.params) ?? {}
    if (o.method === 'initialize') {
      const info = alsObject(params.clientInfo) ?? {}
      velden.push(`init|${clientSoort(info.name)}|${veldWaarde(params.protocolVersion, PROTOCOLLEN)}|${klasse}`)
    } else if (o.method === 'tools/call') {
      const args = alsObject(params.arguments) ?? {}
      velden.push(`call|${veldWaarde(params.name, TOOLS)}|${veldWaarde(args.category, CATEGORIEEN)}|${klasse}`)
    } else if (o.method === 'tools/list') {
      velden.push(`lijst|${klasse}`)
    }
  }
  return velden
}

const datumAmsterdam = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date())

// Stand van deze serverinstantie (vluchtig; een nieuwe instantie begint opnieuw).
let dag = ''
let geschreven = 0
let sindsControle = 0
let dagVol = false
let volGemeld = false

async function opdracht(url: string, token: string, args: (string | number)[]): Promise<unknown> {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(TIJDSLIMIET_MS),
    cache: 'no-store',
  })
  if (!r.ok) return null
  const j = (await r.json().catch(() => null)) as { result?: unknown } | null
  return j?.result ?? null
}

async function verhoog(url: string, token: string, veld: string): Promise<number | null> {
  const sleutel = `mcp:${dag}`
  const n = Number(await opdracht(url, token, ['HINCRBY', sleutel, veld, 1]))
  // Een nieuw veld van vandaag zet de bewaartermijn van de dagsleutel: een keer per veld per dag, niet bij elk verzoek.
  if (n === 1) await opdracht(url, token, ['EXPIRE', sleutel, BEWAAR_SECONDEN]).catch(() => null)
  return Number.isFinite(n) ? n : null
}

// Meldt de schrijfopdrachten van deze instantie bij de dagteller van alle instanties samen, en zet dagVol als de daglimiet
// bereikt is. Een keer na de eerste schrijfopdracht van de dag, daarna elke CONTROLE_ELKE opdrachten.
async function controleerDag(url: string, token: string): Promise<void> {
  const sleutel = `mcp-schrijf:${dag}`
  const aantal = sindsControle
  sindsControle = 0
  const totaal = Number(await opdracht(url, token, ['INCRBY', sleutel, aantal]))
  if (totaal === aantal) await opdracht(url, token, ['EXPIRE', sleutel, 3 * 24 * 3600]).catch(() => null)
  if (Number.isFinite(totaal) && totaal >= MAX_SCHRIJF_PER_DAG) dagVol = true
}

// Telt de velden. Loopt na het antwoord (via after() in de route) en gooit nooit een fout.
export async function tel(velden: string[]): Promise<void> {
  const url = process.env[URL_ENV]
  const token = process.env[TOKEN_ENV]
  if (!url || !token || !velden.length) return
  const vandaag = datumAmsterdam()
  if (vandaag !== dag) { dag = vandaag; geschreven = 0; sindsControle = 0; dagVol = false; volGemeld = false }
  try {
    for (const veld of velden.slice(0, MAX_VELDEN_PER_VERZOEK)) {
      if (dagVol || geschreven >= MAX_PER_INSTANTIE_PER_DAG) {
        // Een keer per instantie per dag vastleggen dat een grens geraakt is: de telling van die dag is dan onvolledig.
        if (!volGemeld) { volGemeld = true; await verhoog(url, token, dagVol ? 'vol|dag' : 'vol|instantie') }
        return
      }
      geschreven++
      sindsControle++
      await verhoog(url, token, veld)
      if (geschreven === 1 || sindsControle >= CONTROLE_ELKE) await controleerDag(url, token)
    }
  } catch {
    // Een telling mag nooit iets breken.
  }
}
