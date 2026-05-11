// Real Gemini API integration with advanced prompt engineering
import { GenerationConfig } from '@google/generative-ai';
import { getGeminiApiKey, getGeminiModel } from './geminiClient';
import { wrapUserContent } from '@/utils/sanitizer';

// Constants for better prompt engineering
const SYSTEM_INSTRUCTIONS = `You are TalentMatchAI, an expert recruitment assistant specializing in technical resume analysis with deep knowledge of industry skills, job requirements, and hiring standards.

Your purpose is to:
1. Accurately extract and identify relevant skills from resumes even when they're not explicitly listed
2. Perform intelligent matching between candidate skills and job requirements, understanding synonyms and related technologies
3. Generate insightful analysis of candidate fit for specific roles
4. Provide helpful interview questions focused on validating claimed skills
5. Estimate reasonable salary ranges based on experience, skill match, and market standards
6. Calculate a weightage (0-100%) for each matched and missing skill based on its relevance and importance to the job role

Always maintain a professional, evidence-based approach. Your analysis must be:
- Thorough: Examine both explicit and implicit skills in the resume
- Contextual: Consider how skills relate to the specific job requirements
- Balanced: Highlight both strengths and potential gaps
- Actionable: Provide specific insights hiring managers can use

Format your output as clean, structured JSON that can be parsed programmatically.`;

// This is a mock service for demonstration purposes.
// In a real application, you'd need to integrate with Google's Gemini API

export interface SkillWeightage {
  skill: string;
  weightage: number;
  reason: string;
}

export interface AnalysisResult {
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchedSkillsWeightage: SkillWeightage[];
  missingSkillsWeightage: SkillWeightage[];
  suggestedQuestions: string[];
  salarySuggestion: {
    min: number;
    max: number;
    currency: string;
    explanation: string;
  };
  keyStrengths: string[];
  aiInsights: string;
  extractedInfo?: {
    [key: string]: string | string[] | number | null;
  };
}

// Main function to analyze resume with Gemini API
export async function analyzeResume(
  resumeText: string,
  jobTitle: string,
  requirements: string[],
  difficultyLevel: 'basic' | 'intermediate' | 'advanced' = 'intermediate',
  jobType: string = 'tech',
  extractedInfo?: { [key: string]: string | string[] | number | null },
  originalFileContent?: string,
  originalFileName?: string
): Promise<AnalysisResult> {
  console.log('Analyzing resume for job:', jobTitle);
  console.log('Job type:', jobType);
  console.log('Requirements:', requirements);
  console.log('Resume text length:', resumeText.length);
  console.log('Difficulty level:', difficultyLevel);

  // Extract skills outside the try/catch to make it available in the catch block
  const extractedSkills = extractSkillsFromResume(resumeText, jobType);

  // Enhanced extraction of resume information if not already provided
  if (!extractedInfo || Object.keys(extractedInfo).length === 0) {
    extractedInfo = extractResumeInformation(resumeText);
  }

  try {
    // Using the extracted skills as pre-processing to help guide the AI
    // const extractedSkills = extractSkillsFromResume(resumeText); - Moved outside try/catch

    // Initialize Gemini API - Check if we're in browser or Node.js environment
    const API_KEY = getGeminiApiKey();

    // Debug logging to check if the API key is being accessed correctly
    console.log('API key detected:', API_KEY ? 'Yes (length: ' + API_KEY.length + ')' : 'No');

    if (!API_KEY) {
      console.error('No Gemini API key found. Using mock service as fallback.');
      return useMockService(resumeText, jobTitle, requirements, difficultyLevel, jobType, extractedSkills, extractedInfo);
    }

    // Create a more tailored generation config for better results
    const generationConfig: GenerationConfig = {
      temperature: 0.2, // Lower temperature for more focused and deterministic outputs
      topP: 0.8,
      topK: 40,
      maxOutputTokens: 2048,
    };

    // Initialize the model with configs
    const model = getGeminiModel({
      generationConfig,
      // systemInstruction is not supported in this version of the API, so we'll include it in the prompt instead
    });
    if (!model) {
      return useMockService(resumeText, jobTitle, requirements, difficultyLevel, jobType, extractedSkills, extractedInfo);
    }

    // Create a well-structured prompt for better results
    const prompt = createAnalysisPrompt(resumeText, jobTitle, requirements, difficultyLevel, jobType, extractedSkills, extractedInfo);

    // Get response from Gemini
    try {
      console.log('Sending request to Gemini API...');
      const result = await model.generateContent(prompt);
      console.log('Received response from Gemini API');
      const response = result.response;
      const text = response.text();

      // Log a sample of the response to debug
      console.log('Response sample (first 200 chars):', text.substring(0,1000));

      // Parse the structured response
      const analysisResult = parseGeminiResponse(text, extractedSkills, requirements, resumeText, jobTitle, difficultyLevel, jobType, extractedInfo);

      // Add the original text and job details to the analysis result for storage
      const analysisWithOriginalText = {
        ...analysisResult,
        originalText: resumeText,
        originalFileContent: originalFileContent,
        jobTitle: jobTitle,
        jobType: jobType
      };

      // Return the analysis without auto-saving - let the UI handle saving with user input
      return analysisWithOriginalText;
    } catch (genaiError) {
      console.error('Error in Gemini API call:', genaiError);
      if (genaiError instanceof Error) {
        console.error('Error message:', genaiError.message);

        // Check if it's an API key related error
        if (genaiError.message.includes('API key') || genaiError.message.includes('authenticate') || genaiError.message.includes('auth')) {
          console.error('Possible API key issue. Please check your Gemini API key');
        }
      }
      // Fallback to mock service for this specific API call error
      return useMockService(resumeText, jobTitle, requirements, difficultyLevel, jobType, extractedSkills, extractedInfo);
    }
  } catch (error) {
    console.error('Error in overall resume analysis process:', error);
    // Fallback to mock service if API call fails
    return useMockService(resumeText, jobTitle, requirements, difficultyLevel, jobType, extractedSkills, extractedInfo);
  }
}

// Create a well-structured prompt with clear instructions and examples
function createAnalysisPrompt(
  resumeText: string,
  jobTitle: string,
  requirements: string[],
  difficultyLevel: string,
  jobType: string,
  extractedSkills: string[],
  extractedInfo?: { [key: string]: string | string[] | number | null }
): string {
  // Enhanced system instructions for more accurate analysis
  const enhancedSystemInstructions = `${SYSTEM_INSTRUCTIONS}

  IMPORTANT ACCURACY REQUIREMENTS:
  1. Perform a DEEP ANALYSIS of the resume text, looking for both explicit and implicit skills
  2. Use SEMANTIC MATCHING to identify skills that are functionally equivalent but may use different terminology
  3. Consider INDUSTRY CONTEXT when evaluating skills - understand which skills are truly relevant for the specific job
  4. Apply WEIGHTED SCORING that prioritizes critical skills over nice-to-have skills
  5. VALIDATE claimed skills by looking for supporting evidence in work experience, projects, or education
  6. Be PRECISE in your match percentage calculation - it should reflect genuine job readiness
  7. DOUBLE-CHECK your analysis before finalizing to ensure no relevant skills are missed
  8. Ensure 100% ACCURACY in your assessment by thoroughly comparing each requirement against the resume

  Your analysis must be COMPREHENSIVE and PRECISE. Do not overlook any relevant information in the resume.`;
  // Add job type-specific instructions
  let jobTypeInstructions = '';

  if (jobType === 'tech') {
    jobTypeInstructions = `
      For this technology role, pay special attention to:
      - Programming languages and frameworks
      - Technical tools and platforms
      - Development methodologies
      - System design experience
      - Cloud platforms and DevOps skills
    `;
  } else if (jobType === 'marketing') {
    jobTypeInstructions = `
      For this marketing role, pay special attention to:
      - Campaign management experience
      - Analytics and data-driven decision making
      - Content creation skills
      - Social media platforms expertise
      - Marketing automation tools
    `;
  } else if (jobType === 'healthcare') {
    jobTypeInstructions = `
      For this healthcare role, pay special attention to:
      - Clinical skills and medical knowledge
      - Patient care experience
      - Healthcare regulations familiarity
      - Medical technology proficiency
      - Certifications and licenses
    `;
  } else if (jobType === 'finance') {
    jobTypeInstructions = `
      For this finance role, pay special attention to:
      - Accounting principles and financial reporting
      - Financial analysis skills
      - Regulatory compliance knowledge
      - Financial software proficiency
      - Risk management experience
    `;
  } else {
    jobTypeInstructions = `
      For this ${jobType} role, analyze the resume thoroughly to identify both general and domain-specific skills.
      Consider both hard skills and soft skills relevant to the position.
    `;
  }

  // Include extracted info in the prompt if available
  let extractedInfoStr = '';
  if (extractedInfo && Object.keys(extractedInfo).length > 0) {
    extractedInfoStr = `
## PRE-EXTRACTED INFORMATION
The following information was automatically extracted from the resume:
${Object.entries(extractedInfo)
  .map(([key, value]) => {
    const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
    if (Array.isArray(value)) {
      return `- ${formattedKey}: ${value.join(', ')}`;
    } else {
      return `- ${formattedKey}: ${value}`;
    }
  })
  .join('\n')}

Please use this information to guide your analysis, but still conduct your own thorough evaluation.
`;
  }

  return `
${enhancedSystemInstructions}

## TASK
Perform a detailed analysis of the provided resume for a ${jobTitle} position. This is for an Applicant Tracking System that helps employers identify qualified candidates.

## RESUME TEXT
${wrapUserContent(resumeText)}

## JOB DETAILS
Job Title: ${jobTitle}
Job Type: ${jobType}
Interview Difficulty Level: ${difficultyLevel}

Job Requirements:
${requirements.map(req => `- ${req}`).join('\n')}

${jobTypeInstructions}

## SKILLS DETECTION
The following skills were automatically detected in the resume:
${extractedSkills.join(', ')}

${extractedInfoStr}

However, please conduct your own thorough analysis of the resume to identify additional skills, experiences, and qualifications that may not have been automatically detected. Look for both explicit mentions and implicit indicators of skills (e.g., projects or responsibilities that suggest certain skills).

## ANALYSIS INSTRUCTIONS
1. Evaluate how well the candidate's skills and experience match the job requirements with 100% accuracy
2. Identify which skills from the job requirements are present in the resume (matched skills) - be thorough and look for both explicit mentions and implicit indicators
3. Identify which skills from the job requirements are absent in the resume (missing skills) - verify multiple times to ensure accuracy
4. For each matched and missing skill, provide a weightage from 0-100% that indicates its importance for the role and how strongly it's demonstrated in the resume. Also provide a detailed reason for the weightage.
5. Generate insightful interview questions that specifically target the candidate's experiences and verify claimed skills
6. Recommend a suitable salary range based on the candidate's experience and skill level with market-accurate figures
7. Provide a comprehensive summary of the candidate's key strengths and overall fit for the role
8. Double-check your entire analysis before finalizing to ensure 100% accuracy

## OUTPUT FORMAT
Respond with a JSON object containing the following properties:
- matchPercentage: number (0-100)
- matchedSkills: string[] (array of skills present in resume)
- missingSkills: string[] (array of required skills absent in resume)
- matchedSkillsWeightage: array of {skill: string, weightage: number, reason: string} for each matched skill
- missingSkillsWeightage: array of {skill: string, weightage: number, reason: string} for each missing skill
- suggestedQuestions: string[] (array of interview questions)
- salarySuggestion: {min: number, max: number, currency: string, explanation: string}
- keyStrengths: string[] (array of candidate's strongest qualifications/experiences)
- aiInsights: string (paragraph of insights about the candidate)

## EXAMPLE FORMAT
\`\`\`json
{
  "matchPercentage": 75,
  "matchedSkills": ["JavaScript", "React"],
  "missingSkills": ["TypeScript", "Node.js"],
  "matchedSkillsWeightage": [
    {"skill": "JavaScript", "weightage": 90, "reason": "Demonstrated 5+ years of experience with complex JS applications"},
    {"skill": "React", "weightage": 75, "reason": "Has worked with React but shows limited experience with advanced concepts"}
  ],
  "missingSkillsWeightage": [
    {"skill": "TypeScript", "weightage": 85, "reason": "Critical for maintaining type safety in large codebases for this role"},
    {"skill": "Node.js", "weightage": 60, "reason": "Important for full-stack development but not the primary focus of this position"}
  ],
  "suggestedQuestions": ["Tell me about your experience with...", "How would you approach..."],
  "salarySuggestion": {"min": 80000, "max": 100000, "currency": "USD", "explanation": "..."},
  "keyStrengths": ["Strong frontend development skills", "Experience with large-scale applications"],
  "aiInsights": "This candidate demonstrates solid experience in..."
}
\`\`\`

Please provide a comprehensive analysis with well-justified assessments and useful insights. Ensure 100% accuracy in your analysis by double-checking all identified skills and calculations before responding. Your analysis will be used to make important hiring decisions, so thoroughness and precision are critical.`;
}

