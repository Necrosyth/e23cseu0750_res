Here's your comprehensive prompt:

---

## 🧠 Master Build Prompt — HR Resume & LinkedIn Shortlisting Agent

---

### CONTEXT & MISSION

Build a **production-grade, single-page React application** (JavaScript only, no TypeScript) that acts as an AI-powered HR screening agent. The app uses the **Gemini 2.5-flash-lite** model via the Google Generative AI JS SDK. The app must handle the **entire pipeline**: JD parsing → resume/LinkedIn ingestion → semantic scoring → ranked shortlist → human override → report export.

**No backend. No Python. Pure React + Gemini API in the browser.**

---

### TECH STACK (STRICT)

| Layer | Choice |
|---|---|
| UI Framework | React (JSX, functional components, hooks) |
| LLM | `gemini-2.5-flash-lite` via `@google/generative-ai` npm package |
| PDF Parsing | `pdfjs-dist` (browser build) |
| DOCX Parsing | `mammoth` (browser build) |
| Styling | Tailwind CSS (CDN or PostCSS) |
| Charts | `recharts` |
| Export | `jspdf` + `jspdf-autotable` for PDF, native JSON download |
| State | `useState`, `useReducer`, `useContext` — no Redux |
| Storage | `localStorage` for session persistence |
| Language | JavaScript only (`.jsx` files) |

---

### APPLICATION ARCHITECTURE

Build these files/modules:

```
src/
├── App.jsx                      # Root, router between steps
├── context/AppContext.jsx        # Global state (JD, candidates, scores, overrides)
├── components/
│   ├── layout/
│   │   ├── Sidebar.jsx           # Step navigator + progress
│   │   └── Header.jsx
│   ├── steps/
│   │   ├── Step1_JDUpload.jsx    # JD text input or file upload
│   │   ├── Step2_CandidateIngestion.jsx  # Resume/LinkedIn upload
│   │   ├── Step3_Processing.jsx  # Live agent pipeline view
│   │   ├── Step4_Shortlist.jsx   # Ranked table + scores
│   │   └── Step5_Report.jsx      # Export controls
│   ├── shared/
│   │   ├── ScoreCard.jsx         # Per-candidate rubric breakdown
│   │   ├── OverrideModal.jsx     # HR override UI
│   │   ├── DimensionBar.jsx      # Visual score bar per dimension
│   │   ├── CandidateRow.jsx      # Row in ranked table
│   │   └── AgentLog.jsx          # Live streaming log panel
├── agents/
│   ├── geminiClient.js           # Gemini SDK init, streaming helper
│   ├── jdParserAgent.js          # Extracts structured JD requirements
│   ├── profileParserAgent.js     # Parses resume/LinkedIn → structured profile
│   ├── scoringAgent.js           # Scores each candidate on 5 dimensions
│   └── reportAgent.js            # Generates summary narrative
├── utils/
│   ├── pdfParser.js              # pdfjs-dist text extraction
│   ├── docxParser.js             # mammoth text extraction
│   ├── linkedinParser.js         # JSON/text LinkedIn profile normalizer
│   ├── exportPDF.js              # jsPDF report generation
│   ├── exportJSON.js             # JSON download helper
│   └── sanitizer.js             # Input sanitization (SECURITY)
└── constants/
    └── rubric.js                 # Scoring dimensions, weights, descriptors
```

---

### STEP-BY-STEP FEATURE SPEC

#### STEP 1 — JD Upload & Parse (`Step1_JDUpload.jsx` + `jdParserAgent.js`)

**UI:**
- Textarea for pasting raw JD text
- OR drag-and-drop / file picker for `.pdf` / `.docx` JD file
- "Parse JD" button triggers agent
- After parsing, display structured output in an editable card:
  - `jobTitle`, `requiredSkills[]`, `preferredSkills[]`, `minExperience`, `educationRequirement`, `certifications[]`, `domainKeywords[]`, `seniorityLevel`
- HR can edit any extracted field before proceeding

**Agent (`jdParserAgent.js`):**
```js
// Prompt structure to send to Gemini:
const JD_PARSE_PROMPT = `
You are a precise HR data extraction agent. Extract structured requirements from this Job Description.

Return ONLY valid JSON (no markdown, no explanation):
{
  "jobTitle": "",
  "requiredSkills": [],
  "preferredSkills": [],
  "minExperienceYears": 0,
  "educationRequirement": "",
  "certifications": [],
  "domainKeywords": [],
  "seniorityLevel": "junior|mid|senior|lead|director",
  "responsibilities": []
}

Job Description:
${jdText}
`;
```

---

#### STEP 2 — Candidate Ingestion (`Step2_CandidateIngestion.jsx`)

