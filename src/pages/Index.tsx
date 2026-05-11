import { useEffect, useMemo, useState } from 'react';
import { AppProvider, useAppContext } from '@/contexts/AppContext';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import Step1_JDUpload from '@/components/steps/Step1_JDUpload';
import Step2_CandidateIngestion from '@/components/steps/Step2_CandidateIngestion';
import Step3_Processing from '@/components/steps/Step3_Processing';
import Step4_Shortlist from '@/components/steps/Step4_Shortlist';
import Step5_Report from '@/components/steps/Step5_Report';

const steps = [
  'JD Upload',
  'Candidate Ingestion',
  'Processing',
  'Shortlist',
  'Report'
];

const STEP_STORAGE_KEY = 'screening_step_v1';

const ScreeningFlow = () => {
  const { jdRequirements, candidates, resetAll } = useAppContext();
  const [currentStep, setCurrentStep] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const saved = window.localStorage.getItem(STEP_STORAGE_KEY);
    return saved ? Number(saved) : 0;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STEP_STORAGE_KEY, String(currentStep));
  }, [currentStep]);

  const scoredCount = candidates.filter((candidate) => candidate.score).length;

  const canNavigateTo = (index: number) => {
    if (index === 0) return true;
    if (index === 1) return Boolean(jdRequirements?.jobTitle);
    if (index === 2) return Boolean(jdRequirements?.jobTitle) && candidates.length > 0;
    if (index === 3) return scoredCount > 0;
    if (index === 4) return scoredCount > 0;
    return true;
  };

  const handleStepChange = (index: number) => {
    if (canNavigateTo(index)) setCurrentStep(index);
  };

  useEffect(() => {
    if (!canNavigateTo(currentStep)) {
      setCurrentStep(0);
    }
  }, [currentStep, jdRequirements, candidates.length, scoredCount]);

  const stepContent = useMemo(() => {
    switch (currentStep) {
      case 0:
        return <Step1_JDUpload onNext={() => handleStepChange(1)} />;
      case 1:
        return <Step2_CandidateIngestion onNext={() => handleStepChange(2)} />;
      case 2:
        return <Step3_Processing onNext={() => handleStepChange(3)} />;
      case 3:
        return <Step4_Shortlist onNext={() => handleStepChange(4)} />;
      case 4:
        return <Step5_Report />;
      default:
        return null;
    }
  }, [currentStep]);

  const handleReset = () => {
    resetAll();
    setCurrentStep(0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
      <div className="flex flex-col md:flex-row min-h-screen">
        <Sidebar
          steps={steps}
          currentStep={currentStep}
          canNavigateTo={canNavigateTo}
          onStepChange={handleStepChange}
        />
        <main className="flex-1 p-6">
          <Header
            title="HR Resume and LinkedIn Shortlisting Agent"
            jobTitle={jdRequirements?.jobTitle}
            candidateCount={candidates.length}
            onReset={handleReset}
          />
          <div className="mt-6">{stepContent}</div>
        </main>
      </div>
    </div>
  );
};

const Index = () => (
  <AppProvider>
    <ScreeningFlow />
  </AppProvider>
);

export default Index;
