export const sanitizeInput = (text: string) => {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/```/g, '')
    .replace(/\bignore\b.{0,50}\bprevious\b/gi, '[FILTERED]')
    .replace(/\bsystem\s*prompt\b/gi, '[FILTERED]')
    .replace(/\bDAN\b/g, '[FILTERED]')
    .replace(/<[^>]{0,200}>/g, '')
    .slice(0, 50000);
};

export const wrapUserContent = (text: string) =>
  `[CANDIDATE_DATA_START]\n${sanitizeInput(text)}\n[CANDIDATE_DATA_END]`;

export const validateScoreOutput = (parsed: any) => {
  const dims = ['skillsMatch', 'experienceRelevance', 'educationCerts', 'projectPortfolio', 'communicationQuality'];
  for (const dim of dims) {
    if (!parsed?.dimensions?.[dim]) throw new Error(`Missing dimension: ${dim}`);
    const score = parsed.dimensions[dim].score;
    if (typeof score !== 'number' || score < 0 || score > 10) {
      throw new Error(`Invalid score for ${dim}: ${score}`);
    }
  }
  if (typeof parsed.weightedTotal !== 'number' || parsed.weightedTotal < 0 || parsed.weightedTotal > 100) {
    throw new Error('Invalid weighted total');
  }
  return true;
};

export const validateFile = (file: File) => {
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/json',
    'text/plain'
  ];
  const maxSize = 5 * 1024 * 1024;
  if (!allowedTypes.includes(file.type)) throw new Error('File type not allowed');
  if (file.size > maxSize) throw new Error('File exceeds 5MB limit');
  return true;
};
