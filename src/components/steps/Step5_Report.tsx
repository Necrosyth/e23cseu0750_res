import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAppContext } from '@/contexts/AppContext';
import { exportPDF } from '@/utils/exportPDF';
import { exportJSON } from '@/utils/exportJSON';
import { exportHTML } from '@/utils/exportHTML';
import type { ReportData } from '@/types/Screening';

const Step5_Report = () => {
  const { jdRequirements, candidates, overrideLog, reportSummary } = useAppContext();

  const reportData: ReportData = {
    jobTitle: jdRequirements?.jobTitle || 'Role',
    jdRequirements,
    candidates,
    overrideLog,
    reportSummary,
    model: 'gemini-2.5-flash-lite',
    agentFramework: 'Custom JS Agents',
    generatedAt: new Date().toISOString()
  };

  const handleExportJSON = () => {
    exportJSON(
      {
        metadata: {
          jobTitle: reportData.jobTitle,
          date: reportData.generatedAt,
          model: reportData.model,
          agentFramework: reportData.agentFramework
        },
        jdRequirements: reportData.jdRequirements,
        candidates: reportData.candidates,
        overrideLog: reportData.overrideLog,
        securityLog: [
          'Prompt sanitization enabled',
          'Session-only API key handling enabled',
          'Human override trail enabled',
          'Output validation enforced'
        ]
      },
      `shortlist-report-${Date.now()}.json`
    );
  };

  return (
    <div className="space-y-6">
      <Card className="border-blue-100">
        <CardHeader>
          <CardTitle className="text-lg text-blue-900">Report Preview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1 text-sm text-blue-700">
            <div><strong>Job Title:</strong> {reportData.jobTitle}</div>
            <div><strong>Date:</strong> {reportData.generatedAt}</div>
            <div><strong>Total Applicants:</strong> {reportData.candidates.length}</div>
            <div><strong>Model:</strong> {reportData.model}</div>
          </div>
          <div className="text-sm text-blue-700">
            <strong>Executive Summary:</strong>
            <p className="mt-2 text-blue-600">{reportSummary || 'Run processing to generate the summary.'}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => exportPDF(reportData)}>Export PDF</Button>
            <Button variant="outline" onClick={handleExportJSON}>Export JSON</Button>
            <Button variant="outline" onClick={() => exportHTML(reportData, `shortlist-report-${Date.now()}.html`)}>
              Export HTML
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Step5_Report;
