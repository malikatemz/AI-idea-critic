# AI Idea Critic

AI Idea Critic is a stateless Next.js 15 app that sends a startup idea to Claude Sonnet 4, then returns a structured critique with a steelman, six scores, key risks, killer questions, precedents, and three concrete next steps.

## Stack

- Next.js 15
- TypeScript
- Tailwind CSS
- Anthropic SDK (`@anthropic-ai/sdk`)
- Model: `claude-sonnet-4-20250514`

## Features

- Single-page interface with a focused idea submission form
- Contrarian mode that critiques from a failure-first perspective
- Streaming JSON response from `POST /api/critique`
- Skeleton loading state while the critique is being generated
- Inline error handling for empty input and API failures
- Stateless architecture with no auth and no database

## Getting started

1. Install dependencies:

```bash
npm install
```

2. Create a local environment file:

```bash
cp .env.local.example .env.local
```

3. Add your Anthropic API key to `.env.local`:

```env
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

4. Start the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000).

## API

### `POST /api/critique`

Request body:

```json
{
  "idea": "An AI tool for independent accountants that turns inbox threads into monthly books.",
  "contrarian": false
}
```

Successful responses stream a JSON object with this shape:

```json
{
  "steelman": "string",
  "scores": {
    "problem": 1,
    "market": 1,
    "competition": 1,
    "business_model": 1,
    "feasibility": 1,
    "founder_fit": 1
  },
  "risks": [
    {
      "label": "string",
      "severity": "dealbreaker"
    }
  ],
  "killer_questions": ["string"],
  "precedents": [
    {
      "company": "string",
      "outcome": "string"
    }
  ],
  "next_steps": ["string"]
}
```

## Project structure

```text
app/
  api/critique/route.ts
  globals.css
  layout.tsx
  page.tsx
components/
  CritiqueDisplay.tsx
  IdeaForm.tsx
  RiskBadge.tsx
  ScoreCard.tsx
lib/
  claude.ts
```

## Notes

- All Claude prompting, repair, validation, and JSON streaming logic lives in `lib/claude.ts`.
- The API key is read from `.env.local` through `process.env.ANTHROPIC_API_KEY`.
- The route returns JSON on success and JSON error messages on failure.
