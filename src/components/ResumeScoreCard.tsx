import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Download, AlertCircle, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { ScoreResult } from '@/lib/ats/scoreEngine';

interface ResumeScoreCardProps {
  score: ScoreResult;
  onExport?: () => void;
}

const ResumeScoreCard: React.FC<ResumeScoreCardProps> = ({ score, onExport }) => {
  // Helper function to get score color
  const getScoreColor = (value: number) => {
    if (value >= 80) return 'text-emerald-500 dark:text-emerald-400';
    if (value >= 60) return 'text-amber-500 dark:text-amber-400';
    return 'text-rose-500 dark:text-rose-400';
  };

  // Helper function to get badge variant based on score
  const getBadgeVariant = (value: number) => {
    if (value >= 80) return 'success';
    if (value >= 60) return 'warning';
    return 'destructive';
  };

  // Helper function to get progress color
  const getProgressColor = (value: number) => {
    if (value >= 80) return 'bg-emerald-500';
    if (value >= 60) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  // Helper function to get icon based on score
  const getScoreIcon = (value: number) => {
    if (value >= 80) return <CheckCircle className="h-6 w-6 text-emerald-500" />;
    if (value >= 60) return <AlertTriangle className="h-6 w-6 text-amber-500" />;
    return <XCircle className="h-6 w-6 text-rose-500" />;
  };

  return (
    <Card className="shadow-md border border-gray-200 dark:border-gray-800">
      <CardHeader className="bg-secondary/20 pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-medium">ATS Score Analysis</CardTitle>
          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport}>
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          )}
        </div>
        <CardDescription>
          Automated evaluation of resume's ATS compatibility
        </CardDescription>
      </CardHeader>

      <div className="p-6 flex flex-col items-center">
        <div className="relative mb-4">
          <div className="flex items-center justify-center w-28 h-28 rounded-full border-8 border-gray-100 dark:border-gray-800">
            <div className="text-center">
              <span className={`text-4xl font-bold ${getScoreColor(score.score)}`}>
                {score.score}
              </span>
              <span className="text-sm block text-muted-foreground">/ 100</span>
            </div>
          </div>
          <div className="absolute top-0 right-0">
            {getScoreIcon(score.score)}
          </div>
        </div>

        <div className="text-center mb-6">
          <h3 className="text-lg font-medium mb-1">
            {score.score >= 80
              ? 'Excellent ATS Compatibility'
              : score.score >= 60
              ? 'Good ATS Compatibility'
              : 'Needs Improvement'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {score.score >= 80
              ? 'Your resume is well-optimized for ATS systems'
              : score.score >= 60
              ? 'Your resume will pass most ATS systems but could be improved'
              : 'Your resume may be filtered out by ATS systems'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="breakdown">
        <TabsList className="grid grid-cols-3 mx-6">
          <TabsTrigger value="breakdown">Score Breakdown</TabsTrigger>
          <TabsTrigger value="keywords">Keywords</TabsTrigger>
          <TabsTrigger value="improvement">Improvements</TabsTrigger>
        </TabsList>

        <TabsContent value="breakdown" className="p-6 pt-4">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1 items-center">
                <span className="text-sm font-medium">Formatting</span>
                <span className={`text-sm ${getScoreColor(score.fileFormatting.score)}`}>
                  {score.fileFormatting.score}/100
                </span>
              </div>
              <Progress
                value={score.fileFormatting.score}
                className="h-2"
                indicatorClassName={getProgressColor(score.fileFormatting.score)}
              />
            </div>

            <div>
              <div className="flex justify-between mb-1 items-center">
                <span className="text-sm font-medium">Keyword Optimization</span>
                <span className={`text-sm ${getScoreColor(score.keywordDensity.score)}`}>
                  {score.keywordDensity.score}/100
                </span>
              </div>
              <Progress
                value={score.keywordDensity.score}
                className="h-2"
                indicatorClassName={getProgressColor(score.keywordDensity.score)}
              />
            </div>

            <div>
              <div className="flex justify-between mb-1 items-center">
                <span className="text-sm font-medium">Skills Match</span>
                <span className={`text-sm ${getScoreColor(
                  (score.matchedSkills.length / 
                  (score.matchedSkills.length + score.missingSkills.length)) * 100
                )}`}>
                  {score.matchedSkills.length}/{score.matchedSkills.length + score.missingSkills.length}
                </span>
              </div>
              <Progress
                value={(score.matchedSkills.length / 
                  (score.matchedSkills.length + score.missingSkills.length)) * 100}
                className="h-2"
                indicatorClassName={getProgressColor(
                  (score.matchedSkills.length / 
                  (score.matchedSkills.length + score.missingSkills.length)) * 100
                )}
              />
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-medium mb-2">Key Resume Highlights</h4>
              <ul className="space-y-2">
                {score.keyHighlights.map((highlight, index) => (
                  <li key={index} className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-emerald-500 mt-1 mr-2 flex-shrink-0" />
                    <span className="text-sm">{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="keywords" className="p-6 pt-4">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Top Keywords Detected</h4>
              <div className="flex flex-wrap gap-2">
                {score.keywordDensity.topKeywords.map((keyword, index) => (
                  <Badge 
                    key={index} 
                    variant="outline"
                    className="flex items-center gap-1"
                  >
                    {keyword.keyword}
                    <span className="text-xs ml-1 opacity-70">({keyword.count})</span>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <h4 className="text-sm font-medium mb-2">Matched Skills</h4>
              <div className="flex flex-wrap gap-2">
                {score.matchedSkills.map((skill, index) => (
                  <Badge 
                    key={index} 
                    variant={getBadgeVariant(80)}
                    className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <h4 className="text-sm font-medium mb-2">Missing Skills</h4>
              <div className="flex flex-wrap gap-2">
                {score.missingSkills.map((skill, index) => (
                  <Badge 
                    key={index} 
                    variant="outline"
                    className="bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900 dark:text-rose-300 dark:border-rose-800"
                  >
                    {skill}
                  </Badge>
                ))}
                {score.missingSkills.length === 0 && (
                  <span className="text-sm text-muted-foreground">No missing skills detected</span>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="improvement" className="p-6 pt-4">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Suggested Improvements</h4>
              <ul className="space-y-3">
                {score.improvementAreas.map((area, index) => (
                  <li key={index} className="flex items-start">
                    <AlertCircle className="h-4 w-4 text-amber-500 mt-1 mr-2 flex-shrink-0" />
                    <span className="text-sm">{area}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4">
              <h4 className="text-sm font-medium mb-2">Formatting Issues</h4>
              <ul className="space-y-2">
                {score.fileFormatting.issues.map((issue, index) => (
                  <li key={index} className="flex items-start">
                    <XCircle className="h-4 w-4 text-rose-500 mt-1 mr-2 flex-shrink-0" />
                    <span className="text-sm">{issue}</span>
                  </li>
                ))}
                {score.fileFormatting.issues.length === 0 && (
                  <span className="text-sm text-muted-foreground">No formatting issues detected</span>
                )}
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <CardFooter className="bg-secondary/10 px-6 py-4">
        <div className="w-full text-center text-sm text-muted-foreground">
          ATS Score powered by Computing Mind Technology
        </div>
      </CardFooter>
    </Card>
  );
};

export default ResumeScoreCard; 