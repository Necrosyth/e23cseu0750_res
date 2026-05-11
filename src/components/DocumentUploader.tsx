import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface DocumentUploaderProps {
  onRequirementsExtracted: (requirements: string[]) => void;
  isProcessing: boolean;
}

const DocumentUploader = ({ onRequirementsExtracted, isProcessing }: DocumentUploaderProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = (file: File) => {
    // Check file type (PDF, DOCX, TXT)
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a PDF, DOCX, or TXT file');
      return;
    }
    
    // Set the file
    setFile(file);
  };

  const extractRequirements = async () => {
    if (!file) return;
    
    setIsExtracting(true);
    
    try {
      // Read the file content
      const fileText = await readFileAsText(file);
      
      // Send the file content to the server for processing
      const response = await fetch('/api/resumes/extract-requirements-from-document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentText: fileText,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to extract requirements');
      }
      
      if (data.success && data.requirements && data.requirements.length > 0) {
        onRequirementsExtracted(data.requirements);
        toast.success('Requirements extracted successfully');
      } else {
        toast.error('No requirements found in the document');
      }
    } catch (error) {
      console.error('Error extracting requirements:', error);
      toast.error('Failed to extract requirements from document');
    } finally {
      setIsExtracting(false);
    }
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      // For text files, use FileReader
      if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = () => {
          resolve(reader.result as string);
        };
        reader.onerror = reject;
        reader.readAsText(file);
        return;
      }
      
      // For PDFs and DOCX, we'll extract text using a simple approach here
      // In a production app, you'd use a proper library for each file type
      const formData = new FormData();
      formData.append('file', file);
      
      // Use the existing text extraction endpoint for PDFs
      fetch('/api/resumes/extract-text', {
        method: 'POST',
        body: formData,
      })
        .then(response => response.json())
        .then(data => {
          if (data.success && data.text) {
            resolve(data.text);
          } else {
            reject(new Error('Failed to extract text from file'));
          }
        })
        .catch(reject);
    });
  };

  return (
    <Card className="glass w-full">
      <CardHeader>
        <CardTitle className="text-xl font-semibold gradient-text">
          Upload Requirements Document
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/30'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById('documentInput')?.click()}
        >
          <input
            type="file"
            id="documentInput"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={handleFileChange}
            disabled={isProcessing || isExtracting}
          />
          <div className="flex flex-col items-center gap-2">
            <FileText size={40} className="text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                Drag & drop your requirements document or click to browse
              </p>
              <p className="text-xs text-muted-foreground">
                Supported formats: PDF, DOCX, TXT
              </p>
            </div>
          </div>
        </div>

        {file && (
          <div className="mt-4">
            <Alert className="bg-muted/50">
              <FileText className="h-4 w-4" />
              <AlertDescription>
                Selected file: <span className="font-medium">{file.name}</span>
              </AlertDescription>
            </Alert>

            <Button
              onClick={extractRequirements}
              disabled={isProcessing || isExtracting || !file}
              className="w-full mt-4 gap-2"
            >
              {isExtracting ? (
                'Extracting requirements...'
              ) : (
                <>
                  <Upload size={16} />
                  Extract Requirements
                </>
              )}
            </Button>
          </div>
        )}

        <div className="mt-4 text-xs text-muted-foreground">
          <p className="flex items-center gap-1">
            <AlertCircle size={12} />
            The system will use Gemini AI to analyze the document and extract job requirements.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default DocumentUploader; 