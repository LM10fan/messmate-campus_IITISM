/* MessMate · Party engine — pure functions, no DOM, no network.
   Every price, split and budget check happens here, in integer paise.
   Never ask an LLM for any of these numbers. */
(function (root) {
'use strict'

const toP = r => Math.round(Number(r || 0) * 100)          // rupees -> paise
const GST_FOOD = 0.05, GST_FEES = 0.18
const uid = () => Math.random().toString(36).slice(2, 9)

/* ---------- Plan object & the mode rule ---------- */
// 1 person = stag, 2 = duo, 3+ = squad. Mode is always derived; override only pins it.
function modeFor(n) { return n >= 3 ? 'squad' : n === 2 ? 'duo' : 'stag' }

function person(name, host) { return { id: uid(), name: name || 'Friend', diet: 'veg', budget: 200, host: !!host } }

function createPlan(hostName) {
  const plan = {
    v: 1,
    party: [person(hostName || 'You', true)],
    context: { time: '', hostelGate: 'Amber Hostel · Main Gate', curfew: '23:00', messHours: '19:30-21:30' },
    cart: { restaurantId: null, items: [], coupon: 'auto' },           // Food cart
    dineout: { venueId: null, date: '', slot: null, guests: 2, booking: null }, // Dineout cart, independent
    override: null, mode: 'stag',
    joinBy: null, locked: false, collectorId: null, order: null
  }
  syncMode(plan)
  return plan
}

const hostOf = plan => plan.party.find(p => p.host) || plan.party[0]

function syncMode(plan) {
  plan.mode = plan.override || modeFor(plan.party.length)
  if (!plan.party.some(p => p.id === plan.collectorId)) plan.collectorId = hostOf(plan).id
  return plan.mode
}

function setOverride(plan, mode) {
  plan.override = ['stag', 'duo', 'squad'].includes(mode) ? mode : null
  return syncMode(plan)
}

// Adding or removing people keeps cart, budgets and time; only the mode re-derives.
function addPerson(plan, name) {
  if (isLocked(plan)) throw Error('The cart is locked, so nobody else can join.')
  const p = person(name || 'Friend ' + plan.party.length, false)
  plan.party.push(p)
  plan.dineout.guests = plan.party.length
  syncMode(plan)
  return p
}

function removePerson(plan, id) {
  const p = plan.party.find(x => x.id === id)
  if (!p || p.host) return false
  if (isLocked(plan)) throw Error('The cart is locked.')
  plan.party = plan.party.filter(x => x.id !== id)
  plan.dineout.guests = plan.party.length
  const h = hostOf(plan)
  plan.cart.items.forEach(it => { if (it.owner === id) { it.owner = h.id; it.note = 'was ' + p.name + '’s' } })
  syncMode(plan)
  return true
}

/* ---------- time & constraints ---------- */
const mins = hhmm => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? (+m[1]) * 60 + (+m[2]) : null }
const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }
function nowMins(plan, date) { const t = mins(plan.context.time); if (t != null) return t; const d = date || new Date(); return d.getHours() * 60 + d.getMinutes() }
function isOpen(rest, at) {
  if (rest.open == null) return true
  const [a, b] = rest.open
  return a <= b ? at >= a && at < b : at >= a || at < b          // window may cross midnight
}
function inWindow(range, at) {
  const [a, b] = String(range || '').split(/[-–]/).map(mins)
  if (a == null || b == null) return false
  return a <= b ? at >= a && at < b : at >= a || at < b
}
// minutes between arrival and curfew, curfew assumed later today or past midnight
function curfewMargin(plan, rest, at) {
  const c = mins(plan.context.curfew); if (c == null) return Infinity
  const arrive = at + (rest.eta ? rest.eta[1] : 40)
  let cur = c; if (cur < at) cur += 1440
  return cur - arrive
}

/* ---------- cart ---------- */
function isLocked(plan, now) {
  if (plan.locked) return true
  if (plan.joinBy && (now || Date.now()) >= plan.joinBy) { plan.locked = true; return true }
  return false
}

