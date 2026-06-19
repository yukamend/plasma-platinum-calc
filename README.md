# Plasma Platinum Calculator

A decision dashboard for evaluating Plasma One Platinum economics. It models card benefits, the XPL lock, optional hedge costs, token-price outcomes, and the potential supply impact of card adoption.

## Features

- Annual card-value model with marginal monthly base, AI, and airline cashback tiers
- Optional 1% non-USD card-spending fee estimate
- XPL lock cost and benefit-yield calculations
- Optional perpetual-futures hedge and carry-cost estimates
- Bullish, flat, and bearish 12-month outcome scenarios
- XPL supply-lock and token-unlock comparisons
- Live locked-XPL balance from the Plasma RPC
- Current XPL/USD default price from CoinGecko
- Responsive dark interface using Plasma's official color palette

This is a scenario tool, not financial advice.

## Local development

Requirements:

- Node.js 22 or newer
- npm

Install dependencies and start the development server:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

No environment variables are required. The server route defaults to Plasma's public RPC endpoint:

```text
https://rpc.plasma.to
```

For a dedicated provider, set the following server-side variable:

```bash
PLASMA_RPC_URL=https://your-plasma-rpc.example
```

CoinGecko's keyless endpoint is used for the default XPL/USD price. For higher rate limits, optionally set a free Demo API key:

```bash
COINGECKO_DEMO_API_KEY=your-demo-key
```

Production RPC endpoints must use HTTPS. Do not expose provider credentials through variables prefixed with `NEXT_PUBLIC_`.

## Verification

```bash
npm audit --audit-level=moderate
npm run lint
npm test
npm run build
```

GitHub Actions runs the same checks on pushes to `main` and on pull requests. Dependabot checks npm dependencies weekly.

## Deploy to Vercel

1. Sign in to [Vercel](https://vercel.com/new) with GitHub.
2. Import `yukamend/plasma-platinum-calc`.
3. Keep the detected framework as **Next.js** and the root directory as `./`.
4. Leave the build and output settings at their defaults.
5. Optionally add `PLASMA_RPC_URL` under **Project Settings → Environment Variables** for Production and Preview.
   You can also add `COINGECKO_DEMO_API_KEY` for higher price-feed rate limits.
6. Select **Deploy**.

Vercel will deploy future pushes to `main` to production and create previews for other branches and pull requests.

## Security

- Content Security Policy and standard browser security headers are configured in `next.config.mjs`.
- The RPC route uses a fixed JSON-RPC payload, validates upstream responses, enforces HTTPS in production, and does not expose internal errors.
- The price route uses a fixed CoinGecko endpoint, validates price and timestamp fields, rate-limits upstream refreshes through caching, and keeps optional API keys server-side.
- Environment files, Vercel metadata, build output, logs, and TypeScript build artifacts are excluded from Git.
- The dependency lockfile includes a patched PostCSS override for the version bundled by Next.js.

## Project structure

```text
app/          Next.js pages, global styles, and the RPC route
components/   Dashboard and reusable UI components
lib/          Calculations, formatting, defaults, and on-chain helpers
```
