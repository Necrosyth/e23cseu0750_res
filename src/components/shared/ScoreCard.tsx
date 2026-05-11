import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RUBRIC } from '@/constants/rubric';
import type { DimensionId, OverrideEntry, ScoreResult } from '@/types/Screening';
import DimensionBar from './DimensionBar';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer
} from 'recharts';

type ScoreCardProps = {
  candidateName: string;
  score: ScoreResult;
  effectiveDimensions: ScoreResult['dimensions'];
  effectiveTotal: number;
  overrides?: Record<DimensionId, OverrideEntry>;
};

const ScoreCard = ({ candidateName, score, effectiveDimensions, effectiveTotal, overrides }: ScoreCardProps) => {
  const chartData = RUBRIC.map((dim) => ({
    dimension: dim.label,
    score: effectiveDimensions[dim.id]?.score || 0
  }));

  return (
    <Card className="border-blue-100">
      <CardHeader>
        <CardTitle className="text-base text-blue-900">Score Details: {candidateName}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={chartData}>
                <PolarGrid stroke="#dbeafe" />
                <PolarAngleAxis dataKey="dimension" tick={{ fill: '#1e3a8a', fontSize: 11 }} />
                <PolarRadiusAxis angle={90} domain={[0, 10]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar dataKey="score" stroke="#3b82f6" fill="#93c5fd" fillOpacity={0.6} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-blue-500">Weighted Total</div>
              <div className="text-2xl font-semibold text-blue-900">{effectiveTotal.toFixed(1)}</div>
            </div>
            <div className="space-y-3">
              {RUBRIC.map((dim) => (
                <DimensionBar
                  key={dim.id}
                  label={dim.label}
                  weightLabel={dim.weightLabel}
                  score={effectiveDimensions[dim.id]?.score || 0}
                  originalScore={score.dimensions[dim.id]?.score}
                  isOverridden={Boolean(overrides?.[dim.id])}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-sm font-semibold text-blue-900">Top Strengths</div>
            <div className="flex flex-wrap gap-2 mt-2">
              {score.topStrengths?.length ? (
                score.topStrengths.map((item, index) => (
                  <Badge key={`${item}-${index}`} className="bg-emerald-100 text-emerald-700">
                    {item}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-blue-400">No strengths recorded.</span>
              )}
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold text-blue-900">Key Gaps</div>
            <div className="flex flex-wrap gap-2 mt-2">
              {score.keyGaps?.length ? (
                score.keyGaps.map((item, index) => (
                  <Badge key={`${item}-${index}`} className="bg-rose-100 text-rose-700">
                    {item}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-blue-400">No gaps recorded.</span>
              )}
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold text-blue-900">Narrative Summary</div>
            <p className="text-sm text-blue-700 mt-1">{score.summaryNarrative || 'No narrative provided.'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ScoreCard;
