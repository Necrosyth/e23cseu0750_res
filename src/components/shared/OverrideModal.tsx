import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { calcWeightedTotal } from '@/constants/rubric';
import type { DimensionId, ScoreResult } from '@/types/Screening';

type OverrideModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateName: string;
  score: ScoreResult;
  onApply: (dimension: DimensionId, newScore: number, reason: string) => void;
};

const OverrideModal = ({ open, onOpenChange, candidateName, score, onApply }: OverrideModalProps) => {
  const [dimension, setDimension] = useState<DimensionId>('skillsMatch');
  const [value, setValue] = useState<number>(score.dimensions.skillsMatch.score || 0);
  const [reason, setReason] = useState('');

  const previewTotal = useMemo(() => {
    const copy = { ...score.dimensions, [dimension]: { ...score.dimensions[dimension], score: value } };
    return calcWeightedTotal(copy as any);
  }, [score.dimensions, dimension, value]);

  const handleApply = () => {
    if (reason.trim().length < 20) return;
    onApply(dimension, value, reason.trim());
    setReason('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Override Score: {candidateName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <div className="text-xs text-blue-500 mb-1">Dimension</div>
            <Select value={dimension} onValueChange={(value) => setDimension(value as DimensionId)}>
              <SelectTrigger>
                <SelectValue placeholder="Select dimension" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="skillsMatch">Skills Match</SelectItem>
                <SelectItem value="experienceRelevance">Experience Relevance</SelectItem>
                <SelectItem value="educationCerts">Education and Certs</SelectItem>
                <SelectItem value="projectPortfolio">Project and Portfolio</SelectItem>
                <SelectItem value="communicationQuality">Communication Quality</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-blue-500 mb-2">
              <span>New Score</span>
              <span className="text-blue-900 font-semibold">{value}/10</span>
            </div>
            <Slider
              min={0}
              max={10}
              step={1}
              value={[value]}
              onValueChange={(values) => setValue(values[0])}
            />
          </div>
          <div className="text-xs text-blue-500">Preview Weighted Total: {previewTotal.toFixed(1)}</div>
          <div>
            <div className="text-xs text-blue-500 mb-1">Override Reason (min 20 chars)</div>
            <Textarea value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleApply} disabled={reason.trim().length < 20}>
              Apply Override
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OverrideModal;
