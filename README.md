# Shortlist Price Index MCP server

An MCP (Model Context Protocol) server that gives AI agents software pricing data: entry prices (lowest paid plan per provider) and the true 3-year cost for categories such as web hosting, SEO tools, cloud backup, antivirus, password managers and email marketing, in USD and for the Dutch market mostly in EUR. Every provider carries its own currency and provider prices are never converted: lists are sorted by price within each currency, and a category with more than one currency gets one group per currency. Prices are compiled from each provider's public pricing page and republished monthly since June 2026. Each index carries the date its figures were last updated, and a category whose latest index is older than 35 days is withheld until its next verified refresh, so an agent never quotes an outdated price. Published as open data under CC BY 4.0 by Orai Media.

**Endpoint:** `https://mcp.oraimedia.com/mcp` (streamable HTTP, no auth, free). The earlier address `https://shortlist-mcp.vercel.app/mcp` keeps working.

## Tools

| Tool | What it does |
|---|---|
| `list_categories` | The categories that are current, with slugs, units, currencies and the date of the latest update |
| `get_price_index` | Full index for one category: average and median as published by the source index, with their currency, every provider sorted by price within its currency, the cheapest and most expensive per currency (and, in a category with more than one currency, the source index's own pick), monthly history, methodology |
| `get_true_3yr_cost` | Honest 3-year cost per provider (year 1 intro, years 2-3 at renewal), ranked by real total within each currency, with the renewal multiplier. Published for web hosting and antivirus today |
| `get_cheapest` | The N cheapest providers per currency in a category right now (and, in a category with more than one currency, the source index's own pick of the cheapest), with a link to the full comparison |

Every response with figures includes a citation string and the CC BY 4.0 license note, so agents can attribute figures correctly. Responses with provider links include `linkDisclosure`. `detailsUrl` is the comparison page for a provider and can contain affiliate links. Responses contain no purchase links. `rating` and `bestFor` are editorial (see `editorialNote`) and never affect the order.

## Add to Claude Code

```bash
claude mcp add --transport http shortlist-prices https://mcp.oraimedia.com/mcp
```

## Add to any MCP client

```json
{
  "mcpServers": {
    "shortlist-prices": {
      "type": "http",
      "url": "https://mcp.oraimedia.com/mcp"
    }
  }
}
```

## Example questions your agent can now answer

- "What does an SEO tool cost per month right now, and which three are cheapest?"
- "Which web host is cheapest over three years, once the renewal price kicks in?"
- "Which antivirus suite costs the least over three years?"
- "Wat kost een wachtwoordmanager per maand in Nederland?"

## Sources

Every figure comes from the price index page of the comparison guide that publishes it. Each response carries that page as its citation.

| Category | Source |
|---|---|
| Cloud backup | [BackupShortlist Price Index](https://backupshortlist.com/data/price-index) |
| Web hosting | [HostingShortlist Price Index](https://hostingshortlist.com/data/price-index) |
| SEO tools | [SEOShortlist Price Index](https://seoshortlist.com/data/price-index) |
| Website builders | [WebsiteShortlist Price Index](https://websiteshortlist.com/data/price-index) |
| Antivirus | [AntivirusShortlist Price Index](https://antivirusshortlist.com/data/price-index) |
| Email marketing | [MailShortlist Price Index](https://mailshortlist.com/data/price-index) |
| Password managers | [PasswordShortlist Price Index](https://passwordshortlist.com/data/price-index) |
| Web hosting (Netherlands) | [KiesHosting Prijsindex](https://kieshosting.nl/data/price-index) |
| Password managers (Netherlands) | [Wachtwoordkiezer Prijsindex](https://wachtwoordkiezer.nl/data/price-index) |
| Newsletter tools (Netherlands) | [Nieuwsbriefkiezer Prijsindex](https://nieuwsbriefkiezer.nl/data/price-index) |

## Data

The server reads only the live Price Index JSON endpoints of the Shortlist comparison sites (republished monthly, cached one hour), not the open dataset:

- Dataset with monthly history: https://github.com/ies86/shortlist-price-index. Corrections are listed in the dataset changelog.

License: data CC BY 4.0 (attribution + link to the cited source site), code MIT.

## Run locally

```bash
npm install
npm run dev
# MCP endpoint on http://localhost:3000/mcp
```

## Self-host with Docker

The included `Dockerfile` builds a self-contained image of the same server (the production endpoint above is the hosted equivalent):

```bash
docker build -t shortlist-mcp .
docker run -p 3000:3000 shortlist-mcp
# MCP endpoint on http://localhost:3000/mcp
```

Built with [mcp-handler](https://www.npmjs.com/package/mcp-handler) on Next.js, deployed on Vercel.

## Privacy and limits

The server keeps daily usage counts per tool, category and type of client, taken from a fixed list (for example "claude" or "python"). These counts contain no IP addresses, user-agent strings, client names, question text or session IDs. The hosting platform, Vercel, keeps its standard request logs for a short time. Requests are limited to 64 KB and to batches of at most 10 messages.

Automated third-party checks on 1 January 2027: Vibe Shipped scored the tool descriptions 94 out of 100 (grade A) and recorded 67 of 67 nightly connection checks passed since 27 October 2026; Glama rated the tool definitions A (4.2 out of 5). These checks measure description quality and reachability. They do not measure usage or customers. Sources: [Vibe Shipped](https://vibeshipped.io/directory/mcp-servers/shortlist-price-index) and [Glama](https://glama.ai/mcp/connectors/io.github.ies86/shortlist-price-index).

---

Published by Orai Media. For data licensing, commercial partnerships and integrations, [contact Orai Media](https://oraimedia.com/company#contact).
