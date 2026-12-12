# Cek Dulu — check a Solana token before you swap

A consumer pre-swap check for the Superteam Earn **Long Tail: Consumer Apps with CoinGecko Data** track.

**The problem:** someone sends you a Solana token address. The chart looks exciting, the group chat is loud — and you have no idea whether the liquidity is $200 or $2M, whether the pool was created an hour ago, or whether the creator can still print tokens and freeze your wallet. Checking that properly means five tabs and a lot of jargon.

**Cek Dulu ("check first" in Indonesian)** answers in one screen, in plain language: paste the mint address, get one verdict — **AMAN DIPANTAU** (OK to watch) / **HATI-HATI** (be careful) / **SKIP** — with the reasons spelled out. No wallet connection, no signing, no funds. Indonesian first, one-tap English toggle, mobile-first.

## Live demo
**Live app:** https://fakhryairdrop.github.io/cek-dulu/

**Demo video:** https://x.com/0xHumanID/status/2131576651888902520

Try it: paste BONK's mint `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`, or tap a preset (BONK / WIF / USDC). Deep links work too: `?token=<mint>` auto-checks, `?demo=1` renders the labeled sample offline.

## Run it (30 seconds, no keys, no build)
```bash
git clone https://github.com/fakhryairdrop/cek-dulu.git
cd cek-dulu
python3 -m http.server 8000
# open http://localhost:8000
```
Or deploy as-is to GitHub Pages / Netlify / Vercel — it is a static site (`index.html`, `styles.css`, `app.js`).

## How CoinGecko API is used
CoinGecko data drives the whole product; there is no verdict without it:
- `GET /api/v3/coins/solana/contract/{mint}` (CoinGecko API) — token identity, image, live price, market cap, 24h volume.
- `GET /api/v2/networks/solana/tokens/{mint}` and `.../tokens/{mint}/pools` (GeckoTerminal, CoinGecko's onchain product) — total reserve, the token's pools with per-pool reserve (liquidity), pool creation time (age), and 24h buy/sell transaction counts (sell pressure).
- The key-gated CoinGecko onchain endpoints (`/api/v3/onchain/networks/solana/tokens/...`) return 401 without an API key, so the shipped build uses the public CoinGecko + GeckoTerminal endpoints above — a judge can run it with zero setup. With a complimentary Analyst key, the same fields map 1:1 onto the onchain endpoints (see `.env.example`); never commit a real key, and no key is ever sent from the browser in this build.
- If every live source fails (e.g. rate limit), the UI falls back to a small **clearly labeled sample** ("contoh data / sample data" badge) instead of breaking or pretending to be live.
- Attribution: "Market & onchain pool data by CoinGecko API" in the footer, per CoinGecko's attribution guide.

## How Solana is used
- Read-only JSON-RPC against public Solana mainnet endpoints (with failover):
  `getAccountInfo` (jsonParsed) reads the mint account directly — **mint authority, freeze authority, decimals, supply** — the retained-authority rug vector that market data alone cannot show.
  `getTokenLargestAccounts` measures **holder concentration** (top-10 share of supply) when the RPC allows it; when it is rate-limited the signal is shown as unknown, never guessed.
- This is meaningful onchain integration: the two most dangerous signals (can they print more? can they freeze me?) come from Solana itself, joined with CoinGecko's market/pool data in one verdict.
- No wallet connection, signing, or transactions — safe for any visitor.

## Verdict logic (transparent, in `app.js`)
Each signal scores 2 (healthy) / 1 (caution) / 0 (danger); unknown signals are excluded from the average and named honestly:
| Signal | Healthy | Caution | Danger |
|---|---|---|---|
| Top-pool liquidity | ≥ $100K | $10K–$100K | < $10K |
| Pool age | ≥ 90 days | 7–90 days | < 7 days |
| Mint + freeze authority | both revoked | one active | both active |
| Top-10 holder share | ≤ 30% | 30–55% | > 55% |
| 24h sell share of trades | ≤ 55% | 55–70% | > 70% |

Average ≥ 1.6 with no danger signal → **AMAN DIPANTAU**; ≥ 0.9 → **HATI-HATI**; otherwise **SKIP**. Every verdict lists its reasons in plain Indonesian (English toggle included) and can be copied as a shareable summary.

## Honest limitations
- This is a risk-reading aid, **not financial advice and not a safety guarantee**. Tokens can rug via LP removal, wash trading, insider allocations, or social engineering that this data cannot see.
- Holder concentration depends on public RPC limits; when unavailable it is shown as unknown.
- Pool data reflects indexed DEX pools; a token trading mainly on a CEX or an unindexed pool can look thinner than it is.
- Stablecoins (e.g. USDC) legitimately keep mint/freeze authority with their issuer — the verdict will flag it; context matters.

## Architecture
```
index.html  – one-screen consumer UI (paste → verdict)
styles.css  – warm mobile-first theme, light/dark
app.js      – CoinGecko + GeckoTerminal fetch, Solana RPC authority/holders,
              transparent scoring, ID/EN strings, labeled sample fallback
assets/     – screenshots
```
No framework, no build step, no backend, no keys in the browser.

## Screenshots
![Verdict screen](assets/screenshot-verdict.png)

![Home screen](assets/screenshot-home.png)

![Desktop](assets/screenshot-desktop.png)

## Built during the hackathon
Built from scratch during the Long Tail hackathon (December 2026) for the Consumer Apps track. It is a different project from the author's Analytics-track dashboard: that one reads market rotation; this one is a consumer decision tool — paste an address, get a verdict.

## Demo video
Watch the demo: https://x.com/0xHumanID/status/2131576651888902520 (`DEMO-SCRIPT.md` has the narration script).
