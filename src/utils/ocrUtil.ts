/**
 * OCR and document processing utilities
 */
import { createWorker, Worker, RecognizeResult } from 'tesseract.js';
// Import from our setupPdfWorker module instead
import { pdfjs, setupPdfWorker } from '@/lib/pdf/setupPdfWorker';
// Import text cleaning utilities
import { cleanExtractedText, formatCertificateText, isGibberishText, isCertificateText } from './textCleaningUtils';

// Interface for OCR progress
export interface OcrProgressInfo {
  status: string;
  progress: number;
}

/**
 * Extract text from an image using Tesseract OCR
 * @param imageUrl URL or File object of the image
 * @param progressCallback Callback function for tracking OCR progress
 * @param language Language for OCR (default: 'eng')
 * @returns Extracted text from the image
 */
export async function extractTextFromImage(
  imageUrl: string | File,
  progressCallback?: (progress: OcrProgressInfo) => void,
  language: string = 'eng'
): Promise<string> {
  // Convert File to URL if needed
  const url = typeof imageUrl === 'string' ? imageUrl : URL.createObjectURL(imageUrl);

  try {
    // Initialize worker with progress tracking
    const worker = await createWorker({
      logger: progress => {
        if (progressCallback) {
          progressCallback({
            status: progress.status,
            progress: progress.status === 'recognizing text' ? progress.progress : 0
          });
        }
      }
    });

    // Initialize worker with language
    await worker.loadLanguage(language);
    await worker.initialize(language);

    // Add image processing settings for better OCR accuracy
    await worker.setParameters({
      tessedit_ocr_engine_mode: 1, // Use LSTM neural network for better accuracy
      tessjs_create_hocr: '0',     // Don't create HOCR output (we only need text)
      tessjs_create_tsv: '0',      // Don't create TSV output
      tessjs_create_box: '0',      // Don't create box output
      tessjs_create_unlv: '0',     // Don't create UNLV output
      tessjs_create_osd: '0',      // Don't create OSD output
    });

    // Recognize text
    const result = await worker.recognize(url);

    // Terminate worker to free resources
    await worker.terminate();

    // Clean up object URL if we created one
    if (typeof imageUrl !== 'string') {
      URL.revokeObjectURL(url);
    }

    return result.data.text;
  } catch (error) {
    console.error('OCR error:', error);

    // Clean up object URL in case of error
    if (typeof imageUrl !== 'string') {
      URL.revokeObjectURL(url);
    }

    throw error;
  }
}

/**
 * PDF text extraction using Gemini API
 * This version uses Gemini's vision capabilities to extract text from PDFs
 */
