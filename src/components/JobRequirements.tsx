import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, XCircle, Edit, FileText, Globe, FileCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DocumentUploader from './DocumentUploader';
import WebsiteScraper from './WebsiteScraper';
import { useAuth } from '@/contexts/AuthContext';

// Job type options
const JOB_TYPES = [
  { value: 'tech', label: 'Technology & IT' },
  { value: 'marketing', label: 'Marketing & Communications' },
  { value: 'healthcare', label: 'Healthcare & Medical' },
  { value: 'finance', label: 'Finance & Accounting' },
  { value: 'education', label: 'Education & Training' },
  { value: 'sales', label: 'Sales & Business Development' },
  { value: 'admin', label: 'Administrative & Clerical' },
  { value: 'engineering', label: 'Engineering (Non-IT)' },
  { value: 'legal', label: 'Legal' },
  { value: 'creative', label: 'Creative & Design' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'general', label: 'General (Other)' }
];

interface JobRequirementsProps {
  onRequirementsChange: (requirements: string[]) => void;
  onJobTitleChange: (title: string) => void;
  onJobTypeChange?: (jobType: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  initialJobTitle?: string;
  initialJobType?: string;
  onCompareAllToggle?: (compareAll: boolean) => void;
  compareAllMode?: boolean;
}

const JobRequirements = ({
  onRequirementsChange,
  onJobTitleChange,
  onJobTypeChange,
  onSubmit,
  isLoading,
  initialJobTitle = '',
  initialJobType = 'tech',
  onCompareAllToggle,
  compareAllMode = false
}: JobRequirementsProps) => {
  const [requirements, setRequirements] = useState<string[]>(['', '', '']);
  const [jobTitle, setJobTitle] = useState(initialJobTitle);
  const [jobType, setJobType] = useState(initialJobType);
  const [activeTab, setActiveTab] = useState<string>('manual');
  const [compareAll, setCompareAll] = useState<boolean>(compareAllMode);
  const { isAuthenticated } = useAuth();

  // Update job title when initialJobTitle changes
  useEffect(() => {
    if (initialJobTitle) {
      setJobTitle(initialJobTitle);
    }
  }, [initialJobTitle]);
  
  // Update compareAll state when compareAllMode changes
  useEffect(() => {
    setCompareAll(compareAllMode);
    if (onCompareAllToggle && compareAllMode !== compareAll) {
      onCompareAllToggle(compareAllMode);
    }
  }, [compareAllMode]);

  const handleRequirementChange = (index: number, value: string) => {
    const updatedRequirements = [...requirements];
    updatedRequirements[index] = value;
    setRequirements(updatedRequirements);
    onRequirementsChange(updatedRequirements.filter(req => req.trim() !== ''));
  };

  const handleAddRequirement = () => {
    setRequirements([...requirements, '']);
  };

  const handleRemoveRequirement = (index: number) => {
    if (requirements.length <= 1) return;

    const updatedRequirements = requirements.filter((_, i) => i !== index);
    setRequirements(updatedRequirements);
    onRequirementsChange(updatedRequirements.filter(req => req.trim() !== ''));
  };

  const handleJobTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setJobTitle(e.target.value);
    onJobTitleChange(e.target.value);
  };

  const handleJobTypeChange = (value: string) => {
    setJobType(value);
    if (onJobTypeChange) {
      onJobTypeChange(value);
    }
  };

  const handleSubmit = () => {
    onRequirementsChange(requirements.filter(req => req.trim() !== ''));
    onSubmit();
  };

  const handleCompareAllToggle = (value: boolean) => {
    setCompareAll(value);
    if (onCompareAllToggle) {
      onCompareAllToggle(value);
    }
  };

  // Handle extracted requirements from document or website
  const handleRequirementsExtracted = (extractedRequirements: string[]) => {
    const newRequirements = extractedRequirements.map(req => req.trim()).filter(req => req !== '');

    if (newRequirements.length > 0) {
      setRequirements(newRequirements);
      onRequirementsChange(newRequirements);
    }
  };

