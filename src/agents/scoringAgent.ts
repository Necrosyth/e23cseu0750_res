import { callGemini, parseJSON } from './geminiClient';
import { validateScoreOutput } from '@/utils/sanitizer';
import { calcWeightedTotal } from '@/constants/rubric';
import type { CandidateProfile, JdRequirements, ScoreResult } from '@/types/Screening';

const buildPrompt = (jdRequirements: JdRequirements, candidateProfile: CandidateProfile) => `You are an expert HR scoring agent. Score this candidate against the job requirements on 5 dimensions.

JD Requirements: ${JSON.stringify(jdRequirements)}
Candidate Profile: ${JSON.stringify(candidateProfile)}

Return ONLY valid JSON (scores 0-10, no markdown):
{
  "candidateName": "",
  "dimensions": {
    "skillsMatch": { "score": 0, "justification": "", "evidence": "" },
    "experienceRelevance": { "score": 0, "justification": "", "evidence": "" },
    "educationCerts": { "score": 0, "justification": "", "evidence": "" },
    "projectPortfolio": { "score": 0, "justification": "", "evidence": "" },
    "communicationQuality": { "score": 0, "justification": "", "evidence": "" }
  },
  "weightedTotal": 0,
  "recommendation": "strong_hire|hire|maybe|no_hire",
  "topStrengths": [],
  "keyGaps": [],
  "summaryNarrative": ""
}

Weights: skillsMatch=30%, experienceRelevance=25%, projectPortfolio=20%, educationCerts=15%, communicationQuality=10%
Calculate weightedTotal = (skillsMatch*0.3 + experienceRelevance*0.25 + projectPortfolio*0.2 + educationCerts*0.15 + communicationQuality*0.1) * 10`;

const normalizeScore = (value: any): ScoreResult => {
  const safe = value || {};
  const dimensions = safe.dimensions || {};
  const normalized: ScoreResult = {
    candidateName: String(safe.candidateName || ''),
    dimensions: {
      skillsMatch: dimensions.skillsMatch || { score: 0, justification: '', evidence: '' },
      experienceRelevance: dimensions.experienceRelevance || { score: 0, justification: '', evidence: '' },
      educationCerts: dimensions.educationCerts || { score: 0, justification: '', evidence: '' },
      projectPortfolio: dimensions.projectPortfolio || { score: 0, justification: '', evidence: '' },
      communicationQuality: dimensions.communicationQuality || { score: 0, justification: '', evidence: '' }
    },
    weightedTotal: Number(safe.weightedTotal || 0),
    recommendation: safe.recommendation || 'maybe',
    topStrengths: Array.isArray(safe.topStrengths) ? safe.topStrengths : [],
    keyGaps: Array.isArray(safe.keyGaps) ? safe.keyGaps : [],
    summaryNarrative: String(safe.summaryNarrative || '')
  };

  normalized.weightedTotal = calcWeightedTotal(normalized.dimensions);
  return normalized;
};

export const scoreCandidate = async (
  jdRequirements: JdRequirements,
  candidateProfile: CandidateProfile,
  onStream?: (chunk: string) => void
): Promise<ScoreResult> => {
  const response = await callGemini(buildPrompt(jdRequirements, candidateProfile), onStream);
  const parsed = parseJSON(response);
  validateScoreOutput(parsed);
  return normalizeScore(parsed);
};
