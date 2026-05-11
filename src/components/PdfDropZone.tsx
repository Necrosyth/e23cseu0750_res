import React, { useState, useCallback } from 'react';
import { FileUp, FileText, AlertCircle, Loader2, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePdfText } from '@/hooks/usePdfText';
import { toast } from 'sonner';

interface PdfDropZoneProps {
  onTextExtracted: (text: string) => void;
  className?: string;
}

const PdfDropZone: React.FC<PdfDropZoneProps> = ({ onTextExtracted, className = '' }) => {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isCertificate, setIsCertificate] = useState<boolean>(false);
  const { status, data, error } = usePdfText(pdfFile);
  
  // Handle drag events
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      
      if (file.type === 'application/pdf') {
        // Check if filename suggests this might be a certificate
        const fileName = file.name.toLowerCase();
        const isCertificateFile = fileName.includes('certificate') || 
                                 fileName.includes('cert') || 
                                 fileName.includes('diploma');
        setIsCertificate(isCertificateFile);
        
        // If it's likely a certificate, show a specific toast
        if (isCertificateFile) {
          toast.info('Certificate detected. Enhanced extraction will be applied.');
        }
        
        setPdfFile(file);
      } else {
        toast.error('Please upload a PDF file');
      }
    }
  }, []);
  
  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      
      if (file.type === 'application/pdf') {
        // Check if filename suggests this might be a certificate
        const fileName = file.name.toLowerCase();
        const isCertificateFile = fileName.includes('certificate') || 
                                 fileName.includes('cert') || 
                                 fileName.includes('diploma');
        setIsCertificate(isCertificateFile);
        
        // If it's likely a certificate, show a specific toast
        if (isCertificateFile) {
          toast.info('Certificate detected. Enhanced extraction will be applied.');
        }
        
        setPdfFile(file);
      } else {
        toast.error('Please upload a PDF file');
      }
    }
  };
  
  // Notify parent component when text extraction is complete
  React.useEffect(() => {
    if (status === 'done' && data?.text) {
      // Check if text was successfully extracted
      if (data.text.includes('No text could be extracted')) {
        // Special handling for complete extraction failure
        toast.error(
          'Failed to extract meaningful text from this PDF. It may be heavily secured or image-based.',
          { duration: 5000 }
        );
        // Still provide the text to the parent component
        onTextExtracted(data.text);
      } else if (data.text.trim().length < 100 && isCertificate) {
        // Specific message for certificates with very little extracted text
        toast.warning(
          'Limited text extracted from this certificate. You may need to manually enter some details.',
          { duration: 5000 }
        );
        onTextExtracted(data.text);
      } else {
        // Show badge for pages with potential issues
        if (data.pageErrors.length > 0) {
          toast.info(
            `Text extracted with potential issues on ${data.pageErrors.length} ${
              data.pageErrors.length === 1 ? 'page' : 'pages'
            }. Some content may be imperfect.`,
            { duration: 4000 }
          );
        } else {
          toast.success('PDF text extracted successfully');
        }
        onTextExtracted(data.text);
      }
    } else if (status === 'error' && error) {
      toast.error(`Error extracting PDF text: ${error.message}`);
    }
  }, [status, data, error, onTextExtracted, isCertificate]);
  
  return (
    <Card
      className={`border-2 border-dashed rounded-lg ${
        status === 'loading' ? 'border-primary/50' : 'border-gray-300 dark:border-gray-600'
      } ${className}`}
    >
      <CardContent className="p-0">
        <div
          className="flex flex-col items-center justify-center py-10 px-6 text-center"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="h-10 w-10 text-primary animate-spin mb-3" />
              <h3 className="text-lg font-medium mb-1">
                {isCertificate ? 'Extracting Certificate Text...' : 'Extracting PDF Text...'}
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                {isCertificate 
                  ? 'Certificates can be challenging to extract. This may take longer...' 
                  : 'This may take a moment, especially for scanned documents'}
              </p>
              <div className="w-48 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-primary animate-pulse" style={{ width: '100%' }} />
              </div>
            </>
          ) : status === 'error' ? (
            <>
              <AlertCircle className="h-10 w-10 text-destructive mb-3" />
              <h3 className="text-lg font-medium mb-1">Error extracting PDF</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {error?.message || 'Unknown error occurred'}
              </p>
              <Button onClick={() => setPdfFile(null)}>Try Again</Button>
            </>
          ) : status === 'done' && data ? (
            <>
              {isCertificate ? (
                <Award className="h-10 w-10 text-emerald-500 mb-3" />
              ) : (
                <FileText className="h-10 w-10 text-emerald-500 mb-3" />
              )}
              <h3 className="text-lg font-medium mb-1">
                {isCertificate ? 'Certificate Text Extracted' : 'PDF Text Extracted'}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {data.pageErrors.length > 0
                  ? `Extracted ${data.text.length} characters with potential issues on ${data.pageErrors.length} ${
                      data.pageErrors.length === 1 ? 'page' : 'pages'
                    }`
                  : `Successfully extracted ${data.text.length} characters`}
              </p>
              <div className="flex gap-2">
                <Button onClick={() => setPdfFile(null)} variant="outline" size="sm">
                  Upload Another
                </Button>
              </div>
            </>
          ) : (
            <>
              <FileUp className="h-10 w-10 text-muted-foreground mb-3" />
              <h3 className="text-lg font-medium mb-1">Upload PDF Resume</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Drag and drop or click to select
              </p>
              <div className="relative">
                <input
                  type="file"
                  accept="application/pdf"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                />
                <Button variant="outline" size="sm">
                  Select PDF File
                </Button>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PdfDropZone; 