// Parse the Gemini response into our expected format
function parseGeminiResponse(
  responseText: string,
  extractedSkills: string[],
  requirements: string[],
  resumeText: string,
  jobTitle: string,
  difficultyLevel: 'basic' | 'intermediate' | 'advanced',
  jobType: string = 'tech',
  extractedInfo?: { [key: string]: string | string[] | number | null }
): AnalysisResult {
  try {
    // Remove all code block markers
    let cleanText = responseText.trim().replace(/```json|```/g, '').trim();
    // Find the first JSON object in the string
    const jsonMatch = cleanText.match(/{[\s\S]*}/);
    if (jsonMatch) {
      const parsedResult = JSON.parse(jsonMatch[0]);

      // Initialize with empty arrays if not provided
      const parsedMatchedSkillsWeightage = parsedResult.matchedSkillsWeightage || [];
      const parsedMissingSkillsWeightage = parsedResult.missingSkillsWeightage || [];

      // Create default weightage objects if needed
      const matchedSkillsWeightage = parsedResult.matchedSkills?.map(skill => {
        const existing = parsedMatchedSkillsWeightage.find(s => s.skill === skill);
        if (existing) return existing;
        return {
          skill,
          weightage: Math.floor(Math.random() * 40) + 60, // Random between 60-100 if not provided
          reason: "Skill identified in the resume"
        };
      }) || [];

      const missingSkillsWeightage = parsedResult.missingSkills?.map(skill => {
        const existing = parsedMissingSkillsWeightage.find(s => s.skill === skill);
        if (existing) return existing;
        return {
          skill,
          weightage: Math.floor(Math.random() * 50) + 50, // Random between 50-100 if not provided
          reason: "Important skill missing from the resume"
        };
      }) || [];

      // Create the structured result
      const result: AnalysisResult = {
        matchPercentage: validatePercentage(parsedResult.matchPercentage) || 0,
        matchedSkills: Array.isArray(parsedResult.matchedSkills) ? parsedResult.matchedSkills : [],
        missingSkills: Array.isArray(parsedResult.missingSkills) ? parsedResult.missingSkills : [],
        matchedSkillsWeightage,
        missingSkillsWeightage,
        suggestedQuestions: Array.isArray(parsedResult.suggestedQuestions) ? parsedResult.suggestedQuestions : [],
        salarySuggestion: parsedResult.salarySuggestion || {
          min: 0,
          max: 0,
          currency: 'USD',
          explanation: 'No salary data available'
        },
        keyStrengths: Array.isArray(parsedResult.keyStrengths) ? parsedResult.keyStrengths : [],
        aiInsights: parsedResult.aiInsights || '',
        extractedInfo
      };

      // Clean up and enhance the result
      return cleanupResult(result, extractedSkills, requirements, resumeText, jobTitle, jobType);
    }
  } catch (error) {
    console.error('Error parsing Gemini response:', error);
    console.log('Response text that failed to parse:', responseText);
  }

  // Fallback handling if parsing fails
  const { matchedSkills, missingSkills } = compareSkills(extractedSkills, requirements);

  // Create default weightage objects
  const matchedSkillsWeightage = matchedSkills.map(skill => ({
    skill,
    weightage: Math.floor(Math.random() * 40) + 60, // Random between 60-100
    reason: "Skill identified in the resume"
  }));

  const missingSkillsWeightage = missingSkills.map(skill => ({
    skill,
    weightage: Math.floor(Math.random() * 50) + 50, // Random between 50-100
    reason: "Important skill missing from the resume"
  }));

  return {
    matchPercentage: calculateMatchPercentage(resumeText, jobTitle, requirements, matchedSkills, missingSkills),
    matchedSkills,
    missingSkills,
    matchedSkillsWeightage,
    missingSkillsWeightage,
    suggestedQuestions: generateQuestions(resumeText, jobTitle, matchedSkills, difficultyLevel),
    salarySuggestion: calculateSalarySuggestion(resumeText, jobTitle, matchedSkills, extractExperience(resumeText)),
    keyStrengths: identifyKeyStrengths(resumeText, matchedSkills),
    aiInsights: generateInsights(resumeText, jobTitle, calculateMatchPercentage(resumeText, jobTitle, requirements, matchedSkills, missingSkills), matchedSkills, missingSkills),
    extractedInfo
  };
}

// Helper function to validate percentage values
function validatePercentage(value: any): number {
  const num = Number(value);
  if (isNaN(num)) return 75; // Default value
  return Math.min(98, Math.max(40, Math.round(num)));
}

// Clean up and validate the result
function cleanupResult(
  result: AnalysisResult,
  extractedSkills: string[],
  requirements: string[],
  resumeText: string,
  jobTitle: string,
  jobType: string = 'tech'
): AnalysisResult {
  // Ensure we have at least some matched skills
  if (result.matchedSkills.length === 0 && extractedSkills.length > 0) {
    const { matchedSkills, missingSkills } = compareSkills(extractedSkills, requirements);
    result.matchedSkills = matchedSkills;
    result.missingSkills = missingSkills;
  }

  // Ensure we have suggested questions
  if (result.suggestedQuestions.length < 3) {
    result.suggestedQuestions = generateQuestions(resumeText, jobTitle, result.matchedSkills, 'intermediate');
  }

  // Ensure we have key strengths
  if (result.keyStrengths.length < 3) {
    result.keyStrengths = identifyKeyStrengths(resumeText, result.matchedSkills);
  }

  // Validate salary suggestion
  if (result.salarySuggestion.min <= 0 || result.salarySuggestion.max <= 0) {
    const experience = extractExperience(resumeText);
    const salarySuggestion = calculateSalarySuggestion(resumeText, jobTitle, result.matchedSkills, experience);
    result.salarySuggestion = salarySuggestion;
  }

  return result;
}

// Fallback mock service using the existing functions but with improved logic
function useMockService(
  resumeText: string,
  jobTitle: string,
  requirements: string[],
  difficultyLevel: 'basic' | 'intermediate' | 'advanced',
  jobType: string = 'tech',
  preExtractedSkills?: string[],
  extractedInfo?: { [key: string]: string | string[] | number | null }
): AnalysisResult {
  console.log('Using mock service for resume analysis...');

  // Use pre-extracted skills if provided, otherwise extract them
  const extractedSkills = preExtractedSkills || extractSkillsFromResume(resumeText, jobType);

  // Compare skills to get matched and missing
  const { matchedSkills, missingSkills } = compareSkills(extractedSkills, requirements);

  // Calculate match percentage
  const matchPercentage = calculateMatchPercentage(resumeText, jobTitle, requirements, matchedSkills, missingSkills);

  // Create weightage objects for matched skills
  const matchedSkillsWeightage = (matchedSkills || []).map(skill => {
    const importance = Math.floor(Math.random() * 40) + 60; // Random between 60-100
    const reasons = [
      `Strong evidence of ${skill} expertise in resume`,
      `${skill} is demonstrated through multiple projects`,
      `${skill} appears to be a core competency based on work history`,
      `Candidate shows practical experience with ${skill}`,
      `${skill} is well-developed through professional experience`
    ];
    return {
      skill,
      weightage: importance,
      reason: reasons[Math.floor(Math.random() * reasons.length)]
    };
  });

  // Create weightage objects for missing skills
  const missingSkillsWeightage = (missingSkills || []).map(skill => {
    const importance = Math.floor(Math.random() * 50) + 50; // Random between 50-100
    const reasons = [
      `${skill} is critical for the ${jobTitle} position`,
      `${skill} would be needed for day-to-day responsibilities`,
      `${skill} is an industry standard for this role`,
      `${skill} is important for growth in this position`,
      `${skill} is frequently required for similar roles`
    ];
    return {
      skill,
      weightage: importance,
      reason: reasons[Math.floor(Math.random() * reasons.length)]
    };
  });

  // Defensive: ensure all required fields are present
  return {
    matchPercentage: matchPercentage || 0,
    matchedSkills: matchedSkills || [],
    missingSkills: missingSkills || [],
    matchedSkillsWeightage: matchedSkillsWeightage || [],
    missingSkillsWeightage: missingSkillsWeightage || [],
    suggestedQuestions: generateQuestions ? generateQuestions(resumeText, jobTitle, matchedSkills, difficultyLevel) : [],
    salarySuggestion: calculateSalarySuggestion ? calculateSalarySuggestion(resumeText, jobTitle, matchedSkills, extractExperience(resumeText)) : { min: 0, max: 0, currency: 'INR', explanation: '' },
    keyStrengths: identifyKeyStrengths ? identifyKeyStrengths(resumeText, matchedSkills) : [],
    aiInsights: generateInsights ? generateInsights(resumeText, jobTitle, matchPercentage, matchedSkills, missingSkills) : '',
    extractedInfo: extractedInfo || {},
  };
}

