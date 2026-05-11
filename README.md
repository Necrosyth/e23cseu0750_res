# Resume Match Analyzer

A web application for analyzing resumes against job requirements using the Gemini API, with MongoDB persistence for storing analyses.

## Features

- Resume analysis with Gemini AI
- User authentication (signup/login) using JWT
- Resume history with MongoDB persistence
- View, edit, and delete saved resume analyses
- Real-time saving of changes

## Tech Stack

- **Frontend**: React, TypeScript, Vite, TailwindCSS, shadcn/ui
- **Backend**: Node.js, Express, TypeScript
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with HTTP-only cookies

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- MongoDB (local instance or MongoDB Atlas)

### Environment Variables

Create a `.env` file in the root directory with:

```
MONGO_URI=mongodb://localhost:27017/resume_match_analyzer
JWT_SECRET=changeThisToSecureSecretInProduction
```

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

### Development

To run both the frontend and backend concurrently:

```bash
npm run dev
```

To run frontend or backend separately:

```bash
npm run dev:frontend
npm run dev:backend
```

## API Endpoints

### Authentication

- `POST /api/auth/signup` - Create a new user
- `POST /api/auth/login` - Login a user
- `POST /api/auth/logout` - Logout a user
- `GET /api/auth/me` - Get the current user

### Resumes

- `POST /api/resumes` - Create a new resume
- `GET /api/resumes` - Get all resumes for the current user
- `GET /api/resumes/:id` - Get a specific resume
- `PATCH /api/resumes/:id` - Update a resume
- `DELETE /api/resumes/:id` - Delete a resume

## Project Structure

```
Resume-Match-Analyzer/
├── src/
│   ├── components/       # UI components
│   │   ├── auth/         # Authentication components
│   │   ├── history/      # Resume history components
│   │   └── resume/       # Resume viewer components
│   ├── contexts/         # React context providers
│   ├── hooks/            # Custom React hooks
│   ├── pages/            # Page components
│   ├── server/           # Express backend
│   │   ├── middleware/   # Express middleware
│   │   ├── models/       # Mongoose models
│   │   └── routes/       # API routes
│   ├── services/         # Service functions
│   └── types/            # TypeScript type definitions
├── public/               # Static assets
├── .env                  # Environment variables
├── vite.config.ts        # Vite configuration
└── package.json          # Project dependencies
```

## License

MIT

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Gemini API Integration

This project now includes integration with Google's Gemini API for advanced resume analysis. To use this feature:

1. Get a Gemini API key from [Google AI Studio](https://ai.google.dev/)
2. Add your API key to the `.env` file:
   ```
   VITE_GEMINI_API_KEY=your_api_key_here
   ```
3. If no API key is provided, the application will automatically fall back to the mock service.

The Gemini integration uses improved prompt engineering with:
- Clear system instructions
- Structured format for inputs and outputs
- Context-aware prompting with pre-extracted skills
- Robust error handling and fallback mechanisms

## OCR Functionality

The resume analyzer now features advanced OCR (Optical Character Recognition) capabilities to accurately extract text from various file formats:

### Features

- **Image Processing**: Extract text from PNG, JPG, and other image formats using Tesseract.js
- **PDF Processing**: Handle both regular and scanned PDFs using PDF.js with OCR fallback
- **Progress Tracking**: Real-time feedback on OCR processing status
- **Multi-format Support**: Process resume files regardless of format
- **Job Type Customization**: Extract and analyze information tailored to different industries (tech, marketing, healthcare, finance)

### Dependencies

The OCR functionality uses the following libraries:
- `tesseract.js` - For image and scanned document text extraction
- `pdfjs-dist` - For PDF processing and rendering

### Usage

1. Simply upload any supported resume file (PDF, DOC, DOCX, JPG, PNG)
2. Select the relevant job type
3. The system will automatically detect the file type and apply the appropriate extraction method
4. For scanned documents, OCR will be applied with progress updates displayed
5. Extracted information is organized based on the selected job type

## 🖨️ Reliable PDF Text Extraction

The system now includes a powerful hybrid PDF text extraction engine that works reliably with both text-based and scanned PDFs:

### Features

- **Native PDF Text Extraction**: Fast extraction from text-based PDFs using PDF.js
- **Automatic OCR Fallback**: Seamless fallback to OCR for scanned or image-based PDFs
- **Page-by-Page Analysis**: Intelligently processes each page to determine extraction method
- **Caching**: Results are cached in IndexedDB for improved performance
- **Progress Reporting**: Real-time feedback on extraction progress
- **Quality Indicators**: Identifies pages with potential OCR issues

### Usage

```ts
import { usePdfText } from '@/hooks/usePdfText';

// In your component
const { status, data } = usePdfText(pdfFile);

// Access extracted text with confidence
if (status === 'done' && data) {
  console.log('Extracted text:', data.text);
  
  // Check for pages that may have OCR quality issues
  if (data.pageErrors.length > 0) {
    console.log('Pages with potential OCR issues:', data.pageErrors);
  }
}
```

## 📊 ATS Scoring Engine

The new ATS (Applicant Tracking System) scoring feature provides comprehensive resume evaluation:

### Features

- **Detailed Scoring**: Overall ATS compatibility score based on multiple factors
- **Skills Matching**: Identifies matched and missing skills with smart fuzzy matching
- **Format Analysis**: Evaluates resume formatting against ATS best practices
- **Keyword Optimization**: Analyzes keyword density and relevance
- **Improvement Suggestions**: Actionable feedback to improve ATS compatibility
- **Visual Dashboard**: Intuitive visualization of scores and metrics

### Usage

```ts
import { useResumeScore } from '@/hooks/useResumeScore';

// In your component
const { status, data } = useResumeScore({
  resumeText: "Your resume text here...",
  jobTitle: "Software Engineer",
  requirements: ["JavaScript", "React", "Node.js"],
  jobType: "tech"
});

// Access score data
if (status === 'done' && data) {
  console.log('Overall ATS score:', data.score);
  console.log('Matched skills:', data.matchedSkills);
  console.log('Missing skills:', data.missingSkills);
  console.log('Improvement areas:', data.improvementAreas);
}
```

The ResumeScoreCard component provides a ready-to-use UI for displaying ATS scores:

```tsx
import ResumeScoreCard from '@/components/ResumeScoreCard';

// In your component
return (
  <ResumeScoreCard 
    score={scoreData} 
    onExport={() => handleExport()} 
  />
);
```

## 💻 Developer Notes

### Dependencies

To use these new features, add the following dependencies:

```bash
npm install tesseract.js@^5 pdfjs-dist@^4 idb-keyval
```

### Testing

- The PDF extraction and ATS scoring engines include unit tests
- Test mock data is available in `__tests__` directories
- Test various PDF types including scanned documents
- Ensure race conditions are handled properly

## New Feature: Advanced Job Requirement Input

The application now offers three different ways to input job requirements:

### 1. Manual Input
- Directly type in job requirements as before

### 2. Document Upload
- Upload a PDF, DOCX, or TXT file containing a job description
- Gemini AI will analyze the document and extract key requirements

### 3. Website Scraping
- Provide a URL to a job listing (e.g., from naukri.com, LinkedIn, etc.)
- Puppeteer will scrape the page content
- Gemini AI will extract requirements from the scraped content

### Running with Puppeteer Support

To run the application with full Puppeteer support:

```bash
npm run dev:all
```

This will start the main application and the Puppeteer MCP server in parallel.

For more details on the Puppeteer integration, see [PUPPETEER_GUIDE.md](./PUPPETEER_GUIDE.md).
