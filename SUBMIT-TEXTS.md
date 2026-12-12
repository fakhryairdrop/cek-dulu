# Cek Dulu — teks submit Superteam (salin satu per satu)

Listing: https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data/
Deadline: 16 Des 2026 06.59 WIB. Submit memakai 1 kredit Superteam terakhir.

## Link to Your Submission (live app)
```
https://fakhryairdrop.github.io/cek-dulu/
```

## Public GitHub repository
```
https://github.com/fakhryairdrop/cek-dulu
```

## Demo video link (isi setelah posting video ke X)
```
https://x.com/0xHumanID/status/2131576651888902520
```

## Tweet Link (sama dengan link postingan video)
```
https://x.com/0xHumanID/status/2131576651888902520
```

## Pitch / deskripsi proyek
```
Cek Dulu ("check first") is a consumer pre-swap token check for Solana. Paste a mint address and get one plain-language verdict — AMAN DIPANTAU (OK to watch), HATI-HATI (be careful), or SKIP — with the reasons spelled out: top-pool liquidity, pool age, mint/freeze authority, holder concentration, and 24h sell pressure. No wallet connection, no signing, no funds. Indonesian first with a one-tap English toggle, mobile-first, because the people most exposed to rug tokens are the ones least served by five-tab dashboards full of jargon.
```

## Peran CoinGecko API
```
CoinGecko data drives the whole product. GET /coins/solana/contract/{mint} provides token identity, image, live price, market cap and 24h volume. GeckoTerminal (CoinGecko's onchain product) token/pools endpoints provide total reserve, per-pool liquidity, pool creation time and 24h buy/sell counts — the liquidity, age and sell-pressure signals behind the verdict. The key-gated onchain endpoints need an API key, so the shipped build uses the public CoinGecko + GeckoTerminal endpoints so any judge can run it with zero setup; .env.example documents the Analyst-key upgrade path. Attribution is in the footer.
```

## Penggunaan Solana
```
Solana is read live via public mainnet RPC: getAccountInfo (jsonParsed) reads the mint account directly for mint authority, freeze authority, decimals and supply — the retained-authority rug vector market data alone cannot show — and getTokenLargestAccounts measures top-10 holder concentration when the RPC allows it (shown as unknown when rate-limited, never guessed). Read-only only: no wallet connection, signing or transactions.
```

## Handle tim
```
@0xHumanID
```

## Feedback CoinGecko API
```
The onchain token/pools data is exactly what a consumer safety tool needs, but the key-gated onchain endpoints returning 401 without a key makes zero-setup judging harder — public GeckoTerminal endpoints saved the build. A free-tier onchain endpoint with tight rate limits, plus holder concentration and mint/freeze authority in the token response, would let consumer apps ship this pattern without stitching three sources together.
```

## Anything Else
```
Live app: https://fakhryairdrop.github.io/cek-dulu/ — Repo: https://github.com/fakhryairdrop/cek-dulu — Try BONK: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 (presets for BONK/WIF/USDC are built in; ?token=<mint> deep-links a check). Built from scratch during the hackathon for the Consumer Apps track; a different project from my Analytics-track dashboard. Static site, no build, no keys in the browser, README has setup, verdict logic, screenshots and honest limitations.
```

## Teks postingan X (posting bersama video demo, tag wajib)
```
Before you swap a Solana token someone sent you — cek dulu. 🛑

I built Cek Dulu for the @superteam Long Tail Consumer Apps track: paste a mint address, get one plain verdict — OK to watch, be careful, or SKIP — from liquidity, pool age, mint/freeze authority, holder concentration & sell pressure.

Data: @coingecko_api + Solana RPC. No wallet needed.
Try it: https://fakhryairdrop.github.io/cek-dulu/
```