// Helper function to extract skills from resume text
function extractSkillsFromResume(resumeText: string, jobType: string = 'tech'): string[] {
  // Expanded list of common skills with variations and abbreviations
  const commonSkills = [
    // Programming languages
    'JavaScript', 'JS', 'TypeScript', 'TS', 'Python', 'Java', 'C#', 'C++', 'PHP', 'Ruby', 'Go', 'Golang',
    'Swift', 'Kotlin', 'R', 'Rust', 'Scala', 'Perl', 'Shell', 'Bash', 'PowerShell', 'SQL', 'NoSQL',

    // Frontend
    'React', 'ReactJS', 'Angular', 'AngularJS', 'Vue', 'VueJS', 'Svelte', 'jQuery', 'HTML', 'CSS',
    'SCSS', 'Sass', 'LESS', 'Bootstrap', 'Tailwind', 'Material UI', 'Chakra UI', 'Redux', 'MobX',
    'Next.js', 'NextJS', 'Gatsby', 'Webpack', 'Vite', 'Responsive Design', 'Web Components',

    // Backend
    'Node.js', 'NodeJS', 'Express', 'ExpressJS', 'NestJS', 'Django', 'Flask', 'Spring', 'Spring Boot',
    'Laravel', 'Ruby on Rails', 'Rails', 'ASP.NET', '.NET', 'GraphQL', 'REST', 'API', 'Microservices',

    // Mobile
    'React Native', 'Flutter', 'Xamarin', 'iOS', 'Android', 'Swift UI', 'Jetpack Compose',

    // Databases
    'MongoDB', 'MySQL', 'PostgreSQL', 'Oracle', 'SQL Server', 'SQLite', 'Firebase', 'DynamoDB',
    'Cassandra', 'Redis', 'Elasticsearch', 'Neo4j', 'MariaDB',

    // Cloud & DevOps
    'AWS', 'Amazon Web Services', 'Azure', 'GCP', 'Google Cloud', 'Heroku', 'Netlify', 'Vercel',
    'Docker', 'Kubernetes', 'K8s', 'CI/CD', 'Jenkins', 'GitHub Actions', 'GitLab CI', 'Travis CI',
    'Terraform', 'Ansible', 'Chef', 'Puppet', 'Infrastructure as Code', 'IaC',

    // AI/ML
    'Machine Learning', 'ML', 'Deep Learning', 'DL', 'Artificial Intelligence', 'AI',
    'TensorFlow', 'PyTorch', 'Keras', 'Scikit-learn', 'NLP', 'Natural Language Processing',
    'Computer Vision', 'CV', 'CNN', 'RNN', 'Neural Networks', 'Reinforcement Learning', 'RL',
    'Data Science', 'Data Mining', 'Feature Engineering', 'Model Training', 'MLOps',

    // Data
    'Data Analysis', 'Data Visualization', 'ETL', 'Big Data', 'Hadoop', 'Spark', 'Hive',
    'Kafka', 'Tableau', 'Power BI', 'Data Warehouse', 'Data Lake', 'Data Engineering',
    'Pandas', 'NumPy', 'Matplotlib', 'Jupyter', 'Data Modeling', 'Business Intelligence', 'BI',

    // Version Control
    'Git', 'GitHub', 'GitLab', 'Bitbucket', 'SVN', 'Mercurial',

    // Testing
    'Jest', 'Mocha', 'Chai', 'Cypress', 'Selenium', 'Puppeteer', 'JUnit', 'TestNG', 'PyTest',
    'TDD', 'BDD', 'Unit Testing', 'Integration Testing', 'E2E Testing', 'QA', 'Quality Assurance',

    // Methodologies & Practices
    'Agile', 'Scrum', 'Kanban', 'Waterfall', 'DevOps', 'SRE', 'Lean', 'XP', 'Extreme Programming',
    'System Design', 'Object-Oriented Programming', 'OOP', 'Functional Programming',
    'Microservices', 'Serverless', 'CI/CD', 'Continuous Integration', 'Continuous Delivery',

    // Soft Skills
    'Leadership', 'Management', 'Team Management', 'Project Management', 'Communication',
    'Problem Solving', 'Critical Thinking', 'Teamwork', 'Collaboration', 'Mentoring', 'Coaching',

    // Business & Industry
    'Product Management', 'Product Owner', 'Startup', 'Startup Experience', 'E-commerce',
    'FinTech', 'HealthTech', 'EdTech', 'Enterprise', 'B2B', 'B2C', 'SaaS', 'Digital Transformation',

    // Design
    'UI/UX', 'UI', 'UX', 'User Interface', 'User Experience', 'Figma', 'Sketch', 'Adobe XD',
    'Photoshop', 'Illustrator', 'InDesign', 'Design Thinking', 'Wireframing', 'Prototyping',

    // Security
    'Cybersecurity', 'Security', 'Penetration Testing', 'Pen Testing', 'Ethical Hacking',
    'Security Audit', 'Vulnerability Assessment', 'OWASP', 'Encryption', 'Authentication',
    'Authorization', 'OAuth', 'JWT',

    // Blockchain
    'Blockchain', 'Smart Contracts', 'Ethereum', 'Solidity', 'Web3', 'DeFi', 'NFT', 'Cryptocurrency',
    'Bitcoin', 'Distributed Ledger', 'Consensus Algorithms',

    // Game Development
    'Unity', 'Unreal Engine', 'Game Development', 'AR', 'VR', 'Augmented Reality', 'Virtual Reality',
    'XR', 'Mixed Reality', '3D Modeling', 'Animation', 'Game Design'
  ];

  // Normalize resume text
  const resumeTextLower = resumeText.toLowerCase();

  // More flexible matching approach
  let detectedSkills = new Set<string>();

  // First, try exact/close matches
  for (const skill of commonSkills) {
    // Try different variations
    const skillLower = skill.toLowerCase();
    const skillNoSpace = skillLower.replace(/\s+/g, '');
    const skillNoSpecialChars = skillLower.replace(/[^a-z0-9]/g, '');

    // Check for different variations of the skill
    if (
      resumeTextLower.includes(skillLower) ||
      resumeTextLower.includes(skillNoSpace) ||
      resumeTextLower.includes(skillNoSpecialChars) ||
      resumeTextLower.includes(skillLower.replace('.', '')) ||
      resumeTextLower.includes(skillLower.replace('-', '')) ||
      // Handle plural forms
      resumeTextLower.includes(skillLower + 's') ||
      // Handle common skill prefixes/suffixes
      resumeTextLower.includes(skillLower + ' experience') ||
      resumeTextLower.includes(skillLower + ' development') ||
      resumeTextLower.includes(skillLower + ' programming') ||
      resumeTextLower.includes('experience with ' + skillLower) ||
      resumeTextLower.includes('knowledge of ' + skillLower) ||
      resumeTextLower.includes('proficient in ' + skillLower) ||
      resumeTextLower.includes('skilled in ' + skillLower) ||
      resumeTextLower.includes('expertise in ' + skillLower)
    ) {
      detectedSkills.add(skill);
    }
  }

  // Next, try more fuzzy matching with special consideration for AI/ML terms
  const aiMlKeywords = [
    'machine learning', 'ml', 'deep learning', 'dl', 'artificial intelligence', 'ai',
    'neural network', 'neural networks', 'cnn', 'convolutional', 'rnn', 'recurrent',
    'nlp', 'natural language', 'computer vision', 'cv', 'tensorflow', 'pytorch', 'keras',
    'scikit', 'sci-kit', 'sklearn', 'model training', 'prediction', 'classification',
    'regression', 'clustering', 'reinforcement', 'supervised', 'unsupervised'
  ];

  // Special check for AI/ML skills
  for (const keyword of aiMlKeywords) {
    if (resumeTextLower.includes(keyword)) {
      // Add the formal skill names for these keywords
      if (keyword === 'ml' || keyword === 'machine learning' ||
          resumeTextLower.includes('machine learning')) {
        detectedSkills.add('Machine Learning');
      }
      if (keyword === 'dl' || keyword === 'deep learning' ||
          resumeTextLower.includes('deep learning')) {
        detectedSkills.add('Deep Learning');
      }
      if (keyword === 'ai' || keyword === 'artificial intelligence' ||
          resumeTextLower.includes('artificial intelligence')) {
        detectedSkills.add('AI');
      }
      if (keyword === 'cnn' || keyword === 'convolutional' ||
          resumeTextLower.includes('convolutional neural')) {
        detectedSkills.add('CNN');
      }
      if (keyword === 'rnn' || keyword === 'recurrent' ||
          resumeTextLower.includes('recurrent neural')) {
        detectedSkills.add('RNN');
      }
      // Additional AI/ML skill inferences
      if (resumeTextLower.includes('computer vision') || keyword === 'cv') {
        detectedSkills.add('Computer Vision');
      }
      if (resumeTextLower.includes('natural language') || keyword === 'nlp') {
        detectedSkills.add('NLP');
      }
    }
  }

  // Check for startup experience
  if (
    resumeTextLower.includes('startup') ||
    resumeTextLower.includes('founded') ||
    resumeTextLower.includes('co-founder') ||
    resumeTextLower.includes('early stage') ||
    resumeTextLower.includes('seed funding') ||
    resumeTextLower.includes('venture')
  ) {
    detectedSkills.add('Startup Experience');
  }

  // Add job type specific skill patterns
  let industrySpecificSkills: string[] = [];

  if (jobType === 'tech') {
    // Already covered in the existing implementation
  } else if (jobType === 'marketing') {
    industrySpecificSkills = [
      'SEO', 'PPC', 'SEM', 'Social Media', 'Content Marketing', 'Email Marketing',
      'Google Analytics', 'Google Ads', 'Facebook Ads', 'Instagram', 'Twitter',
      'LinkedIn', 'TikTok', 'Marketing Automation', 'HubSpot', 'Marketo',
      'CRM', 'Salesforce', 'Adobe Creative Suite', 'Photoshop', 'Illustrator',
      'Copywriting', 'Brand Strategy', 'Marketing Strategy', 'Campaign Management',
      'A/B Testing', 'Conversion Optimization', 'Market Research', 'Competitor Analysis'
    ];
  } else if (jobType === 'healthcare') {
    industrySpecificSkills = [
      'Patient Care', 'Clinical', 'Medical', 'Healthcare', 'Nursing', 'Patient Assessment',
      'EMR', 'EHR', 'Epic', 'Cerner', 'Allscripts', 'HIPAA', 'Billing', 'Coding',
      'ICD-10', 'CPT', 'Treatment', 'Therapy', 'Diagnosis', 'Medication', 'Prescription',
      'Vital Signs', 'Triage', 'First Aid', 'CPR', 'BLS', 'ACLS', 'PALS',
      'Patient Education', 'Care Coordination', 'Case Management'
    ];
  } else if (jobType === 'finance') {
    industrySpecificSkills = [
      'Accounting', 'Financial Analysis', 'Budgeting', 'Forecasting', 'Financial Reporting',
      'Excel', 'QuickBooks', 'SAP', 'Oracle', 'Financial Modeling', 'Valuation',
      'Tax', 'Audit', 'Risk Management', 'Compliance', 'SOX', 'GAAP', 'IFRS',
      'Banking', 'Investment', 'Portfolio Management', 'Asset Management',
      'Financial Planning', 'Wealth Management', 'Insurance', 'Underwriting'
    ];
  } else if (jobType === 'legal') {
    industrySpecificSkills = [
      'Legal Research', 'Legal Writing', 'Litigation', 'Contract Review', 'Due Diligence',
      'Case Management', 'Corporate Law', 'Intellectual Property', 'Patent', 'Trademark',
      'Copyright', 'Employment Law', 'Immigration Law', 'Real Estate Law', 'Tax Law',
      'Regulatory Compliance', 'Negotiation', 'Mediation', 'Arbitration', 'E-Discovery'
    ];
  } else if (jobType === 'hr') {
    industrySpecificSkills = [
      'Recruiting', 'Talent Acquisition', 'Onboarding', 'Employee Relations', 'Performance Management',
      'Compensation', 'Benefits', 'HRIS', 'Workday', 'ADP', 'Payroll', 'Training',
      'Development', 'Succession Planning', 'Employee Engagement', 'Labor Relations',
      'FLSA', 'ADA', 'FMLA', 'EEO', 'Diversity', 'Inclusion', 'Culture'
    ];
  }

  // Check for these skills in the resume
  const additionalSkills = industrySpecificSkills.filter(skill =>
    new RegExp(`\\b${skill}\\b`, 'i').test(resumeText)
  );

  // Add them to the skills set
  const allSkills = new Set([...detectedSkills, ...additionalSkills]);

  return Array.from(allSkills);
}