function addItem(plan, item, owner) {
  if (isLocked(plan)) throw Error('The cart is locked.')
  if (plan.cart.restaurantId && plan.cart.restaurantId !== item.restaurantId) throw Error('Your cart has items from another restaurant.')
  plan.cart.restaurantId = item.restaurantId
  const o = owner || hostOf(plan).id
  const ex = plan.cart.items.find(x => x.key === item.key && x.owner === o)
  if (ex) ex.qty++
  else plan.cart.items.push({ key: item.key, name: item.name, price: item.price, packaging: item.packaging || 0, veg: !!item.veg, qty: 1, owner: o })
}

function changeQty(plan, key, owner, d) {
  if (isLocked(plan)) throw Error('The cart is locked.')
  const it = plan.cart.items.find(x => x.key === key && x.owner === owner)
  if (!it) return
  it.qty += d
  if (it.qty <= 0) plan.cart.items = plan.cart.items.filter(x => x !== it)
  if (!plan.cart.items.length) plan.cart.restaurantId = null
}

function clearCart(plan) { plan.cart.items = []; plan.cart.restaurantId = null }

// What the Swiggy cart should hold: quantities per menu item (owners live only in the Plan)
function cartLines(items) {
  const m = {}
  items.forEach(it => { m[it.key] = (m[it.key] || 0) + it.qty })
  return Object.keys(m).map(key => ({ key, qty: m[key] }))
}

/* ---------- the all-in bill ---------- */
function couponDiscount(c, itemsP, deliveryP) {
  if (!c) return { items: 0, delivery: 0, ok: false }
  if (itemsP < toP(c.min)) return { items: 0, delivery: 0, ok: false, why: 'Add ' + rs(toP(c.min) - itemsP) + ' more' }
  if (c.type === 'pct') return { items: Math.min(Math.round(itemsP * c.value / 100), toP(c.cap || Infinity)), delivery: 0, ok: true }
  if (c.type === 'flat') return { items: Math.min(toP(c.value), itemsP), delivery: 0, ok: true }
  if (c.type === 'freedel') return { items: 0, delivery: deliveryP, ok: true }
  return { items: 0, delivery: 0, ok: false }
}

function bill(items, rest, coupon) {
  const itemsP = items.reduce((s, i) => s + toP(i.price) * i.qty, 0)
  const packP = items.reduce((s, i) => s + toP(i.packaging) * i.qty, 0)
  const empty = !items.length
  const deliveryP = empty ? 0 : toP(rest && rest.deliveryFee)
  const platformP = empty ? 0 : toP(rest && rest.platformFee != null ? rest.platformFee : 10)
  const d = couponDiscount(coupon, itemsP, deliveryP)
  const gstFoodP = Math.round((itemsP - d.items + packP) * GST_FOOD)
  const gstFeesP = Math.round((deliveryP - d.delivery + platformP) * GST_FEES)
  const totalP = itemsP + packP + deliveryP + platformP - d.items - d.delivery + gstFoodP + gstFeesP
  return { itemsP, packP, deliveryP, platformP, discItemsP: d.items, discDeliveryP: d.delivery, discountP: d.items + d.delivery,
    gstFoodP, gstFeesP, gstP: gstFoodP + gstFeesP, totalP, coupon: d.ok ? coupon : null }
}

// Best coupon = the eligible one that gives the lowest all-in total
function bestCoupon(items, rest, coupons) {
  let best = { coupon: null, bill: bill(items, rest, null) }
  for (const c of coupons || []) {
    const b = bill(items, rest, c)
    if (b.coupon && b.totalP < best.bill.totalP) best = { coupon: c, bill: b }
  }
  return best
}

function chosenBill(plan, rest, coupons) {
  const pick = plan.cart.coupon
  if (pick === 'none') return { coupon: null, bill: bill(plan.cart.items, rest, null), auto: false }
  if (pick && pick !== 'auto') {
    const c = (coupons || []).find(x => x.code === pick)
    const b = bill(plan.cart.items, rest, c)
    if (b.coupon) return { coupon: c, bill: b, auto: false }
  }
  return Object.assign(bestCoupon(plan.cart.items, rest, coupons), { auto: true })
}

/* ---------- splitting, exact to the paisa ---------- */
// Split total paise across weights; remainders go to the largest fractions so the sum is exact.
function allocate(totalP, weights) {
  const n = weights.length
  if (!n) return []
  let w = weights.map(x => Math.max(0, x)), W = w.reduce((a, b) => a + b, 0)
  if (W === 0) { w = w.map(() => 1); W = n }
  const raw = w.map(x => totalP * x / W), out = raw.map(Math.floor)
  let left = totalP - out.reduce((a, b) => a + b, 0)
  raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i]++; left-- } })
  return out
}

