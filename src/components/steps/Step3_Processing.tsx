import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAppContext } from '@/contexts/AppContext';
import { parseCandidateProfile } from '@/agents/profileParserAgent';
import { scoreCandidate } from '@/agents/scoringAgent';
import { generateReportSummary } from '@/agents/reportAgent';
import { delay } from '@/agents/geminiClient';
import AgentLog from '@/components/shared/AgentLog';
import type { Candidate } from '@/types/Screening';

type Step3Props = {
  onNext: () => void;
};

const Step3_Processing = ({ onNext }: Step3Props) => {
  const { jdRequirements, candidates, updateCandidate, setReportSummary } = useAppContext();
  const [isProcessing, setIsProcessing] = useState(false);
  const [logText, setLogText] = useState('');
  const cancelRef = useRef(false);
  const candidatesRef = useRef(candidates);

  useEffect(() => {
    candidatesRef.current = candidates;
  }, [candidates]);

  const startSection = (label: string) => {
    setLogText((prev) => `${prev}\n\n[${label}]\n`);
  };

  const appendLog = (chunk: string) => {
    if (!chunk) return;
    setLogText((prev) => `${prev}${chunk}`);
  };

  const updateStatus = (candidate: Candidate, status: Candidate['status'], error?: string) => {
    updateCandidate(candidate.id, { status, error });
  };

  const runWithRetry = async <T,>(task: () => Promise<T>, label: string): Promise<T> => {
    try {
      return await task();
    } catch (error) {
      startSection(`${label} retry`);
      appendLog(String((error as Error).message || error));
      return await task();
    }
  };

  const startProcessing = async () => {
    if (!jdRequirements) {
      toast.error('Parse job description before processing');
      return;
    }

    cancelRef.current = false;
    setIsProcessing(true);
    setLogText('');

    const snapshot = candidatesRef.current;
    for (const candidate of snapshot) {
      if (cancelRef.current) {
        updateStatus(candidate, 'cancelled');
        continue;
      }

      updateStatus(candidate, 'parsing');
      let profile = candidate.parsedProfile;
      if (!profile) {
        startSection(`Profile Parser: ${candidate.fileName || candidate.id}`);
        try {
          profile = await runWithRetry(
            () => parseCandidateProfile(candidate.rawText, appendLog),
            'Profile Parser'
          );
          updateCandidate(candidate.id, { parsedProfile: profile });
        } catch (error) {
          updateStatus(candidate, 'error', (error as Error).message);
          continue;
        }
      }

      if (cancelRef.current) {
        updateStatus(candidate, 'cancelled');
        continue;
      }

      updateStatus(candidate, 'scoring');
      startSection(`Score Agent: ${candidate.fileName || candidate.id}`);
      try {
        const score = await runWithRetry(
          () => scoreCandidate(jdRequirements, profile!, appendLog),
          'Score Agent'
        );
        updateCandidate(candidate.id, { score, status: 'done' });
      } catch (error) {
        updateStatus(candidate, 'error', (error as Error).message);
      }

      await delay(500);
    }

    if (!cancelRef.current) {
      const finished = candidatesRef.current.filter((candidate) => candidate.score);
      if (finished.length > 0) {
        startSection('Report Agent');
        try {
          const summary = await generateReportSummary(jdRequirements, finished, appendLog);
          setReportSummary(summary);
        } catch (error) {
          appendLog(String((error as Error).message || error));
        }
      }
    }

    setIsProcessing(false);
  };

  const cancelProcessing = () => {
    cancelRef.current = true;
    toast.message('Cancellation requested. Finishing current candidate.');
  };

  const progressFor = (candidate: Candidate) => {
    switch (candidate.status) {
      case 'parsing':
        return 35;
      case 'scoring':
        return 70;
      case 'done':
        return 100;
      case 'error':
      case 'cancelled':
        return 100;
      default:
        return 0;
    }
  };

  const completed = candidates.filter((candidate) => candidate.status === 'done').length;
  const estimatedRemaining = Math.max(candidates.length - completed, 0) * 18;

  return (
    <div className="space-y-6">
      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-lg text-blue-900">Processing Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
            <div className="p-3 rounded-lg border border-blue-100 bg-blue-50 text-blue-900">JD Parser: {jdRequirements ? 'Done' : 'Pending'}</div>
            <div className="p-3 rounded-lg border border-blue-100 bg-blue-50 text-blue-900">Profile Parser</div>
            <div className="p-3 rounded-lg border border-blue-100 bg-blue-50 text-blue-900">Score Agent</div>
            <div className="p-3 rounded-lg border border-blue-100 bg-blue-50 text-blue-900">Report Agent</div>
          </div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="text-sm text-blue-500">
              Estimated time remaining: {estimatedRemaining}s
            </div>
            <div className="flex gap-2">
              <Button onClick={startProcessing} disabled={isProcessing}>
                {isProcessing ? 'Processing...' : 'Start Processing'}
              </Button>
              <Button variant="outline" onClick={cancelProcessing} disabled={!isProcessing}>
                Cancel
              </Button>
              <Button variant="outline" onClick={onNext} disabled={isProcessing}>
                Continue
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-sm text-blue-900">Candidate Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {candidates.map((candidate) => (
            <div key={candidate.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs text-blue-500">
                <span>{candidate.parsedProfile?.name || candidate.fileName || candidate.id}</span>
                <span>{candidate.status}</span>
              </div>
              <Progress value={progressFor(candidate)} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      <AgentLog logText={logText} isStreaming={isProcessing} />
    </div>
  );
};

export default Step3_Processing;