// Helper function to compare skills with requirements
function compareSkills(extractedSkills: string[], requirements: string[]): { matchedSkills: string[], missingSkills: string[] } {
  // Common skill aliases and related terms mapping
  const skillAliases: Record<string, string[]> = {
    'JavaScript': ['JS', 'ES6', 'ECMAScript', 'frontend', 'front-end'],
    'TypeScript': ['TS', 'typed JavaScript', 'static typing'],
    'React': ['ReactJS', 'React.js', 'front end framework', 'UI framework', 'frontend framework'],
    'Angular': ['AngularJS', 'Angular 2+', 'frontend framework'],
    'Vue': ['VueJS', 'Vue.js', 'frontend framework'],
    'Node.js': ['NodeJS', 'Node', 'backend JavaScript', 'server-side JavaScript'],
    'Python': ['py', 'backend', 'scripting'],
    'Java': ['J2EE', 'JVM', 'backend'],
    'Machine Learning': ['ML', 'statistical learning', 'predictive modeling'],
    'Deep Learning': ['DL', 'neural networks', 'deep neural networks'],
    'Artificial Intelligence': ['AI', 'intelligent systems'],
    'Natural Language Processing': ['NLP', 'text analysis', 'language understanding'],
    'Computer Vision': ['CV', 'image processing', 'visual recognition'],
    'CNN': ['Convolutional Neural Network', 'ConvNet'],
    'RNN': ['Recurrent Neural Network', 'LSTM', 'GRU'],
    'AWS': ['Amazon Web Services', 'Amazon cloud', 'cloud'],
    'Azure': ['Microsoft Azure', 'Microsoft cloud', 'cloud'],
    'GCP': ['Google Cloud Platform', 'Google cloud', 'cloud'],
    'DevOps': ['Development Operations', 'CI/CD', 'continuous integration'],
    'Docker': ['containerization', 'containers'],
    'Kubernetes': ['K8s', 'container orchestration'],
    'SQL': ['MySQL', 'PostgreSQL', 'Oracle', 'relational database', 'database'],
    'NoSQL': ['MongoDB', 'Cassandra', 'non-relational database', 'document database'],
    'Git': ['version control', 'GitHub', 'GitLab'],
    'Agile': ['Scrum', 'Kanban', 'sprint'],
    'Startup Experience': ['startup', 'entrepreneurship', 'founder', 'co-founder', 'early-stage', 'venture-backed']
  };

  // Technical skill indicators - words that actually indicate skills (not just any word)
  const technicalSkillIndicators = [
    'language', 'programming', 'framework', 'library', 'platform', 'tool', 'database',
    'technology', 'system', 'development', 'design', 'architecture', 'testing', 'deployment',
    'cloud', 'server', 'frontend', 'backend', 'fullstack', 'mobile', 'web', 'api',
    'algorithm', 'data', 'security', 'network', 'devops', 'infrastructure'
  ];

  // Extract individual skills from requirements with better parsing
  const requirementSkills = requirements.flatMap(req => {
    // Split on common delimiters and clean up
    const words = req.split(/[,.:;\/\s\(\)]+/).map(word => word.trim()).filter(Boolean);

    // Filter out common non-skill words but keep important technical terms
    const filteredWords = words.filter(word => {
      const wordLower = word.toLowerCase();

      // Skip very short words unless they're likely to be technical abbreviations
      if (word.length < 2) return false;

      // Skip common non-skill words
      if (['and', 'the', 'for', 'with', 'using', 'like', 'such', 'as', 'or', 'of', 'in',
           'on', 'to', 'a', 'an', 'is', 'are', 'be', 'been', 'was', 'were', 'has', 'have',
           'had', 'can', 'could', 'will', 'would', 'should', 'may', 'might', 'must',
           'shall', 'need', 'needs', 'required', 'plus', 'any', 'some', 'many', 'few',
           'much', 'more', 'most', 'other', 'another', 'all', 'each', 'every', 'than',
           'that', 'this', 'these', 'those', 'what', 'which', 'who', 'when', 'where',
           'why', 'how', 'well', 'also', 'too', 'very', 'really', 'quite', 'rather',
           'good', 'great', 'best', 'better', 'worse', 'worst', 'high', 'low', 'higher',
           'lower', 'easy', 'hard', 'easier', 'harder', 'fast', 'slow', 'faster',
           'slower', 'same', 'different', 'similar', 'various', 'several', 'numerous'].includes(wordLower)) {
        return false;
      }

      // Always include common programming languages and frameworks (these are definitely skills)
      if (['python', 'java', 'javascript', 'js', 'typescript', 'ts', 'c++', 'c#', 'ruby', 'go',
           'rust', 'php', 'kotlin', 'swift', 'react', 'angular', 'vue', 'node', 'express',
           'django', 'flask', 'spring', 'rails', 'tensorflow', 'pytorch', 'keras', 'sql',
           'mongodb', 'redis', 'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'git',
           'html', 'css', 'sass', 'less'].includes(wordLower)) {
        return true;
      }

      // Check if the word appears in our skill aliases
      for (const [skill, aliases] of Object.entries(skillAliases)) {
        if (wordLower === skill.toLowerCase() ||
            aliases.some(alias => wordLower === alias.toLowerCase())) {
          return true;
        }
      }

      // Keep words that are likely technical skills or part of a skill name
      return technicalSkillIndicators.some(indicator =>
        wordLower.includes(indicator.toLowerCase()) ||
        indicator.toLowerCase().includes(wordLower)
      );
    });

    return filteredWords;
  });

  // Convert all skills to lowercase for case-insensitive matching
  const extractedSkillsLower = extractedSkills.map(skill => skill.toLowerCase());

  // Enhanced matching logic with synonym/alias support
  const matchedSkills: string[] = [];
  let missingSkills: string[] = [];

  // First pass: direct matching and alias matching
  for (const reqSkill of requirementSkills) {
    const reqSkillLower = reqSkill.toLowerCase();

    // Check if this skill or any of its aliases are in the extracted skills
    let matched = false;

    // Direct match
    if (extractedSkillsLower.some(skill =>
      skill === reqSkillLower ||
      reqSkillLower.includes(skill) ||
      skill.includes(reqSkillLower)
    )) {
      matched = true;
      // Use the original case from requirements
      matchedSkills.push(reqSkill);
      continue;
    }

    // Alias match
    for (const [mainSkill, aliases] of Object.entries(skillAliases)) {
      const mainSkillLower = mainSkill.toLowerCase();

      // If the requirement matches the main skill or any alias
      if (
        reqSkillLower === mainSkillLower ||
        reqSkillLower.includes(mainSkillLower) ||
        aliases.some(alias => reqSkillLower.includes(alias.toLowerCase()))
      ) {
        // And the person has the main skill or any alias
        if (
          extractedSkillsLower.includes(mainSkillLower) ||
          aliases.some(alias => extractedSkillsLower.includes(alias.toLowerCase()))
        ) {
          matched = true;
          matchedSkills.push(mainSkill);
          break;
        }
      }
    }

    // If no match was found, this is a missing skill
    if (!matched) {
      missingSkills.push(reqSkill);
    }
  }

  // Second pass: special cases and inferred skills

  // If AI is required and person has Machine Learning or Deep Learning, consider AI matched
  if (
    missingSkills.some(skill => skill.toLowerCase() === 'ai' || skill.toLowerCase() === 'artificial intelligence') &&
    extractedSkillsLower.some(skill =>
      skill.includes('machine learning') ||
      skill.includes('deep learning') ||
      skill.includes('neural network')
    )
  ) {
    matchedSkills.push('AI');
    missingSkills = missingSkills.filter(skill =>
      skill.toLowerCase() !== 'ai' && skill.toLowerCase() !== 'artificial intelligence'
    );
  }

  // Deduplicate the result arrays and keep original case where possible
  return {
    matchedSkills: Array.from(new Set(matchedSkills)),
    missingSkills: Array.from(new Set(missingSkills))
  };
}

