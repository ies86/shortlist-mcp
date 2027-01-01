import { createMcpHandler } from 'mcp-handler'
import { after } from 'next/server'
import { z } from 'zod'
import { CATEGORIES, SLUGS, LICENSE_NOTE, LINK_DISCLOSURE, MAX_AGE_DAYS, fetchIndex, normaliseer, isFresh, withheld, eenheidVoor, eenheidMetMunten, isBedrag, muntVolgorde, muntenVan, rangschik, ordening, muntVanAanbieder } from '../../lib/categories'
import { MAX_BYTES, MAX_BATCH, leesBegrensd, rpcFout } from '../../lib/grenzen'
import { tel, veldenVoor } from '../../lib/tellers'

export const runtime = 'nodejs'
export const maxDuration = 60

// Labels per tool (catalogi van Claude en ChatGPT vragen ze): elke tool leest alleen, verandert niets, geeft bij dezelfde
// vraag hetzelfde antwoord en leest uitsluitend de eigen vaste prijsindexen.
const ALLEEN_LEZEN = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const

function alsTekst(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] }
}

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      'list_categories',
      {
        title: 'List price categories',
        description: 'List the software price categories of the Shortlist Price Index that are current: entry prices (lowest paid plan per provider) for US/global categories in USD and Dutch categories mostly in EUR (every provider carries its own currency; provider prices are never converted), each with the date of its latest update. Returns slugs to use with get_price_index, get_cheapest and get_true_3yr_cost.',
        inputSchema: {},
        annotations: { title: 'List price categories', ...ALLEEN_LEZEN },
      },
      async () => {
        const gelezen = await Promise.allSettled(CATEGORIES.map(c => fetchIndex(c)))
        const actueel: { slug: string, name: string, unit: string, currency: string, currencies: string[], updated: unknown, comparisonUrl: string }[] = []
        let achtergehouden = 0
        CATEGORIES.forEach((c, i) => {
          const r = gelezen[i]
          if (r.status === 'fulfilled' && isFresh(r.value)) {
            // Munt uit de feed zelf (ook de apart gezette aanbieders): een gemengde categorie krijgt een eenheid zonder vaste munt;
            // een feed zonder aanbieders houdt de munt van de categorie (muntenVan), dus nooit "mixed" met een lege lijst.
            const munten = muntenVan(c, r.value)
            actueel.push({ slug: c.slug, name: c.name, unit: eenheidVoor(c, munten), currency: munten.length === 1 ? munten[0] : 'mixed', currencies: munten, updated: r.value.updated, comparisonUrl: c.comparisonUrl })
          }
          else achtergehouden++
        })
        return alsTekst({
          categories: actueel,
          note: `Prices are entry-level list prices, compiled from each provider's public pricing page and republished monthly. Categories whose latest index is older than ${MAX_AGE_DAYS} days are withheld until their next verified refresh${achtergehouden ? ` (${achtergehouden} withheld right now)` : ''}. ` + LICENSE_NOTE,
        })
      }
    )

    server.registerTool(
      'get_price_index',
      {
        title: 'Get price index for a category',
        description: 'Get the full current price index for one category: every tracked provider with its entry price and currency, an editorial rating and best-for note (see editorialNote), the source index\'s average and median (see averageBasis), monthly history and methodology. Providers are sorted by price within each currency (main currency first, then alphabetically), equal prices by name, providers without a price last. Provider prices are never converted or compared across currencies: currencyGroups gives the cheapest and most expensive per currency; with more than one currency, sourceCheapest and sourceMostExpensive pass on the source index\'s own pick, with a basis saying how it chose. Partner programmes never affect the order. For questions like "what does a VPN cost per month". Links: detailsUrl is our comparison page and can contain affiliate links; buyUrl, followed by an agent or from a chat, is not redirected to an affiliate link (see linkDisclosure). Cite the included citation string.',
        inputSchema: { category: z.enum(SLUGS).describe('Category slug from list_categories') },
        annotations: { title: 'Get price index for a category', ...ALLEEN_LEZEN },
      },
      async ({ category }) => {
        const cat = CATEGORIES.find(c => c.slug === category)!
        const payload = await fetchIndex(cat)
        if (!isFresh(payload)) return alsTekst(withheld(cat, payload))
        return alsTekst({ ...normaliseer(cat, payload), licenseNote: LICENSE_NOTE })
      }
    )

    server.registerTool(
      'get_true_3yr_cost',
      {
        title: 'Get true 3-year cost',
        description: 'The honest 3-year cost per provider: year 1 at the intro or first-year price, years 2 and 3 at the published renewal price, ranked by 3-year total within each currency (main currency first, equal totals by name, amounts never converted). Every row carries its currency; the unit names a currency only when it holds for every row. Includes the renewal multiplier and the category average multiplier. The cheapest intro is rarely the cheapest over three years: use it for questions like "what does hosting really cost long-term". Published for web-hosting (per month) and antivirus (per year); other categories return a note. Providers without a published renewal price are excluded, never guessed. Links: detailsUrl can contain affiliate links; buyUrl, followed by an agent or from a chat, is not redirected to an affiliate link (see linkDisclosure). Cite the included citation string.',
        inputSchema: { category: z.enum(SLUGS).describe('Category slug from list_categories') },
        annotations: { title: 'Get true 3-year cost', ...ALLEEN_LEZEN },
      },
      async ({ category }) => {
        const cat = CATEGORIES.find(c => c.slug === category)!
        const payload = await fetchIndex(cat)
        if (!isFresh(payload)) return alsTekst(withheld(cat, payload))
        const tc = payload.trueCost as { unit?: string, avgRenewalMultiplier?: number, providers?: { provider: string, slug?: string, intro: number, renewal: number, multiplier: number, threeYearTotal: number, currency?: string }[] } | undefined
        if (!tc?.providers?.length) {
          return alsTekst({
            category: cat.slug,
            note: 'No renewal/true-cost data published for this category yet. Available today: web-hosting and antivirus. Use get_price_index for entry prices.',
          })
        }
        // Munt per regel (huisregel 4): uit de regel zelf, anders die van dezelfde aanbieder in de aanbiederslijst, anders de
        // munt waarmee de eenheid van trueCost begint, anders die van de categorie. Daarna noemt de eenheid alleen een munt
        // die voor elke regel geldt.
        const muntVan = muntVanAanbieder(cat, payload)
        const eenheidMunt = /^([A-Z]{3})\b/.exec(tc.unit ?? '')?.[1]
        const regels = rangschik(tc.providers.map(p => ({
          ...p,
          currency: p.currency ?? muntVan(p.provider, p.slug) ?? eenheidMunt ?? cat.currency,
          ...(p.slug ? { detailsUrl: `${cat.comparisonUrl}/tools/${p.slug}`, buyUrl: `${cat.comparisonUrl}/api/go/${p.slug}` } : {}),
        })), cat.currency, r => r.threeYearTotal)
        const munten = muntVolgorde(regels.map(r => r.currency), cat.currency)
        return alsTekst({
          category: cat.slug,
          name: cat.name,
          ...(tc.unit !== undefined ? { unit: eenheidMetMunten(tc.unit, munten) } : {}),
          currencies: munten,
          ordering: ordening(munten, { bedrag: 'threeYearTotal' }),
          updated: payload.updated,
          avgRenewalMultiplier: tc.avgRenewalMultiplier,
          providers: regels,
          fullComparison: cat.comparisonUrl,
          citation: cat.citation,
          license: 'CC BY 4.0',
          licenseNote: LICENSE_NOTE,
          linkDisclosure: LINK_DISCLOSURE,
        })
      }
    )

    server.registerTool(
      'get_cheapest',
      {
        title: 'Get cheapest providers',
        description: 'Get the top_n cheapest providers per currency in a category, with entry prices, editorial ratings and best-for notes (see editorialNote) and a link to the full comparison. One currency: one list sorted by price. More than one currency: one group per currency (main currency first, then alphabetically), each sorted by price, because provider prices are never converted or compared across currencies; sourceCheapest then passes on the source index\'s own pick of the cheapest, with a basis saying how it chose. Equal prices in alphabetical order, providers without a price left out; partner programmes never affect the order. Use it for questions like "cheapest password manager right now". Links: detailsUrl is our comparison page and can contain affiliate links; buyUrl, followed by an agent or from a chat, is not redirected to an affiliate link (see linkDisclosure). Cite the included citation string.',
        inputSchema: {
          category: z.enum(SLUGS).describe('Category slug from list_categories'),
          top_n: z.number().int().min(1).max(25).default(3).describe('How many providers to return per currency (default 3)'),
        },
        annotations: { title: 'Get cheapest providers', ...ALLEEN_LEZEN },
      },
      async ({ category, top_n }) => {
        const cat = CATEGORIES.find(c => c.slug === category)!
        const payload = await fetchIndex(cat)
        if (!isFresh(payload)) return alsTekst(withheld(cat, payload))
        const genorm = normaliseer(cat, payload)
        return alsTekst({
          category: genorm.category,
          name: genorm.name,
          unit: genorm.unit,
          currencies: genorm.currencies,
          updated: genorm.updated,
          ordering: ordening(genorm.currencies, { bedrag: 'price', topN: top_n }),
          currencyGroups: genorm.currencyGroups,
          // Gemengde categorie: de goedkoopste zoals de bron hem zelf koos, met basiszin; fx erbij als die zin ernaar verwijst.
          ...(genorm.sourceCheapest ? { sourceCheapest: genorm.sourceCheapest, ...(genorm.fx ? { fx: genorm.fx } : {}) } : {}),
          // De N goedkoopste per munt, groep na groep in de volgorde van currencies; regels zonder prijs tellen niet mee.
          cheapest: genorm.currencies.flatMap(m => genorm.providers.filter(p => p.currency === m && isBedrag(p.price)).slice(0, top_n)),
          ...(genorm.editorialNote ? { editorialNote: genorm.editorialNote } : {}),
          fullComparison: genorm.comparisonUrl,
          citation: genorm.citation,
          license: genorm.license,
          licenseNote: LICENSE_NOTE,
          linkDisclosure: LINK_DISCLOSURE,
        })
      }
    )
  },
  {
    serverInfo: { name: 'shortlist-price-index', version: '1.3.0' },
  },
  {
    basePath: '',
    verboseLogs: false,
    disableSse: true,
  }
)

