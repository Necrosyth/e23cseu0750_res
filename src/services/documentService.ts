import { getGeminiApiKey, getGeminiModel } from './geminiClient';
import { wrapUserContent } from '@/utils/sanitizer';

/**
 * Extracts job requirements from a document using Gemini AI
 * @param documentText The text content of the document
 * @returns A list of extracted job requirements
 */
export async function extractJobRequirementsFromDocument(documentText: string): Promise<string[]> {
  try {
    // Initialize Gemini API - Check if we're in browser or Node.js environment
    const API_KEY = getGeminiApiKey();

    // Debug logging to check if the API key is being accessed correctly
    console.log('API key detected for document service:', API_KEY ? 'Yes (length: ' + API_KEY.length + ')' : 'No');

    if (!API_KEY) {
      console.log('No Gemini API key found. Using mock service as fallback.');
      return mockExtractRequirements(documentText);
    }

    const model = getGeminiModel({
      generationConfig: {
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 1024,
      },
    });
    if (!model) {
      return mockExtractRequirements(documentText);
    }

    // Create a prompt for extracting job requirements
    const prompt = `
      You are an expert at extracting job requirements from documents.

      Analyze the following document text and extract a list of key job requirements.
      Focus on required skills, experience, qualifications, and responsibilities.

      Format your response as a JSON array of strings, with each string representing a single requirement.
      Be concise and specific, and aim to extract between 5-10 key requirements.

      Document text:
      ${wrapUserContent(documentText)}
    `;

    // Get response from Gemini
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse the response as JSON
    try {
      // Look for JSON array in the response
      const jsonMatch = text.match(/\[[\s\S]*\]/);

      if (jsonMatch) {
        const requirements = JSON.parse(jsonMatch[0]);
        return Array.isArray(requirements) ? requirements : [];
      }

      // If no JSON array found, fall back to simpler parsing by splitting on newlines
      const lines = text.split('\n').filter(line =>
        line.trim().length > 0 &&
        !line.includes('```') &&
        !line.toLowerCase().includes('requirements:')
      );

      return lines.map(line => line.replace(/^[0-9\-\.\*\+]+\s*/, '').trim());
    } catch (parseError) {
      console.error('Error parsing requirements from Gemini response:', parseError);
      // Fall back to mock service
      return mockExtractRequirements(documentText);
    }
  } catch (error) {
    console.error('Error in job requirements extraction:', error);
    // Fall back to mock service
    return mockExtractRequirements(documentText);
  }
}

/**
 * Extracts job requirements from a website using Gemini AI
 * @param websiteContent The text content scraped from the website
 * @returns A list of extracted job requirements
 */
export async function extractJobRequirementsFromWebsite(websiteContent: string): Promise<string[]> {
  // The implementation is similar to document extraction, with a slightly modified prompt
  try {
    // Initialize Gemini API - Check if we're in browser or Node.js environment
    const API_KEY = getGeminiApiKey();

    // Debug logging to check if the API key is being accessed correctly
    console.log('API key detected for website service:', API_KEY ? 'Yes (length: ' + API_KEY.length + ')' : 'No');

    if (!API_KEY) {
      console.log('No Gemini API key found. Using mock service as fallback.');
      return mockExtractRequirements(websiteContent);
    }

    const model = getGeminiModel({
      generationConfig: {
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 1024,
      },
    });
    if (!model) {
      return mockExtractRequirements(websiteContent);
    }

    // Create a prompt for extracting job requirements from a website
    const prompt = `
      You are an expert at extracting job requirements from job listings.

      Analyze the following content from a job listing website and extract a list of key job requirements.
      Focus on required skills, experience, qualifications, and responsibilities.

      Format your response as a JSON array of strings, with each string representing a single requirement.
      Be concise and specific, and aim to extract between 5-10 key requirements.

      Website content:
      ${wrapUserContent(websiteContent)}
    `;

    // Get response from Gemini
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse the response as JSON
    try {
      // Look for JSON array in the response
      const jsonMatch = text.match(/\[[\s\S]*\]/);

      if (jsonMatch) {
        const requirements = JSON.parse(jsonMatch[0]);
        return Array.isArray(requirements) ? requirements : [];
      }

      // If no JSON array found, fall back to simpler parsing
      const lines = text.split('\n').filter(line =>
        line.trim().length > 0 &&
        !line.includes('```') &&
        !line.toLowerCase().includes('requirements:')
      );

      return lines.map(line => line.replace(/^[0-9\-\.\*\+]+\s*/, '').trim());
    } catch (parseError) {
      console.error('Error parsing requirements from Gemini response:', parseError);
      // Fall back to mock service
      return mockExtractRequirements(websiteContent);
    }
  } catch (error) {
    console.error('Error in job requirements extraction:', error);
    // Fall back to mock service
    return mockExtractRequirements(websiteContent);
  }
}

/**
 * Mock service for extracting job requirements when Gemini API is not available
 * @param content The text content to analyze
 * @returns A list of extracted job requirements
 */
export function mockExtractRequirements(content: string): string[] {
  console.log('Using mock requirements extraction service');

  // Extract sentences that might be requirements
  const sentences = content.split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 15 && s.length < 150);

  // Look for sentences that look like requirements
  const potentialRequirements = sentences.filter(s => {
    const lower = s.toLowerCase();
    return (
      (lower.includes('experience') ||
       lower.includes('skill') ||
       lower.includes('knowledge') ||
       lower.includes('ability') ||
       lower.includes('proficiency') ||
       lower.includes('familiar') ||
       lower.includes('understand') ||
       lower.includes('year') ||
       lower.includes('degree') ||
       lower.includes('qualification') ||
       lower.includes('required')) &&
      !lower.includes('optional') &&
      !lower.includes('nice to have')
    );
  });

  // Return up to 5 requirements
  return potentialRequirements.slice(0, 5);
}
