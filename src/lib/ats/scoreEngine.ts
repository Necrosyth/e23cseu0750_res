import { extractSkills } from '@/utils/resumeParser';

export interface ScoreParams {
  resumeText: string;
  jobTitle: string;
  requirements: string[];
  jobType?: string;
}

export interface ScoreResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  keyHighlights: string[];
  improvementAreas: string[];
  fileFormatting: {
    score: number;
    issues: string[];
  };
  keywordDensity: {
    score: number;
    topKeywords: Array<{ keyword: string; count: number }>;
  };
}

/**
 * Calculate ATS score for a resume based on job requirements
 * 
 * @param params The parameters for scoring (resume text, job title, requirements)
 * @returns A detailed score result with multiple metrics
 */
export function calculateAtsScore(params: ScoreParams): ScoreResult {
  const { resumeText, jobTitle, requirements, jobType = 'tech' } = params;
  
  // 1. Extract skills from resume
  const resumeSkills = extractSkills(resumeText, jobType);
  
  // 2. Match against requirements
  const { matchedSkills, missingSkills } = matchSkillsToRequirements(resumeSkills, requirements);
  
  // 3. Calculate formatting score
  const formattingResult = evaluateFileFormatting(resumeText);
  
  // 4. Calculate keyword density
  const keywordResult = analyzeKeywordDensity(resumeText, jobTitle, requirements);
  
  // 5. Generate highlights and improvement areas
  const keyHighlights = generateKeyHighlights(resumeText, matchedSkills, jobTitle);
  const improvementAreas = generateImprovementAreas(missingSkills, formattingResult.issues);
  
  // 6. Calculate overall score
  const overallScore = calculateOverallScore({
    skillMatchPercentage: matchedSkills.length / (matchedSkills.length + missingSkills.length),
    formattingScore: formattingResult.score,
    keywordScore: keywordResult.score
  });
  
  return {
    score: overallScore,
    matchedSkills,
    missingSkills,
    keyHighlights,
    improvementAreas,
    fileFormatting: formattingResult,
    keywordDensity: keywordResult
  };
}

/**
 * Match the extracted resume skills against the job requirements
 */
function matchSkillsToRequirements(
  resumeSkills: string[],
  requirements: string[]
): { matchedSkills: string[]; missingSkills: string[] } {
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  
  // Normalize all skills and requirements for better matching
  const normalizedResumeSkills = resumeSkills.map(skill => skill.toLowerCase());
  
  // Process each requirement
  for (const req of requirements) {
    const normalizedReq = req.toLowerCase();
    
    // Check for direct match
    const directMatch = normalizedResumeSkills.some(skill => 
      skill === normalizedReq || 
      skill.includes(normalizedReq) || 
      normalizedReq.includes(skill)
    );
    
    if (directMatch) {
      matchedSkills.push(req);
    } else {
      // Try to match against variations (e.g., React vs React.js)
      const fuzzyMatch = normalizedResumeSkills.some(skill => {
        const skillWords = skill.split(/[\s.,-]+/);
        const reqWords = normalizedReq.split(/[\s.,-]+/);
        
        // Check for word-level overlap
        return skillWords.some(skillWord => 
          reqWords.some(reqWord => 
            skillWord.length > 3 && reqWord.length > 3 && 
            (skillWord.includes(reqWord) || reqWord.includes(skillWord))
          )
        );
      });
      
      if (fuzzyMatch) {
        matchedSkills.push(req);
      } else {
        missingSkills.push(req);
      }
    }
  }
  
  return { matchedSkills, missingSkills };
}

/**
 * Evaluate the formatting of the resume text
 */
function evaluateFileFormatting(resumeText: string): { score: number; issues: string[] } {
  const issues: string[] = [];
  let score = 100; // Start with perfect score and deduct points
  
  // Check for sections
  const sectionRegexes = [
    { name: 'contact information', regex: /contact|email|phone|address/i },
    { name: 'education', regex: /education|university|college|degree/i },
    { name: 'experience', regex: /experience|work|history|employment/i },
    { name: 'skills', regex: /skill|expertise|proficiency/i }
  ];
  
  for (const section of sectionRegexes) {
    if (!section.regex.test(resumeText)) {
      issues.push(`Missing ${section.name} section`);
      score -= 15;
    }
  }
  
  // Check for bullet points
  const bulletPointRegex = /•|\*|\-|\d+\.|✓/;
  if (!bulletPointRegex.test(resumeText)) {
    issues.push('No bullet points found - consider using bullet points for better readability');
    score -= 10;
  }
  
  // Check length
  const wordCount = resumeText.split(/\s+/).length;
  if (wordCount < 200) {
    issues.push('Resume appears too short - consider adding more details');
    score -= 15;
  } else if (wordCount > 1000) {
    issues.push('Resume may be too long - consider condensing information');
    score -= 5;
  }
  
  // Check for excessive line breaks
  const lineBreakCount = (resumeText.match(/\n/g) || []).length;
  const lineBreakRatio = lineBreakCount / wordCount;
  if (lineBreakRatio > 0.2) {
    issues.push('Too many line breaks - formatting may be inconsistent');
    score -= 10;
  }
  
  // Cap score between 0-100
  score = Math.max(0, Math.min(100, score));
  
  return { score, issues };
}

