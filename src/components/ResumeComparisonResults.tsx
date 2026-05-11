import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { FileText, ArrowUpDown, Trophy, Medal, AlertCircle, Send, Loader2, MessageCircle, Edit2 } from 'lucide-react';
import { ResumeData } from '@/types/Resume';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { askGeminiAboutComparison } from '@/services/chatbotService';
import { updateResume } from '@/services/resumeService';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import html2pdf from 'html2pdf.js';

interface ResumeComparisonResultsProps {
  comparisonResults: {
    resumeId: string;
    title: string;
    analysis: ResumeData;
  }[];
  jobTitle: string;
  isLoading: boolean;
  onBackToSingleAnalysis: () => void;
}

type OverrideEntry = {
  candidateId: string;
  candidateTitle: string;
  dimension: 'overallMatch';
  originalScore: number;
  newScore: number;
  reason: string;
  timestamp: string;
  hrUser: string;
};

const ResumeComparisonResults = ({
  comparisonResults,
  jobTitle,
  isLoading,
  onBackToSingleAnalysis
}: ResumeComparisonResultsProps) => {
  const [editingResumeId, setEditingResumeId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  const [globalInputValue, setGlobalInputValue] = useState('');
  const [globalMessages, setGlobalMessages] = useState<any[]>([]);
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [sortBy, setSortBy] = useState('score');

  const [mutableResults, setMutableResults] = useState(comparisonResults);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideResumeId, setOverrideResumeId] = useState('');
  const [overrideScore, setOverrideScore] = useState(0);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideLog, setOverrideLog] = useState<OverrideEntry[]>(() => {
    try {
      const raw = localStorage.getItem('override_log');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const reportDate = new Date().toISOString();

  useEffect(() => {
    setMutableResults(comparisonResults);
  }, [comparisonResults]);

  useEffect(() => {
    localStorage.setItem('override_log', JSON.stringify(overrideLog));
  }, [overrideLog]);

  const sortedResults = useMemo(() => {
    const items = [...mutableResults];
    if (sortBy === 'name') return items.sort((a, b) => a.title.localeCompare(b.title));
    return items.sort((a, b) => b.analysis.matchPercentage - a.analysis.matchPercentage);
  }, [mutableResults, sortBy]);

  const handleEditResume = (resumeId: string, currentTitle: string) => {
    setEditingResumeId(resumeId);
    setEditingTitle(currentTitle);
  };

  const handleSaveResumeTitle = async (resumeId: string) => {
    if (!editingTitle.trim()) return;
    try {
      await updateResume(resumeId, { title: editingTitle.trim() } as any);
      setMutableResults((prev) => prev.map((r) => (r.resumeId === resumeId ? { ...r, title: editingTitle.trim() } : r)));
      setEditingResumeId(null);
      setEditingTitle('');
      toast.success('Resume title updated');
    } catch {
      toast.error('Failed to update resume title');
    }
  };

  const handleGlobalChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalInputValue.trim()) return;

    const question = globalInputValue;
    setGlobalMessages((prev) => [...prev, { id: Date.now(), sender: 'user', content: question }]);
    setGlobalInputValue('');
    setIsGlobalLoading(true);
    try {
      const response = await askGeminiAboutComparison(question, sortedResults, jobTitle);
      setGlobalMessages((prev) => [...prev, { id: Date.now() + 1, sender: 'ai', content: response }]);
    } catch {
      toast.error('Failed to ask about comparison');
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const getMatchBadgeVariant = (percentage: number): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (percentage >= 80) return 'default';
    if (percentage >= 60) return 'secondary';
    if (percentage >= 40) return 'outline';
    return 'destructive';
  };

  const chartData = sortedResults.map((result) => ({
    name: result.title.length > 15 ? `${result.title.substring(0, 15)}...` : result.title,
    score: result.analysis.matchPercentage,
    fullTitle: result.title
  }));

  const openOverride = (resumeId: string, score: number) => {
    setOverrideResumeId(resumeId);
    setOverrideScore(score);
    setOverrideReason('');
    setOverrideOpen(true);
  };

  const applyOverride = () => {
    if (overrideReason.trim().length < 20) {
      toast.error('Override reason must be at least 20 characters');
      return;
    }

    const target = mutableResults.find((r) => r.resumeId === overrideResumeId);
    if (!target) return;

    const clamped = Math.max(0, Math.min(100, overrideScore));
    const original = target.analysis.matchPercentage;

    setMutableResults((prev) =>
      prev.map((item) =>
        item.resumeId === overrideResumeId
          ? { ...item, analysis: { ...item.analysis, matchPercentage: clamped } }
          : item
      )
    );

    setOverrideLog((prev) => [
      ...prev,
      {
        candidateId: overrideResumeId,
        candidateTitle: target.title,
        dimension: 'overallMatch',
        originalScore: original,
        newScore: clamped,
        reason: overrideReason.trim(),
        timestamp: new Date().toISOString(),
        hrUser: 'HR Reviewer'
      }
    ]);

    setOverrideOpen(false);
    toast.success('Override applied');
  };

  const exportJSON = () => {
    const payload = {
      metadata: {
        jobTitle,
        date: reportDate,
        model: 'gemini-2.5-flash-lite',
        agentFramework: 'Custom JS Agents'
      },
      candidates: sortedResults,
      overrideLog,
      securityLog: [
        'Prompt sanitization enabled',
        'Session-only API key handling enabled',
        'Human override trail enabled'
      ]
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shortlist-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const el = document.getElementById('shortlist-report-export');
    if (!el) return;
    html2pdf().set({
      margin: 0.5,
      filename: `shortlist-report-${Date.now()}.pdf`,
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    }).from(el).save();
  };

  if (isLoading) {
    return (
      <Card className="w-full glass border-primary/30">
        <CardHeader>
          <CardTitle className="text-xl font-semibold gradient-text">Comparing All Resumes for {jobTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="w-full max-w-md space-y-4">
            <p className="text-center text-muted-foreground">Analyzing all your resumes...</p>
            <Progress value={0} max={100} className="h-2 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (sortedResults.length === 0) {
    return (
      <Card className="w-full glass border-primary/30">
        <CardHeader><CardTitle className="text-xl font-semibold gradient-text">Resume Comparison</CardTitle></CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-center text-muted-foreground">No resumes found to compare</p>
          <Button onClick={onBackToSingleAnalysis} variant="outline" className="mt-4">Back to Single Analysis</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full glass border-primary/30">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <CardTitle className="text-xl font-semibold gradient-text">Resume Comparison for {jobTitle}</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setSortBy('score')} className={`flex items-center gap-1 ${sortBy === 'score' ? 'bg-primary text-primary-foreground' : ''}`}>
              <Trophy className="h-4 w-4" />Sort by Score
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSortBy('name')} className={`flex items-center gap-1 ${sortBy === 'name' ? 'bg-primary text-primary-foreground' : ''}`}>
              <ArrowUpDown className="h-4 w-4" />Sort by Name
            </Button>
            <Button variant="outline" size="sm" onClick={onBackToSingleAnalysis}>Single Analysis</Button>
            <Button variant="outline" size="sm" onClick={exportPDF}>Export PDF</Button>
            <Button variant="outline" size="sm" onClick={exportJSON}>Export JSON</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div id="shortlist-report-export" className="hidden">
          <h1>Shortlist Report</h1>
          <p>Job Title: {jobTitle}</p>
          <p>Date: {reportDate}</p>
          <p>Model: gemini-2.5-flash-lite</p>
          <h2>Candidates</h2>
          {sortedResults.map((result) => (
            <p key={`export-${result.resumeId}`}>
              {result.title}: {result.analysis.matchPercentage}%
            </p>
          ))}
          <h2>Override Audit Log</h2>
          {overrideLog.map((entry, idx) => (
            <p key={`export-override-${idx}`}>
              {entry.candidateTitle} | {entry.originalScore} → {entry.newScore} | {entry.reason}
            </p>
          ))}
          <h2>Disclosure</h2>
          <p>AI-assisted screening. Final hiring decisions must be made by qualified HR personnel.</p>
        </div>
        <div className="mb-6">
          <Card className="border-primary/20">
            <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><MessageCircle className="h-5 w-5 text-primary" />Ask AI About All Resumes</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[240px] flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/30 rounded-md mb-4">
                  {globalMessages.map((message) => (
                    <div key={message.id} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-lg px-3 py-2 ${message.sender === 'user' ? 'bg-primary text-primary-foreground' : 'bg-background shadow-sm border'}`}>
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      </div>
                    </div>
                  ))}
                  {isGlobalLoading && <div className="text-sm flex items-center gap-2"><Loader2 size={14} className="animate-spin" />Analyzing all resumes...</div>}
                </div>
                <form onSubmit={handleGlobalChatSubmit} className="flex gap-2">
                  <Input value={globalInputValue} onChange={(e) => setGlobalInputValue(e.target.value)} placeholder="Ask about rankings, skill gaps, top choices..." disabled={isGlobalLoading} className="flex-1" />
                  <Button type="submit" size="icon" disabled={isGlobalLoading || !globalInputValue.trim()}>{isGlobalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="py-3"><CardTitle className="text-md">Your Resumes</CardTitle></CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[360px]">
                  <div className="space-y-1 p-2">
                    {sortedResults.map((result, index) => (
                      <motion.div key={result.resumeId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
                        <div className="flex items-center gap-1">
                          <Button variant={selectedResumeId === result.resumeId ? 'default' : 'ghost'} className="flex-1 justify-between items-center py-3 px-4 h-auto text-left" onClick={() => setSelectedResumeId(result.resumeId)}>
                            <div className="flex items-center gap-2">
                              {index === 0 && sortBy === 'score' ? <Trophy className="h-4 w-4 text-yellow-500" /> : index === 1 && sortBy === 'score' ? <Medal className="h-4 w-4 text-gray-400" /> : <FileText className="h-4 w-4" />}
                              <span className="font-medium truncate max-w-[120px]">{result.title}</span>
                            </div>
                            <Badge variant={getMatchBadgeVariant(result.analysis.matchPercentage)}>{result.analysis.matchPercentage}%</Badge>
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => handleEditResume(result.resumeId, result.title)}><Edit2 className="h-3 w-3" /></Button>
                          <Button size="sm" variant="ghost" className="h-8 px-2 text-xs" onClick={() => openOverride(result.resumeId, result.analysis.matchPercentage)}>Override</Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <div className="mt-6">
              <Card>
                <CardHeader className="py-3"><CardTitle className="text-md">Match Comparison</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" domain={[0, 100]} />
                        <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(value) => [`${value}%`, 'Match Score']} />
                        <Bar dataKey="score" fill="#8884d8" barSize={20} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="py-3"><CardTitle className="text-md">Override Audit Trail</CardTitle></CardHeader>
              <CardContent>
                {overrideLog.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No overrides yet.</p>
                ) : (
                  <div className="space-y-2 max-h-[560px] overflow-y-auto">
                    {overrideLog.map((entry, idx) => (
                      <div key={`${entry.candidateId}-${entry.timestamp}-${idx}`} className="text-sm border rounded p-2">
                        <div><strong>{entry.candidateTitle}</strong> • {entry.dimension}</div>
                        <div>{entry.originalScore} → {entry.newScore} by {entry.hrUser}</div>
                        <div className="text-muted-foreground">{entry.reason}</div>
                        <div className="text-xs text-muted-foreground">{new Date(entry.timestamp).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </CardContent>

      <Dialog open={overrideOpen} onOpenChange={setOverrideOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Override Candidate Score</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input type="number" min={0} max={100} value={overrideScore} onChange={(e) => setOverrideScore(Number(e.target.value || 0))} />
            <Textarea placeholder="Enter override reason (minimum 20 characters)" value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
            <div className="flex gap-2">
              <Button onClick={applyOverride}>Apply Override</Button>
              <Button variant="outline" onClick={() => setOverrideOpen(false)}>Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingResumeId} onOpenChange={(open) => !open && setEditingResumeId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Resume Title</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input value={editingTitle} onChange={(e) => setEditingTitle(e.target.value)} />
            <div className="flex gap-2">
              <Button onClick={() => editingResumeId && handleSaveResumeTitle(editingResumeId)}>Save</Button>
              <Button variant="outline" onClick={() => setEditingResumeId(null)}>Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default ResumeComparisonResults;
