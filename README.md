# MessMate Campus

A responsive campus food prototype for IIT (ISM) Dhanbad.

## Web and mobile demo

Serve `public/` as a static site. The hosted version uses saved menu data and simulated checkout and pickup. It never accesses a personal Swiggy account.

## Local live demo

1. Use Node.js 22 or newer.
2. Run `node MessMateLive.mjs` from the repository.
3. Visit http://127.0.0.1:5174, open Explore restaurants, and authorize Swiggy when prompted.
4. For optional AI summaries, run Ollama locally and start the server with `MESSMATE_MODEL=<installed-model-tag> node MessMateLive.mjs`.

Live comparison checks up to three open restaurants for the saved Amber Hostel address and ranks eligible items by menu price before fees. AI summaries use those returned items. Checkout is simulated.

## Contributing

Create a feature branch, test at desktop and mobile widths, and open a pull request to `main`. Check the saved comparison and simulated pickup. For changes to the live flow, test locally without recording credentials or personal addresses.

## Vercel

Import this repository with the Other preset and no build step. The configuration serves only `public/`. Keep any future live backend separate from the static deployment.
