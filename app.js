// Cek Dulu — pre-swap token check for Solana.
// Data: CoinGecko API (coins/solana/contract) + GeckoTerminal (CoinGecko's
// onchain product, public pools/token endpoints) + Solana RPC (mint/freeze
// authority, supply, largest holders). No wallet, no key in the browser.
// If every live source fails we show a clearly-labeled sample, never fake-live.

const CG = "https://api.coingecko.com/api/v3";
const GT = "https://api.geckoterminal.com/api/v2";
const RPCS = ["https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"];

const T = {
  id: {
    tagline: "Sebelum swap, cek dulu. Tempel alamat token Solana, kami jawab sederhana: aman dipantau, hati-hati, atau skip.",
    addrLabel: "Alamat token (mint address)", check: "Cek", tryLabel: "Coba contoh:",
    hint: "Tanpa connect wallet, tanpa tanda tangan, tanpa dana. Hanya membaca data publik.",
    why: "Kenapa verdict ini?", copy: "Salin ringkasan", copied: "Tersalin ✓",
    how: "Yang kami periksa",
    howList: [
      "Likuiditas pool terbesar — bisakah kamu keluar tanpa harga ambruk?",
      "Umur pool — token yang baru lahir jauh lebih berisiko.",
      "Mint & freeze authority — bisakah pembuatnya mencetak token baru atau membekukan walletmu?",
      "Konsentrasi holder — berapa persen dipegang 10 wallet terbesar?",
      "Tekanan jual 24 jam — lebih banyak yang menjual daripada membeli?",
    ],
    warn: "Verdict ini bantuan membaca risiko, bukan saran keuangan dan bukan jaminan token aman. Token bisa rug dengan cara yang tidak terlihat dari data ini.",
    checking: "Mengecek data live…", badAddr: "Alamat tidak valid. Alamat token Solana biasanya 32–44 karakter base58.",
    notFound: "Token tidak ditemukan di data CoinGecko/GeckoTerminal dan mint-nya tidak terbaca di Solana. Anggap SKIP sampai terbukti sebaliknya.",
    live: "data live", sample: "contoh data (API limit)",
    verdicts: {
      good: ["AMAN DIPANTAU", "Sinyal dasarnya sehat. Tetap bukan jaminan — cek lagi sebelum masuk besar."],
      mid: ["HATI-HATI", "Ada sinyal yang perlu diwaspadai. Kecilkan ukuran, atau tunggu dulu."],
      bad: ["SKIP", "Risikonya terlalu jelas. Lewati saja, masih banyak token lain."],
    },
  },
  en: {
    tagline: "Before you swap, check first. Paste a Solana token address and get a plain answer: OK to watch, be careful, or skip.",
    addrLabel: "Token address (mint address)", check: "Check", tryLabel: "Try an example:",
    hint: "No wallet connection, no signing, no funds. Public data only.",
    why: "Why this verdict?", copy: "Copy summary", copied: "Copied ✓",
    how: "What we check",
    howList: [
      "Top-pool liquidity — can you exit without the price collapsing?",
      "Pool age — newborn tokens are far riskier.",
      "Mint & freeze authority — can the creator print more tokens or freeze your wallet?",
      "Holder concentration — how much do the top 10 wallets hold?",
      "24h sell pressure — are more people selling than buying?",
    ],
    warn: "This verdict helps you read risk; it is not financial advice and not a guarantee of safety. Tokens can rug in ways this data cannot see.",
    checking: "Checking live data…", badAddr: "Invalid address. A Solana token address is usually 32–44 base58 characters.",
    notFound: "Token not found in CoinGecko/GeckoTerminal data and its mint could not be read on Solana. Treat as SKIP until proven otherwise.",
    live: "live data", sample: "sample data (API limited)",
    verdicts: {
      good: ["OK TO WATCH", "The basic signals look healthy. Still not a guarantee — recheck before sizing up."],
      mid: ["BE CAREFUL", "Some signals need caution. Size small, or wait."],
      bad: ["SKIP", "The risk is too clear. Pass — there are plenty of other tokens."],
    },
  },
};
let lang = "id";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt$ = n => n == null || isNaN(n) ? "—" :
  n >= 1e9 ? "$" + (n/1e9).toFixed(2) + "B" : n >= 1e6 ? "$" + (n/1e6).toFixed(2) + "M" :
  n >= 1e3 ? "$" + (n/1e3).toFixed(1) + "K" : "$" + Number(n).toFixed(2);
