import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileText, CheckCircle2, Image, FileImage } from 'lucide-react';
import { toast } from 'sonner';
import extractResumeInfo from '@/utils/resumeParser';
import {
  extractTextFromDocument,
  extractTextFromImage,
  extractTextFromPdf,
  fallbackPdfExtraction,
  OcrProgressInfo
} from '@/utils/ocrUtil';

// Add a simple text decoder for binary data
const extractTextFromBinaryData = (data: ArrayBuffer): string => {
  try {
    // Try UTF-8 first
    const utf8Text = new TextDecoder('utf-8').decode(data);

    // Check if it contains readable text
    const readableCharCount = utf8Text.split('').filter(char =>
      char.charCodeAt(0) >= 32 && char.charCodeAt(0) <= 126
    ).length;

    const readablePercentage = readableCharCount / utf8Text.length;
    if (readablePercentage > 0.7) {
      return utf8Text;
    }

    // Try other encodings if UTF-8 doesn't yield good results
    const encodings = ['iso-8859-1', 'windows-1252'];
    for (const encoding of encodings) {
      try {
        const text = new TextDecoder(encoding).decode(data);
        return text;
      } catch (e) {
        console.warn(`Failed to decode with ${encoding}:`, e);
      }
    }

    // Return the UTF-8 version as fallback
    return utf8Text;
  } catch (error) {
    console.error('Error decoding binary data:', error);
    return '';
  }
};

interface ResumeUploaderProps {
  onResumeSubmit: (resumeText: string, jobTitle: string, jobType: string, originalFileContent?: string, originalFileName?: string) => void;
  isProcessing: boolean;
}

const JOB_TYPES = [
  { value: 'tech', label: 'Technology & IT' },
  { value: 'marketing', label: 'Marketing & Communications' },
  { value: 'healthcare', label: 'Healthcare & Medical' },
  { value: 'finance', label: 'Finance & Accounting' },
  { value: 'education', label: 'Education & Training' },
  { value: 'sales', label: 'Sales & Business Development' },
  { value: 'admin', label: 'Administrative & Clerical' },
  { value: 'engineering', label: 'Engineering (Non-IT)' },
  { value: 'legal', label: 'Legal' },
  { value: 'creative', label: 'Creative & Design' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'general', label: 'General (Other)' }
];

// Supported image file types for OCR
const IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/webp'
];

