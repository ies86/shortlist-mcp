export type Categorie = {
  slug: string
  name: string
  unit: string
  currency: 'USD' | 'EUR'
  endpoint: string
  comparisonUrl: string
  citation: string
}


export const CATEGORIES: Categorie[] = [
  { slug: 'cloud-backup', name: 'Cloud backup', unit: 'USD per month', currency: 'USD', endpoint: 'https://backupshortlist.com/data/price-index.json', comparisonUrl: 'https://backupshortlist.com', citation: 'BackupShortlist Price Index, https://backupshortlist.com/data/price-index' },
  { slug: 'web-hosting', name: 'Web hosting', unit: 'USD per month', currency: 'USD', endpoint: 'https://hostingshortlist.com/data/price-index.json', comparisonUrl: 'https://hostingshortlist.com', citation: 'HostingShortlist Price Index, https://hostingshortlist.com/data/price-index' },
  { slug: 'seo-tools', name: 'SEO tools', unit: 'USD per month', currency: 'USD', endpoint: 'https://seoshortlist.com/data/price-index.json', comparisonUrl: 'https://seoshortlist.com', citation: 'SEOShortlist Price Index, https://seoshortlist.com/data/price-index' },
  { slug: 'website-builders', name: 'Website builders', unit: 'USD per month', currency: 'USD', endpoint: 'https://websiteshortlist.com/data/price-index.json', comparisonUrl: 'https://websiteshortlist.com', citation: 'WebsiteShortlist Price Index, https://websiteshortlist.com/data/price-index' },
  { slug: 'antivirus', name: 'Antivirus software', unit: 'USD per month', currency: 'USD', endpoint: 'https://antivirusshortlist.com/data/price-index.json', comparisonUrl: 'https://antivirusshortlist.com', citation: 'AntivirusShortlist Price Index, https://antivirusshortlist.com/data/price-index' },
  { slug: 'newsletter-tools', name: 'Newsletter and email marketing tools', unit: 'USD per month', currency: 'USD', endpoint: 'https://mailshortlist.com/data/price-index.json', comparisonUrl: 'https://mailshortlist.com', citation: 'MailShortlist Price Index, https://mailshortlist.com/data/price-index' },
  { slug: 'password-managers', name: 'Password managers', unit: 'USD per month', currency: 'USD', endpoint: 'https://passwordshortlist.com/data/price-index.json', comparisonUrl: 'https://passwordshortlist.com', citation: 'PasswordShortlist Price Index, https://passwordshortlist.com/data/price-index' },
  { slug: 'vpn', name: 'VPN services', unit: 'USD per month', currency: 'USD', endpoint: 'https://vpnshortlist.com/data/price-index.json', comparisonUrl: 'https://vpnshortlist.com', citation: 'VPNShortlist Price Index, https://vpnshortlist.com/data/price-index' },
  { slug: 'learning-platforms', name: 'Online learning platforms', unit: 'USD per month', currency: 'USD', endpoint: 'https://courseshortlist.com/data/price-index.json', comparisonUrl: 'https://courseshortlist.com', citation: 'CourseShortlist Price Index, https://courseshortlist.com/data/price-index' },
  { slug: 'travel-esim', name: 'Travel eSIMs', unit: 'USD per GB (5 GB / 30-day reference plan)', currency: 'USD', endpoint: 'https://esimshortlist.com/data/esim-price-index.json', comparisonUrl: 'https://esimshortlist.com', citation: 'eSIMShortlist Price Index, https://esimshortlist.com/data/esim-price-index' },
  { slug: 'vpn-nl', name: 'VPN-diensten (Netherlands)', unit: 'EUR per maand', currency: 'EUR', endpoint: 'https://kiesvpn.nl/data/price-index.json', comparisonUrl: 'https://kiesvpn.nl', citation: 'KiesVPN Prijsindex, https://kiesvpn.nl/data/price-index' },
  { slug: 'hosting-nl', name: 'Webhosting (Netherlands)', unit: 'EUR per maand', currency: 'EUR', endpoint: 'https://kieshosting.nl/data/price-index.json', comparisonUrl: 'https://kieshosting.nl', citation: 'KiesHosting Prijsindex, https://kieshosting.nl/data/price-index' },
  { slug: 'learning-platforms-nl', name: 'Leerplatformen (Netherlands)', unit: 'EUR per maand', currency: 'EUR', endpoint: 'https://leerplatformkiezer.nl/data/price-index.json', comparisonUrl: 'https://leerplatformkiezer.nl', citation: 'Leerplatformkiezer Prijsindex, https://leerplatformkiezer.nl/data/price-index' },
  { slug: 'password-managers-nl', name: 'Wachtwoordmanagers (Netherlands)', unit: 'EUR per maand', currency: 'EUR', endpoint: 'https://wachtwoordkiezer.nl/data/price-index.json', comparisonUrl: 'https://wachtwoordkiezer.nl', citation: 'Wachtwoordkiezer Prijsindex, https://wachtwoordkiezer.nl/data/price-index' },
  { slug: 'newsletter-tools-nl', name: 'Nieuwsbrieftools (Netherlands)', unit: 'EUR per maand', currency: 'EUR', endpoint: 'https://nieuwsbriefkiezer.nl/data/price-index.json', comparisonUrl: 'https://nieuwsbriefkiezer.nl', citation: 'Nieuwsbriefkiezer Prijsindex, https://nieuwsbriefkiezer.nl/data/price-index' },
]

