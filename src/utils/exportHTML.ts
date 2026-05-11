import type { Candidate, ReportData } from '@/types/Screening';
import { calcWeightedTotal } from '@/constants/rubric';

const getEffectiveTotal = (candidate: Candidate) => {
  if (!candidate.score) return 0;
  const dimensions = { ...candidate.score.dimensions };
  const overrides = candidate.overrides || {};
  Object.keys(overrides).forEach((key) => {
    const entry = overrides[key as keyof typeof overrides];
    if (entry) {
      dimensions[key as keyof typeof dimensions] = {
        ...dimensions[key as keyof typeof dimensions],
        score: entry.newScore
      };
    }
  });
  return calcWeightedTotal(dimensions);
};

export const exportHTML = (data: ReportData, fileName: string) => {
  const ranked = [...data.candidates]
    .filter((candidate) => candidate.score)
    .sort((a, b) => {
      const scoreA = getEffectiveTotal(a);
      const scoreB = getEffectiveTotal(b);
      return scoreB - scoreA;
    });

  const rows = ranked
    .map((candidate, idx) => {
      const name = candidate.parsedProfile?.name || candidate.fileName || `Candidate ${idx + 1}`;
      const total = getEffectiveTotal(candidate).toFixed(1);
      return `<tr><td>${idx + 1}</td><td>${name}</td><td>${candidate.score?.recommendation || ''}</td><td>${total}</td></tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Shortlist Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1f2937; padding: 24px; }
    h1, h2 { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; }
    th { background: #f3f4f6; }
  </style>
</head>
<body>
  <h1>Shortlist Report</h1>
  <p><strong>Job Title:</strong> ${data.jobTitle || 'Role'}</p>
  <p><strong>Date:</strong> ${data.generatedAt}</p>
  <h2>Ranked Candidates</h2>
  <table>
    <thead>
      <tr><th>Rank</th><th>Name</th><th>Recommendation</th><th>Total</th></tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  <h2>Summary</h2>
  <p>${data.reportSummary || ''}</p>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
