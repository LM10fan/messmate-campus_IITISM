/* MessMate · Simulated Swiggy (Food + Dineout).
   Used only when the Swiggy MCP relay is unavailable. Every response carries simulated:true.
   Restaurants, menus and prices below are made-up demo data. */
(function (root) {
'use strict'
const KEY = 'mm-party-sim-v1'
const wait = ms => new Promise(r => setTimeout(r, ms))
const store = typeof localStorage !== 'undefined' ? localStorage : null

// open: [fromMin, toMin] in minutes of the day; eta: [min,max] minutes; fees in rupees
const RESTAURANTS = [
  { id: 'r1', name: 'Campus Biryani House', cuisine: 'Biryani · North Indian', rating: 4.3, km: 1.2, eta: [25, 35], open: [660, 1410], deliveryFee: 25, platformFee: 10 },
  { id: 'r2', name: 'Green Leaf Thali', cuisine: 'Pure veg · Thali', rating: 4.4, km: 0.8, eta: [20, 30], open: [690, 1350], deliveryFee: 15, platformFee: 10 },
  { id: 'r3', name: 'Night Owl Rolls', cuisine: 'Rolls · Late night', rating: 4.1, km: 1.6, eta: [25, 35], open: [1080, 180], deliveryFee: 30, platformFee: 10 },
  { id: 'r4', name: 'Momo Junction', cuisine: 'Momos · Chinese', rating: 4.2, km: 1.0, eta: [20, 30], open: [720, 1380], deliveryFee: 20, platformFee: 10 },
  { id: 'r5', name: 'Pizza Point', cuisine: 'Pizza · Fast food', rating: 4.0, km: 2.4, eta: [30, 45], open: [660, 1440], deliveryFee: 35, platformFee: 10 },
  { id: 'r6', name: 'Sunrise Dosa Corner', cuisine: 'South Indian', rating: 4.5, km: 0.9, eta: [15, 25], open: [420, 1260], deliveryFee: 15, platformFee: 10 }
]
// [key, name, price, packaging, veg, serves, side]
const M = {
  r1: [['r1a', 'Veg Dum Biryani', 169, 15, 1], ['r1b', 'Chicken Dum Biryani', 219, 15, 0], ['r1c', 'Egg Biryani', 189, 15, 0], ['r1d', 'Paneer Biryani', 199, 15, 1], ['r1e', 'Biryani Feast for Two (veg)', 329, 25, 1, 2], ['r1f', 'Chicken Biryani Combo for Two', 419, 25, 0, 2], ['r1g', 'Raita', 39, 5, 1, 1, 1]],
  r2: [['r2a', 'Mini Thali', 119, 10, 1], ['r2b', 'Deluxe Thali', 179, 15, 1], ['r2c', 'Dal Khichdi', 109, 10, 1], ['r2d', 'Thali for Two', 299, 20, 1, 2], ['r2e', 'Gulab Jamun · 2 pc', 49, 5, 1, 1, 1]],
  r3: [['r3a', 'Paneer Tikka Roll', 129, 10, 1], ['r3b', 'Chicken Tikka Roll', 149, 10, 0], ['r3c', 'Egg Roll', 89, 10, 0], ['r3d', 'Aloo Roll', 79, 10, 1], ['r3e', 'Roll Box for Two (mixed)', 259, 15, 0, 2]],
  r4: [['r4a', 'Veg Steam Momos · 8 pc', 99, 10, 1], ['r4b', 'Chicken Steam Momos · 8 pc', 129, 10, 0], ['r4c', 'Veg Hakka Noodles', 139, 15, 1], ['r4d', 'Chilli Chicken', 189, 15, 0], ['r4e', 'Momo Platter for Two (veg)', 229, 15, 1, 2]],
  r5: [['r5a', 'Margherita · Regular', 149, 20, 1], ['r5b', 'Farmhouse · Regular', 219, 20, 1], ['r5c', 'Chicken Pepperoni · Regular', 259, 20, 0], ['r5d', 'Garlic Bread', 99, 10, 1, 1, 1], ['r5e', 'Medium Pizza Combo for Two (veg)', 399, 30, 1, 2]],
  r6: [['r6a', 'Masala Dosa', 89, 10, 1], ['r6b', 'Idli Vada', 69, 10, 1], ['r6c', 'Mysore Masala Dosa', 109, 10, 1], ['r6d', 'Filter Coffee', 35, 5, 1, 1, 1], ['r6e', 'Dosa Meal for Two', 219, 15, 1, 2]]
}
const COUPONS = [
  { code: 'CAMPUS50', type: 'pct', value: 50, cap: 100, min: 149, desc: '50% off up to ₹100 on ₹149+' },
  { code: 'FLAT75', type: 'flat', value: 75, min: 349, desc: '₹75 off on ₹349+' },
  { code: 'FREEDEL', type: 'freedel', min: 99, desc: 'Free delivery on ₹99+' }
]
const VENUES = [
  { id: 'd1', name: 'The Courtyard Café', area: '0.7 km · near campus gate', costForTwo: 600, rating: 4.3, offer: '15% off the bill' },
  { id: 'd2', name: 'Spice Route Kitchen', area: '1.8 km · Market Road', costForTwo: 900, rating: 4.5, offer: 'Free dessert for 2' },
  { id: 'd3', name: 'Roof 9 Bistro', area: '2.6 km · City Centre', costForTwo: 1200, rating: 4.2, offer: '10% off on prepaid' }
]

function load() { try { return JSON.parse(store.getItem(KEY)) || null } catch (e) { return null } }
let S = load() || { cart: { restaurantId: null, items: [] }, outOfStock: {}, orders: {}, bookings: {} }
const save = () => { try { store && store.setItem(KEY, JSON.stringify(S)) } catch (e) {} }
const menuOf = id => (M[id] || []).map(([key, name, price, packaging, veg, serves, side]) => ({ key, restaurantId: id, name, price, packaging, veg: !!veg, serves: serves || 1, side: !!side, available: !S.outOfStock[key] }))
const findItem = key => { for (const id in M) { const m = menuOf(id).find(x => x.key === key); if (m) return m } return null }
const otp = () => String(1000 + Math.floor(Math.random() * 9000))
const ok = data => Object.assign({ simulated: true }, data)

const Sim = {
  simulated: true,
  async getAddresses() { await wait(120); return ok({ addresses: [{ id: 'a1', label: 'Amber Hostel · Main Gate', line: 'Main Gate, Amber Hostel, University Campus' }] }) },
  async searchRestaurants({ query } = {}) {
    await wait(200); const q = (query || '').toLowerCase()
    return ok({ restaurants: RESTAURANTS.filter(r => !q || r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q) || menuOf(r.id).some(m => m.name.toLowerCase().includes(q))) })
  },
  async getMenu({ restaurantId }) { await wait(150); return ok({ restaurantId, items: menuOf(restaurantId) }) },
  async updateCart({ restaurantId, items }) { await wait(120); S.cart = { restaurantId: items.length ? restaurantId : null, items: items.map(x => ({ key: x.key, qty: x.qty })) }; save(); return Sim.getCart() },
  async getCart() {
    await wait(120)
    return ok({ restaurantId: S.cart.restaurantId, items: S.cart.items.map(x => { const m = findItem(x.key) || {}; return { key: x.key, name: m.name, qty: x.qty, price: m.price, available: !S.outOfStock[x.key] } }) })
  },
  async getCoupons() { await wait(100); return ok({ coupons: COUPONS }) },
  async placeOrder({ addressId, coupon, contact, totalP }) {
    await wait(400)
    const cart = await Sim.getCart()
    if (!cart.items.length) throw Error('Cart is empty')
    if (cart.items.some(i => !i.available)) throw Error('Some items are unavailable')
    const id = 'SIM' + Date.now().toString().slice(-7)
    S.orders[id] = { id, at: Date.now(), otp: otp(), addressId, coupon, contact, totalP, restaurantId: cart.restaurantId }
    S.cart = { restaurantId: null, items: [] }; save()
    return ok({ orderId: id, otp: S.orders[id].otp, eta: (RESTAURANTS.find(r => r.id === S.orders[id].restaurantId) || { eta: [30, 40] }).eta })
  },
  async trackOrder({ orderId }) {
    await wait(80); const o = S.orders[orderId]; if (!o) throw Error('Order not found')
    const s = (Date.now() - o.at) / 1000
    const steps = ['Order placed', 'Restaurant is preparing your food', 'Rider picked up your order', 'Rider is at the gate']
    const step = s < 20 ? 0 : s < 60 ? 1 : s < 120 ? 2 : 3
    return ok({ orderId, step, status: steps[step], otp: o.otp })
  },
  // Dineout — separate cart (venue + slot + guests), never mixed with Food
  async searchDineout() { await wait(150); return ok({ venues: VENUES }) },
  async getSlots({ venueId, date, guests }) {
    await wait(150); const seed = venueId.charCodeAt(1) + (guests || 2)
    const slots = ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30'].map((t, i) => ({ time: t, available: (seed + i) % 3 !== 0 }))
    return ok({ venueId, date, slots })
  },
  async bookTable({ venueId, date, slot, guests, contact }) {
    await wait(300); const v = VENUES.find(x => x.id === venueId); if (!v) throw Error('Venue not found')
    const id = 'SIMD' + Date.now().toString().slice(-6)
    S.bookings[id] = { id, venueId, date, slot, guests, contact }; save()
    return ok({ bookingId: id, venue: v.name, date, slot, guests })
  },
  // demo control: make an item go out of stock to test the approval flow
  setOutOfStock(key, out) { if (out) S.outOfStock[key] = 1; else delete S.outOfStock[key]; save() },
  reset() { S = { cart: { restaurantId: null, items: [] }, outOfStock: {}, orders: {}, bookings: {} }; save() },
  _data: { RESTAURANTS, COUPONS, VENUES, menuOf }
}
if (typeof module !== 'undefined' && module.exports) module.exports = Sim
else root.SwiggySim = Sim
})(this)