export async function extractTextFromPdf(
  pdfFile: File,
  progressCallback?: (progress: {page: number, total: number}) => void
): Promise<string> {
  try {
    console.log('PDF extraction starting for file:', pdfFile.name, 'size:', pdfFile.size);

    // Import the Gemini service
    const { extractTextFromPdfWithGemini } = await import('@/services/geminiService');

    // Show progress to the user
    if (progressCallback) {
      progressCallback({ page: 1, total: 3 });
    }

    try {
      // First try with Gemini
      console.log('Using Gemini 1.5 Flash for PDF text extraction (including images and certificates)');
      const text = await extractTextFromPdfWithGemini(pdfFile);

      // Update progress to show we're processing images
      if (progressCallback) {
        progressCallback({ page: 2, total: 3 });
      }

      // Final progress update
      if (progressCallback) {
        progressCallback({ page: 3, total: 3 });
      }

      if (text && text.length > 100) {
        console.log('Successfully extracted text using Gemini API, length:', text.length);

        // Check if the text contains binary data or corruption indicators
        if (isGibberishText(text)) {
          console.log('Gemini detected corrupted or binary data, trying PDF-to-image conversion');

          try {
            // Import the PDF-to-image conversion function
            const { convertPdfToImage } = await import('@/utils/pdfUtils');

            if (progressCallback) {
              progressCallback({ page: 2, total: 3 });
            }

            try {
              // Try to convert the first page of the PDF to an image
              console.log('Attempting to convert PDF to image for better extraction');
              const imageData = await convertPdfToImage(pdfFile);

              // Import the Gemini service
              const { extractTextFromImageWithGemini } = await import('@/services/geminiService');

              // Try to extract text from the image
              console.log('Attempting to extract text from PDF converted to image');
              const imageText = await extractTextFromImageWithGemini(imageData);

              if (progressCallback) {
                progressCallback({ page: 3, total: 3 });
              }

              if (imageText && imageText.length > 100 && !isGibberishText(imageText)) {
                console.log('Successfully extracted text from PDF converted to image');
                return cleanExtractedText(imageText);
              } else {
                console.log('Image conversion method also failed, falling back to direct extraction');
                return await fallbackPdfExtraction(pdfFile);
              }
            } catch (imageConversionError) {
              console.error('Error in PDF-to-image conversion process:', imageConversionError);

              // Try our dedicated Tesseract extraction function
              return await extractPdfWithTesseract(pdfFile, progressCallback);
            }
          } catch (conversionError) {
            console.error('Error in PDF conversion process:', conversionError);
            console.log('Falling back to direct extraction');
            return await fallbackPdfExtraction(pdfFile);
          }
        }

        return cleanExtractedText(text);
      } else {
        console.log('Gemini extraction returned insufficient text, falling back to direct extraction');
        return await fallbackPdfExtraction(pdfFile);
      }
    } catch (geminiError) {
      console.error('Gemini PDF extraction failed:', geminiError);
      console.log('Falling back to direct text extraction');

      // Fall back to our direct extraction method
      return await fallbackPdfExtraction(pdfFile);
    }
  } catch (error) {
    console.error('PDF processing error details:', error);
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    throw error;
  }
}

/**
 * Detect if this PDF is likely scanned (image-based rather than text-based)
 * @param pdfFile PDF file to check
 * @returns Promise resolving to boolean indicating if the PDF is likely scanned
 */
export async function isScannedPdf(pdfFile: File): Promise<boolean> {
  try {
    // Simple approach: try to extract text and see if we get enough
    const text = await fallbackPdfExtraction(pdfFile);

    // If we got very little text, it's likely a scanned document
    // Count only alphanumeric characters to avoid false positives from binary data
    const alphanumericChars = text.replace(/[^a-zA-Z0-9]/g, '').length;

    return alphanumericChars < 100;
  } catch (error) {
    console.error('Error checking if PDF is scanned:', error);
    return false;
  }
}

/**
 * Enhanced OCR processing that uses Gemini for image text extraction
 * @param imageFile Image file to process
 * @param progressCallback Callback for progress updates
 * @returns Extracted text with improved accuracy
 */
export async function enhancedOcr(
  imageFile: File,
  progressCallback?: (progress: OcrProgressInfo) => void
): Promise<string> {
  try {
    // For images, Gemini is actually more effective than Tesseract in many cases
    try {
      if (progressCallback) {
        progressCallback({
          status: 'Preparing image for AI processing',
          progress: 0.2
        });
      }

      // Import the Gemini service
      const { extractTextFromPdfWithGemini } = await import('@/services/geminiService');

      if (progressCallback) {
        progressCallback({
          status: 'Processing image with Gemini AI',
          progress: 0.4
        });
      }

      // Use the same function as PDF extraction since it handles images well
      const text = await extractTextFromPdfWithGemini(imageFile);

      if (progressCallback) {
        progressCallback({
          status: 'Finalizing image text extraction',
          progress: 0.9
        });
      }

      if (text && text.length > 50 && !isGibberishText(text)) {
        console.log('Successfully extracted text from image using Gemini');
        return cleanExtractedText(text);
      } else {
        console.log('Gemini extraction returned insufficient or corrupted text, falling back to Tesseract');
        throw new Error('Insufficient text extracted');
      }
    } catch (geminiError) {
      console.error('Gemini image extraction failed:', geminiError);
      console.log('Falling back to Tesseract OCR');

      // Fall back to Tesseract
      return await fallbackTesseractOcr(imageFile, progressCallback);
    }
  } catch (error) {
    console.error('Image OCR processing error:', error);
    throw error;
  }
}

