import { Button } from '@/components/ui/button';

type HeaderProps = {
  title: string;
  jobTitle?: string;
  candidateCount: number;
  onReset: () => void;
};

const Header = ({ title, jobTitle, candidateCount, onReset }: HeaderProps) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-900">{title}</h1>
        <p className="text-sm text-blue-500">
          {jobTitle ? `Job: ${jobTitle}` : 'No job parsed yet'}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-sm font-semibold border border-blue-100">
          Candidates: {candidateCount}
        </div>
        <Button variant="outline" onClick={onReset}>
          Reset Session
        </Button>
      </div>
    </div>
  );
};

export default Header;