**UI:**
- Multi-file upload zone accepting `.pdf`, `.docx`, `.json`, `.txt`
- LinkedIn import: paste raw JSON (exported profile) OR paste plain text from LinkedIn
- Each uploaded file shows: filename, type icon, extracted text preview (collapsible), remove button
- "Add LinkedIn Profile" button opens a modal with a textarea
- Candidate count badge updates live
- Validate: max 20 candidates per batch (show warning)

**Parsers:**
- `pdfParser.js`: use `pdfjs-dist` to extract text page by page, concatenate
- `docxParser.js`: use `mammoth.extractRawText()` for DOCX
- `linkedinParser.js`: if JSON, map fields (`firstName`, `lastName`, `positions`, `skills`, `education`, `summary`); if plain text, pass to profileParserAgent

---

#### STEP 3 — Processing Pipeline (`Step3_Processing.jsx` + agents)

**UI:**
- Full-screen pipeline visualizer showing 4 agent stages as animated nodes:
  1. 🔍 JD Parser (already done — show ✅)
  2. 👤 Profile Parser (running per candidate)
  3. 📊 Score Agent (running per candidate)
  4. 📋 Report Agent (final)
- Live scrolling log panel (`AgentLog.jsx`) showing real-time streamed text from Gemini
- Per-candidate progress bar
- Estimated time remaining
- "Cancel" button that aborts processing

**Profile Parser Agent (`profileParserAgent.js`):**
```js
const PROFILE_PARSE_PROMPT = `
Extract a structured candidate profile from this resume/LinkedIn text.
Return ONLY valid JSON:
{
  "name": "",
  "email": "",
  "phone": "",
  "currentTitle": "",
  "totalExperienceYears": 0,
  "skills": [],
  "workHistory": [{ "company": "", "role": "", "duration": "", "domain": "", "highlights": [] }],
  "education": [{ "degree": "", "institution": "", "year": 0 }],
  "certifications": [],
  "projects": [{ "name": "", "description": "", "technologies": [] }],
  "communicationSample": ""  // use summary/objective section
}

Resume text:
${resumeText}
`;
```

**Scoring Agent (`scoringAgent.js`):**

Send ONE prompt per candidate with both JD requirements and candidate profile:

```js
const SCORE_PROMPT = `
You are an expert HR scoring agent. Score this candidate against the job requirements on 5 dimensions.

JD Requirements: ${JSON.stringify(jdRequirements)}
Candidate Profile: ${JSON.stringify(candidateProfile)}

Return ONLY valid JSON (scores 0-10, no markdown):
{
  "candidateName": "",
  "dimensions": {
    "skillsMatch": { "score": 0, "justification": "", "evidence": "" },
    "experienceRelevance": { "score": 0, "justification": "", "evidence": "" },
    "educationCerts": { "score": 0, "justification": "", "evidence": "" },
    "projectPortfolio": { "score": 0, "justification": "", "evidence": "" },
    "communicationQuality": { "score": 0, "justification": "", "evidence": "" }
  },
  "weightedTotal": 0,
  "recommendation": "strong_hire|hire|maybe|no_hire",
  "topStrengths": [],
  "keyGaps": [],
  "summaryNarrative": ""
}

Weights: skillsMatch=30%, experienceRelevance=25%, projectPortfolio=20%, educationCerts=15%, communicationQuality=10%
Calculate weightedTotal = (skillsMatch*0.3 + experienceRelevance*0.25 + projectPortfolio*0.2 + educationCerts*0.15 + communicationQuality*0.1) * 10
`;
```

---

#### STEP 4 — Shortlist & Override (`Step4_Shortlist.jsx`)

**UI — Ranked Table:**
- Sortable, filterable table with columns:
  `Rank | Name | Recommendation Badge | Skills | Exp | Edu | Portfolio | Comm | Total | Actions`
- Color-coded rows: green (≥75), yellow (50-74), red (<50)
- Recommendation badges: `🟢 Strong Hire` / `🔵 Hire` / `🟡 Maybe` / `🔴 No Hire`
- Click any row → expand `ScoreCard.jsx` showing full rubric breakdown with `DimensionBar` components
- Search/filter by name, skills, recommendation
- Toggle: show/hide no-hire candidates

**ScoreCard (`ScoreCard.jsx`):**
- Radar/spider chart using recharts showing all 5 dimensions
- Per-dimension row: dimension name | weight | score bar | score/10 | justification text | evidence snippet
- Weighted total prominently displayed
- Top 3 strengths (green tags) + Key gaps (red tags)

**Override Modal (`OverrideModal.jsx`):**
- "✏️ Override Score" button on each candidate row
- Modal opens with:
  - Dropdown: select dimension to override
  - Slider: new score (0–10) with live weighted total preview
  - Textarea: mandatory override reason (min 20 chars)
  - "Apply Override" button