const fmtPrice = n => n == null || isNaN(n) ? "—" : "$" + Number(n).toLocaleString(undefined, {maximumSignificantDigits: 4});

async function getJSON(url) {
  const r = await fetch(url, {headers: {"Accept": "application/json"}});
  if (!r.ok) throw new Error(url + " " + r.status);
  return r.json();
}
async function rpc(method, params) {
  let lastErr;
  for (const base of RPCS) {
    try {
      const r = await fetch(base, {method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({jsonrpc: "2.0", id: 1, method, params})});
      const j = await r.json();
      if (j.result !== undefined) return j.result;
      lastErr = new Error(j.error?.message || "RPC error");
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

// Clearly-labeled sample used ONLY if all live sources fail (e.g. rate limit).
const SAMPLE = {
  name: "Bonk (sample)", symbol: "BONK", price: 0.0000019, mcap: 167000000, vol24: 247000,
  totalReserve: 1298101, topPool: {name: "Bonk / SOL", reserve: 183682, createdAt: "2026-05-01T00:00:04Z",
    buys24: 2986, sells24: 4078, vol24: 101077, dex: "orca"},
  mintAuthority: null, freezeAuthority: null, top10Pct: null, image: null, sample: true,
};

async function fetchToken(addr) {
  const [gtToken, gtPools, cgCoin, mintInfo, largest] = await Promise.allSettled([
    getJSON(`${GT}/networks/solana/tokens/${addr}`),
    getJSON(`${GT}/networks/solana/tokens/${addr}/pools?page=1`),
    getJSON(`${CG}/coins/solana/contract/${addr}`),
    rpc("getAccountInfo", [addr, {encoding: "jsonParsed"}]),
    rpc("getTokenLargestAccounts", [addr]),
  ]);
  const gt = gtToken.status === "fulfilled" ? gtToken.value?.data?.attributes : null;
  const pools = gtPools.status === "fulfilled" ? (gtPools.value?.data || []) : [];
  const cg = cgCoin.status === "fulfilled" ? cgCoin.value : null;
  const mint = mintInfo.status === "fulfilled" ? mintInfo.value?.value?.data?.parsed?.info : null;
  const supply = mint?.supply ? Number(mint.supply) : null;
  let top10Pct = null;
  if (largest.status === "fulfilled" && supply) {
    const sum = (largest.value?.value || []).reduce((a, x) => a + Number(x.amount || 0), 0);
    if (sum > 0) top10Pct = 100 * sum / supply;
  }
  if (!gt && !cg && !mint) return null;
  const top = pools.map(p => p.attributes).filter(Boolean)
    .sort((a, b) => Number(b.reserve_in_usd || 0) - Number(a.reserve_in_usd || 0))[0];
  return {
    name: cg?.name || gt?.name || "Unknown token",
    symbol: (cg?.symbol || gt?.symbol || "?").toUpperCase(),
    image: cg?.image?.small || gt?.image_url || null,
    price: cg?.market_data?.current_price?.usd ?? (gt?.price_usd ? Number(gt.price_usd) : null),
    mcap: cg?.market_data?.market_cap?.usd ?? (gt?.market_cap_usd ? Number(gt.market_cap_usd) : null),
    vol24: cg?.market_data?.total_volume?.usd ?? (gt?.volume_usd?.h24 ? Number(gt.volume_usd.h24) : null),
    totalReserve: gt?.total_reserve_in_usd ? Number(gt.total_reserve_in_usd) : null,
    topPool: top ? {name: top.name, reserve: Number(top.reserve_in_usd || 0),
      createdAt: top.pool_created_at, buys24: top.transactions?.h24?.buys ?? null,
      sells24: top.transactions?.h24?.sells ?? null, vol24: Number(top.volume_usd?.h24 || 0),
      dex: pools[0]?.relationships?.dex?.data?.id || ""} : null,
    mintAuthority: mint ? (mint.mintAuthority ?? null) : undefined,
    freezeAuthority: mint ? (mint.freezeAuthority ?? null) : undefined,
    top10Pct, sample: false,
  };
}

// Scoring: each signal 0 (bad) / 1 (mid) / 2 (good); unknown signals are
// excluded from the average but named honestly in the reasons.
function evaluate(d) {
  const L = lang === "id";
  const signals = [], reasons = [];
  const add = (label, value, note, score, reason) => {
    signals.push({label, value, note, score});
    if (reason) reasons.push(reason);
  };
  // Liquidity (top pool reserve)
  const liq = d.topPool?.reserve ?? d.totalReserve;
  if (liq == null) add(L ? "Likuiditas" : "Liquidity", "—", L ? "tidak ada data pool" : "no pool data", null,
    L ? "Likuiditas tidak terbaca — itu sendiri tanda hati-hati." : "Liquidity could not be read — itself a caution sign.");
  else if (liq >= 100000) add(L ? "Likuiditas pool teratas" : "Top-pool liquidity", fmt$(liq), d.topPool?.name || "", 2,
    L ? `Likuiditas pool teratas ${fmt$(liq)} — cukup dalam untuk keluar-masuk wajar.` : `Top-pool liquidity is ${fmt$(liq)} — deep enough for normal exits.`);
  else if (liq >= 10000) add(L ? "Likuiditas pool teratas" : "Top-pool liquidity", fmt$(liq), d.topPool?.name || "", 1,
    L ? `Likuiditas hanya ${fmt$(liq)} — order agak besar bisa menggerakkan harga keras.` : `Liquidity is only ${fmt$(liq)} — a modest order can move the price hard.`);
  else add(L ? "Likuiditas pool teratas" : "Top-pool liquidity", fmt$(liq), d.topPool?.name || "", 0,
    L ? `Likuiditas sangat tipis (${fmt$(liq)}) — mudah terjebak tidak bisa keluar.` : `Liquidity is very thin (${fmt$(liq)}) — easy to get trapped.`);
  // Pool age
  const ageDays = d.topPool?.createdAt ? (Date.now() - new Date(d.topPool.createdAt)) / 864e5 : null;
  if (ageDays == null) add(L ? "Umur pool" : "Pool age", "—", "", null, null);
  else if (ageDays >= 90) add(L ? "Umur pool" : "Pool age", Math.floor(ageDays) + (L ? " hari" : " days"), "", 2,
    L ? `Pool sudah berumur ${Math.floor(ageDays)} hari — bukan token yang baru lahir kemarin.` : `The pool is ${Math.floor(ageDays)} days old — not a newborn token.`);
  else if (ageDays >= 7) add(L ? "Umur pool" : "Pool age", Math.floor(ageDays) + (L ? " hari" : " days"), "", 1,
    L ? `Pool baru berumur ${Math.floor(ageDays)} hari — masih muda, riwayatnya pendek.` : `The pool is only ${Math.floor(ageDays)} days old — short track record.`);
  else add(L ? "Umur pool" : "Pool age", ageDays < 1 ? "<1 " + (L ? "hari" : "day") : Math.floor(ageDays) + (L ? " hari" : " days"), "", 0,
    L ? "Pool berumur kurang dari seminggu — fase paling rawan rug." : "The pool is under a week old — the highest rug-risk phase.");
  // Authorities
  if (d.mintAuthority === undefined && d.freezeAuthority === undefined)
    add("Mint / freeze authority", "—", L ? "RPC tidak terbaca" : "RPC unreadable", null,
      L ? "Mint/freeze authority tidak terbaca dari RPC saat ini — jangan anggap aman." : "Mint/freeze authority could not be read from RPC — do not assume it is safe.");
  else if (!d.mintAuthority && !d.freezeAuthority)
    add("Mint / freeze authority", L ? "Dimatikan" : "Revoked", "", 2,
      L ? "Mint dan freeze authority sudah dimatikan — pembuatnya tidak bisa mencetak token baru atau membekukan walletmu." : "Mint and freeze authority are revoked — the creator cannot print more or freeze your wallet.");
  else if (d.mintAuthority && d.freezeAuthority)
    add("Mint / freeze authority", L ? "Masih aktif" : "Still active", "", 0,
      L ? "Mint DAN freeze authority masih dipegang pembuatnya — bisa mencetak token baru dan membekukan wallet. Vektor rug klasik." : "Mint AND freeze authority are still held — new tokens can be printed and wallets frozen. Classic rug vector.");
  else
    add("Mint / freeze authority", d.mintAuthority ? "Mint aktif" : "Freeze aktif", "", 1,
      L ? `${d.mintAuthority ? "Mint" : "Freeze"} authority masih aktif — ada satu tombol berbahaya yang belum dimatikan.` : `${d.mintAuthority ? "Mint" : "Freeze"} authority is still active — one dangerous button remains.`);
  // Holder concentration
  if (d.top10Pct == null) add(L ? "Konsentrasi holder" : "Holder concentration", "—", L ? "data holder terbatas" : "holder data limited", null, null);
  else if (d.top10Pct <= 30) add(L ? "10 holder terbesar" : "Top 10 holders", d.top10Pct.toFixed(1) + "%", "", 2,
    L ? `10 wallet terbesar memegang ${d.top10Pct.toFixed(1)}% suplai — cukup tersebar.` : `Top 10 wallets hold ${d.top10Pct.toFixed(1)}% of supply — reasonably spread.`);
  else if (d.top10Pct <= 55) add(L ? "10 holder terbesar" : "Top 10 holders", d.top10Pct.toFixed(1) + "%", "", 1,
    L ? `10 wallet terbesar memegang ${d.top10Pct.toFixed(1)}% suplai — satu dump besar bisa menjatuhkan harga.` : `Top 10 wallets hold ${d.top10Pct.toFixed(1)}% — one big dump can crash the price.`);
  else add(L ? "10 holder terbesar" : "Top 10 holders", d.top10Pct.toFixed(1) + "%", "", 0,
    L ? `10 wallet terbesar memegang ${d.top10Pct.toFixed(1)}% suplai — sangat terkonsentrasi, harga dikendalikan segelintir wallet.` : `Top 10 wallets hold ${d.top10Pct.toFixed(1)}% — highly concentrated; a few wallets control the price.`);
  // Sell pressure
  const b = d.topPool?.buys24, s = d.topPool?.sells24;
  if (b == null || s == null || b + s === 0) add(L ? "Tekanan jual 24 jam" : "24h sell pressure", "—", "", null, null);
  else {
    const sellPct = 100 * s / (b + s);
    const val = `${b.toLocaleString()} / ${s.toLocaleString()}`;
    const note = L ? `beli / jual (${sellPct.toFixed(0)}% jual)` : `buys / sells (${sellPct.toFixed(0)}% sells)`;
    if (sellPct <= 55) add(L ? "Tekanan jual 24 jam" : "24h sell pressure", val, note, 2,
      L ? `Transaksi 24 jam seimbang (${sellPct.toFixed(0)}% jual).` : `24h flow is balanced (${sellPct.toFixed(0)}% sells).`);
    else if (sellPct <= 70) add(L ? "Tekanan jual 24 jam" : "24h sell pressure", val, note, 1,
      L ? `Penjual lebih ramai dari pembeli (${sellPct.toFixed(0)}% transaksi jual dalam 24 jam).` : `Sellers outnumber buyers (${sellPct.toFixed(0)}% of 24h trades are sells).`);
    else add(L ? "Tekanan jual 24 jam" : "24h sell pressure", val, note, 0,
      L ? `Tekanan jual berat: ${sellPct.toFixed(0)}% transaksi 24 jam adalah penjualan.` : `Heavy sell pressure: ${sellPct.toFixed(0)}% of 24h trades are sells.`);
  }
  const scored = signals.filter(x => x.score != null);
  const avg = scored.length ? scored.reduce((a, x) => a + x.score, 0) / scored.length : 0;
  const hasZero = scored.some(x => x.score === 0);
  const verdict = avg >= 1.6 && !hasZero ? "good" : avg >= 0.9 ? "mid" : "bad";
  return {signals, reasons, verdict, avg};
}

let lastResult = null;
function render(addr, d) {
  const t = T[lang];
  const {signals, reasons, verdict} = evaluate(d);
  const [big, sub] = t.verdicts[verdict];
  $("verdict").className = "verdict " + verdict;
  $("verdict").innerHTML = `<div class="big">${esc(big)}</div><div class="sub">${esc(sub)}</div>`;
  $("token-name").textContent = `${d.name} (${d.symbol})`;
  $("token-meta").textContent = `${fmtPrice(d.price)} · mcap ${fmt$(d.mcap)} · vol 24h ${fmt$(d.vol24)}`;
  $("token-addr").textContent = addr;
  const img = $("token-img");
  if (d.image) { img.src = d.image; img.classList.remove("hidden"); } else img.classList.add("hidden");
  const badge = $("data-badge");
  badge.textContent = d.sample ? t.sample : t.live;
  badge.className = "badge" + (d.sample ? " sample" : "");
  $("signals").innerHTML = signals.map(s => `<div class="signal">
    <div class="label"><span class="dot ${s.score == null ? "unknown" : s.score === 2 ? "good" : s.score === 1 ? "mid" : "bad"}"></span>${esc(s.label)}</div>
    <div class="value">${esc(s.value)}</div><div class="note">${esc(s.note)}</div></div>`).join("");
  $("reasons").innerHTML = reasons.map(r => `<li>${esc(r)}</li>`).join("");
  const en = T.en.verdicts[verdict];
  $("summary-en").textContent = lang === "id"
    ? `English summary: ${d.name} (${d.symbol}) — ${en[0]}. ${en[1]}`
    : `Ringkasan: ${d.name} (${d.symbol}) — ${T.id.verdicts[verdict][0]}.`;
  $("result").classList.remove("hidden");
  lastResult = {addr, d, verdict, big, reasons};
}

async function check(addr) {
  const t = T[lang];
  addr = (addr || "").trim();
  $("status").className = "status";
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr)) { $("status").textContent = t.badAddr; $("status").classList.add("err"); return; }
  $("check").disabled = true;
  $("status").textContent = t.checking;
  try {
    const d = await fetchToken(addr);
    if (!d) { $("status").textContent = t.notFound; $("status").classList.add("err"); $("result").classList.add("hidden"); return; }
    $("status").textContent = "";
    render(addr, d);
  } catch (e) {
    $("status").textContent = "";
    render(addr, SAMPLE);
  } finally { $("check").disabled = false; }
}

function applyLang() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $("tagline").textContent = t.tagline;
  $("addr-label").textContent = t.addrLabel;
  $("check").textContent = t.check;
  $("try-label").textContent = t.tryLabel;
  $("hint").textContent = t.hint;
  $("why-title").textContent = t.why;
  $("copy").textContent = t.copy;
  $("how-title").textContent = t.how;
  $("how-list").innerHTML = t.howList.map(x => `<li>${esc(x)}</li>`).join("");
  $("warn").textContent = t.warn;
  $("lang").textContent = lang === "id" ? "EN" : "ID";
  if (lastResult) render(lastResult.addr, lastResult.d);
}
$("check").onclick = () => check($("addr").value);
$("addr").addEventListener("keydown", e => { if (e.key === "Enter") check($("addr").value); });
document.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => { $("addr").value = b.dataset.preset; check(b.dataset.preset); });
$("lang").onclick = () => { lang = lang === "id" ? "en" : "id"; applyLang(); };
$("copy").onclick = () => {
  if (!lastResult) return;
  const text = `Cek Dulu: ${lastResult.d.name} (${lastResult.d.symbol}) — ${lastResult.big}\n${lastResult.addr}\n` +
    lastResult.reasons.map(r => "• " + r).join("\n") + "\nData: CoinGecko API + Solana RPC. Bukan saran keuangan.";
  navigator.clipboard.writeText(text).then(() => $("copy").textContent = T[lang].copied);
};
applyLang();
// Deep link: ?token=<mint> auto-checks (handy for sharing a verdict).
const q = new URLSearchParams(location.search).get("token");
if (q) { $("addr").value = q; check(q); }
// ?demo=1 renders the clearly-labeled sample (offline screenshots / API-down preview).
if (new URLSearchParams(location.search).get("demo")) {
  $("addr").value = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
  render($("addr").value, SAMPLE);
}
