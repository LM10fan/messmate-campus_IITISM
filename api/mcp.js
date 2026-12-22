// Vercel serverless relay: browser -> this function -> Swiggy MCP (Streamable HTTP, JSON-RPC).
// Turned off until these environment variables are set in Vercel (Project → Settings → Environment Variables):
//   SWIGGY_FOOD_MCP_URL, SWIGGY_DINEOUT_MCP_URL, SWIGGY_MCP_TOKEN
//   MESSMATE_KEY (required for live access) — the page must send it as x-messmate-key, so strangers can't use your token.
// Only tools/list and tools/call are forwarded.

async function rpc(url, headers, body) {
  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
  const text = await r.text(), ct = r.headers.get('content-type') || ''
  let msg = null
  if (ct.includes('text/event-stream')) {
    for (const line of text.split('\n')) {
      if (!line.startsWith('data:')) continue
      try { const m = JSON.parse(line.slice(5)); if (m.id === body.id) msg = m } catch (e) {}
    }
  } else if (text) { try { msg = JSON.parse(text) } catch (e) {} }
  return { r, msg }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const { server, method, params } = req.body || {}
  if (!['tools/list', 'tools/call'].includes(method)) return res.status(400).json({ error: 'Only tools/list and tools/call' })
  const url = server === 'dineout' ? process.env.SWIGGY_DINEOUT_MCP_URL : process.env.SWIGGY_FOOD_MCP_URL
  const token = process.env.SWIGGY_MCP_TOKEN
  const key = process.env.MESSMATE_KEY
  if (!url || !token || !key) return res.status(503).json({ error: 'Swiggy MCP is not configured', simulated: true })

  if (req.headers['x-messmate-key'] !== key) return res.status(401).json({ error: 'Not allowed' })

  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + token }
  try {
    const init = await rpc(url, headers, { jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'messmate', version: '1.0.0' } } })
    if (!init.r.ok) return res.status(502).json({ error: 'Swiggy MCP initialize failed (' + init.r.status + ')' })
    const sid = init.r.headers.get('mcp-session-id'); if (sid) headers['mcp-session-id'] = sid
    await fetch(url, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) })
    const out = await rpc(url, headers, { jsonrpc: '2.0', id: 2, method, params: params || {} })
    if (!out.msg) return res.status(502).json({ error: 'No response from Swiggy MCP' })
    if (out.msg.error) return res.status(502).json({ error: out.msg.error.message || 'MCP error' })
    return res.status(200).json({ result: out.msg.result })
  } catch (e) {
    return res.status(502).json({ error: 'Swiggy MCP unreachable: ' + e.message })
  }
}