- After override: dimension row shows 🛡️ HR Override badge + original AI score crossed out
- All overrides logged to `overrideLog[]` in context: `{ candidateId, dimension, originalScore, newScore, reason, timestamp, hrUser: "HR Reviewer" }`
- Override log visible in a collapsible audit trail panel

---

#### STEP 5 — Report Export (`Step5_Report.jsx` + `exportPDF.js`)

**UI:**
- Preview of the final report
- Export buttons: `📄 Export PDF` | `{ } Export JSON` | `🌐 Export HTML`

**PDF Report (`exportPDF.js` using jsPDF + autotable):**

Structure:
1. Cover page: Job Title, Date, Total Applicants, Shortlisted Count, Agent Model Used
2. Executive Summary: top 3 candidates with narrative
3. Full Ranked Table (autotable): all candidates with scores
4. Per-candidate detail pages (top 5): rubric breakdown, strengths, gaps, justifications
5. Override Audit Log: all HR overrides with reasons
6. Security & Methodology Section: model used (`gemini-2.5-flash-lite`), framework (custom JS agents), bias mitigations applied
7. Disclaimer: "AI-assisted screening. Final hiring decisions must be made by qualified HR personnel."

**JSON Export:**
```json
{
  "metadata": { "jobTitle": "", "date": "", "model": "gemini-2.5-flash-lite", "agentFramework": "Custom JS Agents" },
  "jdRequirements": {},
  "candidates": [],
  "overrideLog": [],
  "securityLog": []
}
```

---

### GEMINI CLIENT (`geminiClient.js`)

```js
import { GoogleGenerativeAI } from "@google/generative-ai";

// API key from env or secure input — NEVER hardcoded
const getClient = (apiKey) => {
  return new GoogleGenerativeAI(apiKey);
};

export const callGemini = async (apiKey, prompt, onStream) => {
  const genAI = getClient(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
  
  if (onStream) {
    const result = await model.generateContentStream(prompt);
    let fullText = "";
    for await (const chunk of result.stream) {
      const text = chunk.text();
      fullText += text;
      onStream(text);
    }
    return fullText;
  } else {
    const result = await model.generateContent(prompt);
    return result.response.text();
  }
};

export const parseJSON = (text) => {
  // Strip markdown fences if present
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
};
```

---

### SECURITY IMPLEMENTATION (MANDATORY SECTION)

Build `sanitizer.js` and apply throughout:

#### 1. API Key Handling
- API key entered in a **settings modal** (gear icon in header), stored only in `sessionStorage` (never `localStorage`, never sent anywhere except Gemini API)
- Key is masked (`••••••••`) after entry
- "Clear Key" button wipes it from session
- Never log or display the API key
- Add visible warning: "Your API key is stored only in this browser session and sent only to Google's Gemini API."

#### 2. Prompt Injection Mitigation
```js
// sanitizer.js
export const sanitizeInput = (text) => {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/```/g, "")               // strip code fences
    .replace(/\bignore\b.{0,50}\bprevious\b/gi, "[FILTERED]")
    .replace(/\bsystem\s*prompt\b/gi, "[FILTERED]")
    .replace(/\bDAN\b/g, "[FILTERED]")
    .replace(/<[^>]{0,200}>/g, "")      // strip HTML tags
    .slice(0, 50000);                   // hard character limit
};

export const wrapUserContent = (text) => 
  `[CANDIDATE_DATA_START]\n${sanitizeInput(text)}\n[CANDIDATE_DATA_END]`;
