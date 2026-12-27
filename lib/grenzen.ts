// Grenzen voor elk verzoek op /mcp, gezet voordat mcp-handler het verzoek ziet (versie 1.3.0, risicopakket 27-12-2026).
// mcp-handler 1.1.0 leest de body zonder grens in en crasht zonder antwoord op kapotte JSON; zo'n verzoek bleef dan tot de
// tijdslimiet van 60 seconden hangen. De echte verzoeken van deze server zijn kleiner dan 2 kB.

export const MAX_BYTES = 64 * 1024
export const MAX_BATCH = 10

// Leest de body, maar nooit meer dan `max` bytes. Geeft null als de body groter is (dan wordt het lezen afgebroken).
export async function leesBegrensd(req: Request, max = MAX_BYTES): Promise<string | null> {
  if (!req.body) return ''
  const lezer = req.body.getReader()
  const delen: Uint8Array[] = []
  let totaal = 0
  for (;;) {
    const { done, value } = await lezer.read()
    if (done) break
    totaal += value.byteLength
    if (totaal > max) {
      await lezer.cancel().catch(() => {})
      return null
    }
    delen.push(value)
  }
  const alles = new Uint8Array(totaal)
  let plek = 0
  for (const d of delen) { alles.set(d, plek); plek += d.byteLength }
  return new TextDecoder().decode(alles)
}

// Een JSON-RPC-foutantwoord zonder id, zoals de MCP-SDK dat zelf ook geeft bij een onleesbaar verzoek.
export function rpcFout(status: number, code: number, message: string): Response {
  return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code, message }, id: null }), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}
