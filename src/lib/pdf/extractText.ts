import { createWorker } from 'tesseract.js';
import { pdfjs, setupPdfWorker } from './setupPdfWorker';
import { get, set } from 'idb-keyval';

// Initialize PDF.js worker once
setupPdfWorker();

// Interface for extraction options
export interface ExtractOptions {
  onProgress?: (page: number, pct: number) => void;
}

// Interface for extraction result
export interface ExtractResult {
  text: string;
  pageErrors: number[];      // pages where OCR confidence < 80%
}

// Cache key generator for PDF files
const getCacheKey = (file: File | ArrayBuffer): string => {
  if (file instanceof File) {
    return `pdf-extract-${file.name}-${file.size}-${file.lastModified}`;
  } else {
    // For ArrayBuffer, use a hash of the first 1000 bytes as identifier
    const view = new Uint8Array(file, 0, Math.min(1000, file.byteLength));
    return `pdf-extract-buffer-${Array.from(view).reduce((acc, val) => acc + val, 0)}`;
  }
};

/**
 * Main function to extract text from PDF using a hybrid approach
 */
export async function extractPdfText(
  fileOrBuffer: File | ArrayBuffer,
  opts?: ExtractOptions
): Promise<ExtractResult> {
  // Try to get from cache first
  const cacheKey = getCacheKey(fileOrBuffer);
  try {
    const cachedResult = await get(cacheKey);
    if (cachedResult) {
      console.log('Using cached PDF extraction result');
      return cachedResult as ExtractResult;
    }
  } catch (err) {
    console.warn('Cache retrieval failed:', err);
  }

  // Convert File to ArrayBuffer if needed
  let arrayBuffer: ArrayBuffer;
  if (fileOrBuffer instanceof File) {
    arrayBuffer = await fileOrBuffer.arrayBuffer();
  } else {
    arrayBuffer = fileOrBuffer;
  }

  // Load the PDF document with enhanced error handling
  let pdf;
  try {
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    pdf = await loadingTask.promise;
  } catch (error) {
    console.error('Error loading PDF document:', error);
    throw new Error(`Failed to load PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
  
  const numPages = pdf.numPages;
  let resultText = '';
  const pageErrors: number[] = [];
  
  // Track if we've encountered an image-based page that needs OCR
  let ocrNeeded = false;
  let ocrWorkers: any[] = [];
  
  // Process pages serially until first OCR page encountered
  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    // Report progress
    if (opts?.onProgress) {
      opts.onProgress(pageNum, (pageNum / numPages) * 100);
    }
    
    // Get the page with error handling
    let page;
    try {
      page = await pdf.getPage(pageNum);
    } catch (error) {
      console.error(`Error getting page ${pageNum}:`, error);
      pageErrors.push(pageNum);
      resultText += `[Error accessing page ${pageNum}]\n\n`;
      continue;
    }
    
    // 1. First try standard text extraction
    let pageText = '';
    try {
      const textContent = await page.getTextContent();
      const textItems = textContent.items;
      pageText = textItems.map(item => 'str' in item ? item.str : '').join(' ');
    } catch (error) {
      console.error(`Error extracting text from page ${pageNum}:`, error);
      pageText = '';
    }
    
    // 2. Check if this is an "image page" with insufficient text
    if (pageText.length < 20) {
      ocrNeeded = true;
      
      // Create a canvas for this page
      try {
        const viewport = page.getViewport({ scale: 1.5 }); // Higher scale for better OCR
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) {
          throw new Error('Failed to get canvas context');
        }
        
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        // Render the page to canvas with error handling
        try {
          await page.render({
            canvasContext: context,
            viewport: viewport
          }).promise;
        } catch (renderError) {
          console.error(`Error rendering page ${pageNum} to canvas:`, renderError);
          throw renderError;
        }
        
        // 3. Use Tesseract OCR on the page
        let ocrWorker;
        
        try {
          // Create new worker or reuse existing
          if (ocrWorkers.length < 2) {
            // Create a new worker (maximum 2)
            ocrWorker = await createWorker('eng');
            ocrWorkers.push(ocrWorker);
          } else {
            // Reuse an existing worker
            ocrWorker = ocrWorkers[ocrWorkers.length % 2];
          }
          
          // Set up progress reporting for this page's OCR
          ocrWorker.setProgressHandler((progress: { status: string, progress: number }) => {
            if (opts?.onProgress) {
              // Scale progress within this page's allocation
              const pageProgress = (pageNum - 1) / numPages * 100 + (progress.progress / numPages * 100);
              opts.onProgress(pageNum, pageProgress);
            }
          });
          
          // Perform OCR
          const ocrResult = await ocrWorker.recognize(canvas);
          
          // Check OCR confidence
          if (ocrResult.data.confidence < 80) {
            pageErrors.push(pageNum);
          }
          
          // Add OCR text to result
          resultText += ocrResult.data.text + '\n\n';
        } catch (ocrError) {
          console.error(`OCR error on page ${pageNum}:`, ocrError);
          
          // Try an alternative approach for certificates - direct image data extraction
          try {
            console.log(`Attempting alternative extraction for certificate on page ${pageNum}`);
            // Get image data from the canvas
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            
            // For certificates, we might need to try different OCR settings
            if (ocrWorker) {
              await ocrWorker.setParameters({
                tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,;:\'"-()[]{}!?@#$%^&*_+=<>/\\| ',
                tessjs_create_hocr: '0',
                tessjs_create_tsv: '0'
              });
              
              // Try recognizing with adjusted settings
              const altOcrResult = await ocrWorker.recognize(canvas);
              if (altOcrResult.data.text && altOcrResult.data.text.length > 0) {
                resultText += altOcrResult.data.text + '\n\n';
                console.log(`Alternative OCR extraction successful for page ${pageNum}`);
                continue;
              }
            }
          } catch (altError) {
            console.error(`Alternative extraction failed for page ${pageNum}:`, altError);
          }
          
          pageErrors.push(pageNum);
          resultText += `[Error extracting text from page ${pageNum}]\n\n`;
        }
      } catch (canvasError) {
        console.error(`Canvas error on page ${pageNum}:`, canvasError);
        pageErrors.push(pageNum);
        resultText += `[Error processing page ${pageNum}]\n\n`;
      }
    } else {
      // This page had sufficient text, add it to the result
      resultText += pageText + '\n\n';
    }
  }
  
  // Clean up OCR workers
  for (const worker of ocrWorkers) {
    try {
      await worker.terminate();
    } catch (error) {
      console.warn('Error terminating OCR worker:', error);
    }
  }
  
  const result: ExtractResult = {
    text: resultText.trim() || 'No text could be extracted from this PDF. It may be an image-only or secured document.',
    pageErrors
  };
  
  // Cache the result
  try {
    await set(cacheKey, result);
  } catch (err) {
    console.warn('Cache storage failed:', err);
  }
  
  return result;
}

/**
 * Helper function to detect if a page is likely an image/scanned page
 */
export async function isImageBasedPage(page: any): Promise<boolean> {
  try {
    const textContent = await page.getTextContent();
    const textItems = textContent.items;
    const pageText = textItems.map(item => 'str' in item ? item.str : '').join(' ');
    
    // If very little text is extracted, it's likely an image-based page
    return pageText.length < 20;
  } catch (error) {
    console.error('Error checking if page is image-based:', error);
    // If we can't determine, assume it's image-based to be safe
    return true;
  }
} 