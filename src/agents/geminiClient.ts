import { GoogleGenerativeAI } from '@google/generative-ai';
import { getGeminiApiKey } from '@/services/geminiClient';

const MODEL_NAME = 'gemini-2.5-flash-lite';

const getClient = (apiKey: string) => new GoogleGenerativeAI(apiKey);

export const callGemini = async (
  prompt: string,
  onStream?: (chunk: string) => void
): Promise<string> => {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('Missing Gemini API key in sessionStorage');
  }

  const genAI = getClient(apiKey);
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  if (onStream) {
    const result = await model.generateContentStream(prompt);
    let fullText = '';
    for await (const chunk of result.stream) {
      const text = chunk.text();
      fullText += text;
      onStream(text);
    }
    return fullText;
  }

  const result = await model.generateContent(prompt);
  return result.response.text();
};

export const parseJSON = (text: string) => {
  const clean = text.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
};

export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