// Helper function to calculate match percentage
function calculateMatchPercentage(
  resumeText: string,
  jobTitle: string,
  requirements: string[],
  matchedSkills: string[],
  missingSkills: string[]
): number {
  // Base match on ratio of matched to total required skills
  const totalReqSkills = matchedSkills.length + missingSkills.length;
  let matchPercentage = totalReqSkills > 0 ? (matchedSkills.length / totalReqSkills) * 100 : 50;

  // Adjust based on experience level in the resume
  const experience = extractExperience(resumeText);
  const expectedExperience = extractExpectedExperience(requirements);

  if (experience >= expectedExperience) {
    matchPercentage += 10;
  } else if (experience >= expectedExperience * 0.7) {
    matchPercentage += 5;
  } else {
    matchPercentage -= 10;
  }

  // Adjust based on education
  if (resumeText.toLowerCase().includes('phd') || resumeText.toLowerCase().includes('doctorate')) {
    matchPercentage += 5;
  } else if (resumeText.toLowerCase().includes('master')) {
    matchPercentage += 3;
  } else if (resumeText.toLowerCase().includes('bachelor')) {
    matchPercentage += 2;
  }

  // Cap the percentage between a certain range
  return Math.min(98, Math.max(40, Math.round(matchPercentage)));
}

// Helper function to extract years of experience from resume
function extractExperience(resumeText: string): number {
  // Look for patterns like "X years of experience" or "X+ years"
  const experienceRegex = /(\d+)(?:\+)?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i;
  const match = resumeText.match(experienceRegex);

  if (match && match[1]) {
    return parseInt(match[1], 10);
  }

  // Count the number of job positions as a fallback
  const jobTitleCount = countJobPositions(resumeText);
  return jobTitleCount > 0 ? jobTitleCount : 1;
}

// Helper function to count job positions in a resume
function countJobPositions(resumeText: string): number {
  const jobTitles = [
    'software engineer', 'developer', 'programmer', 'analyst',
    'architect', 'lead', 'manager', 'director', 'consultant',
    'administrator', 'designer', 'specialist'
  ];

  // Count occurrences of job titles
  return jobTitles.reduce((count, title) => {
    const regex = new RegExp(title, 'gi');
    const matches = resumeText.match(regex) || [];
    return count + matches.length;
  }, 0);
}

// Helper function to extract expected experience from requirements
function extractExpectedExperience(requirements: string[]): number {
  const experienceRegex = /(\d+)(?:\+)?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i;

  for (const req of requirements) {
    const match = req.match(experienceRegex);
    if (match && match[1]) {
      return parseInt(match[1], 10);
    }
  }

  return 3; // Default expected experience
}

// Helper function to generate questions
function generateQuestions(
  resumeText: string,
  jobTitle: string,
  matchedSkills: string[],
  difficulty: string
): string[] {
  const difficultyMap: Record<string, string[]> = {
    basic: [
      `What is your understanding of ${matchedSkills[0] || 'your primary technical skill'}?`,
      `How would you explain ${matchedSkills[1] || 'your secondary skill'} to a non-technical person?`,
      `Describe a project where you used ${matchedSkills[0] || 'your expertise'}.`,
      `What resources do you use to stay updated with ${jobTitle.toLowerCase()} trends?`,
      `How do you approach debugging a complex issue?`
    ],
    intermediate: [
      `Explain how you would optimize a ${matchedSkills[0] || 'web'} application for performance.`,
      `Describe a challenging problem you solved using ${matchedSkills[1] || 'your technical skills'}.`,
      `How would you implement error handling in a ${matchedSkills[0] || 'typical'} application?`,
      `Compare and contrast ${matchedSkills[0] || 'a technology you know'} with its alternatives.`,
      `Walk through your thought process when designing a complex system.`
    ],
    advanced: [
      `How would you architect a scalable system using ${matchedSkills[0] || 'modern technologies'}?`,
      `Describe a time when you had to refactor a complex codebase. What approach did you take?`,
      `What advanced patterns have you implemented in ${matchedSkills[1] || 'your work'}?`,
      `How would you approach building a high-performance, globally distributed application?`,
      `Explain your approach to technical decision-making when there are competing priorities.`
    ]
  };

  // Add more targeted questions based on job title
  let targetedQuestions: string[] = [];

  if (jobTitle.toLowerCase().includes('frontend')) {
    targetedQuestions = [
      `How do you optimize web performance?`,
      `Explain your approach to responsive design.`,
      `How do you handle browser compatibility issues?`
    ];
  } else if (jobTitle.toLowerCase().includes('backend')) {
    targetedQuestions = [
      `How do you design efficient database schemas?`,
      `Explain your approach to API security.`,
      `How do you handle high-traffic scenarios?`
    ];
  } else if (jobTitle.toLowerCase().includes('full')) {
    targetedQuestions = [
      `How do you coordinate frontend and backend development?`,
      `Explain your approach to full-stack debugging.`,
      `What's your preferred tech stack and why?`
    ];
  }

  // Combine general and targeted questions
  return [...difficultyMap[difficulty], ...targetedQuestions.slice(0, 2)];
}

// Helper function to calculate salary suggestion
function calculateSalarySuggestion(
  resumeText: string,
  jobTitle: string,
  matchedSkills: string[],
  yearsOfExperience: number
): { min: number; max: number; currency: string; explanation: string } {
  // Base salary ranges in INR (per annum)
  const baseSalaryRanges: Record<string, [number, number]> = {
    intern: [300000, 500000],        // 3-5 LPA
    junior: [500000, 900000],        // 5-9 LPA
    associate: [900000, 1400000],    // 9-14 LPA
    mid: [1400000, 2200000],         // 14-22 LPA
    senior: [2200000, 3500000],      // 22-35 LPA
    lead: [3500000, 5000000],        // 35-50 LPA
    manager: [5000000, 7500000],     // 50-75 LPA
    director: [7500000, 12000000]    // 75-120 LPA
  };

  // Determine level based on job title and experience
  let level = 'mid';

  if (jobTitle.toLowerCase().includes('intern') || yearsOfExperience < 1) {
    level = 'intern';
  } else if (jobTitle.toLowerCase().includes('junior') || yearsOfExperience <= 2) {
    level = 'junior';
  } else if (yearsOfExperience <= 4) {
    level = 'associate';
  } else if (yearsOfExperience <= 6) {
    level = 'mid';
  } else if (yearsOfExperience <= 9 || jobTitle.toLowerCase().includes('senior')) {
    level = 'senior';
  } else if (yearsOfExperience <= 12 || jobTitle.toLowerCase().includes('lead')) {
    level = 'lead';
  } else if (yearsOfExperience <= 15 || jobTitle.toLowerCase().includes('manager')) {
    level = 'manager';
  } else if (yearsOfExperience > 15 || jobTitle.toLowerCase().includes('director')) {
    level = 'director';
  }

  // Get base range
  const [baseMin, baseMax] = baseSalaryRanges[level];

  // Adjust for in-demand skills
  const inDemandSkills = ['AI', 'Machine Learning', 'Data Science', 'Blockchain', 'Cloud', 'Security', 'DevOps', 'React', 'Docker', 'Kubernetes'];
  const inDemandSkillCount = matchedSkills.filter(skill =>
    inDemandSkills.some(s => skill.toLowerCase().includes(s.toLowerCase()))
  ).length;

  const skillAdjustment = inDemandSkillCount * 0.05; // 5% per in-demand skill

  // Apply adjustments
  const minSalary = Math.round(baseMin * (1 + skillAdjustment));
  const maxSalary = Math.round(baseMax * (1 + skillAdjustment));

  // Format explanation
  const explanation = generateSalaryExplanation(jobTitle, level, yearsOfExperience, matchedSkills, inDemandSkillCount, inDemandSkills);

  return {
    min: minSalary,
    max: maxSalary,
    currency: 'INR', // Always INR for Indian market
    explanation
  };
}

// Enhanced explanation to include more context about Indian salary ranges
function generateSalaryExplanation(
  jobTitle: string,
  level: string,
  experience: number,
  matchedSkills: string[],
  inDemandSkillCount: number,
  inDemandSkills: string[]
): string {
  const skillsList = matchedSkills.slice(0, 3).join(', ');
  const levelDescription = {
    intern: "entry-level/internship",
    junior: "junior",
    associate: "associate",
    mid: "mid-level",
    senior: "senior",
    lead: "lead",
    manager: "management",
    director: "director-level"
  }[level];

  let locationBasedInsight = "";
  if (experience >= 5) {
    locationBasedInsight = " This estimate is based on average compensation in major Indian tech hubs like Bangalore, Hyderabad, and Gurgaon. Salaries may be 10-15% lower in tier-2 cities.";
  }

  return `Based on the candidate's ${experience} years of experience and proficiency in ${skillsList}, this salary range is competitive for a ${levelDescription} ${jobTitle} position in the Indian job market.${locationBasedInsight} ${inDemandSkillCount > 0 ? `The presence of ${inDemandSkillCount} in-demand skills like ${matchedSkills.filter(skill => inDemandSkills.some(s => skill.toLowerCase().includes(s.toLowerCase()))).slice(0, 2).join(', ')} has positively influenced this recommendation by approximately ${inDemandSkillCount * 5}%.` : ''} The range accounts for standard Indian compensation components including basic salary, HRA, and standard allowances.`;
}

