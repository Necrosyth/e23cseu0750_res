/**
 * Utility functions for PDF processing
 */
import { pdfjs, setupPdfWorker } from '@/lib/pdf/setupPdfWorker';

// Initialize PDF.js worker once
setupPdfWorker();

/**
 * Convert a PDF file to an image
 * @param pdfFile The PDF file to convert
 * @returns Promise resolving to the image data as a base64 string
 */
export async function convertPdfToImage(pdfFile: File): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      // Create a canvas element
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Could not create canvas context'));
        return;
      }

      // Create a URL for the PDF
      const pdfUrl = URL.createObjectURL(pdfFile);

      // Load the PDF document directly using pdfjs
      const loadingTask = pdfjs.getDocument({ url: pdfUrl, disableWorker: false });
      
      // Handle any errors during loading
      loadingTask.onUnsupportedFeature = function(featureId) {
        console.warn('Unsupported PDF feature:', featureId);
      };

      loadingTask.promise.then(pdf => {
        // Get the first page
        pdf.getPage(1).then(page => {
          // Set the scale for rendering
          const viewport = page.getViewport({ scale: 1.5 });

          // Set canvas dimensions to match the viewport
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          // Render the PDF page to the canvas
          const renderContext = {
            canvasContext: ctx,
            viewport: viewport
          };

          page.render(renderContext).promise.then(() => {
            // Convert the canvas to a data URL (PNG format)
            const dataUrl = canvas.toDataURL('image/png');

            // Clean up
            URL.revokeObjectURL(pdfUrl);

            resolve(dataUrl);
          }).catch(error => {
            console.error('Error rendering PDF page:', error);
            URL.revokeObjectURL(pdfUrl);
            reject(new Error('Failed to render PDF page: ' + (error.message || 'Unknown error')));
          });
        }).catch(error => {
          console.error('Error getting PDF page:', error);
          URL.revokeObjectURL(pdfUrl);
          reject(new Error('Failed to get PDF page: ' + (error.message || 'Unknown error')));
        });
      }).catch(error => {
        console.error('Error loading PDF document:', error);
        URL.revokeObjectURL(pdfUrl);
        
        // Try a fallback approach with disabled worker
        try {
          console.log('Attempting fallback PDF rendering with disabled worker');
          
          // Try again with worker disabled
          const fallbackLoadingTask = pdfjs.getDocument({ 
            url: pdfUrl, 
            disableWorker: true, // Disable worker for fallback
            disableRange: true, // Disable range requests
            disableStream: true // Disable streaming
          });
          
          fallbackLoadingTask.promise.then(pdf => {
            pdf.getPage(1).then(page => {
              const viewport = page.getViewport({ scale: 1.5 });
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              
              const renderContext = {
                canvasContext: ctx,
                viewport: viewport
              };
              
              page.render(renderContext).promise.then(() => {
                const dataUrl = canvas.toDataURL('image/png');
                URL.revokeObjectURL(pdfUrl);
                console.log('Successfully rendered PDF using fallback method');
                resolve(dataUrl);
              }).catch(fallbackError => {
                console.error('Fallback rendering failed:', fallbackError);
                URL.revokeObjectURL(pdfUrl);
                reject(new Error('Failed to render PDF with fallback method: ' + 
                  (fallbackError.message || 'Unknown error')));
              });
            }).catch(fallbackError => {
              console.error('Fallback page access failed:', fallbackError);
              URL.revokeObjectURL(pdfUrl);
              reject(new Error('Failed to access PDF page with fallback method: ' + 
                (fallbackError.message || 'Unknown error')));
            });
          }).catch(fallbackError => {
            console.error('Fallback loading failed:', fallbackError);
            URL.revokeObjectURL(pdfUrl);
            reject(new Error('Failed to load PDF with fallback method: ' + 
              (fallbackError.message || 'Unknown error')));
          });
        } catch (fallbackSetupError) {
          console.error('Fallback setup failed:', fallbackSetupError);
          URL.revokeObjectURL(pdfUrl);
          reject(new Error('PDF conversion failed: ' + (error.message || 'Unknown error')));
        }
      });
    } catch (error) {
      console.error('Error in PDF to image conversion:', error);
      reject(new Error('PDF conversion setup failed: ' + (error.message || 'Unknown error')));
    }
  });
}

/**
 * Check if a file is a valid PDF
 * @param file The file to check
 * @returns True if the file is a valid PDF, false otherwise
 */
export function isPdfValid(file: File): boolean {
  // Check MIME type
  if (file.type !== 'application/pdf') {
    return false;
  }

  // Check file extension
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  if (fileExtension !== 'pdf') {
    return false;
  }

  // Basic check passed
  return true;
}
