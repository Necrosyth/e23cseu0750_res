import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

type SidebarProps = {
  steps: string[];
  currentStep: number;
  canNavigateTo: (index: number) => boolean;
  onStepChange: (index: number) => void;
};

const Sidebar = ({ steps, currentStep, canNavigateTo, onStepChange }: SidebarProps) => {
  return (
    <aside className="w-full md:w-64 bg-white border-r border-blue-100 h-full">
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-blue-900">Shortlist Flow</h2>
          <p className="text-xs text-blue-500">JD to ranked shortlist</p>
        </div>
        <div className="space-y-2">
          {steps.map((step, index) => {
            const active = index === currentStep;
            const completed = index < currentStep;
            const disabled = !canNavigateTo(index);
            return (
              <Button
                key={step}
                variant="ghost"
                className={`w-full justify-between border border-transparent ${
                  active
                    ? 'bg-blue-50 text-blue-900 border-blue-200'
                    : 'text-blue-700 hover:bg-blue-50'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={() => !disabled && onStepChange(index)}
                disabled={disabled}
              >
                <span className="flex items-center gap-2">
                  <span className={`text-xs font-semibold ${active ? 'text-blue-700' : 'text-blue-400'}`}>
                    {index + 1}.
                  </span>
                  <span className="text-sm font-medium">{step}</span>
                </span>
                {completed && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
              </Button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