/**
 * Fallback OCR function that uses Tesseract.js with optimized settings
 */
async function fallbackTesseractOcr(
  imageFile: File,
  progressCallback?: (progress: OcrProgressInfo) => void
): Promise<string> {
  // Create worker with enhanced settings
  const worker = await createWorker({
    logger: progress => {
      if (progressCallback) {
        progressCallback({
          status: progress.status,
          progress: progress.status === 'recognizing text' ? progress.progress : 0
        });
      }
    }
  });

  try {
    // Create image URL
    const imageUrl = URL.createObjectURL(imageFile);

    // Initialize with multiple languages for better recognition
    await worker.loadLanguage('eng+osd');
    await worker.initialize('eng+osd');

    // Set parameters for optimal recognition of resume content
    await worker.setParameters({
      tessedit_ocr_engine_mode: 1,  // LSTM only
      tessjs_create_hocr: '0',      // Don't create HOCR output
      tessedit_char_whitelist: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:\'\"()!?-_@#$%^&*+=<>/\\|{}[]` ', // Allow these chars
      preserve_interword_spaces: '1',
      page_separator: '\n',
      tessjs_create_tsv: '0',
      tessjs_create_box: '0',
      tessjs_create_unlv: '0',
      tessjs_create_osd: '0'
    });

    // Recognize the text
    const { data } = await worker.recognize(imageUrl);

    // Clean up
    URL.revokeObjectURL(imageUrl);
    await worker.terminate();

    return cleanExtractedText(data.text);
  } catch (error) {
    // Ensure worker is terminated even on error
    try {
      await worker.terminate();
    } catch (e) {
      console.error('Error terminating worker:', e);
    }
    throw error;
  }
}

/**
 * Initialize PDF.js library
 */
export function initPdfLib() {
  // Use our centralized PDF.js worker setup
  console.log('Initializing PDF.js with centralized worker setup');
  setupPdfWorker();
}

// Initialize PDF.js right away
initPdfLib();

/**
 * Check if text is human-readable (not binary data)
 */
function isTextReadable(text: string): boolean {
  if (!text || text.length < 10) return false;

  // Sample the first 500 characters
  const sample = text.substring(0, 500);

  // Count readable characters
  const readableChars = sample.split('').filter(char => {
    const code = char.charCodeAt(0);
    return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
  }).length;

  // Calculate percentage of readable characters
  const readablePercentage = readableChars / sample.length;

  // Check if the text contains common words
  const containsCommonWords =
    text.includes(' the ') ||
    text.includes(' and ') ||
    text.includes(' of ') ||
    text.includes(' to ') ||
    text.includes(' in ');

  // Text is readable if it has a high percentage of readable characters
  // or contains common English words
  return readablePercentage > 0.8 || containsCommonWords;
}

/**
 * Fallback PDF text extraction that uses a very simple approach
 * This is used when the Gemini extraction fails
 */
