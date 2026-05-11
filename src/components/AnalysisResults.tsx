import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { IndianRupee, Download, Plus, Brain, BadgeCheck, BadgeX, FileText, Info, User } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import html2pdf from 'html2pdf.js';
import SkillsManager from './SkillsManager';
import CustomQuestionGenerator from './CustomQuestionGenerator';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { SkillWeightage } from '@/services/geminiService';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CandidateProfile from './CandidateProfile';
import ChatBot from './ChatBot';
import ResumeComparisonResults from './ResumeComparisonResults';
import { compareAllResumes } from '@/services/resumeService';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

interface AnalysisResultsProps {
  results: {
    matchPercentage: number;
    matchedSkills: string[];
    missingSkills: string[];
    matchedSkillsWeightage: SkillWeightage[];
    missingSkillsWeightage: SkillWeightage[];
    suggestedQuestions: string[];
    salarySuggestion: {
      min: number;
      max: number;
      currency: string;
      explanation: string;
    };
    keyStrengths: string[];
    aiInsights: string;
    extractedInfo?: {
      [key: string]: string | string[] | number | null;
    };
  } | null;
  onDifficultyChange?: (difficulty: string) => void;
  resumeText: string;
  jobTitle: string;
  jobType?: string;
}

const AnalysisResults = ({ results, onDifficultyChange, resumeText, jobTitle, jobType = 'tech' }: AnalysisResultsProps) => {
  const [customQuestions, setCustomQuestions] = useState<string[]>([]);
  const [matchedSkills, setMatchedSkills] = useState<string[]>([]);
  const [missingSkills, setMissingSkills] = useState<string[]>([]);
  const [matchPercentage, setMatchPercentage] = useState<number>(0);
  const [matchedSkillsWeightage, setMatchedSkillsWeightage] = useState<SkillWeightage[]>([]);
  const [missingSkillsWeightage, setMissingSkillsWeightage] = useState<SkillWeightage[]>([]);
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [selectedSkill, setSelectedSkill] = useState<SkillWeightage | null>(null);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [compareAllMode, setCompareAllMode] = useState(false);
  const [comparisonResults, setComparisonResults] = useState([]);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  
  const tabsRef = useRef<HTMLDivElement>(null);
  const overviewRef = useRef<HTMLDivElement>(null);
  const questionsRef = useRef<HTMLDivElement>(null);
  const salaryRef = useRef<HTMLDivElement>(null);
  const insightsRef = useRef<HTMLDivElement>(null);
  const extractedRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (results) {
      setMatchedSkills(results.matchedSkills);
      setMissingSkills(results.missingSkills);
      setMatchPercentage(results.matchPercentage);
      setMatchedSkillsWeightage(results.matchedSkillsWeightage || []);
      setMissingSkillsWeightage(results.missingSkillsWeightage || []);
    }
  }, [results]);

  useEffect(() => {
    const resultsTimeline = gsap.timeline();
    resultsTimeline.from('.results-header', { opacity: 0, y: -30, duration: 0.7, ease: 'power3.out' });
    resultsTimeline.from('.match-score', { 
      opacity: 0, 
      scale: 0.9, 
      duration: 0.5,
      ease: 'back.out(1.7)'
    }, '-=0.3');
    resultsTimeline.from('.tabs-container', { 
      opacity: 0, 
      y: 20, 
      duration: 0.5, 
      ease: 'power2.out' 
    }, '-=0.2');
    const animateTabContent = (selector: string) => {
      gsap.from(selector, {
        opacity: 0,
        y: 30,
        duration: 0.6,
        ease: 'power2.out',
        stagger: 0.1,
        scrollTrigger: {
          trigger: selector,
          start: 'top 80%',
          toggleActions: 'play none none none'
        }
      });
    };
    const setupTabAnimations = () => {
      animateTabContent('.overview-card');
      animateTabContent('.questions-card');
      animateTabContent('.salary-card');
      animateTabContent('.insights-card');
      animateTabContent('.extracted-card');
    };
    setupTabAnimations();
    return () => {
      resultsTimeline.kill();
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  useEffect(() => {
    const tabContent = document.querySelector(`[data-tab="${activeTab}"]`);
    if (tabContent) {
      gsap.fromTo(
        tabContent,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
      );
    }
  }, [activeTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  if (!results) return null;

  const {
    suggestedQuestions,
    salarySuggestion,
    keyStrengths,
    aiInsights,
    extractedInfo = {}
  } = results;

  const formattedSalaryMin = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: salarySuggestion.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(salarySuggestion.min);

  const formattedSalaryMax = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: salarySuggestion.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(salarySuggestion.max);

  const handleAddCustomQuestion = (question: string) => {
    setCustomQuestions([...customQuestions, question]);
  };

  const exportToPDF = () => {
    const content = document.getElementById('questions-for-pdf');
    if (content) {
      const opt = {
        margin: 1,
        filename: 'interview-questions.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
      };
      html2pdf().set(opt).from(content).save();
      toast.success('Questions exported to PDF');
    }
  };

  const exportToCSV = (type: 'questions' | 'analysis' | 'extractedInfo') => {
    let csvContent = '';
    let filename = '';
    if (type === 'questions') {
      csvContent = 'Question Type,Question\n';
      suggestedQuestions.forEach(question => {
        csvContent += `"Suggested","${question.replace(/"/g, '""')}"\n`;
      });
      customQuestions.forEach(question => {
        csvContent += `"Custom","${question.replace(/"/g, '""')}"\n`;
      });
      filename = 'interview-questions.csv';
    } else if (type === 'analysis') {
      csvContent = 'Category,Value\n';
      csvContent += `"Match Percentage","${matchPercentage}%"\n`;
      csvContent += `"Matched Skills","${matchedSkills.join(', ')}"\n`;
      csvContent += `"Missing Skills","${missingSkills.join(', ')}"\n`;
      csvContent += `"Key Strengths","${keyStrengths.join(', ')}"\n`;
      csvContent += `"Salary Range","${formattedSalaryMin} - ${formattedSalaryMax}"\n`;
      csvContent += `"AI Insights","${aiInsights.replace(/"/g, '""')}"\n`;
      filename = 'analysis-results.csv';
    } else if (type === 'extractedInfo') {
      csvContent = 'Field,Value\n';
      Object.entries(extractedInfo).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          const formattedValue = value.map(item =>
            typeof item === 'object' ? JSON.stringify(item) : String(item)
          ).join(', ');
          csvContent += `"${key}","${formattedValue.replace(/"/g, '""')}"\n`;
        } else if (typeof value === 'object' && value !== null) {
          csvContent += `"${key}","${JSON.stringify(value).replace(/"/g, '""')}"\n`;
        } else {
          csvContent += `"${key}","${String(value).replace(/"/g, '""')}"\n`;
        }
      });
      filename = 'extracted-resume-info.csv';
    }
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported to ${filename}`);
  };

  const handleSkillsUpdate = (newMatchedSkills: string[], newMissingSkills: string[]) => {
    setMatchedSkills(newMatchedSkills);
    setMissingSkills(newMissingSkills);
    const totalSkills = newMatchedSkills.length + newMissingSkills.length;
    if (totalSkills > 0) {
      let baseMatchPercentage = (newMatchedSkills.length / totalSkills) * 100;
      const skillMatchRatio = newMatchedSkills.length / totalSkills;
      let qualityBonus = 0;
      if (skillMatchRatio >= 0.9) {
        qualityBonus = 5;
      } else if (skillMatchRatio >= 0.8) {
        qualityBonus = 3;
      } else if (skillMatchRatio >= 0.7) {
        qualityBonus = 1;
      }
      const enhancedPercentage = Math.round(baseMatchPercentage + qualityBonus);
      setMatchPercentage(Math.min(99, Math.max(25, enhancedPercentage)));
    }
    const updatedMatchedWeightage = newMatchedSkills.map(skill => {
      const existing = matchedSkillsWeightage.find(s => s.skill === skill);
      if (existing) return existing;
      return {
        skill,
        weightage: Math.floor(Math.random() * 40) + 60,
        reason: "Skill identified in the resume"
      };
    });
    const updatedMissingWeightage = newMissingSkills.map(skill => {
      const existing = missingSkillsWeightage.find(s => s.skill === skill);
      if (existing) return existing;
      return {
        skill,
        weightage: Math.floor(Math.random() * 50) + 50,
        reason: "Important skill missing from the resume"
      };
    });
    setMatchedSkillsWeightage(updatedMatchedWeightage);
    setMissingSkillsWeightage(updatedMissingWeightage);
    toast.success('Skills updated successfully');
  };

  const handleSkillClick = (skill: SkillWeightage) => {
    setSelectedSkill(skill);
    setDialogOpen(true);
  };

  const matchColor =
    matchPercentage >= 80 ? 'bg-emerald-500 dark:bg-emerald-600' :
    matchPercentage >= 60 ? 'bg-amber-500 dark:bg-amber-600' :
    'bg-rose-500 dark:bg-rose-600';

  const matchTextColor =
    matchPercentage >= 80 ? 'text-emerald-600 dark:text-emerald-400' :
    matchPercentage >= 60 ? 'text-amber-600 dark:text-amber-400' :
    'text-rose-600 dark:text-rose-400';

  const totalSkills = matchedSkills.length + missingSkills.length;
  const matchedPercentage = totalSkills > 0 ? Math.round((matchedSkills.length / totalSkills) * 100) : 0;
  const missingPercentage = totalSkills > 0 ? Math.round((missingSkills.length / totalSkills) * 100) : 0;

  const skillsData = [
    {
      name: 'Matched',
      value: matchedSkills.length,
      percentage: matchedPercentage,
      fill: '#10b981',
    },
    {
      name: 'Missing',
      value: missingSkills.length,
      percentage: missingPercentage,
      fill: '#f43f5e',
    },
  ];

  const COLORS = ['#10b981', '#f43f5e'];

  const handleCompareAllResumes = async () => {
    setComparisonLoading(true);
    try {
      const requirements = matchedSkills.concat(missingSkills); // or however requirements are defined
      const results = await compareAllResumes(jobTitle, requirements, 'intermediate', jobType);
      setComparisonResults(results);
      setCompareAllMode(true);
    } catch (error) {
      toast.error('Failed to compare all resumes');
    } finally {
      setComparisonLoading(false);
    }
  };

  const handleBackToSingleAnalysis = () => {
    setCompareAllMode(false);
    setComparisonResults([]);
  };

  if (compareAllMode) {
    return (
      <ResumeComparisonResults
        comparisonResults={comparisonResults}
        jobTitle={jobTitle}
        isLoading={comparisonLoading}
        onBackToSingleAnalysis={handleBackToSingleAnalysis}
      />
    );
  }

  return (
    <div className="min-h-screen py-10 px-2 gradient-bg flex flex-col items-center">
      <div className="w-full max-w-5xl mx-auto">
        <div className="flex flex-col items-center justify-center pb-8 text-center results-header">
          <h2 className="text-4xl font-extrabold mb-2 text-primary" style={{letterSpacing: '-1px'}}>Resume Analysis Results</h2>
          <p className="text-lg text-secondary mb-6 max-w-2xl">
            Powered by Computing Mind Technology – analysis of the candidate's resume against <span className="font-semibold text-primary">{jobType}</span> job requirements
          </p>
          <div className="w-full max-w-md mx-auto mb-6 match-score">
            <div className="flex justify-between mb-1 items-center">
              <span className="text-lg font-medium text-secondary">Match Score:</span>
              <span className={`text-2xl font-bold text-primary`} style={{color: matchPercentage >= 80 ? 'var(--color-success)' : matchPercentage >= 60 ? 'var(--color-warning)' : 'var(--color-error)'}}>{matchPercentage}%</span>
            </div>
            <div className="h-3 w-full bg-primary-light rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ease-in-out`}
                style={{ width: `${matchPercentage}%`, background: matchPercentage >= 80 ? 'var(--color-success)' : matchPercentage >= 60 ? 'var(--color-warning)' : 'var(--color-error)' }}
              />
            </div>
          </div>
          <Button onClick={handleCompareAllResumes} loading={comparisonLoading} className="mt-4">
            Compare All Resumes
          </Button>
        </div>
        <div ref={tabsRef} className="tabs-container">
          <Tabs defaultValue="overview" className="w-full" onValueChange={handleTabChange}>
            <TabsList className="grid grid-cols-6 mb-6">
              <TabsTrigger value="profile" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span>Profile</span>
              </TabsTrigger>
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4" />
                <span>Overview</span>
              </TabsTrigger>
              <TabsTrigger value="questions" className="flex items-center gap-2">
                <Brain className="h-4 w-4" />
                <span>Interview Questions</span>
              </TabsTrigger>
              <TabsTrigger value="salary" className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4" />
                <span>Salary Analysis</span>
              </TabsTrigger>
              <TabsTrigger value="insights" className="flex items-center gap-2">
                <BadgeX className="h-4 w-4" />
                <span>AI Insights</span>
              </TabsTrigger>
              <TabsTrigger value="extracted" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span>Extracted Info</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-4" data-tab="profile" ref={profileRef}>
              <CandidateProfile 
                extractedInfo={extractedInfo || {}} 
                matchPercentage={matchPercentage} 
              />
            </TabsContent>

            <TabsContent value="overview" className="space-y-4" data-tab="overview" ref={overviewRef}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Skills Assessment</h3>
                <div className="flex gap-2">
                  <SkillsManager
                    matchedSkills={matchedSkills}
                    missingSkills={missingSkills}
                    onSkillsUpdate={handleSkillsUpdate}
                  />
                  <Button onClick={() => exportToCSV('analysis')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="overview-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                  <CardHeader className="bg-secondary/20 pb-2">
                    <CardTitle className="text-lg font-medium flex items-center">
                      <BadgeCheck className="h-5 w-5 mr-2 text-emerald-500" />
                      Matched Skills
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    {matchedSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {matchedSkillsWeightage.map((skillData, index) => {
                          const weightageClass = 
                            skillData.weightage >= 80 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300' :
                            skillData.weightage >= 60 ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300' :
                            'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300';
                          return (
                            <Badge 
                              key={index} 
                              variant="secondary" 
                              className={`${weightageClass} cursor-pointer flex items-center`}
                              onClick={() => handleSkillClick(skillData)}
                            >
                              {skillData.skill} 
                              <span className="ml-1 text-xs font-semibold">({skillData.weightage}%)</span>
                              <Info className="h-3 w-3 ml-1" />
                            </Badge>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No matched skills found</p>
                    )}
                  </CardContent>
                </Card>
                <Card className="overview-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                  <CardHeader className="bg-secondary/20 pb-2">
                    <CardTitle className="text-lg font-medium flex items-center">
                      <BadgeX className="h-5 w-5 mr-2 text-rose-500" />
                      Missing Skills
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    {missingSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {missingSkillsWeightage.map((skillData, index) => {
                          const weightageClass = 
                            skillData.weightage >= 80 ? 'border-rose-500' :
                            skillData.weightage >= 60 ? 'border-amber-500' :
                            'border-rose-300';
                          return (
                            <Badge 
                              key={index} 
                              variant="outline" 
                              className={`bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900 dark:text-rose-300 dark:border-rose-800 cursor-pointer flex items-center ${weightageClass}`}
                              onClick={() => handleSkillClick(skillData)}
                            >
                              {skillData.skill}
                              <span className="ml-1 text-xs font-semibold">({skillData.weightage}%)</span>
                              <Info className="h-3 w-3 ml-1" />
                            </Badge>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No missing skills identified</p>
                    )}
                  </CardContent>
                </Card>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="overview-card md:col-span-2 overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                  <CardHeader className="bg-secondary/20 pb-2">
                    <CardTitle className="text-lg font-medium">Key Strengths</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <ul className="space-y-2">
                      {keyStrengths.map((strength, index) => (
                        <li key={index} className="flex items-start">
                          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-medium mr-3 mt-0.5">
                            {index + 1}
                          </span>
                          <span>{strength}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
                <Card className="overview-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                  <CardHeader className="bg-secondary/20 pb-2">
                    <CardTitle className="text-lg font-medium">Skills Ratio</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 flex justify-center">
                    <div className="h-[220px] w-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={skillsData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            labelLine={false}
                            label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                              const RADIAN = Math.PI / 180;
                              const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                              const x = cx + radius * Math.cos(-midAngle * RADIAN);
                              const y = cy + radius * Math.sin(-midAngle * RADIAN);
                              return (
                                <text
                                  x={x}
                                  y={y}
                                  fill="var(--color-text-primary)"
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fontWeight="bold"
                                  fontSize="16"
                                >
                                  {`${skillsData[index].percentage}%`}
                                </text>
                              );
                            }}
                          >
                            {skillsData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value, name, props) => {
                              const entry = skillsData.find(item => item.name === props.payload.name);
                              return [`${value} skill(s) (${entry?.percentage || 0}%)`, props.payload.name];
                            }}
                          />
                          <Legend
                            layout="horizontal"
                            verticalAlign="bottom"
                            align="center"
                            iconSize={15}
                            wrapperStyle={{
                              paddingTop: '15px',
                              fontSize: '14px',
                              fontWeight: 'bold'
                            }}
                            formatter={(value, entry, index) => {
                              return (
                                <span style={{ color: 'inherit' }}>
                                  {value} ({skillsData[index].percentage}%)
                                </span>
                              );
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="questions" className="space-y-6" data-tab="questions" ref={questionsRef}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="questions-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                  <CardHeader className="bg-secondary/20 pb-2 flex flex-row items-center justify-between">
                    <CardTitle>Interview Questions</CardTitle>
                    <div className="flex items-center gap-2">
                      <Select onValueChange={onDifficultyChange}>
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Difficulty" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="basic">Basic</SelectItem>
                            <SelectItem value="intermediate">Intermediate</SelectItem>
                            <SelectItem value="advanced">Advanced</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <Button onClick={exportToPDF} variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        PDF
                      </Button>
                      <Button onClick={() => exportToCSV('questions')} variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div id="questions-for-pdf">
                      <h3 className="font-semibold mb-4">Suggested Questions</h3>
                      <ScrollArea className="h-[450px] pr-4 mb-6">
                        <ol className="space-y-4">
                          {suggestedQuestions.map((question, index) => (
                            <li key={index} className="pb-3 border-b border-gray-100 dark:border-gray-800">
                              <div className="flex items-start">
                                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-medium mr-3 mt-0.5">
                                  {index + 1}
                                </span>
                                <span className="text-[var(--color-text-primary)] font-medium">{question}</span>
                              </div>
                            </li>
                          ))}
                          {customQuestions.length > 0 && (
                            <>
                              <li className="pt-2 pb-1 border-t border-gray-200 dark:border-gray-700">
                                <h4 className="font-medium text-sm text-muted-foreground">Custom Questions:</h4>
                              </li>
                              {customQuestions.map((question, index) => (
                                <li key={`custom-${index}`} className="pb-3 border-b border-gray-100 dark:border-gray-800">
                                  <div className="flex items-start">
                                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-secondary text-secondary-foreground text-xs font-medium mr-3 mt-0.5">
                                      C{index + 1}
                                    </span>
                                    <span className="text-[var(--color-text-primary)] font-medium">{question}</span>
                                  </div>
                                </li>
                              ))}
                            </>
                          )}
                        </ol>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
                <CustomQuestionGenerator
                  resumeText={resumeText}
                  jobTitle={jobTitle}
                  matchedSkills={matchedSkills}
                  existingQuestions={[...suggestedQuestions, ...customQuestions]}
                  onAddQuestion={handleAddCustomQuestion}
                  jobType={jobType}
                />
              </div>
            </TabsContent>

            <TabsContent value="salary" className="space-y-4" data-tab="salary" ref={salaryRef}>
              <Card className="salary-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                <CardHeader className="bg-secondary/20 pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-lg font-medium">Salary Recommendation</CardTitle>
                  <Button onClick={() => exportToCSV('analysis')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="text-center mb-6">
                    <p className="text-muted-foreground mb-2">Suggested Salary Range (INR)</p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-2xl font-bold">{formattedSalaryMin}</span>
                      <span className="text-xl">—</span>
                      <span className="text-2xl font-bold">{formattedSalaryMax}</span>
                      <span className="text-muted-foreground ml-1">per annum</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      (₹{Math.round(salarySuggestion.min/12).toLocaleString('en-IN')} — ₹{Math.round(salarySuggestion.max/12).toLocaleString('en-IN')} monthly)
                    </p>
                  </div>
                  <div className="border-t pt-6 mt-6">
                    <h3 className="font-semibold mb-4">How this was calculated:</h3>
                    <p className="text-muted-foreground whitespace-pre-line">{salarySuggestion.explanation}</p>
                  </div>
                  <div className="mt-6 pt-6 border-t">
                    <h3 className="font-semibold mb-4">Salary Breakdown:</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-sm font-medium mb-2">Annual Components (estimated)</h4>
                        <ul className="space-y-2">
                          <li className="flex justify-between">
                            <span className="text-muted-foreground">Basic Salary:</span>
                            <span className="font-medium">₹{Math.round(salarySuggestion.min * 0.5).toLocaleString('en-IN')} - ₹{Math.round(salarySuggestion.max * 0.5).toLocaleString('en-IN')}</span>
                          </li>
                          <li className="flex justify-between">
                            <span className="text-muted-foreground">HRA:</span>
                            <span className="font-medium">₹{Math.round(salarySuggestion.min * 0.2).toLocaleString('en-IN')} - ₹{Math.round(salarySuggestion.max * 0.2).toLocaleString('en-IN')}</span>
                          </li>
                          <li className="flex justify-between">
                            <span className="text-muted-foreground">Special Allowance:</span>
                            <span className="font-medium">₹{Math.round(salarySuggestion.min * 0.15).toLocaleString('en-IN')} - ₹{Math.round(salarySuggestion.max * 0.15).toLocaleString('en-IN')}</span>
                          </li>
                          <li className="flex justify-between">
                            <span className="text-muted-foreground">Performance Bonus:</span>
                            <span className="font-medium">₹{Math.round(salarySuggestion.min * 0.15).toLocaleString('en-IN')} - ₹{Math.round(salarySuggestion.max * 0.15).toLocaleString('en-IN')}</span>
                          </li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium mb-2">Market Comparison</h4>
                        <div className="h-[180px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={[
                                { name: 'Entry Level', value: Math.round(salarySuggestion.min * 0.7) },
                                { name: 'This Position', value: Math.round((salarySuggestion.min + salarySuggestion.max) / 2) },
                                { name: 'Senior Level', value: Math.round(salarySuggestion.max * 1.2) },
                              ]}
                              margin={{ top: 20, right: 10, left: 10, bottom: 20 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="name" />
                              <YAxis 
                                tickFormatter={(value) => `₹${(value/100000).toFixed(1)}L`} 
                                domain={[0, Math.round(salarySuggestion.max * 1.3)]}
                              />
                              <Tooltip 
                                formatter={(value) => [`₹${(Number(value)).toLocaleString('en-IN')}`, 'Annual Salary']}
                              />
                              <Bar dataKey="value" fill="#8884d8" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="insights" className="space-y-4" data-tab="insights" ref={insightsRef}>
              <Card className="insights-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                <CardHeader className="bg-secondary/20 pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-lg font-medium">AI Insights</CardTitle>
                  <Button onClick={() => exportToCSV('analysis')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-6">
                    {/* Overall Assessment */}
                    <div className="bg-secondary/10 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3 border-b pb-2">Overall Assessment</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <p className="text-[var(--color-text-primary)] whitespace-pre-line">{aiInsights}</p>
                        </div>
                        <div className="h-[200px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={[
                                { name: 'Skills Match', value: matchPercentage },
                                { name: 'Experience', value: Math.min(100, (extractedInfo?.yearsOfExperience as number || 0) * 20) },
                                { name: 'Education', value: 85 },
                                { name: 'Overall Fit', value: Math.round((matchPercentage + (extractedInfo?.yearsOfExperience as number || 0) * 20 + 85) / 3) }
                              ]}
                              margin={{ top: 20, right: 10, left: 10, bottom: 20 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="name" />
                              <YAxis domain={[0, 100]} />
                              <Tooltip formatter={(value) => [`${value}%`, 'Score']} />
                              <Bar dataKey="value" fill="#8884d8" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                    {/* Strengths & Opportunities */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-secondary/10 p-4 rounded-lg">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Key Strengths</h3>
                        <ul className="space-y-2">
                          {keyStrengths.map((strength, index) => (
                            <li key={index} className="flex items-start">
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-emerald-500 text-[var(--color-text-primary)] text-xs font-medium mr-3 mt-0.5">
                                {index + 1}
                              </span>
                              <span className="text-[var(--color-text-primary)]">{strength}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-secondary/10 p-4 rounded-lg">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Growth Opportunities</h3>
                        <ul className="space-y-2">
                          {missingSkills.map((skill, index) => (
                            <li key={index} className="flex items-start">
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-amber-500 text-[var(--color-text-primary)] text-xs font-medium mr-3 mt-0.5">
                                {index + 1}
                              </span>
                              <span className="text-[var(--color-text-primary)]">{skill}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    {/* Actionable Recommendations */}
                    <div className="bg-secondary/10 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3 border-b pb-2">Actionable Recommendations</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-secondary/20 p-4 rounded-lg">
                          <h4 className="font-medium mb-2 flex items-center">
                            <Brain className="h-4 w-4 mr-2 text-primary" />
                            Skill Development
                          </h4>
                          <ul className="space-y-2 text-sm">
                            <li>• Focus on acquiring {missingSkills.slice(0, 2).join(', ')}</li>
                            <li>• Consider relevant certifications</li>
                            <li>• Practice through hands-on projects</li>
                          </ul>
                        </div>
                        <div className="bg-secondary/20 p-4 rounded-lg">
                          <h4 className="font-medium mb-2 flex items-center">
                            <FileText className="h-4 w-4 mr-2 text-primary" />
                            Resume Enhancement
                          </h4>
                          <ul className="space-y-2 text-sm">
                            <li>• Highlight {matchedSkills.slice(0, 2).join(', ')} experience</li>
                            <li>• Quantify achievements with metrics</li>
                            <li>• Update with recent projects</li>
                          </ul>
                        </div>
                        <div className="bg-secondary/20 p-4 rounded-lg">
                          <h4 className="font-medium mb-2 flex items-center">
                            <User className="h-4 w-4 mr-2 text-primary" />
                            Career Growth
                          </h4>
                          <ul className="space-y-2 text-sm">
                            <li>• Target roles requiring {matchedSkills.slice(0, 2).join(', ')}</li>
                            <li>• Network in {jobType} industry</li>
                            <li>• Stay updated with industry trends</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                    {/* Market Context */}
                    <div className="bg-secondary/10 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3 border-b pb-2">Market Context</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-medium mb-2">Salary Range (INR)</h4>
                          <p className="text-[var(--color-text-primary)] text-lg font-semibold">
                            ₹{Math.round(salarySuggestion.min).toLocaleString('en-IN')} - ₹{Math.round(salarySuggestion.max).toLocaleString('en-IN')} <span className="text-sm font-normal">per annum</span>
                          </p>
                          <p className="text-sm text-muted-foreground mt-2">
                            (₹{Math.round(salarySuggestion.min/12).toLocaleString('en-IN')} - ₹{Math.round(salarySuggestion.max/12).toLocaleString('en-IN')} monthly)
                          </p>
                          <p className="text-sm text-[var(--color-text-primary)] mt-3">
                            This estimate is based on your {extractedInfo?.yearsOfExperience || '3+'} years of experience and skill profile for the Indian job market.
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium mb-2">Industry Demand</h4>
                          <p className="text-[var(--color-text-primary)] mb-2">
                            The {jobType} industry in India shows strong demand for professionals with expertise in {matchedSkills.slice(0, 3).join(', ')}.
                          </p>
                          <p className="text-[var(--color-text-primary)]">
                            {matchPercentage >= 80 ? 
                              `With your current profile, you're well-positioned for top-tier opportunities in the Indian market.` : 
                              matchPercentage >= 60 ? 
                              `Your profile is competitive for mid-level positions in the Indian job market.` :
                              `Consider developing additional skills to increase your market value in India.`}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="extracted" className="space-y-4" data-tab="extracted" ref={extractedRef}>
              <Card className="extracted-card overflow-hidden shadow-md border border-gray-200 dark:border-gray-800">
                <CardHeader className="bg-secondary/20 pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-lg font-medium">Extracted Resume Information</CardTitle>
                  <Button onClick={() => exportToCSV('extractedInfo')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </CardHeader>
                <CardContent className="p-4">
                  <ScrollArea className="h-[500px] pr-4">
                    <div className="space-y-6">
                      {/* Personal Info Section */}
                      <div className="bg-secondary/10 p-4 rounded-lg mb-6">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Personal Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {Object.entries(extractedInfo)
                            .filter(([key]) => [
                              'name', 'fullName', 'email', 'phone', 'phoneNumber', 'location', 
                              'address', 'linkedin', 'github', 'website', 'portfolio'
                            ].includes(key))
                            .map(([key, value], index) => {
                              const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
                              const isLink = ['linkedin', 'github', 'website', 'portfolio', 'email'].includes(key);
                              let displayValue = 'Not available';
                              if (value !== null) {
                                displayValue = String(value);
                                if (key === 'email' && value) {
                                  displayValue = `${value}`;
                                } else if (isLink && value) {
                                  displayValue = `${value}`;
                                }
                              }
                              return (
                                <div key={index} className="flex flex-col">
                                  <span className="text-xs text-muted-foreground uppercase">{formattedKey}</span>
                                  <span className="text-[var(--color-text-primary)] font-medium">
                                    {isLink && value ? (
                                      <a href={key === 'email' ? `mailto:${value}` : String(value)} 
                                         target="_blank" 
                                         rel="noopener noreferrer"
                                         className="text-primary hover:underline">
                                        {displayValue}
                                      </a>
                                    ) : (
                                      displayValue
                                    )}
                                  </span>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                      {/* Education Section */}
                      <div className="bg-secondary/10 p-4 rounded-lg mb-6">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Education</h3>
                        <div className="space-y-3">
                          {Object.entries(extractedInfo)
                            .filter(([key]) => ['education', 'qualifications', 'degree', 'university', 'college'].includes(key))
                            .map(([key, value], index) => {
                              const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
                              return (
                                <div key={index}>
                                  <h4 className="font-semibold capitalize mb-1">{formattedKey}</h4>
                                  {Array.isArray(value) ? (
                                    <ul className="list-disc pl-5 space-y-1">
                                      {value.map((item, i) => (
                                        <li key={i} className="text-[var(--color-text-primary)]">{String(item)}</li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="text-[var(--color-text-primary)]">
                                      {value !== null ? String(value) : 'Not available'}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                      {/* Professional Experience */}
                      <div className="bg-secondary/10 p-4 rounded-lg mb-6">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Professional Experience</h3>
                        <div className="space-y-3">
                          {Object.entries(extractedInfo)
                            .filter(([key]) => [
                              'experience', 'workExperience', 'employment', 'jobHistory', 
                              'positions', 'companies', 'jobTitles', 'yearsOfExperience'
                            ].includes(key))
                            .map(([key, value], index) => {
                              const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
                              return (
                                <div key={index}>
                                  <h4 className="font-semibold capitalize mb-1">{formattedKey}</h4>
                                  {Array.isArray(value) ? (
                                    <ul className="list-disc pl-5 space-y-1">
                                      {value.map((item, i) => (
                                        <li key={i} className="text-[var(--color-text-primary)]">{String(item)}</li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="text-[var(--color-text-primary)]">
                                      {value !== null ? String(value) : 'Not available'}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                      {/* Skills & Expertise */}
                      <div className="bg-secondary/10 p-4 rounded-lg mb-6">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Skills & Expertise</h3>
                        <div className="space-y-3">
                          {Object.entries(extractedInfo)
                            .filter(([key]) => [
                              'skills', 'technologies', 'languages', 'frameworks', 'tools', 
                              'expertise', 'programmingLanguages', 'certifications'
                            ].includes(key))
                            .map(([key, value], index) => {
                              const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
                              return (
                                <div key={index}>
                                  <h4 className="font-semibold capitalize mb-1">{formattedKey}</h4>
                                  {Array.isArray(value) ? (
                                    <div className="flex flex-wrap gap-2">
                                      {value.map((item, i) => (
                                        <Badge key={i} variant="secondary" className="px-2 py-1">
                                          {String(item)}
                                        </Badge>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[var(--color-text-primary)]">
                                      {value !== null ? String(value) : 'Not available'}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                      {/* Projects & Achievements */}
                      <div className="bg-secondary/10 p-4 rounded-lg mb-6">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Projects & Achievements</h3>
                        <div className="space-y-3">
                          {Object.entries(extractedInfo)
                            .filter(([key]) => [
                              'projects', 'achievements', 'accomplishments', 'awards', 
                              'publications', 'patents', 'conferences'
                            ].includes(key))
                            .map(([key, value], index) => {
                              const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
                              return (
                                <div key={index}>
                                  <h4 className="font-semibold capitalize mb-1">{formattedKey}</h4>
                                  {Array.isArray(value) ? (
                                    <ul className="list-disc pl-5 space-y-1">
                                      {value.map((item, i) => (
                                        <li key={i} className="text-[var(--color-text-primary)]">{String(item)}</li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="text-[var(--color-text-primary)]">
                                      {value !== null ? String(value) : 'Not available'}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                      {/* Other Information */}
                      <div className="bg-secondary/10 p-4 rounded-lg">
                        <h3 className="text-lg font-semibold mb-3 border-b pb-2">Additional Information</h3>
                        <div className="space-y-3">
                          {Object.entries(extractedInfo)
                            .filter(([key]) => ![
                              'name', 'fullName', 'email', 'phone', 'phoneNumber', 'location', 
                              'address', 'linkedin', 'github', 'website', 'portfolio',
                              'education', 'qualifications', 'degree', 'university', 'college',
                              'experience', 'workExperience', 'employment', 'jobHistory', 
                              'positions', 'companies', 'jobTitles', 'yearsOfExperience',
                              'skills', 'technologies', 'languages', 'frameworks', 'tools', 
                              'expertise', 'programmingLanguages', 'certifications',
                              'projects', 'achievements', 'accomplishments', 'awards', 
                              'publications', 'patents', 'conferences'
                            ].includes(key))
                            .map(([key, value], index) => {
                              const formattedKey = key.replace(/([A-Z])/g, ' $1').trim();
                              return (
                                <div key={index}>
                                  <h4 className="font-semibold capitalize mb-1">{formattedKey}</h4>
                                  {Array.isArray(value) ? (
                                    <ul className="list-disc pl-5 space-y-1">
                                      {value.map((item, i) => (
                                        <li key={i} className="text-[var(--color-text-primary)]">{String(item)}</li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="text-[var(--color-text-primary)]">
                                      {value !== null ? String(value) : 'Not available'}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Skill Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl">
                {selectedSkill?.skill} 
                <span className={
                  selectedSkill?.weightage && selectedSkill?.weightage >= 80 ? ' text-emerald-500' :
                  selectedSkill?.weightage && selectedSkill?.weightage >= 60 ? ' text-amber-500' :
                  ' text-rose-500'
                }> ({selectedSkill?.weightage}%)</span>
              </DialogTitle>
              <DialogDescription className="pt-4">
                <div className="space-y-4">
                <div>
                    <h3 className="text-sm font-semibold mb-1">Importance Level:</h3>
                    <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden dark:bg-gray-700">
                      <div
                        className={
                          selectedSkill?.weightage && selectedSkill?.weightage >= 80 ? 'bg-emerald-500 h-full' :
                          selectedSkill?.weightage && selectedSkill?.weightage >= 60 ? 'bg-amber-500 h-full' :
                          'bg-rose-500 h-full'
                        }
                        style={{ width: `${selectedSkill?.weightage || 0}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold mb-1">Assessment:</h3>
                    <p className="text-[var(--color-text-primary)]">{selectedSkill?.reason}</p>
                </div>
                  <div className="pt-2">
                    <p className="text-xs text-muted-foreground">
                      This weightage reflects both the importance of this skill for the role and how well it is demonstrated in the resume.
                    </p>
                  </div>
                </div>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>

        {/* ChatBot */}
        {results && (
          <ChatBot 
            resumeData={{
              matchPercentage: matchPercentage,
              matchedSkills: matchedSkills,
              missingSkills: missingSkills,
              matchedSkillsWeightage: matchedSkillsWeightage,
              missingSkillsWeightage: missingSkillsWeightage,
              suggestedQuestions: suggestedQuestions,
              keyStrengths: keyStrengths,
              salarySuggestion: salarySuggestion,
              aiInsights: aiInsights,
              extractedInfo: extractedInfo
            }} 
            jobTitle={jobTitle} 
          />
        )}
      </div>
    </div>
  );
};

export default AnalysisResults; 