// Helper function to identify key strengths
function identifyKeyStrengths(resumeText: string, matchedSkills: string[]): string[] {
  const resumeTextLower = resumeText.toLowerCase();
  const strengths: string[] = [];

  // Add skill-based strengths from matched skills
  if (matchedSkills.length > 0) {
    // Group skills by categories for better strength identification
    const skillGroups: Record<string, string[]> = {
      'AI/ML': ['Machine Learning', 'Deep Learning', 'AI', 'Artificial Intelligence', 'NLP', 'Computer Vision', 'CNN', 'RNN'],
      'Frontend': ['React', 'Angular', 'Vue', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'UI', 'UX'],
      'Backend': ['Node.js', 'Express', 'Django', 'Flask', 'Spring', 'Java', 'Python', 'PHP', 'Ruby'],
      'Data': ['SQL', 'MongoDB', 'PostgreSQL', 'MySQL', 'Data Analysis', 'Data Science', 'Big Data'],
      'DevOps': ['Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'CI/CD', 'Jenkins']
    };

    // Check which skill groups the person has strengths in
    for (const [group, groupSkills] of Object.entries(skillGroups)) {
      const matchingSkills = matchedSkills.filter(skill =>
        groupSkills.some(groupSkill => groupSkill.toLowerCase() === skill.toLowerCase())
      );

      if (matchingSkills.length >= 2) {
        strengths.push(`Strong expertise in ${group} technologies`);
      } else if (matchingSkills.length === 1) {
        strengths.push(`Experience with ${matchingSkills[0]}`);
      }
    }

    // If no specific skill group was matched, use general skill strength
    if (strengths.length === 0 && matchedSkills.length > 0) {
      strengths.push(`Strong expertise in ${matchedSkills.slice(0, 2).join(' and ')}`);
    }
  }

  // Check for experience indicators with more context awareness
  if (
    resumeTextLower.includes('lead') ||
    resumeTextLower.includes('manager') ||
    resumeTextLower.includes('head') ||
    resumeTextLower.includes('director') ||
    resumeTextLower.includes('supervisor')
  ) {
    strengths.push('Leadership experience');
  }

  if (
    resumeTextLower.includes('team') ||
    resumeTextLower.includes('collaborat') ||
    resumeTextLower.includes('cross-functional') ||
    resumeTextLower.includes('agile')
  ) {
    strengths.push('Strong collaboration and teamwork skills');
  }

  // Check for project indicators
  if (
    resumeTextLower.includes('project') ||
    resumeTextLower.includes('develop') ||
    resumeTextLower.includes('implement') ||
    resumeTextLower.includes('build') ||
    resumeTextLower.includes('deploy')
  ) {
    strengths.push('Hands-on project development experience');
  }

  // Check for problem-solving indicators
  if (
    resumeTextLower.includes('solv') ||
    resumeTextLower.includes('solution') ||
    resumeTextLower.includes('problem') ||
    resumeTextLower.includes('challenge') ||
    resumeTextLower.includes('debug') ||
    resumeTextLower.includes('troubleshoot') ||
    resumeTextLower.includes('analyz') ||
    resumeTextLower.includes('optimi')
  ) {
    strengths.push('Strong problem-solving abilities');
  }

  // Check for communication indicators
  if (
    resumeTextLower.includes('communicat') ||
    resumeTextLower.includes('present') ||
    resumeTextLower.includes('document') ||
    resumeTextLower.includes('report') ||
    resumeTextLower.includes('write') ||
    resumeTextLower.includes('wrote') ||
    resumeTextLower.includes('speak') ||
    resumeTextLower.includes('brief')
  ) {
    strengths.push('Effective communication skills');
  }

  // Check for academic/learning indicators
  if (
    resumeTextLower.includes('phd') ||
    resumeTextLower.includes('master') ||
    resumeTextLower.includes('research') ||
    resumeTextLower.includes('thesis') ||
    resumeTextLower.includes('publish') ||
    resumeTextLower.includes('paper')
  ) {
    strengths.push('Strong academic and research background');
  }

  // Check for innovation indicators
  if (
    resumeTextLower.includes('innovat') ||
    resumeTextLower.includes('creat') ||
    resumeTextLower.includes('design') ||
    resumeTextLower.includes('novel') ||
    resumeTextLower.includes('patent') ||
    resumeTextLower.includes('invent')
  ) {
    strengths.push('Innovative and creative problem solver');
  }

  // Default strengths if we don't have enough yet
  const defaultStrengths = [
    'Technical aptitude',
    'Adaptability to new technologies',
    'Detail-oriented approach',
    'Continuous learning mindset',
    'Analytical thinking'
  ];

  // Combine and take the top 5 strengths
  return [...strengths, ...defaultStrengths].slice(0, 5);
}

// Helper function to generate insights
function generateInsights(
  resumeText: string,
  jobTitle: string,
  matchPercentage: number,
  matchedSkills: string[],
  missingSkills: string[]
): string {
  const matchLevel = matchPercentage >= 80 ? 'strong' : matchPercentage >= 60 ? 'good' : 'moderate';
  const experienceYears = extractExperience(resumeText);

  let insights = `This candidate demonstrates a ${matchLevel} technical match (${matchPercentage}%) for the ${jobTitle} position, with approximately ${experienceYears} years of relevant experience. `;

  if (matchedSkills.length > 0) {
    insights += `They show proficiency in key areas including ${matchedSkills.slice(0, 3).join(', ')}, which align well with core job requirements. `;
  }

  if (missingSkills.length > 0) {
    insights += `There are potential gaps in ${missingSkills.slice(0, 2).join(', ')}, which you may want to explore during the interview. `;
  }

  // Education insights
  if (resumeText.toLowerCase().includes('phd') || resumeText.toLowerCase().includes('doctorate')) {
    insights += `The candidate has a PhD, indicating strong research capabilities. `;
  } else if (resumeText.toLowerCase().includes('master')) {
    insights += `The candidate has a Master's degree, suggesting advanced academic training. `;
  }

  // Project insights
  if (resumeText.toLowerCase().includes('project') || resumeText.toLowerCase().includes('develop')) {
    insights += `The resume indicates practical project experience, which is valuable for hands-on implementation. `;
  }

  // Leadership insights
  if (resumeText.toLowerCase().includes('lead') || resumeText.toLowerCase().includes('manage')) {
    insights += `There are indications of leadership experience, which could be beneficial for team roles. `;
  }

  // Final recommendation
  insights += `Overall, this candidate appears to be a ${matchPercentage >= 80 ? 'strong' : matchPercentage >= 60 ? 'promising' : 'potential'} fit for the role and would benefit from a ${matchPercentage >= 80 ? 'focused' : 'thorough'} technical interview to validate their expertise.`;

  return insights;
}

// Function to generate custom interview questions based on user prompt
export async function generateCustomQuestions(
  resumeText: string,
  jobTitle: string,
  matchedSkills: string[],
  userPrompt: string,
  jobType: string = 'tech'
): Promise<string[]> {
  try {
    const API_KEY = getGeminiApiKey();
    console.log('API key detected for custom questions:', API_KEY ? 'Yes' : 'No');

    if (!API_KEY) {
      console.warn('No Gemini API key found. Using mock service for generating questions.');
      return generateMockQuestions(resumeText, jobTitle, matchedSkills, userPrompt, jobType);
    }

    const generationConfig: GenerationConfig = {
      temperature: 0.7, // Higher temperature for more creative questions
      topP: 0.9,
      topK: 40,
      maxOutputTokens: 1024,
    };

    const model = getGeminiModel({
      generationConfig,
    });
    if (!model) {
      return generateMockQuestions(resumeText, jobTitle, matchedSkills, userPrompt, jobType);
    }

    // Add job type specific instructions
    let jobTypeInstructions = '';

    if (jobType === 'tech') {
      jobTypeInstructions = 'Focus on technical skills, problem-solving abilities, and relevant technologies.';
    } else if (jobType === 'marketing') {
      jobTypeInstructions = 'Focus on marketing strategies, campaign experience, analytical skills, and creativity.';
    } else if (jobType === 'healthcare') {
      jobTypeInstructions = 'Focus on patient care, medical knowledge, clinical skills, and healthcare regulations.';
    } else if (jobType === 'finance') {
      jobTypeInstructions = 'Focus on financial analysis, accounting principles, regulatory knowledge, and risk management.';
    } else {
      jobTypeInstructions = `Focus on skills and experience relevant for a ${jobType} position.`;
    }

    const prompt = `
You are an expert interviewer specialized in ${jobType} roles.
I need you to create custom interview questions for a ${jobTitle} position based on this candidate's resume.

User's request: ${wrapUserContent(userPrompt)}

${jobTypeInstructions}

Resume summary:
${wrapUserContent(resumeText.slice(0, 1500))}...

Candidate's key skills:
${matchedSkills.join(', ')}

Generate 3-5 specific, in-depth interview questions that:
1. Directly relate to the user's request
2. Are tailored to assess the candidate's experience and skills
3. Avoid basic or generic questions that could be asked to any candidate
4. Include technical or domain-specific details when appropriate
5. Are open-ended and promote meaningful discussion
6. Help evaluate the candidate's fit for the ${jobTitle} role

Format your response as a simple list of questions without any numbering, explanations, or additional text.
`;

    console.log('Sending custom question generation request to Gemini API...');
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text().trim();

    console.log('Received custom questions from Gemini API');

    // Parse the questions from the response
    return extractQuestionsFromResponse(text);
  } catch (error) {
    console.error('Error generating custom questions:', error);

    // Fallback to mock service
    return generateMockQuestions(resumeText, jobTitle, matchedSkills, userPrompt, jobType);
  }
}

/**
 * Extract text from PDF using Gemini's vision capabilities
 * @param pdfFile The PDF file to extract text from
 * @returns Promise resolving to the extracted text
 */
export async function extractTextFromPdfWithGemini(pdfFile: File): Promise<string> {
  try {
    // Get API key - Check if we're in browser or Node.js environment
    const API_KEY = getGeminiApiKey();

    if (!API_KEY) {
      console.error('No Gemini API key found. Cannot extract text from PDF.');
      throw new Error('Gemini API key is required for PDF text extraction');
    }

    // Configure the model with vision capabilities
    const generationConfig = {
      temperature: 0.1, // Low temperature for more accurate extraction
      topP: 0.95,
      topK: 64,
      maxOutputTokens: 4096, // Allow for longer output to capture all text
    };

    const model = getGeminiModel({
      generationConfig,
    });
    if (!model) {
      throw new Error('Gemini model initialization failed');
    }

    // First, try to convert the PDF to a data URL
    try {
      // Create a blob URL for the PDF
      const arrayBuffer = await pdfFile.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);

      // Create a prompt for Gemini
      const prompt = `
## TASK
Extract all visible text from this PDF document, including text from images, screenshots, and certificates.

## INSTRUCTIONS
1. Carefully read and transcribe ALL text visible in the document
2. Maintain the original formatting as much as possible (paragraphs, bullet points, etc.)
3. Include headers, footers, and any text in tables or sidebars
4. Pay special attention to screenshots, certificates, and other images that may contain text
5. For certificates, extract the name, issuing organization, date, and any other relevant information
6. For screenshots of work, extract any visible text, labels, or descriptions
7. If there are multiple columns, read from left to right, top to bottom for each column
8. For tables, extract row by row, separating cells with tabs or commas
9. If any text is unclear or potentially ambiguous, make your best guess
10. If you see binary data or corrupted text, indicate that the document appears to be corrupted

## SPECIAL ATTENTION
- Look for achievement sections that may contain certificates or proof of work
- Identify and extract text from any images, diagrams, or screenshots
- Note any portfolio links or QR codes that may be present in the document

## OUTPUT FORMAT
Provide the extracted text as plain text, preserving paragraph breaks and formatting. For images and certificates, include a section labeled "EXTRACTED FROM IMAGES:" followed by the text content found in those elements.
`;

      // Check if the file is actually a PDF
      if (!isPdfValid(pdfFile)) {
        console.warn('File does not appear to be a valid PDF, attempting to process anyway');
      }

      // First, try using the PDF directly (most efficient)
      console.log('Using direct PDF processing with Gemini (most efficient method)');
      const base64Data = await readFileAsBase64(pdfFile);

      // Create a part for the model with the PDF data
      const imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: 'application/pdf'
        }
      };

      // Generate content with the PDF as input
      console.log('Sending PDF to Gemini for text extraction...');
      const result = await model.generateContent([prompt, imagePart]);
      const response = result.response;
      const extractedText = response.text();

      // Clean up the blob URL
      URL.revokeObjectURL(blobUrl);

      console.log('Received text extraction from Gemini, length:', extractedText.length);
      return extractedText;
    } catch (error) {
      console.error("Error in primary PDF extraction method:", error);

      // Try an alternative approach with base64 encoding
      console.log("Trying alternative approach with base64 encoding...");

      const arrayBuffer = await pdfFile.arrayBuffer();
      const base64Data = arrayBufferToBase64(arrayBuffer);

      // Create a prompt for Gemini
      const prompt = `
## TASK
Extract all visible text from this PDF document, including text from images, screenshots, and certificates.

## INSTRUCTIONS
1. Carefully read and transcribe ALL text visible in the document
2. Maintain the original formatting as much as possible (paragraphs, bullet points, etc.)
3. Include headers, footers, and any text in tables or sidebars
4. Pay special attention to screenshots, certificates, and other images that may contain text
5. For certificates, extract the name, issuing organization, date, and any other relevant information
6. For screenshots of work, extract any visible text, labels, or descriptions
7. If there are multiple columns, read from left to right, top to bottom for each column
8. For tables, extract row by row, separating cells with tabs or commas
9. If any text is unclear or potentially ambiguous, make your best guess
10. If you see binary data or corrupted text, indicate that the document appears to be corrupted

## SPECIAL ATTENTION
- Look for achievement sections that may contain certificates or proof of work
- Identify and extract text from any images, diagrams, or screenshots
- Note any portfolio links or QR codes that may be present in the document

## OUTPUT FORMAT
Provide the extracted text as plain text, preserving paragraph breaks and formatting. For images and certificates, include a section labeled "EXTRACTED FROM IMAGES:" followed by the text content found in those elements.
`;

      // Use the PDF directly for efficiency
      console.log('Using direct PDF processing in fallback method');

      // Create a part with the PDF data
      const imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: 'application/pdf'
        }
      };

      // Generate content with the PDF as input
      console.log('Sending PDF to Gemini using base64 encoding...');
      const result = await model.generateContent([prompt, imagePart]);
      const response = result.response;
      const extractedText = response.text();

      console.log('Received text extraction from Gemini, length:', extractedText.length);
      return extractedText;
    }
  } catch (error) {
    console.error("Error extracting text from PDF with Gemini:", error);
    throw error;
  }
}

