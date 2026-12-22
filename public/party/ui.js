/* MessMate · Party tab (three-mode adaptive engine).
   UI only: every number comes from PartyEngine; every Swiggy call goes through Swiggy (mcp.js). */
(() => {
'use strict'
const E = window.PartyEngine, SW = window.Swiggy, SIM = window.SwiggySim
const KEY = 'mm-party-v1', el = id => document.getElementById(id), rs = E.rs, P = E.toP
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

let plan; try { plan = JSON.parse(localStorage.getItem(KEY)) } catch (e) {}
if (!plan || plan.v !== 1) plan = E.createPlan('You')
E.syncMode(plan)
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(plan)) } catch (e) {} }

const ui = { ready: false, sub: 'delivery', actor: E.hostOf(plan).id, owner: null, rests: [], menus: {}, coupons: [], addressId: null,
  openRest: plan.cart.restaurantId, query: '', busy: '', msg: '', confirm: null, approval: null, unavail: {}, track: null,
  venues: [], slots: [], lastHead: null, joinMins: 10 }

/* ---------- icons (stroke, 24px grid) ---------- */
const PATHS = {
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  mess: '<path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3Zm0 0v7"/>',
  star: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  duo: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1"/><circle cx="17" cy="7" r="3"/><path d="M18 13.2a4.5 4.5 0 0 1 3.5 4.4V19"/>',
  squad: '<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2.5"/><circle cx="19" cy="10" r="2.5"/><path d="M7 20v-1.5a5 5 0 0 1 10 0V20M1.5 19v-.5A3.5 3.5 0 0 1 5 15M22.5 19v-.5A3.5 3.5 0 0 0 19 15"/>',
  ride: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-2-7h4l2 4M13 10l-2-4H8"/>',
  table: '<path d="M3 9h18M5 9v11M19 9v11M8 4h8l2 5H6z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  receipt: '<path d="M5 2v20l2.3-1.5L9.7 22l2.3-1.5 2.3 1.5 2.4-1.5L19 22V2l-2.3 1.5L14.3 2 12 3.5 9.7 2 7.3 3.5z"/><path d="M15 8H9M15 12H9M13 16H9"/>',
  spark: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  chev: '<path d="m9 18 6-6-6-6"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  crown: '<path d="m2 6 4 11h12l4-11-6 5-4-7-4 7z"/><path d="M6 21h12"/>',
  flask: '<path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/>',
  wallet: '<path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15v13H5a2 2 0 0 1-2-2V5"/><path d="M16 14h.01"/>',
  bag: '<path d="M6 7h12l1 14H5z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>'
}
const ic = (n, cls) => '<svg class="pt-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + PATHS[n] + '</svg>'

