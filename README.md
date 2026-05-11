# HR Resume & LinkedIn Shortlisting Agent

A production-grade single-page React application for HR screening. It parses job descriptions, ingests resumes/LinkedIn profiles, scores candidates with Gemini 2.5 Flash Lite, supports HR overrides, and exports ranked reports. Core screening runs entirely in the browser; the existing backend remains for authentication, saved resume history, and job scraping.

## Highlights

- End-to-end pipeline: JD parsing → profile parsing → semantic scoring → ranked shortlist → HR override → export
- Runs fully in-browser for screening (no server required for the pipeline)
- Gemini 2.5 Flash Lite via `@google/generative-ai`
- PDF/DOCX/JSON/TXT ingestion with OCR-aware PDF parsing
- Audit trail for overrides, plus JSON/PDF/HTML exports
- Disclosure and security mitigations visible in-app (Docs route)

## Core Flow

1. **JD Upload**: paste text or upload PDF/DOCX/TXT; parse into structured requirements
2. **Candidate Ingestion**: upload resumes or paste LinkedIn JSON/text (max 20)
3. **Processing**: profile parser + scoring agent + report summary with streaming log
4. **Shortlist**: ranked table, filters, and per-dimension override modal
5. **Report**: export PDF, JSON, or HTML with overrides and methodology

## Security & Compliance

- API key stored only in `sessionStorage` (never persisted in `localStorage`)
- Prompt injection mitigation via sanitizer wrappers
- Output validation on scoring payloads
- File type and size validation before parsing
- Human override logging with timestamps
- Privacy notice banner on first load and clear-all-data action

## Tech Stack

- **Frontend**: React, TypeScript, Vite, TailwindCSS, shadcn/ui
- **AI**: Gemini 2.5 Flash Lite (`@google/generative-ai`)
- **Parsing**: `pdfjs-dist` + OCR utilities, `mammoth` for DOCX
- **Charts**: Recharts
- **Export**: `jspdf`, `jspdf-autotable`, JSON/HTML download helpers
- **Backend (optional)**: Node.js, Express, MongoDB, JWT cookies

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- MongoDB (only if using auth/history API)

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Frontend only:

```bash
npm run dev:frontend
```

Backend only (optional):

```bash
npm run dev:backend
```

### Gemini API Key

The app expects a Gemini API key entered via the Settings modal in the UI. The key is stored only in the current browser session. Optional fallback:

```
VITE_GEMINI_API_KEY=your_api_key_here
```

## Environment Variables (Backend)

```
MONGO_URI=mongodb://localhost:27017/resume_match_analyzer
JWT_SECRET=changeThisToSecureSecretInProduction
```

## API Endpoints (Optional Backend)

### Authentication

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Resumes

- `POST /api/resumes`
- `GET /api/resumes`
- `GET /api/resumes/:id`
- `PATCH /api/resumes/:id`
- `DELETE /api/resumes/:id`

## Project Structure

```
src/
├── agents/               # Gemini prompt agents for JD, profile, scoring, report
├── components/
│   ├── layout/           # Sidebar + header
│   ├── shared/           # ScoreCard, override modal, agent log
│   ├── steps/            # Step1..Step5 flow
│   └── ui/               # shadcn/ui components
├── constants/            # Scoring rubric and weights
├── contexts/             # Global screening state
├── pages/                # Routes (Index hosts the screening flow)
├── services/             # Existing auth/history services
├── utils/                # PDF/DOCX/LinkedIn parsing + exports + sanitizer
└── server/               # Optional Express API
```

## Exports

- **PDF**: Cover, summary, ranked table, top 5 details, override audit, methodology
- **JSON**: Metadata, JD requirements, candidates, overrides, security log
- **HTML**: Lightweight report summary and table

## Notes & Insights

- Scoring uses a 5-dimension rubric with weighted totals (Skills 30%, Experience 25%, Portfolio 20%, Education 15%, Communication 10%).
- Overrides apply per-dimension and recalculate totals.
- Candidate processing includes one retry per agent for robustness.

## Puppeteer Job Scraping (Optional)

To run the app with Puppeteer MCP server in parallel:

```bash
npm run dev:all
```

For more details, see PUPPETEER_GUIDE.md.

## License

MIT
