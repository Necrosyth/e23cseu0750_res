import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type { ReactNode } from 'react';
import type { Candidate, JdRequirements, OverrideEntry } from '@/types/Screening';

const STORAGE_KEY = 'screening_state_v1';

type AppState = {
  jdText: string;
  jdRequirements: JdRequirements | null;
  candidates: Candidate[];
  overrideLog: OverrideEntry[];
  reportSummary: string;
};

type Action =
  | { type: 'set-jd-text'; payload: string }
  | { type: 'set-jd-requirements'; payload: JdRequirements | null }
  | { type: 'set-candidates'; payload: Candidate[] }
  | { type: 'add-candidates'; payload: Candidate[] }
  | { type: 'update-candidate'; payload: { id: string; patch: Partial<Candidate> } }
  | { type: 'remove-candidate'; payload: string }
  | { type: 'set-override-log'; payload: OverrideEntry[] }
  | { type: 'add-override-log'; payload: OverrideEntry }
  | { type: 'set-report-summary'; payload: string }
  | { type: 'reset' };

const defaultState: AppState = {
  jdText: '',
  jdRequirements: null,
  candidates: [],
  overrideLog: [],
  reportSummary: ''
};

const loadState = (): AppState => {
  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      ...parsed
    } as AppState;
  } catch {
    return defaultState;
  }
};

const reducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'set-jd-text':
      return { ...state, jdText: action.payload };
    case 'set-jd-requirements':
      return { ...state, jdRequirements: action.payload };
    case 'set-candidates':
      return { ...state, candidates: action.payload };
    case 'add-candidates':
      return { ...state, candidates: [...state.candidates, ...action.payload] };
    case 'update-candidate':
      return {
        ...state,
        candidates: state.candidates.map((candidate) =>
          candidate.id === action.payload.id
            ? { ...candidate, ...action.payload.patch }
            : candidate
        )
      };
    case 'remove-candidate':
      return {
        ...state,
        candidates: state.candidates.filter((candidate) => candidate.id !== action.payload)
      };
    case 'set-override-log':
      return { ...state, overrideLog: action.payload };
    case 'add-override-log':
      return { ...state, overrideLog: [...state.overrideLog, action.payload] };
    case 'set-report-summary':
      return { ...state, reportSummary: action.payload };
    case 'reset':
      return defaultState;
    default:
      return state;
  }
};

type AppContextValue = AppState & {
  setJdText: (value: string) => void;
  setJdRequirements: (value: JdRequirements | null) => void;
  setCandidates: (value: Candidate[]) => void;
  addCandidates: (value: Candidate[]) => void;
  updateCandidate: (id: string, patch: Partial<Candidate>) => void;
  removeCandidate: (id: string) => void;
  setOverrideLog: (value: OverrideEntry[]) => void;
  addOverrideLog: (value: OverrideEntry) => void;
  setReportSummary: (value: string) => void;
  resetAll: () => void;
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, defaultState, loadState);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const value = useMemo<AppContextValue>(() => ({
    ...state,
    setJdText: (value) => dispatch({ type: 'set-jd-text', payload: value }),
    setJdRequirements: (value) => dispatch({ type: 'set-jd-requirements', payload: value }),
    setCandidates: (value) => dispatch({ type: 'set-candidates', payload: value }),
    addCandidates: (value) => dispatch({ type: 'add-candidates', payload: value }),
    updateCandidate: (id, patch) => dispatch({ type: 'update-candidate', payload: { id, patch } }),
    removeCandidate: (id) => dispatch({ type: 'remove-candidate', payload: id }),
    setOverrideLog: (value) => dispatch({ type: 'set-override-log', payload: value }),
    addOverrideLog: (value) => dispatch({ type: 'add-override-log', payload: value }),
    setReportSummary: (value) => dispatch({ type: 'set-report-summary', payload: value }),
    resetAll: () => dispatch({ type: 'reset' })
  }), [state]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};
