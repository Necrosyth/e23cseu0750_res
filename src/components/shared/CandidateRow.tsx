import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Candidate, ScoreResult } from '@/types/Screening';

const recommendationLabels: Record<string, string> = {
  strong_hire: 'Strong Hire',
  hire: 'Hire',
  maybe: 'Maybe',
  no_hire: 'No Hire'
};

const recommendationStyles: Record<string, string> = {
  strong_hire: 'bg-emerald-100 text-emerald-700',
  hire: 'bg-blue-100 text-blue-700',
  maybe: 'bg-amber-100 text-amber-700',
  no_hire: 'bg-rose-100 text-rose-700'
};

type CandidateRowProps = {
  candidate: Candidate;
  index: number;
  effectiveDimensions: ScoreResult['dimensions'];
  effectiveTotal: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onOverride: () => void;
};

const CandidateRow = ({
  candidate,
  index,
  effectiveDimensions,
  effectiveTotal,
  isExpanded,
  onToggleExpand,
  onOverride
}: CandidateRowProps) => {
  const name = candidate.parsedProfile?.name || candidate.fileName || `Candidate ${index + 1}`;
  const recommendation = candidate.score?.recommendation || 'maybe';

  const rowTone = effectiveTotal >= 75
    ? 'border-emerald-200 bg-emerald-50/40'
    : effectiveTotal >= 50
    ? 'border-amber-200 bg-amber-50/40'
    : 'border-rose-200 bg-rose-50/40';

  return (
    <div className={`border rounded-xl ${rowTone}`}>
      <div className="grid grid-cols-12 gap-2 items-center px-4 py-3 text-sm text-blue-900">
        <div className="col-span-1 font-semibold">{index + 1}</div>
        <div className="col-span-2 font-semibold">{name}</div>
        <div className="col-span-2">
          <Badge className={recommendationStyles[recommendation]}>
            {recommendationLabels[recommendation] || recommendation}
          </Badge>
        </div>
        <div className="col-span-1 text-center">{effectiveDimensions.skillsMatch.score}</div>
        <div className="col-span-1 text-center">{effectiveDimensions.experienceRelevance.score}</div>
        <div className="col-span-1 text-center">{effectiveDimensions.educationCerts.score}</div>
        <div className="col-span-1 text-center">{effectiveDimensions.projectPortfolio.score}</div>
        <div className="col-span-1 text-center">{effectiveDimensions.communicationQuality.score}</div>
        <div className="col-span-1 text-center font-semibold">{effectiveTotal.toFixed(1)}</div>
        <div className="col-span-1 flex items-center justify-end gap-2">
          <Button size="sm" variant="outline" onClick={onToggleExpand}>
            {isExpanded ? 'Hide' : 'View'}
          </Button>
          <Button size="sm" onClick={onOverride}>
            Override
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CandidateRow;
