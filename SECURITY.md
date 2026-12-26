# AlertNG Security & Performance Baseline

OWASP-aligned hardening for every public endpoint. All code paths preserve existing functionality — this document is the auditable contract.

## 1. Rate limiting (api/_security.js)

Sliding-window limiter applied to **every** route via `secureApi()`:

| Scope | Endpoint budget | Why |
|---|---|---|
| `alerts` | GET 180/min, POST 15/min, PUT 30/min | Public grid reads generous; alert issuance is official-only + tightly budgeted |
| `sightings` | GET 60/min, POST **8 per 10 min**, PUT 30/min | Public spam vector — hoax flood control |
| `reports` | GET 90/min, POST **8 per 10 min**, PUT 20/min | Citizen intake flood control |
| `upload` | POST **8 per 10 min** | Storage abuse control |
| `otp` | POST **6 per 10 min** | Robo-call cost protection |
| `donations` | POST **10 per 10 min** | Payment-attempt throttling |
| `subscribe`, `contact`, `api-requests` | POST 5–6 per 10 min | Enumeration/spam control |
| `stats`, `safety-tips`, `stations`, `leaders`, `news`, `broadcasts`, `rejection-log` | GET 30–90/min (+ CDN caching 30–300s) | Read-only |
| Official mutations (`global-feeds` POST, `alerts` PUT...) | 15–30/min + **312** session check | Token-gated |

- Two independent controls: **per-identity** (token-hash when authenticated, IP-hash when anonymous) and a global **per-IP ceiling** (240–360/min) that catches token rotation attacks.
- Graceful exhaustion: `429` with `Retry-After` seconds + `X-RateLimit-Limit/Remaining` on every response.
- Limitation: the window store is per-serverless-instance (documented scale-out: move buckets to Redis/Upstash when crossing ~10k rps).

## 2. Input validation & sanitization

All citizen-facing payloads are validated by the schema engine (`validate()`):

- **Type enforcement**: string, int (range), number, boolean, enum (states/agencies/actions), GPS (`-90..90` / `-180..180`, 5-decimal rounding), URL (https-only), phone (E.164-ish).
- **Length limits** on every field (name ≤120, description ≤700, officer note ≤280/300, photo URL ≤800, base64 ≤5.6 MB).
- **Unknown fields are rejected** (`422 Validation failed` with per-field details) — prevents mass-assignment and DB-column probes.
- **Sanitization**: control characters and NUL bytes stripped, whitespace collapsed, strings trimmed & capped.
- **Upload hardening**: declared content type allowlist (JPEG/PNG/WebP) **plus magic-byte sniffing**; server-generated storage keys (client filenames never trusted); 4 MB post-compression cap.
- **XML injection**: every field interpolated into CAP 1.2 payloads passes through `xmlEscape()`.
- Responses are generic on failure — `500 {"error":"Internal server error"}`, never stack traces, SQL, or vendor messages.

## 3. Secret & key handling

- No secrets in source. Database/service keys come from environment variables only (`SUPABASE_SERVICE_ROLE_KEY` server-side; `VITE_SUPABASE_ANON_KEY` is a *publishable* anon key by design and safe client-side).
- Webhook signing secret (`MOR_WEBHOOK_SECRET`) is env-based; missing secret = explicit sandbox mode (`webhookSecret().fromEnv`). HMAC SHA-256 with `timingSafeEqual` comparison.
- Reporter identities are **salted SHA-256 hashes** (`crypto`) — never stored in the clear, never returned by any endpoint (`PUBLIC_COLS` projections exclude `reporter_hash`).
- Rotation path: swap env vars in the hosting dashboard → instant effect, no code change. Nothing sensitive ships to the browser bundle.

## 4. Access control matrix

| Resource | Anonymous citizen | Verified official (NAPTIP/NPF/NSCDC/DSS token) | Service role (server only) |
|---|---|---|---|
| View active/found alerts & case files | ✅ read | ✅ | ✅ |
| File sighting tip / missing-person intake | ✅ (8 per 10 min) | ✅ | ✅ |
| Track own intake by ref code | ✅ (ref-guarded) | ✅ | ✅ |
| Dispute a hoax decision on own tip | ✅ (hoax→pending only) | ✅ | ✅ |
| Upload evidence photo | ✅ (magic-bytes, ≤4 MB) | ✅ | ✅ |
| Subscribe / donate / contact | ✅ (throttled) | ✅ | ✅ |
| Issue AMBER alert (national blast) | ❌ 401 | ✅ (4-gates + attestation) | ✅ |
| Mark case FOUND (arms 72h purge) | ❌ | ✅ | ✅ |
| Assign case officer | ❌ | ✅ (criteria JSONB, audited) | ✅ |
| Moderate tips (verify/hoax/decisive/duplicate) | ❌ | ✅ | ✅ |
| Attach officer note to a tip | ❌ | ✅ | ✅ |
| Review/escalate/resolve/reject intakes | ❌ | ✅ (escalate re-enforces gates) | ✅ |
| Pull partner feeds / forward cross-border CAP | ❌ | ✅ | ✅ |
| Billing webhook + orders | ❌ (HMAC-gated) | ✅ | ✅ |
| Audit log read | ❌ | ✅ (rate-limited) | ✅ |
| `audit_log` insert | ❌ | ❌ (server-only helper) | ✅ |

## 5. Database indexing

See `db/indexes.sql` — covers all hot query shapes (status+recency, per-case timelines, purge sweeps, ref-code lookups, corroboration windows). Every public list pairs an index with a hard LIMIT; paginated routes expose `X-Total-Count`.

## 6. Frontend performance

- Code splitting: `charts`, `leaflet`, `supabase`, `motion` in separate chunks (main bundle ~213 KB gzip shared across 27 pages).
- Images: hero media converted to WebP (`crowd-ai.jpg` 1.6 MB → `crowd-ai.webp` 77 KB, −95%); `loading="lazy"` + `decoding="async"` on all below-fold imagery; intrinsic `width/height` set to prevent CLS.
- Evidence photos are canvas-compressed to ≤200 KB before upload (2G-safe).
- Data: paginated endpoints (`page`/`per_page` ≤100, `X-Total-Count`), column-limited selects in aggregation, CDN cache headers on read-heavy endpoints, offline cache + sync queue for zero-signal areas.
- Edge headers (vercel.json): nosniff, Referrer-Policy, DNS-prefetch, restrictive CSP (scripts/styles self + GFonts; connections limited to app + Supabase; `object-src 'none'`).