export async function fallbackPdfExtraction(pdfFile: File): Promise<string> {
  try {
    console.log('Using fallback PDF extraction method');

    // Check for certificate files
    const fileName = pdfFile.name.toLowerCase();
    const isCertificateFile = fileName.includes('certificate') || 
                             fileName.includes('cert') || 
                             fileName.includes('diploma');
    
    if (isCertificateFile) {
      console.log('Certificate file detected, applying specialized extraction');
      try {
        return await specializedCertificateExtraction(pdfFile);
      } catch (certError) {
        console.error('Specialized certificate extraction failed:', certError);
        // Continue with regular extraction
      }
    }

    // Try to read as text first - this works for simple PDFs
    try {
      const text = await pdfFile.text();

      // Check if the text is readable (not binary)
      const isReadable = isTextReadable(text);

      if (text && text.length > 100 && isReadable) {
        console.log('Successfully extracted text directly from PDF');
        return cleanExtractedText(text);
      } else {
        console.log('Text extraction yielded unreadable content, trying other methods');
      }
    } catch (e) {
      console.warn('Failed to read PDF as text:', e);
    }

    // Try PDF.js extraction - more reliable for structured PDFs
    try {
      console.log('Attempting structured PDF text extraction with PDF.js');
      const { pdfjs } = await import('@/lib/pdf/setupPdfWorker');
      
      // Create a URL for the PDF
      const pdfUrl = URL.createObjectURL(pdfFile);
      
      try {
        // Load the PDF document with PDF.js
        const loadingTask = pdfjs.getDocument({
          url: pdfUrl,
          disableRange: true,
          disableStream: true
        });
        
        const pdf = await loadingTask.promise;
        let extractedText = '';
        
        // Extract text from each page
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          
          // Process text content
          const pageText = textContent.items
            .map(item => 'str' in item ? item.str : '')
            .join(' ');
            
          extractedText += pageText + '\n\n';
        }
        
        // Clean up
        URL.revokeObjectURL(pdfUrl);
        
        if (extractedText.length > 100 && isTextReadable(extractedText)) {
          console.log('Successfully extracted structured text with PDF.js');
          return cleanExtractedText(extractedText);
        } else {
          console.log('PDF.js extraction yielded insufficient content');
        }
      } catch (pdfJsError) {
        console.error('PDF.js extraction failed:', pdfJsError);
        URL.revokeObjectURL(pdfUrl);
      }
    } catch (pdfJsSetupError) {
      console.error('PDF.js setup failed:', pdfJsSetupError);
    }

    // Try to read as binary data with different encodings
    try {
      const arrayBuffer = await pdfFile.arrayBuffer();

      // Try different encodings
      const encodings = ['utf-8', 'iso-8859-1', 'windows-1252'];

      for (const encoding of encodings) {
        try {
          const textDecoder = new TextDecoder(encoding);
          const text = textDecoder.decode(arrayBuffer);

          // Check if we got readable text
          if (isTextReadable(text)) {
            console.log(`Successfully extracted text using ${encoding} encoding`);
            return cleanExtractedText(text);
          }
        } catch (encodingError) {
          console.warn(`Failed with ${encoding} encoding:`, encodingError);
        }
      }

      // Try a more aggressive approach - extract only readable characters
      const utf8Decoder = new TextDecoder('utf-8');
      const rawText = utf8Decoder.decode(arrayBuffer);

      // Filter out non-printable characters
      const cleanedText = rawText.split('').filter(char => {
        const code = char.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).join('');

      if (cleanedText.length > 200) {
        console.log('Extracted readable characters from binary data');
        return cleanExtractedText(cleanedText);
      }
    } catch (e) {
      console.warn('Failed to read PDF as binary:', e);
    }

    // As a last resort, try PDF-to-image with Tesseract
    try {
      console.log('Attempting last-resort OCR extraction');
      return await extractPdfWithTesseract(pdfFile);
    } catch (ocrError) {
      console.error('Last-resort OCR extraction failed:', ocrError);
    }

    return "Unable to extract text from this PDF. It may be a scanned document or have security restrictions. Please paste the content manually.";
  } catch (error) {
    console.error('Fallback PDF extraction error:', error);
    return "Failed to extract text from PDF. Please paste the content manually.";
  }
}

/**
 * Process PDF with Tesseract OCR after converting to image
 */
