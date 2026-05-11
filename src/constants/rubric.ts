import type { DimensionId } from '@/types/Screening';

export const RUBRIC: {
  id: DimensionId;
  label: string;
  weight: number;
  weightLabel: string;
  descriptors: Record<number, string>;
}[] = [
  {
    id: 'skillsMatch',
    label: 'Skills Match',
    weight: 0.3,
    weightLabel: '30%',
    descriptors: {
      0: '< 30% skills match',
      5: '50-70% skills match',
      10: '> 85% skills match'
    }
  },
  {
    id: 'experienceRelevance',
    label: 'Experience Relevance',
    weight: 0.25,
    weightLabel: '25%',
    descriptors: {
      0: 'Unrelated domain',
      5: 'Adjacent domain',
      10: 'Exact domain and seniority'
    }
  },
  {
    id: 'educationCerts',
    label: 'Education and Certs',
    weight: 0.15,
    weightLabel: '15%',
    descriptors: {
      0: 'Does not meet minimum',
      5: 'Meets minimum',
      10: 'Exceeds plus extra certs'
    }
  },
  {
    id: 'projectPortfolio',
    label: 'Project and Portfolio',
    weight: 0.2,
    weightLabel: '20%',
    descriptors: {
      0: 'No evidence',
      5: '1-2 generic projects',
      10: 'Strong relevant portfolio'
    }
  },
  {
    id: 'communicationQuality',
    label: 'Communication Quality',
    weight: 0.1,
    weightLabel: '10%',
    descriptors: {
      0: 'Poor structure or grammar',
      5: 'Adequate clarity',
      10: 'Crisp, structured, impactful'
    }
  }
];

export const calcWeightedTotal = (dimensions: Record<DimensionId, { score: number }>) =>
  RUBRIC.reduce((sum, dim) => sum + (dimensions[dim.id]?.score || 0) * dim.weight, 0) * 10;
