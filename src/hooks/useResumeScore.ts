import { useState, useEffect } from 'react';
import { calculateAtsScore, ScoreParams, ScoreResult } from '@/lib/ats/scoreEngine';

type ScoreState = {
  status: 'idle' | 'loading' | 'done' | 'error';
  data: ScoreResult | null;
  error?: Error;
};

/**
 * React hook for ATS scoring functionality
 * 
 * @param params Scoring parameters or null if not ready
 * @returns Score state with status, data, and error
 */
export function useResumeScore(params: ScoreParams | null): ScoreState {
  const [state, setState] = useState<ScoreState>({
    status: 'idle',
    data: null
  });
  
  useEffect(() => {
    // Reset or skip if no params provided
    if (!params) {
      setState({
        status: 'idle',
        data: null
      });
      return;
    }
    
    // Validate params
    if (!params.resumeText || !params.jobTitle || !params.requirements || params.requirements.length === 0) {
      setState({
        status: 'error',
        data: null,
        error: new Error('Missing required parameters for resume scoring')
      });
      return;
    }
    
    // Set loading state
    setState({
      status: 'loading',
      data: null
    });
    
    // Use setTimeout to ensure UI remains responsive
    const timeoutId = setTimeout(() => {
      try {
        // Calculate the score
        const scoreResult = calculateAtsScore(params);
        
        // Update state with results
        setState({
          status: 'done',
          data: scoreResult
        });
      } catch (error) {
        // Handle errors
        setState({
          status: 'error',
          data: null,
          error: error instanceof Error ? error : new Error('Unknown error calculating ATS score')
        });
      }
    }, 10);
    
    // Cleanup timeout on unmount or params change
    return () => clearTimeout(timeoutId);
  }, [params]);
  
  return state;
} 