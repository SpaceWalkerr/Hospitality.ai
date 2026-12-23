# Hospitality

**Insurance-aware hospital and treatment navigation.**
Built for the GE HealthCare Precision Care Challenge 2026.

During a medical emergency, nobody has time to read forty pages of policy
clauses. Hospitality reads them for you: it parses a health insurance document
into a normalized structure, explains what it covers in plain language with
every statement traced back to the clause it came from, ranks hospitals and
room categories against those terms, and stays with you through admission,
investigation, procedure and recovery.

---

## What it is not

This is decision support, not care. It is enforced in the prompts, in the
service layer, and in the UI:

- It does **not** diagnose, assess severity, or advise on treatment.
- It does **not** approve, reject, or guarantee any claim.
- It does **not** invent policy terms. What the document does not say goes into
  a visible `gaps` list rather than being filled in with what is "usually" true.
- Every coverage claim carries a citation, and every citation is re-verified
  against the source text server-side before it reaches the screen.
- It does **not** let an old policy pass for a live one. From the day after its
  printed end date, every screen says the cover has ended and shows the line
  that says so.

A persistent, non-dismissible disclosure sits under the header on every screen,
and every generated answer repeats the caveat in its own footer.

---

## Running it

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY for live model calls
npm run dev
```

Open http://localhost:3000. Node 20.9 or newer.

`npm run check` runs typecheck, lint and a production build in one go.

### Demo Mode

With no `ANTHROPIC_API_KEY` set, the app runs end to end on pre-authored
extractions of the three bundled sample policies, so every screen is
explorable offline. The header shows **Demo Mode** rather than **Live**, and
the coverage screen says so explicitly.

Demo Mode cannot parse a pasted or uploaded document — it says so plainly
rather than pretending. Add a key and restart to use your own policy.

Even in Demo Mode the citations are run through the same verification routine
as live output, so the "Verified in source" badge means the same thing in both.

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | — | Absent ⇒ Demo Mode. Read server-side only; never reaches the browser bundle. |
| `ANTHROPIC_MODEL` | `claude-opus-5` | Model used by all three AI components. |
| `ANTHROPIC_EFFORT` | `medium` | Thinking depth for the structured-extraction calls. |
| `NEXT_PUBLIC_SITE_URL` | — | Public origin for link previews and `robots.txt`. Picked up automatically on Vercel. |

### Tests

```bash
npx playwright install chromium   # once
npm run test:e2e                  # builds, starts the production server, runs the suite
npm run test:e2e:ui               # interactive runner
```

Playwright tests on a desktop and a phone viewport (158 runs; pure-logic and
API-level tests run on desktop only): the full flow from landing to journey,
keyboard and focus behaviour, theme persistence, undo, 404s, response headers,
what every screen says from the minute a policy runs out, rate limiting (the
limiter's maths against a fake clock, and 429s through the real middleware),
plus axe WCAG 2.2 AA scans of every screen in light and dark. They run against
the production standalone server on port 3100 with `ANTHROPIC_API_KEY` forced
empty, so they are deterministic, cost nothing, and never send a document to a
model. Set `E2E_SKIP_BUILD=1` to reuse an existing build.

**Live-path test.** Demo Mode never calls the Anthropic SDK, so the e2e suite
cannot see the code that only runs once a key is set. `npm run test:live-path`
covers it without a real key: it starts a mock of the Messages API, runs the
built app against it with a fake key (`ANTHROPIC_BASE_URL` pointed at the
mock), and drives every model-calling route through clean answers, messy
answers (off-vocabulary values, an invented quote), refusals, truncation,
non-JSON, 401, 400, 529, an oversized upload and an abandoned request. It also
inspects every request we send: model, safety preamble, no prefill, valid
effort, a schema strict mode accepts, and the key never appearing in logs.

```bash
npm run build && npm run test:live-path   # 57 checks, ~30s, no secrets
```

What it cannot tell you is whether the real model answers well. That is the
first thing to check once a key is set — see **Turning on Live mode**.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, build, the live-path
test and the e2e suite on every push and pull request, and checks that the
Docker image builds.

## Deploying

The app is a standard Next.js server (API routes stream model output, so it
needs a Node runtime, not static hosting). Set `ANTHROPIC_API_KEY` in the
host's secret store for live mode; leave it unset for a public Demo Mode.

**Vercel** — import the repo; no configuration needed. Add
`ANTHROPIC_API_KEY` under Project → Settings → Environment Variables. The
model routes declare `maxDuration = 120`; check that your plan allows
functions to run that long, or long policies may be cut off mid-stream.

**Containers** (Fly.io, Render, Railway, Cloud Run, ECS…):

```bash
docker build -t hospitality .
docker run -p 3000:3000 -e ANTHROPIC_API_KEY=sk-ant-... hospitality
```

The image runs the standalone server as a non-root user, listens on `$PORT`
(default 3000) and has a health check on `/api/config`.

**Any Node host** — `npm ci && npm run build && npm start`. `npm start` runs
the standalone server and honours `PORT` and `HOSTNAME`.

### Turning on Live mode

The public deployment runs in Demo Mode. To read real documents:

1. **Create an Anthropic API key** at console.anthropic.com, and set a monthly
   spend limit on it there before anything else.
2. **Set up shared rate limiting.** In Vercel → Storage, add Upstash Redis
   (the integration sets `KV_REST_API_URL`/`_TOKEN` for you). Without it each
   serverless instance counts separately, and the global ceiling that protects
   your bill does not hold.
3. **Add `ANTHROPIC_API_KEY`** in Vercel → Project → Settings → Environment
   Variables, for Production. Redeploy.
4. **Check it.** The header pill should read *Live*. Load each of the three
   samples and confirm the coverage page matches the source document — every
   clause chip should say *Verified in source*. Then try one real policy PDF.

Everything on our side of that call is covered by `npm run test:live-path`.
What only a real key can show is answer quality: whether the extraction is
right for documents you did not write. Check a handful of real policies by
hand before telling anyone the numbers are reliable.

**What a request costs** is driven by document length. A policy is sent once
for extraction and again with each journey stage and each question, so a full
session on a long policy is several full-document calls. Watch the usage page
in the Anthropic console for the first week and adjust `ANTHROPIC_EFFORT` or
the rate limits below if needed.

**Failure behaviour.** Any upstream error — bad key, rate limit, outage,
refusal, an answer cut off at the token limit — reaches the user as one plain
sentence; the full error is logged on the server. Closing the page mid-answer
cancels the model call, so abandoned sessions stop costing money. Documents
over 250,000 characters and questions over 600 are refused before any call is
made.

### Privacy and consent

Hospitality reads health insurance documents, which are personal data under
India's Digital Personal Data Protection Act, 2023. What is built:

- **Consent before reading.** Paste and upload are locked behind an unticked
  box that says where the text goes — including, in Live mode, that it is sent
  to Anthropic to be read. The server enforces it too: `/api/policy/parse` and
  `/api/policy/extract` refuse someone's own document unless the request
  carries the current `CONSENT_VERSION` (`lib/legal.ts`). Bump the version
  whenever the consent wording changes in substance. The bundled samples need
  no consent; they are not anyone's personal data.
- **A privacy notice (`/privacy`) and terms (`/terms`)**, written to match what
  the code actually does, and marked on the page as drafts under legal review.
- **Delete my data**, in every page's footer: removes every key the app wrote
  to the browser and reloads, with no Undo. Persistence stops first, so an
  answer still streaming in cannot write the session back.
- **Nothing to retain.** No database, no cookies, no analytics. Document
  contents never reach the server logs: model failures log the error, and
  schema mismatches log field paths and codes only.

**Still yours to do before launch:**

1. Set `NEXT_PUBLIC_PRIVACY_EMAIL` — the Act requires a published contact for
   privacy requests and grievances. Until it is set, `/privacy` says one will be
   published before launch.
2. Have a lawyer review `/privacy`, `/terms` and the consent wording
   (`components/Consent.tsx`), and confirm where Hospitality sits relative to
   IRDAI's rules on insurance intermediaries — explaining a policy someone
   already holds is generally treated differently from recommending one to buy,
   but that is a lawyer's call, not ours.
3. Read Anthropic's commercial terms and data-retention policy for API inputs,
   since the privacy notice points readers there.

### Rate limiting

Every `/api/*` request passes through `middleware.ts`, which rejects excess
traffic with `429`, `Retry-After` and `RateLimit-*` headers before any route or
model call runs. The UI shows the server's message rather than a status code.

| Route | Per client |
|---|---|
| `/api/policy/parse` | 10 per 10 min (full extraction — the most expensive call) |
| `/api/policy/extract` | 20 per 10 min |
| `/api/hospitals/match` | 40 per 10 min |
| `/api/journey/guidance` | 30 per 10 min |
| `/api/journey/ask` | 20 per 10 min |
| `/api/config` | 120 per min |

On top of that, the four model routes share a global ceiling
(`RATE_LIMIT_GLOBAL_PER_HOUR`, default 600 calls an hour across all clients),
so many clients together can't run a live key up either. Limits live in
`lib/rateLimit.ts`; the algorithm is a sliding-window counter.

| Variable | Purpose |
|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared counters across instances. **Needed on Vercel or any multi-instance host**; without it each instance counts separately. `KV_REST_API_URL`/`_TOKEN` (Vercel's Upstash integration) also work. If Redis is unreachable, counting falls back to memory rather than letting everything through. |
| `RATE_LIMIT_IP_HEADER` | Header that identifies the client. Default `x-forwarded-for` (right-most entry — the one the nearest proxy wrote). Use `fly-client-ip` on Fly.io, `cf-connecting-ip` behind Cloudflare. Don't expose the server directly to the internet without a proxy that sets this header, or clients can pick their own identity. |
| `RATE_LIMIT_GLOBAL_PER_HOUR` | Global model-call ceiling (default 600). |
| `RATE_LIMIT=off` | Disable entirely — local debugging only. |

### Security

- **Content-Security-Policy**, set as a static header (`lib/csp.ts`,
  `next.config.ts`): scripts and connections from this origin only, no
  framing, no plugins, no `<base>` or form hijacking. Scripts are
  `'self' 'unsafe-inline'` rather than nonce-based, deliberately. A nonce
  forces every page to render per request, and we built and measured that:
  under parallel load, per-request rendering produced a React hydration
  failure on roughly 1 in 10 loads (with or without the nonce itself), while
  the prerendered build failed 0 of 540. So the pages stay prerendered. The
  cost is that an injected *inline* script is not blocked; the exposure is
  small, because React escapes everything it renders and model output is shown
  as text, never HTML. `e2e/csp.spec.ts` watches every screen for violations
  and hydration failures, and fails if pages stop being prerendered.
- **Server code stays on the server.** `lib/services/*` imports
  `server-only`, so the build fails if a browser component imports it.
  Before this, the system prompts, the Anthropic SDK and Zod were all shipped
  to every visitor — no key was exposed, but it cost about 50 kB on every
  page. Browser code uses `lib/format`, `lib/journey`, `lib/policyRules`
  and `lib/policyPeriod`.
- **Dependencies.** `unpdf` is on 1.x, which removed the `canvas → tar`
  chain behind 12 advisories (one critical). `npm audit --omit=dev` now
  reports one item: the `postcss` that Next.js 15 bundles for build-time CSS
  processing of our own stylesheets — not user input. The fix is Next.js 16,
  a major upgrade worth planning on its own. The remaining dev-only advisories
  sit inside ESLint's glob matching.

---

## The three AI components

### 1. Policy Understanding Agent — `lib/services/policyAgent.ts`

Structured extraction via `client.messages.parse()` with a Zod schema, so the
model returns a validated `NormalizedPolicy` rather than prose to be scraped.
Extraction is delegated to the model deliberately: the clauses that decide
what a patient pays — proportionate deduction, co-pay ordering, scheme
exclusivity — are semantic, not lexical, and regex extraction over documents
that vary this much is a trap.

What is **not** delegated:

- **Arithmetic.** Resolved rupee caps (`1% of ₹5,00,000` → `₹5,000/day`) are
  computed in TypeScript from the extracted mode and value.
- **Verification.** The document is sent to the model with line numbers, and
  the model returns a verbatim quote plus a line range for every claim. Each
  quote is then located in the source (`verifyQuote`) using an exact
  normalized-substring match, falling back to a token-overlap window scan.
  Citations are stamped `exact`, `fuzzy` or `unverified`, and the UI renders
  the three differently — an unverifiable claim is visibly flagged rather than
  quietly presented as fact.
- **Expiry.** The model doesn't know today's date, so `lib/policyPeriod.ts`
  compares the end date with the date in India. Telling a family with cover
  that they have none is the worse mistake, so the last day still counts, an
  end date that isn't plain is never treated as expired, and one that the
  document doesn't bear out is put to the reader as a question.

The plain-language brief is a second, streamed call over the extraction only.

### 2. Hospital & Room Matching Engine — `lib/services/matchingEngine.ts`

Ranking and money are computed deterministically. No model is asked to do
arithmetic on somebody's hospital bill. The engine models:

- **Room fit** per category — within cap, over cap, or outside entitlement,
  including category-based schemes where the entitlement is a ward rather than
  a rupee figure.
- **Proportionate deduction** — where the policy applies it, exceeding the room
  cap scales *every* associated charge by `cap / actual`. This is the single
  largest source of surprise bills in the Indian market and usually dwarfs the
  room difference itself.
- **Procedure sub-limits**, **co-pay** (skipped and flagged when the document
  makes it age-conditional, rather than silently charged), **deductible
  ordering**, **out-of-network haircut**, **non-payable consumables** (only
  where the policy actually excludes them), **scheme package rates** for
  government cover, and the **sum insured** ceiling.

Scoring is a fixed weighted formula over network status, specialty fit,
out-of-pocket cost, distance, emergency capability, admission wait, rating and
bed availability. The full breakdown is exposed in the UI under "Why this
rank" — the ranking is auditable, not a black box.

The model's only job here is narration: explaining the ordering in the
patient's language, streamed in behind a list that has already painted.

### 3. Care Journey Copilot — `lib/services/journeyCopilot.ts`

A four-stage state machine — admission → investigation → procedure → recovery.
Each transition generates four stage-specific, policy-grounded guidance items
(structured output again, with citations verified the same way), plus a
stage-scoped question box answered strictly from the document.

The point is anticipation: telling someone about the 48-hour pre-authorisation
window while they can still act on it.

---

## Architecture

```
app/
  page.tsx              Landing / onboarding — sample, paste, or PDF upload
  coverage/             Coverage dashboard with clause citations
  hospitals/            Ranked hospital finder with trade-offs
  journey/              Stage tracker with contextual guidance
  api/
    policy/parse        NDJSON stream: status → policy → points → brief deltas
    policy/extract      Server-side PDF text extraction (unpdf)
    hospitals/match     NDJSON stream: ranking first, narration behind it
    journey/guidance    Stage guidance
    journey/ask         Stage-scoped Q&A stream
    config              Reports Demo/Live to the client
lib/
  types.ts              Domain model — Citation is threaded through everything
  store.tsx             Session context + the NDJSON stream hook
  data/                 Fixtures: 3 policies, 14 hospitals, localities
  services/             The three agents, plus client, verification, demo mode
  quoteCheck.ts         Finds a quote in the source; the server and the landing page run it
  policyPeriod.ts       Whether a policy has run out, and the line that proves it
  bill.ts               The matching engine's bill arithmetic, line by line
components/
  landing/              The peeling policy, the bill you can drag, the quote you can edit
  ui/                   Buttons, stamps, pen marks, fields, dialogs, loading and error states
  viz/                  The trade-off plot
  …                     Shell, page turn, citation drawer, cap meter, hospital card
```

**Data** lives behind repository-shaped accessors (`listHospitals()`,
`getSamplePolicy()`) so a real database can replace the fixtures without
touching callers.

**Keys** never reach the browser. Every model call goes through a route handler
that imports from `lib/services/anthropic.ts`, which is the only place a client
is constructed.

**PDF upload** rebuilds text line by line from glyph positions
(`app/api/policy/extract/route.ts`) rather than accepting a flat string. Every
coverage claim cites a line range, so a PDF that collapsed into one paragraph
would leave every citation pointing at "line 1". Citations authored against the
original documents still resolve `exact` against the PDF-extracted text, whose
line wrapping differs — the quote normaliser is insensitive to re-wrapping.

**Streaming** is newline-delimited JSON over `fetch` + `ReadableStream`. One
response carries both structured payloads and token deltas, so the hospital
list can paint from a deterministic result while the narrative streams in
behind it. Deltas are flushed on animation frames rather than per token — a
token-per-render loop stutters, and this screen should feel calm.

---

## Design

**Your policy, in triplicate.** The look comes from the thing people are already
holding at the billing counter: an Indian hospital bill book, coloured carbonless
paper in sets with one ink. The colour of the paper says what kind of answer you
are reading. White is the insurer's own words, pink is what they mean, yellow is
what it costs, and green is what to do and by when. The header is the cloth
binding every sheet hangs from, and the footer is the grey board at the back.

`DESIGN.md` is the full reference: every token, every component, and the rules
that keep new screens in the same book.

**Two voices, two typefaces.** The insurer is always set in Times. We are always
set in Anek, one design drawn across ten Indian scripts by Ek Type in Mumbai. Its
width axis fits the headline to a printed measure, and makes an amount heavier and
wider the more of it is yours to pay.

**Every mark means something.** A rubber stamp is a verdict or a deadline. A
ballpoint ring or tick is a choice you made. A perforation is where you tear to
move on. Every citation is a corner of the original sheet, turned up so its carbon
back shows, and it opens the policy at that line.

**The landing page proves it instead of saying it.** Three things there are real,
not illustrations of the product:

- The policy peels off the page (WebGL, no library). Grab it, throw it, or scroll.
- Drag the room rate and every line of the bill is cut, by the matching engine's
  own arithmetic (`lib/bill.ts`).
- Change a word in a quote and its stamp comes off. That is the same check the
  server runs on every citation (`lib/quoteCheck.ts`).

**One answer per screen.** Each screen opens with a single verdict: the policy and
its sum insured, the top-matched hospital and what you'd pay, the current stage.
The next step follows you in a slim bar once the verdict scrolls away.

**Tokens, not values.** `data-sheet="pink"` on any element sets the paper, the
inks and every status colour for what is inside it, so no component knows which
page it is on. It all lives in `app/globals.css`. Components are in
`components/ui/`.

**Light and dark.** The theme follows the system by default, with a System / Light
/ Dark switch in the header and footer, and a pre-paint script prevents a flash of
the wrong one. At night each paper goes dark in its own hue, so pink still means
what pink meant.

**Phone first.** The index tabs move to the bottom edge, the policy opens from the
bottom, case inputs collapse to a one-line summary, and every control has at least
44px of reach. If a connection drops halfway through an answer, what arrived stays
on the page with a way to fetch the rest. `prefers-reduced-motion` replaces the
peeling sheet with a flat one, stops the page being held in place, and turns page
turns into ordinary navigation. Entry animations fill `backwards`, never `both`: a
finished animation must not leave a transform behind, or it becomes the containing
block for every `position: fixed` descendant.

**The share card** is drawn in code (`app/opengraph-image.tsx`). Its lettering is
saved as outlines, because the image renderer can't read the font. If the words or
the typeface change, run `npm run build && node scripts/og-lettering.mjs`.

### Data visualization

Two custom visualizations, both chosen by the data's job rather than by taste.

**The cap meter** (`components/CapMeter.tsx`): room rent against the daily limit.
What runs past the limit is drawn beyond a printed limit line, hatched as well as
red, so excess reads as excess in print, in forced colours, and to anyone who
can't tell the two hues apart.

**The trade-off plot** (`components/viz/TradeOffPlot.tsx`): distance against what
you pay, which is the brief's "surface the trade-offs" requirement taken literally.
A ranked list flattens a two-dimensional decision into one number; a scatter shows
the cheap-and-close corner and what it costs to leave it. It is how you discover,
at a glance, that a hospital can be in-network *and* cashless and still leave
₹1.5 lakh with you, because proportionate deduction applies.

Network status is a **state**, so it wears the reserved status trio, and never
colour alone: each state also carries its own shape and appears in the key with a
label. Three states is also the all-pairs series cap the palette was validated
against. Pointing anywhere picks the nearest mark and rules it off to both axes,
every mark can be reached by keyboard, and the line under the chart spells out the
one you are on. The ranked list below is its table view.

Both are always drawn on the white sheet, so there is one surface per theme to
validate, and the palette is computed rather than eyeballed. Light, against
`#fcfcff`: worst CVD ΔE **9.8** (deutan; target ≥8), worst normal-vision ΔE
**21.0** (floor ≥15). Dark, against `#17182f`: worst CVD ΔE **9.7**, normal-vision
ΔE **16.1**. All six marks clear 3:1 contrast. Re-run before changing any of them:

```bash
node scripts/validate_palette.js "#00846c,#bd8a12,#a8102a" --mode light --surface "#fcfcff" --pairs all
node scripts/validate_palette.js "#18a07e,#bb881a,#c04637" --mode dark --surface "#17182f" --pairs all
```

## Data

Everything is synthetic. The three policy documents are fictional but modelled
closely on the structure and vocabulary of real Indian health insurance
paperwork: an IRDAI-style retail indemnity policy, an Ayushman Bharat PM-JAY
entitlement record, and an employer group mediclaim certificate, with ESI/CGHS
coordination clauses where they belong.

**Hospital data lives in spreadsheets** (`data/hospitals/*.csv`): hospitals,
room categories and rates, insurer empanelment, procedure packages, and the
insurers themselves. `npm run data:import` validates every row and generates
`lib/data/dataset.json`; CI fails if the two drift apart. Onboarding a real
data source, say for a pilot with one employer's insurer, is a matter of
filling those sheets in. No code change is needed, including for a new insurer,
whose policies are matched to its network through `insurers.csv`. The column
guide is `data/hospitals/README.md`.

Every hospital carries a `source`. The bundled 14 are `illustrative`, and the
app labels them so on every card with a note above the list. Real rows must
say when they were last checked, which is shown on screen too, and the import
warns about anything older than six months.

## Known limits of the prototype

- Fixtures only — no persistence between sessions beyond `sessionStorage`.
- Rate limits are in memory per instance unless Redis is configured (see Deploying).
- Scanned PDFs will not read; there is no OCR. The upload path says so.
- Bed availability, tariffs and empanelment are static rather than live feeds.
- Distances are straight-line, not drive time.
- Demo Mode cannot parse arbitrary documents.
- The model isn't told today's date, so its written answers never mention that a
  policy has run out. The notice above them on every screen does.
