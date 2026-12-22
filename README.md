# MessMate · IIT (ISM) Dhanbad

**Swiggy campus case competition submission — Team EnCyClOpEdIc**

[Open the MessMate prototype](https://messmate-ecru.vercel.app/) · [Party screenshots](#party-stag-duo-and-squad) · [BLAZING screenshots](#-blazing-join-a-hostel-batch-and-track-it-to-your-gate) · [Run locally](#run-locally)

MessMate helps hostel students decide what to order together. A shared plan brings dietary preferences, individual budgets and the campus pickup deadline into the meal decision, then shows what each person owes before the host confirms.

## Reviewer walkthrough

1. **Party → Stag:** Start with one diner. Set a diet and budget and explore restaurant options.
2. **Add friends → Duo → Squad:** Add one friend, then two more, with **Auto** selected. The same plan adapts as the group grows. In Squad, compare the two ranked picks and their diet, budget, arrival and coupon explanations.
3. **Review the shared cart:** Apply a pick and change an item quantity. Review the fees, discount, payable total and updated shares. Try the join window and collector selection in the Party flow.
4. **Food → GateSafe:** Open the saved Amber gate biryani comparison, review a demo order and simulate arrival. Switch from the student pickup code to rider verification.
5. **BLAZING:** Open the BLAZING tab, join a hostel batch and follow its simulated delivery. Then preview the CampusPass Day 5 credit or explore Dineout in Duo.

## Party: Stag, Duo and Squad

In Auto mode, Party selects **Stag** for one diner, **Duo** for two, and **Squad** for three or more. The mode can also be selected manually. The desktop captures below show both behaviors: Auto selects Squad for five diners, while the manual previews keep the existing party roster.

| Stag · solo ordering | Duo · two-person ordering | Squad · group ordering |
| --- | --- | --- |
| <img src="docs/images/party-desktop/manual-stag.webp" alt="Stag selected manually with the party roster still visible" width="290"> | <img src="docs/images/party-desktop/manual-duo.webp" alt="Duo selected manually with the party roster still visible" width="290"> | <img src="docs/images/party-desktop/auto-squad.webp" alt="Auto selects Squad for five diners with individual budgets and diets" width="290"> |
| Check open restaurants and the full price against your budget. | Use one cart and split item by item, or try Dineout. | Combine diets and budgets, rank picks, and set a join window. |

### Squad walkthrough: from ranked picks to gate handoff

| Step | Desktop screenshot |
| --- | --- |
| **1. Compare ranked picks.** Review diet coverage, price per person, discounts and arrival before curfew. | <img src="docs/images/party-desktop/ranked-picks.webp" alt="Two ranked restaurant picks and the join window" width="560"> |
| **2. Review the split.** See the total, the average per person and each diner's share, including tax and fees. | <img src="docs/images/party-desktop/bill-split.webp" alt="Ranked picks alongside the six-person bill split" width="560"> |
| **3. Choose a collector.** Pick one person to meet the rider at Amber Hostel’s main gate. | <img src="docs/images/party-desktop/gate-collector.webp" alt="Collector selection for the Amber Hostel main gate drop" width="560"> |
| **4. Confirm the demo order.** The order screen shows the simulated OTP, delivery status and amounts owed to the host. | <img src="docs/images/party-desktop/order-confirmed.webp" alt="Simulated order confirmation with delivery OTP and individual amounts" width="560"> |

<details>
<summary>More desktop mode screenshots</summary>

| Stag manual preview with six diners | Squad manual preview with six diners |
| --- | --- |
| <img src="docs/images/party-desktop/manual-stag-six.webp" alt="Stag manually selected with six diners still on the roster" width="420"> | <img src="docs/images/party-desktop/manual-squad.webp" alt="Squad manually selected with six diners" width="420"> |

</details>

## 🔥 BLAZING: Join a hostel batch and track it to your gate

BLAZING lets students join a time-limited restaurant batch for their hostel. Each restaurant card shows how many orders have joined, how many more are needed, or how much time is left. After ordering, students can switch between their batches to check each arrival estimate.

- **See when to head to the gate.** The tracking card shows both the estimated arrival time and minutes remaining. An animated campus map shows the rider’s progress from the restaurant to Amber Hostel.
- **Follow the whole delivery.** The timeline moves through group order placed → food being prepared → picked up by rider → on the way → delivered.

| Rider heading to the restaurant | Order on its way to Amber Hostel |
| --- | --- |
| <img src="docs/images/blazing-rider-heading-to-restaurant.webp" alt="BLAZING shows the rider heading to KFC, food preparation highlighted, and 14 minutes remaining" width="370"> | <img src="docs/images/blazing-on-the-way.webp" alt="BLAZING shows the rider en route from KFC to Amber Hostel, with 5 minutes remaining" width="370"> |

**Demo note:** Batch activity, orders, arrival times, and rider movement are simulated. The map does not use live GPS.

## What the submission demonstrates

| Experience | Review scope |
| --- | --- |
| Party | Stag, Duo and Squad; automatic mode changes and manual override; deterministic basket totals, discounts, splits and budget checks. |
| Food and GateSafe | Saved restaurant comparisons, demo checkout and a simulated gate handoff. Saved prices are illustrative; unknown fees are identified separately. |
| BLAZING and CampusPass | Simulated group offers and a repeat-order incentive. Demo activity and savings are illustrative. |
| Dineout | Separate table search, availability and booking flow. Demo reservations are simulated. |

The public submission is designed to run in simulation. No live order, payment, reservation, rider dispatch or real pickup is needed to complete the walkthrough. The optional server-side Swiggy MCP relay discovers Food and Dineout tools at runtime. Live credentials, tool compatibility and transaction flows have not been verified for this submission. Keep the relay credentials unset on the public demo. Prices, ranking and splits are calculated in code.

## Run locally

The prototype uses HTML, CSS and vanilla JavaScript, with an optional Node.js serverless endpoint on Vercel. No dependencies are required for the simulated UI.

```sh
python3 -m http.server 5174 --bind 127.0.0.1 --directory public
```

Open [http://127.0.0.1:5174](http://127.0.0.1:5174). In a separate terminal, run the engine tests with Node.js:

```sh
node --test tests/engine.test.js
```

## Repository map

| Path | Purpose |
| --- | --- |
| `public/index.html` | Food planner, BLAZING, CampusPass and GateSafe |
| `public/party/` | Adaptive plan, pricing engine, Party UI, simulation and MCP adapter |
| `api/mcp.js` | Optional server-side MCP relay |
| `tests/engine.test.js` | Automated checks for mode transitions, pricing and ordering rules |
| `vercel.json` | Static output and deployment configuration |

The case proposal is to pilot at Amber Hostel and measure plan-to-order completion, price-led abandonment, repeat ordering and gate handoff time. The prototype demonstrates the experience; it does not establish measured impact.