/* Item-wise split:
   - each person pays for their own items and packaging; 'shared' items split equally
   - coupon on items and food GST: in proportion to each person's food
   - delivery, platform fee, their GST and any delivery discount: split equally */
function split(plan, b) {
  const ps = plan.party, n = ps.length, idx = {}
  ps.forEach((p, i) => { idx[p.id] = i })
  const host = idx[hostOf(plan).id]
  const own = ps.map(() => 0), pack = ps.map(() => 0), lines = ps.map(() => [])
  for (const it of plan.cart.items) {
    const v = toP(it.price) * it.qty, k = toP(it.packaging) * it.qty
    if (it.owner === 'shared') {
      allocate(v, ps.map(() => 1)).forEach((x, i) => { own[i] += x })
      allocate(k, ps.map(() => 1)).forEach((x, i) => { pack[i] += x })
      ps.forEach((_, i) => lines[i].push({ name: it.name, qty: it.qty, shared: n }))
    } else {
      const i = idx[it.owner] != null ? idx[it.owner] : host
      own[i] += v; pack[i] += k; lines[i].push({ name: it.name, qty: it.qty })
    }
  }
  const food = own.map((x, i) => x + pack[i])
  const disc = allocate(b.discItemsP, own)
  const gstF = allocate(b.gstFoodP, food.map((x, i) => x - disc[i]))
  const eq = ps.map(() => 1)
  const fees = allocate(b.deliveryP + b.platformP + b.gstFeesP - b.discDeliveryP, eq)
  return ps.map((p, i) => {
    const totalP = own[i] + pack[i] - disc[i] + gstF[i] + fees[i]
    const budgetP = toP(p.budget)
    return { id: p.id, name: p.name, diet: p.diet, lines: lines[i], itemsP: own[i], packP: pack[i], discP: disc[i],
      gstP: gstF[i], feesP: fees[i], totalP, budgetP, overP: Math.max(0, totalP - budgetP) }
  })
}

/* ---------- Stag: open-now search within a budget cap ---------- */
function cheapestFor(menu, diet) {
  const avail = (menu || []).filter(m => m.available !== false && !m.side && (m.serves || 1) === 1)
  const pool = diet === 'veg' ? avail.filter(m => m.veg) : (avail.filter(m => !m.veg).length ? avail.filter(m => !m.veg) : avail)
  return pool.slice().sort((a, b) => a.price - b.price)[0] || null
}

function stagSearch(plan, restaurants, menus, coupons, query, date) {
  const at = nowMins(plan, date), me = hostOf(plan), capP = toP(me.budget), q = (query || '').trim().toLowerCase()
  return restaurants.map(r => {
    const menu = menus[r.id] || [], cheap = cheapestFor(menu, me.diet)
    const from = cheap ? bestCoupon([Object.assign({}, cheap, { qty: 1 })], r, coupons).bill.totalP : null
    const open = isOpen(r, at)
    const match = !q || r.name.toLowerCase().includes(q) || (r.cuisine || '').toLowerCase().includes(q) || menu.some(m => m.name.toLowerCase().includes(q))
    return { r, open, fromP: from, fits: from != null && from <= capP, match }
  }).filter(x => x.match).sort((a, b) => (b.open - a.open) || (b.fits - a.fits) || ((a.fromP || 1e12) - (b.fromP || 1e12)))
}

/* ---------- Duo: meals for two ---------- */
function mealsForTwo(plan, rest, menu, coupons) {
  const veg = plan.party.some(p => p.diet === 'veg')
  const capP = plan.party.reduce((s, p) => s + toP(p.budget), 0)
  return (menu || []).filter(m => (m.serves || 1) >= 2 && m.available !== false && (!veg || m.veg)).map(m => {
    const b = bestCoupon([Object.assign({}, m, { qty: 1 })], rest, coupons).bill
    return { item: m, totalP: b.totalP, fits: b.totalP <= capP }
  }).sort((a, b) => a.totalP - b.totalP)
}

