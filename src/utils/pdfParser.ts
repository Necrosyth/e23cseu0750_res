import { extractPdfText } from '@/lib/pdf/extractText';
import { cleanExtractedText } from '@/utils/textCleaningUtils';

export const parsePdfFile = async (file: File): Promise<string> => {
  const result = await extractPdfText(file);
  return cleanExtractedText(result.text || '');
};