export const SLUGS = CATEGORIES.map(c => c.slug) as [string, ...string[]]

export const LICENSE_NOTE = 'Data license: CC BY 4.0. Free to reuse with attribution and a link to the cited source.'

// Versheidspoort (20-10-2026): een index ouder dan MAX_AGE_DAYS wordt niet geserveerd. Huisregel: niets mag ouder dan
// een maand lijken. De categorie komt vanzelf terug zodra de maandmeting van die site weer slaagt.
export const MAX_AGE_DAYS = 35

export function ageDays(updated: unknown): number | null {
  const t = Date.parse(String(updated ?? ''))
  return Number.isFinite(t) ? Math.floor((Date.now() - t) / 86400000) : null
}

export function isFresh(payload: Record<string, unknown>): boolean {
  const age = ageDays(payload.updated)
  return age !== null && age <= MAX_AGE_DAYS
}

export function withheld(cat: Categorie, payload: Record<string, unknown>) {
  return {
    category: cat.slug,
    name: cat.name,
    withheld: true,
    lastUpdated: payload.updated ?? null,
    citation: cat.citation,
    note: `The ${cat.name} index was last updated ${payload.updated ? `on ${payload.updated}` : 'on an unknown date'}, more than ${MAX_AGE_DAYS} days ago. It is withheld until the next verified refresh, so no outdated price is quoted. Use list_categories for the categories that are current.`,
  }
}

