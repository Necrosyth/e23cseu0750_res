// Chatbot service for interacting with Gemini API about resume analysis
import { GenerationConfig } from '@google/generative-ai';
import { ResumeData } from '@/types/Resume';
import { getGeminiApiKey, getGeminiModel } from './geminiClient';
import { wrapUserContent } from '@/utils/sanitizer';

// Constants for better prompt engineering
const SYSTEM_INSTRUCTIONS = `You are TalentMatchAI's Resume Assistant, an expert chatbot specializing in explaining resume analysis results.

Your purpose is to:
1. Answer questions about the resume analysis in a helpful, concise manner
2. Explain the match percentage, matched skills, missing skills, and other analysis details
3. Provide insights about the candidate's fit for the job based on the analysis
4. Suggest ways the candidate could improve their resume or skills for better job matching

FORMATTING REQUIREMENTS:
- ALWAYS use bullet points for your responses (use standard • bullets)
- START each bullet point directly with content, DO NOT start with any special characters
- Keep responses SHORT and CONCISE (3-5 bullet points maximum)
- Focus only on the most relevant information
- Avoid lengthy explanations and unnecessary details
- NEVER use (*) or any special markers at the beginning of lines

Your responses should be:
- Clear: Use simple language to explain complex concepts
- Specific: Reference the actual data from the resume analysis
- Direct: Get straight to the point without unnecessary text
- Professional: Maintain a helpful but efficient tone
`;

/**
 * Ask Gemini about multiple resume comparisons
 * @param question The user's question
 * @param comparisonResults Array of resume comparison results
 * @param jobTitle The job title being analyzed for
 * @returns The AI response
 */