/**
 * Analyze keyword density in the resume
 */
function analyzeKeywordDensity(
  resumeText: string,
  jobTitle: string,
  requirements: string[]
): { score: number; topKeywords: Array<{ keyword: string; count: number }> } {
  const words = resumeText.toLowerCase().split(/\s+/);
  const wordCount = words.length;
  
  // Build a keyword map for counting
  const keywordMap = new Map<string, number>();
  
  // Add job title and requirements to keywords to search for
  const keywordsToCheck = [
    ...jobTitle.toLowerCase().split(/\s+/),
    ...requirements.flatMap(req => req.toLowerCase().split(/\s+/))
  ];
  
  // Filter out common words and very short words
  const filteredKeywords = keywordsToCheck.filter(
    word => word.length > 3 && !['and', 'the', 'for', 'with'].includes(word)
  );
  
  // Count keywords
  for (const word of words) {
    const cleanWord = word.replace(/[,.;:()!?]/g, '').toLowerCase();
    if (cleanWord.length <= 3) continue;
    
    // Check if this word matches any of our keywords
    const isKeyword = filteredKeywords.some(keyword => cleanWord.includes(keyword) || keyword.includes(cleanWord));
    
    if (isKeyword) {
      keywordMap.set(cleanWord, (keywordMap.get(cleanWord) || 0) + 1);
    }
  }
  
  // Sort keywords by frequency
  const sortedKeywords = Array.from(keywordMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([keyword, count]) => ({ keyword, count }))
    .slice(0, 10); // Top 10 keywords
  
  // Calculate keyword density score
  const totalKeywordCount = Array.from(keywordMap.values()).reduce((sum, count) => sum + count, 0);
  const keywordDensity = totalKeywordCount / wordCount;
  
  // Optimal keyword density is around 3-5%
  let score: number;
  if (keywordDensity < 0.01) {
    score = 40; // Too few keywords
  } else if (keywordDensity < 0.03) {
    score = 70; // Below optimal
  } else if (keywordDensity <= 0.06) {
    score = 100; // Optimal range
  } else if (keywordDensity <= 0.08) {
    score = 80; // Above optimal but still good
  } else {
    score = 60; // Too many keywords, possible keyword stuffing
  }
  
  return { score, topKeywords: sortedKeywords };
}

/**
 * Generate key resume highlights based on matched skills
 */
function generateKeyHighlights(
  resumeText: string,
  matchedSkills: string[],
  jobTitle: string
): string[] {
  const highlights: string[] = [];
  
  // Extract experience highlights
  const experienceRegex = new RegExp(`(achieve|accomplish|lead|manage|develop|create|implement).*?(${matchedSkills.join('|')})`, 'gi');
  const experienceMatches = resumeText.match(experienceRegex) || [];
  
  for (const match of experienceMatches.slice(0, 3)) {
    if (match.length > 10 && match.length < 100) {
      highlights.push(match.trim());
    }
  }
  
  // Add job title relevance
  const jobTitleWords = jobTitle.toLowerCase().split(/\s+/);
  const jobTitleRegex = new RegExp(`\\b(${jobTitleWords.join('|')})\\b`, 'gi');
  if (jobTitleRegex.test(resumeText)) {
    highlights.push(`Resume contains direct references to the ${jobTitle} position`);
  }
  
  // Add skills match percentage
  const skillMatchPercentage = Math.round((matchedSkills.length / (matchedSkills.length + 5)) * 100);
  highlights.push(`Matched ${matchedSkills.length} key skills (${skillMatchPercentage}% of requirements)`);
  
  // If we don't have enough highlights, add generic ones
  while (highlights.length < 3) {
    highlights.push('Resume contains relevant experience for the position');
    break;
  }
  
  return highlights;
}

/**
 * Generate improvement areas based on missing skills and formatting issues
 */
function generateImprovementAreas(
  missingSkills: string[],
  formattingIssues: string[]
): string[] {
  const improvements: string[] = [];
  
  // Add missing skills
  if (missingSkills.length > 0) {
    improvements.push(`Add experience with ${missingSkills.slice(0, 3).join(', ')}`);
  }
  
  // Add formatting issues
  improvements.push(...formattingIssues.slice(0, 2));
  
  // Add generic improvements if needed
  if (improvements.length < 3) {
    improvements.push('Quantify achievements with metrics and results');
  }
  
  return improvements;
}

/**
 * Calculate the overall ATS score based on individual component scores
 */
function calculateOverallScore(scores: {
  skillMatchPercentage: number;
  formattingScore: number;
  keywordScore: number;
}): number {
  // Weights for different components
  const weights = {
    skillMatch: 0.6,      // 60% of score based on skill matches
    formatting: 0.2,      // 20% of score based on formatting
    keywords: 0.2         // 20% of score based on keyword density
  };
  
  // Calculate weighted score
  const weightedScore =
    (scores.skillMatchPercentage * 100) * weights.skillMatch +
    scores.formattingScore * weights.formatting +
    scores.keywordScore * weights.keywords;
  
  // Round to nearest whole number
  return Math.round(weightedScore);
} 