import React, { useState } from 'react';
import { Wand2, Send, Loader2, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

// Import from the same service we use for resume analysis
import { generateCustomQuestions } from '@/services/geminiService';

interface CustomQuestionGeneratorProps {
  resumeText: string;
  jobTitle: string;
  matchedSkills: string[];
  existingQuestions: string[];
  onAddQuestion: (question: string) => void;
  jobType?: string;
}

const CustomQuestionGenerator: React.FC<CustomQuestionGeneratorProps> = ({
  resumeText,
  jobTitle,
  matchedSkills,
  existingQuestions,
  onAddQuestion,
  jobType = 'tech'
}) => {
  const [prompt, setPrompt] = useState('');
  const [generatedQuestions, setGeneratedQuestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  
  // Key resume points to highlight for the interviewer
  const keyResumePoints = (Array.isArray(matchedSkills) ? matchedSkills : [])
    .filter(skill => skill && typeof skill === 'string')
    .slice(0, 5)
    .map(skill => {
      try {
        // Extract a relevant context from the resume for this skill if available
        const skillLower = skill.toLowerCase();
        
        // Find sentences that mention this skill
        const sentences = (resumeText || '').split(/[.!?]+/).filter(s => s && s.trim && s.trim().length > 0);
        const relevantSentences = sentences.filter(s => {
          try {
            const sentenceLower = s.toLowerCase();
            return sentenceLower.includes(skillLower) || 
              skillLower.split(' ').some(word => word && sentenceLower.includes(word));
          } catch (e) {
            console.error('Error processing sentence:', e);
            return false;
          }
        });
        
        return {
          skill,
          context: relevantSentences.length > 0 
            ? relevantSentences[0].trim() 
            : `Candidate has experience with ${skill}`
        };
      } catch (e) {
        console.error('Error processing skill:', e);
        return {
          skill: skill || 'Unknown skill',
          context: `Candidate has included this in their resume`
        };
      }
    });
  
  // Generate example prompts based on job type
  const getExamplePrompts = (): string[] => {
    const commonPrompts = [
      `Generate 3 questions to assess the candidate's experience in the ${jobTitle} role`,
      `Ask about the candidate's biggest achievement in their previous role`,
      `Behavioral questions to assess problem-solving skills in challenging situations`,
      `Questions to evaluate leadership and team collaboration skills`,
      `Generate scenario-based questions for a ${jobTitle} position`
    ];
    
    // Add job type specific prompts
    if (jobType === 'tech') {
      return [
        `Generate 3 technical questions to test proficiency in ${Array.isArray(matchedSkills) && matchedSkills[0] ? matchedSkills[0] : 'the candidate\'s primary skill'}`,
        `Ask about experience implementing ${Array.isArray(matchedSkills) && matchedSkills[1] ? matchedSkills[1] : 'relevant technologies'} in real-world projects`,
        `Questions to evaluate depth of knowledge in ${Array.isArray(matchedSkills) ? matchedSkills.filter(s => s && typeof s === 'string').slice(0, 3).join(', ') : 'relevant skills'}`,
        ...commonPrompts
      ];
    } else if (jobType === 'marketing') {
      return [
        `Generate questions about the candidate's experience with digital marketing campaigns`,
        `Questions to evaluate the candidate's social media strategy skills`,
        `Ask about the candidate's experience with SEO and content marketing`,
        `Questions about measuring marketing ROI and analytics`,
        ...commonPrompts
      ];
    } else if (jobType === 'healthcare') {
      return [
        `Generate questions about patient care and bedside manner`,
        `Questions to evaluate clinical decision-making skills`,
        `Ask about experience with healthcare regulatory compliance`,
        `Questions about managing difficult patient situations`,
        ...commonPrompts
      ];
    } else if (jobType === 'finance') {
      return [
        `Generate questions about financial analysis and reporting experience`,
        `Questions to evaluate knowledge of accounting principles and regulations`,
        `Ask about experience with financial forecasting and budgeting`,
        `Questions about risk management and compliance`,
        ...commonPrompts
      ];
    } else {
      return commonPrompts;
    }
  };
  
  // Example prompts to help the user
  const examplePrompts = getExamplePrompts();
  
  // Handle generating questions
  const handleGenerateQuestions = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt for generating questions');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const questions = await generateCustomQuestions(resumeText, jobTitle, matchedSkills, prompt, jobType);
      setGeneratedQuestions(questions);
    } catch (error) {
      console.error('Error generating questions:', error);
      toast.error('Failed to generate questions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle copying a question to clipboard
  const handleCopyQuestion = (index: number) => {
    navigator.clipboard.writeText(generatedQuestions[index]);
    setCopiedIndex(index);
    toast.success('Question copied to clipboard');
    
    // Reset the copy icon after 2 seconds
    setTimeout(() => {
      setCopiedIndex(null);
    }, 2000);
  };
  
  // Handle adding a question to the list
  const handleAddQuestion = (question: string) => {
    onAddQuestion(question);
    toast.success('Question added to interview list');
  };
  
  // Handle using an example prompt
  const handleUseExample = (example: string) => {
    setPrompt(example);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Custom Question Generator</CardTitle>
        <CardDescription>
          Generate interview questions powered by Computing Mind Technology for {jobType === 'tech' ? 'technical' : jobType} roles
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="generator">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="generator">Question Generator</TabsTrigger>
            <TabsTrigger value="insights">Resume Insights</TabsTrigger>
          </TabsList>
          
          <TabsContent value="generator" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div>
                <Textarea
                  placeholder="Describe the type of interview questions you want to generate..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
                
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground mb-1">Example prompts:</p>
                  <div className="flex flex-wrap gap-2">
                    {examplePrompts.map((example, i) => (
                      <Button 
                        key={i} 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleUseExample(example)}
                        className="text-xs"
                      >
                        {example.length > 40 ? example.substring(0, 40) + '...' : example}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              
              <Button 
                onClick={handleGenerateQuestions} 
                disabled={isLoading || !prompt.trim()}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 mr-2" />
                    Generate Questions
                  </>
                )}
              </Button>
            </div>
            
            {generatedQuestions.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-medium mb-2">Generated Questions</h3>
                <ScrollArea className="h-[350px] rounded-md border p-4">
                  <div className="space-y-4">
                    {generatedQuestions.map((question, index) => (
                      <div key={index} className="p-3 bg-secondary/20 rounded-md">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{question}</p>
                        <div className="flex justify-end mt-2 gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleCopyQuestion(index)}
                            title="Copy to clipboard"
                          >
                            {copiedIndex === index ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <Button 
                            variant="default" 
                            size="sm" 
                            onClick={() => handleAddQuestion(question)}
                            title="Add to interview questions"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="insights" className="space-y-4 mt-4">
            <div>
              <h3 className="text-lg font-medium mb-2">Key Resume Points for Interview</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Use these insights to guide your interview questions and focus on relevant experience
              </p>
              
              <div className="space-y-3">
                {keyResumePoints.length > 0 ? (
                  keyResumePoints.map((point, index) => (
                    <div key={index} className="p-3 bg-primary/5 rounded-md">
                      <p className="text-sm font-medium">{point.skill}</p>
                      <p className="text-xs text-muted-foreground mt-1">{point.context}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No key points detected from the resume</p>
                )}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-2">Current Interview Questions</h3>
              <div className="space-y-2">
                {existingQuestions.length > 0 ? (
                  existingQuestions.map((question, index) => (
                    <div key={index} className="p-2 border-l-2 border-primary">
                      <p className="text-xs text-muted-foreground">Question {index + 1}</p>
                      <p className="text-sm">{question}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No interview questions added yet</p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default CustomQuestionGenerator; 