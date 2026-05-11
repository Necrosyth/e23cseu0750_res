import { Button } from '@/components/ui/button';
import { exportReadmePDF } from '@/utils/exportReadmePDF';

const Docs = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <h1 className="text-3xl font-bold">Mandatory Disclosure</h1>
          <Button variant="outline" onClick={exportReadmePDF}>Export README PDF</Button>
        </div>
        <div className="space-y-3 text-sm leading-6">
          <p><strong>Model:</strong> gemini-2.5-flash-lite (Google Generative AI)</p>
          <p><strong>Agent Framework:</strong> Custom multi-agent JS pipeline</p>
          <p>- JD Parser Agent</p>
          <p>- Profile Parser Agent</p>
          <p>- Score Agent</p>
          <p>- Report Agent</p>
          <p className="pt-4"><strong>Security Mitigations</strong></p>
          <p>✅ Prompt injection: user content is wrapped and sanitized before prompts.</p>
          <p>✅ Data privacy: no server-side storage for AI processing context; key and session state are browser-local.</p>
          <p>✅ Credential handling: API key is stored in sessionStorage and never logged.</p>
          <p>✅ Output validation: structured output validators are available for score payloads.</p>
          <p>✅ File safety: type and size validation utility is implemented before parsing.</p>
          <p>✅ Human-in-the-loop: AI scores can be overridden; override actions are logged with reason and timestamp.</p>
          <p>✅ Bias disclaimer: final hiring decisions remain with qualified HR personnel.</p>
        </div>
      </div>
    </div>
  );
};

export default Docs;
