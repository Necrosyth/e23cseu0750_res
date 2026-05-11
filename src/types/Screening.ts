export type SeniorityLevel = 'junior' | 'mid' | 'senior' | 'lead' | 'director';

export type DimensionId =
  | 'skillsMatch'
  | 'experienceRelevance'
  | 'educationCerts'
  | 'projectPortfolio'
  | 'communicationQuality';

export type JdRequirements = {
  jobTitle: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  educationRequirement: string;
  certifications: string[];
  domainKeywords: string[];
  seniorityLevel: SeniorityLevel;
  responsibilities: string[];
};

export type CandidateProfile = {
  name: string;
  email: string;
  phone: string;
  currentTitle: string;
  totalExperienceYears: number;
  skills: string[];
  workHistory: { company: string; role: string; duration: string; domain: string; highlights: string[] }[];
  education: { degree: string; institution: string; year: number }[];
  certifications: string[];
  projects: { name: string; description: string; technologies: string[] }[];
  communicationSample: string;
};

export type ScoreDimension = {
  score: number;
  justification: string;
  evidence: string;
};

export type ScoreResult = {
  candidateName: string;
  dimensions: Record<DimensionId, ScoreDimension>;
  weightedTotal: number;
  recommendation: 'strong_hire' | 'hire' | 'maybe' | 'no_hire';
  topStrengths: string[];
  keyGaps: string[];
  summaryNarrative: string;
};

export type CandidateStatus = 'pending' | 'parsing' | 'scoring' | 'done' | 'error' | 'cancelled';

export type Candidate = {
  id: string;
  sourceType: 'resume' | 'linkedin';
  fileName?: string;
  rawText: string;
  previewText: string;
  parsedProfile?: CandidateProfile;
  score?: ScoreResult;
  status: CandidateStatus;
  error?: string;
  overrides?: Record<DimensionId, OverrideEntry>;
};

export type OverrideEntry = {
  candidateId: string;
  candidateName: string;
  dimension: DimensionId;
  originalScore: number;
  newScore: number;
  reason: string;
  timestamp: string;
  hrUser: string;
};

export type ReportData = {
  jobTitle: string;
  jdRequirements: JdRequirements | null;
  candidates: Candidate[];
  overrideLog: OverrideEntry[];
  reportSummary: string;
  model: string;
  agentFramework: string;
  generatedAt: string;
};
