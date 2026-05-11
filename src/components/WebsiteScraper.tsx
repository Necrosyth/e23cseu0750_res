import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Globe, AlertCircle, Search, ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface WebsiteScraperProps {
  onRequirementsExtracted: (requirements: string[]) => void;
  isProcessing: boolean;
}

const WebsiteScraper = ({ onRequirementsExtracted, isProcessing }: WebsiteScraperProps) => {
  const [url, setUrl] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [scrapedContent, setScrapedContent] = useState('');
  const [showScrapedContent, setShowScrapedContent] = useState(false);
  const [extractedRequirements, setExtractedRequirements] = useState<string[]>([]);

  // Validate URL as user types
  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUrl(value);
    
    try {
      // Simple URL validation
      const urlObj = new URL(value);
      setIsValid(urlObj.protocol === 'http:' || urlObj.protocol === 'https:');
    } catch {
      setIsValid(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isValid) {
      toast.error('Please enter a valid URL');
      return;
    }
    
    setIsLoading(true);
    setScrapedContent('');
    setExtractedRequirements([]);
    
    try {
      // First, scrape the website content
      const scrapeResponse = await fetch('/api/resumes/scrape-job-requirements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });
      
      const scrapeData = await scrapeResponse.json();
      
      if (!scrapeResponse.ok) {
        throw new Error(scrapeData.error || 'Failed to scrape website');
      }
      
      if (!scrapeData.success || !scrapeData.content) {
        throw new Error('No content found on the website');
      }
      
      // Save the scraped content to display
      setScrapedContent(scrapeData.content);
      setShowScrapedContent(true);
      
      // Then, extract requirements from the content
      const extractResponse = await fetch('/api/resumes/extract-requirements-from-website', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          websiteContent: scrapeData.content,
        }),
      });
      
      const extractData = await extractResponse.json();
      
      if (!extractResponse.ok) {
        throw new Error(extractData.error || 'Failed to extract requirements');
      }
      
      if (extractData.success && extractData.requirements && extractData.requirements.length > 0) {
        setExtractedRequirements(extractData.requirements);
        onRequirementsExtracted(extractData.requirements);
        toast.success('Requirements extracted successfully');
      } else {
        toast.error('No requirements found on the website');
      }
    } catch (error) {
      console.error('Error scraping website:', error);
      toast.error((error as Error).message || 'Failed to extract requirements from website');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="glass w-full">
      <CardHeader>
        <CardTitle className="text-xl font-semibold gradient-text">
          Extract Requirements from Website
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  type="url"
                  placeholder="https://example.com/job-posting"
                  value={url}
                  onChange={handleUrlChange}
                  className="flex-1 bg-muted/50"
                  required
                  disabled={isLoading || isProcessing}
                />
                <Button 
                  type="submit" 
                  disabled={!isValid || isLoading || isProcessing}
                  className="gap-2"
                >
                  {isLoading ? (
                    'Scraping...'
                  ) : (
                    <>
                      <Search size={16} />
                      Scrape
                    </>
                  )}
                </Button>
              </div>
              
              <p className="text-xs text-muted-foreground">
                Enter the URL of a job posting to extract requirements
              </p>
            </div>

            {scrapedContent && (
              <div className="space-y-2 mt-4">
                <Collapsible 
                  open={showScrapedContent} 
                  onOpenChange={setShowScrapedContent}
                  className="border rounded-md p-2"
                >
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                      Scraped Content
                    </Label>
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="sm">
                        {showScrapedContent ? 'Hide' : 'Show'} Content
                      </Button>
                    </CollapsibleTrigger>
                  </div>
                  
                  <CollapsibleContent className="mt-2">
                    <Textarea 
                      value={scrapedContent} 
                      readOnly 
                      className="h-48 overflow-auto bg-muted/50"
                    />
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}
            
            {extractedRequirements.length > 0 && (
              <div className="space-y-2 mt-4">
                <Label className="text-sm font-medium">
                  Extracted Requirements
                </Label>
                <div className="border rounded-md p-3 bg-muted/30">
                  <ul className="list-disc pl-4 space-y-1">
                    {extractedRequirements.map((req, idx) => (
                      <li key={idx} className="text-sm">{req}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-xs gap-1 mt-1"
                    onClick={() => {
                      // Already handled via onRequirementsExtracted
                      toast.success('Requirements applied');
                    }}
                  >
                    <ClipboardCheck size={14} />
                    Use These Requirements
                  </Button>
                </div>
              </div>
            )}

            <Alert className="bg-muted/50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                This tool uses Puppeteer and MCP to scrape job listings from websites like Indeed, LinkedIn, Naukri.com, etc. Gemini AI will then extract the key requirements from the job posting.
              </AlertDescription>
            </Alert>

            <div className="flex items-center gap-2">
              <Globe size={16} className="text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                Example URLs: naukri.com job listings, LinkedIn job posts, Indeed job descriptions
              </p>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

// Add missing Label component
const Label = ({ className, children }: { className?: string, children: React.ReactNode }) => {
  return (
    <div className={`text-foreground font-medium ${className}`}>{children}</div>
  );
};

export default WebsiteScraper; 