// Run: node --test tests/
const test = require('node:test'), assert = require('node:assert/strict')
const E = require('../public/party/engine.js'), Sim = require('../public/party/mock.js')
const { RESTAURANTS, COUPONS, menuOf } = Sim._data
const menus = Object.fromEntries(RESTAURANTS.map(r => [r.id, menuOf(r.id)]))
const R = id => RESTAURANTS.find(r => r.id === id), item = key => Object.values(menus).flat().find(m => m.key === key)

test('mode is derived from party size and morphs while keeping cart, budget, time', () => {
  const p = E.createPlan('Asha'); p.context.time = '21:00'; p.party[0].budget = 250
  assert.equal(p.mode, 'stag')
  E.addItem(p, item('r1a'))
  const b = E.addPerson(p, 'Ben'); assert.equal(p.mode, 'duo')
  E.addPerson(p, 'Cy'); E.addPerson(p, 'Dev'); assert.equal(p.mode, 'squad')
  assert.equal(p.cart.items.length, 1); assert.equal(p.party[0].budget, 250); assert.equal(p.context.time, '21:00')
  E.removePerson(p, b.id); assert.equal(p.mode, 'squad')
  E.removePerson(p, p.party[2].id); assert.equal(p.mode, 'duo')
  E.removePerson(p, p.party[1].id); assert.equal(p.mode, 'stag')
  assert.equal(E.removePerson(p, p.party[0].id), false, 'host cannot be removed')
})

test('manual override pins the mode; clearing it returns to derived', () => {
  const p = E.createPlan(); E.setOverride(p, 'squad'); assert.equal(p.mode, 'squad')
  E.addPerson(p); assert.equal(p.mode, 'squad'); E.setOverride(p, null); assert.equal(p.mode, 'duo')
})

test('removed person’s items move to the host', () => {
  const p = E.createPlan(), f = E.addPerson(p, 'Ben'); E.addItem(p, item('r1b'), f.id); E.removePerson(p, f.id)
  assert.equal(p.cart.items[0].owner, p.party[0].id)
})

test('all-in bill: items, packaging, fees, GST, coupon', () => {
  const items = [{ ...item('r1b'), qty: 1 }]               // ₹219 + ₹15 pack, ₹25 delivery, ₹10 platform
  const b = E.bill(items, R('r1'), COUPONS[0])            // 50% capped at ₹100 → ₹100 off
  assert.equal(b.discItemsP, 10000)
  assert.equal(b.gstFoodP, Math.round((21900 - 10000 + 1500) * 0.05))
  assert.equal(b.gstFeesP, Math.round((2500 + 1000) * 0.18))
  assert.equal(b.totalP, 21900 + 1500 + 2500 + 1000 - 10000 + b.gstFoodP + b.gstFeesP)
})

test('best coupon picks the lowest total and respects minimums', () => {
  const small = E.bestCoupon([{ ...item('r6d'), qty: 1 }], R('r6'), COUPONS)  // ₹35: only nothing qualifies
  assert.equal(small.coupon, null)
  const mid = E.bestCoupon([{ ...item('r1b'), qty: 1 }], R('r1'), COUPONS)
  assert.equal(mid.coupon.code, 'CAMPUS50')
})

test('allocate is exact to the paisa', () => {
  for (const [t, w] of [[100, [1, 1, 1]], [9999, [3, 7, 11, 13]], [1, [1, 1]], [0, [0, 0]], [12345, [0, 0, 0]]]) {
    assert.equal(E.allocate(t, w).reduce((a, b) => a + b, 0), t)
  }
})

test('item-wise split adds up to the bill exactly, shared items split equally', () => {
  const p = E.createPlan('Asha'), b = E.addPerson(p, 'Ben')
  E.addItem(p, item('r1b'), p.party[0].id); E.addItem(p, item('r1a'), b.id); E.addItem(p, item('r1g'), 'shared')
  const bl = E.chosenBill(p, R('r1'), COUPONS).bill, s = E.split(p, bl)
  assert.equal(s.reduce((a, x) => a + x.totalP, 0), bl.totalP)
  assert.ok(s[0].totalP > s[1].totalP, 'chicken eater pays more')
  assert.equal(s[0].feesP + s[1].feesP, bl.deliveryP + bl.platformP + bl.gstFeesP - bl.discDeliveryP)
})

test('squad: two ranked options with reasons; constraints flagged', () => {
  const p = E.createPlan('Asha'); p.context.time = '21:00'
  ;['Ben', 'Cy', 'Dev'].forEach(n => E.addPerson(p, n)); p.party[1].diet = 'nonveg'; p.party[3].budget = 60
  const o = E.rankOptions(p, RESTAURANTS, menus, COUPONS)
  assert.equal(o.length, 2); assert.ok(o[0].reasons.length)
  assert.ok(o[0].flags.length <= o[1].flags.length)
  assert.ok(o.some(x => x.flags.some(f => f.includes('Dev over budget'))), 'tight budget is flagged')
  o.forEach(x => assert.equal(x.shares.reduce((a, s) => a + s.totalP, 0), x.bill.totalP))
})

test('curfew and closed restaurants are flagged', () => {
  const p = E.createPlan(); p.context.time = '22:50'; p.context.curfew = '23:00'
  const o = E.rankOptions(p, RESTAURANTS, menus, COUPONS)
  assert.ok(o.every(x => x.flags.some(f => /curfew|Closed/.test(f))))
})

test('join deadline locks the cart', () => {
  const p = E.createPlan(); p.joinBy = Date.now() - 1
  assert.equal(E.isLocked(p), true); assert.throws(() => E.addItem(p, item('r1a'))); assert.throws(() => E.addPerson(p))
})

test('reconcile flags unavailable items and price changes, never substitutes', () => {
  const items = [{ ...item('r1a'), qty: 2, owner: 'x' }]
  const r = E.reconcile(items, { items: [{ key: 'r1a', qty: 2, price: 169, available: false }] })
  assert.equal(r.ok, false); assert.equal(r.unavailable[0].key, 'r1a')
  const r2 = E.reconcile(items, { items: [{ key: 'r1a', qty: 2, price: 179, available: true }] })
  assert.equal(r2.priceChanged[0].to, 179)
  assert.equal(E.reconcile(items, { items: [{ key: 'r1a', qty: 2, price: 169 }] }).ok, true)
})

test('only the host can place', () => {
  const p = E.createPlan(), f = E.addPerson(p); assert.ok(E.canPlace(p, p.party[0].id)); assert.ok(!E.canPlace(p, f.id))
})

test('simulated Swiggy: order through cart → re-read → place → track', async () => {
  Sim.reset()
  await Sim.updateCart({ restaurantId: 'r2', items: [{ key: 'r2a', qty: 2 }] })
  const live = await Sim.getCart(); assert.equal(live.simulated, true); assert.equal(live.items[0].qty, 2)
  Sim.setOutOfStock('r2a', true)
  await assert.rejects(Sim.placeOrder({}))
  Sim.setOutOfStock('r2a', false)
  const o = await Sim.placeOrder({ addressId: 'a1' }); assert.match(o.otp, /^\d{4}$/)
  assert.equal((await Sim.trackOrder({ orderId: o.orderId })).step, 0)
})
