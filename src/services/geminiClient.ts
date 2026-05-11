import { GoogleGenerativeAI, GenerativeModel, GenerationConfig } from '@google/generative-ai';

const MODEL_NAME = 'gemini-2.5-flash-lite';
const SESSION_KEY = 'gemini_api_key';

export function getGeminiApiKey(): string {
  if (typeof window !== 'undefined') {
    const fromSession = window.sessionStorage.getItem(SESSION_KEY);
    if (fromSession) return fromSession;
  }
  return (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
}

export function getGeminiModel(generationConfig?: GenerationConfig): GenerativeModel | null {
  const key = getGeminiApiKey();
  if (!key) return null;
  const genAI = new GoogleGenerativeAI(key);
  return genAI.getGenerativeModel({
    model: MODEL_NAME,
    ...(generationConfig ? { generationConfig } : {})
  });
}

export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
