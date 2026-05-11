// Shared types for Resume data between frontend and backend

// Base Resume type
export interface Resume {
  id?: string;
  title: string;
  data: ResumeData;
  originalFileContent?: string;
  originalFileName?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

// Resume data (represents the Gemini API response structure)
export interface ResumeData {
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchedSkillsWeightage?: {
    skill: string;
    weightage: number;
    reason: string;
  }[];
  missingSkillsWeightage?: {
    skill: string;
    weightage: number;
    reason: string;
  }[];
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
  // Store the original resume text for future comparisons
  originalText?: string;
  // Store the original file content (raw JSON/text) for bulk comparisons
  originalFileContent?: string;
  jobTitle?: string;
  jobType?: string;
}

// Resume list item (used for history display)
export interface ResumeListItem {
  id: string;
  title: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// Resume creation payload
export interface CreateResumePayload {
  title: string;
  data: ResumeData;
  originalFileContent?: string;
  originalFileName?: string;
}

// Resume update payload
export interface UpdateResumePayload {
  title?: string;
  data?: ResumeData;
  originalFileContent?: string;
  originalFileName?: string;
}

// Authentication types
export interface AuthUser {
  id: string;
  email: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials extends LoginCredentials {
  confirmPassword?: string;
}

export interface AuthResponse {
  user: AuthUser;
  message: string;
}