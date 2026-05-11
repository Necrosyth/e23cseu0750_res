import { callGemini, parseJSON } from './geminiClient';
import { sanitizeInput } from '@/utils/sanitizer';
import type { JdRequirements } from '@/types/Screening';

const buildPrompt = (jdText: string) => `You are a precise HR data extraction agent. Extract structured requirements from this Job Description.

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
${jdText}`;

const normalizeJd = (value: any): JdRequirements => ({
  jobTitle: String(value?.jobTitle || ''),
  requiredSkills: Array.isArray(value?.requiredSkills) ? value.requiredSkills : [],
  preferredSkills: Array.isArray(value?.preferredSkills) ? value.preferredSkills : [],
  minExperienceYears: Number(value?.minExperienceYears || 0),
  educationRequirement: String(value?.educationRequirement || ''),
  certifications: Array.isArray(value?.certifications) ? value.certifications : [],
  domainKeywords: Array.isArray(value?.domainKeywords) ? value.domainKeywords : [],
  seniorityLevel: (value?.seniorityLevel || 'mid') as JdRequirements['seniorityLevel'],
  responsibilities: Array.isArray(value?.responsibilities) ? value.responsibilities : []
});

export const parseJdRequirements = async (
  jdText: string,
  onStream?: (chunk: string) => void
): Promise<JdRequirements> => {
  const safeText = sanitizeInput(jdText);
  const response = await callGemini(buildPrompt(safeText), onStream);
  const parsed = parseJSON(response);
  return normalizeJd(parsed);
};
