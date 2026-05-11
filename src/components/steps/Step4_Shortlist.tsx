import { useMemo, useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAppContext } from '@/contexts/AppContext';
import { calcWeightedTotal } from '@/constants/rubric';
import { useDebounce } from '@/hooks/useDebounce';
import CandidateRow from '@/components/shared/CandidateRow';
import ScoreCard from '@/components/shared/ScoreCard';
import OverrideModal from '@/components/shared/OverrideModal';
import type { Candidate, DimensionId } from '@/types/Screening';

type Step4Props = {
  onNext: () => void;
};

const Step4_Shortlist = ({ onNext }: Step4Props) => {
  const { candidates, updateCandidate, addOverrideLog, overrideLog } = useAppContext();
  const [search, setSearch] = useState('');
  const [hideNoHire, setHideNoHire] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [overrideCandidate, setOverrideCandidate] = useState<Candidate | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const getEffectiveDimensions = (candidate: Candidate) => {
    if (!candidate.score) return null;
    const dimensions = { ...candidate.score.dimensions };
    const overrides = candidate.overrides || {};
    Object.keys(overrides).forEach((key) => {
      const entry = overrides[key as DimensionId];
      if (entry) {
        dimensions[key as DimensionId] = {
          ...dimensions[key as DimensionId],
          score: entry.newScore
        };
      }
    });
    return dimensions;
  };

  const filtered = useMemo(() => {
    return candidates
      .filter((candidate) => candidate.score)
      .filter((candidate) => {
        const name = candidate.parsedProfile?.name || candidate.fileName || '';
        if (!debouncedSearch) return true;
        const haystack = `${name} ${candidate.parsedProfile?.skills?.join(' ') || ''}`.toLowerCase();
        return haystack.includes(debouncedSearch.toLowerCase());
      })
      .filter((candidate) => {
        if (!hideNoHire) return true;
        return candidate.score?.recommendation !== 'no_hire';
      })
      .sort((a, b) => {
        const aScore = getEffectiveDimensions(a) ? calcWeightedTotal(getEffectiveDimensions(a)!) : 0;
        const bScore = getEffectiveDimensions(b) ? calcWeightedTotal(getEffectiveDimensions(b)!) : 0;
        return bScore - aScore;
      });
  }, [candidates, debouncedSearch, hideNoHire]);

  const applyOverride = (dimension: DimensionId, newScore: number, reason: string) => {
    if (!overrideCandidate || !overrideCandidate.score) return;
    const originalScore = overrideCandidate.score.dimensions[dimension].score;
    const entry = {
      candidateId: overrideCandidate.id,
      candidateName: overrideCandidate.parsedProfile?.name || overrideCandidate.fileName || 'Candidate',
      dimension,
      originalScore,
      newScore,
      reason,
      timestamp: new Date().toISOString(),
      hrUser: 'HR Reviewer'
    };

    updateCandidate(overrideCandidate.id, {
      overrides: {
        ...(overrideCandidate.overrides || {}),
        [dimension]: entry
      }
    });
    addOverrideLog(entry);
    setOverrideCandidate(null);
  };

  return (
    <div className="space-y-6">
      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-lg text-blue-900">Ranked Shortlist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-blue-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or skill"
                className="pl-9"
              />
            </div>
            <Button variant="outline" onClick={() => setHideNoHire(!hideNoHire)}>
              <Filter className="h-4 w-4 mr-2" />
              {hideNoHire ? 'Show No Hire' : 'Hide No Hire'}
            </Button>
            <Button onClick={onNext}>Continue to Report</Button>
          </div>

          <div className="grid grid-cols-12 text-xs font-semibold text-blue-500 px-4">
            <div className="col-span-1">Rank</div>
            <div className="col-span-2">Name</div>
            <div className="col-span-2">Recommendation</div>
            <div className="col-span-1 text-center">Skills</div>
            <div className="col-span-1 text-center">Exp</div>
            <div className="col-span-1 text-center">Edu</div>
            <div className="col-span-1 text-center">Portfolio</div>
            <div className="col-span-1 text-center">Comm</div>
            <div className="col-span-1 text-center">Total</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          <div className="space-y-3">
            {filtered.map((candidate, index) => {
              const effectiveDimensions = getEffectiveDimensions(candidate);
              if (!candidate.score || !effectiveDimensions) return null;
              const total = calcWeightedTotal(effectiveDimensions);
              const isExpanded = expandedId === candidate.id;
              return (
                <div key={candidate.id} className="space-y-3">
                  <CandidateRow
                    candidate={candidate}
                    index={index}
                    effectiveDimensions={effectiveDimensions}
                    effectiveTotal={total}
                    isExpanded={isExpanded}
                    onToggleExpand={() => setExpandedId(isExpanded ? null : candidate.id)}
                    onOverride={() => setOverrideCandidate(candidate)}
                  />
                  {isExpanded && (
                    <ScoreCard
                      candidateName={candidate.parsedProfile?.name || candidate.fileName || 'Candidate'}
                      score={candidate.score}
                      effectiveDimensions={effectiveDimensions}
                      effectiveTotal={total}
                      overrides={candidate.overrides}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-sm text-blue-900">Override Audit Log</CardTitle>
        </CardHeader>
        <CardContent>
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button variant="outline">Toggle Audit Trail</Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4 space-y-2">
              {overrideLog.length === 0 ? (
                <p className="text-sm text-blue-500">No overrides recorded.</p>
              ) : (
                overrideLog.map((entry, index) => (
                  <div key={`${entry.candidateId}-${index}`} className="text-xs text-blue-700 border-b border-blue-100 pb-2">
                    <div>{entry.candidateName} - {entry.dimension}</div>
                    <div>Original: {entry.originalScore} | Override: {entry.newScore}</div>
                    <div>Reason: {entry.reason}</div>
                    <div>{entry.timestamp}</div>
                  </div>
                ))
              )}
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {overrideCandidate?.score && (
        <OverrideModal
          open={Boolean(overrideCandidate)}
          onOpenChange={(open) => !open && setOverrideCandidate(null)}
          candidateName={overrideCandidate.parsedProfile?.name || overrideCandidate.fileName || 'Candidate'}
          score={overrideCandidate.score}
          onApply={applyOverride}
        />
      )}
    </div>
  );
};

export default Step4_Shortlist;
