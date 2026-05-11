import { useState } from 'react';
import { FileText, FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppContext } from '@/contexts/AppContext';
import { parseJdRequirements } from '@/agents/jdParserAgent';
import { parsePdfFile } from '@/utils/pdfParser';
import { parseDocxFile } from '@/utils/docxParser';
import { validateFile } from '@/utils/sanitizer';
import type { JdRequirements } from '@/types/Screening';

type Step1Props = {
  onNext: () => void;
};

const emptyJd: JdRequirements = {
  jobTitle: '',
  requiredSkills: [],
  preferredSkills: [],
  minExperienceYears: 0,
  educationRequirement: '',
  certifications: [],
  domainKeywords: [],
  seniorityLevel: 'mid',
  responsibilities: []
};

const listToLines = (value: string[]) => value.join('\n');
const linesToList = (value: string) =>
  value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);

const Step1_JDUpload = ({ onNext }: Step1Props) => {
  const { jdText, setJdText, jdRequirements, setJdRequirements } = useAppContext();
  const [fileName, setFileName] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

  const handleFileSelect = async (file?: File | null) => {
    if (!file) return;
    try {
      validateFile(file);
      setIsExtracting(true);
      let text = '';
      if (file.type === 'application/pdf') {
        text = await parsePdfFile(file);
      } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        text = await parseDocxFile(file);
      } else if (file.type.startsWith('text/')) {
        text = await file.text();
      } else {
        toast.error('Unsupported JD file type');
        return;
      }
      setJdText(text);
      setFileName(file.name);
      toast.success('JD text extracted');
    } catch (error) {
      toast.error((error as Error).message || 'Failed to extract JD text');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleParse = async () => {
    if (!jdText.trim()) {
      toast.error('Add job description text first');
      return;
    }
    setIsParsing(true);
    try {
      const parsed = await parseJdRequirements(jdText);
      setJdRequirements(parsed);
      toast.success('JD parsed successfully');
    } catch (error) {
      toast.error((error as Error).message || 'Failed to parse JD');
    } finally {
      setIsParsing(false);
    }
  };

  const updateField = (field: keyof JdRequirements, value: string | number | string[]) => {
    const current = jdRequirements || emptyJd;
    setJdRequirements({ ...current, [field]: value } as JdRequirements);
  };

  return (
    <div className="space-y-6">
      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-lg text-blue-900">Job Description Input</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={jdText}
            onChange={(event) => setJdText(event.target.value)}
            placeholder="Paste the full job description here..."
            className="min-h-[180px]"
          />
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-blue-500">
              <FileText className="h-4 w-4" />
              {fileName ? fileName : 'Upload a PDF or DOCX JD file'}
            </div>
            <Input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(event) => handleFileSelect(event.target.files?.[0])}
              disabled={isExtracting}
              className="max-w-xs"
            />
            <Button onClick={handleParse} disabled={isParsing || isExtracting}>
              {isParsing ? 'Parsing...' : 'Parse JD'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {jdRequirements && (
        <Card className="border-blue-100">
          <CardHeader>
            <CardTitle className="text-lg text-blue-900">Structured Requirements</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Job Title</label>
              <Input
                value={jdRequirements.jobTitle}
                onChange={(event) => updateField('jobTitle', event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Seniority Level</label>
              <Input
                value={jdRequirements.seniorityLevel}
                onChange={(event) => updateField('seniorityLevel', event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Min Experience (years)</label>
              <Input
                type="number"
                value={jdRequirements.minExperienceYears}
                onChange={(event) => updateField('minExperienceYears', Number(event.target.value))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Education Requirement</label>
              <Input
                value={jdRequirements.educationRequirement}
                onChange={(event) => updateField('educationRequirement', event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Required Skills</label>
              <Textarea
                value={listToLines(jdRequirements.requiredSkills)}
                onChange={(event) => updateField('requiredSkills', linesToList(event.target.value))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Preferred Skills</label>
              <Textarea
                value={listToLines(jdRequirements.preferredSkills)}
                onChange={(event) => updateField('preferredSkills', linesToList(event.target.value))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Certifications</label>
              <Textarea
                value={listToLines(jdRequirements.certifications)}
                onChange={(event) => updateField('certifications', linesToList(event.target.value))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-blue-500">Domain Keywords</label>
              <Textarea
                value={listToLines(jdRequirements.domainKeywords)}
                onChange={(event) => updateField('domainKeywords', linesToList(event.target.value))}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs text-blue-500">Responsibilities</label>
              <Textarea
                value={listToLines(jdRequirements.responsibilities)}
                onChange={(event) => updateField('responsibilities', linesToList(event.target.value))}
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button onClick={onNext} disabled={!jdRequirements.jobTitle}>
                Continue to Candidates
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Step1_JDUpload;
