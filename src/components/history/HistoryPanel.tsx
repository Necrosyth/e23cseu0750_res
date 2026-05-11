import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResumeListItem } from '@/types/Resume';
import { getResumes, deleteResume } from '@/services/resumeService';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Trash } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/use-toast';

export default function HistoryPanel() {
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Load resumes when component mounts and user is authenticated
  useEffect(() => {
    const loadResumes = async () => {
      if (!isAuthenticated) return;
      
      setIsLoading(true);
      try {
        const data = await getResumes();
        setResumes(data);
      } catch (error) {
        console.error('Failed to load resumes:', error);
        toast({
          title: 'Error loading resumes',
          description: 'Please try again later.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadResumes();
  }, [isAuthenticated]);

  // Handle resume selection
  const handleResumeClick = (id: string) => {
    navigate(`/resume/${id}`);
  };

  // Handle resume deletion
  const handleDeleteClick = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Prevent navigation
    
    if (!confirm('Are you sure you want to delete this resume?')) {
      return;
    }
    
    try {
      await deleteResume(id);
      setResumes(prevResumes => prevResumes.filter(resume => resume.id !== id));
      toast({
        title: 'Resume deleted',
        description: 'The resume was successfully deleted.',
      });
    } catch (error) {
      console.error('Failed to delete resume:', error);
      toast({
        title: 'Error deleting resume',
        description: 'Please try again later.',
        variant: 'destructive',
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Resume History</CardTitle>
          <CardDescription>Sign in to view your resume history</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full h-[calc(100vh-4rem)]">
      <CardHeader>
        <CardTitle>Resume History</CardTitle>
        <CardDescription>
          {resumes.length > 0
            ? `You have ${resumes.length} saved resume(s)`
            : 'No saved resumes yet'}
        </CardDescription>
      </CardHeader>
      <Separator />
      <ScrollArea className="h-[calc(100%-8rem)]">
        <CardContent className="pt-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-20">
              <p>Loading resumes...</p>
            </div>
          ) : resumes.length === 0 ? (
            <div className="flex justify-center items-center h-20 text-center">
              <p className="text-muted-foreground">
                No saved resumes yet. Analyze a resume to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {resumes.map((resume) => (
                <div
                  key={resume.id}
                  className="border rounded-lg p-4 cursor-pointer hover:bg-accent"
                  onClick={() => handleResumeClick(resume.id)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{resume.title}</h3>
                      <div className="flex items-center text-xs text-muted-foreground mt-1">
                        <Calendar className="h-3 w-3 mr-1" />
                        <span>
                          {new Date(resume.createdAt).toLocaleDateString()}
                        </span>
                        <Clock className="h-3 w-3 mx-1 ml-2" />
                        <span>
                          {formatDistanceToNow(new Date(resume.updatedAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDeleteClick(e, resume.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </ScrollArea>
      <CardFooter className="border-t p-4 bg-muted/50">
        <div className="text-xs text-muted-foreground">
          Resumes are saved to your account and can be accessed anytime.
        </div>
      </CardFooter>
    </Card>
  );
} 