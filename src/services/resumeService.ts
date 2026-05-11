import { CreateResumePayload, Resume, ResumeData, ResumeListItem, UpdateResumePayload } from '../types/Resume';

// Base URL for API
const API_URL = '/api';

// Create a new resume
export const createResume = async (payload: CreateResumePayload): Promise<Resume> => {
  const response = await fetch(`${API_URL}/resumes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include cookies in request
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to create resume');
  }

  const data = await response.json();
  return data.resume;
};

// Get all resumes
export const getResumes = async (): Promise<ResumeListItem[]> => {
  const response = await fetch(`${API_URL}/resumes`, {
    credentials: 'include', // Include cookies in request
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to get resumes');
  }

  const data = await response.json();
  return data.resumes;
};

// Get a specific resume
export const getResume = async (id: string): Promise<Resume> => {
  const response = await fetch(`${API_URL}/resumes/${id}`, {
    credentials: 'include', // Include cookies in request
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to get resume');
  }

  const data = await response.json();
  return data.resume;
};

// Update a resume
export const updateResume = async (id: string, payload: UpdateResumePayload): Promise<Resume> => {
  const response = await fetch(`${API_URL}/resumes/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include cookies in request
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to update resume');
  }

  const data = await response.json();
  return data.resume;
};

// Delete a resume
export const deleteResume = async (id: string): Promise<void> => {
  const response = await fetch(`${API_URL}/resumes/${id}`, {
    method: 'DELETE',
    credentials: 'include', // Include cookies in request
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to delete resume');
  }
};

// Save Gemini analysis as a resume
export const saveGeminiAnalysis = async (title: string, data: ResumeData, originalFileContent?: string, originalFileName?: string): Promise<Resume> => {
  return createResume({ title, data, originalFileContent, originalFileName });
};

// Save resume analysis with custom title (for user-defined names)
export const saveResumeAnalysis = async (
  title: string,
  data: ResumeData,
  originalFileContent?: string,
  originalFileName?: string
): Promise<Resume> => {
  return createResume({ title, data, originalFileContent, originalFileName });
};

// Compare all resumes against job requirements with progress tracking
export const compareAllResumes = async (
  jobTitle: string,
  requirements: string[],
  difficultyLevel: 'basic' | 'intermediate' | 'advanced' = 'intermediate',
  jobType: string = 'tech',
  onProgress?: (current: number, total: number, currentResume: string) => void
): Promise<{ resumeId: string; title: string; analysis: ResumeData }[]> => {
  try {
    // Get all resumes
    const resumes = await getResumes();

    if (resumes.length === 0) {
      throw new Error('No resumes found in your account. Please upload and analyze some resumes first.');
    }

    console.log(`Found ${resumes.length} resumes to compare against job: ${jobTitle}`);

    // Import the geminiService for analysis
    const { analyzeResume } = await import('./geminiService');

    const results: { resumeId: string; title: string; analysis: ResumeData }[] = [];

    // Process resumes one by one to provide progress updates
    for (let i = 0; i < resumes.length; i++) {
      const resume = resumes[i];

      try {
        // Report progress
        if (onProgress) {
          onProgress(i + 1, resumes.length, resume.title);
        }

        console.log(`Processing resume ${i + 1}/${resumes.length}: ${resume.title}`);

        // Get the full resume with data
        const fullResume = await getResume(resume.id);

        // Try to get the original text from the stored data
        let resumeText = '';

        // First priority: Use the stored original file content (new field)
        if (fullResume.originalFileContent) {
          resumeText = fullResume.originalFileContent;
          console.log(`Using stored original file content for resume: ${resume.title}`);
        } else if (fullResume.data && fullResume.data.originalFileContent) {
          // Check if it's stored in the data object
          resumeText = fullResume.data.originalFileContent;
          console.log(`Using original file content from data for resume: ${resume.title}`);
        } else if (fullResume.data && fullResume.data.originalText) {
          // Fallback to the stored original text
          resumeText = fullResume.data.originalText;
          console.log(`Using stored original text for resume: ${resume.title}`);
        } else if (fullResume.data && fullResume.data.extractedInfo && fullResume.data.extractedInfo.rawText) {
          // Fallback to extractedInfo.rawText if available
          resumeText = fullResume.data.extractedInfo.rawText as string;
          console.log(`Using extractedInfo.rawText for resume: ${resume.title}`);
        } else {
          // If no original text is stored, we can't properly compare this resume
          console.warn(`No original text found for resume: ${resume.title}. Skipping this resume.`);
          continue;
        }

        // Validate that we have meaningful text
        if (!resumeText || resumeText.trim().length < 50) {
          console.warn(`Resume text too short for meaningful analysis: ${resume.title}. Skipping.`);
          continue;
        }

        // Analyze the resume against the job requirements
        const analysis = await analyzeResume(
          resumeText,
          jobTitle,
          requirements,
          difficultyLevel,
          jobType
        );

        results.push({
          resumeId: resume.id,
          title: resume.title,
          analysis
        });

        console.log(`Successfully analyzed resume: ${resume.title} (${analysis.matchPercentage}% match)`);

      } catch (resumeError) {
        console.error(`Error analyzing resume ${resume.title}:`, resumeError);
        // Continue with other resumes even if one fails
        continue;
      }
    }

    if (results.length === 0) {
      throw new Error('No resumes could be analyzed. This might be because your saved resumes don\'t contain the original text needed for comparison. Please upload and analyze new resumes to use this feature.');
    }

    // Sort results by match percentage (highest first)
    results.sort((a, b) => b.analysis.matchPercentage - a.analysis.matchPercentage);

    console.log(`Successfully compared ${results.length} resumes. Best match: ${results[0]?.analysis.matchPercentage}%`);

    return results;
  } catch (error) {
    console.error('Error comparing all resumes:', error);
    throw error;
  }
};