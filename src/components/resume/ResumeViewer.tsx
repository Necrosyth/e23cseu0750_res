import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getResume, updateResume } from '@/services/resumeService';
import { Resume, ResumeData } from '@/types/Resume';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/use-toast';
import { ChevronLeft, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';

export default function ResumeViewer() {
  const { id } = useParams<{ id: string }>();
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Get the debounced title value for auto-saving
  const debouncedTitle = useDebounce(title, 500);

  // Load resume data
  useEffect(() => {
    if (!id || !isAuthenticated) return;

    const fetchResume = async () => {
      setLoading(true);
      try {
        const data = await getResume(id);
        setResume(data);
        setTitle(data.title);
        setError(null);
      } catch (err) {
        console.error('Error fetching resume:', err);
        setError('Failed to load resume. Please try again.');
        toast({
          title: 'Error',
          description: 'Failed to load resume data.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchResume();
  }, [id, isAuthenticated]);

  // Auto-save when title changes (debounced)
  useEffect(() => {
    if (!resume || !id || debouncedTitle === resume.title) return;

    const saveTitle = async () => {
      try {
        setSaving(true);
        await updateResume(id, { title: debouncedTitle });
        toast({
          title: 'Saved',
          description: 'Resume title updated.',
        });
      } catch (err) {
        console.error('Error saving title:', err);
        toast({
          title: 'Error',
          description: 'Failed to save title changes.',
          variant: 'destructive',
        });
        // Revert to original title on error
        setTitle(resume.title);
      } finally {
        setSaving(false);
      }
    };

    saveTitle();
  }, [debouncedTitle, id, resume]);

  const handleGoBack = () => {
    navigate('/');
  };

  // Handle manual save (for future use with more complex edits)
  const handleSave = async () => {
    if (!resume || !id) return;

    try {
      setSaving(true);
      await updateResume(id, { title });
      toast({
        title: 'Saved',
        description: 'Resume changes saved successfully.',
      });
    } catch (err) {
      console.error('Error saving changes:', err);
      toast({
        title: 'Error',
        description: 'Failed to save changes.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Resume Viewer</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Please log in to view resumes.</p>
          <Button className="mt-4" onClick={() => navigate('/')}>Go Home</Button>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading Resume...</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Please wait while we load your resume data.</p>
        </CardContent>
      </Card>
    );
  }

  if (error || !resume) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p>{error || 'Resume not found'}</p>
          <Button className="mt-4" onClick={handleGoBack}>Go Back</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <Button variant="outline" size="sm" onClick={handleGoBack}>
          <ChevronLeft className="mr-2 h-4 w-4" /> Back to Home
        </Button>
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : <><Save className="mr-2 h-4 w-4" /> Save</>}
        </Button>
      </div>

      <div className="grid gap-4">
        <div className="flex items-center space-x-2">
          <Label htmlFor="title" className="min-w-[80px]">Title:</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="max-w-md"
          />
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="skills">Skills</TabsTrigger>
            <TabsTrigger value="questions">Questions</TabsTrigger>
            <TabsTrigger value="salary">Salary</TabsTrigger>
            <TabsTrigger value="json">Technical Data</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="border rounded-md p-4">
            <ScrollArea className="h-[calc(100vh-15rem)]">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium">Match Score</h3>
                  <div className="text-3xl font-bold mt-1">{resume.data.matchPercentage}%</div>
                </div>

                <div>
                  <h3 className="text-lg font-medium">Key Strengths</h3>
                  <ul className="list-disc list-inside mt-1">
                    {resume.data.keyStrengths.map((strength, index) => (
                      <li key={index}>{strength}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-medium">AI Insights</h3>
                  <p className="mt-1">{resume.data.aiInsights}</p>
                </div>
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="skills" className="border rounded-md p-4">
            <ScrollArea className="h-[calc(100vh-15rem)]">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-lg font-medium">Matched Skills</h3>
                  <ul className="list-disc list-inside mt-2">
                    {resume.data.matchedSkills.map((skill, index) => (
                      <li key={index}>{skill}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-medium">Missing Skills</h3>
                  <ul className="list-disc list-inside mt-2">
                    {resume.data.missingSkills.map((skill, index) => (
                      <li key={index}>{skill}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="questions" className="border rounded-md p-4">
            <ScrollArea className="h-[calc(100vh-15rem)]">
              <h3 className="text-lg font-medium">Suggested Interview Questions</h3>
              <ul className="list-decimal list-inside mt-2 space-y-2">
                {resume.data.suggestedQuestions.map((question, index) => (
                  <li key={index}>{question}</li>
                ))}
              </ul>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="salary" className="border rounded-md p-4">
            <ScrollArea className="h-[calc(100vh-15rem)]">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium">Salary Suggestion</h3>
                  <div className="text-2xl font-bold mt-1">
                    {resume.data.salarySuggestion.currency}{resume.data.salarySuggestion.min.toLocaleString()} -
                    {resume.data.salarySuggestion.currency}{resume.data.salarySuggestion.max.toLocaleString()}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium">Explanation</h3>
                  <p className="mt-1">{resume.data.salarySuggestion.explanation}</p>
                </div>
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="json" className="border rounded-md p-4">
            <ScrollArea className="h-[calc(100vh-15rem)]">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">Analysis Data</h3>
                  <span className="text-xs text-muted-foreground">Technical Details</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium text-primary">Job Information</h4>
                      <div className="mt-1 space-y-1">
                        <p><span className="font-medium">Job Title:</span> {resume.data.jobTitle || 'Not specified'}</p>
                        <p><span className="font-medium">Job Type:</span> {resume.data.jobType || 'Not specified'}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-primary">Analysis Metrics</h4>
                      <div className="mt-1 space-y-1">
                        <p><span className="font-medium">Match Percentage:</span> {resume.data.matchPercentage}%</p>
                        <p><span className="font-medium">Matched Skills Count:</span> {resume.data.matchedSkills.length}</p>
                        <p><span className="font-medium">Missing Skills Count:</span> {resume.data.missingSkills.length}</p>
                        <p><span className="font-medium">Key Strengths Count:</span> {resume.data.keyStrengths.length}</p>
                        <p><span className="font-medium">Suggested Questions:</span> {resume.data.suggestedQuestions.length}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-primary">Salary Information</h4>
                      <div className="mt-1 space-y-1">
                        <p><span className="font-medium">Range:</span> {resume.data.salarySuggestion.currency}{resume.data.salarySuggestion.min.toLocaleString()} - {resume.data.salarySuggestion.currency}{resume.data.salarySuggestion.max.toLocaleString()}</p>
                        <p><span className="font-medium">Currency:</span> {resume.data.salarySuggestion.currency}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium text-primary">Resume Metadata</h4>
                      <div className="mt-1 space-y-1">
                        <p><span className="font-medium">Created:</span> {new Date(resume.createdAt || '').toLocaleDateString()}</p>
                        <p><span className="font-medium">Updated:</span> {new Date(resume.updatedAt || '').toLocaleDateString()}</p>
                        <p><span className="font-medium">Has Original Text:</span> {resume.data.originalText ? 'Yes' : 'No'}</p>
                        <p><span className="font-medium">Original Text Length:</span> {resume.data.originalText ? `${resume.data.originalText.length} characters` : 'N/A'}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-primary">Extracted Information</h4>
                      <div className="mt-1 space-y-1">
                        {resume.data.extractedInfo ? (
                          Object.entries(resume.data.extractedInfo).map(([key, value]) => (
                            <p key={key}>
                              <span className="font-medium">{key.replace(/([A-Z])/g, ' $1').trim()}:</span> {
                                Array.isArray(value) ? value.join(', ') : String(value)
                              }
                            </p>
                          ))
                        ) : (
                          <p className="text-muted-foreground">No extracted information available</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <details className="mt-6">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                    Show Raw JSON Data (Developer View)
                  </summary>
                  <div className="mt-3 p-3 bg-muted/50 rounded-md">
                    <pre className="text-xs whitespace-pre-wrap overflow-auto">
                      {JSON.stringify({
                        ...resume.data,
                        // Hide the original text to avoid clutter, but show its length
                        originalText: resume.data.originalText ? `[${resume.data.originalText.length} characters]` : null
                      }, null, 2)}
                    </pre>
                  </div>
                </details>
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}