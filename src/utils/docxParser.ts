import { cleanExtractedText } from '@/utils/textCleaningUtils';

export const parseDocxFile = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const mammoth = await import('mammoth/mammoth.browser');
  const result = await (mammoth as any).extractRawText({ arrayBuffer });
  return cleanExtractedText(result?.value || '');
};
