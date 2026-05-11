import { callGemini, parseJSON } from './geminiClient';
import { wrapUserContent } from '@/utils/sanitizer';
import type { CandidateProfile } from '@/types/Screening';

const buildPrompt = (resumeText: string) => `Extract a structured candidate profile from this resume or LinkedIn text.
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
  "communicationSample": ""
}

Resume text:
${wrapUserContent(resumeText)}`;

const normalizeProfile = (value: any): CandidateProfile => ({
  name: String(value?.name || ''),
  email: String(value?.email || ''),
  phone: String(value?.phone || ''),
  currentTitle: String(value?.currentTitle || ''),
  totalExperienceYears: Number(value?.totalExperienceYears || 0),
  skills: Array.isArray(value?.skills) ? value.skills : [],
  workHistory: Array.isArray(value?.workHistory) ? value.workHistory : [],
  education: Array.isArray(value?.education) ? value.education : [],
  certifications: Array.isArray(value?.certifications) ? value.certifications : [],
  projects: Array.isArray(value?.projects) ? value.projects : [],
  communicationSample: String(value?.communicationSample || '')
});

export const parseCandidateProfile = async (
  resumeText: string,
  onStream?: (chunk: string) => void
): Promise<CandidateProfile> => {
  const response = await callGemini(buildPrompt(resumeText), onStream);
  const parsed = parseJSON(response);
  return normalizeProfile(parsed);
};