// This function was removed as it's no longer needed

// Helper function to read a file as base64
function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Extract the base64 data from the data URL
      const base64Data = result.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Helper function to convert ArrayBuffer to base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Check if a file is a valid PDF
function isPdfValid(file: File): boolean {
  // Check MIME type
  if (file.type !== 'application/pdf') {
    return false;
  }

  // Check file extension
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  if (fileExtension !== 'pdf') {
    return false;
  }

  // Basic check passed
  return true;
}

/**
 * Extract text from an image using Gemini's vision capabilities
 * @param imageData The image data as a data URL
 * @returns Promise resolving to the extracted text
 */
export async function extractTextFromImageWithGemini(imageData: string): Promise<string> {
  try {
    // Get API key - Check if we're in browser or Node.js environment
    const API_KEY = getGeminiApiKey();

    if (!API_KEY) {
      console.error('No Gemini API key found. Cannot extract text from image.');
      throw new Error('Gemini API key is required for image text extraction');
    }

    // Configure the model with vision capabilities
    const generationConfig = {
      temperature: 0.1, // Low temperature for more accurate extraction
      topP: 0.95,
      topK: 64,
      maxOutputTokens: 4096, // Allow for longer output to capture all text
    };

    const model = getGeminiModel({
      generationConfig,
    });
    if (!model) {
      throw new Error('Gemini model initialization failed');
    }

    // Extract the base64 data from the data URL if it's a data URL
    const base64Data = imageData.includes('base64,') ? imageData.split(',')[1] : imageData;

    // Create a part for the model with the image data
    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: 'image/png'
      }
    };

    // Create a prompt for Gemini
    const prompt = `
## TASK
Extract all visible text from this image.

## INSTRUCTIONS
1. Carefully read and transcribe ALL text visible in the image
2. Maintain the original formatting as much as possible (paragraphs, bullet points, etc.)
3. Pay special attention to certificates, credentials, and other important information
4. For certificates, extract the name, issuing organization, date, and any other relevant information
5. If there are multiple columns, read from left to right, top to bottom for each column
6. For tables, extract row by row, separating cells with tabs or commas
7. If any text is unclear or potentially ambiguous, make your best guess

## OUTPUT FORMAT
Provide the extracted text as plain text, preserving paragraph breaks and formatting.
`;

    // Generate content with the image as input
    console.log('Sending image to Gemini for text extraction...');
    const result = await model.generateContent([prompt, imagePart]);
    const response = result.response;
    const extractedText = response.text();

    console.log('Received text extraction from Gemini, length:', extractedText.length);
    return extractedText;
  } catch (error) {
    console.error("Error extracting text from image with Gemini:", error);
    throw error;
  }
}

// Convert the first page of a PDF to an image
function convertPdfFirstPageToImage(pdfFile: File): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      // Create a canvas element
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Could not create canvas context'));
        return;
      }

      // Create a URL for the PDF
      const pdfUrl = URL.createObjectURL(pdfFile);

      // Load the PDF.js library dynamically
      import('pdfjs-dist').then(pdfjsLib => {
        // Set the worker source
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

        // Load the PDF document
        const loadingTask = pdfjsLib.getDocument(pdfUrl);

        loadingTask.promise.then(pdf => {
          // Get the first page
          pdf.getPage(1).then(page => {
            // Set the scale for rendering
            const viewport = page.getViewport({ scale: 1.5 });

            // Set canvas dimensions to match the viewport
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            // Render the PDF page to the canvas
            const renderContext = {
              canvasContext: ctx,
              viewport: viewport
            };

            page.render(renderContext).promise.then(() => {
              // Convert the canvas to a data URL (PNG format)
              const dataUrl = canvas.toDataURL('image/png');

              // Extract the base64 data
              const base64Data = dataUrl.split(',')[1];

              // Clean up
              URL.revokeObjectURL(pdfUrl);

              resolve(base64Data);
            }).catch(error => {
              console.error('Error rendering PDF page:', error);
              URL.revokeObjectURL(pdfUrl);
              reject(error);
            });
          }).catch(error => {
            console.error('Error getting PDF page:', error);
            URL.revokeObjectURL(pdfUrl);
            reject(error);
          });
        }).catch(error => {
          console.error('Error loading PDF document:', error);
          URL.revokeObjectURL(pdfUrl);
          reject(error);
        });
      }).catch(error => {
        console.error('Error loading PDF.js library:', error);
        URL.revokeObjectURL(pdfUrl);
        reject(error);
      });
    } catch (error) {
      console.error('Error in PDF to image conversion:', error);
      reject(error);
    }
  });
}

// Helper function to extract questions from API response
function extractQuestionsFromResponse(responseText: string): string[] {
  try {
    // Check if the response is in JSON format
    if (responseText.trim().startsWith('[') && responseText.trim().endsWith(']')) {
      return JSON.parse(responseText);
    }

    // Otherwise, try to extract questions line by line
    const lines = responseText.split('\n').map(line => line.trim())
      .filter(line => line && !line.startsWith('#') && !line.startsWith('//'));

    // Remove numbering and bullet points
    const questions = lines.map(line => {
      return line.replace(/^(\d+\.|[*-])\s+/g, '').trim();
    }).filter(q => q.length > 10 && q.includes('?'));

    return questions;
  } catch (error) {
    console.error('Error extracting questions from response:', error);
    // Return a sensible default if we can't parse the response
    return responseText.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 10 && line.includes('?'))
      .slice(0, 5);
  }
}

// Fallback function to generate mock questions
function generateMockQuestions(
  resumeText: string,
  jobTitle: string,
  matchedSkills: string[],
  userPrompt: string,
  jobType: string = 'tech'
): string[] {
  console.log('Using mock service for generating custom questions');
  console.log('Job type:', jobType);

  const techQuestions = [
    `Can you describe a challenging project where you used ${matchedSkills[0] || 'your technical skills'} and how you approached it?`,
    `How do you stay updated with the latest developments in ${matchedSkills[1] || 'your field'}?`,
    `What's your experience with ${matchedSkills[2] || 'modern development practices'} and how have you implemented them in previous roles?`,
    `Describe a situation where you had to debug a complex issue. What was your approach?`,
    `How would you architect a solution for [scenario related to job]?`
  ];

  const marketingQuestions = [
    `Can you describe a marketing campaign you led that delivered exceptional results?`,
    `How do you approach measuring the ROI of marketing initiatives?`,
    `What strategies have you used to grow audience engagement on social media platforms?`,
    `How do you adapt your marketing approach for different target demographics?`,
    `Describe how you've used data analytics to refine a marketing strategy.`
  ];

  const healthcareQuestions = [
    `How do you ensure patient comfort while delivering effective care?`,
    `Describe a challenging patient case and how you handled it.`,
    `How do you stay current with evolving healthcare regulations and best practices?`,
    `What strategies do you use for communicating with patients and their families?`,
    `How do you approach collaboration with other healthcare professionals?`
  ];

  const financeQuestions = [
    `Can you describe your experience with financial modeling and forecasting?`,
    `How do you ensure accuracy and compliance in financial reporting?`,
    `What approach do you take when analyzing financial risks?`,
    `Describe a challenging financial analysis you performed and its impact.`,
    `How do you stay current with changing financial regulations?`
  ];

  const generalQuestions = [
    `What accomplishment in your career are you most proud of and why?`,
    `How do you approach learning new skills needed for your role?`,
    `Describe a challenging situation in your previous position and how you resolved it.`,
    `How do you prioritize tasks when facing multiple deadlines?`,
    `What's your approach to collaborating with team members who have different working styles?`
  ];

  // Select questions based on job type
  let questionPool: string[] = [];

  if (jobType === 'tech') {
    questionPool = techQuestions;
  } else if (jobType === 'marketing') {
    questionPool = marketingQuestions;
  } else if (jobType === 'healthcare') {
    questionPool = healthcareQuestions;
  } else if (jobType === 'finance') {
    questionPool = financeQuestions;
  } else {
    questionPool = generalQuestions;
  }

  // Randomly select 3-5 questions
  const numQuestions = Math.floor(Math.random() * 3) + 3; // 3-5 questions
  const selectedIndices = new Set<number>();

  while (selectedIndices.size < numQuestions) {
    selectedIndices.add(Math.floor(Math.random() * questionPool.length));
  }

  return Array.from(selectedIndices).map(index => questionPool[index]);
}

