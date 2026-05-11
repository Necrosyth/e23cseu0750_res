import { callGemini } from './geminiClient';
import type { Candidate, JdRequirements } from '@/types/Screening';

const buildPrompt = (
  jdRequirements: JdRequirements,
  candidates: Candidate[]
) => `You are a reporting agent for an HR shortlisting workflow.

Summarize the top candidates and overall hiring outlook in clear, professional language.

Return plain text only, 4-6 sentences total.

Job Requirements: ${JSON.stringify(jdRequirements)}
Shortlist: ${JSON.stringify(
  candidates.map((candidate) => ({
    name: candidate.parsedProfile?.name || candidate.fileName || 'Candidate',
    title: candidate.parsedProfile?.currentTitle || '',
    score: candidate.score?.weightedTotal || 0,
    strengths: candidate.score?.topStrengths || [],
    gaps: candidate.score?.keyGaps || []
  }))
)}`;

export const generateReportSummary = async (
  jdRequirements: JdRequirements,
  candidates: Candidate[],
  onStream?: (chunk: string) => void
): Promise<string> => {
  if (candidates.length === 0) return '';
  return callGemini(buildPrompt(jdRequirements, candidates), onStream);
};
