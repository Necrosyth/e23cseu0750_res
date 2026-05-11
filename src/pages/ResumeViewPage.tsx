import { useParams } from 'react-router-dom';
import ResumeViewer from '@/components/resume/ResumeViewer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ResumeViewPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold">Resume Details</h1>
      
      {id ? (
        <ResumeViewer />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Resume Selected</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Please select a resume from your history to view.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 