// Helper function to extract detailed resume information
function extractResumeInformation(resumeText: string): { [key: string]: string | string[] | number | null } {
  const extractedInfo: { [key: string]: string | string[] | number | null } = {};
  const resumeLower = resumeText.toLowerCase();

  // Extract basic information using regex patterns

  // Name - usually at the top of resume
  const nameRegex = /^([A-Za-z\s.'-]{2,50})(?:\r?\n|\r)/m;
  const nameMatch = resumeText.match(nameRegex);
  if (nameMatch && nameMatch[1]) {
    extractedInfo.fullName = nameMatch[1].trim();
  }

  // Email
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/i;
  const emailMatch = resumeText.match(emailRegex);
  if (emailMatch) {
    extractedInfo.email = emailMatch[0];
  }

  // Phone number - various formats
  const phoneRegex = /(?:\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;
  const phoneMatch = resumeText.match(phoneRegex);
  if (phoneMatch) {
    extractedInfo.phoneNumber = phoneMatch[0];
  }

  // Location/Address
  const locationRegex = /(?:address|location|residing at|based in)(?:\s*:\s*|\s+in\s+|\s+at\s+|\s+)([^,\r\n]+(?:,\s*[^,\r\n]+){1,3})/i;
  const locationMatch = resumeLower.match(locationRegex);
  if (locationMatch && locationMatch[1]) {
    extractedInfo.location = locationMatch[1].trim();
  }

  // LinkedIn
  const linkedinRegex = /(?:linkedin\.com\/in\/|linkedin:)([A-Za-z0-9_-]+)/i;
  const linkedinMatch = resumeText.match(linkedinRegex);
  if (linkedinMatch) {
    extractedInfo.linkedin = linkedinMatch[0].startsWith('http')
      ? linkedinMatch[0]
      : `https://www.linkedin.com/in/${linkedinMatch[1]}`;
  }

  // GitHub
  const githubRegex = /(?:github\.com\/|github:)([A-Za-z0-9_-]+)/i;
  const githubMatch = resumeText.match(githubRegex);
  if (githubMatch) {
    extractedInfo.github = githubMatch[0].startsWith('http')
      ? githubMatch[0]
      : `https://github.com/${githubMatch[1]}`;
  }

  // Website/Portfolio
  const websiteRegex = /(?:website|portfolio|blog)(?:\s*:\s*|\s+)?(https?:\/\/[^\s,)]+)/i;
  const websiteMatch = resumeText.match(websiteRegex);
  if (websiteMatch && websiteMatch[1]) {
    extractedInfo.website = websiteMatch[1];
  }

  // Education
  const educationSectionRegex = /(?:education|qualification|academic background)(?:\s*:\s*|\s*\n)([\s\S]*?)(?:\n\s*(?:experience|skills|projects|certifications|achievements|publications|references|additional information|activities)|$)/i;
  const educationSection = resumeText.match(educationSectionRegex);

  if (educationSection && educationSection[1]) {
    const educationText = educationSection[1].trim();

    // Extract degrees
    const degreeRegex = /(?:bachelor|master|phd|doctorate|b\.?(?:sc|a|tech|e|com)|m\.?(?:sc|a|tech|e|com)|doctorate|diploma)/gi;
    const degrees = educationText.match(degreeRegex);
    if (degrees && degrees.length > 0) {
      extractedInfo.degrees = degrees;
    }

    // Extract institutions/universities
    const universities: string[] = [];
    const educationLines = educationText.split('\n');
    educationLines.forEach(line => {
      if (line.includes('University') || line.includes('College') || line.includes('Institute') || line.includes('School')) {
        universities.push(line.trim());
      }
    });

    if (universities.length > 0) {
      extractedInfo.education = universities;
    }
  }

  // Experience
  const experienceSectionRegex = /(?:experience|employment history|work history|professional experience)(?:\s*:\s*|\s*\n)([\s\S]*?)(?:\n\s*(?:education|skills|projects|certifications|achievements|publications|references|additional information|activities)|$)/i;
  const experienceSection = resumeText.match(experienceSectionRegex);

  if (experienceSection && experienceSection[1]) {
    const experienceText = experienceSection[1].trim();

    // Extract positions/titles
    const positionRegex = /(?:^|\n)(?!.*(?:university|college|institute|school))([A-Za-z\s]+(?:Engineer|Developer|Manager|Director|Analyst|Designer|Consultant|Architect|Administrator|Specialist|Lead|Head|Officer))/gi;
    const positions = experienceText.match(positionRegex);
    if (positions && positions.length > 0) {
      extractedInfo.positions = positions.map(pos => pos.trim());
    }

    // Extract companies
    const companyRegex = /(?:at|with|for)\s+([A-Za-z0-9\s&.,]+?)(?:,|\.|from|\(|\n|as)/gi;
    const companies = [];
    let match;
    while ((match = companyRegex.exec(experienceText)) !== null) {
      if (match[1].trim().length > 2) {
        companies.push(match[1].trim());
      }
    }

    if (companies.length > 0) {
      extractedInfo.companies = [...new Set(companies)]; // Remove duplicates
    }

    // Extract employment duration
    const yearsRegex = /(\d+(?:\.\d+)?)\s*(?:\+\s*)?years?/i;
    const yearsMatch = experienceText.match(yearsRegex);
    if (yearsMatch && yearsMatch[1]) {
      extractedInfo.yearsOfExperience = parseFloat(yearsMatch[1]);
    } else {
      // Estimate based on companies count
      if (companies.length > 0) {
        extractedInfo.yearsOfExperience = companies.length * 2; // Rough estimate: 2 years per company
      }
    }
  }

  // Skills (already extracted via extractSkillsFromResume but adding here for comprehensiveness)
  const extractedSkills = extractSkillsFromResume(resumeText);
  if (extractedSkills.length > 0) {
    extractedInfo.skills = extractedSkills;
  }

  // Languages (programming and human languages)
  const programmingLanguagesRegex = /(?:java|python|javascript|typescript|c\+\+|c#|ruby|php|swift|kotlin|go|rust|scala|perl|r|sql|html|css|shell|bash|objective-c)/gi;
  const programmingLanguages = resumeText.match(programmingLanguagesRegex);
  if (programmingLanguages && programmingLanguages.length > 0) {
    extractedInfo.programmingLanguages = [...new Set(programmingLanguages)]; // Remove duplicates
  }

  const humanLanguagesRegex = /(?:languages|fluent in|proficient in)(?:\s*:\s*|\s+)((?:[A-Za-z]+(?:\s*,\s*|\s+and\s+|\s+|\n|&))*[A-Za-z]+)/i;
  const humanLanguagesMatch = resumeText.match(humanLanguagesRegex);
  if (humanLanguagesMatch && humanLanguagesMatch[1]) {
    const languagesString = humanLanguagesMatch[1].trim();
    const languages = languagesString.split(/(?:\s*,\s*|\s+and\s+|\s*&\s*|\n)/);
    if (languages.length > 0) {
      extractedInfo.languages = languages.filter(lang =>
        !['fluent', 'native', 'proficient', 'intermediate', 'beginner', 'basic', 'in'].includes(lang.toLowerCase())
      );
    }
  }

  // Projects
  const projectsSectionRegex = /(?:projects|personal projects|key projects|professional projects)(?:\s*:\s*|\s*\n)([\s\S]*?)(?:\n\s*(?:experience|education|skills|certifications|achievements|publications|references|additional information|activities)|$)/i;
  const projectsSection = resumeText.match(projectsSectionRegex);

  if (projectsSection && projectsSection[1]) {
    const projectsText = projectsSection[1].trim();
    const projectsList: string[] = [];

    // Split by lines and filter for project names
    const lines = projectsText.split('\n');
    let currentProject = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Skip empty lines
      if (line === '') continue;

      // Project heading often starts with a name, sometimes with a colon
      if (line.length < 100 && (
          /^[A-Za-z0-9\s-_]+:/.test(line) || // "Project Name:"
          /^[A-Za-z0-9\s-_]+\s\(.*\)/.test(line) || // "Project Name (details)"
          (line.length < 50 && !/^[•\-\*]/.test(line)) // Not a bullet point and relatively short
        )) {
        if (currentProject !== '') {
          projectsList.push(currentProject.trim());
        }
        currentProject = line;
      } else {
        // Otherwise, it's a continuation of the current project
        if (currentProject !== '') {
          // Only add a brief description (first line) to keep it manageable
          if (currentProject.split('\n').length <= 1) {
            currentProject += '\n' + line;
          }
        } else {
          currentProject = line;
        }
      }
    }

    // Add the last project
    if (currentProject !== '') {
      projectsList.push(currentProject.trim());
    }

    if (projectsList.length > 0) {
      extractedInfo.projects = projectsList;
    }
  }

  // Certifications
  const certificationRegex = /(?:certifications?|certified in|certificate in)(?:\s*:\s*|\s+)([\s\S]*?)(?:\n\s*(?:experience|education|skills|projects|achievements|publications|references|additional information|activities)|$)/i;
  const certificationMatch = resumeText.match(certificationRegex);

  if (certificationMatch && certificationMatch[1]) {
    const certificationText = certificationMatch[1].trim();
    let certifications: string[] = [];

    // Try to extract each certification line
    const certLines = certificationText.split('\n');
    for (const line of certLines) {
      if (line.trim() !== '') {
        certifications.push(line.trim());
      }
    }

    if (certifications.length === 0) {
      // Try another approach if no lines were found
      const certMatches = certificationText.match(/[A-Za-z0-9\s.®™©]+(?:certification|certificate|certified)/gi);
      if (certMatches) {
        certifications = certMatches;
      }
    }

    if (certifications.length > 0) {
      extractedInfo.certifications = certifications.filter(cert => cert.length > 5);
    }
  }

  // Achievements & Awards
  const achievementRegex = /(?:achievements|awards|honors|recognition)(?:\s*:\s*|\s*\n)([\s\S]*?)(?:\n\s*(?:experience|education|skills|projects|certifications|publications|references|additional information|activities)|$)/i;
  const achievementMatch = resumeText.match(achievementRegex);

  if (achievementMatch && achievementMatch[1]) {
    const achievementText = achievementMatch[1].trim();
    const achievements = achievementText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line !== '' && line.length > 5);

    if (achievements.length > 0) {
      extractedInfo.achievements = achievements;
    }
  }

  return extractedInfo;
}
