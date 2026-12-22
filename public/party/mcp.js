/* MessMate · Swiggy adapter.
   Live: talks to Swiggy MCP through /api/mcp (Vercel function). Tool names are discovered
   from tools/list at runtime, never hard-coded. Food and Dineout are separate servers with
   separate carts. If the relay or a needed tool is missing, that capability falls back to the
   simulator and every response is labelled simulated. */
(function (root) {
'use strict'
const Sim = root.SwiggySim

// capability -> how to recognise its tool in tools/list (matched against name + description)
const WANT = {
  food: {
    getAddresses: /address/i,
    searchRestaurants: /search.*restaurant|restaurant.*search/i,
    getMenu: /menu/i,
    updateCart: /(add|update|set).*cart|cart.*(add|update|set)/i,
    getCart: /(get|view|fetch|read).*cart|cart.*(get|view|detail)/i,
    getCoupons: /coupon|offer/i,
    placeOrder: /place.*order|checkout|create.*order/i,
    trackOrder: /track|order.*status/i
  },
  dineout: {
    searchDineout: /search|restaurant|venue/i,
    getSlots: /slot|availab/i,
    bookTable: /book|reserv/i
  }
}

async function relay(server, method, params) {
  let key = ''; try { key = localStorage.getItem('mm-party-key') || '' } catch (e) {}
  const r = await fetch('/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', 'x-messmate-key': key }, body: JSON.stringify({ server, method, params }) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.error) throw Error(j.error || 'MCP relay error ' + r.status)
  return j.result
}

function pick(tools, re, used) {
  const t = tools.find(t => !used.has(t.name) && re.test(t.name)) || tools.find(t => !used.has(t.name) && re.test(t.description || ''))
  if (t) used.add(t.name)
  return t
}

// MCP tool results: prefer structuredContent, else JSON inside the first text block
function unwrap(res) {
  if (!res) return {}
  if (res.isError) throw Error((res.content && res.content[0] && res.content[0].text) || 'Tool error')
  if (res.structuredContent) return res.structuredContent
  const t = res.content && res.content.find(c => c.type === 'text')
  try { return t ? JSON.parse(t.text) : {} } catch (e) { return { text: t.text } }
}

const Swiggy = {
  live: { food: false, dineout: false },
  tools: { food: {}, dineout: {} },     // capability -> discovered tool (name + inputSchema)
  discovered: { food: [], dineout: [] },// full tools/list, shown in the UI
  note: '',
  async connect() {
    for (const server of ['food', 'dineout']) {
      try {
        const list = (await relay(server, 'tools/list', {})).tools || []
        this.discovered[server] = list.map(t => t.name)
        const used = new Set()
        for (const cap in WANT[server]) { const t = pick(list, WANT[server][cap], used); if (t) this.tools[server][cap] = t }
        this.live[server] = Object.keys(this.tools[server]).length === Object.keys(WANT[server]).length
        if (!this.live[server]) this.note = 'Swiggy ' + server + ' MCP is missing some tools, so those steps are simulated.'
      } catch (e) {
        this.live[server] = false
        this.note = 'Swiggy MCP not reachable (' + e.message + '), so everything is simulated.'
      }
    }
    return this.live
  },
  isLive(cap) { return !!(this.tools.food[cap] && this.live.food) || !!(this.tools.dineout[cap] && this.live.dineout) },
  async call(cap, args) {
    const server = WANT.food[cap] ? 'food' : 'dineout'
    const t = this.tools[server][cap]
    if (!t || !this.live[server]) return Sim[cap](args)
    // NOTE: arguments are passed in MessMate's shape; check them against t.inputSchema once connected.
    const out = unwrap(await relay(server, 'tools/call', { name: t.name, arguments: args || {} }))
    return Object.assign({ simulated: false, tool: t.name }, out)
  }
}
;['getAddresses', 'searchRestaurants', 'getMenu', 'updateCart', 'getCart', 'getCoupons', 'placeOrder', 'trackOrder', 'searchDineout', 'getSlots', 'bookTable']
  .forEach(cap => { Swiggy[cap] = args => Swiggy.call(cap, args) })
root.Swiggy = Swiggy
})(this)
