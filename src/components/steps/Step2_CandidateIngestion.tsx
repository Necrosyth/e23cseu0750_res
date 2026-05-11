import { useState } from 'react';
import { FileText, Trash2, Upload, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAppContext } from '@/contexts/AppContext';
import { parsePdfFile } from '@/utils/pdfParser';
import { parseDocxFile } from '@/utils/docxParser';
import { parseLinkedInInput } from '@/utils/linkedinParser';
import { validateFile } from '@/utils/sanitizer';
import type { Candidate, CandidateProfile } from '@/types/Screening';

type Step2Props = {
  onNext: () => void;
};

const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const buildCandidate = (
  rawText: string,
  sourceType: 'resume' | 'linkedin',
  fileName?: string,
  parsedProfile?: CandidateProfile
): Candidate => ({
  id: createId(),
  sourceType,
  fileName,
  rawText,
  previewText: rawText.slice(0, 400),
  parsedProfile,
  status: 'pending'
});

const Step2_CandidateIngestion = ({ onNext }: Step2Props) => {
  const { candidates, addCandidates, removeCandidate } = useAppContext();
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [linkedinOpen, setLinkedinOpen] = useState(false);
  const [linkedinInput, setLinkedinInput] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 20 - candidates.length;
    if (remainingSlots <= 0) {
      toast.error('Candidate limit reached (20).');
      return;
    }

    const toProcess = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      toast.warning('Only the first 20 candidates will be added.');
    }

    setIsProcessing(true);
    const newCandidates: Candidate[] = [];

    for (const file of toProcess) {
      try {
        validateFile(file);
        let rawText = '';
        let parsedProfile: CandidateProfile | undefined;
        let sourceType: 'resume' | 'linkedin' = 'resume';

        if (file.type === 'application/pdf') {
          rawText = await parsePdfFile(file);
        } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          rawText = await parseDocxFile(file);
        } else if (file.type === 'application/json') {
          const jsonText = await file.text();
          const parsed = parseLinkedInInput(jsonText);
          rawText = parsed.rawText;
          parsedProfile = parsed.profile;
          sourceType = parsed.profile ? 'linkedin' : 'resume';
        } else {
          rawText = await file.text();
        }

        newCandidates.push(buildCandidate(rawText, sourceType, file.name, parsedProfile));
      } catch (error) {
        toast.error((error as Error).message || `Failed to read ${file.name}`);
      }
    }

    if (newCandidates.length) {
      addCandidates(newCandidates);
      toast.success(`Added ${newCandidates.length} candidate(s)`);
    }

    setIsProcessing(false);
  };

  const addLinkedInProfile = () => {
    const input = linkedinInput.trim();
    if (!input) return;
    const parsed = parseLinkedInInput(input);
    const candidate = buildCandidate(parsed.rawText, 'linkedin', 'LinkedIn', parsed.profile);
    addCandidates([candidate]);
    setLinkedinInput('');
    setLinkedinOpen(false);
    toast.success('LinkedIn profile added');
  };

  return (
    <div className="space-y-6">
      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-lg text-blue-900">Candidate Ingestion</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <Input
              type="file"
              accept=".pdf,.docx,.json,.txt"
              multiple
              onChange={(event) => handleFiles(event.target.files)}
              disabled={isProcessing}
              className="max-w-sm"
            />
            <Button variant="outline" onClick={() => setLinkedinOpen(true)}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add LinkedIn Profile
            </Button>
            <div className="flex items-center gap-2 text-sm text-blue-500">
              <Upload className="h-4 w-4" />
              {candidates.length}/20 candidates
            </div>
          </div>

          {candidates.length === 0 && (
            <p className="text-sm text-blue-500">Upload resumes or add LinkedIn profiles to begin.</p>
          )}

          <div className="space-y-3">
            {candidates.map((candidate) => (
              <Card key={candidate.id} className="border-blue-100">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-blue-500" />
                      <div>
                        <div className="text-sm font-semibold text-blue-900">
                          {candidate.parsedProfile?.name || candidate.fileName || 'Candidate'}
                        </div>
                        <div className="text-xs text-blue-500">{candidate.sourceType.toUpperCase()}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{candidate.status}</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setExpandedId(expandedId === candidate.id ? null : candidate.id)}
                      >
                        {expandedId === candidate.id ? 'Hide' : 'Preview'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeCandidate(candidate.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {expandedId === candidate.id && (
                    <Textarea value={candidate.rawText} readOnly className="min-h-[140px] text-xs" />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="flex justify-end">
            <Button onClick={onNext} disabled={candidates.length === 0}>
              Continue to Processing
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={linkedinOpen} onOpenChange={setLinkedinOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Paste LinkedIn Profile</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Paste LinkedIn JSON or plain text"
            value={linkedinInput}
            onChange={(event) => setLinkedinInput(event.target.value)}
            className="min-h-[200px]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setLinkedinOpen(false)}>
              Cancel
            </Button>
            <Button onClick={addLinkedInProfile} disabled={!linkedinInput.trim()}>
              Add Profile
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Step2_CandidateIngestion;