const MCP_PAD = '/mcp'

// POST op /mcp: eerst de grenzen (grootte, leesbare JSON, batch), dan pas mcp-handler. Daarna, na het antwoord, de tellers.
async function post(req: Request): Promise<Response> {
  if (new URL(req.url).pathname !== MCP_PAD) return handler(req)
  const geweigerd = (reden: string, antwoord: Response) => { after(() => tel([`geweigerd|${reden}`])); return antwoord }
  const lengte = Number(req.headers.get('content-length'))
  if (Number.isFinite(lengte) && lengte > MAX_BYTES) return geweigerd('te-groot', rpcFout(413, -32600, `Request body is larger than ${MAX_BYTES} bytes`))
  const tekst = await leesBegrensd(req)
  if (tekst === null) return geweigerd('te-groot', rpcFout(413, -32600, `Request body is larger than ${MAX_BYTES} bytes`))
  let bericht: unknown
  try { bericht = JSON.parse(tekst) } catch { return geweigerd('geen-json', rpcFout(400, -32700, 'Parse error')) }
  if (Array.isArray(bericht) && (bericht.length === 0 || bericht.length > MAX_BATCH)) {
    return geweigerd('batch', rpcFout(400, -32600, `A batch must contain 1 to ${MAX_BATCH} messages`))
  }
  const koppen = new Headers(req.headers)
  koppen.delete('content-length')
  const antwoord = await handler(new Request(req.url, { method: 'POST', headers: koppen, body: tekst }))
  const ua = req.headers.get('user-agent')
  after(() => tel(antwoord.status < 400 ? veldenVoor(bericht, ua) : [`fout|${antwoord.status}`]))
  return antwoord
}

// HEAD op /mcp bleef 60 seconden hangen: mcp-handler beantwoordt alleen GET, POST en DELETE. Nu direct, met dezelfde status
// als GET (405 op /mcp, 404 elders), zonder body.
function head(req: Request): Response {
  return new URL(req.url).pathname === MCP_PAD ? new Response(null, { status: 405, headers: { Allow: 'POST' } }) : new Response(null, { status: 404 })
}

export { handler as GET, post as POST, handler as DELETE, head as HEAD }