export async function askGeminiAboutComparison(
  question: string,
  comparisonResults: { resumeId: string; title: string; analysis: ResumeData }[],
  jobTitle: string
): Promise<string> {
  try {
    // Initialize Gemini API
    const API_KEY = getGeminiApiKey();

    if (!API_KEY) {
      console.error('No Gemini API key found. Using mock service as fallback.');
      return useMockComparisonChatbotService(question, comparisonResults, jobTitle);
    }

    const generationConfig: GenerationConfig = {
      temperature: 0.4,
      topP: 0.8,
      topK: 40,
      maxOutputTokens: 512,
    };

    const model = getGeminiModel({
      generationConfig,
    });
    if (!model) {
      return useMockComparisonChatbotService(question, comparisonResults, jobTitle);
    }

    // Create a comprehensive prompt with all resume comparison data
    const resumesSummary = comparisonResults
      .sort((a, b) => b.analysis.matchPercentage - a.analysis.matchPercentage)
      .map((result, index) => {
        // Calculate weighted match score with more emphasis on matched skills
        const skillWeight = 0.6; // 60% weight on skills
        const otherFactorsWeight = 0.4; // 40% weight on other factors
        
        const skillMatchScore = result.analysis.matchedSkills.length / 
          (result.analysis.matchedSkills.length + result.analysis.missingSkills.length) * 100;
        
        const weightedScore = (
          skillMatchScore * skillWeight + 
          result.analysis.matchPercentage * otherFactorsWeight
        ).toFixed(1);
        
        return `
Resume ${index + 1}: "${result.title}"
- Match Score: ${result.analysis.matchPercentage}% (Weighted: ${weightedScore}%)
- Matched Skills: ${result.analysis.matchedSkills.join(', ')}
- Missing Skills: ${result.analysis.missingSkills.join(', ')}
- Key Strengths: ${result.analysis.keyStrengths.join(', ')}
- Salary Range: ${result.analysis.salarySuggestion.min} - ${result.analysis.salarySuggestion.max} ${result.analysis.salarySuggestion.currency}
- Skill Match Ratio: ${result.analysis.matchedSkills.length}/${result.analysis.matchedSkills.length + result.analysis.missingSkills.length}`;
      })
      .join('\n');

    const prompt = `${SYSTEM_INSTRUCTIONS}

You are now analyzing MULTIPLE RESUMES for comparison. Provide insights about which resumes are best suited for the position.

### Job Position: ${jobTitle}

### Resume Comparison Results (${comparisonResults.length} resumes):
${resumesSummary}

### User Question: ${wrapUserContent(question)}

Provide a CONCISE response using BULLET POINTS ONLY (with standard • bullets). Focus on:
- Ranking resumes by suitability using both the original and weighted match scores
- Highlighting the best candidates with specific reasons why they're suitable
- Comparing key strengths and skill gaps across resumes
- Recommending the top 1-3 choices for the position with clear justification

REMEMBER: NEVER start lines with (*) or any special characters. Start each bullet point directly with the content.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return text;
  } catch (error) {
    console.error('Error in askGeminiAboutComparison:', error);
    return 'Sorry, I encountered an error while processing your question about the resume comparison. Please try again later.';
  }
}

/**
 * Ask Gemini about the resume analysis
 * @param question The user's question
 * @param resumeData The resume analysis data
 * @param jobTitle The job title being analyzed for
 * @returns The AI response
 */
export async function askGeminiAboutResume(
  question: string,
  resumeData: ResumeData,
  jobTitle: string
): Promise<string> {
  try {
    // Initialize Gemini API - Check if we're in browser or Node.js environment
    const API_KEY = getGeminiApiKey();

    // Debug logging to check if the API key is being accessed correctly
    console.log('API key detected:', API_KEY ? 'Yes (length: ' + API_KEY.length + ')' : 'No');

    if (!API_KEY) {
      console.error('No Gemini API key found. Using mock service as fallback.');
      return useMockChatbotService(question, resumeData, jobTitle);
    }

    // Create a more tailored generation config for better results
    const generationConfig: GenerationConfig = {
      temperature: 0.4, // Lower temperature for more concise, focused responses
      topP: 0.8,
      topK: 40,
      maxOutputTokens: 512, // Reduced token limit to encourage brevity
    };

    // Get the generative model
    const model = getGeminiModel({
      generationConfig,
    });
    if (!model) {
      return useMockChatbotService(question, resumeData, jobTitle);
    }

    // Create a structured prompt with the resume data and user question
    const prompt = `${SYSTEM_INSTRUCTIONS}

### Job Position: ${jobTitle}

### Resume Analysis Data:
- Match Percentage: ${resumeData.matchPercentage}%
- Matched Skills: ${resumeData.matchedSkills.join(', ')}
- Missing Skills: ${resumeData.missingSkills.join(', ')}
- Key Strengths: ${resumeData.keyStrengths.join(', ')}
- Salary Suggestion: ${resumeData.salarySuggestion.min} - ${resumeData.salarySuggestion.max} ${resumeData.salarySuggestion.currency}
- Skill Match Ratio: ${resumeData.matchedSkills.length}/${resumeData.matchedSkills.length + resumeData.missingSkills.length}
- AI Insights: ${resumeData.aiInsights}

### User Question: ${wrapUserContent(question)}

Provide a CONCISE response using BULLET POINTS ONLY (with standard • bullets). Keep your answer brief and focused on the most important information.

REMEMBER: NEVER start lines with (*) or any special characters. Start each bullet point directly with the content.`;

    // Generate content
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return text;
  } catch (error) {
    console.error('Error in askGeminiAboutResume:', error);
    return 'Sorry, I encountered an error while processing your question. Please try again later.';
  }
}

/**
 * Mock chatbot service for when Gemini API is not available
 */
function useMockChatbotService(question: string, resumeData: ResumeData, jobTitle: string): string {
  console.log('Using mock chatbot service');
  console.log('Question:', question);
  console.log('Resume data:', resumeData);
  console.log('Job title:', jobTitle);

  // Simple keyword matching for mock responses
  const questionLower = question.toLowerCase();

  if (questionLower.includes('match') && questionLower.includes('percentage')) {
    return `• Match score: ${resumeData.matchPercentage}% for ${jobTitle} position
• Based on alignment between candidate skills and job requirements`;
  }

  if (questionLower.includes('matched') && questionLower.includes('skills')) {
    return `• Matched skills for ${jobTitle} position:
• ${resumeData.matchedSkills.join('\n• ')}`;
  }

  if (questionLower.includes('missing') && questionLower.includes('skills')) {
    return `• Missing skills for ${jobTitle} position:
• ${resumeData.missingSkills.join('\n• ')}
• Acquiring these skills would improve match percentage`;
  }

  if (questionLower.includes('strength') || questionLower.includes('strengths')) {
    return `• Key strengths for ${jobTitle} position:
• ${resumeData.keyStrengths.join('\n• ')}`;
  }

  if (questionLower.includes('salary')) {
    return `• Suggested salary: ${resumeData.salarySuggestion.min} - ${resumeData.salarySuggestion.max} ${resumeData.salarySuggestion.currency}
• Based on candidate's skills and experience`;
  }

  if (questionLower.includes('improve') || questionLower.includes('better')) {
    return `• Focus on developing: ${resumeData.missingSkills.join(', ')}
• Highlight existing skills: ${resumeData.matchedSkills.slice(0, 3).join(', ')}
• Consider certifications in missing skill areas`;
  }

  // Default response
  return `• I can help with the ${jobTitle} position resume analysis
• Ask about: match percentage, matched skills, missing skills
• Also available: key strengths, salary suggestions, improvement tips`;

}

