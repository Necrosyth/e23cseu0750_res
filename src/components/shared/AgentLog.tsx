import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2 } from 'lucide-react';

type AgentLogProps = {
  logText: string;
  isStreaming: boolean;
};

const AgentLog = ({ logText, isStreaming }: AgentLogProps) => {
  return (
    <Card className="border-blue-100">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-blue-900">Agent Log</CardTitle>
          {isStreaming && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <ScrollArea className="h-64 rounded-md border border-blue-100 bg-blue-50/40 p-3">
          {logText ? (
            <pre className="whitespace-pre-wrap text-xs text-blue-900">{logText}</pre>
          ) : (
            <p className="text-xs text-blue-500">No agent output yet.</p>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default AgentLog;