const ResumeUploader = ({ onResumeSubmit, isProcessing }: ResumeUploaderProps) => {
  const [resumeText, setResumeText] = useState('');
  const [originalFileContent, setOriginalFileContent] = useState<string>('');
  const [originalFileName, setOriginalFileName] = useState<string>('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobType, setJobType] = useState('tech');
  const [files, setFiles] = useState<FileList | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [progressStatus, setProgressStatus] = useState<string>('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setFiles(files);
    setIsLoading(true);
    setOcrProgress(null);
    setProgressStatus('Processing file...');

    try {
      const file = files[0];
      // Use unified document processing function
      setProgressStatus(`Extracting text from ${file.name}...`);

      // Store the original file name
      setOriginalFileName(file.name);

      // Store the original file content as base64 or text
      let originalContent: string;
      try {
        if (file.type.startsWith('text/')) {
          // For text files, store as text
          originalContent = await file.text();
        } else {
          // For binary files, store as base64
          const arrayBuffer = await file.arrayBuffer();
          const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
          originalContent = `data:${file.type};base64,${base64}`;
        }
      } catch (error) {
        console.warn('Could not store original file content:', error);
        originalContent = '';
      }

      // Process the file based on its type
      let extractedText: string;

      // Process the file based on its type directly
      // This is more reliable than trying to use the unified function first
      if (file.type === 'application/pdf') {
        setProgressStatus('Processing PDF document...');
        extractedText = await handlePdfFile(file);
      } else if (IMAGE_TYPES.includes(file.type)) {
        setProgressStatus('Processing image with OCR...');
        try {
          extractedText = await handleImageFile(file);
        } catch (imageError) {
          console.error('Error processing image:', imageError);
          toast.error('Failed to extract text from image');
          extractedText = 'Failed to extract text from image. Please paste the content manually.';
        }
      } else if (
        file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        file.type === 'application/msword'
      ) {
        setProgressStatus('Processing Word document...');
        extractedText = await handleWordFile(file);
      } else {
        // For other file types, try to read as plain text
        setProgressStatus('Reading text from file...');
        try {
          extractedText = await file.text();
        } catch (textError) {
          console.error('Error reading file as text:', textError);
          toast.error('Failed to read file content');
          extractedText = 'Failed to read file content. Please paste the text manually.';
        }
      }

      // Set the extracted text and original content
      setResumeText(extractedText);
      setOriginalFileContent(originalContent);
      toast.success('Text extraction completed successfully');

    } catch (error) {
      console.error('Error processing file:', error);
      toast.error('Failed to extract text from file. Please try pasting the text manually.');
    } finally {
      setIsLoading(false);
      setOcrProgress(null);
      setProgressStatus('');
    }
  };

  const handlePdfFile = async (file: File): Promise<string> => {
    try {
      // Show detailed status update to the user
      setProgressStatus('Extracting text from PDF using Computing Mind Technology (including images and certificates)...');
      console.log('Starting PDF extraction for:', file.name);

      // Use our enhanced PDF extraction with Gemini
      const text = await extractTextFromPdf(file, (progress) => {
        setOcrProgress(Math.round((progress.page / progress.total) * 100));

        // Update status message based on the current step
        if (progress.page === 1) {
          setProgressStatus(`Analyzing document structure (${progress.page}/${progress.total})`);
        } else if (progress.page === 2) {
          setProgressStatus(`Trying alternative extraction methods (${progress.page}/${progress.total})`);
        } else {
          setProgressStatus(`Finalizing extraction (${progress.page}/${progress.total})`);
        }

        // If we have a status message from OCR, use that instead
        if ('status' in progress) {
          setProgressStatus(`${progress.status} (${Math.round(progress.progress * 100)}%)`);
        }
      });

      if (text && text.length > 100) {
        toast.success('PDF text extracted successfully');
        return text;
      }

      // If we didn't get enough text, try the most basic approach
      setProgressStatus('Using basic text extraction...');
      try {
        const basicText = await file.text();
        if (basicText && basicText.length > 50) {
          toast.info('Basic text extraction succeeded');
          return basicText;
        }
      } catch (textError) {
        console.warn('Basic text extraction failed:', textError);
      }

      // If all methods fail, return a helpful message
      toast.info('This PDF may be scanned or have security restrictions');
      return `This PDF appears to be a scanned document or has security restrictions that prevent text extraction.

      Please consider:
      1. Manually copying the text from the original PDF
      2. Using a dedicated OCR tool to convert the PDF to text
      3. Providing a text-based version of this document instead`;
    } catch (error) {
      console.error('PDF extraction failed:', error);
      return 'Failed to extract text from PDF. Please paste the content manually.';
    }
  };

  const handleWordFile = async (file: File): Promise<string> => {
    // Similar to PDF, Word files are better processed on the server
    toast.info('Word files would be processed by a server in a real app');
    try {
      const text = await file.text();
      return text || 'Word document processing requires server-side implementation. Please paste the content manually.';
    } catch (error) {
      return 'Word document processing requires server-side implementation. Please paste the content manually.';
    }
  };

  const handleImageFile = async (file: File): Promise<string> => {
    toast.info('Using OCR to extract text from image');

    try {
      // Use the enhanced OCR function
      const text = await extractTextFromImage(file, (progress) => {
        setOcrProgress(Math.round(progress.progress * 100));
        setProgressStatus(progress.status);
      });

      return text || 'No text could be extracted from this image. Please paste the content manually.';
    } catch (error) {
      console.error('OCR processing error:', error);
      throw new Error('Failed to extract text from image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!resumeText.trim()) {
      toast.error('Please enter resume text or upload a file');
      return;
    }

    if (!jobTitle.trim()) {
      toast.error('Please enter a job title');
      return;
    }

    // Pre-process the resume text to extract relevant information
    try {
      setProgressStatus('Analyzing resume content...');
      setIsLoading(true);

      const extractedInfo = await extractResumeInfo(resumeText, jobType);
      console.log('Extracted info:', extractedInfo);

      onResumeSubmit(resumeText, jobTitle, jobType, originalFileContent, originalFileName);
    } catch (error) {
      console.error('Error extracting info:', error);
      toast.error('Error analyzing resume content, but proceeding with basic analysis');
      onResumeSubmit(resumeText, jobTitle, jobType, originalFileContent, originalFileName);
    } finally {
      setIsLoading(false);
      setProgressStatus('');
    }
  };

  // Get appropriate icon based on file type
  const getFileIcon = (file: File) => {
    if (IMAGE_TYPES.includes(file.type)) {
      return <FileImage className="h-4 w-4" />;
    } else if (file.type === 'application/pdf') {
      return <FileText className="h-4 w-4" />;
    } else {
      return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto bg-white border border-blue-100 rounded-2xl shadow-xl p-8">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-blue-700">Resume Analyzer</CardTitle>
        <CardDescription>
          <span className="text-blue-500">Upload a resume and specify the job title to analyze the match</span>
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="jobTitle" className="text-blue-600">Job Title</Label>
              <Input
                id="jobTitle"
                placeholder="e.g. Frontend Developer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                required
                className="rounded-lg px-4 py-2 bg-blue-50 border border-blue-200 text-blue-900 focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="jobType" className="text-blue-600">Job Category</Label>
              <Select value={jobType} onValueChange={setJobType}>
                <SelectTrigger className="rounded-lg px-4 py-2 bg-blue-50 border border-blue-200 text-blue-900 focus:ring-2 focus:ring-blue-400">
                  <SelectValue placeholder="Select job type" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-blue-100">
                  {JOB_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value} className="text-blue-900 hover:bg-blue-50">
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="resumeText" className="text-blue-600">Resume Text</Label>
              <div className="relative">
                <Input
                  id="resumeUpload"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.rtf,.html,.jpg,.jpeg,.png,.gif,.bmp,.tiff,.webp"
                  className="absolute inset-0 opacity-0 w-full cursor-pointer"
                  onChange={handleFileChange}
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border border-blue-400 text-blue-500 bg-white rounded-lg px-4 py-2 font-bold hover:bg-blue-50"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-1">
                      <svg className="animate-spin h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {ocrProgress !== null ? `${progressStatus}: ${ocrProgress}%` : progressStatus || 'Processing...'}
                    </span>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Resume
                    </>
                  )}
                </Button>
              </div>
            </div>

            {files && files.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-blue-500">
                {getFileIcon(files[0])}
                <span>{files[0].name}</span>
                {!isLoading && <CheckCircle2 className="h-4 w-4 text-green-500" />}
              </div>
            )}

            <Textarea
              id="resumeText"
              placeholder="Paste resume text here or upload a file (including images, PDFs, and more - we'll extract the text automatically)..."
              value={resumeText}
              onChange={(e) => {
                setResumeText(e.target.value);
                // If user is manually typing, clear the original file content and name
                if (!files || files.length === 0) {
                  setOriginalFileContent('');
                  setOriginalFileName('');
                }
              }}
              rows={12}
              className="font-mono text-sm bg-blue-50 border border-blue-200 text-blue-900 rounded-lg focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>
        </CardContent>

        <CardFooter>
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold rounded-lg px-6 py-2 shadow hover:from-blue-600 hover:to-purple-600"
            disabled={isProcessing || isLoading || !resumeText.trim() || !jobTitle.trim()}
          >
            {isProcessing || isLoading ? (
              <span className="flex items-center gap-1">
                <svg className="animate-spin h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {isLoading ? (progressStatus || 'Processing Resume...') : 'Analyzing Resume...'}
              </span>
            ) : (
              'Analyze Resume'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default ResumeUploader;