const MODES = {
  stag: { t: 'Stag', ic: 'user', d: 'Ordering solo. We keep you under your budget and show the full price before you pay.' },
  duo: { t: 'Duo', ic: 'duo', d: 'Two of you, one cart. Split item by item, or book a table instead.' },
  squad: { t: 'Squad', ic: 'squad', d: 'Group order. We merge diets and budgets, rank the best picks and lock the cart on time.' }
}
const HUES = [24, 262, 168, 340, 205, 45, 290, 120]
const hue = i => HUES[i % HUES.length]
const initials = n => (String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase()
const avatar = (p, i, sm) => '<span class="pt-av' + (sm ? ' sm' : '') + '" style="--h:' + hue(i) + '">' + esc(initials(p.name)) + '</span>'
const idxOf = id => plan.party.findIndex(p => p.id === id)
const restOf = id => ui.rests.find(r => r.id === id)
const nameOf = id => id === 'shared' ? 'Shared' : ((plan.party.find(p => p.id === id) || {}).name || '?')
const isHost = () => E.canPlace(plan, ui.actor)
const simTag = cap => SW.isLive(cap) ? '' : '<span class="pt-sim">Simulated</span>'
const thumb = r => { let h = 0; for (const c of r.name) h = (h * 31 + c.charCodeAt(0)) % 360; return '<span class="pt-thumb" style="--h:' + h + '">' + esc(initials(r.name)) + '</span>' }
const cardHead = (icon, title, extra, sub) => '<header class="pt-ch"><span class="pt-chi">' + ic(icon) + '</span><div class="pt-cht"><h3>' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (extra || '') + '</header>'

/* ---------- data ---------- */
async function boot() {
  ui.busy = 'Connecting to Swiggy…'; draw()
  await SW.connect()
  try {
    const [a, r, c] = await Promise.all([SW.getAddresses(), SW.searchRestaurants({}), SW.getCoupons({})])
    ui.addressId = (a.addresses && a.addresses[0] || {}).id
    if (a.addresses && a.addresses[0] && !plan.context.hostelGate) plan.context.hostelGate = a.addresses[0].label
    ui.rests = r.restaurants || []
    ui.coupons = c.coupons || []
    const menus = await Promise.all(ui.rests.slice(0, 10).map(x => SW.getMenu({ restaurantId: x.id })))
    menus.forEach((m, i) => { ui.menus[ui.rests[i].id] = m.items || [] })
  } catch (e) { ui.msg = 'Could not load restaurants: ' + e.message }
  ui.busy = ''; ui.ready = true; draw()
}
let pushT
function pushCart() {
  clearTimeout(pushT)
  pushT = setTimeout(() => SW.updateCart({ restaurantId: plan.cart.restaurantId, items: E.cartLines(plan.cart.items) }).catch(e => { ui.msg = 'Cart sync failed: ' + e.message; draw() }), 250)
}
const flushCart = () => { clearTimeout(pushT); return SW.updateCart({ restaurantId: plan.cart.restaurantId, items: E.cartLines(plan.cart.items) }) }

/* ---------- top & mode ---------- */
function topBar() {
  const live = SW.live.food || SW.live.dineout
  return '<div class="pt-top"><button class="pt-iconbtn" data-pa="back" aria-label="Back to Food">' + ic('back') + '</button>'
    + '<div class="pt-brand"><b>Party</b><span>Order together · split fairly</span></div>'
    + '<span class="pt-src ' + (live ? 'live' : 'sim') + '" title="' + esc(SW.note) + '"><i></i>' + (live ? 'Live Swiggy' : 'Simulated') + '</span></div>'
}
function hero() {
  const m = MODES[plan.mode], auto = E.modeFor(plan.party.length), g = E.mergeParty(plan), at = E.nowMins(plan)
  const n = plan.party.length
  return '<section class="pt-hero m-' + plan.mode + '"><div class="pt-hero-top"><span class="pt-hero-ic">' + ic(m.ic) + '</span><div>'
    + '<span class="pt-eyebrow">' + (plan.override ? 'Manual mode' : 'Auto mode · ' + n + (n > 1 ? ' people' : ' person')) + '</span>'
    + '<h2>' + m.t + ' mode</h2><p>' + m.d + '</p></div></div>'
    + '<div class="pt-seg" role="radiogroup" aria-label="Mode">'
    + '<button data-pa="mode" data-v="" class="' + (!plan.override ? 'on' : '') + '">Auto<small>' + MODES[auto].t + '</small></button>'
    + ['stag', 'duo', 'squad'].map(k => '<button data-pa="mode" data-v="' + k + '" class="' + (plan.override === k ? 'on' : '') + '">' + MODES[k].t + '<small>' + (k === 'stag' ? '1' : k === 'duo' ? '2' : '3+') + '</small></button>').join('') + '</div>'
    + '<div class="pt-stats"><div><small>People</small><b>' + n + '</b></div><div><small>' + (n > 1 ? 'Group budget' : 'Budget') + '</small><b>' + rs(g.totalBudgetP) + '</b></div><div><small>Now</small><b>' + E.hhmm(at) + '</b></div><div><small>Curfew</small><b>' + esc(plan.context.curfew || '—') + '</b></div></div></section>'
}

/* ---------- people & context ---------- */
function partyCard() {
  const locked = E.isLocked(plan)
  const actor = '<label class="pt-viewas"><span>Viewing as</span><select data-pf="actor">' + plan.party.map(p => '<option value="' + p.id + '"' + (p.id === ui.actor ? ' selected' : '') + '>' + esc(p.name) + (p.host ? ' · host' : '') + '</option>').join('') + '</select></label>'
  return '<section class="pt-card">' + cardHead('squad', 'Who’s eating?', actor, 'Budgets and diets drive every suggestion')
    + '<div class="pt-people">' + plan.party.map((p, i) => '<div class="pt-person">' + avatar(p, i)
      + '<div class="pt-pmain"><input class="pt-name" data-pf="name" data-id="' + p.id + '" value="' + esc(p.name) + '" aria-label="Name">'
      + '<div class="pt-pmeta">' + (p.host ? '<span class="pt-hostb">' + ic('crown') + 'Host</span>' : '<span class="pt-guestb">Guest</span>')
      + '<div class="pt-diet-seg"><button data-pa="diet" data-id="' + p.id + '" data-v="veg" class="v' + (p.diet === 'veg' ? ' on' : '') + '"><i></i>Veg</button><button data-pa="diet" data-id="' + p.id + '" data-v="nonveg" class="nv' + (p.diet === 'nonveg' ? ' on' : '') + '"><i></i>Non-veg</button></div></div></div>'
      + '<label class="pt-money"><span>₹</span><input type="number" inputmode="numeric" min="0" step="10" data-pf="budget" data-id="' + p.id + '" value="' + p.budget + '" aria-label="Budget for ' + esc(p.name) + '"></label>'
      + (p.host ? '<span class="pt-rm-ph"></span>' : '<button class="pt-iconbtn sm" data-pa="rm" data-id="' + p.id + '"' + (locked ? ' disabled' : '') + ' aria-label="Remove ' + esc(p.name) + '">' + ic('x') + '</button>') + '</div>').join('') + '</div>'
    + '<button class="pt-add" data-pa="add"' + (locked ? ' disabled' : '') + '>' + ic('plus') + 'Add a friend</button>'
    + (locked ? '<p class="pt-banner warn">' + ic('lock') + 'The cart is locked, so nobody else can join.</p>' : '') + '</section>'
}
function contextCard() {
  const c = plan.context, at = E.nowMins(plan), mess = E.inWindow(c.messHours, at)
  return '<details class="pt-card pt-ctx"><summary>' + cardHead('pin', 'Hostel & timing', '<span class="pt-editlink">' + ic('edit') + 'Edit</span>') + '<div class="pt-chips-ro">'
    + '<span>' + ic('clock') + E.hhmm(at) + (c.time ? '' : ' · now') + '</span><span>' + ic('pin') + esc(c.hostelGate) + '</span><span>' + ic('moon') + 'Curfew ' + esc(c.curfew) + '</span><span>' + ic('mess') + 'Mess ' + esc(c.messHours) + '</span></div></summary>'
    + '<div class="pt-form"><label><span>Time</span><input data-pf="ctx" data-k="time" placeholder="Now (HH:MM)" value="' + esc(c.time) + '"></label>'
    + '<label><span>Curfew</span><input data-pf="ctx" data-k="curfew" value="' + esc(c.curfew) + '"></label>'
    + '<label class="wide"><span>Drop point</span><input data-pf="ctx" data-k="hostelGate" value="' + esc(c.hostelGate) + '"></label>'
    + '<label class="wide"><span>Mess hours</span><input data-pf="ctx" data-k="messHours" value="' + esc(c.messHours) + '"></label></div>'
    + (mess ? '<p class="pt-banner info">' + ic('mess') + 'Your mess is serving right now (' + esc(c.messHours) + ').</p>' : '') + '</details>'
}
function subtabs() {
  return '<div class="pt-tabs"><button data-pa="sub" data-v="delivery" class="' + (ui.sub !== 'dineout' ? 'on' : '') + '">' + ic('ride') + 'Delivery</button><button data-pa="sub" data-v="dineout" class="' + (ui.sub === 'dineout' ? 'on' : '') + '">' + ic('table') + 'Dineout table</button></div>'
}

/* ---------- squad ---------- */
const left = () => { const s = Math.max(0, Math.round((plan.joinBy - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
function squadCard() {
  const g = E.mergeParty(plan), opts = E.rankOptions(plan, ui.rests, ui.menus, ui.coupons), locked = E.isLocked(plan)
  let h = '<section class="pt-card">' + cardHead('spark', 'Best picks for your squad', '', g.veg + ' veg · ' + g.nonveg + ' non-veg · tightest budget ' + rs(g.tightestP))
  h += '<div class="pt-opts">' + opts.map((o, i) => '<article class="pt-opt' + (o.flags.length ? ' warn' : '') + (i === 0 ? ' pt-best' : '') + '">'
    + (i === 0 && !o.flags.length ? '<span class="pt-ribbon">Best match</span>' : '')
    + '<div class="pt-opt-h">' + thumb(o.r) + '<div><small>Option ' + (i + 1) + '</small><b>' + esc(o.r.name) + '</b></div><div class="pt-opt-p"><b>' + rs(o.bill.totalP) + '</b><small>' + rs(Math.ceil(o.bill.totalP / plan.party.length)) + ' / head</small></div></div>'
    + '<ul>' + o.reasons.slice(1).map(r => '<li>' + ic('check') + esc(r) + '</li>').join('') + o.flags.map(f => '<li class="flag">' + ic('alert') + esc(f) + '</li>').join('') + '</ul>'
    + '<button class="pt-btn ' + (i === 0 ? 'dark' : '') + '" data-pa="useopt" data-i="' + i + '"' + (locked ? ' disabled' : '') + '>Use this pick</button></article>').join('') + '</div>'
  h += '<p class="pt-fine">Each pick gives everyone the cheapest main dish that matches their diet. You can change items afterwards.</p>'
  h += '<div class="pt-join">'
  if (locked) h += '<span class="pt-join-ic lock">' + ic('lock') + '</span><div><b>Cart locked</b><small>No more joins or changes</small></div>' + (isHost() && !plan.order ? '<button class="pt-btn" data-pa="unlock">Reopen</button>' : '')
  else if (plan.joinBy) h += '<span class="pt-join-ic">' + ic('clock') + '</span><div><b>Join closes in <span data-pcd>' + left() + '</span></b><small>The cart locks automatically</small></div>' + (isHost() ? '<button class="pt-btn" data-pa="lock">Lock now</button>' : '')
  else h += '<span class="pt-join-ic">' + ic('clock') + '</span><div><b>Join window</b><small>' + (isHost() ? 'Give friends time to add items, then lock' : 'The host decides when the cart locks') + '</small></div>'
    + (isHost() ? '<div class="pt-join-act"><select data-pf="joinMins" aria-label="Minutes">' + [2, 5, 10, 15].map(m => '<option value="' + m + '"' + (m === ui.joinMins ? ' selected' : '') + '>' + m + ' min</option>').join('') + '</select><button class="pt-btn dark" data-pa="openjoin">Start</button></div>' : '')
  return h + '</div></section>'
}

/* ---------- restaurants & menu ---------- */
function restList() {
  const res = E.stagSearch(plan, ui.rests, ui.menus, ui.coupons, ui.query)
  const stag = plan.mode === 'stag', show = stag ? res.filter(x => x.open) : res, closed = res.length - show.length
  return show.map(x => '<button class="pt-rest' + (x.open ? '' : ' off') + (plan.cart.restaurantId === x.r.id ? ' cur' : '') + '" data-pa="rest" data-id="' + x.r.id + '">' + thumb(x.r)
    + '<span class="pt-rest-b"><b>' + esc(x.r.name) + '</b><small>' + esc(x.r.cuisine || '') + '</small>'
    + '<span class="pt-meta"><span class="pt-rate">' + ic('star') + x.r.rating + '</span><span>' + ic('clock') + x.r.eta[0] + '–' + x.r.eta[1] + ' min</span>' + (x.r.km != null ? '<span>' + x.r.km + ' km</span>' : '') + '</span>'
    + '<span class="pt-tags">' + (!x.open ? '<i class="bad">Closed now</i>' : '') + (stag && x.fromP != null && !x.fits ? '<i class="bad">Over your cap</i>' : '') + (plan.cart.restaurantId === x.r.id ? '<i class="ok">In your cart</i>' : '') + '</span></span>'
    + '<span class="pt-rest-p">' + (x.fromP != null ? '<small>from</small><b>' + rs(x.fromP) + '</b><small>all-in</small>' : '') + '</span>' + ic('chev', 'pt-chev') + '</button>').join('')
    + (closed ? '<p class="pt-fine center">' + closed + ' more ' + (closed > 1 ? 'restaurants are' : 'restaurant is') + ' closed right now</p>' : '')
    + (show.length ? '' : '<div class="pt-empty">' + ic('search') + '<b>No matches</b><span>Try another dish or restaurant.</span></div>')
}
function restCard() {
  const cap = rs(P(E.hostOf(plan).budget))
  return '<section class="pt-card">' + cardHead('bag', plan.mode === 'stag' ? 'Open now, within your ' + cap + ' cap' : 'Choose a restaurant', simTag('searchRestaurants'), plan.mode === 'stag' ? 'Prices include packing, fees, GST and the best coupon' : 'One restaurant per order, delivered together')
    + '<label class="pt-search">' + ic('search') + '<input data-pf="q" placeholder="Search restaurants or dishes" value="' + esc(ui.query) + '"></label>'
    + '<div id="ptRests" class="pt-rests">' + restList() + '</div></section>'
}
function menuCard() {
  const r = restOf(ui.openRest), menu = ui.menus[ui.openRest] || [], locked = E.isLocked(plan), multi = plan.mode !== 'stag'
  if (!ui.owner || !(ui.owner === 'shared' || plan.party.some(p => p.id === ui.owner))) ui.owner = ui.actor
  const forOwner = multi ? ui.owner : E.hostOf(plan).id
  let h = '<section class="pt-card"><div class="pt-menu-h"><button class="pt-iconbtn" data-pa="rests" aria-label="All restaurants">' + ic('back') + '</button>' + thumb(r)
    + '<div><h3>' + esc(r.name) + '</h3><span class="pt-meta"><span class="pt-rate">' + ic('star') + r.rating + '</span><span>' + ic('clock') + r.eta[0] + '–' + r.eta[1] + ' min</span><span>' + esc(r.cuisine || '') + '</span></span></div></div>'
  if (multi) h += '<div class="pt-owner"><span>Adding for</span><div>' + plan.party.map((p, i) => '<button data-pa="owner" data-id="' + p.id + '" class="' + (ui.owner === p.id ? 'on' : '') + '">' + avatar(p, i, 1) + esc(p.name) + '</button>').join('') + '<button data-pa="owner" data-id="shared" class="' + (ui.owner === 'shared' ? 'on' : '') + '"><span class="pt-av sm shared">' + ic('squad') + '</span>Shared</button></div></div>'
  if (plan.mode === 'duo') {
    const m2 = E.mealsForTwo(plan, r, menu, ui.coupons)
    if (m2.length) h += '<div class="pt-two"><span class="pt-eyebrow">Meals for two</span><div class="pt-two-row">' + m2.map(x => '<button data-pa="item" data-key="' + x.item.key + '" data-own="shared"' + (locked ? ' disabled' : '') + '><b>' + esc(x.item.name) + '</b><span>' + rs(x.totalP) + ' all-in</span><i class="' + (x.fits ? 'ok' : 'bad') + '">' + (x.fits ? 'Fits both budgets' : 'Over your budgets') + '</i></button>').join('') + '</div></div>'
  }
  h += '<div class="pt-menu">' + menu.map(m => {
    const inCart = plan.cart.items.find(x => x.key === m.key && x.owner === forOwner), off = m.available === false
    return '<div class="pt-item' + (off ? ' off' : '') + '"><i class="pt-diet ' + (m.veg ? 'v' : 'nv') + '" title="' + (m.veg ? 'Veg' : 'Non-veg') + '"></i><div class="pt-item-b"><b>' + esc(m.name) + '</b><span>₹' + m.price + (m.serves > 1 ? ' · serves ' + m.serves : '') + '</span>'
      + '<small>' + (m.packaging ? '+ ₹' + m.packaging + ' packing' : '') + (off ? ' · Unavailable' : '') + '</small></div>'
      + (inCart ? stepper(inCart, locked) : '<button class="pt-addbtn" data-pa="item" data-key="' + m.key + '"' + (locked || off ? ' disabled' : '') + ' aria-label="Add ' + esc(m.name) + '">' + ic('plus') + 'Add</button>') + '</div>'
  }).join('') + '</div>'
  return h + '</section>'
}
const stepper = (it, locked) => '<div class="pt-step"><button data-pa="dec" data-key="' + it.key + '" data-own="' + it.owner + '"' + (locked ? ' disabled' : '') + ' aria-label="Remove one">' + ic('minus') + '</button><b>' + it.qty + '</b><button data-pa="inc" data-key="' + it.key + '" data-own="' + it.owner + '"' + (locked ? ' disabled' : '') + ' aria-label="Add one">' + ic('plus') + '</button></div>'

/* ---------- cart, bill, split ---------- */
function billRows(b) {
  const rows = [['Item total', b.itemsP], ['Packaging', b.packP], ['Delivery fee', b.deliveryP], ['Platform fee', b.platformP], ['GST & charges', b.gstP]]
  if (b.discItemsP) rows.push(['Coupon · ' + b.coupon.code, -b.discItemsP])
  if (b.discDeliveryP) rows.push(['Coupon · ' + b.coupon.code + ' (delivery)', -b.discDeliveryP])
  return '<div class="pt-bill">' + rows.filter(r => r[1]).map(r => '<div><span>' + esc(r[0]) + '</span><span' + (r[1] < 0 ? ' class="save"' : '') + '>' + rs(r[1]) + '</span></div>').join('')
    + '<div class="tot"><span>To pay</span><span>' + rs(b.totalP) + '</span></div>' + (b.discountP ? '<p class="pt-saved">' + ic('tag') + 'You save ' + rs(b.discountP) + ' on this order</p>' : '') + '</div>'
}
function cartCard() {
  const r = restOf(plan.cart.restaurantId), locked = E.isLocked(plan), multi = plan.mode !== 'stag'
  if (!plan.cart.items.length || !r) return '<section class="pt-card">' + cardHead('receipt', 'Your order') + '<div class="pt-empty">' + ic('bag') + '<b>Your cart is empty</b><span>Pick a restaurant and add a dish. The full price, split and budgets show up here.</span></div></section>'
  const ch = E.chosenBill(plan, r, ui.coupons), b = ch.bill, host = E.hostOf(plan)
  let h = '<section class="pt-card pt-cart">' + cardHead('receipt', 'Your order', locked ? '<span class="pt-lockb">' + ic('lock') + 'Locked</span>' : '<button class="pt-textbtn" data-pa="clear">Clear</button>', esc(r.name) + ' · ' + r.eta[0] + '–' + r.eta[1] + ' min')
  h += '<div class="pt-lines">' + plan.cart.items.map(it => {
    const i = idxOf(it.owner)
    return '<div class="pt-line' + (ui.unavail[it.key] ? ' off' : '') + '"><i class="pt-diet ' + (it.veg ? 'v' : 'nv') + '"></i><div class="pt-line-b"><b>' + esc(it.name) + '</b><small>' + rs(P(it.price) * it.qty)
      + (multi ? ' · ' + (it.owner === 'shared' ? 'Shared' : esc(nameOf(it.owner))) : '') + (it.note ? ' · ' + esc(it.note) : '') + (ui.unavail[it.key] ? ' · <em>Unavailable</em>' : '') + '</small></div>'
      + (multi && i >= 0 ? avatar(plan.party[i], i, 1) : '') + stepper(it, locked) + '</div>'
  }).join('') + '</div>'
  h += '<label class="pt-coupon">' + ic('tag') + '<select data-pf="coupon" aria-label="Coupon"><option value="auto"' + (plan.cart.coupon === 'auto' ? ' selected' : '') + '>Best coupon' + (ch.auto && ch.coupon ? ' · ' + ch.coupon.code + ' applied' : ch.auto ? ' · none apply yet' : '') + '</option>'
    + ui.coupons.map(c => { const d = E.couponDiscount(c, b.itemsP, b.deliveryP); return '<option value="' + c.code + '"' + (plan.cart.coupon === c.code ? ' selected' : '') + (d.ok ? '' : ' disabled') + '>' + c.code + ' · ' + esc(c.desc) + (d.ok ? '' : ' (' + (d.why || 'not eligible') + ')') + '</option>' }).join('')
    + '<option value="none"' + (plan.cart.coupon === 'none' ? ' selected' : '') + '>No coupon</option></select>' + simTag('getCoupons') + '</label>'
  h += billRows(b)
  if (plan.mode === 'stag') {
    const cap = P(host.budget), pct = Math.min(100, cap ? b.totalP / cap * 100 : 100), over = b.totalP > cap
    h += '<div class="pt-cap"><div class="pt-cap-h"><span>' + ic('wallet') + 'Budget cap ' + rs(cap) + '</span><b class="' + (over ? 'bad' : 'good') + '">' + (over ? 'Over by ' + rs(b.totalP - cap) : rs(cap - b.totalP) + ' left') + '</b></div><div class="pt-meter"><i style="width:' + pct + '%" class="' + (over ? 'bad' : '') + '"></i></div></div>'
  } else h += splitCard(b)
  return h + '</section>'
}
function splitCard(b) {
  const s = E.split(plan, b), avg = Math.ceil(b.totalP / plan.party.length)
  const flash = ui.lastHead != null && ui.lastHead !== avg; ui.lastHead = avg
  return '<div class="pt-split"><div class="pt-head' + (flash ? ' pt-flash' : '') + '"><div><small>Per head · average</small><b>' + rs(avg) + '</b></div><span>' + plan.party.length + ' people<br>updates live</span></div>'
    + s.map((x, i) => {
      const pct = x.budgetP ? Math.min(100, x.totalP / x.budgetP * 100) : 100
      return '<div class="pt-share' + (x.overP ? ' over' : '') + '"><div class="pt-row">' + avatar(plan.party[i], i) + '<div class="pt-share-b"><b>' + esc(x.name) + '</b><small>' + (x.lines.length ? x.lines.map(l => esc(l.name) + ' ×' + l.qty + (l.shared ? ' ÷' + l.shared : '')).join(', ') : 'Nothing yet, pays their share of fees') + '</small></div><div class="pt-share-t"><b>' + rs(x.totalP) + '</b><small>of ' + rs(x.budgetP) + '</small></div></div>'
        + '<div class="pt-meter sm"><i style="width:' + pct + '%" class="' + (x.overP ? 'bad' : '') + '"></i></div>'
        + '<div class="pt-share-d"><span>Food ' + rs(x.itemsP + x.packP - x.discP) + '</span><span>GST ' + rs(x.gstP) + '</span><span>Fees ' + rs(x.feesP) + '</span>' + (x.overP ? '<em>Over by ' + rs(x.overP) + '</em>' : '') + '</div></div>'
    }).join('')
    + '<p class="pt-fine">Everyone pays for their own items and packing. Shared items are split equally. The coupon and food GST follow each person’s food, while delivery, platform fee and their GST are split equally.</p></div>'
}
function checkoutCard() {
  if (!plan.cart.items.length) return ''
  const host = E.hostOf(plan), multi = plan.mode !== 'stag'
  let h = '<section class="pt-card">' + cardHead('shield', 'Drop & checkout', '', 'One delivery, one OTP')
  h += '<div class="pt-droprow"><span class="pt-drop-ic">' + ic('pin') + '</span><div><b>' + esc(plan.context.hostelGate) + '</b><small>Single drop at the gate</small></div></div>'
  if (multi) h += '<label class="pt-field"><span>Collector · gets the OTP and the rider’s call</span><select data-pf="collector"' + (isHost() ? '' : ' disabled') + '>' + plan.party.map(p => '<option value="' + p.id + '"' + (p.id === plan.collectorId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></label>'
  if (ui.approval) h += approvalCard()
  else if (ui.confirm) h += '<div class="pt-confirm"><span class="pt-eyebrow">' + ic('check') + 'Swiggy cart re-checked ' + simTag('getCart') + '</span><p>Everything is available at these prices.</p><div class="pt-confirm-t"><small>You pay</small><b>' + rs(ui.confirm.totalP) + '</b></div><div class="pt-actions"><button class="pt-btn" data-pa="noconfirm">Back</button><button class="pt-cta" data-pa="place"' + (ui.busy ? ' disabled' : '') + '>Confirm & place order</button></div></div>'
  else h += '<button class="pt-cta wide" data-pa="review"' + (isHost() && !ui.busy ? '' : ' disabled') + '>Review & confirm</button>'
  if (!isHost()) h += '<p class="pt-banner">' + ic('crown') + 'Only the host (' + esc(host.name) + ') can place the order.</p>'
  return h + '</section>'
}
function approvalCard() {
  const a = ui.approval
  return '<div class="pt-approve"><span class="pt-eyebrow warn">' + ic('alert') + 'Your approval is needed</span>'
    + a.unavailable.map(x => '<p><b>' + esc(x.name) + '</b> is unavailable. Nothing has been swapped in.</p>').join('')
    + a.priceChanged.map(x => '<p><b>' + esc(x.name) + '</b> now costs ₹' + x.to + ' (was ₹' + x.from + ').</p>').join('')
    + a.missing.map(x => '<p><b>' + esc(x.name) + '</b> doesn’t match the Swiggy cart' + (x.want ? ' (' + x.got + ' instead of ' + x.want + ')' : '') + '.</p>').join('')
    + '<div class="pt-actions">' + (a.unavailable.length ? '<button class="pt-btn dark" data-pa="ok-remove">Remove unavailable items</button>' : '')
    + (a.priceChanged.length ? '<button class="pt-btn dark" data-pa="ok-price">Accept new prices</button>' : '')
    + (a.missing.length ? '<button class="pt-btn dark" data-pa="ok-sync">Re-sync cart</button>' : '')
    + '<button class="pt-btn" data-pa="ok-cancel">Cancel</button></div></div>'
}
function orderCard() {
  const o = plan.order, t = ui.track || {}, step = t.step || 0
  const steps = [['Order placed', 'Swiggy has your order'], ['Preparing', 'The restaurant is cooking'], ['Picked up', 'Rider is on the way'], ['At the gate', 'Share the OTP with the rider']]
  return '<section class="pt-card pt-order"><div class="pt-order-h"><span class="pt-done">' + ic('check') + '</span><div><span class="pt-eyebrow">Order ' + esc(o.id) + ' ' + (o.simulated ? '<span class="pt-sim">Simulated</span>' : '') + '</span><h3>' + esc(t.status || 'Order placed') + '</h3></div></div>'
    + '<div class="pt-otp"><div><small>Delivery OTP · ' + esc(o.collector) + '</small><span>Share only with the rider</span></div><b>' + String(t.otp || o.otp).split('').map(d => '<i>' + esc(d) + '</i>').join('') + '</b></div>'
    + '<ol class="pt-timeline">' + steps.map((s, i) => '<li class="' + (i < step ? 'done' : i === step ? 'now' : '') + '"><i></i><div><b>' + s[0] + '</b><small>' + s[1] + '</small></div></li>').join('') + '</ol>'
    + '<div class="pt-droprow"><span class="pt-drop-ic">' + ic('pin') + '</span><div><b>' + esc(o.gate) + '</b><small>Paid ' + rs(o.totalP) + '</small></div></div>'
    + (o.shares && o.shares.length > 1 ? '<div class="pt-owes"><span class="pt-eyebrow">Who owes the host</span>' + o.shares.map((s, i) => '<div>' + avatar({ name: s.name }, i, 1) + '<span>' + esc(s.name) + '</span><b>' + rs(s.totalP) + '</b></div>').join('') + '</div>' : '')
    + '<button class="pt-btn wide" data-pa="neworder">Start a new order</button></section>'
}
function demoCard() {
  if (SW.live.food || !plan.cart.items.length) return ''
  return '<details class="pt-card pt-demo"><summary>' + ic('flask') + '<span>Demo controls</span><small>Simulated Swiggy</small></summary><p class="pt-fine">Make an item go out of stock to test the approval step.</p><div class="pt-actions wrap">'
    + plan.cart.items.filter((x, i, a) => a.findIndex(y => y.key === x.key) === i).map(x => '<button class="pt-btn" data-pa="oos" data-key="' + x.key + '">' + esc(x.name) + ' out of stock</button>').join('')
    + '<button class="pt-textbtn" data-pa="simreset">Reset simulator</button></div></details>'
}

/* ---------- dineout ---------- */
const prettyDate = s => { const d = new Date(s + 'T00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) }
function dineoutView() {
  const d = plan.dineout, v = ui.venues.find(x => x.id === d.venueId)
  let h = '<section class="pt-card">' + cardHead('table', 'Book a table', simTag('searchDineout'), 'Dineout has its own cart. Your food order stays as it is.')
  if (d.booking) return h + '<div class="pt-ticket"><span class="pt-done">' + ic('check') + '</span><span class="pt-eyebrow">Table booked</span><h3>' + esc(d.booking.venue) + '</h3><div class="pt-ticket-g"><div><small>Date</small><b>' + esc(prettyDate(d.booking.date)) + '</b></div><div><small>Time</small><b>' + esc(d.booking.slot) + '</b></div><div><small>Guests</small><b>' + d.booking.guests + '</b></div></div><small class="pt-fine">Booking ' + esc(d.booking.bookingId) + (d.booking.simulated ? ' · simulated' : '') + '</small></div><button class="pt-btn wide" data-pa="d-new">Book another table</button></section>'
  if (!ui.venues.length) return h + '<div class="pt-empty">' + ic('table') + '<b>Eat out instead?</b><span>See tables near campus with live slots and offers.</span><button class="pt-btn dark" data-pa="d-load">Find tables nearby</button></div></section>'
  h += '<div class="pt-rests">' + ui.venues.map(x => '<button class="pt-rest' + (x.id === d.venueId ? ' cur' : '') + '" data-pa="d-venue" data-id="' + x.id + '">' + thumb(x) + '<span class="pt-rest-b"><b>' + esc(x.name) + '</b><small>' + esc(x.area) + '</small><span class="pt-meta"><span class="pt-rate">' + ic('star') + x.rating + '</span><span>₹' + x.costForTwo + ' for two</span></span><span class="pt-tags"><i class="ok">' + esc(x.offer) + '</i></span></span>' + ic('chev', 'pt-chev') + '</button>').join('') + '</div>'
  if (v) {
    h += '<div class="pt-form"><label><span>' + 'Date</span><input type="date" data-pf="d-date" value="' + esc(d.date) + '"></label><label><span>Guests</span><input type="number" min="1" max="20" data-pf="d-guests" value="' + d.guests + '"></label></div>'
    h += '<span class="pt-eyebrow">Available slots</span><div class="pt-slots">' + (ui.slots.length ? ui.slots.map(s => '<button data-pa="d-slot" data-v="' + s.time + '"' + (s.available ? '' : ' disabled') + ' class="' + (d.slot === s.time ? 'on' : '') + '">' + s.time + '</button>').join('') : '<span class="pt-fine">Loading slots…</span>') + '</div>'
    h += '<button class="pt-cta wide" data-pa="d-book"' + (d.slot && isHost() && !ui.busy ? '' : ' disabled') + '>Book ' + esc(v.name) + (d.slot ? ' · ' + d.slot : '') + '</button>'
    if (!isHost()) h += '<p class="pt-banner">' + ic('crown') + 'Only the host can book.</p>'
  }
  return h + '</section>'
}

/* ---------- page ---------- */
function draw() {
  const root = el('partyView'); if (!root || el('party').hidden) return
  let top = topBar()
  if (ui.busy) top += '<div class="pt-banner info pt-busy"><span class="pt-spin"></span>' + esc(ui.busy) + '</div>'
  if (ui.msg) top += '<div class="pt-banner warn">' + ic('alert') + '<span>' + esc(ui.msg) + '</span><button class="pt-textbtn" data-pa="msgx">Dismiss</button></div>'
  top += hero()
  let main = partyCard() + contextCard(), side = ''
  if (ui.ready) {
    if (plan.mode === 'duo') main += subtabs()
    if (plan.mode === 'duo' && ui.sub === 'dineout') main += dineoutView()
    else if (plan.order) side = orderCard()
    else {
      if (plan.mode === 'squad') main += squadCard()
      main += ui.openRest && restOf(ui.openRest) ? menuCard() : restCard()
      side = cartCard() + checkoutCard() + demoCard()
    }
  }
  root.innerHTML = top + '<div class="pt-layout"><div class="pt-main">' + main + '</div>' + (side ? '<aside class="pt-side">' + side + '</aside>' : '') + '</div>'
}
const commit = () => { E.syncMode(plan); save(); draw() }

/* ---------- order flow: re-read live cart → approve → confirm → place ---------- */
async function review() {
  ui.busy = 'Re-reading your Swiggy cart…'; ui.approval = null; ui.msg = ''; draw()
  try {
    await flushCart()
    const live = await SW.getCart({}), rec = E.reconcile(plan.cart.items, live)
    ui.unavail = {}; rec.unavailable.forEach(x => { ui.unavail[x.key] = 1 })
    if (!rec.ok) ui.approval = rec
    else ui.confirm = { totalP: E.chosenBill(plan, restOf(plan.cart.restaurantId), ui.coupons).bill.totalP }
  } catch (e) { ui.msg = 'Could not read the Swiggy cart: ' + e.message }
  ui.busy = ''; draw()
}
async function place() {
  if (!isHost()) return
  ui.busy = 'Placing your order…'; draw()
  try {
    const live = await SW.getCart({}), rec = E.reconcile(plan.cart.items, live)   // re-read once more right before placing
    if (!rec.ok) { ui.approval = rec; ui.confirm = null; ui.busy = ''; return draw() }
    const r = restOf(plan.cart.restaurantId), ch = E.chosenBill(plan, r, ui.coupons), shares = E.split(plan, ch.bill)
    if (ch.bill.totalP !== ui.confirm.totalP) { ui.confirm = { totalP: ch.bill.totalP }; ui.msg = 'The total changed, so please confirm the new amount.'; ui.busy = ''; return draw() }
    const coll = plan.party.find(p => p.id === plan.collectorId) || E.hostOf(plan)
    const o = await SW.placeOrder({ addressId: ui.addressId, coupon: ch.coupon ? ch.coupon.code : null, contact: coll.name, totalP: ch.bill.totalP })
    plan.order = { id: o.orderId, otp: o.otp, simulated: o.simulated !== false, totalP: ch.bill.totalP, collector: coll.name, gate: plan.context.hostelGate, shares: shares.map(s => ({ name: s.name, totalP: s.totalP })) }
    E.clearCart(plan); plan.joinBy = null; plan.locked = false; ui.confirm = null; ui.openRest = null; ui.track = null
    save(); poll()
  } catch (e) { ui.msg = 'Order not placed: ' + e.message }
  ui.busy = ''; draw()
}
let pollT
async function poll() {
  clearTimeout(pollT); if (!plan.order) return
  try { ui.track = await SW.trackOrder({ orderId: plan.order.id }); if (!el('party').hidden) draw() } catch (e) {}
  pollT = setTimeout(poll, 4000)
}
async function loadSlots() {
  const d = plan.dineout; ui.slots = []; draw()
  try { ui.slots = (await SW.getSlots({ venueId: d.venueId, date: d.date, guests: d.guests })).slots || [] } catch (e) { ui.msg = e.message }
  draw()
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const tb = e.target.closest('#tabbar [data-act]')
  if (tb) { if (tb.dataset.act === 'tab-party') openP(); else closeP(tb.dataset.act === 'tab-food'); return }
  const b = e.target.closest('#party [data-pa]'); if (!b) return
  const a = b.dataset.pa, id = b.dataset.id
  try {
    if (a === 'back') return closeP(true)
    if (a === 'msgx') ui.msg = ''
    else if (a === 'add') { const p = E.addPerson(plan); ui.lastHead = null; setTimeout(() => { const i = document.querySelector('#party [data-pf="name"][data-id="' + p.id + '"]'); if (i) i.select() }, 0) }
    else if (a === 'rm') { E.removePerson(plan, id); if (ui.actor === id) ui.actor = E.hostOf(plan).id; pushCart() }
    else if (a === 'sub') ui.sub = b.dataset.v
    else if (a === 'mode') E.setOverride(plan, b.dataset.v || null)
    else if (a === 'diet') { const p = plan.party.find(x => x.id === id); if (p) p.diet = b.dataset.v }
    else if (a === 'rest') { ui.openRest = id }
    else if (a === 'rests') ui.openRest = null
    else if (a === 'owner') ui.owner = id
    else if (a === 'item') {
      const m = (ui.menus[ui.openRest] || []).find(x => x.key === b.dataset.key)
      if (plan.cart.restaurantId && plan.cart.restaurantId !== m.restaurantId) { ui.msg = 'Your cart has items from ' + restOf(plan.cart.restaurantId).name + '. Clear it to order from here.'; return draw() }
      E.addItem(plan, m, b.dataset.own || (plan.mode === 'stag' ? E.hostOf(plan).id : ui.owner)); ui.confirm = null; pushCart()
    }
    else if (a === 'inc' || a === 'dec') { E.changeQty(plan, b.dataset.key, b.dataset.own, a === 'inc' ? 1 : -1); ui.confirm = null; pushCart() }
    else if (a === 'clear') { E.clearCart(plan); ui.confirm = null; ui.approval = null; ui.unavail = {}; ui.msg = ''; pushCart() }
    else if (a === 'useopt') {
      const o = E.rankOptions(plan, ui.rests, ui.menus, ui.coupons)[+b.dataset.i]
      if (plan.cart.items.length && !confirm('Replace your cart with ' + o.r.name + '?')) return
      plan.cart.items = o.items.map(x => Object.assign({}, x)); plan.cart.restaurantId = o.r.id; ui.openRest = o.r.id; ui.confirm = null; pushCart()
    }
    else if (a === 'openjoin') { plan.joinBy = Date.now() + ui.joinMins * 60000; plan.locked = false }
    else if (a === 'lock') { plan.locked = true; plan.joinBy = null }
    else if (a === 'unlock') { plan.locked = false; plan.joinBy = null }
    else if (a === 'review') return review()
    else if (a === 'noconfirm') ui.confirm = null
    else if (a === 'place') return place()
    else if (a === 'ok-remove') { const k = new Set(ui.approval.unavailable.map(x => x.key)); plan.cart.items = plan.cart.items.filter(x => !k.has(x.key)); if (!plan.cart.items.length) plan.cart.restaurantId = null; ui.approval = null; ui.unavail = {}; ui.msg = ''; pushCart() }
    else if (a === 'ok-price') { ui.approval.priceChanged.forEach(c => plan.cart.items.forEach(x => { if (x.key === c.key) x.price = c.to })); ui.approval = null }
    else if (a === 'ok-sync') { ui.approval = null; pushCart() }
    else if (a === 'ok-cancel') { ui.approval = null }
    else if (a === 'oos') { SIM.setOutOfStock(b.dataset.key, true); ui.menus[plan.cart.restaurantId] = SIM._data.menuOf(plan.cart.restaurantId); ui.msg = 'Simulated: that item is now out of stock. Press Review & confirm to see what happens.' }
    else if (a === 'simreset') { SIM.reset(); ui.unavail = {}; ui.menus = {}; ui.ready = false; save(); return boot() }
    else if (a === 'neworder') { plan.order = null; ui.track = null; clearTimeout(pollT) }
    else if (a === 'd-load') { SW.searchDineout({}).then(r => { ui.venues = r.venues || []; draw() }).catch(er => { ui.msg = er.message; draw() }); return }
    else if (a === 'd-venue') { plan.dineout.venueId = id; plan.dineout.slot = null; if (!plan.dineout.date) plan.dineout.date = new Date().toISOString().slice(0, 10); save(); return loadSlots() }
    else if (a === 'd-slot') plan.dineout.slot = b.dataset.v
    else if (a === 'd-book') {
      if (!isHost()) return; const d = plan.dineout; ui.busy = 'Booking…'; draw()
      SW.bookTable({ venueId: d.venueId, date: d.date, slot: d.slot, guests: d.guests, contact: E.hostOf(plan).name })
        .then(r => { d.booking = r; ui.busy = ''; save(); draw() }).catch(er => { ui.busy = ''; ui.msg = 'Booking failed: ' + er.message; draw() }); return
    }
    else if (a === 'd-new') { plan.dineout.booking = null; plan.dineout.slot = null }
  } catch (er) { ui.msg = er.message }
  commit()
})
document.addEventListener('change', e => {
  const f = e.target.closest('#party [data-pf]'); if (!f) return
  const k = f.dataset.pf, p = plan.party.find(x => x.id === f.dataset.id)
  if (k === 'name' && p) p.name = f.value.trim() || p.name
  else if (k === 'diet' && p) p.diet = f.value
  else if (k === 'budget' && p) p.budget = Math.max(0, Math.round(+f.value || 0))
  else if (k === 'override') E.setOverride(plan, f.value || null)
  else if (k === 'actor') { ui.actor = f.value; ui.owner = f.value; ui.confirm = null }
  else if (k === 'ctx') plan.context[f.dataset.k] = f.value.trim()
  else if (k === 'coupon') { plan.cart.coupon = f.value; ui.confirm = null }
  else if (k === 'collector' && isHost()) plan.collectorId = f.value
  else if (k === 'joinMins') ui.joinMins = +f.value
  else if (k === 'd-date') { plan.dineout.date = f.value; plan.dineout.slot = null; save(); return loadSlots() }
  else if (k === 'd-guests') { plan.dineout.guests = Math.max(1, +f.value || 1); plan.dineout.slot = null; save(); return loadSlots() }
  else return
  commit()
})
document.addEventListener('input', e => {
  if (!e.target.matches('#party [data-pf="q"]')) return
  ui.query = e.target.value; const box = el('ptRests'); if (box) box.innerHTML = restList()
})

/* ---------- tab ---------- */
function openP() {
  ;['home', 'compare', 'blazing'].forEach(id => { const x = el(id); if (x) x.hidden = true })
  const m = document.querySelector('main'); if (m) m.hidden = true
  el('party').hidden = false; scrollTo({ top: 0, behavior: 'instant' })
  if (!ui.ready && !ui.busy) boot(); else draw()
  if (plan.order) poll()
}
function closeP(toFood) {
  if (el('party').hidden) return
  el('party').hidden = true; clearTimeout(pollT)
  if (toFood) { el('home').hidden = false; scrollTo({ top: 0, behavior: 'instant' }) }
}
window.openParty = openP
setInterval(() => {
  const t = document.querySelector('#tabbar [data-act="tab-party"]'); if (t) t.classList.toggle('on', !el('party').hidden)
  if (el('party').hidden) return
  if (plan.joinBy && !plan.locked) { if (E.isLocked(plan)) { save(); draw() } else { const c = document.querySelector('[data-pcd]'); if (c) c.textContent = left() } }
}, 1000)
})()