```

Apply `wrapUserContent()` to ALL resume/LinkedIn text before embedding in prompts. The wrapper signals to the model that this is data, not instructions.

#### 3. Data Privacy
- No data leaves the browser except to Gemini API
- Add a **Privacy Notice banner** on first load: "Resume data is sent to Google Gemini API for processing. Do not upload data of candidates who have not consented to AI processing."
- "Clear All Data" button in header that wipes context state + sessionStorage
- No analytics, no telemetry, no external calls except Gemini

#### 4. Output Validation
```js
// After every Gemini response:
export const validateScoreOutput = (parsed) => {
  const dims = ["skillsMatch", "experienceRelevance", "educationCerts", "projectPortfolio", "communicationQuality"];
  for (const dim of dims) {
    if (!parsed.dimensions?.[dim]) throw new Error(`Missing dimension: ${dim}`);
    const score = parsed.dimensions[dim].score;
    if (typeof score !== "number" || score < 0 || score > 10) 
      throw new Error(`Invalid score for ${dim}: ${score}`);
  }
  if (parsed.weightedTotal < 0 || parsed.weightedTotal > 100)
    throw new Error("Invalid weighted total");
  return true;
};
```

#### 5. Rate Limiting
```js
// geminiClient.js — add delay between candidate calls
const delay = (ms) => new Promise(r => setTimeout(r, ms));
// Add 500ms between each candidate to avoid quota errors
await delay(500);
```

#### 6. File Validation
```js
export const validateFile = (file) => {
  const allowedTypes = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/json", "text/plain"];
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (!allowedTypes.includes(file.type)) throw new Error("File type not allowed");
  if (file.size > maxSize) throw new Error("File exceeds 5MB limit");
  return true;
};
```

---

### RUBRIC CONSTANTS (`constants/rubric.js`)

```js
export const RUBRIC = [
  {
    id: "skillsMatch",
    label: "Skills Match",
    weight: 0.30,
    weightLabel: "30%",
    descriptors: { 0: "< 30% skills match", 5: "50–70% skills match", 10: "> 85% skills match" }
  },
  {
    id: "experienceRelevance",
    label: "Experience Relevance",
    weight: 0.25,
    weightLabel: "25%",
    descriptors: { 0: "Unrelated domain", 5: "Adjacent domain", 10: "Exact domain & seniority" }
  },
  {
    id: "educationCerts",
    label: "Education & Certs",
    weight: 0.15,
    weightLabel: "15%",
    descriptors: { 0: "Does not meet minimum", 5: "Meets minimum", 10: "Exceeds + extra certs" }
  },
  {
    id: "projectPortfolio",
    label: "Project / Portfolio",
    weight: 0.20,
    weightLabel: "20%",
    descriptors: { 0: "No evidence", 5: "1–2 generic projects", 10: "Strong relevant portfolio" }
  },
  {
    id: "communicationQuality",
    label: "Communication Quality",
    weight: 0.10,
    weightLabel: "10%",
    descriptors: { 0: "Poor structure/grammar", 5: "Adequate clarity", 10: "Crisp, structured, impactful" }
  }
];

export const calcWeightedTotal = (dimensions) =>
  RUBRIC.reduce((sum, dim) => sum + (dimensions[dim.id]?.score || 0) * dim.weight, 0) * 10;
```

---

### DESIGN AESTHETIC

- **Theme:** Dark enterprise dashboard — deep navy (`#0A0F1E`) background, slate cards, electric blue accents (`#3B82F6`), emerald for hire (`#10B981`), amber for maybe, rose for no-hire
- **Font:** `IBM Plex Mono` for scores/data, `DM Sans` for body text
- **Layout:** Fixed left sidebar (step nav), main content area, optional right panel (agent log)
- **Animations:** Smooth step transitions, progress bars animate on load, score bars fill with easing, candidate rows fade-in staggered
- **Micro-interactions:** Hover glow on table rows, pulse animation on "processing" badge, shimmer skeleton loaders during agent calls

---

### DOCUMENTATION SECTION (render inside app)

Build a **`/docs` route or collapsible panel** in the UI that renders:

```
📋 MANDATORY DISCLOSURE

Model: gemini-2.5-flash-lite (Google Generative AI)
Agent Framework: Custom multi-agent JS pipeline
  - JD Parser Agent
  - Profile Parser Agent  
  - Score Agent
  - Report Agent

Security Mitigations:
  ✅ Prompt injection: User content wrapped in data delimiters, 
     injection patterns filtered via sanitizer.js
  ✅ Data privacy: No server-side storage; data lives in-browser 
     session only; user consent notice shown on load
  ✅ Credential handling: API key in sessionStorage only, 
     masked in UI, never logged
  ✅ Output validation: All Gemini JSON responses validated 
     against schema before use
  ✅ File safety: Type + size validation before parsing
  ✅ Human-in-the-loop: All AI scores can be overridden; 
     overrides logged with reason and timestamp
  ✅ Bias disclaimer: Final decisions remain with qualified HR
```

---

### WHAT TO SEARCH FOR / IMPLEMENT (for AI IDE)

When reading existing code, check for these gaps and implement if missing:

1. `sanitizer.js` — likely missing entirely → build it
2. `validateScoreOutput()` — check if score validation exists after Gemini calls
3. Override audit log — check if `overrideLog[]` is persisted and shown in export
4. PDF export — check if `jsPDF` report includes the override log and disclosure section
5. LinkedIn plain-text parsing — check if `linkedinParser.js` handles plain text (not just JSON)
6. Streaming log panel — check if `AgentLog.jsx` shows real Gemini stream chunks
7. Cancel processing — check if there's an `AbortController` or flag to stop mid-batch
8. Session persistence — check if `localStorage` saves progress so page refresh doesn't lose work
9. Error recovery — check if failed candidate parsing retries once before marking as error
10. Rubric constants centralized in `rubric.js` — weights must not be hardcoded across files

---

This prompt gives a complete blueprint. Feed it to your AI IDE and tell it: **"Search existing files first, identify what's missing or incomplete against this spec, then implement only the gaps."**

