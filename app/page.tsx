import { CATEGORIES, MAX_AGE_DAYS, fetchIndex, isFresh, eenheidVoor, muntenVan } from '../lib/categories'

// Ververst elk uur, net als de index zelf (fetchIndex cachet een uur).
export const revalidate = 3600

// Bronpagina's alleen van de actieve sites (status focus of kans in scripts/domeinen.mjs van HET MAINFRAME).
const NIET_ALS_BRON = /vpnshortlist|kiesvpn|courseshortlist|esimshortlist|github\.com/

const kaart: React.CSSProperties = {
  background: '#fff', border: '1px solid #e7e5e4', borderRadius: 12, padding: '1.25rem 1.5rem', marginBottom: '1.25rem',
}
const code: React.CSSProperties = {
  display: 'block', background: '#1c1917', color: '#e7e5e4', borderRadius: 8, padding: '0.9rem 1.1rem',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: 13.5, overflowX: 'auto', whiteSpace: 'pre',
}

export default async function Home() {
  const gelezen = await Promise.allSettled(CATEGORIES.map(c => fetchIndex(c)))
  const actueel = CATEGORIES.filter((_, i) => { const r = gelezen[i]; return r.status === 'fulfilled' && isFresh(r.value) })
  // Eenheid uit de feed, net als list_categories: een categorie met meer dan een munt (ook door apart gezette aanbieders)
  // krijgt een eenheid zonder vaste munt.
  const eenheid = new Map(CATEGORIES.map((c, i) => {
    const r = gelezen[i]
    return [c.slug, eenheidVoor(c, r.status === 'fulfilled' ? muntenVan(c, r.value) : [])]
  }))
  const bronnen = actueel.filter(c => !NIET_ALS_BRON.test(c.comparisonUrl))
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '3rem 1.25rem 4rem' }}>
      <p style={{ letterSpacing: 1.5, textTransform: 'uppercase', fontSize: 12, fontWeight: 700, color: '#78716c', marginBottom: 8 }}>Model Context Protocol server</p>
      <h1 style={{ fontSize: 34, lineHeight: 1.15, margin: '0 0 0.75rem' }}>Shortlist Price Index MCP</h1>
      <p style={{ fontSize: 17, lineHeight: 1.6, color: '#44403c', marginBottom: '2rem' }}>
        Give your AI agent current software pricing data. This server exposes the{' '}
        <a href="https://github.com/ies86/shortlist-price-index" style={{ color: '#0f766e', fontWeight: 600 }}>Shortlist Price Index</a>:
        entry prices (lowest paid plan per provider) and the true 3-year cost, compiled from each provider&apos;s public
        pricing page, republished monthly since June 2026 and published as open data under CC BY 4.0 by Orai Media.
        {' '}{actueel.length} categories are current today.
      </p>

      <div style={kaart}>
        <h2 style={{ fontSize: 19, margin: '0 0 0.5rem' }}>Endpoint</h2>
        <span style={code}>https://shortlist-mcp.vercel.app/mcp</span>
        <p style={{ fontSize: 14.5, color: '#57534e', margin: '0.75rem 0 0' }}>Transport: streamable HTTP. No authentication, no rate card, free to use.</p>
      </div>

      <div style={kaart}>
        <h2 style={{ fontSize: 19, margin: '0 0 0.5rem' }}>Tools</h2>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: 15.5, lineHeight: 1.7, color: '#44403c' }}>
          <li><strong>list_categories</strong>: the current categories with slugs, units and the date of the latest update</li>
          <li><strong>get_price_index</strong>: full index for a category (average, median, every provider sorted by price within its currency, cheapest per currency, monthly history, methodology)</li>
          <li><strong>get_true_3yr_cost</strong>: year 1 at the intro price, years 2 and 3 at renewal, ranked by the real total within each currency (web hosting and antivirus)</li>
          <li><strong>get_cheapest</strong>: the N cheapest providers per currency in a category right now</li>
        </ul>
      </div>

      <div style={kaart}>
        <h2 style={{ fontSize: 19, margin: '0 0 0.5rem' }}>Add to Claude Code</h2>
        <span style={code}>claude mcp add --transport http shortlist-prices https://shortlist-mcp.vercel.app/mcp</span>
        <h2 style={{ fontSize: 19, margin: '1.25rem 0 0.5rem' }}>Add to any MCP client (JSON)</h2>
        <span style={code}>{`{
  "mcpServers": {
    "shortlist-prices": {
      "type": "http",
      "url": "https://shortlist-mcp.vercel.app/mcp"
    }
  }
}`}</span>
      </div>

      <div style={kaart}>
        <h2 style={{ fontSize: 19, margin: '0 0 0.5rem' }}>Categories</h2>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: 15, lineHeight: 1.7, color: '#44403c' }}>
          {actueel.map(c => (
            <li key={c.slug}><code style={{ background: '#f5f5f4', padding: '1px 6px', borderRadius: 4 }}>{c.slug}</code> {c.name}: {eenheid.get(c.slug) ?? c.unit}</li>
          ))}
        </ul>
        <p style={{ fontSize: 14, color: '#57534e', margin: '0.75rem 0 0' }}>A category whose latest index is older than {MAX_AGE_DAYS} days is withheld until its next verified refresh, so no outdated price is quoted.</p>
      </div>

      <div style={kaart}>
        <h2 style={{ fontSize: 19, margin: '0 0 0.5rem' }}>Sources</h2>
        <p style={{ fontSize: 14.5, color: '#57534e', margin: '0 0 0.5rem' }}>Every figure comes from the price index page of the comparison guide that publishes it:</p>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: 15, lineHeight: 1.7, color: '#44403c' }}>
          {bronnen.map(c => (
            <li key={c.slug}>{c.name}: <a href={`${c.comparisonUrl}/data/price-index`} style={{ color: '#0f766e' }}>{c.citation.split(',')[0]}</a></li>
          ))}
        </ul>
      </div>

      <p style={{ fontSize: 14.5, lineHeight: 1.65, color: '#57534e' }}>
        Data: <a href="https://github.com/ies86/shortlist-price-index" style={{ color: '#0f766e' }}>GitHub</a> ·{' '}
        <a href="https://www.kaggle.com/datasets/ries86/shortlist-price-index" style={{ color: '#0f766e' }}>Kaggle</a> ·
        license CC BY 4.0 (attribution + link). When your agent uses a figure, it should cite the source site included in every response.
        Published by Orai Media, the independent publisher behind the Shortlist comparison guides.
      </p>
      <p style={{ fontSize: 13.5, lineHeight: 1.65, color: '#57534e' }}>
        Published by Orai Media. For data licensing, commercial partnerships and integrations,{' '}
        <a href="https://oraimedia.com/company#contact" style={{ color: '#0f766e' }}>contact Orai Media</a>.
      </p>
    </main>
  )
}