async function extractPdfWithTesseract(
  pdfFile: File,
  progressCallback?: (progress: { page: number, total: number }) => void
): Promise<string> {
  console.log('Attempting to extract PDF with Tesseract after image conversion');
  
  if (progressCallback) {
    progressCallback({ page: 2, total: 3 });
  }
  
  try {
    // Import the PDF-to-image conversion function
    const { convertPdfToImage } = await import('@/utils/pdfUtils');
    
    // Convert PDF to image
    const imageData = await convertPdfToImage(pdfFile);
    
    // Create a Tesseract worker with proper initialization
    const worker = await createWorker({
      logger: progress => {
        if (progressCallback) {
          const percentage = progress.status === 'recognizing text' ? progress.progress : 0.5;
          progressCallback({ page: 2, total: 3 });
        }
      }
    });
    
    // Initialize the worker
    await worker.loadLanguage('eng');
    await worker.initialize('eng');
    
    // Recognize text from the image
    const result = await worker.recognize(imageData);
    await worker.terminate();
    
    if (progressCallback) {
      progressCallback({ page: 3, total: 3 });
    }
    
    if (result.data.text && result.data.text.length > 100) {
      console.log('Successfully extracted text using Tesseract on PDF image');
      return cleanExtractedText(result.data.text);
    } else {
      console.log('Tesseract extraction returned insufficient text, falling back to direct extraction');
      return await fallbackPdfExtraction(pdfFile);
    }
  } catch (error) {
    console.error('Error using Tesseract on PDF:', error);
    console.log('Tesseract extraction failed, falling back to direct extraction');
    return await fallbackPdfExtraction(pdfFile);
  }
}

/**
 * Specialized extraction for certificate PDFs
 * These often have special formatting and limited text content
 */
async function specializedCertificateExtraction(pdfFile: File): Promise<string> {
  console.log('Applying specialized certificate extraction');
  
  try {
    // First try image-based extraction since certificates are often image-heavy
    const { convertPdfToImage } = await import('@/utils/pdfUtils');
    const imageData = await convertPdfToImage(pdfFile);
    
    // Use Tesseract with specialized certificate settings
    const worker = await createWorker();
    
    // Initialize with settings optimized for certificates
    await worker.loadLanguage('eng');
    await worker.initialize('eng');
    
    // Configure for certificate text (names, dates, titles)
    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,;:\'"-()[]{}!?@#$%^&*_+=<>/\\| ',
      tessjs_create_hocr: '0',
      tessjs_create_tsv: '0'
    });
    
    // Process the certificate image
    const result = await worker.recognize(imageData);
    await worker.terminate();
    
    if (result.data.text && result.data.text.length > 20) {
      console.log('Successfully extracted certificate text');
      
      // Format the certificate text using our utility
      return formatCertificateText(result.data.text);
    } else {
      throw new Error('Insufficient text extracted from certificate');
    }
  } catch (error) {
    console.error('Specialized certificate extraction failed:', error);
    throw error;
  }
}

/**
 * Extract text from any document type (PDF, image, Word, etc.)
 * This function is a unified interface for text extraction
 */
export async function extractTextFromDocument(
  file: File,
  progressCallback?: (progress: OcrProgressInfo | {page: number, total: number}) => void
): Promise<string> {
  // Make sure PDF.js is initialized
  initPdfLib();

  // Determine file type from MIME type
  const fileType = file.type.toLowerCase();

  // Extract text based on file type
  if (fileType === 'application/pdf') {
    // Use our Gemini-based PDF extraction
    return extractTextFromPdf(file, progressCallback);
  } else if (
    fileType.startsWith('image/') ||
    /\.(png|jpe?g|gif|bmp|webp|tiff?)$/i.test(file.name)
  ) {
    return enhancedOcr(file, progressCallback);
  } else if (
    fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    fileType === 'application/msword'
  ) {
    // For Word documents - would need server processing in real app
    throw new Error('Word document processing requires server-side implementation');
  } else if (
    fileType === 'text/plain' ||
    fileType === 'text/html' ||
    fileType === 'application/rtf' ||
    fileType === 'text/rtf'
  ) {
    // For text files, just read as text
    return cleanExtractedText(await file.text());
  } else {
    // For unknown file types, try to read as text and hope for the best
    console.warn(`Unknown file type: ${fileType}, attempting to read as text`);
    return cleanExtractedText(await file.text());
  }
} 