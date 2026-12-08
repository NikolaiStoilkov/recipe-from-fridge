# Recipe from Fridge

List what's in your fridge, get recipes back as **structured JSON** that the UI renders as cards.
Built with Next.js (App Router), TypeScript, Tailwind and the Claude API.

What it demonstrates:

- **Structured output** – the domain Zod schema is sent to Claude as `output_config.format` and
  the response comes back already parsed (`messages.parse`). The use case re-validates it anyway,
  so a bad model response becomes a typed `502`, never a broken UI.
- **Prompt design** – a stable, cacheable system prompt with explicit rules (pantry staples,
  dietary constraints, variety) and a small, tagged user message (`<fridge>`, `<dietary_preferences>`).
- **Loading and error states** – skeleton cards, cancel, retry for retryable errors only,
  refusals (`422`), invalid input (`400`), upstream failures (`502/503`).

## Architecture (hexagonal / ports & adapters)

```
src/
├── core/                         # no framework or SDK imports
│   ├── domain/                   # Recipe schema, ingredient rules, domain errors
│   ├── ports/
│   │   ├── suggest-recipes.ts    # inbound port (what the outside world may ask)
│   │   └── recipe-generator.ts   # outbound port (what the core needs)
│   └── application/
│       └── suggest-recipes.ts    # use case: normalize → generate → validate
├── adapters/
│   ├── inbound/http/             # Web Request/Response ↔ use case, error → status mapping
│   └── outbound/
│       ├── claude-recipe-generator.ts   # Claude structured outputs
│       ├── recipe-prompt.ts             # versioned prompt
│       └── fake-recipe-generator.ts     # deterministic, offline
├── composition/container.ts      # wires adapters into ports (env-driven)
├── app/                          # Next.js: page + thin route handler
├── components/ ui/               # React UI and the browser API client
tests/                            # Vitest: use case, adapters, HTTP handler
```

Dependencies point inwards: `app → adapters → core`. The core can be tested with a stub generator,
and the Claude adapter can be swapped for the fake one with an env var.

## Offline mode (no API credits needed)

```bash
npm run dev:offline   # http://localhost:3000
```

Uses the deterministic fake generator with ~1.2 s artificial latency, so you can see the loading
skeletons, cards and error handling without calling Claude. Environment variables set on the
command line win over `.env.local`.

## Running it

```bash
npm install
cp .env.example .env.local
ant auth login   # or set ANTHROPIC_API_KEY in .env.local
npm run dev
```

No credentials? Run against the fake generator:

```bash
RECIPE_GENERATOR=fake FAKE_LATENCY_MS=1500 npm run dev
```

## API

`POST /api/recipes`

```json
{ "ingredients": ["eggs", "spinach", "feta"], "dietary": ["vegetarian"], "maxRecipes": 3 }
```

| Status | When |
| --- | --- |
| 200 | `{ ingredients, recipes: Recipe[] }` |
| 400 | invalid JSON, no ingredients, unknown dietary preference, `maxRecipes` outside 1–5 |
| 422 | the model declined the request |
| 502 | the model answered with data that does not match the schema |
| 503 | provider unavailable / rate-limited / misconfigured |

Errors always have the shape `{ "error": { "code", "message", "retryable" } }`.

## Scripts

| Script | |
| --- | --- |
| `npm run dev` | dev server |
| `npm test` | unit tests (no network) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
