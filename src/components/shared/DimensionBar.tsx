import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

type DimensionBarProps = {
  label: string;
  weightLabel: string;
  score: number;
  originalScore?: number;
  isOverridden?: boolean;
};

const DimensionBar = ({ label, weightLabel, score, originalScore, isOverridden }: DimensionBarProps) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-blue-900">{label}</span>
          <span className="text-xs text-blue-500">{weightLabel}</span>
          {isOverridden && <Badge variant="outline" className="text-[10px]">Override</Badge>}
        </div>
        <div className="text-sm text-blue-900">
          {typeof originalScore === 'number' && isOverridden ? (
            <span className="text-xs text-blue-400 line-through mr-2">{originalScore}/10</span>
          ) : null}
          <span className="font-semibold">{score}/10</span>
        </div>
      </div>
      <Progress value={score} max={10} className="h-2" indicatorClassName="bg-blue-500" />
    </div>
  );
};

export default DimensionBar;
