import { useState, useEffect } from 'react';
import { extractPdfText, ExtractResult } from '@/lib/pdf/extractText';

type PdfTextState = {
  status: 'idle' | 'loading' | 'done' | 'error';
  data: ExtractResult | null;
  error?: Error;
};

/**
 * React hook for PDF text extraction that handles loading state, progress, and cleanup
 * @param file PDF file to extract text from, or null if no file is selected
 * @returns Object containing status, data, and error
 */
export function usePdfText(file: File | null): PdfTextState {
  const [state, setState] = useState<PdfTextState>({
    status: 'idle',
    data: null
  });
  
  // Track if component is mounted
  const [isMounted, setIsMounted] = useState(true);
  
  useEffect(() => {
    // Set mounted flag, cleanup function will set it to false
    setIsMounted(true);
    
    // Reset state when file changes
    if (!file) {
      setState({
        status: 'idle',
        data: null
      });
      return;
    }
    
    // Check if file is a PDF
    if (!file.type.includes('pdf')) {
      setState({
        status: 'error',
        data: null,
        error: new Error('File is not a PDF')
      });
      return;
    }
    
    // Start extraction process
    setState({
      status: 'loading',
      data: null
    });
    
    let extractionAborted = false;
    
    const extractText = async () => {
      try {
        const result = await extractPdfText(file, {
          onProgress: (page, pct) => {
            // Only update progress if component is still mounted
            if (isMounted && !extractionAborted) {
              setState(prev => ({
                ...prev,
                status: 'loading'
              }));
            }
          }
        });
        
        // Update state only if component is still mounted
        if (isMounted && !extractionAborted) {
          setState({
            status: 'done',
            data: result
          });
        }
      } catch (error) {
        // Update error state only if component is still mounted
        if (isMounted && !extractionAborted) {
          setState({
            status: 'error',
            data: null,
            error: error instanceof Error ? error : new Error('Unknown error')
          });
        }
      }
    };
    
    extractText();
    
    // Cleanup function
    return () => {
      extractionAborted = true;
      setIsMounted(false);
    };
  }, [file]);
  
  return state;
} 