  return (
    <Card className="bg-white border border-blue-100 rounded-2xl shadow-xl p-8">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-blue-700">Job Requirements</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="jobTitle" className="text-blue-600">Job Title</Label>
              <Input
                id="jobTitle"
                placeholder="e.g. Senior Frontend Developer"
                value={jobTitle}
                onChange={handleJobTitleChange}
                className="w-full bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400"
                disabled={!!initialJobTitle && !compareAllMode}
              />
              {initialJobTitle && !compareAllMode && (
                <p className="text-xs text-blue-400 mt-1">
                  Job title is set from resume upload
                </p>
              )}
            </div>
            
            {/* Add job type selector - shown always for compare all mode */}
            {compareAllMode && (
              <div className="space-y-2">
                <Label htmlFor="jobType" className="text-blue-600">Job Category</Label>
                <Select 
                  value={jobType} 
                  onValueChange={handleJobTypeChange}
                >
                  <SelectTrigger className="w-full bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400">
                    <SelectValue placeholder="Select job category" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-blue-100">
                    {JOB_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value} className="text-blue-900 hover:bg-blue-50">
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <Tabs defaultValue="manual" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-3 mb-4 bg-blue-50 rounded-lg p-1 border border-blue-100">
              <TabsTrigger value="manual" className="flex items-center gap-2 rounded-lg font-semibold text-blue-500 data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
                <Edit size={14} />
                <span>Manual Input</span>
              </TabsTrigger>
              <TabsTrigger value="document" className="flex items-center gap-2 rounded-lg font-semibold text-blue-500 data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
                <FileText size={14} />
                <span>Document Upload</span>
              </TabsTrigger>
              <TabsTrigger value="website" className="flex items-center gap-2 rounded-lg font-semibold text-blue-500 data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
                <Globe size={14} />
                <span>Website URL</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="manual" className="space-y-4">
              <div className="space-y-2">
                <Label className="text-blue-600">Key Requirements</Label>
                <p className="text-sm text-blue-400">
                  Add specific skills, qualifications, or experience required for this position
                </p>

                {requirements.map((requirement, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <Textarea
                      placeholder={`e.g. ${index === 0 ? '5+ years of React experience' :
                                  index === 1 ? 'Strong knowledge of TypeScript' :
                                  'Experience with cloud platforms'}`}
                      value={requirement}
                      onChange={(e) => handleRequirementChange(index, e.target.value)}
                      className="flex-1 p-2 h-20 resize-none bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-1 text-blue-400 hover:text-destructive"
                      onClick={() => handleRemoveRequirement(index)}
                    >
                      <XCircle size={18} />
                    </Button>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={handleAddRequirement}
                >
                  <PlusCircle size={16} className="mr-2" />
                  Add Requirement
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="document" className="space-y-4">
              <DocumentUploader
                onRequirementsExtracted={handleRequirementsExtracted}
                isProcessing={isLoading}
              />
            </TabsContent>

            <TabsContent value="website" className="space-y-4">
              <WebsiteScraper
                onRequirementsExtracted={handleRequirementsExtracted}
                isProcessing={isLoading}
              />
            </TabsContent>
          </Tabs>

          {/* Compare All Resumes Toggle - Show when callback is provided */}
          {onCompareAllToggle && (
            <div className="flex items-center justify-between mt-4 p-3 border rounded-md bg-blue-50">
              <div className="flex items-center gap-2">
                <FileCheck size={18} className="text-blue-500" />
                <div>
                  <p className="text-sm font-medium text-blue-700">Compare All My Resumes</p>
                  <p className="text-xs text-blue-400">
                    {isAuthenticated
                      ? "Analyze all your saved resumes against this job"
                      : "Sign in to compare all your saved resumes"}
                  </p>
                </div>
              </div>
              <Switch
                checked={compareAll}
                onCheckedChange={isAuthenticated ? handleCompareAllToggle : undefined}
                disabled={!isAuthenticated || compareAllMode} // Also disable if we're already in compare all mode
                aria-label="Compare all resumes"
              />
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={
              isLoading ||
              !jobTitle.trim() ||
              requirements.filter(req => req.trim() !== '').length === 0
            }
            className="w-full mt-4 gradient-button"
          >
            {isLoading ? 'Analyzing...' : (compareAll || compareAllMode) ? 'Compare All Resumes' : 'Analyze Resume'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default JobRequirements;