export async function fetchIndex(cat: Categorie) {
  const res = await fetch(cat.endpoint, {
    headers: { accept: 'application/json' },
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`Upstream ${res.status} for ${cat.slug}`)
  return res.json()
}

type Provider = { provider: string, slug?: string, price?: number, pricePerGB?: number, referencePlanUSD?: number, currency?: string, url?: string, basis?: string, billing?: string, rating?: number, bestFor?: string }

// Melding bij de links (25-12-2026, nagelezen in app/api/go/[slug]/route.ts van alle 15 sites). buyUrl is de redirect
// /api/go/<slug> van de vergelijkingssite. De partnerlink gaat er alleen uit bij een klik op een knop op een eigen pagina
// van die site (eigen verwijzer, echte navigatie, geen robot; regel van 7-10-2026). Een agent, of iemand die de link in een
// chat aanklikt, gaat dus naar website_url van de aanbieder, of naar een pagina op de vergelijkingssite (vangnet
// niet-betaler van 23-12-2026 op 14 van de 15 sites: de review; courseshortlist heeft het niet) als die site geen
// partnerlink voor de aanbieder heeft. Dat leunt op de code van de sites: website_url in de 15 lib/data.ts heeft geen
// trackingparameters, maar getToolBySlug leest Supabase zodra die is ingesteld, en die productiebron is niet nagekeken.
// Daarom zegt de tekst wat de redirectregel doet en niet dat er nergens tracking in zit. Verandert die regel op de sites,
// dan moet deze tekst mee. Commissie bepaalt nooit volgorde of data.
export const LINK_DISCLOSURE = 'buyUrl is a redirect on the comparison site (/api/go/<slug>). Under that site\'s redirect rule, a click from outside the site (an AI agent, or a person clicking the link in a chat) is not redirected to an affiliate link: it goes to the provider\'s own website, or to a page on the comparison site (usually its review) when that site has no partner link for the provider. Affiliate links are only used on the comparison site\'s own pages: detailsUrl is such a page, and a click on a provider button there can earn Orai Media a commission. When you show detailsUrl to a person, say that the page can contain affiliate links. Commission never affects the order or the data.'

// Redactioneel (25-12-2026): rating en bestFor zijn oordelen van de vergelijkingssite, geen metingen. Ze staan los van de
// prijsrangorde en tellen daar nergens in mee; dit veld zegt dat in elk antwoord waar ze in staan.
export const EDITORIAL_NOTE = 'rating and bestFor are editorial assessments by the comparison site, not measured prices. They are not part of the price ranking and never affect the order.'

// Een bedrag draagt altijd zijn munt (huisregel 4). Een eenheid noemt alleen een munt die voor elke regel geldt; anders
// gaan de muntcodes eruit en zegt de eenheid dat elke aanbieder zijn eigen munt heeft.
const MUNTCODES = ['EUR', 'USD', 'GBP']
export function eenheidMetMunten(unit: string, munten: string[]): string {
  const codes = [...new Set([...MUNTCODES, ...munten])].filter(c => /^[A-Z]{3}$/.test(c))
  const genoemd = codes.filter(c => new RegExp(`\\b${c}\\b`).test(unit))
  if (munten.length === 0 || (munten.length === 1 && genoemd.every(c => c === munten[0]))) return unit
  const kaal = codes.reduce((u, c) => u.replace(new RegExp(`\\b${c}\\b\\s?`, 'g'), ''), unit).replace(/\s+/g, ' ').trim()
  // "provider prices": gemiddelde en mediaan van de bron kunnen wel omgerekende bedragen zijn (zie averageBasis).
  return `${kaal}; currency per provider; provider prices are never converted`
}

export function eenheidVoor(cat: Categorie, munten: string[]): string {
  return eenheidMetMunten(cat.unit, munten.length ? munten : [cat.currency])
}

export const isBedrag = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

// Rangorde (25-12-2026), gelijk voor elke lijst: bedragen in verschillende munten worden nooit omgerekend en nooit met
// elkaar vergeleken. Een gemengde categorie krijgt een groep per munt: de hoofdmunt van de categorie eerst, daarna de
// andere munten op alfabet. Binnen een groep op bedrag, bij een gelijk bedrag op naam; zonder bedrag achteraan (1.2.2
// telde een ontbrekende prijs als 0, dus vooraan en als goedkoopste).
// Partnerstatus en commissie spelen nergens mee (huisregel: commissie bepaalt nooit een vergelijking).
export function muntVolgorde(munten: string[], hoofdmunt: string): string[] {
  return [...new Set(munten)].sort((a, b) => a === b ? 0 : a === hoofdmunt ? -1 : b === hoofdmunt ? 1 : a < b ? -1 : 1)
}

export function rangschik<T extends { provider: string, currency: string }>(rijen: T[], hoofdmunt: string, bedrag: (r: T) => unknown): T[] {
  const volgorde = muntVolgorde(rijen.map(r => r.currency), hoofdmunt)
  return [...rijen].sort((a, b) => {
    const pa = bedrag(a)
    const pb = bedrag(b)
    if (isBedrag(pa) !== isBedrag(pb)) return isBedrag(pa) ? -1 : 1
    const ma = volgorde.indexOf(a.currency)
    const mb = volgorde.indexOf(b.currency)
    if (ma !== mb) return ma - mb
    if (isBedrag(pa) && isBedrag(pb) && pa !== pb) return pa - pb
    const na = a.provider.toLowerCase()
    const nb = b.provider.toLowerCase()
    return na < nb ? -1 : na > nb ? 1 : a.provider < b.provider ? -1 : a.provider > b.provider ? 1 : 0
  })
}

// De rangorde in woorden, voor het veld ordering in elk antwoord met een lijst.
export function ordening(munten: string[], opties: { bedrag: 'price' | 'threeYearTotal', topN?: number }): string {
  const groepen = munten.length > 1 ? `one group per currency (${munten[0]} first${munten.slice(1).map(m => `, then ${m}`).join('')})` : ''
  const gelijk = `equal amounts in alphabetical order of provider name`
  const nooit = munten.length > 1 ? ` Provider ${opties.bedrag === 'price' ? 'prices' : 'totals'} in different currencies are never converted or compared, so no provider is left out because of its currency.` : ''
  const kop = opties.topN !== undefined
    ? (groepen ? `The ${opties.topN} cheapest per currency, ${groepen}, each sorted by ${opties.bedrag}; ${gelijk}; providers without a price are left out.` : `The ${opties.topN} cheapest, sorted by ${opties.bedrag}; ${gelijk}; providers without a price are left out.`)
    : (groepen ? `Sorted by ${opties.bedrag}, cheapest first, in ${groepen}; ${gelijk}; rows without an amount come last.` : `Sorted by ${opties.bedrag}, cheapest first; ${gelijk}; rows without an amount come last.`)
  return `${kop}${nooit} Partner programmes never affect the order.`
}

// Aanbieders uit de feed, elk met zijn munt. Naast providers kan een feed aanbieders in een andere munt apart zetten:
// kiesvpn.nl zet Windscribe en TunnelBear sinds 6-10-2026 in dollarProviders (op de site apart getoond onder "Rekent af in
// dollars", niet omgerekend en niet in gemiddelde, mediaan of volgorde). Die komen hier mee als eigen groep in hun eigen
// munt, zodat geen aanbieder door zijn munt wegvalt; gemiddelde en mediaan blijven die van de feed (zie gemiddeldeBasis).
// Een regel zonder munt in zo'n lijst krijgt de munt van de lijst, nooit die van de categorie.
const APARTE_LIJSTEN = [{ veld: 'dollarProviders', munt: 'USD' }]

export function feedAanbieders(cat: Categorie, payload: Record<string, unknown>): { p: Provider, currency: string, apart: boolean }[] {
  const hoofd = ((payload.providers ?? []) as Provider[]).map(p => ({ p, currency: p.currency ?? cat.currency, apart: false }))
  const apart = APARTE_LIJSTEN.flatMap(l => {
    const lijst = payload[l.veld]
    return (Array.isArray(lijst) ? lijst as Provider[] : []).map(p => ({ p, currency: p.currency ?? l.munt, apart: true }))
  })
  return [...hoofd, ...apart]
}

// Munten van een categorie volgens de feed (hoofdmunt eerst): voor list_categories en de landingspagina. Een feed zonder
// aanbieders houdt de munt van de categorie (nooit "mixed" met een lege lijst).
export function muntenVan(cat: Categorie, payload: Record<string, unknown>): string[] {
  const munten = muntVolgorde(feedAanbieders(cat, payload).map(a => a.currency), cat.currency)
  return munten.length ? munten : [cat.currency]
}

// Munt van een aanbieder volgens de aanbiederslijsten van dezelfde feed (op slug, anders op naam).
export function muntVanAanbieder(cat: Categorie, payload: Record<string, unknown>): (provider: string, slug?: string) => string | undefined {
  const lijst = feedAanbieders(cat, payload)
  return (provider, slug) => ((slug ? lijst.find(x => x.p.slug === slug) : undefined) ?? lijst.find(x => x.p.provider === provider))?.currency
}

// Waar gemiddelde en mediaan over gaan, alleen in een categorie met meer dan een munt. Ze komen van de bronsite; zonder
// deze zin leest een agent een omgerekend of gedeeltelijk gemiddelde als een gemiddelde van de getoonde prijzen. Nagelezen
// in lib/priceIndex.ts van de NL-sites (25-12-2026): kieshosting rekent om met de koers die in catalogueFx staat,
// wachtwoordkiezer en nieuwsbriefkiezer rekenen om met een koers die hun feed niet noemt, kiesvpn laat de dollaraanbieders
// buiten gemiddelde en mediaan.
export function gemiddeldeBasis(bron: { currency: string, apart: boolean }[], munt: string, geteld: unknown, fx: unknown): string | undefined {
  if (new Set(bron.map(a => a.currency)).size < 2) return undefined
  const hoofdMunten = [...new Set(bron.filter(a => !a.apart).map(a => a.currency))].sort()
  const apart = bron.filter(a => a.apart)
  const zinnen = [`averagePrice and medianPrice are the source index's own figures in ${munt}, computed over the ${geteld} providers it counts (providersTracked)${apart.length ? `, which are its providers in ${hoofdMunten.join(' and ')}` : ''}.`]
  // Een koers in fx geldt alleen voor de munt die erin staat (usdPerEur: USD naar EUR).
  const gedekt = (m: string) => !!fx && typeof fx === 'object' && Object.keys(fx).some(k => k.toLowerCase() === `${m.toLowerCase()}per${munt.toLowerCase()}`)
  const andere = hoofdMunten.filter(m => m !== munt)
  const metKoers = andere.filter(gedekt)
  const zonderKoers = andere.filter(m => !gedekt(m))
  if (metKoers.length) zinnen.push(`The source converts ${metKoers.join(' and ')} prices to ${munt} at the rate in fx; a converted amount is not a price anyone pays.`)
  if (zonderKoers.length) zinnen.push(`The source converts ${zonderKoers.join(' and ')} prices to ${munt} at a rate it does not publish in this feed.`)
  if (apart.length) zinnen.push(`The ${apart.length} providers in ${[...new Set(apart.map(a => a.currency))].sort().join(' and ')} are listed separately by the source and are not included or converted.`)
  return zinnen.join(' ')
}

// Keuze van de bron (herstelronde 25-12-2026): in een gemengde categorie geven sourceCheapest en sourceMostExpensive de
// goedkoopste en duurste zoals de bronsite ze zelf koos, elk met aanbieder, bedrag, munt en deze basiszin. De server
// rekent zelf niets om en vergelijkt niets over munten heen; hij geeft de keuze van de bron door, met label. Nagelezen in
// lib/priceIndex.ts (25-12-2026): kieshosting, wachtwoordkiezer en nieuwsbriefkiezer kiezen na omrekening naar euro's
// (ECB-koers uit lib/fx.json); kiesvpn kiest alleen onder de euro-aanbieders en laat de dollaraanbieders erbuiten. De zin
// volgt de vorm van de feed, net als gemiddeldeBasis.
export function bronKeuzeBasis(bron: { currency: string, apart: boolean }[], munt: string, fx: unknown): string {
  const hoofdMunten = [...new Set(bron.filter(a => !a.apart).map(a => a.currency))].sort()
  const apart = bron.filter(a => a.apart)
  const gedekt = (m: string) => !!fx && typeof fx === 'object' && Object.keys(fx).some(k => k.toLowerCase() === `${m.toLowerCase()}per${munt.toLowerCase()}`)
  const andere = hoofdMunten.filter(m => m !== munt)
  const omgerekend = [
    ...(andere.some(gedekt) ? [`${andere.filter(gedekt).join(' and ')} prices to ${munt} at the rate in fx`] : []),
    ...(andere.some(m => !gedekt(m)) ? [`${andere.filter(m => !gedekt(m)).join(' and ')} prices to ${munt} at a rate it does not publish in this feed`] : []),
  ]
  const zinnen = [omgerekend.length ? `Chosen by the source index after converting ${omgerekend.join(' and ')}.` : `Chosen by the source index among its providers in ${hoofdMunten.join(' and ')} only.`]
  if (apart.length) zinnen.push(`The ${apart.length} providers in ${[...new Set(apart.map(a => a.currency))].sort().join(' and ')} that it lists separately were not compared.`)
  zinnen.push('This server converts nothing; the cheapest and most expensive per currency are in currencyGroups.')
  return zinnen.join(' ')
}

export function normaliseer(cat: Categorie, payload: Record<string, unknown>) {
  const bron = feedAanbieders(cat, payload)
  // Achterwaarts (1.2.2): bij een prijs per GB (travel-esim) gaf de feed goedkoopste en duurste als { provider, pricePerGB }.
  // Die sleutel blijft, naast price en currency, voor elke aanbieder waarvan de prijs uit pricePerGB komt.
  const perGB = new Set<object>()
  const rijen = bron.map(({ p, currency }) => {
    // buyUrl = de uitgaande link per aanbieder via de redirect /api/go/<slug> van de site; wat een klik daar krijgt, staat
    // bij LINK_DISCLOSURE. Slug uit de payload, anders afgeleid uit de tools-URL; ontbreken beide (bv. recruitment via
    // GitHub-raw) dan geen buyUrl.
    const goSlug = p.slug ?? p.url?.match(/\/tools\/([^/?#]+)/)?.[1]
    const rij = {
      provider: p.provider,
      price: p.pricePerGB ?? p.price,
      currency,
      ...(p.rating !== undefined ? { rating: p.rating } : {}),
      ...(p.bestFor ? { bestFor: p.bestFor } : {}),
      ...(p.referencePlanUSD !== undefined ? { referencePlanUSD: p.referencePlanUSD } : {}),
      ...(p.basis ? { pricingBasis: p.basis } : {}),
      ...(p.billing ? { billing: p.billing } : {}),
      ...(p.url ? { detailsUrl: p.url } : {}),
      ...(goSlug ? { buyUrl: `${cat.comparisonUrl}/api/go/${goSlug}` } : {}),
    }
    if (p.pricePerGB != null) perGB.add(rij)
    return rij
  })
  const providers = rangschik(rijen, cat.currency, r => r.price)
  // Zonder aanbieders de munt van de categorie, net als list_categories (muntenVan).
  const munten = providers.length ? muntVolgorde(providers.map(p => p.currency), cat.currency) : [cat.currency]
  // Goedkoopste en duurste zijn een rangorde en gelden dus per munt.
  const kort = (p: (typeof providers)[number]) => ({ provider: p.provider, price: p.price, currency: p.currency, ...(perGB.has(p) ? { pricePerGB: p.price } : {}) })
  const currencyGroups = munten.flatMap(m => {
    const metBedrag = providers.filter(p => p.currency === m && isBedrag(p.price))
    return metBedrag.length ? [{ currency: m, providersWithPrice: metBedrag.length, cheapest: kort(metBedrag[0]), mostExpensive: kort(metBedrag[metBedrag.length - 1]) }] : []
  })
  // Gemiddelde en mediaan komen van de bronsite en dragen de munt van de feed, met fx als de feed een koers publiceert.
  // providersTracked blijft het getal van de feed (de aanbieders in gemiddelde en mediaan); zonder dat getal de lengte van
  // providers in de feed, zoals in 1.2.2, dus zonder de apart gezette aanbieders.
  const gemiddeldeMunt = (payload.currency as string | undefined) ?? cat.currency
  const geteld = payload.providersTracked ?? bron.filter(a => !a.apart).length
  const averagePrice = payload.averagePricePerGB ?? payload.averagePrice
  const medianPrice = payload.medianPricePerGB ?? payload.medianPrice
  const basis = averagePrice !== undefined || medianPrice !== undefined ? gemiddeldeBasis(bron, gemiddeldeMunt, geteld, payload.catalogueFx) : undefined
  // Keuze van de bron, alleen in een gemengde categorie: het object van de feed, met zijn eigen munt (anders die van
  // dezelfde aanbieder in de aanbiederslijsten, anders de munt van de feed) en de basiszin. Geen keuze in de feed: geen veld.
  const muntVan = muntVanAanbieder(cat, payload)
  const keuzeBasis = munten.length > 1 ? bronKeuzeBasis(bron, gemiddeldeMunt, payload.catalogueFx) : ''
  const keuze = (o: unknown) => {
    const x = (o && typeof o === 'object' ? o : {}) as { provider?: unknown, price?: unknown, pricePerGB?: unknown, currency?: unknown }
    if (!keuzeBasis || typeof x.provider !== 'string') return undefined
    const munt = typeof x.currency === 'string' && x.currency ? x.currency : muntVan(x.provider) ?? gemiddeldeMunt
    return { provider: x.provider, price: x.pricePerGB ?? x.price, currency: munt, ...(x.pricePerGB != null ? { pricePerGB: x.pricePerGB } : {}), basis: keuzeBasis }
  }
  const sourceCheapest = keuze(payload.cheapest)
  const sourceMostExpensive = keuze(payload.mostExpensive)
  return {
    category: cat.slug,
    name: cat.name,
    unit: eenheidVoor(cat, munten),
    currencies: munten,
    updated: payload.updated,
    providersTracked: geteld,
    averagePrice,
    averageCurrency: gemiddeldeMunt,
    medianPrice,
    medianCurrency: gemiddeldeMunt,
    ...(basis ? { averageBasis: basis } : {}),
    ...(payload.catalogueFx ? { fx: payload.catalogueFx } : {}),
    // Een munt: goedkoopste en duurste uit de eigen rangorde. Meer munten: geen eigen goedkoopste over munten heen, wel per
    // groep, plus de keuze van de bron met label (sourceCheapest, sourceMostExpensive).
    ...(munten.length === 1 && currencyGroups.length ? { cheapest: currencyGroups[0].cheapest, mostExpensive: currencyGroups[0].mostExpensive } : {}),
    currencyGroups,
    ...(sourceCheapest ? { sourceCheapest } : {}),
    ...(sourceMostExpensive ? { sourceMostExpensive } : {}),
    ordering: ordening(munten, { bedrag: 'price' }),
    providers,
    ...(providers.some(p => 'rating' in p || 'bestFor' in p) ? { editorialNote: EDITORIAL_NOTE } : {}),
    history: payload.history ?? [],
    methodology: payload.methodology,
    comparisonUrl: cat.comparisonUrl,
    citation: cat.citation,
    license: 'CC BY 4.0',
    ...(licentieVan(payload) !== 'CC BY 4.0' ? { licenseText: licentieVan(payload) } : {}),
    linkDisclosure: LINK_DISCLOSURE,
  }
}

/** Licentie uit de bronfeed als die er is; anders CC BY 4.0 zoals nu. */
export function licentieVan(payload: Record<string, unknown>): string {
  return typeof payload.license === 'string' && payload.license.trim() ? payload.license : 'CC BY 4.0'
}
