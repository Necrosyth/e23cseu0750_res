import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { calcWeightedTotal, RUBRIC } from '@/constants/rubric';
import type { Candidate, ReportData } from '@/types/Screening';

const getCandidateName = (candidate: Candidate, index: number) =>
  candidate.parsedProfile?.name || candidate.fileName || `Candidate ${index + 1}`;

const getEffectiveTotal = (candidate: Candidate) => {
  if (!candidate.score) return 0;
  const overrides = candidate.overrides || {};
  const dimensions = { ...candidate.score.dimensions };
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

export const exportPDF = (data: ReportData) => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  const candidates = data.candidates.filter((candidate) => candidate.score);
  const ranked = [...candidates].sort((a, b) => getEffectiveTotal(b) - getEffectiveTotal(a));

  doc.setFontSize(20);
  doc.text('Shortlist Report', margin, 60);
  doc.setFontSize(12);
  doc.text(`Job Title: ${data.jobTitle || 'Role'}`, margin, 90);
  doc.text(`Date: ${data.generatedAt}`, margin, 110);
  doc.text(`Total Applicants: ${data.candidates.length}`, margin, 130);
  doc.text(`Shortlisted Count: ${ranked.length}`, margin, 150);
  doc.text(`Model: ${data.model}`, margin, 170);

  doc.addPage();
  doc.setFontSize(16);
  doc.text('Executive Summary', margin, 60);
  doc.setFontSize(11);
  const summaryLines = doc.splitTextToSize(data.reportSummary || '', pageWidth - margin * 2);
  doc.text(summaryLines, margin, 85);

  doc.addPage();
  doc.setFontSize(16);
  doc.text('Ranked Candidates', margin, 60);

  autoTable(doc, {
    startY: 80,
    head: [[
      'Rank',
      'Name',
      'Recommendation',
      'Skills',
      'Exp',
      'Edu',
      'Portfolio',
      'Comm',
      'Total'
    ]],
    body: ranked.map((candidate, index) => {
      const score = candidate.score;
      return [
        String(index + 1),
        getCandidateName(candidate, index),
        score?.recommendation || '',
        String(score?.dimensions.skillsMatch.score ?? 0),
        String(score?.dimensions.experienceRelevance.score ?? 0),
        String(score?.dimensions.educationCerts.score ?? 0),
        String(score?.dimensions.projectPortfolio.score ?? 0),
        String(score?.dimensions.communicationQuality.score ?? 0),
        getEffectiveTotal(candidate).toFixed(1)
      ];
    })
  });

  const topCandidates = ranked.slice(0, 5);
  topCandidates.forEach((candidate, index) => {
    doc.addPage();
    doc.setFontSize(16);
    doc.text(`Candidate Detail: ${getCandidateName(candidate, index)}`, margin, 60);

    const score = candidate.score;
    doc.setFontSize(11);
    doc.text(`Recommendation: ${score?.recommendation || ''}`, margin, 85);
    doc.text(`Weighted Total: ${getEffectiveTotal(candidate).toFixed(1)}`, margin, 105);

    const summary = score?.summaryNarrative || '';
    const summaryText = doc.splitTextToSize(summary, pageWidth - margin * 2);
    doc.text(summaryText, margin, 130);

    autoTable(doc, {
      startY: 180,
      head: [['Dimension', 'Score', 'Justification']],
      body: score
        ? Object.entries(score.dimensions).map(([key, value]) => [
            key,
            String(value.score),
            value.justification
          ])
        : []
    });

    if (score?.topStrengths?.length) {
      const y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 20 : 420;
      doc.text(`Top Strengths: ${score.topStrengths.join(', ')}`, margin, y);
    }
    if (score?.keyGaps?.length) {
      const y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 40 : 450;
      doc.text(`Key Gaps: ${score.keyGaps.join(', ')}`, margin, y);
    }
  });

  doc.addPage();
  doc.setFontSize(16);
  doc.text('Override Audit Log', margin, 60);

  if (data.overrideLog.length === 0) {
    doc.setFontSize(11);
    doc.text('No overrides were applied.', margin, 85);
  } else {
    autoTable(doc, {
      startY: 80,
      head: [['Candidate', 'Dimension', 'Original', 'Override', 'Reason', 'Timestamp']],
      body: data.overrideLog.map((entry) => [
        entry.candidateName,
        entry.dimension,
        String(entry.originalScore),
        String(entry.newScore),
        entry.reason,
        entry.timestamp
      ])
    });
  }

  doc.addPage();
  doc.setFontSize(16);
  doc.text('Security and Methodology', margin, 60);
  doc.setFontSize(11);
  const notes = [
    `Model: ${data.model}`,
    `Agent framework: ${data.agentFramework}`,
    'Prompt injection filtering and content wrapping enabled',
    'Session-only API key handling enabled',
    'Output validation enforced for scoring results',
    'File type and size validation applied',
    'Human override trail recorded'
  ];
  doc.text(notes, margin, 85);

  doc.setFontSize(11);
  doc.text(
    'Disclaimer: AI-assisted screening. Final hiring decisions must be made by qualified HR personnel.',
    margin,
    240,
    { maxWidth: pageWidth - margin * 2 }
  );

  doc.addPage();
  doc.setFontSize(16);
  doc.text('Scoring Rubric (Mandatory Output Format)', margin, 60);
  autoTable(doc, {
    startY: 85,
    head: [['Dimension', 'Weight', '0 - Poor', '5 - Average', '10 - Excellent']],
    body: RUBRIC.map((dim) => [
      dim.label,
      dim.weightLabel,
      dim.descriptors[0] || '',
      dim.descriptors[5] || '',
      dim.descriptors[10] || ''
    ])
  });
  const rubricNoteY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 20 : 260;
  doc.setFontSize(11);
  doc.text(
    'The agent must print dimension-level scores, the weighted total, and a one-line justification per dimension.',
    margin,
    rubricNoteY,
    { maxWidth: pageWidth - margin * 2 }
  );

  doc.save(`shortlist-report-${Date.now()}.pdf`);
};
