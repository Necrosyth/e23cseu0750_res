import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResumeListItem } from '@/types/Resume';
import { getResumes, deleteResume } from '@/services/resumeService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Eye, Trash, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/use-toast';
import gsap from 'gsap';

export default function HistoryPage() {
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  // Load resumes when component mounts
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const loadResumes = async () => {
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
  }, [isAuthenticated, navigate]);

  // GSAP animation
  useEffect(() => {
    const tl = gsap.timeline();
    tl.from('.history-header', { opacity: 0, y: -20, duration: 0.5, ease: 'power3.out' });
    tl.from('.history-item', { 
      opacity: 0, 
      y: 30, 
      stagger: 0.1, 
      duration: 0.4, 
      ease: 'power2.out' 
    }, '-=0.2');
    
    return () => {
      tl.kill();
    };
  }, [resumes]);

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

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 history-header">
          <div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate('/')}
              className="flex items-center gap-1 mb-2"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Home
            </Button>
            <h1 className="text-3xl font-bold gradient-text">Resume History</h1>
            {user && <p className="text-muted-foreground mt-1">Viewing resume history for {user.email}</p>}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <p>Loading your resume history...</p>
          </div>
        ) : resumes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-8">
              <p className="text-muted-foreground text-center mb-4">
                No saved resumes yet. Analyze a resume to get started.
              </p>
              <Button onClick={() => navigate('/')}>Back to Resume Analyzer</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resumes.map((resume, index) => (
              <Card 
                key={resume.id} 
                className="history-item cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => handleResumeClick(resume.id)}
                data-index={index}
              >
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{resume.title}</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-primary hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResumeClick(resume.id);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={(e) => handleDeleteClick(e, resume.id)}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardDescription>
                    <div className="flex flex-wrap gap-x-4 text-xs mt-1">
                      <div className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        <span>
                          {new Date(resume.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        <span>
                          {formatDistanceToNow(new Date(resume.updatedAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {resume.description || 'Click to view resume details and analysis results'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
} 