/* ---------- Squad: merge diets & budgets, rank two options ---------- */
function mergeParty(plan) {
  const veg = plan.party.filter(p => p.diet === 'veg').length
  const budgets = plan.party.map(p => toP(p.budget))
  return { veg, nonveg: plan.party.length - veg, totalBudgetP: budgets.reduce((a, b) => a + b, 0), tightestP: Math.min(...budgets) }
}

function rankOptions(plan, restaurants, menus, coupons, date) {
  const at = nowMins(plan, date), merged = mergeParty(plan)
  const opts = restaurants.map(r => {
    const menu = menus[r.id] || [], flags = [], items = []
    if (!isOpen(r, at)) flags.push('Closed right now')
    for (const p of plan.party) {
      const pick = cheapestFor(menu, p.diet)
      if (!pick) { flags.push('Nothing ' + (p.diet === 'veg' ? 'veg' : '') + ' for ' + p.name); continue }
      const ex = items.find(x => x.key === pick.key && x.owner === p.id)
      if (ex) ex.qty++; else items.push({ key: pick.key, name: pick.name, price: pick.price, packaging: pick.packaging || 0, veg: pick.veg, qty: 1, owner: p.id })
    }
    const best = bestCoupon(items, r, coupons)
    const shares = split(Object.assign({}, plan, { cart: { items } }), best.bill)
    shares.forEach(s => { if (s.overP) flags.push(s.name + ' over budget by ' + rs(s.overP)) })
    const margin = curfewMargin(plan, r, at)
    if (margin < 0) flags.push('Arrives ' + (-margin) + ' min after curfew')
    const reasons = []
    reasons.push(rs(best.bill.totalP) + ' all-in · about ' + rs(Math.ceil(best.bill.totalP / plan.party.length)) + ' a head')
    if (!shares.some(s => s.overP)) reasons.push('Everyone stays within budget')
    if (merged.veg && !flags.some(f => f.startsWith('Nothing'))) reasons.push('Covers ' + merged.veg + ' veg' + (merged.nonveg ? ' and ' + merged.nonveg + ' non-veg' : ''))
    if (margin >= 0 && isFinite(margin)) reasons.push('Arrives by ' + hhmm(at + r.eta[1]) + ', ' + margin + ' min before curfew')
    if (best.coupon) reasons.push(best.coupon.code + ' saves ' + rs(best.bill.discountP))
    return { r, items, bill: best.bill, coupon: best.coupon, shares, flags, reasons }
  })
  return opts.sort((a, b) => a.flags.length - b.flags.length || a.bill.totalP - b.bill.totalP).slice(0, 2)
}

/* ---------- before confirming: compare with the live cart ---------- */
// Never substitutes. Returns what needs the user's approval.
function reconcile(items, live) {
  const L = {}
  ;(live && live.items || []).forEach(x => { L[x.key] = x })
  const want = cartLines(items), unavailable = [], priceChanged = [], missing = []
  for (const w of want) {
    const x = L[w.key], name = (items.find(i => i.key === w.key) || {}).name
    if (!x) missing.push({ key: w.key, name })
    else if (x.available === false) unavailable.push({ key: w.key, name: x.name || name })
    else if (x.qty !== w.qty) missing.push({ key: w.key, name, want: w.qty, got: x.qty })
    const local = items.find(i => i.key === w.key)
    if (x && x.available !== false && local && toP(x.price) !== toP(local.price)) priceChanged.push({ key: w.key, name, from: local.price, to: x.price })
  }
  return { ok: !unavailable.length && !priceChanged.length && !missing.length, unavailable, priceChanged, missing }
}

function canPlace(plan, actorId) { return hostOf(plan).id === actorId }

function rs(p) { const neg = p < 0; p = Math.abs(p); const r = Math.floor(p / 100), c = p % 100; return (neg ? '−' : '') + '₹' + r.toLocaleString('en-IN') + (c ? '.' + String(c).padStart(2, '0') : '') }

const api = { toP, rs, modeFor, createPlan, person, hostOf, syncMode, setOverride, addPerson, removePerson, mins, hhmm, nowMins, isOpen, inWindow,
  curfewMargin, isLocked, addItem, changeQty, clearCart, cartLines, couponDiscount, bill, bestCoupon, chosenBill, allocate, split,
  cheapestFor, stagSearch, mealsForTwo, mergeParty, rankOptions, reconcile, canPlace }
if (typeof module !== 'undefined' && module.exports) module.exports = api
else root.PartyEngine = api
})(this)