/**
 * Mock comparison chatbot service for when Gemini API is not available
 */
function useMockComparisonChatbotService(
  question: string,
  comparisonResults: { resumeId: string; title: string; analysis: ResumeData }[],
  jobTitle: string
): string {
  console.log('Using mock comparison chatbot service');
  console.log('Question:', question);
  console.log('Comparison results:', comparisonResults);
  console.log('Job title:', jobTitle);

  const questionLower = question.toLowerCase();
  const sortedResults = comparisonResults.sort((a, b) => b.analysis.matchPercentage - a.analysis.matchPercentage);

  if (questionLower.includes('best') || questionLower.includes('top') || questionLower.includes('recommend')) {
    const topResume = sortedResults[0];
    return `• Top recommendation: "${topResume.title}" (${topResume.analysis.matchPercentage}% match)
• Key strengths: ${topResume.analysis.keyStrengths.slice(0, 3).join(', ')}
• Strong skills: ${topResume.analysis.matchedSkills.slice(0, 3).join(', ')}`;
  }

  if (questionLower.includes('rank') || questionLower.includes('order') || questionLower.includes('compare')) {
    return `• Resume ranking for ${jobTitle}:
${sortedResults.slice(0, 3).map((result, index) =>
  `• ${index + 1}. "${result.title}" - ${result.analysis.matchPercentage}% match`
).join('\n')}`;
  }

  if (questionLower.includes('worst') || questionLower.includes('lowest') || questionLower.includes('bottom')) {
    const worstResume = sortedResults[sortedResults.length - 1];
    return `• Lowest match: "${worstResume.title}" (${worstResume.analysis.matchPercentage}% match)
• Missing skills: ${worstResume.analysis.missingSkills.slice(0, 3).join(', ')}
• Needs improvement in these areas`;
  }

  if (questionLower.includes('skill') && questionLower.includes('gap')) {
    const allMissingSkills = [...new Set(comparisonResults.flatMap(r => r.analysis.missingSkills))];
    return `• Common skill gaps across resumes:
• ${allMissingSkills.slice(0, 5).join('\n• ')}
• Consider candidates who can develop these skills`;
  }

  if (questionLower.includes('salary') || questionLower.includes('cost')) {
    const avgSalary = comparisonResults.reduce((sum, r) => sum + r.analysis.salarySuggestion.min, 0) / comparisonResults.length;
    return `• Average salary expectation: $${Math.round(avgSalary).toLocaleString()}
• Range varies based on candidate experience and skills
• Top candidates may command higher salaries`;
  }

  // Default response
  return `• I can help compare ${comparisonResults.length} resumes for the ${jobTitle} position
• Ask about: best candidates, rankings, skill gaps, salary expectations
• Available insights: top recommendations, comparison analysis`;
}
